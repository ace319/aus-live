import test from 'node:test';
import assert from 'node:assert/strict';
import {feeds,readFeed} from './feeds.mjs';
import {route} from './board.mjs';

const now=Date.parse('2026-12-24T18:15:11Z');
const xml=body=>'<AIRPORT_STATUS_INFORMATION><Update_Time>Thu Dec 24 18:15:02 2026 GMT</Update_Time>'+body+'</AIRPORT_STATUS_INFORMATION>';
const weather=r=>JSON.stringify([{icaoId:'KAUS',obsTime:now/1000,...r}]);
const fixtures={weather:weather({temp:7.8}),status:xml(''),traffic:JSON.stringify({now,ac:[]})};
function store(){
  const map=new Map();
  return {get:k=>map.get(k),put:(k,v)=>map.set(k,v)};
}
for(const [name,spec] of Object.entries(feeds)){
  const key=name.toUpperCase()+'_DAILY_LIMIT';
  const env={[key]:'1'};
  const req=method=>new Request('https://example.org/api/aus-'+name+'?refresh=1',{method});
  test(name+' routes default off and use a single isolated cache',()=>{
    assert.equal(route(req('HEAD'),{}).headers.get('X-AUS-'+name),'paused');
    assert.equal(route(req('HEAD'),env).headers.get('X-AUS-'+name),'enabled');
    assert.equal(route(req('POST'),env).status,405);
    assert.equal(route(req('GET'),{}).status,503);
    const BOARD={getByName(id){assert.equal(id,name); return {fetch:url=>url}}};
    assert.equal(route(req('GET'),{...env,BOARD}),'https://board.internal/'+name);
  });
  test(name+' shares results until expiry, then enforces its daily cap',async()=>{
    const kv=store();
    let calls=0;
    const load=async (url,init)=>{
      assert.equal(url,spec.url);
      assert.equal(init.redirect,'manual');
      assert.deepEqual(Object.keys(init.headers),['User-Agent']);
      calls++;
      return new Response(fixtures[name]);
    };
    const read=t=>readFeed(kv,env,name,now+t,load);
    assert.equal((await read(0)).status,200);
    assert.equal((await read(spec.ttl*1000-1)).status,200);
    assert.equal((await read(spec.ttl*1000)).status,429);
    assert.equal(calls,1);
    assert.equal((await readFeed(kv,{},name,now+10,load)).status,503);
  });
  test(name+' caches outages and respects Retry-After',async()=>{
    const kv=store();
    let calls=0;
    const read=t=>readFeed(kv,{[key]:'8'},name,now+t*1000,async()=>{
      calls++;
      return new Response('private error details',{status:calls===1?429:500,headers:{'Retry-After':calls===1?'900':'0'}});
    });
    const r=await read(0);
    assert.equal(r.status,429);
    assert.equal(r.headers.get('Retry-After'),'900');
    assert.doesNotMatch(await r.text(),/private/);
    assert.equal((await read(899)).status,429);
    assert.equal((await read(900)).status,502);
    assert.equal((await read(900+spec.failure-1)).status,502);
    assert.equal(calls,name==='weather'?3:2);
  });
}
test('only unambiguous airline positions are returned, with no stable aircraft identifiers',()=>{
  const base={flight:' SWA100 ',hex:'ab1234',r:'N12345',t:'B738',seen_pos:2,gs:1,track:181,alt_baro:'ground',lat:30.2,lon:-97.67};
  const ac=[{}, {flight:'N12345'}, {flight:'AAL202',r:'AAL-202'}, {flight:'DAL123',dbFlags:8},
    {flight:'UAL123',lat:30.27},{flight:'SWA101',t:'GLF5'}, {flight:'SWA102',seen_pos:31},
    {flight:''},{flight:'NOT123'}, {flight:'AAL12'}, {flight:'AAL12'}, {flight:'DAL42',gs:null}].map(row=>({...base,...row}));
  const data=feeds.traffic.parse(JSON.stringify({ac,now}),now);
  assert.deepEqual(data.aircraft,[{ident:'SWA100',type:'B738',lat:30.2,lon:-97.67,alt:'ground',at:now-2000,knots:1,heading:181}]);
  assert.doesNotMatch(JSON.stringify(data),/N12345|ab1234|hex|registration/);
  assert.throws(()=>feeds.traffic.parse(JSON.stringify({ac,now}),now+31000));
});
test('FAA distinguishes AUS arrival, departure, closure and ground restrictions from other airports',()=>{
  const jfk='<Ground_Delay><ARPT>JFK</ARPT><Avg>1 hour</Avg></Ground_Delay>';
  assert.deepEqual(feeds.status.parse(xml(jfk),now).austin,[]);
  const both='<Delay><ARPT>AUS</ARPT><Reason>Wind &amp; rain</Reason><Arrival_Departure Type="Departure"><Min>16 minutes</Min><Max>30 minutes</Max></Arrival_Departure><Arrival_Departure Type="Arrival"><Trend>Increasing</Trend></Arrival_Departure></Delay>';
  const d=feeds.status.parse(xml(jfk+both+'<Airport><ARPT>KAUS</ARPT><Reopen>16:00</Reopen></Airport><Ground_Stop><ARPT>AUS</ARPT></Ground_Stop>'),now);
  assert.equal(d.entries.length,5);
  assert.deepEqual(d.austin.map(e=>e.kind),['Departure delays','Arrival delays','Closure advisory','Ground stop']);
  assert.equal(d.austin[0].reason,'Wind & rain');
  assert.equal(d.austin[0].max,'30 minutes');
  assert.equal(d.austin[2].reopen,'16:00');
  assert.throws(()=>feeds.status.parse('<html>error</html>',now));
  assert.throws(()=>feeds.status.parse(xml(''),now+1800000));
});
test('KAUS extracts clear sky, variable wind, overcast and fog without forwarding station metadata',()=>{
  const parse=r=>feeds.weather.parse(weather(r),now);
  const clear=parse({visib:'10+',wdir:'VRB',wspd:3,lat:30.183});
  assert.equal(clear.wdir,'VRB');
  assert.equal(clear.lat,undefined);
  assert.deepEqual(clear.clouds,[]);
  const fog=parse({visib:'0.25',clouds:[{cover:'OVC',base:300,other:'ignore'}],wxString:'FG'});
  assert.deepEqual(fog.clouds,[{cover:'OVC',base:300}]);
  assert.equal(fog.visib,'0.25');
  assert.throws(()=>parse({icaoId:'KJFK'}));
  assert.throws(()=>parse({obsTime:now/1000-7300}));
});
globalThis.window={AUS:{}};
await import('../plane/aircraft.js');
for(const type of ['b737','a320','a220','e175','crj','b767','widebody','bizjet','c208','aus-airlines']) await import('../plane/types/'+type+'.js');
await import('../airport/glide.js');
await import('../airport/live.js');
test('airline, projection and altitude match the given report with no assumed gate',()=>{
  const live=window.AUS.live;
  const row={ident:'SWA100',type:'B738',alt:1542,heading:90,knots:180,at:now,lat:30.2,lon:-97.66};
  const model=live.model(row);
  assert.equal(model.livery,'southwest');
  assert.equal(live.model({...row,ident:'AAL100'}).livery,'american');
  assert.equal(live.model({...row,ident:'UAL100'}).livery,'united');
  assert.equal(live.model({...row,ident:'SKW100',type:'E75L'}).livery,'house');
  const plane={...model,group:{position:{set(){}},rotation:{}},setGear(down){this.gear=down}};
  const kit={fromLatLon:()=>[42,55]};
  live.position(plane,row,kit);
  assert.equal(plane.pose.height,304.8);
  assert.equal(plane.pose.yaw,0);
  assert.equal(plane.gear,false);
  live.position(plane,{...row,alt:'ground',knots:0},kit);
  assert.equal(plane.pose.x,42);
  assert.equal(plane.pose.z,55);
  assert.equal(plane.flight.gate,undefined);
  assert.equal(plane.gear,true);
});
test('weather falls back to NWS, converts units and counts both attempts',async()=>{
  const kv=store();
  const report={station:'https://api.weather.gov/stations/KAUS',timestamp:new Date(now).toISOString(),
    temperature:{value:12},windSpeed:{unitCode:'wmoUnit:km_h-1',value:18.52},visibility:{unitCode:'wmoUnit:m',value:1609.344},
    cloudLayers:[{amount:'BKN',base:{unitCode:'wmoUnit:m',value:304.8}}]};
  const result=await readFeed(kv,{WEATHER_DAILY_LIMIT:4,ADSB_LOL_API_KEY:'mock'},'weather',now,async(url,opts)=>{
    assert.equal(opts.headers['x-api-key'],undefined);
    return url===feeds.weather.url?new Response(null,{status:503}):Response.json({properties:report});
  });
  const data=await result.json();
  assert.equal(data.source,'National Weather Service');
  assert.equal(data.wspd,10);
  assert.equal(data.visib,'1');
  assert.equal(data.clouds[0].base,1000);
  assert.equal(kv.get('budget').used,2);
});
test('optional aircraft key goes only to adsb.lol and never enters the response',async()=>{
  const r=await readFeed(store(),{TRAFFIC_DAILY_LIMIT:'1',ADSB_LOL_API_KEY:'test-only'},'traffic',now,async(url,opts)=>{
    assert.equal(new URL(url).host,'api.adsb.lol');
    assert.equal(opts.headers['x-api-key'],'test-only');
    return new Response(fixtures.traffic);
  });
  assert.equal(r.status,200);
  assert.doesNotMatch(await r.text(),/test-only/);
});
test('hidden tabs stop polling, live reports update the selected flight and an outage keeps the last ones for half an hour',async t=>{
  const {AUS}=window;
  const view=Object.create(null);
  let visibility;
  const calls=[],positions=new Map(),removed=[],notices=[];
  let broken=false,row={ident:'SWA108',type:'B738',alt:'ground',heading:90,knots:0,at:now,lat:30.2,lon:-97.66};
  t.mock.timers.enable({apis:['Date','setTimeout'],now});
  const oldFetch=globalThis.fetch;
  globalThis.document={
    hidden:true,
    querySelector(s){return view[s]??={};},
    addEventListener(name,fn){
      assert.equal(name,'visibilitychange');
      const prev=visibility;
      visibility=()=>{prev?.();fn()};
    }
  };
  t.after(()=>{globalThis.fetch=oldFetch;delete globalThis.document});
  globalThis.fetch=async url=>{
    const name=url.split('aus-').at(-1);
    calls.push(name);
    if (name==='traffic' && broken) return new Response(null,{status:429,headers:{'Retry-After':'700'}});
    const data={
      traffic:{asOf:Date.now(),aircraft:[row]},
      weather:{obsTime:Date.now()/1000,clouds:[],source:'Aviation Weather Center'},
      status:{asOf:Date.now(),austin:[]}
    }[name];
    return Response.json({...data,nextRefresh:Date.now()+feeds[name].ttl*1000});
  };
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  AUS.live.start({
    live:true,weather(){},draw(){},release(){},
    kit:{fromLatLon:(lat,lon)=>[lat,lon]},fleet:{add(){}},
    build:()=>({group:{position:{set(){}},rotation:{}},setGear(){}}),
    ui:{arrive(p){positions.set(p.flight.ident,p)},retire(p){removed.push(p);positions.delete(p.flight.ident)},updateReports(){},notice(text){if(text||notices.length)notices.push(text)}}
  });
  assert.deepEqual(calls,[]);
  document.hidden=false;
  visibility();
  await flush();
  assert.deepEqual(calls,['weather','status','traffic']);
  const original=positions.get(row.ident);
  assert.ok(original);
  row={...row,lat:30.204,knots:10};
  t.mock.timers.tick(180200);
  await flush();
  assert.equal(positions.get(row.ident),original);
  assert.equal(original.pose.x,30.204);
  assert.equal(original.pose.phase,'Taxiing');
  document.hidden=true;
  visibility();
  t.mock.timers.tick(610000);
  await flush();
  assert.equal(calls.length,4);
  broken=true;
  document.hidden=false;
  visibility();
  await flush();
  assert.equal(positions.get(row.ident),original,'one failed check keeps the aircraft');
  assert.match(view['#ui [data-reported]'].textContent,/^1 aircraft · Last report /);
  assert.deepEqual(notices,[]);
  t.mock.timers.tick(181000);
  await flush();
  assert.match(notices.at(-1),/^Live updates have stopped\. .* last reported at /);
  t.mock.timers.tick(1620000);
  await flush();
  assert.equal(positions.size,0);
  assert.equal(removed[0],original);
  broken=false;
  t.mock.timers.tick(700200);
  await flush();
  assert.equal(positions.size,1);
  assert.equal(notices.at(-1),null,'a new report takes the notice away');
});
test('credential errors are reduced to a fixed category without passing through details',async()=>{
  const r=await readFeed(store(),{TRAFFIC_DAILY_LIMIT:1},'traffic',now,async()=>new Response('invalid api key private-value',{status:403}));
  const data=await r.json();
  assert.equal(data.reason,'credential-rejected');
  assert.doesNotMatch(JSON.stringify(data),/private-value/);
});
test('a traffic access refusal suspends requests across tabs for a full day',async()=>{
  let calls=0;
  const kv=store();
  const read=ms=>readFeed(kv,{TRAFFIC_DAILY_LIMIT:480},'traffic',now+ms,async()=>{calls++;return new Response('Access Denied',{status:403})});
  assert.equal((await read(0)).headers.get('Retry-After'),'86400');
  assert.equal((await read(86399000)).headers.get('Retry-After'),'1');
  assert.equal(calls,1);
});

