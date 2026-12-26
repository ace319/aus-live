// Gate movements are simulated. Distances are metres and all times use the
// playback clock, including the approach to the shared runway route.
(() => {
  const AUS = window.AUS;
  const clamp = x => Math.max(0,Math.min(1,x));
  const smooth = x => clamp(x)**2*(3-2*clamp(x));
  const mix = (a,b,t) => a.map((n,i)=>n+(b[i]-n)*t);
  const sub = (a,b) => [a[0]-b[0],a[1]-b[1]];
  const cross = (a,b) => a[0]*b[1]-a[1]*b[0];

  function path(points) {
    const stations = [0], pts = [points[0]];
    for (const p of points.slice(1)) {
      const d = AUS.util.dist(pts.at(-1),p);
      if (d > 0.001) { stations.push(stations.at(-1)+d); pts.push(p); }
    }
    const length = stations.at(-1);
    function at(s) {
      let a=0,b=pts.length-1;
      while (b-a>1) {
        const k = (a+b)>>1;
        if (s < stations[k]) b=k; else a=k;
      }
      return mix(pts[a],pts[b],(s-stations[a])/(stations[b]-stations[a]));
    }
    return {at,length,pts,stations};
  }

  // Select a path around the appropriate end of the concourse. Both paths
  // merge into G1, then use the existing hold, lineup, rotation and climb.
  function lane(gate,field) {
    const t = i => field.taxiways[i].p;
    const east = [2,3,4,5,6,7,8,9,10,11].includes(+gate);
    const g1 = t(11).slice(15,east?23:30).reverse();
    return path(east ? [
      ...t(131).slice().reverse(), ...t(127).slice().reverse(),
      ...t(129).slice().reverse(), ...t(122).slice().reverse(), ...g1
    ] : [
      ...t(120).slice(2).reverse(), ...t(124).slice().reverse(),
      ...t(5).slice(15,60), ...g1
    ]);
  }
  // Pushbacks that end further along: meters past the stand line, where the turn starts, how long it straightens.
  const FINISH={3:[3,0.63,23],25:[-12,0.7,32],27:[-18,0.6,14],29:[4,0.6,20]};
  // Gates 25 and 27 open onto the lane beside the west blast screen, one wing's length away. Aircraft keep to the
  // apron side of the lane there and ease back onto the line once they are past the screen.
  const abreast=(p,[x,z]) => (p.gate==='25' || p.gate==='27') && Math.abs(z+135)<6 ? [x,z+6*smooth((x+835)/50)] : [x,z];
  // Where the line into a stand bends, and the way back out from there. Most stands have a straight line.
  function knee(p) {
    if (!p.bend) return null;
    const {at,out}=p.bend, d=AUS.util.dist(at,out);
    return {at,back:sub(out,at).map(n=>n/d),straight:AUS.util.dist(at,[p.pos[0],p.pos[2]])};
  }
  function departureRoute(p,runway,wait=0,field=AUS.field) {
    const road = lane(p.gate,field);
    const start=[p.pos[0],p.pos[2]], bent=knee(p), leave=bent?.at || start, back=bent?.back || p.dir.map(n=>-n);
    let turn;
    for (let i=1;i<road.pts.length;i++) {
      const a=road.pts[i-1], b=road.pts[i], v=sub(b,a), w=sub(a,leave);
      const den=cross(back,v);
      if (Math.abs(den)<1e-8) continue;
      const d=cross(w,v)/den, u=cross(w,back)/den;
      // Lead-ins often meet exactly at a shared vertex. Roundoff after
      // aligning a door to its bridge can put u just outside both segments.
      if (u < -1e-9 || u > 1+1e-9 || d<15 || (turn && d>=turn.d)) continue;
      turn={ d, s:road.stations[i-1]+clamp(u)*AUS.util.dist(a,b) };
    }
    if (!turn) return null;
    // Roll straight back beyond adjacent wings before the tug steers the
    // nose into the onward direction. End the turn tangent to the taxiway.
    const bend = Math.min(turn.d*0.48,p.span>50?43:28);
    // The A350 requires a wider arc at the northeast corner of R1.
    // The west gates finish further along, so the tail stays clear of the west fence and the screen.
    const [past,begin,reach] = FINISH[p.gate] || [-bend,bend/turn.d];
    const stop = turn.s + past;
    const {track,drive,wrap}=AUS.steer, big=p.span>50;
    // The way out as the aircraft drives it: rounded bends, and past the join so it merges on the same curve.
    // A stand can open onto the very start of its lane, so the line runs on straight behind it.
    const lead=60, line=track([road.at(-lead),...road.pts].map(q=>abreast(p,q)).concat(runway.after||[]),{radius:big?40:30,ease:9});
    const from=line.station(lead+stop), rest=line.pose(from), ahead=[Math.cos(rest.yaw),-Math.sin(rest.yaw)];
    const a=road.at(turn.s), b=mix(a,leave,begin), c=[rest.x,rest.z];
    // The turn ends a few meters early, so the push finishes straight along the lane.
    const settle=ahead.map((n,i)=>c[i]+n*7), handle = AUS.util.dist(b,settle)*0.5;
    const inControl = mix(b,a,handle/AUS.util.dist(b,a));
    const outControl = ahead.map((n,i)=>settle[i]+n*(reach??handle));
    const push=[start];
    if (bent) {   // ease round the bend in the line
      const reach=Math.min(bent.straight,AUS.util.dist(leave,b))*0.95, from=leave.map((n,i)=>n+p.dir[i]*reach), to=leave.map((n,i)=>n+back[i]*reach);
      for(let k=0;k<=12;k++) push.push(mix(mix(from,leave,k/12),mix(leave,to,k/12),k/12));
    }
    push.push(b);
    for(let k=1;k<=28;k++) {
      const t=k/28;
      const mid=mix(inControl,outControl,t);
      push.push(mix(mix(mix(b,inControl,t),mid,t),mix(mid,mix(outControl,settle,t),t),t));
    }
    push.push(c);
    const reverse=track(push,{ease:4});
    const pushed=drive(reverse,{from:0,to:reverse.length,cruise:big?2.6:3,turn:0.1,accel:0.35,brake:0.35});
    const ready=p.bridge?6:3, clear=ready+wait, release=clear+pushed.duration;
    const unhook=release+4, taxi=release+13;
    const merge=runway.sample(runway.join);
    const out=drive(line,{from,to:line.station(lead+road.length),v1:merge.speed,cruise:10.5,accel:0.5});
    const join=taxi+out.duration;
    const takeoff=join+runway.events.takeoff-runway.join;
    const duration=join+runway.duration-runway.join;
    const events={clear,release,taxi,join,takeoff};
    if(runway.north) {
      events.hold=join+runway.events.hold-runway.join;
      events.liftoff=join+runway.events.liftoff-runway.join;
    }
    const end=line.pose(line.station(lead+road.length));
    function sample(t) {
      if(t>=join) {
        const pose=runway.sample(Math.min(runway.duration-0.001,runway.join+t-join));
        return {...pose,t,bridge:1,engine:1,tug:false};
      }
      let phase, speed=0, pos=start, yaw=p.rotY;
      if (t<ready) phase=p.bridge?'Retracting jet bridge':'Connecting tug';
      else if (t<clear) phase='Awaiting pushback';
      else if (t<taxi) {
        const {s,v}=pushed.at(t-clear), pose=reverse.pose(s);
        speed=v; pos=[pose.x,pose.z]; yaw=pose.yaw+Math.PI;
        // Take up the stand heading and the lane heading exactly at the two ends.
        yaw+=wrap(p.rotY-yaw)*(1-smooth(s/6))+wrap(rest.yaw-yaw)*smooth(1-(reverse.length-s)/6);
        phase=t<release?'Pushback':t<release+3?'Starting engines':'Tug disconnect';
      } else {
        const {s,v}=out.at(t-taxi), pose=line.pose(s), k=smooth(1-(join-t)/6);
        speed=v; pos=[pose.x+(merge.x-end.x)*k,pose.z+(merge.z-end.z)*k];
        yaw=pose.yaw+wrap(merge.yaw-end.yaw)*k;
        phase='Taxiing to '+(runway.departure||'18L');
      }
      return {t,x:pos[0],z:pos[1],yaw,height:0,pitch:0,gear:true,speed,phase,
        bridge:smooth(t/ready), engine:smooth((t-release)/6),
        tug:t<unhook};
    }
    return {sample,events,duration, crossing:a, home:tugHome(p,c,ahead,a,unhook,bent)};
  }

  // Unhooked, the tug pulls ahead of the nose, turns onto the stand line and drives back to where it started: in
  // front of the empty stand, facing the terminal. Its own origin is the towbar's eye; it steers about its middle.
  const TUG=6.6;
  function tugHome(p,c,ahead,crossing,start,bent) {
    const eye=p.spec.origin-p.spec.gear[0].s, reach=eye+TUG, to=p.dir;
    const from=[c[0]+ahead[0]*reach,c[1]+ahead[1]*reach], home=[p.pos[0]+to[0]*reach,p.pos[2]+to[1]*reach];
    // A tug that ends up past the stand line cuts back to it further in, clear of the wing.
    const past=(from[0]-crossing[0])*ahead[0]+(from[1]-crossing[1])*ahead[1];
    const enter=past>-4 ? 26+past*0.6 : 14;
    const line=AUS.steer.track([from,ahead.map((n,i)=>from[i]+n*5),...(bent ? [bent.back.map((n,i)=>crossing[i]-n*enter),bent.at] : [to.map((n,i)=>crossing[i]+n*enter)]),home],{radius:9,ease:3});
    const plan=AUS.steer.drive(line,{from:0,to:line.length,cruise:6,turn:0.5,side:1.3,accel:0.9,brake:0.7});
    // The steering filter rounds the first tangent. Match the towbar
    // exactly at release, then blend into the return over six metres.
    const align=AUS.steer.wrap(-Math.atan2(ahead[1],ahead[0])-line.pose(0).yaw);
    return {start,end:start+plan.duration,sample(t) {
      const {s,v}=plan.at(t-start), pose=line.pose(s);
      const yaw=pose.yaw+align*(1-smooth(s/6));
      return {x:pose.x-Math.cos(yaw)*TUG,z:pose.z+Math.sin(yaw)*TUG,yaw,speed:v};
    }};
  }

  // A low-profile tow tractor, towbar and warning lights, in the aircraft's
  // local frame. The end of the bar stays on the nose gear during pushback.
  function tug(THREE) {
    const cube = new THREE.BoxGeometry().toNonIndexed(), tire = new THREE.CylinderGeometry(0.45,0.45,0.36,16).toNonIndexed();
    const position=[], normal=[], tint=[], color3=new THREE.Color(), at=new THREE.Object3D();
    function part(color,x,y,z,l,h,w,geometry=cube) {
      at.scale.set(l,h,w); at.position.set(x,y,z); at.rotation.set(geometry===tire?Math.PI/2:0,0,0); at.updateMatrix();
      const g=geometry.clone().applyMatrix4(at.matrix);
      position.push(...g.attributes.position.array); normal.push(...g.attributes.normal.array);
      color3.set(color); for(let i=0;i<g.attributes.position.count;i++) tint.push(color3.r,color3.g,color3.b);
    }
    const white=0xedece4, yellow=0xffb420, black=0x242832;
    part(yellow,2,0.35,0,4.1,0.17,0.18);
    part(black,6.6,0.55,0,5.6,0.56,2.65);
    part(white,6.6,0.96,0,5.35,0.55,2.8);
    part(0x294152,7.85,1.59,0,1.7,0.85,2.28);
    part(white,7.85,2.06,0,1.88,0.16,2.48);
    part(yellow,7.7,2.27,0,0.32,0.28,0.32);
    for(const side of [-1,1]) {
      part(yellow,6.6,0.98,side*1.41,5.2,0.16,0.04);
      part(white,8.56,1.6,side*1.13,0.12,0.88,0.1);
      for(const x of [4.96,8.35]) {
        part(black,x,0.45,side*1.30,1,1,1,tire);
        part(white,x,0.45,side*1.49,0.5,0.15,0.5,tire);
      }
    }
    // One mesh for the whole tug.
    const body=new THREE.BufferGeometry();
    for(const [name,list] of [['position',position],['normal',normal],['color',tint]]) body.setAttribute(name,new THREE.Float32BufferAttribute(list,3));
    const mesh=new THREE.Mesh(body,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.66}));
    mesh.castShadow=mesh.receiveShadow=true;
    return new THREE.Group().add(mesh);
  }
  // Reserve a slot on the background loop before starting a demonstration.
  // The tug waits at the stand so background traffic stays continuous.
  function slot(route,traffic,clock,offsets) {
    if (!offsets.length) return 0;
    const samples=[];
    for (let t=0;t<route.events.takeoff+20;t++) samples.push(route.sample(t));
    const background = Array.from({length:Math.ceil(traffic.duration)},(_,i)=>traffic.sample(clock+i));
    for (let shift=0;shift<traffic.duration;shift++) {
      const free=offsets.every(offset=>samples.every((p,i)=>{
        const t=offset+shift+i;
        const q=background[Math.floor(t%traffic.duration)];
        return Math.abs(p.x-q.x)>68 || Math.hypot(p.x-q.x,p.z-q.z)>68;
      }));
      if (free) return shift;
    }
    return null;
  }
  function clear(path,movers) {
    return movers.every(plane=>{
      const d=plane.departure;
      if (!d) return true;
      const end=Math.min(path.events.takeoff+20,d.path.duration-d.t);
      for (let i=0;i<end;i++) {
        const a=path.sample(i), b=d.path.sample(d.t+i);
        if (Math.hypot(a.x-b.x,a.z-b.z,a.height-b.height)<65) return false;
      }
      return true;
    });
  }
  AUS.departures={abreast,knee,route:departureRoute,tug,slot,clear};
})();
