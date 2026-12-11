// What a stranger can do to the server: nothing but be refused. A real server process, spoken to over bare sockets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import net from 'node:net';
import { Client } from '@colyseus/sdk';
import { requireFreePorts } from './ports.js';
import { leaps, PROTOCOL_VERSION } from '../server/room.js';
import { addressOf, Turns } from '../server/turns.js';

const port = 28676, address = 'http://127.0.0.1:' + port;
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (what, ok) => { for (let i = 0; !await ok(); i++) { assert.ok(i < 200, what); await delay(50); } };
const raw = (text) => new Promise((resolve) => {
  const socket = net.connect(port, '127.0.0.1');
  let answer = '';
  socket.on('data', (part) => { answer += part; }).on('error', () => {}).on('close', () => resolve(answer));
  socket.write(text);
  setTimeout(() => socket.destroy(), 15000).unref();
});
const healthy = async () => (await fetch(address + '/healthz').catch(() => ({}))).ok === true;

test('turns: a burst, then so many a second, in bounded memory', () => {
  const turns = new Turns(10, 20, 3);
  let n = 0;
  while (turns.take('a', 1, 0)) n++;
  assert.equal(n, 20);
  assert.equal(turns.take('a', 5, 400), false);
  assert.equal(turns.take('a', 5, 500), true);
  for (const key of 'bcdefg') turns.take(key, 1, 600);
  assert.equal(turns.all.size, 3);
});

test('addresses and impossible speeds', () => {
  const ask = (headers, remoteAddress) => addressOf({ headers, socket: { remoteAddress } });
  assert.equal(ask({ 'x-forwarded-for': '130.207.1.2, 10.0.0.1' }), '130.207.1.2');
  assert.equal(ask({ 'cf-connecting-ip': '2610:148:1f00:1:aa::1', 'x-forwarded-for': 'me' }), '2610:148:1f00:1');
  assert.equal(ask({}, '::ffff:127.0.0.1'), '::ffff:127.0.0.1');
  assert.equal(ask({}), '');
  const at = (x) => ({ x, y: 0, z: 0 });
  assert.equal(leaps(at(0), at(60), 67), false);
  assert.equal(leaps(at(0), at(900), 67), true);
});

test('rubbish, floods and a broken lobby stop at the one who sends them', async (t) => {
  await requireFreePorts(port);
  // One fault of our own, for the test: the second lobby has a timer that throws.
  const fault = `import { CampusRoom } from ${JSON.stringify(new URL('../server/room.js', import.meta.url).href)};
    const { onCreate } = CampusRoom.prototype;
    CampusRoom.prototype.onCreate = function (o) { onCreate.call(this, o); if (o.key === 'skiles-walkway') this.onMessage('chat', () => this.clock.setInterval(() => { throw new Error('boom'); }, 1)); };`;
  const server = spawn(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(fault), 'server/index.js'], {
    env: { ...process.env, NODE_ENV: 'production', PORT: String(port), LOBBY_SIZE: '4', LOBBY_COUNT: '2', JOINS_BURST: '1000', ADDRESS_PER_SECOND: '20' }, stdio: 'ignore' });
  let gone = null;
  server.once('exit', (code) => { gone = code; });
  t.after(() => server.kill('SIGKILL'));
  await until('the server starts', healthy);

  const client = new Client(address), { lobbies } = await (await fetch(address + '/lobbies')).json();
  const join = async (id) => { const room = await client.joinById(id, { version: PROTOCOL_VERSION, lite: 1 }); room.onMessage('*', () => {}); room.reconnection.enabled = false; room.onLeave((code) => { room.left = code; }); return room; };
  const good = await join(lobbies[0].id);

  const post = (path, head, body = '{}') => raw(`POST ${path} HTTP/1.1\r\n${head}Connection: close\r\nContent-Type: application/json\r\nContent-Length: ${body.length}\r\n\r\n${body}`);
  await post('/matchmake/reconnect/x', 'Host: [\r\n');   // this one request used to end the server
  await post('/matchmake/reconnect/x', 'Host: x\r\nX-Forwarded-Proto: :\r\n');
  assert.equal(await post('/matchmake/reconnect/x', 'Host: x\r\n', 'x'.repeat(100000)), '', 'a big body is cut off');
  assert.match(await post('/matchmake/create/campus', 'Host: x\r\n'), /^HTTP\/1.1 404/);
  const upgrade = (path) => raw(`GET ${path} HTTP/1.1\r\nHost: x\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n`);
  for (const path of ['/', '//', '/x/constructor?sessionId=constructor', `/x/${lobbies[0].id}?sessionId=${good.sessionId}`, `/x/${lobbies[0].id}?sessionId=%`]) assert.match(await upgrade(path), /^HTTP\/1.1 403/, path);
  assert.ok(await healthy());

  const loud = await join(lobbies[0].id);
  for (let i = 0; i < 100; i++) loud.send('chat', 'x'.repeat(3000));   // under the number of messages, over their size
  await until('who sends too much is cut off', () => loud.left);

  await Promise.all([join(lobbies[0].id), join(lobbies[0].id)]);
  let second;
  await until('a second lobby', async () => { second = (await (await fetch(address + '/lobbies')).json()).lobbies[1]; return second; });
  const other = await join(second.id);
  other.send('chat', 'boom');
  await until('the broken lobby closes', () => other.left);
  await until('a new one takes its place', async () => { const list = (await (await fetch(address + '/lobbies')).json()).lobbies; return list[1] && list[1].id !== second.id; });
  assert.equal(good.left, undefined, 'nobody else noticed');

  const answers = await Promise.all(Array.from({ length: 500 }, async (_, i) => (await fetch(address + '/session', { headers: { 'x-forwarded-for': '1.2.3.4' } })).status));
  assert.ok(answers.includes(429) && answers.includes(200));
  assert.ok(await healthy(), 'another address is still answered');

  server.kill('SIGTERM');
  await until('the server ends', () => gone !== null);
  assert.equal(gone, 0);
  await until('and says so', () => good.left);
  assert.equal(good.left, 4001);
});
