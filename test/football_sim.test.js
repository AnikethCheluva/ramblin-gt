// The football match in numbers (src/modules/football_sim.js): rules, packets, two hosts in turn, a guest, and what a match looks like. Run: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/modules/football_sim.js';

const { PHASE, BALL, ACT, WHY, OFFENCE, N, YD, GOAL } = F, none = new Map(), avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const until = (s, phase, inputs = none, most = 60000) => { for (let n = 0; s.phase !== phase; n++) { assert.ok(n < most, `never reaches phase ${phase}`); F.step(s, inputs); } return s; };
const dice = (r) => () => ((r = (Math.imul(r ^ (r >>> 15), 0x2c1b3c6d) + 0x1b56c4e9) | 0) >>> 0) / 4294967296;
const at = (s, i) => [s.px[i], s.py[i]];
// to a play with the ball in the quarterback's hand. n: 5 is a person of the home team
function play(seed, offence, defence = 1, inputs = none, men = []) {
  const s = F.create({ seed, level: 1 }); s.men[0] = men;
  until(s, PHASE.PICK, inputs); s.play[0] = offence; s.play[1] = defence; until(s, PHASE.SET, inputs);
  if (men.length) { const i = inputs.get(men[0]); while (s.phase === PHASE.SET) { i.act = 1; F.step(s, inputs); } }
  until(s, PHASE.LIVE, inputs); while (s.ball.st !== BALL.HELD) F.step(s, inputs);
  return s;
}

test('the same seed gives the same match, another seed another one', () => {
  const a = F.create({ seed: 77, level: 1 }), b = F.create({ seed: 77, level: 1 }), c = F.create({ seed: 78, level: 1 }); let other = false;
  for (let n = 0; n < 6000; n++) { for (const s of [a, b, c]) F.step(s, none); if (n % 50 === 0) { assert.deepEqual(F.pack(a), F.pack(b)); other ||= F.pack(a).join() !== F.pack(c).join(); } }
  assert.ok(other);
});

test('a packet holds the whole match: what is unpacked goes on the same way', () => {
  const a = F.create({ seed: 5, level: 2 }), b = F.create({ seed: 1, level: 0 }), far = [];
  for (let n = 0; a.phase !== PHASE.END; n++) {
    F.step(a, none);
    if (n % 700) continue;
    const p = F.pack(a); assert.ok(F.check(p), p.join()); assert.equal(p.length, 154); assert.ok(p.every((v) => v >= -32768 && v <= 32767));
    F.unpack(b, p); const q = F.pack(b); p.forEach((v, i) => assert.ok(Math.abs(v - q[i]) <= (i >= 42 && i < 140 && (i - 42) % 7 === 5 ? 2 : 0), `place ${i}: ${v} ${q[i]}`));
    const c = structuredClone(a);
    for (let k = 0; k < 120 && c.phase === b.phase; k++) { F.step(c, none); F.step(b, none); }
    assert.deepEqual([...c.score], [...b.score]);
    if (c.phase === b.phase && c.ball.i === b.ball.i) { let m = 0; for (let i = 0; i < N; i++) m += Math.hypot(c.px[i] - b.px[i], c.py[i] - b.py[i]) / N; far.push(m); }
  }
  assert.ok(avg(far) < 0.3 && Math.max(...far) < 1.5, `${far.map((v) => v.toFixed(2))} m apart after 2 s`);   // two centimetres can send a runner the other way round a man
});

