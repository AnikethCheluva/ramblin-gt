// The eight stations: one place to stand per street door, boards over every line, and a walker who can get from every
// door to every platform edge and back out, but never onto the track.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createKit } from '../src/interiors/kit.js';
import { createCollide } from '../src/core/collide.js';
import { HALL, buildStation } from '../src/marta/stations.js';
import { STOPS } from '../src/marta/doors.js';
import { FRAMES, EDGE, PLATFORM, out, into } from '../src/marta/time.js';
import { PASSAGE } from '../src/marta/stations/airport.js';

const R = 0.35, H = 1.75, STEP = 0.5, JUMP = 0.99, G = 0.3, O = 0.0137;        // the player's size, step and jump; grid of the search
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 50 }) : k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) }) }) };

async function load(key) {
  const col = createCollide({ x0: -200, z0: -200, x1: 200, z1: 200 }, () => -50, 3);
  const kit = createKit({ look: { litMaterial: () => undefined }, collide: col }, { key, origin: { x: 0, y: 0, z: 0 }, rot: 0 });
  const over = [];                                      // camera ceilings
  kit.ceiling = (x0, z0, x1, z1, y) => over.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), y]);
  const { boards } = await buildStation({}, kit, key, async () => {});
  if (key === 'airport') {   // the passage east goes on into the terminal (src/interiors/atl.js), not built here: shut, as marta.js's bar does till it stands
    const { x0, z0, z1, y } = PASSAGE;
    col.addPolygon(new Float32Array([x0 - 0.5, z0, x0, z0, x0, z1, x0 - 0.5, z1]), { top: y + 3, bottom: y - 1, walkable: false });
  }
  const k = kit.finish(), pos = k.group.children[0].geometry.attributes.position;
  // the tracks in the station's axes, each with the wall the ride puts along its platform edges
  const base = FRAMES.ns[key] || FRAMES.ew[key], docks = [], hits = new Set();
  for (const net of ['ns', 'ew']) for (const dir of [1, -1]) {
    const f = FRAMES[net][key];
    if (!f) continue;
    const sides = [f.sides !== 'out' && -dir, f.sides !== 'in' && dir].filter(Boolean), at = (x, z) => { const w = out(f, dir * f.h + x, 0, z); const q = into(base, w.x, w.y, w.z); return { x: q.x, y: q.y, z: q.z }; };
    // anything built where a train passes?
    for (const [w, h] of [[1.6, 3.4], [1.2, 3.76]]) {                                      // the car body and its roof
      const a = at(-w, -90), b = at(w, 90), [x0, x1, z0, z1] = [Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.z, b.z), Math.max(a.z, b.z)];
      for (let i = 0; i < pos.count; i += 3) {
        const v = (c) => [0, 1, 2].map((n) => pos['get' + c](i + n)), [X, Y, Z] = [v('X'), v('Y'), v('Z')], in_ = (q, lo, hi) => Math.max(...q) > lo && Math.min(...q) < hi;
        if (!in_(X, x0, x1) || !in_(Z, z0, z1) || !in_(Y, a.y + 0.1, a.y + h)) continue;
        for (let m = 0; m <= 20; m++) for (let n = 0; n <= 20 - m; n++) {                    // a leaning triangle: look at points on it
          const [x, y, z] = [X, Y, Z].map((q) => q[0] + (q[1] - q[0]) * m / 20 + (q[2] - q[0]) * n / 20);
          if (x > x0 && x < x1 && z > z0 && z < z1 && y > a.y + 0.1 && y < a.y + h) hits.add([x, y, z].map((q) => +q.toFixed(1)).join());
        }
      }
    }
    for (const s of sides) {
      const c = [[s * 1.6, -PLATFORM], [s * 1.72, -PLATFORM], [s * 1.72, PLATFORM], [s * 1.6, PLATFORM]].map(([x, z]) => at(x, z));
      col.addPolygon(new Float32Array(c.flatMap((p) => [p.x, p.z])), { top: c[0].y + 1.2, bottom: c[0].y - 1, walkable: false });
      for (const z of [-41, -4.7, 4.7, 41]) docks.push({ net, dir, s, z, ...at(s * (EDGE + 0.6), z) });
    }
  }
  return { col, boards, docks, over, hits: [...hits], tris: k.tris };
}

