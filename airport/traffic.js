// Simulated runway traffic. Coordinates are metres, time is seconds.
// Each aircraft crosses the field once, then recycles well beyond the runway ends.
(function () {
  const AUS = window.AUS;
  function smooth(x) { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); }
  const rad = Math.PI / 180;

  AUS.trafficRoute = function (field, north=false) {
    // Follow the baked centre lines, including the turn fillets. Join points are
    // shared across taxiways. Distances below are measured along this path.
    const points = [], legs = [], events = {};
    let length = 0, time = 0, speed = 69, station = 0;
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
    // Constant acceleration between speed targets, with explicit stops.
    function to(s, endSpeed, phase, hold = 0) {
      const dt = hold || 2 * (s - station) / (speed + endSpeed);
      if (!(dt > 0 && Number.isFinite(dt))) throw Error('Invalid traffic leg ' + phase);
      legs.push({ time, station, speed, a: (endSpeed - speed) / dt, phase });
      station = s; speed = endSpeed; time += dt;
    }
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
    events.landing = time - 11;
    events.touchdown = time;
    if (north) taxi(28, 0, 26); // Northbound exit to the same G junction.
    else taxi(0, 0, 20);
    to(points[2].s, 19, 'Landing roll · '+landing);
    const taxiing = 'Taxiing to '+departure;
    to(length, 11, 'Exiting '+landing+' · G');
    events.exit = time;
    taxi(0, 21, 22);
    taxi(76, 0, 11); // G to C
    to(length - 80, 8, taxiing);
    to(length, 8, taxiing);
    taxi(116, 9, 0);
    to(length, 8, taxiing);
    taxi(5, 11, 34); // C1 along the terminal
    to(length, 11, 'Taxiing · C1');
    events.taxi = time;
    taxi(5, 35, 59);
    to(length - 90, 11, 'Taxiing · C1');
    to(length, 7, 'Taxiing · C1');
    const startG1 = length;
    taxi(11, 29, 15);
    const join = time + (length - startG1)/7; // G1, G, B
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
      events.hold=time;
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
    events.takeoff = time - 10;
    events.liftoff=time;
    east(north?-4200:6800);
    to(length, 109, 'Climbing · '+departure);

    function point(s) {
      let lo = 0, hi = points.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (points[mid].s < s) lo = mid; else hi = mid;
      }
      const a = points[lo], b = points[hi], f = (s - a.s) / (b.s - a.s);
      return [a.x + f * (b.x - a.x), a.z + f * (b.z - a.z)];
    }
    function sample(seconds) {
      const t = seconds % time;
      const leg = legs.findLast(l => l.time <= t), dt = t - leg.time;
      const speed = leg.speed + dt * leg.a;
      const s = leg.station + dt * (leg.speed + speed) / 2;
      const [x,z] = point(s), a = point(s - 9), b = point(s + 9);
      const yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      const approach = touchdown - s, climb = s - liftoff;
      // Round out from a three-degree glide, settle the nose, then rotate
      // about the main gear on departure and gradually establish the climb.
      const height = approach > 0 ? 0.0524 * (approach > 150 ? approach - 75 : approach ** 2 / 300)
        : climb > 0 ? 0.15 * (climb > 280 ? climb - 140 : climb ** 2 / 560) : 0;
      const pitch = (2.5 + 3 * smooth(1 - approach / 180)) * smooth(1 + approach / 240)
        + 11 * smooth((climb + 160) / 300);
      return { t, x, z, yaw, pitch: pitch * rad, height, speed, gear: climb < 0 || height < 45, phase: leg.phase };
    }
    // Gate departures enter the same southbound G1 leg before the bend to G.
    return { sample, events, join, duration: time, north, landing, departure };
  };
})();
