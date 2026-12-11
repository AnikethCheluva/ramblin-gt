// What stands in the Historic Fourth Ward Park and its skatepark: falls, boulders, lamps, benches, the playground, the solar
// shades. Places from the 2022 county aerial and the 2018/19 lidar (S/east/beltline/beltline.md).
import { circle, ccw } from '../landmarks/skyline.js';
import { M, tuft } from './beltline_look.js';
import { WALLS, POND, LIPS } from './fourth_ward_data.js';

const YW = -13.85, hash = (a) => { let t = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b); t ^= t >>> 13; t = Math.imul(t, 0xc2b2ae35); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
// a walk over a line of points: [x, z, tx, tz] every gap metres
function* along(P, gap, from = 0) {
  let s = from;
  for (let i = 2; i < P.length; i += 2) {
    const dx = P[i] - P[i - 2], dz = P[i + 1] - P[i - 1], L = Math.hypot(dx, dz);
    for (; s < L; s += gap) yield [P[i - 2] + dx * s / L, P[i - 1] + dz * s / L, dx / L, dz / L];
    s -= L;
  }
}
const tube = (k, P, w, hex, kind = M.STEEL) => { k.style(kind, hex); for (let i = 1; i < P.length; i++) k.beam(P[i - 1], P[i], w); };
const post = (k, x, z, y0, y1, r, hex, kind = M.STEEL, n = 8) => { k.style(kind, hex); const c = circle(x, z, r, n); k.walls(c, y0, y1); k.cap(c, y1); };
// a flat thing on four corners [x, y, z], th thick
function slab(k, C, th, top, under) {
  const dn = C.map(([x, y, z]) => [x, y - th, z]), uv = [[0, 0], [4, 0], [4, 4], [0, 4]];
  k.style(...top); k.quad(C, [0, 1, 0], uv); k.style(...under); k.quad(dn, [0, -1, 0], uv);
  const cx = C.reduce((a, c) => a + c[0], 0) / 4, cz = C.reduce((a, c) => a + c[2], 0) / 4;
  C.forEach((a, i) => { const j = (i + 1) % 4, b = C[j], n = [(a[0] + b[0]) / 2 - cx, 0, (a[2] + b[2]) / 2 - cz], l = Math.hypot(n[0], n[2]); k.quad([dn[i], dn[j], b, a], n.map((v) => v / l), uv); });
}
function boulder(k, x, z, y, r, s) {
  const q = circle(x, z, r, 7).map((v, i) => v + (hash(s * 31 + i) - 0.5) * r * 0.6), c = [x, z], up = q.map((v, i) => c[i & 1] + (v - c[i & 1]) * (0.55 + 0.2 * hash(s + i)));
  k.style(M.PLAIN, ['#8B857B', '#9C958A', '#7C766E', '#948673'][(hash(s) * 4) | 0]); k.loft(q, y - 0.3, q, y + r * 0.4); k.loft(q, y + r * 0.4, up, y + r * 0.85); k.cap(ccw(up), y + r * 0.85);
  if (r > 0.45) k.round(x, z, r * 0.85, y + r * 0.85, y - 1);
}
// water running down the wall nearest to (x, z), about w metres wide, from the wall's top to y; to: where it falls
function fall(k, x, z, w, y, to) {
  let best = null, bd = 1e9;
  for (const q of WALLS) if (q.lip) for (let i = 0; i < q.p.length; i += 2) { const d = Math.hypot(q.p[i] - x, q.p[i + 1] - z); if (d < bd) { bd = d; best = [q, i / 2]; } }
  const [q, i0] = best, hi = (i) => Math.max(q.l[i], q.r[i]);
  let a = i0, b = i0, L = 0;
  const step = (i, j) => Math.hypot(q.p[i * 2] - q.p[j * 2], q.p[i * 2 + 1] - q.p[j * 2 + 1]);
  while (L < w) { const A = a > 0, B = b < q.l.length - 1; if (B) { L += step(b, b + 1); b++; } if (A && L < w) { L += step(a, a - 1); a--; } if (!A && !B) break; }
  for (let i = a; i < b; i++) {
    const p = [q.p[i * 2], q.p[i * 2 + 1]], o = [q.p[i * 2 + 2], q.p[i * 2 + 3]], l = Math.hypot(o[0] - p[0], o[1] - p[1]) || 1;
    let n = [-(o[1] - p[1]) / l, (o[0] - p[0]) / l]; if ((to[0] - p[0]) * n[0] + (to[1] - p[1]) * n[1] < 0) n = [-n[0], -n[1]];
    const top = Math.min(hi(i), hi(i + 1)) - 0.5, e = (v, d, h) => [v[0] + n[0] * d, h, v[1] + n[1] * d];
    if (top < y + 0.5) continue;
    k.style(M.CON, '#B9B3A7'); k.quad([e(p, 0.2, top), e(o, 0.2, top), e(o, 0.55, top), e(p, 0.55, top)], [0, 1, 0], [[0, 0], [l, 0], [l, 0.3], [0, 0.3]]); k.quad([e(p, 0.55, top - 0.15), e(o, 0.55, top - 0.15), e(o, 0.55, top), e(p, 0.55, top)], [n[0], 0, n[1]], [[0, 0], [l, 0], [l, 0.2], [0, 0.2]]);
    k.style(M.FALL, '#8FA3A6'); k.quad([e(p, 0.75, y), e(o, 0.75, y), e(o, 0.5, top - 0.02), e(p, 0.5, top - 0.02)], [n[0], 0, n[1]], [[i * 1.6, y], [i * 1.6 + l, y], [i * 1.6 + l, top], [i * 1.6, top]]);
  }
}

