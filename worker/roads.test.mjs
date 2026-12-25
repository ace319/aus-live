import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = {};
for (const file of ['data', 'field', 'kit', 'traffic', 'pieces/roads', 'pieces/context', 'pieces/ground', 'pieces/landside']) {
  await import('../airport/' + file + '.js');
}
const { field, pieces, util, zoneOf } = window.AUS;
const { roadProfile, isTerminalBridge, garageLinks } = pieces.context;

test('both terminal carriageways use a single continuous deck at the departures curb', () => {
  assert.equal(field.roads.filter(isTerminalBridge).length, 7);
  const { pts, widths, tops } = roadProfile(util, false);
  const at = x => pts.findIndex(p => p[0] >= x);
  for (let i = at(-580); i <= at(-273); i++) {
    const raised=pieces.context.parking.crossings.some(k=>Math.abs(k-i)<=1);
    assert.equal(tops[i], raised ? 6 : 5.85);
    assert.equal(widths[i], 19);
    assert.ok(pts[i][0] > pts[i-1][0]);
  }
  const seam = at(-300);
  assert.equal(zoneOf(...pts[seam-1]), 'landside');
  assert.equal(zoneOf(...pts[seam]), 'slice');
});

test('boulevard and garage ramps reach the surface roads without steps or gaps', () => {
  const surface = field.roads.filter(r => !r.bridge && !r.layer);
  for (const garage of [false, true]) {
    const { pts, widths, tops } = roadProfile(util, garage);
    assert.equal(tops[0], garage ? 9 : 0.015);
    assert.equal(tops.at(-1), 0.015);
    for (const p of garage ? [pts.at(-1)] : [pts[0], pts.at(-1)]) {
      assert.ok(surface.some(r => r.p.some(q => util.dist(p,q) < 0.1)));
    }
    for (let i = 1; i < pts.length; i++) {
      const d = util.dist(pts[i-1],pts[i]);
      assert.ok(d > 0 && d < 3.1);
      assert.ok(Math.abs(tops[i]-tops[i-1]) / d < 0.1);
      assert.ok(Math.abs(widths[i]-widths[i-1]) < 0.5);
    }
  }
});

test('all surface roads crossing into the detailed area include the boundary segment', () => {
  let crossings = 0;
  for (const r of field.roads) {
    if (r.bridge || r.layer > 0 || r.kind === 'footway') continue;
    const runs = pieces.ground.fieldRoadRuns(r.p);
    for (let i = 1; i < r.p.length; i++) {
      const a = r.p[i-1], b = r.p[i];
      const zones = [zoneOf(...a), zoneOf(...b)];
      if (!zones.includes('slice') || !zones.some(z=>z === 'landside' || z === 'airside')) continue;
      crossings++;
      assert.ok(runs.some(run => run.some((p,j) => p === a && run[j+1] === b)), r.name + ' ' + a);
    }
  }
  assert.ok(crossings > 0);
});

test('three garage access links are kept separate from the elevated parking aisles', () => {
  const links = garageLinks(field.roads);
  assert.deepEqual(links.map(r=>r.p[0][0]).sort((a,b)=>a-b), [-713.5,-616.3,-318.3]);
});

test('Presidential Boulevard signs face approaching traffic and posts clear both carriageways', () => {
  const spans=pieces.landside.roadSigns(field.roads);
  const segments=field.roads.filter(r=>r.name==='Presidential Boulevard' && r.oneway && !r.bridge)
    .flatMap(r=>r.p.slice(1).map((b,i)=>({a:r.p[i],b,edge:Math.max(2,r.lanes)*3.55/2+0.6})));
  assert.equal(spans.length,7);
  assert.equal(spans.flatMap(s=>s.panels).length,8);
  for(const {p:[x,z],dir:[dx,dz],half,panels} of spans) {
    const across=s=>[x-s*dz,z+s*dx];
    for(const s of [-half,half]) {
      const post=across(s);
      assert.ok(segments.every(({a,b,edge})=>util.segDist(post,a,b)>edge+0.45),'support at '+post);
    }
    for(const [s,label] of panels) {
      const center=across(s);
      assert.ok(segments.some(({a,b})=>util.segDist(center,a,b)<0.15 &&
        ((b[0]-a[0])*dx+(b[1]-a[1])*dz)/util.dist(a,b)>0.99),label);
    }
  }
});

test('sign posts also clear the garage slip roads and both west garage drives have room for two lanes', () => {
  const drives=field.roads.filter(util.garageDrive);
  assert.equal(drives.filter(r=>r.lanes===2).length,2);
  const signs=pieces.landside.roadSigns(field.roads);
  for (const {p:[x,z],dir:[dx,dz],half} of signs) {
    for(const s of [-half,half]) {
      const base=[x-dz*s,z+dx*s];
      for (const road of drives) {
        const edge=road.lanes===2 ? 4.15 : 2.75;
        for(let i=1;i<road.p.length;i++)
          assert.ok(util.segDist(base,road.p[i-1],road.p[i])>edge+0.6,'post on garage road at '+base);
      }
    }
  }
});

test('both exit roads and the garage approach have edge lines and broken white lane markings',()=>{
  const sections=window.AUS.roads.sections(field.roads);
  const paint=pieces.landside.roadPaint(field.roads,sections);
  for (const i of [806,807,1400,1417,1405,238,239]) {
    const r=field.roads[i], section=sections.find(s=>s.road===r);
    const strokes=paint.filter(s=>s.road===r);
    const offsets=strokes.map(({corners:[a,b]})=>{
      const p=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      return Math.min(...section.pts.slice(1).map((q,j)=>util.segDist(p,section.pts[j],q)));
    });
    const edges=strokes.filter(s=>s.yellow);
    const dividers=offsets.filter(d=>d<0.25);
    assert.ok(edges.length>8 && dividers.length>3 && dividers.length<edges.length, 'road '+i);
    for (const {corners} of strokes) {
      for (const c of corners) {
        assert.ok(section.pts.some((q,j)=>util.dist(c,q)<section.widths[j]-0.3),'paint off pavement on road '+i);
      }
    }
  }
});

test('outbound cars follow the road direction and stay off the median',()=>{
  const cars=pieces.context.exitCars(field.roads);
  for (const {x,z,ry,index} of cars) {
    const road=field.roads[index];
    const edge=road.lanes===2 ? 4.15 : 2.6;
    assert.ok(road.p.slice(1).some((b,i)=>{
      const a=road.p[i];
      const dot=((b[0]-a[0])*Math.cos(ry)-(b[1]-a[1])*Math.sin(ry))/util.dist(a,b);
      return dot>0.99 && util.segDist([x,z],a,b)+1.1<edge;
    }), 'car near '+x+','+z);
  }
});

