// The CQ400, MARTA's new train (Stadler METRO, four cars open from end to end, 94.2 m): its model and the boxes that
// stop a walker in it. No three.js up here, so `node --test` can read SOLIDS; it comes from ctx.
//
// The model holds HALF a train, cars A and B, in train axes: -z = the cab end, +x = its right, y 0 = the car floor,
// z 0 = the middle of the whole train. The other half is the same thing turned by 180 degrees, as in reality.
// Measurements are from Stadler's data sheet, as s = metres back from the front coupler: z = s - 47.10.

import { DEST } from './time.js';

const M = 47.1, W0 = 1.48, W1 = 1.59;   // middle of the train; side wall, inner and outer face

// [x0, s0, x1, s1, top above the floor] of cars A and B
const HALF = [
  [-W0, 0.5, W0, 4.25, 2.2], [-0.25, 4.25, W0, 4.83, 1.1],                                             // cab, the seats on its wall
  ...[[0.5, 5.31], [6.61, 12.095], [13.395, 18.865], [20.165, 28.225], [29.525, 34.995], [36.295, 41.765], [43.065, M]]
    .flatMap(([a, b]) => [[-W1, a, -W0, b, 2.2], [W0, a, W1, b, 2.2]]),                                 // side walls between the doors
  [-W0, 6.76, -0.62, 11.95, 1.1], [0.51, 6.76, W0, 11.95, 1.1], [-W0, 13.53, -0.51, 18.7, 1.1], [0.51, 13.53, W0, 18.7, 1.1],       // A: seats
  [-W0, 21.5, -0.6, 23.2, 1.1], [0.69, 20.3, W0, 23.2, 1.1],
  [-W0, 23.2, -0.88, 25.1, 2.2], [0.88, 23.2, W0, 25.1, 2.2],                                          // gangway A-B
  [-W0, 25.1, -0.69, 28.08, 1.1], [0.69, 25.1, W0, 28.08, 1.1],                                        // B: seats
  [-W0, 29.64, -0.44, 34.89, 1.1], [0.62, 29.64, W0, 34.89, 1.1], [-W0, 36.41, -0.51, 41.66, 1.1], [0.51, 36.41, W0, 41.66, 1.1],
  [-W0, 44.4, -0.6, 46.2, 1.1], [0.6, 44.9, W0, 46.2, 1.1],
  [-W0, 46.2, -0.88, M, 2.2], [0.88, 46.2, W0, M, 2.2],                                                // gangway B-C
];
// Whole train, car coordinates: [x0, z0, x1, z1, top]. Not walkable.
export const SOLIDS = HALF.flatMap(([x0, a, x1, b, h]) => [[x0, a - M, x1, b - M, h], [-x1, M - b, -x0, M - a, h]]);

// ---------------------------------------------------------------- the shape (outside: y above the rail; the floor is at FLOOR)
const FLOOR = 1.12, lerp = (a, b, t) => a + (b - a) * t;
const table = (T) => (v) => { let i = 2; while (i < T.length - 2 && T[i] < v) i += 2; return lerp(T[i - 1], T[i + 1], Math.max(0, Math.min(1, (v - T[i - 2]) / (T[i] - T[i - 2])))); };
const wide = table([0.79, 1.44, 0.85, 1.46, 1.6, 1.59, 1.8, 1.59, 3.4, 1.38, 3.5, 1.335, 3.55, 1.25, 3.6, 1.12, 3.65, 0.99, 3.7, 0.83, 3.74, 0.5, 3.76, 0]);   // half width at height y
const front = table([0.79, 0.5, 0.85, 0.5, 1.2, 0.54, 1.6, 0.64, 2, 0.8, 2.4, 0.99, 2.8, 1.28, 3.2, 1.64, 3.4, 1.87, 3.6, 2.16, 3.74, 2.43, 3.76, 2.5]);   // s of the nose on its middle line
const corner = table([0, 0, 1, 0, 1.06, 0.05, 1.21, 0.19, 1.35, 0.38, 1.51, 0.67, 1.59, 1]);   // how far the nose has curved back at |x|, 1 = at the joint
const joint = (y) => 1.54 + Math.max(0, y - 1.5) * 0.458;                              // s where the nose cone meets the body
const DOORS = [5.96, 12.745, 19.515, 28.875, 35.645, 42.415], HD = 0.65, TOP = 3.12;
// body side between the doors: [from, to, window centres...]
const WALLS = [[2, 5.31, 3], [6.61, 12.095, 8.02, 9.36, 10.69], [13.395, 18.865, 14.8, 16.13, 17.465], [20.165, 23.93, 21.56, 22.625],
  [24.46, 28.225, 25.77, 26.82], [29.525, 34.995, 30.93, 32.26, 33.6], [36.295, 41.765, 37.695, 39.03, 40.36], [43.065, 46.83, 44.47, 45.52]];
const NARROW = [22.625, 25.77, 45.52];                                                // windows 0.55 m wide, the others 1.10

// kinds of surface for the shader; from INNER up a surface has the steady light of the car
const PAINT = 0, SHELL = 1, WINDOW = 2, LEAF = 3, NOSE = 4, GLOW = 5, SIGN = 6, LOUVRE = 7, INNER = 10, INWIN = 11, INLEAF = 12, DECK = 13, LAMP = 14, LCD = 15, CELL = 16;

