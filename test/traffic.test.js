import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import zlib from 'node:zlib';
import { GLIDE, LEN, MIX, atlHour, createSim, share, westAt } from '../src/airport/sim.js';

const P = JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../assets/airport/paths.json.gz', import.meta.url))));
const sim = createSim(P);
const NOON = Date.parse('2026-12-14T17:00:00Z'), DAY = Math.floor(NOON / 86400000);   // 12:00 in Atlanta
const edges = new Set();
for (let k = 0; k < P.edges.length; k += 3) edges.add(P.edges[k] + ',' + P.edges[k + 1]).add(P.edges[k + 1] + ',' + P.edges[k]);

test('the baked paths: five runways, a connected taxi graph, stands and holding points inside the airport', () => {
  assert.equal(P.rw.length, 5);
  assert.deepEqual(P.rw.map((r) => r.inner), [0, 1, 1, 0, 0]);
  assert.ok(P.nodes.length / 2 > 1000 && P.stands.length > 200 && P.holds.length > 40);
  for (const [x, z, , , node, fx, fz, fit] of P.stands) {
    assert.ok(x > -5000 && x < -500 && z > 12950 && z < 17450, `${x},${z}`);
    assert.ok(fit > 0 && fit < 16, 'some class parks there');
    assert.ok(Math.hypot(P.nodes[2 * node] - fx, P.nodes[2 * node + 1] - fz) < 3, 'the foot is a graph node');
  }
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
  assert.ok(n1 > 120, String(n1));
});

test('the parked share: 70 % of the stands by day, 85 % at night', () => {
  const at = (ms) => sim.stands.filter((s) => sim.parked(s, ms)).length / sim.stands.length;
  assert.ok(Math.abs(at(NOON) - 0.70) < 0.06, String(at(NOON)));
  assert.ok(Math.abs(at(NOON + 14 * 3600e3) - 0.85) < 0.06, String(at(NOON + 14 * 3600e3)));   // 02:00
  assert.equal(share(NOON), 0.70);
  assert.equal(share(NOON + 14 * 3600e3), 0.85);
});

test('a movement every 25 to 45 s by day, the class mix, the day\'s flow', () => {
  const list = sim.events(DAY);
  assert.ok(list.length > 1900 && list.length < 2400, String(list.length));
  const mix = [0, 0, 0, 0];
  for (const e of list) mix[e.cls]++;
  mix.forEach((m, c) => assert.ok(Math.abs(m / list.length - MIX[c]) < 0.06, `class ${c}: ${m / list.length}`));
  for (const e of list) assert.equal(e.west, westAt(DAY, DAY * 86400 + 9 * 3600, e.g));
  const day = list.filter((e) => atlHour(e.g * 1000) >= 7 && atlHour(e.g * 1000) < 22);
  const gaps = day.slice(1).map((e, i) => e.g - day[i].g).sort((a, b) => a - b);
  assert.ok(gaps[gaps.length >> 1] >= 25 && gaps[gaps.length >> 1] <= 45, String(gaps[gaps.length >> 1]));
  assert.ok(list.every((e) => (e.arr ? [0, 3, 4] : [1, 2]).includes(e.rw)));
});

