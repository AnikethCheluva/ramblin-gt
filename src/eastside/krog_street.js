// Krog Street's other buildings: 124 Krog ("the Gravel Building"), the Stove Works with its open corner and the breezeway to the
// BeltLine, the brick Butler building, Ayla on Krog, the Emerson townhouses, poles and wires. Footprints from OpenStreetMap,
// heights from the 2018 lidar where the building is older, storeys from photos where it is newer.
import { K, rect, bays, lerp, side } from './krog_kit.js';

const BLACK = '#15171a', BRICK = '#95624f', STEEL = '#aab0b3', CONC = '#b9b4a9', OAK = '#8a6440';
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), on = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
export const shade = (W, a, b, y, d, c = BLACK, t = .22) => { const s = side(a, b, d); W.box([a, b, [b[0] + s[0], b[1] + s[1]], [a[0] + s[0], a[1] + s[1]]], y, y + t, c, 0, { under: true }); };   // a flat canopy over a front
export const mark = (W, t, a, b, u, y, h, fg, bg, d = .05, o = {}) => { const l = len(a, b), p = on(a, b, u / l), s = side(a, b, d); W.sign(t, [p[0] + s[0], y, p[1] + s[1]], [(a[0] - b[0]) / l, (a[1] - b[1]) / l], h, fg, bg, o); };   // words on the front a-b, u metres from a
// upright strips standing out of the front a-b at the given places
export const piers = (W, a, b, at2, w, d, y0, y1, c, k = K.BRICK) => { const l = len(a, b); for (const u of at2) { const p = on(a, b, (u - w / 2) / l), q = on(a, b, (u + w / 2) / l), s = side(a, b, d); W.box([p, q, [q[0] + s[0], q[1] + s[1]], [p[0] + s[0], p[1] + s[1]]], y0, y1, c, k); } };

export async function street(W) {
  W.part('works'); W.paint([3047.6, 2030.2], [3055, 2030.2], 7.4, '#ffffff', K.STRIPE);   // the hatched table crossing between the stair and the market's south passage
  W.part('works'); gravel(W); await W.breathe(); works(W); await W.breathe();
  W.part('south'); butler(W); await W.breathe(); ayla(W); await W.breathe(); emerson(W); await W.breathe();
  W.part('works'); lines(W);
}

function gravel(W) {   // 124 Krog Street, 2023: red brick, black grids, a double gable towards Irwin Street and the passage
  const NW = [3007.5, 1902.6], NE = [3046.2, 1902.1], SE = [3041, 1934.8], SW = [3002.7, 1933.8], P = (s, t) => { const a = on(NW, NE, s), b = on(SW, SE, s); return on(a, b, t); };
  const eave = 28.4, top = 31.6, val = 29.2, hy = (s) => (s < .24 ? lerp(eave, top, s / .24) : s < .5 ? lerp(top, val, (s - .24) / .26) : s < .76 ? lerp(val, top, (s - .5) / .26) : lerp(top, eave, (s - .76) / .24));
  const g = { c: BLACK, p: .72, q: .78, r: .22 }, sh = { c: BLACK, p: 1.3, q: 1.5, r: .3, shop: true }, up = [[21.9, 24.4, g], [25.4, 27.6, g]], lN = len(NW, NE), lE = len(NE, SE), lS = len(SE, SW), lW = len(SW, NW);
  W.face(NW, NE, 15.8, (u) => hy(u / lN), BRICK, K.BRICK, bays(lN, 8, 3, [[...[17.8, 20.9], sh], ...up], .8).map((c, i) => (i < 2 ? [c[0], c[1], [[19.8, 21, sh], ...up]] : c)), { v0: 17, breaks: [.24, .5, .76].map((s) => s * lN) });
  W.face(NE, SE, 15.8, eave, BRICK, K.BRICK, bays(lE, 7, 3, [[17.35, 20.8, sh], ...up], .8), { v0: 17 });
  W.face(SE, SW, 15.8, (u) => hy(1 - u / lS), BRICK, K.BRICK, bays(lS, 8, 3, [[17.6, 20.8, sh], ...up], .8).map((c, i) => (i > 6 ? [c[0], c[1], [[20.9, 24.3, sh], up[1]]] : c)), { v0: 17, breaks: [.24, .5, .76].map((s) => s * lS) });
  W.face(SW, NW, 18, eave, BRICK, K.BRICK, bays(lW, 6, 3.6, [[20.95, 24.4, sh], up[1]], .8), { v0: 17 });
  for (const [a, b, l, n, y, f] of [[NW, NE, lN, 8, 16, (u) => hy(u / lN)], [NE, SE, lE, 7, 16, () => eave], [SE, SW, lS, 8, 16, (u) => hy(1 - u / lS)], [SW, NW, lW, 6, 18, () => eave]]) for (let i = 0; i <= n; i++) { const u = .8 + (l - 1.6) * i / n; piers(W, a, b, [u], .55, .14, y, f(u) - .5, BRICK); }
  for (const [a, b, d] of [[NE, SE, 1.4], [NW, NE, 1]]) shade(W, a, b, 21.05, d);
  // the roof: grey seams on both gables, a white well with the machines between the ridges
  const q = (s0, s1, t0, t1) => { const y0 = hy(s0) + .05, y1 = hy(s1) + .05, a = P(s0, t1), b = P(s1, t1), c = P(s1, t0), d = P(s0, t0), w = len(a, b), m = len(a, d); W.quad([a[0], y0, a[1]], [b[0], y1, b[1]], [c[0], y1, c[1]], [d[0], y0, d[1]], '#7f868a', K.SEAM, { p: .45, t: [[0, 0], [0, w], [m, w], [m, 0]] }); };
  q(-.012, .24, -.015, 1.015); q(.76, 1.012, -.015, 1.015); for (const [t0, t1] of [[-.015, .15], [.72, 1.015]]) { q(.24, .5, t0, t1); q(.5, .76, t0, t1); }
  const we = [P(.24, .15), P(.76, .15), P(.76, .72), P(.24, .72)]; W.cap(we, 27.4, '#dcdcd7'); we.slice().reverse().forEach((a, i, A) => { const b = A[(i + 1) % 4]; W.face(a, b, 27.4, i % 2 ? top - .05 : (u) => hy(.24 + .52 * u / len(a, b)) + .04, '#d6d6d1', 0, [], { breaks: [len(a, b) / 2] }); });
  for (const [x, z, w, d] of [[3027, 1911, 8, 3.4], [3022, 1920, 7, 4], [3032, 1920, 3, 3]]) W.crate(x, z, w, d, .02, 27.4, 29.4, '#aeb3b4', K.SEAM, { p: .6 });
  for (const [s, d] of [[.12, 1], [.88, -1]]) for (let i = 0; i < 6; i++) { const c = P(s, .08 + i * .17), k = d * (top - eave) / (.24 * lN), y = (x) => hy(s) + .16 + k * x; W.quad([c[0] - 1, y(-1), c[1] + .8], [c[0] + 1, y(1), c[1] + .8], [c[0] + 1, y(1), c[1] - .8], [c[0] - 1, y(-1), c[1] - .8], '#e4e8e8', K.GLASS, { p: 161.99 }); }
  W.solid([NW, NE, SE, SW], eave, 12); W.solid([P(0, 0), P(.24, 0), P(.24, 1), P(0, 1)], 30, eave - .1); W.solid([P(.76, 0), P(1, 0), P(1, 1), P(.76, 1)], 30, eave - .1);
  // south: the black glass box over the passage, shops under it
  const b0 = P(.28, 1.002), b1 = P(.86, 1.002), o = side(b1, b0, 2.3), c0 = [b0[0] + o[0], b0[1] + o[1]], c1 = [b1[0] + o[0], b1[1] + o[1]], gl = [[21.5, 25.1, { c: BLACK, p: 1.5, q: 3.6, r: .06 }]], w = len(c1, c0);
  W.face(c1, c0, 21.2, 25.5, BLACK, 0, [[.15, w - .15, gl]]); W.face(b1, c1, 21.2, 25.5, BLACK, 0, [[.15, 2.1, gl]]); W.face(c0, b0, 21.2, 25.5, BLACK, 0, [[.15, 2.1, gl]]); W.cap([b0, b1, c1, c0], 25.5, '#3a3f42'); W.cap([b0, b1, c1, c0], 21.2, OAK, K.WOOD, { p: .15, up: false }); W.solid([b0, b1, c1, c0], 25.5, 21.2);
  mark(W, 'THE SALTY', SE, SW, 5.2, 20.95, .42, 8, null, .35); mark(W, 'ROWAN', SE, SW, 15, 20.95, .42, 8, null, .35); mark(W, 'THE SALTY', NE, SE, 27.5, 21.24, .55, 8, null, 1.3); mark(W, 'YETI', NE, SE, 5, 21.24, .8, 8, null, 1.3); mark(W, 'YETI', NW, NE, 34, 21.24, .8, 8, null, .9);   // on the front edge of the canopy
  W.box(rect(3046.4, 1905, 3047.5, 1905.1), 22, 25, BLACK, 0); for (const [z, r] of [[1904.98, -1], [1905.12, 1]]) { W.sign('124', [3046.95, 24.2, z], [r, 0], .4, 8, BLACK); }
  // west: the porch over the BeltLine, its deck on the trail's level, seat steps down to the lawn
  const d0 = [2999.6, 1932.5], d1 = [3004.4, 1903.4], sw = [3002.6, 1933.4], nw = [3007.3, 1903];
  W.box([d0, d1, nw, sw], 17, 20.85, CONC, K.CONC, { p: 2.4, lid: '#8d7a60', lidK: K.WOOD, lidP: .18 }); W.solid([d0, d1, nw, sw], 20.85, 15);
  for (let i = 1; i < 4; i++) { const e = side(d0, d1, .7 * i), f = side(d0, d1, .7 * (i - 1)), y = 20.85 - i * .22; const R = [[d0[0] + e[0], d0[1] + e[1]], [d1[0] + e[0], d1[1] + e[1]], [d1[0] + f[0], d1[1] + f[1]], [d0[0] + f[0], d0[1] + f[1]]]; W.box(R, 17, y, i % 2 ? OAK : CONC, i % 2 ? K.WOOD : K.CONC, { p: .18 }); W.solid(R, y, 15); }
  W.quad([d0[0] - .1, 24.9, d0[1]], [sw[0], 24.6, sw[1]], [nw[0], 24.6, nw[1]], [d1[0] - .1, 24.9, d1[1]], '#2c3033', K.SEAM, { p: .4 }); W.quad([d1[0] - .1, 24.75, d1[1]], [nw[0], 24.45, nw[1]], [sw[0], 24.45, sw[1]], [d0[0] - .1, 24.75, d0[1]], OAK, K.SOFFIT, { p: .25 });
  W.beam([d0[0] - .1, 24.8, d0[1]], [d1[0] - .1, 24.8, d1[1]], .14, .34, BLACK); for (let i = 0; i < 6; i++) { const p = on(d0, d1, (i + .05) / 5.1); W.post(p[0] + .15, p[1], .18, 20.8, 24.7, BLACK); W.solid(rect(p[0], p[1] - .15, p[0] + .3, p[1] + .15), 24.7, 20, { walkable: false }); }
  mark(W, 'PATAGONIA', d0, d1, 14.8, 24.98, .55, 0, BLACK, .16, { pad: .05 });
}

