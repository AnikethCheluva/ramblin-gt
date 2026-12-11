// Football between browsers: what is sent passes the server's limits and gets to the right people, and what is told is right.
import test from 'node:test';
import assert from 'node:assert/strict';
import { packState, Parties } from '../server/party.js';
import * as Sim from '../src/modules/football_sim.js';
import { checkIn, codeOf, situation, told } from '../src/modules/football_game.js';

test('a match goes through the server: seven states a second to everybody, the sticks only to the host', () => {
  const sent = [], P = new Parties({ send: (to, type, m) => sent.push([to, type, m]), everyone: () => {} }), ids = Array.from({ length: 14 }, (_, i) => `player${i}`);
  const got = (to, type) => sent.filter((m) => m[0] === to && m[1] === 'pm' && m[2][1] === type);
  P.op(ids[0], { op: 'create', game: 'football_bd', live: true, opts: 1 }, 0);
  ids.slice(1).forEach((id, i) => P.op(id, { op: 'join', id: 1, team: (i + 1) % 2 }, 0));
  P.op(ids[0], { op: 'start' }, 0);
  const s = Sim.create({ seed: P.view()[0].seed & 0xffffff, level: 1 });
  s.men = [0, 1].map((t) => ids.filter((_, i) => i % 2 === t).map((id) => codeOf(id, 1)));
  for (let i = 0; i < Sim.HZ * 8; i++) {
    Sim.step(s, new Map(), true);
    const now = 1000 + (i * 1000) / Sim.HZ;
    if (i % 8 === 0) P.relay(ids[0], ['all', 'state', Sim.pack(s)], now);
    if (i % 6 === 0) for (const id of ids.slice(1)) P.relay(id, ['host', 'in', [8, 1, 0, 0, 0, 0]], now);
  }
  const states = got(ids[5], 'state');
  assert.equal(states.length, 60, 'none is dropped');
  assert.equal(got(ids[0], 'in').length, 80 * 13);
  assert.equal(got(ids[5], 'in').length, 0);
  assert.ok(packState(states.at(-1)[2]).length < 400, 'under 4 kB a second');
  assert.ok(Sim.check(states.at(-1)[2][2]));
  assert.equal(new Set(s.who.filter(Boolean)).size, 14, 'everybody has a place on the field');
  P.relay(ids[3], ['all', 'state', Sim.pack(s)], 20000);
  assert.equal(got(ids[5], 'state').length, 60, 'only the host speaks for the match');
  sent.length = 0;
  P.op('late', { op: 'join', id: 1, team: 0 }, 20000);
  assert.ok(Sim.check(got('late', 'state')[0][2][2]), 'who comes later gets the match at once');
});

test('sticks from other browsers are checked', () => {
  for (const ok of [[-1, 0, 0, 0, 0, 0], [31, 1, 600, 3, 1, 5]]) assert.ok(checkIn(ok), ok.join());
  for (const bad of [null, [], [1, 0, 0, 0, 0], [32, 0, 0, 0, 0, 0], [-2, 0, 0, 0, 0, 0], [0.5, 0, 0, 0, 0, 0], [0, 2, 0, 0, 0, 0], [0, 0, 601, 0, 0, 0], [0, 0, 0, 4, 0, 0], [0, 0, 0, 0, -1, 0], [0, 0, 0, 0, 0, 1e9], [NaN, 0, 0, 0, 0, 0], ['1', 0, 0, 0, 0, 0]]) assert.ok(!checkIn(bad), String(bad));
  const codes = new Set(Array.from({ length: 14 }, (_, i) => codeOf(`id${i}`, 3)));
  assert.equal(codes.size, 14);
  for (const c of codes) assert.ok(Number.isInteger(c) && c > 0 && c < 32767);
});

test('the words say what happened', () => {
  const who = ['Georgia Tech', 'Georgia'], { WHY, YD } = Sim, s = Sim.create({ seed: 1, level: 0 });
  Object.assign(s, { phase: Sim.PHASE.DEAD, down: 2, los: 0, ltg: 10 * YD, off: 0, play: [1, 0] });
  const after = (why, yd, next, P = {}) => { s.res = { why, yd, i: 0 }; s.next = { team: 0, x: yd * YD, kind: 0, ...next }; return told(s, who, P); };
  assert.equal(after(WHY.TACKLE, 4, {}), '4 yards.');
  assert.equal(after(WHY.TACKLE, 1, {}, { caught: true }), 'Caught. 1 yard.');
  assert.equal(after(WHY.TACKLE, 12, {}, { caught: true }), 'Caught. 12 yards. First down.');
  assert.equal(after(WHY.TACKLE, 12, {}, { fresh: true }), '12 yards. Past the yellow line: four new tries.');
  assert.equal(after(WHY.TACKLE, -3, {}), '3 yards lost.');
  assert.equal(after(WHY.INCOMPLETE, 0, {}), 'Not caught. Same place, next try.');
  assert.match(told({ ...s, clock: 900 }, who, {}), /The clock stops\.$/);
  assert.equal(after(WHY.TOUCHDOWN, 30, { kind: 1 }, { turned: true }), 'Touchdown, Georgia.');
  assert.equal(after(WHY.DOWNS, 2, { team: 1, kind: 2 }), 'Four tries are over. Georgia has the ball.');
  assert.equal(situation(s), '2nd and 10'); assert.equal(situation(s, 'long'), '2nd try, 10 yards to go'); assert.equal(situation(s, 'short'), 'Try 2, 10 yards');
  Object.assign(s, { off: 1, los: -40, ltg: -Sim.GOAL, down: 1 });
  assert.equal(situation(s), '1st and goal');
  assert.equal(after(WHY.TACKLE, 3, { team: 1, x: -42.7 }), '3 yards.');
  assert.equal(situation({ ...s, down: 0 }), 'Kick');
});
