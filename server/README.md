# Shared campus multiplayer

The Node server hosts one public campus session for up to 40 simultaneous players. Its session and chat are held in memory, so a server restart disconnects players and clears chat history. Clients reconnect automatically when possible and join the new session after a restart.

Run `npm ci`, `npm run server`, and `npm run serve` for local development. The server listens on `PORT`, defaulting to 2567, and the development frontend connects to localhost automatically.

For a deployed frontend, set the build environment variable `MULTIPLAYER_SERVER` to the HTTPS origin of the Render web service. Render should run `npm ci --omit=dev` to install and `npm run server` to start, with `/healthz` as the health check. Run one instance so all users join the same campus. Deploying or restarting the service interrupts active sessions.

Run `npm test` for unit and protocol checks. Run `npm run test:e2e` with Playwright Chromium installed, or set `CHROME` to a compatible Chromium executable. The browser test uses ports 28674 and 5192. The load and rendering benchmarks in `benchmarks/` use local test servers and should be run separately from other graphics or load tests.
