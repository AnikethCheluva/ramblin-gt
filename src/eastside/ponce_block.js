// What stands round Ponce City Market: its rooftop park and roof sign, the BeltLine Shed, the square in the car park, Signal House,
// 619 Ponce with the Scout tower, the retail building, 725 Ponce with its box of glass, and the Ford Factory Lofts.
import { K, L, RL, CO, SI, spec } from './ponce_kit.js';
import { orient } from '../downtown/pemberton_kit.js';

const DARK = '#1b1d1f', ORANGE = '#b23d17', mix = (P, Q, t) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t];
const EA = [CO, SI];

export async function roof(W, ctx) {
  const Y = 28.5, at = (a, b, y) => { const q = L(a, b); return [q[0], y, q[1]]; };
  const box = (a0, b0, a1, b1, y0, y1, c, k = 0, o = {}) => W.block(RL(a0, b0, a1, b1), y0, y1, c, k, o);
  // PONCE CITY MARKET in red on a steel lattice, read from the south
  const m = L(72.2, 38.6); W.letters('PONCE CITY MARKET', [m[0], 33.35, m[1]], EA, 4.3, .5, '#d9301c', K.GLOW, 1.15, { wide: .8, gap: .105, side: '#7d1d12' });
  for (const b of [35.2, 38.3]) for (const y of [30.2, 32.9]) W.beam(at(52, b, y), at(92.4, b, y), .16, '#68767d');
  for (let i = 0; i <= 14; i++) {
    const a = 52 + i * 2.886; W.beam(at(a, 38.3, Y), at(a, 38.3, 37.4), .13, '#68767d'); W.beam(at(a, 35.2, Y), at(a, 35.2, 32.9), .13, '#68767d'); W.beam(at(a, 35.2, 32.9), at(a, 38.3, 37), .1, '#68767d');
    if (i < 14) { W.beam(at(a, 38.3, i % 2 ? 32.9 : 30.2), at(a + 2.886, 38.3, i % 2 ? 30.2 : 32.9), .09, '#68767d'); W.beam(at(a, 35.2, 32.9), at(a + 2.886, 38.3, 32.9), .08, '#68767d'); }
  }
  W.beam(at(52, 38.3, 36.9), at(92.4, 38.3, 36.9), .1, '#68767d');
  ctx.collide.addPolygon(Float32Array.from(RL(52, 38, 92.4, 39.2).flat()), { top: 37.6, bottom: 32.6, id: 'es_ponce:sign' });
  // timber deck, the lawn of the small golf course, its flags
  W.block(RL(46, 27.3, 100, 35), Y, Y + .12, '#8c7156', K.DECK, { solid: false }); W.block(RL(34, 3, 47.6, 17.6), Y, Y + .12, '#8c7156', K.DECK, { solid: false }); W.block(RL(119, 3, 150, 12), Y, Y + .12, '#8c7156', K.DECK, { solid: false });
  box(47.7, 7, 99.8, 27.2, Y, Y + .1, '#6f8a3f', K.TURF, { solid: false });
  for (let i = 0; i < 18; i++) { const a = 51 + (i * 17.3) % 46, b = 9.5 + (i * 7.7) % 15.5; if (Math.hypot(a - 70.7, b - 20.8) < 4) continue; const p = L(a, b), r = 1.6 + (i * .7) % 1.5; W.lathe(p[0], p[1], [[r, Y + .08], [r * .75, Y + .26], [r * .4, Y + .42], [0, Y + .48]], 10, '#7a9646', K.TURF); if (i % 2) { W.tube([p[0], Y + .4, p[1]], [p[0], Y + 2.1, p[1]], .025, 4, '#e8e6df'); W.quad([p[0], Y + 1.7, p[1]], [p[0] + .45, Y + 1.7, p[1] + .1], [p[0] + .45, Y + 2.1, p[1] + .1], [p[0], Y + 2.1, p[1]], '#e8e6df', 0); W.quad([p[0] + .45, Y + 1.7, p[1] + .1], [p[0], Y + 1.7, p[1]], [p[0], Y + 2.1, p[1]], [p[0] + .45, Y + 2.1, p[1] + .1], '#e8e6df', 0); } }
  // the drop tower: a white square shaft, seats on ropes, an eight-sided cap
  { const p = L(70.7, 20.8), R8 = (r) => Array.from({ length: 8 }, (_, i) => [p[0] + r * Math.cos(i * .7854 + .39), p[1] + r * Math.sin(i * .7854 + .39)]), cap = R8(1.75), cols = ['#c8321a', '#e8e6df', '#e0a21f', '#e8e6df'];
    W.lathe(p[0], p[1], [[3.1, Y + .1], [3.1, Y + .42], [0, Y + .43]], 16, '#b7a98c'); box(69.95, 20.05, 71.45, 21.55, Y, 38.4, '#eceae4', 0); W.solid(R8(2.1), 40.6, 38.4);
    for (let i = 0; i < 8; i++) { const a = cap[i], b = cap[(i + 1) % 8]; W.quad([b[0], 38.4, b[1]], [a[0], 38.4, a[1]], [a[0], 39.5, a[1]], [b[0], 39.5, b[1]], cols[i % 4], K.GLOW, { p: .35 }); W.tri([a[0], 39.5, a[1]], [p[0], 40.5, p[1]], [b[0], 39.5, b[1]], i % 2 ? '#eceae4' : '#c8321a'); }
    W.cap(cap, 38.4, '#d6d3ca', 0, { up: false });
    for (let i = 0; i < 4; i++) { const t = i * 1.5708, q = [p[0] + 1.45 * Math.cos(t), p[1] + 1.45 * Math.sin(t)]; W.block([[q[0] - .5, q[1] - .3], [q[0] + .5, q[1] - .3], [q[0] + .5, q[1] + .3], [q[0] - .5, q[1] + .3]], 30.2, 30.5, '#d9a020', 0, { solid: false }); for (const s of [-.4, .4]) W.tube([q[0] + s, 30.5, q[1]], [q[0] + s * .4, 38.4, q[1]], .02, 3, '#777777'); }
    W.lathe(p[0], p[1], [[.1, 40.4], [.1, 40.9], [.28, 41.2], [0, 41.5]], 6, '#ffd9a0', K.GLOW, { p: 1.4 }); }
  // the row of game stalls under the sign: counters, striped awning, tall fins
  box(55, 30.3, 94, 34.6, Y + .1, 31.5, '#24453c', 0); W.wall([L(94, 30.25), L(55, 30.25)].reverse(), Y + .1, 29.5, '#d8531f', K.STRIPE, { p: .7 });
  { const p = L(55, 30.24), q = L(94, 30.24); W.quad([p[0], 29.55, p[1]], [q[0], 29.55, q[1]], [q[0], 31.2, q[1]], [p[0], 31.2, p[1]], '#ffcf8a', K.GLOW, { p: .55 }); W.quad([q[0], 29.55, q[1]], [p[0], 29.55, p[1]], [p[0], 31.2, p[1]], [q[0], 31.2, q[1]], '#5a4a38', K.GLOW, { p: .9 }); }
  { const a = at(55, 30.2, 31.45), b = at(94, 30.2, 31.45), c = at(94, 28.4, 30.9), d = at(55, 28.4, 30.9); W.quad(b, a, d, c, '#d8531f', K.STRIPE, { p: .9, t: [[39, 0], [0, 0], [0, 2], [39, 2]] }); W.quad(a, b, c, d, '#7d6a58', 0); }
  for (let i = 0; i < 12; i++) { const a = 56.5 + i * 3.3, c2 = i % 2 ? '#2f7fb0' : '#e0662a', P = [at(a, 30.2, 31.5), at(a + 1.5, 30.2, 31.5), at(a + 1.5, 30.2, 34.2)]; W.tri(P[0], P[1], P[2], c2); W.tri(P[1], P[0], P[2], c2); }
  { const q = L(92, 30.1); W.word('SKYLINE PARK', [q[0], 31.7, q[1]], [-EA[0], -EA[1]], 1, '#e8e2d2', 2); }
  // the slide: three lanes of metal from a steel stand
  { const a0 = 53, a1 = 40.5; for (let j = 0; j < 3; j++) { const b = 31.3 + j * .95; for (let i = 0; i < 8; i++) { const t0 = i / 8, t1 = (i + 1) / 8, y = (t) => Y + .3 + 4.3 * (1 - t) + .22 * Math.cos(t * 12.5), P = (t, u) => at(a0 + (a1 - a0) * t, b + u, y(t)); W.quad(P(t0, 0), P(t0, .9), P(t1, .9), P(t1, 0), '#b9c0c3', 0); W.quad(P(t0, .9), P(t0, 0), P(t1, 0), P(t1, .9), '#7b8184', 0); } }
    for (const a of [53.2, 50, 46.8]) for (const b of [31.1, 34.3]) W.beam(at(a, b, Y), at(a, b, Y + 4.9 - (53.2 - a) * .45), .14, '#59646a'); box(53.2, 31, 55.2, 34.4, Y + 4.4, Y + 4.55, '#8c7156', K.DECK); }
  // the bar at the west end of the lawn, restaurant blocks, glass domes, the white awning roof
  box(36, 17.7, 47, 27.9, Y, 32.6, '#dcd8cd', 0, { solid: false, lidK: K.ROOF }); { const q = L(47.05, 22.8); W.word('BAR', [q[0], 30.9, q[1]], [EA[1], -EA[0]], 1.2, '#dcd8cd', 2); W.quad(at(47.04, 21, 28.6), at(47.04, 24.6, 28.6), at(47.04, 24.6, 30.6), at(47.04, 21, 30.6), '#3a2c22', K.GLOW, { p: .8 }); W.quad(at(47.04, 24.6, 28.6), at(47.04, 21, 28.6), at(47.04, 21, 30.6), at(47.04, 24.6, 30.6), '#ffcf8a', K.GLOW, { p: .6 }); }
  box(4, 19.6, 30.6, 35.5, Y, 33.2, '#2f3a3a', K.SEAM, { p: .5, lid: '#dedcd5', lidK: K.ROOF }); box(10.6, 11.4, 28, 19.6, 31.2, 31.5, '#e6e4de', 0, { solid: false }); for (const a of [10.8, 16.4, 22.1, 27.8]) for (const b of [11.6, 19.2]) W.beam(at(a, b, Y), at(a, b, 31.2), .12, '#dad7cf');
  for (const [a, b] of [[8.2, 7], [13.2, 7.3], [18, 7.6], [22.8, 7.9], [8.6, 13.4]]) { const q = L(a, b); W.lathe(q[0], q[1], [[1.75, Y], [1.8, Y + .8], [1.45, Y + 1.75], [.8, Y + 2.4], [0, Y + 2.6]], 8, '#aebbbf', K.GLOW, { p: .3 }); ctx.collide.addCircle(q[0], q[1], 1.7, { top: Y + 2.4, bottom: Y - 1, id: 'es_ponce:dome' }); }
  // the rink's white tent, fans and machines
  { const r = RL(127.5, 14, 154.2, 33.8), e = 32.4, h = 34.6, r0 = L(127.5, 23.9), r1 = L(154.2, 23.9); for (const a of [127.7, 132.9, 138.2, 143.5, 148.8, 154]) for (const b of [14.2, 33.6]) W.beam(at(a, b, Y), at(a, b, e), .16, '#e6e4de');
    W.quad([r[1][0], e, r[1][1]], [r[0][0], e, r[0][1]], [r0[0], h, r0[1]], [r1[0], h, r1[1]], '#e9e7e1', 0); W.quad([r[3][0], e, r[3][1]], [r[2][0], e, r[2][1]], [r1[0], h, r1[1]], [r0[0], h, r0[1]], '#e9e7e1', 0); W.tri([r[0][0], e, r[0][1]], [r[3][0], e, r[3][1]], [r0[0], h, r0[1]], '#e2e0d9'); W.tri([r[2][0], e, r[2][1]], [r[1][0], e, r[1][1]], [r1[0], h, r1[1]], '#e2e0d9');
    W.cap(r, e, '#cfccc4', 0, { up: false }); box(127.8, 14.3, 153.9, 33.5, Y, Y + .1, '#4b4e52', K.PAVE, { p: 1.2, solid: false }); W.solid(r, 33.6, e); }
  for (const [a, b] of [[18.5, 46.6], [24.5, 46.8], [144.6, 48.4], [150.8, 48.8]]) { const q = L(a, b); box(a - 2.8, b - 2.8, a + 2.8, b + 2.8, 25.6, 28, '#c4c3bd', K.RIB, { p: .4 }); W.lathe(q[0], q[1], [[2.3, 28], [2.3, 28.7], [2.1, 28.7], [2, 28.1], [0, 28.1]], 14, '#6d7072'); }
  for (let i = 0; i < 64; i++) { const w = i < 26, a = w ? (i % 2 ? 5 + (i * 3.1) % 7 : 24 + (i * 2.3) % 8) : i < 46 ? 113.5 + ((i * 1.9) % 5) : 124 + ((i * 3.7) % 40), b = w ? 60 + Math.floor(i / 2) * 2.6 : i < 46 ? 62 + (i - 26) * 5 : 153 + (i % 3) * 3; box(a, b, a + 1.5, b + 1.2, 25.6, 26.9, '#b9b8b2', K.RIB, { p: .3, solid: false }); }
  // string lights over the lawn between white posts with globes
  const posts = []; for (let i = 0; i < 6; i++) posts.push([49 + i * 10, 8.2], [49 + i * 10, 26.4]);
  for (const [a, b] of posts) { const q = L(a, b); W.tube([q[0], Y, q[1]], [q[0], Y + 3.9, q[1]], .05, 5, '#e2dfd6'); W.lathe(q[0], q[1], [[.02, Y + 3.85], [.26, Y + 4.1], [.18, Y + 4.4], [0, Y + 4.45]], 8, '#fff0d4', K.GLOW, { p: 1.5 }); }
  for (let i = 0; i < 10; i++) { const [a0, b0] = posts[i], [a1, b1] = posts[i + 2 < 12 ? i + (i % 2 ? 1 : 3) : i + 1]; if (a1 === undefined) continue; for (let k = 1; k < 9; k++) { const t = k / 9, q = L(a0 + (a1 - a0) * t, b0 + (b1 - b0) * t), y = Y + 3.8 - 1.1 * 4 * t * (1 - t) * .5; W.tri([q[0] - .09, y, q[1]], [q[0] + .09, y, q[1]], [q[0], y - .18, q[1]], '#ffd9a0', K.GLOW, 2.2); W.tri([q[0] + .09, y, q[1]], [q[0] - .09, y, q[1]], [q[0], y - .18, q[1]], '#ffd9a0', K.GLOW, 2.2); } }
  await W.breathe();
}

