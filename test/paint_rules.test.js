// Last Jacket Standing: the rules (src/modules/paint_rules.js) and the baked spots (src/modules/paint_spots.js).
import test from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as R from '../src/modules/paint_rules.js';
import { BENCH, SCOOT, TRUCK } from '../src/modules/paint_spots.js';
import { RECTS } from '../src/regions/rects.js';
import { why, builtUp, siteCount, SITE_MIN, NEAR, LOOT_MAX } from './paint_spots.gen.mjs';

const { LOOT, CELLS, FINAL, BOUNDS } = R;

test('the Overspray: rings nest, stay in the box, end on a final spot, 675 s', () => {
  assert.equal(R.LENGTH, 675);
  const areas = new Set();
  for (let seed = 1; seed <= 1000; seed++) {
    const Rg = R.rings(seed * 7919);
    assert.equal(Rg.length, 7);
    for (let n = 0; n < 6; n++) {
      const a = Rg[n], b = Rg[n + 1];
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) + b.r <= a.r + 1e-9, `seed ${seed} ring ${n}`);
      assert.ok(a.x >= BOUNDS[0] && a.x <= BOUNDS[2] && a.z >= BOUNDS[1] && a.z <= BOUNDS[3], `centre ${n} in the box`);
    }
    const F = Rg[6];
    let on = false;
    for (let i = 0; i < FINAL.length; i += 2) if (FINAL[i] === F.x && FINAL[i + 1] === F.z) on = true;
    assert.ok(on, 'the last ring is a FINAL spot');
    areas.add(R.areaOf(F.x, F.z));
  }
  for (const a of [0, 1, 2, 3]) assert.ok(areas.has(a), `a round can end in ${R.AREAS[a]}`);
});

test('the Overspray clock and harm', () => {
  const Rg = R.rings(42), Z = {};
  R.zoneAt(Rg, 10, Z);
  assert.equal(Z.phase, 0); assert.equal(Z.r, 2000); assert.equal(Z.shrinking, false); assert.equal(Z.dps, 1);
  R.zoneAt(Rg, 120 + 45, Z);
  assert.ok(Z.shrinking && Math.abs(Z.r - 1500) < 1e-9);
  R.zoneAt(Rg, 675, Z);
  assert.equal(Z.r, 0); assert.equal(Z.dps, 14);
  R.zoneAt(Rg, 300, Z);
  assert.equal(R.sprayAt(Z, Z.x, Z.z), 0);
  assert.equal(R.sprayAt(Z, Z.x + Z.r + 1, Z.z), Z.dps);
  assert.equal(R.sprayAt(Z, BOUNDS[0] - 5, 0), Z.dps, 'outside the box hurts');
});

test('the same round everywhere: no sin, cos, atan2 or exp in the seeded parts', () => {
  const run = () => { const Rg = R.rings(9001), L = R.hiveLine(9001, Rg); return JSON.stringify([Rg, L, R.drops(9001, Rg), R.botAir(9001, 3, L), R.roll(9001, 17), R.cellItems(9001, 4)]); };
  const before = run(), saved = {};
  for (const f of ['sin', 'cos', 'atan2', 'exp', 'tan', 'atan']) { saved[f] = Math[f]; Math[f] = () => { throw new Error(`Math.${f} in a seeded part`); }; }
  try { assert.equal(run(), before); } finally { Object.assign(Math, saved); }
});