function shape(inside) {
  const P = [], N = [], C = [], K = [], D = [];
  let lift = FLOOR, slide = 0;
  // A flat polygon (fan) through [x, y, s] points, turned to face `out`, in one colour or one per point. o: uv [[u, v], ...], aux, normals
  function face(pts, out, hex, kind = PAINT, o = {}) {
    const [a, b, c] = pts, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
    const flip = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0, id = pts.map((_, i) => i);
    if (flip) { id.reverse(); l = -l; }
    n = n.map((v) => v / (l || 1));
    for (let i = 1; i < pts.length - 1; i++) for (const j of [id[0], id[i], id[i + 1]]) {
      P.push(pts[j][0], pts[j][1] - lift, pts[j][2] - M); N.push(...(o.normals ? o.normals[j] : n)); C.push(Array.isArray(hex) ? hex[j] : hex);
      K.push(kind, ...(o.uv ? o.uv[j] : [0, 0]), o.aux || 0); D.push(slide);
    }
  }
  // A box on side m (1 right, -1 left) from |x| xi to xo. sides: i inner, o outer, b bottom, t top, f front, r rear
  function box(m, xi, xo, y0, y1, s0, s1, hex, sides = 'iotfr', kind = PAINT) {
    const x = { i: xi * m, o: xo * m }, p = (a, y, s) => [x[a], y, s];
    for (const c of 'io') if (sides.includes(c)) face([p(c, y0, s0), p(c, y0, s1), p(c, y1, s1), p(c, y1, s0)], [c === 'i' ? -m : m, 0, 0], hex, kind, { uv: [[s0, y0], [s1, y0], [s1, y1], [s0, y1]] });
    for (const [c, y] of [['b', y0], ['t', y1]]) if (sides.includes(c)) face([p('i', y, s0), p('o', y, s0), p('o', y, s1), p('i', y, s1)], [0, c === 'b' ? -1 : 1, 0], hex, kind, { uv: [[s0, 0], [s0, 0], [s1, 0], [s1, 0]] });
    for (const [c, s] of [['f', s0], ['r', s1]]) if (sides.includes(c)) face([p('i', y0, s), p('o', y0, s), p('o', y1, s), p('i', y1, s)], [0, 0, c === 'f' ? -1 : 1], hex, kind);
  }
  // A wall on side m whose x depends on the height: bands between ys, cut along s between the windows (centres `win`)
  function wall(m, x, ys, s0, s1, win, towards, hex, kinds, yc) {
    for (let i = 1; i < ys.length; i++) {
      const [a, b] = [ys[i - 1], ys[i]], glazed = b > yc && a < yc;
      for (let j = 0; j < win.length; j++) {   // every band is cut at the same places: no hairlines between them
        const l = j ? (win[j - 1] + win[j]) / 2 : s0, r = j < win.length - 1 ? (win[j] + win[j + 1]) / 2 : s1;
        const pts = [[l, a], [r, a], [r, b], [l, b]].map(([s, y]) => [m * x(y), y, typeof s === 'function' ? s(y) : s]);
        face(pts, [m * towards, 0, 0], hex, kinds[glazed ? 1 : 0], { uv: pts.map((p) => [p[2] - win[j], p[1] - yc]), aux: NARROW.includes(win[j]) ? 0.275 : win[j] === 3 ? -0.49 : 0.55 });
      }
    }
  }
  const tube = (pts, r, hex) => {   // a thin square bar through points
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]], d = b.map((v, k) => v - a[k]), l = Math.hypot(...d), up = Math.abs(d[1]) > 0.7 * l ? [0, 0, 1] : [0, 1, 0];
      const e = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]].map((v) => v / l), f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]].map((v) => v / l);
      for (const [g, h] of [[e, f], [f, e]]) for (const k of [1, -1]) {
        const at = (p, t) => p.map((v, q) => v + (g[q] * k + h[q] * t) * r);
        face([at(a, -1), at(a, 1), at(b, 1), at(b, -1)], g.map((v) => v * k), hex, INNER);
      }
    }
  };

  // ------------------------------------------------ outside
  const BODY = '#C3C7C9', DARK = '#1C1E21', UNDER = '#25282C';
  {   // the nose: a grid over (across, height); what is painted on it comes from the canvas
    const us = [0, 0.3, 0.63, 0.7, 0.78, 0.86, 0.94, 1], across = [...us.slice(1).reverse().map((u) => -u), ...us];
    const ys = [0.79, 1.06, 1.34, 1.6, 1.9, 2.2, 2.5, 2.8, 3.1, 3.3, 3.45, 3.55, 3.65, 3.72, 3.76];
    const at = (u, y) => { const f = front(y); return [u * wide(y), y, f + corner(Math.abs(u) * 1.59) * Math.max(0, joint(y) - f)]; };
    const normal = (u, y) => {
      const y0 = Math.max(0.8, y - 0.06), y1 = Math.min(3.73, y + 0.06), a = at(Math.max(-1, u - 0.04), y0), b = at(Math.min(1, u + 0.04), y0), c = at(Math.min(1, Math.max(-1, u)), y1), d = at(Math.min(1, Math.max(-1, u)), y0);
      const e = b.map((v, i) => v - a[i]), g = c.map((v, i) => v - d[i]), n = [e[2] * g[1] - e[1] * g[2], e[0] * g[2] - e[2] * g[0], e[1] * g[0] - e[0] * g[1]], l = Math.hypot(...n);
      return n.map((v) => v / l);
    };
    for (let i = 1; i < ys.length; i++) for (let j = 1; j < across.length; j++) {
      const c = [[across[j - 1], ys[i - 1]], [across[j], ys[i - 1]], [across[j], ys[i]], [across[j - 1], ys[i]]];
      face(c.map((q) => at(...q)), [0, 0.2, -1], BODY, NOSE, { normals: c.map((q) => normal(...q)) });
    }
    // the mask stands a little higher than the roof behind it
    const roof = [[1.38, 3.4], [1.25, 3.52], [0.83, 3.6], [0, 3.64]], mask = [3.4, 3.55, 3.7, 3.76];
    for (const m of [1, -1]) for (let i = 1; i < 4; i++) {
      const top = (k) => [m * wide(mask[k]), mask[k], joint(mask[k])], low = (k) => [m * roof[k][0], roof[k][1], joint(mask[k])];
      face([top(i - 1), top(i), low(i), low(i - 1)], [0, 0, 1], '#0D121B');
    }
    for (const m of [1, -1]) face([at(m, 0.79), at(m * 0.63, 0.79), [m, 0.79, 2.6], [m * 1.44, 0.79, 2.6]], [0, -1, 0], UNDER);
  }
  box(1, -0.16, 0.16, 0.5, 0.72, 0, 1.6, '#4A4D50'); box(1, -0.33, 0.33, 0.48, 0.76, 0.12, 0.5, '#33363A'); box(1, -0.34, 0.34, 0.76, 0.81, 0.1, 0.6, '#D8202C');   // coupler
  for (const m of [1, -1]) {
    for (const [a, b, ...win] of WALLS) {
      const s0 = a === 2 ? joint : a;
      wall(m, wide, [FLOOR - 0.02, 1.6, 1.8, TOP], s0, b, win, 1, BODY, [SHELL, WINDOW], 2.575);
    }
    for (const [a, b] of [[joint, 23.93], [24.46, 46.83]]) {
      wall(m, wide, [0.79, FLOOR - 0.02], a, b, [0], 1, BODY, [SHELL], 9); wall(m, wide, [TOP, 3.4], a, b, [0], 1, BODY, [SHELL], 9);
      const R = [[1.38, 3.4], [1.25, 3.52], [0.83, 3.6], [0, 3.64]], N1 = [[m * 0.95, 0.3, 0], [m * 0.6, 0.8, 0], [m * 0.15, 0.99, 0], [0, 1, 0]];
      for (let i = 1; i < 4; i++) {
        const c = [[i - 1, 0], [i, 0], [i, 1], [i - 1, 1]];
        face(c.map(([k, e]) => [m * R[k][0], R[k][1], e ? b : a === joint ? joint(R[k][1]) : a]), [m * 0.1, 1, 0], '#949CA3', PAINT, { normals: c.map(([k]) => N1[k]) });
      }
    }
    // the ends of the cars, and the bellows between them, 0.12 m in
    for (const [s, f] of [[23.93, 1], [24.46, -1], [46.83, 1]]) face([[m * 1.3, 0.85, s], [m * 1.46, 0.85, s], [m * 1.59, 1.7, s], [m * 1.38, 3.4, s], [m * 1.2, 3.4, s]], [0, 0, f], '#777B7F');
    for (const [a, b] of [[23.93, 24.46], [46.83, M]]) {
      wall(m, (y) => wide(y) - 0.12, [0.87, 1.7, 3.31], a, b, [0], 1, '#3A3B40', [LOUVRE], 9);
      face([[0, 3.42, a], [m * 1.27, 3.31, a], [m * 1.27, 3.31, b], [0, 3.42, b]], [0, 1, 0], '#3A3B40');
    }
    for (const d of DOORS) {
      for (const j of [-1, 1]) {
        // each leaf slides along the wall into its pocket; uv = metres from its middle, +u away from the other leaf
        slide = j;
        for (const [x, t, hex, kind] of inside ? [[0.09, 1, BODY, LEAF], [0.125, -1, '#EF8A1F', INLEAF]] : [[0.09, 1, BODY, LEAF]]) for (const [a, b] of [[1.11, 1.6], [1.6, 1.8], [1.8, TOP]]) {
          const c = [[0, a], [HD, a], [HD, b], [0, b]];
          face(c.map(([u, y]) => [m * (wide(y) - x), y, d + j * u]), [m * t, 0, 0], hex, kind, { uv: c.map(([u, y]) => [u - HD / 2, y - 2.52]) });
        }
        if (inside) for (const [a, b] of [[1.11, 1.7], [1.7, TOP]]) face([[m * (wide(a) - 0.125), a, d], [m * (wide(a) - 0.09), a, d], [m * (wide(b) - 0.09), b, d], [m * (wide(b) - 0.125), b, d]], [0, 0, -j], '#15171A');
        slide = 0;
        // the side of the opening, dark outside the leaf and light within
        const jamb = (f, g, hex, kind) => { for (const [a, b] of [[1.11, 1.7], [1.7, TOP]]) face([[m * f(a), a, d + j * HD], [m * g(a), a, d + j * HD], [m * g(b), b, d + j * HD], [m * f(b), b, d + j * HD]], [0, 0, -j], hex, kind); };
        jamb((y) => wide(y) - 0.11, wide, '#2E3135', PAINT);
        if (inside) jamb(() => 1.2, (y) => wide(y) - 0.11, '#B9BBBB', INNER);
      }
      face([[m * 1.2, TOP, d - HD], [m * wide(TOP), TOP, d - HD], [m * wide(TOP), TOP, d + HD], [m * 1.2, TOP, d + HD]], [0, -1, 0], '#2E3135');
      box(m, 1.44, 1.6, 1.06, 1.125, d - HD, d + HD, '#3A3D41', 'otb');                                   // step plate
      box(m, 1.38, 1.45, 3.15, 3.205, d - 0.675, d + 0.675, '#FFFFFF', 'obt', GLOW);                     // light bar
      for (const [r, hex, e] of [[0.055, '#F6DE1C', 0.012], [0.032, '#15171A', 0.018]]) face([0, 1, 2, 3, 4, 5].map((k) => { const y = 2.19 + r * Math.sin(k * 1.0472); return [m * (wide(y) + e), y, d + 0.8 + r * Math.cos(k * 1.0472)]; }), [m, 0, 0], hex);   // push button
    }
    // destination signs behind the top of the middle window of each three; u runs the way the text reads
    for (const s of [9.36, 16.13, 32.26, 39.03]) for (const [t, hex, kind] of [[1, '#000000', SIGN], [-1, '#1B1D20', INNER]]) {
      const c = [[-0.49, 2.74], [0.49, 2.74], [0.49, 2.98], [-0.49, 2.98]];
      face(c.map(([u, y]) => [m * (wide(y) - 0.02 + (t - 1) * 0.02), y, s - m * u]), [m * t, 0, 0], hex, kind, { uv: c.map(([u, y]) => [0.5 + u / 0.98, (y - 2.74) / 0.24]) });
    }
    // under the floor: boxes, bogies, the red blocks of the third rail shoes
    for (const [a, b] of [[7, 9.1], [9.7, 12.6], [13, 16.4], [18, 18.5], [29.9, 30.4], [31.9, 35.3], [35.8, 39.1], [39.3, 41.4]]) box(m, 0.4, 1.36, 0.3, 0.82, a, b, UNDER, 'ofr');
    for (const c of [4.72, 20.76, 27.63, 43.66]) {
      box(m, 0.95, 1.12, 0.38, 0.66, c - 1.5, c + 1.5, '#33373B', 'ofr'); box(m, 1.12, 1.4, 0.25, 0.45, c - 0.14, c + 0.14, '#D8202C', 'otfr');
      for (const a of [-1.105, 1.105]) {
        const rim = Array.from({ length: 10 }, (_, k) => [0.44 + 0.44 * Math.sin(k * 0.6283), c + a + 0.44 * Math.cos(k * 0.6283)]);
        face(rim.map(([y, s]) => [m * 0.86, y, s]), [m, 0, 0], '#7C7A76');
        rim.forEach(([y, s], k) => { const [y2, s2] = rim[(k + 1) % 10]; face([[m * 0.7, y, s], [m * 0.86, y, s], [m * 0.86, y2, s2], [m * 0.7, y2, s2]], [0, (y + y2) / 2 - 0.44, (s + s2) / 2 - c - a], '#55534F'); });
      }
    }
  }
  for (const [a, b] of [[2.4, 23.9], [24.5, 46.8]]) { box(1, -1.4, 1.4, 0.78, 0.9, a, b, DARK, 'bfr'); box(1, -0.5, 0.5, 0.4, 0.78, a + 1, b - 0.8, DARK, 'iofr'); }
  for (const [a, b] of [[13.74, 18.25], [36.64, 41.16]]) {
    box(1, -0.96, 0.96, 3.58, 3.74, a, b, '#6C737A', 'iotfr', LOUVRE);
    for (const k of [0.28, 0.56]) face([[-0.3, 3.75, a + (b - a) * k], [0.3, 3.75, a + (b - a) * k], [0.3, 3.75, a + (b - a) * (k + 0.16)], [-0.3, 3.75, a + (b - a) * (k + 0.16)]], [0, 1, 0], '#F2C230');
  }
  box(1, -0.8, 0.8, 3.58, 3.72, 2.62, 3.63, '#7B8289', 'iotfr', LOUVRE);

  // ------------------------------------------------ inside, y above the floor
  if (inside) {
    lift = 0;
    const STEEL = '#B4B5B5', LIGHT = '#D3D4D3', CAB = '#C6C8C8', YELLOW = '#E2BB36', PART = '#9DA1A6';
    const inner = (y) => 1.48 - Math.max(0, y - 0.9) * 0.114, skin = [[1.48, 0], [1.48, 0.9], [1.36, 1.95], [1.3, 1.99], [0.8, 2.2], [0, 2.2]];
    face([[-1.49, 0, 4.25], [1.49, 0, 4.25], [1.49, 0, M], [-1.49, 0, M]], [0, 1, 0], '#FFFFFF', DECK);
    const cell = (c, out, aux, u0 = 0, u1 = 1) => face(c, out, '#FFFFFF', CELL, { uv: [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], aux });
    for (const m of [1, -1]) {
      for (const [a, b, ...win] of WALLS.slice(1)) wall(m, inner, [0, 0.9, 1.95], Math.max(a, a === 24.46 ? 25.1 : 0), b === 23.93 ? 23.2 : b === 46.83 ? 46.2 : b, win, -1, LIGHT, [INNER, INWIN], 1.455);
      wall(m, inner, [0, 0.9, 1.95], 4.25, 5.31, [0], -1, LIGHT, [INNER], 9);
      for (const [a, b] of [[4.25, 23.2], [25.1, 46.2]]) for (const [i, hex, kind] of [[3, '#FFFFFF', LAMP], [4, '#DADBD9', INNER], [5, '#E2E2DF', INNER]])
        face([[m * skin[i - 1][0], skin[i - 1][1], a], [m * skin[i][0], skin[i][1], a], [m * skin[i][0], skin[i][1], b], [m * skin[i - 1][0], skin[i - 1][1], b]], [-m, -1, 0], hex, kind);

      DOORS.forEach((d, n) => {
        for (const j of [-1, 1]) {
          const a = d + j * HD, b = d + j * 1.44;                                          // the pocket the leaf slides into
          face([[m * 1.2, 0, a], [m * 1.2, 0, b], [m * 1.2, 2.04, b], [m * 1.2, 2.04, a]], [-m, 0, 0], CAB, INNER);
          face([[m * 1.2, 0, b], [m * 1.48, 0, b], [m * 1.48, 0.9, b], [m * 1.36, 1.95, b], [m * 1.2, 2.04, b]], [0, 0, j], CAB, INNER);
          const s = d + j * 1.05, w = -0.24 * m, kind = (n + (j > 0) + (m > 0)) % 2;
          cell([[m * 1.19, 1.0, s + w], [m * 1.19, 1.0, s - w], [m * 1.19, 1.72, s - w], [m * 1.19, 1.72, s + w]], [-m, 0, 0], 2 + kind);
        }
        // wide screen on the slope over the door, 1 cm off it
        const c = [[-0.5, 0.1], [0.5, 0.1], [0.5, 0.9], [-0.5, 0.9]];
        face(c.map(([u, v]) => [m * (1.29 - 0.5 * v), 1.975 + 0.21 * v, d + m * u]), [-m, -1, 0], '#FFFFFF', LCD, { uv: c.map(([u, v]) => [u + 0.5, (v - 0.1) / 0.8]) });
      });
      // wind screens beside the doors: a pole that bends into the ceiling, a panel with the list of stops, rails
      for (const s of [5.18, 6.76, 11.95, 13.53, 18.7, 20.3, 28.08, 29.64, 34.89, 36.41, 41.66]) {
        if (m < 0 && s === 20.3) continue;   // the wheelchair space
        tube([[m * 0.69, 0, s], [m * 0.69, 1.9, s], [m * 0.8, 2.16, s]], 0.017, STEEL);
        for (const t of [1, -1]) {
          face([[m * 0.73, 0.94, s + t * 0.012], [m * 1.2, 0.94, s + t * 0.012], [m * 1.2, 1.78, s + t * 0.012], [m * 0.73, 1.78, s + t * 0.012]], [0, 0, t], '#17191C', INNER);
          const r = t * 0.17;
          cell([[m * 0.965 - r, 1.04, s + t * 0.02], [m * 0.965 + r, 1.04, s + t * 0.02], [m * 0.965 + r, 1.68, s + t * 0.02], [m * 0.965 - r, 1.68, s + t * 0.02]], [0, 0, t], 0);
        }
        for (const y of [0.1, 0.9, 1.82]) tube([[m * 0.69, y, s], [m * 1.2, y, s]], 0.018, STEEL);
      }
    }
    face([[-0.075, 2.19, 4.3], [0.075, 2.19, 4.3], [0.075, 2.19, 23.2], [-0.075, 2.19, 23.2]], [0, -1, 0], '#FFFFFF', LAMP); face([[-0.075, 2.19, 25.1], [0.075, 2.19, 25.1], [0.075, 2.19, 46.2], [-0.075, 2.19, 46.2]], [0, -1, 0], '#FFFFFF', LAMP);
    for (const [a, b] of [[4.6, 23], [25.3, 46]]) { tube([[0.3, 2.06, a], [0.3, 2.06, b]], 0.018, STEEL); for (let s = a + 0.8; s < b; s += 2.1) box(1, 0.285, 0.315, 2.07, 2.2, s, s + 0.05, '#F0F0EE', 'iofr', INNER); }

    // cab wall: a hinged door with a dark window on the left
    face([[-1.48, 0, 4.25], [1.48, 0, 4.25], [1.48, 0.9, 4.25], [1.36, 1.95, 4.25], [0.8, 2.2, 4.25], [-0.8, 2.2, 4.25], [-1.36, 1.95, 4.25], [-1.48, 0.9, 4.25]], [0, 0, 1], LIGHT, INNER);
    for (const [x0, x1, y0, y1, hex, e] of [[-1.2, -0.25, 0.02, 2, '#8E9297', 0.01], [-1.17, -0.28, 0.05, 1.97, '#C4C6C6', 0.015], [-0.95, -0.5, 1.15, 1.75, '#1B1F24', 0.02], [0.05, 1.2, 1.2, 1.8, '#2B3036', 0.02]]) face([[x0, y0, 4.25 + e], [x1, y0, 4.25 + e], [x1, y1, 4.25 + e], [x0, y1, 4.25 + e]], [0, 0, 1], hex, INNER);

    // seats: a pan and a back, blue in front, dark behind. dir: -1 faces the cab, 1 faces away, 0 faces the aisle
    const BLUE = '#1767D2', EDGE = '#1152AC', FOLD = '#0E4590', SHELLB = '#24272E';
    const seat = (x, s, dir) => {
      const m = Math.sign(x), w = 0.215, at = dir ? (a, y, b) => [x + a, y, s + dir * b] : (a, y, b) => [x - m * b, y, s + a], to = (a, y, b) => { const o = at(0, 0, 0); return at(a, y, b).map((v, i) => v - o[i]); };
      const L = [[-0.25, 0.4], [0.27, 0.42], [0.25, 0.47], [-0.13, 0.45], [-0.26, 0.97], [-0.31, 0.95]];   // side view: under the pan, front lip, top, crease, top of the back, behind
      const hue = [SHELLB, EDGE, [BLUE, BLUE, FOLD, FOLD], [FOLD, FOLD, BLUE, BLUE], EDGE, SHELLB], dirs = [[0, -1, 0], [0, 0.2, 1], [0, 1, 0], [0, 0.2, 1], [0, 1, 0], [0, 0, -1]];
      for (let i = 1; i < 6; i++) { const [p, q] = [L[i], L[(i + 1) % 6]]; face([at(-w, p[1], p[0]), at(w, p[1], p[0]), at(w, q[1], q[0]), at(-w, q[1], q[0])], to(...dirs[i]), hue[i], INNER); }
      for (const a of [-w, w]) { face([1, 2, 3, 0].map((k) => at(a, L[k][1], L[k][0])), to(a, 0, 0), EDGE, INNER); face([0, 3, 4, 5].map((k) => at(a, L[k][1], L[k][0])), to(a, 0, 0), EDGE, INNER); }
    };
    const rows = (m, xs, ss, bar = true) => ss.forEach((s, i) => {
      for (const x of xs) seat(m * x, s, i < 3 ? -1 : 1);
      if (bar) { const b = s + (i < 3 ? 0.34 : -0.34), x = m * (xs[0] - 0.235); tube(i % 2 ? [[x, 0.45, b], [x, 1.9, b], [m * 0.82, 2.17, b]] : [[x, 0.45, b], [x, 1.06, b], [x + m * 0.2, 1.06, b]], 0.014, STEEL); }
    });
    const bay = (m, a, b, x) => { box(m, x, 1.48, 0.04, 0.36, a, b, PART, 'ifr', INNER); };                 // the boxes the seats stand on
    const along = (m, list) => { for (const [x, ...ss] of list) for (const s of ss) seat(m * x, s, 0); };
    for (const x of [0.99, 0.49, 0]) seat(x, 4.6, 1);
    rows(1, [0.74, 1.19], [7.66, 8.36, 9.06, 9.65, 10.35, 11.05]); bay(1, 7.5, 11.2, 0.85);
    along(-1, [[0.89, 7.39, 7.86], [1.14, 8.37, 8.9, 9.36, 9.82, 10.33], [0.89, 10.85, 11.32]]); bay(-1, 7.17, 11.54, 1.05);
    for (const m of [1, -1]) { rows(m, [0.74, 1.19], [14.44, 15.13, 15.83, 16.42, 17.12, 17.82]); bay(m, 14.3, 18, 0.85); }
    along(1, [[0.96, 21.08, 21.55], [1.17, 22.03, 22.5, 22.96]]); along(-1, [[1.14, 22.04, 22.5, 22.96]]);
    for (const m of [1, -1]) along(m, [[1.15, 25.4, 25.87, 26.33], [0.96, 26.83, 27.29]]);
    along(1, [[0.89, 30.3, 30.77], [1.15, 31.29, 31.81, 32.27, 32.73, 33.24], [0.89, 33.77, 34.23]]); bay(1, 30.07, 34.45, 1.05);
    rows(-1, [0.67, 1.12], [30.57, 31.28, 31.97, 32.56, 33.26, 33.96]); bay(-1, 30.4, 34.1, 0.8);
    for (const m of [1, -1]) { rows(m, [0.74, 1.19], [37.34, 38.04, 38.74, 39.33, 40.03, 40.72]); bay(m, 37.2, 40.9, 0.85); }
    along(1, [[1.15, 45.39, 45.86]]); along(-1, [[1.08, 44.95, 45.41, 45.87]]);
    // low partitions with a hoop rail, the hip rest over the bicycle space
    for (const [m, s] of [[-1, 21.54], [1, 44.97], [-1, 44.45]]) {
      box(m, 0.6, 1.47, 0.06, 0.85, s - 0.03, s + 0.03, PART, 'itfr', INNER);
      tube([[m * 0.56, 0, s], [m * 0.56, 1.1, s], [m * 0.62, 1.16, s], [m * 1.4, 1.16, s]], 0.018, STEEL);
    }
    box(1, 1.38, 1.47, 0.78, 0.92, 43.9, 44.85, '#1378BE', 'itbfr', INNER);

    // gangways: a yellow frame, chamfered at the floor, and grey bellows
    const hole = [[0.53, 0], [0.88, 0.42], [0.88, 1.72], [0.74, 1.93], [0, 1.93]], rim = [[1.5, 0], [1.5, 0.9], [1.41, 2], [0.9, 2.24], [0, 2.24]];
    for (const m of [1, -1]) {
      const ring = (s, t, e, f, hex) => { for (let i = 1; i < 5; i++) face([[m * (hole[i - 1][0] + e), hole[i - 1][1] + (i > 3 ? e : 0), s], [m * (hole[i][0] + (i < 4 ? e : 0)), hole[i][1] + (i > 2 ? e : 0), s], [m * (hole[i][0] + (i < 4 ? f : 0)), hole[i][1] + (i > 2 ? f : 0), t], [m * (hole[i - 1][0] + f), hole[i - 1][1] + (i > 3 ? f : 0), t]], [-m * (i < 4), 0.6 * (i === 1) - (i > 2), 0], hex, INNER); };
      // [s, faces this way, ...]. One every half metre: where the camera's near plane cuts the tube open, the next one hides the world outside.
      for (const [s, ...fs] of [[23.2, -1], [23.55, -1], [24.2, -1, 1], [24.75, 1], [25.1, 1], [46.2, -1], [46.55, -1], [47, -1, 1]]) for (const f of fs) for (let i = 1; i < 5; i++)
        face([[m * hole[i - 1][0], hole[i - 1][1], s], [m * rim[i - 1][0], rim[i - 1][1], s], [m * rim[i][0], rim[i][1], s], [m * hole[i][0], hole[i][1], s]], [0, 0, f], s === 24.2 || s === 47 ? '#3A3B40' : YELLOW, INNER);
      for (const [a, b] of [[23.2, 23.9], [24.49, 25.1], [46.2, 46.8]]) ring(a, b, 0, 0, '#D2AB2C');
      for (const [a, b, n] of [[23.9, 24.49, 8], [46.8, M, 3]]) for (let i = 0; i < n; i++) ring(lerp(a, b, i / n), lerp(a, b, (i + 1) / n), i % 2 ? 0.02 : 0.11, i % 2 ? 0.11 : 0.02, i % 2 ? '#3A3B40' : '#505158');
      for (const [a, b] of [[23.2, 23.9], [24.49, 25.1], [46.2, 46.8]]) face([[0, 1.925, a + 0.2], [m * 0.16, 1.925, a + 0.2], [m * 0.16, 1.925, b - 0.2], [0, 1.925, b - 0.2]], [0, -1, 0], '#FFFFFF', LAMP);
    }
  }
  return { P, N, C, K, D };
}

