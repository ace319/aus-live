/* Minivan: a front-drive, three-row family van with a long raked windshield, a high flat roof, a sliding door on
   each side and a tall tailgate. Reference: Toyota Sienna, 4th generation (XL40, 2021 on). */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  // published: length 5.085 m, width 1.995 m (no mirrors), height 1.775 m, wheelbase 3.060 m, track about 1.72 m,
  // 235/65R17 to 235/50R20 tires (0.73 m), ground clearance about 0.155 m
  const L = 5.18, W = 1.994, H = 1.77, WB = 3.061, TRACK = 1.72, TIRE = 0.73, R = TIRE / 2;
  const XF = L / 2 - 1.02, XR = XF - WB;      // front overhang about 1.02 m
  const lerp = (tab, x) => {
    if (x <= tab[0][0]) return tab[0][1];
    for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, v0] = tab[i - 1], [x1, v1] = tab[i]; return v0 + ((v1 - v0) * (x - x0)) / (x1 - x0); }
    return tab[tab.length - 1][1];
  };
  const arch = (xw) => [180, 157.5, 135, 112.5, 90, 67.5, 45, 22.5, 0].map((d) => { const t = (d * Math.PI) / 180; return [xw + 0.50 * Math.cos(t), 0.29 + 0.50 * Math.pow(Math.sin(t), 0.9)]; });
  const BOTTOM = [[-2.59, 0.50], [-2.48, 0.42], [-2.2, 0.31], ...arch(XR), [-0.3, 0.29], [0.4, 0.29], ...arch(XF), [2.25, 0.36], [2.45, 0.42], [2.59, 0.50]];
  // a short, steeply sloped hood that runs into a long raked windshield whose base is over the front axle
  const TOP = [[-2.59, 1.12], [-2.46, 1.16], [-2.0, 1.14], [-1.0, 1.13], [0.0, 1.10], [1.0, 1.09], [1.62, 1.08], [1.95, 1.04], [2.25, 0.97], [2.5, 0.88], [2.59, 0.80]];
  const HALF = [[-2.59, 0.86], [-2.47, 0.93], [-2.3, 0.985], [-2.0, 0.9975], [2.0, 0.9975], [2.35, 0.98], [2.47, 0.93], [2.59, 0.86]];
  /* The body's section. Under the glasshouse the sides run up slab-flat to a tight shoulder just under the top, so
     the glass stands on that shoulder with no ledge; from the front wheel forward it eases back to the rounder nose
     the headlamps were fitted to. DROP: the shoulder's height below the top. EB: squareness. TUCK: how far the top
     half draws in. The glass starts SINK below the body's top. */
  const DROP = [[1.7, 0.10], [2.25, 0.23], [2.333, 0.20]], EB = [[1.7, 6], [2.25, 5]], TUCK = [[1.7, 0.03], [2.25, 0.07]], SINK = 0.03;
  /* The glasshouse, rear to front: [x, roof height], 0 closing to a line at the base. The rear window is raked from
     the roof's end at -2.47 down to the base at -2.56, with a ring halfway down it (-1) so it stays one flat pane.
     Its base width is the body's own, so the two meet; GT is the half width at the roof line. */
  const GH = [[-2.56, 0], [-2.515, -1], [-2.47, 1.68], [-2.36, 1.755], [-1.50, 1.775], [-1.38, 1.775], [-0.18, 1.775], [-0.06, 1.775], [0.12, 1.77], [1.0, 1.353], [1.62, 0]];
  const GT = { '-2.56': 0.66, '-2.515': 0.67, '-2.47': 0.68, '-2.36': 0.72, '-1.5': 0.76, '-1.38': 0.76, '-0.18': 0.76, '-0.06': 0.76, '0.12': 0.76, '1': 0.78, '1.62': 0.86 };
  const PILLAR = new Set([2, 4, 6]);   // the glasshouse's ring gaps that are the D, C and B pillars

  AUS.carDesigns.minivan = {
    name: 'Minivan', class: 'minivan',
    dims: { L, W, H, wheelbase: WB, track: TRACK, tire: TIRE, ground: 0.155 },
    build(b) {
      const K = AUS.carKit;
      // the section index at which a shell at station x reaches height y
      const kAt = (rings, x, y) => { let a = 0, c = 8; for (let n = 0; n < 40; n++) { const m = (a + c) / 2; if (K.surface(rings, 8, x, m)[1] < y) a = m; else c = m; } return (a + c) / 2; };
      const body = BOTTOM.map(([x, y0]) => {
        const y1 = lerp(TOP, x), w = lerp(HALF, x);
        return { x, y0, y1, w, wt: w - lerp(TUCK, x), yw: Math.max(y0 + 0.08, y1 - lerp(DROP, x)), e: lerp(EB, x) };
      });
      const inArch = (x) => Math.abs(x - XF) < 0.5 || Math.abs(x - XR) < 0.5;
      b.shell(body, { sides: 8, caps: true, tile: (x, y, side, i, k) => {
        if ((x > 2.3 || x < -2.35) && y < 0.55) return 'trim';
        if (k < 2 && y > 0.45 && inArch(x)) return 'under';         // the arch's ceiling, over the tire
        if (k < 3) return 'paintLow';
        return 'paint';
      } });
      /* Behind each wheel a dark wall across the arch, so the arch does not show daylight from the far side. The kit's
         wheelWell() drops its wall to 0.14 m, which hangs below this car's sills (0.29 m) like a mud flap, and its
         liner's rim stands out of these slab sides; this wall stops at the sill and stays inside the body. */
      for (const x of [XF, XR]) for (const s of [1, -1]) {
        const z = s * 0.68, a = [x - 0.5, 0.30, z], c = [x + 0.5, 0.30, z], d = [x + 0.5, 0.86, z], e = [x - 0.5, 0.86, z];
        if (s > 0) b.quad(a, c, d, e, 'under'); else b.quad(c, a, e, d, 'under');
      }
      const base = (x) => lerp(TOP, x) - SINK, yRear = base(-2.56);
      const gh = GH.map(([x, ry]) => {
        const y0 = base(x), y1 = ry > 0 ? ry : ry < 0 ? (1.68 + yRear) / 2 : y0;
        return { x, y0, y1, yw: ry === 0 ? y0 : y0 + 0.003, w: K.halfWidth(body, x, y0) - 0.004, wt: GT[x], e: 8 };
      });
      b.shell(gh, { sides: 8, tile: (x, y, side, i, k) => {
        if (k < 4) return 'paint';                                   // the floor, inside the body
        if (i <= 1) return k === 4 ? 'paint' : 'glass';             // the rear window, the D pillars' feet beside it
        if (k === 4) return PILLAR.has(i) ? 'paint' : 'glass';      // the side windows
        if (i >= 8) return k === 5 ? 'paint' : 'glassF';            // the A pillars and the windshield
        return 'paint';                                              // the roof
      } });
      for (const x of [XF, XR]) for (const z of [1, -1]) b.carWheel(x, z * (TRACK / 2 + 0.115), R, 0.225, 'rim5');
      b.roofLip(gh, 8, -2.36, 0.13, 6, { drop: 0.02 });             // a small roof spoiler over the rear window
      // a lamp on a flat end cap, from zIn out to the cap's own edge, so it meets the lamp that wraps the corner
      const capLamp = (x, y0, y1, zIn, tile, s) => {
        const front = x > 0, zo = (y) => K.halfWidth(body, front ? 2.59 : -2.59, y) - 0.006, p = (y, z) => [x, y, s * z];
        const A = p(y0, zIn), B = p(y0, zo(y0)), C = p(y1, zo(y1)), D = p(y1, zIn);
        if ((front ? 1 : -1) * s > 0) b.quad(B, A, D, C, tile); else b.quad(A, B, C, D, tile);
      };
      for (const s of [1, -1]) {
        b.roofRail(gh, 8, -2.25, -0.15, 6.5, s, { h: 0.04 });     // roof rails, on the roof's shoulders
        b.mirror(1.32, 1.15, K.halfWidth(gh, 1.32, 1.14), s, { w: 0.19, h: 0.17, d: 0.14 });
        // slim swept headlamps: across the nose and back along the fender's top
        b.shellPatch(body, 8, 2.22, 2.59, kAt(body, 2.59, 0.70), kAt(body, 2.59, 0.77), 'head', s, { nx: 4, nk: 2 });
        capLamp(2.593, 0.70, 0.77, 0.36, 'head', s);
        b.decal('amber', 2.593, 0.60, s * 0.765, 0.08, 0.08, 'f');
        b.shellPatch(body, 8, 2.04, 2.16, kAt(body, 2.1, 0.59), kAt(body, 2.1, 0.65), 'amber', s, { nx: 1, nk: 1 });
        // tail lamps: a band under the rear window that wraps round the corners
        b.shellPatch(body, 8, -2.59, -2.47, kAt(body, -2.59, 0.98), kAt(body, -2.59, 1.08), 'tail', s, { nx: 2, nk: 1 });
        capLamp(-2.593, 0.98, 1.08, 0.42, 'tail', s);
        b.shellPatch(body, 8, -2.44, -1.80, kAt(body, -2.1, base(-2.1) - 0.06), kAt(body, -2.1, base(-2.1) - 0.005), 'trim', s, { nx: 4, nk: 1 });   // the sliding door's track under the quarter window
        // door cut lines: the front door's, and the sliding door's front and rear edges, from the sill up to the glass.
        // k 2 to 5 in whole steps, so each strip lies along the body's own faces and none of it sinks under them
        for (const x of [0.62, -0.46, -1.78]) b.shellPatch(body, 8, x - 0.009, x + 0.009, 2, 5, 'under', s, { nx: 1, nk: 3, lift: 0.003 });
        // the two door handles, on the skin
        for (const [x, len] of [[-0.64, 0.2], [-0.28, 0.18]]) b.box(x, 0.93, s * (K.halfWidth(body, x, 0.93) + 0.006), len, 0.035, 0.02, '#ffffff', 'chrome');
      }
      b.decal('trim', 2.593, 0.60, 0, 1.44, 0.16, 'f');                 // the big lower grille: a black surround
      b.decal('grilleBar', 2.598, 0.60, 0, 1.32, 0.12, 'f');            // and its bars, standing inside it
      b.decal('trim', 2.593, 0.73, 0, 0.71, 0.06, 'f');                 // the dark band between the lamps
      b.decal('plate', -2.593, 0.78, 0, 0.36, 0.18, 'b');
      b.decal('trim', -2.593, 0.605, 0, 1.48, 0.11, 'b');               // the rear bumper
    },
    low(b) {
      const top = [[-2.59, 1.12], [-2.46, 1.16], [-1.0, 1.13], [0.0, 1.10], [1.62, 1.08], [1.95, 1.04], [2.25, 0.97], [2.5, 0.88], [2.59, 0.80]];
      const pts = [[-2.59, 0.45], [2.59, 0.45], ...top.slice().reverse()];
      b.prism(pts, -0.98, 0.98, '#ffffff', 'paint', [['under']]);
      b.decal('grille', 2.593, 0.60, 0, 1.4, 0.16, 'f');
      // the glasshouse: its sides lean in from the beltline to the roof, as the detailed one's do
      const wb = 0.94, wt = 0.74, rb = [-2.56, 1.10], rt = [-2.48, 1.72], rf = [0.12, 1.77], fb = [1.62, 1.06], P = (p, z) => [p[0], p[1], z];
      b.quad(P(rb, wb), P(fb, wb), P(rf, wt), P(rt, wt), 'glass');
      b.quad(P(fb, -wb), P(rb, -wb), P(rt, -wt), P(rf, -wt), 'glass');
      b.quad(P(rt, wt), P(rf, wt), P(rf, -wt), P(rt, -wt), 'paint');
      b.quad(P(fb, wb), P(fb, -wb), P(rf, -wt), P(rf, wt), 'glassF');
      b.quad(P(rb, -wb), P(rb, wb), P(rt, wt), P(rt, -wt), 'glass');
      for (const x of [XF, XR]) for (const z of [1, -1]) b.carWheel(x, z * (TRACK / 2 + 0.115), R, 0.225, 'rim5', 6);
    },
    sources: 'Toyota Sienna 4th generation (XL40, 2021 on), English Wikipedia infobox (fetched through the API): wheelbase 120.5 in (3,061 mm), length 203.7 to 204.1 in (5,174 to 5,184 mm; 5.18 m used), width 78.5 in (1,994 mm), height 68.5 to 70 in (1,740 to 1,778 mm; 1.77 m used). Track about 1.72 m, tires 235/65R17 to 235/50R20 (0.73 m) and ground clearance about 0.155 m are not in the infobox: estimates. Proportions (hood, beltline, windshield rake, window layout, nose) checked against Wikimedia Commons photographs "Guangqi Robotaxi Sienna Front view.jpg", "22 Toyota Sienna LE.jpg" and "TOYOTA SIENNA (XL40) China (10).jpg" (front and three-quarter views) and "Toyota Sienna Hybrid AWD Limited XL40 black (1).jpg" (about 25 degrees off square, used for the window and door layout only). The rear window, the band of tail lamps under it and the roof rails follow a rear three-quarter photograph of an LE.',
  };
})();
