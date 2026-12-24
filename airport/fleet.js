/* The fleet: every car on the field, from every piece, drawn from the designs in cars/ (see carkit.js).

   Pieces hand their cars over instead of drawing them: park() for a parked car, moving() and pose() for traffic.
   Each design has one low-detail mesh and one high-detail mesh. The visible
   cars occupy contiguous slots in each, so parked cars outside the camera
   view cost no triangles. Moving vehicles keep a slot as they cross the view.

   If no design has loaded, ready is false and the pieces keep their own cars. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  const NEAR = 140, MAX_NEAR = 400;

  /* How common each design is in an airport's lots and on its roads: an estimate for Texas, where pickups and
     SUVs outnumber cars, rounded from national registration shares by segment. Not measured at Austin. */
  const MIX = {
    'crossover-compact': 19, 'pickup-full': 13, 'sedan-compact': 11, 'sedan-mid': 10, 'suv-mid': 10, 'suv-full': 6,
    'ev-crossover': 6, 'pickup-mid': 6, 'minivan': 5, 'ev-sedan': 4, 'van-full': 1,
  };
  const KINDS = {   // what a piece can ask for when it does not name a design
    car: Object.keys(MIX),
    small: ['sedan-compact', 'sedan-mid', 'ev-sedan'],
    big: ['crossover-compact', 'suv-mid', 'suv-full', 'pickup-full', 'pickup-mid', 'minivan', 'ev-crossover'],
    pickup: ['pickup-full', 'pickup-mid'], van: ['van-full'], bus: ['shuttle-bus'],
  };

  AUS.makeFleet = (THREE) => {
    const K = AUS.carKit && AUS.carKit.kitFor(THREE);
    const designs = K ? Object.keys(AUS.carDesigns).filter((id) => id[0] !== '_' && K.geometry(id, 0) && K.geometry(id, 1)) : [];
    const cars = [];          // { id, x, y, z, ry, color, near, low (slot), high (slot or -1), moving, shown }
    const byDesign = {};      // id -> { low: InstancedMesh, high: InstancedMesh, lowList: [car], slots: [car] }
    const col = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YZX'), pv = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), zero = new THREE.Vector3(0, 0, 0);
    const turn = (c) => q.setFromEuler(eu.set(0, c.ry, c.pitch || 0, 'YZX'));   // heading, then the nose up or down on a ramp
    const avail = (list) => list.filter((id) => designs.includes(id));
    const pick = (kind, rng) => {
      if (designs.includes(kind)) return kind;
      const list = avail(KINDS[kind] || KINDS.car); const pool = list.length ? list : designs;
      let total = 0; for (const id of pool) total += MIX[id] || 1;
      let r = (rng ? rng() : Math.random()) * total;
      for (const id of pool) { r -= MIX[id] || 1; if (r <= 0) return id; }
      return pool[pool.length - 1];
    };
    const paint = (id, rng) => {
      const mix = (AUS.carDesigns[id] && AUS.carDesigns[id].paints) || AUS.carKit.FLEET_PAINT;
      let r = (rng ? rng() : Math.random()) * mix.reduce((s, p) => s + p[1], 0);
      for (const [c, w] of mix) { r -= w; if (r <= 0) return c; }
      return mix[0][0];
    };
    // One placement index for all pieces. Use bounds from both detail
    // levels, including bumpers and mirrors, in the vehicle's own frame.
    const footprints=new Map(), spaces=new Map();
    function size(id) {
      if(!footprints.has(id)){
        const box=new THREE.Box3();
        for(const level of [0,1]){
          const mesh=K.geometry(id,level);
          if(!mesh.boundingBox) mesh.computeBoundingBox();
          box.union(mesh.boundingBox);
        }
        const {min,max}=box;
        footprints.set(id,{l:Math.max(-min.x,max.x),w:Math.max(-min.z,max.z),h:max.y});
      }
      return footprints.get(id);
    }
    function overlaps(a,b) {
      if(a.y+a.h<=b.y || b.y+b.h<=a.y) return false;
      const x=b.x-a.x,z=b.z-a.z;
      const c=Math.abs(a.c*b.c+a.s*b.s),s=Math.abs(a.c*b.s-b.c*a.s);
      const separate=(p,q)=>Math.abs(x*p.c-z*p.s)>=p.l+c*q.l+s*q.w+0.18 ||
        Math.abs(x*p.s+z*p.c)>=p.w+s*q.l+c*q.w+0.18;
      return !separate(a,b) && !separate(b,a);
    }
    function reserve(car,stall){
      const {x,y,z,ry}=car, i=Math.floor(x/10), j=Math.floor(z/10);
      const key=(a,b)=>a*65536+b;
      const p={x,y,z,c:Math.cos(ry),s:Math.sin(ry)};
      // Keep the chosen paint. Try a compact in a short space before
      // leaving it empty. Do not substitute an explicitly requested id.
      for(const id of stall && car.id!=='sedan-compact' && designs.includes('sedan-compact') ?
          [car.id,'sedan-compact'] : [car.id]){
        Object.assign(p,size(id));
        if(stall && (2*p.l>stall[0] || 2*p.w>stall[1])) continue;
        let taken=false;
        for(let a=i-1;a<=i+1&&!taken;a++)for(let b=j-1;b<=j+1;b++){
          if(spaces.get(key(a,b))?.some(q=>overlaps(p,q))){taken=true;break;}
        }
        if(taken) continue;
        if(!spaces.has(key(i,j))) spaces.set(key(i,j),[]);
        spaces.get(key(i,j)).push(p);
        car.id=id;
        return true;
      }
      return false;
    }
    const add = (x, y, z, ry, o = {}, moving) => {
      const id = pick(o.id || o.kind || 'car', o.rng), c = { id, x, y, z, ry, color: new THREE.Color(o.color || paint(id, o.rng)), moving: !!moving, high: -1, shown: !moving };
      if (o.shade) c.color.multiplyScalar(o.shade);
      if(!moving && !reserve(c,o.id ? null : o.stall)) return -1;
      cars.push(c); return cars.length - 1;
    };
    let built = false, nextDetail = 0;
    const dirtyMove = new Set(), lastView = new THREE.Matrix4(), view = new THREE.Matrix4();
    // Include cars just outside the picture whose shadows fall inside it.
    const frustum = new THREE.Frustum(), bounds = new THREE.Sphere(new THREE.Vector3(), 22);
    const writeLow = (c) => { const D = byDesign[c.id]; D.low.setMatrixAt(c.low, !c.shown ? m4.compose(pv.set(0, -200, 0), q.identity(), zero) : m4.compose(pv.set(c.x, c.y, c.z), turn(c), one)); D.lowDirty = true; };
    const writeHigh = (c) => { const D = byDesign[c.id]; D.high.setMatrixAt(c.high, c.shown ? m4.compose(pv.set(c.x, c.y, c.z), turn(c), one) : m4.compose(pv.set(0, -200, 0), q.identity(), zero)); D.highDirty = true; };
    const fleet = {
      ready: designs.length > 0, designs,
      pick, paint,
      /** a parked car; o: { id (a design), kind ('car', 'small', 'big', 'van', 'bus'), color, shade, rng } */
      park: (x, y, z, ry, o) => add(x, y, z, ry, o, false),
      /** a car that moves: place it each frame with pose(i, x, y, z, heading, pitch), or take it off the road with hide() */
      moving: (o) => add(0, -200, 0, 0, o, true),
      pose(i, x, y, z, ry, pitch) { const c = cars[i]; c.x = x; c.y = y; c.z = z; c.ry = ry; c.pitch = pitch || 0; c.shown = true; if (built) dirtyMove.add(c); },
      hide(i) { const c = cars[i]; if (!c.shown) return; c.shown = false; if (built) dirtyMove.add(c); },
      get count() { return cars.length; },
      /** after every piece is built: make the meshes */
      finish(group) {
        if (!fleet.ready || built) return;
        for (const c of cars) { const D = byDesign[c.id] || (byDesign[c.id] = { lowList: [] }); c.low = D.lowList.length; D.lowList.push(c); }
        for (const id in byDesign) {
          const D = byDesign[id], n = D.lowList.length;
          D.low = new THREE.InstancedMesh(K.geometry(id, 1), K.material, n); D.low.name = 'cars ' + id; D.low.frustumCulled = false; D.low.castShadow = D.low.receiveShadow = true;
          D.high = new THREE.InstancedMesh(K.geometry(id, 0), K.material, Math.min(n, MAX_NEAR)); D.high.name = 'cars near ' + id; D.high.frustumCulled = false; D.high.castShadow = D.high.receiveShadow = true; D.high.count = 0;
          D.low.count = 0;
          D.slots = [];
          group.add(D.low, D.high);
        }
        spaces.clear();
        built = true;
        AUS.fleetStats = fleet.stats();
      },
      /** every frame: the near cars in detail, and the moving cars where they are now */
      update(camera) {
        if (!built) return;
        camera.updateMatrixWorld();
        view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        const now = performance.now();
        if (!view.equals(lastView) || (dirtyMove.size && now >= nextDetail)) {
          lastView.copy(view);
          nextDetail = now + 500;
          frustum.setFromProjectionMatrix(view);
          const near = [];
          for (const c of cars) {
            bounds.center.set(c.x,c.y,c.z);
            c.visible = frustum.intersectsSphere(bounds);
            if (!c.visible || !c.shown) continue;
            c.distance = bounds.center.distanceToSquared(camera.position);
            if (c.distance < NEAR * NEAR) near.push(c);
          }
          near.sort((a,b)=>a.distance-b.distance);
          const want = new Set(near.slice(0,MAX_NEAR));
          for (const D of Object.values(byDesign)) {
            let low = 0, high = 0;
            for (const c of D.lowList) {
              if (!c.moving && !c.visible) continue;
              if (want.has(c)) {
                if (D.slots[c.low] === c) D.slots[c.low] = null;
                c.high = high++;
                writeHigh(c);
                D.high.setColorAt(c.high,c.color);
              } else {
                c.high = -1;
                c.low = low++;
                if (D.slots[c.low] !== c) {
                  D.slots[c.low] = c;
                  D.low.setColorAt(c.low,c.color);
                  writeLow(c);
                  D.low.instanceColor.needsUpdate = true;
                }
              }
            }
            D.low.count = low;
            D.high.count = high;
            if (high) D.high.instanceColor.needsUpdate = true;
          }
        }
        for (const c of dirtyMove) { if (c.high >= 0) writeHigh(c); else writeLow(c); }
        dirtyMove.clear();
        for (const id in byDesign) { const D = byDesign[id]; if (D.lowDirty) { D.low.instanceMatrix.needsUpdate = true; D.lowDirty = false; } if (D.highDirty) { D.high.instanceMatrix.needsUpdate = true; D.highDirty = false; } }
      },
      stats() {
        const by = {}; for (const c of cars) by[c.id] = (by[c.id] || 0) + 1;
        let near = 0; for (const id in byDesign) near += byDesign[id].high.count;
        return { cars: cars.length, moving: cars.filter((c) => c.moving).length, near, byDesign: by, designs };
      },
    };
    return fleet;
  };
})();
