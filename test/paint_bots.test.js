// Last Jacket Standing: bots and the round's bookkeeping (src/modules/paint_bots.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../src/modules/paint_bots.js';
import * as R from '../src/modules/paint_rules.js';

const run = (W, until = 900) => { const ups = []; while (W.phase !== 3 && W.t < until) { W.t += 0.5; B.abstractStep(W, 0.5); ups.push(W.jackets.filter((j) => j.life === 0).length); } return ups; };

test('a whole round of 32 abstract bots: ends 9:00-11:15, never past the last close, never flat for 3 minutes', () => {
  const ends = [];
  for (let s = 1; s <= 50; s++) {
    const W = B.makeRound(s * 977, 1, s % 9, 0);
    W.phase = 2;
    const ups = run(W);
    assert.equal(W.phase, 3, `seed ${s} ends`);
    assert.ok(W.t <= R.LENGTH + R.BLEED, `seed ${s}: ${W.t} s`);
    assert.ok(W.winner >= 0 && W.jackets.some((j) => j.team === W.winner && j.place === 1));
    let flat = 0, at = 300;   // from 2:30 on
    for (let k = at; k < ups.length; k++) if (ups[k] !== ups[k - 1]) { flat = Math.max(flat, (k - at) / 2); at = k; }
    assert.ok(flat <= 180, `seed ${s}: the count stood still for ${flat} s`);
    const places = new Set(W.jackets.map((j) => j.place));
    assert.ok(!places.has(0), 'everyone has a place');
    ends.push(W.t);
  }
  ends.sort((a, b) => a - b);
  const median = ends[25];
  assert.ok(median >= 540 && median <= 675, `median end ${median} s`);
});

test('a copy of the round goes on the same: a new host takes over without a jolt', () => {
  const A = B.makeRound(4242, 2, 4, 0);
  A.phase = 2;
  while (A.t < 300) { A.t += 0.5; B.abstractStep(A, 0.5); }
  const Bc = structuredClone(A);
  for (let k = 0; k < 400; k++) { for (const W of [A, Bc]) { W.t += 0.5; B.abstractStep(W, 0.5); } }
  assert.deepEqual(JSON.parse(JSON.stringify({ ...Bc, taken: [...Bc.taken] })), JSON.parse(JSON.stringify({ ...A, taken: [...A.taken] })));
});

test('knock-outs: solo out, squads splatted, a squad goes out together, places and the winner', () => {
  const W = B.makeRound(1, 1, 3, 2);   // duos, two people in squad 0
  W.phase = 2;
  for (const j of W.jackets) j.landed = true;
  let ev = B.knock(W, 0, 5, 9);
  assert.deepEqual(ev, [{ i: 0, life: 1 }], 'splatted while the mate is up');
  ev = B.knock(W, 1, 5, 9);
  assert.deepEqual(ev.map((e) => [e.i, e.life]), [[1, 2], [0, 2]], 'the mate goes out, and the splatted one with him');
  assert.equal(W.jackets[0].place, 16, 'first squad out of 16: 16th');
  for (let t = 1; t < 15; t++) { B.knock(W, t * 2, -1); B.knock(W, t * 2 + 1, -1); }
  assert.equal(W.phase, 3);
  assert.equal(W.winner, 15);
  assert.equal(W.jackets[31].place, 1);
  assert.equal(W.jackets[2].place, 15);
  const S = B.makeRound(1, 1, 0, 1);
  S.phase = 2;
  assert.deepEqual(B.knock(S, 0), [{ i: 0, life: 2 }], 'solo: out at once');
  assert.equal(S.jackets[0].place, 32);
});

test('keepers: the nearest member, 60 m of hysteresis, a leaver hands back', () => {
  const W = B.makeRound(9, 1, 1, 2);
  for (const j of W.jackets) { j.landed = true; j.x = 5000; j.z = 5000; }
  const J = W.jackets[10];
  J.x = 0; J.z = 0;
  B.keepers(W, [{ r: 0, x: 150, z: 0 }, { r: 1, x: 900, z: 0 }]);
  assert.equal(J.keeper, 0);
  B.keepers(W, [{ r: 0, x: 150, z: 0 }, { r: 1, x: 120, z: 0 }]);
  assert.equal(J.keeper, 0, '30 m nearer is not enough');
  B.keepers(W, [{ r: 0, x: 150, z: 0 }, { r: 1, x: 80, z: 0 }]);
  assert.equal(J.keeper, 1, '70 m nearer takes it');
  B.keepers(W, [{ r: 0, x: 150, z: 0 }]);
  assert.equal(J.keeper, 0, 'the keeper left: the next near one');
  B.keepers(W, [{ r: 0, x: 260, z: 0 }]);
  assert.equal(J.keeper, 0, 'kept until 300 m');
  B.keepers(W, [{ r: 0, x: 320, z: 0 }]);
  assert.equal(J.keeper, -1, 'abstract again');
  B.keepers(W, [{ r: 0, x: 160, z: 0 }], 1);
  assert.equal(J.keeper, -1, 'a phone takes bots from 150 m');
  assert.equal(W.jackets[0].keeper, -1, 'people are never kept');
});

