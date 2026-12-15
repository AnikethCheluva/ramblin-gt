// What Pemberton Place and the Center for Civil and Human Rights share: a small writer of walls, roofs, ground sheets and
// signs into one mesh, and the one material that paints them. Vertex data aT = (u, v, kind, p): metres along and up a
// face (world x, z on flat things), which pattern, and that pattern's own number (a pitch, a colour of letters).
import * as THREE from 'three';

export const K = { PLAIN: 0, STONE: 1, RIB: 2, GLASS: 3, FROST: 4, SCRIM: 5, BRICK: 6, SOFFIT: 7, ROOF: 8, COPPER: 9, STRIPS: 10, FINS: 11, SIGN: 12, PAVE: 13, HERRING: 14,
  MULCH: 15, LEAF: 16, WATER: 17, GATE: 18, SHUTTER: 19, AWNING: 20, DECK: 21, STALLS: 22, GLOW: 23, SEDUM: 24, SWIRL: 25 };

// Every word in this area, in plain type on one 512 px canvas: [text, row, first column, columns (of 512)].
const WORDS = [['TICKETS', 0, 0, 170], ['ENTRANCE', 0, 180, 190], ['PARKING', 0, 380, 128], ['World of Coca-Cola', 1, 0, 400], ['P', 1, 420, 40], ['CENTER FOR CIVIL AND HUMAN RIGHTS', 2, 0, 512], ['Shirley', 3, 0, 120], ['Clarke', 3, 130, 110],
  ['Franklin', 3, 250, 130], ['Pavilion', 3, 390, 120], ['Arthur M. Blank', 4, 0, 250], ['Inspiration Hall', 4, 260, 250], ['BOTTLE CAP CAFE', 5, 0, 300], ['RESTROOMS', 5, 310, 200], ['JOHN STITH PEMBERTON', 6, 0, 400], ['PEMBERTON PLACE', 7, 0, 320]];
const ASPECT = {};
function letters() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  for (const [t, row, x, w] of WORDS) {
    g.font = 'bold 46px Helvetica, Arial, sans-serif';
    const n = g.measureText(t).width, s = Math.min(1, (w - 6) / n);
    g.setTransform(s, 0, 0, 1, x + 3, row * 64 + 47); g.fillText(t, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
    ASPECT[t] = { x: (x + 1) / 512, w: (n * s + 4) / 512, y: 1 - (row * 64 + 62) / 512, h: 60 / 512, a: (n + 4) / 60 };   // a: width of a box 1 high
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace; tex.format = THREE.RedFormat; tex.anisotropy = 4;
  tex.onUpdate = () => { cv.width = cv.height = 1; };   // painted once: after its upload the canvas only holds memory
  return tex;
}

export const lerp = (a, b, t) => a + (b - a) * t;
export const at = (T, x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) return lerp(T[i - 1][1], T[i][1], (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; };
export const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export const circle = (x, z, r, n = 16, rz = r) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 2 * Math.PI), z + rz * Math.sin(i / n * 2 * Math.PI)]);
export const turned = (x, z, hw, hd, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([a, b]) => [x + a * c - b * s, z + a * s + b * c]); };
export const orient = (R) => { let a = 0; R.forEach((p, i) => { const q = R[(i + 1) % R.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a < 0 ? R.slice().reverse() : R; };
// A smooth line through L, points about `step` apart.
export function curve(L, step, closed = false) {
  const P = [], N = L.length, g = (i) => (closed ? L[(i + N) % N] : L[Math.max(0, Math.min(N - 1, i))]);
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < n; k++) { const t = k / n; P.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); }
  }
  if (!closed) P.push(L[N - 1]);
  return P;
}
// L moved d metres to its outer side (dz, -dx)
export function offset(L, d, closed = false) {
  const n = L.length;
  return L.map((p, i) => {
    const a = closed ? L[(i + n - 1) % n] : L[Math.max(0, i - 1)], b = closed ? L[(i + 1) % n] : L[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] + (b[1] - a[1]) / l * d, p[1] - (b[0] - a[0]) / l * d];
  });
}
// the part of the polygon p where f >= 0
function cut(p, f) {
  const o = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], fa = f(a), fb = f(b);
    if (fa >= 0) o.push(a);
    if ((fa > 1e-6 && fb < -1e-6) || (fa < -1e-6 && fb > 1e-6)) { const t = fa / (fa - fb); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return o;
}

