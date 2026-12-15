// The hangar's aircraft fly their POH numbers (club.md, research/planes4.md) at maximum weight, sea level, standard day.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fit, step, state, lift, drag, thrust, takeoff, landing, sigma, gearAuto, TYPES, H0, KT, FT, FPM, G } from '../src/planes/flight.js';

// As published (top speed with fairings where the POH says so; the model flies without them). vmax: the Cub's 87 mph; none for
// the SR22 and the Baron (their makers publish cruise, not top speed). ld: the best glide ratio's window (the 172S: its POH's
// about 9; the others publish none, so only a sane range).
const POH = {
  '172S': { vmax: 126, roc: 730, vs: [53, 48], to: 960, ldg: 575, ceil: 14000, vy: 74, cr: [75, 8500, 124], bg: 68, ld: [8.5, 10.5] },
  J3: { vmax: 76, roc: 450, vs: [33, 33], to: 370, ldg: 290, ceil: 11500, vy: 48, cr: [77, 1000, 65], bg: 48, ld: [7, 12] },
  SR22: { vmax: null, roc: 1251, vs: [73, 61], to: 1082, ldg: 1178, ceil: 17500, vy: 108, cr: [75, 8000, 180], bg: 88, ld: [8, 14] },
  G58: { vmax: null, roc: 1700, vs: [84, 73], to: 1373, ldg: 1440, ceil: 20688, vy: 105, cr: [75, 6000, 202], bg: 105, ld: [8, 14] },
};
const near = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= tol * want, `${what}: ${got.toFixed(1)} vs ${want} (${(tol * 100).toFixed(0)}%)`);
const dt = 1 / 60;

// Fly with a small autopilot: hold altitude (top speed) or hold an airspeed (climb), full throttle. -> { V, vy } averaged
function fly(P, { y = -H0, V, hold, secs = 120, thr = 1 }) {
  const s = state({ y, vz: -V, ground: false, pitch: 0.03, gear: 0 }), inp = { pitch: 0, roll: 0, thr, flaps: 0, brake: 0 }, y0 = y;
  let n = 0, sv = 0, svy = 0;
  for (let t = 0; t < secs; t += dt) {
    const v = Math.hypot(s.vx, s.vy, s.vz);
    inp.pitch = Math.max(-1, Math.min(1, hold === 'alt' ? -0.3 * s.vy - 0.02 * (s.y - y0) : 0.12 * (v - V)));
    step(s, P, inp, dt, -1e4);
    if (t > secs * 0.6) { n++; sv += v; svy += s.vy; }
  }
  return { V: sv / n, vy: svy / n };
}

for (const type of Object.keys(TYPES)) {
  const P = fit(type), R = POH[type];
  test(`${type}: stall speeds, flaps up and down, within 2 kt`, () => {
    for (const [f, want] of [[0, R.vs[0]], [1, R.vs[1]]]) {
      let cl = 0;
      for (let a = -0.2; a < 0.6; a += 0.0005) cl = Math.max(cl, lift(P, a, f));
      const vs = Math.sqrt((2 * P.m * G) / (1.225 * P.S * cl)) / KT;
      assert.ok(Math.abs(vs - want) <= 2, `flaps ${f}: ${vs.toFixed(1)} kt vs ${want}`);
    }
  });
  test(`${type}: top speed within 5%, climb within 15%`, () => {
    if (R.vmax) near(fly(P, { V: R.vmax * KT, hold: 'alt', secs: 300 }).V / KT, R.vmax, 0.05, 'top speed kt');
    near(fly(P, { V: R.vy * KT, hold: 'speed', secs: 60 }).vy / FPM, R.roc, 0.15, 'climb fpm');
  });
  test(`${type}: cruise within 5% (at its power, or full throttle if that is less), best glide speed and ratio`, () => {
    const [pct, ft, kt] = R.cr, y = ft * FT - H0, thr = Math.min(1, pct / 100 / ((sigma(y) - P.c) / (1 - P.c)));
    near(fly(P, { y, V: kt * KT, hold: 'alt', secs: 300, thr }).V / KT, kt, 0.05, 'cruise KTAS');
    let best = 0, at = 0;   // power off, the propeller idling: lift over drag along the polar
    for (let V = 15; V < 70; V += 0.05) {
      const qS = 0.5 * 1.225 * V * V * P.S, cl = (P.m * G) / qS, ld = (cl * qS) / (qS * drag(P, cl, 0) - thrust(P, V, 1, 0));
      if (cl < lift(P, P.alS, 0) && ld > best) { best = ld; at = V / KT; }
    }
    assert.ok(Math.abs(at - R.bg) <= 3 && best > R.ld[0] && best < R.ld[1], `best glide ${best.toFixed(1)} at ${at.toFixed(1)} kt vs ${R.bg}`);
  });
  test(`${type}: the static thrust cap binds and stays below a third of the weight`, () => {
    assert.ok(thrust(P, 1, 1) === P.Tcap && P.Tcap < P.W / 3, `static ${thrust(P, 1, 1).toFixed(0)} N, cap ${P.Tcap.toFixed(0)} N, W ${P.W.toFixed(0)} N`);
  });
  test(`${type}: take-off and landing ground rolls within 20%`, () => {
    near(takeoff(P) / FT, R.to, 0.2, 'take-off roll ft');
    near(landing(P) / FT, R.ldg, 0.2, 'landing roll ft');
  });
  test(`${type}: service ceiling within 15%`, () => {
    const best = (y) => Math.max(...[0.9, 1, 1.15].map((k) => fly(P, { y, V: (k * R.vy * KT) / Math.sqrt(Math.pow(1 - 2.2558e-5 * (y + H0), 4.2559)), hold: 'speed', secs: 50 }).vy));
    let lo = 0, hi = 30000;
    for (let i = 0; i < 12; i++) { const h = (lo + hi) / 2; if (best(h * FT - H0) > 100 * FPM) lo = h; else hi = h; }
    near(lo, R.ceil, 0.15, 'ceiling ft');
  });
}

