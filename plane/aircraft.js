/* Aircraft builder: turns a description of an aircraft (a "spec") into a 3D model, in code, with no model files.

   Aircraft.build(THREE, spec, liveryName, { detail, merge }) -> { group, setGear(down), spin(dt), dims, livery }
   Aircraft.stretch(spec, at, by)          -> a copy of the spec with the body lengthened or shortened at a station
   Aircraft.clone(spec)                    -> a deep copy to modify
   Aircraft.liveries.house(...), .delta()  -> liveries that work on any type
   window.FLEET[id] = spec                 -> the registry the viewer and the airport scene read

   UNITS AND AXES. Meters. +x forward, +y up, +z the right wing. Positions along the aircraft are STATIONS: meters
   back from the nose tip, as on a side-view drawing, so a measurement taken off a side-on photograph goes straight
   in. Heights are meters above the body's centerline at the constant section (so the crown of a 737 is about +2.0).

   THE SPEC
     name, length (body length, nose tip to the end of the tail cone), origin (the station placed at model x = 0,
     near the wing), ground (y of the ground when it stands on its wheels).
     body: { top, bottom, half }   each a list of [station, value]: the top line and bottom line of the side view,
                                   and the half width from the top view. Sections are ellipses through the three.
     wing: { stations, paint }     stations run root to tip: { z (distance out from the centerline), s (station of
                                   the leading edge), c (chord), t (thickness ratio), y (height of the leading
                                   edge), roll (degrees: 0 flat, 90 vertical, used to turn a winglet up),
                                   camber (0 to 1) }. Both wings are made from the one list.
     stabilizer: [stations]        the tailplane, same form. For a T-tail give it the fin tip's height.
     fin: [stations]               the vertical tail, same form with roll 90: here y is height and z is 0.
     dorsal: [stations]            optional fairing ahead of the fin.
     surfaces: [{ stations, material: 'wing'|'white'|'accent'|'winglet', mirror, cap }]   anything else lofted.
     engines: [{ s, y, z, d, len, flat, core, pylon, mirror }]   s is the station of the cowl's reference point
                                   (2.05/3.25 of its length behind the lip), d the largest cowl diameter, len the
                                   cowl length, flat < 1 flattens the underside, core shows the exposed core and
                                   plug. pylon is a box in engine coordinates: { at: [x, y, z], size: [x, y, z],
                                   tilt }. z > 0 is outboard. mirror (default true) makes the left one too.
     gear: [{ s, z, top, r, w, gap, strut, axles, axleGap, fixed }]   z > 0 makes a pair. top is where the leg
                                   enters the airframe, r and w the tire radius and width, gap the half spacing of
                                   the two wheels on an axle.
     windows: [{ from, to, pitch, y0, y1, w }]   rows of cabin windows. Doors and exits interrupt them.
     doors: [[station, width, sill, top]], exits: [station or { s, w, y0, y1 }]
     cockpit: [[[station, height or 'crown'], ...], ...]   flight deck panes for the right side; mirrored.
     joints: [stations]            faint panel lines round the body. fairing: { s, y, scale: [x, y, z] }.
     canoes: [[z, length]]         flap track fairings under the wing. lights, antennas: see the 737 spec.
     wingPaint: { box, boxTo, flaps, aileron, spoilers, wingletFrom }   fractions of span and chord.
     marks: { titleS, titleY, titleCap, regFromTail, regY, bellyY }     where liveries put titles and lines.
     liveries: { id: livery }      and extras(ctx) for anything the builder does not know (a propeller, struts).

   A LIVERY
     { label, base, body(p), titles(p), fin(p) or finColor, dorsal, cowl, winglet, belly, stab }
     body(p) paints under the windows, titles(p) over them. p gives: g (the canvas), L, spec, marks, tail(d) (the
     station d meters ahead of the tail end), below(side, heightAt, from, to, color), region(side, [[s, y]], color),
     text(side, sCenter, yBase, string, capHeight, color, options), onSide(side, s, y, draw) for drawing in meters
     with +x to the viewer's right, and across(side, sCenter, dx) for the station dx meters to the viewer's right.
     Text and logos laid out with across() read correctly on both sides. fin(p) gives fill(color) and
     poly(color, [[s, y]], ref) where ref is the fin the points were measured on. */
