// Shared road geometry for pavement, lane markings, vehicles and trees.
// Coordinates follow the airport's surveyed map in metres (north is -Z).
(() => {
  const A = window.AUS, u = A.util;
  const lane = 3.55;
  const boulevard = r => r.name === 'Presidential Boulevard';
  const serviceRoad = r => r.name === 'East State Highway 71 Service Road';
  function width(r) {
    const k=r.kind;
    if (serviceRoad(r) && r.oneway && r.lanes===1) return 6;
    if (u.garageDrive(r)) return r.lanes===2 ? 8.3 : 5.5;
    if (k==='motorway' || k==='trunk') return Math.max(2,r.lanes||2)*3.6+2;
    if (k==='secondary' || k==='primary') return Math.max(2,r.lanes||2)*lane+1.2;
    if (k.endsWith('_link')) return Math.max(6.5,(r.lanes||1)*lane+1.2);
    if (k==='tertiary' || k==='unclassified') return Math.max(7.4,(r.lanes||2)*3.4+0.8);
    if (k==='residential' || r.service==='parking_aisle') return 6;
    if (r.service==='driveway') return 4.5;
    return r.oneway ? 5.5 : 6.6;
  }

  // Each pair of two-lane roads meets one four-lane section. The map
  // shares one node between all three. Separate their lane centres there
  // and keep the two halves tangent to the four-lane section.
  function branch(parent,road,side,merge) {
    const p=parent.p, node=merge?p[0]:p.at(-1), near=merge?p[1]:p.at(-2);
    const length=u.dist(node,near), dir=near.map((v,i)=>(node[i]-v)/length);
    const normal=[dir[1],-dir[0]];
    const origin=node.map((v,i)=>v+side*normal[i]*lane);
    const points=merge?road.p.slice().reverse():road.p;
    const out=[origin];
    const limit=Math.min(u.length(points),merge?73:49);
    const {p:target,dir:tangent}=u.at(points,limit);
    const handle=limit/3;
    const c1=origin.map((v,i)=>v+dir[i]*handle);
    const c2=target.map((v,i)=>v-tangent[i]*handle);
    for (let d=3;d<limit-0.5;d+=3) {
      const t=d/limit,f=1-t;
      // Preserve at least four lanes as the western pair bends east.
      const flare=merge ? 0 : side*0.83*Math.sin(Math.PI*t)**2;
      out.push(origin.map((v,i)=>f*f*f*v+3*f*f*t*c1[i]+3*f*t*t*c2[i]+t*t*t*target[i]+normal[i]*flare));
    }
    if (u.dist(out.at(-1),target)>0.5) out.push(target);
    let s=0;
    for(let j=1;j<points.length;j++){
      s+=u.dist(points[j-1],points[j]);
      if(s>limit+0.1) out.push(points[j]);
    }
    if(!merge && side<0) {
      // The inner drive gains a third lane at 51 m. Bow the other branch
      // out by up to one lane to keep that taper out of through traffic.
      const pts=u.resample(u.fillet(out,5),2);
      const outer=u.offset(pts,-1);
      let d=0;
      return pts.map((p,i)=>{
        if(i) d+=u.dist(p,pts[i-1]);
        const t=Math.max(0,Math.min(1,d<47 ? (d-20)/27 : (84-d)/37));
        const shift=3.45*t*t*(3-2*t);
        return p.map((v,k)=>v+(outer[i][k]-v)*shift);
      });
    }
    return merge?out.reverse():out;
  }
  // The two mapped airport service ways stop either side of a long
  // fence. Join their endpoints along that fence, keeping the road on
  // the airfield side. Use the photographed apron alignment at the north.
  const eastRoutes=new WeakMap();
  function eastService(roads){
    if(eastRoutes.has(roads)) return eastRoutes.get(roads);
    const north=roads[1200],south=roads[2708];
    if(north?.p.at(-1)?.[1]!==591.9 || south?.p[0][1]!==1182.7) return null;
    const start=north.p.findIndex(p=>p[1]===-521.2);
    const trace=[[1903,-80],[1912.5,300],[1924.5,840],[1931,1200],
      [1937,1600],[1947,2040],[1958,2400],[1960.5,2560]].map(p=>u.fromAerial(...p));
    const resume=north.p.findIndex((p,i)=>i>start && p[1]>trace.at(-1)[1]);
    if(start<0 || resume<0) return null;
    const pts=[north.p[start],...trace,...north.p.slice(resume),...south.p];
    const route={north,south,approach:north.p.slice(0,start+1),pts,half:3.85,
      crossings:[311.2,392.6,1231.7,1544.5,1867.8]};
    eastRoutes.set(roads,route);
    return route;
  }

  // A single surface owns Spirit of Texas Drive and its connecting ways,
  // including the loop outside the field and the two median crossovers.
  const spiritPlans=new WeakMap();
  function spirit(roads) {
    if(spiritPlans.has(roads)) return spiritPlans.get(roads);
    const members=new Set(), turns=new Set(), unmarked=new Set();
    const plan={members,turns,unmarked};
    spiritPlans.set(roads,plan);
    if(roads[73]?.name!=='Spirit of Texas Drive' || roads[1855]?.name!=='Hotel Drive') return plan;
    for(const road of roads) if(road.name==='Spirit of Texas Drive' || road.name==='Freight Lane') members.add(road);
    for(const id of [122,282,284,1856,1676,1674,1675,748,749,801,802,803,951,952,2378]) members.add(roads[id]);
    for(const id of [1674,1675]) turns.add(roads[id]);
    for(const id of [282,748,749,801,802,803,2378]) unmarked.add(roads[id]);
    // This short crossing is flush with the approaches. The elevated
    // deck generator requires 20 m to climb and descend.
    const span=roads[1855];
    if(span.bridge && u.length(span.p)<20 && u.dist(roads[1856].p.at(-1),span.p[0])<0.01 &&
       u.dist(span.p.at(-1),roads[1676].p[0])<0.01) {
      plan.span=span;
      members.add(span);
      plan.hotel=[284,1856,1855,1676].flatMap((id,i)=>roads[id].p.slice(i?1:0));
    }
    return plan;
  }

  const mapped = new WeakMap();
  function centreLines(roads) {
    if (mapped.has(roads)) return mapped.get(roads);
    const lines=new Map();
    // For the exit we look back up the road from the merge, reversing left/right.
    for (const [parent,a,b,merge] of [[1405,234,808,false],[805,807,1417,true]]) {
      if (!roads[parent] || !boulevard(roads[parent])) continue;
      for (const [i,side] of [[a,1],[b,-1]]) lines.set(roads[i],branch(roads[parent],roads[i],side,merge));
    }
    // A map node on a divided road lies at the centre of the entire
    // carriageway. Slip lanes should become tangent to the nearest lane.
    if(roads[1417] && boulevard(roads[1417])){
      const atLane=(id,d,off)=>{
        const {p,dir}=u.at(lines.get(roads[id])||roads[id].p,d);
        return [p[0]+dir[1]*off,p[1]-dir[0]*off];
      };
      const tail=(id,n,pts)=>lines.set(roads[id],roads[id].p.slice(0,-n).concat(pts));
      tail(294,2,[[-144,-235],atLane(1417,94,6.2),atLane(1417,108,5.3),
        atLane(1417,125,3),atLane(1417,140,lane/2),atLane(1417,147,lane/2)]);
      tail(443,1,[atLane(805,24,9.1),atLane(805,35,7.2),atLane(1363,5,5.4)]);
      tail(983,1,[atLane(1361,5,8.8),atLane(1361,16,7.1)]);
      tail(1104,1,[atLane(1361,43,-9.4),atLane(1443,5,-7.3),atLane(1443,16,-5.35)]);
      tail(858,1,[atLane(1362,80,-9.8),atLane(1362,92,-7.1)]);
      lines.set(roads[1779],[atLane(1361,24,7.1),...roads[1779].p.slice(1)]);
      // Three consecutive ways used to run through the SW pier of Blue.
      // Split one rounded corner at stations on its tangents so the map,
      // foliage exclusions and pavement all use the same alignment.
      const corner=u.fillet([[-730,-260],[-724,-247.2],[-719,-238.8],[-699,-238.8]],6,1);
      tail(1399,4,[corner[0]]);
      lines.set(roads[1684],corner);
      lines.set(roads[1683],[corner.at(-1),[-682,-238.4],roads[997].p[0]]);
      // Sweep off the Red approach, then meet the inter-garage lane
      // almost parallel, instead of drawing an angled T across both.
      lines.set(roads[2720],[[-713.2,-225.3],[-705,-219.9],[-694,-221.5],
        [-679,-235.8],roads[997].p[0]]);
      // Continue the north lot road into the east side of the Blue exit.
      lines.set(roads[237],[[-456,-393],[-444,-392],...roads[237].p.slice(0,2),
        [-309,-396],[-277,-405],[-253,-409.4],[-231,-409.7],[-205,-405],
        [-171,-399],...roads[237].p.slice(2)]);
      // Pull the first parking cross aisle back from the outer bend of
      // Rental Car Lane. Its side aisles and parking rows share the new ends.
      const bank=roads[1103].p.map(([x,z])=>{
        const offset=Math.max(0,Math.min(1,(x+340)/72,(-148-x)/61));
        return [x,z-9*offset*offset*(3-2*offset)];
      });
      lines.set(roads[1103],bank);
      for(let id=598;id<=611;id++){
        const row=roads[id].p;
        lines.set(roads[id],row.map(p=>{
          const i=roads[1103].p.findIndex(q=>u.dist(q,p)<0.1);
          return i<0?p:bank[i];
        }));
      }
      // Follow the service building frontage back to Spirit of Texas
      // Drive, keeping clear of the building and the perimeter gate.
      const forecourt=[-797,-241];
      lines.set(roads[1835],[...roads[1835].p.slice(0,-1),forecourt,[-794,-232],
        [-818,-212],[-831,-208.5],roads[106].p.at(-4)]);
      lines.set(roads[2083],[...roads[2083].p.slice(0,5),[-765,-207],[-764,-217],[-767,-230],
        [-776,-243],[-786,-246],forecourt]);
      const yard=[-801,-197];
      lines.set(roads[2081],[yard,roads[2081].p.at(-1)]);
      lines.set(roads[2082],[roads[2083].p[4],[-794,-201],yard]);
      lines.set(roads[2080],A.westDrive);
      lines.set(roads[47],[...roads[47].p.slice(0,-3),A.westDrive.at(-1)]);
      // Complete the outer lot loops at their neighbouring cross aisles.
      // Share the same paths with the asphalt, parking rows and clearances.
      // Join the rounded corners inside their original square map nodes.
      lines.set(roads[620],[...roads[620].p,[15.3,-562.2],[17.9,-540.6]]);
      lines.set(roads[621],[roads[620].p[0],...roads[621].p]);
      lines.set(roads[630],[...roads[630].p,[16.7,-462],[19.7,-489.3]]);
      lines.set(roads[639],[roads[642].p[18],...roads[639].p]);
      // Employee Avenue wraps the service building. Join the two driveways
      // to the circulation road instead of ending them in the grass.
      tail(1673,1,[[-282.1,-736.5]]);
      lines.set(roads[716],[...roads[716].p,[-331,-572],[-350,-573.5]]);
      lines.set(roads[719],[roads[2564].p[3],[-240,-614],...roads[719].p]);
      // The circular rental ramp extends beyond the mapped wall. Keep
      // its service lane between the drum and the north lot road.
      lines.set(roads[2196],[[-211.2,-363],[-218,-363],[-221.9,-367],[-222.2,-391.8]]);
      lines.set(roads[1245],[...roads[1245].p,roads[1869].p.at(-1),[-352,-363.8],[-342,-364],
        roads[1870].p[0],roads[1446].p[0]]);
      lines.set(roads[2197],[[-211.2,-363],...roads[2197].p.slice(1)]);
      lines.set(roads[2198],[[-211.3,-380.35],[-170,-380.35],...roads[2198].p.slice(1)]);
      // Round the right-angle turn on the east side of rental returns.
      tail(1106,1,[[-141,-301],[-140,-305],[-138,-307.5],[-135,-308.6]]);
      lines.set(roads[1107],[[-135,-308.6],roads[1107].p.at(-1)]);
      tail(1715,1,[[-292,-388],[-272,-392],[-258,-398],[-251.6,-400]]);
      lines.set(roads[1716],[[-251.6,-400],[-242,-400.5],[-233,-399]]);
      lines.set(roads[1742],[[-233,-399],[-222.2,-391.8],...roads[1742].p.slice(2)]);
    }
    // Split the four incoming lanes into three through lanes plus the
    // Hotel Drive exit. The mapped fork otherwise starts at a single point.
    if(roads[572] && boulevard(roads[572])){
      const [from,to]=roads[572].p.slice(-2);
      const dir=to.map((x,k)=>(x-from[k])/u.dist(from,to));
      for(const [id,offset] of [[1719,lane/2],[571,-1.5*lane]]){
        const r=roads[id], a=to.map((v,k)=>v+offset*[dir[1],-dir[0]][k]);
        const {p:b,dir:end}=u.at(r.p,45), line=[];
        for(let i=0;i<=15;i++){
          const t=i/15,f=1-t;
          line.push(a.map((v,k)=>v*f*f*(1+2*t)+b[k]*t*t*(1+2*f)+
            45*t*f*(f*dir[k]-t*end[k])));
        }
        let distance=0;
        for(let i=1;i<r.p.length;i++){
          distance+=u.dist(r.p[i-1],r.p[i]);
          if(distance>45.1) line.push(r.p[i]);
        }
        lines.set(r,line);
      }
    }
    // Give the parking-lot branch its own fourth lane, tangent to
    // the three-lane bridge. The 333 flare below shares this endpoint.
    if(roads[1860] && boulevard(roads[333])){
      const seg=roads[1442].p.slice(0,2);
      const start=u.at(u.offset(seg,2*lane),0);
      const end=u.at(roads[1860].p,u.length(roads[1860].p));
      lines.set(roads[1860],tangentLink(start.p,end.p,start.dir,end.dir));
    }
    if(spirit(roads).span) {
      // The two right turns join the kerbside lanes, rather than the map
      // node in the middle of the opposing lanes. Share their tangents.
      const end=(id,off,last)=> {
        const pts=u.offset(roads[id].p,off);
        return u.at(pts,last?u.length(pts):0);
      };
      const arc=(id,a,b)=>lines.set(roads[id],tangentLink(a.p,b.p,a.dir,b.dir));
      arc(1674,end(73,-1.65,true),end(1856,-1.65,false));
      const inbound=end(1856,1.65,false);
      arc(1675,{p:inbound.p,dir:inbound.dir.map(v=>-v)},end(1678,-1.65,false));
      // Match the two halves of the undivided road exactly at the fork.
      const approach=roads[197].p.slice().reverse(), split=u.at(approach,u.length(approach));
      const half=width(roads[197])/4;
      for(const [id,side] of [[73,-1],[1454,1]]){
        const src=id===73?roads[id].p:roads[id].p.slice().reverse();
        const origin=u.offset(approach,side*half).at(-1);
        const join=u.at(src,36), curve=tangentLink(origin,join.p,split.dir,join.dir);
        let d=0;
        for(let i=1;i<src.length;i++){
          d+=u.dist(src[i-1],src[i]);
          if(d>36.5) curve.push(src[i]);
        }
        lines.set(roads[id],id===73?curve:curve.reverse());
      }
    }
    const service=eastService(roads);
    if(service){
      const join=service.pts.indexOf(service.south.p[0]);
      lines.set(service.north,service.approach.slice(0,-1).concat(service.pts.slice(0,join+1)));
    }
    mapped.set(roads,lines);
    return lines;
  }
  function path(r,roads=A.field.roads) { return centreLines(roads).get(r) || r.p; }

  // A cubic connector leaves both roads tangent, including at the first
  // sample where a straight chord would otherwise cut across the lane.
  function tangentLink(a,b,start,end){
    const length=u.dist(a,b), n=Math.ceil(length/2);
    return Array.from({length:n+1},(_,i)=>{
      const t=i/n,f=1-t;
      return a.map((x,k)=>x*f*f*(1+2*t)+b[k]*t*t*(1+2*f)+
        length*t*f*(f*start[k]-t*end[k]));
    });
  }

  // The four short bridge ways here describe one crossing of Employee
  // Avenue. Three lanes arrive from the east, with a slip lane on each
  // side. All five continue west. The shared map node is not a U-turn.
  const crossings=new WeakMap();
  function boulevardCrossings(roads) {
    if(crossings.has(roads)) return crossings.get(roads);
    const west=roads[493], main=roads[138];
    const result={members:new Set(),runs:[],traffic:[]};
    crossings.set(roads,result);
    if(!west || !main || !boulevard(west) || west.lanes!==5 || !boulevard(main)) return result;
    for(const id of [138,230,281,211,212,213,45,493,1719,139,1442,137,163]) result.members.add(roads[id]);

    // Station zero is the intersection of the two road axes. Continue the
    // tangent of the five-lane road through the clear span, without piers.
    const [a,b]=west.p, dir=b.map((x,k)=>(x-a[k])/u.dist(a,b));
    const normal=[dir[1],-dir[0]];
    const origin=a.map((x,k)=>x-20*dir[k]);
    const point=(s,t)=>origin.map((v,k)=>v+s*dir[k]+t*normal[k]);
    const project=(p,axis)=>axis.reduce((sum,v,k)=>sum+(p[k]-origin[k])*v,0);
    const clamp=t=>Math.max(0,Math.min(1,t));
    const ease=t=>clamp(t)**2*(3-2*clamp(t));
    // ~100 m of approach on either side, with vertical curves at the
    // crest and foot. Heights are model estimates, in metres.
    const height=(s,flat=20,length=100,r=14)=>{
      const d=clamp((length+flat-Math.abs(s))/length)*length;
      const rise=d<r ? d*d/(2*r) : d>length-r ? length-r-(length-d)**2/(2*r) : d-r/2;
      return 0.018+6.4*rise/(length-r);
    };
    const merge=-20;
    function section(road,side,lanes,pts,mergeApproach=false) {
      const normals=u.offset(pts,1);
      const stations=pts.map(p=>project(p,dir));
      const tops=stations.map(s=>height(s));
      // Near the merge, cut all strips in the same cross-sectional plane.
      const across=pts.map((p,i)=>normal.map((n,k)=>{
        const weight=mergeApproach ? ease((-stations[i]-50)/30) : 1;
        return n+(normals[i][k]-p[k]-n)*weight;
      }));
      const xy=(i,off)=>pts[i].map((v,k)=>v+off*across[i][k]);
      const edge=(i,sign)=>{
        const t=ease((merge-stations[i])/40);
        const outside=!mergeApproach || side===sign;
        const shoulder=side===0 ? 0.6 : 1.475;
        return sign*(lanes*lane/2+(outside?0.6*(1-t):0)+t*shoulder);
      };
      const run={road,side,lanes,pts,stations,tops,xy,edge,mergeApproach};
      result.runs.push(run);
      return run;
    }
    const span=section(west,0,5,u.resample([point(merge,0),b],2));
    span.open=[0,span.stations.findIndex(s=>s>=19.5)];
    // Hotel Drive crosses the twin carriageways at different angles.
    // Measure along each carriageway so the approaches extend beyond
    // the short bridge tags. Keep the entire lower roadway free of piers.
    function hotelSpan(run,bridge) {
      const {pts,tops}=run, [a,b]=roads[bridge].p;
      const mid=u.at([a,b],bridge===137?14.7:22.7).p;
      const along=[0];
      let centre=0;
      for(let i=1;i<pts.length;i++){
        along.push(along[i-1]+u.dist(pts[i-1],pts[i]));
        if(u.dist(mid,pts[i])<u.dist(mid,pts[centre])) centre=i;
      }
      const stations=along.map(d=>d-along[centre]);
      const first=stations.findIndex(s=>s>=-16), last=stations.findLastIndex(s=>s<=16);
      run.open=[first,last];
      for(let i=0;i<pts.length;i++){
        const y=height(stations[i],16,94,10);
        tops[i]=Math.max(tops[i],y);
      }
    }
    const lanePoints=(run,offset)=>run.pts.map((p,i)=>[...run.xy(i,offset),run.tops[i]]);
    for(const [id,side] of [[230,-1],[138,0],[281,1]]){
      const road=roads[id], lanes=road.lanes||1, offset=side*2*lane;
      // Follow the traced approach up to the last bend. Blend each branch
      // tangentially into its own lane rather than the centre of the deck.
      const raw=road.p.filter(p=>project(p,dir)<-69);
      if(!side) raw.unshift(...path(roads[1719],roads));
      const end=raw.at(-1), start=project(end,dir), t0=project(end,normal);
      const prev=raw.at(-2);
      const slope=(t0-project(prev,normal))/(start-project(prev,dir));
      const pts=u.resample(u.fillet(raw,18,1),2);
      // Align the last cross sections so the paved merge islands share
      // exact vertices with both lane edges.
      const count=Math.round((merge-start)/2);
      for(let j=count-1;j>=0;j--){
        const s=merge-2*j, t=(s-start)/(merge-start);
        const lateral=t0+(offset-t0)*ease(t)+slope*(merge-start)*t*(1-t)**2;
        pts.push(point(s,lateral));
      }
      const approach=section(road,side,lanes,pts,true);
      if(!side) hotelSpan(approach,139);
      for(let i=0;i<lanes;i++){
        const off=(i-(lanes-1)/2)*lane;
        result.traffic.push(lanePoints(approach,off).concat(lanePoints(span,offset+off).slice(1)));
      }
    }
    const exitLine=[...roads[1442].p,...roads[163].p];
    const exit=section(roads[137],0,3,u.resample(u.fillet(exitLine,16,1),2));
    hotelSpan(exit,137);
    for(const offset of [-lane,0,lane]) result.traffic.push(lanePoints(exit,offset));
    return result;
  }

  // SH 71 crosses both scenery boundaries. Stitch the mapped spans before
  // resampling, so the highway, lane lines and vehicles share one grade
  // even where one end of a segment lies outside the airport.
  const highways=new WeakMap();
  function highway(roads) {
    if(highways.has(roads)) return highways.get(roads);
    const result={members:new Set(),runs:[],traffic:[],tails:new Map(),frontage:new Set(),junctions:new Map()};
    highways.set(roads,result);
    if(roads[178]?.name!=='Bastrop Highway' || roads[218]?.name!=='Bastrop Highway') return result;
    const {members,runs,traffic,tails,frontage}=result;
    const {junctions}=result;
    // Use one surface for the entire frontage road, including the short
    // links whose vertices all fall outside the detailed airport tile.
    for(const road of roads) if(serviceRoad(road)) frontage.add(road);
    for(const id of [4,10,74,83,119,121,219,285,751,895,896,1085,1407,1516,1760]){
      frontage.add(roads[id]);
    }
    for(const id of [2218,2219,2220,2221,2222,2223,184,1488]) members.add(roads[id]);
    const clamp=t=>Math.min(1,Math.max(0,t));
    const smooth=t=>clamp(t)**2*(3-2*clamp(t));
    for(const [west,chain,bridges] of [
      [true,[1489,177,178,186,770,185,183,1487,141],[178,185]],
      [false,[180,218,187,1514,769,182,181],[218,182]]
    ]){
      const raw=[];
      for(const id of chain){
        const road=roads[id];
        members.add(road);
        for(const p of road.p) if(!raw.length || u.dist(p,raw.at(-1))>0.01) raw.push(p);
      }
      const pts=u.resample(u.fillet(raw,25,2),4), n=pts.length;
      const normals=u.offset(pts,1), stations=[0];
      for(let i=1;i<n;i++) stations.push(stations[i-1]+u.dist(pts[i],pts[i-1]));
      const xy=(i,off)=>pts[i].map((v,k)=>v+(normals[i][k]-v)*off);
      const closest=p=>pts.reduce((k,q,i)=>u.dist(q,p)<u.dist(pts[k],p)?i:k,0);
      const spans=bridges.map(id=>roads[id].p.map(closest));
      const tops=stations.map(s=>{
        const d=Math.min(...spans.map(([a,b])=>Math.max(stations[a]-s,0,s-stations[b])));
        // Ease into and out of a long approach instead of lifting each
        // individual map fragment to the full bridge height.
        const length=124, ease=20, t=clamp((length+6-d)/length)*length;
        const rise=t<ease?t*t/(2*ease):t>length-ease?length-ease-(length-t)**2/(2*ease):t-ease/2;
        return 0.018+6.45*rise/(length-ease);
      });
      // The parallel express ways use the inside of the main deck at
      // Presidential. At Spirit of Texas the westbound ramp joins on the right.
      const inner=pts.map(([x])=>smooth((x-(west?218:94))/82));
      const outer=pts.map(()=>0), joins=new Set();
      // Open the outside shoulder only along the acceleration/deceleration
      // lane. Both sides of the nose share a single transverse section.
      const connect=(id,x,split,reach,taper)=>{
        const road=roads[id], count=road.lanes||1;
        const at=pts.reduce((best,p,i)=>Math.abs(p[0]-x)<Math.abs(pts[best][0]-x)?i:best,0);
        const sign=split?1:-1, source=split?road.p:road.p.slice().reverse();
        const origin=xy(at,-lane*(1.5+count/2));
        const tangent=u.at([pts[at],pts[at+sign]],0).dir;
        const dest=u.at(source,reach);
        const line=tangentLink(origin,dest.p,tangent,dest.dir);
        let distance=0;
        for(let k=1;k<source.length;k++){
          distance+=u.dist(source[k-1],source[k]);
          if(distance>reach+0.1)line.push(source[k]);
        }
        const route=split?line:line.reverse();
        tails.set(road,route);
        junctions.set(road,{at,split,count,normal:xy(at,1).map((v,k)=>v-pts[at][k])});
        joins.add(split?at:at-1);
        for(let i=at;i>=0 && i<n;i-=sign){
          const along=Math.abs(stations[i]-stations[at]);
          const width=taper?count*smooth((taper+16-along)/taper):count;
          if(!width)break;
          outer[i]=Math.max(outer[i],width);
        }
      };
      if(west){
        connect(10,690,true,101,84);
        connect(1407,67,false,u.length(roads[1407].p),61);
        connect(1433,-375,false,165,0);
      }else{
        connect(9,-487,true,108,0);
        connect(219,69,true,153,50);
        connect(109,753,false,163,82);
      }
      const edge=(i,sign)=>sign*(lane*(1.5+(sign>0?inner:outer)[i])+0.92);
      runs.push({road:roads[chain[0]],highway:true,lanes:3,pts,xy,edge,stations,tops,spans,inner,outer,joins});
      for(const off of [-lane,0,lane]){
        traffic.push(pts.map((p,i)=>[...xy(i,off),tops[i]]));
      }
      // Keep the distant continuation anchored to the same physical lane.
      const id=west?2221:2218, p=xy(west?0:n-1,2*lane);
      tails.set(roads[id],west?[roads[id].p[0],p]:[p,...roads[id].p.slice(-2)]);
    }
    // The exit and the parallel frontage road feed *different* lanes of
    // the next two-lane street. Join each one tangent to its own lane.
    const downstream=roads[501].p, dir=u.at(downstream,0).dir;
    for(const [id,side] of [[219,1],[1435,-1]]){
      const road=roads[id], line=tails.get(road)||road.p;
      const d=u.length(line)-46, start=u.at(line,d);
      const end=u.offset(downstream,side*lane/2)[0];
      const approach=tangentLink(start.p,end,start.dir,dir);
      let pos=0;
      const head=line.filter((p,i)=>{
        if(i)pos+=u.dist(line[i-1],p);
        return pos<d-0.1;
      });
      tails.set(road,head.concat(approach));
    }
    return result;
  }

  // Move lights outward, opposite the direction of the arm. Leave out a
  // pole at a junction if there is no unobstructed shoulder within reach.
  function lampSite(x,z,angle) {
    const a=angle*Math.PI/180;
    for(let d=0;d<=9;d+=0.5) {
      const px=x-Math.sin(a)*d, pz=z+Math.cos(a)*d;
      if (clear(px,pz,0.4)) return [px,pz];
    }
    return null;
  }

  // Hotel Drive widens to three lanes approaching the turn. Keep the
  // opposing through lanes either side of the additional lane, tapering
  // back to the two-lane centre line at the junctions.
  function hotelFlare(p,road){
    const t=Math.min(1,u.dist(p,road.p[0])/28,u.dist(p,road.p.at(-1))/17);
    return t*t*(3-2*t);
  }
  function surfaceLane(pts,off,roads){
    const result=u.offset(pts,off), road=roads[2590];
    if(!road || road.name!=='Hotel Drive' || off>=0) return result;
    for(let i=0;i<pts.length;i++){
      const p=pts[i];
      if(p[0]<43 || p[0]>96 || p[1]<-1010 || p[1]>-959) continue;
      if(!road.p.some((q,k)=>k && u.segDist(p,road.p[k-1],q)<0.6)) continue;
      const scale=(1.6+1.7*hotelFlare(p,road))/Math.abs(off);
      result[i]=result[i].map((v,k)=>p[k]+(v-p[k])*scale);
    }
    return result;
  }

  // Cross sections shared by the asphalt, the edge lines and lane markings.
  // Widen before a lane is added and taper back after a lane is dropped.
  function sections(roads) {
    const runs=[], crossing=boulevardCrossings(roads), freeway=highway(roads), corridor=spirit(roads);
    // Ground-level garage circulators, the rental facility, parking exits
    // and connecting streets. Elevated and internal aisles use their decks.
    const aisles=new Set([598,599,600,601,602,603,604,605,606,607,608,609,610,611,613,614,615,
      616,1102,1103,618,619,620,621,622,623,624,625,626,627,628,629,630,631,639,642,1367,1382,1383,1384].map(i=>roads[i]));
    const access=new Set([96,236,237,295,297,298,399,439,440,441,443,612,858,983,991,992,993,995,996,997,
      1052,1101,1104,1105,1106,1107,1108,1109,1243,1245,1446,1289,1290,1399,1538,1683,1684,1689,1690,1713,1714,
      244,299,592,716,717,718,719,1673,1808,1835,2081,2082,2083,2589,1715,1716,1742,1779,2196,2197,2198,2174,2357,2720,2781].map(i=>roads[i]));
    for (const road of roads) {
      if(crossing.members.has(road) || freeway.members.has(road)) continue;
      const onSpirit=corridor.members.has(road);
      if ((road.bridge || road.layer>0) && road!==corridor.span) continue;
      const garage=u.garageDrive(road) || road===roads[1540] || road===roads[1542];
      const approach=road.oneway && boulevard(road) && road!==roads[332]; // raised curb ramp
      const local=road.name && ['Hotel Drive','Spirit of Texas Drive','Employee Avenue','Spirit of Austin Lane','Rental Car Lane'].includes(road.name) &&
        road.p.every(p=>A.zoneOf(...p)!=='outside');
      const aisle=aisles.has(road);
      const link=aisle || access.has(road) || (road.kind==='secondary_link' &&
        road.p.every(p=>A.zoneOf(...p)==='landside' && p[1]<-400));
      if (!onSpirit && !garage && !approach && !local && !link && !freeway.frontage.has(road)) continue;
      const line=freeway.tails.get(road)||path(road,roads);
      // End of the raised departures deck. Its paint meets this road at grade.
      const start=line.findIndex(([x,z])=>x===-169.4 && z===-171.6);
      const points=start<0 ? line : line.slice(start);
      const junction=freeway.junctions?.get(road);
      const raw=junction?points:u.fillet(points,7,1.5);
      const pts=u.resample(raw,aisle?4:2);
      // The bridge ends in three lanes. Start each branch under its
      // own vehicles, then ease back onto its mapped centre line.
      if(road===roads[751] || road===roads[777]){
        const span=crossing.runs.find(r=>r.road===roads[137]);
        const start=span.xy(span.pts.length-1,road===roads[751]?-3.55:1.775);
        const shift=start.map((v,k)=>v-pts[0][k]);
        for(let i=0;i<Math.min(12,pts.length);i++){
          const t=i/12;
          pts[i]=pts[i].map((v,k)=>v+shift[k]*(1-t*t*(3-2*t)));
        }
      }
      const lanes=road.lanes || (approach || !road.oneway || road.name==='Spirit of Texas Drive' ? 2 : 1);
      const half=corridor.turns.has(road)?2.28:onSpirit && road.kind==='residential'?lanes*lane/2+0.4:
        road===roads[1742]?4.15:road===roads[858]?2.75:aisle?3:width(road)/2;
      runs.push({road,pts,lanes,half,local,link,garage,aisle,junction,onSpirit});
    }
    let blueExit;
    if(A.pieces.context && roads[294]){
      const {paths}=A.pieces.context.parkingPlan(u,roads);
      const spur=runs.find(r=>r.road===roads[2720]);
      if(spur)spur.fork=paths.find(p=>p.name==='Red entry');
      const red=paths.find(p=>p.name==='Red exit');
      blueExit=paths.find(p=>p.name==='Blue exit');
      // Only the sloped part is built with the garage. Paint the flush
      // section together with the boulevard so the shoulder opens up.
      runs.push({road:roads[294],pts:red.pts.slice(red.flat),half:red.half,lanes:1,garage:true});
    }
    for (const run of runs) {
      const {pts,road,half}=run, last=pts.length-1;
      const left=u.offset(pts,1);
      const normals=left.map(([x,z],i)=>[x-pts[i][0],z-pts[i][1]]);
      const widths=pts.map(()=>half);
      // Freight Lane becomes Hotel Drive across the divided highway.
      // These map boundaries are not intersections for the shoulder paint.
      if(run.onSpirit) run.continuations=new Set();
      for(const end of [0,last]) {
        const next=runs.find(r=>r!==run && u.dist(r.pts[end===0?r.pts.length-1:0],pts[end])<0.1 &&
          ((r.road.name===road.name && (serviceRoad(road) || (run.onSpirit && road.name) ||
            (r.road.kind===road.kind && !corridor.turns.has(road)))) ||
           (road===roads[2542] && r.road===roads[282]) || (road===roads[282] && r.road===roads[2542]) ||
           (road===roads[10] && r.road===roads[804]) || (road===roads[804] && r.road===roads[10])));
        if (!next) continue;
        run.continuations?.add(next.road);
        const before=end===0 ? next.pts.at(-2) : pts[last-1];
        const after=end===0 ? pts[1] : next.pts[1];
        const len=u.dist(before,after);
        if (len>0.5) normals[end]=[(after[1]-before[1])/len,(before[0]-after[0])/len];
        // The extra lane starts after the bend, where the spiral merges.
        if(road===roads[1716] && next.road===roads[1742])continue;
        const extra=next.half-half;
        if(extra<=0 || !(run.onSpirit || boulevard(road) || freeway.frontage.has(road) || (run.link && !next.aisle && !run.aisle) || run.garage)) continue;
        const count=Math.min(Math.floor(last/2),Math.ceil(extra*9));
        for(let k=0;k<count;k++) {
          const t=k/count;
          widths[end===0?k:last-k]+=extra*(1-t*t*(3-2*t));
        }
      }
      if(run.onSpirit && (road===roads[73] || road===roads[1454])){
        const outgoing=road===roads[73], parent=roads[197];
        const dir=u.at(parent.p,0).dir, sign=outgoing?-1:1;
        normals[outgoing?0:last]=[dir[1]*sign,-dir[0]*sign];
        for(let k=0;k<=last;k++){
          const i=outgoing?k:last-k;
          const t=Math.min(1,u.dist(pts[i],pts[outgoing?0:last])/34);
          if(t===1) break; // retain the turn pocket at the other end
          widths[i]=width(parent)/4+(half-width(parent)/4)*t*t*(3-2*t);
        }
      }
      if(run.junction){
        const {split,count,normal}=run.junction, end=split?0:last;
        normals[end]=normal;
        for(let i=0;i<=last;i++){
          const t=Math.min(1,Math.abs(i-end)/18);
          widths[i]=count*lane/2+0.6+(widths[i]-count*lane/2-0.6)*t*t*(3-2*t);
        }
      }
      if(road===roads[219] || road===roads[1435] || road===roads[501]){
        const dir=u.at(roads[501].p,0).dir, downstream=road===roads[501];
        const end=downstream?0:last, target=downstream?lane+0.6:lane/2+0.6;
        normals[end]=[dir[1],-dir[0]];
        for(let k=0;k<=Math.min(last,15);k++){
          const j=downstream?k:last-k, t=k/15;
          widths[j]=target+(widths[j]-target)*t*t*(3-2*t);
        }
      }
      // Single-file pinch point between the Red slip lane and Blue.
      // Match the edge tangents and taper on both sides of the bend.
      if(road===roads[1399] || road===roads[1684] || road===roads[1683]){
        const corner=path(roads[1684],roads);
        for(let j=0;j<=last;j++){
          const d=road===roads[1684]?0:u.dist(pts[j],road===roads[1399]?corner[0]:corner.at(-1));
          const t=Math.min(1,d/16);
          widths[j]=2.05+0.7*t*t*(3-2*t);
        }
      }
      // A turn out of the rental structure picks up a second lane
      // before it narrows into the one-way exit.
      if(road===roads[1742]){
        for(let j=0;j<=9;j++){
          const t=j/9;
          widths[j]=2.75+1.4*t*t*(3-2*t);
        }
      }
      if(road===roads[2590] && road.name==='Hotel Drive'){
        run.turn=pts.map(p=>hotelFlare(p,road));
        for(let i=0;i<pts.length;i++) widths[i]=3.8+1.7*run.turn[i];
      }
      // Street and viaduct use the same terminal cross section. Their
      // mapped centerlines meet here at slightly different angles.
      if(road===roads[1290] && blueExit){
        const end=blueExit.pts.at(-1),prev=blueExit.pts.at(-2);
        const len=u.dist(end,prev);
        normals[0]=[(end[1]-prev[1])/len,(prev[0]-end[0])/len];
        for(let i=0;i<Math.min(7,pts.length);i++){
          const t=i/7;
          widths[i]=half+(blueExit.half-half)*(1-t*t*(3-2*t));
        }
      }
      // The ground approach and the hotel bridge have different tangents.
      // Share the final cross section to close the wedge at the left edge.
      if(road===roads[571] || road===roads[1860]){
        const hotel=road===roads[571];
        const base=hotel?roads[572].p:roads[1442].p.slice(0,2);
        const dir=u.at(base,u.length(base)).dir;
        normals[0]=[dir[1],-dir[0]];
        for(let i=0;i<=last;i++){
          const t=Math.min(1,i/20);
          widths[i]=lane/2+0.6+(half-lane/2-0.6)*t*t*(3-2*t);
        }
      }
      if(road===roads[333]){
        const bridge=crossing.runs.find(r=>r.road===roads[137]);
        normals[last]=bridge.xy(0,1).map((v,k)=>v-pts[last][k]);
        for(let i=last;i>=0;i--){
          const t=u.dist(pts[i],pts[last])/40;
          if(t>=1)break;
          widths[i]=half+(bridge.edge(0,1)-half)*(1-t*t*(3-2*t));
        }
      }
      if(road===roads[751] || road===roads[777]){
        const span=crossing.runs.find(r=>r.road===roads[137]),j=span.pts.length-1;
        normals[0]=span.xy(j,1).map((v,k)=>v-span.pts[j][k]);
        const initial=road===roads[751]?2.375:4.15;
        for(let i=0;i<Math.min(12,pts.length);i++){
          const t=i/12;
          widths[i]=initial+(half-initial)*t*t*(3-2*t);
        }
      }
      const xy=(i,offset)=>[pts[i][0]+normals[i][0]*offset,pts[i][1]+normals[i][1]*offset];
      if(road===roads[333]){
        // Keep the through-deck edges intact. The fourth lane fans out
        // along the left as the three through lanes align with the bridge.
        run.flare=widths.map(w=>2*(half-w));
        const start=widths.findIndex(w=>w<half)-1;
        const edge=widths.map((w,i)=>xy(i,w+run.flare[i]));
        run.pavement=edge.slice(start).concat(widths.map((w,i)=>xy(i,w-0.1)).slice(start).reverse());
      }
      Object.assign(run,{xy,widths});
    }
    // Use the moving cars' curve until the arrivals exit meets the
    // bypass. Share the exact curb and bypass cross sections at the joins.
    const bypass=runs.find(r=>r.road===roads[806]);
    if(bypass && A.pieces.context) {
      const {deck,pts:lower,exitStart,curb:curbPoint,inset,pavement}=A.pieces.context.arrivalProfile(u,roads);
      const start=deck.pts[exitStart], end=bypass.pts.findIndex(p=>p[0]>=-243);
      const bend=lower.filter(([x])=>x>start[0]+2 && x< -247);
      const pts=u.resample([start,...bend,bypass.pts[end]],2);
      const half=width(roads[1400])/2, curb=deck.widths[exitStart]/2;
      const widths=pts.map(([x])=>{
        const t=Math.min(1,(x-start[0])/34);
        return curb+(half-curb)*t*t*(3-2*t);
      });
      const left=u.offset(pts,1);
      const xy=(i,off)=>{
        if(i===pts.length-1) return bypass.xy(end,off);
        // Pull the shoulder inward without moving the lane divider.
        off-=inset(pts[i][0])*Math.min(1,Math.max(0,(off-0.2)/(widths[i]-1.2)));
        if(i===0) return curbPoint(exitStart,off);
        return pts[i].map((v,k)=>v+(left[i][k]-v)*off);
      };
      runs.push({road:roads[1400],pts,xy,widths,half,lanes:2,pavement});
    }
    return runs;
  }

  // Walk the two facing edges from the four-lane throat outward.
  // Fill the short painted nose of each median before the grass starts.
  function medians(runs,roads) {
    const result=[];
    const strip=(ids,side,reverse=false)=>ids.flatMap(id=>{
      const r=runs.find(item=>item.road===roads[id]);
      if(!r) return [];
      const edge=r.pts.map((_,i)=>r.xy(i,side*(r.widths[i]-0.6)));
      return reverse ? edge.reverse() : edge;
    });
    for(const [left,right,reverse] of [[strip([234,1771,1752],-1),strip([808],1),false],
                                [strip([1417],-1,true),strip([807],1,true),true],
                                [strip([1541],-1),strip([2154],1),false]]) {
      if (!left.length || !right.length) continue;
      const extent=Math.min(u.length(left),u.length(right));
      const nose=[];
      for(let s=0;s<extent;s+=1.5) {
        const {p:l,dir}=u.at(left,s), r=u.at(right,s).p;
        const offset=((l[0]-r[0])*dir[1]-(l[1]-r[1])*dir[0])*(reverse?-1:1);
        if (u.dist(l,r)>3.25 && nose.length) break;
        if (offset<0.45) continue;
        nose.push([l,r]);
      }
      if(nose.length>2) result.push(nose);
    }
    return result;
  }

  // A grid lookup is shared by every vegetation generator, including
  // shrubs on the detailed terminal slice and trees beyond the fence.
  function index(field,detail) {
    const cells=new Map(), size=32, cell=x=>Math.floor(x/size);
    const key=(i,j)=>i*65536+j;
    let segments=0;
    function add(points,half) {
      for(let i=1;i<points.length;i++) {
        const a=points[i-1], b=points[i], entry={a,b,half};
        const n=Math.ceil(u.dist(a,b)/size)||1;
        // Divide the bounding box of long diagonal highways into small tiles.
        for(let k=0;k<n;k++) {
          const x=a[0]+(b[0]-a[0])*k/n, z=a[1]+(b[1]-a[1])*k/n;
          const X=x+(b[0]-a[0])/n, Z=z+(b[1]-a[1])/n;
          for(let m=cell(Math.min(x,X)-half);m<=cell(Math.max(x,X)+half);m++)
            for(let j=cell(Math.min(z,Z)-half);j<=cell(Math.max(z,Z)+half);j++) {
              const id=key(m,j);
              let list=cells.get(id);
              if(!list) cells.set(id,list=[]);
              if(list.at(-1)!==entry) list.push(entry);
            }
        }
        segments++;
      }
    }
    for(const r of field.roads) {
      const margin=r.bridge||r.layer>0 ? 1.5 : 0.65;
      const half=Math.max(width(r),r.oneway?5.5:7,(r.lanes||0)*3.6)/2+margin;
      add(r.p,half);
      const line=path(r,field.roads);
      if(line!==r.p) add(line,half);
    }
    for(const {pts,widths,fork} of sections(field.roads)) {
      if(fork)add(fork.pts,fork.half+0.9);
      for(let i=1;i<pts.length;i++) add([pts[i-1],pts[i]],Math.max(widths[i-1],widths[i])+0.65);
    }
    for(const {pts,edge} of [...boulevardCrossings(field.roads).runs,...highway(field.roads).runs]){
      for(let i=1;i<pts.length;i++) add([pts[i-1],pts[i]],Math.max(-edge(i,-1),edge(i,1))+1);
    }
    for (const r of detail.roads) add(r.p,width(r)/2+0.75);
    add(A.westDrive,4.2);
    add(A.westBlast,3.2);
    if(A.pieces.context) add(A.pieces.context.rentalSpiral(u).pts,5);
    if(A.pieces.context) for(const garage of [true,false]) {
      const {pts,widths}=A.pieces.context.roadProfile(u,garage);
      for(let i=1;i<pts.length;i++) add([pts[i-1],pts[i]],Math.max(widths[i],widths[i-1])/2+1.25);
    }

    function clear(x,z,radius) {
      const p=[x,z];
      for(let i=cell(x-radius);i<=cell(x+radius);i++)
        for(let j=cell(z-radius);j<=cell(z+radius);j++) {
          const rows=cells.get(key(i,j));
          if(rows) for(const {a,b,half} of rows) if(u.segDist(p,a,b)<=radius+half) return false;
        }
      return true;
    }
    return {clear,segments};
  }
  // Include the outermost leaf cards and branches, not just the trunk.
  function radius(geometry) {
    let r=0;
    const p=geometry.attributes.position;
    for(let i=0;i<p.count;i++) r=Math.max(r,Math.hypot(p.getX(i),p.getZ(i)));
    return r;
  }
  // Stop the parking pavement at the adjusted cross aisle. The grass
  // strip between the parking lot and the bend belongs to neither road.
  function rentalLot(field,outer=false){
    const lot=field.parking[outer?80:4].p;
    const edge=path(field.roads[1103],field.roads).slice(-14).reverse()
      .map(([x,z])=>[x,z+3.75]);
    // The larger airport parking boundary also covers this same lot.
    if(outer)return [...lot.slice(0,16),...edge.reverse(),...lot.slice(16)];
    return [...lot.slice(0,10),...edge,...lot.slice(10)];
  }
  let network;
  function clear(x,z,r) {
    network ??= index(A.field,A.data);
    return network.clear(x,z,r);
  }
  A.roads={width,path,spirit,rentalLot,eastService,highway,surfaceLane,boulevardCrossings,sections,medians,lampSite,index,clear,radius};
})();
