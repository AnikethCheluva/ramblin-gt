// What the eight MARTA stations share: sign colours, wall pairs, name bands, hanging signs and boards, the rail between tracks.
import { END, BED } from '../parts.js';

export const { PI, sin, cos, min, max, abs } = Math, L = -PI / 2, R = PI / 2;   // headings: 0 = -z, R = +x, PI = +z, L = -x
export const ORANGE = '#B9502C', BLUE = '#2B6CA3', STEEL = '#A9ABAA';
export const TO = { ns: { 1: 'Southbound', '-1': 'Northbound' }, ew: { 1: 'Westbound', '-1': 'Eastbound' } };
export const SW = 2.4, SH = 0.45;                                          // every hung sign: two fit in a row of the kit's canvas
export const DOTS = { ns: ['Red', 'Gold'], ew: ['Blue', 'Green'] };

// ------------------------------------------------------------------ what every station has
// Both long walls at x = +-W.
export function sides(p, W, z0, z1, y0, y1, color, kind, o) { p.wall(-W, z1, -W, z0, y0, y1, color, kind, o); p.wall(W, z0, W, z1, y0, y1, color, kind, o); }
// Orange (blue) name bands on the walls at +-W, every `zs`.
export function names(S, W, y, zs, { w = 2.4, h = 0.45, bg = ORANGE, off = 0.03 } = {}) {
  for (const z of zs) { S.p.sign(S.name, -W + off, y, z, R, w, h, { bg }); S.p.sign(S.name, W - off, y, z, L, w, h, { bg }); }
}
// Signs with the direction over each edge, arrival boards and exit signs. x: { 1: ..., '-1': ... } = over which line.
export function overhead(S, net, x, y, top, zs, boards, p = S.p, put = (b) => b) {
  for (const d of [1, -1]) {
    for (const z of zs) p.hang(TO[net][d], x[d], y, z, 0, 1.9, 0.36, top, DOTS[net]);
    for (const z of boards) S.boards.push(...p.board(x[d], y - 0.05, z, net, d, top).map(put));
  }
}
// Posts and an orange top rail between two tracks (nobody can reach it).
export function midRail(p, kit, color = '#B5562E', z = END, step = 4.2) {
  kit.box(0, 0.95, 0, 0.12, 0.14, 2 * z, color, { shade: false, bottom: true });
  for (let k = -z + 2; k < z; k += step) kit.box(0, BED, k, 0.09, 0.95 - BED, 0.09, '#1C1D20', { shade: false, top: false, bottom: false });
}

export const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const arcPts = (x, y, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => [x + cos(a0 + (a1 - a0) * i / n) * r, y + sin(a0 + (a1 - a0) * i / n) * r]);