// A landing from touchdown to its last key on the runway, a take-off from its roll to lift-off (the next one lines up while it
// rolls, and others cross behind it)
test('one landing or take-off on a runway at a time', () => {
  const use = new Map();
  for (const e of sim.events(DAY)) {
    const K = sim.track(e);
    const [a, b] = e.arr ? [e.t, K.find((k) => !k[9] && k[0] > e.t)[0]] : [K.roll, K.lift];   // (an arrival: until it is off the runway)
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
  sim.at(K, K.lift + 30, o);
  assert.ok(o.air && !o.gear && o.y > 100 && o.pitch > 0.1);
  for (const v of sim.events(DAY).slice(0, 80)) {
    const s = sim.stands[v.stand], hold = P.holds.find((h) => h[2] === v.rw);
    for (const [a, b] of [[s.node, hold[4]], [hold[4], s.node]]) {
      const path = sim.route(a, b);
      assert.equal(path[0], a); assert.equal(path.at(-1), b);
      for (let i = 1; i < path.length; i++) assert.ok(edges.has(path[i - 1] + ',' + path[i]), `${path[i - 1]}-${path[i]}`);
    }
  }
  // the taxi keys (after the push) stay within 30 m of an edge of the graph (corners are rounded off)
  const N = P.nodes, near = (x, z) => {
    let d = Infinity;
    for (let k = 0; k < P.edges.length; k += 3) {
      const ax = N[2 * P.edges[k]], az = N[2 * P.edges[k] + 1], dx = N[2 * P.edges[k + 1]] - ax, dz = N[2 * P.edges[k + 1] + 1] - az;
      const f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      d = Math.min(d, Math.hypot(ax + dx * f - x, az + dz * f - z));
    }
    return d;
  };
  const pushed = K.findLast((q) => q[8])[0];
  for (const k of K.filter((q) => !q[6] && q[0] > pushed && q[0] < K.roll)) assert.ok(near(k[1], k[3]) < 30, `${k[1]},${k[3]}`);
});

// Positions every 4 s over two hours around noon: movers keep apart from each other, from the parked planes and on the runways.
test('no mover meets another, a parked plane, or another on a runway', () => {
  for (let t = NOON - 3600e3; t < NOON + 3600e3; t += 4000) {
    const out = [], n = sim.poses(t, out), all = out.slice(0, n), mov = all.filter((o) => o.stand < 0), park = all.filter((o) => o.stand >= 0);
    for (const a of mov) {
      for (const b of mov) if (a.id < b.id && !a.air && !b.air) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 30, `${a.id} ${b.id}`);
      if (!a.air) for (const b of park) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > (LEN[a.cls] + LEN[b.cls]) / 4, `${a.id} at ${b.id}`);
    }
    // on a runway: at most one landing or taking off (fast, or low in the air), and none crossing or lined up ahead of it
    for (const r of P.rw) {
      const ux = r.b[0] - r.a[0], uz = r.b[1] - r.a[1], len = Math.hypot(ux, uz), al = (o) => ((o.x - r.a[0]) * ux + (o.z - r.a[1]) * uz) / len;
      const on = mov.filter((o) => al(o) > -100 && al(o) < len + 100 && Math.abs(o.z - (r.a[1] + r.b[1]) / 2) < 30 && (!o.air || o.y < 60 + r.a[2]));
      const fast = on.filter((o) => o.air || o.v > 15), slow = on.filter((o) => !o.air && o.v <= 15);
      assert.ok(fast.length < 2, `${r.ref}: ${fast.map((o) => o.id)}`);
      for (const f of fast) {
        const dir = Math.sign(Math.sin(f.yaw) * ux - Math.cos(f.yaw) * uz);
        for (const s of slow) assert.ok((al(s) - al(f)) * dir < 0, `${r.ref}: ${s.id} ahead of ${f.id}`);
      }
    }
  }
});

test('planes do not pop up or vanish on the ground: an arrival stays parked as itself until it leaves', () => {
  let prev = null;
  for (let t = NOON + 5 * 3600e3; t < NOON + 8 * 3600e3; t += 2000) {   // 17:00 to 20:00, and the evening fill
    const out = [], n = sim.poses(t, out), ids = new Map(out.slice(0, n).map((o) => [o.id, o.air]));
    if (prev) for (const [a, b] of [[prev, ids], [ids, prev]]) for (const [id, air] of a) assert.ok(b.has(id) || air, `${id} at ${t}`);
    prev = ids;
  }
  const e = sim.events(DAY).find((v) => v.arr && v.t * 1000 > NOON), s = sim.stands[e.stand];
  assert.equal(sim.parked(s, e.t1 * 1000 - 1000), null);
  assert.equal(sim.parked(s, e.t1 * 1000 + 1000).occ, e.id);
});