test('on the ground: brakes stop it, the nose wheel turns it, and it lifts off near the rotation speed', () => {
  const P = fit('172S'), s = state({ y: 0 }), inp = { pitch: 0, roll: 1, thr: 0.3, flaps: 0, brake: 0 };
  for (let t = 0; t < 10; t += dt) step(s, P, inp, dt, 0);
  assert.ok(s.ground && Math.abs(s.yaw) > 1, `taxi turn ${s.yaw}`);
  inp.thr = 0; inp.brake = 1;
  for (let t = 0; t < 10; t += dt) step(s, P, inp, dt, 0);
  assert.equal(Math.hypot(s.vx, s.vz), 0);
  const t2 = state({ y: 0 }), go = { pitch: 1, roll: 0, thr: 1, flaps: 0, brake: 0 };
  let v = 0;
  for (let t = 0; t < 60 && t2.ground; t += dt) { step(t2, P, go, dt, 0); v = Math.hypot(t2.vx, t2.vz); }
  assert.ok(!t2.ground && v / KT > 45 && v / KT < 65, `lift-off at ${(v / KT).toFixed(1)} kt`);
});

test('in the air: a bank turns it, a held pull stalls it, the wheels report the touchdown', () => {
  const P = fit('172S'), s = state({ y: 500, vz: -50, ground: false }), inp = { pitch: 0, roll: 1, thr: 0.7, flaps: 0, brake: 0 };
  for (let t = 0; t < 1; t += dt) step(s, P, inp, dt, 0);
  inp.roll = 0;
  const yaw0 = s.yaw;
  for (let t = 0; t < 3; t += dt) step(s, P, inp, dt, 0);
  assert.ok(s.yaw - yaw0 > 0.2, `turned ${s.yaw - yaw0}`);
  const t2 = state({ y: 800, vz: -40, ground: false }), pull = { pitch: 1, roll: 0, thr: 0, flaps: 0, brake: 0 };
  let stalled = false;
  for (let t = 0; t < 30; t += dt) { step(t2, P, pull, dt, 0); stalled ||= t2.stall; }
  assert.ok(stalled);
  const t3 = state({ y: 3, vz: -30, vy: -2, ground: false });
  let ev = null;
  for (let t = 0; t < 5 && !ev; t += dt) ev = step(t3, P, { pitch: 0, roll: 0, thr: 0, flaps: 0 }, dt, 0);
  assert.ok(ev && ev.touch < 0 && t3.ground);
});