const withAvio={TRAFFIC_DAILY_LIMIT:480,AVIOADSB_DAILY_LIMIT:96,ADSB_LOL_API_KEY:'test-key'};
const avioURL='https://avioadsb.org/v1/point/30.1945/-97.6699/15';
test('AvioADSB uses its own cache without sharing the primary credential or private data',async()=>{
  const kv=store(),calls=[];
  kv.put('lastReport',{status:502,data:{reason:'access-denied'},until:now+86400000,denied:true});
  const read=t=>readFeed(kv,withAvio,'traffic',now+t,async(url,{headers})=>{
    assert.equal(headers['x-api-key'],undefined);
    if(url.endsWith('/v1/me')) return Response.json({limits:{remaining:90}});
    calls.push(url);
    const base={hex:'abc123',r:'N1555',lat:30.2,lon:-97.67,gs:15,t:'B738',alt_baro:'ground',seen_pos:1};
    return Response.json({now:now+t,ac:[{...base,flight:'AAL195'},{...base,flight:'N1555'}]});
  });
  const d=await (await read(0)).json();
  assert.equal(d.source,'AvioADSB');
  assert.equal(d.license,'CC-BY-NC-4.0');
  assert.equal(d.nextRefresh,now+900000);
  assert.deepEqual(d.aircraft.map(a=>a.ident),['AAL195']);
  assert.doesNotMatch(JSON.stringify(d),/abc123|N1555|test-key/);
  assert.equal((await read(899999)).status,200);
  assert.deepEqual(calls,[avioURL]);
  assert.equal((await read(900000)).status,200);
  assert.deepEqual(calls,[avioURL,avioURL]);
  assert.equal(kv.get('avioBudget').used,2);
  assert.equal(kv.get('lastReport').until,now+86400000);
});
test('a valid empty primary report needs no fallback',async()=>{
  let calls=0;
  const r=await readFeed(store(),withAvio,'traffic',now,async(url,{headers})=>{
    calls++;
    assert.equal(headers['x-api-key'],'test-key');
    return new Response(fixtures.traffic);
  });
  assert.equal((await r.json()).source,'adsb.lol');
  assert.equal(calls,1);
});
test('AvioADSB respects its daily budget and the traffic switch',async()=>{
  const kv=store(),env={...withAvio,AVIOADSB_DAILY_LIMIT:1};
  const load=async url=>url.endsWith('/v1/me')?Response.json({limits:{remaining:80}}):url===avioURL?new Response(fixtures.traffic):new Response(null,{status:403});
  assert.equal((await readFeed(kv,env,'traffic',now,load)).status,200);
  assert.equal((await readFeed(kv,{...env,TRAFFIC_DAILY_LIMIT:0},'traffic',now+1,load)).status,503);
  assert.equal((await readFeed(kv,{...env,AVIOADSB_DAILY_LIMIT:0},'traffic',now+1,load)).status,502);
  assert.equal((await readFeed(kv,env,'traffic',now+900000,load)).status,429);
  assert.equal(kv.get('avioBudget').used,1);
});
test('fallback rate limits preserve both providers’ retry times',async()=>{
  const kv=store();
  const load=async url=>url.endsWith('/v1/me')?Response.json({limits:{remaining:80}}):url===avioURL?new Response(null,{status:429,headers:{'Retry-After':'1800'}}):new Response(null,{status:403});
  const r=await readFeed(kv,withAvio,'traffic',now,load);
  assert.equal(r.status,429);
  assert.equal(r.headers.get('Retry-After'),'1800');
  assert.equal((await r.json()).fallbackReason,'rate-limited');
  assert.equal(kv.get('lastReport').until,now+86400000);
});

