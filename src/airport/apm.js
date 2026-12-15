// The train to the gates under the airport: a pure function of the wall clock, as the city's trains are (src/marta/time.js, whose
// phase builder this copies with its own numbers; that file's run/dist/speed close over its own speed and acceleration). No three.js,
// no DOM, no state: `node --test` runs it (test/apm.test.js) and every browser computes the same trains, so nothing is sent.
//
// One loop: out from Domestic to F on one track, round behind F, back on the other, round behind Domestic. Frames: x/z of the middle
// of a stop's platform, yaw = the heading of an outbound (dir 1) train there (east). Local -z = that heading, +x = its right hand
// (south), y = the platform floor above the room's 3050. A dir 1 train stands on x = +H, a dir -1 train on x = -H.
// Stops from OpenStreetMap (w698131825, the stops along it); speed from its tag, acceleration and dwell are estimates.

export const VMAX = 15.2, ACC = 1.0, HEADWAY = 90, LOOP = 1080, TAIL = 150, DWELL = 28, OPEN = 2.5, CLOSE = 3;
export const H = 6.05, EDGE = 1.55, HALF = 25.5, PLATFORM = 30, Y = 14.2;   // track from the middle, platform edge from the track, half a train, half a platform, floor
export const DOORS_Z = [-22.325, -15.925, -9.575, -3.175, 3.175, 9.575, 15.925, 22.325], DOOR_W = 1.6;   // 4 cars of 12.75 m, two double doors a side each

export const STOPS = [
  { key: 'domestic', name: 'Domestic Terminal', x: -4310.4, z: 14796.9 },
  { key: 't', name: 'T', x: -4172.3, z: 14797.2 },
  { key: 'a', name: 'A', x: -3874.6, z: 14797.9 },
  { key: 'b', name: 'B', x: -3568.5, z: 14798.6 },
  { key: 'c', name: 'C', x: -3264.6, z: 14799.3 },
  { key: 'd', name: 'D', x: -2957.8, z: 14800.1 },
  { key: 'e', name: 'E', x: -2692.5, z: 14800.5 },
  { key: 'f', name: 'F', x: -2172.8, z: 14833.6 },
].map((s) => ({ ...s, y: Y, yaw: Math.PI / 2 }));
export const FRAME = Object.fromEntries(STOPS.map((s) => [s.key, s]));
const KEYS = STOPS.map((s) => s.key), LEGS = [138, 298, 306, 304, 307, 265, 522];

// ---------------------------------------------------------------- motion
export const run = (L) => (L > (VMAX * VMAX) / ACC ? L / VMAX + VMAX / ACC : 2 * Math.sqrt(L / ACC));
export function dist(L, t) {
  const T = run(L), a = Math.min(VMAX / ACC, T / 2);
  if (t <= 0) return 0;
  if (t >= T) return L;
  if (t < a) return 0.5 * ACC * t * t;
  return t > T - a ? L - 0.5 * ACC * (T - t) ** 2 : 0.5 * ACC * a * a + ACC * a * (t - a);
}
export const speed = (L, t) => { const T = run(L), a = Math.min(VMAX / ACC, T / 2); return t <= 0 || t >= T ? 0 : ACC * Math.min(t, a, T - t); };

// ---------------------------------------------------------------- one lap
const P = [], arrive = { 1: [], '-1': [] }, last = KEYS.length - 1;
let t = 0;
const put = (kind, dur, o) => { P.push({ kind, t, dur, ...o }); t += dur; };
const runs = LEGS.reduce((a, L) => a + run(L), 0) * 2, tail = run(TAIL);
export const WAIT = (LOOP - runs - DWELL * KEYS.length * 2 - 4 * tail) / 2;
for (const dir of [1, -1]) for (let k = 0; k <= last; k++) {
  const i = dir === 1 ? k : last - k, j = i + dir;
  arrive[dir][i] = t;
  put('dwell', DWELL, { dir, i, j: k < last ? j : i, end: k === last });
  if (k < last) { const L = LEGS[Math.min(i, j)]; put('run', run(L), { dir, i, j, L }); }
  else { put('out', tail, { dir, i, j: i, L: TAIL }); put('wait', WAIT, { dir, i, j: i, L: TAIL }); put('back', tail, { dir: -dir, i, j: i, L: TAIL }); }
}
export const LAP = t, PHASES = P;
export const TRAINS = Array.from({ length: LOOP / HEADWAY }, (_, i) => 'apm' + i);
const mod = (a, b) => ((a % b) + b) % b;

// Where train `id` is at time t (s): the same fields as time.js where() (makeSound reads them), net 'apm', line 'gates'.
export function where(id, t, o = {}) {
  const k = +id.slice(3), tau = mod(t - k * HEADWAY, LOOP);
  let p = P[0];
  for (let i = 1; i < P.length && P[i].t <= tau; i++) p = P[i];
  const u = tau - p.t, half = p.kind === 'run' && u >= p.dur / 2;
  o.id = id; o.net = 'apm'; o.line = 'gates'; o.kind = p.kind; o.left = p.dur - u; o.end = !!p.end || p.j === p.i;
  o.dir = p.kind === 'wait' && u >= p.dur / 2 ? -p.dir : p.dir;
  o.stop = KEYS[half ? p.j : p.i]; o.next = KEYS[p.j]; o.L = p.L || 0;
  o.gone = p.kind === 'wait' ? p.L : p.L ? dist(p.L, u) : 0;
  o.v = p.kind === 'wait' || !p.L ? 0 : speed(p.L, u);
  o.z = p.kind === 'dwell' ? 0 : p.kind === 'run' ? (half ? p.dir * (p.L - o.gone) : -p.dir * o.gone) : p.kind === 'back' ? p.dir * (p.L - o.gone) : -p.dir * o.gone;
  o.door = p.kind === 'dwell' ? Math.max(0, Math.min(1, u / OPEN, (p.dur - u) / CLOSE)) : 0;
  o.open = o.door > 0.6;
  return o;
}

// The next train at a stop in one direction: { id, in } with `in` = seconds until it stands there (0 while it does).
export function next(stop, dir, t, o = {}) {
  const i = KEYS.indexOf(stop), s = t - arrive[dir][i];
  let best = Infinity, b = 0;
  for (let k = 0; k < TRAINS.length; k++) {
    let w = mod(k * HEADWAY - s, LOOP);
    if (w > LOOP - DWELL) w -= LOOP;
    if (w < best) { best = w; b = k; }
  }
  o.id = TRAINS[b]; o.in = Math.max(0, best);
  return o;
}

// ---------------------------------------------------------------- frames (as time.js)
export function out(f, x, y, z, o = {}) {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
  o.x = f.x + x * c - z * s; o.y = f.y + y; o.z = f.z + x * s + z * c; return o;
}
export function into(f, X, Y, Z, o = {}) {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw), dx = X - f.x, dz = Z - f.z;
  o.x = dx * c + dz * s; o.y = Y - f.y; o.z = dz * c - dx * s; return o;
}
