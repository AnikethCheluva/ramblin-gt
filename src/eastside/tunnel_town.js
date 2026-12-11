// The streets on both sides of the Krog Street Tunnel. North: Krog Street below Edgewood Avenue, Edgewood, Waddell, Spruce and DeKalb
// (Inman Park). South: Wylie, Estoria, Pearl, Short and Tye Streets with the mill houses, 97 Estoria, the brick lofts and the cotton mill
// (Cabbagetown). Outlines: OpenStreetMap, heights: lidar, looks: street photographs of 2019 to 2026; what is only seen from the air is simple.
import { at, lerp, orient, offset, rect } from '../downtown/pemberton_kit.js';
import { K } from './tunnel_paint.js';
import { HOUSES, RING, IDS } from './tunnel_data.js';

export const SUPPRESS = IDS.map((id) => `w${id}`);
const WHITE = '#E9E4D6', IRON = '#15171a', RED = '#8C4534';
const ring = (k) => { const R = RING[k], o = []; for (let i = 0; i < R.length; i += 2) o.push([R[i], R[i + 1]]); return orient(o); };
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
let serial = 0;
// the walks of the map near here; free(L): a line that leaves all of them 1.5 m
let WALKS = [];
const walksOf = (ctx) => { WALKS = ctx.world.roads.filter((r) => /^(footway|cycleway|path)$/.test(r.kind) && !r.tunnel && r.pts[0] > 2600 && r.pts[0] < 3560 && r.pts[1] > 2150); };
const free = ([a, b]) => { for (let t = 0, n = Math.ceil(len(a, b) / 0.5); t <= n; t++) { const x = lerp(a[0], b[0], t / n), z = lerp(a[1], b[1], t / n); for (const { pts: p } of WALKS) for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], k = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - p[i] - dx * k, z - p[i + 1] - dz * k) < 1.5) return false; } } return true; };

// ---------------------------------------------------------------- parts
// windows along the wall p -> q (outside on its (dz, -dx) side): n of them, their sill at y
function wins(W, p, q, n, y, w, h, colour = WHITE, k = K.WIN, o = {}) {
  const l = len(p, q), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], m = [u[1] * 0.05, -u[0] * 0.05];
  for (let i = 0; i < n; i++) {
    const c = l * (i + 0.5) / n, a = [p[0] + u[0] * (c - w / 2) + m[0], p[1] + u[1] * (c - w / 2) + m[1]], b = [a[0] + u[0] * w, a[1] + u[1] * w];
    W.quad([b[0], y, b[1]], [a[0], y, a[1]], [a[0], y + h, a[1]], [b[0], y + h, b[1]], colour, k, { p: o.p ?? (serial = (serial + 1) % 200), t: k === K.WIN ? [[1, 0], [0, 0], [0, 1], [1, 1]] : null });
  }
}
// a face whose normal looks up (or along n)
function face(W, P, colour, k, o) { const [a, b, c] = P, ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); const Q = ny < 0 ? P.slice().reverse() : P; Q.length === 3 ? W.tri(...Q, colour, k) : W.quad(...Q, colour, k, o); }
// The roof over the rectangle |a| <= hw, |b| <= hd of the frame F (local to world): ridge along b, `inset` m short of each end (0: gables)
function roof(W, F, hw, hd, y, rise, inset, colour, wall, k = K.SHINGLE, ov = 0.4, gk = K.PLAIN) {
  const s = rise / hw, e = y - ov * s, g = hd + (inset ? ov : 0.3), r = g - inset, A = (a, b, h) => { const p = F(a, b); return [p[0], h, p[1]]; }, w = hw + ov;
  for (const d of [-1, 1]) {
    face(W, d > 0 ? [A(w, -g, e), A(w, g, e), A(0, r, y + rise), A(0, -r, y + rise)] : [A(-w, g, e), A(-w, -g, e), A(0, -r, y + rise), A(0, r, y + rise)], colour, k);
    if (inset) face(W, [A(-w, d * g, e), A(w, d * g, e), A(0, d * r, y + rise)], colour, k);
    else { const P = [A(-hw, d * hd, y - 0.02), A(hw, d * hd, y - 0.02), A(0, d * hd, y + rise - 0.02)]; const a = F(0, 0), b = F(0, 1), n = [b[0] - a[0], b[1] - a[1]]; const c = cross(P); if ((c[0] * n[0] + c[2] * n[1]) * d < 0) P.reverse(); const g0 = (p) => [(p[0] - a[0]) * n[1] - (p[2] - a[1]) * n[0], p[1]]; W.quad(P[0], P[1], P[2], P[2], wall, gk, { p: 0.14, t: [...P.map(g0), g0(P[2])] }); }
  }
  W.cap(orient([F(-w, -g), F(w, -g), F(w, g), F(-w, g)]), e + 0.01, '#D5D0C2', K.PLAIN, { up: false });
}
const cross = ([a, b, c]) => { const u = b.map((v, i) => v - a[i]), v = c.map((x, i) => x - a[i]); return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; };
// stairs from the height y down to the ground, going out from the frame's point (a, b) along +b
function stairs(W, F, a, b, y, w, colour) {
  let g = W.H(...F(a, b + 1)), n = 0;
  for (let k = 0; k < 4; k++) { n = Math.max(0, Math.min(22, Math.round((y - g) / 0.18))); g = W.H(...F(a, b + n * 0.29 + 0.1)); }   // the ground where the last tread ends
  for (let i = 0; i < n; i++) { const t = y - (i + 1) * (y - g) / (n + 1), R = orient([F(a - w / 2, b + i * 0.29), F(a + w / 2, b + i * 0.29), F(a + w / 2, b + (i + 1) * 0.29), F(a - w / 2, b + (i + 1) * 0.29)]); W.box(R, g - 0.6, t, colour, K.PLAIN); W.solid(R, t, g - 2); }
  return n * 0.29;
}

