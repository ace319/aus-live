// A snapshot is separate from the demonstration. Gate occupancy is inferred from
// recorded gate events, never from a schedule, a landing time or a codeshare.
(() => {
  const AUS = window.AUS;
  const clean = value => String(value ?? '').trim().toUpperCase();
  const byCode = new Map();
  for (const [id, a] of Object.entries(window.AUS_PASSENGER_AIRLINES)) {
    byCode.set(a.iata,id);
    byCode.set(a.icao,id);
  }
  const codes = { BCS3:'a223', E75L:'e175', E75S:'e175' };
  const maxAge = 90*60*1000;

  // Keep conflicting marketing and operating carriers in search only.
  function matchingAirline(f) {
    const ident=clean(f.ident).replace(/\s+/g,'');
    const prefix=ident.match(/^([A-Z]{3}|[A-Z][A-Z0-9])\d+[A-Z]?$/)?.[1];
    const carrier=byCode.get(prefix);
    return carrier && carrier===byCode.get(clean(f.operator)||prefix) ? carrier : null;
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
        const gate = clean(arrival ? f.gateIn : f.gateOut).replace(/^0+(?=\d)/,'');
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
      const livery = matchingAirline(f);
      const code = clean(f.type), type = codes[code] || code.toLowerCase();
      const spec = Object.hasOwn(window.FLEET,type) && window.FLEET[type];
      if (!livery || !spec?.liveries?.[livery]) continue;
      const stand = AUS.gateStands[gate];
      rows.push({gate, stand, type, livery, flight:{ident, registration:tail, from:clean(f.from), actualIn:f.actualIn, city:f.fromCity, status:f.status, scheduled:f.scheduledIn, estimated:f.estimatedIn}});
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
      const gate=clean(f.gateOut).replace(/^0+(?=\d)/,'');
      const out=f.estimatedOut || f.scheduledOut, at=Date.parse(out);
      if (!gate || !Number.isFinite(at) || at<now || at-now>6*3600000 || byGate.get(gate)?.at<=at) continue;
      const livery=matchingAirline(f), type=codes[clean(f.type)] || clean(f.type).toLowerCase();
      byGate.set(gate,{gate,at,livery,type,stand:AUS.gateStands[gate],flight:{
        ident:clean(f.ident), registration:clean(f.registration), to:clean(f.to), out, city:f.toCity, status:f.status, scheduled:f.scheduledOut, estimated:f.estimatedOut
      }});
    }
    return [...byGate.values()].filter(row=>row.livery && window.FLEET[row.type]?.liveries?.[row.livery]
      && AUS.field.gates.some(g=>g.ref===row.gate)).sort((a,b)=>a.at-b.at);
  }

  function localDeadline(seconds) {
    return new Date(Date.now()+seconds*1000).toLocaleString('en-US',{
      timeZone:'America/Chicago',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'
    });
  }

  async function read(replay=false) {
    try {
      const r = await fetch('/api/aus-flights', {cache:'no-store',signal:AbortSignal.timeout(12000)});
      if (!r.ok) {
        const delay=Number(r.headers.get('Retry-After'));
        const reason=r.status===403?'Private board · Owner access required'
          : r.status===429 && delay>0?'Daily limit · Try after '+localDeadline(delay)
          : r.status===429?'Daily limit reached':'FlightAware board unavailable';
        return {fetched:null,rows:[],replay,reason};
      }
      const board = await r.json();
      const rows = replay ? departures(board) : assignments(board);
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
      return {fetched:board.fetched, rows, replay, flights};
    } catch {
      return {fetched:null, rows:[], replay};
    }
  }
  AUS.flightBoard = { assignments, departures, read };
})();
