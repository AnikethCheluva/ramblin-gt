// Krog Street Market inside: two aisles between three rows of food stalls, the seating hall in the north with the long high
// table, the white steel roof with its high windows. Stalls stand where OpenStreetMap has them in December 2026; counters, colours
// and stools from photos. u: metres east of the west wall (krog_market.js). Everything here has the hall's own light (K.IN).
import { K, at, lerp } from './krog_kit.js';
import { F, X, N, S, WIDE, ROOF, DOORS } from './krog_market.js';

const STEEL = '#8d9498', WHITE = '#dfe1df', OAK = '#b98a52', DARK = '#3a2a22', BRICK = '#92614f', BLACK = '#17191b';
const H = 3.25;   // the steel over the stall fronts

export async function hall(W) {
  W.part('hall', true);
  const P = (u, z) => [X(u, z), z], R = (u0, z0, u1, z1) => [P(u0, z0), P(u1, z0), P(u1, z1), P(u0, z1)], n = N + .42, s = S - .42;
  W.cap([P(.02, N + .02), P(41.2, N + .02), P(41.2, S - .02), P(.02, S - .02)], F, '#64564a', K.FLOOR); W.solid([P(.1, N - .25), P(41.2, N - .25), P(41.2, s + .4), P(.1, s + .4)], F, F - 3);

  // ---------------------------------------------------------------- the shell: brick, the roof deck, glass above the aisles
  const open = (y0, y1) => [[y0, y1, { open: true, r: .05 }]], clear = { open: true, r: .02 };
  W.face(P(41, n), P(.4, n), F, 22, BRICK, K.BRICK, [[41 - 37.8, 41 - 35.4, [[18.2, 20.7, clear]]], [41 - 34, 41 - 31.6, [[18.2, 20.7, clear]]], [41 - DOORS.north[1], 41 - DOORS.north[0], open(F, 20.35)], [41 - 21.1, 41 - 20.4, [[18.4, 20.5, clear]]], [41 - 19.6, 41 - 18.9, [[18.4, 20.5, clear]]], [41 - 18.1, 41 - 17.4, [[18.4, 20.5, clear]]]]);
  W.face(P(.4, s), P(41, s), F, 22, BRICK, K.BRICK, [[DOORS.south[0] - .4, DOORS.south[1] - .4, open(F, 20)]]);
  const up = (u) => at(ROOF, u) - .2, br = [7.6, 13.6, 14.6, 14.61, 27.1, 35.6, 35.61];
  W.face(P(41, n), P(.4, n), 22, (q) => up(41 - q), WHITE, K.SEAM, [], { p: .2, breaks: br.map((b) => 41 - b).reverse() }); W.face(P(.4, s), P(41, s), 22, (q) => up(q + .4), WHITE, K.SEAM, [], { p: .2, breaks: br.map((b) => b - .4) });
  W.face(P(41, s), P(41, n), F, 22.8, BRICK, K.BRICK);
  W.face([X(.4, n), n], [X(.4, s), s], F, 22.6, BRICK, K.BRICK, [[DOORS.krog[0] - n, DOORS.krog[1] - n, open(F, 20.5)]]);
  for (let i = 0; i < ROOF.length - 1; i++) { const [u0, y0] = ROOF[i], [u1, y1] = ROOF[i + 1]; if (u1 - u0 > .1) W.quad([X(u0, N), y0 - .16, N], [X(u1, N), y1 - .16, N], [X(u1, S), y1 - .16, S], [X(u0, S), y0 - .16, S], WHITE, K.SOFFIT, { p: 0, t: [[0, 0], [0, u1 - u0], [86, u1 - u0], [86, 0]] }); }
  for (const [u, lo, hi] of [[14.62, 23, 25.9], [35.62, 24.6, 26]]) { for (let z = N + .6; z < S; z += 1.2) W.beam([X(u, z), lo, z], [X(u, z), hi, z], .05, .06, WHITE, 0, { ends: false }); for (const y of [lo + .1, (lo + hi) / 2, hi - .1]) W.beam([X(u, N), y, N], [X(u, S), y, S], .08, y === hi - .1 ? .3 : .08, WHITE, 0, { ends: false }); }
  for (let z = N + 2.6; z < S - 1; z += 5.05) {   // white trusses
    const rib = (u0, u1, lo, m) => { const T = (u, d = .3) => [X(u, z), at(ROOF, u) - d, z], B = (u) => [X(u, z), lo, z]; W.beam(B(u0), B(u1), .12, .12, WHITE, 0, { ends: false }); for (let i = 0; i < m; i++) { const a = lerp(u0, u1, i / m), b = lerp(u0, u1, (i + .5) / m), c = lerp(u0, u1, (i + 1) / m); W.beam(T(a + .01), T(c - .01), .12, .12, WHITE, 0, { ends: false }); W.strut(B(a), T(b), .035, WHITE); W.strut(T(b), B(c), .035, WHITE); } };
    rib(.4, 14.5, 21.7, 5); rib(14.7, 35.5, 21.9, 8); rib(35.7, 41, 21.9, 2);
    for (const u of [13.2, 17.6, 31.4, 35.4]) { const x = X(u, z); if (z < 1957 && u > 14 && u < 31) W.solid([[x - .15, z - .15], [x + .15, z - .15], [x + .15, z + .15], [x - .15, z + .15]], 22, F - 1, { walkable: false }); W.post(x, z, .2, F, 21.8, STEEL); }
    for (const u of [15.4, 33.4, ...(z < 1957 ? [21, 26.5] : [])]) W.dome(X(u, z + 2.5), z + 2.5, 21, .32, '#d5d8d8', 1.2, '#fff3dc');
  }
  for (const u of [13.2, 17.6, 31.4, 35.4]) { const z0 = u > 14 && u < 32 ? 1957.6 : N + .5; W.beam([X(u, z0), F + H, z0], [X(u, S), F + H, S], .16, .3, STEEL); }
  W.strut([X(16.6, 1938), 21.4, 1938], [X(16.6, 2019), 21.4, 2019], .42, '#b4babc', K.SEAM, 10); W.strut([X(32.2, 1957), 21.3, 1957], [X(32.2, 2019), 21.3, 2019], .34, '#b4babc', K.SEAM, 10);
  await W.breathe();

  // ---------------------------------------------------------------- a stall: front line u, dir +1 faces east, -1 west
  const stall = (u, dir, z0, z1, o) => {
    const q = (d, z) => P(u - dir * d, z), depth = o.depth || 5, y = F, [a, b] = dir > 0 ? [z0, z1] : [z1, z0], box = (d0, d1, s0, s1, y0, y1, c, k, e) => W.box([q(d0, s0), q(d1, s0), q(d1, s1), q(d0, s1)], y0, y1, c, k, e);
    const c0 = z0 + .12, c1 = z1 - (o.gap1 ?? .12);
    W.solid([q(0, z0), q(depth, z0), q(depth, z1), q(0, z1)], F + H, F - 1, { walkable: false });
    box(.12, .8, c0, c1, y + (o.kick ? .12 : 0), y + 1.02, o.c, o.k ?? K.WOOD, { p: o.p ?? .14, lidK: 0 }); if (o.kick) box(.2, .75, c0, c1, y, y + .12, BLACK);
    box(0, .92, c0 - .02, c1 + .02, y + 1.02, y + 1.09, o.top || WHITE, 0, { under: true });
    W.face(q(depth, a), q(depth, b), F, F + (o.tall || 3.9), o.wall || WHITE, o.wk ?? 0, [], { p: o.wp ?? .15 });
    for (const [z, t] of [[z0, 1], [z1, -1]]) box(.15, depth, z, z + t * .1, F, F + 3.1, o.ends || o.wall || WHITE, o.ek ?? 0, { p: .15 });
    if (o.goods) { const w = o.goods === true ? [.15, .85] : o.goods, g0 = lerp(z0, z1, w[0]), g1 = lerp(z0, z1, w[1]); W.quad(...[[g0, 1.35], [g1, 1.35], [g1, 2.75], [g0, 2.75]].map(([z, h]) => { const v = q(depth - .06, z); return [v[0], F + h, v[1]]; }).map((v, i, A) => (dir > 0 ? A[(5 - i) % 4] : v)), o.shelf || OAK, K.GOODS, { p: .35 }); }
    box(depth - .75, depth - .1, c0, c1, F, F + .95, '#9aa0a2', 0);   // the kitchen line
    if (o.hood) box(depth - 1.1, depth - .1, lerp(z0, z1, .3), lerp(z0, z1, .75), F + 2.1, F + 2.8, o.hood);
    if (o.menu) for (const m of [].concat(o.menu === true ? [.3, .7] : o.menu)) { const z = lerp(z0, z1, m); box(.9, .98, z - .85, z + .85, F + 2.35, F + 3.05, BLACK, K.MENU); }
    const fh = o.fh ?? .62; if (fh) { box(.02, .14, z0 + .02, z1 - .02, F + H + .12, F + H + .12 + fh, o.fascia || '#6d7478', o.fk ?? K.SEAM, { p: .12, lidK: 0 }); }
    const dz = dir > 0 ? [.0665, -.9978] : [-.0665, .9978], m = (z0 + z1) / 2 + (o.so || 0), v = q(-.03, m); if (o.name) W.sign(o.name, [v[0], F + H + .12 + fh * .3, v[1]], dz, o.h || .3, o.fg ?? 0, o.plate || '#22262a', { pad: .06 });
    if (o.hang) hang(u + dir * .75, z0 + .7, ...o.hang);
    if (o.stools) { const k = Math.floor((c1 - c0 - .6) / .78); for (let i = 0; i < k; i++) { const p = q(-.42, c0 + .6 + i * .78); W.stool(p[0], p[1], F, o.stools, o.sh || .68); } }
    if (o.lamps) for (let i = 0; i < o.lamps; i++) { const p = q(.45, lerp(z0, z1, (i + .5) / o.lamps)); W.dome(p[0], p[1], F + 2.25, .17, o.shade || BLACK, 1, '#ffca85'); }
    if (o.slats) for (let z = z0 + .4; z < z1 - .2; z += .62) { const p = q(-.25, z), e = q(1.7, z); W.beam([p[0], F + H + .02, p[1]], [e[0], F + H + .02, e[1]], .07, .16, o.slats, K.WOOD, { p: .2 }); }
    if (o.glass) box(.14, .5, lerp(z0, z1, o.glass[0]), lerp(z0, z1, o.glass[1]), y + 1.09, y + 1.45, '#b9c6c8', K.GLASS, { p: 120.95, lid: '#cfd8da' });   // the sneeze guard
  };
  const hang = (u, z, text, fg, bg, w = 1.15, h = .62, y = F + 2.55) => { const x = X(u, z); W.box([[x - w / 2, z - .03], [x + w / 2, z - .03], [x + w / 2, z + .03], [x - w / 2, z + .03]], y, y + h, bg, 0, { under: true }); const c = .17, t = text.split('|'); t.forEach((l, i) => { const k = y + h / 2 + (t.length / 2 - i - .5) * .27 - c / 2; for (const [r, d] of [[1, .035], [-1, -.035]]) W.sign(l, [x, k, z + d], [r, 0], c, fg, bg, { fit: w * .9 }); }); for (const e of [-w * .4, w * .4]) W.strut([x + e, y + h, z], [x + e, F + H, z], .008, BLACK); };

  // the west column, facing east
  stall(13.2, 1, 1962.2, 1967.4, { c: '#e4e4de', p: -.2, top: OAK, wall: '#cfc8b8', wk: K.TILE, wp: .3, goods: [.1, .6], shelf: OAK, menu: [.25, .55, .85], fascia: '#8f989b', name: 'TYDE TATE KITCHEN', plate: '#e8e6de', fg: 1, h: .26, stools: OAK, lamps: 3 });
  stall(13.2, 1, 1967.4, 1975.4, { c: '#e8e8e4', k: 0, kick: 1, top: '#d9dadb', wall: '#eeece6', goods: [.3, .55], menu: [.5], fascia: '#e2ddcf', fk: 0, name: 'SOUL: FOOD & CULTURE', plate: '#e2ddcf', fg: 1, h: .28, stools: '#1f7a45', lamps: 4, shade: '#b98a2d', hang: ['SOUL: FOOD & CULTURE', 1, '#e9e7e0', 1.5, .45] });
  stall(13.2, 1, 1975.4, 1986.8, { c: '#4a3324', top: '#8b5a34', wall: '#c9702e', wk: K.BRICK, goods: [.1, .35], menu: [.2, .45, .7], fascia: '#2e2723', fk: K.WOOD, name: 'OLE CUBAN KITCHEN', plate: '#c9a13a', fg: 1, h: .32, stools: '#7a5230', lamps: 5, hang: ['OLE CUBAN KITCHEN', 1, '#d9a93a', 1.4, .45], gap1: 2.6 });
  stall(13.2, 1, 1986.8, 1998.4, { c: '#2c211c', top: '#51362a', wall: '#a4261d', goods: [.6, .9], menu: [.3, .6], fascia: '#231d1a', fk: K.WOOD, name: 'MAKIMONO', plate: '#8f1f18', fg: 0, h: .36, stools: '#b3261c', lamps: 6, shade: '#8f1f18', glass: [.2, .6], hang: ['MAKIMONO', 0, '#8f1f18', 1.2, .45] });
  { const a = P(13.13, 1993), b = P(13.13, 1998.3); W.quad([b[0], F + 2.2, b[1]], [a[0], F + 2.2, a[1]], [a[0], F + 3.1, a[1]], [b[0], F + 3.1, b[1]], '#ffffff', K.MURAL, { p: 5 }); }
  // the middle block, west side
  stall(17.6, -1, 1963.2, 1969.4, { c: '#3b2017', top: '#5a3526', wall: '#7a1712', wk: K.WOOD, goods: [.1, .5], menu: [.6], fascia: '#b3211a', fk: 0, name: "GU'S DUMPLINGS", plate: '#e6e2d8', fg: 2, h: .28, lamps: 3, shade: '#b3211a', hang: ["GU'S DUMPLINGS", 2, '#dadcdc', 1.35, .6] });
  for (const z of [1963.4, 1965.4, 1967.4, 1969.1]) { const [x] = P(17.5, z); W.post(x, z, .12, F + 1.09, F + H + 1, '#b3211a'); for (let i = 0; i < 7; i++) W.beam([x, F + 1.5 + i * .3, z - .32], [x, F + 1.5 + i * .3, z + .32], .04, .05, '#b3211a', 0, { ends: false }); }   // red lattice
  stall(17.6, -1, 1969.4, 1977.9, { c: '#e9e4d8', k: 0, top: '#f0eee8', wall: '#f1ddc0', wk: K.TILE, wp: -.22, menu: [.25, .5], fascia: '#efe8d8', fk: 0, name: 'DIPS KITCHEN', plate: '#1d5a48', fg: 0, h: .32, glass: [.15, .75], lamps: 3, shade: '#d98f6a', hang: ['DIPS KITCHEN', 0, '#1d5a48', 1.3, .5] });
  stall(17.6, -1, 1977.9, 1985.9, { c: '#6a2c1c', top: '#8b4a30', wall: '#e2b64a', goods: [.15, .5], menu: [.65, .85], fascia: '#7b4a2c', fk: K.WOOD, name: 'JU-C BAR', plate: '#1b1d1c', fg: 4, h: .34, stools: '#d0542a', lamps: 4, hang: ['JU-C BAR', 4, '#1b1d1c', 1.15, .8], slats: '#8a5532' });
  stall(17.6, -1, 1985.9, 1991.9, { c: '#272c33', k: 0, top: '#5d3b26', wall: '#4a3022', wk: K.WOOD, goods: [.1, .9], menu: [.8], fascia: '#2b2522', fk: K.WOOD, name: 'XOCOLATL', plate: '#1f1c1a', fg: 0, h: .32, lamps: 3, hang: ['XOCOLATL', 0, '#1f2224', .95, .8] });
  stall(17.6, -1, 1991.9, 2002.8, { c: '#4a2f20', top: '#e6e4de', wall: '#b5231c', wk: K.TILE, wp: .2, goods: [.05, .25], menu: [.8], fascia: '#6f767a', fk: 0, fh: 1.1, name: 'VARUNI NAPOLI', plate: '#5d6468', fg: 10, h: .6, stools: '#c0261c', sh: .62, lamps: 6, shade: '#b3211a', hood: '#9da3a4' });
  for (let i = 0; i < 30; i++) W.bulb([X(17.63, 1997.4) - .12, F + H + .26, 1993.2 + i * .29], .03);
  // the middle block, east side
  stall(31.4, 1, 1963.2, 1970.9, { c: '#b07a32', p: 1.1, top: '#c58a3f', wall: '#4d6a86', wk: K.TILE, wp: -.2, goods: [.05, .42], shelf: '#d8d4ca', menu: [.6, .8], fascia: OAK, fk: K.WOOD, name: "FRED'S MEAT & BREAD", plate: '#e8e2d4', fg: 2, h: .34, stools: '#b98a52', lamps: 5, shade: '#c8b48e', slats: OAK, hang: ["FRED'S MEAT & BREAD", 2, '#e8e2d4', 1.45, .6] });
  for (let i = 0; i < 6; i++) { const z = 1964 + i * 1.15, x = X(31.3, z) + .02; W.quad([x, F + .25, z + .85], [x, F + .25, z], [x, F + .85, z], [x, F + .85, z + .85], '#e8e2d2'); }
  stall(31.4, 1, 1970.9, 1980.9, { c: '#e0b73c', k: K.TILE, p: -.3, top: '#e9e6dd', wall: '#e8c93a', goods: [.6, .8], menu: [.2, .42, .64], hood: '#b7bdbe', fascia: '#b78f58', fk: K.WOOD, name: 'YALLA!', plate: '#d9b52e', fg: 1, h: .42, lamps: 6, shade: '#e6e6e0', slats: '#b78f58', glass: [.25, .85], hang: ['YALLA!', 1, '#d9b52e', 1.1, .7] });
  stall(31.4, 1, 1980.9, 1989.9, { c: '#cfe0d2', k: K.TILE, p: .16, top: '#e9e6dd', wall: '#a9cbb6', goods: [.55, .85], menu: [.3, .55], fascia: '#2b4f43', fk: 0, name: 'RECESS', plate: '#2b4f43', fg: 13, h: .42, lamps: 4, shade: '#e6e6e0', stools: '#e0a08a', hang: ['RECESS', 0, '#2b4f43', 1.1, .5] });
  // the east column, facing west
  stall(35.4, -1, 1961.6, 1971.4, { c: '#33261f', kick: 1, top: '#e9e7e1', wall: '#5b4a3e', wk: K.WOOD, goods: [.1, .3], menu: [.45, .62], fascia: '#8f989b', name: 'PHO NAM', plate: '#24211f', fg: 4, h: .34, stools: '#6b5a48', lamps: 6, hang: ['PHO NAM', 4, '#24211f', 1.1, .5] });
  stall(35.4, -1, 1971.4, 1979.9, { c: '#4b2f20', top: '#7a5230', wall: '#8b5f38', wk: K.WOOD, goods: [.1, .9], menu: [.8], fascia: '#b88f54', fk: K.WOOD, name: 'JAI HO', plate: '#d9c49a', fg: 1, h: .38, lamps: 8, shade: '#c9922e', slats: '#a77a45', hang: ['JAI HO', 1, '#d9c49a', 1.1, .6] });
  stall(35.4, -1, 1979.9, 1988.9, { c: '#25404c', top: '#b5281f', wall: '#e7e4da', wk: K.WOOD, goods: [.2, .5], menu: [.6, .82], fascia: '#e0c25a', fk: 0, name: "SUZY SIU'S", plate: '#e0c25a', fg: 2, h: .36, lamps: 4, hang: ["SUZY SIU'S", 2, '#e6cf74', 1.15, .7] });
  stall(35.4, -1, 1988.9, 1996.9, { c: '#e9ebea', k: K.TILE, p: .3, top: '#f2f2ee', wall: '#f0eee7', wk: K.SEAM, menu: [.5], fascia: '#e8e6de', name: "JENI'S", plate: '#d9592a', fg: 0, h: .42, lamps: 3, shade: '#e6e6e0', glass: [.1, .8], hang: ["JENI'S", 0, '#d9592a', .9, .7] });
  await W.breathe();

  // ---------------------------------------------------------------- what closes the rows
  const wall = (a, b, c, k, o = {}) => { W.face(a, b, F, F + (o.h || H + .4), c, k, o.cols || [], { p: o.p }); };
  wall(P(13.2, 2003.2), P(13.2, s), '#8b6f5c', K.BRICK, { cols: [[2.5, 6.5, [[F, F + 2.6, { c: BLACK, p: 1, q: 1.3, kc: '#b5a68c', k: K.PLAIN }]]], [9, 12.5, [[F, F + 2.6, { k: K.WOOD, kc: '#3a2a20', kp: -.2 }]]]], h: 4.4 }); W.solid([P(.6, 2003.2), P(13.2, 2003.2), P(13.2, s), P(.6, s)], 22, F - 1, { walkable: false });
  W.face(P(.4, 2003.2), P(13.2, 2003.2), F, 22, BRICK, K.BRICK); W.face(P(13.2, 1998.5), P(.4, 1998.5), F, 22, BRICK, K.BRICK); W.solid([P(.4, 1998), P(13.2, 1998), P(13.2, 1998.5), P(.4, 1998.5)], 22, F - 1, { walkable: false }); W.solid([P(.6, 1962), P(8.3, 1962), P(8.3, 1998.5), P(.6, 1998.5)], 22, F - 1, { walkable: false });
  W.sign('THE KROG DISTRICT', [...P(7, 2003.17)].toSpliced(1, 0, F + 2.4), [-1, 0], .3, 0, BLACK, { pad: .1 }); W.sign('DIRECTORY', [...P(10.5, 1998.53)].toSpliced(1, 0, F + 2.2), [1, 0], .2, 4, BLACK, { pad: .1 }); W.quad(...[[9.7, 1], [11.3, 1], [11.3, 2.1], [9.7, 2.1]].map(([u, y]) => [X(u, 1998.5), F + y, 1998.54]), BLACK, K.MENU);
  W.face(P(31.4, 1989.9), P(31.4, 2002.9), F, F + H + .4, BRICK, K.BRICK, [[2, 11, [[F + .5, F + 2.9, { k: K.MURAL, kp: 8, r: .05 }]]]]); W.solid([P(26.5, 1989.9), P(31.4, 1989.9), P(31.4, 2002.9), P(23, 2002.9), P(23, 1989.9)], F + H, F - 1, { walkable: false });
  W.face(P(31.4, 2002.9), P(17.6, 2002.9), F, F + H + .4, '#d9d5ca', K.BRICK, [], { p: .6 }); W.solid([P(17.6, 2002.3), P(31.4, 2002.3), P(31.4, 2002.9), P(17.6, 2002.9)], F + H, F - 1, { walkable: false });
  W.face(P(35.4, s), P(35.4, 1996.9), F, 22, '#9aa1a3', K.SEAM, [[3, 4.2, [[F, F + 2.15, { k: K.PLAIN, kc: '#3d4548', r: .06 }]]], [8, 16, [[F + .6, F + 3.4, { k: K.MURAL, kp: 2, r: .04 }]]], [19, 20.2, [[F, F + 2.15, { k: K.PLAIN, kc: '#3d4548', r: .06 }]]]], { p: .2 }); W.solid([P(35.4, 1996.9), P(40.8, 1996.9), P(40.8, s), P(35.4, s)], 22, F - 1, { walkable: false });

  // Ticonderoga Club: a shingled corner house inside the house
  const t0 = 2006.2, t1 = s, sh = '#6f6a45', tr = [P(19, t0), P(30.9, t0), P(30.9, t1), P(19, t1)], wd = (c) => ({ c, p: .55, q: .6, r: .12, shop: true });
  W.face(tr[0], tr[1], F + 1.2, F + 3.9, sh, K.TILE, [[1.5, 4.5, [[F + 1.35, F + 2.5, wd('#5d3b22')]]], [6.6, 9.6, [[F + 1.35, F + 2.5, wd('#5d3b22')]]]], { p: .18 }); W.face(tr[0], tr[1], F, F + 1.2, '#7a5230', K.WOOD, [], { p: .2 });
  W.face(tr[1], tr[2], F, F + 1.2, '#7a5230', K.WOOD, [[5.6, 6.8, [[F, F + 1.2, { k: K.WOOD, kc: '#3f2616', r: .1 }]]]], { p: .2 }); W.face(tr[1], tr[2], F + 1.2, F + 3.9, sh, K.TILE, [[1.4, 4.4, [[F + 1.35, F + 2.5, wd('#5d3b22')]]], [5.6, 6.8, [[F + 1.2, F + 2.2, wd('#3f2616')]]], [8.4, 12, [[F + 1.35, F + 2.5, wd('#5d3b22')]]]], { p: .18 }); W.face(tr[3], tr[0], F, F + 3.9, '#7a5230', K.WOOD, [], { p: .2 });
  W.solid(tr, F + 3.9, F - 1, { walkable: false }); W.sign('TICONDEROGA CLUB', [X(31, 2012.4), F + 2.75, 2012.4], [.0665, -.9978], .24, 8, '#22301f', { pad: .08 }); for (const z of [2010.6, 2014.4]) { const x = X(31.2, z); W.lathe(x, z, [[.06, F + 2.35], [.13, F + 2.45], [.13, F + 2.8], [0, F + 2.95]], 6, '#ffbf6a', K.GLOW); }
  for (const z of [2007.4, 2010, 2016.5, 2019]) W.shrub(X(31, z), z, .3, .5, '#4c6b34', F + 3.5);
  for (const [z, u] of [[2009, 15.4], [2013.5, 15.4], [2018, 15.4]]) { W.picnic(X(u, z), z, Math.PI / 2, F, OAK); W.solid([[X(u, z) - .75, z - 1], [X(u, z) + .75, z - 1], [X(u, z) + .75, z + 1], [X(u, z) - .75, z + 1]], F + .74, F - 1, { walkable: false }); }

  // ---------------------------------------------------------------- the seating hall
  stallNorth(W, P);
  { const a = P(13.5, n), b = P(13.5, 1962.2), l = b[1] - a[1], m = 10, w = l / m, d = [(b[0] - a[0]) / l, 1]; W.solid([P(12.9, n), a, b, P(12.9, 1962.2)], 22, F - 1, { walkable: false });   // planks laid as nested lozenges
    for (let i = 0; i < m; i++) for (let j = 0; j < 2; j++) { const o = (h, v) => [a[0] + d[0] * (i + h) * w + .02, F + (j + v) * 2.15, a[1] + (i + h) * w], c = o(.5, .5), e = [o(0, 0), o(1, 0), o(1, 1), o(0, 1)], C = ['#b08a5e', '#8a6a48', '#c9a877', '#75563a']; for (let q = 0; q < 4; q++) { const f = e[q], g = e[(q + 1) % 4], t = (i + j) % 2; W.tri(g, f, c, C[(q + t) % 4], K.WOOD, .16, t ? [[0, 0], [0, w], [w / 2, w / 2]] : [[0, 0], [w, 0], [w / 2, w / 2]]); } } W.face(a, b, F + 4.3, 22.8, WHITE, K.SEAM, [], { p: .2 }); }
  const ht = (u, z0, z1) => { W.box([P(u - .3, z0), P(u + .3, z0), P(u + .3, z1), P(u - .3, z1)], F + 1.02, F + 1.1, OAK, K.WOOD, { p: .15, under: true }); for (let z = z0 + .4; z < z1; z += 2.1) { W.post(X(u, z), z, .09, F, F + 1.02, BLACK); W.crate(X(u, z), z, .5, .5, 0, F, F + .03, BLACK); } W.solid([P(u - .3, z0), P(u + .3, z0), P(u + .3, z1), P(u - .3, z1)], F + 1.1, F - 1, { walkable: false }); for (let z = z0 + .5; z < z1 - .3; z += .95) for (const e of [-.6, .6]) W.stool(X(u + e, z), z, F, '#b98a52', .74); };
  ht(25.2, 1940.5, 1952.5);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const u = 16 + i * 2.6, z = 1940.4 + j * 5.3, x = X(u, z); W.picnic(x, z, Math.PI / 2, F, '#c79a5f', 3.4); W.solid([[x - .75, z - 1.7], [x + .75, z - 1.7], [x + .75, z + 1.7], [x - .75, z + 1.7]], F + .74, F - 1, { walkable: false }); }
  for (const z of [1943, 1947.5, 1952]) { const x = X(28.2, z); W.table(x, z, F, .45, OAK, 1.05); for (const [a, b] of [[.7, 0], [-.7, 0], [0, .7]]) W.stool(x + a, z + b, F, '#5c6468', .74); W.solid([[x - .3, z - .3], [x + .3, z - .3], [x + .3, z + .3], [x - .3, z + .3]], F + 1.1, F - 1, { walkable: false }); }
  for (let i = 0; i < 6; i++) W.wire([X(14, 1938 + i * 3.8), 21.3, 1938 + i * 3.8], [X(30.5, 1938 + i * 3.8), 21.3, 1938 + i * 3.8], .5, .008, BLACK, .75);

  // Hop City: the shop behind glass in the corner, the bar in front of its dark gable with the taps
  W.face(P(41, 1943.4), P(31.2, 1943.4), F, F + 3.6, '#2b2e30', 0, [[.6, 9.2, [[F, F + 3, { c: BLACK, p: 1.45, q: 1.5, shop: true, r: .05 }]]]]); W.face(P(31.2, 1943.4), P(31.2, n), F, F + 3.6, '#2b2e30', 0, [[.5, 7, [[F, F + 3, { k: K.GOODS, kp: .4, kc: OAK, r: .3 }]]]]);
  W.solid([P(31.2, n), P(41, n), P(41, 1943.4), P(31.2, 1943.4)], F + 3.6, F - 1, { walkable: false }); W.cap([P(31.2, n), P(41, n), P(41, 1943.4), P(31.2, 1943.4)], F + 3.6, '#5a6062');
  stall(33, -1, 1944, 1953.4, { c: '#2a2320', top: '#b98a52', depth: 6.5, wall: '#e8e6df', wk: K.TILE, wp: .16, goods: [.05, .95], shelf: '#33383a', menu: [.2, .5, .8], fascia: '#20242a', fk: 0, fh: 1.5, name: 'HOP CITY', plate: '#20242a', fg: 10, h: .95, stools: '#b98a52', sh: .74, lamps: 6, shade: '#c9922e' });
  W.sign('HOP CITY', [X(31.1, 1939.8), F + 3.15, 1939.8], [-.0665, .9978], .32, 2, '#d9d6cc', { pad: .08 });
  W.face(P(38, 1961.6), P(38, 1953.4), F, F + H + .4, '#c8cbc9', K.SEAM, [[1.2, 2.2, [[F, F + 2.15, { k: K.PLAIN, kc: '#3d4548', r: .06 }]]], [5.4, 6.4, [[F, F + 2.15, { k: K.PLAIN, kc: '#3d4548', r: .06 }]]]], { p: .2 }); W.solid([P(38, 1953.4), P(41, 1953.4), P(41, 1961.6), P(38, 1961.6)], 22, F - 1, { walkable: false }); W.sign('RESTROOMS', [X(37.97, 1957.5), F + 2.4, 1957.5], [-.0665, .9978], .24, 0, BLACK, { pad: .07 });
  hang(30, 1938.4, 'EXIT', 10, '#e8e8e4', .5, .28, F + 3.3); hang(15.4, 1964, 'RESTROOMS', 0, '#2b2e30', 1.2, .3, F + 2.95);
  // December: paper snowflakes over the aisles, two wreaths
  for (let i = 0; i < 12; i++) { const u = i % 2 ? 33.4 : 15.4, z = 1961 + i * 4.7, x = X(u, z), y = F + 3.35 + (i % 3) * .15; for (let a = 0; a < 3; a++) { const c = .34 * Math.cos(a * 1.047), q = .34 * Math.sin(a * 1.047); W.beam([x - c, y - q, z], [x + c, y + q, z], .02, .06, '#f2f4f4', 0, { ends: false }); } W.strut([x, y + .3, z], [x, 21.3, z], .005, '#888888'); }
}

