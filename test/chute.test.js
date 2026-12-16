// Under a parachute (src/planes/chute.js): how long 600 m take, how soft the touchdown is, the turn rate, the glide, and a
// round canopy's drift. Flown at 60 steps a second over flat ground.
import test from 'node:test';
import assert from 'node:assert/strict';
import { glide, rocket, sink, speed, SINK, LAND, TURN, ROUND, DRIFT } from '../src/planes/chute.js';

const DT = 1 / 60, wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
// from h m up with velocity V0; keys(c, p) -> [mx, my]; until the ground. -> { t, V (at touchdown), c, p (x, z), maxRoll }
function fly(h, V0, keys = () => [0, 0], round = false, yaw = 0) {
  const c = { yaw, roll: 0 }, V = { ...V0 }, p = { x: 0, y: h, z: 0 };
  let t = 0, maxRoll = 0;
  while (p.y > 0 && t < 300) {
    const [mx, my] = keys(c, p, t);
    glide(c, V, mx, my, p.y, DT, round);
    p.x += V.x * DT; p.y += V.y * DT; p.z += V.z * DT; t += DT;
    maxRoll = Math.max(maxRoll, Math.abs(c.roll));
  }
  return { t, V, c, p, maxRoll, h: Math.hypot(V.x, V.z) };
}
const bail = { x: 0, y: 0, z: -50 };   // out of an aircraft at about 100 kt, heading north

test('the profile: fast up high, gentle near the ground', () => {
  assert.equal(sink(600), SINK);
  assert.ok(SINK >= 12 && SINK <= 14);
  assert.equal(sink(0), LAND);
  assert.ok(LAND >= 4 && LAND <= 5);
  assert.ok(sink(15) > LAND && sink(15) < SINK, 'eases over the last 25 m');
  assert.equal(sink(30), SINK);
  assert.ok(sink(600, 1) > SINK && sink(600, 0, 1) < SINK && sink(0, 0, 1) < LAND, 'W sinks more, S less (a flare near the ground)');
  assert.ok(speed() >= 8 && speed() <= 10 && speed(1) > speed() && speed(0, 1) < speed());
});

test('600 m down in about 50 s, and a soft touchdown, whatever the keys', () => {
  const n = fly(600, bail);
  assert.ok(n.t > 45 && n.t < 55, `neutral: ${n.t.toFixed(1)} s (was 86 s at 7 m/s)`);
  assert.ok(-n.V.y <= 5 && -n.V.y >= 3.5, `touchdown ${(-n.V.y).toFixed(2)} m/s down`);
  assert.ok(Math.abs(n.h - speed()) < 0.1, `gliding ${n.h.toFixed(2)} m/s at touchdown`);
  const w = fly(600, bail, () => [0, 1]);
  assert.ok(w.t < n.t && w.t > 40, `W held: ${w.t.toFixed(1)} s`);
  assert.ok(-w.V.y <= 5.5 && w.h > n.h, `W held: down ${(-w.V.y).toFixed(2)}, forward ${w.h.toFixed(2)} m/s`);
  const s = fly(600, bail, () => [0, -1]);
  assert.ok(s.t > n.t && s.t < 70, `S held: ${s.t.toFixed(1)} s`);
  assert.ok(-s.V.y <= 4 && s.h <= 5, `S held: down ${(-s.V.y).toFixed(2)}, forward ${s.h.toFixed(2)} m/s`);
  const flare = fly(600, bail, (c, p) => [0, p.y < 15 ? -1 : 0]);   // S only at the end
  assert.ok(-flare.V.y < -n.V.y, `a flare at 15 m: down ${(-flare.V.y).toFixed(2)} m/s`);
  for (const r of [n, w, s, flare]) assert.ok(Math.hypot(r.V.x, r.V.y, r.V.z) < 16, 'under the rockets\' hard landing (16 m/s)');
});

test('a rocket whose parachute opens by itself near the ground still lands soft', () => {
  for (const vy of [-20, -40, -80, -150]) {   // rockets.js opens it at 20 + 0.8 |vy| m over the ground
    const r = fly(20 + 0.8 * -vy, { x: 5, y: vy, z: 0 });
    assert.ok(-r.V.y <= 5.5 && Math.hypot(r.V.x, r.V.y, r.V.z) < 16, `from ${vy} m/s: down ${(-r.V.y).toFixed(2)} m/s`);
  }
});

