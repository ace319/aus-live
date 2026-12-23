# AUS Live on Cloudflare Workers

This branch serves the 3D airport, aircraft gallery and flight API from one Worker named `aus-live`. Static assets use Cloudflare's asset service. The site keeps the WebGL and software renderers, local Three.js files, aircraft selection and existing gate plan.

## Local checks

Use Node 24 and npm. Run `npm ci`, `npm test` and `npm run dev`. Visit the local address Wrangler prints. The tests use simulated responses and the default flight budget is zero.

## Deploy

Sign in with `npx wrangler login`, then run `npm run deploy`. The asset build creates a fresh `dist/` from a list of browser files. Do not publish the repository root. Deploying the Worker leaves existing Vercel deployments alone.

For Git deployments, connect the existing Worker under **Settings → Builds** to `ace319/aus-live`. Select `feature/cloudflare-workers` as the production branch until the change is merged. Use the repository root, build command `npm test && npm run build` and deploy command `npx wrangler deploy`. Keep other branch deployments disabled to prevent unreviewed code from running with production secrets. Once merged, switch the production branch deliberately.

Invite collaborators from the individual Worker's **Invite** menu. An Editor can deploy code. Admin also allows deletion of this Worker. People who can deploy code can use the Worker's secrets, so grant access only to trusted collaborators.

## Flight data

The viewer still uses a fixed parking plan. The server route is available separately at `/api/aus-flights`. The key belongs only in a Worker secret, never in the asset build, GitHub source, chat or a query string. Set it interactively with `npx wrangler secret put FLIGHTAWARE_API_KEY` if needed.

A HEAD request checks configuration without calling FlightAware. The `X-AUS-Flights` header returns `unconfigured` (503), `paused` (204) or `enabled` (204). This check does not test the key with the provider.

GET requests stay paused until a key exists and the owner approves a positive `FLIGHTAWARE_DAILY_LIMIT` in `wrangler.jsonc` and deploys the change. FlightAware can charge separately. The limit counts upstream attempts, not dollars. Every location uses the same SQLite Durable Object and a single page of KAUS results per refresh. The cache lasts five minutes for successful responses and one minute for failures. The daily cap resets at midnight UTC. No background polling runs. Set the limit to zero and redeploy to pause the endpoint.

## Verification

Check the renderer badge at `/airport/`, orbit the scene, select an aircraft, and check `/plane/`. Verify the flight endpoint with `curl -I` before any live GET. Use `npx wrangler deployments list` to review published versions.

### Desktop rendering check

On a machine with WebGL and Chrome, run `node tools/check-cloudflare-viewer.mjs https://aus-live.aus-live.workers.dev`. Set `CHROME_PATH` if Chrome is installed outside the default macOS location. This checks the actual desktop renderer, all ten airport layers and a Southwest aircraft card.

Desktop browsers start with the full airport. Use `/airport/?quality=lite` for a lower-power view or `/airport/?intro=1` for the opening camera move. Touch devices start in the lighter mode. If WebGL fails, the viewer attempts recovery with a smaller scene, then software 3D. The badge shows the active renderer. Animation is optional in About.
