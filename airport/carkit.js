/* The car kit: what every car on the field is built with. Designs live one per file in cars/ and register on
   AUS.carDesigns. Each is a short list of measurements that draw(), below, turns into a car.

   A design draws one car twice:
     build(b)  the car up close: body, glass, lights, grille, mirrors, wheels. About 2,000 triangles.
     low(b)    the same car from far away, the same outline and glass line. Under 100 triangles.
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
      tile('glass', 384, 0, 128, 128, 0.08, 0.45, (w, h) => vgrad(w, h, [[0, '#6f8291'], [0.22, '#46545f'], [0.6, '#222b33'], [1, '#12171c']]));
      tile('glassF', 512, 0, 128, 128, 0.08, 0.45, (w, h) => vgrad(w, h, [[0, '#7a8d9b'], [0.3, '#4a5964'], [0.75, '#252f37'], [1, '#11161a']]));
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
        disc(0.74, '#d2d7db'); disc(0.69, '#24262a');
        g.fillStyle = '#c3c9ce'; for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; g.save(); g.translate(c, c); g.rotate(a); g.beginPath(); g.moveTo(-0.07 * c, 0); g.lineTo(0.07 * c, 0); g.lineTo(0.14 * c, 0.7 * c); g.lineTo(-0.14 * c, 0.7 * c); g.fill(); g.restore(); }
        disc(0.16, '#d3d8dc'); disc(0.07, '#6b7075');
      });
      rim('rimB', 256, 128, (c, disc) => {   // a dark multi-spoke alloy
        disc(0.74, '#55595f'); disc(0.69, '#131416');
        g.fillStyle = '#6a6f75'; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; g.save(); g.translate(c, c); g.rotate(a); g.fillRect(-0.04 * c, 0, 0.08 * c, 0.7 * c); g.restore(); }
        disc(0.15, '#55595e');
      });
      rim('rimS', 384, 128, (c, disc) => {   // a plain silver wheel cover: fleet cars, vans
        disc(0.74, '#aeb3b8'); disc(0.68, '#c6cbd0'); g.strokeStyle = '#80868c'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.beginPath(); g.moveTo(c + Math.cos(a) * 0.25 * c, c + Math.sin(a) * 0.25 * c); g.lineTo(c + Math.cos(a) * 0.6 * c, c + Math.sin(a) * 0.6 * c); g.stroke(); } disc(0.14, '#8d9399');
      });
      rim('rimT', 512, 128, (c, disc) => {   // a truck wheel: six lugs, deep dish
        disc(0.74, '#c3c8cd'); disc(0.6, '#6e747a'); disc(0.36, '#b9bec3');
        g.fillStyle = '#3c4044'; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; g.beginPath(); g.arc(c + Math.cos(a) * 0.25 * c, c + Math.sin(a) * 0.25 * c, 0.04 * c, 0, 7); g.fill(); }
        for (let i = 0; i < 6; i++) { const a = (i / 6 + 1 / 12) * 6.283; g.fillStyle = '#2a2d30'; g.beginPath(); g.ellipse(c + Math.cos(a) * 0.46 * c, c + Math.sin(a) * 0.46 * c, 0.07 * c, 0.035 * c, a, 0, 7); g.fill(); }
      });
      // lights. head and tail glow at dusk; amber is the side marker and indicator
      tile('head', 640, 128, 128, 64, 0.08, 0.4, (w, h) => { vgrad(w, h, [[0, '#f4f8fa'], [0.3, '#dfe7ec'], [0.36, '#5b646c'], [0.7, '#3a4148'], [1, '#22272c']]); });
      tile('tail', 640, 192, 128, 64, 0.12, 0.2, (w, h) => { vgrad(w, h, [[0, '#6d0a0f'], [0.3, '#b3121a'], [0.46, '#ee3a34'], [0.56, '#ee3a34'], [0.7, '#a00f16'], [1, '#4d070b']]); });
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
      glow.push(['head', '#3c3a30'], ['tail', '#3c0404'], ['amber', '#7a4004'], ['drl', '#6e7070']);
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

  /* ---------------------------------------------------------------- skins, wheels and mirrors */
  /** The curved shapes draw() is made of, on top of any builder's tri(), tile mapper and box(). The ramp vehicles in
      pieces/vehicles.js use them too, with their own texture sheet. */
  function skins(THREE, tri, mapper, box) {
    const S = {
    /** A grid of points P[i][j] with normals N[i][j], drawn as one smooth skin. tileOf(i, j) names each cell's tile, or
        null to leave it open; uvOf(i, j) places the corners in the tile, 0 to 1. flat shades each face by itself. Faces turn to match their normals. */
    sheet(P, N, tileOf, uvOf, flat) {
      const p = new THREE.Vector3(), q = new THREE.Vector3();
      const face = (a, b, c, tile, uv) => {
        const A3 = P[a[0]][a[1]], B3 = P[b[0]][b[1]], C3 = P[c[0]][c[1]], n = N[a[0]][a[1]], m = N[b[0]][b[1]], l = N[c[0]][c[1]];
        p.set(B3[0] - A3[0], B3[1] - A3[1], B3[2] - A3[2]); q.set(C3[0] - A3[0], C3[1] - A3[1], C3[2] - A3[2]); p.cross(q);
        if (p.length() < 1e-5) return;   // closed up, as where the body meets an arch
        const t = (k) => (uvOf ? uv(...uvOf(k[0], k[1])) : uv(0.5, 0.5));
        if (p.x * (n[0] + m[0] + l[0]) + p.y * (n[1] + m[1] + l[1]) + p.z * (n[2] + m[2] + l[2]) < 0) tri(A3, C3, B3, t(a), t(c), t(b), '#ffffff', tile, flat ? null : n, l, m);
        else tri(A3, B3, C3, t(a), t(b), t(c), '#ffffff', tile, flat ? null : n, m, l);
      };
      for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j + 1 < P[i].length; j++) {
        const tile = tileOf(i, j); if (!tile) continue;
        const uv = mapper(tile); face([i, j], [i + 1, j], [i + 1, j + 1], tile, uv); face([i, j], [i + 1, j + 1], [i, j + 1], tile, uv);
      }
    },
    /** four corners in order, all facing n */
    flat(q, n, tile) { S.sheet([[q[0], q[3]], [q[1], q[2]]], [[n, n], [n, n]], () => tile, (i, j) => [i, j]); },
    /** A road wheel at axle x, its face at side z: a tire with a rounded shoulder and the rim's picture on a dished face. */
    roadWheel(x, z, r, w, rim, sides = 18) {
      const s = Math.sign(z), uvT = mapper('tread'), uvR = mapper(rim), prof = [[r * 0.97, w, 0.3], [r, w, 0.05], [r, w * 0.14, 0.12], [r * 0.93, 0, 0.75]];
      const at = (a, [q, d, k]) => [[x + Math.cos(a) * q, r + Math.sin(a) * q, z - s * d], [Math.cos(a) * (1 - k), Math.sin(a) * (1 - k), s * k]];
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * 6.2832, e = ((i + 1) / sides) * 6.2832;
        for (let j = 1; j < 3; j++) {
          const [p0, n0] = at(a, prof[j]), [p1, n1] = at(e, prof[j]), [p2, n2] = at(e, prof[j + 1]), [p3, n3] = at(a, prof[j + 1]), t = uvT(0.5, 0.1);
          if (s < 0) { tri(p0, p2, p1, t, t, t, '#ffffff', 'tread', n0, n2, n1); tri(p0, p3, p2, t, t, t, '#ffffff', 'tread', n0, n3, n2); } else { tri(p0, p1, p2, t, t, t, '#ffffff', 'tread', n0, n1, n2); tri(p0, p2, p3, t, t, t, '#ffffff', 'tread', n0, n2, n3); }
        }
        const [p, n] = at(a, prof[3]), [q, m] = at(e, prof[3]), f = [0, 0, s], c = [x, r, z - s * 0.012], u = (g) => uvR(0.5 + 0.48 * Math.cos(g), 0.5 + 0.48 * Math.sin(g));
        if (s > 0) tri(c, p, q, uvR(0.5, 0.5), u(a), u(e), '#ffffff', rim, f, f, f); else tri(c, q, p, uvR(0.5, 0.5), u(e), u(a), '#ffffff', rim, f, f, f);
      }
    },
    /** Both door mirrors: a slim rounded housing on a short arm, its glass facing back. */
    sideMirror(x, y, zBody, k = 1) {
      const ring = (z, m) => [[-0.045, -0.045], [0.03, -0.05], [0.07, -0.01], [0.045, 0.04], [-0.045, 0.048]].map(([a, c]) => [x + a * k * m, y + c * k * m, z]);
      const zs = [[0.03, 0.7], [0.06, 1], [0.03 + 0.105 * k, 0.94], [0.03 + 0.13 * k, 0.6]];
      for (const s of [1, -1]) {
        const R3 = zs.map(([d, m]) => ring(s * (zBody + d), m)); for (const q of R3) q.push(q[0]);
        const N3 = R3.map((q, i) => q.map((p) => { const a = p[0] - x, c = p[1] - y, e = s * [-0.03, 0, 0.03, 0.12][i], l = Math.hypot(a, c, e) || 1; return [a / l, c / l, e / l]; }));
        S.sheet(R3, N3, (i, j) => (j === 4 ? 'glass' : 'paint'));
        for (const [i, f] of [[0, -s], [3, s]]) for (let j = 1; j < 4; j++) { const q = R3[i], u = mapper('paint')(0.5, 0.5), n = [0, 0, f]; if (f > 0) tri(q[0], q[j], q[j + 1], u, u, u, '#ffffff', 'paint', n, n, n); else tri(q[0], q[j + 1], q[j], u, u, u, '#ffffff', 'paint', n, n, n); }
        box(x, y - 0.045 * k, s * (zBody + 0.03), 0.06, 0.03, 0.09, '#ffffff', 'trim');
      }
    },
    };
    return S;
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
      /** A wheel for the far-away version: only its outer face, a six-sided disc of four triangles in place of a drum of
          about twenty-four. Seen from the side it is the same wheel; from above the body hides it either way. The wheels
          were two thirds of every far-away car, and there are fourteen thousand of those on screen. */
      wheelDisc(x, z, r, rim = 'rim5') {
        const uv = mapper(rim), s = Math.sign(z) || 1, v = [];
        for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832; v.push([[x + Math.cos(a) * r, r + Math.sin(a) * r, z], uv(0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a))]); }
        for (let i = 1; i < 5; i++) { const a = v[0], c = v[i], d = v[i + 1]; if (s > 0) tri(a[0], c[0], d[0], a[1], c[1], d[1], '#ffffff', rim); else tri(a[0], d[0], c[0], a[1], d[1], c[1], '#ffffff', rim); }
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
      get triangles() { return tris; },
      geometry() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
        g.setAttribute('paintMask', new THREE.Float32BufferAttribute(MK, 1));
        g.computeBoundingSphere(); return g;
      },
    };
    return Object.assign(B, skins(THREE, tri, mapper, B.box));
  }

  /* ---------------------------------------------------------------- a whole car from a short list of measurements */
  /* draw(b, c, low) draws the car c describes, up close or (low) far away. The body and the cabin are each one smooth
     skin that runs all the way round the car, corners included, so the panels, windows, lamps and seams share one
     surface and their edges stay straight. Places on a skin are (T, v): T runs from the middle of the tail (-2) round
     the rear corner (-1), along the side, round the front corner (1) to the middle of the nose (2); v runs from the
     bottom edge (0) to the top edge (1). Meters, +x forward.
       L W H     length, width, height          XF XR R   axles, tire radius        sill    bottom edge
       edge      [[x, y]] the shoulder line: deck, belt and hood edges               crown   how far the hood rises to the middle
       side nose tail   [[v, inset]] how the side, the nose and the tail curve inward
       cf cr ef er      corner lengths and squareness, front and rear
       cab       { b, t: [rear x, front x] at the base and the roof; w: [base, roof] half widths; roof [[x, drop]];
                   posts [[T, T]]; cp, ap: where the side glass ends; solid: no side glass behind this T; glass [v, v]; kr kf corner lengths }
       opt       clad, bed, grille, head, tail, seams, handles, rails, sign, rim, glassRoof */
  const curve = (tab, x) => {   // through every point, with no overshoot
    const n = tab.length; if (x <= tab[0][0]) return tab[0][1]; if (x >= tab[n - 1][0]) return tab[n - 1][1];
    let i = 1; while (x > tab[i][0]) i++;
    const slope = (k) => (tab[k][1] - tab[k - 1][1]) / (tab[k][0] - tab[k - 1][0]);
    const tan = (k) => { if (k === 0) return slope(1); if (k === n - 1) return slope(n - 1); const a = slope(k), b = slope(k + 1); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
    const [x0, y0] = tab[i - 1], [x1, y1] = tab[i], h = x1 - x0, t = (x - x0) / h, m0 = tan(i - 1) * h, m1 = tan(i) * h;
    return y0 + t * (m0 + t * (3 * (y1 - y0) - 2 * m0 - m1 + t * (m0 + m1 - 2 * (y1 - y0))));
  };
  const mix = (a, b, t) => a + (b - a) * t, HALF_PI = Math.PI / 2;
  const SIDE = [[0, 0.075], [0.14, 0.03], [0.5, 0], [0.74, 0.006], [0.92, 0.035], [1, 0.085]];
  function draw(b, c, low) {
    const o = c.opt || {}, hw = c.W / 2, end = c.L / 2, cf = c.cf || 0.72, cr = c.cr || 0.5, ef = c.ef || 2.7, er = c.er || 3.2;
    const side = c.side || SIDE, nose = c.nose || [[0, 0.1], [0.25, 0.01], [0.5, 0], [0.8, 0.06], [1, 0.2]], tail = c.tail || [[0, 0.12], [0.3, 0.01], [0.55, 0], [0.85, 0.04], [1, 0.1]];
    const edge = (x) => curve(c.edge, x), crown = c.crown == null ? 0.05 : c.crown;
    const corner = (T, E) => { const a = Math.min(1, Math.abs(T) - 1) * HALF_PI; return [Math.pow(Math.sin(a), 2 / E), Math.pow(Math.max(0, Math.cos(a)), 2 / E)]; };
    const plan = (T, v) => {
      const half = hw - curve(side, v), xr = -end + cr, xf = end - cf;
      if (Math.abs(T) <= 1) return [mix(xr, xf, (T + 1) / 2), half];
      const front = T > 0, [s, z] = corner(T, front ? ef : er), tip = end - curve(front ? nose : tail, v);
      return [front ? xf + (tip - xf) * s : xr - (tip + xr) * s, half * z];
    };
    const body = (T, v) => { const [x, z] = plan(T, v), y = edge(plan(T, 1)[0]), lift = Math.abs(T) > 1 ? (Math.abs(T) - 1) * (T > 0 ? 0.03 : 0.07) : 0; return [x, mix(c.sill + lift, y, v), z]; };
    const TofX = (x) => { const xr = -end + cr, xf = end - cf; return ((x - xr) / (xf - xr)) * 2 - 1; };
    const lid = (T, f) => { const p = body(T, 1), room = Math.min(1, Math.max(0, (end - 0.1 - Math.abs(p[0])) / 0.55)); return [p[0], p[1] + crown * Math.sqrt(room) * (1 - Math.pow(f, 2.4)), p[2] * f]; };
    // the cabin
    const k = c.cab, kr = k.kr || 0.3, kf = k.kf || 0.42;
    const cab = (T, v) => {
      const at = (w) => {
        const xr = mix(k.b[0], k.t[0], w) - (k.bow || 0.02) * 4 * w * (1 - w), xf = mix(k.b[1], k.t[1], w) + 0.03 * 4 * w * (1 - w), half = mix(k.w[0], k.w[1], w) + 0.014 * 4 * w * (1 - w);
        if (Math.abs(T) <= 1) return [mix(xr + kr, xf - kf, (T + 1) / 2), half];
        const [s, z] = corner(T, T > 0 ? 2.5 : 3); return [T > 0 ? xf - kf + kf * s : xr + kr - kr * s, half * z];
      };
      const [x, z] = at(v); return [x, mix(edge(at(0)[0]) - 0.012, c.H - 0.05 - curve(k.roof, at(1)[0]), v), z];
    };
    const roof = (T, f) => { const p = cab(T, 1); return [p[0], p[1] + 0.05 * Math.sqrt(Math.min(1, (2 - Math.abs(T)) / 0.7)) * (1 - Math.pow(f, 2.2)), p[2] * f]; };
    // the outward normal of a skin, measured on the skin itself
    const normal = (fn, T, v, up) => {
      if (up) T = Math.max(-1.9, Math.min(1.9, T));   // the skins close to a point at the very ends
      const d = 0.004, a = fn(Math.min(2, T + d), v), e = fn(Math.max(-2, T - d), v), g = fn(T, Math.min(1, v + d)), h = fn(T, Math.max(0, v - d));
      const p = [a[0] - e[0], a[1] - e[1], a[2] - e[2]], q = [g[0] - h[0], g[1] - h[1], g[2] - h[2]];
      let n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; const l = Math.hypot(...n);
      if (l < 1e-9) return up ? [0, 1, 0] : [Math.sign(T), 0, 0];
      n = n.map((q) => q / l);
      const out = up ? n[1] : Math.abs(T) > 1 ? n[0] * Math.sign(T) + n[2] : n[2];
      return out < 0 ? n.map((q) => -q) : n;
    };
    const soft = (m, n) => { const s = [m[0] + n[0], m[1] + n[1], m[2] + n[2]], l = Math.hypot(...s) || 1; return s.map((q) => q / l); };
    const both = (P, N, tile, uv) => { b.sheet(P, N, tile, uv, low); b.sheet(P.map((r) => r.map(([x, y, z]) => [x, y, -z])), N.map((r) => r.map(([x, y, z]) => [x, y, -z])), tile, uv, low); };
    const skin = (fn, Ts, vs, tile, uv) => both(Ts.map((T) => vs.map((v) => fn(T, v))), Ts.map((T) => vs.map((v) => normal(fn, T, v))), tile, uv);

    /* the body's sides, nose and tail; the wheel arches are cut out of the bottom edge */
    const Ra = c.R + (o.gap || 0.055), NA = 8, arches = [];
    const cols = [];   // [T, lowest v]
    const mids = low ? [] : o.mids || [mix(c.XR, c.XF, 0.36), mix(c.XR, c.XF, 0.64)];
    if (low) for (const T of [-2, -1.4, TofX(Math.max(k.b[0], -end + cr)), TofX(Math.min(k.b[1], end - cf - 0.05)), 1.4, 2]) cols.push([T, 0]);
    else {
      for (const T of [-2, -1.8, -1.62, -1.45, -1.28, -1.12]) cols.push([T, 0]);
      for (const T of [1.12, 1.28, 1.45, 1.62, 1.8, 2]) cols.push([T, 0]);
      for (const x of mids) cols.push([TofX(x), 0]);
    }
    // where a skin column stands above x (the corner columns bend with height, so look it up)
    const Tat = (x, v) => { let lo = -2, hi = 2; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (plan(m, v)[0] < x) lo = m; else hi = m; } return (lo + hi) / 2; };
    if (!low) for (const xw of [c.XR, c.XF]) {
      const ring = [];   // a half circle over the wheel, then straight down to the sill
      for (let i = 0; i <= NA; i++) {
        const a = Math.PI * (1 - i / NA), x = xw + Math.cos(a) * Ra, y = c.R + Math.sin(a) * Ra;
        let v = 0, T = Tat(x, 0); for (let n = 0; n < 6; n++) { const lo = body(T, 0)[1], hi = body(T, 1)[1]; v = Math.max(0, (y - lo) / (hi - lo)); T = Tat(x, v); }
        if (i === 0) ring.push([T, 0]);
        ring.push([T, v]);
        if (i === NA) ring.push([T, 0]);
      }
      arches.push(ring);
      for (let i = cols.length - 1; i >= 0; i--) if (cols[i][0] > ring[0][0] - 0.03 && cols[i][0] < ring.at(-1)[0] + 0.03) cols.splice(i, 1);
      cols.push(...ring);
    }
    cols.sort((p, q) => p[0] - q[0]);
    const rows = low ? [0, 1] : [0, 0.14, 0.42, 0.7, 0.9, 1], clad = o.clad || 0;
    {
      const P = [], N = [];
      for (const [T, v0] of cols) { P.push(rows.map((v) => body(T, Math.max(v, v0)))); N.push(rows.map((v) => { const n = normal(body, T, Math.max(v, v0)); return v === 1 ? soft(n, normal(lid, T, 0.96, true)) : n; })); }
      both(P, N, (i, j) => (j === 0 && !low && (clad || o.skirt) ? 'trim' : 'paint'));
    }
    /* hood, shoulders and deck */
    const bed = o.bed, inBed = (x0, x1) => bed && (x0 + x1) / 2 < bed[1];
    {
      const Ts = cols.map((q) => q[0]);
      if (bed) Ts.push(Tat(bed[1], 1)); Ts.sort((p, q) => p - q);
      const fs = low ? [1, 0] : [1, 0.94, 0.5, 0], P = Ts.map((T) => fs.map((f) => lid(T, f))), N = Ts.map((T) => fs.map((f) => (f === 1 ? soft(normal(body, T, 1), normal(lid, T, 0.96, true)) : normal(lid, T, Math.max(f, 0.02), true))));
      both(P, N, (i, j) => (inBed(P[i][0][0], P[i + 1][0][0]) || (!low && j > 0 && P[i][0][0] > k.b[0] + 0.32 && P[i + 1][0][0] < k.b[1] - 0.45) ? null : 'paint'));
    }
    if (bed) {   // an open bed: rails all round, liner inside
      const [x0, x1, floor] = bed, zo = hw - curve(side, 1), zi = zo - 0.075, y = edge((x0 + x1) / 2), xa = -end + curve(tail, 1), up = [0, 1, 0], q4 = [up, up, up, up];
      for (const s of [1, -1]) { const e = [[xa, y, s * zi], [xa, y, s * zo], [x1, y, s * zo], [x1, y, s * zi]]; b.flat(e, up, 'paint'); b.flat([[x0, y, s * zi], [x1, y, s * zi], [x1, floor, s * zi], [x0, floor, s * zi]], [0, 0, -s], 'bed'); }
      b.flat([[xa, y, zi], [x0, y, zi], [x0, y, -zi], [xa, y, -zi]], up, 'paint');
      b.flat([[x0, floor, zi], [x1, floor, zi], [x1, floor, -zi], [x0, floor, -zi]], up, 'bed');
      b.flat([[x0, y, zi], [x0, floor, zi], [x0, floor, -zi], [x0, y, -zi]], [1, 0, 0], 'bed');
      b.flat([[x1, y + 0.02, zi], [x1, floor, zi], [x1, floor, -zi], [x1, y + 0.02, -zi]], [-1, 0, 0], 'bed');
    }

    /* the cabin: glass all the way round between slim pillars, then the roof */
    const g = k.glass || [0.05, 0.9], posts = low ? [] : k.posts || [], cp = k.cp == null ? -0.86 : k.cp, ap = k.ap == null ? 1.12 : k.ap, solid = k.solid ? [k.solid] : [], rg = k.rg || -1.42, fg = k.fg || 1.4;
    const cuts = low ? [-2, rg, fg, 2] : [-2, -1.75, rg, -1.2, cp, ...solid, ...posts.flat(), 0.98, ap, fg, 1.62, 1.8, 2];
    const Tc = [...new Set(cuts)].sort((p, q) => p - q), inPost = (T) => posts.some(([p, q]) => T > p && T < q);
    const vc = low ? [0, 1] : [0, g[0], (g[0] + g[1]) / 2, g[1], 1];
    const tileAt = (i, j) => {
      if (low) return i === 1 ? 'glass' : i ? 'glassF' : k.blind ? 'paint' : 'glass';
      const T = (Tc[i] + Tc[i + 1]) / 2, sill = !low && j === 0, head = !low && j === vc.length - 2;
      if (T > fg) return head && g[1] < 0.8 ? 'paint' : head ? 'trim' : 'glassF';
      if (T < rg) return head ? 'paint' : k.blind ? 'paint' : 'glass';
      if (T > ap || T < Math.max(cp, k.solid || -2)) return 'paint';
      return sill || head ? (head ? 'paint' : 'trim') : inPost(T) ? (k.paintPosts ? 'paint' : low ? 'glass' : 'under') : 'glass';
    };
    {
      const P = Tc.map((T) => vc.map((v) => cab(T, v))), N = Tc.map((T) => vc.map((v) => (v === 1 ? soft(normal(cab, T, 1), normal(roof, T, 0.95, true)) : normal(cab, T, v))));
      const span = g[1] - g[0], uv = (i, j) => [(Tc[i] + 2) / 4, low ? j : Math.max(0, Math.min(1, (vc[j] - g[0]) / span))];
      both(P, N, tileAt, uv);
      const fs = low ? [1, 0] : [1, 0.88, 0], Q = Tc.map((T) => fs.map((f) => roof(T, f))), M = Tc.map((T) => fs.map((f) => (f === 1 ? soft(normal(cab, T, 1), normal(roof, T, 0.95, true)) : normal(roof, T, Math.max(f, 0.02), true))));
      both(Q, M, (i, j) => (o.glassRoof && (low || j > 0) ? 'glassRoof' : 'paint'));
    }

    /* things laid on the skins. Their grids share the skin's own columns and rows, so they follow every bend. */
    const nodes = (a, z, list) => [a, ...list.filter((q) => q > a + 0.012 && q < z - 0.012), z];
    if (low) {   // far away the lamps sit on the simplified corner itself
      const on = (T, v) => { let i = 1; while (i < cols.length - 1 && cols[i][0] < T) i++; const [a] = cols[i - 1], [e] = cols[i], t = (T - a) / (e - a), at = (u) => { const g = body(u, 0), h = body(u, 1); return g.map((q, n) => mix(q, h[n], v)); }, p = at(a), q = at(e), s = Math.sign(T); return [mix(p[0], q[0], t) + s * 0.015, mix(p[1], q[1], t), mix(p[2], q[2], t) + 0.01]; };
      for (const [tile, T0, T1, v0, v1] of o.lamps || []) if (/head|tail/.test(tile)) {
        const [a, e] = tile === 'head' ? [Math.max(T0, 1.4), Math.max(T1, 1.68)] : [Math.min(T0, -1.68), Math.min(T1, -1.4)], n = [Math.sign(a), 0, 0.2];
        both([[on(a, v0), on(a, v1)], [on(e, v0), on(e, v1)]], [[n, n], [n, n]], () => tile, (i, j) => [i, j]);
      }
      for (const x of [c.XF, c.XR]) for (const z of [1, -1]) b.wheelDisc(x, z * (hw + 0.012), c.R, o.rim || 'rim5');
      return;
    }
    const patch = (tile, T0, T1, v0, v1, lift = 0.007, fn = body, bend = 0) => {
      const Ts = nodes(T0, T1, fn === body ? cols.map((q) => q[0]) : Tc), vs = nodes(v0, v1, fn === body ? rows : vc);
      const at = (T, v) => { const w = v + bend * (T - T0) / (T1 - T0), p = fn(T, w), n = normal(fn, T, w); return [p.map((q, i) => q + n[i] * lift), n]; };
      const G = Ts.map((T) => vs.map((v) => at(T, v)));
      both(G.map((r) => r.map((q) => q[0])), G.map((r) => r.map((q) => q[1])), () => tile, (i, j) => [(Ts[i] - T0) / (T1 - T0), (vs[j] - v0) / (v1 - v0)]);
    };
    for (const [tile, T0, T1, v0, v1, bend] of o.lamps || []) patch(tile, T0, T1, v0, v1, /head|tail/.test(tile) ? 0.011 : 0.007, body, bend || 0);
    const Rw = c.R, zw = hw - 0.02;

    for (const x of o.seams || []) {
      const T = TofX(x), w = 0.006 / (c.L / 2); let v = 0.15;
      for (const xw of [c.XR, c.XF]) { const d = Ra + clad + 0.01, dx = Math.abs(x - xw); if (dx < d) v = Math.max(v, (c.R + Math.sqrt(d * d - dx * dx) - c.sill) / (edge(x) - c.sill)); }
      patch('under', T - w, T + w, v, 0.99, 0.003);
    }
    for (const [x, v] of o.handles || []) { const T = TofX(x); patch('trim', T, T + 0.13 / (c.L / 2), v, v + 0.03, 0.012); }
    // arches: a dark liner inside, and a trim ring where the car has cladding
    for (let w = 0; w < 2; w++) {
      const ring = arches[w], xw = w ? c.XF : c.XR, P = ring.map(([T, v]) => { const p = body(T, v); return [p, [p[0], p[1], p[2] - 0.05], [p[0], p[1], 0.42]]; });
      both(P, P.map((r) => r.map(([x, y]) => { const l = Math.hypot(xw - x, c.R - y) || 1; return [(xw - x) / l, (c.R - y) / l, 0]; })), (i, j) => (j ? 'under' : clad ? 'trim' : 'paint'));
      for (const s of [1, -1]) b.flat([[xw - Ra, c.sill, s * 0.42], [xw + Ra, c.sill, s * 0.42], [xw + Ra, c.R + Ra, s * 0.42], [xw - Ra, c.R + Ra, s * 0.42]], [0, 0, s], 'under');
      if (clad) {
        const G = ring.map(([T, v]) => { const p = body(T, v), l = Math.hypot(p[0] - xw, p[1] - c.R) || 1, x = p[0] + ((p[0] - xw) / l) * clad, y = p[1] + ((p[1] - c.R) / l) * clad; let u = Tat(x, v), lo = body(u, 0)[1], hi = body(u, 1)[1], m = Math.max(0, (y - lo) / (hi - lo)); u = Tat(x, m); const lift = (t, q) => { const a = body(t, q), n = normal(body, t, q); return [a.map((e, i) => e + n[i] * 0.012), n]; }; return [lift(T, v), lift(u, m)]; });
        both(G.map((r) => r.map((q) => q[0])), G.map((r) => r.map((q) => q[1])), () => 'trim');
      }
      for (const s of [1, -1]) b.roadWheel(xw, s * zw, Rw, c.TW, o.rim || 'rim5');
    }
    // mirrors: a slim housing in the car's color, set off the door on a short arm
    const mx = o.mirror ? o.mirror[0] : k.b[1] - 0.62, my = edge(mx) + (o.mirror ? o.mirror[1] : 0.085);
    b.sideMirror(mx, my, k.w[0] + 0.01, o.mirrorSize || 1);
    if (o.rails) for (const s of [1, -1]) { const [x0, x1] = o.rails, zr = k.w[1] - 0.07, at = (x) => [x, c.H - 0.05 - curve(k.roof, x) + 0.055, s * zr]; const n = [0, 1, 2, 3].map((i) => at(mix(x0, x1, i / 3))); n[0][1] -= 0.03; n[3][1] -= 0.03; b.tube([n[0], at(mix(x0, x1, 0.06)), n[1], n[2], at(mix(x0, x1, 0.94)), n[3]], 0.016, '#ffffff', 'trim', 4); }
    if (o.sign) for (const s of [1, -1]) {   // lettering above the windows, readable from both sides
      const p = (T, v) => { const [x, y, z] = cab(T, v); return [x, y, s * (z + 0.012)]; }, [T0, T1] = s > 0 ? [-0.36, 0.36] : [0.36, -0.36];
      b.flat([p(T0, 0.73), p(T1, 0.73), p(T1, 0.9), p(T0, 0.9)], [0, 0, s], o.sign);
    }
    if (o.plate !== false) { const v = o.plate || 0.5, p = body(-2, v); b.decal('plate', p[0] - 0.016, p[1], 0, 0.31, 0.155, 'b'); }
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

  AUS.carKit = { kitFor, rand, FLEET_PAINT, PAINT_TILES: PAINT, draw, skins };
})();
