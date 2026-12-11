// The tall neighbours of the park and the BeltLine, finished between 2023 and 2024: the Fourth Ward Offices (Olson Kundig:
// glass boxes behind stacked, shifted bands of black louvers, a bridge between them), the Forth hotel (Morris Adjmi: a concrete
// diagrid that cuts the corners, on a brick base) and the stepped brick flats of Overline Residences (Morris Adjmi).
// Outlines: OpenStreetMap. Storeys: published counts. Bands, steps and grid: read from photographs (S/east/beltline/beltline.md).
import { circle, ccw } from '../landmarks/skyline.js';
import { M, ccwRing } from './beltline_look.js';

export const TOWN_IDS = ['w1139043888', 'w1139043887', 'w1229184073', 'w1229184074', 'w1139043886'];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const flat = (Q) => ccw(Q.flat());
// the outward normal of each side of a ring of points, and the ring moved in (d > 0)
const normals = (Q) => { const c = Q.reduce((o, p) => [o[0] + p[0] / Q.length, o[1] + p[1] / Q.length], [0, 0]); return Q.map((a, i) => { const b = Q[(i + 1) % Q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; return (a[0] - c[0]) * n[0] + (a[1] - c[1]) * n[1] > 0 ? n : [-n[0], -n[1]]; }); };
const inset = (Q, d) => { const N = normals(Q), n = Q.length; return Q.map((p, i) => { const a = N[(i + n - 1) % n], b = N[i], c = 1 + a[0] * b[0] + a[1] * b[1]; return [p[0] - d * (a[0] + b[0]) / c, p[1] - d * (a[1] + b[1]) / c]; }); };
// the sides of a ring (all, or those in `only`), storeys counted from v0
function skin(k, Q, y0, y1, v0 = y0, only = null) {
  const N = normals(Q);
  Q.forEach((a, i) => { if (only && !only.includes(i)) return; const b = Q[(i + 1) % Q.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); k.quad([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [N[i][0], 0, N[i][1]], [[0, y0 - v0], [L, y0 - v0], [L, y1 - v0], [0, y1 - v0]]); });
}
const hedge = (k, a, b, n, y, d = 0.5) => { k.style(M.LEAF, '#4E6234'); k.box(ccwRing([...a, ...b, b[0] - n[0] * d, b[1] - n[1] * d, a[0] - n[0] * d, a[1] - n[1] * d]), y, y + 0.75); };

// ---------------------------------------------------------------- the offices
const FLOOR = 4.1, BASE = 6.5, TOP = BASE + 9 * FLOOR;
// Q: four corners; bands: [side, from, to (shares of its length), first floor, last floor, how far out]
function office(k, Q, bands, hut) {
  const N = normals(Q), black = '#1D1E20';
  k.style(M.GLASS, '#2A3B44', 1.5); skin(k, inset(Q, 0.2), BASE, TOP, BASE);
  for (const [i, t0, t1, f0, f1, out] of bands) {
    const a = mix(Q[i], Q[(i + 1) % 4], t0), b = mix(Q[i], Q[(i + 1) % 4], t1), n = N[i], e = (p, d) => [p[0] + n[0] * d, p[1] + n[1] * d], R = [e(a, 0.3), e(b, 0.3), e(b, out), e(a, out)], y0 = BASE + f0 * FLOOR - 0.35, y1 = BASE + f1 * FLOOR + (f1 > 8 ? 1 : -0.45), r = ccwRing(R.flat());
    k.style(M.FINS, '#26343B', 1); skin(k, R, y0, y1, BASE + f0 * FLOOR);
    k.style(M.STEEL, black); k.cap(r, y1); k.cap(r, y0, false);
    const g = R.slice(2).map((p) => [p[0] + n[0] * 0.08, p[1] + n[1] * 0.08]); for (const y of [y0 + 0.2, y1 - 0.2]) k.beam([g[0][0], y, g[0][1]], [g[1][0], y, g[1][1]], 0.4);
  }
  const r = flat(Q);
  k.style(M.STEEL, black); k.cap(flat(inset(Q, 0.2)), BASE, false);
  k.style(M.CON, '#D4D3CE'); k.cap(flat(inset(Q, 0.2)), TOP); k.style(M.STEEL, black); skin(k, hut, TOP, TOP + 4); k.style(M.CON, '#8F908E'); k.cap(flat(hut), TOP + 4);
  // the lobby set back under it, round columns, the garage's slabs on the street side
  k.style(M.GLASS, '#2A363B', 1.5); skin(k, inset(Q, 4.5), -7, BASE);
  const c = inset(Q, 1.2); k.style(M.CON, '#A9A69F');
  c.forEach((a, i) => { const b = c[(i + 1) % 4], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9); for (let j = 0; j < n; j++) { const p = mix(a, b, j / n); k.walls(circle(p[0], p[1], 0.48, 8), -8, BASE); k.round(p[0], p[1], 0.5, BASE, -8); } });
  k.style(M.PLAIN, '#2B2C2D'); skin(k, inset(Q, 0.9), -8, 2.5);
  k.style(M.CON, '#B4B1A9'); for (const [y0, y1] of [[-2.6, -1.4], [1.5, 2.7]]) { skin(k, Q, y0, y1); k.cap(r, y0, false); } k.cap(r, 2.7);
  k.solid(flat(inset(Q, 4.5)), TOP, -8); k.solid(r, 2.7, -9); k.solid(r, TOP, BASE);
}
function offices(k) {
  const One = [[3176.2, 686], [3146.8, 636.6], [3178.8, 617.7], [3208.5, 667.2]], Two = [[3192, 713.5], [3242.2, 684.7], [3260.8, 716.7], [3210.6, 745.5]];
  const hut = (Q, a, b) => { const p = (s, t) => mix(mix(Q[0], Q[1], s), mix(Q[3], Q[2], s), t); return [p(a, 0.3), p(b, 0.3), p(b, 0.62), p(a, 0.62)]; };
  // One: side 0 the street, 1 north, 2 the trail, 3 the plaza
  office(k, One, [[0, 0, 1, 0, 6, 1.3], [0, 0.06, 1.02, 6, 9, 2.2], [1, -0.04, 0.7, 2, 5, 1.6], [1, 0, 0.2, 5, 9, 1], [2, 0.1, 1, 0, 9, 1.3], [2, 0.04, 0.8, 3, 6, 2.4], [3, 0, 0.25, 6, 9, 1.4]], hut(One, 0.25, 0.72));
  // Two: side 0 the plaza, 1 the trail, 2 the wood, 3 the street
  office(k, Two, [[3, 0, 0.94, 0, 3, 1.3], [3, -0.02, 1.05, 3, 6, 2.6], [3, 0.1, 1, 6, 9, 1.5], [2, 0, 1, 0, 3, 1.2], [2, -0.02, 0.96, 3, 6, 2.6], [2, 0, 1.02, 6, 9, 1.5], [1, 0.12, 1.02, 3, 6, 2.8], [1, 0.36, 1, 6, 9, 1.5], [0, 0, 0.4, 0, 3, 1.4], [0, 0.45, 1.02, 3, 6, 2.2]], hut(Two, 0.3, 0.8));
  // the three floors between them: louvers to the street, glass and cross bracing to the trail, a garden on the roof
  const L = [[3176.2, 686], [3196.8, 674.3], [3212.5, 701.7], [3192, 713.5]], y0 = BASE + 3 * FLOOR, y1 = y0 + 3 * FLOOR, r = flat(L), N = normals(L), P = (s, t) => mix(mix(L[0], L[1], s), mix(L[3], L[2], s), t);
  k.style(M.GLASS, '#2E4249', 1.5); skin(k, L, y0, y1, y0, [1]); k.style(M.FINS, '#26343B', 1); skin(k, L.map((p, i) => [p[0] + N[3][0] * (i % 3 ? 0 : 0.9), p[1] + N[3][1] * (i % 3 ? 0 : 0.9)]), y0 - 0.3, y1 + 0.9, y0, [3]);
  k.style(M.STEEL, '#1D1E20'); k.cap(r, y0, false); k.style(M.PAVER, '#8C847A'); k.cap(r, y1); k.solid(r, y1, y0);
  k.style(M.STEEL, '#59656A'); const q = (t, y) => { const p = P(1, t); return [p[0] + N[1][0] * 0.12, y, p[1] + N[1][1] * 0.12]; }; for (let i = 0; i < 4; i++) { const a = i / 4, b = a + 0.25; k.beam(i % 2 ? q(a, y1 - 0.4) : q(a, y0 + 0.4), i % 2 ? q(b, y0 + 0.4) : q(b, y1 - 0.4), 0.32); }
  for (const [s, t, w, h] of [[0.15, 0.1, 0.3, 0.18], [0.6, 0.06, 0.3, 0.2], [0.2, 0.42, 0.22, 0.25], [0.62, 0.4, 0.28, 0.16], [0.3, 0.76, 0.5, 0.14]]) { const c = ccwRing([P(s, t), P(s + w, t), P(s + w, t + h), P(s, t + h)].flat()); k.style(M.PLAIN, '#3A3B3C'); k.walls(c, y1, y1 + 0.5); k.style(M.LEAF, '#5B6E3A'); k.box(c, y1 + 0.5, y1 + 1.3); }
}

// ---------------------------------------------------------------- the hotel: rows of two storeys, the corners cut back at every other row
function hotel(k) {
  const F = [[3113.4, 629.4], [3142.6, 675.8], [3112.4, 705.4], [3071.2, 641.8]], base = 6.6, row = 6.7, W = 8.8, n = 4, m = 2, rows = 6;
  k.style(M.FLAT, '#7A5F50', 3); skin(k, F, base - 12.6 - 3.15, base, base - 12.6); k.style(M.CON, '#A09484'); skin(k, inset(F, -0.12), base, base + 0.9); k.cap(flat(inset(F, -0.12)), base + 0.9); k.solid(flat(F), base + 0.9, -12);
  // local axes: a along the front to the park, b back to the pool
  const A = F[3], l = Math.hypot(F[0][0] - A[0], F[0][1] - A[1]), a = [(F[0][0] - A[0]) / l, (F[0][1] - A[1]) / l], b = [-a[1], a[0]], s0 = (l - n * W) / 2, P = (s, t, y) => [A[0] + a[0] * (s0 + s) + b[0] * (2 + t), y, A[1] + a[1] * (s0 + s) + b[1] * (2 + t)];
  const X = n * W, Z = m * W, y0 = base + 1.6, ring = (c) => [[c, 0], [X - c, 0], [X, c], [X, Z - c], [X - c, Z], [c, Z], [0, Z - c], [0, c]], at = (c, y, o = 0) => ring(c).map(([s, t]) => { const p = P(s + (s > X / 2 ? o : -o) * (s < 0.1 || s > X - 0.1), t + (t > Z / 2 ? o : -o) * (t < 0.1 || t > Z - 0.1), y); return p; });
  const cut = (r) => (r % 2 ? 0.05 : W / 2 - 0.05), cx = P(X / 2, Z / 2, 0);
  const face = (p, q, r, t) => { const u = q.map((v, i) => v - p[i]), v = t.map((w, i) => w - p[i]); let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const L = Math.hypot(...N); if (L < 1e-3) return; N = N.map((w) => w / L); if ((p[0] - cx[0]) * N[0] + (p[2] - cx[2]) * N[2] < 0) N = N.map((w) => -w); const lu = Math.hypot(q[0] - p[0], q[2] - p[2]), e = 3.2 / 3.35; k.quad([p, q, r, t], N, [[0, 0], [lu, 0], [lu, row * e], [0, row * e]]); };
  for (let r = 0; r < rows; r++) { const B = at(cut(r), y0 + r * row), T = at(cut(r + 1), y0 + (r + 1) * row); k.style(M.GLASS, '#33464F', 1.5); B.forEach((p, i) => { const j = (i + 1) % 8; face(p, B[j], T[j], T[i]); }); }
  // slab edges, then the diagonals in front of the glass
  const con = '#B9B0A2';
  for (let h = 0; h <= rows * 2; h++) { const f = h / 2, r = Math.floor(f), c = f === r ? cut(r) : (cut(r) + cut(r + 1)) / 2, Q = at(c, y0 + f * row, 0.5).map((p) => [p[0], p[2]]); k.style(M.CON, con); skin(k, Q, y0 + f * row - 0.28, y0 + f * row + 0.12); k.cap(flat(Q), y0 + f * row - 0.28, false); k.cap(flat(Q), y0 + f * row + 0.12); }
  const O = 0.55, side = (s) => (d, y) => [P(d, -O, y), P(X + O, d, y), P(d, Z + O, y), P(-O, d, y)][s];
  k.style(M.CON, '#C6BDAE');
  for (const s of [0, 1, 2, 3]) for (let r = 0; r < rows; r++) for (let i = 0; i < (s % 2 ? m : n); i++) { const q = side(s), lo = y0 + r * row, hi = lo + row, mid = (i + 0.5) * W, ends = [i * W, (i + 1) * W]; for (const e of ends) k.beam(r % 2 ? q(e, lo) : q(mid, lo), r % 2 ? q(mid, hi) : q(e, hi), 0.85); }
  for (const r of [0, 2, 4, 6]) { const T = at(cut(r), y0 + r * row, O); for (const i of [1, 3, 5, 7]) k.beam(T[i], T[(i + 1) % 8], 0.7); }
  const top = y0 + rows * row, hut = [P(7, 5, 0), P(X - 7, 5, 0), P(X - 7, Z - 4, 0), P(7, Z - 4, 0)].map((p) => [p[0], p[2]]); k.style(M.STEEL, '#4A4C4D'); skin(k, hut, top, top + 3.4); k.style(M.CON, '#8F908E'); k.cap(flat(hut), top + 3.4);
  k.style(M.STEEL, '#3A3A39'); const core = inset(ring(W / 2).map(([s, t]) => { const p = P(s, t, 0); return [p[0], p[2]]; }), 0.4); skin(k, core, base + 0.8, y0); k.solid(flat(at(0.05, 0).filter((_, i) => i % 2).map((p) => [p[0], p[2]])), top, base);
  // the pool on the roof of the base, with its umbrellas
  const box = (s0, s1, t0, t1) => ccwRing([P(s0, t0, 0), P(s1, t0, 0), P(s1, t1, 0), P(s0, t1, 0)].flatMap((p) => [p[0], p[2]])), y = base + 0.9;
  k.style(M.POOL, '#3F8C96'); k.cap(box(6, 29, Z + 17, Z + 25), y + 0.08); k.style(M.LEAF, '#5B6E3A'); for (const q of [[2, 4, Z + 10, Z + 26], [31, 33, Z + 6, Z + 24], [6, 29, Z + 6, Z + 7.5]]) k.box(box(...q), y, y + 1.1);
  for (let i = 0; i < 6; i++) { const c = P(8 + i * 3.8, Z + 12, 0), q = circle(c[0], c[2], 1.6, 8); k.style(M.UMBRELLA, '#E9E4D8'); k.loft(q, y + 2.2, q.map((v, j) => (j % 2 ? c[2] : c[0]) + (v - (j % 2 ? c[2] : c[0])) * 0.05), y + 2.9); }
}

// ---------------------------------------------------------------- the flats: a three storey base along the park, a slab of 18 storeys, a wing that steps down to the north
function flats(k) {
  const O = [3101.8, 718.6], a = [-0.739, 0.674], b = [-0.674, -0.739], P = (s, t) => [O[0] + a[0] * s + b[0] * t, O[1] + a[1] * s + b[1] * t], H = 3.15, y0 = -6.4, red = '#87503F';
  const F = [[3045, 770.4], [3036.2, 767.2], [3038.6, 653.2], [3042.5, 650.6], [3054.2, 648.4], [3101.8, 718.6]], pod = y0 + 3.6 * 3, N = normals(F);
  k.style(M.FLAT, '#6A4A3D', 3); skin(k, F, y0 - 3.15 * 2, pod, y0); k.style(M.CON, '#8B857B'); skin(k, inset(F, -0.1), pod, pod + 0.5); k.cap(flat(inset(F, -0.1)), pod + 0.5); k.solid(flat(F), pod + 0.5, -14);
  for (const i of [1, 2]) { const q = (t) => mix(F[i], F[i + 1], t); hedge(k, q(0.03), q(0.47), N[i], pod + 0.5, 0.9); hedge(k, q(0.53), q(0.97), N[i], pod + 0.5, 0.9); }   // the gardens on its roof
  const v0 = pod - 3.15 * 3, up = (n) => v0 + H * n, block = (Q, n, seed) => { k.style(M.FLAT, red, seed); skin(k, Q, pod - 0.2, up(n) + 0.9, v0); k.style(M.CON, '#C9C7C1'); k.cap(flat(Q), up(n) + 0.35); const I = inset(Q, 0.3); k.style(M.CON, '#8F6A58'); const M2 = normals(Q); Q.forEach((p, i) => { const j = (i + 1) % Q.length; k.quad([[p[0], up(n) + 0.9, p[1]], [Q[j][0], up(n) + 0.9, Q[j][1]], [I[j][0], up(n) + 0.9, I[j][1]], [I[i][0], up(n) + 0.9, I[i][1]]], [0, 1, 0], [[0, 0], [1, 0], [1, 0.3], [0, 0.3]]); k.quad([[I[i][0], up(n) + 0.3, I[i][1]], [I[j][0], up(n) + 0.3, I[j][1]], [I[j][0], up(n) + 0.9, I[j][1]], [I[i][0], up(n) + 0.9, I[i][1]]], [-M2[i][0], 0, -M2[i][1]], [[0, 0], [1, 0], [1, 0.6], [0, 0.6]]); }); k.solid(flat(Q), up(n) + 0.9, pod); };
  block([P(0, 0), P(76, 0), P(76, 20.5), P(-2.95, 20.5)], 18, 1);
  const hut = [P(24, 6), P(52, 6), P(52, 14), P(24, 14)]; k.style(M.STEEL, '#4A4C4D'); skin(k, hut, up(18), up(18) + 3.6); k.style(M.CON, '#8F908E'); k.cap(flat(hut), up(18) + 3.6);
  for (let i = 0; i < 7; i++) { const t0 = 20.5 + i * 6, t1 = t0 + 6, e = -0.144, n = 17 - 2 * i; block([P(e * t0, t0), P(27, t0), P(27, t1), P(e * t1, t1)], n, 2 + i); hedge(k, P(e * t1 + 1, t1 - 0.5), P(26, t1 - 0.5), b, up(n) + 0.35, 0.8); }
}

export async function town(ctx, k) {
  offices(k); if (ctx.due()) await ctx.rest();
  hotel(k); if (ctx.due()) await ctx.rest();
  flats(k);
}
