import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = {};
for (const file of ['data', 'field', 'kit', 'pieces/campus', 'pieces/downtown']) await import('../airport/'+file+'.js');
const { downtown, util } = window.AUS;
const plan = downtown.plan(util);

test('Congress Avenue runs from the bridge to the Capitol on the airport projection', () => {
  const [,x,z] = plan.landmarks.find(([name]) => name === 'Texas State Capitol');
  const [cx,cz] = util.fromLatLon(30.27472,-97.74056);
  const [X,Z] = plan.world(x,z);
  assert.ok(Math.hypot(X-cx,Z-cz)<2);
  assert.deepEqual(plan.world(0,0),util.fromLatLon(30.26126,-97.74531));
});

test('city blocks clear the lake, bridge approaches, landmarks and each other', () => {
  const lots = plan.blocks.concat(plan.landmarks.map(p=>p.slice(1)));
  for (const [i,[x,z,w,d]] of lots.entries()) {
    for(const px of [x-w/2,x,x+w/2]) {
      const [mid,span] = plan.water(px);
      assert.ok(Math.abs(z-mid)>span+d/2, 'Water at '+[x,z]);
    }
    for(const [a,width,start] of plan.crossings) {
      if (z+d/2 < start) continue;
      assert.ok(Math.abs(x-a) >= (w+width)/2, 'Approach at '+[x,z]);
    }
    for(const [a,b,aw,bd] of lots.slice(0,i)) {
      assert.ok(Math.abs(x-a)>=(w+aw)/2 || Math.abs(z-b)>=(d+bd)/2, 'Overlap at '+[x,z,a,b]);
    }
  }
});

test('the static skyline batches have finite coordinates and bounded geometry', () => {
  const beacons = [];
  let triangles = 0;
  const check = (n,...v) => {
    assert.ok(v.flat().every(Number.isFinite));
    triangles += n;
  };
  const ST = {
    triR: (a,b,c,color,ref)=>check(1,a,b,c,ref),
    quad: (a,b,c,d)=>check(2,a,b,c,d),
    box: (x,y,z,w,d,h,ang)=>check(10,x,y,z,w,d,h,ang)
  };
  plan.build({ST, C:x=>x, beaconPts:beacons, prism:(x,z,w,d,a,y,h)=>check(10,x,z,w,d,a,y,h)});
  assert.ok(triangles>0 && triangles<50000);
  assert.ok(beacons.some(([,y])=>y>310));
});

test('UT venues line up with the Austin projection and have clear footprints', () => {
  const {campus}=window.AUS;
  const coordinates=[[30.28367,-97.73256],[30.2861,-97.7393],[30.2825,-97.72972],[30.280972,-97.730472]];
  for(const [i,[name,x,z]] of campus.sites.entries()){
    assert.ok(util.dist(plan.world(x,z),util.fromLatLon(...coordinates[i]))<35,name);
  }
  const lots=campus.sites.map(s=>s.slice(1)).concat(campus.halls);
  for(const [i,[x,z,w,d]] of lots.entries()){
    for(const [a,b,W,D] of lots.slice(i+1))assert.ok(Math.abs(x-a)>(w+W)/2 || Math.abs(z-b)>(d+D)/2);
    assert.ok(!campus.groves.some(([a,b])=>Math.abs(x-a)<w/2 && Math.abs(z-b)<d/2));
  }
  for(const [x,z,w,d] of plan.blocks)assert.ok(!campus.contains(x,z,w,d));
});

test('campus geometry uses finite positions and texture coordinates in one static batch',()=>{
  const {campus}=window.AUS;
  let triangles=0, textured=0;
  function check(...v){assert.ok(v.flat().every(Number.isFinite));}
  const mesh={
    quad(a,b,c,d,ca,cb,n,...uv){
      check(a,b,c,d,n);
      if(uv.length){
        assert.equal(uv.length,4);
        assert.ok(uv.flat().every(v=>v>=0 && v<=1));
        textured++;
      }
      triangles+=2;
    },
    triR(a,b,c,col,ref){check(a,b,c,ref);triangles++;},
    box(x,y,z,w,d,h,angle){check(x,y,z,w,d,h,angle);triangles+=10;}
  };
  campus.build({mesh,city:plan,C:x=>x});
  assert.ok(textured>300);
  assert.ok(triangles<20000);
});