let shared = null;   // one material for both landmarks
export function writer(ctx, key, mats) {   // mats: { mat, fence } of another place (src/eastside/tunnel_paint.js)
  const { look, collide } = ctx, T = ctx.terrain, H = T.heightAt;
  mats ||= shared ||= paint(look);
  const P = [], N = [], C = [], A = [], I = [], cols = new Map(), F = { P: [], N: [], A: [], I: [] };
  const col = (h) => { let c = cols.get(h); if (!c) { c = look.lin(h); cols.set(h, c = [c.r, c.g, c.b]); } return c; };
  let nv = 0, ids = 0;
  const vert = (p, n, c, u, v, k, w) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(c[0], c[1], c[2]); A.push(u, v, k, w); return nv++; };
  const normal = (a, b, c) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...n); return l < 1e-6 ? null : n.map((v) => v / l); };
  const num = (f, p, i) => (typeof f === 'function' ? f(p[0], p[1], i) : Array.isArray(f) ? f[i] : f);
  const W = {
    H, foot: (x, z) => H(x, z) - .6,
    // four corners, counter-clockwise from outside; t: their [u, v]; nn: their normals on a round wall
    quad(a, b, c, d, colour, k = 0, o = {}) {
      const n = normal(a, b, c) || normal(a, c, d); if (!n) return;
      const w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), t = o.t || [[0, 0], [w, 0], [w, h], [0, h]], q = col(colour), nn = o.nn || [n, n, n, n], p = o.p || 0;
      const i = vert(a, nn[0], q, t[0][0], t[0][1], k, p); vert(b, nn[1], q, t[1][0], t[1][1], k, p); vert(c, nn[2], q, t[2][0], t[2][1], k, p); vert(d, nn[3], q, t[3][0], t[3][1], k, p);
      I.push(i, i + 1, i + 2, i, i + 2, i + 3);
    },
    tri(a, b, c, colour, k = 0, p = 0) { const n = normal(a, b, c); if (!n) return; const q = col(colour), i = vert(a, n, q, a[0], a[2], k, p); vert(b, n, q, b[0], b[2], k, p); vert(c, n, q, c[0], c[2], k, p); I.push(i, i + 1, i + 2); },
    // A wall along the line L, outside on its side (dz, -dx): a ring with positive area has its outside out.
    // lo, hi: heights (number, list or function(x, z, i)); out / outHi: metres moved outward at the foot / top; top: another line for the top; mirror: u grows to the right as seen from outside.
    wall(L, lo, hi, colour, k = 0, o = {}) {
      const n = L.length, no = L.map((_, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l]; });
      let s = o.u0 || 0; const m = o.mirror ? -1 : 1, v0 = o.v0 || 0, e = o.out || 0, f = o.outHi ?? e, M = o.top || L;
      for (let i = 0; i < n - 1; i++) {
        const p = L[i], q = L[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1e-4) continue;
        const d = [(q[1] - p[1]) / l, 0, -(q[0] - p[0]) / l], np = o.round ? no[i] : d, nq = o.round ? no[i + 1] : d, y0 = num(lo, p, i), y1 = num(lo, q, i + 1), y2 = num(hi, q, i + 1), y3 = num(hi, p, i), mp = M[i], mq = M[i + 1];
        W.quad([q[0] + nq[0] * e, y1, q[1] + nq[2] * e], [p[0] + np[0] * e, y0, p[1] + np[2] * e], [mp[0] + np[0] * f, y3, mp[1] + np[2] * f], [mq[0] + nq[0] * f, y2, mq[1] + nq[2] * f], colour, k,
          { p: o.p, t: [[m * (s + l), y1 - v0], [m * s, y0 - v0], [m * s, y3 - v0], [m * (s + l), y2 - v0]], nn: o.round && !o.top ? [nq, np, np, nq] : null });
        s += l;
      }
    },
    // flat or sloping lid; up = false: an underside
    cap(R, y, colour, k = 0, o = {}) {
      const f = THREE.ShapeUtils.triangulateShape(R.map((p) => new THREE.Vector2(p[0], p[1])), (o.holes || []).map((h) => h.map((p) => new THREE.Vector2(p[0], p[1])))), Q = [R, ...(o.holes || [])].flat(), up = o.up ?? true;
      const pt = (p, i) => [p[0], num(y, p, i), p[1]];
      for (const [i, j, m] of f) { const a = pt(Q[i], i); let b = pt(Q[j], j), d = pt(Q[m], m); if (((b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]) > 0) !== up) [b, d] = [d, b]; W.tri(a, b, d, colour, k, o.p || 0); }
    },
    box(R, y0, y1, colour, k = 0, o = {}) { R = orient(R); W.wall([...R, R[0]], y0, y1, colour, k, o); W.cap(R, typeof y1 === 'function' ? y1 : Array.isArray(y1) ? Math.max(...y1) : y1, o.lid || colour, o.lidK ?? 0, { p: o.lidP }); },
    // a wall with two faces, ends and a top, t thick, centred on L
    bar(L, t, y0, y1, colour, k = 0, o = {}) {
      const a = offset(L, t / 2), b = offset(L, -t / 2), n = L.length - 1, hi = (i) => num(y1, L[i], i), lo = (i) => num(y0, L[i], i);
      W.wall(a, (x, z, i) => lo(i), (x, z, i) => hi(i), colour, k, o); W.wall(b.slice().reverse(), (x, z, i) => lo(n - i), (x, z, i) => hi(n - i), colour, k, o);
      for (let i = 0; i < n; i++) W.quad([a[i][0], hi(i), a[i][1]], [b[i][0], hi(i), b[i][1]], [b[i + 1][0], hi(i + 1), b[i + 1][1]], [a[i + 1][0], hi(i + 1), a[i + 1][1]], o.lid || colour, o.lidK || 0);
      if (!o.open) { W.wall([b[0], a[0]], lo(0), hi(0), colour, k, o); W.wall([a[n], b[n]], lo(n), hi(n), colour, k, o); }
    },
    // the same as a closed ring of posts' width: seat walls, planters
    ringBar(R, t, y0, y1, colour, k = 0, o = {}) { R = orient(R); W.bar([...R, R[0]], t, y0, y1, colour, k, { open: true, ...o }); },
    // turned shape: profile [[r, y], ...] from the foot up
    lathe(x, z, prof, n, colour, k = 0, o = {}) {
      for (let j = 0; j < prof.length - 1; j++) {
        const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1, ny = (r0 - r1) / l, nr = (y1 - y0) / l;
        for (let i = 0; i < n; i++) {
          const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), na = [ca * nr, ny, sa * nr], nb = [cb * nr, ny, sb * nr];
          if (!r1) { const q = col(colour), j0 = vert([x + cb * r0, y0, z + sb * r0], nb, q, b * r0, y0, k, o.p || 0); vert([x + ca * r0, y0, z + sa * r0], na, q, a * r0, y0, k, o.p || 0); vert([x, y1, z], [0, 1, 0], q, a * r0, y1, k, o.p || 0); I.push(j0, j0 + 1, j0 + 2); continue; }
          W.quad([x + cb * r0, y0, z + sb * r0], [x + ca * r0, y0, z + sa * r0], [x + ca * r1, y1, z + sa * r1], [x + cb * r1, y1, z + sb * r1], colour, k, { p: o.p, t: [[b * r0, y0], [a * r0, y0], [a * r0, y1], [b * r0, y1]], nn: [nb, na, na, nb] });
        }
      }
    },
    tube(a, b, r, n, colour, k = 0) {
      const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), w = d.map((v) => v / l), h = Math.abs(w[1]) < .9 ? [0, 1, 0] : [1, 0, 0], x = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
      let e = x(w, h); const m = Math.hypot(...e); e = e.map((v) => v / m); const f = x(w, e), q = (i) => e.map((v, j) => v * Math.cos(i / n * 6.2832) + f[j] * Math.sin(i / n * 6.2832)), pt = (o, u) => o.map((v, j) => v + u[j] * r);
      for (let i = 0; i < n; i++) { const u = q(i), v = q(i + 1); W.quad(pt(a, u), pt(a, v), pt(b, v), pt(b, u), colour, k, { nn: [u, v, v, u] }); }
    },
    post(x, z, w, y0, y1, colour, k = 0) { W.box(rect(x - w / 2, z - w / 2, x + w / 2, z + w / 2), y0, y1, colour, k); },
    // Paving on the ground: each piece stays inside one triangle of the terrain and lies `up` over it, so nothing pokes through. y: a level instead.
    sheet(R, colour, k = K.PAVE, up = .05, o = {}) {
      const q = col(colour), D = T.dx, seen = new Map(), n = [0, 1, 0];
      const put = (p) => { const key2 = Math.round(p[0] * 50) * 1e6 + Math.round(p[1] * 50); let i = seen.get(key2); if (i === undefined) { const h = H(p[0], p[1]) + up; seen.set(key2, i = vert([p[0], o.y === undefined ? h : Math.max(h, num(o.y, p, 0)), p[1]], n, q, p[0] - (o.x || 0), p[1] - (o.z || 0), k, o.p || 0)); } return i; };
      for (const t of THREE.ShapeUtils.triangulateShape(R.map((p) => new THREE.Vector2(p[0], p[1])), (o.holes || []).map((h) => h.map((p) => new THREE.Vector2(p[0], p[1]))))) {
        const Q = [R, ...(o.holes || [])].flat(), t3 = t.map((i) => Q[i]), xs = t3.map((p) => p[0]), zs = t3.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
        for (let i = Math.floor((x0 - T.x0) / D); i * D + T.x0 < x1; i++) {
          const gx = T.x0 + i * D, c1 = cut(cut(t3, (p) => p[0] - gx), (p) => gx + D - p[0]); if (c1.length < 3) continue;
          for (let j = Math.floor((z0 - T.z0) / D); j * D + T.z0 < z1; j++) {
            const gz = T.z0 + j * D, cell = cut(cut(c1, (p) => p[1] - gz), (p) => gz + D - p[1]);
            if (cell.length > 2) for (const s of [1, -1]) {
              const c = cut(cell, (p) => s * (D - (p[0] - gx) - (p[1] - gz))); if (c.length < 3) continue;
              const id = c.map(put);
              for (let m = 1; m < id.length - 1; m++) { const [a, b, d] = [c[0], c[m], c[m + 1]], w = (b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]); if (Math.abs(w) < 2e-3) continue; if (w > 0) I.push(id[0], id[m], id[m + 1]); else I.push(id[0], id[m + 1], id[m]); }
            }
          }
        }
      }
    },
    path(L, w, colour, k, up, o) { const a = offset(L, w / 2), b = offset(L, -w / 2); W.sheet([...a, ...b.reverse()], colour, k, up, o); },
    // words: p = the middle of the foot, r = unit vector of the writing, h = height of a capital; fg 0 white, 1 black, 2 red, 3 grey; the plate behind is `bg`
    sign(text, p, r, h, fg, bg, o = {}) {
      const s = ASPECT[text], H2 = h * 1.72, w = H2 * s.a / 2 * (o.wide || 1), y = p[1] - h * .42;
      W.quad([p[0] - r[0] * w, y, p[2] - r[1] * w], [p[0] + r[0] * w, y, p[2] + r[1] * w], [p[0] + r[0] * w, y + H2, p[2] + r[1] * w], [p[0] - r[0] * w, y + H2, p[2] - r[1] * w], bg, K.SIGN, { p: fg, t: [[s.x, s.y], [s.x + s.w, s.y], [s.x + s.w, s.y + s.h], [s.x, s.y + s.h]] });
    },
    // clipped or loose planting
    shrub(x, z, r, h, colour, y = H(x, z)) { W.lathe(x, z, h > .85 ? [[r * .86, y - .15], [r, y + h * .45], [r * .6, y + h * .88], [0, y + h]] : [[r, y - .1], [r * .78, y + h * .68], [0, y + h]], r < .62 ? 5 : 6, colour, K.LEAF); },
    hedge(L, w, h, colour, y = H) { const a = offset(L, w / 2), b = offset(L, -w / 2), n = L.length; W.bar(L, w, (x, z) => y(x, z) - .2, (x, z) => y(x, z) + h, colour, K.LEAF, { lidK: K.LEAF }); for (let i = 0; i < n - 1; i++) W.solid([a[i], a[i + 1], b[i + 1], b[i]], y(...L[i]) + h, y(...L[i]) - 1, { walkable: false }); },
    solid(R, top, bottom, o) { collide.addPolygon(Float32Array.from(orient(R).flat()), { top, bottom, id: `${key}:${ids++}`, ...o }); },
    solidBar(L, t, top, bottom, o) { for (let i = 0; i < L.length - 1; i++) { const a = offset([L[i], L[i + 1]], t / 2), b = offset([L[i], L[i + 1]], -t / 2), m = [(L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2]; W.solid([a[0], a[1], b[1], b[0]], num(top, m, i), num(bottom, m, i), { walkable: false, ...o }); } },
    // black iron fence, h high, seen from both sides; o: z the number the shader gets instead of h, post their colour (null: none), solid
    fence(L, h, y = H, o = {}) {
      const z = o.z ?? h;
      for (let i = 0; i < L.length - 1; i++) {
        const l = Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]), n = Math.ceil(l / 4);
        for (let k = 0; k < n; k++) {
          const a = [lerp(L[i][0], L[i + 1][0], k / n), lerp(L[i][1], L[i + 1][1], k / n)], b = [lerp(L[i][0], L[i + 1][0], (k + 1) / n), lerp(L[i][1], L[i + 1][1], (k + 1) / n)], nx = (b[1] - a[1]) / l * n, nz = -(b[0] - a[0]) / l * n, ya = y(...a), yb = y(...b);
          for (const s of [1, -1]) { const q = F.P.length / 3; F.P.push(a[0], ya, a[1], b[0], yb, b[1], b[0], yb + h, b[1], a[0], ya + h, a[1]); for (let e = 0; e < 4; e++) F.N.push(nx * s, 0, nz * s); F.A.push(0, 0, z, l / n, 0, z, l / n, h, z, 0, h, z); s > 0 ? F.I.push(q, q + 2, q + 1, q, q + 3, q + 2) : F.I.push(q, q + 1, q + 2, q, q + 2, q + 3); }
          if (o.post !== null) W.post(a[0], a[1], .07, ya - .3, ya + h + .08, o.post || '#15171a');
        }
      }
      if (o.solid !== false) W.solidBar(L, .1, (x, z) => y(x, z) + h, (x, z) => y(x, z) - 1.5);
    },
    async breathe() { if (ctx.due?.()) await ctx.rest(); },
    finish() {
      const g = new THREE.Group(), geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setAttribute('aT', new THREE.Float32BufferAttribute(A, 4)); geo.setIndex(I);
      const m = new THREE.Mesh(geo, mats.mat); m.name = key; g.add(m); ctx.castShadow(m);
      if (F.I.length) {
        const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(F.P, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(F.N, 3)); f.setAttribute('aF', new THREE.Float32BufferAttribute(F.A, 3)); f.setIndex(F.I);
        const q = new THREE.Mesh(f, mats.fence); q.name = `${key}:fence`; g.add(q);
      }
      return g;
    },
  };
  return W;
}