test('wrong packets are refused', () => {
  const s = play(3, 1), p = F.pack(s), bad = (i, v) => { const q = [...p]; q[i] = v; return q; };
  assert.ok(F.check(p));
  for (const q of [null, 'x', {}, [], p.slice(1), [...p, 0], ...[0, 1, 4, 9, 20, 21, 40, 42, 48, 153].flatMap((i) => [NaN, 1e9, -1e9, 0.5, '1', null, undefined, Infinity].map((v) => bad(i, v)))]) assert.equal(F.check(q), false);
  assert.equal(F.check(bad(12, -1)), false, 'a play without a card'); assert.equal(F.check(bad(21, -1)), false, 'held by nobody'); assert.equal(F.check(bad(1, PHASE.KICK)), false);
  { const q = bad(20, BALL.KICK); q[31] = 50; assert.equal(F.check(q), false, 'a kick in the middle of a play would never end'); }
  { const t = F.create({ seed: 9 }); until(t, PHASE.FLY); const q = F.pack(t); assert.ok(F.check(q)); q[20] = BALL.HELD; q[21] = 3; q[31] = 0; assert.equal(F.check(q), false, 'a kick that somebody holds'); }
  const r = dice(4), t = F.create({ seed: 1 });   // whatever passes the check can be played on
  for (let n = 0; n < 400; n++) { const q = [...p]; for (let k = 0; k < 4; k++) q[(r() * 154) | 0] = (r() * 80 - 20) | 0; if (!F.check(q)) continue; F.unpack(t, q); for (let k = 0; k < 30; k++) F.step(t, none, k % 2 > 0); assert.ok(t.px.every(Number.isFinite)); }
});

test('two hosts in turn finish a match', () => {
  let a = F.create({ seed: 12, level: 1 }), b = F.create({ seed: 1, level: 1 }), n = 0;
  while (a.phase !== PHASE.END) { F.step(a, none); if (++n % 600 === 0) { F.unpack(b, JSON.parse(JSON.stringify(F.pack(a)))); [a, b] = [b, a]; } assert.ok(n < 40000); }
});

test('the rules: downs, scores, sides, clock', () => {
  const seen = new Set();
  for (let m = 0; m < 15; m++) {
    const s = F.create({ seed: 300 + m, level: m % 3 }); let score = [0, 0], old = null;
    while (s.phase !== PHASE.END) {
      const phase = s.phase, before = { off: s.off, los: s.los, ltg: s.ltg, down: s.down };
      F.step(s, none);
      if (s.phase === phase) continue;
      if (s.phase === PHASE.DEAD) {
        const { why, i } = s.res, t = i < 7 ? 0 : 1, gain = [s.score[0] - score[0], s.score[1] - score[1]], want = [0, 0]; seen.add(why + (phase === PHASE.FLY && !s.down ? ' after' : ''));
        if (why === WHY.TOUCHDOWN) { want[t] = 6; assert.ok(F.dir(t) * s.ball.x >= GOAL - 0.01); } if (why === WHY.SAFETY) want[1 - s.off] = 2; if (why === WHY.GOOD) want[s.off] = s.down ? 3 : 1;
        assert.deepEqual(gain, want); score = [...s.score]; old = { ...before, why, next: { ...s.next } };
      }
      if (s.phase === PHASE.PICK && old) {
        const d = F.dir(s.off); assert.ok(s.down >= 1 && s.down <= 4); assert.ok(d * (s.ltg - s.los) > 0, 'the line to gain is ahead');
        if (old.next.kind === 0) { assert.equal(s.off, old.off); if (d * (s.los - old.ltg) > 0) assert.equal(s.down, 1); else if (s.down !== 1) { assert.equal(s.down, old.down + 1); assert.equal(s.ltg, old.ltg); seen.add('down' + s.down); } }
        if (old.next.kind === 2 && [WHY.INTERCEPTED, WHY.PUNT, WHY.DOWNS, WHY.GOOD, WHY.MISSED, WHY.TOUCHBACK].includes(old.why)) { assert.equal(s.off, 1 - old.off); assert.equal(s.down, 1); }
      }
      if (s.phase === PHASE.BREAK) { seen.add('half' + s.half); assert.equal(s.clock, s.half === 3 ? 3600 : 7200); old = null; }
    }
    if (s.half === 3) { const gap = Math.abs(s.score[0] - s.score[1]); assert.ok([0, 2, 3, 6].includes(gap)); if (gap) seen.add('won in extra time'); }
  }
  for (const k of [WHY.TACKLE, WHY.INCOMPLETE, WHY.TOUCHDOWN, WHY.INTERCEPTED, WHY.GOOD, WHY.GOOD + ' after', WHY.PUNT, 'down2', 'down3', 'down4', 'half2', 'half3']) assert.ok(seen.has(k) || seen.has(String(k)), `never seen: ${k}`);
});
test('the rare ends: safety, out of bounds, four failed downs, touchback, missed kick', () => {
  const end = (set) => { const s = play(21, 1); set(s); F.step(s, none); until(s, PHASE.DEAD); return s; };
  let s = end((s) => { s.px[0] = -GOAL - 1; s.grip = 13; s.px[7] = -GOAL - 0.2; s.py[7] = s.py[0]; }); assert.equal(s.res.why, WHY.SAFETY); assert.deepEqual([...s.score], [0, 2]); assert.equal(s.next.team, 1);
  s = end((s) => { s.py[0] = 25; }); assert.equal(s.res.why, WHY.OUT); assert.equal(s.by, 6); assert.equal(s.next.kind, 0);
  s = end((s) => { s.down = 4; s.py[0] = 25; }); assert.equal(s.res.why, WHY.DOWNS); assert.equal(s.next.team, 1); assert.equal(s.next.kind, 2);
  const kick = (los, down, y) => { const s = F.create({ seed: 4 }); until(s, PHASE.PICK); s.los = los; s.ltg = los + 9; s.down = down; s.play[0] = 4; until(s, PHASE.FLY); if (y !== undefined) s.ball.y1 = y; return until(s, PHASE.DEAD); };
  s = kick(10, 4); assert.equal(s.res.why, WHY.TOUCHBACK); assert.ok(Math.abs(s.next.x - (GOAL - 20 * YD)) < 0.01); assert.equal(s.next.team, 1);
  s = kick(30, 4, 9); assert.equal(s.res.why, WHY.MISSED); assert.ok(s.next.x <= GOAL - 20 * YD + 0.01); s = kick(30, 4, 0); assert.equal(s.res.why, WHY.GOOD); assert.deepEqual([...s.score], [3, 0]); assert.ok(Math.abs(s.next.x - 10 * YD) < 0.01);
});