function stallNorth(W, P) {   // Little Tart Bakeshop looks north over the tables
  const G = '#1f4a3a', z = 1957.8, b = (u0, u1, z0, z1, y0, y1, c, k, o) => W.box([P(u0, z0), P(u1, z0), P(u1, z1), P(u0, z1)], F + y0, F + y1, c, k, o);
  b(18.4, 30.6, z + .1, z + .8, 0, 1.03, G, K.WOOD, { p: -.3, lidK: 0 }); b(18.3, 30.7, z, z + .9, 1.03, 1.1, '#e9e6dd', 0, { under: true }); b(21, 26, z + .15, z + .55, 1.1, 1.45, '#b9c6c8', K.GLASS, { p: 120.95, lid: '#cfd8da' });
  W.face(P(18.2, 1963), P(30.8, 1963), F, F + 3.9, '#ece4cf', K.WOOD, [[2, 10.5, [[F + 1.3, F + 2.9, { k: K.GOODS, kp: .4, kc: '#b98a52', r: .25 }]]]], { p: .2 });
  for (const [u, t] of [[18.2, 1], [30.8, -1]]) b(Math.min(u, u + t * .1), Math.max(u, u + t * .1), z + .2, 1963.1, 0, 3.2, '#ece4cf', K.WOOD, { p: .2 });
  b(18.2, 30.8, z, z + .15, 3.25, 4, G, 0); W.sign('LITTLE TART', [X(24.5, z), F + 3.45, z - .03], [-1, 0], .42, 0, G, { pad: .05 });
  for (const u of [20, 22.5, 25, 27.5, 29.5]) W.dome(X(u, z + .5), z + .5, F + 2.3, .2, '#e9e6dd', .95, '#ffca85'); for (const u of [19.6, 28.6]) { b(u, u + 1.7, z + .95, z + 1.02, 2.3, 3, '#17191b', K.MENU); }
  W.solid([P(17.8, z), P(31.2, z), P(31.2, 1963.2), P(17.8, 1963.2)], F + 3.2, F - 1, { walkable: false });
}
