# AUS Live: roadmap

A website that shows Austin-Bergstrom airport as a game-quality 3D world, with real aircraft moving where the
real ones are, a search that finds your flight, and a read on security wait times.

## The bar

Two references set it:

- **The world**: Bike Around NYC (bikearoundnyc.com). Every building modeled and textured, real streets, trees,
  cars, cloud and haze, running in a browser on three.js. Built from public map data by many narrow agents.
- **The aircraft and the light**: the private charter film. A photoreal white jet at golden hour over cloud, warm low
  sun, quiet white type with one serif italic word per headline.

Anything that reads as a diagram, a toy, or a flat photo with boxes on it is below the bar.

## What the finished site does

1. Opens with one camera move: down through cloud to the airport at golden hour.
2. Shows the whole airport from above, with every aircraft where it really is: on approach, on the runway,
   taxiing, at a gate.
3. Search by flight number, city or gate. Picking a flight flies the camera alongside that aircraft and opens its
   card: status, scheduled and estimated times, gate, delay.
4. Shows the security wait at each checkpoint, with its source and when it was last updated.
5. Works on a phone, at a lower detail setting.

## How it gets built

The Manhattan recipe, applied to one airport:

- **Real layout from public data.** OpenStreetMap already gives both runways, 174 taxiway segments, the terminal
  outline, 37 gates, jet bridges, parking stands and about 240 buildings (pulled and converted in `archive/first-mock/`).
- **Detail modeled in code.** Public data has outlines, not facades. The terminal's glass, the jet bridges, runway
  markings, lights, vehicles and aircraft are each modeled by hand in code, the way the 737 in `plane/` is.
- **Many narrow jobs.** Each piece below is one agent's whole job, with a written target and a screenshot check.
- **A tester the agents build.** A script that flies a fixed set of camera paths, takes screenshots, and measures
  frame rate and load time, so every change is checked the same way.

Stack: three.js with Vite, TypeScript, WebGPU where the browser has it and WebGL where it does not. The repo
lives on GitHub and deploys to Vercel, because the flight data key has to sit on a server.

## Phases

Each phase ends with something that can be opened and judged against the bar before the next one starts.

### Phase 0. One aircraft (done, in `plane/`)
A Boeing 737-800 modeled in code and measured against a side-on photograph of the real aircraft, in golden-hour
light, on the ground and in flight, in Delta's livery and an invented one. It becomes the model every 737 in the
scene uses.

### Phase 1. One slice of the airport at full fidelity
Status: done as a first pass, in `airport/`. Every piece lines up with the aerial photograph when a straight-down
render is laid over it, the jet bridges meet each aircraft's door, and the scene opens with a descent through the
evening haze. Checked: the overlay, eight camera views, and close-ups at four docked doors. Not checked: every
piece from every angle, and phones. The whole view costs about 400 draw calls and 1.3 million triangles on a
laptop; the aircraft are merged per material to keep that down.

The east end of the terminal with gates 1 to 12, the north end of runway 18L, and the 737 from phase 0.
About 8 to 10 jobs:

| Job | What it makes |
| --- | --- |
| Ground | Concrete and asphalt with joints, cracks, tire marks and oil stains; grass between |
| Runway | Threshold bars, numbers, centerline, touchdown zone marks, edge and approach lights |
| Taxiways and apron | Yellow centerlines, hold lines, stand markings, gate numbers painted on the ground |
| Terminal shell | The real outline raised into walls, glass curtain wall, roof, and roof equipment |
| Jet bridges | Rotunda, tunnel, cab and wheels, docked to the aircraft door |
| Ground vehicles | Tug, baggage carts, belt loader, fuel truck, parked at a stand |
| Sky and light | Golden-hour sun, cloud, haze, soft shadows, reflections on paint and glass |
| Camera | The opening move, the wide view, and the fly-alongside view |
| Tester | Fixed camera paths, screenshots, frame rate and load time |
| Assembly | Puts the pieces in one scene and keeps it fast |

