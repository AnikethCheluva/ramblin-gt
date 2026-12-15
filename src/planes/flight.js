// Flight model of a light aircraft (pure: no three.js, no ctx), tested by test/flight.test.js against the POH numbers of
// club.md and research/planes4.md. Point mass with an attitude: the pilot sets the angle of attack (elevator) and the bank
// (ailerons); lift, drag, thrust, gravity and the wheels do the rest. Turns are coordinated (the nose follows the flight path).
//   Lift   CL = CL0 + a * alpha (+ flaps), up to CL max (from the stall speeds), then it falls away.
//   Drag   CD = CD0 + flaps * dCD0 + k * CL^2 (+ the gear while it is down, where it retracts), CD0 fitted to the POH cruise (a
//          fixed-pitch propeller cannot turn full power at top speed, so the top speed only checks it); the idling propeller
//          adds (1 - throttle) * dCDp, fitted to the best glide speed.
//   Thrust min(static cap, eta(V) * P / V) * throttle, eta(V) = etaT * (1 - exp(-V / Vc)) fitted to cruise and climb;
//          power falls with density as (sigma - c) / (1 - c), c fitted to the service ceiling; the cap to the take-off roll.
//   Wheels rolling friction 0.02, brakes fitted to the landing roll, the steered wheel (nose or tail) turns it. A tail wheel
//          aircraft stands nose up on all three and lifts its tail as the speed comes; a castering nose wheel (the SR22)
//          steers by braking one side, so a turn costs a little speed.
// Units SI; speeds in m/s, angles in radians, y in game metres (sea level is y = -H0).
export const G = 9.81, H0 = 284.1, KT = 0.514444, FT = 0.3048, FPM = 0.00508;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

// POH at maximum weight, standard day (club.md; research/planes4.md for the other three). cr: cruise [% power, ft, KTAS]; bg:
// best glide KIAS; vc: the speed scale of the propeller's efficiency (lower for a constant-speed propeller, which holds its
// static thrust further into the roll, and for the slow Cub). fl: the flap settings by name (none on the Cub); app: the approach
// speed shown with full flaps (kt); eng, cyl, rpm: the engines, their cylinders and full-power rpm (the sound).
//   J3: no flaps; td the three-point attitude on the ground (rad), inc the wing's incidence (rad), tailV the speed (kt) by which
//       the tail is up; vr is the published take-off speed (39 mph). The ground rolls are Jane's (secondary); the cruise is 65 kt
//       at 2150 rpm (75 mph; the owner's manual has 73), which also gives the published 87 mph top speed within 5%; trim: hands off
//       it flies at 1.9 Vs (63 kt, the manual's cruise), not 1.6 (53 kt).
//   SR22: POH 13772 (3600 lb); caster: the nose wheel casters; caps: the whole-aircraft parachute (plane.js).  G58: Textron's specification sheet and AOPA; retract: the gear
//       comes up (gearAuto), bg is estimated (none published).
export const TYPES = {
  '172S': { m: 1157, hp: 180, S: 16.2, b: 11.0, base: 1.65, vs: [53, 48], cr: [75, 8500, 124], bg: 68, vy: 74, roc: 730, ceil: 14000, to: 960, ldg: 575, vr: 55, flap: 30, fl: ['up', '10°', '20°', 'full'], app: 65, eng: 1, cyl: 4, rpm: 2700 },
  J3: { m: 553, hp: 65, S: 16.58, b: 10.74, base: 4.9, vs: [33, 33], cr: [77, 1000, 65], bg: 48, vy: 48, roc: 450, ceil: 11500, to: 370, ldg: 290, vr: 34, flap: 0, vc: 20, td: 0.21, inc: 0.035, tailV: 18, trim: 1.9, fl: null, app: 45, eng: 1, cyl: 4, rpm: 2350 },
  SR22: { m: 1633, hp: 310, S: 13.46, b: 11.65, base: 2.21, vs: [73, 61], cr: [75, 8000, 180], bg: 88, vy: 108, roc: 1251, ceil: 17500, to: 1082, ldg: 1178, vr: 73, flap: 32, vc: 20, caster: true, caps: true, fl: ['up', '50%', 'full'], app: 78, eng: 1, cyl: 6, rpm: 2700 },
  G58: { m: 2495, hp: 600, S: 18.51, b: 11.53, base: 2.72, vs: [84, 73], cr: [75, 6000, 202], bg: 105, vy: 105, roc: 1700, ceil: 20688, to: 1373, ldg: 1440, vr: 85, flap: 30, vc: 20, retract: true, fl: ['up', 'approach', 'full'], app: 100, eng: 2, cyl: 6, rpm: 2700 },
};

