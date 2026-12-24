import { feedRoute } from './feeds.mjs';
import flights from '../api/aus-flights.js';

const json = (data, status, headers = {}) => Response.json(data, {
  status, headers: { 'Cache-Control': 'no-store', ...headers }
});

export function limit(env) {
  const n = Number(env.FLIGHTAWARE_DAILY_LIMIT);
  return Number.isSafeInteger(n) && n > 0 ? n : 0;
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
      'X-AUS-Flights': !key ? 'unconfigured' : limit(env) ? 'enabled' : 'paused'
    }});
  }
  if (request.method !== 'GET') return new Response(null, { status:405, headers:{ Allow:'GET, HEAD' } });
  if (!key || !limit(env)) return json({ error:'Live flight requests are paused.' }, 503);
  // Every region and every query string share a single flight board.
  return env.BOARD.getByName('KAUS').fetch('https://board.internal/');
}

// Called inside a Durable Object concurrency block. Count attempts before contacting
// the provider, including rejected requests. Avoid a retry storm on upstream errors.
export async function snapshot(kv, env, now = Date.now(), load = flights.board) {
  const cached = kv.get('snapshot');
  if (cached && now < cached.until) {
    return json(cached.data, cached.status);
  }
  const day = new Date(now).toISOString().slice(0,10);
  const budget = kv.get('budget');
  const used = budget?.day === day ? budget.used : 0;
  if (!env.FLIGHTAWARE_API_KEY || !limit(env)) return json({ error:'Live flight requests are paused.' }, 503);
  if (used >= limit(env)) return json({ error:'Daily flight request limit reached.' }, 429);
  kv.put('budget', {day, used:used+1});
  let data, status;
  try {
    data = await load(env.FLIGHTAWARE_API_KEY, AbortSignal.timeout(10000));
    status = 200;
  } catch (err) {
    status = err.status === 401 || err.status === 403 ? 502 : 504;
    data = { error:'Could not refresh the Austin flight board.' };
  }
  kv.put('snapshot', {data, status, until:now + (status === 200 ? 300000 : 60000)});
  return json(data, status);
}
