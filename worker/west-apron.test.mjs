import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = {};
for (const name of ['data','field','kit','pieces/roads','pieces/vehicles','pieces/markings','pieces/bridges','traffic','departures','operations'])
  await import('../airport/'+name+'.js');
await import('../plane/aircraft.js');
for (const type of ['b737','a320','a220','e175','crj','b767','widebody','bizjet','c208','aus-airlines'])
  await import('../plane/types/'+type+'.js');

const { AUS, Aircraft, FLEET } = window;
const { field, data, util, pieces } = AUS;

for (const [label,rows] of [['empty',[]],['default',AUS.plan]]) {
  const {park,gates} = AUS.computePark(FLEET,Aircraft,rows);
  test(label+' west stands each have one numbered stop position and wheel path', () => {
    const paint = pieces.markings.plan({data,field,park,gates});
    assert.equal(paint.westTracks.length,15);
    for (let number=23; number<=37; number++) {
      const gate = gates.find(g=>g.ref===String(number));
      const labels = paint.decals.filter(d => d.art.kind==='num' && d.key===gate.ref &&
        util.dist([d.x,d.z],gate.bridge.doorEnd)<24);
      assert.equal(labels.length,1,'Gate '+number);
    }
  });
  test(label+' west staging fits the bays and leaves the service drive open', () => {
    const plan = pieces.vehicles.layout(park,gates,data,util,field);
    const west = plan.items.filter(it => it.group==='west staging');
    assert.equal(west.length,AUS.westBays.flatMap(bay=>bay[4]).filter(Boolean).length);
    for (const it of west) for (const corner of it.R.c) {
      assert.ok(field.aprons.some(a => util.inside(corner,a.p)) ||
        AUS.westInfill.some(ring => util.inside(corner,ring)), 'Off pavement at '+corner);
      for (let i=1;i<AUS.westDrive.length;i++) {
        assert.ok(util.segDist(corner,AUS.westDrive[i-1],AUS.westDrive[i])>3.45, 'In lane at '+corner);
      }
    }
  });
}

const occupied = type => AUS.computePark(FLEET,Aircraft,
  Array.from({length:15},(_,i)=>({gate:String(i+23),type})));

test('the ten shared gates follow the aerial, including both bent links', () => {
  // Approximate wall and cab centres read on the 1512 x 982 reference page.
  // Elevation and perspective account for a few pixels at the roof edge.
  const points = [
    [23,1415,595,1430,730], [24,1286,594,1260,704],
    [25,1123,478,1068,351], [26,1123,597,1084,714],
    [27,947,481,860,434],   [28,948,601,897,714],
    [29,748,486,667,401],   [30,750,606,702,714],
    [31,572,491,511,358],   [32,574,608,517,727]
  ];
  const px = ([x,z])=>[76+(x+934.25)*3.9,219+(z+104.36)*3.9];
  for (const {gates} of [AUS.computePark(FLEET,Aircraft,[]),occupied('a320')]) {
    const bridges = pieces.bridges.plan(gates);
    for (const [number,x,y,u,v] of points) {
      const b = bridges.find(b=>Number(b.ref)===number);
      assert.ok(util.dist(px(b.site.link[0]),[x,y])<9,'Wall at '+number);
      assert.ok(util.dist(px(b.C),[u,v])<5,'Cab at '+number);
      if (number===25 || number===31)
        assert.ok(util.dist(px(b.R),number===25 ? [1122,404] : [572,431])<5);
    }
  }
});

test('every west gate docks narrow-body and regional aircraft with a valid bridge angle', () => {
  for (const type of ['a320','a321','b738','b739','b39m','e175','crj7','crj9','e295','a223']) {
    const {park,gates} = occupied(type);
    assert.equal(park.length,15,type);
    for (const b of pieces.bridges.plan(gates).filter(b=>Number(b.ref)>=23)) {
      assert.ok(b.docked);
      assert.deepEqual(b.warnings,[],type+' at '+b.ref);
    }
  }
});

test('west pushback and return paths meet the same stand lines', () => {
  const runway=AUS.trafficRoute(field), ops=AUS.operations(runway);
  for (const p of occupied('b738').park) {
    const route=AUS.departures.route(p,runway);
    const arrival=ops.arrival(p);
    assert.ok(route && arrival,p.gate);
    const end=arrival.sample(arrival.duration);
    assert.ok(Math.hypot(end.x-p.pos[0],end.z-p.pos[2])<0.01,p.gate);
    assert.ok(Math.cos(end.yaw-p.rotY)>0.999,p.gate);
    const stand=field.stands.find(st=>st.p.some(q=>util.dist(q,route.crossing)<0.3));
    assert.ok(stand && util.segDist(p.nose,...stand.p)<8,p.gate);
  }
});

test('adjacent west stands clear each other with all gates occupied', () => {
  for (const type of ['a321','b739']) {
    const {park,gates}=occupied(type);
    const {airs}=pieces.vehicles.layout(park,gates,data,util,field);
    for (const a of airs) for (const b of airs) {
      if (a===b || util.dist(a.p.nose,b.p.nose)>85) continue;
      // Sample both wing outlines in the neighboring aircraft's frame.
      for (let z=-a.tipZ;z<=a.tipZ;z+=0.25) {
        const {le,te}=a.wingAt(z);
        for (const s of [le,te]) {
          const [t,q]=b.local(a.world(s,z));
          const nearBody=t>0 && t<b.L && Math.abs(q)<b.half(t)+1;
          assert.ok(!nearBody && !b.inWing(t,q,1),type+' at '+a.gate+' and '+b.gate);
        }
      }
    }
  }
});
