/* Midsize sedan: a Camry-sized car. Measured, not remembered: see `sources`. Meters, +x forward, +y up, +z right. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  const L = 4.885, W = 1.84, H = 1.445, WB = 2.825, TRACK = 1.59, R = 0.335, TW = 0.225;
  const XF = 1.38, XR = -1.445;   // axle positions: the wheelbase is not centered, the front overhang is shorter
  const HL = L / 2;
  // piecewise-linear lookup in a table of [x, value]
  const lerp = (tab, x) => { if (x <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, v0] = tab[i - 1], [x1, v1] = tab[i]; return v0 + ((v1 - v0) * (x - x0)) / (x1 - x0); } return tab[tab.length - 1][1]; };
  // the bottom edge, rear to front. Each arch is seven rings round the wheel.
  const arch = (xw, top) => [[-0.45, 0.22], [-0.39, 0.45], [-0.27, top - 0.10], [0, top], [0.27, top - 0.10], [0.39, 0.45], [0.45, 0.22]].map(([dx, y]) => [xw + dx, y]);
  const BOTTOM = [[-HL, 0.42], [-2.38, 0.32], [-2.0, 0.30], ...arch(XR, 0.68), [-0.7, 0.19], [0.6, 0.19], ...arch(XF, 0.68), [2.0, 0.20], [2.30, 0.21], [2.40, 0.22], [HL, 0.27]];
  // the top of the body on the centerline: trunk, belt, hood
  const TOP = [[-HL, 0.97], [-2.41, 1.08], [-2.34, 1.10], [-2.0, 1.11], [-1.7, 1.06], [-1.4, 1.00], [-0.5, 0.985], [0.75, 0.985], [1.19, 1.03], [1.52, 0.985], [1.88, 0.93], [2.30, 0.78], [HL, 0.64]];
  const HALF = [[-HL, 0.80], [-2.32, 0.87], [-2.0, 0.90], [-1.4, 0.92], [1.3, 0.92], [2.0, 0.91], [2.3, 0.88], [HL, 0.80]];
  // the greenhouse: first and last rings close to a line (rear window base, windshield base)
  const GH = [
    { x: -2.00, y0: 1.11, y1: 1.115, w: 0.66, wt: 0.58 }, { x: -1.70, y0: 1.04, y1: 1.26, w: 0.76, wt: 0.60 }, { x: -1.37, y0: 0.99, y1: 1.355, w: 0.81, wt: 0.64 },
    { x: -1.00, y0: 0.99, y1: 1.405 }, { x: -0.44, y0: 0.99, y1: 1.44 }, { x: -0.34, y0: 0.99, y1: 1.44 }, { x: -0.10, y0: 0.99, y1: 1.445 },
    { x: 0.27, y0: 0.99, y1: 1.39 }, { x: 0.55, y0: 0.99, y1: 1.22 }, { x: 0.82, y0: 0.985, y1: 0.99, w: 0.80, wt: 0.74 },
  ].map((r) => Object.assign({ yw: r.y0 + 0.004, w: 0.81, wt: 0.64, e: 3.5 }, r));

  const S = 8;   // sides per half section of the body shell
  const ringAt = (x) => { const y0 = lerp(BOTTOM, x), y1 = lerp(TOP, x), w = lerp(HALF, x); return { x, y0, y1, w, wt: w - (x < -2.0 ? 0.05 : 0.11), yw: Math.max(y0 + 0.06, Math.min(0.64, (y0 + y1) / 2 + 0.08)), e: x < -2.0 ? 6 : x > 2.2 ? 5.5 : 4.6 }; };
  const RINGS = BOTTOM.map(([x]) => ringAt(x));
  const { halfWidth } = AUS.carKit;

  function body(b) {
    // capTile paintTwo: the flat nose and tail in the car's color with no gradient (the paint tile's gradient fanned into rays)
    b.shell(RINGS, { sides: S, caps: true, capTile: 'paintTwo', tile: (x, y, side, i, k) => (k < 3 ? 'paintLow' : 'paint') });
    for (const x of [XF, XR]) b.wheelWell(x, R + 0.06, 0.86, 0.34);
    // ring gaps: 0, 1 the rear window over the C pillars (-2.0 to -1.37), 4 the B pillar, 7, 8 the windshield (0.27 to 0.82)
    b.shell(GH, { sides: 8, tile: (x, y, side, i, k) => {
      if (k < 4) return 'trim';                                                  // the underside: a black belt line seen from low down
      if (i === GH.length - 2) return k >= 5 ? 'glassF' : 'trim';                // the windshield's foot, the black mirror sail beside it
      if (i === GH.length - 3) return k >= 6 ? 'glassF' : 'glass';               // the windshield up to the roof's front edge, the door glass
      if (i <= 1) return k >= 6 ? 'glass' : 'paint';                             // rear window between the C pillars
      if (k >= 6) return 'paint';                                                // roof
      if (i === 4) return 'trim';                                                // B pillar
      return 'glass';
    } });
    for (const x of [XF, XR]) for (const z of [1, -1]) b.carWheel(x, z * (TRACK / 2 + 0.11), R, TW, 'rim5');
    const sp = (x0, x1, k0, k1, tile, side, o) => b.shellPatch(RINGS, S, x0, x1, k0, k1, tile, side, o);
    // Every patch's grid lands on the shell's whole k values (and on its ring stations where it crosses one): a patch
    // row that spans a shell vertex runs straight under the bend and sinks into the body in the middle.
    for (const s of [1, -1]) {
      sp(1.8, 2.4, 4.3, 5.7, 'head', s, { nx: 6, nk: 2, lift: 0.006 });    // slim headlights swept back onto the fender
      sp(HL - 0.30, HL - 0.015, 2.1, 3.3, 'grille', s, { nx: 2, nk: 4, lift: 0.006 });          // corner intakes
      sp(-HL, -HL + 0.5, 4.3, 5.0, 'tail', s, { nx: 8, nk: 1, lift: 0.006 });             // tail lights: the side half, from the corner forward
      sp(-2.42, -2.18, 1.2, 2.8, 'trim', s, { nx: 6, nk: 2, lift: 0.006 });                // rear bumper lower corner
      for (const x of [0.91, -0.32, -1.39]) sp(x, x + 0.014, 2, 6, 'under', s, { nx: 1, nk: 4, lift: 0.008 });   // door seams
      for (const x of [-0.16, -1.16]) b.decal('trim', x, 0.86, s * (halfWidth(RINGS, x, 0.86) + 0.006), 0.13, 0.026, s > 0 ? 'r' : 'l');   // door handles
      b.mirror(0.48, 1, halfWidth(GH, 0.48, 1.04), s, { w: 0.17 });
    }
    // front: a large trapezoid lower grille, a thin upper slot, the lower lip, all on the flat nose cap
    const fx = HL + 0.004, g = [0.46,0.62,0.4];
    const fq = (x, yb, yt, zb, zt, tile) => b.quad([x, yb, zb], [x, yb, -zb], [x, yt, -zt], [x, yt, zt], tile);   // wider at the top
    fq(fx, 0.31, 0.31 + 0.20, g[0], g[1], 'grille');
    fq(fx, 0.31 + 0.25, 0.31 + 0.29, g[2] + 0.12, g[2] + 0.12, 'grille');
    b.box(HL - 0.012, 0.235, 0, 0.05, 0.04, 1.22, '#ffffff', 'trim', { b: null });        // bumper lip
    // tail lights, the rear half: on the flat tail out to its edge, where the side half above takes over
    for (const s of [1, -1]) {
      const q = (z, y) => [-HL - 0.004, y, s * z];
      if (s > 0) b.quad(q(0.30, 0.805), q(0.757, 0.80), q(0.739, 0.88), q(0.30, 0.90), 'tail');
      else b.quad(q(0.757, 0.80), q(0.30, 0.805), q(0.30, 0.90), q(0.739, 0.88), 'tail');
    }
    b.decal('plate', -HL - 0.003, 0.67, 0, 0.34, 0.17, 'b');
    b.quad([-HL - 0.003, 0.432, -0.56], [-HL - 0.003, 0.432, 0.56], [-HL - 0.003, 0.50, 0.70], [-HL - 0.003, 0.50, -0.70], 'trim');   // the bumper's black lower edge
    b.roofLip(RINGS, S, -2.28, 0.10, 6, { drop: -0.02, t: 0.045 });   // the deck lid's lip, rising from the lid itself to end 2 cm proud of it
  }

  AUS.carDesigns['sedan-mid'] = {
    name: 'Midsize sedan', class: 'sedan',
    dims: { L, W, H, wheelbase: WB, track: TRACK, tire: 2 * R, ground: 0.145 },
    paints: null,
    build: body,
    low(b) {
      b.prism([[-HL, 0.36], [HL, 0.30], [HL, 0.64], [2.3, 0.78], [1.19, 1.03], [-1.4, 1.0], [-2.0, 1.11], [-2.38, 1.115], [-HL, 0.97]], -0.9, 0.9, '#ffffff', 'paint', [['under']]);
      // the glasshouse in two: the C pillars and rear window, then the side glass, windshield and roof
      b.prism([[-2.0, 1.11], [-1.37, 0.99], [-1.37, 1.35]], -0.72, 0.72, '#ffffff', 'paint', [null, null, ['glass']]);
      b.prism([[-1.37, 0.99], [0.82, 0.99], [0.27, 1.39], [-0.1, 1.445], [-1.0, 1.405], [-1.37, 1.35]], -0.72, 0.72, '#ffffff', 'glass', [null, ['glassF'], ['paint'], ['paint'], ['paint'], null]);
      for (const x of [XF, XR]) for (const z of [1, -1]) b.carWheel(x, z * (TRACK / 2 + 0.11), R, TW, 'rim5', 6);
    },
    sources: 'Toyota Camry 2018 to 2024 (XV70), US model. Published: length 4,885 mm, width 1,840, height 1,445, wheelbase 2,825, front track 1,590, ground clearance about 145 mm, tires 215/55R17 to 235/45R18 (Toyota US specification sheet; checked against the English Wikipedia infobox on 23 December 2026: wheelbase 111.2 in, length 192.1 to 193.3 in, width 72.4 in, height 56.88 in). Side profile measured from Wikimedia Commons "Moscow, Toyota Camry (XV70), Aug 2025 01.jpg" (Alex Zelenko, CC BY-SA), scaled by wheelbase and length; width and tumblehome from the front views on Commons "Moscow, Toyota Camry (XV70) grey-black taxi, Nov 2026 02.jpg".',
  };
})();
