// Inside Ponce City Market: the Central Food Hall on the ground floor, the gallery round its open middle, the stairs up to the terrace and
// the trail. Read from photos of the hall (round white columns with a black foot, collars and beams of red steel, black dome lamps,
// dark boards); the column grid is the one of the fronts, where the stalls stand is our own arrangement. Local frame: ponce_market.js.
import { K, L, RL, F, CO, SI, spec } from './ponce_kit.js';

const E = [CO, SI], WE = [-CO, -SI];
const WHITE = '#d9d4c6', BLACK = '#191a1c', RED = '#9c3a22', IRON = '#17181a', BOARD = '#5c4a39';
export const DOORS = { north: [41, 44.6], south: [[57.3, 61.6], [84.4, 88.7]], up: [71, 75], head: -5.35, upHead: 3.5 };   // where one walks in: a from, to
const A0 = 36.2, A1 = 104, B0 = .62, B1 = 42.08, G = F[1], C = .04, V = [49.26, 14.6, 89.95, 28.8], WELL = [63.2, 38.7, 75.6, B1];   // the room, the void, the stair well to the terrace

export async function hall(W, ctx) {
  const { look } = ctx, at = (a, b, y) => { const q = L(a, b); return [q[0], y, q[1]]; }, hole = (r) => RL(r[0], r[1], r[2], r[3]).reverse();
  const box = (a0, b0, a1, b1, y0, y1, c, k = 0, o = {}) => W.block(RL(a0, b0, a1, b1), y0, y1, c, k, { solid: false, ...o }), beam = (a0, b0, y0, a1, b1, y1, w, c) => W.beam(at(a0, b0, y0), at(a1, b1, y1), w, c);
  const inner = spec(look, { bw: 6.83, fh: 4.9, ww: 4.9, wh: 3.4, sill: .75, panes: 12, rows: 7, tri: 3, bar: .05, glass: '#aebfc6', frame: '#33383a', wall: 1, trim: '#8d8678', lit: .02, mir: .5 });
  W.room(true);
  // floors and ceiling
  W.cap(RL(A0, B0 - .3, A1, B1 + .32), F[0] + .03, BOARD, K.DECK);
  W.cap(RL(A0, B0, A1, B1), G, '#6a5745', K.DECK, { holes: [hole(V)] }); W.cap(RL(A0, B0, A1, B1), G - .42, '#c9c3b5', 0, { up: false, holes: [hole(V)] });
  W.cap(RL(A0, B0, A1, B1), C, '#d3cdbf', 0, { up: false, holes: [hole(WELL)] });
  { const R = RL(...V); W.wall([...R, R[0]].reverse(), G - .6, G + .02, IRON); }
  { const R = RL(...WELL); W.wall([R[0], R[3]].reverse(), C, 4.86, WHITE); W.wall([R[0], R[1]].reverse(), C, 4.86, WHITE); W.wall([R[1], R[2]].reverse(), C, 4.86, RED, K.RIB, { p: .25 }); W.cap(R, 4.86, '#d3cdbf', 0, { up: false }); }
  // the walls from inside, with the doors cut out
  const n0 = L(A1, B0), n1 = L(A0, B0), s0 = L(A0, B1), s1 = L(A1, B1), BR = '#8f6252', door = (a0, a1, y0, y1) => [a0, a1, y0, y1];
  for (const [y0, y1, d] of [[F[0], G, 1], [G, C, 0]]) {
    const u = (a) => (a - 52.3) / 6.886 * 6.83;
    W.holed(n0, n1, y0, y1, d ? [door(A1 - DOORS.north[1], A1 - DOORS.north[0], F[0] - 1, DOORS.head)] : [], BR, K.WIN, { p: inner.row + .3, uv: [u(A1), u(A0), 0, 4.9] });
    W.holed(s0, s1, y0, y1, d ? DOORS.south.map(([a, b]) => door(a - A0, b - A0, F[0] - 1, DOORS.head)) : [], BR, K.WIN, { p: inner.row + .6, uv: [(A0 - 35.7) / 6.782 * 6.83, (A1 - 35.7) / 6.782 * 6.83, 0, 4.9] });
  }
  W.holed(L(WELL[0], B1), L(WELL[2], B1), C, 4.86, [door(DOORS.up[0] - WELL[0], DOORS.up[1] - WELL[0], C - 1, DOORS.upHead)], BR, K.BRICK);
  W.wall([L(A0, B0), L(A0, B1)], F[0], C, '#33383b', K.RIB, { p: .3 }); W.wall([L(A1, B1), L(A1, B0)], F[0], C, '#8f6252', K.BRICK);
  // steel frames round the openings hide the thickness of the wall
  const frame = (a0, a1, b0, b1, y0, y1) => { for (const a of [a0 - .12, a1 - .06]) box(a, b0, a + .18, b1, y0, y1 + .18, IRON); box(a0 - .12, b0, a1 + .12, b1, y1, y1 + .18, IRON); W.cap(RL(a0, b0, a1, b1), y1, IRON, 0, { up: false }); };
  frame(...DOORS.north, .2, .75, F[0], DOORS.head); for (const d of DOORS.south) frame(...d, 41.95, 42.6, F[0], DOORS.head); frame(...DOORS.up, 41.95, 42.6, F[2], DOORS.upHead);
  for (const [a, b, s] of [[DOORS.north[0], .3, 1], [DOORS.north[1], .3, 1], [57.3, 42.5, -1], [61.6, 42.5, -1], [84.4, 42.5, -1], [88.7, 42.5, -1]]) { box(a - .04, Math.min(b, b + s * 1.3), a + .04, Math.max(b, b + s * 1.3), F[0] + .05, F[0] + 2.5, '#2c3133'); }   // door leaves that stand open
  await W.breathe();

  // columns: white, the lower part black, a flat head under the ceiling
  const CA = Array.from({ length: 9 }, (_, k) => 42.48 + 6.782 * k), CB = [7.5, V[1], 21.7, V[3], 35.9];
  for (const a of CA) for (const b of CB) {
    const q = L(a, b), mid = b === 21.7 && a > V[0] && a < V[2];
    W.lathe(q[0], q[1], [[.52, F[0]], [.52, F[0] + 1.9], [.5, F[0] + 1.9], [.5, G - .42]], 12, WHITE); W.lathe(q[0], q[1], [[.53, F[0]], [.53, F[0] + 1.9], [.505, F[0] + 1.92]], 12, BLACK);
    W.lathe(q[0], q[1], [[.46, G - .42], [.46, C - .75], [.8, C - .28], [1.15, C - .26], [1.15, C]], 12, WHITE); W.lathe(q[0], q[1], [[.475, G], [.475, G + 1.5], [.45, G + 1.52]], 12, BLACK);
    ctx.collide.addCircle(q[0], q[1], .52, { top: C, bottom: F[0] - 1, id: 'es_ponce:column' });
    if (mid) {   // the collar and the red beams across the void
      W.lathe(q[0], q[1], [[.5, G - .5], [1.15, G - .5], [1.15, G - .06], [.5, G - .04]], 14, RED); W.lathe(q[0], q[1], [[1.05, G - .035], [.5, G - .03]], 14, '#e8e2d2');
      for (const b1 of [V[1], V[3]]) box(a - .14, Math.min(b1, b + Math.sign(b1 - b)), a + .14, Math.max(b1, b + Math.sign(b1 - b)), G - .46, G - .1, RED);
      box(a + 1, b - .14, a < 82 ? a + 5.8 : V[2], b + .14, G - .46, G - .1, RED); if (a < 50) box(V[0], b - .14, a - 1, b + .14, G - .46, G - .1, RED);
    }
  }
  for (const b of CB) box(A0, b - .3, A1, b + .3, C - .3, C - .004, '#cdc7b8', 0);
  for (const b of [4.2, 11, 32.6]) { const p = at(A0, b, G - .85), q = at(A1, b, G - .85); W.tube(p, q, .2, 8, '#d6d2c6'); } for (const b of [10.5, 33]) W.tube(at(A0, b, C - .7), at(A1, b, C - .7), .24, 8, '#d6d2c6');   // ducts
  await W.breathe();

  // rails of the gallery, open where the stairs arrive
  const rail = (a0, b0, a1, b1, y) => { for (const h of [1.06, .72, .4, .1]) beam(a0, b0, y + h, a1, b1, y + h, h > 1 ? .09 : .04, IRON); const n = Math.max(1, Math.round(Math.hypot(a1 - a0, b1 - b0) / 1.7)); for (let i = 0; i <= n; i++) beam(a0 + (a1 - a0) * i / n, b0 + (b1 - b0) * i / n, y, a0 + (a1 - a0) * i / n, b0 + (b1 - b0) * i / n, y + 1.06, .06, IRON); W.solidBar([L(a0, b0), L(a1, b1)], .12, y + 1.1, y - .6, { walkable: false }); };
  const e = .12; rail(V[0], V[1] - e, V[2], V[1] - e, G); rail(V[0], V[3] + e, V[2], V[3] + e, G); rail(V[0] - e, 18.2, V[0] - e, V[3], G); rail(V[2] + e, V[1], V[2] + e, 25.2, G);
  // stairs: 24 steps of 20 cm; from the floor to the gallery at both ends of the void, from the gallery up to the terrace
  const stair = (a0, a1, b0, b1, y0, y1, n = 24) => {
    for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (i + 1) / n, s0 = a0 + (a1 - a0) * i / n, s1 = a0 + (a1 - a0) * (i + 1) / n, l = Math.min(s0, s1), h = Math.max(s0, s1); W.block(RL(l, b0, h, b1), y - .42, y, '#b9b2a2', K.CONC, { lid: '#c4bdac' }); const e0 = s0 - Math.sign(a1 - a0) * .012, f = s0 + (s1 - s0) * .12; if (i % 3 === 0) box(Math.min(e0, f), b0 + .02, Math.max(e0, f), b1 - .02, y - .17, y + .012, RED); }
    for (const b of [b0 + .05, b1 - .05]) { beam(a0, b, y0 + 1.1, a1, b, y1 + 1.05, .08, IRON); beam(a0, b, y0 + .6, a1, b, y1 + .55, .04, IRON); for (let i = 0; i <= 5; i++) { const t = i / 5, y = y0 + (y1 - y0) * t; beam(a0 + (a1 - a0) * t, b, y, a0 + (a1 - a0) * t, b, y + 1.07, .05, IRON); } for (let i = 0; i < 6; i++) { const t0 = i / 6, t1 = (i + 1) / 6; W.solidBar([L(a0 + (a1 - a0) * t0, b), L(a0 + (a1 - a0) * t1, b)], .1, y0 + (y1 - y0) * t1 + 1, y0 + (y1 - y0) * t0 - .4, { walkable: false }); } }
  };
  stair(V[0] + 7.4, V[0], 14.9, 18.1, F[0] + .03, G); stair(V[2] - 7.4, V[2], 25.3, 28.5, F[0] + .03, G);
  stair(63.4, 70.8, 38.9, 41.9, G, F[2] + .02); box(70.8, 38.75, WELL[2], B1 + .3, F[2] - .4, F[2] + .02, '#6a5745', 0, { lidK: K.DECK, solid: true }); rail(WELL[0] + .1, 38.8, WELL[2] - .1, 38.8, F[2]);
  { const q = L(66.6, 38.62); W.word('TO THE TRAIL', [q[0], G + 2.75, q[1]], WE, .55, '#e0b13a', 1); beam(63.4, 38.66, C, 63.4, 38.66, G + 3.3, .03, IRON); }
  await W.breathe();

  // stalls: a counter, a back wall, a lit sign over it; north side looks south (f = 1), south side north
  const stall = (a0, a1, b, f, t, c, tile) => {
    const y = F[0] + .03, bk = b - f * 3.6, lo = (u, v) => [Math.min(u, v), Math.max(u, v)], [c0, c1] = lo(b, b - f * .8), [k0, k1] = lo(bk, bk - f * .2), [s0, s1] = lo(b + f * .12, b - f * .25), r = f > 0 ? E : WE;
    W.block(RL(a0, c0, a1, c1), y, y + 1.05, tile, K.SLAT, { p: .12, lid: '#cfc9ba' }); W.block(RL(a0, k0, a1, k1), y, G - .45, c, K.PLAIN); for (const a of [a0 - .08, a1 - .08]) W.block(RL(a, Math.min(bk, b), a + .16, Math.max(bk, b)), y, G - .45, '#3a3d3e', K.RIB, { p: .2 });
    box(a0, s0, a1, s1, G - 1.65, G - .62, c); const m = L((a0 + a1) / 2, b + f * .14); W.word(t, [m[0], G - 1.5, m[1]], r, .74, c, c === '#d9d4c6' ? 1 : 0);
    const P = (a, h) => { const q = L(a, bk + f * .03); return [q[0], h, q[1]]; }, [u0, u1] = f > 0 ? [a0 + .4, a1 - .4] : [a1 - .4, a0 + .4]; W.quad(P(u0, y + 1.75), P(u1, y + 1.75), P(u1, y + 2.6), P(u0, y + 2.6), '#ffd9a0', K.GLOW, { p: 3 });   // the menu
    for (let a = a0 + .7; a < a1 - .4; a += 1.15) { const q = L(a, b + f * .75); W.lathe(q[0], q[1], [[.2, y], [.03, y + .05], [.03, y + .68], [.17, y + .7], [.17, y + .76], [.01, y + .77]], 6, f > 0 ? RED : IRON); }
    for (let a = a0 + 1.2; a < a1; a += 2.1) lamp(a, b - f * .2, G - 1.75, .2, RED, G - .45);
  };
  const lamp = (a, b, y, r, c, top) => { const q = L(a, b); W.lathe(q[0], q[1], [[r, y], [r * .86, y + r * .45], [r * .42, y + r * .85], [r * .14, y + r * .95], [.015, y + r * 1.3]], 10, c); W.tube([q[0], y + r, q[1]], [q[0], top, q[1]], .015, 3, IRON); W.cap(Array.from({ length: 10 }, (_, i) => [q[0] + r * .93 * Math.cos(i * .6283), q[1] + r * .93 * Math.sin(i * .6283)]), y + .03, '#ffe7bd', K.GLOW, { up: false, p: 6 }); };
  const X = (k, d = .75) => [CA[k] + d, CA[k + 1] - d];
  for (const [k, t, c, i] of [[1, 'NOODLES', '#7a2419', '#b9482a'], [2, 'TEA', '#2e5f55', '#3f7d6f'], [3, 'FISH', '#234a66', '#d9d4c6'], [4, 'BURGERS', '#1d1f21', '#8a5a34'], [5, 'PIZZA', '#8c2f22', '#d9d4c6'], [6, 'BAKERY', '#d9d4c6', '#8a5a34'], [7, 'TACOS', '#2b2f31', '#c98a2c']]) stall(...X(k), 6.6, 1, t, c, i);
  for (const [k, t, c, i] of [[0, 'BOOKS', '#33485a', '#8a5a34'], [3, 'ICE CREAM', '#7fa9a5', '#d9d4c6'], [4, 'COFFEE', '#1d1f21', '#8a5a34'], [5, 'RECORDS', '#7a2419', '#2b2f31'], [7, 'BAR', '#2e3a33', '#5a4030']]) stall(...X(k), 36.9, -1, t, c, i);
  await W.breathe();
  // long tables in the open middle, small ones on the gallery
  const table = (a0, b0, a1, b1, y, c = '#7b5a3c') => { box(a0, b0, a1, b1, y + .72, y + .79, c, K.DECK); for (const a of [a0 + .3, a1 - .3]) box(a - .05, b0 + .15, a + .05, b1 - .15, y, y + .72, IRON); W.solid(RL(a0, b0, a1, b1), y + .78, y - .2); };
  const bench = (a0, b0, a1, b1, y) => { box(a0, b0, a1, b1, y + .42, y + .47, '#6a4c33', K.DECK); for (const a of [a0 + .3, a1 - .3]) box(a - .03, b0 + .05, a + .03, b1 - .05, y, y + .42, IRON); };
  const y = F[0] + .03; for (const a of [58.4, 65.2, 72]) for (const b of [17.6, 24.9]) { table(a, b, a + 4.2, b + 1, y); bench(a, b - .62, a + 4.2, b - .22, y); bench(a, b + 1.22, a + 4.2, b + 1.62, y); }
  for (const [a, b] of [[44.8, 10.8], [53, 10.8], [60, 10.8], [67, 10.8], [74, 10.8], [81, 10.8], [45.4, 32.4], [52.6, 32.4], [67, 32.4], [73.5, 32.4], [93.5, 21], [93.5, 32.4]]) for (const yy of [y, G]) { if (yy === G && a > 93) continue; const q = L(a, b); W.lathe(q[0], q[1], [[.28, yy], [.05, yy + .06], [.05, yy + .7], [.48, yy + .72], [.48, yy + .76], [.01, yy + .765]], 10, yy === G ? IRON : '#8a6a4a'); ctx.collide.addCircle(q[0], q[1], .48, { top: yy + .76, bottom: yy - .3, id: 'es_ponce:table' }); for (const s of [-.85, .85]) { const p = L(a + s, b + .1); W.lathe(p[0], p[1], [[.18, yy], [.03, yy + .05], [.03, yy + .42], [.19, yy + .44], [.19, yy + .48], [.01, yy + .485]], 6, RED); } }
  // lamps: big black domes over the void, red ones under the gallery and along the walls
  for (const a of CA.slice(1, 8)) for (const b of [18, 25.2]) lamp(a + 3.4, b, G + 1.5, .62, BLACK, C); for (const a of CA) for (const b of [11, 32.4]) { lamp(a + 2.2, b, G - 1.75, .26, RED, G - .42); lamp(a + 2.2, b, C - 1.6, .3, b < 20 ? RED : BLACK, C); }
  { const q = L(69.6, 21.7 - .02); W.word('FOOD HALL', [q[0], G - 1.9, q[1] + .02], E, .95, '#1b1d1f', 4); const p = L(69.6, 21.66); W.word('FOOD HALL', [p[0], G - 1.9, p[1]], WE, .95, '#1b1d1f', 4); for (const a of [68, 71.2]) beam(a, 21.69, G - .95, a, 21.69, G - .46, .03, IRON); }
  W.room(false);
}

