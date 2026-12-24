/* Austin's arrivals and departures from FlightAware AeroAPI, for the site to read at /api/aus-flights.

   This runs on the server (a Vercel function), never in the browser, because the FlightAware key must stay
   secret: anything in the pages themselves is readable by every visitor. The key comes from the environment
   variable FLIGHTAWARE_API_KEY. See docs/FLIGHT-DATA.md for how to set it.

   AeroAPI bills per query, so the answer is cached at the edge for a minute and only one page of results is
   asked for. Search on the site filters this cached board; typing never calls FlightAware. */
const {passenger}=require('../airport/commercial.js');
const BASE = 'https://aeroapi.flightaware.com/aeroapi';
const AIRPORT = 'KAUS';

function pick(f) {
  return {
    operation:f.type, ident: f.ident_iata || f.ident, operator: f.operator_iata || f.operator, flightNumber: f.flight_number,
    type: f.aircraft_type, registration: f.registration,
    from: f.origin && (f.origin.code_iata || f.origin.code), fromCity: f.origin && f.origin.city,
    to: f.destination && (f.destination.code_iata || f.destination.code), toCity: f.destination && f.destination.city,
    status: f.status, cancelled: !!f.cancelled, diverted: !!f.diverted,
    departureDelay: f.departure_delay, arrivalDelay: f.arrival_delay,
    gateOut: f.gate_origin, gateIn: f.gate_destination, terminalIn: f.terminal_destination,
    scheduledOut: f.scheduled_out, estimatedOut: f.estimated_out, actualOut: f.actual_out,
    scheduledIn: f.scheduled_in, estimatedIn: f.estimated_in, actualIn: f.actual_in,
  };
}

async function board(key, signal) {
  const res = await fetch(`${BASE}/airports/${AIRPORT}/flights?type=Airline&max_pages=1`, { signal, redirect:'manual', headers: { 'x-apikey': key, accept: 'application/json' } });
  if (!res.ok) throw Object.assign(new Error(`FlightAware answered ${res.status}`), { status: res.status });
  const j = await res.json();
  const list = (name) => (j[name] || []).map(pick).filter(passenger);
  return { airport: 'AUS', fetched: new Date().toISOString(), arrivals: list('arrivals'), departures: list('departures'), scheduledArrivals: list('scheduled_arrivals'), scheduledDepartures: list('scheduled_departures') };
}

module.exports = async function handler(req, res) {
  const key = process.env.FLIGHTAWARE_API_KEY;
  if (!key) {
    res.status(503).json({ error: 'No FlightAware key is set on this server. See docs/FLIGHT-DATA.md.' });
    return;
  }
  try {
    const data = await board(key);
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    res.status(200).json(data);
  } catch (e) {
    // never echo the key or FlightAware's raw response
    res.status(e.status === 401 ? 502 : 504).json({ error: e.status === 401 ? 'FlightAware rejected the key.' : 'FlightAware did not answer.' });
  }
};
module.exports.board = board;
