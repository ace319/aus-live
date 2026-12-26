# AUS Live on Cloudflare Workers

This branch serves the 3D airport, aircraft gallery and flight API from one Worker named `aus-live`. Static assets use Cloudflare's asset service. The site keeps the WebGL and software renderers, local Three.js files, aircraft selection and existing gate plan.

## Local checks

Use Node 24 and npm. Run `npm ci`, `npm test` and `npm run dev`. Visit the local address Wrangler prints. Tests use simulated responses. Leave provider and access credentials unset during development. Run `node tools/check-board-worker.mjs` to exercise eight simultaneous requests against a local AeroAPI fixture in the Workers runtime.

## Deploy

Sign in with `npx wrangler login`, then run `npm run deploy`. The asset build creates a fresh `dist/` from a list of browser files. Do not publish the repository root. Deploying the Worker leaves existing Vercel deployments alone.

For Git deployments, connect the existing Worker under **Settings → Builds** to `ace319/aus-live`. Select `feature/cloudflare-workers` as the production branch until the change is merged. Use the repository root, build command `npm test && npm run build` and deploy command `npx wrangler deploy`. Keep other branch deployments disabled to prevent unreviewed code from running with production secrets. Once merged, switch the production branch deliberately.

Invite collaborators from the individual Worker's **Invite** menu. An Editor can deploy code. Admin also allows deletion of this Worker. People who can deploy code can use the Worker's secrets, so grant access only to trusted collaborators.

## Flight data

