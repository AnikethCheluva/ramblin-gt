// Ponce City Market and Ponce de Leon Avenue: brick fronts with rows of steel windows, signs of solid letters, timber decks.
// The geometry comes from the writer in src/downtown/pemberton_kit.js; the one material that paints it is here.
// Vertex data aT = (u, v, kind, p): metres along and up a face (world x, z on flat things), the pattern, its own number.
import * as THREE from 'three';
import { writer, orient } from '../downtown/pemberton_kit.js';

export const K = { PLAIN: 0, WIN: 1, BRICK: 2, CONC: 3, ROOF: 4, DECK: 5, TURF: 6, LEAF: 7, STRIPE: 8, RIB: 9, WORD: 10, GLOW: 11, PAVE: 12, MURAL: 13, SLAT: 14, MESH: 15, CLOCK: 16, SEAM: 17, GRASS: 18, STONE: 19, STAIN: 20 };

// The market's own frame: a along its front on the avenue (west to east), b south of it; its floors: ground, 1, 2 (the trail), 3; the top of six more of 3.43 m
const TH = Math.atan2(7.1, 100.3);
export const CO = Math.cos(TH), SI = Math.sin(TH), OX = 2832.9, OZ = 160.3, F = [-9.2, -4.3, .6, 5, 25.58];
export const L = (a, b) => [OX + a * CO - b * SI, OZ + a * SI + b * CO];
export const RL = (a0, b0, a1, b1) => [L(a0, b0), L(a1, b0), L(a1, b1), L(a0, b1)];

// ------------------------------------------------------------------ windows
// One row of a table per kind of wall, in metres. bw, fh: the bay and the floor; ww x wh: the window in it, `sill` above
// the floor; panes x rows of glass with bars `bar` wide, `tri`: heavier posts that part it in so many fields; lintel, ledge:
// heights of the pale stone above and below; wall: 0 plain, 1 brick, 2 concrete with joints; arch: round head; mir: share of
// mirrored sky; lit: share of rooms lit at night (negative: the whole row, as in a shop).
const ROWS = 64, TABLE = new Map();
export const DATA = new Float32Array(ROWS * 6 * 4);
let tex = null;
export function win(look, o) {
  const key = JSON.stringify(o); let r = TABLE.get(key);
  if (r !== undefined) return r;
  TABLE.set(key, r = TABLE.size);
  if (r >= ROWS) throw new Error('ponce: no free window row');
  const { bw, fh, ww, wh, sill = (fh - wh) / 2, panes = 4, rows = 2, bar = .04, tri = 1, glass = '#2b3338', frame = '#8f9493', trim = '#b9ad92', lintel = 0, ledge = 0, wall = 0, arch = 0, mir = .22, lit = .35 } = o;
  const c = (h) => { const q = look.lin(h); return [q.r, q.g, q.b]; };
  DATA.set([bw, fh, ww, wh, sill, panes, rows, bar, ...c(glass), mir, ...c(frame), lit, ...c(trim), lintel, ledge, wall, arch, tri], r * 24);
  if (tex) tex.needsUpdate = true;
  return r;
}
export const spec = (look, o) => ({ row: win(look, o), bw: o.bw * (o.twice || 1), fh: o.fh });   // twice: so many windows to a bay of the building

// ------------------------------------------------------------------ words, in plain type on one 512 px sheet
const WORDS = ['MARKET ENTRANCE', 'RETAIL STORE', 'WELCOME TO PONCE', 'CITY MARKET', 'SKYLINE PARK', 'CLERMONT', 'LOUNGE', 'HOTEL', 'FORD FACTORY', 'PACKAGE STORE', 'HOME IMPROVEMENT', 'OFFICE SUPPLIES', 'MARKET', 'PHARMACY', 'COFFEE', 'TACOS', 'PIZZA', 'BAKERY', 'ICE CREAM',
  'BOOKS', 'CAR WASH', 'THE LEON', 'GROCERY', 'NOODLES', 'BURGERS', 'TEA', 'FISH', 'BAR', 'FOOD HALL', 'TO THE TRAIL', 'NOW SHOWING', 'DOUBLE FEATURE', 'DINER', 'RECORDS', 'OPEN LATE'];
const AT = {};
function sheet() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.font = 'bold 25px "Helvetica Neue", Helvetica, Arial, sans-serif';
  let x = 2, row = 0;
  for (const t of WORDS) {
    const w = g.measureText(t).width + 8;
    if (x + w > 510) { x = 2; row++; }
    g.fillText(t, x + 4, row * 34 + 27);
    AT[t] = { x: x / 512, w: w / 512, y: 1 - (row * 34 + 34) / 512, h: 32 / 512, a: w / 32 }; x += w + 2;
  }
  if (row > 14) throw new Error('ponce: the sheet of words is full');
  const s = new THREE.CanvasTexture(cv); s.colorSpace = THREE.NoColorSpace; s.format = THREE.RedFormat; s.anisotropy = 8;
  return s;
}

