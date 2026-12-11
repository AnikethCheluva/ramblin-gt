// Baseball at Russ Chandler Stadium: the match as numbers. No three.js, no ctx, no Date, no Math.random, so the same seed and the same
// inputs give the same match, and test/baseball_sim.test.js runs it in node. baseball_game.js steps it 60 times a second,
// baseball_stage.js draws it through manAt, ballAt and landing.
// In a party every browser runs all of it and is put right by the host's pack(s). Any of them may have to go on as the host from one
// packet, so nothing is remembered outside it: chance is a hash of seed and pitch number, and a play is worked out from the
// numbers of the hit (playOf), the same in each browser.
// Field frame: metres from the back point of home plate, x along the left foul line, y along the right one, z up. Heading 0 = +x, 45 deg
// centre field. Plate plane: u metres toward first base, v over the ground. Team 0 is at home and bats in the second half of an inning.
// Left out on purpose: steals, bunts, double plays, errors, hit batters, substitutions.
export const HZ = 60, N = 13, REL = 54, INNINGS = 2, OUTS = 2, MERCY = 7;
export const PHASE = { PICK: 0, WIND: 1, PITCH: 2, PLAY: 3, DEAD: 4, BREAK: 5, END: 6 };
export const WHY = { NONE: 0, BALL: 1, STRIKE: 2, MISS: 3, FOUL: 4, WALK: 5, KOUT: 6, FLY: 7, GROUND: 8, HIT1: 9, HIT2: 10, HIT3: 11, HOMER: 12 };
export const ACT = { STAND: 0, READY: 1, HOLD: 2, WIND: 3, CROUCH: 4, STANCE: 5, SWING: 6, RUN: 7, CATCH: 8, THROW: 9, DIVE: 10, CHEER: 11, SAD: 12, LEAD: 13 };
export const ZONE = { u: 0.216, lo: 0.48, hi: 1.07 };
// The walls round the field (russ_chandler.js, test/baseball_sim.test.js compares them). The sides from 3 to 6 are the outfield's, 2.44 m high.
export const WALL = [[-18.1, -0.22], [-0.09, -17.54], [12.66, -10.71], [96.52, -8.76], [106.02, 46.23], [104.04, 57.73], [75.64, 89.53], [-0.04, 102.6]];
export const PITCHES = [   // speed in mph, how far it bends on its way in inches: toward first base, up. From the physics of spin, the curve and the slider a little stronger than real
  { name: 'Fastball', mph: 90, bend: [-9, 17], say: 'Fast and straight' }, { name: 'Changeup', mph: 82, bend: [-8, 10], say: 'Looks fast, comes late' },
  { name: 'Curveball', mph: 76, bend: [15, -9], say: 'Slow, drops down' }, { name: 'Slider', mph: 83, bend: [11, 6], say: 'Slips away sideways' }];

// ---------------------------------------------------------------- numbers to tune, by level
const LEVEL = [   // slow: the pitch is shown this much slower. w ms the swing may be off, r m the bat may be off. v of the fielders (m/s). zone: strikes of the computer's pitcher. its batter: t ms, a m of error, hits at strikes, at balls
  { slow: 0.55, w: 62, r: 0.125, v: 5.6, zone: 0.66, t: 60, a: 0.075, hot: 0.76, cold: 0.4 },
  { slow: 0.7, w: 50, r: 0.105, v: 6.15, zone: 0.6, t: 48, a: 0.06, hot: 0.78, cold: 0.34 },
  { slow: 0.85, w: 40, r: 0.088, v: 6.7, zone: 0.54, t: 38, a: 0.048, hot: 0.8, cold: 0.28 },
];
/** How far off a swing may be and still meet the ball well: w ms, r metres. */
export const tolerance = (level) => LEVEL[level];
const REACT = 0.6, REACH = 0.9, DIVE = 3.4, DIVE_T = 36, SOON = 8, BASE = 27.432, RUNS = [0.35, 4.35, 8.2, 11.9, 15.6], TROT = [0.35, 5, 9.4, 13.8, 18.2], LEADS = 3;
const LAST = [0, 50, 50, 50, 34, 90, 90, 80, 80, 80, 90, 90, 150];   // ticks of the pause, by WHY
const BREAK = 190, THROW_IN = 7 * HZ, GLOVE = 8, LATE = 54;   // ticks: between the halves; the pitcher's time; to the glove; a swing from far away may come this late
const START = [[13.04, 13.04], [-1, -1], [3, 28.8], [19.9, 35.9], [29.2, 22.8], [27.4, 9.4], [81.8, 26.6], [68.6, 68.6], [26.6, 81.8]];
export const BASES = [[0, 0], [0, BASE], [BASE, BASE], [BASE, 0], [0, 0]];
const NUMBERS = [[21, 8, 34, 4, 2, 13, 25, 7, 18], [33, 12, 44, 6, 1, 15, 27, 5, 22]];   // by place in the field and in the batting order

