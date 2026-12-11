// A pitched roof as one shape (src/core/collide.js `rise`).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCollide } from '../src/core/collide.js';

test('people stand on a hipped roof where it is drawn, and bump into the house below it', () => {
  const c = createCollide({ x0: -50, z0: -50, x1: 50, z1: 50 }, () => 0);
  const rise = { x: 0, z: 0, ax: 1, az: 0, l: 6, w: 4, r: 2, y: 3 };
  c.addPolygon(Float32Array.of(-5.5, -3.5, 5.5, -3.5, 5.5, 3.5, -5.5, 3.5), { top: 3, bottom: -1 });
  c.addBox(0, 0, 6, 4, 0, { top: 5, bottom: 2.9, rise });
  assert.equal(c.groundAt(0, 0), 5);
  assert.ok(Math.abs(c.groundAt(0, 2) - 4) < 1e-6 && Math.abs(c.groundAt(4, 0) - 4) < 1e-6);   // half way down the side and the end
  assert.ok(Math.abs(c.groundAt(0, 3.9) - 3.05) < 1e-6);
  assert.equal(c.groundAt(0, 10), 0);
  const p = { x: 0, y: 4, z: 2 };   // on the slope: free to walk
  assert.equal(c.resolve(p, 0.35, 1.8, 0.45), 0);
  const q = { x: 0, y: 0, z: 3.3 };   // in the wall: out
  assert.ok(c.resolve(q, 0.35, 1.8, 0.45) > 0 && q.z > 3.8);
});

test('shapes keep their holes, can be switched off and on, and are gone once removed', () => {
  const C = createCollide({ x0: 0, z0: 0, x1: 100, z1: 100 }, () => 0), sq = (a, b) => new Float32Array([a, a, b, a, b, b, a, b]);
  C.addPolygon(sq(10, 30), { top: 5, bottom: 0, id: 'house', holes: [sq(15, 25)] });
  C.addBox(60, 60, 2, 2, 0.4, { top: 1, bottom: 0, id: 'twice' }); C.addBox(60, 60, 1, 1, 0, { top: 3, bottom: 0, id: 'twice' });
  assert.equal(C.groundAt(12, 12), 5); assert.equal(C.groundAt(20, 20), 0);
  const p = { x: 12, y: 0, z: 20 }; assert.ok(C.resolve(p, 0.3) > 0); assert.ok(p.x < 10 || p.x > 15);
  const [s] = C.shapesAt(12, 12);
  assert.deepEqual([s.id, s.top, s.minx, s.maxz], ['house', 5, 10, 30]);
  s.alive = false; assert.equal(C.groundAt(12, 12), 0); s.alive = true; assert.equal(C.groundAt(12, 12), 5);
  C.remove('twice'); assert.equal(C.groundAt(60, 60), 0); assert.equal(C.shapesAt(60, 60).length, 0); assert.equal(C.groundAt(12, 12), 5);
});