### Phase 2. The whole airport
Status: done as a first pass, in `airport/`. Built on the phase 1 method by one builder per piece: ground, runways,
markings, terminal, jet bridges, vehicles, airside buildings, landside, and the horizon. Every piece was reviewed
in eye-level views and most against the aerial photograph; two went back for a second pass. The whole field
builds in about 10 seconds; the wide view draws about 2,100 times a frame with about 7 million triangles, which is
fine on a laptop and too heavy for phones (phase 6).

Known shortfalls: hangar roofs are gables, not arches; some cargo and fire station walls are not matched to
photographs; trees are clusters, not individual species; airside and landside buildings sit slightly over their
draw call budget; traffic pops at the ends of its routes; the far horizon is painted ground with no houses beyond
about 3 km; three west gates have jet bridges a little steeper than the 1 in 12 limit.

### Phase 3. The fleet
The airport publishes its own fleet mix. These are the shares of scheduled aircraft in October 2026, from the
Aviation Activity Report (pages 12 and 13):

| Passenger aircraft | Share | Cargo aircraft | Share |
| --- | --- | --- | --- |
| 737-800 | 22.6% | 767-300 | 41.9% |
| 737 MAX 8 | 21.5% | Cessna 208 Caravan | 32.2% |
| 737-700 | 14.1% | 737-800 freighter | 18.4% |
| E175 | 9.1% | 737-400 | 3.3% |
| A319 | 7.9% | 757-200 | 2.1% |
| A321 | 6.4% | Other (A300-600, 767-200, Cessna 408) | 2.1% |
| A320 | 5.1% | | |
| 737-900 | 4.8% | | |
| 737 MAX 9 | 3.1% | | |
| A220-300 | 2.6% | | |
| Other (A220-100, A350, 777-200, 787-8, 787-9, CRJ-700, CRJ-900, E170, E195-E2) | 2.8% | | |

By shape, that is: 737 family 66.1%, A320 family 19.4%, E175 9.1%, A220 2.6%, everything else 2.8%.

Status: built. All 18 aircraft below are in `plane/`, each measured from photographs of the real aircraft and
checked against them. Open `plane/index.html` to see them parked together; click a name to see one alone.

| Aircraft | Livery | Share at Austin | Measured from |
| --- | --- | --- | --- |
| Boeing 737-700 | Southwest | 14.1% of passenger flights | The 737-800, shortened |
| Boeing 737-800 | Delta, Southwest | 22.6% | A side-on photo |
| Boeing 737 MAX 8 | Southwest | 21.5% | The 737-800, with published engine figures |
| Boeing 737-900 | Delta | 4.8% | The 737-800, lengthened |
| Boeing 737 MAX 9 | Invented | 3.1% | The MAX 8, lengthened |
| Airbus A319 | American, Delta | 7.9% | The A320, shortened |
| Airbus A320 | American, Delta | 5.1% | A side-on photo and a plan view |
| Airbus A321 | American, Delta | 6.4% | The A320, lengthened |
| Airbus A220-300 | Delta | 2.6% | Photos and Airbus's planning document |
| Embraer E175 | Delta Connection | 9.1% | A side-on photo and Embraer's planning document |
| Bombardier CRJ-700 | American Eagle | Under 2.8% | A photo and Bombardier's planning manual |
| Bombardier CRJ-900 | American Eagle | Under 2.8% | The CRJ-700, lengthened |
| Gulfstream G550 | Private | Private flying, about 16% of movements | A photo and a three-view drawing |
| Cessna 208B Caravan | FedEx Feeder | 32.2% of cargo flights | A side-on photo and a three-view drawing |
| Boeing 767-300 freighter | Prime Air | 41.9% of cargo flights | Photos, fitted with a camera model |
| Boeing 777-200ER | KLM | Amsterdam, 3 a week | A photo, fitted with a camera model |
| Boeing 787-9 | Lufthansa | Frankfurt, 3 to 5 a week | Two photos |
| Airbus A350-1000 | British Airways | London, daily | Two photos |