// ------------------------------------------------------------------ solid block letters: strokes on a field 1 high
const S = .17, BOX = (x0, y0, x1, y1) => [x0, y0, x1, y0, x1, y1, x0, y1], STEM = BOX(0, 0, S, 1);
const FONT = {
  P: [.6, STEM, BOX(S, 1 - S, .6, 1), BOX(S, .4, .6, .4 + S), BOX(.6 - S, .4 + S, .6, 1 - S)],
  O: [.62, STEM, BOX(S, 1 - S, .62, 1), BOX(S, 0, .62, S), BOX(.62 - S, S, .62, 1 - S)],
  N: [.66, STEM, BOX(.66 - S, 0, .66, 1), [S, 1, S, .66, .66 - S, 0, .66 - S, .34]],
  C: [.58, STEM, BOX(S, 1 - S, .58, 1), BOX(S, 0, .58, S), BOX(.58 - S, .66, .58, 1 - S), BOX(.58 - S, S, .58, .34)],
  E: [.54, STEM, BOX(S, 1 - S, .54, 1), BOX(S, 0, .54, S), BOX(S, .42, .48, .42 + S)],
  I: [S, STEM], T: [.6, BOX(.3 - S / 2, 0, .3 + S / 2, 1 - S), BOX(0, 1 - S, .6, 1)],
  Y: [.66, BOX(.33 - S / 2, 0, .33 + S / 2, .46), [0, 1, .33 - S / 2, .46, .33 + S / 2, .46, S + .02, 1], [.66 - S - .02, 1, .33 - S / 2, .46, .33 + S / 2, .46, .66, 1]],
  M: [.82, STEM, BOX(.82 - S, 0, .82, 1), [S, 1, S, .62, .41, .2, .41, .56], [.41, .56, .41, .2, .82 - S, .62, .82 - S, 1]],
  A: [.64, [0, 0, S, 0, .32 + .05, 1, .32 - S / 2, 1], [.64 - S, 0, .64, 0, .32 + S / 2, 1, .32 - .05, 1], BOX(.16, .2, .48, .34)],
  R: [.62, STEM, BOX(S, 1 - S, .6, 1), BOX(S, .42, .6, .42 + S), BOX(.6 - S, .42 + S, .6, 1 - S), [.2, .42, .44, 0, .62, 0, .38, .42]],
  K: [.64, STEM, [S, .56, S, .34, .64, 1, .44, 1], [.22, .46, .44, 0, .64, 0, .36, .6]],
  L: [.52, STEM, BOX(S, 0, .52, S)], S: [.56, BOX(0, 0, .56, S), BOX(0, .42, .56, .42 + S), BOX(0, 1 - S, .56, 1), BOX(0, .42 + S, S, 1 - S), BOX(.56 - S, S, .56, .42)], F: [.52, STEM, BOX(S, 1 - S, .52, 1), BOX(S, .42, .46, .42 + S)], ' ': [.34],
  D: [.62, STEM, BOX(S, 1 - S, .5, 1), BOX(S, 0, .5, S), BOX(.62 - S, .12, .62, .88)], H: [.64, STEM, BOX(.64 - S, 0, .64, 1), BOX(S, .42, .64 - S, .42 + S)], Z: [.6, BOX(0, 1 - S, .6, 1), BOX(0, 0, .6, S), [0, S, .22, S, .6, 1 - S, .38, 1 - S]],
};