test('A / D turn at 30-40 degrees a second with a slight bank; the path follows', () => {
  const deg = (TURN * 180) / Math.PI;
  assert.ok(deg >= 30 && deg <= 40, `${deg.toFixed(1)} deg/s`);
  const r = fly(600, { x: 0, y: -12, z: -9 }, () => [1, 0]);
  assert.ok(r.maxRoll > 0.2 && r.maxRoll <= 0.35, `bank ${r.maxRoll.toFixed(2)} rad`);
  // 10 s of right turn: heading turned 10 TURN; the path turns as fast once steady (a circle of GLIDE / TURN m)
  const c = { yaw: 0, roll: 0 }, V = { x: 0, y: -12, z: -9 };
  for (let i = 0; i < 600; i++) glide(c, V, 1, 0, 300, DT);
  assert.ok(Math.abs(c.yaw - wrap(10 * TURN)) < 1e-6, 'heading');
  const a0 = Math.atan2(V.x, -V.z);
  glide(c, V, 1, 0, 300, DT);
  const rate = wrap(Math.atan2(V.x, -V.z) - a0) / DT;
  assert.ok(Math.abs(rate - TURN) < 0.02, `path turns ${rate.toFixed(3)} rad/s`);
  assert.ok(c.roll > 0, 'banked right in a right turn');
  for (let i = 0; i < 120; i++) glide(c, V, 0, 0, 300, DT);
  assert.ok(Math.abs(c.roll) < 0.01, 'wings level again when let go');
});

test('steered to a spot 300 m away from 500 m up, it lands on it', () => {
  // a pilot who turns toward the spot, then spirals down over it with S (as the browser drive does)
  const X = 300 * Math.cos(1), Z = -300 * Math.sin(1);
  const r = fly(500, bail, (c, p) => {
    const d = Math.hypot(X - p.x, Z - p.z), e = wrap(Math.atan2(X - p.x, -(Z - p.z)) - c.yaw);
    return [Math.max(-1, Math.min(1, 2 * e)), d < 40 ? -1 : 0];
  });
  const miss = Math.hypot(r.p.x - X, r.p.z - Z);
  assert.ok(miss < 20, `missed by ${miss.toFixed(1)} m`);
  assert.ok(-r.V.y <= 5, `down ${(-r.V.y).toFixed(2)} m/s`);
});

test('a round canopy (CAPS): about 9.5 m/s down, drifts a few m/s where the keys push, never in a circle', () => {
  assert.ok(ROUND >= 9 && ROUND <= 10 && ROUND * 196.85 < 2000, `${ROUND} m/s, ${Math.round(ROUND * 196.85)} ft/min`);
  const r = fly(600, { x: 0, y: 0, z: -40 }, () => [0, 0], true);
  assert.ok(Math.abs(-r.V.y - ROUND) < 0.01 && r.h < 0.01, `straight down at ${(-r.V.y).toFixed(2)} m/s`);
  assert.ok(r.t > 60 && r.t < 70, `${r.t.toFixed(1)} s from 600 m`);
  // D held all the way down: a straight drift to the right (east, heading north), the heading kept
  const d = fly(600, { x: 0, y: -9.5, z: 0 }, () => [1, 0], true);
  assert.ok(d.c.yaw === 0 && d.c.roll > 0 && d.c.roll < 0.06, 'heading kept, hardly a bank');
  assert.ok(d.p.x > 0.9 * DRIFT * d.t && Math.abs(d.p.z) < 1 && DRIFT <= 4, `drifted ${d.p.x.toFixed(0)} m right, ${d.p.z.toFixed(1)} m along`);
  const w = fly(600, { x: 0, y: -9.5, z: 0 }, () => [0, 1], true);   // W: forward (north, -z)
  assert.ok(-w.p.z > 0.9 * DRIFT * w.t && Math.abs(w.p.x) < 1, `W: ${(-w.p.z).toFixed(0)} m forward`);
});

test('a rocket gliding onto a roof edge flares for it, and is held clear of a wall', () => {
  // a roof 20 m up from x = 10 on (its wall the line x = 10), the street at 0; the rocket's low end 3 m over the roof's height, 9 m short
  const collide = {
    groundAt: (x, z, y) => (x >= 10 && y >= 19.5 ? 20 : 0),
    resolve(p, r, h) { if (p.y < 20 && p.x > 10 - r) { p.x = 10 - r; return 1; } return 0; },
  };
  const R = { C: { x: 1, y: 23 + 2, z: 0 }, V: { x: 12, y: -14.4, z: 0 }, len: 4, reach: 0.3, agl: 23, yaw: Math.PI / 2, roll: 0 };
  for (let i = 0; i < 30; i++) rocket(R, 0, 1, DT, collide);   // half a second, W held
  assert.ok(-R.V.y < 8, `sinking ${(-R.V.y).toFixed(2)} m/s half a second before the roof edge`);
  const L = { C: { x: 9.9, y: 10, z: 0 }, V: { x: 12, y: -12, z: 0 }, len: 4, reach: 0.3, agl: 8, yaw: Math.PI / 2, roll: 0 };
  rocket(L, 0, 0, DT, collide);
  assert.ok(Math.abs(L.C.x - (10 - 0.65)) < 1e-9, `held ${(10 - L.C.x).toFixed(2)} m off the wall`);
});
