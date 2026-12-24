/* Midsize crew-cab pickup, 5 ft bed. Reference: 2016 to 2023, Double Cab with the 5 ft bed.
   Axes: +x forward, origin under the middle of the length. Axles are not centered (short front overhang). */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  const L = 5.392, W = 1.89, H = 1.793, WB = 3.236, TRACK = 1.56, R = 0.385, TW = 0.245;
  const XN = L / 2, XT = -L / 2;
  const XF = XN - 0.86, XR = XF - WB;          // front overhang 0.86 m, rear overhang about 1.30 m
  const XC = -0.92;                            // the cab's back wall, the bed's front wall
  const HW = W / 2;
  const RAIL = 1.25, FLOOR = 0.79, BELT = 1.30, ROOF = 1.795, ZW = 0.90;   // ZW: outer face of the tires
  const lerp = (tab, x) => { for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, v0] = tab[i - 1], [x1, v1] = tab[i]; return v0 + ((v1 - v0) * (x - x0)) / (x1 - x0); } return tab[tab.length - 1][1]; };
  // wheel arches as points [dx, y] about the axle: a flared opening, top 0.88 m. The rear one is short on its front
  // side because the cab's back wall stands 0.48 m ahead of the rear axle.
  const ARCH = [[-0.57, 0.30], [-0.55, 0.38], [-0.43, 0.635], [-0.31, 0.77], [-0.16, 0.855], [0, 0.88], [0.16, 0.855], [0.31, 0.77], [0.43, 0.635], [0.55, 0.38], [0.57, 0.30]];
  const ARCH_R = [[-0.57, 0.30], [-0.55, 0.38], [-0.43, 0.635], [-0.31, 0.77], [-0.16, 0.855], [0, 0.88], [0.16, 0.855], [0.31, 0.77], [0.40, 0.66], [0.46, 0.45], [0.48, 0.32]];
  const arch = (xw, tab) => (tab || ARCH).map(([dx, y]) => [xw + dx, y]);

  AUS.carDesigns['pickup-mid'] = {
    name: 'Midsize pickup', class: 'pickup',
    dims: { L, W, H, wheelbase: WB, track: TRACK, tire: 2 * R, ground: 0.24 },
    build(b) {
      // ---- the nose and the cab's lower body
      const bottom = [[XN, 0.44], [XN - 0.1, 0.38], [XN - 0.22, 0.35], ...arch(XF), [1.0, 0.31], [0.2, 0.30], [-0.5, 0.30], [XC, 0.32]];
      const top = [[XC, BELT - 0.01], [0.8, BELT - 0.01], [1.0, 1.24], [1.12, 1.19], [1.5, 1.16], [2.1, 1.125], [2.5, 1.10], [2.62, 1.09], [XN, 1.04]];
      const half = [[XC, HW - 0.014], [1.8, HW], [2.55, HW - 0.03], [XN, HW - 0.08]];
      const wtab = [[XC, 0.865], [0.85, 0.865], [1.2, 0.78], [2.55, 0.74], [XN, 0.70]];
      const A = bottom.sort((a, c) => a[0] - c[0]).map(([x, y0]) => { const y1 = lerp(top, x); return { x, y0, y1, w: lerp(half, x), wt: lerp(wtab, x), yw: Math.max(y0 + 0.08, Math.min(0.85, y1 - 0.28)), e: 5 }; });
      b.shell(A, { sides: 10, caps: true, tile: (x, y, side, i, k) => {
        if (x > 2.55 && y < 0.64) return 'trim';           // the front bumper's lower part
        return k < 2 ? 'paintLow' : 'paint';
      } });
      // ---- the greenhouse. It starts flush with the cab's back wall (XC) and its base sits 3 cm down into the body's
      // top, so no daylight shows along the beltline. The last ring closes to a line: the windshield's foot.
      const G = [
        [XC, 1.735], [-0.89, 1.765], [-0.84, 1.787], [-0.76, ROOF], [-0.15, ROOF + 0.005], [-0.05, ROOF + 0.005], [0.08, ROOF + 0.003],
        [0.40, 1.79], [0.62, 1.66], [0.84, 1.52], [1.0, 1.38], [1.12, 1.21, 1.21],
      ].map(([x, y1, y0]) => ({ x, y1, y0: y0 || Math.min(BELT - 0.03, BELT - 0.09 * (x - 0.75) / 0.37), yw: (y0 || BELT) + 0.001, w: 0.845, wt: 0.72, e: 3.2 }));
      b.shell(G, { sides: 10, tile: (x, y, side, i, k) => {
        if (i === G.length - 2 || x > 0.3) { if (k >= 8) return 'glassF'; if (k === 7) return 'paint'; return k >= 5 ? 'glass' : 'paint'; }
        if (k >= 8) return 'paint';                                    // the roof
        if (Math.abs(x + 0.10) < 0.1 || x < -0.78) return 'paint';     // B and C pillars
        return k >= 5 ? 'glass' : 'paint';
      } });
      // ---- the cab's back wall: one flat panel over the greenhouse's open end and the body's back above the bed
      // rail (a thin prism turned a quarter turn, so the paint is laid once, not fanned), with the rear window on it
      const surf = AUS.carKit.surface, backR = [[0.80, RAIL]];
      for (let k = 5; k < 10; k++) { const p = surf(G, 10, XC, k); backR.push([p[2], p[1]]); }
      const back = [...backR, [0, G[0].y1], ...backR.slice().reverse().map(([z, y]) => [-z, y])];
      b.at(XC, 0, 0, Math.PI / 2, 0, 0, () => b.prism(back, -0.003, 0, '#ffffff', 'paint', back.map(() => null), ['paint', 'paint']));
      const XB = XC - 0.0045;
      b.quad([XB, 1.36, -0.68], [XB, 1.36, 0.68], [XB, 1.675, 0.53], [XB, 1.675, -0.53], 'trim');           // the window's black surround
      b.quad([XB - 0.0015, 1.38, -0.655], [XB - 0.0015, 1.38, 0.655], [XB - 0.0015, 1.655, 0.515], [XB - 0.0015, 1.655, -0.515], 'glass');
      b.decal('bed', XC - 0.004, (FLOOR + RAIL) / 2, 0, 1.6, RAIL - FLOOR, 'b');      // the bed's front wall, lined
      b.decal('under', XC - 0.004, 0.53, 0, 1.84, 0.38, 'b');                          // and below the floor, dark
      // ---- the bed: floor, frame, two side walls with the rear arch, the tailgate between the walls' rear ends (the
      // pillars that carry the tail lights), and a step bumper behind it all that holds the plate
      const XP = XT + 0.04;                                   // the back of the bed's pillars and of the tailgate
      b.box((XC + XT + 0.06) / 2, FLOOR - 0.035, 0, XC - XT - 0.06, 0.07, 1.6, '#ffffff', 'under', { t: ['bed'], u: null, f: null, b: null });
      b.box((XC + XT + 0.1) / 2, 0.57, 0, XC - XT - 0.1, 0.32, 1.0, '#ffffff', 'under', { u: ['under'] });
      const wall = [[XP, 0.34], [XR - 0.57, 0.31], ...arch(XR, ARCH_R), [XC, 0.32], [XC, RAIL], [XP, RAIL]];
      b.prism(wall, 0.80, HW - 0.014, '#ffffff', 'paint', [], ['paint', 'bed']);
      b.prism(wall, -(HW - 0.014), -0.80, '#ffffff', 'paint', [], ['bed', 'paint']);
      b.box(XR, FLOOR + 0.07, 0.69, 0.9, 0.14, 0.22, '#ffffff', 'bed');    // the wheel wells inside the bed
      b.box(XR, FLOOR + 0.07, -0.69, 0.9, 0.14, 0.22, '#ffffff', 'bed');
      b.box(XP + 0.03, 0.88, 0, 0.06, 0.72, 1.594, '#ffffff', 'paint', { u: null });        // tailgate, 0.52 to 1.24
      b.box(XT + 0.05, 0.42, 0, 0.10, 0.20, W - 0.09, '#ffffff', 'trim', { u: null });      // the rear step bumper
      b.decal('trim', XP - 0.004, 1.15, 0, 0.22, 0.05, 'b');                             // the tailgate's handle
      const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
      const face = (p, out, tile) => {   // a quad wound to face along out
        const u = sub(p[1], p[0]), v = sub(p[2], p[0]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) p = [p[1], p[0], p[3], p[2]];
        b.quad(p[0], p[1], p[2], p[3], tile);
      };
      // ---- wheels, liners, running boards (reaching in under the doors, so they meet the body)
      // The arch liner is the kit's wheelWell (a half drum over the wheel and a dark wall across its inner end), drawn
      // here so the wall stops at this truck's body bottom (0.31 m): the kit's wall runs down to 0.14 m and showed as a
      // black block beside each tire, below the high body. Same triangles as the kit's.
      const liner = (x, ra, zo, depth) => {
        const p = (a, z) => [x + Math.cos(a) * ra, ra * 0.92 + Math.sin(a) * ra * 0.9, z];
        for (const s of [1, -1]) {
          const zo1 = s * zo, zi = s * (zo - depth);
          for (let i = 0; i < 8; i++) { const a0 = (i / 8) * Math.PI, a1 = ((i + 1) / 8) * Math.PI, am = (a0 + a1) / 2; face([p(a0, zi), p(a1, zi), p(a1, zo1), p(a0, zo1)], [-Math.cos(am), -Math.sin(am), 0], 'under'); }
          face([[x - ra, 0.31, zi], [x + ra, 0.31, zi], [x + ra, ra * 1.82, zi], [x - ra, ra * 1.82, zi]], [0, 0, s], 'under');
        }
      };
      liner(XF, 0.47, ZW, 0.28); liner(XR, 0.47, ZW, 0.28);
      for (const x of [XF, XR]) for (const z of [1, -1]) b.carWheel(x, z * ZW, R, TW, 'rimT');
      for (const s of [1, -1]) b.box(-0.025, 0.36, s * 0.85, 1.75, 0.06, 0.19, '#ffffff', 'trim');
      // ---- the grille: bars set in a recess, a dark surround standing 1.6 cm proud with a bevel down into it
      const GO = [[0.50, 1.012], [-0.50, 1.012], [-0.385, 0.60], [0.385, 0.60]];     // the surround's outer edge (z, y)
      const GI = [[0.462, 0.977], [-0.462, 0.977], [-0.355, 0.635], [0.355, 0.635]];  // its inner edge
      const GR = [[0.447, 0.962], [-0.447, 0.962], [-0.343, 0.65], [0.343, 0.65]];    // the recess floor, where the bars are
      const gx0 = XN + 0.002, gx1 = XN + 0.018, P = (x, [z, y]) => [x, y, z];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4, mz = (GO[i][0] + GO[j][0]) / 2, my = (GO[i][1] + GO[j][1]) / 2 - 0.81;
        face([P(gx1, GO[i]), P(gx1, GO[j]), P(gx1, GI[j]), P(gx1, GI[i])], [1, 0, 0], 'trim');
        face([P(gx0, GO[i]), P(gx0, GO[j]), P(gx1, GO[j]), P(gx1, GO[i])], [0, my, mz], 'trim');
        face([P(gx1, GI[i]), P(gx1, GI[j]), P(gx0, GR[j]), P(gx0, GR[i])], [1, -my, -mz], 'under');
      }
      b.quad([XN + 0.003, 0.645, 0.35], [XN + 0.003, 0.645, -0.35], [XN + 0.003, 0.967, -0.452], [XN + 0.003, 0.967, 0.452], 'grilleBar');
      const HWF = AUS.carKit.halfWidth;
      // the headlight's front part, inside the nose's outline: bottom outer, bottom inner, top inner, top outer (z, y).
      // Its outer edge is the nose's own edge between section indices 6 and 7, where the wrap below starts.
      const n6 = surf(A, 10, XN, 6), n7 = surf(A, 10, XN, 7);
      const HL = [[n6[2], n6[1]], [0.48, 0.90], [0.507, 1.008], [n7[2], n7[1]]];
      for (const s of [1, -1]) {
        // headlights: the front part on the nose, wrapped round the corner and back along the fender. Each patch is
        // one face of the body (between two of its rings, indices 6 to 7), lifted, so the body cannot poke through.
        const c = HL.map(([z, y]) => [XN + 0.004, y, s * z]);
        if (s > 0) b.quad(c[0], c[1], c[2], c[3], 'head'); else b.quad(c[1], c[0], c[3], c[2], 'head');
        b.shellPatch(A, 10, XN - 0.1, XN, 6, 7, 'head', s, { nx: 1, nk: 1, lift: 0.006 });
        b.shellPatch(A, 10, XN - 0.22, XN - 0.1, 6, 7, 'head', s, { nx: 1, nk: 1, lift: 0.006 });
        b.decal('drl', XN + 0.004, 0.55, s * 0.66, 0.2, 0.06, 'f');
        // tail lights: on the back of the bed's pillar and wrapped round the bed's side
        b.decal('tail', XP - 0.004, 1.05, s * 0.8655, 0.135, 0.34, 'b');
        b.decal('tail', XP + 0.056, 1.05, s * (HW - 0.010), 0.12, 0.34, s > 0 ? 'r' : 'l');
        b.mirror(0.84, 1.42, HWF(G, 0.84, 1.42 - 0.06), s, { w: 0.2, h: 0.14, d: 0.12 });
        // door seams (front edge, between the doors) and handles
        for (const sx of [0.75, -0.1]) b.shellPatch(A, 10, sx, sx + 0.012, 2, 8, 'under', s, { nx: 1, nk: 3, lift: 0.005 });
        for (const hx2 of [0.05, -0.8]) b.box(hx2, 1.17, s * (HWF(A, hx2, 1.17) + 0.008), 0.15, 0.03, 0.03, '#ffffff', 'chrome');
      }
      b.decal('plate', XT - 0.004, 0.42, 0, 0.30, 0.15, 'b');                          // on the step bumper
    },
    low(b) {
      const la = (xw) => [[-0.55, 0.32], [0, 0.88], [0.55, 0.32]].map(([dx, y]) => [xw + dx, y]);
      // the body (its floor left out: never seen), the bed with its top dark as the open bed reads from above
      b.prism([[XC, 0.32], ...la(XF), [XN, 0.44], [XN, 1.04], [1.12, 1.19], [XC, BELT]], -HW + 0.02, HW - 0.02, '#ffffff', 'paint', [null]);
      b.prism([[XT, 0.44], [XC, 0.44], [XC, RAIL], [XT, RAIL]], -HW + 0.02, HW - 0.02, '#ffffff', 'paint', [null, null, ['bed']]);
      // the glasshouse with the detailed one's tumblehome: 0.845 wide at the belt, 0.72 at the roof
      const gb = 0.845, gt = 0.72, RB = [XC, BELT], FB = [1.12, 1.16], FT = [0.40, 1.79], RT = [-0.89, 1.78];
      const r = ([x, y], z) => [x, y, z], l = ([x, y], z) => [x, y, -z];
      b.quad(r(RB, gb), r(FB, gb), r(FT, gt), r(RT, gt), 'glass');      // right side
      b.quad(l(FB, gb), l(RB, gb), l(RT, gt), l(FT, gt), 'glass');      // left side
      b.quad(r(FB, gb), l(FB, gb), l(FT, gt), r(FT, gt), 'glassF');     // windshield
      b.quad(r(FT, gt), l(FT, gt), l(RT, gt), r(RT, gt), 'paint');      // roof
      b.quad(l(RB, gb), r(RB, gb), r(RT, gt), l(RT, gt), 'glass');      // rear window
      for (const x of [XF, XR]) for (const z of [1, -1]) b.carWheel(x, z * ZW, R, TW, 'rimT', 6);
    },
    sources: 'Toyota Tacoma, 3rd generation (2016 to 2023), Double Cab with the 5 ft (short) bed. Infobox of Wikipedia "Toyota Tacoma" (fetched via the API): wheelbase 127.4 in (3236 mm), length 212.3 in (5392 mm), width 74.4 to 75.2 in (1890 to 1910 mm; 1.89 m used), height 70.6 in (1793 mm). Track 1.56 m, 265/70R16 tire (0.78 m), ground clearance 0.24 m and the overhangs (front 0.86 m) are not in the infobox: manufacturer figures from memory, unverified. Hood, beltline and bed rail heights read from Wikimedia Commons photographs ("2016 Toyota Tacoma Crew Cab.jpg", "21 Toyota Tacoma TRD Sport.jpg"), three-quarter views, so good to about 5 cm only. No side-on photograph was found.',
  };
})();