// ------------------------------------------------------------------ the writer
export function kit(ctx, key) {
  const W = writer(ctx, key), { look } = ctx; material(look);
  // the writer's own plants carry its own pattern numbers: here with ours
  W.shrub = (x, z, r, h, colour, y = W.H(x, z)) => W.lathe(x, z, h > .85 ? [[r * .86, y - .15], [r, y + h * .45], [r * .6, y + h * .88], [0, y + h]] : [[r, y - .1], [r * .78, y + h * .68], [0, y + h]], r < .62 ? 5 : 6, colour, K.LEAF);
  W.hedge = (A, w, h, colour, y = W.H) => { W.bar(A, w, (x, z) => y(x, z) - .2, (x, z) => y(x, z) + h, colour, K.LEAF, { lidK: K.LEAF }); W.solidBar(A, w, (x, z) => y(x, z) + h, (x, z) => y(x, z) - 1); };
  // a tuft of tall dry grass: blades that lean outward, seen from all sides
  W.tuft = (x, z, r, h, colour, y = W.H(x, z), n = 5) => { const s = x * 1.7 + z * 2.3; for (let i = 0; i < n; i++) { const a = s + i / n * 6.2832, c = Math.cos(a), d = Math.sin(a), w = r * .42, k = h * (.75 + .25 * Math.cos(i * 2.4 + s)), P = [x + c * r * .18 - d * w, y - .1, z + d * r * .18 + c * w], Q = [x + c * r * .18 + d * w, y - .1, z + d * r * .18 - c * w], T = [x + c * r, y + k, z + d * r]; W.tri(P, Q, T, colour, K.GRASS); W.tri(Q, P, T, colour, K.GRASS); } };
  // words on a plate: p the middle of the foot, r the direction of the writing, h the height of the plate; fg 0 white, 1 black, 2 red, 3 gold, 4 orange; lit: + 10
  W.word = (t, p, r, h, bg, fg = 0, lit = true) => {
    const s = AT[t], w = h * s.a / 2, n = [p[0] - r[0] * w, p[0] + r[0] * w, p[2] - r[1] * w, p[2] + r[1] * w];
    W.quad([n[0], p[1], n[2]], [n[1], p[1], n[3]], [n[1], p[1] + h, n[3]], [n[0], p[1] + h, n[2]], bg, K.WORD, { p: fg + (lit ? 10 : 0), t: [[s.x, s.y], [s.x + s.w, s.y], [s.x + s.w, s.y + s.h], [s.x, s.y + s.h]] });
    return w * 2;
  };
  // solid letters: the middle of the foot, direction, height, depth; down: one under the other; wide: stretches them
  W.letters = (t, p, r, h, d, colour, k = K.GLOW, q = 1, o = {}) => {
    const nx = -r[1], nz = r[0], wide = o.wide || 1, gap = (o.gap ?? .16) * h;
    let a = o.down ? 0 : -[...t].reduce((s, c) => s + FONT[c][0] * h * wide + gap, -gap) / 2, y = p[1];
    for (const c of t) {
      const [w, ...L] = FONT[c];
      if (o.down) a = -w * h * wide / 2;
      for (const s of L) {
        const f = (i, e) => { const u = a + s[i * 2] * h * wide; return [p[0] + r[0] * u + nx * e, y + s[i * 2 + 1] * h, p[2] + r[1] * u + nz * e]; };
        let o2 = [0, 1, 2, 3], ar = 0; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; ar += s[i * 2] * s[j * 2 + 1] - s[j * 2] * s[i * 2 + 1]; } if (ar < 0) o2 = [3, 2, 1, 0];
        const F = o2.map((i) => f(i, d)), B = o2.map((i) => f(i, 0));
        W.quad(...F, colour, k, { p: q });
        if (d > .12) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; W.quad(B[i], B[j], F[j], F[i], o.side || colour, o.side ? 0 : k, { p: q }); }
        if (!o.flat) W.quad(B[3], B[2], B[1], B[0], o.side || colour, o.side ? 0 : k, { p: q });
      }
      if (o.down) y -= h * (1 + (o.gap ?? .16)); else a += w * h * wide + gap;
    }
  };
  // A wall from p to q (outside on the side (dz, -dx)) with holes [s0, s1, y0, y1] cut out of it; uv: [u at p, u at q, v at y0, v at y1]
  W.holed = (p, q, y0, y1, holes, colour, k = 0, o = {}) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), uv = o.uv || [0, l, y0, y1], S1 = [...new Set([0, l, ...holes.flatMap((h) => [h[0], h[1]])].map((s) => Math.max(0, Math.min(l, s))))].sort((a, b) => a - b);
    const at = (s) => [p[0] + (q[0] - p[0]) * s / l, p[1] + (q[1] - p[1]) * s / l], u = (s) => uv[0] + (uv[1] - uv[0]) * s / l, v = (y) => uv[2] + (uv[3] - uv[2]) * (y - y0) / (y1 - y0);
    for (let i = 0; i < S1.length - 1; i++) {
      const a = S1[i], b = S1[i + 1], A = at(a), B = at(b); let y = y0;
      const put = (ya, yb) => yb - ya > .01 && W.quad([B[0], ya, B[1]], [A[0], ya, A[1]], [A[0], yb, A[1]], [B[0], yb, B[1]], colour, k, { p: o.p, t: [[u(b), v(ya)], [u(a), v(ya)], [u(a), v(yb)], [u(b), v(yb)]] });
      for (const h of holes.filter((c) => c[0] < b - .001 && c[1] > a + .001).sort((c, d) => c[2] - d[2])) { put(y, Math.min(h[2], y1)); y = Math.max(y, h[3]); }
      put(y, y1);
    }
  };
  // everything written between room(true) and room(false) is lit by its own lamps
  const { quad, tri } = W; W.room = (on) => { W.quad = on ? (a, b, c, d, h, k = 0, o) => quad(a, b, c, d, h, k + 32, o) : quad; W.tri = on ? (a, b, c, h, k = 0, p) => tri(a, b, c, h, k + 32, p) : tri; };
  // A building: ring R (its outside), one description per edge: { n or bays: [widths], rows: [[y0, y1, spec or null, colour]], pier: { w, y0, y1, colour, cap } }.
  // The wall stands `r` behind the ring, the piers reach it.
  W.body = (R, edge, o = {}) => {
    const N = R.length, r = o.r ?? .32, e = R.map((_, i) => edge(i) || {}), D = R.map((p, i) => { const q = R[(i + 1) % N], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l, l]; });
    const back = (i) => e[i].r ?? r;
    const I = R.map((p, i) => {   // where the two walls that meet here cross
      const a = (i + N - 1) % N, [ax, az] = D[a], [bx, bz] = D[i], s = ax * bz - az * bx, ra = back(a), rb = back(i);
      if (Math.abs(s) < .05) return [p[0] - bz * rb, p[1] + bx * rb];
      const A = [p[0] - az * ra, p[1] + ax * ra], B = [p[0] - bz * rb, p[1] + bx * rb], t = ((B[0] - A[0]) * bz - (B[1] - A[1]) * bx) / s;
      return [A[0] + ax * t, A[1] + az * t];
    });
    for (let i = 0; i < N; i++) {
      const E2 = e[i]; if (!E2.rows) continue;
      const P = R[i], [tx, tz, L] = D[i], A = I[i], B = I[(i + 1) % N], at = (s, out = 0) => [P[0] + tx * s + tz * out, P[1] + tz * s - tx * out], b = back(i);
      const sa = (A[0] - P[0]) * tx + (A[1] - P[1]) * tz, sb = (B[0] - P[0]) * tx + (B[1] - P[1]) * tz;
      const w = E2.bays || null, sum = w ? w.reduce((x, y) => x + y, 0) : 0, n = w ? w.length : E2.n || 1, S2 = [0];
      for (let k = 0; k < n; k++) S2.push(S2[k] + L * (w ? w[k] / sum : 1 / n));
      for (const [y0, y1, sp, c] of E2.rows) {
        const put = (s0, s1, u0, u1) => {
          const p = at(s0, -b), q = at(s1, -b), fl = sp ? Math.max(1, Math.round((y1 - y0) / sp.fh)) * sp.fh : y1 - y0;
          W.holed(p, q, y0, y1, (E2.holes || []).filter((h) => h[0] < s1 && h[1] > s0 && h[2] < y1 && h[3] > y0).map((h) => [h[0] - s0, h[1] - s0, h[2], h[3]]), c || E2.c || o.c, sp ? K.WIN : E2.k ?? K.BRICK, { p: sp ? sp.row + .05 + .9 * ((i * .37 + y0 * .11 + 9) % 1) : E2.p || 0, uv: [u0, u1, 0, fl] });
        };
        if (!sp) put(sa, sb, sa, sb);
        else if (!w) put(sa, sb, sa / L * n * sp.bw, sb / L * n * sp.bw);
        else for (let k = 0; k < n; k++) { const s0 = k ? S2[k] : sa, s1 = k < n - 1 ? S2[k + 1] : sb, f = (s) => (k + (s - S2[k]) / (S2[k + 1] - S2[k])) * sp.bw; put(s0, s1, f(s0), f(s1)); }
      }
      const q = E2.pier; if (!q) continue;
      for (let k = q.from ?? 0; k <= (q.to ?? n); k++) {
        const hw = (k === 0 || k === n ? q.end ?? q.w : q.w) / 2, m = k === 0 ? hw : k === n ? L - hw : S2[k], c = q.c || E2.c || o.c;
        const f = (y0, y1, g, pr, col2, kk) => {
          const a0 = at(m - g, pr), a1 = at(m + g, pr), b0 = at(m - g, -b), b1 = at(m + g, -b), z = (P1, P2, l) => W.quad([P2[0], y0, P2[1]], [P1[0], y0, P1[1]], [P1[0], y1, P1[1]], [P2[0], y1, P2[1]], col2, kk, { t: [[l, y0 - q.y0], [0, y0 - q.y0], [0, y1 - q.y0], [l, y1 - q.y0]] });
          z(a0, a1, g * 2); if (k) z(b0, a0, b + pr); if (k < n) z(a1, b1, b + pr);
          W.quad([a0[0], y1, a0[1]], [a1[0], y1, a1[1]], [b1[0], y1, b1[1]], [b0[0], y1, b0[1]], col2, kk === K.BRICK ? K.BRICK : 0);
        };
        f(q.y0, q.y1, hw, 0, c, q.k ?? K.BRICK);
        if (q.cap) f(q.y1, q.y1 + q.cap, hw + .04, .04, q.capC || '#a99d86', K.STONE);
      }
    }
    if (o.roof !== undefined) W.cap(I, o.roof, o.roofC || '#c9c8c2', o.roofK ?? K.ROOF);
    if (o.parapet) {   // its inner face and the coping
      const t = .4, V = I.map((p, i) => { const a = (i + N - 1) % N, [ax, az] = D[a], [bx, bz] = D[i], s = ax * bz - az * bx; if (Math.abs(s) < .05) return [p[0] - bz * t, p[1] + bx * t]; const k = (A2, B2) => ((B2[0] - A2[0]) * bz - (B2[1] - A2[1]) * bx) / s, A2 = [p[0] - az * t, p[1] + ax * t], B2 = [p[0] - bz * t, p[1] + bx * t], u = k(A2, B2); return [A2[0] + ax * u, A2[1] + az * u]; });
      const Z = [...V, V[0]].reverse(); W.wall(Z, o.roof - .05, o.parapet, o.c, K.BRICK);
      for (let i = 0; i < N; i++) { const j = (i + 1) % N; if (D[i][2] < .3) continue; W.quad([I[i][0], o.parapet, I[i][1]], [V[i][0], o.parapet, V[i][1]], [V[j][0], o.parapet, V[j][1]], [I[j][0], o.parapet, I[j][1]], o.coping || '#a39a88', 0); }
    }
    return I;
  };
  // a plain block: walls of one colour or window kind, a lid, a collider
  W.block = (R, y0, y1, c, k = 0, o = {}) => { R = orient(R); W.box(R, y0, y1, c, k, o); if (o.solid !== false) W.solid(R, y1, y0); };
  // a block with rows of windows round it: f(i) -> [spec, number of bays] or null for a blank wall
  W.tower = (R, y0, y1, f, cc, o = {}) => {   // cc: the colour, or one for each side
    R = orient(R); const n = R.length;
    for (let i = 0; i < n; i++) {
      const c = typeof cc === 'function' ? cc(i) : cc, p = R[i], q = R[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]), s = typeof f === 'function' ? f(i, L) : f, g = s?.row === undefined ? s : [s, Math.max(1, Math.round(L / s.bw))];
      if (g) { const fl = Math.max(1, Math.round((y1 - y0) / g[0].fh)) * g[0].fh, u = g[1] * g[0].bw; W.quad([q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], c, K.WIN, { p: g[0].row + .05 + .9 * ((i * .37 + y0 * .13 + 9) % 1), t: [[u, 0], [0, 0], [0, fl], [u, fl]] }); } else W.wall([p, q], y0, y1, c, o.k ?? K.PLAIN, { p: o.p });
    }
    if (o.lid !== null) W.cap(R, y1, o.lid || '#b9b8b2', o.lidK ?? K.ROOF);
    if (o.solid !== false) W.solid(R, y1, o.bottom ?? y0);
  };
  // a flat strip round a ring: belts, eaves, edges of floors; d proud of it
  W.belt = (R, d, y0, y1, c, k = 0, o = {}) => {
    R = orient(R); const n = R.length, G = R.map((p, i) => { const a = R[(i + n - 1) % n], b = R[(i + 1) % n], la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ax = (p[0] - a[0]) / la, az = (p[1] - a[1]) / la, bx = (b[0] - p[0]) / lb, bz = (b[1] - p[1]) / lb, m = 1 + ax * bx + az * bz; return [p[0] + (az + bz) / Math.max(m, .3) * d, p[1] - (ax + bx) / Math.max(m, .3) * d]; });
    W.wall([...G, G[0]], y0, y1, c, k, o);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; W.quad([G[i][0], y1, G[i][1]], [R[i][0], y1, R[i][1]], [R[j][0], y1, R[j][1]], [G[j][0], y1, G[j][1]], c, 0); if (o.under !== false) W.quad([R[i][0], y0, R[i][1]], [G[i][0], y0, G[i][1]], [G[j][0], y0, G[j][1]], [R[j][0], y0, R[j][1]], c, 0); }
    return G;
  };
  // a light rail of steel along a line at one level
  W.rail = (A, y, h = 1.06, c = '#17181a') => { for (let i = 0; i < A.length - 1; i++) { const p = A[i], q = A[i + 1], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2)); for (const t of [h, h * .66, h * .33]) W.beam([p[0], y + t, p[1]], [q[0], y + t, q[1]], t === h ? .09 : .04, c); for (let j = 0; j <= n; j++) { const x = p[0] + (q[0] - p[0]) * j / n, z = p[1] + (q[1] - p[1]) * j / n; W.beam([x, y, z], [x, y + h, z], .06, c); } } W.solidBar(A, .12, y + h, y - .6); };
  W.beam = (a, b, w, c, k = 0) => W.tube(a, b, w * .6, 4, c, k);
  // a lamp post with a bell shade on an arm (the market's lot) or a globe on a fluted post (the avenue)
  W.lamp = (x, z, y, o = {}) => {
    const c = '#15181a', h = o.h || 5.2;
    if (o.globe) { W.lathe(x, z, [[.24, y], [.24, y + .5], [.1, y + .8], [.075, y + h - 1]], 8, '#16231f'); W.lathe(x, z, [[.12, y + h - 1], [.23, y + h - .62], [.16, y + h - .2], [0, y + h]], 8, '#d9d4c4', K.GLOW, 1.2); } else {
      W.lathe(x, z, [[.16, y], [.12, y + .7], [.06, y + .9], [.05, y + h]], 6, c);
      const s = o.arm || [1, 0]; for (const m of o.two ? [1, -1] : [1]) { W.tube([x, y + h - .25, z], [x + s[0] * m, y + h - .25, z + s[1] * m], .035, 4, c); W.lathe(x + s[0] * m, z + s[1] * m, [[.36, y + h - .95], [.3, y + h - .72], [.1, y + h - .55], [.08, y + h - .25]], 8, c); W.cap(Array.from({ length: 8 }, (_, i) => [x + s[0] * m + .33 * Math.cos(i * .785), z + s[1] * m + .33 * Math.sin(i * .785)]), y + h - .9, '#ffe2ae', K.GLOW, { up: false, p: 1.6 }); }
    }
    ctx.collide.addCircle?.(x, z, .16, { top: y + h, bottom: y - 1, id: `${key}:lamp` });
  };
  // a black awning-like canopy, seen from all sides
  W.canopy = (R, y, t, c) => { R = orient(R); W.box(R, y, y + t, c); W.cap(R, y, c, 0, { up: false }); };
  W.done = () => { const g = W.finish(); g.children[0].material = material(look); return g; };
  return W;
}

