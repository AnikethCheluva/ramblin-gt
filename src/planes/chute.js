// Steering under a parachute, in plain numbers (test/chute.test.js flies it in node). Not in the boot: plane.js imports it, and
// rockets.js fetches it when a rocket is boarded (until then its parachute only comes straight down).
// A personal canopy (bailed out of an aircraft, a rocket's) is a ram-air wing: it always glides forward at GLIDE, A / D turn it
// at TURN with a slight bank, W speeds it up (and it sinks a little more), S brakes (slower forward, slower down). It sinks SINK
// up high and eases to LAND over the last FLARE m, so the touchdown is soft: 600 m take about 50 s. A round canopy (the SR22's
// CAPS, the whole aircraft under it) sinks ROUND (the real one about 1,700 ft/min); it keeps its heading and the keys drift it
// DRIFT that way (A / D sideways, W / S forward and back), so held it goes somewhere and does not circle.
export const SINK = 12.5, LAND = 4.5, FLARE = 25, GLIDE = 9, TURN = 0.6, ROUND = 9.5, DRIFT = 3;   // m/s, m, rad/s
// what the toasts say (kept here, out of the boot); phones have no controls line, so the stick's up and down are spelled out
export const hint = (touch, round) => round ? (touch ? 'the stick drifts it' : 'W A S D drift it') : touch ? 'the stick steers: push up to go faster, pull down to brake and flare' : 'A / D steer, W faster, S brakes and flares';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

// m/s down at agl m over the ground; w (0..1) W held, b (0..1) S held
export const sink = (agl, w = 0, b = 0) => (LAND + (SINK - LAND) * clamp((agl - 4) / FLARE, 0, 1)) * (1 + 0.15 * w - 0.25 * b);
export const speed = (w = 0, b = 0) => GLIDE * (1 + 0.35 * w - 0.5 * b);   // m/s forward

// One step of dt s. c: { yaw (compass), roll (rad, right wing down) }, turned here; V: { x, y, z } m/s, eased toward the
// canopy's; mx, my: the keys or the stick (A / D, W / S, -1..1); agl: m over what is below.
export function glide(c, V, mx, my, agl, dt, round = false) {
  const w = clamp(my, 0, 1), b = clamp(-my, 0, 1);
  if (!round) c.yaw = wrap(c.yaw + TURN * mx * dt);
  c.roll = (c.roll || 0) + ((round ? 0.05 : 0.3) * mx - (c.roll || 0)) * (1 - Math.exp(-4 * dt));
  const f = round ? DRIFT * my : speed(w, b), s = round ? DRIFT * mx : 0, sy = Math.sin(c.yaw), cy = Math.cos(c.yaw);
  const kh = 1 - Math.exp(-1.2 * dt), kv = 1 - Math.exp(-4 * dt);
  V.x += (sy * f + cy * s - V.x) * kh;
  V.z += (-cy * f + sy * s - V.z) * kh;
  V.y += (-(round ? ROUND : sink(agl, w, b)) - V.y) * kv;
}

// A rocket's step under its canopy (rockets.js moves it after, and stops it at a wall): the flare is also for the ground 1.5 s
// ahead (a roof edge it glides onto), and gliding on against a wall it is held clear of it, sliding down without bumping it again.
const P = { x: 0, y: 0, z: 0 };
export function rocket(R, mx, my, dt, collide) {
  const C = R.C, V = R.V, lo = C.y - R.len / 2;
  glide(R, V, mx, my, Math.min(R.agl, lo - collide.groundAt(C.x + V.x * 1.5, C.z + V.z * 1.5, lo)), dt);
  P.x = C.x; P.y = lo; P.z = C.z;
  if (collide.resolve(P, R.reach + 0.35, R.len, 0.3)) { C.x = P.x; C.z = P.z; }
}