// ---------------------------------------------------------------- what is painted: the nose, the destinations, screens
const LINES = Object.keys(DEST), COLOURS = ['#FF3B30', '#FFC21A', '#1F8FFF', '#22E45C'], ROWS = LINES.flatMap((l) => DEST[l].map((d) => l + '|' + d));
// Left half: the front as you face it, 512 px = 3.4 m, y 0.5 to 3.9 above the rail. Red = the black mask, green = lights
// in the line colour, blue = glass, or lamps beside |x| 1. Right half: a row per line and end (line | place), four panels below.
function paint() {
  const cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.width = 1024; cv.height = 512;
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512);
  const K = 512 / 3.4, X = (x) => 256 + x * K, Y = (y) => (3.9 - y) * K;
  const path = (p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(X(p[i]), Y(p[i + 1])); g.closePath(); };
  const poly = (col, ...p) => { path(p); g.fillStyle = col; g.fill(); }, rr = (x0, y0, x1, y1, r) => { g.beginPath(); g.roundRect(X(x0), Y(y1), (x1 - x0) * K, (y1 - y0) * K, r * K); };
  poly('#f00', -0.63, 0.79, 0.63, 0.79, 0.66, 1.34, 1.15, 1.34, 1.26, 2.2, 1.3, 3.5, 1.6, 3.5, 1.6, 3.9, -1.6, 3.9, -1.6, 3.5, -1.3, 3.5, -1.26, 2.2, -1.15, 1.34, -0.66, 1.34);
  for (const m of [1, -1]) {
    g.fillStyle = '#f00'; rr(Math.min(m * 0.71, m * 1.09), 0.85, Math.max(m * 0.71, m * 1.09), 1.23, 0.05); g.fill();
    g.fillStyle = '#800'; for (let i = 0; i < 5; i++) g.fillRect(X(Math.min(m * 0.75, m * 1.05)), Y(0.94 + i * 0.065), 0.3 * K, 2);
    poly('#ff0', m * 1.28, 3.52, m * 1.18, 3.56, m * 1.1, 2.265, m * 1.035, 2.25, m * 1.035, 2.17, m * 1.23, 2.22);
    g.fillStyle = '#f0f'; for (let i = 0; i < 2; i++) for (let j = 0; j < 8; j++) { g.beginPath(); g.arc(X(m * (1.075 + i * 0.075 + j * 0.005)), Y(1.68 + j * 0.06), 4.2, 0, 7); g.fill(); }
  }
  g.lineWidth = 2; g.strokeStyle = '#900'; rr(0.17, 1.4, 0.97, 3.21, 0.1); g.stroke(); path([-1.09, 3.21, 0.11, 3.21, 0.11, 2.13, -1.04, 2.3]); g.stroke(); rr(-1.02, 1.42, -0.55, 1.95, 0.04); g.stroke();
  poly('#f0f', -1.05, 3.17, 0.04, 3.17, 0.04, 2.18, -1, 2.34); g.fillStyle = '#f0f'; rr(0.27, 2.25, 0.88, 3.15, 0.07); g.fill();
  poly('#ff0', -1, 2.24, 0, 2.09, 0.075, 2.1, 0.075, 1.9, 0, 1.885, -1, 2.15); poly('#ff0', 0.27, 2.13, 0.88, 2.23, 0.88, 2.12, 0.27, 1.96);
  g.lineWidth = 3; g.strokeStyle = '#f00'; path([-0.85, 1.98, -0.97, 2.8]); g.stroke();
  g.strokeStyle = '#a00'; g.lineWidth = 2; g.beginPath(); g.arc(X(0), Y(1.49), 0.14 * K, 0, 7); g.stroke();

  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 31px Arial, Helvetica, sans-serif';
  ROWS.forEach((r, i) => { const [l, d] = r.toUpperCase().split('|'); g.fillText(l, 640, i * 40 + 21, 236); g.fillText(d.split('-')[0], 896, i * 40 + 21, 236); });
  const panel = (i, bg, head) => { g.fillStyle = bg; g.fillRect(512 + i * 128, 320, 128, 192); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '700 12px Arial, Helvetica, sans-serif'; g.fillText(head, 520 + i * 128, 333); };
  [['Arts Center', 'Midtown', 'North Avenue', 'Civic Center', 'Peachtree Center', 'Five Points'], ['Five Points', 'SEC District', 'Vine City']].forEach((list, i) => {
    panel(i, '#12386E', i ? 'Blue and Green' : 'Red and Gold');
    const x = 526 + i * 128, dy = 148 / Math.max(5, list.length);
    g.fillStyle = '#9DB6DA'; g.fillRect(x - 1.5, 356, 3, dy * (list.length - 1));
    g.font = '600 11.5px Arial, Helvetica, sans-serif';
    list.forEach((n, k) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, 356 + k * dy, 4, 0, 7); g.fill(); g.fillText(n, x + 10, 357 + k * dy, 100); });
  });
  panel(2, '#0E1013', 'Rail map');   // the four lines as they cross at Five Points, our own drawing
  g.lineWidth = 3; g.lineCap = 'round';
  for (const [c, ...p] of [['#FF3B30', 830, 352, 830, 490], ['#FFC21A', 866, 350, 835, 385, 835, 490], ['#1F8FFF', 782, 430, 886, 430], ['#22E45C', 790, 412, 808, 435, 862, 435]]) { g.strokeStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }
  g.fillStyle = '#fff'; for (const [x, y] of [[832, 400], [832, 412], [832, 422], [832, 452], [832, 470], [812, 432], [800, 431], [850, 432], [866, 431]]) { g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); }
  g.beginPath(); g.arc(832, 432, 5, 0, 7); g.fill();
  panel(3, '#E9ECEF', ''); g.fillStyle = '#12386E'; g.fillRect(896, 320, 128, 44); g.fillStyle = '#fff'; g.font = '700 17px Arial, Helvetica, sans-serif'; g.fillText('Welcome', 906, 343);
  g.fillStyle = '#25282C'; g.font = '600 12px Arial, Helvetica, sans-serif'; ['Please hold on', 'while the train', 'is moving.', '', 'Let others get', 'off first.'].forEach((s, i) => g.fillText(s, 906, 386 + i * 18));
  return cv;
}

