/* Vehicles: ground support equipment and airside traffic.

   Every vehicle is built once, in code, as ONE geometry that uses ONE shared material: a painted atlas texture
   (worn paint, glass, tires, hazard stripes, lettering) tinted by vertex colors. Copies are placed with
   kit.instances, so a type costs two draw calls (color and shadow) however many stand on the apron.

   Sizes come from manufacturer sheets where one was found (see ref/vehicles/SOURCES.txt and the report):
     pushback tractor   JBT B250 class: 4.71 m long without couplers, 2.13 m wide, 1.98 m to the cab roof
     baggage tractor    TUG MA-50: 113 in long, 55 in wide, 84 in with cab, 59 in wheelbase
     baggage cart       Clyde 15F2800: 5 ft by 10 ft box, 145 in long with the tongue up, 65 in wide, 78.5 in high
     belt loader        TUG 660: 300 in long, 78 in wide, conveyor 294 in by 34 in, front lifts 43 to 170 in
     catering truck     Global CT16-168-F6: 27 ft 10 in long, 102 in wide, 16 ft van body, sill 96 to 168 in
     refueler           Garsite 5,000 gallon: 33 ft long, 102 in wide, 120 in high
     ground power unit  TLD GPU-409: 112 in by 68 in by 59 in
     container          IATA LD3: 79 in wide at the top, 61.5 in base, 60.4 in deep, 64 in high

   Phase 2 adds (sizes are typical manufacturer figures, not measured; see ref/vehicles2/SOURCES.txt):
     main-deck loader   the 767 freighter's sill is 4.14 m (its painted door outline, plane/types/b767.js); the cargo
                        loader is raised to 4.1 m, with 96 by 125 in pallets under cargo nets on 3.4 by 2.5 m dollies
     airstair truck     platform at the door sill, stairs 1.6 m of run per meter of rise, rails to 1.05 m
     apron bus          Cobus 3000 class, 12 m by 2.55 m by 3.0 m, low floor
     FBO refueler       3,000 gallon on a conventional cab: 7.3 m by 2.45 m by 2.95 m
     small tug, towbar, golf cart, sedan, SUV, step van, 26 ft box truck
   layout() takes the whole field as a fifth argument. It dresses every aircraft in ctx.park, then drives and parks
   vehicles on the airside and landside roads (AUS.field.roads, right-hand lanes) and fills a share of the lots. The
   slice keeps its own random stream (rnd), so its vehicles are exactly where phase 1 put them.

   A vehicle's own axes: +x forward, +y up, +z to its right, origin on the ground. layout() works without THREE
   so tools-vehicles/check.js can run it in node and test every placement against the aircraft. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.pieces = AUS.pieces || {};
  const RAD = Math.PI / 180;
  const WHITE = '#e9e7e1', YELLOW = '#e0ae1c', DARK = '#33363b', STEEL = '#8d9399', NAVY = '#1d3a7a', ORANGE = '#f0661c', RUBBER = '#2a2a2c';
  const CONVEYOR = 7.47, BELT_REAR_X = -3.6, BELT_REAR_Y = 0.62;

  /* ---------------------------------------------------------------- sizes ---------------------------------- */
  /** Footprint of a type: x0 (rear) to x1 (front), width w, height h, beacon position, and the boxes
      [x0, x1, z0, z1, top] the checker tests against the aircraft. "loader@1.6" is a belt loader raised to 1.6 m. */
  function dims(name) {
    const [base, arg] = name.split('@'), H = Number(arg) || 0;
    const one = (x0, x1, w, h, beacon) => ({ x0, x1, w, h, beacon, boxes: [[x0, x1, -w / 2, w / 2, h]] });
    switch (base) {
      case 'tug': return one(-2.36, 2.36, 2.13, 1.98, [1.2, 1.97, 0]);
      case 'tugL': return one(-3.45, 3.45, 2.9, 2.2, [2.3, 2.19, 0]);
      case 'towbar': return one(-2.25, 2.25, 1.1, 0.5);
      case 'towbarL': return one(-2.95, 2.95, 1.3, 0.6);
      case 'tractor': return one(-1.45, 1.45, 1.4, 2.13, [-0.34, 2.08, 0]);
      case 'cartE': case 'cartB': case 'cartC': return one(-1.56, 2.34, 1.65, 1.99);
      case 'dolly': return one(-1.15, 2.05, 1.75, 0.6);
      case 'dollyU': case 'dollyV': return one(-1.15, 2.05, 1.75, 2.18);
      case 'loader': {
        const h = H || 1.05, th = Math.asin((h - BELT_REAR_Y) / CONVEYOR), x1 = BELT_REAR_X + CONVEYOR * Math.cos(th) + 0.1;
        const boxes = [[-2.55, 2.0, -1.0, 1.0, 1.42]];
        for (let i = 0; i < 10; i++) boxes.push([BELT_REAR_X + (x1 - BELT_REAR_X) * (i / 10), BELT_REAR_X + (x1 - BELT_REAR_X) * ((i + 1) / 10), -0.3, 0.66, BELT_REAR_Y + (h - BELT_REAR_Y) * ((i + 1) / 10) + (i < 8 ? 0.1 : 0)]);
        return { x0: -3.7, x1, w: 2.0, h: Math.max(1.45, h + 0.95), beacon: [1.75, 1.36, -0.62], boxes };
      }
      case 'catering': {
        const f = H || 1.2;
        if (!H) return one(-4.24, 3.55, 2.59, 3.5, [2.3, 2.48, 0]);
        return { x0: -4.24, x1: 3.65, w: 2.59, h: f + 2.3, beacon: [2.3, 2.48, 0], boxes: [[-4.24, 0.76, -1.3, 1.3, f + 2.3], [0.76, 3.55, -1.15, 1.15, 2.5], [0.76, 3.3, -0.86, 0.86, f + 1.05], [3.3, 3.65, -0.8, 0.8, f]] };
      }
      case 'cloader': {
        const f = H || 2.8;
        return { x0: -4.2, x1: 4.2, w: 3.3, h: f + 1.7, beacon: [1.8, f + 1.15, 1.3], boxes: [[-4.2, 1.05, -1.65, 1.65, f + 0.8], [1.05, 2.4, -1.65, 1.65, f + 1.15], [2.4, 4.2, -1.55, 1.55, f]] };
      }
      case 'fuel': return one(-5.03, 5.03, 2.59, 3.05, [2.8, 2.72, 0]);
      case 'gpu': return one(-1.42, 1.6, 1.73, 1.5);
      case 'asu': return one(-1.85, 2.0, 1.9, 2.3);
      case 'lav': return one(-2.98, 2.95, 2.1, 2.3, [2.0, 2.22, 0]);
      case 'pickup': case 'pickupY': return one(-2.9, 2.9, 2.03, 2.0, [0.2, 1.98, 0]);
      case 'van': return one(-2.85, 2.85, 2.0, 2.12);
      case 'dollyP': return one(-1.75, 2.2, 2.5, 2.75);
      case 'dollyQ': return one(-1.75, 2.2, 2.5, 0.7);
      case 'tugS': return one(-1.3, 1.3, 1.2, 1.45, [-0.7, 1.5, 0]);
      case 'towbarS': return one(-1.0, 1.0, 0.7, 0.4);
      case 'golf': return one(-1.3, 1.3, 1.2, 1.9);
      case 'sedan': return one(-2.42, 2.42, 1.85, 1.4);
      case 'suv': return one(-2.45, 2.45, 2.0, 1.78);
      case 'stepvan': return one(-3.4, 3.45, 2.2, 2.75, [2.0, 2.78, 0]);
      case 'boxtruck': return one(-5.0, 3.9, 2.5, 3.5, [3.0, 2.5, 0]);
      case 'bus': return one(-5.95, 5.95, 2.55, 3.1, [4.9, 3.15, 0]);
      case 'refuelS': return one(-3.7, 3.7, 2.45, 2.95, [1.8, 2.36, 0]);
      case 'stairs': {
        const h = H || 2.8, run = h * 1.6, x0 = 0.2 - run - 0.15, boxes = [[-2.5, 1.95, -1.1, 1.1, Math.min(h, 2.2)], [0.1, 1.95, -1.0, 1.0, h + 1.05]];
        for (let i = 0; i < 6; i++) { const a = 0.1 - (run * i) / 6, b = 0.1 - (run * (i + 1)) / 6; boxes.push([b, a, -0.75, 0.75, h * (1 - (i * 1) / 6) + 0.95]); }
        return { x0, x1: 1.95, w: 2.4, h: h + 1.05, beacon: [1.9, h + 1.0, 0.95], boxes };
      }
      default: return one(-1, 1, 1, 1);
    }
  }

  /* ---------------------------------------------------------------- layout --------------------------------- */
  /* the 767 freighter's main-deck cargo door on the left side: from station, to station, sill height in the aircraft's
     own frame (the painted outline in plane/types/b767.js: 10.1 to 13.65 m back from the nose, sill 0.46 m below the axis) */
  const MAIN = { b763f: [10.1, 13.65, -0.46] };
  /** What an aircraft needs to be dressed: stations run back from the nose, z > 0 is its right-hand side. */
  function analyze(p) {
    const sp = p.spec, g0 = -sp.ground, u = p.dir, r = [-u[1], u[0]];
    const lin = (arr, x) => {
      if (x <= arr[0][0]) return arr[0][1];
      for (let i = 1; i < arr.length; i++) if (x <= arr[i][0]) { const t = (x - arr[i - 1][0]) / (arr[i][0] - arr[i - 1][0] || 1); return arr[i - 1][1] + t * (arr[i][1] - arr[i - 1][1]); }
      return arr[arr.length - 1][1];
    };
    const half = (s) => lin(sp.body.half, s), bot = (s) => lin(sp.body.bottom, s) + g0, top = (s) => lin(sp.body.top, s) + g0;
    const W = sp.wing.stations, tipZ = W[W.length - 1].z;
    const wingAt = (z) => {
      z = Math.abs(z);
      for (let i = 1; i < W.length; i++) if (z <= W[i].z) { const t = (z - W[i - 1].z) / (W[i].z - W[i - 1].z || 1), m = (k) => W[i - 1][k] + t * (W[i][k] - W[i - 1][k]); return { le: m('s'), te: m('s') + m('c'), under: m('y') + g0 - 0.6 * m('t') * m('c') }; }
      return null;
    };
    const doors = sp.doors.slice().sort((a, b) => a[0] - b[0]);
    const d1 = doors[0] || null, dR = doors.length > 1 && doors[doors.length - 1][0] > sp.length * 0.6 ? doors[doors.length - 1] : null;
    const rootLE = W[0].s, rootTE = W[0].s + W[0].c;
    const e = (sp.engines || [])[0], wingEng = e && e.y < 0 && e.z > 2.5 ? e : null, lip = e ? e.s - (e.len * 2.05) / 3.25 : 0;
    return {
      p, sp, g0, gate: p.gate, L: sp.length, half, bot, top, tipZ, wingAt, doors, d1, dR, rootLE, rootTE, eng: e, wingEng, lip,
      gearN: sp.gear[0], gearM: sp.gear[1],
      main: MAIN[p.type] || null,
      fwdCargo: d1 ? (d1[0] + d1[1] + rootLE) / 2 + 0.3 : null, aftCargo: dR ? rootTE + 0.42 * (dR[0] - rootTE) : null,
      world: (s, zz) => [p.nose[0] - u[0] * s + r[0] * zz, p.nose[1] - u[1] * s + r[1] * zz],
      local: (q) => { const dx = q[0] - p.nose[0], dz = q[1] - p.nose[1]; return [-(dx * u[0] + dz * u[1]), dx * r[0] + dz * r[1]]; },
      /** rotation.y for a vehicle turned a degrees to the right of the way the aircraft points */
      ry: (a) => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return Math.atan2(-(c * u[1] + s * r[1]), c * u[0] + s * r[0]); },
      /** half width of the body at a height above the ground */
      widthAt: (s, y) => { const b = bot(s), t = top(s), k = (y - (b + t) / 2) / ((t - b) / 2 || 1); return Math.abs(k) >= 1 ? 0 : half(s) * Math.sqrt(1 - k * k); },
      inWing: (s, zz, m) => { if (Math.abs(zz) > tipZ + m) return false; const w = wingAt(Math.min(Math.abs(zz), tipZ)); return !!w && s > w.le - m && s < w.te + m; },
    };
  }

  /* What stands at each gate. No two alike. fwd and aft are how many carts wait at that hold's belt loader. */
  const STANDS = {
    2: { big: true, fwd: 3, aft: 2, cater: 'mid', fuel: true },
    3: { tug: true, fwd: 3, aft: 2, fuel: true, mix: 'BBC' },
    5: { bar: 'hooked', fwd: 4, cater: 'rear', mix: 'CBBE' },
    6: { tug: true, fwd: 3, aft: 3, cater: 'fwd', mix: 'BEB' },
    7: { gpu: true, asu: true, aft: 2, mix: 'BC' },
    8: { tug: true, aft: 4, fuel: true, bar: 'loose', mix: 'CCBC' },
    9: { tug: true, fwd: 3, aft: 2, cater: 'rear', mix: 'EBB' },
    10: { gpu: true, fwd: 3, fuel: true, lav: true, mix: 'BBE' },
    11: { tug: true, gpu: true, fwd: 2, mix: 'BE' },
    12: { tug: true, fwd: 3, aft: 3, lav: true, mix: 'CBC' },
    14: { aft: 2, cater: 'fwd', fuel: true, bar: 'loose', mix: 'EB' },
    15: { tug: true, fwd: 4, cater: 'rear', mix: 'BBCB' },
    /* the west gates (phase 2), then the stands away from the gates: s<n> a stand line, p<n> a stand point */
    16: { tug: true, fwd: 3, aft: 2, fuel: true, mix: 'BBC' },
    17: { gpu: true, fwd: 3, aft: 3, cater: 'rear', mix: 'CBBE' },
    18: { tug: true, fwd: 2, aft: 3, lav: true, mix: 'BCB' },
    19: { tug: true, fwd: 3, aft: 2, cater: 'fwd', fuel: true, mix: 'EBB' },
    21: { gpu: true, fwd: 3, fuel: true, mix: 'BCB' },
    22: { tug: true, fwd: 2, aft: 3, mix: 'CEB' },
    23: { tug: true, gpu: true, aft: 2, mix: 'BC' },
    24: { fwd: 2, aft: 3, cater: 'rear', fuel: true, bar: 'loose', mix: 'BBEC' },
    25: { tug: true, fwd: 3, aft: 2, lav: true, mix: 'EBC' },
    26: { gpu: true, fwd: 2, aft: 2, fuel: true, mix: 'BC' },
    28: { tug: true, fwd: 2, aft: 2, cater: 'fwd', mix: 'CBE' },
    29: { tug: true, gpu: true, fwd: 2, mix: 'BE' },
    31: { tug: true, fwd: 3, aft: 3, fuel: true, mix: 'BBCB' },
    32: { big: true, fwd: 3, aft: 2, cater: 'mid', fuel: true },
    34: { big: true, fwd: 2, aft: 3, cater: 'rear', fuel: true },
    s48: { heavy: true, tug: true, main: 4, fuel: true, gpu: true, train2: true },
    s50: { heavy: true, bar: 'hooked', main: 3, fuel: true, gpu: true, train2: true },
    s52: { heavy: true, tug: true, main: 4, gpu: true, ops: 'pickup', train2: true },
    s59: { cargoVan: 'stepvan', tugS: true, ops: 'van' },
    s60: { cargoVan: 'stepvan', tugS: true, ops: 'pickupY' },
    s1: { tug: true, stairs: true, fwd: 2, aft: 2, fuel: true, gpu: true, mix: 'BBC' },
    s5: { stairs: true, fwd: 2, aft: 3, cater: 'rear', fuel: true, bar: 'loose', mix: 'EBCB' },
    p4: { biz: true, fuelS: true, car: 'sedan' },
    p21: { biz: true, tugS: true, golf: true },
    p40: { biz: true, fuelS: true, car: 'suv', golf: true },
    p70: { biz: true, tugS: true, golf: true, gpu: true },
  };
  const SLICE_GATES = new Set(['2', '3', '5', '6', '7', '8', '9', '10', '11', '12', '14', '15']);

  function layout(park, gates, D, U, F) {
    const items = [], cones = [], chocks = [], lines = [], skipped = [];
    const rnd = U.rand(20261222), rnd2 = U.rand(777);   // rnd is the phase 1 stream (the slice must not change); rnd2 serves everything new
    const airs = park.map(analyze);
    airs.forEach((A) => { A.reach = A.L + A.tipZ + 6; });
    const solids = [D.terminal[0]].concat(D.buildings.map((b) => b.p || b));
    const polyDist = (q, poly) => { let m = 1e9; for (let i = 0; i < poly.length; i++) m = Math.min(m, U.segDist(q, poly[i], poly[(i + 1) % poly.length])); return m; };
    const inSlice = (x, z) => x >= D.bounds.x0 && x <= D.bounds.x1 && z >= D.bounds.z0 && z <= D.bounds.z1;
    /* the whole field's buildings and roads in 100 m cells, so a placement only looks at what is near it */
    const CELL = 100, bGrid = new Map(), rGrid = new Map(), iGrid = new Map();
    const addTo = (m, x0, z0, x1, z1, v, c) => { for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) { const k = i + ',' + j; (m.get(k) || m.set(k, []).get(k)).push(v); } };
    const nearOf = (m, x, z, r, c) => { const out = new Set(); for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++) for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) for (const v of m.get(i + ',' + j) || []) out.add(v); return out; };
    if (F) {
      for (const b of F.buildings) { b.p._roof = /^(roof|carport)$/.test(b.kind); let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const q of b.p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); } addTo(bGrid, x0, z0, x1, z1, b.p, CELL); }
      for (const r of F.roads) {
        if (r.bridge || r.layer > 0 || !/^(service|unclassified|residential)$/.test(r.kind) || r.service === 'parking_aisle' || r.service === 'driveway') continue;
        const way=AUS.roads.path(r,F.roads);
        for (let i = 1; i < way.length; i++) { const a = way[i - 1], b = way[i]; addTo(rGrid, Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), [a, b, 2.6], CELL); }
      }
    }
    const lineDist = (q, pts) => { let m = 1e9; for (let i = 1; i < pts.length; i++) m = Math.min(m, U.segDist(q, pts[i - 1], pts[i])); return m; };

    /* the jet bridges: where the map draws them, and the run to the door each will be docked to */
    const corridors = [];
    for (const g of gates) {
      if (!g.bridge) continue;
      // an occupied gate's bridge leaves the building along the mapped path and then runs to the aircraft's door
      const path = g.parked ? g.bridge.path.slice(0, -2).concat([[g.parked.door.p[0] + g.parked.door.out[0] * 2, g.parked.door.p[2] + g.parked.door.out[1] * 2]]) : g.bridge.path;
      for (let i = 1; i < path.length; i++) corridors.push([path[i - 1], path[i], 4.8, g.parked]);
      const end = path[path.length - 1];
      corridors.push([g.bridge.gateEnd, end, 4.8, g.parked], [end, end, g.parked ? 4.6 : 8, g.parked]);
    }
    /* vehicle lanes parked equipment must leave open: [points, half width to keep clear] */
    const strip = (z) => 165.25 + 0.02 * (z + 100);        // center of the asphalt road on the apron's east edge
    const stripLane = [[strip(-178), -178], [strip(152), 152]];
    const ring = [[23.12, -201.51]].concat(D.roads[64].p.slice(1, 7), D.roads[45].p.slice(1, 21), [[-322, 96]]);
    const service=F && AUS.roads.eastService(F.roads);
    const east = service ? service.pts : D.roads[43].p.filter((q) => q[1] > -440 && q[1] < 320);
    const lanes = [[ring, 3.8], [east, 5], [stripLane, 4.95]].concat([44, 74, 76, 77, 85, 88, 89].map((i) => [D.roads[i].p, 3.6]));

    const rectOf = (x, z, ry, d, m) => {
      const c = Math.cos(ry), s = Math.sin(ry), f = [c, -s], r = [s, c];
      const P = (a, b) => [x + f[0] * a + r[0] * b, z + f[1] * a + r[1] * b];
      return { c: [P(d.x1 + m, d.w / 2 + m), P(d.x1 + m, -d.w / 2 - m), P(d.x0 - m, -d.w / 2 - m), P(d.x0 - m, d.w / 2 + m)], ax: [f, r], P };
    };
    const hit = (A, B) => {
      for (const ax of A.ax.concat(B.ax)) {
        let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
        for (const q of A.c) { const t = q[0] * ax[0] + q[1] * ax[1]; a0 = Math.min(a0, t); a1 = Math.max(a1, t); }
        for (const q of B.c) { const t = q[0] * ax[0] + q[1] * ax[1]; b0 = Math.min(b0, t); b1 = Math.max(b1, t); }
        if (a1 < b0 || b1 < a0) return false;
      }
      return true;
    };
    /** Put a vehicle down unless it would sit on a bridge, a building, a lane, an aircraft or another vehicle.
        o.near: it is meant to touch the body. o.under: it is meant to stand under a wing. o.lane: it is traffic. */
    function place(type, x, z, ry, o = {}) {
      const d = dims(type), R = rectOf(x, z, ry, d, 0.1), pts = [], fresh = F && !inSlice(x, z);
      const nx = Math.max(2, Math.ceil((d.x1 - d.x0) / 1.2));
      for (let i = 0; i <= nx; i++) for (const b of [-d.w / 2, 0, d.w / 2]) pts.push(R.P(d.x0 + ((d.x1 - d.x0) * i) / nx, b));
      const polys = fresh ? nearOf(bGrid, x, z, 14, CELL) : [], segs = fresh && !o.lane ? nearOf(rGrid, x, z, 14, CELL) : [];
      let why = null;
      for (const q of pts) {
        for (const c of corridors) if (!(o.near && c[3] && c[3] === o.near.p) && U.segDist(q, c[0], c[1]) < c[2]) { why = 'bridge'; break; }
        if (!why) for (const poly of solids) if (U.inside(q, poly) || polyDist(q, poly) < 1.2) { why = 'building'; break; }
        if (!why) for (const poly of polys) if (U.inside(q, poly) || polyDist(q, poly) < 1.2) { why = 'building'; break; }
        if (!why) for (const sg of segs) if (U.segDist(q, sg[0], sg[1]) < sg[2]) { why = 'road'; break; }
        if (!why && !o.lane) for (const ln of lanes) if (lineDist(q, ln[0]) < ln[1]) { why = 'lane'; break; }
        if (!why) for (const A of airs) {
          if (Math.abs(q[0] - A.p.nose[0]) > A.reach || Math.abs(q[1] - A.p.nose[1]) > A.reach) continue;
          const [s, zz] = A.local(q);
          if (A.gate && zz < -1.6 && zz > -A.tipZ - 2 && s > -5 && s < A.rootLE + 1.5) { why = 'bridge side of gate ' + A.gate; break; }
          if (!(o.near && o.near === A) && s > -0.6 && s < A.L + 0.6 && Math.abs(zz) < A.half(s) + 0.45) { why = 'body at ' + (A.gate || A.p.type); break; }
          if (!(o.under && o.under === A) && A.inWing(s, zz, 0.6)) { why = 'wing at ' + (A.gate || A.p.type); break; }
          if (A.wingEng && s > A.lip - 0.5 && s < A.lip + A.eng.len + 0.5 && Math.abs(Math.abs(zz) - A.eng.z) < A.eng.d / 2 + 0.5) { why = 'engine at ' + (A.gate || A.p.type); break; }
        }
        if (why) break;
      }
      if (!why) for (const it of nearOf(iGrid, x, z, 14, 12)) if (it !== o.hitched && hit(R, it.R)) { why = 'overlaps ' + it.type; break; }
      if (why) { skipped.push({ type, x, z, why, group: o.group }); return null; }
      const it = { type, x, z, ry, R, group: o.group || 'parked', blink: !!o.blink, shade: 0.84 + (o.rng || rnd)() * 0.16, tint: o.tint || null };
      items.push(it);
      addTo(iGrid, x, z, x, z, it, 12);
      return it;
    }
    // const clearSpot = (x, z, r) => !corridors.some((c) => U.segDist([x, z], c[0], c[1]) < c[2] - 2.5 + r) && !items.some((it) => hit({ c: [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], ax: [[1, 0], [0, 1]] }, it.R));
    const hose = (pts, r, color) => lines.push({ pts, r, color });
    /** a hose or cable lying on the apron from a to b with some slack, then up to a socket at height y */
    const run = (a, b, y, r, color, slack) => {
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, n = [-dz / L, dx / L], pts = [[a[0], a[2] || r, a[1]]];
      if (a[2]) pts.push([a[0] + dx * 0.04, r, a[1] + dz * 0.04]);
      for (let i = 1; i <= 9; i++) { const t = i / 10, k = Math.sin(t * Math.PI * 2) * slack * (1 - t * 0.3); pts.push([a[0] + dx * t + n[0] * k, r, a[1] + dz * t + n[1] * k]); }
      pts.push([b[0], r, b[1]]);
      if (y) pts.push([b[0], y, b[1]]);
      hose(pts, r, color);
    };

    /* ---- the stands ---- */
    for (const A of airs) {
      const key = A.gate || (A.p.stand !== undefined ? 's' + A.p.stand : 'p' + A.p.standPoint);
      const cfg = STANDS[key] || {}, G = A.gate ? 'gate ' + A.gate : 'stand ' + key;
      const R = SLICE_GATES.has(A.gate) ? rnd : rnd2, Rc = A.gate ? rnd : rnd2;   // the slice's random stream stays as it was
      const put = (type, s, zz, a, o) => { const q = A.world(s, zz); return place(type, q[0], q[1], A.ry(a), Object.assign({ group: G, rng: R }, o)); };
      // chocks fore and aft of the outer main wheels and the nose wheels
      for (const g of [A.gearN, A.gearM]) {
        const span = ((g.axles || 1) - 1) * (g.axleGap || 0), k = g.r / 0.56;
        for (const side of g.z ? [1, -1] : [1]) for (const fa of [-1, 1]) {
          const q = A.world(g.s + fa * (span / 2 + g.r + 0.1 * k), side * (g.z + (g.z ? g.gap : 0)));
          chocks.push({ x: q[0], z: q[1], ry: A.ry(0), s: Math.max(0.6, k) });
        }
      }
      // cones at the wingtips, ahead of the engines and behind the tail
      const tip = A.sp.wing.stations[A.sp.wing.stations.length - 1], spots = [[A.L + 1.6, 0]];
      for (const side of [1, -1]) {
        spots.push([tip.s + tip.c + 0.4, side * (A.tipZ + 0.9)], [A.wingAt(A.tipZ * 0.97).le - 0.9, side * (A.tipZ + 0.3)]);
        if (A.wingEng) spots.push([A.lip - 1.7, side * (A.eng.z + A.eng.d / 2 + 0.2)]);
      }
      for (const [s, zz] of spots) {
        const q = A.world(s, zz);
        if (zz < -1.6 && s < A.rootLE + 1.5) continue;
        if (corridors.some((c) => U.segDist(q, c[0], c[1]) < c[2] - 2)) continue;
        cones.push({ x: q[0], z: q[1], ry: Rc() * 6 });
      }
      // pushback tractor and towbar at the nose
      const tb = cfg.big || cfg.heavy ? 'towbarL' : 'towbar', tg = cfg.big || cfg.heavy ? 'tugL' : 'tug', dt = dims(tb), dg = dims(tg);
      const hook = A.gearN.s - A.gearN.r - 0.12;
      if (cfg.tug || cfg.bar === 'hooked') {
        const tugAt = hook - (dt.x1 - dt.x0) - 0.05 - dg.x1, q = A.world(tugAt, 0), dT = dims(tg);
        const room = !cfg.tug || rectOf(q[0], q[1], A.ry(180), dT, 0.3).c.every((c) => !corridors.some((k) => U.segDist(c, k[0], k[1]) < Math.min(k[2], 3.4)) && !solids.some((poly) => U.inside(c, poly) || polyDist(c, poly) < 2));
        const bar = room && put(tb, hook - dt.x1 + 0.05, 0, 0, { near: A });
        if (bar && cfg.tug) put(tg, tugAt, 0, 180, { near: A, blink: true, hitched: bar });
      }
      if (cfg.bar === 'loose') put(tb, -2.2, 7.4, 24, {});
      // power and air for aircraft that are not on the bridge's supply
      if (cfg.gpu) {
        const it = put('gpu', 1.0, cfg.biz ? 3.1 : 4.9, -96, {});
        if (it) { const a = A.world(1.0, cfg.biz ? 2.2 : 4.0), b = A.world(A.gearN.s - 0.9, 0.5); run([a[0], a[1], 0.9], b, A.bot(A.gearN.s - 0.9) + 0.06, 0.035, '#1b1b1d', 0.5); }
      }
      if (cfg.asu) {
        const it = put('asu', 6.4, 6.3, -90, {});
        if (it) { const a = A.world(6.4, 4.4), b = A.world(A.rootLE - 1.5, 0.7); run([a[0], a[1], 0.8], b, A.bot(A.rootLE - 1.5) + 0.06, 0.075, '#b99a2a', 1.1); }
      }
      // catering at a service door on the right
      let cater = null;
      if (cfg.cater) {
        const dr = cfg.cater === 'fwd' ? A.d1 : cfg.cater === 'mid' ? A.doors[1] : A.dR;
        if (dr) {
          const sc = dr[0] + dr[1] / 2, sill = dr[2] + A.g0, type = 'catering@' + sill.toFixed(2);
          const lat = A.half(sc) + 0.07 + dims(type).x1;
          if (put(type, sc, lat, -90, { near: A, blink: true })) cater = [sc, lat + 4.24];
        }
      }
      // belt loaders at the hold doors on the right, each with its baggage train
      let k = 0;
      const cargo = (sc, sign, n) => {
        const big = cfg.big && sign < 0, half = big ? 1.6 : 0.75;
        let low = 1e9; for (let s = sc - half; s <= sc + half; s += 0.25) low = Math.min(low, A.bot(s));
        const H = big ? Math.floor((low + 0.35) * 10) / 10 : Math.min(3.4, Math.max(1.2, Math.floor((low + 0.3) / 0.2) * 0.2));
        const type = (big ? 'cloader@' : 'loader@') + H.toFixed(1), d = dims(type);
        let reach = 0.3; for (let s = sc - half; s <= sc + half; s += 0.25) reach = Math.max(reach, A.widthAt(s, H + 0.06));
        const lat = reach + 0.2 + d.x1;
        if (!put(type, sc, lat, -90, { near: A, blink: true })) return;
        const pitch = big ? 3.26 : 3.94, first = sc + sign * 0.85, uw = dims(big ? 'dolly' : 'cartE').w / 2;
        let line = lat - d.x0 + 0.55 + uw;
        if (cater && (cater[0] - sc) * sign > -3 && Math.abs(cater[0] - sc) < n * pitch + 6) line = Math.max(line, cater[1] + 0.45 + uw);
        let i = 0, last = null;
        for (; i < n; i++) {
          const kind = big ? (i % 3 === 2 ? 'dollyV' : 'dollyU') : 'cart' + ((cfg.mix || 'B')[k++ % (cfg.mix || 'B').length]);
          const it = put(kind, first + sign * i * pitch, line, sign < 0 ? 0 : 180, { hitched: last });
          if (!it) break;
          last = it;
        }
        if (i === n && n > 1 && R() < 0.8) put('tractor', first + sign * ((n - 1) * pitch + (big ? (SLICE_GATES.has(A.gate) ? 3.3 : 3.55) : 3.9)), line, sign < 0 ? 0 : 180, { blink: true, hitched: last });
      };
      if (cfg.fwd) cargo(A.fwdCargo, -1, cfg.fwd);
      if (cfg.aft) { let te = 0; for (let z = 2; z <= 9; z += 0.5) te = Math.max(te, A.wingAt(z).te); cargo(cfg.big ? A.L * 0.755 : Math.max(A.aftCargo || A.L * 0.7, te + 1.85), 1, cfg.aft); }
      if (cfg.big) {   // a second train of containers waiting its turn
        let last = null;
        for (let i = 0; i < 3; i++) last = put(i === 1 ? 'dollyV' : i ? 'dolly' : 'dollyU', 23.5 + i * 3.26, 16, 0, { hitched: last }) || last;
      }
      // fuel: the refueler stands ahead of the right wing, outboard of the engine (under the wing of the wide-body)
      if (cfg.fuel) {
        const df = dims('fuel');
        if (cfg.big) {
          const zc = A.eng.z + A.eng.d / 2 + 1.7 + df.w / 2, w = A.wingAt(zc), it = put('fuel', (w.le + w.te) / 2 + 0.6, zc, 0, { under: A, blink: true });
          if (it) { const a = A.world((w.le + w.te) / 2 + 1.0, zc - 1.3), b = A.world(w.le + 2.2, zc - 3.6); run([a[0], a[1], 0.95], b, A.wingAt(zc - 3.6).under, 0.05, '#1b1b1d', 0.5); }
        } else {
          const zi = Math.max(A.wingEng ? A.eng.z + A.eng.d / 2 + 5.6 : 8, 11.9), w = A.wingAt(zi), sc = w.le - 1.0 - df.x1, it = put('fuel', sc, zi + df.w / 2, 0, { blink: true });
          if (it) { const zf = Math.min(zi - 1.2, A.tipZ * 0.62), wf = A.wingAt(zf), a = A.world(sc + 0.4, zi + 0.02), b = A.world(wf.le + 0.75, zf); run([a[0], a[1], 0.95], b, wf.under, 0.05, '#1b1b1d', 0.6); }
        }
      }
      // lavatory truck under the tail, right side
      if (cfg.lav && A.dR) { const s = A.dR[0] - 0.4; put('lav', s, A.half(s - 2.5) + 0.5 + 1.05, 180, { near: A, blink: true }); }

      /* ---- phase 2: aircraft away from the gates, and the equipment only they need ---- */
      const first = (spots, type, o) => { for (const [s, zz, a] of spots) { const it = put(type, s, zz, a, o); if (it) return it; } return null; };
      if (cfg.main && A.main) {   // 767 freighter: a main-deck loader at the left cargo door, pallets waiting on dollies behind it
        const [m0, m1, ys] = A.main, sc = (m0 + m1) / 2, H = Math.floor((ys + A.g0 - 0.04) * 10) / 10, type = 'cloader@' + H.toFixed(1), d = dims(type);
        let reach = 0.3; for (let s = m0; s <= m1; s += 0.25) reach = Math.max(reach, A.widthAt(s, H + 0.06));
        const lat = reach + 0.2 + d.x1;
        if (put(type, sc, -lat, 90, { near: A, blink: true })) {
          const dp = dims('dollyP'), pitch = dp.x1 - dp.x0 + 0.12, line = -(lat - d.x0 + 0.55 + dp.w / 2);
          let last = null, i = 0;
          for (; i < cfg.main; i++) { const it = put(i === 2 ? 'dollyQ' : 'dollyP', sc - 0.6 - i * pitch, line, 0, { hitched: last }); if (!it) break; last = it; }
          if (i === cfg.main) put('tractor', sc - 0.6 - (cfg.main - 1) * pitch - (dp.x1 + 1.45 + 0.15), line, 0, { blink: true, hitched: last });
        }
      }
      if (cfg.train2) {   // a second train, loaded cans and pallets, waiting its turn on the right
        const zr = A.half(12) + 6.4; let last = null;
        for (let i = 0; i < 4; i++) last = put(['dollyU', 'dollyP', 'dollyV', 'dollyQ'][i], 5 + i * 4.1, zr, 0, { hitched: last }) || last;
        put('tractor', 5 - 3.9, zr, 0, { blink: true, hitched: last });
      }
      if (cfg.cargoVan) {   // a Caravan: the van backs up to the big aft door on the left, behind the wing
        const d = dims(cfg.cargoVan), s = A.rootTE + 2.6;
        first([[s, -(A.half(s) + 1.3 - d.x0), -90], [s + 1, -(A.half(s) + 1.3 - d.x0), -90]], cfg.cargoVan, { near: A, blink: true });
        put('cartE', s + 4.0, -(A.half(s) + 3.2), 0, {});
      }
      if (cfg.ops) first([[-7.5, 5.0, 170], [-7.5, -5.0, 190], [A.L * 0.5, A.half(8) + 14, 180]], cfg.ops, { blink: cfg.ops === 'pickupY' });
      if (cfg.tugS) {   // the small tug on its towbar, ahead of the nose wheel
        const hook = A.gearN.s - A.gearN.r - 0.1, dtS = dims('towbarS'), dgS = dims('tugS');
        const bar = put('towbarS', hook - dtS.x1 + 0.05, 0, 0, { near: A });
        if (bar) put('tugS', hook - (dtS.x1 - dtS.x0) - 0.05 - dgS.x1, 0, 180, { near: A, blink: true, hitched: bar });
      }
      if (cfg.fuelS) {   // the FBO fuel truck ahead of the right wing, nose to the aircraft's side, hose up to the tank
        const df = dims('refuelS'), zi = Math.max(5.5, A.tipZ * 0.5), w = A.wingAt(zi), sc = w.le - 1.5 - df.x1;
        const it = put('refuelS', sc, zi + df.w / 2 + 0.8, 0, { blink: true });
        if (it) { const zf = Math.min(zi - 0.5, A.tipZ * 0.45), wf = A.wingAt(zf), a = A.world(sc + 0.4, zi + 0.8), b = A.world(wf.le + 0.9, zf); run([a[0], a[1], 0.95], b, wf.under, 0.04, '#1b1b1d', 0.5); }
      }
      if (cfg.car) {   // a courtesy car beside the airstair door
        const d0 = A.d1, s = d0[0] + 3.2, tint = cfg.car === 'suv' ? '#4a4f56' : '#5d636b';
        first([[s, -(A.half(s) + 3.6), 180], [s + 2, -(A.half(s) + 4.2), 0], [s - 3, -(A.half(s) + 4.4), 15]], cfg.car, { tint });
      }
      if (cfg.golf) first([[7.0, -(A.half(7) + 4.8), 40], [2.0, -(A.half(2) + 5.0), 0], [-4.5, -6.0, 120], [A.L * 0.75, -(A.half(A.L * 0.7) + 4.5), 180]], 'golf', {});
      if (cfg.stairs && A.d1) {   // a remote stand: stairs at the forward left door, the apron bus at their foot
        const sc = A.d1[0] + A.d1[1] / 2, H = Math.round((A.d1[2] + A.g0) * 10) / 10, type = 'stairs@' + H.toFixed(1), d = dims(type);
        const lat = Math.max(A.widthAt(sc, H + 0.4), 0.4) + 0.1 + d.x1;
        if (put(type, sc, -lat, 90, { near: A, blink: true })) first([[sc + 1.5, -(lat - d.x0 + 0.5 + 1.28), 0], [sc + 4, -(lat - d.x0 + 0.5 + 1.28), 0], [sc + 6, -(lat - d.x0 + 3), 0]], 'bus', {});
      }
    }

    /* ---- equipment waiting beside the terminal, as in the aerial photograph ---- */
    const hd = (deg) => Math.atan2(Math.cos(deg * RAD), Math.sin(deg * RAD));   // compass heading to rotation.y
    const row = (types, x, z, heading, n, dx, dz, o) => { for (let i = 0; i < n; i++) { const t = types[i % types.length]; if (t) place(t, x + dx * i, z + dz * i, hd(heading), Object.assign({ group: 'staging' }, o)); } };
    // north face, in the shade of the building between the bridges
    row(['cartE', 'cartE', 'cartC', 'cartE', 'cartB', 'cartE', null, 'cartC', 'cartE'], -187, -56.2, 0, 9, 2.02, 0);
    row(['van', 'pickup', null, 'tractor'], -189, -66.5, 90, 4, 6.6, 0);
    row(['cartC', 'cartE', 'cartE', 'cartB', 'cartE', 'cartE', 'cartC'], -148.5, -57.2, 0, 7, 2.02, 0);
    row(['gpu', 'gpu', 'asu'], -121.5, -57.5, 0, 3, 2.6, 0);
    row(['loader', 'loader', null, 'tug'], -89, -58.6, 0, 4, 2.7, 0);
    row(['towbar', 'towbar'], -77.5, -60, 0, 2, 1.3, 0);
    row(['pickup', 'van'], -52.5, -67.2, 90, 2, 6.8, 0);
    row(['dollyU', 'dollyV', 'dolly', 'dollyU'], 3, -66, 200, 4, 1.1, 3.1);
    // south face
    row(['cartE', 'cartB', 'cartE', 'cartC', 'cartE'], -243, 1.6, 0, 5, 2.02, 0);
    row(['cartC', 'cartC', 'cartE', 'cartC', 'cartE'], -199, 5.5, 0, 5, 2.02, 0);
    row(['cartE', 'cartC', 'cartE', 'cartE', 'cartB', 'cartC'], -131, -3.5, 90, 6, 0, 2.02);
    row(['van', 'van', 'pickup'], -150.5, -7.2, 0, 3, 3.2, 0);
    row(['tractor', 'gpu', 'gpu'], -119.5, -8.4, 0, 3, 2.6, 0);
    row(['lav'], -99, -8.2, 90, 1, 0, 0);
    row(['pickupY', 'van'], -9.5, 0.5, 0, 2, 3.4, 0);
    row(['loader', 'tractor'], -45, -1, 300, 2, 3.2, 1.6);
    // the parking strip along the east edge road: carts side by side, a row of dollies, a few vehicles
    for (let z = -72; z <= -33; z += 2.04) if (rnd() > 0.14) place(['cartE', 'cartE', 'cartC', 'cartE', 'cartB'][Math.floor(rnd() * 5)], strip(z) + 7.5, z, hd(270), { group: 'east strip' });
    for (let z = -175; z <= -133; z += 2.12) if (rnd() > 0.2) place(rnd() < 0.3 ? (rnd() < 0.5 ? 'dollyU' : 'dollyV') : 'dolly', strip(z) + 7.35, z, hd(270), { group: 'east strip' });
    row(['van', 'pickup', 'tractor'], strip(-104) + 6.6, -104, 0, 3, 0.22, 11);
    row(['pickup', 'van', 'pickupY'], strip(-12) + 6.6, -12, 180, 3, 0.2, 9.5);
    // the equipment yard at the south end of that road, and the row along the apron's south edge
    row(['loader', 'loader', 'loader', 'tug', 'tug', 'tugL'], 171.2, 162, 270, 6, 0, 3.0);
    row(['towbar', 'towbar', 'towbarL', 'gpu', 'gpu', 'asu'], 170.6, 181.5, 270, 6, 0, 2.6);
    row(['catering', 'catering', 'fuel', 'catering', 'fuel', 'lav'], 118, 243.2, 0, 6, 4.4, 0);
    row(['cartE', 'cartE', 'cartC', 'cartE', 'cartE', 'cartC', 'cartE', 'cartE'], 68, 237, 0, 8, 2.02, 0);
    // stopped on the strip road, each on the right-hand side
    place('tractor', strip(44) + 2.4, 44, hd(0), { lane: true, group: 'east strip', blink: true });
    place('cartE', strip(47.9) + 2.4, 47.9, hd(0), { lane: true, group: 'east strip' });
    place('cartE', strip(51.8) + 2.4, 51.8, hd(0), { lane: true, group: 'east strip' });
    place('pickup', strip(-64) - 2.4, -64, hd(180), { lane: true, group: 'east strip' });

    // The same clearance checks as working vehicles apply to parked carts.
    // A separate random stream keeps the rest of the traffic reproducible.
    if (F) {
      lanes.push([AUS.westDrive,3.6]);
      const staging = { group: 'west staging', rng: U.rand(19990523) };
      for (const [x,z,side,pitch,types] of AUS.westBays)
        row(types,x,z,side < 0 ? 0 : 180,types.length,pitch,-0.02*pitch,staging);
    }

    /* ---- traffic: [route, reversed, where along it (0 to 1), speed in m/s, members] ---- */
    // Adjacent fillets can share a midpoint. A zero-length tangent there
    // would kick both offset lanes sideways as the vehicles pass it.
    const eastPath=U.fillet(east,14,2).filter((p,i,line)=>!i || U.dist(p,line[i-1])>0.01);
    const routes = { ring: U.fillet(ring, 9, 1.5), east: eastPath };
    const units = [
      ['ring', false, 0.30, 6.2, ['tractor', 'cartB', 'cartB', 'cartC', 'cartB']],
      ['ring', false, 0.66, 7.5, ['pickup']],
      ['ring', false, 0.93, 6.6, ['catering']],
      ['ring', true, 0.16, 6.0, ['tractor', 'dollyU', 'dollyV', 'dollyU']],
      ['ring', true, 0.52, 7.2, ['van']],
      ['ring', true, 0.80, 5.6, ['tug', 'towbar']],
      ['east', false, 0.50, 9.5, ['pickupY']],
      ['east', false, 0.86, 9.5, ['fuel']],
      ['east', true, 0.40, 8.4, ['van']],
      ['east', true, 0.71, 8.4, ['pickup']],
    ];

    if(service) units.push(['east',false,0.15,9.5,['van']],['east',true,0.10,8.4,['pickup']]);

    /* ---- the roads: traffic and parked vehicles on the airside service roads, the landside roads and the lots ---- */
    const traffic = [];
    if (F && AUS.zoneOf) {
      const zoneOf = AUS.zoneOf, rr = rnd2, pick = (a) => a[Math.floor(rr() * a.length)];
      const kinds = /^(service|unclassified|residential|secondary|secondary_link|tertiary|tertiary_link|trunk|trunk_link)$/;
      /* road class and the width the ground piece paints for it (pieces/ground.js, landside roads by class) */
      const crossing=AUS.roads.boulevardCrossings(F.roads), freeway=AUS.roads.highway(F.roads);
      const corridor=AUS.roads.spirit(F.roads);
      const roadInfo = (r) => {
        if (r.bridge || r.layer > 0 || !kinds.test(r.kind) || /^(parking_aisle|driveway|drive-through|alley)$/.test(r.service)) return null;
        if(freeway.frontage.has(r) && r.oneway){
          const lanes=r.lanes||1;
          return {w:AUS.roads.width(r),lanes,oneway:true,sig:'frontage-'+lanes};
        }
        if(r===F.roads[571]) return {w:6.5,lanes:1,oneway:true,sig:'hotel-exit'};
        const main = r.kind === 'secondary' || r.kind === 'secondary_link' || (r.lanes === 2 && AUS.util.garageDrive(r)), lanes = main ? Math.max(2, r.lanes || 2) : 1;
        const w = main ? lanes * 3.55 + 1.2 : r.kind === 'unclassified' ? 7.4 : r.oneway ? 5.2 : 6.6;
        return { w, lanes, oneway: !!r.oneway, sig: (main ? 'm' : 's') + (r.oneway ? 1 : 0) + lanes + Math.round(w) };
      };
      const aw = (r) => (r.kind === 'service' && r.service === 'parking_aisle' ? 6 : r.service === 'driveway' ? 4.5 : (roadInfo(r) || { w: 5 }).w);
      // 1. split the roads at the zone edges, resample to 3 m and join end to end into chains of one class
      // The scenery boundary at the west gates cuts straight across the
      // apron. Test the whole drive against the actual apron footprints,
      // including the infill at the new stands, even when a gate is empty.
      const aprons=F.aprons.map(a=>a.p).concat(AUS.westInfill).map(ring=>{
        const xs=ring.map(q=>q[0]), zs=ring.map(q=>q[1]);
        return {ring,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};
      });
      const nearApron=([x,z],gap)=>aprons.some(a=>
        x>a.x0-gap && x<a.x1+gap && z>a.z0-gap && z<a.z1+gap &&
        (U.inside([x,z],a.ring) || polyDist([x,z],a.ring)<gap));
      const segs = [];
      for (const r of F.roads) {
        // The raised ramp and its exit are driven at deck height in context.
        if(r===F.roads[332] || r===F.roads[807] || r===F.roads[858] || r===F.roads[983]) continue;
        if(AUS.pieces.context?.parking.drives.some(id=>r===F.roads[id])) continue;
        if(r===F.roads[2080]) continue; // restricted west service drive beside the ramp
        if(r===service?.south || AUS.pieces.context?.lowerRoads.some(id=>r===F.roads[id])) continue;
        if(crossing.members.has(r) || freeway.members.has(r) || (freeway.tails.has(r) && !freeway.frontage.has(r))) continue; // carried by the sloped lanes in context.js
        const info = roadInfo(r); if (!info) continue;
        let run = [];
        const flush = () => { if (run.length > 1 && U.length(run) > 20) segs.push(Object.assign({ pts: U.resample(run, 3), used: false }, info)); run = []; };
        // Join the short turn, span and Hotel Drive before the 20 m
        // traffic filter so a car cannot appear at the end of the bridge.
        const route = r===F.roads[1676] && corridor.hotel ? corridor.hotel :
          r===service?.north ? service.approach : freeway.tails.get(r) || AUS.roads.path(r,F.roads);
        for (const q of route) { const z = zoneOf(q[0], q[1]); if (z === 'airside' || z === 'landside' || freeway.frontage.has(r)) run.push(q); else flush(); }
        flush();
      }
      const key = (q) => q[0].toFixed(1) + ',' + q[1].toFixed(1), starts = new Map(), ends = new Map();
      for (const sg of segs) { (starts.get(key(sg.pts[0])) || starts.set(key(sg.pts[0]), []).get(key(sg.pts[0]))).push(sg); const e = key(sg.pts[sg.pts.length - 1]); (ends.get(e) || ends.set(e, []).get(e)).push(sg); }
      const dirOf = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
      const chains = [];
      for (const sg of segs) {
        if (sg.used) continue;
        sg.used = true;
        const ch = { pts: sg.pts.slice(), info: sg };
        for (let n = 0; n < 30; n++) {
          const end = ch.pts[ch.pts.length - 1], d0 = dirOf(ch.pts[ch.pts.length - 4] || ch.pts[0], end);
          let best = null, bd = 0.5;
          for (const c of starts.get(key(end)) || []) if (!c.used && c.sig === sg.sig) { const d = d0[0] * dirOf(c.pts[0], c.pts[Math.min(3, c.pts.length - 1)])[0] + d0[1] * dirOf(c.pts[0], c.pts[Math.min(3, c.pts.length - 1)])[1]; if (d > bd) { bd = d; best = [c, false]; } }
          if (!sg.oneway) for (const c of ends.get(key(end)) || []) if (!c.used && c.sig === sg.sig) { const cp = c.pts.slice().reverse(), dd = dirOf(cp[0], cp[Math.min(3, cp.length - 1)]), d = d0[0] * dd[0] + d0[1] * dd[1]; if (d > bd) { bd = d; best = [c, true]; } }
          if (!best) break;
          best[0].used = true;
          const add = best[1] ? best[0].pts.slice().reverse() : best[0].pts;
          ch.pts = ch.pts.concat(add.slice(1));
        }
        chains.push(ch);
      }
      const PAL = ['#f2f2f0', '#e6e7e8', '#f2f2f0', '#2a2d31', '#3d4147', '#9ca2a8', '#a8a8a6', '#a52b2b', '#2a4470', '#6d7378', '#e9e4d4', '#1f1f22'];
      // 2. cut each chain where it comes near an aircraft or the equipment parked beside one
      const iNear = (q) => nearOf(iGrid, q[0], q[1], 14, 12);
      const blocked = (q, margin) => {
        for (const A of airs) {
          if (Math.abs(q[0] - A.p.nose[0]) > A.reach + 6 || Math.abs(q[1] - A.p.nose[1]) > A.reach + 6) continue;
          const [s, zz] = A.local(q);
          if (s > -7 && s < A.L + 6 && Math.abs(zz) < A.half(Math.max(0, Math.min(A.L, s))) + 5) return true;
          if (A.inWing(s, zz, 5)) return true;
        }
        for (const it of iNear(q)) { const d = dims(it.type), c = Math.cos(it.ry), sn = Math.sin(it.ry), dx = q[0] - it.x, dz = q[1] - it.z, a = c * dx - sn * dz, b = sn * dx + c * dz; if (a > d.x0 - margin && a < d.x1 + margin && Math.abs(b) < d.w / 2 + margin) return true; }
        return false;
      };
      // vehicles waiting beside the airside roads, on the right-hand shoulder (placed first, so the traffic is cut around them)
      let waiting = 0;
      for (const run of chains.map((c) => ({ pts: c.pts, info: c.info })).sort(() => rr() - 0.5)) {
        const mid = run.pts[Math.floor(run.pts.length / 2)];
        if (zoneOf(mid[0], mid[1]) !== 'airside' || waiting >= 40 || U.length(run.pts) < 180 || rr() > 0.5) continue;
        const d = 30 + rr() * (U.length(run.pts) - 60), at = U.at(run.pts, d), type = pick(['pickup', 'van', 'pickupY', 'tractor', 'stepvan', 'suv']);
        const off = -(run.info.w / 2 + 1.7 + dims(type).w / 2), nx = at.dir[1], nz = -at.dir[0];
        if (place(type, at.p[0] + nx * off, at.p[1] + nz * off, Math.atan2(-at.dir[1], at.dir[0]) + (rr() < 0.5 ? 0 : Math.PI), { group: 'road', rng: rr, tint: type === 'suv' ? pick(PAL) : null, lane: true })) waiting++;
      }
      const runs = [];
      for (const ch of chains) {
        let cur = [];
        const margin = 2.4 + ch.info.w / 2 * 0.5;
        const close = () => { if (cur.length > 40) runs.push({ pts: cur, info: ch.info }); cur = []; };
        for (const q of ch.pts) {
          // Allow for lane offset, vehicle overhang and the 3 m sample interval.
          if (blocked(q, margin) || (zoneOf(...q)==='landside' && nearApron(q,ch.info.w/2+5))) close();
          else cur.push(q);
        }
        close();
      }
      // 3. traffic, one lane at a time so that everything on a lane keeps one speed and never overtakes
      const SIZE = { tractor: [1.45, 1.45], cartB: [2.34, 1.58], cartC: [2.34, 1.58], cartE: [2.34, 1.58], dollyU: [2.05, 1.2], dollyV: [2.05, 1.2], dollyP: [2.2, 1.75], tug: [2.36, 2.36], towbar: [2.3, 2.25] };
      const hitch = (t) => SIZE[t] || [dims(t).x1, -dims(t).x0];
      const AIR = [['pickup'], ['pickup'], ['pickupY'], ['van'], ['van'], ['stepvan'], ['boxtruck'], ['bus'], ['fuel'], ['catering'], ['tractor', 'cartE', 'cartB', 'cartC', 'cartE'], ['tractor', 'cartB', 'cartE', 'cartE'], ['tractor', 'dollyU', 'dollyV', 'dollyU'], ['tractor', 'dollyP', 'dollyP', 'dollyQ'], ['suv'], ['refuelS']];
      const LAND = [['sedan'], ['sedan'], ['sedan'], ['sedan'], ['suv'], ['suv'], ['sedan'], ['van'], ['pickup'], ['stepvan'], ['boxtruck'], ['bus']];
      const budget = { airside: 64, landside: 96 };
      const order = runs.map((r) => ({ r, k: rr() })).sort((a, b) => a.k - b.k).map((x) => x.r);
      const spurs=[951,952].map(id=>F.roads[id].p);
      for (const run of order) {
        const mid = run.pts[Math.floor(run.pts.length / 2)], zone = zoneOf(mid[0], mid[1]), L = U.length(run.pts), info = run.info;
        if (L < 110 || budget[zone] === undefined || budget[zone] <= 0) continue;
        // The service loop joins Spirit of Texas at both ends. Spawn
        // behind the stop lines, away from the crossing lanes.
        const serviceLoop=zone==='landside' && spurs.some(loop=>
          U.dist(run.pts[0],loop[0])<3 && U.dist(run.pts.at(-1),loop.at(-1))<3);
        const perLane = Math.max(1, Math.min(3, Math.round(L / (zone === 'landside' ? 160 : 420))));
        const lanesList = [];
        if (info.oneway) { for (let i = 0; i < info.lanes; i++) lanesList.push([false, (i - (info.lanes - 1) / 2) * 3.55 * -1]); }
        else { lanesList.push([false, -(info.w / 4) - (info.lanes > 2 ? 1.8 : 0)], [true, -(info.w / 4) - (info.lanes > 2 ? 1.8 : 0)]); }
        for (const [rev, off] of lanesList) {
          if (budget[zone] <= 0) break;
          const base=rev ? run.pts.slice().reverse() : run.pts;
          const full=info.oneway ? U.offset(base,off) : AUS.roads.surfaceLane(base,off,F.roads);
          const path=serviceLoop ? full.slice(5,-5) : full, len=U.length(path);
          // A merged chain can start on a service road outside the public
          // zone. Check its offset lane before assigning any passenger cars.
          if(zone==='landside' && path.some(q=>nearApron(q,5))) continue;
          const speed = zone === 'landside' ? (info.main ? 10 + rr() * 5 : 6.5 + rr() * 2) : 5.5 + rr() * 3, tail = 40;
          for (let i = 0; i < perLane; i++) {
            const type = pick(zone === 'landside' ? LAND : AIR), members = [];
            let back = 0;
            type.forEach((t, k) => { if (k) back += hitch(type[k - 1])[1] + hitch(t)[0] + 0.06; members.push({ type: t, back, tint: t === 'sedan' || t === 'suv' ? pick(PAL) : null }); });
            if (type[0] === 'sedan' && zone === 'landside' && rr() < 0.18) members[0].tint = '#e8b61c';   // a few taxis
            traffic.push({ members, path, len, speed, d0: ((i + rr() * 0.8) / perLane) * (len + tail + back), tail: tail + back, zone });
            budget[zone]--;
          }
        }
      }
      // Landside owns all public parking, including its painted bays.
      // Keep this equipment layer in the airside lots on every board reload.
      const lots = F.parking.map((l) => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const q of l.p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); } return { ring: l.p, x0, x1, z0, z1 }; });
      const roadG = new Map();
      F.roads.forEach((r, ri) => { if (r.kind === 'footway' || r.kind === 'path' || r.bridge || r.layer > 0) return; const w = aw(r) / 2; for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i]; addTo(roadG, Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), [a, b, w, ri], 50); } });
      const cands = [];
      F.roads.forEach((r, ri) => {
        if (r.service !== 'parking_aisle' || r.bridge || r.layer > 0) return;
        const m = r.p[Math.floor(r.p.length / 2)], z = zoneOf(m[0], m[1]);
        if (z !== 'airside') return;
        const pts = U.resample(r.p, 2.8);
        for (let i = 1; i < pts.length - 1; i++) {
          const dr = dirOf(pts[i - 1], pts[i + 1]), n = [dr[1], -dr[0]];
          for (const side of [1, -1]) {
            const c = [pts[i][0] + n[0] * side * 5.55, pts[i][1] + n[1] * side * 5.55];
            const sg = side * (rr() < 0.5 ? 1 : -1);
            cands.push({ c, ry: Math.atan2(-n[1] * sg, n[0] * sg), ri, k: rr() });
          }
        }
      });
      cands.sort((a, b) => a.k - b.k);
      let cars = 0;
      // Keep the former airside share of the field-wide vehicle budget.
      const CAP = 150;
      for (const cd of cands) {
        if (cars >= CAP) break;
        const [x, z] = cd.c, lot = lots.find((l) => x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1 && U.inside(cd.c, l.ring));
        if (!lot || zoneOf(x, z) !== 'airside') continue;
        const type = rr() < 0.62 ? 'sedan' : 'suv', d = dims(type), R = rectOf(x, z, cd.ry, d, 0.25);
        let bad = false;
        for (const q of R.c.concat([cd.c])) {
          if (zoneOf(...q)!=='airside' || !U.inside(q, lot.ring)) { bad = true; break; }
          for (const poly of nearOf(bGrid, q[0], q[1], 2, CELL)) if (!poly._roof && (U.inside(q, poly) || polyDist(q, poly) < 0.6)) { bad = true; break; }
          if (bad) break;
          for (const sg of nearOf(roadG, q[0], q[1], 8, 50)) if (sg[3] !== cd.ri && U.segDist(q, sg[0], sg[1]) < sg[2] + 0.4) { bad = true; break; }
          if (bad) break;
        }
        if (bad) continue;
        for (const A of airs) if (Math.abs(x - A.p.nose[0]) < A.reach && Math.abs(z - A.p.nose[1]) < A.reach) { bad = true; break; }
        if (bad) continue;
        for (const it of nearOf(iGrid, x, z, 8, 12)) if (hit(R, it.R)) { bad = true; break; }
        if (bad) continue;
        const it = { type, x, z, ry: cd.ry, R, group: 'lot', blink: false, shade: 1, tint: pick(PAL) };
        items.push(it); addTo(iGrid, x, z, x, z, it, 12); cars++;
      }
    }
    // The terminal district has continuous, level-aware routes of its own.
    // Avoid a second stream wrapping on individual mapped road segments.
    // Neither short service spur has a through movement at its T junction.
    // Do not spawn shuttles in the live lanes of Employee or Spirit of Texas.
    const stubs=[F.roads[1707].p.at(-1),F.roads[2623].p[0]];
    const independent=traffic.filter(t=>{
      if(t.zone!=='landside')return true;
      if(stubs.some(p=>U.dist(t.path[0],p)<3 || U.dist(t.path.at(-1),p)<3))return false;
      if(U.dist(t.path[0],F.roads[751].p[0])<3)return false; // carried across the bridge
      return !t.path.some(([x,z])=>x>-850 && x<35 && z< -42 && z>-795);
    });
    return { items, cones, chocks, lines, skipped, routes, units, airs, traffic:independent };
  }

  /* ---------------------------------------------------------------- the atlas ------------------------------ */
  function paintAtlas(kit) {
    const SIZE = 2048, TILES = {}, mats = [], glow = [];
    const R = kit.rand(11);
    const map = kit.canvasTexture(SIZE, SIZE, (g) => {
      g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, SIZE, SIZE);
      const tile = (name, x, y, w, h, rough, metal, draw, extra) => {
        TILES[name] = Object.assign({ x, y, w, h }, extra); mats.push([x, y, w, h, rough, metal]);
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(w, h); g.restore();
      };
      const fill = (c, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
      const speckle = (w, h, n, c, a, s0, s1) => { g.fillStyle = c; for (let i = 0; i < n; i++) { g.globalAlpha = a * (0.3 + R() * 0.7); const s = s0 + R() * (s1 - s0); g.fillRect(R() * w, R() * h, s, s * (0.5 + R())); } g.globalAlpha = 1; };
      const scratches = (w, h, n, c, a) => { g.strokeStyle = c; for (let i = 0; i < n; i++) { g.globalAlpha = a * R(); g.lineWidth = 0.6 + R() * 1.4; const x = R() * w, y = R() * h, l = 6 + R() * 50, an = R() * 6.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l * 0.4); g.stroke(); } g.globalAlpha = 1; };
      const blotch = (w, h, n, c, a, r0, r1) => { for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, r = r0 + R() * (r1 - r0), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c.replace('A', String(a * (0.4 + R() * 0.6)))); gr.addColorStop(1, c.replace('A', '0')); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } };
      const wear = (w, h, k = 1) => { blotch(w, h, 10 * k, 'rgba(70,62,52,A)', 0.12, w * 0.05, w * 0.22); speckle(w, h, 240 * k, '#3a342c', 0.18, 1, 3); scratches(w, h, 30 * k, '#55504a', 0.35); speckle(w, h, 14 * k, '#7a4f2c', 0.5, 2, 6); };
      const grime = (w, h, from) => { const gr = g.createLinearGradient(0, h * from, 0, h); gr.addColorStop(0, 'rgba(58,50,42,0)'); gr.addColorStop(1, 'rgba(58,50,42,0.5)'); g.fillStyle = gr; g.fillRect(0, h * from, w, h * (1 - from)); };
      const stripes = (w, h, a, b, period) => { fill(a, w, h); g.fillStyle = b; for (let x = -h; x < w + h; x += period) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + period / 2, h); g.lineTo(x + period / 2 + h, 0); g.lineTo(x + h, 0); g.fill(); } };
      const label = (w, h, str, color, size, weight) => { g.fillStyle = color; g.font = `${weight || 800} ${Math.round(h * (size || 0.6))}px "Helvetica Neue", Helvetica, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(str, w / 2, h * 0.53, w * 0.94); };

      tile('paint', 0, 0, 512, 512, 0.5, 0.05, (w, h) => { fill('#f2f0ea', w, h); wear(w, h, 2); }, { m: 4 });
      tile('panel', 512, 0, 512, 512, 0.5, 0.05, (w, h) => {
        fill('#f2f0ea', w, h); wear(w, h, 2);
        g.strokeStyle = 'rgba(60,54,48,0.13)'; g.lineWidth = 2;
        for (let i = 0; i < 26; i++) { const x = R() * w, y = R() * h * 0.3; g.globalAlpha = 0.3 + R() * 0.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 4, y + 60 + R() * 260); g.stroke(); }
        g.globalAlpha = 1; grime(w, h, 0.62); speckle(w, h * 1, 160, '#3b332a', 0.3, 1, 4);
      }, { m: 4, vfull: true });
      tile('steel', 1024, 0, 256, 256, 0.5, 0.65, (w, h) => {
        fill('#666b70', w, h);
        g.fillStyle = 'rgba(235,238,240,0.5)';
        for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { g.save(); g.translate(x + 8 + ((y / 16) % 2) * 8, y + 8); g.rotate(((x + y) / 16) % 2 ? 0.7 : -0.7); g.fillRect(-5, -1.3, 10, 2.6); g.restore(); }
        blotch(w, h, 8, 'rgba(25,22,20,A)', 0.35, 20, 70); speckle(w, h, 120, '#1e1b18', 0.3, 1, 4);
      }, { m: 2 });
      tile('tread', 1280, 0, 256, 256, 0.95, 0, (w, h) => {
        fill('#1b1b1c', w, h); g.fillStyle = '#0b0b0b';
        for (const y of [0.28, 0.5, 0.72]) g.fillRect(0, h * y - 6, w, 12);
        for (let x = 20; x < w; x += 64) { g.fillRect(x, 0, 10, h * 0.2); g.fillRect(x + 32, h * 0.8, 10, h * 0.2); }
        speckle(w, h, 200, '#8a8072', 0.12, 1, 3);
      });
      tile('wheel', 1536, 0, 256, 256, 0.7, 0.25, (w, h) => {
        fill('#161617', w, h);
        const c = w / 2, disc = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, r * c, 0, 7); g.fill(); };
        disc(1.0, '#1c1c1d'); disc(0.93, '#232324'); disc(0.9, '#1a1a1b');
        g.strokeStyle = 'rgba(150,150,150,0.25)'; g.lineWidth = 3; g.beginPath(); g.arc(c, c, 0.78 * c, 0.3, 1.5); g.stroke(); g.beginPath(); g.arc(c, c, 0.78 * c, 3.4, 4.5); g.stroke();
        const gr = g.createRadialGradient(c, c, 0, c, c, 0.62 * c); gr.addColorStop(0, '#8f9499'); gr.addColorStop(0.55, '#70757a'); gr.addColorStop(0.9, '#a9aeb2'); gr.addColorStop(1, '#5a5e62');
        g.fillStyle = gr; g.beginPath(); g.arc(c, c, 0.62 * c, 0, 7); g.fill();
        for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; g.fillStyle = '#26282b'; g.beginPath(); g.arc(c + Math.cos(a) * 0.4 * c, c + Math.sin(a) * 0.4 * c, 0.085 * c, 0, 7); g.fill(); g.fillStyle = '#c9cdd0'; g.beginPath(); g.arc(c + Math.cos(a + 0.52) * 0.2 * c, c + Math.sin(a + 0.52) * 0.2 * c, 0.035 * c, 0, 7); g.fill(); }
        disc(0.11, '#4a4e52'); blotch(w, h, 6, 'rgba(60,40,25,A)', 0.3, 20, 60);
      });
      tile('glass', 1792, 0, 256, 256, 0.06, 0.8, (w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6f8ba3'); gr.addColorStop(0.45, '#33475a'); gr.addColorStop(1, '#141c24'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.moveTo(w * 0.1, h); g.lineTo(w * 0.45, 0); g.lineTo(w * 0.62, 0); g.lineTo(w * 0.27, h); g.fill();
        g.fillStyle = 'rgba(10,12,14,0.55)'; g.fillRect(w * 0.14, h * 0.62, w * 0.26, h * 0.38); g.fillRect(w * 0.6, h * 0.62, w * 0.26, h * 0.38);
        speckle(w, h, 60, '#c9c2b4', 0.12, 1, 3);
      });
      tile('ribbed', 1024, 256, 512, 256, 0.42, 0.55, (w, h) => {
        fill('#d6d8d9', w, h);
        for (let y = 0; y < h; y += 16) { const gr = g.createLinearGradient(0, y, 0, y + 16); gr.addColorStop(0, 'rgba(255,255,255,0.4)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.28)'); g.fillStyle = gr; g.fillRect(0, y, w, 16); }
        g.fillStyle = 'rgba(90,95,100,0.5)'; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 3, h);
        blotch(w, h, 8, 'rgba(70,62,52,A)', 0.16, 30, 110); grime(w, h, 0.7); speckle(w, h, 160, '#4a443c', 0.2, 1, 3);
      }, { m: 5, vfull: true });
      tile('rolldoor', 1536, 256, 256, 256, 0.5, 0.2, (w, h) => {
        fill('#e6e5e0', w, h);
        for (let y = 0; y < h * 0.84; y += 14) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, y + 11, w, 3); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(0, y, w, 2); }
        g.save(); g.translate(0, h * 0.86); stripes(w, h * 0.14, '#e8e6e0', '#c4232b', 48); g.restore();
        g.fillStyle = '#2c2f33'; g.fillRect(w * 0.42, h * 0.7, w * 0.16, 8); grime(w, h, 0.6); speckle(w, h, 90, '#3a342c', 0.25, 1, 3);
      });
      tile('louver', 1792, 256, 256, 256, 0.55, 0.2, (w, h) => {
        fill('#e4e2dc', w, h);
        for (let y = 14; y < h - 14; y += 13) { const gr = g.createLinearGradient(0, y, 0, y + 13); gr.addColorStop(0, '#f6f5f0'); gr.addColorStop(0.55, '#bdbbb4'); gr.addColorStop(0.6, '#1d1e20'); gr.addColorStop(1, '#2b2c2e'); g.fillStyle = gr; g.fillRect(14, y, w - 28, 13); }
        g.strokeStyle = '#8a8d90'; g.lineWidth = 4; g.strokeRect(12, 12, w - 24, h - 24); speckle(w, h, 60, '#3a342c', 0.2, 1, 3);
      });
      tile('hazard', 0, 512, 512, 128, 0.6, 0, (w, h) => { stripes(w, h, '#e8b521', '#19191a', 72); speckle(w, h, 200, '#6b6253', 0.3, 1, 4); scratches(w, h, 40, '#d9d2c2', 0.4); }, { m: 2.4, vfull: true });
      tile('chevron', 0, 640, 512, 128, 0.5, 0, (w, h) => { stripes(w, h, '#efede8', '#c4232b', 72); speckle(w, h, 160, '#5a5046', 0.25, 1, 4); }, { m: 2.4, vfull: true });
      tile('checker', 512, 512, 128, 128, 0.5, 0, (w, h) => { fill('#efede8', w, h); g.fillStyle = '#c4232b'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i * w / 4, j * h / 4, w / 4, h / 4); speckle(w, h, 40, '#5a5046', 0.25, 1, 3); });
      tile('belt', 640, 512, 128, 512, 0.9, 0, (w, h) => {
        fill('#19191b', w, h); g.fillStyle = '#2c2c2f'; for (let y = 4; y < h; y += 18) g.fillRect(8, y, w - 16, 3);
        const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(120,112,100,0)'); gr.addColorStop(0.5, 'rgba(120,112,100,0.22)'); gr.addColorStop(1, 'rgba(120,112,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        speckle(w, h, 160, '#8a8072', 0.2, 1, 4);
      });
      tile('curtain', 768, 512, 256, 256, 0.75, 0, (w, h) => {
        fill('#e2e2e0', w, h);
        for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(0,0,0,${0.1 + 0.1 * Math.sin(x * 0.19) + 0.05 * Math.sin(x * 0.53)})`; g.fillRect(x, 0, 2, h); }
        g.fillStyle = 'rgba(20,20,22,0.55)'; for (const x of [0.2, 0.5, 0.8]) g.fillRect(w * x - 4, 0, 8, h);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, h - 10, w, 10); grime(w, h, 0.7);
      });
      tile('bags', 1024, 512, 512, 256, 0.85, 0, (w, h) => {
        fill('#121316', w, h);
        const cols = ['#1d1e22', '#23262d', '#1b2a47', '#7a1f24', '#3c4046', '#1f5a5c', '#4a2c5e', '#56603a', '#2b2b2e', '#8a8d92', '#20324f', '#b3541e', '#17181b'];
        for (let row = 0; row < 5; row++) {
          let x = -R() * 30; const y = h - (row + 1) * 52 + 4;
          while (x < w) { const bw = 46 + R() * 58, bh = 40 + R() * 10; g.fillStyle = cols[Math.floor(R() * cols.length)]; g.beginPath(); g.roundRect(x, y + (48 - bh), bw, bh, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x + 6, y + (48 - bh) + 5, bw - 12, 3); g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x + bw * 0.4, y + (48 - bh) - 1, bw * 0.2, 4); if (R() < 0.3) { g.fillStyle = '#e8e2d0'; g.fillRect(x + bw * 0.7, y + 20, 7, 12); } x += bw + 2; }
        }
      });
      tile('cone', 1536, 512, 128, 256, 0.7, 0, (w, h) => { fill('#f0661c', w, h); g.fillStyle = '#f4f2ec'; g.fillRect(0, h * 0.18, w, h * 0.13); g.fillRect(0, h * 0.4, w, h * 0.1); grime(w, h, 0.75); speckle(w, h, 60, '#3a2a1c', 0.3, 1, 4); });
      tile('head', 1664, 512, 64, 64, 0.2, 0.4, (w, h) => { fill('#2a2c2f', w, h); const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * 0.42); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(0.7, '#d9dde0'); gr.addColorStop(1, '#7d8286'); g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h / 2, w * 0.42, 0, 7); g.fill(); });
      tile('tail', 1664, 576, 64, 64, 0.25, 0.2, (w, h) => { fill('#2a2c2f', w, h); g.fillStyle = '#c21a1f'; g.fillRect(6, 6, w - 12, h * 0.55); g.fillStyle = '#e8932a'; g.fillRect(6, h * 0.66, w - 12, h * 0.24); });
      tile('amber', 1664, 640, 64, 64, 0.2, 0.1, (w, h) => { fill('#ff9c14', w, h); });
      tile('grille', 1728, 512, 320, 128, 0.4, 0.5, (w, h) => {
        fill('#ecebe6', w, h); g.fillStyle = '#17181a'; g.fillRect(w * 0.22, h * 0.14, w * 0.56, h * 0.6);
        g.fillStyle = '#9a9ea2'; for (let y = h * 0.2; y < h * 0.72; y += 12) g.fillRect(w * 0.23, y, w * 0.54, 4);
        for (const x of [0.04, 0.82]) { const gr = g.createRadialGradient(w * (x + 0.07), h * 0.42, 2, w * (x + 0.07), h * 0.42, w * 0.075); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(1, '#8c9195'); g.fillStyle = gr; g.fillRect(w * x, h * 0.2, w * 0.14, h * 0.44); }
        g.fillStyle = '#2a2c2f'; g.fillRect(0, h * 0.8, w, h * 0.2); speckle(w, h, 60, '#3a342c', 0.25, 1, 3);
      });
      tile('rubber', 1728, 640, 128, 128, 0.9, 0, (w, h) => { fill('#f4f4f4', w, h); speckle(w, h, 220, '#555', 0.25, 1, 4); });
      tile('seat', 1856, 640, 128, 128, 0.8, 0, (w, h) => { fill('#2d2f33', w, h); g.fillStyle = 'rgba(0,0,0,0.3)'; for (let y = 16; y < h; y += 24) g.fillRect(8, y, w - 16, 3); speckle(w, h, 60, '#888', 0.15, 1, 3); });
      tile('uld', 0, 768, 384, 384, 0.38, 0.75, (w, h) => {
        fill('#c6c9cd', w, h);
        for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(70,74,78,0.55)'; g.fillRect(x + 30, 0, 3, h); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 33, 0, 2, h); }
        g.strokeStyle = '#7e8387'; g.lineWidth = 14; g.strokeRect(5, 5, w - 10, h - 10);
        g.fillStyle = 'rgba(110,114,118,0.9)'; for (let x = 16; x < w; x += 24) { g.fillRect(x, 9, 4, 4); g.fillRect(x, h - 13, 4, 4); }
        g.fillStyle = '#f2f0ea'; g.fillRect(40, 36, 170, 52); g.fillStyle = '#16181b'; g.font = '800 30px Helvetica, Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText('AKE 31754', 48, 63);
        blotch(w, h, 12, 'rgba(60,56,50,A)', 0.2, 20, 80); scratches(w, h, 60, '#eef0f2', 0.5); scratches(w, h, 40, '#4a4d50', 0.4); grime(w, h, 0.8);
      });
      tile('uldDoor', 384, 768, 256, 384, 0.8, 0.05, (w, h) => {
        fill('#566784', w, h);
        for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(0,0,0,${0.08 + 0.07 * Math.sin(x * 0.11)})`; g.fillRect(x, 0, 2, h); }
        g.fillStyle = '#20252e'; for (const y of [0.28, 0.6, 0.86]) g.fillRect(0, h * y, w, 9);
        g.strokeStyle = '#8b9095'; g.lineWidth = 16; g.strokeRect(6, 6, w - 12, h - 12);
        g.fillStyle = '#f2f0ea'; g.fillRect(w * 0.3, h * 0.38, w * 0.4, h * 0.12); grime(w, h, 0.75);
      });
      tile('deck', 768, 768, 256, 256, 0.7, 0.3, (w, h) => { fill('#7e858c', w, h); g.fillStyle = 'rgba(40,44,48,0.5)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h); scratches(w, h, 140, '#d4d8db', 0.5); scratches(w, h, 80, '#2c2e31', 0.5); blotch(w, h, 10, 'rgba(40,30,22,A)', 0.3, 16, 60); }, { m: 2 });
      tile('rollers', 1024, 768, 256, 256, 0.45, 0.7, (w, h) => { fill('#4c5157', w, h); for (let y = 6; y < h; y += 26) { const gr = g.createLinearGradient(0, y, 0, y + 16); gr.addColorStop(0, '#70767c'); gr.addColorStop(0.4, '#d6dadd'); gr.addColorStop(1, '#5c6268'); g.fillStyle = gr; g.fillRect(10, y, w - 20, 16); } g.fillStyle = '#e0ae1c'; g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h); speckle(w, h, 80, '#1e1b18', 0.3, 1, 4); });
      tile('freight', 1280, 768, 256, 256, 0.8, 0, (w, h) => {
        fill('#a9875a', w, h);
        const tans = ['#b8966a', '#a47f52', '#c4a478', '#9a7a4f', '#d9d4c6', '#8c6d45'];
        for (let y = 0; y < h; y += 64) { let x = -R() * 40; while (x < w) { const bw = 52 + R() * 50; g.fillStyle = tans[Math.floor(R() * tans.length)]; g.fillRect(x, y, bw - 2, 62); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + 60, bw, 3); g.fillStyle = 'rgba(235,225,200,0.55)'; g.fillRect(x + bw * 0.15, y + 24, bw * 0.4, 5); if (R() < 0.3) { g.fillStyle = '#f2f0ea'; g.fillRect(x + bw * 0.55, y + 8, 18, 12); } x += bw; } }
        g.fillStyle = 'rgba(214,220,226,0.22)'; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(32,48,78,0.8)'; g.lineWidth = 3; for (let i = -h; i < w + h; i += 22) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); }
        grime(w, h, 0.7); speckle(w, h, 80, '#2a2218', 0.2, 1, 3);
      });
      tile('gloss', 1536, 768, 128, 128, 0.3, 0.45, (w, h) => { fill('#f3f2ee', w, h); blotch(w, h, 3, 'rgba(70,62,52,A)', 0.06, 20, 50); speckle(w, h, 24, '#3a342c', 0.08, 1, 2); });
      const text = (name, x, y, w, h, str, color, size) => tile(name, x, y, w, h, 0.5, 0.05, (tw, th) => { fill('#f2f0ea', tw, th); label(tw, th, str, color, size); speckle(tw, th, 70, '#4a443c', 0.22, 1, 3); scratches(tw, th, 14, '#f2f0ea', 0.8); });
      text('tRamp', 0, 1280, 1024, 128, 'RAMP SERVICES', '#1d3a7a');
      text('tFuel', 1024, 1280, 1024, 128, 'CAPITOL JET FUEL', '#b01f26');
      text('tCater', 0, 1408, 1024, 128, 'SKYPANTRY CATERING', '#1f6b45');
      text('tOps', 1024, 1408, 1024, 128, 'AIRPORT OPERATIONS', '#17181b');
      text('tLav', 0, 1536, 1024, 128, 'LAVATORY SERVICE', '#1d5a9a');
      text('tJetA', 1024, 1536, 1024, 128, 'JET A      NO SMOKING      FLAMMABLE', '#b01f26', 0.5);
      text('tGpu', 0, 1664, 512, 128, 'GPU 90 kVA 400 Hz', '#17181b', 0.5);
      text('tAir', 512, 1664, 512, 128, 'AIR START', '#b01f26');
      text('tBarA', 1024, 1664, 512, 128, 'A319 A320 A321', '#17181b', 0.5);
      text('tBarB', 1536, 1664, 512, 128, '737 NG / MAX', '#17181b', 0.5);
      ['07', '12', '14', '21', '23', '31', '38', '45'].forEach((n, i) => text('n' + i, i * 128, 1792, 128, 128, n, '#17181b', 0.62));
      tile('diamond', 1024, 1792, 128, 128, 0.5, 0, (w, h) => { fill('#f2f0ea', w, h); g.fillStyle = '#c4232b'; g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w - 6, h / 2); g.lineTo(w / 2, h - 6); g.lineTo(6, h / 2); g.fill(); g.fillStyle = '#fff'; g.font = '800 44px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('3', w / 2, h * 0.62); });
      text('tFbo', 0, 1920, 1024, 128, 'AVIATION FUEL    JET A', '#b01f26', 0.5);
      text('tExpr', 1024, 1920, 1024, 128, 'EXPRESS CARGO', '#4b2a86');
      text('tShuttle', 1664, 768, 384, 128, 'AIRPORT SHUTTLE', '#1d3a7a', 0.5);
      glow.push(['head', '#4a4636'], ['tail', '#3a0606'], ['amber', '#a85a06']);
    });
    const K = 4, small = SIZE / K;
    const orm = kit.canvasTexture(small, small, (g) => { g.fillStyle = 'rgb(0,128,13)'; g.fillRect(0, 0, small, small); for (const [x, y, w, h, r, m] of mats) { g.fillStyle = `rgb(0,${Math.round(r * 255)},${Math.round(m * 255)})`; g.fillRect(x / K, y / K, w / K, h / K); } }, { srgb: false });
    const emissive = kit.canvasTexture(small, small, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, small, small); for (const [name, c] of glow) { const t = TILES[name]; g.fillStyle = c; g.fillRect(t.x / K, t.y / K, t.w / K, t.h / K); } });
    return { SIZE, TILES, map, orm, emissive };
  }

  /* ---------------------------------------------------------------- the builder ---------------------------- */
  /** Collects triangles with atlas UVs and vertex colors under a matrix stack; geometry() hands back the mesh data. */
  function Builder(THREE, atlas, kit) {
    const P = [], N = [], T = [], C = [], rnd = kit.rand(5);
    let M = new THREE.Matrix4();
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), v = new THREE.Vector3(), col = new THREE.Color();
    const mapper = (name, w, h) => {
      const t = atlas.TILES[name] || atlas.TILES.paint, pad = 3;
      let u0 = 0, v0 = 0, su = 1, sv = 1;
      if (t.m && w) { su = Math.min(1, w / t.m); u0 = rnd() * (1 - su); }
      if (t.m && !t.vfull && h) { sv = Math.min(1, h / t.m); v0 = rnd() * (1 - sv); }
      return (u, w2) => [(t.x + pad + (u0 + u * su) * (t.w - 2 * pad)) / atlas.SIZE, 1 - (t.y + pad + (1 - (v0 + w2 * sv)) * (t.h - 2 * pad)) / atlas.SIZE];
    };
    const tri = (p0, p1, p2, t0, t1, t2, color, n0, n1, n2) => {
      a.set(p0[0], p0[1], p0[2]).applyMatrix4(M); b.set(p1[0], p1[1], p1[2]).applyMatrix4(M); c.set(p2[0], p2[1], p2[2]).applyMatrix4(M);
      P.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      if (n0) for (const q of [n0, n1, n2]) { v.set(q[0], q[1], q[2]).transformDirection(M); N.push(v.x, v.y, v.z); }
      else { n.subVectors(b, a).cross(v.subVectors(c, a)).normalize(); N.push(n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z); }
      T.push(t0[0], t0[1], t1[0], t1[1], t2[0], t2[1]);
      col.set(color); for (let i = 0; i < 3; i++) C.push(col.r, col.g, col.b);
    };
    const B = {
      /** run fn with the axes moved and turned: ry about up, rz pitches the nose up, rx rolls */
      at(x, y, z, ry, rz, rx, fn) {
        const keep = M;
        M = M.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YZX')).setPosition(x, y, z));
        fn(); M = keep;
      },
      /** corners counterclockwise seen from outside, starting bottom left */
      quad(p0, p1, p2, p3, tile, color, ns) {
        const w = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]), h = Math.hypot(p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]), uv = mapper(tile, w, h);
        const t0 = uv(0, 0), t1 = uv(1, 0), t2 = uv(1, 1), t3 = uv(0, 1);
        tri(p0, p1, p2, t0, t1, t2, color, ns && ns[0], ns && ns[1], ns && ns[2]);
        tri(p0, p2, p3, t0, t2, t3, color, ns && ns[0], ns && ns[2], ns && ns[3]);
      },
      /** a box by its center and size. faces: { f, b, t, u, r, l: [tile, color] or null to leave it out } */
      box(cx, cy, cz, sx, sy, sz, color, tile, faces = {}) {
        const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
        const F = {
          r: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], l: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]],
          f: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], b: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
          t: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], u: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
        };
        for (const k in F) {
          let o = faces[k]; if (o === undefined && (k === 'r' || k === 'l')) o = faces.s;
          if (o === null || (k === 'u' && o === undefined && y0 < 0.25)) continue;
          B.quad(F[k][0], F[k][1], F[k][2], F[k][3], (o && o[0]) || tile || 'paint', (o && o[1]) || color);
        }
      },
      /** a side-view outline [[x, y]...] (counterclockwise seen from the right) pushed across from z0 to z1.
          segs[i] = [tile, color] or null for the face from point i to i + 1; caps = [right tile, left tile] */
      prism(pts, z0, z1, color, tile, segs = [], caps) {
        const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
        const tris = THREE.ShapeUtils.triangulateShape(pts.map((q) => new THREE.Vector2(q[0], q[1])), []);
        for (const side of [1, -1]) {
          const z = side > 0 ? z1 : z0, uv = mapper((caps && caps[side > 0 ? 0 : 1]) || tile || 'paint', maxx - minx, maxy - miny);
          const t = (q) => uv(side > 0 ? (q[0] - minx) / (maxx - minx) : 1 - (q[0] - minx) / (maxx - minx), (q[1] - miny) / (maxy - miny));
          for (const f of tris) {
            let [i, j, k] = f;
            const area = (pts[j][0] - pts[i][0]) * (pts[k][1] - pts[i][1]) - (pts[k][0] - pts[i][0]) * (pts[j][1] - pts[i][1]);
            if (area * side < 0) [j, k] = [k, j];
            tri([pts[i][0], pts[i][1], z], [pts[j][0], pts[j][1], z], [pts[k][0], pts[k][1], z], t(pts[i]), t(pts[j]), t(pts[k]), color);
          }
        }
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i], q = pts[(i + 1) % pts.length], s = segs[i];
          if (s === null) continue;
          B.quad([p[0], p[1], z1], [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], (s && s[0]) || tile || 'paint', (s && s[1]) || color);
        }
      },
      /** a cylinder along z, centered here */
      cyl(r, len, color, side, cap, sides = 14, capColor) {
        const z0 = -len / 2, z1 = len / 2, uvS = mapper(side, 0, 0), uvC = cap ? mapper(cap, 0, 0) : null;
        for (let i = 0; i < sides; i++) {
          const a0 = (i / sides) * 6.2832, a1 = ((i + 1) / sides) * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
          const p = [[r * c0, r * s0, z0], [r * c1, r * s1, z0], [r * c1, r * s1, z1], [r * c0, r * s0, z1]], nn = [[c0, s0, 0], [c1, s1, 0], [c1, s1, 0], [c0, s0, 0]];
          const t = [uvS(0, 0), uvS(1, 0), uvS(1, 1), uvS(0, 1)];
          tri(p[0], p[1], p[2], t[0], t[1], t[2], color, nn[0], nn[1], nn[2]); tri(p[0], p[2], p[3], t[0], t[2], t[3], color, nn[0], nn[2], nn[3]);
          if (uvC) {
            tri([0, 0, z1], p[3], p[2], uvC(0.5, 0.5), uvC(0.5 + c0 / 2, 0.5 + s0 / 2), uvC(0.5 + c1 / 2, 0.5 + s1 / 2), capColor || color);
            tri([0, 0, z0], p[1], p[0], uvC(0.5, 0.5), uvC(0.5 - c1 / 2, 0.5 + s1 / 2), uvC(0.5 - c0 / 2, 0.5 + s0 / 2), capColor || color);
          }
        }
      },
      wheel(x, z, r, w, sides = 14) { B.at(x, r, z, 0, 0, 0, () => B.cyl(r, w, '#ffffff', 'tread', 'wheel', sides)); },
      /** a shape turned about the vertical axis: [[radius, height]...] from the bottom up */
      lathe(prof, sides, color, tile) {
        const uv = mapper(tile, 0, 0), h0 = prof[0][1], h1 = prof[prof.length - 1][1] || 1;
        for (let i = 0; i < sides; i++) {
          const a0 = (i / sides) * 6.2832, a1 = ((i + 1) / sides) * 6.2832;
          for (let j = 1; j < prof.length; j++) {
            const [r0, y0] = prof[j - 1], [r1, y1] = prof[j], v0 = (y0 - h0) / (h1 - h0 || 1), v1 = (y1 - h0) / (h1 - h0 || 1);
            const p0 = [r0 * Math.cos(a1), y0, r0 * Math.sin(a1)], p1 = [r0 * Math.cos(a0), y0, r0 * Math.sin(a0)], p2 = [r1 * Math.cos(a0), y1, r1 * Math.sin(a0)], p3 = [r1 * Math.cos(a1), y1, r1 * Math.sin(a1)];
            const t0 = uv(i / sides, v0), t1 = uv((i + 1) / sides, v0), t2 = uv((i + 1) / sides, v1), t3 = uv(i / sides, v1);
            if (r0 > 0.001) tri(p0, p1, p2, t0, t1, t2, color);
            if (r1 > 0.001) tri(p0, p2, p3, t0, t2, t3, color);
          }
        }
      },
      /** rings along x: [{ x, y (center height), ry, rz }] joined into a smooth skin (a tank) */
      loft(rings, sides, color, tile) {
        const len = rings[rings.length - 1].x - rings[0].x, uv = mapper(tile, len, 0);
        const pt = (g, f) => [g.x, g.y + g.ry * Math.sin(f), g.rz * Math.cos(f)], nm = (g, f) => { const y = Math.sin(f) / (g.ry || 1), z = Math.cos(f) / (g.rz || 1), l = Math.hypot(y, z) || 1; return [0, y / l, z / l]; };
        for (let k = 1; k < rings.length; k++) for (let i = 0; i < sides; i++) {
          const f0 = (i / sides) * 6.2832, f1 = ((i + 1) / sides) * 6.2832, g0 = rings[k - 1], g1 = rings[k], u0 = (g0.x - rings[0].x) / len, u1 = (g1.x - rings[0].x) / len;
          const p = [pt(g0, f0), pt(g1, f0), pt(g1, f1), pt(g0, f1)], nn = [nm(g0, f0), nm(g1, f0), nm(g1, f1), nm(g0, f1)], t = [uv(u0, i / sides), uv(u1, i / sides), uv(u1, (i + 1) / sides), uv(u0, (i + 1) / sides)];
          tri(p[0], p[1], p[2], t[0], t[1], t[2], color, nn[0], nn[1], nn[2]); tri(p[0], p[2], p[3], t[0], t[2], t[3], color, nn[0], nn[2], nn[3]);
        }
      },
      /** a round bar or hose through points [[x, y, z]...] */
      tube(pts, r, color, tile = 'rubber', sides = 6) {
        const uv = mapper(tile, 0, 0), d = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
        for (let k = 1; k < pts.length; k++) {
          const p = pts[k - 1], q = pts[k];
          d.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); const L = d.length(); if (L < 1e-4) continue; d.multiplyScalar(1 / L);
          e1.set(0, 1, 0); if (Math.abs(d.y) > 0.92) e1.set(1, 0, 0);
          e1.crossVectors(d, e1).normalize(); e2.crossVectors(e1, d).normalize();
          const ext = Math.min(r * 0.6, L * 0.2), ring = (base, i, back) => { const f = (i / sides) * 6.2832, cx = Math.cos(f), sx = Math.sin(f), o = back * ext; return [[base[0] + (e1.x * cx + e2.x * sx) * r + d.x * o, base[1] + (e1.y * cx + e2.y * sx) * r + d.y * o, base[2] + (e1.z * cx + e2.z * sx) * r + d.z * o], [e1.x * cx + e2.x * sx, e1.y * cx + e2.y * sx, e1.z * cx + e2.z * sx]]; };
          for (let i = 0; i < sides; i++) {
            const A0 = ring(p, i, -1), A1 = ring(p, i + 1, -1), B0 = ring(q, i, 1), B1 = ring(q, i + 1, 1), t = [uv(0, 0), uv(1, 0), uv(1, 1), uv(0, 1)];
            tri(A1[0], A0[0], B0[0], t[0], t[1], t[2], color, A1[1], A0[1], B0[1]); tri(A1[0], B0[0], B1[0], t[0], t[2], t[3], color, A1[1], B0[1], B1[1]);
          }
        }
      },
      /** a flat patch of an atlas tile just off a surface. face: 'r' right side, 'l' left, 'f' front, 'b' back, 't' top */
      decal(tile, x, y, z, w, h, face, color = '#ffffff') {
        const q = { r: [[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], l: [[x + w / 2, y - h / 2, z], [x - w / 2, y - h / 2, z], [x - w / 2, y + h / 2, z], [x + w / 2, y + h / 2, z]],
          f: [[x, y - h / 2, z + w / 2], [x, y - h / 2, z - w / 2], [x, y + h / 2, z - w / 2], [x, y + h / 2, z + w / 2]], b: [[x, y - h / 2, z - w / 2], [x, y - h / 2, z + w / 2], [x, y + h / 2, z + w / 2], [x, y + h / 2, z - w / 2]],
          t: [[x - w / 2, y, z + h / 2], [x + w / 2, y, z + h / 2], [x + w / 2, y, z - h / 2], [x - w / 2, y, z - h / 2]] }[face];
        B.quad(q[0], q[1], q[2], q[3], tile, color);
      },
      both(tile, x, y, zHalf, w, h, color) { B.decal(tile, x, y, zHalf, w, h, 'r', color); B.decal(tile, x, y, -zHalf, w, h, 'l', color); },
      beam(x0, y0, x1, y1, z, t, w, color, tile) { const L = Math.hypot(x1 - x0, y1 - y0); B.at((x0 + x1) / 2, (y0 + y1) / 2, z, 0, Math.atan2(y1 - y0, x1 - x0), 0, () => B.box(0, 0, 0, L, t, w, color, tile || 'steel', { u: [tile || 'steel', color] })); },
      beacon(x, y, z) { B.at(x, y, z, 0, 0, 0, () => { B.lathe([[0.075, 0], [0.075, 0.03], [0.06, 0.03], [0.06, 0.1], [0.035, 0.14], [0, 0.145]], 8, '#ffffff', 'amber'); }); },
      rail(x0, x1, y, z, posts, color) { B.tube([[x0, y, z], [x1, y, z]], 0.022, color, 'paint', 5); B.tube([[x0, y * 0.5 + 0, z], [x1, y * 0.5, z]], 0.016, color, 'paint', 4); for (let i = 0; i <= posts; i++) { const x = x0 + ((x1 - x0) * i) / posts; B.tube([[x, 0, z], [x, y, z]], 0.022, color, 'paint', 5); } },
      /** this builder for AUS.carKit.draw, with its tiles and colors looked up in of(tile, color) */
      painted(of) {
        const box = (x, y, z, sx, sy, sz, color, tile, faces) => { const [t, c] = of(tile, color); B.box(x, y, z, sx, sy, sz, c, t, faces); };
        const skin = AUS.carKit.skins(THREE, (p0, p1, p2, t0, t1, t2, color, tile, n0, n1, n2) => tri(p0, p1, p2, t0, t1, t2, of(tile, color)[1], n0, n1, n2), (tile) => mapper(of(tile)[0], 0, 0), box);
        return { ...skin, box, tube: (pts, r, color, tile, sides) => { const [t, c] = of(tile, color); B.tube(pts, r, c, t, sides); },
          wheelDisc: (x, z, r) => B.at(x, r, z - Math.sign(z) * 0.1, 0, 0, 0, () => B.cyl(r, 0.2, '#ffffff', 'tread', 'wheel', 8)) };
      },
      geometry() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
        g.computeBoundingSphere();
        return g;
      },
    };
    return B;
  }

  /* Road vehicles share the public cars' smooth bodies (AUS.carKit.draw), painted from this piece's own texture sheet:
     tile -> [tile here, color here]. `change` adjusts a design's measurements. */
  const SKIN = { trim: ['rubber', '#1c1d1f'], under: ['rubber', '#0f1011'], bed: ['rubber', '#2b2d30'], chrome: ['steel', '#c9cdd1'], glassF: ['glass'], glassRoof: ['glass'], grilleBar: ['grille'], rim5: ['wheel'], rimB: ['wheel'], rimS: ['wheel'], rimT: ['wheel'] };
  const RAMP_VAN = {
    L: 5.7, W: 2.0, H: 2.13, XF: 1.85, XR: -1.7, sill: 0.28, cf: 0.55,
    edge: [[-2.85, 1.2], [1.1, 1.18], [1.8, 1.12], [2.4, 1.0], [2.85, 0.84]],
    cab: { b: [-2.82, 2.05], t: [-2.76, 1.05], w: [0.962, 0.86], roof: [[-2.76, 0.03], [-1.5, 0], [0.4, 0], [1.05, 0.06]], solid: 0.44, cp: -0.96, ap: 1.05, kr: 0.16, kf: 0.45, rg: -1.3, glass: [0.03, 0.8] },
    opt: { seams: [1.5, 0.52, -0.5], handles: [[0.6, 0.84]], mirrorSize: 1.5, mirror: [1.4, 0.18] },
  };
  const APRON_BUS = {
    L: 11.9, W: 2.55, H: 3.0, XF: 3.9, XR: -3.4, R: 0.48, TW: 0.3, edge: [[-5.95, 1.14], [5.95, 1.14]],
    cab: { b: [-5.91, 5.9], t: [-5.84, 5.62], w: [1.25, 1.19], roof: [[-5.84, 0.02], [0, 0], [5.62, 0.02]], posts: [[-0.68, -0.66], [-0.36, -0.34], [-0.04, -0.02], [0.28, 0.3], [0.6, 0.62], [0.86, 0.89]] },
    opt: { mids: [-4.6, -1.4, 0.4, 2.2, 4.9], mirror: [5.2, 0.6], sign: null },
  };
  function kitCar(b, id, color, change = {}, low) {
    const car = AUS.carDesigns[id].car, of = (tile, c) => { const [t, tint] = SKIN[tile] || (tile === 'paint' ? ['gloss', color] : [tile]); return [t, tint || c]; };
    const spec = { ...car, ...change, cab: { ...car.cab, ...change.cab }, opt: { ...car.opt, ...change.opt, plate: false } };
    AUS.carKit.draw(b.painted(of), spec, low);
  }

  /* ---------------------------------------------------------------- the vehicles --------------------------- */
  const num = (i) => 'n' + (i % 8);
  /** a cab with the engine under it, as on medium trucks: rear wall at x0, nose at x1 */
  function cabOver(b, x0, x1, W, y0, y1, color) {
    b.prism([[x0, y0], [x1, y0], [x1, y0 + 0.95], [x1 - 0.14, y1 - 0.1], [x1 - 0.34, y1], [x0, y1]], -W / 2, W / 2, color, 'panel', [null, ['grille', '#ffffff'], ['glass', '#ffffff']]);
    b.both('glass', (x0 + x1) / 2 + 0.2, y0 + 1.33, W / 2 + 0.012, (x1 - x0) * 0.5, 0.62);
    b.box(x1 + 0.05, y0 + 0.08, 0, 0.14, 0.26, W + 0.04, DARK, 'steel');
    for (const s of [1, -1]) { b.box(x1 - 0.5, y0 + 1.3, s * (W / 2 + 0.16), 0.06, 0.34, 0.18, DARK, 'steel'); b.box(x0 + 0.3, y0 + 0.1, s * (W / 2 - 0.1), 0.5, 0.3, 0.16, DARK, 'steel'); }
  }
  function uld(b, x, y, tint) {
    b.at(x, y, 0, 0, 0, 0, () => b.prism([[-0.767, 0], [0.767, 0], [1.24, 0.52], [1.24, 1.626], [-0.767, 1.626]], -0.781, 0.781, tint || '#f2f2f2', 'uld', [], ['uldDoor', 'uld']));
  }

  const BUILD = {
    tug(b, big) {
      const L = big ? 6.9 : 4.72, W = big ? 2.9 : 2.13, r = big ? 0.62 : 0.5, hb = big ? 1.2 : 1.05, wb = big ? 1.75 : 1.15, tw = big ? 0.52 : 0.4, c = WHITE;
      b.box(0, (0.3 + hb) / 2, 0, L - 0.3, hb - 0.3, W - 2 * tw - 0.16, c, 'panel');
      const blocks = [[wb + r + 0.1, L / 2, { f: ['hazard', '#ffffff'] }], [-L / 2, -wb - r - 0.1, { b: ['hazard', '#ffffff'] }], [-wb + r + 0.1, wb - r - 0.1, {}]];
      for (const [x0, x1, f] of blocks) b.box((x0 + x1) / 2, (0.27 + hb) / 2, 0, x1 - x0, hb - 0.27, W, c, 'panel', f);
      for (const s of [1, -1]) { b.box(s * wb, hb - 0.05, 0, 2 * r + 0.24, 0.1, W, c, 'paint'); for (const z of [1, -1]) b.wheel(s * wb, z * (W / 2 - tw / 2 - 0.02), r, tw); }
      const cx = L / 2 - (big ? 1.2 : 1.15), cw = W - 0.5;
      b.box(cx, hb + 0.14, 0, 1.4, 0.28, cw, c, 'panel');
      b.box(cx, hb + 0.55, 0, 1.34, 0.54, cw - 0.06, '#ffffff', 'glass', { t: null, u: null });
      for (const sx of [0.67, -0.67]) for (const sz of [1, -1]) b.box(cx + sx, hb + 0.55, sz * (cw / 2 - 0.03), 0.07, 0.56, 0.07, c, 'paint');
      b.box(cx, hb + 0.87, 0, 1.5, 0.1, cw + 0.06, c, 'paint');
      b.beacon(cx, hb + 0.92, 0);
      b.box(-L / 2 + 0.35 + (L - 2.5) / 2, hb + 0.13, 0, L - 2.5, 0.26, W - 0.8, c, 'panel', { s: ['louver', '#ffffff'] });
      for (const s of [1, -1]) { b.box(s * (L / 2 + 0.07), 0.48, 0, 0.16, 0.16, 0.3, DARK, 'steel'); b.decal('head', L / 2 + 0.012, hb - 0.22, s * (W / 2 - 0.3), 0.2, 0.2, 'f'); b.decal('tail', -L / 2 - 0.012, hb - 0.22, s * (W / 2 - 0.3), 0.2, 0.2, 'b'); b.decal('checker', -L / 2 - 0.012, hb - 0.25, s * (W / 2 - 0.68), 0.32, 0.32, 'b'); }
      b.both(num(big ? 5 : 2), 0, hb - 0.3, W / 2 + 0.012, 0.3, 0.3, c);
    },
    tugL(b) { BUILD.tug(b, true); },
    towbar(b, big) {
      const h = big ? 2.9 : 2.2;
      b.tube([[-h, 0.34, 0], [h, 0.42, 0]], big ? 0.07 : 0.055, WHITE, 'paint', 8);
      for (const [x0, x1] of [[-h + 0.25, -h + 0.7], [h - 0.8, h - 0.5]]) b.tube([[x0, 0.34 + (x0 + h) * 0.018, 0], [x1, 0.34 + (x1 + h) * 0.018, 0]], big ? 0.075 : 0.06, '#c4232b', 'paint', 8);
      b.box(-h - 0.02, 0.34, 0, 0.3, 0.13, 0.22, STEEL, 'steel', { u: ['steel', STEEL] });
      b.box(h + 0.02, 0.42, 0, 0.2, 0.06, 0.18, STEEL, 'steel', { u: ['steel', STEEL] });
      for (const s of [1, -1]) { b.tube([[-0.2, 0.36, 0], [-0.5, 0.2, s * 0.42]], 0.03, WHITE, 'paint', 5); b.wheel(-0.5, s * 0.47, 0.2, 0.1); }
      b.box(0.5, 0.47, 0, 0.9, 0.012, 0.12, WHITE, big ? 'tBarB' : 'tBarA', { u: null, s: null, f: null, b: null });
    },
    towbarL(b) { BUILD.towbar(b, true); },
    tractor(b) {
      const c = WHITE;
      for (const x of [0.75, -0.75]) for (const z of [1, -1]) b.wheel(x, z * 0.58, 0.29, 0.2);
      b.prism([[0.3, 0.28], [1.42, 0.28], [1.42, 0.8], [1.3, 0.94], [0.42, 1.02], [0.3, 1.02]], -0.62, 0.62, c, 'panel', [null, ['hazard', '#ffffff']]);
      b.box(-0.84, 0.55, 0, 1.18, 0.54, 1.36, c, 'panel', { t: ['steel', '#9ba0a5'], b: ['hazard', '#ffffff'] });
      b.box(0.02, 0.35, 0, 0.56, 0.14, 1.3, DARK, 'steel');
      b.box(-0.42, 0.98, 0, 0.46, 0.32, 0.52, '#ffffff', 'seat'); b.box(-0.63, 1.3, 0, 0.1, 0.56, 0.5, '#ffffff', 'seat');
      b.tube([[0.34, 0.98, -0.14], [0.12, 1.26, -0.14]], 0.022, DARK, 'steel', 5);
      b.at(0.1, 1.28, -0.14, 0, -0.9, 0, () => b.box(0, 0, 0, 0.3, 0.03, 0.3, DARK, 'steel', { u: ['steel', DARK] }));
      for (const z of [0.6, -0.6]) { b.tube([[0.34, 1.0, z], [0.3, 2.0, z]], 0.028, c, 'paint', 5); b.tube([[-1.02, 0.82, z], [-0.98, 2.0, z]], 0.028, c, 'paint', 5); }
      b.box(-0.34, 2.03, 0, 1.5, 0.06, 1.34, c, 'paint', { u: ['paint', c] });
      b.at(0.32, 1.48, 0, 0, 0, 0, () => b.box(0, 0, 0, 0.018, 0.92, 1.14, '#ffffff', 'glass'));
      b.beacon(-0.34, 2.06, 0);
      for (const s of [1, -1]) { b.decal('head', 1.432, 0.62, s * 0.42, 0.14, 0.14, 'f'); b.decal('tail', -1.442, 0.66, s * 0.52, 0.12, 0.12, 'b'); }
      b.both(num(4), 0.86, 0.66, 0.632, 0.26, 0.26, c);
      b.box(-1.5, 0.42, 0, 0.14, 0.1, 0.16, DARK, 'steel');
    },
    cart(b, kind) {
      const c = '#dfe1e3', blue = '#27477f';
      b.box(0, 0.5, 0, 3.05, 0.1, 1.52, c, 'paint', { t: ['deck', '#ffffff'], u: ['steel', DARK] });
      b.box(0, 0.38, 0, 2.5, 0.14, 0.5, DARK, 'steel');
      for (const x of [1.05, -1.05]) { b.box(x, 0.24, 0, 0.1, 0.1, 1.36, DARK, 'steel'); for (const z of [1, -1]) b.wheel(x, z * 0.68, 0.2, 0.13); }
      for (const x of [1.49, 0, -1.49]) for (const z of [0.73, -0.73]) b.tube([[x, 0.55, z], [x, 1.9, z]], 0.028, c, 'paint', 5);
      b.box(0, 1.93, 0, 3.16, 0.06, 1.62, WHITE, 'paint', { u: ['paint', '#c9c9c6'] });
      for (const s of [1, -1]) {
        b.box(s * 1.5, 1.22, 0, 0.035, 1.36, 1.46, WHITE, 'panel');
        if (kind === 'C') b.box(0, 1.21, s * 0.752, 3.0, 1.34, 0.02, blue, 'curtain');
        else b.at(0, 1.83, s * 0.75, 0, 0, 0, () => b.at(0, 0, 0, Math.PI / 2, 0, 0, () => b.cyl(0.06, 2.96, blue, 'curtain', null, 7)));
      }
      b.decal('chevron', -1.52, 0.72, 0, 1.4, 0.18, 'b'); b.decal(num(kind === 'C' ? 1 : kind === 'B' ? 6 : 3), -1.52, 1.5, 0.35, 0.32, 0.32, 'b', WHITE); b.decal(num(0), 1.52, 1.5, 0.35, 0.32, 0.32, 'f', WHITE);
      if (kind === 'B') {
        b.box(-0.05, 1.05, 0, 2.8, 1.0, 1.34, '#ffffff', 'bags', { f: null, b: null, u: null });
        for (const [x, z, w, h, col] of [[-0.9, 0.2, 0.7, 0.24, '#7a1f24'], [0.2, -0.25, 0.75, 0.22, '#20324f'], [0.9, 0.3, 0.6, 0.2, '#2b2b2e'], [-0.2, 0.35, 0.5, 0.3, '#56603a']]) b.box(x, 1.55 + h / 2, z, w, h, 0.45, col, 'rubber');
      }
      b.tube([[1.52, 0.42, 0], [2.3, 0.42, 0]], 0.035, DARK, 'steel', 5); b.box(2.3, 0.42, 0, 0.1, 0.04, 0.14, DARK, 'steel', { u: ['steel', DARK] }); b.box(-1.56, 0.42, 0, 0.08, 0.08, 0.14, DARK, 'steel');
    },
    cartE(b) { BUILD.cart(b, 'E'); }, cartB(b) { BUILD.cart(b, 'B'); }, cartC(b) { BUILD.cart(b, 'C'); },
    dolly(b, load) {
      b.box(0, 0.44, 0, 2.3, 0.14, 1.75, YELLOW, 'paint', { t: ['rollers', '#ffffff'], u: ['steel', DARK] });
      for (const x of [0.8, -0.8]) { b.box(x, 0.26, 0, 0.1, 0.1, 1.5, DARK, 'steel'); for (const z of [1, -1]) b.wheel(x, z * 0.74, 0.2, 0.13); }
      for (const s of [1, -1]) b.box(s * 1.12, 0.56, 0, 0.06, 0.1, 1.5, YELLOW, 'paint');
      b.tube([[1.15, 0.4, 0.3], [2.0, 0.4, 0], [1.15, 0.4, -0.3]], 0.03, YELLOW, 'paint', 5); b.box(2.02, 0.4, 0, 0.1, 0.04, 0.14, DARK, 'steel', { u: ['steel', DARK] });
      if (load) uld(b, -0.15, 0.52, load === 'V' ? '#e9edf2' : '#f4f4f4');
    },
    dollyU(b) { BUILD.dolly(b, 'U'); }, dollyV(b) { BUILD.dolly(b, 'V'); },
    loader(b, H) {
      const h = H || 1.05, th = Math.asin((h - BELT_REAR_Y) / CONVEYOR), c = WHITE, zc = 0.18;
      b.box(-0.275, 0.58, 0, 4.55, 0.56, 1.96, c, 'panel', { f: ['hazard', '#ffffff'], b: ['hazard', '#ffffff'] });
      for (const x of [1.25, -1.65]) for (const z of [1, -1]) b.wheel(x, z * 0.87, 0.33, 0.24);
      b.box(-1.3, 1.0, 0.72, 1.8, 0.3, 0.5, c, 'panel', { s: ['louver', '#ffffff'] });
      b.box(1.0, 1.04, -0.64, 0.46, 0.36, 0.46, '#ffffff', 'seat'); b.box(0.78, 1.36, -0.64, 0.1, 0.5, 0.44, '#ffffff', 'seat');
      b.box(1.78, 1.05, -0.64, 0.28, 0.42, 0.6, c, 'panel');
      b.tube([[1.7, 1.2, -0.64], [1.5, 1.38, -0.64]], 0.02, DARK, 'steel', 5);
      b.at(1.48, 1.4, -0.64, 0, -0.9, 0, () => b.box(0, 0, 0, 0.28, 0.03, 0.28, DARK, 'steel', { u: ['steel', DARK] }));
      b.beacon(1.78, 1.26, -0.64);
      b.at(BELT_REAR_X, BELT_REAR_Y, zc, 0, th, 0, () => {
        b.box(CONVEYOR / 2, -0.12, 0, CONVEYOR, 0.2, 0.86, c, 'paint', { t: null, u: ['steel', DARK] });
        b.quad([0, -0.018, -0.31], [0, -0.018, 0.31], [CONVEYOR, -0.018, 0.31], [CONVEYOR, -0.018, -0.31], 'belt', '#ffffff');
        for (const s of [1, -1]) { b.quad([0, -0.02, s * 0.37 - 0.06], [0, -0.02, s * 0.37 + 0.06], [CONVEYOR, -0.02, s * 0.37 + 0.06], [CONVEYOR, -0.02, s * 0.37 - 0.06], 'paint', c); b.box(CONVEYOR / 2, 0.03, s * 0.44, CONVEYOR - 0.3, 0.1, 0.04, YELLOW, 'paint'); }
        b.at(CONVEYOR + 0.03, -0.12, 0, 0, 0, 0, () => b.cyl(0.11, 0.86, RUBBER, 'rubber', 'rubber', 8));
        b.at(-0.02, -0.12, 0, 0, 0, 0, () => b.cyl(0.11, 0.86, RUBBER, 'rubber', 'rubber', 8));
        b.at(0, 0, -0.44, 0, 0, 0, () => b.rail(1.6, 5.9, 0.95, 0, 4, YELLOW));
      });
      const up = (d) => [BELT_REAR_X + d * Math.cos(th), BELT_REAR_Y + d * Math.sin(th) - 0.2];
      for (const [x0, d] of [[1.3, 5.2], [-2.2, 1.3]]) { const [x1, y1] = up(d); for (const s of [0.52, -0.2]) b.beam(x0, 0.86, x1, y1, s, 0.09, 0.07, DARK); }
      for (const s of [1, -1]) { b.decal('head', 2.012, 0.68, s * 0.8, 0.14, 0.14, 'f'); b.decal('tail', -2.562, 0.68, s * 0.8, 0.12, 0.12, 'b'); }
      b.both(num(7), 0.2, 0.62, 0.992, 0.28, 0.28, c); b.both('tRamp', -1.3, 0.62, 0.992, 1.5, 0.19, c);
    },
    catering(b, H) {
      const f = H || 1.2, c = WHITE;
      b.box(-1.3, 0.85, 0, 5.8, 0.22, 1.0, DARK, 'steel', { u: ['steel', DARK] });
      cabOver(b, 1.5, 3.42, 2.3, 0.55, 2.45, c);
      b.beacon(2.3, 2.45, 0);
      for (const z of [1, -1]) { b.wheel(2.6, z * 1.0, 0.46, 0.3); b.wheel(-2.4, z * 0.98, 0.46, 0.56); b.box(-2.4, 1.0, z * 0.98, 1.2, 0.06, 0.6, DARK, 'steel'); b.box(0.1, 0.72, z * 0.82, 1.3, 0.42, 0.5, STEEL, 'steel'); }
      b.box(-1.74, f + 1.15, 0, 5.0, 2.3, 2.59, '#ffffff', 'ribbed', { t: ['paint', '#d9d9d6'], b: ['rolldoor', '#ffffff'], f: ['panel', c], u: ['steel', DARK] });
      b.box(-1.74, f - 0.1, 0, 4.9, 0.2, 2.3, DARK, 'steel', { t: null, u: ['steel', DARK] });
      b.decal('seat', 0.772, f + 1.0, 0, 1.0, 1.9, 'f', '#33363a');
      b.both('tCater', -1.74, f + 1.55, 1.307, 3.7, 0.46, '#f0f0ef');
      b.both(num(3), 0.2, f + 0.4, 1.307, 0.4, 0.4, '#f0f0ef');
      const tipX = H ? 3.65 : 1.5;
      b.box((0.76 + tipX) / 2, f - 0.06, 0, tipX - 0.76, 0.1, 1.7, STEEL, 'steel', { t: ['steel', '#b4b9be'], u: ['steel', DARK] });
      for (const s of [1, -1]) b.at(0, f, s * 0.83, 0, 0, 0, () => b.rail(0.8, tipX - 0.35, 1.05, 0, H ? 3 : 1, YELLOW));
      if (H) {
        for (const z of [0.86, -0.86]) { b.beam(-3.9, 1.02, 0.4, f - 0.26, z, 0.17, 0.1, '#5b6066'); b.beam(0.4, 1.02, -3.9, f - 0.26, z - Math.sign(z) * 0.12, 0.17, 0.1, '#5b6066'); }
        b.tube([[-0.9, 1.0, 0], [-2.7, f - 0.3, 0]], 0.08, '#b9bec4', 'steel', 8);
        for (const x of [-3.95, 0.95]) for (const z of [1.18, -1.18]) { b.box(x, 0.5, z, 0.13, 1.0, 0.13, YELLOW, 'hazard'); b.box(x, 0.03, z, 0.34, 0.06, 0.34, DARK, 'steel'); b.box(x, 0.9, z * 0.72, 0.12, 0.12, Math.abs(z) * 0.62, DARK, 'steel'); }
      }
    },
    cloader(b, H) {
      const f = H || 2.8, fm = f - 0.85, c = WHITE;
      b.box(0, 0.56, 0, 8.4, 0.4, 2.5, c, 'panel', { f: ['hazard', '#ffffff'], b: ['hazard', '#ffffff'] });
      for (const z of [1, -1]) { b.wheel(3.0, z * 1.32, 0.42, 0.36); b.wheel(-2.5, z * 1.36, 0.3, 0.28); b.wheel(-3.25, z * 1.36, 0.3, 0.28); }
      const deck = (x0, x1, y) => { b.box((x0 + x1) / 2, y - 0.1, 0, x1 - x0, 0.2, 3.1, c, 'paint', { t: ['rollers', '#ffffff'], u: ['steel', DARK] }); for (const z of [1.5, -1.5]) b.box((x0 + x1) / 2, y + 0.07, z, x1 - x0, 0.14, 0.08, YELLOW, 'paint'); };
      deck(1.1, 4.2, f); deck(-4.15, 1.0, fm);
      for (const z of [1.2, -1.2]) { b.beam(1.3, 0.8, 4.0, f - 0.24, z, 0.16, 0.1, '#5b6066'); b.beam(4.0, 0.8, 1.3, f - 0.24, z - Math.sign(z) * 0.12, 0.16, 0.1, '#5b6066'); b.beam(-4.0, 0.8, 0.8, fm - 0.24, z, 0.16, 0.1, '#5b6066'); b.beam(0.8, 0.8, -4.0, fm - 0.24, z - Math.sign(z) * 0.12, 0.16, 0.1, '#5b6066'); }
      b.box(1.8, f + 0.55, 1.3, 0.8, 1.1, 0.42, c, 'panel'); b.beacon(1.8, f + 1.1, 1.3);
      b.at(0, f, 1.56, 0, 0, 0, () => b.rail(1.2, 2.35, 1.05, 0, 2, YELLOW));
      b.at(0, fm, -1.56, 0, 0, 0, () => b.rail(-4.0, 0.8, 1.0, 0, 5, YELLOW));
      uld(b, -1.6, fm + 0.01, '#eef0f2');
      b.both(num(1), -3.2, 0.56, 1.262, 0.3, 0.3, c);
    },
    fuel(b) {
      const c = WHITE;
      b.box(-0.6, 0.8, 0, 8.8, 0.24, 1.0, DARK, 'steel', { u: ['steel', DARK] });
      b.prism([[2.3, 0.55], [5.0, 0.55], [5.0, 1.3], [4.86, 1.66], [3.78, 1.78], [3.42, 2.56], [3.2, 2.7], [2.3, 2.7]], -1.15, 1.15, c, 'panel', [null, ['grille', '#ffffff'], ['paint', c], ['paint', c], ['glass', '#ffffff']]);
      b.both('glass', 2.92, 2.14, 1.162, 0.86, 0.62);
      b.box(5.07, 0.62, 0, 0.14, 0.3, 2.4, STEEL, 'steel'); b.beacon(2.8, 2.7, 0);
      for (const z of [1, -1]) { b.wheel(4.0, z * 1.03, 0.5, 0.3); b.wheel(-2.5, z * 0.99, 0.5, 0.56); b.wheel(-3.82, z * 0.99, 0.5, 0.56); b.box(-3.16, 1.08, z * 0.99, 2.6, 0.06, 0.6, DARK, 'steel'); b.box(4.0, 1.12, z * 1.03, 1.2, 0.08, 0.34, c, 'paint'); }
      b.loft([{ x: -4.74, y: 2.0, ry: 0.5, rz: 0.66 }, { x: -4.6, y: 2.0, ry: 0.9, rz: 1.16 }, { x: -4.45, y: 2.0, ry: 0.95, rz: 1.22 }, { x: 1.85, y: 2.0, ry: 0.95, rz: 1.22 }, { x: 2.0, y: 2.0, ry: 0.9, rz: 1.16 }, { x: 2.12, y: 2.0, ry: 0.5, rz: 0.66 }], 18, '#f1f0ec', 'paint');
      b.box(-4.76, 2.0, 0, 0.03, 0.98, 1.3, '#f1f0ec', 'paint'); b.box(2.14, 2.0, 0, 0.03, 0.98, 1.3, '#f1f0ec', 'paint');
      b.box(-1.3, 2.97, 0, 5.6, 0.05, 0.62, STEEL, 'steel', { u: ['steel', DARK] });
      for (const x of [-2.9, 0.2]) b.at(x, 2.94, 0, 0, 0, 0, () => b.lathe([[0.3, 0], [0.3, 0.1], [0, 0.11]], 10, STEEL, 'steel'));
      b.box(-1.3, 1.12, 0, 6.4, 0.34, 2.36, c, 'panel', { u: ['steel', DARK] });
      for (const z of [1, -1]) b.box(-0.2, 0.86, z * 1.06, 2.2, 0.56, 0.3, '#c9ccd0', 'steel', { s: ['louver', '#ffffff'] });
      b.box(-4.86, 1.0, 0, 0.3, 0.9, 2.36, c, 'panel', { b: ['chevron', '#ffffff'] });
      b.at(-4.2, 1.02, 0, 0, 0, 0, () => { b.cyl(0.36, 1.5, RUBBER, 'rubber', null, 10); for (const z of [0.76, -0.76]) b.at(0, 0, z, 0, 0, 0, () => b.cyl(0.46, 0.04, '#c4232b', 'paint', 'paint', 12)); });
      b.both('tFuel', -1.3, 2.0, 1.262, 4.3, 0.54, '#f1f0ec');
      b.both('tJetA', -1.3, 1.13, 1.192, 2.6, 0.3, c);
      b.both('diamond', 1.3, 1.13, 1.192, 0.3, 0.3, c); b.decal('diamond', -5.022, 1.2, 0.7, 0.3, 0.3, 'b', c);
      b.both(num(2), 2.75, 1.3, 1.162, 0.34, 0.34, c);
    },
    gpu(b) {
      const c = '#e6e4dc';
      b.box(0, 0.36, 0, 2.84, 0.12, 1.5, DARK, 'steel', { u: ['steel', DARK] });
      for (const x of [0.95, -0.95]) for (const z of [1, -1]) b.wheel(x, z * 0.78, 0.26, 0.16);
      b.box(0, 0.95, 0, 2.5, 1.06, 1.44, c, 'panel', { t: ['paint', YELLOW] });
      b.both('louver', -0.45, 0.86, 0.732, 1.3, 0.66); b.both('tGpu', 0.2, 1.34, 0.732, 1.4, 0.16, c);
      b.decal('seat', 1.262, 1.05, 0, 0.9, 0.5, 'f', '#3a3d42');
      b.tube([[1.25, 0.4, 0], [1.42, 0.42, 0], [1.56, 1.3, 0]], 0.03, YELLOW, 'paint', 5); b.tube([[1.56, 1.3, -0.14], [1.56, 1.3, 0.14]], 0.025, YELLOW, 'paint', 5);
      b.at(-0.7, 1.48, 0.3, 0, 0, 0, () => b.lathe([[0.07, 0], [0.07, 0.24], [0.09, 0.26], [0, 0.26]], 8, '#3a3632', 'steel'));
      const ring = []; for (let i = 0; i <= 10; i++) { const f = (i / 10) * 6.2832; ring.push([-1.3, 1.0 + 0.28 * Math.cos(f), 0.28 * Math.sin(f)]); }
      b.tube(ring, 0.04, '#1b1b1d', 'rubber', 5);
    },
    asu(b) {
      const c = '#e6e4dc';
      b.box(0, 0.42, 0, 3.6, 0.12, 1.6, DARK, 'steel', { u: ['steel', DARK] });
      for (const x of [1.2, -1.2]) for (const z of [1, -1]) b.wheel(x, z * 0.86, 0.3, 0.18);
      b.box(-0.1, 1.27, 0, 3.3, 1.58, 1.84, c, 'panel', { t: ['paint', c] });
      b.both('louver', -0.6, 1.2, 0.932, 1.9, 1.0); b.both('tAir', 0.9, 1.8, 0.932, 1.1, 0.14, c); b.both('chevron', -0.1, 0.6, 0.932, 3.1, 0.14);
      b.at(-1.0, 2.06, 0.4, 0, 0, 0, () => b.lathe([[0.15, 0], [0.15, 0.2], [0.18, 0.22], [0, 0.22]], 10, '#3a3632', 'steel'));
      const coil = []; for (let i = 0; i <= 14; i++) { const f = (i / 14) * 6.2832; coil.push([0.45 + 0.52 * Math.cos(f), 2.15, 0.52 * Math.sin(f)]); }
      b.tube(coil, 0.085, '#b99a2a', 'rubber', 6);
      b.tube([[1.55, 0.46, 0], [1.82, 0.48, 0], [1.96, 1.4, 0]], 0.03, YELLOW, 'paint', 5);
    },
    lav(b) {
      const c = WHITE;
      b.box(-0.5, 0.72, 0, 4.9, 0.2, 0.9, DARK, 'steel', { u: ['steel', DARK] });
      cabOver(b, 1.15, 2.92, 2.0, 0.5, 2.2, c); b.beacon(2.0, 2.2, 0);
      for (const z of [1, -1]) { b.wheel(2.15, z * 0.86, 0.38, 0.26); b.wheel(-1.5, z * 0.84, 0.38, 0.46); }
      b.box(-0.65, 1.42, 0, 3.3, 1.14, 2.06, c, 'panel', { u: ['steel', DARK] });
      b.both('tLav', -0.65, 1.62, 1.042, 2.7, 0.34, c); b.both('chevron', -0.65, 0.98, 1.042, 3.2, 0.12);
      b.loft([{ x: -1.9, y: 2.0, ry: 0.02, rz: 0.5 }, { x: -1.8, y: 2.0, ry: 0.2, rz: 0.7 }, { x: 0.5, y: 2.0, ry: 0.2, rz: 0.7 }, { x: 0.6, y: 2.0, ry: 0.02, rz: 0.5 }], 10, '#b9bec4', 'steel');
      b.box(-2.62, 1.0, 0, 0.66, 0.08, 1.9, STEEL, 'steel', { u: ['steel', DARK] });
      for (const s of [1, -1]) b.at(0, 1.04, s * 0.92, 0, 0, 0, () => b.rail(-2.92, -2.32, 1.0, 0, 1, YELLOW));
      b.at(-2.5, 1.36, 0.35, 0, 0, 0, () => b.cyl(0.26, 0.5, '#2c5d9a', 'rubber', 'rubber', 10));
      b.box(-2.97, 0.72, 0, 0.04, 0.36, 2.0, c, 'chevron'); b.box(-2.3, 0.6, 0, 0.1, 0.5, 0.6, DARK, 'steel');
    },
    pickup(b, yellow) {
      const c = yellow ? YELLOW : WHITE;
      kitCar(b, 'pickup-full', c);
      b.box(0.1, 1.98, 0, 0.2, 0.08, 1.1, '#ffffff', 'amber');
      if (yellow) b.both('checker', -1.72, 1.08, 1.018, 1.7, 0.22); else b.both('tOps', 0.42, 0.86, 1.022, 1.3, 0.17, c);
      b.decal('chevron', -2.962, 1.0, 0, 1.4, 0.2, 'b');
    },
    pickupY(b) { BUILD.pickup(b, true); },
    pallet(b, load) {   // a pallet dolly: the 88 by 125 in pallet is 2.24 by 3.18 m, here a 96 by 125 in one
      b.box(0, 0.44, 0, 3.4, 0.14, 2.5, YELLOW, 'paint', { t: ['rollers', '#ffffff'], u: ['steel', DARK] });
      for (const x of [1.2, -1.2]) { b.box(x, 0.26, 0, 0.1, 0.1, 2.2, DARK, 'steel'); for (const z of [1, -1]) b.wheel(x, z * 1.12, 0.2, 0.13, 10); }
      for (const s of [1, -1]) { b.box(0, 0.56, s * 1.22, 3.4, 0.1, 0.06, YELLOW, 'paint'); b.box(s * 1.72, 0.56, 0, 0.06, 0.1, 2.5, YELLOW, 'paint'); }
      b.tube([[1.7, 0.4, 0.4], [2.2, 0.4, 0], [1.7, 0.4, -0.4]], 0.03, YELLOW, 'paint', 5); b.box(2.2, 0.4, 0, 0.1, 0.04, 0.14, DARK, 'steel', { u: ['steel', DARK] });
      b.box(-0.05, 0.54, 0, 3.18, 0.04, 2.44, '#c9ccd0', 'steel');
      if (load) {
        b.box(-0.05, 1.5, 0, 3.0, 1.8, 2.28, '#ffffff', 'freight', { u: null });
        b.box(-0.05, 2.55, 0, 2.6, 0.3, 1.9, '#ffffff', 'freight', { u: null });
      } else b.box(-0.6, 0.62, 0.3, 1.0, 0.1, 0.8, '#ffffff', 'freight');
    },
    dollyP(b) { BUILD.pallet(b, true); }, dollyQ(b) { BUILD.pallet(b, false); },
    stairs(b, H) {
      const h = H || 2.8, run = h * 1.6, c = WHITE, n = Math.max(6, Math.round(h / 0.19)), xT = 0.05 - run;
      b.box(-0.3, 0.6, 0, 4.5, 0.6, 1.9, c, 'panel', { f: ['hazard', '#ffffff'], b: ['hazard', '#ffffff'] });
      b.box(1.4, 1.2, 0, 1.1, 0.9, 1.7, c, 'panel'); b.decal('glass', 1.952, 1.3, 0, 1.2, 0.55, 'f');
      for (const z of [1, -1]) { b.wheel(1.2, z * 0.98, 0.45, 0.3); b.wheel(-1.7, z * 0.98, 0.45, 0.3); }
      b.box(1.0, h - 0.06, 0, 1.9, 0.12, 2.0, c, 'paint', { t: ['deck', '#ffffff'], u: ['steel', DARK] });
      b.box(1.97, h - 0.3, 0, 0.1, 0.5, 1.8, RUBBER, 'rubber');
      for (let i = 0; i < n; i++) b.box(0.05 - ((i + 0.5) * run) / n, h - ((i + 1) * h) / n - 0.015, 0, run / n, 0.03, 1.4, '#ffffff', 'deck', { u: null });
      for (const z of [0.76, -0.76]) {
        b.beam(0.05, h - 0.14, xT, 0.14, z, 0.12, 0.06, '#5b6066');
        b.tube([[0.05, h + 0.98, z * 1.02], [xT, 1.1, z * 1.02]], 0.022, YELLOW, 'paint', 5); b.tube([[0.05, h + 0.55, z * 1.02], [xT, 0.7, z * 1.02]], 0.016, YELLOW, 'paint', 4);
        for (const t of [0, 0.5, 1]) { const x = 0.05 + (xT - 0.05) * t, y = h * (1 - t); b.tube([[x, y, z * 1.02], [x, y + 1.0, z * 1.02]], 0.02, YELLOW, 'paint', 4); }
      }
      for (const z of [1.0, -1.0]) b.at(0, h, z, 0, 0, 0, () => b.rail(0.1, 1.9, 1.0, 0, 2, YELLOW));
      b.at(0, h, 0, 0, 0, 0, () => b.tube([[0.1, 1.0, 1.0], [0.1, 1.0, -1.0]], 0.022, YELLOW, 'paint', 5));
      b.beacon(1.9, h + 1.0, 0.95);
      b.decal('chevron', -2.512, 0.6, 0, 1.6, 0.2, 'b');
    },
    bus(b) {   // the apron passenger bus, 12 m, low floor
      const c = WHITE;
      kitCar(b, 'shuttle-bus', c, APRON_BUS);
      b.both('paint', 0.25, 0.98, 1.288, 5.4, 0.2, '#2a4d8f'); b.both('tShuttle', 0.2, 2.6, 1.262, 3.2, 0.3, '#ffffff');
      for (const x of [3.0, -1.6]) b.box(x, 3.02, 0, 2.2, 0.14, 1.6, '#d7d9db', 'panel', { u: null });
      b.beacon(4.9, 2.98, 0);
    },
    car(b, suv) { kitCar(b, suv ? 'suv-mid' : 'sedan-mid', '#ffffff', {}, true); },   // only where there is no fleet to draw it
    sedan(b) { BUILD.car(b, false); }, suv(b) { BUILD.car(b, true); },
    golf(b) {
      const c = '#ecebe6';
      b.box(-0.1, 0.5, 0, 2.3, 0.3, 1.1, c, 'gloss'); b.box(0.95, 0.66, 0, 0.55, 0.42, 1.08, c, 'gloss');
      b.box(-0.2, 0.78, 0, 0.55, 0.14, 0.9, '#ffffff', 'seat'); b.box(-0.5, 1.05, 0, 0.1, 0.5, 0.9, '#ffffff', 'seat');
      for (const x of [0.65, -1.05]) for (const z of [0.55, -0.55]) b.tube([[x, 0.8, z], [x, 1.86, z]], 0.022, c, 'paint', 4);
      b.box(-0.2, 1.88, 0, 2.2, 0.06, 1.2, '#e8e6e0', 'paint');
      b.box(0.68, 1.3, 0, 0.02, 0.9, 1.0, '#ffffff', 'glass');
      b.box(-1.1, 0.7, 0, 0.5, 0.3, 1.08, DARK, 'steel');
      for (const x of [0.85, -0.85]) for (const z of [1, -1]) b.wheel(x, z * 0.5, 0.22, 0.14, 10);
      for (const s of [1, -1]) b.decal('head', 1.232, 0.7, s * 0.38, 0.14, 0.1, 'f');
    },
    tugS(b) {   // the small electric tug a business aviation operator keeps for its jets
      const c = YELLOW;
      b.box(0, 0.52, 0, 2.5, 0.62, 1.1, c, 'panel', { f: ['hazard', '#ffffff'], b: ['hazard', '#ffffff'] });
      for (const x of [0.8, -0.8]) for (const z of [1, -1]) b.wheel(x, z * 0.5, 0.26, 0.2, 10);
      b.box(-0.5, 0.95, 0, 0.5, 0.2, 0.6, '#ffffff', 'seat'); b.box(-0.72, 1.2, 0, 0.1, 0.5, 0.58, '#ffffff', 'seat');
      b.tube([[0.2, 0.83, 0], [0.02, 1.15, 0]], 0.02, DARK, 'steel', 5);
      b.at(0.0, 1.17, 0, 0, -0.9, 0, () => b.box(0, 0, 0, 0.26, 0.03, 0.26, DARK, 'steel', { u: ['steel', DARK] }));
      for (const z of [0.5, -0.5]) { b.tube([[-0.85, 0.83, z], [-0.85, 1.5, z]], 0.022, c, 'paint', 4); b.tube([[-0.3, 0.83, z], [-0.3, 1.5, z]], 0.022, c, 'paint', 4); }
      b.box(-0.58, 1.52, 0, 0.7, 0.05, 1.08, c, 'paint'); b.beacon(-0.7, 1.5, 0);
      for (const s of [1, -1]) b.decal('head', 1.252, 0.62, s * 0.38, 0.14, 0.14, 'f');
      b.box(1.32, 0.45, 0, 0.1, 0.1, 0.5, STEEL, 'steel');
    },
    towbarS(b) {
      b.tube([[-0.9, 0.32, 0], [0.9, 0.4, 0]], 0.04, WHITE, 'paint', 8);
      b.box(-0.93, 0.32, 0, 0.14, 0.09, 0.16, STEEL, 'steel', { u: ['steel', STEEL] }); b.box(0.93, 0.4, 0, 0.12, 0.07, 0.14, STEEL, 'steel', { u: ['steel', STEEL] });
      for (const s of [1, -1]) b.wheel(-0.1, s * 0.3, 0.12, 0.08, 8);
    },
    stepvan(b) {
      const c = WHITE, W = 2.2;
      b.prism([[-3.4, 0.55], [3.0, 0.5], [3.4, 0.6], [3.4, 1.2], [3.2, 1.4], [2.65, 2.35], [2.4, 2.72], [-3.4, 2.72]], -W / 2, W / 2, c, 'panel', [null, ['grille', '#ffffff'], ['paint', c], ['paint', c], ['glass', '#ffffff'], ['paint', c], ['paint', c], ['rolldoor', '#ffffff']]);
      b.both('glass', 2.5, 1.75, W / 2 + 0.012, 0.9, 0.6);
      b.both('paint', -0.4, 1.15, W / 2 + 0.011, 5.6, 0.22, '#4b2a86');
      b.both('tExpr', -0.4, 1.85, W / 2 + 0.012, 4.2, 0.52, '#ffffff');
      for (const x of [2.1, -1.9]) for (const z of [1, -1]) b.wheel(x, z * 0.98, 0.4, 0.26, 12);
      for (const s of [1, -1]) { b.decal('head', 3.412, 0.85, s * 0.75, 0.22, 0.2, 'f'); b.decal('tail', -3.412, 0.85, s * 0.9, 0.14, 0.4, 'b'); b.box(2.9, 1.7, s * 1.2, 0.08, 0.26, 0.14, DARK, 'steel'); }
      b.box(3.42, 0.6, 0, 0.12, 0.26, 2.1, DARK, 'steel'); b.beacon(2.0, 2.72, 0);
    },
    boxtruck(b) {
      const c = WHITE;
      b.box(-0.5, 0.8, 0, 8.2, 0.22, 1.0, DARK, 'steel', { u: ['steel', DARK] });
      cabOver(b, 2.0, 3.8, 2.3, 0.55, 2.45, c); b.beacon(3.0, 2.45, 0);
      for (const z of [1, -1]) { b.wheel(3.0, z * 1.0, 0.46, 0.3, 12); b.wheel(-2.4, z * 0.98, 0.46, 0.56, 12); }
      b.box(-1.5, 2.15, 0, 7.0, 2.5, 2.45, '#ffffff', 'ribbed', { b: ['rolldoor', '#ffffff'], f: ['panel', c], t: ['paint', '#d9d9d6'], u: ['steel', DARK] });
      b.both('tExpr', -1.5, 2.3, 1.237, 4.8, 0.6, '#ffffff'); b.both('paint', -1.5, 1.45, 1.237, 6.6, 0.2, '#4b2a86');
      b.box(-5.05, 0.75, 0, 0.12, 0.3, 2.3, '#ffffff', 'chevron');
    },
    refuelS(b) {   // an FBO refueler, about 3,000 gallons, on a conventional cab
      const c = WHITE;
      b.box(-0.2, 0.8, 0, 7.0, 0.22, 0.95, DARK, 'steel', { u: ['steel', DARK] });
      b.prism([[1.3, 0.5], [3.65, 0.5], [3.65, 1.2], [3.5, 1.45], [2.7, 1.55], [2.3, 2.3], [2.1, 2.42], [1.3, 2.42]], -1.1, 1.1, c, 'panel', [null, ['grille', '#ffffff'], ['paint', c], ['paint', c], ['glass', '#ffffff']]);
      b.both('glass', 1.95, 1.95, 1.112, 0.8, 0.55);
      for (const z of [1, -1]) { b.wheel(2.9, z * 1.0, 0.46, 0.3, 12); b.wheel(-1.9, z * 0.98, 0.46, 0.56, 12); b.box(-1.9, 1.0, z * 0.98, 1.1, 0.06, 0.6, DARK, 'steel'); }
      b.loft([{ x: -3.62, y: 1.9, ry: 0.5, rz: 0.6 }, { x: -3.5, y: 1.9, ry: 0.88, rz: 1.0 }, { x: -3.4, y: 1.9, ry: 0.9, rz: 1.02 }, { x: 1.0, y: 1.9, ry: 0.9, rz: 1.02 }, { x: 1.1, y: 1.9, ry: 0.88, rz: 1.0 }, { x: 1.22, y: 1.9, ry: 0.5, rz: 0.6 }], 16, '#f1f0ec', 'paint');
      b.box(-1.2, 2.8, 0, 4.0, 0.05, 0.5, STEEL, 'steel', { u: ['steel', DARK] });
      b.at(-0.4, 2.78, 0, 0, 0, 0, () => b.lathe([[0.26, 0], [0.26, 0.1], [0, 0.11]], 10, STEEL, 'steel'));
      b.box(-1.0, 1.1, 0, 5.2, 0.3, 2.0, c, 'panel', { u: ['steel', DARK] });
      b.box(-3.75, 1.0, 0, 0.3, 0.8, 2.0, c, 'panel', { b: ['chevron', '#ffffff'] });
      b.at(-3.3, 1.0, 0, 0, 0, 0, () => b.cyl(0.3, 1.3, RUBBER, 'rubber', null, 10));
      b.both('tFbo', -1.2, 1.95, 1.032, 3.6, 0.42, '#f1f0ec'); b.both('diamond', 0.3, 1.1, 1.012, 0.28, 0.28, c);
      b.box(3.7, 0.6, 0, 0.12, 0.3, 2.3, STEEL, 'steel'); b.beacon(1.8, 2.42, 0);
    },

    van(b) {
      const c = WHITE;
      kitCar(b, 'van-full', c, RAMP_VAN);
      b.both('tRamp', -1.0, 1.55, 0.992, 2.2, 0.27, c); b.both(num(5), -2.35, 1.0, 1.002, 0.26, 0.26, c);
      b.box(0.3, 2.14, 0, 0.18, 0.08, 0.9, '#ffffff', 'amber');
      b.decal('chevron', -2.87, 0.74, 0, 1.4, 0.18, 'b');
    },
  };

  /* ---------------------------------------------------------------- build ---------------------------------- */
  /** The tile of about 500 m a point is in. The grid is shifted so that the finished slice (x -300 to 600, z -380 to 250) falls in two tiles. */
  const TILE = 640, tileOf = (x, z) => Math.floor((x + 330) / TILE) + '|' + Math.floor((z + 400) / TILE);
  function build(ctx) {
    const { THREE, kit, group } = ctx, D = ctx.data, U = AUS.util;
    // Gate changes only move the equipment. Keep its paint and models on the GPU.
    if (!kit.vehicleAssets) {
      const atlas = paintAtlas(kit);
      const paint = new THREE.MeshStandardMaterial({ map: atlas.map, roughnessMap: atlas.orm, metalnessMap: atlas.orm, roughness: 1, metalness: 1, vertexColors: true, emissive: 0xffffff, emissiveMap: atlas.emissive, emissiveIntensity: 1.1, envMapIntensity: 0.9 });
      const geos = {};
      kit.vehicleAssets = {atlas,paint,geos};
    }
    const {atlas,paint,geos} = kit.vehicleAssets;
    const geoOf = (name) => {
      if (geos[name]) return geos[name];
      const [base, arg] = name.split('@'), b = Builder(THREE, atlas, kit);
      BUILD[base](b, Number(arg) || 0);
      return (geos[name] = b.geometry());
    };
    const plan = layout(ctx.park, ctx.gates, D, U, ctx.field || AUS.field);   // every parked aircraft: gates, cargo ramp, remote stands, private aviation
    AUS.vehiclesPlan = plan;
    group.userData.tugs = plan.items.filter((it) => /^tug/.test(it.type)).map((it) => [it.x, it.z]);

    // parked equipment: one instanced mesh per type per tile of about 500 m
    const byType = {};
    const spare = AUS.fleet?.ready ? (AUS.fleet.airside ??= { full: false }) : null, carIds = { sedan: ['sedan-mid', 'sedan-compact'], suv: ['suv-mid', 'crossover-compact'] };
    const used = { sedan: 0, suv: 0 };
    const toFleet = (it) => {   // the fleet is fixed once built, so later layouts reuse the cars of the first
      const n = carIds[it.type] && spare ? used[it.type]++ : -1; if (n < 0) return false;
      const list = (spare[it.type] ??= []);
      if (n >= list.length) { if (spare.full) return false; list.push(AUS.fleet.moving({ id: carIds[it.type][n % 2], color: it.tint || undefined })); }
      AUS.fleet.pose(list[n], it.x, 0, it.z, it.ry); return true;
    };
    plan.items = plan.items.filter((it) => !toFleet(it));
    if (spare) { spare.full = true; for (const t in used) for (const i of (spare[t] || []).slice(used[t])) AUS.fleet.hide(i); }
    for (const it of plan.items) { const k = it.type + '|' + tileOf(it.x, it.z); (byType[k] = byType[k] || []).push(it); }
    const col = new THREE.Color();
    for (const k in byType) {
      const list = byType[k], type = k.split('|')[0], im = kit.instances(geoOf(type), paint, list);
      list.forEach((it, i) => { if (it.tint) col.set(it.tint).multiplyScalar(it.shade); else col.setScalar(it.shade); im.setColorAt(i, col); });
      im.instanceColor.needsUpdate = true;
      im.name = k;
      group.add(im);
    }
    // cones and chocks
    {
      const b = Builder(THREE, atlas, kit);
      b.box(0, 0.015, 0, 0.36, 0.03, 0.36, '#2a2a2c', 'rubber');
      b.lathe([[0.135, 0.03], [0.03, 0.71], [0, 0.712]], 10, '#ffffff', 'cone');
      group.add(kit.instances(b.geometry(), paint, plan.cones));
      const c = Builder(THREE, atlas, kit);
      c.prism([[-0.17, 0], [0.17, 0], [0.03, 0.2], [-0.03, 0.2]], -0.26, 0.26, '#ffffff', 'hazard');
      c.tube([[0, 0.12, 0.26], [0, 0.03, 0.5], [0, 0.03, 0.8]], 0.012, '#d8d2c0', 'rubber', 4);
      group.add(kit.instances(c.geometry(), paint, plan.chocks.map((k) => ({ x: k.x, z: k.z, ry: k.ry, sx: k.s, sy: k.s, sz: k.s }))));
    }
    // hoses and cables, all in one mesh
    if (plan.lines.length) {
      const b = Builder(THREE, atlas, kit);
      for (const ln of plan.lines) b.tube(ln.pts, ln.r, ln.color, 'rubber', 6);
      group.add(kit.mesh(b.geometry(), paint));
    }

    // beacons that flash: on equipment working an aircraft and on traffic
    const amber = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: 0xffa21a }));
    const dome = new THREE.SphereGeometry(0.085, 8, 6);
    const lit = [[], []];
    plan.items.forEach((it, i) => {
      const d = dims(it.type);
      if (!it.blink || !d.beacon) return;
      const c = Math.cos(it.ry), s = Math.sin(it.ry), [bx, by, bz] = d.beacon;
      lit[i % 2].push({ x: it.x + c * bx + s * bz, y: by + 0.08, z: it.z - s * bx + c * bz });
    });
    lit.forEach((list, i) => { if (!list.length) return; const im = kit.instances(dome, amber[i], list); im.castShadow = false; im.receiveShadow = false; group.add(im); });

    // traffic: each member is its own mesh following the lane, a set distance behind the one in front
    const HITCH = { tractor: [1.45, 1.45], pickup: [2.9, 2.9], pickupY: [2.9, 2.9], van: [2.85, 2.85], fuel: [5.03, 5.03], catering: [3.55, 4.24], tug: [2.36, 2.36], towbar: [2.3, 2.25], cartB: [2.34, 1.58], cartC: [2.34, 1.58], cartE: [2.34, 1.58], dolly: [2.05, 1.2], dollyU: [2.05, 1.2], dollyV: [2.05, 1.2] };
    const movers = [];
    for (const [routeName, reversed, where, speed, members] of plan.units) {
      const center = reversed ? plan.routes[routeName].slice().reverse() : plan.routes[routeName];
      const path = kit.offset(center, -1.9), lane = AUS.steer.road(path, speed), len = lane.length;
      let back = 0;
      const parts = members.map((type, i) => {
        if (i) back += HITCH[members[i - 1]][1] + HITCH[type][0] + 0.06;
        const m = kit.mesh(geoOf(type), paint, group);
        const d = dims(type);
        if (d.beacon) { const f = new THREE.Mesh(dome, amber[movers.length % 2]); f.position.set(d.beacon[0], d.beacon[1] + 0.08, d.beacon[2]); m.add(f); }
        return { m, back };
      });
      movers.push({ lane, len, t: lane.when(where * len), parts, tail: back + 6, speed, go: 1 });
    }
    // Adapted from Dean's vehicle yielding. Look ahead before crossing
    // an active taxilane, but keep clearing it once inside.
    function mustWait(lane,len,d) {
      if (!AUS.aircraftNear || d<=0 || d>=len) return false;
      const near=(ahead,r) => {
        const {x,z}=lane.line.pose(Math.min(len,d+ahead));
        return AUS.aircraftNear(x,z,r);
      };
      return !near(0,3) && (near(12,9) || near(26,15));
    }
    // Run a vehicle's clock, easing it to a stop and away again. Past the end of the lane it rolls on until its tail is off.
    function advance(u, wait, dt, end) {
      u.go = Math.max(0, Math.min(1, u.go + (wait ? -dt / 1.6 : dt / 2.4)));
      u.t += dt * u.go * u.go * (3 - 2 * u.go);
      if (u.t > u.lane.duration + end / u.speed) u.t = 0;
      u.d = u.t < u.lane.duration ? u.lane.at(u.t) : u.len + (u.t - u.lane.duration) * u.speed;
    }
    const setMovers = (dt) => {
      for (const mv of movers) {
        advance(mv, dt > 0 && mustWait(mv.lane,mv.len,mv.d), dt, mv.tail);
        for (const part of mv.parts) {
          const d = mv.d - part.back;
          part.m.visible = d > 0 && d < mv.len;
          if (!part.m.visible) continue;
          const at = mv.lane.line.pose(d);
          part.m.position.set(at.x, 0, at.z);
          part.m.rotation.y = at.yaw;
        }
      }
    };
    setMovers(0);

    // traffic on the airside and landside roads: one instanced mesh per type, matrices rewritten each frame
    // Rebuilding gate equipment must not respawn cars on the public roads.
    const flow = plan.traffic.filter(u => u.zone !== 'landside');
    const landside = plan.traffic.filter(u => u.zone === 'landside');
    flow.push(...(AUS.fleet ? (AUS.fleet.roadFlow ??= landside) : landside));
    const sets = {}, q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), pv = new THREE.Vector3(), sv = new THREE.Vector3(), zero = new THREE.Vector3(0, 0, 0), rs = kit.rand(31);
    {
      const lists = {};
      const fleet=AUS.fleet, rng=kit.rand(41);
      // Vehicle geometry is rebuilt at a gate change. Reuse the fixed road
      // traffic slots instead of adding another set of cars to the scene.
      const pool=fleet && (fleet.traffic ??= []);
      const kinds={sedan:'small',suv:'big',pickup:'pickup-full',van:'van',bus:'bus'};
      let next=0;
      for (const u of flow) for (const m of u.members) {
        if (fleet?.ready && u.zone==='landside' && kinds[m.type]) {
          m.fleet=pool[next] ??= fleet.moving({kind:kinds[m.type],rng,color:m.tint || undefined});
          next++;
        } else (lists[m.type] ??= []).push(m);
      }
      for (const t in lists) {
        const list = lists[t], im = kit.instances(geoOf(t), paint, list.map(() => ({ y: -100 })));
        list.forEach((m, i) => { m.i = i; const v = 0.86 + rs() * 0.14; if (m.tint) col.set(m.tint).multiplyScalar(v); else col.setScalar(v); im.setColorAt(i, col); });
        im.instanceColor.needsUpdate = true; im.frustumCulled = false; im.name = 'traffic ' + t;
        group.add(im); sets[t] = im;
      }
    }
    const lanesOf = new Map();
    for (const u of flow) {
      if (!u.lane) { u.lane = AUS.steer.road(u.path, u.speed); u.go = 1; u.t = u.d0 < u.len ? u.lane.when(u.d0 * u.lane.length / u.len) : u.lane.duration + (u.d0 - u.len) / u.speed; u.len = u.lane.length; }
      if (!lanesOf.has(u.path)) lanesOf.set(u.path, []);
      lanesOf.get(u.path).push(u);
    }
    // Keep a gap to the vehicle in front, its trailers included, when that one is waiting for an aircraft.
    const closeUp = (u) => lanesOf.get(u.path).some((o) => o !== u && o.go < 1 && o.d > u.d && o.d - o.members.at(-1).back - u.d < 16);
    const setFlow = (dt) => {
      for (const u of flow) {
        advance(u, dt > 0 && u.zone!=='landside' && (mustWait(u.lane,u.len,u.d) || closeUp(u)), dt, u.tail);
        for (const m of u.members) {
          const d = u.d - m.back, im = sets[m.type];
          if (m.fleet!=null) {
            if (d<=0 || d>=u.len) AUS.fleet.hide(m.fleet);
            else {
              const at=u.lane.line.pose(d);
              AUS.fleet.pose(m.fleet,at.x,0,at.z,at.yaw);
            }
            continue;
          }
          if (d <= 0 || d >= u.len) { im.setMatrixAt(m.i, m4.compose(pv.set(0, -100, 0), q.identity(), zero)); continue; }
          const at = u.lane.line.pose(d);
          im.setMatrixAt(m.i, m4.compose(pv.set(at.x, 0, at.z), q.setFromAxisAngle(up, at.yaw), sv.set(1, 1, 1)));
        }
      }
      for (const t in sets) sets[t].instanceMatrix.needsUpdate = true;
    };
    setFlow(0);
    return {
      update(dt, time) {
        setMovers(dt);
        setFlow(dt);
        for (let i = 0; i < 2; i++) { const t = (time * 1.15 + i * 0.5) % 1, k = t < 0.16 ? 1 : t < 0.3 ? 0.25 : 0.1; amber[i].color.setRGB(2.4 * k, 1.25 * k, 0.16 * k); }
      },
    };
  }

  AUS.pieces.vehicles = { label: 'Vehicles', build, layout, dims, tileOf };
})();
