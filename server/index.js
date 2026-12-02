import { Server, matchMaker } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { CampusRoom, CREATION_KEY } from './room.js';

let campusRoomId = null;
const server = new Server({
  transport: new WebSocketTransport({ maxPayload: 4096 }),
  express(app) {
    app.get('/healthz', (_request, response) => response.status(campusRoomId ? 200 : 503).json({ ok: !!campusRoomId }));
    app.get('/session', (_request, response) => {
      response.set('Access-Control-Allow-Origin', '*');
      response.set('Cache-Control', 'no-store');
      response.status(campusRoomId ? 200 : 503).json({ roomId: campusRoomId });
    });
  },
});
server.define('campus', CampusRoom);
await server.listen(Number(process.env.PORT || 2567), '0.0.0.0');

campusRoomId = (await matchMaker.createRoom('campus', { creationKey: CREATION_KEY })).roomId;