test('the terminal bush, median shrubs and new ramp edges are excluded from the planting area',()=>{
  const {roads}=window.AUS;
  const index=roads.index(field,window.AUS.data);
  for(const [x,z,r] of [[-69.8,-309,2],[-90.9,-282.1,2.3],[-102.8,-249.2,2.6]]) {
    assert.equal(index.clear(x,z,r),false);
  }
  for(const road of [...field.roads,...window.AUS.data.roads]) {
    for(let i=1;i<road.p.length;i++) {
      const [x,z]=road.p[i], [a,b]=road.p[i-1];
      assert.equal(index.clear((x+a)/2,(z+b)/2,0),false);
    }
  }
  for (const {pts,widths,xy} of roads.sections(field.roads)) {
    for(let j=0;j<pts.length;j++){
      for(const side of [-1,1]) {
        const p=xy(j,side*(widths[j]+1.5));
        assert.equal(index.clear(...p,2),false,'a crown could reach a road edge at '+p);
      }
    }
  }
  for (const garage of [true,false]) {
    for(const p of roadProfile(util,garage).pts) assert.equal(index.clear(...p,0),false);
  }
  assert.ok(index.clear(-100, -180, 1));
});

test('garage fork and exit merge keep four lanes and join the through road without a step',()=>{
  const {roads}=window.AUS;
  for(const [id,a,b,merge] of [[1405,234,808,false],[805,807,1417,true]]){
    const junction=field.roads[id].p.at(merge?0:-1);
    const [left,right]=[a,b].map(i=>{
      const line=roads.path(field.roads[i],field.roads).slice();
      return merge ? line.reverse() : line;
    });
    assert.ok(util.dist(left[0],right[0])>7.09);
    assert.ok(util.dist(junction,left[0].map((n,i)=>(n+right[0][i])/2))<0.001);
    for(let d=0;d<49;d++) {
      assert.ok(util.dist(util.at(left,d).p,util.at(right,d).p)>6.95,'narrow join on '+id+' at '+d);
    }
  }
});

test('lights along the widened outbound lanes are clear of the pavement',()=>{
  for(const t of [[-81.6,-280.2,305],[-61.3,-302.3,300],[-45.3,-326.3,295]]) {
    const site=window.AUS.roads.lampSite(...t);
    assert.ok(site && window.AUS.roads.clear(...site,0.4));
  }
});

test('the two carriageways stay separated through the garage lane addition and the exit merge',()=>{
  const {roads}=window.AUS;
  const sections=roads.sections(field.roads);
  const run=id=>sections.find(r=>r.road===field.roads[id]);
  for(const [left,right] of [[[234,1771],808],[[1417],807]]) {
    const edge=left.flatMap(id=>{
      const r=run(id);
      return r.pts.map((_,j)=>r.xy(j,0.6-r.widths[j]));
    });
    const r=run(right);
    for(let j=0;j<r.pts.length;j++) {
      const d=Math.min(...edge.slice(1).map((q,i)=>util.segDist(r.pts[j],edge[i],q)));
      assert.ok(d>=r.widths[j]-0.7,'overlapping lanes on '+right);
    }
  }
  const medians=roads.medians(sections,field.roads);
  assert.equal(medians.length,3);
  for(const nose of medians) for(const [a,b] of nose) {
    assert.ok(util.dist(a,b)<=3.25);
    assert.equal(roads.clear((a[0]+b[0])/2,(a[1]+b[1])/2,1),false);
  }
});

test('departures traffic follows the ramp, upper curb and exit back to street level', () => {
  const lanes = pieces.context.terminalTraffic(util,field.roads);
  const deck=roadProfile(util,false);
  const upper=lanes.filter(l=>l.departure);
  assert.ok(upper.some(l=>l.departure==='through'));
  assert.equal(upper.filter(l=>l.departure==='dropoff').length,16);
  for (const lane of upper) {
    assert.equal(lane.pose(0)[1],0.015);
    assert.equal(lane.pose(lane.length)[1],0.015);
    let curbSamples=0;
    for(let d=0;d<lane.length-1;d++) {
      const [x,y,z,yaw,pitch]=lane.pose(d);
      assert.ok([x,y,z,yaw,pitch].every(Number.isFinite));
      assert.ok(Math.abs(pitch)<0.1);
      if (x < -550 || x > -300) continue;
      const k=deck.pts.findIndex(p=>p[0]>=x);
      const offset = util.segDist([x,z],deck.pts[k-1],deck.pts[k]);
      const turning=lane.departure==='dropoff' && Math.abs(d-lane.goal)<31;
      assert.ok(offset>2.3 && offset<(turning?7.15:2.5));
      assert.ok((z<deck.pts[k][1])===(lane.departure==='through'));
      const crossing=pieces.context.parking.crossings.find(i=>Math.abs(deck.pts[i][0]-x)<6.2);
      if(crossing===undefined)assert.equal(y,5.85);
      else{
        assert.ok(y>=5.85 && y<=6);
        if(Math.abs(deck.pts[crossing][0]-x)<2.7)assert.equal(y,6);
      }
      assert.ok(Math.cos(yaw)>(turning?0.96:0.99));
      assert.ok(lane.pose(d+lane.speed)[0]>x+5);
      curbSamples++;
    }
    assert.ok(curbSamples>=245);
  }
});

test('Presidential Boulevard carries three through lanes and two slip lanes over Employee Avenue',()=>{
  const crossing=window.AUS.roads.boulevardCrossings(field.roads);
  const [span,...approaches]=crossing.runs.slice(0,4);
  assert.equal(span.lanes,5);
  assert.equal(crossing.members.size,13);
  assert.deepEqual(approaches.map(r=>r.lanes),[1,3,1]);
  assert.equal(window.AUS.roads.sections(field.roads).some(r=>crossing.members.has(r.road)),false);
  for(const r of approaches){
    const last=r.pts.length-1;
    assert.equal(r.tops[0],0.018);
    assert.equal(r.tops[last],span.tops[0]);
    for(const side of [-1,1]){
      const p=r.xy(last,r.edge(last,side));
      const q=span.xy(0,2*3.55*r.side+r.edge(last,side));
      assert.ok(util.dist(p,q)<1e-6);
    }
  }
  const lower=field.roads[2536];
  assert.equal(lower.name,'Employee Avenue');
  assert.ok(!crossing.members.has(lower));
  for(let i=0;i<span.pts.length;i++){
    for(let off=-9;off<=9;off++){
      if(util.segDist(span.xy(i,off),...lower.p)>4.2) continue;
      assert.ok(span.stations[i]>-19 && span.stations[i]<19);
      assert.ok(span.tops[i]-1.05>5);
    }
  }
});

test('all five vehicle paths follow the bridge grade and keep separate lanes',()=>{
  const traffic=window.AUS.roads.boulevardCrossings(field.roads).traffic.slice(0,5);
  assert.equal(traffic.length,5);
  for(const [i,points] of traffic.entries()){
    assert.equal(points[0][2],0.018);
    assert.equal(points.at(-1)[2],0.018);
    assert.ok(Math.max(...points.map(p=>p[2]))>6);
    const other=traffic[i-1];
    for(let k=1;k<points.length;k++){
      const p=points[k],q=points[k-1], distance=util.dist(p,q);
      assert.ok(distance>0 && distance<3.5);
      assert.ok(Math.abs(p[2]-q[2])/distance<0.08);
      if(other) for(let j=1;j<other.length;j++)
        assert.ok(util.segDist(p,other[j-1],other[j])>3.4);
    }
  }
});

