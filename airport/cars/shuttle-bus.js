/* Shuttle bus: a cutaway shuttle bus, the parking-lot and rental-car shuttle. A van cab with a boxy bus body behind it,
   dual rear wheels, a wide passenger door on the right. Reference: Ford E-450 cutaway chassis (176 in wheelbase) with a
   cutaway shuttle body of the ElDorado Aerotech / Starcraft Allstar class. Meters, +x forward. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  const L = 8.20, W = 2.44, H = 3.20, WB = 4.47, R = 0.375, TRACK = 1.76, TW = 0.225;
  const XF = 3.20, XR = XF - WB;                  // front axle 1.0 m behind the nose, rear overhang 2.9 m
  const NOSE = L / 2, TAIL = -L / 2;              // 4.10 and -4.10
  const CABX = 2.15;                              // the body ends here; the cab runs forward from it
  const RIGHT_DUAL = [1.10, 0.77];                // outer faces of the two rear wheels at each side
  const lerp = (tab, x) => { for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, v0] = tab[i - 1], [x1, v1] = tab[i]; return v0 + ((v1 - v0) * (x - x0)) / (x1 - x0 || 1); } return tab[tab.length - 1][1]; };
  const arch = (xw, ra, top, base) => [[-ra, base], [-ra * 0.85, base + 0.2], [-ra * 0.64, top - 0.14], [0, top], [ra * 0.64, top - 0.14], [ra * 0.85, base + 0.2], [ra, base]].map(([dx, y]) => [xw + dx, y]);
  const BAND = '#1d3a7a';

  // pane edges along the body side (glass between them); rings sit on every edge. The two middle posts use the rear
  // arch's own rings (-1.797 to -1.667 and -0.873 to -0.743), so five panes cost no extra rings
  const WIN = [[-3.70, -2.75], [-2.65, -1.80], [-1.66, -0.88], [-0.74, 0.25], [0.35, 1.15]];
  const inWin = (x) => WIN.some(([a, b]) => x > a && x < b);
  const S = 12;
  // the section index k where a shell's surface at station x reaches height y (y rises with k all the way round)
  const kAt = (R, sides, x, y) => { let a = 0, c = sides; for (let n = 0; n < 32; n++) { const m = (a + c) / 2; if (AUS.carKit.surface(R, sides, x, m)[1] < y) a = m; else c = m; } return (a + c) / 2; };
  // a tile laid on a shell's side between stations x0 < x1 and indices k0 < k1, lifted off it, and mapped so it reads
  // the right way round from either side (shellPatch maps the same way on both sides, which mirrors lettering on the left)
  const onSide = (b, R, sides, tile, x0, x1, k0, k1, side, lift = 0.005) => {
    const p = (x, k) => { const q = AUS.carKit.surface(R, sides, x, k); return [q[0], q[1], side * (q[2] + lift)]; };
    if (side > 0) b.quad(p(x0, k0), p(x1, k0), p(x1, k1), p(x0, k1), tile); else b.quad(p(x1, k0), p(x0, k0), p(x0, k1), p(x1, k1), tile);
  };
  // Every shell end is capped in paintTwo (left white, so it is the car's own paint, flat): the cap fans its tile from the
  // middle, and the paint tile's gradient repeated on each fan triangle showed as a starburst on the rear wall

  function bodyRings() {
    const pts = [[TAIL, 0.62], [TAIL + 0.07, 0.55], [-3.70, 0.50], [-2.75, 0.50], [-2.65, 0.50], ...arch(XR, 0.62, 1.00, 0.50).filter((p) => p[0] > -2.6),
      [0.25, 0.50], [0.35, 0.50], [1.15, 0.50], [1.25, 0.50], [CABX, 0.50]];
    const out = []; for (const p of pts) if (!out.length || p[0] > out[out.length - 1][0] + 0.005) out.push(p);
    return out.map(([x, y0]) => {
      const end = x < TAIL + 0.1;
      return { x, y0, y1: end ? 2.95 : 3.10, w: end ? 1.17 : 1.22, wt: end ? 1.05 : 1.16, yw: 1.28, e: 7 };
    });
  }

  AUS.carDesigns['shuttle-bus'] = {
    name: 'Shuttle bus', class: 'bus', share: 0,
    dims: { L, W, H, wheelbase: WB, track: TRACK, tire: 2 * R, ground: 0.22 },
    paints: [['#f2f2ee', 0.9], ['#e9e9e6', 0.1]],
    build(b) {
      // the body: white, a colored band low on the sides, glass in five panes and white above them to the roof
      const BR = bodyRings();
      b.shell(BR, { sides: S, caps: true, capTile: 'paintTwo', tile: (x, y, side, i, k) => {
        if (k === 6) { if (inWin(x)) return 'glass'; if (side < 0 && x > 1.25 && x < 2.05) return 'glass'; }   // 1.28 to 2.52 m up
        if (k === 5) return ['paintTwo', BAND];                                 // the band, 0.75 to 1.28 m up
        if (k <= 2) return 'paintLow';
        return 'paint';
      } });
      // the overcab: the body's front carried forward over the windshield, its section fitted inside the body's so the
      // sides and the roof run on flush (within 2.4 cm) instead of stepping in
      const OC = [
        { x: CABX, y0: 2.05, y1: 3.10, w: 1.185, wt: 1.12, yw: 2.12, e: 5.5 },
        { x: 3.20, y0: 2.05, y1: 3.08, w: 1.185, wt: 1.11, yw: 2.12, e: 5.5 },
        { x: 3.40, y0: 2.14, y1: 2.96, w: 1.06, wt: 0.98, yw: 2.21, e: 5.5 },
      ];
      b.shell(OC, { sides: 8, caps: true, capTile: 'paintTwo', tile: (x, y, side, i, k) => (i === 1 && k < 1 ? 'paintLow' : 'paint') });
      // the cab: a full-size van cab and hood, narrower than the body
      const cab = [[2.15, 0.5], [2.40, 0.5], [2.67, 0.5], ...arch(XF, 0.50, 0.86, 0.5).filter((p) => p[0] > 2.7), [3.85, 0.46], [4.02, 0.48], [NOSE, 0.52]];
      const TOP = [[2.15, 2.08], [2.9, 2.08], [3.0, 2.0], [3.3, 1.62], [3.6, 1.25], [3.9, 1.20], [4.05, 1.12], [NOSE, 0.98]];
      const cr = []; for (const [x, y0] of cab) if (!cr.length || x > cr[cr.length - 1].x + 0.005) { const y1 = lerp(TOP, x); cr.push({ x, y0, y1, w: x > 3.9 ? 0.96 : 1.0, wt: 0.93, yw: Math.min(1.20, y1 - 0.06), e: 6 }); }
      b.shell(cr, { sides: S, caps: true, capTile: 'paintTwo', tile: (x, y, side, i, k) => {
        if ((k === 6 || k === 7) && x > 2.3 && x < 3.0) return 'glass';        // the door glass
        if (x > 3.0 && x < 3.62 && k >= 9) return 'glassF';                    // the windshield
        if (k <= 1) return 'paintLow';
        return 'paint';
      } });
      // wheel wells: the rear liner sized to the rear arch, and a dark wall inboard of each axle so no daylight shows
      // across under the body through the arches
      b.wheelWell(XF, R + 0.08, 1.0, 0.4);
      b.wheelWell(XR, 0.53, 1.205, 0.70, 6);
      b.box(XR, 0.73, 0, 1.24, 0.58, 1.01, '#ffffff', 'under', { f: null, b: null, t: null, u: null });
      b.box(XF, 0.645, 0, 1.0, 0.45, 1.51, '#ffffff', 'under', { f: null, b: null, t: null, u: null });
      // wheels: single at the front, dual at the rear, in 14 sides; the inner dual, mostly hidden, in 7 (its corners on
      // the outer wheel's, so it never shows past it)
      for (const z of [1, -1]) {
        b.carWheel(XF, z * (TRACK / 2 + TW / 2), R, TW, 'rimT', 14);
        b.carWheel(XR, z * RIGHT_DUAL[0], R, TW, 'rimT', 14);
        b.carWheel(XR, z * RIGHT_DUAL[1], R, TW, 'rimT', 7);
      }
      // bumpers; the grille in a dark surround, the headlights beside it, the turn signals at the corners
      b.box(NOSE - 0.06, 0.42, 0, 0.26, 0.32, 2.0, '#ffffff', 'trim', { u: null });
      b.box(TAIL + 0.05, 0.56, 0, 0.22, 0.26, 2.2, '#ffffff', 'trim', { u: null });
      b.decal('trim', NOSE + 0.004, 0.78, 0, 0.90, 0.34, 'f');
      b.decal('grilleBar', NOSE + 0.008, 0.78, 0, 0.80, 0.27, 'f');
      for (const s of [1, -1]) { b.decal('head', NOSE + 0.005, 0.81, s * 0.66, 0.36, 0.20, 'f'); b.decal('amber', NOSE + 0.005, 0.81, s * 0.885, 0.08, 0.20, 'f'); }
      // the overcab front: a destination sign and marker lights, on its front face
      b.decal('glass', 3.405, 2.62, 0, 1.5, 0.34, 'f');
      for (const z of [-0.8, -0.4, 0, 0.4, 0.8]) b.decal('amber', 3.405, 2.88, z, 0.08, 0.04, 'f');
      // the passenger door, right side, behind the cab: a folding glass door in a dark frame, laid on the body's side so it
      // follows the tumblehome, over a dark step well that runs down to the step
      const kTop = kAt(BR, S, 1.7, 2.47), kG0 = kAt(BR, S, 1.7, 1.31), kG1 = kAt(BR, S, 1.7, 2.43);
      b.shellPatch(BR, S, 1.23, 2.13, 5, 6, 'trim', 1, { nx: 1, nk: 1 });
      b.shellPatch(BR, S, 1.23, 2.13, 6, kTop, 'trim', 1, { nx: 1, nk: 1 });
      b.shellPatch(BR, S, 1.27, 2.09, kG0, kG1, 'glass', 1, { nx: 1, nk: 1, lift: 0.008 });
      b.shellPatch(BR, S, 1.665, 1.695, kG0, kG1, 'trim', 1, { nx: 1, nk: 1, lift: 0.012 });
      b.box(1.68, 0.505, 1.09, 0.86, 0.49, 0.22, '#ffffff', 'trim', { l: null, t: null, u: null });
      // the rear: window, tail lights, plate (on the rear wall, above the bumper), a roof air conditioner set into the roof
      b.decal('glass', TAIL - 0.005, 2.1, 0, 1.4, 0.7, 'b');
      for (const s of [1, -1]) { b.decal('tail', TAIL - 0.006, 1.05, s * 1.0, 0.14, 0.44, 'b'); b.decal('amber', TAIL - 0.006, 1.33, s * 1.0, 0.14, 0.08, 'b'); }
      b.decal('plate', TAIL - 0.006, 0.86, 0, 0.36, 0.18, 'b');
      b.box(-0.2, 3.13, 0, 1.5, 0.14, 1.1, '#ffffff', 'paint', { u: null });
      b.box(-2.6, 3.1225, 0, 0.9, 0.125, 0.9, '#ffffff', 'paint', { u: null });
      // mirrors: tall truck mirrors on arms that reach into them; marker lights on the body and the front fenders
      const kM0 = kAt(BR, S, 0, 2.80), kM1 = kAt(BR, S, 0, 2.85), kF0 = kAt(cr, S, 3.95, 0.77), kF1 = kAt(cr, S, 3.95, 0.83);
      for (const s of [1, -1]) {
        b.box(3.12, 1.65, s * 1.19, 0.12, 0.5, 0.20, '#ffffff', 'trim');
        b.box(3.08, 1.45, s * 1.07, 0.06, 0.06, 0.22, '#ffffff', 'trim', s > 0 ? { l: null } : { r: null });
        onSide(b, cr, S, 'amber', 3.90, 4.00, kF0, kF1, s, 0.008);
        for (const x of [-3.58, -0.2, 0.3]) onSide(b, BR, S, 'amber', x - 0.06, x + 0.06, kM0, kM1, s, 0.004);
      }
      // the livery: the airport parking shuttle lettering on both sides, on the white above the windows (clear of the
      // wheel arch), read the right way round from each side
      const kL0 = kAt(BR, S, 0, 2.535), kL1 = kAt(BR, S, 0, 2.76);
      for (const s of [1, -1]) onSide(b, BR, S, 'tShuttle', -2.4, -0.2, kL0, kL1, s, 0.006);
    },
    low(b) {
      // the body and overcab at full width, the cab narrower in front of it, the windshield in glass
      b.prism([[TAIL, 0.5], [CABX, 0.5], [CABX, 2.05], [3.2, 2.05], [3.4, 2.14], [3.4, 2.96], [3.2, 3.08], [-3.7, 3.1], [TAIL, 2.95]], -1.19, 1.19, '#ffffff', 'paint', [['under']]);
      b.prism([[CABX, 0.5], [NOSE, 0.5], [NOSE, 0.98], [3.625, 1.25], [2.9, 2.08], [CABX, 2.08]], -0.98, 0.98, '#ffffff', 'paint', [['under'], ['paint'], ['paint'], ['glassF'], null, null]);
      b.prism([[-3.7, 1.28], [1.15, 1.28], [1.15, 2.52], [-3.7, 2.52]], -1.215, 1.215, '#ffffff', 'glass', [null, ['paint'], ['paint'], ['paint']]);
      b.prism([[-4.1, 0.75], [2.15, 0.75], [2.15, 1.28], [-4.1, 1.28]], -1.225, 1.225, BAND, 'paintTwo', [null]);
      for (const z of [1, -1]) { b.carWheel(XF, z * (TRACK / 2 + TW / 2), R, TW, 'rimT', 5); b.carWheel(XR, z * RIGHT_DUAL[0], R, 0.555, 'rimT', 5); }
    },
    sources: 'Ford E-450 cutaway chassis with a cutaway shuttle body of the ElDorado Aerotech / Starcraft Allstar class. Fetched from Wikipedia "Ford E-Series": cab width 79.3 to 79.9 in (about 2.02 m), cutaway use confirmed. Not fetched, taken from the brief and from memory of body-builder sheets: 176 in (4.47 m) wheelbase, overall length 8.2 m (body 7.5 m, 96 in wide), height 3.2 m with roof air conditioner, 225/75R16 tires (0.75 m), front track 1.76 m. No body-builder brochure could be fetched. Cab, overcab and door layout read from Wikimedia Commons "2003-07 Ford E-450 Sumter County Transit Bus" and "2003 Ford Starcraft bus" (front three-quarter views; no square side photograph was found).',
  };
})();
