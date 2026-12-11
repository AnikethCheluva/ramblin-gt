// The east side: its pack, the ground at its edges and its signals (src/regions/, tools/bake.py eastside).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { unpackWorld } from '../src/core/data.js';
import { FILE, BYTES, RECT } from '../src/regions/eastside.data.js';
import { meetCampus } from '../src/regions/seam.js';
import { SITES } from '../src/modules/signals.js';
import { signalTable } from '../src/downtown/traffic.js';
import { CITY } from '../src/regions/east_signals.js';
import * as THREE from 'three';
import { createPlaces } from '../src/ui/places.js';

const file = (n) => readFileSync(new URL('../' + n, import.meta.url)), w = unpackWorld(gunzipSync(file(FILE)));

test('the pack is the one its name file says, and holds every record of eastside.json', () => {
  assert.equal(file(FILE).length, BYTES);
  // key order is the pack's own; -0 is 0
  const sorted = (v) => (ArrayBuffer.isView(v) ? Array.from(v, (n) => n + 0) : Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
  const want = JSON.parse(file('data/eastside.json'));
  assert.deepEqual(w.core, RECT);
  for (const k in want) assert.ok(JSON.stringify(sorted(w[k])) === JSON.stringify(sorted(want[k])), k);
});

test('streets have room for their lanes, and the named ones are there as surveyed', () => {
  const lanes = (n, x) => w.roads.filter((r) => r.n?.startsWith(n) && !r.tn && Math.min(...r.p.filter((_, i) => !(i & 1))) / 10 < x).map((r) => r.ln || 0);
  for (const r of w.roads) if (r.ln) {
    const side = (b, m) => ((b & 1) + (b >> 1)) * m, free = r.w / 10 - side(r.pk || 0, 2.2) - side(r.bl || 0, 1.5);
    assert.ok(free / r.ln >= 2.4, `${r.id} ${r.n}: ${r.ln} lanes on ${free.toFixed(1)} m`);
  }
  assert.ok(Math.max(...lanes('Ponce de Leon Avenue', 3400)) >= 4, 'Ponce');
  assert.ok(lanes('Krog Street', 3400).every((n) => n <= 3), 'Krog');
});

test('what mend() in bake.py puts right: no dead ramp, a lane each way in the tunnel, no trunk in a lane or on a walk', () => {
  const ids = new Set(w.roads.map((r) => r.id));
  for (const i of ['w9236399', 'w431443668', 'w431795701', 'w1396654849']) assert.ok(!ids.has(i), i);
  for (const i of ['w44062162', 'w662899138']) assert.equal(w.roads.find((r) => r.id === i).ln, 1, i);
  const cells = new Map(), key = (x, z) => `${Math.floor(x / 200)},${Math.floor(z / 200)}`;   // ways by 20 m squares
  for (const r of w.roads) {
    const walk = /^(footway|cycleway|path)$/.test(r.k), lane = /^(trunk|primary|secondary|tertiary|residential|unclassified)/.test(r.k);
    if (r.tn || r.br || !(walk || lane)) continue;
    const m = walk ? 11 : r.w / 2, p = r.p;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const L = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]), seen = new Set();
      for (let d = 0; d <= L + 99; d += 100) for (const a of [-200, 0, 200]) for (const b of [-200, 0, 200]) { const t = Math.min(1, d / (L || 1)); seen.add(key(p[i] + (p[i + 2] - p[i]) * t + a, p[i + 1] + (p[i + 3] - p[i + 1]) * t + b)); }
      for (const k of seen) (cells.get(k) || cells.set(k, []).get(k)).push([p[i], p[i + 1], p[i + 2], p[i + 3], m]);
    }
  }
  let bad = 0; const T = w.trees;
  for (let i = 0; i < T.length; i += 2) for (const [ax, az, bx, bz, m] of cells.get(key(T[i], T[i + 1])) || []) {
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((T[i] - ax) * dx + (T[i + 1] - az) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(T[i] - ax - dx * t, T[i + 1] - az - dz * t) < m - 5) { bad++; break; }
  }
  assert.equal(bad, 0);
});