test('both Presidential Boulevard decks leave Hotel Drive open underneath',()=>{
  const {roads}=window.AUS;
  const {members,runs}=roads.boulevardCrossings(field.roads);
  const lower=roads.sections(field.roads).filter(r=>[field.roads[283],field.roads[2590]].includes(r.road));
  assert.equal(lower.length,2);
  assert.ok(lower.every(r=>!members.has(r.road)));
  const decks=runs.filter(r=>r.open && r.lanes===3);
  assert.equal(decks.length,2);
  for(const r of decks){
    const [first,last]=r.open;
    assert.ok(util.dist(r.pts[first],r.pts[last])>26);
    let crossings=0;
    for(let i=0;i<r.pts.length;i++){
      for(const side of [-1,0,1]){
        const p=r.xy(i,r.edge(i,1)*side);
        const overRoad=lower.some(l=>l.pts.some((q,k)=>k && util.segDist(p,l.pts[k-1],q)<l.widths[k]+1));
        if(!overRoad) continue;
        crossings++;
        assert.ok(i>first && i<last,'support inside the lower carriageway');
        assert.ok(r.tops[i]-1.05>5,'clearance below the girders');
      }
    }
    assert.ok(crossings>8);
  }
});

test('all six Hotel Drive overpass lanes carry moving vehicles continuously across the deck',()=>{
  const {roads}=window.AUS, network=roads.boulevardCrossings(field.roads);
  const routes=pieces.context.terminalTraffic(util,field.roads).slice(-network.traffic.length);
  assert.equal(routes.length,8);
  for(const i of [1,2,3,5,6,7]){
    const route=routes[i];
    const deck=network.runs.find(r=>r.road===field.roads[i<5?138:137]);
    const offset=((i<5?i-1:i-5)-1)*3.55;
    let d=0;
    for(let k=0;k<deck.pts.length;k++){
      const p=deck.xy(k,offset);
      if(k) d+=util.dist(p,deck.xy(k-1,offset));
      const [x,y,z,yaw,pitch]=route.pose(d);
      assert.ok(util.dist([x,z],p)<1e-5);
      assert.ok(Math.abs(y-deck.tops[k])<1e-5);
      assert.ok(Math.abs(pitch)<0.085 && Number.isFinite(yaw));
    }
    assert.ok(route.pose(0)[1]<0.03 && route.pose(route.length)[1]<0.03);
  }
  const slip=roads.path(field.roads[571],field.roads);
  for(const p of network.traffic[1]) for(let i=1;i<slip.length;i++)
    assert.ok(util.segDist(p,slip[i-1],slip[i])>3.45,'exit crosses the elevated lanes');
});

test('Hotel Drive vehicles remain inside the opposing through lanes at the turn pocket',()=>{
  const {roads}=window.AUS;
  const r=roads.sections(field.roads).find(s=>s.road===field.roads[2590]);
  assert.ok(r.turn.includes(1));
  for(const side of [1,-1]){
    const lane=roads.surfaceLane(side===1?r.pts.slice().reverse():r.pts,-1.85,field.roads);
    if(side===1) lane.reverse();
    lane.forEach((p,i)=>{
      const offset=util.dist(r.pts[i],p);
      assert.ok(offset-1.6*r.turn[i]>1.5 && r.widths[i]-offset>2);
    });
  }
});

test('SH 71 carries six traffic lanes continuously over both interchanges',()=>{
  const {runs,traffic}=window.AUS.roads.highway(field.roads);
  assert.equal(runs.length,2);
  assert.equal(traffic.length,6);
  for(const [direction,r] of runs.entries()){
    assert.ok(r.stations.at(-1)>1500);
    assert.ok(r.pts.some(([x])=>x>450) && r.pts.some(([,z])=>z< -1500));
    assert.equal(r.spans.length,2);
    for(let i=0;i<r.pts.length;i++){
      if(i){
        const step=util.dist(r.pts[i],r.pts[i-1]);
        assert.ok(step<=4.01);
        assert.ok(Math.abs(r.tops[i]-r.tops[i-1])<=step*0.065);
      }
      for(const l of [0,1,2]){
        const off=(l-1)*3.55;
        assert.deepEqual(traffic[3*direction+l][i],[...r.xy(i,off),r.tops[i]]);
        assert.ok(off-1.3>r.edge(i,-1) && off+1.3<r.edge(i,1));
      }
    }
  }
});

test('SH 71 bridge ends clear the lower streets at Presidential and Spirit of Texas',()=>{
  const api=window.AUS.roads;
  for(const r of api.highway(field.roads).runs){
    for(const [a,b] of r.spans){
      const streets=r.pts[a][0]>0 ? [164,467,1085,1406,1437,1512,1465,1532,1718] :
        [74,896,895,107,108,1434,1439,2532,1517];
      for(let i=a;i<=b;i++) assert.ok(r.tops[i]-1.05>5.3);
      for(const i of [a,b]){
        for(let off=r.edge(i,-1);off<=r.edge(i,1);off+=0.5){
          const p=r.xy(i,off);
          for(const id of streets){
            const road=field.roads[id];
            for(let k=1;k<road.p.length;k++)
              assert.ok(util.segDist(p,road.p[k-1],road.p[k])>api.width(road)/2+1,'abutment at road '+id);
          }
        }
      }
    }
  }
});

test('SH 71 frontage roads share pavement edges at lane changes and across tile boundaries',()=>{
  const runs=window.AUS.roads.sections(field.roads);
  const find=id=>runs.find(r=>r.road===field.roads[id]);
  for(const road of field.roads.filter(r=>r.name==='East State Highway 71 Service Road'))
    assert.ok(runs.some(r=>r.road===road));
  for(const [a,b] of [[10,804],[804,1436],[1436,1437],[1437,1406],[1512,1511],[1511,109],[9,499],[1434,1513],[1513,1435]]){
    const from=find(a), to=find(b);
    for(const side of [-1,1]){
      const end=from.xy(from.pts.length-1,side*from.widths.at(-1)), start=to.xy(0,side*to.widths[0]);
      assert.ok(util.dist(end,start)<0.01,'seam '+a+' to '+b);
    }
  }
});

test('arrivals pavement meets the curb and the bypass with clear, marked lanes',()=>{
  const roads=field.roads, runs=window.AUS.roads.sections(roads);
  const find=id=>runs.find(r=>r.road===roads[id]);
  const exit=find(1400), bypass=find(806), link=find(399);
  const last=exit.pts.length-1, join=bypass.pts.findIndex(p=>util.dist(p,exit.pts[last])<0.01);
  assert.ok(join>0);
  for(const side of [-1,1]){
    const start=exit.xy(0,side*exit.widths[0]);
    assert.ok(exit.pavement.some(p=>util.dist(p,start)<0.01));
    const end=exit.xy(last,side*exit.widths[last]);
    assert.ok(util.dist(end,bypass.xy(join,side*bypass.widths[join]))<0.01);
  }
  const paint=pieces.landside.roadPaint(roads,runs);
  assert.equal(link.lanes,1);
  for(const yellow of [true,false])
    assert.ok(paint.filter(s=>s.road===link.road && s.yellow===yellow).length>20);
  const {deck,piers,exitStart}=pieces.context.arrivalProfile(util,roads);
  for(const i of piers.filter(i=>i>=exitStart && deck.pts[i][0]<-250)){
    const off=pieces.context.outerPier(deck.pts[i][0],deck.widths[i]);
    const column=util.offset(deck.pts,off)[i];
    for(const {road,corners} of paint){
      if(road!==exit.road && road!==bypass.road) continue;
      for(let j=0;j<4;j++)
        assert.ok(util.segDist(column,corners[j],corners[(j+1)%4])>1,'stripe at pier '+i);
    }
  }
});

