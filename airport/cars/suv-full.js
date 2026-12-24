/* Full-size SUV: a body-on-frame, three-row wagon with a tall flat hood and a big bar grille.
   Reference: Chevrolet Tahoe, 5th generation (2021 on). Measured from published dimensions and photographs. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  // published: length 5.352 m, width 2.060 m (no mirrors), height 1.923 m (with roof rails), wheelbase 3.071 m,
  // track about 1.74 m, tire 275/60R20 (0.84 m), ground clearance 0.20 m
  const L = 5.352, W = 2.060, H = 1.923, WB = 3.071, TRACK = 1.745, TIRE = 0.83, R = TIRE / 2;
  const XF = 1.73, XR = XF - WB;              // axles: front overhang 0.95 m, rear 1.33 m (from the side photograph)
  const X0 = -L / 2, X1 = L / 2;
  const lerp = (tab, x) => {
    if (x <= tab[0][0]) return tab[0][1];
    for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, v0] = tab[i - 1], [x1, v1] = tab[i]; return v0 + ((v1 - v0) * (x - x0)) / (x1 - x0); }
    return tab[tab.length - 1][1];
  };
  // the body's lower edge: the arches are the bumps over each wheel
  const arch = (xw) => [180, 157.5, 135, 112.5, 90, 67.5, 45, 22.5, 0].map((d) => { const t = (d * Math.PI) / 180; return [xw + 0.48 * Math.cos(t), 0.40 + 0.53 * Math.pow(Math.sin(t), 0.9)]; });
  const BOTTOM = [[-2.676, 0.62], [-2.62, 0.44], [-2.3, 0.40], ...arch(XR), [-0.3, 0.40], [0.4, 0.40], ...arch(XF), [2.35, 0.36], [2.6, 0.34], [2.676, 0.50]];
  const TOP = [[-2.676, 1.40], [-2.45, 1.46], [-2.0, 1.47], [-1.2, 1.44], [0.0, 1.39], [0.87, 1.39], [1.45, 1.40], [2.14, 1.29], [2.55, 1.22], [2.676, 1.16]];
  const HALF = [[-2.676, 0.90], [-2.6, 0.97], [-2.4, 1.02], [-2.0, 1.030], [2.0, 1.030], [2.4, 1.01], [2.6, 0.97], [2.676, 0.90]];
  // The body's section is boxy (squareness 8): its side runs nearly upright to a crease at section index 6, the
  // beltline, and the glass starts on that crease. A rounder section (5) put the beltline on a dome, and the glass
  // house sat on top of it like a cargo box, narrower than the body with a ledge all round.
  const S = 8, KB = 6;
  const bodyRings = () => BOTTOM.map(([x, y0]) => {
    const y1 = lerp(TOP, x), w = lerp(HALF, x);
    return { x, y0, y1, w, wt: w - 0.05, yw: Math.max(y0 + 0.08, Math.min(0.98, y1 - 0.2)), e: 8 };
  });
  // The glass house: its stations rear to front with the roof height at each, then the windshield's base. Each ring's
  // widest point is the body's crease there, so the glass rises out of the body's side with no ledge.
  const GS = 6, GE = 8;
  const ROOF = [[-2.25, 1.89], [-1.82, 1.905], [-1.25, 1.925], [-0.97, 1.925], [-0.14, 1.925], [0.08, 1.925], [0.43, 1.92]];
  const PILLARS = [[-1.25, -0.97], [-0.14, 0.08]];   // the C and B pillars; the A pillar is a strip, the D pillar the rear
  const XW = 1.33;                                   // the windshield's base, at the cowl
  // The rear window is one flat pane leaning forward, through the roof's rear edge and the measured outline's
  // (-2.36, 1.72). A shell can only close to a line, and its rear window bulged like a pillow; this is drawn flat.
  const XA = -2.25, YA = 1.89, LEAN = 0.622, plane = (y) => XA - (YA - y) * LEAN;
  const glassRings = (K, body) => {
    const at = (x, y1, wt) => { const c = K.surface(body, S, x, KB); return { x, y0: c[1] - 0.05, yw: c[1] - 0.003, y1, w: c[2] + 0.004, wt: c[2] + 0.004 - wt, e: GE }; };
    const rings = ROOF.map(([x, y]) => at(x, y, 0.13));
    rings.push(at(XW, K.ringAt(body, XW).y1 - 0.006, 0.126));   // the windshield's base follows the body's top, just inside it
    return rings;
  };
  // the rear window's outline: the glass house's section where the leaning pane meets the body's crease
  const rearRing = (K, body, A) => {
    let x = plane(A.yw);
    for (let i = 0; i < 8; i++) x = plane(K.surface(body, S, x, KB)[1] - 0.003);
    const c = K.surface(body, S, x, KB), w = c[2] + 0.004;
    return { x, y0: c[1] - 0.05, yw: c[1] - 0.003, y1: A.y1, w, wt: A.wt - (A.w - w), e: GE };
  };
  // small vector help, and a quad wound to face along `out` (the corners bottom, bottom, top, top)
  const sub = (a, c) => [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
  const q4 = (b, p, tile, out) => {
    const u = sub(p[1], p[0]), v = sub(p[2], p[0]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) p = [p[1], p[0], p[3], p[2]];
    b.quad(p[0], p[1], p[2], p[3], tile, '#ffffff');
  };
  // a shell's own faceted half width at station x and height y: its faces, not the smooth curve through their corners
  const flatHW = (K, rings, sides, x, y) => {
    let a = K.surface(rings, sides, x, 0);
    for (let k = 1; k <= sides; k++) { const p = K.surface(rings, sides, x, k); if (y <= p[1]) return a[2] + (p[2] - a[2]) * Math.max(0, Math.min(1, (y - a[1]) / (p[1] - a[1] || 1))); a = p; }
    return a[2];
  };

  AUS.carDesigns['suv-full'] = {
    name: 'Full-size SUV', class: 'suv',
    dims: { L, W, H, wheelbase: WB, track: TRACK, tire: TIRE, ground: 0.20 },
    build(b) {
      const K = AUS.carKit, body = bodyRings();
      // the caps in paintTwo, one even tone: the paint tile's gradient fanned out from the middle in streaks
      b.shell(body, { sides: S, caps: true, capTile: 'paintTwo', tile: (x, y, side, i, k) => {
        if ((x > 2.3 || x < -2.45) && y < 0.62) return 'trim';           // the bumpers' lower fascia
        if (k < 3) return 'paintLow';                                    // the lower doors
        return 'paint';
      } });
      for (const x of [XF, XR]) b.wheelWell(x, R + 0.115, 1.0, 0.34);
      // patches laid on the body's own faces: on its side between stations and heights, and on an end cap
      const sidePatch = (x0, x1, y0, y1, tile, s, nx = 1, ny = 1) => {
        const P = (x, y) => [x, y, s * (flatHW(K, body, S, x, y) + 0.004)];
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
          const xa = x0 + ((x1 - x0) * i) / nx, xb = x0 + ((x1 - x0) * (i + 1)) / nx, ya = y0 + ((y1 - y0) * j) / ny, yb = y0 + ((y1 - y0) * (j + 1)) / ny;
          q4(b, [P(xa, ya), P(xb, ya), P(xb, yb), P(xa, yb)], tile, [0, 0, s]);
        }
      };
      const capQuad = (dir, ya, yb, zIn, zOut, tile, off) => {   // 'edge': out to the cap's own outline on zIn's side; '-edge': the left one
        const xc = dir > 0 ? X1 : X0, X = xc + dir * off, E = (y) => flatHW(K, body, S, xc, y) - 0.008;
        const z = (v, y) => (v === 'edge' ? (typeof zIn === 'number' ? Math.sign(zIn) : 1) * E(y) : v === '-edge' ? -E(y) : v);
        q4(b, [[X, ya, z(zIn, ya)], [X, ya, z(zOut, ya)], [X, yb, z(zOut, yb)], [X, yb, z(zIn, yb)]], tile, [dir, 0, 0]);
      };
      // the glass house
      const gh = glassRings(K, body);
      b.shell(gh, { sides: GS, tile: (x, y, side, i, k) => {
        if (k < 3) return 'paint';                                       // below the beltline, inside the body
        if (x > 0.43) return k === 3 ? 'glass' : 'glassF';               // the windshield; the front door glass runs up its side
        if (k > 3) return 'paint';                                       // the roof
        return PILLARS.some(([a, c]) => x > a && x < c) ? 'paint' : 'glass';
      } });
      // the rear: D pillars from the last ring back to the leaning pane, the pane's frame, the glass on it
      const A = gh[0], Rr = rearRing(K, body, A);
      const ap = (k, s) => { const p = K.section(A, k, GS); return [A.x, p[1], p[2] * s]; };
      const rp = (k, s) => { const p = K.section(Rr, k, GS); return [plane(p[1]), p[1], p[2] * s]; };
      for (const s of [1, -1]) for (let k = 3; k < GS; k++) q4(b, [rp(k, s), ap(k, s), ap(k + 1, s), rp(k + 1, s)], 'paint', [-0.3, k - 3, s]);
      const back = [-1, LEAN, 0];
      for (let k = 3; k < GS; k++) q4(b, [rp(k, -1), rp(k, 1), rp(k + 1, 1), rp(k + 1, -1)], 'paint', back);
      {
        const r3 = K.section(Rr, 3, GS), r4 = K.section(Rr, 4, GS), hw = (y) => r3[2] + ((r4[2] - r3[2]) * (y - r3[1])) / (r4[1] - r3[1]) - 0.07;
        const nl = Math.hypot(1, LEAN), lift = (p) => [p[0] - 0.004 / nl, p[1] + (0.004 * LEAN) / nl, p[2]];
        const g = (y, s) => lift([plane(y), y, s * hw(y)]);
        q4(b, [g(1.45, -1), g(1.45, 1), g(1.79, 1), g(1.79, -1)], 'glass', back);
      }
      // wheels
      for (const x of [XF, XR]) for (const z of [1, -1]) b.carWheel(x, z * (TRACK / 2 + 0.135), R, 0.27, 'rim5');
      for (const s of [1, -1]) {
        // running boards between the arches, on two brackets each up into the rocker
        b.box(0.19, 0.33, s * 0.995, 1.96, 0.06, 0.13, '#ffffff', 'trim');
        for (const x of [-0.45, 0.85]) b.box(x, 0.405, s * 0.915, 0.07, 0.11, 0.05, '#ffffff', 'trim', { t: null, u: null });
        // roof rails along the roof's shoulder crease, the A pillar along the windshield's edge
        b.roofRail(gh, GS, -2.10, 0.28, 5, s, { h: 0.02, r: 0.014, n: 5 });
        b.shellPatch(gh, GS, 0.47, XW - 0.03, 3.82, 4.18, 'paint', s, { nx: 3, nk: 2 });
        // mirrors on stalks, where the front door glass meets the beltline
        b.mirror(0.93, 1.44, flatHW(K, gh, GS, 0.93, 1.395), s, { w: 0.2, h: 0.18, d: 0.15 });
        // door seams on the body's faces, from the rocker to the beltline crease
        for (const x of [1.20, 0.01, -1.11]) b.shellPatch(body, S, x - 0.012, x + 0.012, 2, KB, 'under', s, { nx: 1, nk: 4, lift: 0.003 });
        // headlamps across the nose's top corners, wrapping onto the fender (the corner's own face, index 4 to 5, so
        // the wrap lies flat on it); the side marker at the bumper's corner, split at the body's ring there
        capQuad(1, 0.965, 1.112, s * 0.50, 'edge', 'head', 0.006);
        b.shellPatch(body, S, 2.60, X1, 4, 5, 'head', s, { nx: 1, nk: 1 });
        b.decal('amber', X1 + 0.004, 0.72, s * 0.80, 0.07, 0.05, 'f');
        sidePatch(2.29, 2.41, 0.74, 0.80, 'amber', s, 2, 1);
        // tall tail lamps at the tail's corners, wrapping onto the side the same way
        capQuad(-1, 0.95, 1.31, s * 0.70, 'edge', 'tail', 0.006);
        b.shellPatch(body, S, X0, -2.62, 4, 5, 'tail', s, { nx: 1, nk: 1 });
        // door handles on the body's face
        for (const x of [0.30, -0.55]) b.box(x, 1.20, s * (flatHW(K, body, S, x, 1.20) + 0.004), 0.2, 0.035, 0.02, '#ffffff', 'chrome', { [s > 0 ? 'l' : 'r']: null });
      }
      // the roof spoiler, carried on from the roof's rear edge over the rear window
      b.roofLip(gh, GS, XA, 0.12, 4, { drop: 0.02, t: 0.03 });
      // the grille: a dark surround with the bars inside it, between the headlamps; the lower intake below
      b.decal('trim', X1 + 0.003, 0.88, 0, 1.04, 0.48, 'f');
      b.decal('grilleBar', X1 + 0.006, 0.88, 0, 0.96, 0.40, 'f');
      b.decal('grille', X1 + 0.003, 0.585, 0, 0.84, 0.07, 'f');
      // the rear: the plate, and the bumper's top band across the tail
      b.decal('plate', X0 - 0.004, 0.80, 0, 0.36, 0.18, 'b');
      capQuad(-1, 0.635, 0.70, '-edge', 'edge', 'trim', 0.004);
    },
    low(b) {
      // the body: the side outline pushed across, every face drawn (the bottom dark, the rest paint)
      const top = [[-2.676, 1.40], [-2.45, 1.46], [-1.2, 1.44], [0.87, 1.39], [1.45, 1.40], [2.14, 1.29], [2.676, 1.16]];
      b.prism([[X0, 0.50], [X1, 0.50], ...top.slice().reverse()], -0.99, 0.99, '#ffffff', 'paint', [['under']]);
      // the glass house: the same leaning rear pane and windshield as the detailed build, its sides leaning in
      const zf = (y) => 0.965 - ((0.965 - 0.70) * (y - 1.37)) / (1.92 - 1.37);
      const out = [[plane(1.38), 1.38], [XW, 1.37], [0.43, 1.92], [XA, YA]];   // rear base, windshield base, its top, the roof's rear edge
      const P = (i, s) => [out[i][0], out[i][1], s * zf(out[i][1])];
      for (const s of [1, -1]) q4(b, [P(0, s), P(1, s), P(2, s), P(3, s)], 'glass', [0, 0, s]);
      q4(b, [P(1, 1), P(1, -1), P(2, -1), P(2, 1)], 'glassF', [1, 1, 0]);
      q4(b, [P(2, 1), P(2, -1), P(3, -1), P(3, 1)], 'paint', [0, 1, 0]);
      q4(b, [P(0, -1), P(0, 1), P(3, 1), P(3, -1)], 'glass', [-1, LEAN, 0]);
      b.decal('grilleBar', X1 + 0.004, 0.88, 0, 1.0, 0.40, 'f');
      for (const s of [1, -1]) { b.decal('head', X1 + 0.004, 1.04, s * 0.70, 0.30, 0.12, 'f'); b.decal('tail', X0 - 0.004, 1.13, s * 0.80, 0.16, 0.36, 'b'); }
      for (const x of [XF, XR]) for (const z of [1, -1]) b.carWheel(x, z * (TRACK / 2 + 0.135), R, 0.27, 'rim5', 6);
    },
    sources: 'Chevrolet Tahoe 5th generation (2021 on), English Wikipedia infobox (fetched through the API): wheelbase 120.9 in (3,071 mm), length 210.7 in (5,352 mm), width 81.1 in (2,060 mm), height 75.7 in (1,923 mm). Track about 1.745 m, 275/60R20 tires (0.83 m) and ground clearance about 0.20 m are not in the infobox: estimates. Side outline, hood, beltline, roof, window layout, arches and overhangs measured from the Wikimedia Commons photograph "Moscow, Chevrolet Tahoe (GMTT1UC) May 2026 02.jpg" (square side view, scaled from the wheel diameter), cross-checked with "2021 Chevy Tahoe.jpg" and "Chevrolet Tahoe (GMTT1XX) High Country IMG 3255.jpg".',
  };
})();