function works(W) {   // 112 Krog Street: the stove works' long sheds
  const w = (z) => 2997.1 - (z - 1943.2) * .1527, e = (z) => 3047.2 - (z - 1944.5) * .0308, SID = '#9aa0a1', WHITE = '#d3d3cd', PL = 19.8, eave = 26.05, set = 2.7, z0 = 1951, zp = 2010, zs = 2041.8;
  const big = { c: '#dfe3e2', p: 1.05, q: 1, r: .12 }, dark = (o) => ({ c: BLACK, p: 1.1, q: 1.2, r: .18, shop: true, ...o });
  const seam = (a, b, c, d, col = '#c9c7bf') => W.quad(a, b, c, d, col, K.SEAM, { p: .6, t: [[0, 0], [0, 20], [60, 20], [60, 0]] });
  // ---- the roof: the long gable, the flat white strip on the trail, the lower sheds at both ends
  const R = 3023, yR = 27.8, yw = 25.9, xw = 3000.6, eo = (z) => e(z) + .25;
  seam([R, yR, zs], [eo(zs), eave, zs], [eo(z0), eave, z0], [R, yR, z0]); seam([xw, yw, zs - 2], [R, yR, zs - 2], [R, yR, 1982], [xw, yw, 1982]); W.quad([R, 25.6, 1982], [R, 25.6, z0], [R, yR, z0], [R, yR, 1982], '#c4c5c1', K.SEAM, { p: .4 });
  W.face([R, z0], [eo(z0), z0], 24.6, (u) => lerp(yR, eave, u / (eo(z0) - R)), SID, K.SEAM, [], { p: .3 }); W.face([R, 1982], [xw, 1982], 25.2, (u) => lerp(yR, yw, u / (R - xw)), WHITE, K.SEAM, [], { p: .3 }); W.face([R, 1982.02], [xw, 1982.02], 25, 25.1, WHITE);
  W.beam([eo(zs), eave - .12, zs], [eo(z0), eave - .12, z0], .2, .26, '#dfe1df');
  W.cap([[w(z0), z0], [R, z0], [R, 1982], [xw, 1982], [xw, 2010], [w(2010), 2010]], 25.4, '#dededa'); for (const [x, z] of [[2998, 1958], [3004, 1958], [3010, 1958], [3018, 1958], [2998, 1967], [3004, 1967], [3018, 1967], [2996, 1978], [3004, 1978], [3011, 1978], [2994, 1987], [2993, 1995]]) W.crate(x, z, 1.3, 1.3, 0, 25.4, 25.75, '#b7bcbd', 0, { lid: '#dfe6e8' });
  for (const [x, z] of [[3000, 1961], [3000, 1973], [3007, 1966], [2996, 1990], [2996, 2001], [3021, 1960], [3021, 1972]]) W.crate(x, z, 1.8, 2.4, 0, 25.4, 26.8, '#a9afb1', K.SEAM, { p: .6 });
  // ---- Krog Street: the wall with the giant letters, the walk behind its railing, siding and white windows, steel posts under the eave
  const ea = [e(z0), z0], eb = [e(zp), zp]; W.face([ea[0], z0], [eb[0], eb[1]], 15.4, PL + .1, '#8f897c', K.STONE); W.quad([eb[0], PL + .1, zp], [ea[0], PL + .1, z0], [ea[0] - set, PL + .1, z0], [eb[0] - set, PL + .1, zp], CONC, K.CONC, { p: 2.4 }); W.solid([[ea[0] - set, z0], ea, eb, [eb[0] - set, zp]], PL + .1, 14);
  W.rail([[e(z0 + .2) - .12, z0 + .2], [eb[0] - .12, zp - .1]], 1.1, PL + .1, 1, { c: STEEL });
  const sa = [ea[0] - set, z0], sb = [eb[0] - set, zp]; W.face(sa, sb, PL, 26.1, SID, K.SEAM, bays(len(sa, sb), 11, 3.7, [[PL + .1, 23.9, big]], 1), { p: .22 });
  for (let i = 0; i < 13; i++) { const z = lerp(z0 + .4, zp - .4, i / 12), x = e(z) - .3; W.beam([x, 16.5, z], [x, eave - .4, z], .24, .24, STEEL); W.beam([x, eave - .45, z], [x - set, eave - .2, z], .14, .22, STEEL); W.strut([x, 24.6, z], [x - 1.5, eave - .4, z], .05, STEEL); if (i % 2) W.dome(x - set + .5, z + 2.4, 24.6, .2, BLACK); }
  W.quad([eo(zs), eave - .2, zs], [R, yR - .25, zs], [R, yR - .25, z0], [eo(z0), eave - .2, z0], '#dfe0dc', K.SOFFIT, { p: .2, t: [[0, 0], [0, 24], [90, 24], [90, 0]] }); W.quad([R, yR - .25, zs - 2], [xw, yw - .15, zs - 2], [xw, yw - .15, zp], [R, yR - .25, zp], '#dfe0dc', K.SOFFIT, { p: .2, t: [[0, 0], [0, 24], [32, 24], [32, 0]] });
  for (const [t, c, d] of [[.36, '#d9d6cc', .05], [.15, '#8f897c', .09]]) W.letters('KROG DISTRICT', [e(2002) + .02, 17, 2002], [.0308, -.9995], 2.78, t, d, c, 0, { w: .29, t0: .36 });   // painted, seen from across the street
  for (let i = 0; i < 26; i++) { const z = 1953 + i * 2.2; W.shrub(e(z) + .5, z, .45, .5, i % 3 ? '#4a6a38' : '#6d7d40'); }
  // ---- the north shed on the passage
  const n0 = [w(1943.2), 1943.2], n1 = [e(1943.6), 1943.8]; W.face(n0, n1, 15.6, 24.6, '#b9b5aa', K.BRICK, bays(len(n0, n1), 9, 3, [[21.4, 23.4, { c: BLACK, p: .75, q: .7, r: .15 }]], 1), { p: .7 }); W.face(n1, [e(z0), z0], 15.4, (u) => 24.6 + u * .14, '#b9b5aa', K.BRICK, [[1.6, 5.4, [[19.9, 23.4, big]]]], { p: .7 }); W.face([w(z0), z0], n0, 18, 25, '#b9b5aa', K.BRICK, [[2, 6, [[20.6, 23.6, dark()]]]], { p: .7 });
  seam([w(z0), 25.6, z0], [R + 22, 25.6, z0], [n1[0], 24.6, 1943.6], [n0[0], 24.6, 1943], '#7c8487'); W.quad([R, 25.5, z0 + .02], [w(z0), 25.5, z0 + .02], [w(z0), 25, z0 + .02], [R, 25, z0 + .02], WHITE); W.solid([n0, n1, [e(z0) - .2, z0 + .5], [w(z0), z0 + .5]], 25, 12);
  W.quad([n0[0], 23.9, n0[1] - .03], [n1[0], 23.9, n1[1] - .03], [n1[0], 24.6, n1[1] - .03], [n0[0], 24.6, n0[1] - .03], '#4b5154', K.SEAM, { p: .3 });
  // ---- the trail side: white brick with dark windows, then the breezeway, then LikeMinds in black ribbed metal, the yellow corner
  const t0 = [w(z0), z0], t1 = [w(zp), zp]; W.face(t1, t0, 18.5, 25.9, '#cfcac0', K.BRICK, bays(len(t0, t1), 12, 3, [[21.2, 24.3, dark({ p: .75, q: .78 })]], 1.2).map((c, i) => (i % 4 === 2 ? [c[0], c[1], [[20.75, 24.1, dark({ p: 1, q: 1.6 })]]] : c)), { p: .85 });
  shade(W, [w(1997), 1997], [w(1992), 1992], 24.3, 1.3); shade(W, [w(1973.5), 1973.5], [w(1968.5), 1968.5], 24.3, 1.3); mark(W, 'SPECIALIZED', t1, t0, 8, 24.8, .5, 2, null); mark(W, 'CAM KIRK STUDIOS', t1, t0, 32, 24.8, .42, 1, null);
  W.solid([t0, [R, z0], [R, zp], t1], 25.5, 14); W.solid([[R, z0], sa, sb, [R, zp]], 26.9, 14);
  // the breezeway: from the trail down to the corner hall
  const xe = 3021, b0 = w(2012), zb = 2026.2, fl = (x) => lerp(21.3, PL, Math.max(0, Math.min(1, (x - 2989) / (xe - 2989)))), m = 12;
  W.face([b0 - 1.4, zb], [b0 - 1.4, zp], 20.6, 21.3, CONC, K.CONC);   // the low step at the trail's end
  for (let i = 0; i < m; i++) { const x0 = lerp(b0 - 1.4, xe, i / m), x1 = lerp(b0 - 1.4, xe, (i + 1) / m), ya = fl(x0), yb = fl(x1); W.quad([x0, ya, zb], [x1, yb, zb], [x1, yb, zp], [x0, ya, zp], '#c3beb3', K.PAVE, { p: 1.8, t: [[x0, zb], [x1, zb], [x1, zp], [x0, zp]] }); for (let j = 0; j < 4; j++) W.solid(rect(lerp(x0, x1, j / 4), zp, lerp(x0, x1, (j + 1) / 4) + .02, zb), fl(lerp(x0, x1, (j + .5) / 4)), 16); }
  const N0 = [xe, zp], N1 = [w(zp), zp], S0 = [w(zb), zb], S1 = [xe, zb]; W.face(N0, N1, 18.5, 25.8, BRICK, K.BRICK, [[2, 11, [[fl(3014) + .05, 23.4, { c: '#e7e6e0', p: 1.4, q: 1.7, r: .15, shop: true }]]], [14, 18, [[20.6, 23.4, dark()]]], [22, 30, [[21.1, 23.8, dark()]]]]);
  W.face(S0, S1, 18.5, 25.8, '#8f9699', K.SEAM, [[4, 8, [[21, 23.6, dark()]]], [11, 22, [[20.8, 24, { k: K.MURAL, kp: 6, r: .03 }]]], [25, 33, [[20.1, 23.4, dark()]]]], { p: .2 });
  W.face([3010.5, zp + .06], [3004, zp + .06], 20.3, 24.6, '#d9dad6', K.SEAM, [], { p: .16 }); mark(W, "JENI'S", N0, N1, 6.5, 24, .62, 13, null); mark(W, 'SPECIALIZED', N0, N1, 26, 24.3, .45, 8, null);
  W.beam([w(zp) - .7, 24.6, zp - .4], [w(zb) - .7, 24.6, zb + .4], .3, .6, '#23272a'); mark(W, 'THE KROG DISTRICT', [w(zb) - .86, zb], [w(zp) - .86, zp], 8.1, 25, .85, 13, null, .05); for (const z of [zp + .6, zb - .6]) { W.beam([w(z) - .7, 20.5, z], [w(z) - .7, 24.4, z], .26, .26, '#23272a'); W.solid(rect(w(z) - .9, z - .2, w(z) - .5, z + .2), 25, 19, { walkable: false }); }
  for (let i = 0; i < 6; i++) W.wire([2992 + i * 5, 25, zp + .1], [2994 + i * 5, 25, zb - .1], .6, .01, BLACK, .7);
  for (const x of [2993, 3001, 3009, 3017]) { W.dome(x, 2018, 24, .3, '#d8d9d6', 1.4); W.box(rect(x - .9, 2023.8, x + .9, 2024.5), fl(x) - .3, fl(x) + .45, OAK, K.WOOD, { p: .15 }); W.solid(rect(x - .9, 2023.8, x + .9, 2024.5), fl(x) + .45, 18); }
  W.sheet([[2978.2, 2010.4], [b0 - 1.35, 2010.2], [b0 - 1.35, 2026], [2976, 2026.2]], '#c3beb3', K.PAVE, .06, { p: 1.8 }); W.sheet([[w(2027) - 3.9, 2026.4], [w(2027) - .1, 2026.4], [w(2061) - .1, 2061], [w(2061) - 3.9, 2061]], '#b7b1a5', K.PAVE, .05, { p: 1.8 });
  // LikeMinds (from June 2026 to the end of the year) and the tail with the yellow corner
  const l0 = [w(zb), zb], l1 = [w(2062), 2062], l2 = [w(2086), 2086]; W.face(l1, l0, 18.5, 27, '#24282b', K.SEAM, bays(len(l0, l1), 5, 5.4, [[21.45, 24.6, dark({ p: 1.35, q: 1.5 })]], 1), { p: .18 }); mark(W, 'LIKEMINDS', l1, l0, 25, 25.3, 1, 12, null);
  W.face(l2, l1, 18.5, 26.4, '#d8d6cf', K.SEAM, [[12, 16, [[21.6, 24.4, dark()]]], [18, 22, [[21.6, 24.4, dark()]]]], { p: .2 }); { const a = [l2[0] - .05, 2086.05], b = [w(2076), 2076]; W.face([a[0], a[1]], [b[0] - .05, b[1]], 18.5, 25.6, '#e0ac26', K.SEAM, [[2.4, 7.6, [[21.65, 24.2, dark()]]]], { p: .18 }); W.face([2988, 2086.05], a, 18.5, 25.6, '#e0ac26', K.SEAM, [[3, 9, [[21.5, 24, dark()]]]], { p: .18 }); mark(W, 'BELL STREET BURRITOS', a, b, 5, 24.6, .5, 1, null); shade(W, a, b, 24.3, 1.6, '#8c6a18', .12); }
  W.face([3016.7, 2086.2], [2988, 2086.1], 18, 26.4, '#cfccc4', K.SEAM, bays(28, 4, 3, [[21.4, 24, dark()]]), { p: .2 }); W.face([3017.2, 2062], [3016.7, 2086.2], 17, 26.4, '#cfccc4', K.SEAM, bays(24, 4, 3.4, [[19.9, 23, dark()]]), { p: .2 });
  W.roof([l0, [xe, zb], [3030.4, zs], [3030.4, 2061.9], l1], 27, '#dedcd5', { parapet: .25 }); W.roof([l1, [3017.2, 2062], [3016.7, 2086.2], l2], 26.5, '#d9d7d0', { parapet: .25 }); W.face([3030.4, 2061.9], l1, 26, 27, WHITE); W.solid([l1, [3017.2, 2062], [3016.7, 2086.2], l2], 26.2, 14);
  for (let i = 0; i < 5; i++) { const z = 2031 + i * 6.3, x = w(z) - 2.2; W.umbrella(x, z, 21.2, 1.35, i % 2 ? '#24282b' : '#c9c2b0'); W.table(x, z, W.H(x, z) + .03, .5, OAK); }
  // ---- the open corner: hall floor, the stair from the crossing, timber bleachers, ropes, gabions
  const xE = (z) => e(z) - .1, hall = [[xe, zp], [xE(zp), zp], [xE(2027.4), 2027.4], [3041.2, 2027.4], [3041.2, 2041.8], [xe, 2041.8]];
  W.cap(hall, PL, '#c6c1b6', K.PAVE, { p: 1.8 }); W.solid(hall, PL, 13); W.face([xE(zp), zp], [xE(2027.4), 2027.4], 15.4, PL, '#8f897c', K.STONE); W.face([xE(2027.4), 2027.4], [3041.2, 2027.4], 15.4, PL, CONC, K.CONC, [], { p: 2.4 }); W.face([3041.2, 2041.8], [xe, 2041.8], 16, PL, CONC, K.CONC, [], { p: 2.4 });
  W.stairs([3041.2, 2030.8], [3046.6, 2030.8], 6.6, PL, 16.7, 18, CONC); for (const z of [2027.6, 2030.8, 2034]) W.rail([[3041.2, z], [3045.2, z]], .95, (x) => lerp(PL, 16.75, (x - 3041.2) / 5.4), 5, { c: STEEL, top: PL + .9 });
  for (let i = 0; i < 6; i++) { const x0 = 3041.2 + i * .85, y = PL - i * .5, q = rect(x0, 2034.3, x0 + .86, 2039.4); W.box(q, 15.6, y, i % 2 ? '#8a4f2c' : '#95582f', K.WOOD, { p: .16 }); W.solid(q, y, 14); }
  W.box(rect(3041.2, 2039.5, 3046.9, 2041.9), 15.4, 18.2, '#8d8a84', K.GABION); W.solid(rect(3041.2, 2039.5, 3046.9, 2041.9), 18.2, 14); W.box(rect(3044.2, 2041.9, 3046.9, 2049), 15.4, 17.9, '#8d8a84', K.GABION); W.solid(rect(3044.2, 2041.9, 3046.9, 2049), 17.9, 14); for (let i = 0; i < 8; i++) W.grass(3042 + i * .62, 2040.7, .5, .8, '#6f8246', 18.2);
  for (const z of [2013.5, 2016.2, 2018.9]) { const x = xE(z) - .4; W.quad([x, 20.2, z + 2.5], [x, 20.2, z], [x, 25.5, z], [x, 25.5, z + 2.5], '#ffffff', K.ROPE, { p: 5.3 }); W.quad([x - .02, 20.2, z], [x - .02, 20.2, z + 2.5], [x - .02, 25.5, z + 2.5], [x - .02, 25.5, z], '#ffffff', K.ROPE, { p: 5.3 }); } W.rail([[xE(zp + .4), zp + .4], [xE(2027.4), 2027.4], [3041.2, 2027.4]], 1.1, PL, 1, { c: STEEL });
  for (const [x, z] of [[3023, 2011], [3034, 2011], [3044.8, 2011], [3023, 2020.5], [3034, 2020.5], [3044.6, 2021.6], [3023, 2031], [3034, 2031], [3040.6, 2027], [3040.6, 2035], [3023, 2041], [3034, 2041.2], [3044.1, 2041.2]]) { const y = x < 3024 ? 27 : lerp(yR, eave, (x - R) / 24) - .4, f = x > 3041 && z > 2030 ? 18 : PL; W.beam([x, f, z], [x, y - 1.4, z], .34, .34, STEEL); W.box(rect(x - .35, z - .35, x + .35, z + .35), f - .2, f + .9, CONC, K.CONC); W.solid(rect(x - .35, z - .35, x + .35, z + .35), f + 5, f - .5, { walkable: false, id: `es_krog:lamp${x | 0}${z | 0}` }); for (const s of [-1, 1]) W.beam([x, y - 1.5, z], [x + s * 1.7, y - .2 - s * (x < 3024 ? 0 : .12), z], .14, .2, STEEL); }
  for (const z of [2011, 2020.5, 2031, 2041.2]) { W.beam([R, 27.2, z], [3046.4 - (z - 2000) * .03, 25.5, z], .2, .34, STEEL); } W.beam([R, 27, zp], [R, 27, zs], .2, .4, STEEL); W.beam([3034, 26.5, zp], [3034, 26.5, zs], .2, .4, STEEL);
  for (const [x, z] of [[3028, 2015], [3039, 2015], [3028, 2025.5], [3039, 2024], [3028, 2036], [3037, 2036]]) { W.dome(x, z, 24.2, .34, '#d8d9d6', 1.8); W.bulb([x, 24.25, z], .13); }
  W.face(sb, [xe, zp], PL, 26.8, SID, K.SEAM, [[1.5, 7, [[PL + .05, 23.8, big]]], [9.5, 15, [[PL + .05, 23.8, big]]]], { p: .22 }); for (let i = 0; i < 3; i++) { W.box(rect(3025 + i * 4, 2013, 3027.6 + i * 4, 2014.6), PL, PL + .45, OAK, K.WOOD, { p: .16 }); W.solid(rect(3025 + i * 4, 2013, 3027.6 + i * 4, 2014.6), PL + .45, 18); } for (let i = 0; i < 4; i++) { W.picnic(3026 + (i % 2) * 5, 2024 + (i > 1 ? 9 : 0), 0, PL, OAK); W.solid(rect(3025 + (i % 2) * 5, 2023.3 + (i > 1 ? 9 : 0), 3027 + (i % 2) * 5, 2024.7 + (i > 1 ? 9 : 0)), PL + .74, 18, { walkable: false }); }
  W.face([xe, zb], [xe, zs], PL, 26.9, '#24282b', K.SEAM, [[2, 7, [[PL + .05, 23.4, dark()]]], [9, 14, [[PL + .05, 23.4, dark()]]]], { p: .18 }); W.face([xe, zs], [xe, 2061.9], 17.5, 26.9, '#8b8f90', K.SEAM, [[3, 8, [[PL, 23, dark()]]], [11, 16, [[PL, 23, dark()]]]], { p: .2 }); W.solid([l0, [xe, zb], [xe, 2061.9], l1], 26.9, 14);
  W.cap([[xe, zs], [3030.4, zs], [3030.4, 2061.9], [xe, 2061.9]], 26.5, '#dfe0dc', K.SOFFIT, { up: false, p: .2 }); W.cap([[xe, zs], [3030.4, zs], [3030.4, 2061.9], [xe, 2061.9]], PL, '#c6c1b6', K.PAVE, { p: 1.8 }); W.solid([[xe, zs], [3030.4, zs], [3030.4, 2061.9], [xe, 2061.9]], PL, 15); W.face([3030.4, 2061.9], [3030.4, zs], 16, PL, CONC, K.CONC, [], { p: 2.4 });   // the covered walk on the motor court
  W.face([3030.4, zs], [3030.4, 2061.9], 26.2, 27, WHITE); for (const z of [2047, 2054, 2061]) { W.beam([3030, PL, z], [3030, 26.5, z], .26, .26, STEEL); W.solid(rect(3029.8, z - .2, 3030.2, z + .2), 26, 18, { walkable: false }); }
  W.stairs([3036, 2041.8], [3036, 2044.7], 5, PL - .15, 18.35, 9, CONC); W.rail([[3041.1, 2041.7], [3038.6, 2041.7]], 1.05, PL); W.rail([[3033.4, 2041.7], [3030.5, 2041.7], [3030.5, 2052.4]], 1.05, PL); W.stairs([3030.4, 2054.5], [3033.3, 2054.5], 3.4, PL - .15, 18.35, 9, CONC); W.rail([[3030.5, 2056.4], [3030.5, 2061.8], [xe, 2061.8]], 1.05, PL);
  // ---- the passage between the two: planters, benches, the stair up to the trail
  const s0 = 3010.4, s1 = 3004.6, pz = [1935.8, 1942.6]; W.stairs([s1, 1939.2], [s0, 1939.2], 3, 20.05, 17.75, 14, CONC); W.rail([[s1, 1937.6], [s0, 1937.6]], .95, (x) => lerp(20.2, 17.6, (x - s1) / (s0 - s1)), 5, { c: STEEL, top: 21 }); W.rail([[s1, 1940.8], [s0, 1940.8]], .95, (x) => lerp(20.2, 17.6, (x - s1) / (s0 - s1)), 5, { c: STEEL, top: 21 });
  for (let i = 0; i < 5; i++) { const y = 20 - i * .5, x0 = s1 + i * 1.16, q = rect(x0, 1940.9, x0 + 1.16, pz[1]); W.box(q, 16.5, y, i % 2 ? CONC : OAK, i % 2 ? K.CONC : K.WOOD, { p: .18 }); W.solid(q, y, 14); const r = rect(x0, pz[0] - .5, x0 + 1.16, 1937.5); W.box(r, 16.5, y - .1, '#a39a8a', K.CONC); W.solid(r, y - .1, 14); W.grass(x0 + .7, 1936.4, .6, .9, '#7d8748', y - .1); }
  { const q = [[2998.6, 1935], [s1, 1935], [s1, 1942.8], [2997.6, 1942.8]]; W.sheet(q, '#bdb8ad', K.PAVE, .05, { y: 20.2, p: 1.8 }); W.box([[s1 - .6, 1935], [s1 + .02, 1935], [s1 + .02, 1942.8], [s1 - .6, 1942.8]], 17, 20.17, CONC, K.CONC); W.solid([[3000, 1935], [s1, 1935], [s1, 1942.8], [2999, 1942.8]], 20.2, 14); }
  W.sheet([[3045.6, 1901.4], [3051.6, 1901.4], [3050.3, 1935.35], [3040.4, 1935.35]], '#b7b1a5', K.PAVE, .05, { p: 1.5 });   // the shops' pavement along Krog Street, four dark umbrellas on it
  for (const [x, z] of [[3047.3, 1909.5], [3046.4, 1915.5], [3045.7, 1920.5], [3044.8, 1926.5]]) { const g = W.H(x, z) + .05; W.umbrella(x, z, g, 1.25, '#2a2d30'); W.table(x, z, g, .4, '#3b3f40'); for (const d of [-.8, .8]) W.stool(x, z + d, g, BLACK, .46); W.solid(rect(x - .4, z - .4, x + .4, z + .4), g + .74, g - 1, { walkable: false }); }
  W.sheet([[s0 - .5, 1935.4], [3049.4, 1935.4], [3048.8, 1943.3], [s0 - .5, 1942.8]], '#bdb8ad', K.PAVE, .05, { p: 1.2 });
  for (const [x, z, r] of [[3022, 1941.6, .55], [3027, 1941.8, .7], [3033, 1941.6, .55], [3039, 1941.8, .7], [3044, 1937.3, .55]]) { const g = W.H(x, z); W.lathe(x, z, [[r * .7, g], [r, g + .9], [r * .85, g + .9], [0, g + .8]], 10, '#1d2022'); W.shrub(x, z, r * .9, 1.1, '#4d6f3a', g + .8); W.solid(rect(x - r, z - r, x + r, z + r), g + 1, g - 2, { walkable: false }); }
  for (const x of [3024.5, 3030, 3036]) { const g = W.H(x, 1942); W.crate(x, 1942, 2.4, .6, 0, g, g + .46, OAK, K.WOOD, { p: .15 }); W.solid(rect(x - 1.2, 1941.7, x + 1.2, 1942.3), g + .46, g - 2); } for (const z of [1935.9, 1937.6, 1939.3, 1941]) { const g = W.H(3048, z); W.lathe(3048.3, z, [[.11, g], [.11, g + .95], [0, g + 1]], 6, '#2b2f32'); }
}

