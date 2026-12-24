// Simulated runway traffic. Coordinates are metres, time is seconds.
// Each aircraft crosses the field once, then recycles well beyond the runway ends.
(function () {
  const AUS = window.AUS;
  function smooth(x) { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); }
  const rad = Math.PI / 180;

  /* Steering, shared by the aircraft and the pushback tug. A mapped taxiway line is a chain of short straights, and
     two taxiways often meet at a bare corner. track() gives tight corners a radius the vehicle can hold, eases the
     wheel in and out of every bend, and knows the heading at each meter. drive() then picks the speed: slow into a
     bend, back up out of it. A raw station is a distance along the line as it was given. */
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  function meters(points) {   // a point every meter: [x, z, raw station]
    const out = [];
    let from = null, length = 0;
    for (const p of points) {
      const q = [p.x ?? p[0], p.z ?? p[1]];
      if (!from) { out.push([...q, 0]); from = q; continue; }
      const d = Math.hypot(q[0] - from[0], q[1] - from[1]);
      if (d < 1e-3) continue;
      const n = Math.max(1, Math.round(d));
      for (let k = 1; k <= n; k++) out.push([from[0] + (q[0] - from[0]) * k / n, from[1] + (q[1] - from[1]) * k / n, length + d * k / n]);
      length += d; from = q;
    }
    return out;
  }
  // Only bends tighter than the vehicle can hold are redrawn, one at a time; the map's own curves stay. A new curve
  // cuts at most `cut` meters inside the corner, so the wheels keep to the pavement, and leaves the last `keep` meters.
  function roundCorners(line, radius, keep, cut) {
    const W = 8, dir = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
    const bend = i => wrap(dir(line[i], line[i + W]) - dir(line[i - W], line[i])) / W, tight = 1.5 / radius;
    // A cubic that leaves and rejoins the line along its own direction, with the handles of a circular arc.
    function curve(a, b) {
      const P = line[a], Q = line[b], A = dir(line[Math.max(0, a - 3)], line[Math.max(3, a)]), B = dir(line[Math.min(b, line.length - 4)], line[Math.min(b + 3, line.length - 1)]);
      const h = Math.hypot(Q[0] - P[0], Q[1] - P[1]) / (3 * Math.cos(wrap(B - A) / 4) ** 2);
      const C = [P[0] + Math.cos(A) * h, P[1] + Math.sin(A) * h], E = [Q[0] - Math.cos(B) * h, Q[1] - Math.sin(B) * h];
      const n = Math.max(8, Math.round(Math.hypot(Q[0] - P[0], Q[1] - P[1]) * 1.1)), out = [];
      let worst = 0;
      for (let k = 0; k <= n; k++) {
        const t = k / n, u = 1 - t, f = i => u ** 3 * P[i] + 3 * u * u * t * C[i] + 3 * u * t * t * E[i] + t ** 3 * Q[i];
        const d = i => 3 * u * u * (C[i] - P[i]) + 6 * u * t * (E[i] - C[i]) + 3 * t * t * (Q[i] - E[i]);
        const e = i => 6 * u * (E[i] - 2 * C[i] + P[i]) + 6 * t * (Q[i] - 2 * E[i] + C[i]);
        worst = Math.max(worst, Math.abs(d(0) * e(1) - d(1) * e(0)) / (Math.hypot(d(0), d(1)) ** 3 || 1));
        out.push([f(0), f(1), P[2] + (Q[2] - P[2]) * t]);
      }
      return { out, worst };
    }
    for (let pass = 0; pass < 4; pass++) {
      let changed = false;
      for (let i = W; i < line.length - W; i++) {
        const side = Math.sign(bend(i));
        if (bend(i) * side < tight) continue;
        let last = i;
        for (let j = i; j < line.length - W && j < last + 6; j++) if (bend(j) * side >= tight) last = j;
        let best = null;
        for (let e = 4; e < 90; e += 2) {
          const a = Math.max(0, i - e), z = Math.max(last, Math.min(line.length - 1 - keep, last + e)), c = curve(a, z);
          const mid = c.out[c.out.length >> 1], inside = Math.min(...line.slice(a, z + 1).map(p => Math.hypot(p[0] - mid[0], p[1] - mid[1])));
          if (best && inside > cut) break;
          if (!best || c.worst < best.worst - 1e-4) best = { ...c, a, z };
          if (c.worst <= 1.05 / radius || (!a && z >= line.length - 1 - keep)) break;
        }
        line.splice(best.a, best.z - best.a + 1, ...best.out);
        i = best.a + best.out.length; changed = true;
      }
      if (!changed) break;
    }
    return line;
  }
  function track(points, { radius = 0, ease = 7, keep = 0, cut = 11 } = {}) {
    let line = meters(points);
    if (radius) line = roundCorners(line, radius, keep, cut);
    const n = line.length, xs = line.map(p => p[0]), zs = line.map(p => p[1]);
    // Two running means: the turn builds up and fades out evenly. Mirrored ends keep the first and last point exact.
    const mean = v => {
      const h = Math.min(ease, n - 1), get = i => i < 0 ? 2 * v[0] - v[-i] : i >= n ? 2 * v[n - 1] - v[2 * n - 2 - i] : v[i];
      let sum = 0;
      for (let i = -h; i <= h; i++) sum += get(i);
      return v.map((_, i) => { const m = sum / (2 * h + 1); sum += get(i + h + 1) - get(i - h); return m; });
    };
    const x = mean(mean(xs)), z = mean(mean(zs)), raw = mean(mean(line.map(p => p[2]))), at = new Float64Array(n), yaw = new Float64Array(n), bend = new Float64Array(n);
    for (let i = 1; i < n; i++) at[i] = at[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), y = -Math.atan2(z[b] - z[a], x[b] - x[a]);
      yaw[i] = i ? yaw[i - 1] + wrap(y - yaw[i - 1]) : y;
    }
    for (let i = 1; i < n - 1; i++) bend[i] = Math.abs(yaw[i + 1] - yaw[i - 1]) / (at[i + 1] - at[i - 1] || 1);
    const find = (list, v) => { let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (list[m] <= v) lo = m; else hi = m; } return [lo, Math.max(0, Math.min(1, (v - list[lo]) / (list[hi] - list[lo] || 1)))]; };
    const mix = (list, [i, f]) => list[i] + (list[i + 1] - list[i]) * f;
    return {
      length: at[n - 1],
      pose(s) { const k = find(at, s); return { x: mix(x, k), z: mix(z, k), yaw: mix(yaw, k) }; },
      bend: s => mix(bend, find(at, s)),
      station: r => mix(at, find(raw, r)), raw: s => mix(raw, find(at, s)),
      stretch(r) { const [i] = find(raw, r); return (at[i + 1] - at[i]) / (raw[i + 1] - raw[i]); }
    };
  }
  /* The speed along a track from one station to another. `cruise` is the most it will do. With `duration` the cruise
     speed is found so the leg takes exactly that long. `caps` are [from station, speed] limits to the end of the leg. */
  function drive(line, { from, to, v0 = 0, v1 = 0, cruise = 10, duration = 0, side = 0.9, turn = 0.16, accel = 0.6, brake = 0.6, caps = [] }) {
    const n = Math.max(2, Math.ceil(to - from)), ds = (to - from) / n, limit = new Float64Array(n + 1);
    for (let i = 0; i <= n; i++) {
      const s = from + i * ds, k = line.bend(s);
      limit[i] = Math.min(k > 1e-5 ? Math.min(Math.sqrt(side / k), turn / k) : Infinity, ...caps.filter(c => s >= c[0]).map(c => c[1]));
    }
    function plan(top) {
      const v = Float64Array.from(limit, l => Math.min(l, top)), t = new Float64Array(n + 1);
      v[0] = v0; v[n] = v1;
      for (let i = n - 1; i > 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * brake * ds));
      for (let i = 1; i < n; i++) v[i] = Math.max(Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * accel * ds)), Math.sqrt(Math.max(0, v[i - 1] ** 2 - 3 * brake * ds)));
      for (let i = 1; i <= n; i++) t[i] = t[i - 1] + 2 * ds / Math.max(0.05, v[i] + v[i - 1]);
      return { v, t };
    }
    let p = plan(cruise);
    if (duration) {
      let lo = 1.5, hi = 26;
      for (let k = 0; k < 44; k++) { const mid = (lo + hi) / 2; if (plan(mid).t[n] > duration) lo = mid; else hi = mid; }
      p = plan(Math.min(hi, cruise || Infinity));
    }
    const { v, t } = p, find = (list, x) => { let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (list[m] <= x) lo = m; else hi = m; } return lo; };
    return {
      duration: t[n],
      at(time) {
        if (time <= 0) return { s: from, v: v0 };
        if (time >= t[n]) return { s: to, v: v1 };
        const i = find(t, time), dt = time - t[i], a = (v[i + 1] - v[i]) / (t[i + 1] - t[i]);
        return { s: from + i * ds + v[i] * dt + a * dt * dt / 2, v: v[i] + a * dt };
      },
      when(s) { const i = Math.max(0, Math.min(n - 1, Math.floor((s - from) / ds))); return t[i] + (t[i + 1] - t[i]) * ((s - from) / ds - i); }
    };
  }
  /* A road vehicle on its lane: smooth out the kinks in the mapped line, and slow for the bends. Everything on a lane
     shares one timetable, so the gaps between vehicles hold. at() takes seconds from the start of the lane. */
  function road(points, speed) {
    const line = track(points, { ease: 3 }), hold = s => Math.min(speed, ...[0, 1, 2, 3].map(d => Math.sqrt(1.8 / Math.max(1e-4, line.bend(Math.abs(s - d))))));
    const plan = drive(line, { from: 0, to: line.length, v0: hold(0), v1: hold(line.length), cruise: speed, side: 1.8, turn: 0.6, accel: 1.4, brake: 1.8 });
    return { line, length: line.length, duration: plan.duration, at: t => plan.at(t).s, when: s => plan.when(s) };
  }
  AUS.steer = { track, drive, road, wrap };

  AUS.trafficRoute = function (field, north=false) {
    // Follow the baked centre lines, including the turn fillets. Join points are
    // shared across taxiways. Distances below are measured along this path.
    const points = [], legs = [], events = {};
    let length = 0;
    function add(x, z) {
      const prev = points.at(-1);
      if (prev) {
        const d = Math.hypot(x - prev.x, z - prev.z);
        if (!d) return;
        length += d;
      }
      points.push({ x, z, s: length });
    }
    function taxi(index, start, end) {
      const p = field.taxiways[index].p;
      const step = start < end ? 1 : -1;
      for (let i = start; i !== end + step; i += step) add(...p[i]);
    }
    // Speed targets along the line, and events between them. They are timed once the whole line is known.
    const steps = [];
    const to = (s, endSpeed, phase, hold = 0) => steps.push({ s, endSpeed, phase, hold });
    const mark = (event, shift = 0, at = null) => steps.push({ event, shift, at });
    const runway = (ref) => {
      const { p } = field.runways.find(r => r.ref === ref);
      const [a,b] = p[0][1] < p.at(-1)[1] ? [p[0],p.at(-1)] : [p.at(-1),p[0]];
      return z => add(a[0] + (z - a[1]) * (b[0] - a[0]) / (b[1] - a[1]), z);
    };
    const west = runway('18R/36L'), east = runway('18L/36R');
    const landing=north?'36L':'18R', departure=north?'36R':'18L';
    west(north?6800:-5400);
    west(north?2080:-975);
    const touchdown = length;
    to(length - 180, 69, 'Final approach · '+landing);
    to(length, 69, 'Landing · '+landing);
    mark('landing', -11);
    mark('touchdown');
    if (north) taxi(28, 0, 26); // Northbound exit to the same G junction.
    else taxi(0, 0, 20);
    to(points[2].s, 19, 'Landing roll · '+landing);
    const taxiing = 'Taxiing to '+departure;
    to(length, 11, 'Exiting '+landing+' · G');
    mark('exit');
    taxi(0, 21, 22);
    taxi(76, 0, 11); // G to C
    to(length - 80, 8, taxiing);
    to(length, 8, taxiing);
    taxi(116, 9, 0);
    to(length, 8, taxiing);
    taxi(5, 11, 34); // C1 along the terminal
    to(length, 11, 'Taxiing · C1');
    mark('taxi');
    taxi(5, 35, 59);
    to(length - 90, 11, 'Taxiing · C1');
    to(length, 7, 'Taxiing · C1');
    taxi(11, 29, 15);
    const joinAt = length;
    mark('join', 0, joinAt); // G1, G, B
    taxi(51, 0, 13);
    to(length, 7, taxiing);
    if (north) {
      // East on G, then south on B to the 36R threshold.
      taxi(0,42,44);
      to(length-80,11,taxiing);
      to(length,7,taxiing);
      taxi(42,15,0);
      to(length,7,taxiing);
      taxi(87,8,33);
      to(length-150,12,'Taxiing · B');
      to(length,7,'Taxiing · B');
      taxi(87,34,45);
      to(length,0,'Taxiing · B');
      mark('hold');
      to(length,0,'Holding short · '+departure,6);
      taxi(87,46,55);
      east(2425);
    } else {
      taxi(40, 16, 0);
      to(length - 140, 11, taxiing);
      to(length, 8, taxiing);
      taxi(87, 3, 0);
      to(length - 110, 12, 'Taxiing · B');
      to(length, 7, 'Taxiing · B');
      taxi(86, 7, 0);
      taxi(3, 8, 7);
      to(length - 35, 7, 'Taxiing · B');
      to(length, 0, 'Taxiing · B');
      to(length, 0, 'Holding short · '+departure, 6);
      taxi(3, 6, 0);
      east(-125);
    }
    to(length - 100, 6, 'Lining up · '+departure);
    to(length - 25, 6, 'Lining up · '+departure);
    to(length, 0, 'Lining up · '+departure);
    to(length, 0, 'Cleared for takeoff · '+departure, 3);
    const liftoff = length + 1240;
    to(liftoff, 76, 'Takeoff roll · '+departure);
    mark('takeoff', -10);
    mark('liftoff');
    east(north?-4200:6800);
    to(length, 109, 'Climbing · '+departure);

    /* The line the aircraft really follows, and the clock. On the runways each leg is a constant acceleration between
       two targets. In between, on the taxiways, the aircraft slows for the bends and makes the time up on the
       straights, so it reaches the hold line when the targets say it should. */
    const course = track(points, { radius: 30, ease: 9 });
    let time = 0;
    {
      let speed = 69, station = 0, open = null;
      const nominal = list => list.reduce((sum, p) => { const dt = p.hold || 2 * (p.s - station) / (speed + p.endSpeed); station = p.s; speed = p.endSpeed; return sum + dt; }, 0);
      const rolling = (list, exact) => {   // one drive over several targets
        const v0 = speed * course.stretch(station + 0.01), from = station, targets = list.filter(p => !p.event);
        const duration = nominal(targets), plan = drive(course, { from: course.station(from), to: course.station(station), v0, v1: speed, cruise: exact ? 0 : 7, duration: exact ? duration : 0 });
        let last = from;
        for (const p of list) {
          if (p.event) events[p.event] = time + p.shift + plan.when(course.station(p.at ?? last));
          else { p.start = last; last = p.s; }
        }
        legs.push({ time, plan, targets });
        time += plan.duration;
      };
      for (const p of steps) {
        const stops = !p.event && !p.hold && p.endSpeed === 0;
        if (open) { open.push(p); if (stops) { rolling(open, !events.held); events.held = 1; open = null; } continue; }
        if (p.event) { events[p.event] = time + p.shift; continue; }
        if (!p.hold && speed === 0 && p.endSpeed < 10) { open = [p]; continue; }   // from the hold line onto the runway
        const dt = p.hold || 2 * (p.s - station) / (speed + p.endSpeed);
        if (!(dt > 0 && Number.isFinite(dt))) throw Error('Invalid traffic leg ' + p.phase);
        legs.push({ time, station, speed, a: (p.endSpeed - speed) / dt, phase: p.phase });
        station = p.s; speed = p.endSpeed; time += dt;
        if (/^Landing roll/.test(p.phase)) open = [];   // the turn off the runway onward
      }
      delete events.held;
    }
    const join = events.join;
    delete events.join;

    function sample(seconds) {
      const t = seconds % time;
      const leg = legs.findLast(l => l.time <= t), dt = t - leg.time;
      let speed, s, phase = leg.phase, pose;
      if (leg.plan) {
        const now = leg.plan.at(dt);
        speed = now.v; pose = course.pose(now.s); s = course.raw(now.s);
        phase = (leg.targets.find(p => s <= p.s) || leg.targets.at(-1)).phase;
      } else {
        speed = leg.speed + dt * leg.a;
        s = leg.station + dt * (leg.speed + speed) / 2;
        speed *= course.stretch(s);
        pose = course.pose(course.station(s));
      }
      const { x, z, yaw } = pose;
      const approach = touchdown - s, climb = s - liftoff;
      // Round out from a three-degree glide, settle the nose, then rotate
      // about the main gear on departure and gradually establish the climb.
      const height = approach > 0 ? 0.0524 * (approach > 150 ? approach - 75 : approach ** 2 / 300)
        : climb > 0 ? 0.15 * (climb > 280 ? climb - 140 : climb ** 2 / 560) : 0;
      const pitch = (2.5 + 3 * smooth(1 - approach / 180)) * smooth(1 + approach / 240)
        + 11 * smooth((climb + 160) / 300);
      return { t, x, z, yaw, pitch: pitch * rad, height, speed, gear: climb < 0 || height < 45, phase };
    }
    // Gate departures enter the same southbound G1 leg before the bend to G.
    // The line just before the runway exit and just after the join, so gate traffic bends the same way there.
    const near = (from, to) => points.filter(p => p.s > from && p.s < to).map(p => [p.x, p.z]);
    const exitAt = steps[steps.findIndex(p => p.event === 'exit') - 1].s;
    return { sample, events, join, duration: time, north, landing, departure, before: near(exitAt - 90, exitAt), after: near(joinAt, joinAt + 160) };
  };
})();
