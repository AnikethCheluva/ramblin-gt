// Georgia Aquarium as it stands since October 2020 (research: downtown notes "coke", 10 December 2026).
// Sourced from USGS lidar (every roof older than 2020, +-0.5 m), the county's 2024 aerial (plan) and photographs with
// a solved camera (the 2020 front and the Baker St side, +-1 m); marked E: an estimate by eye.
// Seen from Pemberton Place: a curved deep blue band with the name over a white canopy, behind it the blue hull
// (TVS, 2005) with its mast; round the corner Baker St (window box, pale wall, navy block), Luckie St (glass, violet
// wall with portholes, stone, car entry), Ivan Allen Jr Blvd (the parking deck behind a sea picture).
// One merged mesh, one material: `aT` = metres along / up a face and the pattern's pitch, `aK` = which pattern the
// shader paints. No logo, no photographs: the fish signs are a plain fish, the pictures are our own.
import * as THREE from 'three';

export const meta = {
  key: 'dt_georgia_aquarium', name: 'Georgia Aquarium',
  osmIds: ['w28912103', 'w1359126494', 'w275015700'],
  anchor: [265, 1300],
  facts: ['The building of 2005 is by the architects TVS; the blue hull stands on it like a ship', 'The new front opened on 23 October 2020: a wing of 104,149 square feet', 'The parking deck on Ivan Allen Jr Blvd has 1,600 spaces'],
};

// patterns
const PLAIN = 0, PANEL = 1, SEAM = 2, GLASS = 3, BLOCK = 4, LOUVRE = 5, DECK = 6, NET = 7, SOFFIT = 8, SKYL = 9,
  SEA = 10, REEF = 11, STALLS = 12, SCREEN = 13, GLOW = 14, PAVE = 15, WASH = 16, DOORS = 17, PORT = 18;

const C = {
  blue: '#0f4473', violetBlue: '#24408c', hull: '#2c4579', violet: '#5f6c98', navy: '#1e4873', navySW: '#183358', pale: '#ccccc9', trim: '#e0dfdb',
  white: '#e9e9e6', roof: '#efeeea', seam: '#c4c8cb', stone: '#cdbfae', block: '#8b8680', concrete: '#c4bfb4', canopy: '#cbcac8',
  eave: '#3b4470', lavender: '#6f6b9c', dark: '#1a1d22', silver: '#a9adb2', sign: '#62788a', terrace: '#cbc4ba', cream: '#ead3a6',
};

// Letters as strokes on a 1 x 1 grid (own plain, square-shouldered type).
const GLYPH = {
  G: [[1, 1, .15, 1, 0, .85, 0, .15, .15, 0, 1, 0, 1, .5, .5, .5]], E: [[1, 1, 0, 1, 0, 0, 1, 0], [0, .5, .85, .5]],
  O: [[.15, 1, .85, 1, 1, .85, 1, .15, .85, 0, .15, 0, 0, .15, 0, .85, .15, 1]], R: [[0, 0, 0, 1, .88, 1, 1, .88, 1, .55, .88, .43, 0, .43], [.5, .43, 1, 0]],
  I: [[0, 0, 0, 1]], A: [[0, 0, .44, 1, .56, 1, 1, 0], [.2, .33, .8, .33]],
  Q: [[.15, 1, .85, 1, 1, .85, 1, .15, .85, 0, .15, 0, 0, .15, 0, .85, .15, 1], [.6, .3, 1.08, -.14]], U: [[0, 1, 0, .15, .15, 0, .85, 0, 1, .15, 1, 1]],
  M: [[0, 0, 0, 1, .5, .4, 1, 1, 1, 0]], N: [[0, 0, 0, 1, 1, 0, 1, 1]], T: [[.5, 0, .5, 1], [0, 1, 1, 1]], C: [[1, 1, .15, 1, 0, .85, 0, .15, .15, 0, 1, 0]],
  P: [[0, 0, 0, 1, .88, 1, 1, .88, 1, .55, .88, .43, 0, .43]], K: [[0, 0, 0, 1], [1, 1, .05, .45, 1, 0]], S: [[1, 1, 0, 1, 0, .52, 1, .52, 1, 0, 0, 0]], L: [[0, 1, 0, 0, 1, 0]],
};

