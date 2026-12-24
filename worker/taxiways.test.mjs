import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = {};
for (const name of ['data','field','kit','pieces/roads','pieces/context','pieces/ground','pieces/airside','pieces/markings','pieces/vehicles']) {
  await import('../airport/'+name+'.js');
}
const { field, pieces, util } = window.AUS;
const surfaces = pieces.ground.taxiSurfaces(field);

// As in the tile raster, overlapping bends in a strip have nonzero winding.
function covered([x,z],ring) {
  let winding=0;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[j], b=ring[i];
    if((a[1]>z)===(b[1]>z)) continue;
    if(x<a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1])) winding+=b[1]>a[1]?1:-1;
  }
  return winding!==0;
}

test('all mapped taxiways and taxilanes have pavement along the centre and both sides',()=>{
  for(const [i,t] of field.taxiways.entries()){
    const line=util.resample(t.p,2), edge=t.width/2-1;
    for(const off of [-edge,0,edge]){
      for(const p of util.offset(line,off)){
        if(!covered(p,surfaces.core[i]) && !surfaces.core.some(r=>covered(p,r)))
          assert.fail('Unpaved point on '+(t.ref||i)+' at '+p);
      }
    }
  }
});

test('G1, G2 and G3 join the apron across both shoulders and leave the grass islands open',()=>{
  for(const [x,z] of [[-134,271],[-421,277],[-708,270]]){
    for(let dx=-19;dx<=19;dx++){
      assert.ok(surfaces.shoulder.some(r=>covered([x+dx,z],r)));
    }
  }
  for(const p of [[-560,278],[-302,273],[-570,370],[-280,359]]){
    assert.ok(!surfaces.shoulder.some(r=>covered(p,r)));
  }
});

test('generated floodlights clear all aircraft paths, stands and gates',()=>{
  const sites=pieces.airside.apronMasts(field);
  assert.ok(sites.length>0);
  for(const p of sites){
    for(const t of [...field.taxiways,...field.runways,...field.stands]){
      const gap=field.runways.includes(t)?85:field.stands.includes(t)?25:t.kind==='taxilane'?25:42;
      for(let j=1;j<t.p.length;j++) assert.ok(util.segDist(p,t.p[j-1],t.p[j])>=gap);
    }
    for(const gate of field.gates) assert.ok(util.dist(p,gate.p)>=25);
  }
  for(const p of [[-412,276],[-701,269],[-110,259],[-996,205]])
    assert.equal(pieces.ground.clearForMast(field,...p),false);
});

test('taxiways A and B meet the photographed pavement across their full width',()=>{
  for(const [x,w] of [[330.3,27.6],[249.9,22.2]]){
    for(let z=250;z<=302;z++){
      const t=(z-250)/54;
      const edge=w+(17.3-w)*t*t*(3-2*t);
      for(const side of [-1,1]){
        const q=[x+(z-250)*0.0225+side*(edge-1.25),z];
        assert.ok(surfaces.shoulder.some(r=>covered(q,r)),'shoulder at '+q);
      }
    }
  }
});

test('both service lanes stay on one continuous road past the fence to the south apron',()=>{
  const {roads,data}=window.AUS;
  const route=roads.eastService(field.roads);
  assert.deepEqual(roads.path(route.north,field.roads).at(-1),route.south.p[0]);
  assert.deepEqual(route.pts.at(-1),field.roads[1199].p.at(-1));
  const {routes,units}=pieces.vehicles.layout([],[],data,util,field);
  assert.ok(util.length(routes.east)>2600);
  for(const reverse of [false,true]){
    assert.ok(units.some(([name,rev])=>name==='east' && rev===reverse));
    const lane=util.offset(reverse?routes.east.slice().reverse():routes.east,-1.9);
    for(const p of util.resample(lane,2)){
      const d=Math.min(...route.pts.slice(1).map((q,i)=>util.segDist(p,route.pts[i],q)));
      assert.ok(d+1.35<route.half,'vehicle leaves pavement at '+p);
      if(p[1]>590 && p[1]<1184){
        assert.equal(roads.clear(...p,0.5),false);
        const fence=field.fences[42].p;
        assert.ok(fence.slice(1).every((q,i)=>util.segDist(p,fence[i],q)>3));
      }
    }
  }
});

test('all five taxiway crossings have marked vehicle lanes and stop bars',()=>{
  const {roads,data}=window.AUS;
  const {strips}=pieces.markings.plan({field,data});
  const route=roads.eastService(field.roads);
  for(const z of [311.2,392.6,1231.7,1544.5,1867.8]){
    const [x]=route.pts.find(p=>p[1]===z);
    for(const side of [-1,1]){
      assert.ok(strips.some(s=>s.w===0.54 && util.dist(s.pts[0],[x,z+side*22])<2));
      assert.ok(strips.some(s=>s.color==='white' && s.dash?.[0]===1.22 &&
        s.pts.some(p=>util.dist(p,[x+side*3.25,z])<0.5)));
    }
  }
});