function butler(W) {   // the new brick building on the corner of the market's south passage, its garage behind
  const A = [3060.2, 2029.6], B = [3065.9, 2092.4], C = [3076.6, 2091.6], D = [3071.4, 2029], top = 33.6, g = { c: BLACK, p: .72, q: .8, r: .25 }, L = (n) => Array.from({ length: n }, (_, i) => [21.9 + i * 4, 24.5 + i * 4, g]), sh = { c: BLACK, p: 1.5, q: 3, r: .35, shop: true };
  const R = '#9b6c59', l = len(A, B), q = (u) => on(B, A, u / l), fronts = [[0, 40.5], [40.5, 51.2], [51.2, l]];   // from the south end
  W.sheet([[3055.9, 2000], [3058, 2000], [3056.55, 2022], [3056, 2022]], '#b3aea3', K.PAVE, .05, { p: 1.5 }); W.sheet([[3056.2, 2022.1], [3101.6, 2022.1], [3101.6, 2029], [D[0], D[1] - .05], [A[0], A[1] - .05], [B[0] - .05, B[1]], [B[0] - 3, B[1]], [A[0] - 3.2, A[1]]], '#b3aea3', K.PAVE, .05, { p: 1.5 });   // the passage and the pavement in front, concrete to the walls
  const vis = (a, b, u, y) => { const p = on(a, b, u); return W.H(p[0], p[1]) + .4 < y; };
  for (const [s, e] of [fronts[0], fronts[2]]) { const a = q(s), b = q(e), w = e - s, n = Math.round(w / 3.75), cs = bays(w, n, 2.7, L(3), .5); W.face(a, b, 15, 20.9, BLACK, 0, bays(w, n, w / n - .5, [[18, 20.4, sh]]).filter((c) => vis(a, b, (c[0] + c[1]) / 2 / w, 18.2)).map((c) => { const p = on(a, b, (c[0] + c[1]) / 2 / w), y = Math.max(W.H(p[0], p[1]) + .12, 16.5); return [c[0], c[1], [[y, 20.4, sh]]]; })); W.face(a, b, 20.9, top, R, K.BRICK, cs, { v0: 17 }); piers(W, a, b, Array.from({ length: n + 1 }, (_, i) => .5 + (w - 1) * i / n).map((u, i) => (i ? (i === n ? u - .1 : u) : u + .1)), .6, .16, 20.9, top - .3, R); shade(W, a, b, 20.75, 1.3); }
  { const a = q(40.5), b = q(51.2), s = side(a, b, -1), a2 = [a[0] + s[0], a[1] + s[1]], b2 = [b[0] + s[0], b[1] + s[1]]; W.face(a2, b2, 15, 20.9, BLACK, 0, [[.5, 10, [[17, 20.4, sh]]]]); W.face(a2, b2, 20.9, top + .6, '#33383c', K.SEAM, bays(10.7, 3, 1.5, L(3), .6), { p: .9 }); W.face(a, a2, 15, top + .6, '#33383c', K.SEAM, [], { p: .9 }); W.face(b2, b, 15, top + .6, '#33383c', K.SEAM, [], { p: .9 }); shade(W, a, b, 20.75, 1.3); }
  const ln = len(A, D); W.face(A, D, 15, 20.9, BLACK, 0, [[.6, 4.8, [[17, 20.4, sh]]], [5.6, 10.6, [[17.3, 20.4, sh]]]]); W.face(A, D, 20.9, top, R, K.BRICK, bays(ln, 3, 2.6, L(3), .5), { v0: 17 }); piers(W, A, D, [.6, ln / 3 + .15, ln * 2 / 3 - .1, ln - .4], .6, .16, 20.9, top - .3, R); shade(W, A, D, 20.75, 1.3);
  W.face(D, C, 15, top, '#6d7276', K.SEAM, bays(len(C, D), 12, 1.6, L(3).slice(1)), { p: .5 }); W.face(C, B, 15, top, R, K.BRICK, bays(len(B, C), 2, 2.6, L(3).slice(1))); W.roof([A, D, C, B], top, '#e0dfda', { cope: '#3a3f42' }); W.solid([A, D, C, B], top - .4, 12);
  mark(W, 'KROG ST MARKET', A, D, 3, 20.82, .3, 8, null, 1.34);
  // the garage: three concrete decks behind, the top one open
  const G = [[3071.6, 2029], [3097, 2027.2], [3100.4, 2028.6], [3102, 2071.4], [3095, 2072.6], [3096.4, 2107.6], [3077, 2108], [3076.6, 2091.6]], op = { k: K.PLAIN, kc: '#1c1e20', r: .4, rev: '#8f8b83' };
  W.block(G, 13, 29.6, '#b7b3aa', K.CONC, (i, m) => (m < 8 ? [] : bays(m, Math.max(1, Math.round(m / 8)), 7, [[20.4, 22, op], [23.8, 25.4, op], [27, 28.4, op]], .3)), { roof: '#b9b6ae', parapet: 1.1, p: 0 }); W.solid(G, 28.5, 12);
  for (const x of [3078.5, 3089]) for (let z = 2036; z < 2104; z += 11) { W.strut([x, 28.5, z], [x, 34, z], .06, '#23272a'); W.beam([x - .5, 34, z], [x + .5, 34, z], .2, .08, '#23272a'); }
  for (let i = 0; i < 18; i++) { const z = 2037 + i * 2.7, x = 3057.6 + (z - 2033) * .105; i % 3 ? W.grass(x - .1, z, .5, .7, i % 2 ? '#b09a55' : '#8f9348') : W.shrub(x, z, .5, .6, '#4d6b3b'); }
}

