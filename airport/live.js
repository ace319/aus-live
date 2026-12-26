// Three independent visible-tab subscriptions. The server owns the refresh
// schedule so even a page opened halfway through a cache window stays in sync.
// Nothing here reloads the page. A change between live and simulated flights
// is offered to the visitor, because it rebuilds the scene and loses their place.
(() => {
  const AUS=window.AUS;
  const clock=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',hour:'numeric',minute:'2-digit',second:'2-digit'});
  const time=ms=>clock.format(ms)+' CT';
  const date=ms=>new Date(ms).toLocaleDateString('en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',year:'numeric'})+' · '+time(ms);
  // Only display links from the attribution markup shipped with this page.
  function credit(node,source){
    if(!node || node.dataset?.source===source) return;
    const snippet=document.getElementById(source==='AvioADSB'?'avio-credit':'lol-credit');
    if(!snippet) return;
    node.replaceChildren(...Array.from(snippet.childNodes,n=>n.cloneNode(true)));
    node.dataset.source=source;
  }
  function automatic(q){
    if(q.has('dev') || q.get('aircraft')==='0' || q.get('view')==='ortho') return false;
    if(q.has('flights')) return q.get('flights')==='live';
    return !['pick','scene','season','hover','only','traffic','introAt'].some(k=>q.has(k));
  }
  async function request(name,timeout=12000){
    const r=await fetch('/api/aus-'+name,{cache:'no-store',signal:AbortSignal.timeout(timeout)});
    if(!r.ok) throw Object.assign(Error('Unavailable'),{answered:true,retry:Number(r.headers.get('Retry-After'))||0,limited:r.status===429});
    const data=await r.json();
    const serverTime=Date.parse(r.headers.get('date')) || Date.now();
    if(name==='traffic' && (!Array.isArray(data.aircraft)||!Number.isFinite(data.asOf)||
        !Number.isFinite(data.nextRefresh)||data.nextRefresh<=serverTime)) throw Error('Missing or stale position report');
    return {data,received:Date.now(),serverTime};
  }
  async function firstReport(){
    if(document.hidden) return {due:Date.now()};
    try { return await request('traffic',5000); }
    catch(err){ return {due:Date.now()+(err.answered?Math.max(300,err.retry):30)*1000}; }
  }
  function poll(name,seconds,onData,onError,initial=null) {
    let timer, busy=false, due=initial?.due||0, failures=0, cut=false, stopped=false;
    async function check(){
      clearTimeout(timer);
      if(document.hidden || busy || stopped) return;
      if(Date.now()<due) {
        timer=setTimeout(check,due-Date.now()+100);
        return;
      }
      busy=true;
      let report, offset=0;
      try {
        let result=initial?.data?initial:null;
        initial=null;
        if(result && result.received+result.data.nextRefresh-result.serverTime<=Date.now()) result=null;
        const {data,received,serverTime}=result||await request(name);
        const wait=(data.nextRefresh-serverTime)/1000;
        due=received+1000*(Number.isFinite(wait)?Math.max(10,Math.min(name==='traffic' && data.source==='AvioADSB'?900:seconds,wait)):seconds);
        report=data;
        offset=serverTime-received;
        failures=0;
        cut=false;
      } catch(e) {
        const retry=e.retry||0,limited=!!e.limited;
        failures++;
        // No answer at all is usually the visitor's own connection. Look again soon.
        cut=!e.answered;
        due=Date.now()+1000*Math.max(retry,Math.min(cut?300:1800,(cut?30:300)*2**(failures-1)));
        onError(retry,limited,due);
      } finally {
        busy=false;
        if(!document.hidden) timer=setTimeout(check,Math.max(100,due-Date.now()+100));
      }
      // A rendering exception must never be mistaken for a provider outage.
      if(report) onData(report,offset);
    }
    document.addEventListener('visibilitychange',check);
    globalThis.addEventListener?.('online',()=>{ if(cut){ due=0; check(); } });
    check();
    return { stop(){ stopped=true; clearTimeout(timer); } };
  }
  const covers={FEW:'Few clouds',SCT:'Scattered clouds',BKN:'Broken clouds',OVC:'Overcast',VV:'Obscured sky'};
  function conditions(r){
    const wind=r.wspd===0?'Calm':r.wspd==null?'':(r.wdir==='VRB'?'Variable wind':r.wdir==null?'Wind':'Wind from '+r.wdir+'°')+
      ' at '+r.wspd+' kt'+(r.wgst?' gusting to '+r.wgst:'');
    return [r.temp!=null?Math.round(r.temp*9/5+32)+'°F / '+Math.round(r.temp)+'°C':'',r.fltCat,
      covers[r.clouds[0]?.cover]||'Sky clear',r.visib?'Visibility '+r.visib+' mi':'',wind,'Observed '+time(r.obsTime*1000)].filter(Boolean).join(' · ');
  }
  function advisory(e){
    return [e.kind,e.avg?'Average '+e.avg:[e.min,e.max].filter(Boolean).join(' to '),e.trend,e.reason,
      e.reopen?'Reopens '+e.reopen:e.end?'Until '+e.end:''].filter(Boolean).join(' · ');
  }
  const types={A20N:'a320',A21N:'a21n',BCS3:'a223',BCS1:'a223',E75L:'e175',E75S:'e175',E70:'e175',
    E90:'e175',E95:'e175',B77W:'b772',B788:'b789',B78X:'b789',A359:'a35k',B763:'b763f'};
  const operators={SKW:'SkyWest',EDV:'Endeavor Air',ENY:'Envoy Air',JIA:'PSA Airlines',RPA:'Republic Airways',
    ASH:'Mesa Airlines',QXE:'Horizon Air',PDT:'Piedmont Airlines'};
  const specs=new Map();
  function model(row) {
    const code=row.ident.slice(0,3);
    const carrier=Object.keys(window.AUS_PASSENGER_AIRLINES).find(k=>window.AUS_PASSENGER_AIRLINES[k].icao===code);
    const type=types[row.type] || row.type.toLowerCase();
    const spec=window.FLEET[type];
    if(!spec) return null;
    const brand=carrier || ({ENY:'american',JIA:'american',PDT:'american',EDV:'delta'})[code];
    const livery=spec.liveries[brand]?brand:'house';
    if(!spec.liveries[livery]) return null;
    if(!specs.has(type)) specs.set(type,{...spec,registration:' '});
    return {spec:specs.get(type),type,livery,carrier,operator:operators[code]};
  }
  function position(plane,row,kit,source='adsb.lol') {
    const [x,z]=kit.fromLatLon(row.lat,row.lon);
    const ground=row.alt==='ground',height=ground?0:Math.max(1,(row.alt-542)*0.3048);
    const yaw=(90-(row.heading??0))*Math.PI/180;
    const phase=ground?(row.knots<1?'Stopped on ground':row.knots>40?'Ground roll':'Taxiing'):'Airborne';
    plane.pose={x,z,height,yaw,t:row.at,speed:row.knots*0.514444,phase};
    plane.doing=phase;
    plane.group.position.set(x,height-plane.spec.ground,z);
    plane.group.rotation.y=yaw;
    plane.setGear(ground || height<300);
    plane.flight={uid:'adsb-'+row.ident,ident:row.ident,live:true,source,row};
  }
  // ADS-B does not identify the assigned gate. Keep every observed aircraft
  // independent of gate occupancy and leave the bridges at their home positions.
  function roster({kit,fleet,ui,build,release,draw,gliding}){
    const planes=new Map(), glide=AUS.glide?.(AUS.field);
    let offset=0, stepped=0;
    const age=plane=>(Date.now()+offset-plane.flight.row.at)/1000;
    // A new report: work out the way on from it, and the way over to it.
    function plot(plane,from){
      const row=plane.flight.row, p=plane.pose;
      plane.way=plane.over=null;
      if(!glide || !gliding || row.example) return;
      plane.way=glide.estimate(row,p.x,p.z,p.height,p.yaw);
      plane.over=from && gliding() ? glide.join(from,plane.way,Math.max(0,age(plane))) : null;
      plane.overAt=Date.now();
      plane.rests=false;
    }
    // Carry every aircraft on to this moment. Returns the ones that moved.
    function step(){
      const now=Date.now(), moved=[], paused=stepped && now-stepped>2000;
      stepped=now;
      for(const plane of planes.values()){
        if(!plane.way || plane.rests) continue;
        const t=Math.max(0,age(plane));
        // After a pause (a hidden tab, the film) ease back in rather than jump.
        if(paused){ plane.over=glide.join(plane.pose,plane.way,t); plane.overAt=now; }
        const s=(now-plane.overAt)/1000;
        if(plane.over && s>=plane.over.duration) plane.over=null;
        const q=plane.over?plane.over.at(s):plane.way.at(t);
        plane.rests=!plane.over && t>=plane.way.duration;
        const phase=!plane.rests || /^(Stopped|Landing)/.test(q.phase)?q.phase:
          q.phase==='Airborne'?'Last seen in the air':'Last seen '+q.phase.toLowerCase();
        Object.assign(plane.pose,{x:q.x,z:q.z,height:q.height,yaw:q.yaw,phase});
        plane.doing=phase;
        plane.group.position.set(q.x,q.height-plane.spec.ground,q.z);
        plane.group.rotation.y=q.yaw;
        const gear=q.height<300;
        if(gear!==plane.gearDown) plane.setGear(plane.gearDown=gear);
        moved.push(plane);
      }
      return moved;
    }
    function apply(data,ahead=0){
      offset=ahead;
      const rows=new Map(data.aircraft.map(r=>[r.ident,r]));
      for(const [id,plane] of planes){
        const row=rows.get(id);
        if(row && row.type===plane.flight.row.type) continue;
        ui.retire(plane);
        release(plane.group,true);
        planes.delete(id);
      }
      for(const [id,row] of rows){
        let plane=planes.get(id);
        if(plane) {
          const from=plane.way?{...plane.pose}:null;
          position(plane,row,kit,data.source);
          plot(plane,from);
          continue;
        }
        const choice=model(row);
        if(!choice) continue;
        plane={...build(choice),...choice,parked:null};
        position(plane,row,kit,data.source);
        plot(plane,null);
        fleet.add(plane.group);
        planes.set(id,plane);
        ui.arrive(plane);
      }
      if(gliding?.()) step();
      ui.updateReports();
      draw();
      return planes.size;
    }
    return {apply,step};
  }
  function start(ctx) {
    const $=selector=>document.querySelector('#ui '+selector);
    poll('weather',600,r=>{
      const source=$('[data-weather-source]');
      source.textContent=r.source;
      source.href=r.source==='National Weather Service'?'https://www.weather.gov/wrh/timeseries?site=KAUS':'https://aviationweather.gov/data/metar/?id=KAUS';
      $('[data-metar]').textContent=conditions(r);
      ctx.weather(r);
    },()=>{
      $('[data-metar]').textContent='Weather unavailable';
      ctx.weather(null);
    });
    const banner=$('.ui-advisory');
    poll('status',300,r=>{
      const text=r.austin.map(advisory).join(' • ');
      $('[data-faa]').textContent=(text||'No active AUS advisories')+' · '+time(r.asOf);
      banner.textContent=text?'FAA · '+text+' · '+time(r.asOf):'';
      banner.hidden=!text;
    },()=>{
      banner.hidden=true;
      $('[data-faa]').textContent='FAA status unavailable';
    });
    const notice=(...args)=>ctx.ui?.notice?.(...args);
    const simulation=['See simulated flights',()=>{ const u=new URL(location.href); u.searchParams.set('flights','explore'); location.assign(u); }];
    if(!ctx.live){
      if(ctx.initial){
        const showRetry=due=>{
          const label=$('[data-next-live]');
          if(label) label.textContent='Live positions unavailable · Retry '+time(due);
        };
        showRetry(ctx.initial.due);
        // Parked models and bridges belong to the simulation, and must never
        // overlap an observed aircraft, so going live takes a fresh page.
        const watch=poll('traffic',180,()=>{
          watch.stop();   // the offer stands, and asking again would spend the shared quota
          const label=$('[data-next-live]');
          if(label) label.textContent='Live positions are available';
          notice('Live flights are available again.','Show live flights',()=>location.reload());
        },(_,__,due)=>showRetry(due),ctx.initial);
      }
      return;
    }
    const {apply,step}=roster(ctx);
    const label=$('[data-reported]');
    const byline=$('[data-feed-credit]');
    function unavailable(on,source){
      byline.hidden=on;
      if(!on) credit(byline,source);
      $('[data-no-feed]').hidden=!on;
      $('[data-moving]').hidden=on;
      $('.ui-feed .now').hidden=on;
      $('.ui-hint').textContent=on?'Positions unavailable · Select Explore for simulation':ctx.gliding?.()?'Live positions · Movement between reports is estimated':
        'Live positions · Updates every '+(source==='AvioADSB'?'15 min':'few minutes');
    }
    let sample=false,online=false;
    const example=$('[data-sample]');
    if(example) example.onclick=async()=>{
      example.disabled=true;
      try{
        const r=await fetch('traffic-sample.json',{signal:AbortSignal.timeout(6000)});
        if(!r.ok) throw Error('Recorded sample unavailable');
        const data=await r.json();
        if(online) return;
        for(const row of data.aircraft) row.example=true;
        apply(data);
        sample=true;
        unavailable(false,data.source);
        label.textContent='Recorded · '+date(data.asOf);
        $('[data-moving]').textContent='Recorded sample · Live feed offline';
        $('.ui-hint').textContent='Recorded aircraft · '+date(data.asOf);
      }catch{example.textContent='Retry recorded sample';}
      finally{example.disabled=false;}
    };
    // An outage keeps the last positions, with their time, and lets go of them after half an hour.
    let last=null, warn, drop;
    function gone(){
      last=null;
      apply({aircraft:[]});
      unavailable(true);
      notice('Live positions are not available right now.',...simulation);
    }
    poll('traffic',180,(data,offset)=>{
      clearTimeout(warn);
      clearTimeout(drop);
      warn=drop=null;
      if(sample) apply({aircraft:[]});
      const count=apply(data,offset);
      online=true;
      sample=false;
      last={count,at:data.asOf};
      $('[data-moving]').textContent='Reported near AUS';
      unavailable(false,data.source);
      label.textContent=count+' aircraft · '+time(data.asOf);
      if(count) notice(null);
      else notice('No airline flights are being reported near Austin right now.',...simulation);
    },(retry,limited)=>{
      online=false;
      if(sample) return;
      if(last){
        const at=time(last.at);
        label.textContent=last.count+' aircraft · Last report '+at;
        $('[data-moving]').textContent='Last reported near AUS';
        $('.ui-hint').textContent='Live updates are paused · Last report '+at;
        warn??=setTimeout(()=>notice('Live updates have stopped. Planes are shown where they were last reported at '+at+'.',...simulation),180000);
        drop??=setTimeout(gone,1800000);
        return;
      }
      apply({aircraft:[]});
      unavailable(true);
      label.textContent=limited && retry>0?'Quota reached · Retry after '+time(Date.now()+retry*1000)
        :retry>1800?'Live positions unavailable':'Checking again automatically';
    },ctx.initial);
    return {step};
  }
  AUS.live={automatic,firstReport,start,model,position,conditions,advisory,time,date,credit};
})();
