import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as look from '../src/core/look.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as sim from '../src/modules/basketball_sim.js';
import { createStage } from '../src/modules/basketball_stage.js';
import { matchTeams } from '../src/modules/basketball_teams.js';

// A whole match with the real simulation, without a browser: the ball is in the picture, the camera stays in its place beside the court, no
// joint or ball becomes NaN, the nets swing when a ball goes through, and nothing is left behind. The ctx is nearly the one of football_stage.test.js.
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) };
globalThis.innerWidth = 1280; globalThis.innerHeight = 720;
function world(aspect) {
  const ctx = {
    THREE, look, utils: { mergeGeometries }, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(55, aspect, 0.3, 1e4), audio: { ac: null }, ui: { reducedMotion: false },
    quality: { detail: 1 }, state: 'play', camOverride: null, renderer: { compileAsync: async () => {} }, casting: new Set(), castShadow: (m) => ctx.casting.add(m), uncastShadow: (m) => ctx.casting.delete(m),
  };
  const all = new Set(), J = Array.from({ length: 13 }, () => new THREE.Matrix4()), UP = new THREE.Matrix4().makeTranslation(0, 2.1, 0);
  ctx.characters = {
    all, flood: { value: 0 }, sync() { for (const c of all) { c.rot.fill(0); c.pelvisY = 0.93; c.over(c); assert.ok(c.rot.every(Number.isFinite) && c.pelvisY > 0.4 && c.pelvisY < 1.2); c.object.updateMatrixWorld(); for (const j of J) j.multiplyMatrices(c.object.matrixWorld, UP); c.after(J); } },
    make() { const c = { object: new THREE.Group(), paint: new Float32Array(48), rot: new Float32Array(39), pelvisY: 0.93, phase: 0, t: 0, landT: 9, update(dt, v) { c.t += dt; c.phase = (c.phase + v * dt) % 1; }, dispose() { all.delete(c); c.object.removeFromParent(); } }; all.add(c); return c; },
  };
  return ctx;
}
for (const [name, aspect] of [['wide', 1.78], ['upright phone', 0.46]]) test(`basketball stage: a match, ${name}`, async () => {
  const pushed = [0, 0], yaw = 138.3 * Math.PI / 180, place = { key: 'sf', x: 78.2, y: 26.7, z: 1928, yaw, rows: [[60, 28, 1900, 80, 1900, 0, 1]], away: [-15, -20, -5, -9], net: (side, k) => { assert.ok(k >= 0 && k <= 1); pushed[side] = Math.max(pushed[side], k); } };
  const ctx = world(aspect), cam = ctx.camera, stage = await createStage(ctx, place, matchTeams('sf', 5)), s = sim.create({ seed: 12, line: 1 }), V = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Matrix4();
  const balls = ctx.scene.children[0].children.find((m) => m.isInstancedMesh && m.count === 1); let frames = 0, off = 0, jump = 0;
  for (let n = 0; n < 16000 && s.phase !== sim.PHASE.END; n++) {
    sim.step(s, new Map()); stage.draw(s, { mine: -1, team: 0 }, 1 / 60);
    const p = cam.position, across = (p.x - place.x) * Math.cos(yaw) + (p.z - place.z) * Math.sin(yaw);
    assert.ok(across > 1 && across < 19 && p.y > place.y + 3 && p.y < place.y + (aspect < 1 ? 16.5 : 10.5), `the camera left its place: ${across} ${p.y - place.y}`);
    balls.getMatrixAt(0, M); V.setFromMatrixPosition(M); if (n > 2) jump = Math.max(jump, V.distanceTo(B)); B.copy(V);
    if (s.phase === sim.PHASE.LIVE || s.phase === sim.PHASE.FREE) { frames++; V.project(cam); if (Math.abs(V.x) > 1 || Math.abs(V.y) > 1) off++; }
  }
  assert.ok(off / frames < 0.02, `the ball was out of the picture in ${off} of ${frames} frames`);
  assert.ok(Number.isFinite(jump) && jump < 1.2, `the ball jumped ${jump} m`);
  assert.ok(pushed[0] > 0.9 && pushed[1] > 0.9, 'both nets moved');
  stage.dispose();
  assert.equal(ctx.characters.all.size + ctx.casting.size + ctx.scene.children.length + ctx.characters.flood.value, 0); assert.equal(ctx.camOverride, null);
});
