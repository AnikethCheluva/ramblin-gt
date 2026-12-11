// Whole games in node: the rules hold, the numbers of the packet are enough to go on from, and the scores are like basketball.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ACT, BALL, check, codeOf, COURT, create, dir, green, GREEN, holder, HZ, isThree, judge, LINE, N, newInput, OUT, pack, PHASE, RIM, step, sync, teamOf, unpack, WHY } from '../src/modules/basketball_sim.js';

const none = new Map(), run = (s, n, inputs = none, boss = true) => { for (let i = 0; i < n; i++) step(s, inputs, boss); return s; };
const until = (s, stop, inputs = none, max = 40000) => { let n = 0; while (!stop(s)) { assert.ok(++n < max, 'it never comes'); step(s, inputs); } return s; };
const match = (o, levels) => {
  const s = create(o); let n = 0;
  while (s.phase !== PHASE.END) {
    assert.ok(++n < 400 * HZ, `match ${o.seed} does not end`); step(s, none, true, levels);
    for (let i = 0; i < N; i++) assert.ok(Math.abs(s.px[i]) <= COURT.x + 0.95 && Math.abs(s.py[i]) <= COURT.y + 0.95 && Number.isFinite(s.hd[i] + s.vx[i] + s.vy[i]), `match ${o.seed}, player ${i}`);
    assert.ok(Number.isFinite(s.ball.x + s.ball.y + s.ball.z) && Math.abs(s.ball.x) <= 25 && s.ball.z < 12 && s.ball.z > 0, `match ${o.seed}: the ball`);
    if (n % 97 === 0) assert.ok(check(pack(s)), `match ${o.seed}: its packet`);
  }
  return { s, n };
};

test('the same seed gives the same match', () => {
  const a = run(create({ seed: 77, level: 2, line: 1 }), 5000), b = run(create({ seed: 77, level: 2, line: 1 }), 5000), c = run(create({ seed: 78, level: 2, line: 1 }), 5000);
  assert.deepEqual(pack(a), pack(b)); assert.notDeepEqual(pack(a), pack(c));
});

test('the packet: 96 numbers that hold everything; what is out of range is dropped', () => {
  const s = run(create({ seed: 123456, level: 1, line: 1 }), 1500), n = pack(s), t = create();
  assert.equal(n.length, 96); assert.ok(n.every((v) => Number.isInteger(v) && Math.abs(v) < 32768)); assert.ok(check(n));
  unpack(t, n); assert.deepEqual(pack(t), n);
  for (const bad of [n.slice(1), [...n, 0], n.with(0, 1002), n.with(1, 6), n.with(40, 1.5), n.with(50, 99999), n.with(23, BALL.HELD).with(24, -1), null, 'x']) assert.ok(!check(bad));
});

test('200 matches of the computer: they end, nobody leaves the court, the scores are like basketball, and the better side wins', () => {
  const sum = [0, 0, 0], wins = [0, 0];
  for (let k = 0; k < 120; k++) { const { s } = match({ seed: k * 7919 + 1, level: k % 3, line: k & 1 }); sum[k % 3] += (s.score[0] + s.score[1]) / 80; }
  for (const v of sum) assert.ok(v > 10 && v < 24, `points a side ${sum.map((x) => x.toFixed(1))}`);
  for (let k = 0; k < 80; k++) { const { s } = match({ seed: k * 104729 + 5, level: 1 }, k & 1 ? [2, 0] : [0, 2]); const d = (s.score[0] - s.score[1]) * (k & 1 ? 1 : -1); if (d > 0) wins[0]++; else if (d < 0) wins[1]++; }
  assert.ok(wins[0] >= 56, `Senior against Freshman ${wins}`);
});

test('two or three points, on both sides of both lines', () => {
  for (const line of [0, 1]) for (const d of [1, -1]) {
    const L = LINE[line], at = (r, a) => isThree(line, d * (RIM.x - r * Math.cos(a)), r * Math.sin(a), d);
    for (const a of [0, 0.5, -1]) { assert.ok(!at(L.r - 0.05, a)); assert.ok(at(L.r + 0.05, a)); }
    for (const q of [1, -1]) { assert.ok(isThree(line, d * 12.5, q * (L.y + 0.05), d)); assert.ok(!isThree(line, d * 12.5, q * (L.y - 0.05), d)); }
    assert.ok(Math.abs(Math.hypot(RIM.x - L.x, L.y) - L.r) < 0.02, 'the straight piece meets the arc');
  }
});

