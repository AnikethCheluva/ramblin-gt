// McCamish Pavilion and State Farm Arena from inside: from every door a walker gets to the concourse, every section, the court and every
// other door; nobody falls, gets out or is caught; the doors in the list are the plan's; the size is kept and no sign is missing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createKit } from '../src/interiors/kit.js';
import { createCollide } from '../src/core/collide.js';
import { MCCAMISH, ARENA, rowY } from '../src/interiors/bowl_plan.js';

const R = 0.35, TALL = 1.75, STEP = 0.5, JUMP = 0.99, Y0 = 3200, G = 0.6;          // the player's size, step and jump; grid of the search
const pen = () => ({ measureText: () => ({ width: 50 }), createLinearGradient: () => ({ addColorStop() {} }) });
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy(pen(), { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) }) }) };
globalThis.requestAnimationFrame ??= (f) => setImmediate(f);
const list = readFileSync(new URL('../src/landmarks/interiors.js', import.meta.url), 'utf8'), material = () => new THREE.ShaderMaterial();

for (const [P, file, seats, calls] of [[MCCAMISH, 'mccamish', 8600, 8], [ARENA, 'arena', 16888, 8]]) {
  const col = createCollide({ x0: P.frame.x - 300, z0: P.frame.z - 300, x1: P.frame.x + 300, z1: P.frame.z + 300 }, () => 0, 2), seen = [], warn = console.warn;
  const ctx = { look: { lin: (h) => new THREE.Color(h), linV: (h) => new THREE.Vector3(...new THREE.Color(h)), litMaterial: material, unlitMaterial: material }, collide: col, U: { uNight: { value: 0 } }, avatar: {}, time: 0, utils: { mergeGeometries: (l) => l[0] } };
  const kit = createKit(ctx, { key: P.key, origin: { x: P.frame.x, y: Y0, z: P.frame.z }, rot: P.frame.rot });
  console.warn = (...a) => seen.push(a.join(' '));
  const { meta, build } = await import(`../src/interiors/${file}.js`), room = await build(ctx, kit);
  console.warn = warn;

  const p = {}, w = new THREE.Vector3(), l = new THREE.Vector3(), key = (i, j, y) => `${i},${j},${Math.round(y * 2)}`, out = [], falls = [];
  let walking = true;
  // one step of the grid, going up at most `jump`: the new height, or null
  function step(i, j, y, a, b, jump) {
    kit.toWorld(i * G, 0, j * G, l); kit.toWorld((i + a) * G, 0, (j + b) * G, w);
    let h = Y0 + y;
    for (const t of [0.5, 1]) {
      const X = p.x = l.x + (w.x - l.x) * t, Z = p.z = l.z + (w.z - l.z) * t, g = col.groundAt(X, Z, h + jump, jump ? 0 : STEP);
      p.y = Math.max(h + jump, g); col.resolve(p, R, TALL, STEP);
      if (Math.hypot(p.x - X, p.z - Z) > 0.12) return null;
      h = jump && t < 1 ? Math.max(g, h) : g;
    }
    if (h - Y0 < -0.5 || !Number.isFinite(room.ceilingAt((i + a) * G, (j + b) * G, h - Y0))) { out.push([i * G, y, j * G].map((v) => +v.toFixed(1))); return null; }
    if (y - h + Y0 > 1.3 && !jump && walking) falls.push([i * G, y, j * G, h - Y0].map((v) => +v.toFixed(1)));
    return h - Y0;
  }
  // everywhere from the cells in Q, on foot or by jumps as well, stopping at `known`; back: key -> the keys one comes from
  function flood(Q, jump = 0, known = null) {
    const all = new Map(Q.map((q) => [key(...q), q])), back = new Map(), stuck = [];
    while (Q.length) {
      const [i, j, y] = Q.pop(), from = key(i, j, y); if (known?.has(from)) continue;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const g = step(i, j, y, a, b, 0) ?? (jump ? step(i, j, y, a, b, jump) : null), k = g === null ? null : key(i + a, j + b, g);
        if (k === null) { stuck.push([i, j, y, a, b]); continue; }
        if (jump) back.set(k, [...(back.get(k) || []), from]);
        if (!all.has(k)) { const q = [i + a, j + b, g]; all.set(k, q); Q.push(q); }
      }
    }
    return { all, back, stuck };
  }
  const cell = (s) => [Math.round(s.x / G), Math.round(s.z / G), s.y], { all: walk, stuck } = flood([cell(meta.spawns[0])]); walking = false;
  const near = (x, y, z, r = 1, up = 0.4) => { for (const q of walk.values()) if (Math.abs(q[2] - y) < up && Math.hypot(q[0] * G - x, q[1] * G - z) < r) return true; return false; };

  test(`${P.name}: the doors in the list are the plan's`, () => {
    const row = list.slice(list.indexOf(`key: '${P.key}'`)), n = (t) => JSON.parse(`[${t}]`), doors = row.slice(0, row.indexOf('},\n  {') > 0 ? row.indexOf('},\n  {') : row.indexOf('\n];'));
    for (const [x, z, y, yaw] of P.doors) for (const v of [x, z, y, yaw]) assert.ok(doors.includes(String(v)), `${v}`);
    assert.deepEqual(n(/frame: \{ x: ([-\d.]+), z: ([-\d.]+), rot: ([-\d.]+)/.exec(row).slice(1).join()), [P.frame.x, P.frame.z, P.frame.rot]);
    assert.equal(meta.spawns.length, P.doors.length); assert.equal(meta.exits.length, P.doors.length);
  });

  test(`${P.name}: every door leads to the court, all sections and the other doors`, () => {
    assert.deepEqual(seen, []);                                                              // no sign was left out
    for (const s of [...meta.spawns, ...meta.exits]) assert.ok(near(s.x, s.y, s.z, s.r), `door at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
    assert.ok(near(0, 0.03, 0), 'the centre spot');
    const A = P.low.aisles, mid = (i, t) => { const a = A[i], b = A[(i + 1) % A.length]; return [0, 1].map((k) => ((a.f[k] + b.f[k]) * (1 - t) + (a.b[k] + b.b[k]) * t) / 2); };
    A.forEach((a, i) => { for (const r of [1, P.low.n - 2]) { const q = mid(i, (r + 0.5) / P.low.n); assert.ok(near(q[0], rowY(P.low, r), q[1]), `section ${P.low.base + (P.low.first - P.low.base + i) % A.length}, row ${r + 1}`); } });
    for (const T of P.tiers) for (const [s0, s1, n, first, pre] of T.spans) for (let i = 0; i < n; i++) for (const r of [0, T.n - 1]) { const [a, b] = [i, i + 1].map((j) => P.ring.at(s0 + (s1 - s0) * j / n, T.d + T.tread * (r + 0.5))), q = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; assert.ok(near(q[0], rowY(T, r), q[1], 1, 0.5), `section ${pre}${first + i}, row ${r + 1}`); }
  });

  test(`${P.name}: nobody falls, gets out or is caught, jumping as well`, () => {
    const start = [];                                                                        // places only a jump leads to: from there it must go back to one on foot
    for (const [i, j, y, a, b] of stuck) { const g = step(i, j, y, a, b, JUMP); if (g !== null) start.push([i + a, j + b, g]); }
    const { all, back } = flood(start, JUMP, walk), good = new Set(), todo = [...all.keys()].filter((k) => walk.has(k));
    while (todo.length) { const k = todo.pop(); if (good.has(k)) continue; good.add(k); todo.push(...(back.get(k) || [])); }
    const caught = [...all].filter(([k]) => !good.has(k)).map(([, q]) => [q[0] * G, q[2], q[1] * G].map((v) => +v.toFixed(1)));
    assert.deepEqual(falls, [], 'walked off an edge: x, y, z, down to'); assert.deepEqual(out, []); assert.deepEqual(caught, []);
  });

  test(`${P.name}: head room for the camera, size, seats`, () => {
    const tight = [];
    for (const [i, j, y] of walk.values()) { const c = room.ceilingAt(i * G, j * G, y); if (!(c > y + 2 && c < 40)) tight.push([i * G, y, j * G, c].map((v) => +v.toFixed(1))); }
    assert.deepEqual(tight, [], 'x, feet, z, ceiling');
    const n = room.rows.reduce((s, r) => s + r[3], 0); assert.ok(Math.abs(n / seats - 1) < 0.1, `${n} seats`);
    assert.ok(room.tris < 250e3, `${room.tris} triangles`); assert.ok(room.group.children.length <= calls, `${room.group.children.length} meshes`);
    for (const { max, min } of [new THREE.Box3().setFromPoints(room.rows.flatMap(([a, b, y]) => [new THREE.Vector3(a[0], y, a[1]), new THREE.Vector3(b[0], y, b[1])]))]) assert.ok(max.x > 40 && min.x < -40 && min.y >= 0);
    for (const [a, b, y, , dx, dz] of room.rows) if (y > 0) assert.ok(dx * (a[0] + b[0]) + dz * (a[1] + b[1]) < 0, 'rows look at the court');
    assert.equal(room.bench.home.length, room.bench.away.length);
    room.show({ home: 'GEORGIA TECH', away: 'GEORGIA', short: ['GT', 'UGA'], colors: ['#B3A369', '#BA0C2F'], score: [14, 12], clock: '0:48', shot: 9, period: '2ND', note: '' }); room.net(0, 1); room.net(0, 0); room.show(null); room.update(1);
  });
}
