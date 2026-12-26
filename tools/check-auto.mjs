// Intercept every API request so these transitions cannot use provider quotas.
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,pipe:true,defaultViewport:{width:390,height:844}});
try {
  const page=await browser.newPage(),errors=[];
  let calls=0,paid=0,kind='limited';
  page.on('pageerror',e=>errors.push(e.message));
  await page.setRequestInterception(true);
  page.on('request',r=>{
    const feed=r.url().split('/api/aus-')[1];
    if(!feed) return r.continue();
    if(feed==='flights') paid++;
    if(feed!=='traffic') return r.respond({status:503,body:'{}'});
    calls++;
    if(kind==='limited')return r.respond({status:429,headers:{'Retry-After':'1800'},body:'{}'});
    const now=Date.now();
    const aircraft=kind==='empty'?[]:[{ident:'SWA607',type:'B738',at:now,lat:30.203,lon:-97.664,alt:'ground',heading:90,knots:0}];
    return r.respond({status:200,headers:{Date:new Date(now).toUTCString()},contentType:'application/json',body:JSON.stringify({source:'adsb.lol',asOf:now,aircraft,nextRefresh:now+180000})});
  });
  const ready=()=>page.waitForFunction(()=>window.__ready?.ui,{timeout:60000});
  await page.goto('http://127.0.0.1:8795/airport/?quality=lite&welcome=0',{waitUntil:'domcontentloaded'});
  await ready();
  const mode=()=>page.$eval('.ui-mode',e=>e.selectedOptions[0].textContent);
  assert.equal(await mode(),'Auto · Simulated');
  assert.match(await page.$eval('[data-next-live]',e=>e.textContent),/Retry/);
  assert.equal(calls,1);
  // Simulate the visible tab waking up before and after the backoff deadline.
  const wake=ms=>page.evaluate(ms=>{const original=Date.now;Date.now=()=>original()+ms;document.dispatchEvent(new Event('visibilitychange'))},ms);
  await wake(600000);
  assert.equal(calls,1);
  kind='empty';
  // The page never changes source by itself. It offers, and the visitor's click makes the change.
  const offer=text=>page.waitForFunction(text=>!document.querySelector('.ui-notice').hidden && document.querySelector('.ui-notice span').textContent.includes(text),{timeout:15000},text);
  const accept=async()=>{
    await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded',timeout:45000}),page.click('.ui-notice .go')]);
    await ready();
  };
  await wake(1300000);
  await offer('Live flights are available again');
  assert.equal(await mode(),'Auto · Simulated');
  await accept();
  assert.equal(await mode(),'Auto · Live');
  assert.equal(await page.evaluate(()=>__debug.ui.items.length),0);
  await offer('No airline flights are being reported');
  assert.equal(calls,3);
  kind='reported';
  await page.reload({waitUntil:'domcontentloaded'});
  await ready();
  await page.waitForFunction(()=>__debug.ui.items.length===1);
  assert.equal(await page.evaluate(()=>__debug.ui.items[0].flight.ident),'SWA607');
  assert.equal(calls,4);
  kind='limited';
  await wake(200000);
  await page.waitForFunction(()=>/Last report/.test(document.querySelector('[data-reported]').textContent));
  assert.equal(await mode(),'Auto · Live');
  assert.equal(await page.evaluate(()=>__debug.ui.items.length),1);
  assert.equal(paid,0);
  assert.deepEqual(errors,[]);
  console.log('Auto passed • quota backoff, recovery on request, empty report, reported aircraft, last positions kept, no board requests');
} finally { await browser.close(); }