test('the meter: how many open free throws go in, by the hand of the player and the level', () => {
  const s = create(); s.phase = PHASE.FREE; s.next.i = 0; s.who[0] = 9;
  let r = 12345; const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648, bell = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const want = [[72, 88, 97], [63, 80, 94], [53, 72, 88]];
  for (const level of [0, 1, 2]) {
    s.level = level;
    [0.085, 0.055, 0.035].forEach((spread, i) => {
      let n = 0; for (let k = 0; k < 20000; k++) { const o = judge(bell() * spread, green(s, 0), rnd()); n += o === OUT.SWISH || o === OUT.RATTLE; }
      assert.ok(Math.abs(n / 200 - want[level][i]) < 5, `level ${level}, ${spread}: ${n / 200}%`);
    });
  }
  assert.equal(judge(0.4, 0.05, 0), OUT.LONG); assert.equal(judge(-0.2, 0.05, 0), OUT.SHORT); assert.equal(judge(-0.4, 0.05, 0), OUT.AIR);
});

// One person at home, in the middle of the court with the ball and nobody near.
function alone(x = 5.2, y = 0) {
  const s = create({ seed: 4, level: 1 }), code = codeOf('me', 4), h = newInput(), inputs = new Map([[code, h]]);
  s.men[0] = [code]; until(s, () => s.phase === PHASE.LIVE && holder(s) >= 0, inputs);
  s.who.fill(0); s.who[0] = code; s.off = 0;
  for (let i = 0; i < N; i++) { s.px[i] = i ? -10 - (i % 3) : x; s.py[i] = i ? i - 3 : y; s.vx[i] = s.vy[i] = 0; s.act[i] = 0; }
  Object.assign(s.ball, { st: BALL.HELD, i: 0, from: -1, t: 30, out: 0 });
  return { s, h, inputs };
}
const fire = ({ s, h, inputs }, ms) => { h.hold = true; run(s, 33, inputs); assert.equal(s.act[0], ACT.SHOOT); h.hold = false; h.rel = ms; step(s, inputs); };

test('a person shoots: green goes in and counts 3 behind the line and 2 before it, late hits the board, a tap is no shot', () => {
  for (const [x, pts] of [[5.2, 3], [7.5, 2]]) {
    const g = alone(x); fire(g, GREEN * 1000); assert.equal(g.s.ball.out, OUT.SWISH);
    until(g.s, () => g.s.phase !== PHASE.LIVE, g.inputs); assert.equal(g.s.res.why, WHY.MADE); assert.deepEqual(g.s.score, [pts, 0]); assert.equal(g.s.next.team, 1);
    assert.ok(Math.abs(g.s.ball.x - RIM.x) < 0.1 && Math.abs(g.s.ball.y) < 0.1 && Math.abs(g.s.ball.z - RIM.z) < 0.15, 'it counts as it goes through the ring');
    const clock = g.s.clock; run(g.s, 30, g.inputs); assert.equal(g.s.clock, clock, 'the clock stands');
  }
  const b = alone(); fire(b, 740); assert.equal(b.s.ball.out, OUT.LONG); until(b.s, () => b.s.res.why === WHY.MISS, b.inputs); assert.deepEqual(b.s.score, [0, 0]);
  const c = alone(); c.h.hold = true; run(c.s, 3, c.inputs); c.h.hold = false; c.h.rel = 50; step(c.s, c.inputs); assert.equal(c.s.act[0], ACT.NONE); assert.equal(holder(c.s), 0);
});

test('on the move near the rim one press is a lay-up', () => {
  const g = alone(9.6, 0.5); g.h.x = 1; run(g.s, 18, g.inputs); g.h.hold = true; run(g.s, 2, g.inputs); g.h.hold = false;
  assert.ok([ACT.LAYUP, ACT.DUNK].includes(g.s.act[0])); until(g.s, () => [WHY.MADE, WHY.MISS].includes(g.s.res.why), g.inputs); assert.ok(g.s.ball.val === 2);
});

