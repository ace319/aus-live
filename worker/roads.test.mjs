import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = {};
for (const file of ['data', 'field', 'kit', 'pieces/roads', 'pieces/context', 'pieces/ground', 'pieces/landside']) {
  await import('../airport/' + file + '.js');
}
const { field, pieces, util, zoneOf } = window.AUS;
const { roadProfile, isTerminalBridge, garageLinks } = pieces.context;

test('both terminal carriageways use a single continuous deck at the departures curb', () => {
  assert.equal(field.roads.filter(isTerminalBridge).length, 7);
  const { pts, widths, tops } = roadProfile(util, false);
  const at = x => pts.findIndex(p => p[0] >= x);
  for (let i = at(-580); i <= at(-273); i++) {
    assert.equal(tops[i], 5.85);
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
  for (const i of [807,1417,1405,238,239]) {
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

test('departures traffic travels along both through lanes, up the ramp and back to street level', () => {
  const lanes = pieces.context.terminalTraffic(util,field.roads);
  const deck=roadProfile(util,false);
  for (const lane of lanes.slice(0,2)) {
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
      assert.ok(offset>2.3 && offset<2.5);
      assert.equal(y,5.85);
      assert.ok(Math.cos(yaw)>0.99);
      assert.ok(lane.pose(d+lane.speed)[0]>x+5);
      curbSamples++;
    }
    assert.ok(curbSamples>=245);
  }
});
