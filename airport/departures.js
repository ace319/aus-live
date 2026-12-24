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
  function departureRoute(p,runway,wait=0,field=AUS.field) {
    const road = lane(p.gate,field);
    const start=[p.pos[0],p.pos[2]], back=p.dir.map(n=>-n);
    let turn;
    for (let i=1;i<road.pts.length;i++) {
      const a=road.pts[i-1], b=road.pts[i], v=sub(b,a), w=sub(a,start);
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
    const stop = turn.s + (p.gate==='3' ? 3 : -bend);
    const a=road.at(turn.s), b=mix(a,start,p.gate==='3'?0.63:bend/turn.d), c=road.at(stop);
    const handle = AUS.util.dist(b,c)*0.45;
    const inControl = mix(b,a,handle/AUS.util.dist(b,a));
    const outControl = mix(c,road.at(stop+2),(p.gate==='3'?23:handle)/2);
    const push=[start,b];
    for(let k=1;k<=28;k++) {
      const t=k/28;
      const mid=mix(inControl,outControl,t);
      push.push(mix(mix(mix(b,inControl,t),mid,t),mix(mid,mix(outControl,c,t),t),t));
    }
    const reverse=path(push);
    const ready=p.bridge?6:3, clear=ready+wait, release=clear+reverse.length/3.3+3;
    const taxi=release+7, accel=9, brake=6;
    const cruise=Math.min(10.5,7+Math.max(0,road.length-stop-170)/45);
    const join=taxi+(road.length-stop+(cruise-7)*brake/2)/cruise+accel/2;
    const takeoff=join+runway.events.takeoff-runway.join;
    const duration=join+runway.duration-runway.join;
    const events={clear,release,taxi,join,takeoff};
    if(runway.north) {
      events.hold=join+runway.events.hold-runway.join;
      events.liftoff=join+runway.events.liftoff-runway.join;
    }
    function sample(t) {
      if(t>=join) {
        const pose=runway.sample(Math.min(runway.duration-0.001,runway.join+t-join));
        return {...pose,t,bridge:1,engine:1,tug:false};
      }
      let phase, speed=0, pos=start, yaw=p.rotY;
      if (t<ready) phase=p.bridge?'Retracting jet bridge':'Connecting tug';
      else if (t<clear) phase='Awaiting pushback';
      else if (t<taxi) {
        const total=release-clear, d=Math.min(total,t-clear);
        const ramp=3, peak=reverse.length/(total-ramp);
        const s=d<ramp ? peak*d*d/(2*ramp) : d>total-ramp ?
          reverse.length-peak*(total-d)**2/(2*ramp) : peak*(d-ramp/2);
        speed=peak*Math.min(1,d/ramp,(total-d)/ramp);
        pos=reverse.at(s);
        const v=sub(reverse.at(s-2),reverse.at(s+2));
        yaw=-Math.atan2(v[1],v[0]);
        // Ease the nose into the lane heading before the tug comes to rest.
        if (t>release-3) {
          const laneDir=sub(road.at(stop+4),road.at(stop-4));
          const delta=-Math.atan2(laneDir[1],laneDir[0])-yaw;
          yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*smooth((t-release+3)/3);
        }
        phase=t<release?'Pushback':t<release+3?'Starting engines':'Tug disconnect';
      } else {
        const d=t-taxi;
        const slow=Math.max(0,t-join+brake);
        speed=cruise*clamp(d/accel)-(cruise-7)*slow/brake;
        const s=stop+cruise*(d<accel?d*d/(2*accel):d-accel/2)-(cruise-7)*slow*slow/(2*brake);
        pos=road.at(s);
        const v=sub(road.at(s+4),road.at(s-4));
        yaw=-Math.atan2(v[1],v[0]);
        phase='Taxiing to '+(runway.departure||'18L');
      }
      if (t>join-2) {
        const delta=runway.sample(runway.join).yaw-yaw;
        yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*smooth(1-(join-t)/2);
      }
      return {t,x:pos[0],z:pos[1],yaw,height:0,pitch:0,gear:true,speed,phase,
        bridge:smooth(t/ready), engine:smooth((t-release)/6),
        tug:t<taxi, disconnect:smooth((t-release-3)/4)};
    }
    return {sample,events,duration, crossing:a};
  }

  // A low-profile tow tractor, towbar and warning lights, in the aircraft's
  // local frame. The end of the bar stays on the nose gear during pushback.
  function tug(THREE) {
    const group = new THREE.Group();
    const cube = new THREE.BoxGeometry(), tire = new THREE.CylinderGeometry(0.45,0.45,0.36,16);
    const paint = new Map();
    function part(color,x,y,z,l,h,w,geometry=cube) {
      if (!paint.has(color)) paint.set(color,new THREE.MeshStandardMaterial({color,roughness:0.66}));
      const m=new THREE.Mesh(geometry,paint.get(color));
      m.scale.set(l,h,w); m.position.set(x,y,z);
      m.castShadow=true; m.receiveShadow=true; group.add(m);
      return m;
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
        part(black,x,0.45,side*1.30,1,1,1,tire).rotation.x=Math.PI/2;
        part(white,x,0.45,side*1.49,0.5,0.15,0.5,tire).rotation.x=Math.PI/2;
      }
    }
    return group;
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
  AUS.departures={route:departureRoute,tug,slot,clear};
})();
