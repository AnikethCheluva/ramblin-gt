import test from 'node:test';
import assert from 'node:assert/strict';
import { createCollide } from '../src/core/collide.js';

test('shapes keep their heights and limits while the store grows, and go away by id', () => {
  const c = createCollide({ x0: 0, z0: 0, x1: 4000, z1: 4000 }, () => 0);
  for (let i = 0; i < 20000; i++) c.addBox(20 + (i % 200) * 19, 20 + Math.floor(i / 200) * 19, 2, 3, 0, { top: 1 + (i % 7), bottom: -1, id: i < 3 ? 'same' : 'b' + i });
  for (const i of [0, 1, 2, 5, 16383, 16384, 19999]) {
    const x = 20 + (i % 200) * 19, z = 20 + Math.floor(i / 200) * 19, [p] = c.shapesAt(x, z);
    assert.deepEqual([p.top, p.bottom, p.minx, p.maxx, p.minz, p.maxz], [1 + (i % 7), -1, x - 2, x + 2, z - 3, z + 3]);
    assert.equal(c.groundAt(x, z), 1 + (i % 7));
  }
  c.remove('same'); c.remove('b5');
  for (const i of [0, 1, 2, 5]) assert.equal(c.shapesAt(20 + i * 19, 20).length, 0);
  assert.equal(c.shapesAt(20 + 3 * 19, 20).length, 1);
  const p = c.shapesAt(20 + 3 * 19, 20)[0]; p.top = 9; assert.equal(c.groundAt(20 + 3 * 19, 20), 9);
});