// What stops and carries people in the north range: the house around the hall, its floors and its walls with the doors
export function hallSolids(W) {
  const s = (a0, b0, a1, b1, y0, y1, o) => W.solid(RL(a0, b0, a1, b1), y1, y0, o), T = 28.5, D = DOORS, N0 = 0, N1 = B0, S0 = B1, S1 = 42.7;
  s(0, 0, A0, S1, -20, T); s(A1, 0, 170.9, S1, -20, T); s(A0, 0, A1, S1, -20, F[0] + .03);
  s(A0, 0, WELL[0], S1, C, T); s(WELL[2], 0, A1, S1, C, T); s(WELL[0], 0, WELL[2], WELL[1], C, T); s(WELL[0], WELL[1], WELL[2], S1, 4.86, T); s(WELL[0], S0, D.up[0], S1, C, 4.9); s(D.up[1], S0, WELL[2], S1, C, 4.9); s(D.up[0], S0, D.up[1], S1, D.upHead, 4.9);
  s(A0, N0, D.north[0], N1, F[0], C); s(D.north[1], N0, A1, N1, F[0], C); s(D.north[0], N0, D.north[1], N1, D.head, C);
  let a = A0; for (const [d0, d1] of D.south) { s(a, S0, d0, S1, F[0], C); s(d0, S0, d1, S1, D.head, C); a = d1; } s(a, S0, A1, S1, F[0], C);
  for (const r of [[A0, N1, V[0], S0], [V[2], N1, A1, S0], [V[0], N1, V[2], V[1]], [V[0], V[3], V[2], S0]]) s(...r, G - .42, G);
}
