// Live aircraft between reports: no jumps, no flying into the ground and no driving across the grass.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window={};
for(const f of ['data','field','kit','pieces/roads','pieces/context','pieces/ground','glide']) await import('../airport/'+f+'.js');
const {AUS}=window, g=AUS.glide(AUS.field), deg=Math.PI/180;
const row=(o)=>({alt:'ground',knots:0,heading:90,...o});
const [a,b]=(({p})=>[p[0],p.at(-1)])(AUS.field.runways[0]);
const L=Math.hypot(b[0]-a[0],b[1]-a[1]), u=[(b[0]-a[0])/L,(b[1]-a[1])/L], runwayYaw=Math.atan2(-u[1],u[0]);

test('an aircraft in the air keeps its speed and climb, and never descends into the ground',()=>{
  const e=g.estimate(row({alt:4000,knots:240,climb:1500}),0,0,1000,0);
  const p=e.at(60);
  assert.ok(Math.abs(p.x-240*0.514444*60)<1);
  assert.ok(Math.abs(p.height-1000-1500*0.00508*60)<1);
  const low=g.estimate(row({alt:900,knots:150,climb:-900}),6000,-9000,120,0);
  for(let s=0;s<=400;s+=5) assert.ok(low.at(s).height>=90);
});
test('an aircraft lined up with a runway touches down on it and stops on it',()=>{
  const out=6000, x=a[0]-u[0]*out+u[1]*80, z=a[1]-u[1]*out-u[0]*80;
  const e=g.estimate(row({alt:1500,knots:140,climb:-700}),x,z,330,runwayYaw+4*deg);
  let last=e.at(0), landed=null;
  assert.ok(Math.hypot(last.x-x,last.z-z)<0.01);
  for(let s=0.5;s<=e.duration;s+=0.5){
    const p=e.at(s);
    assert.ok(p.height<=last.height+1e-9);
    assert.ok(Math.hypot(p.x-last.x,p.z-last.z)<140*0.514444*0.5*1.05);
    if(p.height===0){ landed??=p; assert.ok(g.paved(p.x,p.z)); }
    last=p;
  }
  assert.ok(landed);
  assert.equal(last.phase,'Landing roll');
});
test('a taxiing aircraft stays on the pavement and a stopped one stays put',()=>{
  const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  const across=g.estimate(row({knots:18}),mid[0],mid[1],0,runwayYaw+90*deg);
  for(let s=0;s<=across.duration;s++){ const p=across.at(s); assert.ok(g.paved(p.x,p.z)); }
  assert.equal(g.estimate(row({knots:0}),mid[0],mid[1],0,0).duration,0);
  assert.equal(g.estimate(row({knots:12,heading:null}),mid[0],mid[1],0,0).duration,0);
});
test('a new report is reached without a jump in place or direction',()=>{
  const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2], from={x:mid[0],z:mid[1],height:0,yaw:runwayYaw};
  const to=g.estimate(row({knots:0}),mid[0]+u[0]*300,mid[1]+u[1]*300,0,runwayYaw+20*deg);
  const j=g.join(from,to,5);
  let last=j.at(0);
  assert.ok(Math.hypot(last.x-from.x,last.z-from.z)<0.01 && Math.abs(last.yaw-from.yaw)<0.01);
  for(let s=0.05;s<=j.duration;s+=0.05){
    const p=j.at(s), turn=Math.abs(Math.atan2(Math.sin(p.yaw-last.yaw),Math.cos(p.yaw-last.yaw)));
    assert.ok(Math.hypot(p.x-last.x,p.z-last.z)<2 && turn<3*deg);
    last=p;
  }
  const end=to.at(5+j.duration);
  assert.ok(Math.hypot(last.x-end.x,last.z-end.z)<0.5);
  // A pushback leaves tail first, with the nose still pointing at the gate.
  const back=g.join(from,g.estimate(row(),mid[0]-u[0]*60,mid[1]-u[1]*60,0,runwayYaw),5);
  assert.ok(Math.cos(back.at(back.duration/2).yaw-runwayYaw)>0.99);
  // Too far to have been one smooth move: it is redrawn at the new place.
  assert.equal(g.join(from,g.estimate(row(),mid[0]+u[0]*3600,mid[1]+u[1]*3600,0,runwayYaw),5),null);
});
test('between two far apart points on the ground it follows the taxiways',()=>{
  const from={x:-1583.4,z:454.6,height:0,yaw:runwayYaw}, gate=AUS.field.taxiways.find(t=>t.ref==='G').p.at(-1);
  const j=g.join(from,g.estimate(row(),gate[0],gate[1],0,0),5);
  assert.ok(j);
  let last=j.at(0);
  for(let s=0.05;s<=j.duration;s+=0.05){
    const p=j.at(s);
    assert.ok(g.paved(p.x,p.z));
    assert.ok(Math.hypot(p.x-last.x,p.z-last.z)<3);
    last=p;
  }
  assert.ok(Math.hypot(last.x-gate[0],last.z-gate[1])<0.5);
});
test('Coastal sunset is the look unless the address asks for another',async()=>{
  assert.equal(AUS.LOOK,AUS.LOOKS.d);
});
