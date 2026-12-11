// Krog Street Market from outside: the 1920s stove works warehouse with its butterfly roof, the north canopy and patio, the
// Merchant annex, the rusty conveyor bridge over the street, and the fronts on Krog Street. Measured: research in krog.md of the
// east side work (lidar roof profile, OSM outline, 2024 aerial). The building leans: u is metres east of its west wall.
import { K, at, rect, bays, lerp } from './krog_kit.js';

export const F = 17.5;                                            // the floor of the hall and of both patios
export const X = (u, z) => 3056.6 + u + (2022 - z) * 0.0665;      // game x of u at z
export const N = 1935.5, S = 2022, WIDE = 41.4;
export const ROOF = [[0, 22.4], [7.6, 24.5], [13.6, 23], [14.6, 23], [14.61, 26], [27.1, 22.8], [35.6, 26.1], [35.61, 24.7], [41.4, 22.6]];
// doors: [wall, along it from its left end, width]: where walls have gaps, inside and out
export const DOORS = { krog: [1999.2, 2002.4], north: [26.6, 29.8], south: [32.6, 34.8] };
const BRICK = '#936657', RED = '#8c574a', BLACK = '#15171a', STEEL = '#c6c8c6', WHITE = '#d8d8d3', GREY = '#8f9699', RUST = '#6b3d26';
const breaks = [7.6, 13.6, 14.6, 14.61, 27.1, 35.6, 35.61];

