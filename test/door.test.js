import test from 'node:test';
import assert from 'node:assert/strict';
import { Door, overload } from '../server/door.js';

const limits = { players: 10, mb: 100, cpu: 4000, lag: 100, joins: 5, burst: 100 };
function setup(more) {
  let id = 0;
  const closed = [], door = new Door({ version: 3, limits: { ...limits, ...more }, create: async ({ max }) => ({ roomId: 'room' + ++id, clients: 0, maxClients: max }), close: (room) => closed.push(room.roomId) });
  return { door, closed, ask: (path) => { door.answers = null; return JSON.parse(door.answer(path)); } };
}
const join = (door, id, now) => door.refusal(id, { version: 3 }, now), calm = { cpu: 100, lag: 1 };

test('one world: both questions name it, and nobody new once it is full', async () => {
  const { door, ask } = setup();
  assert.deepEqual(ask('/session'), { roomId: null, full: true });
  assert.deepEqual(ask('/lobbies'), { open: false, lobbies: [] });
  await Promise.all([door.open(), door.open()]);
  assert.deepEqual(ask('/lobbies'), { open: true, lobbies: [{ key: 'campus', name: 'Campus', id: 'room1', n: 0, max: 10 }] });
  assert.deepEqual(ask('/session'), { roomId: 'room1' });
  assert.equal(join(door, 'room1'), null);
  assert.equal(join(door, 'room9'), 'gone');
  assert.equal(door.refusal('room1', { version: 2 }), 'version');
  door.room.clients = 10;
  await door.open();
  assert.equal(join(door, 'room1'), 'full');
  assert.deepEqual([ask('/lobbies').open, ask('/lobbies').lobbies.length, ask('/session')], [false, 1, { roomId: null, full: true }]);
});

test('an overloaded server takes nobody new until it has been calm', async () => {
  const { door, ask } = setup();
  await door.open();
  for (let i = 0; i < 2; i++) door.check(1, { cpu: 5900, lag: 5 });
  assert.equal(join(door, 'room1'), 'busy');
  assert.deepEqual([ask('/lobbies').open, ask('/session')], [false, { roomId: null, full: true }]);
  for (let i = 0; i < 12; i++) door.check(1, calm);
  assert.equal(join(door, 'room1'), null);
});

test('overload needs to last, and so does the calm after it; a late but idle server is not overloaded', () => {
  const judge = overload(limits), hot = { cpu: 4500, lag: 0 }, between = { cpu: 3500, lag: 0 }, cool = { cpu: 1000, lag: 0 }, hostBusy = { cpu: 140, lag: 200 };
  assert.equal(judge({ cpu: null, lag: null }), false);   // the first seconds
  for (let i = 0; i < 100; i++) assert.equal(judge(hostBusy), false);
  assert.equal(judge(hot), false);
  assert.equal(judge(between), false);
  assert.equal(judge(hot), false);
  assert.equal(judge({ cpu: 2500, lag: 500 }), true);
  for (let i = 0; i < 30; i++) assert.equal(judge(between), true);
  for (let i = 0; i < 11; i++) assert.equal(judge(i % 2 ? cool : hostBusy), true);
  assert.equal(judge(cool), false);
});

test('the data allowance: nobody new, then closed, and open again after a day', async () => {
  const { door, closed } = setup(), day = 86400000, at = (mb, t) => door.check(mb, calm, t);
  await door.open();
  door.room.clients = 5;
  at(0, 1);
  assert.deepEqual([40, 60, 80].map((mb) => { at(mb, 1); return door.saving; }), [0, 1, 2]);
  at(99, 1);
  assert.equal(join(door, 'room1'), null);
  at(101, 1);
  assert.equal(join(door, 'room1'), 'data');
  assert.deepEqual(closed, []);
  at(121, 1);
  assert.deepEqual([closed, door.room], [['room1'], null]);
  await door.open();
  assert.equal(door.room, null);
  at(121, 0.9 * day);
  assert.equal(door.shut, 'data');
  at(121, 1.1 * day);
  await door.open();
  assert.equal(join(door, 'room2'), null);
  // That day has a tenth, and a fifth of that on top: never 20 of 100 again.
  door.room.clients = 5;
  at(121 + 12, 1.1 * day); assert.equal(closed.length, 1);
  at(121 + 14, 1.1 * day); assert.equal(closed.length, 2);
  at(135, 60 * day);
  await door.open();
  at(235, 60 * day);
  assert.equal(door.shut, 'data', 'never more than the allowance at once');
});

test('a rush is let in a few per second', async () => {
  const { door } = setup({ players: 1000, burst: 20 });
  await door.open();
  let let_in = 0;
  for (let ms = 0; ms < 2000; ms += 4) if (!join(door, 'room1', 1e6 + ms)) let_in++;
  assert.equal(let_in, 29);
  assert.equal(join(door, 'room1', 1e6 + 1999), 'rush');
});