// traffic.js in node: a stubbed /flights, clock, timers and camera; the fleet's instance matrices are read back.
test('live planes: real heights, moving from the first frame, parked on their stand, one failed poll kept, no polls when idle', async () => {
  const THREE = await import('three');
  const saved = { now: Date.now, set: globalThis.setTimeout, clear: globalThis.clearTimeout, fetch: globalThis.fetch, location: globalThis.location, document: globalThis.document };
  let clock = NOON;
  const timers = [], answers = [];
  let asked = 0;
  Date.now = () => clock;
  globalThis.setTimeout = (f) => timers.push(f);
  globalThis.clearTimeout = () => {};
  globalThis.location = { hostname: 'localhost' };
  globalThis.document = { querySelector: () => null };
  globalThis.fetch = async (url) => {
    if (String(url).includes('paths.json.gz')) return new Response(fs.readFileSync(new URL('../assets/airport/paths.json.gz', import.meta.url)));
    asked++; return new Response(JSON.stringify(answers.shift() || { src: 'sim' }));
  };
  try {
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(-3600, 30, 15000); camera.updateMatrixWorld();
    const meshes = [], panels = [];
    const ctx = { params: new URLSearchParams('multiplayerServer=http://localhost:6621'), camera, ui: { panel: (k, v) => panels.push(v) },
      look: { litMaterial: () => new THREE.MeshBasicMaterial(), depthMaterial: () => new THREE.MeshBasicMaterial(), lin: (h) => new THREE.Color(h) } };
    const air = { add: (o) => meshes.push(o), heightAt: () => 25, rest: () => Promise.resolve(), layer: 6, rect: [-5000, 12950, -500, 17450] };
    const s0 = createSim(P).stands[0], nx = Math.sin(s0.yaw), nz = -Math.cos(s0.yaw);
    const { proj } = await import('../src/core/geo.js'), ARP = proj(33.6367, -84.4281);
    const fixAt = (x, z) => [Math.round((x - ARP[0]) * 10), Math.round((z - ARP[1]) * 10)];
    // A 20 m up on final, B 300 m up, C parked 5 m behind stand 0's nose point and sending a stale heading 90 degrees off
    answers.push({ src: 'live', ac: [['aaaaaa', ...fixAt(-4000, 13400), 20, 140, 270, 0, ''], ['bbbbbb', ...fixAt(-4000, 16000), 300, 160, 90, 1, ''], ['cccccc', ...fixAt(s0.x - nx * 5, s0.z - nz * 5), -1, 0, (s0.yaw * 180 / Math.PI + 450) % 360, 0, '']] });
    const T = await import('../src/airport/traffic.js');
    const t = await T.start(ctx, air);
    await new Promise((r) => setImmediate(r));
    assert.equal(asked, 1); assert.equal(t.planes.size, 3); assert.equal(panels.at(-1), 'Aircraft positions: adsb.lol (ODbL 1.0)');
    const v = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), m = new THREE.Matrix4();
    const all = () => meshes.filter((mesh) => /^airliners:/.test(mesh.name)).flatMap((mesh) => Array.from({ length: mesh.count }, (_, i) => { m.fromArray(mesh.instanceMatrix.array, i * 16).decompose(v, q, sc); return { x: v.x, y: v.y, z: v.z, far: mesh.name.endsWith('far'), cls: +mesh.name.split(':')[1][0] }; }));
    const nearest = (x, z) => all().sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    t.update(0.5);
    const up = (y) => all().filter((p) => Math.abs(p.y - y) < 0.5);   // field y 28.7 + height
    const A0 = up(48.7), B0 = up(328.7);
    assert.ok(A0.length === 1 && B0.length === 1, `${A0.length} ${B0.length}`);
    clock += 5000; t.update(0.5);
    const A1 = up(48.7)[0];
    assert.ok(Math.hypot(A1.x - A0[0].x, A1.z - A0[0].z) > 300, 'moves at once (140 kt: 360 m in 5 s)');
    const C = nearest(s0.x, s0.z), middle = [s0.x - nx * LEN[0] / 2, s0.z - nz * LEN[0] / 2];
    assert.ok(Math.hypot(C.x - middle[0], C.z - middle[1]) < 1, 'the parked one sits on its stand');
    // the near models go to the nearest planes of each class
    const ps = all();
    for (let c = 0; c < 4; c++) {
      const d = (p) => Math.hypot(p.x - camera.position.x, p.y - camera.position.y, p.z - camera.position.z);
      const near = ps.filter((p) => p.cls === c && !p.far).map(d), far = ps.filter((p) => p.cls === c && p.far).map(d);
      if (near.length && far.length) assert.ok(Math.max(...near) <= Math.min(...far) || Math.min(...far) > 650, `class ${c}`);
    }
    // one failed poll keeps them, a second drops them
    clock += 15000; t.update(0.5); await timers.shift()();
    assert.equal(t.planes.size, 3);
    clock += 20000; t.update(0.5); await timers.shift()();
    assert.equal(t.planes.size, 0); assert.equal(panels.at(-1), null);
    // no frames (hidden, or in a room): no requests
    const before = asked;
    clock += 20000; await timers.shift()();
    clock += 2000; await timers.shift()();
    assert.equal(asked, before);
    t.update(0.5); await timers.shift()();
    assert.equal(asked, before + 1);
    t.dispose();
  } finally {
    Date.now = saved.now; globalThis.setTimeout = saved.set; globalThis.clearTimeout = saved.clear; globalThis.fetch = saved.fetch;
    globalThis.location = saved.location; globalThis.document = saved.document;
  }
});