test('when the network quota is empty no aircraft query is sent before reset',async()=>{
  const kv=store(),calls=[];
  kv.put('lastReport',{denied:true,status:502,until:now+86400000,data:{reason:'access-denied'}});
  const load=async (url,init)=>{
    calls.push(url);
    assert.equal(init.headers['x-api-key'],undefined);
    return Response.json({limits:{remaining:0,resets_in_s:20400}});
  };
  const response=await readFeed(kv,withAvio,'traffic',now,load);
  assert.equal(response.status,429);
  assert.equal(response.headers.get('Retry-After'),'20401');
  assert.equal((await response.json()).fallbackReason,'rate-limited');
  await readFeed(kv,withAvio,'traffic',now+900000,load);
  assert.deepEqual(calls,['https://avioadsb.org/v1/me']);
  assert.equal(kv.get('avioBudget'),undefined);
});

test('the page never reloads by itself, and a change of source is offered instead',async t=>{
  t.mock.timers.enable({apis:['Date','setTimeout'],now});
  const originalFetch=globalThis.fetch;
  let reloads=0, online=true, offer=null, calls=0;
  globalThis.document={hidden:false,querySelector:()=>({}),addEventListener(){}};
  globalThis.location={reload(){reloads++;}};
  globalThis.fetch=async url=>{
    if(!url.endsWith('aus-traffic')) return new Response(null,{status:503});
    calls++;
    if(!online) throw new TypeError('Failed to fetch');
    return Response.json({aircraft:[],asOf:Date.now(),nextRefresh:Date.now()+180000});
  };
  t.after(()=>{globalThis.fetch=originalFetch;delete globalThis.location;delete globalThis.document;});
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  const ui={arrive(){},retire(){},updateReports(){},notice(...args){offer=args;}};
  // Simulated, and the feed comes back: one offer, and no more requests.
  window.AUS.live.start({live:false,initial:{due:0},weather(){},ui});
  await flush();
  assert.equal(offer[0],'Live flights are available again.');
  t.mock.timers.tick(3600000);
  await flush();
  assert.equal(calls,1);
  assert.equal(reloads,0);
  offer[2]();
  assert.equal(reloads,1,'only the visitor starts the change');
  // Live, and the connection drops: it looks again in seconds, and stays put.
  window.AUS.live.start({live:true,initial:{due:0},weather(){},draw(){},release(){},kit:{},fleet:{add(){}},ui});
  await flush();
  assert.match(offer[0],/^No airline flights are being reported/);
  online=false; calls=0;
  t.mock.timers.tick(180200);
  await flush();
  assert.equal(calls,1);
  t.mock.timers.tick(30200);
  await flush();
  assert.equal(calls,2);
  assert.equal(reloads,1);
});

