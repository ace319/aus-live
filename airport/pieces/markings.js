/* Markings: all paint and airfield furniture that is not the runway's.

   Taxiway centerlines and edge lines, runway holding positions with their painted "18L" signs, the green no-taxi
   islands, apron taxilanes, stand lead-in lines with stop bars and numbers, equipment restraint lines, the
   hatching under the jet bridges, vehicle road lines and zipper crossings, the east service road, taxiway edge
   and centerline lights, and the taxiway guidance signs.

   HOW IT IS ORGANIZED
     plan(env)   pure data, no THREE: every strip, fill, painted sign, light and sign as 2D geometry in meters.
                 tools-markings/survey.js draws this plan over ref/aerial.jpg, which is how positions were checked.
     build(ctx)  turns the plan into a handful of merged meshes on the kit's paint layers.

   WHERE THE NUMBERS COME FROM
     Positions: measured on ref/aerial.jpg with tools-markings/survey.js (a meter grid over the photograph).
     Centerlines start from data.taxiways and data.stands and are corrected where the photograph differs.
     Dimensions: FAA AC 150/5340-1M (markings), AC 150/5340-18H (signs), AC 150/5340-30J (lighting):
       taxiway centerline 12 in on a low-visibility route, 6 in elsewhere, 6 in black border on concrete
       enhanced centerline: 9 ft dashes, 3 ft gaps, 6 in wide, for 150 ft before a runway holding position
       taxiway edge: two continuous 6 in lines 6 in apart
       runway holding position (pattern A): two solid and two dashed 12 in lines, 12 in spaces, 3 ft dashes
       intermediate holding position: one 12 in line of 3 ft dashes
       painted signs: 12 ft inscriptions; apron entrance point: 9 ft circle, 4 ft inscription
       shoulder stripes 3 ft wide every 100 ft; road lines 6 in, lane dashes 15 ft on 25 ft off,
       zipper edge blocks 12 in by 4 ft, stop bar 2 ft
       signs: size 3 (18 in legend, 30 in panel, top 42 in above grade)
       edge lights 14 in tall; centerline lights 50 ft apart, closer on curves */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.pieces = AUS.pieces || {};
  const U = AUS.util;
  const FT = 0.3048;

  /* ---------------------------------------------------------------- geometry helpers */
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const unit = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
  const leftOf = (d) => [d[1], -d[0]];
  const tidy = (pts) => pts.filter((p, i) => !i || U.dist(p, pts[i - 1]) > 0.05);
  const smooth = (pts, r = 9) => tidy(U.fillet(pts, r, 1.5));
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  /** the part of a line between two distances along it */
  function cut(pts, d0, d1) {
    const out = [];
    let run = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], L = U.dist(a, b);
      if (L < 1e-6) continue;
      if (run + L >= d0 && run <= d1) {
        const t0 = Math.max(0, (d0 - run) / L), t1 = Math.min(1, (d1 - run) / L);
        if (!out.length) out.push(lerp(a, b, t0));
        if (t1 > t0) out.push(lerp(a, b, t1));
      }
      run += L;
      if (run > d1) break;
    }
    return out;
  }
  /** an arc; angles in degrees, 0 is east and 90 is south (so increasing angles turn clockwise on a north-up map) */
  function arc(cx, cz, r, a0, a1, step = 1.5) {
    const n = Math.max(2, Math.ceil((Math.abs(a1 - a0) * Math.PI * r) / 180 / step)), out = [];
    for (let i = 0; i <= n; i++) { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; out.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); }
    return out;
  }
  /** the pieces of a line that fall inside a rectangle */
  function clip(pts, B) {
    const out = [];
    let cur = null;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1];
      let t0 = 0, t1 = 1, ok = true;
      for (const [p, q] of [[-dx, a[0] - B.x0], [dx, B.x1 - a[0]], [-dz, a[1] - B.z0], [dz, B.z1 - a[1]]]) {
        if (p === 0) { if (q < 0) ok = false; } else { const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); }
      }
      if (!ok || t0 > t1) { cur = null; continue; }
      const p0 = lerp(a, b, t0), p1 = lerp(a, b, t1);
      if (!cur || t0 > 0) { cur = [p0]; out.push(cur); }
      cur.push(p1);
      if (t1 < 1) cur = null;
    }
    return out.filter((l) => l.length > 1 && U.length(l) > 0.2);
  }
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  /* ---------------------------------------------------------------- the plan */
  const TYPE_NAME = { b789: '787-9', b772: '777-200', b763f: '767F', crj9: 'CRJ900', b39m: '737-9', c208: 'C208', bizjet: '', a35k: 'A350', b738: '737-800', a321: 'A321', b38m: '737-8', e175: 'E175', b737: '737-700', a319: 'A319', crj7: 'CRJ700', a223: 'A220', b739: '737-900', a320: 'A320' };

  function plan(env) {
    const D = env.data, park = env.park || [], gates = env.gates || [], B = D.bounds, TW = D.taxiways;
    const P = { strips: [], fills: [], decals: [], lights: [], signs: [], boxes: [] };

    /* drawing vocabulary. z orders paint within the one line mesh: 0 black borders, 1 color, 2 paint on paint. */
    const line = (pts, w, color, o = {}) => {
      if (!pts || pts.length < 2) return;
      P.strips.push({ pts, w, color, wear: o.wear ?? 0.3, dash: o.dash || null, phase: o.phase || 0, z: o.z ?? 1, closed: !!o.closed });
    };
    const bordered = (pts, w, color, o = {}) => {
      line(pts, w + 2 * (o.b ?? 0.15), o.under || 'black', { wear: Math.min(0.85, (o.wear ?? 0.3) * 0.6), z: 0, closed: o.closed });
      line(pts, w, color, o);
    };
    const inBounds = (pts) => clip(pts, B);
    const fill = (pts, color, o = {}) => P.fills.push({ pts, color, wear: o.wear ?? 0.3, z: o.z ?? 0 });
    /** something painted flat with lettering. up is the way the reader travels, w is across, h along. */
    const decal = (art, x, z, w, h, up) => {
      const u = unit(up), r = [-u[1], u[0]];
      P.decals.push({ art, key: art.t || art.kind, x, z, w, h, up: u, rot: -Math.atan2(r[1], r[0]) });
    };
    const inB = (p) => p[0] > B.x0 && p[0] < B.x1 && p[1] > B.z0 && p[1] < B.z1;
    const light = (p, kind, any) => { if (any ? !inB(p) : inB(p)) P.lights.push({ x: p[0], z: p[1], kind, color: kind === 'edge' ? 'blue' : 'green' }); };

    /* ---- standard markings built from the vocabulary ---- */
    const centerline = (pts, o = {}) => { for (const l of inBounds(pts)) bordered(l, o.w ?? 0.3, 'yellow', { wear: o.wear ?? 0.22 }); };
    const taxilane = (pts, o = {}) => { for (const l of inBounds(pts)) bordered(l, 0.15, 'yellow', { wear: o.wear ?? 0.34, b: 0.12 }); };
    /* two 6 in lines 6 in apart, on black */
    const edge = (pts, o = {}) => {
      for (const l of inBounds(pts)) {
        line(l, 0.75, 'black', { wear: 0.2, z: 0, closed: o.closed });
        line(U.offset(l, 0.15, o.closed), 0.15, 'yellow', { wear: o.wear ?? 0.3, closed: o.closed });
        line(U.offset(l, -0.15, o.closed), 0.15, 'yellow', { wear: o.wear ?? 0.3, closed: o.closed });
      }
    };
    /* pattern A, from a to b; the solid lines are on the side aircraft hold (solidLeft: left of a to b) */
    const runwayHold = (a, b, solidLeft) => {
      const pts = [a, b], s = solidLeft ? 1 : -1;
      line(pts, 2.4, 'black', { wear: 0.12, z: 0 });
      line(U.offset(pts, s * 0.9), 0.3, 'yellow', { wear: 0.15 });
      line(U.offset(pts, s * 0.3), 0.3, 'yellow', { wear: 0.15 });
      line(U.offset(pts, -s * 0.3), 0.3, 'yellow', { wear: 0.15, dash: [0.9, 0.9], phase: 0.45 });
      line(U.offset(pts, -s * 0.9), 0.3, 'yellow', { wear: 0.15, dash: [0.9, 0.9], phase: 0.45 });
    };
    const intermediateHold = (a, b) => { line([a, b], 0.6, 'black', { wear: 0.2, z: 0 }); line([a, b], 0.3, 'yellow', { wear: 0.25, dash: [0.9, 0.9] }); };
    /* the last 150 ft of a centerline before a holding position: dashes either side. pts must END at the hold. */
    const enhanced = (pts, o = {}) => {
      const L = U.length(pts), seg = cut(pts, Math.max(0, L - 45.7), L - 1.4).reverse(), off = (o.w ?? 0.3) / 2 + 0.15 + 0.075;
      if (seg.length < 2) return;
      line(seg, 2 * off + 0.45, 'black', { wear: 0.18, z: 0 });
      line(U.offset(seg, off), 0.15, 'yellow', { wear: o.wear ?? 0.25, dash: [2.74, 0.91] });
      line(U.offset(seg, -off), 0.15, 'yellow', { wear: o.wear ?? 0.25, dash: [2.74, 0.91] });
    };
    /* a vehicle road edge of staggered white blocks on a black band */
    const zipper = (pts) => {
      line(pts, 0.8, 'black', { wear: 0.25, z: 0 });
      line(U.offset(pts, 0.17), 0.3, 'white', { wear: 0.3, dash: [1.22, 1.22] });
      line(U.offset(pts, -0.17), 0.3, 'white', { wear: 0.3, dash: [1.22, 1.22], phase: 1.22 });
    };
    const roadLine = (pts, o = {}) => bordered(pts, 0.15, 'white', { wear: o.wear ?? 0.58, b: 0.08, dash: o.dash });
    /* a two-lane vehicle road: edges, lane dashes */
    const road = (center, width, o = {}) => {
      if (o.left !== false) { line(U.offset(center, width / 2), 0.31, 'black', { wear: 0.4, z: 0 }); line(U.offset(center, width / 2), 0.15, 'white', { wear: o.wear ?? 0.58 }); }
      if (o.right !== false) { line(U.offset(center, -width / 2), 0.31, 'black', { wear: 0.4, z: 0 }); line(U.offset(center, -width / 2), 0.15, 'white', { wear: o.wear ?? 0.58 }); }
      if (o.dashes !== false) line(U.offset(center, o.lane || 0), 0.15, 'white', { wear: (o.wear ?? 0.58) + 0.08, dash: [4.57, 7.62] });
    };
    /* diagonal hatching clipped to a polygon, with its outline */
    const hatch = (poly, color, o = {}) => {
      const ang = ((o.angle ?? 45) * Math.PI) / 180, d = [Math.cos(ang), Math.sin(ang)], n = [-d[1], d[0]], gap = o.gap ?? 1.8;
      const proj = poly.map((p) => p[0] * n[0] + p[1] * n[1]), lo = Math.min(...proj), hi = Math.max(...proj);
      for (let c = lo + gap / 2; c < hi; c += gap) {
        const hits = [];
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i], b = poly[(i + 1) % poly.length], pa = a[0] * n[0] + a[1] * n[1] - c, pb = b[0] * n[0] + b[1] * n[1] - c;
          if ((pa < 0) !== (pb < 0)) { const q = lerp(a, b, pa / (pa - pb)); hits.push([q[0] * d[0] + q[1] * d[1], q]); }
        }
        hits.sort((p, q) => p[0] - q[0]);
        for (let i = 0; i + 1 < hits.length; i += 2) if (hits[i + 1][0] - hits[i][0] > 0.4) line([hits[i][1], hits[i + 1][1]], o.w ?? 0.12, color, { wear: o.wear ?? 0.5 });
      }
      if (o.outline !== false) line(poly, o.ow ?? 0.15, color, { wear: o.wear ?? 0.5, closed: true });
    };
    /* lights along a line: `straight` apart where it runs straight, `curved` apart where it bends */
    const lightsAlong = (pts, kind, o = {}) => {
      const rs = U.resample(pts, 1), n = rs.length, off = o.offset || 0;
      const dirAt = (i) => unit(sub(rs[Math.min(n - 1, i + 1)], rs[Math.max(0, i - 1)]));
      let since = o.start ?? 1e9, count = 0;
      for (let i = 0; i < n; i++) {
        const a = dirAt(Math.max(0, i - 5)), b = dirAt(Math.min(n - 1, i + 5)), bend = Math.abs(a[0] * b[1] - a[1] * b[0]);
        const gap = bend > 0.06 ? o.curved : bend > 0.02 ? (o.curved + o.straight) / 2 : o.straight;
        if (since >= gap || i === n - 1 && since > gap * 0.6 && o.end !== false) {
          const d = dirAt(i), q = add(rs[i], leftOf(d), off);
          light(q, typeof kind === 'function' ? kind(rs[i], count) : kind, o.any);
          since = 0; count++;
        }
        since += 1;
      }
    };

    /* ================================================================ AIRFIELD: taxiways A, B, E and F */
    /* Centerlines from OpenStreetMap, rounded. Index into data.taxiways:
       0 north connector (B) to the runway, 3 E, 5/9 F, 6 A, 7/8 B, 10 the loop round the circular island,
       11 to 14 the turns between A and the two connectors, 23 the lead-on to the threshold. */
    const tw = (i) => TW[i].p.map((p) => p.slice());
    const northConn = tw(0).reverse();                                        // west to east, ends on the runway
    const holdN = [356.3, -190.2], holdS = [357.4, -108.7], holdE = [527.7, -192.9];
    {
      const iHold = northConn.findIndex((p) => Math.abs(p[0] - 356.1) < 0.5);
      /* west of the hold the photograph shows this line dark and faded: old paint under tire wear */
      centerline(smooth(northConn.slice(0, iHold + 1), 6), { wear: 0.72 });
      centerline(smooth(northConn.slice(iHold), 6), { wear: 0.4 });
      centerline(tw(23), { wear: 0.5 });
    }
    for (const i of [5, 7, 8, 10, 11, 12, 13, 14]) centerline(smooth(tw(i), 7));
    centerline(smooth(tw(6), 7));
    const F = smooth(tw(9), 7);
    centerline(cut(F, 0, 300));
    const E = U.resample(smooth(tw(3), 9), 2);
    centerline(E);
    /* enhanced centerlines: every line that converges on a runway holding position */
    const upTo = (pts, target) => { const rs = U.resample(pts, 0.5); let best = 0; rs.forEach((p, i) => { if (U.dist(p, target) < U.dist(rs[best], target)) best = i; }); return rs.slice(0, best + 1); };
    enhanced(upTo(smooth(northConn, 6), holdN), { wear: 0.6 });
    enhanced(upTo(smooth(tw(11), 7), holdN));
    enhanced(upTo(F, holdS));
    enhanced(upTo(smooth(tw(12), 7), holdS));
    enhanced(upTo(smooth(tw(14), 7), holdS));
    enhanced(upTo(E.slice().reverse(), holdE));

    /* runway holding positions (pattern A). Aircraft hold west of the two western ones, east of the one on E. */
    runwayHold([356.3, -201.0], [356.3, -170.2], false);
    runwayHold([357.4, -130.5], [357.4, -88.2], false);
    runwayHold([527.7, -205.5], [527.7, -183.3], true);
    /* intermediate holding position on A, south of the junction, and the one on C2 */
    intermediateHold([303.6, -60.3], [343.6, -60.3]);
    intermediateHold([-179.6, 179.2], [-179.6, 193.4]);

    /* painted holding position signs: white 18L on red, either side of each centerline, read on the way in */
    const sign18 = { kind: 'sign', bg: 'red', fg: 'white', border: 'white', items: ['18L'], t: '18L' };
    for (const [x, z] of [[351.5, -193.7], [351.7, -185.9], [352.9, -113.8], [353.5, -104.4]]) decal(sign18, x, z, 4.4, 4.5, [1, 0]);
    for (const [x, z] of [[532.5, -196.6], [531.9, -189.2]]) decal(sign18, x, z, 4.4, 4.5, [-1, 0]);
    /* painted direction and location signs */
    const dirSign = (items) => ({ kind: 'sign', bg: 'yellow', fg: 'black', border: 'black', items, t: items.join('') });
    const locSign = (t) => ({ kind: 'sign', bg: 'black', fg: 'yellow', border: 'yellow', items: [t], t });
    decal(dirSign(['<', 'A']), 324.0, -186.6, 4.8, 4.4, [-1, 0]);
    decal(dirSign(['<', 'A', '>']), 325.65, -103.9, 6.8, 4.7, [-1, 0]);
    decal(dirSign(['F', '>']), 245.75, -56.0, 4.5, 5.0, [0, -1]);

    /* taxiway edges: two yellow lines on black along the edge of the full-strength pavement. Each runs with
       the unpaved side on its LEFT, so edge lights can be set out from it. Measured from the photograph. */
    const EDGE = {
      outer: smooth([[231.3, 250], [232.4, 240], [234.4, 220], [235.4, 200], [235.7, 185], [235.6, 140], [234.4, 75], [231.1, -60], [229.3, -110], [229.2, -140], [229.6, -150], [231.5, -162], [236, -173], [243, -183], [252, -191], [263, -196.5], [275, -199.6], [290, -200.9], [300, -201.3], [356, -201.5], [418, -201.5]], 10),
      islandBA: smooth([[312, 250], [312.5, 240], [314.5, 220], [316.5, 200], [317, 185], [316.5, 140], [314.5, 25], [313.5, 10], [311.5, -3], [309, -20], [306, -40], [303.5, -60], [302, -70], [300.5, -80], [297, -87], [291, -92.5], [283, -95], [275, -94.5], [268, -91], [264, -85], [262.5, -75], [260.5, -60], [258.5, -45], [256.8, -30], [255.5, -10], [254.8, 10], [255, 25], [255.8, 75], [256.5, 140], [257, 180], [258, 190], [260.2, 200], [263.2, 220], [266.2, 240], [267.6, 250]], 10),
      islandAR: smooth([[420.6, -58], [419, -66], [414, -76], [405, -84], [390, -88], [370, -88.6], [358, -87.8], [353, -85.5], [348, -80], [345, -72], [344, -62], [341.5, -40], [339, -20], [337, -3], [336, 10], [335.5, 25], [339.3, 165], [339.8, 185], [341, 200], [343.5, 220], [346, 240], [347, 250]], 10),
      eNorth: [[466, -205.6], [527.7, -205.6]].concat(U.offset(E, 11.4).filter((p) => p[0] > 529)),
      eSouth: U.offset(E, -11.4).filter((p) => p[0] > 529).reverse().concat(smooth([[527.7, -183.2], [497, -182.9], [488, -180.5], [480, -175.5], [473.5, -168], [469.5, -159], [468, -150]], 8)),
    };
    for (const k in EDGE) edge(EDGE[k]);
    /* shoulder stripes on A: 3 ft wide, every 100 ft, from the edge marking out across the shoulder */
    {
      const westEdge = U.resample(EDGE.islandBA.filter((p) => p[0] > 295 && p[1] > -66), 0.5), eastEdge = U.resample(EDGE.islandAR.filter((p) => p[0] < 350 && p[1] > -68), 0.5);
      const stripe = (rs, z, side) => {
        let i = 0; rs.forEach((p, k) => { if (Math.abs(p[1] - z) < Math.abs(rs[i][1] - z)) i = k; });
        const d = unit(sub(rs[Math.min(rs.length - 1, i + 2)], rs[Math.max(0, i - 2)])), n = leftOf(d);
        line([add(rs[i], n, side * 0.5), add(rs[i], n, side * 8.2)], 0.91, 'yellow', { wear: 0.12 });
      };
      for (let z = -63.3; z < 250; z += 30.36) { stripe(westEdge, z, 1); stripe(eastEdge, z - 0.4, 1); }
    }
    /* a closed-surface X where a disused stub meets B's west shoulder */
    line([[230.2, 92.4], [234.4, 96.6]], 0.9, 'yellow', { wear: 0.15 });
    line([[234.4, 92.4], [230.2, 96.6]], 0.9, 'yellow', { wear: 0.15 });

    /* green no-taxi islands (AC 150/5340-1M 1.5): green paint on pavement inside a continuous taxiway edge
       marking. The round one, the long one between the two connectors, and the wedge in the northwest corner. */
    const circle = { c: [281.0, -148.3], r: 18.6, rz: 19.15 };   // 37 m across, a little longer north to south
    const oval = { a: [362.2, -149.9], b: [391.1, -149.9], r: 19.2 };
    const ovalLine = (r) => arc(oval.b[0], oval.b[1], r, 90, -90).concat(arc(oval.a[0], oval.a[1], r, 270, 90));   // counterclockwise on the map: inside on the left
    const round = (grow, a0, a1) => arc(0, 0, 1, a0, a1, 0.065).map((p) => [circle.c[0] + p[0] * (circle.r + grow), circle.c[1] + p[1] * (circle.rz + grow)]);
    fill(round(-0.2, 0, 360).slice(0, -1), 'green', { wear: 0.18 });
    fill(ovalLine(oval.r - 0.2), 'green', { wear: 0.18 });
    fill([[224.8, -203.7], [277, -203.5], [270, -201.5], [262, -199], [252, -194], [243, -187], [236, -178], [231, -168], [228.5, -158], [226.5, -150], [224.8, -150]], 'green', { wear: 0.22 });
    edge(round(0, 360, 0).slice(0, -1), { closed: true });
    edge(ovalLine(oval.r), { closed: true });

    /* taxiway lights. Blue elevated edge lights 10 ft outside the edge marking (visible as dots on the north
       shoulder in the photograph), green inset centerline lights 50 ft apart (dots on B's centerline in the
       photograph), alternating green and yellow between a runway holding position and the runway. */
    for (const k in EDGE) lightsAlong(EDGE[k], 'edge', { offset: 3.1, straight: 30, curved: 10 });
    lightsAlong(round(0, 360, 0), 'edge', { offset: 1.3, straight: 12, curved: 12, end: false });
    lightsAlong(ovalLine(oval.r), 'edge', { offset: 1.3, straight: 14, curved: 12, end: false });
    const leadOff = (p, i) => ((p[0] > 357.5 && p[0] < 527) ? (i % 2 ? 'cl-yellow' : 'cl-green') : 'cl-green');
    for (const i of [6, 7, 8, 10, 11, 12, 13, 14, 5]) for (const l of inBounds(smooth(tw(i), 7))) lightsAlong(l, 'cl-green', { offset: -0.45, straight: 15.24, curved: 7.62, start: 7 });
    lightsAlong(smooth(northConn, 6), leadOff, { offset: -0.45, straight: 15.24, curved: 7.62, start: 7 });
    lightsAlong(cut(F, 0, 300), leadOff, { offset: -0.45, straight: 15.24, curved: 7.62, start: 7 });
    for (const l of inBounds(E)) lightsAlong(l, leadOff, { offset: -0.45, straight: 15.24, curved: 7.62, start: 7 });

    /* taxiway guidance signs. Position, heading and length of each panel are from the photograph (the small
       rectangles and their shadows); the legends are what such a sign would say here, not read off the photo. */
    const sign = (x, z, face, panels, len) => P.signs.push({ x, z, face: unit(face), panels, w: len, rot: -Math.atan2(-unit(face)[0], unit(face)[1]) });
    sign(356.2, -154.3, [-1, 0], [['loc', 'B'], ['man', '18L']], 4.0);                      // holding position, north connector
    sign(356.5, -145.3, [-1, 0], [['man', '18L'], ['loc', 'F']], 4.3);                      // holding position, F
    sign(530.0, -166.0, [1, 0], [['loc', 'E'], ['man', '18L'], ['man', '36R-18L']], 5.5);   // holding position, E
    sign(273.5, -147.6, [0, 1], [['loc', 'B'], ['dir', 'F', '>']], 2.1);
    sign(287.6, -147.9, [0, 1], [['dir', '<', 'B'], ['loc', 'F'], ['dir', 'A', '>']], 3.2);
    sign(281.2, -156.0, [1, 0], [['dir', '<', 'A'], ['loc', 'B']], 3.0);
    sign(281.7, -141.8, [1, 0], [['dir', '<', 'B'], ['loc', 'F'], ['dir', 'B', '>']], 4.2);
    sign(290.1, -59.0, [0, 1], [['dir', '<', 'F'], ['loc', 'A'], ['dir', 'F', '>']], 3.6);
    sign(284.0, -70.4, [1, 0], [['loc', 'F'], ['dir', 'B', '>']], 3.4);
    sign(358.5, -70.0, [-1, 0], [['loc', 'A'], ['dir', 'F', '^'], ['dir', 'B', '<^']], 4.2);
    P.boxes.push({ x: 398, z: -150.7, w: 1.2, d: 1.2, h: 1.1 });                           // a lighting vault cabinet on the long island

    /* ================================================================ APRON: taxilanes */
    /* 22 the north taxilane, 18/19/21 R1/R2/R3 round the end of the terminal, 20 and 1 C1, 2 G1, 17 C2,
       4/15/16 the turns between them. The paint sits about 0.8 m west of the map's R lines. */
    const shift = (pts, dx, dz = 0) => pts.map((p) => [p[0] + dx, p[1] + dz]);
    taxilane(smooth(tw(22), 6));
    const R = { R1: shift(smooth(tw(18), 6), -0.6), R2: shift(smooth(tw(19), 6), -0.9), R3: shift(smooth(tw(21), 6), -0.8) };
    for (const k in R) taxilane(R[k]);
    for (const i of [20, 1, 2, 4, 15, 16, 17]) taxilane(smooth(tw(i), 6));
    /* painted taxilane names and wingspan limits where the three lanes leave C1 and the north taxilane.
       Each sits to the left of its line for the pilot entering the lane. */
    const lab = (t) => ({ kind: 'sign', bg: 'black', fg: 'yellow', border: 'yellow', items: [t], t });
    const span = { kind: 'lines', bg: 'black', fg: 'yellow', border: 'yellow', lines: ['MAX SPAN', '118 FT'], t: 'MAXSPAN' };
    decal(lab('R3'), 105.5, 82.0, 3.7, 4.9, [0, -1]); decal(lab('R2'), 122.9, 76.3, 3.7, 4.9, [0, -1]); decal(lab('R1'), 148.5, 82.0, 3.7, 4.9, [0, -1]);
    decal(span, 108.2, 72.6, 6.3, 5.2, [0, -1]); decal(span, 150.6, 71.9, 6.3, 5.2, [0, -1]);
    decal(lab('R3'), 106.8, -107.3, 3.7, 4.9, [0, 1]); decal(lab('R2'), 124.2, -107.3, 3.7, 4.9, [0, 1]); decal(lab('R1'), 149.3, -107.3, 3.7, 4.9, [0, 1]);
    decal(span, 104.2, -99.4, 6.3, 5.2, [0, 1]); decal(span, 147.0, -99.8, 6.3, 5.2, [0, 1]);
    /* C1, G1 and C2 painted signs on the south apron */
    decal(locSign('C1'), -187.65, 122.25, 2.9, 4.7, [1, 0]); decal(dirSign(['G1', '>']), -187.65, 126.65, 5.3, 4.7, [1, 0]);
    decal(dirSign(['<', 'G1', '>']), -190.65, 183.25, 6.9, 4.7, [1, 0]); decal(locSign('C2'), -190.65, 190.75, 3.5, 4.7, [1, 0]);
    decal(locSign('C1'), -88.5, 114.85, 2.7, 4.6, [-1, 0]); decal(dirSign(['<', 'G1']), -88.5, 121.3, 5.0, 4.6, [-1, 0]);
    /* apron entrance points: 9 ft yellow circles on the taxilane lines. The numbers are not legible in the
       photograph; these are placeholders in running order. */
    [[33.3, -166.2], [104.3, -88.5], [106.6, 2.2], [123.6, 2.2], [45.0, 113.6], [-63.8, 116.9], [-204.3, 120.5]].forEach(([x, z], i) => decal({ kind: 'spot', t: String(i + 1) }, x, z, 2.9, 2.9, [0, -1]));

    /* ================================================================ APRON: stands */
    const T = D.terminal[0];
    const nearLane = (p) => Math.min(...[22, 18, 19, 21, 20, 1, 2, 17].map((i) => { let m = 1e9; const q = TW[i].p; for (let k = 1; k < q.length; k++) m = Math.min(m, U.segDist(p, q[k - 1], q[k])); return m; }));
    const byStand = {};
    // Snapshot flights may occupy stands left empty in Explore.
    const eastLabels = {};
    const used = {};
    for (const [ref,index] of Object.entries(AUS.gateStands)) {
      eastLabels[index] = ref;
      byStand[index] = park.find(p=>p.gate===ref);
      used[ref] = 1;
    }
    const REMOTE = { 21: [[130.0, 112.0], [131.4, 199.0]], 22: [[42.7, 114.6], [44.1, 200.5]], 23: [[-1.2, 116.2], [1.0, 203.5]], 24: [[-44.6, 117.0], [-42.5, 204.5]], 25: [[85.9, 114.0], [88.0, 198.5]] };
    const numberBox = (t) => ({ kind: 'num', t });
    D.stands.forEach((st, si) => {
      let pts = (REMOTE[si] || st.p).map((p) => p.slice());
      if (nearLane(pts[0]) > nearLane(pts[pts.length - 1])) pts.reverse();          // now from the taxilane to the nose
      if (pts.every((p) => p[0] < B.x0)) return;
      const pk = byStand[si], remote = !!REMOTE[si];
      let stop, dir, label, typeName = '737';
      if (pk) {
        /* the aircraft stands on the straight chord of its stand line: lead the paint to its nose wheel */
        const nose = (pk.spec.gear || []).find((g) => !g.z) || { s: 4.5 };
        dir = pk.dir; stop = add(pk.nose, dir, -nose.s);
        const start = pts[0], along = (stop[0] - start[0]) * dir[0] + (stop[1] - start[1]) * dir[1];
        pts = pts.length > 2 ? U.fillet([add(start, [1, 0], 10), start, add(start, dir, along + 1.2)], 16, 1.5) : [start, add(start, dir, along + 1.2)];
        label = pk.gate; typeName = TYPE_NAME[pk.type] || pk.type.toUpperCase();
      } else {
        const a = pts[pts.length - 2], b = pts[pts.length - 1];
        dir = unit(sub(b, a)); stop = add(b, dir, remote ? -0.2 : -2.5);
        if (remote) label = 'R' + ({ 24: 1, 23: 2, 22: 3, 25: 4, 21: 5 })[si];
        else if (eastLabels[si]) label = eastLabels[si];
        else {
          const g = D.gates.slice().sort((p, q) => U.dist(p.p, b) - U.dist(q.p, b))[0];
          let suffix = '';
          if (used[g.ref]) suffix = String.fromCharCode(64 + used[g.ref]);
          used[g.ref] = (used[g.ref] || 0) + 1;
          label = g.ref + suffix;
        }
      }
      for (const l of inBounds(pts)) bordered(l, 0.15, 'yellow', { wear: pk ? 0.3 : 0.45, b: 0.13 });
      const L = U.length(pts), n = leftOf(dir);
      /* stand number where the line leaves the taxilane */
      const at = U.at(pts, Math.min(L * 0.5, remote ? 25.5 : ({ 5: 12.5, 20: 11, 17: 9 })[si] || 6.2));   // measured: further in on three of the east stands
      if (at.p[0] > B.x0) decal(numberBox(label), at.p[0], at.p[1], 2.6, 2.6, at.dir);
      /* stop bar at the nose wheel, the type lettered beside it on the captain's side */
      if (stop[0] > B.x0) {
        bordered([add(stop, n, 1.5), add(stop, n, -1.5)], 0.3, 'yellow', { wear: 0.3, b: 0.1 });
        const lp = add(stop, n, 3.4);
        decal({ kind: 'type', t: typeName }, lp[0], lp[1], 3.0, 0.9, dir);
        if (!remote) {
          /* a second bar for the longer type that shares the stand */
          const alt = pk ? (/^7/.test(typeName) ? 'A321' : /^A3/.test(typeName) ? '737-900' : 'A319') : 'A320';
          const s2 = add(stop, dir, -3.2), l2 = add(s2, n, 3.4);
          if (!U.inside(s2, T)) { bordered([add(s2, n, 1.1), add(s2, n, -1.1)], 0.3, 'yellow', { wear: 0.5, b: 0.1 }); decal({ kind: 'type', t: alt }, l2[0], l2[1], 3.0, 0.9, dir); }
        }
      }
      if (remote) remoteStand(pts[pts.length - 1][0]);
      else if (pk) restraint(pk, stop);
    });

    /* equipment restraint line: red with white edges, round the nose and out along both wingtips. In the
       photograph these read as thin dark red lines; shape per aircraft footprint plus clearance. */
    function restraint(pk, stop) {
      const d = pk.dir, n = leftOf(d), hs = pk.span / 2 + 3.2, P2 = (s, t) => add(add(pk.nose, d, -s), n, t);
      const keep = (pts) => { const out = []; let cur = []; for (const p of U.resample(pts, 1)) { if (U.inside(p, T) || p[0] < B.x0) { if (cur.length > 1) out.push(cur); cur = []; } else cur.push(p); } if (cur.length > 1) out.push(cur); return out; };
      const wing = pk.length * 0.42, tail = Math.min(pk.length * 0.9, wing + 16);
      for (const side of [1, -1]) {
        for (const l of keep(U.fillet([P2(-4.5, 0), P2(-4.5, side * 4.2), P2(wing - hs * 0.55, side * hs), P2(tail, side * hs)], 2.5, 1))) {
          line(l, 0.4, 'white', { wear: 0.4, z: 0 });
          line(l, 0.18, 'red', { wear: 0.28 });
        }
      }
      void stop;
    }
    /* no-parking hatching under each jet bridge: the strip the bridge sweeps, from the rotunda to the cab */
    for (const g of gates) {
      if (!g.bridge) continue;
      const path = g.bridge.path || [g.bridge.gateEnd, g.bridge.doorEnd];          // from the gate to the door
      const L = U.length(path), a = U.at(path, Math.min(L * 0.3, 4)), b = U.at(path, L);
      const d = unit(sub(b.p, a.p)), n = leftOf(d), far = add(b.p, d, 1.5);
      const poly = [add(a.p, n, 2.6), add(far, n, 5.2), add(far, n, -5.2), add(a.p, n, -2.6)];
      if (poly.some((p) => p[0] < B.x0)) continue;
      hatch(poly, 'maroon', { gap: 1.9, w: 0.15, ow: 0.2, wear: 0.3, angle: (Math.atan2(d[1], d[0]) * 180) / Math.PI + 50 });
    }
    /* remote stands south of C1: white wingtip clearance lines, equipment boxes and a hatched walkway, the
       same layout at each stand (measured at the stand on 44 m east, repeated). c is the lead-in line's x. */
    function remoteStand(c) {
      const w = { wear: 0.42 };
      for (const s of [-1, 1]) line(tidy(U.fillet([[c + s * 19.4, 158], [c + s * 19.4, 188], [c + s * 9.0, 196.6], [c + s * 9.0, 202]], 0.6, 0.5)), 0.2, 'white', w);
      line([[c + 11.5, 197.8], [c + 25.1, 197.8], [c + 25.1, 202.6], [c + 11.5, 202.6]], 0.18, 'white', { wear: 0.42, closed: true });
      line([[c - 13.8, 210.7], [c - 5.8, 210.7], [c - 5.8, 218.2], [c - 13.8, 218.2]], 0.18, 'white', { wear: 0.42, closed: true });
      hatch([[c - 5.3, 217.8], [c + 22.6, 217.8], [c + 22.6, 221.0], [c - 5.3, 221.0]], 'white', { gap: 1.0, w: 0.15, wear: 0.4, angle: -45 });
      hatch([[c + 10.8, 202.0], [c + 14.1, 202.0], [c + 14.1, 217.8], [c + 10.8, 217.8]], 'white', { gap: 1.0, w: 0.15, wear: 0.4, angle: -45 });
    }
    line([[-52, 221.6], [152, 221.6]], 0.18, 'white', { wear: 0.45 });
    hatch([[-95.2, 219.6], [-80.0, 219.6], [-80.0, 248.0], [-95.2, 248.0]], 'white', { gap: 1.25, w: 0.15, wear: 0.35, angle: 35 });
    /* two more positions north of C2, entered from it (labels assumed) */
    [[-242.5, 'R6'], [-199.8, 'R7']].forEach(([x, t]) => { bordered([[x, 187.6], [x, 170.4]], 0.15, 'yellow', { wear: 0.5, b: 0.13 }); decal(numberBox(t), x, 168.6, 2.4, 2.4, [0, -1]); });
    /* the six short positions east of R2, each a lettered box and a line across R1 (labels assumed) */
    [[-125.0, 132.3, 152.0], [-82.7, 132.8, 153.5], [-40.3, 133.2, 155.0], [2.4, 135.1, 156.5], [45.2, 136.2, 157.5], [88.3, 137.3, 158.5]].forEach(([z, x0, x1], i) => {
      bordered([[x0 + 1.4, z], [x1, z]], 0.15, 'yellow', { wear: 0.5, b: 0.13 });
      decal(numberBox('E' + (i + 1)), x0, z, 2.4, 2.4, [1, 0]);
    });
    bordered([[127.4, -159.3], [146.0, -167.2]], 0.15, 'yellow', { wear: 0.5, b: 0.13 });
    decal(numberBox('E0'), 126.2, -158.8, 2.4, 2.4, unit([18.6, -7.9]));

    /* ================================================================ APRON: vehicle roads */
    /* the road north of the gates, the road south of them, and the north-south link round the east end */
    road([[-118, -135.4], [54, -135.6]], 7.6);
    road(tidy(U.fillet([[54, -135.6], [74.3, -135.6], [74.9, -100], [77.0, 52]], 7, 1)), 8.8);
    const southRoad = (x) => 71.0 - x * 0.0235;
    road([[60, southRoad(60)], [-50, southRoad(-50)], [-298, southRoad(-298)]], 9.4, { lane: -1.4 });
    /* stop bars and STOP where the roads meet the taxilane crossing */
    line([[60.5, 68.4], [60.5, 72.8]], 0.6, 'white', { wear: 0.4 });
    decal({ kind: 'word', t: 'STOP' }, 57.2, 71.6, 2.6, 3.6, [1, 0]);
    line([[73.4, 54.6], [77.4, 54.6]], 0.6, 'white', { wear: 0.4 });
    decal({ kind: 'word', t: 'STOP' }, 75.4, 50.6, 2.6, 3.6, [0, 1]);
    /* the zipper crossing: the road runs southeast across R3, R2, R1 and C1 between two zipper edges */
    const zipNE = U.fillet([[83.3, 52.3], [84.3, 58.5], [89.4, 69.4], [98.4, 81.3], [109.8, 95.0], [159.9, 145.1], [164.2, 149.5], [165.6, 158]], 6, 1.2);
    const zipSW = U.fillet([[66.6, 72.2], [75.6, 74.4], [84.5, 80.3], [93.4, 88.3], [99.9, 95.0], [153.4, 152.0]], 6, 1.2);
    zipper(zipNE); zipper(zipSW);
    {
      const mid = U.resample(zipSW, 2).map((p, i, all) => p).slice(8);
      line(U.offset(mid, 4.6), 0.3, 'white', { wear: 0.6, dash: [4.57, 7.62] });
    }
    /* the single zipper line that closes the remote stands off from C1 */
    zipper(U.fillet([[-91.4, 219.5], [-90.9, 199.5], [-88.2, 189.6], [-83.3, 179.7], [-76.3, 171.8], [-64.4, 164.9], [-50.6, 161.7], [-20, 159.2], [20, 157.2], [150.5, 153.4]], 5, 1.2));
    /* white road edge curving off the end of the crossing, down the east side of the remote stands */
    roadLine(U.fillet([[153.4, 152.0], [157.5, 163], [160.8, 185], [161.8, 203], [150, 219], [146, 232]], 8, 1.5), { wear: 0.6 });

    /* ================================================================ the east service road */
    /* An asphalt road down the east edge of the apron, about 10 m wide. West edge measured every 50 m. */
    const sx = (z) => 160.0 + (z + 170) * 0.0205;
    const svc = (dx, z0, z1) => [[sx(z0) + dx, z0], [sx(z1) + dx, z1]];
    line(svc(0.1, -176, 205), 0.15, 'white', { wear: 0.45 });
    line(svc(10.0, -150, 205), 0.15, 'white', { wear: 0.5 });
    /* lane dashes: barely there in the photograph, so painted nearly worn away */
    line(svc(5.05, -170, 205), 0.15, 'white', { wear: 0.8, dash: [4.57, 7.62] });
    /* yellow speed-hump bars across it every 100 ft */
    for (let z = -162.4; z < 210; z += 30.5) bordered([[sx(z) + 0.1, z], [sx(z) + 7.7, z]], 0.8, 'yellow', { wear: 0.14, b: 0.07 });
    roadLine(U.fillet([[160.2, -178], [162, -171], [166.5, -162], [170.2, -152], [171.4, -145]], 6, 1.2), { wear: 0.5 });
    /* where the crossing joins it: stop bar and word */
    line([[sx(152) + 0.6, 152.2], [sx(152) + 4.8, 152.2]], 0.6, 'white', { wear: 0.35 });
    decal({ kind: 'word', t: 'STOP' }, 163.3, 157.2, 2.6, 3.6, [0, -1]);
    // Mark both sides of the service road across the five taxiways.
    // Retain the aircraft centreline, with vehicle stop bars set back.
    const service=env.field && AUS.roads.eastService(env.field.roads);
    if(service){
      const {pts,crossings}=service;
      const atZ=z=>{
        const i=pts.findIndex(p=>p[1]>=z);
        if(i<=0) return pts[0];
        const [x0,z0]=pts[i-1],[x1,z1]=pts[i];
        return [x0+(x1-x0)*(z-z0)/(z1-z0),z];
      };
      const segment=(a,b)=>[atZ(a),...pts.filter(p=>p[1]>a && p[1]<b),atZ(b)];
      let from=pts[0][1];
      for(const z of crossings){
        const a=z-19,b=z+19;
        road(segment(from,a),6.5,{wear:0.24});
        for(const side of [-1,1]){
          zipper(U.offset(segment(a,b),side*3.25));
          const p=atZ(z+side*22);
          line([[p[0]+side*0.1,p[1]],[p[0]+side*3.25,p[1]]],0.54,'white',{wear:0.2});
        }
        from=b;
      }
      road(segment(from,pts.at(-1)[1]),6.5,{wear:0.24});
    }

    if (env.field) planField(env.field);

    /* ================================================================ THE WHOLE FIELD (outside the slice) */
    function planField(F) {
      const stats = {};
      const KEY = (p, c = 25) => Math.floor(p[0] / c) + ',' + Math.floor(p[1] / c);
      /* pieces of a line that lie outside the slice rectangle */
      const outB = (pts, step = 2.5) => {
        const rs = U.resample(pts, step), out = [];
        let cur = [];
        for (let i = 0; i < rs.length; i++) {
          if (!inB(rs[i])) cur.push(rs[i]);
          else { if (cur.length > 1) out.push(cur); cur = []; }
        }
        if (cur.length > 1) out.push(cur);
        return out;
      };
      const RW = F.runways.map((r) => ({ ref: r.ref, p: r.p, w: r.width || 46 }));
      const runwayDist = (p) => { let m = 1e9; for (const r of RW) for (let i = 1; i < r.p.length; i++) m = Math.min(m, U.segDist(p, r.p[i - 1], r.p[i]) - r.w / 2); return m; };
      /* the taxiway network: centerline samples in a grid, for nearest-line and crossing tests */
      const lines = [];
      F.taxiways.forEach((t, i) => { lines.push({ i, ref: t.ref || '', kind: t.kind, w: t.width || 23, pts: smooth(t.p.map((p) => p.slice()), 8) }); });
      const grid = {};
      for (const L of lines) {
        L.rs = U.resample(L.pts, 3.5);
        L.rs.forEach((p, k) => { const a = L.rs[Math.max(0, k - 1)], b = L.rs[Math.min(L.rs.length - 1, k + 1)], s = { p, d: unit(sub(b, a)), L, k }; (grid[KEY(p)] = grid[KEY(p)] || []).push(s); });
      }
      const nearSamples = (p, r) => { const out = [], c = 25, n = Math.ceil(r / c); const gx = Math.floor(p[0] / c), gz = Math.floor(p[1] / c); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const g = grid[(gx + a) + ',' + (gz + b)]; if (g) for (const s of g) if (U.dist(s.p, p) <= r) out.push(s); } return out; };
      const nearest = (p, r, only) => { let best = null, bd = r; for (const s of nearSamples(p, r)) { if (only && !only(s)) continue; const d = U.dist(s.p, p); if (d < bd) { bd = d; best = s; } } return best && { s: best, d: bd }; };
      /* an apron polygon test, for edge lines that stop where the taxiway meets an apron */
      const aprons = F.aprons.map((a) => a.p);
      const onApron = (p) => aprons.some((a) => U.inside(p, a));

      /* ---- centerlines: every taxiway, black-bordered yellow; taxilanes thin ---- */
      for (const L of lines) {
        const runs = [];
        let cur = [];
        for (const p of L.rs) { if (inB(p) || runwayDist(p) < 0.5) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push(p); }
        if (cur.length > 1) runs.push(cur);
        L.runs = runs;
        for (const r of runs) {
          if (L.kind === 'taxilane') bordered(r, 0.15, 'yellow', { wear: 0.38, b: 0.12 });
          else bordered(r, 0.3, 'yellow', { wear: 0.20 + 0.08 * hash(L.i) });
        }
      }
      stats.taxiways = lines.length;

      /* ---- edges: two yellow lines on each side of a taxiway, stopped where another taxiway, a runway or an apron
         is entered. The unpaved side is on the LEFT of each run, so lights are set out from it. ---- */
      const edgeRaw = (l) => {
        line(l, 0.75, 'black', { wear: 0.2, z: 0 });
        line(U.offset(l, 0.15), 0.15, 'yellow', { wear: 0.3 });
        line(U.offset(l, -0.15), 0.15, 'yellow', { wear: 0.3 });
      };
      for (const L of lines) {
        if (L.kind !== 'taxiway') continue;
        for (const run of L.runs) {
          const hw = L.w / 2;
          for (const [side, sgn] of [['L', 1], ['R', -1]]) {
            let e = U.offset(run, sgn * hw);
            if (sgn < 0) e = e.slice().reverse();
            let cur = [];
            const flush = () => { if (cur.length > 3 && U.length(cur) > 8) { const rs = U.resample(cur, 4); edgeRaw(rs); lightsAlong(rs, 'edge', { offset: 3.1, straight: 30, curved: 12, any: true, end: false }); } cur = []; };
            for (const p of e) {
              let bad = runwayDist(p) < 1.5 || onApron(p) || inB(p);
              if (!bad) { const h = nearest(p, 16, (s) => s.L !== L && s.L.kind === 'taxiway'); if (h && h.d < h.s.L.w / 2 - 0.4) bad = true; }
              if (bad) flush(); else cur.push(p);
            }
            flush();
          }
        }
      }
      /* centerline lights: green inset lights on every taxiway centerline */
      for (const L of lines) if (L.kind === 'taxiway') for (const r of L.runs) lightsAlong(r, 'cl-green', { offset: -0.45, straight: 15.24, curved: 7.62, start: 7, any: true });

      /* ---- runway holding positions: pattern A across the taxiway, enhanced centerline, painted and standing signs ---- */
      const holds = [];
      for (const h of F.holds) { if (inB(h.p) || holds.some((q) => U.dist(q, h.p) < 6)) continue; holds.push(h.p); }
      const rwName = (r, end) => { const [a, b] = r.ref.split('/'); return end === 'n' ? a : b; };
      const rwNorthEnd = (r) => (r.p[0][1] < r.p[r.p.length - 1][1] ? r.p[0] : r.p[r.p.length - 1]);
      const rwSouthEnd = (r) => (r.p[0][1] < r.p[r.p.length - 1][1] ? r.p[r.p.length - 1] : r.p[0]);
      let nHold = 0;
      for (const hp of holds) {
        const near = nearest(hp, 40, (s) => s.L.kind === 'taxiway');
        if (!near) continue;
        const s = near.s, c = s.p, w = s.L.w;
        /* nearest runway point and which runway */
        let rr = null, rp = null, bd = 1e9;
        for (const r of RW) for (let i = 1; i < r.p.length; i++) { const t = (() => { const a = r.p[i - 1], b = r.p[i], dx = b[0] - a[0], dz = b[1] - a[1], q = Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dz) / (dx * dx + dz * dz))); return [a[0] + dx * q, a[1] + dz * q]; })(); const d = U.dist(t, c); if (d < bd) { bd = d; rr = r; rp = t; } }
        let d = s.d; const toward = unit(sub(rp, c));
        if (d[0] * toward[0] + d[1] * toward[1] < 0) d = [-d[0], -d[1]];            // d points toward the runway
        const n = leftOf(d), a = add(c, n, w / 2 - 0.5), b = add(c, n, -(w / 2 - 0.5));
        const away = [-toward[0], -toward[1]], solidLeft = n[0] * away[0] + n[1] * away[1] > 0;
        if (bd > 260) { intermediateHold(a, b); nHold++; continue; }
        runwayHold(a, b, !solidLeft ? false : true);
        nHold++;
        /* the runway end this hold serves: single designator near an end, both otherwise */
        const nE = rwNorthEnd(rr), sE = rwSouthEnd(rr), dn = U.dist(rp, nE), ds = U.dist(rp, sE);
        const name = dn < 450 ? rwName(rr, 'n') : ds < 450 ? rwName(rr, 's') : rr.ref.replace('/', '-');
        const art = { kind: 'sign', bg: 'red', fg: 'white', border: 'white', items: [name], t: name };
        const wd = name.length > 4 ? 7.6 : 4.4;
        for (const side of [1, -1]) { const q = add(add(c, d, -4.8 - (wd - 4.4) / 2), n, side * (w / 2 - 6.5)); decal(art, q[0], q[1], wd, 4.5, d); }
        /* the enhanced centerline on the approach */
        const taxi = s.L.rs, k = s.k;
        const pts = s.L.rs[k + 1] && U.dist(taxi[Math.min(taxi.length - 1, k + 3)], rp) < U.dist(taxi[Math.max(0, k - 3)], rp) ? taxi.slice(0, k + 1) : taxi.slice(k).reverse();
        enhanced(pts, { wear: 0.4 });
        /* standing signs either side, facing the arriving aircraft */
        const lbl = s.L.ref || 'T';
        const face = [-d[0], -d[1]], sp = add(c, d, -3.5);
        const panelWidth=name.length>4?5.6:3.6;
        for(const side of [1,-1]){
          const panels=[['loc',lbl],['man',name]];
          for(let off=w/2+10+panelWidth/2;off<=33;off+=2){
            const q=add(sp,n,side*off);
            if(runwayDist(q)<6 || onApron(q) || !AUS.roads.clear(...q,panelWidth/2+1)) continue;
            if(nearSamples(q,34).some(r=>U.dist(r.p,q)<r.L.w/2+8+panelWidth/2)) continue;
            sign(...q,face,side===1 ? panels : panels.reverse(),panelWidth);
            break;
          }
        }
      }
      stats.holds = nHold;

      /* ---- junction signs: a location sign with direction arrows where a named taxiway runs into another ---- */
      let nSigns = 0;
      const done = [];
      for (const L of lines) {
        if (L.kind !== 'taxiway' || !L.ref) continue;
        for (const end of [0, 1]) {
          const rs = L.rs, e = end ? rs[rs.length - 1] : rs[0];
          if (inB(e) || runwayDist(e) < 40) continue;
          const dEnd = end ? unit(sub(rs[rs.length - 1], rs[Math.max(0, rs.length - 4)])) : unit(sub(rs[0], rs[Math.min(rs.length - 1, 3)]));
          const others = new Map();
          for (const s of nearSamples(e, 60)) if (s.L !== L && s.L.ref && s.L.ref !== L.ref && s.L.kind === 'taxiway' && !others.has(s.L.ref)) others.set(s.L.ref, s);
          if (!others.size || done.some((q) => U.dist(q, e) < 45)) continue;
          done.push(e);
          const panels = [];
          const L1 = [], R1 = [];
          for (const [ref, s] of others) { const v = sub(s.p, e), cr = leftOf(dEnd)[0] * v[0] + leftOf(dEnd)[1] * v[1]; (cr > 0 ? L1 : R1).push(ref); }
          const wasBoth = L1.length + R1.length === 1;
          if (wasBoth) { const ref = (L1[0] || R1[0]); L1.length = 0; R1.length = 0; L1.push(ref); R1.push(ref); }
          for (const ref of L1.slice(0, 2)) panels.push(['dir', '<', ref]);
          panels.push(['loc', L.ref]);
          for (const ref of R1.slice(0, 2)) panels.push(['dir', ref, '>']);
          const lens = panels.reduce((a, p) => a + p.slice(1).reduce((q, t) => q + (ARROWS[t] !== undefined ? 0.9 : t.length * 0.62 + 0.5), 0.5), 0);
          // A fixed offset can put the panel across a curved lead-in.
          // Search the approach for a clear verge, including both ends.
          const w=Math.max(2.6,Math.min(6.5,lens*0.62));
          const normal=leftOf(dEnd);
          let pos;
          for(let back=22;back<=64 && !pos;back+=4){
            const sp=add(e,dEnd,-back);
            for(const side of [1,-1]){
              const p=add(sp,normal,side*(L.w/2+10+w/2));
              if(inB(p) || onApron(p) || runwayDist(p)<26 || !AUS.roads.clear(...p,w/2+1)) continue;
              if(nearSamples(p,32).some(s=>U.dist(p,s.p)<s.L.w/2+8+w/2)) continue;
              pos=p; break;
            }
          }
          if(!pos) continue;
          sign(pos[0], pos[1], [-dEnd[0], -dEnd[1]], panels, w);
          nSigns++;
        }
      }
      stats.junctionSigns = nSigns;

      /* ---- the apron: stands, lead-ins, stop bars and numbers ---- */
      const Tf = F.buildings.find((b) => b.aeroway === 'terminal').p;
      const bDist = (p) => { let m = Infinity; for (const bl of F.buildings) { const c = bl.p[0]; if (Math.abs(c[0] - p[0]) > 400 || Math.abs(c[1] - p[1]) > 400) continue; for (let i = 0; i < bl.p.length; i++) m = Math.min(m, U.segDist(p, bl.p[i], bl.p[(i + 1) % bl.p.length])); } return m; };
      const laneOf = (s) => s.L.kind === 'taxilane' || s.L.kind === 'taxiway';
      let seq = { G: 0, C: 0, R: 0, P: 0 };
      const label = (kind, pk) => { if (pk && pk.gate) return pk.gate; const pre = kind === 'cargo' ? 'C' : kind === 'pad' ? 'P' : 'R'; return pre + (++seq[pre]); };
      /* one stand: from the taxilane to the stop bar, number, type, restraint lines */
      const stand = (stop, dir, lab, typeName, pk, o = {}) => {
        const n = leftOf(dir);
        /* lead-in: back along the line to the nearest taxilane, then curved onto it */
        let hit = null;
        for (let t = 8; t < 130 && !hit; t += 2) { const q = add(stop, dir, -t), h = nearest(q, 2.2, laneOf); if (h) hit = { q: h.s.p, t, d: h.s.d }; }
        let lead;
        if (o.bend) {   // a line that bends on its way in
          const { at, out } = o.bend, h = nearest(out, 4, laneOf);
          let td = h ? h.s.d : dir; if (td[0] * dir[0] + td[1] * dir[1] < 0) td = [-td[0], -td[1]];
          lead = U.fillet([add(out, td, -16), out, at, add(stop, dir, 1)], 18, 1.5);
        } else if (hit) {
          let td = hit.d; if (td[0] * dir[0] + td[1] * dir[1] < 0) td = [-td[0], -td[1]];
          const aligned = Math.abs(td[0] * dir[0] + td[1] * dir[1]) > 0.97;
          lead = aligned ? [hit.q, stop] : U.fillet([add(hit.q, td, -16), hit.q, add(stop, dir, 1)], 18, 1.5);
          if (aligned) lead = U.resample([add(stop, dir, -Math.min(hit.t, 60)), add(stop, dir, 1)], 3);
        } else lead = [add(stop, dir, -Math.min(o.back || 40, 60)), add(stop, dir, 1)];
        const westGate = Number(lab) >= 23 && Number(lab) <= 37;
        for (const l of outB(lead, 2)) bordered(l, westGate ? 0.21 : 0.15, 'yellow',
          { wear: westGate ? 0.14 : 0.35, b: 0.13 });
        const at = U.at(lead, Math.min(U.length(lead) * 0.5, 7));
        if (!inB(at.p)) decal({ kind: 'num', t: lab }, at.p[0], at.p[1], lab.length > 2 ? 3.2 : 2.6, 2.6, at.dir);
        if (!inB(stop)) {
          bordered([add(stop, n, 1.5), add(stop, n, -1.5)], 0.3, 'yellow', { wear: 0.3, b: 0.1 });
          if (westGate) {
            const q = add(stop, dir, 2.6);
            decal({ kind: 'num', t: lab }, q[0], q[1], 3.1, 2.7, dir);
          }
          if (typeName) { const lp = add(stop, n, 3.4); decal({ kind: 'type', t: typeName }, lp[0], lp[1], 3.0, 0.9, dir); }
        }
        if (pk && !o.noRestraint) restraintF(pk);
      };
      function restraintF(pk) {
        const d = pk.dir, n = leftOf(d), hs = pk.span / 2 + 3.2, P2 = (s, t) => add(add(pk.nose, d, -s), n, t);
        const wing = pk.length * 0.42, tail = Math.min(pk.length * 0.9, wing + 16);
        for (const side of [1, -1]) {
          const rs = U.resample(U.fillet([P2(-4.5, 0), P2(-4.5, side * 4.2), P2(wing - hs * 0.55, side * hs), P2(tail, side * hs)], 2.5, 1), 1);
          let cur = [];
          const flush = () => { if (cur.length > 2) { line(cur, 0.4, 'white', { wear: 0.4, z: 0 }); line(cur, 0.18, 'red', { wear: 0.28 }); } cur = []; };
          for (const p of rs) { if (inB(p) || U.inside(p, Tf) || nearest(p, 3, laneOf)) flush(); else cur.push(p); }
          flush();
        }
      }
      let nStand = 0;
      const claimed = new Set();
      const west = new Map(gates.filter(g => g.fieldStand).map(g => [g.fieldStand, g.ref]));
      const westRefs = new Set(west.values());
      P.westTracks = [];
      const parkOutside = (park || []).filter((pk) => !inB(pk.nose));
      /* every stand line on the map */
      F.stands.forEach((st, si) => {
        if (st.p.every(inB)) return;
        const a = st.p[0], b = st.p[st.p.length - 1], nEnd = bDist(a) < bDist(b) ? a : b, out = nEnd === a ? b : a;
        const bend = st.bent ? { at: st.p[1], out } : null, tEnd = bend ? bend.at : out;
        const ref = west.get(st);
        if (ref) P.westTracks.push(bend ? [nEnd,tEnd,out] : [nEnd,tEnd]);
        // At 24 the aircraft nose extends beyond the mapped line. Matching
        // only by proximity painted an empty stand and a second stop bar.
        const pk = ref ? parkOutside.find(q => q.gate === ref)
          : parkOutside.find(q => q.stand === si) || parkOutside.find(q =>
            !claimed.has(q) && !westRefs.has(q.gate) &&
            U.segDist(q.nose,a,b) < 1.5 && U.dist(q.nose,nEnd) < 40);
        if (pk) claimed.add(pk);
        const cargo = nEnd[1] < -1000;
        if (pk) {
          const gear = (pk.spec.gear || []).find((g) => !g.z) || { s: 4.5 };
          stand(add(pk.nose, pk.dir, -gear.s), pk.dir, label(cargo ? 'cargo' : 'gate', pk), TYPE_NAME[pk.type] || '', pk, { bend });
        } else {
          const L = U.dist(nEnd, tEnd), u = [(nEnd[0] - tEnd[0]) / L, (nEnd[1] - tEnd[1]) / L];
          stand(add(nEnd, u, -4), u, ref || label(cargo ? 'cargo' : 'gate', null), '', null, { back: L, bend });
        }
        nStand++;
      });
      /* stand points (single bays) and any aircraft not yet on a line */
      parkOutside.forEach((pk) => {
        if (claimed.has(pk) || pk.stand !== undefined && pk.stand !== null && pk.standPoint === undefined) return;
        if (pk.gate) { const gear = (pk.spec.gear || []).find((g) => !g.z) || { s: 4.5 }; stand(add(pk.nose, pk.dir, -gear.s), pk.dir, pk.gate, TYPE_NAME[pk.type] || '', pk, {}); nStand++; return; }
        const gear = (pk.spec.gear || []).find((g) => !g.z) || { s: 4.5 };
        stand(add(pk.nose, pk.dir, -gear.s), pk.dir, label('pad', pk), '', pk, { back: 30 });
        nStand++;
      });
      /* no-parking hatching under each jet bridge */
      for (const g of gates) {
        if (!g.bridge) continue;
        const path = g.bridge.path || [g.bridge.gateEnd, g.bridge.doorEnd];
        const L = U.length(path), a = U.at(path, Math.min(L * 0.3, 4)), b = U.at(path, L);
        const d = unit(sub(b.p, a.p)), n = leftOf(d), far = add(b.p, d, 1.5);
        const poly = [add(a.p, n, 2.6), add(far, n, 5.2), add(far, n, -5.2), add(a.p, n, -2.6)];
        if (poly.some(inB)) continue;
        hatch(poly, 'maroon', { gap: 1.9, w: 0.15, ow: 0.2, wear: 0.3, angle: (Math.atan2(d[1], d[0]) * 180) / Math.PI + 50 });
      }
      // Cart bays follow the slope of the building. Leave the aisle side open.
      for (const [x,z,side,pitch,types] of AUS.westBays) {
        const corner = (i,d) => [x+(i-0.5)*pitch, z-(i-0.5)*pitch*0.02+side*d];
        line([corner(0,-2.9),corner(types.length,-2.9)],0.18,'white',{wear:0.25});
        for (let i=0; i<=types.length; i++)
          line([corner(i,-2.9),corner(i,3.1)],0.16,'white',{wear:0.25});
        line([corner(0,3.1),corner(types.length,3.1)],0.19,'red',{wear:0.25});
      }
      // Continue the edge lines through the turn back onto the apron.
      const aisle = AUS.westAisle;
      for (const side of [-1,1]) {
        line(U.offset(aisle,side*3.02),0.18,'white',{wear:0.37});
        line(U.offset(AUS.westDrive,side*3.02),0.15,'white',{wear:0.35});
      }
      line(aisle,0.15,'white',{wear:0.42,dash:[2.8,5.1]});
      line(AUS.westDrive,0.15,'white',{wear:0.42,dash:[2.8,5.1]});
      // Hatched clear strip between the staging bays and perimeter.
      const clear=[[-710,-151],[-633,-66]];
      for(const d of [0,-3.6]) line(U.offset(clear,d),0.15,'white');
      for(let d=1;d<U.length(clear)-3;d+=2.35)
        line([U.at(clear,d).p,U.at(U.offset(clear,-3.6),d+2.4).p],0.18,'red');
      stats.stands = nStand;

      /* ---- vehicle roads on and beside the aprons: a worn dashed center line, and edge lines on wider ones ---- */
      let nRoad = 0;
      for (const r of F.roads) {
        if (r.kind !== 'service' || r.p.length < 2) continue;
        const c = r.p[Math.floor(r.p.length / 2)];
        if (AUS.zoneOf(c[0], c[1]) !== 'airside' || !onApron(c)) continue;
        if (U.length(r.p) < 70) continue;
        for (const l of outB(smooth(r.p.map((p) => p.slice()), 6), 2.5)) { line(l, 0.15, 'white', { wear: 0.7, dash: [4.57, 7.62] }); nRoad++; }
      }
      stats.roads = nRoad;
      P.stats = stats;
    }
    return P;
  }

  /* ---------------------------------------------------------------- textures */
  /* tileable value noise: (x, y) in lattice cells, wrapping every px by py cells */
  function noise2(seed) {
    const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s); };
    return (x, y, px, py) => {
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const w = (i, j) => h(((i % px) + px) % px, ((j % py) + py) % py);
      const a = w(xi, yi), b = w(xi + 1, yi), c = w(xi, yi + 1), d = w(xi + 1, yi + 1);
      return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    };
  }
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const WEARS = [0.05, 0.22, 0.4, 0.58, 0.76, 0.92], COLS = 12, COLW = 64, LINE_TILE = 10;

  /* Line paint: 12 columns, each a strip of paint 10 m long that repeats. Six states of wear for narrow lines
     (soft, wandering edges) and six for wide bars (crisper edges). White; the mesh colors it. */
  function lineTexture(kit) {
    const W = COLS * COLW, H = 2048;
    return kit.canvasTexture(W, H, (g) => {
      const im = g.createImageData(W, H), d = im.data, n1 = noise2(1), n2 = noise2(2), n3 = noise2(3), n4 = noise2(4);
      for (let c = 0; c < COLS; c++) {
        const wear = WEARS[c % 6], wide = c >= 6, widthM = wide ? 0.7 : 0.16, soft = wide ? 0.07 : 0.24;
        /* transverse cracks and joints the paint has broken over */
        const cracks = [];
        for (let k = 0, nk = 6 + Math.round(wear * 14); k < nk; k++) cracks.push([hash(c * 31 + k) * H, 1.2 + hash(c * 17 + k * 3) * (1.5 + wear * 5)]);
        for (let y = 0; y < H; y++) {
          const ym = (y / H) * LINE_TILE;
          const wob = (n1(c * 9.3, ym / 0.5, 64, 20) - 0.5) * soft * 0.9;
          let crack = 1;
          for (const [cy, cw] of cracks) { const dy = Math.min(Math.abs(y - cy), H - Math.abs(y - cy)); if (dy < cw) crack = Math.min(crack, 0.15 + 0.85 * (dy / cw)); }
          for (let x = 0; x < COLW; x++) {
            const u = Math.abs(((x + 0.5) / COLW) * 2 - 1), xm = (x / COLW) * widthM + c * 3.1;
            const fine = n2(xm / 0.012, ym / 0.025, 4096, 400), chip = n3(xm / 0.05, ym / 0.0625, 4096, 160), patch = n4(xm / 0.3, ym / 0.4, 4096, 25), fade = n1(xm / 1.5 + 7, ym / 2.5, 4096, 4);
            let a = sstep(0.94, 0.94 - soft, u + wob + (chip - 0.5) * soft * 0.5);
            const k = chip * 0.55 + patch * 0.3 + fine * 0.15, t = 0.2 + Math.pow(wear, 1.3) * 0.55 + (fade - 0.5) * 0.3 * (0.3 + wear);
            a *= sstep(t - 0.07, t + 0.09, k) * (1 - wear * 0.2) + (wear > 0.5 ? 0.12 * fine : 0);
            a *= crack;
            /* dirt: smudges, and long rubber streaks laid down along the line */
            const grime = 1 - (0.2 + 0.25 * wear) * sstep(0.45, 0.8, n4(xm / 0.5 + 3, ym / 1.25, 4096, 8)), streak = 1 - (0.14 + 0.2 * wear) * sstep(0.5, 0.85, n1(xm / 0.018 + 50, ym / 3.33 + 9, 4096, 3));
            const v = (215 + 40 * (0.55 * patch + 0.45 * fine) - 40 * wear * (1 - chip)) * grime * streak;
            const i = (y * W + c * COLW + x) * 4;
            d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, v)); d[i + 3] = Math.max(0, Math.min(255, a * 255));
          }
        }
      }
      g.putImageData(im, 0, 0);
    }, { repeat: [1, 1] });
  }
  /* Filled paint (islands, bars seen as areas): tiles every 6.4 m; streaks from the paint passes, chips, dirt. */
  const FILL_TILE = 6.4;
  function fillTexture(kit) {
    const S = 512;
    return kit.canvasTexture(S, S, (g) => {
      const im = g.createImageData(S, S), d = im.data, n1 = noise2(11), n2 = noise2(12), n3 = noise2(13);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const xm = (x / S) * FILL_TILE, ym = (y / S) * FILL_TILE;
        const fine = n1(xm / 0.025, ym / 0.025, 256, 256), chip = n2(xm / 0.1, ym / 0.1, 64, 64), patch = n3(xm / 0.8, ym / 0.8, 8, 8), pass = n3(xm / 0.4 + 40, 0.5, 16, 8), streak = n2(xm / 0.05 + 90, ym / 1.6, 128, 4);
        const k = chip * 0.6 + fine * 0.25 + patch * 0.15;
        const a = 0.8 + 0.2 * sstep(0.26, 0.42, k);
        const v = 208 + 22 * pass + 14 * streak + 10 * fine - 12 * patch;
        const i = (y * S + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, v)); d[i + 3] = a * 255;
      }
      g.putImageData(im, 0, 0);
    }, { repeat: [1, 1] });
  }

  const PAINT = { yellow: '#f0cd38', black: '#1b1a19', white: '#e9e6dd', red: '#a3261f', green: '#4a8377', maroon: '#7d2a22' };
  const FONT = '"Arial Narrow", "Helvetica Neue", Helvetica, Arial, sans-serif';
  /* an arrow in a box of size s centered at (x, y), pointing at `deg` (0 right, 90 up) */
  function arrow(g, x, y, s, deg, color) {
    g.save(); g.translate(x, y); g.rotate((-deg * Math.PI) / 180); g.fillStyle = color;
    g.beginPath(); g.moveTo(s * 0.5, 0); g.lineTo(s * 0.02, -s * 0.36); g.lineTo(s * 0.02, -s * 0.13); g.lineTo(-s * 0.5, -s * 0.13); g.lineTo(-s * 0.5, s * 0.13); g.lineTo(s * 0.02, s * 0.13); g.lineTo(s * 0.02, s * 0.36); g.closePath(); g.fill();
    g.restore();
  }
  const ARROWS = { '<': 180, '>': 0, '^': 90, '<^': 135, '^>': 45 };
  /* text squeezed or stretched to fill a box */
  function fitText(g, t, x, y, w, h, color, weight = 700) {
    g.save(); g.font = `${weight} 100px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = color;
    const m = g.measureText(t), tw = m.width || 1, th = 72;
    g.translate(x + w / 2, y + h / 2); g.scale(w / tw, h / th); g.fillText(t, 0, th / 2); g.restore();
  }
  /* a row of lettering and arrows across a box */
  function rowOf(g, items, x, y, w, h, color) {
    const weights = items.map((it) => (ARROWS[it] !== undefined ? 0.8 : Math.max(1, it.length * 0.72))), total = weights.reduce((a, b) => a + b, 0), gap = w * 0.05;
    let cx = x;
    items.forEach((it, i) => {
      const cw = (w * weights[i]) / total;
      if (ARROWS[it] !== undefined) arrow(g, cx + cw / 2, y + h / 2, Math.min(cw * 0.95, h * 0.8), ARROWS[it], color);
      else fitText(g, it, cx + gap / 2, y, cw - gap, h, color);
      cx += cw;
    });
  }
  /* everything painted flat with lettering, drawn once each into one atlas */
  function drawArt(g, art, x, y, w, h) {
    const C = PAINT;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (art.kind === 'sign' || art.kind === 'lines') {
      const b = Math.max(3, Math.min(w, h) * 0.045);
      g.fillStyle = C[art.border]; g.fillRect(x, y, w, h);
      g.fillStyle = C[art.bg]; g.fillRect(x + b, y + b, w - 2 * b, h - 2 * b);
      if (art.kind === 'sign') rowOf(g, art.items, x + w * 0.09, y + h * 0.1, w * 0.82, h * 0.8, C[art.fg]);
      else art.lines.forEach((t, i) => fitText(g, t, x + w * 0.08, y + h * (0.1 + 0.43 * i), w * 0.84, h * 0.36, C[art.fg]));
    } else if (art.kind === 'num') {
      g.fillStyle = C.black; g.fillRect(x, y, w, h);
      g.fillStyle = C.yellow; g.fillRect(x + w * 0.07, y + h * 0.07, w * 0.86, h * 0.86);
      fitText(g, art.t, x + w * 0.16, y + h * 0.2, w * 0.68, h * 0.6, C.black);
    } else if (art.kind === 'spot') {
      g.fillStyle = C.black; g.beginPath(); g.arc(x + w / 2, y + h / 2, w * 0.5, 0, 7); g.fill();
      g.fillStyle = C.yellow; g.beginPath(); g.arc(x + w / 2, y + h / 2, w * 0.445, 0, 7); g.fill();
      fitText(g, art.t, x + w * 0.34, y + h * 0.29, w * 0.32, h * 0.42, C.black);
    } else if (art.kind === 'type') {
      g.fillStyle = C.black; g.fillRect(x, y, w, h);
      fitText(g, art.t, x + w * 0.05, y + h * 0.14, w * 0.9, h * 0.72, C.yellow);
    } else if (art.kind === 'word') {
      fitText(g, art.t, x, y + h * 0.02, w, h * 0.96, C.white);
    }
    g.restore();
  }

  /* ---------------------------------------------------------------- the build */
  /* Everything is merged into tiles: lines and lights every 500 m, fills, painted signs and standing signs every
     1000 m (they are sparse), so the camera draws only the tiles it can see. */
  // Bake wheel paths, hydraulic stains and the traffic around cart bays once.
  // The single translucent patch sits underneath the normal sharp paint.
  function westWear({kit,group,THREE}, tracks) {
    const x = -956, z = -116, w = 384, h = 192;
    const map = kit.canvasTexture(1536,768,(g,width,height) => {
      const rand = kit.rand(51299);
      g.scale(width/w,height/h);
      g.translate(-x,-z);
      function smudge(u,v,rx,ry,alpha) {
        g.save();
        g.translate(u,v);
        g.scale(rx,ry);
        const stain = g.createRadialGradient(0,0,0,0,0,1);
        stain.addColorStop(0,'rgba(38,31,27,'+alpha+')');
        stain.addColorStop(1,'rgba(45,39,35,0)');
        g.fillStyle=stain;
        g.fillRect(-1,-1,2,2);
        g.restore();
      }
      const legs = tracks.flatMap(t => t.slice(1).map((tail,i) => [t[i],tail,!i]));   // a bent line wears along both parts
      for (const [nose,tail,stop] of legs) {
        g.save();
        g.translate(...nose);
        g.rotate(Math.atan2(tail[1]-nose[1],tail[0]-nose[0]));
        const length = Math.min(95,U.dist(nose,tail));
        for (const offset of [-3.6,0,3.6]) {
          const start = offset ? 12 : 2;
          if (stop) smudge(start+10,offset,23,2.8,0.19);
          for (let k=0;k<24;k++) {
            const a = start+rand()*11, b = a+rand()*(length-a);
            const t = offset+(rand()-0.5)*2.4;
            g.beginPath();
            g.moveTo(a,t);
            g.lineTo(b,t+rand()-0.5);
            g.lineWidth=0.09+rand()*0.34;
            g.strokeStyle='rgba(37,32,31,0.062)';
            g.stroke();
          }
        }
        for (let i=0;i<65;i++) {
          const r = 0.2 + rand()**3*1.5;
          smudge(rand()*22, (rand()-0.5)*11, r, r*0.76, 0.12+rand()*0.42);
        }
        g.restore();
      }
      for (const [u,v,side,pitch,types] of AUS.westBays) {
        for (let i=0;i<types.length;i++) {
          smudge(u+pitch*i,v+side*1.2,2.3,5.5,0.24);
          smudge(u+pitch*i-0.65,v+side*2,0.35,4,0.21);
          smudge(u+pitch*i+0.65,v+side*2,0.35,4,0.21);
        }
      }
      // Feather all four edges, including the paths crossing the texture edge.
      g.globalCompositeOperation='destination-in';
      for (const [dx,dz] of [[w,0],[0,h]]) {
        const mask=g.createLinearGradient(x,z,x+dx,z+dz);
        for (const t of [0,0.06,0.94,1]) mask.addColorStop(t,t===0||t===1?'transparent':'black');
        g.fillStyle=mask;
        g.fillRect(x,z,w,h);
      }
    });
    const layer = kit.LAYER.patch;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w,h),kit.surface(map,layer));
    mesh.name='west-apron-wear';
    mesh.rotation.x=-Math.PI/2;
    mesh.position.set(x+w/2,kit.y(layer),z+h/2);
    mesh.renderOrder=layer;
    mesh.receiveShadow=true;
    group.add(mesh);
  }

  function build(ctx) {
    const { THREE, kit, group } = ctx, L = kit.LAYER;
    const P = plan({ data: ctx.data, park: ctx.park, gates: ctx.gates, field: ctx.field || AUS.field });
    if (P.westTracks?.length) westWear(ctx,P.westTracks);
    const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
    const RGB = {}; for (const k in PAINT) RGB[k] = lin(PAINT[k]);
    const T1 = 500, T2 = 1000;
    const tk = (x, z, T) => Math.floor(x / T) + ',' + Math.floor(z / T);
    const bucket = (map, key, make) => map[key] || (map[key] = make());
    const geometry = (pos, uv, col, idx) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((v, i) => (i % 3 === 1 ? 1 : 0)), 3));
      g.setIndex(idx);
      return g;
    };
    const ground = (geo, mat, layer, order) => { const m = new THREE.Mesh(geo, mat); m.position.y = kit.y(layer); m.receiveShadow = true; m.renderOrder = order; group.add(m); return m; };
    const paintMat = (tex, layer) => kit.surface(tex, layer, { vertexColors: true, roughness: 0.66, side: THREE.DoubleSide });
    const fresh = () => ({ pos: [], uv: [], col: [], idx: [] });

    /* ---- filled paint ---- */
    {
      const tiles = {};
      for (const f of P.fills) {
        const c0 = f.pts[0], b = bucket(tiles, tk(c0[0], c0[1], T2), fresh), base = b.pos.length / 3, c = RGB[f.color], a = 1 - 0.45 * f.wear;
        for (const p of f.pts) { b.pos.push(p[0], 0, p[1]); b.uv.push(p[0] / FILL_TILE, p[1] / FILL_TILE); b.col.push(c[0], c[1], c[2], a); }
        for (const t of THREE.ShapeUtils.triangulateShape(f.pts.map((p) => new THREE.Vector2(p[0], p[1])), [])) {
          const [i, j, k] = t, A = f.pts[i], Bp = f.pts[j], Cp = f.pts[k];
          const up = (Bp[1] - A[1]) * (Cp[0] - A[0]) - (Bp[0] - A[0]) * (Cp[1] - A[1]);
          if (up >= 0) b.idx.push(base + i, base + j, base + k); else b.idx.push(base + i, base + k, base + j);
        }
      }
      const mat = paintMat(fillTexture(kit), L.paint);
      for (const k in tiles) ground(geometry(tiles[k].pos, tiles[k].uv, tiles[k].col, tiles[k].idx), mat, L.paint, L.paint + 0.1);
    }

    /* ---- line paint: per 500 m tile, black borders first ---- */
    {
      const tiles = {};
      const emit = (pts, s, serial) => {
        const clean = pts.filter((p, i) => !i || U.dist(p, pts[i - 1]) > 0.01);
        if (clean.length < 2) return;
        const b = bucket(tiles, tk(clean[0][0], clean[0][1], T1), fresh), a = U.offset(clean, s.w / 2, s.closed), bb = U.offset(clean, -s.w / 2, s.closed), base = b.pos.length / 3;
        const column = (s.w > 0.45 ? 6 : 0) + WEARS.reduce((best, w, i) => (Math.abs(w - s.wear) < Math.abs(WEARS[best] - s.wear) ? i : best), 0);
        const u0 = (column * COLW + 2) / (COLS * COLW), u1 = ((column + 1) * COLW - 2) / (COLS * COLW);
        const c = RGB[s.color], alpha = s.color === 'black' ? 0.88 - 0.3 * s.wear : 1 - 0.3 * s.wear, v0 = hash(serial) * 7;
        let run = 0;
        const count = clean.length + (s.closed ? 1 : 0);
        for (let i = 0; i < count; i++) {
          const j = i % clean.length;
          if (i) run += U.dist(clean[j], clean[(i - 1) % clean.length]);
          b.pos.push(a[j][0], 0, a[j][1], bb[j][0], 0, bb[j][1]);
          b.uv.push(u0, v0 + run / LINE_TILE, u1, v0 + run / LINE_TILE);
          b.col.push(c[0], c[1], c[2], alpha, c[0], c[1], c[2], alpha);
          if (i) { const q = base + (i - 1) * 2; b.idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
        }
      };
      /* a continuous line is cut at tile edges (with a hair of overlap) so each tile holds only its own part */
      const split = (s, serial) => {
        let pts = s.closed ? s.pts.concat([s.pts[0]]) : s.pts;
        const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
        const i0 = Math.floor(Math.min(...xs) / T1), i1 = Math.floor(Math.max(...xs) / T1), j0 = Math.floor(Math.min(...zs) / T1), j1 = Math.floor(Math.max(...zs) / T1);
        if (i0 === i1 && j0 === j1) return emit(s.pts, s, serial);
        const s2 = Object.assign({}, s, { closed: false });
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const part of clip(pts, { x0: i * T1 - 0.3, x1: (i + 1) * T1 + 0.3, z0: j * T1 - 0.3, z1: (j + 1) * T1 + 0.3 })) {
          emitIn(part, s2, serial + i * 7 + j, tk(i * T1 + 1, j * T1 + 1, T1));
        }
      };
      const emitIn = (pts, s, serial, key) => {
        const clean = pts.filter((p, i) => !i || U.dist(p, pts[i - 1]) > 0.01);
        if (clean.length < 2) return;
        const b = bucket(tiles, key, fresh), a = U.offset(clean, s.w / 2), bb = U.offset(clean, -s.w / 2), base = b.pos.length / 3;
        const column = (s.w > 0.45 ? 6 : 0) + WEARS.reduce((best, w, i) => (Math.abs(w - s.wear) < Math.abs(WEARS[best] - s.wear) ? i : best), 0);
        const u0 = (column * COLW + 2) / (COLS * COLW), u1 = ((column + 1) * COLW - 2) / (COLS * COLW);
        const c = RGB[s.color], alpha = s.color === 'black' ? 0.88 - 0.3 * s.wear : 1 - 0.3 * s.wear, v0 = hash(serial) * 7;
        let run = 0;
        for (let i = 0; i < clean.length; i++) {
          if (i) run += U.dist(clean[i], clean[i - 1]);
          b.pos.push(a[i][0], 0, a[i][1], bb[i][0], 0, bb[i][1]);
          b.uv.push(u0, v0 + run / LINE_TILE, u1, v0 + run / LINE_TILE);
          b.col.push(c[0], c[1], c[2], alpha, c[0], c[1], c[2], alpha);
          if (i) { const q = base + (i - 1) * 2; b.idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
        }
      };
      P.strips.map((s, i) => [s, i]).sort((p, q) => p[0].z - q[0].z || p[1] - q[1]).forEach(([s, serial]) => {
        if (!s.dash) return split(s, serial);
        const len = U.length(s.pts), [on, off] = s.dash;
        for (let d0 = -s.phase; d0 < len; d0 += on + off) { const seg = cut(s.pts, Math.max(0, d0), Math.min(len, d0 + on)); if (seg.length > 1 && U.length(seg) > 0.12) emit(seg, s, serial + d0); }
      });
      const mat = paintMat(lineTexture(kit), L.paint);
      for (const k in tiles) ground(geometry(tiles[k].pos, tiles[k].uv, tiles[k].col, tiles[k].idx), mat, L.paint, L.paint + 0.5);
    }

    /* ---- painted signs, numbers and words: one atlas, one mesh per 1000 m tile ---- */
    {
      const S = 2048, PPM = 44, cells = {}, order = [];
      for (const q of P.decals) { const k = JSON.stringify([q.art, q.w, q.h]); if (!cells[k]) { cells[k] = { art: q.art, w: Math.ceil(q.w * PPM), h: Math.ceil(q.h * PPM) }; order.push(cells[k]); } q.cell = cells[k]; }
      order.sort((a, b) => b.h - a.h);
      let x = 2, y = 2, rowH = 0;
      for (const c of order) { if (x + c.w + 2 > S) { x = 2; y += rowH + 4; rowH = 0; } c.x = x; c.y = y; x += c.w + 4; rowH = Math.max(rowH, c.h); }
      const tex = kit.canvasTexture(S, S, (g) => {
        for (const c of order) drawArt(g, c.art, c.x, c.y, c.w, c.h);
        /* wear: chips and scuffs knocked out of everything */
        const r = kit.rand(77);
        g.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 52000; i++) { g.globalAlpha = 0.25 + r() * 0.6; const s = 0.6 + r() * r() * 5; g.fillRect(r() * S, r() * S, s, s * (0.5 + r())); }
        for (let i = 0; i < 900; i++) { g.globalAlpha = 0.2 + r() * 0.4; g.lineWidth = 0.6 + r() * 1.6; g.beginPath(); const px = r() * S, py = r() * S, a = r() * 6.3, l = 8 + r() * 50; g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke(); }
        g.globalAlpha = 0.16; for (let i = 0; i < 1400; i++) { const s = 6 + r() * 26; g.beginPath(); g.ellipse(r() * S, r() * S, s, s * (0.3 + r() * 0.6), r() * 3.1, 0, 7); g.fill(); }
      });
      const tiles = {};
      for (const q of P.decals) {
        const b = bucket(tiles, tk(q.x, q.z, T2), () => ({ pos: [], uv: [], idx: [] })), u = q.up, r = [-u[1], u[0]], c = q.cell, base = b.pos.length / 3;
        const corner = (a, bq) => b.pos.push(q.x + r[0] * a * q.w / 2 + u[0] * bq * q.h / 2, 0, q.z + r[1] * a * q.w / 2 + u[1] * bq * q.h / 2);
        corner(-1, -1); corner(1, -1); corner(1, 1); corner(-1, 1);
        const u0 = c.x / S, u1 = (c.x + c.w) / S, vt = 1 - c.y / S, vb = 1 - (c.y + c.h) / S;
        b.uv.push(u0, vb, u1, vb, u1, vt, u0, vt);
        b.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
      }
      const mat = kit.surface(tex, L.paintTop, { roughness: 0.8, side: THREE.DoubleSide });
      for (const k in tiles) ground(geometry(tiles[k].pos, tiles[k].uv, null, tiles[k].idx), mat, L.paintTop, L.paintTop);
    }

    /* ---- lights: fixtures as instances per 500 m tile, lenses that glow, and one soft halo layer ---- */
    {
      const lathe = (profile, seg) => new THREE.LatheGeometry(profile.map((p) => new THREE.Vector2(p[0], p[1])), seg);
      /* L-861T elevated edge light, 14 in to the top of the globe: base plate, frangible coupling, stem, holder */
      const edgeBody = lathe([[0, 0], [0.15, 0], [0.15, 0.02], [0.05, 0.03], [0.05, 0.075], [0.028, 0.085], [0.028, 0.205], [0.062, 0.215], [0.066, 0.25], [0, 0.25]], 10);
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0xc9a21a, roughness: 0.55, metalness: 0.25 });
      /* L-852 inset centerline light: a steel ring flush with the pavement, the lens a low hump in the middle */
      const inset = lathe([[0, 0.012], [0.05, 0.016], [0.1, 0.012], [0.15, 0.004], [0.152, 0]], 8);
      const insetMat = new THREE.MeshStandardMaterial({ color: 0x8d9093, roughness: 0.45, metalness: 0.8 });
      const yTop = kit.y(L.paintTop);
      const lens = new THREE.SphereGeometry(1, 6, 4);
      const glow = { edge: new THREE.Color(0.1, 0.32, 2.6), 'cl-green': new THREE.Color(0.12, 1.9, 0.5), 'cl-yellow': new THREE.Color(2.2, 1.5, 0.12) };
      const lensMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const tiles = {};
      P.lights.forEach((l, i) => bucket(tiles, tk(l.x, l.z, T1), () => []).push(Object.assign({ i }, l)));
      for (const k in tiles) {
        const list = tiles[k], edges = list.filter((l) => l.kind === 'edge'), cls = list.filter((l) => l.kind !== 'edge');
        if (edges.length) group.add(kit.instances(edgeBody, bodyMat, edges.map((l, i) => ({ x: l.x, y: 0, z: l.z, ry: i }))));
        if (cls.length) { const m = kit.instances(inset, insetMat, cls.map((l) => ({ x: l.x, y: yTop, z: l.z }))); m.castShadow = false; group.add(m); }
        const lenses = kit.instances(lens, lensMat, list.map((l) => (l.kind === 'edge' ? { x: l.x, y: 0.3, z: l.z, sx: 0.058, sy: 0.062, sz: 0.058 } : { x: l.x, y: yTop + 0.012, z: l.z, sx: 0.045, sy: 0.014, sz: 0.045 })));
        list.forEach((l, i) => lenses.setColorAt(i, glow[l.kind]));
        lenses.castShadow = false; lenses.receiveShadow = false;
        group.add(lenses);
      }
      const halo = new THREE.BufferGeometry(), hp = [], hc = [];
      for (const l of P.lights) { hp.push(l.x, l.kind === 'edge' ? 0.3 : 0.06, l.z); const c = glow[l.kind]; hc.push(c.r * 0.22, c.g * 0.22, c.b * 0.22); }
      halo.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3));
      halo.setAttribute('color', new THREE.Float32BufferAttribute(hc, 3));
      const dot = kit.canvasTexture(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
      const pts = new THREE.Points(halo, new THREE.PointsMaterial({ map: dot, size: 3.0, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      pts.renderOrder = 20; pts.frustumCulled = false;
      group.add(pts);
    }

    /* ---- taxiway guidance signs (AC 150/5340-18H size 3): lit boxes on frangible legs, on a concrete pad ---- */
    {
      const PH = 0.76, TOP = 1.07, DEPTH = 0.22, PXM = 84, S = 2048;
      const tiles = {};
      const mk = (x, z) => bucket(tiles, tk(x, z, T2), () => ({ pos: [], nor: [], col: [], fpos: [], fuv: [], fidx: [] }));
      const box = (b, cx, cy, cz, sx, sy, sz, ry, color) => {
        const g = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed();
        g.rotateY(ry); g.translate(cx, cy, cz);
        const p = g.attributes.position.array, n = g.attributes.normal.array, c = lin(color);
        for (let i = 0; i < p.length; i += 3) { b.pos.push(p[i], p[i + 1], p[i + 2]); b.nor.push(n[i], n[i + 1], n[i + 2]); b.col.push(c[0], c[1], c[2]); }
      };
      let ax = 2, ay = 2;
      const jobs = [];
      for (const s of P.signs) {
        const b = mk(s.x, s.z), f = s.face, r = [-f[1], f[0]], ry = Math.atan2(-r[1], r[0]);      // r runs along the panel, left to right as read
        box(b, s.x, 0.05, s.z, s.w + 0.7, 0.1, 1.1, ry, '#a9a59c');                  // pad
        box(b, s.x, TOP - PH / 2, s.z, s.w, PH, DEPTH, ry, '#22252a');               // the box
        box(b, s.x, TOP + 0.012, s.z, s.w + 0.03, 0.024, DEPTH + 0.03, ry, '#3a3d42'); // top cap
        const legs = Math.max(2, Math.round(s.w / 1.3) + 1);
        for (let i = 0; i < legs; i++) { const t = (i / (legs - 1) - 0.5) * (s.w - 0.3); box(b, s.x + r[0] * t, 0.1 + (TOP - PH - 0.1) / 2, s.z + r[1] * t, 0.07, TOP - PH - 0.1, 0.07, ry, '#b5852a'); }
        /* the lit face */
        const wpx = Math.round(s.w * PXM), hpx = Math.round(PH * PXM);
        if (ax + wpx + 2 > S) { ax = 2; ay += hpx + 4; }
        jobs.push({ s, x: ax, y: ay, w: wpx, h: hpx });
        const base = b.fpos.length / 3, o = DEPTH / 2 + 0.004;
        for (const [a, bq] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) b.fpos.push(s.x + r[0] * a * s.w / 2 + f[0] * o, TOP - PH + bq * PH, s.z + r[1] * a * s.w / 2 + f[1] * o);
        /* as read from in front, the legend runs from the reader's left: that is the -r end */
        b.fuv.push((ax + wpx) / S, 1 - (ay + hpx) / S, ax / S, 1 - (ay + hpx) / S, ax / S, 1 - ay / S, (ax + wpx) / S, 1 - ay / S);
        b.fidx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        ax += wpx + 4;
      }
      for (const q of P.boxes) { const b = mk(q.x, q.z); box(b, q.x, q.h / 2 + 0.1, q.z, q.w, q.h, q.d, 0, '#8e9499'); box(b, q.x, 0.05, q.z, q.w + 0.6, 0.1, q.d + 0.6, 0, '#a9a59c'); }
      const tex = kit.canvasTexture(S, S, (g) => {
        g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
        for (const j of jobs) {
          const wts = j.s.panels.map((p) => p.slice(1).reduce((a, t) => a + (ARROWS[t] !== undefined ? 0.9 : t.length * 0.62 + 0.5), 0.5)), tot = wts.reduce((a, b) => a + b, 0);
          let px = j.x;
          j.s.panels.forEach((p, i) => {
            const pw = (j.w * wts[i]) / tot, kind = p[0], items = p.slice(1);
            const bg = kind === 'loc' ? '#0c0c0c' : kind === 'dir' ? '#f2b705' : '#c4161c', fg = kind === 'loc' ? '#f2b705' : kind === 'dir' ? '#0c0c0c' : '#ffffff';
            g.fillStyle = '#0c0c0c'; g.fillRect(px, j.y, pw, j.h);
            g.fillStyle = bg; g.fillRect(px + 1, j.y + 1, pw - 2, j.h - 2);
            if (kind === 'loc') { g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(px + 5, j.y + 5, pw - 10, j.h - 10); }
            rowOf(g, items, px + pw * 0.12, j.y + j.h * 0.2, pw * 0.76, j.h * 0.6, fg);
            px += pw;
          });
        }
      });
      const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.15 });
      const faceMat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.4, side: THREE.DoubleSide });
      for (const k in tiles) {
        const t = tiles[k];
        const body = new THREE.BufferGeometry();
        body.setAttribute('position', new THREE.Float32BufferAttribute(t.pos, 3));
        body.setAttribute('normal', new THREE.Float32BufferAttribute(t.nor, 3));
        body.setAttribute('color', new THREE.Float32BufferAttribute(t.col, 3));
        kit.mesh(body, bodyMat, group);
        if (!t.fpos.length) continue;
        const face = new THREE.BufferGeometry();
        face.setAttribute('position', new THREE.Float32BufferAttribute(t.fpos, 3));
        face.setAttribute('uv', new THREE.Float32BufferAttribute(t.fuv, 2));
        face.setIndex(t.fidx);
        face.computeVertexNormals();
        const fm = new THREE.Mesh(face, faceMat);
        fm.receiveShadow = true;
        group.add(fm);
      }
    }
    if (typeof window !== 'undefined') window.__markingsStats = P.stats;
    return {};
  }

  AUS.pieces.markings = { label: 'Paint, lights and signs', build, plan };
})();