Every type also has an invented livery. Registrations are invented.

Known shortfalls across the fleet:
- Engines other than the 737's use the 737's cowl shape, scaled. Pylons are plain boxes.
- Titles use similar typefaces, not each airline's own lettering. Logos are simplified.
- Doors are the same on both sides. Several real aircraft differ left to right.
- Bodies are ovals. The E175's double-bubble shape and the Caravan's flat sides are approximated.
- The lengthened and shortened variants were not measured themselves.
- Nothing moves except fan blades and the Caravan's propeller. Wings do not flex in flight.
- Not built: 757-200 and A300-600 freighters (about 2% of cargo each), the A330-900 (Delta to Paris from March
  2027), the E195-E2 (Porter), and Southwest's heart on the belly.

How to add another: `plane/HOWTO.md`. One spec per aircraft in `plane/types/`, built by `plane/aircraft.js`.

Sources: the airport's Aviation Activity Report for October 2026 (flyaustin.com/activity-reports) for the fleet
mix and airline shares, and its December 2026 Air Service Snapshot for the long-haul routes. The fleet mix
tables were read directly from the report. Which airline flies which type is mostly inferred from each airline's
fleet, not stated by the airport.

### Phase 4. Live data
- **Positions**: an open ADS-B feed, polled on the server every few seconds within about 15 miles of the airport.
  The browser moves each aircraft smoothly between updates. The plan for this, with live weather and FAA delays,
  is in [LIVE-DATA-PLAN.md](LIVE-DATA-PLAN.md).
- **Status**: FlightAware AeroAPI on the free personal tier (about $5 of usage a month, personal use only). The
  airport's arrivals and departures board is fetched once a minute on the server and cached, so search costs
  nothing per keystroke.
- **Matching**: a position is tied to a flight by its callsign, and its aircraft type picks the model.
- **Ground movement**: positions on the ground can be patchy, so an aircraft with no position sits at the gate
  its status names, and taxi routes follow the real taxiway network.

### Phase 5. Search, flight card, security
Status: the interface is built, in `airport/ui.js`: search over the aircraft and places in the model, an
aircraft card, hover tags, a map of the field, labels on places and gates, a loading screen and a phone layout.
The card's flight status, search by flight number and the security wait are waiting on live data (phase 4).

The search box, the flight card and the fly-alongside camera from the mock, restyled to the quiet type of the
film. Security wait times go in last because no public feed for Austin has been found. The first step is asking
the Austin Department of Aviation. The fallback is a typical wait for the hour, labeled as an estimate.

### Phase 6. Speed and phones
Detail levels by distance, instancing for repeated objects, compressed textures, a loading sequence that shows
the opening move while the rest arrives, and Low, Standard and High settings. Targets: under 20 seconds to
interactive on a laptop, and a steady frame rate on a recent phone at Low.

### Phase 7. Launch
Public repo (done), deploy (the steps are in [DEPLOY.md](DEPLOY.md); nobody has run them yet), attribution for the
map data, a note on what is live and what is estimated.

## What is not known yet

- **Cost and time.** The Manhattan build's own accounts give no cost or duration. Phase 1 is the measurement:
  what it costs sets the estimate for the rest.
- **Security wait data.** May not exist as a feed.
- **Ground positions.** One test, on December 24, 2026, saw 9 of 13 nearby aircraft on the ground at Austin with
  positions under a second old. Aircraft parked with their transponders off do not appear, and how complete the
  feeds are across a whole day has not been tested.
- **License texts.** FlightAware's and the ADS-B feed's terms have been summarized, not read in full.
- **Phone performance.** Unknown until phase 1 exists.

## Where things are

- `plane/`: the aircraft. `plane/HOWTO.md` is how to add one.
- `airport/`: the airport slice. `airport/HOWTO.md` is how to build a piece.
- `archive/first-mock/`: the first prototype. Its look was abandoned. Its map data code, search and flight card
  carry over.
