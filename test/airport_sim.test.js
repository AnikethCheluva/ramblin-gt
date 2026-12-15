// The simulated day at the airport (src/airport/sim.js), one whole day for each of three seeds (a winter, a summer and a spring
// day): airliners move as airliners (no flips, no turns on the spot, gentle turns), the field is as busy as Atlanta's, the class
// mix holds and the flow changes at most once a day.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import * as THREE from 'three';
import { build, schemeOf } from '../src/airport/airliners.js';
import { createGse } from '../src/airport/gse.js';
import { LEN, MIX, atlHour, createSim, dayOf } from '../src/airport/sim.js';

const P = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../assets/airport/paths.json.gz', import.meta.url))));
const sim = createSim(P);
const DAYS = ['2026-12-14T17:00:00Z', '2026-07-04T17:00:00Z', '2027-03-20T17:00:00Z'].map((s) => dayOf(Date.parse(s)));
const deg = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * 180 / Math.PI;

for (const d of DAYS) {
  const list = sim.events(d), begin = d * 86400 + 9 * 3600;

  test(`day ${d}: on the ground no flips, no turns on the spot, no turn faster than 15 degrees a second, no jumps in speed`, () => {
    const o = {}, p = {}, bad = { flip: [], spot: [], rate: [], node: [], jump: [] };
    let worst = 0, hard = 0;
    for (const e of list) {
      const K = sim.track(e);
      for (let s = K[0][0], pv = -1; s < K.at(-1)[0]; s += 0.5) {
        sim.at(K, s, o); sim.at(K, s + 0.5, p);
        if (o.air || p.air) { pv = -1; continue; }
        const turn = deg(p.yaw - o.yaw), v = Math.hypot(p.x - o.x, p.z - o.z) / 0.5;
        // speed every 0.5 s changes by no more than 1 m/s (2 m/s2), away from the take-off and landing rolls (keys 2 s apart)
        const roll = v > 10.5 || o.pow > 0 || p.pow > 0;
        if (pv >= 0 && !roll) { const a = Math.abs(v - pv) / 0.5; hard = Math.max(hard, a); if (a > 2) bad.jump.push(`${e.id} ${(s - K[0][0]).toFixed(1)} ${pv.toFixed(1)}->${v.toFixed(1)}`); }
        pv = roll ? -1 : v;
        if (turn > 45 && v < 0.3) bad.flip.push(e.id);
        if (turn / 0.5 > 20 && v < 0.5) bad.spot.push(e.id);
        if (turn / 0.5 > 15) bad.rate.push(`${e.id} ${(turn / 0.5).toFixed(1)}`);
        worst = Math.max(worst, turn / 0.5);
      }
      // the way it goes from one keyframe to the next turns by less than 120 degrees (the end of the push is not a turn)
      for (let i = 1; i + 1 < K.length; i++) {
        if (K[i][6] || K[i][8]) continue;
        const [a, b, c] = [K[i - 1], K[i], K[i + 1]], l1 = Math.hypot(b[1] - a[1], b[3] - a[3]), l2 = Math.hypot(c[1] - b[1], c[3] - b[3]);
        if (l1 < 0.5 || l2 < 0.5) continue;
        if (deg(Math.atan2(c[1] - b[1], -(c[3] - b[3])) - Math.atan2(b[1] - a[1], -(b[3] - a[3]))) > 120) bad.node.push(e.id);
      }
    }
    assert.deepEqual(bad.flip, [], 'flips of more than 45 degrees in 0.5 s while standing');
    assert.deepEqual(bad.spot, [], 'turns faster than 20 degrees a second below 0.5 m/s');
    assert.deepEqual(bad.rate.slice(0, 5), [], `turns faster than 15 degrees a second (worst ${worst.toFixed(1)})`);
    assert.deepEqual(bad.node, [], 'turns of more than 120 degrees at one point');
    assert.deepEqual(bad.jump.slice(0, 5), [], `${bad.jump.length} jumps in speed over 2 m/s2 (worst ${hard.toFixed(1)})`);
  });

  test(`day ${d}: 100-140 movements an hour from 07:00 to 22:00, 12-20 from 00:00 to 05:00, never 15 minutes without one, 1,900-2,400 a day`, () => {
    assert.ok(list.length >= 1900 && list.length <= 2400, `${list.length} movements`);
    // the movements in each Atlanta hour, the one where the day turns (09:00 UTC) too
    const n = new Array(24).fill(0);
    for (const e of list) n[atlHour(e.t * 1000)]++;
    for (let h = 7; h < 22; h++) assert.ok(n[h] >= 100 && n[h] <= 140, `${h}:00 ${n[h]} an hour`);
    for (let h = 0; h < 5; h++) assert.ok(n[h] >= 12 && n[h] <= 20, `${h}:00 ${n[h]} an hour`);
    // and never 15 minutes without one, also across the turn of the day (taking the first gap as the next day's)
    const gaps = list.slice(1).map((e, i) => e.t - list[i].t);
    assert.ok(Math.max(...gaps, list[0].t - begin + (begin + 86400 - list.at(-1).t)) < 900, `a gap of ${Math.max(...gaps).toFixed(0)} s`);
  });

  test(`day ${d}: the class mix within 3 points, the flow turns at most once`, () => {
    const mix = [0, 0, 0, 0];
    for (const e of list) mix[e.cls]++;
    mix.forEach((m, c) => assert.ok(Math.abs(m / list.length - MIX[c]) <= 0.03, `class ${c}: ${(m / list.length).toFixed(3)}`));
    let turns = 0;
    for (let i = 1; i < list.length; i++) if (list[i].west !== list[i - 1].west) turns++;
    assert.ok(turns <= 1, `${turns} changes of flow`);
  });
}

