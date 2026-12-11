// Whole games of baseball in node: the flight of the ball, the rules, the packet, a guest far away, and what a match looks like.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as S from '../src/modules/baseball_sim.js';
import { PARK } from '../src/landmarks/russ_chandler.js';

const { PHASE, WHY, ACT, HZ } = S;
const run = (s, until, most = 60 * 900, boss = true) => { for (let i = 0; i < most && !until(s); i++) S.step(s, boss); return s; };
const end = (s) => s.phase === PHASE.END, near = (a, b, d, what) => assert.ok(Math.abs(a - b) <= d, `${what || ''} ${a} is not ${b} +-${d}`);
const at = (n) => (s) => s.phase === PHASE.PICK && s.pitch.n === n;
/** A pitch is on its way to somebody who bats (code 7, team 0 or 1). */
const pitched = (o = {}) => { const s = S.create({ seed: 5, level: 1, ...o }); s.men[o.team ?? 1] = [7]; return run(s, (s) => s.phase === PHASE.PITCH); };
const force = (s, hit) => { Object.assign(s.hit, { mph: 90, up: 20, side: 45, d: 0.2, dive: 0, ...hit }); s.phase = PHASE.PLAY; s.tick = 0; return S.playOf(s); };

test('the walls are those of the ballpark, and nothing comes from the clock or from chance', () => {
  const a = (9.8 * Math.PI) / 180, [X, Z] = PARK.H;
  assert.equal(S.WALL.length, PARK.WALL.length);
  PARK.WALL.forEach(([x, z], i) => { near((x - X) * Math.sin(a) - (z - Z) * Math.cos(a), S.WALL[i][0], 0.02); near((x - X) * Math.cos(a) + (z - Z) * Math.sin(a), S.WALL[i][1], 0.02); });
  assert.ok(!/^import|Math\.random|Date\.|performance/m.test(readFileSync(new URL('../src/modules/baseball_sim.js', import.meta.url), 'utf8').replace(/^\/\/.*$/gm, '')));
  const play = () => JSON.stringify(S.pack(run(S.create({ seed: 77, level: 2 }), end)));
  assert.equal(play(), play());
});

test('the ball flies as physics says: 103 mph at 26 degrees goes about 430 feet and leaves the park', () => {
  const fly = (mph, up, side = 45) => S.fly({ mph, up, side, d: 0.2 }, 0, 0.9);
  near(fly(103, 26).land.feet, 430, 10); near(fly(95, 28).land.feet, 385, 10); near(fly(85, 20).land.feet, 303, 8);
  assert.ok(fly(105, 30).over > 0 && fly(80, 15).over < 0 && fly(110, 2).over < 0);
  for (let side = 2; side < 89; side += 3) for (const up of [-20, 3, 12, 25, 45, 68]) {   // what does not fly over the wall stays inside
    const F = fly(102, up, side); if (F.over >= 0) continue;
    for (let i = 0; i < F.n; i++) assert.ok(F.p[i * 3] < 106.2 && F.p[i * 3 + 1] < 102.8 && F.p[i * 3] > -0.2 && F.p[i * 3 + 1] > -9, `${up} ${side} ${F.p.slice(i * 3, i * 3 + 3)}`);
  }
});

test('a pitch comes where it was aimed, and each kind bends its own way', () => {
  const s = S.create({ seed: 3 }), way = [];
  for (let type = 0; type < 4; type++) {
    s.phase = PHASE.PICK; assert.ok(S.throwPitch(s, type, 0.1, 0.7, 0));
    const o = S.pitchAt(s, s.pitch.T); near(o.u, 0.1, 1e-6); near(o.v, 0.7, 1e-6); near(o.d, 0.22, 1e-6);
    const m = S.pitchAt(s, s.pitch.T / 2); way.push(m);
  }
  assert.ok(way[2].v > way[0].v + 0.1, 'the curve comes over the top'); assert.ok(way[3].u < way[0].u - 0.1, 'the slider starts inside and slips away');
  s.phase = PHASE.PICK; S.throwPitch(s, 0, 0, 0.8, 1); assert.ok(s.pitch.mph < 82);
  s.phase = PHASE.PICK; S.throwPitch(s, 0, 0.2, 1.05, 1); near(s.pitch.u, 0, 0.05, 'a bad throw drifts to the middle'); near(s.pitch.v, 0.775, 0.06);
});

