(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.carDesigns = AUS.carDesigns || {};
  const P = {
    id: 'suv-mid', name: 'Midsize SUV', cls: 'suv',
    sources: 'Toyota Highlander, 4th generation (XU70), 2020 on. Overall length 4.95 m, width 1.93 m, height 1.73 m, wheelbase 2.85 m, track 1.65 m, ground clearance 0.20 m, 235/55R19 tires (0.74 m): manufacturer specification as repeated in the Wikipedia infobox. Side profile (beltline, hood, cowl, windshield rake, roofline, third-row window, hatch, arches, door seams and handles) measured from the Wikimedia Commons side view "Toyota Highlander AWD Platinum XU70 Midnight Black Metallic Diplomatic (2).jpg" (scale 325 px per meter from the wheelbase, overlay checked to a few centimeters; the rear end sits about 6 cm off because of perspective). Width and nose shape from Commons three-quarter and front views of the XU70.',
    L: 4.95, W: 1.93, H: 1.73, wb: 2.85, xr: -1.195, track: 1.65, tire: 0.74, tw: 0.235, ground: 0.20, gap: 0.11, cl: 0.14,
    sill: 0.30, rb: 0.38, fb: 0.30, bump: 0.64, yw: 0.70, flare: 0.95, rim: 'rim5', gwl: 0.73, gd: 0.30,
    wallH: [[-2.36, 0.06], [-2.06, 0.11], [0.42, 0.11], [1.04, 0.07]],   // door-top wall under the glass, low at the hatch and the cowl
    top: [[-2.475, 1.12], [-2.43, 1.22], [-2.30, 1.30], [-1.9, 1.38], [-1.6, 1.36], [-1.0, 1.30], [-0.8, 1.29], [-0.07, 1.23], [0.5, 1.215], [1.04, 1.21], [1.3, 1.19], [1.7, 1.12], [2.1, 1.03], [2.3, 0.99], [2.43, 0.93], [2.475, 0.76]],
    lowTop: [[-2.475, 1.12], [-2.30, 1.30], [-1.6, 1.36], [-0.8, 1.29], [0.5, 1.215], [1.04, 1.21], [2.1, 1.03], [2.475, 0.76]],
    half: [[-2.475, 0.84], [-2.38, 0.93], [-2.0, 0.965], [0, 0.965], [1.5, 0.96], [2.1, 0.93], [2.35, 0.89], [2.475, 0.84]],
    tumble: [[-2.475, 0.10], [0.7, 0.07], [1.2, 0.14], [2.475, 0.20]],
    e: [[-2.475, 3.2], [-2.1, 4], [1.1, 4], [1.7, 3.2], [2.475, 3.0]],
    gx: [-2.36, -2.06, -1.80, -1.69, -1.0, -0.82, -0.07, 0.03, 0.42, 1.04],
    roof: [[-2.36, 1.29], [-2.06, 1.62], [-1.80, 1.69], [-1.69, 1.71], [-1.0, 1.72], [0.03, 1.725], [0.42, 1.70], [1.04, 1.21]],
    gwt: [[-2.36, 0.64], [-2.06, 0.64], [-1.5, 0.70], [-0.3, 0.73], [0.42, 0.71], [1.04, 0.84]],
    paintGaps: [1, 2, 4, 6],
    bandK0: 4.5, headX: [2.12, 2.42], headY: [0.86, 1.0], tailX: [-2.475, -2.2], tailY: [1.12, 1.26],
    seams: [1.18, 0.10, -1.05], handles: [[0.24, 1.05], [-0.84, 1.13]], mirror: [0.89, 1.27],
    rail: [0.25, -1.90, 9.5],   // roof rails: from station x0 to x1 along the glasshouse's section index k
    extras(b, c) {
      // the grille: a dark mesh set into the black lower nose (the nose cap is trim below the bumper line)
      b.decal('grille', c.X1 + 0.002, 0.53, 0, 1.0, 0.30, 'f'); b.decal('plate', c.X0 - 0.002, 0.86, 0, 0.34, 0.17, 'b');
    },
  };
  const lerp = (tab, x) => { if (x <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, v0] = tab[i - 1], [x1, v1] = tab[i]; return v0 + ((v1 - v0) * (x - x0)) / (x1 - x0); } return tab[tab.length - 1][1]; };
  const R = P.tire / 2, xr = P.xr, xf = P.xr + P.wb, X0 = -P.L / 2, X1 = P.L / 2, ra = R + P.gap;
  const dim = { L: P.L, W: P.W, H: P.H, wheelbase: P.wb, track: P.track, tire: P.tire, ground: P.ground };
  // the arch: seven rings round the wheel; the bottom edge rises over it and comes down again
  const arch = (xw) => [-1.2, -0.97, -0.66, 0, 0.66, 0.97, 1.2].map((f) => {
    const a = Math.abs(f), y = a <= 1 ? R + ra * Math.sqrt(1 - f * f) : P.sill + 0.04;
    return [xw + f * ra, Math.max(y, P.sill)];
  });
  const bottom = [[X0, P.rb], [X0 + 0.1, P.rb - 0.06], [X0 + 0.22, P.sill + 0.1], ...arch(xr), [(xr + xf) / 2 - 0.3, P.sill], [(xr + xf) / 2 + 0.3, P.sill], ...arch(xf), [X1 - 0.07, P.fb - 0.02], [X1, P.fb]];
  const bodyRings = () => bottom.map(([x, y0]) => {
    const y1 = lerp(P.top, x), w = lerp(P.half, x);
    const under = y0 < 0.6;
    return { x, y0, y1, w, wt: w - lerp(P.tumble, x), yw: Math.max(y0 + 0.07, Math.min(P.yw, y1 - 0.1)), e: lerp(P.e, x) };
  });
  const gx = P.gx, gyAt = (x) => lerp(P.roof, x), by = (x) => lerp(P.top, x);
  // The glasshouse is widest at the beltline (yw) and carries a painted lower half down into the body (to yw - P.gd).
  // Its width there is the body's own width P.wallH below the beltline, so the glass stands on the body's shoulder in
  // a short upright wall (the door tops) instead of overhanging it on a flat plate.
  const glassRings = (body) => gx.map((x, i) => {
    const yb = by(x) - 0.01, y1 = Math.max(gyAt(x), yb + 0.0005);
    const first = i === 0, last = i === gx.length - 1;
    return { x, y0: yb - P.gd, y1: first || last ? yb + 0.0001 : y1, yw: yb, w: AUS.carKit.halfWidth(body, x, yb - lerp(P.wallH, x)), wt: lerp(P.gwt, x), e: 3.2 };
  });
  AUS.carDesigns[P.id] = {
    name: P.name, class: P.cls, dims: dim, sources: P.sources,
    build(b) {
      const S = 8, rings = bodyRings(), K = AUS.carKit, G = 12, gr = glassRings(rings), n = gr.length;
      // section index at height y on station x (the shell's own formula, inverted), to place patches by height
      const kAt = (x, y) => { const r = K.ringAt(rings, x), up = y > r.yw, sn = (up ? 1 : -1) * Math.pow(Math.min(1, Math.abs(y - r.yw) / ((up ? r.y1 - r.yw : r.yw - r.y0) || 1)), r.e / 2); return (S * (Math.asin(sn) + Math.PI / 2)) / Math.PI; };
      // a plain patch (trim, seams) cut at the shell's own ring stations and section indices, so every piece lies over
      // one face of the shell and none sinks into it where the surface bends
      const ringX = rings.map((r) => r.x), cut = (a, c, marks) => [a, ...marks.filter((m) => m > a + 1e-4 && m < c - 1e-4), c];
      const flush = (x0, x1, k0, k1, tile, sd, lift) => {
        const xs = cut(x0, x1, ringX), ks = cut(k0, k1, Array.from({ length: S + 1 }, (_, k) => k));
        for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ks.length; j++) b.shellPatch(rings, S, xs[i], xs[i + 1], ks[j], ks[j + 1], tile, sd, { nx: 1, nk: 1, lift });
      };
      b.shell(rings, { sides: S, tile: (x, y, side, i, k) => {
        if (k <= 1) return 'trim';
        if ((x > X1 - 0.3 || x < X0 + 0.3) && y < P.bump) return 'trim';
        if (k <= 2) return 'paintLow';
        return 'paint';
      } });
      // the two end faces in strips across: black below the bumper line, as the bumper corners are, and flat paint above
      // (the shell's own cap is a fan that streaked the paint tile into rays)
      const endFace = (r, dir, kTrim) => {
        const p = (k, s) => { const q = K.section(r, k, S); return [q[0], q[1], q[2] * s]; }, nn = [dir, 0, 0], ns = [nn, nn, nn, nn], s = dir;
        for (let k = 0; k < S; k++) b.quad(p(k, s), p(k, -s), p(k + 1, -s), p(k + 1, s), k < kTrim ? 'trim' : 'paintTwo', '#ffffff', ns);
      };
      endFace(rings[0], -1, 4); endFace(rings[rings.length - 1], 1, 4);
      // black arch cladding: a band of flat quads around each wheel opening, just proud of the body side. The body's
      // width is read at each point's height, held just above the body's bottom edge, so the band follows the body and
      // its ends stop at the sill instead of folding in under the car. The inner edge stands as far out as the widest
      // body across the band, so the body's bulge does not come through the middle of it
      for (const xa of [xf, xr]) for (const sd of [1, -1]) {
        const N = 12, A0 = Math.PI * 1.02, A1 = -Math.PI * 0.02, r0 = ra - 0.005, r1 = ra + P.cl;
        const zAt = (th, r) => { const px = xa + r * Math.cos(th), py = R + r * Math.sin(th), y0 = K.ringAt(rings, px).y0; return K.halfWidth(rings, px, Math.min(Math.max(py, y0 + 0.02), by(px) - 0.08)); };
        const pt = (th, r) => { let z = zAt(th, r); if (r === r0) for (let j = 1; j <= 4; j++) z = Math.max(z, zAt(th, r0 + ((r1 - r0) * j) / 4)); return [xa + r * Math.cos(th), R + r * Math.sin(th), sd * (z + 0.025)]; };
        for (let i = 0; i < N; i++) {
          const a0 = A0 + ((A1 - A0) * i) / N, a1 = A0 + ((A1 - A0) * (i + 1)) / N;
          const q = [pt(a0, r0), pt(a1, r0), pt(a1, r1), pt(a0, r1)];
          if (sd > 0) b.quad(q[0], q[1], q[2], q[3], 'trim'); else b.quad(q[3], q[2], q[1], q[0], 'trim');
        }
      }
      for (const x of [xf, xr]) b.wheelWell(x, ra, P.W / 2 - 0.04, 0.34);
      for (const sd of [1, -1]) {
        // the black band across the nose, with the headlights wrapping the corners; tail lights on the rear shoulder
        flush(X1 - 0.13, X1 - 0.012, P.bandK0, S, 'trim', sd, 0.006);
        b.shellPatch(rings, S, P.headX[0], P.headX[1], kAt(P.headX[0], P.headY[0]), kAt(P.headX[0], P.headY[1]), 'head', sd, { nx: 4, nk: 2, lift: 0.01 });
        b.shellPatch(rings, S, P.tailX[0], P.tailX[1], kAt(P.tailX[1], P.tailY[0]), kAt(P.tailX[1], P.tailY[1]), 'tail', sd, { nx: 3, nk: 2, lift: 0.008 });
        // door seams (thin dark strips) up the body and on up the door tops to the glass, and handles
        for (const sx of P.seams) {
          flush(sx, sx + 0.012, kAt(sx, 0.42), kAt(sx, by(sx) - 0.06), 'under', sd, 0.004);
          if (sx > gx[0] && sx < gx[n - 1]) b.shellPatch(gr, G, sx, sx + 0.012, G / 2 - 1, G / 2, 'under', sd, { nx: 1, nk: 1, lift: 0.004 });
        }
        for (const [hx, hy] of P.handles) b.shellPatch(rings, S, hx - 0.09, hx + 0.09, kAt(hx, hy - 0.02), kAt(hx, hy + 0.02), 'chrome', sd, { nx: 2, nk: 1, lift: 0.012 });
        // the mirror's stalk meets whichever surface is outermost at its height: the door top or the glass
        const my = P.mirror[1], mx = P.mirror[0], ys = my - 0.13 * 0.25;
        b.mirror(mx, my, Math.max(K.halfWidth(rings, mx, ys), K.halfWidth(gr, mx, ys)), sd, { w: 0.17, h: 0.13, d: 0.14 });
        b.roofRail(gr, G, P.rail[0], P.rail[1], P.rail[2], sd, { n: 4 });
      }
      b.shell(gr, { sides: G, caps: true, capTile: 'paintTwo', tile: (x, y, side, i, k) => {
        if (k < G / 2) return 'paint';                                                // the lower half: the door tops under the glass
        if (i === n - 2) return k >= 10 ? 'glassF' : k === 9 ? 'paint' : 'glass';   // windshield, A-pillar, door-glass triangle
        if (i === 0) return k >= 9 ? 'glass' : 'paint';                               // the hatch glass between painted D-pillars
        if (P.paintGaps.indexOf(i) >= 0 || k >= 9) return 'paint';                    // pillars, roof, rail edge
        return 'glass';
      } });
      for (const x of [xf, xr]) for (const z of [1, -1]) b.carWheel(x, z * (P.track / 2 + P.tw / 2), R, P.tw, P.rim);
      P.extras(b, { xf, xr, X0, X1, R, by, gyAt, lerp });
    },
    low(b) {
      const pts = [[X0, P.rb + 0.04], [X1, P.fb + 0.04]];
      for (let i = P.lowTop.length - 1; i >= 0; i--) pts.push(P.lowTop[i]);
      b.prism(pts, -P.W / 2 * 0.97, P.W / 2 * 0.97, '#ffffff', 'paint', [['under']]);
      const n = gx.length, g = (i) => [gx[i], gyAt(gx[i])];
      const poly = [[gx[0], by(gx[0])], [gx[n - 1], by(gx[n - 1])], g(n - 2), g(1)];
      b.prism(poly, -P.gwl, P.gwl, '#ffffff', 'glass', [null, ['glassF'], ['paint'], ['glass']]);
      for (const x of [xf, xr]) for (const z of [1, -1]) b.carWheel(x, z * (P.track / 2 + P.tw / 2), R, P.tw, P.rim, 6);
    },
  };
})();
