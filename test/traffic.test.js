import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { GLIDE, MIX, atlHour, createSim } from '../src/airport/sim.js';

const P = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../assets/airport/paths.json.gz', import.meta.url))));
const sim = createSim(P);
const NOON = Date.parse('2026-12-14T17:00:00Z'), DAY = Math.floor(NOON / 86400000);   // 12:00 in Atlanta
const edges = new Set();
for (let k = 0; k < P.edges.length; k += 3) edges.add(P.edges[k] + ',' + P.edges[k + 1]).add(P.edges[k + 1] + ',' + P.edges[k]);

test('the baked paths: five runways, a connected taxi graph, stands and holding points inside the airport', () => {
  assert.equal(P.rw.length, 5);
  assert.deepEqual(P.rw.map((r) => r.inner), [0, 1, 1, 0, 0]);
  assert.ok(P.nodes.length / 2 > 1000 && P.stands.length > 200 && P.holds.length > 40);
  for (const [x, z] of P.stands) assert.ok(x > -5000 && x < -500 && z > 12950 && z < 17450, `${x},${z}`);
  assert.ok(Math.abs(P.rw[2].thr[1] - 152) < 5, '27R threshold displaced 500 ft');
});

test('the same picture for the same time, whatever was asked before', () => {
  const a = [], b = [], c = [];
  const fresh = createSim(P);
  const n1 = sim.poses(NOON + 123456, a);
  fresh.poses(NOON + 5e6, c);
  const n2 = fresh.poses(NOON + 123456, b);
  assert.equal(n1, n2);
  assert.deepEqual(a.slice(0, n1), b.slice(0, n2));
  assert.ok(n1 > 150);
});

test('the parked share: 70 % of the stands by day, 85 % at night', () => {
  const ok = sim.stands.filter((s) => s.room >= 20);
  const day = ok.filter((s) => sim.filled(s, DAY, sim.share(NOON))).length / ok.length;
  const night = ok.filter((s) => sim.filled(s, DAY, sim.share(NOON + 14 * 3600e3))).length / ok.length;   // 02:00
  assert.ok(Math.abs(day - 0.70) < 0.08, String(day));
  assert.ok(Math.abs(night - 0.85) < 0.07, String(night));
  assert.equal(sim.share(NOON), 0.70);
  assert.equal(sim.share(NOON + 14 * 3600e3), 0.85);
});

test('a movement every 45 to 90 s, the class mix, east flow only in the hours 10 and 22', () => {
  const list = sim.events(DAY);
  assert.ok(list.length > 900 && list.length < 1950, String(list.length));
  const mix = [0, 0, 0, 0];
  for (const e of list) mix[e.cls]++;
  mix.forEach((m, c) => assert.ok(Math.abs(m / list.length - MIX[c]) < 0.06, `class ${c}: ${m / list.length}`));
  for (const e of list) assert.equal(e.west, ![10, 22].includes(atlHour(e.t * 1000)));
  const gaps = list.slice(1).map((e, i) => e.t - list[i].t);
  assert.ok(gaps.filter((g) => g >= 45 && g <= 90).length / gaps.length > 0.9);
  assert.ok(list.every((e) => (e.arr ? [0, 3, 4] : [1, 2]).includes(e.rw)));
});

test('one movement on a runway at a time', () => {
  const use = new Map();
  for (const e of sim.events(DAY)) {
    const K = sim.track(e).filter((k) => k[9]);
    const [a, b] = [K[0][0], K.at(-1)[0]];
    for (const [c, d, id] of use.get(e.rw) || []) assert.ok(b < c || a > d, `${e.id} and ${id} on runway ${e.rw}`);
    use.set(e.rw, (use.get(e.rw) || []).concat([[a, b, e.id]]));
  }
});

test('arrivals come down a 3 degree glide slope', () => {
  const e = sim.events(DAY).find((v) => v.arr && v.t * 1000 > NOON);
  const K = sim.track(e), td = K.find((k) => k[0] === e.t), o = {};
  for (let s = 10; s < 130; s += 10) {
    sim.at(K, e.t - s, o);
    assert.ok(o.air && o.gear);
    const slope = Math.atan2(o.y - td[2], Math.hypot(o.x - td[1], o.z - td[3]));
    assert.ok(Math.abs(slope - GLIDE) < (0.2 * Math.PI) / 180, `${(slope * 180) / Math.PI} deg`);
  }
  sim.at(K, e.t + 5, o);
  assert.equal(o.air, 0, 'down at the touchdown');
});

test('departures climb out with the gear up, and the taxi paths stay on the graph', () => {
  const e = sim.events(DAY).find((v) => !v.arr && v.t * 1000 > NOON), K = sim.track(e), o = {};
  sim.at(K, e.t + 39 + 30, o);
  assert.ok(o.air && !o.gear && o.y > 100 && o.pitch > 0.1);
  for (const v of sim.events(DAY).slice(0, 80)) {
    const s = sim.stands[v.stand], hold = P.holds.find((h) => h[2] === v.rw);
    for (const [a, b] of [[s.node, hold[4]], [hold[4], s.node]]) {
      const path = sim.route(a, b);
      assert.equal(path[0], a); assert.equal(path.at(-1), b);
      for (let i = 1; i < path.length; i++) assert.ok(edges.has(path[i - 1] + ',' + path[i]), `${path[i - 1]}-${path[i]}`);
    }
  }
  const nodes = new Set();
  for (let i = 0; i < P.nodes.length; i += 2) nodes.add(P.nodes[i] + ',' + P.nodes[i + 1]);
  const ground = K.filter((k) => !k[6] && !k[9]), at = ground.filter((k) => nodes.has(k[1] + ',' + k[3]));
  assert.ok(at.length >= ground.length - 6, `${at.length} of ${ground.length} taxi points are graph nodes`);   // (stand, foot and pauses are not)
});
