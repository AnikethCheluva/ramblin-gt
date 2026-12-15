// The assisted yoke (src/planes/assist.js) on the real flight model: a player with keys (0 or 1) or a thumb gets what they expect.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fit, step, state, thrust, drag, sigma, TYPES, KT, G, FPM } from '../src/planes/flight.js';
import { assist } from '../src/planes/assist.js';

const P = fit('172S'), DT = 1 / 60, DEG = 180 / Math.PI;
const V = (s) => Math.hypot(s.vx, s.vy, s.vz), HS = (s) => Math.hypot(s.vx, s.vz);
// fly: ctrl(t, s) -> the player's keys { pitch, roll, thr, flaps, brake }; returns the touchdowns
function fly(s, ctrl, secs, mem = {}) {
  const ev = [];
  for (let t = 0; t < secs; t += DT) {
    mem.agl = s.y;
    const e = step(s, P, assist({ pitch: 0, roll: 0, thr: s.thr, flaps: s.flaps, brake: 0, ...ctrl(t, s) }, s, P, DT, mem), DT, 0);
    if (e) ev.push(e.touch);
  }
  return ev;
}
// level at 85 kt, 150 m up, at the power that balances the drag there
const v85 = 85 * KT, sg = sigma(150), qS = 0.5 * 1.225 * sg * v85 * v85 * P.S, t0 = thrust(P, v85, sg, 0);
const THR = (qS * drag(P, P.W / qS, 0) - t0) / (thrust(P, v85, sg, 1) - t0);
const level = () => state({ y: 150, vz: -v85, ground: false, pitch: 0.03, thr: THR });

