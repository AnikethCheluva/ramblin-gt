import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createView } from '../src/core/view.js';
import { sortBySquare } from '../src/core/cells.js';

let seed = 7;
const rnd = (a, b) => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return a + (b - a) * (seed / 0x7fffffff); };

test('a list made with slack holds all that the camera sees until the view is stale', () => {
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 9000), m = new THREE.Matrix4(), f = new THREE.Frustum(), ball = new THREE.Sphere(), box = new THREE.Box3(), mid = new THREE.Vector3(), ext = new THREE.Vector3(), sun = new THREE.Vector3(0.7, 0.2, -0.4).normalize();
  let seen = 0, skipped = 0, kept = 0;
  for (const [move, turn] of [[0, 0], [1, 0.02], [3, 0.14], [10, Math.PI / 18]]) {
    const view = createView(move, turn);
    for (let k = 0; k < 40; k++) {
      cam.position.set(rnd(-900, 900), rnd(2, 200), rnd(-900, 900)); cam.rotation.set(rnd(-0.6, 0.3), rnd(-3, 3), 0, 'YXZ'); cam.updateMatrixWorld(); view.set(cam);
      if (turn) { cam.position.x += rnd(-move, move) * 0.7; cam.position.z += rnd(-move, move) * 0.7; cam.rotation.y += rnd(-turn, turn); cam.updateMatrixWorld(); }
      if (view.stale(cam)) continue;
      kept++;
      f.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      for (let i = 0; i < 300; i++) {
        ball.center.set(rnd(-1500, 1500), rnd(-30, 80), rnd(-1500, 1500)); ball.radius = rnd(1, 60);
        ball.getBoundingBox(box); box.getCenter(mid); box.getSize(ext).multiplyScalar(0.5);
        if (f.intersectsSphere(ball)) { seen++; assert.ok(view.sees(ball)); assert.ok(view.sees(ball, sun)); assert.ok(view.seesBox(mid, ext)); } else if (!view.sees(ball)) skipped++;
        // a spot in its shadow, on the ground or anywhere above it: when that is in view the ball must be cast
        mid.copy(ball.center).addScaledVector(sun, -rnd(0, 1) * (ball.center.y + 40) / sun.y);
        if (f.containsPoint(mid)) assert.ok(view.sees(ball, sun));
      }
    }
  }
  assert.ok(kept > 120 && seen > 5000 && skipped > 5000, `${kept} ${seen} ${skipped}`);
  const view = createView(1, 0.02); view.set(cam); assert.equal(view.stale(cam), false);
  cam.rotation.y += 0.03; cam.updateMatrixWorld(); assert.equal(view.stale(cam), true);
  view.set(cam); cam.position.y += 1.1; assert.equal(view.stale(cam), true);
  view.set(cam); cam.fov = 70; cam.updateProjectionMatrix(); assert.equal(view.stale(cam), true);
});

test('sorting by square keeps every triangle, and each lies in the box of its square', () => {
  const W = new Float32Array(3000).map(() => rnd(-700, 700)), idx = new Uint16Array(2400).map(() => rnd(0, 999));
  const key = (a) => { const t = []; for (let i = 0; i < a.length; i += 3) t.push(a.slice(i, i + 3).join()); return t.sort().join(' '); }, was = key(idx);
  const { start, box } = sortBySquare(idx, W, 128);
  assert.equal(key(idx), was);
  assert.equal(start.length, box.length + 1); assert.equal(start[0], 0); assert.equal(start.at(-1), 800);
  for (let c = 0; c < box.length; c++) for (let i = start[c] * 3; i < start[c + 1] * 3; i++) for (let k = 0; k < 3; k++) {
    const v = W[idx[i] * 3 + k];
    assert.ok(v >= box[c][k] && v <= box[c][k + 3]);
  }
});