export async function block(W, ctx) {
  const { look } = ctx, H = ctx.heightAt, sp = (o) => spec(look, o);
  // ---------------------------------------------------------------- the BeltLine Shed: a black roof on orange steel, slatted walls
  {
    const A0 = L(188.4, 43.2), A1 = L(212.4, 127.6), B0 = L(194.6, 41), B1 = L(219.8, 125.4), n = 14, yf = -.82;
    W.block([A0, B0, B1, A1], -15, yf, '#8f8b82', K.CONC, { p: 3 });
    const T2 = (P, y) => [P[0], y, P[1]];
    W.quad(T2(A0, 5.75), T2(A1, 5.75), T2(B1, 6.2), T2(B0, 6.2), '#26292b', K.SEAM, { p: .5, t: [[0, 0], [88, 0], [88, 7], [0, 7]] }); W.quad(T2(A1, 5.55), T2(A0, 5.55), T2(B0, 6), T2(B1, 6), '#3a2a22', 0);
    for (const [P, Q, y0, y1] of [[A0, A1, 5.55, 5.75], [B1, B0, 6, 6.2]]) W.wall([Q, P], y0, y1, DARK); W.wall([A0, B0], [5.55, 6], [5.75, 6.2], DARK); W.wall([B1, A1], [6, 5.55], [6.2, 5.75], DARK);
    for (let i = 0; i <= n; i++) {
      const t = i / n, P = mix(mix(A0, A1, t), mix(B0, B1, t), .1), Q = mix(mix(A0, A1, t), mix(B0, B1, t), .9), c = ORANGE;
      W.post(P[0], P[1], .22, yf, 5.55, c); W.post(Q[0], Q[1], .22, yf, 5.95, c); ctx.collide.addCircle(P[0], P[1], .16, { top: 5.5, bottom: yf - 1, id: 'es_ponce:shed' }); ctx.collide.addCircle(Q[0], Q[1], .16, { top: 5.5, bottom: yf - 1, id: 'es_ponce:shed' });
      W.beam(T2(P, 4.35), T2(Q, 4.35), .12, c); W.beam(T2(P, 5.45), T2(Q, 5.85), .12, c); const M = mix(P, Q, .5); W.beam(T2(P, 5.4), T2(M, 4.35), .08, c); W.beam(T2(M, 4.35), T2(Q, 5.8), .08, c);
      if (i < n) for (const [U, f] of [[P, .1], [Q, .9]]) { const V = mix(mix(A0, A1, (i + 1) / n), mix(B0, B1, (i + 1) / n), f), M2 = mix(U, V, .5), top = f < .5 ? 5.42 : 5.82; W.beam(T2(U, 4.35), T2(V, 4.35), .12, c); W.beam(T2(U, top), T2(V, top), .12, c); W.beam(T2(U, 4.35), T2(M2, top), .07, c); W.beam(T2(M2, top), T2(V, 4.35), .07, c); }
    }
    const side = (f, t0, t1, h) => { const P = mix(mix(A0, A1, t0), mix(B0, B1, t0), f), Q = mix(mix(A0, A1, t1), mix(B0, B1, t1), f); W.bar([P, Q], .14, yf, yf + h, '#93341a', K.SLAT, { p: .2 }); W.solidBar([P, Q], .2, yf + h, yf - .5, { walkable: false }); };
    side(.06, .3, 1, 3.4); side(.94, .36, .58, 2.6); side(.94, .68, .97, 2.6);
    for (let i = 2; i < n; i += 2) { const M = mix(mix(A0, A1, (i + .5) / n), mix(B0, B1, (i + .5) / n), .5); W.lathe(M[0], M[1], [[.34, 3.9], [.1, 4.2], [.03, 4.3], [.03, 5.6]], 7, DARK); W.cap(Array.from({ length: 7 }, (_, j) => [M[0] + .3 * Math.cos(j * .8976), M[1] + .3 * Math.sin(j * .8976)]), 3.93, '#ffdfae', K.GLOW, { up: false, p: 2 }); W.block([[M[0] - .9, M[1] - .4], [M[0] + .9, M[1] - .4], [M[0] + .9, M[1] + .4], [M[0] - .9, M[1] + .4]], yf + .7, yf + .78, '#7b5a3c', K.DECK); W.post(M[0], M[1], .12, yf, yf + .7, DARK); }
  }
  await W.breathe();

  // ---------------------------------------------------------------- the square in the car park
  {
    // the grass strip with two long beds of tall grasses, and the open pavilion at its head
    for (const [x0, x1] of [[2884.5, 2891.6], [2895.4, 2902.5]]) for (let z = 299; z < 329; z += 1.05) for (let x = x0 + .6; x < x1; x += 1.05) { const j = (x * 12.9 + z * 7.7) % 1, i = Math.floor(j * 4); W.tuft(x + j * .6, z + ((j * 5) % 1) * .7, .55, .75 + .55 * ((j * 11) % 1), ['#a08d58', '#b5a26c', '#7d7a43', '#8f7c4a'][i], undefined, 4); }
    const P = [[2884, 275], [2902.5, 276.4], [2901.2, 295], [2882.8, 293.6]], g = -9.4;
    for (const [p, q] of [[P[0], P[1]], [P[1], P[2]], [P[2], P[3]], [P[3], P[0]], [mix(P[0], P[3], .33), mix(P[1], P[2], .33)], [mix(P[0], P[3], .66), mix(P[1], P[2], .66)]]) W.beam([p[0], -4.7, p[1]], [q[0], -4.7, q[1]], .32, DARK);
    for (const p of [...P, mix(P[0], P[3], .5), mix(P[1], P[2], .5), mix(P[0], P[1], .5), mix(P[3], P[2], .5)]) { W.post(p[0], p[1], .22, g - .6, -4.6, DARK); ctx.collide.addCircle(p[0], p[1], .16, { top: -4.6, bottom: g - 1, id: 'es_ponce:pavilion' }); }
    W.block([mix(P[0], P[1], .22), mix(P[0], P[1], .58), mix(P[3], P[2], .58), mix(P[3], P[2], .22)].map((p, i) => mix(p, [2892.5, 285], i < 2 ? .25 : .3)), g - .6, -6.3, '#5a5e60', K.SEAM, { p: .5, lid: '#8f8e88' });
    for (let i = 0; i < 4; i++) { const a = mix(mix(P[0], P[1], .6), mix(P[3], P[2], .6), i / 4), b = mix(P[1], P[2], i / 4), c = mix(P[1], P[2], (i + 1) / 4), d = mix(mix(P[0], P[1], .6), mix(P[3], P[2], .6), (i + 1) / 4); W.quad([a[0], -5, a[1]], [d[0], -4.8, d[1]], [c[0], -5.1, c[1]], [b[0], -4.7, b[1]], '#e4e0d4', 0); W.quad([d[0], -4.82, d[1]], [a[0], -5.02, a[1]], [b[0], -4.72, b[1]], [c[0], -5.12, c[1]], '#cfcabd', 0); }
    // the stair house of the garage under the lot, and the stepped lawns above North Avenue
    W.block([[2850.5, 355.6], [2861.5, 356.5], [2861, 363], [2850, 362.1]], -11, -5.6, '#77736b', K.CONC, { p: 2.4 }); W.canopy([[2849.5, 354.6], [2868, 356.1], [2867.4, 363.8], [2849, 362.3]], -5.6, .25, DARK); for (const p of [[2867, 357], [2866.6, 363]]) W.post(p[0], p[1], .2, -11, -5.6, DARK);
    for (let i = 0; i < 5; i++) { const z0 = 343.5 + i * 3.7, h = H(2889, z0 + 1) + .3; W.block([[2880.5, z0], [2899, z0 + 1.4], [2899, z0 + 1.8], [2880.5, z0 + .4]], h - 1.4, h, '#8f8b82', K.CONC); }
    for (const [x, z, s] of [[2843.5, 283, 1], [2842, 303, 1], [2840.5, 323, 1], [2861.5, 284, 2], [2860, 304, 2], [2858.5, 324, 2], [2881, 283, 2], [2880, 303, 2], [2878.5, 323, 2], [2906, 303, 2], [2904.5, 323, 2], [2927, 284, 1], [2925.5, 304, 1], [2924, 324, 1], [2876, 268.5, 1], [2899, 270, 1], [2920, 271.5, 1], [2845, 265, 1], [2903, 356, 1], [2924, 358, 1], [2944, 345, 1], [2976, 347, 1]]) W.lamp(x, z, H(x, z), { two: s > 1, h: 5.4, arm: [EA[0], EA[1]] });
  }
  for (const [x, z] of [[2838, 156], [2856, 157], [2874, 151], [2893, 154.5], [2912, 156], [2927, 157], [2958, 158], [2974, 157.5], [2992, 160], [2840, 381], [2866, 381.5], [2888, 382], [2936, 380], [2958, 379.5], [2980, 379]]) W.lamp(x, z, H(x, z), { globe: 1, h: 4.6 });
  await W.breathe();

  // ---------------------------------------------------------------- Signal House: a garage behind pierced metal, a white tower over it
  {
    const glass = sp({ bw: 4.4, fh: 3.15, ww: 4.1, wh: 2.85, sill: .12, panes: 3, rows: 1, bar: .07, glass: '#123039', frame: '#2a3a40', mir: .34, lit: .4 }), base = sp({ bw: 6, fh: 4.4, ww: 5.3, wh: 3.7, sill: .1, panes: 4, rows: 2, bar: .08, glass: '#1d2326', frame: '#202325', wall: 2, lit: -.7 });
    const PO = [[3005.3, 374.9], [3008.9, 329.9], [3009.6, 318], [3028, 319.5], [3044, 325.3], [3048, 345], [3050.8, 372.4], [3040.6, 377.6]], top = 8.6;
    W.tower(PO, -15, -6.4, (i) => (i === 7 || i === 6 ? base : null), '#8d8a84', { k: K.CONC, p: 3, lid: null, solid: false }); W.tower(PO, -6.4, top, () => null, '#9d9b96', { k: K.MESH, p: 2.1, lid: '#9c9a92', bottom: -20 });
    W.belt(PO, .25, -6.5, -6.25, DARK); W.belt(PO, .3, top, top + 1.1, '#8f8d88', K.CONC);
    { const p = [3008.4, 336], q = [3005.6, 371]; W.quad([p[0] - .12, -13.6, p[1]], [q[0] - .12, -11.6, q[1]], [q[0] - .12, -8, q[1]], [p[0] - .12, -8, p[1]], '#c9a13a', K.MURAL, { p: 8.4, t: [[0, 0], [35, 0], [35, 4], [0, 4]] }); }
    const TW = [[3028.5, 301], [3045.5, 303], [3049.6, 316], [3047.8, 371.5], [3028.2, 370.4]], Y1 = 61.5;
    W.tower(TW, -9, top, (i) => (i < 2 ? base : null), '#8d8a84', { k: K.CONC, p: 3, lid: null, solid: false }); W.tower(TW, top, Y1, () => glass, '#e6e5e0', { lid: '#dddbd4', bottom: -16 });
    const R = orient(TW), N = R.length;   // white piers from top to bottom, balconies that round the corners
    for (let i = 0; i < N; i++) { const p = R[i], q = R[(i + 1) % N], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 8.8), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; for (let k = 0; k <= n; k++) { const s = Math.min(Math.max(l * k / n, .6), l - .6), c = [p[0] + t[0] * s, p[1] + t[1] * s], o = [t[1], -t[0]]; W.block([[c[0] - t[0] * .55, c[1] - t[1] * .55], [c[0] + t[0] * .55, c[1] + t[1] * .55], [c[0] + t[0] * .55 + o[0] * .5, c[1] + t[1] * .55 + o[1] * .5], [c[0] - t[0] * .55 + o[0] * .5, c[1] - t[1] * .55 + o[1] * .5]], top, Y1 + 1.2, '#e9e8e3', 0, { solid: false }); } }
    for (let y = top + 3.15; y < Y1 - 1; y += 3.15) for (const [cx, cz, a0, a1] of [[3046.9, 370, -.5, 2.1], [3029.5, 369.8, 1.2, 3.6]]) { const V = Array.from({ length: 7 }, (_, i) => { const t = a0 + (a1 - a0) * i / 6; return [cx + 3 * Math.cos(t), cz + 2.8 * Math.sin(t)]; }); W.box([...V, [cx, cz]], y - .22, y, '#dddbd5'); W.cap([...V, [cx, cz]], y - .22, '#cfcdc7', 0, { up: false }); W.wall(V.slice().reverse(), y, y + 1.05, '#55686c', K.GLOW, { p: .06 }); W.wall(V, y, y + 1.05, '#55686c', K.GLOW, { p: .06 }); }
    W.belt(TW, .6, Y1, Y1 + 1.3, '#e9e8e3'); W.block([[3031, 312], [3043, 313], [3043, 340], [3031, 339.5]], Y1, Y1 + 4.5, '#dad9d3', K.SEAM, { p: .6, solid: false });
    W.block([[3011, 327], [3026, 328], [3024, 347], [3010, 346]], top, top + .15, '#c9c3b4', K.PAVE, { p: 1, solid: false }); W.block([[3013, 330], [3023, 330.8], [3022, 340], [3012.4, 339.4]], top + .15, top + .2, '#3f8fa3', 0, { solid: false });
    for (let i = 0; i < 26; i++) { const t = i / 26, y = H(3056, 378) + (H(3063, 352) + .3 - H(3056, 378)) * (i + 1) / 26, p = mix([3053, 377.5], [3059.5, 355], t), q = mix([3053, 377.5], [3059.5, 355], (i + 1) / 26); W.block([p, [p[0] + 2.6, p[1] + .6], [q[0] + 2.6, q[1] + .6], q], y - .5, y, '#8b8882', K.CONC); }
  }
  await W.breathe();

  // ---------------------------------------------------------------- 619 Ponce: four timber storeys; Scout: a white grid of about twenty
  {
    const g4 = sp({ bw: 4.6, fh: 4.5, ww: 3.6, wh: 3.5, sill: .5, panes: 2, rows: 2, bar: .07, glass: '#20302f', frame: '#39423f', mir: .34, lit: .5 }), g0 = sp({ bw: 4.6, fh: 4.9, ww: 4, wh: 4.1, sill: .1, panes: 2, rows: 2, bar: .08, glass: '#1c2324', frame: '#22282a', lit: -.8 });
    const A = [[2757, 149.8], [2822.2, 154.7], [2817.6, 207.5], [2755.6, 203]]; W.tower(A, -13.5, -8.8, () => null, '#b9b0a2', { k: K.CONC, p: 3, lid: null, solid: false }); W.tower(A, -8.8, -3.9, () => g0, '#b9bcb0', { lid: null, solid: false }); W.tower(A, -3.9, 9.6, () => g4, '#bcc0b4', { lid: '#b7b5ae', bottom: -20 }); W.belt(A, .3, 9.6, 10.5, '#c8cabf'); W.belt(A, .25, -4.1, -3.7, '#c8cabf');
    W.block([[2763, 170], [2810, 173.5], [2808, 192], [2762, 189]], 9.6, 12.6, '#6b6f70', K.SEAM, { p: .5, solid: false });
    const grid = sp({ bw: 4.1, fh: 3.1, ww: 2.9, wh: 2.1, sill: .55, panes: 2, rows: 1, bar: .07, glass: '#1c2327', frame: '#3b4043', mir: .26, lit: .4 });
    const B = [[2757, 213], [2812.4, 217], [2810.8, 236], [2780.4, 233.7], [2778.8, 254], [2754.6, 252.2]], y0 = -3.9, y1 = 58.4;
    W.tower(B, -14, y0, () => g0, '#c9c3b7', { lid: null, solid: false }); W.tower(B, y0, y1, () => grid, (i) => (i % 2 ? '#dcd7cc' : '#a8a399'), { lid: '#bebbb3', bottom: -20 }); W.belt(B, .2, y1, y1 + 1.2, '#dcd7cc');
    const R = orient(B); for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = Math.round(l / 4.1); for (let k = 0; k <= n; k++) { const s = Math.min(Math.max(l * k / n, .25), l - .25), c = [p[0] + t[0] * s, p[1] + t[1] * s], o = [t[1] * .35, -t[0] * .35], e = [t[0] * .25, t[1] * .25]; W.wall([[c[0] - e[0], c[1] - e[1]], [c[0] - e[0] + o[0], c[1] - e[1] + o[1]], [c[0] + e[0] + o[0], c[1] + e[1] + o[1]], [c[0] + e[0], c[1] + e[1]]], y0, y1, '#e2ddd2'); } }
    W.block([[2762, 220], [2800, 222.8], [2799, 230.5], [2761.5, 228]], y1, y1 + 4, '#a9a69d', K.SEAM, { p: .6, solid: false });
  }
  await W.breathe();

  // ---------------------------------------------------------------- the two-storey shops by the west drive, behind red folded metal
  {
    const S2 = sp({ bw: 8, fh: 4.6, ww: 6.6, wh: 3.4, sill: .2, panes: 5, rows: 2, bar: .08, glass: '#1e2426', frame: '#1b1d1f', lit: -.8 });
    const A = [[2754.6, 273.4], [2838.4, 279.3], [2835.4, 320.5], [2754.1, 316]], B = [[2754.1, 316], [2835.4, 320.5], [2832.2, 359.7], [2778.1, 355.5], [2776.8, 372], [2756, 370.6]];
    W.tower(A, -15, -4.8, () => null, '#8b867c', { k: K.CONC, p: 3, lid: null, solid: false }); W.tower(A, -4.8, 1.2, () => null, '#9c2f1e', { k: K.RIB, p: .45, lid: '#a8a59b', bottom: -20 });
    W.tower(B, -15, -5.2, (i) => (i === 2 || i === 4 ? S2 : null), '#a7b09d', { k: K.CONC, p: 3, lid: null, solid: false }); W.tower(B, -5.2, .8, () => null, '#b9c2ad', { k: K.RIB, p: .6, lid: '#c5c3bb', bottom: -20 });
    // tall letters cut off by the screen's edge, as on the drive: plain white capitals
    const q = [2837.15, 299.6]; W.letters('PONCE CITY MARKET', [q[0], -4.3, q[1]], [.073, -.997], 4.2, .12, '#e4ded0', 0, 0, { flat: true, gap: .1, wide: .86 });
    for (let i = 0; i < 4; i++) { const s = 284 + i * 8.6, x = 2838.1 - (s - 279.3) * .073 + .08; W.quad([x - .5, -9, s + 6.8], [x, -9, s], [x, -5.6, s], [x - .5, -5.6, s + 6.8], '#1d2224', K.GLOW, { p: .9 }); }
  }
  await W.breathe();

  // ---------------------------------------------------------------- 725 Ponce: a frame of grey concrete, glass behind it, the glass box to the south
  {
    const g = sp({ bw: 9, fh: 4.4, ww: 7.6, wh: 3.1, sill: .55, panes: 5, rows: 2, bar: .07, glass: '#182329', frame: '#4c5357', wall: 2, mir: .36, lit: .4 }), curtain = sp({ bw: 2.6, fh: 4.4, ww: 2.6, wh: 4.4, sill: 0, panes: 1, rows: 1, bar: .07, glass: '#26475c', frame: '#8ba0ab', mir: .62, lit: .3 }), lobby = sp({ bw: 6, fh: 7, ww: 5.6, wh: 6.2, sill: .1, panes: 3, rows: 3, bar: .08, glass: '#1d262a', frame: '#2a2f32', lit: -.7 });
    const A = [[3071.3, 263.4], [3098.3, 249.5], [3127.1, 305.4], [3124.8, 349.4], [3094.4, 349.4], [3096.4, 311.8]], C2 = '#8c8a85';
    W.tower(A, -8, 6, () => lobby, C2, { lid: null, solid: false }); W.tower(A, 6, 50, () => g, C2, { lid: null, solid: false }); W.tower(A, 50, 53.4, () => null, C2, { k: K.CONC, p: 4.5, lid: '#d3d1ca', bottom: -20 }); W.belt(A, .35, 5.7, 6.4, C2, K.CONC);
    W.block([[3091, 277], [3106, 279], [3118, 304], [3114, 330], [3102, 330], [3101, 304]], 53.4, 58.8, '#b3b1aa', K.RIB, { p: .5, solid: false });
    const B = [[3094.4, 349.4], [3124.8, 349.4], [3123.8, 372.4], [3093.6, 371]]; W.tower(B, 5.6, 32.4, (i) => (i === 2 ? curtain : i === 0 ? null : g), C2, { k: K.CONC, p: 4.4, lid: '#cbc9c2' }); W.cap(orient(B), 5.6, '#77746d', 0, { up: false }); W.belt(B, .5, 32, 33.2, C2, K.CONC);
    for (const p of [[3095.2, 370], [3108.5, 370.6], [3122.8, 371.2], [3095.6, 357], [3123.2, 357]]) W.block([[p[0] - .5, p[1] - .5], [p[0] + .5, p[1] - .5], [p[0] + .5, p[1] + .5], [p[0] - .5, p[1] + .5]], -7, 5.6, C2, K.CONC);
    // the low part towards the trail with its roof terrace, and the plaza's planters
    const D = [[3077, 296.5], [3089.6, 298.5], [3096.6, 312], [3095.2, 340], [3086.5, 339], [3079, 318]]; W.tower(D, -3, 8.2, () => sp({ bw: 6, fh: 5.4, ww: 5.4, wh: 4.4, sill: .2, panes: 4, rows: 2, bar: .07, glass: '#1d262a', frame: '#33393c', lit: -.6 }), '#77756f', { lid: '#8c7156', lidK: K.DECK }); W.rail([D[0], D[1]], 8.2); W.rail([D[3], D[4], D[5], D[0]], 8.2);
    for (const [x, z, w, d] of [[3066, 270, 3, 7], [3071.5, 283, 3, 8], [3074, 345, 8, 3], [3086, 352, 3, 7], [3074, 358, 7, 3], [3089, 364, 3, 5]]) { const y = H(x, z); W.block([[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]], y - .6, y + .55, '#9a968d', K.CONC, { lid: '#4d4230' }); for (let i = 0; i < 4; i++) W.shrub(x + (w > d ? (i - 1.5) * w / 4.4 : 0), z + (w > d ? 0 : (i - 1.5) * d / 4.4), .8, 1.1, i % 2 ? '#5d6b3a' : '#8a7a45', y + .4); }
    // the grocery under the roof gardens to the east
    const Ks = [[3127.1, 305.4], [3165.2, 299.8], [3162.1, 375.7], [3123.7, 373.6]]; const shop = sp({ bw: 6.4, fh: 7, ww: 5.2, wh: 4.3, sill: .9, panes: 6, rows: 4, bar: .07, glass: '#151b1e', frame: '#23272a', wall: 1, lit: .5 }), WB = '#d8d4c8';
    W.tower(Ks, -9, .6, (i) => (i === 0 ? lobby : null), WB, { k: K.BRICK, lid: null, bottom: -20 }); W.tower(Ks, .6, 7.6, (i) => (i === 0 ? lobby : i === 3 ? null : shop), WB, { k: K.BRICK, lid: null, solid: false }); W.tower(Ks, 7.6, 8.4, () => null, '#b9b4a6', { k: K.CONC, p: 4, lid: '#6b6a45', lidK: K.GRASS, solid: false });
    // North Avenue's side: the door at the top of the hill under a dark canopy, panels of colour down the wall
    { const at = (u, d) => { const t = u / 38.5; return [3123.7 + 38.4 * t - .055 * d, 373.6 + 2.1 * t + d]; }, b = (u0, u1, d, y0, y1, c, k = 0) => W.block([at(u0, .02), at(u1, .02), at(u1, d), at(u0, d)], y0, y1, c, k, { solid: false });
      b(27, 37, .12, -4, 1.4, '#1c2225'); b(26.4, 37.6, 1.7, 1.35, 1.75, '#23272a'); for (let i = 0; i < 4; i++) b(27.5 + i * 2.4, 29.4 + i * 2.4, .16, -3.5, 1, '#3c525c'); const q = at(32, 1.75); W.word('GROCERY', [q[0], 2.35, q[1] + .02], [1, .055], 1.1, '#e9e6dc', 0);
      ['#c9573a', '#e0b04a', '#3f7c86', '#2f3e57', '#b8c4a2', '#d98f6a'].forEach((c, i) => b(1.5 + i * 3.9, 5 + i * 3.9, .06, -2.4 + i * .42, -.2 + i * .12, c)); }
    { const p = [3146, 302.4], r = [-.989, .146]; W.word('GROCERY', [p[0], 4.6, p[1] - .15], r, 2.2, '#8a8780', 0); }
  }
  await W.breathe();

  // ---------------------------------------------------------------- the Ford factory of 1914, now lofts
  {
    const BR = '#7c3527', CR = '#cfc7b4', w3 = sp({ bw: 6.1, fh: 5.1, ww: 4.5, wh: 3.5, sill: .9, panes: 12, rows: 7, tri: 3, bar: .04, glass: '#2a3236', frame: '#a9aca6', trim: '#cfc7b4', lintel: .25, ledge: .3, wall: 1, lit: .5 }), wa = sp({ bw: 6.1, fh: 6.4, ww: 4.7, wh: 3.5, sill: .8, panes: 12, rows: 7, tri: 3, bar: .04, glass: '#2a3236', frame: '#a9aca6', trim: '#cfc7b4', lintel: 2, ledge: .3, wall: 1, lit: .5 }), low = sp({ bw: 6.1, fh: 4.4, ww: 4.6, wh: 3.3, sill: .2, panes: 4, rows: 2, bar: .08, glass: '#1f2527', frame: '#23282a', trim: '#cfc7b4', lintel: .4, wall: 1, lit: -.6 }), grey = sp({ bw: 6.1, fh: 5.1, ww: 4.4, wh: 3.3, sill: .9, panes: 8, rows: 4, bar: .05, glass: '#242c30', frame: '#8e9290', wall: 0, lit: .5 });
    const R = [[3040.9, 154.2], [3083.9, 141], [3101.1, 234.1], [3056, 243.2]], rows = [[-9, -7, null], [-7, -2.4, low], [-2.4, 2.7, w3], [2.7, 7.6, w3], [7.6, 13.2, wa]], gr = [[-9, -2.4, null, '#7e7a71'], [-2.4, 2.7, grey, '#8f8a7f'], [2.7, 7.6, grey, '#8f8a7f'], [7.6, 13.2, grey, '#8f8a7f']], pier = { w: 1.3, end: 2, y0: -9, y1: 9.6, c: BR, cap: 1.1, capC: CR };
    W.body(R, (i) => [{ n: 7, rows, pier }, { n: 15, rows: gr, pier: { w: .5, end: .6, y0: -9, y1: 13, c: '#8f8a7f', k: 0 } }, { n: 8, rows, pier }, { n: 15, rows, pier }][i], { c: BR, roof: 12.8, parapet: 13.2, coping: CR, r: .25 });
    W.solid(R, 12.8, -20);
    // pale stone above the arches, stepped in the middle
    for (const i of [0, 3, 2]) { const p = R[i], q = R[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], o = [t[1], -t[0]], f = (s, e) => [p[0] + t[0] * s + o[0] * e, p[1] + t[1] * s + o[1] * e], bl = (s0, s1, y0, y1, e = .06) => W.block([f(s0, e), f(s1, e), f(s1, -.35), f(s0, -.35)], y0, y1, CR, K.STONE, { solid: false }); bl(0, l, 12.05, 13.9); for (let j = 0; j < 9; j++) { const u = (j - 4) / 4.5; bl(l / 2 + u * 8 - .9, l / 2 + u * 8 + .9, 13.85, 13.95 + 1.35 * Math.sqrt(Math.max(0, 1 - u * u))); } bl(0, l, -2.75, -2.3, .12); for (const s of [0, l / 2 - 8, l / 2 + 8, l]) bl(Math.max(0, s - .9), Math.min(l, s + .9), 12.05, 14.5, .14); }
    const u = (a, b) => { const P = mix(R[0], R[3], b), Q = mix(R[1], R[2], b); return mix(P, Q, a); };   // a across, b to the south
    W.tower([u(.34, .06), u(.62, .06), u(.62, .98), u(.34, .98)], 12.8, 15.6, () => sp({ bw: 5, fh: 2.8, ww: 4.4, wh: 2, sill: .4, panes: 5, rows: 2, bar: .05, glass: '#2a3439', frame: '#c9c7be', lit: .5 }), '#c6bda8', { lid: null }); { const a = u(.34, .06), b = u(.62, .06), c = u(.62, .98), d = u(.34, .98), m0 = u(.48, .06), m1 = u(.48, .98); W.quad([b[0], 15.6, b[1]], [m0[0], 17.7, m0[1]], [m1[0], 17.7, m1[1]], [c[0], 15.6, c[1]], '#d8d6cf', K.SEAM, { p: 2.6, t: [[0, 0], [0, 6], [86, 6], [86, 0]].map(([x, y]) => [x, y]) }); W.quad([a[0], 15.6, a[1]], [d[0], 15.6, d[1]], [m1[0], 17.7, m1[1]], [m0[0], 17.7, m0[1]], '#46525a', K.SEAM, { p: 2.6, t: [[0, 0], [86, 0], [86, 6], [0, 6]] }); W.tri([a[0], 15.6, a[1]], [m0[0], 17.7, m0[1]], [b[0], 15.6, b[1]], '#c6bda8'); W.tri([c[0], 15.6, c[1]], [m1[0], 17.7, m1[1]], [d[0], 15.6, d[1]], '#c6bda8'); }
    W.tower([u(.3, .8), u(.96, .82), u(.96, .995), u(.02, .995), u(.02, .86), u(.3, .86)], 12.8, 16.7, () => grey, '#c6bda8', { lid: '#d8d6cf' });
    // the upright sign at the corner of the avenue
    const s0 = u(.985, 0), q = [s0[0] + .5, s0[1] - 1.6]; W.block([[q[0] - .3, q[1] - 1.2], [q[0] + .3, q[1] - 1.2], [q[0] + .3, q[1] + 1.2], [q[0] - .3, q[1] + 1.2]], 1.8, 10.2, '#e6e1d2', 0, { solid: false }); W.block([[q[0] - .36, q[1] - 1.45], [q[0] + .36, q[1] - 1.45], [q[0] + .36, q[1] + 1.45], [q[0] - .36, q[1] + 1.45]], 10.2, 11.5, '#1d2224', 0, { solid: false }); for (const s of [1, -1]) W.word('FORD FACTORY', [q[0] + s * .38, 10.5, q[1]], [0, -s], .62, '#1d2224', 0);
    for (const s of [1, -1]) W.letters('LOFTS', [q[0] + s * .32, 8.55, q[1]], [0, -s], 1.3, .06, '#16181a', 0, 0, { down: true, gap: .2, flat: true });
  }
  await W.breathe();
}
