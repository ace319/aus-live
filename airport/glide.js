/* Where a live aircraft probably is between two position reports.

   Reports arrive a minute or more apart. Drawn as they come, an aircraft would hang still and then jump. This carries
   each one on from its last report by its own heading and speed, and eases it across when the next report arrives.
   It is an estimate, and live.js says so wherever the visitor reads about the aircraft.

     const g = AUS.glide(field)
     g.estimate(row, x, z, height, yaw)   { duration, at(seconds since the report) → { x, z, height, yaw, phase } }
     g.join(from, estimate, age)          the way over from the drawn position: { duration, at(seconds) }, or null to cut

   The rules keep a guess from looking like a fact:
     in the air        straight on at the reported speed and climb, for four minutes at most, and never into the ground
     lined up to land  down to the runway and a roll to a stop
     on the ground     a gentle roll to a stop, and only as far as the pavement goes
     to a new report   along the taxiways, never across the grass */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  const KNOT = 0.514444, FPM = 0.00508, BRAKE = 1.8, AIR = 240, LOW = 90;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (k) => k * k * (3 - 2 * k);
  const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));   // the short way round from a to b

  AUS.glide = function (field) {
    let rings = null;
    const strips = (field?.runways || []).map((r) => ({ a: r.p[0], b: r.p[r.p.length - 1], half: (r.width || 46) / 2 + 8 }));
    const inside = (x, z, r) => {
      let w = 0;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const a = r[j], b = r[i];
        if ((a[1] > z) !== (b[1] > z) && x < a[0] + (z - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) w += b[1] > a[1] ? 1 : -1;
      }
      return w !== 0;
    };
    function onRunway(x, z) {
      return strips.some(({ a, b, half }) => {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, dx = x - a[0], dz = z - a[1];
        const s = dx * ux + dz * uz;
        return s >= 0 && s <= L && Math.abs(dx * uz - dz * ux) <= half;
      });
    }
    function paved(x, z) {
      if (!field) return true;
      rings ||= [...(AUS.pieces?.ground?.taxiSurfaces?.(field).shoulder || []), ...(field.aprons || []).map((a) => a.p)].map((p) => {
        const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
        return { p, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
      });
      return onRunway(x, z) || rings.some((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1 && inside(x, z, r.p));
    }

    const still = (x, z, height, yaw, phase) => ({ duration: 0, at: () => ({ x, z, height, yaw, phase }) });

    // Lined up with a runway, low enough and not climbing: the distance left to the touchdown point, or null.
    function final(row, x, z, height, yaw) {
      if (row.climb > 200) return null;
      const hx = Math.cos(yaw), hz = -Math.sin(yaw);
      for (const { a, b } of strips) for (const [p, q] of [[a, b], [b, a]]) {
        const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L;
        if (hx * ux + hz * uz < 0.978) continue;   // within 12 degrees
        const along = (x - p[0]) * ux + (z - p[1]) * uz, left = 350 - along, off = (x - p[0]) * uz - (z - p[1]) * ux;
        if (left < 50 || left > 18000 || Math.abs(off) > 60 + left * 0.06 || height > left * 0.11 + 120) continue;
        return { left, off, ux, uz, room: L - 350 - 80, yaw: Math.atan2(-uz, ux) };
      }
      return null;
    }

    function estimate(row, x, z, height, yaw) {
      const v = (row.knots || 0) * KNOT, ground = row.alt === 'ground', ux = Math.cos(yaw), uz = -Math.sin(yaw);
      if (ground && (v < 1 || row.heading == null)) return still(x, z, 0, yaw, v < 0.52 ? 'Stopped on ground' : 'Taxiing');
      if (row.heading == null || v < 1) return still(x, z, height, yaw, 'Airborne');
      if (ground) {
        const want = row.knots > 40 ? v * v / (2 * BRAKE) : v * 20;
        let D = 0;
        while (D < want && paved(x + ux * (D + 25), z + uz * (D + 25))) D += 5;
        D = Math.min(D, want);
        const phase = row.knots > 40 ? 'Ground roll' : 'Taxiing';
        if (D < 3) return still(x, z, 0, yaw, phase);
        const T = 2 * D / v;
        return { duration: T, at(s) { const t = clamp(s, 0, T), d = v * t * (1 - t / (2 * T)); return { x: x + ux * d, z: z + uz * d, height: 0, yaw, phase }; } };
      }
      const f = final(row, x, z, height, yaw);
      if (f) {
        const down = f.left / v, roll = Math.min(v * v / (2 * BRAKE), f.room), stop = 2 * roll / v;
        return { duration: down + stop, at(s) {
          const t = clamp(s, 0, down + stop);
          if (t < down) {
            const k = t / down, e = f.off * (1 - k), d = f.left * k;
            return { x: x + f.ux * d + f.uz * (e - f.off), z: z + f.uz * d - f.ux * (e - f.off), height: height * (1 - k), yaw: yaw + turn(yaw, f.yaw) * Math.min(1, k * 4), phase: 'Final approach' };
          }
          const u = t - down, d = f.left + v * u * (1 - u / (2 * stop));
          return { x: x + f.ux * d - f.uz * f.off, z: z + f.uz * d + f.ux * f.off, height: 0, yaw: f.yaw, phase: 'Landing roll' };
        } };
      }
      const climb = (row.climb || 0) * FPM, floor = Math.min(height, LOW);
      return { duration: AIR, at(s) { const t = clamp(s, 0, AIR); return { x: x + ux * v * t, z: z + uz * v * t, height: Math.max(floor, height + climb * t), yaw, phase: 'Airborne' }; } };
    }

    // From where the aircraft is drawn to where the new report says it should be.
    function join(from, est, age) {
      const here = est.at(age), dist = Math.hypot(here.x - from.x, here.z - from.z);
      if (dist < 1 && Math.abs(here.height - from.height) < 1 && Math.abs(turn(from.yaw, here.yaw)) < 0.02) return null;
      if (from.height > 3 || here.height > 3) {
        if (dist > 4000) return null;
        const T = clamp(dist / 90, 3, 45), dx = from.x - here.x, dz = from.z - here.z, dh = from.height - here.height, dy = turn(here.yaw, from.yaw);
        return { duration: T, at(s) {
          const p = est.at(age + s), w = 1 - smooth(clamp(s / T, 0, 1));
          return { ...p, x: p.x + dx * w, z: p.z + dz * w, height: Math.max(0, p.height + dh * w), yaw: p.yaw + dy * w };
        } };
      }
      if (dist > 3500) return null;
      return dist < 900 && curve(from, est, age, dist) || along(from, est, age);
    }

    // The taxiways and runways as a network: points a few steps apart, joined where the centerlines meet.
    let net = null;
    function network() {
      if (net) return net;
      const pts = [], links = [], cell = new Map(), key = (x, z) => Math.round(x / 40) + ',' + Math.round(z / 40);
      const near = (x, z, reach) => {
        const out = [], cx = Math.round(x / 40), cz = Math.round(z / 40), n = Math.ceil(reach / 40);
        for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const k of cell.get((cx + i) + ',' + (cz + j)) || []) if (Math.hypot(pts[k][0] - x, pts[k][1] - z) <= reach) out.push(k);
        return out;
      };
      const link = (i, j) => { if (i === j) return; const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]); links[i].push([j, d]); links[j].push([i, d]); };
      const point = (x, z) => {
        const same = near(x, z, 1.5)[0];
        if (same != null) return same;
        const k = pts.push([x, z]) - 1; links.push([]);
        const c = key(x, z); (cell.get(c) || cell.set(c, []).get(c)).push(k);
        return k;
      };
      for (const line of [...(field.taxiways || []), ...(field.runways || [])]) {
        let prev = null;
        line.p.forEach((q, i) => {
          if (i) {
            const o = line.p[i - 1], n = Math.ceil(Math.hypot(q[0] - o[0], q[1] - o[1]) / 25);
            for (let k = 1; k < n; k++) { const at = point(o[0] + (q[0] - o[0]) * k / n, o[1] + (q[1] - o[1]) * k / n); link(prev, at); prev = at; }
          }
          const at = point(q[0], q[1]);
          if (prev != null) link(prev, at);
          prev = at;
        });
      }
      return net = { pts, links, near };
    }
    function along(from, est, age) {
      if (!field) return null;
      const { pts, links, near } = network();
      const reach = (x, z) => { for (const d of [30, 60, 120, 200]) { const n = near(x, z, d); if (n.length) return n.sort((i, j) => Math.hypot(pts[i][0] - x, pts[i][1] - z) - Math.hypot(pts[j][0] - x, pts[j][1] - z))[0]; } return null; };
      const to = est.at(age + 60), start = reach(from.x, from.z), end = reach(to.x, to.z);
      if (start == null || end == null) return null;
      // The shortest way, looking toward the goal first.
      const left = (i) => Math.hypot(pts[i][0] - pts[end][0], pts[i][1] - pts[end][1]);
      const best = new Map([[start, 0]]), back = new Map(), open = new Map([[start, left(start)]]), done = new Set();
      while (open.size) {
        let i = null, low = Infinity;
        for (const [k, f] of open) if (f < low) { low = f; i = k; }
        if (i === end || low > 6000) break;
        open.delete(i); done.add(i);
        for (const [j, d] of links[i]) {
          if (done.has(j)) continue;
          const g = best.get(i) + d;
          if (g < (best.get(j) ?? Infinity)) { best.set(j, g); back.set(j, i); open.set(j, g + left(j)); }
        }
      }
      if (!best.has(end)) return null;
      let line = [];
      for (let i = end; i != null; i = back.get(i)) line.unshift(pts[i]);
      // Join the line ahead of the nearest point, not behind it.
      while (line.length > 2 && (line[1][0] - line[0][0]) * (line[0][0] - from.x) + (line[1][1] - line[0][1]) * (line[0][1] - from.z) < 0) line.shift();
      while (line.length > 2 && (line.at(-1)[0] - line.at(-2)[0]) * (to.x - line.at(-1)[0]) + (line.at(-1)[1] - line.at(-2)[1]) * (to.z - line.at(-1)[1]) < 0) line.pop();
      line = [[from.x, from.z], ...line, [to.x, to.z]];
      for (let n = 0; n < 3; n++) line = line.flatMap((p, i) => i === 0 ? [p] : i === line.length - 1 ? [p] : [line[i - 1], line[i + 1]].map((q, side) => [p[0] + (q[0] - p[0]) * 0.25, p[1] + (q[1] - p[1]) * 0.25]));   // round the corners
      const sum = [0];
      for (let i = 1; i < line.length; i++) sum.push(sum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
      const L = sum.at(-1);
      if (L < 1 || L > 5000) return null;
      const spot = (d) => { let i = 1; while (i < sum.length - 1 && sum[i] < d) i++; const k = clamp((d - sum[i - 1]) / (sum[i] - sum[i - 1] || 1), 0, 1); return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * k, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * k]; };
      for (let d = 0; d < L; d += 15) { const p = spot(d); if (!paved(p[0], p[1])) return null; }
      const T = clamp(L / 20, 3, 240);
      return { duration: T, at(s) {
        const k = smooth(clamp(s / T, 0, 1)), d = L * k, a = spot(Math.max(0, d - 14)), b = spot(Math.min(L, d + 14)), p = spot(d);
        const way = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), out = Math.min(1, d / 30), into = Math.min(1, (L - d) / 30);
        const yaw = from.yaw + turn(from.yaw, way) * smooth(out);
        return { ...to, x: p[0], z: p[1], yaw: to.yaw + turn(to.yaw, yaw) * smooth(into) };
      } };
    }

    function curve(from, est, age, dist) {
      const T = clamp(dist / 14, 2, 40), to = est.at(age + T);
      const d0 = [Math.cos(from.yaw), -Math.sin(from.yaw)], d1 = [Math.cos(to.yaw), -Math.sin(to.yaw)], wx = to.x - from.x, wz = to.z - from.z;
      const D = Math.hypot(wx, wz);
      if (D < 6) return { duration: T, at(s) { const k = smooth(clamp(s / T, 0, 1)); return { ...to, x: from.x + wx * k, z: from.z + wz * k, yaw: from.yaw + turn(from.yaw, to.yaw) * k }; } };
      // A curve that leaves and arrives along the way the nose points, or backward along it for a pushback.
      const way = wx * d0[0] + wz * d0[1] < 0 && wx * d1[0] + wz * d1[1] < 0 ? -1 : 1, m = D * way;
      const at = (s) => {
        const k = smooth(clamp(s / T, 0, 1)), k2 = k * k, k3 = k2 * k, a = 2 * k3 - 3 * k2 + 1, b = k3 - 2 * k2 + k, c = 3 * k2 - 2 * k3, e = k3 - k2;
        const da = 6 * k2 - 6 * k, db = 3 * k2 - 4 * k + 1, de = 3 * k2 - 2 * k;
        const vx = da * (from.x - to.x) + (db * d0[0] + de * d1[0]) * m, vz = da * (from.z - to.z) + (db * d0[1] + de * d1[1]) * m;
        return { ...to, x: a * from.x + b * d0[0] * m + c * to.x + e * d1[0] * m, z: a * from.z + b * d0[1] * m + c * to.z + e * d1[1] * m, yaw: Math.atan2(-vz * way, vx * way) };
      };
      for (let i = 1; i < 24; i++) { const p = at(T * i / 24); if (!paved(p.x, p.z)) return null; }
      return { duration: T, at };
    }
    return { estimate, join, paved };
  };
})();