export function furnish(ctx, k, R, F, y) {
  const way = (id) => Array.from(ctx.world.roads.find((r) => r.id === id)?.pts || []);
  // ---------------------------------------------------------------- the pond
  fall(k, 2993.6, 587.5, 4.5, -13.3, [2992, 595]);
  fall(k, 3033.5, 611, 5, YW, [3028, 618]);
  fall(k, 2953.5, 655, 9, -12.05, [2960, 653]);
  for (const [P, y0, y1] of [[[[2990.4, 594.5], [2994.3, 595]], -13.6, -13.25], [[[2988.9, 600.6], [2992.9, 601.6]], YW, -13.55]]) { const [a, b] = P; k.style(M.FALL, '#8FA3A6'); k.quad([[a[0], y0, a[1] + 0.35], [b[0], y0, b[1] + 0.35], [b[0], y1, b[1]], [a[0], y1, a[1]]], [0, 0.4, 0.9], [[0, y0], [4, y0], [4, y1], [0, y1]]); }
  let i = 0;
  for (const [x, z, tx, tz] of along([...POND, POND[0], POND[1]], 1.15)) {   // rushes at the edge of the water, boulders between
    i++;
    const s = hash(i), u = 0.5 + 1.6 * hash(i + 500), px = x + tz * u, pz = z - tx * u, h = y(px, pz);   // (the ring runs so that -normal is the bank)
    if (h === null || h > -12.75) continue;
    if (s > 0.94) boulder(k, px, pz, h, 0.35 + 0.5 * hash(i + 90), i); else if (s < 0.62) tuft(F, px, h, pz, 0.7 + 0.7 * hash(i + 7), i);
  }
  for (const [x, z, r] of [[2955.6, 649.2, 0.9], [2957.4, 650.2, 0.6], [2960, 648, 0.8], [2963, 652.4, 0.5], [2959.8, 660.3, 0.9], [2957, 658.6, 0.7], [2955, 653.2, 0.5]]) { const h = y(x, z); if (h !== null) boulder(k, x, z, h, r, i++); }
  i = 900;
  for (const [x, z] of along([3005, 746, 3011, 739, 3015, 732, 3017, 727, 3017, 719, 3015.4, 711, 3012, 703, 3009, 699], 1.3)) { const h = y(x + hash(i) - 0.5, z); i++; if (h !== null) boulder(k, x, z, h, 0.3 + 0.35 * hash(i), i); }
  // the fountain that stirs the pond
  for (const [r0, r1, h0, h1] of [[0.15, 0.5, 0, 1.5], [0.5, 1.1, 1.5, 1.7], [1.1, 1.7, 1.7, 0.02]]) { k.style(M.FALL, '#AEBFC2'); k.loft(circle(2983, 717, r0, 12), YW + h0, circle(2983, 717, r1, 12), YW + h1); }
  // pale bands across the pond walk, lamps and benches beside the walks
  const lights = (id, gap, off, from = 6) => { let n = 0; for (const [x, z, tx, tz] of along(way(id), gap, from)) { const s = n++ % 2 ? 1 : -1; for (const e of [s, -s]) { const px = x - tz * off * e, pz = z + tx * off * e, h = y(px, pz), c = y(x, z); if (h === null || c === null || Math.abs(h - c) > 0.6) continue; k.lamp(px, pz, h, [tz * e, -tx * e], 3.9); break; } } };
  const seats = (id, gap, off, from) => { let n = 0; for (const [x, z, tx, tz] of along(way(id), gap, from)) { const s = n++ % 2 ? 1 : -1; for (const e of [s, -s]) { const px = x - tz * off * e, pz = z + tx * off * e, h = y(px, pz), c = y(x, z); if (h === null || c === null || Math.abs(h - c) > 0.35) continue; k.bench(px, pz, h, [tx * e, tz * e], 2, '#7F6144'); break; } } };
  // the plaza of the amphitheatre: pale bands and a medallion in the brown paving (2022 aerial)
  const inlay = (p, w = 0.42) => { for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2], e = [(b[0] - a[0]) / l * w * 0.2, (b[1] - a[1]) / l * w * 0.2], q = [[a[0] + n[0] - e[0], a[1] + n[1] - e[1]], [b[0] + n[0] + e[0], b[1] + n[1] + e[1]], [b[0] - n[0] + e[0], b[1] - n[1] + e[1]], [a[0] - n[0] - e[0], a[1] - n[1] - e[1]]], Y = q.map((v) => y(v[0], v[1])); if (Y.includes(null)) continue; k.style(M.CON, '#CFC8BA'); k.quad(q.map((v, j) => [v[0], Math.max(...Y) + 0.02, v[1]]), [0, 1, 0], [[0, 0], [l, 0], [l, w], [0, w]]); } };
  const bow = (x, z, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [x + r * Math.cos(t), z + r * Math.sin(t)]; });
  inlay([[2975, 741.5], ...bow(2978.6, 737.1, 2.25, 175, 365, 12), [2978.4, 743]]); inlay(bow(2978.6, 737.1, 0.68, 0, 360, 12), 0.3);
  inlay([[2978.1, 736.5], [2976.6, 733]], 0.35); inlay([[2979.3, 736.8], [2983, 735.3]], 0.35);
  inlay([[2969, 737.3], [2971.2, 735], ...bow(2986.5, 716.5, 24.1, 121.5, 93, 12), [2986.5, 740.3], [2986.6, 743.5]]); inlay(bow(2986.5, 716.5, 27.2, 130, 91, 12), 0.3);
  for (const id of ['w182470301', 'w741961715', 'w182470300']) { lights(id, 24, 1.95); seats(id, 38, 2.1, 16); for (const [x, z, tx, tz] of along(way(id), 11, 5)) { const h = y(x, z), b = k.band([x - tz * 1.45, z + tx * 1.45], [x + tz * 1.45, z - tx * 1.45], 0.5), Y = [0, 2, 4, 6].map((j) => y(b[j], b[j + 1])); if (h === null || Y.includes(null) || Math.hypot(x - 2978.6, z - 737) < 9) continue; k.style(M.CON, '#CFC8BA'); k.quad(Y.map((v, j) => [b[j * 2], v + 0.02, b[j * 2 + 1]]), [0, 1, 0], [[0, 0], [0.5, 0], [0.5, 3], [0, 3]]); } }
  for (const id of ['w496236708', 'w182470296', 'w182470304', 'w182470303', 'w824056110', 'w182529836', 'w182529858', 'w182529845', 'w182529846', 'w182529850', 'w182529838', 'w182529859']) { lights(id, 27, 2.6); seats(id, 41, 2.5, 20); }
  // curved benches on the promenade, rows of stone at the north gate
  for (const [x, z, r, a0, a1] of [[3031, 647.5, 5, 200, 280], [2961.6, 569.8, 3.3, 20, 160]]) for (let j = 0; j < 6; j++) { const f = (q, rr) => { const a = (a0 + (a1 - a0) * q / 6) * Math.PI / 180; return [x + rr * Math.cos(a), z + rr * Math.sin(a)]; }, h = y(...f(j + 0.5, r)); if (h === null) continue; const q = ccw([...f(j, r - 0.25), ...f(j + 1, r - 0.25), ...f(j + 1, r + 0.25), ...f(j, r + 0.25)]); k.style(M.CON, '#C3BCAE'); k.box(q, h - 0.3, h + 0.46); k.solid(q, h + 0.46, h - 1); }
  for (const x of [2945.2, 2969.6]) for (let z = 408; z < 422; z += 4.6) { const h = y(x, z); if (h === null) continue; const q = [x - 0.3, z - 1.3, x + 0.3, z - 1.3, x + 0.3, z + 1.3, x - 0.3, z + 1.3]; k.style(M.GRANITE, '#A29A8C'); k.box(q, h - 0.4, h + 0.5); k.solid(q, h + 0.5, h - 1); }

  // ---------------------------------------------------------------- the playground
  const g = (x, z) => y(x, z) ?? 0.6;
  { // timber and steel pergola with benches
    const h = g(2966.5, 824) + 0.02, C = [[2961.4, 822.2], [2971.4, 820.6], [2972, 825.4], [2962, 827]];
    for (const t of [0, 0.5, 1]) for (const [a, b] of [[C[0], C[1]], [C[3], C[2]]]) { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; post(k, x, z, g(x, z) - 0.4, h + 2.9, 0.1, '#4A4E50'); k.round(x, z, 0.2, h + 2.9, h - 1); }
    for (const [a, b] of [[C[0], C[1]], [C[3], C[2]]]) tube(k, [[a[0], h + 2.95, a[1]], [b[0], h + 2.95, b[1]]], 0.18, '#4A4E50');
    for (let j = 0; j <= 16; j++) { const t = j / 16, f = (a, b, o) => [a[0] + (b[0] - a[0]) * t + o * 0.1, h + 3.1, a[1] + (b[1] - a[1]) * t + o * 0.6]; tube(k, [f(C[0], C[1], -1), f(C[3], C[2], 1)], 0.11, '#9A7448', M.PLAIN); }
    k.bench(2964.5, 824.6, g(2964.5, 824.6), [0.987, -0.158], 2.4); k.bench(2969, 823.9, g(2969, 823.9), [0.987, -0.158], 2.4);
  }
  { // swings
    const a = [2985, 829.6], b = [2990.4, 833], L = Math.hypot(5.4, 3.4), t = [5.4 / L, 3.4 / L], n = [-t[1], t[0]], h = g(2987.7, 831.3), hex = '#2F5E9E';
    tube(k, [[a[0], h + 2.5, a[1]], [b[0], h + 2.5, b[1]]], 0.11, hex);
    for (const p of [a, b, [2987.7, 831.3]]) for (const e of [1, -1]) tube(k, [[p[0], h + 2.5, p[1]], [p[0] + n[0] * e * 1.1, h - 0.2, p[1] + n[1] * e * 1.1]], 0.09, hex);
    for (const s of [0.9, 2.2, 4.2, 5.5]) { const x = a[0] + t[0] * s, z = a[1] + t[1] * s, sw = (hash(s * 10 | 0) - 0.5) * 0.7; for (const e of [-0.22, 0.22]) tube(k, [[x + t[0] * e, h + 2.5, z + t[1] * e], [x + t[0] * e + n[0] * sw, h + 0.55, z + t[1] * e + n[1] * sw]], 0.02, '#8F9496'); const c = [x + n[0] * sw, z + n[1] * sw]; k.style(M.PLAIN, '#202224'); k.box(ccw(k.band([c[0] - t[0] * 0.25, c[1] - t[1] * 0.25], [c[0] + t[0] * 0.25, c[1] + t[1] * 0.25], 0.18)), h + 0.5, h + 0.55); }
  }
  // the big play structure on its blue circle: decks at 1.2, 1.8 and 2.6 m, roofs, a tube slide and an open one, a net
  const deck = (x, z, r, h, up, hex, roof) => { const c = circle(x, z, r, 6); k.style(M.PLAIN, '#6E7376'); k.box(c, h + up - 0.12, h + up); k.solid(c, h + up, h + up - 0.12); for (let j = 0; j < 6; j++) post(k, c[j * 2], c[j * 2 + 1], h - 0.2, h + up + (roof ? 2.5 : 1), 0.06, hex, M.PLAIN, 6); if (roof) { k.style(M.PLAIN, roof); k.pyramid(circle(x, z, r * 1.25, 6), h + up + 2.4, h + up + 3.4); k.cap(circle(x, z, r * 1.25, 6), h + up + 2.4, false); } R.rail([...Array(5)].map((_, j) => [c[(j + 1) * 2], h + up, c[(j + 1) * 2 + 1]]), 0.9, 0, hex); };
  const slide = (a, b, hex) => { const t = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(...t), n = [-t[1] / l, t[0] / l], P = [0, 0.15, 0.4, 0.7, 0.88, 1].map((f) => [a[0] + t[0] * f, a[1] + (b[1] - a[1]) * Math.min(1, f * f * (3 - 2 * f) * 1.02), a[2] + t[1] * f]), o = (p, d, v) => [p[0] + n[0] * d, p[1] + v, p[2] + n[1] * d]; k.style(M.PLAIN, hex); for (let j = 1; j < P.length; j++) { const p = P[j - 1], q = P[j], uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; k.quad([o(p, -0.3, 0), o(q, -0.3, 0), o(q, 0.3, 0), o(p, 0.3, 0)], [0, 1, 0], uv); k.quad([o(p, -0.3, -0.05), o(q, -0.3, -0.05), o(q, 0.3, -0.05), o(p, 0.3, -0.05)], [0, -1, 0], uv); for (const e of [1, -1]) for (const s of [1, -1]) k.quad([o(p, e * 0.3, -0.05), o(q, e * 0.3, -0.05), o(q, e * 0.34, 0.25), o(p, e * 0.34, 0.25)], [n[0] * e * s, 0, n[1] * e * s], uv); } };
  { const h = g(2964.5, 840.5);
    deck(2961.5, 839.5, 1.3, h, 1.8, '#E2A72E', '#2F5E9E'); deck(2965.2, 841.6, 1.3, h, 2.6, '#E2A72E', '#C8452F'); deck(2963, 842.8, 1, h, 1.2, '#E2A72E');
    slide([2959.6, h + 1.8, 838.6], [2956.8, h + 0.3, 836.2], '#C8452F'); slide([2966.9, h + 2.6, 842.6], [2970.6, h + 0.3, 844], '#2F8F6B');
    for (let j = 0; j < 4; j++) { const x = 2967.8 + j * 0.9, z = 836 - j * 0.8; post(k, x, z, h - 0.2, h + 0.3 + 0.15 * j, 0.22, ['#E2A72E', '#C8452F', '#2F8F6B', '#2F5E9E'][j], M.PLAIN, 10); k.round(x, z, 0.22, h + 0.3 + 0.15 * j, h - 1); }
    k.style(M.PLAIN, '#6E7376'); for (let j = 0; j < 7; j++) { const s = h + 0.17 * (j + 1), x = 2963.2 - 0.02 * j, z = 846.2 - 0.36 * j; const q = ccw(k.band([x - 0.5, z], [x + 0.5, z], 0.36)); k.box(q, s - 0.06, s); k.solid(q, s, s - 0.5); } }
  { const h = g(2967, 857); deck(2965, 856, 1.1, h, 1.2, '#2F8F6B', '#E2A72E'); deck(2968.4, 858.4, 1.1, h, 1.2, '#2F8F6B'); slide([2970, h + 1.2, 859.3], [2972.4, h + 0.25, 860.6], '#E2A72E'); tube(k, [[2966, h + 1.18, 856.7], [2967.5, h + 1.18, 857.8]], 0.5, '#6E7376', M.PLAIN); }
  { // a climbing net on three leaning posts
    const h = g(2968.6, 868.5), T = [2968.6, h + 3.6, 868.5]; for (const a of [0.4, 2.5, 4.6]) { const b = [T[0] + Math.cos(a) * 2.6, h - 0.1, T[2] + Math.sin(a) * 2.6]; tube(k, [b, [T[0] - Math.cos(a) * 0.3, T[1], T[2] - Math.sin(a) * 0.3]], 0.13, '#C8452F', M.PLAIN); k.round(b[0], b[2], 0.2, h + 1, h - 1); }
    for (const f of [0.25, 0.45, 0.65, 0.82]) { const r = 2.6 * (1 - f), q = circle(T[0], T[2], r, 9); tube(k, [...Array(10)].map((_, j) => [q[(j % 9) * 2], h + 3.6 * f, q[(j % 9) * 2 + 1]]), 0.03, '#26282A', M.PLAIN); } for (let j = 0; j < 9; j++) { const a = j / 9 * Math.PI * 2; tube(k, [[T[0] + Math.cos(a) * 2.6, h + 0.02, T[2] + Math.sin(a) * 2.6], T], 0.03, '#26282A', M.PLAIN); } }
  { const h = g(2966.2, 883.2), c = circle(2966.2, 883.2, 1.2, 16); post(k, 2966.2, 883.2, h, h + 1, 0.07, '#8F9496'); k.style(M.PLAIN, '#C8452F'); k.box(c, h + 0.14, h + 0.24); k.solid(c, h + 0.24, h - 0.5); for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2; tube(k, [[2966.2, h + 0.95, 883.2], [2966.2 + Math.cos(a) * 1.1, h + 0.9, 883.2 + Math.sin(a) * 1.1], [2966.2 + Math.cos(a) * 1.15, h + 0.24, 883.2 + Math.sin(a) * 1.15]], 0.045, '#8F9496'); } }
  // solar panels on steel trees make the shade at the splash pad; they also ran its pumps
  for (const Q of [[[2990.2, 881], [2997, 883], [2994.8, 890.3], [2987.5, 888.3]], [[2986.5, 891.4], [2993.6, 893.3], [2990.7, 902.5], [2983.8, 900.3]]]) {
    const c = [(Q[0][0] + Q[2][0]) / 2, (Q[0][1] + Q[2][1]) / 2], h = g(...c);
    slab(k, Q.map(([x, z], j) => [x, h + (j < 2 ? 4.1 : 3.3), z]), 0.14, [M.GLASS, '#16233F', 1], [M.STEEL, '#8C9093']);
    const mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], A = mid(Q[0], Q[3], 0.5), B = mid(Q[1], Q[2], 0.5);
    for (const t of [0.22, 0.78]) { const p = mid(A, B, t); post(k, p[0], p[1], h - 0.5, h + 2.5, 0.13, '#6F7477'); k.round(p[0], p[1], 0.25, h + 2.5, h - 1); for (const q of [mid(Q[0], Q[1], t), mid(Q[3], Q[2], t)]) tube(k, [[p[0], h + 2.4, p[1]], [p[0] + (q[0] - p[0]) * 0.75, h + (q[1] < p[1] ? 3.85 : 3.3), p[1] + (q[1] - p[1]) * 0.75]], 0.1, '#6F7477'); }
  }
  // the boardwalk over the dry stream
  { const a = [2977.2, 887.6], b = [2987.5, 890.2], t = [0.97, 0.245]; for (const e of [1, -1]) R.rail([0, 0.5, 1].map((f) => { const x = a[0] + (b[0] - a[0]) * f - t[1] * e * 1.15, z = a[1] + (b[1] - a[1]) * f + t[0] * e * 1.15; return [x, g(x, z) + 0.02, z]; }), 1.07, 0, '#5B4A3A'); }
  for (const [x, z, tx, tz] of [[2957.5, 843, 0, 1], [2957.8, 835, 0, 1], [2974, 846, 0.3, -0.95], [2972.5, 875, 0, -1], [2961.5, 903, 0, 1], [2964.8, 916, 0, 1], [2988.5, 921, 0.1, -1], [2989, 927.5, -0.1, -1]]) { const h = y(x, z); if (h !== null) k.bench(x, z, h, [tx, tz], 2); }
  // ground jets and two hoops of the splash pad (dry in December)
  for (const [x, z, r] of [[2972.5, 916.6, 2], [2980, 925.5, 3], [2980, 925.5, 5]]) for (let j = 0; j < 6; j++) { const a = j * 1.047 + r, px = x + r * Math.cos(a), pz = z + r * Math.sin(a); k.style(M.STEEL, '#7E8487'); k.cap(circle(px, pz, 0.12, 8), g(px, pz) + 0.02); }
}