(function () {
  /** Smooth curve through points that never overshoots (monotone cubic), so straight runs stay straight. */
  function curve(points) {
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), n = xs.length;
    const h = [], d = [], m = new Array(n);
    for (let i = 0; i < n - 1; i++) { h[i] = xs[i + 1] - xs[i]; d[i] = (ys[i + 1] - ys[i]) / h[i]; }
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) m[i] = 0;
      else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
    }
    return (x) => {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      let i = 0;
      while (x > xs[i + 1]) i++;
      const t = (x - xs[i]) / h[i], t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1];
    };
  }

  function clone(v) {
    if (Array.isArray(v)) return v.map(clone);
    if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = clone(v[k]); return o; }
    return v;   // numbers, strings and functions (liveries, extras) are shared
  }

  /** Lengthen (by > 0) or shorten (by < 0) the body at a station inside its constant section. Everything behind
      the station moves with it; a shortening swallows the |by| meters ahead of the station. */
  function stretch(spec, at, by) {
    const out = clone(spec);
    const m = (s) => (s >= at ? s + by : by < 0 && s > at + by ? at + by : s);
    const line = (pts) => {
      const res = [];
      for (const [s, v] of pts) { const p = [m(s), v]; if (res.length && p[0] <= res[res.length - 1][0] + 1e-6) res[res.length - 1] = p; else res.push(p); }
      return res;
    };
    for (const k of ['top', 'bottom', 'half']) out.body[k] = line(out.body[k]);
    const move = (list) => (list || []).forEach((st) => { st.s = m(st.s); });
    // a wing or tail surface is one rigid piece: it moves by the shift at its root, sweep and all
    const rigid = (list) => { if (!list || !list.length) return 0; const d = m(list[0].s) - list[0].s; list.forEach((st) => { st.s += d; }); return d; };
    const finBefore = out.fin[0].s;
    const wingShift = rigid(out.wing.stations);
    rigid(out.stabilizer); rigid(out.fin); rigid(out.dorsal); move(out.engines); move(out.gear);
    (out.surfaces || []).forEach((sf) => rigid(sf.stations));
    (out.windows || []).forEach((w) => { w.from = m(w.from); w.to = m(w.to); });
    (out.doors || []).forEach((d) => { d[0] = m(d[0]); });
    out.exits = (out.exits || []).map((e) => (typeof e === 'number' ? m(e) : Object.assign(e, { s: m(e.s) })));
    out.joints = (out.joints || []).map(m);
    if (out.fairing) out.fairing.s = m(out.fairing.s);
    (out.lights || []).forEach((l) => { l[1] = l[3] ? l[1] + wingShift : m(l[1]); });   // wingtip lights ride with the wing
    (out.antennas || []).forEach((a) => { a[0] = m(a[0]); });
    out.origin = m(out.origin);
    out.length += by;
    out.finShift = (out.finShift || 0) + out.fin[0].s - finBefore;
    return out;
  }

  /* ---------- shared liveries ---------- */
  const liveries = {
    /** An invented airline: white, with a colored tail that sweeps down the rear body behind a thin line. */
    house(accent = '#1d3a5f', stripe = '#d8a24a', label = 'Invented') {
      return {
        label, base: '#f5f3ee', finColor: accent, dorsal: accent,
        body(p) {
          const { g, W, H, L } = p;
          for (const [y0, y1] of [[H, H * 0.86], [0, H * 0.14]]) {   // the belly picks up a little grey
            const grad = g.createLinearGradient(0, y0, 0, y1);
            grad.addColorStop(0, 'rgba(150,152,156,0.5)'); grad.addColorStop(1, 'rgba(150,152,156,0)');
            g.fillStyle = grad; g.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0));
          }
          const k = p.spec.body.top.reduce((a, q) => Math.max(a, q[1]), 0) / 2.005;   // scale the sweep to the body
          for (const [col, lead] of [[stripe, 0], [this.base, 0.5 * k], [accent, 0.85 * k]]) {
            g.fillStyle = col;
            g.beginPath();
            const edge = (v) => p.sx(L - 10.6 * k + lead + 4.4 * k * (1 - Math.abs(2 * v - 1)));   // rises from keel to crown
            g.moveTo(W, H);
            for (let i = 0; i <= 80; i++) { const v = i / 80; g.lineTo(edge(v), H * (1 - v)); }
            g.lineTo(W, 0); g.closePath(); g.fill();
          }
        },
        titles(p) {
          const k = p.marks.titleCap / 0.5;
          for (const side of [1, -1]) p.text(side, p.L - 12.4 * k, -0.65 * k, p.spec.registration || 'N738AU', 0.24 * k, '#3d444e', { step: 0.2 * k });
        },
      };
    },
    /** United blue scheme for the passenger A320 and 737 MAX 9. */
    united() {
      const blue = '#0047bb', navy = '#00276c', silver = '#b9c2ca';
      return {
        label: 'United Airlines', base: '#fafbfc', cowl: blue, winglet: blue, belly: silver, dorsal: navy,
        body(p) {
          // A blue line marks the transition to the grey belly, rising at the tail.
          const sweep = s => -1.18 + 0.44 * Math.exp(-s / 4) + 2.18 * (s / p.L) ** 6;
          for (const side of [1, -1]) {
            p.below(side, sweep, 0, p.L, blue);
            p.below(side, s => sweep(s) - 0.115, 0, p.L, silver);
            // Leave the window row and front door clear on both fuselages.
            const airbus = p.spec.family === 'A320';
            p.text(side, airbus ? 10.2 : 10.6, airbus ? 0.84 : 0.72, 'UNITED', 0.95, blue,
              { step: 1.42, wide: 1.24, font: 'Helvetica Neue, Arial, sans-serif' });
          }
        },
        titles(p) {
          for (const side of [1, -1]) {
            p.text(side, p.tail(p.marks.regFromTail), p.marks.regY, p.spec.registration, 0.24, navy, { step: 0.21 });
          }
        },
        fin(p) {
          // Plot the globe in side view. The fin painter maps the same grid onto
          // both sides of each swept tail, accounting for the changing chord.
          const ref = [{ s: 0, y: 0, c: 0.82 }, { s: 0.8, y: 1, c: 0.25 }];
          const grad = p.g.createLinearGradient(0, 0, p.W, 0);
          grad.addColorStop(0, navy); grad.addColorStop(1, blue);
          p.fill(grad);
          const line = (fn, width) => {
            const left = [], right = [];
            for (let i = 0; i <= 24; i++) {
              const [x,y] = fn(i / 24);
              const [u,v] = fn(i / 24 + 0.001);
              const k = width / (2 * Math.hypot(u - x, v - y));
              left.push([x - (v - y)*k, y + (u - x)*k]);
              right.push([x + (v - y)*k, y - (u - x)*k]);
            }
            p.poly('#58baf6', left.concat(right.reverse()), ref);
          };
          // A tilted hemisphere cropped at the trailing edge.
          const globe = (x, y) => [1.07 + 0.54*x - 0.27*y, 0.43 + 0.27*x + 0.54*y];
          for (const k of [-1, -0.9, -0.68, -0.37, 0, 0.37]) {
            line(t => globe(k*Math.sin(t*Math.PI), -Math.cos(t*Math.PI)), 0.028);
          }
          for (const y of [-0.75, -0.52, -0.24, 0.06, 0.36, 0.62, 0.82, 0.95]) {
            const r = Math.sqrt(1 - y*y);
            line(t => globe(-r*Math.cos(t*Math.PI), y - 0.17*r*Math.sin(t*Math.PI)), 0.026);
          }
          p.leadingEdge('#d4d9df');
        },
      };
    },
    /** Delta: white body, navy underside, engines and winglets, the widget on the tail and beside the wordmark. */
    delta() {
      const NAVY = '#102548', RED = '#dd1029', DARK_RED = '#96122a';
      const REF = [{ y: 1.6, s: 30.54, c: 5.78 }, { y: 9.1, s: 36.5, c: 1.37 }];   // the 737-800 fin these were traced on
      return {
        label: 'Delta', base: '#f7f6f3', dorsal: NAVY, cowl: NAVY, winglet: NAVY, belly: NAVY,
        body(p) {
          for (const side of [1, -1]) p.below(side, (s) => p.marks.bellyY - 0.5 * Math.max(0, 1 - (s - 1.9) / 1.6), 1.9, p.tail(4), NAVY);
        },
        titles(p) {
          const m = p.marks, k = m.titleCap / 0.5;
          for (const side of [1, -1]) {
            'DELTA'.split('').forEach((ch, i) => p.text(side, p.across(side, m.titleS, (-1.04 + i * 0.86) * k), m.titleY, ch, m.titleCap, NAVY, { wide: 0.6 * k, bold: 5 }));
            p.onSide(side, p.across(side, m.titleS, -2.22 * k), m.titleY - 0.08 * k, (g) => {
              const w = 0.5 * k, h = 0.68 * k;   // half width and height of the widget
              g.fillStyle = DARK_RED; g.beginPath(); g.moveTo(-w, 0); g.lineTo(w, 0); g.lineTo(0, h * 0.34); g.closePath(); g.fill();
              g.fillStyle = RED; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.86, h * 0.1); g.lineTo(0, h * 0.44); g.lineTo(-w * 0.86, h * 0.1); g.closePath(); g.fill();
            });
            p.text(side, p.tail(m.regFromTail), m.regY, p.spec.registration || 'N738AU', 0.24 * k, NAVY, { step: 0.2 * k });
          }
        },
        fin(p) {
          p.fill(NAVY);
          p.poly(RED, [[37.9, 7.17], [34.6, 7.15], [33.75, 5.9], [35.44, 5.16], [37.5, 6.36]], REF);
          p.poly(RED, [[37.4, 5.54], [36.04, 4.7], [36.95, 4.2]], REF);
          p.poly(DARK_RED, [[36.95, 4.2], [36.04, 4.7], [35.97, 4.62], [35.71, 1.6], [36.6, 1.6]], REF);
          p.poly(DARK_RED, [[35.41, 5.01], [33.75, 5.9], [33.05, 4.93], [34.6, 1.6], [35.22, 1.6], [35.41, 4.7]], REF);
          p.leadingEdge('#cfd3d8');
        },
      };
    },
  };

  /* ---------- one draw per aircraft, for the lean look ----------
     With opts.merge and AUS.LOOK.lean every opaque part becomes one mesh with one standard material. Each vertex
     carries the number of its part; a small table on the material gives that part its color and finish, so the same
     geometry serves every livery of a type. The fans turn in the vertex shader and the gear is the last run of
     triangles, left out when it is up. Paint has a single sharp highlight in place of a clear coat's second layer. */
  const PARTS = 32, KIND = { plain: 0, body: 1, wing: 2, fin: 3, fan: 4, lamp: 5 };
  const foldVertex = {
    '#include <common>': `#include <common>
      attribute float part;
      uniform vec4 partColor[ ${PARTS} ], partFinish[ ${PARTS} ];
      uniform float fanTurn;
      varying vec2 vPaintUv;
      flat varying vec4 vPart, vFinish;`,
    '#include <begin_vertex>': `#include <begin_vertex>
      vPart = partColor[ int( part + 0.5 ) ];
      vFinish = partFinish[ int( part + 0.5 ) ];
      vPaintUv = uv;
      if ( vPart.a == ${KIND.fan}.0 ) { float c = cos( fanTurn ), s = sin( fanTurn ); vPaintUv = 0.5 + mat2( c, - s, s, c ) * ( uv - 0.5 ); }`,
  };
  const foldFragment = {
    '#include <common>': `#include <common>
      uniform sampler2D bodyMap, bodyRough, wingMap, finMap, fanMap;
      uniform float cockpitEnd;
      varying vec2 vPaintUv;
      flat varying vec4 vPart, vFinish;`,
    '#include <map_fragment>': `
      vec2 paintDx = dFdx( vPaintUv ), paintDy = dFdy( vPaintUv );
      float paintRough = 1.0, glass = 0.0;
      diffuseColor.rgb = vPart.rgb;
      if ( vPart.a == ${KIND.body}.0 ) {
        diffuseColor.rgb *= textureGrad( bodyMap, vPaintUv, paintDx, paintDy ).rgb;
        paintRough = textureGrad( bodyRough, vPaintUv, paintDx, paintDy ).g;
        glass = ( 1.0 - smoothstep( 0.1, 0.22, paintRough ) ) * ( vPaintUv.x < cockpitEnd ? 1.0 : 0.2 );   // cabin windows stay dark, so titles over them read
      } else if ( vPart.a == ${KIND.wing}.0 ) diffuseColor.rgb *= textureGrad( wingMap, vPaintUv, paintDx, paintDy ).rgb;
      else if ( vPart.a == ${KIND.fin}.0 ) diffuseColor.rgb *= textureGrad( finMap, vPaintUv, paintDx, paintDy ).rgb;
      else if ( vPart.a == ${KIND.fan}.0 ) diffuseColor.rgb *= textureGrad( fanMap, vPaintUv, paintDx, paintDy ).rgb;`,
    '#include <roughnessmap_fragment>': 'float roughnessFactor = vFinish.x * paintRough;',
    '#include <metalnessmap_fragment>': 'float metalnessFactor = vFinish.y;',
    '#include <lights_physical_fragment>': `#include <lights_physical_fragment>
      material.specularColor += 0.07 * glass;`,
    '#include <lights_fragment_maps>': `#include <lights_fragment_maps>
      iblIrradiance *= vFinish.z;
      radiance *= vFinish.w * ( 1.0 + glass );
      if ( vFinish.w > 1.0 ) {   // paint: the sky shows most along the upper edges, and the apron dulls what faces down
        float rim = 1.0 - saturate( dot( geometryNormal, geometryViewDir ) );
        radiance *= mix( 0.6, 1.0 + rim * rim * rim, smoothstep( -0.5, 0.3, dot( geometryNormal, viewMatrix[ 1 ].xyz ) ) );
      }`,
    '#include <tonemapping_fragment>': `#include <tonemapping_fragment>
      if ( vPart.a == ${KIND.lamp}.0 ) gl_FragColor.rgb = vPart.rgb;`,
  };
  const swap = (code, table) => Object.keys(table).reduce((c, k) => c.replace(k, () => table[k]), code);

  /** What a part's own material says, as two rows of the table: color and kind, then roughness, metalness and how
      strongly it takes the sky's light and the sky's reflection. */
  function finish(m, kind) {
    const coat = m.clearcoat || 0, env = m.envMapIntensity === undefined ? 1 : m.envMapIntensity;
    let rough = m.roughness || 0, shine = env;
    if (kind === KIND.body) { rough = 0.26; shine = 1.5; }   // times the painted roughness, 0.35 on paint
    else if (coat >= 0.5) { rough = 0.04 + m.clearcoatRoughness * 0.9; shine = 1.5 * Math.max(env, 0.8); }
    else if (coat) { rough = 0.3; shine = 0.35; }              // tails stay quieter, so dark liveries keep their color
    return [m.color.r, m.color.g, m.color.b, kind, rough, m.metalness || 0, env, shine];
  }

  /** Fold meshes into shared buffers. Returns null when nothing folds; `folded` lists the meshes it used. */
  function fold(THREE, meshes, gear, maps, cockpitEnd, shapes) {
    const kindOf = (m) => {
      if (!m || Array.isArray(m) || m.transparent || m.vertexColors || m.alphaTest) return -1;
      if (m.isMeshBasicMaterial) return m.map || m.toneMapped ? -1 : KIND.lamp;
      if (!m.isMeshStandardMaterial) return -1;
      if (!m.map) return KIND.plain;
      return m.map === maps.bodyMap ? KIND.body : m.map === maps.wingMap ? KIND.wing : m.map === maps.finMap ? KIND.fin : m.map === maps.fanMap ? KIND.fan : -1;
    };
    const parts = new Map(), table = [], runs = [[], [], []];   // runs: no shadow, shadow, gear
    for (const o of meshes) {
      const kind = kindOf(o.material), id = kind === KIND.fan ? maps.fanMap : kind === KIND.lamp ? o.material.color.getHex() : o.material;
      if (kind < 0) continue;
      if (!parts.has(id)) { if (parts.size === PARTS) continue; parts.set(id, parts.size); table.push(finish(o.material, kind)); }
      runs[o.parent === gear ? 2 : o.castShadow ? 1 : 0].push([o, parts.get(id)]);
    }
    const folded = runs.flat();
    if (!folded.length) return null;
    const count = (list, k) => list.reduce((n, [o]) => n + (k === 'index' && o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count), 0);
    const total = count(folded), index = new (total > 65535 ? Uint32Array : Uint16Array)(count(folded, 'index'));
    const position = new Float32Array(total * 3), normal = new Float32Array(total * 3), uv = new Float32Array(total * 2), part = new Float32Array(total);
    let v = 0, i = 0;
    for (const [o, n] of folded) {
      const g = o.geometry.clone(), c = g.attributes.position.count;
      if (!g.attributes.normal) g.computeVertexNormals();
      g.applyMatrix4(o.matrixWorld);
      position.set(g.attributes.position.array, v * 3); normal.set(g.attributes.normal.array, v * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, v * 2);
      part.fill(n, v, v + c);
      if (g.index) for (const k of g.index.array) index[i++] = v + k; else for (let k = 0; k < c; k++) index[i++] = v + k;
      v += c;
    }
    const arrays = { position, normal, uv, part, index }, same = (a, b) => a.length === b.length && a.every((x, k) => x === b[k]);
    let shape = shapes.find((s) => Object.keys(arrays).every((k) => same(arrays[k], s.arrays[k])));
    if (!shape) {
      const g = new THREE.BufferGeometry();
      for (const k of ['position', 'normal', 'uv', 'part']) g.setAttribute(k, new THREE.BufferAttribute(arrays[k], k === 'uv' ? 2 : k === 'part' ? 1 : 3));
      g.setIndex(new THREE.BufferAttribute(index, 1));
      g.computeBoundingBox(); g.computeBoundingSphere();
      const quiet = count(runs[0], 'index'), body = quiet + count(runs[1], 'index');
      shapes.push(shape = { arrays, geometry: g, quiet, body, all: index.length });
    }
    return { shape, maps, cockpitEnd, folded: folded.map(([o]) => o), color: new Float32Array(table.flatMap((t) => t.slice(0, 4))), finish: new Float32Array(table.flatMap((t) => t.slice(4))) };
  }

  /** The mesh for one aircraft from a fold. Buffers are shared; the gear, the fans and the disposal are its own. */
  function foldedMesh(THREE, { shape, maps, cockpitEnd, color, finish }) {
    const from = shape.geometry, geometry = new THREE.BufferGeometry(), turn = { value: 0 };
    for (const k in from.attributes) geometry.setAttribute(k, from.attributes[k]);
    geometry.setIndex(from.index);
    geometry.boundingBox = from.boundingBox; geometry.boundingSphere = from.boundingSphere;
    // removing this aircraft must not free buffers that another one is drawn from
    geometry.addEventListener('dispose', () => { geometry.index = null; geometry.attributes = {}; });
    const material = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { partColor: { value: color }, partFinish: { value: finish }, cockpitEnd: { value: cockpitEnd }, fanTurn: turn });
      for (const k in maps) shader.uniforms[k] = { value: maps[k] };
      shader.vertexShader = swap(shader.vertexShader, foldVertex);
      shader.fragmentShader = swap(shader.fragmentShader, foldFragment);
    };
    material.customProgramCacheKey = () => 'aircraft-fold';
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    let end = shape.all;
    const draw = (start) => geometry.setDrawRange(start, end - start);
    mesh.onBeforeShadow = () => draw(shape.quiet);   // the inside of the cowls casts none
    mesh.onAfterShadow = () => draw(0);
    return { mesh, setGear(down) { end = down ? shape.all : shape.body; draw(0); }, spin(dt) { turn.value = (turn.value + dt * 26) % (2 * Math.PI); } };
  }

  function build(THREE, spec, liveryName, opts = {}) {
    const simple = !!opts.software;
    const detail = opts.detail || 1;   // 1 for a close look, 0.5 when many aircraft share a scene
    const livery = (spec.liveries && spec.liveries[liveryName]) || Object.values(spec.liveries || {})[0] || liveries.house();
    const L = spec.length, GROUND = spec.ground;
    const X = (s) => spec.origin - s;
    const marks = Object.assign({ titleS: 8.7, titleY: 0.9, titleCap: 0.5, regFromTail: 8.57, regY: 0.86, bellyY: -1.52 }, spec.marks || {});

    /* ---------- body profiles ---------- */
    const TOP = curve(spec.body.top), BOT = curve(spec.body.bottom), HALF = curve(spec.body.half);
    const bodyAt = (s) => { const t = TOP(s), b = BOT(s); return { c: (t + b) / 2, h: Math.max(1e-4, (t - b) / 2), w: HALF(s) }; };

    /* ---------- lofting ---------- */
    /** A surface through rows of points. Each row is one section; closed rows join last to first. */
    function loft(rows, us, closed) {
      const n = rows.length, m = rows[0].length;
      const pos = new Float32Array(n * m * 3), uv = new Float32Array(n * m * 2), idx = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        const p = rows[i][j], k = i * m + j;
        pos[k * 3] = p[0]; pos[k * 3 + 1] = p[1]; pos[k * 3 + 2] = p[2];
        uv[k * 2] = us[i]; uv[k * 2 + 1] = j / (m - 1);
      }
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) {
        const a = i * m + j, b = (i + 1) * m + j, c = (i + 1) * m + j + 1, d = i * m + j + 1;
        idx.push(a, b, d, b, c, d);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      if (closed) {   // the seam column is doubled for the texture; make its two normals agree
        const nr = g.attributes.normal;
        for (let i = 0; i < n; i++) {
          const a = i * m, b = i * m + m - 1;
          const x = nr.getX(a) + nr.getX(b), y = nr.getY(a) + nr.getY(b), z = nr.getZ(a) + nr.getZ(b), l = Math.hypot(x, y, z) || 1;
          nr.setXYZ(a, x / l, y / l, z / l); nr.setXYZ(b, x / l, y / l, z / l);
        }
      }
      return g;
    }
    /** An airfoil outline: trailing edge, over the top to the leading edge, back underneath. */
    const FOIL = (() => {
      const k = simple ? 4 : 22, pts = [];
      const yt = (x) => 5 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
      for (let i = 0; i <= 2 * k; i++) {
        const beta = (i / (2 * k)) * 2 * Math.PI, x = (1 + Math.cos(beta)) / 2, upper = i <= k;
        pts.push([x, (upper ? 1 : -1) * yt(x), 0.25 * x * (1 - x)]);   // chord fraction, half thickness, camber
      }
      return pts;
    })();
    const val = (o, k, d) => (o[k] === undefined ? d : o[k]);
    /** A wing-like surface from stations. */
    function surface(given, side, cap) {
      // add sections between the given ones, so paint laid across a tapering surface stays straight
      const stations = [];
      given.forEach((a, i) => {
        const b = given[i + 1];
        if (!b) { stations.push(a); return; }
        const steps = simple ? 1 : 6;
        for (let k = 0; k < steps; k++) {
          const t = k / steps, mix = (key, d) => val(a, key, d) + (val(b, key, d) - val(a, key, d)) * t;
          stations.push({ z: mix('z', 0), s: mix('s', 0), c: mix('c', 1), t: mix('t', 0.1), y: mix('y', 0), roll: mix('roll', 0), camber: mix('camber', 1) });
        }
      });
      const rows = [], us = [];
      let run = 0;
      stations.forEach((st, i) => {
        if (i) run += Math.hypot(st.z - stations[i - 1].z, st.y - stations[i - 1].y);
        const roll = (st.roll || 0) * Math.PI / 180, cr = Math.cos(roll), sr = Math.sin(roll);
        rows.push(FOIL.map(([xc, t, cam]) => {
          const off = (t * st.t + cam * st.t * val(st, 'camber', 1)) * st.c;
          return [X(st.s) - xc * st.c, st.y + off * cr, side * (val(st, 'z', 0) - off * sr)];
        }));
        us.push(run);
      });
      const g = loft(rows, us.map((u) => u / (run || 1)), true);
      if (!cap) return g;
      const last = rows[rows.length - 1], pos = Array.from(g.attributes.position.array), uv = Array.from(g.attributes.uv.array), idx = Array.from(g.index.array);
      const c = last.reduce((a, p) => [a[0] + p[0] / last.length, a[1] + p[1] / last.length, a[2] + p[2] / last.length], [0, 0, 0]);
      const base = (rows.length - 1) * last.length, ci = pos.length / 3;
      pos.push(...c); uv.push(1, 0.5);
      for (let j = 0; j < last.length - 1; j++) idx.push(base + j, base + j + 1, ci);
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      out.setIndex(idx);
      out.computeVertexNormals();
      return out;
    }

    /* ---------- painted textures ---------- */
    const paintKey = JSON.stringify([liveryName, detail, simple]);
    let paints, shared;
    if (opts.paintCache) {
      if (!opts.paintCache.has(spec)) opts.paintCache.set(spec, new Map());
      const entries = opts.paintCache.get(spec);
      if (!entries.has(paintKey)) entries.set(paintKey, new Map());
      paints = entries.get(paintKey);
      // Glazing and panel roughness are common to every paint on this airframe.
      const key = 'surface-' + detail;
      if (!entries.has(key)) entries.set(key, new Map());
      shared = entries.get(key);
    }
    const folds = !!opts.merge && !simple && !!window.AUS?.LOOK?.lean;
    if (folds && paints?.has('fold')) {   // the same aircraft again: only the mesh is new
      const { pack, dims } = paints.get('fold'), { mesh, setGear, spin } = foldedMesh(THREE, pack), again = new THREE.Group();
      again.add(mesh);
      return { group: again, livery, spec, setGear, spin, dims };
    }
    function canvasTexture(key, w0, h0, draw, srgb = true) {
      const cache = key === 'bodyRough' ? shared : paints;
      if (cache?.has(key)) return cache.get(key);
      const c = document.createElement('canvas'), w = Math.round(w0 * detail), h = Math.round(h0 * detail);
      c.width = w; c.height = h;
      draw(c.getContext('2d', { willReadFrequently: true }), w, h);
      const t = new THREE.CanvasTexture(c);
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      cache?.set(key, t);
      return t;
    }
    /* Body texture: u runs nose to tail, v runs around from the keel, up the right side, over the top,
       down the left side. `kind` picks colors ('color') or surface smoothness ('rough'). */
    function paintBody(g, W, H, kind) {
      const color = kind === 'color';
      const sx = (s) => (s / L) * W;
      const vy = (side, s, y) => {   // canvas y for a height on one side of the body at station s
        const b = bodyAt(s), a = Math.asin(Math.max(-1, Math.min(1, (y - b.c) / b.h)));
        const v = side > 0 ? (a + Math.PI / 2) / (2 * Math.PI) : (Math.PI - a + Math.PI / 2) / (2 * Math.PI);
        return H * (1 - v);
      };
      const ay = (side, deg) => { const a = deg * Math.PI / 180; return H * (1 - (side > 0 ? a + Math.PI / 2 : Math.PI - a + Math.PI / 2) / (2 * Math.PI)); };
      const onSide = (side, s0, y0, draw) => {
        const pym = Math.abs(vy(side, s0, y0 + 0.25) - vy(side, s0, y0 - 0.25)) / 0.5;
        g.save(); g.translate(sx(s0), vy(side, s0, y0)); g.scale(side > 0 ? -W / L : W / L, side > 0 ? -pym : pym); draw(g); g.restore();
      };
      const across = (side, sCenter, dx) => (side > 0 ? sCenter - dx : sCenter + dx);
      const FONT = '"Hanken Grotesk", "Helvetica Neue", Helvetica, Arial, sans-serif';
      /** A string centered at a station, baseline at yBase, reading correctly on either side. */
      const text = (side, sCenter, yBase, str, cap, col, o = {}) => {
        const chars = o.step ? String(str).split('') : [String(str)];
        chars.forEach((ch, i) => onSide(side, across(side, sCenter, o.step ? (i - (chars.length - 1) / 2) * o.step : 0), yBase, () => {
          g.scale((o.wide || cap * (o.step ? 0.85 : 1)) / 70, -cap / 70);
          g.fillStyle = col; g.font = `${o.italic ? 'italic ' : ''}${o.weight || 700} 100px ${o.font || FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
          g.fillText(ch, 0, 0);
          if (o.bold) { g.strokeStyle = col; g.lineWidth = o.bold; g.lineJoin = 'round'; g.strokeText(ch, 0, 0); }
        }));
      };
      const below = (side, heightAt, from, to, col) => {
        g.fillStyle = col; g.beginPath(); g.moveTo(sx(from), side > 0 ? H : 0);
        for (let s = from; s <= to; s += 0.25) g.lineTo(sx(s), vy(side, s, heightAt(s)));
        g.lineTo(sx(to), side > 0 ? H : 0); g.closePath(); g.fill();
      };
      const region = (side, pts, col) => {
        g.fillStyle = col; g.beginPath();
        pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; for (let k = 0; k < 16; k++) { const s = a[0] + (b[0] - a[0]) * k / 16, y = a[1] + (b[1] - a[1]) * k / 16; (i || k) ? g.lineTo(sx(s), vy(side, s, y)) : g.moveTo(sx(s), vy(side, s, y)); } });
        g.closePath(); g.fill();
      };
      const p = { g, W, H, L, spec, marks, sx, vy, ay, onSide, across, text, below, region, tail: (d) => L - d, top: TOP, bottom: BOT };
      const GLASS = color ? '#111820' : '#101010';

      g.fillStyle = color ? (livery.base || '#f5f3ee') : '#585858'; g.fillRect(0, 0, W, H);
      if (color && livery.body) livery.body(p);
      if (color) {
        g.strokeStyle = 'rgba(90,96,104,0.2)'; g.lineWidth = 1.5;   // panel joints, barely there
        for (const s of spec.joints || []) { g.beginPath(); g.moveTo(sx(s), 0); g.lineTo(sx(s), H); g.stroke(); }
      }
      const doors = spec.doors || [], exits = (spec.exits || []).map((e) => (typeof e === 'number' ? { s: e } : e)).map((e) => Object.assign({ w: 0.51, y0: -0.02, y1: 0.98 }, e));
      for (const side of [1, -1]) {
        g.fillStyle = GLASS;
        for (const row of spec.windows || []) {
          const pitch = row.pitch || 0.508, w = row.w || 0.23;
          for (let s = row.from; s < row.to; s += pitch) {
            if (exits.some((e) => s + w > e.s - 0.08 && s < e.s + e.w + 0.08) || doors.some((d) => s + w > d[0] - 0.1 && s < d[0] + d[1] + 0.1)) continue;
            const yA = vy(side, s, row.y1), yB = vy(side, s, row.y0);
            g.beginPath(); g.roundRect(sx(s), Math.min(yA, yB), sx(w), Math.abs(yA - yB), sx(w) * 0.42); g.fill();
          }
        }
        g.strokeStyle = color ? 'rgba(70,76,86,0.6)' : '#484848'; g.lineWidth = 2;
        const row0 = (spec.windows || [])[0] || { y0: 0.29, y1: 0.64 };
        for (const [s, w, y0, y1] of doors) {
          const yA = vy(side, s + w / 2, y1), yB = vy(side, s + w / 2, y0);
          g.beginPath(); g.roundRect(sx(s), Math.min(yA, yB), sx(w), Math.abs(yA - yB), 8); g.stroke();
          const mid = (row0.y0 + row0.y1) / 2 + 0.14, wA = vy(side, s, mid + 0.11), wB = vy(side, s, mid - 0.11);
          g.fillStyle = GLASS; g.beginPath(); g.ellipse(sx(s + w / 2), (wA + wB) / 2, sx(0.075), Math.abs(wA - wB) / 2, 0, 0, Math.PI * 2); g.fill();
        }
        for (const e of exits) {
          const yA = vy(side, e.s, e.y1), yB = vy(side, e.s, e.y0);
          g.beginPath(); g.roundRect(sx(e.s), Math.min(yA, yB), sx(e.w), Math.abs(yA - yB), 7); g.stroke();
          const wA = vy(side, e.s, row0.y1), wB = vy(side, e.s, row0.y0);
          g.fillStyle = GLASS; g.beginPath(); g.roundRect(sx(e.s + e.w / 2 - 0.115), Math.min(wA, wB), sx(0.23), Math.abs(wA - wB), sx(0.1)); g.fill();
        }
        // flight deck glass
        g.fillStyle = GLASS;
        const pt = ([s, y]) => [sx(s), y === 'crown' ? ay(side, 87) : vy(side, s, Math.min(y, TOP(s) - 0.012))];
        for (const pane of spec.cockpit || []) {
          g.beginPath();
          pane.map(pt).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
          g.closePath(); g.fill();
        }
      }
      if (color && livery.titles) livery.titles(p);
    }
    const bodyMap = canvasTexture('bodyMap', 4096, 1024, (g, w, h) => paintBody(g, w, h, 'color'));
    const bodyRough = simple ? null : canvasTexture('bodyRough', 2048, 512, (g, w, h) => paintBody(g, w, h, 'rough'), false);

    /* Wing texture: u runs root to tip, v from the trailing edge over the top (0 to 0.5) and back underneath. */
    const WP = Object.assign({ box: [0.16, 0.6], boxTo: 0.86, flaps: [[0.1, 0.31], [0.36, 0.6]], aileron: [0.63, 0.82], spoilers: [[0.12, 0.2], [0.21, 0.3], [0.37, 0.45], [0.46, 0.53], [0.54, 0.6]], wingletFrom: 0.885, base: '#bfc4c9' }, spec.wingPaint || {});
    const wingMap = canvasTexture('wingMap', 1024, 512, (g, W, H) => {
      const top = (xc) => H - (1 - xc) * (H / 2);            // canvas y on the upper surface for a chord fraction
      g.fillStyle = WP.base; g.fillRect(0, 0, W, H);
      g.fillStyle = '#a9afb5'; g.fillRect(0, Math.min(top(WP.box[0]), top(WP.box[1])), W * WP.boxTo, Math.abs(top(WP.box[1]) - top(WP.box[0])));   // wing box
      g.fillStyle = '#e3e6e8'; g.fillRect(0, H / 2 - 14, W, 28);                                                          // bright leading edge
      if (WP.wingletFrom < 1) { g.fillStyle = livery.winglet || livery.base || '#f4f2ed'; g.fillRect(W * WP.wingletFrom, 0, W * (1 - WP.wingletFrom), H); }
      g.strokeStyle = 'rgba(52,58,66,0.75)'; g.lineWidth = 2;
      const box = (u0, u1, x0, x1) => g.strokeRect(W * u0, Math.min(top(x0), top(x1)), W * (u1 - u0), Math.abs(top(x1) - top(x0)));
      for (const [u0, u1] of WP.flaps) box(u0, u1, 0.72, 1);
      if (WP.aileron) box(WP.aileron[0], WP.aileron[1], 0.76, 1);
      for (const [u0, u1] of WP.spoilers) {
        g.fillStyle = '#9aa1a8'; g.fillRect(W * u0, Math.min(top(0.62), top(0.72)), W * (u1 - u0), Math.abs(top(0.72) - top(0.62)));
        box(u0, u1, 0.62, 0.72);
      }
      g.strokeStyle = 'rgba(30,34,40,0.8)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(W * 0.06, top(WP.box[0])); g.lineTo(W * WP.boxTo, top(WP.box[0])); g.moveTo(W * 0.06, top(WP.box[1])); g.lineTo(W * WP.boxTo, top(WP.box[1])); g.stroke();
    });

    /* Tail texture: u runs up the fin, v round the section. */
    const FIN = spec.fin;
    const finRun = (() => { const r = [0]; for (let i = 1; i < FIN.length; i++) r.push(r[i - 1] + Math.hypot(FIN[i].y - FIN[i - 1].y, val(FIN[i], 'z', 0) - val(FIN[i - 1], 'z', 0))); return r; })();
    const finMap = !livery.fin ? null : canvasTexture('finMap', 1024, 2048, (g, W, H) => {
      /** Where a point of the fin's side view falls on the canvas. h is height as a fraction, xc the chord fraction. */
      const place = (side, xc, hf) => {
        const b = Math.acos(2 * xc - 1) / (2 * Math.PI) * (FOIL.length - 1), j = Math.max(0, Math.min(Math.floor(b), (FOIL.length - 1) / 2 - 1));
        const v = (j + (FOIL[j][0] - xc) / (FOIL[j][0] - FOIL[j + 1][0])) / (FOIL.length - 1);   // straight between section points, as the mesh is
        return [hf * W, H * (1 - (side > 0 ? v : 1 - v))];
      };
      const clamp = (x) => Math.max(0, Math.min(1, x));
      const norm = (s, y, ref) => {   // a point measured on the reference fin, as [chord fraction, height fraction]
        const a = ref[0], b = ref[ref.length - 1], hf = clamp((y - a.y) / (b.y - a.y));
        return [clamp((s - (a.s + (b.s - a.s) * hf)) / (a.c + (b.c - a.c) * hf)), hf];
      };
      const own = [{ y: FIN[0].y, s: FIN[0].s - (spec.finShift || 0), c: FIN[0].c }, { y: FIN[FIN.length - 1].y, s: FIN[FIN.length - 1].s - (spec.finShift || 0), c: FIN[FIN.length - 1].c }];
      livery.fin({
        g, W, H,
        fill(col) { g.fillStyle = col; g.fillRect(0, 0, W, H); },
        leadingEdge(col) { g.fillStyle = col; g.fillRect(0, H * 0.455, W, H * 0.09); },
        /** A shape on both sides of the fin. Points are [station, height] measured on `ref` (default: this fin). */
        poly(col, pts, ref) {
          for (const side of [1, -1]) {
            g.fillStyle = col; g.beginPath();
            pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; for (let k = 0; k < 48; k++) { const [xc, hf] = norm(a[0] + (b[0] - a[0]) * k / 48, a[1] + (b[1] - a[1]) * k / 48, ref || own); const [x, y] = place(side, xc, hf); (i || k) ? g.lineTo(x, y) : g.moveTo(x, y); } });
            g.closePath(); g.fill();
          }
        },
        /** The same, with points as [chord fraction (0 leading edge), height fraction (0 base)]. */
        polyN(col, pts) {
          for (const side of [1, -1]) {
            g.fillStyle = col; g.beginPath();
            pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; for (let k = 0; k < 48; k++) { const [x, y] = place(side, clamp(a[0] + (b[0] - a[0]) * k / 48), clamp(a[1] + (b[1] - a[1]) * k / 48)); (i || k) ? g.lineTo(x, y) : g.moveTo(x, y); } });
            g.closePath(); g.fill();
          }
        },
      });
    });

    /* ---------- materials ---------- */
    const two = THREE.DoubleSide, col = (c) => new THREE.Color(c);
    const paintMat = (c, extra = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: col(c), roughness: 0.4, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.14, envMapIntensity: 0.75, side: two }, extra));
    const flatPaint = (c) => new THREE.MeshPhysicalMaterial({ color: col(c), roughness: 0.55, metalness: 0, clearcoat: 0.2, clearcoatRoughness: 0.3, envMapIntensity: 0.25, side: two });
    const bodyMat = new THREE.MeshPhysicalMaterial({ map: bodyMap, roughnessMap: bodyRough, roughness: 1, metalness: 0, clearcoat: 0.9, clearcoatRoughness: 0.08, side: two });
    const white = new THREE.MeshPhysicalMaterial({ color: col(livery.base || '#f5f3ee'), roughness: 0.33, metalness: 0, clearcoat: 0.9, clearcoatRoughness: 0.08, side: two });
    const belly = livery.belly ? paintMat(livery.belly, { envMapIntensity: 0.6 }) : new THREE.MeshPhysicalMaterial({ color: 0xd9dadb, roughness: 0.38, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.15 });
    const wingMat = new THREE.MeshPhysicalMaterial({ map: wingMap, roughness: 0.36, metalness: 0.25, clearcoat: 0.5, clearcoatRoughness: 0.2, side: two });
    const accentMat = flatPaint(livery.finColor || livery.dorsal || '#1d3a5f');
    const tailMat = finMap ? new THREE.MeshPhysicalMaterial({ map: finMap, roughness: 0.55, metalness: 0, clearcoat: 0.2, clearcoatRoughness: 0.3, envMapIntensity: 0.25, side: two }) : accentMat;
    const dorsalMat = flatPaint(livery.dorsal || livery.finColor || '#1d3a5f');
    const cowlMat = livery.cowl ? paintMat(livery.cowl) : folds ? white.clone() : white;   // its own part, so liveries can share a shape
    const wingletMat = livery.winglet ? paintMat(livery.winglet) : folds ? white.clone() : white;
    const stabMat = livery.stab ? paintMat(livery.stab) : new THREE.MeshPhysicalMaterial({ color: 0xc6cacf, roughness: 0.36, metalness: 0.2, clearcoat: 0.5, clearcoatRoughness: 0.2, side: two });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xe9e9e9, roughness: 0.09, metalness: 1, side: two });
    const steel = new THREE.MeshStandardMaterial({ color: 0xa8a199, roughness: 0.38, metalness: 0.8, side: two });
    const duct = new THREE.MeshStandardMaterial({ color: 0x7d838a, roughness: 0.7, metalness: 0.2, side: THREE.BackSide });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.85, metalness: 0 });
    const strutMat = new THREE.MeshStandardMaterial({ color: 0xc9cdd2, roughness: 0.25, metalness: 0.9 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.6, metalness: 0.3 });
    const mats = { body: bodyMat, white, belly, wing: wingMat, accent: accentMat, tail: tailMat, dorsal: dorsalMat, cowl: cowlMat, winglet: wingletMat, stab: stabMat, chrome, steel, rubber, strut: strutMat, dark, paint: paintMat };

    const group = new THREE.Group();
    const add = (geo, mat, parent = group) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };

    /* ---------- body ---------- */
    {
      const NS = simple ? 28 : 120, NA = simple ? 14 : 64, rows = [], us = [];
      for (let i = 0; i <= NS; i++) {
        const t = i / NS, s = L * (0.62 * (0.5 - 0.5 * Math.cos(Math.PI * t)) + 0.38 * t), b = bodyAt(s), row = [];
        for (let j = 0; j <= NA; j++) {
          const a = -Math.PI / 2 + (j / NA) * 2 * Math.PI;
          row.push([X(s), b.c + b.h * Math.sin(a), b.w * Math.cos(a)]);
        }
        rows.push(row); us.push(s / L);
      }
      add(loft(rows, us, true), bodyMat);
      const end = bodyAt(L);
      const capG = new THREE.CircleGeometry(1, 20); capG.rotateY(-Math.PI / 2);
      const cap = add(capG, dark); cap.scale.set(1, end.h, end.w); cap.position.set(X(L) - 0.005, end.c, 0);
      if (spec.fairing) {   // the fairing where the wing meets the body
        const f = add(new THREE.SphereGeometry(1, simple ? 10 : 40, simple ? 5 : 24), belly);
        f.scale.set(...spec.fairing.scale); f.position.set(X(spec.fairing.s), spec.fairing.y, 0);
      }
    }

    /* ---------- wings, tail, other surfaces ---------- */
    const WING = spec.wing.stations;
    for (const side of [1, -1]) {
      add(surface(WING, side, true), wingMat);
      for (const [z, len] of spec.canoes || []) {   // flap track fairings under the wing
        const i = Math.max(0, WING.findIndex((w, k) => WING[k + 1] && WING[k + 1].z >= z)), st = WING[i], nx = WING[i + 1], k = (z - st.z) / (nx.z - st.z);
        const can = add(new THREE.SphereGeometry(1, simple ? 8 : 20, simple ? 4 : 12), stabMat);
        can.scale.set(len / 2, 0.2, 0.17);
        can.position.set(X(st.s + (nx.s - st.s) * k + (st.c + (nx.c - st.c) * k) * 0.88), st.y + (nx.y - st.y) * k - 0.22, side * z);
      }
      if (spec.stabilizer) add(surface(spec.stabilizer, side, true), stabMat);
    }
    add(surface(FIN, 1, true), tailMat);
    if (spec.dorsal) add(surface(spec.dorsal, 1, true), dorsalMat);
    for (const sf of spec.surfaces || []) {
      const m = mats[sf.material || 'wing'] || wingMat;
      for (const side of sf.mirror === false ? [1] : [1, -1]) add(surface(sf.stations, side, sf.cap !== false), m);
    }

    /* ---------- engines ---------- */
    const fans = [];
    const fanMap = canvasTexture('fanMap', 256, 256, (g, W) => {
      g.fillStyle = '#0c0d10'; g.fillRect(0, 0, W, W);
      g.translate(W / 2, W / 2);
      for (let i = 0; i < 24; i++) {
        g.rotate((Math.PI * 2) / 24);
        const grad = g.createLinearGradient(-9, 0, 9, 0);
        grad.addColorStop(0, '#2a2d33'); grad.addColorStop(1, '#6e747c');
        g.fillStyle = grad;
        g.beginPath(); g.moveTo(-3, -34); g.quadraticCurveTo(14, -80, 5, -124); g.lineTo(-11, -124); g.quadraticCurveTo(-2, -80, -9, -34); g.closePath(); g.fill();
      }
    });
    const smooth = (pts, n) => new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(p[0], p[1]))).getPoints(simple ? 5 : n).map((v) => [v.x, v.y]);
    for (const e of spec.engines || []) {
      const kr = (e.d || 2.14) / 2.14, ka = (e.len || 3.25) / 3.25, flat = e.flat === undefined ? 1 : e.flat;
      const turned = (pts, seg = 44) => { const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0] * kr, p[1] * ka)), simple ? 10 : seg); g.rotateZ(-Math.PI / 2); return g; };
      const squash = (g) => { if (flat === 1) return g; const p = g.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getY(i) < 0) p.setY(i, p.getY(i) * flat); p.setZ(i, p.getZ(i) * (1 + (1 - flat) * 0.22)); } g.computeVertexNormals(); return g; };
      for (const side of e.mirror === false ? [1] : [1, -1]) {
        const eg = new THREE.Group();
        eg.position.set(X(e.s), e.y, side * e.z);
        group.add(eg);
        add(squash(turned(smooth([[0.93, -1.2], [1.01, -0.7], [1.07, 0.1], [1.07, 0.9], [1.01, 1.5], [0.92, 1.9]], 30))), cowlMat, eg);
        add(squash(turned(smooth([[0.92, 1.9], [0.885, 2.0], [0.845, 2.05], [0.805, 2.0], [0.79, 1.9]], 14))), chrome, eg);
        add(squash(turned([[0.79, 1.9], [0.775, 1.4], [0.775, 0.9]])), duct, eg).castShadow = false;
        add(squash(turned([[0.93, -1.2], [0.88, -1.16], [0.86, -0.9]])), dark, eg).castShadow = false;
        if (e.core !== false) {
          add(turned(smooth([[0.34, -2.8], [0.5, -2.25], [0.66, -1.6], [0.75, -1.05], [0.76, -0.5]], 16)), steel, eg);
          add(turned([[0.3, -2.8], [0.16, -3.15], [0.0, -3.4]]), steel, eg);
        }
        const fanG = new THREE.CircleGeometry(0.775 * kr, 40); fanG.rotateY(Math.PI / 2);
        const fan = add(fanG, new THREE.MeshStandardMaterial({ map: fanMap, roughness: 0.4, metalness: 0.7 }), eg);
        fan.position.x = 0.95 * ka; fan.castShadow = false;
        if (folds) squash(fanG);   // its picture turns, not the disc, so it can take the shape of the duct
        else fan.scale.set(1, 0.5 + flat / 2, 1 + (1 - flat) * 0.22);
        fans.push(fan);
        add(turned(smooth([[0.26, 0.95], [0.2, 1.2], [0.09, 1.42], [0.0, 1.5]], 10), 24), chrome, eg).castShadow = false;
        const py = e.pylon === undefined ? { at: [-1.25 * ka, 1.1 * kr, 0], size: [4.1 * ka, 0.62 * kr, 0.3], tilt: -0.05 } : e.pylon;
        if (py) {
          const box = add(new THREE.BoxGeometry(...py.size), py.material ? mats[py.material] : white, eg);
          box.position.set(py.at[0], py.at[1], side * py.at[2]); box.rotation.z = py.tilt || 0;
        }
      }
    }

    /* ---------- wheels ---------- */
    const gear = new THREE.Group(), fixedGear = new THREE.Group();
    group.add(gear, fixedGear);
    for (const leg of spec.gear || []) {
      const parent = leg.fixed ? fixedGear : gear, r = leg.r, w = leg.w, rad = leg.strut || 0.1, axles = leg.axles || 1, ag = leg.axleGap || r * 2.5;
      for (const z of leg.z ? [leg.z, -leg.z] : [0]) {
        const x = X(leg.s), axleY = GROUND + r, len = leg.top - axleY;
        add(new THREE.CylinderGeometry(rad, rad, len, 14), strutMat, parent).position.set(x, axleY + len / 2, z);
        if (axles > 1) { const beam = new THREE.CylinderGeometry(rad * 0.8, rad * 0.8, ag * (axles - 1), 10); beam.rotateZ(Math.PI / 2); add(beam, strutMat, parent).position.set(x, axleY, z); }
        for (let a = 0; a < axles; a++) {
          const ax = x + (a - (axles - 1) / 2) * ag;
          const axle = new THREE.CylinderGeometry(rad * 0.6, rad * 0.6, leg.gap * 2, 10); axle.rotateX(Math.PI / 2);
          add(axle, strutMat, parent).position.set(ax, axleY, z);
          for (const dz of [-leg.gap, leg.gap]) {
            add(new THREE.TorusGeometry(r - w / 2, w / 2, simple ? 4 : 14, simple ? 8 : 30), rubber, parent).position.set(ax, axleY, z + dz);
            const hubG = new THREE.CylinderGeometry(r - w * 0.78, r - w * 0.78, w * 0.9, 20); hubG.rotateX(Math.PI / 2);
            add(hubG, strutMat, parent).position.set(ax, axleY, z + dz);
          }
        }
      }
    }

    /* ---------- small things ---------- */
    for (const [color, s, y, z, r] of spec.lights || []) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r || 0.09, simple ? 4 : 10, simple ? 3 : 10), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
      m.position.set(X(s), y, z); group.add(m);
    }
    for (const [s, y, flip] of spec.antennas || []) {
      const a = add(new THREE.BoxGeometry(0.22, 0.13, 0.015), white);
      a.position.set(X(s), y + flip * 0.05, 0); a.rotation.z = flip * -0.45;
    }
    const extra = spec.extras ? spec.extras({ THREE, group, add, X, mats, spec, livery, surface, bodyAt, GROUND }) || {} : {};

    const dims = { length: Math.max(L, ...(spec.stabilizer || []).map((st) => st.s + st.c), ...FIN.map((st) => st.s + st.c)), span: 2 * Math.max(...WING.map((w) => w.z)), ground: GROUND, nose: spec.origin };
    let one = null;
    if (folds) {
      group.updateMatrixWorld(true);
      const meshes = [];
      group.traverseVisible((o) => { if (o.isMesh && !o.isInstancedMesh) meshes.push(o); });
      if (shared && !shared.has('shapes')) shared.set('shapes', []);
      const pack = fold(THREE, meshes, gear, { bodyMap, bodyRough, wingMap, finMap, fanMap }, (Math.max(0, ...(spec.cockpit || []).flat().map(([s]) => s)) + 0.05) / L, shared?.get('shapes') || []);
      if (pack) {
        for (const o of pack.folded) { o.parent.remove(o); o.geometry.dispose(); }
        pack.folded = null;
        one = foldedMesh(THREE, pack);
        group.add(one.mesh);
        let rest = 0;
        group.traverse((o) => { if (o.isMesh && o !== one.mesh) rest++; });
        if (paints && !rest && !extra.spin) paints.set('fold', { pack, dims });
      }
    }

    /* opts.merge: fold every static mesh that shares a material into one, for scenes with many aircraft. The fans
       stay separate so they can still turn; moving aircraft keep a separate bucket for retractable gear. */
    if (opts.merge) {
      group.updateMatrixWorld(true);
      const keep = new Set(fans), buckets = new Map(), drop = [];
      group.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || keep.has(o) || Array.isArray(o.material)) return;
        for (let p = o; p; p = p.parent) if (!p.visible) return;
        const parent = opts.retractable && o.parent === gear ? gear : group;
        const key = parent.id + '/' + o.material.uuid + (o.castShadow ? '+' : '-');
        if (!buckets.has(key)) buckets.set(key, { parent, material: o.material, cast: o.castShadow, list: [] });
        buckets.get(key).list.push(o);
        drop.push(o);
      });
      for (const { parent, material, cast, list } of buckets.values()) {
        if (list.length < 2) { drop.splice(drop.indexOf(list[0]), 1); continue; }
        const names = ['position', 'normal', 'uv', 'color'].filter((n) => list.some((m) => m.geometry.attributes[n]));
        const parts = list.map((m) => { const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()); if (!g.attributes.normal) g.computeVertexNormals(); g.applyMatrix4(m.matrixWorld); return g; });
        const total = parts.reduce((n, g) => n + g.attributes.position.count, 0), merged = new THREE.BufferGeometry();
        for (const n of names) {
          const size = n === 'uv' ? 2 : n === 'color' ? (parts.find((g) => g.attributes.color).attributes.color.itemSize) : 3, arr = new Float32Array(total * size);
          let at = 0;
          for (const g of parts) {
            const a = g.attributes[n], c = g.attributes.position.count;
            if (a && a.itemSize === size) arr.set(a.array.subarray(0, c * size), at * size);
            else if (n === 'color') arr.fill(1, at * size, (at + c) * size);
            at += c;
          }
          merged.setAttribute(n, new THREE.BufferAttribute(arr, size));
        }
        parts.forEach((g) => g.dispose());
        const m = new THREE.Mesh(merged, material);
        m.castShadow = cast; m.receiveShadow = true;
        parent.add(m);
      }
      for (const o of drop) { o.parent.remove(o); o.geometry.dispose(); }
    }

    return {
      group, livery, spec,
      setGear(down) { gear.visible = !!down; one?.setGear(down); },
      spin(dt) { if (one) one.spin(dt); else for (const f of fans) f.rotation.x += dt * 26; if (extra.spin) extra.spin(dt); },
      dims,
    };
  }

  window.Aircraft = { build, stretch, clone, curve, liveries };
  window.FLEET = window.FLEET || {};
})();