test('a first down in the last metre before the goal line counts on every try', () => {
  for (const down of [1, 2, 3, 4]) for (const ltg of [GOAL - 0.55, GOAL - 1, GOAL - 3]) {
    const s = play(5, 0); while (s.ball.i === 0) F.step(s, none);
    Object.assign(s, { down, ltg, los: ltg - 10 * YD, clock: 3000, grip: 13 }); s.px.fill(20); s.px[1] = GOAL - 0.2; s.py[1] = 0; s.px[8] = s.px[1] + 0.1; s.py[8] = 0.5; s.vx.fill(0);
    until(s, PHASE.DEAD); assert.equal(s.res.why, WHY.TACKLE); assert.ok(F.gained(s)); until(s, PHASE.PICK);
    assert.deepEqual([s.off, s.down, s.ltg], [0, 1, GOAL]); assert.ok(s.los < GOAL && F.check(F.pack(s)));
  }
});

test('the last seconds: anybody may kick for 3 points on any down, and the clock stands after a pass that is not caught', () => {
  const at = (down, clock, yd, men = []) => { const s = F.create({ seed: 4, level: 2 }); s.men[0] = men; until(s, PHASE.PICK); Object.assign(s, { down, clock, los: GOAL - yd * YD, ltg: GOAL - (yd - 10) * YD }); s.res.why = WHY.TACKLE; return s; };
  assert.ok(F.mayKick(at(4, 7000, 80))); assert.ok(F.mayKick(at(1, 600, 20))); assert.ok(!F.mayKick(at(1, 600, 50))); assert.ok(!F.mayKick(at(1, 1300, 20)));
  for (const [clock, ok] of [[600, true], [1500, false]]) { const inp = F.newInput(), s = at(2, clock, 20, [5]); inp.pick = 5; const m = new Map([[5, inp]]); F.step(s, m); assert.equal(s.play[0] === 4, ok); }
  for (const half of [1, 2]) for (const diff of [0, -3]) { const s = at(1, 360, 20); s.half = half; s.score = [10 + diff, 10]; while (s.phase === PHASE.PICK && s.clock) F.step(s, none); assert.equal(s.phase, PHASE.KICK, `half ${half}, ${diff}`); }
  for (const [why, clock, stop] of [[WHY.INCOMPLETE, 1500, true], [WHY.OUT, 1500, true], [WHY.TACKLE, 1500, false], [WHY.INCOMPLETE, 2500, false]]) { const s = at(2, clock, 50); s.res.why = why; for (let n = 0; n < 30; n++) F.step(s, none); assert.equal(s.clock === clock, stop); }
});

