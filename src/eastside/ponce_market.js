// Ponce City Market (1926, 1932, 1948, 1966): the brick warehouse with its tower on Ponce de Leon Avenue, two wings round a court,
// parking decks, the timber terrace with the bridge to the BeltLine, the shed beside the trail and the rooftop park.
// Heights are measured in the 2018/19 lidar, plans in OpenStreetMap and the county's aerial of 2024, the fronts are read from photos
// Local frame: a along the avenue's front, b south of it.
import { K, L, RL, F, CO, SI, OX, OZ, spec } from './ponce_kit.js';
import { DOORS, hallSolids } from './ponce_hall.js';

const E = [CO, SI], S = [-SI, CO], N = [SI, -CO], WE = [-CO, -SI];   // unit vectors: to the east end, south, north, west
const BN = '#673d31', BC = '#845443', TRIM = '#b9ac8e', DARK = '#1b1d1f', STEEL = '#22262a', ORANGE = '#a8371c';

export async function market(W, ctx) {
  const { look } = ctx, H = ctx.heightAt, sp = (o) => spec(look, { wall: 1, trim: TRIM, ...o });
  const reg = sp({ bw: 6.9, fh: 3.43, ww: 4.9, wh: 2.2, sill: .72, panes: 12, rows: 4, tri: 3, bar: .04, lintel: .4, ledge: .12 });
  const pair = sp({ bw: 3.45, twice: 2, fh: 3.43, ww: 1.35, wh: 2, sill: .85, panes: 3, rows: 4, bar: .04, lintel: .1, ledge: .1 });
  const tall = sp({ bw: 6.9, fh: 4.9, ww: 4.9, wh: 3.5, sill: .65, panes: 12, rows: 7, tri: 3, bar: .04, lintel: .45, ledge: .14 });
  const tal2 = sp({ bw: 6.9, fh: 4.4, ww: 4.9, wh: 3.05, sill: .7, panes: 12, rows: 6, tri: 3, bar: .04, lintel: .4, ledge: .14 });
  const shopN = sp({ bw: 6.9, fh: 4.9, ww: 4.9, wh: 3.2, sill: .75, panes: 8, rows: 4, tri: 2, bar: .05, frame: '#33383a', glass: '#1d2124', lintel: .1, ledge: .16, lit: -.7 });
  const cell = sp({ bw: 6.9, fh: 5.2, ww: 4.6, wh: 2, sill: 2.4, panes: 12, rows: 4, bar: .04, lintel: .3, ledge: .2, lit: .15 });
  const shop = sp({ bw: 6.9, fh: 4.9, ww: 5.5, wh: 3.75, sill: .12, panes: 5, rows: 3, tri: 1, bar: .09, frame: '#1c1f21', glass: '#1f2427', lintel: .55, trim: '#8d8a83', lit: -.85 });
  const big = sp({ bw: 6.9, fh: 4.9, ww: 5.2, wh: 3.4, sill: .8, panes: 4, rows: 2, bar: .08, frame: '#23282b', glass: '#222a30', lintel: .45, ledge: .14, lit: .5 });
  const shaft = sp({ bw: 4.35, fh: 3.43, ww: 1.95, wh: 2.15, sill: .8, panes: 4, rows: 4, bar: .04, lintel: .22, ledge: .14, lit: .25 });
  const arch = sp({ bw: 5.2, fh: 8.3, ww: 1.9, wh: 4.7, sill: 1.5, panes: 4, rows: 8, bar: .05, arch: 1, trim: '#c6bc9f', lit: .6 });
  const porch = sp({ bw: 5.6, fh: 9.8, ww: 2.7, wh: 6.9, sill: .02, panes: 4, rows: 6, bar: .12, arch: 1, trim: '#b5aa8c', frame: '#2a2522', glass: '#27404c', lit: -.8 });
  const hall = sp({ bw: 5, fh: 4.2, ww: 4.4, wh: 3.4, sill: .1, panes: 4, rows: 3, bar: .08, frame: ORANGE, glass: '#24282a', trim: '#4b4e50', wall: 0, lit: -.9 });

  // ---------------------------------------------------------------- the north range
  const up = [[F[0], F[1], shopN], [F[1], F[2], tall], [F[2], F[3], tal2], [F[3], F[4], reg], [F[4], 29.3, null]], front = [[-14.6, F[0], cell], ...up];
  const pier = { w: 1.95, end: 2.3, y0: -14.6, y1: 26, cap: .38 };
  const court = [[F[0] - .6, F[1], shop], [F[1], F[2], big], [F[2], F[3], tal2], [F[3], F[4], reg], [F[4], 29.3, null]], blind = { rows: [[24.8, 29.3, null]] };
  const R1 = [L(0, 0), L(33.3, 0), L(52.3, 0), L(100.5, 0), L(117.6, 0), L(152, 0), L(170.9, 0), L(170.9, 42.7), L(110.3, 42.7), L(35.7, 42.7), L(0, 42.7)];
  const ends = { bays: [5.2, 8.4, 5.2], rows: front, pier }, nd = [DOORS.north[0] - 33.3, DOORS.north[1] - 33.3, F[0], DOORS.head], sd = [...DOORS.south.map(([a, b]) => [110.3 - b, 110.3 - a, -20, DOORS.head]), [110.3 - DOORS.up[1], 110.3 - DOORS.up[0], F[2], DOORS.upHead]];
  W.body(R1, (i) => [{ n: 5, rows: front, pier }, { ...ends, holes: [nd] }, { n: 7, rows: front, pier }, { rows: [[25, 29.3, null]] }, { n: 5, rows: front, pier }, ends, { n: 6, rows: [[-14.8, F[0], cell], ...up], pier }, blind, { n: 11, rows: court, holes: sd, c: BC, pier: { ...pier, c: BC, y0: -9.8 } }, blind, { n: 6, rows: [[F[0] - 1.5, F[1], shop], [F[1], F[2], big], ...up.slice(2)], pier: { ...pier, y0: -11 } }][i], { c: BN, roof: 28.5, parapet: 29.3 });
  hallSolids(W);
  for (const a of [33.3, 152]) {   // the two end blocks: a stepped parapet
    W.block(RL(a, .02, a + 18.9, .9), 29.2, 30.7, BN, K.BRICK, { lid: '#a39a88', solid: false }); W.block(RL(a + 5.2, -.03, a + 13.7, .95), 30.6, 31.5, BN, K.BRICK, { lid: '#a39a88', solid: false });
    W.block(RL(a + 8, -.1, a + 10.9, .9), 31.4, 32, BN, K.BRICK, { lid: '#a39a88', solid: false });
  }
  for (const [a, b] of [[0, 33.1], [52.5, 100.5], [117.6, 151.8]]) W.block(RL(a, -.14, b, .3), -4.62, -4.08, '#a79c84', K.STONE, { solid: false });   // the belt over the ground floor
  for (const a of [33.3, 152]) W.block(RL(a, -.16, a + 18.9, .3), -4.62, -4.08, '#a79c84', K.STONE, { solid: false });
  W.block(RL(-.14, 0, .3, 42.7), -4.62, -4.08, '#a79c84', K.STONE, { solid: false });
  await W.breathe();

  // ---------------------------------------------------------------- the tower
  const T = [100.5, -3.6, 117.6, 20.4], TR = RL(...T);
  W.wall([...TR, TR[0]], (x, z) => -14, 49.3, BN, K.BRICK);
  W.solid(TR, 51.2, -20);
  const panel = (a0, a1, b, y0, y1, s, n, out, side) => {   // windows on a face of the tower, a hand's breadth proud
    const P = side === 'n' ? [L(a0, b), L(a1, b)] : side === 's' ? [L(a1, b), L(a0, b)] : side === 'e' ? [L(b, a0), L(b, a1)] : [L(b, a1), L(b, a0)];
    const d = { n: N, s: S, e: E, w: WE }[side], p = P.map((q) => [q[0] + d[0] * out, q[1] + d[1] * out]), fl = Math.round((y1 - y0) / s.fh) * s.fh;
    W.quad([p[1][0], y0, p[1][1]], [p[0][0], y0, p[0][1]], [p[0][0], y1, p[0][1]], [p[1][0], y1, p[1][1]], BN, K.WIN, { p: s.row + .4, t: [[n * s.bw, 0], [0, 0], [0, fl], [n * s.bw, fl]] });
  };
  panel(104.7, 113.4, -3.6, F[3], 39.3, shaft, 2, .05, 'n'); panel(4, 12.7, 117.6, 28.5, 39.3, shaft, 2, .05, 'e'); panel(4, 12.7, 100.5, 28.5, 39.3, shaft, 2, .05, 'w'); panel(104.7, 113.4, 20.4, 35.6, 39.3, shaft, 2, .05, 's');
  for (const [a0, a1, b, s] of [[103.85, 114.25, -3.6, 'n'], [103.85, 114.25, 20.4, 's'], [3.2, 13.6, 117.6, 'e'], [3.2, 13.6, 100.5, 'w']]) panel(a0, a1, b, 41, 49.3, arch, 2, .06, s);
  const STONE = '#aaa490';
  const tiny = sp({ bw: 2, fh: 3.43, ww: .75, wh: 1.3, sill: 1, panes: 2, rows: 3, bar: .04, lintel: .12, ledge: .1, lit: .3 });
  for (const a of [102.1, 116]) panel(a - 1, a + 1, -3.6, F[3] + .9, F[3] + .9 + 3.43 * 3, tiny, 1, .05, 'n');
  for (const [a0, b0, a1, b1] of [[108.1, -3.74, 110, -3.5], [108.1, 20.3, 110, 20.54], [117.5, 7.45, 117.74, 9.35], [100.36, 7.45, 100.6, 9.35]]) { W.block(RL(a0, b0, a1, b1), 42.6, 47.9, STONE, K.STONE, { solid: false }); }   // carved stone between the arches
  W.belt(TR, .3, 39.35, 39.75, STONE, K.STONE); W.belt(TR, .18, 39.75, 40.5, STONE, K.STONE); W.belt(TR, .75, 40.5, 41.05, STONE, K.STONE);
  W.belt(TR, .14, 48.6, 50.2, STONE, K.STONE); W.belt(TR, .5, 50.2, 50.5, STONE, K.STONE);
  const EV = W.belt(TR, 1.75, 50.75, 51.25, '#b3b09c', 0);
  for (const [P, Q, d] of [[TR[0], TR[1], N], [TR[1], TR[2], E], [TR[2], TR[3], S], [TR[3], TR[0], WE]]) for (let i = 0; i <= 15; i++) {   // brackets
    const q = [P[0] + (Q[0] - P[0]) * i / 15, P[1] + (Q[1] - P[1]) * i / 15], t = [-d[1] * .14, d[0] * .14];
    W.box([[q[0] - t[0], q[1] - t[1]], [q[0] + t[0], q[1] + t[1]], [q[0] + t[0] + d[0] * 1.55, q[1] + t[1] + d[1] * 1.55], [q[0] - t[0] + d[0] * 1.55, q[1] - t[1] + d[1] * 1.55]], 50.35, 50.76, '#a89d82');
  }
  const top = RL(108.3, 7.6, 109.8, 9.2), GREEN = '#8fb0a2';
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, [p, q, s, t] = [EV[i], EV[j], top[j], top[i]], w = Math.hypot(q[0] - p[0], q[1] - p[1]), h = Math.hypot(t[0] - p[0], 5.4, t[1] - p[1]); W.quad([q[0], 51.25, q[1]], [p[0], 51.25, p[1]], [t[0], 56.6, t[1]], [s[0], 56.6, s[1]], GREEN, K.SEAM, { p: .6, t: [[w, 0], [0, 0], [w / 2 - .7, h], [w / 2 + .7, h]] }); }
  W.block(top, 56.4, 57.3, '#b3b09c', 0, { solid: false });
  const c = L(109.05, 8.4); W.tube([c[0], 57, c[1]], [c[0], 74.2, c[1]], .09, 6, '#c9cccd');
  W.quad([c[0] + .1, 70.4, c[1]], [c[0] + 3.4, 70.2, c[1] + .5], [c[0] + 3.4, 72.2, c[1] + .5], [c[0] + .1, 72.4, c[1]], '#9b1c24', K.STRIPE, { p: .31, t: [[0, 0], [0, 0], [2, 0], [2, 0]] }); W.quad([c[0] + 3.4, 70.2, c[1] + .5], [c[0] + .1, 70.4, c[1]], [c[0] + .1, 72.4, c[1]], [c[0] + 3.4, 72.2, c[1] + .5], '#9b1c24', K.STRIPE, { p: .31, t: [[0, 0], [0, 0], [2, 0], [2, 0]] });
  // behind it the range rises once more
  W.body(RL(100.9, 20.4, 118.2, 45.4), (i) => [null, { n: 4, rows: [[28, 34.9, null]] }, { n: 3, rows: [[F[0] - .6, F[0], null], [F[2], F[3], tal2], [F[3], F[4], pair], [F[4], 34.9, null]], pier: { ...pier, c: BC, y0: F[2], y1: 33.6 } }, { n: 4, rows: [[28, 34.9, null]] }][i], { c: BC, roof: 33.8, parapet: 34.9 });
  W.solid(RL(100.9, 20.4, 118.2, 45.4), 33.8, 5);
  for (const [r, y] of [[RL(95.6, 40, 103.4, 46.2), 38.4], [RL(119, 40.5, 125, 46.6), 36.8], [RL(148.5, 30.5, 165.5, 43.4), 34], [RL(31, 18, 44.5, 27.6), 34], [RL(16, 36.5, 33.5, 43.4), 35.3]]) W.block(r, 5, y, BC, K.BRICK, { lid: '#c9c8c2', lidK: K.ROOF });
  await W.breathe();

  // porch with two round arches, stone steps
  const PR = RL(103, -4.5, 115.1, -3.5);
  W.wall([PR[3], PR[0], PR[1], PR[2]], -13, 5.4, BN, K.BRICK); W.cap(PR, 5.4, STONE, K.STONE); W.belt(PR, .35, 5.4, 6, STONE, K.STONE); W.solid(PR, 5.4, -20);
  panel(103.45, 114.65, -4.5, F[0], .6, porch, 2, .07, 'n'); W.block(RL(103.6, -4.72, 114.5, -4.4), -.9, .25, STONE, K.STONE, { solid: false }); panel(104.7, 113.4, -4.5, 1, 4.43, shaft, 2, .07, 'n');
  for (const a of [106.25, 111.85]) {   // the two doors: coloured panes over them and in the round heads, a stone bar between
    const p = (x, y) => { const q = L(x, -4.6); return [q[0], y, q[1]]; }, R = 1.27, y = -3.68;
    for (let i = 0; i < 8; i++) { const t0 = i / 8 * Math.PI, t1 = (i + 1) / 8 * Math.PI, P = (t) => [a - R * Math.cos(t), y + R * Math.sin(t)], u = P(t0), v = P(t1); W.quad(p(v[0], y), p(u[0], y), p(...u), p(...v), '#ffffff', K.STAIN, { p: .42, t: [[-v[0], 0], [-u[0], 0], [-u[0], u[1] - y], [-v[0], v[1] - y]] }); }
    W.quad(p(a + 1.2, -6.35), p(a - 1.2, -6.35), p(a - 1.2, -5.05), p(a + 1.2, -5.05), '#ffffff', K.STAIN, { p: .4 }); W.block(RL(a - 1.36, -4.66, a + 1.36, -4.5), -5.05, -3.7, STONE, K.STONE, { solid: false });
  }
  for (const a of [103.4, 114.7]) W.block(RL(a - .16, -4.95, a + .16, -4.5), -6.2, -4.4, '#ffd79a', K.GLOW, { p: 1.3, lidK: K.GLOW, lidP: 1.3, solid: false });
  const steps = (a0, a1, b0, b1, y0, y1, n, c2) => { for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (i + 1) / n, b = b0 + (b1 - b0) * i / n; W.block(RL(a0, b, a1, b1), y - (y1 - y0) / n - (i ? 0 : 1.2), y, c2, K.CONC); } };
  const gy = (a, b) => H(...L(a, b));
  const cheek = (a, b0, b1, y0, y1, c2, k) => { const P = RL(a - .3, b0, a + .3, b1); W.box(P, y0 - 1.4, (x, z) => { const b = (x - OX) * -SI + (z - OZ) * CO; return y0 + .9 + (y1 - y0) * Math.max(0, Math.min(1, (b - b0 - 1) / (b1 - b0 - 1.4))); }, c2, k, { lid: STONE }); W.solid(P, y1 + .9, y0 - 2, { walkable: false }); };
  const y0 = gy(109, -9.6); steps(103.6, 114.5, -9.6, -4.5, y0, F[0] + .02, 13, '#a39a86'); cheek(103.3, -9.8, -4.5, y0, F[0], '#a39a86', K.STONE); cheek(114.8, -9.8, -4.5, y0, F[0], '#a39a86', K.STONE);
  for (const [a, t] of [[42.8, 'RETAIL STORE'], [137, null]]) {   // the two side doors
    const P = RL(a - 4.6, -1.3, a + 4.6, .3), y = gy(a, -7.6);
    if (t) { const [d0, d1] = DOORS.north; for (const [r, lo, hi] of [[[a - 4.6, d0], -14.6, -3.5], [[d1, a + 4.6], -14.6, -3.5], [[d0, d1], DOORS.head, -3.5], [[d0, d1], -14.6, F[0]]]) W.block(RL(r[0], -1.3, r[1], .3), lo, hi, BN, K.BRICK, { lid: hi === F[0] ? '#8d8674' : BN }); W.cap(RL(d0, -1.3, d1, .3), DOORS.head, '#3a3337', 0, { up: false }); } else { W.box(P, -14.6, -3.5, BN, K.BRICK); W.solid(P, -3.5, -20); } W.block(RL(a - 4.8, -1.5, a + 4.8, .2), -5.2, -3.9, STONE, K.STONE, { solid: false }); W.block(RL(a - 2.6, -1.35, a + 2.6, .1), -3.5, -2.4, BN, K.BRICK, { solid: false, lid: STONE });
    if (!t) panel(a - 2.6, a + 2.6, -1.3, F[0], -5.2, spec(look, { bw: 5.2, fh: 4, ww: 3.7, wh: 3.7, sill: .02, panes: 4, rows: 3, bar: .12, frame: '#3a3337', glass: '#26323a', trim: TRIM, wall: 1, lit: -.8 }), 1, .05, 'n');
    if (t) { const q = L(a, -1.52); W.word(t, [q[0], -5.02, q[1]], WE, .95, STONE, 1, false); }
    steps(a - 2.6, a + 2.6, -7.6, -1.3, y, F[0] + .02, 15, '#8d8674'); cheek(a - 2.95, -7.9, -1.3, y, F[0], BN, K.BRICK); cheek(a + 2.95, -7.9, -1.3, y, F[0], BN, K.BRICK);
  }
  // beds and the black fence between the pavement and the cellar windows
  for (const [a0, a1] of [[1, 38.8], [46.6, 102.8], [115.6, 133], [141, 170]]) {
    const n = Math.round((a1 - a0) / 6), P = Array.from({ length: n + 1 }, (_, i) => L(a0 + (a1 - a0) * i / n, -6.2)); W.fence(P, 1.05);
    for (let a = a0 + 2; a < a1 - 1; a += 3.4) { const q = L(a, -2.6 - 1.4 * ((a * 7.3) % 1)); W.shrub(q[0], q[1], .75 + .3 * ((a * 3.7) % 1), .8 + .5 * ((a * 5.1) % 1), ['#4a5a36', '#5d6138', '#6a5a36'][Math.floor(a) % 3]); }
  }
  for (const [a, b0] of [[2.2, 0], [12, 0], [94, 0], [124, 0], [146, 0], [168.6, 0]]) { const R = RL(a - .07, b0 - 1.75, a + .07, b0 - .35); W.block(R, 1.5, 8.3, '#15171a', 0, { solid: false }); for (const y of [2.1, 7.6]) W.block(RL(a - .09, b0 - 1.77, a + .09, b0 - .33), y, y + .22, '#b23a1e', 0, { solid: false }); { const p = L(a, b0), q = L(a, b0 - 1.9); W.beam([p[0], 8.45, p[1]], [q[0], 8.45, q[1]], .1, DARK); } }
  await W.breathe();

  // ---------------------------------------------------------------- the upright sign beside the tower's windows
  {
    const a = 106.1, RED = '#b3261b', Wd = [-4.1, -6.5], bx = (b0, b1, y0, y1, h, c2, k = 0, p = 0) => W.block(RL(a - h, b1, a + h, b0), y0, y1, c2, k, { solid: false, p });
    bx(Wd[0], Wd[1], 7.1, 20.4, .42, RED); bx(Wd[0] + .5, Wd[0], 8, 8.3, .12, DARK); bx(Wd[0] + .5, Wd[0], 13.4, 13.7, .12, DARK); bx(Wd[0] + .5, Wd[0], 19, 19.3, .12, DARK);
    for (const s of [1, -1]) {
      const d = s > 0 ? E : WE, r = [d[1], -d[0]], m = L(a + s * .43, (Wd[0] + Wd[1]) / 2), mm = (b, out = 0) => L(a + s * (.43 + out), b);
      W.letters('PONCE', [m[0], 17.95, m[1]], r, 1.95, .1, '#fff1dc', K.GLOW, 1.3, { down: true, gap: .26, flat: true, wide: 1.15 });
      for (const [b0, b1, y0, y1] of [[Wd[0] - .12, Wd[0] - .2, 7.3, 20.2], [Wd[1] + .2, Wd[1] + .12, 7.3, 20.2]]) { const p = mm(b0, .03), q = mm(b1, .03), [A, B] = s > 0 ? [q, p] : [p, q]; W.quad([B[0], y0, B[1]], [A[0], y0, A[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], '#ffb59a', K.GLOW, { p: 1.1 }); }
      for (let q = 0; q < 6; q++) for (let i = 0; i < 6; i++) {   // the cap: quarter rings, black and white
        const r0 = 2.4 - q * .4, r1 = r0 - .4, t0 = i / 6 * 1.5708, t1 = (i + 1) / 6 * 1.5708, P = (rr, t) => { const v = mm(Wd[0] - rr * Math.cos(t), -.02); return [v[0], 20.4 + rr * .82 * Math.sin(t), v[1]]; }, V = [P(r0, t0), P(r0, t1), P(r1, t1), P(r1, t0)];
        if (s < 0) V.reverse(); W.quad(...V, q % 2 ? '#e9e6dc' : DARK, q % 2 ? K.GLOW : 0, { p: .8 });
      }
      const q = L(a + s * .52, -6.1); W.word('CITY MARKET', [q[0], 5.45, q[1]], r, 1.05, '#2f93a0', 1, false);
      const cc = L(a + s * .5, -6.3), V = Array.from({ length: 20 }, (_, i) => { const t = i / 20 * 6.2832; return [r[0] * Math.cos(t) * 1.15, Math.sin(t) * 1.15, r[1] * Math.cos(t) * 1.15, Math.cos(t), Math.sin(t)]; });
      for (let i = 0; i < 20; i++) { const u = V[i], v = V[(i + 1) % 20]; W.quad([cc[0], 3.75, cc[1]], [cc[0] + u[0], 3.75 + u[1], cc[1] + u[2]], [cc[0] + v[0], 3.75 + v[1], cc[1] + v[2]], [cc[0], 3.75, cc[1]], '#ffffff', K.CLOCK, { t: [[0, 0], [u[3], u[4]], [v[3], v[4]], [0, 0]] }); }
    }
    for (let i = 0; i < 6; i++) { const t0 = i / 6 * 1.5708, t1 = (i + 1) / 6 * 1.5708, P = (t, h) => { const v = L(a + h, Wd[0] - 2.4 * Math.cos(t)); return [v[0], 20.4 + 1.97 * Math.sin(t), v[1]]; }; W.quad(P(t0, .41), P(t0, -.41), P(t1, -.41), P(t1, .41), DARK); }
    bx(-4, -8.3, 5.15, 6.8, .5, '#2f93a0'); bx(-4.2, -5.2, 6.8, 7.1, .3, DARK);
    for (let i = 0; i < 16; i++) { const t0 = i / 16 * 6.2832, t1 = (i + 1) / 16 * 6.2832, P = (t, h) => { const v = L(a + h, -6.3 + 1.2 * Math.cos(t)); return [v[0], 3.75 + 1.2 * Math.sin(t), v[1]]; }; W.quad(P(t1, .49), P(t1, -.49), P(t0, -.49), P(t0, .49), DARK); }
  }
  await W.breathe();

  // ---------------------------------------------------------------- the wings
  const side = [[F[0] - 1.4, F[1], shop], [F[1], F[2], big], [F[2], F[3], tal2]], head = [[F[4], 26.8, null]], wing = [...side, [F[3], F[4], reg], ...head], wingP = [...side, [F[3], 11.86, reg], [11.86, 18.72, pair], [18.72, F[4], reg], ...head];
  const wp = { w: 2, end: 2.6, y0: -10.8, y1: 25.9, cap: .36, c: BC };
  W.body(RL(0, 42.7, 35.7, 96.4), (i) => [null, { n: 8, rows: wingP, pier: wp }, { n: 5, rows: wing, pier: wp }, { n: 8, rows: wingP, pier: wp }][i], { c: BC, roof: 25.6, parapet: 26.8 });
  W.solid(RL(0, 42.7, 35.7, 96.4), 25.6, -20);
  const G0 = 50.5, G1 = 58.5, hole = [[-15, F[0], null], [F[0], F[1], null], [F[1], F[2], null], [4.9, F[3], null], [F[3], F[4], reg], ...head];
  const E1 = [L(110.3, 42.7), L(170.9, 42.7), L(170.9, G0), L(170.9, G1), L(170.9, 164.6), L(110.3, 164.6), L(110.3, G1), L(110.3, G0)], back = [[-15, F[0], null], [F[0], F[1], big], [F[1], F[2], big], [F[2], F[3], tal2], [F[3], F[4], reg], ...head];
  W.body(E1, (i) => [null, { n: 1, rows: back, pier: { ...wp, y0: -15 } }, { n: 1, rows: hole }, { n: 15, rows: back, pier: { ...wp, y0: -15 } }, { n: 9, rows: wing, pier: { ...wp, end: 5 } }, { n: 15, rows: wing, pier: wp }, { n: 1, rows: hole }, { n: 1, rows: wing, pier: wp }][i], { c: BC, roof: 25.6, parapet: 26.8 });
  W.solid(E1, 25.6, 4.9); W.solid(E1, F[2], -20); W.solid(RL(110.3, 42.7, 170.9, G0), 4.9, F[2]); W.solid(RL(110.3, G1, 170.9, 164.6), 4.9, F[2]);
  for (const [r, y, f] of [[RL(-4.6, 44.4, 4, 56.6), 33, 'w'], [RL(109.4, 98, 117.5, 116), 32.3, 'w'], [RL(150, 152.5, 157, 165.1), 30.5, 's'], [RL(109.5, 157, 117, 165.1), 28.6, 's'], [RL(165, 110, 171.5, 124), 31.8, 'e'], [RL(109.7, 72, 116, 80), 29.5, 'w']]) W.tower(r, -15, y, (i) => (i === { w: 3, s: 2, e: 1 }[f] ? spec(look, { bw: 6, fh: 3.43, ww: 1.7, wh: 2.1, sill: .8, panes: 4, rows: 4, lintel: .12, ledge: .12, trim: TRIM, wall: 1, lit: .3 }) : null), BC, { k: K.BRICK, lid: '#c9c8c2' });
  for (const [a0, a1, b] of [[0, 35.7, 96.4], [110.3, 170.9, 164.6]]) W.block(RL(a0 - .12, b - .3, a1 + .12, b + .12), -4.6, -4.1, '#9b9488', K.STONE, { solid: false });
  for (const [a, b0, b1] of [[-.12, 57, 96.4], [110.18, 60, 97]]) W.block(RL(a, b0, a + .4, b1), -4.6, -4.1, '#9b9488', K.STONE, { solid: false });
  // a painting on the south front, in our own shapes
  { const p = L(168, 164.95), q = L(128, 164.95); W.quad([q[0], -8.6, q[1]], [p[0], -8.6, p[1]], [p[0], -4.7, p[1]], [q[0], -4.7, q[1]], '#8fc0cd', K.MURAL, { p: 3.2 }); }
  await W.breathe();
  // the way through the east wing, from the bridge to the terrace
  {
    const f = RL(110, G0, 171.2, G1), y = F[2] + .02, ce = 4.85, j = spec(look, { bw: 7, fh: 4.2, ww: 5.4, wh: 3, sill: .5, panes: 4, rows: 2, bar: .08, frame: STEEL, glass: '#2a2c2c', lintel: .0, wall: 0, lit: -.9 });
    W.cap(f, y, '#8a6a4a', K.DECK); W.cap(f, ce, '#cfcac0', 0, { up: false });
    for (const [p, q] of [[f[1], f[0]], [f[3], f[2]]]) W.quad([q[0], y, q[1]], [p[0], y, p[1]], [p[0], ce, p[1]], [q[0], ce, q[1]], '#c9c3b6', K.WIN, { p: j.row + .3, t: [[63, 0], [0, 0], [0, 4.2], [63, 4.2]] });
    for (let a = 115; a < 168; a += 7.5) { const q = L(a, 54.5); W.lathe(q[0], q[1], [[.45, 3.6], [.3, 3.85], [.08, 4], [.02, ce]], 8, ORANGE); W.cap(Array.from({ length: 8 }, (_, i) => [q[0] + .42 * Math.cos(i * .785), q[1] + .42 * Math.sin(i * .785)]), 3.64, '#ffdfae', K.GLOW, { up: false, p: 4 }); }
    const s = L(171.15, 54.5); W.word('WELCOME TO PONCE', [s[0], 5.02, s[1]], [E[1], -E[0]], .85, '#1b1d1f', 0);
  }

  // ---------------------------------------------------------------- parking decks on the east side
  {
    const a0 = 171.3, a1 = 180.9, b0 = 61.6, b1 = 153, C = '#a39f96';
    for (const y of [-9.4, -4.5, .4, 5, 8.4, 11.9, 15.3, 18.4]) { W.block(RL(a0, b0, a1, b1), y - .45, y, C, K.CONC, { lid: '#8d8a84', lidK: K.CONC, solid: false }); W.cap(RL(a0, b0, a1, b1), y - .45, '#6e6b66', 0, { up: false }); W.block(RL(a1 - .22, b0, a1 + .05, b1), y - .1, y + .95, C, K.CONC, { solid: false }); W.block(RL(a0, b0 - .05, a1 - .3, b0 + .2), y - .1, y + .95, C, K.CONC, { solid: false }); W.block(RL(a0, b1 - .2, a1 - .3, b1 + .05), y - .1, y + .95, C, K.CONC, { solid: false }); }
    for (let b = b0 + .5; b <= b1; b += 9.1) W.block(RL(a1 - .7, b - .35, a1 + .12, b + .35), -15, 18.9, C, K.CONC, { solid: false });
    W.solid(RL(a0, b0, a1, b1), 18.4, -20);
  }
  await W.breathe();

  // ---------------------------------------------------------------- court: passages, the low hall with a lawn on it, the terrace
  {
    const y = F[2], yl = -1.7;
    W.block(RL(35.7, 42.4, 110.3, 60), y - .55, y, '#6b5640', K.CONC, { solid: false, lid: '#8d8170', lidK: K.DECK }); W.cap(RL(35.7, 42.4, 110.3, 60), y - .55, '#8b8880', 0, { up: false }); W.solid(RL(35.7, 42.4, 110.3, 60), y, y - .6);
    for (let a = 41; a < 110; a += 7.4) { W.block(RL(a - .25, 59.2, a + .25, 59.8), -9.6, y - .55, '#6f6c66', K.CONC); W.block(RL(a - .25, 51, a + .25, 51.5), -9.6, y - .55, '#6f6c66', K.CONC); }
    const bed = (a0, b0, a1, b1, h) => { W.block(RL(a0, b0, a1, b1), y - .05, y + .5, '#4c4038', 0, { lid: '#4d4230' }); for (let a = a0 + .7; a < a1 - .3; a += 1.15) { const q = L(a, (b0 + b1) / 2 + .35 * Math.cos(a * 9)); W.shrub(q[0], q[1], .55, h + .35 * ((a * 3.3) % 1), ['#7a7145', '#5a6a3a', '#8a7a4c'][Math.floor(a * 1.7) % 3], y + .3); } };
    bed(40, 47, 66, 49, .7); bed(72, 47, 104, 49, .8); bed(44, 57.4, 62, 59.2, .7); bed(70, 57.4, 100, 59.2, .8);
    W.fence([L(35.9, 59.85), L(60, 59.85), L(85, 59.85), L(110.1, 59.85)], 1.07, () => y);
    for (const a of [52, 60, 78, 88, 96]) { const p = L(a, 55.4); W.block(RL(a - 1, 54.9, a + 1, 55.8), y + .68, y + .76, '#7b5a3c', K.DECK, { solid: false }); W.block(RL(a - .1, 55.2, a + .1, 55.5), y, y + .68, DARK, 0, { solid: false }); for (const s of [-.95, .95]) W.block(RL(a - .9, 55.2 + s, a + .9, 55.5 + s), y + .4, y + .46, '#7b5a3c', K.DECK, { solid: false }); ctx.collide.addCircle(p[0], p[1], 1, { top: y + .75, bottom: y, id: 'es_ponce:table' }); }
    // shops behind the terrace's posts, at the level of the court
    const B0 = 69.7, B1 = 96.4, a0 = 45.4, a1 = 99;
    const LR = RL(a0, B0, a1, B1 + .5);
    W.tower(LR, -9.8, -5.1, (i) => (i === 2 ? null : hall), '#4d5154', { k: K.SEAM, p: .5, lid: null, solid: false });
    W.wall([...LR, LR[0]].slice(0, 5), -5.1, -1.1, '#4d5154', K.SEAM, { p: .5 }); W.cap(LR, yl, '#5d7338', K.TURF); W.solid(LR, yl, -20);
    W.belt(RL(a0 + .4, B0 + .4, a1 - .4, B1 + .1), .4, -1.15, -1.05, '#3a3d3f');
    { const V = RL(a0 + .25, B0 + .25, a1 - .25, B1); W.wall([...V, V[0]].reverse(), yl, -1.1, '#3a3d3f'); }
    // the south wall with the name
    const bs = 96.9, wall = RL(35.8, bs, 110.2, bs + .55), yt = -.75;
    const seg = (x0, x1, y0b, y1b) => W.block(RL(x0, bs, x1, bs + .55), y0b, y1b, '#7c4c3c', K.BRICK, { lid: '#8d8678' });
    seg(35.8, 36.9, -9.8, yt); seg(40.3, 41.7, -9.8, -5.5); seg(44.9, 46.4, -9.8, -5.5); seg(98.2, 99.7, -9.8, -5.5); seg(103.6, 105, -9.8, -5.5); seg(108.9, 110.2, -9.8, yt); seg(36.9, 46.4, -5.5, yt); seg(98.2, 108.9, -5.5, yt);
    const face = spec(look, { bw: 7.4, fh: 4.4, ww: 5.8, wh: 3.4, sill: .35, panes: 5, rows: 3, bar: .09, frame: '#16181a', glass: '#1f2629', lintel: .6, trim: '#77746c', wall: 1, lit: -.9 });
    const q0 = L(46.4, bs + .56), q1 = L(98.2, bs + .56);
    W.quad([q0[0], -9.6, q0[1]], [q1[0], -9.6, q1[1]], [q1[0], -5.2, q1[1]], [q0[0], -5.2, q0[1]], '#7c4c3c', K.WIN, { p: face.row + .5, t: [[51.8, 0], [0, 0], [0, 4.4], [51.8, 4.4]] });
    W.block(RL(46.4, bs, 98.2, bs + .55), -5.2, yt, '#7c4c3c', K.BRICK, { lid: '#8d8678' }); W.solid(RL(46.4, bs, 98.2, bs + .55), -5, -12);
    W.block(RL(46.4, bs + .5, 98.2, bs + .64), -4.1, -1.35, '#a03a20', 0, { solid: false });
    { const m = L(72.3, bs + .64); W.letters('PONCE CITY MARKET', [m[0], -3.85, m[1]], E, 2.2, .14, '#d8d2c2', 0, 0, { wide: 1.12, gap: .42, flat: true }); }
    for (const [x0, x1] of [[36.4, 46.2], [98.6, 109.4]]) { W.canopy(RL(x0, bs + .5, x1, bs + 2.6), -5.62, .28, DARK); const m = L((x0 + x1) / 2, bs + 2.62); W.word('MARKET ENTRANCE', [m[0], -5.3, m[1]], E, .95, '#7c4c3c', 3); }
    for (const a of [47.4, 59.5, 72.3, 85.1, 97.2]) { W.block(RL(a - .22, bs + .7, a + .22, bs + 1.1), -9.8, 3.2, '#3b4045', 0); W.block(RL(a - .2, bs - 1.2, a + .2, bs + 2.4), 3.0, 3.25, '#3b4045', 0, { solid: false }); }
    for (let b = 61.5; b < bs; b += 4.4) for (const [x0, x1] of [[35.9, 45.2], [99.2, 110.1]]) W.block(RL(x0, b - .12, x1, b + .12), -4.75, -4.35, '#4a4038', K.CONC, { solid: false });   // trellis
    for (let a = 37.2; a < 110; a += 3.2) W.block(RL(a - .06, 60.2, a + .06, 69.4), -4.3, -4.12, '#4a4038', 0, { solid: false });
    for (const [x0, b0, x1, b1] of [[35.9, 60, 45.2, bs + .1], [99.2, 60, 110.1, bs + .1], [45.2, 60, 99.2, 69.5]]) W.sheet(RL(x0, b0, x1, b1), '#a5a198', K.PAVE, .06, { p: 1.5 });
    W.sheet(RL(36, 43, 110, 60), '#9a958b', K.PAVE, .06, { p: 1.5 });
    W.sheet(RL(35.8, bs + .5, 110.2, bs + 9), '#aca89e', K.PAVE, .06, { p: 1.5 });
    for (const a of [36.2, 41, 45.8, 98.8, 104.3, 109.7, 52.5, 66, 79, 92]) W.block(RL(a - .55, bs + 1.5, a + .55, bs + 2.5), -9.4, -8.6, '#b1491f', K.SLAT, { p: .2, lid: '#4d4230' }), W.shrub(...L(a, bs + 2), .55, 1.2, '#4f6434', -8.75);
    for (const [a, b] of [[40.5, 66], [40.5, 80], [104.7, 66], [104.7, 80]]) { const q = L(a, b); W.lathe(q[0], q[1], [[.28, -5.7], [.2, -5.45], [.03, -5.3], [.015, -4.7]], 8, ORANGE); W.cap(Array.from({ length: 8 }, (_, i) => [q[0] + .26 * Math.cos(i * .785), q[1] + .26 * Math.sin(i * .785)]), -5.66, '#ffdfae', K.GLOW, { up: false, p: 1.8 }); }
  }
  await W.breathe();

  // ---------------------------------------------------------------- the bridge to the trail, with birches
  {
    const y = (a) => (a < 188 ? .92 : .92 - (a - 188) * .03), ae = 190, D = RL(170.9, 49.8, ae, 59), yd = F[2] + .02;
    W.cap(D, yd, '#857a6c', K.DECK, { p: 1 }); W.cap(D, yd - .5, '#3a3d3f', 0, { up: false }); for (const b of [49.8, 59]) W.block(RL(170.9, b - .12, ae, b + .12), yd - .75, yd + .12, DARK, 0, { solid: false });
    W.solid(D, yd, yd - .8);
    for (const b of [49.7, 59.1]) {   // trusses
      const P = (a, h) => { const q = L(a, b); return [q[0], h, q[1]]; }, n = 6, w = (ae - 171.2) / n;
      W.beam(P(171.2, 4.3), P(ae, 4.3), .28, DARK); W.beam(P(171.2, yd + .05), P(ae, yd + .05), .28, DARK);
      for (let i = 0; i <= n; i++) { const a = 171.2 + w * i; W.beam(P(a, yd), P(a, 4.3), .18, DARK); if (i < n) W.beam(P(a, i % 2 ? 4.2 : yd + .1), P(a + w, i % 2 ? yd + .1 : 4.2), .16, DARK); }
      W.solidBar([L(171, b), L(ae, b)], .2, yd + 1.2, yd - .2, { walkable: false }); W.fence([L(171.2, b + (b < 55 ? .25 : -.25)), L(180, b + (b < 55 ? .25 : -.25)), L(ae - .2, b + (b < 55 ? .25 : -.25))], 1.07, () => yd);
    }
    for (const [b0, b1] of [[50.2, 51.9], [56.9, 58.6]]) {
      W.block(RL(172, b0, 187, b1), yd - .02, yd + .34, '#33302c', 0, { lid: '#463c2c' });
      for (let i = 0; i < 9; i++) { const q = L(173 + i * 1.6, (b0 + b1) / 2 + .4 * Math.cos(i * 5)), t = 4.6 + 1.1 * ((i * .61) % 1); W.tube([q[0], yd, q[1]], [q[0] + .25, yd + t, q[1] + .15], .05, 5, '#d8d5cb'); W.lathe(q[0] + .2, q[1] + .1, [[.2, yd + 1.9], [.75, yd + 2.8], [.6, yd + 4], [0, yd + t + .5]], 5, '#8d8a45', K.LEAF); W.shrub(q[0], q[1], .5, .55, '#5a6a3a', yd + .25); }
    }
    for (const b of [52, 57]) W.block(RL(179, b - .3, 179.7, b + .3), -15, yd - .5, '#6f6c66', K.CONC);
    // on under the shed's roof, down to the trail
    const A = L(ae, 49.8), B = L(ae, 59), q = [[3034.5, 222], [3036.5, 231]], yq = H(3036, 227) + .06;
    W.quad([B[0], yd, B[1]], [q[1][0], yq, q[1][1]], [q[0][0], yq, q[0][1]], [A[0], yd, A[1]], '#857a6c', K.DECK, { p: 1 });
    for (let i = 0; i < 6; i++) { const m = (P, Q, t) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t], t0 = i / 6, t1 = (i + 1) / 6; W.solid([m(A, q[0], t0), m(A, q[0], t1), m(B, q[1], t1), m(B, q[1], t0)], yd + (yq - yd) * (t0 + t1) / 2, yd - 1.4); }
    for (const [P, Q] of [[A, q[0]], [q[1], B]]) W.wall([P, Q], -2.4, P === A ? [yd, yq] : [yq, yd], '#6f6c66', K.CONC);
  }
  return { steps, gy };
}