// Flats: windows in every storey, coloured bays with balconies. o: { base, n storeys, h, y0, cols per metre }
export function flats(W, a, b, top, o) {
  const l = len(a, b), n = Math.max(1, Math.round(l / (o.step || 3.5))), s = l / n, H2 = o.h || 3.1, m = side(a, b, 1), w = { c: o.frame || '#e4e6e6', p: .85, q: 1.5, r: o.r ?? .1 };
  for (let i = 0; i < n; i++) {
    const c = on(a, b, i / n), d = on(a, b, (i + 1) / n), g = Math.min(W.H(...c), W.H(...d)), k = o.pat[i % o.pat.length], yb = o.y0 + o.base * H2, L0 = [], L1 = [];
    for (let j = 0; o.y0 + (j + 1) * H2 < top + .3; j++) { const y = o.y0 + j * H2; if (y + .4 < g) continue; const e = k === 2 ? [y + .12, y + 2.35, { ...w, p: 1 }] : [y + .85, y + 2.35, w]; (j < o.base ? L0 : L1).push(e); }
    const ww = k === 2 ? 2.2 : 1.7, u = [(s - ww) / 2, (s + ww) / 2], C = o.c[k];
    if (yb > g && o.c[3]) W.face(c, d, g - 1.5, yb, o.c[3], K.BRICK, L0.length ? [[...u, L0]] : [], { p: .7 });
    W.face(c, d, Math.max(yb, g - 1.5), top + (k ? .5 : 0), C, k ? 0 : K.CONC, L1.length ? [[...u, L1]] : [], { p: 0 });
    if (k === 2 && m) for (const [y] of L1) { const p = on(c, d, .16), q = on(c, d, .84), e = [m[0] * 1.2, m[1] * 1.2]; W.box([p, q, [q[0] + e[0], q[1] + e[1]], [p[0] + e[0], p[1] + e[1]]], y - .25, y - .12, '#2b2f36', 0, { under: true }); W.rail([p, [p[0] + e[0], p[1] + e[1]], [q[0] + e[0], q[1] + e[1]], q], 1.05, y - .12, 0, { solid: false, post: 4 }); }
  }
}

