import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as look from '../src/core/look.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as sim from '../src/modules/baseball_sim.js';
import { createStage } from '../src/modules/baseball_stage.js';
import { TECH, GEORGIA } from '../src/modules/baseball_teams.js';

// A whole match with the real simulation, without a browser: the ball is in the picture, the camera stays in the park, no joint becomes NaN, screen() and plate()
// undo each other, and nothing is left behind.
const PLACE = { x: 217.9, z: -303.7, y: -9.05, yaw: 9.8 * Math.PI / 180, board: { x: 289, y: 1, z: -402, yaw: 3.8, w: 10.4, h: 8.2 }, rows: [[200, -7, -300, 190, -290, 0.7, 0.7]] };
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) };
function world(w, h) {
  globalThis.innerWidth = w; globalThis.innerHeight = h;
  const all = new Set(), J = Array.from({ length: 13 }, () => new THREE.Matrix4()), ctx = {
    THREE, look, utils: { mergeGeometries }, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(55, w / h, 0.3, 1e4), audio: { ac: null }, ui: { reducedMotion: false },
    quality: { detail: 1 }, state: 'play', camOverride: null, heightAt: () => -9.1, renderer: { compileAsync: async () => {} }, castShadow() {},
  };
  ctx.characters = {
    all, flood: { value: 0 }, sync() { for (const c of all) { if (!c.object.visible) continue; c.rot.fill(0); c.pelvisY = 0.93; c.over(c); assert.ok(c.rot.every(Number.isFinite) && c.pelvisY > 0.1 && c.pelvisY < 1.4); c.object.updateMatrixWorld(); for (const j of J) j.copy(c.object.matrixWorld); c.after(J); } },
    make() { const c = { object: new THREE.Group(), paint: new Float32Array(48), rot: new Float32Array(39), pelvisY: 0.93, phase: 0, t: 0, landT: 9, setLook() {}, update(dt, v) { c.t += dt; c.phase = (c.phase + v * dt) % 1; }, dispose() { all.delete(c); c.object.removeFromParent(); } }; all.add(c); return c; },
  };
  return ctx;
}
const camOf = (s) => (s.phase === sim.PHASE.BREAK || s.phase === sim.PHASE.END ? 'wide' : sim.playTime(s) >= 0 ? 'ball' : s.off === 0 ? 'bat' : 'pitch');
for (const [name, w, h, bat, pitch] of [['wide', 1280, 720, 105, 85], ['upright phone', 375, 812, 90, 75], ['phone across', 844, 390, 75, 75]])   // how high the strike zone is at least, in pixels
  test(`baseball stage: a match, ${name}`, async () => {
  const ctx = world(w, h), cam = ctx.camera, stage = await createStage(ctx, PLACE, [TECH, GEORGIA]), s = sim.create({ seed: 6380, level: 1 }), V = new THREE.Vector3(), o = { ball: 0, off: 0, safe: 0 }, b = {}, p = {}, q = {};
  for (let n = 0; n < 30000 && s.phase !== sim.PHASE.END; n++) {
    sim.step(s);
    const view = camOf(s);
    stage.draw(s, { cam: view, team: 0 }, 1 / 60);
    const c = cam.position;
    assert.ok(c.y > PLACE.y + 1.5 && c.x > 195 && c.x < 319 && c.z > -400 && c.z < -286, `the camera left the park: ${c.toArray()}`);
    if (view === 'bat' || view === 'pitch') {
      for (const [u, v] of [[0.216, 0.48], [-0.216, 1.07]]) { stage.screen(u, v, p); assert.ok(p.on, `${view}: the strike zone is in the picture`); stage.plate(p.x, p.y, q); assert.ok(Math.hypot(q.u - u, q.v - v) < 1e-3, `plate() undoes screen(): ${q.u} ${q.v}`); }
      stage.screen(0, 1.07, p); stage.screen(0, 0.48, q); assert.ok(q.y - p.y >= (view === 'bat' ? bat : pitch) && p.y > 80 && q.y < h - 70, `${view}: zone from ${p.y | 0} to ${q.y | 0}`);
      stage.screen(1, 0.8, p); stage.screen(0, 0.8, q); assert.equal(Math.sign(p.x - q.x), view === 'bat' ? 1 : -1, 'first base is on the right as the catcher sees it');
    }
    if (view !== 'ball') continue;
    const about = sim.scene(s), F = Math.sin(PLACE.yaw), G = Math.cos(PLACE.yaw), see = (x, y, z) => V.set(PLACE.x + F * x + G * y, PLACE.y + z, PLACE.z - G * x + F * y).project(cam);
    if (about === 'trot' || (about === 'base' && s.phase === sim.PHASE.DEAD && s.tick > 45)) { sim.manAt(s, 9, b); see(b.x, b.y, 1); o.safe++; assert.ok(Math.abs(V.x) < 0.5 && Math.abs(V.y) < 0.6 && V.z < 1, `${about}: the batter is in the middle of the picture: ${V.x} ${V.y}`); }
    if (about === 'home') { see(0, 0, 0.5); assert.ok(Math.abs(V.x) < 0.95 && Math.abs(V.y) < 0.95 && V.z < 1, 'home plate is in the picture'); }
    if (about !== 'ball' || sim.ballAt(s, b).i >= 0 || sim.playOf(s).why === sim.WHY.FOUL) continue;
    o.ball++; see(b.x, b.y, b.z);
    if (Math.abs(V.x) > 1 || Math.abs(V.y) > 1 || V.z > 1) { o.off++; if (process.env.SHOW && n % 10 === 0) console.log(sim.playTime(s).toFixed(2), b.x.toFixed(0), b.y.toFixed(0), b.z.toFixed(0), 'at', V.x.toFixed(2), V.y.toFixed(2)); }
  }
  if (process.env.SHOW) console.log(name, o, s.score);
  assert.equal(s.phase, sim.PHASE.END);
  assert.ok(o.safe > 60 && o.ball > 300 && o.off / o.ball < 0.03, `the ball was out of the picture in ${o.off} of ${o.ball} frames`);
  stage.dispose();
  assert.equal(ctx.characters.all.size + ctx.scene.children.length + ctx.characters.flood.value, 0);
  assert.equal(ctx.camOverride, null);
});
