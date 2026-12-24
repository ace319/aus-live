// Run the real Worker and Durable Object against a loopback AeroAPI fixture.
// No credentials, production state, or upstream flight calls are needed.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir, mkdtemp, readFile, writeFile, copyFile, rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {setTimeout as sleep} from 'node:timers/promises';

await mkdir('.wrangler',{recursive:true});
const root=await mkdtemp('.wrangler/board-test-');
let calls=0,worker;
const api=createServer((req,res)=>{
  calls++;
  assert.equal(req.url,'/aeroapi/airports/KAUS/flights?type=Airline&max_pages=1');
  assert.equal(req.headers['x-apikey'],'fixture');
  res.setHeader('Content-Type','application/json');
  res.end(JSON.stringify({arrivals:[{ident_iata:'WN101',gate_destination:'6'}]}));
});
api.listen(0,'127.0.0.1');
await once(api,'listening');
try {
  await mkdir(root+'/api');
  await mkdir(root+'/airport');
  await copyFile('airport/commercial.js',root+'/airport/commercial.js');
  await mkdir(root+'/worker');
  for(const file of ['index.mjs','board.mjs','feeds.mjs']) await copyFile('worker/'+file,root+'/worker/'+file);
  const source=await readFile('api/aus-flights.js','utf8');
  const local=source.replace('https://aeroapi.flightaware.com','http://127.0.0.1:'+api.address().port);
  assert.notEqual(local,source);
  assert(!local.includes('flightaware.com/aeroapi'));
  await writeFile(root+'/api/aus-flights.js',local);
  const {main,compatibility_date,durable_objects,migrations}=JSON.parse(await readFile('wrangler.jsonc','utf8'));
  const token='fixture-only-'.repeat(3);
  await writeFile(root+'/wrangler.jsonc',JSON.stringify({
    name:'aus-board-test',main,compatibility_date,durable_objects,migrations,
    vars:{FLIGHTAWARE_API_KEY:'fixture',FLIGHTAWARE_DAILY_LIMIT:'1',AUS_BOARD_ACCESS:token}
  }));
  const port=8873;
  const url='http://127.0.0.1:'+port+'/api/aus-flights';
  const headers={Authorization:'Bearer '+token};
  worker=spawn('node_modules/.bin/wrangler',['dev','--local','--ip','127.0.0.1','--port',String(port),
    '--config',root+'/wrangler.jsonc','--persist-to',root+'/state','--show-interactive-dev-session=false'],
    {stdio:['ignore','ignore','inherit'],env:{...process.env,WRANGLER_SEND_METRICS:'false'}});
  for(let i=0;i<80;i++){
    if(worker.exitCode!==null) throw Error('Worker failed to start');
    if(await fetch(url,{method:'HEAD'}).catch(()=>null)) break;
    await sleep(200);
  }
  assert.equal((await fetch(url)).status,403);
  assert.equal(calls,0);
  const responses=await Promise.all(Array.from({length:8},(_,i)=>fetch(url+'?test='+i,{headers})));
  console.log('Worker responses',responses.map(r=>r.status),'upstream attempts',calls);
  assert.equal(calls,1);
  const boards=await Promise.all(responses.map(r=>r.json()));
  assert.equal(boards[0].arrivals[0].ident,'WN101');
  for(const b of boards)assert.deepEqual(b,boards[0]);
  assert.equal((await fetch(url)).status,403);
}finally{
  if(worker && worker.exitCode===null){const done=once(worker,'exit');worker.kill();await done;}
  api.close();
  await rm(root,{recursive:true,force:true});
}