export async function market(W) {
  const win = (c = BLACK, o = {}) => ({ c, p: .5, q: .5, r: .2, ...o }), big = (o) => ({ c: BLACK, p: 1.1, q: 1.3, r: .25, shop: true, ...o });
  W.part('market');
  // ---------------------------------------------------------------- the roof
  for (let i = 0; i < ROOF.length - 1; i++) {
    const [u0, y0] = ROOF[i], [u1, y1] = ROOF[i + 1], a = u0 ? u0 : -.5, b = i === ROOF.length - 2 ? u1 + .5 : u1, ya = u0 ? y0 : y0 - .14, yb = b > u1 ? y1 - .2 : y1, grey = u1 <= 7.6 || u0 >= 35.6;
    if (u1 - u0 < .1) { for (const [z0, z1] of [[S, N]]) u0 < 20 ? W.face([X(u0, z0), z0], [X(u0, z1), z1], y0 - .1, y1, '#cfd2d2', K.SEAM, bays(S - N + .2, 14, 4.6, [[y0 + .7, y1 - .7, { c: '#b9bcbb', p: 1.15, q: 1.6, r: .08 }]]), { p: .3 }) : W.face([X(u0, z1), z1], [X(u0, z0), z0], y1 - .1, y0, '#cfd2d2', K.SEAM, bays(S - N, 14, 4.6, [[y1 + .25, y0 - .25, { c: '#b9bcbb', p: 1.15, q: .9, r: .08 }]]), { p: .3 }); continue; }
    W.quad([X(a, S), ya, S + .3], [X(b, S), yb, S + .3], [X(b, N), yb, N - .3], [X(a, N), ya, N - .3], grey ? '#8d9294' : '#dcdcd7', grey ? K.SEAM : 0, { p: .45, t: [[0, 0], [0, b - a], [87, b - a], [87, 0]] });
    W.quad([X(a, N), ya - .12, N - .3], [X(b, N), yb - .12, N - .3], [X(b, S), yb - .12, S + .3], [X(a, S), ya - .12, S + .3], '#9aa09f', K.SOFFIT, { p: 0 });
    for (const [z, s] of [[N - .3, 1], [S + .3, -1]]) { const p = [X(a, z), ya, z], q = [X(b, z), yb, z], d = (v) => [v[0], v[1] - .28, v[2]]; s > 0 ? W.quad(q, p, d(p), d(q), STEEL) : W.quad(d(p), d(q), q, p, STEEL); }
  }
  W.beam([X(-.55, S), 22.2, S + .3], [X(-.55, N), 22.2, N - .3], .16, .2, STEEL); W.beam([X(41.95, S), 22.35, S + .3], [X(41.95, N), 22.35, N - .3], .16, .2, STEEL);   // gutters
  for (let u = 0; u < WIDE; u += 1.8) { const v = Math.min(WIDE, u + 1.8), y = at(ROOF, (u + v) / 2); W.solid([[X(u, S), S], [X(v, S), S], [X(v, N), N], [X(u, N), N]], y, y - .35); }
  await W.breathe();
  for (const [u, z, w, d, h] of [[13, 1943, 3.2, 3.4, 1.7], [13, 1952, 2.6, 5, 2], [12, 1985, 4, 5, 1.8], [12.6, 1997, 3, 4, 1.7], [12.4, 2009, 4, 5, 1.8], [27, 1945, 4, 5, 1.8], [26, 1962, 3.4, 6, 1.9], [26.6, 2007, 3.6, 5, 1.8]]) { const y = Math.max(at(ROOF, u - w / 2), at(ROOF, u + w / 2)); W.crate(X(u, z), z, w, d, -.066, y - .04, y + h, '#a9aeb0', K.SEAM, { p: .6 }); W.lathe(X(u + w * .8, z), z + d * .5, [[.35, y], [.35, y + 1.2], [.5, y + 1.5], [0, y + 1.6]], 8, '#b9bdbd'); }
  W.beam([X(14, 1954), 24.6, 1954], [X(14, 1966), 24.6, 1966], .9, .9, '#b4b9ba', K.SEAM, { p: .3 });   // the big silver duct
  for (const u of [13.2, 27]) for (const [z, s] of [[N, 1], [S, -1]]) {   // ladder frames in the valleys, seen over both gables
    const y = at(ROOF, u); for (const e of [-.6, .6]) W.beam([X(u + e, z), y, z + s], [X(u + e, z), y + 3.2, z + s], .08, .08, '#a3a7a6');
    for (let i = 1; i < 6; i++) W.beam([X(u - .6, z), y + i * .55, z + s], [X(u + .6, z), y + i * .55, z + s], .05, .05, '#a3a7a6');
    for (const e of [-.6, .6]) W.beam([X(u + e, z), y + 2.1, z + s], [X(u + e, z), y + 2.1, z + s * 14], .05, .05, '#a3a7a6');
    W.beam([X(u, z), y + .25, z + s], [X(u, z), y + .25, z + s * 14], 1.1, .06, '#8f9593');
  }

  // ---------------------------------------------------------------- north gable: brick below, white ribbed metal above
  const poster = (c) => ({ c: BLACK, p: .85, q: .6, r: .15, shop: true, ...c }), lo = 21.9;
  W.face([X(0, N), N], [X(WIDE, N), N], (u) => (u > 29.5 ? 12.5 : 15.5), lo, BRICK, K.BRICK, [[8, 11, [[18.3, 20.9, win()]]], [17.4, 18.1, [[18.4, 20.5, win()]]], [18.9, 19.6, [[18.4, 20.5, win()]]], [20.4, 21.1, [[18.4, 20.5, win()]]], [...DOORS.north, [[F, 20.35, { open: true, r: .45 }]]], [31.6, 34, [[18.2, 20.7, poster()]]], [35.4, 37.8, [[18.2, 20.7, poster()]]]], { v0: F, breaks: [29.5] });
  W.face([X(0, N), N], [X(WIDE, N), N], lo, (u) => at(ROOF, u) - .1, WHITE, K.SEAM, [[18.5, 20, [[23, 24.3, { c: '#50565a', p: .75, q: .2, r: .1 }]]]], { p: .2, breaks });
  W.box(rect(X(30, N), N - .16, X(WIDE, N) + .02, N - .02), 12.5, 17.5, '#7d7468', K.STONE, { lid: '#a09a8e', lidK: 0 });   // rubble foot
  W.beam([X(0, N), lo, N - .06], [X(WIDE, N), lo, N - .06], .12, .22, '#6f4a3c');
  W.sign('WINE SHOP', [X(32.8, N), 20.95, N - .03], [-1, 0], .26, 10, '#3a2c27'); W.sign('CRAFT BEER', [X(36.6, N), 20.95, N - .03], [-1, 0], .26, 10, '#3a2c27');

  // ---------------------------------------------------------------- south: brick gable with the painted pan, grey gable with a mural, the third one
  const SA = (u) => WIDE - u, gable = (u) => at(ROOF, SA(u)) - .1;
  const sf = (u1, u0, hi, c, k, cols, o = {}) => W.face([X(u1, S), S], [X(u0, S), S], o.lo || 15.5, hi, c, k, cols.map(([a, b, l]) => [u1 - b, u1 - a, l]).sort((a, b) => a[0] - b[0]), { v0: F, ...o });
  sf(13.6, 0, (u) => at(ROOF, 13.6 - u) - .1, BRICK, K.BRICK, [[1, 5.2, [[F + .1, 20.4, big({ p: 1.05 })]]], [10, 12.6, [[18.3, 20.2, win()]]]], { breaks: [6] });
  sf(27.1, 13.6, (u) => at(ROOF, 27.1 - u) - .1, '#8b9092', K.SEAM, [], { p: .18, breaks: [12.49, 12.5] });
  sf(WIDE, 27.1, 20.6, BRICK, K.BRICK, [[...DOORS.south, [[F, 20, { open: true, r: .45, rev: '#5b3c22' }]]], [29, 31.2, [[18.3, 20, win()]]], [37, 39.4, [[18.3, 20, win()]]]]);
  sf(WIDE, 27.1, gable, '#a3a8a9', K.SEAM, [], { lo: 20.6, p: .18, breaks: [5.79, 5.8] });
  W.quad([X(17.5, S), 18.3, S + .03], [X(23.3, S), 18.3, S + .03], [X(23.3, S), 22.6, S + .03], [X(17.5, S), 23.8, S + .03], '#ffffff', K.MURAL, { p: 3 });
  W.beam([X(27.1, S), 20.6, S + .05], [X(WIDE, S), 20.6, S + .05], .1, .16, STEEL);
  W.box(rect(X(5.6, S), S + .05, X(9.2, S), S + 1.1), 15.8, 21, '#9a6a3c', K.WOOD, { p: -.12, lidK: 0, lid: '#5d4228' });   // the timber portal of the corner unit (empty since 2025)
  W.quad([X(6.5, S), F, S + 1.12], [X(8.3, S), F, S + 1.12], [X(8.3, S), 19.8, S + 1.12], [X(6.5, S), 19.8, S + 1.12], BLACK, K.GLASS, { p: .9 + 240 });
  const pan = [X(3.4, S), 22.15, S + .03]; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, b = (i + 1) / 14 * 6.2832; W.tri(pan, [pan[0] + .95 * Math.cos(a), pan[1] + .95 * Math.sin(a), pan[2]], [pan[0] + .95 * Math.cos(b), pan[1] + .95 * Math.sin(b), pan[2]], '#d8d4c8', 0); }
  W.quad([pan[0] - .14, 23, S + .035], [pan[0] + .14, 23, S + .035], [pan[0] + .1, 23.5, S + .035], [pan[0] - .1, 23.5, S + .035], '#d8d4c8');
  W.sign('K S M', [pan[0], 22, S + .05], [1, 0], .34, 2, null); W.letters('KROG', [X(4.9, S), 21.5, S + .03], [1, 0], 1.35, .2, .02, '#d8d4c8'); W.sign('KROG ST MARKET', [X(7.1, S), 21.02, S + .05], [1, 0], .24, 0, null);
  for (const e of [-.35, .35]) W.beam([X(13.4 + e, S), 18, S + .5], [X(13.4 + e, S), 25.2, S + .5], .06, .06, '#a3a7a6'); for (let y = 18.4; y < 25; y += .45) W.beam([X(13.05, S), y, S + .5], [X(13.75, S), y, S + .5], .04, .04, '#a3a7a6', 0, { ends: false });

  // ---------------------------------------------------------------- east wall on the car park: rubble, brick, steel windows
  const E0 = [X(WIDE, N), N], E1 = [X(WIDE, S), S];
  W.face(E0, E1, 12.5, 22.6, BRICK, K.BRICK, bays(S - N + .2, 15, 2.6, [[18.3, 20.7, win()]], 1).map((c, i) => (i % 5 === 4 ? [c[0] + .6, c[0] + 1.7, [[F, 19.6, { k: K.PLAIN, c: '#4a4f52', r: .1 }]]] : c)), { v0: F });
  W.beam([E0[0] + .06, 14.8, E0[1]], [E1[0] + .06, 14.8, E1[1]], .14, 5.2, '#7d7468', K.STONE);
  await W.breathe();

  // ---------------------------------------------------------------- Krog Street: the brick front with the old painted words
  const w0 = [X(0, S), S], zu = (z) => S - z;
  W.face(w0, [X(0, 1990), 1990], 15.5, 22.3, BRICK, K.BRICK, [[1.4, 5.6, [[18, 20.4, big({ p: 1.05 })]]], [7.6, 11, [[18, 20.4, big()]]], [13.2, 16.6, [[18, 20.4, big()]]], [zu(DOORS.krog[1]), zu(DOORS.krog[0]), [[F, 20.5, { open: true, r: .5, rev: BLACK }]]], [25.4, 29.6, [[18.2, 20.4, big()]]]], { v0: F });
  W.sign('ATLANTA STOVE WORKS.', [X(0, 2008.5) - .03, 20.85, 2008.5], [-.0665, .9978], .85, 0, null, { wide: 1.15 });
  W.box(rect(X(0, 2001) - 1.5, 1998.8, X(0, 2001) + .1, 2002.8), 20.55, 20.8, BLACK, 0, { under: true }); W.sign('KROG ST MARKET', [X(0, 2001) - 1.52, 20.57, 2000.8], [0, 1], .17, 8, BLACK);
  W.box(rect(X(0, 1997) - 1.25, 1997.56, X(0, 1997) + .02, 1997.64), 19.3, 20.4, BLACK, 0, { under: true }); for (const [z, r] of [[1997.54, -1], [1997.66, 1]]) W.sign('K S M', [X(0, 1997) - .62, 19.7, z], [r, 0], .3, 8, BLACK);
  W.box(rect(X(0, 2004.2) - .06, 2003.4, X(0, 2004.2) + .02, 2005.2), 18, 20.3, BLACK); W.sign('THE KROG DISTRICT', [X(0, 2004.3) - .08, 20, 2004.3], [0, 1], .12, 0, BLACK); W.sign('DIRECTORY', [X(0, 2004.3) - .08, 19.75, 2004.3], [0, 1], .1, 4, BLACK); W.quad([X(0, 2004.3) - .08, 18.1, 2003.5], [X(0, 2004.3) - .08, 18.1, 2005.1], [X(0, 2004.3) - .08, 19.6, 2005.1], [X(0, 2004.3) - .08, 19.6, 2003.5], BLACK, K.MENU);
  for (const z of [1992.5, 1995, 2010, 2018]) lampArm(W, X(0, z), z, 21.2, -1);

  { const z0 = 1998.9, z1 = 2002.7, x = (d, z) => X(0, z) - d, g = (d) => lerp(F - .02, 17.16, Math.min(1, d / 3)); W.quad([x(3.1, z0), 17.0, z0], [x(3.1, z1), 17.0, z1], [x(-.4, z1), F - .02, z1], [x(-.4, z0), F - .02, z0], '#b9b4a9', K.CONC, { p: 1.2, t: [[0, 0], [0, 3.8], [3.5, 3.8], [3.5, 0]] }); W.tri([x(-.1, z1), F - .02, z1], [x(3.1, z1), 17, z1], [x(-.1, z1), 16.8, z1], '#9c978c'); W.tri([x(3.1, z0), 17, z0], [x(-.1, z0), F - .02, z0], [x(-.1, z0), 16.8, z0], '#9c978c'); for (let i = 0; i < 4; i++) W.solid([[x(i * .78 - .1, z0), z0], [x(i * .78 + .68, z0), z0], [x(i * .78 + .68, z1), z1], [x(i * .78 - .1, z1), z1]], g(i * .78 + .3), 15); }
  // ---------------------------------------------------------------- Superica: patio under the overhang, dark steel windows, the orange fascia
  const u4 = 4.2, p0 = 1962, at4 = (z) => [X(u4, z), z];
  W.face(at4(p0), at4(N), 15.5, 23.3, BRICK, K.BRICK, [[1.6, 6.4, [[F + .75, 20.9, win('#15171a', { shop: true, p: .55, q: .5 })]]], [8, 12.8, [[F + .75, 20.9, win('#15171a', { shop: true, p: .55, q: .5 })]]], [14.4, 19.2, [[F + .75, 20.9, win('#15171a', { shop: true, p: .55, q: .5 })]]], [21.4, 23, [[F, 19.8, win(BLACK, { shop: true, p: .8, q: 1.2 })]]]], { v0: F });
  W.sheet([[X(-1, p0), p0], [X(-1, N), N], at4(N), at4(p0)], '#8c8880', K.CONC, .04, { y: F, p: 2 });
  for (let i = 0; i < 6; i++) {
    const z = lerp(p0 - .4, N + .5, i / 5), x = X(-.1, z), y = 22.3; W.post(x, z, .16, 16.8, y, WHITE); W.solid(rect(x - .1, z - .1, x + .1, z + .1), y, 16, { walkable: false });
    const e = [X(u4, z), y - .75, z]; W.beam([x, y - .75, z], e, .1, .1, WHITE); for (let j = 0; j < 4; j++) W.strut([lerp(x, e[0], j / 4), y - .75 + (j % 2 ? .7 + j * .16 : 0), z], [lerp(x, e[0], (j + 1) / 4), y - .75 + (j % 2 ? 0 : .86 + j * .16), z], .035, WHITE);
  }
  const of = (z) => X(-.28, z); W.beam([of(1959.5), 20.95, 1959.5], [of(1939), 20.95, 1939], .07, 1.25, '#d9772b');
  for (const [t, z, y, h] of [['RESTAURANTE SUPERICA', 1955.5, 21.05, .34], ['QUESO FUNDIDO', 1955.5, 20.5, .26], ['CERVEZA FRIA', 1949.2, 21.05, .32], ['TACOS', 1949.2, 20.48, .34], ['RESTAURANTE SUPERICA', 1943, 20.8, .32]]) W.sign(t, [of(z) - .05, y, z], [-.0665, .9978], h, 0, null);
  const bw = (z) => X(-.75, z); W.beam([bw(1957), 18.15, 1957], [bw(1946.5), 18.15, 1946.5], .16, 1.5, '#e4e2da', K.BLOCK); W.stop([[bw(1957), 1957], [bw(1946.5), 1946.5]], .25, 18.9, 16);
  for (let i = 0; i < 5; i++) W.sign('Superica', [bw(1951.8) - .12 - i * .045, 18, 1951.8], [-.0665, .9978], 1, i === 4 ? 13 : 2, null, { wide: 1.1 }); for (let i = 0; i < 22; i++) W.bulb([bw(1951.8) - .4, 17.82, 1948.7 + i * .29], .035);
  for (let z = 1939.4; z < 1946; z += 1.6) W.box(rect(X(-1, z) - .05, z, X(-1, z) + .5, z + 1.35), 16.9, 17.95, '#6e4d31', K.WOOD, { p: .2, lid: '#4d4534' }), W.grass(X(-.8, z), z + .7, .5, .7, '#7f8a4c', 17.9); W.stop([[X(-.8, 1946), 1946], [X(-.8, 1939), 1939]], .5, 18, 16);
  for (let z = 1946.8; z < 1957.5; z += .95) { const x = X(-1.75, z) + (z * 7 % 1 - .5) * .9; z * 3 % 2 > 1 ? W.grass(x, z, .4, .6, '#8d8f57') : W.lathe(x, z, [[.1, 17.2], [.2, 17.5], [.08, 17.7], [.2, 17.85], [0, 18]], 5, '#5f8a68', K.LEAF); }
  for (const z of [1958.6, 1960.6]) W.box(rect(X(-.9, z), z, X(-.4, z), z + 1.3), 17, 17.95, '#6e4d31', K.WOOD, { p: .2 });
  for (let i = 0; i < 5; i++) { const z = 1941 + i * 4, x = X(1.6 + (i % 2) * .9, z); W.table(x, z, F, .42, '#3b3f40'); for (const d of [-.85, .85]) W.stool(x, z + d, F, i % 3 ? '#e0a51c' : '#c43a1d', .46); W.dome(x, z, 20.7, .24, '#3a2c20', 1.2); }
  W.face([X(0, p0), p0], at4(p0), 15.5, 22.9, BRICK, K.BRICK);

  // ---------------------------------------------------------------- Nando's: the rust canopy with its humps, yellow planters, the white brick front
  const nx = 3057.1, nz0 = 1962.3, nz1 = 1971.5, nb = [X(0, 1972), 1972];
  W.face(nb, [X(0, p0), p0], 15.5, 22.3, '#2a2422', 0, [[.6, 4.2, [[F, 20.3, big({ c: '#c62a20', p: .9 })]]], [5, 9.4, [[F, 20.3, big({ c: '#c62a20', p: .9 })]]]]);
  for (let i = 0; i < 3; i++) {
    const z0 = nz0 + i * 3.07, z1 = z0 + 3.07, n = 6, P = (j) => [lerp(z0, z1, j / n), 20.6 + .85 * Math.sin(j / n * Math.PI)], xe = X(0, z0) + .05;
    for (let j = 0; j < n; j++) { const [za, ya] = P(j), [zb, yb] = P(j + 1); W.quad([nx, ya, za], [nx, yb, zb], [xe, yb, zb], [xe, ya, za].map((v) => v), RUST, K.RUST); W.quad([nx, yb - .04, zb], [nx, ya - .04, za], [xe, ya - .04, za], [xe, yb - .04, zb], '#4c2d1e'); W.quad([nx - .02, 20.35, za], [nx - .02, 20.35, zb], [nx - .02, yb, zb], [nx - .02, ya, za], RUST, K.RUST); }
  }
  for (const z of [nz0 + .1, nz0 + 3.1, nz0 + 6.2, nz1 - .05]) { W.post(nx + .1, z, .12, 16.8, 20.5, '#231f1d'); W.solid(rect(nx, z - .1, nx + .2, z + .1), 20.5, 16, { walkable: false }); }
  for (const z of [1963, 1965, 1969.2]) { W.box(rect(nx - .1, z, nx + .45, z + 1.8), 16.8, 17.95, '#e2a916'); for (let i = 0; i < 4; i++) W.grass(nx + .18, z + .25 + i * .45, .45, .65, '#3d6b34', 17.9); }
  W.stop([[nx + .15, 1967], [nx + .15, 1963]], .5, 18.4, 16); W.stop([[nx + .15, 1971], [nx + .15, 1969.2]], .5, 18.4, 16);
  W.sign("Nando's", [nx - .16, 21.25, 1966.9], [0, 1], .85, 10, null, { wide: 1.1 }); W.sign("Nando's", [nx - .1, 21.25, 1966.9], [0, 1], .85, 2, null, { wide: 1.1 }); W.box(rect(nx - .12, 1964.9, nx - .04, 1968.9), 20.72, 21.12, '#e8e4da'); W.sign('PERI-PERI CHICKEN', [nx - .14, 20.84, 1966.9], [0, 1], .2, 1, null);
  for (let i = 0; i < 4; i++) W.wire([nx + .3, 20.45, nz0 + .4 + i * 2.8], [X(-.2, nz0 + .4 + i * 2.8), 20.45, nz0 + .4 + i * 2.8], .15, .008, '#1b1b1b', .55);
  const wb = [[3059.2, 1990], [3056.45, 1989.9], [3056.95, 1971.8], [3060.3, 1971.9]];
  W.face(wb[0], wb[1], 15.5, 21.6, '#d9d6cd', K.BRICK, [], { p: .95 }); W.face(wb[1], wb[2], 15.5, 21.6, '#d9d6cd', K.BRICK, [[1.4, 3, [[18.2, 20.2, win()]]], [4.6, 6.2, [[18.2, 20.2, win()]]], [8, 9.6, [[18.2, 20.2, win()]]], [12.4, 15.4, [[F, 20.2, big()]]]], { p: .95 }); W.face(wb[2], wb[3], 15.5, 21.6, '#d9d6cd', K.BRICK, [], { p: .95 });
  W.quad([wb[1][0], 21.6, wb[1][1]], [X(.02, 1990), 22.35, 1990], [X(.02, 1971.9), 22.35, 1971.9], [wb[2][0], 21.6, wb[2][1]], '#8d9294', K.SEAM, { p: .45, t: [[0, 0], [0, 2.4], [18, 2.4], [18, 0]] });
  for (let i = 0; i < 5; i++) { const z = 1972.9 + i * .95, x = lerp(wb[2][0], wb[1][0], (z - 1971.8) / 18.1) - .03, y = 17.3 + (i % 2) * 1.5, n = 8; for (const q of [0, 1.2]) for (let j = 0; j < n; j++) { const a = j / n * Math.PI, b = (j + 1) / n * Math.PI; W.tri([x, y + q, z], [x, y + q + .42 * Math.sin(a), z + .42 * Math.cos(a)], [x, y + q + .42 * Math.sin(b), z + .42 * Math.cos(b)], q ? '#e2a916' : '#e8b93a'); } }
  W.stop([wb[0], wb[1], wb[2], wb[3]], .4, 21.6, 14); W.solid([wb[0], wb[1], wb[2], wb[3]], 22, 21.4);
  await W.breathe();

  canopy(W); annex(W); carPark(W); conveyor(W);

  // ---------------------------------------------------------------- what stops you: the outer walls with their doors, then the south passage
  const wall = (P, gaps, t = .5) => { const [a, b] = P, l = Math.hypot(b[0] - a[0], b[1] - a[1]), q = (u) => [lerp(a[0], b[0], u / l), lerp(a[1], b[1], u / l)]; let u = 0; for (const [s, e] of [...gaps, [l, l]]) { if (s > u) W.stop([q(u), q(s)], t, 22.4, 12); u = e; } };
  wall([[X(.2, S), S - .2], [X(.2, 1962), 1962]], [[S - .2 - DOORS.krog[1], S - .2 - DOORS.krog[0]]]); wall([at4(p0), at4(N)], []); wall([[X(0, N), N + .2], [X(WIDE, N), N + .2]], [DOORS.north]); wall([[X(0, S), S - .2], [X(WIDE, S), S - .2]], [DOORS.south]); wall([[X(WIDE - .2, N), N], [X(WIDE - .2, S), S]], []); W.stop([[X(0, p0), p0], at4(p0)], .4, 22, 14);
  // the terrace of the corner unit
  const tz = 2025.6; W.box(rect(3057, S + .02, X(13, S), tz), 15.5, F, '#b3aea3', K.CONC, { p: 2.4 }); W.solid(rect(3057, S, X(13, S), tz), F, 14);
  W.stairs([X(13, S), 2024], [X(13, S) + 1, 2024], 3, F - .12, 16.95, 2, '#b3aea3'); W.rail([[3057.1, S + .2], [3057.1, tz - .1], [X(13, S) - .1, tz - .1]], 1.05, F);
  for (let i = 0; i < 4; i++) { const x = 3058.5 + i * 2.5; W.shrub(x, tz + .5, .6, .8, '#3f5f35'); if (i) W.table(x, 2023.8, F, .4, '#8a6a48'); }
  for (let i = 0; i < 7; i++) { const z0 = S + .4, x = 3059 + i * 5.6; W.wire([x, 21.6 + (i > 2 ? .8 : 0), z0], [x + (i % 2 ? 2.6 : -1.6), 22.2, 2030.3], .7, .01, '#151515', .6); }   // strings of lights over the passage
  // bicycles' hoops and a few planters at the corridor by the annex
  for (let i = 0; i < 6; i++) { const x = 3067 + i * 1.6; W.beam([x, 17.1, 1931.2], [x, 17.95, 1931.2], .05, .05, '#2b2e31'); W.beam([x, 17.1, 1932], [x, 17.95, 1932], .05, .05, '#2b2e31'); W.beam([x, 17.95, 1931.2], [x, 17.95, 1932], .05, .05, '#2b2e31'); }
}