test('arrivals traffic stays at street level, clears supports and reaches the exit',()=>{
  const model=pieces.context;
  const {deck,piers,stops}=model.arrivalProfile(util,field.roads);
  assert.equal(stops.length,12);
  const columns=piers.flatMap(i=>[model.innerPier(deck.pts[i][0],deck.widths[i]),model.outerPier(deck.pts[i][0],deck.widths[i])]
    .map(off=>util.offset(deck.pts,off)[i]));
  const routes=model.terminalTraffic(util,field.roads).filter(r=>r.arrival);
  assert.ok(routes.some(r=>r.arrival==='through'));
  for(const route of routes){
    assert.ok(route.pose(0)[0]<-750 && route.pose(route.length)[0]>-100);
    for(let d=0;d<route.length;d+=0.5){
      const [x,y,z,yaw]=route.pose(d);
      assert.ok(y>=0 && y<0.1 && Math.cos(yaw)>0);
      if(x< -690 || x> -210) continue;
      for(const p of columns){
        if(Math.abs(p[0]-x)>6) continue;
        // A long car including mirrors, plus the radius of a concrete pier.
        const dx=p[0]-x, dz=p[1]-z;
        const along=Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw));
        const across=Math.abs(dx*Math.sin(yaw)+dz*Math.cos(yaw));
        assert.ok(along>3.65 || across>1.85,'column at '+p+' on lane '+x+','+z);
      }
    }
  }
});

for(const kind of ['pickup','dropoff']) test(kind+' cars pull over, dwell, merge and maintain space for an entire cycle',()=>{
  const routes=pieces.context.terminalTraffic(util,field.roads).filter(r=>r.arrival===kind || r.departure===kind);
  assert.ok(routes.length>0);
  const period=routes[0].period;
  const {deck}=pieces.context.arrivalProfile(util,field.roads);
  for(const r of routes){
    const [x,y,z]=r.pose(r.goal);
    if(kind==='dropoff'){
      assert.equal(y,5.85);
      assert.ok(Math.abs(x-pieces.context.dropoffs[r.zone].x)<6.3);
    }
    const offset=Math.min(...deck.pts.slice(1).map((p,i)=>util.segDist([x,z],deck.pts[i],p)));
    assert.ok(offset>6.8 && offset<7.4);
    let stationary=0, prev=0;
    for(let t=0;t<period;t+=0.25){
      const d=r.distance(t);
      assert.ok(d>=prev && d-prev<1.5);
      if(d===r.goal) stationary+=0.25;
      prev=d;
    }
    assert.ok(stationary>=8 && stationary<=10);
    assert.ok(Math.abs(r.distance(period)-r.length)<0.001);
  }
  for(let t=0;t<period;t+=0.25){
    const cars=routes.map(r=>r.pose(r.distance((r.start+t)%period)));
    for(const [i,[x,,z]] of cars.entries()){
      for(let j=0;j<i;j++) assert.ok(Math.hypot(cars[j][0]-x,cars[j][2]-z)>7);
    }
  }
});

test('public traffic stays clear of aircraft aprons even when stands are empty',async()=>{
  await import('../airport/pieces/vehicles.js');
  const aprons=field.aprons.map(a=>a.p).concat(window.AUS.westInfill);
  const clear=p=>assert.ok(!aprons.some(ring=>util.inside(p,ring)),'passenger car on apron at '+p);
  // Road 47 crosses the stand leads near Gate 27 inside the scenery rectangle.
  assert.equal(zoneOf(-711,-109),'landside');
  assert.ok(aprons.some(r=>util.inside([-711,-109],r)));
  const {traffic,items}=pieces.vehicles.layout([],[],window.AUS.data,util,field);
  for(const car of items.filter(r=>r.group==='lot'))
    assert.equal(zoneOf(car.x,car.z),'airside','duplicate parking layer in public lots');
  const paths=new Set(traffic.filter(t=>t.zone==='landside').map(t=>t.path));
  assert.ok(paths.size>0);
  for(const path of paths) for(const p of util.resample(path,1)) clear(p);
  for(const lane of pieces.context.terminalTraffic(util,field.roads)){
    for(let d=0;d<lane.length;d++){
      const [x,,z]=lane.pose(d);
      clear([x,z]);
    }
  }
});

test('the east surface lot has a paved footprint under every marked stall',()=>{
  const {parking,parkingPlan}=pieces.context;
  const {stalls}=parkingPlan(util,field.roads);
  assert.equal(stalls.length,42);
  for(const [i,s] of stalls.entries()){
    for(const corner of s.quad)assert.ok(util.inside(corner,parking.lot));
    assert.ok(util.dist(s.quad[0],s.quad[1])>=2.99);
    assert.ok(util.dist(s.quad[0],s.quad[3])>=5.89);
    for(const other of stalls.slice(i+1))assert.ok(util.dist(s.p,other.p)>2.95);
  }
});

test('the covered links join Blue to Red and two raised crossings reach departures',()=>{
  const {parking,parkingPlan,dropoffs}=pieces.context;
  const {crossings,passage,redBack,blueFront}=parkingPlan(util,field.roads);
  const deck=roadProfile(util,false);
  assert.equal(crossings.length,2);
  for(const {x,z,i,from,to} of crossings){
    assert.ok(Math.abs(z-to-9.5)<0.1);
    assert.ok((2*parking.red-deck.tops[i])/(to-from)<0.025);
    assert.ok(passage('Red',[x,from]));
    assert.equal(deck.tops[i],6);
    for(const zone of dropoffs)assert.ok(Math.abs(zone.x-x)>13);
  }
  for(const x of parking.blueWalks){
    assert.ok(passage('Blue',[x,blueFront(x)]));
    assert.ok(passage('Red',[x,redBack(x)]));
    assert.ok((2*parking.blue-2*parking.red)/(redBack(x)-blueFront(x))<0.05);
  }
});

test('garage routes follow their ramps and clear the garage entrances',()=>{
  const {parking,parkingPlan,terminalTraffic}=pieces.context;
  const {paths,passage}=parkingPlan(util,field.roads);
  const routes=terminalTraffic(util,field.roads).filter(r=>r.garage);
  assert.deepEqual(routes.map(r=>r.garage),['Red','Blue entry','Blue exit']);
  for(const path of paths){
    const key=path.name.startsWith('Red')?'Red':'Blue';
    const ring=field.buildings.find(b=>b.name?.endsWith(key+' Garage')).p;
    for(const [i,p] of path.pts.entries()){
      if(util.inside(p,ring))assert.ok(passage(key,p,0.6),path.name+' at '+p);
      if(!i) continue;
      const step=util.dist(p,path.pts[i-1]);
      assert.ok(step>0 && step<1.6);
      assert.ok(Math.abs(path.tops[i]-path.tops[i-1])<step*0.12);
    }
  }
  for(const l of routes){
    const target=l.garage==='Red'?parking.red:l.garage==='Blue entry'?0:parking.blue;
    let peak=0;
    for(let d=0;d<l.length;d+=0.5){
      const [x,y,z,angle,pitch]=l.pose(d);
      assert.ok([x,y,z,angle,pitch].every(Number.isFinite));
      assert.ok(Math.abs(pitch)<0.12);
      peak=Math.max(peak,y);
    }
    assert.ok(Math.abs(peak-target)<0.05);
    assert.ok(l.pose(l.length)[1]<0.05);
  }
});