test('early goes to the left, late to the right, under it up, and too far off is a miss', () => {
  assert.equal(S.meet(1, 0, 0, 0, 90).side, 45);
  assert.ok(S.meet(1, -40, 0, 0, 90).side < 15 && S.meet(1, 40, 0, 0, 90).side > 75);
  assert.ok(S.meet(1, 0, 0, 0.05, 90).up > 30 && S.meet(1, 0, 0, -0.05, 90).up < 0);
  assert.equal(S.meet(1, 90, 0, 0, 90), null); assert.equal(S.meet(1, 0, 0.3, 0, 90), null); assert.equal(S.meet(1, 0, 0, 0.12, 90), null);
  near(S.meet(1, 0, 0, 0, 90).mph, 100.6, 0.2);
});

// Runs a half of somebody who plays alone: bats with an error of t ms and a metres, or pitches to one place and stops the marker `off` the middle
let z = 1; const rnd = () => { z = (z + 0x6d2b79f5) | 0; let t = Math.imul(z ^ (z >>> 15), 1 | z); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, bell = () => (rnd() + rnd() + rnd() - 1.5) * 2;
function runs(level, o, N = 70) {
  let sum = 0;
  for (let m = 0; m < N; m++) {
    const s = S.create({ seed: m * 7919 + 13, level }), bats = o.t != null; s.men = [[7], []]; if (bats) { s.half = 1; s.off = 0; }
    for (let n = -1; s.half === (bats ? 1 : 0) && s.inning === 1 && !end(s); S.step(s)) {
      const p = s.pitch;
      if (!bats && s.phase === PHASE.PICK && s.who[0] === 7) S.throwPitch(s, p.n % 4, ...o.at, o.off);
      if (bats && s.phase === PHASE.PITCH && p.n !== n) { n = p.n; S.answer(s, n, S.inZone(p.u, p.v), bell() * o.t, p.u + bell() * o.a, p.v + bell() * o.a); }
    }
    sum += s.score[bats ? 0 : 1];
  }
  return sum / N;
}
test('who plays better gets more: the bat nearer to the ball and the moment, the marker nearer to the middle', () => {
  for (const level of [0, 1, 2]) {
    const bat = [[75, 0.085], [40, 0.05], [20, 0.025], [3, 0.003]].map(([t, a]) => runs(level, { t, a }));
    bat.forEach((v, i) => assert.ok(!i || v > bat[i - 1], `level ${level}, batting from clumsy to perfect: ${bat}`));
    const edge = [0.19, 0.55], middle = [0, 0.775], [a, b, c, d] = [[edge, 0.1], [edge, 1], [middle, 0.1], [middle, 1]].map(([at, off]) => runs(level, { at, off }));
    assert.ok(a < b && c < d && a < c, `level ${level}, pitching to the edge in the green and in the red, to the middle: ${a} ${b} ${c} ${d}`);
  }
});

test('after a hit the picture goes to where the runs come in and to the base the batter reached, and he is there', () => {
  for (const [hit, why, way] of [[{ mph: 78, up: 14 }, WHY.HIT1, 'ball home base'], [{ mph: 101, up: 14, side: 28 }, WHY.HIT2, 'ball home base'], [{ mph: 106, up: 30 }, WHY.HOMER, 'ball trot'], [{ mph: 93, up: 38 }, WHY.FLY, 'ball home'], [{ mph: 90, up: -8, side: 10 }, WHY.GROUND, 'ball']]) {
    const s = pitched(); s.was = s.on = [0, 0, 2]; const P = force(s, hit), seen = []; assert.equal(P.why, why);
    run(s, (s) => { const v = s.phase > PHASE.DEAD || s.phase < PHASE.PLAY ? '' : S.scene(s); if (v && v !== seen.at(-1)) { seen.push(v); if (v === 'home') assert.ok(S.playTime(s) < P.home - 1, 'before he comes'); } return !v; });
    assert.equal(seen.join(' '), way, JSON.stringify(hit));
    if (why > WHY.GROUND && why < WHY.HOMER) { const [x, y] = S.BASES[why - WHY.GROUND], m = P.way[9].slice(-2); near(Math.hypot(m[0] - x, m[1] - y), 0, 0.01); assert.ok(P.end / HZ < Math.max(P.way[9].at(-3), P.home, P.got.t / HZ) + 0.7, 'and then it is over'); }
  }
});

test('the rules: balls and strikes, runners, the last half, a draw', () => {
  let s = pitched(); s.balls = 3; s.on = [1, 2, 3]; s.was = [1, 2, 3]; s.pitch.u = 0.6; S.answer(s, s.pitch.n, 0); run(s, (s) => s.phase === PHASE.DEAD);
  assert.deepEqual([s.res.why, s.score[1], s.on.every(Boolean)], [WHY.WALK, 1, true]);
  s = pitched(); s.strikes = 2; s.pitch.u = 0; s.pitch.v = 0.8; S.answer(s, s.pitch.n, 0); run(s, (s) => s.phase === PHASE.DEAD);
  assert.deepEqual([s.res.why, s.outs, s.strikes, s.balls], [WHY.KOUT, 1, 1, 1]);
  s = pitched(); s.strikes = 2; force(s, { side: 120 }); run(s, (s) => s.phase === PHASE.DEAD); assert.deepEqual([s.res.why, s.strikes], [WHY.FOUL, 2], 'a foul is never the third strike');
  s = pitched(); s.was = s.on = [1, 0, 2]; assert.equal(force(s, { mph: 106, up: 30 }).why, WHY.HOMER); run(s, (s) => s.phase === PHASE.DEAD); assert.deepEqual([s.score[1], s.on], [3, [0, 0, 0]]);
  s = pitched(); s.was = s.on = [0, 0, 2]; let P = force(s, { mph: 93, up: 38 }); assert.equal(P.why, WHY.FLY); run(s, (s) => s.phase === PHASE.DEAD); assert.deepEqual([s.score[1], s.outs], [1, 1], 'the runner on third scores');
  s = pitched(); s.outs = 1; s.was = s.on = [0, 0, 2]; force(s, { mph: 93, up: 38 }); run(s, (s) => s.phase === PHASE.DEAD); assert.deepEqual([s.score[1], s.outs], [0, 2], 'not with the last out');
  s = pitched(); s.was = s.on = [0, 5, 0]; P = force(s, { mph: 92, up: 14, side: 28 }); assert.ok(P.why >= WHY.HIT1 && P.why <= WHY.HIT2, String(P.why)); run(s, (s) => s.phase === PHASE.DEAD); assert.equal(s.on[P.why - WHY.HIT1], 1);
  // home ahead after the visitors' last half: over
  s = S.create({ seed: 1 }); Object.assign(s, { phase: PHASE.DEAD, tick: 0, inning: 2, outs: 2, score: [1, 0] }); run(s, (s) => s.phase !== PHASE.DEAD); assert.equal(s.phase, PHASE.END);
  // a run that puts home ahead in its last half ends it, whatever the outs
  s = S.create({ seed: 1 }); Object.assign(s, { phase: PHASE.DEAD, tick: 0, inning: 2, half: 1, off: 0, outs: 0, score: [3, 2] }); run(s, (s) => s.phase !== PHASE.DEAD); assert.equal(s.phase, PHASE.END);
  // a tie: one more, then a draw
  s = S.create({ seed: 1 }); Object.assign(s, { phase: PHASE.DEAD, tick: 0, inning: 2, half: 1, off: 0, outs: 2 }); run(s, (s) => s.phase !== PHASE.DEAD); assert.deepEqual([s.phase, s.inning, s.off, s.on[1] > 0], [PHASE.BREAK, 3, 1, true]);
  Object.assign(s, { phase: PHASE.DEAD, tick: 0, half: 1, off: 0, outs: 2 }); run(s, (s) => s.phase !== PHASE.DEAD); assert.equal(s.phase, PHASE.END);
});

test('a dive at the right moment turns a hit into an out, at the wrong one it changes nothing', () => {
  let found = 0;
  for (let side = 3; side < 88 && found < 6; side += 2) for (const up of [-3, 4, 11, 18]) {
    const s = pitched(), P = force(s, { mph: 95, up, side }), w = S.diveWindow(s);
    if (!w) continue;
    found++;
    s.tick = w[0] - 1; assert.equal(S.dive(s, s.pitch.n, s.tick), false);
    s.tick = w[0] + 1; const was = []; for (let i = 0; i < 13; i++) was.push(S.manAt(s, i, {}));
    assert.ok(S.dive(s, s.pitch.n, s.tick)); assert.ok(S.playOf(s).why < P.why);
    for (let i = 0; i < 13; i++) { const m = S.manAt(s, i, {}); near(Math.hypot(m.x - was[i].x, m.y - was[i].y), 0, 0.01, 'nobody jumps'); }
    assert.equal(S.dive(s, s.pitch.n, s.tick), false, 'once');
  }
  assert.ok(found >= 4, String(found));
});

test('100 matches: they end in time, the numbers stay in the packet, nobody jumps about, and the scores are like baseball', () => {
  const A = {}, B = {}, was = [], W = {}, time = [], score = [0, 0];
  for (let m = 0; m < 100; m++) {
    const s = S.create({ seed: m * 911 + 3, level: m % 3 });
    let t = 0, phase = -1, count = 0;
    for (; !end(s); t++) {
      assert.ok(t < HZ * 600, `seed ${s.seed} does not end`);
      S.step(s);
      if (s.phase !== phase) { assert.ok(S.check(S.pack(s)), JSON.stringify(S.pack(s))); if (s.phase === PHASE.DEAD) W[s.res.why] = (W[s.res.why] || 0) + 1; }
      if (m < 12) for (let i = 0; i < 13; i++) {
        S.manAt(s, i, A); assert.ok(Number.isFinite(A.x + A.y + A.h + A.t + A.v) && Object.values(ACT).includes(A.act));
        if (s.phase === phase && s.phase === PHASE.PLAY && A.on) assert.ok(Math.hypot(A.x - was[i][0], A.y - was[i][1]) < 0.4, `man ${i} jumps in ${s.seed}`);
        was[i] = [A.x, A.y];
      }
      if (m < 12) { S.ballAt(s, B); assert.ok(B.i >= 0 || Number.isFinite(B.x + B.y + B.z)); }
      phase = s.phase; count = s.count;
    }
    assert.ok(count > 4); time.push(t / HZ); score[0] += s.score[0]; score[1] += s.score[1];
  }
  time.sort((a, b) => a - b);
  assert.ok(time[5] > 70 && time[50] < 240 && time[95] < 330, `${time[5]} ${time[50]} ${time[95]}`);
  for (const t of score) assert.ok(t / 100 > 0.8 && t / 100 < 4.5, String(score));
  for (const w of [WHY.BALL, WHY.STRIKE, WHY.MISS, WHY.FOUL, WHY.WALK, WHY.KOUT, WHY.FLY, WHY.GROUND, WHY.HIT1, WHY.HIT2, WHY.HOMER]) assert.ok(W[w] > 5, `${w}: ${W[w]}`);
});

test('somebody who never presses anything: the match still ends within five minutes or so', () => {
  for (let m = 0; m < 12; m++) { const s = S.create({ seed: m + 50, level: 1 }); s.men[0] = [7]; let t = 0; for (; !end(s); t++) S.step(s); assert.ok(t < 400 * HZ, String(t / HZ)); }
});

test('the packet is enough to go on from, in every phase', () => {
  const a = S.create({ seed: 4242, level: 1 });
  for (let i = 0, seen = -1; !end(a) && i < 30000; i++) {
    S.step(a);
    if (a.phase === seen) continue;
    seen = a.phase;
    const n = S.pack(a), b = S.create(), c = S.create(); assert.ok(S.check(n) && n.length <= 240); S.unpack(b, n); S.unpack(c, n); assert.deepEqual(S.pack(b), n);
    run(b, end); run(c, end); assert.deepEqual(S.pack(b), S.pack(c));
    for (let k = 0; k < 40; k++) S.step(a); const d = S.create(); S.unpack(d, S.pack(a)); const e = S.create(); S.unpack(e, S.pack(a)); run(d, (s) => s.phase === PHASE.DEAD); run(e, (s) => s.phase === PHASE.DEAD); assert.deepEqual(d.score, e.score);
  }
  const n = S.pack(a);
  assert.ok(!S.check(n.slice(1)) && !S.check([...n, 0]) && !S.check(null) && !S.check(n.map((v) => v + 0.5)));
  n.forEach((_, i) => assert.ok(!S.check(n.map((v, j) => (i === j ? 40000 : v))), String(i)));
});

// Host and guest with a delay between them. The guest bats and pitches for his side by his own clock.
test('a guest 200 ms away: his swings count as he made them, he is never thrown back, and both end with the same score', () => {
  for (const [seed, team] of [[11, 1], [12, 0], [13, 1], [14, 0]]) {
    const host = S.create({ seed, level: 1 }), guest = S.create({ seed, level: 1 }), me = 7, other = 9, lines = { up: [], down: [] }, DELAY = 12;
    host.men[team] = guest.men[team] = [me]; host.men[1 - team] = guest.men[1 - team] = [other];
    const order = (s) => s.pitch.n * 8 + s.phase;
    let t = 0, phase = -1, back = 0, last = 0, swings = 0, agreed = 0, sent = 0;
    const play = (s, code, act) => {   // both swing at most strikes, with errors
      const p = s.pitch, err = ((p.n * 37 + code * 11) % 13) - 6;
      if (s.phase === PHASE.PICK && s.who[0] === code && s.tick === 60) act(1, p.n, p.n % 4, 0.1, 0.8, 0.1);
      if (s.phase === PHASE.PITCH && s.who[1] === code && !s.swing.set) { if (S.inZone(p.u, p.v)) { if (s.tick >= p.T + err) act(2, p.n, 1, Math.round((err * 1000) / 60), p.u + err / 150, p.v - err / 100); } else if (s.tick > p.T + 6) act(2, p.n, 0, 0, 0, 0); }
    };
    const does = (s, [k, n, a, b, c, d]) => (k === 1 ? n === s.pitch.n && S.throwPitch(s, a, b, c, d) : S.answer(s, n, a, b, c, d));
    for (; !(end(host) && end(guest)) && t < 60 * 900; t++) {
      host.lag = host.who[1] === me ? 15 : 0; guest.lag = guest.who[1] === other ? 15 : 0;
      let dirty = false;
      while (lines.up[0]?.t <= t) { const m = lines.up.shift().m; if (does(host, m)) { dirty = true; if (m[0] === 2) agreed++; } }
      S.step(host, true); play(host, other, (...m) => { does(host, m); dirty = true; });
      if (dirty || host.phase !== phase || t - sent > 30) { lines.down.push({ t: t + DELAY, m: S.pack(host) }); phase = host.phase; sent = t; }
      while (lines.down[0]?.t <= t) S.hear(guest, lines.down.shift().m);
      S.step(guest, false); play(guest, me, (...m) => { assert.ok(does(guest, m)); lines.up.push({ t: t + DELAY, m }); if (m[0] === 2) swings++; });
      if (order(guest) < last) back++; last = order(guest);
    }
    assert.ok(end(host) && end(guest), `${seed} ends`); assert.deepEqual(guest.score, host.score, String(seed)); assert.equal(back, 0, `${seed}: thrown back ${back} times`); assert.ok(swings > 2 && agreed === swings, `${agreed} of ${swings} swings`);
  }
});

test('turns: with every batter the next one of each side, and the computer for an empty side', () => {
  const s = S.create(); s.men = [[1, 2, 3], [8, 9]]; s.off = 1;
  const seen = []; for (let k = 0; k < 4; k++) { s.order[1] = k; seen.push(S.turns(s).join()); }
  assert.deepEqual(seen, ['1,8', '2,9', '3,8', '1,9']); assert.equal(S.waits(s, 1), 0); assert.equal(S.waits(s, 8), 1);
  s.men = [[], [8]]; assert.deepEqual(S.turns(s), [0, 8]); assert.equal(S.waits(s, 5), -1);
  // a batter who is gone: the computer bats on for him at the next pitch
  const a = pitched(); a.men = [[], []]; run(a, (s) => s.phase === PHASE.PICK); S.step(a); assert.deepEqual(a.who, [0, 0]);
});