// A wooden house of about 1890 to 1920 with its porch
function house(W, [id, x, z, deg, hw, hd, , , st, fl, wall, dark, porch, walk]) {
  const f = [Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180)], r = [-f[1], f[0]], F = (a, b) => [x + r[0] * a + f[0] * b, z + r[1] * a + f[1] * b], h = (id % 97) / 97, flip = id % 2 ? 1 : -1;
  const G = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map((p) => W.H(...F(...p))), lo = Math.min(...G), y0 = Math.min(Math.max(...G), lo + 2.2) + 0.45, sh = 3.1, y1 = y0 + (fl === 1 ? 3.3 : fl === 1.5 ? 4.6 : 6.4), pd = porch ? Math.min(2.1, hd * 0.35) : 0, trim = WHITE, brick = id % 3 ? '#8A5A48' : '#A39D90';
  const box = (a0, a1, b0, b1) => orient([F(a0, b0), F(a1, b0), F(a1, b1), F(a0, b1)]), fb = hd - pd, body = box(-hw, hw, -hd, fb), steep = fl === 2 ? 0.75 : 0.62;
  W.wall([...body, body[0]], lo - 0.8, y0, brick, K.BRICK); W.wall([...body, body[0]], y0, y1, wall, K.SIDING, { p: 0.14 });
  W.solid(body, y1, lo - 3);
  // boards at the corners, a frieze under the eaves, a belt between the floors
  const corner = (R) => { for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], l = len(a, b), c = 0.16 / l, P = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; W.wall([a, P(c)], y0, y1, trim, K.PLAIN, { out: 0.045 }); W.wall([P(1 - c), b], y0, y1, trim, K.PLAIN, { out: 0.045 }); } const Q = [...R, R[0]]; W.wall(Q, y1 - 0.3, y1 - 0.02, trim, K.PLAIN, { out: 0.06 }); W.wall(Q, y0 - 0.02, y0 + 0.16, trim, K.PLAIN, { out: 0.06 }); if (fl === 2) W.wall(Q, y0 + 3.12, y0 + 3.3, trim, K.PLAIN, { out: 0.06 }); };
  corner(body);
  const gable = ['#D8D2C0', '#A9B4A6', '#C8A988', '#9AA7B4'][id % 4], wing = st === 'v' || st === 't', wb = fb + pd * 0.55, wa = [-hw, -hw * 0.02].map((a) => a * flip).sort((a, b) => a - b);
  for (let i = 0; i < 4; i++) {
    const p = body[i], q = body[(i + 1) % 4], l = len(p, q), m = [(p[0] + q[0]) / 2 - x, (p[1] + q[1]) / 2 - z], front = (m[0] * f[0] + m[1] * f[1]) > fb - 0.3;
    if (front) continue;
    const back = (m[0] * f[0] + m[1] * f[1]) < -hd + 0.3, n = Math.max(1, Math.floor(l / (back ? 3.2 : 3.4)));
    for (let k = 0; k < Math.ceil(fl); k++) if (k === 0 || fl > 1.5) wins(W, p, q, n, y0 + 0.75 + k * sh, 0.95, 1.65, trim);
  }
  // the front: door between windows, seen through the porch
  const a0 = wing ? (flip > 0 ? wa[1] : -hw) : -hw, a1 = wing ? (flip > 0 ? hw : wa[0]) : hw, mid = (a0 + a1) / 2, fr = [F(a1, fb), F(a0, fb)];
  if ((fr[1][1] - fr[0][1]) * f[0] - (fr[1][0] - fr[0][0]) * f[1] < 0) fr.reverse();
  const n = Math.max(1, Math.round((a1 - a0) / 2.6));
  wins(W, fr[0], fr[1], n % 2 ? n : n + 1, y0 + 0.7, 0.95, 1.75, trim);
  { const d = 0.02 * 0, q = [F(mid + 0.5, fb + 0.1 + d), F(mid - 0.5, fb + 0.1 + d)]; if ((q[1][1] - q[0][1]) * f[0] - (q[1][0] - q[0][0]) * f[1] < 0) q.reverse(); const c = ['#7A2B22', '#23405A', '#2F4A36', '#3A2A20'][id % 4]; W.wall(q, y0, y0 + 2.15, c, K.PLAIN); }
  if (fl === 2) wins(W, fr[0], fr[1], n, y0 + 0.75 + sh, 0.95, 1.65, trim);
  if (wing) {   // the front room under its own gable
    const R = box(wa[0], wa[1], fb, wb), w = (wa[1] - wa[0]) / 2, c = (wa[0] + wa[1]) / 2, FF = (a, b) => F(c + a, b);
    W.wall([...R, R[0]], lo - 0.8, y0, brick, K.BRICK); W.wall([...R, R[0]], y0, y1, wall, K.SIDING, { p: 0.14 }); W.solid(R, y1, lo - 3); corner(R);
    const q = [F(wa[1], wb), F(wa[0], wb)]; if ((q[1][1] - q[0][1]) * f[0] - (q[1][0] - q[0][0]) * f[1] < 0) q.reverse();
    for (let k = 0; k < Math.ceil(fl); k++) if (k === 0 || fl > 1.5) wins(W, q[0], q[1], w > 2.2 ? 2 : 1, y0 + 0.7 + k * sh, 1, 1.75, trim);
    roof(W, (a, b) => FF(a, b + (wb - hd * 0.2) / 2 + hd * 0.1), w, (wb + hd * 0) / 2 + 0.001, y1, w * 1.05, 0, dark, gable, K.SHINGLE, 0.4, K.SHINGLE);
    wins(W, [lerp(q[0][0], q[1][0], 0.3), lerp(q[0][1], q[1][1], 0.3)], [lerp(q[0][0], q[1][0], 0.7), lerp(q[0][1], q[1][1], 0.7)], 1, y1 + w * 0.15, 0.6, 0.85, trim);
  }
  // main roof
  const len2 = fb + hd, cb = (fb - hd) / 2, S = (a, b) => F(a, cb + b), side = (a, b) => F(b, cb + a);
  if (st === 'g') { roof(W, S, hw, len2 / 2, y1, hw * 0.78, 0, dark, id % 5 ? wall : gable, K.SHINGLE, 0.4, id % 5 ? K.SIDING : K.SHINGLE); const q = [F(0.9, fb + 0.06), F(-0.9, fb + 0.06)]; if ((q[1][1] - q[0][1]) * f[0] - (q[1][0] - q[0][0]) * f[1] < 0) q.reverse(); wins(W, q[0], q[1], 1, y1 + hw * 0.12, 0.8, 1.1, trim); }
  else if (st === 's') roof(W, side, len2 / 2, hw, y1, len2 / 2 * 0.6, 0, dark, wall, K.SHINGLE, 0.4, K.SIDING);
  else if (len2 / 2 >= hw) roof(W, S, hw, len2 / 2, y1, hw * steep, hw * 0.9, dark, wall); else roof(W, side, len2 / 2, hw, y1, len2 / 2 * steep, len2 / 2 * 0.9, dark, wall);
  if (st === 't') {   // a corner turret
    const c = F((hw - 0.5) * flip, fb - 0.2); W.lathe(...c, [[1.55, lo - 0.8], [1.55, y1 + 0.9]], 8, wall, K.SIDING, { p: 0.14 }); W.lathe(...c, [[1.95, y1 + 0.8], [0, y1 + 4.1]], 8, dark, K.SHINGLE);
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 6.283, d = [Math.cos(a), Math.sin(a)]; if (d[0] * f[0] + d[1] * f[1] < 0.1) continue; const R = 1.5, t = [-d[1] * 0.5, d[0] * 0.5], p = [c[0] + d[0] * R - t[0], c[1] + d[1] * R - t[1]], q = [c[0] + d[0] * R + t[0], c[1] + d[1] * R + t[1]]; const L = [p, q]; if ((q[1] - p[1]) * d[0] - (q[0] - p[0]) * d[1] < 0) L.reverse(); for (let k = 0; k < 2; k++) wins(W, L[0], L[1], 1, y0 + 0.8 + k * sh, 0.72, 1.6, trim); }
    W.solid(rect(c[0] - 1.3, c[1] - 1.3, c[0] + 1.3, c[1] + 1.3), y1, lo - 3);
  }
  { const c = F(-hw * 0.35 * flip, -hd * 0.3); W.post(...c, 0.62, y1, y1 + hw * 0.62 + 1.6, '#8A4A3A', K.BRICK); }
  // the porch: deck, posts, balusters, a low roof of its own
  if (pd) {
    const p0 = wing ? a0 : -hw, p1 = wing ? a1 : hw, D = box(p0, p1, fb, hd), yp = y0 - 0.08;
    W.wall([...D, D[0]], lo - 0.8, yp, brick, id % 2 ? K.BRICK : K.SIDING, { p: 0.2 }); W.cap(D, yp, '#8D8578', K.SIDING, { p: 0.12 }); W.solid(D, yp, lo - 3);
    const m = Math.max(2, Math.round((p1 - p0) / 2.6)), ph = yp + 2.6, at = Math.max(0, Math.min(m - 1, Math.floor((mid - p0) / (p1 - p0) * m))), X = (i) => lerp(p0 + 0.12, p1 - 0.12, i / m);
    for (let i = 0; i <= m; i++) W.post(...F(X(i), hd - 0.12), 0.15, yp, ph, trim);
    for (let i = 0; i < m; i++) if (i !== at) W.fence([F(X(i), hd - 0.12), F(X(i + 1), hd - 0.12)], 0.82, () => yp, { z: -0.82, post: null });
    for (const a of [p0 + 0.12, p1 - 0.12]) W.fence([F(a, hd - 0.12), F(a, fb + 0.05)], 0.82, () => yp, { z: -0.82, post: null });
    const t = (a, b, y) => { const q = F(a, b); return [q[0], y, q[1]]; }, e = 0.35;
    face(W, [t(p0 - e, hd + e, ph + 0.1), t(p1 + e, hd + e, ph + 0.1), t(p1 + e, fb, ph + 0.72), t(p0 - e, fb, ph + 0.72)], dark, K.SHINGLE);
    W.cap(orient([F(p0 - e, fb), F(p1 + e, fb), F(p1 + e, hd + e), F(p0 - e, hd + e)]), ph, '#D5D0C2', K.PLAIN, { up: false });
    { const L = [F(p1 + e, hd + e), F(p0 - e, hd + e)]; if ((L[1][1] - L[0][1]) * f[0] - (L[1][0] - L[0][0]) * f[1] < 0) L.reverse(); W.wall(L, ph, ph + 0.12, trim); }
    { const R = [F(p1 - 0.12, hd - 0.12), F(p0 + 0.12, hd - 0.12)]; W.fence(R, 0.34, () => ph - 0.36, { z: -0.34, post: null, solid: false }); }   // spindles under the eave
    const run = stairs(W, F, (X(at) + X(at + 1)) / 2, hd, yp, 1.35, id % 2 ? '#9A948A' : '#8B8378');
    for (const s of [-1, 1]) { const q = F(lerp(p0, p1, 0.5 + s * 0.36), hd + 0.9); W.shrub(...q, 0.6 + 0.3 * h, 0.8 + 0.5 * h, ['#41603A', '#4F6B3C', '#37553A', '#6A4A3F'][(id + s + 1) % 4]); }
    // a concrete path to the walk, some front yards behind white pickets (beyond 19 m another house stands between)
    const px = (X(at) + X(at + 1)) / 2, end = walk - 0.95;
    if (walk > 2.5 && walk < 19) W.path([F(px, hd + run), F(px, hd + end)], 1.15, '#A8A398', K.PAVE, 0.05, { p: 1.2 });
    for (const [a, b] of walk > 3.6 && walk < 19 ? [[-hw - 0.8, px - 0.75], [px + 0.75, hw + 0.8]] : []) {
      if (b - a < 1.2) continue;
      const L = [F(a, hd + end - 0.5), F(b, hd + end - 0.5)];
      if (!free(L)) continue;   // the walk bends into the yard here
      if (id % 3 === 2) { W.bar(L, 0.4, (x, z) => W.H(x, z) - 0.8, (x, z) => W.H(x, z) + 0.5, '#9A8F7E', K.STONE, { lidK: K.CONC }); W.solidBar(L, 0.4, (x, z) => W.H(x, z) + 0.5, (x, z) => W.H(x, z) - 2, { walkable: true }); } else if (id % 3) W.hedge([F(a, hd + end - 0.6), F(b, hd + end - 0.6)], 0.7, 0.75, ['#3F5B36', '#4B6540', '#35502F'][id % 5 % 3]);
      else if (walk < 9) W.fence([F(a, hd + end - 0.35), F(b, hd + end - 0.35)], 0.95, W.H, { z: -0.95, post: WHITE });
    }
  }
}