test('garage exits join the nearest through lanes and the parking roads reach the next paved section',()=>{
  const R=field.roads,runs=window.AUS.roads.sections(R);
  const find=id=>runs.find(r=>r.road===R[id]);
  const clearance=(p,r)=>Math.min(...r.pts.slice(1).map((v,i)=>util.segDist(p,r.pts[i],v)-r.widths[i]));
  for(const [id,to,start] of [[294,1417],[443,1363],[983,1361],[1104,1443],[858,1362],
    [237,1290,true],[1290,1289],[1715,1716],[1716,1742],[1742,983],[2196,2197,true],
    [1245,1446],[1101,1103,true],[612,616],[2198,991],[1105,237],[1106,1107]]){
    const r=find(id), next=find(to), i=start?0:r.pts.length-1;
    for(const offset of [-1,0,1]) assert.ok(clearance(r.xy(i,offset),next)<0,'gap '+id+' to '+to);
  }
  const {paths}=pieces.context.parkingPlan(util,R);
  const red=paths.find(p=>p.name==='Red exit'), rental=paths.find(p=>p.name==='Rental return');
  assert.ok(util.dist(red.pts[red.flat],find(294).pts[0])<0.01);
  assert.ok(util.dist(rental.pts[0],find(1243).pts.at(-1))<0.01);
  assert.ok(rental.pts.at(-1)[0]>-425 && Math.abs(rental.tops.at(-1)-3.8)<0.05);
});

test('rental flyover supports clear the lanes below',()=>{
  const runs=window.AUS.roads.sections(field.roads);
  const {pts,tops,lead}=roadProfile(util,true);
  let d=lead;
  for(let i=1;i<pts.length;i++){
    d+=util.dist(pts[i-1],pts[i]);
    if(d<22 || tops[i]<4.2 || (pts[i][0]>-52 && pts[i][0]<-16))continue;
    d=0;
    for(const run of runs) for(let k=1;k<run.pts.length;k++){
      assert.ok(util.segDist(pts[i],run.pts[k-1],run.pts[k])>run.widths[k]+0.7,
        'pier '+i+' near street '+field.roads.indexOf(run.road));
    }
  }
});

test('rental ramp carries a car up to the roof, around the drum and out to the surface road',()=>{
  const model=pieces.context, exit=roadProfile(util,true);
  const ramp=model.rentalSpiral(util,exit);
  const {pts,tops,entry,bottom,steps}=ramp;
  const route=model.terminalTraffic(util,field.roads).find(r=>r.spiral);
  assert.ok(route && route.count>0);
  assert.equal(tops.at(-1),exit.tops[0]);
  for(const side of [-1,1]){
    const a=util.offset(pts,side*ramp.widths.at(-1)/2).at(-1);
    const b=util.offset(exit.pts,side*exit.widths[0]/2)[0];
    assert.ok(util.dist(a,b)<0.001,'flyover edge gap');
  }
  assert.ok(tops[0]<16 && tops[entry]>=19 && tops[bottom]===9);
  let d=0;
  for(let i=1;i<pts.length;i++){
    const ds=util.dist(pts[i-1],pts[i]);
    assert.ok(ds>0 && Math.abs(tops[i]-tops[i-1])/ds<0.1);
    if(i>entry && i<=bottom)assert.ok(tops[i]<tops[i-1]);
    if(i>=entry+steps && i<=bottom){
      assert.ok(util.dist(pts[i],pts[i-steps])<0.001);
      assert.ok(tops[i-steps]-tops[i]-0.38>3,'headroom above the lower turn');
    }
    d+=ds;
    const [x,y,z]=route.pose(d);
    assert.ok(util.dist([x,z],pts[i])<0.001 && Math.abs(y-tops[i])<0.001);
  }
  const [x,y,z]=route.pose(route.length);
  assert.ok(util.dist([x,z],window.AUS.roads.path(field.roads[858]).at(-1))<0.001);
  assert.ok(y<0.02);
});

test('parking aisles, Employee Avenue and the west service loops meet across a car width',()=>{
  const roads=field.roads, runs=window.AUS.roads.sections(roads);
  const run=id=>runs.find(r=>r.road===roads[id]);
  for(const [id,a,b] of [[620,642,624],[621,642,630],[630,631,624],[639,642,642],
    [716,2564,237],[719,2564,237],[717,296,296],[718,717,296],[1673,717,717],
    [299,244,237],[592,1808,1382],[2589,1808,244],[1835,106,106],
    [2083,106,1835],[2081,2082,2083],[2082,2083,2081]]){
    const road=run(id);
    for(const [index,other] of [[0,a],[road.pts.length-1,b]]){
      const to=run(other);
      for(const off of [-1,0,1]){
        const point=road.xy(index,off);
        assert.ok(to.pts.some((q,i)=>i && util.segDist(point,to.pts[i-1],q)<to.widths[i]),
          'disconnect from '+id+' to '+other);
      }
    }
    const nearby=field.buildings.filter(b=>b.p.some(p=>road.pts.some(q=>util.dist(p,q)<35)));
    for(let i=0;i<road.pts.length;i++)for(const offset of [-2,0,2]){
      assert.ok(!nearby.some(b=>util.inside(road.xy(i,offset),b.p)),'building in road '+id);
    }
  }
});

test('the perimeter service lane clears departure supports and the west blast screen',()=>{
  const {westDrive,westBlast}=window.AUS, model=pieces.context;
  const {deck,piers}=model.arrivalProfile(util,field.roads);
  assert.deepEqual(window.AUS.roads.path(field.roads[2080]),westDrive);
  assert.deepEqual(westDrive[0],field.roads[2083].p[4]);
  const clear=(p,w)=>westDrive.slice(1).every((q,i)=>util.segDist(p,westDrive[i],q)>w);
  for(const i of piers){
    for(const side of [model.innerPier,model.outerPier]){
      const column=util.offset(deck.pts,side(deck.pts[i][0],deck.widths[i]))[i];
      assert.ok(clear(column,3.45+0.65),'support at '+column);
    }
  }
  for(const p of util.resample(westBlast,2))assert.ok(clear(p,3.45+2));
});

test('the unified rental deck meets its ramp well and both spiral destinations',()=>{
  const {rentalSpiral,parking,terminalTraffic}=pieces.context;
  const {level,floors,outline,well}=parking.rental;
  const ramp=rentalSpiral(util), {bottom,lower}=ramp;
  assert.ok(well.every(p=>util.inside(p,outline)));
  assert.ok(Math.abs(ramp.tops[ramp.well]-level*(floors-1))<0.05);
  assert.ok(Math.abs(ramp.tops[ramp.landing]-level*floors)<0.05);
  assert.ok(util.dist(ramp.pts[bottom],lower.pts[0])<0.001);
  assert.equal(ramp.tops[bottom],lower.tops[0]);
  assert.ok(lower.tops.at(-1)<0.04);
  const street=terminalTraffic(util,field.roads).find(r=>r.rental);
  let distance=street.distances[bottom];
  for(let i=1;i<lower.pts.length;i++){
    const ds=util.dist(lower.pts[i-1],lower.pts[i]);
    const fall=lower.tops[i-1]-lower.tops[i];
    assert.ok(ds>0 && fall>=0 && fall/ds<0.09);
    if(i>=lower.steps && i<=lower.end){
      assert.ok(lower.tops[i-lower.steps]-lower.tops[i]>3.2);
    }
    distance+=ds;
    const [x,y,z]=street.pose(distance);
    assert.ok(util.dist([x,z],lower.pts[i])<0.001 && Math.abs(y-lower.tops[i])<0.001);
  }
  const [x,y,z]=street.pose(street.length);
  assert.ok(util.dist([x,z],window.AUS.roads.path(field.roads[983]).at(-1))<0.001 && y<0.04);
});