function paint(look) {
  const fence = look.litMaterial({
    transparent: true, depthWrite: false, vertexPars: 'attribute vec3 aF; varying vec3 vF;', vertexMain: 'vF = aF;', fragmentPars: 'varying vec3 vF;',
    fragmentMain: /* glsl */ `
float ax = max(fwidth(vF.x), 1e-4), ay = max(fwidth(vF.y), 1e-4);
float bar = mix(clamp((0.011 - abs(fract(vF.x / 0.13) - 0.5) * 0.13) / ax + 0.5, 0.0, 1.0), 0.18, smoothstep(0.03, 0.06, ax));
float rail = (clamp((0.025 - abs(vF.y - vF.z + 0.12)) / ay + 0.5, 0.0, 1.0) + clamp((0.025 - abs(vF.y - 0.14)) / ay + 0.5, 0.0, 1.0)) * min(1.0, 0.05 / ay);
albedo = vec3(0.012, 0.013, 0.015); alpha = min(1.0, max(bar, rail));
if (alpha < 0.02) discard;`,
  });
  const mat = look.litMaterial({ vertexColors: true, uniforms: { uWords: { value: letters() } }, vertexPars: 'attribute vec4 aT; varying vec4 vT;', vertexMain: 'vT = aT;', fragmentPars: PARS, fragmentMain: MAIN });
  return { mat, fence };
}

