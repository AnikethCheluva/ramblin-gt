// Basketball, three against three on the whole court: the match as numbers. No three.js, no ctx, no Date, no Math.random, so the
// same seed and the same inputs give the same match, and test/basketball_sim.test.js runs it in node. basketball_game.js steps it
// 60 times a second, basketball_stage.js draws it.
// In a party every browser runs all of it and is put right by the host's pack(s). Any of them may have to go on as the host from
// one packet, so nothing is remembered outside it: the computer players look only at the state, and chance is a hash of it.
// Court frame: metres from the centre spot, x along the court, y across it (the benches are at -y), z up. Heading 0 = +x. Home
// (0 to 2) attacks +x in the first half, the visitors are 3 to 5. Player k of a team: 0 guard, 1 wing, 2 big man.
export const HZ = 60, N = 6, BR = 0.12, G = 9.81;
export const COURT = { x: 14.326, y: 7.62 }, RIM = { x: 12.725, z: 3.048, r: 0.2286, board: 13.106, line: 8.534, lane: [1.829, 2.438] };
export const LINE = [{ r: 6.75, y: 6.601, x: 11.313 }, { r: 7.239, y: 6.706, x: 9.998 }];   // college, NBA: the arc round the rim, the straight piece, where they meet
export const PHASE = { TIP: 0, LIVE: 1, DEAD: 2, FREE: 3, HALF: 4, END: 5 };
export const BALL = { HELD: 0, PASS: 1, SHOT: 2, LOOSE: 3 };
export const ACT = { NONE: 0, SHOOT: 1, RELEASE: 2, LAYUP: 3, DUNK: 4, JUMP: 5, STEAL: 6, STUN: 7, PASS: 8, CATCH: 9, CHEER: 10, SAD: 11 };
export const WHY = { NONE: 0, MADE: 1, MISS: 2, BLOCK: 3, STEAL: 4, REBOUND: 5, SHOTFOUL: 6, FOUL: 7, OUT: 8, LATE: 9, TIP: 10, TIME: 11 };
export const OUT = { SWISH: 1, RATTLE: 2, RIMOUT: 3, SHORT: 4, LONG: 5, AIR: 6, IN: 7, OFF: 8 };   // how a shot ends, fixed as it leaves the hand. IN, OFF: the second hop of RATTLE and RIMOUT
export const GREEN = 0.55, FILL = 0.75;   // the meter: let go after this many seconds; full after these