The public viewer uses free feeds only. The private board requests a single page with [FlightAware's airline filter](https://www.flightaware.com/commercial/aeroapi/resources/aeroapi-openapi.yml) (`type=Airline`). A passenger carrier list also filters saved pages before display. The viewer distinguishes three kinds of aircraft.

- Recorded gate arrivals require a gate-in event within 90 minutes. A departure or a newer gate event supersedes the old one. Prior events only carry over between overlapping snapshots within that window. The normal 24-hour budget prevents day-old occupancy from carrying forward.
- Estimated gate positions require a registered aircraft with a scheduled and estimated departure, an available gate, and an expected gate-out within 15 minutes. Click the aircraft for its departure estimate.
- Taxiing flights use simulated routes and timing. The board provides status and gate information, without observed coordinates. Routes that cannot maintain separation remain searchable without a position.

The private FlightAware views at `/airport/?flights=snapshot` and `/airport/?flights=departures` use a dated board and never request ADS-B. Mismatched airline codes and unsupported aircraft stay searchable without a model. Keep these views private and separate unless the license permits broader use.

Provision `FLIGHTAWARE_API_KEY` and an independent random 256-bit `AUS_BOARD_ACCESS` value using Wrangler secret prompts. Keep both out of source, URLs and browser storage. The owner's local launcher attaches the latter as a bearer credential only to same-origin GET requests for `/api/aus-flights` from those two views. No FlightAware key is needed on the device.

HEAD checks configuration without a paid call. The `X-AUS-Flights` header returns `unconfigured` (503), `paused`, `private` or `enabled` (204). Public GET requests receive 403 when private. Authorized GET requests share a single Durable Object across regions and query strings. With `FLIGHTAWARE_DAILY_LIMIT` set to 1, one attempt for one KAUS page is allowed per rolling 24 hours. Successes are cached for that window. Failures count too. There is no scheduled refresh. This caps requests, not dollars. Set the limit to zero and redeploy to pause access.

## Free airport feeds

Auto is the default at `/airport/` and `/airport/?flights=live`. It checks positions first. An outage loads a labeled simulation and Activity shows the retry time. A valid empty report stays live, with an offer to open the simulation. The page never reloads by itself. When live positions return during the simulation, a notice offers them and polling stops. When live updates fail, the last aircraft stay with the time of their report, a notice offers the simulation after three minutes, and the aircraft are cleared after thirty. A failed connection is tried again after 30 seconds and as soon as the browser is back online. Choose Explore for continuous simulation or ADS-B only at `/airport/?flights=reports` for reports without automatic simulation. The two modes keep separate aircraft and bridge states. The Live ADS-B view starts each aircraft from its reported position. Between reports `airport/glide.js` carries it on by its reported heading, speed and climb, lands it when it is lined up with a runway and keeps it on the pavement when it is on the ground. The card gives the time of the report and says that movement since then is estimated. Visitors who ask for reduced motion see reported positions only. The view does not infer a gate or connect a bridge. Aircraft may be missing when their transponders are off, the callsign is ambiguous or the airline or aircraft type is unsupported. Primary and recorded positions are from [adsb.lol](https://www.adsb.lol/) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The filtered snapshot is available at `/api/aus-traffic`.

The backup for this personal project is [AvioADSB](https://avioadsb.org) under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). We filter reports to nearby airline flights and remove registrations and hex addresses. The two providers have independent budgets and caches. The fallback checks the network quota at startup each UTC day. It waits for reset if exhausted. The adsb.lol secret stays on requests to that provider only. Disabling the traffic feed also disables the backup. For commercial use, review [AvioADSB’s terms](https://avioadsb.org/terms) before enabling it.

About shows the KAUS weather observation and FAA status in all modes. The National Weather Service station API backs up the Aviation Weather Center. Both count toward the weather budget. Only AUS advisories trigger a banner. Weather adjusts cloud cover, visibility and windsocks while preserving the selected lighting. These views are for visualization only.

| Route | Refresh interval | Daily setting | Maximum |
| --- | --- | --- | --- |
| `/api/aus-traffic` | 1 to 3 minutes in Live ADS-B | TRAFFIC_DAILY_LIMIT | 480 |
| `/api/aus-traffic` backup | 15 minutes in Live ADS-B | AVIOADSB_DAILY_LIMIT | 96 |
| `/api/aus-weather` | 10 minutes | WEATHER_DAILY_LIMIT | 144 |
| `/api/aus-status` | 5 minutes | STATUS_DAILY_LIMIT | 288 |

Cloudflare outbound addresses share an anonymous quota with other customers. The optional Worker secret `ADSB_LOL_API_KEY` requests a dedicated quota. A stored secret alone does not verify access from Cloudflare. If the provider declines a request, check the sanitized reason in the traffic endpoint and confirm hosting support with the provider. Renew a [free anonymous key](https://www.adsb.lol/mmb) after 30 days with `npx wrangler secret put ADSB_LOL_API_KEY --name aus-live`. Enter the key only at the secret prompt. Keep the 480 daily ceiling. The key goes only to api.adsb.lol. There is no automatic renewal.

Positions refresh every minute while the day's requests are at least 20 behind an even pace, and every three minutes otherwise, so the daily limit lasts all day. Set a daily setting to zero or omit it to disable that feed. Each feed uses a separate shared Durable Object. It counts attempts before fetching, caches transient failures for five minutes and respects longer Retry-After delays. An aircraft provider access denial triggers a 24-hour cooldown. The browser stops polling when hidden. HEAD returns the configured state without upstream requests. Worker requests still count separately from upstream quotas. Run `node tools/check-feeds.mjs https://aus-live.aus-live.workers.dev` to check real feeds in a separate browser profile.

In ADS-B only mode during an outage, Activity offers an optional dated, airline-only sample. This is a filtered adsb.lol report under ODbL 1.0, available at `/airport/traffic-sample.json`. Opening it requires an explicit click and the viewer replaces it when fresh positions return. Run `node tools/check-auto.mjs` to verify recovery and `node tools/check-sample.mjs` with local Wrangler running on port 8795 to simulate an outage. Run `node tools/check-report-states.mjs` to verify the FAA banner and mobile selection with simulated data.

## Verification

Check the renderer badge at `/airport/`, orbit the scene, select an aircraft, and check `/plane/`. Verify the flight endpoint with `curl -I` before any live GET. Use `npx wrangler deployments list` to review published versions.

### Desktop rendering check

On a machine with WebGL and Chrome, run `node tools/check-cloudflare-viewer.mjs https://aus-live.aus-live.workers.dev`. Set `CHROME_PATH` if Chrome is installed outside the default macOS location. This checks the actual desktop renderer, all ten airport layers and a Southwest aircraft card.

Desktop browsers start with the full airport. Use `/airport/?quality=lite` for a lower-power view or `/airport/?intro=1` for the opening camera move. Touch devices start in the lighter mode. If WebGL fails, the viewer attempts recovery with a smaller scene, then software 3D. The badge shows the active renderer. Explore runs at normal speed without a playback toolbar. About lets you disable road traffic or turn on camera rotation separately.

To check frame pacing, run `node tools/check-frame-rate.mjs http://127.0.0.1:8787` against a local preview. It starts a separate Chrome test profile at 1400 × 750 with a 2× pixel ratio. Cars and aircraft run during the Roads, Orbit and Home samples. Once paused and settled, the scene should draw zero frames. The rendering limits are 60 FPS during interaction, 30 while following or drifting, 20 for regular traffic, 15 at long distance and 10 after a minute of inactivity or when unfocused. Actual rates depend on the GPU and display. Camera motion temporarily reduces rendering resolution on dense screens. The scene sharpens again 500 ms after movement stops.
