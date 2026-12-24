// Shared by the server, viewer and saved-board launcher. Older captures lack
// FlightAware's operation type, so also require a passenger airline identifier.
(() => {
  const allowed=new Set(('WN SWA DL DAL AA AAL UA UAL AS ASA F9 FFT BA BAW B6 JBU G4 AAY AC ACA AM AMX LH DLH KL KLM CM CMP VB VIV PD POE SY SCX WS WJA KX CAY '+
    'OO SKW OH JIA MQ ENY YX RPA 9E EDV YV ASH QX QXE PT PDT').split(' '));
  function passenger(f) {
    if(f.operation && f.operation!=='Airline') return false;
    const id=String(f.ident||'').replace(/\s/g,'').toUpperCase();
    const code=id.match(/^([A-Z]{3}|[A-Z0-9]{2})\d+[A-Z]?$/)?.[1];
    const op=String(f.operator||code||'').trim().toUpperCase();
    return allowed.has(code) && allowed.has(op) && !/^(?:C208|B76[37]F|B77F|C172|GLF\d|CL3\d|C25.|E55P|C750|FA50|GLEX|BE40)$/i.test(f.type);
  }
  function filterBoard(board){
    const result={...board};
    for(const k of ['arrivals','departures','scheduledArrivals','scheduledDepartures']){
      result[k]=(board[k]||[]).filter(passenger);
    }
    return result;
  }
  // Keep real gate events across overlapping board pages. Never project
  // yesterday's aircraft onto today's ramp, or carry predicted positions.
  function reconcile(board,prior) {
    const next=filterBoard(board),now=Date.parse(board.fetched);
    const previous=Date.parse(prior?.fetched);
    const windowMs=90*60000;
    if(!Number.isFinite(now)||!Number.isFinite(previous)||previous>=now ||
        now-previous>windowMs || prior.airport!==board.airport) return next;
    for(const [list,scheduled,event] of [['arrivals','scheduledArrivals','actualIn'],['departures','scheduledDepartures','actualOut']]){
      const identity=f=>[f.ident,f.registration,f[event]].join('/');
      const seen=new Set([...next[list],...next[scheduled]].map(identity));
      for(const f of [...(prior[list]||[]),...(prior[scheduled]||[])]){
        const at=Date.parse(f[event]);
        if(!passenger(f)||!Number.isFinite(at)||at>previous||now-at>windowMs||seen.has(identity(f))) continue;
        if(next[list].some(n=>n.ident===f.ident && (n.cancelled||n.diverted))) continue;
        next[list].push(f);
        seen.add(identity(f));
      }
    }
    return next;
  }
  if(typeof module!=='undefined') module.exports={passenger,filterBoard,reconcile};
  if(typeof window!=='undefined') window.AUS.commercial={passenger,filterBoard};
})();
