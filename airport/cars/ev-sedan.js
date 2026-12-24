/* Electric sedan: a fastback with a low rounded nose and no grille, a glass roof and one long rear glass running down to the lid. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  const L = 4.694, W = 1.849, H = 1.443, WB = 2.875, TRACK = 1.58, R = 0.345, TW = 0.235;
  const XF = WB / 2, XR = -WB / 2, HL = L / 2, S = 10, SG = 8;
  const lerp = (tab, x) => { for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, v0] = tab[i - 1], [x1, v1] = tab[i]; return v0 + ((v1 - v0) * (x - x0)) / (x1 - x0); } return tab[tab.length - 1][1]; };

  // lower body, top edge (x, y): the trunk lid, the beltline (the window sill), the long hood running down into a low nose
  const TOP = [[-HL, 0.93], [-2.3, 1.03], [-2.1, 1.065], [-1.6, 1.04], [-1.0, 1.0], [0.2, 0.99], [0.9, 0.975], [1.4, 0.90], [1.85, 0.82], [2.1, 0.75], [2.27, 0.68], [2.33, 0.63], [HL, 0.55]];
  // half width at the widest point: wide shoulders, a plan view that rounds off at the nose and the tail
  const HALF = [[-HL, 0.50], [-2.3, 0.72], [-2.2, 0.82], [-2.0, 0.895], [-1.7, 0.925], [-1.0, 0.925], [1.0, 0.925], [1.7, 0.915], [2.0, 0.89], [2.2, 0.82], [2.3, 0.72], [HL, 0.50]];
  // Under the glass the body's crown is carried up by this much, out of sight, so the shoulder is still wide at the sill
  // and the glasshouse stands on it with no ledge (with the crown at the sill the body rounded in to nothing there).
  const RAISE = [[-HL, 0], [-2.04, 0], [-1.95, 0.03], [-1.8, 0.055], [-1.68, 0.07], [0.5, 0.07], [0.9, 0], [HL, 0]];
  // glasshouse (x, roof height): measured from the side photograph; the rear window's foot at the lid, the windshield's at the cowl
  const GH = [[-2.04, 1.07], [-1.88, 1.14], [-1.62, 1.25], [-1.3, 1.34], [-0.95, 1.405], [-0.5, 1.438], [-0.05, 1.443], [0.35, 1.415], [0.62, 1.32], [0.9, 0.985]];
  // the glasshouse's stations: the roofline's own points plus the edges of the B pillar (-0.34, -0.22) and the header (0.27)
  const GX = [-2.04, -1.88, -1.62, -1.3, -0.95, -0.5, -0.34, -0.22, -0.05, 0.27, 0.35, 0.62, 0.9];
  // what each band of the glasshouse is, gap by gap from the rear, from the sill up: [lower side, upper side, roof edge, roof].
  // paintTwo is plain paint without the paint tile's gradient, which repeated face by face and striped the panels.
  const P = 'paintTwo', G = 'glass', RF = 'glassRoof', F = 'glassF', T = 'trim';
  const BANDS = [
    [P, P, P, RF],    // the C pillar's sail beside the rear glass, which keeps one band all the way, so its edges run clean
    [P, P, P, RF],
    [G, P, P, RF],    // the tail of the rear quarter glass
    [G, G, P, RF],    // rear door glass, the roof rail, the rear glass running on over the back seats
    [G, G, P, RF],
    [G, G, P, RF],
    [T, T, P, P],     // the black B pillar and the roof's crossbar
    [G, G, P, RF],    // front door glass, the roof rail, the front roof glass
    [G, G, P, RF],
    [G, P, P, P],     // the windshield's header
    [G, P, F, F],     // the A pillar and the windshield
    [G, P, F, F],
  ];
  const SEAMS = [0.86, -0.29, -1.32];      // door and fender seams, from the photograph

  function bottom() {
    const arch = (xw, top) => [[-0.41, 0.2], [-0.35, 0.42], [-0.24, top - 0.07], [0, top], [0.24, top - 0.07], [0.35, 0.42], [0.41, 0.2]].map(([dx, y]) => [xw + dx, y]);
    return [[-HL, 0.42], [-2.33, 0.36], [-2.2, 0.30], [-1.95, 0.21], ...arch(XR, 0.72), [-0.5, 0.17], [0.5, 0.17], ...arch(XF, 0.72), [1.95, 0.20], [2.15, 0.23], [2.28, 0.28], [2.33, 0.31], [HL, 0.36]];
  }
  function bodyRings() {
    return bottom().map(([x, y0]) => {
      const top = lerp(TOP, x), w = lerp(HALF, x), end = Math.max(0, Math.abs(x) - 1.95) / 0.4;   // rounder sections toward the ends
      return { x, y0, y1: top + lerp(RAISE, x), w, wt: w * 0.9, yw: Math.min(top - 0.05, Math.max(y0 + 0.06, Math.min(0.62, (y0 + top) / 2 + 0.06))), e: 5 - 2.2 * Math.min(1, end) };
    });
  }
  // the height on a shell's upper side where its half width is z, and the section index at height y (both by halving)
  function yAtHalf(rings, x, z) { const K = AUS.carKit, r = K.ringAt(rings, x); let a = r.yw, c = r.y1; for (let n = 0; n < 30; n++) { const m = (a + c) / 2; if (K.halfWidth(rings, x, m) > z) a = m; else c = m; } return (a + c) / 2; }
  function kAtY(rings, sides, x, y) { let a = sides / 2, c = sides; for (let n = 0; n < 30; n++) { const m = (a + c) / 2; if (AUS.carKit.surface(rings, sides, x, m)[1] < y) a = m; else c = m; } return (a + c) / 2; }
  // The glasshouse stands on the body: each section's widest point is on the body's surface at the sill, and its lower half
  // is buried in the body. The foot runs straight from station to station while the body's shoulder dips in over the
  // arches, so the stations' widths are pulled in until the straight foot is on or inside the body all along. The two end
  // rings close to an arch laid just under the body's crown, so the windshield and the rear glass start from the body itself.
  function glassRings(body) {
    const K = AUS.carKit, n = GX.length, sill = (x) => lerp(TOP, x) - 0.004, room = (x, y) => K.halfWidth(body, x, y) - 0.003;
    const ws = GX.map((x) => room(x, sill(x)));
    for (let it = 0; it < 16; it++) for (let i = 1; i + 2 < n; i++) {
      const a = GX[i], c = GX[i + 1];
      for (let xx = a; xx <= c + 1e-9; xx += 0.01) {
        const t = (xx - a) / (c - a), over = ws[i] + (ws[i + 1] - ws[i]) * t - room(xx, sill(a) + (sill(c) - sill(a)) * t);
        if (over > 0) { ws[i] -= over * (1 - t); ws[i + 1] -= over * t; }
      }
    }
    return GX.map((x, i) => {
      if (i === 0 || i === n - 1) {
        const w = i === 0 ? 0.65 : 0.70, y = K.ringAt(body, x).y1 - 0.008;
        return { x, y0: y, y1: y, yw: yAtHalf(body, x, w) - 0.006, w, wt: w, e: 5 };
      }
      return { x, y0: sill(x) - 0.12, y1: lerp(GH, x), yw: sill(x), w: ws[i], wt: Math.min(0.59, ws[i] - 0.15), e: 5 };
    });
  }

  function build(b) {
    const body = bodyRings();
    b.shell(body, { sides: S, caps: true, capTile: 'paintTwo', tile: (x, y, side, i, k) => (k < 3 ? 'paintLow' : 'paintTwo') });
    for (const x of [XF, XR]) b.wheelWell(x, R + 0.06, 0.9, 0.35);

    // the glasshouse: side glass, black B pillar, painted A and C pillars, roof rails, a header and a crossbar framing the
    // windshield, the front roof glass and the rear glass. The buried lower half is 'under', so it stays out of the glass's mapping
    const gh = glassRings(body);
    b.shell(gh, { sides: SG, tile: (x, y, side, i, k) => (k < SG / 2 ? 'under' : BANDS[i][k - SG / 2]) });

    for (const x of [XF, XR]) for (const z of [1, -1]) b.carWheel(x, z * (TRACK / 2 + TW / 2 + 0.01), R, TW, 'rimB');
    const hw = AUS.carKit.halfWidth;
    // patches split only at whole section indices and at the body's own stations (1.95, 2.15, 2.28, 2.33; -2.33, -2.2),
    // so no cell of a patch cuts a corner of the shell and dips under it
    for (const s of [1, -1]) {
      b.shellPatch(body, S, 1.95, 2.28, 6.3, 7.7, 'head', s, { nx: 5, nk: 2 });         // slim headlight wrapping the fender
      b.shellPatch(body, S, 2.28, 2.335, 6.3, 7.7, 'head', s, { nx: 1, nk: 2 });
      b.shellPatch(body, S, -2.33, -2.07, 6.1, 7.9, 'tail', s, { nx: 2, nk: 2 });       // tail light wrapping the corner onto the lid
      for (const x of SEAMS) {
        const kt = kAtY(body, S, x, lerp(TOP, x) - 0.012);
        b.shellPatch(body, S, x, x + 0.008, 3, 7, 'under', s, { nx: 1, nk: 4, lift: 0.003 });
        if (kt > 7.05) b.shellPatch(body, S, x, x + 0.008, 7, Math.min(kt, 7.99), 'under', s, { nx: 1, nk: 1, lift: 0.003 });
      }
      for (const [x0, x1] of [[-0.2, -0.03], [-1.2, -1.03]]) { const xm = (x0 + x1) / 2; b.shellPatch(body, S, x0, x1, kAtY(body, S, xm, 0.905), kAtY(body, S, xm, 0.93), 'trim', s, { nx: 2, nk: 1 }); }   // door handles
      b.mirror(0.66, 1.03, hw(gh, 0.66, 1.0), s, { w: 0.25 });   // its stalk meets the door at the glass's foot; 2.06 m across the mirrors
      // the lower intake: a dark band low across the nose, out to where the fog lamps sit
      b.shellPatch(body, S, 2.28, 2.33, 0, 3, 'trim', s, { nx: 1, nk: 3 });
      b.shellPatch(body, S, 2.33, HL, 0, 3, 'trim', s, { nx: 1, nk: 3 });
    }
    b.decal('trim', HL + 0.003, 0.39, 0, 0.36, 0.04, 'f');         // the middle of the intake, on the nose's face
    b.decal('under', -HL - 0.003, 0.54, 0, 0.8, 0.012, 'b');       // the bumper line: the shut line under the lid, across the tail
    b.decal('plate', -HL - 0.004, 0.66, 0, 0.34, 0.17, 'b');
  }

  function low(b) {
    // the body, all its faces: paint, with the floor underneath
    const body = [[-HL, 0.42], [-2.15, 0.22], [2.15, 0.22], [HL, 0.36], [HL, 0.55], [2.0, 0.78], [0.9, 0.975], [-2.0, 1.06], [-HL, 0.93]];
    b.prism(body, -0.88, 0.88, '#ffffff', 'paint', [undefined, ['under']]);
    // the glasshouse, leaning in as the detailed one does: the windshield, the roof glass, the rear glass, side glass and the
    // painted C pillar behind it. Its foot is on the deck line
    const v = (x, y, z) => [x, y, z], deck = (x) => 0.975 + ((1.06 - 0.975) * (0.9 - x)) / 2.9;
    const Wb = (s) => v(0.9, 0.975, s * 0.72), Pb = (s) => v(-1.5, deck(-1.5), s * 0.75), Rb = (s) => v(-2.0, 1.06, s * 0.62), Ct = (s) => v(-1.0, 1.405, s * 0.5), Ft = (s) => v(0.0, 1.443, s * 0.5);
    b.quad(Wb(1), Wb(-1), Ft(-1), Ft(1), 'glassF');
    b.quad(Ct(-1), Ct(1), Ft(1), Ft(-1), 'glassRoof');
    b.quad(Rb(-1), Rb(1), Ct(1), Ct(-1), 'glassRoof');
    b.quad(Pb(1), Wb(1), Ft(1), Ct(1), 'glass'); b.quad(Wb(-1), Pb(-1), Ct(-1), Ft(-1), 'glass');
    b.quad(Rb(1), Pb(1), Ct(1), Ct(1), 'paint'); b.quad(Pb(-1), Rb(-1), Ct(-1), Ct(-1), 'paint');
    for (const x of [XF, XR]) for (const z of [1, -1]) b.carWheel(x, z * (TRACK / 2 + TW / 2), R, TW, 'rimB', 6);
  }

  AUS.carDesigns['ev-sedan'] = {
    name: 'Electric sedan', class: 'sedan',
    dims: { L, W, H, wheelbase: WB, track: TRACK, tire: 2 * R, ground: 0.14 },
    build, low,
    sources: 'Tesla Model 3, 2017 to 2023 shape. Infobox (en.wikipedia.org, Tesla Model 3, fetched through the API): wheelbase 113.2 in (2,875 mm), length 184.8 in pre-facelift (4,694 mm), width 72.8 in (1,849 mm, without mirrors), height 56.8 in (1,443 mm). Track 1.58 m and the 235/45R18 tire (0.69 m) are the commonly published figures, not in the infobox. Side profile (beltline 0.99 m, roof 1.443 m, windshield foot, lid height, door seams) read from Wikimedia Commons "Tesla Model 3 Side.jpg", scaled on the two wheel centers. The glasshouse\'s layout (windshield, header, front roof glass, crossbar over the B pillars, one rear glass from the crossbar to the lid, painted A and C pillars, the pointed rear quarter glass) and the lights and lower intake from Commons three-quarter photographs of the same car (airport/ref/cars/m3c.jpg front, m3d.jpg rear); pillar positions placed by eye, not measured.',
  };
})();