test('cars stay separated on shared turns and alternate exits every eight seconds',()=>{
  const routes=pieces.context.terminalTraffic(util,field.roads).filter(r=>r.rental||r.spiral);
  assert.equal(routes.length,2);
  for(const r of routes)assert.ok(Math.abs(r.distance(r.period)-r.length)<0.001);
  for(let t=0;t<16;t+=0.1){
    const cars=routes.flatMap(r=>Array.from({length:r.count},(_,i)=>
      r.pose(r.distance((r.phase(i)+t)%r.period))));
    for(let i=0;i<cars.length;i++)for(let j=0;j<i;j++){
      const [x,y,z]=cars[i], [X,Y,Z]=cars[j];
      assert.ok(Math.abs(y-Y)>2.15 || Math.hypot(x-X,z-Z)>6,'rental traffic conflict');
    }
  }
});

test('rental street joins match at both shoulders and neither lot covers the carriageway',()=>{
  const api=window.AUS.roads, runs=api.sections(field.roads);
  const find=id=>runs.find(r=>r.road===field.roads[id]);
  for(const [a,b] of [[1715,1716],[1716,1742],[1742,983]]){
    const from=find(a),to=find(b);
    for(const side of [-1,1]){
      assert.ok(util.dist(from.xy(from.pts.length-1,from.widths.at(-1)*side),
        to.xy(0,to.widths[0]*side))<0.01,'road edge gap at '+a);
    }
  }
  for(const outer of [false,true]){
    const polygon=api.rentalLot(field,outer);
    for(const [x,z] of find(237).pts){
      if(x>-330 && x<-150 && z>-430)assert.ok(!util.inside([x,z],polygon));
    }
  }
});

test('the eastern roof aisle returns to the through lane and meets the spiral entrance',()=>{
  const model=pieces.context, aisle=model.rentalRoof(util), ramp=model.rentalSpiral(util);
  const {outline,well}=model.parking.rental;
  const thru=aisle.filter(([x,z])=>z<-373.7 && x<-180);
  assert.ok(thru.slice(1).some((q,i)=>util.segDist(aisle[0],thru[i],q)<0.01));
  assert.ok(util.dist(aisle.at(-1),ramp.pts[ramp.entry-1])<0.01);
  for(const side of [-1,1]){
    for(const p of util.offset(aisle,side*1.2)){
      assert.ok(!util.inside(p,well));
      if(p[0]>-216.5)assert.ok(util.inside(p,outline));
    }
  }
});

test('west service traffic returns to the apron clear of the terminal facade',()=>{
  const {westDrive,westFence,westAisle,roads}=window.AUS;
  assert.deepEqual(westDrive.at(-1),roads.path(field.roads[47],field.roads).at(-1));
  assert.deepEqual(westDrive.at(-1),westAisle.at(-1));
  const terminal=field.buildings.find(b=>b.name?.includes('Barbara Jordan Terminal')).p;
  for(const path of [westDrive,westFence,westAisle]){
    for(const p of util.resample(path,0.5)){
      assert.ok(!util.inside(p,terminal));
      assert.ok(terminal.every((q,i)=>util.segDist(p,q,terminal[(i+1)%terminal.length])>8));
    }
  }
});

test('terminal trips have continuous poses and reset only inside garages or beyond the central roads',()=>{
  const routes=pieces.context.publicTraffic(util,field.roads).filter(r=>!r.highway);
  assert.deepEqual(new Set(routes.map(r=>r.garage).filter(Boolean)),new Set(['Red','Blue entry','Rental return']));
  for(const r of routes){
    const [x,y,z]=r.pose(0),[X,Y,Z]=r.pose(r.length);
    assert.ok(z< -800 || (x===-256 && y>15));
    assert.ok(Z< -800);
    assert.ok(Math.abs(r.distance(r.period)-r.length)<1e-5);
    let d=0,p=r.pose(d);
    for(let t=.25;t<r.period;t+=.25){
      const next=r.distance(t),q=r.pose(next);
      assert.ok(next>=d-1e-5 && next-d<3.5);
      assert.ok(Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])<3.5);
      d=next;p=q;
    }
  }
});

test('cars keep their separation through the garage forks, curb stops and exit merges',()=>{
  const cars=[];
  for(const route of pieces.context.publicTraffic(util,field.roads)){
    if(route.highway)continue;
    for(let i=0;i<route.count;i++)cars.push({route,phase:route.phase(i)});
  }
  // Sample the full pickup cycle. A 5.7 x 2.28 m envelope also covers
  // larger vehicles than the small sedans assigned to the garage ramps.
  for(let tick=0;tick<1320;tick++){
    const cells=new Map();
    for(const car of cars){
      const r=car.route,t=(car.phase+tick/4)%r.period;
      const [x,y,z,a]=r.pose(r.distance(t));
      const c=Math.cos(a),s=-Math.sin(a),key=Math.floor(x/8)*10000+Math.floor(z/8);
      for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
        const nearby=cells.get(key+10000*j+k);
        if(!nearby)continue;
        for(const b of nearby){
          const u=x-b.x,v=z-b.z;
          if(Math.abs(u)>6.2||Math.abs(v)>6.2||Math.abs(y-b.y)>2.2)continue;
          const C=Math.abs(c*b.c+s*b.s),S=Math.abs(s*b.c-c*b.s);
          const L=2.85*(1+C)+1.14*S,W=1.14*(1+C)+2.85*S;
          if(Math.abs(c*u+s*v)<L && Math.abs(s*u-c*v)<W &&
             Math.abs(b.c*u+b.s*v)<L && Math.abs(b.s*u-b.c*v)<W)
            assert.fail('vehicle overlap at '+[x,z]+' after '+tick/4+' seconds');
        }
      }
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push({x,y,z,c,s});
    }
  }
});

test('the final exit taper and the hotel bridge share both pavement edges',()=>{
  const roads=window.AUS.roads;
  const end=roads.sections(field.roads).find(r=>r.road===field.roads[333]);
  const span=roads.boulevardCrossings(field.roads).runs.find(r=>r.road===field.roads[137]);
  for(const s of [-1,1]){
    const p=end.xy(end.pts.length-1,s*end.widths.at(-1));
    assert.ok(util.dist(p,span.xy(0,span.edge(0,s)))<1e-6);
  }
});

