// The writer and the paint of Krog Street (krog.js). Walls with real openings, beams, block letters, ground sheets and words go
// into a few meshes ("parts") that share one material; railings, wires, painted words and light bulbs share a second one.
// Vertex data aT = (u, v, kind, p): metres along and up a face (world x, z on flat things), the pattern, and that pattern's own number.
import * as THREE from 'three';

export const K = { PLAIN: 0, BRICK: 1, SEAM: 2, GLASS: 3, WOOD: 4, STONE: 5, CONC: 6, PAVE: 7, SIGN: 8, LEAF: 9, GLOW: 10, SOFFIT: 11, MURAL: 12, BLOCK: 13, RUST: 14, ROPE: 15, TILE: 16, GOODS: 17, MENU: 18, FLOOR: 19, GABION: 20, STRIPE: 21, IN: 64 };
const AIR = { BARS: 0, MESH: 1, WORD: 2, WIRE: 3, BULB: 4, CABLE: 5 };

// Every word on Krog Street, in plain type, three sheets of 16 rows on one 512 px canvas (red, green, blue).
const WORDS = `KROG STREET|MARKET|THE MERCHANT|KROG ST MARKET|RESTAURANTE SUPERICA|TACOS|QUESO FUNDIDO|CERVEZA FRIA|Superica|Nando's|PERI-PERI CHICKEN|ATLANTA STOVE WORKS.|KROG ST|K S M|THE KROG DISTRICT|
DIRECTORY|WINE SHOP|CRAFT BEER|HOP CITY|LITTLE TART|TYDE TATE KITCHEN|SOUL: FOOD & CULTURE|OLE CUBAN KITCHEN|MAKIMONO|GU'S DUMPLINGS|DIPS KITCHEN|JU-C BAR|XOCOLATL|VARUNI NAPOLI|FRED'S MEAT & BREAD|YALLA!|RECESS|PHO NAM|JAI HO|SUZY SIU'S|JENI'S|TICONDEROGA CLUB|
PATAGONIA|ROWAN|THE SALTY|YETI|LIKEMINDS|SPECIALIZED|CAM KIRK STUDIOS|BELL STREET BURRITOS|STOVE WORKS|AYLA|HEMLOCK|THE JAMES ROOM|YEPPA|MADABOLIC|PIZZA DYNAMO|POUR TAPROOM|ECLIPSE DI LUNA|WOOF GANG|HAWKERS|PLAYA BOWLS|POPUP BAGELS|LACQUER|FREEDOM BARBER|
EMERALD CITY BAGELS|VESTA|BRASH COFFEE|RIVIAN|154 KROG|STUDIOPLEX|RESTROOMS|EXIT|ORDER HERE|P|STOP|ONE WAY|99|112|124|KEVIN RATHBUN STEAK|THE COLLECTIVE|EMERSON`.replace(/\n/g, '').split('|');
const ASPECT = {};
let words = null;
function letters() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const g = cv.getContext('2d'), RGB = ['#f00', '#0f0', '#00f'];
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.globalCompositeOperation = 'lighter'; g.font = 'bold 27px Helvetica, Arial, sans-serif';
  let x = 0, row = 0;
  for (const t of WORDS) {
    const n = g.measureText(t).width, s = Math.min(.82, 506 / n), w = n * s + 6;
    if (x + w > 512) { x = 0; row++; }
    const y = (row % 16) * 32;
    g.fillStyle = RGB[Math.floor(row / 16)]; g.setTransform(s, 0, 0, 1, x + 3, y + 25.5); g.fillText(t, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
    ASPECT[t] = { x: (x + 1) / 512, w: (w - 2) / 512, y: 1 - (y + 31) / 512, h: 30 / 512, a: (w - 2) / 30, page: Math.floor(row / 16) };   // a: width of a box 1 high
    x += w;
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4;
  return tex;
}
// Block letters as strokes: pairs of digits 0..8 (x, y), a space lifts the pen.
const PEN = { K: '0008 0388 2580', R: '00086887856404 3480', O: '206082866828060220', G: '86682806022060828454', S: '866828060524648382602002', T: '0888 4840', E: '88080080 0474', V: '084088', W: '0820466088', D: '00086886826000', I: '4048', C: '8668280602206082' };

export const lerp = (a, b, t) => a + (b - a) * t;
export const at = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) return lerp(T[i - 1][1], T[i][1], (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; };
export const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export const pts = (s) => s.split(' ').map((p) => p.split(',').map(Number));
export const orient = (R) => { let a = 0; R.forEach((p, i) => { const q = R[(i + 1) % R.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a < 0 ? R.slice().reverse() : R; };
export const side = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l * d, -(b[0] - a[0]) / l * d]; };   // d metres to the outer side of a-b
// n openings w wide, spread evenly over l metres; levels: [[y0, y1, options]]
export const bays = (l, n, w, levels, m = 0) => Array.from({ length: n }, (_, i) => { const c = m + (l - 2 * m) * (i + .5) / n; return [c - w / 2, c + w / 2, levels]; });

function cut(p, f) {   // the part of the polygon p where f >= 0
  const o = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], fa = f(a), fb = f(b);
    if (fa >= 0) o.push(a);
    if ((fa > 1e-6 && fb < -1e-6) || (fa < -1e-6 && fb > 1e-6)) { const t = fa / (fa - fb); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return o;
}

export function writer(ctx, key) {
  const { look, collide } = ctx, T = ctx.terrain, H = ctx.heightAt, parts = new Map(), cols = new Map();
  let Q, kin = 0, ids = 0;
  const col = (h) => { let c = cols.get(h); if (!c) { c = look.lin(h); cols.set(h, c = [c.r, c.g, c.b]); } return c; };
  const vert = (p, n, c, u, v, k, w) => { Q.P.push(p[0], p[1], p[2]); Q.N.push(n[0], n[1], n[2]); Q.C.push(c[0], c[1], c[2]); Q.A.push(u, v, k + kin, w); return Q.n++; };
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], unit = (v) => { const l = Math.hypot(...v); return l < 1e-6 ? null : v.map((x) => x / l); };
  const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], plus = (a, u, s, v, t) => [a[0] + u[0] * s + v[0] * t, a[1] + u[1] * s + v[1] * t, a[2] + u[2] * s + v[2] * t];
  const normal = (a, b, c) => unit(cross(minus(b, a), minus(c, a)));
  const num = (f, p, i) => (typeof f === 'function' ? f(p[0], p[1], i) : Array.isArray(f) ? f[i] : f);
  const shape = (R, holes = []) => THREE.ShapeUtils.triangulateShape(R.map((p) => new THREE.Vector2(p[0], p[1])), holes.map((h) => h.map((p) => new THREE.Vector2(p[0], p[1]))));
  const W = {
    H, K,
    part(name, indoor) { Q = parts.get(name) || parts.set(name, { P: [], N: [], C: [], A: [], I: [], n: 0 }).get(name); kin = indoor ? K.IN : 0; return W; },
    // four corners, counter-clockwise from outside; o.t: their [u, v]
    quad(a, b, c, d, colour, k = 0, o = {}) {
      const n = normal(a, b, c) || normal(a, c, d); if (!n) return;
      const w = Math.hypot(...minus(b, a)), h = Math.hypot(...minus(d, a)), t = o.t || [[0, 0], [w, 0], [w, h], [0, h]], q = col(colour), nn = o.nn || [n, n, n, n], p = o.p || 0;
      const i = vert(a, nn[0], q, t[0][0], t[0][1], k, p); vert(b, nn[1], q, t[1][0], t[1][1], k, p); vert(c, nn[2], q, t[2][0], t[2][1], k, p); vert(d, nn[3], q, t[3][0], t[3][1], k, p);
      Q.I.push(i, i + 1, i + 2, i, i + 2, i + 3);
    },
    tri(a, b, c, colour, k = 0, p = 0, t) { const n = normal(a, b, c); if (!n) return; const q = col(colour), g = (v, j) => (t ? t[j] : [v[0], v[2]]), i = vert(a, n, q, ...g(a, 0), k, p); vert(b, n, q, ...g(b, 1), k, p); vert(c, n, q, ...g(c, 2), k, p); Q.I.push(i, i + 1, i + 2); },
    // A flat wall from a to b, its outside on the side (dz, -dx): a ring with positive area has its outside out. lo, hi: heights or functions of u.
    // cols: openings [[u0, u1, [[y0, y1, { r: depth, p: pane width, q: pane height, c: frame, shop, open, rev, k, kc, kp }], ...]], ...] from left (a) to right, never overlapping.
    face(a, b, lo, hi, colour, k = 0, cols = [], o = {}) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-3) return;
      const ex = (b[0] - a[0]) / l, ez = (b[1] - a[1]) / l, P = (u, y, d = 0) => [a[0] + ex * u + ez * d, y, a[1] + ez * u - ex * d];
      const L = (u) => (typeof lo === 'function' ? lo(u) : lo), T2 = (u) => (typeof hi === 'function' ? hi(u) : hi), u0 = o.u0 || 0, v0 = o.v0 || 0;
      const piece = (s, e, y0, y1, y2, y3) => W.quad(P(e, y1), P(s, y0), P(s, y3), P(e, y2), colour, k, { p: o.p, t: [[u0 + e, y1 - v0], [u0 + s, y0 - v0], [u0 + s, y3 - v0], [u0 + e, y2 - v0]] });
      const strip = (s, e) => { const B = [s, ...(o.breaks || []).filter((x) => x > s + .01 && x < e - .01), e]; for (let i = 1; i < B.length; i++) piece(B[i - 1], B[i], L(B[i - 1]), L(B[i]), T2(B[i]), T2(B[i - 1])); };
      let u = 0;
      for (const [s, e, levels] of cols) {
        if (s > u) strip(u, s);
        let y = null;
        for (const [y0, y1, w = {}] of levels) {
          y === null ? piece(s, e, L(s), L(e), y0, y0) : piece(s, e, y, y, y0, y0);
          const r = w.r ?? .16, rv = w.rev || colour, rk = w.rev ? 0 : k, g = (p) => ({ p: o.p, t: p });
          W.quad(P(s, y0, -r), P(s, y0), P(s, y1), P(s, y1, -r), rv, rk, g([[r, y0], [0, y0], [0, y1], [r, y1]])); W.quad(P(e, y0), P(e, y0, -r), P(e, y1, -r), P(e, y1), rv, rk, g([[0, y0], [r, y0], [r, y1], [0, y1]]));
          W.quad(P(s, y1, -r), P(s, y1), P(e, y1), P(e, y1, -r), rv, rk, g([[0, r], [0, 0], [e - s, 0], [e - s, r]])); if (!w.open && y0 > L(s) + .01) W.quad(P(s, y0), P(s, y0, -r), P(e, y0, -r), P(e, y0), w.sill || rv, w.sill ? 0 : rk, g([[0, 0], [0, r], [e - s, r], [e - s, 0]]));
          if (!w.open) {
            const ww = e - s, hh = y1 - y0, pw = ww / Math.max(1, Math.round(ww / (w.p || 1))), ph = hh / Math.max(1, Math.round(hh / (w.q || 1.2))), kk = w.k ?? K.GLASS;
            W.quad(P(e, y0, -r), P(s, y0, -r), P(s, y1, -r), P(e, y1, -r), w.kc || w.c || '#14161a', kk, { p: kk === K.GLASS ? (Math.min(9.9, pw) + 10 * Math.round(Math.min(9.5, ph) * 10)) * (w.shop ? -1 : 1) : w.kp || 0, t: [[ww, 0], [0, 0], [0, hh], [ww, hh]] });
          }
          y = y1;
        }
        piece(s, e, y, y, T2(e), T2(s));
        u = e;
      }
      if (u < l - .001) strip(u, l);
    },
    // walls round a ring; cols(i, length, a, b): the openings of side i
    block(R, lo, hi, colour, k, cols, o = {}) { R = orient(R); R.forEach((a, i) => { const b = R[(i + 1) % R.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); W.face(a, b, lo, hi, colour, k, cols?.(i, l, a, b) || [], o); }); if (o.roof !== false) W.roof(R, hi, o.roof, o); },
    // a flat roof behind a parapet
    roof(R, y, colour = '#d9d8d2', o = {}) { const h = o.parapet ?? .5; W.cap(R, y - h, colour, o.roofK ?? 0); if (h) { const n = R.length, I = R.map((p, i) => { const s = side(R[(i + n - 1) % n], R[(i + 1) % n], -.3); return [p[0] + s[0] * 1.2, p[1] + s[1] * 1.2]; }); R.forEach((a, i) => { const j = (i + 1) % n, b = R[j]; W.quad([a[0], y, a[1]], [I[i][0], y, I[i][1]], [I[j][0], y, I[j][1]], [b[0], y, b[1]], o.cope || '#8f8d88'); W.quad([I[i][0], y - h, I[i][1]], [I[j][0], y - h, I[j][1]], [I[j][0], y, I[j][1]], [I[i][0], y, I[i][1]], o.cope || '#8f8d88'); }); } },
    // flat or sloping lid; up = false: an underside
    cap(R, y, colour, k = 0, o = {}) {
      const X = [R, ...(o.holes || [])].flat(), up = o.up ?? true, pt = (i) => [X[i][0], num(y, X[i], i), X[i][1]];
      for (const [i, j, m] of shape(R, o.holes)) { const a = pt(i); let b = pt(j), d = pt(m); if (((b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]) > 0) !== up) [b, d] = [d, b]; W.tri(a, b, d, colour, k, o.p || 0); }
    },
    box(R, y0, y1, colour, k = 0, o = {}) { R = orient(R); R.forEach((a, i) => W.face(a, R[(i + 1) % R.length], y0, y1, colour, k, [], o)); W.cap(R, y1, o.lid || colour, o.lidK ?? k, { p: o.lidP ?? o.p }); if (o.under) W.cap(R, y0, o.under === true ? colour : o.under, 0, { up: false }); },
    // a box with its middle at x, z, turned by yaw: w along, d across
    crate(x, z, w, d, yaw, y0, y1, colour, k, o) { const c = Math.cos(yaw), s = Math.sin(yaw); W.box([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => [x + a * c - b * s, z + a * s + b * c]), y0, y1, colour, k, o); },
    // a bar from a to b, s wide across (level, or along o.side), t thick the other way
    beam(a, b, s, t, colour, k = 0, o = {}) {
      const w = unit(minus(b, a)); if (!w) return;
      const e = o.side || unit(cross(w, Math.abs(w[1]) > .99 ? [0, 0, 1] : [0, 1, 0])), f = cross(e, w), l = Math.hypot(...minus(b, a)), c = (p, i, j) => plus(p, e, i * s / 2, f, j * t / 2);
      const S = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let i = 0; i < 4; i++) { const [p, q] = [S[i], S[(i + 1) % 4]]; W.quad(c(a, ...q), c(a, ...p), c(b, ...p), c(b, ...q), colour, k, { p: o.p, t: [[0, 0], [0, i % 2 ? t : s], [l, i % 2 ? t : s], [l, 0]] }); }
      if (o.ends !== false) { W.quad(c(a, -1, -1), c(a, 1, -1), c(a, 1, 1), c(a, -1, 1), colour, k); W.quad(c(b, 1, -1), c(b, -1, -1), c(b, -1, 1), c(b, 1, 1), colour, k); }
    },
    post(x, z, w, y0, y1, colour, k = 0) { W.box(rect(x - w / 2, z - w / 2, x + w / 2, z + w / 2), y0, y1, colour, k); },
    // an open-web joist from a to b (both at its top), h high
    joist(a, b, h, colour, step = 1.1, s = .07) {
      const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / step)), P = (t, d) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - d, lerp(a[2], b[2], t)];
      W.beam(a, b, s * 1.3, s, colour, 0, { ends: false }); W.beam(P(0, h), P(1, h), s * 1.3, s, colour, 0, { ends: false });
      for (let i = 0; i < n; i++) { W.strut(P(i / n, 0), P((i + .5) / n, h), s * .55, colour); W.strut(P((i + .5) / n, h), P((i + 1) / n, 0), s * .55, colour); }
    },
    strut(a, b, r, colour, k = 0, sides = 3) { const w = unit(minus(b, a)); if (!w) return; const e = unit(cross(w, Math.abs(w[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), f = cross(w, e), l = Math.hypot(...minus(b, a)), q = (i) => plus([0, 0, 0], e, Math.cos(i / sides * 6.28319), f, Math.sin(i / sides * 6.28319)); for (let i = 0; i < sides; i++) { const m = q(i), n = q(i + 1), c = 6.28 * r / sides; W.quad(plus(a, m, r, m, 0), plus(a, n, r, n, 0), plus(b, n, r, n, 0), plus(b, m, r, m, 0), colour, k, { p: .6, nn: [m, n, n, m], t: [[0, i * c], [0, i * c + c], [l, i * c + c], [l, i * c]] }); } },
    // turned shape: profile [[r, y], ...] from the foot up (or from the top down, for a lamp shade seen from below)
    lathe(x, z, prof, n, colour, k = 0, o = {}) {
      for (let j = 0; j < prof.length - 1; j++) {
        const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1, ny = (r0 - r1) / l, nr = (y1 - y0) / l;
        for (let i = 0; i < n; i++) {
          const a = i / n * 6.28319, b = (i + 1) / n * 6.28319, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), na = [ca * nr, ny, sa * nr], nb = [cb * nr, ny, sb * nr], A = [x + ca * r0, y0, z + sa * r0], B = [x + cb * r0, y0, z + sb * r0], C = [x + ca * r1, y1, z + sa * r1], D = [x + cb * r1, y1, z + sb * r1];
          if (!r0) { W.tri(A, C, D, colour, k, o.p || 0); continue; }
          if (!r1) { W.tri(B, A, C, colour, k, o.p || 0); continue; }
          W.quad(B, A, C, D, colour, k, { p: o.p, t: [[b * r0, y0], [a * r0, y0], [a * r0, y1], [b * r0, y1]], nn: [nb, na, na, nb] });
        }
      }
    },
    disc(x, z, r, y, n, colour, k = 0, up = true) { W.cap(Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 6.28319), z + r * Math.sin(i / n * 6.28319)]), y, colour, k, { up }); },
    // a round table, a stool or a dome lamp, few triangles each
    table(x, z, y, r, colour, h = .74, k = 0) { W.lathe(x, z, [[.05, y], [.05, y + h - .05]], 4, '#22252a'); W.disc(x, z, r * .5, y + .03, 6, '#22252a'); W.lathe(x, z, [[r, y + h - .05], [r, y + h]], 10, colour); W.disc(x, z, r, y + h, 10, colour, k); },
    stool(x, z, y, colour, h = .72) { for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) W.strut([x + a * .19, y, z + b * .19], [x + a * .12, y + h, z + b * .12], .018, '#2a2c30'); W.lathe(x, z, [[.17, y + h - .05], [.18, y + h]], 8, colour); W.disc(x, z, .18, y + h, 8, colour); },
    picnic(x, z, yaw, y, colour, l = 1.9) { const c = Math.cos(yaw), s = Math.sin(yaw), P = (a, b) => [x + a * c - b * s, z + a * s + b * c]; W.crate(x, z, l, .75, yaw, y + .68, y + .74, colour, K.WOOD, { p: .15, under: true }); for (const d of [-.68, .68]) W.crate(...P(0, d), l, .28, yaw, y + .4, y + .45, colour, K.WOOD, { p: .15, under: true }); for (const e of [-.36 * l, .36 * l]) for (const d of [-1, 1]) W.strut([...P(e, d * .2)].toSpliced(1, 0, y + .7), [...P(e, d * .75)].toSpliced(1, 0, y), .035, '#2a2c30'); },
    dome(x, z, y, r, colour, cord = 0, inner = '#ffd9a0') { W.lathe(x, z, [[r, y], [r * .8, y + r * .6], [r * .25, y + r * .95]], 8, colour); W.lathe(x, z, [[r * .95, y + .01], [r * .3, y + r * .55]].map(([a, b]) => [a, b]).reverse(), 8, inner, K.GLOW); if (cord) W.strut([x, y + r * .9, z], [x, y + cord, z], .012, '#15171a'); },
    umbrella(x, z, y, r, colour, h = 2.5) { W.strut([x, y, z], [x, y + h, z], .035, '#33312e'); W.lathe(x, z, [[r, y + h - .35], [0, y + h + .12]], 8, colour); W.lathe(x, z, [[0, y + h + .06], [r * .99, y + h - .37]], 8, colour); },
    // Paving on the ground: each piece stays inside one triangle of the terrain and lies `up` over it, so nothing pokes through. o.y: not lower than this level.
    sheet(R, colour, k = K.PAVE, up = .05, o = {}) {
      const q = col(colour), D = T.dx, seen = new Map(), n = [0, 1, 0]; if (k !== K.LEAF) ctx.treeless.push(Float32Array.from(R.flat()));   // no tufts of grass through the paving
      const put = (p) => { const id = Math.round(p[0] * 50) * 1e6 + Math.round(p[1] * 50); let i = seen.get(id); if (i === undefined) { const h = H(p[0], p[1]) + up; seen.set(id, i = vert([p[0], o.y === undefined ? h : Math.max(h, num(o.y, p, 0)), p[1]], n, q, p[0], p[1], k, o.p || 0)); } return i; };
      const X = [R, ...(o.holes || [])].flat();
      for (const t of shape(R, o.holes)) {
        const t3 = t.map((i) => X[i]), xs = t3.map((p) => p[0]), zs = t3.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
        for (let i = Math.floor((x0 - T.x0) / D); i * D + T.x0 < x1; i++) {
          const gx = T.x0 + i * D, c1 = cut(cut(t3, (p) => p[0] - gx), (p) => gx + D - p[0]); if (c1.length < 3) continue;
          for (let j = Math.floor((z0 - T.z0) / D); j * D + T.z0 < z1; j++) {
            const gz = T.z0 + j * D, cell = cut(cut(c1, (p) => p[1] - gz), (p) => gz + D - p[1]);
            if (cell.length > 2) for (const s of [1, -1]) {
              const c = cut(cell, (p) => s * (D - (p[0] - gx) - (p[1] - gz))); if (c.length < 3) continue;
              const id = c.map(put);
              for (let m = 1; m < id.length - 1; m++) { const [a, b, d] = [c[0], c[m], c[m + 1]], w = (b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]); if (Math.abs(w) < 2e-3) continue; if (w > 0) Q.I.push(id[0], id[m], id[m + 1]); else Q.I.push(id[0], id[m + 1], id[m]); }
            }
          }
        }
      }
    },
    // paint on the street: a-b its middle line, w wide, on the drawn level
    paint(a, b, w, colour, k, p = 0, up = .03) {
      const g = ctx.ground?.drawnAt ? (x, z) => ctx.ground.drawnAt(x, z) : H, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / .9), m = Math.ceil(w / .9), s = side(a, b, 1), q = col(colour), id = [];
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const d = (j / m - .5) * w, x = lerp(a[0], b[0], i / n) + s[0] * d, z = lerp(a[1], b[1], i / n) + s[1] * d; id.push(vert([x, g(x, z) + up, z], [0, 1, 0], q, i / n * l, j / m * w, k, p)); }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const t = id[i * (m + 1) + j], u = id[(i + 1) * (m + 1) + j]; Q.I.push(t, u, u + 1, t, u + 1, t + 1); }
    },
    // words: p = the middle of the foot, r = unit vector of the writing, h = height of a capital; fg 0 white, 1 black, 2 red, 3 grey, 4 yellow, 5 orange, 6 green, 7 teal; +8: lit at night. bg: the plate (null: painted on the wall behind)
    sign(text, p, r, h, fg, bg, o = {}) {
      const s = ASPECT[text], H2 = h * 1.55, w = Math.min(H2 * s.a / 2 * (o.wide || 1), (o.fit || 1e9) / 2), y = p[1] - h * .3, pad = o.pad || 0, q = Q, ki = kin, P = (a, b, d = 0) => [p[0] + r[0] * a + r[1] * d, y + b, p[2] + r[1] * a - r[0] * d];
      if (pad) W.quad(P(-w - pad, -pad, .015), P(w + pad, -pad, .015), P(w + pad, H2 + pad, .015), P(-w - pad, H2 + pad, .015), bg);
      if (!bg) W.part('air');
      W.quad(P(-w, 0), P(w, 0), P(w, H2), P(-w, H2), bg || '#ffffff', bg ? K.SIGN : AIR.WORD, { p: fg + 16 * s.page, t: [[s.x, s.y], [s.x + s.w, s.y], [s.x + s.w, s.y + s.h], [s.x, s.y + s.h]] });
      Q = q; kin = ki;
      return w;
    },
    // standing or flat block letters: p = left foot, r = unit vector of the writing; t stroke, d depth; f(i) moves letter i: [up, lean]
    letters(text, p, r, h, t, d, colour, k = 0, o = {}) {
      const w = h * (o.w || .5), n = [-r[1], 0, r[0]], T0 = o.t0 || t; let x = 0;   // t0: spaced as if the stroke were t0 thick
      for (const ch of text) {
        if (ch === ' ') { x += w * .9; continue; }
        const [dy, lean] = o.f?.(x + w / 2) || [0, 0], P = (a, b) => { const u = a * w / 8 - w / 2, v = b * (h - T0) / 8 + T0 / 2, c = Math.cos(lean), s = Math.sin(lean), g = x + w / 2 + u * c - v * s; return [p[0] + r[0] * g, p[1] + dy + u * s + v * c, p[2] + r[1] * g]; };
        for (const s of PEN[ch].split(' ')) for (let i = 0; i + 3 < s.length; i += 2) { const a = P(+s[i], +s[i + 1]), b = P(+s[i + 2], +s[i + 3]), e = unit(minus(b, a)), x2 = o.flat ? 0 : t * .3; W.beam(plus(a, e, -x2, e, 0), plus(b, e, x2, e, 0), d, t, colour, k, { side: n }); }
        x += w + T0 * .9 + h * .14;
      }
      return x;
    },
    shrub(x, z, r, h, colour, y = H(x, z)) { W.lathe(x, z, h > .85 ? [[r * .86, y - .15], [r, y + h * .45], [r * .6, y + h * .88], [0, y + h]] : [[r, y - .1], [r * .78, y + h * .68], [0, y + h]], r < .62 ? 5 : 6, colour, K.LEAF); },
    grass(x, z, r, h, colour, y = H(x, z)) { for (let i = 0; i < 7; i++) { const a = i * 2.4, c = Math.cos(a), s = Math.sin(a), q = r * (.5 + (i % 3) * .25); W.tri([x - s * .09, y - .05, z + c * .09], [x + s * .09, y - .05, z - c * .09], [x + c * q, y + h * (.8 + (i % 2) * .2), z + s * q], colour, K.LEAF); W.tri([x + s * .09, y - .05, z - c * .09], [x - s * .09, y - .05, z + c * .09], [x + c * q, y + h * (.8 + (i % 2) * .2), z + s * q], colour, K.LEAF); } },
    solid(R, top, bottom, o) { collide.addPolygon(Float32Array.from(orient(R).flat()), { top, bottom, id: `${key}:${ids++}`, ...o }); },
    // walls that stop you along the line L, t thick
    stop(L, t, top, bottom, o) { for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], s = side(a, b, t / 2); if (Math.hypot(...s) > 0) W.solid([[a[0] + s[0], a[1] + s[1]], [b[0] + s[0], b[1] + s[1]], [b[0] - s[0], b[1] - s[1]], [a[0] - s[0], a[1] - s[1]]], top, bottom, { walkable: false, ...o }); } },
    // steps down from a (top middle) towards b: n risers, w wide; solid underneath; also what you walk on
    stairs(a, b, w, y1, y0, n, colour, k = K.CONC) {
      const s = side(a, b, w / 2);
      for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, p = [lerp(a[0], b[0], t0), lerp(a[1], b[1], t0)], q = [lerp(a[0], b[0], t1), lerp(a[1], b[1], t1)], y = lerp(y1, y0, (i + 1) / (n + 1)), R = [[p[0] + s[0], p[1] + s[1]], [q[0] + s[0], q[1] + s[1]], [q[0] - s[0], q[1] - s[1]], [p[0] - s[0], p[1] - s[1]]]; W.box(R, y0 - .8, y, colour, k); W.solid(R, y, y0 - 2); }
    },
    // railings: kind 0 upright bars, 1 wire mesh, 5 cables; y(x, z): the foot. Posts stand on `post` metres.
    rail(L, h, y = H, kind = AIR.BARS, o = {}) {
      const q = Q, ki = kin, c = o.c || '#15171a', f = typeof y === 'function' ? y : () => y;
      if (o.solid === false) {   // out of reach: the top bar and the pattern, no posts
        for (let i = 0; i < L.length - 1; i++) { const [a, b] = [L[i], L[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ya = f(...a), yb = f(...b); Q = q; kin = ki; W.strut([a[0], ya + h, a[1]], [b[0], yb + h, b[1]], .035, c); W.part('air'); W.quad([a[0], ya + .05, a[1]], [b[0], yb + .05, b[1]], [b[0], yb + h, b[1]], [a[0], ya + h, a[1]], c, kind, { p: h, t: [[0, 0], [l, 0], [l, h], [0, h]] }); }
        Q = q; kin = ki; return;
      }
      for (let i = 0; i < L.length - 1; i++) {
        const l = Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]), n = Math.max(1, Math.ceil(l / (o.post || 2.4)));
        for (let m = 0; m < n; m++) {
          const a = [lerp(L[i][0], L[i + 1][0], m / n), lerp(L[i][1], L[i + 1][1], m / n)], b = [lerp(L[i][0], L[i + 1][0], (m + 1) / n), lerp(L[i][1], L[i + 1][1], (m + 1) / n)], ya = f(...a), yb = f(...b);
          Q = q; kin = ki; W.beam([a[0], ya + h, a[1]], [b[0], yb + h, b[1]], .06, .05, c, 0, { ends: false }); W.beam([a[0], ya, a[1]], [a[0], ya + h, a[1]], .05, .05, c, 0, { ends: false }); if (m === n - 1 && i === L.length - 2) W.beam([b[0], yb, b[1]], [b[0], yb + h, b[1]], .05, .05, c, 0, { ends: false });
          W.part('air'); W.quad([a[0], ya + .08, a[1]], [b[0], yb + .08, b[1]], [b[0], yb + h, b[1]], [a[0], ya + h, a[1]], c, kind, { p: h, t: [[0, 0], [l / n, 0], [l / n, h], [0, h]] });
        }
      }
      Q = q; kin = ki;
      if (o.solid !== false) W.stop(L, .1, (o.top ?? -1e9) > -1e9 ? o.top : Math.max(...L.map((p) => f(...p))) + h, Math.min(...L.map((p) => f(...p))) - .3);
    },
    // a hanging wire or cable (r metres thick, never thinner than a hair on the screen), with light bulbs every `bulb` metres
    wire(a, b, sag, r = .012, colour = '#101114', bulb = 0, n = 0) {
      const q = Q, ki = kin, l = Math.hypot(...minus(b, a)), P = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 4 * sag * t * (1 - t), lerp(a[2], b[2], t)], c = col(colour), w = col('#ffd79a');
      n ||= sag > .15 ? 8 : 1; W.part('air');
      for (let i = 0; i < n; i++) { const p = P(i / n), s = P((i + 1) / n), d = unit(minus(s, p)), j = vert(p, d, c, -1, 0, AIR.WIRE, r); vert(p, d, c, 1, 0, AIR.WIRE, r); vert(s, d, c, 1, 0, AIR.WIRE, r); vert(s, d, c, -1, 0, AIR.WIRE, r); Q.I.push(j, j + 1, j + 2, j, j + 2, j + 3); }
      if (bulb) for (let i = 1, m = Math.floor(l / bulb); i < m; i++) W.bulb(P(i / m).map((v, e) => (e === 1 ? v - .07 : v)), .055, w);
      Q = q; kin = ki;
    },
    bulb(p, r, c = col('#ffd79a')) { const q = Q, ki = kin; W.part('air'); if (typeof c === 'string') c = col(c); const j = vert(p, [0, 1, 0], c, -1, -1, AIR.BULB, r); vert(p, [0, 1, 0], c, 1, -1, AIR.BULB, r); vert(p, [0, 1, 0], c, 1, 1, AIR.BULB, r); vert(p, [0, 1, 0], c, -1, 1, AIR.BULB, r); Q.I.push(j, j + 1, j + 2, j, j + 2, j + 3); Q = q; kin = ki; },
    async breathe() { if (ctx.due?.()) await ctx.rest(); },
    // the meshes by name
    finish() {
      const mat = paint(look), air = airPaint(look, mat.uniforms.uWords), out = {};
      for (const [name, q] of parts) {
        const g = new THREE.BufferGeometry();
        for (const [n, a, s] of [['position', q.P, 3], ['normal', q.N, 3], ['color', q.C, 3], ['aT', q.A, 4]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
        g.setIndex(q.I);
        const m = out[name] = new THREE.Mesh(g, name === 'air' ? air : mat); m.name = `${key}:${name}`;
      }
      return out;
    },
  };
  words ||= letters();   // before the walls: signs are measured while they are written
  return W;
}