// The shader tells surfaces apart by `kind`, see the constants above. y = above the rail, s = from the front coupler.
const VERTEX = {
  vertexPars: `attribute vec4 aK; attribute float aD; attribute vec3 aT; uniform vec3 uLine[4]; varying vec4 vK; varying vec3 vL; varying vec3 vLine; varying vec2 vRun; varying vec3 vNL;
    #ifndef INSIDE
    attribute vec2 aC; varying vec2 vC;
    #endif`,
  vertexMain: `
    #ifndef INSIDE
    vC = aC;
    #endif
    vK = aK; vL = position; vNL = normal; vRun = vec2(abs(aT.z) - 1.0, sign(aT.z)); vLine = uLine[int(vRun.x * 0.5 + 0.01)];
    transformed.z += aD * 0.66 * (position.x > 0.0 ? aT.y : aT.x);`,
};
const FRAGMENT = {
  fragmentPars: `uniform sampler2D uAt; varying vec4 vK; varying vec3 vL; varying vec3 vLine; varying vec2 vRun; varying vec3 vNL;
    #ifndef INSIDE
    varying vec2 vC;
    #endif
    float rbox(vec2 p, vec2 h, float r) { vec2 q = abs(p) - h + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
    float text(float u, float v) { return texture2D(uAt, vec2(0.5 + clamp(u, 0.0, 1.0) * 0.5, 1.0 - (vRun.x + 1.0 - clamp(v, 0.06, 0.94)) * 0.078125)).r; }
    vec3 stripe(vec3 c, float s, float y) {
      float a = smoothstep(0.0, 1.0, (0.08 - abs(y - 1.44)) / max(fwidth(y), 1e-4) + 0.5);
      if (a == 0.0 || s < 0.85 || (s > 23.5 && s < 24.9) || s > 46.4) return c;
      float q = s > 24.2 ? s - 22.9 : s;
      return mix(c, q < 9.4 ? vec3(0.006, 0.283, 0.807) : q < 16.1 ? vec3(1.0, 0.565, 0.010) : vec3(0.922, 0.258, 0.013), a);
    }`,
  fragmentMain: `
    #ifndef INSIDE
    if (vL.z < vC.x || vL.z > vC.y) discard;   // what is still in the tunnel
    #endif
    int k = int(vK.x + 0.5);
    float y = vL.y + ${FLOOR}, s = vL.z + ${M};
    vec2 uv = vK.yz;
    if (k < ${INNER}) {
      float gloss = 0.0;
      if (k == ${SHELL} || k == ${WINDOW} || k == ${LEAF}) {
        gloss = 0.35;
        albedo = stripe(albedo, s, y);
        if (k == ${SHELL} && s < 12.0) albedo *= 1.0 - 0.6 * smoothstep(0.02, 0.008, s - 1.54 - max(0.0, y - 1.5) * 0.458);   // joint of the nose cone
        if (k != ${SHELL}) {
          float d = k == ${LEAF} ? rbox(uv, vec2(0.18, 0.44), 0.12) : rbox(uv, vec2(abs(vK.w), 0.475), 0.12);
          if (d < (k == ${LEAF} ? -0.025 : -0.06)) {
            #ifdef INSIDE
            if (vK.w >= 0.0) discard;
            #endif
            albedo = vec3(0.024, 0.034, 0.045); gloss = 1.0;
            if (vK.w >= 0.0) emissive = vec3(0.95, 0.9, 0.78) * uNight * (0.45 + 0.25 * smoothstep(-0.3, 0.45, uv.y));   // the lit car at night
          } else if (d < 0.0 || (k == ${LEAF} && (uv.x < -0.30 || uv.x > 0.318))) { albedo = vec3(0.008); gloss = 0.1; }
        }
      } else if (k == ${NOSE}) {
        vec4 t = texture2D(uAt, vec2((0.5 - vL.x / 3.4) * 0.5, (y - 0.5) / 3.4));
        float fx = -vL.x;
        if (abs(fx) > 1.0) albedo = stripe(albedo, s, y);
        albedo = mix(albedo, vec3(0.0035, 0.005, 0.010), t.r);
        gloss = mix(0.35, 0.8, t.r);
        float h = (y - 2.12) / 0.92, q = min(min(h, 1.0 - h) * 0.92, min(s - mix(1.16, 1.79, h), mix(1.74, 2.12, h) - s));   // quarter window on the cheek
        if (q > 0.0 && t.r < 0.5) { albedo = q > 0.045 ? vec3(0.024, 0.034, 0.045) : vec3(0.008); gloss = 1.0; }
        if (t.b > 0.02) {
          if (abs(fx) > 1.01 && y < 2.2) emissive += (vRun.y > 0.0 ? vec3(1.7, 1.75, 1.8) : vec3(1.5, 0.03, 0.02)) * t.b;
          else { albedo = mix(albedo, vec3(0.020, 0.030, 0.042), t.b); emissive += vec3(0.020, 0.028, 0.036) * t.b * (0.4 + y - 2.1); gloss = 1.0; }
        }
        emissive += (vLine * 1.2 + 0.03) * t.g;
        vec2 p = vec2(fx / 2.1 + 0.5, (y - 3.25) / 0.28), q2 = vec2(fx + 0.5, (y - 1.06) / 0.25);
        float a = text(p.x, p.y), b = text(clamp(q2.x, 0.0, 1.0) * 0.5, q2.y);                   // read outside the tests: mip levels need neighbours
        if (abs(p.x - 0.5) < 0.5 && abs(p.y - 0.5) < 0.5) { albedo = vec3(0.004); emissive = vec3(1.0, 0.45, 0.06) * a; }
        if (abs(q2.x - 0.5) < 0.5 && abs(q2.y - 0.5) < 0.5) { albedo = vec3(0.004); emissive = vec3(1.2) * b; }
      } else if (k == ${GLOW}) { emissive = vLine * 1.2 + 0.03; albedo = vec3(0.0); }
      else if (k == ${SIGN}) { albedo = vec3(0.004); emissive = vec3(1.0, 0.45, 0.06) * text(0.5 + uv.x * 0.5, uv.y); }
      else if (k == ${LOUVRE}) albedo *= 0.55 + 0.45 * smoothstep(0.2, 0.5, abs(fract(s * 9.0) - 0.5) * 2.0);
      float f = 1.0 - abs(dot(n, normalize(uCamPos - vWorld)));
      emissive += vec3(0.30, 0.34, 0.38) * gloss * f * f * f * f * (1.0 - 0.8 * uNight);
    } else {
      vec3 c = albedo, n = normalize(vNL);   // in the car's own axes: nothing in here may change when the train's heading does
      if (k == ${INWIN} || k == ${INLEAF}) {
        float d = k == ${INLEAF} ? rbox(uv, vec2(0.18, 0.44), 0.12) : rbox(uv, vec2(vK.w, 0.475), 0.12);
        if (d < (k == ${INLEAF} ? -0.025 : -0.05)) discard;
        if (d < 0.0 || (k == ${INLEAF} && uv.x < -0.30)) c = vec3(0.008);
        if (k == ${INWIN}) c *= 1.0 + 0.5 * smoothstep(0.30, 0.50, uv.y);               // under the light strip
      } else if (k == ${DECK}) {
        float ax = abs(vL.x), near = 9.0;
        for (int i = 0; i < 6; i++) near = min(near, abs(s - (i == 0 ? ${DOORS[0]} : i == 1 ? ${DOORS[1]} : i == 2 ? ${DOORS[2]} : i == 3 ? ${DOORS[3]} : i == 4 ? ${DOORS[4]} : ${DOORS[5]})));
        c = ax < 0.5 ? vec3(0.085, 0.092, 0.108) : vec3(0.25, 0.255, 0.26);
        if (vL.x < -0.36 && vL.x > -1.15 && ((s > 20.3 && s < 21.5) || (s > 43.15 && s < 44.4))) c = vec3(0.036, 0.117, 0.275);   // wheelchairs
        if (near < 0.75) c = ax > 1.4 ? vec3(0.05) : vec3(0.60, 0.33, 0.055);
        float g = min(abs(s - 24.195), abs(s - 47.1));
        if (g < 0.9) c = g < 0.02 || abs(g - 0.31) < 0.025 ? vec3(0.45) : vec3(0.055, 0.057, 0.065);
        c *= mix(0.86 + 0.28 * hash2(floor(vec2(vL.x, s) * 90.0)), 1.0, clamp(max(fwidth(vL.x), fwidth(s)) * 90.0 - 0.4, 0.0, 1.0));   // specks, gone before they are smaller than a pixel
      }
      if (k == ${INNER} && abs(n.x) > 0.3) c *= 1.0 - 0.22 * smoothstep(0.012, 0.004, abs(fract(s / 1.37) - 0.5) * 1.37) * step(abs(n.z), 0.1);   // seams of the panels
      float l = (0.76 + 0.14 * n.y + 0.10 * abs(dot(n, vec3(0.5, 0.0, 0.866)))) * mix(1.0, 0.62 + 0.38 * smoothstep(0.0, 0.9, vL.y), 1.0 - abs(n.y));   // the same light all day, darker low on the walls
      if (k == ${LAMP}) { c = vec3(1.0, 0.99, 0.96); l = 1.35; }
      else if (k == ${LCD}) {
        float a = text(clamp((uv.x - 0.02) / 0.34, 0.0, 1.0) * 0.5, (uv.y - 0.70) / 0.28), b = text(0.5 + clamp((uv.x - 0.08) / 0.84, 0.0, 1.0) * 0.5, (uv.y - 0.06) / 0.58);
        c = uv.y > 0.70 ? mix(vLine * 0.6, vec3(1.0), a) : mix(vec3(0.012, 0.085, 0.33), vec3(1.0), b);
        if (rbox(uv - 0.5, vec2(0.485, 0.46), 0.01) > 0.0) c = vec3(0.01);
        l = 1.0;
      } else if (k == ${CELL}) {
        float i = vK.w < 0.5 && vRun.x > 3.5 ? 1.0 : vK.w;                               // the stops of this train's line
        c = pow(texture2D(uAt, vec2(0.5 + (i + clamp(uv.x, 0.01, 0.99)) * 0.125, clamp(uv.y, 0.01, 0.99) * 0.375)).rgb, vec3(2.2)); l = 0.95;
      }
      emissive = c * l; shadeK = 0.0;
    }`,
};