test('every id gets a scheme of 0 to 3 (a negative one would flip the gear sign and the fade in the instance code)', () => {
  const seen = new Set();
  for (let i = 0; i < 6000; i++) seen.add(schemeOf(`${i % 2 ? 'a' : 'd'}20638_${i}`)).add(schemeOf(`p20638_${i}`));
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3]);
});

// Each model turns about its middle at the wheels' bottom (traffic.js): its lowest point at a pitch, gear left out.
const models = [0, 1, 2, 3].map((c) => build(c, (hex) => new THREE.Color(hex)));
const lowest = (c, p) => {
  const g = models[c], xyz = g.attributes.position.array, flag = g.attributes.aFlag.array, s = Math.sin(p), k = Math.cos(p);
  let low = Infinity;
  for (let i = 0; i < flag.length; i++) if (flag[i] !== 2) low = Math.min(low, xyz[3 * i] * s + xyz[3 * i + 1] * k);
  return low;
};
test('no tail strikes: on the runway the nose stays short of it, and in the climb the tail is clear of the ground', () => {
  const worst = [0, 0, 0, 0], o = {};
  for (const e of sim.events(DAYS[0])) {
    const K = sim.track(e);
    for (const k of K) if (!k[6]) worst[e.cls] = Math.max(worst[e.cls], k[5]);
    if (e.arr) continue;
    const y0 = K.find((k) => k[0] === K.lift)[2];
    for (let s = K.lift; s < K.lift + 8; s += 0.25) { sim.at(K, s, o); assert.ok(o.y - y0 + lowest(e.cls, o.pitch) > -0.05, `${e.id} at +${(s - K.lift).toFixed(2)} s`); }
  }
  worst.forEach((p, c) => assert.ok(lowest(c, p) > -0.05, `class ${c}: ${(lowest(c, p)).toFixed(2)} m at ${(p * 180 / Math.PI).toFixed(1)} degrees`));
});

test('every departure lifts off at least 100 m before its runway ends', () => {
  for (const d of DAYS) {
    for (const e of sim.events(d)) {
      if (e.arr) continue;
      const K = sim.track(e), k = K.find((q) => q[0] === K.lift), R = sim.runways[e.rw], [sx, sz] = e.west ? R.b : R.a;
      const along = ((k[1] - sx) * R.ux + (k[3] - sz) * R.uz) * (e.west ? -1 : 1);
      assert.ok(along < R.len - 100, `${e.id} (class ${e.cls}) lifts off ${(R.len - along).toFixed(0)} m before the end`);
    }
  }
});

// Corners are rounded (up to 35 m radius, more for a gentle bend), so a path keeps near the graph, never across the grass.
test('on the ground, away from its stand, every movement stays within 30 m of the taxi graph', () => {
  const N = P.nodes, E = P.edges, G = 100, grid = new Map(), cell = (i, j) => grid.get(i * 100000 + j) || [];
  for (let k = 0; k < E.length; k += 3) {
    const s = [N[2 * E[k]], N[2 * E[k] + 1], N[2 * E[k + 1]], N[2 * E[k + 1] + 1]];
    for (let i = Math.floor(Math.min(s[0], s[2]) / G) - 1; i <= Math.floor(Math.max(s[0], s[2]) / G) + 1; i++) {
      for (let j = Math.floor(Math.min(s[1], s[3]) / G) - 1; j <= Math.floor(Math.max(s[1], s[3]) / G) + 1; j++) grid.set(i * 100000 + j, [...cell(i, j), s]);
    }
  }
  const off = (x, z) => {
    let b = Infinity;
    for (const [ax, az, bx, bz] of cell(Math.floor(x / G), Math.floor(z / G))) {
      const dx = bx - ax, dz = bz - az, f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      b = Math.min(b, Math.hypot(ax + dx * f - x, az + dz * f - z));
    }
    return b;
  };
  for (const d of DAYS.slice(1)) {   // (the days with east flow, where a line-up once cut across)
    for (const e of sim.events(d)) {
      const K = sim.track(e), s = sim.stands[e.stand];
      for (const k of K) {
        if (k[6] || Math.hypot(k[1] - s.x, k[3] - s.z) < 120 || (!e.arr && k[0] >= K.roll)) continue;
        assert.ok(off(k[1], k[3]) < 30, `${e.id} at ${k[1].toFixed(0)},${k[3].toFixed(0)}: ${off(k[1], k[3]).toFixed(0)} m off`);
      }
    }
  }
});

