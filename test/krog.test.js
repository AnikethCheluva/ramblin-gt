// Krog Street Market and its neighbours, built on level ground: the budget, sound geometry, and doors one can walk through.
import test from 'node:test';
import assert from 'node:assert/strict';

const g2 = new Proxy({}, { get: (t, k) => (k === 'measureText' ? (s) => ({ width: s.length * 17 }) : t[k] ?? (() => {})), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document = { createElement: () => ({ getContext: () => g2 }) };
const [krog, look, { createCollide }] = await Promise.all(['eastside/krog.js', 'core/look.js', 'core/collide.js'].map((f) => import(`../src/${f}`)));
const heightAt = () => 17.1, collide = createCollide({ x0: 2400, z0: -900, x1: 4280, z1: 2640 }, heightAt), terrain = { x0: -2400, z0: -2720, dx: 5, nx: 1337 };
const group = await krog.build({ look, heightAt, terrain, collide, castShadow() {}, treeless: [], due: () => false });

test('at most 120,000 triangles in 8 meshes, no broken numbers', () => {
  let tris = 0, n = 0;
  group.traverse((o) => { if (!o.isMesh) return; n++; tris += o.geometry.index.count / 3; assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), o.name); });
  assert.ok(n <= 8 && tris > 60000 && tris <= 120000, `${n} meshes, ${tris} triangles`);
});
test('from Krog Street through the hall to the patio and out at the south door', () => {
  const p = { x: 3053, y: 17.1, z: 2001 };
  for (const [x, z] of [[3072.5, 2001], [3075.2, 1956.5], [3084.6, 1956], [3085.2, 1938.5], [3090.5, 1938.5], [3090.5, 1931], [3090.5, 1938], [3091.3, 1948], [3094.2, 1958], [3092, 1990], [3090.3, 2018], [3090.3, 2025]]) {
    let n = 0;
    while (Math.hypot(x - p.x, z - p.z) > 0.25 && n++ < 2000) { const l = Math.hypot(x - p.x, z - p.z); p.x += (x - p.x) / l * 0.07; p.z += (z - p.z) / l * 0.07; collide.resolve(p, 0.3, 1.8, 0.5); p.y = collide.groundAt(p.x, p.z, p.y); }
    assert.ok(n < 2000, `stuck at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} on the way to ${x}, ${z}`);
    if (z < 2020 && x > 3060) assert.ok(Math.abs(p.y - 17.5) < 0.05, `off the floor: ${p.y} at ${x}, ${z}`);
  }
});
