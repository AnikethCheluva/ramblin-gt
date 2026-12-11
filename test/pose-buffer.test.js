import test from 'node:test';
import assert from 'node:assert/strict';
import { lateAt, PoseBuffer } from '../src/modules/pose-buffer.js';
import { LATE, RANGE } from '../server/wire.js';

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

test('the last pose is shown also when its clock jumped back', () => {
  const buffer = new PoseBuffer(100), out = {}, pose = { y: 0, z: 0, yaw: 0, teleport: false };
  buffer.add({ ...pose, seq: 1, x: 0, mode: 'ride:a:1' }, 1000);
  buffer.add({ ...pose, seq: 2, x: 2, mode: 'walk' }, 700);
  buffer.sample(5000, out);
  assert.deepEqual([out.x, out.mode], [2, 'walk']);
});

test('teleports discard older samples', () => {
  const buffer = new PoseBuffer();
  buffer.add({ seq: 1, x: 0, y: 0, z: 0, yaw: 0, mode: 'walk', teleport: false }, 100);
  buffer.add({ seq: 2, x: 100, y: 0, z: 0, yaw: 0, mode: 'walk', teleport: true }, 200);
  const result = {};
  buffer.sample(200, result);
  assert.equal(result.x, 100);
});

// A player walks or drives away from you and back. The server sends every pose near you, then 3 a second, then one in 1.8 s.
test('far players move smoothly although their poses come seldom', () => {
  const buffer = new PoseBuffer(LATE[0]), out = {}, speed = 14, posAt = (t) => (t < 5000 ? 90 : t < 45000 ? 90 + (t - 5000) / 1000 * speed : Math.max(90, 650 - (t - 45000) / 1000 * speed));
  let next = 0, seq = 0, was = null, worst = 0, stalls = 0, lateNear = 0;
  for (let t = 0; t < 84000; t += 16) {
    const x = posAt(t), rate = x < RANGE[0] ? 0 : x < RANGE[1] ? 2 : 3;
    if (t >= next && (t <= 5000 ? t === 0 : true)) { buffer.add({ seq: ++seq, x, y: 0, z: 0, yaw: 0, mode: 'walk', teleport: false, late: LATE[rate] }, t + 40); next = t + [67, 200, 300, 1800][rate]; }
    if (!buffer.sample(t, out)) continue;
    buffer.ease(Math.max(LATE[rate], lateAt(out.x)), 16);
    const v = was === null ? 0 : Math.abs(out.x - was) / 0.016;
    worst = Math.max(worst, v);
    if (t > 6000 && t < 83000 && Math.abs(t - 45000) > 3000 && v < speed * 0.5) stalls++;
    if (x < 100 && t > 80000) lateNear = Math.max(lateNear, buffer.delay);
    was = out.x;
  }
  assert.ok(worst < speed * 1.6, 'never jumps: ' + worst.toFixed(1) + ' m/s');
  assert.ok(stalls < 20, 'hardly ever stops: ' + stalls + ' frames');
  assert.ok(lateNear < LATE[0] + 30, 'near again: shown as before, ' + lateNear.toFixed(0) + ' ms late');
});

test('someone who joins far away: their very first pose is a seldom one', () => {
  const buffer = new PoseBuffer(LATE[3]), out = {};
  assert.equal(buffer.add({ seq: 1, x: 900, y: 0, z: 0, yaw: 0, mode: 'walk', teleport: false, late: LATE[3] }, 60000), true);
  assert.equal(buffer.sample(60001, out) && out.x, 900);
});

test('who gets out of a car steps beside it: the car does not slide there', () => {
  const buffer = new PoseBuffer(0), out = {}, pose = { y: 0, z: 0, yaw: 0, teleport: false };
  buffer.add({ ...pose, seq: 1, x: 0, mode: 'wreck' }, 100);
  buffer.add({ ...pose, seq: 2, x: 2, mode: 'walk' }, 200);
  buffer.sample(190, out);
  assert.deepEqual([out.x, out.mode], [0, 'wreck']);
  buffer.sample(200, out);
  assert.deepEqual([out.x, out.mode], [2, 'walk']);
});

// You come to someone from afar while they stand; then they set off. The page switches the delay at once (multiplayer.js).
test('who sets off after a rest near you is shown on time, from where they stood', () => {
  const buffer = new PoseBuffer(LATE[3]), out = {}, pose = { y: 0, z: 0, yaw: 0, mode: 'walk', teleport: false };
  buffer.add({ ...pose, seq: 1, x: 8, late: LATE[3] }, 1000);
  buffer.delay = LATE[0];
  for (let i = 1; i < 20; i++) buffer.add({ ...pose, seq: 1 + i, x: 8 + i * 0.3, late: LATE[0] }, 10000 + i * 67);
  let was = 8;
  for (let t = 10067; t < 11000; t += 16) { buffer.sample(t, out); assert.ok(out.x - was < 0.1, `a step of ${out.x - was} m`); was = out.x; }
  assert.ok(was > 8 + ((11000 - 10000 - LATE[0]) / 67 - 2) * 0.3);
});
