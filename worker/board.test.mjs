import test from 'node:test';
import assert from 'node:assert/strict';
import { route, snapshot } from './board.mjs';

const env = {FLIGHTAWARE_API_KEY:'mock-only', FLIGHTAWARE_DAILY_LIMIT:'1', AUS_BOARD_ACCESS:'unit-test-only-'.repeat(3)};
const request = (method, suffix='',token=env.AUS_BOARD_ACCESS) => new Request('https://example.org/api/aus-flights'+suffix, {method,headers:{Authorization:'Bearer '+token}});
function store() {
  const map = new Map();
  return {get:key => map.get(key), put:(k,v) => map.set(k,v)};
}
test('HEAD probes configuration without fetching data', () => {
  for (const [settings,code,mode] of [[{},503,'unconfigured'],[env,204,'enabled'],[{...env,FLIGHTAWARE_DAILY_LIMIT:'0'},204,'paused']]) {
    const response = route(request('HEAD'),settings);
    assert.equal(response.status,code);
    assert.equal(response.headers.get('X-AUS-Flights'),mode);
    assert.equal(response.body,null);
  }
});
test('GET is disabled without a key and a positive integer limit', () => {
  assert.equal(route(request('GET'),{}).status,503);
  for (const n of ['',undefined,'0','-1','1.5','2','unexpected']) {
    assert.equal(route(request('GET'),{...env,FLIGHTAWARE_DAILY_LIMIT:n}).status,503);
  }
  assert.equal(route(request('POST'),env).status,405);
  assert.equal(route(request('GET','/private'),env).status,404);
});
test('cache busters never change the shared board identifier', async () => {
  const BOARD = {getByName(name) { assert.equal(name,'KAUS'); return {fetch:url=>url}; }};
  for (const query of ['', '?bypass=1', '?gate=7']) {
    assert.equal(await route(request('GET',query),{...env,BOARD}),'https://board.internal/');
  }
});
test('single page, filtered results, cached for a full day across UTC midnight', async t => {
  let calls=0;
  t.mock.method(globalThis, 'fetch', async (url,options)=>{
    calls++;
    assert.equal(url,'https://aeroapi.flightaware.com/aeroapi/airports/KAUS/flights?type=Airline&max_pages=1');
    assert.equal(options.headers['x-apikey'],env.FLIGHTAWARE_API_KEY);
    assert.ok(options.signal);
    assert.equal(options.redirect,'manual');
    return Response.json({arrivals:[{ident_iata:'WN1',gate_destination:'6',internal:'mock-only'}]});
  });
  const kv = store();
  const first = await snapshot(kv,env,60000);
  assert.equal(first.status,200);
  const data = await first.json();
  assert.equal(data.arrivals[0].gateIn,'6');
  assert.equal(data.arrivals[0].ident,'WN1');
  assert.ok(!JSON.stringify(data).includes('mock-only'));
  assert.deepEqual(await (await snapshot(kv,env,299999)).json(),data);
  assert.equal(calls,1);
  assert.deepEqual(await (await snapshot(kv,env,86459999)).json(),data);
  assert.equal(calls,1);
  assert.equal((await snapshot(kv,{...env,FLIGHTAWARE_DAILY_LIMIT:'0'},86459999)).status,503);
  assert.equal((await snapshot(kv,env,86460000)).status,200);
  assert.equal(calls,2);
});

test('anonymous visitors cannot spend budget or access cached boards', () => {
  for(const token of ['',env.AUS_BOARD_ACCESS.slice(0,-1)+'X']){
    assert.equal(route(request('GET','',token),env).status,403);
    assert.equal(route(request('HEAD','',token),env).headers.get('X-AUS-Flights'),'private');
  }
  assert.equal(route(request('GET'),{...env,AUS_BOARD_ACCESS:undefined}).status,403);
});
test('upstream failure counts against the budget and is cached without leaking details', async () => {
  const kv=store();
  let calls=0;
  const load=async()=>{ calls++; throw Object.assign(Error('mock-only'), {status:401}); };
  for (const instant of [1,5000,59000]) {
    const r=await snapshot(kv,env,instant,load);
    assert.equal(r.status,502);
    assert.doesNotMatch(await r.text(),/mock-only/);
  }
  const blocked=await snapshot(kv,env,60001,load);
  assert.equal(blocked.status,429);
  assert.equal(blocked.headers.get('Retry-After'),'86340');
  assert.equal((await snapshot(kv,env,86400000,load)).status,429);
  assert.equal(calls,1);
});
