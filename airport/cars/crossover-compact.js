(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.carDesigns = AUS.carDesigns || {};
  const P = {
    id: 'crossover-compact', name: 'Compact crossover', cls: 'crossover',
    sources: 'Toyota RAV4, 5th generation (XA50), 2019 on. Overall length 4.60 m, width 1.855 m, height 1.685 m, wheelbase 2.69 m, track 1.60 m, ground clearance 0.20 m: manufacturer specification as repeated in the Wikipedia infobox. Side profile measured from Wikimedia Commons "CTV News RDB-0925 left side on Songshou Road 20221211.jpg" (a near square side view, leveled 2.7 degrees; scale from the wheelbase and the height, with the 6 percent perspective difference between front and rear wheel allowed for, which puts the front overhang at 0.71 m and the rear at 1.21 m). Windshield, hood, D-pillar and cladding shapes cross-checked with "CTV News RDB-0925 left side at CTV 2nd Building 20230805.jpg". Tire 0.71 m (19 inch wheels, as photographed).',
    L: 4.60, W: 1.855, H: 1.685, wb: 2.68, xr: -1.09, track: 1.60, tire: 0.71, tw: 0.225, ground: 0.20, gap: 0.08,
    sill: 0.30, rb: 0.45, fb: 0.38, bump: 0.62, yw: 0.66, cl: 0.12, flare: 0.92, rim: 'rim5', gwl: 0.70,
    top: [[-2.30, 1.14], [-2.26, 1.22], [-2.15, 1.26], [-1.5, 1.25], [-1.0, 1.21], [-0.2, 1.15], [0.6, 1.09], [1.08, 1.12], [1.5, 1.04], [1.9, 0.99], [2.15, 0.95], [2.26, 0.89], [2.30, 0.72]],
    lowTop: [[-2.30, 1.14], [-2.15, 1.26], [-1.0, 1.21], [0.6, 1.09], [1.08, 1.12], [2.15, 0.95], [2.30, 0.72]],
    half: [[-2.30, 0.80], [-2.2, 0.89], [-1.9, 0.925], [0, 0.9275], [1.4, 0.92], [2.0, 0.89], [2.2, 0.86], [2.30, 0.80]],
    tumble: [[-2.30, 0.10], [0.6, 0.07], [1.1, 0.14], [2.3, 0.20]],
    e: [[-2.3, 3.2], [-2.0, 4], [1.0, 4], [1.6, 3.2], [2.3, 3.0]],
    gx: [-2.17, -1.88, -1.62, -1.45, -1.28, -0.88, -0.74, -0.10, 0.03, 0.235, 1.08],
    roof: [[-2.17, 1.27], [-1.88, 1.58], [-1.62, 1.63], [-1.45, 1.665], [-1.28, 1.685], [-0.88, 1.69], [0.235, 1.685], [1.08, 1.12]],
    gwt: [[-2.17, 0.60], [-1.88, 0.60], [-1.4, 0.66], [-0.3, 0.70], [0.235, 0.68], [1.08, 0.80]],
    paintGaps: [1, 2, 3, 5, 7],
    bandK0: 4.5, headX: [2.10, 2.30], headY: [0.80, 0.92], tailX: [-2.30, -2.0], tailY: [1.03, 1.19],
    seams: [1.16, 0.11, -0.96], handles: [[0.26, 0.95], [-0.76, 1.07]], mirror: [0.95, 1.15],
    rail: [-1.72, 0.12, 9.6], lip: [-1.86, 0.08, 8],   // roof rails: x0, x1, section index; roof spoiler: x, length, index
    extras(b, c) {
      b.decal('grille', c.X1 + 0.002, 0.53, 0, 1.0, 0.22, 'f');          // the big lower grille
      b.decal('chrome', c.X1 + 0.002, 0.42, 0, 1.0, 0.05, 'f');          // skid plate
      b.decal('plate', c.X0 - 0.002, 0.82, 0, 0.34, 0.17, 'b');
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
  // The body's top is a dome, much narrower at the beltline than the glass, so a glasshouse resting on it overhung it as a
  // ledge. The glass shell's lower half (painted) now reaches down into the body: hb is found at each station so that
  // the face just below the window line, nearly upright, runs into the body's side (a shallower skirt overhung the
  // body's curve by a few centimeters and drew a dark line under the windows). The window line stays where it was measured.
  const glassRings = (body, G) => gx.map((x, i) => {
    const K = AUS.carKit, yb = by(x) - 0.01, w = lerp(P.half, x) - lerp(P.tumble, x) - 0.02, last = i === gx.length - 1;
    let hb = 0.04;
    for (; hb < 0.6; hb += 0.01) { const p = K.section({ x, y0: yb - hb, y1: yb + 0.1, yw: yb, w, wt: w, e: 3.2 }, G / 2 - 1, G); if (K.halfWidth(body, x, p[1]) >= p[2] + 0.005) break; }
    return { x, y0: yb - hb, yw: yb, y1: i === 0 || last ? yb + 0.0001 : Math.max(gyAt(x), yb + 0.0005), w, wt: lerp(P.gwt, x), e: 3.2 };
  });
  AUS.carDesigns[P.id] = {
    name: P.name, class: P.cls, dims: dim, sources: P.sources,
    build(b) {
      const S = 8, rings = bodyRings(), K = AUS.carKit;
      // section index at height y on station x (the shell's own formula, inverted), to place patches by height
      const kAt = (x, y) => { const r = K.ringAt(rings, x), up = y > r.yw, sn = (up ? 1 : -1) * Math.pow(Math.min(1, Math.abs(y - r.yw) / ((up ? r.y1 - r.yw : r.yw - r.y0) || 1)), r.e / 2); return (S * (Math.asin(sn) + Math.PI / 2)) / Math.PI; };
      // the caps in paintTwo: one even tone (the paint tile's gradient fanned out from the middle in streaks)
      b.shell(rings, { sides: S, caps: true, capTile: 'paintTwo', tile: (x, y, side, i, k) => {
        if (k <= 1) return 'trim';
        if ((x > X1 - 0.3 || x < X0 + 0.3) && y < P.bump) return 'trim';
        if (k <= 2) return 'paintLow';
        return 'paint';
      } });
      // black arch cladding: a band of flat quads around each wheel opening, just proud of the body side. It ends at the
      // sill, and its width is read a little above the body's bottom edge (at the edge the width is zero, and the ends
      // dived in under the car)
      for (const xa of [xf, xr]) for (const sd of [1, -1]) {
        const N = 12, pt = (th, r) => { const px = xa + r * Math.cos(th), py = R + r * Math.sin(th), y = Math.min(Math.max(py, K.ringAt(rings, px).y0 + 0.05), by(px) - 0.08); return [px, py, sd * (K.halfWidth(rings, px, y) + 0.025)]; };
        for (let i = 0; i < N; i++) {
          const a0 = Math.PI * 1.03 - (i / N) * Math.PI * 1.06, a1 = Math.PI * 1.03 - ((i + 1) / N) * Math.PI * 1.06;
          const q = [pt(a0, ra - 0.005), pt(a1, ra - 0.005), pt(a1, ra + P.cl), pt(a0, ra + P.cl)];
          if (sd > 0) b.quad(q[0], q[1], q[2], q[3], 'trim'); else b.quad(q[3], q[2], q[1], q[0], 'trim');
        }
      }
      for (const x of [xf, xr]) b.wheelWell(x, ra, P.W / 2 - 0.04, 0.34);
      for (const sd of [1, -1]) {
        // the black band across the nose, with the headlights wrapping the corners; tail lights on the rear shoulder
        b.shellPatch(rings, S, X1 - 0.13, X1 - 0.012, P.bandK0, S, 'trim', sd, { nx: 1, nk: 3, lift: 0.006 });
        b.shellPatch(rings, S, P.headX[0], P.headX[1], kAt(P.headX[0], P.headY[0]), kAt(P.headX[0], P.headY[1]), 'head', sd, { nx: 4, nk: 2, lift: 0.01 });
        b.shellPatch(rings, S, P.tailX[0], P.tailX[1], kAt(P.tailX[1], P.tailY[0]), kAt(P.tailX[1], P.tailY[1]), 'tail', sd, { nx: 3, nk: 2, lift: 0.008 });
        // door seams (thin dark strips) and handles
        for (const sx of P.seams) b.shellPatch(rings, S, sx, sx + 0.012, kAt(sx, 0.42), kAt(sx, by(sx) - 0.06), 'under', sd, { nx: 1, nk: 3, lift: 0.003 });
        for (const [hx, hy] of P.handles) b.shellPatch(rings, S, hx - 0.09, hx + 0.09, kAt(hx, hy - 0.02), kAt(hx, hy + 0.02), 'chrome', sd, { nx: 2, nk: 1, lift: 0.012 });
        const my = P.mirror[1], mx = P.mirror[0];
        b.mirror(mx, my, K.halfWidth(rings, mx, by(mx) - 0.12), sd, { w: 0.17, h: 0.13, d: 0.14 });
      }
      const G = 12, gr = glassRings(rings, G), n = gr.length;
      b.shell(gr, { sides: G, caps: true, capTile: 'paintTwo', tile: (x, y, side, i, k) => {
        if (k < G / 2) return 'paint';                                                // the skirt down into the body
        if (i === n - 2) return k >= 10 ? 'glassF' : k === 9 ? 'paint' : 'glass';   // windshield, A-pillar, door-glass triangle
        if (i === 0) return k >= 8 ? 'glass' : 'paint';                               // the rear window between the D-pillars
        if (P.paintGaps.indexOf(i) >= 0 || k >= 9) return 'paint';                    // pillars, roof, rail edge
        return 'glass';
      } });
      for (const sd of [1, -1]) b.roofRail(gr, G, P.rail[0], P.rail[1], P.rail[2], sd);
      b.roofLip(gr, G, P.lip[0], P.lip[1], P.lip[2], { drop: 0.015 });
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
