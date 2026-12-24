import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window={};
for (const file of ['airport/data','airport/field','airport/kit','airport/traffic','airport/departures','airport/operations','plane/aircraft']) await import('../'+file+'.js');
for (const type of ['b737','a320','a220','e175','crj','b767','widebody','bizjet','c208','aus-airlines']) await import('../plane/types/'+type+'.js');
await import('../airport/commercial.js');
await import('../airport/flight-board.js');
const {AUS,Aircraft,FLEET}=window;
const runway=AUS.trafficRoute(AUS.field,true), ops=AUS.operations(runway);
const airport='AUS', time=minutes=>new Date(Date.UTC(2026,0,1,18,minutes)).toISOString();
const airline={ident:'WN100',operator:'WN',operation:'Airline',type:'B737',registration:'TEST1'};
const arrival={...airline,from:'DAL',to:airport,gateIn:'17',runwayOn:'36L',actualOn:time(-15),actualIn:time(-10),status:'Arrived',route:'INBOUND ARRIVAL1'};
const departure={...airline,from:airport,to:'HOU',gateOut:'17',scheduledOut:time(8),estimatedOut:time(8),route:'DEPART1 OUTBOUND',status:'Scheduled'};
const board={airport,fetched:time(0),arrivals:[arrival],scheduledArrivals:[],departures:[{...departure,ident:'WN200',registration:'OTHER',gateOut:'21',runwayOff:'36R',actualOut:time(-30),actualOff:time(-20)}],scheduledDepartures:[]};
test('northbound operations follow opposite thresholds and reach the correct gate',()=>{
  const [stand]=AUS.computePark(FLEET,Aircraft,AUS.flightBoard.assignments(board)).park;
  const inbound=ops.arrival(stand,550),outbound=AUS.departures.route(stand,runway);
  const down=runway.events.touchdown,up=outbound.events.liftoff;
  assert.match(inbound.sample(down-1).phase,/36L/);
  assert.ok(inbound.sample(down-1).z>inbound.sample(down+1).z);
  assert.ok(inbound.sample(down+1).height===0);
  assert.ok(Math.abs(inbound.events.dock-550)<0.01);
  const end=inbound.sample(inbound.duration);
  assert.ok(Math.hypot(end.x-stand.pos[0],end.z-stand.pos[2])<0.01);
  assert.match(outbound.sample(outbound.events.hold+1).phase,/Holding short · 36R/);
  assert.match(outbound.sample(up+1).phase,/Climbing · 36R/);
  assert.ok(outbound.sample(up+1).z<outbound.sample(up-1).z);
  for(const path of [inbound,outbound]){
    let prev=path.sample(0);
    for(let t=.25;t<path.duration;t+=.25){
      const pos=path.sample(t);
      assert.ok(Math.hypot(pos.x-prev.x,pos.z-prev.z)<28);
      prev=pos;
    }
  }
});
test('an aircraft that reuses its callsign gets the outbound filed route and vacates its gate',()=>{
  const b={...board,scheduledDepartures:[{...departure,status:'Taxiing / Left Gate',actualOut:time(-2),estimatedOff:time(5)}]};
  const {rows,taxi}=AUS.flightBoard.scene(b,true);
  const {north}=AUS.flightBoard.itinerary(b,rows,taxi);
  assert.equal(north,true);
  assert.equal(rows.length,0);
  assert.equal(taxi.length,1);
  assert.equal(taxi[0].flight.filed,departure.route);
  assert.equal(taxi[0].flight.to,departure.to);
  assert.equal(taxi[0].remaining,300);
});
test('turnarounds require the same registration, operator, aircraft type and gate',()=>{
  for(const patch of [{},{registration:'OTHER'},{type:'B738'},{gateOut:'18'},{cancelled:true}]){
    const b={...board,scheduledDepartures:[{...departure,ident:'WN300',...patch}]};
    const {rows,taxi}=AUS.flightBoard.scene(b,true);
    const {jobs}=AUS.flightBoard.itinerary(b,rows,taxi);
    assert.equal(jobs.length,Object.keys(patch).length?0:1);
    assert.equal(rows[0].flight.next?.ident,jobs[0]?.flight.ident);
  }
});
test('seven simultaneous gate-outs form a spaced queue without spawning additional aircraft',()=>{
  const b={...board,arrivals:[],scheduledDepartures:['14','16','17','18','19','20','23'].map((gateOut,i)=>({
    ...departure,gateOut,ident:'WN'+(400+i),registration:'TEST'+i,status:'Taxiing / Left Gate',actualOut:time(-5),estimatedOff:time(i+1)
  }))};
  const {rows,taxi}=AUS.flightBoard.scene(b,true);
  AUS.flightBoard.itinerary(b,rows,taxi);
  const moving=AUS.flightBoard.movements(taxi,runway,ops);
  assert.equal(moving.length,7);
  let last=-Infinity;
  for(const [i,{departure:d}] of moving.entries()){
    assert.ok(ops.available(d.path,d.t,moving.slice(0,i)));
    const off=d.path.events.liftoff-d.t;
    assert.ok(off-last>=95);
    last=off;
  }
});
test('replaying a capture always loads the offline file and fails closed',async t=>{
  const urls=[];
  t.mock.method(globalThis,'fetch',async url=>{urls.push(url);return new Response('{}',{status:404})});
  const result=await AUS.flightBoard.read(false,true);
  assert.deepEqual(urls,['/saved-board.json']);
  assert.deepEqual(result.rows,[]);
  assert.equal(result.operations,true);
});
