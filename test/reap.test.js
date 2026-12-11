// Vehicles left behind (src/core/reap.js): home after some minutes alone, and never near the player, in view or in a game.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { ALONE, IDLE, leave, NEAR, tick } from '../src/core/reap.js';

test('a car left behind goes home, unseen', () => {
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 4000);
  const ctx = { state: 'play', activity: null, camera, avatar: { pos: new THREE.Vector3() }, heightAt: () => 0, scene: new THREE.Scene(), time: 0 };
  const car = { pos: new THREE.Vector3(), home: { x: 0, z: 5000 }, out: () => car.pos.z !== 5000, back: () => { car.pos.z = 5000; } };
  leave(car);
  const stand = (z, yaw) => { ctx.avatar.pos.set(0, 0, z); camera.position.set(0, 2, z); camera.rotation.y = yaw; camera.updateMatrixWorld(); };
  const wait = (s) => { for (let t = 0; t < s; t += 0.25) tick(ctx, 0.25); };
  const gone = () => !car.out();
  stand(NEAR - 10, Math.PI); wait(ALONE * 3); assert.ok(!gone(), 'you are near');
  stand(200, 0); wait(ALONE * 2); assert.ok(!gone(), 'you look at it');
  stand(0, 0); wait(2); ctx.activity = {}; stand(200, Math.PI); wait(ALONE * 2); assert.ok(!gone(), 'a game runs');
  ctx.activity = null; wait(ALONE - 2); assert.ok(!gone(), 'too early');
  ctx.state = 'pause'; wait(10); assert.ok(!gone(), 'paused');
  ctx.state = 'play'; wait(4); assert.ok(gone());
  car.pos.z = 5000;
});

test('a room nobody visits gives its buffers back once, and again after the next visit', () => {
  const room = new THREE.Mesh(new THREE.BoxGeometry()), bare = new THREE.Mesh(new THREE.BoxGeometry()), gone = [];
  room.name = bare.name = 'interior:test';
  room.visible = bare.visible = false;
  bare.geometry.attributes.position.array = null;   // freed after its upload: it must stay on the card
  for (const o of [room, bare]) o.geometry.addEventListener('dispose', () => gone.push(o));
  const ctx = { state: 'play', activity: null, avatar: { pos: new THREE.Vector3() }, scene: { children: [room, bare] }, time: 0 };
  const wait = (s) => { for (let t = 0; t < s; t++) { ctx.time++; tick(ctx, 1); } };
  wait(IDLE - 2); assert.equal(gone.length, 0);
  wait(IDLE); assert.deepEqual(gone, [room]);
  room.visible = true; wait(2); room.visible = false;
  wait(IDLE + 5); assert.equal(gone.length, 2);
});