// The retractable gear, by itself (the player's own and what others see of theirs): up once climbing away (60 m up, climbing
// 1.5 m/s or more with 70% power or more: the hands-off climb after the take-off is 2 m/s at full power), down when coming
// down (1.5 m/s or more) below 150 m, with full flaps or under 10 m; else it stays as it is, so low level flight, a climb
// fading to level and the little climb of levelling off in the circuit (up to about 1 m/s, the power still back) move nothing.
// It goes up at 60 m or more and takes 6 s each way, so to touch down before it is back down a player must come down 10 m/s on
// average (2,000 ft/min): a hard landing anyway. want: the gear asked for now (1 down); thr: the throttle (others' aircraft:
// not known, 1). With flaps out (approach) it takes a clear climb-away (3 m/s or more) to raise it, so holding height in the base turn
// with power on and approach flaps, where the climb rate wanders up to about 2 m/s, moves nothing.
export function gearAuto(want, agl, vy, flaps = 0, thr = 1) {
  if (agl < 10 || flaps > 0.9 || (agl < 150 && vy < -1.5)) return 1;
  return agl > 60 && vy > (flaps > 0.05 ? 3 : 1.5) && thr >= 0.7 ? 0 : want;
}

export function sigma(y) {   // ISA density ratio at game height y
  const h = Math.max(-500, y + H0), t = 1 - 2.2558e-5 * h;
  return Math.pow(t, 4.2559);
}
const RHO = 1.225, CL0 = 0.3, E = 0.75, ROT = 0.21, MUR = 0.02, GEAR = 6;   // ROT: 12 degrees nose up on the mains (tail strike); GEAR s up or down

// Forces along the path for a speed V, angle of attack al, flaps f (0..1), throttle thr, at density ratio sg.
export function lift(P, al, f) {
  const as = P.alS, cl = CL0 + P.a * al + f * P.dCL, top = P.CLmax0 + f * P.dCL;
  return al <= as ? cl : Math.max(0.65 * top, top - 2.5 * (al - as));
}
export const drag = (P, cl, f) => P.CD0 + f * P.dCD + P.k * cl * cl;
export function thrust(P, V, sg, thr = 1) {   // less the idling propeller's drag
  const pw = P.P0 * Math.max(0, (sg - P.c) / (1 - P.c));
  return thr * Math.min(P.Tcap * sg, (P.etaT * (1 - Math.exp(-Math.max(V, 0.5) / P.Vc)) * pw) / Math.max(V, 0.5)) - (1 - thr) * 0.5 * RHO * sg * V * V * P.S * P.dCDp;
}

// The numbers of one type, fitted once.
const fits = new Map();
export function fit(type) {
  if (fits.has(type)) return fits.get(type);
  const T = TYPES[type], W = T.m * G, AR = (T.b * T.b) / T.S;
  const P = { type, T, m: T.m, W, S: T.S, base: T.base, a: (2 * Math.PI * AR) / (AR + 2), k: 1 / (Math.PI * E * AR), P0: T.hp * 745.7, c: 0.12, Vc: T.vc || 40, Tcap: 1e9, mub: 0.4, dCDp: 0 };
  const q = (V) => 0.5 * RHO * V * V;
  P.CLmax0 = W / (q(T.vs[0] * KT) * T.S);
  P.dCL = W / (q(T.vs[1] * KT) * T.S) - P.CLmax0;
  P.alS = (P.CLmax0 - CL0) / P.a;
  P.alTrim = (P.CLmax0 / (T.trim || 1.6) ** 2 - CL0) / P.a;   // hands off: trimmed for trim x Vs (1.6 unless the type says)
  P.dCD = 0.045 * (T.flap / 30);
  P.dCDg = T.retract ? 0.018 : 0;   // the gear down (with it up for the cruise, climb and glide it is fitted to)
  // the most nose-up on the wheels: the tail wheel's three-point attitude, else the tail strike, kept 0.03 short of the stall
  P.rot = T.td ?? Math.min(ROT, P.alS - 0.03);
  // the cruise and the climb at Vy (full power, sea level): two linear equations in etaT and CD0
  const row = (V, extra, sg = 1, pw = 1) => {
    const cl = W / (sg * q(V) * T.S), qs = sg * q(V) * T.S * V;
    return [(1 - Math.exp(-V / P.Vc)) * P.P0 * pw, qs, qs * P.k * cl * cl + extra];   // A etaT - B CD0 = C
  };
  const [A1, B1, C1] = row(T.cr[2] * KT, 0, sigma(T.cr[1] * FT - H0), T.cr[0] / 100), [A2, B2, C2] = row(T.vy * KT, W * T.roc * FPM);
  P.etaT = (C1 * B2 - C2 * B1) / (A1 * B2 - A2 * B1);
  P.CD0 = (A1 * P.etaT - C1) / B1;
  // power lapse: the best climb at the ceiling is 100 ft/min
  const best = (y) => { let r = -1e9; const sg = sigma(y); for (let V = 20; V < 80; V += 0.5) { const cl = W / (0.5 * RHO * sg * V * V * T.S); if (cl > P.CLmax0) continue; r = Math.max(r, (thrust(P, V, sg) * V - 0.5 * RHO * sg * V * V * T.S * drag(P, cl, 0) * V) / W); } return r; };
  let lo = -0.6, hi = 0.6;
  for (let i = 0; i < 40; i++) { P.c = (lo + hi) / 2; if (best(T.ceil * FT - H0) > 100 * FPM) lo = P.c; else hi = P.c; }
  // the idling propeller: the best glide (the most lift for the drag, power off) at its speed
  const glide = (V) => { const cl = W / (q(V) * T.S); return cl / (drag(P, cl, 0) + P.dCDp); };
  lo = 0; hi = 0.1;
  for (let i = 0; i < 40; i++) { P.dCDp = (lo + hi) / 2; if (glide(T.bg * KT * 1.02) > glide(T.bg * KT * 0.98)) lo = P.dCDp; else hi = P.dCDp; }
  // the static cap: the take-off ground roll (it must bind: below the weight); the brakes: the landing roll
  lo = 500; hi = W;
  for (let i = 0; i < 40; i++) { P.Tcap = (lo + hi) / 2; if (takeoff(P) > T.to * FT) lo = P.Tcap; else hi = P.Tcap; }
  lo = 0; hi = 1.5;
  for (let i = 0; i < 40; i++) { P.mub = (lo + hi) / 2; if (landing(P) > T.ldg * FT) lo = P.mub; else hi = P.mub; }
  fits.set(type, P);
  return P;
}

