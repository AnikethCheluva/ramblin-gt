// The texels of the sun's shadow map lie still on the ground while the player walks and the sun travels (src/core/shadow.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { U } from '../src/core/look.js';
import { createShadow } from '../src/core/shadow.js';

const gl = new Proxy({}, { get: (_, k) => (k === 'checkFramebufferStatus' ? () => 1 : k === 'FRAMEBUFFER_COMPLETE' ? 1 : () => {}) });
const renderer = (reversedDepthBuffer) => ({
  capabilities: { reversedDepthBuffer }, info: { render: {} }, getRenderTarget() {}, setRenderTarget() {}, getContext: () => gl,
  properties: { get: () => ({}) }, clear() {}, render() {},
});

for (const reversed of [false, true]) test(`shadow texels lie still, ${reversed ? 'reversed' : 'plain'} depth`, () => {
  const shadow = createShadow(renderer(reversed), new THREE.Scene(), () => 12), size = 4096;
  shadow.configure({ shadowSize: size, shadowHalf: 230, shadowEvery: 1 });
  const eye = new THREE.PerspectiveCamera(), me = new THREE.Vector3(1800, 12, -900), P = new THREE.Vector3(1840, 12, -870);
  const sun = (deg) => U.uSunDir.value.set(0.5, 0.6, 0.62).normalize().applyAxisAngle(new THREE.Vector3(1, 0, 0), deg * Math.PI / 180);
  const at = (p) => p.clone().applyMatrix4(U.uShadowMat.value);
  const off = (a, b) => Math.max(...['x', 'y'].map((k) => { const d = (a[k] - b[k]) * size; return Math.abs(d - Math.round(d)); }));
  sun(0); shadow.update(me, eye);
  const a = at(P), m = at(me);
  assert.ok(Math.abs(m.x - 0.5) < 1 / size && Math.abs(m.y - 0.5) < 1 / size, 'the player is in the middle');
  // along the light: the same texel, and what is nearer to the sun is in front
  const b = at(P.clone().addScaledVector(U.uSunDir.value, 30));
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) * size < 1e-3);
  assert.ok(reversed ? b.z > a.z : b.z < a.z);
  assert.ok(Math.abs(Math.abs(b.z - a.z) - 30 / 3000) < 1e-6);
  me.x += 7.3; me.z -= 2.9; shadow.update(me, eye);
  assert.ok(off(a, at(P)) < 1e-3, 'walking moves the map by whole texels');
  sun(0.5); shadow.update(me, eye);   // six seconds of play
  assert.ok(off(a, at(P)) < 1e-3, 'the sun does not move the texels on the ground');
  sun(5); shadow.update(me, eye);
  const c = at(me);
  assert.ok(Math.abs(c.x - 0.5) < 1 / size && Math.abs(c.y - 0.5) < 1 / size, 'laid afresh round the player');
});
