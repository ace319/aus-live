/* Compact sedan: a Corolla-sized car. Measured, not remembered: see `sources`. Meters, +x forward, +y up, +z right. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  const L = 4.64, W = 1.78, H = 1.435, WB = 2.70, TRACK = 1.53, R = 0.316, TW = 0.205;
  const XF = 1.35, XR = -1.35;   // axle positions
  const HL = L / 2;
  // piecewise-linear lookup in a table of [x, value]
  const lerp = (tab, x) => { if (x <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, v0] = tab[i - 1], [x1, v1] = tab[i]; return v0 + ((v1 - v0) * (x - x0)) / (x1 - x0); } return tab[tab.length - 1][1]; };
  // the bottom edge, rear to front. Each arch is seven rings round the wheel.
  const arch = (xw, top) => [[-0.42, 0.22], [-0.36, 0.43], [-0.25, top - 0.10], [0, top], [0.25, top - 0.10], [0.36, 0.43], [0.42, 0.22]].map(([dx, y]) => [xw + dx, y]);
  const BOTTOM = [[-HL, 0.36], [-2.26, 0.27], [-1.95, 0.25], ...arch(XR, 0.66), [-0.6, 0.20], [0.6, 0.20], ...arch(XF, 0.66), [1.95, 0.22], [2.26, 0.23], [HL, 0.28]];
  // the top of the body on the centerline: trunk, belt, cowl, hood
  const TOP = [[-HL, 0.94], [-2.28, 0.99], [-2.1, 1.0], [-1.8, 0.995], [-1.4, 0.97], [-0.9, 0.95], [0.6, 0.95], [1.0, 1.03], [1.35, 0.99], [1.79, 0.905], [2.15, 0.82], [2.28, 0.74], [HL, 0.66]];
  const HALF = [[-HL, 0.76], [-2.2, 0.85], [-1.9, 0.875], [-1.3, 0.89], [1.3, 0.89], [1.9, 0.88], [2.2, 0.85], [HL, 0.78]];
  // the greenhouse: first and last rings close to a line (rear window base, windshield base). Both bases sit on
  // the body: the windshield's is narrower and dips at its ends to follow the cowl, so its corners do not hang
  // over the fenders, and the rear window's is a little lower, so it meets the deck instead of standing on it
  const GH = [
    { x: -1.92, y0: 0.98, y1: 0.995, w: 0.62, wt: 0.54 }, { x: -1.62, y0: 0.99, y1: 1.15, w: 0.72, wt: 0.56 }, { x: -1.37, y0: 0.96, y1: 1.25, w: 0.78, wt: 0.62 },
    { x: -1.05, y0: 0.95, y1: 1.36 }, { x: -0.6, y0: 0.95, y1: 1.415 }, { x: -0.30, y0: 0.95, y1: 1.43 }, { x: -0.20, y0: 0.95, y1: 1.43 }, { x: 0.0, y0: 0.95, y1: 1.435 },
    { x: 0.37, y0: 0.95, y1: 1.38 }, { x: 0.68, y0: 0.96, y1: 1.2 }, { x: 1.0, y0: 0.99, y1: 1.03, w: 0.74, wt: 0.66 },
  ].map((r) => Object.assign({ yw: r.y0 + 0.004, w: 0.80, wt: 0.62, e: 3.5 }, r));

  const S = 8;   // sides per half section of the body shell
  const ringAt = (x) => { const y0 = lerp(BOTTOM, x), y1 = lerp(TOP, x), w = lerp(HALF, x); return { x, y0, y1, w, wt: w - (x < -2.0 ? 0.05 : 0.10), yw: Math.max(y0 + 0.06, Math.min(0.62, (y0 + y1) / 2 + 0.08)), e: x < -2.0 ? 6 : x > 2.2 ? 5.5 : 4.6 }; };
  const RINGS = BOTTOM.map(([x]) => ringAt(x));
  const { halfWidth } = AUS.carKit;

  function body(b) {
    b.shell(RINGS, { sides: S, caps: true, tile: (x, y, side, i, k) => (k < 3 ? 'paintLow' : 'paint') });
    for (const x of [XF, XR]) b.wheelWell(x, R + 0.06, 0.86, 0.34);
    // glasshouse faces by ring gap i (0 at the rear window's base, 9 at the windshield's) and section index k
    // (4 the sill, 8 the roof's center line)
    b.shell(GH, { sides: 8, tile: (x, y, side, i, k) => {
      if (k < 4) return 'paint';                                                   // the floor, inside the body
      if (k >= 6) return i <= 2 || i >= 8 ? 'glassF' : 'paint';                    // rear window and windshield, one pane each; the roof
      if (i <= 1 || (i === 2 && k === 5) || (i >= 8 && k === 5)) return 'paint';   // C pillar, A pillar
      if (i === 9 || i === 5) return 'trim';                                       // the black sail under the mirror, the B pillar
      return 'glass';                                                              // side windows; the small quarter window is i 2, k 4
    } });
    for (const x of [XF, XR]) for (const z of [1, -1]) b.carWheel(x, z * (TRACK / 2 + 0.11), R, TW, 'rim5');
    // Every patch's grid falls on the body's ring stations (2.26, 1.95, -2.26) and on whole section indices, so it
    // follows the surface: a patch that spans a crease cuts a chord under it and shows only in pieces
    const sp = (x0, x1, k0, k1, tile, side, o) => b.shellPatch(RINGS, S, x0, x1, k0, k1, tile, side, o);
    for (const s of [1, -1]) {
      sp(1.77, HL - 0.002, 4.3, 5.7, 'head', s, { nx: 9, nk: 2, lift: 0.006 });     // slim headlights swept back onto the fender
      sp(2.08, HL - 0.005, 2.2, 3.4, 'grille', s, { nx: 4, nk: 3, lift: 0.006 });    // corner intakes
      sp(-HL + 0.002, -2.095, 4.5, 6.0, 'tail', s, { nx: 4, nk: 3, lift: 0.006 });   // tail lights wrap the corner
      sp(-HL + 0.005, -2.15, 1, 3, 'trim', s, { nx: 3, nk: 2, lift: 0.006 });        // rear bumper lower corner
      for (const x of [0.9, -0.24, -1.23]) sp(x, x + 0.014, 2, 6, 'under', s, { nx: 1, nk: 4, lift: 0.005 });   // door seams
      for (const x of [-0.06, -1]) b.decal('trim', x, 0.85, s * (halfWidth(RINGS, x, 0.85) + 0.006), 0.13, 0.026, s > 0 ? 'r' : 'l');   // door handles
      b.mirror(0.66, 0.99, halfWidth(GH, 0.66, 1.03), s, { w: 0.17 });
    }
    // a quad on the right half of an end face, wound for outside, and its mirror on the left
    const pair = (p, tile) => { b.quad(p[0], p[1], p[2], p[3], tile); const m = p.map(([x, y, z]) => [x, y, -z]); b.quad(m[1], m[0], m[3], m[2], tile); };
    const at = (x, k) => AUS.carKit.surface(RINGS, S, x, k);
    // front: a large trapezoid lower grille, a thin upper slot, the lower lip, all on the flat nose cap
    const fx = HL + 0.004, g = [0.46,0.58,0.38];
    const fq = (x, yb, yt, zb, zt, tile) => b.quad([x, yb, zb], [x, yb, -zb], [x, yt, -zt], [x, yt, zt], tile);   // wider at the top
    fq(fx, 0.29, 0.29 + 0.20, g[0], g[1], 'grille');
    fq(fx, 0.29 + 0.25, 0.29 + 0.29, g[2] + 0.12, g[2] + 0.12, 'grille');
    { const lo = at(HL, 4.3), hi = at(HL, 5.7), x = HL + 0.005; pair([[x, lo[1], lo[2]], [x, 0.56, 0.50], [x, 0.62, 0.50], [x, hi[1], hi[2]]], 'head'); }   // the headlights carried round onto the nose, to the upper slot
    b.box(HL - 0.03, 0.272, 0, 0.05, 0.04, 1.0, '#ffffff', 'trim', { b: null });   // the lower lip, its top inside the bumper so it does not hang below it
    // rear: tail lights that meet the corner patch at the face's own edge, the black lower bumper, its top line
    const xb = -HL - 0.004;
    { const lo = at(-HL, 4.5), hi = at(-HL, 6); pair([[xb, lo[1], 0.34], [xb, lo[1], lo[2]], [xb, hi[1], hi[2]], [xb, hi[1], 0.34]], 'tail'); }
    { const k = [0, 1, 2, 3].map((n) => at(-HL, n)), yt = k[3][1]; for (let n = 0; n < 3; n++) pair([[xb, k[n][1], k[n][2]], [xb, k[n + 1][1], k[n + 1][2]], [xb, yt, k[n + 1][2]], [xb, yt, k[n][2]]], 'trim'); }
    { const y = 0.70, z = halfWidth(RINGS, -HL, y) - 0.004; b.quad([xb, y, -z], [xb, y, z], [xb, y + 0.012, z], [xb, y + 0.012, -z], 'under'); }
    b.decal('plate', -HL - 0.003, 0.55, 0, 0.34, 0.17, 'b');
    b.box(-HL + 0.09, 1.005, 0, 0.10, 0.028, 1.08, '#ffffff', 'paint', { u: null });  // the lip of the deck lid
  }

  AUS.carDesigns['sedan-compact'] = {
    name: 'Compact sedan', class: 'sedan',
    dims: { L, W, H, wheelbase: WB, track: TRACK, tire: 2 * R, ground: 0.135 },
    paints: null,
    build: body,
    low(b) {
      b.prism([[-HL, 0.34], [2.3, 0.25], [HL, 0.30], [HL, 0.66], [2.15, 0.82], [1.0, 1.03], [-1.4, 0.97], [-2.1, 1.0], [-HL, 0.94]], -0.89, 0.89, '#ffffff', 'paint', [['under']]);
      // the glasshouse, its rear window one face from the roof to the deck, and a paint wedge over its sides for the C pillar
      b.prism([[-1.92, 0.985], [-1.37, 0.96], [1.0, 1.03], [0.37, 1.38], [0.0, 1.435], [-1.05, 1.36]], -0.70, 0.70, '#ffffff', 'glass', [null, null, ['glassF'], ['paint'], ['paint'], ['glassF']]);
      b.prism([[-1.92, 0.985], [-1.37, 0.96], [-1.37, 1.222]], -0.705, 0.705, '#ffffff', 'paint', [null, null, null]);
      for (const x of [XF, XR]) for (const z of [1, -1]) b.carWheel(x, z * (TRACK / 2 + 0.11), R, TW, 'rim5', 6);
    },
    sources: 'Toyota Corolla sedan 2020 to 2024 (E210), US model. Published: length 4,640 mm (182.7 in), width 1,780 (70.1 in), height 1,435 (56.5 in), wheelbase 2,700 (106.3 in), track about 1,530, tires 205/55R16, ground clearance about 135 mm (Toyota US specification sheet; checked against the English Wikipedia infobox on 23 December 2026: sedan wheelbase 2,700 mm, length 4,630 to 4,635 mm, width 1,780 mm, height 1,435 to 1,455 mm). Side profile measured from Wikimedia Commons "Lateral Toyota Corolla Hybrid CRI 10 2021 1613.jpg" (Mariordo, CC BY-SA), scaled by wheelbase; overhangs set to the published length because the photograph is slightly oblique. Detail from "2020 Toyota Corolla LE sedan.jpg" and the Corolla Altis photographs on Commons.',
  };
})();