// An ordinary block: walls, rows of windows, flat roof behind a parapet. o: floors [[sill, height], ...], w, pitch, kind, kp, frame, glass [y0, y1, pitch] for shop fronts on the sides `shop`
function block(W, R, lo, hi, colour, o = {}) {
  R = orient(R); const n = R.length, k = o.kind ?? K.BRICK;
  W.wall([...R, R[0]], lo, hi, colour, k, { p: o.kp });
  W.cap(R, hi - (o.para ?? 0.5), o.lid || '#CFCBC0', K.FLAT);
  if (o.para !== 0) { const I = offset([...R, R[0]], -0.3, true).slice(0, n); W.wall([...I, I[0]].reverse(), hi - (o.para ?? 0.5) - 0.02, hi, '#B9B4A8'); for (let i = 0; i < n; i++) { const j = (i + 1) % n; W.quad([R[i][0], hi, R[i][1]], [I[i][0], hi, I[i][1]], [I[j][0], hi, I[j][1]], [R[j][0], hi, R[j][1]], o.cope || '#A7A196'); } }
  W.solid(R, hi, lo - 3);
  for (let i = 0; i < n; i++) {
    const p = R[i], q = R[(i + 1) % n], l = len(p, q); if (l < 2 || o.blind?.includes(i)) continue;
    if (o.shop?.includes(i)) { const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], a = [p[0] + u[0] * 0.5, p[1] + u[1] * 0.5], b = [q[0] - u[0] * 0.5, q[1] - u[1] * 0.5]; W.wall([a, b], o.glass[0], o.glass[1], o.frame || '#2b2d2f', K.GLASS, { out: 0.05, p: o.glass[2] || 1.6 }); if (o.only) continue; }
    for (const [y, h] of o.floors || []) if (!o.shop?.includes(i) || y > o.glass[1]) wins(W, p, q, Math.max(1, Math.floor(l / (o.pitch || 3))), y, o.w || 1.1, h, o.frame || WHITE);
  }
  return R;
}
const umbrella = (W, x, z, y, colour) => { W.tube([x, y, z], [x, y + 2.5, z], 0.03, 4, '#c9c5ba'); W.lathe(x, z, [[1.5, y + 2.1], [0, y + 2.65]], 8, colour); W.lathe(x, z, [[0, y + 2.08], [1.5, y + 2.09]], 8, colour); W.lathe(x, z, [[0.45, y + 0.72], [0.45, y + 0.76], [0, y + 0.76]], 8, '#3b3b39'); };
// bulbs on a wire between two points
const bulbs = (W, a, b, n) => { let q = a; for (let i = 1; i <= n; i++) { const t = i / n, p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 0.6 * Math.sin(Math.PI * t), lerp(a[2], b[2], t)]; W.tube(q, p, 0.012, 3, '#222'); if (i < n) W.lathe(p[0], p[2], [[0, p[1] - 0.12], [0.05, p[1] - 0.06], [0, p[1]]], 4, '#FFDFA0', K.GLOW, { p: 0.25 }); q = p; } };