function paint(look) { return look.litMaterial({ vertexColors: true, uniforms: { uWords: { value: words } }, vertexPars: 'attribute vec4 aT; varying vec4 vT;', vertexMain: 'vT = aT;', fragmentPars: PARS, fragmentMain: MAIN }); }

function airPaint(look, words) {
  return look.litMaterial({
    vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uWords: words }, vertexPars: 'attribute vec4 aT; varying vec4 vT; varying float vK;', vertexMain: 'vT = aT; vK = 1.0;',
    vertexWorld: /* glsl */ `
  if (aT.z > 2.5 && aT.z < 4.5) {   // wires turn to the camera and stay as wide as a hair; bulbs are round
    vec3 to = uCamPos - wp.xyz; float d = length(to), w = max(aT.w, d * (aT.z < 3.5 ? 0.0007 : 0.0016)); vK = aT.w / w;
    if (aT.z < 3.5) wp.xyz += normalize(cross(wn, to)) * aT.x * w;
    else { vK = 1.0; wp.xyz += (vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * aT.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * aT.y) * w * 2.2; }
    wn = to / max(d, 0.01);
  }`,
    fragmentPars: 'varying vec4 vT; varying float vK; uniform sampler2D uWords;',
    fragmentMain: /* glsl */ `
int k = int(vT.z + 0.5); vec2 u = vT.xy; float p = vT.w; vec2 f = max(fwidth(u), vec2(1e-4));
if (k == 0) alpha = mix(clamp((0.011 - abs(fract(u.x / 0.12) - 0.5) * 0.12) / f.x + 0.5, 0.0, 1.0), 0.2, smoothstep(0.03, 0.06, f.x));
else if (k == 1) { vec2 g = abs(fract(u / 0.1) - 0.5) * 0.1; alpha = mix(max(clamp((0.005 - g.x) / f.x + 0.5, 0.0, 1.0), clamp((0.005 - g.y) / f.y + 0.5, 0.0, 1.0)), 0.22, smoothstep(0.015, 0.04, max(f.x, f.y))); }
else if (k == 5) alpha = mix(clamp((0.008 - abs(fract(u.y / 0.12) - 0.5) * 0.12) / f.y + 0.5, 0.0, 1.0), 0.15, smoothstep(0.03, 0.06, f.y));
else if (k == 2) {
  vec3 t = texture2D(uWords, u).rgb; int q = int(p + 0.5), g = q / 16, c = q - 16 * g; bool on = c >= 8; if (on) c -= 8;
  alpha = smoothstep(0.35, 0.65, g == 0 ? t.r : g == 1 ? t.g : t.b) * (on ? 1.0 : 0.9);
  albedo = c == 0 ? vec3(0.84) : c == 1 ? vec3(0.02) : c == 2 ? vec3(0.62, 0.02, 0.02) : c == 3 ? vec3(0.25) : c == 4 ? vec3(0.85, 0.55, 0.05) : c == 5 ? vec3(0.8, 0.2, 0.03) : c == 6 ? vec3(0.03, 0.2, 0.1) : vec3(0.02, 0.35, 0.38);
  if (on) emissive = albedo * uNight * 0.9;
} else if (k == 3) alpha = vK;
else { float d = length(u) * 2.2, core = 1.0 - smoothstep(0.75, 1.05, d); alpha = max(core, uNight * 0.55 * exp(-d * 1.9)); albedo *= 0.6 * core; emissive = vColor * vec3(1.0, 0.92, 0.75) * (0.25 + 0.95 * uNight) * max(core, uNight * 0.8); }
if (alpha < 0.02) discard;`,
  });
}

