import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as look from '../src/core/look.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as sim from '../src/modules/football_sim.js';
import { createStage } from '../src/modules/football_stage.js';
import { TECH, GEORGIA } from '../src/modules/football_teams.js';

// A whole match with the real simulation, without a browser: the camera stays over the field and never jumps (but for a cut to a new drive), the ball is in the
// picture, no joint or ball becomes NaN, and nothing is left behind.
const PLACE = { key: 'bd', x: 413.95, z: 238.85, y: -4.72, yaw: Math.PI, layer: 0, crowd: null };
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) };
globalThis.innerWidth = 1280; globalThis.innerHeight = 720;
function world(aspect) {
  const ctx = {
    THREE, look, utils: { mergeGeometries }, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(55, aspect, 0.3, 1e4), audio: { ac: null }, ui: { reducedMotion: false },
    quality: { detail: 1 }, state: 'play', camOverride: null, collide: { groundAt: () => -4.72 }, renderer: { compileAsync: async () => {} }, casting: new Set(),
    castShadow: (m) => ctx.casting.add(m), uncastShadow: (m) => ctx.casting.delete(m),
  };
  const all = new Set(), J = Array.from({ length: 13 }, () => new THREE.Matrix4());
  ctx.characters = {
    all, flood: { value: 0 }, sync() { for (const c of all) { c.rot.fill(0); c.pelvisY = 0.93; c.over(c); assert.ok(c.rot.every(Number.isFinite) && c.pelvisY > 0.1 && c.pelvisY < 1.4); c.object.updateMatrixWorld(); for (const j of J) j.copy(c.object.matrixWorld); c.after(J); } },
    make() { const c = { object: new THREE.Group(), paint: new Float32Array(48), rot: new Float32Array(39), pelvisY: 0.93, phase: 0, t: 0, landT: 9, update(dt, v) { c.t += dt; c.phase = (c.phase + v * dt) % 1; }, dispose() { all.delete(c); c.object.removeFromParent(); } }; all.add(c); return c; },
  };
  return ctx;
}
for (const [name, team, aspect] of [['home', 0, 1.78], ['visitors', 1, 1.78], ['upright phone', 0, 0.46]]) test(`football stage: a match, ${name}`, async () => {
  const ctx = world(aspect), cam = ctx.camera, stage = await createStage(ctx, PLACE, [TECH, GEORGIA]), s = sim.create({ seed: team * 7 + 3 }), I = sim.newInput(), inputs = new Map([[77, I]]);
  s.men[team] = [77];
  const last = new THREE.Vector3(), V = new THREE.Vector3(), D = new THREE.Vector3(), o = { frames: 0, ball: 0, off: 0, fast: 0, turn: 0 };
  for (let n = 0; n < 9000 && s.phase !== sim.PHASE.END; n++) {
    const m = sim.mineOf(s, 77), b = s.ball;
    I.x = I.y = 0;
    if (s.phase === sim.PHASE.PICK && s.tick === 90) I.pick = 1 + ((n * 7) >> 3) % 3;
    if ((s.phase === sim.PHASE.SET && s.tick === 50) || (s.phase === sim.PHASE.KICK && s.tick === 110)) I.act = 1;
    if (s.phase === sim.PHASE.LIVE && m >= 0) {
      if (m === s.off * 7 && s.tick === 100) I.pass = 1 + n % 3;
      if ((m < 7 ? 0 : 1) !== s.off) { const x = b.x - s.px[m], y = b.y - s.py[m], r = Math.hypot(x, y) || 1; I.x = x / r; I.y = y / r; I.run = true; if (r < 2) I.act = 1; }
    }
    sim.step(s, inputs);
    stage.draw(s, { mine: sim.mineOf(s, 77), team, names: new Map() }, 1 / 60);
    const p = cam.position;
    assert.ok(Math.abs(p.z - PLACE.z) < 60 && Math.abs(p.x - PLACE.x) < 22 && p.y > -4.72 + 1.5, `the camera left the field: ${p.toArray()}`);
    if (o.frames++ && !((s.phase === sim.PHASE.PICK || s.phase === sim.PHASE.BREAK) && s.tick < 2)) o.fast = Math.max(o.fast, Math.hypot(p.x - last.x, p.z - last.z) * 60);
    last.copy(p);
    cam.getWorldDirection(D); o.turn = Math.max(o.turn, Math.abs(Math.atan2(D.x, D.z * (team ? -1 : 1))) * 180 / Math.PI);
    if (s.phase === sim.PHASE.LIVE || s.phase === sim.PHASE.KICK || s.phase === sim.PHASE.FLY) {
      o.ball++; V.set(PLACE.x - b.y, PLACE.y + b.z, PLACE.z + b.x).project(cam);
      if (Math.abs(V.x) > 1 || Math.abs(V.y) > 1 || V.z > 1) { o.off++; if (process.env.SHOW && n % 15 === 0) console.log(s.phase, s.tick, 'off', s.off, 'mine', m, 'ball', b.st, b.x.toFixed(1), b.y.toFixed(1), b.z.toFixed(1), 'at', V.x.toFixed(2), V.y.toFixed(2)); }
    }
  }
  if (process.env.SHOW) console.log(name, o, s.score);
  assert.ok(o.frames > 5000 && o.fast < 25.5, `fastest ${o.fast} m/s`);
  assert.ok(o.turn < 27, `turned ${o.turn} degrees away`);
  assert.ok(o.off / o.ball < 0.02, `the ball was out of the picture in ${o.off} of ${o.ball} frames`);
  stage.dispose();
  assert.equal(ctx.characters.all.size + ctx.casting.size + ctx.scene.children.length + ctx.characters.flood.value, 0);
  assert.equal(ctx.camOverride, null);
});
