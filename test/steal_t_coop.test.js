// Steal the T together: the shared rules, and the host's world through the server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { packState, Parties } from '../server/party.js';
import { arc, check, code, count, DROPS, fresh, heat, pack, passTarget, pickDrops, RULE, unpack } from '../src/modules/steal_t_coop.js';

test('as many drop-offs as players, midfield always, the same for everyone with the seed', () => {
  for (let n = 2; n <= 12; n++) for (const seed of [1, 77, 123456789]) {
    const m = pickDrops(seed, n);
    assert.equal(count(m), Math.min(n, DROPS.length));
    assert.ok(m & 1, 'midfield');
    assert.equal(pickDrops(seed, n), m);
  }
  assert.ok(new Set([1, 2, 3, 4, 5, 6].map((s) => pickDrops(s, 3))).size > 1, 'the seed picks');
  for (let i = 0; i < DROPS.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(DROPS[i][1] - DROPS[j][1], DROPS[i][2] - DROPS[j][2]) > 2 * RULE.ring, 'rings apart');
});

test('the meter: RULE.up s in the lights fills it, it empties in RULE.down s out of them', () => {
  let h = 0;
  for (let i = 0; i < RULE.up * 10 - 1; i++) h = heat(h, true, 0.1);
  assert.ok(h < 1);
  h = heat(h, true, 0.2);
  assert.equal(h, 1);
  for (let i = 0; i < RULE.down * 10; i++) h = heat(h, false, 0.1);
  assert.equal(Math.round(h * 1e6), 0);
});

test('a pass goes to the teammate nearest the middle of the view, within reach', () => {
  const at = { x: 0, y: 10, z: 0 }, eye = { x: 0, y: 12, z: 6 }, dir = { x: 0, y: 0, z: -1 };
  const mates = [{ id: 'ahead', x: 2, y: 10, z: -20 }, { id: 'side', x: 8, y: 10, z: -12 }, { id: 'far', x: 0, y: 10, z: -60 }, { id: 'behind', x: 0, y: 10, z: 20 }];
  assert.equal(passTarget(at, eye, dir, mates), 'ahead');
  assert.equal(passTarget(at, eye, dir, mates, (m) => m.id !== 'ahead'), 'side');
  assert.equal(passTarget(at, eye, { x: 0, y: 0, z: 1 }, mates), 'behind');
  assert.equal(passTarget(at, eye, { x: -1, y: 0, z: 0 }, mates), null);
});

test('the pass flies from one to the other, up in between', () => {
  const a = { x: 0, y: 10, z: 0 }, b = { x: 30, y: 12, z: 0 }, o = {};
  assert.deepEqual(arc(a, b, 0, o), { x: 0, y: 10, z: 0 });
  assert.deepEqual(arc(a, b, 1, {}), { x: 30, y: 12, z: 0 });
  assert.ok(arc(a, b, 0.5, o).y > 16);
});

test('the state: numbers only, back the same, and other numbers are refused', () => {
  const s = Object.assign(fresh(pickDrops(9, 3), code('p1', 2), 247.9, 30.5, 256.4), { t: 41.37, heat: 0.4512, done: 1, hover: 2, hoverT: 0.73, busts: 1, passes: 4, lured: 5 });
  s.lights = [[3, 300.5, 12, 200.25], [-1, 0, 0, 0], [7, -60, 8, 10]];
  const n = pack(s, 2);
  assert.ok(n.every(Number.isFinite) && n.length <= 240);
  assert.ok(check(n));
  const u = unpack(n);
  assert.equal(u.round, 2); assert.equal(u.holder, s.holder); assert.equal(u.done, 1); assert.equal(u.heat, 0.45); assert.deepEqual(u.lights[2], [7, -60, 8, 10]);
  assert.ok(!check(n.slice(1)));
  assert.ok(!check([...n.slice(0, 11), 255, ...n.slice(12)]), 'done off the list');
  assert.ok(!check(Array(n.length).fill(0)));
  const nan = n.slice(); nan[5] = NaN;
  assert.ok(!check(nan));
  assert.notEqual(code('p1', 2), code('p2', 2));
  assert.ok(code('p1', 2) > 0 && code('p1', 2) < 32768);
});

test('through the server: the host world goes to all five times a second, and one who joins late gets the last one', () => {
  const sent = [], P = new Parties({ send: (to, type, m) => sent.push([to, type, m]), everyone: () => {} });
  P.op('h', { op: 'create', game: 'stealT', live: true, race: true }, 0);
  P.op('a', { op: 'join', id: 1 }, 0);
  P.op('h', { op: 'start' }, 0);
  const s = fresh(pickDrops(P.view()[0].seed, 2), code('h', 1));
  for (let i = 0; i < 50; i++) { s.t = i / 5; P.relay('h', ['all', 'state', pack(s, 1)], 1000 + i * 200); }
  P.relay('a', ['host', 'tpass', [code('h', 1)]], 11000);
  P.relay('a', ['all', 'tdist', [10, 20, 30]], 11000);
  const got = (to, type) => sent.filter((m) => m[0] === to && m[1] === 'pm' && m[2][1] === type);
  assert.equal(got('a', 'state').length, 50);
  assert.equal(got('h', 'tpass').length, 1);
  assert.equal(got('h', 'tdist').length, 1);
  P.op('b', { op: 'join', id: 1 }, 12000);
  const late = got('b', 'state');
  assert.equal(late.length, 1);
  assert.ok(check(late[0][2][2]) && late[0][2][2][2] === 9.8);
  assert.ok(packState(['h', 'state', pack(s, 1)]).length < 200);
});
