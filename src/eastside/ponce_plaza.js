// Briarcliff Plaza (1939), the shopping centre at the corner of Ponce de Leon and Highland avenues: two low buildings in pale stone slabs
// with a ribbed steel canopy that runs round their corners, blue fluted corner towers with a red fin, and the Plaza Theatre's neon.
// Plans from the county's aerial of 2024, heights read from the city's street survey and photos (estimated to about 0.3 m).
// Everything here is written over the shop floor at 0; ponce.js lifts each building to its own level on the sloping street.
import { K, spec } from './ponce_kit.js';

const R2 = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], SLAB = '#c3c1b8', STEEL = '#a9afb3', BLUE = '#1d4277', RED = '#a8271f', DARK = '#17191b';
const arc = (cx, cz, r, t0, t1, n = 6) => Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos(t0 + (t1 - t0) * i / n), cz + r * Math.sin(t0 + (t1 - t0) * i / n)]), H2 = Math.PI / 2;

export const lift = (x) => (x < 4056 ? 24.95 : 26.2);

export async function plaza(W, ctx) {
  const { look } = ctx, g = .12, y0 = 0, Y1 = 3.35, Y2 = 4.05, T1 = 6.15;
  const shop = spec(look, { bw: 5.4, fh: 3.35, ww: 4.9, wh: 2.35, sill: .55, panes: 4, rows: 2, bar: .06, glass: '#1f2628', frame: '#1a1c1d', trim: '#4e8b92', ledge: .5, lit: -.85 }), glass = spec(look, { bw: 4, fh: 3.35, ww: 3.7, wh: 2.6, sill: .4, panes: 3, rows: 2, bar: .07, glass: '#20282a', frame: '#23282a', trim: '#23282a', lit: -.85 });
  const bulbs = (P, y) => { for (let i = 0; i < P.length - 1; i++) { const [p, q] = [P[i], P[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.floor(l / .55), o = [(q[1] - p[1]) / l * .04, -(q[0] - p[0]) / l * .04], t = [(q[0] - p[0]) / l * .07, (q[1] - p[1]) / l * .07]; for (let j = 0; j < n; j++) { const x = p[0] + (q[0] - p[0]) * (j + .5) / n + o[0], z = p[1] + (q[1] - p[1]) * (j + .5) / n + o[1]; W.quad([x + t[0], y, z + t[1]], [x - t[0], y, z - t[1]], [x - t[0], y + .13, z - t[1]], [x + t[0], y + .13, z + t[1]], '#ffd9a0', K.GLOW, { p: 1.4 }); } } };
  // the canopy: C its outline, the first n points are its free edge (west to east, then south)
  const canopy = (C, n) => { W.wall(C.slice(0, n), Y1, Y2, STEEL, K.SLAT, { p: .17 }); W.cap(C, Y2, '#b9b8b1', K.ROOF); W.cap(C, Y1, '#d2cfc4', 0, { up: false }); W.solid(C, Y2, Y1); };
  const north = (x, z, t, h, c, k = K.GLOW, q = 1.1, o = {}) => W.letters(t, [x, o.y ?? Y2 + .02, z], [-1, 0], h, .14, c, k, q, { gap: .14, side: '#5f1712', ...o });

  // ---------------------------------------------------------------- the west building: the diner at the corner, small shops behind it
  {
    const A = R2(4025.2, 105.6, 4048.6, 123.4), B = R2(4025.6, 123.4, 4048.4, 160.8);
    for (const R of [A, B]) W.wall([...R, R[0]], -2.2, 0, '#8f8c83', K.CONC, { p: 2.6 });
    W.tower(A, y0, Y1, (i) => (i === 3 ? null : shop), '#8f9a9a', { lid: null, solid: false }); W.tower(A, Y1, T1, () => null, SLAB, { k: K.CONC, p: 1.3, lid: '#d8d7d0', bottom: -5 }); W.belt(A, .06, T1 - .12, T1 + .05, '#a9a79e');
    W.tower(B, y0, Y1, (i) => (i === 1 ? glass : null), '#bdb8ab', { lid: null, solid: false }); W.tower(B, Y1, 5.5, () => null, '#c6c1b3', { k: K.CONC, p: 2.4, lid: '#b4b2aa', bottom: -5 });
    W.wall([[4025.1, 123], [4025.1, 106]], -.1, 5.2, '#1b1e21', 0);
    const C = [[4025.2, 103.9], ...arc(4046.6, 107.5, 3.6, -H2, 0), [4050.2, 131], [4048.6, 131], [4048.6, 105.6], [4025.2, 105.6]]; canopy(C, 9); bulbs(C.slice(0, 9), Y1 + .12); bulbs(C.slice(0, 9), Y2 - .26);
    north(4035, 104.1, 'DINER', 1.15, '#e2362a', K.GLOW, 1.2, { wide: 1.25, gap: .3 }); W.letters('DINER', [4050, Y2 + .02, 4112.6 - 4000], [0, -1], .95, .12, '#e2362a', K.GLOW, 1.2, { gap: .25, side: '#5f1712' });
    W.letters('FOOD', [4050, Y2 + .02, 119.4], [0, -1], .8, .1, '#e2362a', K.GLOW, 1.2, { gap: .25, side: '#5f1712' });
    // the fluted corner, its fin, and the red upright sign over the canopy
    W.block(R2(4043.6, 105, 4049.2, 110.6), 4.05, 7.2, BLUE, K.RIB, { p: .55, solid: false }); W.block(R2(4044.6, 106, 4048.2, 109.6), 7.2, 8, BLUE, K.RIB, { p: .55, solid: false });
    fin(W, 4046.4, 104.6, 4.05, 8.9, 1.6);
    const s = [4048.8, 103.9], box = (y, h, w, c) => W.block([[s[0] - w * .707 - .16, s[1] - w * .707 + .16], [s[0] - w * .707 + .16, s[1] - w * .707 - .16], [s[0] + w * .707 + .16, s[1] + w * .707 - .16], [s[0] + w * .707 - .16, s[1] + w * .707 + .16]], y, y + h, c, 0, { solid: false });
    box(Y2, .5, 1, '#c9c6bd'); box(Y2 + .5, 3.9, .72, RED); box(Y2 + 4.4, .35, .55, RED); box(Y2 + 4.75, .2, .3, RED);
    const n = [.707, -.707]; for (const m of [1, -1]) W.letters('FOOD', [s[0] + n[0] * .24 * m, Y2 + 3.5, s[1] + n[1] * .24 * m], [-n[1] * -1 * m, n[0] * -1 * m].map((v, i) => (i ? -n[0] * m : n[1] * m)), .78, .05, '#fff1dc', K.GLOW, 1.2, { down: true, gap: .16, flat: true });
    W.block(R2(4043.8, 133, 4049, 137.4), -1.2, 6.6, BLUE, K.RIB, { p: .55 });
    W.block(R2(4030, 109, 4033, 111), T1, T1 + 1.2, '#b9b8b2', K.RIB, { p: .3, solid: false }); W.block(R2(4036, 128, 4039, 130), 5.5, 6.6, '#b9b8b2', K.RIB, { p: .3, solid: false });
  }
  await W.breathe();

  // ---------------------------------------------------------------- the east building: the row with the cinema in it
  {
    const A = [[4063.6, 130.4], [4137.6, 130.4], [4137.6, 174.6], [4101.4, 174.6], [4101.4, 153.6], [4063.6, 153.6]], B = R2(4064.4, 160.6, 4101.4, 174.6);
    for (const R of [A, B]) W.wall([...R, R[0]], -2.2, 0, '#8f8c83', K.CONC, { p: 2.6 });
    W.tower(A, y0, Y1, (i) => (i === 0 ? shop : i === 1 || i === 5 ? glass : null), '#8f9a9a', { lid: null, solid: false }); W.tower(A, Y1, T1, () => null, SLAB, { k: K.CONC, p: 1.3, lid: '#dcdbd5', bottom: -5 }); W.belt(A, .06, T1 - .12, T1 + .05, '#a9a79e');
    W.tower(B, y0, 5.4, () => null, '#c6bfae', { k: K.CONC, p: 2.6, lid: '#dcdbd5', bottom: -5 });
    const C = [...arc(4065, 132, 3.4, Math.PI, 1.5 * Math.PI), ...arc(4136.2, 132, 3.4, -H2, 0), [4139.6, 141], [4137.6, 141], [4137.6, 130.4], [4063.6, 130.4], [4063.6, 134], [4061.6, 134]]; canopy([...C], 15); W.wall([[4061.6, 134], [4061.6, 132]], Y1, Y2, STEEL, K.SLAT, { p: .17 }); bulbs(C.slice(0, 15), Y1 + .3);
    W.block(R2(4131.4, 129.8, 4138.2, 136.2), 4.05, 7.3, BLUE, K.RIB, { p: .55, solid: false }); W.block(R2(4132.6, 131, 4137, 135), 7.3, 8, BLUE, K.RIB, { p: .55, solid: false }); fin(W, 4137.4, 129.4, 4.05, 9.1, 1.6);
    for (const [x, t] of [[4120, 'RECORDS'], [4108.6, 'BOOKS'], [4085.5, 'PIZZA'], [4074, 'COFFEE']]) W.word(t, [x, 4.5, 130.22], [-1, 0], .95, '#c3c1b8', 1, false);
    for (const [x, z] of [[4071, 138], [4082, 146], [4113, 143], [4126, 141], [4112, 164], [4129, 152]]) W.block(R2(x, z, x + 2, z + 1.6), T1, T1 + 1.2, '#b9b8b2', K.RIB, { p: .3, solid: false });
  }
  await W.breathe();

  // ---------------------------------------------------------------- the Plaza Theatre
  {
    const X = 4098, Z = 130.4, AP = 125.4, M = [[X - 6.2, Z], [X - 6.2, 128.4], [X, AP], [X + 6.2, 128.4], [X + 6.2, Z]], b = 3.5, t = 5.75;
    // the front over the roof: stepped flutes in dark blue, ochre and blue
    for (const [w, h, d, c] of [[5.6, 7.2, .2, '#6f6a3a'], [4.5, 8, .45, '#20345c'], [3.4, 8.7, .7, '#8a7a32'], [2.2, 9.3, .95, '#27497f']]) W.block(R2(X - w, Z - d, X + w, Z + 3.2), 4.05, h, c, K.RIB, { p: .55, solid: false });
    W.block(M, b, t, '#8e1f18', 0, { lid: '#3a3735', solid: false }); W.solid(M, t, b); W.cap(M, b, '#efe3c6', K.GLOW, { up: false, p: .7 });
    for (const [p, q, text, sub] of [[[X + 6.2, 128.4], [X, AP], 'NOW SHOWING', 'OPEN LATE'], [[X, AP], [X - 6.2, 128.4], 'DOUBLE FEATURE', 'NOW SHOWING']]) {   // the two white boards: p is the reader's left
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]), r = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-r[1], r[0]], at = (s, e, y) => [p[0] + r[0] * s + n[0] * e, y, p[1] + r[1] * s + n[1] * e], strip = (s0, s1, ya, yb, e, c, pw) => W.quad(at(s0, e, ya), at(s1, e, ya), at(s1, e, yb), at(s0, e, yb), c, K.GLOW, { p: pw });
      strip(.45, l - .5, b + .3, t - .3, .05, '#f1ead2', .75); for (let y = b + .85; y < t - .4; y += .52) strip(.45, l - .5, y, y + .025, .055, '#6d685a', .1);
      for (const [w2, y, h] of [[text, b + 1.12, .52], [sub, b + .46, .52]]) { const c = at(l / 2, .065, y); W.word(w2, c, r, h, '#f1ead2', 1); }
      strip(.1, l - .1, t - .16, t - .06, .05, '#ff5a2a', 1.6); strip(.1, l - .1, b + .06, b + .16, .05, '#ff5a2a', 1.6); strip(.1, l - .1, b - .02, b + .03, .06, '#ffc14a', 1.6); strip(.14, .26, b + .3, t - .3, .05, '#39d06a', 1.4); strip(l - .3, l - .16, b + .3, t - .3, .05, '#39d06a', 1.4);
      const c = at(l / 2, -.2, t + .02); W.letters('THEATRE', c, r, .95, .16, '#ffb43a', K.GLOW, 1.4, { gap: .16, wide: 1.05, side: '#8e1f18' });
    }
    // the fan of blue rays with the name on a mast
    const cy = 5.35, fz = AP + .35, N = 15, P = (a, r, e) => [X - r * Math.cos(a), cy + r * Math.sin(a), fz + e], t0 = .72, t1 = Math.PI - .72;
    W.block(R2(X - .22, fz - .05, X + .22, fz + .5), t, 8.4, '#1b1d20', 0, { solid: false }); W.block(R2(X - .12, fz + .4, X + .12, Z), 7.6, 7.85, '#1b1d20', 0, { solid: false });
    for (let i = 0; i < N; i++) {
      const a = t0 + (t1 - t0) * i / N, c = t0 + (t1 - t0) * (i + 1) / N, m = (a + c) / 2, col = i % 2 ? '#1c3f86' : '#152e66';
      for (const [e, s] of [[0, 1], [.28, -1]]) { const V = [P(c, 2.5, e), P(a, 2.5, e), P(a, 4.55, e), P(c, 4.55, e)]; if (s < 0) V.reverse(); W.quad(...V, col, K.GLOW, { p: .35 }); const w = .012, V2 = [P(m + w * 1.6, 2.5, e - s * .03), P(m - w * 1.6, 2.5, e - s * .03), P(m - w, 4.62, e - s * .03), P(m + w, 4.62, e - s * .03)]; if (s < 0) V2.reverse(); W.quad(...V2, '#dfe9ff', K.GLOW, { p: 1.5 }); }
      W.quad(P(a, 4.55, 0), P(a, 4.55, .28), P(c, 4.55, .28), P(c, 4.55, 0), '#2a59a8', 0);
    }
    const name = 'PLAZA', da = .31; for (let i = 0; i < 5; i++) { const a = H2 + (i - 2) * da * -1; const q = P(a, 3.08, -.1); letter(W, name[i], q, H2 - a, 1.02); }
    // the doors under it: a tiled recess with the ticket window in the middle
    W.quad([X + 5, g, Z - .04], [X - 5, g, Z - .04], [X - 5, b, Z - .04], [X + 5, b, Z - .04], '#2b2622', 0); for (const x of [-3.6, -1.9, 1.9, 3.6]) W.quad([X + x + .7, g, Z - .08], [X + x - .7, g, Z - .08], [X + x - .7, g + 2.3, Z - .08], [X + x + .7, g + 2.3, Z - .08], '#ffcf8f', K.GLOW, { p: .7 });
    W.block([[X - .8, Z], [X - .8, Z - .8], [X - .4, Z - 1.3], [X + .4, Z - 1.3], [X + .8, Z - .8], [X + .8, Z]], -.4, g + 1.05, '#4e8b92', K.BRICK); W.block([[X - .7, Z], [X - .7, Z - .75], [X - .35, Z - 1.2], [X + .35, Z - 1.2], [X + .7, Z - .75], [X + .7, Z]], g + 1.05, g + 2.4, '#ffe0ae', K.GLOW, { p: .6, solid: false });
  }
  for (const [x, z] of [[4031, 102.6], [4046, 102.4], [4073, 103.6], [4095, 103.6], [4117, 103.6], [4136, 103.8]]) W.lamp(x, z, ctx.heightAt(x, z) - lift(x), { globe: 1, h: 4.6 });

  function fin(W2, x, z, ya, yb, w) { const V = [[0, ya], [w, ya], [w, yb - .9], ...Array.from({ length: 6 }, (_, i) => [w * Math.cos(i / 5 * H2), yb - .9 + .9 * Math.sin(i / 5 * H2)]).slice(1)]; for (const [s, e] of [[1, -.16], [-1, .16]]) for (let i = 1; i < V.length - 1; i++) { const q = (v) => [x + e, v[1], z + w - v[0] - .4], T3 = [q(V[0]), q(V[i]), q(V[i + 1])]; if (s > 0) T3.reverse(); W2.tri(...T3, RED); } for (let i = 1; i < V.length; i++) { const p = V[i], q = V[(i + 1) % V.length], f = (v, e) => [x + e, v[1], z + w - v[0] - .4]; W2.quad(f(p, .16), f(p, -.16), f(q, -.16), f(q, .16), '#c23a2c', K.GLOW, { p: .25 }); } }
  // one letter of the fan, turned by a about its foot, seen from the north
  function letter(W2, c, q, a, h) { const at2 = W2.quad; W2.quad = (A, B, C2, D, ...r) => { const f = (p) => { const u = -(p[0] - q[0]), v = p[1] - q[1]; return [q[0] - (u * Math.cos(a) + v * Math.sin(a)), q[1] + v * Math.cos(a) - u * Math.sin(a), p[2]]; }; at2(f(A), f(B), f(C2), f(D), ...r); }; W2.letters(c, q, [-1, 0], h, .12, '#ff4a52', K.GLOW, 1.5, { side: '#7d1d2a' }); W2.quad = at2; }
}
