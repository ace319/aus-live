/* Runways 18L/36R and 18R/36L: everything painted on them and lit along them, all four ends, full length.

   HOW IT IS BUILT. buildEnd(E) builds one runway end from measured parameters (threshold bar, twelve stripes,
   designation, centerline start, touchdown zone, aiming point, side stripes, blast pad and chevrons, end, threshold
   and approach lights, PAPI) out to 453.6 m, where the phase 1 slice stopped. buildRun(R) builds what lies between the
   two end zones in tiles of about 500 m: centerline, touchdown zone groups, side stripes, centerline, touchdown zone
   and edge lights, distance remaining signs, and on 18R the yellow shoulder stripes. The 18L north end is the phase 1
   code unchanged (the same numbers, the same random seeds); its approach lights now continue past the slice.

   WHERE THINGS ARE. Every position is in the runway end's own frame, measured from the aerial photographs with the
   scripts in tools-runway/ (18L north) and tools-runway2/ (the rest; rectify.js resamples a crop into the runway's
   frame so a marking can be read in meters):
       s  meters along the runway from the threshold (the north edge of the white bar; negative is outside)
       t  meters east of the centerline at the north ends and west at the south ends (the frame turns with the runway),
          so +t is always the left of an arrival
   18L north: the centerline in ref/aerial.jpg is x = 2893.01 + 0.02246 * y (pixels), the threshold is row 793.15, and the
   map's centerline agrees to about 0.3 m. The other three thresholds come from ref/runway2/r18*.jpg (zoom 19 crops,
   0.26 m a pixel): 18L south at (504.47, 2538.45), 18R north at (-1623.95, -1288.19), 18R south at (-1538.15, 2444.31).
   Bar to bar the runways are 2,742.7 m (9,000 ft) and 3,733.5 m (12,250 ft), as published.

   WHAT THE STANDARDS SAY, and what the photographs say where they differ (feet are the FAA's own units):
     AC 150/5340-1M Change 1 (markings), figures A-1, A-6, A-9
       threshold bar 10 ft           photo: 9 ft (2.75 m)
       12 threshold stripes 150 ft long starting 20 ft in, 5.75 ft wide on an 11.5 ft pitch
                                     photo, all four ends: same count, length and pitch; the white is 5.2 ft (1.6 m) wide
       letter 210 to 270 ft, numerals 290 to 350 ft, 60 ft tall, shapes from figure A-6    photo: same on every end
       centerline 3 ft wide, 120 ft stripes and 80 ft gaps from 390 ft                      photo: same
       touchdown zone bars 75 ft by 6 ft, 5 ft apart, inner edge 36 ft out, groups at 500 ft (three), 1,500 and 2,000 ft
         (two) and 2,500 and 3,000 ft (one); the 1,000 ft group is the aiming point, 150 ft by 30 ft, inner edges 72 ft
         apart, from 1,020 ft         photo: same layout; the pairs at 1,500 ft are visible on 18R and 18L
       side stripes 3 ft wide, outer edges 150 ft apart                                     photo: same
       chevrons 45 degrees, points 50 ft from the threshold then every 100 ft, 3 ft wide minimum
                                     photo: same layout; the yellow is 4.75 ft (1.45 m) wide and runs to the pad edge.
                                     18L's pad is 400 ft by 174 ft at both ends. 18R's is 1,000 ft long and 300 ft wide
                                     (the pad is the shoulder width), with a darker patch of newer concrete in it.
       runway shoulder markings (18R only): yellow 45 degree stripes every 100 ft on the paved shoulder, pointing into
         the runway from each end, gaps where a taxiway joins. Not in the slice of AC figures I could read; placed from
         the photograph, 1.1 m wide.
       black borders on light concrete: all of the white and the chevrons are outlined in the photograph
     AC 150/5340-30J (lighting): edge lights 2 to 10 ft outside the edge and no more than 200 ft apart, white
       toward arrivals and yellow toward traffic rolling out in the last 2,000 ft; end lights red, four each
       side on 10 ft centers; centerline lights every 50 ft, red toward traffic in its last 1,000 ft and
       alternating red and white in the 2,000 ft before that; touchdown zone rows of three every 100 ft to 3,000 ft,
       36, 41 and 46 ft out; a green threshold bar with an approach light system.
       The photographs show an ALSF-2 pattern (a centerline bar of five and red side rows of three every 100 ft, a
       full bar at 500 ft and a wide bar at 1,000 ft), flush in the blast pad and raised on concrete strips beyond it,
       on 18L north (2,400 ft; the photograph shows pads to about 1,900 ft) and 18L south (about 2,200 ft). 18R north
       and south show concrete only for the first 1,200 ft (a bar structure at about 1,000 ft and one at about
       1,190 ft), so the pattern is built to 1,200 ft there. The PAPIs are on the left of an arrival at 1,469 ft
       (18L north), 1,322 ft (18R north) and 1,130 ft (18R south). No PAPI could be found on 18L south in the
       photograph out to 560 m, so none is built there.
     AC 150/5340-18H (signs): distance remaining sign size 4 (48 inch face) 50 to 75 ft from the edge;
       holding position signs size 3 (30 inch face) with the taxiway's location sign outboard, showing only
       the takeoff runway at a runway end (18L north only: the others are the markings piece's).

   ASSUMED (not on a photograph I could read): R, 3 and 6 are drawn on the same grid as L, 1 and 8; the distance signs'
   side (east of 18L as built in phase 1, west of 18R); the TDZ pair and single bar lateral offsets (39 and 50 ft);
   edge lights on a regular 200 ft grid away from 18L's measured dots; centerline and touchdown lights on the AC
   grid; wear patterns (lighter than 18L north's, which was matched to its photograph).

   Words: touchdown, arrival, wheels. Units: meters unless a name ends in Ft. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.pieces = AUS.pieces || {};
  const FT = 0.3048;

  AUS.pieces.runway = {
    label: 'Runways',
    build(ctx) {
      const { THREE, kit, group, data } = ctx;
      const field = ctx.field || AUS.field || {};
      const L = kit.LAYER;
      let SEED = 0;                                           // makes each end's weathering different

      /* ---------- the 18L north frame, as phase 1 measured it ---------- */
      const CL_A = 2893.01, CL_B = 0.02246, THR_ROW = 793.15;
      const O18 = kit.fromAerial(CL_A + CL_B * THR_ROW, THR_ROW), P1 = kit.fromAerial(CL_A + CL_B * (THR_ROW + 1000), THR_ROW + 1000);
      const ul = Math.hypot(P1[0] - O18[0], P1[1] - O18[1]), U18 = [(P1[0] - O18[0]) / ul, (P1[1] - O18[1]) / ul];
      const S_END18 = (data.bounds.z1 - O18[1]) / U18[1];     // where the slice stops, about 453.6 m

      /* ---------- small helpers ---------- */
      const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
      const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
      const M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
      /** One geometry from many, each with its own placement and flat color (linear rgb). */
      function bake(parts) {
        const pos = [], nor = [], col = [], uv = [];
        for (const p of parts) {
          const g = p.g.index ? p.g.toNonIndexed() : p.g.clone();
          if (p.m) g.applyMatrix4(p.m);
          const a = g.attributes.position.array, n = g.attributes.normal.array, c = p.c || [1, 1, 1], u = p.uv;
          for (let i = 0; i < a.length; i++) { pos.push(a[i]); nor.push(n[i]); }
          for (let i = 0; i < a.length / 3; i++) { col.push(c[0], c[1], c[2]); if (u) uv.push(u[0] + g.attributes.uv.getX(i) * (u[2] - u[0]), u[1] + g.attributes.uv.getY(i) * (u[3] - u[1])); else uv.push(0, 0); }
        }
        const out = new THREE.BufferGeometry();
        out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        return out;
      }
      const cyl = (rTop, rBot, y0, y1, seg = 12) => new THREE.CylinderGeometry(rTop, rBot, y1 - y0, seg).translate(0, (y0 + y1) / 2, 0);
      const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

      /** Flat paint in the runway frame: collects polygons, makes one mesh on a ground layer. */
      function paintIn(rw, material, layer) {
        const pos = [], uv = [], col = [], idx = [];
        const api = {
          poly(pts) {                                         // pts: [{ t, s, u, v, c }] convex, any winding
            const b = pos.length / 3;
            for (const p of pts) { pos.push(p.t, 0, p.s); uv.push(p.u, p.v); const c = p.c || [1, 1, 1]; col.push(c[0], c[1], c[2]); }
            let area = 0;                                     // wind every polygon so its face looks up
            pts.forEach((p, i) => { const n = pts[(i + 1) % pts.length]; area += p.t * n.s - n.t * p.s; });
            for (let i = 1; i < pts.length - 1; i++) if (area > 0) idx.push(b, b + i + 1, b + i); else idx.push(b, b + i, b + i + 1);
            return api;
          },
          /** A rectangle showing a whole texture (or the part u0..u1, v0..v1 of it). North is the top. */
          rect(t0, s0, t1, s1, o = {}) {
            const u0 = o.u0 ?? 0, u1 = o.u1 ?? 1, v0 = o.v0 ?? 1, v1 = o.v1 ?? 0, c = o.c;
            return api.poly([{ t: t0, s: s0, u: u0, v: v0, c }, { t: t1, s: s0, u: u1, v: v0, c }, { t: t1, s: s1, u: u1, v: v1, c }, { t: t0, s: s1, u: u0, v: v1, c }]);
          },
          build() {
            if (!idx.length) return null;
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
            g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
            g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
            g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 ? 1 : 0)), 3));
            g.setIndex(idx);
            material.side = THREE.DoubleSide;
            const m = new THREE.Mesh(g, material);
            m.position.y = kit.y(layer); m.renderOrder = layer; m.receiveShadow = true;
            rw.add(m);
            return m;
          },
        };
        return api;
      }
      const paintMat = (tex, opts) => kit.surface(tex, L.paint, Object.assign({ roughness: 0.8, vertexColors: true }, opts));

      /* ---------- how paint is painted ----------
         A canvas is laid over a rectangle of the runway frame and drawn in meters (x = t, y = s). Black borders
         go down first, then the color, then wear: tints and tire marks only where there is paint
         ('source-atop'), then grain, chips and cracks at the slab joints that take paint away
         ('destination-out') so the concrete underneath shows through. */
      const WHITE = [226, 224, 215], BLACK = [30, 30, 32], YELLOW = [222, 172, 44], RUBBER = [40, 38, 36], GREY = [112, 110, 106];
      const grain = (() => {
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        const g = c.getContext('2d'), im = g.createImageData(256, 256), r = kit.rand(7);
        for (let i = 0; i < 65536; i++) { const v = r(); im.data[i * 4 + 3] = v * v * v * 255; }
        g.putImageData(im, 0, 0);
        return c;
      })();
      function sheet(t0, s0, t1, s1, k, draw) {
        // Bound large paint canvases on all four runway ends. Keep the surveyed
        // outlines and the scale of the markings in world space unchanged.
        k = Math.min(k, 1024 / Math.max(t1 - t0, s1 - s0));
        const w = Math.round((t1 - t0) * k), h = Math.round((s1 - s0) * k);
        return kit.canvasTexture(w, h, (g) => {
          const q = { g, t0, s0, t1, s1, k, w, h, r: kit.rand(Math.round(Math.abs(t0 * 31 + s0 * 17 + s1 * 5)) + 3 + SEED) };
          g.setTransform(k, 0, 0, k, -t0 * k, -s0 * k);
          draw(q);
        }, { readback: false });
      }
      /** Black border then color for a list of shapes; a shape is a function that traces a path. */
      function lay(q, shapes, color, border = 0.14) {
        const g = q.g;
        g.lineJoin = 'miter';
        for (const sh of shapes) {
          g.beginPath(); sh(g);
          if (border) { g.strokeStyle = rgba(BLACK, 0.9); g.lineWidth = border * 2; g.stroke(); }
        }
        for (const sh of shapes) { g.beginPath(); sh(g); g.fillStyle = rgba(color, 1); g.fill('evenodd'); }
      }
      const R = (t0, s0, t1, s1) => (g) => g.rect(t0, s0, t1 - t0, s1 - s0);
      function blotches(q, bx, n, rad, alpha, color, stretch = 1, mode = 'source-atop') {
        const g = q.g, r = q.r;
        g.save(); g.globalCompositeOperation = mode;
        for (let i = 0; i < n; i++) {
          const x = bx[0] + r() * (bx[2] - bx[0]), y = bx[1] + r() * (bx[3] - bx[1]), rr = rad[0] + r() * (rad[1] - rad[0]);
          g.save(); g.translate(x, y); g.scale(1, stretch);
          const gr = g.createRadialGradient(0, 0, 0, 0, 0, rr);
          gr.addColorStop(0, rgba(color, alpha * (0.45 + 0.55 * r()))); gr.addColorStop(1, rgba(color, 0));
          g.fillStyle = gr; g.fillRect(-rr, -rr, rr * 2, rr * 2);
          g.restore();
        }
        g.restore();
      }
      /** Long thin marks running along the runway, each drifting a little sideways. */
      function streaks(q, bx, n, len, wid, alpha, color, drift = 0.03, mode = 'source-atop') {
        const g = q.g, r = q.r;
        g.save(); g.globalCompositeOperation = mode; g.lineCap = 'round';
        for (let i = 0; i < n; i++) {
          const x = bx[0] + r() * (bx[2] - bx[0]), l = len[0] + r() * (len[1] - len[0]), y = bx[1] + r() * Math.max(0.1, bx[3] - bx[1] - l * 0.6) - l * 0.2, dx = (r() - 0.5) * 2 * drift * l;
          g.strokeStyle = rgba(color, alpha * (0.3 + 0.7 * r())); g.lineWidth = wid[0] + r() * (wid[1] - wid[0]);
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx * 0.3 + (r() - 0.5) * 0.25, y + l * 0.5, x + dx, y + l); g.stroke();
        }
        g.restore();
      }
      /** Paint cracked and lifted along the slab joints: 25 ft lanes, 20 ft slabs (read off the photograph). */
      function joints(q, alpha = 0.55, lanes = 25 * FT, slabs = 20 * FT) {
        const g = q.g, r = q.r;
        g.save(); g.globalCompositeOperation = 'destination-out'; g.lineCap = 'butt';
        const line = (x0, y0, x1, y1) => {
          const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 0.6));
          for (let i = 0; i < n; i++) {
            if (r() < 0.12) continue;
            g.strokeStyle = `rgba(0,0,0,${alpha * (0.4 + 0.6 * r())})`; g.lineWidth = 0.025 + r() * 0.035;
            g.beginPath(); g.moveTo(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n); g.lineTo(x0 + ((x1 - x0) * (i + 1)) / n, y0 + ((y1 - y0) * (i + 1)) / n); g.stroke();
          }
        };
        for (let t = Math.ceil(q.t0 / lanes) * lanes; t <= q.t1; t += lanes) line(t, q.s0, t, q.s1);
        for (let s = Math.ceil((q.s0 - 3) / slabs) * slabs + 3; s <= q.s1; s += slabs) line(q.t0, s, q.t1, s);
        g.restore();
      }
      /** Grain: pores and chips that let the concrete through, a little dirt in what is left, and a film that
          is never quite opaque. */
      function weather(q, wear = 0.3, dirt = 0.12, film = 0.06) {
        const g = q.g, r = q.r;
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
        const pat = g.createPattern(grain, 'repeat');
        g.globalCompositeOperation = 'source-atop'; g.globalAlpha = dirt; g.fillStyle = pat; g.fillRect(0, 0, q.w, q.h);
        g.globalCompositeOperation = 'destination-out'; g.globalAlpha = wear; g.translate(37, 91); g.fillRect(-37, -91, q.w, q.h);
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = film; g.fillStyle = '#000'; g.fillRect(0, 0, q.w, q.h);
        g.restore();
        g.save(); g.globalCompositeOperation = 'destination-out';
        const chips = Math.round(((q.t1 - q.t0) * (q.s1 - q.s0)) * 0.9 * wear / 0.3);
        for (let i = 0; i < chips; i++) {
          const x = q.t0 + r() * (q.t1 - q.t0), y = q.s0 + r() * (q.s1 - q.s0), a = 0.012 + r() * r() * r() * 0.09;
          g.fillStyle = `rgba(0,0,0,${0.3 + 0.6 * r()})`;
          g.beginPath(); g.ellipse(x, y, a, a * (0.4 + r() * 1.6), r() * 3.14, 0, 6.3); g.fill();
        }
        g.restore();
      }

      /* ---------- figure A-6 glyphs (feet; x to the reader's right, y up the glyph) ----------
         L, 1 and 8 are read off the circular and the photograph of 18L. R, 3 and 6 are drawn the same way (5 ft
         strokes, 10 ft bars, 20 by 60 ft) because the circular's drawing was not available to trace. */
      const G_L = [[[0, 0], [20, 0], [20, 10], [5, 10], [5, 60], [0, 60]]];
      const G_1 = [[[2, 0], [7, 0], [7, 60], [1.6, 60], [0, 58.4], [0, 50], [2, 50]]];
      const G_8 = [[[0, 0], [20, 0], [20, 30.5], [16.5, 34], [20, 37.5], [20, 60], [0, 60], [0, 37.5], [3.5, 34], [0, 30.5]], [[5, 10], [15, 10], [15, 29], [5, 29]], [[5, 39], [15, 39], [15, 50], [5, 50]]];
      const G_R = [[[0, 0], [5, 0], [5, 24], [9, 24], [15, 0], [21, 0], [14.2, 26], [17.5, 28], [20, 31], [20, 53], [16.5, 60], [0, 60]], [[5, 34], [15, 34], [15, 51], [5, 51]]];
      const G_3 = [[[0, 0], [16.5, 0], [20, 6], [20, 28], [17.5, 31], [20, 34], [20, 54], [16.5, 60], [0, 60], [0, 50], [15, 50], [15, 35], [5, 35], [5, 25], [15, 25], [15, 10], [0, 10]]];
      const G_6 = [[[0, 6], [3.5, 0], [20, 0], [20, 30], [16.5, 34], [5, 34], [5, 50], [20, 50], [20, 60], [3.5, 60], [0, 54]], [[5, 10], [15, 10], [15, 24], [5, 24]]];

      /* ---------- fixtures shared by every light ---------- */
      const WHT = [1.0, 0.93, 0.8], RED = [1.0, 0.1, 0.06], GRN = [0.12, 1.0, 0.42], YEL = [1.0, 0.72, 0.12], OFF = [0, 0, 0];
      const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 });
      const lensMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });      // a lens keeps its color however bright it is
      const STEEL = lin(0x6c6f72), DARK = lin(0x3d3f42), ALU = lin(0xb4b8bb), FIX_YEL = lin(0xd9a21b), CONC = lin(0xb0aba1), ORANGE = lin(0xd9531e);
      const inst = (geo, mat, list, parent) => { const im = kit.instances(geo, mat, list); parent.add(im); return im; };
      const tint = (im, cols) => { const c = new THREE.Color(); cols.forEach((v, i) => im.setColorAt(i, c.setRGB(v[0], v[1], v[2]))); im.instanceColor.needsUpdate = true; };
      const TOP = kit.y(L.paintTop) + 0.012;                   // a flush fixture's top, clear of every paint layer
      const GEO = {};
      /* flush fixtures (FAA type L-850): a 12 inch steel top, almost level with the pavement, with a small window
         for each direction it shines */
      GEO.flushBody = bake([
        { g: cyl(0.15, 0.152, 0, TOP - 0.006, 16), c: DARK },
        { g: cyl(0.105, 0.112, TOP - 0.006, TOP, 16), c: STEEL },
        { g: box(0.2, 0.006, 0.03, 0, TOP - 0.002, 0), c: lin(0x2a2b2d) },
      ]);
      GEO.flushWin = bake([{ g: box(0.085, 0.014, 0.028, 0, TOP + 0.006, -0.062) }]);
      /* a raised approach lamp: a sealed beam lamp in a holder, tipped a few degrees up, on a conduit stake */
      {
        const tilt = M(0, 0, 0, 0.14, 0, 0);
        GEO.rHead = bake([
          { g: new THREE.CylinderGeometry(0.105, 0.09, 0.15, 14).rotateX(Math.PI / 2), m: tilt, c: ALU },
          { g: new THREE.CylinderGeometry(0.118, 0.118, 0.03, 14).rotateX(Math.PI / 2).translate(0, 0, -0.07), m: tilt, c: lin(0x8d9195) },
          { g: box(0.05, 0.1, 0.05, 0, -0.13, 0.02), c: lin(0x8d9195) },
          { g: box(0.16, 0.02, 0.04, 0, -0.085, 0.02), c: lin(0x8d9195) },
        ]);
        GEO.rLens = bake([{ g: new THREE.CircleGeometry(0.098, 14).rotateY(Math.PI).translate(0, 0, -0.087), m: tilt }]);
        GEO.rStake = bake([{ g: cyl(0.024, 0.024, 0, 1, 8), c: ALU }, { g: cyl(0.04, 0.04, 0, 0.1, 8), c: FIX_YEL }, { g: cyl(0.11, 0.11, 0, 0.02, 10), c: STEEL }]);
      }
      /* runway edge lights (type L-862, 14 inches tall): a bicolor dome, white one way and yellow the other */
      GEO.edgeBody = bake([
        { g: cyl(0.16, 0.17, 0, 0.035, 14), c: STEEL },
        { g: cyl(0.034, 0.034, 0.035, 0.1, 8), c: ALU },
        { g: cyl(0.028, 0.028, 0.1, 0.17, 8), c: FIX_YEL },
        { g: cyl(0.09, 0.06, 0.17, 0.235, 14), c: FIX_YEL },
        { g: cyl(0.094, 0.094, 0.235, 0.25, 14), c: ALU },
        { g: cyl(0.05, 0.078, 0.343, 0.358, 12), c: ALU },
      ]);
      const domeOf = (north, south) => {
        const d = new THREE.CylinderGeometry(0.062, 0.078, 0.095, 14, 1).translate(0, 0.297, 0).toNonIndexed(), col = [];
        for (let i = 0; i < d.attributes.position.count; i++) { const c = d.attributes.position.getZ(i) <= 0.001 ? north : south; col.push(c[0], c[1], c[2]); }
        d.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        return d;
      };
      GEO.domeBi = domeOf(WHT, YEL);
      GEO.domeW = domeOf(WHT, WHT);

      /* ---------- the glows: one draw call of points per group of lights ----------
         Each fixture also gets a small glow drawn as a point so the light reads at a distance the way it does at
         dusk. A glow knows which way its fixture shines: seen from behind, a one-way light is dark. */
      const glowMat = new THREE.ShaderMaterial({
        uniforms: { uH: { value: 900 } },
        transparent: true, depthWrite: false, fog: false, toneMapped: false,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,     // the core covers what is behind it, the halo adds to it
        vertexShader: `
            attribute vec3 colorA; attribute vec3 colorB; attribute vec4 prm; attribute float papi;
            uniform float uH;
            varying vec3 vColor; varying float vGain;
            #include <common>
            #include <logdepthbuf_pars_vertex>
            void main() {
              vec4 wp = modelMatrix * vec4(position, 1.0);
              bool persp = isPerspectiveMatrix(projectionMatrix);
              vec3 toCam = persp ? normalize(cameraPosition - wp.xyz) : normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]));
              vec3 north = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, -1.0));
              float c = dot(toCam, north);
              float f = max(smoothstep(prm.y - 0.3, prm.y + 0.25, c), prm.z), b = max(smoothstep(prm.y - 0.3, prm.y + 0.25, -c), prm.z);
              vec3 a = colorA;
              if (papi > 0.0) a = mix(vec3(1.0, 0.07, 0.04), vec3(1.0, 0.97, 0.9), smoothstep(papi - 0.0012, papi + 0.0012, asin(clamp(toCam.y, -1.0, 1.0)))) * length(colorA) * 0.58;
              vColor = a * f + colorB * b;
              vec4 mv = viewMatrix * wp;
              if (persp) mv.xyz *= 1.0 - min(0.5, prm.x * 0.7 / length(mv.xyz));      // drawn a little nearer, so the ground under a light does not cut its glow in half
              gl_Position = projectionMatrix * mv;
              float px = prm.x * projectionMatrix[1][1] * uH * 0.5 / gl_Position.w, least = uH / 250.0;
              vGain = clamp(px / least, 0.62, 1.0);
              gl_PointSize = clamp(px, least, uH / 14.0);
              #include <logdepthbuf_vertex>
            }`,
        fragmentShader: `
            varying vec3 vColor; varying float vGain;
            #include <common>
            #include <logdepthbuf_pars_fragment>
            void main() {
              #include <logdepthbuf_fragment>
              vec2 q = gl_PointCoord * 2.0 - 1.0;
              float d = dot(q, q);
              if (d > 1.0) discard;
              float core = exp(-d * 34.0), halo = exp(-d * 5.5) * (1.0 - d) * 0.34;
              vec3 hot = mix(vColor, vec3(1.0), core * core * 0.55);          // the very middle burns toward white
              gl_FragColor = vec4((hot * core + vColor * halo) * vGain, min(1.0, core * 1.3) * vGain * clamp(max(vColor.r, max(vColor.g, vColor.b)) * 1.6, 0.0, 1.0));
            }`,
      });
      function makeGlows(glows, parent) {
        const n = glows.length, pos = new Float32Array(n * 3), ca = new Float32Array(n * 3), cb = new Float32Array(n * 3), prm = new Float32Array(n * 4), pp = new Float32Array(n);
        glows.forEach((l, i) => {
          pos.set([l.t, l.y, l.s], i * 3);
          ca.set(l.a.map((v) => v * l.power), i * 3); cb.set(l.b.map((v) => v * l.power), i * 3);
          prm.set([l.size, l.beam, l.spill, 0], i * 4); pp[i] = l.papi;
        });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setAttribute('colorA', new THREE.BufferAttribute(ca, 3));
        g.setAttribute('colorB', new THREE.BufferAttribute(cb, 3));
        g.setAttribute('prm', new THREE.BufferAttribute(prm, 4));
        g.setAttribute('papi', new THREE.BufferAttribute(pp, 1));
        const pts = new THREE.Points(g, glowMat);
        pts.renderOrder = 20;
        pts.onBeforeRender = (renderer) => { glowMat.uniforms.uH.value = renderer.domElement.height; };
        parent.add(pts);
      }
      const newLights = () => ({ glows: [], flush: [], windows: [], raised: [], edgeBi: [], edgeW: [] });
      const glowOf = (S) => (t, y, s, a, b, o = {}) => S.glows.push(Object.assign({ t, y, s, a, b, size: 0.9, beam: 0.25, spill: 0.14, power: 1, papi: 0 }, o));
      /** A flush fixture at (t, s); `north` and `south` are the colors it shows toward each end (or null). */
      const flushIn = (S) => { const glow = glowOf(S); return (t, s, north, south, o = {}) => {
        S.flush.push({ x: t, z: s });
        if (north) S.windows.push({ t, s, ry: 0, c: north });
        if (south) S.windows.push({ t, s, ry: Math.PI, c: south });
        glow(t, TOP + 0.02, s, north || OFF, south || OFF, Object.assign({ size: 0.8, beam: 0.2, spill: 0.1 }, o));
      }; };
      /** A runway edge light at (t, s), white or yellow toward the north (a) and the south (b). */
      const edgeIn = (S) => { const glow = glowOf(S); return (t, s, a, b) => {
        const item = { x: t, z: s, ry: a === YEL && b !== YEL ? Math.PI : 0 };
        (a === b ? S.edgeW : S.edgeBi).push(item);
        glow(t, 0.3, s, a, b, { size: 1.05, beam: 0.1, spill: 0.5 });
      }; };
      function emitLights(parent, S) {
        if (S.flush.length) inst(GEO.flushBody, bodyMat, S.flush, parent).castShadow = false;
        if (S.windows.length) tint(inst(GEO.flushWin, lensMat, S.windows.map((w) => ({ x: w.t, z: w.s, ry: w.ry })), parent), S.windows.map((w) => w.c));
        const edges = S.edgeBi.concat(S.edgeW);
        if (edges.length) inst(GEO.edgeBody, bodyMat, edges, parent);
        if (S.edgeBi.length) inst(GEO.domeBi, lensMat, S.edgeBi, parent);
        if (S.edgeW.length) inst(GEO.domeW, lensMat, S.edgeW, parent);
        if (S.raised.length) {
          inst(GEO.rHead, bodyMat, S.raised.map((l) => ({ x: l.t, y: l.h, z: l.s })), parent);
          tint(inst(GEO.rLens, lensMat, S.raised.map((l) => ({ x: l.t, y: l.h, z: l.s })), parent), S.raised.map((l) => l.c));
          const stakes = S.raised.filter((l) => !l.bar);
          if (stakes.length) inst(GEO.rStake, bodyMat, stakes.map((l) => ({ x: l.t, z: l.s + 0.02, sy: l.h - 0.16 })), parent);
          const glow = glowOf(S);
          for (const l of S.raised) glow(l.t, l.h, l.s - 0.1, l.c, OFF, { size: l.size || 1.15, beam: 0.25, spill: 0.1, power: l.c === WHT ? 1.3 : 1.15 });
        }
        if (S.glows.length) makeGlows(S.glows, parent);
      }

      /* ---------- the signs' picture atlas: two holding position signs (the slice's) and the distance numbers ---------- */
      const atlas = { w: 1024, h: 1024, cells: {} };
      const HOLD_L = 2.85, HOLD_H = 30 * 0.0254, LOC_L = 0.92, DIST = 48 * 0.0254;
      /* Holding position signs stand either side of each taxiway at its hold line, 86 m (280 ft) from the
         centerline. The markings piece already places the ones at (530, -166) and (358, -70) and the two on the
         painted island, so only the two it does not have are built here: north of taxiway B and north of E. */
      const holds = [                                          // s, t, the way the face looks (+1 east), the taxiway's letter, location panel at the viewer's left?
        { s: -17.4, t: -87.2, face: -1, letter: 'B', left: true },
        { s: -17.1, t: 86.7, face: 1, letter: 'E', left: false },
      ];
      const signTex = kit.canvasTexture(atlas.w, atlas.h, (g) => {
        g.fillStyle = '#101112'; g.fillRect(0, 0, atlas.w, atlas.h);
        const font = (px) => `700 ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        holds.forEach((h, i) => {
          const x = (i % 2) * 512, y = Math.floor(i / 2) * 136, w = 480, hh = 128, lw = Math.round((w * LOC_L) / HOLD_L), lx = h.left ? x : x + w - lw, rx = h.left ? x + lw : x;
          g.fillStyle = '#9c1016'; g.fillRect(rx, y, w - lw, hh);
          g.font = font(96); g.lineWidth = 5; g.strokeStyle = '#111'; g.strokeText('18L', rx + (w - lw) / 2, y + hh / 2 + 5); g.fillStyle = '#f6f4ee'; g.fillText('18L', rx + (w - lw) / 2, y + hh / 2 + 5);
          g.fillStyle = '#0d0d0e'; g.fillRect(lx, y, lw, hh);
          g.strokeStyle = '#f1c21c'; g.lineWidth = 6; g.strokeRect(lx + 9, y + 9, lw - 18, hh - 18);
          g.fillStyle = '#f1c21c'; g.font = font(88); g.fillText(h.letter, lx + lw / 2, y + hh / 2 + 5);
          g.fillStyle = '#0d0d0e'; g.fillRect(h.left ? x + lw - 3 : x + w - lw - 3, y, 6, hh);
          atlas.cells['h' + i] = [x / atlas.w, 1 - (y + hh) / atlas.h, (x + w) / atlas.w, 1 - y / atlas.h];
        });
        for (let n = 1; n <= 12; n++) {                        // distance remaining, in thousands of feet
          const x = ((n - 1) % 5) * 200, y = 290 + Math.floor((n - 1) / 5) * 200, s = 192;
          g.fillStyle = '#0b0b0c'; g.fillRect(x, y, s, s);
          g.fillStyle = '#f4f2ec'; g.font = font(n < 10 ? 168 : 124); g.fillText(String(n), x + s / 2, y + s / 2 + 8);
          atlas.cells['d' + n] = [x / atlas.w, 1 - (y + s) / atlas.h, (x + s) / atlas.w, 1 - y / atlas.h];
        }
      });
      const HOUSING = lin(0x26282a);
      const signMat = new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.45, metalness: 0, vertexColors: true });

      /* taxiway centerlines near the runways, for leaving gaps where a taxiway crosses the shoulder */
      const taxiSegs = [];
      for (const tx of (field.taxiways || [])) for (let i = 1; i < tx.p.length; i++) taxiSegs.push({ a: tx.p[i - 1], b: tx.p[i], w: tx.width || 23 });

      /* ====================================================================================================
         ONE RUNWAY END. E: { rw (a group at the threshold, local z running down the runway, x = t), zone (how far
         this end builds, meters from the threshold), letter, digits, padLen, padHalf, als (approach light
         stations), papi, wear, seed, slice }. The paint is measured per end from ref/runway2/*.png (see
         tools-runway2/); where an end has no approach lights or PAPI on the photograph, none are built.
         ==================================================================================================== */
      function buildEnd(E) {
      const rw = E.rw, S_END = E.zone;
      SEED = E.seed;
      const paint = (material, layer) => paintIn(rw, material, layer);

      /* ---------- 1. threshold bar and the twelve threshold stripes ---------- */
      const HALF = 75 * FT;                                   // 22.86: the runway edge, and the outer edge of the side stripes
      const BAR = 2.75, STRIPE0 = 6.05, STRIPE1 = 51.6, STRIPE_W = 1.6;
      const stripeT = [];
      for (let i = 0; i < 6; i++) { stripeT.push(2.63 + i * 3.505); stripeT.unshift(-(2.63 + i * 3.505)); }
      {
        const b = [-HALF - 0.3, -0.3, HALF + 0.3, STRIPE1 + 0.3];
        const tex = sheet(b[0], b[1], b[2], b[3], 38, (q) => {
          lay(q, [R(-HALF, 0, HALF, BAR), ...stripeT.map((c) => R(c - STRIPE_W / 2, STRIPE0, c + STRIPE_W / 2, STRIPE1))], WHITE);
          // the stripes the main wheels cross are worn grey, most of all just east of the centerline, as in the photograph
          const g = q.g, r = q.r, worn = [0.04, 0.07, 0.12, 0.2, 0.3, 0.24, 0.34, 0.6, 0.4, 0.2, 0.08, 0.04];
          g.save(); g.globalCompositeOperation = 'source-atop';
          stripeT.forEach((c, i) => {
            const gr = g.createLinearGradient(0, STRIPE0, 0, STRIPE1);
            for (let j = 0; j <= 6; j++) gr.addColorStop(j / 6, rgba([96, 98, 102], worn[i] * E.wear * (0.55 + 0.75 * r())));
            g.fillStyle = gr; g.fillRect(c - 1, STRIPE0 - 0.2, 2, STRIPE1 - STRIPE0 + 0.4);
          });
          g.restore();
          blotches(q, [-21, 0, 21, 52], 40, [0.6, 2.4], 0.1, [140, 132, 116], 3);
          // tire marks: thin and nearly straight from wheels rolling through, a few swept in from the taxiways
          g.save(); g.globalCompositeOperation = 'source-atop'; g.lineCap = 'round';
          for (let i = 0; i < 110; i++) {
            const t0 = (r() + r() - 1) * 15, s0 = -2 + r() * 30, len = 12 + r() * 40, lean = (r() - 0.5) * 0.16, gauge = r() < 0.5 ? 0.86 : 1.4;
            for (const off of [0, gauge]) {
              g.strokeStyle = rgba(RUBBER, 0.08 + r() * 0.3); g.lineWidth = 0.05 + r() * 0.13;
              g.beginPath(); g.moveTo(t0 + off, s0); g.quadraticCurveTo(t0 + off + lean * len * 0.3, s0 + len * 0.5, t0 + off + lean * len, s0 + len); g.stroke();
            }
          }
          for (let i = 0; i < 14; i++) {
            const side = r() < 0.75 ? -1 : 1, s0 = 2 + r() * 14, t1 = (r() - 0.5) * 8, s1 = 40 + r() * 16, gauge = 0.86 + (r() < 0.4 ? 5 : 0);
            for (const off of [0, gauge]) {
              g.strokeStyle = rgba(RUBBER, 0.1 + r() * 0.22); g.lineWidth = 0.06 + r() * 0.12;
              g.beginPath(); g.moveTo(side * (HALF + 1), s0 + off * 0.4); g.bezierCurveTo(side * 9, s0 + 3, t1 + off, s1 - 30, t1 + off, s1 + 4); g.stroke();
            }
          }
          g.restore();
          joints(q);
          weather(q, 0.3, 0.14);
        });
        paint(paintMat(tex), L.paint).rect(b[0], b[1], b[2], b[3]).build();
      }
      /* ---------- 2. the designation: L, then 18, read by an aircraft arriving from the north ----------
         Shapes are figure A-6 of the circular, in feet, x to the reader's right and y up the glyph. The reader
         faces south, so the reader's right is west (t falls as x rises) and up the glyph is down the runway. */
      // figure A-6 dimensions the 8 from its top: bar 10, hole 11, bar 10, hole 19, bar 10, notches centered 26 down.
      // The larger hole is at the reader's bottom, which is the north end, as in the photograph.
      {
        const L0 = 63.75, N0 = 88.15, b = [-6.9, L0 - 0.5, 6.9, N0 + 60 * FT + 0.5];
        const glyph = (loops, xLeftFt, widthFt, sBottom) => (g) => {
          for (const lp of loops) { lp.forEach(([x, y], i) => { const t = -(xLeftFt + x - widthFt / 2) * FT, s = sBottom + y * FT; if (i) g.lineTo(t, s); else g.moveTo(t, s); }); g.closePath(); }
        };
        const tex = sheet(b[0], b[1], b[2], b[3], 46, (q) => {
          const shapes = [glyph(E.letter === 'R' ? G_R : G_L, 0, 20, L0), glyph(E.digits === '18' ? G_1 : G_3, 0, 42, N0), glyph(E.digits === '18' ? G_8 : G_6, 22, 42, N0)];
          const g = q.g;
          g.lineJoin = 'miter';
          for (const sh of shapes) { g.beginPath(); sh(g); g.strokeStyle = rgba(BLACK, 0.9); g.lineWidth = 0.3; g.stroke(); }
          for (const sh of shapes) { g.beginPath(); sh(g); g.fillStyle = rgba(WHITE, 1); g.fill('evenodd'); }
          // the letter has gone pale grey and the numerals a darker, bluish grey with the beads showing silver
          g.save(); g.globalCompositeOperation = 'source-atop';
          g.fillStyle = rgba([120, 122, 126], 0.3); g.fillRect(b[0], b[1], 14, 20);
          const gr = g.createLinearGradient(0, N0, 0, N0 + 18.3);
          gr.addColorStop(0, rgba([70, 74, 82], 0.72)); gr.addColorStop(0.45, rgba([96, 100, 108], 0.5)); gr.addColorStop(1, rgba([66, 70, 78], 0.74));
          g.fillStyle = gr; g.fillRect(b[0], N0 - 1, 14, 21);
          for (const [c, w] of (E.digits === '18' ? [[-3.35, 3.05], [5.1, 1.1]] : [])) {            // each numeral keeps a paler band down its middle
            const across = g.createLinearGradient(c - w, 0, c + w, 0);
            across.addColorStop(0, rgba([214, 218, 224], 0)); across.addColorStop(0.5, rgba([214, 218, 224], 0.5)); across.addColorStop(1, rgba([214, 218, 224], 0));
            g.fillStyle = across; g.fillRect(c - w, N0 - 1, w * 2, 21);
          }
          g.restore();
          blotches(q, [b[0], b[1], b[2], b[3]], 60, [0.5, 1.8], 0.16, [196, 200, 206], 3);
          blotches(q, [b[0], b[1], b[2], b[3]], 50, [0.4, 1.5], 0.16, [58, 58, 60], 3);
          streaks(q, [b[0], b[1], b[2], b[3]], 90, [3, 16], [0.03, 0.1], 0.2, [205, 208, 214], 0.02);
          streaks(q, [b[0], b[1], b[2], b[3]], 80, [4, 24], [0.03, 0.12], 0.3, RUBBER, 0.03);
          joints(q);
          weather(q, 0.34, 0.16);
        });
        paint(paintMat(tex), L.paint).rect(b[0], b[1], b[2], b[3]).build();
      }
      /* ---------- 3. centerline ---------- */
      const CL0 = 118.55, CL_LEN = 120 * FT, CL_PITCH = 200 * FT, CL_W = 3 * FT;
      {
        const make = (rubber) => sheet(-CL_W / 2 - 0.15, 0, CL_W / 2 + 0.15, CL_LEN + 0.3, 54, (q) => {
          lay(q, [R(-CL_W / 2, 0.15, CL_W / 2, CL_LEN + 0.15)], WHITE, 0.13);
          const g = q.g;
          g.save(); g.globalCompositeOperation = 'source-atop';
          g.fillStyle = rubber ? rgba(RUBBER, 0.78) : rgba([84, 86, 90], 0.5); g.fillRect(-1, 0, 2, 40);
          g.restore();
          if (rubber) {
            streaks(q, [-0.6, 0, 0.6, 37], 80, [2, 14], [0.03, 0.12], 0.9, [22, 21, 20], 0.01);
            streaks(q, [-0.5, 0, 0.5, 37], 26, [1, 7], [0.03, 0.08], 0.3, [170, 172, 176], 0.01);
          } else {
            streaks(q, [-0.6, 0, 0.6, 37], 50, [2, 12], [0.03, 0.1], 0.5, RUBBER, 0.01);
            streaks(q, [-0.5, 0, 0.5, 37], 24, [2, 9], [0.03, 0.08], 0.3, [205, 207, 210], 0.01);
          }
          joints(q, 0.7);
          weather(q, rubber ? 0.2 : 0.34, 0.16);
        });
        const worn = paint(paintMat(make(false)), L.paint), rubbered = paint(paintMat(make(true)), L.paint);
        for (let i = 0, s = CL0; s < S_END; i++, s += CL_PITCH) {
          const s1 = Math.min(S_END, s + CL_LEN + 0.15), tint = i === 1 ? [0.74, 0.74, 0.74] : i === 2 ? [1.25, 1.25, 1.25] : [1, 1, 1];
          (i < 2 ? worn : rubbered).rect(-CL_W / 2 - 0.15, s - 0.15, CL_W / 2 + 0.15, s1, { v1: 1 - (s1 - s + 0.15) / (CL_LEN + 0.3), u0: i % 2 ? 1 : 0, u1: i % 2 ? 0 : 1, c: tint });
        }
        worn.build(); rubbered.build();
      }

      /* ---------- 4. touchdown zone bars (three a side at 520 ft) and 5. aiming point blocks ---------- */
      const TDZ_T = [39, 50, 61].map((f) => f * FT), TDZ0 = 158.5, TDZ1 = 181.1, TDZ_W = 1.75;
      {
        const tex = sheet(-TDZ_W / 2 - 0.15, 0, TDZ_W / 2 + 0.15, TDZ1 - TDZ0 + 0.3, 56, (q) => {
          lay(q, [R(-TDZ_W / 2, 0.15, TDZ_W / 2, TDZ1 - TDZ0 + 0.15)], WHITE, 0.13);
          blotches(q, [-1, 0, 1, 23], 14, [0.5, 1.6], 0.16, GREY, 3);
          streaks(q, [-1, 0, 1, 23], 26, [2, 10], [0.03, 0.1], 0.3, RUBBER, 0.02);
          joints(q, 0.5, 1e6);
          weather(q, 0.3, 0.13);
        });
        const p = paint(paintMat(tex), L.paint);
        TDZ_T.forEach((c, i) => { for (const sg of [-1, 1]) p.rect(sg * c - TDZ_W / 2 - 0.15, TDZ0 - 0.15, sg * c + TDZ_W / 2 + 0.15, TDZ1 + 0.15, { u0: sg > 0 ? 0 : 1, u1: sg > 0 ? 1 : 0, v0: i === 1 ? 0 : 1, v1: i === 1 ? 1 : 0, c: i === 0 ? [0.9, 0.9, 0.9] : [1, 1, 1] }); });
        p.build();
      }
      const AIM0 = 310.8, AIM1 = 356.5, AIM_IN = 11.06, AIM_OUT = 20.08;
      {
        const w = AIM_OUT - AIM_IN, len = AIM1 - AIM0;
        const tex = sheet(-0.15, -0.15, w + 0.15, len + 0.15, 44, (q) => {            // x = 0 is the inboard edge
          lay(q, [R(0, 0, w, len)], WHITE, 0.14);
          const g = q.g, r = q.r;
          // the block shows a faint grid in the photograph: paint thin over the grooving, and dirt in the joints
          g.save(); g.globalCompositeOperation = 'source-atop';
          for (let y = 0.7; y < len; y += 1.52) { g.fillStyle = rgba([120, 118, 112], 0.1 + r() * 0.22); g.fillRect(0, y + (r() - 0.5) * 0.1, w, 0.05 + r() * 0.08); }
          for (let x = 0.5; x < w; x += 0.76) { g.fillStyle = rgba([120, 118, 112], 0.06 + r() * 0.16); g.fillRect(x, 0, 0.04 + r() * 0.05, len); }
          for (let i = 0; i < 9; i++) { g.fillStyle = rgba([110, 108, 104], 0.08 + r() * 0.12); const y = r() * len; g.fillRect(0, y, w, 0.6 + r() * 2.2); }
          g.restore();
          // wheels: heaviest along the inboard edge, thinning outward
          streaks(q, [0, 0, 1.4, len], 34, [3, 18], [0.04, 0.14], 0.34, RUBBER, 0.01);
          streaks(q, [0, 0, 4.5, len], 30, [3, 14], [0.03, 0.1], 0.24, RUBBER, 0.015);
          streaks(q, [2, 0, w, len], 16, [2, 9], [0.03, 0.08], 0.16, RUBBER, 0.02);
          blotches(q, [0, 0, 2.5, len], 14, [0.8, 2], 0.14, GREY, 4);
          joints(q, 0.5, 25 * FT);
          weather(q, 0.28, 0.12);
        });
        const p = paint(paintMat(tex), L.paint);
        p.rect(AIM_IN - 0.15, AIM0 - 0.15, AIM_OUT + 0.15, AIM1 + 0.15);
        p.rect(-AIM_OUT - 0.15, AIM0 - 0.15, -AIM_IN + 0.15, AIM1 + 0.15, { u0: 1, u1: 0, v0: 0, v1: 1 });
        p.build();
      }

      /* ---------- 6. side stripes: 3 ft of white with a black line on the runway side ---------- */
      {
        const W = 3 * FT, B = 0.13, tile = 14;
        const tex = sheet(0, 0, W + B, tile, 60, (q) => {                              // x = 0 is the outer edge
          const g = q.g;
          g.fillStyle = rgba(BLACK, 0.88); g.fillRect(W - 0.02, 0, B + 0.02, tile);
          g.fillStyle = rgba(WHITE, 1); g.fillRect(0, 0, W, tile);
          blotches(q, [0, 1.5, W, tile - 1.5], 10, [0.3, 1.1], 0.14, GREY, 2.5);
          blotches(q, [0, 1.5, 0.3, tile - 1.5], 12, [0.2, 0.5], 0.2, [128, 116, 96], 3);
          joints(q, 0.6, 1e6, tile / 2);
          weather(q, 0.34, 0.13);
        });
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        const mat = kit.surface(tex, L.paint, { roughness: 0.8 }), c = HALF - (W + B) / 2;
        rw.add(kit.ribbon([[c, S_END], [c, BAR - 0.05]], W + B, L.paint, mat, { uv: tile }));          // east, laid northward: the texture's left is east
        rw.add(kit.ribbon([[-c, BAR - 0.05], [-c, S_END]], W + B, L.paint, mat, { uv: tile }));        // west, laid southward
      }

      /* ---------- 7. blast pad chevrons ---------- */
      const PAD_N = -E.padLen, PAD_HALF = E.padHalf;
      {
        const YW = 1.45, B = 0.11, WT = YW + 2 * B, tile = 9;
        const tex = sheet(0, 0, WT, tile, 64, (q) => {
          const g = q.g;
          g.fillStyle = rgba(BLACK, 0.85); g.fillRect(0, 0, WT, tile);
          g.fillStyle = rgba(YELLOW, 1); g.fillRect(B, 0, YW, tile);
          blotches(q, [B, 1, WT - B, tile - 1], 16, [0.3, 0.9], 0.2, [236, 206, 120], 2);       // sun fade
          blotches(q, [0, 1, WT, tile - 1], 10, [0.2, 0.7], 0.2, [120, 104, 70], 1.5);          // grime
          streaks(q, [0, 0.5, WT, tile - 0.5], 14, [0.5, 2.5], [0.02, 0.05], 0.3, [90, 80, 60], 0.3);
          weather(q, 0.4, 0.14, 0.05);
        });
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        const p = paint(kit.surface(tex, L.paint, { roughness: 0.82 }), L.paint), r2 = Math.SQRT2, h = WT * r2, T = PAD_HALF - 0.2, out = B * r2;
        const clip = (pts, keep, at) => { const o = []; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], ka = keep(a), kb = keep(b); if (ka) o.push(a); if (ka !== kb) { const f = (at - a.s) / (b.s - a.s); o.push({ t: a.t + (b.t - a.t) * f, s: at }); } }); return o; };
        const TIP = -15.45, tips = [TIP, TIP - 100 * FT, TIP - 200 * FT, TIP - 300 * FT, TIP + 100 * FT];
        for (let m = 4; TIP - m * 100 * FT > PAD_N; m++) tips.push(TIP - m * 100 * FT);     // the south point of each yellow V
        tips.forEach((tip, n) => {
          for (const sg of [-1, 1]) {
            let poly = [{ t: 0, s: tip + out }, { t: sg * T, s: tip + out - T }, { t: sg * T, s: tip + out - T - h }, { t: 0, s: tip + out - h }];
            poly = clip(poly, (a) => a.s >= PAD_N + 0.1, PAD_N + 0.1);
            poly = clip(poly, (a) => a.s <= -0.65, -0.65);
            if (poly.length < 3) continue;
            const off = n * 0.37 + (sg > 0 ? 0.5 : 0);
            p.poly(poly.map((a) => ({ t: a.t, s: a.s, u: (tip + out - a.s - Math.abs(a.t)) / r2 / WT, v: (Math.abs(a.t) + (tip - a.s)) / r2 / tile + off })));
          }
        });
        p.build();
      }

      /* ====================================================================================================
         LIGHTS AND SIGNS of this end. Fixtures are real objects; each lens also gets a small glow. An edge light
         is white from outside the end and yellow from the runway side in the last 2,000 ft.
         ==================================================================================================== */
      const S = newLights(), glow = glowOf(S), flushLight = flushIn(S), edgeLight = edgeIn(S), raised = S.raised;
      const solid = [], lit = [], faces = [];                 // parts for bake(): bodies, glowing lenses, sign faces
      const at = (g, c, x, y, z, ry = 0, rx = 0) => solid.push({ g, c, m: M(x, y, z, rx, ry, 0) });

      /* centerline lights: every 50 ft, 2 ft east of the line. Toward the outside they are white. Toward the
         runway the last 1,000 ft is red and the 2,000 ft before it alternates. */
      const LIGHT0 = -3.9;                                     // the row the lights are counted from: the threshold bar, read off the touchdown zone rows
      for (let k = 1, s; (s = LIGHT0 + k * 50 * FT) < S_END; k++) flushLight(0.6, s, WHT, s < 1000 * FT || k % 2 ? RED : WHT, { size: 0.75 });
      /* touchdown zone: rows of three each side every 100 ft, white, toward arrivals only */
      for (let k = 1, s; (s = LIGHT0 + k * 100 * FT) < S_END; k++) for (const sg of [-1, 1]) for (const f of [36, 41, 46]) flushLight(sg * f * FT, s, WHT, null, { size: 0.7 });
      /* runway end lights: four each side on 10 ft centers, red toward the runway (photo: outermost at 26 m) */
      for (const sg of [-1, 1]) for (let i = 0; i < 4; i++) flushLight(sg * (17 + i * 3.02), -1.2, null, RED, { size: 0.85, power: 1.1 });
      /* threshold bar: green toward arrivals, every 5 ft, 45 ft past each runway edge. Flush where it is paved. */
      for (let k = -24; k <= 24; k++) {
        const t = k * 5 * FT;
        if (t > PAD_HALF + 0.4 || (!E.slice && t < -PAD_HALF - 0.4)) raised.push({ t, s: -4.3, h: 0.36, c: GRN, size: 0.95 });
        else flushLight(t, -3.45, GRN, null, { size: 0.9, power: 1.15 });
      }
      /* approach lights, an ALSF-2 pattern, one station every 100 ft: a bar of five white on the centerline
         (40.5 inch centers) and three red each side, 36, 41 and 46 ft out, to 900 ft; a full white bar at 500 ft
         and at 1,000 ft; then the centerline bar alone. Flush where the blast pad is paved, raised on a stake
         beyond it, and on T bars from 600 ft. The first six stations are measured on the photograph of 18L. */
      const barOf5 = [-2, -1, 0, 1, 2].map((i) => (i * 40.5 * FT) / 12), sideOf3 = [36, 41, 46].map((f) => f * FT);
      const T_BAR = 1.6, tPosts = [];
      const STN = [-33.9, -64.3, -94.8, -128.1, -155.8, -186.2];
      for (let k = 1; k <= E.als; k++) {
        const s = k <= 6 ? STN[k - 1] : STN[5] - (k - 6) * 100 * FT, inPad = s > PAD_N + 2.4, onT = k >= 6, h = onT ? T_BAR + 0.16 : 0.55;
        const put = (t, c, size) => { if (inPad) flushLight(t, s, c, null, c === WHT ? { size: 1.0, power: 1.25 } : { size: 0.9, power: 1.1 }); else raised.push(Object.assign({ t, s, h, c }, onT ? { bar: true } : {}, size ? { size } : {})); };
        for (const t of barOf5) put(t, WHT);
        if (k <= 9) for (const sg of [-1, 1]) for (const t of sideOf3) put(sg * t, RED);
        if (k === 5) for (const sg of [-1, 1]) for (const f of [13.75, 18.75, 23.75, 28.75]) put(sg * f * FT, WHT);
        if (k === 10) for (const sg of [-1, 1]) for (let j = 0; j < 8; j++) put(sg * (13.75 + 5 * j) * FT, WHT);
        if (onT && !inPad) { tPosts.push({ s, t: 0, half: 2.35 }); if (k <= 10) for (const sg of [-1, 1]) tPosts.push({ s, t: sg * 41 * FT, half: 1.85 }); }
      }

      /* runway edge lights (type L-862, 14 inches tall) 1 m outside the edge. On 18L the photograph shows each
         one as a dot and their stations are not evenly spaced, so each is where its dot is; where pavement joins
         and no dot shows, a flush fixture keeps the 200 ft rule. Elsewhere they are 200 ft apart, and left out
         where a taxiway crosses. */
      const EDGE_T = 23.9;
      if (E.slice) {
        const edge = [...[133.3, 203.3, 264.2, 325.2, 374.0, 437.0].map((s) => [EDGE_T, s]), ...[159.5, 212.0, 264.2, 337.5, 398.7].map((s) => [-EDGE_T, s])];
        for (const [t, s] of [[EDGE_T, 72.4], [EDGE_T, 11.5], [-EDGE_T, 98.5], [-EDGE_T, 37.6]]) flushLight(t, s, WHT, YEL, { size: 0.8, spill: 0.2 });
        for (const [t, s] of edge) edgeLight(t, s, WHT, YEL);
      } else {
        for (const s of E.edgeStations) if (s < S_END) for (const sg of [-1, 1]) if (!E.taxiNear(sg * EDGE_T, s, 4)) edgeLight(sg * EDGE_T, s, WHT, YEL);
      }

      /* --- everything there is only one or a few of: T bars, the PAPI, signs, handholes --- */
      for (const b of tPosts) {
        at(cyl(0.045, 0.045, 0, T_BAR, 10), FIX_YEL, b.t, 0, b.s + 0.06);
        at(cyl(0.12, 0.12, 0, 0.02, 12), STEEL, b.t, 0, b.s + 0.06);
        at(new THREE.CylinderGeometry(0.03, 0.03, b.half * 2, 8).rotateZ(Math.PI / 2), FIX_YEL, b.t, T_BAR, b.s + 0.02);
        for (const sg of [-1, 1]) at(new THREE.CylinderGeometry(0.016, 0.016, 1.0, 6).rotateZ(sg * 0.9), FIX_YEL, b.t + sg * 0.42, T_BAR - 0.32, b.s + 0.06);
      }

      /* PAPI: four boxes on legs 1,469 ft from the threshold on the left of an arrival (east, on 18L), 9.1 m
         (30 ft) apart, the nearest 18.4 m from the runway edge, with its power unit beyond. Each box is set to
         its own angle; from below that angle it shows red and from above it white, so from the ground all four
         are red. */
      if (E.papi) {
        const PAPI_S = E.papi.s, PAPI_T = [41.25, 50.3, 59.4, 68.5], PAPI_ANGLE = [3.5, 3 + 1 / 6, 2 + 5 / 6, 2.5];
        PAPI_T.forEach((t, i) => {
          const y = 0.62, up = 0.052;
          for (const [dx, dz] of [[-0.24, -0.34], [0.24, -0.34], [-0.24, 0.34], [0.24, 0.34]]) { at(cyl(0.02, 0.02, 0, y, 8), ALU, t + dx, 0, PAPI_S + dz); at(cyl(0.07, 0.07, 0, 0.015, 10), STEEL, t + dx, 0, PAPI_S + dz); }
          at(box(0.62, 0.03, 0.8), ALU, t, y, PAPI_S, 0, up);
          at(box(0.6, 0.25, 0.94), ORANGE, t, y + 0.14, PAPI_S, 0, up);
          at(box(0.64, 0.02, 0.98), lin(0xc24a1b), t, y + 0.275, PAPI_S, 0, up);
          at(box(0.2, 0.14, 0.12), lin(0x8f9396), t, y + 0.1, PAPI_S + 0.53, 0, up);
          at(box(0.5, 0.17, 0.02), lin(0x1b1c1e), t, y + 0.14, PAPI_S - 0.472, 0, up);
          at(box(0.66, 0.02, 0.2), lin(0xc24a1b), t, y + 0.285, PAPI_S - 0.55, 0, up);                 // the hood over the lenses
          for (const dx of [-0.24, 0.24]) at(box(0.014, 0.014, 0.68), ALU, t + dx, 0.3, PAPI_S);        // braces between the legs
          for (const dz of [-0.34, 0.34]) at(box(0.48, 0.014, 0.014), ALU, t, 0.3, PAPI_S + dz);
          at(cyl(0.02, 0.02, 0, y + 0.06, 8), lin(0x55585b), t + 0.05, 0, PAPI_S + 0.56);               // the supply conduit
          at(box(1.0, 0.05, 1.25), CONC, t, 0.025, PAPI_S);
          for (const dx of [-0.15, 0.15]) {
            lit.push({ g: new THREE.CircleGeometry(0.062, 16).rotateY(Math.PI), c: [1, 0.12, 0.08], m: M(t + dx, y + 0.165, PAPI_S - 0.486, up, 0, 0) });
            glow(t + dx, y + 0.165, PAPI_S - 0.55, WHT, OFF, { size: 1.5, beam: 0.9, spill: 0.02, power: 1.5, papi: (PAPI_ANGLE[i] * Math.PI) / 180 });
          }
        });
        const PU = E.papi.pu;
        at(box(0.75, 1.15, 0.4), lin(0xb7babc), PU, 0.9, PAPI_S + 0.3);
        at(box(0.8, 0.04, 0.46), lin(0x9a9d9f), PU, 1.49, PAPI_S + 0.3);
        for (const dx of [-0.28, 0.28]) at(cyl(0.03, 0.03, 0, 0.35, 8), ALU, PU + dx, 0, PAPI_S + 0.3);
        at(box(1.3, 0.08, 1.0), CONC, PU, 0.04, PAPI_S + 0.3);
      }

      if (E.slice) {
        /* signs: a lit panel in a dark housing on frangible legs, on its own small concrete pad */
        holds.forEach((h, i) => {
          const y0 = 42 * 0.0254 - HOLD_H, ry = h.face > 0 ? Math.PI / 2 : -Math.PI / 2;       // the panel runs along the runway and looks across it
          at(box(HOLD_L + 0.06, HOLD_H + 0.06, 0.2), HOUSING, h.t, y0 + HOLD_H / 2, h.s, ry);
          for (const d of [-1.05, 0, 1.05]) { at(cyl(0.035, 0.035, 0, y0, 8), ALU, h.t, 0, h.s + d); at(cyl(0.05, 0.05, 0.02, 0.09, 8), FIX_YEL, h.t, 0, h.s + d); }
          at(box(1.25, 0.05, 4.7), CONC, h.t, 0.025, h.s);
          faces.push({ g: new THREE.PlaneGeometry(HOLD_L, HOLD_H), m: M(h.t + h.face * 0.102, y0 + HOLD_H / 2, h.s, 0, ry, 0), uv: atlas.cells['h' + i] });
        });
        /* handholes for the light circuits: lids in the blast pad beside each centerline bar, boxes along its
           west edge, and lids beside three of the edge lights, all where the photograph shows them */
        for (const s of [-98.1, -67.7, -37.25]) at(cyl(0.3, 0.3, 0, kit.y(L.paint) + 0.006, 18), DARK, 0.1, 0, s);
        for (const s of [-121.9, -98.3, -67.9, -37.5, -10.0]) { at(box(0.95, 0.12, 0.95), CONC, -29.6, 0.06, s); at(cyl(0.3, 0.3, 0.12, 0.135, 16), STEEL, -29.6, 0, s); }
        for (const [t, s] of [[24.0, 371.0], [-23.9, 266.8], [-24.0, 401.7]]) at(cyl(0.2, 0.2, 0, kit.y(L.paint) + 0.006, 14), DARK, t, 0, s);
      }

      if (solid.length) rw.add(kit.mesh(bake(solid), bodyMat));
      if (lit.length) rw.add(new THREE.Mesh(bake(lit), lensMat));
      if (faces.length) { const fm = new THREE.Mesh(bake(faces), signMat); fm.receiveShadow = true; rw.add(fm); }
      emitLights(rw, S);
      }

      /* ====================================================================================================
         ALONG THE RUNWAY, between the two end zones, in tiles of about 500 m. R: { rw (a group at the north
         threshold, local z running south), L (threshold to threshold), zone, lenFt, side (+1 east, -1 west: the
         distance signs' side), shoulder, extraEdge, seed }. Everything is placed in the north end's frame; a
         feature that belongs to the south end is mirrored (s becomes L - s) and its lights swap sides.
         ==================================================================================================== */
      const HALF = 75 * FT, CL_W = 3 * FT, CL_LEN = 120 * FT, CL_PITCH = 200 * FT, CL0 = 118.55;
      const TDZ_T = [39, 50, 61].map((f) => f * FT), TDZ0 = 158.5, TDZ1 = 181.1, TDZ_W = 1.75;
      const LIGHT0 = -3.9, EDGE_T = 23.9;
      function buildRun(RW) {
        const { rw, L: LEN, zone: ZE } = RW;
        SEED = RW.seed;
        const nTile = Math.max(1, Math.ceil((LEN - 2 * ZE) / 500)), span = (LEN - 2 * ZE) / nTile;
        const tileOf = (s) => Math.max(0, Math.min(nTile - 1, Math.floor((s - ZE) / span)));
        const paintMat = (tex, opts) => kit.surface(tex, L.paint, Object.assign({ roughness: 0.8, vertexColors: true }, opts));

        /* ---- textures, one set for the runway ---- */
        const clTex = sheet(-CL_W / 2 - 0.15, 0, CL_W / 2 + 0.15, CL_LEN + 0.3, 54, (q) => {
          lay(q, [R(-CL_W / 2, 0.15, CL_W / 2, CL_LEN + 0.15)], WHITE, 0.13);
          const g = q.g;
          g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(RUBBER, 0.07); g.fillRect(-1, 0, 2, 40); g.restore();
          streaks(q, [-0.6, 0, 0.6, 37], 30, [2, 12], [0.03, 0.1], 0.22, RUBBER, 0.01);
          streaks(q, [-0.5, 0, 0.5, 37], 24, [2, 9], [0.03, 0.08], 0.3, [205, 207, 210], 0.01);
          joints(q, 0.7);
          weather(q, 0.34, 0.16);
        });
        const tdzTex = sheet(-TDZ_W / 2 - 0.15, 0, TDZ_W / 2 + 0.15, TDZ1 - TDZ0 + 0.3, 56, (q) => {
          lay(q, [R(-TDZ_W / 2, 0.15, TDZ_W / 2, TDZ1 - TDZ0 + 0.15)], WHITE, 0.13);
          blotches(q, [-1, 0, 1, 23], 14, [0.5, 1.6], 0.16, GREY, 3);
          streaks(q, [-1, 0, 1, 23], 26, [2, 10], [0.03, 0.1], 0.3, RUBBER, 0.02);
          joints(q, 0.5, 1e6);
          weather(q, 0.3, 0.13);
        });
        const SW = 3 * FT, SB = 0.13, STILE = 14;
        const sdTex = sheet(0, 0, SW + SB, STILE, 60, (q) => {
          const g = q.g;
          g.fillStyle = rgba(BLACK, 0.88); g.fillRect(SW - 0.02, 0, SB + 0.02, STILE);
          g.fillStyle = rgba(WHITE, 1); g.fillRect(0, 0, SW, STILE);
          blotches(q, [0, 1.5, SW, STILE - 1.5], 10, [0.3, 1.1], 0.14, GREY, 2.5);
          blotches(q, [0, 1.5, 0.3, STILE - 1.5], 12, [0.2, 0.5], 0.2, [128, 116, 96], 3);
          joints(q, 0.6, 1e6, STILE / 2);
          weather(q, 0.34, 0.13);
        });
        sdTex.wrapS = sdTex.wrapT = THREE.RepeatWrapping;
        const clMat = paintMat(clTex), tdzMat = paintMat(tdzTex), sdMat = paintMat(sdTex);

        const tiles = [];
        for (let i = 0; i < nTile; i++) tiles.push({ a: ZE + i * span, b: ZE + (i + 1) * span, cl: paintIn(rw, clMat, L.paint), tdz: paintIn(rw, tdzMat, L.paint), sd: paintIn(rw, sdMat, L.paint), S: newLights() });
        for (const T of tiles) { T.flushLight = flushIn(T.S); T.edgeLight = edgeIn(T.S); }

        /* ---- centerline: 120 ft stripes and 80 ft gaps counted from each end, meeting near the middle ---- */
        for (const fromS of [false, true]) for (let i = 0, s = CL0; s < LEN / 2; i++, s += CL_PITCH) {
          const own = (x) => (fromS ? LEN - x : x), n0 = fromS ? LEN - (s + CL_LEN) : s, n1 = fromS ? LEN - s : s + CL_LEN;
          const x0 = Math.max(n0, ZE), x1 = Math.min(n1, LEN - ZE);
          if (x1 - x0 < 0.2) continue;
          const v = (x) => 1 - (own(x) - (s - 0.15)) / (CL_LEN + 0.3);
          tiles[tileOf((x0 + x1) / 2)].cl.rect(-CL_W / 2 - 0.15, x0 - (x0 === n0 ? 0.15 : 0), CL_W / 2 + 0.15, x1 + (x1 === n1 ? 0.15 : 0), { v0: v(x0), v1: v(x1), u0: i % 2 ? 1 : 0, u1: i % 2 ? 0 : 1 });
        }

        /* ---- touchdown zone bars: 3 at 500 ft (the end builder), the aiming point at 1,000 ft (the end builder),
               then pairs at 1,500 and 2,000 ft and single bars at 2,500 and 3,000 ft ---- */
        for (const fromS of [false, true]) for (const [D, bars] of [[1500, 2], [2000, 2], [2500, 1], [3000, 1]]) {
          const s0 = TDZ0 + (D - 500) * FT, n0 = fromS ? LEN - (s0 + TDZ1 - TDZ0) : s0, n1 = n0 + TDZ1 - TDZ0;
          if (n0 < ZE || n1 > LEN - ZE) continue;
          const p = tiles[tileOf((n0 + n1) / 2)].tdz;
          TDZ_T.slice(0, bars).forEach((c, i) => { for (const sg of [-1, 1]) p.rect(sg * c - TDZ_W / 2 - 0.15, n0 - 0.15, sg * c + TDZ_W / 2 + 0.15, n1 + 0.15, { u0: sg > 0 ? 0 : 1, u1: sg > 0 ? 1 : 0, v0: i === 1 ? 0 : 1, v1: i === 1 ? 1 : 0 }); });
        }

        /* ---- side stripes, edge to edge of each tile ---- */
        for (const T of tiles) for (const sg of [-1, 1]) {
          const tO = sg * HALF, tI = sg * (HALF - (SW + SB));                              // texture x = 0 is the outer edge
          T.sd.poly([{ t: tO, s: T.a, u: 0, v: T.a / STILE }, { t: tI, s: T.a, u: 1, v: T.a / STILE }, { t: tI, s: T.b, u: 1, v: T.b / STILE }, { t: tO, s: T.b, u: 0, v: T.b / STILE }]);
        }

        /* ---- centerline lights, touchdown zone lights and edge lights ---- */
        const f50 = (d, k) => (d < 1000 * FT ? RED : d < 3000 * FT && k % 2 ? RED : WHT);       // what traffic rolling toward an end sees
        const seen = [];
        for (const fromS of [false, true]) for (let k = 1, s; (s = LIGHT0 + k * 50 * FT) < LEN / 2; k++) {
          const sn = fromS ? LEN - s : s;
          if (sn < ZE || sn >= LEN - ZE) continue;
          const kN = Math.round((LEN - sn - LIGHT0) / (50 * FT)), kS = Math.round((sn - LIGHT0) / (50 * FT));
          tiles[tileOf(sn)].flushLight(fromS ? -0.6 : 0.6, sn, f50(LEN - sn, kN), f50(sn, kS), { size: 0.75 });
        }
        for (const fromS of [false, true]) for (let k = 1, s; (s = LIGHT0 + k * 100 * FT) < 3000 * FT; k++) {
          const sn = fromS ? LEN - s : s;
          if (sn < ZE || sn >= LEN - ZE) continue;
          for (const sg of [-1, 1]) for (const f of [36, 41, 46]) tiles[tileOf(sn)].flushLight(sg * f * FT, sn, fromS ? null : WHT, fromS ? WHT : null, { size: 0.7 });
        }
        const pairs = [];
        for (const s of RW.edge) if (s >= ZE && s < LEN - ZE) for (const sg of [-1, 1]) pairs.push([sg * EDGE_T, s]);
        for (const e of RW.extraEdge || []) pairs.push(e);
        for (const [t, s] of pairs) {
          if (RW.taxiNear(t, s, 4)) continue;
          tiles[tileOf(s)].edgeLight(t, s, s > LEN - 2000 * FT ? YEL : WHT, s < 2000 * FT ? YEL : WHT);
        }
        for (const T of tiles) {
          for (const k of ['cl', 'tdz', 'sd']) T[k].build();
          emitLights(rw, T.S);
        }

        /* ---- runway shoulder markings (yellow 45 degree stripes every 100 ft, pointing into the runway from each
               end), tiled over the whole length, left out where a taxiway joins ---- */
        if (RW.shoulder) {
          const YW = 1.1, BORD = 0.08, WT = YW + 2 * BORD, TILE = 9, r2 = Math.SQRT2;
          const tex = sheet(0, 0, WT, TILE, 64, (q) => {
            const g = q.g;
            g.fillStyle = rgba(BLACK, 0.8); g.fillRect(0, 0, WT, TILE);
            g.fillStyle = rgba(YELLOW, 1); g.fillRect(BORD, 0, YW, TILE);
            blotches(q, [BORD, 1, WT - BORD, TILE - 1], 16, [0.3, 0.9], 0.2, [236, 206, 120], 2);
            blotches(q, [0, 1, WT, TILE - 1], 10, [0.2, 0.7], 0.2, [120, 104, 70], 1.5);
            weather(q, 0.4, 0.14, 0.05);
          });
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
          const mat = kit.surface(tex, L.paint, { roughness: 0.82, vertexColors: true });
          const nT = Math.ceil(LEN / 500), ps = [];
          for (let i = 0; i < nT; i++) ps.push(paintIn(rw, mat, L.paint));
          const tIn = HALF + 0.9, tOut = RW.shoulderHalf - 0.5, d = tOut - tIn;
          for (const fromS of [false, true]) for (let k = 1, tip; (tip = (fromS ? 4.5 : 2.5) + k * 100 * FT) < LEN / 2; k++) for (const sg of [-1, 1]) {
            const sTip = fromS ? LEN - tip : tip, dir = fromS ? 1 : -1;                // the arm runs outward and away from the interior
            const pI = [sg * tIn, sTip], pO = [sg * tOut, sTip + dir * d];
            const mid = [(pI[0] + pO[0]) / 2, (pI[1] + pO[1]) / 2];
            if (RW.taxiNear(mid[0], mid[1], 12) || RW.taxiNear(pI[0], pI[1], 12) || RW.taxiNear(pO[0], pO[1], 12)) continue;
            const len = Math.hypot(pO[0] - pI[0], pO[1] - pI[1]), nx = (pO[1] - pI[1]) / len, nz = -(pO[0] - pI[0]) / len, h = YW / 2 + BORD, ph = ((tip * 0.37) % 1);
            ps[Math.min(nT - 1, Math.floor(mid[1] / 500))].poly([
              { t: pI[0] + nx * h, s: pI[1] + nz * h, u: 0, v: ph }, { t: pI[0] - nx * h, s: pI[1] - nz * h, u: 1, v: ph },
              { t: pO[0] - nx * h, s: pO[1] - nz * h, u: 1, v: ph + len / TILE }, { t: pO[0] + nx * h, s: pO[1] + nz * h, u: 0, v: ph + len / TILE }]);
          }
          ps.forEach((p) => p.build());
        }

        /* ---- distance remaining signs: size 4 (48 inch) faces in thousands of feet, every 1,000 ft, 15.6 m past the
               edge of 18L. One face looks north for traffic rolling south, one looks south; where both fall at the
               same station they share a housing. ---- */
        {
          const solid = [], faces = [], y0 = 60 * 0.0254 - DIST, rows = new Map();
          const stat = (s) => { for (const [k, v] of rows) if (Math.abs(k - s) < 1.2) return v; const v = { s, n: null, so: null }; rows.set(s, v); return v; };
          for (let r = 1; r * 1000 < RW.lenFt - 900; r++) {
            stat(r * 1000 * FT - 0.2).so = r;                                        // looks south: r thousand feet to go for the northbound
            stat(LEN - r * 1000 * FT - 0.2).n = r;                                   // looks north
          }
          for (const { s, n, so } of rows.values()) {
            const t = RW.side * RW.signT;
            solid.push({ g: box(DIST + 0.06, DIST + 0.06, 0.22), c: HOUSING, m: M(t, y0 + DIST / 2, s) });
            for (const d of [-0.42, 0.42]) { solid.push({ g: cyl(0.04, 0.04, 0, y0, 8), c: ALU, m: M(t + d, 0, s) }); solid.push({ g: cyl(0.055, 0.055, 0.02, 0.1, 8), c: FIX_YEL, m: M(t + d, 0, s) }); }
            solid.push({ g: box(2.7, 0.05, 1.4), c: CONC, m: M(t, 0.025, s) });
            if (n) faces.push({ g: new THREE.PlaneGeometry(DIST, DIST), m: M(t, y0 + DIST / 2, s - 0.112, 0, Math.PI, 0), uv: atlas.cells['d' + n] });
            if (so) faces.push({ g: new THREE.PlaneGeometry(DIST, DIST), m: M(t, y0 + DIST / 2, s + 0.112, 0, 0, 0), uv: atlas.cells['d' + so] });
          }
          rw.add(kit.mesh(bake(solid), bodyMat));
          const fm = new THREE.Mesh(bake(faces), signMat); fm.receiveShadow = true; rw.add(fm);
        }
      }

      /* ====================================================================================================
         THE TWO RUNWAYS. Each is a frame at its north threshold (the north edge of the white bar) turned to the
         runway's heading, one frame at its south threshold turned the other way, and the tiles between.
         Thresholds: 18L north from the aerial fit above, 18L south and both ends of 18R from the rectified
         crops in ref/runway2/ (threshold bar read to about 0.3 m; the two bars of 18R are 3,733.5 m apart and of
         18L 2,742.7 m, which are the published 12,250 and 9,000 ft to the foot).
         ==================================================================================================== */
      const FRAME = (O, u, name) => { const g = new THREE.Group(); g.name = name; g.position.set(O[0], 0, O[1]); g.rotation.y = Math.atan2(u[0], u[1]); group.add(g); return g; };
      const unitOf = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
      const makeNear = (O, u) => (t, s, margin) => {
        const x = O[0] + u[0] * s + u[1] * t, z = O[1] + u[1] * s - u[0] * t;
        for (const sg of taxiSegs) {
          if (Math.abs(sg.a[0] - x) > 300 && Math.abs(sg.b[0] - x) > 300) continue;
          if (Math.abs(sg.a[1] - z) > 300 && Math.abs(sg.b[1] - z) > 300) continue;
          if (kit.segDist([x, z], sg.a, sg.b) < sg.w / 2 + margin) return true;
        }
        return false;
      };
      const ZONE = S_END18;
      const DEFS = [
        { id: '18L/36R', lenFt: 9000, side: 1, signT: 38.5, shoulder: false,
          N: { O: O18, u: U18, letter: 'L', digits: '18', padLen: 400 * FT, padHalf: 26.55, als: 24, papi: { s: 447.8, pu: 79.3 }, wear: 1, seed: 0, slice: true },
          S: { O: [504.47, 2538.45], letter: 'R', digits: '36', padLen: 400 * FT, padHalf: 26.55, als: 22, papi: null, wear: 0.5, seed: 11, slice: false },
          extraEdge: [[-23.9, 438.2]] },
        { id: '18R/36L', lenFt: 12250, side: -1, signT: 50, shoulder: true, shoulderHalf: 45.5,
          N: { O: [-1623.95, -1288.19], letter: 'R', digits: '18', padLen: 305, padHalf: 45.5, als: 12, papi: { s: 403.5, pu: 84.4 }, wear: 0.5, seed: 23, slice: false },
          S: { O: [-1538.15, 2444.31], letter: 'L', digits: '36', padLen: 305, padHalf: 45.5, als: 12, papi: { s: 344.4, pu: 84.4 }, wear: 0.5, seed: 37, slice: false } },
      ];
      for (const D of DEFS) {
        const uRun = unitOf(D.N.O, D.S.O), LEN = Math.hypot(D.S.O[0] - D.N.O[0], D.S.O[1] - D.N.O[1]), uBack = [-uRun[0], -uRun[1]];
        const nE = Math.round((LEN - 23) / (200 * FT)), edge = Array.from({ length: nE + 1 }, (_, j) => 11.5 + (j * (LEN - 23)) / nE);
        const nearN = makeNear(D.N.O, D.N.u || uRun), nearS = makeNear(D.S.O, uBack), nearRun = makeNear(D.N.O, uRun);
        buildEnd(Object.assign({ rw: FRAME(D.N.O, D.N.u || uRun, D.id + ' north end'), zone: ZONE, taxiNear: nearN, edgeStations: edge }, D.N));
        buildEnd(Object.assign({ rw: FRAME(D.S.O, uBack, D.id + ' south end'), zone: ZONE, taxiNear: nearS, edgeStations: edge.filter((s) => s > LEN - ZONE).map((s) => LEN - s) }, D.S));
        buildRun({ rw: FRAME(D.N.O, uRun, D.id + ' along'), L: LEN, zone: ZONE, lenFt: D.lenFt, side: D.side, signT: D.signT, shoulder: D.shoulder, shoulderHalf: D.shoulderHalf, edge, extraEdge: D.extraEdge, taxiNear: nearRun, seed: 51 + D.lenFt % 97 });
      }
    },
  };
})();