// Everywhere a walker gets to from `from`, going up at most `jump` at a time. Returns a set of 'i,j,height in half metres'.
function flood(col, from, jump = 0) {
  const seen = new Set(), all = [], p = {}, id = (i, j, y) => `${i},${j},${Math.round(y * 2)}`, low = [], Q = [];
  const add = (i, j, y) => { const k = id(i, j, y); if (!seen.has(k)) { seen.add(k); Q.push([i, j, y]); all.push([i * G + O, y, j * G + O]); } };
  add(Math.round(from.x / G), Math.round(from.z / G), from.y);
  while (Q.length) {
    const [i, j, y] = Q.pop();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = p.x = (i + a) * G + O, z = p.z = (j + b) * G + O, g = col.groundAt(x, z, y + jump, jump ? 0 : STEP);
      p.y = Math.max(y + jump, g);                                 // a real step is short: the feet follow the stairs
      col.resolve(p, R, H, STEP);
      if (Math.hypot(p.x - x, p.z - z) > 0.12) continue;
      if (g < -0.5 && y - g > 0.8) { low.push([+x.toFixed(1), +g.toFixed(1), +z.toFixed(1), +y.toFixed(1)]); continue; }
      add(i + a, j + b, g);
    }
  }
  return { low, all, has: (q) => [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => seen.has(id(Math.round(q.x / G) + a, Math.round(q.z / G) + b, q.y)))) };
}

for (const { key, doors } of STOPS) test(`${key}: doors, boards, every platform on foot, no way onto the track`, async () => {
  assert.equal(HALL[key].length, doors.length);
  const { col, boards, docks, over, hits, tris } = await load(key);
  assert.ok(tris < (key === 'five_points' ? 80000 : 51000), `${tris} triangles`);
  assert.deepEqual(hits.slice(0, 8), [], 'in the way of the trains');
  for (const net of ['ns', 'ew']) if (FRAMES[net][key]) for (const dir of [1, -1]) assert.ok(boards.some((b) => b.net === net && b.dir === dir), `board ${net} ${dir}`);
  for (const h of HALL[key]) {
    const p = { ...h };
    assert.equal(col.resolve(p, R, H, STEP), 0, 'a free place to stand');
    assert.ok(Math.abs(col.groundAt(h.x, h.z, h.y) - h.y) < 0.02, 'on the floor');
  }
  const w = flood(col, HALL[key][0]);
  for (const h of HALL[key]) assert.ok(w.has(h), `door at ${h.x}, ${h.z}`);
  const miss = docks.filter((d) => !w.has(d)).map((d) => `${d.net}${d.dir}${d.s > 0 ? 'R' : 'L'} z ${d.z}`);
  assert.deepEqual(miss, [], 'platforms out of reach');
  const bare = w.all.filter(([x, y, z]) => !over.some(([a, b, c, d, h]) => x >= a && x <= c && z >= b && z <= d && h > y + 1.85 && h < y + 16)).map((q) => q.map((k) => +k.toFixed(1)).join());
  assert.deepEqual([bare.length, bare.slice(0, 12)], [0, []], 'floor without a ceiling for the camera');
  const low = w.all.filter(([x, y, z]) => over.some(([a, b, c, d, h]) => x >= a && x <= c && z >= b && z <= d && h > y + 0.6 && h < y + 1.85)).map((q) => q.map((k) => +k.toFixed(1)).join());
  assert.deepEqual([low.length, low.slice(0, 12)], [0, []], 'too low to walk under');
  const back = flood(col, docks[0]);
  for (const h of HALL[key]) assert.ok(back.has(h), 'and back up to the street');
  for (const [how, f] of [['walking', w], ['jumping', flood(col, HALL[key][0], JUMP)]]) assert.deepEqual(f.low.slice(0, 5), [], `${how} off the edge: x, y, z, from y`);
});