test('signals: one site per junction, with streets that lead in', async () => {
  const roads = w.roads.map((r) => ({ id: r.id, kind: r.k, name: r.n || '', width: r.w / 10, pts: Array.from(r.p, (v) => v / 10), tunnel: !!r.tn, lanes: r.ln || 0, oneway: !!r.ow, footway: r.fw || '', lanesBack: r.lb || 0 }));
  const { rows, names } = await signalTable({ roads, props: w.props.map((p) => ({ k: p.k, x: p.x / 10, z: p.z / 10 })) }, RECT, { city: CITY, id: 'es' });
  assert.ok(rows.length > 30 && rows.length < 60, `${rows.length} sites`);
  for (const [id, name, x, z, kind, , legs] of rows) {
    assert.ok(legs.some((l) => l[1] > 0) && legs.flat().every(Number.isFinite) && legs.every((l) => l[12] < names.length), `${id} ${name}`);
    assert.ok(kind !== 's' || legs.length > 1, `${id} ${name}: ${legs.length} leg`);
    for (const o of [...SITES, ...rows]) assert.ok(o[0] === id || Math.hypot(o[2] - x, o[3] - z) > 12, `${id} on ${o[0]}`);
  }
  for (const n of ['Krog St', 'Glen Iris Dr', 'Ralph McGill Blvd', 'Monroe Dr']) assert.ok(rows.some((r) => r[1].includes(n)), n);
});

test('the place names along the trail are the city\'s', () => {
  const P = createPlaces({ world: { areas: [], buildings: [], pois: [], campus: [], byId: new Map(), terrain: { x0: 1000, z0: -2720, xMax: 4280, zMax: 2640 } }, THREE, landmarks: new Map(), anchors: {} });
  for (const [x, z, name] of [[2939, 120, 'Midtown'], [2900, 300, 'Old Fourth Ward'], [2741, 390, 'Old Fourth Ward'], [3227, 853, 'Old Fourth Ward'], [3235, 390, 'Poncey-Highland'], [3497, 391, 'Poncey-Highland'],
    [3861, 80, 'Virginia-Highland'], [3129, -784, 'Virginia-Highland'], [3070, 2000, 'Inman Park'], [3096, 2338, 'Inman Park'], [3651, 1439, 'Inman Park'], [2720, 1885, 'Old Fourth Ward'], [3060, 2500, 'Cabbagetown']]) {
    P.query(x, z);
    assert.equal(P.list[P.imp]?.name, name, `${x}, ${z}`);
  }
});

test('a street over the edge goes on from the campus\' version of it without a jump', () => {
  const R = [0, -100, 1000, 100], way = (pts, width) => ({ id: 'w1', kind: 'residential', width, lanes: 2, pts });
  const { roads, over } = meetCampus([way([-200, 2, 300, 2], 9)], [way([-200, 0, 300, 0], 11)], R), [own, edge] = roads;
  assert.deepEqual([own.id, own.width, edge.id, edge.width, over.get('w1')], ['w1', 9, 'w1~', 11, edge]);
  const tips = (p) => [...p.slice(0, 2), ...p.slice(-2)].map((v) => Math.round(v * 100) / 100);
  assert.deepEqual(tips(edge.pts), [-200, 0, 25, 0]);
  assert.deepEqual(tips(own.pts), [25, 0, 300, 2]);
  // the real ones: nothing of the region crosses its edge but as the campus has it, and what was one way still meets
  const pack = (w) => w.roads.map((r) => ({ id: r.id, kind: r.k, width: r.w / 10, lanes: r.ln || 0, pts: Array.from(r.p, (v) => v / 10) }));
  const all = meetCampus(pack(w), pack(unpackWorld(gunzipSync(file('data/world.v2.bin.gz')))), RECT).roads, byId = new Map(all.map((r) => [r.id, r]));
  let n = 0;
  for (const r of all) if (r.id.endsWith('~') && byId.has(r.id.slice(0, -1))) {
    const ends = (p) => [p.slice(0, 2), p.slice(-2)], q = byId.get(r.id.slice(0, -1)); n++;
    assert.ok(ends(r.pts).some((a) => ends(q.pts).some((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01)), r.id);
  }
  assert.ok(n > 10, `${n}`);
});
