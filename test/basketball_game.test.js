// Basketball between browsers: what is sent passes the server's limits and gets to the right people, and what is told is right.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Parties } from '../server/party.js';
import * as Football from '../src/modules/football_sim.js';
import * as Sim from '../src/modules/basketball_sim.js';
import { checkIn, period, time, told } from '../src/modules/basketball_game.js';

test('a match goes through the server: every state to everybody, the sticks only to the host, and only the host speaks', () => {
  const sent = [], P = new Parties({ send: (to, type, m) => sent.push([to, type, m]), everyone: () => {} }), ids = Array.from({ length: 6 }, (_, i) => `player${i}`);
  const got = (to, type) => sent.filter((m) => m[0] === to && m[1] === 'pm' && m[2][1] === type);
  P.op(ids[0], { op: 'create', game: 'bball_sf', live: true, opts: 1 }, 0);
  ids.slice(1).forEach((id, i) => P.op(id, { op: 'join', id: 1, team: (i + 1) % 2 }, 0));
  P.op(ids[0], { op: 'start' }, 0);
  const s = Sim.create({ seed: P.view()[0].seed & 0xffffff, level: 1, line: 1 });
  s.men = [0, 1].map((t) => ids.filter((_, i) => i % 2 === t).map((id) => Sim.codeOf(id, 1)));
  let n = 0;
  for (let i = 0; i < Sim.HZ * 16; i++) {
    Sim.step(s, new Map(), true);
    const now = 1000 + (i * 1000) / Sim.HZ;
    if (i % 8 === 0) { n++; P.relay(ids[0], ['all', 'state', Sim.pack(s)], now); for (const id of ids.slice(1)) P.relay(id, ['host', 'in', [Sim.INPUT, 1, 0, 0, 0, 0]], now); }
  }
  const states = got(ids[5], 'state');
  assert.equal(states.length, n, 'none is dropped'); assert.equal(got(ids[0], 'in').length, n * 5); assert.equal(got(ids[5], 'in').length, 0);
  assert.equal(new Set(s.who.filter(Boolean)).size, 6, 'everybody has a place on the court');
  assert.ok(Sim.check(states.at(-1)[2][2]));
  P.relay(ids[3], ['all', 'state', Sim.pack(s)], 40000); assert.equal(got(ids[5], 'state').length, n);
  sent.length = 0; P.op('late', { op: 'join', id: 1, team: 0 }, 40000);
  assert.ok(Sim.check(got('late', 'state')[0][2][2]), 'who comes later gets the match at once');
});

test('football and basketball never take each other\'s packets, and sticks from other browsers are checked', () => {
  assert.ok(!Sim.check(Football.pack(Football.create({ seed: 3 })))); assert.ok(!Football.check(Sim.pack(Sim.create({ seed: 3 }))));
  for (const ok of [[2001, -1, 0, 0, 0, 0], [2001, 31, 3, 1000, 7, 3]]) assert.ok(checkIn(ok), ok.join());
  for (const bad of [null, [], [2001, 1, 0, 0, 0], [8, 1, 0, 0, 0, 0], [2001, 32, 0, 0, 0, 0], [2001, 0.5, 0, 0, 0, 0], [2001, 0, 4, 0, 0, 0], [2001, 0, 0, 1001, 0, 0], [2001, 0, 0, 0, 8, 0], [2001, 0, 0, 0, 0, 4], [2001, NaN, 0, 0, 0, 0], ['2001', 0, 0, 0, 0, 0]]) assert.ok(!checkIn(bad), String(bad));
});

test('the words say what happened', () => {
  const { WHY, OUT, PHASE } = Sim, s = Sim.create({ seed: 1 }), who = ['Atlanta Hawks', 'Utah Jazz'];
  const after = (why, i, pts, team = 0, shot = 0) => { s.res = { why, i, pts }; s.next.team = team; return told(s, who, shot); };
  assert.equal(after(WHY.MADE, 1, 3), 'Three points, Atlanta Hawks.');
  assert.equal(after(WHY.SHOTFOUL, 4, 2), 'Foul on the shot. One free throw for 2 points, Atlanta Hawks.');
  assert.equal(after(WHY.OUT, 4, 0), 'Out of bounds. Atlanta Hawks have the ball.');
  assert.equal(after(WHY.LATE, 1, 0, 1), '14 seconds without a shot. Utah Jazz has the ball.');
  assert.equal(after(WHY.MISS, 1, 0, 0, OUT.LONG), 'Long. Let go a little sooner.'); assert.equal(after(WHY.MISS, 1, 0), '');
  assert.equal(time(90 * 60), '1:30'); assert.equal(time(59), '0:01'); assert.equal(period({ phase: PHASE.LIVE, half: 3 }), 'EXTRA');
});