test('the keys 1 2 3 go from left to right at the line-up, whichever way the play is mirrored', () => {
  for (const by of [-4, 4]) for (const off of [0, 1]) for (const card of [1, 2, 3]) {
    const s = F.create({ seed: 2 }); until(s, PHASE.PICK); Object.assign(s, { off, by, los: 0, ltg: F.dir(off) * 9 }); s.side = by * F.dir(off) > 0.5 ? -1 : 1; s.play = [card, 1]; until(s, PHASE.SET);
    const x = F.targets(s).map((k) => F.dir(off) * s.py[off * 7 + k]); assert.ok(x[0] < x[1] && x[1] < x[2], x.join());
  }
});

test('more than seven on a side: nobody waits longer than he is told', () => {
  for (const n of [8, 11, 14, 24]) {
    const s = F.create({ seed: n, level: 0 }), all = Array.from({ length: n }, (_, i) => i + 1), due = new Map(); s.men[0] = all; let drive = 0;
    while (s.phase !== PHASE.END) {
      F.step(s, none); if (s.phase !== PHASE.PICK || s.tick !== 1) continue;
      const now = s.poss[0] + s.poss[1]; if (now === drive) continue; drive = now;
      for (const c of all) if (s.who.includes(c)) due.delete(c); else { const k = drive + F.waits(s, c); assert.ok(!due.has(c) || due.get(c) === k, 'the number he was told holds'); due.set(c, k); }
      for (const [c, k] of due) assert.ok(k > drive, `${c} of ${n} waits too long`);
    }
    assert.equal(new Set(s.who.slice(0, 7)).size, 7);
  }
});

test('a person: picks, snaps, throws to the man he named, becomes him, changes with Q, kicks, leaves', () => {
  const me = F.newInput(), inputs = new Map([[5, me]]), got = [];
  for (const pass of [1, 2, 3]) {
    const s = play(40 + pass, 1, 2, inputs, [5]); assert.equal(F.mineOf(s, 5), 0); assert.equal(F.caller(s, 0), 5);
    while (s.tick < 100) F.step(s, inputs);
    me.pass = pass; F.step(s, inputs); assert.equal(me.pass, 0, 'the press is used'); assert.equal(s.act[0], ACT.THROW); const to = F.targets(s)[pass - 1]; assert.equal(s.ball.from, to);
    while (s.ball.st === BALL.HELD) F.step(s, inputs); assert.equal(s.ball.i, to); assert.equal(s.ball.from, 0);
    while (s.ball.st === BALL.PASS) F.step(s, inputs);
    if (s.ball.st === BALL.HELD && s.ball.i === to) { got.push(to); assert.equal(F.mineOf(s, 5), to); }
  }
  assert.ok(got.length, 'no pass was caught');
  let s = play(50, 0, 1, inputs, [5]); while (s.ball.i === 0) F.step(s, inputs); assert.equal(F.mineOf(s, 5), 1, 'the runner after the hand-over');
  me.x = 1; me.run = true; const x = s.px[1]; for (let n = 0; n < 30; n++) F.step(s, inputs); assert.ok(s.px[1] > x + 1.5); me.x = 0; me.run = false;
  s = F.create({ seed: 9 }); s.men[0] = [5, 6, 7]; until(s, PHASE.PICK, inputs); assert.deepEqual([F.mineOf(s, 5), F.mineOf(s, 6), F.mineOf(s, 7)], [0, 4, 6]);
  s.men[0] = [6, 7]; F.step(s, inputs); assert.equal(F.mineOf(s, 5), -1); until(s, PHASE.END, inputs);   // nobody left who presses anything: the match ends all the same
  s = F.create({ seed: 9 }); s.men[1] = [5]; s.off = 0; until(s, PHASE.LIVE, inputs); const was = F.mineOf(s, 5); assert.equal(was, 10); s.px[11] = s.ball.x; me.swap = 1; F.step(s, inputs); assert.notEqual(F.mineOf(s, 5), was); assert.ok(F.mineOf(s, 5) >= 7);
  for (const [tick, good] of [[F.HZ * 1.25 + 57, true], [F.HZ * 1.25 + 28, false]]) {   // the arrow in the middle, and at its end
    s = F.create({ seed: 9 }); s.men[0] = [5]; until(s, PHASE.PICK, inputs); s.los = 25; s.ltg = 34; s.down = 4; s.play[0] = 4; until(s, PHASE.KICK, inputs);
    while (s.tick < tick + 12) F.step(s, inputs); me.act = tick; F.step(s, inputs);   // the press of a guest comes late and names its tick
    assert.equal(s.phase, PHASE.FLY); until(s, PHASE.DEAD, inputs); assert.equal(s.res.why, good ? WHY.GOOD : WHY.MISSED);
  }
});