const lerp = (a, b, t) => a + (b - a) * t;
// value at x in a table [[x, y], ...] rising in x
const at = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) return lerp(T[i - 1][1], T[i][1], (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; };
const orient = (R) => { let a = 0; R.forEach((p, i) => { const q = R[(i + 1) % R.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a < 0 ? R.slice().reverse() : R; };
// the part of ring R with n . p between t0 and t1
function slab(R, n, t0, t1) {
  for (const [s, t] of [[1, t0], [-1, t1]]) {
    const d = (p) => s * (p[0] * n[0] + p[1] * n[1] - t), out = [];
    R.forEach((p, i) => { const q = R[(i + 1) % R.length], a = d(p), b = d(q); if (a >= 0) out.push(p); if (a * b < 0) out.push([lerp(p[0], q[0], a / (a - b)), lerp(p[1], q[1], a / (a - b))]); });
    R = out;
    if (R.length < 3) return [];
  }
  return R;
}
// a smooth line through L, points about `step` apart: [x, z, outward nx, nz, metres from the start]
function curve(L, step) {
  const P = [], g = (i) => L[Math.max(0, Math.min(L.length - 1, i))];
  for (let i = 0; i < L.length - 1; i++) {
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < n; k++) { const t = k / n; P.push([0, 1].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); }
  }
  P.push(L[L.length - 1]);
  let s = 0;
  return P.map((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (i) s += Math.hypot(p[0] - a[0], p[1] - a[1]);
    return [p[0], p[1], (b[1] - a[1]) / l, -(b[0] - a[0]) / l, s];
  });
}

export async function build(ctx) {
  const { look, collide } = ctx, H = ctx.heightAt;
  const P = [], N = [], K = [], T = [], KD = [], cols = new Map();
  const col = (h) => { let c = cols.get(h); if (!c) { c = look.lin(h); cols.set(h, c = [c.r, c.g, c.b]); } return c; };

  // ------------------------------------------------------------------ writer
  // Triangle a, b, c (counter-clockwise from outside); ta.. = [u, v] in metres; nn: three normals for a round wall.
  function tri(a, b, c, colour, k, ta, tb, tc, pw, ph, nn) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz);
    if (l < 1e-5) return;
    const q = col(colour);
    P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    if (nn) N.push(...nn[0], ...nn[1], ...nn[2]); else for (let i = 0; i < 3; i++) N.push(nx / l, ny / l, nz / l);
    K.push(...q, ...q, ...q);
    T.push(ta[0], ta[1], pw, ph, tb[0], tb[1], pw, ph, tc[0], tc[1], pw, ph);
    KD.push(k, k, k);
  }
  function quad(a, b, c, d, colour, k = PLAIN, o = {}) {
    const { pw = 2, ph = 2, t = [[0, 0], [1, 0], [1, 1], [0, 1]], nn } = o;
    tri(a, b, c, colour, k, t[0], t[1], t[2], pw, ph, nn && [nn[0], nn[1], nn[2]]);
    tri(a, c, d, colour, k, t[0], t[2], t[3], pw, ph, nn && [nn[0], nn[2], nn[3]]);
  }
  const num = (f, p, i) => (typeof f === 'function' ? f(p[0], p[1], i, p[4]) : Array.isArray(f) ? f[i] : f);
  // A wall along the line L; outside is on the side (dz, -dx): walk it with the house on your right hand on a map.
  // lo / hi: heights, or functions (x, z, i, s); out / outHi: metres moved outward at the foot / the top.
  function wall(L, lo, hi, colour, k = PLAIN, o = {}) {
    let s = o.u0 || 0;
    for (let i = 0; i < L.length - 1; i++) {
      const p = L[i], q = L[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
      const round = p.length > 3 && q.length > 3, np = round ? [p[2], p[3]] : n, nq = round ? [q[2], q[3]] : n, a = o.out || 0, b = o.outHi ?? a;
      const y0 = num(lo, p, i), y1 = num(lo, q, i + 1), y2 = num(hi, q, i + 1), y3 = num(hi, p, i), v0 = o.v0 || 0;
      quad([q[0] + nq[0] * a, y1, q[1] + nq[1] * a], [p[0] + np[0] * a, y0, p[1] + np[1] * a], [p[0] + np[0] * b, y3, p[1] + np[1] * b], [q[0] + nq[0] * b, y2, q[1] + nq[1] * b], colour, k,
        { pw: o.pw, ph: o.ph, t: [[s + l, y1 - v0], [s, y0 - v0], [s, y3 - v0], [s + l, y2 - v0]], nn: round ? [[nq[0], 0, nq[1]], [np[0], 0, np[1]], [np[0], 0, np[1]], [nq[0], 0, nq[1]]] : null });
      s += l;
    }
  }
  const ring = (R) => [...R, R[0]];
  // A flat or sloping cap; y: height or function (x, z). up = false: an underside. a: seams run along compass angle a (radians).
  function cap(R, y, colour, k = PLAIN, o = {}) {
    const f = THREE.ShapeUtils.triangulateShape(R.map((p) => new THREE.Vector2(p[0], p[1])), []), c = Math.cos(o.a || 0), s = Math.sin(o.a || 0);
    const pt = (p) => [p[0], typeof y === 'function' ? y(p[0], p[1]) : y, p[1]], uv = (p) => [p[0] * c + p[1] * s, p[1] * c - p[0] * s];
    for (const [i, j, m] of f) {
      let a = R[i], b = R[j], d = R[m];
      const up = (b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]) > 0;
      if (up !== (o.up ?? true)) [b, d] = [d, b];
      tri(pt(a), pt(b), pt(d), colour, k, uv(a), uv(b), uv(d), o.pw ?? 2, o.ph ?? 2);
    }
  }
  // Slope by strips: table of heights along the direction n; also the walls' top.
  function slope(R, n, table, colour, k, o) { for (let i = 0; i < table.length - 1; i++) { const S = slab(R, n, table[i][0], table[i + 1][0]); if (S.length) cap(S, (x, z) => at(table, x * n[0] + z * n[1]), colour, k, o); } }
  let ids = 0;
  const solid = (R, top, bottom, o) => collide.addPolygon(Float32Array.from(orient(R).flat()), { top, bottom, id: `dt_georgia_aquarium:${ids++}`, ...o });
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const turned = (x, z, hw, hd, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([a, b]) => [x + a * c - b * s, z + a * s + b * c]); };
  // box on ring R: four walls and a lid
  function box(R, y0, y1, colour, k = PLAIN, o = {}) { R = orient(R); wall(ring(R), y0, y1, colour, k, o); cap(R, y1, o.lid || colour, o.lidK ?? PLAIN, o); }
  const drum = (x, z, r, y0, y1, n, colour, k, o = {}) => { const R = curve(Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos(i / n * 2 * Math.PI), z + r * Math.sin(i / n * 2 * Math.PI)]), 99); R[0][2] = R[n][2] = 1; R[0][3] = R[n][3] = 0; wall(R, y0, y1, colour, k, o); return R.slice(0, n).map((p) => [p[0], p[1]]); };
  const foot = (x, z) => H(x, z) - .6;
  // Letters: at(s, y) gives the world point s metres along the line of writing, y above its foot.
  function text(str, h, w, adv, at3, colour, k = GLOW, t = .17) {
    let s = 0; const b = h * t / 2;
    for (const ch of str) {
      if (ch === ' ') { s += adv * .75; continue; }
      const cw = ch === 'I' ? 0 : w;
      for (const L of GLYPH[ch]) for (let i = 0; i + 3 < L.length; i += 2) {
        const x0 = s + b + L[i] * cw, y0 = L[i + 1] * h, x1 = s + b + L[i + 2] * cw, y1 = L[i + 3] * h, l = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / l * b, dy = (y1 - y0) / l * b;
        quad(at3(x0 - dx + dy, y0 - dy - dx), at3(x1 + dx + dy, y1 + dy - dx), at3(x1 + dx - dy, y1 + dy + dx), at3(x0 - dx - dy, y0 - dy + dx), colour, k);
      }
      s += cw + (adv - w);
    }
    return s;
  }
  // A plain fish, its nose at +s, in the frame at3(s, y); len metres long.
  function fish(len, at3, colour, k = GLOW) {
    const n = 14, o = [0, 0], T3 = (a, b, c) => tri(at3(a[0] * len, a[1] * len), at3(b[0] * len, b[1] * len), at3(c[0] * len, c[1] * len), colour, k, o, o, o, 1, 1);
    const e = (i, s) => { const t = i / n; return [lerp(-.3, .5, t), s * (.025 + .15 * Math.sin(Math.PI * Math.pow(t, 1.25))) * (t === 1 ? 0 : 1)]; };
    for (let i = 0; i < n; i++) { T3(e(i, -1), e(i + 1, -1), e(i + 1, 1)); T3(e(i, -1), e(i + 1, 1), e(i, 1)); }
    for (const s of [1, -1]) { const F = [[[-.28, 0], [-.4, 0], [-.5, s * .17]], [[-.28, 0], [-.5, s * .17], [-.3, s * .05]], [[.16, s * .14], [-.08, s * .25], [-.02, s * .12]]]; for (const [a, b, c] of F) s > 0 ? T3(a, c, b) : T3(a, b, c); }
  }
  const breathe = async () => { if (ctx.due?.()) await ctx.rest(); };
  const PN = { pw: 3, ph: 1.2 };

  // ================================================================== the parking deck (lidar), Ivan Allen side
  const TOP = 42.3, RAIL = 43.4;
  {
    const deck = { pw: 7.4, ph: 3.05, v0: TOP - 30.5 };
    // top level, with the two ramps of the west arm
    cap(rect(132.5, 1131, 253, 1167.5), TOP, C.concrete, STALLS);
    for (const [x0, x1, t] of [[129.5, 147, [[1158, 42.4], [1181.5, 41.05]]], [129.5, 147, [[1181.5, 43.9], [1197, 43.9], [1216, 42.7], [1235, 42.7]]],
      [147, 165.6, [[1167.5, 42.8], [1184, 43.9], [1191, 43.9]]], [147, 165.6, [[1191, 41.05], [1220, 42.7], [1235, 42.7]]]]) {
      slope(rect(x0, t[0][0], x1, t[t.length - 1][0]), [0, 1], t, C.concrete, STALLS, { a: Math.PI / 2 });
      for (let i = 0; i + 1 < t.length; i++) for (let z = t[i][0]; z < t[i + 1][0] - .1; z += 6) { const z1 = Math.min(z + 6, t[i + 1][0]), y = at(t, (z + z1) / 2); solid(rect(x0, z, x1, z1), y, y - 1); }
    }
    quad([129.5, 41.05, 1181.5], [147, 41.05, 1181.5], [147, 43.9, 1181.5], [129.5, 43.9, 1181.5], C.concrete);
    quad([165.6, 41.05, 1191], [147, 41.05, 1191], [147, 43.9, 1191], [165.6, 43.9, 1191], C.concrete);
    wall([[147, 1235], [147, 1158]], 41, 44.6, C.concrete); wall([[147, 1158], [147, 1235]], 41, 44.6, C.concrete);
    // railings round the top, inside faces
    const R = [[132.5, 1131], [253, 1131], [253, 1167.5], [165.6, 1167.5], [165.6, 1235], [129.5, 1235], [129.5, 1158], [132.5, 1158]];
    for (let i = 0; i < R.length; i++) {
      const p = R[i], q = R[(i + 1) % R.length], top = p[0] === 165.6 || p[0] === 129.5 ? 44.9 : RAIL, l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l;
      wall([[q[0] - nx * .25, q[1] - nz * .25], [p[0] - nx * .25, p[1] - nz * .25]], 41, top, C.concrete);
      quad([p[0], top, p[1]], [p[0] - nx * .25, top, p[1] - nz * .25], [q[0] - nx * .25, top, q[1] - nz * .25], [q[0], top, q[1]], C.concrete);
      collide.addBox((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.max(Math.abs(q[0] - p[0]) / 2, .2), Math.max(Math.abs(q[1] - p[1]) / 2, .2), 0, { top, bottom: 41, id: `dt_georgia_aquarium:rail${i}`, walkable: false });
    }
    wall([[253, 1131], [253, 1147]], foot, RAIL, C.concrete, DECK, deck);
    wall([[253, 1167.5], [165.6, 1167.5]], 33.6, RAIL, C.concrete, DECK, deck);
    wall([[165.6, 1167.5], [165.6, 1235]], 33.6, 44.9, C.concrete, DECK, deck);
    wall([[129.5, 1203], [129.5, 1158]], 29.4, 44.9, C.concrete, DECK, deck);
    // Ivan Allen: block wall with round medallions, dark louvres, the sea picture; navy portal with the car entry
    for (const [x0, x1] of [[132.5, 168], [180, 253]]) {
      wall([[x0, 1131], [x1, 1131]], foot, 24.9, C.concrete, BLOCK, { pw: 2.4, ph: .6, out: .5 });
      cap(rect(x0, 1130.5, x1, 1131), 24.9, C.concrete);
      wall([[x0, 1131], [x1, 1131]], 24.9, 27.6, C.block, LOUVRE, { pw: 3.9, ph: .22 });
      for (let x = x0 + 4; x < x1 - 2; x += 6.6) {   // medallions: white rim, coloured relief (E: a plain shell colour each)
        const y = Math.max(H(x, 1130) + 1.5, 23.6); if (y > 24.6) continue;
        const R2 = Array.from({ length: 14 }, (_, i) => [x - .62 * Math.cos(i * .4488), y + .62 * Math.sin(i * .4488), 1130.34]);
        for (const [r, z, c] of [[1, 0, C.white], [.8, -.04, ['#b98a55', '#8f6f5a', '#c9b07c', '#6f8a86'][Math.round(x) % 4]]]) for (let i = 0; i < 14; i++) { const a = R2[i], b = R2[(i + 1) % 14], m = (p) => [x + (p[0] - x) * r, y + (p[1] - y) * r, p[2] + z]; tri([x, y, 1130.34 + z], m(a), m(b), c, PLAIN, [0, 0], [0, 0], [0, 0], 1, 1); }
      }
    }
    wall([[132.5, 1131], [239, 1131]], 27.6, 43.7, '#33566b', SEA, { out: .25, v0: 27.6 });
    wall([[239, 1131], [253, 1131]], 27.6, 43.7, C.pale, PANEL, { pw: 3.5, ph: 2.7, out: .25 });
    quad([132.5, 27.6, 1131], [253, 27.6, 1131], [253, 27.6, 1130.75], [132.5, 27.6, 1130.75], C.dark);
    quad([253, 43.7, 1131], [132.5, 43.7, 1131], [132.5, 43.7, 1130.75], [253, 43.7, 1130.75], C.pale);
    for (const [str, y, s0] of [['GEORGIA', 37.2, 1], ['AQUARIUM', 34.6, .3]]) text(str, 1.5, 1.2, 1.65, (s, h) => [252.4 - s0 - s, y + h, 1130.68], '#243f7a', PLAIN);
    // the portal: 6 m deep, a dark red lane, yellow lines
    const y0 = Math.min(H(168, 1131), H(180, 1131)), lane = (x) => lerp(H(168, 1132), H(180, 1132), (x - 168) / 12) + .06;
    wall([[168, 1137], [180, 1137]], y0 - 1, 27.6, C.dark, GLASS, { pw: 3, ph: 4 });
    wall([[168, 1130.4], [168, 1137]], y0 - 1, 27.6, '#10225a', PANEL, PN); wall([[180, 1137], [180, 1130.4]], y0 - 1, 27.6, '#10225a', PANEL, PN);
    wall([[166.5, 1130.4], [168, 1130.4]], y0 - 1, 27.6, '#10225a', PANEL, PN); wall([[180, 1130.4], [183.5, 1130.4]], y0 - 1, 27.6, '#10225a', PANEL, PN);
    cap(rect(168, 1130.75, 180, 1137), 27.5, '#2a2c34', SOFFIT, { up: false });
    cap(rect(168, 1130.6, 180, 1137), lane, '#7a2626'); for (const x of [171, 174, 177]) cap(rect(x - .08, 1130.6, x + .08, 1137), (a, b) => lane(a) + .03, '#e0b030');
    text('PARKING', .62, .5, .7, (s, h) => [177 - s, 26.4 + h, 1130.6], C.white); quad([180, 25.9, 1130.65], [168, 25.9, 1130.65], [168, 27.6, 1130.65], [180, 27.6, 1130.65], '#10225a');
    // stair and lift towers
    for (const [a, b, c, d, y] of [[123, 1131, 132.5, 1151, 47.7], [123, 1151, 130.5, 1158, 45.7], [248.7, 1147, 256, 1158, 47.5], [248.7, 1158, 253.4, 1167.5, 47.8]]) {
      const Q = rect(a, c === 253.4 ? b : b, c, d); wall(ring(Q), (x, z) => Math.min(foot(x, z), 40), y, '#b9b6b0', BLOCK, { pw: 3, ph: 3 }); cap(Q, y, C.roof); solid(Q, y, 12);
    }
    for (let k = 0; k < 4; k++) quad([122.94, 29 + k * 4.4, 1140.5], [122.94, 29 + k * 4.4, 1138.5], [122.94, 31 + k * 4.4, 1138.5], [122.94, 31 + k * 4.4, 1140.5], C.dark, GLASS, { pw: 1, ph: 1 });
    solid([[132.5, 1131], [168, 1131], [168, 1137], [180, 1137], [180, 1131], [253, 1131], [253, 1167.5], [165.6, 1167.5], [132.5, 1167.5]], TOP, 12);
    solid(rect(168, 1130.5, 180, 1137.2), 43, 27.6); solid(rect(129.5, 1158, 165.6, 1211), 40.9, 12); solid(rect(134, 1211, 165.6, 1235), 40.9, 12);
    // lamps on the top level
    const lamp = (x, z) => { const y = TOP; for (const [w, d, a, b, c] of [[.09, .09, y, y + 6.5, '#2a2c30'], [.22, .9, y + 6.4, y + 6.6, '#2a2c30']]) box(rect(x - w, z - d, x + w, z + d), a, b, c); cap(rect(x - .2, z - .85, x + .2, z + .85), y + 6.38, '#fff0d0', GLOW, { up: false }); };
    for (let x = 164; x < 248; x += 14.8) lamp(x, 1146); for (const z of [1139, 1152, 1172, 1191, 1212]) lamp(145.2, z);
  }
  await breathe();

  // ================================================================== Luckie Street, north to south
  {
    // glass bays under a lavender louvre roof on white struts
    wall([[128.6, 1212], [128.6, 1158]], foot, 29.4, '#26344e', GLASS, { pw: 3, ph: 3.6, v0: 25 });
    quad([122.6, 29.1, 1212], [129.5, 29.7, 1212], [129.5, 29.7, 1160], [122.6, 29.1, 1160], C.lavender, SEAM, { pw: .5, t: [[0, 0], [0, 7], [52, 7], [52, 0]] });
    quad([129.5, 29.6, 1212], [122.6, 29, 1212], [122.6, 29, 1160], [129.5, 29.6, 1160], '#55517c');
    quad([122.6, 29, 1212], [122.6, 29.1, 1212], [122.6, 29.1, 1160], [122.6, 29, 1160], C.lavender);
    for (let z = 1162; z < 1212; z += 6) { quad([123.2, 29, z + .08], [123.2, 29, z - .08], [128.5, 27, z - .08], [128.5, 27, z + .08], C.white); quad([123.2, 29, z - .08], [123.2, 29, z + .08], [128.5, 27, z + .08], [128.5, 27, z - .08], C.white); }
    // car entry: a dark cave 8 m deep, white canopy, gates and yellow bollards; over it the pale reef picture
    wall([[126, 1235], [126, 1203]], 29.6, 44.9, '#a9c4c4', REEF, { v0: 29.6 });
    wall([[126, 1203], [129.5, 1203]], 29.6, 44.9, C.concrete); cap(rect(126, 1203, 129.5, 1235), 44.9, C.concrete);
    cap(rect(126, 1203, 134, 1235), 29.6, '#3a3c42', SOFFIT, { up: false });
    wall([[134, 1229], [134, 1212]], foot, 29.6, '#17191d', DECK, { pw: 6, ph: 3.2 }); wall([[126, 1212], [134, 1212]], foot, 29.6, C.concrete, BLOCK, { pw: 2, ph: 1 });
    wall([[126, 1212], [126, 1203]], foot, 29.6, C.concrete, BLOCK, { pw: 2, ph: 1 }); solid(rect(126, 1203, 129.6, 1212), 44.9, 12);
    wall([[134, 1229], [126.4, 1229]], foot, 29.6, C.pale, GLASS, { pw: 1.5, ph: 1.5 }); wall([[126.4, 1235], [126.4, 1229]], foot, 28.6, C.white, DOORS, { pw: 1.5, ph: 2.6, v0: H(125, 1232) });
    solid(rect(126.4, 1229, 134, 1235), 44.9, 12); solid(rect(126, 1212, 134, 1229), 44.9, 29.4);
    quad([124.6, 28.4, 1229], [126.2, 28.7, 1229], [126.2, 28.7, 1212], [124.6, 28.4, 1212], C.white); quad([126.2, 28.6, 1229], [124.6, 28.3, 1229], [124.6, 28.3, 1212], [126.2, 28.6, 1212], C.white);
    const g = H(125, 1222);
    box(rect(125.6, 1213, 126.1, 1228), g + 3, g + 3.6, '#24262a'); for (const z of [1216.5, 1220.5, 1224.5]) quad([125.55, g + 3.15, z + .9], [125.55, g + 3.15, z - .9], [125.55, g + 3.45, z - .9], [125.55, g + 3.45, z + .9], z === 1216.5 ? '#ff5040' : '#48e070', GLOW);
    for (const z of [1213.2, 1214.4, 1218.2, 1218.9, 1222.4, 1223.1, 1226.6, 1227.8]) { const R = drum(124.8, z, .11, H(124.8, z) - .2, H(124.8, z) + 1.1, 6, '#e8b81c', PLAIN); cap(R, H(124.8, z) + 1.1, '#e8b81c'); collide.addCircle(124.8, z, .14, { top: g + 1.2, bottom: g - 1, id: `dt_georgia_aquarium:b${z}`, walkable: false }); }
    // the blind stone wall with eight steel doors
    const ST = [[122.95, 1247.4], [125.9, 1235]];
    wall(ST, foot, 46.6, C.stone, BLOCK, { pw: 1.2, ph: .8 }); cap([[122.95, 1247.4], [125.9, 1235], [129.5, 1235], [129.5, 1247.4]], 46.6, C.stone); wall([[125.9, 1235], [129.5, 1235]], 29, 46.6, C.stone, BLOCK, { pw: 1.2, ph: .8 });
    { const d = [(125.9 - 122.95) / 12.75, -12.4 / 12.75], p = (s) => [122.95 + d[0] * s, 1247.4 + d[1] * s], y = H(123, 1241); for (let i = 0; i < 4; i++) wall([p(2 + i * 2.5), p(4.1 + i * 2.5)], y - .3, y + 2.35, '#aab2b0', DOORS, { pw: 1.05, ph: 9, out: .06, v0: y }); }
    // violet panels over rough concrete with portholes; then the glass bow
    wall([[122.8, 1271.8], [122.9, 1247.4]], foot, 29, '#77726c', BLOCK, { pw: 2.4, ph: 4, out: .12 }); cap([[122.68, 1271.8], [122.78, 1247.4], [122.95, 1247.4], [122.95, 1271.8]], 29, '#77726c');
    wall([[122.8, 1271.8], [122.95, 1247.4]], 29, 47.2, C.violet, PANEL, { pw: 1.55, ph: 2.6 });
    const BOW = curve([[139, 1297.2], [131, 1287.6], [126.6, 1282.2], [124.4, 1278.6], [123.3, 1275.4], [122.8, 1271.8]], 1.6), low = (x, z) => (z > 1284.5 ? 39 : 42.2);
    wall(BOW, foot, 28.2, '#77726c', BLOCK, { pw: 2.4, ph: 4 });
    wall(BOW, 28.2, low, '#7fa3ad', GLASS, { pw: 1.7, ph: 2.6, v0: 28.2 });
    const VB = BOW.filter((p) => p[1] < 1284.4); wall([[169, 1284.4], [130, 1284.4], VB[0].slice(0, 2)], 38.8, 46.7, '#2d4a8c', PANEL, { pw: 2.4, ph: 2.6 }); wall(VB, 42.2, 46.9, C.violet, PANEL, { pw: 1.55, ph: 2.6 });
    const porthole = (p, n, y, r) => { const t = [n[1], -n[0]], e = (q, i, o) => [p[0] + n[0] * o + t[0] * q * Math.cos(i * .5236), y + q * Math.sin(i * .5236), p[1] + n[1] * o + t[1] * q * Math.cos(i * .5236)]; for (let i = 0; i < 12; i++) { quad(e(r * .8, i, .2), e(r, i, .2), e(r, i + 1, .2), e(r * .8, i + 1, .2), C.white); tri([p[0] + n[0] * .18, y, p[1] + n[1] * .18], e(r * .82, i, .18), e(r * .82, i + 1, .18), '#1c2c3a', PORT, [0, 0], [1, 0], [1, 0], 1, 1); } };
    for (const [z, h, r] of [[1249.6, 1.7, .62], [1251.6, 2.4, .42], [1253.1, 1.35, .3], [1256.2, 2.2, .32], [1261, 2, .68], [1262.9, 2.4, .46], [1264.4, .5, .6], [1267.2, 1.9, .32], [1269.4, .8, .5]]) porthole([122.8, z], [-1, 0], H(122, z) + h + .1, r);
    for (const [i, h, r] of [[16, 1.2, .55], [14, 2.1, .4], [11, 1.4, .6]]) { const p = BOW[Math.min(i, BOW.length - 2)]; porthole(p, [p[2], p[3]], H(p[0], p[1]) + h, r); }
    // the long wall behind the trees: navy panels on dark block, to the roll-up door corner
    const SWL = [[183.2, 1343.3], [180, 1333.7], [169.8, 1333.6], [139, 1297.2]], edge = (x, z) => at([[1285, 39.3], [1333, 35.5]], z);
    wall(SWL, foot, 27.6, '#5c5d61', BLOCK, { pw: .8, ph: .4 }); wall(SWL, 27.6, (x, z) => (z > 1340 ? 35.4 : edge(x, z)), C.navy, PANEL, { pw: 2.6, ph: 1.3 });
  }
  await breathe();

  // ================================================================== roofs west of the hull (lidar)
  const unit = (x, z, hw, hd, y0, y1, yaw = 0, c = '#d6d4cc') => box(turned(x, z, hw, hd, yaw), y0, y1, c, LOUVRE, { pw: 99, ph: .4, lid: '#dddbd4' });
  {
    // back of house with its plant and four big fans
    cap(rect(165.6, 1167.5, 214.5, 1230.6), 33.8, C.roof); solid(rect(165.6, 1167.5, 214.5, 1230.6), 33.8, 12);
    box(rect(191, 1174, 207.5, 1181), 33.8, 40.1, '#8f9294', LOUVRE, { pw: 4, ph: .5 });
    for (let i = 0; i < 4; i++) { const x = 193.4 + i * 3.9, R = drum(x, 1177.4, 1.65, 40.1, 40.8, 14, '#c9ccce', PLAIN); cap(R, 40.5, '#24272b'); for (let b = 0; b < 6; b++) { const a = b * 1.0472; tri([x, 40.62, 1177.4], [x + 1.5 * Math.cos(a), 40.62, 1177.4 + 1.5 * Math.sin(a)], [x + 1.5 * Math.cos(a - .45), 40.62, 1177.4 + 1.5 * Math.sin(a - .45)], '#b9bcc0', PLAIN, [0, 0], [0, 0], [0, 0], 1, 1); } }
    box(rect(180.5, 1175.5, 190, 1183.5), 33.8, 37.8, '#c9c9c6', PANEL, PN); solid(rect(180.5, 1174, 207.5, 1183.5), 40, 33);
    for (const u of [[169.5, 1169.8, 4, 2.2, 36.9], [174.5, 1187, 3.6, 2.2, 35.7], [171, 1196, 1.8, 4.6, 35.6], [177.8, 1196.5, 2, 5.6, 36.4], [170.5, 1210.5, 1.6, 3, 34.9], [177.8, 1213.5, 1.9, 5.6, 36.4], [176, 1226, 3.4, 1.8, 35.7], [168, 1229, 2, 2.4, 35.9]]) unit(u[0], u[1], u[2], u[3], 33.8, u[4]);
    for (const [a, b, c, d] of [[180, 1189, 187, 1190], [194, 1197.5, 212, 1199], [200, 1185.4, 213, 1186.8], [204, 1210, 205.6, 1228]]) box(rect(a, b, c, d), 34, 35.4, '#b9bcbf');
    let a = [187, 1189.5]; for (const b of [[190.5, 1193.5], [194.5, 1198]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); box(turned((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, l / 2, .6, Math.atan2(b[1] - a[1], b[0] - a[0])), 34, 35.4, '#b9bcbf'); a = b; }

    // Dolphin wing: flat white roof, light blue flank to the east, navy to the south
    const DW = [[129.5, 1235], [157, 1235], [157, 1249.5], [165.5, 1249.5], [169, 1284.4], [130, 1284.4], [126.6, 1282.2], [124.4, 1278.6], [123.3, 1275.4], [122.95, 1271.8], [122.95, 1247.4], [129.5, 1247.4]];
    cap(DW, (x, z) => lerp(47.4, 46.6, (z - 1237) / 47), C.roof); solid(DW, 47, 12);
    wall([[157, 1235], [157, 1249.5], [165.5, 1249.5]], 41, 47.3, C.pale, PANEL, PN); wall([[129.5, 1235], [157, 1235]], 41, 47.5, C.pale, PANEL, PN);
    wall([[165.5, 1249.5], [169, 1284.4]], 38, 47, '#8ba4cc', PANEL, { pw: 2.4, ph: 2.6 });
    cap(rect(157, 1235, 165.6, 1249.5), 41.9, C.roof); solid(rect(157, 1235, 165.6, 1249.5), 41.9, 12); box(rect(158.5, 1240, 163.5, 1247.5), 41.9, 46.2, '#c9c9c6', LOUVRE, { pw: 9, ph: .5 });
    { const R = drum(161, 1243.7, 1.8, 46.2, 46.8, 14, '#c9ccce', PLAIN); cap(R, 46.5, '#24272b'); }
    box(rect(141.5, 1277.5, 151, 1283.8), 46.4, 47.2, C.white);
    // the wedge with three stepped skylights
    const WG = [[129.8, 1284.4], [169, 1284.4], [170, 1285], [178, 1322], [180, 1333.7], [169.8, 1333.6], [139, 1297.2]], ws = [[1284, 39.4], [1334, 35.4]];
    slope(WG, [0, 1], ws, C.seam, SEAM, { pw: .45 }); for (let z = 1284; z < 1334; z += 8) { const S = slab(WG, [0, 1], z, Math.min(z + 8, 1334)); if (S.length) solid(S, at(ws, z + 4), 12); }
    for (const [a, b, c, d] of [[149, 1292.5, 158, 1302], [155.3, 1302, 164.5, 1311.5], [161.5, 1311.5, 167.5, 1321]]) sky(rect(a, b, c, d), (x, z) => at(ws, z) + .55, 1.1);
  }
  // a skylight: white curb, dark glass with pale bars
  function sky(R, y, pitch, rot = 0) { R = orient(R); wall(ring(R), (x, z) => y(x, z) - 2.4, y, C.pale); cap(R, y, '#2d4046', SKYL, { pw: pitch, ph: pitch * 1.5, a: rot }); }
  await breathe();
  {
    // middle wing: standing seams, the name up the roof, beside it a plain fish where the real one has its sign
    const MW = [[165.6, 1230.6], [212.5, 1230.6], [212.5, 1341], [183.2, 1343.3], [180, 1333.7], [178, 1322], [170, 1285], [165.6, 1250]];
    const ms = [[1230, 39.3], [1246, 39.6], [1267, 39], [1281, 38.5], [1288, 38.1], [1302, 37.1], [1316, 36], [1330, 34.5], [1344, 33]], my = (z) => at(ms, z);
    slope(MW, [0, 1], ms, C.seam, SEAM, { pw: .45 });
    for (let z = 1230; z < 1342; z += 8) { const S = slab(MW, [0, 1], z, z + 8); if (S.length) solid(S, my(z + 4), 12); }
    wall([[165.6, 1230.6], [212.5, 1230.6]], 33.5, 39.3, C.pale, PANEL, PN); wall([[212.5, 1230.6], ...ms.slice(1, -1).map((m) => [212.5, m[0]]), [212.5, 1341]], 29, (x, z) => my(z), C.pale, PANEL, PN);
    sky(rect(184.7, 1237.2, 199, 1256), (x, z) => lerp(42.1, 40.05, (z - 1237.2) / 18.8), 2.4);
    text('GEORGIA AQUARIUM', 4, 3.6, 5.95, (s, h) => [205 - h, my(1331.2 - s) + .3, 1331.2 - s], C.sign, PLAIN, .2);
    fish(54, (s, h) => [184.5 - h * .95, my(1292 - s) + .3, 1292 - s], C.sign, PLAIN);
    // rotunda: a tilted disc of glass on a pale drum, high in the north
    const ry = (x, z) => 43.5 - .17 * (x - 223) - .21 * (z - 1252), R = drum(223, 1252, 8.3, 33, ry, 36, C.white, PLAIN); cap(R, ry, '#86a4ae', SKYL, { pw: 1.65, ph: 1.65 });
    solid(R, 43.5, 12);
    // between the wings
    cap([[212.5, 1216.5], [218, 1216.5], [230, 1242], [216, 1262], [214.4, 1284], [214.6, 1300], [219.5, 1313], [224, 1322], [212.5, 1327]], 33.75, C.roof); cap([[212.5, 1327], [224, 1322], [237, 1340.5], [212.5, 1341.4]], 30, C.roof);
    solid([[212.5, 1216.5], [218, 1216.5], [230, 1242], [224, 1322], [212.5, 1327]], 33.75, 12); solid([[212.5, 1327], [224, 1322], [237, 1340.5], [212.5, 1341.4]], 30, 12);
    unit(216, 1228.5, 2.4, 2, 33.8, 35.8, -.3); unit(218, 1237, 3, 1.8, 33.8, 35.6, -.4); unit(216.5, 1316, 2.4, 2.4, 33.7, 36.4); unit(221.5, 1333, 2, 2.4, 30, 33, -.3);
  }
  await breathe();

  // ================================================================== the hull (lidar, heights of its edge along the way)
  {
    // port side, prow to stern: solid, with a broad cap that narrows northward [x, z, top, cap width]
    const PO = [[269.4, 1350.3, 45.3, 3.2], [262, 1349.2, 45.2, 3.4], [251, 1347, 45.2, 3.6], [244, 1342.8, 45.2, 3.5], [238.7, 1339, 45.1, 3.4], [232, 1332, 44.9, 3], [226, 1325.6, 44.7, 2.5], [221.2, 1317, 44.2, 2.1], [218, 1310, 43.9, 1.8], [215.6, 1301, 43.5, 1.5], [214.4, 1294, 43.2, 1.4], [214.5, 1286, 42.8, 1.2]];
    const L = curve(PO, 99), top = PO.map((p) => p[2]);
    wall(L, 29, top, C.hull, WASH, { pw: 3.2, ph: 1.6, out: -1.1, outHi: 0 });   // flares out toward the top
    const inn = L.map((p, i) => [p[0] - p[2] * PO[i][3], p[1] - p[3] * PO[i][3]]);
    for (let i = 0; i < L.length - 1; i++) quad([L[i][0], top[i], L[i][1]], [inn[i][0], top[i] - .25, inn[i][1]], [inn[i + 1][0], top[i + 1] - .25, inn[i + 1][1]], [L[i + 1][0], top[i + 1], L[i + 1][1]], '#4a5487', SEAM, { pw: .5 });
    wall(inn.slice().reverse(), 37.9, top.map((y) => y - .25).reverse(), C.pale);
    // starboard, stern to prow: a thin high wall, glass in level strips toward the bow, the fish sign at the tip
    const SB = curve([[230.5, 1248, 0], [235.4, 1256.8], [241, 1267.4], [248, 1281.6], [255, 1295], [261, 1306.6], [264.6, 1313.4], [268, 1318.6], [270.4, 1324], [272, 1329.5], [273.2, 1335], [273.8, 1341], [274, 1347.3]], 1.5);
    const sh = [[1248, 42], [1257, 42], [1269, 42.6], [1283, 43.3], [1296, 44], [1306, 44.5], [1313, 45.4], [1318, 46], [1325, 46.5], [1332, 46.8], [1340, 47.2], [1348, 47.4]], sy = (x, z) => at(sh, z), z0 = 1306, z1 = 1337.5;
    const part = (a, b) => SB.filter((p) => p[1] >= a && p[1] <= b), cut = (a, b) => { const r = []; for (let i = 0; i < SB.length - 1; i++) { const p = SB[i], q = SB[i + 1]; if (q[1] > a && p[1] < b) { const f = (z) => p.map((v, j) => lerp(v, q[j], (z - p[1]) / (q[1] - p[1]))); if (!r.length) r.push(p[1] < a ? f(a) : p); r.push(q[1] > b ? f(b) : q); } } return r; };
    wall(cut(1248, z0), 33, sy, C.hull, WASH, { pw: 3.2, ph: 1.6 }); wall(cut(z1, 1347.3), 31, sy, C.hull, WASH, { pw: 3.2, ph: 1.9 });
    wall(cut(z0, z1), 31, 37.6, C.hull, WASH, { pw: 3.2, ph: 1.6 }); wall(cut(z0, z1), 37.6, (x, z) => sy(x, z) - .35, '#4d6ba6', GLASS, { pw: 2.7, ph: 1.15, v0: 37.6 }); wall(cut(z0, z1), (x, z) => sy(x, z) - .35, sy, C.hull);
    wall(SB.slice().reverse(), 37.9, (x, z) => sy(x, z), C.pale, PLAIN, { out: .35 }); for (let i = 0; i < SB.length - 1; i++) { const p = SB[i], q = SB[i + 1], a = sy(0, p[1]), b = sy(0, q[1]); quad([p[0], a, p[1]], [q[0], b, q[1]], [q[0] - q[2] * .35, b, q[1] - q[3] * .35], [p[0] - p[2] * .35, a, p[1] - p[3] * .35], '#4a5487'); }
    // the raked stem: a pale edge that leans out over the bow
    const e0 = (y) => 1347.3 + (y - 31) * .12;
    quad([274, 31, 1347.3], [274, 31, 1346.4], [274.05, 47.5, 1347.2], [274.05, 47.5, e0(47.5) + .2], C.trim); quad([274.06, 31, e0(31)], [274.06, 31, 1346.3], [274.12, 47.5, 1347.4], [274.12, 47.5, e0(47.5) + .2], C.trim);
    quad([269.4, 31, 1350.3], [272, 31, 1348.6], [272, 46.5, 1349.1], [269.4, 45.3, 1350.3], C.hull, WASH, { pw: 3, ph: 1.6, t: [[0, 31], [3, 31], [3, 46.5], [0, 45]] }); quad([272, 31, 1348.6], [274, 31, 1347.3], [274.05, 47.5, e0(47.5) + .2], [272, 46.5, 1349.1], C.trim);
    { const q = part(1337.5, 1347.5), p = q[0], r = q[q.length - 1], l = Math.hypot(r[0] - p[0], r[1] - p[1]), d = [(r[0] - p[0]) / l, (r[1] - p[1]) / l]; fish(5.2, (s, h) => [p[0] + d[0] * (4.6 - s) + .35, 44.4 + h, p[1] + d[1] * (4.6 - s)], '#86aef0'); }
    // mast: a flat silver blade, leaning south over the bow (photographs from east and west agree)
    { const m = (y) => [272.2 + (y - 42.6) * .03, 1344 + (y - 42.6) * .37 * .9], b = m(42.6), t = m(54.6), w = .5, v = .42; const R0 = [[b[0] - v, b[1] - w], [b[0] + v, b[1] - w], [b[0] + v, b[1] + w], [b[0] - v, b[1] + w]], R1 = [[t[0] - v, t[1] - w, 53.7], [t[0] + v, t[1] - w, 53.7], [t[0] + v, t[1] + w, 54.6], [t[0] - v, t[1] + w, 54.6]];
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad([R0[j][0], 42.6, R0[j][1]], [R0[i][0], 42.6, R0[i][1]], [R1[i][0], R1[i][2], R1[i][1]], [R1[j][0], R1[j][2], R1[j][1]], C.silver); } quad(...[0, 3, 2, 1].map((i) => [R1[i][0], R1[i][2], R1[i][1]]), C.silver); }
    // decks: sunken with rows of air units, then a flat one toward the bow
    const aft = [[228.5, 1246], [235.4, 1256.8], [241, 1267.4], [248, 1281.6], [255, 1295], [258.6, 1306.3], [226.2, 1320.8], [219.3, 1309], [215.8, 1294], [215.4, 1284], [217, 1258]], fore = [[258.6, 1306.3], [264.6, 1313.4], [270.2, 1324], [273, 1335], [273.4, 1346], [262, 1346.2], [252, 1344], [241.5, 1336.5], [228, 1323.4], [226.2, 1320.8]];
    cap(aft, 38, C.roof); cap(fore, 42.6, C.roof); solid(aft, 38, 12); solid(fore, 42.6, 12); wall([[258.6, 1306.3], [226.2, 1320.8]].reverse(), 38, 42.6, C.pale, PANEL, PN);
    for (const u of [[221.5, 1269, 1.9, 5, 40.4], [234.5, 1265, 2.6, 5.6, 41.4], [242.5, 1280, 1.9, 5.4, 40.7], [234, 1284, 2, 5.6, 41.3], [227.5, 1287.5, 2.2, 4.2, 39.6], [239.5, 1295.5, 1.9, 5.6, 40], [246.5, 1293, 2.3, 5.8, 41.4], [232.5, 1298.5, 2.4, 5.6, 40.7], [224.5, 1302.5, 2, 5.4, 40.2], [229.6, 1312, 2, 5, 40.9], [252, 1303, 1.6, 3.8, 40]]) unit(u[0], u[1], u[2], u[3], 38, u[4], -.4);
    unit(226.5, 1277, 6, 2.2, 38, 41.6, -.4); unit(242.5, 1307.2, 4.4, 1.6, 38, 39.5, -.4); unit(252, 1318, 4.6, 1.3, 42.6, 44, -.4); unit(254, 1325, 2, 3, 42.6, 44);
  }
  await breathe();

  // ================================================================== the east hall (lidar)
  const hn = [.394, .919], hs = [[1200, 41.9], [1231, 41.2], [1249, 40.3], [1264, 39], [1282, 37.4], [1296, 34.6], [1305, 32.9], [1320, 32.5]], hy = (x, z) => at(hs, x * hn[0] + z * hn[1]);
  {
    const EF = [[214.5, 1167.5], [253, 1167.5], [265, 1194.5], [217.5, 1216.5]], ES = [[217.5, 1216.5], [265, 1194.5], [270.5, 1210], [278, 1236], [281, 1252], [283.5, 1273], [284.3, 1303.5], [264.6, 1312.4], [255, 1295], [241, 1267.4], [230, 1246]];
    const EL = [[253, 1167.5], [269.5, 1167.5], [275, 1177], [283, 1197], [283.5, 1256], [281, 1252], [278, 1236], [270.5, 1210], [265, 1194.5]];
    cap(EF, 39.2, C.roof); solid(EF, 39.2, 12); wall([[214.5, 1216], [214.5, 1167.5], [253, 1167.5], [265, 1194.5]], 33, 39.2, C.pale, PANEL, PN);
    wall([[217.5, 1216.5], [265, 1194.5]], 39, 41.9, C.pale); slope(ES, hn, hs, C.seam, SEAM, { pw: .45, a: -.404 });
    for (let t = 1200; t < 1318; t += 9) { const S = slab(ES, hn, t, t + 9); if (S.length) solid(S, at(hs, t + 4.5), 12); }
    const ee = [[265, 1194.5], [270.5, 1210], [278, 1236], [281, 1252], [282.4, 1264], [283.5, 1273], [283.8, 1283], [284.1, 1293], [284.3, 1303.5]];
    wall(ee, (x, z) => (z > 1250 ? 23 : 35.8), hy, C.pale, PANEL, PN); wall([[230, 1246], [217.5, 1216.5]], 33, hy, C.pale, PANEL, PN);
    wall([[284.3, 1303.5], [264.6, 1312.4]], 31, (x, z) => hy(x, z), C.white, PANEL, PN);
    cap(EL, 36, C.roof); solid(EL, 36, 12); wall([[253, 1167.5], [269.5, 1167.5], [275, 1177], [283, 1197], [283.4, 1254]], foot, 36, C.pale, PANEL, { pw: 3.6, ph: 1.5 });
    const rot = (x, z, a, b) => [x + a * .919 + b * .394, z - a * .394 + b * .919], sk = (x, z, a, b) => [rot(x, z, -a, -b), rot(x, z, a, -b), rot(x, z, a, b), rot(x, z, -a, b)];
    sky(sk(254.5, 1238.5, 10.2, 7.4), (x, z) => hy(x, z) + 1.5, 2.6, -.404); sky(sk(266, 1282.5, 9.6, 12), (x, z) => hy(x, z) + .7, 2.2, -.404);
    // foot of the wall under a navy eave, with the group doors and three barrel canopies over the service strip
    wall([[269.5, 1167.4], [286.6, 1196.3], [286.6, 1297]], foot, 23.6, C.pale, BLOCK, { pw: 1.6, ph: .8 }); solid([[269.5, 1167.4], [286.6, 1196.3], [286.6, 1297], [283, 1297], [283, 1197]], 23.6, 12);
    const eave = [[270, 1172.5], [283.2, 1196], [283.2, 1292]], eo = [[272.4, 1169.4], [288.4, 1195.4], [288.4, 1292]];
    for (let i = 0; i < 2; i++) { const [a, b, c, d] = [eave[i], eave[i + 1], eo[i], eo[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); quad([a[0], 24.3, a[1]], [b[0], 24.3, b[1]], [d[0], 23, d[1]], [c[0], 23, c[1]], C.eave, SEAM, { pw: .5, t: [[0, 0], [l, 0], [l, 5], [0, 5]] }); quad([c[0], 22.9, c[1]], [d[0], 22.9, d[1]], [b[0], 23.4, b[1]], [a[0], 23.4, a[1]], '#2a2e48'); }
    wall(eo, 22.8, 23.05, C.eave);
    for (const [z0, z1] of [[1251.5, 1258], [1281, 1288.5]]) wall([[286.6, z0], [286.6, z1]], 19.6, 22.4, C.white, DOORS, { pw: 1.1, ph: 2.2, out: .06, v0: 19.7 });
    for (const [x0, z0, x1, z1] of [[296.8, 1240.8, 305.1, 1244.4], [288, 1249.8, 295.7, 1259.7], [288, 1279, 295.7, 1290.5]]) {
      const n = 8, p = (i) => [lerp(x0, x1, i / n), 22.5 + 1.45 * Math.sin(Math.PI * i / n)];
      for (let i = 0; i < n; i++) { const a = p(i), b = p(i + 1); quad([a[0], a[1], z0], [a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0], C.eave, SEAM, { pw: .5, t: [[0, 0], [z1 - z0, 0], [z1 - z0, 1], [0, 1]] }); quad([b[0], b[1] - .08, z0], [b[0], b[1] - .08, z1], [a[0], a[1] - .08, z1], [a[0], a[1] - .08, z0], '#8a8fa6');
        for (const [z, s] of [[z0, 1], [z1, -1]]) { const f = [[a[0], a[1] - .3, z], [b[0], b[1] - .3, z], [b[0], b[1], z], [a[0], a[1], z]]; quad(...(s > 0 ? f.reverse() : f), C.silver); } }
      for (const x of [x0 + .2, x1 - .2]) for (const z of [z0 + .3, z1 - .3]) { drum(x, z, .1, H(x, z) - .3, 22.6, 6, C.silver, PLAIN); collide.addCircle(x, z, .14, { top: 22.6, bottom: H(x, z) - 1, id: `dt_georgia_aquarium:p${x}${z}`, walkable: false }); }
    }
  }
  await breathe();

  // ================================================================== the front of 2020
  // B: the foot of the blue band in plan, from its sharp end over the Baker St corner (s = 0) round to the north.
  const B = curve([[299.8, 1355.4], [301.2, 1353.9], [303, 1351.2], [305, 1347], [306.6, 1341.5], [307.5, 1335], [307.6, 1329], [307, 1322.5], [305.4, 1316.5], [302.8, 1310.5], [299.2, 1305], [294.8, 1300.2], [290, 1296.7], [286, 1294.6]].reverse(), 1.15);
  // outward must be east: the line runs north to south, so s counts from the north end; q = metres from the sharp end
  const LB = B[B.length - 1][4], q = (p) => LB - p[4], TR = 19.8;
  const sOf = (x, z) => { let d = 1e9, s = 0; for (const p of B) { const e = Math.hypot(p[0] - x, p[1] - z); if (e < d) { d = e; s = q(p); } } return s; };
  const tab = (L) => L.map(([x, z, y]) => [sOf(x, z), y]).sort((a, b) => a[0] - b[0]);
  const yTop = tab([[299.8, 1355.4, 34], [304.5, 1348.1, 33.9], [307.6, 1329, 33.3], [305, 1315.5, 32.9], [299.2, 1305, 32.3], [290, 1296.7, 31.8]]);
  const arch = tab([[301.5, 1353.4, 27.7], [303, 1351.3, 28.6], [304.7, 1347.7, 29.6], [305.7, 1344.7, 30], [306.5, 1342, 29.9], [307, 1338.8, 29.3], [307.4, 1336.1, 28.5], [307.5, 1333.5, 27.4], [307.6, 1331, 26.4], [307.6, 1329.6, 25.8]]);
  const netLo = tab([[301.5, 1353.4, 25], [303.5, 1350.2, 25.5], [304.7, 1347.7, 26], [306.6, 1341.5, 26.35], [307.4, 1336.1, 25.95], [307.6, 1331, 25.2]]);
  const sK = sOf(307.6, 1329.6);
  {
    // Point of the band at p, height y, o metres outward. The sharp end leans: its foot stands 3 m further round.
    const bp = (p, y, o = 0) => {
      const s = q(p), k = s < 9 ? Math.min(34 - y, 8.4) * .4 * (1 - s / 9) : 0;
      let i = B.indexOf(p), x = p[0], z = p[1], nx = p[2], nz = p[3];
      if (k) { const t = p[4] - k; while (i > 0 && B[i - 1][4] > t) i--; const a = B[i - 1], b = B[i], f = (t - a[4]) / (b[4] - a[4]); [x, z, nx, nz] = [0, 1, 2, 3].map((j) => lerp(a[j], b[j], f)); }
      return [x + nx * o, y, z + nz * o, nx, nz];
    };
    const strip = (lo, hi, colour, k, { o = 0, oHi = o, from = 0, to = LB, pw, ph, flip } = {}) => {
      for (let i = 0; i < B.length - 1; i++) {
        const a = B[i], b = B[i + 1]; if (q(b) < from - .01 || q(a) > to + .01) continue;
        const [l0, h0, l1, h1] = [lo(q(a)), hi(q(a)), lo(q(b)), hi(q(b))]; if (h0 - l0 < .01 && h1 - l1 < .01) continue;
        const V = [bp(b, l1, o), bp(a, l0, o), bp(a, h0, oHi), bp(b, h1, oHi)], nn = V.map((v) => [v[3] * (flip ? -1 : 1), 0, v[4] * (flip ? -1 : 1)]), t = [[b[4], l1], [a[4], l0], [a[4], h0], [b[4], h1]].map(([u, y]) => [u, y - 25.8]);
        if (flip) { V.reverse(); nn.reverse(); t.reverse(); }
        quad(...V.map((v) => v.slice(0, 3)), colour, k, { pw, ph, t, nn });
      }
    };
    const flat = (y, o0, o1, colour, k, up, from = 0, to = LB) => { for (let i = 0; i < B.length - 1; i++) { const a = B[i], b = B[i + 1]; if (q(b) < from - .01 || q(a) > to + .01) continue; const V = [bp(a, y(q(a)), o0), bp(b, y(q(b)), o0), bp(b, y(q(b)), o1), bp(a, y(q(a)), o1)].map((v) => v.slice(0, 3)), t = [[a[4], 0], [b[4], 0], [b[4], o0 - o1], [a[4], o0 - o1]]; if (up) { V.reverse(); t.reverse(); } quad(...V, colour, k, { t }); } };
    const yt = (s) => at(yTop, s), yb = (s) => (s < sK ? at(arch, s) : 25.8), wt = (s) => yt(s) - .85;
    const w0 = sOf(303.6, 1312.3), w1 = sOf(295.6, 1301), WT = 29.8, EDGE = .95;
    const BL = { pw: 3.5, ph: 1.28 };
    strip(yb, wt, C.blue, PANEL, { ...BL, from: EDGE, to: w0 }); strip(() => WT, wt, C.blue, PANEL, { ...BL, from: w0, to: w1 }); strip(yb, wt, C.blue, PANEL, { ...BL, from: w1 });
    strip(wt, yt, C.trim, PANEL, { pw: 4.6, ph: 9, o: .16 }); flat(wt, 0, .16, C.trim, PLAIN, false); flat(yt, .16, -1.1, C.trim, PLAIN, true); strip(() => 31.6, yt, C.trim, PLAIN, { o: -1.1, flip: true });
    // the pale stem at the sharp end, down to the terrace, and its blind back toward Baker St
    const end = B[B.length - 1], near = B.filter((p) => q(p) <= 1.3);
    for (const [y0, y1] of [[TR - .8, 25.5], [25.5, 29], [29, 34]]) {
      const a = [bp(end, y0, .16), bp(end, y1, .16)], b = [bp(near[0], y0, .16), bp(near[0], y1, .16)], back = [[297.2, y0, 1354.2], [297.2, y1, 1354.2]];
      quad(a[0].slice(0, 3), b[0].slice(0, 3), b[1].slice(0, 3), a[1].slice(0, 3), C.trim); quad(back[0], a[0].slice(0, 3), a[1].slice(0, 3), back[1], C.trim);
      quad(b[0].slice(0, 3), [b[0][0] - .5, y0, b[0][2] - .1], [b[1][0] - .5, y1, b[1][2] - .1], b[1].slice(0, 3), C.trim);
    }
    quad([297.2, 34, 1354.2], bp(end, 34, .16).slice(0, 3), bp(near[0], 34, .16).slice(0, 3), [297.2, 34, 1352], C.trim);
    // ribbon window, set back: dark head, three rows of panes
    strip(() => 29.2, () => WT, '#1d2b4a', PANEL, { o: -.3, pw: 1.15, ph: 9, from: w0, to: w1 }); strip(() => 25.8, () => 29.2, '#7fa9b4', GLASS, { o: -.3, pw: 1.15, ph: 1.14, from: w0, to: w1 }); flat(() => WT, 0, -.3, '#1d2b4a', PLAIN, false, w0, w1);
    for (const s of [w0, w1]) { const p = B.reduce((a, b) => (Math.abs(q(b) - s) < Math.abs(q(a) - s) ? b : a)), a = bp(p, 25.8), b = bp(p, WT), c = bp(p, WT, -.3), d = bp(p, 25.8, -.3), V = [a, b, c, d].map((v) => v.slice(0, 3)); quad(...V, '#1d2b4a'); quad(...V.reverse(), '#1d2b4a'); }
    // wire mesh under the arch, before a pale wall; below it a dark open strip
    strip((s) => at(netLo, s), yb, '#c3d3e4', NET, { o: -.12, from: EDGE, to: sK, pw: .28 }); flat((s) => at(netLo, s), .02, -2.6, '#3c3f47', PLAIN, false, 0, sK); strip((s) => at(netLo, s) - .22, (s) => at(netLo, s), '#8a90a0', PLAIN, { o: .02, from: EDGE, to: sK });
    // the name: letters on the band, reading from the sharp end northward
    const A = (s, y, o) => { let i = 1; while (i < B.length - 1 && B[i][4] < LB - s) i++; const a = B[i - 1], b = B[i], f = (LB - s - a[4]) / (b[4] - a[4]); const [x, z, nx, nz] = [0, 1, 2, 3].map((j) => lerp(a[j], b[j], f)); return [x + nx * o, y, z + nz * o]; };
    text('GEORGIA AQUARIUM', .78, .86, 1.32, (s, h) => A(4.1 + s, 30.5 + (s < 6 ? (s - 6) * .03 : 0) + h, .1), '#f4f6f8', GLOW, .19);

    // canopy: deep and pointed in the south, narrow in the north; pale edge, dark soffit with small lights
    const KL = curve([[289, 1292.6], [295.4, 1292.6], [297.3, 1295.6], [299.7, 1300.4], [301.5, 1304.4], [303.9, 1308.4], [306.4, 1312], [308.6, 1315.7], [310.6, 1319.4], [312.3, 1324.2], [313.4, 1328.8]], 1.4), tip = KL[KL.length - 1];
    wall(KL, 24.5, 25.85, C.canopy, PANEL, { pw: 4, ph: 9 }); wall([tip, [307.4, 1329.6]], 24.5, 25.85, C.canopy);
    const back = [[303.2, 1331.2], [302.6, 1324], [301, 1318], [298.4, 1312.4], [295, 1307], [290.6, 1302.4], [286.7, 1299.6], [286.7, 1293]];
    cap([...KL.map((p) => [p[0], p[1]]), [307.4, 1329.6], ...B.filter((p) => q(p) > sK - .5).reverse().map((p) => [p[0] - p[2] * .35, p[1] - p[3] * .35])], 25.83, C.canopy);
    cap([...KL.map((p) => [p[0], p[1]]), [307.4, 1329.6], [305.4, 1331.4], ...back], 24.5, '#6b6c75', SOFFIT, { up: false });
    // inner beam and round silver columns, then the walls under the canopy
    const bm = curve([[288, 1297.2], [291.6, 1299.8], [296, 1304.2], [300.2, 1309.6], [303, 1316], [304, 1319.2]], 1.5);
    wall(bm, 23.5, 24.52, C.canopy, PANEL, { pw: 4, ph: 9 }); wall(bm.map((p) => [p[0] - p[2] * .9, p[1] - p[3] * .9, -p[2], -p[3], -p[4]]).reverse(), 23.5, 24.52, '#8a8b94');
    for (let i = 0; i < bm.length - 1; i++) { const a = bm[i], b = bm[i + 1]; quad([b[0], 23.5, b[1]], [b[0] - b[2] * .9, 23.5, b[1] - b[3] * .9], [a[0] - a[2] * .9, 23.5, a[1] - a[3] * .9], [a[0], 23.5, a[1]], '#8a8b94'); }
    for (const [x, z] of [[302.6, 1316], [300.3, 1310.7], [296.2, 1305], [291.2, 1300.1]]) { drum(x, z, .34, TR - .3, 23.6, 14, C.silver, PLAIN); drum(x, z, .42, TR - .3, TR + .18, 14, '#8c9095', PLAIN); collide.addCircle(x, z, .4, { top: 23.6, bottom: TR - 2, id: `dt_georgia_aquarium:c${x}`, walkable: false }); }
    // walls: south pale panels with a staff door, sliding doors, then the dark ticket hall with blue screens
    const W1 = [[299.4, 1314.7], [301.2, 1318.6], [302.6, 1324], [303.2, 1331.2]], W2 = [[297.4, 1310.9], [299.4, 1314.7]], W3 = [[286.7, 1294.5], [286.7, 1299.6], [290.6, 1302.4], [295, 1307], [297.4, 1310.9]];
    wall(W1, TR - .8, 24.55, C.pale, PANEL, { pw: 2.4, ph: 1.6 }); wall([[300.4, 1316.9], [301.2, 1318.6]], TR, TR + 2.2, '#9aa0a6', DOORS, { pw: 1.2, ph: 9, out: .05, v0: TR });
    wall(W2, TR - .8, TR, C.pale); wall(W2, TR + 2.75, 24.55, C.pale, PANEL, { pw: 2.4, ph: 1.6 }); wall(W2, TR, TR + 2.75, '#e4e6e6', DOORS, { pw: 1.43, ph: 2.3, v0: TR });
    wall(W3, TR - .8, TR, C.pale); wall(W3, TR, 22.6, '#2a2f3a', DOORS, { pw: 1.5, ph: 2.3, v0: TR }); wall(W3, 22.6, 24.55, '#0c1c5c', SCREEN, { pw: 6, ph: 2, v0: 22.6 });
    { const a = [304.9, 1325.6], b = [304.4, 1319.8]; wall([b, a], 22.9, 24.4, '#0c1c48', SCREEN, { pw: 99, ph: 1.7, out: .5, v0: 23.4 }); wall([a, b], 22.9, 24.4, C.dark, PLAIN, { out: -.3 }); }
    wall([[303.2, 1331.2], [305.4, 1331.2]], TR - .8, 24.55, C.pale);
    // south of the doors: pale wall behind the mesh, 2.6 m in from the band
    const W0 = curve([[304.9, 1331], [304.8, 1338], [303.4, 1344.4], [301, 1349.6], [298.4, 1353]], 2);
    wall(W0, TR - 1, 23.6, C.pale, PANEL, { pw: 2.4, ph: 1.6 }); wall(W0, 23.6, 26.6, '#2a2d34', LOUVRE, { pw: 9, ph: .3 });
    const body = [[286.7, 1294.5], [286.7, 1299.6], [290.6, 1302.4], [295, 1307], [297.4, 1310.9], [301.2, 1318.6], [302.6, 1324], [303.2, 1331.2], [304.9, 1331], [304.8, 1338], [303.4, 1344.4], [301, 1349.6], [298.4, 1353], [297.2, 1354.6], [292, 1355.8], [273, 1355.8], [273, 1335], [264.6, 1313], [284.3, 1303.5]];
    solid(body, 31.6, 12); const rf = [...B.map((p) => [p[0] - p[2] * .6, p[1] - p[3] * .6]), [297.2, 1354.2], [295, 1355.3], [292, 1355.7], [273.5, 1355.7], [274, 1347], [273, 1335], [269.7, 1322.5], [264.6, 1312.4], [284.3, 1303.5]];
    cap(rf, 31.7, C.roof); solid(rf, 31.7, 26.5); solid([...KL.map((p) => [p[0], p[1]]), [307.4, 1329.6], [301, 1318], [295, 1307], [287, 1300]], 25.85, 24.5);
    unit(279.5, 1308.6, 4.6, 1.4, 31.7, 33.4, -.42, '#b9b8a8'); unit(277, 1329, .5, 6, 31.7, 32.4); unit(281.5, 1333.6, 4, .8, 31.7, 32.6); unit(285, 1331, 1, 2, 31.7, 33.2);
    for (const [x, z] of [[293.8, 1327], [299.8, 1331.4], [286.5, 1304.5], [296.2, 1352], [281, 1352.6]]) { const R = drum(x, z, .35, 31.7, 32.9, 8, C.silver, PLAIN); cap(R, 32.9, C.silver); }
  }
  await breathe();

  // ================================================================== Baker Street, east to west
  {
    const Z = 1355.8, NV = [[297.2, 1354.2], [295, 1355.4], [292, Z], [239.5, Z]], top = (x) => (x > 273 ? 32.5 : 31);
    wall(NV, (x, z) => foot(x, z + 1), 24.4, '#94918d', BLOCK, { pw: .8, ph: .4 });
    for (const [L, t] of [[[[297.2, 1354.2], [295, 1355.4], [292, Z], [273, Z]], 32.5], [[[273, Z], [239.5, Z]], 31.1]]) wall(L, 24.4, t, C.navy, PANEL, { pw: 2.4, ph: 1.3, out: .08 });
    quad([297.2, 24.4, 1354.2], [239.5, 24.4, Z], [239.5, 24.4, Z + .08], [297.2, 24.4, 1354.28], C.navy);
    wall([[297.2, 1354.2], [295, 1355.4], [292, Z], [273, Z]], 32.5, 32.8, C.trim, PLAIN, { out: .14 }); wall([[273, Z], [292, Z], [295, 1355.4], [297.2, 1354.2]], 31.6, 32.8, C.trim, PLAIN, { out: .3 }); for (const [a, b] of [[[297.2, 1354.2], [295, 1355.4]], [[295, 1355.4], [292, Z]], [[292, Z], [273, Z]]]) quad([a[0], 32.8, a[1] + .14], [a[0], 32.8, a[1] - .3], [b[0], 32.8, b[1] - .3], [b[0], 32.8, b[1] + .14], C.trim);
    wall([[252.5, Z + .1], [246, Z + .1]], 24.8, 30.6, '#1d3a6c', PANEL, { pw: 6, ph: 5 });
    // the window box: white, 3 m out over the pavement, one ribbon of panes, its west end cut aslant
    const F = 1358.4, y0 = 31, y1 = 38.1, xl = (y) => lerp(226.6, 224, (y - y0) / (y1 - y0)), f = (x, y) => [x, y, F];
    const row = (a, b, c, k, o, x1 = 273) => quad([xl(a), a, F], [x1, a, F], [x1, b, F], [xl(b), b, F], c, k, { ...o, t: [[xl(a), a - y0], [x1, a - y0], [x1, b - y0], [xl(b), b - y0]] });
    row(y0, 33.4, C.white, PANEL, { pw: 4.4, ph: 9 }); row(35.8, y1, C.white, PANEL, { pw: 4.4, ph: 9 });
    quad([xl(33.4), 33.4, F], f(228, 33.4), f(227.2, 35.8), [xl(35.8), 35.8, F], C.white); quad(f(272.6, 33.4), f(273, 33.4), f(273, 35.8), f(272.6, 35.8), C.white);
    quad([228, 33.4, F - .12], [272.6, 33.4, F - .12], [272.6, 35.8, F - .12], [227.2, 35.8, F - .12], '#6d8f96', GLASS, { pw: 1.22, ph: 9, t: [[0, .1], [44.6, .1], [44.6, 2.5], [-.8, 2.5]] });
    quad([228, 33.4, F - .12], [228, 33.4, F], [272.6, 33.4, F], [272.6, 33.4, F - .12].slice(), C.white); quad([227.2, 35.8, F], [227.2, 35.8, F - .12], [272.6, 35.8, F - .12], [272.6, 35.8, F], '#8a8d90');
    quad([xl(y0), y0, 1355], [273, y0, 1355], [273, y0, F], [xl(y0), y0, F], '#a9abad'); quad([xl(y0), y0, 1354], [xl(y0), y0, F], [xl(y1), y1, F], [xl(y1), y1, 1354], C.white, PANEL, { pw: 9, ph: 9 });
    quad([273, y0, F], [273, y0, 1351], [273, y1, 1351], [273, y1, F], C.white, PANEL, { pw: 4, ph: 3.5, t: [[0, 0], [7, 0], [7, 7], [0, 7]] }); quad([224, y1, 1354], [224, y1, F], [273, y1, F], [273, y1, 1354], C.white);
    solid([[226, 1355], [273, 1355], [273, F], [226, F]], y1, y0);
    // the pale wall leaning out over the doors, between two slanted edges, and the white roll on top of it
    const z = (y) => 1354.5 + (y - 23.4) * .17, lf = (y) => lerp(216, 209.6, (y - 23.4) / 15.2), rt = (y) => lerp(240.7, 238.4, (y - 23.4) / 7.7);
    for (const [a, b] of [[23.4, 31.1], [31.1, 38.6]]) { const ra = a < 31 ? rt(a) : 226, rb = a < 31 ? rt(b) : 226; quad([lf(a), a, z(a)], [ra, a, z(a)], [rb, b, z(b)], [lf(b), b, z(b)], C.pale, PANEL, { pw: 1.8, ph: 5.2, t: [[lf(a), a], [ra, a], [rb, b], [lf(b), b]] }); }
    quad([rt(23.4), 23.4, z(23.4)], [239.5, 23.4, Z + .08], [239.5, 31.1, Z + .08], [rt(31.1), 31.1, z(31.1)], C.navy);
    for (let i = 0; i < 8; i++) { const a = Math.PI * i / 8, b = Math.PI * (i + 1) / 8, e = (t) => [38.2 + 2 * Math.sin(t), 1354.9 + 2.2 * Math.cos(t)], p = e(a), r = e(b); quad([209.6, p[0], p[1]], [265, p[0], p[1]], [265, r[0], r[1]], [209.6, r[0], r[1]], C.roof); tri([265, 38.2, 1354.9], [265, r[0], r[1]], [265, p[0], p[1]], C.white, PLAIN, [0, 0], [0, 0], [0, 0], 1, 1); tri([209.6, 38.2, 1354.9], [209.6, p[0], p[1]], [209.6, r[0], r[1]], C.white, PLAIN, [0, 0], [0, 0], [0, 0], 1, 1); }
    fish(5.6, (s, h) => [218.6 + s, 34.6 + h * 1.1, z(34.6 + h * 1.1) + .12], '#f6f7f8');
    // the doors under it, in three groups
    const g = (x) => H(x, 1356); for (const [a, b, d] of [[211, 216.2, 1], [216.2, 217.6], [217.6, 227.9, 1], [227.9, 229.4], [229.4, 238.9, 1], [238.9, 240.7]]) { const y = Math.min(g(a), g(b)); wall([[b, 1354.4], [a, 1354.4]], y - .6, 23.45, d ? C.white : C.pale, d ? DOORS : PANEL, d ? { pw: .94, ph: 2.15, v0: Math.max(g(a), g(b)) } : PN); }
    quad([209.6, 23.4, 1354.4], [240.7, 23.4, 1354.4], [240.7, 23.4, 1354.6], [209.6, 23.4, 1354.6], C.pale); wall([[240.7, Z], [240.7, 1354.4]], foot, 24.4, '#94918d', BLOCK, { pw: .8, ph: .4 });
    // the navy corner block, its large window, the roll-up door to Luckie St
    const SW = [[188, Z], [183.8, 1352.2], [178.4, 1347.4], [178, 1343.7], [183.2, 1343.3]], y2 = 39.5;
    wall(SW, foot, 24.2, '#57585c', BLOCK, { pw: .8, ph: .4 }); wall(SW, 24.2, y2, C.navySW, PANEL, { pw: 2.4, ph: 1.3 }); wall([[211, Z], [188, Z]], foot, 23.4, '#57585c', BLOCK, { pw: .8, ph: .4 }); wall([[211, 1354.4], [211, Z]], foot, 23.4, '#57585c');
    quad([188, 23.4, Z], [216, 23.4, Z], [209.4, y2, Z], [188, y2, Z], C.navySW, PANEL, { pw: 2.4, ph: 1.3, t: [[0, 0], [28, 0], [21.4, 16], [0, 16]] }); quad([216, 23.4, Z], [216, 23.4, 1354.4], [209.6, y2, 1354.4], [209.4, y2, Z], '#27459a'); quad([188, 23.4, 1354.4], [216, 23.4, 1354.4], [216, 23.4, Z], [188, 23.4, Z], C.dark);
    quad([188.4, 31.8, Z + .08], [203, 31.8, Z + .08], [203, 36.8, Z + .08], [188.4, 36.8, Z + .08], '#2f6a8c', GLASS, { pw: 4.8, ph: 2.6, t: [[0, 0], [14.6, 0], [14.6, 5], [0, 5]] }); wall([[188, Z], [183.8, 1352.2]], 31.8, 36.8, '#2f6a8c', GLASS, { pw: 4.8, ph: 2.6, out: .08 });
    wall([[183.8, 1352.2], [178.4, 1347.4]], 25, 32, '#4d6f86', GLASS, { pw: 1.4, ph: 1.4, out: .08, v0: 25 });
    { const a = [187.5, 1355.4], b = [184.2, 1352.6], y = H(185, 1355); wall([a, b], y - .3, y + 4.4, '#8f9397', LOUVRE, { pw: 99, ph: .45, out: .1 }); const R = drum(183, 1353.4, .12, y - .3, y + 1.2, 6, '#e8b81c', PLAIN); cap(R, y + 1.2, '#e8b81c'); }
    wall([[183.2, 1343.3], [212.5, 1341], [219, 1340.6], [237, 1340]], 29, 38.4, C.pale, PANEL, PN); wall([[183.2, 1343.3], [178, 1343.7]].reverse(), 30, y2, C.navySW, PANEL, PN);
    // the roof behind, with its units (y E +-1)
    const RF = [[178, 1343.7], [183.2, 1343.3], [219, 1340.6], [237, 1340], [251, 1347.4], [269.4, 1350.4], [273, 1350.6], [273, Z - .6], [188, Z - .6], [183.8, 1351.8], [178.4, 1347.2]]; cap(RF, 38.2, C.roof); solid([...RF.slice(0, 7), [273, Z], [209.6, Z], [188, Z], ...RF.slice(9)], 38.2, 24.2);
    solid([[183.2, 1343.3], [212.5, 1341], [237, 1340], [273, 1350.6], [273, Z], [240.7, Z], [240.7, 1354.4], [211, 1354.4], [211, Z], [188, Z], [183.8, 1352.2], [178.4, 1347.4], [178, 1343.7]], 31, 12);
    wall([[178, 1343.7], [178.4, 1347.4], [183.8, 1352.2], [188, Z], [209.4, Z]], 38, y2, C.white, PLAIN, { out: .3 });
    for (const u of [[201.8, 1348, 1.5, 4.4, 40], [208, 1350, 2.2, 1.6, 39.6], [230.6, 1347.6, 1.6, 4.6, 40.6], [238, 1347.6, 2, 4.8, 40.8], [245.4, 1349.2, 1.7, 4.4, 40.6], [255, 1351.4, 5, 1.2, 40.2]]) unit(u[0], u[1], u[2], u[3], 38.2, u[4], 0, '#c9c7ba');
  }
  await breathe();

  // ================================================================== the terrace before the doors
  {
    // Level with the doors; toward Baker St it follows the ground up. Cells match the terrain grid, so nothing pokes out.
    const TE = [[286.6, 1292.4], [296.5, 1292.4], [299.4, 1296.6], [302.4, 1299.6], [302.9, 1298.5], [304, 1297.3], [306, 1296.8], [307.8, 1297.6], [309.6, 1300.4], [312, 1303.5], [314.2, 1308], [315.4, 1313], [315.4, 1318.3], [317, 1320.6], [316.6, 1322.4], [315, 1324.2], [313.6, 1326.4], [311.4, 1330.4], [309.7, 1335], [309.4, 1341], [309.6, 1346], [311.6, 1351.4], [315.6, 1356.6], [311, 1361], [300, 1361], [298.4, 1353], [303.4, 1344.4], [304.8, 1338], [304.9, 1331], [301, 1318.6], [298, 1313], [294.6, 1307.4], [290, 1303], [286.6, 1300]];
    const y = (x, z) => Math.max(TR, H(x, z) + .07), S = 2.5;
    for (let x = 285; x < 317; x += S) for (let z = 1290; z < 1363; z += S) { const c = slab(slab(TE, [1, 0], x, x + S), [0, 1], z, z + S); if (c.length) cap(c, y, C.terrace, PAVE, { pw: 1.6, ph: 1.6 }); }
    // cream edge where it stands above the gardens (not at the two flights of steps of Pemberton Place)
    wall(TE.slice(0, 22), (x, z) => Math.min(H(x, z), TR) - .5, y, C.cream);
    // the paved strip of the group entrance, between the east wall and the cafe
    const SV = rect(284.5, 1227, 296.6, 1292.4); for (let z = 1227; z < 1292; z += S) for (let x = 285; x < 296.6; x += S) { const c = slab(slab(SV, [1, 0], x - .5, x + S - .5), [0, 1], z, Math.min(z + S, 1292.4)); if (c.length) cap(c, (a, b) => H(a, b) + .12, C.terrace, PAVE, { pw: 3, ph: 3 }); }
    solid(TE, TR, 15); ctx.treeless.push(Float32Array.from(TE.flat()), Float32Array.from(SV.flat()), Float32Array.from(rect(209, 1354, 275, 1360.3).flat()));   // the last: no tree grows through the window box
    const rack = ctx.world?.props?.find((p) => p.k === 'bikes' && Math.hypot(p.x - 310, p.z - 1316.9) < 1); if (rack) rack.k = 'none';   // it would stand inside the slab
    // two flights of curved steps down to the gardens of Pemberton Place (aerial: places and six risers each; levels from the ground)
    const steps = (cx, cz, r0, r1, a0, a1) => {
      const n = 6, am = (a0 + a1) / 2, lowY = H(cx + r1 * Math.cos(am), cz + r1 * Math.sin(am)), rise = (TR - lowY) / (n + 1), w = (r1 - r0) / n, sg = Math.sign(w);
      const pt = (rr, a) => [cx + rr * Math.cos(a), cz + rr * Math.sin(a)], arc = (rr) => { const L = curve(Array.from({ length: 7 }, (_, i) => pt(rr, lerp(a0, a1, i / 6))), 99); return sg > 0 ? L : L.reverse().map((p) => [p[0], p[1], -p[2], -p[3], p[4]]); };
      for (let k = 0; k <= n; k++) {
        const rb = r0 + w * k, ra = rb - w * (k ? 1 : 2.6), yy = TR - rise * k + (k ? 0 : .01), A = arc(ra), B2 = arc(rb), R = [...A.map((p) => [p[0], p[1]]), ...B2.slice().reverse().map((p) => [p[0], p[1]])];
        cap(R, yy, '#bdbab2'); wall(B2, yy - rise - (k === n ? .5 : .02), yy, '#a3a098'); solid(R, yy, yy - 2.5);
      }
      for (const a of [a0, a1]) {   // cream cheek walls with a silver rail
        const d = .2 / Math.abs(r0), L = (rr, o) => pt(rr, a + o * d), rs = r0 - w, re = r1 + w * .4, R = [L(rs, -1), L(re, -1), L(re, 1), L(rs, 1)], yy = (x, z) => lerp(TR + .5, lowY + .55, Math.abs(Math.hypot(x - cx, z - cz) - rs) / Math.abs(re - rs));
        wall(ring(orient(R)), lowY - .6, yy, C.cream); cap(R, yy, C.cream);
        solid(R, TR + .5, lowY - 1, { walkable: false });
        const p = L(rs, 0), q = L(re, 0), h = (v, o) => [v[0], yy(v[0], v[1]) + o, v[1]]; for (const v of [p, q]) wall(ring(turned(v[0], v[1], .025, .025, 0)), yy(v[0], v[1]) - .1, yy(v[0], v[1]) + .5, C.silver);
        quad(h(p, .45), h(q, .45), h(q, .5), h(p, .5), C.silver); quad(h(q, .45), h(p, .45), h(p, .5), h(q, .5), C.silver);
      }
    };
    steps(306, 1301, 4.2, 7, -1.06, -.2); steps(320.5, 1315.3, 6.3, 3.6, 2.1, 2.72);
    // a cream kerb with a silver rail on the open edge beside the two flights
    for (const E of [[[296.4, 1292.7], [299.3, 1296.8], [302.45, 1299.8], [303, 1298.65], [304.05, 1297.45], [306, 1297], [307.9, 1297.4]], [[309.97, 1300.59], [311.82, 1303.54], [314.02, 1308.04], [315.22, 1313.04], [315.07, 1317.44]]]) {
      for (let i = 0; i + 1 < E.length; i++) {
        const [a, b] = [E[i], E[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], w = Math.atan2(b[1] - a[1], b[0] - a[0]), R = turned(m[0], m[1], l / 2 + .08, .14, w);
        wall(ring(orient(R)), TR - .6, TR + .35, C.cream); cap(R, TR + .35, C.cream); solid(R, TR + 1.05, TR - 2.5, { walkable: false });
        const q = turned(m[0], m[1], l / 2, .03, w); wall(ring(orient(q)), TR + .95, TR + 1.02, C.silver); cap(q, TR + 1.02, C.silver); for (const p of [a, b, m]) wall(ring(orient(turned(p[0], p[1], .025, .025, w))), TR + .3, TR + .96, C.silver);
      } }
    // black railing between the walkway and the gardens
    const FL = curve([[309.5, 1334.5], [309.2, 1341], [309.4, 1346], [311.3, 1351]], .34);
    for (let i = 0; i < FL.length; i++) { const p = FL[i], g = y(p[0], p[1]), w = i % 8 ? .016 : .04; wall(ring(rect(p[0] - w, p[1] - w, p[0] + w, p[1] + w)), g - .1, g + 1.5, '#15171a'); }
    for (const h of [.15, 1.4]) { wall(FL, (a, b) => y(a, b) + h, (a, b) => y(a, b) + h + .05, '#15171a'); wall(FL.slice().reverse().map((p) => [p[0], p[1]]), (a, b) => y(a, b) + h, (a, b) => y(a, b) + h + .05, '#15171a'); }
    for (let i = 0; i + 6 < FL.length; i += 6) { const a = FL[i], b = FL[i + 6]; collide.addBox((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, .08, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, Math.atan2(b[0] - a[0], -(b[1] - a[1])), { top: 22.6, bottom: 17, id: `dt_georgia_aquarium:f${i}`, walkable: false }); }
  }
  await breathe();

  // ================================================================== mesh and material
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
  geo.setAttribute('aT', new THREE.Float32BufferAttribute(T, 4)); geo.setAttribute('aK', new THREE.Float32BufferAttribute(KD, 1));
  const mat = look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aT; attribute float aK; varying vec4 vT; varying float vK;',
    vertexMain: 'vT = aT; vK = aK;',
    fragmentPars: FRAG_PARS,
    fragmentMain: FRAG,
  });
  const mesh = new THREE.Mesh(geo, mat), g = new THREE.Group();
  mesh.name = 'georgia_aquarium'; g.add(mesh);
  ctx.castShadow(mesh);
  return g;
}

const FRAG_PARS = /* glsl */ `
varying vec4 vT; varying float vK;
// coverage of lines w wide every p metres of x (fx = metres per pixel)
float aqL(float x, float p, float w, float fx) { float d = abs(fract(x / p + 0.5) - 0.5) * p; return clamp((w * 0.5 - d) / fx + 0.5, 0.0, 1.0) * min(1.0, w / fx); }
vec3 aqSky(vec3 r) { return r.y < 0.0 ? uHorizon * 0.32 : mix(mix(uHorizon, uSkyMid, smoothstep(0.0, 0.3, r.y)), uSkyTop, smoothstep(0.3, 0.9, r.y)); }
float aqDn(float lo, float hi, float x) { return 1.0 - smoothstep(lo, hi, x); }
float aqBlob(vec2 p, vec2 c, vec2 r) { return 1.0 - smoothstep(0.92, 1.06, length((p - c) / r)); }
`;
const FRAG = /* glsl */ `
  int k = int(vK + 0.5); vec2 u = vT.xy; float pw = vT.z, ph = vT.w;
  vec2 f = max(fwidth(vT.xy), vec2(1e-4));
  vec3 eye = normalize(vWorld - uCamPos), refl = reflect(eye, n);
  float fre = pow(1.0 - clamp(abs(dot(eye, n)), 0.0, 1.0), 4.0), clear = 1.0 - fogAmount(vWorld);
  vec2 cell = floor(u / vec2(max(pw, 0.05), max(ph, 0.05)));
  float day = 1.0 - uNight;
  if (k == 1 || k == 16) {            // metal panels with thin open joints
    float j = max(aqL(u.x, pw, 0.035, f.x), aqL(u.y, ph, 0.03, f.y));
    albedo *= 0.965 + 0.07 * hash2(cell + 3.0);
    albedo *= 1.0 - 0.45 * j;
    float gloss = aqDn(0.08, 0.35, luma(vColor));
    emissive = aqSky(refl) * (0.05 + 0.45 * fre) * (0.45 + 1.1 * smoothstep(0.3, 0.7, vnoise(refl.xz * 5.0 + refl.y * 7.0))) * gloss * clear * (1.0 - j);
    if (k == 16) emissive += vec3(0.05, 0.16, 0.5) * uNight * aqDn(33.0, 50.0, vWorld.y);      // blue wash from the roof (2005 photographs)
    else if (gloss > 0.5 && vWorld.x > 270.0) emissive += vec3(0.02, 0.08, 0.26) * uNight * aqDn(25.0, 35.0, vWorld.y);
  } else if (k == 2) {                // standing seams
    albedo *= 1.0 - 0.22 * aqL(u.x, pw, 0.05, f.x); albedo *= 0.97 + 0.05 * vnoise(u * 0.35);
  } else if (k == 3) {                // glass in white bars
    float j = max(aqL(u.x, pw, 0.07, f.x), aqL(u.y, ph, 0.07, f.y));
    vec3 tint = vColor * (0.28 + 0.2 * hash2(cell + 9.0));
    albedo = mix(tint, vec3(0.62, 0.65, 0.68), j);
    emissive = (aqSky(refl) * (0.16 + 0.75 * fre) * clear * mix(vec3(1.0), vColor * 1.8, 0.5) + mix(vec3(0.72, 0.55, 0.34), vec3(0.2, 0.42, 0.8), vWorld.y > 37.0 && vWorld.x > 225.0 ? 0.9 : 0.0) * uNight * (0.42 + 0.08 * hash2(cell)) * (0.6 + 0.4 * fract(u.y / ph))) * (1.0 - j);
  } else if (k == 4) {                // blocks and tiles
    float row = floor(u.y / ph), j = max(aqL(u.y, ph, 0.025, f.y), aqL(u.x + 0.5 * pw * mod(row, 2.0), pw, 0.025, f.x));
    albedo *= (0.94 + 0.1 * hash2(vec2(floor(u.x / pw + 0.5 * mod(row, 2.0)), row))) * (0.93 + 0.12 * vnoise(u * vec2(0.9, 0.25)));
    albedo *= 1.0 - 0.3 * j;
  } else if (k == 5) {                // louvres
    float s = fract(u.y / ph), w = aqDn(0.25, 0.6, f.y / ph);
    albedo *= mix(0.62, mix(0.35, 1.0, smoothstep(0.35, 0.6, s)), w); albedo = mix(albedo, vec3(0.35, 0.34, 0.31), aqL(u.x, pw, 0.35, f.x));
  } else if (k == 6) {                // open parking floors: slab edge, dark gap, columns
    float s = fract(u.y / 3.05) * 3.05, open = smoothstep(1.15 - f.y, 1.15 + f.y, s) * (1.0 - aqL(u.x, pw, 0.6, f.x));
    albedo = mix(albedo * (0.94 + 0.1 * vnoise(u * 0.6)), vec3(0.025, 0.027, 0.03), open);
    emissive = vec3(0.5, 0.42, 0.28) * uNight * 0.22 * open * smoothstep(1.1, 2.9, s);
  } else if (k == 7) {                // black wire mesh before a pale wall
    float j = max(aqL(u.x, pw, 0.03, f.x), aqL(u.y, pw, 0.03, f.y));
    albedo *= mix(1.0, 0.25, j); emissive = vec3(0.1, 0.3, 0.7) * uNight * 0.6 * (1.0 - j);
  } else if (k == 8) {                // soffit with small round lights
    vec2 q = fract(u / 2.4) - 0.5; float d = length(q) * 2.4, l = (1.0 - smoothstep(0.07, 0.1 + max(f.x, f.y), d)) * mix(0.5, 1.0, uNight);
    albedo *= 1.0 - 0.25 * max(aqL(u.x, 4.8, 0.03, f.x), aqL(u.y, 4.8, 0.03, f.y)); albedo = mix(albedo, vec3(0.8), l);
    emissive = vec3(1.0, 0.82, 0.56) * (uNight * (1.6 * l + 0.16 * exp(-d * 1.6)) + 0.4 * l * day);
  } else if (k == 9) {                // skylights
    float j = max(aqL(u.x, pw, 0.1, f.x), aqL(u.y, ph, 0.1, f.y));
    albedo = mix(vColor * (0.5 + 0.35 * hash2(cell)), vec3(0.6, 0.63, 0.62), j);
    emissive = aqSky(refl) * (0.14 + 0.6 * fre) * clear * (1.0 - j) + vec3(0.08, 0.24, 0.42) * uNight * (1.0 - j);
  } else if (k == 10) {               // the long sea picture: our own spotted giant in blue-green water
    float h = u.y / 16.1; vec2 p = vec2(u.x, u.y);
    vec3 c = mix(vec3(0.045, 0.12, 0.17), vec3(0.22, 0.42, 0.47), h * h * 0.8 + 0.2 * h);
    c += vec3(0.05, 0.08, 0.08) * smoothstep(0.55, 0.9, vnoise(vec2(p.x * 0.35 + p.y * 0.5, 3.0))) * h;
    float t = clamp((p.x - 14.0) / 78.0, 0.0, 1.0), mid = 9.4 + 1.6 * sin(t * 3.6 + 0.4), half_ = 4.1 * pow(sin(3.1416 * pow(t, 0.72)), 0.75) * step(0.001, t) * step(t, 0.999);
    float d = p.y - mid, body = aqDn(-0.1, 0.25, abs(d) - half_) * step(0.02, half_), tail = aqDn(-0.1, 0.3, abs(p.x - 91.0 - abs(p.y - 9.6) * 0.75) - 1.6) * aqDn(6.6, 7.4, abs(p.y - 9.6));
    float fin = aqDn(-0.1, 0.3, abs(p.x - 43.0 - (mid - p.y) * 0.9) - 2.6 * smoothstep(-9.0, -2.0, d)) * step(d, -1.5) * smoothstep(-9.0, -8.2, d);
    float m = max(max(body, tail), fin); float sp = 0.0; for (int i = 0; i < 2; i++) { float sc = i == 0 ? 1.15 : 0.72; vec2 g = p / sc + float(i) * 7.3, gc = floor(g), o = vec2(hash2(gc), hash2b(gc)) - 0.5; float r = 0.13 + 0.15 * hash2(gc + 5.0); sp = max(sp, (1.0 - smoothstep(r - 0.03, r + 0.03 + f.x, length(fract(g) - 0.5 - o * 0.5))) * step(0.22, hash2b(gc + 2.0))); }
    vec3 skin = mix(vec3(0.07, 0.11, 0.14), vec3(0.13, 0.18, 0.21), vnoise(p * 0.5)); skin = mix(skin, vec3(0.5, 0.6, 0.6), sp * 0.8 * smoothstep(-0.35, 0.1, d / max(half_, 0.5) + 0.2)); skin = mix(skin, vec3(0.42, 0.5, 0.5), body * aqDn(-0.8, -0.45, d / max(half_, 0.5)));
    c = mix(c, skin, m); c = mix(c, vec3(0.04, 0.09, 0.12), 0.55 * max(aqBlob(p, vec2(101.0, 3.4), vec2(3.4, 0.8)), max(aqBlob(p, vec2(8.0, 12.4), vec2(3.0, 0.7)), aqBlob(p, vec2(98.0, 5.6), vec2(2.4, 0.6)))));
    albedo = c * 1.25; emissive = c * uNight * 0.25;
  } else if (k == 11) {               // the pale picture over the car entry: rocks, light from above, a school of fish
    float h = u.y / 15.3; vec3 c = mix(vec3(0.3, 0.52, 0.55), vec3(0.66, 0.83, 0.82), h);
    float r1 = 3.4 + 3.2 * vnoise(vec2(u.x * 0.42, 11.0)) + 1.2 * vnoise(vec2(u.x * 1.7, 5.0)), r2 = 1.2 + 4.4 * vnoise(vec2(u.x * 0.3 + 40.0, 7.0));
    c = mix(c, vec3(0.42, 0.5, 0.5) * (0.75 + 0.5 * vnoise(u * 1.3)), aqDn(-0.1, 0.1, u.y - r1)); c = mix(c, vec3(0.2, 0.26, 0.27) * (0.7 + 0.7 * vnoise(u * 2.1)), aqDn(-0.1, 0.1, u.y - r2));
    vec2 g = u / vec2(1.9, 0.95) + vec2(0.0, 0.0), gc = floor(g), q = (fract(g) - 0.5) * vec2(1.9, 0.95) + (vec2(hash2(gc), hash2b(gc)) - 0.5) * vec2(0.8, 0.4);
    float fs = max(1.0 - smoothstep(0.85, 1.15, length(q / vec2(0.42, 0.14))), step(0.34, q.x) * step(q.x, 0.62) * step(abs(q.y), (q.x - 0.32) * 0.55)); c = mix(c, vec3(0.12, 0.24, 0.3), fs * 0.8 * aqBlob(u, vec2(17.0, 10.2), vec2(11.0, 3.2)));
    albedo = c; emissive = c * uNight * 0.16;
  } else if (k == 12) {               // top parking level: stalls 2.75 m wide in rows
    vec2 w = u; float row = abs(fract((w.y - 1131.0) / 18.25 + 0.0) - 0.5) * 18.25;   // rows of 5.5 m stalls on both sides of an 7 m lane
    float st = aqL(w.x, 2.75, 0.1, f.x) * step(3.6, row);
    albedo *= 0.88 + 0.16 * fbm3(u * 0.22); albedo = mix(albedo, vec3(0.8), st * 0.75);
  } else if (k == 13) {               // video wall
    float w = 0.5 + 0.5 * sin(u.x * 0.8 + vnoise(u * 0.9 + uTime * 0.25) * 5.0); vec3 c = mix(vec3(0.01, 0.03, 0.16), vec3(0.05, 0.2, 0.75), w * smoothstep(0.0, 2.0, u.y));
    albedo = vec3(0.02); emissive = c * mix(0.38, 1.1, uNight); emissive *= 1.0 - 0.6 * aqL(u.x, pw, 0.06, f.x);
  } else if (k == 14) {               // lit letters, signs
    emissive = vColor * uNight * 0.95;
  } else if (k == 15) {               // terrace
    albedo *= 0.93 + 0.12 * fbm3(u * 0.8); albedo *= 1.0 - 0.22 * max(aqL(u.x, pw, 0.03, f.x), aqL(u.y, ph, 0.03, f.y));
  } else if (k == 17) {               // framed doors: pw wide, ph high, a transom above
    float fr = max(aqL(u.x, pw, 0.16, f.x), max(aqL(u.y - ph, 50.0, 0.14, f.y), 1.0 - smoothstep(0.12 - f.y, 0.12 + f.y, u.y)));
    vec3 c = vColor; bool steel = ph > 5.0; float x = fract(u.x / pw) * pw;
    float gl = (1.0 - fr) * (steel ? (1.0 - smoothstep(0.15, 0.17, length(vec2(x - pw * 0.5, u.y - 1.75)))) : 1.0);
    albedo = mix(c, vec3(0.03, 0.035, 0.04), gl); float bar = step(abs(x - pw * 0.82), 0.025) * step(abs(u.y - 1.1), 0.3) * aqDn(0.02, 0.05, f.x); albedo = mix(albedo, vec3(0.6), bar);
    emissive = (steel ? vec3(0.0) : aqSky(refl) * (0.05 + 0.5 * fre) * clear + vec3(0.9, 0.68, 0.4) * uNight * (0.28 + 0.3 * vnoise(u * vec2(1.7, 0.8)) + 0.1 * u.y / ph)) * gl * (1.0 - bar);
  } else if (k == 18) {               // portholes
    emissive = aqSky(refl) * 0.18 * clear + vec3(0.1, 0.4, 0.75) * uNight * (1.1 - 0.6 * u.x);
  }
`;