const PARS = /* glsl */ `
varying vec4 vT;
uniform sampler2D uWords;
// share of a pixel covered by lines w wide every p metres of x (fx: metres per pixel)
float pl(float x, float p, float w, float fx) { float d = abs(fract(x / p + 0.5) - 0.5) * p; return clamp((w * 0.5 - d) / fx + 0.5, 0.0, 1.0) * min(1.0, w / fx); }
float dn(float a, float b, float x) { return 1.0 - smoothstep(a, b, x); }
vec3 skyAt(vec3 r) { return r.y < 0.0 ? uHorizon * 0.32 : mix(mix(uHorizon, uSkyMid, smoothstep(0.0, 0.3, r.y)), uSkyTop, smoothstep(0.3, 0.9, r.y)); }
// a plain bottle 10 m high, its foot at y = 0: the radius at height y
float bottle(float y) { return y < 0.0 || y > 10.0 ? 0.0 : mix(mix(1.5, 0.5, smoothstep(5.0, 8.0, y)), 0.6, step(9.4, y)); }
`;
const MAIN = /* glsl */ `
  int k = int(vT.z + 0.5); vec2 u = vT.xy; float p = vT.w;
  vec2 f = max(fwidth(u), vec2(1e-4)); float fa = max(f.x, f.y);
  vec3 eye = normalize(vWorld - uCamPos), refl = reflect(eye, n);
  float fre = pow(1.0 - clamp(abs(dot(eye, n)), 0.0, 1.0), 4.0), clear = 1.0 - fogAmount(vWorld);
  if (k == 1) {                       // stone courses p high
    float row = floor(u.y / p), j = max(pl(u.y, p, 0.03, f.y), 0.5 * pl(u.x + 0.9 * mod(row, 2.0), 1.8, 0.02, f.x));
    albedo *= (0.95 + 0.08 * hash2(vec2(floor(u.x / 1.8 + 0.5 * mod(row, 2.0)), row))) * (1.0 - 0.38 * j);
  } else if (k == 2) {                // ribbed metal
    float a = dn(0.1, 0.25, f.x / 0.3), s = fract(u.x / 0.3);
    albedo *= mix(0.93, 0.84 + 0.2 * smoothstep(0.1, 0.35, s) * dn(0.8, 0.95, s), a) * (0.97 + 0.05 * vnoise(u * 0.3));
    emissive = skyAt(refl) * 0.06 * clear;
  } else if (k == 3) {                // glass in white bars, columns p wide
    float j = max(pl(u.x, p, 0.08, f.x), pl(u.y, 2.1, 0.08, f.y)); vec2 c = floor(u / vec2(p, 2.1));
    albedo = mix(vColor * (0.3 + 0.2 * hash2(c + 9.0)), vec3(0.6, 0.62, 0.63), j);
    vec3 warm = mix(vec3(1.0, 0.5, 0.2), vec3(0.95, 0.24, 0.1), vnoise(u * vec2(0.22, 0.3)));
    emissive = (skyAt(refl) * (0.12 + 0.75 * fre) * clear + warm * uNight * (0.4 + 0.35 * vnoise(u * vec2(0.8, 0.5) + 4.0))) * (1.0 - j);
  } else if (k == 4) {                // the glass tower: frosted panels, clearer above, the plain bottle seen through them
    float h = vWorld.y - 17.4, j = max(pl(u.x, p, 0.045, f.x), pl(h, 2.12, 0.045, f.y)); vec2 c = floor(vec2(u.x / p, h / 2.12));
    float top = smoothstep(13.0, 17.0, h);
    vec2 q = vec2(376.5, 1299.25) - vWorld.xz; float dd = max(dot(eye.xz, eye.xz), 1e-4), t = max(dot(q, eye.xz) / dd, 0.0), y = vWorld.y + eye.y * t - 32.6, off = length(q - eye.xz * t), r = bottle(y);
    float b = dn(0.94, 1.02, off / max(r, 0.02)) * step(0.01, r), rnd = sqrt(max(0.0, 1.0 - pow(min(off / max(r, 0.02), 1.0), 2.0)));
    float fr = pl(y, 2.12, 0.1, 0.06) * 0.35 * top * (1.0 - b);   // the steel behind the glass
    albedo = vColor * (0.95 + 0.06 * hash2(c)) * mix(1.0, 0.74, top) * (1.0 - 0.45 * j) * (1.0 - 0.6 * fr);
    albedo = mix(albedo, mix(albedo, vec3(0.12, 0.45, 0.33), 0.8) * (0.62 + 0.45 * rnd), b);
    emissive = skyAt(vec3(eye.x, max(eye.y, 0.05), eye.z)) * 0.22 * top * (1.0 - b) * (1.0 - j) * clear + skyAt(refl) * (0.04 + 0.35 * fre) * clear;
    vec3 hue = 0.5 + 0.5 * cos(uTime * 0.13 + vec3(2.2, 0.0, 4.0));   // at night the bottle changes slowly: green, amber, red
    emissive += uNight * (1.0 - 0.5 * j) * mix(vec3(0.42, 0.62, 0.95) * (0.75 + 0.2 * vnoise(u * 0.4)), mix(vec3(0.02, 0.8, 0.4), vec3(1.0, 0.36, 0.06), hue.x) * (0.5 + 0.7 * rnd), b);
  } else if (k == 5) {                // woven metal with wide plain sweeps, tone on tone
    float w = u.x * 0.36, a = u.y - 22.0 - 4.2 * sin(w) - 2.2 * sin(w * 0.47 + 2.0), b = length((u - vec2(17.0, 27.6)) * vec2(0.5, 1.0)) - 3.2, d = length((u - vec2(35.0, 25.0)) * vec2(0.42, 1.0) ) - 3.4;
    float s = max(max(dn(0.9, 0.95 + f.y, abs(a - 3.0)), dn(0.45, 0.5 + f.y, abs(b)) * step(u.y, 29.8)), dn(0.5, 0.55 + f.y, abs(d)));
    float weave = mix(0.5, vnoise(vec2(u.x * 2.0, u.y * 38.0)), dn(0.01, 0.05, f.y));
    albedo = mix(vColor, vec3(0.31, 0.28, 0.25), s * 0.8) * (0.9 + 0.2 * weave) * (1.0 - 0.15 * max(pl(u.x, 2.4, 0.03, f.x), pl(u.y, 3.0, 0.03, f.y)));
    emissive = (skyAt(refl) * 0.12 * clear + vColor * vec3(1.0, 0.9, 0.75) * uNight * 0.4 * dn(0.0, 9.0, u.y - 25.0)) * (1.0 - 0.6 * s);
  } else if (k == 6) {                // red brick; p: height of the two pale bands
    vec2 q = u / vec2(0.21, 0.075); q.x += 0.5 * mod(floor(q.y), 2.0); float a = dn(0.015, 0.05, fa);
    albedo *= mix(0.94, (0.84 + 0.24 * hash2(floor(q))) * (1.0 - 0.25 * max(step(fract(q.x), 0.06), step(fract(q.y), 0.14))), a) * (0.94 + 0.1 * vnoise(u * 0.5));
    if (p > 0.0) albedo = mix(albedo, vec3(0.62, 0.55, 0.44), max(dn(0.28, 0.3 + f.y, abs(u.y - p)), dn(0.2, 0.22 + f.y, abs(u.y - p + 3.4))));
  } else if (k == 7) {                // soffit with small round lights
    vec2 q = (fract(u / 2.6) - 0.5) * 2.6; float d = length(q), l = dn(0.07, 0.1 + fa, d);
    albedo *= 1.0 - 0.2 * max(pl(u.x, 2.6, 0.02, f.x), pl(u.y, 2.6, 0.02, f.y)); albedo = mix(albedo, vec3(0.8), l);
    emissive = vec3(1.0, 0.8, 0.52) * (l * (0.35 + 1.4 * uNight) + uNight * (0.1 + 0.2 * exp(-d * 1.7)));
  } else if (k == 8) albedo *= (0.95 + 0.07 * vnoise(u * 0.23)) * (1.0 - 0.07 * max(pl(u.x, 3.0, 0.06, f.x), pl(u.y, 3.0, 0.06, f.y)));
  else if (k == 9) {                  // folded copper sheets p wide: some stand proud and look darker
    float row = floor(u.y / 4.1 + 0.6 * hash2(vec2(floor(u.x / 9.6), 3.0))), i = floor(u.x / p), h = hash2(vec2(i, row)), s = fract(u.x / p);
    float rib = step(0.62, h), j = max(pl(u.x, p, 0.03, f.x), pl(u.y / 4.1 + 0.6 * hash2(vec2(floor(u.x / 9.6), 3.0)), 1.0, 0.012, f.y / 4.1));
    albedo *= mix(1.0, 0.62 + 0.35 * step(0.3, s), rib * dn(0.2, 0.7, f.x)) * mix(1.0, 0.84, rib) * (0.94 + 0.1 * hash2(vec2(i, row + 7.0))) * (1.0 - 0.45 * j);
    emissive = skyAt(refl) * vColor * (0.12 + 0.5 * fre) * clear + vColor * vec3(1.0, 0.7, 0.4) * uNight * 0.22 * dn(0.0, 7.0, vWorld.y - 12.0);
  } else if (k == 10) {               // the old walls: cream, tan and brown strips, dark slots in loose groups
    float row = floor(u.y / 3.3), x = u.x + 7.0 * hash2(vec2(row, 1.0)), i = floor(x / 0.62), h = hash2(vec2(floor((i + step(0.6, hash2(vec2(i, row + 2.0)))) * 1.0), row)), m = dn(0.3, 1.2, fa);
    vec3 c = h < 0.45 ? vec3(0.87, 0.77, 0.64) : h < 0.88 ? vec3(0.617, 0.413, 0.292) : vec3(0.485, 0.275, 0.167);
    albedo = mix(vec3(0.7, 0.55, 0.42), c, m) * (1.0 - 0.3 * max(pl(x, 0.62, 0.02, f.x), pl(u.y, 3.3, 0.04, f.y)));
    float g = step(0.6, vnoise(vec2(u.x * 0.16 + 3.0, row * 1.7))) * step(0.52, hash2(vec2(i, row + 20.0))) * step(p, 0.5), sx = fract(x / 0.62) * 0.62, sy = fract(u.y / 3.3) * 3.3 - 0.8 * hash2(vec2(i, 5.0));
    g *= dn(0.16, 0.17 + f.x, abs(sx - 0.31)) * dn(1.1, 1.12 + f.y, abs(sy - 1.25));
    albedo = mix(albedo, vec3(0.03), g); emissive = vec3(1.0, 0.72, 0.36) * uNight * 0.8 * g; if (p > 1.5) albedo *= vColor;   // p 2: no slots, tinted
  } else if (k == 11) {               // glass behind dark fins from height p up; plain glass and doors below
    float up = step(p, u.y), j = max(pl(u.x, 1.6, 0.07, f.x), pl(u.y - p, 2.6, 0.07, f.y) * (1.0 - up)), fin = pl(u.y, 0.5, 0.15, f.y) * up;
    albedo = mix(vColor * (0.3 + 0.2 * hash2(floor(u / vec2(1.6, 2.6)))), vec3(0.09, 0.075, 0.06), max(j, fin));
    emissive = (skyAt(refl) * (0.14 + 0.7 * fre) * clear + vec3(1.0, 0.72, 0.36) * uNight * (0.35 + 0.35 * vnoise(u * 0.5))) * (1.0 - max(j, fin));
  } else if (k == 12) {               // words
    float w = smoothstep(0.35, 0.65, texture2D(uWords, u).r); vec3 c = p < 0.5 ? vec3(0.86) : p < 1.5 ? vec3(0.015) : p < 2.5 ? vec3(0.6, 0.01, 0.015) : vec3(0.3);
    albedo = mix(vColor, c, w); emissive = c * w * uNight * (p < 0.5 || p > 1.5 ? 0.7 : 0.0);
  } else if (k == 13) {               // concrete paving, joints every p metres on the slant
    vec2 q = p < 0.0 ? mat2(0.766, 0.643, -0.643, 0.766) * u : u; float e = abs(p);
    albedo *= (0.92 + 0.12 * fbm3(u * 0.35)) * (1.0 + 0.1 * (vnoise(u * 17.0) - 0.5) * dn(0.03, 0.12, fa)) * (1.0 - 0.28 * (e > 0.0 ? max(pl(q.x, e, 0.03, f.x + f.y), pl(q.y, e, 0.03, f.x + f.y)) : 0.0));
  } else if (k == 14) {               // red herringbone brick, a few dark ones
    vec2 q = u * 5.0; float a = dn(0.02, 0.07, fa); vec2 c = floor(q); float s = mod(c.x - c.y, 4.0);   // 0.2 x 0.4 m pairs
    vec2 id = s < 2.0 ? vec2(c.x - mod(s, 2.0), c.y) : vec2(c.x, c.y - 1.0 + mod(s, 2.0)); vec2 g = fract(q);
    float h = hash2(id), edge = max(s < 2.0 ? step(g.y, 0.1) : step(g.x, 0.1), s == 0.0 ? step(g.x, 0.1) : s == 3.0 ? step(g.y, 0.1) : 0.0);
    albedo *= mix(0.94, (0.84 + 0.26 * h) * (h > 0.9 ? 0.72 : 1.0) * (1.0 - 0.3 * edge), a) * (0.94 + 0.1 * vnoise(u * 0.5));
  } else if (k == 15) albedo *= (0.65 + 0.7 * fbm3(u * 2.2)) * (0.85 + 0.3 * vnoise(u * 19.0));
  else if (k == 16) {                 // leaves
    float a = vnoise((vWorld.xz + vWorld.y * vec2(0.7, 1.3)) * 5.0), b = vnoise((vWorld.zx - vWorld.y * vec2(1.1, 0.6)) * 13.0);
    albedo *= 0.55 + 0.5 * a + 0.4 * b * dn(0.03, 0.15, fa); shadeK = 0.8;
  } else if (k == 17) {               // still water
    float r = vnoise(vWorld.xz * 2.1 + uTime * vec2(0.5, 0.3)) + vnoise(vWorld.xz * 3.7 - uTime * vec2(0.4, 0.6)) - 1.0, w = pow(1.0 - clamp(abs(eye.y) + r * 0.05, 0.0, 1.0), 3.0);
    albedo = mix(vColor * (0.92 + 0.14 * r), mix(uSkyMid, uHorizon, w) * 0.8, 0.12 + 0.6 * w); emissive = vec3(0.1, 0.2, 0.28) * uNight * 0.6;
  } else if (k == 18) {               // the gate plaza: pink and grey swirl in three rings
    float r = length(u), a = atan(u.y, u.x), s = step(0.5, fract(a / 6.2832 + r * 0.11));
    vec3 c = r < 3.0 ? mix(vec3(0.5, 0.36, 0.31), vec3(0.46, 0.45, 0.42), step(0.0, sin(a - r * 0.9))) : r < 5.5 ? vec3(0.47, 0.45, 0.41) : vec3(0.52, 0.4, 0.34);
    albedo = c * (0.93 + 0.1 * fbm3(u)) * (1.0 - 0.35 * max(dn(0.02, 0.02 + fa, abs(r - 3.0)), max(dn(0.02, 0.02 + fa, abs(r - 5.5)), dn(0.02, 0.02 + fa, abs(r - 6.9))))) * (1.0 - 0.2 * step(3.0, r) * pl(a * 5.0, 1.31, 0.03, fa));
  } else if (k == 19) albedo *= mix(0.88, 0.72 + 0.35 * smoothstep(0.1, 0.5, abs(fract(u.y / 0.16) - 0.5) * 2.0), dn(0.2, 0.6, f.y / 0.16));
  else if (k == 20) albedo *= mix(0.9, 0.78 + 0.3 * smoothstep(0.1, 0.9, abs(fract(u.x / 0.24) - 0.5) * 2.0), dn(0.2, 0.6, f.x / 0.24));
  else if (k == 21) {                 // open parking floors 3 m high under the parapet at p
    float s = fract((p - u.y) / 3.0) * 3.0, o = smoothstep(1.35 - f.y, 1.35 + f.y, s) * dn(2.85, 2.85 + f.y, s) * (1.0 - pl(u.x, 6.1, 0.7, f.x)) * step(u.y, p - 1.0);
    albedo = mix(albedo * (0.94 + 0.08 * vnoise(u * 0.6)), vec3(0.03), o); emissive = vec3(0.55, 0.46, 0.3) * uNight * 0.2 * o;
  } else if (k == 22) {               // its top: stalls 2.75 m wide, rows along z
    float x = min(abs(u.x - 290.0), min(abs(u.x - 306.5), abs(u.x - 322.2)));
    albedo *= 0.9 + 0.14 * fbm3(u * 0.22); albedo = mix(albedo, vec3(0.75), 0.7 * pl(u.y, 2.75, 0.1, f.y) * step(x, 5.4) * step(1137.0, u.y) * step(u.y, 1222.0));
  } else if (k == 23) emissive = vColor * (0.15 + 0.85 * uNight);
  else if (k == 24) albedo *= 0.72 + 0.5 * fbm3(u * 0.5) + 0.12 * vnoise(u * 6.0);   // green roof
  else if (k == 25) {                 // stone ring with pale marks cut into it (the real one has words)
    albedo *= 0.9 + 0.2 * vnoise(u * 9.0);
  }
`;