// A person who is slow, aims badly and picks any card
function person(seed) {
  const r = dice(seed * 7919 + 13), seen = []; let plan = {}, count = -1;
  return (s, inp) => {
    const me = F.mineOf(s, 5), b = s.ball; inp.x = inp.y = 0; inp.run = false;
    if (s.count !== count) { count = s.count; plan = { card: 1 + ((r() * 4) | 0), def: 1 + ((r() * 3) | 0), when: 60 + r() * 120, snap: 40 + r() * 60, pass: 110 + r() * 60, kick: 132 + ((r() * 3) | 0) * 57 + (r() + r() - 1) * 14 }; }
    seen.push([...s.px, ...s.py]); if (seen.length > 21) seen.shift();   // 0.35 s late
    const P = seen[0];
    if (s.phase === PHASE.PICK && s.tick > plan.when && F.caller(s, 0) === 5 && s.play[s.off] < 0) inp.pick = s.off ? plan.def : s.down === 4 ? 5 : plan.card;
    if ((s.phase === PHASE.SET && s.tick > plan.snap) || (s.phase === PHASE.KICK && s.tick >= plan.kick)) inp.act = 1;
    if (s.phase !== PHASE.LIVE || me < 0 || b.st !== BALL.HELD) return;
    if (b.i === me && !s.off && !me && s.px[0] <= s.los) {
      const t = F.targets(s); if (!t.length || plan.done || s.tick < plan.pass) return;
      plan.done = true; let best = -9; t.forEach((k, j) => { const g = F.openness(s, k) + (r() - 0.5) * 1.5; if (g > best) { best = g; inp.pass = j + 1; } });
    } else if (b.i === me) {
      let m = 7, o = -1; for (let j = 7; j < 14; j++) { const g = Math.hypot(P[j] - s.px[me], P[j + N] - s.py[me]); if (g < m && P[j] > s.px[me] - 1) { m = g; o = j; } }
      inp.x = 1; inp.run = true; if (o >= 0) inp.y = -Math.sign(P[o + N] - s.py[me] || 1) * 0.8 * (Math.abs(s.py[me]) > 20 ? -0.3 : 1); if (m < 2 && r() < 0.04) inp.act = 1;
    } else if (s.off && (b.i !== 7 || s.tick > 150)) {
      const x = P[b.i] - s.px[me], y = P[b.i + N] - s.py[me], l = Math.hypot(x, y) || 1; inp.x = x / l; inp.y = y / l; inp.run = true; if (l < 1.6 && r() < 0.06) inp.act = 1; if (l > 12 && r() < 0.02) inp.swap = 1;
    }
  };
}
test('Freshman is easy, Sophomore about even, Senior hard, for a clumsy person', () => {
  const wins = [0, 1, 2].map((level) => {
    let w = 0;
    for (let m = 0; m < 16; m++) { const s = F.create({ seed: 9000 + m, level }), inp = F.newInput(), map = new Map([[5, inp]]), act = person(m + 1); s.men[0] = [5]; for (let n = 0; s.phase !== PHASE.END; n++) { assert.ok(n < 45000); act(s, inp); F.step(s, map); } if (s.score[0] > s.score[1]) w++; }
    return w / 16;
  });
  assert.ok(wins[0] >= 0.7 && wins[1] >= 0.3 && wins[1] <= 0.65 && wins[2] <= 0.35, wins.join(' '));
});

