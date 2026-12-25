import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const url=new URL('/airport/?flights=reports&activity=1&welcome=0',process.argv[2]||'http://127.0.0.1:8795');
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,pipe:true,defaultViewport:{width:1360,height:844}});
try{
 const page=await browser.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.setRequestInterception(true);
 page.on('request',r=>{
   if(r.url().endsWith('/api/aus-traffic')) return r.respond({status:502,body:'{}'});
   return r.continue();
 });
 await page.goto(url.href,{waitUntil:'domcontentloaded'});
 await page.waitForSelector('[data-sample]',{visible:true,timeout:60000});
 await page.click('[data-sample]');
 await page.waitForSelector('.ui-feed .now .row',{visible:true});
 const stamp=await page.$eval('[data-reported]',e=>e.innerText);
 assert.match(stamp,/Recorded/);
 const count=await page.$$eval('.ui-feed .now .row',rows=>rows.length);
 assert.equal(count,12);
 assert.equal(await page.$eval('[data-feed-credit] a',a=>a.hostname),'www.adsb.lol');
 if(process.env.SHOT) await page.screenshot({path:process.env.SHOT+'.jpg',quality:90});
 await page.click('.ui-feed .now .row');
 assert.match(await page.$eval('.ui-card',e=>e.innerText),/Recorded/);
 assert.deepEqual(errors,[]);
 console.log('Outage recovery and recorded aircraft selection passed',stamp,count);
}finally{await browser.close()}
