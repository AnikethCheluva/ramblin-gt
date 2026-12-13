# Shared campus multiplayer

One Node process holds one world, and everybody in multiplayer is in it: the same campus, chat, parties, time of day and count. Everything is held in memory, so a server restart disconnects players and clears chat history. The pages come back by themselves, spread over half a minute. A page offers two ways to play, Multiplayer and Single player (`src/modules/session.js`); there is nothing to choose between.

## Who gets in

`door.js` decides who may come in. Nobody new is let in when the world is full, when the server has had too much to do for ten seconds (until it has been calm for a minute), or when the data allowance is used up. The page then says "full", plays on in single player and shows a small "Multiplayer has room" later. Those who are already in stay in. A hidden tab loses its seat after 10 minutes. `GET /lobbies` answers `{ open, lobbies: [the world] }`, and `GET /session` says the same in the form that older pages read. A request with a body over 4 kB is cut off.

The defaults are for Render's free plan: 0.1 CPU, 512 MB of memory and 5 GB of outbound data a month, which all services of the account share. When that data is used up, Render stops all of them until the next month. A bigger plan needs only other numbers in the service's environment:

| Variable | Default | What |
|---|---|---|
| `MAX_PLAYERS` | 100 | Players in the world (250 at most) |
| `DATA_MB` | 1000 | Megabytes this process may send. A tenth of it comes back each day, never more than the whole. At 120 % the world closes too, and it opens again about a day later |
| `CPU_MS` | 4200 | Milliseconds of processor time in a minute before it counts as overloaded. 0.1 CPU is 6000; for 1 CPU set 42000 |
| `LAG_MS` | 250 | Milliseconds by which the event loop runs late before it counts as overloaded. Only while the server uses 60 % of `CPU_MS` or more: a late but idle server has a busy neighbour, and turning players away would not help |
| `JOINS_PER_SECOND`, `JOINS_BURST` | 3, 10 | How fast players are let in, and how many at once after a quiet moment |
| `ADDRESS_PER_SECOND` | 100 | Requests from one address in a second; twenty times as many at once. A whole campus can share one address, so do not go lower |
| `MAX_SOCKETS` | 4000 | Open connections of all kinds |

The process forgets how much it has sent when it restarts or sleeps, and it counts what it hands to the network, without encryption and packet headers. With small messages those can be as much again. So look at the data used this month in Render's dashboard now and then, and lower `DATA_MB` when there is little left. `/stats` shows the count, and "data" among the refused joins means that the allowance is used up. Before a day with many players, read what is left of the month and set `DATA_MB` to that, less a reserve: with 100 players the default lasts about two hours.

## What it costs

Measured with `tools/load.mjs` on a busy M1 Pro, with all players in the one world. The bots walk or drive 70 % of the time. "Mixed": half of them stand within 40 m of each other and half are all over campus. "Crowd": all within 50 m. `--cpu 50` gives the server 50 ms of processor time a second. Instructions say more than milliseconds, which depend on how busy the Mac is.

| Players | Sent, mixed | Sent, crowd | Processor, mixed | Event loop late with `--cpu 50`, mixed / crowd (median) |
|---|---|---|---|---|
| 40 | 31 kB/s | 44 kB/s | 95 M instructions/s | 1 / 5 ms |
| 60 | 59 kB/s | 88 kB/s | 121 M | 2 / 4 ms |
| 80 | 95 kB/s | 148 kB/s | 121 M | 1 / 26 ms |
| 100 | 110 kB/s | 195 kB/s | 128 M | 7 / 8 ms |
| 120 | 95 kB/s | 284 kB/s | 132 M | 47 / 4 ms |
| 150 | 124 kB/s | 252 kB/s | 140 M | 96 / 83 ms |

The Mac was so busy that the bots of the larger runs sent fewer poses than they should; with all of them, 100 players get about 140 kB/s mixed and 240 in a crowd.

