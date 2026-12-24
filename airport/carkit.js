/* The car kit: what every car on the field is built with. Designs live one per file in cars/ and register on
   AUS.carDesigns; cars/HOWTO.md is how to make one, cars/index.html shows them.

   A design is code that draws one car twice, with the builder below:
     build(b)  the car up close: shell, glass, lights, grille, mirrors, wheels. Up to 2,000 triangles.
     low(b)    the same car from far away, the same outline and glass line. Up to 150 triangles.
   The field holds about 14,000 cars, so only the nearest few hundred are drawn with build(); the rest use low().

   Every car is one geometry and one shared material: a painted texture sheet (the atlas) tinted by vertex color.
   The paint color comes from each copy (an InstancedMesh color), and only the tiles marked paint take it, so a red
   car keeps black tires, dark glass and white headlights. That is the paintMask attribute and the shader patch in
   material().

   A car's own axes: +x forward, +y up, +z to its right; the origin on the ground under the middle of the car. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.carDesigns = AUS.carDesigns || {};

  const rand = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
  const canvasTexture = (THREE, w, h, draw, srgb = true) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4; return t;
  };

  /* ---------------------------------------------------------------- the atlas: 1024 by 1024 */
  // Tiles marked paint take the copy's color. Everything else keeps its own.
  const PAINT = new Set(['paint', 'paintLow', 'paintTwo']);
  const WHOLE = new Set(['glass', 'glassF', 'glassRoof']);   // tiles a shell lays once over all its faces of that tile
  function atlas(THREE) {
    const SIZE = 1024, TILES = {}, mats = [], glow = [], R = rand(23);
    const map = canvasTexture(THREE, SIZE, SIZE, (g) => {
      g.fillStyle = '#808080'; g.fillRect(0, 0, SIZE, SIZE);
      const tile = (name, x, y, w, h, rough, metal, draw, extra) => {
        TILES[name] = Object.assign({ x, y, w, h }, extra); mats.push([x, y, w, h, rough, metal]);
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(w, h); g.restore();
      };
      const fill = (c, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
      const speck = (w, h, n, c, a, s0, s1) => { g.fillStyle = c; for (let i = 0; i < n; i++) { g.globalAlpha = a * (0.3 + R() * 0.7); const s = s0 + R() * (s1 - s0); g.fillRect(R() * w, R() * h, s, s); } g.globalAlpha = 1; };
      const vgrad = (w, h, stops) => { const gr = g.createLinearGradient(0, 0, 0, h); for (const [t, c] of stops) gr.addColorStop(t, c); g.fillStyle = gr; g.fillRect(0, 0, w, h); };

      // paint: near white and even, so the copy's color shows true. (It had a faint gradient for the sky's reflection, but
      // a shell lays the tile on each face, so the gradient repeated: ribs along a hood, a sunburst on an end cap)
      tile('paint', 0, 0, 128, 128, 0.22, 0.35, (w, h) => fill('#f6f6f6', w, h));
      // paint with road grime toward the bottom: for the lower doors and rocker panels
      tile('paintLow', 128, 0, 128, 128, 0.35, 0.3, (w, h) => { vgrad(w, h, [[0, '#f2f2f2'], [0.6, '#e2e1de'], [1, '#b9b4aa']]); speck(w, h, 120, '#6a5f50', 0.25, 1, 3); });
      // a second, contrasting paint for two-tone roofs and taxi or shuttle bands: drawn white, tinted per design
      tile('paintTwo', 256, 0, 128, 128, 0.25, 0.3, (w, h) => fill('#ffffff', w, h));
      // glass: dark, with the sky in its upper part and a soft diagonal reflection. glassF is the windshield
      // glass reads as glass, not a hole: the sky in its upper half, a horizon line, the cabin dark below it. Only partly
      // metallic, so this picture shows: fully metallic glass showed nothing but the ground it reflected, which is dark
      tile('glass', 384, 0, 128, 128, 0.1, 0.35, (w, h) => {
        vgrad(w, h, [[0, '#b7c7d4'], [0.3, '#7e93a5'], [0.48, '#56687a'], [0.52, '#2c3742'], [1, '#161c23']]);
        g.fillStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.moveTo(w * 0.1, h); g.lineTo(w * 0.5, 0); g.lineTo(w * 0.66, 0); g.lineTo(w * 0.26, h); g.fill();
      });
      tile('glassF', 512, 0, 128, 128, 0.1, 0.35, (w, h) => { vgrad(w, h, [[0, '#c3d0da'], [0.45, '#73879a'], [0.6, '#3b4855'], [1, '#1b2128']]); g.fillStyle = 'rgba(10,10,12,0.5)'; g.fillRect(0, h * 0.84, w, h * 0.16); });
      // a glass roof: tinted nearly black, with a little of the sky in it
      tile('glassRoof', 896, 128, 128, 128, 0.08, 0.4, (w, h) => { vgrad(w, h, [[0, '#3a4654'], [0.5, '#1e252d'], [1, '#12161b']]); });
      // black plastic trim: bumpers, cladding, mirror caps, window surrounds
      tile('trim', 640, 0, 128, 128, 0.7, 0.05, (w, h) => { fill('#1c1d1f', w, h); speck(w, h, 160, '#3a3b3e', 0.4, 1, 2); });
      tile('chrome', 768, 0, 128, 128, 0.12, 1.0, (w, h) => vgrad(w, h, [[0, '#f4f6f8'], [0.45, '#9aa1a8'], [0.55, '#5d636a'], [1, '#d6dade']]));
      tile('under', 896, 0, 128, 128, 0.9, 0.1, (w, h) => { fill('#141414', w, h); speck(w, h, 80, '#2d2a26', 0.4, 1, 3); });
      // tires and rims. tread wraps the cylinder; a rim tile is the wheel's face
      tile('tread', 0, 128, 128, 128, 0.92, 0, (w, h) => { fill('#19191a', w, h); g.fillStyle = '#0c0c0c'; for (const y of [0.3, 0.5, 0.7]) g.fillRect(0, h * y - 3, w, 6); speck(w, h, 120, '#6d665c', 0.12, 1, 2); });
      const rim = (name, x, y, draw) => tile(name, x, y, 128, 128, 0.35, 0.8, (w, h) => {
        const c = w / 2, disc = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, r * c, 0, 7); g.fill(); };
        fill('#151516', w, h); disc(1.0, '#1b1b1c'); disc(0.9, '#121213');   // the tire's sidewall around the rim
        draw(c, disc);
      });
      rim('rim5', 128, 128, (c, disc) => {   // a silver five-spoke alloy
        disc(0.68, '#b8bec4'); disc(0.6, '#2b2d30');
        g.fillStyle = '#c3c9ce'; for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; g.save(); g.translate(c, c); g.rotate(a); g.beginPath(); g.moveTo(-0.07 * c, 0); g.lineTo(0.07 * c, 0); g.lineTo(0.13 * c, 0.6 * c); g.lineTo(-0.13 * c, 0.6 * c); g.fill(); g.restore(); }
        disc(0.16, '#d3d8dc'); disc(0.07, '#6b7075');
      });
      rim('rimB', 256, 128, (c, disc) => {   // a dark multi-spoke alloy
        disc(0.68, '#3a3d41'); disc(0.6, '#151618');
        g.fillStyle = '#4a4e53'; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; g.save(); g.translate(c, c); g.rotate(a); g.fillRect(-0.035 * c, 0, 0.07 * c, 0.6 * c); g.restore(); }
        disc(0.15, '#55595e');
      });
      rim('rimS', 384, 128, (c, disc) => {   // a plain silver wheel cover: fleet cars, vans
        disc(0.68, '#aeb3b8'); disc(0.62, '#c6cbd0'); g.strokeStyle = '#80868c'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.beginPath(); g.moveTo(c + Math.cos(a) * 0.25 * c, c + Math.sin(a) * 0.25 * c); g.lineTo(c + Math.cos(a) * 0.6 * c, c + Math.sin(a) * 0.6 * c); g.stroke(); } disc(0.14, '#8d9399');
      });
      rim('rimT', 512, 128, (c, disc) => {   // a truck wheel: six lugs, deep dish
        disc(0.7, '#9da3a9'); disc(0.56, '#6e747a'); disc(0.36, '#b9bec3');
        g.fillStyle = '#3c4044'; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; g.beginPath(); g.arc(c + Math.cos(a) * 0.25 * c, c + Math.sin(a) * 0.25 * c, 0.04 * c, 0, 7); g.fill(); }
        for (let i = 0; i < 6; i++) { const a = (i / 6 + 1 / 12) * 6.283; g.fillStyle = '#2a2d30'; g.beginPath(); g.ellipse(c + Math.cos(a) * 0.46 * c, c + Math.sin(a) * 0.46 * c, 0.07 * c, 0.035 * c, a, 0, 7); g.fill(); }
      });
      // lights. head and tail glow at dusk; amber is the side marker and indicator
      tile('head', 640, 128, 128, 64, 0.1, 0.5, (w, h) => { fill('#2a2d31', w, h); vgrad(w, h, [[0, '#d9dee2'], [1, '#7d848a']]); g.fillStyle = '#fffdf4'; g.fillRect(w * 0.08, h * 0.25, w * 0.84, h * 0.22); g.fillStyle = 'rgba(30,32,36,0.7)'; g.fillRect(w * 0.08, h * 0.6, w * 0.84, h * 0.25); });
      tile('tail', 640, 192, 128, 64, 0.15, 0.2, (w, h) => { fill('#3a0b0c', w, h); g.fillStyle = '#d8191f'; g.fillRect(0, h * 0.2, w, h * 0.45); g.fillStyle = '#ff4a3f'; g.fillRect(0, h * 0.3, w, h * 0.12); g.fillStyle = '#e9e6e0'; g.fillRect(w * 0.42, h * 0.7, w * 0.16, h * 0.2); });
      tile('amber', 768, 128, 64, 64, 0.2, 0.1, (w, h) => fill('#ff9c14', w, h));
      tile('drl', 832, 128, 64, 64, 0.2, 0.1, (w, h) => fill('#f6fbff', w, h));   // a daytime running light strip
      // grilles: black mesh for cars and crossovers, a bar grille for trucks and big SUVs
      tile('grille', 0, 256, 256, 128, 0.5, 0.4, (w, h) => { fill('#101113', w, h); g.fillStyle = '#2c2e31'; for (let y = 0; y < h; y += 10) for (let x = (y / 10) % 2 ? 5 : 0; x < w; x += 10) g.fillRect(x, y, 6, 6); });
      tile('grilleBar', 256, 256, 256, 128, 0.3, 0.7, (w, h) => { fill('#141517', w, h); for (let y = 8; y < h; y += 22) { vgrad(w, 0, []); g.fillStyle = '#8f969d'; g.fillRect(0, y, w, 9); g.fillStyle = '#d5d9dd'; g.fillRect(0, y, w, 3); } });
      // a license plate: a generic white plate with dark characters
      tile('plate', 512, 256, 128, 64, 0.5, 0.1, (w, h) => { fill('#f1f0ea', w, h); g.strokeStyle = '#3b3e44'; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#26313f'; g.font = '700 30px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KXT 4182', w / 2, h * 0.56, w * 0.86); });
      // a pickup's bed liner and a van's cargo floor
      tile('bed', 640, 256, 128, 128, 0.85, 0.05, (w, h) => { fill('#202123', w, h); g.fillStyle = '#2d2e31'; for (let x = 4; x < w; x += 16) g.fillRect(x, 0, 6, h); speck(w, h, 120, '#45464a', 0.3, 1, 2); });
      // the cabin seen through glass from close by is in glass itself; seats for open cabs
      tile('seat', 768, 256, 128, 128, 0.8, 0, (w, h) => { fill('#2a2b2e', w, h); g.fillStyle = 'rgba(0,0,0,0.3)'; for (let y = 12; y < h; y += 20) g.fillRect(6, y, w - 12, 3); });
      // liveries: a taxi roof sign and side lettering, the parking shuttle band. Drawn on white, tinted per design
      const label = (str, color, size, wt) => (w, h) => { fill('#ffffff', w, h); g.fillStyle = color; g.font = `${wt || 800} ${Math.round(h * size)}px "Helvetica Neue", Helvetica, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(str, w / 2, h * 0.54, w * 0.92); };
      tile('tTaxi', 0, 384, 256, 64, 0.4, 0.1, label('TAXI', '#141414', 0.7));
      tile('tShuttle', 256, 384, 512, 64, 0.4, 0.1, label('AIRPORT PARKING SHUTTLE', '#1d3a7a', 0.55));
      tile('tHotel', 768, 384, 256, 64, 0.4, 0.1, label('HOTEL SHUTTLE', '#3b3e44', 0.55));
      tile('tRental', 0, 448, 512, 64, 0.4, 0.1, label('RENTAL CAR SHUTTLE', '#1f6b45', 0.55));
      glow.push(['head', '#3c3a30'], ['tail', '#5a0606'], ['amber', '#7a4004'], ['drl', '#6e7070']);
    });
    const K = 4, small = SIZE / K;
    const orm = canvasTexture(THREE, small, small, (g) => { g.fillStyle = 'rgb(0,200,20)'; g.fillRect(0, 0, small, small); for (const [x, y, w, h, r, m] of mats) { g.fillStyle = `rgb(0,${Math.round(r * 255)},${Math.round(m * 255)})`; g.fillRect(x / K, y / K, w / K, h / K); } }, false);
    const emissive = canvasTexture(THREE, small, small, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, small, small); for (const [name, c] of glow) { const t = TILES[name]; g.fillStyle = c; g.fillRect(t.x / K, t.y / K, t.w / K, t.h / K); } });
    return { SIZE, TILES, map, orm, emissive };
  }

  /* ---------------------------------------------------------------- the material */
  /* One material for every car. Only paint tiles take the copy's color (the paintMask attribute); the shader patch
     replaces three.js's "multiply the whole vertex color by the instance color". */
  function material(THREE, A) {
    const m = new THREE.MeshStandardMaterial({ map: A.map, roughnessMap: A.orm, metalnessMap: A.orm, roughness: 1, metalness: 1, vertexColors: true, emissive: 0xffffff, emissiveMap: A.emissive, emissiveIntensity: 1.2, envMapIntensity: 1.0 });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <color_pars_vertex>', '#include <color_pars_vertex>\nattribute float paintMask;')
        .replace('#include <color_vertex>', [
          '#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )', 'vColor = vec3( 1.0 );', '#endif',
          '#ifdef USE_COLOR', 'vColor *= color;', '#endif',
          '#ifdef USE_INSTANCING_COLOR', 'vColor.xyz *= mix( vec3( 1.0 ), instanceColor.xyz, paintMask );', '#endif',
        ].join('\n'));
    };
    m.customProgramCacheKey = () => 'car-paint-mask';
    return m;
  }

  /* ---------------------------------------------------------------- the shell's shape, for laying things on it */
  const ringDefaults = (r) => ({ x: r.x, y0: r.y0, y1: r.y1, w: r.w, wt: r.wt == null ? r.w : r.wt, e: r.e || 4, yw: r.yw == null ? (r.y0 + r.y1) / 2 : r.yw });
  /** the shell's ring at station x, interpolated between its neighbors (rings rear to front) */
  function ringAt(rings, x) {
    const R = rings.map(ringDefaults); if (x <= R[0].x) return R[0]; if (x >= R[R.length - 1].x) return R[R.length - 1];
    for (let i = 1; i < R.length; i++) if (x <= R[i].x) { const a = R[i - 1], b = R[i], t = (x - a.x) / (b.x - a.x || 1), m = (k) => a[k] + (b[k] - a[k]) * t; return { x, y0: m('y0'), y1: m('y1'), w: m('w'), wt: m('wt'), e: m('e'), yw: m('yw') }; }
    return R[R.length - 1];
  }
  /** a point on a ring's right half: k from 0 (bottom center) to sides (top center), the shell's own formula */
  function section(r, k, sides) {
    const t = -Math.PI / 2 + (Math.PI * k) / sides, cs = Math.cos(t), sn = Math.sin(t), hb = r.yw - r.y0, ht = r.y1 - r.yw;
    const yy = sn < 0 ? r.yw - hb * Math.pow(-sn, 2 / r.e) : r.yw + ht * Math.pow(sn, 2 / r.e), f = sn > 0 ? Math.pow(sn, 2 / r.e) : 0;
    return [r.x, yy, (r.w + (r.wt - r.w) * f) * Math.pow(Math.abs(cs), 2 / r.e)];
  }
  /** a point [x, y, z] on the shell's right side at station x and section index k (0 bottom center to sides, top center) */
  function surface(rings, sides, x, k) { return section(ringAt(rings, x), k, sides); }
  /** the shell's half width at station x and height y: where a door handle or a mirror's stalk meets the body */
  function halfWidth(rings, x, y) {
    const r = ringAt(rings, x);
    if (y <= r.yw) { const s = Math.min(1, (r.yw - y) / (r.yw - r.y0 || 1)); return r.w * Math.pow(Math.max(0, 1 - Math.pow(s, r.e)), 1 / r.e); }   // the section below its widest point: y falls as (-sin)^(2/e), so -sin is s^(e/2) and cos^2 is 1 - s^e
    const sn = Math.pow(Math.min(1, (y - r.yw) / (r.y1 - r.yw || 1)), r.e / 2), f = Math.pow(sn, 2 / r.e), cs = Math.sqrt(Math.max(0, 1 - sn * sn));
    return (r.w + (r.wt - r.w) * f) * Math.pow(cs, 2 / r.e);
  }

  /* ---------------------------------------------------------------- the builder */
  /* The vehicles piece's builder (box, prism, quad, cyl, lathe, loft, tube, decal), with what cars need on top:
     shell() for a rounded body, carWheel() for a wheel with its rim, and the paint mask. */
  function Builder(THREE, A) {
    const P = [], N = [], T = [], C = [], MK = [], rnd = rand(5);
    let M = new THREE.Matrix4(), tris = 0;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), v = new THREE.Vector3(), col = new THREE.Color();
    const mapper = (name) => {
      const t = A.TILES[name] || A.TILES.paint, pad = 2;
      return (u, w2) => [(t.x + pad + Math.min(1, Math.max(0, u)) * (t.w - 2 * pad)) / A.SIZE, 1 - (t.y + pad + (1 - Math.min(1, Math.max(0, w2))) * (t.h - 2 * pad)) / A.SIZE];
    };
    const tri = (p0, p1, p2, t0, t1, t2, color, tile, n0, n1, n2) => {
      a.set(p0[0], p0[1], p0[2]).applyMatrix4(M); b.set(p1[0], p1[1], p1[2]).applyMatrix4(M); c.set(p2[0], p2[1], p2[2]).applyMatrix4(M);
      P.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      if (n0) for (const q of [n0, n1, n2]) { v.set(q[0], q[1], q[2]).transformDirection(M); N.push(v.x, v.y, v.z); }
      else { n.subVectors(b, a).cross(v.subVectors(c, a)).normalize(); N.push(n.x, n.y, n.z, n.x, n.y, n.z, n.x, n.y, n.z); }
      T.push(t0[0], t0[1], t1[0], t1[1], t2[0], t2[1]);
      col.set(color || '#ffffff'); const mk = PAINT.has(tile) ? 1 : 0;
      for (let i = 0; i < 3; i++) { C.push(col.r, col.g, col.b); MK.push(mk); }
      tris++;
    };
    const B = {
      /** run fn with the axes moved and turned: ry about up, rz pitches the nose up, rx rolls */
      at(x, y, z, ry, rz, rx, fn) { const keep = M; M = M.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YZX')).setPosition(x, y, z)); fn(); M = keep; },
      /** corners counterclockwise seen from outside, starting bottom left */
      quad(p0, p1, p2, p3, tile, color, ns) {
        const uv = mapper(tile), t0 = uv(0, 0), t1 = uv(1, 0), t2 = uv(1, 1), t3 = uv(0, 1);
        tri(p0, p1, p2, t0, t1, t2, color, tile, ns && ns[0], ns && ns[1], ns && ns[2]);
        tri(p0, p2, p3, t0, t2, t3, color, tile, ns && ns[0], ns && ns[2], ns && ns[3]);
      },
      /** a box by its center and size. faces: { f, b, t, u, r, l: [tile, color] or null to leave it out } */
      box(cx, cy, cz, sx, sy, sz, color, tile, faces = {}) {
        const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
        const F = { r: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], l: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], f: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], b: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], t: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], u: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]] };
        for (const k in F) { let o = faces[k]; if (o === undefined && (k === 'r' || k === 'l')) o = faces.s; if (o === null || (k === 'u' && o === undefined && y0 < 0.25)) continue; B.quad(F[k][0], F[k][1], F[k][2], F[k][3], (o && o[0]) || tile || 'paint', (o && o[1]) || color); }
      },
      /** a side-view outline [[x, y]...] (counterclockwise seen from the right) pushed across from z0 to z1.
          segs[i] = [tile, color] or null for the face from point i to i + 1; caps = [right tile, left tile] */
      prism(pts, z0, z1, color, tile, segs = [], caps) {
        const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
        const trs = THREE.ShapeUtils.triangulateShape(pts.map((q) => new THREE.Vector2(q[0], q[1])), []);
        for (const side of [1, -1]) {
          const z = side > 0 ? z1 : z0, tl = (caps && caps[side > 0 ? 0 : 1]) || tile || 'paint', uv = mapper(tl), t = (q) => uv((q[0] - minx) / (maxx - minx || 1), (q[1] - miny) / (maxy - miny || 1));
          for (const f of trs) { let [i, j, k] = f; const ar = (pts[j][0] - pts[i][0]) * (pts[k][1] - pts[i][1]) - (pts[k][0] - pts[i][0]) * (pts[j][1] - pts[i][1]); if (ar * side < 0) [j, k] = [k, j]; tri([pts[i][0], pts[i][1], z], [pts[j][0], pts[j][1], z], [pts[k][0], pts[k][1], z], t(pts[i]), t(pts[j]), t(pts[k]), color, tl); }
        }
        for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], s = segs[i]; if (s === null) continue; B.quad([p[0], p[1], z1], [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], (s && s[0]) || tile || 'paint', (s && s[1]) || color); }
      },
      /** a cylinder along z, centered here; cap is the tile on both ends */
      cyl(r, len, color, side, cap, sides = 14, capColor) {
        const z0 = -len / 2, z1 = len / 2, uvS = mapper(side), uvC = cap ? mapper(cap) : null;
        for (let i = 0; i < sides; i++) {
          const a0 = (i / sides) * 6.2832, a1 = ((i + 1) / sides) * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
          const p = [[r * c0, r * s0, z0], [r * c1, r * s1, z0], [r * c1, r * s1, z1], [r * c0, r * s0, z1]], nn = [[c0, s0, 0], [c1, s1, 0], [c1, s1, 0], [c0, s0, 0]], t = [uvS(i / sides, 0), uvS((i + 1) / sides, 0), uvS((i + 1) / sides, 1), uvS(i / sides, 1)];
          tri(p[0], p[1], p[2], t[0], t[1], t[2], color, side, nn[0], nn[1], nn[2]); tri(p[0], p[2], p[3], t[0], t[2], t[3], color, side, nn[0], nn[2], nn[3]);
          if (uvC) {
            tri([0, 0, z1], p[3], p[2], uvC(0.5, 0.5), uvC(0.5 + c0 / 2, 0.5 + s0 / 2), uvC(0.5 + c1 / 2, 0.5 + s1 / 2), capColor || color, cap);
            tri([0, 0, z0], p[1], p[0], uvC(0.5, 0.5), uvC(0.5 - c1 / 2, 0.5 + s1 / 2), uvC(0.5 - c0 / 2, 0.5 + s0 / 2), capColor || color, cap);
          }
        }
      },
      /** a road wheel at axle x, its outer face at side z (+ right, - left): tire radius r, width w, a rim tile */
      carWheel(x, z, r, w, rim = 'rim5', sides = 16) { B.at(x, r, z - Math.sign(z) * w / 2, 0, 0, 0, () => B.cyl(r, w, '#ffffff', 'tread', rim, sides)); },
      /** A wheel for the far-away version: only its outer face, a six-sided disc of four triangles in place of a drum of
          about twenty-four. Seen from the side it is the same wheel; from above the body hides it either way. The wheels
          were two thirds of every far-away car, and there are fourteen thousand of those on screen. */
      wheelDisc(x, z, r, rim = 'rim5') {
        const uv = mapper(rim), s = Math.sign(z) || 1, v = [];
        for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832; v.push([[x + Math.cos(a) * r, r + Math.sin(a) * r, z], uv(0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a))]); }
        for (let i = 1; i < 5; i++) { const a = v[0], c = v[i], d = v[i + 1]; if (s > 0) tri(a[0], c[0], d[0], a[1], c[1], d[1], '#ffffff', rim); else tri(a[0], d[0], c[0], a[1], d[1], c[1], '#ffffff', rim); }
      },
      /** the dark liner inside a wheel arch, so the arch does not show daylight: a half drum over the wheel at axle x,
          radius ra (the arch), from the body side at |z| = zo inward by depth, on both sides */
      wheelWell(x, ra, zo, depth, sides = 8) {
        const uv = mapper('under');
        for (const s of [1, -1]) for (let i = 0; i < sides; i++) {
          const a0 = (i / sides) * Math.PI, a1 = ((i + 1) / sides) * Math.PI, p = (a, z) => [x + Math.cos(a) * ra, ra * 0.92 + Math.sin(a) * ra * 0.9, z];
          const zo1 = s * zo, zi = s * (zo - depth);
          const q0 = p(a0, zi), q1 = p(a1, zi), q2 = p(a1, zo1), q3 = p(a0, zo1);
          if (s > 0) { tri(q0, q2, q1, uv(0, 0), uv(1, 1), uv(1, 0), '#ffffff', 'under'); tri(q0, q3, q2, uv(0, 0), uv(0, 1), uv(1, 1), '#ffffff', 'under'); }
          else { tri(q0, q1, q2, uv(0, 0), uv(1, 0), uv(1, 1), '#ffffff', 'under'); tri(q0, q2, q3, uv(0, 0), uv(1, 1), uv(0, 1), '#ffffff', 'under'); }
        }
        // and a dark wall across the liner's inner end, so the arch does not show daylight from the far side of the car
        for (const s of [1, -1]) {
          const zi = s * (zo - depth), y0 = ra * 0.66, y1 = ra * 1.82,   /* from below the axle up: under that the tire hides it, and on a tall truck a lower wall showed under the body */ c = [[x - ra, y0, zi], [x + ra, y0, zi], [x + ra, y1, zi], [x - ra, y1, zi]];
          if (s > 0) { tri(c[0], c[1], c[2], uv(0, 0), uv(1, 0), uv(1, 1), '#ffffff', 'under'); tri(c[0], c[2], c[3], uv(0, 0), uv(1, 1), uv(0, 1), '#ffffff', 'under'); }
          else { tri(c[0], c[2], c[1], uv(0, 0), uv(1, 1), uv(1, 0), '#ffffff', 'under'); tri(c[0], c[3], c[2], uv(0, 0), uv(0, 1), uv(1, 1), '#ffffff', 'under'); }
        }
      },
      /** a shape turned about the vertical axis: [[radius, height]...] from the bottom up */
      lathe(prof, sides, color, tile) {
        const uv = mapper(tile), h0 = prof[0][1], h1 = prof[prof.length - 1][1] || 1;
        for (let i = 0; i < sides; i++) {
          const a0 = (i / sides) * 6.2832, a1 = ((i + 1) / sides) * 6.2832;
          for (let j = 1; j < prof.length; j++) {
            const [r0, y0] = prof[j - 1], [r1, y1] = prof[j], v0 = (y0 - h0) / (h1 - h0 || 1), v1 = (y1 - h0) / (h1 - h0 || 1);
            const p0 = [r0 * Math.cos(a1), y0, r0 * Math.sin(a1)], p1 = [r0 * Math.cos(a0), y0, r0 * Math.sin(a0)], p2 = [r1 * Math.cos(a0), y1, r1 * Math.sin(a0)], p3 = [r1 * Math.cos(a1), y1, r1 * Math.sin(a1)];
            const t0 = uv(i / sides, v0), t1 = uv((i + 1) / sides, v0), t2 = uv((i + 1) / sides, v1), t3 = uv(i / sides, v1);
            if (r0 > 0.001) tri(p0, p1, p2, t0, t1, t2, color, tile); if (r1 > 0.001) tri(p0, p2, p3, t0, t2, t3, color, tile);
          }
        }
      },
      /** a round bar or hose through points [[x, y, z]...] */
      tube(pts, r, color, tile = 'trim', sides = 6) {
        const uv = mapper(tile), d = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
        for (let k = 1; k < pts.length; k++) {
          const p = pts[k - 1], q = pts[k]; d.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); const L = d.length(); if (L < 1e-4) continue; d.multiplyScalar(1 / L);
          e1.set(0, 1, 0); if (Math.abs(d.y) > 0.92) e1.set(1, 0, 0); e1.crossVectors(d, e1).normalize(); e2.crossVectors(e1, d).normalize();
          for (let i = 0; i < sides; i++) {
            const f0 = (i / sides) * 6.2832, f1 = ((i + 1) / sides) * 6.2832, o = (base, f) => [base[0] + (e1.x * Math.cos(f) + e2.x * Math.sin(f)) * r, base[1] + (e1.y * Math.cos(f) + e2.y * Math.sin(f)) * r, base[2] + (e1.z * Math.cos(f) + e2.z * Math.sin(f)) * r];
            B.quad(o(p, f1), o(p, f0), o(q, f0), o(q, f1), tile, color);
          }
        }
      },
      /** a flat patch of a tile just off a surface. face: 'r' right side, 'l' left, 'f' front, 'b' back, 't' top */
      decal(tile, x, y, z, w, h, face, color = '#ffffff') {
        const q = { r: [[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]], l: [[x + w / 2, y - h / 2, z], [x - w / 2, y - h / 2, z], [x - w / 2, y + h / 2, z], [x + w / 2, y + h / 2, z]],
          f: [[x, y - h / 2, z + w / 2], [x, y - h / 2, z - w / 2], [x, y + h / 2, z - w / 2], [x, y + h / 2, z + w / 2]], b: [[x, y - h / 2, z - w / 2], [x, y - h / 2, z + w / 2], [x, y + h / 2, z + w / 2], [x, y + h / 2, z - w / 2]],
          t: [[x - w / 2, y, z + h / 2], [x + w / 2, y, z + h / 2], [x + w / 2, y, z - h / 2], [x - w / 2, y, z - h / 2]] }[face];
        B.quad(q[0], q[1], q[2], q[3], tile, color);
      },
      both(tile, x, y, zHalf, w, h, color) { B.decal(tile, x, y, zHalf, w, h, 'r', color); B.decal(tile, x, y, -zHalf, w, h, 'l', color); },
      /** A rounded body, symmetric about z = 0, lofted through cross-sections along x (rear to front).
          Each ring: { x, y0 bottom, y1 top, w half width at its widest, wt half width at the top (tumblehome),
          e squareness (2 is an ellipse, 4 to 6 is a car's boxy section, default 4), yw height of the widest point
          (default the middle) }. A ring with y1 <= y0 closes the shell to a point.
          o.sides: points around a half section (default 10); o.tile(xMid, yMid, side, ring index, k) chooses the
          tile for each face, so one shell can be paint below the beltline and glass above it;
          o.color; o.caps: close the two ends. Smooth normals, so it shades round. */
      shell(rings, o = {}) {
        const S = o.sides || 10, nr = rings.length, grid = [];
        const sec = (r, k) => {   // k from 0 (bottom center) through S (top center), the right half
          const t = -Math.PI / 2 + (Math.PI * k) / S, e = r.e || 4, cs = Math.cos(t), sn = Math.sin(t);
          const yw = r.yw == null ? (r.y0 + r.y1) / 2 : r.yw, hb = yw - r.y0, ht = r.y1 - yw;
          const yy = sn < 0 ? yw - hb * Math.pow(-sn, 2 / e) : yw + ht * Math.pow(sn, 2 / e);
          const f = sn > 0 ? Math.pow(sn, 2 / e) : 0, half = r.w + ((r.wt == null ? r.w : r.wt) - r.w) * f;
          return [r.x, yy, half * Math.pow(Math.abs(cs), 2 / e)];
        };
        for (let i = 0; i < nr; i++) { const row = []; for (let k = 0; k <= S; k++) row.push(sec(rings[i], k)); grid.push(row); }
        const fwd = rings[nr - 1].x >= rings[0].x ? 1 : -1;   // rings should run rear to front; either way works
        /* Glass is one picture laid over all the glass of the shell (each kind of glass over its own extent), so a
           window reads dark at the sill and light at the top once, whatever the number of faces. Mapped face by face,
           every face repeated the whole picture and a glass roof looked quilted. Other tiles stay face by face. */
        const pick = (i, k, side) => { const a = grid[i][k], c = grid[i + 1][k + 1], ch = o.tile ? o.tile((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, side, i, k) : null; return ch; };
        const ext = {};
        for (const side of [1, -1]) for (let i = 0; i + 1 < nr; i++) for (let k = 0; k < S; k++) {
          const ch = pick(i, k, side), tl = (Array.isArray(ch) ? ch[0] : ch) || 'paint'; if (!WHOLE.has(tl)) continue;
          const e = ext[tl] || (ext[tl] = { xa: Infinity, xb: -Infinity, ya: Infinity, yb: -Infinity });
          for (const p of [grid[i][k], grid[i + 1][k], grid[i + 1][k + 1], grid[i][k + 1]]) { e.xa = Math.min(e.xa, p[0]); e.xb = Math.max(e.xb, p[0]); e.ya = Math.min(e.ya, p[1]); e.yb = Math.max(e.yb, p[1]); }
        }
        const nrm = (i, k, side) => {   // the outward normal: along x crossed with around, on the right half, then mirrored
          const dk = [grid[i][Math.min(S, k + 1)], grid[i][Math.max(0, k - 1)]], di = [grid[Math.min(nr - 1, i + 1)][k], grid[Math.max(0, i - 1)][k]];
          const u = [dk[0][0] - dk[1][0], dk[0][1] - dk[1][1], dk[0][2] - dk[1][2]], w = [(di[0][0] - di[1][0]) * fwd, (di[0][1] - di[1][1]) * fwd, (di[0][2] - di[1][2]) * fwd];
          let nx = w[1] * u[2] - w[2] * u[1], ny = w[2] * u[0] - w[0] * u[2], nz = w[0] * u[1] - w[1] * u[0];
          const L = Math.hypot(nx, ny, nz) || 1;
          return [nx / L, ny / L, (nz / L) * side];
        };
        for (const side of [1, -1]) for (let i = 0; i + 1 < nr; i++) for (let k = 0; k < S; k++) {
          const q = (ii, kk) => { const p = grid[ii][kk]; return [p[0], p[1], p[2] * side]; };
          const p00 = q(i, k), p10 = q(i + 1, k), p11 = q(i + 1, k + 1), p01 = q(i, k + 1);
          const xm = (p00[0] + p11[0]) / 2, ym = (p00[1] + p11[1]) / 2, ch = o.tile ? o.tile(xm, ym, side, i, k) : null;
          const tl = (Array.isArray(ch) ? ch[0] : ch) || 'paint', color = (Array.isArray(ch) && ch[1]) || o.color || '#ffffff', uv = mapper(tl);
          const ys = [p00[1], p10[1], p11[1], p01[1]], y0 = Math.min(...ys), y1 = Math.max(...ys) || 1;
          const E = ext[tl], tt = E ? (p) => uv((p[0] - E.xa) / (E.xb - E.xa || 1), (p[1] - E.ya) / (E.yb - E.ya || 1)) : (p, u) => uv(u, (p[1] - y0) / (y1 - y0 || 1));
          const n00 = nrm(i, k, side), n10 = nrm(i + 1, k, side), n11 = nrm(i + 1, k + 1, side), n01 = nrm(i, k + 1, side);
          if (side > 0) { tri(p00, p10, p11, tt(p00, 0), tt(p10, 1), tt(p11, 1), color, tl, n00, n10, n11); tri(p00, p11, p01, tt(p00, 0), tt(p11, 1), tt(p01, 0), color, tl, n00, n11, n01); }
          else { tri(p00, p11, p10, tt(p00, 0), tt(p11, 1), tt(p10, 1), color, tl, n00, n11, n10); tri(p00, p01, p11, tt(p00, 0), tt(p01, 0), tt(p11, 1), color, tl, n00, n01, n11); }
        }
        if (o.caps) for (const [i, dir] of [[0, -1], [nr - 1, 1]]) {
          const row = grid[i], cx = row[0][0], cy = (row[0][1] + row[S][1]) / 2, tl = o.capTile || 'paint', uv = mapper(tl), nn = [dir, 0, 0];
          for (const side of [1, -1]) for (let k = 0; k < S; k++) {
            const p0 = [row[k][0], row[k][1], row[k][2] * side], p1 = [row[k + 1][0], row[k + 1][1], row[k + 1][2] * side], c0 = [cx, cy, 0];
            // wound so each cap faces out of its end (they faced in, and the culled tail looked hollow)
            if (dir * side > 0) tri(c0, p1, p0, uv(0.5, 0.5), uv(1, 1), uv(0, 0), o.color || '#ffffff', tl, nn, nn, nn); else tri(c0, p0, p1, uv(0.5, 0.5), uv(0, 0), uv(1, 1), o.color || '#ffffff', tl, nn, nn, nn);
          }
        }
      },
      /** A tile laid on a shell's surface, following its curve: between stations x0..x1 and section indices k0..k1
          (the same k as the shell's tile callback, 0 bottom center to sides top center), on side +1 (right) or -1
          (left). rings and sides must be the ones the shell was built with. For headlights, tail lights, door seams,
          trim strips. o.nx, o.nk: grid of quads (default 3 by 2); o.lift: meters off the surface (default 0.004). */
      shellPatch(rings, sides, x0, x1, k0, k1, tile, side, o = {}) {
        const NX = o.nx || 3, NK = o.nk || 2, lift = o.lift == null ? 0.004 : o.lift, uv = mapper(tile);
        const pt = (x, k) => { const r = ringAt(rings, x), p = section(r, k, sides), cy = (r.y0 + r.y1) / 2, dy = p[1] - cy, dz = p[2], l = Math.hypot(dy * 0.6, dz) || 1; return [p[0], p[1] + (dy * 0.6 / l) * lift, (p[2] + (dz / l) * lift) * side]; };
        for (let i = 0; i < NX; i++) for (let j = 0; j < NK; j++) {
          const xa = x0 + ((x1 - x0) * i) / NX, xb = x0 + ((x1 - x0) * (i + 1)) / NX, ka = k0 + ((k1 - k0) * j) / NK, kb = k0 + ((k1 - k0) * (j + 1)) / NK;
          const q = [pt(xa, ka), pt(xb, ka), pt(xb, kb), pt(xa, kb)], t = [uv(i / NX, j / NK), uv((i + 1) / NX, j / NK), uv((i + 1) / NX, (j + 1) / NK), uv(i / NX, (j + 1) / NK)];
          // wound to face outward on either side
          if (side > 0) { tri(q[0], q[1], q[2], t[0], t[1], t[2], '#ffffff', tile); tri(q[0], q[2], q[3], t[0], t[2], t[3], '#ffffff', tile); }
          else { tri(q[0], q[2], q[1], t[0], t[2], t[1], '#ffffff', tile); tri(q[0], q[3], q[2], t[0], t[3], t[2], '#ffffff', tile); }
        }
      },
      /** A door mirror: a rounded housing in paint with its glass facing back, on a short black stalk. (x, y) is the
          housing's center, zBody the body's half width where the stalk meets it (halfWidth() finds it), side +1 or -1.
          About 30 triangles. o.w: how far it reaches out (default 0.2), o.h height (0.13), o.d depth (0.12). */
      mirror(x, y, zBody, side, o = {}) {
        const w = o.w || 0.2, h = o.h || 0.13, d = o.d || 0.12, z0 = zBody + 0.05, z1 = zBody + 0.05 + w;
        const pts = [[-d / 2, -h / 2], [d * 0.25, -h * 0.54], [d / 2, -h * 0.2], [d * 0.52, h * 0.18], [d * 0.3, h / 2], [-d / 2, h * 0.52]].map(([px, py]) => [x + px, y + py]);
        const segs = [['paint'], ['paint'], ['paint'], ['paint'], ['paint'], ['glass']];
        if (side > 0) B.prism(pts, z0, z1, '#ffffff', 'paint', segs, ['paint', 'trim']); else B.prism(pts, -z1, -z0, '#ffffff', 'paint', segs, ['trim', 'paint']);
        B.box(x - d * 0.1, y - h * 0.25, side * (zBody + 0.03), d * 0.5, h * 0.35, 0.08, '#ffffff', 'trim');
      },
      /** A roof rail that follows the roof: a bar from station x0 to x1 along section index k of the shell (the roof's
          shoulder is about sides - 1.5), standing o.h (default 0.045 m) off the surface on a foot at each end, on
          side +1 or -1. rings and sides are the glasshouse shell's. About 40 triangles. o.r: bar radius (0.016),
          o.n: segments (4), o.tile ('trim'). It cannot float: every point is measured from the roof under it. */
      roofRail(rings, sides, x0, x1, k, side, o = {}) {
        const n = o.n || 4, h = o.h == null ? 0.045 : o.h, r = o.r || 0.016, tile = o.tile || 'trim';
        const on = (x, lift) => { const p = surface(rings, sides, x, k); return [p[0], p[1] + lift, p[2] * side]; };
        const pts = [on(x0, -0.01)]; for (let i = 0; i <= n; i++) pts.push(on(x0 + ((x1 - x0) * i) / n, h)); pts.push(on(x1, -0.01));
        B.tube(pts, r, '#ffffff', tile, 4);
      },
      /** A roof lip (spoiler): the roof carried on past station x by len meters toward the rear, dropping o.drop
          (default 0.02), o.t thick (0.03), across the top of the section from index k on one side to k on the other.
          rings and sides are the glasshouse shell's; x should be a station where the roof is still full height.
          It starts on the roof's own surface, so it cannot stand clear of it. About 2 * (sides - k) * 6 triangles. */
      roofLip(rings, sides, x, len, k, o = {}) {
        const drop = o.drop == null ? 0.02 : o.drop, t = o.t || 0.03, tile = o.tile || 'paint', color = o.color || '#ffffff', K = Math.max(1, Math.ceil(sides - k));
        const row = []; for (const side of [1, -1]) for (let j = 0; j <= K; j++) { const kk = side > 0 ? k + ((sides - k) * j) / K : sides - ((sides - k) * j) / K, p = surface(rings, sides, x, kk); if (side < 0 && j === 0) continue; row.push([p[0], p[1], p[2] * side]); }
        for (let i = 0; i + 1 < row.length; i++) {   // row runs from the right edge over the top to the left edge
          const a = row[i], c = row[i + 1], a1 = [a[0] - len, a[1] - drop, a[2]], c1 = [c[0] - len, c[1] - drop, c[2]], dn = (p) => [p[0], p[1] - t, p[2]];
          B.quad(a, c, c1, a1, tile, color);                          // top
          B.quad(dn(a), dn(a1), dn(c1), dn(c), 'trim', '#ffffff');    // underside
          B.quad(dn(c1), dn(a1), a1, c1, tile, color);                // the trailing edge
        }
        const e0 = row[0], e1 = row[row.length - 1];
        for (const [p, flip] of [[e0, false], [e1, true]]) { const q = [p[0] - len, p[1] - drop, p[2]], d = (v) => [v[0], v[1] - t, v[2]]; if (flip) B.quad(p, d(p), d(q), q, tile, color); else B.quad(p, q, d(q), d(p), tile, color); }
      },
      get triangles() { return tris; },
      geometry() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
        g.setAttribute('paintMask', new THREE.Float32BufferAttribute(MK, 1));
        g.computeBoundingSphere(); return g;
      },
    };
    return B;
  }

  /* ---------------------------------------------------------------- one shared set per page */
  /** The atlas, the material and a geometry cache, made once with this page's THREE. */
  function kitFor(THREE) {
    if (kitFor.k && kitFor.k.THREE === THREE) return kitFor.k;
    const A = atlas(THREE), mat = material(THREE, A), cache = new Map();
    const geometry = (id, lod) => {
      const key = id + '|' + (lod || 0); if (cache.has(key)) return cache.get(key);
      const d = AUS.carDesigns[id]; if (!d) return null;
      const b = Builder(THREE, A);
      if (lod && d.low) b.carWheel = (x, z, r, w, rim) => b.wheelDisc(x, z, r, rim);   // far away, a wheel is its outer face only
      try { (lod ? d.low || d.build : d.build).call(d, b, { lod: lod || 0 }); } catch (e) { console.error('car ' + id + ' failed', e); return null; }
      const g = b.geometry(); g.userData = { id, lod: lod || 0, triangles: b.triangles }; cache.set(key, g); return g;
    };
    kitFor.k = { THREE, atlas: A, material: mat, geometry, Builder: () => Builder(THREE, A) };
    return kitFor.k;
  }

  /* The paint colors of the cars on American roads, by share (a mix of recent manufacturer and paint-supplier
     surveys: white about a quarter, then black, gray, silver, then blue and red, a little of the rest). A design
     can give its own mix. */
  const FLEET_PAINT = [['#e9e9e6', 0.25], ['#1c1d20', 0.20], ['#6b6e72', 0.17], ['#b4b7ba', 0.11], ['#2a4a7a', 0.09], ['#8f1f22', 0.09], ['#40463f', 0.02], ['#7a5a3a', 0.02], ['#c8b48a', 0.02], ['#e2b21e', 0.01], ['#2e6b5a', 0.02]];

  AUS.carKit = { kitFor, rand, FLEET_PAINT, PAINT_TILES: PAINT, ringAt, section, halfWidth, surface };
})();
