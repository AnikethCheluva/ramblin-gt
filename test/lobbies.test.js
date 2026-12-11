import test from 'node:test';
import assert from 'node:assert/strict';
import { Lobbies, overload } from '../server/lobbies.js';

const limits = { size: 10, count: 3, mb: 100, cpu: 4000, lag: 100, joins: 5, burst: 100 };
function setup(more) {
  let id = 0;
  const closed = [], lobbies = new Lobbies({ version: 3, limits: { ...limits, ...more }, create: async ({ max }) => ({ roomId: 'room' + ++id, clients: 0, maxClients: max }), close: (room) => closed.push(room.roomId) });
  return { lobbies, closed, ask: (path) => { lobbies.answers = null; return JSON.parse(lobbies.answer(path)); } };
}
const join = (lobbies, id, now) => lobbies.refusal(id, { version: 3 }, now);

test('new players go to the fullest lobby with room, the next one opens in time, empty ones close', async () => {
  const { lobbies, closed, ask } = setup();
  assert.deepEqual(ask('/session'), { roomId: null, full: true });
  await lobbies.adjust(0);
  assert.deepEqual(ask('/lobbies'), { open: true, lobbies: [{ key: 'tech-green', name: 'Tech Green', id: 'room1', n: 0, max: 10 }] });
  const [first] = lobbies.list;
  first.room.clients = 7;
  await Promise.all([lobbies.adjust(0), lobbies.adjust(0)]);
  assert.equal(lobbies.list.length, 2);
  assert.equal(ask('/session').roomId, 'room1');
  first.room.clients = 10;
  assert.equal(ask('/session').roomId, 'room2');
  first.room.clients = 9; lobbies.list[1].room.clients = 1;
  assert.equal(ask('/session').roomId, 'room1');
  first.room.clients = 1; lobbies.list[1].room.clients = 0;
  await lobbies.adjust(100000);
  assert.equal(lobbies.list.length, 2);
  await lobbies.adjust(300000);
  assert.deepEqual([lobbies.list.length, closed], [1, ['room2']]);
  first.room.clients = 0;
  await lobbies.adjust(900000);
  assert.equal(lobbies.list.length, 1, 'the first one stays');
});

test('the doors close when all are full, the server is overloaded or the data is used up', async () => {
  const { lobbies, ask } = setup({ count: 1 });
  await lobbies.adjust();
  const [{ room }] = lobbies.list, calm = { cpu: 100, lag: 1 };
  assert.equal(join(lobbies, 'room1'), null);
  assert.equal(join(lobbies, 'room9'), 'gone');
  assert.equal(lobbies.refusal('room1', { version: 2 }), 'version');
  room.clients = 10;
  await lobbies.adjust();
  assert.equal(join(lobbies, 'room1'), 'full');
  assert.equal(ask('/lobbies').open, false);
  room.clients = 1;
  for (let i = 0; i < 2; i++) lobbies.check(1, { cpu: 5900, lag: 5 });
  assert.equal(join(lobbies, 'room1'), 'busy');
  assert.deepEqual([ask('/lobbies').open, ask('/session')], [false, { roomId: null, full: true }]);
  for (let i = 0; i < 12; i++) lobbies.check(1, calm);
  assert.equal(join(lobbies, 'room1'), null);
});

test('the data allowance: no new players, then no lobbies, and a share of it back each day', async () => {
  const { lobbies, closed } = setup(), calm = { cpu: 100, lag: 1 }, day = 86400000;
  await lobbies.adjust(0);
  lobbies.check(0, calm, 1);
  lobbies.check(99, calm, 1);
  assert.equal(join(lobbies, 'room1'), null);
  lobbies.check(101, calm, 1);
  assert.equal(join(lobbies, 'room1'), 'data');
  assert.deepEqual(closed, []);
  lobbies.check(121, calm, 1);
  assert.deepEqual([closed, lobbies.list.length], [['room1'], 0]);
  await lobbies.adjust(0);
  assert.equal(lobbies.list.length, 0);
  lobbies.check(121, calm, 3 * day);   // 30 of 100 came back
  assert.equal(lobbies.shut, 'data');
  lobbies.check(121, calm, 3.5 * day);
  await lobbies.adjust(0);
  assert.equal(join(lobbies, 'room2'), null);
  lobbies.check(121, calm, 60 * day);
  lobbies.check(221, calm, 60 * day);
  assert.equal(lobbies.shut, 'data', 'never more than the allowance at once');
});

test('overload needs to last, and so does the calm after it', () => {
  const judge = overload(limits), hot = { cpu: 4500, lag: 0 }, between = { cpu: 3500, lag: 0 }, cool = { cpu: 1000, lag: 0 };
  assert.equal(judge({ cpu: null, lag: null }), false);   // the first seconds
  assert.equal(judge(hot), false);
  assert.equal(judge(between), false);
  assert.equal(judge(hot), false);
  assert.equal(judge({ cpu: 0, lag: 500 }), true);
  for (let i = 0; i < 30; i++) assert.equal(judge(between), true);
  for (let i = 0; i < 11; i++) assert.equal(judge(cool), true);
  assert.equal(judge(cool), false);
});

test('a rush is let in a few per second', async () => {
  const { lobbies } = setup({ size: 1000, burst: 20 });
  await lobbies.adjust();
  let let_in = 0;
  for (let ms = 0; ms < 2000; ms += 4) if (!join(lobbies, 'room1', 1e6 + ms)) let_in++;
  assert.equal(let_in, 29);
  assert.equal(join(lobbies, 'room1', 1e6 + 1999), 'rush');
});