test('the Hive: a line through ring 1, in the box, at most 80 s, mostly 1.4 km from one region', () => {
  assert.deepEqual(R.RECTS, RECTS.map((r) => [...r]), 'RECTS as src/regions/rects.js');
  let far = 0;
  const dist = (rc, x, z) => Math.hypot(Math.max(rc[0] - x, 0, x - rc[2]), Math.max(rc[1] - z, 0, z - rc[3]));
  for (let seed = 1; seed <= 300; seed++) {
    const Rg = R.rings(seed * 131), L = R.hiveLine(seed * 131, Rg);
    assert.ok(L.dur <= 80 + 1e-9, `seed ${seed}: ${L.dur} s`);
    for (const [x, z] of [[L.ax, L.az], [L.bx, L.bz]]) assert.ok(x >= BOUNDS[0] - 1e-6 && x <= BOUNDS[2] + 1e-6 && z >= BOUNDS[1] - 1e-6 && z <= BOUNDS[3] + 1e-6);
    // the line passes within 500 m of ring 1's centre (unless the fallback line was taken)
    const B = Rg[1], t = (B.x - L.ax) * L.dx + (B.z - L.az) * L.dz, px = L.ax + L.dx * t, pz = L.az + L.dz * t;
    assert.ok(Math.hypot(px - B.x, pz - B.z) <= 500 + 1e-6, `seed ${seed} misses ring 1`);
    let near = [1e9, 1e9];
    for (let s = 0; s <= L.len; s += 50) for (const n of [0, 1]) near[n] = Math.min(near[n], dist(RECTS[n], L.ax + L.dx * s, L.az + L.dz * s));
    if (Math.max(...near) > 1400) far++;
    for (let i = 1; i < 32; i++) {
      const P = R.botAir(seed * 131, i, L), o = R.botAirAt(P, L, P.jt + P.dur + 1);
      assert.equal(o.act, 0);
      assert.ok(R.inBounds(o.x, o.z), 'a bot lands in the box');
      const t2 = (o.x - L.ax) * L.dx + (o.z - L.az) * L.dz, qx = L.ax + L.dx * t2, qz = L.az + L.dz * t2;
      assert.ok(Math.hypot(qx - o.x, qz - o.z) < 1000, 'within 1 km of the line');
    }
  }
  assert.ok(far > 150, `${far} of 300 lines keep 1.4 km from a region`);
});

test('spots: counts, the box, and never in a building, on a highway, on water or in an excluded place', () => {
  const nL = LOOT.length / 3, nC = CELLS.length / 2;
  assert.ok(nL >= 900 && nL + nC <= R.ID_DROPS, `${nL} loot + ${nC} cells fit the ids`);
  assert.ok(nC >= 60, `${nC} cells`);
  assert.ok(FINAL.length / 2 >= 40 && BENCH.length / 2 === 10 && SCOOT.length / 2 === 24 && TRUCK.length / 2 === 8);
  const per = [0, 0, 0, 0, 0];
  for (let i = 0; i < nL; i++) per[R.areaOf(LOOT[i * 3], LOOT[i * 3 + 1])]++;
  for (const [a, n] of per.entries()) assert.ok(n >= 120, `${R.AREAS[a]} has ${n} loot spots`);
  for (const [name, list, step, pad] of [['loot', LOOT, 3, 1.2], ['cell', CELLS, 2, 1.2], ['final', FINAL, 2, 10], ['bench', BENCH, 2, 1.2], ['scooter', SCOOT, 2, 1.2], ['truck', TRUCK, 2, 1.2]]) {
    for (let i = 0; i < list.length; i += step) {
      const x = list[i], z = list[i + 1], w = why(x, z, pad - 0.6);
      assert.equal(w, '', `${name} at ${x}, ${z}: ${w}`);
      assert.ok(R.inBounds(x, z));
    }
  }
  // most site fronts have a marker roll within 15 m in a typical round
  let sites = 0, armed = 0;
  for (const [, sx, sz, r] of R.SITES) {
    sites++;
    for (let i = 0; i < nL; i++) if ((LOOT[i * 3] - sx) ** 2 + (LOOT[i * 3 + 1] - sz) ** 2 < r * r && R.isMarker(R.kindOf(R.roll(7, i)))) { armed++; break; }
  }
  assert.ok(armed / sites >= 0.85, `${armed} of ${sites} sites have a marker`);
});

