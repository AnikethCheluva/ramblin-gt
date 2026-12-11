import { createServer } from 'node:http';
import { Server, matchMaker } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { guard, Lobbies, TEXT } from './lobbies.js';
import { CampusRoom, PROTOCOL_VERSION } from './room.js';
import { stats } from './stats.js';

const http = createServer();
const lobbies = new Lobbies({
  version: PROTOCOL_VERSION,
  create: (options) => matchMaker.createRoom('campus', options),
  close: (room) => matchMaker.getLocalRoomById(room.roomId)?.disconnect(),
});
stats.lobbies(() => lobbies.view);
guard(lobbies, (why) => stats.refuse(why));
const server = new Server({
  transport: new WebSocketTransport({ server: http, maxPayload: 4096 }),
  express(app) {
    // Out of data without any lobby is as it should be: a restart would only begin to count anew.
    app.get('/healthz', (_request, response) => { const ok = !!lobbies.list.length || lobbies.spent; response.status(ok ? 200 : 503).json({ ok }); });
    stats.routes(app);
  },
});
server.define('campus', CampusRoom);

// What every page asks, answered before the framework sees it: that costs several times as much, and a rush brings thousands.
const HEAD = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' };
const JOIN = '/matchmake/joinById/';
await server.listen(Number(process.env.PORT || 2567), '0.0.0.0');
const others = http.listeners('request');
http.removeAllListeners('request');
http.on('request', (request, response) => {
  const path = request.url.split('?')[0], why = request.method === 'POST' && path.startsWith(JOIN) && lobbies.closed(path.slice(JOIN.length));
  if (why) {   // the same answer as from the framework (lobbies.js, guard)
    stats.refuse(why);
    response.writeHead(503, { ...HEAD, 'Access-Control-Allow-Origin': request.headers.origin || '*', 'Access-Control-Allow-Credentials': 'true' }).end(JSON.stringify({ code: 503, error: TEXT[why] }));
    return;
  }
  if (request.method !== 'GET' || (path !== '/lobbies' && path !== '/session')) { for (const other of others) other.call(http, request, response); return; }
  if (path === '/lobbies') stats.open();
  const body = lobbies.answer(path);
  response.writeHead(200, { ...HEAD, 'Content-Length': body.length }).end(body);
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
  lobbies.check(sent / 1e6, stats.load());
  lobbies.adjust();
}, 5000);
await lobbies.adjust();
