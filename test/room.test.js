import test from 'node:test';
import assert from 'node:assert/strict';
import { validPose } from '../server/room.js';

const pose = { seq: 1, x: 0, y: 1, z: 2, yaw: 0, mode: 'walk', teleport: false };

test('accepts a valid new pose', () => {
  assert.equal(validPose(pose, 0), true);
});

test('rejects malformed, stale and out-of-bounds poses', () => {
  assert.equal(validPose({ ...pose, x: NaN }), false);
  assert.equal(validPose({ ...pose, x: 20001 }), false);
  assert.equal(validPose({ ...pose, mode: 'unknown' }), false);
  assert.equal(validPose({ ...pose, teleport: 'yes' }), false);
  assert.equal(validPose(pose, 1), false);
});
