// Football, seven against seven: the whole match as numbers. No three.js, no ctx, no Date, no Math.random, so the same seed and
// the same inputs give the same match, and test/football_sim.test.js runs it in node. football_game.js steps it 60 times a second,
// football_stage.js draws it.
// In a party every browser runs all of it and is put right by the host's pack(s). Any of them may have to go on as the host from
// one packet, so nothing is remembered outside it: the computer players look only at the state, and chance is a hash of it.
// Field frame: metres from the middle, x along (+ = the way home attacks), y across (+ = right when looking along +x).
export const HZ = 60, N = 14, GOAL = 45.72, END = 54.864, SIDE = 24.384, YD = 0.9144;
export const PHASE = { PICK: 0, SET: 1, LIVE: 2, DEAD: 3, KICK: 4, FLY: 5, BREAK: 6, END: 7 };
export const BALL = { GROUND: 0, HELD: 1, PASS: 2, KICK: 3 };
export const ACT = { NONE: 0, STANCE: 1, THROW: 2, CATCH: 3, DODGE: 4, DIVE: 5, DOWN: 6, BLOCK: 7, CHEER: 8, KICK: 9 };
export const WHY = { NONE: 0, TACKLE: 1, OUT: 2, INCOMPLETE: 3, TOUCHDOWN: 4, INTERCEPTED: 5, SAFETY: 6, GOOD: 7, MISSED: 8, PUNT: 9, DOWNS: 10, TOUCHBACK: 11 };
export const posts = { bar: 3.05, half: 2.82 };
export const dir = (team) => (team ? -1 : 1);

// ---------------------------------------------------------------- the plays. [metres toward the goal, metres to the right] from the ball
// Offence k: 0 quarterback, 1 running back, 2 3 linemen, 4 receiver left, 5 in the slot, 6 right. No route: he blocks.
const SPOTS = [[-4.6, 0], [-4.6, 1.9], [-0.7, 0], [-0.7, 1.7], [-0.5, -17], [-1, 8], [-0.5, 17]];
export const OFFENCE = [
  { name: 'Run', say: 'Hand it over and follow the blockers', spots: SPOTS, routes: [[], [[-2, 2.5], [6, 3], [20, 4]], [], [], [], [], []], targets: [], run: true, fake: false },
  { name: 'Short pass', say: 'Safe: 5 to 10 yards', spots: SPOTS, routes: [[], [], [], [], [[5, -16], [9, -7]], [[5, 7], [5.2, 13]], [[11, 18], [9.5, 17]]], targets: [4, 5, 6], run: false, fake: false },
  { name: 'Long pass', say: 'Wait for it: far down the field', spots: SPOTS, routes: [[], [], [], [], [[12, -17.5], [45, -18]], [[12, 8], [32, 0]], [[14, 17], [14.5, 2]]], targets: [4, 5, 6], run: false, fake: false },
  { name: 'Fake run', say: 'Show the run, then throw', spots: SPOTS, routes: [[], [[-2, 2.5], [0, 5], [3, 14]], [], [], [[12, -17], [40, -10]], [[3, 6], [7, -14]], [[30, 17]]], targets: [4, 1, 5], run: false, fake: true },
];
// Defence k: 0 1 rushers, 2 3 linebackers, 4 6 corners, 5 safety
export const DEFENCE = [
  { name: 'Stop the run', say: 'Everybody close', spots: [[1, -0.9], [1, 1.9], [3, -3.5], [3, 4], [5, -17], [10.5, 0], [5, 17]] },
  { name: 'Guard short', say: 'Stay on your man', spots: [[1, -0.9], [1, 1.9], [4.5, -3], [4.5, 7], [3, -16.5], [14, 0], [3, 16.5]] },
  { name: 'Guard deep', say: 'Keep them in front', spots: [[1, -0.9], [1, 1.9], [7, -5], [7, 6], [8, -16], [18, 0], [8, 16]] },
];
// Whom the keys 1 2 3 throw to: from left to right at the line-up, as the offence sees it, also when the play is mirrored.
const MIRRORED = OFFENCE.map((p) => [...p.targets].reverse());
export const targets = (s) => (s.play[0] < 0 || s.play[0] > 3 ? [] : s.side < 0 ? MIRRORED[s.play[0]] : OFFENCE[s.play[0]].targets);
const BEATS = [0, 1, 2, 1];   // the defence card that suits each offence card best
const KICKS = { try: [[-8, -1], [-6.5, 0.6], [-0.7, 0], [-0.7, 1.4], [-0.7, -1.4], [-0.7, -2.8], [-0.7, 2.8]], wall: [[1, -0.7], [1, 0.7], [1, -2.1], [1, 2.1], [2.5, -5], [5, 0], [2.5, 5]],
  punt: [[-11, 0], [-5, 2], [-0.7, 0], [-0.7, 1.7], [-0.5, -17], [-0.7, -1.7], [-0.5, 17]], back: [[1, -0.9], [1, 1.9], [4, -4], [4, 5], [4, -16.5], [36, 0], [4, 16.5]] };

