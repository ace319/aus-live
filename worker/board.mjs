import { feedRoute } from './feeds.mjs';
import commercial from '../airport/commercial.js';
import flights from '../api/aus-flights.js';

const json = (data, status, headers = {}) => Response.json(data, {
  status, headers: { 'Cache-Control': 'no-store', ...headers }
});

const DAY=86400000;
export function limit(env) {
  return String(env.FLIGHTAWARE_DAILY_LIMIT)==='1' ? 1 : 0;
}

function authorized(request,env) {
  const token=env.AUS_BOARD_ACCESS;
  if(!token || token.length<32) return false;
  const encoder=new TextEncoder();
  const given=encoder.encode(request.headers.get('Authorization') || '');
  const expected=encoder.encode('Bearer '+token);
  if(given.length!==expected.length) return false;
  if(crypto.subtle.timingSafeEqual) return crypto.subtle.timingSafeEqual(given,expected);
  // Node test runner lacks Workers' timingSafeEqual.
  let diff=0;
  for(let i=0;i<expected.length;i++) diff|=expected[i]^given[i];
  return diff===0;
}

export function route(request, env) {
  const { pathname } = new URL(request.url);
  if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
  const feed=/^\/api\/aus-(traffic|weather|status)$/.exec(pathname);
  if (feed) return feedRoute(request,env,feed[1]);
  if (pathname !== '/api/aus-flights') return new Response(null, { status:404 });
  const key = env.FLIGHTAWARE_API_KEY;
  if (request.method === 'HEAD') {
    return new Response(null, { status:key ? 204 : 503, headers:{
      'Cache-Control':'no-store',
      'X-AUS-Flights': !key ? 'unconfigured' : !limit(env) ? 'paused' : authorized(request,env) ? 'enabled' : 'private'
    }});
  }
  if (request.method !== 'GET') return new Response(null, { status:405, headers:{ Allow:'GET, HEAD' } });
  if (!key || !limit(env)) return json({ error:'Live flight requests are paused.' }, 503);
  if (!authorized(request,env)) return json({ error:'Private FlightAware board.' },403);
  // Every region and every query string share a single flight board.
  return env.BOARD.getByName('KAUS').fetch('https://board.internal/');
}

// Called inside a Durable Object concurrency block. Count attempts before contacting
// the provider, including rejected requests. Avoid a retry storm on upstream errors.
export async function snapshot(kv, env, now = Date.now(), load = flights.board) {
  if (!env.FLIGHTAWARE_API_KEY || !limit(env)) return json({ error:'Live flight requests are paused.' }, 503);
  const cached = kv.get('snapshot');
  if (cached && now < cached.until) return json(cached.status===200?commercial.filterBoard(cached.data):cached.data,cached.status);
  const budget = kv.get('budget');
  // Respect attempts recorded by the previous UTC calendar-day counter too.
  const until = budget?.until ?? (budget?.used ? Date.parse(budget.day+'T00:00:00Z')+2*DAY : 0);
  if (now < until) return json({ error:'Daily flight request limit reached.' },429,
    {'Retry-After':String(Math.ceil((until-now)/1000))});
  kv.put('budget', {until:now+DAY});
  let data, status;
  try {
    data = await load(env.FLIGHTAWARE_API_KEY, AbortSignal.timeout(10000));
    data=commercial.reconcile(data,cached?.status===200?cached.data:null);
    status = 200;
  } catch (err) {
    const timeout=err.name==='TimeoutError'||err.name==='AbortError';
    status = timeout ? 504 : 502;
    const reason=Number.isInteger(err.status) ? 'provider-'+err.status : timeout?'timeout':'request-failed';
    data = { error:'Could not refresh the Austin flight board.', reason };
  }
  kv.put('snapshot', {data, status, until:now + (status === 200 ? DAY : 60000)});
  return json(data, status);
}
