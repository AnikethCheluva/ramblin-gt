// The BeltLine's Eastside Trail from the region's north edge to the Krog Street Tunnel: 3.8 km of broomed concrete on the old
// railway bed, its bridges over Ponce de Leon Avenue, North Avenue and Ralph McGill Boulevard, banks, steps, lamps and art.
// The line and its level are beltline_data.js (OpenStreetMap, lidar). Chainage s: metres from 10th Street and Monroe Drive;
// u: metres to the right of the way south (west). Research, sources, measured levels: S/east/beltline/beltline.md.
import { circle, ccw, K, facadeMaterial } from '../landmarks/skyline.js';
import { M, trailMaterial, railMaterial, sheet, things, tuft, ccwRing } from './beltline_look.js';
import { riders } from './beltline_riders.js';
import { LINE, WALLS } from './beltline_data.js';
import { done } from '../core/breathe.js';

const KEY = 'es_beltline', HW = 2.4;   // half the trail's width
// [from, to, half width, street, rail]: the old railway bridges. North Avenue's had three tracks.
const SPANS = [[1017, 1058.5, 3.3, 0], [1270, 1327, 5.1, 1], [1776, 1815, 3.3, 2]];
// steps from the neighbourhood down or up to the trail: id, count, width
const STEPS = [['w1118174874', 49, 2.4], ['w496238155', 40, 2.4], ['w1043074289', 0, 2], ['w1396654846', 0, 2.4], ['w554592638', 0, 2], ['w1118174882', 0, 2.4]];

export const meta = {
  key: KEY, name: 'BeltLine Eastside Trail', anchor: [3090, 392], replaces: ['beltline'],
  osmIds: ['w741964053', 'w83291379', 'w83291378', 'w83294497', 'w83294499', 'w83291376', 'w83291377', 'w741961706', 'w741961707', 'w741961708', 'w741961709', 'w741961710', 'w1455524748', 'w1455524749', 'w1455524750', 'w737362873', ...STEPS.map((s) => s[0])],
  keepNames: true,
};

const run = (a) => { let v = 0; return a.map((d) => (v += d) / 100); };
const LINE_OF = (x, z, y, s0, step) => { const n = x.length; return x.map((_, i) => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), L = Math.hypot(x[b] - x[a], z[b] - z[a]); return { s: s0 + i * step, x: x[i], z: z[i], y: y[i], tx: (x[b] - x[a]) / L, tz: (z[b] - z[a]) / L }; }); };
export const PTS = LINE_OF(run(LINE.x), run(LINE.z), run(LINE.y), LINE.s0, LINE.step).filter((p) => p.s < 3672);   // to the kerb of DeKalb Avenue
{ const q = PTS.filter((_, i) => i % 6 === 0 || i === PTS.length - 1), e = (u) => q.map((p) => [p.x - p.tz * u, p.z + p.tx * u]);
  meta.names = [{ name: 'BeltLine Eastside Trail', sub: 'Rail-trail, 10th St to Krog St', open: true, ring: [...e(HW), ...e(-HW).reverse()].flat() }]; }
// the newer, eastern bridge over North Avenue and the path to it, under the corner of 725 Ponce (OpenStreetMap, 2022 aerial; levels: lidar at both ends)
const E_SPAN = [23, 54, 3.4, 3];
export const EAST = (() => {
  const p = [[3086.2, 357.7, 0.22], [3093.9, 362.2, 0.36], [3097.4, 365.7, 0.42], [3099.8, 369.9, 0.5], [3102.2, 374.9, 0.6], [3103.1, 377.7, 0.65], [3108.5, 399.5, 0.75], [3109.5, 403.3, 0.8], [3110.9, 409.1, 0.88], [3110.6, 415.5, 0.93], [3109.1, 421.7, 0.97]], L = [0];
  for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const n = Math.round(L[L.length - 1] / 1.5), q = Array.from({ length: n + 1 }, (_, k) => { const t = k / n * L[L.length - 1], i = Math.max(1, L.findIndex((l) => l >= t - 1e-9)), f = (t - L[i - 1]) / (L[i] - L[i - 1]); return p[i].map((v, a) => p[i - 1][a] + (v - p[i - 1][a]) * f); });
  return LINE_OF(q.map((v) => v[0]), q.map((v) => v[1]), q.map((v) => v[2]), 0, L[L.length - 1] / n);
})();
// The ramp of 2025 from the Ponce bridge down to the avenue's north walk, doubling back on itself (OpenStreetMap; its levels run evenly between the two ends): [x, z, y]
const RAMP = (() => {
  const p = [[3018.3, 124.5], [3008, 67.4], [3000.6, 68.8], [3009.4, 116.6], [3010, 136]], l = [0]; for (let i = 1; i < 5; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return p.map(([x, z], i) => [x, z, -1.95 - 6.3 * l[i] / l[4]]);
})(), RW = 1.8;
export const RAMP_PTS = RAMP.slice(1).flatMap((b, i) => { const a = RAMP[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 1.5); return Array.from({ length: n + 1 }, (_, k) => ({ s: k, leg: i, x: a[0] + (b[0] - a[0]) * k / n, z: a[1] + (b[1] - a[1]) * k / n, y: a[2] + (b[2] - a[2]) * k / n, tx: (b[0] - a[0]) / L, tz: (b[1] - a[1]) / L })); });
// Under the road bridges: [from, to, how far from the middle the walls stand]
const ROOFS = [[101, 125, 3.9], [2090, 2202, 5.5], [2538, 2588, 5.5], [3440, 3470, 5.5]];
const under = (s) => ROOFS.find(([a, b]) => s >= a && s <= b);
// the points of a line and the thirds between them: 1 m apart or less, or a ridge of the grid stands between two of them unseen
const dense = (L) => L.flatMap((p, i) => { const q = L[i + 1]; return !q || Math.hypot(q.x - p.x, q.z - p.z) > 4 ? [p] : [0, 1 / 3, 2 / 3].map((f) => ({ ...p, s: p.s + (q.s - p.s) * f, x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, z: p.z + (q.z - p.z) * f })); });
// The 5 m grid cuts the corners of the banks: where it would lie over the trail, the nodes nearest the middle go down.
// Before that the ground at the ends and edges of the road bridges, where the lidar has the slope under them: level with the deck where a street or
// walk comes onto it, and deep enough where a path goes under. [x, z, x, z, level at both, reach]; a negative reach digs.
const LEVEL = [[2871.8, 1481, 2871.8, 1491, 27.6, 28.1, 8], [2909, 2240.5, 2919, 2239.5, 25.8, 26.2, 4], [2439.5, 2546, 2439.5, 2538, 29.2, 29.1, 3.5], [2717, 1479, 2717, 1488, 29.2, 29.2, 4], [2738, 1484, 2743, 1484, 28.9, 28.9, 4], [3500, 1166.2, 3492, 1159.5, 10.15, 10.6, 1.6], [3092, 427, 3105, 421.9, -5, 0.9, 1.6],   // two paths up to the trail
 
  [2902, 1460.5, 2912, 1460.5, 27.4, 26.9, 4], [3348, 1480, 3358, 1480, 21, 20.7, 4], [3348, 1463, 3354, 1463, 21, 20.9, 4], [2844, 1490, 2852, 1468, 25.4, 23.4, -5]];
export const grade = (T) => done(gradeSteps(T));
export function* gradeSteps(T) {   // the same, a few points at a time (regions.js)
  for (const [ax, az, bx, bz, ya, yb, r] of LEVEL) for (let j = 0, R = Math.abs(r), l2 = (bx - ax) ** 2 + (bz - az) ** 2; j * T.dx < Math.abs(bz - az) + 2 * R; j++) for (let i = 0; i * T.dx < Math.abs(bx - ax) + 2 * R; i++) {
    const k = (Math.ceil((Math.min(az, bz) - R - T.z0) / T.dx) + j) * T.nx + Math.ceil((Math.min(ax, bx) - R - T.x0) / T.dx) + i, x = T.x0 + (k % T.nx) * T.dx, z = T.z0 + Math.floor(k / T.nx) * T.dx;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2)), y = ya + (yb - ya) * t;
    if (Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) <= R) T.H[k] = r > 0 ? Math.max(T.H[k], y) : Math.min(T.H[k], y);
  }
  let beat = 0;
  for (let pass = 0; pass < 8; pass++) for (const [L, spans] of [[PTS, SPANS], [EAST, [E_SPAN]], [RAMP_PTS, []]]) for (const p of dense(L)) {
    if (!(++beat & 511)) yield;
    const own = spans.find(([a, b]) => p.s > a - 2 && p.s < b + 2), roof = L === PTS && under(p.s), ramp = L === RAMP_PTS, w = ramp ? (p.leg ? 3.9 : 2.3) : own ? own[2] + 0.3 : (roof ? roof[2] + (roof[2] > 4 ? 0.4 : -0.1) : 3.6);
    for (let u = -w; u <= w + 0.01; u += w / 4) {
      const fx = (p.x - p.tz * u - T.x0) / T.dx, fz = (p.z + p.tx * u - T.z0) / T.dx, i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, k = j * T.nx + i;
      const C = a + b <= 1 ? [[k, 1 - a - b], [k + 1, a], [k + T.nx, b]] : [[k + T.nx + 1, a + b - 1], [k + T.nx, 1 - a], [k + 1, 1 - b]], over = C.reduce((v, [n, f]) => v + T.H[n] * f, 0) - (p.y - (ramp ? 0.5 : own ? 0.35 : roof ? (roof[2] > 4 ? 0.9 : 0.15) : Math.abs(u) > 3 ? -0.15 : 0.25));
      if (!(over > 0.005)) continue;
      const off = (n) => Math.abs((T.z0 + ((n / T.nx) | 0) * T.dx - p.z) * p.tx - (T.x0 + (n % T.nx) * T.dx - p.x) * p.tz), [n, f] = C.reduce((m, c) => (c[1] / (off(c[0]) + 1) > m[1] / (off(m[0]) + 1) ? c : m));
      if (f > 0.15 && off(n) < w + 1) T.H[n] = Math.max(T.H[n] - over / f, p.y - (roof ? 4 : 1)); else for (const [m] of C) T.H[m] -= over;
    }
  }
}
const LANES = /^(trunk|primary|secondary|tertiary|residential|unclassified)(_link)?$/;
// how far (x, z) is from a line of points
const near = (p, x, z) => { let b = Infinity; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1))); b = Math.min(b, Math.hypot(x - p[i] - dx * t, z - p[i + 1] - dz * t)); } return b; };
const hash = (a) => { let t = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b); t ^= t >>> 13; t = Math.imul(t, 0xc2b2ae35); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };

