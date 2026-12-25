/* Downtown to AUS. City routes and the existing airport survey use the same
   metre grid. Bridge profiles and lane counts are visual approximations. */
(function () {
  'use strict';
  const AUS = window.AUS, lane = 3.55;
  const clamp = t => Math.min(1, Math.max(0,t));
  const smooth = t => clamp(t)**2 * (3 - 2*clamp(t));
  const ground = x => AUS.downtown.level * clamp((-x-3250)/2750);
  const span = (v,a,b,run) => smooth(1-Math.max(a-v,0,v-b)/run);
  const view = {pos:[-8090,380,-1130],at:[-8480,5,-1660],fov:50};
  const directions = {S:'south',N:'north',E:'east',W:'west'};

  function plan(u, roads) {
    const paths = {...AUS.cityRoutes}, members = new Set(), runs = {};
    function field(...ids) {
      return ids.flatMap(id => {
        members.add(roads[id]);
        return roads[id].p;
      });
    }
    // Tie both carriageways to the airport highway at the survey vertices.
    const [wb,eb] = AUS.roads.highway(roads).runs;
    paths.east = paths.east.concat(field(215,1364,1366,1065,1066,1484,1807,2505,776,489,492,340,491));
    paths.west = field(1242,201,1486,759,1485,341,488,774,1518,1026,1027,1365,1806,757,400,1455,1456).concat(paths.west);
    paths.linkEast = field(1360);
    paths.linkWest = field(1359);
    // Riverside's divided section overlaps the west edge of the field data.
    field(336,339,337,267,268,264,262,263,265,266,338,760);
    paths.riverEast = paths.riverEast.concat(field(1768,1769,269));
    paths.riverWest = field(487,103,1783,486).concat(paths.riverWest);
    paths.to183 = field(822,104).reverse();

    // Cells hold one sample every 12 m. Include the half-step in the
    // clearance test so a tree or column cannot fit between samples.
    const grid = new Map(), key = (x,z) => Math.floor(x/64)*10000+Math.floor(z/64);
    function clear(x,z,r,ignore) {
      const n = Math.ceil((r+18)/64), k = key(x,z);
      for (let i=-n;i<=n;i++) for (let j=-n;j<=n;j++) {
        const cell = grid.get(k+i*10000+j);
        if (cell) for (const p of cell) {
          if (p.name!==ignore && (p.x-x)**2+(p.z-z)**2 < (r+p.w)**2+40) return false;
        }
      }
      return true;
    }
    for (const [name,path] of Object.entries(paths)) {
      const main = Object.values(directions).includes(name);
      const branch = name.length===2, split = name.startsWith('exit'), merge = name.startsWith('join');
      const count = main ? 3 : branch ? 1 : name==='riverside' ? 4 : 2;
      const raw = path.filter((p,i)=>!i || u.dist(p,path[i-1])>.01);
      const pts = u.resample(raw,12), end = pts.length-1;
      pts[0]=raw[0]; pts[end]=raw.at(-1);
      // Move the schematic OSM ramp origin out to the shoulder while
      // the ramp still shares pavement with the outside through lane.
      if (split || merge) {
        const axis=u.offset(pts,1);
        for (let i=0;i<=end;i++) {
          const d=split ? i : end-i;
          const right=5.8*(1-smooth((d-12)/18));
          pts[i]=pts[i].map((c,j)=>c-right*(axis[i][j]-c));
        }
      }
      // North of UT the surveyed upper/lower decks run close together.
      // Unstack them laterally for the model's three-lane cross section.
      if (name==='north' || name==='south') {
        const axis=u.offset(pts,1);
        for (let i=0;i<=end;i++) {
          const d=2.85*smooth((-pts[i][1]-7900)/390);
          pts[i]=pts[i].map((c,j)=>c-d*(axis[i][j]-c));
        }
      }
      const normal = u.offset(pts,1);
      const tie = name==='east' ? end : name==='west' ? 0 : -1;
      if (tie>=0) normal[tie] = tie ? eb.xy(0,1) : wb.xy(wb.pts.length-1,1);
      const nodes = [], width = lane*count/2+(main ? .92 : .72);
      let s=0;
      for (let i=0;i<=end;i++) {
        const [x,z]=pts[i];
        if (i) s+=u.dist(pts[i],pts[i-1]);
        const edge = tie<0 ? Infinity : 12*Math.abs(tie-i);
        let lift=0;
        if (name==='south' || name==='north') {
          lift = 8.6*span(z,-8160,-5020,225) + 7.2*span(z,-1720,-1430,205);
        } else if (name==='east' || name==='west') {
          lift = 7.5*(span(x,-2780,-2680,165)+span(x,-2281,-1860,185));
        } else if (name.startsWith('link')) {
          lift = 7.5*span(x,-2780,-2680,165);
        } else if (branch || split || merge) {
          // I-35 exits cross on the third level, SH 71 exits on the fourth.
          const high = branch ? 'EW'.includes(name[0]) : (split ? 'EW' : 'NS').includes(name.at(-1));
          const d = branch ? 1 : (split ? i : end-i)/end;
          lift = (high ? 20.6 : 13.9)*smooth((d-.16)/.84);
        }
        const right=width+lane*smooth((355-edge)/180);
        const y=ground(x)+.018+.15*smooth(edge/160)+lift;
        const p={x,z,y,s,lift,name,w:right,left:width,right,nx:normal[i][0]-x,nz:normal[i][1]-z};
        nodes.push(p);
        const k=key(x,z);
        if (!grid.has(k)) grid.set(k,[]);
        grid.get(k).push(p);
      }
      runs[name]={nodes,count,main,split,merge,branch};
    }
    // Also reserve the cross streets for the terrain lots and trees.
    for(const path of AUS.cityStreets) for(const [x,z] of u.resample(path,12)) {
      const k=key(x,z);
      if (!grid.has(k)) grid.set(k,[]);
      grid.get(k).push({x,z,w:7,name:'arterial'});
    }
    return {members,runs,clear,traffic:makeTraffic(u,runs,AUS.roads.highway(roads).traffic)};
  }

  const at = (p,d,h=0) => [p.x+p.nx*d,p.y+h,p.z+p.nz*d];
  function makeTraffic(u,runs,airport) {
    const traffic=[];
    function add(points,v,stream) {
      // Same order as roads.highway. Continue the very same vehicles
      // across the airport tile, with one stream per physical lane.
      if (stream!=null) {
        const extension=airport[stream].map(([x,z,h])=>[x,h,z]);
        points=stream>=3 ? points.concat(extension) : extension.concat(points);
      }
      const pts=[],hv=[],cum=[];
      let L=0;
      for (const [x,y,z] of points) {
        const p=[x,z], ds=pts.length ? u.dist(p,pts.at(-1)) : 0;
        if (pts.length && ds<.05) continue;
        L+=ds; pts.push(p); hv.push(y); cum.push(L);
      }
      traffic.push({pts,hv,cum,L,off:0,rev:false,v,city:true,cnt:Math.round(L/176)});
    }
    const lanePath=(name,d)=>runs[name].nodes.map(p=>at(p,d));
    for (const name of Object.values(directions)) {
      const inner=name==='east' ? 5 : name==='west' ? 2 : null;
      add(lanePath(name,lane),29,inner);
      add(lanePath(name,0),26,inner==null ? null : inner-1);
    }
    // Reserve the outside lanes for cars changing highways. Cut by the
    // exact exit and merge positions, never respawn at the flyover ends.
    for (const route of ['SE','WN','NW','ES']) {
      const [from,to]=route;
      const exit=runs['exit'+from].nodes, join=runs['join'+to].nodes;
      function truncate(name,p,before) {
        const path=lanePath(name,-lane);
        const dist=q=>Math.hypot(q[0]-p.x,q[2]-p.z);
        const k=path.reduce((best,q,i)=>dist(q)<dist(path[best])?i:best,0);
        return before ? path.slice(0,k) : path.slice(k+1);
      }
      const shift=(nodes,back)=>nodes.map((p,i)=>at(p,(5.8-lane)*(1-smooth((back ? nodes.length-1-i : i)/8))));
      add([...truncate(directions[from],exit[0],true),...shift(exit,false),...lanePath(route,0),
        ...shift(join,true),...truncate(directions[to],join.at(-1),false)],21,route==='SE' ? 3 : route==='WN' ? 0 : null);
    }
    add([...lanePath('riverside',-lane/2),...lanePath('riverEast',-lane/2),...lanePath('to183',-lane/2)],15);
    add([...lanePath('to183',lane/2).reverse(),...lanePath('riverWest',-lane/2),...lanePath('riverside',lane/2).reverse()],14);
    return traffic;
  }

  function build({runs,clear},mesh,C) {
    const asphalt=C('#50545b'), stripe=C('#ecebe1'), amber=C('#ecb34d'), concrete=C('#aba89d'), side=C('#807f78');
    const up=[0,1,0], down=[0,-1,0];
    const lerp=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v));
    for (const [name,{nodes,count,split,merge,branch}] of Object.entries(runs)) {
      for (let i=1;i<nodes.length;i++) {
        const a=nodes[i-1], b=nodes[i];
        const quad=(p,q,r,s,c,n=up)=>mesh.quad(p,q,r,s,c,c,n);
        const open = (split && a.lift<.6) || (merge && b.lift<.6) ||
          (branch && (i<3 || i>nodes.length-3));
        quad(at(a,a.left),at(a,-a.right),at(b,-b.right),at(b,b.left),asphalt);
        const raised=Math.max(a.lift,b.lift)>.25;
        if (raised) quad(at(a,a.left,-1),at(a,-a.right,-1),at(b,-b.right,-1),at(b,b.left,-1),side,down);
        for (const sign of [-1,1]) {
          const l=sign>0 ? a.left : -a.right, r=sign>0 ? b.left : -b.right;
          if (!open) {
            quad(at(a,l-sign*.62,.06),at(a,l-sign*.84,.06),at(b,r-sign*.84,.06),at(b,r-sign*.62,.06),sign>0 ? amber : stripe);
          }
          if (!raised) continue;
          const n=[sign*a.nx,0,sign*a.nz], h=open?0:.76;
          quad(at(a,l,-1),at(a,l,h),at(b,r,h),at(b,r,-1),concrete,n);
          if (h) {
            const li=l-sign*.38, ri=r-sign*.38;
            quad(at(a,li,h),at(a,l,h),at(b,r,h),at(b,ri,h),stripe);
            quad(at(a,li),at(a,li,h),at(b,ri,h),at(b,ri),concrete,n.map(v=>-v));
          }
        }
        if (!open) for (let j=1;j<count+(a.right-a.left>3.25?1:0);j++) {
          const d=(count/2-j)*lane;
          const p=at(a,d-.095,.065),q=at(a,d+.095,.065),r=at(b,d+.095,.065),s=at(b,d-.095,.065);
          if (!d && (name==='riverside'||name==='to183')) quad(p,q,r,s,amber);
          else quad(p,q,lerp(q,r,.32),lerp(p,s,.32),stripe);
        }
        if (a.lift>2.6 && i%4===0 && clear(a.x,a.z,3,name) && !(a.x>-3000 && a.x<-1500)) {
          const rot=Math.atan2(a.nz,a.nx), base=ground(a.x)-.2;
          mesh.box(a.x,base,a.z,2,1.7,a.y-base-1.6,rot,concrete);
          mesh.box(a.x,a.y-1.75,a.z,a.w*1.55,1.9,.78,rot,side);
        }
      }
    }
  }
  // Add the surrounding arterial network to the two existing terrain
  // textures. The small commercial lots and trees are illustrative.
  function district(kit,drive) {
    const rand=kit.rand(7171), lots=[], trees=[];
    const inside=(x,z)=>x>-10970 && x<-3050 && z>-4850 && z<840 &&
      Math.hypot(x+7970,z+6630)>2690 && (x<-5700 || z>-3650);
    for (let i=0;i<2600;i++) {
      const x=-11000+rand()*8000, z=-4900+rand()*5800;
      if (!inside(x,z)) continue;
      const w=26+rand()*46,d=20+rand()*25,r=Math.hypot(w,d)/2;
      if(!drive.clear(x,z,r+20) || lots.some(b=>(b.x-x)**2+(b.z-z)**2<(r+b.r+28)**2)) continue;
      const a=x<-7100 ? .43 : -.3;
      lots.push({x,z,w,d,r,a,h:5+rand()**3*21});
    }
    for(let i=0;i<4700;i++) {
      const x=-11000+rand()*8000, z=-4900+rand()*5800;
      if(!inside(x,z) || !drive.clear(x,z,9) || lots.some(b=>(b.x-x)**2+(b.z-z)**2<(b.r+5)**2)) continue;
      trees.push([x,z,4+rand()*5]);
    }
    function paint(tile,x0,z0,size) {
      const cv=document.createElement('canvas');
      cv.width=cv.height=1536;
      const g=cv.getContext('2d'), k=cv.width/size;
      g.drawImage(tile,0,0,cv.width,cv.height);
      g.scale(k,k); g.translate(-x0,-z0);
      const line=(pts,w,col)=>{
        g.lineWidth=w; g.strokeStyle=col; g.lineJoin='round'; g.beginPath();
        for(const [x,z] of pts) g.lineTo(x,z);
        g.stroke();
      };
      // Small blocks on the extended city tile, drawn below the actual
      // arterials. Preserve the river and the downtown tile above them.
      const r=kit.rand(537);
      g.save();
      g.translate(-8420,-1700); g.rotate(.42);
      for (let i=-24;i<=35;i++) for (let j=-26;j<=25;j++) {
        const x=i*158,z=j*133;
        const X=-8420+.913*x-.408*z, Z=-1700+.408*x+.913*z;
        if (!inside(X,Z) || !drive.clear(X,Z,80) || r()<.17) continue;
        g.fillStyle='#6d715f';g.fillRect(x-79,z-66.5,158,133);
        g.fillStyle=r()<.42?'#63704d':'#747c54';g.fillRect(x-74,z-62,148,124);
        for(let h=0;h<14;h++){
          g.fillStyle=['#9e9484','#b0ab9b','#757366','#565f42','#465936'][Math.floor(r()*5)];
          g.fillRect(x-70+(h%5)*29,z-57+Math.floor(h/5)*39,15+r()*10,11+r()*18);
        }
      }
      g.restore();
      for(const {x,z,w,d,a,h} of lots) {
        g.save();g.translate(x,z);g.rotate(a);
        g.fillStyle='#929184';g.fillRect(-w*.73,-d*.78,w*1.46,d*2);
        g.fillStyle='#717375';g.fillRect(-w*.65,-d*.72,w*1.3,d*1.85);
        g.fillStyle='#acaba1';
        for(let j=-w*.6;j<w*.6;j+=5) g.fillRect(j,d*.8,1,d*.32);
        g.fillStyle='rgba(30,37,40,.42)';g.fillRect(-w/2+h*.47,-d/2-h*.4,w,d);
        g.restore();
      }
      g.fillStyle='#49643e';
      for (const [x,z,r] of trees) { g.beginPath();g.arc(x+4,z-3,r*1.5,0,7);g.fill(); }
      for (const pts of AUS.cityStreets) line(pts,18,'#aaa895');
      for (const pts of AUS.cityStreets) line(pts,13,'#5c6063');
      for (const {nodes} of Object.values(drive.runs)) {
        line(nodes.map(p=>[p.x+p.lift*.52,p.z-p.lift*.35]),nodes[0].left*2+4,'rgba(31,38,40,.46)');
      }
      return cv;
    }
    function build(mesh,C) {
      const roofs=['#d9d5c7','#bcbbb2','#a7acae','#c5b8a2'].map(C);
      const wall=C('#ab9c86'), fascia=C('#757675'), green=['#567342','#3c623d','#6f803d'].map(C);
      for(const {x,z,w,d,a,h} of lots) {
        const y=ground(x);
        mesh.box(x,y-.4,z,w,d,h+.4,a,wall,roofs[Math.floor(rand()*4)]);
        if (h>11) mesh.box(x,y+h,z,9,5,1.5,a,fascia);
      }
      for(const [x,z,r] of trees) {
        const y=ground(x), top=[x,y+1.6*r,z], ref=[x,y,z], c=green[Math.floor(rand()*3)];
        const b=y+r*.83, rim=[[x-r,b,z],[x,b,z+r],[x+r,b,z],[x,b,z-r]];
        for(let i=0;i<4;i++) {
          mesh.triR(rim[i],rim[(i+1)%4],top,c,ref);
          mesh.triR(rim[i],rim[(i+1)%4],ref,green[1],top);
        }
      }
    }
    return {paint,build};
  }
  AUS.cityRoads={plan,build,ground,view,district};
})();
