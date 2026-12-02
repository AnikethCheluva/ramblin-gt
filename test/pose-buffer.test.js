import test from 'node:test';
import assert from 'node:assert/strict';
import { PoseBuffer } from '../src/modules/pose-buffer.js';

test('interpolates position and takes the shortest path across north', () => {
  const buffer = new PoseBuffer(0);
  buffer.add({ seq: 1, x: 0, y: 0, z: 0, yaw: Math.PI - 0.1, mode: 'walk', teleport: false }, 100);
  buffer.add({ seq: 2, x: 10, y: 0, z: 0, yaw: -Math.PI + 0.1, mode: 'walk', teleport: false }, 200);
  const result = {};
  assert.equal(buffer.sample(150, result), true);
  assert.equal(result.x, 5);
  assert.ok(Math.abs(result.yaw - Math.PI) < 0.001);
  assert.equal(buffer.add({ seq: 1 }, 201), false);
});

test('teleports discard older samples', () => {
  const buffer = new PoseBuffer();
  buffer.add({ seq: 1, x: 0, y: 0, z: 0, yaw: 0, mode: 'walk', teleport: false }, 100);
  buffer.add({ seq: 2, x: 100, y: 0, z: 0, yaw: 0, mode: 'walk', teleport: true }, 200);
  const result = {};
  buffer.sample(200, result);
  assert.equal(result.x, 100);
});
