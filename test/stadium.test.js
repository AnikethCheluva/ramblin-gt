// The inside of Mercedes-Benz Stadium: the doors in the list are the gates of the plan; from every gate a walker gets to the field, to all
// three tiers and to every other gate; he can leave every place he can jump to; and nobody walks off an edge or out of the building.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createKit } from '../src/interiors/kit.js';
import { createCollide } from '../src/core/collide.js';
import { FRAME, GATES, CON, TOP, MID, shell, ring, sec, inside, toWorld } from '../src/interiors/stadium_plan.js';

const R = 0.35, TALL = 1.75, STEP = 0.5, JUMP = 0.99, Y0 = 3200, COARSE = 0.9;   // the player's size, step and jump; grid of the search
let G = COARSE;
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 50 }) : k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) }) }) };
globalThis.requestAnimationFrame ??= (f) => setImmediate(f);

const col = createCollide({ x0: FRAME.x - 400, z0: FRAME.z - 400, x1: FRAME.x + 400, z1: FRAME.z + 400 }, () => 0, 2);
const material = () => new THREE.ShaderMaterial(), seen = [];
const ctx = { look: { lin: (h) => new THREE.Color(h), litMaterial: material, unlitMaterial: material }, collide: col, U: { uNight: { value: 0 } }, avatar: {}, time: 0, utils: { mergeGeometries: (l) => l[0] } };
const kit = createKit(ctx, { key: 'stadium', origin: { x: FRAME.x, y: Y0, z: FRAME.z }, rot: FRAME.rot });
const warn = console.warn; console.warn = (...a) => seen.push(a.join(' '));
const { meta, build } = await import('../src/interiors/stadium.js'), room = await build(ctx, kit);
console.warn = warn;

// One step of G from the cell (i, j) at height y towards (a, b), going up at most `jump`: the new height, or null
const p = {}, w = new THREE.Vector3(), l = new THREE.Vector3(), key = (i, j, y) => `${i},${j},${Math.round(y * 2)}`, out = [], falls = [];
let walking = true;
function step(i, j, y, a, b, jump) {
  kit.toWorld(i * G, 0, j * G, l); kit.toWorld((i + a) * G, 0, (j + b) * G, w);
  let h = Y0 + y;
  for (const t of [0.5, 1]) {                                                       // half way too: no step is missed, no rail jumped over
    const X = p.x = l.x + (w.x - l.x) * t, Z = p.z = l.z + (w.z - l.z) * t, g = col.groundAt(X, Z, h + jump, jump ? 0 : STEP);
    p.y = Math.max(h + jump, g); col.resolve(p, R, TALL, STEP);
    if (Math.hypot(p.x - X, p.z - Z) > 0.12) return null;
    h = jump && t < 1 ? Math.max(g, h) : g;
  }
  if (h - Y0 < -1 || !inside([(i + a) * G, (j + b) * G], shell.Q)) { out.push([i * G, y, j * G].map((v) => +v.toFixed(1))); return null; }
  if (y - h + Y0 > 1.3 && !jump && walking) falls.push([i * G, y, j * G, h - Y0].map((v) => +v.toFixed(1)));
  return h - Y0;
}
const ways = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Everywhere on foot (jump: or by jumps) from the cells in Q, a map of cells; it stops at `until` and goes no further where `known` has the cell.
function flood(Q, jump = 0, until = null, known = null) {
  const all = new Map(Q.map((q) => [key(...q), q])); all.stuck = [];
  while (Q.length) {
    const [i, j, y] = Q.pop();
    if (until && Math.abs(y - until.y) < 0.3 && Math.hypot(i * G - until.x, j * G - until.z) < 1) { all.there = true; break; }
    if (known?.has(key(Math.round(i * G / COARSE), Math.round(j * G / COARSE), y))) { all.there = true; if (Q.length < 2) break; continue; }
    for (const [a, b] of ways) {
      const g = step(i, j, y, a, b, 0) ?? (jump ? step(i, j, y, a, b, jump) : null), k = g === null ? null : key(i + a, j + b, g);
      if (k === null) all.stuck.push([i, j, y, a, b]); else if (!all.has(k)) { const q = [i + a, j + b, g]; all.set(k, q); Q.push(q); }
    }
  }
  return all;
}
// The same search in a grid of 0.3 m, from where the walls push him: lanes beside the moving steps are too narrow for the coarse one
function fine([i, j, y]) {
  kit.toWorld(i * G, y, j * G, w); p.x = w.x; p.y = w.y; p.z = w.z; col.resolve(p, R + 0.1, TALL, STEP); kit.toLocal(p.x, p.y, p.z, l);
  G = 0.3; try { return flood([[Math.round(l.x / G), Math.round(l.z / G), y]], JUMP, null, walk).there; } finally { G = COARSE; }
}
const cell = (s) => [Math.round(s.x / G), Math.round(s.z / G), s.y];
const near = (f, x, y, z, r = 1) => { for (const p of f.values()) if (Math.abs(p[2] - y) < 0.6 && Math.hypot(p[0] * G - x, p[1] * G - z) < r) return true; return false; };
const walk = flood([cell(meta.spawns[0])]);