test('the shot clock: 14 s without a shot give the ball away', () => {
  const g = alone(0, 0); for (let i = 3; i < N; i++) { g.s.px[i] = -13; g.s.py[i] = i; } g.s.shot = 14 * HZ;
  let n = 0; while (g.s.phase === PHASE.LIVE && n < 900) { for (let i = 3; i < N; i++) g.s.px[i] = -13; step(g.s, g.inputs); n++; }
  assert.ok(Math.abs(n - 14 * HZ) <= 2, `${n / HZ} s`); assert.equal(g.s.res.why, WHY.LATE); assert.equal(g.s.next.team, 1);
});

test('pass to a player by his number, and the person goes with the ball; without it the button changes the player', () => {
  const g = alone(0, 0); g.s.px[2] = 5; g.s.py[2] = 3; g.h.pass = 2; step(g.s, g.inputs); assert.equal(g.s.ball.st, BALL.PASS); assert.equal(g.s.ball.i, 2);
  until(g.s, () => holder(g.s) >= 0, g.inputs); assert.equal(holder(g.s), 2); assert.ok(g.s.who[2] && !g.s.who[0]);
  const d = alone(0, 0); d.s.ball.i = 3; d.s.off = 1; d.s.px[3] = 0; d.s.px[0] = -9; d.s.px[1] = -2; d.s.py[1] = d.s.py[3] = 0; d.h.swap = 1; step(d.s, d.inputs); assert.ok(d.s.who[1] && !d.s.who[0]);
});

test('level after two halves: more time with a new tip-off, and the next basket ends it', () => {
  const s = create({ seed: 9, level: 1 }); until(s, () => s.phase === PHASE.LIVE); s.half = 2; s.clock = 1; s.score[0] = s.score[1] = 10;
  until(s, () => s.phase === PHASE.HALF); until(s, () => s.phase === PHASE.TIP); assert.equal(s.half, 3); assert.equal(dir(s, 0), 1); until(s, () => s.phase === PHASE.END);
  assert.ok(s.score[0] === s.score[1] ? s.clock === 0 : Math.abs(s.score[0] - s.score[1]) <= 3);
});

test('ends change at half-time', () => { const s = create({ seed: 3 }); until(s, () => s.half === 2 && s.phase === PHASE.LIVE); assert.equal(dir(s, 0), -1); assert.equal(dir(s, 1), 1); });

test('another browser goes on as the host from one packet, in the middle of a shot', () => {
  const a = create({ seed: 31, level: 2, line: 1 }), b = create(); until(a, () => a.ball.st === BALL.SHOT && a.ball.t === 12);
  unpack(b, pack(a)); const out = a.ball.out, shooter = a.ball.from; assert.equal(b.ball.out, out);
  const score = [...b.score], made = [OUT.SWISH, OUT.RATTLE, OUT.IN].includes(out); until(b, () => [WHY.MADE, WHY.MISS].includes(b.res.why) && b.ball.t < 2 || b.phase !== PHASE.LIVE);
  assert.equal(b.score[teamOf(shooter)] > score[teamOf(shooter)], made); until(b, () => b.phase === PHASE.END);
});

test('a guest stays with the host: 8 packets a second, his own player not pulled about, big errors not blended', () => {
  const code = codeOf('guest', 5), ih = new Map([[code, newInput()]]), ig = new Map([[code, newInput()]]), host = create({ seed: 5 }), guest = create({ seed: 5 });
  host.men[1] = guest.men[1] = [code];
  let worst = 0;
  for (let t = 0; t < 4000; t++) {
    const x = Math.sin(t / 50), y = Math.cos(t / 70); Object.assign(ih.get(code), { x, y }); Object.assign(ig.get(code), { x, y });
    step(host, ih); step(guest, ig, false);
    if (t % 8 === 0) { const me = guest.who.indexOf(code); sync(guest, pack(host), me); }
    if (host.phase === PHASE.LIVE && guest.phase === PHASE.LIVE) for (let i = 0; i < N; i++) worst = Math.max(worst, Math.hypot(guest.px[i] - host.px[i], guest.py[i] - host.py[i]));
  }
  assert.ok(worst < 1.5, `a player is ${worst.toFixed(2)} m off`);
  assert.equal(guest.ox.every((v) => Math.abs(v) <= 1.5), true);
  host.px[0] = guest.px[0] > 0 ? -9 : 9; sync(guest, pack(host), -1); assert.equal(guest.ox[0], 0);
});
