/* The airport kit: what every piece of the airport shares.

   Coordinates: meters from the anchor in data.js (just off the east end of the terminal). +x is east, +z is
   south, so north is -z. +y is up and the ground is y = 0. One unit is one meter, everywhere.

   A PIECE is one file in pieces/ that registers itself:

       AUS.pieces.runway = {
         label: 'Runway 18L end',
         build(ctx) { ...add meshes to ctx.group...; return { update(dt, time) {} }; }   // update is optional
       };

   ctx gives: THREE, group (this piece's own THREE.Group, already in the scene), data (AUS.data), kit (below),
   park (aircraft parked at gates), gates (every gate with its bridge), sun (unit vector toward the sun), scene.

   GROUND LAYERS. Everything flat on the ground sits on one of these so nothing flickers:
       kit.LAYER.grass 0, pavement 1, patch 2 (repairs, stains, joints drawn as geometry), paint 3, paintTop 4
   Use kit.flat / kit.ribbon / kit.decal with a layer; they set the height and the depth offset for you.
   Whoever makes pavement (the ground piece) uses pavement; whoever paints on it uses paint. Never put your own
   flat geometry at y = 0 by hand.

   THE KIT
     kit.LAYER, kit.y(layer)                      layer heights (a few millimeters apart)
     kit.canvasTexture(w, h, draw, opts)          a texture painted with the 2D canvas API. opts: repeat [u, v],
                                                  srgb (default true)
     kit.surface(color or texture, layer, opts)   a material for flat ground on a layer (handles depth offset)
     kit.flat(points, layer, material, opts)      a flat polygon. points are [x, z]. UVs are in meters divided
                                                  by opts.uv (default 1), so a texture with repeat [1, 1] tiles
                                                  every opts.uv meters. opts.holes: [[[x, z]...]]
     kit.ribbon(points, width, layer, material, opts)   a strip along a line, mitered at corners. UV: u across
                                                  (0..1), v along, in meters divided by opts.uv.
                                                  opts.dash [on, off] makes a dashed line (meters)
     kit.fillet(points, radius, step)             rounds a polyline's corners; returns more points
     kit.resample(points, step)                   points every `step` meters along a line
     kit.offset(points, d)                        the line d meters to the left (d < 0: right) of a line
     kit.extrude(points, height, y0, material)    a prism standing on a polygon
     kit.groundText(text, x, z, height, rot, color, opts)   painted lettering on the ground; rot in radians,
                                                  0 reads from the south (top of the letters to the north)
     kit.instances(geometry, material, list)      one InstancedMesh from [{ x, y, z, ry, sx, sy, sz }]
     kit.mesh(geometry, material, parent)         a mesh that casts and receives shadows
     kit.rand(seed)                               a repeatable random number generator
     kit.dist, kit.segDist, kit.inside(point, polygon), kit.length(points), kit.at(points, d) -> { p, dir }
     kit.fromAerial(px, py)                       a pixel of ref/aerial.jpg (3584 x 2560) as [x, z]
     kit.toAerial(x, z)                           the reverse
     kit.fromLatLon(lat, lon)                     as [x, z]
     kit.mats                                     a few shared materials: glass, steel, white, dark, rubber,
                                                  yellow, concrete

   PARKED AIRCRAFT. ctx.park is a list of { gate, type, livery, spec, pos [x, y, z], rotY, nose [x, z],
   dir [x, z] (unit, the way the nose points), length, span, door: { p [x, y, z] (center of the sill of the
   forward left door), top (height of the door's top edge), width, out [x, z] (unit, pointing away from the
   body) }, bridge: { gateEnd [x, z], doorEnd [x, z] } }.
   ctx.gates is every gate in the slice: { ref, p [x, z], bridge (or null), parked (an entry of park, or null) }.
   AUS.plan (below) says which aircraft is at which gate. Pieces must not change it. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.pieces = AUS.pieces || {};
  const D = AUS.data;

  /* Which aircraft is at which gate, and on which of the map's stand lines (index into data.stands). The A350
     takes the long stand off the east end, so the gates either side of it are left empty, as they would be. */
  AUS.plan = [
    { gate: '2', stand: 5, type: 'a35k', livery: 'ba' },
    { gate: '3', stand: 19, type: 'b738', livery: 'delta' },
    { gate: '5', stand: 6, type: 'a321', livery: 'american' },
    { gate: '6', stand: 16, type: 'b38m', livery: 'southwest' },
    { gate: '7', stand: 14, type: 'e175', livery: 'delta' },
    { gate: '8', stand: 10, type: 'b737', livery: 'southwest' },
    { gate: '9', stand: 13, type: 'a319', livery: 'american' },
    { gate: '10', stand: 11, type: 'b738', livery: 'southwest' },
    { gate: '11', stand: 15, type: 'crj7', livery: 'american' },
    { gate: '12', stand: 1, type: 'a223', livery: 'delta' },
    { gate: '14', stand: 3, type: 'b739', livery: 'delta' },
    { gate: '15', stand: 4, type: 'a320', livery: 'american' },
    /* Phase 2: the west gates. No stand index: the stand line is found from the jet bridge (AUS.field). Gates 13,
       27, 33 and 35 to 37 have no bridge on the map and are left empty, as are 20 and 30. */
    { gate: '16', type: 'b738', livery: 'southwest' }, { gate: '17', type: 'b38m', livery: 'southwest' },
    { gate: '18', type: 'b737', livery: 'southwest' }, { gate: '19', type: 'a321', livery: 'american' },
    { gate: '21', type: 'b738', livery: 'delta' }, { gate: '22', type: 'b38m', livery: 'southwest' },
    { gate: '23', type: 'e175', livery: 'delta' }, { gate: '24', type: 'a320', livery: 'house' },
    { gate: '25', type: 'b739', livery: 'delta' }, { gate: '26', type: 'b738', livery: 'southwest' },
    { gate: '28', type: 'a319', livery: 'american' }, { gate: '29', type: 'crj9', livery: 'american' },
    { gate: '31', type: 'b39m', livery: 'house' }, { gate: '32', type: 'b789', livery: 'lufthansa' },
    { gate: '34', type: 'b772', livery: 'klm' },
    /* Away from the gates: a stand line (index into AUS.field.stands; the nose goes to the end nearer a building)
       or a single stand point (AUS.field.standPoints; the nose points at the nearest building). */
    { standLine: 48, type: 'b763f', livery: 'primeair' }, { standLine: 50, type: 'b763f', livery: 'primeair' },
    { standLine: 52, type: 'b763f', livery: 'house' }, { standLine: 59, type: 'c208', livery: 'fedex' },
    { standLine: 60, type: 'c208', livery: 'fedex' },
    { standLine: 1, type: 'b738', livery: 'southwest' }, { standLine: 5, type: 'b38m', livery: 'southwest' },
    { standPoint: 4, type: 'bizjet', livery: 'white' }, { standPoint: 21, type: 'bizjet', livery: 'white' },
    { standPoint: 40, type: 'bizjet', livery: 'house' }, { standPoint: 70, type: 'bizjet', livery: 'white' },
  ];
  /* Aircraft away from the gates: [type, livery, x, z, heading in degrees clockwise from north] */
  AUS.moving = [
    // type, livery, x, z, heading (clockwise from north), and what the aircraft card says it is doing
    ['b38m', 'southwest', 440, -214, 180, 'Lined up on runway 18L'],
    ['a320', 'delta', 358, -104, 0, 'Holding short of runway 18L'],      // at the bars at the end of the parallel taxiway
    ['e175', 'delta', 262, 60, 0, 'Taxiing north past the east gates'],
    ['b789', 'lufthansa', -1560, 1200, 180, 'Rolling on runway 18R'],
    ['a321', 'american', -1350, -820, 180, 'Taxiing on the west parallel taxiway']
  ];

  const AERIAL = { w: 3584, h: 2560, west: -97.66571044921875, east: -97.65609741210938, north: 30.205674240705857, south: 30.199739899804577 };
  const A = D.anchor;
  const fromLatLon = (lat, lon) => [(lon - A.lon) * A.mPerDegLon, -(lat - A.lat) * A.mPerDegLat];
  const fromAerial = (px, py) => fromLatLon(AERIAL.north + (AERIAL.south - AERIAL.north) * (py / AERIAL.h), AERIAL.west + (AERIAL.east - AERIAL.west) * (px / AERIAL.w));
  const toAerial = (x, z) => [((A.lon + x / A.mPerDegLon - AERIAL.west) / (AERIAL.east - AERIAL.west)) * AERIAL.w, ((A.lat - z / A.mPerDegLat - AERIAL.north) / (AERIAL.south - AERIAL.north)) * AERIAL.h];
  /* Aerial images on disk, by name: { w, h, west, east, north, south }. 'aerial' is the phase 1 slice (zoom 19),
     'field' the whole airport (zoom 17). tools/fetch-aerial.py makes more; register them with AUS.addAerial. */
  AUS.aerials = { aerial: AERIAL, field: { w: 5632, h: 7424, west: -97.69317626953125, east: -97.63275146484375, north: 30.22822147272594, south: 30.15937689635618 } };
  AUS.addAerial = (name, info) => { AUS.aerials[name] = info; };
  const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  const unmerc = (y) => (360 / Math.PI) * Math.atan(Math.exp(y)) - 90;
  /** A pixel of a named aerial image as [x, z] meters, with the Mercator projection the tiles use. */
  const fromImage = (name, px, py) => { const a = AUS.aerials[name], yN = merc(a.north), yS = merc(a.south); return fromLatLon(unmerc(yN + (yS - yN) * (py / a.h)), a.west + (a.east - a.west) * (px / a.w)); };
  const toImage = (name, x, z) => { const a = AUS.aerials[name], lat = A.lat - z / A.mPerDegLat, lon = A.lon + x / A.mPerDegLon, yN = merc(a.north), yS = merc(a.south); return [((lon - a.west) / (a.east - a.west)) * a.w, ((merc(lat) - yN) / (yS - yN)) * a.h]; };
  AUS.aerial = Object.assign({ x0: fromAerial(0, 0)[0], z0: fromAerial(0, 0)[1], x1: fromAerial(AERIAL.w, AERIAL.h)[0], z1: fromAerial(AERIAL.w, AERIAL.h)[1] }, AERIAL);

  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const segDist = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz); };
  const inside = (pt, poly) => { let hit = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < ((b[0] - a[0]) * (pt[1] - a[1])) / (b[1] - a[1]) + a[0]) hit = !hit; } return hit; };
  const length = (pts) => pts.reduce((s, p, i) => (i ? s + dist(p, pts[i - 1]) : 0), 0);
  const at = (pts, d) => {
    for (let i = 1; i < pts.length; i++) {
      const L = dist(pts[i], pts[i - 1]);
      if (d <= L || i === pts.length - 1) { const t = L ? d / L : 0, dir = [(pts[i][0] - pts[i - 1][0]) / (L || 1), (pts[i][1] - pts[i - 1][1]) / (L || 1)]; return { p: [pts[i - 1][0] + dir[0] * L * t, pts[i - 1][1] + dir[1] * L * t], dir }; }
      d -= L;
    }
    return { p: pts[0], dir: [1, 0] };
  };
  const resample = (pts, step) => { const L = length(pts), n = Math.max(1, Math.round(L / step)), out = []; for (let i = 0; i <= n; i++) out.push(at(pts, (L * i) / n).p); return out; };
  const fillet = (pts, radius, step = 2) => {
    if (pts.length < 3) return pts.slice();
    const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1], b = pts[i], c = pts[i + 1], la = dist(a, b), lc = dist(b, c);
      const r = Math.min(radius, la / 2, lc / 2);
      if (r < 0.01) { out.push(b); continue; }
      const p0 = [b[0] + ((a[0] - b[0]) / la) * r, b[1] + ((a[1] - b[1]) / la) * r], p2 = [b[0] + ((c[0] - b[0]) / lc) * r, b[1] + ((c[1] - b[1]) / lc) * r];
      const n = Math.max(2, Math.ceil(dist(p0, p2) / step));
      for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; out.push([u * u * p0[0] + 2 * u * t * b[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * b[1] + t * t * p2[1]]); }
    }
    out.push(pts[pts.length - 1]);
    return out;
  };
  const normals = (pts, closed) => pts.map((p, i) => {
    const a = pts[i - 1] || (closed ? pts[pts.length - 1] : null), b = pts[i + 1] || (closed ? pts[0] : null);
    const d1 = a ? [p[0] - a[0], p[1] - a[1]] : null, d2 = b ? [b[0] - p[0], b[1] - p[1]] : null;
    const u1 = d1 && [d1[0] / (Math.hypot(...d1) || 1), d1[1] / (Math.hypot(...d1) || 1)], u2 = d2 && [d2[0] / (Math.hypot(...d2) || 1), d2[1] / (Math.hypot(...d2) || 1)];
    const t = u1 && u2 ? [u1[0] + u2[0], u1[1] + u2[1]] : u1 || u2, tl = Math.hypot(...t) || 1, tx = t[0] / tl, tz = t[1] / tl;
    const miter = u1 && u2 ? 1 / Math.max(0.35, Math.sqrt((1 + u1[0] * u2[0] + u1[1] * u2[1]) / 2)) : 1;
    return [tz * miter, -tx * miter];   // to the left of the direction of travel, seen from above with north up
  });
  const offset = (pts, d, closed) => { const n = normals(pts, closed); return pts.map((p, i) => [p[0] + n[i][0] * d, p[1] + n[i][1] * d]); };
  const rand = (seed = 1) => { let s = seed % 2147483647 || 1; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; };

  AUS.makeKit = function (THREE) {
    const LAYER = { grass: 0, pavement: 1, patch: 2, paint: 3, paintTop: 4 };
    const y = (layer) => layer * 0.012;
    function canvasTexture(w, h, draw, opts = {}) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      draw(c.getContext('2d', { willReadFrequently: opts.readback !== false }), w, h);
      const t = new THREE.CanvasTexture(c);
      if (opts.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
      return t;
    }
    /** A material for something flat on the ground. Higher layers win without flicker. */
    function surface(colorOrMap, layer, opts = {}) {
      const isMap = colorOrMap && colorOrMap.isTexture;
      return new THREE.MeshStandardMaterial(Object.assign({
        color: isMap ? 0xffffff : colorOrMap, map: isMap ? colorOrMap : null, roughness: 0.92, metalness: 0,
        polygonOffset: true, polygonOffsetFactor: -layer * 2, polygonOffsetUnits: -layer * 2,
        transparent: layer >= LAYER.patch, depthWrite: layer < LAYER.patch,
      }, opts));
    }
    function mesh(geometry, material, parent) {
      const m = new THREE.Mesh(geometry, material);
      m.castShadow = true; m.receiveShadow = true;
      if (parent) parent.add(m);
      return m;
    }
    function flat(points, layer, material, opts = {}) {
      const sh = new THREE.Shape(points.map((p) => new THREE.Vector2(p[0], -p[1])));
      for (const h of opts.holes || []) sh.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], -p[1]))));
      const g = new THREE.ShapeGeometry(sh);
      const uvs = g.attributes.uv, pos = g.attributes.position, k = opts.uv || 1;
      for (let i = 0; i < pos.count; i++) uvs.setXY(i, pos.getX(i) / k, pos.getY(i) / k);
      g.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(g, material);
      m.position.y = y(layer); m.receiveShadow = true; m.renderOrder = layer;
      return m;
    }
    function ribbon(points, width, layer, material, opts = {}) {
      if (opts.dash) {
        const g = new THREE.Group(), L = length(points), [on, off] = opts.dash;
        for (let d = opts.dashStart || 0; d < L; d += on + off) {
          const seg = [];
          for (let e = d; e < Math.min(L, d + on); e += Math.max(0.5, on / 6)) seg.push(at(points, e).p);
          seg.push(at(points, Math.min(L, d + on)).p);
          if (seg.length > 1) g.add(ribbon(seg, width, layer, material, Object.assign({}, opts, { dash: null })));
        }
        return g;
      }
      const n = normals(points, opts.closed), pos = [], uv = [], idx = [], k = opts.uv || 1;
      let run = 0;
      const count = points.length + (opts.closed ? 1 : 0);
      for (let i = 0; i < count; i++) {
        const j = i % points.length, p = points[j];
        if (i) run += dist(p, points[(i - 1) % points.length]);
        pos.push(p[0] + (n[j][0] * width) / 2, 0, p[1] + (n[j][1] * width) / 2, p[0] - (n[j][0] * width) / 2, 0, p[1] - (n[j][1] * width) / 2);
        uv.push(0, run / k, 1, run / k);
        if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      const nr = g.attributes.normal;
      for (let i = 0; i < nr.count; i++) nr.setXYZ(i, 0, 1, 0);
      const m = new THREE.Mesh(g, material);
      m.material.side = THREE.DoubleSide;
      m.position.y = y(layer); m.receiveShadow = true; m.renderOrder = layer;
      return m;
    }
    function extrude(points, height, y0, material) {
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map((p) => new THREE.Vector2(p[0], -p[1]))), { depth: height, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      const m = mesh(g, material);
      m.position.y = y0 || 0;
      return m;
    }
    function groundText(text, x, z, height, rot, color, opts = {}) {
      const px = 128, font = `${opts.weight || 700} ${px}px ${opts.font || '"Helvetica Neue", Helvetica, Arial, sans-serif'}`;
      const probe = document.createElement('canvas').getContext('2d');
      probe.font = font;
      const w = Math.ceil(probe.measureText(text).width) + 16;
      const tex = canvasTexture(w, px + 24, (g) => { g.font = font; g.fillStyle = color; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(text, w / 2, (px + 24) / 2 + 4); });
      const hM = height * ((px + 24) / (px * 0.72)), wM = hM * (w / (px + 24)) * (opts.stretch || 1);
      const geo = new THREE.PlaneGeometry(wM, hM);
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, surface(tex, opts.layer || LAYER.paint, { transparent: true }));
      m.position.set(x, y(opts.layer || LAYER.paint), z); m.rotation.y = rot || 0; m.receiveShadow = true; m.renderOrder = opts.layer || LAYER.paint;
      return m;
    }
    function instances(geometry, material, list) {
      const im = new THREE.InstancedMesh(geometry, material, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
      list.forEach((o, i) => im.setMatrixAt(i, m4.compose(p.set(o.x || 0, o.y || 0, o.z || 0), q.setFromEuler(e.set(o.rx || 0, o.ry || 0, o.rz || 0)), s.set(o.sx || 1, o.sy || 1, o.sz || 1))));
      im.castShadow = true; im.receiveShadow = true;
      return im;
    }
    const mats = {
      glass: new THREE.MeshPhysicalMaterial({ color: 0x2b3d4c, roughness: 0.08, metalness: 0.6, envMapIntensity: 1.6 }),
      steel: new THREE.MeshStandardMaterial({ color: 0xb9bec4, roughness: 0.35, metalness: 0.85 }),
      white: new THREE.MeshStandardMaterial({ color: 0xeeece8, roughness: 0.6, metalness: 0 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x1b1e23, roughness: 0.7, metalness: 0.2 }),
      rubber: new THREE.MeshStandardMaterial({ color: 0x151617, roughness: 0.9, metalness: 0 }),
      yellow: new THREE.MeshStandardMaterial({ color: 0xe8b521, roughness: 0.7, metalness: 0 }),
      concrete: new THREE.MeshStandardMaterial({ color: 0xa8a39b, roughness: 0.95, metalness: 0 }),
    };
    return { LAYER, y, canvasTexture, surface, mesh, flat, ribbon, fillet, resample, offset, extrude, groundText, instances, rand, dist, segDist, inside, length, at, fromAerial, toAerial, fromImage, toImage, fromLatLon, mats };
  };

  /* Park the planned aircraft. At a gate, each stands on its stand line with its forward left door at the jet
     bridge. Gates, bridges and stands come from AUS.field (the whole airport) when it is loaded, else from the
     slice. Rows with a numeric `stand` index the slice's own stand lines, as phase 1 measured them. */
  AUS.computePark = function (FLEET, Aircraft) {
    const F = AUS.field || null, S = F || D;
    const T = F ? F.buildings.find((x) => x.aeroway === 'terminal').p : D.terminal[0];
    const polyDist = (p) => Math.min(...T.map((a, i) => segDist(p, a, T[(i + 1) % T.length])));
    const gates = (F ? F.gates : D.gates.filter((g) => g.p[0] >= D.bounds.x0 - 20)).map((g) => ({ ref: g.ref, p: g.p, bridge: null, parked: null }));
    for (const b of S.bridges) {
      const end = b[b.length - 1], g = gates.slice().sort((p, q) => dist(p.p, end) - dist(q.p, end))[0];
      if (g && dist(g.p, end) < 6) g.bridge = { gateEnd: end, doorEnd: b[0], path: b.slice().reverse() };
    }
    // the stand line a bridge serves: the door end lies along it and within a few meters of its side
    const lineFor = (bridge) => {
      let best = null;
      for (const st of S.stands) {
        const a = st.p[0], b = st.p[st.p.length - 1], n = polyDist(a) < polyDist(b) ? a : b, t = n === a ? b : a, L = dist(n, t), u = [(n[0] - t[0]) / L, (n[1] - t[1]) / L];
        const along = (bridge.doorEnd[0] - t[0]) * u[0] + (bridge.doorEnd[1] - t[1]) * u[1], perp = (bridge.doorEnd[0] - t[0]) * -u[1] + (bridge.doorEnd[1] - t[1]) * u[0];
        if (along > 0 && along < L + 15 && Math.abs(perp) < 14 && (!best || Math.abs(perp) < best.perp)) best = { st, perp: Math.abs(perp) };
      }
      return best && best.st;
    };
    const buildingDist = (p) => { let m = Infinity; if (F) for (const bl of F.buildings) { const c = bl.p[0]; if (Math.abs(c[0] - p[0]) > 400 || Math.abs(c[1] - p[1]) > 400) continue; for (let i = 0; i < bl.p.length; i++) m = Math.min(m, segDist(p, bl.p[i], bl.p[(i + 1) % bl.p.length])); } return m; };
    const nearestBuilding = (p) => { let m = Infinity, at = null; if (F) for (const bl of F.buildings) { const c = bl.p.reduce((s, q) => [s[0] + q[0] / bl.p.length, s[1] + q[1] / bl.p.length], [0, 0]); const d = dist(c, p); if (d < m && d > 15) { m = d; at = c; } } return at; };
    const entryFor = (row, spec, nose, u, extra) => {
      const origin = [nose[0] - u[0] * spec.origin, nose[1] - u[1] * spec.origin];
      const door = (spec.doors && spec.doors[0]) || [3, 0.8, -0.5, 1.2], ds = door[0] + door[1] / 2, half = Aircraft.curve(spec.body.half)(ds), left = [u[1], -u[0]];   // freighters have no passenger door
      return Object.assign({
        gate: row.gate || null, type: row.type, livery: row.livery, spec, nose, dir: u, rotY: -Math.atan2(u[1], u[0]),
        pos: [origin[0], -spec.ground, origin[1]],
        length: spec.length, span: 2 * Math.max(...spec.wing.stations.map((w) => w.z)),
        door: { p: [nose[0] - u[0] * ds + left[0] * half, door[2] - spec.ground, nose[1] - u[1] * ds + left[1] * half], top: door[3] - spec.ground, width: door[1], out: left },
        bridge: null,
      }, extra || {});
    };
    const park = [];
    for (const row of AUS.plan) {
      const spec = FLEET[row.type];
      if (!spec) continue;
      if (row.gate) {
        const gate = gates.find((g) => g.ref === row.gate);
        if (!gate || !gate.bridge) continue;
        const st = typeof row.stand === 'number' ? D.stands[row.stand] : lineFor(gate.bridge);
        if (!st) continue;
        const a = st.p[0], b = st.p[st.p.length - 1], lineNose = polyDist(a) < polyDist(b) ? a : b, tail = lineNose === a ? b : a;
        const L = dist(lineNose, tail), u = [(lineNose[0] - tail[0]) / L, (lineNose[1] - tail[1]) / L];
        const door = spec.doors[0], ds = door[0] + door[1] / 2;
        const along = (gate.bridge.doorEnd[0] - tail[0]) * u[0] + (gate.bridge.doorEnd[1] - tail[1]) * u[1];
        const noseD = along + ds, nose = [tail[0] + u[0] * noseD, tail[1] + u[1] * noseD];
        const entry = entryFor(row, spec, nose, u, { bridge: gate.bridge });
        gate.parked = entry;
        park.push(entry);
      } else if (F && typeof row.standLine === 'number' && F.stands[row.standLine]) {
        const st = F.stands[row.standLine], a = st.p[0], b = st.p[st.p.length - 1];
        const n = buildingDist(a) < buildingDist(b) ? a : b, t = n === a ? b : a, L = dist(n, t), u = [(n[0] - t[0]) / L, (n[1] - t[1]) / L];
        park.push(entryFor(row, spec, [n[0] - u[0] * 4, n[1] - u[1] * 4], u, { stand: row.standLine }));
      } else if (F && typeof row.standPoint === 'number' && F.standPoints[row.standPoint]) {
        const c = F.standPoints[row.standPoint].p, to = nearestBuilding(c) || [c[0], c[1] - 1], L = dist(to, c) || 1, u = [(to[0] - c[0]) / L, (to[1] - c[1]) / L];
        park.push(entryFor(row, spec, [c[0] + u[0] * spec.length * 0.45, c[1] + u[1] * spec.length * 0.45], u, { standPoint: row.standPoint }));
      }
    }
    return { park, gates };
  };

  /* Who owns which ground. Every standing thing and every surface belongs to exactly one zone:
       'slice'     the phase 1 rectangle (data.bounds). Finished; built by the phase 1 pieces.
       'landside'  north of the terminal up to State Highway 71: garages, rental cars, hotels, the loop roads.
       'airside'   the rest of the airport property (AUS.field.aerodrome): runways, taxiways, aprons, cargo,
                   private aviation, the tower and every other building inside the fence.
       'outside'   everything beyond the airport, out to the horizon.
     The terminal building and the jet bridges are owned by their own pieces wherever they stand. */
  AUS.zones = {
    landside: [[-900, -60], [-900, -1250], [-400, -1500], [450, -1500], [450, -60]],
  };
  AUS.zoneOf = (x, z) => {
    const b = D.bounds, F = AUS.field;
    if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) return 'slice';
    if (inside([x, z], AUS.zones.landside)) return 'landside';
    if (F && F.aerodrome.some((r) => inside([x, z], r))) return 'airside';
    return 'outside';
  };

  AUS.util = { dist, segDist, inside, length, at, resample, fillet, offset, rand, fromAerial, toAerial, fromImage, toImage, fromLatLon };
})();