test('the Cub: on all three wheels at rest, the tail up by its tail speed, off the ground within 10% of its take-off speed', () => {
  const P = fit('J3'), s = state({ y: 0, pitch: TYPES.J3.td }), inp = { pitch: 0, roll: 0, thr: 1, flaps: 0, brake: 0 };
  let up = null, off = null, v = 0;
  for (let t = 0; t < 40 && s.ground; t += dt) {
    v = Math.hypot(s.vx, s.vz);
    if (up === null && s.pitch < 0.01) up = v / KT;
    inp.pitch = v >= P.T.vr * KT ? 1 : 0;
    step(s, P, inp, dt, 0);
    if (!s.ground) off = v / KT;
  }
  assert.ok(up !== null && up <= P.T.tailV + 1.5 && up > 0.6 * P.T.tailV, `tail up at ${up?.toFixed(1)} kt`);
  assert.ok(off !== null && Math.abs(off - P.T.vr) <= 0.1 * P.T.vr, `off at ${off?.toFixed(1)} kt vs ${P.T.vr}`);
  const r = state({ y: 0, pitch: 0 });   // put down level: it settles on its tail
  for (let t = 0; t < 2; t += dt) step(r, P, { pitch: 0, roll: 0, thr: 0, flaps: 0, brake: 1 }, dt, 0);
  assert.ok(Math.abs(r.pitch - TYPES.J3.td) < 1e-6, `at rest ${r.pitch}`);
  const q = state({ y: 3, vz: -17, vy: -1, ground: false, pitch: 0.4 });   // a three-point landing: the pitch stops at td
  for (let t = 0; t < 3 && !q.ground; t += dt) step(q, P, { pitch: 1, roll: 0, thr: 0, flaps: 0 }, dt, 0);
  assert.ok(q.ground && q.pitch <= TYPES.J3.td + 1e-9);
});

test('the Baron: its gear comes up climbing away and down coming down below 150 m, takes 6 s, adds drag, and is down on the ground', () => {
  assert.equal(gearAuto(1, 40, 3), 1);
  assert.equal(gearAuto(1, 70, 3), 0);
  assert.equal(gearAuto(0, 200, -3), 0);
  assert.equal(gearAuto(0, 100, -2), 1);
  assert.equal(gearAuto(0, 400, 0, 1), 1);
  assert.equal(gearAuto(0, 5, 0), 1);
  // low level flight and a climb fading to level (vy -1..1) leave it as it is, up or down
  for (const want of [0, 1]) for (const vy of [-1, 0, 0.5, 1]) for (const agl of [20, 80, 140]) assert.equal(gearAuto(want, agl, vy), want, `${want} ${agl} m ${vy} m/s`);
  // levelling off in the circuit after coming down to it (a bump of up to 1.5 m/s, the power still back) leaves it down; a
  // go-around and the hands-off climb after the take-off (2 m/s), both at full power, bring it up
  for (const [vy, thr] of [[1.2, 0.8], [1.5, 1], [2, 0.6], [3, 0.5]]) assert.equal(gearAuto(1, 100, vy, 0, thr), 1, `${vy} m/s at ${thr}`);
  assert.equal(gearAuto(1, 100, 3, 0, 1), 0);
  // approach flaps out, power on, holding height in the base turn: the climb rate wanders to 1.7 m/s, the gear stays down
  for (const vy of [1.6, 1.7, 2, 2.9]) assert.equal(gearAuto(1, 110, vy, 0.5, 0.8), 1, `approach flaps, ${vy} m/s`);
  assert.equal(gearAuto(1, 110, 4, 0.5, 1), 0);   // a go-around with approach flaps still raises it
  assert.equal(gearAuto(1, 61, 2, 0, 1), 0);
  const P = fit('G58'), s = state({ y: 300, vz: -60, ground: false }), inp = { pitch: 0, roll: 0, thr: 0.7, flaps: 0, brake: 0, gear: 0 };
  for (let t = 0; t < 3; t += dt) step(s, P, inp, dt, -1e4);
  assert.ok(Math.abs(s.gear - 0.5) < 0.02, `half way after 3 s: ${s.gear}`);
  assert.ok(P.dCDg > 0 && fit('SR22').dCDg === 0);
  const slow = (g) => { const q = state({ y: 300, vz: -80, ground: false, gear: g }); for (let t = 0; t < 60; t += dt) step(q, P, { pitch: -0.3 * q.vy, roll: 0, thr: 0.7, flaps: 0, brake: 0 }, dt, -1e4); return Math.hypot(q.vx, q.vz); };
  assert.ok(slow(1) < slow(0) - 3, 'gear down is slower');
  const g = state({ y: 0, gear: 0.2 });
  for (let t = 0; t < 7; t += dt) step(g, P, { pitch: 0, roll: 0, thr: 0, flaps: 0, brake: 1, gear: 0 }, dt, 0);
  assert.equal(g.gear, 1);
});

test('the SR22: its castering nose wheel turns by braking one side, so a turn on the ground costs speed', () => {
  const run = (type, roll) => { const P = fit(type), s = state({ y: 0, vz: -8 }); for (let t = 0; t < 3; t += dt) step(s, P, { pitch: 0, roll, thr: 0.2, flaps: 0, brake: 0 }, dt, 0); return Math.hypot(s.vx, s.vz); };
  assert.ok(run('SR22', 1) < run('SR22', 0) - 0.5 && Math.abs(run('172S', 1) - run('172S', 0)) < 0.05);
});