test('loot: dense where people are, at every named site, sparse in empty land; ids that never collide', () => {
  const nL = LOOT.length / 3, r = R.rng(2024);
  assert.ok(nL <= LOOT_MAX, `${nL} spots, at most ${LOOT_MAX}`);
  // built-up land: a spot within 60 m of all but a few points; the whole box: most points
  let bu = 0, buE = 0, all = 0, allE = 0;
  for (let k = 0; k < 3000; k++) {
    const x = BOUNDS[0] + r() * (BOUNDS[2] - BOUNDS[0]), z = BOUNDS[1] + r() * (BOUNDS[3] - BOUNDS[1]);
    let ok = false;
    for (let i = 0; i < LOOT.length && !ok; i += 3) ok = (LOOT[i] - x) ** 2 + (LOOT[i + 1] - z) ** 2 < NEAR * NEAR;
    all++; if (!ok) allE++;
    if (builtUp(x, z)) { bu++; if (!ok) buE++; }
  }
  assert.ok(bu > 1000 && buE / bu < 0.25, `built-up: ${(buE / bu * 100).toFixed(1)}% of points have no spot within ${NEAR} m`);
  assert.ok(allE / all < 0.4, `the whole box: ${(allE / all * 100).toFixed(1)}% without`);
  // every named site arms a squad: SITE_MIN spots (about 5 markers a round) and its Hive Cells
  for (const [i, S] of R.SITES.entries()) assert.ok(siteCount(LOOT, i) >= SITE_MIN, `${S[0]}: ${siteCount(LOOT, i)} spots`);
  for (const S of R.SITES) {   // markers on the ground and in Hive Cells, on average over ten rounds
    let markers = 0;
    const R2 = (S[3] + 20) ** 2;
    for (let seed = 1; seed <= 10; seed++) for (let s = 0; s < nL; s++) if ((LOOT[s * 3] - S[1]) ** 2 + (LOOT[s * 3 + 1] - S[2]) ** 2 < R2 && R.isMarker(R.kindOf(R.roll(seed, s)))) markers++;
    for (let c = 0; c < CELLS.length; c += 2) if ((CELLS[c] - S[1]) ** 2 + (CELLS[c + 1] - S[2]) ** 2 < R2) markers += 10;
    assert.ok(markers / 10 >= 4, `${S[0]}: ${markers / 10} markers a round`);
  }
  // ids: loot, cells, drops, contents and the free ring follow each other and fit the state's bits
  assert.equal(R.L_LOOT, nL);
  assert.equal(R.ID_DROPS, R.L_LOOT + R.L_CELLS);
  assert.equal(R.ID_CONTENT, R.ID_DROPS + 3);
  assert.equal(R.ID_FREE, R.ID_CONTENT + (R.L_CELLS + 3) * 3, 'three items for every Cell and Drop');
  assert.ok(R.IDS - R.ID_FREE >= 256, 'room for what leaves hands');
  assert.ok(R.CHUNKS * R.LOOT_CHUNK * 15 >= R.IDS && R.CHUNKS <= 24, `${R.CHUNKS} chunks carry ${R.IDS} ids`);
  const used = new Map(), mark = (id, what) => { assert.ok(id >= 0 && id < R.IDS, `${what} ${id} in range`); assert.ok(!used.has(id), `${what} ${id} is also ${used.get(id)}`); used.set(id, what); };
  for (let s = 0; s < R.L_LOOT; s++) mark(s, 'loot');
  for (let c = 0; c < R.L_CELLS; c++) mark(R.L_LOOT + c, 'cell');
  for (let d = 0; d < 3; d++) mark(R.ID_DROPS + d, 'drop');
  for (let b = 0; b < R.L_CELLS + 3; b++) for (let k = 0; k < 3; k++) mark(R.ID_CONTENT + b * 3 + k, 'content');
  for (let f = R.ID_FREE; f < R.IDS; f++) mark(f, 'free');
  assert.equal(used.size, R.IDS, 'no gaps');
});