// ---------------------------------------------------------------- Inman Park
async function north(W, ctx, { sign }) {
  walksOf(ctx);
  const H = W.H;
  for (const h of HOUSES) if (h[2] < 2340) { house(W, h); await W.breathe(); }
  // The old warehouse on the west side of Krog Street: white front on Edgewood, long painted wall, green metal roof at the south end
  {
    const A = [[3035.8, 2238], [3055.8, 2234], [3059.6, 2253.2], [3063.2, 2252.5], [3067.8, 2275.7], [3069.3, 2275.4], [3072.7, 2292.2], [3047, 2297.3]];
    W.wall([...A, A[0]], 24, 31.8, '#E4E0D6', K.BRICK, { p: 1 }); W.cap(A, 31.35, '#D9D6CC', K.FLAT); W.solid(A, 31.8, 21);
    const I = offset([...A, A[0]], -0.3, true).slice(0, 8); W.wall([...I, I[0]].reverse(), 31.3, 31.8, '#C9C5BA'); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; W.quad([A[i][0], 31.8, A[i][1]], [I[i][0], 31.8, I[i][1]], [I[j][0], 31.8, I[j][1]], [A[j][0], 31.8, A[j][1]], '#B9B4A8'); }
    wins(W, A[0], A[1], 6, 28.2, 1.2, 1.5, '#3a4348'); wins(W, A[1], A[2], 4, 28.2, 1.2, 1.5, '#3a4348');
    for (const [a, b, u] of [[A[3], A[4], 0], [A[5], A[6], 40]]) { W.wall([a, b], (x, z) => H(x, z) + 0.1, 31.2, '#D8D2C6', K.MURAL, { out: 0.04, p: 5, u0: u + 60, v0: 26.4 }); wins(W, a, b, 3, 29.7, 1.5, 0.9, '#54585a', K.WIN); }
    // stepped end wall and the two storey part at the back
    block(W, [[3033, 2238.6], [3043, 2236.6], [3045.4, 2249], [3035.4, 2251]], 25, 34.6, '#EDE9DF', { kp: 1, floors: [[31.9, 1.3]], pitch: 3.2, frame: '#39424a' });
    // south hall: gable east and west, loading dock open to the south
    const B = [[3072.7, 2292.2], [3080.6, 2290.6], [3085.1, 2312], [3051.7, 2318.7], [3047, 2297.3]], ew = [0.981, -0.197], mid = [3066, 2304.6], F = (a, b) => [mid[0] + ew[0] * b - ew[1] * a * 1, mid[1] + ew[1] * b + ew[0] * a];
    const E1 = [lerp(B[1][0], B[2][0], 0.8), lerp(B[1][1], B[2][1], 0.8)], on = (t) => [lerp(B[1][0], E1[0], t), lerp(B[1][1], E1[1], t)];
    W.wall([B[0], B[1], E1], 24, 32.3, '#8C8B75', K.CORR, { p: 3 }); W.wall([E1, B[2]], 24, 32.3, '#3E93AE', K.CORR, { p: 3 }); W.wall([E1, B[2]], (x, z) => H(x, z) + 0.1, 31, '#3E93AE', K.MURAL, { out: 0.04, p: 6.3, u0: 110, v0: 25.6 });
    W.wall([B[1], E1], (x, z) => H(x, z) + 0.05, (x, z) => H(x, z) + 2.9, '#8E8A7C', K.ART, { out: 0.05, p: 12, v0: 25.5 });   // Krog Street: painted as high as an arm reaches, old steel sashes over it
    wins(W, on(0.03), on(0.2), 1, 28.9, 2.6, 2, '#5d5c50', K.GLASS, { p: 0.5 }); wins(W, on(0.26), on(0.98), 4, 28.9, 2.9, 1.5, '#5d5c50', K.GLASS, { p: 0.5 }); wins(W, on(0.2), on(0.98), 4, 31.2, 2.3, 0.8, '#5d5c50', K.GLASS, { p: 0.46 });
    W.wall([B[3], B[4], B[0]], 24, 32.3, '#D5D0C4', K.BRICK, { p: 1 }); W.wall([B[2], B[3]], 24, 26.4, '#A7A196', K.CONC); W.wall([B[2], B[3]], 26.4, 30.6, '#14161a', K.GLASS, { out: -0.6, p: 3.4 }); W.wall([B[2], B[3]], 30.6, 32.3, '#587F86', K.CORR);
    wins(W, E1, B[2], 2, 29.4, 1.5, 1.3, '#39424a'); roof(W, F, 11.2, 17, 32.2, 3.5, 0, '#4F9A9B', '#86866F', K.SEAM, 0.5); W.solid(B, 35, 21);
    for (let i = 0; i <= 6; i++) W.post(lerp(B[2][0], B[3][0], i / 6), lerp(B[2][1], B[3][1], i / 6), 0.22, 26, 30.7, '#6A4B34');
    // the patio at the corner of Krog and DeKalb: slabs, hoops, lights on wires, chain link along the walk
    const y = H(3074, 2322); bulbs(W, [3083, 29.6, 2313.5], [3075, 29.4, 2329], 9); bulbs(W, [3072, 29.8, 2315.8], [3075, 29.4, 2329], 8); W.tube([3075, y - 0.5, 2329], [3075, 29.5, 2329], 0.07, 6, '#4b3a2c');
    W.sheet([[3051.5, 2319.5], [3084, 2313], [3086.4, 2327.5], [3070, 2333.5], [3053, 2338.5]], '#7D6A52', K.MULCH, 0.05); W.sheet([[3058, 2321.5], [3073, 2318.6], [3074.6, 2325], [3059.8, 2329]], '#A39B8B', K.CONC, 0.09); W.sheet([[3076, 2317], [3081, 2316], [3083, 2325], [3078.5, 2326.4]], '#958E80', K.CONC, 0.09);   // trodden earth and what is left of the slabs
    for (const q of [[3062, 2322], [3067, 2324], [3072, 2320]]) umbrella(W, q[0], q[1], H(...q), '#2F8C94');
    W.fence([[3084, 2313.4], [3086.2, 2327]], 1.5, H, { z: 11.5, post: '#2b2d2f' });
    // Edgewood corner: fenced yard with a yellow trailer
    W.fence([[3056.6, 2233], [3059.4, 2230.4], [3066.6, 2229], [3069.6, 2243]], 1.8, H, { z: 11.8, post: '#2b2d2f' });
    W.sheet([[3055.9, 2234.2], [3070, 2231.6], [3078.3, 2283.8], [3081.1, 2291.4], [3084.5, 2312.2], [3085.1, 2312], [3080.6, 2290.6], [3072.7, 2292.2], [3069.3, 2275.4], [3067.8, 2275.7], [3063.2, 2252.5], [3059.6, 2253.2]], '#9A9283', K.CONC, 0.04);   // worn concrete from the halls to the walk
    W.sheet([[3057.4, 2233.6], [3060, 2231], [3066.2, 2229.8], [3069.4, 2243], [3071.5, 2252], [3060.5, 2252.4]], '#857259', K.MULCH, 0.05);
    const t = orient([[3060.6, 2232.2], [3066.4, 2231], [3066.9, 2233.4], [3061.1, 2234.6]]), ty = Math.max(...t.map((p) => H(...p))); W.box(t, Math.min(...t.map((p) => H(...p))) - 0.1, ty + 2.5, '#E3A21E', K.CORR, { p: 2 }); W.solid(t, ty + 2.9, ty - 1);
  }
  await W.breathe();
  // White corner shop on the east side: glass to the corner, painted brick along Krog Street
  block(W, ring('corner'), 24.5, 31, '#E6E2D8', { kp: 1, lid: '#3F4042', shop: [0, 1, 2, 3].filter((i) => { const R = ring('corner'), p = R[i], q = R[(i + 1) % 4]; return (p[1] + q[1]) / 2 < 2224; }), glass: [26.7, 29.4, 1.7], floors: [[28.2, 1.1]], pitch: 5, w: 1.6, frame: '#2f3336', cope: '#2f3336' });
  { const R = orient([[3077.9, 2222.2], [3089.4, 2219.6], [3089.1, 2218.2], [3077.6, 2220.8]]); W.box(R, 29.5, 29.68, '#2f3336'); }
  {   // the big board at the corner of DeKalb Avenue, with a picture of our own
    const c = [3061, 2332.5], u = [0.42, 0.907], A = (d, o) => [c[0] + u[0] * d - u[1] * o, c[1] + u[1] * d + u[0] * o], y = H(...c), R = orient([A(-3.7, 0), A(3.7, 0), A(3.7, -0.35), A(-3.7, -0.35)]);
    for (const d of [-2.4, 2.4]) { W.post(...A(d, -0.6), 0.3, y - 0.5, y + 8.6, '#565a5c'); W.solid(orient([A(d - 0.2, -0.4), A(d + 0.2, -0.4), A(d + 0.2, -0.8), A(d - 0.2, -0.8)]), y + 8, y - 1, { walkable: false }); }
    W.box(R, y + 5.2, y + 8.7, '#D9D6CC'); W.box(orient([A(-3.7, 0.7), A(3.7, 0.7), A(3.7, 0), A(-3.7, 0)]), y + 5, y + 5.1, '#565a5c');
    for (const [o, L] of [[0.02, [A(-3.6, 0.03), A(3.6, 0.03)]], [1, [A(3.6, -0.38), A(-3.6, -0.38)]]]) W.wall(L.slice().reverse(), y + 5.3, y + 8.6, '#EDEAE0', K.MURAL, { p: 9, u0: 8.6 + 34 * o, v0: y + 4.4 });
  }
  // Krog's east side to DeKalb: bank, low painted wall, worn stairs, three metal sheds at the top
  {
    const L = [[3087.6, 2255], [3092, 2276], [3095.6, 2297.5]], M = [[3096.4, 2300.3], [3099, 2316], [3101.4, 2326.4]];
    {   // the walk under it bulges between the corners of the 5 m grid: rows of its own
      const A = [[2254, 3084.8], [2302.8, 3093.75], [2325.5, 3098.6]], B = [[2254, 3087.2], [2276, 3091.8], [2297.5, 3095.4], [2316, 3098.8], [2325.5, 3101.1]], n = 60, p = (i, f) => { const z = 2254 + (71.5 * i) / n, x = lerp(at(A, z), at(B, z), f); return [x, (ctx.ground.drawnAt?.(x, z) ?? W.H(x, z)) + 0.14, z]; };
      for (let i = 0; i < n; i++) for (const f of [0, 1 / 3, 2 / 3]) { const Q = [p(i, f), p(i + 1, f), p(i + 1, f + 1 / 3), p(i, f + 1 / 3)]; W.quad(...Q, '#8A5240', K.BRICK, { t: Q.map(([x, , z]) => [x, z]) }); }
    }
    // behind the wall ivy, leaves and bare earth, steep at first: up to the wall's top, level with the ground 8 m in
    const back = (x, z) => { const q = z < 2276 ? [L[0], L[1]] : z < 2299 ? [L[1], L[2]] : z < 2316 ? [M[0], M[1]] : [M[1], M[2]], t = (z - q[0][1]) / (q[1][1] - q[0][1]); return x - lerp(q[0][0], q[1][0], t); }, bank = (x, z) => H(x, z) + Math.max(0.06, 0.95 * (1 - back(x, z) / 8));
    for (const [R, c, k] of [[[[3087.8, 2255], [3092.2, 2276], [3095.4, 2295.5], [3103.4, 2294], [3100.2, 2274], [3096, 2254.6]], '#4E5A2E', K.LEAF], [[[3096.7, 2301.2], [3099.2, 2316], [3101.6, 2326], [3108, 2325], [3106.6, 2314], [3104.6, 2300]], '#5B5C33', K.LEAF]]) W.sheet(R, c, k, 0.06, { y: bank });
    (ctx.anchors.regionTrees ||= []).push(...[[3095, 2259, 0.72], [3099, 2266, 0.6], [3097, 2273, 0.8], [3101.5, 2280, 0.65], [3099, 2287, 0.78], [3103, 2293, 0.6], [3101, 2304, 0.72], [3105, 2310, 0.6], [3104, 2317, 0.7], [3107, 2323, 0.55]].flatMap(([x, z, s]) => [x, z, 0, s]));
    for (const q of [L, M]) { W.bar(q, 0.3, (x, z) => H(x, z) - 1.2, (x, z) => H(x, z) + 1, '#C2B28C', K.ART, { p: 14, lidK: K.CONC }); W.solidBar(q, 0.34, (x, z) => H(x, z) + 1, (x, z) => H(x, z) - 2); }
    const F = (a, b) => [3099.6 - b * 0.985 + a * 0.17, 2298.2 + b * 0.17 + a * 0.985]; stairs(W, F, 0, 0, H(3101, 2298), 1.9, '#8E5B49');
    for (const [x, z, w, d] of [[3115.5, 2306.5, 7.4, 3.4], [3112.6, 2313.4, 6, 3.2], [3113.2, 2320, 6, 3.2]]) { const g = H(x, z), G = (a, b) => [x + 0.985 * b + 0.17 * a, z - 0.17 * b + 0.985 * a], R = orient([G(-d, -w), G(d, -w), G(d, w), G(-d, w)]); W.wall([...R, R[0]], g - 1, g + 3.4, '#A8A79E', K.CORR, { p: 3 }); roof(W, G, d, w, g + 3.4, 1.1, 0, '#D6D6D0', '#A8A79E', K.SEAM, 0.25); W.solid(R, g + 4, g - 3); }
  }
  await W.breathe();
  // Edgewood Avenue School (1892): red brick on a stone base, tall windows in fours, a round arch over the door, long lawn to the street
  {
    const R = ring('school'), g = 28.6; W.wall([...R, R[0]], g - 1.5, 30.2, '#9C9484', K.STONE); W.wall([...R, R[0]], 30.2, 39.2, RED, K.BRICK); W.wall([...R, R[0]], 39.2, 39.75, WHITE, K.PLAIN, { out: 0.35 }); W.wall([...R, R[0]], 34.7, 34.95, '#A85A48', K.PLAIN, { out: 0.08 }); W.solid(R, 41, 26);
    const u = [0.98, -0.198], v = [0.198, 0.98], c = [3140.4, 2270.2], F = (a, b) => [c[0] + u[0] * a + v[0] * b, c[1] + u[1] * a + v[1] * b];
    for (const b of [-8.2, 8.2]) roof(W, (a2, b2) => F(b2, b + a2), 6.4, 13.6, 39.7, 4, 4, '#8E9496', RED, K.SEAM, 0.5);
    W.cap(orient([F(-13.4, -2.4), F(13.4, -2.4), F(13.4, 2.4), F(-13.4, 2.4)]), 40.3, '#8E9496', K.SEAM);
    for (const s of [-1, 1]) { const G = (a, b) => F(s * 9.2 + a, -11.4 + b); roof(W, G, 3.6, 2.9, 39.75, 2.3, 0, '#8E9496', WHITE, K.SEAM, 0.3); }   // the two small front gables
    for (let i = 0; i < 4; i++) {
      const p = R[i], q = R[(i + 1) % 4], m = [(p[0] + q[0]) / 2 - c[0], (p[1] + q[1]) / 2 - c[1]], front = m[0] * v[0] + m[1] * v[1] < -8, P = (t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
      for (const y of [31.2, 35.5]) { if (front) { wins(W, P(0.03), P(0.35), 4, y, 1, 2.5); wins(W, P(0.65), P(0.97), 4, y, 1, 2.5); if (y > 34) wins(W, P(0.38), P(0.62), 3, y, 1.1, 2.3); } else wins(W, P(0.04), P(0.96), 9, y, 1, 2.5); }
      if (front) {
        const a = F(0, -14.05), arch = [], dark = '#1c1714'; for (let k = 0; k <= 10; k++) { const t = Math.PI * k / 10; arch.push([2.3 * Math.cos(t), 32.1 + 2.2 * Math.sin(t)]); }
        const A = (x, y, d) => [a[0] + u[0] * x - v[0] * d, y, a[1] + u[1] * x - v[1] * d];
        for (let k = 0; k < 10; k++) { const [x0, h0] = arch[k], [x1, h1] = arch[k + 1]; W.quad(A(x0, 30.2, 0.03), A(x1, 30.2, 0.03), A(x1, h1, 0.03), A(x0, h0, 0.03), dark); W.quad(A(x0, h0, 0.07), A(x1, h1, 0.07), A(x1 * 1.25, 32.1 + (h1 - 32.1) * 1.25, 0.07), A(x0 * 1.25, 32.1 + (h0 - 32.1) * 1.25, 0.07), '#C9A08C'); }
        stairs(W, (x, b) => [a[0] + u[0] * x - v[0] * b, a[1] + u[1] * x - v[1] * b], 0, 0, 30.2, 4.6, '#A9A498');
        const w = []; for (let k = 0; k <= 5; k++) w.push(F(0, -17.6 - k * 7.8)); W.path(w, 2.6, '#B3A48F', K.PAVE, 0.06, { p: 1.5 });
        sign('EDGEWOOD AVENUE SCHOOL', [a[0] - v[0] * 0.06, 34.35, a[1] - v[1] * 0.06], [-u[0], -u[1]], 0.26, 0, '#9C5A4A');
      }
    }
  }
  await W.breathe();
  // Shops on Edgewood at Waddell: white row, yellow front, rough block along Waddell Street; a paved lot behind with a blue box
  const onNorth = (R, z) => R.map((p, i) => [(p[1] + R[(i + 1) % R.length][1]) / 2, i]).filter(([m]) => m < z).map(([, i]) => i);
  { const R = ring('row'); block(W, R, 24.5, 32.2, '#E8E5DC', { kp: 1, shop: onNorth(R, 2203), glass: [26.1, 29.4, 2.1], floors: [[30.3, 0.9]], pitch: 4.2, w: 1.6, frame: '#2f3538' }); }
  { const R = ring('dough'); block(W, R, 24.5, 31.5, '#A9957C', { kind: K.STONE, shop: onNorth(R, 2199), glass: [26, 29.2, 1.5], floors: [], frame: '#E9C23C', cope: '#8b7a64' });
    const n = onNorth(R, 2199)[0], p = R[n], q = R[(n + 1) % R.length], l = len(p, q), r = [(p[0] - q[0]) / l, (p[1] - q[1]) / l]; W.wall([p, q], 29.3, 31.2, '#F0C22E', K.PLAIN, { out: 0.06 }); sign('DOUGHNUTS', [(p[0] + q[0]) / 2 + (q[1] - p[1]) / l * 0.12, 30.05, (p[1] + q[1]) / 2 - (q[0] - p[0]) / l * 0.12], r, 0.62, 1, '#F0C22E'); }
  { const R = orient([[3152.6, 2229.2], [3163.2, 2225.6], [3164, 2228], [3153.4, 2231.6]]), y = H(3158, 2228); W.box(R, y, y + 2.6, '#3C6E9C', K.CORR, { p: 5, lidK: K.CORR }); W.solid(R, y + 2.6, y - 2); }
  // The small white restaurant across Waddell under its big trees: raised deck, rail, red umbrellas, round yellow sign
  {
    const R = [[3192.2, 2207.1], [3201.2, 2205.2], [3203, 2213.5], [3208.1, 2214.6], [3200.9, 2217], [3194.2, 2216.6]], g = H(3196, 2204); block(W, orient(R), 25.5, 30.9, '#EBE8DF', { kp: 1, floors: [[28.4, 1.1]], pitch: 3.4, w: 1.3, frame: '#2f3538', para: 0.3 });
    block(W, orient([[3198.6, 2196.6], [3203.5, 2193.1], [3206.6, 2205], [3201.4, 2205.3]]), 25.5, 30.4, '#EBE8DF', { kp: 1, floors: [[28, 1.3]], pitch: 2.4, w: 1.5, frame: '#2f3538', para: 0.3 });
    const D = orient([[3189.6, 2196.2], [3198.5, 2194], [3201, 2205.1], [3192, 2207]]), y = g + 0.75; W.box(D, g - 1.5, y, '#B9B2A5', K.CONC, { lid: '#7E6A55', lidK: K.SIDING, lidP: 0.14 }); W.solid(D, y, g - 3); W.fence([D[0], D[1], D[2], D[3], D[0]].slice(0, 4), 1, () => y, { post: '#4a3a30' });
    for (const q of [[3193, 2198.6], [3196.6, 2197.8], [3194.2, 2203.2]]) umbrella(W, q[0], q[1], y, '#B3262B');
    const c = [3192.9, 2210.4]; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 1) / 12 * 6.283, p = (t, r) => [c[0] - 0.12 - 0.19 * 0 + Math.cos(t) * r * 0.2, 29.2 + Math.sin(t) * r, c[1] + Math.cos(t) * r * 0.98]; W.tri([c[0] - 0.12, 29.2, c[1]], p(a, 0.95), p(b, 0.95), '#EFC23A'); }
    sign('BOCCALUPA', [c[0] - 0.2, 29.05, c[1]], [0.2, 0.98], 0.24, 1, '#EFC23A');
  }
  await W.breathe();
  block(W, ring('block'), 26.5, 35.9, '#ECEAE3', { kind: K.FLAT, floors: [[28.9, 1.5], [32.2, 1.5]], pitch: 4.4, w: 1.7, frame: '#25282a' });
  block(W, ring('flats'), 27, 33.7, '#E5E2D8', { kp: 1, floors: [[30, 1.7]], pitch: 4, w: 2, frame: '#2f3538' });
  block(W, ring('white15'), 28.5, 42.5, '#EFEDE6', { kind: K.FLAT, floors: [[31, 1.8], [34, 1.8], [37, 1.8], [39.9, 1.6]], pitch: 3.6, w: 1.9, frame: '#2a2d30' });
  block(W, ring('co'), 25, 31.2, '#A0644E', { floors: [[27.4, 1.7]], pitch: 3.2, w: 1.9, frame: '#d8d4c8' });
  { const R = ring('longshed'), g = 29.3; W.wall([...R, R[0]], g - 1.5, 32, '#B8AE98', K.BRICK, { p: 1 }); const c = [3157.2, 2296.4]; roof(W, (a, b) => [c[0] + 0.97 * a + 0.2 * b, c[1] - 0.2 * a + 0.98 * b], 4.2, 13, 32, 1.6, 0, '#9FA39B', '#B8AE98', K.SEAM, 0.3); W.solid(R, 33, 26); }
  // 1055 DeKalb Avenue, the old store at Waddell: cream painted block, round-headed windows, red door, red-brown metal roof
  {
    const R = ring('stone'), cream = '#D9C99A', c = R.reduce((s, p) => [s[0] + p[0] / R.length, s[1] + p[1] / R.length], [0, 0]); W.wall([...R, R[0]], 27.5, 36.4, cream, K.BRICK, { p: 0.8 }); W.solid(R, 37, 25); W.wall([...R, R[0]], 32.7, 33, '#8c8474', K.PLAIN, { out: 0.07 });
    const long = R.map((p, i) => [len(p, R[(i + 1) % R.length]), i]).sort((a, b) => b[0] - a[0])[0], p = R[long[1]], q = R[(long[1] + 1) % R.length], u = [(q[0] - p[0]) / long[0], (q[1] - p[1]) / long[0]], hw = 506 / long[0] / 2;
    roof(W, (a, b) => [c[0] + u[0] * b - u[1] * a, c[1] + u[1] * b + u[0] * a], hw, long[0] / 2, 36.4, 3.3, 5, '#6E3B33', cream, K.SEAM, 0.5);
    for (let i = 0; i < R.length; i++) {
      const a = R[i], b = R[(i + 1) % R.length], l = len(a, b); if (l < 5) continue; const n = Math.round(l / 3.4); wins(W, a, b, n, 33.6, 1, 1.8, '#4b4a40'); wins(W, a, b, n, 29.9, 1.15, 1.9, '#4b4a40');
      const d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], o = [d[1] * 0.07, -d[0] * 0.07];
      for (let k = 0; k < n; k++) { const m = l * (k + 0.5) / n, X = (x, y) => [a[0] + d[0] * (m - x) + o[0], y, a[1] + d[1] * (m - x) + o[1]]; for (let j = 0; j < 6; j++) { const t0 = Math.PI * j / 6, t1 = Math.PI * (j + 1) / 6, s = (t, r) => X(Math.cos(t) * r, 31.8 + Math.sin(t) * r); W.quad(s(t0, 0.58), s(t0, 0.82), s(t1, 0.82), s(t1, 0.58), '#5f5d50'); if (Math.sin(t0) + Math.sin(t1) > 0) W.quad(s(t0, 0.02), s(t0, 0.58), s(t1, 0.58), s(t1, 0.02), '#14181a'); } }
      if (l > 20 && d[1] > 0.5) { const m = l * 0.86, X = (x, y) => [a[0] + d[0] * (m + x) + o[0] * 1.4, y, a[1] + d[1] * (m + x) + o[1] * 1.4]; W.quad(X(0.55, 29.4), X(-0.55, 29.4), X(-0.55, 31.7), X(0.55, 31.7), '#8E1F1A', K.PLAIN); }
    }
  }
  await W.breathe();
  // brick flats behind their iron fence west of Spruce Street
  for (const k of ['br1', 'br2', 'br3', 'br4']) {
    const R = ring(k), c = R.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]), e = len(R[0], R[1]) > len(R[1], R[2]) ? [R[0], R[1]] : [R[1], R[2]], l = len(...e), u = [(e[1][0] - e[0][0]) / l, (e[1][1] - e[0][1]) / l], hw = (len(R[0], R[1]) + len(R[1], R[2]) - l) / 2;
    W.wall([...R, R[0]], 29.5, 41, '#93513F', K.BRICK); W.wall([...R, R[0]], 34.1, 34.35, '#D8CDB8', K.PLAIN, { out: 0.06 }); W.solid(R, 41, 27);
    for (let i = 0; i < 4; i++) for (const y of [31.9, 35, 38.1]) wins(W, R[i], R[(i + 1) % 4], Math.max(2, Math.round(len(R[i], R[(i + 1) % 4]) / 3.3)), y, 1.2, 1.7);
    roof(W, (a, b) => [c[0] + u[0] * b - u[1] * a, c[1] + u[1] * b + u[0] * a], hw, l / 2, 41, 2.3, hw * 0.9, '#8F9292', '#93513F', K.SHINGLE, 0.5); await W.breathe();
  }
  { const L = [[3237, 2296], [3278, 2286.6], [3322, 2277]], M = [[3328, 2268], [3326, 2259.8]], M2 = [[3322.9, 2247.4], [3318, 2228]]; for (const q of [L, M, M2])   // (open at Inman Mews Drive)
      W.fence(q, 1.5, H); }
  // the Motor Works: low white halls with red tile lanterns, painted walls on DeKalb Avenue
  for (const [k, hi] of [['mw1', 33.4], ['mw2', 35]]) { const R = ring(k); block(W, R, 27.5, hi, '#E4E0D4', { kp: 1, floors: [[hi - 2.2, 1.2]], pitch: 4.6, w: 2.6, frame: '#3a4144' }); const i = R.map((p, j) => [(p[1] + R[(j + 1) % R.length][1]) / 2, j]).sort((a, b) => b[0] - a[0])[0][1], p = R[i], q = R[(i + 1) % R.length]; W.wall([p, q], (x, z) => H(x, z), hi - 0.4, '#D8D2C6', K.MURAL, { out: 0.07, p: hi - 31, u0: 300 + hi, v0: 31.3 }); }
  for (const [x, z, hw, l, a] of [[3350, 2237.8, 2.6, 10, 1.37], [3375, 2237, 2.6, 13, 1.4], [3371, 2219, 2.6, 9, 0.17]]) { const c = Math.cos(a), s = Math.sin(a), F = (p, q) => [x + c * q - s * p, z + s * q + c * p], R = orient([F(-hw, -l), F(hw, -l), F(hw, l), F(-hw, l)]); W.wall([...R, R[0]], 32.4, 35.6, '#D9D4C6', K.GLASS, { p: 1.2 }); roof(W, F, hw, l, 35.6, 1.5, 1.6, '#B4583F', '#D9D4C6', K.SEAM, 0.4); }
  await W.breathe();
  // Edge on the BeltLine: five storeys of white and dark grey panels over a glass base
  {
    const R = ring('edge'); W.wall([...R, R[0]], 23.5, 28.6, '#3A3D40', K.GLASS, { p: 2.2 }); W.solid(R, 42.6, 20); W.cap(R, 42.3, '#D5D2C8', K.FLAT);
    let m = 0; for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length], l = len(p, q), n = Math.max(1, Math.round(l / 8.4)); for (let k = 0; k < n; k++, m++) { const a = [lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)], b = [lerp(p[0], q[0], (k + 1) / n), lerp(p[1], q[1], (k + 1) / n)], dark = m % 3 === 1; W.wall([a, b], 28.6, dark ? 41.9 : 42.9, dark ? '#4A4E52' : '#E6E4DD', K.FLAT, { out: dark ? 0.02 : 0.25 }); if (l / n > 4) for (const y of [29.5, 32.9, 36.3, 39.6]) { const o = dark ? 0.02 : 0.25, d = [(b[1] - a[1]) / (l / n) * o, -(b[0] - a[0]) / (l / n) * o], A = [a[0] + d[0], a[1] + d[1]], B = [b[0] + d[0], b[1] + d[1]]; wins(W, A, B, dark ? 1 : 2, y, dark ? 3.2 : 1.6, 2.1, '#2b2e31'); if (dark) { const F = (x, z) => 0 * (x + z) + y - 0.3, L = offset([[lerp(A[0], B[0], 0.22), lerp(A[1], B[1], 0.22)], [lerp(A[0], B[0], 0.78), lerp(A[1], B[1], 0.78)]], 1.2); W.fence(L, 1, F, { post: null, solid: false }); W.box(orient([...L, [lerp(A[0], B[0], 0.78), lerp(A[1], B[1], 0.78)], [lerp(A[0], B[0], 0.22), lerp(A[1], B[1], 0.22)]]), y - 0.5, y - 0.3, '#8b8d8e'); } } } if (i % 4 === 0) await W.breathe(); }
  }
  for (const [k, c] of [['townA', '#B8A88E'], ['townB', '#8E9AA0']]) block(W, ring(k), 25, 38, c, { kind: K.SIDING, kp: 0.18, floors: [[28.4, 1.7], [31.6, 1.7], [34.8, 1.7]], pitch: 3, w: 1.1, frame: WHITE });
  void ctx; void IRON;
}