test('aim: a Sophomore bot hits a strafing target at 25 m 25-35% of the time; harder bots more', () => {
  const rate = (skill) => {
    const rand = R.rng(skill + 11);
    let hits = 0;
    const N = 20000, dist = 25, speed = 4, fly = dist / 80, miss = speed * fly * (1 - B.LEAD[skill]);   // m the lead falls short
    for (let i = 0; i < N; i++) {
      const [h, v] = B.aimError(skill, speed, dist, 5, rand), x = Math.tan(h) * dist + miss, y = Math.tan(v) * dist;
      if (Math.abs(x) < 0.35 && Math.abs(y) < 0.9) hits++;
    }
    return hits / N;
  };
  const [e, m, h] = [0, 1, 2].map(rate);
  assert.ok(m >= 0.25 && m <= 0.35, `Sophomore ${m}`);
  assert.ok(e < m && m < h, `${e} < ${m} < ${h}`);
  assert.ok(B.REACT[0] > B.REACT[1] && B.REACT[1] > B.REACT[2] && B.REACT[2] >= 0.25, "a Senior still waits a human beat");
  const r = R.rng(3), cold = B.aimError(1, 0, 20, 0, r), warmSpread = [], coldSpread = [];
  for (let i = 0; i < 4000; i++) { coldSpread.push(Math.abs(B.aimError(1, 0, 20, 0, r)[0])); warmSpread.push(Math.abs(B.aimError(1, 0, 20, 5, r)[0])); }
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  assert.ok(cold.length === 2 && mean(coldSpread) > mean(warmSpread) * 1.6, 'the first two shots are warnings');
});

test('the brain: dry ground first, then a fight, heals, a rinse, loot', () => {
  const Rg = R.rings(5), Z = R.zoneAt(Rg, 200), J = { x: Z.x, z: Z.z, clean: 100, coat: 0, tx: Z.x, tz: Z.z };
  const env = { Z, enemies: [], mates: [], items: [], soon: 100, heals: true };
  assert.equal(B.decide(J, env).mode, 'roam');
  const far = { ...J, x: Z.x + Z.r + 50, z: Z.z };
  assert.equal(B.decide(far, env).mode, 'dry');
  // the next circle shown, 200 m outside it, the Overspray not here yet: a mate down close by first, then dry ground
  const Z60 = R.zoneAt(Rg, 60), out = { ...J, x: Z60.nx + Z60.nr + 200, z: Z60.nz }, env60 = { ...env, Z: Z60, soon: 60 }, down = { i: 1, x: out.x + 10, z: out.z, d: 10, life: 1 };
  assert.equal(B.decide(out, env60).mode, 'dry');
  assert.equal(B.decide(out, { ...env60, mates: [down] }).mode, 'rinse');
  assert.equal(B.decide(out, { ...env60, mates: [{ ...down, d: 55 }] }).mode, 'dry', 'not one 55 m off');
  assert.equal(B.decide(far, { ...env, mates: [down] }).mode, 'dry', 'in the Overspray: dry ground first');
  const foe = { i: 3, x: J.x + 30, z: J.z, d: 30, seen: true };
  assert.equal(B.decide(J, { ...env, enemies: [foe] }).mode, 'fight');
  assert.equal(B.decide(J, { ...env, enemies: [{ ...foe, seen: false }] }).mode, 'roam', 'unseen: not a fight');
  assert.equal(B.decide({ ...J, clean: 40 }, env).mode, 'recover');
  assert.equal(B.decide(J, { ...env, mates: [{ i: 1, x: J.x + 10, z: J.z, d: 10, life: 1 }] }).mode, 'rinse');
  assert.equal(B.decide(J, { ...env, items: [{ id: 7, x: J.x + 5, z: J.z, d: 5, better: true }] }).mode, 'loot');
  assert.equal(B.decide(J, { ...env, mates: [{ i: 0, x: J.x + 50, z: J.z, d: 50, life: 0, human: true }] }).mode, 'follow', 'a bot squadmate stays near its person');
  assert.equal(B.pickMarker([R.K.BUCKET * 8, R.K.THEO * 8 + 2], 8), 0);
  assert.equal(B.pickMarker([R.K.BUCKET * 8, R.K.THEO * 8 + 2], 70), 1);
  assert.equal(B.pickMarker([0, 0], 10), -1);
});