export function lampArm(W, x, z, y, s, axis = 0) {   // a black gooseneck lamp on a wall; s: which way it stands out
  const p = (d) => (axis ? [x, z + s * d] : [x + s * d, z]), [a, b] = [p(.45), p(.02)];
  W.strut([b[0], y, b[1]], [a[0], y + .28, a[1]], .02, '#15171a'); W.dome(a[0], a[1], y, .2, '#15171a');
}

function canopy(W) {
  W.part('market');
  const A = [3080.3, 1924], B = [3092.8, 1926.2], C = [3092.1, 1935.6], D = [3078.8, 1935.6], yN = 22.1, yS = 21.35, y = (p) => (p === A || p === B ? yN : yS), v = (p, d = 0) => [p[0], y(p) - d, p[1]];
  W.quad(v(D), v(C), v(B), v(A), '#e0dfda'); W.quad(v(A, .3), v(B, .3), v(C, .3), v(D, .3), '#b9b7ae', K.SOFFIT, { p: .55 });
  for (const [a, b] of [[A, B], [B, C], [D, A]]) W.beam(v(a, .2), v(b, .2), .14, .46, '#1c1f22');
  const on = (s, t) => { const n = [lerp(A[0], B[0], s), lerp(A[1], B[1], s)], f = [lerp(D[0], C[0], s), lerp(D[1], C[1], s)]; return [lerp(n[0], f[0], t), lerp(yN, yS, t), lerp(n[1], f[1], t)]; }, dn = (p, d) => [p[0], p[1] - d, p[2]];
  for (const t of [.1, .95]) W.beam(dn(on(0, t), .62), dn(on(1, t), .62), .18, .42, '#24282b');
  for (let i = 0; i < 9; i++) W.joist(dn(on((i + .5) / 9, 0), .34), dn(on((i + .5) / 9, 1), .34), .42, '#2c3033', 1.2, .06);
  for (const [s, t] of [[.04, .1], [.96, .1], [.96, .95], [.04, .95]]) { const p = on(s, t); W.post(p[0], p[2], .22, 15.2, p[1] - .6, '#24282b'); W.solid(rect(p[0] - .15, p[2] - .15, p[0] + .15, p[2] + .15), 21, 14, { walkable: false }); }
  for (const [s, t] of [[.2, .2], [.5, .2], [.8, .2], [.2, .55], [.5, .55], [.8, .55]]) { const p = on(s, t); W.dome(p[0], p[2], 20.1, .3, '#c99a1e', .95); W.bulb([p[0], 20.12, p[2]], .12); }
  // the sign: tall letters on the roof edge, read from the car park
  const l = Math.hypot(B[0] - A[0], B[1] - A[1]), r = [(A[0] - B[0]) / l, (A[1] - B[1]) / l], e = (u, d = 0) => [B[0] + r[0] * u + r[1] * -d, B[1] + r[1] * u + r[0] * d];
  const p = e(1.6, -.35), p1 = e(1.6, -.24); W.letters('KROG STREET', [p[0], yN + .12, p[1]], r, 1.5, .19, .28, '#3d4447', 0, { w: .26 }); W.letters('KROG STREET', [p1[0], yN + .12, p1[1]], r, 1.5, .26, .04, '#e9eef2', K.GLOW, { w: .26, t0: .19 });   // the lit outline
  for (let i = 0; i < 9; i++) { const a = e(1.8 + i * .95, -.35); W.beam([a[0], yN, a[1]], [a[0], yN + .2, a[1]], .05, .05, '#24282b'); }
  const m = e(9.6, .1); W.sign('MARKET', [m[0], yN - .37, m[1]], r, .4, 8, null, { wide: 1.45 });
  // the patio: a concrete wall, steps at the east end, the ramp along the front
  const T = [[3079.2, 1924.6], [3092.9, 1926.6], [3092.9, 1935.4], [3079.2, 1935.4]]; W.box(T, 13.5, F, '#b7b2a7', K.CONC, { p: 2.4, lidP: 1.5 }); W.solid(T, F, 12);
  W.stairs([3092.9, 1933.2], [3095.3, 1933.2], 2.6, F, 15.75, 8, '#b7b2a7'); W.rail([[3092.8, 1931.8], [3092.8, 1926.7], [3083.2, 1925.3]], 1.05, F); W.rail([[3092.9, 1934.6], [3095.3, 1934.6]], 1, (x) => lerp(F, 15.8, (x - 3092.9) / 2.4), 5); W.rail([[3092.9, 1931.8], [3095.3, 1931.8]], 1, (x) => lerp(F, 15.8, (x - 3092.9) / 2.4), 5);
  const ra = [3092.2, 1925.1], rb = [3081.2, 1923.5], n = 16; for (let i = 0; i < n; i++) { const q = (t) => [lerp(ra[0], rb[0], t), lerp(ra[1], rb[1], t)], a = q(i / n), b = q((i + 1) / n), y0 = lerp(15.9, F - .05, i / (n - 1)); W.solid([[a[0] - .1, a[1] - .75], [b[0] - .1, b[1] - .75], [b[0] + .1, b[1] + .75], [a[0] + .1, a[1] + .75]], y0, 12); }
  W.box([[ra[0] + .1, ra[1] + .75], [ra[0] - .1, ra[1] - .75], [rb[0] - .1, rb[1] - .75], [rb[0] + .1, rb[1] + .75]], 13.5, 13.6, '#b7b2a7'); { const a = [ra[0] - .1, 15.9, ra[1] - .75], b = [rb[0] - .1, F, rb[1] - .75], c = [rb[0] + .1, F, rb[1] + .75], d = [ra[0] + .1, 15.9, ra[1] + .75]; W.quad(d, a, b, c, '#b7b2a7', K.CONC, { p: 1.5 }); W.quad(a, [a[0], 13.6, a[2]], [b[0], 13.6, b[2]], b, '#b7b2a7', K.CONC); }
  W.box([[3079.2, 1922.6], [3081.3, 1922.8], [3081.3, 1925], [3079.2, 1924.7]], 13.5, F, '#b7b2a7', K.CONC); W.solid([[3079.2, 1922.6], [3081.3, 1922.8], [3081.3, 1925], [3079.2, 1924.7]], F, 12);
  W.rail([[3092.1, 1924.35], [3081.1, 1922.75], [3079.3, 1922.7], [3079.3, 1928]], 1.05, (x) => (x > 3081.1 ? lerp(F, 15.9, (x - 3081.1) / 11) : F), 0, { top: F + 1 });
  for (const [x, z, a] of [[3082, 1928.4, .1], [3085.2, 1928.8, .1], [3088.6, 1929.2, .1], [3082, 1932, 0], [3085.2, 1932.2, 0]]) { W.picnic(x, z, a, F, '#6e4f35'); W.solid(rect(x - 1, z - .75, x + 1, z + .75), F + .74, 16, { walkable: false }); }
  for (let i = 0; i < 17; i++) { const x = 3080 + i * .95, z = 1921.4 + i * .16; i % 4 === 1 ? W.shrub(x, z, .6, .7, '#48663a') : W.grass(x, z, .55, .9, i % 2 ? '#a08d52' : '#7d8748'); }
  for (const [x, z] of [[3096.6, 1930], [3097.3, 1927.6], [3097, 1934.4]]) W.shrub(x, z, .7, .9, '#466237');
  // the tall black lamp on its brick base
  const lx = 3099.5, lz = 1919.8, g = W.H(lx, lz); W.lathe(lx, lz, [[.5, g - .4], [.5, g + .8], [0, g + .8]], 10, '#a9a49a', K.CONC); W.beam([lx, g + .8, lz], [lx, g + 9, lz], .15, .15, '#17191b'); W.strut([lx, g + 9, lz], [lx - .8, g + 9.2, lz - .5], .05, '#17191b'); W.dome(lx - .9, lz - .55, g + 8.6, .32, '#17191b'); W.bulb([lx - .9, g + 8.6, lz - .55], .16); W.solid(rect(lx - .45, lz - .45, lx + .45, lz + .45), g + 9, g - 2, { walkable: false, id: 'es_krog:lamp0' });
}

