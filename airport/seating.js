/* Seating: lift the crown off a passenger aircraft and look down into its cabin.

   AUS.seating.layout(type, livery)   the cabin as sections of rows, or null for a freighter or a private jet
   AUS.seating.plan(spec, layout)     every seat placed in the body: [{ id, row, letter, cls, place, s, z, w }]
   AUS.seating.find(seats, text)      the seat for something typed, like "14c", or null
   AUS.seating.viewer({ ... })        opens and closes one aircraft at a time (see the end of this file)

   Layouts are typical ones. Alaska's 737-900ER has its published 178 seats, and United's MAX 9 and British Airways'
   A350 come within six of theirs (alaskaair.com, united.com, headforpoints.com, read December 2026). The others are the usual
   arrangement for the airline or type, fitted to the modeled cabin. Airlines change cabins often, so the page says so.

   A section is [class, first row, last row, letters, zone, rows that do not exist]. A dash is an aisle. A zone is the
   part of a widebody between two sets of doors. */
(() => {
  const AUS = window.AUS;
  const F = 'First', B = 'Business', P = 'Premium', E = 'Main cabin';
  const CLASS = {
    [F]: { pitch: 0.95, seat: 0.56, deep: 1.18, color: 0xc49a62 }, [B]: { pitch: 0.95, seat: 0.56, deep: 1.18, color: 0xc49a62 },
    [P]: { pitch: 0.86, seat: 0.5, deep: 1, color: 0x5b7fc0 }, [E]: { pitch: 0.79, seat: 0.46, deep: 1, color: 0xb3a79b },
  };
  const NARROW = 'ABC-DEF', all = (last) => [[E, 1, last, NARROW]];
  const LAYOUTS = {
    'b738/southwest': all(30), 'b38m/southwest': all(30), 'b737/southwest': all(24), 'b738/suncountry': all(31),
    'a320/allegiant': all(31), 'a319/allegiant': all(26), 'a320/viva': all(31), 'a321/viva': all(39), 'a321/frontier': all(39), 'a320/frontier': all(31),
    'b738/delta': [[F, 1, 4, 'AB-CD'], [P, 10, 15, NARROW], [E, 16, 33, NARROW]],
    'a320/delta': [[F, 1, 4, 'AB-CD'], [P, 10, 12, NARROW], [E, 13, 33, NARROW]],
    'a223/delta': [[F, 1, 3, 'AB-CD'], [P, 10, 15, 'AB-CDE'], [E, 16, 33, 'AB-CDE']],
    'e175/delta': [[F, 1, 4, 'A-BC'], [P, 10, 14, 'AB-CD'], [E, 15, 25, 'AB-CD']],
    'a319/american': [[F, 1, 2, 'AC-DF'], [E, 8, 27, NARROW]], 'a320/american': [[F, 1, 3, 'AC-DF'], [E, 8, 30, NARROW]],
    'a321/american': [[F, 1, 5, 'AC-DF'], [E, 8, 35, NARROW]], 'b738/american': [[F, 3, 6, 'AB-EF'], [E, 8, 33, NARROW]],
    'a319/united': [[F, 1, 3, 'AB-EF'], [P, 7, 12, NARROW], [E, 20, 32, NARROW]], 'a320/united': [[F, 1, 3, 'AB-EF'], [P, 7, 12, NARROW], [E, 20, 36, NARROW]],
    'b39m/united': [[F, 1, 5, 'AB-EF'], [P, 7, 12, NARROW], [E, 20, 39, NARROW]],
    'b739/alaska': [[F, 1, 4, 'AC-DF'], [P, 6, 9, NARROW], [E, 10, 34, NARROW, 0, [13, 14]]],
    'b738/copa': [[B, 1, 4, 'AB-EF'], [E, 6, 29, NARROW]], 'b38m/cayman': [[B, 1, 4, 'AB-EF'], [E, 7, 30, NARROW]],
    'b38m/aeromexico': [[B, 1, 4, 'AB-EF'], [E, 6, 30, NARROW]], 'b738/westjet': [[P, 1, 3, 'AC-DF'], [E, 4, 30, NARROW]],
    'a223/jetblue': [[E, 1, 28, 'AC-DEF']], 'a223/aircanada': [[B, 1, 3, 'AC-DF'], [E, 12, 36, 'AC-DEF']], 'e295/porter': [[E, 1, 33, 'AC-DF']],
    'a35k/ba': [[B, 1, 14, 'A-EF-K'], [P, 20, 26, 'AB-DEFG-JK', 1], [E, 30, 41, 'ABC-DEF-HJK', 1], [E, 45, 59, 'ABC-DEF-HJK', 2, [50, 51]]],
    'b772/ba': [[B, 1, 6, 'A-EF-K'], [B, 7, 12, 'A-EF-K', 1], [P, 20, 24, 'AB-DEFG-JK', 1], [E, 30, 36, 'ABC-DEFG-HJK', 1], [E, 37, 48, 'ABC-DEFG-HJK', 2]],
    'b772/klm': [[B, 1, 6, 'A-DG-K'], [B, 7, 9, 'A-DG-K', 1], [P, 10, 12, 'AC-DEFG-HK', 1], [E, 14, 25, 'ABC-DEFG-HJK', 1], [E, 26, 37, 'ABC-DEFG-HJK', 2]],
    'b789/lufthansa': [[B, 1, 7, 'A-DG-K'], [P, 21, 23, 'AC-DEG-HK', 1], [E, 24, 36, 'ABC-DEG-HJK', 1], [E, 37, 51, 'ABC-DEG-HJK', 2]],
  };
  const USUAL = {
    b737: all(24), b738: [[F, 1, 4, 'AB-EF'], [E, 7, 32, NARROW]], b38m: [[F, 1, 4, 'AB-EF'], [E, 7, 32, NARROW]], b739: [[F, 1, 5, 'AB-EF'], [E, 7, 33, NARROW]],
    b39m: [[F, 1, 5, 'AB-EF'], [E, 7, 33, NARROW]], a319: [[F, 1, 2, 'AC-DF'], [E, 7, 26, NARROW]], a320: [[F, 1, 3, 'AC-DF'], [E, 7, 30, NARROW]],
    a321: [[F, 1, 5, 'AC-DF'], [E, 7, 35, NARROW]], a21n: [[F, 1, 5, 'AC-DF'], [E, 7, 35, NARROW]], a223: [[F, 1, 3, 'AC-DF'], [E, 10, 33, 'AC-DEF']],
    e170: [[F, 1, 3, 'A-CD'], [E, 7, 20, 'AB-CD']], e175: [[F, 1, 4, 'A-CD'], [E, 7, 22, 'AB-CD']], e295: [[E, 1, 33, 'AC-DF']],
    crj7: [[F, 1, 3, 'A-CD'], [E, 7, 20, 'AB-CD']], crj9: [[F, 1, 4, 'A-CD'], [E, 7, 22, 'AB-CD']],
    b772: [[B, 1, 6, 'A-DG-K'], [P, 10, 14, 'AC-DEFG-HK', 1], [E, 20, 34, 'ABC-DEFG-HJK', 1], [E, 35, 47, 'ABC-DEFG-HJK', 2]],
    b789: LAYOUTS['b789/lufthansa'], a35k: LAYOUTS['a35k/ba'],
  };
  function layout(type, livery) {
    const own = LAYOUTS[type + '/' + livery], sections = own || USUAL[type];
    return sections ? { own: !!own, sections } : null;
  }

  /* The cabin inside a body. Stations run back from the nose, like the aircraft's own spec. */
  function shell(spec) {
    const C = window.Aircraft.curve, top = C(spec.body.top), bottom = C(spec.body.bottom), half = C(spec.body.half), windows = spec.windows || [];
    const doors = (spec.doors || []).slice().sort((a, b) => a[0] - b[0]), wide = half(spec.length * 0.4) > 2.4;
    const first = doors[0], last = doors.length > 1 ? doors.at(-1) : [windows.at(-1).to + 0.4, 0.8, first[2], first[3]];
    const floor = first[2], cut = Math.max(floor + 1.32, Math.max(...windows.map(w => w.y1)) + 0.13);
    const width = (s, y) => { const c = (top(s) + bottom(s)) / 2, h = (top(s) - bottom(s)) / 2; return half(s) * Math.sqrt(Math.max(0, 1 - ((y - c) / h) ** 2)); };
    // A narrow body is one zone. A widebody has a zone between each pair of doors.
    const marks = wide ? doors.concat(doors.at(-1) === last ? [] : [last]) : [first, last];
    const zones = marks.slice(1).map((d, i) => [marks[i][0] + marks[i][1] + (i ? 0.7 : 1), d[0] - (i === marks.length - 2 ? 1.05 : 0.55)]);
    // The last row stops where the body gets too narrow for full-size seats.
    const end = zones.at(-1), enough = 0.88 * half((end[0] + end[1]) / 2);
    while (width(end[1], floor + 0.45) < enough) end[1] -= 0.05;
    // Toward the tail the belly rises through the floor, so the opening stops while there is still floor to see.
    let to = last[0] + last[1] + 0.25;
    while (to > zones.at(-1)[1] + 0.3 && width(to, floor) < 0.95) to -= 0.05;
    return { floor, cut, width, zones, marks, windows, from: first[0] - 0.3, to, top, bottom, half };
  }
  function plan(spec, given) {
    const S = shell(spec), seats = [], rows = [];
    S.zones.forEach(([start, end], zone) => {
      const sections = given.sections.filter(s => (s[4] || 0) === zone);
      const list = sections.map(([cls, a, b, letters, , missing = []]) => ({ cls, letters, numbers: Array.from({ length: b - a + 1 }, (_, i) => a + i).filter(n => !missing.includes(n)) }));
      const pitchOf = (sec) => /^A-/.test(sec.letters) && sec.letters.length > 4 ? 1.2 : CLASS[sec.cls].pitch;
      const gap = 0.35, need = list.reduce((n, sec) => n + sec.numbers.length * pitchOf(sec), 0) + gap * Math.max(0, list.length - 1);
      const k = Math.min(1.1, (end - start) / (need || 1));
      let s = start;
      for (const sec of list) {
        const pitch = pitchOf(sec) * k, C = CLASS[sec.cls], groups = sec.letters.split('-'), count = groups.join('').length, aisles = groups.length - 1;
        for (const row of sec.numbers) {
          const at = s + pitch * 0.55, room = 2 * (S.width(at + 0.3, S.floor + 0.45) - 0.12), w = Math.min(C.seat, (room - aisles * 0.32) / count), aisle = (room - count * w) / aisles;
          let z = -room / 2;   // the A seat is on the left, which is -z
          groups.forEach((g, i) => {
            [...g].forEach((letter, j) => {
              const window = (i === 0 && j === 0) || (i === aisles && j === g.length - 1), beside = (i > 0 && j === 0) || (i < aisles && j === g.length - 1);
              seats.push({ id: row + letter, row, letter, cls: sec.cls, place: window ? beside ? 'Window and aisle' : 'Window' : beside ? 'Aisle' : 'Middle', s: at, z: z + w / 2, w, k });
              z += w;
            });
            if (i < aisles) { rows.push({ row, s: at, z: z + aisle / 2 }); z += aisle; }
          });
          s += pitch;
        }
        s += gap * k;
      }
    });
    return { seats, rows, shell: S };
  }
  // Airlines letter a pair of seats as A B or A C, so a letter this layout lacks can still mean the seat in that place.
  const ALSO = { A: 'A', B: 'C', C: 'B', D: 'E', E: 'D', F: 'DC', H: 'J', J: 'HK', K: 'J' };
  function find(seats, text) {
    const m = /^\s*(?:seat\s*)?0*(\d{1,2})\s*-?\s*([a-hjk])\s*$/i.exec(text || '');
    if (!m) return null;
    const row = seats.filter(q => q.row === +m[1]), letter = m[2].toUpperCase();
    const exact = row.find(q => q.letter === letter);
    if (exact) return { seat: exact, id: exact.id };
    const near = [...(ALSO[letter] || '')].map(l => row.find(q => q.letter === l)).find(Boolean);
    return near ? { seat: near, id: +m[1] + letter } : { row: row.length > 0, id: +m[1] + letter };
  }

  /* The cabin as meshes, in the aircraft's own coordinates: x forward, y up, z to the right. */
  function build(THREE, spec, cabin, turned) {
    const { seats, rows, shell: S } = cabin, X = s => spec.origin - s, group = new THREE.Group(), made = [];
    const keep = (o) => { made.push(o); return o; };
    // The crown is off but the light is often low, so the cabin glows a little of its own.
    const mat = (color, extra = {}) => keep(new THREE.MeshStandardMaterial({ color, roughness: 0.85, emissive: color, emissiveIntensity: 0.3, side: THREE.DoubleSide, ...extra }));
    const add = (geometry, material, cast) => { const m = new THREE.Mesh(keep(geometry), material); m.castShadow = !!cast; m.receiveShadow = true; group.add(m); return m; };
    const strip = (list, across) => {   // a surface through rows of points along the cabin
      const position = [], uv = [], index = [], n = across + 1;
      list.forEach((row, i) => row.forEach((p, j) => { position.push(p[0], p[1], p[2]); uv.push(p[3] || 0, p[4] || 0); if (i && j) { const a = (i - 1) * n + j - 1, b = i * n + j - 1; index.push(a, b, a + 1, b, b + 1, a + 1); } }));
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
      return g;
    };
    const steps = Math.ceil((S.to - S.from) / 0.4), stations = Array.from({ length: steps + 1 }, (_, i) => S.from + (S.to - S.from) * i / steps);
    const wall = mat(0xe9e2d8), H = Math.max(...stations.map(s => S.width(s, S.floor)));
    for (const side of [-1, 1]) {
      add(strip(stations.map(s => Array.from({ length: 7 }, (_, j) => { const y = S.floor + (S.cut - S.floor) * j / 6; return [X(s), y, side * (S.width(s, y) - 0.07)]; })), 6), wall);
      add(strip(stations.map(s => [0.075, -0.015].map(d => [X(s), S.cut + 0.004, side * (S.width(s, S.cut) - d)])), 1), mat(0xf7f3ec));   // the cut edge
    }
    // The floor carries the row numbers, painted along the aisles.
    const L = S.to - S.from, canvas = document.createElement('canvas'), W = canvas.width = Math.min(4096, Math.round(L * 100)), D = canvas.height = Math.round(W * 2 * H / L), g = canvas.getContext('2d'), px = W / L;
    g.fillStyle = '#4b5061'; g.fillRect(0, 0, W, D);
    g.fillStyle = '#777a86'; for (const [s, w] of S.marks) g.fillRect(W - (s + w + 0.12 - S.from) * px, 0, (w + 0.24) * px, D);
    g.fillStyle = '#fff3e6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${Math.round(0.27 * px)}px "Hanken Grotesk", system-ui, sans-serif`;
    for (const r of rows) {
      g.save(); g.translate(W - (r.s - S.from) * px, (r.z + H) * px);
      if (turned) g.rotate(Math.PI / 2);   // upright when the nose points up the screen
      g.fillText(r.row, 0, 0); g.restore();
    }
    const map = keep(new THREE.CanvasTexture(canvas)); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    add(strip(stations.map(s => [-1, 1].map(side => { const z = side * (S.width(s, S.floor) - 0.05); return [X(s), S.floor, z, 1 - (s - S.from) / L, 1 - (z + H) / (2 * H)]; })), 1),
      keep(new THREE.MeshStandardMaterial({ map, roughness: 0.95, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.35, side: THREE.DoubleSide })));
    // A bulkhead closes the body at each end of the opening.
    for (const s of [S.from, S.to]) {
      const c = (S.top(s) + S.bottom(s)) / 2, h = (S.top(s) - S.bottom(s)) / 2 - 0.03, w = S.half(s) - 0.03, low = Math.asin(Math.max(-1, (S.floor - c) / h)), shape = new THREE.Shape();
      for (let i = 0; i <= 40; i++) { const a = low + (Math.PI - 2 * low) * i / 40; shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * w, c + Math.sin(a) * h); }
      const face = add(new THREE.ShapeGeometry(shape), wall); face.rotation.y = -Math.PI / 2; face.position.x = X(s);
      const door = add(new THREE.PlaneGeometry(0.62, Math.min(1.75, c + h - S.floor - 0.15)), mat(0xb9b3ab)); door.rotation.y = Math.PI / 2;
      door.position.set(X(s) + (s === S.from ? -0.02 : 0.02), S.floor + door.geometry.parameters.height / 2, 0);
    }
    // Galleys and lavatories, either side of the way to the doors.
    const block = mat(0xcfc8be);
    S.zones.forEach(([start, end], i) => {
      const spots = [[end + 0.15, i === S.zones.length - 1 ? Math.min(end + 0.95, S.to - 0.05) : end + 0.45]]; if (!i) spots.push([start - 0.85, start - 0.2]);
      for (const [a, b] of spots) for (const side of [-1, 1]) {
        const out = Math.min(S.width(a, S.floor), S.width(b, S.floor), S.width(a, S.cut), S.width(b, S.cut)) - 0.1, inner = 0.42, m = add(new THREE.BoxGeometry(b - a, S.cut - S.floor - 0.06, out - inner), block, true);
        m.position.set(X((a + b) / 2), (S.cut + S.floor) / 2 - 0.03, side * (out + inner) / 2);
      }
    });
    // Window glass along both walls.
    const panes = [];
    for (const row of S.windows) for (let s = row.from; s < row.to; s += row.pitch || 0.508) if (s > S.from && s < S.to) panes.push([s + (row.w || 0.23) / 2, row]);
    const glass = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(0.24, 0.34, 0.02)), mat(0xffc79a, { emissiveIntensity: 0.75, roughness: 0.3 }), panes.length * 2), M = new THREE.Matrix4(), Qn = new THREE.Quaternion(), V = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    panes.forEach(([s, row], i) => { for (const [k, side] of [[0, -1], [1, 1]]) { const y = (row.y0 + row.y1) / 2, lean = (S.width(s, row.y1) - S.width(s, row.y0)) / (row.y1 - row.y0); glass.setMatrixAt(i * 2 + k, M.compose(V.set(X(s), y, side * (S.width(s, y) - 0.085)), Qn.setFromAxisAngle(new THREE.Vector3(1, 0, 0), side * Math.atan(lean)), one)); } });
    group.add(glass);
    // One seat: a cushion, a leaning back and a headrest, cut from a side view and rounded.
    const side = new THREE.Shape();
    [[0.27, 0.3], [0.27, 0.45], [-0.16, 0.42], [-0.29, 1.14], [-0.4, 1.12], [-0.29, 0.3]].forEach(([x, y], i) => side[i ? 'lineTo' : 'moveTo'](x, y));
    const chair = keep(new THREE.ExtrudeGeometry(side, { depth: 0.84, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, steps: 1 }));
    chair.translate(0, 0, -0.42);
    const legs = keep(new THREE.BoxGeometry(0.4, 0.3, 0.5)); legs.translate(-0.02, 0.15, 0);
    const fabric = keep(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 })), frame = mat(0x34363f), n = seats.length;
    // Instance colors reach only the base color, so carry them into the glow too.
    fabric.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.3;'); };
    const chairs = new THREE.InstancedMesh(chair, fabric, n), feet = new THREE.InstancedMesh(legs, frame, n), scale = new THREE.Vector3();
    seats.forEach((q, i) => {
      const deep = CLASS[q.cls].deep;
      M.compose(V.set(X(q.s), S.floor, q.z), Qn.identity(), scale.set(deep, 1, q.w * 0.94 / 0.9));
      chairs.setMatrixAt(i, M); feet.setMatrixAt(i, M); chairs.setColorAt(i, new THREE.Color(CLASS[q.cls].color));
    });
    chairs.castShadow = chairs.receiveShadow = true;
    group.add(chairs, feet);
    return { group, chairs, dispose() { chairs.dispose(); feet.dispose(); glass.dispose(); made.forEach(o => o.dispose()); } };
  }

  /* Opens one aircraft at a time. The body keeps its own mesh: planes in its material leave out the crown, and a copy
     of the crown lifts away and fades. Nothing about the aircraft changes, so closing it puts everything back. */
  function viewer({ THREE, renderer, requestDraw, still }) {
    let open = null, leaving = [];
    const local = (S, spec) => {
      const X = s => spec.origin - s, z = Math.max(S.half((S.from + S.to) / 2), S.half(S.from)) + 0.15;
      return [[0, -1, 0, S.cut], [1, 0, 0, -X(S.from)], [-1, 0, 0, X(S.to)], [0, 0, 1, -z], [0, 0, -1, -z]];
    };
    // Five planes round the crown, each facing out. The body loses what is behind all of them; the lid keeps only that.
    function planes(rows, flip) { const k = flip ? -1 : 1; return rows.map(([a, b, c, d]) => { return { base: new THREE.Plane(new THREE.Vector3(a * k, b * k, c * k), d * k), now: new THREE.Plane() }; }); }
    function place(list, matrix) { for (const p of list) p.now.copy(p.base).applyMatrix4(matrix); }
    function restore(o) {
      for (const [m, was] of o.materials) { Object.assign(m, was); m.needsUpdate = true; }
      o.lid.traverse(m => m.material?.dispose());
      o.group.remove(o.lid, o.cabin.group); o.cabin.dispose();
      renderer.shadowMap.needsUpdate = true;
    }
    const api = {
      get current() { return open; },
      open(group, spec, given, turned) {
        api.close(true);
        renderer.localClippingEnabled = true;
        const cabin = plan(spec, given), S = cabin.shell, rows = local(S, spec), hole = planes(rows), rim = planes(rows, true), materials = new Map(), lid = new THREE.Group(), meshes = [];
        group.updateMatrixWorld(true);
        const inverse = group.matrixWorld.clone().invert();
        group.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.visible) meshes.push(o); });
        for (const o of meshes) for (const m of [o.material].flat()) if (!materials.has(m)) {
          materials.set(m, { clippingPlanes: m.clippingPlanes, clipIntersection: m.clipIntersection, clipShadows: m.clipShadows });
          const top = m.clone();
          top.onBeforeCompile = m.onBeforeCompile; top.customProgramCacheKey = m.customProgramCacheKey;
          Object.assign(top, { clippingPlanes: rim.map(p => p.now), clipIntersection: false, transparent: true });
          Object.assign(m, { clippingPlanes: hole.map(p => p.now), clipIntersection: true, clipShadows: true });
          m.needsUpdate = true;
          const piece = new THREE.Mesh(o.geometry, top);
          piece.matrixAutoUpdate = false; piece.matrix.multiplyMatrices(inverse, o.matrixWorld);
          lid.add(piece);
        }
        const built = build(THREE, spec, cabin, turned);
        group.add(built.group, lid);
        open = { group, spec, given, ...cabin, cabin: built, lid, hole, rim, materials: [...materials], t: still ? 1 : 0, chosen: null, to: 1 };
        renderer.shadowMap.needsUpdate = true;
        api.update(0); requestDraw();
        return open;
      },
      close(now) {
        if (!open) return;
        const o = open; open = null;
        if (now || still || !o.group.parent) restore(o); else { o.to = 0; leaving.push(o); }
        requestDraw();
      },
      /** Each frame: carry the cut with the aircraft, and move the crown. True while the crown is moving. */
      update(dt) {
        let moving = false;
        for (const o of [...leaving, open].filter(Boolean)) {
          o.t = o.to ? Math.min(1, o.t + dt / 0.9) : Math.max(0, o.t - dt / 0.6);
          const e = o.t * o.t * (3 - 2 * o.t), lift = e * 5;
          o.lid.visible = o.t < 1; o.lid.position.y = lift;
          o.group.updateMatrixWorld(true);
          place(o.hole, o.group.matrixWorld);
          place(o.rim, o.group.matrixWorld.clone().multiply(new THREE.Matrix4().makeTranslation(0, lift, 0)));
          o.lid.traverse(m => { if (m.material) m.material.opacity = 1 - e; });
          if (o.t !== o.to) moving = true;
          else if (!o.to) { restore(o); leaving = leaving.filter(q => q !== o); }
        }
        return moving;
      },
      choose(seat) {
        if (!open) return;
        const color = new THREE.Color();
        open.seats.forEach((q, i) => open.cabin.chairs.setColorAt(i, color.set(q === seat ? 0xff5a1f : CLASS[q.cls].color)));
        open.cabin.chairs.instanceColor.needsUpdate = true;
        open.chosen = seat; requestDraw();
      },
      /** The seat under a ray, the cabin around it (true) when it falls between seats, or null outside the opening.
          With slack, in meters, the nearest seat to a ray that passes close by. */
      at(ray, slack = 0) {
        if (!open) return null;
        const inverse = open.group.matrixWorld.clone().invert(), r = ray.clone().applyMatrix4(inverse), S = open.shell, y = S.floor + 0.62;
        const p = r.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), new THREE.Vector3());
        if (!p) return null;
        const s = open.spec.origin - p.x;
        if (s < S.from - slack || s > S.to + slack || Math.abs(p.z) > S.half(s) + 0.2 + slack) return null;
        let best = null, d = slack ? Infinity : 0.55;
        for (const q of open.seats) { const e = Math.hypot((q.s - s) * 0.8, q.z - p.z); if (e < d) { d = e; best = q; } }
        return best || true;
      },
      /** Where a seat is in the scene, a little above its headrest. */
      point(seat, up = 1.25) { return open && new THREE.Vector3(open.spec.origin - seat.s, open.shell.floor + up, seat.z).applyMatrix4(open.group.matrixWorld); },
      deck() { return open ? open.group.localToWorld(new THREE.Vector3(0, open.shell.floor, 0)).y : null; },
    };
    return api;
  }
  AUS.seating = { layout, plan, find, viewer, CLASS };
})();
