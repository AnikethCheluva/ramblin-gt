// Last Jacket Standing: the markers in the hands (src/modules/paint_stage.js): the arm reaches where it is sent, elbow down and out.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { reach, GUNS } from '../src/modules/paint_stage.js';
import { MARKERS } from '../src/modules/paint_rules.js';

// player.js forward kinematics of one arm in the chest's frame: upper arm at the shoulder, forearm 0.29 down it, the hand 0.305 down that
function arm(r, j, side) {
  const ua = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(r[j], r[j + 1], r[j + 2])).setPosition(side * 0.21, 0.395, 0);
  const fa = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(r[j + 3], r[j + 4], r[j + 5])).setPosition(0, -0.29, 0);
  const m = ua.multiply(fa);
  return { hand: new THREE.Vector3(0, -0.305, 0).applyMatrix4(m), elbow: new THREE.Vector3().setFromMatrixPosition(m) };
}

test('an arm reaches a point in reach, its elbow down and to its own side', () => {
  const r = new Float32Array(39);
  for (const [side, j, t] of [[1, 15, [0.05, 0.34, -0.42]], [-1, 9, [0.05, 0.3, -0.45]], [1, 15, [0.1, 0.14, -0.25]], [-1, 9, [0.06, 0.12, -0.25]], [1, 15, [0.2, -0.1, -0.1]]]) {
    reach(r, j, side, new THREE.Vector3(...t));
    const { hand, elbow } = arm(r, j, side);
    assert.ok(hand.distanceTo(new THREE.Vector3(...t)) < 1e-3, `hand at ${hand.toArray()} for ${t}`);
    assert.ok(elbow.y < 0.395 && elbow.x * side > 0.1, `elbow at ${elbow.toArray()}`);
  }
  reach(r, 15, 1, new THREE.Vector3(0.4, 0.6, -0.9));   // too far: the arm points there, straight
  const { hand } = arm(r, 15, 1), d = new THREE.Vector3(0.4 - 0.21, 0.6 - 0.395, -0.9);
  assert.ok(hand.clone().sub(new THREE.Vector3(0.21, 0.395, 0)).normalize().dot(d.normalize()) > 0.999);
});

test('every marker has its own model', () => {
  const kinds = Object.keys(MARKERS).map(Number);
  assert.deepEqual(Object.keys(GUNS).map(Number), kinds);
  assert.equal(new Set(kinds.map((k) => GUNS[k].part)).size, kinds.length);
});