test('all rendered vehicle clocks advance across joins and wrap without invalid poses',()=>{
  const routes=pieces.context.publicTraffic(util,field.roads);
  assert.ok(routes.some(r=>r.spiral) && routes.some(r=>r.rental) && routes.some(r=>r.highway));
  for(const r of routes){
    assert.ok(r.period>0 && r.count>0);
    for(let i=0;i<r.count;i++){
      let clock=r.phase(i);
      assert.ok(clock>=0 && clock<r.period);
      for(const dt of [0,1/60,.125,5,2*r.period+10]){
        clock=(clock+dt)%r.period;
        const d=r.distance(clock);
        assert.ok(d>=0 && d<=r.length+1e-6);
        assert.ok(r.pose(d).every(Number.isFinite));
      }
    }
  }
});

test('exit lanes follow both branches of the Presidential Boulevard fork',()=>{
  const roads=window.AUS.roads;
  const surface=roads.sections(field.roads);
  const bridge=roads.boulevardCrossings(field.roads).runs.find(r=>r.road===field.roads[137]);
  for(const [id,offset,side] of [[751,-3.55,-1],[777,1.775,1]]){
    const branch=surface.find(r=>r.road===field.roads[id]);
    const end=bridge.pts.length-1;
    assert.ok(util.dist(branch.xy(0,0),bridge.xy(end,offset))<0.001);
    assert.ok(util.dist(branch.xy(0,side*branch.widths[0]),bridge.xy(end,bridge.edge(end,side)))<0.001);
  }
});

test('garage and terminal cars blend speed through changes of road and grade',()=>{
  for(const route of pieces.context.publicTraffic(util,field.roads)){
    if(route.highway)continue;
    let last;
    for(let t=0;t<route.period-.1;t+=.1){
      const speed=(route.distance(t+.1)-route.distance(t))*10;
      if(last!=null)assert.ok(Math.abs(speed-last)<0.4,'abrupt speed change at '+t);
      last=speed;
    }
  }
});

test('garage approach walls end at the openings and the aisles are reserved for driving',()=>{
  const {paths,interiors,passage}=pieces.context.parkingPlan(util,field.roads);
  const byName=name=>paths.find(p=>p.name===name);
  for(const name of ['Rental return','Blue entry','Blue exit']){
    const path=byName(name);
    const changes=path.onDeck.flatMap((v,i,a)=>i>1 && v!==a[i-1]?[i-1]:[]);
    assert.equal(changes.length,1);
    const [x,z]=path.pts[changes[0]];
    const delta=name==='Rental return'?x+425:z+354+(x+713.7)*0.021;
    assert.ok(Math.abs(delta)<0.03,name+' threshold');
  }
  for(const path of interiors){
    const poly=path.key==='West'?pieces.context.parking.rental.outline:
      field.buildings.find(b=>b.name?.endsWith(path.key+' Garage')).p;
    for(const side of [0,-1.2,1.2])
      for(const p of util.offset(path.pts,side)){
        assert.ok(util.inside(p,poly),path.name+' outside slab at '+p);
        assert.ok(passage(path.key,p),path.name+' crosses parking at '+p);
      }
    for(let i=1;i<path.pts.length;i++){
      const ds=util.dist(path.pts[i],path.pts[i-1]);
      assert.ok(ds>0 && ds<1.6);
      assert.ok(Math.abs(path.tops[i]-path.tops[i-1])<0.11*ds);
    }
  }
});

test('one car stays on the same journey from the entrance through the garage and out',()=>{
  const model=pieces.context, trips=model.publicTraffic(util,field.roads);
  const plan=model.parkingPlan(util,field.roads);
  for(const [entry,name,rise] of [['Blue entry','Blue circulation',3.7],['Rental return','Rental circulation',11.4]]){
    const trip=trips.find(r=>r.garage===entry);
    const path=plan.interiors.find(p=>p.name===name);
    const {start,finish}=trip.interior;
    const pose=t=>trip.pose(trip.distance(t));
    assert.ok(Math.abs(pose(finish)[1]-pose(start)[1]-rise)<0.06);
    for(const [t,index] of [[start,0],[finish,-1]]){
      const [x,y,z]=pose(t);
      assert.ok(util.dist([x,z],path.pts.at(index))<1);
      assert.ok(Math.abs(y-path.tops.at(index))<0.01);
    }
    let prev=pose(start-1);
    for(let t=start-0.9;t<=finish+1;t+=0.1){
      const next=pose(t);
      assert.ok(Math.abs(window.AUS.steer.wrap(next[3]-prev[3]))<0.09);
      assert.ok(Math.hypot(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2])<0.65);
      prev=next;
    }
  }
});

test('both edges of the raised Blue exit meet the surface road',()=>{
  const model=pieces.context, plan=model.parkingPlan(util,field.roads);
  const exit=plan.paths.find(r=>r.name==='Blue exit');
  const street=window.AUS.roads.sections(field.roads).find(r=>r.road===field.roads[1290]);
  for(const side of [-1,1]){
    const end=util.offset(exit.pts,exit.half*side).at(-1);
    assert.ok(util.dist(end,street.xy(0,street.widths[0]*side))<1e-5);
  }
});

test('Blue frontage stays outside the garage and shares continuous edges through the bend',()=>{
  const {roads}=window.AUS, runs=roads.sections(field.roads);
  const byId=i=>runs.find(r=>r.road===field.roads[i]);
  const corner=byId(1684), red=byId(2720).fork;
  const blue=field.buildings.find(b=>b.name.endsWith('Blue Garage')).p;
  const clear=roads.index(field,window.AUS.data).clear;
  for(const [a,b] of [[1399,1684],[1684,1683],[1683,997]]){
    const end=byId(a), start=byId(b);
    for(const side of [-1,1]){
      assert.ok(util.dist(end.xy(end.pts.length-1,side*end.widths.at(-1)),
        start.xy(0,side*start.widths[0]))<0.01);
    }
    for(const side of [-1,1]){
      const edge=end.pts.map((_,i)=>end.xy(i,side*end.widths[i]));
      for(const p of util.resample(edge,0.35)){
        assert.ok(!util.inside(p,blue));
        assert.ok(blue.every((q,i)=>util.segDist(p,q,blue[(i+1)%blue.length])>0.7));
        assert.ok(red.pts.every((q,i)=>!i || util.segDist(p,red.pts[i-1],q)>red.half+0.5));
        assert.equal(clear(...p,0.1),false);
      }
    }
  }
  const stripes=pieces.landside.roadPaint(field.roads,runs);
  assert.equal(stripes.filter(s=>s.road===corner.road).length,2*(corner.pts.length-1));
  for(const s of stripes.filter(s=>s.road===field.roads[2720])){
    for(const p of s.corners)assert.ok(red.pts.every((q,i)=>
      !i || util.segDist(p,red.pts[i-1],q)>red.half-0.1));
  }
});

test('each garage has a single marked climb to its roof and a level turn out of the opening',()=>{
  const {interiors,ramps,passage}=pieces.context.parkingPlan(util,field.roads);
  for(const [key,{x,z,top,half}] of Object.entries(ramps)){
    const paths=interiors.filter(p=>p.key===key);
    const step=key==='Red'?3.2:key==='Blue'?3.7:3.8;
    const near=(a,b)=>Math.abs(a-b)<0.06;
    for(let d=1;d<38;d++){
      const spans=paths.filter(p=>p.pts.some(([a,b],j)=>j && a>=x+d && p.pts[j-1][0]<x+d &&
        near(b,z) && Math.abs(p.tops[j]-(top-step+step*d/38))<0.2));
      assert.equal(spans.length,1,key+' slope at '+d);
      assert.equal(spans[0].half,half);
    }
    const landing=paths.find(p=>p.pts.some(([a,b],j)=>near(a,x+38) && near(b,z) && near(p.tops[j],top)) &&
      near(p.tops.at(-1),top) && Math.abs(p.pts.at(-1)[1]-z)>14);
    assert.ok(landing,key+' landing');
    for(const side of [-1,1]){
      for(const p of util.offset(landing.pts,side*(half-0.2)))assert.ok(passage(key,p));
    }
  }
});

