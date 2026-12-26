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

  /* THE LOOK: the light, the air and the grade, in one place. index.html reads the sun, the sky, the haze and the
     tone curve from it; ground.js reads the grass. 'd' is the look; ?look=a|b|c|now picks another, for comparing
     ('now' is the first, hazier look the others were judged against).
       tone 'aces' is three.js's filmic curve, which mutes color; 'neutral' keeps hues true (the Khronos PBR
       neutral curve), then vib lifts the muted colors more than the already vivid ones, sat lifts all of them,
       and contrast is a gentle S-curve. grass: [r, g, g by tone, b, b by tone] multipliers on the tone the
       photograph gives each patch of grass. */
  AUS.LOOKS = {
    now: { name: 'The first look', tone: 'aces', exposure: 1.0, vib: 0, sat: 1, contrast: 0,
      sunElev: 18, sun: '#ffcb9a', sunInt: 3.4, hemiSky: '#bcd2f2', hemiGround: '#c8a596', hemiInt: 0.75, fog: '#f2c4a6', fogMax: 0.00055,
      sky: [[90, '#4a74ab'], [40, '#779dca'], [16, '#a3bcda'], [7, '#cdd2de'], [2.5, '#efd0bf'], [0, '#f2c4a6'], [-3, '#d9a98f'], [-25, '#9d8478'], [-90, '#7c6c66']],
      cloud: '255,226,208,0.34', glow: [[520, '255,170,110,0.34'], [200, '255,205,150,0.55'], [52, '255,240,214,0.95']], grass: [1.1, 1.08, -0.06, 0.7, 0.07] },
    a: { name: 'Golden hour, clear air', tone: 'neutral', exposure: 1.25, vib: 0.25, sat: 1.05, contrast: 0.12,
      sunElev: 20, sun: '#ffd9b0', sunInt: 3.3, hemiSky: '#c9d8f2', hemiGround: '#b9a488', hemiInt: 1.05, fog: '#f0d2bd', fogMax: 0.00026,
      sky: [[90, '#2f5f9e'], [45, '#4f86c6'], [20, '#86b1dc'], [9, '#c3d3e2'], [3, '#f3d6bd'], [0, '#f6c9a2'], [-3, '#d9ab8c'], [-25, '#9a8576'], [-90, '#77695f']],
      cloud: '255,232,214,0.4', glow: [[520, '255,176,116,0.32'], [200, '255,208,156,0.55'], [52, '255,242,218,0.95']], grass: [1.32, 1.42, -0.1, 0.62, 0.1], grassFlat: 0.3 },
    b: { name: 'Late afternoon, blue sky', tone: 'neutral', exposure: 1.2, vib: 0.3, sat: 1.08, contrast: 0.1,
      sunElev: 34, sun: '#fff0dc', sunInt: 3.3, hemiSky: '#c3d6f5', hemiGround: '#b5ab95', hemiInt: 1.1, fog: '#dfe6ee', fogMax: 0.0002,
      sky: [[90, '#2a62ad'], [50, '#3f7fca'], [25, '#6ea5de'], [10, '#a9c9e8'], [3, '#d7e3ee'], [0, '#e4e6e6'], [-3, '#c5c4bb'], [-25, '#8f8f86'], [-90, '#6f6f69']],
      cloud: '255,255,255,0.5', glow: [[420, '255,236,200,0.22'], [160, '255,244,220,0.5'], [46, '255,252,240,0.95']], grass: [1.18, 1.4, -0.06, 0.6, 0.08], grassFlat: 0.3 },
    c: { name: 'Sunset, richer', tone: 'neutral', exposure: 1.25, vib: 0.3, sat: 1.08, contrast: 0.18,
      sunElev: 13, sun: '#ffc48e', sunInt: 3.5, hemiSky: '#c8cde4', hemiGround: '#c69c86', hemiInt: 0.95, fog: '#f3b998', fogMax: 0.0003,
      sky: [[90, '#27508f'], [45, '#4b79b8'], [22, '#8aa6d0'], [11, '#c9bfd0'], [5, '#f2bfa6'], [1.5, '#f8b07c'], [0, '#f5a877'], [-3, '#d49878'], [-25, '#957a6c'], [-90, '#72635c']],
      cloud: '255,214,190,0.42', glow: [[560, '255,150,90,0.4'], [220, '255,190,130,0.6'], [56, '255,236,206,0.95']], grass: [1.35, 1.4, -0.1, 0.62, 0.1], grassFlat: 0.3 },
    /* The cinematic look. sky is the side of the sky toward the sun and skyAway the side opposite; the haze takes its
       color from the same two, so the far ground always meets the sky without a line. lean pays for it: an ordinary
       depth buffer, a smaller and coarser landscape (farReach, farDetail, tilePx) and fewer parked cars (cars).
       slabEven evens out the concrete, sheen is how much the low sun and the sky show in the pavement. */
    d: { name: 'Coastal sunset', tone: 'neutral', exposure: 1.2, vib: 0.2, sat: 1.05, contrast: 0.34, lean: true,
      sunElev: 14, sun: '#ffc08c', sunInt: 5.4, hemiSky: '#b9bfd6', hemiGround: '#b59a86', hemiInt: 0.75, fog: '#f0a58c', fogMax: 0.00015,
      sky: [[90, '#1f4f94'], [50, '#3a79b8'], [32, '#6fa3cd'], [21, '#a9b6cd'], [13, '#e3b7b0'], [6, '#ffb287'], [0, '#ffc78c'], [-3, '#d9a07a'], [-25, '#8f7666'], [-90, '#6a5f58']],
      skyAway: [[90, '#1f4f94'], [50, '#2f69a8'], [32, '#4c86bd'], [21, '#7b9fca'], [13, '#a9a6c8'], [6, '#cba6bd'], [0, '#cfa9b4'], [-3, '#a58a92'], [-25, '#7d6e70'], [-90, '#6a5f58']],
      cloud: '255,214,190,0.42', glow: [[240, '255,170,100,0.26'], [70, '255,196,130,0.34'], [15, '255,240,214,1']], grass: [1.02, 1.25, -0.05, 0.56, 0.08], grassFlat: 0.45,
      slabEven: 0.35, sheen: 1, relief: 0.55, cars: 0.6, farReach: 14000, farDetail: 1 / 3, tilePx: 384,
      home: { pos: [262, 88, 214], at: [-330, 1, -60] } },
  };
  const look = typeof location !== 'undefined' && new URLSearchParams(location.search).get('look');
  AUS.LOOK = Object.prototype.hasOwnProperty.call(AUS.LOOKS, look) ? AUS.LOOKS[look] : AUS.LOOKS.d;
  if (typeof document !== 'undefined') document.body?.classList.toggle('cinematic', !!AUS.LOOK.lean);   // ui.css dresses the interface to match

  // The east apron uses explicit stand indices from data.stands, even for
  // gates left empty in the simulation. West stands follow the bridge lines.
  // Gate 4 approaches from the southeast. The nearest line to the old
  // bridge endpoint is an alternate lead-in that runs under Gate 2's cab.
  AUS.gateStands = {2:5, 3:19, 4:8, 5:6, 6:16, 7:14, 8:10, 9:13, 10:11, 11:15, 12:1, 14:3, 15:4};
  // Approximate west-gate geometry traced from Austin Airport Map.pdf.
  // Each row gives the field stand index, wall, cab pivot, stand centre at
  // the door, taxiway join, optional elbow at the end of a fixed link, and optional bend in the stand line.
  // The photo ends at the previous west wall. Keep the newer end intact.
  const westGates = {
    23: [32, [-591.4,-6.9], [-587.1,26.7], [-582.2,27.6], [-601.3,123.9]],
    24: [15, [-624,-9.8], [-630.7,20], [-626.1,21.9], [-665.5,116.9]],
    25: [34, [-665.5,-36.8], [-679.9,-70.5], [-684.1,-67.9], [-727.3,-135.8], [-665.9,-56.9]],
    26: [21, [-665.8,-8.4], [-675.8,22.6], [-671.2,24.4], [-708.1,117.8]],
    27: [28, [-710.9,-35.8], [-733.2,-49.2], [-738.2,-49], [-741.6,-135.6]],
    28: [27, [-710.7,-7.2], [-723.7,22.6], [-719.4,25.1], [-774.2,119.3]],
    29: [22, [-761.9,-34.6], [-782.7,-57.7], [-787.6,-57.6], [-789.9,-134.6]],
    30: [33, [-761.4,-6.5], [-773.7,22.6], [-769.4,25.1], [-824.9,120.4]],
    31: [16, [-807.1,-33.6], [-822.7,-68.7], [-827.2,-66.6], [-857.8,-133.5], [-807,-50.3]],
    // The mapped lines to 32 and 34 meet at the lane, so a straight push from 32 crossed the aircraft at 34. Keep the
    // parked position, and bend the line south behind the aircraft.
    32: [20, [-806.6,-5.6], [-821.2,25.9], [-818,29.7], [-837.7,120.5], null, [-837.7,46.82]],
    // The extension moved 33 and 34. Retain their mapped wall positions.
    // Align 33 with the north lead-in and fan 34 south to clear Gate 36.
    33: [31, [-845.6,-44.1], [-858.5,-67.3], [-863.2,-65.9], [-883,-133.1]],
    34: [24, [-853.2,11], [-870.9,40.9], [-867.2,44.1], [-935.6,122.9], [-853.3,18]]
  };
  // Low-sill regional jets need more tunnel length to meet the modeled
  // slope limit. These are simulated stopping offsets along the same line,
  // rounded up to half metres and checked against the bridge solver.
  const crjStops = {24:1,25:10.5,27:7.5,31:6,33:4.5,34:1.5,36:1,37:4.5};
  const stopOffsets = {e175:{25:3},crj7:crjStops,crj9:crjStops};
  // Share the corrected layout with the mini-map, the bridge solver, the
  // parking and taxi paths and both ground renderers. Keep baked data intact.
  if (AUS.field) {
    const field = AUS.field;
    const stands = field.stands.slice(), bridges = field.bridges.slice();
    const gates = field.gates.map(g => {
      if (g.ref==='4') {
        // Keep the terminal portal fixed. Align the bridge with the door
        // beside the stop at the inner end of the southeast stand line.
        const i=bridges.findIndex(path=>[path[0],path.at(-1)].some(p=>Math.hypot(p[0]-g.p[0],p[1]-g.p[1])<1));
        if(i<0) throw Error('Missing bridge at gate 4');
        bridges[i]=[g.p,[-5.7,-7],[19.2,10],[21.8,8.2]];
        return g;
      }
      const row = westGates[g.ref];
      if (!row) return g;
      const [index,wall,cab,centre,join,elbow,bend] = row;
      const i = bridges.findIndex(path => [path[0],path.at(-1)].some(p =>
        Math.hypot(p[0]-g.p[0],p[1]-g.p[1]) < 1));
      if (i < 0) throw Error('Missing bridge at gate '+g.ref);
      const path = elbow ? [wall,elbow,cab] : [wall,cab];
      // The cab projects about 3 m from the pivot to the door skin.
      bridges[i] = [...path, cab.map((c,k) => c+0.62*(centre[k]-c))];
      stands[index] = {...stands[index], ...(bend ? {p:[centre,bend,join],bent:true} : {p:[join,centre]})};
      return {...g,p:wall};
    });
    AUS.field = {...field,gates,bridges,stands};
  }
  // Close the narrow gap between the mapped apron and the terminal walls.
  // The service drive curves into the apron below the departures viaduct.
  AUS.westInfill = [
    [[-710,-151],[-706,-159],[-669,-111],[-624,-62],[-636,-60],[-710,-146]],
    [[-872,-47],[-675,-42],[-675,-30],[-872,-25]],
    [[-678,-111],[-668,-119],[-640,-86],[-623,-70],[-604,-63],
     [-580,-62],[-580,-34],[-688,-29],[-688,-47],[-674,-53]],
    [[-854,8],[-833,8],[-833,19],[-854,19]]
  ];
  // Equipment pockets along the west concourse. Each group shares its
  // origin and orientation with the pavement paint. +Z faces south.
  // [first stall centre X, Z, direction, stall pitch, equipment in order]
  AUS.westBays = [
    [-701, -119, -1, 2.3, ['cartC','cartE','cartE','tractor']],
    [-686, -99, -1, 2.3, ['cartB','cartC','cartC','cartE']],
    [-676.7, -89, -1, 2.3, ['cartE','cartC','cartB']],
    [-866.6, -48.6, -1, 2.3, ['cartC','cartE','tractor','cartB']],
    [-837, -49, -1, 2.9, ['tug','tractor',null,'cartC']],
    [-800.8, -39.8, -1, 2.3, ['cartE','cartB','cartE','tractor','cartC']],
    [-780, -40.2, -1, 2.9, ['tug','tractor',null]],
    [-754, -40.8, -1, 2.25, ['cartE','cartC',null,'cartB','cartC','tractor']],
    [-704, -42.1, -1, 2.3, ['cartC','cartE','tractor','cartE','cartB']],
    [-685, -42.5, -1, 2.85, ['tug','tractor',null,'cartC']],
    [-658, -43.5, -1, 2.3, ['cartC','cartC','cartE']],
    [-642, -68, -1, 3.25, ['van','pickup','tractor']],
    [-637, -44.4, -1, 3.2, ['pickup','van','tug']],
    [-606, -4.7, 1, 2.35, ['cartE','tractor','cartB','cartE']],
    [-797, -0.3, 1, 2.35, ['tractor','cartC','cartE','cartB',null,'cartE']],
    [-779, -0.6, 1, 2.85, ['tug','tractor','cartC']],
    [-752, -1.1, 1, 2.35, ['cartE','cartC','cartC',null,'cartB']],
    [-730, -1.6, 1, 2.4, ['tractor','cartC','cartE','cartE']],
    [-700, -2.4, 1, 2.35, ['cartE','cartB','cartC','tractor','cartC']],
    [-682, -3, 1, 2.9, ['tractor',null,'tug']],
    [-656, -3.6, 1, 2.3, ['cartB','cartE','cartE','cartC','tractor']],
    [-638, -3.9, 1, 2.75, ['tug','tractor']],
    [-618, -4.3, 1, 2.3, ['cartC','cartB',null,'cartC','cartE']]
  ];
  const atGate = ([gate,type,livery]) => ({gate:String(gate), stand:AUS.gateStands[gate], type, livery});

  // Typical use, not exclusive leases. Based on Nov 2026 patterns at
  // https://chockwise.com/airports/aus and observed December arrivals.
  // KL667 usually uses 2, BA191 and LH468 use 3. Leave 1 and 4 clear.
  const lineup = [
    [2,'b772','klm'], [3,'a35k','ba'], [5,'b738','copa'], [6,'b38m','cayman'], [7,'a223','jetblue'],
    [8,'b738','delta'], [9,'a223','delta'], [11,'e175','delta'], [12,'a320','delta'],
    [14,'b738','southwest'], [15,'b738','southwest'], [16,'b38m','southwest'],
    [18,'b737','southwest'], [19,'b738','southwest'], [21,'b38m','southwest'], [22,'b738','southwest'],
    [24,'a320','american'], [25,'a320','united'], [26,'a321','american'], [28,'a319','american'],
    [29,'b39m','united'], [30,'b738','american'], [31,'a319','united'], [32,'b739','alaska'],
    [34,'b738','westjet'], [35,'a320','allegiant'], [37,'a321','frontier']
  ].map(atGate);
  // Selecting another airline at a shared gate replaces its occupant.
  // Gate 34 is an estimate for seasonal WestJet and Sun Country service.
  AUS.gateOptions = lineup.concat([
    [2,'b772','ba'], [2,'b38m','aeromexico'], [2,'a223','aircanada'], [2,'a320','viva'],
    [3,'b789','lufthansa'], [34,'b738','suncountry'], [37,'e295','porter']
  ].map(atGate));
  // A quieter starting apron. Keep the other stands available to the board.
  const vacant = new Set(['8','11','16','19','21','26','28','31']);
  AUS.plan = [
    ...lineup.filter(row => !vacant.has(row.gate)),
    /* Away from the gates: a stand line (index into AUS.field.stands; the nose goes to the end nearer a building)
       or a single stand point (AUS.field.standPoints; the nose points at the nearest building). */
    { standLine: 48, type: 'b763f', livery: 'primeair' }, { standLine: 50, type: 'b763f', livery: 'primeair' },
    { standLine: 52, type: 'b763f', livery: 'house' }, { standLine: 59, type: 'c208', livery: 'fedex' },
    { standLine: 60, type: 'c208', livery: 'fedex' },
    { standLine: 1, type: 'b738', livery: 'southwest' }, { standLine: 5, type: 'b38m', livery: 'southwest' },
    { standPoint: 4, type: 'bizjet', livery: 'white' }, { standPoint: 21, type: 'bizjet', livery: 'white' },
    { standPoint: 40, type: 'bizjet', livery: 'house' }, { standPoint: 70, type: 'bizjet', livery: 'white' },
  ];
  // Stagger the five aircraft on the simulated route in traffic.js.
  AUS.moving = [
    ['b38m', 'southwest', 'takeoff'],
    ['a320', 'delta', 355],
    ['e175', 'delta', 143],
    ['b789', 'lufthansa', 'landing'],
    ['a321', 'american', 'taxi']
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
  AUS.computePark = function (FLEET, Aircraft, rows = AUS.plan) {
    const F = AUS.field || null, S = F || D;
    const T = F ? F.buildings.find((x) => x.aeroway === 'terminal').p : D.terminal[0];
    const polyDist = (p) => Math.min(...T.map((a, i) => segDist(p, a, T[(i + 1) % T.length])));
    const gates = (F ? F.gates : D.gates.filter((g) => g.p[0] >= D.bounds.x0 - 20)).map((g) => ({ ref: g.ref, p: g.p, bridge: null, parked: null }));
    // Bridge lines in the map run in either direction. Normalize from the
    // terminal toward the aircraft without modifying the shared field data.
    for (const line of S.bridges) {
      let gate, reversed, nearest = 6;
      for (const g of gates) {
        const start = dist(g.p,line[0]), end = dist(g.p,line.at(-1));
        if (Math.min(start,end) >= nearest) continue;
        gate = g;
        nearest = Math.min(start,end);
        reversed = end < start;
      }
      if (!gate) continue;
      const path = reversed ? line.slice().reverse() : line.slice();
      gate.bridge = { gateEnd:path[0], doorEnd:path.at(-1), path };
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
    // Empty gates need the same stand number and wheel path as occupied ones.
    if (F) for (const g of gates) {
      if (westGates[g.ref]) g.fieldStand = F.stands[westGates[g.ref][0]];
      else if (g.bridge && Number(g.ref) >= 35) g.fieldStand = lineFor(g.bridge);
    }
    const buildingDist = (p) => { let m = Infinity; if (F) for (const bl of F.buildings) { const c = bl.p[0]; if (Math.abs(c[0] - p[0]) > 400 || Math.abs(c[1] - p[1]) > 400) continue; for (let i = 0; i < bl.p.length; i++) m = Math.min(m, segDist(p, bl.p[i], bl.p[(i + 1) % bl.p.length])); } return m; };
    const nearestBuilding = (p) => { let m = Infinity, at = null; if (F) for (const bl of F.buildings) { const c = bl.p.reduce((s, q) => [s[0] + q[0] / bl.p.length, s[1] + q[1] / bl.p.length], [0, 0]); const d = dist(c, p); if (d < m && d > 15) { m = d; at = c; } } return at; };
    const entryFor = (row, spec, nose, u, extra) => {
      const origin = [nose[0] - u[0] * spec.origin, nose[1] - u[1] * spec.origin];
      const door = (spec.doors && spec.doors[0]) || [3, 0.8, -0.5, 1.2], ds = door[0] + door[1] / 2, half = Aircraft.curve(spec.body.half)(ds), left = [u[1], -u[0]];   // freighters have no passenger door
      return Object.assign({
        flight: row.flight, gate: row.gate || null, type: row.type, livery: row.livery, spec, nose, dir: u, rotY: -Math.atan2(u[1], u[0]),
        pos: [origin[0], -spec.ground, origin[1]],
        length: spec.length, span: 2 * Math.max(...spec.wing.stations.map((w) => w.z)),
        door: { p: [nose[0] - u[0] * ds + left[0] * half, door[2] - spec.ground, nose[1] - u[1] * ds + left[1] * half], top: door[3] - spec.ground, width: door[1], out: left },
        bridge: null,
      }, extra || {});
    };
    const park = [];
    for (const row of rows) {
      const model = FLEET[row.type];
      if (!model) continue;
      const spec = row.flight ? { ...model, registration:row.flight.registration || ' ' } : model;
      if (row.gate) {
        const gate = gates.find((g) => g.ref === row.gate);
        if (!gate?.bridge) continue; // Gate 13 uses bus boarding.
        const st = typeof row.stand === 'number' ? D.stands[row.stand] : D.stands[AUS.gateStands[gate.ref]] || gate.fieldStand || lineFor(gate.bridge);
        if (!st) continue;
        const a = st.p[0], b = st.p[st.p.length - 1], lineNose = polyDist(a) < polyDist(b) ? a : b, out = lineNose === a ? b : a;
        const bent = st.bent, tail = bent ? st.p[1] : out;   // park along the last straight
        const L = dist(lineNose, tail), u = [(lineNose[0] - tail[0]) / L, (lineNose[1] - tail[1]) / L];
        const door = spec.doors[0], ds = door[0] + door[1] / 2;
        const along = (gate.bridge.doorEnd[0] - tail[0]) * u[0] + (gate.bridge.doorEnd[1] - tail[1]) * u[1];
        const setback = stopOffsets[row.type]?.[row.gate] || 0;
        const noseD = along + ds - setback, nose = [tail[0] + u[0] * noseD, tail[1] + u[1] * noseD];
        const entry = entryFor(row, spec, nose, u, { bridge: gate.bridge, bend: bent ? { at: tail, out } : null });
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

  // The two parallel one-way drives and the fork beside the west garages
  // carry public traffic. Their service tags otherwise give them the width
  // and pale concrete finish of a parking aisle.
  const garageDrive = r => r.kind === 'service' && r.oneway && !r.service && !r.bridge &&
    r.p.some(([x,z]) => x < -795 && x > -840 && z < -422 && z > -730);
  // Tie the perimeter service lane into the apron access road at the
  // west fork. The airport fence stays on the airfield side of the lane.
  AUS.westDrive = fillet([[-783.4,-198.2],[-773.2,-193],[-718.4,-178.4],
    [-713.6,-175.5],[-638.3,-78.3],[-624,-65],[-624,-53],[-645.7,-53],[-652,-64]],9,1);
  AUS.westAisle = fillet([[-692.2,-109.2],[-687.4,-108.9],[-680.8,-108.4],[-678.8,-107.4],
    [-674.7,-102.7],[-672.1,-99],AUS.westDrive.at(-1)],7,1);
  // End the security fence at the checkpoint before the apron turn.
  AUS.westFence = offset(AUS.westDrive,-3.45).slice(0,AUS.westDrive.findIndex(([x])=>x>-637));
  AUS.westBlast = [[-711,-154.4],[-779,-153.1]];
  AUS.util = { garageDrive, dist, segDist, inside, length, at, resample, fillet, offset, rand, fromAerial, toAerial, fromImage, toImage, fromLatLon };
})();