export async function build(ctx) {
  const { THREE } = ctx, H = ctx.heightAt, G = sheet(ctx), R = sheet(ctx), k = things(ctx, KEY), T = things(ctx, `${KEY}:sign`);
  const P = PTS.map((p) => ({ ...p, span: SPANS.find(([a, b]) => p.s > a && p.s < b) })), N = P.length, pause = async () => { if (ctx.due()) await ctx.rest(); };
  const on = (P, step) => (s, u = 0) => {   // a place by chainage and offset: x, z, level, direction
    const f = Math.max(0, Math.min(P.length - 1.001, (s - P[0].s) / step)), i = f | 0, t = f - i, a = P[i], b = P[i + 1], tx = a.tx + (b.tx - a.tx) * t, tz = a.tz + (b.tz - a.tz) * t;
    return { x: a.x + (b.x - a.x) * t - tz * u, z: a.z + (b.z - a.z) * t + tx * u, y: a.y + (b.y - a.y) * t, tx, tz };
  };
  const at = on(P, LINE.step), P2 = EAST.map((p) => ({ ...p, span: p.s > E_SPAN[0] && p.s < E_SPAN[1] ? E_SPAN : undefined })), at2 = on(P2, EAST[1].s);
  const edge = (p, u, y) => [p.x - p.tz * u, y, p.z + p.tx * u], ring = (a, b, u0, u1) => ccw([edge(a, u0), edge(b, u0), edge(b, u1), edge(a, u1)].flatMap((q) => [q[0], q[2]]));
  // the road bridges over the trail (the engine's decks), for lamps to keep clear of and walls to stand under
  const decks = (ctx.ground.decks || []).filter((d) => d.ring && d.heightAt && P.some((p) => inRing(d.ring, p.x, p.z) && d.heightAt(p.x, p.z) > p.y + 3)), roofed = (x, z) => decks.some((d) => inRing(d.ring, x, z));

  // never under the 5 m grid: lift where that cuts the corner of a bank
  const up = P.map((p) => (p.span ? 0 : Math.max(0, ...[-HW, -1.2, 0, 1.2, HW].map((u) => { const q = edge(p, u); return H(q[0], q[2]) + 0.05 - p.y; })))).map((v) => Math.min(v, 0.8));
  const wide = up.map((_, i) => Math.max(...up.slice(Math.max(0, i - 2), i + 3)));
  P.forEach((p, i) => { const q = wide.slice(Math.max(0, i - 2), i + 3); p.y += q.reduce((a, b) => a + b) / q.length; });

  // ------------------------------------------------------------------ the trail, its gravel edges, walls that hold it up
  const strip = (cols, test, L = P) => {   // cols(p) -> [x, y, z, u][] across; a strip along every run of points that pass
    let last = null;
    for (const p of L) {
      const C = test(p) ? cols(p) : null;
      if (!C) { last = null; continue; }
      const row = C.map(([x, y, z, u, kind, col]) => G.vx(x, y, z, [0, 1, 0], u, kind === M.TRAIL ? p.s : z, kind, col, HW));
      if (last) for (let i = 0; i < row.length; i += 2) { G.tri(last[i], last[i + 1], row[i + 1]); G.tri(last[i], row[i + 1], row[i]); }
      last = row;
    }
  };
  const road = (p, u) => { const c = edge(p, u); return !!ctx.ground.paved?.(c[0], c[2]); };   // a street's asphalt there
  const con = G.rgb('#C5C0B5'), gravel = G.rgb('#9B9082'), old = G.rgb('#B3ADA1');
  strip((p) => [[...edge(p, -HW, p.y), -HW, M.TRAIL, con], [...edge(p, HW, p.y), HW, M.TRAIL, con]].map((c) => c), () => true);
  const EDGE = 1.2, way2 = (p) => [[...edge(p, -HW, p.y - 0.012), -HW, M.TRAIL, con], [...edge(p, HW, p.y - 0.012), HW, M.TRAIL, con]];   // a little lower where it leaves the trail
  strip(way2, () => true, P2);
  // and a body, 4 m deep: nobody walks up under the trail from a lower path beside it, or into its side
  for (const L of [P, P2]) for (let i = 0; i + 1 < L.length; i += 4) {
    const q = L.slice(i, i + 5); if (q.some((p) => p.span)) continue;
    const ys = q.map((p) => p.y); k.solid(ccw([...q.map((p) => edge(p, HW)), ...q.map((p) => edge(p, -HW)).reverse()].flatMap((e) => [e[0], e[2]])), Math.min(...ys) - 0.02, Math.min(...ys) - 4);
  }
  for (const sd of [1, -1]) strip((p) => { const a = [...edge(p, sd * (HW - 0.1), p.y - 0.03), p.x, M.GRAVEL, gravel], o = edge(p, sd * 3.4), b = [o[0], Math.max(p.y - 0.4, Math.min(p.y - 0.03, H(o[0], o[2]) + 0.03)), o[2], p.x + 1, M.GRAVEL, gravel]; return sd > 0 ? [a, b] : [b, a]; }, (p) => !p.span && p.s > 6 && p.s < 58, P2);
  const leaves = (o) => P2.some((q) => Math.hypot(q.x - o[0], q.z - o[2]) < 2.6);   // the newer path crosses the edge here: no wall, no railing
  for (const sd of [1, -1]) {
    for (const p of P) { const o = edge(p, sd * (HW + EDGE)), o2 = edge(p, sd * (HW + EDGE + 1.6)), h = Math.min(H(o[0], o[2]), H(o2[0], o2[2])); p[sd] = { drop: !p.span && !under(p.s) && h < p.y - 1.15 && !leaves(o), y: under(p.s) ? p.y - 0.05 : Math.max(p.y - 0.45, Math.min(p.y + 0.3, H(o[0], o[2]) + 0.03)), h }; }
    P.forEach((p, i) => { if (!p.span && P[i - 1]?.[sd].drop && P[i + 1]?.[sd].drop && !leaves(edge(p, sd * (HW + EDGE)))) p[sd].drop = true; });
    const cols = (p) => { const y = p[sd].drop ? p.y - 0.04 : p[sd].y, a = [...edge(p, sd * (HW - 0.06), p.y - 0.015), p.x, M.GRAVEL, gravel], b = [...edge(p, sd * (HW + EDGE), y), p.x + EDGE, M.GRAVEL, gravel]; return sd > 0 ? [a, b] : [b, a]; };
    strip(cols, (p) => !p.span && (roofed(p.x, p.z) || !road(p, sd * (HW + EDGE))));
    strip((p) => { const w = under(p.s)[2] + 0.15, a = [...edge(p, sd * (HW + 0.6), p.y - 0.05), p.x, M.GRAVEL, gravel], b = [...edge(p, sd * w, p.y - 0.05), p.x + 1, M.GRAVEL, gravel]; return sd > 0 ? [a, b] : [b, a]; }, (p) => under(p.s));
    // a concrete edge wall with a railing where the bank falls away
    let L = [];
    const flush = () => {
      if (L.length > 2) {
        for (let i = 1; i < L.length; i++) {
          const a = L[i - 1], b = L[i], u = sd * (HW + EDGE), f = (q, d, y) => edge(q, u + sd * d, y), n = [-a.tz * sd, 0, a.tx * sd];
          k.style(M.CON, '#ABA599');
          k.quad([f(a, 0.2, a[sd].h - 0.6), f(b, 0.2, b[sd].h - 0.6), f(b, 0.2, b.y + 0.12), f(a, 0.2, a.y + 0.12)], n, [[a.s, a[sd].h], [b.s, b[sd].h], [b.s, b.y], [a.s, a.y]]);
          k.quad([f(a, -0.1, a.y - 0.2), f(b, -0.1, b.y - 0.2), f(b, -0.1, b.y + 0.12), f(a, -0.1, a.y + 0.12)], n.map((v) => -v), [[a.s, 0], [b.s, 0], [b.s, 0.3], [a.s, 0.3]]);
          k.quad([f(a, -0.1, a.y + 0.12), f(b, -0.1, b.y + 0.12), f(b, 0.2, b.y + 0.12), f(a, 0.2, a.y + 0.12)], [0, 1, 0], [[a.s, 0], [b.s, 0], [b.s, 0.3], [a.s, 0.3]]);
          k.solid(ring(a, b, u - 0.1 * sd, u + 0.2 * sd), Math.max(a.y, b.y) + 1.2, Math.min(a[sd].h, b[sd].h) - 1, { walkable: false });
        }
        R.rail(L.map((p) => edge(p, sd * (HW + EDGE + 0.05), p.y + 0.12)), 1.07, 0);
      }
      L = [];
    };
    for (const p of P) if (p[sd].drop) L.push(p); else flush();
    flush();
  }
  await pause();

  // ------------------------------------------------------------------ the railway bridges, and the newer one over North Avenue
  for (const [P1, at, [a, b, w, type]] of [...SPANS.map((v) => [P, on(P, LINE.step), v]), [P2, at2, E_SPAN]]) {
    const step = P1[1].s - P1[0].s, Q = P1.filter((p) => p.s > a - step && p.s < b + step), steel = type !== 1, bare = type === 1 || type === 3, th = steel ? 1.25 : 1.1;
    for (let i = 1; i < Q.length; i++) {
      const p = Q[i - 1], q = Q[i], uv = [[p.s, 0], [q.s, 0], [q.s, 1], [p.s, 1]];
      for (const sd of [1, -1]) {
        const n = [-p.tz * sd, 0, p.tx * sd], f = (o, u, d) => edge(o, u * sd, o.y + d), gate = !type && sd > 0 && q.s < 1025;   // the ramp starts here
        k.style(M.CON, '#B5AFA3'); k.quad([f(p, HW, -0.01), f(q, HW, -0.01), f(q, w, -0.01), f(p, w, -0.01)], [0, 1, 0], [[p.s, HW], [q.s, HW], [q.s, w], [p.s, w]]);
        // the curb, then the girder: riveted steel with stiffeners, or North Avenue's bare concrete
        if (!gate) { k.quad([f(p, w - 0.3, -0.01), f(q, w - 0.3, -0.01), f(q, w - 0.3, 0.22), f(p, w - 0.3, 0.22)], n.map((v) => -v), uv); k.quad([f(p, w - 0.3, 0.22), f(q, w - 0.3, 0.22), f(q, w, 0.22), f(p, w, 0.22)], [0, 1, 0], uv); }
        if (type === 3) k.style(M.PLAIN, '#D8D5C3');   // North Avenue's eastern face is painted cream, its girders green
        k.quad([f(p, w, -0.45), f(q, w, -0.45), f(q, w, gate ? -0.01 : 0.22), f(p, w, gate ? -0.01 : 0.22)], n, uv);
        if (steel) k.style(M.STEEL, ['#3C4A44', '', '#4A4E50', '#4E6B55'][type]);
        k.quad([f(p, w - (steel ? 0.12 : 0), -th), f(q, w - (steel ? 0.12 : 0), -th), f(q, w - (steel ? 0.12 : 0), -0.35), f(p, w - (steel ? 0.12 : 0), -0.35)], n, uv);
        if (steel) { const c = f(p, w - 0.06, 0); k.box(ccw(k.band([c[0] - p.tx * 0.06, c[2] - p.tz * 0.06], [c[0] + p.tx * 0.06, c[2] + p.tz * 0.06], 0.16)), p.y - th, p.y - 0.35); }
        if (!gate) k.solid(ring(p, q, (w - 0.3) * sd, w * sd), Math.max(p.y, q.y) + 1.45, p.y - th, { walkable: false });
      }
      k.style(steel ? M.STEEL : M.CON, steel ? '#3A3D3D' : '#9A948A'); k.quad([edge(p, w - 0.1, p.y - th), edge(q, w - 0.1, q.y - th), edge(q, -w + 0.1, q.y - th), edge(p, -w + 0.1, p.y - th)], [0, -1, 0], uv);
      k.solid(ring(p, q, -w, w), Math.max(p.y, q.y), Math.min(p.y, q.y) - th);
    }
    for (const sd of [1, -1]) R.rail(Q.filter((p) => type || sd < 0 || p.s > 1024).map((p) => edge(p, sd * (w - 0.15), p.y + 0.22)), bare ? 1.1 : 1.35, bare ? 0 : 1, bare ? '#3B3D3F' : '#6E7274');
    // abutments with wing walls, and two rows of columns beside the street
    for (const [s, e] of [[a, 1], [b, -1]]) {
      const p = at(s + e * 0.6), q = at(s - e * 1.2), low = Math.min(...[-w, 0, w].flatMap((u) => [1, 5].map((d) => { const o = at(s + e * d, u); return H(o.x, o.z); }))) - 1;
      k.style(M.GRANITE, '#A39C90'); k.box(ring(p, q, -w - 0.4, w + 0.4), low, p.y - th); k.solid(ring(p, q, -w - 0.4, w + 0.4), p.y - th, low, { walkable: false });
      for (const sd of [1, -1]) { if (P1 === P && [1, 3, 5, 8].some((d) => leaves(edge(at(s - e * d), w * sd)))) continue; const t = at(s - e * (type === 3 ? 5 : 9)), r = ring(q, t, (w + 0.4) * sd, (w - 0.2) * sd); k.walls(r, low, q.y + 0.1); k.cap(r, q.y + 0.1); k.solid(r, q.y + 1.2, low, { walkable: false }); R.rail([edge(q, (w + 0.1) * sd, q.y + 0.1), edge(t, (w + 0.1) * sd, t.y + 0.1)], 1.1, 0); }
    }
    if (type === 3) { const o = at((a + b) / 2, -w - 0.18); T.style(K.SIGN, '#23282B', 0.1); T.text('NORTH AVENUE BRIDGE', o.x, o.y - 0.12, o.z, [-o.tx, -o.tz], 0.42); }
    // the streets below: how far a point lies outside their kerbs, and the nearest of their middle lines
    const mid = at((a + b) / 2), streets = ctx.world.roads.filter((r) => LANES.test(r.kind) && !r.bridge && !r.tunnel && near(r.pts, mid.x, mid.z) < 40), kerb = (o) => Math.min(...streets.map((r) => near(r.pts, o.x, o.z) - r.width / 2));
    if (bare) {   // concrete columns on a narrow median, between the two directions
      const row = [];
      for (let u = -w + 0.8; u <= w - 0.7; u += (2 * w - 1.6) / (type === 1 ? 3 : 2) - 0.001) {
        let o = null, d = Infinity; for (let s = a + 4; s < b - 4; s += 0.1) { const q = at(s, u), e = Math.min(...streets.map((r) => near(r.pts, q.x, q.z))); if (e < d) { d = e; o = q; } }
        const y0 = H(o.x, o.z), c = circle(o.x, o.z, 0.36, 8); row.push(o); k.style(M.CON, '#A9A396'); k.walls(c, y0 - 0.5, o.y - th); k.round(o.x, o.z, 0.36, o.y - th, y0 - 1);
      }
      const p = row[0], q = row[row.length - 1], l = Math.hypot(q.x - p.x, q.z - p.z), e = [(q.x - p.x) / l * 5, (q.z - p.z) / l * 5];
      for (let i = 0, n = 6, v = (t) => [p.x - e[0] + (q.x - p.x + 2 * e[0]) * t, p.z - e[1] + (q.z - p.z + 2 * e[1]) * t]; i < n; i++) {   // (in pieces: the street falls)
        const A = v(i / n), B = v((i + 1) / n), g = ccwRing(k.band(A, B, 0.9)), y = Math.max(H(...A), H(...B)) + 0.2; k.style(M.CON, '#BDB8AC'); k.box(g, y - 0.6, y); k.solid(g, y, y - 1);
      }
    } else for (const f of [-1, 1]) for (const u of [-w + 0.6, w - 0.6]) {   // steel ones behind the kerbs
      let s = (a + b) / 2; while (s > a + 2 && s < b - 2 && !(kerb(at(s, u)) > 1)) s += f * 0.25;
      for (let t = s; t > a + 2 && t < b - 2 && Math.abs(t - s) < 12; t += f * 0.25) if (kerb(at(t, u)) < 1) s = t + f * 0.25;   // (past the second carriageway too)
      const o = at(s, u), c = circle(o.x, o.z, 0.28, 8), y0 = H(o.x, o.z);
      k.style(M.STEEL, '#4A4E50'); k.walls(c, y0 - 0.5, o.y - th); k.style(M.CON, '#A39D92'); k.box(circle(o.x, o.z, 0.55, 8), y0 - 0.5, y0 + 0.6); k.round(o.x, o.z, 0.5, o.y - th, y0 - 1);
    }
    await pause();
  }
  { // the ramp at Ponce de Leon Avenue: a steel grating on round columns, stainless mesh railings (the BeltLine's reports of 2026)
    const side = (sd) => RAMP.map(([x, z, y], i) => {   // the edge of the deck, mitred at the corners
      const t = [RAMP[i - 1], RAMP[i + 1]].map((o, k) => { if (!o) return null; const d = k ? [o[0] - x, o[1] - z] : [x - o[0], z - o[1]], l = Math.hypot(...d); return [d[0] / l, d[1] / l]; }), a = t[0] || t[1], b = t[1] || t[0], m = RW * sd / (1 + a[0] * b[0] + a[1] * b[1]);
      return [x - (a[1] + b[1]) * m, y, z + (a[0] + b[0]) * m];
    }), E = [side(1), side(-1)], p0 = P.find((p) => p.s > 1017.8), p1 = P[P.indexOf(p0) + 2], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), th = 0.45, grate = G.rgb('#8D9294');
    const slab = (A, B, C, D, u) => {   // A B the right edge, D C the left one, along the way
      const n = 0.01, v = [A, B, C, D].map((c, i) => G.vx(c[0], c[1] + n, c[2], [0, 1, 0], i < 2 ? RW : -RW, u + (i === 1 || i === 2 ? 3 : 0), M.CON, grate, RW)); G.tri(v[0], v[1], v[2]); G.tri(v[0], v[2], v[3]);
      const lo = (c) => [c[0], c[1] - th, c[2]], uv = [[0, 0], [3, 0], [3, th], [0, th]], L = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1, s = [-(B[2] - A[2]) / L, 0, (B[0] - A[0]) / L];
      k.style(M.STEEL, '#6E7477'); k.quad([lo(A), lo(B), B, A], s, uv); k.quad([lo(D), lo(C), C, D], s.map((c) => -c), uv); k.quad([lo(A), lo(B), lo(C), lo(D)], [0, -1, 0], [[0, 0], [3, 0], [3, 3], [0, 3]]);
      const r = ccwRing([A, B, C, D].flatMap((c) => [c[0], c[2]])), hi = Math.max(A[1], B[1]); k.solid(r, Math.min(A[1], B[1]) - 0.02, Math.min(A[1], B[1]) - th);
      for (const [a, b, w] of [[A, B, -1], [D, C, 1]]) k.solid(ccwRing([a[0], a[2], b[0], b[2], b[0] + s[0] * w * 0.12, b[2] + s[2] * w * 0.12, a[0] + s[0] * w * 0.12, a[2] + s[2] * w * 0.12]), hi + 1.15, hi - th, { walkable: false });
    };
    for (let i = 0; i < 4; i++) {
      const n = Math.ceil(Math.hypot(RAMP[i + 1][0] - RAMP[i][0], RAMP[i + 1][1] - RAMP[i][1]) / 4);
      for (let j = 0; j < n; j++) slab(...[[0, j], [0, j + 1], [1, j + 1], [1, j]].map(([e, m]) => mix(E[e][i], E[e][i + 1], m / n)), j * 4);
      if (i !== 1) for (let j = 1; j < n; j += 2) { const c = mix([...RAMP[i]], [...RAMP[i + 1]], j / n), y0 = H(c[0], c[1]); if (c[2] - y0 > 1.3) { const o = circle(c[0], c[1], 0.2, 8); k.style(M.STEEL, '#6E7477'); k.walls(o, y0 - 0.5, c[2] - th); k.round(c[0], c[1], 0.4, c[2] - th, y0 - 1); } }
    }
    // the landing beside the bridge
    const q = [edge(p0, 3.3, -1.95), edge(p1, 3.3, -1.95), edge(p1, 8.3, -1.95), edge(p0, 8.3, -1.95)], v = q.map((c) => G.vx(c[0], c[1], c[2], [0, 1, 0], 0, c[2], M.CON, grate, RW)); G.tri(v[0], v[2], v[1]); G.tri(v[0], v[3], v[2]); G.tri(v[0], v[1], v[2]); G.tri(v[0], v[2], v[3]);
    const r = ccwRing(q.flatMap((c) => [c[0], c[2]])); k.style(M.STEEL, '#6E7477'); k.walls(r, -2.6, -1.96); k.cap(r, -2.6, false); k.solid(r, -1.97, -2.6);
    const post = edge(p1, 7.6, 0); k.walls(circle(post[0], post[2], 0.2, 8), H(post[0], post[2]) - 0.5, -2.6);
    const rail = (pts) => R.rail(pts, 1.1, 1, '#A4AAAD');
    rail([edge(p1, 3.3, -1.95), edge(p1, 8.2, -1.95), edge(p0, 8.2, -1.95), ...E[1].slice(1)]); rail([edge(p0, 3.3, -1.95), ...E[0]]);
    k.solid(ring(p1, { ...p1, x: p1.x + p1.tx * 0.15, z: p1.z + p1.tz * 0.15 }, 3.3, 8.3), -0.8, -2.6, { walkable: false }); k.solid(ring(p0, p1, 8.2, 8.35), -0.8, -2.6, { walkable: false });
    ctx.treeless.push(Float32Array.from(ccwRing([2997, 64, 3012, 62, 3024, 124, 3014, 138, 3006, 138])));
  }
  await pause();
  // Ralph McGill: the second track's girders stand open beside the trail, on the west
  for (const u of [4.9, 6.6]) { const p = at(1775), q = at(1816); k.style(M.RUST, '#6B4A3A'); k.box(ring(p, q, u, u + 0.35), 5.2, 6.5); }
  for (let s = 1777; s < 1816; s += 3.2) { const p = at(s, 5.1), q = at(s, 6.7); k.beam([p.x, 5.9, p.z], [q.x, 5.9, q.z], 0.22); }

  // ------------------------------------------------------------------ banks held up by walls
  WALLS.forEach(([sd, high, S, O, lo, hi], n) => {
    if (n === 3) return;   // north of Virginia Avenue: the 5 m ground has no step there for it to hold up
    const art = high && (n === 5 || n === 7), Q = S.map((s, i) => ({ ...at(s), s, u: O[i] * sd, lo: lo[i], hi: hi[i] }));
    for (let i = 1; i < Q.length; i++) {
      if (under(Q[i].s) || under(Q[i - 1].s)) continue;
      const p = Q[i - 1], q = Q[i], f = (o, d, y) => edge(o, o.u + d * sd, y), top = (o) => (high ? o.hi + 0.2 : Math.max(o.hi, o.y - 0.2) + 0.15), foot = (o) => Math.min(o.lo, H(f(o, high ? -0.8 : 0.8, 0)[0], f(o, high ? -0.8 : 0.8, 0)[2])) - 0.5, v = high ? -1 : 1, nr = [-p.tz * sd * v, 0, p.tx * sd * v];
      k.style(art ? M.ART : M.CON, art ? '#B5AFA3' : '#B1AB9F', art ? 0.31 + n * 0.1 : 0);
      k.quad([f(p, 0.15 * v, foot(p)), f(q, 0.15 * v, foot(q)), f(q, 0.15 * v, top(q)), f(p, 0.15 * v, top(p))], nr, [[p.s, foot(p) - p.y], [q.s, foot(q) - q.y], [q.s, top(q) - q.y], [p.s, top(p) - p.y]]);
      k.style(M.CON, '#B9B3A7'); k.quad([f(p, -0.2, top(p)), f(q, -0.2, top(q)), f(q, 0.2, top(q)), f(p, 0.2, top(p))], [0, 1, 0], [[p.s, 0], [q.s, 0], [q.s, 0.4], [p.s, 0.4]]);
      k.quad([f(p, -0.2 * v, top(p) - 0.8), f(q, -0.2 * v, top(q) - 0.8), f(q, -0.2 * v, top(q)), f(p, -0.2 * v, top(p))], nr.map((x) => -x), [[p.s, 0], [q.s, 0], [q.s, 0.8], [p.s, 0.8]]);
      k.solid(ring(p, q, p.u - 0.2, p.u + 0.2), Math.max(top(p), top(q)), Math.min(foot(p), foot(q)) - 1, { walkable: false });
    }
    if ((high ? hi[0] - lo[0] > 2 : true) && !Q.some((o) => under(o.s))) R.rail(Q.map((o) => edge(o, o.u, (high ? o.hi + 0.2 : Math.max(o.hi, o.y - 0.2) + 0.15))), 1.07, high ? 2 : 0);
  });
  await pause();

  // ------------------------------------------------------------------ under the road bridges: what carries them, painted
  for (const [n, d] of decks.entries()) {
    const Q = P.filter((p) => inRing(d.ring, p.x, p.z)), top = (x, z) => d.heightAt(x, z) - (d.th ?? 1.2);
    if (Q.length < 2) continue;
    for (const sd of [1, -1]) {
      const u = sd * (ROOFS.find(([a, b]) => Q[0].s <= b && Q[Q.length - 1].s >= a)?.[2] ?? 5.5);
      for (let i = 1; i < Q.length; i++) {
        const a = Q[i - 1], b = Q[i], f = (o, dd, y) => edge(o, u + dd * sd, y), A = f(a, 0, 0), B = f(b, 0, 0), ya = top(A[0], A[2]), yb = top(B[0], B[2]);
        if (d.id === 'w44062174') k.style(M.STONE, '#A5875C'); else k.style(M.ART, '#B5AFA3', 0.17 + n * 0.23 + (sd > 0 ? 0.4 : 0));   // Highland Avenue keeps the railway's old sandstone
        k.quad([f(a, 0, a.y - 0.8), f(b, 0, b.y - 0.8), f(b, 0, yb), f(a, 0, ya)], [a.tz * sd, 0, -a.tx * sd], [[a.s, -0.8], [b.s, -0.8], [b.s, yb - b.y], [a.s, ya - a.y]]);
        k.solid(ring(a, b, u, u + sd * 0.5), Math.min(ya, yb), a.y - 2, { walkable: false });
      }
    }
    // what you see overhead: girders, and at Highland Avenue the painted T piers
    const wide = (ROOFS.find(([a, b]) => Q[0].s <= b && Q[Q.length - 1].s >= a)?.[2] ?? 5.5), last = Q[Q.length - 1];
    k.style(M.CON, '#7F7A70');
    for (let s = Q[0].s + 1; s < last.s - 0.5; s += 2.8) { const a = at(s, -wide), b = at(s, wide), y = Math.min(top(a.x, a.z), top(b.x, b.z)); k.box(ccwRing(k.band([a.x, a.z], [b.x, b.z], 0.5)), y - 0.55, y + 0.1); }
    if (d.id === 'w44062174') for (const sd of [1, -1]) {
      const u = sd * (wide - 0.95), a = at(Q[0].s + 0.8, u), b = at(last.s - 0.8, u), y = Math.min(top(a.x, a.z), top(b.x, b.z)) - 0.55;
      k.style(M.ART, '#E9B7C4', sd > 0 ? 0.62 : 0.83); k.box(ccwRing(k.band([a.x, a.z], [b.x, b.z], 1)), y - 0.95, y);
      for (const t of [0.2, 0.8]) { const s = Q[0].s + (last.s - Q[0].s) * t, o = at(s, u), r = ring(at(s - 0.5), at(s + 0.5), u - 0.4, u + 0.4); k.style(M.ART, '#9FD3C7', t + (sd > 0 ? 0.05 : 0.13)); k.walls(r, o.y - 1, y - 0.95); k.solid(r, y - 0.95, o.y - 2, { walkable: false }); }
    }
    // the band across Edgewood Avenue's bridge: white, black and red
    if (d.id === 'w44062182') for (let i = 0; i < d.ring.length; i += 2) {
      const ax = d.ring[i], az = d.ring[i + 1], ex = d.ring[(i + 2) % d.ring.length] - ax, ez = d.ring[(i + 3) % d.ring.length] - az, l = Math.hypot(ex, ez), m = Q[Q.length >> 1], t0 = ((m.x - ax) * ex + (m.z - az) * ez) / l;
      if (Math.abs(ex * d.dx + ez * d.dz) < l * 0.64) continue;
      const nx = ez / l, nz = -ex / l, put = (t, y, o) => { const x = ax + ex * t / l, z = az + ez * t / l; return [x + nx * o, d.heightAt(x, z) + y, z + nz * o]; };
      const piece = (a, b, ya, yb, c, o, sa = 0, sb = 0) => { const p = Math.max(0, t0 + a), q = Math.min(l, t0 + b); if (q - p < 0.05) return; k.style(M.PLAIN, c); k.quad([put(p, ya - sa, o), put(q, ya - sb, o), put(q, yb + sb, o), put(p, yb + sa, o)], [nx, 0, nz], [[p, ya], [q, ya], [q, yb], [p, yb]]); };
      for (let u = -15; u < 15; u += 1.5) piece(u, u + 1.5, -1.25, 0.9, u < -7.4 || u > 10.4 ? '#E8E6E0' : '#17181A', 0.1);
      for (const u of [-4.6, 2]) { piece(u, u + 2, -0.1, 0.1, '#B3202C', 0.13, 0, 0.55); piece(u + 2, u + 4, -0.1, 0.1, '#B3202C', 0.13, 0.55, 0); piece(u + 1.5, u + 2.5, -0.35, 0.35, '#17181A', 0.16); }
      piece(-13, -8.6, -0.5, 0.2, '#B3202C', 0.13);
    }
    // its sides are closed from those walls to where the bank meets the deck: nobody walks on up into the slab. Open where a path or street goes through.
    const half = (ROOFS.find(([a, b]) => Q[0].s <= b && Q[Q.length - 1].s >= a)?.[2] ?? 5.5) + 0.2, R0 = d.ring, n2 = R0.length, ways = ctx.world.roads.filter((r) => !r.bridge && !d.src?.has(r.id) && !meta.osmIds.includes(r.id) && near(r.pts, d.ring[0], d.ring[1]) < 250);
    k.style(M.CON, '#AAA498');
    for (let i = 0; i < n2; i += 2) {
      const ax = R0[i], az = R0[i + 1], ex = R0[(i + 2) % n2] - ax, ez = R0[(i + 3) % n2] - az, l = Math.hypot(ex, ez), m = Math.ceil(l / 1.5);
      if (Math.abs(ex * d.dx + ez * d.dz) < l * 0.64) continue;   // (its ends)
      const nx = -ez / l, nz = ex / l, at = (j) => [ax + ex * j / m + nx * 0.25, az + ez * j / m + nz * 0.25];
      for (let j = 0; j < m; j++) {
        const A = at(j), B = at(j + 1), c = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], g = Math.min(H(...A), H(...B)), y = Math.min(top(...A), top(...B));
        if (y - g < 0.3 || near(Q.flatMap((p) => [p.x, p.z]), ...c) < half || ways.some((r) => near(r.pts, ...c) < r.width / 2 + 1 && y - g > 2)) continue;
        k.quad([[A[0], g - 0.5, A[1]], [B[0], g - 0.5, B[1]], [B[0], top(...B) + 0.02, B[1]], [A[0], top(...A) + 0.02, A[1]]], [-nx, 0, -nz], [[0, 0], [1.5, 0], [1.5, y - g], [0, y - g]]);
        k.solid(ccwRing(k.band(A, B, 0.3)), y, g - 2, { walkable: false });
      }
    }
    await pause();
  }

  // ------------------------------------------------------------------ steps to the streets
  for (const [id, count, w] of STEPS) {
    const r = ctx.world.roads.find((q) => q.id === id);
    if (!r) continue;
    let p = Array.from(r.pts); const n2 = p.length;
    let lo = H(p[0], p[1]), hi = H(p[n2 - 2], p[n2 - 1]);
    if (lo > hi) { p = p.reduce((o, _, i) => (i % 2 ? o : [p[i], p[i + 1], ...o]), []); [lo, hi] = [hi, lo]; }
    let L = 0; for (let i = 2; i < p.length; i += 2) L += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
    const n = count || Math.max(3, Math.round((hi - lo) / 0.165)), m = Math.max(1, Math.round(n / 12)), land = Math.max(0.2, Math.min(1.5, (L - n * 0.29) / (m + 1))), f = (L - land * (m + 1)) / m;
    const foot = k.stairs({ p, w, n, fl: Array.from({ length: m }, (_, i) => [land + i * (f + land), land + i * (f + land) + f]), lo: lo + 0.05, hi: hi + 0.05 }, '#C2BCB0', M.CON, 1.3);
    for (const sd of [1, -1]) R.rail(foot.filter((_, i) => i % 3 === 0 || i === foot.length - 1).map(([x, y, z, tx, tz]) => [x - tz * sd * (w / 2 - 0.06), y, z + tx * sd * (w / 2 - 0.06)]), 0.95, 0);
    ctx.treeless.push(Float32Array.from(k.band(p.slice(0, 2), p.slice(-2), w + 1)));
  }
  await pause();

  // ------------------------------------------------------------------ lamps, benches, racks, grasses, signs, art
  const F = sheet(ctx);
  const free = (o) => !roofed(o.x, o.z) && !SPANS.some(([a, b]) => o.s > a - 6 && o.s < b + 6), put = (s, u) => { const o = at(s, u); o.s = s; return o; };
  const level = (o) => Math.max(H(o.x, o.z), o.y - 0.5);
  for (let s = -90; s < 3680; s += 31) { const o = put(s, HW + 0.75); if (free(o)) k.lamp(o.x, o.z, o.y - 0.1, [o.tz, -o.tx]); }
  for (const [s, u] of [[-40, 4.4], [62, 4.4], [255, -4.4], [395, 4.6], [505, 4.6], [612, 4.6], [770, 4.6], [905, -4.4], [1130, 4.8], [1146, 4.8], [1210, 4.8], [1395, -4.4], [1545, 4.6], [1630, 4.6], [1735, 4.6], [1850, 4.6], [1940, 4.6], [2012, 4.8], [2020, 4.8], [2075, 4.8], [2290, 4.5], [2420, 4.5], [2490, 4.5], [2640, 4.5], [2770, 4.5], [2890, 4.5], [3000, 4.5], [3480, -4.5], [3545, 4.5], [3610, 4.5]]) {
    const o = put(s, u), y = level(o); if (Math.abs(y - o.y) < 0.7 && free(o)) k.bench(o.x, o.z, y, [o.tx * Math.sign(u), o.tz * Math.sign(u)]);
  }
  for (const [s0, n, u] of [[8, 6, 4.4], [1118, 8, 5.2], [1515, 5, -5], [2000, 6, 5]]) for (let i = 0; i < n; i++) {   // hoops for bicycles
    const o = put(s0 + i * 1.1, u), y = level(o), t = [-o.tz, o.tx], q = (d, h) => [o.x + t[0] * d, y + h, o.z + t[1] * d];
    k.style(M.STEEL, '#8F9496'); for (const [a, b] of [[q(-0.35, -0.2), q(-0.35, 0.8)], [q(-0.35, 0.8), q(0.35, 0.8)], [q(0.35, 0.8), q(0.35, -0.2)]]) k.beam(a, b, 0.05);
    k.round(o.x, o.z, 0.3, y + 0.8, y - 1);
  }
  // planted verges (2022 aerial): mulch, switchgrass that is tan in December, low shrubs
  const VERGE = [[300, 415, 1, 4, 6], [440, 700, 1, 4, 7], [720, 960, 1, 4, 5.5], [1060, 1110, 1, 4, 6], [1130, 1262, 1, 4.2, 6.5], [1160, 1260, -1, 4, 5.5], [1335, 1500, 1, 4, 5.5], [1515, 1765, 1, 4, 6.5], [1820, 1895, -1, 4, 6], [1900, 2085, -1, 4, 6.5], [2210, 2500, 1, 4, 6], [2595, 2800, 1, 4, 6], [2820, 3050, 1, 4, 5.5], [3112, 3188, 1, 4, 7], [3250, 3298, 1, 4, 7], [3316, 3380, 1, 4, 7], [3475, 3670, 1, 4, 6]], soil = G.rgb('#6A5238');
  for (const [a, b, sd, u0, u1] of VERGE) {
    const room = (p) => { for (const n of [1, 0.75, 0.5, 0.25]) if (![0.3, 0.65, 1].some((f) => road(p, sd * (HW + EDGE + 0.4 + (u1 - u0 + 1.1) * n * f)))) return n; return 0; };   // up to the kerb of a street beside it
    strip((p) => { const n = Math.min(room(p), p.s < a + 4 || p.s > b - 4 ? 0.4 : 1), U = [HW + EDGE - 0.1, HW + EDGE + 0.9 * n, HW + EDGE + 1.9 * n, HW + EDGE + (u1 - u0 + 1.1) * n].map((u) => { const c = edge(p, sd * u), y = Math.max(...[-1.2, 0, 1.2].map((d) => H(c[0] + p.tx * d, c[2] + p.tz * d))) + 0.05; return [c[0], y, c[2], c[0], M.BED, soil]; }), L = [U[0], U[1], U[1], U[2], U[2], U[3]]; U[0][1] = Math.max(p[sd].y, U[0][1]) - 0.01; return sd > 0 ? L : L.reverse(); }, (p) => p.s >= a && p.s <= b && free(p) && !p[sd].drop && room(p) > 0);
    for (let s = a, i = 0; s < b; s += 0.65 + hash(i + a) * 1.2, i++) {
      if (hash(i * 7 + a) < 0.25 + 0.5 * (((s / 23) | 0) % 2)) continue;   // in drifts
      const o = put(s, sd * (u0 + (u1 - u0) * hash(i * 3 + a))); if (!free(o) || ctx.ground.paved?.(o.x, o.z)) continue;
      tuft(F, o.x, H(o.x, o.z), o.z, 0.55 + 0.65 * hash(i + 9), i);
    }
  }
  // the banks in front of Virginia Avenue's abutments, under the edge of its deck: ivy, where the street's paint would show
  for (const [a, b] of [[88, 101], [125, 136]]) for (const sd of [1, -1]) {
    const U = [HW + EDGE - 0.3, 4.6, 6, 7.5, 9, 10.5, 12];
    strip((p) => { const L = U.map((u) => { const c = edge(p, sd * u), y = Math.max(...[-0.8, 0, 0.8].map((d) => H(c[0] + p.tx * d, c[2] + p.tz * d))) + 0.16; return [c[0], y, c[2], c[0], M.BED, G.rgb('#5C5A38')]; }).flatMap((q, i, o) => (i && i < o.length - 1 ? [q, q] : [q])); L[0][1] = Math.max(L[0][1], p.y - 0.5); return sd > 0 ? L : L.reverse(); }, (p) => p.s >= a && p.s <= b);
  }
  {   // the covered bridge between the two blocks of flats at the trail's southern bend (way 737362873), one storey up
    const A = [2968.4, 2349.2], B = [2996.9, 2333.9], y0 = 30.4, y1 = 33.7, l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = [-(B[1] - A[1]) / l, (B[0] - A[0]) / l], r = ccwRing(k.band(A, B, 2.5)), wide = ccwRing(k.band(A, B, 3));
    k.style(M.GLASS, '#3A4B52', 1.6); k.walls(r, y0, y1); k.style(M.STEEL, '#3A3C3E'); k.walls(wide, y0 - 0.35, y0 + 0.1); k.cap(wide, y0 - 0.35, false); k.cap(wide, y0 + 0.1); k.style(M.CON, '#DAD9D4'); k.walls(wide, y1 - 0.2, y1 + 0.15); k.cap(wide, y1 + 0.15); k.cap(wide, y1 - 0.2, false);
    k.style(M.STEEL, '#4A4D50'); const q = (t, d, y) => [A[0] + (B[0] - A[0]) * t + n[0] * d, y, A[1] + (B[1] - A[1]) * t + n[1] * d];
    for (const d of [1.33, -1.33]) for (let i = 0; i < 8; i++) k.beam(q(i / 8, d, i % 2 ? y1 - 0.2 : y0), q((i + 1) / 8, d, i % 2 ? y0 : y1 - 0.2), 0.14);
    k.solid(wide, y1 + 0.15, y0 - 0.35);
  }
  await pause();
  // terraces of the restaurants above the trail south of Angier Springs Road: a low wall, a railing, steps, tables under square umbrellas (2022 aerial)
  for (const [n, [a, b, step]] of [[1572, 1598, 1578], [1608, 1636, 1622], [1643, 1661, 1652], [1665, 1698, 1690]].entries()) {
    const u0 = -8.2, u1 = -15.8, q = (s, u, y) => { const o = at(s, u); return [o.x, y, o.z]; };
    let y = -99; for (let s = a; s <= b; s += 2) for (let u = u0; u >= u1; u -= 1.5) { const o = at(s, u); y = Math.max(y, H(o.x, o.z) + 0.06); }
    const S = []; for (let s = a; s < b; s += 5) S.push(s); S.push(b);
    for (let i = 1; i < S.length; i++) {
      const c = [q(S[i - 1], u0, y), q(S[i], u0, y), q(S[i], u1, y), q(S[i - 1], u1, y)], r = ccwRing(c.flatMap((v) => [v[0], v[2]])), v = c.map((e) => G.vx(e[0], y, e[2], [0, 1, 0], e[0], e[2], n % 2 ? M.BOARD : M.PAVER, G.rgb(n % 2 ? '#8A6C4C' : '#9A8A7C'), 0.2));
      G.tri(v[0], v[1], v[2]); G.tri(v[0], v[2], v[3]);
      k.style(M.GRANITE, '#A0988A'); k.walls(r, y - 3, y - 0.005); k.solid(r, y, y - 3);
    }
    for (const [s0, s1] of [[a, step - 1.2], [step + 1.2, b]]) { const l = []; for (let s = s0; s < s1; s += 5) l.push(q(s, u0 - 0.1, y)); l.push(q(s1, u0 - 0.1, y)); R.rail(l, 1, n % 2); for (let i = 1; i < l.length; i++) k.solid(ccwRing(k.band([l[i - 1][0], l[i - 1][2]], [l[i][0], l[i][2]], 0.1)), y + 1, y - 1, { walkable: false }); }
    const t0 = at(step, -HW - 0.6), dip = at(step, -5), lo = Math.min(t0.y - 0.02, H(dip.x, dip.z) + 0.1), N = Math.max(3, Math.ceil((y - lo) / 0.165)), g0 = u0 + N * 0.3 + 0.3, foot = at(step, Math.min(g0, -HW - 0.6)), top = at(step, u0 + 0.02), fl = Math.hypot(top.x - foot.x, top.z - foot.z);
    k.stairs({ p: [foot.x, foot.z, top.x, top.z], w: 2.2, n: N, fl: [[0.2, fl - 0.05]], lo, hi: y }, '#B9B3A6', M.CON, 1);
    const on0 = at(step, u0 + 0.15), on1 = at(step, u0 - 0.4); k.solid(ccwRing(k.band([on0.x, on0.z], [on1.x, on1.z], 2.2)), y, y - 1);   // no gap between the top step and the floor
    const CLOTH = ['#E9E3D3', '#2F5F93', '#F3F1EA', '#B5482F'][n];
    for (let s = a + 2.4, i = 0; s < b - 1.6; s += 4.1, i++) for (const u of [-10.2, -13.7]) {
      const o = at(s, u + (i % 2) * 0.3), t = [o.tx, o.tz], f = (d, e, h) => [o.x + t[0] * d - t[1] * e, y + h, o.z + t[1] * d + t[0] * e];
      if (hash(i * 13 + n + (u < -12 ? 5 : 0)) > 0.22) {   // the umbrella
        const C = [f(-1.4, -1.4, 2.25), f(1.4, -1.4, 2.25), f(1.4, 1.4, 2.25), f(-1.4, 1.4, 2.25)], tip = f(0, 0, 2.85);
        k.style(M.PLAIN, CLOTH); C.forEach((c, j) => { const d = C[(j + 1) % 4], m = [(c[0] + d[0]) / 2 - o.x, 1.6, (c[2] + d[2]) / 2 - o.z], l = Math.hypot(...m); k.quad([c, d, tip, tip], m.map((v) => v / l), [[0, 0], [1, 0], [1, 1], [0, 1]]); k.quad([c, d, tip, tip], m.map((v) => -v / l), [[0, 0], [1, 0], [1, 1], [0, 1]]); });
        k.style(M.STEEL, '#3A3C3E'); k.walls(circle(o.x, o.z, 0.035, 5), y, y + 2.8);
      }
      k.style(M.PLAIN, '#7B5A3C'); k.box(circle(o.x, o.z, 0.42, 8), y + 0.7, y + 0.75); k.style(M.STEEL, '#3A3C3E'); k.walls(circle(o.x, o.z, 0.05, 5), y, y + 0.7); k.round(o.x, o.z, 0.42, y + 0.75, y);
      for (const [d, e] of [[0.85, 0], [-0.85, 0], [0, 0.85], [0, -0.85]]) {   // chairs
        const c = f(d, e, 0), h = [f(d * 1.22, e * 1.22, 0)], w = [c[0], c[2]], back = [h[0][0], h[0][2]], side = [(back[1] - w[1]), -(back[0] - w[0])], l = Math.hypot(...side), z = [side[0] / l * 0.2, side[1] / l * 0.2];
        k.style(M.STEEL, '#43474A'); k.box(ccwRing(k.band([w[0] - z[0], w[1] - z[1]], [w[0] + z[0], w[1] + z[1]], 0.38)), y + 0.4, y + 0.45); k.box(ccwRing(k.band([back[0] - z[0], back[1] - z[1]], [back[0] + z[0], back[1] + z[1]], 0.04)), y + 0.05, y + 0.85);
      }
    }
    ctx.treeless.push(Float32Array.from(ccwRing([q(a - 1, u0 + 2.2, 0), q(b + 1, u0 + 2.2, 0), q(b + 1, u1 - 1, 0), q(a - 1, u1 - 1, 0)].flatMap((v) => [v[0], v[2]]))), Float32Array.from(k.band([foot.x + (foot.x - top.x) * 0.5, foot.z + (foot.z - top.z) * 0.5], [top.x, top.z], 3.6)));
  }
  await pause();
  // posts with a rope beside the beds at Ponce City Market
  for (const [a, b, u] of [[1062, 1108, 3.75], [1132, 1262, 3.75]]) { let q0 = null; for (let s = a; s <= b; s += 3) { const o = put(s, u), q = [o.x, o.y + 0.62, o.z]; k.style(M.PLAIN, '#6B5137'); k.box(circle(o.x, o.z, 0.06, 5), o.y - 0.3, o.y + 0.75); if (q0) { k.style(M.PLAIN, '#B7A27C'); const m = [(q[0] + q0[0]) / 2, (q[1] + q0[1]) / 2 - 0.12, (q[2] + q0[2]) / 2]; k.beam(q0, m, 0.03); k.beam(m, q, 0.03); } q0 = q; } }
  // name posts at the ways in
  for (const [s, u, where] of [[14, 3.9, '10TH ST & MONROE DR'], [1003, 3.9, 'PONCE DE LEON AVE'], [1264, 4.1, 'NORTH AVE'], [1503, 4, 'ANGIER SPRINGS RD'], [1768, 3.9, 'RALPH MCGILL BLVD'], [1994, 4.2, 'FREEDOM PKWY'], [2596, 4, 'HIGHLAND AVE'], [3074, 4, 'IRWIN ST'], [3476, 4, 'EDGEWOOD AVE']]) {
    const o = put(s, u), t = [-o.tz, o.tx], y = Math.max(o.y - 0.3, H(o.x, o.z)), r = ccw(k.band([o.x - t[0] * 0.5, o.z - t[1] * 0.5], [o.x + t[0] * 0.5, o.z + t[1] * 0.5], 0.1));
    k.style(M.STEEL, '#2E3A44'); k.box(r, y - 0.3, y + 2.5); k.solid(r, y + 2.5, y - 1, { walkable: false });
    for (const e of [1, -1]) { const d = [t[0] * e, t[1] * e], c = (v) => [o.x + d[1] * -0.062 * 1, v, o.z + d[0] * 0.062]; T.style(K.SIGN, '#F4F1E8', 0.35); for (const [str, v, h] of [['BELTLINE', 2.2, 0.13], ['EASTSIDE TRAIL', 1.98, 0.075], [where, 1.7, 0.058]]) { const q = c(y + v); T.text(str, q[0], q[1], q[2], d, h); } }
  }
  // art of our own beside the trail: rings, leaning blades, a stack
  const art = (s, u, f) => { const o = put(s, u); f(o, level(o)); k.round(o.x, o.z, 0.9, level(o) + 3, level(o) - 1); };
  art(365, 6, (o, y) => ['#E4572E', '#17BEBB', '#FFC914'].forEach((c, i) => { const r = 1.5 - i * 0.4, n = 14, q = (a) => [o.x + o.tx * r * Math.cos(a) - o.tz * i * 0.25, y + 1.6 + r * Math.sin(a), o.z + o.tz * r * Math.cos(a) + o.tx * i * 0.25]; k.style(M.PLAIN, c); for (let j = 0; j < n; j++) k.beam(q(j / n * Math.PI * 2), q((j + 1.05) / n * Math.PI * 2), 0.16); }));
  art(1940, 6.5, (o, y) => { for (let i = 0; i < 9; i++) { const a = i * 0.35, b = [o.x + o.tx * (i - 4) * 0.42, o.z + o.tz * (i - 4) * 0.42]; k.style(M.PLAIN, i % 2 ? '#5B4B9A' : '#EE8FB0'); k.beam([b[0], y - 0.2, b[1]], [b[0] - o.tz * Math.sin(a) * 1.1, y + 2.2 + Math.cos(a) * 0.9, b[1] + o.tx * Math.sin(a) * 1.1], 0.14); } });
  art(2310, 5.8, (o, y) => ['#2E282A', '#76B041', '#F2E8D5', '#E4572E'].forEach((c, i) => { k.style(M.PLAIN, c); const w = 1.1 - i * 0.2, a = i * 0.5, t = [Math.cos(a), Math.sin(a)]; k.box(ccw(k.band([o.x - t[0] * w, o.z - t[1] * w], [o.x + t[0] * w, o.z + t[1] * w], w * 1.4)), y - 0.2 + i * 0.75, y + 0.55 + i * 0.75); }));
  art(2870, 5.6, (o, y) => { k.style(M.RUST, '#8A5238'); for (let i = 0; i < 5; i++) { const b = [o.x + o.tx * (i - 2) * 0.8, o.z + o.tz * (i - 2) * 0.8], h = 1.4 + Math.abs(2 - i) * 0.6; k.box(ccw(k.band([b[0] - o.tz * 0.6, b[1] + o.tx * 0.6], [b[0] + o.tz * 0.6, b[1] - o.tx * 0.6], 0.08)), y - 0.3, y + h); } });

  // the rows along the trail: middle-sized trees at even spacing on both sides, south of North Avenue and from Irwin Street to Edgewood (2024 aerial); [x, z, species, scale]
  const rows = ctx.anchors.regionTrees ||= [], taken = ctx.world.buildings.filter((b) => !b.part && b.cx > 2900 && b.cx < 3400 && b.cz > 430 && b.cz < 2300), T0 = ctx.world.trees, near0 = ctx.world.roads.filter((r) => LANES.test(r.kind) && r.pts.some((v, i) => i % 2 === 0 && v > 2900 && v < 3500));
  for (const [a, b, gap, us] of [[1340, 1764, 10.5, [5.4, -5.6]], [3085, 3425, 9.5, [5.4, -5.4]], [3486, 3560, 9.5, [5.6, -5.4]]]) for (const u of us) for (let s = a + (u < 0 ? gap / 2 : 0); s < b; s += gap) {
    const o = at(s, u), c = Math.abs(H(o.x, o.z) - o.y); if (c > 1.2 || roofed(o.x, o.z) || near0.some((r) => near(r.pts, o.x, o.z) < r.width / 2 + 2.5)) continue;
    if (taken.some((b) => Math.abs(b.cx - o.x) < 80 && Math.abs(b.cz - o.z) < 80 && (inRing(b.ring, o.x, o.z) || near(b.ring, o.x, o.z) < 2.2))) continue;
    let d = 9; for (let i = 0; i < T0.length; i += 2) if (Math.abs(T0[i] - o.x) < 9 && Math.abs(T0[i + 1] - o.z) < 9) d = Math.min(d, Math.hypot(T0[i] - o.x, T0[i + 1] - o.z)); if (d < 4) continue;
    const h = hash(s * 7 | 0); rows.push(o.x, o.z, h < 0.3 ? 2 : 0, h < 0.3 ? 0.95 : 0.4 + 0.12 * hash(s * 3 | 0));
  }
  // ------------------------------------------------------------------ no trees on either way
  for (let i = 0; i < P.length - 8; i += 8) { const q = P.slice(i, i + 9); ctx.treeless.push(Float32Array.from(ccw([...q.map((p) => edge(p, 3.4)), ...q.map((p) => edge(p, -3.4)).reverse()].flatMap((e) => [e[0], e[2]])))); }
  for (const [a, b, w] of SPANS) { const q = P.filter((p) => p.s > a - 5 && p.s < b + 5); ctx.treeless.push(Float32Array.from(ccw([...q.map((p) => edge(p, w + 1.2)), ...q.map((p) => edge(p, -w - 1.2)).reverse()].flatMap((e) => [e[0], e[2]])))); }   // the bridges are wider
  for (let i = 0; i < P2.length - 3; i += 4) { const q = P2.slice(i, i + 5); ctx.treeless.push(Float32Array.from(ccw([...q.map((p) => edge(p, 4)), ...q.map((p) => edge(p, -4)).reverse()].flatMap((e) => [e[0], e[2]])))); }
  const g = new THREE.Group(), things_ = k.mesh(`${KEY}:things`), signs = T.mesh(`${KEY}:signs`);
  things_.material = trailMaterial(ctx); signs.material = facadeMaterial(ctx);
  ctx.castShadow(things_);
  g.add(G.mesh(trailMaterial(ctx), `${KEY}:trail`, true), things_, signs, F.mesh(trailMaterial(ctx), `${KEY}:grasses`), R.mesh(railMaterial(ctx), `${KEY}:railings`));
  RIDE = riders(ctx, P);
  g.add(RIDE.mesh); ctx.castShadow(RIDE.mesh, RIDE.depth);
  return g;
}
let RIDE = null;
export function update(dt) { RIDE?.update(dt); }

function inRing(r, x, z) {
  let c = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
  return c;
}