function ayla(W) {   // Ayla on Krog, 2015, repainted: white and light grey over grey-brown brick, navy bays with balconies
  const c = ['#e3e4e2', '#c9ccce', '#27375c', '#8b8177'], o = { base: 2, y0: 20.4, h: 3.15, c, pat: [0, 2, 0, 1, 0] }, Q = (s) => s.split(' ').map((p) => p.split(',').map(Number));
  const wings = [['3031.5,2093.3 3048.4,2093 3050,2099.4 3058.8,2207.2 3038.6,2210.7 3036.1,2187.7 3040.3,2172.4 3043.7,2165.1 3036.4,2099.9 3031.7,2100', 37.4, 0, [1, 2, 3]], ['2974.9,2101.1 2992.8,2100.6 2998.4,2169.8 2991.8,2161.4 2988.7,2124.2 2981,2125 2973.5,2125.8', 40.7, 1, [3, 4, 5, 6]], ['2969.5,2181.9 2970.1,2161.2 2972.8,2158.4 2978.1,2158 2991.8,2161.4 2998.4,2169.8 3008.5,2168.7 3009.2,2175.2 3040.3,2172.4 3036.1,2187.7 3018.3,2190.6 2994.9,2179.7', 40.7, 1, [0, 1, 3, 9, 10, 11]], ['2994.9,2179.7 3018.3,2190.6 3020.6,2217.1 2968.2,2231.6 2967.8,2221 2968.2,2209.6 2997.9,2202.8', 41.5, 1, [1, 2, 3, 4, 5, 6]]];
  for (const [s, top, , show] of wings) { const R = Q(s), n = R.length; R.forEach((a, i) => { const b = R[(i + 1) % n]; if (len(a, b) < 1) return; show.includes(i) || s[1] === '0' && i === 0 ? flats(W, a, b, top, { ...o, y0: top - 5.4 * 3.15 }) : W.face(a, b, 18, top, '#d3d5d4', K.CONC); }); W.roof(R, top + .05, '#e6e5e1', { parapet: .4 }); W.solid(R, top - .3, 14); }
  const g = Q('3036.4,2099.9 2992.8,2100.6 2998.4,2169.8 3008.5,2168.7 3009.2,2175.2 3040.3,2172.4 3043.7,2165.1'); W.block(g, 17, 38.4, '#b8b5ad', K.CONC, (i, l) => (i ? [] : bays(l, 5, 7, [21, 24, 27, 30, 33].map((y) => [y, y + 1.6, { k: K.PLAIN, kc: '#202225', r: .3 }]), .3)), { roof: '#b9b7b0', parapet: 1 }); W.solid(g, 37.4, 14);
  // the corner on the motor court: shop front, steel canopy; our own wall picture on the tower by the pool
  W.face([3031.5, 2093.1], [3048.5, 2092.8], 18, 23.4, '#8b8177', K.BRICK, [[2, 7, [[19.8, 22.6, { c: BLACK, p: 1.2, q: 1.4, shop: true }]]], [9, 15.5, [[19.8, 22.6, { c: BLACK, p: 1.2, q: 1.4, shop: true }]]]], { p: .7 }); shade(W, [3042, 2092.9], [3049.2, 2092.7], 23.5, 1.8, '#2b2f36'); shade(W, [3048.9, 2091], [3049.4, 2097], 23.5, 1.2, '#2b2f36'); mark(W, 'AYLA', [3031.5, 2093.1], [3048.5, 2092.8], 12.2, 23.8, .8, 8, null); mark(W, 'HEMLOCK', [3050.6, 2106], [3051.6, 2118], 4, 23.9, .42, 8, '#2b2f36', .2, { pad: .06 });
  W.quad([2974.6, 26, 2125.95], [2980.4, 26, 2125.3], [2980.4, 39, 2125.3], [2974.6, 39, 2125.95], '#ffffff', K.MURAL, { p: 11 });
  W.cap(Q('2976,2131 2988,2130 2989.5,2150 2977.5,2151'), 23.4, '#c9c4b8', K.PAVE, { p: 1.2 }); W.solid(Q('2976,2131 2988,2130 2989.5,2150 2977.5,2151'), 23.4, 18); W.box(Q('2976,2131 2988,2130 2989.5,2150 2977.5,2151'), 19, 23.35, CONC, K.CONC); W.cap(Q('2979.5,2133.5 2985.5,2133 2986.8,2147 2980.8,2147.5'), 23.44, '#3fb3c4', 0); W.rail(Q('2988,2130 2976,2131 2977.5,2151 2989.5,2150'), 1.2, 23.4);
}

