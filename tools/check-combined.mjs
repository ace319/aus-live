// Browser checks use local fixtures only. Run with a local preview URL.
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
const url=new URL('/airport/',process.argv[2] || 'http://127.0.0.1:8787/');
if (!['127.0.0.1','localhost'].includes(url.hostname)) throw Error('Use a loopback preview');
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,pipe:true,defaultViewport:{width:1360,height:844}});
try {
  const p=await browser.newPage(), errors=[];
  const board={airport:'AUS',fetched:'2026-10-14T12:10Z',
    arrivals:[{gateIn:'14',operator:'WN',ident:'WN101',type:'B738',to:'AUS',from:'DAL',fromCity:'Dallas',actualIn:'2026-10-14T12:00Z'},
      {gateIn:'15',operator:'UA',ident:'UA998',type:'A388',to:'AUS',from:'SFO',fromCity:'San Francisco',actualIn:'2026-10-14T12:00Z'}],
    scheduledDepartures:[{gateOut:'2',operator:'BA',ident:'BA186',type:'B772',from:'AUS',to:'LHR',toCity:'London',scheduledOut:'2026-10-14T12:55Z'}]};
  let queries=0;
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
  await p.setRequestInterception(true);
  p.on('request',r=>{
    if (r.url().includes('/api/') && !r.url().endsWith('/api/aus-flights')) return r.respond({status:503,body:''});
    if (r.url().includes('/api/')) {
      queries++;
      return r.respond({status:200,contentType:'application/json',body:JSON.stringify(board)});
    }
    if (!r.url().startsWith(url.origin+'/') && !r.url().startsWith('data:')) return r.respond({status:200,body:''});
    return r.continue();
  });
  const ready=()=>p.waitForFunction('window.__ready?.ui',{timeout:90000});
  const mode=async value=>{
    await Promise.all([p.waitForNavigation({waitUntil:'domcontentloaded'}),p.select('.ui-mode',value)]);
    await ready();
  };
  const search=async q=>{
    await p.click('.ui-search input',{clickCount:3});
    await p.keyboard.type(q);
    await p.click('.ui-row');
  };
  await p.goto(url+'?flights=explore&quality=lite&traffic=0',{waitUntil:'domcontentloaded'});
  await ready();
  await p.waitForSelector('.ui-welcome[open]',{visible:true});
  await p.click('.ui-welcome .own');
  await p.waitForFunction(()=>localStorage.getItem('aus-live-welcomed')==='1');
  // Validate the built walls as well as the raw map. A missing west-facing
  // facade can send a portal around the corner and over-rotate the cab.
  const bridges=await p.evaluate(()=>({
    count:AUS.bridgePlan.length,
    doors:new Set(AUS.terminal.doors.map(d=>d.ref)).size,
    warnings:AUS.bridgePlan.filter(b=>b.warnings.length).map(b=>[b.ref,b.warnings]),
    west:AUS.terminal.doors.filter(d=>Number(d.ref)>=35 && d.out[0]<-0.9).length,
    docked:AUS.bridgePlan.filter(b=>b.docked).length
  }));
  assert.deepEqual(bridges,{count:36,doors:36,warnings:[],west:3,docked:19});
  // The camera remains stationary when the traffic clock runs.
  const roadCars=()=>p.evaluate(()=>Array.from(__debug.groups.context.getObjectByName('Terminal road traffic').instanceMatrix.array));
  const parked=await roadCars();
  assert.equal(await p.$('.ui-traffic,[data-play],[data-rate]'),null);
  await p.evaluate(()=>__debug.traffic.toggle());
  await p.waitForFunction(() => __debug.traffic.clock>0.5);
  assert.notDeepEqual(await roadCars(),parked);
  assert.equal(await p.evaluate(()=>__debug.controls.autoRotate),false);
  await p.evaluate(()=>__debug.traffic.toggle());
  await p.click('[data-tool="home"]');
  await p.click('[data-tool="help"]');
  await p.click('.ui-help .go');
  const advance=()=>p.click('.ui-tour .next');
  for(let i=0;i<4;i++) await advance();
  await p.waitForSelector('.ui-card .x',{visible:true});
  await p.click('.ui-card .x');
  await p.waitForFunction(()=>document.querySelector('#tourTitle').textContent==='Jump across the field');
  await advance();
  assert.equal(await p.$('.ui-tour [data-place=downtown]'),null);
  await advance();
  assert.equal(await p.$('body.touring, #ui > [inert]'),null);
  assert.equal(await p.$('dialog[open]'),null);
  await search('London');
  assert.match(await p.$eval('.ui-card',el=>el.innerText),/BRITISH AIRWAYS/);
  await p.click('.ui-card .x');
  await search('Air Canada');
  assert(await p.$('dialog[open]'));
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(()=>AUS.park.find(p=>p.gate==='2').livery),'klm');
  const sim=await p.evaluate(()=>{
    const {traffic:t,ui,movers}=__debug;
    const ids=new Set(),docked=new Set(),tookOff=new Set();
    let min=Infinity,max=0;
    t.depart('14');
    for(let i=0;i<1800;i++) {
      if(i===420)t.depart('3');
      t.seek(1);
      const occupied=AUS.park.filter(p=>p.gate).map(p=>p.gate);
      if(new Set(occupied).size!==occupied.length) throw Error('Two occupants at a gate');
      if(new Set(ui.items.map(it=>it.id)).size!==ui.items.length) throw Error('Duplicated UI id');
      max=Math.max(max,movers.length);
      for(const [idx,m] of movers.entries()) {
        const item=ui.items.find(it=>it.motion===m);
        if(item?.id!==m.flight.uid || item?.livery!==m.livery) throw Error('Lost aircraft identity');
        ids.add(item.id);
        if(m.departure && m.pose.height>40) tookOff.add(m.flight.gate);
        if(m.arrival?.connecting)docked.add(m.flight.gate);
        for(const b of movers.slice(0,idx))min=Math.min(min,m.group.position.distanceTo(b.group.position));
      }
    }
    if(t.playing)t.toggle();
    return {legs:ids.size,closest:min,max,tookOff:[...tookOff],docked:[...docked]};
  });
  console.log('Thirty simulated minutes',sim);
  for(const gate of ['14','3']){
    assert(sim.tookOff.includes(gate));assert(sim.docked.includes(gate));
  }
  assert(sim.closest>64);
  assert.equal(queries,0);
  assert.equal(await p.$('.ui-mode option[value=snapshot]'),null);
  await p.goto(url+'?flights=snapshot&quality=lite',{waitUntil:'domcontentloaded'});
  await ready();
  assert.equal(await p.$('.ui-feed'),null);
  await search('Dallas');
  assert.match(await p.$eval('.ui-card',el=>el.innerText),/SOUTHWEST/);
  await p.click('.ui-card .x');
  await search('UA998');
  assert.match(await p.$eval('dialog[open]',el=>el.innerText),/No matching position/);
  await p.keyboard.press('Escape');
  await mode('departures');
  await p.evaluate(()=>{const t=__debug.traffic;t.jump();t.skip();if(t.playing)t.toggle()});
  await p.click('.ui-feed-btn');
  assert.match(await p.$eval('.ui-feed',el=>el.innerText),/BA186 from|BA186 to London/);
  await p.click('.ui-feed .now .row');
  assert.match(await p.$eval('.ui-card',el=>el.innerText),/BA186/);
  assert.equal(queries,2);
  assert.deepEqual(errors,[]);
  console.log('Combined airport passed');
} finally {await browser.close()}
