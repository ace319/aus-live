// Shared road geometry for pavement, lane markings, vehicles and trees.
// Coordinates follow the airport's surveyed map in metres (north is -Z).
(() => {
  const A = window.AUS, u = A.util;
  const lane = 3.55;
  const boulevard = r => r.name === 'Presidential Boulevard';
  function width(r) {
    const k=r.kind;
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
  const mapped = new WeakMap();
  function centreLines(roads) {
    if (mapped.has(roads)) return mapped.get(roads);
    const lines=new Map();
    // For the exit we look back up the road from the merge, reversing left/right.
    for (const [parent,a,b,merge] of [[1405,234,808,false],[805,807,1417,true]]) {
      if (!roads[parent] || !boulevard(roads[parent])) continue;
      for (const [i,side] of [[a,1],[b,-1]]) lines.set(roads[i],branch(roads[parent],roads[i],side,merge));
    }
    mapped.set(roads,lines);
    return lines;
  }
  function path(r,roads=A.field.roads) { return centreLines(roads).get(r) || r.p; }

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

  // Cross sections shared by the asphalt, the edge lines and lane markings.
  // Widen before a lane is added and taper back after a lane is dropped.
  function sections(roads) {
    const runs=[];
    for (const road of roads) {
      if (road.bridge || road.layer>0) continue;
      const garage=u.garageDrive(road) || road===roads[1540] || road===roads[1542];
      const approach=road.oneway && boulevard(road) && road!==roads[332]; // raised curb ramp
      const local=road.name && ['Hotel Drive','Spirit of Texas Drive','Employee Avenue','Spirit of Austin Lane','Rental Car Lane'].includes(road.name) &&
        road.p.every(p=>A.zoneOf(...p)!=='outside');
      const link=road.kind==='secondary_link' && road.p.every(p=>A.zoneOf(...p)==='landside' && p[1]<-400);
      if (!garage && !approach && !local && !link) continue;
      const line=path(road,roads);
      // End of the raised departures deck. Its paint meets this road at grade.
      const start=line.findIndex(([x,z])=>x===-169.4 && z===-171.6);
      const points=start<0 ? line : line.slice(start);
      const raw=u.fillet(points,7,1.5);
      const pts=u.resample(raw,2);
      const lanes=road.lanes || (approach || !road.oneway ? 2 : 1);
      runs.push({road,pts,lanes,half:width(road)/2,local,link,garage});
    }
    for (const run of runs) {
      const {pts,road,half}=run, last=pts.length-1;
      const left=u.offset(pts,1);
      const normals=left.map(([x,z],i)=>[x-pts[i][0],z-pts[i][1]]);
      const widths=pts.map(()=>half);
      for(const end of [0,last]) {
        const next=runs.find(r=>r!==run && u.dist(r.pts[end===0?r.pts.length-1:0],pts[end])<0.1 &&
          r.road.name===road.name && r.road.kind===road.kind);
        if (!next) continue;
        const before=end===0 ? next.pts.at(-2) : pts[last-1];
        const after=end===0 ? pts[1] : next.pts[1];
        const len=u.dist(before,after);
        if (len>0.5) normals[end]=[(after[1]-before[1])/len,(before[0]-after[0])/len];
        const extra=next.half-half;
        if(extra<=0 || !boulevard(road)) continue;
        const count=Math.min(Math.floor(last/2),Math.ceil(extra*9));
        for(let k=0;k<count;k++) {
          const t=k/count;
          widths[end===0?k:last-k]+=extra*(1-t*t*(3-2*t));
        }
      }
      const xy=(i,offset)=>[pts[i][0]+normals[i][0]*offset,pts[i][1]+normals[i][1]*offset];
      Object.assign(run,{xy,widths});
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
    for(const {pts,widths} of sections(field.roads)) {
      for(let i=1;i<pts.length;i++) add([pts[i-1],pts[i]],Math.max(widths[i-1],widths[i])+0.65);
    }
    for (const r of detail.roads) add(r.p,width(r)/2+0.75);
    for(const garage of [true,false]) {
      const {pts,widths}=A.pieces.context.roadProfile(u,garage);
      for(let i=1;i<pts.length;i++) add([pts[i-1],pts[i]],Math.max(widths[i],widths[i-1])/2+1.25);
    }
    // The apron perimeter road is traced separately in ground.js.
    add([[1903,-80],[1918,700],[1931,1400],[1954,2580]].map(p=>u.fromAerial(...p)),7);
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
  let network;
  function clear(x,z,r) {
    network ??= index(A.field,A.data);
    return network.clear(x,z,r);
  }
  A.roads={width,path,sections,medians,lampSite,index,clear,radius};
})();
