# Shared campus multiplayer

The Node server hosts one public campus session for up to 40 simultaneous players. Its session and chat are held in memory, so a server restart disconnects players and clears chat history. Clients reconnect automatically when possible and join the new session after a restart.

Chat safety lives in `moderation.js` (word lists and text rules) and in `SAFETY` in `room.js` (limits). Strong swearing becomes stars, everyday swearing stays; slurs and self-harm taunts are refused, and three within 10 minutes mute the sender for 5 minutes. Links, e-mail addresses, phone numbers and student IDs are hidden. Players can send 6 messages in 10 seconds and cannot repeat the same message for 10 seconds. Names with any of these, or that pretend to be staff, are refused. Reports from three different browsers within 10 minutes mute a player for 10 minutes. Each report is printed to the server log as `[report]` with the player's name and last three messages. Mutes follow a random id that the browser keeps, so a page refresh does not lift them, but clearing site data does. A server restart clears all of them.

Parties live in `party.js`: up to everyone online can play a minigame together. The server keeps who is in, who hosts and whether a round is on, and passes number-only messages between members; the games run in the players' browsers. In a live game (Nav vs Willage) the host's browser runs the world, so when the host leaves, loses the connection or is silent for 4 seconds, the server makes another player the host. A round ends when everyone has finished or when the host ends it; a race also ends 2 minutes after the first finisher. Passengers are players whose mode is `ride:<driver>:<seat>`; the server refuses a seat that is taken or does not exist (`SEATS` in `room.js`).

Run `npm ci`, `npm run server`, and `npm run serve` for local development. The server listens on `PORT`, defaulting to 2567, and the development frontend connects to localhost automatically.

For a deployed frontend, set the build environment variable `MULTIPLAYER_SERVER` to the HTTPS origin of the Render web service. Render should run `npm ci --omit=dev` to install and `npm run server` to start, with `/healthz` as the health check. Run one instance so all users join the same campus. Deploying or restarting the service interrupts active sessions.

Run `npm test` for unit and protocol checks. Run `npm run test:e2e` with Playwright Chromium installed, or set `CHROME` to a compatible Chromium executable. The browser test uses ports 28674 and 5192. The load and rendering benchmarks in `benchmarks/` use local test servers and should be run separately from other graphics or load tests.

For a mobile and network-delay browser check, run `TEST_MOBILE=1 TEST_LATENCY=1 npm run test:e2e`. The latency option delays WebSocket frames by 40–60 ms in each direction. It does not emulate packet loss.

`node benchmarks/load.mjs` runs 40 local clients for 30 seconds by default. Set `DURATION_SECONDS=1800` for the 30-minute soak. `node benchmarks/render.mjs` runs three five-minute rendering samples each for one, four, and forty players. `node benchmarks/playthrough.mjs` runs four local browser clients, including one with touch controls, for 20 minutes. Set `CHROME` to the browser executable for the rendering and playthrough checks.
