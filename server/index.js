import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Server, matchMaker } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { Door, guard, LIMITS, TEXT } from './door.js';
import { createFlights } from './flights.js';
import { CampusRoom, PROTOCOL_VERSION } from './room.js';
import { stats } from './stats.js';
import { addressOf, ASKS, SOCKETS, Turns } from './turns.js';

// One bad request, or one promise that nobody waits for, is no reason to throw everybody out. (Colyseus ends the server after an
// uncaught exception, and at SIGTERM: it closes the world, and the pages come back spread over half a minute.)
process.on('unhandledRejection', (error) => logger.error(error?.stack || error));
for (const why of ['uncaughtException', 'SIGTERM', 'SIGINT']) process.once(why, () => setTimeout(() => process.exit(1), 5000).unref());   // it waits for pages that do not answer
let lines = 0;   // strangers cause most errors: no more than 30 lines a minute of them
setInterval(() => { lines = 0; }, 60000).unref();
const few = (text) => { if (lines++ < 30) console.error(String(text).split('\n').slice(0, 4).join(' | ')); };
const logger = { debug() {}, trace() {}, info: console.info, warn: few, error: few };

// A request has 10 s to say what it wants and 15 s to finish. A connection stays open for the next one longer than Render's front
// door keeps it: if this side closed first, a request on its way would be lost.
const http = createServer({ headersTimeout: 10000, requestTimeout: 15000, connectionsCheckingInterval: 5000, keepAliveTimeout: 120000 });
http.maxConnections = SOCKETS;
const door = new Door({
  version: PROTOCOL_VERSION,
  create: (options) => matchMaker.createRoom('campus', options),
  close: (room) => matchMaker.getLocalRoomById(room.roomId)?.disconnect(),
  alive: (room) => !!matchMaker.getLocalRoomById(room.roomId),
});
stats.door(() => ({ max: LIMITS.players, mb: LIMITS.mb, shut: door.shut || (door.free ? null : 'full') }));
guard(door, (why) => stats.refuse(why));
const server = new Server({
  transport: new WebSocketTransport({ server: http, maxPayload: 4096 }),
  logger,
  express(app) {
    // Out of data and closed is as it should be: a restart would only begin to count anew.
    app.get('/healthz', (_request, response) => { const ok = !!door.room || door.spent; response.status(ok ? 200 : 503).json({ ok }); });
    stats.routes(app);
  },
});
server.define('campus', CampusRoom);

// What every page asks, answered before the framework sees it: that costs several times as much, and a rush brings thousands.
const HEAD = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' };
const JOIN = '/matchmake/joinById/', BODY = 4096;   // bytes in a request; a join has about 120
await server.listen(Number(process.env.PORT || 2567), '0.0.0.0');
const asks = new Turns(ASKS, ASKS * 20);
const COST = { '/stats': 200, '/stats.json': 200, '/flights': 10 };   // turns: these pages are big, and 60,000 of them would use up the data
const flights = createFlights({ state: process.env.FLIGHTS_STATE || join(tmpdir(), 'ramblin-flights.json') });   // the aircraft at the airport (server/flights.js)
const JOINS = /^\/matchmake\/(?:joinById|reconnect)\/[\w-]{1,32}$/, OTHERS = new Set(['/healthz', '/stats', '/stats.json', '/']);
const others = http.listeners('request');
http.removeAllListeners('request');
http.on('request', (request, response) => {
  // The framework reads a body of any size into memory. push: each piece as node hands it over, announced or not.
  const { push } = request;
  let size = 0;
  request.push = (piece) => { if (piece && (size += piece.length) > BODY) { request.socket.destroy(); return false; } return push.call(request, piece); };
  const path = request.url.split('?')[0], post = request.method === 'POST', join = JOINS.test(path);
  const refuse = (code, error) => response.writeHead(code, { ...HEAD, 'Access-Control-Allow-Origin': request.headers.origin || '*', 'Access-Control-Allow-Credentials': 'true' }).end(JSON.stringify({ code, error }));
  if (!asks.take(addressOf(request), COST[path])) return refuse(429, 'Too many requests. Try again in a minute.');
  if (post && path === '/solo') { stats.solo(); return response.writeHead(204, HEAD).end(); }
  if (request.method === 'GET' && path === '/flights') {
    return flights.answer().then((body) => response.writeHead(200, { ...HEAD, 'Content-Encoding': 'gzip', 'Content-Length': body.length }).end(body));
  }
  if (request.method === 'GET' && (path === '/lobbies' || path === '/session')) {
    if (path === '/lobbies') stats.open();
    const body = door.answer(path);
    return response.writeHead(200, { ...HEAD, 'Content-Length': body.length }).end(body);
  }
  if (!(join ? post || request.method === 'OPTIONS' : OTHERS.has(path))) return refuse(404, 'Nothing here.');
  const why = post && path.startsWith(JOIN) && door.closed(path.slice(JOIN.length));
  if (why) { stats.refuse(why); return refuse(503, TEXT[why]); }   // the same answer as from the framework (door.js, guard)
  request.headers.host = 'server';   // the framework makes an address of these two, and one that is none ended the process
  delete request.headers['x-forwarded-proto'];
  for (const other of others) other.call(http, request, response);
});

// The same for sockets: only for a seat that was given out. A page that comes back (reconnectionToken) always gets its answer.
const upgrades = http.listeners('upgrade');
http.removeAllListeners('upgrade');
http.on('upgrade', (request, socket, head) => {
  const [path, query] = request.url.split('?'), ask = new URLSearchParams(query), id = /^\/[\w-]{1,32}\/([\w-]{1,32})$/.exec(path)?.[1];
  const seat = id && (ask.has('reconnectionToken') || door.room?.roomId === id && matchMaker.getLocalRoomById(id)?.hasReservedSeat(ask.get('sessionId')));
  if (!seat || !asks.take(addressOf(request))) { socket.on('error', () => {}); socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n', () => socket.destroy()); return; }
  for (const upgrade of upgrades) upgrade.call(http, request, socket, head);
});

// Everything that leaves this process, counted at the sockets.
const sockets = new Set();
let closed = 0, sent = 0;
http.on('connection', (socket) => { sockets.add(socket); socket.once('close', () => { sockets.delete(socket); closed += socket.bytesWritten; }); });
setInterval(() => {
  let all = closed;
  for (const socket of sockets) all += socket.bytesWritten;
  stats.sent(all - sent);
  sent = all;
  door.check(sent / 1e6, stats.load());
  door.open();
}, 5000);
await door.open();
