/* Electric crossover: the sedan's family look, taller, with a high beltline, black arch trim and a rounded hatch
   ending in a near-vertical tail. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  const L = 4.751, W = 1.920, H = 1.624, WB = 2.890, TRACK = 1.636, R = 0.352, TW = 0.255;
  const XF = WB / 2, XR = -WB / 2, HL = L / 2, BELT = 1.10, S = 10;
  const lerp = (tab, x) => { for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, v0] = tab[i - 1], [x1, v1] = tab[i]; return v0 + ((v1 - v0) * (x - x0)) / (x1 - x0); } return tab[tab.length - 1][1]; };

  // lower body, top edge (x, y): a tall, near-vertical tail, the high beltline, a short hood and a taller nose
  const TOP = [[-HL, 1.20], [-2.33, 1.21], [-2.1, 1.16], [-1.6, 1.13], [-1.0, 1.115], [0.2, BELT], [0.9, 1.05], [1.4, 0.97], [1.85, 0.90], [2.1, 0.84], [2.27, 0.78], [2.33, 0.74], [HL, 0.66]];
  // half width at the widest point. The tail rounds in plan to a small flat panel behind the plate (a wide flat cap
  // there read as a separate lid)
  const HALF = [[-HL, 0.40], [-2.33, 0.78], [-2.2, 0.88], [-2.0, 0.935], [-1.7, 0.955], [-1.0, 0.96], [1.0, 0.96], [1.7, 0.945], [2.0, 0.92], [2.2, 0.86], [2.3, 0.76], [HL, 0.58]];
  // glasshouse (x, roof height): a tall cabin; the hatch glass rounds down to the lid at the tail
  const GH = [[-2.22, 1.20], [-2.13, 1.32], [-1.95, 1.43], [-1.65, 1.52], [-1.25, 1.59], [-0.75, 1.62], [-0.2, 1.624], [0.25, 1.585], [0.58, 1.45], [0.95, 1.03]];
  // the glasshouse's half width at its foot (w) and at the top (wt), ring by ring: drawn in at the two ends to the body's
  // own half width at the shoulder, so the glass corners do not stand out past the tail or the cowl
  const GW = [[0.73, 0.60], [0.77, 0.62], [0.81, 0.64], [0.83, 0.64], [0.83, 0.64], [0.83, 0.64], [0.83, 0.64], [0.83, 0.64], [0.80, 0.72], [0.73, 0.73]];
  const GS = 10;                          // glasshouse sides: k 5..6 side glass, 7 the roof frame, 8..9 the roof
  const SEAMS = [0.95, -0.2, -1.3];       // door and fender seams

  const ARCHES = [XF, XR];
  function bottom() {
    const arch = (xw, top) => [[-0.42, 0.24], [-0.36, 0.46], [-0.25, top - 0.07], [0, top], [0.25, top - 0.07], [0.36, 0.46], [0.42, 0.24]].map(([dx, y]) => [xw + dx, y]);
    return [[-HL, 0.50], [-2.33, 0.42], [-2.2, 0.35], [-1.98, 0.27], ...arch(XR, 0.78), [-0.5, 0.23], [0.5, 0.23], ...arch(XF, 0.78), [1.97, 0.26], [2.15, 0.29], [2.28, 0.33], [2.33, 0.36], [HL, 0.42]];
  }

  function build(b) {
    const body = bottom().map(([x, y0]) => {
      const y1 = lerp(TOP, x), w = lerp(HALF, x), end = Math.max(0, Math.abs(x) - 1.95) / 0.4;
      return { x, y0, y1, w, wt: w * 0.9, yw: Math.min(y1 - 0.05, Math.max(y0 + 0.06, Math.min(0.7, (y0 + y1) / 2 + 0.06))), e: 5 - 2.0 * Math.min(1, end) };
    });
    // black cladding: the lower edge over each wheel (the arch trim) and the lower bumpers
    const clad = (x, k) => k < 3 && (ARCHES.some((xw) => Math.abs(x - xw) < 0.5) || Math.abs(x) > 2.12);
    // plain paint (paintTwo, untinted) above the rocker and on the end caps: the paint tile's shading, laid face by face,
    // ribbed the hood, and on a cap's fan of triangles it showed as a sunburst
    b.shell(body, { sides: S, caps: true, capTile: 'paintTwo', tile: (x, y, side, i, k) => (clad(x, k) ? 'trim' : k < 3 ? 'paintLow' : 'paintTwo') });
    for (const x of [XF, XR]) b.wheelWell(x, R + 0.06, 0.94, 0.35);

    // the glasshouse. Its floor follows the body down to the cowl, so no slit shows under the windshield. The two front
    // rings are squarer on top (GW), so the windshield is wide at its foot and the A pillars lean in as they rise.
    // Rings by gap i: 0..1 the D pillar, 2..3 the quarter glass, 0..3 the hatch glass, 4..6 the glass roof, 7..8 the
    // windshield. k 7 is a body-color frame all round: the A pillar, the roof rail, the edge of the hatch.
    const gh = GH.map(([x, y1], i) => ({ x, y1, y0: i === 0 || i === GH.length - 1 ? y1 : Math.min(BELT - 0.005, lerp(TOP, x) - 0.012), yw: BELT, w: GW[i][0], wt: GW[i][1], e: 3.5 }));
    b.shell(gh, { sides: GS, tile: (x, y, side, i, k) => {
      if (k < 5) return 'trim';                        // the hidden floor
      if (k === 7) return 'paint';                     // the roof frame, running down into the A pillar
      if (k < 7) return i <= 1 ? 'paint' : 'glass';    // side glass, with the D pillar behind it
      if (i >= 7) return 'glassF';
      if (i >= 4) return 'glassRoof';
      return 'glass';                                  // the hatch glass
    } });
    for (const s of [1, -1]) {
      b.shellPatch(gh, GS, -0.29, -0.18, 5, 7, 'trim', s, { nx: 1, nk: 2 });       // B pillar, over the door seam
      b.shellPatch(gh, GS, -1.36, -1.29, 5, 7, 'trim', s, { nx: 1, nk: 2 });       // rear door glass to quarter glass
      b.shellPatch(gh, GS, 0.21, 0.29, 8, 10, 'paint', s, { nx: 1, nk: 2 });       // the header over the windshield
      b.shellPatch(gh, GS, -1.29, -1.22, 8, 10, 'trim', s, { nx: 1, nk: 2 });      // the hatch's top edge
      // the dark beltline strip along the foot of the side glass, following it in where the glasshouse narrows
      const foot = [-1.95, -1.65, 0.25, 0.58, 0.85].map((x) => AUS.carKit.surface(gh, GS, x, 5));
      for (let j = 0; j + 1 < foot.length; j++) {
        const [xa, ya, za] = foot[j], [xb, yb, zb] = foot[j + 1], o = 0.004, lo = -0.008, hi = 0.017;
        const face = [[xa, ya + lo, za + o], [xb, yb + lo, zb + o], [xb, yb + hi, zb + o], [xa, ya + hi, za + o]];
        const top = [[xa, ya + hi, za + o], [xb, yb + hi, zb + o], [xb, yb + hi, zb - 0.004], [xa, ya + hi, za - 0.004]];
        for (const q of [face, top]) { const m = q.map((p) => [p[0], p[1], p[2] * s]); if (s > 0) b.quad(m[0], m[1], m[2], m[3], 'trim'); else b.quad(m[1], m[0], m[3], m[2], 'trim'); }
      }
    }

    for (const x of [XF, XR]) for (const z of [1, -1]) b.carWheel(x, z * (TRACK / 2 + TW / 2 + 0.01), R, TW, 'rimB');
    const hw = AUS.carKit.halfWidth;
    for (const s of [1, -1]) {
      b.shellPatch(body, S, 1.89, 2.28, 6.2, 7.7, 'head', s, { nx: 3, nk: 2 });         // slim headlight wrapping the fender (nodes on 2.15, 2.28)
      // patches run between whole section indices and between the body's ring stations (-2.33, -2.2), the shell's own
      // corners: across a corner a patch's chord dipped under the shell, which broke the seams into dashes and the tail
      // lights into checks
      b.shellPatch(body, S, -2.33, -2.08, 6, 8, 'tail', s, { nx: 2, nk: 2 });           // tail light round the tall tail corner
      for (const x of SEAMS) b.shellPatch(body, S, x, x + 0.008, 3, 8, 'under', s, { nx: 1, nk: 5, lift: 0.003 });
      b.shellPatch(body, S, -0.18, -0.01, 7.0, 7.35, 'trim', s, { nx: 2, nk: 1 });      // door handles
      b.shellPatch(body, S, -1.22, -1.05, 7.0, 7.35, 'trim', s, { nx: 2, nk: 1 });
      b.mirror(0.72, BELT + 0.04, Math.min(hw(body, 0.72, BELT - 0.1), AUS.carKit.surface(gh, GS, 0.72, 5)[2]), s);   // its stalk on the foot of the glass
    }
    b.decal('trim', HL + 0.003, 0.48, 0, 0.56, 0.06, 'f');     // low intake slot on the nose: no grille
    b.decal('plate', -HL - 0.003, 0.76, 0, 0.34, 0.17, 'b');
  }

  function low(b) {
    // every face of the body in paint (null in segs drops a face: it had dropped all but the floor), the floor dark
    const body = [[-HL, 0.50], [-2.15, 0.27], [2.15, 0.27], [HL, 0.42], [HL, 0.66], [2.0, 0.88], [0.95, 1.05], [-2.0, 1.15], [-HL, 1.20]];
    b.prism(body, -0.94, 0.94, '#ffffff', 'paint', [undefined, ['under']]);
    // the glasshouse narrowing upward like the detailed one, its foot just inside the body's top; the D pillar in paint
    const A = [-2.22, 1.155], Bf = [0.95, 1.035], C = [0.05, 1.624], D = [-1.25, 1.59], E = [-1.95, 1.146], F = [-1.95, 1.276];
    const z0 = 0.84, z1 = 0.62, zF = z0 + (z1 - z0) * ((F[0] - A[0]) / (D[0] - A[0]));
    const P = (p, z) => [p[0], p[1], z];
    for (const s of [1, -1]) {
      const q = (p0, p1, p2, p3, tile) => (s > 0 ? b.quad(p0, p1, p2, p3, tile) : b.quad(p0, p3, p2, p1, tile));
      q(P(E, s * z0), P(Bf, s * z0), P(C, s * z1), P(D, s * z1), 'glass');
      q(P(E, s * z0), P(D, s * z1), P(F, s * zF), P(F, s * zF), 'glass');
      q(P(A, s * z0), P(E, s * z0), P(F, s * zF), P(F, s * zF), 'paint');
    }
    b.quad(P(Bf, z0), P(Bf, -z0), P(C, -z1), P(C, z1), 'glassF');
    b.quad(P(D, z1), P(C, z1), P(C, -z1), P(D, -z1), 'glassRoof');
    b.quad(P(A, -z0), P(A, z0), P(D, z1), P(D, -z1), 'glass');
    for (const x of [XF, XR]) for (const z of [1, -1]) b.carWheel(x, z * (TRACK / 2 + TW / 2), R, TW, 'rimB', 6);
  }

  AUS.carDesigns['ev-crossover'] = {
    name: 'Electric crossover', class: 'crossover',
    dims: { L, W, H, wheelbase: WB, track: TRACK, tire: 2 * R, ground: 0.167 },
    build, low,
    sources: 'Tesla Model Y, 2020 to 2024 shape. Infobox (en.wikipedia.org, Tesla Model Y, fetched through the API): wheelbase 2890 mm, length 4751 mm (2020 to 2025), width 1920 mm (without mirrors), height 1624 mm. Track 1.636 m, ground clearance 0.167 m and the 255/45R19 tire are the commonly published figures, not in the infobox. Beltline and hatch profile read from Wikimedia Commons Model Y photographs ("Tesla Model Y left side view 7-19-2020", "Left view of Tesla Model Y in Courbevoie"), which are angled, so those heights are approximate.',
  };
})();
