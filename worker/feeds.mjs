// All time windows below are in seconds. Each feed has its own singleton
// Durable Object so visitors share a budget and independent refresh locks.
export const feeds = {
  traffic: {url:'https://api.adsb.lol/v2/point/30.1945/-97.6699/15', ttl:180, brisk:60, failure:300, cap:480, parse:traffic},
  weather: {url:'https://aviationweather.gov/api/data/metar?ids=KAUS&format=json', ttl:600, failure:300, cap:144, parse:weather},
  status: {url:'https://nasstatus.faa.gov/api/airport-status-information', ttl:300, failure:300, cap:288, parse:status}
};
const avio = {
  url:'https://avioadsb.org/v1/point/30.1945/-97.6699/15',
  ttl:900, failure:900, cap:96,
  parse:(body,now)=>({...traffic(body,now),source:'AvioADSB',license:'CC-BY-NC-4.0',
    attribution:'https://avioadsb.org',licenseUrl:'https://creativecommons.org/licenses/by-nc/4.0/',
    changes:'Filtered to recent airline positions near Austin. Registrations and hex addresses removed.'})
};
const finite = Number.isFinite;
const between = (n,min,max) => finite(n) && n>=min && n<=max;
const text = (s,n=80) => typeof s==='string' ? s.trim().slice(0,n) : '';
const known = new Set('SWA DAL AAL UAL ASA FFT BAW JBU AAY ACA AMX DLH KLM CMP VIV POE SCX WJA CAY SKW ENY EDV JIA RPA ASH QXE PDT'.split(' '));
const airliner = /^(?:B73[789]|B3[89]M|B7[5678]\d|B77W|A3(?:19|20|21|3[023]|5[9K])|A2[01]N|BCS[13]|E(?:70|75[LS]|90|95|295)|CRJ[79])$/;
function traffic(body,now) {
  const {ac,now:asOf}=JSON.parse(body);
  if (!Array.isArray(ac) || !between(asOf,now-30000,now+10000)) throw Error('Invalid observation');
  const tracks=new Map();
  for (const a of ac) {
    const ident=text(a?.flight).toUpperCase();
    if (typeof a?.t!=='string' || !/^[A-Z]{3}\d{1,4}[A-Z]?$/.test(ident) || !known.has(ident.slice(0,3)) ||
        ident===text(a.r).toUpperCase().replace(/[^A-Z0-9]/g,'') || !airliner.test(a.t) ||
        (a.dbFlags & 15) || !between(a.seen_pos,0,30) || !between(a.gs,0,750) ||
        !between(a.lat,29,31) || !between(a.lon,-99,-96)) continue;
    const ground=a.alt_baro==='ground', at=asOf-Math.round(a.seen_pos*1000);
    if (now-at>30000 || (!ground && !between(a.alt_baro,-100,52000))) continue;
    const nm=Math.hypot((a.lat-30.1945)*60,(a.lon+97.6699)*51.86);
    if (nm>(ground?2:15)) continue;
    const heading=[a.true_heading,a.track,a.mag_heading].find(x=>between(x,0,360));
    // Conflicting callsigns cannot be resolved without an identifier.
    const climb=[a.baro_rate,a.geom_rate].find(x=>between(x,-8000,8000));   // feet a minute
    tracks.set(ident,tracks.has(ident)?null:{
      ident,type:a.t,lat:a.lat,lon:a.lon,alt:a.alt_baro,knots:a.gs,heading:heading??null,...(climb==null||ground?{}:{climb}),at
    });
  }
  return {source:'adsb.lol',license:'ODbL-1.0',asOf,aircraft:[...tracks.values()].filter(Boolean)};
}
function weather(body,now) {
  const r=JSON.parse(body).find(x=>x.icaoId==='KAUS');
  if (!r || !between(r.obsTime*1000,now-7200000,now+300000)) throw Error('Old METAR');
  const fields={};
  for (const k of ['wspd','wgst','temp']) if(finite(r[k])) fields[k]=r[k];
  if (r.wdir==='VRB' || between(r.wdir,0,360)) fields.wdir=r.wdir;
  if (finite(r.visib) || typeof r.visib==='string') fields.visib=String(r.visib).slice(0,10);
  const clouds=(r.clouds||[]).filter(c=>/^(FEW|SCT|BKN|OVC|VV)$/.test(c.cover))
    .map(c=>({cover:c.cover,base:between(c.base,0,65000)?c.base:null})).slice(0,6);
  return {source:'Aviation Weather Center',...fields,obsTime:r.obsTime,rawOb:text(r.rawOb,400),wxString:text(r.wxString),fltCat:text(r.fltCat,8),clouds};
}
// NWS also distributes observations independently of the aviation API.
// Convert metric values to the METAR units used by the scene.
export function nws(body,now) {
  const p=JSON.parse(body).properties;
  if (!p?.station?.endsWith('/KAUS')) throw Error('Invalid station');
  const convert=(v,unit,factor)=>v?.unitCode==='wmoUnit:'+unit && finite(v.value)?Math.round(v.value*factor):undefined;
  const clouds=(p.cloudLayers||[]).map(c=>({cover:c.amount,base:convert(c.base,'m',1/0.3048)}));
  const visibility=convert(p.visibility,'m',100/1609.344);
  const data=weather(JSON.stringify([{icaoId:'KAUS',obsTime:Date.parse(p.timestamp)/1000,
    rawOb:p.rawMessage,temp:p.temperature?.value,clouds,wdir:p.windDirection?.value,
    wspd:convert(p.windSpeed,'km_h-1',1/1.852),wgst:convert(p.windGust,'km_h-1',1/1.852),
    visib:visibility==null?undefined:visibility/100}]),now);
  return {...data,source:'National Weather Service'};
}
const backup={url:'https://api.weather.gov/stations/KAUS/observations/latest',parse:nws};
// Read only known FAA list elements. Never return markup or render it as HTML.
function status(xml,now) {
  const tag=(s,name)=>text(new RegExp('<'+name+'>([^<]*)</'+name+'>','i').exec(s)?.[1],220).replaceAll('&amp;','&');
  const asOf=Date.parse(tag(xml,'Update_Time'));
  if (!/<AIRPORT_STATUS_INFORMATION>[\s\S]*<\/AIRPORT_STATUS_INFORMATION>/i.test(xml) ||
      !between(asOf,now-1800000,now+300000)) throw Error('Invalid FAA report');
  const entries=[];
  // The FAA lists each ground stop as a Program inside Ground_Stop_List.
  const stops=xml.replace(/<Ground_Stop_List>([\s\S]*?)<\/Ground_Stop_List>/gi,(_,list)=>list.replace(/<(\/?)Program>/gi,'<$1Ground_Stop>'));
  for(const [,kind,s] of stops.matchAll(/<(Airport|Ground_Delay|Ground_Stop|Delay)>([\s\S]*?)<\/\1>/gi)) {
    const airport=tag(s,'ARPT');
    if (!/^[A-Z0-9]{3,4}$/.test(airport)) continue;
    const common={airport,reason:tag(s,'Reason')};
    if (kind==='Delay') {
      for (const [,direction,delay] of s.matchAll(/<Arrival_Departure\s+Type=["'](Arrival|Departure)["']>([\s\S]*?)<\/Arrival_Departure>/gi)) {
        entries.push({...common,kind:direction+' delays',min:tag(delay,'Min'),max:tag(delay,'Max'),trend:tag(delay,'Trend')});
      }
    } else {
      const name={Airport:'Closure advisory',Ground_Delay:'Ground delay',Ground_Stop:'Ground stop'}[kind];
      entries.push({...common,kind:name,avg:tag(s,'Avg'),reopen:tag(s,'Reopen'),end:tag(s,'End_Time')});
    }
  }
  return {asOf,austin:entries.filter(e=>['AUS','KAUS'].includes(e.airport)),entries};
}
// Report a short, fixed category only. Upstream error pages can echo keys
// or addresses, so never store their content, log it or forward it to a client.
function rejection(code,body){
  if(code===429) return 'rate-limited';
  if(code===401 || code===403) {
    if(/datacent(er|re)|hosting|vpn|proxy|cloud provider/i.test(body)) return 'hosting-restricted';
    if(/invalid|unknown key|not found|malformed|not valid/i.test(body)) return 'credential-rejected';
    if(/expired|revoked|disabled/i.test(body)) return 'credential-inactive';
    if(/ip address|subnet|network|source ip|different ip/i.test(body)) return 'network-restricted';
    if(/cloudflare|access denied|forbidden/i.test(body)) return 'access-denied';
    return 'provider-denied';
  }
  return 'upstream-error';
}
function budget(name,env,policy=feeds[name]) {
  const n=Number(env[name.toUpperCase()+'_DAILY_LIMIT']);
  return Number.isSafeInteger(n) && n>0 ? Math.min(n,policy.cap) : 0;
}
function answer(data,status,until,now) {
  const headers={'Cache-Control':'no-store'};
  if(status!==200) headers['Retry-After']=String(Math.max(1,Math.ceil((until-now)/1000)));
  return Response.json({...data,nextRefresh:until},{status,headers});
}
export function feedRoute(request,env,name) {
  const enabled=budget(name,env)>0;
  if(request.method==='HEAD') return new Response(null,{status:204,headers:{
    'Cache-Control':'no-store',['X-AUS-'+name]:enabled?'enabled':'paused'
  }});
  if(request.method!=='GET') return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
  if(!enabled) { const now=Date.now(); return answer({error:'Feed paused'},503,now+300000,now); }
  return env.BOARD.getByName(name).fetch('https://board.internal/'+name);
}
export async function readFeed(kv,env,name,now=Date.now(),load=(url,init)=>fetch(url,init)) {
  const limit=budget(name,env);
  if(!limit) return answer({error:'Feed paused'},503,now+300000,now);
  const fallbackLimit=name==='traffic'?budget('avioadsb',env,avio):0;
  const primary=await readSource(kv,env,name,feeds[name],limit,now,load);
  if(primary.ok || !fallbackLimit) return primary;
  // Independent provider caches keep the primary's backoff intact during
  // failover. Never send adsb.lol's credential to another host.
  const alternate=await readSource(kv,env,'avioadsb',avio,fallbackLimit,now,load);
  if(alternate.ok) return alternate;
  const first=await primary.json(),second=await alternate.json();
  return answer({error:'Feed unavailable',reason:first.reason||first.error,
    fallbackReason:second.reason||second.error},alternate.status,Math.min(first.nextRefresh,second.nextRefresh),now);
}

// Ask more often while the day's requests are running behind an even pace.
// At the even pace itself this is spec.ttl, so the daily limit still lasts all day.
function refresh(spec,used,limit,now) {
  return spec.brisk && limit*(now%86400000)/86400000-used>=20 ? spec.brisk : spec.ttl;
}
async function readSource(kv,env,name,spec,limit,now,load) {
  const isAvio=spec===avio, aircraft=name==='traffic'||isAvio;
  const reportKey=isAvio?'avioReport':'lastReport', budgetKey=isAvio?'avioBudget':'budget';
  const cached=kv.get(reportKey);
  // A provider denial is not a transient outage. Keep it quiet for a day,
  // including when a previously cached denial predates this release.
  if(name==='traffic' && cached?.data?.reason==='access-denied' && cached.status===502 && !cached.denied){
    cached.until=Math.max(cached.until,now+86400000);
    cached.denied=true;
    kv.put(reportKey,cached);
  }
  if(cached && now<cached.until) return answer(cached.data,cached.status,cached.until,now);
  const day=Math.floor(now/86400000), prior=kv.get(budgetKey);
  const used=prior?.day===day?prior.used:0;
  if (used>=limit) return answer({error:'Daily limit reached'},429,(day+1)*86400000,now);
  let status=502, data={error:'Feed unavailable'},until=now+spec.failure*1000;
  const sources=name==='weather'?[spec,backup]:[spec];
  const headers={'User-Agent':'AUS-Live/1.0 (+https://aus-live.aus-live.workers.dev/)'};
  if(name==='traffic' && env.ADSB_LOL_API_KEY) headers['x-api-key']=env.ADSB_LOL_API_KEY;
  // The anonymous quota belongs to the entire hosting network. Check the
  // unmetered metadata once a day before requesting positions on this network.
  if(isAvio && kv.get('avioQuotaDay')!==day){
    try {
      const check=await load('https://avioadsb.org/v1/me',{headers,signal:AbortSignal.timeout(1800),redirect:'manual'});
      if([401,403,429].includes(check.status)){
        const delay=check.headers.get('Retry-After');
        const retry=/^\d+$/.test(delay)?now+Number(delay)*1000:Date.parse(delay);
        const denied=check.status!==429;
        const until=Math.max(denied?now+86400000:now+900000,finite(retry)?retry:0);
        const data={error:'Feed unavailable',reason:denied?'access-denied':'rate-limited'};
        const status=denied?502:429;
        kv.put(reportKey,{data,status,until,denied});
        return answer(data,status,until,now);
      }
      if(check.ok){
        const {limits}=await check.json();
        if(limits?.remaining===0){
          const reset=finite(limits.resets_in_s)?now+(limits.resets_in_s+1)*1000:(day+1)*86400000;
          const until=Math.max(now+10000,reset);
          const data={error:'Daily limit reached',reason:'rate-limited'};
          kv.put(reportKey,{data,status:429,until});
          return answer(data,429,until,now);
        }
      }
    } catch { /* The position endpoint enforces its own quota as well. */ }
    kv.put('avioQuotaDay',day);
  }
  let attempts=used,denied=false;
  for(const source of sources){
    if(attempts>=limit) break;
    const cooldown='cooldown:'+source.url;
    const after=kv.get(cooldown)||0;
    if(after>now) continue;
    kv.put(budgetKey,{day,used:++attempts});
    try {
      const r=await load(source.url,{headers,signal:AbortSignal.timeout(name==='weather'?4200:aircraft?4300:9000),redirect:'manual'});
      if(r.ok){
        const parsed=source.parse(await r.text(),now);
        data={...parsed,fetched:now};
        status=200;
        until=now+refresh(spec,attempts,limit,now)*1000;
        break;
      }
      const delay=r.headers.get('Retry-After');
      const retry=/^\d+$/.test(delay)?now+Number(delay)*1000:Date.parse(delay);
      if(finite(retry)) until=Math.max(until,retry);
      if(r.status===429) status=429;
      data.reason=rejection(r.status,await r.text());
      if(isAvio && r.status===429 && !finite(retry)) until=Math.max(until,(day+1)*86400000);
      if(aircraft && (r.status===401 || r.status===403)){
        denied=true;
        until=Math.max(until,now+86400000);
      }
      console.warn('AUS feed rejected',name,r.status);
    } catch (err) { console.warn('AUS feed failed',name,err.name); }
    // Avoid continually paying for a timeout if the backup works.
    if(name==='weather') kv.put(cooldown,Math.max(until,now+(source===spec?3600000:300000)));
  }
  kv.put(reportKey,{data,status,until,denied});
  return answer(data,status,until,now);
}
