// Keep recorded gate events separate from inferred pre-departure positions
// and time-shifted taxi routes in the snapshot.
(() => {
  const AUS = window.AUS;
  const clean = value => String(value ?? '').trim().toUpperCase();
  const byCode = new Map();
  for (const [id, a] of Object.entries(window.AUS_PASSENGER_AIRLINES)) {
    byCode.set(a.iata,id);
    byCode.set(a.icao,id);
  }
  const codes = { BCS3:'a223', E75L:'e175', E75S:'e175' };
  const regional=[
    ['PSA Airlines','OH','JIA','american'],['SkyWest Airlines','OO','SKW','skywest'],
    ['Envoy Air','MQ','ENY','american'],['Piedmont Airlines','PT','PDT','american'],
    ['Endeavor Air','9E','EDV','delta']
  ];
  for(const [,iata,icao] of regional){ byCode.set(iata,iata);byCode.set(icao,iata); }
  const gateNo=value=>clean(value).replace(/^0+(?=\d)/,'');
  const maxAge = 90*60*1000;

  // Keep conflicting marketing and operating carriers in search only.
  function matchingAirline(f) {
    const ident=clean(f.ident).replace(/\s+/g,'');
    const prefix=ident.match(/^([A-Z]{3}|[A-Z0-9]{2})\d+[A-Z]?$/)?.[1];
    const carrier=byCode.get(prefix);
    return carrier && carrier===byCode.get(clean(f.operator)||prefix) ? carrier : null;
  }

  function model(f,gate){
    const carrier=matchingAirline(f),operator=regional.find(r=>r[1]===carrier);
    const livery=operator?.[3]||carrier,code=clean(f.type),type=codes[code]||code.toLowerCase();
    if(!carrier || !Object.hasOwn(window.FLEET,type) || !window.FLEET[type].liveries?.[livery] ||
       !AUS.field.gates.some(g=>g.ref===gate)) return null;
    return {gate,stand:AUS.gateStands[gate],type,livery,operatorName:operator?.[0]};
  }

  function assignments(board) {
    const now = Date.parse(board?.fetched);
    if (!Number.isFinite(now) || !['AUS','KAUS'].includes(clean(board.airport))) throw Error('Invalid Austin board');
    const events = [];
    for (const [key, arrival] of [['arrivals',true],['scheduledArrivals',true],['departures',false],['scheduledDepartures',false]]) {
      for (const f of board[key] || []) {
        const at = Date.parse(arrival ? f.actualIn : f.actualOut);
        const airport = clean(arrival ? f.to : f.from);
        if (airport && !['AUS','KAUS'].includes(airport)) continue;
        if (!Number.isFinite(at) || at > now || now-at > maxAge || f.cancelled) continue;
        if (arrival && (f.diverted || /taxi|en route|cancel|divert/i.test(f.status))) continue;
        const gate = gateNo(arrival ? f.gateIn : f.gateOut);
        events.push({at, gate, arrival, f, tail:clean(f.registration)});
      }
    }
    const occupied = new Map();
    for (const event of events.sort((a,b) => a.at-b.at || Number(b.arrival)-Number(a.arrival))) {
      const {gate, tail, arrival, at} = event;
      if (tail) for (const [g, prior] of occupied) if (prior.tail === tail) occupied.delete(g);
      if (!gate) continue;
      const prior = occupied.get(gate);
      if (!arrival) occupied.delete(gate);
      else if (prior?.at === at && prior.f?.ident !== event.f.ident) occupied.set(gate,{at});
      else occupied.set(gate,event);
    }
    const rows = [];
    for (const [gate,{f,tail}] of occupied) {
      if (!f || !AUS.field.gates.some(g => g.ref === gate)) continue;
      const ident = clean(f.ident).replace(/\s+/g,'');
      const match=model(f,gate);
      if(!match) continue;
      rows.push({...match, flight:{ident,operatorName:match.operatorName, registration:tail, from:clean(f.from), actualIn:f.actualIn, city:f.fromCity, status:f.status, scheduled:f.scheduledIn, estimated:f.estimatedIn}});
    }
    return rows;
  }

  // A separate opt-in replay uses the first future departure for each gate.
  // A schedule alone never populates the recorded arrivals view.
  function departures(board) {
    const now = Date.parse(board?.fetched);
    if (!Number.isFinite(now) || !['AUS','KAUS'].includes(clean(board.airport))) return [];
    const byGate = new Map();
    for (const f of board.scheduledDepartures || []) {
      if (f.cancelled || f.diverted || f.actualOut || !['AUS','KAUS'].includes(clean(f.from))) continue;
      const gate=gateNo(f.gateOut);
      const out=f.estimatedOut || f.scheduledOut, at=Date.parse(out);
      if (!gate || !Number.isFinite(at) || at<now || at-now>6*3600000 || byGate.get(gate)?.at<=at) continue;
      const match=model(f,gate);
      byGate.set(gate,{...match,at,flight:{operatorName:match?.operatorName,
        ident:clean(f.ident), registration:clean(f.registration), to:clean(f.to), out, city:f.toCity, status:f.status, scheduled:f.scheduledOut, estimated:f.estimatedOut
      }});
    }
    return [...byGate.values()].filter(row=>row.livery && window.FLEET[row.type]?.liveries?.[row.livery]
      && AUS.field.gates.some(g=>g.ref===row.gate)).sort((a,b)=>a.at-b.at);
  }

  // Only infer gate presence for imminent departures with a specific tail,
  // stand and current estimate. They are never recorded as gate arrivals.
  function scene(board, operations=false) {
    const rows=assignments(board), taxi=[];
    const now=Date.parse(board.fetched);
    const gates=new Set(rows.map(r=>r.gate)),tails=new Set(rows.map(r=>r.flight.registration).filter(Boolean));
    const blocked=new Set();
    // An unsupported or ambiguous arrival still reserves its reported stand.
    for(const f of [...(board.arrivals||[]),...(board.scheduledArrivals||[])]){
      const age=now-Date.parse(f.actualIn);
      if(!f.cancelled && !f.diverted && age>=0 && age<=maxAge) {
        const released=operations && [...board.departures,...board.scheduledDepartures].some(d=>
          !d.cancelled && gateNo(d.gateOut)===gateNo(f.gateIn) &&
          Date.parse(d.actualOut)>=Date.parse(f.actualIn) && Date.parse(d.actualOut)<=now);
        if(!released) gates.add(gateNo(f.gateIn));
      }
    }
    const inbound=[...board.arrivals||[],...board.scheduledArrivals||[]];
    const outbound=[...board.departures||[],...board.scheduledDepartures||[]];
    for(const [arriving,list] of [[true,inbound],[false,outbound]]){
      for(const f of list){
        if(f.cancelled || f.diverted || !['AUS','KAUS'].includes(clean(arriving?f.to:f.from))) continue;
        const tail=clean(f.registration), at=Date.parse(f.actualOut);
        if(tail && (arriving ? !f.actualIn : at<=now)) blocked.add(tail);
        if(!/taxi/i.test(f.status) || (arriving ? f.actualIn : !Number.isFinite(at)||at>now||now-at>45*60000)) continue;
        const gate=gateNo(arriving?f.gateIn:f.gateOut),ident=clean(f.ident);
        if(!gate || ((!operations || arriving) && gates.has(gate)) || tails.has(tail) || taxi.some(r=>r.flight.ident===ident)) continue;
        const match=model(f,gate);
        if(!match) continue;
        if(!operations || arriving) gates.add(gate);
        if(tail) tails.add(tail);
        taxi.push({...match,arriving,at,flight:{ident,registration:tail,operatorName:match.operatorName,
          city:arriving?f.fromCity:f.toCity,from:arriving?f.from:null,to:arriving?null:f.to,
          status:f.status,taxi:true,uid:'taxi-'+ident,scheduled:arriving?f.scheduledIn:f.scheduledOut,
          estimated:arriving?f.estimatedIn:f.estimatedOut}});
      }
    }
    for(const row of departures(board)){
      const {registration:tail,estimated,scheduled,ident,status}=row.flight;
      if(!estimated || !scheduled || !tail || blocked.has(tail) || tails.has(tail) || gates.has(row.gate) ||
          row.at-now>15*60000 || !/scheduled|boarding|delayed/i.test(status) ||
          /left gate|cancel|taxi|en route|divert/i.test(status) ||
          rows.some(r=>r.flight.ident===ident) || taxi.some(r=>r.flight.ident===ident)) continue;
      row.flight.inferred=true;
      rows.push(row);
      gates.add(row.gate);
      tails.add(tail);
    }
    return {rows,taxi};
  }

  // Start on the ground, after landing or pushback. Find a conflict-free
  // point on each simulated taxi route, with the earliest gate-outs first.
  function movements(taxi,route,ops) {
    if(route.north) return surfaceQueue(taxi,route,ops);
    const active=[];
    for(const row of [...taxi].sort((a,b)=>Number(b.arriving)-Number(a.arriving)||
      (a.arriving?Date.parse(a.flight.estimated)-Date.parse(b.flight.estimated):a.at-b.at))){
      const [stand]=AUS.computePark(window.FLEET,window.Aircraft,[row]).park;
      if(!stand) continue;
      const path=row.arriving?ops.arrival(stand):AUS.departures.route(stand,route);
      if(!path) continue;
      const end=row.arriving?path.events.dock-28:path.events.takeoff-55;
      const count=active.length;
      for(let t=end;t>=path.events.taxi;t-=5){
        if(!ops.available(path,t,active)) continue;
        active.push({[row.arriving?'arrival':'departure']:{path,t,stand}});
        break;
      }
      if(row.arriving || active.length!==count) continue;
      // If the runway queue is full, hold at the taxi start after pushback.
      const start=path.events.taxi;
      for(let delay=15;delay<=360;delay+=15){
        const waiting={
          duration:path.duration+delay,events:{...path.events,takeoff:path.events.takeoff+delay},
          sample(t){
            const pose=path.sample(Math.max(start,t-delay));
            return {...pose,t,phase:t<start+delay?'Holding for taxi clearance':pose.phase};
          }
        };
        if(!ops.available(waiting,start,active)) continue;
        active.push({departure:{path:waiting,t:start,stand}});
        break;
      }
    }
    return active;
  }

  // Use the most recent reported runway pair, never the filed destination
  // runway. Scheduled flights may have no runway assignment yet.
  function itinerary(board,rows,taxi) {
    const now=Date.parse(board.fetched), jobs=[];
    const runway=(list,key)=>{
      const counts=new Map();
      for(const f of list) if(f[key]) counts.set(f[key],1+(counts.get(f[key])||0));
      return [...counts].sort((a,b)=>b[1]-a[1])[0]?.[0];
    };
    const north=runway(board.arrivals,'runwayOn')==='36L' && runway(board.departures,'runwayOff')==='36R';
    const leg=(f,arrival)=>({
      ident:clean(f.ident),registration:clean(f.registration),taxi:true,
      uid:(arrival?'in-':'out-')+clean(f.ident),
      from:arrival?f.from:null,to:arrival?null:f.to,city:arrival?f.fromCity:f.toCity,
      scheduled:arrival?f.scheduledIn:f.scheduledOut,estimated:arrival?f.estimatedIn:f.estimatedOut,
      filed:f.route?.trim(), actualOut:arrival?null:f.actualOut,
      runway:arrival?(north?'36L':'18R'):(north?'36R':'18L')
    });
    for(const r of taxi){
      const sources=r.arriving?[...board.arrivals,...board.scheduledArrivals]:[...board.scheduledDepartures,...board.departures];
      const f=sources.find(f=>clean(f.ident)===r.flight.ident && clean(f.registration)===r.flight.registration);
      if(!f) continue;
      Object.assign(r.flight,leg(f,r.arriving),{status:null});
      r.remaining=(Date.parse(r.arriving?f.estimatedIn:f.estimatedOff)-now)/1000;
      r.since=(now-Date.parse(r.arriving?f.actualOn:f.actualOut))/1000;
    }
    const present=[...rows,...taxi.filter(r=>r.arriving)];
    for(const r of departures(board)){
      // Never push out another aircraft just because its gate matches.
      const p=present.find(p=>p.gate===r.gate && p.type===r.type && p.livery===r.livery &&
        p.flight.registration && p.flight.registration===r.flight.registration);
      if(!p || p.flight.next) continue;
      const f=board.scheduledDepartures.find(f=>clean(f.ident)===r.flight.ident && clean(f.registration)===r.flight.registration);
      if(!f) continue;
      const flight={...r.flight,...leg(f,false),status:null};
      p.flight.next={ident:flight.ident,to:flight.to,out:flight.out,filed:flight.filed,runway:flight.runway};
      jobs.push({gate:r.gate,flight,due:(r.at-now)/1000});
    }
    for(const f of board.scheduledArrivals){
      if(f.actualOn || f.actualIn || f.cancelled || f.diverted || !['AUS','KAUS'].includes(clean(f.to))) continue;
      const gate=gateNo(f.gateIn), match=model(f,gate);
      const dock=(Date.parse(f.estimatedIn||f.scheduledIn)-now)/1000;
      const land=(Date.parse(f.estimatedOn||f.scheduledOn)-now)/1000;
      if(!match || !Number.isFinite(land) || land < -900 || land>21600) continue;
      if([...rows,...taxi,...jobs].some(r=>r.flight.ident===clean(f.ident) ||
          (f.registration && r.flight.registration===clean(f.registration)))) continue;
      const flight={...leg(f,true),operatorName:match.operatorName};
      jobs.push({...match,arrival:true,flight,land,dock});
    }
    return {jobs,north};
  }

  // Distribute the already-taxiing departures along B in expected takeoff
  // order. Slow the queue up to the hold line, then use normal takeoff speeds.
  function surfaceQueue(taxi,route,ops){
    const active=[];
    let next=0;
    for(const r of [...taxi].sort((a,b)=>Number(b.arriving)-Number(a.arriving) ||
      (a.remaining-b.remaining || a.at-b.at))){
      const [stand]=AUS.computePark(window.FLEET,window.Aircraft,[r]).park;
      if(!stand) continue;
      if(r.arriving){
        const elapsed=Math.max(route.events.exit+3,route.events.touchdown+(r.since||0));
        const path=ops.arrival(stand,elapsed+Math.max(0,r.remaining||0));
        if(!path) continue;
        const begin=Math.max(path.events.taxi,Math.min(elapsed,path.events.dock-25));
        for(let t=begin;t>=path.events.taxi;t-=5){
          if(!ops.available(path,t,active)) continue;
          active.push({arrival:{stand,t,path}});
          break;
        }
        continue;
      }
      const base=AUS.departures.route(stand,route);
      if(!base) continue;
      const {hold,liftoff,join}=base.events;
      const roll=liftoff-hold;
      for(let off=Math.max(roll+10,r.remaining||0,next);off<1800;off+=10){
        const wait=off-roll;
        const rate=Math.min(0.48,(hold-join)/wait);
        const t=hold-wait*rate, delay=wait*(1-rate);
        const events={...base.events,hold:hold+delay,takeoff:base.events.takeoff+delay,liftoff:liftoff+delay};
        const path={events,preview:base,duration:base.duration+delay,sample(sec){
          const queued=sec<events.hold;
          const pose=base.sample(queued?t+(sec-t)*rate:sec-delay);
          return {...pose,t:sec,speed:pose.speed*(queued?rate:1)};
        }};
        if(!ops.available(path,t,active)) continue;
        active.push({departure:{stand,t,path}});
        next=off+100;
        break;
      }
    }
    return active;
  }

  function localDeadline(seconds) {
    return new Date(Date.now()+seconds*1000).toLocaleString('en-US',{
      timeZone:'America/Chicago',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'
    });
  }

  async function read(replay=false,operations=false) {
    try {
      const r = await fetch(operations?'/saved-board.json':'/api/aus-flights', {cache:'no-store',signal:AbortSignal.timeout(12000)});
      if (!r.ok) {
        const delay=Number(r.headers.get('Retry-After'));
        const reason=r.status===403?'Private board · Owner access required'
          : r.status===429 && delay>0?'Daily limit · Try after '+localDeadline(delay)
          : r.status===429?'Daily limit reached':'FlightAware board unavailable';
        return {fetched:null,rows:[],replay,operations,reason};
      }
      const board = AUS.commercial.filterBoard(await r.json());
      const {rows,taxi} = replay ? {rows:departures(board),taxi:[]} : scene(board,operations);
      // Keep the board searchable even when a model, livery or stand is missing.
      const flights=[];
      const lists=replay ? ['scheduledDepartures'] : ['arrivals','departures','scheduledArrivals','scheduledDepartures'];
      for (const list of lists) for (const f of board[list] || []) {
        const arrival=list.toLowerCase().includes('arrival');
        const ident=clean(f.ident).replace(/\s+/g,'');
        if (!ident) continue;
        flights.push({ident, operator:clean(f.operator), type:clean(f.type), registration:clean(f.registration),
          city:arrival ? f.fromCity : f.toCity, from:arrival ? f.from : null, to:arrival ? null : f.to,
          gate:clean(arrival ? f.gateIn : f.gateOut), status:f.cancelled ? 'Cancelled' : f.status,
          scheduled:arrival ? f.scheduledIn : f.scheduledOut, estimated:arrival ? f.estimatedIn : f.estimatedOut});
      }
      return {fetched:board.fetched, rows, taxi, replay, flights, operations, ...(operations?itinerary(board,rows,taxi):{})};
    } catch {
      return {fetched:null, rows:[], replay,operations};
    }
  }
  AUS.flightBoard = { assignments, departures, scene, itinerary, movements, read };
})();