function emerson(W) {   // Emerson on Krog: 23 townhouses of dark brick with light joints, white and charcoal bays in turn, roof terraces
  const D = '#4f433c', CH = '#3f454a', WH = '#e5e5e0', g = { c: BLACK, p: .6, q: .75, r: .12 };
  // one house: front line a-b (outside of it: the street), d deep, its floor at y
  const house = (a, b, d, y, i, o = {}) => {
    const l = len(a, b), s = side(a, b, -d), c = [b[0] + s[0], b[1] + s[1]], e = [a[0] + s[0], a[1] + s[1]], top = y + 10.4, col = (i + (o.odd || 0)) % 2 ? CH : WH, f = (u, v) => { const p = on(a, b, u / l), m = side(a, b, v); return [p[0] + m[0], p[1] + m[1]]; };
    W.face(a, b, y - 4, top, D, K.BRICK, [[.5, 1.55, [[y, y + 2.5, { k: K.WOOD, kc: '#23201d', kp: -.2, r: .5 }], [y + 4.3, y + 5.8, g], [y + 7.5, y + 9, g]]], [2.3, l - .6, [[y + .7, y + 2.5, g]]]], { p: .85 });
    const b0 = f(2, .02), b1 = f(l - .3, .02), b2 = f(l - .3, .75), b3 = f(2, .75), bl = l - 2.3, w = [[.35, bl - .35, [[y + 3.4, y + 5.9, { ...g, r: .08 }], [y + 6.9, y + 9.2, { ...g, r: .08 }]]]];
    W.face(b3, b2, y + 3, y + 9.9, col, 0, w); W.face(b2, b1, y + 3, y + 9.9, col); W.face(b0, b3, y + 3, y + 9.9, col); W.cap([b0, b1, b2, b3], y + 9.9, BLACK); W.cap([b0, b1, b2, b3], y + 3, col, 0, { up: false }); W.rail([f(2.2, .86), f(l - .5, .86)], 1, y + 3.3, 0, { solid: false, post: 4 });
    if (o.back !== false) W.face(c, e, y - 4, top, WH, K.CONC, [[.7, l - .7, [[y - .2, y + 2.1, { k: K.WOOD, kc: '#4a3b30', kp: .55, r: .25 }], [y + 3.9, y + 5.7, g], [y + 7, y + 8.8, g]]]], { p: 0 });
    if (o.first) W.face(e, a, y - 4, top, D, K.BRICK, [[4, 6, [[y + 4, y + 5.5, g]]]], { p: .85 }); if (o.last) W.face(b, c, y - 4, top, D, K.BRICK, [[4, 6, [[y + 4, y + 5.5, g]]], [8, 10, [[y + 7, y + 8.6, g]]]], { p: .85 });
    W.cap([a, b, c, e], top, '#8d877e'); const h0 = f(.1, -3.6), h1 = f(l - .1, -3.6), h2 = f(l - .1, 3.6 - d), h3 = f(.1, 3.6 - d); W.box([h0, h1, h2, h3], top, top + 2.7, i % 2 ? CH : '#b9b4aa', K.CONC, { lid: '#8f8a81', lidK: 0 });
    W.face(f(l - .02, .1), f(l - .02, -d), top, top + 1.5, D, K.BRICK, [], { p: .85 }); W.face(f(l - .04, -d), f(l - .04, .1), top, top + 1.5, D, K.BRICK, [], { p: .85 }); W.rail([f(.1, -.1), f(l - .1, -.1)], 1.05, top, 0, { solid: false, post: 6 });
    W.solid([a, b, c, e], top, y - 6); W.solid([h0, h1, h2, h3], top + 2.7, top);
  };
  const row = (a, b, n, d, o = {}) => { for (let i = 0; i < n; i++) { const p = on(a, b, i / n), q = on(a, b, (i + 1) / n), m = on(p, q, .5), s = side(p, q, 1.2); house(p, q, d, W.H(m[0] + s[0], m[1] + s[1]) + .25, i, { ...o, first: i === 0, last: i === n - 1 }); } };
  row([3072.6, 2170], [3068, 2121.5], 9, 13.4); row([3101.9, 2115.2], [3107.2, 2165], 8, 12.6, { odd: 1 }); row([3115.8, 2190], [3079.9, 2199.4], 6, 14, { odd: 1 });
  // the low corner house with the pergola on its roof
  const c = [[3073.9, 2191.5], [3079.4, 2190.4], [3081.6, 2203], [3075.2, 2204.4]], y = 26; W.block(c, 21, y + 3.6, '#4a4f53', K.CONC, (i, l) => (i === 2 ? [[1, l - 1, [[y + .5, y + 2.8, { ...g, shop: true, p: 1.2 }]]]] : i === 3 ? [[1.2, 5, [[y + .5, y + 2.8, { ...g, shop: true, p: 1.2 }]]], [7, 11, [[y + .5, y + 2.8, { ...g, shop: true, p: 1.2 }]]]] : []), { roof: '#8d877e', parapet: .3 }); W.solid(c, y + 3.5, 18); W.rail([...c.slice(2), c[0]].reverse(), 1, y + 3.6, 0, { solid: false, post: 3 });
  for (const p of c) W.post(lerp(p[0], 3077.5, .08), lerp(p[1], 2197.5, .05), .18, y + 3.5, y + 6.2, '#2b2f32'); for (let i = 0; i < 9; i++) { const p = on(c[0], c[3], i / 8), q = on(c[1], c[2], i / 8); W.beam([p[0], y + 6.25, p[1]], [q[0], y + 6.25, q[1]], .08, .18, '#2b2f32'); } mark(W, 'EMERSON', c[2], c[3], 3.2, y + 2.95, .3, 8, null);
  for (let i = 0; i < 14; i++) { const z = 2122 + i * 3.4, x = 3066.6 + (z - 2122) * .095; W.shrub(x, z, .5, .7, i % 3 ? '#47653a' : '#7d7a3c'); }
}

