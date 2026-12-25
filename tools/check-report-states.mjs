import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,pipe:true,defaultViewport:{width:390,height:844}});
try{
 const page=await browser.newPage(),errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 const now=Date.now();
 const row={ident:'SWA607',type:'B738',at:now,lat:30.203,lon:-97.664,alt:'ground',heading:90,knots:0};
 const fixtures={
   weather:{obsTime:now/1000,wdir:90,wspd:11,clouds:[{cover:'OVC',base:300}],visib:'0.5',source:'National Weather Service'},
   traffic:{asOf:now,source:'AvioADSB',aircraft:[row]},
   status:{asOf:now,austin:[{kind:'Departure delays',reason:'Thunderstorms',min:'15 minutes',max:'30 minutes'}]}
 };
 await page.setRequestInterception(true);
 page.on('request',r=>{
   const name=r.url().split('/api/aus-')[1];
   if(!name)return r.continue();
   return r.respond({status:200,contentType:'application/json',body:JSON.stringify({...fixtures[name],nextRefresh:Date.now()+180000})});
 });
 await page.goto('http://127.0.0.1:8795/airport/?flights=reports&quality=lite&welcome=0',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__debug?.ui.items.length && window.AUS.wind && document.querySelector('.ui-advisory')?.offsetWidth,{timeout:45000});
 assert.match(await page.$eval('.ui-advisory',e=>e.innerText),/Thunderstorms/);
 assert.equal(await page.evaluate(()=>__debug.scene.fog.density>0 && AUS.wind.speed===11),true);
 await page.click('.ui-feed-btn');
 assert.match(await page.$eval('[data-feed-credit]',e=>e.innerText),/AvioADSB .*CC BY-NC 4.0/);
 assert.equal(await page.$eval('[data-feed-credit] a',a=>a.href),'https://avioadsb.org/');
 await page.click('.ui-feed .now .row');
 assert.match(await page.$eval('.ui-card',e=>e.innerText),/SWA607/);
 assert.equal(await page.$eval('.ui-advisory',e=>e.offsetWidth),0);
 assert.equal(await page.$eval('[data-card-credit] a:last-child',a=>a.href),'https://creativecommons.org/licenses/by-nc/4.0/');
 await page.click('.ui-card .x');
 await page.click('.ui-about-btn');
 assert.match(await page.$eval('.ui-about.open',e=>e.innerText),/Data: AvioADSB/);
 assert.deepEqual(errors,[]);
 console.log('Mobile flight selection, FAA banner, overcast and low visibility fixture passed');
}finally{await browser.close()}