// ---------------------------------------------------------------- numbers to tune
const RUN = 5.4, SPRINT = 6.8, WITH = 0.92, REACH = 2.35, LEAP = 0.75, HALF = 90 * HZ, EXTRA = 30 * HZ, SHOT = 14 * HZ, AGAIN = 8 * HZ, TOSS = 70, TOP = 44;
// v speed; think ticks between two decisions; read seconds behind what he sees; spread of his release (s); hop: how often he jumps at a shot; take: tries for the ball a minute
const LEVEL = [
  { v: 0.87, think: 22, read: 0.36, spread: 0.076, hop: 0.12, take: 2 },
  { v: 0.94, think: 12, read: 0.22, spread: 0.05, hop: 0.28, take: 5 },
  { v: 1, think: 6, read: 0.11, spread: 0.037, hop: 0.42, take: 10 },
];
const EASY = [1.25, 1, 0.8];   // a person's green arc, by level
const LAST = { RELEASE: 24, LAYUP: 42, DUNK: 48, JUMP: 47, STEAL: 14, STUN: 26, PASS: 14, CATCH: 8 }, LAST_OF = []; for (const k in LAST) LAST_OF[ACT[k]] = LAST[k];
const LETGO = { [ACT.LAYUP]: 20, [ACT.DUNK]: 22 };

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hypot = (x, y) => sqrt(x * x + y * y), { min, max, abs, round, sign, sin, cos, atan2, sqrt, PI } = Math;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function hash(a, b, c, d, e) {
  let h = Math.imul(a + 1, 0x9e3779b1); h ^= h >>> 15;
  for (const v of [b, c, d, e]) { h = Math.imul(h ^ v, 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16; }
  return (h >>> 0) / 4294967296;
}
const rnd = (s, a, b = 0) => hash(s.seed, s.count, s.phase * 100000 + s.tick, a, b);   // another number each tick
const luck = (s, a, b = 0) => hash(s.seed, s.count, -1, a, b);                         // the same one until something happens
const bell = (s, a) => (rnd(s, a, 1) + rnd(s, a, 2) + rnd(s, a, 3) - 1.5) * 2;          // about normal, standard deviation 1
export const teamOf = (i) => (i < 3 ? 0 : 1);
export const dir = (s, team) => ((team === 1) === (s.half === 2) ? 1 : -1);             // the way a team attacks
// A person is a number in here, the same one in every browser of the party.
// ponytail: two people of a match share one in 0.1% of rounds and then steer one player; an agreed list if it matters (as football)
export function codeOf(id, round) {
  let h = 0x811c9dc5;
  for (const c of `${id}:${round}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  return 1 + ((h >>> 0) % 32766);
}
/** Is a shot from (x, y) at the rim on side d (+1, -1) worth three? line: 0 college, 1 NBA */
export function isThree(line, x, y, d) { const L = LINE[line]; return d * x > L.x ? abs(y) > L.y : hypot(d * RIM.x - x, y) > L.r; }

// ---------------------------------------------------------------- the state
export const newInput = () => ({ x: 0, y: 0, run: false, hold: false, rel: 0, jump: 0, steal: 0, swap: 0, pass: 0 });   // rel: ms the button was held, on letting go. pass: 1 2 the mates, 3 the way he steers
export function create({ seed = 1, level = 1, line = 0 } = {}) {
  const f = () => new Float32Array(N), s = {
    px: f(), py: f(), vx: f(), vy: f(), ox: f(), oy: f(), hd: f(), en: f().fill(100), act: new Uint8Array(N), at: new Int16Array(N), who: new Int16Array(N), men: [[], []],
    seed: seed & 0xffffff, level: clamp(level | 0, 0, 2), line: line ? 1 : 0, phase: PHASE.TIP, tick: 0, half: 1, clock: HALF, shot: SHOT, score: [0, 0], off: 0, last: -1, count: 0,
    ball: { st: BALL.LOOSE, i: -1, from: -1, x: 0, y: 0, z: 1.2, vx: 0, vy: 0, vz: 0, t: 0, T: 0, out: 0, val: 2 },
    next: { team: 0, kind: 0, x: 0, y: 0, i: 0 }, res: { why: 0, i: -1, pts: 0 },
  };
  for (let i = 0; i < N; i++) { const [x, y] = tipSpot(s, i); s.px[i] = x; s.py[i] = y; s.hd[i] = teamOf(i) ? PI : 0; }
  return s;
}
export const mineOf = (s, code) => (code ? s.who.indexOf(code) : -1);
export const holder = (s) => (s.ball.st === BALL.HELD ? s.ball.i : -1);
function tipSpot(s, i) { const k = i % 3, d = dir(s, teamOf(i)); return k === 2 ? [-d * 0.55, 0] : [-d * (k ? 2.6 : 5), k ? -2.9 * d : 1.2 * d]; }
/** How high athlete i is off the floor. */
export function lift(s, i) {
  const t = s.at[i];
  switch (s.act[i]) {
    case ACT.JUMP: { const u = min(1, t / 46); return LEAP * 4 * u * (1 - u); }
    case ACT.SHOOT: return s.phase === PHASE.FREE ? 0 : 0.42 * ease(14, 30, t);
    case ACT.RELEASE: return s.phase === PHASE.FREE ? 0 : 0.42 * max(0, 1 - (t / 17) ** 2);
    case ACT.LAYUP: { const u = clamp((t - 4) / 34, 0, 1); return 0.72 * 4 * u * (1 - u); }
    case ACT.DUNK: { const u = clamp((t - 4) / 40, 0, 1); return 1.02 * 4 * u * (1 - u); }
    default: return 0;
  }
}
/** The ball of a man who dribbles, 1.9 times a second down and up: its height, t ticks after it came to him. */
export const bounce = (t) => { const u = ((t * 1.9) / HZ) % 1, v = 2 * u - 1; return BR + 0.82 * (1 - (1 - abs(v)) ** 2); };   // on the floor at the half beat
export const dribbles = (s, i) => holder(s) === i && s.phase === PHASE.LIVE && (s.act[i] === ACT.NONE || s.act[i] === ACT.CATCH);

// ---------------------------------------------------------------- the packet: 96 whole numbers of 16 bits
export const STATE = 2002, INPUT = 2001;
const cm = (v) => round(v * 100);
export function pack(s) {
  const b = s.ball, x = s.next, r = s.res, n = [STATE, s.phase, min(s.tick, 32000), s.half, s.clock, s.shot, s.score[0], s.score[1], s.off, s.last, s.level, s.line, s.seed & 32767, s.seed >> 15, s.count,
    x.team, x.kind, cm(x.x), cm(x.y), x.i, r.why, r.i, r.pts,
    b.st, b.i, b.from, cm(b.x), cm(b.y), cm(b.z), cm(b.vx), cm(b.vy), cm(b.vz), min(b.t, 32000), b.T, b.out, b.val];
  for (let i = 0; i < N; i++) n.push(cm(s.px[i]), cm(s.py[i]), cm(s.vx[i]), cm(s.vy[i]), round((s.hd[i] * 64) / PI) & 127, s.act[i], min(255, s.at[i]), round(s.en[i]), s.who[i], clamp(cm(lift(s, i)), 0, 200));
  return n;
}
const X = 1700, Y = 1000, V = 6500, R = [[STATE, STATE], [0, 5], [0, 32000], [1, 3], [0, HALF], [0, SHOT], [0, 999], [0, 999], [0, 1], [-1, 5], [0, 2], [0, 1], [0, 32767], [0, 511], [0, 30000],
  [0, 1], [0, 3], [-X, X], [-Y, Y], [0, 5], [0, 11], [-1, 5], [0, 3], [0, 3], [-1, 5], [-1, 5], [-4000, 4000], [-4000, 4000], [0, 2000], [-V, V], [-V, V], [-V, V], [0, 32000], [0, 400], [0, 8], [1, 3]];
for (let i = 0; i < N; i++) R.push([-X, X], [-Y, Y], [-V, V], [-V, V], [0, 127], [0, 11], [0, 255], [0, 100], [0, 32767], [0, 200]);
export function check(n) {
  if (!Array.isArray(n) || n.length !== R.length) return false;
  for (let i = 0; i < R.length; i++) if (!Number.isInteger(n[i]) || n[i] < R[i][0] || n[i] > R[i][1]) return false;
  return n[23] !== BALL.HELD || n[24] >= 0;   // what the steps take for granted
}
export function unpack(s, n) {
  const b = s.ball, x = s.next, r = s.res; let k = 1;
  s.phase = n[k++]; s.tick = n[k++]; s.half = n[k++]; s.clock = n[k++]; s.shot = n[k++]; s.score[0] = n[k++]; s.score[1] = n[k++]; s.off = n[k++]; s.last = n[k++]; s.level = n[k++]; s.line = n[k++]; s.seed = n[k++] + n[k++] * 32768; s.count = n[k++];
  x.team = n[k++]; x.kind = n[k++]; x.x = n[k++] / 100; x.y = n[k++] / 100; x.i = n[k++]; r.why = n[k++]; r.i = n[k++]; r.pts = n[k++];
  b.st = n[k++]; b.i = n[k++]; b.from = n[k++]; for (const q of ['x', 'y', 'z', 'vx', 'vy', 'vz']) b[q] = n[k++] / 100;
  b.t = n[k++]; b.T = n[k++]; b.out = n[k++]; b.val = n[k++];
  for (let i = 0; i < N; i++, k++) { s.px[i] = n[k++] / 100; s.py[i] = n[k++] / 100; s.vx[i] = n[k++] / 100; s.vy[i] = n[k++] / 100; s.hd[i] = turn((n[k++] * PI) / 64); s.act[i] = n[k++]; s.at[i] = n[k++]; s.en[i] = n[k++]; s.who[i] = n[k++]; }
}
const turn = (a) => a - 2 * PI * round(a / (2 * PI));
const OX = new Float32Array(N), OY = new Float32Array(N);
export function sync(s, n, mine) {   // what the host says, with the difference blended out by the stage. mine: the man you steer
  for (let i = 0; i < N; i++) { OX[i] = s.px[i] + s.ox[i]; OY[i] = s.py[i] + s.oy[i]; }
  const m = mine >= 0 && s.phase === n[1] && (s.phase === PHASE.LIVE || s.phase === PHASE.FREE), x = s.px[mine], y = s.py[mine], vx = s.vx[mine], vy = s.vy[mine], hd = s.hd[mine], act = s.act[mine], at = s.at[mine], code = s.who[mine];
  unpack(s, n);
  if (m && s.who[mine] === code && hypot(x - s.px[mine], y - s.py[mine]) < 1.5) {   // your own: where you have him, and slowly to the host's place
    if (s.phase === PHASE.LIVE) { s.px[mine] = x + (s.px[mine] - x) * 0.15; s.py[mine] = y + (s.py[mine] - y) * 0.15; s.vx[mine] = vx; s.vy[mine] = vy; s.hd[mine] = hd; }
    const same = s.act[mine] === act, ball = holder(s) === mine;
    if (act === ACT.SHOOT ? ball && (same || (at < 60 && s.act[mine] === ACT.NONE)) : act === ACT.RELEASE ? ball && at < 24 : same || (at < 20 && s.act[mine] === ACT.NONE && (act === ACT.JUMP || act === ACT.STEAL))) { s.act[mine] = act; s.at[mine] = at; }   // your meter, and a press the host has not heard of yet
  }
  for (let i = 0; i < N; i++) { const a = OX[i] - s.px[i], b = OY[i] - s.py[i], near = hypot(a, b) <= 1.5; s.ox[i] = near ? a : 0; s.oy[i] = near ? b : 0; }
}

// ---------------------------------------------------------------- the shot
const W = { x: 0, y: 0 }, LV = [LEVEL[1], LEVEL[1]], WX = new Float32Array(N), WY = new Float32Array(N);
const gap = (s, i, j) => hypot(s.px[i] - s.px[j], s.py[i] - s.py[j]);
const rimX = (s, i) => dir(s, teamOf(i)) * RIM.x, far = (s, i) => hypot(rimX(s, i) - s.px[i], s.py[i]);
function guarded(s, i) {   // how near the nearest opponent is
  let m = 99; for (let j = teamOf(i) ? 0 : 3, e = j + 3; j < e; j++) m = min(m, gap(s, i, j));
  return m;
}
const openTo = (g) => clamp(0.35 + (0.65 * (g - 0.7)) / 1.5, 0.35, 1);
function reachOf(s, r) { const l = LINE[s.line].r, f = RIM.x - RIM.line; return r < 3 ? 1.25 : r < f ? 1.25 - (0.25 * (r - 3)) / (f - 3) : r < l ? 1 - (0.26 * (r - f)) / (l - f) : 0.74 - 0.12 * (r - l); }
/** Half the green arc of athlete i's meter now, in seconds. The amber lies on both sides of it, twice as far out. */
export function green(s, i) {
  if (s.phase === PHASE.FREE) return 0.055 * (s.who[i] ? EASY[s.level] : 1);
  let g = 99, hand = 1;
  for (let j = teamOf(i) ? 0 : 3, e = j + 3; j < e; j++) { const q = gap(s, i, j); g = min(g, q); if (q < 1.6 && s.act[j] === ACT.JUMP && lift(s, j) > 0.3) hand = 0.6; }
  const v = hypot(s.vx[i], s.vy[i]);
  return clamp(0.055 * openTo(g) * hand * reachOf(s, far(s, i)) * (1 - 0.5 * min(1, v / 5)) * (s.who[i] ? EASY[s.level] : 1), 0.016, 0.085);
}
/** How a shot ends that was let go `e` seconds after (+) or before (-) the middle of the green, `w` half its width. r: 0 to 1, chance */
export function judge(e, w, r) { const a = abs(e) / w; return a <= 1 ? OUT.SWISH : a <= 2 ? (r < 0.45 ? OUT.RATTLE : OUT.RIMOUT) : e > 0 ? OUT.LONG : e < -0.3 ? OUT.AIR : OUT.SHORT; }
const goesIn = (o) => o === OUT.SWISH || o === OUT.RATTLE || o === OUT.IN;
function near(s, i) {   // lay-up or dunk: on the move, close to the rim
  const r = far(s, i), v = hypot(s.vx[i], s.vy[i]), to = ((rimX(s, i) - s.px[i]) * s.vx[i] - s.py[i] * s.vy[i]) / (max(r, 0.1) * max(v, 0.1));
  return r < 2.7 && v > 1.6 && (to > 0.2 || r < 1.2);
}
function layup(s, i) {   // the chance of one, as it leaves the hand
  let g = 99, hand = 0; for (let j = teamOf(i) ? 0 : 3, e = j + 3; j < e; j++) { const q = gap(s, i, j); g = min(g, q); if (q < 1.3 && s.act[j] === ACT.JUMP) hand = 1; }
  return (s.act[i] === ACT.DUNK ? 0.97 : 0.93) - 0.34 * (1 - clamp((g - 0.6) / 1.1, 0, 1)) - 0.18 * hand;
}
function fly(s, x, y, z, T) {   // the ball goes from where it is to (x, y, z) in T seconds
  const b = s.ball; b.T = max(1, round(T * HZ)); T = b.T / HZ; b.t = 0;
  b.vx = (x - b.x) / T; b.vy = (y - b.y) / T; b.vz = (z - b.z) / T + 0.5 * G * T;
}
function launch(s, i, out) {   // it leaves the hand: where it comes down is settled by `out`
  const b = s.ball, d = dir(s, teamOf(i)), X0 = d * RIM.x, close = s.act[i] === ACT.LAYUP || s.act[i] === ACT.DUNK;
  b.x = s.px[i] + cos(s.hd[i]) * 0.3; b.y = s.py[i] + sin(s.hd[i]) * 0.3; b.z = (close ? 2.4 : 2.25) + lift(s, i);
  if (s.act[i] === ACT.DUNK) { b.x = X0 + (b.x - X0) * 0.4; b.y *= 0.4; b.z = 3.3; }
  const dx = X0 - b.x, dy = -b.y, r = hypot(dx, dy), ux = r > 0.05 ? dx / r : d, uy = r > 0.05 ? dy / r : 0, side = rnd(s, 31) < 0.5 ? -1 : 1;
  const off = out === OUT.RATTLE || out === OUT.RIMOUT ? 0.2 * side : out === OUT.LONG ? 0.3 : out === OUT.SHORT ? -0.3 : out === OUT.AIR ? -0.75 : 0;
  const up = out === OUT.SWISH ? 0 : out === OUT.AIR ? -0.3 : 0.11, tall = r < 2.5 ? 1.75 : 1.28;   // the tangent of the angle: 52 degrees, steeper from near by
  const T = s.act[i] === ACT.DUNK ? 0.12 : close ? 0.34 : sqrt(max(0.1, (2 * (max(r, 0.5) * tall - (RIM.z + up - b.z))) / G));
  b.st = BALL.SHOT; b.i = -1; b.from = i; b.out = out; s.last = i;
  fly(s, X0 + ux * off, uy * off, RIM.z + up, T);
}
function arrive(s) {   // the ball has come to the rim. Only the host counts; the others see it fall
  const b = s.ball, o = b.out, i = b.from, d = dir(s, teamOf(max(0, i))), v = hypot(b.vx, b.vy) || 1, ux = b.vx / v, uy = b.vy / v;
  if (o === OUT.RATTLE || o === OUT.RIMOUT) {   // once more up from the rim, then in or out
    b.out = o === OUT.RATTLE ? OUT.IN : OUT.OFF;
    const a = rnd(s, 32) * 2 * PI;
    if (b.out === OUT.IN) fly(s, d * RIM.x, 0, RIM.z, 0.42); else fly(s, d * RIM.x + cos(a) * 0.38 - d * 0.1, sin(a) * 0.4, RIM.z + 0.05, 0.42);
    return true;
  }
  b.st = BALL.LOOSE; b.t = 0; b.T = 0; b.i = -1;
  if (goesIn(o)) { b.x = d * RIM.x; b.y = 0; b.vx = ux * 0.5; b.vy = uy * 0.5; b.vz = -2.6; } else if (o !== OUT.AIR) {   // off the rim or the board: long shots come out further
    const a = atan2(o === OUT.LONG || o === OUT.OFF ? b.y * 2 + (rnd(s, 33) - 0.5) : -uy, -d) + (rnd(s, 34) - 0.5) * 2.1, p = 1.3 + 1.9 * rnd(s, 35);
    b.vx = cos(a) * p; b.vy = sin(a) * p; b.vz = 1.8 + 1.7 * rnd(s, 36);
  }
  return false;
}

// ---------------------------------------------------------------- what the computer players do. Each writes the velocity he wants into W
const speed = (s, i, fast) => (fast && s.en[i] > 5 ? SPRINT : RUN) * (s.who[i] ? 1 : LV[teamOf(i)].v) * (holder(s) === i ? WITH : 1);
function go(s, i, x, y, v) {   // toward a point, and stop on it
  const dx = x - s.px[i], dy = y - s.py[i], r = hypot(dx, dy), k = r > 0.08 ? min(v, r * 4) / r : 0;
  W.x = dx * k; W.y = dy * k;
}
const L = { x: 0, y: 0, t: 0 };
function comes(s, h) {   // where and when a loose ball comes down to height h (or where it rolls in 0.4 s), into L
  const b = s.ball, q = b.vz * b.vz + 2 * G * (b.z - h);
  L.t = b.z > h && q > 0 ? (b.vz + sqrt(q)) / G : 0.25;
  L.x = clamp(b.x + b.vx * L.t, -COURT.x, COURT.x); L.y = clamp(b.y + b.vy * L.t, -COURT.y, COURT.y);
}
// Places of the attack: [metres from the rim toward the middle, across]
const SPOTS = [[7.9, 0], [6, 5.2], [6, -5.2], [0.4, 6.95], [0.4, -6.95], [1.2, 2.6], [1.2, -2.6]], WANT = new Float32Array(N * 2);
// The two without the ball: each takes the place he likes best for two seconds or so, away from the ball and from his mate. Now and then it is the rim.
function spread(s, team) {
  const b = s.ball, d = dir(s, team), h = holder(s), from = team * 3;
  let ax = 99, ay = 99;
  for (let i = from; i < from + 3; i++) {
    if (i === h || i === b.i) continue;
    const slot = ((s.shot + i * 47) / 130) | 0, big = i % 3 === 2 ? 0.8 : 0;
    let best = -99, n = 0;
    for (let k = 0; k < SPOTS.length; k++) {
      const x = d * (RIM.x - SPOTS[k][0]), y = SPOTS[k][1], deep = k > 4 ? big - 0.5 : 0;
      const v = 1.6 * luck(s, i * 10 + k, slot) + deep - 0.1 * hypot(x - s.px[i], y - s.py[i]) - max(0, 4.5 - hypot(x - b.x, y - b.y)) - max(0, 4 - hypot(x - ax, y - ay));
      if (v > best) { best = v; n = k; }
    }
    ax = d * (RIM.x - SPOTS[n][0]); ay = SPOTS[n][1];
    if (luck(s, i, 900 + slot) < 0.2 && s.shot < SHOT - 200 && abs(b.x) > 4) { ax = d * (RIM.x - 1); ay = s.py[i] > 0 ? 0.6 : -0.6; }   // he cuts
    WANT[i * 2] = ax; WANT[i * 2 + 1] = ay;
  }
}
// The man with the ball looks at eleven ways and takes the best, his present one unless another is clearly better.
const DRIVE = 1.5;
function carry(s, i) {
  const t = teamOf(i), d = dir(s, t), X0 = d * RIM.x, r = far(s, i), from = t ? 0 : 3, lv = LV[t], slot = (s.shot / 75) | 0;
  if (r > 9.5) {   // up the court
    const free = guarded(s, i) > 3; go(s, i, X0 - d * 7.4, s.py[i] * 0.7 + 2.5 * (luck(s, 5) - 0.5), speed(s, i, free || s.shot < 8 * HZ)); return;
  }
  const bold = s.shot < 4 * HZ || luck(s, 6, slot) < 0.72 ? DRIVE : -0.25;   // he goes for the rim, or waits for a mate
  let best = -1e9, bx = 0, by = 0;
  const a0 = atan2(-s.py[i], X0 - s.px[i]);
  for (let n = -5; n <= 5; n++) {
    const a = a0 + (n * 110 * PI) / 900, cx = cos(a), cy = sin(a), x = s.px[i] + cx * 2, y = s.py[i] + cy * 2;
    let free = 3;
    for (let j = from; j < from + 3; j++) {
      const jx = s.px[j] + s.vx[j] * lv.read, jy = s.py[j] + s.vy[j] * lv.read;
      free = min(free, hypot(jx - x, jy - y), hypot(jx - (s.px[i] + x) / 2, jy - (s.py[i] + y) / 2) + 0.4);
    }
    const r1 = hypot(X0 - x, y);
    let f = bold * (r - r1) + 1.5 * free - 4 * max(0, abs(y) - 6.9) - 4 * max(0, abs(x) - 13.4);
    if (bold < 0) f -= 0.6 * abs(r1 - 7.6);
    if (abs(turn(a - s.hd[i])) < 0.2) f += 0.25;
    if (f > best) { best = f; bx = cx; by = cy; }
  }
  const v = speed(s, i, bold > 0 && r > 2) * (bold > 0 ? 1 : 0.55); W.x = bx * v; W.y = by * v;
}
const VAL = (s, i, g) => {   // what a shot of athlete i is worth if the nearest man is g away as he lets go
  const d = dir(s, teamOf(i)), w = 0.055 * openTo(g) * reachOf(s, far(s, i)) / LV[teamOf(i)].spread, q = (z) => sqrt(1 - Math.exp((-2 * z * z) / PI)), p = 0.55 * q(w) + 0.45 * q(2 * w);   // the green and the amber under his bell curve
  return (isThree(s.line, s.px[i], s.py[i], d) ? 3 : 2) * min(0.97, p);
};
function lane(s, i, j) {   // the nearest opponent to the line of a pass from i to j
  const dx = s.px[j] - s.px[i], dy = s.py[j] - s.py[i], l = hypot(dx, dy) || 1; let m = 9;
  for (let o = teamOf(i) ? 0 : 3, e = o + 3; o < e; o++) { const u = clamp(((s.px[o] - s.px[i]) * dx + (s.py[o] - s.py[i]) * dy) / (l * l), 0, 1); if (u > 0.08) m = min(m, hypot(s.px[o] - s.px[i] - dx * u, s.py[o] - s.py[i] - dy * u) - 0.35 * u); }
  return m;
}
function think(s, i) {   // the computer has the ball: shoot, pass or go on
  const t = teamOf(i), lv = LV[t], r = far(s, i);
  if ((s.tick + i * 5) % lv.think || s.act[i] !== ACT.NONE || s.ball.t < 12) return;
  const left = min(s.shot, s.clock) / HZ, g = guarded(s, i), need = left < 2 ? 0 : 1.42 - 0.05 * (14 - left) - (left < 5 ? 0.12 * (5 - left) : 0), late = s.clock < 30 * HZ && s.half > 1 && s.score[t] < s.score[1 - t] ? 0.15 : 0;
  if (near(s, i)) { shoot(s, i); return; }
  if (r > 10 && left > 1.2) return;
  const noise = () => 0.86 + 0.28 * rnd(s, 50), own = VAL(s, i, g - 0.6) * noise();
  let best = 0, to = -1;
  for (let j = t * 3, e = j + 3; j < e; j++) if (j !== i && far(s, j) < 9) {
    const c = lane(s, i, j), q = gap(s, i, j); if (c < 0.75 || q > 13 || q < 2) continue;
    const v = (far(s, j) < 2.6 ? 1.6 * openTo(guarded(s, j)) : VAL(s, j, guarded(s, j) - 0.7)) * (c < 1.3 ? 0.85 : 0.97) * noise();
    if (v > best) { best = v; to = j; }
  }
  if (own + late >= need && own >= best * 0.95) shoot(s, i);
  else if (to >= 0 && (best >= need * 0.93 || (best > own * 1.1 && rnd(s, 51) < 0.2))) pass(s, i, to);
}
function guard(s, i) {   // man to man: between his man and the rim
  const m = (i + 3) % N, t = teamOf(i), d = -dir(s, t), X0 = d * RIM.x, h = holder(s), lv = LV[t], b = s.ball, mx = s.px[m] - s.vx[m] * lv.read, my = s.py[m] - s.vy[m] * lv.read;
  if (h >= 0) {   // somebody has got past his man: the nearest helps
    const j = (h + 3) % N, r = far(s, h);
    if (m !== h && r < 6 && hypot(X0 - s.px[j], s.py[j]) > r - 0.2 && i === helper(s, h, j)) { const k = min(1, 1.3 / max(r, 0.1)); go(s, i, s.px[h] + (X0 - s.px[h]) * k, s.py[h] * (1 - k), speed(s, i, true)); return; }
  }
  const r = hypot(X0 - mx, my) || 1, on = m === h || (b.st === BALL.PASS && m === b.i);
  const off = on ? (r > 9 ? 2.2 : clamp(0.16 * r, 0.75, 1.25)) : min(1.7, r * 0.28);
  let x = mx + ((X0 - mx) * off) / r, y = my - (my * off) / r;
  if (!on) { const bx = b.x - x, by = b.y - y, l = hypot(bx, by) || 1; x += (bx / l) * 0.9; y += (by / l) * 0.9; }
  if (d * x < RIM.x - 9.6) { x = d * (RIM.x - 9.6); y *= 0.6; }   // he waits for them in his own half
  go(s, i, x, y, speed(s, i, hypot(x - s.px[i], y - s.py[i]) > 1.2));
  if (on && r < 10) { W.x += s.vx[m] * 0.55; W.y += s.vy[m] * 0.55; const v = speed(s, i, true), w = hypot(W.x, W.y); if (w > v) { W.x *= v / w; W.y *= v / w; } }
}
function helper(s, h, but) { let m = 99, o = -1; for (let j = teamOf(h) ? 0 : 3, e = j + 3; j < e; j++) if (j !== but) { const g = gap(s, j, h); if (g < m) { m = g; o = j; } } return o; }
function chaser(s, team, x, y) { let m = 99, o = -1; for (let j = team * 3, e = j + 3; j < e; j++) { const g = hypot(s.px[j] - x, s.py[j] - y); if (g < m) { m = g; o = j; } } return o; }
const human = (s, i, inputs) => (s.who[i] ? inputs.get(s.who[i]) || still : null), still = newInput();
function steer(s, i, inputs) {
  const b = s.ball, t = teamOf(i), h = human(s, i, inputs), d = dir(s, s.off);
  W.x = W.y = 0;
  if (h && (h.x || h.y)) { const r = max(1, hypot(h.x, h.y)), v = speed(s, i, h.run); W.x = (h.x / r) * v; W.y = (h.y / r) * v; return; }
  if (h) { if (b.st === BALL.PASS && b.i === i) meet(s, i); return; }   // who lets go of the keys stands, but he goes to a pass
  if (b.st === BALL.PASS && b.i === i) { meet(s, i); return; }
  if (b.st === BALL.LOOSE && s.phase === PHASE.LIVE) {
    comes(s, 1.6);
    if (chaser(s, t, L.x, L.y) === i) { go(s, i, L.x, L.y, speed(s, i, true)); return; }
  } else if (b.st === BALL.SHOT && s.phase === PHASE.LIVE) {   // one goes for the rebound, the others of the attack go back
    const x = d * (RIM.x - 1.5), one = chaser(s, t, x, 0) === i;
    if (one || t !== s.off) { const m = (i + 3) % N; if (one) go(s, i, x - d * (t === s.off ? 0.8 : 0), clamp(s.py[i], -1.6, 1.6), speed(s, i, true)); else go(s, i, s.px[m] + (d * RIM.x - s.px[m]) * 0.3, s.py[m] * 0.7, speed(s, i, false)); return; }
    go(s, i, i % 3 ? 0 : -d * 4, s.py[i] * 0.5, speed(s, i, false)); return;
  }
  if (b.st === BALL.HELD && b.i === i) carry(s, i);
  else if (t === s.off) go(s, i, WANT[i * 2], WANT[i * 2 + 1], speed(s, i, hypot(WANT[i * 2] - s.px[i], WANT[i * 2 + 1] - s.py[i]) > 6));
  else guard(s, i);
}
function meet(s, i) { const b = s.ball, u = max(1, b.T - b.t) / HZ, x = b.x + b.vx * u, y = b.y + b.vy * u, r = hypot(x - s.px[i], y - s.py[i]); go(s, i, x, y, min(speed(s, i, true), r / max(0.1, u - 0.05))); }

// ---------------------------------------------------------------- moving
function does(s, i, act) { s.act[i] = act; s.at[i] = 0; }
const EDGE = 0.9;   // how far over the line anybody gets
function advance(s, i, most) {
  let ax = W.x - s.vx[i], ay = W.y - s.vy[i];
  const a = hypot(ax, ay), m = most / HZ, edge = holder(s) === i && s.phase === PHASE.LIVE ? -0.25 : EDGE;   // the line is a wall for the man with the ball
  if (a > m) { ax *= m / a; ay *= m / a; }
  s.vx[i] += ax; s.vy[i] += ay;
  const x = s.px[i] + s.vx[i] / HZ, y = s.py[i] + s.vy[i] / HZ, ex = COURT.x + edge, ey = COURT.y + edge;
  s.px[i] = clamp(x, -ex, ex); s.py[i] = clamp(y, -ey, ey);
  if (abs(x) > ex) s.vx[i] = 0; if (abs(y) > ey) s.vy[i] = 0;
}
function face(s, i, a, k) { s.hd[i] = turn(s.hd[i] + turn(a - s.hd[i]) * k); }
function moveAll(s, inputs) {
  const b = s.ball, h = holder(s);
  for (let i = 0; i < N; i++) {
    const a = s.act[i]; let most = 22;
    if (a === ACT.LAYUP || a === ACT.DUNK) {   // he flies to the rim, and lands under it
      const X0 = rimX(s, i), r = far(s, i) || 1, to = a === ACT.DUNK ? 0.55 : 0.8, u = LETGO[a] - s.at[i];
      const v = u > 0 ? max(0, r - to) * HZ / max(4, u) : 1.2; W.x = ((X0 - s.px[i]) / r) * min(v, 6.5); W.y = (-s.py[i] / r) * min(v, 6.5); most = 60;
    } else if (a === ACT.SHOOT) { W.x = W.y = 0; most = 9; } else if (a === ACT.JUMP || a === ACT.RELEASE) { W.x = s.vx[i]; W.y = s.vy[i]; if (a === ACT.RELEASE || s.at[i] > 46) { W.x = W.y = 0; most = 8; } } else {
      steer(s, i, inputs);
      const k = a === ACT.STUN ? 0.35 : a === ACT.STEAL ? 1.1 : a === ACT.PASS ? 0.5 : 1; W.x *= k; W.y *= k;
    }
    const fast = hypot(W.x, W.y) > RUN * 1.02 * (s.who[i] ? 1 : LV[teamOf(i)].v) * (i === h ? WITH : 1) && a !== ACT.LAYUP && a !== ACT.DUNK;
    s.en[i] = fast ? max(0, s.en[i] - 33 / HZ) : min(100, s.en[i] + 25 / HZ);
    WX[i] = W.x; WY[i] = W.y; MOST[i] = most;
  }
  for (let i = 0; i < N; i++) { W.x = WX[i]; W.y = WY[i]; advance(s, i, MOST[i]); }   // all look first, then all move: else the visitors would see a tick further
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {   // nobody runs through anybody
    let x = s.px[j] - s.px[i], y = s.py[j] - s.py[i]; if (abs(x) > 0.68 || abs(y) > 0.68) continue;
    let r = hypot(x, y); if (r >= 0.68) continue;
    if (r < 0.01) { x = 0; y = r = 0.01; }
    const p = min(0.68 - r, 0.12) / r, w = teamOf(i) === teamOf(j) ? 0.5 : i === h ? 0.65 : j === h ? 0.35 : 0.5;
    s.px[i] -= x * p * w; s.py[i] -= y * p * w; s.px[j] += x * p * (1 - w); s.py[j] += y * p * (1 - w);
  }
  for (let i = 0; i < N; i++) {   // who runs looks ahead; a defender looks at the ball, a shooter at the rim
    const a = s.act[i], v = hypot(s.vx[i], s.vy[i]);
    s.px[i] = clamp(s.px[i], -COURT.x - EDGE, COURT.x + EDGE); s.py[i] = clamp(s.py[i], -COURT.y - EDGE, COURT.y + EDGE);   // pushed over it
    if (a === ACT.SHOOT || a === ACT.RELEASE || a === ACT.LAYUP || a === ACT.DUNK) face(s, i, atan2(-s.py[i], rimX(s, i) - s.px[i]), 0.25);
    else if (a === ACT.PASS && b.st === BALL.PASS) face(s, i, atan2(b.vy, b.vx), 0.5);
    else if (i !== h && (teamOf(i) !== s.off || v < 2.2) && gap2(s, i) < 9 && v < 5.6) face(s, i, atan2(b.y - s.py[i], b.x - s.px[i]), 0.18);
    else if (v > 0.5) face(s, i, atan2(s.vy[i], s.vx[i]), 0.22);
    else if (i === h && s.phase === PHASE.LIVE) face(s, i, atan2(-s.py[i], rimX(s, i) - s.px[i]), 0.06);
  }
}
const MOST = new Float32Array(N), gap2 = (s, i) => hypot(s.ball.x - s.px[i], s.ball.y - s.py[i]);
function carried(s) {   // the ball goes with its man: beside him as he dribbles, else in both hands
  const b = s.ball, i = b.i, c = cos(s.hd[i]), q = sin(s.hd[i]), a = s.act[i], free = dribbles(s, i), up = a === ACT.SHOOT ? ease(4, 26, s.at[i]) : a === ACT.LAYUP || a === ACT.DUNK ? ease(2, 18, s.at[i]) : 0;
  const ahead = free ? 0.34 : 0.3, side = free ? 0.3 : 0;
  b.x = s.px[i] + c * ahead - q * side; b.y = s.py[i] + q * ahead + c * side; b.z = free ? bounce(b.t) : 1.15 + 1.05 * up + lift(s, i);
  b.vx = s.vx[i]; b.vy = s.vy[i]; b.vz = 0;
}
function falls(s) {   // a tick in the air or on the floor
  const b = s.ball, h = 1 / HZ; b.t++;
  b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h - 0.5 * G * h * h; b.vz -= G * h;
  if (b.st === BALL.PASS) { b.z = max(b.z, BR); return; }
  if (b.z < BR && b.vz < 0) { b.z = BR; b.vz = b.vz < -0.9 ? -0.72 * b.vz : 0; b.vx *= 0.82; b.vy *= 0.82; }
  if (b.st === BALL.LOOSE) {
    if (abs(b.x) < RIM.board + 0.4 && abs(b.x) + BR > RIM.board && abs(b.y) < 0.95 && b.z > 2.85 && b.z < 4.1 && b.x * b.vx > 0) { b.vx *= -0.6; b.x = sign(b.x) * (RIM.board - BR); }   // the board
    b.x = clamp(b.x, -20, 20); b.y = clamp(b.y, -14, 14);
  }
}

// ---------------------------------------------------------------- events. Only the host comes here
function tell(s, why, i, pts = 0) { s.res.why = why; s.res.i = i; s.res.pts = pts; s.count = (s.count + 1) % 30000; }
function enter(s, phase) { s.phase = phase; s.tick = 0; }
function have(s, i) {   // athlete i has the ball now, and a person of his team goes with it
  const b = s.ball, t = teamOf(i), from = t * 3;
  if (!s.who[i]) {
    let j = b.from >= 0 && teamOf(b.from) === t && s.who[b.from] ? b.from : -1;   // who passed it
    if (j < 0) for (let n = from, m = 99; n < from + 3; n++) if (s.who[n] && gap(s, n, i) < m) { m = gap(s, n, i); j = n; }
    if (j >= 0) { s.who[i] = s.who[j]; s.who[j] = 0; }
  }
  if (s.off !== t) { s.off = t; s.shot = SHOT; }
  b.st = BALL.HELD; b.i = i; b.from = -1; b.t = 0; b.T = 0; b.out = 0; s.last = i;
  carried(s);
}
function shoot(s, i) {
  if (near(s, i)) does(s, i, hypot(s.vx[i], s.vy[i]) > 3.6 && guarded(s, i) > 1 && far(s, i) > 1.1 ? ACT.DUNK : ACT.LAYUP); else does(s, i, ACT.SHOOT);
  s.ball.val = isThree(s.line, s.px[i], s.py[i], dir(s, teamOf(i))) ? 3 : 2;
}
function pass(s, i, j) {
  const b = s.ball, T = clamp(gap(s, i, j) / 12.5, 0.2, 1.3), x = clamp(s.px[j] + s.vx[j] * T * 0.8, 0.5 - COURT.x, COURT.x - 0.5), y = clamp(s.py[j] + s.vy[j] * T * 0.8, 0.5 - COURT.y, COURT.y - 0.5);
  does(s, i, ACT.PASS);
  b.x = s.px[i] + cos(s.hd[i]) * 0.2; b.y = s.py[i] + sin(s.hd[i]) * 0.2; b.z = 1.35;
  b.st = BALL.PASS; b.i = j; b.from = i; s.last = i; fly(s, x, y, 1.3, T);
}
export function passTo(s, i, h) {   // whom h.pass means. 1 2: that mate. 3: the one he steers or looks at
  const from = teamOf(i) * 3, mates = [from, from + 1, from + 2].filter((j) => j !== i);
  if (h.pass < 3) return mates[h.pass - 1];
  const a = h.x || h.y ? atan2(h.y, h.x) : s.hd[i], off = (j) => abs(turn(atan2(s.py[j] - s.py[i], s.px[j] - s.px[i]) - a)) + (h.x || h.y ? 0 : 0.6 * (guarded(s, j) < 1.5));
  return off(mates[0]) <= off(mates[1]) ? mates[0] : mates[1];
}
export const mates = (i) => { const f = teamOf(i) * 3; return [f, f + 1, f + 2].filter((j) => j !== i); };
function letGo(s, i, hold) {   // the shot leaves the hand `hold` seconds after the press
  const free = s.phase === PHASE.FREE;
  let o;
  if (s.act[i] === ACT.SHOOT) o = judge(hold - GREEN, green(s, i), rnd(s, 40)); else o = rnd(s, 40) < layup(s, i) ? OUT.SWISH : rnd(s, 41) < 0.5 ? OUT.RIMOUT : OUT.LONG;
  if (!free) for (let j = teamOf(i) ? 0 : 3, e = j + 3; j < e; j++) {   // a hand in the way, at the top of his jump
    const g = gap(s, i, j); if (s.act[j] !== ACT.JUMP || g > 1.1 || abs(s.at[j] - 23) > 8) continue;
    if (g < 0.75 && rnd(s, 43 + j) < 0.3) { foul(s, j, i, true); return; }
    const b = s.ball, a = atan2(s.py[i] - s.py[j], s.px[i] - s.px[j]) + (rnd(s, 42) - 0.5) * 2.4; tell(s, WHY.BLOCK, j);
    b.st = BALL.LOOSE; b.i = -1; b.from = -1; b.t = 0; b.z = 2.6; b.vx = cos(a) * 3.5; b.vy = sin(a) * 3.5; b.vz = 1; s.last = j; does(s, i, ACT.RELEASE);
    return;
  }
  launch(s, i, o);
  if (s.act[i] === ACT.SHOOT) does(s, i, ACT.RELEASE);
}
function foul(s, by, on, shot) {
  tell(s, shot ? WHY.SHOTFOUL : WHY.FOUL, by, shot ? s.ball.val : 0); drop(s); does(s, on, ACT.NONE);
  if (shot) stop(s, teamOf(on), 1, dir(s, teamOf(on)) * RIM.line, 0, on); else stop(s, teamOf(on), 0, clamp(s.px[on], -12, 12), sign(s.py[on] || 1) * (COURT.y - 0.5), on);
}
function drop(s) { const b = s.ball; b.st = BALL.LOOSE; b.i = b.from = -1; b.t = b.T = 0; b.out = 0; }
// The whistle: team has the ball next at (x, y). kind 0 play on from there, 1 a free throw
function stop(s, team, kind, x, y, i = -1) {
  const n = s.next; n.team = team; n.kind = kind; n.x = x; n.y = y; n.i = i >= 0 ? i : chaser(s, team, x, y); s.off = team;
  if (!kind) s.shot = SHOT;
  enter(s, PHASE.DEAD);
}
function scored(s, i) {
  const t = teamOf(i), b = s.ball, d = dir(s, t);
  s.score[t] += b.val; tell(s, WHY.MADE, i, b.val);
  for (let j = t * 3, e = j + 3; j < e; j++) if (s.act[j] === ACT.NONE) does(s, j, ACT.CHEER);
  stop(s, 1 - t, 0, d * (RIM.x + 0.7), b.y > 0 ? 1.4 : -1.4, (1 - t) * 3);
  if (s.half === 3) s.clock = 0;
}
function over(s) {   // the time is up and nothing is in the air
  tell(s, WHY.TIME, -1); drop(s);
  if (s.half === 1 || (s.half === 2 && s.score[0] === s.score[1])) enter(s, PHASE.HALF); else { enter(s, PHASE.END); for (let j = 0; j < N; j++) { const a = s.score[teamOf(j)], c = s.score[1 - teamOf(j)]; does(s, j, a > c ? ACT.CHEER : a < c ? ACT.SAD : ACT.NONE); } }
}
// People take the players in this order: the ball first. With more than three on a side the list turns at every whistle.
function assign(s, first = s.next.team) {
  const now = [...s.who];
  s.who.fill(0);
  for (let t = 0; t < 2; t++) {
    const m = s.men[t], want = t === first ? [s.next.i % 3, 0, 1, 2] : [0, 1, 2], from = t * 3, list = m.length > 3 ? [0, 1, 2].map((j) => m[(j + s.count) % m.length]) : m;
    const free = new Set([from, from + 1, from + 2]);
    if (t === first && list.length) { const keep = list.find((c) => now[from + want[0]] === c) ?? list[0]; s.who[from + want[0]] = keep; free.delete(from + want[0]); }
    for (const c of list) { if (s.who.includes(c)) continue; const at = now.indexOf(c), i = free.has(at) ? at : [...free][0]; s.who[i] = c; free.delete(i); }   // who can keep his player keeps him
  }
}
function steals(s, i) {   // athlete i reaches for the ball
  const h = holder(s); if (h < 0 || teamOf(h) === teamOf(i) || gap(s, i, h) > 1.3 || s.ball.t < 10 || s.act[h] === ACT.LAYUP || s.act[h] === ACT.DUNK) return;
  const front = cos(s.hd[h]) * (s.px[i] - s.px[h]) + sin(s.hd[h]) * (s.py[i] - s.py[h]) > 0, low = dribbles(s, h) && s.ball.z < 0.5, r = rnd(s, 60 + i);
  if (r < (front && low ? 0.55 : 0.12)) { tell(s, WHY.STEAL, i); have(s, i); does(s, i, ACT.CATCH); does(s, h, ACT.STUN); } else if (!front && r > 0.75) foul(s, i, h, s.act[h] === ACT.SHOOT);
}
function cuts(s) {   // a hand in the way of a pass: each has one try
  const b = s.ball; if (b.t < 5) return;
  for (let j = teamOf(b.from) ? 0 : 3, e = j + 3; j < e; j++) if (hypot(s.px[j] - b.x, s.py[j] - b.y) < 0.55 && s.act[j] !== ACT.STUN && luck(s, 70 + j, b.from) < 0.6) {
    tell(s, WHY.STEAL, j); have(s, j); does(s, j, ACT.CATCH); return;
  }
}
function grab(s) {   // a loose ball: the nearest hand takes it
  const b = s.ball; let m = 1, o = -1;
  for (let i = 0; i < N; i++) {
    if (s.act[i] === ACT.STUN || (b.t < 14 && (s.act[i] === ACT.RELEASE || i === s.last))) continue;
    const g = hypot(s.px[i] - b.x, s.py[i] - b.y), up = REACH + lift(s, i); if (g > 0.72 || b.z > up) continue;
    const q = g + (b.z > 1.8 ? 0.4 * (up - b.z) : 0) + 0.1 * rnd(s, 80 + i); if (q < m) { m = q; o = i; }   // high up the one who jumps best, low down the nearest
  }
  if (o < 0) return;
  const again = teamOf(o) === s.off && b.out, made = b.out;
  if (made) tell(s, WHY.REBOUND, o, again ? 1 : 0); else if (teamOf(o) !== s.off) tell(s, WHY.STEAL, o);
  have(s, o); if (s.act[o] !== ACT.JUMP) does(s, o, ACT.CATCH);
  if (again) s.shot = max(s.shot, AGAIN);
}
function press(s, i, inputs) {   // what people and computers do with their hands
  const h = human(s, i, inputs), b = s.ball, a = s.act[i], t = teamOf(i), mine = holder(s) === i, hs = holder(s);
  if (mine) {
    if (a === ACT.SHOOT) {
      if (!h) { if (s.at[i] >= GREEN * HZ) letGo(s, i, GREEN + bell(s, 1) * LV[t].spread); } else if (h.rel && h.rel < 100) does(s, i, ACT.NONE);   // only a tap
      else if (h.rel) letGo(s, i, h.rel / 1000); else if (s.at[i] >= 56 || (!h.hold && s.at[i] > 30)) letGo(s, i, s.at[i] / HZ);
    } else if (LETGO[a]) { if (s.at[i] >= LETGO[a]) letGo(s, i, 0); } else if (!h) think(s, i);
    else if ((h.hold || (h.rel && near(s, i))) && b.t > 3) shoot(s, i);   // a tap may be over before it is heard
    else if (h.pass) pass(s, i, passTo(s, i, h));
    return;
  }
  if (a === ACT.STEAL && s.at[i] === 5) { steals(s, i); if (s.act[i] === ACT.STEAL && holder(s) >= 0) does(s, i, ACT.STUN); return; }
  if (a !== ACT.NONE && a !== ACT.CATCH) return;
  if (h) { if (h.jump) does(s, i, ACT.JUMP); else if (h.steal && hs >= 0 && teamOf(hs) !== t) does(s, i, ACT.STEAL); return; }
  const lv = LV[t];
  if (b.st === BALL.LOOSE && b.z > 2.4 && b.out) { comes(s, 2.9); if (L.t < 0.36 && hypot(L.x - s.px[i], L.y - s.py[i]) < 1.1 && rnd(s, 90 + i) < 0.3) does(s, i, ACT.JUMP); return; }
  if (hs < 0 || teamOf(hs) === t) return;
  const g = gap(s, i, hs), c = s.act[hs];
  if ((c === ACT.SHOOT && s.at[hs] === 7 + ((luck(s, 20 + i) * 16) | 0) && g < 1.9) || ((c === ACT.LAYUP || c === ACT.DUNK) && s.at[hs] === 2 + ((luck(s, 20 + i) * 8) | 0) && g < 1.6)) { if (luck(s, 23 + i, s.shot >> 6) < lv.hop) does(s, i, ACT.JUMP); }
  else if (c === ACT.NONE && g < 1.25 && s.ball.z < 0.6 && rnd(s, 95 + i) < (lv.take / 60 / HZ) * 4) does(s, i, ACT.STEAL);
}
function swap(s, inputs) {   // without the ball: to the computer team-mate who is nearest to it
  for (let i = 0; i < N; i++) {
    const h = human(s, i, inputs); if (!h?.swap || holder(s) === i) continue;
    h.swap = 0; let m = 99, o = -1;
    for (let j = teamOf(i) * 3, e = j + 3; j < e; j++) if (!s.who[j]) { const g = gap2(s, j); if (g < m) { m = g; o = j; } }
    if (o >= 0) { s.who[o] = s.who[i]; s.who[i] = 0; }
  }
}
function play(s, inputs) {   // LIVE: hands, catches, baskets, lines, clocks
  const b = s.ball;
  swap(s, inputs);
  for (let i = 0; i < N && s.phase === PHASE.LIVE; i++) press(s, i, inputs);
  if (s.phase !== PHASE.LIVE) return;
  if (b.st === BALL.PASS) {
    const j = b.i, g = hypot(s.px[j] - b.x, s.py[j] - b.y);
    if (b.t > 4 && g < 0.45) { have(s, j); does(s, j, ACT.CATCH); } else if (b.t >= b.T) { if (g < 1.1) { have(s, j); does(s, j, ACT.CATCH); } else drop(s); } else cuts(s);
  } else if (b.st === BALL.SHOT) {
    if (b.t >= b.T) { const o = b.out, i = b.from; if (!arrive(s)) { if (goesIn(o)) { scored(s, i); return; } tell(s, WHY.MISS, i); } }
  } else if (b.st === BALL.LOOSE) {
    grab(s);
    if (b.st === BALL.LOOSE && b.z < 0.4 && (abs(b.x) > COURT.x || abs(b.y) > COURT.y)) {
      const t = s.last >= 0 ? 1 - teamOf(s.last) : 1 - s.off; tell(s, WHY.OUT, s.last);
      stop(s, t, 0, clamp(b.x, 0.4 - COURT.x, COURT.x - 0.4), clamp(b.y, 0.4 - COURT.y, COURT.y - 0.4)); return;
    }
  }
  if (s.clock > 0) s.clock--;
  const air = b.st === BALL.SHOT;
  if (!s.clock && !air) { over(s); return; }
  if (b.st === BALL.HELD || b.st === BALL.PASS) { if (s.shot > 0) s.shot--; if (!s.shot) { const t = 1 - s.off, x = s.px[s.last], y = s.py[s.last]; tell(s, WHY.LATE, s.last); drop(s); stop(s, t, 0, clamp(x, -11, 11), sign(y || 1) * (COURT.y - 0.5)); } }
}
const FREEAT = [[0, 0], [2.6, 2.35], [2.6, -2.35], [3.6, 2.35], [3.6, -2.35], [7, 0]];   // at a free throw: metres from the rim, across. First the shooter (his place is the line)
function freeSpot(s, i) {
  const n = s.next, d = dir(s, n.team), t = teamOf(i); if (i === n.i) return [d * (RIM.line - 0.12), 0];
  const o = mates(i).filter((j) => j < i && j !== n.i).length, [u, y] = FREEAT[t === n.team ? 3 + (o ? 2 : 0) : o < 2 ? 1 + o : 4];
  return [d * (RIM.x - u), y];
}

// ---------------------------------------------------------------- one tick. boss: this browser decides (catches, baskets, whistles, clocks)
export function step(s, inputs, boss = true, levels = null) {   // levels [home, visitors]: for tests
  const b = s.ball, phase = s.phase;
  for (let i = 0; i < N; i++) {
    s.ox[i] *= 0.88; s.oy[i] *= 0.88; if (s.at[i] < 255) s.at[i]++;
    if (s.who[i] && !s.men[teamOf(i)].includes(s.who[i])) s.who[i] = 0;   // gone
    const l = LAST_OF[s.act[i]]; if (l && s.at[i] >= l) does(s, i, ACT.NONE);
  }
  const m = [0, 0]; for (let i = 0; i < N; i++) if (s.who[i]) m[teamOf(i)] = 1;
  for (const t of [0, 1]) LV[t] = LEVEL[levels ? levels[t] : m[t] && !m[1 - t] ? 1 : s.level];   // the computer team-mates of people are always in the middle
  if (phase === PHASE.TIP) {
    for (let i = 0; i < N; i++) { const [x, y] = tipSpot(s, i); go(s, i, x, y, 4); advance(s, i, 22); face(s, i, atan2(-s.py[i], -s.px[i]), 0.2); }
    const u = (s.tick - TOSS) / HZ;
    b.x = b.y = 0; b.z = u < 0 ? 1.2 : max(BR, 1.2 + 7.2 * u - 0.5 * G * u * u);
    if (s.tick === 0) { assign(s, -1); for (const t of [0, 1]) if (s.men[t].length) { const c = s.who[t * 3 + 2], j = s.who.findIndex((w, i) => w && teamOf(i) === t); if (!c && j >= 0) { s.who[t * 3 + 2] = s.who[j]; s.who[j] = 0; } } }   // a person jumps
    for (const i of [2, 5]) {
      const h = human(s, i, inputs);
      if (s.act[i] === ACT.NONE && s.tick > TOSS - 25 && (h ? h.jump || h.hold : s.tick >= TOSS + TOP - 23 + round(bell2(s, i) * LV[teamOf(i)].spread * HZ * 2.5))) does(s, i, ACT.JUMP);
    }
    if (boss && s.tick >= TOSS + TOP) {   // the one who is higher taps it to his guard
      const up = (i) => lift(s, i) + 0.02 * luck(s, i), i = up(2) >= up(5) ? 2 : 5; tell(s, WHY.TIP, i);
      enter(s, PHASE.LIVE); s.off = teamOf(i); s.next.team = 1 - s.off; s.shot = SHOT; b.x = b.y = 0; b.z = 3; pass(s, i, i - 2); does(s, i, ACT.JUMP); s.at[i] = 23; b.x = b.y = 0; b.z = 2.9; fly(s, s.px[i - 2], s.py[i - 2], 1.4, 0.62); clear(inputs); return;
    }
  } else if (phase === PHASE.LIVE) {
    spread(s, s.off); moveAll(s, inputs);
    if (b.st === BALL.HELD) { b.t = min(b.t + 1, 32000); carried(s); } else falls(s);
    if (boss) play(s, inputs); else { mime(s, inputs); if (b.st === BALL.SHOT && b.t >= b.T) arrive(s); }
    if (s.phase !== phase) { clear(inputs); return; }
  } else if (phase === PHASE.DEAD) {
    const n = s.next, i = n.i, wait = n.kind ? 130 : s.res.why === WHY.MADE ? 96 : 84;
    if (b.st !== BALL.HELD) falls(s); else carried(s);
    if (s.tick === wait - 40 && b.st !== BALL.HELD) { b.st = BALL.PASS; b.i = i; b.from = -1; const [x, y] = n.kind ? freeSpot(s, i) : [n.x, n.y]; fly(s, x, y, 1.2, 40 / HZ); }   // somebody throws it to him
    spread(s, n.team);
    for (let j = 0; j < N; j++) {
      W.x = W.y = 0; const a = s.act[j]; if (a === ACT.CHEER && s.at[j] > 60) does(s, j, ACT.NONE);
      if (n.kind) { const [x, y] = freeSpot(s, j); if (s.tick > 20) go(s, j, x, y, max(4.4, hypot(x - s.px[j], y - s.py[j]) / max(0.3, (wait - s.tick) / HZ))); }
      else if (j === i) { if (s.tick > 12) go(s, j, n.x, n.y, max(4.4, hypot(n.x - s.px[j], n.y - s.py[j]) / max(0.25, (wait - 8 - s.tick) / HZ))); }
      else if (s.tick > 18) { steer(s, j, inputs); if (teamOf(j) !== n.team && hypot(s.px[j] - n.x, s.py[j] - n.y) < 2.5) { W.x += dir(s, n.team) * 3; } }
      advance(s, j, 22);
      const v = hypot(s.vx[j], s.vy[j]); if (v > 0.6) face(s, j, atan2(s.vy[j], s.vx[j]), 0.2); else face(s, j, n.kind ? atan2(-s.py[j], dir(s, n.team) * RIM.x - s.px[j]) : atan2(b.y - s.py[j], b.x - s.px[j]), 0.12);
      s.en[j] = min(100, s.en[j] + 25 / HZ);
    }
    if (boss && !s.clock && !n.kind && s.tick > 70) { over(s); clear(inputs); return; }
    if (boss && s.tick === 30) assign(s);
    if (boss && s.tick >= wait) { b.from = -1; have(s, i); if (n.kind) { enter(s, PHASE.FREE); for (let j = 0; j < N; j++) does(s, j, ACT.NONE); } else { for (let j = 0; j < N; j++) if (s.act[j] === ACT.CHEER) does(s, j, ACT.NONE); enter(s, PHASE.LIVE); } clear(inputs); return; }
  } else if (phase === PHASE.FREE) {
    const i = s.next.i, h = human(s, i, inputs), d = dir(s, s.next.team);
    for (let j = 0; j < N; j++) { const [x, y] = freeSpot(s, j); go(s, j, x, y, 3); advance(s, j, 22); face(s, j, atan2(-s.py[j], d * RIM.x - s.px[j]), 0.2); }
    if (b.st === BALL.HELD) {
      carried(s);
      if (s.act[i] === ACT.SHOOT) { if (boss) { if (!h) { if (s.at[i] >= GREEN * HZ) letGo(s, i, GREEN + bell(s, 1) * LV[s.next.team].spread); } else if (h.rel && h.rel < 100) does(s, i, ACT.NONE); else if (h.rel) letGo(s, i, h.rel / 1000); else if (s.at[i] >= 56) letGo(s, i, s.at[i] / HZ); } } else if (s.act[i] === ACT.NONE && (h ? h.hold || s.tick > 8 * HZ : s.tick > 50 + 40 * luck(s, 4))) does(s, i, ACT.SHOOT);
    } else {
      falls(s);
      if (b.st === BALL.SHOT && b.t >= b.T) {
        const o = b.out;
        if (!arrive(s) && boss) { if (goesIn(o)) scored(s, i); else if (!s.clock) { tell(s, WHY.MISS, i); over(s); } else { tell(s, WHY.MISS, i); enter(s, PHASE.LIVE); s.shot = AGAIN; } clear(inputs); return; }
      }
    }
  } else if (phase === PHASE.HALF) {
    for (let i = 0; i < N; i++) { const [x, y] = [(teamOf(i) ? -1 : 1) * (3 + 1.1 * (i % 3)), -6.6]; if (s.tick > 40) go(s, i, x, y, 4); else W.x = W.y = 0; advance(s, i, 14); if (hypot(s.vx[i], s.vy[i]) > 0.5) face(s, i, atan2(s.vy[i], s.vx[i]), 0.2); if (s.tick === 20) does(s, i, ACT.NONE); }
    falls(s);
    if (boss && s.tick >= 6 * HZ) {
      s.half++; drop(s); b.vx = b.vy = b.vz = 0;
      for (let i = 0; i < N; i++) does(s, i, ACT.NONE);
      if (s.half === 3) { s.clock = EXTRA; s.shot = SHOT; enter(s, PHASE.TIP); } else { s.clock = HALF; s.res.why = WHY.NONE; s.count++; stop(s, 1, 0, 0, 7.1); }
      clear(inputs); return;
    }
  } else {
    for (let i = 0; i < N; i++) { W.x = W.y = 0; advance(s, i, 8); }
    falls(s);
  }
  if (s.tick < 32000) s.tick++;
  clear(inputs);
}
const bell2 = (s, a) => (luck(s, a, 1) + luck(s, a, 2) + luck(s, a, 3) - 1.5) * 2;
// Not the host: your own presses show at once, what comes of them the host says.
function mime(s, inputs) {
  for (let i = 0; i < N; i++) {
    const h = human(s, i, inputs), a = s.act[i]; if (!h) continue;
    if (holder(s) === i) { if (a === ACT.NONE && h.hold && s.ball.t > 3) shoot(s, i); else if (a === ACT.SHOOT && h.rel) does(s, i, h.rel < 100 ? ACT.NONE : ACT.RELEASE); }
    else if (a === ACT.NONE) { if (h.jump) does(s, i, ACT.JUMP); else if (h.steal && holder(s) >= 0 && teamOf(holder(s)) !== teamOf(i)) does(s, i, ACT.STEAL); }
  }
}
function clear(inputs) { for (const i of inputs.values()) i.rel = i.jump = i.steal = i.swap = i.pass = 0; }