test('take-off: S held from 55 kt, let go 1 s after lift-off: no hard landing, nothing worse than -300 ft/min', () => {
  const s = state(); let tl = null, worst = 0;
  const ev = fly(s, (t, s) => { if (!s.ground && tl === null) tl = t; if (tl !== null && t > tl + 1 && !s.ground) worst = Math.min(worst, s.vy); return { thr: 1, pitch: HS(s) >= 55 * KT && (tl === null || t < tl + 1) ? 1 : 0 }; }, 45);
  assert.ok(worst / FPM >= -300 && ev.every((v) => v / FPM >= -300), `worst ${Math.round(worst / FPM)} ft/min, touchdowns ${ev.map((v) => Math.round(v / FPM))}`);
});
test('take-off: let go 0, 0.5 or 1 s after lift-off (keys or thumb, every type): never back on the runway, 30 m up and climbing 45 s on', () => {
  for (const type of Object.keys(TYPES)) for (const touch of [false, true]) for (const rel of [0, 0.5, 1]) {
    const Q = fit(type), s = state({ pitch: Q.T.td || 0 }), mem = { touch }; let tl = null, back = 0;
    for (let t = 0; t < 45; t += DT) {
      if (!s.ground && tl === null) tl = t;
      mem.agl = s.y;
      const pitch = HS(s) >= Q.T.vr * KT && (tl === null || t < tl + rel) ? 1 : 0;
      if (step(s, Q, assist({ pitch, roll: 0, thr: 1, flaps: 0, brake: 0 }, s, Q, DT, mem), DT, 0)) back++;
    }
    assert.ok(!back && s.y > 30 && s.vy > 0, `${type} ${touch ? 'thumb' : 'keys'} +${rel} s: ${back} touchdowns, ${s.y.toFixed(1)} m, ${Math.round(s.vy / FPM)} ft/min`);
  }
});
// The Cub on the 6% road (steeper than 63% of its best climb gradient) only needs 5 m: it gets 5.4. Its 450 ft/min leaves 0.8 m/s
// over that road even at Vy, and the roll and the speed up take about 10 s of the 45; no climb-away tried did better than 12.3 m
// (speed floors from Vr up to Vy, tried offline in December 2026), and each cost the 172S its own 15 m.
test('take-off up a road that rises 2-6%: let go 0 or 1 s after lift-off, 15 m over the road 45 s on (the Cub on 6%: 5 m)', () => {
  for (const type of Object.keys(TYPES)) for (const k of [0.02, 0.04, 0.06]) for (const rel of [0, 1]) {
    const Q = fit(type), s = state({ pitch: Q.T.td || 0 }), mem = {}; let tl = null;
    const need = k > (0.63 * Q.T.roc * FPM) / (Q.T.vy * KT) ? 5 : 15;
    for (let t = 0; t < 45; t += DT) {
      const gy = -s.z * k, g = s.ground;
      if (!s.ground && tl === null) tl = t;
      mem.agl = s.y - gy;
      step(s, Q, assist({ pitch: HS(s) >= Q.T.vr * KT && (tl === null || t < tl + rel) ? 1 : 0, roll: 0, thr: 1, flaps: 0, brake: 0 }, s, Q, DT, mem), DT, gy);
      if (g && !s.ground) { s.y += mem.rise * DT; s.vy += mem.rise; }   // as plane.js does at the lift-off
    }
    assert.ok(!s.ground && s.vy > 0 && s.y + s.z * k > need, `${type} ${k * 100}% +${rel} s: ${(s.y + s.z * k).toFixed(1)} m over the road (${need} needed)`);
  }
});
test('climbing out with S held, a 0.3 s tap of W at 50 m levels it off below 80 m', () => {
  const s = state(); let tw = null;
  const ev = fly(s, (t, s) => { if (tw === null && s.y > 50) tw = t; return { thr: 1, pitch: tw === null ? (HS(s) >= 55 * KT ? 1 : 0) : t < tw + 0.3 ? -1 : 0 }; }, 90);
  assert.ok(!ev.length && s.y < 80 && Math.abs(s.vy) < 0.5, `${s.y.toFixed(1)} m, ${Math.round(s.vy / FPM)} ft/min`);
});
test('take-off: let go 3 s after lift-off, still climbing 45 s on', () => {
  const s = state(); let tl = null;
  const ev = fly(s, (t, s) => { if (!s.ground && tl === null) tl = t; return { thr: 1, pitch: HS(s) >= 55 * KT && (tl === null || t < tl + 3) ? 1 : 0 }; }, 45);
  assert.ok(!ev.length && s.vy > 0, `vy ${Math.round(s.vy / FPM)} ft/min, touchdowns ${ev.length}`);
});
test('take-off roll with the assist: 1005 ft within 5%', () => {
  const s = state(); let roll = null;
  fly(s, (t, s) => { if (!s.ground && roll === null) roll = -s.z; return { thr: 1, pitch: HS(s) >= 55 * KT ? 1 : 0 }; }, 40);
  assert.ok(Math.abs(roll / 0.3048 - 1005) <= 50, `${Math.round(roll / 0.3048)} ft`);
});
test('D held 10 s: at most 42 degrees of bank, at most 3 m lost', () => {
  const s = level(); let bank = 0;
  fly(s, (t, s) => { bank = Math.max(bank, s.roll); return { roll: t < 10 ? 1 : 0 }; }, 18);
  assert.ok(bank * DEG <= 42 && s.y - 150 >= -3, `bank ${(bank * DEG).toFixed(1)}, height ${(s.y - 150).toFixed(1)} m`);
});
test('a 0.4 s tap of D: wings level (under 1 degree) within 3 s', () => {
  const s = level(); let at = null;
  fly(s, (t, s) => { if (t > 0.4 && at === null && Math.abs(s.roll) < 1 / DEG) at = t - 0.4; return { roll: t < 0.4 ? 1 : 0 }; }, 8);
  assert.ok(at !== null && at <= 3, `level after ${at} s`);
});
test('on the wheels: a 0.15 s tap of A at 40 kt turns at most 2 degrees; turns stay under 0.26 g', () => {
  const s = state({ vz: -40 * KT });
  fly(s, (t) => ({ roll: t < 0.15 ? -1 : 0, thr: 1 }), 1);
  assert.ok(Math.abs(s.yaw * DEG) <= 2, `${(s.yaw * DEG).toFixed(2)} deg`);
  for (const kt of [8, 15, 30, 45]) {
    const s = state({ vz: -kt * KT }); let yaw = 0, g = 0;
    fly(s, (t, s) => { if (t > 0 && t < 0.6) g = Math.max(g, (Math.abs(s.yaw - yaw) / DT) * HS(s) / G); yaw = s.yaw; return { roll: t < 0.5 ? 1 : 0, thr: 0.45 }; }, 1);
    assert.ok(g <= 0.26, `${kt} kt: ${g.toFixed(2)} g`);
  }
});
test('S held at 85 kt: the stall warning after 3.5 s or more, the stall after 5.5 s or more', () => {
  const s = level(); let warn = null, stall = null;
  fly(s, (t, s) => { if (warn === null && s.alpha > P.alS - 0.05) warn = t; if (stall === null && s.stall) stall = t; return { pitch: 1 }; }, 20);
  assert.ok((warn === null || warn >= 3.5) && (stall === null || stall >= 5.5), `warning ${warn}, stall ${stall}`);
});
test('hands off at 85 kt: holds 85 kt within 2 and the height; 45 s after a 0.5 s tap of S the height swings 1 m at most', () => {
  const s = level();
  fly(s, () => ({}), 90);
  assert.ok(Math.abs(V(s) / KT - 85) <= 2 && Math.abs(s.y - 150) < 3, `${(V(s) / KT).toFixed(1)} kt, ${(s.y - 150).toFixed(1)} m`);
  const q = level(); let lo = 1e9, hi = -1e9;
  fly(q, (t, q) => { if (t > 45) { lo = Math.min(lo, q.y); hi = Math.max(hi, q.y); } return { pitch: t >= 1 && t < 1.5 ? 1 : 0 }; }, 90);
  assert.ok(hi - lo <= 1, `swing ${(hi - lo).toFixed(2)} m`);
});
test('a dive: W held 2 s from 85 kt level at 100 m, then let go: it pulls out at least 40 m up', () => {
  const s = level(); s.y = 100; let low = 100;
  const ev = fly(s, (t, s) => { low = Math.min(low, s.y); return { pitch: t < 2 ? -1 : 0 }; }, 40);
  assert.ok(!ev.length && low >= 40, `lowest ${low.toFixed(1)} m, touchdowns ${ev.length}`);
});
// the flare by key taps: a 3 degree path at kt, power to idle at the flare height hf, S held d s; a touchdown no harder than 3 m/s, no bounce
function flares(flaps, kt, thr) {
  const v = kt * KT, g = (3 * Math.PI) / 180;
  let ok = 0, n = 0;
  for (const hf of [1, 2, 3, 4, 6, 8, 10]) for (const d of [0.1, 0.2, 0.3, 0.5, 0.8, 1.2]) {
    const s = state({ y: 30, vz: -v * Math.cos(g), vy: -v * Math.sin(g), ground: false, flaps, thr });
    let tf = null, td = null, again = 0, was = false;
    const ev = fly(s, (t, s) => {
      if (tf === null && s.y <= hf) tf = t;
      if (s.ground && td === null) td = t;
      if (!s.ground && was) again++;
      was = s.ground;
      const pitch = tf === null ? Math.max(-1, Math.min(1, 0.35 * (-v * Math.sin(g) - s.vy))) : t < tf + d ? 1 : 0;
      return { thr: tf === null ? Math.max(0, Math.min(1, thr + 0.05 * (kt - V(s) / KT))) : 0, flaps, pitch, brake: td !== null ? 1 : 0 };
    }, 40);
    n++; if (ev.length && ev[0] >= -3 && !again) ok++;
  }
  return [ok, n];
}
test('the flare by key taps: 85% or more of 42 land (3 degree path at 65 kt, full flaps, power to idle at the flare)', () => {
  const [ok, n] = flares(1, 65, 0.25);
  assert.ok(ok / n >= 0.85, `${ok} of ${n}`);
});
test('the flare by key taps without flaps: 85% or more of 42 land (3 degree path at 75 kt, power 0.3, to idle at the flare)', () => {
  const [ok, n] = flares(0, 75, 0.3);
  assert.ok(ok / n >= 0.85, `${ok} of ${n}`);
});
test('hands off on short final (3 degree path at 65 kt, full flaps, power 0.25, from 30 m): it lands, not hard', () => {
  const v = 65 * KT, g = (3 * Math.PI) / 180, s = state({ y: 30, vz: -v * Math.cos(g), vy: -v * Math.sin(g), ground: false, flaps: 1, thr: 0.25 });
  const ev = fly(s, () => ({ flaps: 1 }), 60);
  assert.ok(ev.length && ev[0] >= -3, `touchdowns ${ev.map((v) => Math.round(v / FPM))} ft/min`);
});
test('a thumb resting 6 px off centre (0.12) does nothing; the curve is squared', () => {
  const s = level(), mem = { touch: true };
  fly(s, () => ({ roll: 0.12, pitch: -0.1 }), 10, mem);
  assert.ok(Math.abs(s.roll * DEG) < 2 && Math.abs(s.y - 150) < 2, `bank ${(s.roll * DEG).toFixed(2)}, height ${(s.y - 150).toFixed(2)}`);
  assist({ pitch: 0, roll: 0.56 }, s, P, DT, mem);
  assert.ok(Math.abs(mem.r - 0.25) < 1e-9 && mem.p === 0);
});
test('a thumb at the stick\'s rim diagonally gets what two keys get (0.71 each), and a pull while banked holds the height as keys do', () => {
  const mem = { touch: true }, keys = {}, s = level();
  assist({ pitch: Math.SQRT1_2, roll: Math.SQRT1_2 }, s, P, DT, mem);
  for (let t = 0; t < 1; t += DT) assist({ pitch: Math.SQRT1_2, roll: Math.SQRT1_2 }, s, P, DT, keys);
  assert.ok(Math.abs(mem.p - Math.SQRT1_2) < 1e-9 && Math.abs(mem.r - Math.SQRT1_2) < 1e-9 && Math.abs(keys.p - mem.p) < 1e-9, `thumb ${mem.p}, keys ${keys.p}`);
  assist({ pitch: 0.995, roll: 0.1 }, s, P, DT, mem);   // pulling straight back, drifting a little sideways: no bank asked
  assert.ok(mem.r === 0 && mem.p > 0.98);
  // every type, from level at 1.4 Vs: bank and pull at the rim for 12 s, on a thumb and on keys
  for (const type of Object.keys(TYPES)) {
    const Q = fit(type), v = 1.4 * Q.T.vs[0] * KT, sg = sigma(150), q = 0.5 * 1.225 * sg * v * v * Q.S, t0 = thrust(Q, v, sg, 0);
    const thr = (q * (drag(Q, Q.W / q, 0) + Q.dCDg * 0) - t0) / (thrust(Q, v, sg, 1) - t0), end = [];
    for (const touch of [true, false]) {
      const p = state({ y: 150, vz: -v, ground: false, pitch: 0.03, thr, gear: 0 }), m = { touch };
      for (let t = 0; t < 12; t += DT) { m.agl = p.y; step(p, Q, assist({ pitch: Math.SQRT1_2, roll: Math.SQRT1_2, thr, flaps: 0, brake: 0, gear: 0 }, p, Q, DT, m), DT, 0); }
      end.push(p);
    }
    assert.ok(Math.abs(end[0].y - end[1].y) < 2 && Math.abs(end[0].roll - end[1].roll) < 2 / DEG, `${type}: thumb ${end[0].y.toFixed(1)} m ${(end[0].roll * DEG).toFixed(1)} deg, keys ${end[1].y.toFixed(1)} m ${(end[1].roll * DEG).toFixed(1)} deg`);
  }
});