const { min, max, abs, round, floor, sin, cos, sqrt, atan2, hypot, PI } = Math, D = PI / 180, MPH = 0.44704, FT = 0.3048, G = 9.80665, R2 = Math.SQRT1_2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mm = (v) => round(v * 1000) / 1000;
function hash(a, b, c) {   // 0 to 1
  let h = Math.imul(a + 1, 0x9e3779b1); h ^= h >>> 15;
  for (const v of [b, c]) { h = Math.imul(h ^ v, 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16; }
  return (h >>> 0) / 4294967296;
}
const luck = (s, a) => hash(s.seed, s.pitch.n, a), bell = (s, a) => (luck(s, a) + luck(s, a + 100) + luck(s, a + 200) - 1.5) * 2;   // the same until the next pitch; bell: about normal, standard deviation 1
// A person is a number in here, the same one in every browser of the party.
// ponytail: two people of a match share one in 0.3% of rounds and then bat together; an agreed list if it matters (as football)
export function codeOf(id, round) {
  let h = 0x811c9dc5;
  for (const c of `${id}:${round}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  return 1 + ((h >>> 0) % 32766);
}

// ---------------------------------------------------------------- the state
/** men: the people of each side in their order (baseball_game.js, twice a second); an empty side is the computer's. lag: ticks the wind-up is
 *  longer here, so that the swing of somebody far away has come when the ball is at the plate. f: the part of the next tick. */
export function create({ seed = 1, level = 1 } = {}) {
  return {
    seed: seed & 0xffffff, level: clamp(level | 0, 0, 2), phase: PHASE.BREAK, tick: 0, f: 0, lag: 0, men: [[], []],
    inning: 1, half: 0, off: 1, outs: 0, balls: 1, strikes: 1, on: [0, 9, 0], was: [0, 9, 0], order: [0, 0], score: [0, 0], hits: [0, 0], runs: [[0, 0, 0], [0, 0, 0]], who: [0, 0],
    pitch: { n: 0, type: 0, u: 0, v: 0.8, T: 60, mph: 90, last: 0 }, swing: { set: 0, on: 0, dt: 0, u: 0, v: 0, t: 0, hit: 0 }, hit: { mph: 0, up: 0, side: 0, d: 0, dive: 0 },
    count: 0, res: { why: 0, runs: 0, feet: 0 }, cheer: 0, play: null, later: null, ahead: 0,
  };
}
/** Whose turn it is: [pitcher, batter], 0 the computer. With every new batter the next one of each side. */
export function turns(s) { const k = s.order[s.off], of = (m) => (m.length ? m[k % m.length] : 0); return [of(s.men[1 - s.off]), of(s.men[s.off])]; }
/** How many batters until `code` has his turn (0: now), -1 if he is not in. */
export function waits(s, code) { for (const m of s.men) { const i = m.indexOf(code); if (i >= 0) return (((i - s.order[s.off]) % m.length) + m.length) % m.length; } return -1; }
export const inZone = (u, v) => abs(u) < ZONE.u + 0.037 && v > ZONE.lo - 0.037 && v < ZONE.hi + 0.037;   // a ball that touches it is a strike
/** Point (u) of the plate plane `d` metres in front of the back point of home plate. */
export const plateXY = (u, d = 0.22) => [(d - u) * R2, (d + u) * R2];

// ---------------------------------------------------------------- the pitch
const GIFT = 12, FROM = { u: -0.55, v: 1.85, d: 16.8 };   // where it leaves the hand
/** The ball `t` ticks after it left the hand, into o { u, v, d }: both ends are fixed, it bends between them. */
export function pitchAt(s, t, o = {}) {
  const p = s.pitch, k = clamp(t / p.T, 0, 1.2), [bu, bv] = PITCHES[p.type].bend, q = k * (1 - k) * 0.0254, T = 16.6 / (p.mph * MPH * 0.955);
  o.u = FROM.u + (p.u - FROM.u) * k - bu * q; o.v = max(0.04, FROM.v + (p.v - FROM.v) * k + 0.5 * G * T * T * k * (1 - k) - bv * q); o.d = FROM.d - (FROM.d - 0.22) * k * (1.045 - 0.045 * k);
  return o;
}
/** The pitcher lets go of a ball toward (u, v). off: how far from the middle he stopped the marker, 0 to 1. */
export function throwPitch(s, type, u, v, off) {
  if (s.phase !== PHASE.PICK) return false;
  const p = s.pitch, e = clamp((off - 0.16) / 0.84, 0, 1);   // a bad stop: slower and toward the middle of the box, a gift to the batter
  p.last = p.mph; p.type = type; p.u = mm(clamp(u * (1 - 0.8 * e), -0.9, 0.9)); p.v = mm(clamp(v + (0.775 - v) * 0.8 * e, 0.1, 1.8));
  p.mph = round(PITCHES[type].mph - GIFT * e + (luck(s, 2) - 0.5) * 3);
  p.T = round((16.6 / (p.mph * MPH * 0.955) / LEVEL[s.level].slow) * HZ);
  Object.assign(s.swing, { set: 0, on: 0, dt: 0, u: 0, v: 0, t: 0, hit: 0 });
  s.phase = PHASE.WIND; s.tick = 0;
  return true;
}
function computerPitch(s) {
  const r = luck(s, 3), was = s.pitch.type, pick = (r) => (r < 0.45 ? 0 : r < 0.65 ? 1 : r < 0.82 ? 2 : 3);
  let type = pick(r); if (type === was) type = pick(luck(s, 4));
  let u = (luck(s, 5) - 0.5) * 0.4, v = 0.52 + luck(s, 6) * 0.51;
  if (luck(s, 7) > LEVEL[s.level].zone + (s.balls === 3 ? 0.15 : 0)) { const k = 0.07 + 0.17 * luck(s, 8), side = luck(s, 9); if (side < 0.3) u = -ZONE.u - k; else if (side < 0.65) u = ZONE.u + k; else if (side < 0.9) v = ZONE.lo - k; else v = ZONE.hi + k; }
  throwPitch(s, type, u, v, 0);
}

// ---------------------------------------------------------------- the swing
/** What the one who bats did: swung dt ms after the ball was at the plate (before: negative) with the bat at (u, v), or let it go by (on 0). */
export function answer(s, n, on, dt = 0, u = 0, v = 0) {
  if (s.pitch.n !== n || s.phase > PHASE.PITCH || s.phase === PHASE.PICK || s.swing.set) return false;
  Object.assign(s.swing, { set: 1, on: on ? 1 : 0, dt: round(dt), u: mm(u), v: mm(v), t: 0, hit: 0 });
  return true;
}
function computerSwing(s) {   // decided as the ball leaves the hand
  const L = LEVEL[s.level], p = s.pitch, out = hypot(max(0, abs(p.u) - ZONE.u), max(0, ZONE.lo - p.v, p.v - ZONE.hi)), strike = inZone(p.u, p.v);
  if (luck(s, 10) > (strike ? L.hot + (s.strikes === 2 ? 0.14 : 0) : L.cold * 1.5 * max(0, 1 - out / 0.3))) { answer(s, p.n, 0); return; }
  const edge = max(abs(p.u) / ZONE.u, abs(p.v - 0.775) / 0.295), a = L.a * (0.8 + 0.35 * min(1.3, edge)) * (p.type > 1 ? 1.12 : 1);   // near the corners, and what bends: harder to hit
  const gift = clamp((PITCHES[p.type].mph - 1.5 - p.mph) / GIFT, 0, 1), k = 1 - 0.6 * gift;   // thrown badly: he sees it well
  const fooled = p.last ? clamp((p.mph - p.last) * 2.2, -30, 20) : 0;   // slower than the one before: he is too early
  answer(s, p.n, 1, (bell(s, 11) * L.t + fooled) * k, p.u + bell(s, 12) * a * 1.1 * k, p.v + bell(s, 13) * a * k);
}
/** Where the bat meets the ball. dx, dy: how far the ball was from the middle of the bat, t: ms late. -> null for a miss, or { mph, up, side } */
export function meet(level, t, dx, dy, mph) {
  const { w, r } = LEVEL[level], y = dy / r, x = dx / (2.2 * r), z = t / (1.7 * w);
  if (abs(y) > 1 || abs(x) > 1 || abs(z) > 1) return null;
  const q = 1 - 0.3 * y * y - 0.15 * x * x - 0.5 * abs(z) ** 1.5;   // the better the timing and the aim, the harder the ball goes
  return { mph: q * (0.2 * 0.92 * mph + 1.2 * 70), up: 18 + 41 * y, side: 45 + (45 * t) / w };
}
function swung(s) {
  const p = s.pitch, w = s.swing, h = meet(s.level, w.dt, p.u - w.u, p.v - w.v, p.mph);
  if (!h) { w.hit = 2; return; }
  w.hit = 1;
  // hit on time it goes left or right of the man in centre field, not to him
  Object.assign(s.hit, { mph: round((h.mph + (luck(s, 20) - 0.5) * 5) * 10) / 10, up: round(clamp(h.up + (luck(s, 21) - 0.5) * 7, -40, 70) * 10) / 10, side: round(clamp(h.side + (luck(s, 22) - 0.5) * 9 + (luck(s, 23) < 0.5 ? -13 : 13) * max(0, 1 - abs(w.dt) / LEVEL[s.level].w), -60, 150) * 10) / 10,
    d: mm(clamp(pitchAt(s, p.T + (w.dt * HZ) / 1000).d, -0.5, 2.5)), dive: 0 });
  s.phase = PHASE.PLAY; s.tick = 0;
}

// ---------------------------------------------------------------- the ball off the bat. Forces: Nathan 2017 (baseball.physics.illinois.edu), eq. 1, 2, 10, 11
const BR = (9.125 * 0.0254) / (2 * PI), K = (0.5 * 1.17 * PI * BR * BR) / (5.125 * 0.0283495), MOST = 15 * HZ;
/** Its whole way: p x y z for each tick, n ticks; land { t, x, y, feet } first on the ground, over: the tick it goes over the wall, or -1. */
export function fly({ mph, up, side, d }, u, v) {
  const F = { p: new Float32Array(MOST * 3), n: 0, land: null, over: -1 }, [x0, y0] = plateXY(u, d), V = mph * MPH, rpm = clamp(60 * up + 500, -1500, 3200), cd = K * (0.297 + (0.0292 * abs(rpm)) / 1000), spin = (BR * abs(rpm) * 2 * PI) / 60, fair = side >= 0 && side <= 90, h = 1 / (HZ * 4);
  let x = x0, y = y0, z = max(v, 0.1), vx = V * cos(up * D) * cos(side * D), vy = V * cos(up * D) * sin(side * D), vz = V * sin(up * D), roll = false;
  const A = [0, 0, 0], acc = (a, b, c) => {
    const s = hypot(a, b, c) || 1e-6, f = hypot(a, b) || 1e-6, S = spin / s, l = F.land ? 0 : ((K * 1.12 * S) / (0.583 + 2.333 * S)) * s * Math.sign(rpm);
    A[0] = -cd * s * a - (l * a * c) / f; A[1] = -cd * s * b - (l * b * c) / f; A[2] = -cd * s * c + l * f - G;
  };
  for (let n = 0; n < MOST; n++) {
    F.p[n * 3] = x; F.p[n * 3 + 1] = y; F.p[n * 3 + 2] = z; F.n = n + 1;
    if ((roll && hypot(vx, vy) < 0.1) || (F.over >= 0 && z < -2)) break;
    for (let i = 0; i < 4; i++) {
      const a = x, b = y;
      if (roll) { const s = hypot(vx, vy), k = max(0, s - 3.2 * h) / (s || 1); vx *= k; vy *= k; x += vx * h; y += vy * h; } else {
        acc(vx, vy, vz); acc(vx + (A[0] * h) / 2, vy + (A[1] * h) / 2, vz + (A[2] * h) / 2);
        x += vx * h; y += vy * h; z += vz * h; vx += A[0] * h; vy += A[1] * h; vz += A[2] * h;
        if (z < BR && vz < 0 && F.over < 0) {
          F.land ||= { t: n, x, y, feet: round(hypot(x, y) / FT) };
          z = BR; vz *= -0.42; vx *= 0.72; vy *= 0.72;
          if (vz < 1.1) { vz = 0; roll = true; }
        }
      }
      if (F.over < 0) for (let k = 0; k < WALL.length; k++) {
        const [px, py] = WALL[k], [qx, qy] = WALL[(k + 1) % WALL.length], ex = qx - px, ey = qy - py, o = (a - px) * ey - (b - py) * ex, c = (x - px) * ey - (y - py) * ex;
        if (o * c > 0 || o === c) continue;
        const t = ((x - px) * ex + (y - py) * ey) / (ex * ex + ey * ey);
        if (t < -0.02 || t > 1.02) continue;   // a little over the corners, too
        if (fair && k > 2 && k < 7 && z > 2.44 && !F.land) { F.over = n; break; }
        const l = hypot(ex, ey), nx = ey / l, ny = -ex / l, w = vx * nx + vy * ny;   // back from the wall
        vx = (vx - 1.3 * w * nx) * 0.8; vy = (vy - 1.3 * w * ny) * 0.8; x = a; y = b;
        break;
      }
    }
  }
  if (F.over >= 0) F.land = { t: F.n - 1, x, y, feet: round((hypot(x, y) / FT) / 5) * 5 };
  return F;
}

// ---------------------------------------------------------------- the play: who gets the ball, where he throws it, who runs how far
const dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1]), W = [0, 0, 0, 0];   // x y, velocity
function wayAt(w, t) {   // w: t x y, t x y, ...
  let k = 3; while (k < w.length && w[k] <= t) k += 3;
  if (k >= w.length) { W[0] = w[k - 2]; W[1] = w[k - 1]; W[2] = W[3] = 0; return W; }
  const l = w[k] - w[k - 3] || 1, f = clamp((t - w[k - 3]) / l, 0, 1), x = w[k + 1] - w[k - 2], y = w[k + 2] - w[k - 1];
  W[0] = w[k - 2] + x * f; W[1] = w[k - 1] + y * f; W[2] = t < w[k - 3] ? 0 : x / l; W[3] = t < w[k - 3] ? 0 : y / l;
  return W;
}
function goes(w, t, x, y, v, by = 0) {   // from where he is at t to (x, y) at v m/s, there at `by` at the latest
  const q = wayAt(w, t), a = q[0], b = q[1]; let k = 0;
  while (k < w.length && w[k] < t) k += 3;
  w.length = k; w.push(t, a, b);
  const T = t + dist([a, b], [x, y]) / v;
  w.push(max(t + 0.01, by ? min(T, by) : T), x, y);
}
/** The first man who can have the ball, at tick >= from: { i, t, air }. at: where they stand then. far: how much longer his arm is (a dive). */
function first(F, v, at, from, react, far, until) {
  for (let t = max(from, 12); t < until; t++) {
    if (F.over >= 0 && t >= F.over) return null;
    const x = F.p[t * 3], y = F.p[t * 3 + 1];
    if (F.p[t * 3 + 2] > 2.5) continue;
    const air = !F.land || t < F.land.t;
    for (let i = 0; i < 9; i++) if (hypot(x - at[i][0], y - at[i][1]) <= REACH + far + v * max(0, (t - from) / HZ - react) && (i || x + y > 24) && (i !== 1 || !air || t > 40)) return { i, t, air };
  }
  return null;
}
const throwTime = (p, b, dove) => { const d = dist(p, BASES[b]); return (dove ? 1.35 : 0.95) + d / 32 + max(0, d - 55) / 40; };   // from far out it goes over a second man
function outcome(F, got, dove) {   // -> WHY
  if (F.over >= 0 && !got) return WHY.HOMER;
  if (got.air) return WHY.FLY;
  const p = [F.p[got.t * 3], F.p[got.t * 3 + 1]], t = got.t / HZ;
  return t + throwTime(p, 1, dove) < RUNS[1] ? WHY.GROUND : t + throwTime(p, 2, dove) < RUNS[2] ? WHY.HIT1 : t + throwTime(p, 3, dove) < RUNS[3] ? WHY.HIT2 : WHY.HIT3;
}
function build(s) {
  const h = s.hit, F = fly(h, s.pitch.u, s.pitch.v), v = LEVEL[s.level].v, P = { F, why: WHY.FOUL, end: 57, runs: 0, on: s.was, got: null, dove: false, throw: null, home: 0, way: [], window: null };
  for (let i = 0; i < 9; i++) P.way.push([0, ...START[i]]);
  const [bx, by] = plateXY(-0.75, 0.15); P.way.push([0, bx, by]);
  for (let b = 1; b < 4; b++) P.way.push([0, ...lead(b)]);
  if (h.side < 0 || h.side > 90) return P;
  P.got = first(F, v, START, 0, REACT, 0, F.n) || (F.over >= 0 ? null : { i: 6 + [0, 1, 2].reduce((m, k) => (hypot(F.p[F.n * 3 - 3] - START[6 + k][0], F.p[F.n * 3 - 2] - START[6 + k][1]) < hypot(F.p[F.n * 3 - 3] - START[6 + m][0], F.p[F.n * 3 - 2] - START[6 + m][1]) ? k : m), 0), t: F.n - 1, air: false });
  arrange(s, P, 0);
  if (h.dive) { const g = lunge(s, P, h.dive); if (g) { P.got = g; P.dove = true; arrange(s, P, h.dive / HZ); } }
  return P;
}
function lead(b) { const p = BASES[b], q = BASES[b + 1], k = LEADS / BASE; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }
/** Everybody's way from second t0 on, now that it is known who gets the ball. */
function arrange(s, P, t0) {
  const { F, got } = P, v = LEVEL[s.level].v, why = P.why = outcome(F, got, P.dove), n = why === WHY.HOMER ? 4 : why > WHY.GROUND ? why - WHY.GROUND : 0, more = s.outs + 1 < OUTS, free = max(t0, REACT);
  const at = got ? [F.p[got.t * 3], F.p[got.t * 3 + 1]] : [F.land.x, F.land.y], T = got ? got.t / HZ : F.over / HZ;
  P.throw = null;
  // runners: as far as the batter; on a ground out those he pushes on; on a high ball that is caught far out the one on third
  const on = [0, 0, 0], was = s.was, push = [0, was[0], was[0] && was[1], was[0] && was[1] && was[2]], deep = hypot(...at) > 50;
  P.runs = 0;
  let home = 0;
  for (let b = 3; b > 0; b--) {
    if (!was[b - 1]) continue;
    const w = P.way[9 + b], k = n || (why === WHY.GROUND && more && push[b] ? 1 : why === WHY.FLY && more && b === 3 && deep ? 1 : 0), to = min(4, b + k);
    let t = max(t0, why === WHY.FLY ? 0.5 : 0.1);
    if (n && n < 4 && to === 4) t = max(t, T + 1.9 - (BASE * (4 - b) - LEADS) / 7.5);   // who can score waits until the ball is down for sure: he comes home when the camera is there
    if (why === WHY.FLY || !k) { goes(w, t, ...BASES[b], 5); t = max(T, w[w.length - 3]); }
    for (let j = b + 1; j <= to; j++) { if (dist(wayAt(w, t), BASES[j]) > 0.1) goes(w, t, ...BASES[j], why === WHY.HOMER ? 6.2 : 7.5); t = w[w.length - 3]; }
    if (to === 4) { P.runs++; home = max(home, t); goes(w, t, 1.5, -3.5 - b, 3.5); } else if (k || !n) on[to - 1] = was[b - 1];
  }
  const me = P.way[9], R = why === WHY.HOMER ? TROT : RUNS;
  for (let j = 1; j <= max(1, n); j++) if (R[j] > t0) goes(me, max(t0, R[j - 1]), ...BASES[j], 0.1, R[j]);
  if (n === 4) P.runs++; else if (n) on[n - 1] = 1 + (s.order[s.off] % 9); else goes(me, RUNS[1], -0.5, BASE + 5, 6);
  P.on = on; P.home = home;
  if (!got) { P.end = round(max(F.land.t / HZ, T + 1.6) * HZ) + 30; for (const i of [6, 7, 8]) if (dist(START[i], at) < 60) { const q = [START[i][0] + (at[0] - START[i][0]) * 0.5, START[i][1] + (at[1] - START[i][1]) * 0.5]; goes(P.way[i], free, ...q, v * 0.8); } return; }
  // the man who gets it, the one he throws to, and those who run along
  goes(P.way[got.i], P.dove ? t0 : min(REACT, T - dist(START[got.i], at) / v), ...at, v, T);
  const b = why === WHY.FLY ? 0 : why === WHY.GROUND ? 1 : max(2, n), to = b === 1 ? (got.i === 2 ? 0 : 2) : b === 2 ? (got.i === 3 || (s.hit.side > 45 && got.i !== 4) ? 4 : 3) : got.i === 5 ? 4 : 5;   // on a hit ahead of the batter or, when he is there, after him
  if (b) {
    const t = T + throwTime(at, b, P.dove), from = t - dist(at, BASES[b]) / 32, [x, y] = BASES[b], k = n ? 1.3 / dist(at, BASES[b]) : 0, there = [x + (at[0] - x) * k, y + (at[1] - y) * k];   // on a hit beside the base: a runner stands on it
    goes(P.way[to], max(t0, 0.35), ...there, 6.8, max(t, t0 + 0.2));
    P.throw = { from, t, to, x: at[0], y: at[1], there };
    P.end = round((n ? max(R[n] + 0.4, T + 0.6, home + 0.3) : t + 0.35) * HZ);   // over when the runners are there: the last throw may still be on its way
  } else P.end = round(max(T + 0.9, home + 0.2) * HZ);
  for (const i of [6, 7, 8]) if (i !== got.i) { const d = dist(START[i], at); if (d < 70) goes(P.way[i], free, at[0] + ((START[i][0] - at[0]) * 8) / d, at[1] + ((START[i][1] - at[1]) * 8) / d, v * 0.75); }
}
/** What to show of the play: 'ball'; once somebody has it 'home', if runs come in, then 'base', the one the batter reached; after a home run him on his 'trot'. */
export function scene(s) {
  const P = playOf(s), T = playTime(s);
  if (P.why === WHY.HOMER) return T > P.F.over / HZ + 1.3 ? 'trot' : 'ball';
  if (P.why === WHY.FOUL || P.why === WHY.GROUND || T < P.got.t / HZ + 0.4 || (P.why === WHY.FLY && !P.home)) return 'ball';
  return P.why === WHY.FLY || T < P.home + 0.4 ? 'home' : 'base';
}
/** The play that is on, or was just now. Worked out once, from the numbers of the hit. */
export function playOf(s) {
  const h = s.hit, key = `${s.pitch.n} ${h.mph} ${h.up} ${h.side} ${h.dive} ${s.was} ${s.pitch.u}`;
  if (s.play?.key !== key) { s.play = build(s); s.play.key = key; }
  return s.play;
}
function lunge(s, P, t) {   // who reaches the ball with a dive at tick t
  const at = []; for (let i = 0; i < 9; i++) { const q = wayAt(P.way[i], t / HZ); at.push([q[0], q[1]]); }
  return first(P.F, LEVEL[s.level].v, at, t, 0, DIVE, min(P.F.n, t + DIVE_T, P.got ? P.got.t : 1e9));
}
const helps = (s, P, t) => { if (P.dove) return false; const g = lunge(s, P, t); return !!g && outcome(P.F, g, true) < P.why; };
/** When a press of the fielding side would make this hit an out, or a shorter one: [first tick, last tick], or null. */
export function diveWindow(s) {
  if (s.phase !== PHASE.PLAY) return null;
  const P = playOf(s);
  if (P.window) return P.window.length ? P.window : null;
  P.window = [];
  if (P.why > WHY.GROUND) for (let t = SOON; t < min(P.F.n, P.got?.t ?? P.F.over); t++) if (helps(s, P, t)) { P.window = [t, t]; while (helps(s, P, P.window[1] + 1)) P.window[1]++; break; }
  return P.window.length ? P.window : null;
}
/** Somebody in the field pressed at tick t. True if he gets it. */
export function dive(s, n, t) {
  if (s.phase !== PHASE.PLAY || s.pitch.n !== n || s.hit.dive || t < SOON || t > s.tick + 30 || !helps(s, playOf(s), t)) return false;
  s.hit.dive = t;
  return true;
}

// ---------------------------------------------------------------- the rules
function happens(s, why, runs = 0, feet = 0) {
  s.res.why = why; s.res.runs = runs; s.res.feet = feet; s.count++;
  s.score[s.off] = min(99, s.score[s.off] + runs); const r = s.runs[s.off]; r[s.inning - 1] = min(99, r[s.inning - 1] + runs);
  if (why > WHY.FOUL) { s.order[s.off]++; s.balls = s.strikes = 1; }   // the next one bats
  s.phase = PHASE.DEAD; s.tick = 0;
}
function called(s) {   // the ball is in the catcher's glove
  const strike = s.swing.on || inZone(s.pitch.u, s.pitch.v);
  if (strike) { if (++s.strikes > 2) { s.outs++; happens(s, WHY.KOUT); } else happens(s, s.swing.on ? WHY.MISS : WHY.STRIKE); return; }
  if (++s.balls < 4) { happens(s, WHY.BALL); return; }
  const on = s.on, me = 1 + (s.order[s.off] % 9); let runs = 0;
  if (on[0]) { if (on[1]) { if (on[2]) runs = 1; on[2] = on[1]; } on[1] = on[0]; }
  on[0] = me;
  happens(s, WHY.WALK, runs);
}
function settle(s) {
  const P = playOf(s);
  if (P.why === WHY.FOUL) { if (s.strikes < 2) s.strikes++; happens(s, WHY.FOUL); return; }
  if (P.why < WHY.HIT1) s.outs++; else s.hits[s.off] = min(99, s.hits[s.off] + 1);
  s.on = [...P.on];
  happens(s, P.why, P.runs, P.F.land ? P.F.land.feet : 0);
}
function next(s) {   // after the pause
  const [a, b] = s.score, last = s.inning >= INNINGS;
  const over = () => { s.phase = PHASE.END; s.tick = 0; if (a !== b) { s.half = a > b ? 0 : 1; s.off = 1 - s.half; } };   // the winners stand in the field
  if (s.half && last && a > b) { over(); return; }   // home is ahead: over at once
  if (s.outs < OUTS && s.runs[s.off][s.inning - 1] < MERCY) { pick(s); return; }
  if ((!s.half && last && a > b) || (s.half && last && (a !== b || s.inning > INNINGS))) { over(); return; }
  if (s.half) s.inning++;
  s.half = 1 - s.half; s.off = s.half ? 0 : 1; s.outs = 0; s.balls = s.strikes = 1;
  s.on = [0, 1 + ((s.order[s.off] + 8) % 9), 0]; s.was = [...s.on];   // he who batted before the first one starts on second
  s.phase = PHASE.BREAK; s.tick = 0;
}
function pick(s) { s.phase = PHASE.PICK; s.tick = 0; s.pitch.n++; s.was = [...s.on]; s.swing.set = s.swing.on = 0; s.hit.dive = 0; s.who = turns(s); }
/** One tick. boss: this browser decides for those who say nothing. */
export function step(s, boss = true) {
  const p = s.pitch, w = s.swing;
  s.tick++;
  if (w.hit && w.t < 250) w.t++;
  if (s.later && (order(s) >= order(s.later.s) || s.later.age++ > 45)) { const l = s.later.s; s.later = null; adopt(s, l, order(s) === order(l)); }
  switch (s.phase) {
    case PHASE.BREAK: if (s.tick >= BREAK) pick(s); break;
    case PHASE.PICK: {
      if (boss) { const t = turns(s); for (const i of [0, 1]) if (!s.who[i] || !s.men[i ? s.off : 1 - s.off].includes(s.who[i])) s.who[i] = t[i]; }   // he left, or the first one came
      const fresh = s.balls === 1 && s.strikes === 1;
      if (!s.who[0]) { if (boss && s.tick >= (s.who[1] ? (fresh ? 110 : 75) : 55)) computerPitch(s); } else if (boss && s.tick >= THROW_IN) throwPitch(s, floor(luck(s, 30) * 4), (luck(s, 31) - 0.5) * 0.3, 0.6 + 0.35 * luck(s, 32), 0.5);
      break;
    }
    case PHASE.WIND: if (s.tick >= REL + s.lag) { s.phase = PHASE.PITCH; s.tick = 0; if (!s.who[1]) computerSwing(s); } break;
    case PHASE.PITCH:
      if (w.set && w.on && !w.hit && s.tick >= p.T + (w.dt * HZ) / 1000) { swung(s); break; }
      if (s.tick >= p.T + GLOVE && ((w.set && (!w.on || w.hit)) || (boss && s.tick > p.T + GLOVE + LATE))) called(s);
      break;
    case PHASE.PLAY: if (s.tick >= playOf(s).end) settle(s); break;
    case PHASE.DEAD: if (s.tick >= LAST[s.res.why]) next(s); break;
  }
}
/** Alone: on with it, the ball is gone. */
export function skip(s) { if (s.phase === PHASE.PLAY && playOf(s).why === WHY.HOMER && s.tick > 90) s.tick = max(s.tick, playOf(s).end - 1); else if (s.phase === PHASE.DEAD || s.phase === PHASE.BREAK) s.tick += 1000; }

// ---------------------------------------------------------------- the packet: whole numbers of 16 bits
export const STATE = 3002, INPUT = 3001;
const T10 = (v) => round(v * 10), TH = (v) => round(v * 1000);
export function pack(s) {
  const p = s.pitch, w = s.swing, h = s.hit, r = s.res;
  return [STATE, s.phase, min(s.tick, 32000), s.level, s.seed & 4095, s.seed >> 12, s.inning, s.half, s.outs, s.balls, s.strikes, ...s.on, ...s.was, ...s.order, ...s.score, ...s.hits, ...s.runs[0], ...s.runs[1], ...s.who,
    p.n, p.type, TH(p.u), TH(p.v), p.T, p.mph, p.last, w.set, w.on, w.dt, TH(w.u), TH(w.v), w.t, w.hit, T10(h.mph), T10(h.up), T10(h.side), TH(h.d), h.dive, s.count, r.why, r.runs, r.feet, s.cheer];
}
const Q = [0, 99], O = [0, 9], RANGE = [[STATE, STATE], [0, 6], [0, 32000], [0, 2], [0, 4095], [0, 4095], [1, 3], [0, 1], [0, OUTS], [0, 4], [0, 3], O, O, O, O, O, O, [0, 999], [0, 999], Q, Q, Q, Q, Q, Q, Q, Q, Q, Q, [0, 32767], [0, 32767],
  [0, 9999], [0, 3], [-900, 900], [100, 1800], [20, 90], [60, 99], [0, 99], [0, 1], [0, 1], [-400, 400], [-2000, 2000], [-2000, 3000], [0, 255], [0, 2], [0, 1200], [-400, 700], [-600, 1500], [-500, 2500], [0, 900], [0, 30000], [0, 12], [0, 4], [0, 999], [0, 99]];
export const check = (n) => Array.isArray(n) && n.length === RANGE.length && n.every((v, i) => Number.isInteger(v) && v >= RANGE[i][0] && v <= RANGE[i][1]);
export function unpack(s, n) {
  const p = s.pitch, w = s.swing, h = s.hit, r = s.res; let k = 1;
  s.phase = n[k++]; s.tick = n[k++]; s.level = n[k++]; s.seed = n[k++] + n[k++] * 4096; s.inning = n[k++]; s.half = n[k++]; s.off = s.half ? 0 : 1; s.outs = n[k++]; s.balls = n[k++]; s.strikes = n[k++];
  for (const a of [s.on, s.was]) for (let i = 0; i < 3; i++) a[i] = n[k++];
  for (const a of [s.order, s.score, s.hits]) { a[0] = n[k++]; a[1] = n[k++]; }
  for (const a of s.runs) for (let i = 0; i < 3; i++) a[i] = n[k++];
  s.who[0] = n[k++]; s.who[1] = n[k++];
  p.n = n[k++]; p.type = n[k++]; p.u = n[k++] / 1000; p.v = n[k++] / 1000; p.T = n[k++]; p.mph = n[k++]; p.last = n[k++];
  w.set = n[k++]; w.on = n[k++]; w.dt = n[k++]; w.u = n[k++] / 1000; w.v = n[k++] / 1000; w.t = n[k++]; w.hit = n[k++];
  h.mph = n[k++] / 10; h.up = n[k++] / 10; h.side = n[k++] / 10; h.d = n[k++] / 1000; h.dive = n[k++];
  s.count = n[k++]; r.why = n[k++]; r.runs = n[k++]; r.feet = n[k++]; s.cheer = n[k++];
}
const order = (s) => s.pitch.n * 8 + s.phase;
const scratch = create();
function adopt(s, o, same) {   // what o says. same: both are in the same phase, so the clock goes on as it was
  const tick = s.tick, w = { ...s.swing }, dive = s.hit.dive, keep = same && abs(tick - o.tick) < 45;
  unpack(s, pack(o));
  if (!keep) return;
  s.tick = tick;
  if (w.set && !s.swing.set) Object.assign(s.swing, w); else s.swing.t = max(w.t, s.swing.hit === w.hit ? 0 : s.swing.t);
  if (dive && s.phase === PHASE.PLAY) s.hit.dive ||= dive;
}
/** The host's state, for the one who is not the host. Each browser goes on by its own clock: what is ahead of it waits a moment, what is behind it is old. */
export function hear(s, n) {
  unpack(scratch, n);
  const o = scratch, d = order(o) - order(s);
  s.cheer = o.cheer;
  if (d < 0 && s.ahead++ < 6) return;   // a swing or a pitch from here that he has not heard of yet
  s.ahead = 0;
  if (d > 0 && o.pitch.n === s.pitch.n && s.phase >= PHASE.WIND && d <= 2) {
    if (o.swing.set && !s.swing.set) Object.assign(s.swing, o.swing, { t: 0, hit: 0 });   // how it ended: this browser sees it when its ball is there
    const c = create(); unpack(c, n); s.later = { s: c, age: s.later?.age || 0 };
    return;
  }
  s.later = null;
  adopt(s, o, !d);
}

// ---------------------------------------------------------------- for the picture: where everybody is
const played = (s) => s.phase === PHASE.PLAY || (s.phase === PHASE.DEAD && (s.res.why === WHY.FOUL || s.res.why > WHY.KOUT));
/** Seconds since the bat met the ball, -1 without a play. */
export const playTime = (s) => (played(s) ? (s.tick + s.f + (s.phase === PHASE.DEAD ? playOf(s).end : 0)) / HZ : -1);
export const numberOf = (s, i) => (i < 9 ? NUMBERS[1 - s.off][i] : NUMBERS[s.off][(i === 9 ? (s.phase === PHASE.DEAD && s.res.why > WHY.FOUL ? s.order[s.off] + 8 : s.order[s.off]) : max(0, (s.was[i - 10] || 1) - 1)) % 9]);
/** Man i: 0 pitcher 1 catcher 2 first 3 second 4 short 5 third 6 left 7 centre 8 right, 9 the batter, 10 11 12 who was on first, second, third. */
export function manAt(s, i, o = {}) {
  const ph = s.phase, t = (s.tick + s.f) / HZ, P = played(s) ? playOf(s) : null, T = playTime(s), swing = s.swing;
  o.on = i < 10 || !!s.was[i - 10]; o.v = 0; o.act = ACT.STAND; o.t = t;
  const way = P && P.why !== WHY.FOUL ? P.way[i] : null, at = i < 9 ? START[i] : i === 9 ? plateXY(-0.75, 0.15) : lead(i - 9);
  o.x = at[0]; o.y = at[1]; o.h = i === 9 ? 135 * D : atan2(-o.y, -o.x);
  if (i === 1) o.h = 45 * D;
  if (ph === PHASE.BREAK || ph === PHASE.END) {
    o.on = i < 9;
    if (ph === PHASE.END && s.score[0] !== s.score[1]) {   // the winners run together on the mound
      const a = i * 40 * D, x = 13 + 1.9 * cos(a), y = 13 + 1.9 * sin(a), d = hypot(x - o.x, y - o.y), k = min(1, (6.5 * t) / d);
      o.h = k < 1 ? atan2(y - o.y, x - o.x) : a + PI; o.x += (x - o.x) * k; o.y += (y - o.y) * k; o.v = k < 1 ? 6.5 : 0; o.act = k < 1 ? ACT.RUN : ACT.CHEER;
    }
    return o;
  }
  if (way) {
    const q = wayAt(way, T); o.x = q[0]; o.y = q[1]; o.v = hypot(q[2], q[3]);
    const g = P.got, th = P.throw, B = min(P.F.n - 1, floor(T * HZ)) * 3, face = (x, y) => atan2(y - o.y, x - o.x);
    o.t = T;
    if (o.v > 0.3) { o.act = ACT.RUN; o.h = atan2(q[3], q[2]); } else if (i < 9) { o.act = ACT.READY; o.h = face(P.F.p[B], P.F.p[B + 1]); }
    if (i === g?.i) {
      const c = g.t / HZ;
      if (P.dove && T > s.hit.dive / HZ && T < c + 0.5) { o.act = ACT.DIVE; o.t = T - s.hit.dive / HZ; if (T > c) o.h = face(P.F.p[0], P.F.p[1]); } else if (th && T > th.from - 0.25) { if (T < th.from + 0.6) { o.act = ACT.THROW; o.t = T - th.from + 0.25; } o.h = face(...th.there); } else if (T > c - 0.5) { o.act = T < c + 0.35 ? ACT.CATCH : ACT.STAND; o.t = T - c + 0.5; if (T > c) o.h = th ? face(...th.there) : face(0, 0); }
    } else if (th && i === th.to && T > th.t - 0.5) { o.act = o.v > 0.3 ? ACT.RUN : T < th.t + 0.4 ? ACT.CATCH : ACT.STAND; o.t = T - th.t + 0.5; o.h = face(th.x, th.y); } else if (i === 9 && T < 0.35) { o.act = ACT.SWING; o.h = 135 * D; } else if (i > 9 && o.v <= 0.3) { o.act = ACT.STAND; o.h = 45 * D + PI; }
    if (i === 9 && (P.why === WHY.HOMER ? T > P.F.over / HZ : P.why > WHY.GROUND && T > 1 && o.v <= 0.3)) o.act = ACT.CHEER;   // over the wall, or safe on his base
    return o;
  }
  if (i === 0) { o.act = ph === PHASE.WIND || ph === PHASE.PITCH || (ph === PHASE.DEAD && t < 0.4) ? ACT.WIND : ACT.HOLD; o.t = ph === PHASE.WIND ? max(0, (s.tick + s.f - s.lag) / HZ) : ph === PHASE.PITCH ? REL / HZ + t : 3 + t; } else if (i === 1) o.act = ACT.CROUCH; else if (i < 9) o.act = ph === PHASE.PICK ? ACT.STAND : ACT.READY; else if (i === 9) {
    o.act = swing.hit && (ph === PHASE.PITCH || ph === PHASE.DEAD || ph === PHASE.PLAY) ? ACT.SWING : ACT.STANCE; if (swing.hit) o.t = (swing.t + s.f) / HZ;
    if (ph === PHASE.DEAD && t > 0.7) { if (s.res.why === WHY.KOUT) o.act = ACT.SAD; else if (s.res.why === WHY.WALK) { o.act = ACT.RUN; o.v = 3; o.x -= 0.2 * (t - 0.7); o.y += 3 * (t - 0.7); o.h = 90 * D; } }
  } else o.act = ACT.LEAD;
  return o;
}
const Z = {};
/** The ball: i >= 0 in the hand of that man, else at x y z. */
export function ballAt(s, o = {}) {
  const ph = s.phase, t = s.tick + s.f;
  o.i = -1;
  if (ph === PHASE.PITCH) { if (t > s.pitch.T + GLOVE - 2) { o.i = 1; return o; } pitchAt(s, t, Z); [o.x, o.y] = plateXY(Z.u, Z.d); o.z = Z.v; return o; }
  if (!played(s)) { o.i = ph === PHASE.DEAD ? 1 : 0; return o; }
  const P = playOf(s), T = playTime(s), { got: g, throw: th, F } = P;
  if (g && T >= g.t / HZ) {
    if (!th || T < th.from) { o.i = g.i; return o; }
    if (T >= th.t) { o.i = th.to; return o; }
    const d = th.t - th.from, k = (T - th.from) / d, [x, y] = th.there;
    o.x = th.x + (x - th.x) * k; o.y = th.y + (y - th.y) * k; o.z = 1.8 - 0.5 * k + 0.5 * G * d * d * k * (1 - k);
    return o;
  }
  const k = min(F.n - 1, T * HZ), a = floor(k), b = min(F.n - 1, a + 1), f = k - a, p = F.p, m = (j) => p[a * 3 + j] + (p[b * 3 + j] - p[a * 3 + j]) * f;
  o.x = m(0); o.y = m(1); o.z = m(2);
  return o;
}
/** Where a high ball comes down, and in how many seconds. */
export function landing(s, o = {}) {
  o.on = false;
  if (s.phase !== PHASE.PLAY || s.hit.up < 15) return o;
  const P = playOf(s), { land } = P.F, g = P.got?.air ? P.got.t : land?.t;
  if (P.why === WHY.FOUL || P.F.over >= 0 || !land) return o;
  o.x = land.x; o.y = land.y; o.left = (g - s.tick - s.f) / HZ; o.on = o.left > 0;
  return o;
}
