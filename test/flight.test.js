// The flying club's aircraft fly their POH numbers (club.md) at maximum weight, sea level, standard day.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fit, step, state, lift, drag, thrust, takeoff, landing, sigma, TYPES, H0, KT, FT, FPM, G } from '../src/planes/flight.js';

// club.md, as published (top speed with fairings where the POH says so; the model flies without them)
const POH = {
  '172S': { vmax: 126, roc: 730, vs: [53, 48], to: 960, ldg: 575, ceil: 14000, vy: 74, cr: [75, 8500, 124], bg: 68 },
  '172P': { vmax: 124, roc: 680, vs: [53, 48], to: 960, ldg: 575, ceil: 17000, vy: 76, cr: [75, 8500, 122], bg: 68 },
  '182T': { vmax: 150, roc: 924, vs: [54, 49], to: 795, ldg: 590, ceil: 18100, vy: 80, cr: [80, 7000, 145], bg: 76 },
};
const near = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= tol * want, `${what}: ${got.toFixed(1)} vs ${want} (${(tol * 100).toFixed(0)}%)`);
const dt = 1 / 60;

// Fly with a small autopilot: hold altitude (top speed) or hold an airspeed (climb), full throttle. -> { V, vy } averaged
function fly(P, { y = -H0, V, hold, secs = 120, thr = 1 }) {
  const s = state({ y, vz: -V, ground: false, pitch: 0.03 }), inp = { pitch: 0, roll: 0, thr, flaps: 0, brake: 0 }, y0 = y;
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
    near(fly(P, { V: 60, hold: 'alt', secs: 300 }).V / KT, R.vmax, 0.05, 'top speed kt');
    near(fly(P, { V: R.vy * KT, hold: 'speed', secs: 60 }).vy / FPM, R.roc, 0.15, 'climb fpm');
  });
  test(`${type}: cruise within 5% (at its power, or full throttle if that is less), best glide speed and ratio`, () => {
    const [pct, ft, kt] = R.cr, y = ft * FT - H0, thr = Math.min(1, pct / 100 / ((sigma(y) - P.c) / (1 - P.c)));
    near(fly(P, { y, V: kt * KT, hold: 'alt', secs: 300, thr }).V / KT, kt, 0.05, 'cruise KTAS');
    let best = 0, at = 0;   // power off, the propeller idling: lift over drag along the polar
    for (let V = 25; V < 60; V += 0.05) {
      const qS = 0.5 * 1.225 * V * V * P.S, cl = (P.m * G) / qS, ld = (cl * qS) / (qS * drag(P, cl, 0) - thrust(P, V, 1, 0));
      if (cl < lift(P, P.alS, 0) && ld > best) { best = ld; at = V / KT; }
    }
    assert.ok(Math.abs(at - R.bg) <= 3 && best > 8.5 && best < 10.5, `best glide ${best.toFixed(1)} at ${at.toFixed(1)} kt vs ${R.bg}`);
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
  const P = fit('172P'), s = state({ y: 500, vz: -50, ground: false }), inp = { pitch: 0, roll: 1, thr: 0.7, flaps: 0, brake: 0 };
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
