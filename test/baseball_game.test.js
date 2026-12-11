// Baseball between browsers: what is sent passes the server's limits and gets to the right people, and what is told is right.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Parties } from '../server/party.js';
import * as Football from '../src/modules/football_sim.js';
import * as Basketball from '../src/modules/basketball_sim.js';
import * as Sim from '../src/modules/baseball_sim.js';
import { checkIn, marker, swingWords, told } from '../src/modules/baseball_game.js';
import { GEORGIA, TECH } from '../src/modules/baseball_teams.js';
import { lum } from '../src/modules/basketball_teams.js';

const { PHASE, WHY } = Sim;

test('a whole match of 14 people goes through the server: every change to everybody, the swings only to the host', () => {
  const sent = [], P = new Parties({ send: (to, type, m) => sent.push([to, type, m]), everyone: () => {} }), ids = Array.from({ length: 14 }, (_, i) => `player${i}`);
  const got = (to, type) => sent.filter((m) => m[0] === to && m[1] === 'pm' && m[2][1] === type);
  P.op(ids[0], { op: 'create', game: 'baseball', live: true, opts: 1 }, 0);
  ids.slice(1).forEach((id, i) => P.op(id, { op: 'join', id: 1, team: (i + 1) % 2 }, 0));
  P.op(ids[0], { op: 'start' }, 0);
  const s = Sim.create({ seed: P.view()[0].seed & 0xffffff, level: 1 }), code = (id) => Sim.codeOf(id, 1), turns = new Set();
  s.men = [0, 1].map((t) => ids.filter((_, i) => i % 2 === t).map(code));
  let n = 0, last = -1, at = 0, i = 0, answers = 0;
  for (; s.phase !== PHASE.END && i < 60 * 900; i++) {
    Sim.step(s);
    const now = 1000 + (i * 1000) / Sim.HZ;
    for (const c of s.who) turns.add(c);
    if (s.phase === PHASE.PITCH && !s.swing.set && s.tick >= s.pitch.T) {   // whose turn it is says what he did
      const id = ids.find((id) => code(id) === s.who[1]), m = [Sim.INPUT, 2, s.pitch.n, 1, (i % 90) - 45, 20, 800]; assert.ok(checkIn(m));
      answers++; if (id !== ids[0]) P.relay(id, ['host', 'in', m], now); Sim.answer(s, m[2], m[3], m[4], m[5] / 1000, m[6] / 1000); last = -1;
    }
    if (s.phase !== last || i - at > 30) { n++; P.relay(ids[0], ['all', 'state', Sim.pack(s)], now); last = s.phase; at = i; }
    if (i % 60 === 0) for (const id of ids.slice(1)) P.relay(id, ['host', 'in', [Sim.INPUT, 0, 0, 0, 0, 0, 0]], now);
  }
  assert.equal(s.phase, PHASE.END); assert.equal(got(ids[9], 'state').length, n, 'none is dropped'); assert.equal(got(ids[9], 'in').length, 0);
  assert.ok(got(ids[0], 'in').length >= Math.floor(i / 60) * 13); assert.ok(turns.size >= 6, `${turns.size} had a turn`); assert.ok(answers > 5);
  sent.length = 0; P.op('late', { op: 'join', id: 1, team: 0 }, 1e6); assert.ok(Sim.check(got('late', 'state')[0][2][2]), 'who comes later gets the match at once');
});

test('no game takes the packets of another, and what other browsers send is checked', () => {
  const own = Sim.pack(Sim.create({ seed: 3 }));
  for (const O of [Football, Basketball]) { assert.ok(!Sim.check(O.pack(O.create({ seed: 3 })))); assert.ok(!O.check(own)); }
  const I = Sim.INPUT;
  for (const ok of [[I, 0, 0, 0, 0, 0, 0], [I, 1, 12, 3, -900, 1800, 100], [I, 2, 12, 1, -400, 2000, 3000], [I, 2, 12, 0, 0, 0, 0], [I, 3, 12, 1200, 0, 0, 0], [I, 4, 12, 0, 0, 0, 0]]) assert.ok(checkIn(ok), ok.join());
  for (const bad of [null, [], [I, 0, 0, 0, 0, 0], [2001, 0, 0, 0, 0, 0, 0], [I, 5, 0, 0, 0, 0, 0], [I, 1, 1, 4, 0, 800, 0], [I, 1, 1, 0, 901, 800, 0], [I, 2, 1, 1, 401, 0, 0], [I, 2, 1, 1, 0.5, 0, 0], [I, 2, -1, 1, 0, 0, 0], [I, 3, 1, 0, 0, 0, 0], [I, 2, 1, NaN, 0, 0, 0], [String(I), 0, 0, 0, 0, 0, 0]]) assert.ok(!checkIn(bad), String(bad));
});

test('the words say what happened', () => {
  const s = Sim.create({ seed: 1, level: 1 }), who = ['Georgia Tech', 'Georgia'], after = (why, runs = 0, feet = 0, fresh = false) => { s.res = { why, runs, feet }; return told(s, who, fresh); };
  s.balls = 2; assert.equal(after(WHY.BALL), 'Ball 2.'); assert.match(after(WHY.BALL, 0, 0, true), /Outside the box: ball 2/);
  assert.equal(after(WHY.HIT1, 1), 'A hit. One run in.'); assert.equal(after(WHY.HOMER, 3, 402), 'Over the wall: 402 feet. Three runs.'); s.outs = 1; assert.equal(after(WHY.FLY, 0, 0, true), 'Caught in the air. 1 of 2 out.');
  const swing = (dt, du, dv, hit) => { Object.assign(s.swing, { on: 1, dt, u: s.pitch.u - du, v: s.pitch.v - dv, hit }); s.hit.mph = 98.4; return swingWords(s); };
  assert.equal(swing(-200, 0, 0, 2), 'Too early.'); assert.equal(swing(10, 0, 0.3, 2), 'You swung under it.'); assert.equal(swing(10, -0.5, 0, 2), 'It was further left.'); assert.equal(swing(5, 0, 0, 1), 'Good timing. 98 mph.'); assert.equal(swing(40, 0, 0, 1), 'A little late. 98 mph.'); assert.equal(swing(5, 0, 0.08, 1), 'Good timing. You got under it. 98 mph.'); assert.equal(swing(5, 0, -0.06, 1), 'Good timing. You hit the top of it. 98 mph.');
  s.hit.side = 100; assert.equal(swing(60, 0, 0, 1), 'Too late. 98 mph.'); s.hit.side = 85; assert.equal(swing(60, 0, 0, 1), 'A little late. 98 mph.');
  assert.ok(Math.abs(marker(0, 0) + 1) < 1e-9 && Math.abs(marker(0, 475)) < 1e-9 && Math.abs(marker(0, 950) - 1) < 1e-9);
});

test('numbers and caps can be read, and the two teams can be told apart', () => {
  const far = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const t of [TECH, GEORGIA]) { assert.ok(far(t.shirt, t.number) > 4.5, t.name); assert.ok(far(t.cap, '#F2F2EE') > 4.5); }
  assert.ok(far(TECH.shirt, GEORGIA.shirt) > 4);
});