// ---------------------------------------------------------------- numbers to tune
// [run, sprint] m/s by place
const FAST = [[5.6, 7.2], [6.6, 8.6], [4.6, 6], [4.6, 6], [6.8, 8.9], [6.8, 8.9], [6.8, 8.9]], CHASE = [[5, 6.6], [5, 6.6], [6.1, 7.9], [6.1, 7.9], [6.6, 8.6], [6.5, 8.5], [6.6, 8.6]];
// v speed; guess how often the defence has the right card, learn: how much more often for each of the last two plays that was the same; read seconds until a run or a fake is seen; gap metres behind the receiver;
// pick interceptions; err, first, least: the quarterback's error (m), first throw (s), least gap he throws into (m); kick: kicker's error, degrees
const LEVEL = [
  { v: 0.9, guess: 0.1, learn: 0.1, read: 0.4, gap: 2.6, pick: 0.5, err: 1.5, first: 1.6, least: 2.2, kick: 3.4 },
  { v: 0.95, guess: 0.25, learn: 0.2, read: 0.27, gap: 2.4, pick: 0.8, err: 1, first: 1.4, least: 1.7, kick: 2.2 },
  { v: 0.98, guess: 0.35, learn: 0.2, read: 0.18, gap: 1.5, pick: 1, err: 0.75, first: 1.3, least: 1.5, kick: 1.6 },
];
const OPEN = -10 * YD, REACH = 2.1, EAGER = 1.1, FARSWAP = 9, RANGE = 35 * YD, HALF = 120 * HZ, EXTRA = 60 * HZ, SNAP = 15, HAND = 30, ARM = 11, AIM = 75;
const LAST = { THROW: 24, CATCH: 30, DODGE: 21, DIVE: 18, DOWN: 54, KICK: 40 };   // ticks
const FIRST = { off: [0, 4, 6, 5, 1, 2, 3], def: [3, 5, 2, 4, 6, 0, 1] };            // the places people take, in this order

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hypot = (x, y) => sqrt(x * x + y * y) /* Math.hypot is slow */, { min, max, abs, round, sign, sin, cos, atan2, sqrt, PI } = Math;
function hash(a, b, c, d, e) {
  let h = Math.imul(a + 1, 0x9e3779b1); h ^= h >>> 15;
  for (const v of [b, c, d, e]) { h = Math.imul(h ^ v, 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16; }
  return (h >>> 0) / 4294967296;
}
const rnd = (s, a, b = 0) => hash(s.seed, s.count, s.phase * 100000 + s.tick, a, b);   // another number each tick
const luck = (s, a, b = 0) => hash(s.seed, s.count, -1, a, b);                         // the same one for the whole play
const bell = (s, a) => rnd(s, a, 1) + rnd(s, a, 2) + rnd(s, a, 3) - 1.5;                // about normal, standard deviation 0.5
const teamOf = (i) => (i < 7 ? 0 : 1);
const sideOf = (off, by) => (by * dir(off) > 0.5 ? -1 : 1);

// ---------------------------------------------------------------- the state
export const newInput = () => ({ x: 0, y: 0, run: false, act: 0, pass: 0, swap: 0, pick: 0 });
export function create({ seed = 1, level = 1 } = {}) {
  const f = () => new Float32Array(N), s = {
    px: f(), py: f(), vx: f(), vy: f(), ox: f(), oy: f(), hd: f(), en: f().fill(100), act: new Uint8Array(N), at: new Int16Array(N), who: new Int16Array(N), men: [[], []],
    seed: seed & 0xffffff, level: clamp(level | 0, 0, 2), phase: PHASE.BREAK, tick: 0, half: 1, clock: HALF, score: [0, 0], off: 0, down: 1, los: OPEN, ltg: OPEN + 10 * YD, by: 0, side: 1,
    play: [-1, -1], poss: [0, 0], past: [0, 0], count: 0, ball: { st: 0, i: -1, from: -1, x: OPEN, y: 0, z: 0.15, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, T: 0, t: 0 }, grip: 0,
    res: { why: 0, yd: 0, i: -1 }, next: { team: 0, x: OPEN, kind: 2 },
  };
  for (let i = 0; i < N; i++) { stand(s, i); s.ox[i] = s.oy[i] = 0; s.hd[i] = i < 7 ? 0 : PI; }
  return s;
}
export const mineOf = (s, code) => (code ? s.who.indexOf(code) : -1);
export const caller = (s, team) => s.who[team * 7 + (team === s.off ? FIRST.off : FIRST.def)[0]];
const toGoal = (s) => GOAL - dir(s.off) * s.los;
// May the offence kick now? On the 4th down always (too far for the posts: a punt), before it only for 3 points in the last seconds of a half.
export const mayKick = (s) => s.down === 4 || (s.down > 0 && toGoal(s) <= RANGE && s.clock < 20 * HZ);
// Was the last play a first down? (next: what follows it)
export const gained = (s) => s.next.kind === 0 && dir(s.off) * (s.next.x - s.ltg) > -0.02;
export const punting = (s) => s.play[0] === 4 && s.down > 0 && toGoal(s) > RANGE + 0.01;
const swing = (tick) => (14 * PI / 180) * sin(((tick - AIM) * 2 * PI) / 114);
export const kickAngle = (s) => (s.phase !== PHASE.KICK || s.tick < AIM || punting(s) ? 0 : swing(s.tick));

// The place of athlete i before the snap
const P = { x: 0, y: 0 };
function spot(i, off, los, by, card, dcard, punt) {
  const k = i % 7, d = dir(off), mine = teamOf(i) === off;
  const [u, v] = (card === 4 ? (mine ? (punt ? KICKS.punt : KICKS.try) : punt ? KICKS.back : KICKS.wall) : mine ? SPOTS : DEFENCE[dcard < 0 ? 1 : dcard].spots)[k];
  P.x = clamp(los + d * u, 1.5 - END, END - 1.5); P.y = clamp(by + d * sideOf(off, by) * v, -22.5, 22.5);
  return P;
}
const nowSpot = (s, i) => spot(i, s.off, s.los, s.by, s.play[0], s.play[1], punting(s));
function stand(s, i) { const p = nowSpot(s, i); s.ox[i] += s.px[i] - p.x; s.oy[i] += s.py[i] - p.y; s.px[i] = p.x; s.py[i] = p.y; s.vx[i] = s.vy[i] = 0; }

// ---------------------------------------------------------------- the packet: 154 whole numbers of 16 bits
const cm = (v) => round(v * 100);
export function pack(s) {
  const b = s.ball, n = [2, s.phase, min(s.tick, 32000), s.half, s.clock, s.score[0], s.score[1], s.off, s.down, cm(s.los), cm(s.ltg), cm(s.by), s.play[0], s.play[1], s.poss[0], s.poss[1], s.count, s.level, s.seed & 32767, s.seed >> 15,
    b.st, b.i, b.from, cm(b.x), cm(b.y), cm(b.z), cm(b.x0), cm(b.y0), cm(b.z0), cm(b.x1), cm(b.y1), b.T, b.t, s.grip, s.res.why, s.res.yd, s.res.i, s.next.team, cm(s.next.x), s.next.kind, s.past[0], s.past[1]];
  for (let i = 0; i < N; i++) n.push(cm(s.px[i]), cm(s.py[i]), round((s.hd[i] * 32) / PI) & 63, min(127, round(hypot(s.vx[i], s.vy[i]) * 10)), s.act[i], min(127, (s.at[i] / 3) | 0), round(s.en[i]));
  for (let i = 0; i < N; i++) n.push(s.who[i]);
  return n;
}
const X = 6000, Y = 3500, R = [[2, 2], [0, 7], [0, 32000], [1, 3], [0, HALF], [0, 999], [0, 999], [0, 1], [0, 4], [-X, X], [-X, X], [-700, 700], [-1, 4], [-1, 2], [0, 999], [0, 999], [0, 9999], [0, 2], [0, 32767], [0, 511],
  [0, 3], [-1, 13], [-1, 13], [-X, X], [-Y, Y], [-100, 3000], [-X, X], [-Y, Y], [-100, 3000], [-7000, 7000], [-7000, 7000], [0, 600], [0, 600], [0, 14], [0, 11], [-120, 120], [-1, 13], [0, 1], [-X, X], [0, 4], [0, 24], [0, 24]];
for (let i = 0; i < N; i++) R.push([-X, X], [-Y, Y], [0, 63], [0, 127], [0, 9], [0, 127], [0, 100]);
for (let i = 0; i < N; i++) R.push([0, 32767]);
export function check(n) {
  if (!Array.isArray(n) || n.length !== R.length) return false;
  for (let i = 0; i < R.length; i++) if (!Number.isInteger(n[i]) || n[i] < R[i][0] || n[i] > R[i][1]) return false;
  const [, phase, , , , , , , , , , , p0, p1] = n, [st, i, from, , , , , , , , , T] = n.slice(20);   // what the steps take for granted
  if (phase === PHASE.SET || phase === PHASE.LIVE ? p0 < 0 || p0 > 3 || p1 < 0 : (phase === PHASE.KICK || phase === PHASE.FLY) && p0 !== 4) return false;
  if (phase === PHASE.FLY ? st !== BALL.KICK : st === BALL.KICK && phase !== PHASE.DEAD) return false;   // in a play a kick would never come down
  return st === BALL.HELD ? i >= 0 : st === BALL.GROUND || (T > 0 && (st === BALL.KICK || from >= 0));
}
export function unpack(s, n) {
  const b = s.ball; let k = 1;
  s.phase = n[k++]; s.tick = n[k++]; s.half = n[k++]; s.clock = n[k++]; s.score[0] = n[k++]; s.score[1] = n[k++]; s.off = n[k++]; s.down = n[k++]; s.los = n[k++] / 100; s.ltg = n[k++] / 100; s.by = n[k++] / 100;
  s.play[0] = n[k++]; s.play[1] = n[k++]; s.poss[0] = n[k++]; s.poss[1] = n[k++]; s.count = n[k++]; s.level = n[k++]; s.seed = n[k++] + n[k++] * 32768; s.side = sideOf(s.off, s.by);
  b.st = n[k++]; b.i = n[k++]; b.from = n[k++]; for (const q of ['x', 'y', 'z', 'x0', 'y0', 'z0', 'x1', 'y1']) b[q] = n[k++] / 100;
  b.T = n[k++]; b.t = n[k++]; s.grip = n[k++]; s.res.why = n[k++]; s.res.yd = n[k++]; s.res.i = n[k++]; s.next.team = n[k++]; s.next.x = n[k++] / 100; s.next.kind = n[k++]; s.past[0] = n[k++]; s.past[1] = n[k++];
  for (let i = 0; i < N; i++) {
    s.px[i] = n[k++] / 100; s.py[i] = n[k++] / 100;
    const a = s.hd[i] = turn((n[k++] * PI) / 32), v = n[k++] / 10; s.vx[i] = cos(a) * v; s.vy[i] = sin(a) * v;
    s.act[i] = n[k++]; s.at[i] = n[k++] * 3; s.en[i] = n[k++];
  }
  for (let i = 0; i < N; i++) s.who[i] = n[k++];
}
const turn = (a) => a - 2 * PI * round(a / (2 * PI));
const OX = new Float32Array(N), OY = new Float32Array(N);
export function sync(s, n, mine) {
  for (let i = 0; i < N; i++) { OX[i] = s.px[i] + s.ox[i]; OY[i] = s.py[i] + s.oy[i]; }
  const m = mine >= 0 && s.phase === PHASE.LIVE && n[1] === PHASE.LIVE, x = s.px[mine], y = s.py[mine], vx = s.vx[mine], vy = s.vy[mine], hd = s.hd[mine], act = s.act[mine], at = s.at[mine], from = s.ball.from;
  unpack(s, n);
  if (m && hypot(x - s.px[mine], y - s.py[mine]) < 3 && s.act[mine] !== ACT.DOWN) {   // your own: where you have him, and slowly to the host's place
    s.px[mine] = x + (s.px[mine] - x) * 0.15; s.py[mine] = y + (s.py[mine] - y) * 0.15; s.vx[mine] = vx; s.vy[mine] = vy; s.hd[mine] = hd;
    if (at < 24 && act >= ACT.THROW && act <= ACT.DIVE && act !== ACT.CATCH && s.act[mine] !== act) {   // a press the host has not heard of yet
      s.act[mine] = act; s.at[mine] = at;
      if (act === ACT.THROW && s.ball.st === BALL.HELD && s.ball.i === mine) s.ball.from = from;
    }
  }
  for (let i = 0; i < N; i++) {
    const a = OX[i] - s.px[i], b = OY[i] - s.py[i], near = hypot(a, b) <= 6;
    s.ox[i] = near ? a : 0; s.oy[i] = near ? b : 0;
  }
}

// ---------------------------------------------------------------- what the computer players do. Each writes the velocity he wants into W
const W = { x: 0, y: 0 }, LV = [LEVEL[1], LEVEL[1]], SLOW = new Uint8Array(N), WX = new Float32Array(N), WY = new Float32Array(N), Q = { x: 0, y: 0 };
const pace = (s, i) => (teamOf(i) === s.off ? FAST : CHASE)[i % 7];
const own = (s, i) => (s.who[i] ? 1 : LV[teamOf(i)].v);   // the level slows computer players only
const top = (s, i) => pace(s, i)[s.en[i] > 5 ? 1 : 0] * own(s, i);
const jog = (s, i) => pace(s, i)[0] * own(s, i);
const gap = (s, i, j) => hypot(s.px[i] - s.px[j], s.py[i] - s.py[j]);
function go(s, i, x, y, v) {   // toward a point, and stop on it
  const dx = x - s.px[i], dy = y - s.py[i], r = hypot(dx, dy), k = r > 0.06 ? min(v, r * 4) / r : 0;
  W.x = dx * k; W.y = dy * k;
}
// Where the route of receiver k leads after `sec` seconds, into Q. It is a matter of the time alone: he runs after this point.
function along(s, i, sec) {
  const p = OFFENCE[s.play[0]], k = i % 7, r = p.routes[k], d = dir(s.off), v = FAST[k][1] * own(s, i);
  let far = sec < v / 11 ? 5.5 * sec * sec : v * (sec - v / 22), [u, w] = p.spots[k], du = 1, dw = 0;   // metres run by then, with the start from standing
  for (let j = 0; j < r.length; j++) {
    const [a, b] = r[j], l = hypot(a - u, b - w); du = (a - u) / l; dw = (b - w) / l;
    if (far < l) { u += du * far; w += dw * far; far = 0; break; }
    far -= l; u = a; w = b;
  }
  if (far > 0 && du > 0) { u += du * far * 0.6; w += dw * far * 0.6; }   // then on, slower. A route that ends toward the line ends there
  Q.x = clamp(s.los + d * u, 1.5 - END, END - 1.5); Q.y = clamp(s.by + d * s.side * w, -22.5, 22.5);
}
// Where receiver i will be in T seconds
function ahead(s, i, T) {
  if (s.who[i] || !OFFENCE[s.play[0]].routes[i % 7].length) { Q.x = s.px[i] + s.vx[i] * T; Q.y = s.py[i] + s.vy[i] * T; }
  else { along(s, i, s.tick / HZ); const x = s.px[i] - Q.x, y = s.py[i] - Q.y; along(s, i, s.tick / HZ + T); Q.x += x; Q.y += y; }
  Q.x = clamp(Q.x, 1 - END, END - 1); Q.y = clamp(Q.y, 1 - SIDE, SIDE - 1);
}
const L = { x: 0, y: 0, T: 0 };
function lead(s, i, wait) {   // where and when a pass that leaves the hand in `wait` s comes down at athlete i, into L
  const q = s.ball.i < 0 ? s.off * 7 : s.ball.i;
  let x = s.px[i], y = s.py[i];
  for (let n = 0; n < 3; n++) { L.T = max(0.45, hypot(x - s.px[q], y - s.py[q]) / 19); if (n < 2) { ahead(s, i, L.T + wait); x = Q.x; y = Q.y; } }
  L.x = x; L.y = y;
}
export function openness(s, k) {
  lead(s, s.off * 7 + k, ARM / HZ);
  let m = 99;
  for (let j = 7 - s.off * 7, e = j + 7; j < e; j++) if (!isDown(s, j)) m = min(m, hypot(s.px[j] + s.vx[j] * L.T * 0.6 - L.x, s.py[j] + s.vy[j] * L.T * 0.6 - L.y));
  return max(0, m - 3.5 * max(0, L.T - 0.3));   // they come closer while it flies
}
const freeAt = (s, j) => ((s.play[0] ? 2.2 : s.play[1] ? 1.5 : 0.8) + 1.6 * luck(s, 40 + j)) * HZ;   // until then the defender can be blocked
const isDown = (s, i) => s.act[i] === ACT.DOWN;

// Where athlete i meets athlete c if c keeps his way, into W as a velocity
function meet(s, i, c) {
  const rx = s.px[c] - s.px[i], ry = s.py[c] - s.py[i], vx = s.vx[c], vy = s.vy[c], v = top(s, i), a = vx * vx + vy * vy - v * v, b = rx * vx + ry * vy, q = rx * rx + ry * ry;
  let t = 2;
  const disc = b * b - a * q;
  if (abs(a) > 0.01 && disc >= 0) { const r = (-b - sqrt(disc)) / a; if (r > 0) t = min(r, 2); }
  go(s, i, rx + vx * t + s.px[i], clamp(ry + vy * t + s.py[i], -SIDE, SIDE), v);
  const w = hypot(W.x, W.y); if (w > 0.01) { W.x *= v / w; W.y *= v / w; }   // no slowing down before him
}
// The runner looks at nine ways within 70 degrees of the goal line and takes the best, his present one unless another is clearly better.
function carry(s, i) {
  const t = teamOf(i), d = dir(t), v = top(s, i), from = 7 - t * 7;
  let best = -1e9, bx = d, by = 0;
  for (let n = -4; n <= 4; n++) {
    const a = (n * 70 * PI) / 720, cx = d * cos(a), cy = sin(a), x = s.px[i] + cx * 4, y = s.py[i] + cy * 4;
    let near = 6;
    for (let j = from; j < from + 7; j++) if (!isDown(s, j)) {
      const jx = s.px[j] + s.vx[j] * 0.35, jy = s.py[j] + s.vy[j] * 0.35;
      if (d * (jx - s.px[i]) < -1.5) continue;   // behind him
      near = min(near, hypot(jx - x, jy - y) + (SLOW[j] ? 1.5 : 0), hypot(jx - (s.px[i] + x) / 2, jy - (s.py[i] + y) / 2) + (SLOW[j] ? 1.5 : 0));
    }
    let f = cos(a) * 4 + 1.3 * near - 4 * clamp((abs(y) - SIDE + 3) / 2, 0, 1);
    if (abs(turn(atan2(cy, cx) - s.hd[i])) < 0.16) f *= 1.15;
    if (f > best) { best = f; bx = cx; by = cy; }
  }
  W.x = bx * v; W.y = by * v;
}
function block(s, i, man, fast) {   // between his man and the ball
  const b = s.ball, dx = b.x - s.px[man], dy = b.y - s.py[man], r = hypot(dx, dy) || 1;
  go(s, i, s.px[man] + (dx / r) * 0.75 + s.vx[man] * 0.15, s.py[man] + (dy / r) * 0.75 + s.vy[man] * 0.15, (fast ? top(s, i) : jog(s, i)) * (s.tick < freeAt(s, man) ? 1 : 0.4));   // beaten: he only trots after him
}
// The nearest opponent who is up, within `far` of athlete i. ahead: only those on the goal side of athlete c
function nearest(s, i, far = 99, c = -1) {
  const from = teamOf(i) ? 0 : 7, d = dir(teamOf(i));
  let m = far, o = -1;
  for (let j = from; j < from + 7; j++) if (!isDown(s, j) && (c < 0 || d * (s.px[j] - s.px[c]) > -1)) { const g = gap(s, i, j); if (g < m) { m = g; o = j; } }
  return o;
}
function offence(s, i) {
  const k = i % 7, b = s.ball, p = OFFENCE[s.play[0]], q = s.off * 7, d = dir(s.off), opp = 7 - q;
  if (b.st === BALL.PASS) {
    if (i === b.i) { const left = max(0.12, (b.T - b.t) / HZ), x = b.x1 - s.px[i], y = b.y1 - s.py[i], r = hypot(x, y); go(s, i, b.x1, b.y1, min(top(s, i), r > 1 ? max(r / left, 4) : r / left)); return; }
    if (k === 0) return;
  } else if (b.i === i) {
    if (k || d * (s.px[i] - s.los) > 0) {
      if (p.run && k === 1 && d * (s.px[i] - s.los) < 0.8 && s.tick < 110) { along(s, i, s.tick / HZ + 0.3); go(s, i, Q.x, Q.y, top(s, i)); return; }
      carry(s, i);
    } else if (s.tick > 200 && luck(s, 7) < 0.3) carry(s, i);                    // nobody open: he runs for it
    else {                                                                        // back, and away from the nearest rusher
      const r = nearest(s, i, 4);
      go(s, i, s.los - d * 6.2, s.by + (r < 0 ? 0 : clamp(s.py[i] - s.py[r], -1, 1) * 2), jog(s, i) * 0.8);
    }
    return;
  } else if (k && b.st === BALL.HELD && (b.i !== q || d * (b.x - s.los) > 0) && !p.run) {   // a team-mate runs with it
    const j = nearest(s, i, 12, b.i);
    if (j >= 0) block(s, i, j, true); else go(s, i, b.x + d * 4, s.py[i], jog(s, i));
    return;
  }
  if (k === 0) return;
  const r = p.routes[k];
  if (r.length) {
    along(s, i, s.tick / HZ + 0.3);
    go(s, i, Q.x, Q.y, top(s, i));
  } else if (k === 1) {
    let j = nearest(s, i, 7); if (j < 0 || j % 7 > 3) j = opp + 1;   // stays home and takes who comes through
    block(s, i, j, false);
    if (d * (s.px[i] + W.x * 0.3 - s.los) > -1.2) W.x = 0;
  } else if (k < 4) {
    const man = opp + k - 2;
    block(s, i, s.tick < freeAt(s, man) ? man : max(opp, nearest(s, i, 9, b.i)), false);
  } else block(s, i, opp + (k === 5 ? 3 : k), true);
}
// Whom this defender runs after, or -1: he sees things late, each a little different
function chase(s, i, lv) {
  const k = i % 7, b = s.ball, p = OFFENCE[s.play[0]], q = s.off * 7, d = dir(s.off), t = s.tick / HZ, late = lv.read + (k === 4 || k === 6 ? 0.35 : k > 1 ? [0, 0, 0.3][s.play[1]] : 0) + 0.2 * luck(s, 60 + i);
  if (b.st !== BALL.HELD) return -1;
  if (b.i === q) {
    if (d * (s.px[q] - s.los) > -0.5) return q;
    const bite = s.play[1] === 0 ? 0.6 : -0.2;
    return p.fake && k > 1 && k !== 4 && k !== 6 && t > HAND / HZ + late && t < HAND / HZ + lv.read * 1.6 + bite ? q + 1 : -1;
  }
  if (p.run) return t > HAND / HZ + late ? b.i : -1;
  return s.act[b.i] === ACT.CATCH && s.at[b.i] < late * HZ && gap(s, i, b.i) > 3 ? -1 : b.i;
}
function pursue(s, i, c) {
  const d = dir(teamOf(c)), far = gap(s, i, c), from = teamOf(i) * 7, front = d * (s.px[i] - s.px[c]);
  if (far < 5 && front > 0.5) { go(s, i, s.px[c] + s.vx[c] * 0.2 + d * 0.5, s.py[c] + s.vy[c] * 0.3, top(s, i) * 0.8); return; }   // in front of him: careful, so as not to shoot past
  let deeper = 0;
  for (let j = from; j < from + 7; j++) if (j !== i && d * (s.px[j] - s.px[i]) > 0 && !isDown(s, j)) deeper++;
  if (deeper < 2 && far > 8 && front > 5) go(s, i, max(d * s.px[i], d * s.px[c] + 5) * d, s.py[c] + s.vy[c] * 0.5, jog(s, i));   // the last two keep him in front
  else meet(s, i, c);
}
// On the goal side of receiver r, g metres off, toward the middle by `inner`. He follows what r did `read` seconds ago.
function cover(s, i, r, g, inner, read) {
  const d = dir(s.off), x = s.px[r] - s.vx[r] * read * 0.6, y = s.py[r] - s.vy[r] * read * 0.6, front = d * (s.px[i] - s.px[r]);
  const keep = d * s.vx[r] > 3 ? clamp(front, g, 6) : g;   // does not run up to a man who comes at him
  W.x = (x + d * keep - s.px[i]) * 3 + s.vx[r] * 0.8; W.y = (y - sign(y - s.by || 1) * inner - s.py[i]) * 3 + s.vy[r] * 0.8;
  const v = top(s, i), w = hypot(W.x, W.y); if (w > v) { W.x *= v / w; W.y *= v / w; }
}
function defence(s, i) {
  const k = i % 7, b = s.ball, card = s.play[1], q = s.off * 7, d = dir(s.off), lv = LV[teamOf(i)], p = OFFENCE[s.play[0]], t = s.tick / HZ;
  if (b.st === BALL.PASS && b.t > lv.read * HZ) {
    const me = hypot(s.px[i] - b.x1, s.py[i] - b.y1);
    let nearer = 0;
    for (let j = 7 - q, e = j + 7; j < e; j++) if (j !== i && hypot(s.px[j] - b.x1, s.py[j] - b.y1) < me) nearer++;
    if (nearer < 2 || b.t > b.T * 0.6) { go(s, i, b.x1, b.y1, top(s, i)); return; }
  }
  const c = chase(s, i, lv);
  if (c >= 0) { pursue(s, i, c); return; }
  if (k < 2) { if (b.st === BALL.HELD) meet(s, i, b.i); else go(s, i, b.x, b.y, jog(s, i)); return; }
  if (k === 4 || k === 6) { const w = card === 2 ? lv.gap + 2 : card === 1 ? lv.gap * 0.5 : lv.gap; cover(s, i, q + k, w, card === 1 ? 0.9 : 0.4, lv.read); return; }
  if (k === 5) {
    let a = -1, e = -1;   // the deepest two
    for (const r of [q + 4, q + 5, q + 6, q + 1]) if (a < 0 || d * s.px[r] > d * s.px[a]) { e = a; a = r; } else if (e < 0 || d * s.px[r] > d * s.px[e]) e = r;
    const over = card === 2 ? 9 : card === 1 ? 6 : 4, slot = d * (s.px[q + 5] - s.los) > 8, m = slot ? q + 5 : a, o = m === a ? e : a, y = (s.py[m] + s.vy[m] * 0.3) * 0.7 + s.py[o] * 0.3;
    go(s, i, s.los + d * clamp(max(d * (s.px[a] - s.vx[a] * lv.read - s.los) + over, DEFENCE[card].spots[5][0]), 0, d * -s.los + END - 2), y * 0.85, top(s, i));
    return;
  }
  if (card === 0 && t < HAND / HZ + lv.read + (p.fake ? 0.5 : 0.1)) { go(s, i, s.los + d * (k === 2 ? 2.4 : 1.4), s.by + d * s.side * (k === 2 ? -0.6 : 3.8), jog(s, i)); return; }   // up to the line
  if (p.fake && t > 0.35) {   // the back goes out right, the slot comes across: 3 takes the back, 2 waits for the slot
    if (gap(s, i, q + (k === 3 ? 1 : 5)) < 5.5) cover(s, i, q + (k === 3 ? 1 : 5), lv.gap, -0.5, lv.read - 0.45);
    else go(s, i, s.los + d * (card === 2 ? 5.8 : 5), s.by + d * s.side * (k === 3 ? 7 : -3), jog(s, i));
    return;
  }
  if (k === 3) { cover(s, i, q + 5, lv.gap + (card === 2 ? 2 : 0), 0.7, lv.read); return; }
  const x = s.los + d * (card === 2 ? 7 : 5), y = s.by * 0.5;                                  // else the middle, and who comes into it
  let m = 8, a = -1;
  for (let r = q + 4; r < q + 7; r++) { const g = hypot(s.px[r] - x, s.py[r] - y); if (g < m) { m = g; a = r; } }
  if (a >= 0 && t > 0.8 && !p.run) cover(s, i, a, lv.gap, 0.6, lv.read); else go(s, i, x, y + clamp((s.py[q + 5] - y) * 0.25, -3, 3), jog(s, i));
}

// ---------------------------------------------------------------- moving
const still = { x: 0, y: 0, run: false };
const human = (s, i, inputs) => (s.who[i] ? inputs.get(s.who[i]) || still : null);
function steer(s, i, inputs) {
  W.x = W.y = 0;
  const b = s.ball, t = teamOf(i), h = human(s, i, inputs), c = b.st === BALL.HELD ? b.i : -1;
  if (h && (h.x || h.y)) {
    const r = max(1, hypot(h.x, h.y)), v = pace(s, i)[h.run && s.en[i] > 5 ? 1 : 0] * (t === s.off ? 1 : EAGER);
    W.x = (h.x / r) * v; W.y = (h.y / r) * v;
  } else if (h && c === i) {
    if (t !== s.off) carry(s, i); else if (i % 7 || dir(t) * (s.px[i] - s.los) > 0) offence(s, i);   // he finds his own way, but never sprints. The quarterback stands and looks
    const l = hypot(W.x, W.y), v = jog(s, i); if (l > v) { W.x *= v / l; W.y *= v / l; }
  } else if (c >= 0 && teamOf(c) !== s.off) {                                               // an interception: the sides have changed
    if (c === i) carry(s, i);
    else if (t !== s.off) { const j = nearest(s, i, 12); if (j >= 0) block(s, i, j, true); else go(s, i, b.x + dir(t) * 4, s.py[i], jog(s, i)); }
    else if (s.act[c] !== ACT.CATCH || s.at[c] > LV[t].read * HZ || gap(s, i, c) < 3) pursue(s, i, c);
  } else if (t === s.off) offence(s, i);
  else defence(s, i);
}
function advance(s, i, most) {   // change of speed, then the place
  let ax = W.x - s.vx[i], ay = W.y - s.vy[i];
  const a = hypot(ax, ay), m = (W.x * s.vx[i] + W.y * s.vy[i] < 0.5 * (s.vx[i] ** 2 + s.vy[i] ** 2) ? most * 1.27 : most) / HZ;
  if (a > m) { ax *= m / a; ay *= m / a; }
  s.vx[i] += ax; s.vy[i] += ay; s.px[i] = clamp(s.px[i] + s.vx[i] / HZ, -57, 57); s.py[i] = clamp(s.py[i] + s.vy[i] / HZ, -27, 27);
  if (s.vx[i] ** 2 + s.vy[i] ** 2 > 0.09) s.hd[i] = atan2(s.vy[i], s.vx[i]);
}
function does(s, i, act) { s.act[i] = act; s.at[i] = 0; }
function press(s, i, inputs) {   // sidestep, dive, throw
  const h = human(s, i, inputs), b = s.ball, a = s.act[i];
  if (!h || a === ACT.DOWN || a === ACT.DIVE || a === ACT.DODGE || a === ACT.THROW) return;
  const d = dir(s.off);
  if (b.st === BALL.HELD && b.i === i) {
    if (h.pass && i === s.off * 7 && d * (s.px[i] - s.los) <= 0) { const k = targets(s)[h.pass - 1]; if (k) { does(s, i, ACT.THROW); b.from = s.off * 7 + k; return; } }
    if (h.act) dodge(s, i, h.y);
  } else if (h.act && b.st !== BALL.PASS && teamOf(b.i) !== teamOf(i)) dive(s, i, b.i);
}
function dodge(s, i, y) {
  if (s.en[i] < 30) return;
  const j = nearest(s, i), w = abs(y) > 0.2 ? sign(y) : j >= 0 && s.py[j] > s.py[i] ? -1 : 1, d = dir(teamOf(i));
  s.en[i] -= 30; does(s, i, ACT.DODGE); s.vy[i] = w * 7; s.vx[i] = d * clamp(d * s.vx[i], 0, 2.5); s.hd[i] = atan2(s.vy[i], s.vx[i]);
}
function dive(s, i, c) {
  if (s.en[i] < 25) return;
  const near = c >= 0 && gap(s, i, c) < 3.5, x = near ? s.px[c] + s.vx[c] * 0.12 - s.px[i] : cos(s.hd[i]), y = near ? s.py[c] + s.vy[c] * 0.12 - s.py[i] : sin(s.hd[i]), r = hypot(x, y) || 1;
  s.en[i] -= 25; does(s, i, ACT.DIVE); s.vx[i] = (x / r) * 8.5; s.vy[i] = (y / r) * 8.5; s.hd[i] = atan2(y, x);
}
function moveAll(s, inputs) {
  const b = s.ball, c = b.st === BALL.HELD ? b.i : -1;
  for (let i = 0; i < N; i++) {
    const a = s.act[i];
    press(s, i, inputs);
    if (s.act[i] === ACT.DODGE || s.act[i] === ACT.DIVE) { W.x = s.vx[i]; W.y = s.vy[i]; } else if (a === ACT.DOWN) W.x = W.y = 0; else steer(s, i, inputs);
    const want = hypot(W.x, W.y), fast = want > pace(s, i)[0] * own(s, i) * 1.03;
    let k = SLOW[i] ? 0.25 : 1; if (i === c && s.grip) k *= 0.5; if (s.act[i] === ACT.THROW) k *= 0.35;
    WX[i] = W.x * k; WY[i] = W.y * k;
    if (s.act[i] !== ACT.DODGE && s.act[i] !== ACT.DIVE) s.en[i] = fast ? max(0, s.en[i] - 22 / HZ) : min(100, s.en[i] + 12 / HZ);
  }
  for (let i = 0; i < N; i++) { W.x = WX[i]; W.y = WY[i]; advance(s, i, isDown(s, i) ? 8 : 11); }   // all look first, then all move: else the visitors would see a tick further
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {   // nobody runs through anybody
    let x = s.px[j] - s.px[i], y = s.py[j] - s.py[i]; if (abs(x) > 0.9 || abs(y) > 0.9) continue;
    let r = hypot(x, y); if (r >= 0.9) continue;
    if (r < 0.01) { x = 0; y = r = 0.01; }
    if (isDown(s, i) || isDown(s, j)) continue;   // over a man on the ground
    const p = min(0.9 - r, 0.16) / r, w = teamOf(i) !== teamOf(j) || (i !== c && j !== c) ? 0.5 : i === c ? 0 : 1;   // his own men do not push the one with the ball
    s.px[i] -= x * p * w; s.py[i] -= y * p * w; s.px[j] += x * p * (1 - w); s.py[j] += y * p * (1 - w);
  }
}
// Who is being blocked now, and who looks like a blocker
function blocks(s) {
  SLOW.fill(0);
  const b = s.ball, q = s.off * 7, p = OFFENCE[s.play[0]], opp = 7 - q, c = b.st === BALL.HELD ? b.i : -1, ran = c >= 0 && c !== q, theirs = c >= 0 && teamOf(c) !== s.off;
  for (let i = q + 1; i < q + 7; i++) {
    const k = i % 7; let busy = false, m = 1.1, o = -1;
    if (i !== c && !theirs && b.st !== BALL.PASS && !isDown(s, i) && (p.run ? k > 1 : ran || k < 4 && !(k === 1 && p.routes[1].length))) for (let j = opp; j < opp + 7; j++)
      if (s.tick < freeAt(s, j) && !isDown(s, j)) { const g = gap(s, i, j); if (g < m) { m = g; o = j; } }   // one man each
    if (o >= 0) { SLOW[o] = 1; busy = true; }
    if (busy && s.act[i] === ACT.NONE) does(s, i, ACT.BLOCK); else if (!busy && s.act[i] === ACT.BLOCK && s.at[i] > 12) does(s, i, ACT.NONE);
  }
}
// Getting to a place between plays, through each other if need be. left: ticks until everybody must be there
function walk(s, i, x, y, left) {
  if (isDown(s, i)) W.x = W.y = 0; else go(s, i, x, y, clamp(hypot(x - s.px[i], y - s.py[i]) / max(0.25, left / HZ), 4.4, 12));
  advance(s, i, 16);
}
function walkAll(s, left) { for (let i = 0; i < N; i++) { const p = nowSpot(s, i); walk(s, i, p.x, p.y, left); } }

// ---------------------------------------------------------------- the ball
function put(s, x, y, z) { const b = s.ball; b.x = x; b.y = y; b.z = z; }
function lay(s, x, y) { const b = s.ball; b.st = BALL.GROUND; b.i = b.from = -1; b.T = b.t = 0; put(s, x, y, 0.15); }
function fly(s, st, x1, y1, z0, T) { const b = s.ball; b.st = st; b.x0 = b.x; b.y0 = b.y; b.z0 = z0; b.x1 = x1; b.y1 = y1; b.T = T; b.t = 0; b.z = z0; }
function flight(s) {   // one tick of it. At the end it waits there for the host's word
  const b = s.ball; if (b.t < b.T) b.t++;
  const u = b.t / b.T, T = b.T / HZ, kick = b.st === BALL.KICK, z1 = kick ? (punting(s) ? 0.15 : 5.2) : 1.3;
  put(s, b.x0 + (b.x1 - b.x0) * u, b.y0 + (b.y1 - b.y0) * u, b.z0 + (z1 - b.z0) * u + 4.905 * T * T * u * (1 - u));
}
function hand(s, i) {   // athlete i has it now, and a person of his team goes with it
  const b = s.ball, from = teamOf(i) * 7, old = b.st === BALL.HELD ? b.i : teamOf(i) === s.off ? s.off * 7 : -1;
  if (!s.who[i]) {
    let j = old >= 0 && teamOf(old) === teamOf(i) && s.who[old] ? old : -1;
    if (j < 0 && teamOf(i) !== s.off) for (let n = from, m = 99; n < from + 7; n++) if (s.who[n] && gap(s, n, i) < m) { m = gap(s, n, i); j = n; }
    if (j >= 0) { s.who[i] = s.who[j]; s.who[j] = 0; }
  }
  b.st = BALL.HELD; b.i = i; b.from = -1; b.T = b.t = 0; s.grip = 0; put(s, s.px[i], s.py[i], 1.1);
}
function release(s) {
  const b = s.ball, q = b.i, r = b.from, lv = LV[s.off], h = s.who[q] !== 0;
  if (r === q || r < 0) {   // thrown away over the sideline
    const y = sign(s.py[q] || 1) * (SIDE + 3), x = clamp(s.px[q] + dir(s.off) * 9, -END, END);
    b.i = -1; b.from = q; fly(s, BALL.PASS, x, y, 1.9, round(max(0.45, hypot(x - s.px[q], y - s.py[q]) / 19) * HZ));
    return;
  }
  const j = nearest(s, q);
  lead(s, r, 0);
  const err = (h ? 0.4 + (j >= 0 && gap(s, q, j) < 2.5 ? 0.5 : 0) : lv.err) * (0.4 + hypot(L.x - s.px[q], L.y - s.py[q]) / 22);
  b.i = r; b.from = q;
  fly(s, BALL.PASS, clamp(L.x + bell(s, 1) * 2 * err, 1 - END, END - 1), clamp(L.y + bell(s, 2) * 2 * err, 1 - SIDE, SIDE - 1), 1.9, round(L.T * HZ));
}
function land(s) {   // the pass comes down
  const b = s.ball, r = b.i, q = b.from, opp = 7 - s.off * 7, lv = LV[1 - s.off];
  let dD = 99, j = -1;
  for (let n = opp; n < opp + 7; n++) if (!isDown(s, n)) { const g = hypot(s.px[n] - b.x1, s.py[n] - b.y1); if (g < dD) { dD = g; j = n; } }
  const dR = r < 0 ? 99 : hypot(s.px[r] - b.x1, s.py[r] - b.y1);
  if (dR < 1.7 && !isDown(s, r) && rnd(s, 3) < 0.97 - 0.4 * max(0, dR - 0.5) - 0.25 * max(0, 1.9 - dD) - 0.008 * max(0, hypot(b.x1 - b.x0, b.y1 - b.y0) - 12)) { hand(s, r); does(s, r, ACT.CATCH); return; }
  if (r >= 0 && dD < 1.3 && rnd(s, 4) < 0.22 * lv.pick) { hand(s, j); does(s, j, ACT.CATCH); return; }
  lay(s, b.x1, b.y1);
  over(s, WHY.INCOMPLETE, r < 0 ? q : r, s.los, s.by);
}
// A defender in the way of the pass: for each the same luck all the way, so he has one try
function bats(s) {
  const b = s.ball, opp = 7 - s.off * 7, lv = LV[1 - s.off];
  if (b.z > 2.3 || hypot(b.x - b.x0, b.y - b.y0) < 2 || hypot(b.x - b.x1, b.y - b.y1) < 2.5) return;
  for (let j = opp; j < opp + 7; j++) {
    const l = luck(s, 80 + j);
    if (l > 0.25 * lv.pick || isDown(s, j) || SLOW[j] || hypot(s.px[j] - b.x, s.py[j] - b.y) > 0.7) continue;
    if (l < 0.05 * lv.pick) { hand(s, j); does(s, j, ACT.CATCH); } else { const r = b.i; lay(s, b.x, b.y); over(s, WHY.INCOMPLETE, r < 0 ? b.from : r, s.los, s.by); }
    return;
  }
}

// ---------------------------------------------------------------- rules. Only the host comes here
function enter(s, phase) { s.phase = phase; s.tick = 0; }
function over(s, why, i, x, y) {   // the play is dead at (x, y); i: whose play it was
  const t = i < 0 ? s.off : teamOf(i), d = dir(s.off), n = s.next, res = s.res, other = 1 - s.off;
  res.why = why; res.i = i; res.yd = clamp(round((d * (x - s.los)) / YD), -99, 99);
  s.by = clamp(y, -6, 6);
  const drive = (team, at) => { n.team = team; n.x = clamp(at, 1 - GOAL, GOAL - 1); n.kind = 2; }, own = (team, yd) => dir(team) * (yd * YD - GOAL), anew = (team) => { drive(team, own(team, 40)); s.by = 0; };
  if (why === WHY.TOUCHDOWN) { s.score[t] += 6; n.team = t; n.x = dir(t) * (GOAL - 3 * YD); n.kind = 1; s.by = 0; }
  else if (why === WHY.SAFETY) { s.score[other] += 2; anew(other); }
  else if (why === WHY.GOOD) { s.score[s.off] += s.down ? 3 : 1; anew(other); }
  else if (why === WHY.MISSED) { if (s.down) drive(other, dir(other) * max(dir(other) * s.los, 20 * YD - GOAL)); else anew(other); }
  else if (why === WHY.TOUCHBACK) { drive(other, own(other, 20)); s.by = 0; }
  else if (why === WHY.PUNT) drive(other, x);
  else if (why === WHY.INTERCEPTED) { if (dir(other) * x < -GOAL) { drive(other, own(other, 20)); s.by = 0; } else drive(other, x); }
  else if (s.down >= 4 && d * (x - s.ltg) < 0) { res.why = WHY.DOWNS; drive(other, x); }
  else { drive(s.off, x); n.kind = 0; if (d * (x - s.ltg) >= 0) n.x = d * max(d * n.x, d * s.ltg); }   // past the line to gain counts, also in the last metre, where drive() sets the ball back
  if (s.half === 3 && s.score[0] !== s.score[1]) n.kind = 4;
  else if (!s.clock && n.kind !== 1) timeUp(s);
  enter(s, PHASE.DEAD);
  const won = why === WHY.TOUCHDOWN || why === WHY.GOOD ? t : -1;
  for (let j = 0; j < N; j++) if (teamOf(j) === won) does(s, j, ACT.CHEER); else if (s.act[j] === ACT.BLOCK || s.act[j] === ACT.DODGE) does(s, j, ACT.NONE);
}
function timeUp(s) { s.next.kind = s.half === 1 || (s.half === 2 && s.score[0] === s.score[1]) ? 3 : 4; }
// The clock stands until the next snap: after a score, and in the last half minute after everything but a tackle
const LATE = 30 * HZ;
export const stands = (s) => { const { why } = s.res; return s.clock < LATE ? why !== WHY.TACKLE : why === WHY.NONE || why === WHY.TOUCHDOWN || why === WHY.SAFETY || why === WHY.GOOD || (why === WHY.MISSED && !s.down); };
// People take the places in the order of FIRST, and the list turns by one with each possession of their team. More than seven on a side: with
// every drive of either team those who wait come in, at most seven at a time.
// ponytail: with 14 on a side the two halves of it take turns, so one mostly attacks and the other mostly defends; swap them at half time if it matters
const turn7 = (s, t, drive = s.poss[0] + s.poss[1]) => { const n = s.men[t].length; return n > 7 ? (max(0, drive - 1) * min(7, n - 7)) % n : 0; };
function assign(s) {
  s.who.fill(0);
  for (let t = 0; t < 2; t++) {
    const m = s.men[t], list = t === s.off ? FIRST.off : FIRST.def, n = min(7, m.length), from = turn7(s, t), turns = max(0, s.poss[t] - 1);
    for (let j = 0; j < n; j++) s.who[t * 7 + list[j]] = m[(from + (j + turns) % n) % m.length];
  }
}
// How many drives somebody without an athlete still waits: 1 = he comes in with the next one
export function waits(s, code) {
  const t = s.men[0].includes(code) ? 0 : 1, n = s.men[t].length, at = s.men[t].indexOf(code), drive = s.poss[0] + s.poss[1];
  for (let k = 1; k < n; k++) if ((at - turn7(s, t, drive + k) + n) % n < 7) return k;
  return 1;
}
function next(s) {   // after DEAD, and after BREAK
  const n = s.next, d = dir(n.team);
  if (n.kind === 4) { enter(s, PHASE.END); for (let j = 0; j < N; j++) does(s, j, s.score[teamOf(j)] > s.score[1 - teamOf(j)] ? ACT.CHEER : ACT.NONE); return; }
  for (let i = 0; i < N; i++) if (!isDown(s, i)) does(s, i, ACT.NONE);
  s.grip = 0; s.count++;
  if (n.kind === 3) {
    s.half++; s.clock = s.half === 3 ? EXTRA : HALF; s.off = s.half === 2 ? 1 : luck(s, 9) < 0.5 ? 0 : 1;
    s.res.why = WHY.NONE; s.res.i = -1; s.res.yd = 0; s.down = 1; s.los = dir(s.off) * OPEN; s.ltg = s.los + dir(s.off) * 10 * YD; s.by = 0; s.side = 1;
    n.team = s.off; n.x = s.los; n.kind = 2; s.play[0] = s.play[1] = -1; lay(s, s.los, 0); enter(s, PHASE.BREAK);
    return;
  }
  if (n.kind === 1) { s.off = n.team; s.down = 0; s.los = s.ltg = n.x; s.play[0] = 4; s.play[1] = -1; }
  else {
    const first = n.kind === 2 || d * (n.x - s.ltg) > -0.02;
    if (n.kind === 2) { s.off = n.team; s.poss[s.off]++; }
    s.down = first ? 1 : s.down + 1; s.los = n.x; s.play[0] = s.play[1] = -1;
    if (first) s.ltg = d * min(GOAL, d * n.x + 10 * YD);
  }
  s.side = sideOf(s.off, s.by);
  assign(s); lay(s, s.los, s.by);
  if (n.kind === 1) kickOff(s); else enter(s, PHASE.PICK);
}
function kickOff(s) { enter(s, PHASE.KICK); const d = dir(s.off); if (punting(s)) { put(s, s.los - d * 10.7, s.by, 1); s.ball.st = BALL.HELD; s.ball.i = s.off * 7; } else lay(s, s.los - d * 7 * YD, s.by); }
function callOffence(s) {
  const d = dir(s.off), go1 = d * (s.ltg - s.los) / YD, goal = toGoal(s), need = s.score[1 - s.off] - s.score[s.off];
  if (s.down === 4) {
    const late = need > 0 && s.half > 1 && s.clock < 30 * HZ;
    if (!(late && (goal > RANGE || need > 3)) && !(go1 <= 2 && d * s.los > 0 && goal > RANGE)) return 4;
  } else if (goal <= RANGE && s.clock < 8 * HZ && (s.half === 1 || (need >= 0 && need <= 3))) return 4;   // the last seconds
  const w = go1 >= 8 ? [17, 31, 32, 20] : go1 <= 3 ? [45, 25, 13, 17] : [32, 28, 23, 17];
  let r = luck(s, 11) * 100, k = 0; while (k < 3 && (r -= w[k]) >= 0) k++;
  return k;
}
// The defence remembers the last two cards of each team (past: two digits to the base 5, 0 = none): who repeats himself is found out.
const same = (s) => { const p = s.past[s.off], c = s.play[0] + 1; return (p % 5 === c) + (((p / 5) | 0) === c); };
const callDefence = (s) => (s.play[0] >= 0 && s.play[0] < 4 && luck(s, 12) < LV[1 - s.off].guess + LV[1 - s.off].learn * same(s) ? BEATS[s.play[0]] : (luck(s, 13) * 3) | 0);
function pick(s, inputs) {
  const a = caller(s, s.off), b = caller(s, 1 - s.off), d = 1 - s.off, ia = inputs.get(a), ib = inputs.get(b);
  if (a && ia?.pick && (ia.pick < 5 || mayKick(s))) s.play[0] = ia.pick - 1;
  if (b && ib?.pick && ib.pick < 4) s.play[1] = ib.pick - 1;
  const last = s.tick >= 8 * HZ;
  if (s.play[0] < 0 && (last || (!a && s.tick > 60))) s.play[0] = callOffence(s);
  if (s.play[0] === 4 && s.tick >= 60) { s.play[1] = -1; kickOff(s); return; }
  if (s.play[0] >= 0 && s.play[1] < 0 && (last || !b)) s.play[1] = s.who[d * 7 + 3] ? (luck(s, 13) * 3) | 0 : callDefence(s);
  if (s.play[0] < 0 || s.play[0] > 3 || s.play[1] < 0 || s.tick < 90) return;
  if (s.tick < 200) for (let i = 0; i < N; i++) { const p = nowSpot(s, i); if (hypot(p.x - s.px[i], p.y - s.py[i]) > 0.4) return; }
  enter(s, PHASE.SET); s.past[s.off] = (s.past[s.off] % 5) * 5 + s.play[0] + 1;
  for (let i = 0; i < N; i++) { stand(s, i); s.hd[i] = teamOf(i) ? PI : 0; s.en[i] = 100; const k = i % 7; does(s, i, (teamOf(i) === s.off ? k === 2 || k === 3 : k < 2) ? ACT.STANCE : ACT.NONE); }
}
// The computer quarterback. Looks every sixth tick.
function look(s) {
  const b = s.ball, q = b.i, lv = LV[s.off], p = OFFENCE[s.play[0]], t = s.tick / HZ, d = dir(s.off);
  if (s.tick % 6 || s.who[q] || q !== s.off * 7 || s.act[q] === ACT.THROW || !p.targets.length || d * (s.px[q] - s.los) > 0 || t < lv.first + (s.play[0] === 2 ? 0.5 + luck(s, 5) : 0.4 * luck(s, 5))) return;
  const j = nearest(s, q, 2), hurry = j >= 0 && !SLOW[j] && gap(s, q, j) < 1.6;
  let best = 0, to = -1;
  for (const k of p.targets) {
    let g = openness(s, k); if (s.play[0] === 2 && d * (L.x - s.los) > 14) g *= 1.2;
    g *= 0.6 + 0.8 * luck(s, 100 + k);   // he does not always see the best one
    if (k < 4 || d * (L.x - s.los) > 0.5) if (g > best) { best = g; to = s.off * 7 + k; }
  }
  if (best > lv.least * (hurry ? 0.75 : 1)) b.from = to;
  else if ((hurry && luck(s, 6) < 0.6) || (t > 4 && luck(s, 7) >= 0.3)) b.from = q;
  else return;
  does(s, q, ACT.THROW);
}
function judge(s, inputs) {   // catches, tackles, ends
  const b = s.ball;
  if (b.st === BALL.PASS) { if (b.t >= b.T) land(s); else bats(s); if (s.phase !== PHASE.LIVE || b.st === BALL.PASS) return; }
  if (b.st !== BALL.HELD) return;
  const c = b.i, t = teamOf(c), d = dir(t), x = s.px[c], y = s.py[c], mine = t === s.off, opp = 7 - t * 7, lv = LV[1 - t];
  if (d * x >= GOAL) { over(s, WHY.TOUCHDOWN, c, x, y); return; }
  if (abs(y) > SIDE || abs(x) > END) { over(s, !mine ? WHY.INTERCEPTED : d * x < -GOAL ? WHY.SAFETY : WHY.OUT, c, x, y); return; }
  let held = 0, touch = false;
  for (let j = opp; j < opp + 7; j++) {
    const g = gap(s, j, c), a = s.act[j];
    const me = s.who[j] !== 0;   // a person's tackle counts for more, or chasing would be worth no more than leaving the stick alone
    if (g > 2.3) continue;
    const front = (x - s.px[j]) * cos(s.hd[j]) + (y - s.py[j]) * sin(s.hd[j]) > 0;
    if (a === ACT.DIVE) { if (g < (me ? REACH : 1.5) && front && s.act[c] !== ACT.DODGE) { s.grip += me ? 14 : 12; does(s, j, ACT.DOWN); held++; } }
    else if (a === ACT.DOWN ? s.at[j] < 12 && g < 1.5 : g < 1.05 && (!SLOW[j] || luck(s, 90 + j) < 0.5)) { touch = true; if (!SLOW[j] || s.tick % 3 === 0) held += me ? 2 : 1; }   // some get a hand on him past their blocker: that slows him
    else if (!s.who[j] && g < 1.4 && a !== ACT.DOWN && !SLOW[j] && s.en[j] >= 25 && hypot(s.vx[c], s.vy[c]) > 4.5 && front && rnd(s, 20 + j) < 0.12) dive(s, j, c);
    if (!s.who[c] && front && s.en[c] >= 30 && a !== ACT.DOWN && !SLOW[j] && (c % 7 || !mine || d * (x - s.los) > 0) && s.act[c] === ACT.NONE && !s.grip && rnd(s, 40 + j) < 0.05) dodge(s, c, 0);
  }
  if (s.act[c] !== ACT.DODGE) { if (held) s.grip += held; else if (s.grip && !touch && s.tick % 2) s.grip--; }
  if (s.grip >= 14 || s.tick > 14.5 * HZ) {
    s.grip = min(14, s.grip); does(s, c, ACT.DOWN);
    over(s, !mine ? WHY.INTERCEPTED : d * x < -GOAL ? WHY.SAFETY : WHY.TACKLE, c, x, y);
    return;
  }
  if (mine) { if (s.act[c] === ACT.THROW && s.at[c] >= ARM) release(s); else if (s.act[c] !== ACT.THROW) { b.from = -1; look(s); } }
}
function swap(s, inputs) {   // Q: the nearest computer team-mate to the ball. Of itself when a pass is caught far from you
  const b = s.ball, caught = b.st === BALL.HELD && s.act[b.i] === ACT.CATCH && s.at[b.i] === 1;
  for (let i = 0; i < N; i++) {
    const h = human(s, i, inputs); if (!(h?.swap || (h && caught && gap(s, i, b.i) > FARSWAP)) || (b.st === BALL.HELD ? teamOf(b.i) : s.off) === teamOf(i)) continue;
    h.swap = 0;
    let m = 99, o = -1;
    for (let j = teamOf(i) * 7, e = j + 7; j < e; j++) if (!s.who[j] && !isDown(s, j)) { const g = hypot(s.px[j] - b.x, s.py[j] - b.y); if (g < m) { m = g; o = j; } }
    if (o >= 0) { s.who[o] = s.who[i]; s.who[i] = 0; }
  }
}
function kick(s, inputs) {
  const q = s.off * 7, h = human(s, q, inputs), d = dir(s.off), punt = punting(s), b = s.ball;
  if (s.tick < AIM) return;
  if (punt) {
    if (s.tick < AIM + 20 && !h?.act) return;
    const x = s.los + d * (38 + 6 * rnd(s, 1)) * YD, y = clamp(s.by + (rnd(s, 2) - 0.5) * 14, -20, 20);
    lay(s, b.x, b.y); fly(s, BALL.KICK, clamp(x, 1 - END, END - 1), y, 1, 132); b.from = q;
  } else {
    const tick = h?.act > 1 && s.tick - h.act >= 0 && s.tick - h.act <= 30 ? max(AIM, h.act) : s.tick;
    let a;
    if (h) { if (!h.act && s.tick < 360) return; a = swing(tick); } else { if (s.tick < 110 + 60 * luck(s, 14)) return; a = (bell(s, 1) * 2 * LV[s.off].kick * PI) / 180; }
    a += atan2(-b.y, d * END - b.x);
    const r = (d * END + d * 4 - b.x) / cos(a);   // to four metres behind the posts
    fly(s, BALL.KICK, b.x + r * cos(a), clamp(b.y + r * sin(a), -60, 60), 0.15, 84); b.from = q;
  }
  does(s, q, ACT.KICK); enter(s, PHASE.FLY);
  if (!punt) for (let i = 0; i < N; i++) if (teamOf(i) === s.off ? i % 7 > 1 : i % 7 < 4) does(s, i, ACT.BLOCK);
}
function landed(s) {   // the kick has come down
  const b = s.ball, d = dir(s.off), q = b.from;
  if (punting(s)) {
    const deep = d * b.x1 >= GOAL, x = b.x1, y = b.y1; lay(s, x, y); over(s, deep ? WHY.TOUCHBACK : WHY.PUNT, q, x, y);
  } else {
    const y = b.y0 + ((b.y1 - b.y0) * (d * END - b.x0)) / (b.x1 - b.x0), yd = round(abs(d * END - b.x0) / YD);
    lay(s, b.x1, b.y1); over(s, abs(y) < posts.half - 0.1 ? WHY.GOOD : WHY.MISSED, q, s.los, s.by); s.res.yd = yd;
  }
}

// ---------------------------------------------------------------- one tick. boss: this browser decides (catches, tackles, ends of plays, kicks, score)
export function step(s, inputs, boss = true) {
  const b = s.ball, phase = s.phase;
  for (let i = 0; i < N; i++) {
    s.ox[i] *= 0.9; s.oy[i] *= 0.9; if (s.at[i] < 32000) s.at[i]++;
    if (s.who[i] && !s.men[teamOf(i)].includes(s.who[i])) s.who[i] = 0;   // gone
    const l = LAST_OF[s.act[i]]; if (l && s.at[i] >= l) does(s, i, s.act[i] === ACT.DIVE ? ACT.DOWN : ACT.NONE);
  }
  const m = [0, 0]; for (let i = 0; i < N; i++) if (s.who[i]) m[teamOf(i)] = 1;
  LV[0] = LEVEL[m[0] && !m[1] ? 1 : s.level]; LV[1] = LEVEL[m[1] && !m[0] ? 1 : s.level];
  if (s.clock && (phase === PHASE.LIVE || ((phase === PHASE.PICK || phase === PHASE.SET || phase === PHASE.DEAD) && !stands(s)))) s.clock--;

  if (phase === PHASE.PICK) {
    walkAll(s, 100 - s.tick);
    if (boss) { if (!s.clock && !stands(s)) { timeUp(s); next(s); } else pick(s, inputs); }
  } else if (phase === PHASE.SET) {
    const h = human(s, s.off * 7, inputs);
    if (boss && s.tick >= 36 && (h ? h.act || s.tick >= 5 * HZ : s.tick >= 40 + 35 * luck(s, 15))) { enter(s, PHASE.LIVE); for (let i = 0; i < N; i++) does(s, i, ACT.NONE); fly(s, BALL.GROUND, 0, 0, 0.15, 0); clear(inputs); return; }
  } else if (phase === PHASE.LIVE) {
    const q = s.off * 7, p = OFFENCE[s.play[0]];
    SLOW.fill(0); blocks(s); if (boss) swap(s, inputs);
    moveAll(s, inputs);
    if (b.st === BALL.PASS) flight(s);
    else if (b.st === BALL.GROUND) { const u = min(1, s.tick / SNAP); put(s, s.los + (s.px[q] - s.los) * u, s.by + (s.py[q] - s.by) * u, 0.15 + u + 0.6 * u * (1 - u)); if (u === 1) hand(s, q); }
    else if (p.run && s.tick === HAND && b.i === q && s.act[q] === ACT.NONE && gap(s, q, q + 1) < 3.2) hand(s, q + 1);
    if (b.st === BALL.HELD) put(s, s.px[b.i], s.py[b.i], 1.1);
    if (boss) { judge(s, inputs); if (s.phase !== phase) { clear(inputs); return; } }
  } else if (phase === PHASE.DEAD) {
    const n = s.next, last = s.res.why === WHY.TOUCHDOWN || s.res.why === WHY.GOOD || s.res.why === WHY.SAFETY ? 192 : 120, c = b.st === BALL.HELD ? b.i : -1;
    for (let i = 0; i < N; i++) {
      if (s.tick < 50 + (i * 7) % 20 || n.kind > 2) { W.x = W.y = 0; advance(s, i, 6); continue; }
      const p = spot(i, n.team, n.x, s.by, n.kind === 1 ? 4 : -1, -1, false); walk(s, i, p.x, p.y, last - s.tick + 75);
    }
    if (c >= 0 && s.tick > 45) lay(s, b.x, b.y);
    if (boss && s.tick >= last) { next(s); clear(inputs); return; }
  } else if (phase === PHASE.KICK) {
    walkAll(s, AIM - 8 - s.tick);
    if (b.st === BALL.HELD) put(s, s.px[b.i] + 0.3 * dir(s.off), s.py[b.i], 1);
    if (boss) { kick(s, inputs); if (s.phase !== phase) { clear(inputs); return; } }
  } else if (phase === PHASE.FLY) {
    const q = s.off * 7, d = dir(s.off), punt = punting(s);
    for (let i = 0; i < N; i++) {
      if (punt && i !== q) go(s, i, b.x1 + d * (teamOf(i) === s.off ? -3 : 2) * (i % 7 - 2), s.py[i] * 0.6 + b.y1 * 0.4, jog(s, i));
      else if (i === q && s.tick < 14) { W.x = d * 4; W.y = punt ? 0 : (b.y0 - s.py[q]) * 3; }
      else if (!punt && teamOf(i) !== s.off && i % 7 < 4 && s.tick < 50) { W.x = d * (s.los - s.px[i]) < -0.22 ? -d * 1.6 : 0; W.y = 0; }   // the rushers push against the line
      else W.x = W.y = 0;
      advance(s, i, 11);
    }
    if (punt || s.tick >= 10) flight(s);
    if (boss && b.t >= b.T) { landed(s); clear(inputs); return; }
  } else if (phase === PHASE.BREAK) {
    walkAll(s, 150 - s.tick);
    if (boss && s.tick >= 4 * HZ) { next(s); clear(inputs); return; }
  } else for (let i = 0; i < N; i++) { W.x = W.y = 0; advance(s, i, 8); }
  if (s.tick < 32000) s.tick++;
  clear(inputs);
}
const LAST_OF = []; for (const k in LAST) LAST_OF[ACT[k]] = LAST[k];
function clear(inputs) { for (const i of inputs.values()) i.act = i.pass = i.swap = i.pick = 0; }
