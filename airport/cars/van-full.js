/* Passenger van: a high-roof, extended-length full-size van (the hotel and shared-ride shuttle at the curb).
   Reference: Ford Transit 350 passenger van, high roof, long wheelbase, extended length (2020 on). Meters, +x forward. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  const L = 6.70, W = 2.06, H = 2.80, WB = 3.76, R = 0.36, TRACK = 1.74, TW = 0.235;
  const XF = 2.38, XR = XF - WB;                  // axles: front overhang 0.97 m, rear overhang 1.97 m
  const HW = W / 2;
  const BELT = 1.45;                              // beltline: the lower edge of the side glass

  // the roof and hood line, rear to front: x, top height. The roof ramps up behind the windshield header
  const TOP = [[-3.35, 2.55], [-3.28, 2.74], [-3.15, 2.80], [0.50, 2.80], [0.70, 2.55], [0.90, 2.20], [1.05, 1.96], [1.50, 1.57], [1.93, 1.18], [2.30, 1.14], [2.64, 1.08], [2.83, 1.03], [3.15, 0.97], [3.28, 0.88]];
  const lerp = (tab, x) => { for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, v0] = tab[i - 1], [x1, v1] = tab[i]; return v0 + ((v1 - v0) * (x - x0)) / (x1 - x0 || 1); } return tab[tab.length - 1][1]; };
  const arch = (xw, top) => [[-0.55, 0.3], [-0.47, 0.5], [-0.35, top - 0.14], [0, top], [0.35, top - 0.14], [0.47, 0.5], [0.55, 0.3]].map(([dx, y]) => [xw + dx, y]);

  function rings() {
    // bottom edge y0 at each ring x: the sill at 0.30 m, rising over each wheel arch (7 rings per arch)
    const xs = [[-3.35, 0.46], [-3.28, 0.40], [-3.15, 0.34], [-3.05, 0.30], [-1.96, 0.30], [-1.90, 0.30], ...arch(XR, 0.82).map(([x, y]) => [x, y]).filter(([x]) => x > -1.95),
      [-0.87, 0.30], [0.35, 0.30], [0.50, 0.30], [0.60, 0.30], [0.70, 0.30], [0.90, 0.30], [1.05, 0.30], [1.50, 0.30],
      ...arch(XF, 0.82), [3.15, 0.44], [3.28, 0.50]];
    // keep ring x strictly increasing and drop the near-duplicates the arches can make
    const out = []; for (const p of xs) if (!out.length || p[0] > out[out.length - 1][0] + 0.005) out.push(p);
    return out.map(([x, y0]) => {
      const y1 = lerp(TOP, x);
      const nose = x > 3.0, tail = x < -3.0;
      const w = nose ? 0.93 + (3.28 - x) * 0.3 : tail ? HW - 0.05 : HW;           // half width at the widest point
      const yw = Math.min(BELT, y1 - 0.06);
      const wt = y1 > 2.4 ? HW - 0.12 : y1 > 1.3 ? HW - 0.17 : HW - 0.10;        // the roof is narrower than the belt
      return { x, y0, y1, w, wt, yw, e: 8 };
    });
  }

  // the side windows by face midpoint: the pillars are the faces at x -1.93 and -0.87 (the bounds sit clear of
  // those midpoints, so rounding cannot turn a pillar into glass)
  const inWin = (x) => (x > -3.05 && x < -1.96) || (x > -1.90 && x < -0.92) || (x > -0.85 && x < 0.35);
  AUS.carDesigns['van-full'] = {
    name: 'Passenger van', class: 'van', share: 0,
    dims: { L, W, H, wheelbase: WB, track: TRACK, tire: 2 * R, ground: 0.19 },
    paints: [['#e9e9e6', 0.5], ['#b4b7ba', 0.14], ['#6b6e72', 0.12], ['#1c1d20', 0.18], ['#2a4a7a', 0.06]],
    build(b) {
      const rs = rings(), S = 10, nr = rs.length;
      b.shell(rs, { sides: S, caps: true, capTile: 'paint', tile: (x, y, side, i, k) => {
        if (k <= 1) return 'paintLow';
        if (k === 5 && inWin(x)) return 'glass';                        // the side windows, three panes
        if (k === 5 && x > 0.60 && x < 1.46) return 'glass';            // the front door glass
        if (x > 1.05 && x < 1.95 && k >= 7 && k <= 9) return 'glassF';  // the windshield
        if (x > 2.0 && k >= 7) return 'paint';                          // the hood
        return 'paint';
      } });
      for (const x of [XF, XR]) b.wheelWell(x, R + 0.07, 0.97, 0.4);
      for (const x of [XF, XR]) for (const z of [1, -1]) b.carWheel(x, z * (TRACK / 2 + TW / 2), R, TW, 'rimS');

      /* Placing parts on the body. zAt is the shell's own face (the flat face between two section points, not the
         ideal curve, which stands up to 8 mm outside it) at station x and height y, on the right side. It is used
         instead of AUS.carKit.halfWidth, which reads several centimeters inside the body below the widest point. */
      const sec = (x, k) => AUS.carKit.surface(rs, S, x, k);
      const zAt = (x, y) => { for (let k = 0; k < S; k++) { const a = sec(x, k), c = sec(x, k + 1); if (y >= a[1] && y <= c[1]) return a[2] + ((c[2] - a[2]) * (y - a[1])) / (c[1] - a[1] || 1); } return sec(x, S / 2)[2]; };
      // a patch on the body side, its corners on the face: pts are [x, y] rear-bottom, front-bottom, front-top,
      // rear-top. Laid so lettering reads front to back on the left and back to front on the right, as it should
      const onSide = (tile, pts, s, lift = 0.006) => {
        const p = ([x, y]) => [x, y, s * (zAt(x, y) + lift)], q = s > 0 ? pts : [pts[1], pts[0], pts[3], pts[2]];
        b.quad(p(q[0]), p(q[1]), p(q[2]), p(q[3]), tile);
      };
      // a patch on the nose (dir +1) or the tail (dir -1) at x, from zi out to the end face's own edge at each height,
      // and past it by lift, so it meets a side patch (onSide, the same lift, run out to the same x) at the corner
      const onEnd = (tile, x, y0, y1, zi, s, dir, lift = 0.006) => {
        const xe = dir > 0 ? rs[nr - 1].x : rs[0].x, P = (y, z) => [x, y, s * z], zo = (y) => zAt(xe, y) + lift;
        let q = [P(y0, zi), P(y0, zo(y0)), P(y1, zo(y1)), P(y1, zi)];
        if (dir * s > 0) q = [q[1], q[0], q[3], q[2]];
        b.quad(q[0], q[1], q[2], q[3], tile);
      };

      // bumpers: black, the front one deep
      b.box(3.22, 0.47, 0, 0.27, 0.34, 1.9, '#ffffff', 'trim');
      b.box(-3.27, 0.52, 0, 0.2, 0.26, 1.96, '#ffffff', 'trim');
      // front: a bar grille set in a black surround that stands 2.5 cm proud of the nose, so it reads recessed
      b.decal('grilleBar', 3.284, 0.75, 0, 0.83, 0.17, 'f');
      for (const y of [0.6525, 0.8475]) b.box(3.2875, y, 0, 0.035, 0.025, 0.88, '#ffffff', 'trim', { b: null });
      for (const s of [1, -1]) b.box(3.2875, 0.75, s * 0.4275, 0.035, 0.17, 0.025, '#ffffff', 'trim', { b: null, t: null, u: null });
      // headlights at the upper corners, flush on the nose and wrapping back along the fender under the hood line
      for (const s of [1, -1]) {
        onEnd('head', 3.285, 0.70, 0.86, 0.46, s, 1);
        onSide('head', [[3.06, 0.79], [3.285, 0.70], [3.285, 0.86], [3.06, 0.92]], s);
      }
      b.decal('grille', 3.36, 0.45, 0, 0.9, 0.10, 'f');                                    // the lower intake, in the bumper
      // rear: two door windows with the doors' seams, tail lights wrapping the corners, the plate in the bumper, a
      // high third light on the roof's rear cap
      for (const s of [1, -1]) {
        b.decal('glass', -3.355, 1.92, s * 0.46, 0.80, 0.98, 'b');
        onEnd('tail', -3.356, 0.85, 1.35, 0.82, s, -1, 0.005);
        onSide('tail', [[-3.356, 0.85], [-3.29, 0.85], [-3.29, 1.35], [-3.356, 1.35]], s, 0.005);
      }
      b.decal('trim', -3.357, 1.545, 0, 0.012, 1.77, 'b');                                 // where the two doors meet
      b.decal('trim', -3.357, 2.44, 0, 1.68, 0.012, 'b');                                  // and their top edge
      b.decal('plate', -3.375, 0.52, 0, 0.34, 0.17, 'b');
      b.decal('tail', -3.356, 2.50, 0, 0.5, 0.05, 'b');
      // mirrors: big towing mirrors on arms (the head sits on its arm), door handles, side markers
      for (const s of [1, -1]) {
        b.box(1.66, 1.45, s * 1.19, 0.14, 0.36, 0.14, '#ffffff', 'trim');
        b.box(1.68, 1.28, s * 1.10, 0.10, 0.07, 0.16, '#ffffff', 'trim');
        b.box(1.0, 1.0, s * (zAt(1.0, 1.0) + 0.012), 0.16, 0.03, 0.03, '#ffffff', 'chrome');
        onSide('amber', [[2.49, 0.82], [2.61, 0.82], [2.61, 0.88], [2.49, 0.88]], s, 0.005);
      }
      // door seams that follow the body's curve: the front doors' rear edges, and the slider's rear edge (right only)
      for (const s of [1, -1]) b.shellPatch(rs, S, 0.40, 0.42, 2, 5, 'trim', s, { nx: 1, nk: 3 });
      b.shellPatch(rs, S, -0.90, -0.88, 2, 5, 'trim', 1, { nx: 1, nk: 3 });
      // the step under the sliding door (right side only), tucked under the body's rounded sill
      b.box(-0.25, 0.32, 0.92, 1.1, 0.05, 0.30, '#ffffff', 'trim');
      b.box(-0.22, 1.43, HW + 0.01, 1.0, 0.04, 0.03, '#ffffff', 'chrome');                // the slider's upper track
      // three amber identification lamps across the front of the high roof, just above the windshield header
      const roofY = (x) => lerp(TOP, x) + 0.006;
      for (const c of [-0.22, 0, 0.22]) b.quad([0.97, roofY(0.97), c + 0.045], [0.97, roofY(0.97), c - 0.045], [0.93, roofY(0.93), c - 0.045], [0.93, roofY(0.93), c + 0.045], 'amber');
      // the hotel shuttle lettering on both sides, on the sliding door's panel clear of the wheel arch
      for (const s of [1, -1]) onSide('tHotel', [[-0.84, 0.80], [0.36, 0.80], [0.36, 1.10], [-0.84, 1.10]], s, 0.008);
    },
    low(b) {
      // the body, closed all round (a null face is left out): under, nose, hood, windshield, roof ramp, roof, rear
      b.prism([[-3.35, 0.42], [3.30, 0.42], [3.35, 0.82], [3.15, 0.97], [1.93, 1.18], [1.05, 1.96], [0.5, 2.8], [-3.15, 2.8], [-3.35, 2.6]], -0.99, 0.99, '#ffffff', 'paint', [['under'], ['paint'], ['paint'], ['paint'], ['glassF'], ['paint'], ['paint'], ['paint'], ['paint']]);
      // the side glass, a band just proud of the body: belt to the windows' top, its front edge following the door glass
      b.prism([[-3.05, BELT], [1.50, BELT], [1.05, 1.83], [0.70, 2.27], [0.55, 2.45], [-3.05, 2.45]], -0.995, 0.995, '#ffffff', 'glass', [null, null, null, null, null, null]);
      b.decal('glass', -3.355, 1.92, 0, 1.72, 0.98, 'b');                                  // the rear doors' windows
      for (const x of [XF, XR]) for (const z of [1, -1]) b.carWheel(x, z * (TRACK / 2 + TW / 2), R, TW, 'rimS', 6);
    },
    sources: 'Ford Transit 350 passenger van, high roof, extended length, 2020 on. Figures fetched from Wikipedia "Ford Transit" (fourth generation, citing Ford.com specifications): wheelbase 148 in (3.759 m), extended body length 263.9 in (6.70 m), high roof height 110.1 in (2.80 m), width 80.8 to 83.7 in across the range (2.06 m used, without mirrors). Track 1.74 m, 235/65R16C tires and 0.19 m clearance are from the same family but not re-fetched. Roof ramp, windshield rake and window and door layout read from Wikimedia Commons "2023 Ford Transit T-350HD XL high roof extended length passenger van, front left", "2020 Ford Transit 350 XLT Passenger Van in Oxford White, Front Right" and "2022 Ford Transit 350 Trend EcoBlue" (three-quarter and front views). No square side photograph was found (Commons search was rate limited), so the side profile heights rest on the published dimensions.',
  };
})();
