/* Full-size crew-cab pickup, short (5.5 ft) bed. Reference: 2021 on, SuperCrew 5.5 ft box.
   Axes: +x forward, origin under the middle of the length. Axles are not centered (the cab sits forward). */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  const L = 5.885, W = 2.029, H = 1.945, WB = 3.693, TRACK = 1.75, R = 0.415, TW = 0.27;
  const XF = 1.96, XR = XF - WB;               // front and rear axle (front overhang about 0.98 m, rear about 1.22 m)
  const XN = L / 2, XT = -L / 2;               // nose and tail
  const XC = -1.08;                            // the cab's back wall, the bed's front wall
  const HW = W / 2;                            // half width at the fenders
  const RAIL = 1.37, FLOOR = 0.87, BELT = 1.39, ROOF = 1.955;
  const lerp = (tab, x) => { for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, v0] = tab[i - 1], [x1, v1] = tab[i]; return v0 + ((v1 - v0) * (x - x0)) / (x1 - x0); } return tab[tab.length - 1][1]; };
  // a wheel arch as seven points: [dx, y] about the axle (flared opening, top 0.98 m)
  const ARCH = [[-0.60, 0.33], [-0.58, 0.40], [-0.46, 0.673], [-0.33, 0.825], [-0.17, 0.912], [0, 0.94], [0.17, 0.912], [0.33, 0.825], [0.46, 0.673], [0.58, 0.40], [0.60, 0.33]];
  const arch = (xw) => ARCH.map(([dx, y]) => [xw + dx, y]);

  AUS.carDesigns['pickup-full'] = {
    name: 'Full-size pickup', class: 'pickup',
    dims: { L, W, H, wheelbase: WB, track: TRACK, tire: 2 * R, ground: 0.21 },
    build(b) {
      // ---- the nose and the cab's lower body: bumper to the cab's back wall, top at the hood then the beltline
      // The section is square-shouldered (widest 0.17 m under the top, e 6), so the doors stand upright to the
      // beltline and the nose is blunt. Under the greenhouse the top runs 2 cm over BELT: the greenhouse's foot is
      // buried in it and the glass comes out of the shoulder at about 1.38 m, with no ledge.
      const bottom = [[XN, 0.46], [XN - 0.1, 0.40], [XN - 0.25, 0.37], ...arch(XF), [1.0, 0.33], [0.2, 0.32], [-0.6, 0.32], [XC, 0.34]];
      const top = [[XC, BELT + 0.02], [0.7, BELT + 0.02], [0.95, 1.41], [1.2, 1.37], [2.0, 1.33], [2.7, 1.32], [2.84, 1.32], [2.92, 1.30], [XN, 1.22]];
      const half = [[XC, HW - 0.014], [2.0, HW], [2.8, HW - 0.03], [XN, HW - 0.08]];
      const wtab = [[XC, 0.96], [0.9, 0.96], [1.3, 0.90], [2.8, 0.88], [XN, 0.85]];
      const A = bottom.sort((a, c) => a[0] - c[0]).map(([x, y0]) => { const y1 = lerp(top, x); return { x, y0, y1, w: lerp(half, x), wt: lerp(wtab, x), yw: Math.max(y0 + 0.08, y1 - 0.17), e: 6 }; });
      // capTile trim: the nose's front face is the grille's dark surround, and the cap at XC is the bed's dark front wall
      b.shell(A, { sides: 10, caps: true, capTile: 'trim', tile: (x, y, side, i, k) => {
        if (x > 2.72 && y < 0.68) return 'trim';           // the front valance
        return k < 2 ? 'paintLow' : 'paint';
      } });
      // ---- the greenhouse: ring 0 is the cab's back wall, the last ring closes to a line (the windshield's foot).
      // Its foot (GB) is buried 8 cm in the body's shoulder, so it grows out of the body instead of sitting on it
      const GB = BELT - 0.09;
      const G = [
        [-1.05, 1.44, GB], [-1.00, 1.90], [-0.92, 1.945], [-0.82, ROOF], [-0.10, ROOF + 0.005], [0.0, ROOF + 0.005], [0.12, ROOF + 0.003],
        [0.27, 1.945], [0.52, 1.79], [0.75, 1.62], [0.95, 1.48], [1.10, 1.38, 1.38],
      ].map(([x, y1, y0]) => ({ x, y1, y0: y0 || GB, yw: (y0 || GB) + 0.001, w: 0.935, wt: 0.80, e: 4 }));
      b.shell(G, { sides: 10, tile: (x, y, side, i, k) => {
        if (i === G.length - 2 || x > 0.3) { if (k >= 8) return 'glassF'; if (k === 7) return 'paint'; return k >= 5 ? 'glass' : 'paint'; }
        if (i === 0) return 'paint';                                   // the cab's back wall: its window is laid on it below
        if (k >= 8) return 'paint';                                    // the roof
        if (Math.abs(x + 0.05) < 0.1 || x < -0.88) return 'paint';     // B and C pillars
        return k >= 5 ? 'glass' : 'paint';
      } });
      // the rear window: one flat pane on the back wall (which leans 5 cm forward over its height), 6 mm off it
      b.quad([-1.052, 1.48, -0.66], [-1.052, 1.48, 0.66], [-1.015, 1.81, 0.55], [-1.015, 1.81, -0.55], 'glass');
      // ---- the bed: a floor, a frame under it, two side walls with the rear arch, the tailgate and a step bumper
      b.box((XC + XT + 0.06) / 2, FLOOR - 0.035, 0, XC - XT - 0.06, 0.07, 1.8, '#ffffff', 'under', { t: null, u: null, f: null, b: null });
      b.quad([XT + 0.06, FLOOR, -0.9], [XT + 0.06, FLOOR, 0.9], [XC, FLOOR, 0.9], [XC, FLOOR, -0.9], 'bed');   // the floor, its ribs running fore and aft
      b.box((XC + XT + 0.06) / 2, 0.62, 0, XC - XT - 0.1, 0.36, 1.1, '#ffffff', 'under', { u: ['under'] });
      const rear = arch(XR);
      const wall = [[XT + 0.06, 0.34], [XR - 0.62, 0.34], ...rear, [XC + 0.02, 0.34], [XC, RAIL], [XT + 0.06, RAIL]];
      b.prism(wall, 0.90, HW - 0.014, '#ffffff', 'paint', [], ['paint', 'bed']);
      b.prism(wall, -(HW - 0.014), -0.90, '#ffffff', 'paint', [], ['bed', 'paint']);
      b.box(XR, FLOOR + 0.07, 0.76, 1.0, 0.14, 0.28, '#ffffff', 'bed');    // the wheel wells inside the bed
      b.box(XR, FLOOR + 0.07, -0.76, 1.0, 0.14, 0.28, '#ffffff', 'bed');
      // tailgate: its foot meets the step bumper's top (they overlapped in one plane), lined on the inside like the bed
      b.box(XT + 0.03, 1.0, 0, 0.06, 0.77, W - 0.03, '#ffffff', 'paint', { u: null, f: ['bed'] });
      b.box(XT + 0.045, 0.53, 0, 0.09, 0.17, W - 0.06, '#ffffff', 'trim', { u: null });      // the rear step bumper
      b.box(XT + 0.04, 0.40, 0, 0.08, 0.12, 1.5, '#ffffff', 'trim');
      // ---- wheels, liners, running boards
      const HWF = AUS.carKit.halfWidth;
      b.wheelWell(XF, 0.52, 0.99, 0.33); b.wheelWell(XR, 0.52, 0.99, 0.33);
      for (const x of [XF, XR]) for (const z of [1, -1]) b.carWheel(x, z * 0.99, R, TW, 'rimT');
      // running boards: from 2 cm inside the rocker (where the body tucks under at the board's top) out to 1.025
      const RBi = HWF(A, -0.2, 0.435) - 0.02, RBo = 1.025;
      for (const s of [1, -1]) b.box(-0.2, 0.40, s * (RBi + RBo) / 2, 1.9, 0.07, RBo - RBi, '#ffffff', 'trim');
      // ---- grille: the bars on the nose's dark face, in a chrome frame standing 1.5 cm proud
      b.decal('grilleBar', XN + 0.004, 0.955, 0, 1.04, 0.39, 'f');
      const frame = (cy, cz, sy, sz) => b.box(XN + 0.0025, cy, cz, 0.025, sy, sz, '#ffffff', 'chrome', { b: null });
      frame(1.17, 0, 0.04, 1.12); frame(0.74, 0, 0.04, 1.12); frame(0.955, 0.54, 0.39, 0.04); frame(0.955, -0.54, 0.39, 0.04);
      for (const s of [1, -1]) {
        // headlights: a pane on the front face that follows the nose's outline to its corner, then a pane wrapped onto
        // the fender at the same heights (the nose's k lines climb with the hood, so shellPatch would slant)
        const hz = (y) => HWF(A, XN, y) - 0.012;
        if (s > 0) b.quad([XN + 0.004, 1.04, hz(1.04)], [XN + 0.004, 1.04, 0.57], [XN + 0.004, 1.16, 0.57], [XN + 0.004, 1.16, hz(1.16)], 'head');
        else b.quad([XN + 0.004, 1.04, -0.57], [XN + 0.004, 1.04, -hz(1.04)], [XN + 0.004, 1.16, -hz(1.16)], [XN + 0.004, 1.16, -0.57], 'head');
        const hs = (x, y) => [x, y, s * (HWF(A, x, y) + 0.008)], xa = XN - 0.10, xb = XN - 0.003;
        if (s > 0) b.quad(hs(xa, 1.04), hs(xb, 1.04), hs(xb, 1.16), hs(xa, 1.16), 'head'); else b.quad(hs(xb, 1.04), hs(xa, 1.04), hs(xa, 1.16), hs(xb, 1.16), 'head');
        b.decal('drl', XN + 0.004, 0.55, s * 0.66, 0.2, 0.06, 'f');
        // tail lights: on the tailgate's corner and wrapped round the bed's side
        b.decal('tail', XT - 0.004, 1.18, s * 0.94, 0.12, 0.4, 'b');
        b.decal('tail', XT + 0.07, 1.18, s * (HW - 0.0095), 0.12, 0.4, s > 0 ? 'r' : 'l');
        b.mirror(0.86, 1.55, HWF(G, 0.86, 1.55 - 0.06), s, { w: 0.26, h: 0.2, d: 0.17 });
        // door seams (front edge, between the doors) and handles
        // one quad per face of the shell (nk 6 over k 2..8), so the seam does not cut under the shoulder at k 5
        for (const sx of [0.8, -0.04]) b.shellPatch(A, 10, sx, sx + 0.012, 2, 8, 'under', s, { nx: 1, nk: 6, lift: 0.005 });
        for (const hx2 of [0.1, -0.86]) b.box(hx2, 1.27, s * (HWF(A, hx2, 1.27) + 0.008), 0.15, 0.03, 0.03, '#ffffff', 'chrome');
      }
      // plates: a US plate is 0.305 by 0.152; the rear one on the step bumper's face (it stood 9 cm behind it)
      b.decal('plate', XN + 0.004, 0.55, 0, 0.31, 0.155, 'f'); b.decal('plate', XT - 0.004, 0.53, 0, 0.31, 0.155, 'b');
    },
    low(b) {
      const la = (xw) => [[-0.58, 0.34], [0, 0.95], [0.58, 0.34]].map(([dx, y]) => [xw + dx, y]);
      // the bottom faces are left out (never seen); the bed has its rear arch and an open, lined top
      b.prism([[XC, 0.34], ...la(XF), [XN, 0.46], [XN, 1.22], [1.1, 1.38], [XC, BELT]], -HW + 0.02, HW - 0.02, '#ffffff', 'paint', [null]);
      b.prism([[XT, 0.34], ...la(XR), [XC, 0.34], [XC, RAIL], [XT, RAIL]], -HW + 0.02, HW - 0.02, '#ffffff', 'paint', [null, undefined, undefined, null, null, ['bed']]);
      b.prism([[-1.03, BELT], [1.10, 1.38], [0.27, 1.945], [-0.98, 1.945]], -0.80, 0.80, '#ffffff', 'glass', [null, ['glassF'], ['paint'], ['glass']]);
      for (const x of [XF, XR]) for (const z of [1, -1]) b.carWheel(x, z * 0.99, R, TW, 'rimT', 6);
    },
    sources: 'Ford F-150, 14th generation (2021 on), SuperCrew with the 5.5 ft box. Infobox of Wikipedia "Ford F-Series (fourteenth generation)" (fetched via the API): SuperCrew wheelbase 145.4 in (3693 mm), length 231.7 in (5885 mm), width 79.9 in (2029 mm), height 75.6 to 77.6 in (1920 to 1971 mm; 1.945 m used). Track 1.75 m, 275/65R18 tire (0.83 m), ground clearance 0.21 m and the overhangs (front about 0.98 m) are not in the infobox: manufacturer figures from memory, unverified. Heights of hood, beltline and bed rail read from Wikimedia Commons photographs of the 2021 SuperCrew (Timberland, Tisseur, Lariat, Canteen), all well off square, so good to about 5 cm only.',
  };
})();