test('the six SH 71 ramps join the outside lane without striping across highway traffic',()=>{
  const api=window.AUS.roads, roads=field.roads;
  const hw=api.highway(roads), streets=api.sections(roads);
  const byId=id=>streets.find(s=>s.road===roads[id]);
  const markings=pieces.landside.roadPaint(roads,streets);
  for(const [id,main] of [[9,180],[219,180],[109,180],[10,1489],[1433,1489],[1407,1489]]){
    const ramp=byId(id), span=hw.runs.find(s=>s.road===roads[main]);
    const {at,split,count}=ramp.junction, end=split?0:ramp.pts.length-1;
    assert.equal(span.tops[at],0.018);
    assert.ok(span.joins.has(split?at:at-1));
    assert.equal(span.outer[at],count);
    for(const side of [1,-1]){
      const actual=ramp.xy(end,side*(ramp.widths[end]-0.6));
      const expected=span.xy(at,-5.325-(side<0?count*3.55:0));
      assert.ok(util.dist(actual,expected)<0.01,'misaligned ramp '+id);
    }
    const strokes=markings.filter(s=>s.road===roads[id]);
    assert.ok(strokes.length>20);
    for(const {corners} of strokes){
      // The through lanes occupy 5.325 m on each side of the axis.
      // Include half the width of the painted stripe at the split.
      const p=corners[0];
      for(let i=1;i<span.pts.length;i++){
        if(util.dist(p,span.pts[i])>12)continue;
        for(const q of corners)assert.ok(util.segDist(q,span.pts[i-1],span.pts[i])>5.2,'ramp '+id);
      }
    }
  }
  for(const [a,b] of [[1432,1433],[4,1407],[1511,109],[9,499],[10,804]]){
    const first=byId(a),next=byId(b),j=first.pts.length-1;
    for(const side of [-1,1])assert.ok(util.dist(first.xy(j,side*first.widths[j]),
      next.xy(0,side*next.widths[0]))<0.01);
  }
});

test('Presidential forks start in separate lanes and Hotel Drive crossings stay unmarked',()=>{
  const api=window.AUS.roads, roads=field.roads, runs=api.sections(roads);
  const all=pieces.landside.roadPaint(roads,runs);
  for(const [id,main,sign] of [[1860,137,1],[571,138,-1]]){
    const slip=runs.find(r=>r.road===roads[id]);
    const bridge=api.boulevardCrossings(roads).runs.find(s=>s.road===roads[main]);
    assert.ok(util.dist(slip.pts[0],bridge.xy(0,sign*7.1))<0.08);
    for(const p of slip.pts.slice(0,20)){
      for(let i=1;i<30;i++)assert.ok(util.segDist(p,bridge.pts[i-1],bridge.pts[i])>6.9);
    }
  }
  assert.equal(all.filter(s=>s.road===roads[282]).length,0);
  for(const [id,end] of [[571,-1],[2590,-1],[1676,-1],[754,0]]){
    const p=roads[id].p.at(end);
    for(const line of all.filter(s=>s.road===roads[id]))
      assert.ok(line.corners.every(q=>util.dist(p,q)>4),'paint across intersection '+id);
  }
});

test('SH 71 cars have staggered headways and lane-specific travel times',()=>{
  const lanes=pieces.context.publicTraffic(util,field.roads).filter(r=>r.highway).slice(0,6);
  assert.equal(lanes.length,6);
  assert.equal(new Set(lanes.map(r=>Math.round(r.period*10))).size,6);
  for(const r of lanes){
    const times=Array.from({length:r.count},(_,i)=>r.phase(i)).sort((a,b)=>a-b);
    const gaps=times.map((t,i)=>(times[i+1]??times[0]+r.period)-t);
    assert.ok(Math.min(...gaps)>3.5);
    assert.ok(Math.max(...gaps)-Math.min(...gaps)>0.5);
  }
});

test('Spirit of Texas and the short Hotel Drive crossing have continuous pavement on both edges',()=>{
  const roads=field.roads, api=window.AUS.roads, runs=api.sections(roads);
  const find=id=>runs.find(r=>r.road===roads[id]);
  const plan=api.spirit(roads);
  assert.equal(plan.span,roads[1855]);
  assert.ok(util.length(plan.span.p)<20);
  const start=plan.hotel.findIndex(p=>util.dist(p,plan.span.p[0])<0.01);
  assert.deepEqual(plan.hotel.slice(start,start+plan.span.p.length),plan.span.p);
  for(const road of plan.members) assert.equal(runs.filter(r=>r.road===road).length,1,'missing or doubled '+roads.indexOf(road));
  for(const chain of [[60,2542,282,284,1856,1855,1676],[73,1679,1677,1678,1760,896,120,1876,196,74,285,1452,1780,1453,1454],[197,106,1471]]){
    for(let i=1;i<chain.length;i++) {
      const a=find(chain[i-1]), b=find(chain[i]);
      for(const side of [-1,1]){
        const end=a.xy(a.pts.length-1,side*a.widths.at(-1));
        assert.ok(util.dist(end,b.xy(0,side*b.widths[0]))<0.01,'road join '+chain[i-1]+' / '+chain[i]);
      }
    }
  }
  const marks=pieces.landside.roadPaint(roads,runs);
  assert.ok(marks.some(s=>s.road===plan.span && s.yellow));
  assert.ok(marks.some(s=>s.road===plan.span && !s.yellow));
  for(const road of plan.unmarked) assert.ok(!marks.some(s=>s.road===road));
});

test('Spirit of Texas divides at the centerline and Hotel Drive turns meet the curb lanes',()=>{
  const roads=field.roads, api=window.AUS.roads, runs=api.sections(roads);
  const parent=runs.find(r=>r.road===roads[197]);
  for(const [id,side] of [[73,1],[1454,-1]]) {
    const r=runs.find(run=>run.road===roads[id]), i=id===73?0:r.pts.length-1;
    assert.ok(util.dist(r.xy(i,r.widths[i]),parent.pts[0])<0.01);
    assert.ok(util.dist(r.xy(i,-r.widths[i]),parent.xy(0,side*parent.widths[0]))<0.01);
  }
  for(const [id,from,to] of [[1674,73,1856],[1675,1856,1678]]){
    const line=api.path(roads[id],roads);
    const offset=(road,side)=>util.offset(roads[road].p,side*1.65);
    assert.ok(util.dist(line[0],from===1856?offset(from,1)[0]:offset(from,-1).at(-1))<0.01);
    assert.ok(util.dist(line.at(-1),offset(to,-1)[0])<0.01);
    for(let i=1;i<line.length;i++) assert.ok(util.dist(line[i],line[i-1])<3.5);
  }
});