test('the map names its districts at every zoom: MAP_NAMES has them all, so sites never repeat them', () => {
  const src = fs.readFileSync(new URL('../src/ui/places.js', import.meta.url), 'utf8');
  const districts = [...src.matchAll(/\['([A-Z][A-Za-z' -]+)',\s*(?:\[|[A-Z_]+)/g), ...src.matchAll(/name: '([^']+)', kind: 'district'/g)].map((m) => m[1]);
  assert.ok(districts.length >= 8, districts.join());
  for (const d of districts) assert.ok(R.MAP_NAMES.includes(d), `${d} is a district on the map`);
});

test('rolls: tier shares, rich sites, cells stable', () => {
  const tiers = [0, 0, 0, 0, 0], nL = LOOT.length / 3;
  let items = 0, empty = 0, richSum = 0, richN = 0, poorSum = 0, poorN = 0;
  for (let seed = 1; seed <= 10; seed++) for (let s = 0; s < nL; s++) {
    const c = R.roll(seed, s), f = LOOT[s * 3 + 2];
    if (!c) { empty++; continue; }
    items++;
    if (f & 4) continue;
    const k = R.kindOf(c);
    if (k === R.K.SWARM || k === R.K.BUCKET) {   // markers with every tier: the floor odds show unbent
      const t = R.tierOf(c);
      if (f & 3) { richSum += t; richN++; } else { poorSum += t; poorN++; tiers[t]++; }
    }
  }
  assert.ok(Math.abs(empty / (empty + items) - 0.2) < 0.02, 'a fifth of spots are empty');
  const all = tiers.reduce((a, b) => a + b, 0), want = [45, 30, 16, 7, 2];
  tiers.forEach((n, t) => assert.ok(Math.abs((n / all) * 100 - want[t]) < 4, `tier ${t}: ${(n / all * 100).toFixed(1)}%`));
  assert.ok(richSum / richN > poorSum / poorN + 0.1, 'rich sites hold better gear');
  for (let c = 0; c < 20; c++) {
    const a = R.cellItems(5, c);
    assert.deepEqual(a, R.cellItems(5, c));
    assert.ok(R.isMarker(R.kindOf(a[0])), 'a cell always holds a marker');
    for (const x of a) { const k = R.kindOf(x); if (R.isMarker(k)) { const [lo, hi] = R.MARKERS[k].tiers; assert.ok(R.tierOf(x) >= lo && R.tierOf(x) <= hi); } }
  }
  const D = R.drops(77, R.rings(77));
  assert.equal(D.length, 3);
  assert.ok(D[0].t < D[1].t && D[1].t < D[2].t && D[2].t < R.LENGTH);
  assert.equal(R.tierOf(R.dropItems(77, 0)[0]), 4, 'a Hive Drop holds a Grad marker');
});

test('damage: Coat first, the Overspray skips it, heads, the Bucket falls off', () => {
  const j = { clean: 100, coat: 30 };
  let h = R.hurt(j, 40);
  assert.deepEqual([j.clean, j.coat, h.broke], [90, 0, true]);
  R.hurt(j, 20, true);
  assert.equal(j.clean, 70);
  const j2 = { clean: 50, coat: 50 }; R.hurt(j2, 10, true); assert.deepEqual([j2.clean, j2.coat], [40, 50]);
  const pop = R.K.POP * 8, theo = R.K.THEO * 8 + 2, bucket = R.K.BUCKET * 8;
  assert.equal(R.ballDamage(pop, 10), 17);
  assert.equal(R.ballDamage(pop, 10, true), 17 * 1.5);
  assert.ok(Math.abs(R.ballDamage(theo, 100, true) - 75 * 1.12 * 1.6) < 1e-9);
  assert.equal(R.ballDamage(bucket, 5), 8.5);
  assert.ok(Math.abs(R.ballDamage(bucket, 12.01) - 8.5 * 0.5) < 0.01);
  assert.equal(R.ballDamage(bucket, 25), 0);
  assert.ok(R.ballDamage(R.K.SWARM * 8 + 4, 10) > R.ballDamage(R.K.SWARM * 8, 10), 'a Grad hits harder');
  assert.equal(R.balloonDamage(0), 50); assert.equal(R.balloonDamage(4.5), 15); assert.equal(R.balloonDamage(5), 0);
  for (const k of [1, 2, 3, 4]) assert.ok(R.maxHit(k * 8 + 4) >= R.ballDamage(k * 8 + 4, 0, true));
});

test('knock-outs, grit and the rinse', () => {
  assert.equal(R.knockOut(1, true), 2, 'solo: tagged out');
  assert.equal(R.knockOut(4, true), 1, 'a squad with someone up: splatted');
  assert.equal(R.knockOut(4, false), 2, 'nobody up: out');
  let g = R.GRIT, t = 0;
  while (g > 0) { g = R.gritStep(g, 0.1, false); t += 0.1; }
  assert.ok(Math.abs(t - 30) < 0.2);
  g = R.GRIT; t = 0;
  while (g > 0) { g = R.gritStep(g, 0.1, true); t += 0.1; }
  assert.ok(Math.abs(t - 10) < 0.2, 'three times as fast under fire');
  assert.equal(R.RINSE_UP, 30);
});

test('state: pack, check and unpack, every loot bit in CHUNKS chunks', () => {
  assert.ok(R.STATE_LEN <= 240 && R.STATE_LEN === 204);
  const W = { round: 3, t: 123.4, phase: 2, opt: 4, entrants: 32, alive: 17, winner: -1, mark: 5, roster: [{ code: 4321, j: 0, place: 0 }, { code: 222, j: 1, place: 9 }],
    jackets: Array.from({ length: 32 }, (_, i) => ({ team: i >> 1, life: i % 3, act: i % 8, x: -1999.75 + i * 100, z: 2599.5 - i * 50, yaw: (i * 0.4) % 6.28, clean: (i * 7) % 101, held: i % 5 })),
    taken: new Uint8Array(R.IDS), vehicles: Array.from({ length: 32 }, (_, i) => ({ x: i * 10 - 300, z: i * 5, yaw: (i * 0.2) % 6.2, driver: i % 3 ? 0 : i + 1 })) };
  for (let i = 0; i < R.IDS; i += 7) W.taken[i] = 1;
  const B = { roster: [], jackets: [], taken: new Uint8Array(R.IDS), vehicles: [] };
  for (let k = 0; k < R.CHUNKS; k++) {
    const n = R.pack(W, k);
    assert.equal(n.length, R.STATE_LEN);
    assert.ok(R.check(n), `chunk ${k} checks`);
    R.unpack(n, B);
  }
  assert.deepEqual([...B.taken], [...W.taken], `all ${R.IDS} loot bits`);
  assert.deepEqual(B.roster, W.roster);
  assert.equal(B.t, 123.4); assert.equal(B.alive, 17); assert.equal(B.winner, -1);
  for (let i = 0; i < 32; i++) {
    const a = W.jackets[i], b = B.jackets[i];
    assert.deepEqual([b.team, b.life, b.act, b.held], [a.team, a.life, a.act, a.held]);
    assert.ok(Math.abs(b.x - a.x) <= 0.125 && Math.abs(b.z - a.z) <= 0.125 && Math.abs(b.clean - a.clean) <= 3.4);
    const v = W.vehicles[i], u = B.vehicles[i];
    assert.ok(Math.abs(u.x - v.x) <= 0.1 && u.driver === v.driver);
  }
  const n = R.pack(W, 0);
  for (const bad of [[0, 1], [1, NaN], [5, 0], [3, 9], [R.HEAD + R.ROSTER * 2 + 3, R.PC * 14]]) { const m = n.slice(); m[bad[0]] = bad[1]; assert.equal(R.check(m), false, `refuses [${bad}]`); }
  assert.equal(R.check(n.slice(1)), false, 'refuses a bad length');
});

test('a shot decodes to the same balls in every browser', () => {
  const m = [5, R.K.BUCKET * 8 + 1, 1234, 56, -789, 1571, -50, 1, 0, 0, 0, 98765];
  const a = R.shotBalls(m, []).map((b) => ({ ...b })), b = R.shotBalls(m, []);
  assert.equal(a.length, 8, 'eight Bucket balls');
  assert.deepEqual(a, b);
  for (const ball of a) { assert.ok(Math.abs(Math.hypot(ball.vx, ball.vy, ball.vz) - 55) < 1e-6); assert.ok(ball.vx > 40, 'east'); }
  const s = R.shotBalls([5, R.K.SWARM * 8, 0, 0, 0, 0, 0, 3, 111, 300, 0, 1], []);
  assert.deepEqual(s.map((x) => x.at), [0, 0.111, 0.222]);
});
