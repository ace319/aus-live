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

test('aircraft at the west stands stay clear of the fence and the blast screen', () => {
  const runway=AUS.trafficRoute(field), ops=AUS.operations(runway);
  const gap=(p,line) => Math.min(...line.slice(1).map((b,i)=>util.segDist(p,line[i],b)));
  // The A321 is the longest aircraft these stands take.
  for (const p of ['a319','a321'].flatMap(type=>occupied(type).park).filter(p=>['25','27','29','31'].includes(p.gate))) {
    const s=p.spec, nose=s.origin, tail=s.origin-s.length, tip=p.span/2;
    const outline=[[nose,0],[tail,0],[tail,6],[tail,-6],[-6,tip],[-6,-tip],[-4,tip/2],[-4,-tip/2]];
    const out=AUS.departures.route(p,runway), back=ops.arrival(p);
    for (const [path,from,to] of [[out,out.events.clear,out.events.taxi+40],[back,back.events.dock-60,back.events.dock]])
      for (let t=from;t<to;t+=0.5) {
        const q=path.sample(t), c=Math.cos(q.yaw), n=-Math.sin(q.yaw);
        for (const [u,v] of outline) {
          const at=[q.x+c*u-n*v,q.z+n*u+c*v];
          for (const line of [AUS.westFence,AUS.westBlast]) assert.ok(gap(at,line)>2.5,`Gate ${p.gate} at ${t.toFixed(1)} s: ${gap(at,line).toFixed(1)} m`);
        }
      }
  }
});

test('towbar stays on the nose gear through release and returns to the same parking pose',()=>{
  const runway=AUS.trafficRoute(field);
  const stands=AUS.computePark(FLEET,Aircraft,AUS.gateOptions).park;
  assert.ok(stands.some(p=>p.gate==='7'));
  for(const p of stands){
    const route=AUS.departures.route(p,runway);
    const {home}=route,reach=p.spec.origin-p.spec.gear[0].s;
    for(const [t,aircraft] of [[home.start,route.sample(home.start)],[home.end,route.sample(0)]]){
      const tug=home.sample(t);
      assert.ok(Math.hypot(tug.x-aircraft.x-reach*Math.cos(aircraft.yaw),
        tug.z-aircraft.z+reach*Math.sin(aircraft.yaw))<0.001,'towbar at '+p.gate);
      assert.ok(Math.abs(AUS.steer.wrap(tug.yaw-aircraft.yaw))<0.001,'heading at '+p.gate);
      assert.ok(tug.speed<0.001);
    }
  }
});

test('no aircraft touches a neighbor on its way in or out, with every gate occupied', () => {
  // The lines to Gates 32 and 34 meet at the lane, and a straight push from 32 used to cross the aircraft at 34.
  const {park,gates}=AUS.computePark(FLEET,Aircraft,AUS.gateOptions), runway=AUS.trafficRoute(field), ops=AUS.operations(runway);
  const airs=pieces.vehicles.layout(park,gates,data,util,field).airs.filter(a=>a.gate), margin=2.5;
  for (const a of airs) {
    const o=a.p.spec.origin, outline=[];
    for (let t=0;t<=a.L;t+=2) outline.push([t,a.half(t)],[t,-a.half(t)]);
    for (let z=-a.tipZ;z<=a.tipZ;z+=a.tipZ/9) { const {le,te}=a.wingAt(z); outline.push([le,z],[te,z]); }
    const near=airs.filter(b=>b.gate!==a.gate && util.dist(a.p.nose,b.p.nose)<130);
    const out=AUS.departures.route(a.p,runway), back=ops.arrival(a.p);
    for (const [path,from,to] of [[out,out.events.clear,out.events.taxi+40],[back,back.events.dock-60,back.events.dock]])
      for (let t=from;t<to;t+=1) {
        const q=path.sample(t), c=Math.cos(q.yaw), n=-Math.sin(q.yaw);
        for (const b of near) for (const [s,z] of outline) {
          const [d,w]=b.local([q.x+c*(o-s)-n*z,q.z+n*(o-s)+c*z]);
          const body=d>-margin && d<b.L+margin && Math.abs(w)<b.half(Math.max(0,Math.min(b.L,d)))+margin;
          assert.ok(!body && !b.inWing(d,w,margin),`${a.p.type} at Gate ${a.gate} passes too close to Gate ${b.gate}`);
        }
      }
  }
});