// trains: how many at most. inside: with the interior, windows you look through and doors that move (stations); without it
// the windows are dark glass (the street), and o.cut = [z0, z1] keeps only that part of a half: the rest is in a tunnel,
// and o.climb = the grade from its inner end to its nose.
export function createTrains(ctx, { trains, inside }) {
  const { THREE } = ctx, { lin } = ctx.look, S = shape(inside), geo = new THREE.BufferGeometry(), n = S.C.length, rgb = new Float32Array(n * 3), hue = new Map();
  S.C.forEach((hex, i) => { if (!hue.has(hex)) hue.set(hex, lin(hex).toArray()); rgb.set(hue.get(hex), i * 3); });
  for (const [name, a, size] of [['position', S.P, 3], ['normal', S.N, 3], ['color', rgb, 3], ['aK', S.K, 4], ['aD', S.D, 1]]) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(a), size));
  const aT = new THREE.InstancedBufferAttribute(new Float32Array(trains * 6), 3).setUsage(THREE.DynamicDrawUsage);   // doors left, right; (row of the text + 1) * (1 = this nose leads)
  geo.setAttribute('aT', aT);
  const aC = inside ? null : new THREE.InstancedBufferAttribute(new Float32Array(trains * 4), 2).setUsage(THREE.DynamicDrawUsage);
  if (aC) geo.setAttribute('aC', aC);
  const at = new THREE.CanvasTexture(paint());
  at.colorSpace = THREE.NoColorSpace; at.anisotropy = 4;
  // painted once: after its upload the canvas only holds memory. Not inside: leaving a room disposes its canvas textures
  // (landmarks/interiors.js finish), and the next visit uploads the canvas again.
  if (!inside) at.onUpdate = () => { at.image.width = at.image.height = 1; };
  const mesh = new THREE.InstancedMesh(geo, ctx.look.litMaterial({
    vertexColors: true, defines: inside ? { INSIDE: 1 } : {}, uniforms: { uAt: { value: at }, uLine: { value: COLOURS.map(lin) } }, ...VERTEX, ...FRAGMENT,
  }), trains * 2);
  mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.count = 0;
  const E = mesh.instanceMatrix.array, T = aT.array;
  function setHalf(k, x, y, z, yaw, o) {
    const c = Math.cos(yaw), s = Math.sin(yaw), e = k * 16, rear = k & 1, row = Math.max(0, LINES.indexOf(o.line)) * 2, left = o.left || 0, right = o.right || 0;
    E[e] = c; E[e + 2] = s; E[e + 5] = 1; E[e + 8] = -s; E[e + 9] = -(o.climb || 0); E[e + 10] = c; E[e + 12] = x; E[e + 13] = y; E[e + 14] = z; E[e + 15] = 1;
    T[k * 3] = rear ? right : left; T[k * 3 + 1] = rear ? left : right;                       // the rear half is turned round
    T[k * 3 + 2] = (row + (DEST[o.line]?.[1] === o.dest ? 2 : 1)) * ((o.lead < 0) === !!rear ? 1 : -1);
    if (aC) { aC.array[k * 2] = o.cut[0]; aC.array[k * 2 + 1] = o.cut[1]; aC.needsUpdate = true; }
    mesh.instanceMatrix.needsUpdate = aT.needsUpdate = true;
  }
  return {
    mesh, setHalf,
    set(i, x, y, z, yaw, o) { setHalf(i * 2, x, y, z, yaw, o); setHalf(i * 2 + 1, x, y, z, yaw + Math.PI, o); },
    count(c) { mesh.count = c * 2; },
  };
}
