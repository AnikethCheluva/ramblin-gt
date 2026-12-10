import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanName, validPose, hourAt, DAY } from '../server/room.js';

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
  assert.equal(validPose({ ...pose, mode: 'veh:' }), false);
  assert.equal(validPose({ ...pose, mode: 'veh:Solar' }), false);
  assert.equal(validPose({ ...pose, mode: 'veh:' + 'a'.repeat(25) }), false);
  assert.equal(validPose({ ...pose, mode: 'veh:solar<script>' }), false);
  assert.equal(validPose({ ...pose, mode: 7 }), false);
});

test('accepts every avatar mode, team vehicles included', () => {
  for (const mode of ['walk', 'rocket-bike', 'wreck', 'buzz', 'trike', 'veh:solar', 'veh:wreck_racing2', 'veh:marta_ns3']) {
    assert.equal(validPose({ ...pose, mode }), true, mode);
    assert.equal(validPose({ ...pose, y: 3050, mode }), true, mode + ' in a room');
  }
});

test('the shared clock starts at the default hour and wraps at midnight', () => {
  assert.equal(hourAt(0), DAY.start);
  assert.equal(hourAt(180000), DAY.start + 1);
  const toMidnight = ((24 - DAY.start) / DAY.rate) * 1000;
  assert.ok(Math.abs(hourAt(toMidnight + 90000) - 0.5) < 1e-9);
});

test('cleans player names', () => {
  assert.equal(cleanName('  Buzz\u0000  Fan  '), 'Buzz Fan');
  assert.equal(cleanName('x'.repeat(40)).length, 20);
  assert.equal(cleanName(42), '');
  assert.equal(cleanName('\n\t'), '');
});
