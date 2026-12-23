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

## Status

The function and the check tool exist. The pages do not call them yet: wiring live flights into the 3D airport
is phase 4 in [ROADMAP.md](ROADMAP.md). The function has been checked with no key and with a wrong key (FlightAware
answers 401, which confirms the address and header). It has not yet been run with a working key.
