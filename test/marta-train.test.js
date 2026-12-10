import assert from 'node:assert/strict';
import test from 'node:test';
import { SOLIDS } from '../src/marta/train.js';
import { DOORS_Z, TRAIN } from '../src/marta/time.js';

test('the boxes in a train stay inside it, clear of its doors and its aisle', () => {
  assert.ok(SOLIDS.length <= 80);
  for (const b of SOLIDS) {
    const [x0, z0, x1, z1, top] = b, at = JSON.stringify(b);
    assert.ok(x0 < x1 && z0 < z1 && top > 0 && top < 2.4, at);
    assert.ok(Math.max(-x0, x1) <= 1.6 && Math.max(-z0, z1) <= TRAIN / 2, at);
    for (const d of DOORS_Z) if (x1 > 1.2 || x0 < -1.2) assert.ok(z1 <= d - 0.649 || z0 >= d + 0.649, `${at} stands in the door at ${d}`);
  }
  // a walker 0.35 m in radius: the middle line is free, with 0.9 m round it everywhere but in the cabs
  for (let z = -42; z <= 42; z += 0.05) {
    const at = SOLIDS.filter((b) => z > b[1] && z < b[3]);
    const left = Math.max(-1.48, ...at.filter((b) => b[2] < 0).map((b) => b[2])), right = Math.min(1.48, ...at.filter((b) => b[0] > 0).map((b) => b[0]));
    assert.ok(!at.some((b) => b[0] <= 0 && b[2] >= 0) && right - left >= 0.9, `aisle at z ${z.toFixed(2)}: ${left} to ${right}`);
  }
  // both sides are shut between the doors, so nobody falls out
  for (const side of [-1, 1]) for (let z = -42; z <= 42; z += 0.05) {
    if (DOORS_Z.some((d) => Math.abs(z - d) < 0.66)) continue;
    assert.ok(SOLIDS.some((b) => b[1] <= z && b[3] >= z && b[0] < side * 1.53 && b[2] > side * 1.53 && b[4] >= 2), `hole in the wall at z ${z.toFixed(2)}`);
  }
});