export function skate(ctx, k, R, y) {
  const g = (x, z, d = 8.5) => y(x, z) ?? Math.max(ctx.heightAt(x, z), d - 1.5);
  // the lips: white pool coping round the clover bowl and the deep ends of the second, steel on the rest
  for (const [id, L] of Object.entries(LIPS)) L.forEach((a, i) => {
    const n = L.length, b = L[(i + 1) % n], p = L[(i + n - 1) % n], q = L[(i + 2) % n], side = (u, v) => { const l = Math.hypot(v[0] - u[0], v[2] - u[2]); return [(v[2] - u[2]) / l, -(v[0] - u[0]) / l]; };
    const s = L.reduce((t, c, j) => { const d = L[(j + 1) % n]; return t + c[0] * d[2] - d[0] * c[2]; }, 0) > 0 ? 1 : -1, na = side(p, b).map((v) => v * s), nb = side(a, q).map((v) => v * s), white = id === 'CL' || (id === 'SB' && ((a[2] < 1101 && b[2] < 1101) || (a[0] < 3377 && a[2] > 1113)));
    const f = (c, m, d, h) => [c[0] + m[0] * d, c[1] + h, c[2] + m[1] * d], w = white ? 0.3 : 0.05, t = white ? 0.05 : 0.04, uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    k.style(white ? M.PLAIN : M.STEEL, white ? '#F1F0EC' : '#8D9294');
    k.quad([f(a, na, w, t), f(b, nb, w, t), f(b, nb, -0.05, t), f(a, na, -0.05, t)], [0, 1, 0], uv);
    k.quad([f(a, na, -0.05, -0.1), f(b, nb, -0.05, -0.1), f(b, nb, -0.05, t), f(a, na, -0.05, t)], [-na[0], 0, -na[1]], uv);
    k.quad([f(a, na, w, -0.05), f(b, nb, w, -0.05), f(b, nb, w, t), f(a, na, w, t)], [na[0], 0, na[1]], uv);
  });
  { // the white sail over the viewers' corner
    const h = 8.6, C = [[3390.8, h + 4.6, 1091.4], [3401.4, h + 3.2, 1092.6], [3400.9, h + 4.8, 1097], [3391.6, h + 3.1, 1097.8]], N = 6, at = (u, v) => { const l = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t), p = l(l(C[0], C[1], u), l(C[3], C[2], u), v); p[1] -= Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.5; return p; };
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const q = [at(i / N, j / N), at((i + 1) / N, j / N), at((i + 1) / N, (j + 1) / N), at(i / N, (j + 1) / N)], uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; k.style(M.PLAIN, '#EDEBE4'); k.quad(q, [0, 1, 0], uv); k.style(M.PLAIN, '#CFCDC6'); k.quad(q.map(([a, b, c]) => [a, b - 0.02, c]), [0, -1, 0], uv); }
    for (const [x, t, z] of C) { const dx = x < 3396 ? -0.5 : 0.5, b = g(x + dx, z); tube(k, [[x + dx * 1.4, b - 0.3, z], [x, t, z]], 0.16, '#D9DADA'); k.round(x + dx, z, 0.22, t, b - 1); }
  }
  const box = (x0, z0, x1, z1, h0, h1, wall, roof, ov = 0.5) => { const q = ccw([x0, z0, x1, z0, x1, z1, x0, z1]), w = ccw([x0 - ov, z0 - ov, x1 + ov, z0 - ov, x1 + ov, z1 + ov, x0 - ov, z1 + ov]); k.style(...wall); k.walls(q, h0 - 1, h1); k.style(...roof); k.box(w, h1, h1 + 0.25); k.cap(w, h1, false); k.solid(q, h1 + 0.25, h0 - 2); };
  { // rest rooms and stall, and the solar canopy over the green north of it
    const h = Math.min(g(3375, 1062), g(3381, 1068)); box(3374.6, 1061.2, 3381, 1068.8, h, h + 3.1, [M.BRICK, '#8A5A46', 0], [M.STEEL, '#4A4E50', 0]);
    k.style(M.PLAIN, '#2F3437'); for (const z of [1063, 1066.6]) k.quad([[3381.03, h, z - 0.5], [3381.03, h, z + 0.5], [3381.03, h + 2.15, z + 0.5], [3381.03, h + 2.15, z - 0.5]], [1, 0, 0], [[0, 0], [1, 0], [1, 2], [0, 2]]);
    const G = (x, z) => ctx.heightAt(x, z), top = Math.max(G(3385, 1025), G(3393, 1057), G(3385, 1057), G(3393, 1025)) + 3.2;
    slab(k, [[3385, top, 1025], [3393, top + 1, 1025], [3393, top + 1, 1057], [3385, top, 1057]], 0.16, [M.GLASS, '#16233F', 1], [M.STEEL, '#8C9093']);
    for (let z = 1028; z < 1057; z += 8.6) { post(k, 3389, z, G(3389, z) - 0.5, top + 0.35, 0.16, '#6F7477'); k.round(3389, z, 0.28, top, G(3389, z) - 1); tube(k, [[3385.4, top - 0.15, z], [3392.6, top + 0.8, z]], 0.14, '#6F7477'); }
  }
  // the black fence round the bowls, and floodlights
  const fence = (P, h) => { const L = []; for (const [x, z] of along(P, 2)) L.push([x, g(x, z), z]); const n = P.length; L.push([P[n - 2], g(P[n - 2], P[n - 1]), P[n - 1]]); R.rail(L, h, 2, '#1E2022'); for (let i = 1; i < L.length; i++) k.solid(ccw(k.band([L[i - 1][0], L[i - 1][2]], [L[i][0], L[i][2]], 0.12)), Math.max(L[i][1], L[i - 1][1]) + h, Math.min(L[i][1], L[i - 1][1]) - 1, { walkable: false }); };
  fence([3376.2, 1070.5, 3375, 1082, 3373.6, 1092], 1.2); fence([3372.4, 1098, 3371.6, 1108, 3370.8, 1119, 3370.4, 1127], 1.2); fence([3392, 1071, 3394, 1083.5], 1.2);
  for (const [x, z, a] of [[3394.8, 1078, 2.6], [3372.4, 1112, 0], [3404, 1117.5, -1.9], [3424, 1089.4, 1.8], [3441, 1103, -2.2]]) { const h = g(x, z); post(k, x, z, h - 0.3, h + 7.4, 0.1, '#2A2B2D'); const t = [Math.cos(a), Math.sin(a)], q = ccw(k.band([x, z], [x + t[0] * 0.9, z + t[1] * 0.9], 0.5)); k.style(M.STEEL, '#2A2B2D'); k.box(q, h + 7.3, h + 7.42); k.style(M.LAMP, '#FFF1D6', 2.6); k.cap(q, h + 7.29, false); ctx.collide.addCircle(x, z, 0.16, { top: h + 7.4, bottom: h - 1, walkable: false, id: `es_fourth_ward:lamp:skate${x | 0}` }, 6); }
  // rails to grind and ledges on the plaza
  const rail = (a, b, up) => { const A = [a[0], g(...a) + up, a[1]], B = [b[0], g(...b) + up, b[1]]; tube(k, [A, B], 0.07, '#B9BEC0'); for (const f of [0.06, 0.94]) { const x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f; tube(k, [[x, g(x, z) - 0.2, z], [x, A[1] + (B[1] - A[1]) * f, z]], 0.06, '#B9BEC0'); } };
  rail([3431, 1101.5], [3437.5, 1098.6], 0.75); rail([3445, 1094], [3451, 1091.6], 0.4); rail([3426, 1099], [3429, 1104.5], 0.55);
  for (const [a, b] of [[[3438, 1092.5], [3443.6, 1090.4]], [[3452, 1094.6], [3457.4, 1092]]]) { const q = ccw(k.band(a, b, 0.7)), h = Math.max(g(...a), g(...b)); k.style(M.SKATE, '#C6C4BE'); k.box(q, h - 0.6, h + 0.42); k.solid(q, h + 0.42, h - 1); }
  for (const [x, z, tx, tz] of [[3393.4, 1093.6, 1, 0.1], [3399, 1096.4, 1, 0.2]]) k.bench(x, z, g(x, z), [tx, tz], 2.2, '#8E9296', false);
}
