# Live data plan: aircraft positions, weather and delays

Three free feeds that make the airport feel live without touching the FlightAware budget: real aircraft moving
on the field, today's weather in the sky and a banner when the FAA reports delays at Austin. None needs a paid
key. Researched December 24, 2026. Flight status, gates and times stay with FlightAware and are not part of this
plan.

| Feed | Source | Refresh | Cost | New route |
| --- | --- | --- | --- | --- |
| Aircraft positions | [adsb.fi](https://adsb.fi) open data | Every 5 seconds, only while someone is watching | Free | `/api/aus-traffic` |
| Weather | [aviationweather.gov](https://aviationweather.gov/data/api/) METAR for KAUS | Every 10 minutes | Free | `/api/aus-weather` |
| Delays | [FAA airport status](https://nasstatus.faa.gov/api/airport-status-information) | Every 5 minutes | Free | `/api/aus-status` |

## Before writing code

1. **Check that adsb.fi answers a Cloudflare Worker.** Its public endpoints allow 1 request a second per IP, and
   requests that fail (400, 401, 403, 404, 429) count toward a temporary IP block. Workers send from shared
   Cloudflare addresses, and one comparison reported free ADS-B feeds refusing cloud servers. Run a throwaway
   route under `wrangler dev --remote`, which runs on Cloudflare without deploying, and make a handful of
   requests a minute apart. If it is refused, adsb.lol is the fallback (500 a day without a key, 7,200 for
   feeders, ODbL).
2. **Ask adsb.fi about a public site.** Its terms say: "adsb.fi open data is for personal, non-commercial use
   only... You must cite adsb.fi and include a link to our home page." A free public hobby site probably fits,
   but a short email settles it and confirms the credit wording.
3. **Check the Workers plan.** Browser polling counts as Worker requests: one visitor polling every 5 seconds is
   720 an hour. The Workers Free plan allows 100,000 requests a day. If that becomes tight, push updates from the
   Durable Object over a WebSocket instead of polling.
4. **Settle the open decisions** listed under each feed.

## The shared pattern

Reuse what `worker/board.mjs` already does for flights, so each feed behaves the same way:

- **One Durable Object instance per feed**, for example `env.BOARD.getByName('traffic')`, dispatched by request
  path inside `AustinBoard`. Reusing the existing class needs no new migration. Separate instances keep a slow
  feed from blocking the others.
- **One upstream request at a time for every visitor**, inside `blockConcurrencyWhile`, with the answer cached in
  `ctx.storage.kv`. Each feed has a minimum interval, a cache window for success and a longer one for failure.
- **A daily cap that defaults to 0**, like `FLIGHTAWARE_DAILY_LIMIT`, so each feed stays paused until the owner
  turns it on: `TRAFFIC_DAILY_LIMIT`, `WEATHER_DAILY_LIMIT`, `STATUS_DAILY_LIMIT`.
- **A HEAD probe** per route with an `X-AUS-Traffic` (and so on) header: `unconfigured`, `paused` or `enabled`.
- **Trim every upstream answer** to what the browser draws. Never pass raw responses through.
- **A custom User-Agent** naming the site. aviationweather.gov asks for one, and it is polite for the others.
- **Tests with simulated responses**, as `worker/board.test.mjs` does, covering the cache, the interval, the cap
  and the failure path of every feed.
- **The browser polls only while the tab is visible** and backs off after errors. With every feed off or failing,
  the airport looks exactly as it does today.

## 1. Aircraft positions

**Upstream:** `GET https://opendata.adsb.fi/api/v3/lat/30.1945/lon/-97.6699/dist/15` (aircraft within 15
nautical miles of the field). The response uses the ADS-B Exchange v2 fields.

**In the Worker**

- Refresh no faster than every 5 seconds. Cache a success for 5 seconds and a failure for 60. After a 429, wait
  5 minutes, because repeated errors lead to a block.
- Every 5 seconds all day is 17,280 requests, well under adsb.fi's limit of one a second. That is a sensible
  ceiling for `TRAFFIC_DAILY_LIMIT`.
- Keep only `hex`, `flight`, `t` (type), `lat`, `lon`, `alt_baro` (feet, or `"ground"`), `gs` (knots), `track`
  and `seen_pos`. Drop positions older than 30 seconds and aircraft on the ground more than 2 nautical miles
  from the field (they are at other airports).
- **Privacy:** show airline flights by their callsign. When an aircraft's callsign is its own registration (a
  private aircraft), send it as "Private aircraft" with no registration, so the site never makes an individual's
  plane findable.

**In the browser**

- Place each aircraft with `kit.fromLatLon(lat, lon)` (`airport/kit.js`). Altitude is `alt_baro` minus the
  field elevation (542 feet), in meters. On the ground, y is 0.
- Between fixes, carry each aircraft forward on its `gs` and `track`, then ease it onto each new fix over about a
  second, so nothing jumps. Point the nose along `track`. Fade out an aircraft that has not been seen for a
  minute.
- Choose the model from the ICAO type code:

  | Feed type | Model | Feed type | Model |
  | --- | --- | --- | --- |
  | B737 | `b737` | A319 | `a319` |
  | B738 | `b738` | A320, A20N | `a320` |
  | B739 | `b739` | A321, A21N | `a321` |
  | B38M | `b38m` | BCS3 | `a223` |
  | B39M | `b39m` | E75L, E75S | `e175` |
  | B763 | `b763f` | CRJ7, CRJ9 | CRJ-700, CRJ-900 |
  | B772 | `b772` | C208 | `c208` |
  | B789 | `b789` | GLF5 and other business jets | `bizjet` |
  | A35K | `a35k` | Anything else | The closest in size, with the real type on its card |

- Choose the livery from the callsign's airline: SWA is Southwest, AAL is American, DAL is Delta, ENY and PSA
  are American Eagle, EDV is Delta Connection. SkyWest (SKW) flies for several airlines, and liveries that don't
  exist yet (United, JetBlue, Frontier and others) use the invented livery.
- The aircraft card shows the flight (AAL2604 becomes American 2604), the real type, what it is doing (parked,
  taxiing or airborne at a height and speed) and the credit. Gate and times keep their "not connected yet" line
  until FlightAware is wired in.
- **Credit:** "Aircraft positions from adsb.fi" with a link to adsb.fi, in About and next to the live badge. Its
  terms require it.

**Open decisions**

- **What happens at the gates.** Today `AUS.plan` puts an aircraft at every gate, and the jet bridges are built
  docked to those aircraft's doors (`AUS.computePark` in `airport/kit.js` and `airport/pieces/bridges.js`). The
  feed shows far fewer: many aircraft at a gate have their transponders off. Docking bridges to whichever
  aircraft really arrives is new work whichever option is chosen:
  - Live aircraft only, with bridges retracted at empty gates.
  - The plan fills gates that have no live aircraft, marked as a sample.
  - A switch between Live and Sample.
- **Snapping to stands.** Suggested: snap a live aircraft to the nearest stand line when it is under 1 knot and within
  30 meters of one, so parked aircraft sit straight.

**Done when**

- The tests cover the interval, the cap, the backoff after a 429, the trimming and the private-aircraft rule.
- A straight-down render of the whole field with live positions shows taxiing aircraft on the yellow
  centerlines.
- With two tabs open for an hour, the upstream counter shows no more than one request every 5 seconds.
- With the feed paused or failing, the page builds as it does today, with no errors.

## 2. Weather

**Upstream:** `GET https://aviationweather.gov/api/data/metar?ids=KAUS&format=json`. No key. The service allows
100 requests a minute and asks for a custom User-Agent. Austin's report is issued about once an hour, with extra
reports when conditions change.

**In the Worker:** refresh at most every 10 minutes and cache a failure for 5. Keep `rawOb`, `obsTime`, `wdir`,
`wspd`, `wgst`, `visib`, `clouds`, `wxString`, `temp` and `fltCat`.

**In the browser**

- `clouds` (cover FEW, SCT, BKN or OVC, with a base in feet) sets how much cloud there is and how high.
- `visib` sets the haze distance. `10+` means clear.
- `wdir`, `wspd` and `wgst` move the windsocks. `VRB` means variable wind.
- `wxString` (rain, thunderstorms, mist, fog) is saved for a later pass.
- About shows the conditions in words, with the observation time and the source, for example "6°C, light wind
  from the northeast, observed 10:53 AM".

**Open decision:** the roadmap fixes the look at golden hour. Suggested: keep the golden-hour sun and let the weather
change only the clouds, haze and wind. The alternative is to follow the real time of day as well.

**Done when:** the tests parse a clear report, a low overcast and a fog report, including `VRB` wind and missing
clouds, and renders of those three look right.

## 3. Delays

**Upstream:** `GET https://nasstatus.faa.gov/api/airport-status-information`. No key. It is XML, with blocks for
airport closures, ground delay programs and general arrival and departure delays. Each entry names the airport
(`ARPT`), a reason and the size of the delay.

**In the Worker:** refresh every 5 minutes. Workers have no `DOMParser`, so read the few known elements with a
small parser or a dependency. Return Austin's entries, plus the rest of the list, which is short, for a later
flight-card feature that warns about delays at the other end of a flight.

**In the browser:** a banner appears only when Austin has an entry. For example: "Departures delayed 31 to 45
minutes and increasing. FAA, 11:06 AM". When the airport is running normally, nothing shows.

**Done when:** the tests cover a saved feed with an Austin entry, without one and with a closure, and the banner
stays hidden when there is no entry.

## Order

1. The checks under "Before writing code". The adsb.fi answers can come back while steps 2 and 3 are built.
2. The shared pattern, proved on the weather feed, which is the smallest.
3. The delay banner.
4. Aircraft positions, the biggest piece and the biggest visible change.

## What a test showed

One request to each feed at 11:04 AM Austin time on December 24, 2026:

- **adsb.fi:** 13 aircraft within 15 nautical miles, 9 of them on the ground at the airport, with positions under
  a second old and a callsign, type and registration for each. Two were taxiing, at 9 and 26 knots. One was 300
  feet up, 0.7 nautical miles out.
- **adsb.lol** saw the same aircraft. **OpenSky** also listed four parked aircraft that the other two did not.
- **Weather (10:53 AM report):** wind from 050 degrees at 3 knots, visibility over 10 miles, a few clouds at 8,000
  feet and scattered at 10,000, 6°C.
- **FAA (11:06 AM):** no entry for Austin. JFK had a ground delay program for wind, averaging 3 hours.

## Sources

- adsb.fi open data and terms: https://github.com/adsbfi/opendata
- adsb.lol limits and license: https://www.adsb.lol/docs/open-data/api/
- OpenSky REST API: https://openskynetwork.github.io/opensky-api/rest.html
- Aviation Weather Center data API: https://aviationweather.gov/data/api/
- FAA airport status feed: https://nasstatus.faa.gov/api/airport-status-information
- Free ADS-B comparison, including the report of cloud servers being refused: https://flyitalyadsb.com/data/comparison/