walking = false;

test('the doors in the list are the four gates, on the decks outside', () => {
  const row = readFileSync(new URL('../src/landmarks/interiors.js', import.meta.url), 'utf8').match(/key: 'stadium'[\s\S]*?doors: (\[\[.*?\]\])/);
  JSON.parse(row[1]).forEach(([x, z, y, yaw], i) => {
    const g = GATES[i]; assert.ok(Math.hypot(x - g.X, z - g.Z) < 0.05 && Math.abs(yaw - g.yaw) < 0.01, `gate ${i + 1}`);
    assert.ok(Math.abs(y - 26 - CON[g.floor]) < 0.5);
    const [a, b] = toWorld(g.x, g.z); assert.ok(Math.hypot(a - g.X, b - g.Z) < 1e-6);
  });
});

test('every gate leads to the field, all tiers and every other gate', () => {
  assert.deepEqual(seen, []);                                                        // no sign was left out
  const f = walk;
  meta.spawns.forEach((s, i) => {
    if (i) assert.ok(flood([cell(s)], 0, meta.spawns[0]).there, `gate ${i + 1} to gate 1`);
    assert.ok(Math.abs(col.groundAt(kit.toWorld(s.x, 0, s.z).x, kit.toWorld(s.x, 0, s.z).z, Y0 + s.y + 0.3) - Y0 - s.y) < 0.01, `floor at gate ${i + 1}`);
    for (const e of meta.exits) assert.ok(near(f, e.x, e.y, e.z, e.r), `gate ${i + 1} to ${e.label}`);
    assert.ok(near(f, 105, 15.8, 0), 'the block in front of the window'); assert.ok(near(f, 0, 0, 0), 'the middle of the field'); assert.ok(near(f, 0, 7.4, 59), 'a seat downstairs');
    for (let j = 1; j < TOP.n; j += 5) { const p = ring.at(sec(TOP, j) + 5, TOP.tread * 24.5); assert.ok(near(f, p[0], TOP.y + TOP.rise * 24, p[1]), `row 25 of section ${TOP.first + j}`); }
    for (let j = 1; j < MID.n; j += 5) { const p = ring.at(sec(MID, j) + 5, 4); assert.ok(near(f, p[0], MID.y + MID.rise * 4, p[1]), `section ${MID.first + j}`); }
  });
});

test('nobody gets out or is caught, jumping as well', () => {
  // places only a jump leads to: from there it must go on, by steps or jumps, to a place on foot
  const odd = new Map(), caught = [];
  for (const [i, j, y, a, b] of walk.stuck) { const g = step(i, j, y, a, b, JUMP), k = g === null ? '' : key(i + a, j + b, g); if (k && !walk.has(k)) odd.set(k, [i + a, j + b, g]); }
  for (const q of flood([...odd.values()], JUMP, null, walk)) odd.set(...q);
  for (const [k, q] of odd) if (!walk.has(k) && !flood([q], JUMP, null, walk).there && !fine(q)) caught.push([q[0] * G, q[2], q[1] * G].map((v) => +v.toFixed(1)));
  assert.deepEqual(out, []); assert.deepEqual(falls, [], 'walked off an edge: x, y, z, down to');
  assert.deepEqual(caught, []);
});

// The grid of the search is too coarse for a gap in a corner, and takes no run-up
test('nobody who runs at an edge goes over it, in steps of a slow computer as well', () => {
  const run = (a, y, b, len) => {                                                    // from a towards b, len metres a frame: how deep he falls
    kit.toWorld(a[0], 0, a[1], w); p.x = w.x; p.z = w.z; p.y = Y0 + y; kit.toWorld(b[0], 0, b[1], w);
    for (let i = 0; i < 12 / len; i++) { const d = Math.hypot(w.x - p.x, w.z - p.z); if (d < len) break; p.x += (w.x - p.x) / d * len; p.z += (w.z - p.z) / d * len; col.resolve(p, R, TALL, STEP); p.y = col.groundAt(p.x, p.z, p.y, STEP); }
    return Y0 + y - p.y;
  };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const x of [64, 65, 66]) for (const z of [31.5, 32.2, 33]) for (const to of [58, 60, 61.3]) assert.ok(run([x * sx, z * sz], 4.42, [to * sx, 30.5 * sz], 0.1) < 2.5, `the deck over the tunnel at ${[x * sx, z * sz]}`);
  for (const [T, len] of [[MID, 0.6], [TOP, 0.6]]) for (let j = 0; j < T.n; j++) { const s = sec(T, j) + 3; assert.ok(run(ring.at(s, 0.5), T.y, ring.at(s, -9), len) < 0.1, `the front rail of section ${T.first + j}`); }
});

test('the camera has a ceiling everywhere on the floors', () => {
  for (const [i, j, y] of walk.values()) { const x = i * G, z = j * G; const c = room.ceilingAt(x, z, y); assert.ok(c > y + 1.9 && c < 60, `${[x, y, z, c].map((v) => v.toFixed(1))}`); }
});