function lines(W) {   // the wooden poles of Krog Street with their cross arms, transformers and cables (places: OpenStreetMap)
  const P = [[3065.3, 1898], [3053.8, 1907.2], [3060, 1934.3, 1], [3048.8, 1948.3], [3056.6, 1971.9], [3045.9, 1982.9, 1], [3047.2, 2025.4], [3049.9, 2064], [3051.6, 2091, 1], [3055.6, 2121], [3060, 2158.2], [3061.1, 2210.3, 1]], T = [];
  for (const [x, z, t] of P) {
    const g = W.H(x, z), h = g + 11.6; W.lathe(x, z, [[.17, g - .5], [.11, h]], 6, '#6b5440', K.WOOD, { p: -.07 }); W.disc(x, z, .11, h, 6, '#6b5440'); W.solid(rect(x - .15, z - .15, x + .15, z + .15), h, g - 2, { walkable: false });
    for (const y of [h - .6, h - 1.9]) W.beam([x - 1.15, y, z], [x + 1.15, y, z], .1, .12, '#5d4936'); for (const d of [-1, 0, 1]) W.lathe(x + d, z, [[.06, h - .54], [.04, h - .36], [0, h - .34]], 4, '#8d949a');
    if (t) { W.lathe(x + .5, z, [[.26, h - 3.7], [.28, h - 2.7], [0, h - 2.6]], 8, '#8b9194'); } T.push([x, h, z]);
  }
  for (let i = 1; i < T.length; i++) { if (i === 2 || i === 4) continue; const a = T[i === 3 || i === 5 ? i - 2 : i - 1], b = T[i]; for (const d of [-1, 0, 1]) W.wire([a[0] + d, a[1] - .35, a[2]], [b[0] + d, b[1] - .35, b[2]], .5, .011); for (const [y, r] of [[3.9, .03], [4.4, .022], [5, .035]]) W.wire([a[0] + .12, a[1] - y, a[2]], [b[0] + .12, b[1] - y, b[2]], .65, r); }
  W.wire([T[2][0], T[2][1] - 2, T[2][2]], [T[1][0], T[1][1] - 2, T[1][2]], .4, .018); W.wire([T[4][0], T[4][1] - 2, T[4][2]], [T[3][0], T[3][1] - 2, T[3][2]], .4, .018);
}