test('the first minute: a bot looks round after landing before it takes anything, then takes one thing a second', () => {
  const W = B.makeRound(4242, 1, 0, 0);
  W.phase = 2;
  const landed = new Map(), first = new Map(), takes = new Map();
  while (W.t < 120) {
    const was = W.taken.slice();
    W.t += 0.5; B.abstractStep(W, 0.5);
    W.jackets.forEach((J, i) => { if (J.landed && !landed.has(i)) landed.set(i, W.t); });
    const now = W.taken.reduce((n, v, k) => n + (v && !was[k] ? 1 : 0), 0);
    if (now) for (const [i, J] of W.jackets.entries()) if (J.busy === W.t + B.LOOT_GAP) { if (!first.has(i)) first.set(i, W.t); takes.set(i, (takes.get(i) || 0) + 1); }
  }
  assert.ok(first.size > 10, `${first.size} bots took something`);
  for (const [i, t] of first) assert.ok(t - landed.get(i) >= B.LOOT_WAIT[0] - 0.5, `bot ${i}: first take ${t - landed.get(i)} s after landing`);
  for (const [i, n] of takes) assert.ok(n <= (120 - first.get(i)) / B.LOOT_GAP + 1, `bot ${i}: ${n} takes`);
});

test('squads: a person\'s bot squadmates stay aboard with them, fly with them and land beside them (under 8 m, clear of one another, then a step); solo bots fly their own way', () => {
  const W = B.makeRound(1084, 1, 6, 1);   // Squads · Freshman bots, one person: jacket 0, its squad 1-3
  W.roster = [{ code: 4242, j: 0, place: 0 }];
  W.phase = 1;
  const me = W.jackets[0];
  Object.assign(me, { bot: false, act: R.ACT.HIVE });
  const step = (t) => { W.t = t; const h = R.hiveAt(W.L, t); if (!me.landed) { me.x = h.x; me.z = h.z; } B.abstractStep(W, 0.5); };
  for (let t = 0.5; t < W.L.dur - 1; t += 0.5) step(t);
  for (const i of [1, 2, 3]) assert.ok(!W.jackets[i].landed && W.jackets[i].act === R.ACT.HIVE, `mate ${i} waits aboard`);
  assert.ok(W.jackets.slice(4).some((J) => J.landed), 'other squads jump on their own');
  Object.assign(me, { landed: true, act: R.ACT.IDLE, x: 2915, z: 150 });   // landed at Ponce Market
  step(W.L.dur);
  for (const i of [1, 2, 3]) { const J = W.jackets[i]; assert.ok(J.landed && Math.hypot(J.x - 2915, J.z - 150) < 11, `mate ${i} lands beside: ${J.x}, ${J.z}`); }
  for (let a = 0; a < 4; a++) for (let b = a + 1; b <= 4; b++) {   // the formation (with the leader as slot 4 at 0, 0): canopies 6.1 m wide never meet
    const p = (i) => (i === 4 ? [0, 0] : B.beside(0, 0, 0.7, i)), [ax, az] = p(a), [bx, bz] = p(b);
    assert.ok(Math.hypot(ax - bx, az - bz) > 6.5, `formation ${a}-${b}`);
  }
  assert.equal(B.leadOf(W, 5), null, 'no person in squad 1');
  const S = B.makeRound(1084, 1, 0, 1);
  S.roster = [{ code: 4242, j: 0, place: 0 }];
  assert.equal(B.leadOf(S, 1), null, 'solo: nobody leads');
});

test('the pouch: limits of its own, never down', () => {
  const j = { clean: 70, coat: 55 };
  R.usePouchOn(j, R.K.WIPES); assert.equal(j.clean, 80);
  R.usePouchOn(j, R.K.PONCHO); assert.equal(j.coat, 60);
  R.usePouchOn(j, R.K.LABCOAT); assert.equal(j.coat, 100);
  j.clean = 90; R.usePouchOn(j, R.K.WIPES); assert.equal(j.clean, 90);
  j.clean = 10; R.usePouchOn(j, R.K.RINSE); assert.equal(j.clean, 80);
});