const PARS = /* glsl */ `
varying vec4 vT;
uniform sampler2D uWords;
// share of a pixel covered by lines w wide every p metres of x (fx: metres per pixel)
float pl(float x, float p, float w, float fx) { float d = abs(fract(x / p + 0.5) - 0.5) * p; return clamp((w * 0.5 - d) / fx + 0.5, 0.0, 1.0) * min(1.0, w / fx); }
float dn(float a, float b, float x) { return 1.0 - smoothstep(a, b, x); }
vec3 skyAt(vec3 r) { return r.y < 0.0 ? uHorizon * 0.32 : mix(mix(uHorizon, uSkyMid, smoothstep(0.0, 0.3, r.y)), uSkyTop, smoothstep(0.3, 0.9, r.y)); }
vec3 ink(float h) { return h < 0.16 ? vec3(0.8, 0.12, 0.04) : h < 0.32 ? vec3(0.85, 0.5, 0.04) : h < 0.48 ? vec3(0.02, 0.36, 0.42) : h < 0.64 ? vec3(0.78, 0.74, 0.62) : h < 0.8 ? vec3(0.05, 0.08, 0.24) : vec3(0.75, 0.22, 0.32); }
`;
const MAIN = /* glsl */ `
  int k = int(vT.z + 0.5); bool indoor = k >= 64; if (indoor) k -= 64; vec2 u = vT.xy; float p = vT.w;
  vec2 f = max(fwidth(u), vec2(1e-4)); float fa = max(f.x, f.y);
  vec3 eye = normalize(vWorld - uCamPos), refl = reflect(eye, n);
  float fre = pow(1.0 - clamp(abs(dot(eye, n)), 0.0, 1.0), 4.0), clear = 1.0 - fogAmount(vWorld);
  if (k == 1) {                       // brick; p: how light the mortar is
    vec2 q = u / vec2(0.21, 0.075); q.x += 0.5 * mod(floor(q.y), 2.0); float a = dn(0.015, 0.05, fa), m = max(pl(q.x * 0.21, 0.21, 0.0126, f.x), pl(u.y, 0.075, 0.0105, f.y)), h = hash2(floor(q));
    vec3 b = vColor * (0.8 + 0.34 * h) * (h > 0.93 ? 0.6 : 1.0);
    albedo = mix(vColor * 0.97, mix(b, mix(vColor * 0.62, vec3(0.5, 0.47, 0.43), p), m), a) * (0.9 + 0.16 * vnoise(u * 0.5)) * (0.93 + 0.1 * vnoise(u * vec2(1.7, 0.2)));
  } else if (k == 2) {                // standing seams or ribs every p metres
    float s = fract(u.x / p), a = dn(0.12, 0.4, f.x / p);
    albedo *= mix(0.95, p > 0.3 ? 1.0 - 0.35 * step(0.9, s) + 0.12 * step(s, 0.08) : 0.82 + 0.26 * abs(s - 0.5) * 2.0, a) * (0.93 + 0.1 * vnoise(u * vec2(0.9, 0.13)));
    emissive = skyAt(refl) * 0.05 * clear;
  } else if (k == 3) {                // glass: panes (cw, ch) packed in p; below 0 a shop: you see into a lit room
    bool shop = p < 0.0; p = abs(p); float ch = floor(p / 10.0) / 10.0, cw = p - ch * 100.0, j = max(pl(u.x, cw, 0.07, f.x), pl(u.y, ch, 0.07, f.y));
    vec2 room = floor(vec2((vWorld.x + vWorld.z) / 3.4, vWorld.y / 3.3)); float h = hash2(room + 5.0), far = vnoise(u * vec2(0.9, 1.6) + room * 7.0);
    vec3 in1 = shop ? mix(vec3(0.03, 0.026, 0.022), vec3(0.2, 0.13, 0.075), far * far * dn(0.1, 1.3, abs(u.y - 1.1))) + vec3(0.55, 0.36, 0.16) * dn(0.03, 0.09, length((fract(u / vec2(1.3, 9.0) + vec2(0.3, 0.0)) - vec2(0.5, 0.25)) * vec2(1.3, 9.0))) : vec3(0.035, 0.045, 0.055) * (0.6 + 0.9 * far) + step(0.72, h) * vec3(0.16, 0.155, 0.14) * step(1.1, u.y);
    albedo = mix(in1, vColor, j);
    vec3 warm = mix(vec3(1.0, 0.62, 0.3), vec3(1.0, 0.8, 0.55), hash2(room));
    emissive = (skyAt(refl) * (0.1 + 0.8 * fre) * clear + warm * uNight * (shop ? 0.45 + 0.5 * far : step(0.45, h) * (0.22 + 0.3 * far))) * (1.0 - j);
  } else if (k == 4) {                // planks |p| wide, upright when p < 0
    vec2 q = p < 0.0 ? u.yx : u; float w = abs(p), i = floor(q.y / w), h = hash2(vec2(i, 3.0)), a = dn(0.2, 0.7, (p < 0.0 ? f.x : f.y) / w); h = hash2(vec2(i, floor(q.x / 2.3 + h))); albedo *= (0.8 + 0.36 * h) * (0.9 + 0.18 * vnoise(q * vec2(1.6, 24.0)) * dn(0.01, 0.05, fa)) * (1.0 - 0.5 * a * step(0.93, fract(q.y / w)));
  } else if (k == 5 || k == 20) {     // rubble: stones of all sizes; 20: gabion cage
    vec2 q = u * (k == 5 ? vec2(2.1, 3.0) : vec2(5.0, 6.0)), c = floor(q); float d1 = 9.0, d2 = 9.0, id = 0.0;
    for (int i = -1; i < 2; i++) for (int m = -1; m < 2; m++) { vec2 g = c + vec2(i, m), o = g + 0.15 + 0.7 * vec2(hash2(g), hash2b(g)); float d = length((q - o) * vec2(0.8, 1.0)); if (d < d1) { d2 = d1; d1 = d; id = hash2(g + 40.0); } else if (d < d2) d2 = d; }
    float a = dn(0.1, 0.4, fa * 2.5); albedo *= mix(0.85, (0.65 + 0.6 * id) * (0.45 + 0.55 * smoothstep(0.04, 0.2, d2 - d1)), a);
    if (k == 20) albedo = mix(albedo, vec3(0.4), 0.6 * max(pl(u.x, 0.1, 0.008, f.x), pl(u.y, 0.1, 0.008, f.y)));
  } else if (k == 6) albedo *= (0.88 + 0.16 * fbm3(u * 0.8)) * (0.95 + 0.08 * vnoise(u * 11.0)) * (p > 0.0 ? 1.0 - 0.25 * max(pl(u.x, p, 0.02, f.x), pl(u.y, p * 0.5, 0.02, f.y)) : 1.0);
  else if (k == 7) {                  // paving; p > 0: joints every p metres; p < 0: brick pavers
    if (p < 0.0) { vec2 q = u / vec2(0.2, 0.1); q.x += 0.5 * mod(floor(q.y), 2.0); albedo *= mix(0.95, (0.82 + 0.3 * hash2(floor(q))) * (1.0 - 0.3 * max(step(fract(q.x), 0.08), step(fract(q.y), 0.14))), dn(0.02, 0.07, fa)); }
    else albedo *= (0.9 + 0.14 * fbm3(u * 0.35)) * (1.0 + 0.1 * (vnoise(u * 17.0) - 0.5) * dn(0.03, 0.12, fa)) * (p > 0.0 ? 1.0 - 0.3 * max(pl(u.x, p, 0.025, f.x + f.y), pl(u.y, p, 0.025, f.x + f.y)) : 1.0);
  } else if (k == 8) {                // words
    vec3 t = texture2D(uWords, u).rgb; int q = int(p + 0.5), g = q / 16, c = q - 16 * g; bool on = c >= 8; if (on) c -= 8;
    float w = smoothstep(0.35, 0.65, g == 0 ? t.r : g == 1 ? t.g : t.b);
    vec3 b = c == 0 ? vec3(0.84) : c == 1 ? vec3(0.02) : c == 2 ? vec3(0.62, 0.02, 0.02) : c == 3 ? vec3(0.25) : c == 4 ? vec3(0.85, 0.55, 0.05) : c == 5 ? vec3(0.8, 0.2, 0.03) : c == 6 ? vec3(0.03, 0.2, 0.1) : vec3(0.02, 0.35, 0.38);
    albedo = mix(vColor, b, w); if (on) emissive = b * w * uNight * 0.9;
  } else if (k == 9) {                // leaves
    float a = vnoise((vWorld.xz + vWorld.y * vec2(0.7, 1.3)) * 5.0), b = vnoise((vWorld.zx - vWorld.y * vec2(1.1, 0.6)) * 13.0);
    albedo *= 0.55 + 0.5 * a + 0.4 * b * dn(0.03, 0.15, fa); shadeK = 0.85;
  } else if (k == 10) { emissive = vColor * (0.2 + 0.8 * uNight); albedo *= 0.8; }
  else if (k == 11) {                 // ribbed steel deck seen from below, lamps under it at night
    albedo *= mix(0.85, 0.72 + 0.34 * step(0.5, fract(u.x / 0.3)), dn(0.2, 0.6, f.x / 0.3)); emissive = vColor * vec3(1.0, 0.72, 0.4) * uNight * p;
  } else if (k == 12) {               // our own wall painting: big arcs, bars and dots; p: which one
    vec3 c = ink(hash2(vec2(p, 1.0))); vec2 q = u * 0.55;
    for (int i = 0; i < 7; i++) {
      float s = p * 13.0 + float(i) * 5.0, r0 = 0.5 + 1.1 * hash2(vec2(s, 4.0)), t = hash2(vec2(s, 5.0)); vec2 g = vec2(5.0, 2.6), o = (vec2(hash2(vec2(s, 2.0)), hash2(vec2(s, 3.0)))) * g, d = mod(q - o + g * 0.5, g) - g * 0.5; float l = length(d), e = fa * 0.55 + 0.004;
      float m = t < 0.35 ? dn(r0 - e, r0 + e, l) * step(0.5, fract((l - r0) * 2.2 + 0.1)) : t < 0.7 ? dn(r0 - e, r0 + e, l) * smoothstep(-e, e, d.y * cos(s) + d.x * 0.6) : dn(0.16, 0.16 + e, abs(d.x * 0.7 + d.y - 0.35 * sin(d.x * 3.0))) * dn(1.2, 1.2 + e, l);
      c = mix(c, ink(hash2(vec2(s, 6.0))), m);
    }
    albedo = c * (0.92 + 0.1 * vnoise(u * 3.0));
  } else if (k == 13) {               // breeze blocks 0.3 m: a white frame and a cross, dark holes
    vec2 q = abs(fract(u / 0.3) - 0.5); float h = max(dn(0.06, 0.09, abs(q.x - q.y)), step(0.41, max(q.x, q.y))), a = dn(0.1, 0.4, fa / 0.3);
    albedo *= mix(0.62, mix(0.2, 1.0, h), a);
  } else if (k == 14) {               // rusty corrugated sheets
    float r = fbm3(u * vec2(0.8, 0.5) + 3.0), s = vnoise(u * vec2(5.0, 0.6)); albedo = mix(vec3(0.34, 0.33, 0.32), vec3(0.24, 0.075, 0.025), smoothstep(0.3, 0.62, r * 0.7 + s * 0.4)) * (0.75 + 0.4 * vnoise(u * vec2(9.0, 2.0))) * mix(0.9, 0.75 + 0.4 * abs(fract(u.x / 0.12) - 0.5) * 2.0, dn(0.2, 0.6, f.x / 0.12)) * (1.0 - 0.35 * pl(u.x, 0.9, 0.03, f.x));
  } else if (k == 15) {               // hanging ropes: red over orange to yellow
    float i = floor(u.x / 0.09), h = hash2(vec2(i, 9.0)), v = clamp(u.y / p + 0.25 * (h - 0.5), 0.0, 1.0); albedo = mix(vec3(0.85, 0.5, 0.04), mix(vec3(0.8, 0.2, 0.02), vec3(0.6, 0.02, 0.02), smoothstep(0.5, 0.9, v)), smoothstep(0.1, 0.5, v)) * mix(0.8, 0.55 + 0.5 * abs(fract(u.x / 0.09) - 0.5) * 2.0, dn(0.2, 0.6, f.x / 0.09));
  } else if (k == 16) {               // tiles |p| wide; p < 0: some of them dark, as a pattern
    float w = abs(p); vec2 q = u / vec2(w, w * (p < 0.0 ? 1.0 : 0.5)); if (p > 0.0) q.x += 0.5 * mod(floor(q.y), 2.0); vec2 c = floor(q), g = fract(q); float a = dn(0.1, 0.4, fa / w), m = p < 0.0 ? step(g.x + g.y, 1.0) * step(0.5, fract((c.x + c.y) * 0.5)) + step(1.0, g.x + g.y) * step(fract((c.x + c.y) * 0.5), 0.5) * 0.5 : 0.0;
    albedo *= mix(1.0, 0.3, m) * (0.94 + 0.1 * hash2(c)) * (1.0 - 0.3 * a * max(step(g.x, 0.05), step(g.y, 0.1))); emissive = skyAt(refl) * 0.04;
  } else if (k == 17) {               // shelves full of things, p metres apart
    float row = floor(u.y / p), y = fract(u.y / p), x = u.x / 0.11 + hash2(vec2(row, 2.0)) * 5.0, h = hash2(vec2(floor(x), row)), top = 0.35 + 0.5 * h, on = step(y, top) * step(0.1, y) * step(0.12, fract(x)) * step(0.08, h);
    vec3 c = mix(ink(hash2(vec2(floor(x), row + 9.0))), vec3(0.2, 0.1, 0.03), 0.55); albedo = mix(mix(vec3(0.05, 0.04, 0.035), vColor, step(y, 0.08)), c, on);
  } else if (k == 18) {               // a menu: short lines of chalk
    float row = floor(u.y / 0.12), y = fract(u.y / 0.12), l = 0.3 + 0.6 * hash2(vec2(row, floor(u.x / 0.9) + 2.0)), x = fract(u.x / 0.9); albedo = mix(vColor, vec3(0.7), 0.75 * step(0.3, y) * step(y, 0.65) * step(0.08, x) * step(x, l) * step(0.35, vnoise(vec2(u.x * 34.0, row * 3.0))) * dn(0.02, 0.08, fa) + 0.12 * smoothstep(0.02, 0.08, fa));
  } else if (k == 19) {               // ground concrete floor, shiny
    float s = fbm3(u * 0.5), c = pl(u.x, 6.0, 0.012, f.x) + pl(u.y, 6.0, 0.012, f.y); albedo *= (0.78 + 0.4 * s) * (1.0 - 0.3 * c); emissive = vec3(1.0, 0.8, 0.55) * (0.03 + 0.2 * fre) * (0.6 + 0.8 * vnoise(u * 0.8));
  } else if (k == 21) albedo = mix(albedo, vec3(0.72, 0.4, 0.05), 0.85 * pl(u.x + u.y * p, 1.2, 0.42, fa));
  if (indoor) {                       // the hall has its own light: lamps in rows, daylight from the high windows
    vec2 q = fract(vWorld.xz / 3.6) - 0.5; float up = clamp((vWorld.y - 17.6) / 8.0, 0.0, 1.0);
    vec3 l = vec3(1.0, 0.8, 0.58) * (0.36 + 0.08 * n.y + 0.1 * n.x + 0.5 * exp(-dot(q, q) * 7.0) * max(n.y, 0.35)) * (1.0 - 0.25 * up) + vec3(0.8, 0.9, 1.0) * (1.0 - uNight) * (0.14 + 0.45 * up * (0.6 + 0.4 * abs(n.x)));
    emissive += albedo * l * mix(0.72, 1.0, smoothstep(17.6, 18.4, vWorld.y + 0.8 * max(n.y, 0.0))); albedo = vec3(0.0);
  }
`;
