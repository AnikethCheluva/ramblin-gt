// Last Jacket Standing over the real party server (server/party.js): eight members at their busiest for a minute, the host's
// state five times a second. Nothing the game sends is refused, and every message type fits the server's rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Parties, PARTY } from '../server/party.js';
import * as R from '../src/modules/paint_rules.js';
import * as B from '../src/modules/paint_bots.js';

const round = (...a) => { const W = B.makeRound(...a); W.vehicles = Array.from({ length: R.VEHICLES }, (_, i) => ({ x: i * 10, z: -i * 10, yaw: i * 0.1, driver: 0 })); return W; };

test('eight busy members for 60 s: the server relays everything the governor lets out, and every state', () => {
  const got = new Map();
  const P = new Parties({ send: (to, type, m) => { if (type === 'pm') got.set(m[1], (got.get(m[1]) || 0) + 1); }, everyone: () => {} });
  const ids = 'abcdefgh'.split('');
  P.op('a', { op: 'create', game: 'paint', opts: 4, live: true }, 0);
  const party = P.of.get('a');
  for (const id of ids.slice(1)) P.op(id, { op: 'join', id: party.id }, 0);
  P.op('a', { op: 'start' }, 0);
  assert.equal(party.state, 'play');
  assert.equal(party.race, false, 'a live party, not a race: nobody closes the round 120 s after the first one is out');
  const W = round(99, 1, 4, 8);
  const gov = new Map(ids.map((id) => [id, R.governor()]));
  const sent = new Map(), states = { sent: 0 };
  const shot = [3, 18, 1000, 20, -500, 100, 0, 1, 0, 0, 0, 77], hit = [3, 170, 18, 0, 0], vit = [100, 50, 0, 18], bots = Array(12).fill(1), ko = [3, 4, 18, 2];
  const want = [   // [type, numbers, to, per second, pri]: the worst case of DESIGN.md §9.3, and more
    ['shot', shot, 'all', 4, 1], ['shot', shot, 'b', 8, 0], ['hit', hit, 'c', 4, 2], ['bots', bots, 'host', 4, 0], ['vit', vit, 'all', 2, 0], ['ko', ko, 'all', 0.2, 3], ['grab', [5, 120], 'host', 1, 1],
  ];
  const dt = 1 / 30;
  for (let f = 0; f < 60 * 30; f++) {
    const now = f * dt * 1000;
    if (f % 6 === 0) { W.t = f * dt; P.relay('a', ['all', 'state', R.pack(W, f / 6)], now); states.sent++; }
    for (const id of ids) for (const [type, n, to, rate, pri] of want) {
      if (Math.floor((f + 1) * dt * rate) === Math.floor(f * dt * rate) || (to === 'host' && id === 'a')) continue;   // the host keeps its own
      const k = to === 'all' ? ids.length - 1 : 1, target = to === id ? 'h' : to;
      if (!gov.get(id).take(R.msgCost(k, n.length), pri, now / 1000)) continue;
      P.relay(id, [target, type, n], now);
      sent.set(type, (sent.get(type) || 0) + (target === 'all' ? ids.length - 1 : 1));
    }
  }
  assert.equal(got.get('state'), states.sent * 7, 'every state reached the seven others');
  for (const [type, n] of sent) assert.equal(got.get(type), n, `${type}: ${got.get(type)} of ${n} relayed`);
  assert.ok(sent.get('ko') > 0 && sent.get('hit') > 0 && sent.get('shot') > 0, 'what matters got out');
});

test('every message the game sends fits the server: type, size, numbers only', () => {
  const W = round(5, 3, 8, 3);
  const n = R.pack(W, 0);
  assert.ok(n.length <= PARTY.numbers && n.length === R.STATE_LEN && R.check(n));
  for (const [type, len] of [['vit', 4], ['shot', 12], ['hit', 5], ['hitb', 5], ['ko', 4], ['rinse', 2], ['up', 1], ['grab', 2], ['got', 2], ['drop', 6], ['dropped', 7], ['seat', 2], ['seated', 3], ['park', 4], ['throw', 7], ['wall', 3], ['bots', 12]]) {
    assert.match(type, /^[a-z]{1,8}$/);
    assert.ok(len <= PARTY.few, type);
  }
});

test('a new host goes on from the last state: the same round, nobody lost', () => {
  const host = round(2024, 1, 4, 3);
  host.phase = 2;
  while (host.t < 200) { host.t += 0.5; B.abstractStep(host, 0.5); }
  const mirror = round(2024, 1, 4, 3);
  for (let k = 0; k < R.CHUNKS; k++) R.unpack(R.pack(host, k), mirror);   // a whole cycle of loot chunks
  for (const [i, J] of host.jackets.entries()) {
    const M = mirror.jackets[i];
    assert.equal(M.life, J.life);
    assert.ok(Math.abs(M.x - J.x) <= 0.13 && Math.abs(M.z - J.z) <= 0.13);
  }
  assert.deepEqual([...mirror.taken], [...host.taken]);
  assert.equal(mirror.alive, host.alive);
});
