// Measure the simulation with cars and aircraft actually moving. No live requests.
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';

const url = new URL('/airport/?flights=explore&quality=full&view=curb&activity=1', process.argv[2] || 'http://127.0.0.1:8787/');
if (!['localhost','127.0.0.1'].includes(url.hostname)) throw Error('Use a local preview');
const browser = await puppeteer.launch({
  headless: true, pipe: true,
  defaultViewport: { width:1400, height:750, deviceScaleFactor:2 },
  executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
});
try {
  const page=(await browser.pages())[0];
  page.on('pageerror',console.error);
  const cdp = await page.createCDPSession();
  await cdp.send('Emulation.setFocusEmulationEnabled',{enabled:true});
  await page.setRequestInterception(true);
  page.on('request',r=>r.url().startsWith(url.origin+'/') && !r.url().includes('/api/') ? r.continue() : r.respond({status:200,body:''}));
  await page.goto(url.href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction('window.__ready && __ready.pieces.horizon !== "loading"',{timeout:90000});
  await page.evaluate(()=>{
    const {renderer,traffic}=window.__debug;
    if (!traffic.vehicles || !traffic.playing || !window.AUS.fleet?.ready) throw Error('Need full moving traffic');
    const render=renderer.render.bind(renderer);
    window.samples=[];
    renderer.render=(...args)=>{
      const at=performance.now(), shadow=renderer.shadowMap.needsUpdate;
      render(...args);
      samples.push({at,shadow,ms:performance.now()-at,pace:__debug.pace,ratio:renderer.getPixelRatio(),tri:renderer.info.render.triangles});
    };
  });
  async function measure(label,settle=700) {
    await page.mouse.move(50,50);
    const result=await page.evaluate(async settle=>{
      const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
      await wait(settle);
      samples.length=0;
      const start=performance.now();
      await wait(2600);
      const elapsed=performance.now()-start;
      const intervals=samples.slice(1).map((s,i)=>s.at-samples[i].at).sort((a,b)=>a-b);
      const round=n=>Math.round(n*10)/10;
      return {fps:round(samples.length*1000/elapsed),pace:samples.at(-1)?.pace,
        p95ms:round(intervals[Math.floor(intervals.length*0.95)]||0),renderMs:round(samples.reduce((sum,s)=>sum+s.ms,0)/(samples.length||1)),
        shadowFPS:round(samples.filter(s=>s.shadow).length*1000/elapsed),
        ratios:[...new Set(samples.map(s=>s.ratio))],tri:samples.at(-1)?.tri,frames:samples.length};
    },settle);
    console.log(label, JSON.stringify(result));
    return result;
  }
  await measure('Roads');
  await page.evaluate(()=>{const {controls}=__debug;controls.autoRotateSpeed=1;controls.autoRotate=true;controls.dispatchEvent({type:'change'})});
  await measure('Orbit');
  await page.evaluate(()=>{__debug.controls.autoRotate=false;__debug.show('home',true)});
  await measure('Home',1400);
  await page.evaluate(()=>__debug.traffic.toggle());
  assert.equal((await measure('Paused',1400)).frames,0);
} finally { await browser.close(); }