- With 100 in, a player costs about 5 MB an hour, 8 MB when all stand together. With 40 in it is 3 MB. So the default allowance is 120 to 350 player-hours. That and the processor are why the world ends at 100.
- In a crowd each player gets the 12 nearest who move at the full rate (10 times a second), the next 18 five times, and everybody else within 60 m 3 times. Farther away it is every 2 seconds.
- One visit costs the newcomer 13 kB and all others together 17 kB when 100 are in.
- A live party game (Nav vs Willage) costs each member about 5 MB an hour.
- 96 players in 12 parties that keep changing teams and rounds get 65 kB/s of party lists in all: a change goes at once only to the party it is about, to the others every 5 s.
- A page from before the compact stream costs about 55 MB an hour. They are gone after a reload.
- The server killed with 60 players: all are back 33 s after it.
- Twenty connections that send rubbish are cut off; those who play beside them notice nothing.

`/stats` shows who plays, who was refused and why, the data and the processor since the last start, one line for multiplayer and one for single player. It keeps no names and no addresses. The server forgets its numbers when it restarts; `node tools/stats.mjs`, run weekly, keeps the `[stats]` lines of Render's log in a CSV and sums them up by day. The pages may use 100 kB a minute, so that nobody can use up the data with them; beyond that they answer 503.

`wire.js` describes the stream of poses, `stream.js` decides who hears of whom and how often.

## More players

Numbers for the service's environment. The processor and memory columns are what Render's plan should have; the data column is for players who are half together and half apart, twice to three times as much when all stand in one place.

| Players at once | `LOBBY_COUNT` x `LOBBY_SIZE` | `DATA_MB` | `CPU_MS` | `JOINS_PER_SECOND`, `JOINS_BURST` | `ADDRESS_PER_SECOND`, `MAX_SOCKETS` | Processor, memory | Data an hour |
|---|---|---|---|---|---|---|---|
| 100 | 1 x 100 | 1000 | 4200 | 3, 10 | 100, 4000 | 0.1 CPU (tight), 512 MB | 0.3 to 0.7 GB |
| 300 | 3 x 100 | what you pay for | 21000 | 10, 50 | 300, 6000 | 0.5 CPU, 512 MB | 1.2 to 2.4 GB |
| 1,000 | 10 x 100 | what you pay for | 42000 | 20, 100 | 1000, 15000 | 1 CPU, 2 GB | 4 to 8 GB |

On the free plan the data ends first: 100 players for one hour are more than a tenth of the month. A room holds 250 at most, because the stream numbers its players with one byte. 100 players in one room used 42 to 62 ms of processor time a second on an M1 Pro, 240 used 73 to 112 ms, 1,000 in ten rooms 122 ms while that Mac was too busy to play them all properly: take the last line as an estimate and test it on the bigger plan before you rely on it.

Beyond one process (several thousand players, or a machine that may fail) each room has to live in one of several processes, and something in front has to send a page to the right one. Colyseus can do that with Redis as the shared register (`@colyseus/redis-driver`, `@colyseus/redis-presence`) and a public address per process; the limits of `lobbies.js`, the mutes and the counts of `stats.js`, which are in memory now, would have to move to Redis too. Nothing of that is prepared here.

## What a stranger can do

- **Requests.** Only the paths that the page uses are answered, a body ends at 4 kB, a request has 15 s, an address has `ADDRESS_PER_SECOND`. Beyond that the answer is 429, which the page treats like a server that is away. Two headers that could end the process (`Host`, `X-Forwarded-Proto`) never reach the framework.
- **Sockets.** One opens only for a seat that was given out. A message has 4 kB at most, a player 300 messages and on average 20 kB a second; who sends more, or something that cannot be read, is cut off. A page that does not answer pings is gone after 9 s, one that reads so slowly that 256 kB wait for it within 10 s. A seat without a first pose is free again after 60 s.
- **Content.** Poses, looks, names, vehicles, seats and party messages are checked for type, length and range; what does not fit is dropped. A pose further away than anything flies is shown as a jump.
- **Errors.** One in a room stays in it. A room with more than 100 errors in a minute closes, and a new one opens within 5 s. The log gets 30 lines a minute of them at most, without names.
- **The end.** At SIGTERM and after an error nobody caught, the pages are told (close code 4001) and come back by themselves within 3 to 30 s; the process is gone after 5 s at the latest.
- **Not stopped:** somebody on one address can take many seats, one after the other. A limit of seats per address would shut out a campus.