// ---------------------------------------------------------------- Cabbagetown
async function south(W, ctx, { sign }) {
  walksOf(ctx);
  const H = W.H;
  for (const h of HOUSES) if (h[2] > 2340) { house(W, h); await W.breathe(); }
  // 97 Estoria, the bar at the corner of Wylie Street: low, dark blue, painted all round, stone pier at the corner, terrace under the trees
  {
    const R = ring('bar'), N = [R.map((p, i) => [(p[1] + R[(i + 1) % 4][1]) / 2, i]).sort((a, b) => a[0] - b[0])[0][1]][0], blue = '#2B2F72';
    W.wall([...R, R[0]], 22.5, 28.9, blue, K.ART, { p: 70, v0: 24.6 }); W.cap(R, 28.5, '#6B6A68', K.FLAT); W.solid(R, 28.9, 20);
    for (const [y, c] of [[28.55, '#D8D3C6'], [28.25, '#B33A34'], [27.95, '#E59A3A']]) W.wall([...R, R[0]], y, y + 0.22, c, K.PLAIN, { out: 0.05 });
    const p = R[N], q = R[(N + 1) % 4], e = R[(N + 2) % 4], P = (t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)], Q = (t) => [lerp(q[0], e[0], t), lerp(q[1], e[1], t)];
    wins(W, P(0.5), P(0.86), 2, 25.3, 2, 1.8, '#191a1c'); wins(W, Q(0.1), Q(0.6), 3, 25.7, 1.7, 1.7, '#191a1c');
    W.wall([P(0.36), P(0.43)], 24.2, 26.6, '#B33A34', K.PLAIN, { out: 0.08 });
    const c = [q[0] - 0.1, q[1] + 0.3]; W.box(rect(c[0] - 0.55, c[1] - 0.55, c[0] + 0.55, c[1] + 0.55), 23, 27.6, '#8D8474', K.STONE); W.solid(rect(c[0] - 0.55, c[1] - 0.55, c[0] + 0.55, c[1] + 0.55), 27.6, 21);
    const n = [(q[1] - p[1]) / len(p, q), -(q[0] - p[0]) / len(p, q)], m = P(0.8), r = [(p[0] - q[0]) / len(p, q), (p[1] - q[1]) / len(p, q)];
    W.box(orient([[m[0] - r[0] * 2 + n[0] * 0.1, m[1] - r[1] * 2 + n[1] * 0.1], [m[0] + r[0] * 2 + n[0] * 0.1, m[1] + r[1] * 2 + n[1] * 0.1], [m[0] + r[0] * 2 + n[0] * 0.4, m[1] + r[1] * 2 + n[1] * 0.4], [m[0] - r[0] * 2 + n[0] * 0.4, m[1] - r[1] * 2 + n[1] * 0.4]]), 28.6, 29.7, '#E58A2E');
    sign('97 ESTORIA', [m[0] + n[0] * 0.43, 28.98, m[1] + n[1] * 0.43], r, 0.5, 0, '#2E8C96');
    for (const [x, z] of [[3114, 2503], [3118.5, 2507], [3113.5, 2510.5], [3120, 2501.5], [3119, 2512]]) umbrella(W, x, z, H(x, z), '#35A0A8');
    W.sheet([[3110, 2499.5], [3124.8, 2497.6], [3124.6, 2515], [3110, 2515]], '#9A8B76', K.MULCH, 0.05); W.fence([[3124.8, 2499.2], [3110.6, 2503], [3110.6, 2515.6], [3124.4, 2515.8]], 1.1, H);
    bulbs(W, [3125, 28, 2498], [3111, 28, 2502], 8); bulbs(W, [3125, 28, 2506], [3111, 28, 2508], 8); for (const q2 of [[3111, 2502], [3111, 2508]]) W.tube([q2[0], H(...q2) - 0.3, q2[1]], [q2[0], 28.1, q2[1]], 0.06, 5, '#4b3a2c');
  }
  await W.breathe();
  block(W, ring('church'), 19.2, 28.4, '#EAE8E0', { kind: K.SIDING, kp: 0.16, floors: [[22.4, 1.7], [25.6, 1.5]], pitch: 3.6, w: 1, lid: '#3C3C3E', frame: '#3A3D44' });
  { const R = ring('apt761'); block(W, R, 27.2, 35.3, '#D9D7D0', { kind: K.SIDING, kp: 0.16, floors: [[30.2, 1.5], [33, 1.5]], pitch: 3, w: 1.1, lid: '#77797A', frame: '#4b5054' }); }
  // brick lofts around Pearl, Wylie and Field Streets: three storeys, white roofs, iron balconies, a stone wall with a fence at the walk
  for (const [k, lo, hi] of [['l1', 28, 41.6], ['l2', 29.5, 42.4], ['l3', 31, 43.4], ['l4', 31.5, 44.6], ['l5', 28.8, 41.6], ['l6', 29, 41.9], ['l7', 30, 43.2], ['l8', 31, 43.6]]) {
    const R = block(W, ring(k), lo, hi, '#8F4C3A', { floors: [0, 1, 2].map((i) => [hi - 9.8 + i * 3.15, 1.9]), pitch: 3.5, w: 1.7, frame: '#5A6B62', cope: '#D6D1C4' });
    const s = R.map((p, i) => [len(p, R[(i + 1) % R.length]), i]).sort((a, b) => b[0] - a[0]);
    for (const [l, i] of s.slice(0, 2)) for (let f = 1; f < 3; f++) for (let j = 0; j < Math.floor(l / 10); j++) { const p = R[i], q = R[(i + 1) % R.length], t = (j + 0.5) / Math.floor(l / 10), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], c = [lerp(p[0], q[0], t), lerp(p[1], q[1], t)], A = [c[0] - d[0] * 1.7, c[1] - d[1] * 1.7], B = [c[0] + d[0] * 1.7, c[1] + d[1] * 1.7], O = offset([A, B], 1.4), y = hi - 10.1 + f * 3.15; W.box(orient([A, B, O[1], O[0]]), y - 0.18, y, '#4a4d4e'); W.fence([A, O[0], O[1], B], 1, () => y, { post: null, solid: false }); }
    await W.breathe();
  }
  for (const L of [[[3258.6, 2466], [3259.2, 2513]], [[3262, 2462.5], [3300, 2451.5], [3346, 2445.5]]]) {
    W.bar(L, 0.4, (x, z) => H(x, z) - 1.6, (x, z) => H(x, z) + 0.85, '#8E8475', K.STONE, { lidK: K.CONC }); W.fence(L, 1.3, (x, z) => H(x, z) + 0.85, { solid: false }); W.solidBar(L, 0.45, (x, z) => H(x, z) + 2.1, (x, z) => H(x, z) - 2);
    for (let i = 0; i < L.length - 1; i++) { const l = len(L[i], L[i + 1]), n = Math.round(l / 9); for (let k = 0; k <= n; k++) { const x = lerp(L[i][0], L[i + 1][0], k / n), z = lerp(L[i][1], L[i + 1][1], k / n); W.post(x, z, 0.62, H(x, z) - 1, H(x, z) + 2.35, '#8F4C3A', K.BRICK); } }
  }
  for (const k of ['g1', 'g2', 'club']) block(W, ring(k), 30, k === 'club' ? 37 : 35.1, '#8F4C3A', { floors: k === 'club' ? [[33, 1.8]] : [], pitch: 4, w: 2, frame: '#5A6B62' });
  await W.breathe();
  // The Fulton cotton mill (1881 on) at the end of Wylie Street: five brick floors of wide green windows, two tall stacks (places and 45 m est.)
  {
    const R = orient([[2706, 2668], [2673, 2680], [2654, 2627], [2648, 2611], [2637, 2581], [2669, 2569], [2676, 2588], [2683, 2585], [2688, 2597], [2681, 2599], [2696, 2641]]), lo = 20, hi = 49.5;
    W.wall([...R, R[0]], lo, hi, '#8A4A39', K.BRICK); W.wall([...R, R[0]], hi - 0.9, hi, '#6E3A2E', K.BRICK, { out: 0.35 }); W.cap(R, hi - 0.05, '#DDD9CE', K.FLAT); W.solid(R, hi, 15);
    for (let i = 0; i < R.length; i++) { const l = len(R[i], R[(i + 1) % R.length]); if (l > 6) for (let f = 0; f < 5; f++) wins(W, R[i], R[(i + 1) % R.length], Math.round(l / 3.5), 28 + f * 4.15, 2, 2.6, '#3F6B60'); }
    { const t = [[2684, 2608], [2690, 2606], [2692, 2612], [2686, 2614]]; W.box(orient(t), hi - 0.5, hi + 5, '#8A4A39', K.BRICK); roof(W, (a, b) => [2688 + a, 2610 + b], 3.4, 3.4, hi + 5, 1.6, 3.2, '#B0563E', '#8A4A39', K.SHINGLE, 0.6); }
    for (const [x, z] of [[2640, 2633], [2648, 2657]]) { W.lathe(x, z, [[2.5, 20], [2.1, 40], [1.55, 70.5], [1.9, 71.4], [1.9, 72.6], [1.5, 72.8]], 12, '#8E4B39', K.BRICK); W.solid(rect(x - 1.9, z - 1.9, x + 1.9, z + 1.9), 72, 15, { walkable: false }); }
    // pictures in panels along Carroll Street, our own
    const L = [[2702, 2611], [2712, 2642]], n = 9; for (let i = 0; i < n; i++) { const a = [lerp(L[0][0], L[1][0], i / n), lerp(L[0][1], L[1][1], i / n)], b = [lerp(L[0][0], L[1][0], (i + 0.86) / n), lerp(L[0][1], L[1][1], (i + 0.86) / n)], g = H(...a); if (b[1] > 2639) break; W.bar([a, b], 0.12, g - 0.5, g + 2.1, ['#2E77B0', '#E0A52C', '#B7413A', '#3E9A6B', '#8B4E9C'][i % 5], K.ART, { p: 66 + i }); W.post(...b, 0.4, g - 0.5, g + 2.4, '#596066', K.BRICK); W.solidBar([a, b], 0.3, g + 2.1, g - 2); }
  }
  // hedges and low stone walls where the lots stand over the walk
  for (const [L, h, c] of [[[[3183, 2480.4], [3196, 2476.4]], 0.9, '#3F5B36'], [[[3206, 2473.6], [3232, 2465.6]], 0.8, '#48633A'], [[[3013, 2532.6], [3027, 2529]], 0.7, '#4B6540']]) if (free(L)) W.hedge(L, 0.9, h, c);
  void ctx;
}

export const town = [north, south];