let MAT = null;
export function material(look) {
  if (MAT) return MAT;
  tex = new THREE.DataTexture(DATA, 6, ROWS, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
  return (MAT = look.litMaterial({ vertexColors: true, uniforms: { uRows: { value: tex }, uType: { value: sheet() } }, vertexPars: 'attribute vec4 aT; varying vec4 vT;', vertexMain: 'vT = aT;', fragmentPars: PARS, fragmentMain: MAIN }));
}

const PARS = /* glsl */ `
varying vec4 vT;
uniform highp sampler2D uRows;
uniform sampler2D uType;
float pl(float x, float p, float w, float fx) { float d = abs(fract(x / p + 0.5) - 0.5) * p; return clamp((w * 0.5 - d) / fx + 0.5, 0.0, 1.0) * min(1.0, w / fx); }
float dn(float a, float b, float x) { return 1.0 - smoothstep(a, b, x); }
float band(float x, float a, float b, float f) { return clamp(min(x - a, b - x) / f + 0.5, 0.0, 1.0); }
vec3 skyAt(vec3 r) { return r.y < 0.0 ? uHorizon * 0.32 : mix(mix(uHorizon, uSkyMid, smoothstep(0.0, 0.3, r.y)), uSkyTop, smoothstep(0.3, 0.9, r.y)); }
vec3 bricks(vec3 c, vec2 u, float fa) {
  vec2 q = u / vec2(0.21, 0.075); q.x += 0.5 * mod(floor(q.y), 2.0); float a = dn(0.015, 0.06, fa);
  float h = hash2(floor(q));
  return c * mix(0.93, (0.76 + 0.36 * h) * (1.0 - 0.22 * max(step(fract(q.x), 0.06), step(fract(q.y), 0.14))), a) * (0.86 + 0.16 * vnoise(u * vec2(0.33, 0.21)) + 0.1 * vnoise(u * 1.7));
}`;
const MAIN = /* glsl */ `
  int kk = int(vT.z + 0.5), k = kk & 31; vec2 u = vT.xy; float p = vT.w;
  vec2 f = max(fwidth(u), vec2(1e-4)); float fa = max(f.x, f.y);
  vec3 eye = normalize(vWorld - uCamPos), refl = reflect(eye, n);
  float clear = 1.0 - fogAmount(vWorld), up = step(0.7, n.y);
  if (k == 1) {                       // a wall with windows
    int r = int(p); float seed = fract(p);
    vec4 a = texelFetch(uRows, ivec2(0, r), 0), b = texelFetch(uRows, ivec2(1, r), 0), g4 = texelFetch(uRows, ivec2(2, r), 0), fr = texelFetch(uRows, ivec2(3, r), 0), tr = texelFetch(uRows, ivec2(4, r), 0), m = texelFetch(uRows, ivec2(5, r), 0);
    float fx = fract(u.x / a.x) * a.x, fy = fract(u.y / a.y) * a.y, x0 = (a.x - a.z) * 0.5; vec2 cell = floor(u / a.xy) + floor(seed * 211.0);
    float nx = smoothstep(1.2, 3.5, a.x / f.x), ny = smoothstep(1.2, 3.5, a.y / f.y), near = min(nx, ny);
    vec3 wall = m.y > 1.5 ? vColor * (0.93 + 0.1 * vnoise(u * 0.35)) * (1.0 - 0.22 * max(pl(u.x, a.x, 0.04, f.x), pl(u.y, a.y, 0.04, f.y))) : m.y > 0.5 ? bricks(vColor, u, fa) : vColor * (0.94 + 0.08 * vnoise(u * 0.4));
    float col = mix(a.z / a.x, band(fx, x0, x0 + a.z, f.x), nx), bar = mix(a.w / a.y, band(fy, b.x, b.x + a.w, f.y), ny);
    if (m.z > 0.5) { float rr = a.z * 0.5, cy = b.x + a.w - rr; bar *= mix(1.0, clamp((rr - length(vec2(fx - a.x * 0.5, max(fy - cy, 0.0)))) / f.x + 0.5, 0.0, 1.0), near); }
    float head = band(fy, b.x + a.w, b.x + a.w + tr.w, f.y) * step(0.01, tr.w), foot = band(fy, b.x - m.x, b.x, f.y) * step(0.01, m.x), wide = mix(a.z / a.x, band(fx, x0 - 0.12, x0 + a.z + 0.12, f.x), nx);
    wall = mix(wall, tr.rgb * (0.9 + 0.14 * vnoise(u * 1.3)), mix((tr.w + m.x) / a.y, max(head, foot), ny) * wide);
    // the glass: a dark room, blinds in some, the sky in all
    vec2 pn = vec2((fx - x0) / a.z * b.y, (fy - b.x) / a.w * b.z); float h1 = hash2(cell + 3.0);
    if (m.z > 0.5) { float ro = a.z * 0.5 + 0.42, yo = b.x + a.w - a.z * 0.5; wall = mix(wall, tr.rgb * (0.9 + 0.14 * vnoise(u * 2.0)), near * step(length(vec2(fx - a.x * 0.5, max(fy - yo, 0.0))), ro) * step(b.x - 0.4, fy)); }
    vec3 R = reflect(eye, normalize(n + (hash2(cell + floor(pn) * 0.37) - 0.5) * 0.05 * near));
    float fres = g4.w + (1.0 - g4.w) * 0.6 * pow(1.0 - min(abs(dot(eye, n)), 1.0), 3.0);
    vec3 g = g4.rgb * mix(1.0, 0.6 + 0.8 * h1, nx);
    g = mix(g, vec3(0.42, 0.41, 0.37), near * 0.55 * step(hash2(cell + 17.0), 0.34) * step(b.x + a.w * (0.2 + 0.7 * h1), fy));
    g = mix(g, skyAt(R) * (0.75 + 0.4 * vnoise(R.xz * 3.0 + R.y * 5.0)), fres * (R.y < 0.0 ? 0.4 : 1.0));
    g *= 1.0 - 0.4 * near * smoothstep(0.35, 0.0, b.x + a.w - fy);
    float mu = max(pl(pn.x, 1.0, b.w * b.y / a.z, f.x * b.y / a.z), pl(pn.y, 1.0, b.w * b.z / a.w, f.y * b.z / a.w));
    if (m.w > 1.5) mu = max(mu, pl((fx - x0) / a.z * m.w, 1.0, 0.16 * m.w / a.z, f.x * m.w / a.z));
    mu = max(mu, near * (1.0 - band(fx, x0 + 0.07, x0 + a.z - 0.07, f.x) * band(fy, b.x + 0.07, b.x + a.w - 0.07, f.y)));
    float hole = col * bar; mu *= mix(0.5, 1.0, near);
    albedo = mix(wall, mix(g, fr.rgb, mu), hole);
    float lit = abs(fr.w), on = fr.w < 0.0 ? 0.75 + 0.25 * h1 : step(hash2b(cell * 1.37 + 11.0), lit) * (0.35 + 0.5 * hash2(cell + 23.0));
    vec3 warm = mix(vec3(1.0, 0.62, 0.32), vec3(1.0, 0.84, 0.62), hash2(cell + 7.0));
    emissive = warm * uNight * hole * (1.0 - mu) * mix(lit * 0.5, on * (0.7 + 0.4 * vnoise(u * vec2(1.1, 1.7))), near);
    if (fr.w < 0.0) emissive += warm * (0.05 + 0.1 * vnoise(u * vec2(0.9, 1.3))) * hole * (1.0 - mu) * near;   // shops are lit by day too
  } else if (k == 2) albedo = bricks(vColor, u, fa);
  else if (k == 3) {                  // concrete, joints every p metres
    albedo *= (0.88 + 0.12 * fbm3(u * 0.5) + 0.06 * vnoise(u * vec2(2.5, 0.2))) * (1.0 - 0.25 * (p > 0.0 ? max(pl(u.x, p, 0.04, f.x), pl(u.y, p * 0.6, 0.04, f.y)) : 0.0));
  } else if (k == 4) albedo *= (0.9 + 0.13 * fbm3(vWorld.xz * 0.16)) * (1.0 - 0.07 * pl(vWorld.x, 3.0, 0.06, max(fwidth(vWorld.x), 1e-4)));
  else if (k == 5) {                  // boards 14 cm wide; p: turned a quarter
    vec2 q = p > 0.5 ? u.yx : u, fq = p > 0.5 ? f.yx : f; float i = floor(q.y / 0.14);
    albedo *= mix(0.9, (0.74 + 0.4 * hash2(vec2(i, floor(q.x / 2.4 + hash2(vec2(i, 3.0)))))) * (1.0 - 0.5 * pl(q.y, 0.14, 0.014, fq.y)), dn(0.03, 0.12, fq.y)) * (0.92 + 0.12 * vnoise(q * vec2(0.8, 9.0)));
  } else if (k == 6) albedo *= (0.86 + 0.18 * vnoise(u * 0.6) + 0.08 * vnoise(u * 9.0));
  else if (k == 7) {                  // leaves
    float a = vnoise((vWorld.xz + vWorld.y * vec2(0.7, 1.3)) * 5.0), b = vnoise((vWorld.zx - vWorld.y * vec2(1.1, 0.6)) * 13.0);
    albedo *= 0.5 + 0.55 * a + 0.4 * b * dn(0.03, 0.15, fa); shadeK = 0.85;
  } else if (k == 8) albedo = mix(albedo, vec3(0.78, 0.76, 0.7), smoothstep(-0.5, 0.5, (abs(fract(u.x / p) - 0.5) * 2.0 - 0.5) * p / max(f.x, 0.01)));
  else if (k == 9) {                  // folded metal, p from rib to rib
    float s = fract(u.x / p), a = dn(0.15, 0.45, f.x / p);
    albedo *= mix(0.85, 0.66 + 0.42 * smoothstep(0.08, 0.4, s) * dn(0.75, 0.97, s), a) * (0.95 + 0.08 * vnoise(u * 0.3));
    emissive = skyAt(refl) * 0.05 * clear;
  } else if (k == 10) {               // words
    float lit = step(9.5, p), q = p - lit * 10.0, w = smoothstep(0.35, 0.65, texture2D(uType, u).r);
    vec3 c = q < 0.5 ? vec3(0.84) : q < 1.5 ? vec3(0.015) : q < 2.5 ? vec3(0.55, 0.02, 0.02) : q < 3.5 ? vec3(0.66, 0.5, 0.2) : vec3(0.85, 0.2, 0.04);
    albedo = mix(vColor, c, w); emissive = c * w * uNight * 0.8 * lit + (lit > 0.5 && q > 0.5 && q < 1.5 ? vColor * (1.0 - w) * uNight * 0.75 : vec3(0.0));   // black on a lit board
  } else if (k == 11) emissive = vColor * (0.08 * p + uNight * p);
  else if (k == 12) albedo *= (0.9 + 0.12 * fbm3(u * 0.35)) * (1.0 - 0.22 * max(pl(u.x, p, 0.025, f.x), pl(u.y, p, 0.025, f.y)));
  else if (k == 13) {                 // a wall painting of our own: big leaves and arcs in flat colours
    vec2 q = u * 0.16 + p; float w = vnoise(q * 1.7) * 1.6, s = fract(length(q - vec2(floor(q.x) + 0.5, 0.2)) * 2.1 + w), t = vnoise(q * vec2(2.3, 1.4) + 7.0);
    vec3 c = t < 0.35 ? vec3(0.2, 0.48, 0.62) : t < 0.55 ? vec3(0.72, 0.8, 0.8) : t < 0.72 ? vec3(0.86, 0.5, 0.2) : vec3(0.62, 0.1, 0.16);
    albedo = mix(vColor, c, smoothstep(0.42, 0.42 + fa * 0.8 + 0.01, s)) * (0.95 + 0.07 * vnoise(u * 3.0));
    albedo = mix(albedo, vec3(0.04, 0.08, 0.14), 0.8 * dn(0.02, 0.03 + fa * 0.4, abs(s - 0.42)));
  } else if (k == 14) {               // slats lying p apart with dark gaps
    float s = pl(u.y, p, p * 0.42, f.y), j = pl(u.x, 2.4, 0.12, f.x);
    albedo *= mix(1.0, 0.14, s * (1.0 - j)) * (0.92 + 0.12 * hash2(vec2(floor(u.y / p), floor(u.x / 2.4))));
  } else if (k == 15) {               // pierced metal in tall sheets p wide, two heights of a floor
    vec2 c = floor(u / vec2(p, 4.2)); float j = max(pl(u.x, p, 0.05, f.x), pl(u.y, 4.2, 0.09, f.y)), h = vnoise(u * vec2(0.5, 0.16) + 3.0);
    albedo *= (0.84 + 0.14 * hash2(c) + 0.16 * h) * (1.0 - 0.14 * pl(u.x, 0.16, 0.06, f.x)) * (1.0 - 0.5 * j);
    emissive = skyAt(refl) * 0.05 * clear + vec3(1.0, 0.7, 0.4) * 0.05 * uNight;
  } else if (k == 16) {               // the face of a clock, u from its middle in radii
    float r = length(u), a = atan(u.x, u.y), t = uTime / 3600.0;
    float tick = step(0.72, r) * step(r, 0.88) * step(abs(fract(a / 0.5236 + 0.5) - 0.5), 0.09), hand = max(step(abs(u.x - u.y * 0.4), 0.06) * step(0.0, u.y) * step(r, 0.5), step(abs(u.y + u.x * 0.25), 0.045) * step(0.0, u.x) * step(r, 0.72));
    albedo = mix(vec3(0.82, 0.79, 0.7), vec3(0.02), max(max(tick, hand), step(0.93, r))); emissive = albedo * uNight * 0.7;
  } else if (k == 17) {               // standing seams p apart
    float s = pl(u.x, p, 0.06, f.x); albedo *= (0.9 + 0.12 * vnoise(u * vec2(0.4, 0.15))) * (1.0 - 0.35 * s);
  } else if (k == 18) albedo *= (0.6 + 0.55 * vnoise(vWorld.xz * 2.6 + vWorld.y) + 0.25 * vnoise(vec2((vWorld.x + vWorld.z) * 14.0, vWorld.y * 1.5)));   // tall dry grass
  else if (k == 19) albedo *= (0.84 + 0.2 * fbm3(u * 1.4)) * (1.0 - 0.25 * pl(u.y, 0.6, 0.02, f.y));
  else if (k == 20) {                 // small panes of coloured glass, p wide
    vec2 c = floor(u / p); float h = hash2(c + 5.0), m = max(pl(u.x, p, 0.06, f.x), pl(u.y, p, 0.06, f.y));
    vec3 g = h < 0.3 ? vec3(0.1, 0.42, 0.62) : h < 0.5 ? vec3(0.35, 0.62, 0.7) : h < 0.72 ? vec3(0.62, 0.14, 0.09) : h < 0.86 ? vec3(0.72, 0.68, 0.58) : vec3(0.03, 0.05, 0.08);
    albedo = mix(g, vec3(0.02), m); emissive = g * (1.0 - m) * (0.12 + 0.9 * uNight);
  } else albedo *= 0.95 + 0.08 * vnoise(vWorld.xz * 0.5 + vWorld.y * 0.4);
  if (kk > 31) emissive += albedo * vec3(1.0, 0.86, 0.68) * (0.3 + 0.28 * uNight);   // rooms: the light of their own lamps
`;