test('FAA ground stops are read from a real report, with their end time',()=>{
  // The lists as the FAA published them on August 1st, 2024, with one stop moved to Austin.
  const list='<Delay_type><Name>Ground Stop Programs</Name><Ground_Stop_List><Program><ARPT>MCO</ARPT><Reason>thunderstorms</Reason><End_Time>6:00 pm EDT</End_Time></Program><Program><ARPT>AUS</ARPT><Reason>thunderstorms</Reason><End_Time>5:45 pm EDT</End_Time></Program></Ground_Stop_List></Delay_type>';
  const d=feeds.status.parse(xml(list),now);
  assert.equal(d.entries.length,2);
  assert.deepEqual(d.austin,[{airport:'AUS',reason:'thunderstorms',kind:'Ground stop',avg:'',reopen:'',end:'5:45 pm EDT'}]);
  assert.equal(window.AUS.live.advisory(d.austin[0]),'Ground stop · thunderstorms · Until 5:45 pm EDT');
});

test('positions refresh each minute only while the day has requests to spare',async()=>{
  const at=async(hour,used)=>{
    const kv=store(), t=Math.floor(now/86400000)*86400000+hour*3600000;
    kv.put('budget',{day:Math.floor(t/86400000),used});
    const r=await readFeed(kv,{TRAFFIC_DAILY_LIMIT:480},'traffic',t,async()=>new Response(JSON.stringify({now:t,ac:[]})));
    return ((await r.json()).nextRefresh-t)/1000;
  };
  assert.equal(await at(0,0),180);
  assert.equal(await at(12,100),60);
  assert.equal(await at(12,240),180);
  // Watched without a break all day, it still never runs out.
  const kv=store(), start=(Math.floor(now/86400000)+1)*86400000;
  for(let t=start;t<start+86400000;){
    const r=await readFeed(kv,{TRAFFIC_DAILY_LIMIT:480},'traffic',t,async()=>new Response(JSON.stringify({now:t,ac:[]})));
    assert.equal(r.status,200);
    t=(await r.json()).nextRefresh;
  }
});