// The ground crews in node: the vans and baggage trains of the service lanes, every 0.1 s for 2 minutes.
const gseOf = (S = sim) => {
  const meshes = {}, look = { litMaterial: () => new THREE.MeshBasicMaterial(), lin: (h) => new THREE.Color(h) };
  const g = createGse({ look }, { add: (m) => (meshes[m.name.slice(4)] = m), heightAt: () => 0 }, S);
  const read = (k) => Array.from({ length: meshes[k].count }, (_, i) => { const a = meshes[k].instanceMatrix.array, o = 16 * i; return { x: a[o + 12], z: a[o + 14], yaw: Math.atan2(a[o], -a[o + 2]) }; });
  return { g, read };
};
test('ground crews: lane vans and trains turn round the lane ends (no turns on the spot), and the carts keep 3.6 m apart', () => {
  const { g, read } = gseOf();
  let was = null;
  for (let now = 1.8e12; now < 1.8e12 + 120000; now += 100) {
    g.update([], now);
    const v = [...read('tractor'), ...read('fuel')], carts = read('cart'), tr = read('tractor');
    if (was) v.forEach((p, i) => assert.ok(deg(p.yaw - was[i].yaw) < 25, `mover ${i} turned ${deg(p.yaw - was[i].yaw).toFixed(0)} degrees in 0.1 s`));
    tr.forEach((p, i) => { let q = p; for (const c of carts.slice(3 * i, 3 * i + 3)) { const d = Math.hypot(c.x - q.x, c.z - q.z); assert.ok(d > 2.4 && d < 3.7, `train ${i}: ${d.toFixed(1)} m`); q = c; } });
    was = v;
  }
});
test('ground crews: the service lanes keep 4 m clear of every parked plane\'s fuselage line', () => {
  const { g } = gseOf(), body = (s) => LEN[[2, 1, 0, 3].find((c) => sim.fits(s, c))];
  let m = 0;
  for (const L of g.lanes) {
    m += L.len;
    for (let i = 1; i < L.length; i++) {
      for (let k = 0, n = Math.ceil(Math.hypot(L[i].x - L[i - 1].x, L[i].z - L[i - 1].z) / 2); k <= n; k++) {
        const x = L[i - 1].x + ((L[i].x - L[i - 1].x) * k) / n, z = L[i - 1].z + ((L[i].z - L[i - 1].z) * k) / n;
        for (const s of sim.stands) {
          const dx = -Math.sin(s.yaw) * body(s), dz = Math.cos(s.yaw) * body(s), f = Math.max(0, Math.min(1, ((x - s.x) * dx + (z - s.z) * dz) / (dx * dx + dz * dz)));
          assert.ok(Math.hypot(s.x + dx * f - x, s.z + dz * f - z) >= 4, `lane at ${x.toFixed(0)},${z.toFixed(0)} through stand ${s.k}`);
        }
      }
    }
  }
  assert.ok(m > 4000, `${g.lanes.length} lanes, ${m.toFixed(0)} m`);
});
test('ground crews: a kit\'s vehicles drive in one by one after the plane parks and out before its push, none popping in place', () => {
  const s0 = sim.stands[0], { g, read } = gseOf({ stands: [s0], fits: sim.fits });   // (one stand: no service lanes)
  const plane = { pose: { stand: 0, x: s0.x - Math.sin(s0.yaw) * 19, z: s0.z + Math.cos(s0.yaw) * 19, yaw: s0.yaw, since: 0, until: Infinity, tug: 0 }, cls: 0, y: 0, fade: 1 };
  const kinds = ['belt', 'tractor', 'fuel', 'gpu'], track = (now) => { g.update([plane], now); return kinds.map((k) => read(k)); };
  let was = null, came = [];
  const step = (now) => {
    const v = track(now);
    v.forEach((list, k) => {
      if (list.length > 1) assert.fail(`${kinds[k]}: ${list.length}`);
      if (list.length && !was[k].length) came.push(kinds[k]);
      if (list.length && was[k].length) assert.ok(Math.hypot(list[0].x - was[k][0].x, list[0].z - was[k][0].z) < 0.35, `${kinds[k]} jumps`);
      if (list.length !== was[k].length) { const p = list[0] || was[k][0], d = Math.hypot(p.x - plane.pose.x, p.z - plane.pose.z); assert.ok(d > 40, `${kinds[k]} pops ${list.length ? 'in' : 'out'} ${d.toFixed(0)} m from the plane`); }
    });
    was = v;
  };
  was = track(0);
  for (let t = 0.1; t < 700; t += 0.1) { plane.pose.since = t; step(t * 1000); }
  assert.deepEqual(came, kinds, 'in one by one');
  came = [];
  for (let t = 900; t > 0; t -= 0.1) { plane.pose.until = t; step(1e6 + (900 - t) * 1000); }
  assert.ok(was.every((l) => !l.length), 'all gone before the push');
});