// The car park: bays in white, kerbed beds down the middle, a few cars. The two aisles are the map's.
function carPark(W) {
  const wa = (z) => 3118 - .064 * (z - 1913), ea = (z) => 3138 - .109 * (z - 1915), mid = (z) => (wa(z) + ea(z)) / 2, white = '#dcdbd5';
  const rows = [[1937.5, 1960.5, (z) => wa(z) - 3, -5], [1919, 1957.4, (z) => wa(z) + 3, 0], [1919, 1957.4, (z) => ea(z) - 3, 0], [1931.5, 1960.5, (z) => ea(z) + 3, 4.8]], tint = ['#b9bdbf', '#2c3236', '#7c1f1c', '#e4e3de', '#31506b', '#6d7073', '#8a8468'];
  let k = 0;
  for (const [a, b, x, d] of rows) { const n = Math.floor((b - a) / 2.7); for (let i = 0; i <= n; i++) {
    const z = a + i * 2.7, x0 = x(z), x1 = d ? x0 + d : mid(z) + Math.sign(x0 - mid(z)) * .9; W.paint([x0, z], [x1, z], .1, white, 0, 0, .025);
    if (i < n && (k++ * 7) % 5 < 2) car(W, (x0 + x1) / 2, z + 1.35, x1 > x0 ? 1 : -1, tint[k % 7]);
  } }
  for (let z = 1919; z < 1957; z += 4.8) { const z1 = Math.min(z + 4.8, 1957.4), R = [[mid(z) - .75, z], [mid(z) + .75, z], [mid(z1) + .75, z1], [mid(z1) - .75, z1]], y = Math.max(...R.map((p) => W.H(p[0], p[1]))) + .16; W.box(R, y - .6, y, '#bab5aa', K.CONC, { lid: '#4e4330', lidK: K.LEAF, lidP: .9 }); W.solid(R, y, y - 2); for (let i = 0; i < 4; i++) i % 2 ? W.grass(mid(z) , z + .6 + i * 1.15, .45, .8, '#8d8a4c', y - .05) : W.shrub(mid(z), z + .6 + i * 1.15, .45, .6, '#4a673b', y - .05); }
}
function car(W, x, z, f, c) {   // nose towards f (+x or -x)
  const y = W.H(x, z) + .04, P = (u, v) => [x + u * f, z + v], box = (u0, u1, v, y0, y1, col, o) => W.box([P(u0, -v), P(u1, -v), P(u1, v), P(u0, v)], y + y0, y + y1, col, 0, o);
  box(-2.2, 2.2, .88, .24, .88, c, { under: '#0d0f10' }); box(-2.28, -2.18, .7, .4, .62, '#24272a'); box(2.18, 2.28, .7, .4, .62, '#24272a');
  const a = [[-2, .88], [-1.45, 1.46], [.3, 1.46], [1.15, .88]], q = (u, h, v) => { const p = P(u, v); return [p[0], y + h, p[1]]; }, g = '#1d262b';
  const face = (p, r, s, t, col) => (f > 0 ? W.quad(p, r, s, t, col) : W.quad(t, s, r, p, col));
  for (let i = 0; i < 3; i++) { const [u0, h0] = a[i], [u1, h1] = a[i + 1], t = (h) => (h > 1 ? .68 : .84); face(q(u0, h0, t(h0)), q(u1, h1, t(h1)), q(u1, h1, -t(h1)), q(u0, h0, -t(h0)), i === 1 ? c : g); }
  face(q(a[0][0], .88, .84), q(a[3][0], .88, .84), q(a[2][0], 1.46, .68), q(a[1][0], 1.46, .68), g); face(q(a[1][0], 1.46, -.68), q(a[2][0], 1.46, -.68), q(a[3][0], .88, -.84), q(a[0][0], .88, -.84), g);
  for (const u of [-1.35, 1.35]) for (const s of [1, -1]) for (const [r, v, col] of [[.34, .9, '#131517'], [.19, .91, '#9a9ea0']]) {   // wheels: eight corners, a bright rim
    const o = (i) => q(u + r * Math.cos(i * .7854 + .39), .34 + r * Math.sin(i * .7854 + .39), v * s), up = s * f < 0;
    for (const L of [[0, 1, 2, 3], [0, 3, 4, 7], [4, 5, 6, 7]]) { const p = (up ? L.slice().reverse() : L).map(o); W.quad(...p, col); }
  }
   W.solid([P(-2.25, -.9), P(2.25, -.9), P(2.25, .9), P(-2.25, .9)], y + 1.3, y - 1, { walkable: false });
}

