# Flight data and the FlightAware key

For Cloudflare Workers, use [the Worker secret and request budget instructions](CLOUDFLARE.md#flight-data). The instructions below cover Vercel and local development.

Flight status, gates and delays come from [FlightAware AeroAPI](https://flightaware.com/commercial/aeroapi/). It
needs a key, and **the key must never be in this repository.** The repository is public, and the pages run in the
visitor's browser, so a key written into any file here, or into page code, can be read by anyone and used on
someone else's bill.

The key lives in one of two places, never anywhere else:

- **On your own machine**, in a file called `.env` in the repository root. Git ignores it.
- **On the server that hosts the site**, as an environment variable. The function `api/aus-flights.js` reads it
  there and passes FlightAware's answer to the site. The browser never sees the key.

## If you hold the project's key

You are the only person who needs it. Put it into the host, not into chat:

1. If the site is not on Vercel yet, [DEPLOY.md](DEPLOY.md) walks through that first, including who should own
   the Vercel project when the key holder and the repository owner are different people.
2. In Vercel, open the project, then **Settings**, then **Environment Variables**.
3. Add a variable named `FLIGHTAWARE_API_KEY` with the key as its value, for Production and Preview, and mark it
   **Secret** so it cannot be read back.
4. Redeploy. `https://<your site>/api/aus-flights` should now return Austin's arrivals and departures as JSON.
   Without the key it answers "No FlightAware key is set on this server".

Do not paste the key into an issue, a pull request, a commit message, a screenshot, a Teams or Slack message, or an
AI assistant's chat. If it has been anywhere like that, create a new key in your FlightAware account and delete the
old one.

## If you are contributing and want live data locally

Use your own key rather than borrowing the project's: AeroAPI's personal tier includes a small amount of free use
each month, which is plenty for development.

1. Create an account at FlightAware and generate an AeroAPI key from your account page.
2. Copy `.env.example` to `.env` in the repository root and put your key after the equals sign:
   ```
   FLIGHTAWARE_API_KEY=your-key-here
   ```
3. Check it works: `node tools/check-flightaware.js`. It makes one query and prints how many flights it found.
   It never prints the key.
4. To run the function the way the site will, install the Vercel CLI and run `vercel dev` from the repository
   root. It reads `.env` and serves `http://localhost:3000/api/aus-flights`.

Before committing, `git status` should never list `.env`. If it does, stop and check `.gitignore`.

## What the function asks for, and what it costs

`api/aus-flights.js` asks FlightAware for one page of Austin's flights (`/airports/KAUS/flights`) and returns a
trimmed list: flight number, airline, aircraft type and registration, origin and destination, status, delays,
gates and times. The answer is cached for a minute, so FlightAware is asked far less often than the site is
visited. Search on the site filters that cached list; typing never calls FlightAware.

AeroAPI bills per query. Vercel keeps its cache separately in each of its regions, so the ceiling is one query a
minute for each region that has visitors, not one a minute in total. One region alone is about 1,440 queries a
day, which is beyond the free allowance. Before going live, set a usage alert or limit in your FlightAware
account, and decide whether the cache should be longer.

## Check the license before going public

AeroAPI's personal tier is licensed for personal and academic use. A public website may need a different tier.
Read FlightAware's current terms before pointing a public deployment at a personal key.

## Aircraft placement in the local traffic preview

The default simulation starts with 19 of 37 passenger gates occupied. The lineup is illustrative.
Select a parked passenger plane and choose **Depart Gate** to watch the bridge retract where fitted,
a tug push back the plane, and the aircraft taxi to runway 18L and take off. If another aircraft
is in the way, the tug waits for clearance. Use the aircraft card to skip a phase or the traffic
bar to change speed. A later simulated arrival returns to the vacant stand under a new flight ID. **About → Reset gates** restores the lineup.

Automatic departures start after 85 seconds of playback. The opening departure queue spaces launches
185 simulated seconds apart, subject to clearance. Arriving aircraft turn around for about 23 minutes.
The flight clock also controls other aircraft when you skip a phase. Turn them off in **About** to choose departures yourself. The **Summer preview** shows
British Airways BA186 (777 at Gate 2) and BA190 (A350 at Gate 3) together. These gate choices and
the demonstration timing are simulated.

The passenger gate options include the 19 brands in
[the AUS directory](https://www.flyaustin.com/aus-airport-airlines-flights), including seasonal airlines.
The airline menu uses [January–October 2026 passenger totals](https://austin.widen.net/view/pdf/y8hoqnhepd)
from page 14.

The simulation uses [recent gate observations](https://chockwise.com/airports/aus) to group
Delta toward the east end, Southwest in the middle and American, United and Alaska farther west.
[AUS shares gates between airlines](https://www.flyaustin.com/fly-aus-blog/connecting-airport-how-common-use-technology-keeps-aus-moving).
Search for an airline or use **Change airline** on the aircraft card at Gates 2, 3, 34 or 37
to switch the displayed carrier. Searching for **Gate 2** shows only the current occupant.

- [KL667](https://www.flightinformation.com/KL667-AMS-AUS) uses Gate 2 in the simulation.
  [BA191](https://www.flightinformation.com/BA191-LHR-AUS) and
  [LH468](https://www.flightinformation.com/LH468-FRA-AUS) share Gate 3.
- The airport reported Gate 6 for [Cayman Airways](https://www.flyaustin.com/news/aus-welcomes-cayman-airways-inaugural-nonstop-service-grand-cayman-launching-carriers-only)
  and Gate 37 for [Porter](https://www.flyaustin.com/fly-aus-blog/porter-airlines-touches-down-aus-bonjour-toronto-ontario-canada)
  at their inaugurals. These are examples of gate use.
- Gate 34 is an estimate for WestJet and Sun Country. The model uses all 36 mapped jet bridges.
  [Gate 13](https://www.flyaustin.com/concourse-m) serves bus boarding.

Changing a simulated aircraft leaves the recorded snapshot unchanged.

Choose **Gate snapshot** beside search to view recorded passenger gate activity.
The separate local traffic launcher reads the existing viewer's cached board on port 8000.
It never asks the viewer to refresh the board. The cache is held in memory and disappears when
the original viewer stops. The static site alone has no API. On a Worker, opening the snapshot
requests the same-origin board once and can consume a request if the server budget is enabled.

The timestamp uses Austin time. Gate occupancy is inferred from actual gate arrivals in the
90 minutes preceding the snapshot. Actual gate departures, even those still listed as scheduled,
clear earlier arrivals. A later event for the same registration supersedes a previous gate.
Flights without a matching operator, model, paint or usable stand are searchable as board-only results. A blank gate
does not establish that the physical stand was empty.
Cargo and private aircraft remain simulated. The snapshot stays still.

Choose **Schedule replay** beside search to simulate scheduled flights from the
same board. The replay uses the earliest upcoming departure per gate within six hours, preferring
estimated times to scheduled times. It skips cancelled, diverted, already departed and unsupported
flights. The replay starts up to 20 seconds before the first eligible departure. The clock can
jump to the next departure. Aircraft movements and waits for clearance are simulated.