`test/harden.test.js` tries these. 30 minutes with 3,092 joins, many of them vanishing without a word, deaf and slow readers, and eight that sent rubbish all the time: the heap stayed between 19.6 and 21.0 MB, the process under 100 MB, and afterwards every list was empty.

## The rest

Chat safety lives in `moderation.js` (word lists and text rules) and in `SAFETY` in `room.js` (limits). Strong swearing becomes stars, everyday swearing stays; slurs and self-harm taunts are refused, and three within 10 minutes mute the sender for 5 minutes. Words that are a slur in one sentence and harmless in the next only become stars. Links, e-mail addresses, phone numbers and student IDs are hidden. Before you add a word, run it against the names and sentences in `test/moderation.test.js`. Players can send 6 messages in 10 seconds and cannot repeat the same message for 10 seconds. Names with any of these, or that pretend to be staff, are refused, and so is a new name while the player is muted. Reports from three different browsers within 10 minutes mute a player for 10 minutes. Each report is printed to the server log as `[report]` with the player's name and last three messages. Mutes follow a random id that the browser keeps, so a page refresh does not lift them, but clearing site data does. A server restart clears all of them. A connection that sends more than 300 messages in a second is cut off.

Parties live in `party.js`: up to everyone online can play a minigame together. The server keeps who is in, who hosts and whether a round is on, and passes number-only messages between members, with a limit on their size times the number of those who get them; the games run in the players' browsers. In a live game (Nav vs Willage) the host's browser runs the world, so when the host leaves, loses the connection or is silent for 4 seconds, the server makes another player the host. Someone who quits a live round can join it again. A player can send one invitation to everyone every 20 seconds, whatever party it is for. An invitation to one player goes only to that player: one to the same player in 20 seconds and six in a minute from a browser, none to a player who is offline or in a party, and the sender is told why (`party:no`). One to a player who muted the sender is dropped, but looks sent and counts, so the mute stays secret. A round ends when everyone has finished or when the host ends it; a race also ends 2 minutes after the first finisher. A member without a connection at the start of a round waits for the next one, or joins a live one when the connection is back. Passengers are players whose mode is `ride:<driver>:<seat>`; the server refuses a seat that is taken or does not exist (`SEATS` in `room.js`).

Run `npm ci`, `npm run server`, and `npm run serve` for local development. The server listens on `PORT`, defaulting to 2567, and the development frontend connects to localhost automatically.

For a deployed frontend, set the build environment variable `MULTIPLAYER_SERVER` to the HTTPS origin of the Render web service. Render should run `npm ci --omit=dev` to install and `npm run server` to start, with `/healthz` as the health check. Run one instance: the world lives in one process. Deploying or restarting the service interrupts active sessions. Deploy the server before the page. Either works with the older other, but the new page saves most of the data only on the new server.

Run `npm test` for unit and protocol checks. Run `npm run test:e2e` with Playwright Chromium installed, or set `CHROME` to a compatible Chromium executable. The browser test uses ports 28674 and 5192.

`node tools/load.mjs --players 80` starts a server of its own and fills it with bots; `--test rush`, `asks`, `joins`, `restart`, `garbage` and `party` try single dangers. The head of the file lists the options. It refuses every address that is not this machine. Never load-test the live server.

For a mobile and network-delay browser check, run `TEST_MOBILE=1 TEST_LATENCY=1 npm run test:e2e`. The latency option delays WebSocket frames by 40–60 ms in each direction. It does not emulate packet loss.

`JOINS_BURST=100 node benchmarks/render.mjs` runs three five-minute rendering samples each for one, four, and forty players. `node benchmarks/playthrough.mjs` runs four local browser clients, including one with touch controls, for 20 minutes. Set `CHROME` to the browser executable for the rendering and playthrough checks. Run them apart from other graphics or load tests.