test('30 matches of computer against computer look like football', () => {
  const points = [], minutes = [], run = []; let tries = 0, caught = 0, stolen = 0;
  for (let m = 0; m < 30; m++) {
    const s = F.create({ seed: 1001 + m, level: 1 }); let n = 0;
    while (s.phase !== PHASE.END) {
      const { phase, tick } = s, st = s.ball.st, [x, y] = at(s, m % N); F.step(s, none); n++;
      assert.ok(s.tick <= 15 * F.HZ && n < 8 * 3600, 'stuck');
      if (s.phase === phase) assert.ok(Math.hypot(s.px[m % N] - x, s.py[m % N] - y) < 0.85, 'an athlete jumps');
      if (phase === PHASE.LIVE && st === BALL.HELD && s.ball.st === BALL.PASS) tries++;
      if (phase === PHASE.LIVE && st === BALL.PASS && s.ball.st === BALL.HELD) if ((s.ball.i < 7 ? 0 : 1) === s.off) caught++; else stolen++;
      if (phase === PHASE.LIVE && s.phase === PHASE.DEAD) if (OFFENCE[s.play[0]].run) run.push(s.res.yd);
    }
    points.push(...s.score); minutes.push(n / 3600);
  }
  const say = `points ${avg(points).toFixed(1)}, caught ${(100 * caught / tries).toFixed(0)}%, intercepted ${(100 * stolen / tries).toFixed(1)}%, run ${avg(run).toFixed(1)} yd, ${avg(minutes).toFixed(2)} min`;
  assert.ok(avg(points) > 9 && avg(points) < 24 && caught / tries > 0.5 && caught / tries < 0.72 && stolen / tries > 0.01 && stolen / tries < 0.08 && avg(run) > 3 && avg(run) < 6.5 && avg(minutes) > 4.4 && avg(minutes) < 6.5, say);
});

test('a guest behind a line of 70 ms with lost packets sees a smooth match and the same score', () => {
  const h = F.create({ seed: 71, level: 1 }), g = F.create({ seed: 71, level: 1 }), hi = F.newInput(), gi = F.newInput(), H = new Map([[5, hi]]), G = new Map([[5, gi]]), up = [], down = [], r = dice(3), X = new Float32Array(2 * N);
  h.men[1] = [5]; g.men[1] = [5]; let last = -1, rough = 0;
  for (let t = 0; h.phase !== PHASE.END; t++) {
    assert.ok(t < 45000);
    const me = F.mineOf(g, 5); gi.x = gi.y = 0; gi.run = false;
    if (g.phase === PHASE.PICK && g.tick === 100) gi.pick = g.off ? (g.down === 4 ? 5 : 1 + (g.count % 4)) : 1 + (g.count % 3);
    if (g.phase === PHASE.SET && g.tick === 45) gi.act = 1;
    if (g.phase === PHASE.LIVE && me >= 0) if (g.ball.st === BALL.HELD && g.ball.i === me && me === 7) { if (g.tick === 130) gi.pass = 1 + (g.count % 3); } else { gi.x = g.off ? -1 : Math.sign(g.ball.x - g.px[me]); gi.y = Math.sign(Math.sin(t / 40)) * 0.6; gi.run = true; }
    up.push([t + 4, { ...gi }]); while (up[0]?.[0] <= t) { const i = up.shift()[1]; Object.assign(hi, { x: i.x, y: i.y, run: i.run }); for (const k of ['act', 'pass', 'pick']) if (i[k]) hi[k] = i[k]; }
    F.step(h, H); F.step(g, G, false);
    if (h.phase !== last || t % (h.phase === PHASE.LIVE ? 8 : 15) === 0) { if (h.phase !== last || r() > 0.05) down.push([t + 4, F.pack(h)]); last = h.phase; }
    while (down[0]?.[0] <= t) F.sync(g, down.shift()[1], F.mineOf(g, 5));
    for (let i = 0; i < N; i++) { const x = g.px[i] + g.ox[i], y = g.py[i] + g.oy[i], d = Math.hypot(x - X[i], y - X[i + N]); X[i] = x; X[i + N] = y; if (t > 5) { assert.ok(d < 1, `${d.toFixed(1)} m in a frame, phase ${g.phase}`); if (d > 0.35) rough++; } }
    if (g.phase === h.phase && g.tick > 10) assert.deepEqual([...g.score], [...h.score]);
  }
  assert.ok(rough < 60, `${rough} rough frames`);
});