export function state(o = {}) {
  return { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, roll: 0, thr: 0, flaps: 0, gear: 1, ground: true, alpha: 0, stall: false, ...o };
}

// One step. inp: { pitch -1..1 (pull up +), roll -1..1 (right +; nose wheel on the ground), thr 0..1, flaps 0..1, brake 0..1,
// gear 0..1 (1 down; where it retracts, it moves there in GEAR s, and is down on the ground) }.
// gy: the ground height under the aircraft. Returns null, or { touch: vertical speed } on the step it touches down.
const f = [0, 0, 0], u = [0, 0, 0];
export function step(s, P, inp, dt, gy) {
  s.thr = clamp(inp.thr, 0, 1);
  s.flaps += clamp((inp.flaps ?? s.flaps) - s.flaps, -0.15 * dt, 0.15 * dt);
  if (P.dCDg) s.gear += clamp((s.ground ? 1 : inp.gear ?? s.gear) - s.gear, -dt / GEAR, dt / GEAR);
  const sg = sigma(s.y), rho = RHO * sg, V = Math.hypot(s.vx, s.vy, s.vz), vs1 = P.T.vs[0] * KT;
  const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), cp = Math.cos(s.pitch), sp = Math.sin(s.pitch), cr = Math.cos(s.roll), sr = Math.sin(s.roll);
  f[0] = cp * sy; f[1] = sp; f[2] = -cp * cy;
  // up without roll = right0 x forward, right0 = (cos yaw, 0, sin yaw); then turned by the bank
  u[0] = -sy * f[1] * cr + cy * sr; u[1] = (sy * f[0] - cy * f[2]) * cr; u[2] = cy * f[1] * cr + sy * sr;
  const vf = s.vx * f[0] + s.vy * f[1] + s.vz * f[2], vu = s.vx * u[0] + s.vy * u[1] + s.vz * u[2];
  const al = (s.ground ? s.pitch : V > 1 ? Math.atan2(-vu, vf) : 0) + (P.T.inc || 0);
  s.alpha = al;
  s.stall = !s.ground && al > P.alS;
  const cl = lift(P, al, s.flaps), cd = drag(P, cl, s.flaps) + P.dCDg * s.gear, qS = 0.5 * rho * V * V * P.S;
  const Th = thrust(P, V, sg, s.thr);
  let ax = (Th * f[0]) / P.m, ay = (Th * f[1]) / P.m - G, az = (Th * f[2]) / P.m;
  if (V > 0.3) {
    const ix = s.vx / V, iy = s.vy / V, iz = s.vz / V, ud = u[0] * ix + u[1] * iy + u[2] * iz;
    let lx = u[0] - ud * ix, ly = u[1] - ud * iy, lz = u[2] - ud * iz;
    const ll = Math.hypot(lx, ly, lz) || 1, L = (qS * cl) / P.m / ll, D = (qS * cd) / P.m;
    lx *= L; ly *= L; lz *= L;
    ax += lx - D * ix; ay += ly - D * iy; az += lz - D * iz;
  }
  let ev = null;
  if (s.ground) {
    // On the wheels: the path is the heading, the nose wheel steers, the brakes and the tyres hold back.
    const vh = s.vx * sy - s.vz * cy;   // along the heading
    const up = ay + G, N = Math.max(0, G - up) * P.m, along = ax * sy - az * cy;
    let a = along, fr = (MUR + (clamp(inp.brake || 0, 0, 1) + (P.T.caster ? 0.15 * Math.abs(inp.roll) : 0)) * P.mub) * N / P.m;
    let v1 = vh + a * dt;
    if (Math.abs(v1) <= fr * dt) v1 = 0; else v1 -= Math.sign(v1) * fr * dt;
    const steer = clamp(inp.roll, -1, 1) * (0.05 + 0.45 / (1 + Math.abs(v1) / 8));
    s.yaw = wrap(s.yaw + (v1 * Math.tan(steer) / P.base) * dt);
    s.vx = v1 * Math.sin(s.yaw); s.vz = -v1 * Math.cos(s.yaw); s.vy = 0;
    // rotation: the elevator lifts the nose once there is air enough over it; a tail wheel aircraft rests at its three-point
    // attitude and its tail comes up between 60% and all of tailV (held down by S, and rotating back to it at Vr)
    const tail = P.T.td ? P.T.td * (1 - clamp((v1 / KT - 0.6 * P.T.tailV) / (0.4 * P.T.tailV), 0, 1)) : 0;
    const auth = Math.min(1, (v1 / (P.T.vr * KT)) ** 2), want = tail + Math.max(0, inp.pitch) * (P.rot - tail) * (P.T.td ? 1 : auth);
    s.pitch += clamp(want - s.pitch, -0.35 * dt, 0.35 * dt);
    s.roll += -s.roll * Math.min(1, 6 * dt);
    s.x += s.vx * dt; s.z += s.vz * dt; s.y = gy;
    // off the ground once the wing carries it, but not in the 0.3 s after a touchdown (the oleos and tyres take the landing)
    if ((s.settle = Math.max(0, (s.settle || 0) - dt)) === 0 && up > G + 0.02 && v1 > 0.8 * vs1) { s.ground = false; s.vy = (up - G) * dt; }
    return ev;
  }
  s.vx += ax * dt; s.vy += ay * dt; s.vz += az * dt;
  s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
  // attitude: the elevator sets the angle of attack (hands off: trimmed for about 1.6 Vs, P.alTrim), ailerons the bank
  const auth = Math.min(1, (V / vs1) ** 2), trim = P.alTrim;
  const want = inp.pitch >= 0 ? trim + inp.pitch * (P.alS + 0.06 - trim) : trim + inp.pitch * (trim + 0.12);
  s.pitch += clamp(3 * (want - al), -0.6, 0.6) * auth * dt - (s.stall ? 0.3 * dt : 0);
  s.pitch = clamp(s.pitch, -1.3, 1.3);
  s.roll += (inp.roll ? inp.roll * 1.1 * auth : -s.roll * 0.4) * dt;
  s.roll = clamp(s.roll, -1.2, 1.2);
  const hs = Math.hypot(s.vx, s.vz);
  if (hs > 3) s.yaw = wrap(s.yaw + wrap(Math.atan2(s.vx, -s.vz) - s.yaw) * Math.min(1, 4 * dt));
  if (s.y <= gy) { ev = { touch: s.vy }; s.y = gy; s.vy = 0; s.ground = true; s.settle = 0.3; s.pitch = Math.max(0, Math.min(s.pitch, P.rot)); }
  return ev;
}

// Ground rolls with the step itself (used by fit, and by the tests).
export function takeoff(P, dt = 1 / 60) {
  const s = state({ y: -H0 }), inp = { pitch: 0, roll: 0, thr: 1, flaps: 0, brake: 0 };
  for (let t = 0; t < 120 && s.ground; t += dt) { inp.pitch = Math.hypot(s.vx, s.vz) >= P.T.vr * KT ? 1 : 0; step(s, P, inp, dt, -H0); }
  return -s.z;
}
export function landing(P, dt = 1 / 60) {
  const v = P.T.vs[1] * KT, s = state({ y: -H0, vz: -v, flaps: 1 }), inp = { pitch: 0, roll: 0, thr: 0, flaps: 1, brake: 1 };
  for (let t = 0; t < 120 && Math.hypot(s.vx, s.vz) > 0.01; t += dt) step(s, P, inp, dt, -H0);
  return -s.z;
}