function annex(W) {   // The Merchant: 1920s brick store on the corner of Lake and Krog
  const R = [[3066, 1901], [3076.6, 1901], [3079.2, 1929.8], [3064.6, 1927]], y = 22.7, c = (w, o = {}) => ({ c: BLACK, p: .8, q: 1, r: .2, shop: true, ...o }), P = [[3071.3, 1906.5], [3071.8, 1921.5]], top = 24.6;
  W.block(R, 13.5, y, RED, K.BRICK, (i, l) => [bays(l, 2, 2.9, [[17.9, 20.9, c()]], .6), bays(l, 5, 2.6, [[17.4, 20.6, c()]], 1.6).filter((_, j) => j !== 3), [], bays(l, 5, 2.6, [[17.7, 20.7, c()]], 1)][i], { roof: false, v0: 17 });
  const o = R.map(([x, z], i) => [x + [-.5, .5, .5, -.5][i], z + [-.5, -.5, .5, .5][i]]), v = (p) => [p[0], y, p[1]], t = (p) => [p[0], top, p[1]], n = '#80878a', s = { p: .45 };
  const plane = (a, b, d, e) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), m = (q) => ((q[0] - a[0]) * (b[0] - a[0]) + (q[2] - a[2]) * (b[2] - a[2])) / l; e ? W.quad(a, b, d, e, n, K.SEAM, { ...s, t: [[0, 0], [l, 0], [m(d), 5], [m(e), 5]] }) : W.tri(a, b, d, n, K.SEAM, .45, [[0, 0], [l, 0], [m(d), 5]]); };
  plane(v(o[1]), v(o[0]), t(P[0])); plane(v(o[2]), v(o[1]), t(P[0]), t(P[1])); plane(v(o[3]), v(o[2]), t(P[1])); plane(v(o[0]), v(o[3]), t(P[1]), t(P[0]));
  o.forEach((a, i) => { const b = o[(i + 1) % 4]; W.beam([a[0], y - .08, a[1]], [b[0], y - .08, b[1]], .18, .2, STEEL); }); W.cap(o, y - .16, '#a7a49b', 0, { up: false });
  W.solid(R, y, 12); W.solid([[3067, 1905], [3076, 1905], [3077.5, 1925], [3066.5, 1924]], 23.8, y - .1);
  const d = [(R[2][0] - R[1][0]) / 29, (R[2][1] - R[1][1]) / 29], q = (u) => [R[1][0] + d[0] * u + .05, R[1][1] + d[1] * u];
  { const a = q(17.4), b = q(21.8); W.beam([a[0], 19.5, a[1]], [b[0], 19.5, b[1]], .1, 1.9, '#191c1e'); const m = q(19.6); W.sign('THE MERCHANT', [m[0] + .07, 19.6, m[1]], [-d[0], -d[1]], .42, 8, null); W.sign('KROG ST MARKET', [m[0] + .07, 18.95, m[1]], [-d[0], -d[1]], .24, 8, null); }
  W.sign('THE MERCHANT', [3071.3, 21.15, 1900.97], [-1, 0], .45, 8, null); for (const u of [2.4, 8]) { const a = q(u); W.box(rect(a[0], a[1] - 1.5, a[0] + .9, a[1] + 1.5), 20.75, 20.9, '#22262a', 0, { under: true }); }
  for (let i = 0; i < 9; i++) W.shrub(3064 - i * .03, 1903 + i * 2.6, .55, .7, i % 3 ? '#48643a' : '#6f7a45');
}

