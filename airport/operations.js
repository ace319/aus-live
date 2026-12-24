// Explore uses the local departure motion and the taxiway graph from Dean's live.js.
// Inbound and outbound traffic use the same clock and reserve their complete paths.
(() => {
  const AUS = window.AUS;
  const AIR = {   // code, and the cities each airline flies to from Austin (a plausible few, not a timetable)
    delta: ['DL', [['ATL', 'Atlanta'], ['DTW', 'Detroit'], ['MSP', 'Minneapolis'], ['SLC', 'Salt Lake City'], ['JFK', 'New York'], ['LAX', 'Los Angeles'], ['SEA', 'Seattle'], ['BOS', 'Boston']]],
    southwest: ['WN', [['DAL', 'Dallas'], ['HOU', 'Houston'], ['DEN', 'Denver'], ['PHX', 'Phoenix'], ['LAS', 'Las Vegas'], ['BNA', 'Nashville'], ['MDW', 'Chicago'], ['BWI', 'Baltimore'], ['OAK', 'Oakland'], ['MCO', 'Orlando']]],
    american: ['AA', [['DFW', 'Dallas-Fort Worth'], ['CLT', 'Charlotte'], ['ORD', 'Chicago'], ['PHX', 'Phoenix'], ['MIA', 'Miami'], ['PHL', 'Philadelphia'], ['LAX', 'Los Angeles']]],
    united: ['UA', [['IAH', 'Houston'], ['ORD', 'Chicago'], ['DEN', 'Denver'], ['EWR', 'Newark'], ['SFO', 'San Francisco'], ['IAD', 'Washington'], ['LAX', 'Los Angeles']]],
    ba: ['BA', [['LHR', 'London']]], lufthansa: ['LH', [['FRA', 'Frankfurt']]], klm: ['KL', [['AMS', 'Amsterdam']]],
    alaska:['AS',[['SEA','Seattle']]], jetblue:['B6',[['BOS','Boston']]],
    copa:['CM',[['PTY','Panama City']]], cayman:['KX',[['GCM','Grand Cayman']]],
    westjet:['WS',[['YYC','Calgary']]], allegiant:['G4',[['LAS','Las Vegas']]],
    frontier:['F9',[['DEN','Denver']]], porter:['PD',[['YYZ','Toronto']]],
    aeromexico:['AM',[['MEX','Mexico City']]], aircanada:['AC',[['YYZ','Toronto']]],
    viva:['VB',[['MTY','Monterrey']]], suncountry:['SY',[['MSP','Minneapolis']]]
  };

  function operations(runway, F = AUS.field) {
    const U = AUS.util, dist = U.dist;
    let serial = 0;
    function flight(p, incoming = false) {
      const [code, cities] = AIR[p.livery];
      const n = ++serial, [airport,city] = cities[(n + Number(p.gate)) % cities.length];
      const number = p.livery === 'ba' ? (p.type === 'b772' ? 186 : 190) - Number(incoming) : 100 + n;
      return {uid:'demo-'+n, ident:code+number, simulated:true, city, gate:p.gate,
        ...(incoming ? {from:airport} : {to:airport})};
    }

    /* ---------------------------------------------------------------- the taxiway graph */
    const nodes = [], index = new Map();   // node: { p: [x, z], e: [[other, length, onRunway]] }
    const nodeAt = (p) => { const k = Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2); let i = index.get(k); if (i === undefined) { i = nodes.length; nodes.push({ p: [p[0], p[1]], e: [] }); index.set(k, i); } return i; };
    const link = (a, b, rw) => { if (a === b || nodes[a].e.some((e) => e[0] === b)) return; const l = dist(nodes[a].p, nodes[b].p); nodes[a].e.push([b, l, rw]); nodes[b].e.push([a, l, rw]); };
    const unlink = (a, b) => { nodes[a].e = nodes[a].e.filter((e) => e[0] !== b); nodes[b].e = nodes[b].e.filter((e) => e[0] !== a); };
    const addLine = (pts, rw) => { const ids = pts.map(nodeAt); for (let i = 1; i < ids.length; i++) link(ids[i - 1], ids[i], rw); return ids; };
    for (const t of F.taxiways) addLine(t.p, false);   // the map's own points: where two taxiways meet they share one, and that is what joins them
    /* a taxiway that ends against the side of another without sharing a point with it: split the other there */
    for (let i = 0, n0 = nodes.length; i < n0; i++) {
      if (nodes[i].e.length !== 1) continue;
      const p = nodes[i].p; let best = 4, hit = null;
      for (let a = 0; a < n0; a++) for (const [b, l] of nodes[a].e) {
        if (a >= b || a === i || b === i || l < 1) continue;
        const A = nodes[a].p, B = nodes[b].p, t = ((p[0] - A[0]) * (B[0] - A[0]) + (p[1] - A[1]) * (B[1] - A[1])) / (l * l); if (t < 0.02 || t > 0.98) continue;
        const q = Math.hypot(p[0] - A[0] - (B[0] - A[0]) * t, p[1] - A[1] - (B[1] - A[1]) * t); if (q < best) { best = q; hit = [a, b]; }
      }
      if (hit) { unlink(hit[0], hit[1]); link(hit[0], i, false); link(i, hit[1], false); }
    }
    const nearestNode = (p, max) => { let best = max || 1e9, id = -1; for (let i = 0; i < nodes.length; i++) { if (!nodes[i].e.length) continue; const q = dist(p, nodes[i].p); if (q < best) { best = q; id = i; } } return id; };
    function route(from, to) {   // the shortest way along the taxiways: a list of points, or null
      const D = new Float64Array(nodes.length).fill(Infinity), prev = new Int32Array(nodes.length).fill(-1), heap = [[0, from]]; D[from] = 0;
      while (heap.length) {
        let m = 0; for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[m][0]) m = i;   // a few hundred entries at most
        const [d, u] = heap.splice(m, 1)[0]; if (d > D[u]) continue; if (u === to) break;
        for (const [v, l] of nodes[u].e) { const nd = d + l; if (nd < D[v]) { D[v] = nd; prev[v] = u; heap.push([nd, v]); } }
      }
      if (!isFinite(D[to])) return null;
      const out = []; for (let u = to; u !== -1; u = prev[u]) out.push(nodes[u].p); return out.reverse();
    }
    const tidy = (pts) => pts.filter((p, i) => !i || dist(p, pts[i - 1]) > 0.5);
    const makePath = (pts, radius) => { const p = tidy(U.fillet(tidy(pts), radius || 30, 3)), d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + dist(p[i], p[i - 1])); return { p, d, L: d[d.length - 1], i: 1 }; };
    const exit = runway.sample(runway.events.exit);
    const exitNode = nearestNode([exit.x,exit.z],5);
    // Intersect the stand lead-in with the first transverse taxilane.
    function arrival(p, targetDock=0) {
      const origin = [p.pos[0],p.pos[2]];
      const crossing=AUS.departures.route(p,runway,0,F)?.crossing;
      if (!crossing || exitNode < 0) return null;
      const dest=nearestNode(crossing,150);
      const pts=dest<0 ? null : route(exitNode,dest);
      if (!pts || pts.length<2) return null;
      while (pts.length>2 && dist(pts.at(-2),crossing)<dist(pts.at(-2),pts.at(-1))) pts.pop();
      const path=makePath([...pts,crossing,origin],p.span>48 ? 38 : 27);
      const begin=exit.t, brake=13, slow=targetDock>0?12:0;
      // Ease off the exit speed and aim for the estimated in-block time.
      // Keep moving even when the board assigns a long taxi allowance.
      const speed=slow ? Math.max(3,Math.min(exit.speed,
        (path.L-exit.speed*slow/2)/Math.max(1,targetDock-begin-(slow+brake)/2))) : exit.speed;
      const extra=(exit.speed-speed)*slow/2;
      const dock=begin+(path.L-extra)/speed+brake/2, duration=dock+7;
      const events={landing:runway.events.landing,taxi:begin+3,dock};
      function sample(t) {
        if (t<begin) return runway.sample(t);
        const left=Math.max(0,dock-t);
        const dt=t-begin;
        const rolling=dt<slow ? exit.speed-(exit.speed-speed)*dt/slow : speed;
        const s=left<brake ? path.L-speed*left**2/(2*brake)
          : dt<slow ? dt*(exit.speed+rolling)/2 : dt*speed+extra;
        const at=U.at(path.p,Math.max(0,Math.min(s,path.L)));
        const yaw=-Math.atan2(at.dir[1],at.dir[0]);
        const phase=left>0 ? 'Taxiing to Gate '+p.gate : p.bridge ? 'Connecting jet bridge' : 'Parking at Gate '+p.gate;
        return {x:at.p[0],z:at.p[1],yaw,t,phase,height:0,pitch:0,gear:true,
          speed:rolling*Math.min(1,left/brake),engine:Math.max(0,Math.min(1,(duration-t)/7))};
      }
      return {sample,duration,events};
    }

    // Check the swept distance between aircraft during each second, including
    // crossings between samples. Retain a runway interval for wake separation.
    function available(path,t,movers) {
      return movers.every(m=>{
        const d=m.departure || m.arrival;
        const event=path.events.landing!=null ? 'landing' : 'takeoff';
        const runwayClear=event==='landing' && t>=path.events.taxi && d.t>=d.path.events.taxi;
        if (!runwayClear && d.path.events[event]!=null && Math.abs(path.events[event]-t-d.path.events[event]+d.t)<95) return false;
        const end=Math.min(path.duration-t,d.path.duration-d.t);
        let x,y,z;
        for (let i=0;i<=Math.ceil(end);i++) {
          const dt=Math.min(i,end), a=path.sample(t+dt), b=d.path.sample(d.t+dt);
          const X=a.x-b.x, Y=a.height-b.height, Z=a.z-b.z;
          if (i===0) { x=X;y=Y;z=Z; }
          const dx=X-x,dy=Y-y,dz=Z-z;
          const k=Math.min(1,Math.max(0,-(dx*x+dy*y+dz*z)/(dx*dx+dy*dy+dz*dz||1)));
          if ((x+k*dx)**2+(y+k*dy)**2+(z+k*dz)**2<65**2) return false;
          x=X;y=Y;z=Z;
        }
        return true;
      });
    }
    return {arrival,flight,available};
  }
  AUS.operations=operations;
})();