function conveyor(W) {   // the old casting bridge between the two halves of the stove works: rust all over
  const x0 = 3046.8, x1 = 3062.6, z0 = 1934.4, z1 = 1938, lo = 21.3, hi = 23.7, rib = { v0: lo };
  W.face([x1, z1], [x0, z1], lo, hi, RUST, K.RUST, bays(x1 - x0, 4, 1.1, [[22.3, 23.3, { c: '#3a2a20', p: .35, q: .5, r: .08 }]]), rib); W.face([x0, z0], [x1, z0], lo, hi, RUST, K.RUST, bays(x1 - x0, 4, 1.1, [[22.3, 23.3, { c: '#3a2a20', p: .35, q: .5, r: .08 }]]), rib); W.face([x0, z1], [x0, z0], lo, hi, RUST, K.RUST);
  W.cap(rect(x0, z0, x1, z1), lo, '#4a2f20', K.RUST, { up: false }); const m = (z0 + z1) / 2;
  W.quad([x0 - .2, hi, z1 + .2], [x1, hi, z1 + .2], [x1, 24.4, m], [x0 - .2, 24.4, m], RUST, K.RUST); W.quad([x1, hi, z0 - .2], [x0 - .2, hi, z0 - .2], [x0 - .2, 24.4, m], [x1, 24.4, m], RUST, K.RUST); W.tri([x0, hi, z0], [x0, hi, z1], [x0, 24.4, m], RUST, K.RUST, 0, [[0, 0], [3.6, 0], [1.8, .7]]);
  W.solid(rect(x0, z0, x1, z1), 24, lo);
  for (const z of [z0 + .2, z1 - .2]) { W.beam([x0, lo - .12, z], [x1, lo - .12, z], .14, .24, '#4b2c1d'); }
  for (const x of [3047.4, 3062.4]) {
    const g = W.H(x, m) - .3; for (const z of [z0 + .2, z1 - .2]) { W.beam([x, g, z], [x, lo - .2, z], .2, .2, '#5a3322'); W.solid(rect(x - .15, z - .15, x + .15, z + .15), lo, g - 1, { walkable: false }); }
    for (const [a, b] of [[17.6, 19.4], [19.4, 21.1]]) { W.strut([x, a, z0 + .2], [x, b, z1 - .2], .045, '#5a3322'); W.strut([x, b, z0 + .2], [x, a, z1 - .2], .045, '#5a3322'); } W.beam([x, 19.4, z0 + .2], [x, 19.4, z1 - .2], .12, .12, '#5a3322');
  }
}
