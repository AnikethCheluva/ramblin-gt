// Historic Fourth Ward Park, opened in June 2011: a storm water pond in a granite bowl twelve metres under the streets, an
// amphitheatre, a water wall, a playground, a splash pad and, beside the BeltLine, the city's first skatepark.
// The ground is the 2018/19 lidar in fine triangles (fourth_ward_data.js, fourth_ward_tin.js). grade() lowers the game's
// 5 m grid under it, so that only the fine ground is seen and walked on.
// Research, sources and measured levels: S/east/beltline/beltline.md.
import { circle, ccw, rect } from '../landmarks/skyline.js';
import { M, trailMaterial, railMaterial, sheet, things } from './beltline_look.js';
import { furnish, skate } from './fourth_ward_things.js';
import { town, TOWN_IDS } from './fourth_ward_town.js';
import { unpack } from './fourth_ward_tin.js';
import { PARK, SKATE, WALLS, STAIRS, FAN, POND, IDS } from './fourth_ward_data.js';
import { done } from '../core/breathe.js';

// short walks that lie wholly on the fine ground, which shows them already
const OVER = ['w182470297', 'w496236683', 'w496236707', 'w496236717', 'w496236749', 'w182527943', 'w182527944', 'w1434487774', 'w1434487775', 'w182529834', 'w182529851', 'w496236690'];

const WALKS = ['w496236700', 'w496236684', 'w182529857', 'w182470299', 'w1229184091'];   // laid by verge()

export const meta = {
  key: 'es_fourth_ward', name: 'Historic Fourth Ward Park', anchor: [2985, 670], osmIds: [...IDS, ...OVER, ...WALKS, ...TOWN_IDS], replaces: ['beltline'],
  facts: ['Opened in 2011 on 17 acres', 'The pond holds back storm water', "Atlanta's first public skatepark"],
};

const KEY = 'es_fourth_ward', YW = -13.85, DECK = -12.68;
const inRing = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
// Wherever the 5 m grid would still come through the fine ground, its nodes under that ground go down (those outside keep their height).
function* sink(T) {   // (no arrays made per triangle or sample, and S in one typed array: the same numbers, summed in the same order)
  const { H, nx } = T, under = new Set();
  let S = new Float64Array(1 << 20), n = 0;
  for (const u of U) for (const [, I] of u.T) for (let i = 0; i < I.length; i += 3) {
    if (!(i % 3072)) yield;
    const P = u.P, a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, d = (P[b + 2] - P[c + 2]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 2] - P[c + 2]);
    const i0 = Math.floor((Math.min(P[a], P[b], P[c]) - T.x0) / 5), j0 = Math.floor((Math.min(P[a + 2], P[b + 2], P[c + 2]) - T.z0) / 5);
    const i1 = Math.floor((Math.max(P[a], P[b], P[c]) - T.x0) / 5), j1 = Math.floor((Math.max(P[a + 2], P[b + 2], P[c + 2]) - T.z0) / 5);
    for (let q = i0; q <= i1 + 1; q++) for (let w = j0; w <= j1 + 1; w++) { const x = T.x0 + q * 5, z = T.z0 + w * 5, s = ((P[b + 2] - P[c + 2]) * (x - P[c]) + (P[c] - P[b]) * (z - P[c + 2])) / d, t = ((P[c + 2] - P[a + 2]) * (x - P[c]) + (P[a] - P[c]) * (z - P[c + 2])) / d; if (s > -0.01 && t > -0.01 && s + t < 1.01) under.add(w * nx + q); }
    const m = Math.max(1, Math.ceil(Math.max(Math.hypot(P[a] - P[b], P[a + 2] - P[b + 2]), Math.hypot(P[c] - P[b], P[c + 2] - P[b + 2]), Math.hypot(P[a] - P[c], P[a + 2] - P[c + 2])) / 1.5));
    const more = ((m + 1) * (m + 2) / 2) * 3;
    if (n + more > S.length) { const was = S; S = new Float64Array(Math.max(S.length * 2, n + more)); S.set(was.subarray(0, n)); }
    for (let q = 0; q <= m; q++) for (let w = 0; w <= m - q; w++) { const f = q / m, g = w / m, h = 1 - f - g; S[n++] = P[a] * f + P[b] * g + P[c] * h; S[n++] = P[a + 1] * f + P[b + 1] * g + P[c + 1] * h; S[n++] = P[a + 2] * f + P[b + 2] * g + P[c + 2] * h; }
  }
  for (let pass = 0; pass < 5; pass++) for (let i = 0; i < n; i += 3) {
    if (!(i % 30000)) yield;
    const fx = (S[i] - T.x0) / 5, fz = (S[i + 2] - T.z0) / 5, q = Math.floor(fx), w = Math.floor(fz), a = fx - q, c = fz - w, k = w * nx + q, lo = a + c <= 1;
    const n0 = lo ? k : k + nx + 1, v0 = lo ? 1 - a - c : a + c - 1, n1 = lo ? k + 1 : k + nx, v1 = lo ? a : 1 - a, n2 = lo ? k + nx : k + 1, v2 = lo ? c : 1 - c;
    const over = ((0 + H[n0] * v0) + H[n1] * v1) + H[n2] * v2 - S[i + 1] + 0.06;
    if (over <= 0) continue;
    const o0 = v0 > 0.05 && under.has(n0), o1 = v1 > 0.05 && under.has(n1), o2 = v2 > 0.05 && under.has(n2);
    let sum = 0;
    if (o0) sum = sum + v0 * v0;
    if (o1) sum = sum + v1 * v1;
    if (o2) sum = sum + v2 * v2;
    if (o0) H[n0] -= Math.min(1.5, over * v0 / sum);
    if (o1) H[n1] -= Math.min(1.5, over * v1 / sum);
    if (o2) H[n2] -= Math.min(1.5, over * v2 / sum);
  }
}

// the height of the 5 m grid at a place, as terrain.js has it
const heightOn = ({ x0, z0, nx, H }, x, z) => { const a = (x - x0) / 5, c = (z - z0) / 5, i = Math.floor(a), j = Math.floor(c), u = a - i, v = c - j, k = j * nx + i; return u + v <= 1 ? H[k] * (1 - u - v) + H[k + 1] * u + H[k + nx] * v : H[k + nx + 1] * (u + v - 1) + H[k + nx] * (1 - u) + H[k + 1] * (1 - v); };
let U = null, WAS = null;   // the two grounds, and the 5 m grid as it was, between grade() and build()
export const grade = (T) => done(gradeSteps(T));
export function* gradeSteps(T) {   // the same, a piece at a time (regions.js)
  U = [unpack(PARK)];
  yield;
  U.push(unpack(SKATE));
  yield; WAS = { ...T, H: T.H.slice(), now: T };
  // the nodes were numbered on the grid as it was 1217 wide (x -2400 to 3680, z from -2720, 5 m)
  for (const u of U) for (const [k, y] of u.grid) T.H[((k / 1217) | 0) * T.nx + (k % 1217)] = y;
  yield* sink(T);
  for (let z = 600; z < 740; z += 5) for (let x = 2965; x < 3036; x += 5) if (inRing(POND, x, z)) { const k = Math.round((z - T.z0) / 5) * T.nx + Math.round((x - T.x0) / 5); T.H[k] = Math.min(T.H[k], YW - 1.2); }   // the pond's bed
}

const LOOK = {
  agg: [M.AGG, '#94806F'], asp: [M.ASPHALT, '#77787A'], bed: [M.BED, '#6A5238'], blue: [M.RUBBER, '#3E6FB5'], board: [M.BOARD, '#8A6A48'], con: [M.CON, '#C4BDAF'], disc: [M.DISC, '#A9A59C'],
  green: [M.RUBBER, '#78A884'], lawn: [M.LAWN, '#79A13C'], mulch: [M.BED, '#5E4632'], paver: [M.PAVER, '#9C8574', 0.2], plaza: [M.PLAZA, '#A08A7A'], pool: [M.POOL, '#5F8C96'], reed: [M.REED, '#7D6A42'],
  splash: [M.SPLASH, '#9AB8C8'], stone: [M.STONE, '#A8A195'], water: [M.WATER, '#2C3A2E'], skate: [M.SKATE, '#B9B7B0'],
};

// the fine ground as one mesh, and a look-up of its height
// the level of the street at (x, z), or Infinity beside it: the park's ground and its verge stay under the lanes
let LANES = [];
const street = (ctx, x, z) => {
  for (const { pts: p, width: w, box: b } of LANES) for (let i = 0; i + 3 < p.length && x > b[0] && x < b[2] && z > b[1] && z < b[3]; i += 2) {
    const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], m = Math.abs(dx) + Math.abs(dz) + 12; if (Math.abs(x - p[i]) > m || Math.abs(z - p[i + 1]) > m) continue;
    const t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(x - p[i] - dx * t, z - p[i + 1] - dz * t) < w / 2 + 0.3) return ctx.ground.drawnAt(x, z) - 0.05;
  }
  return Infinity;
};
async function ground(ctx, u, name, more) {
  LANES = ctx.world.roads.filter((r) => /^(trunk|residential|living_street|tertiary)/.test(r.kind) && !r.tunnel && !r.bridge && r.pts.some((v, i) => i % 2 === 0 && v > 2850 && v < 3560 && r.pts[i + 1] > 500 && r.pts[i + 1] < 1200))
    .map(({ pts, width }) => { const X = pts.filter((_, i) => !(i & 1)), Z = pts.filter((_, i) => i & 1), e = width / 2 + 1; return { pts, width, box: [Math.min(...X) - e, Math.min(...Z) - e, Math.max(...X) + e, Math.max(...Z) + e] }; });   // box: nothing further off is on it
  for (let i = 0; i < u.P.length; i += 3) { u.P[i + 1] = Math.min(u.P[i + 1], street(ctx, u.P[i], u.P[i + 2])); if (!(i % 6144) && ctx.due()) await ctx.rest(); }
  const G = sheet(ctx), at = new Map(), CELL = 4, key = (i, j) => i * 4096 + j;
  for (const [kind, I] of u.T) {
    const [k, hex, seed = 0] = LOOK[kind] || LOOK[kind.slice(0, 5)], col = G.rgb(hex), own = new Map();
    const vx = (i) => { let v = own.get(i); if (v === undefined) own.set(i, (v = G.vx(u.P[i * 3], u.P[i * 3 + 1], u.P[i * 3 + 2], k === M.WATER || k === M.POOL ? [0, 1, 0] : [u.N[i * 3], u.N[i * 3 + 1], u.N[i * 3 + 2]], u.P[i * 3], u.P[i * 3 + 2], k, col, seed))); return v; };
    for (let t = 0; t < I.length; t += 3) {
      const q = [I[t], I[t + 1], I[t + 2]], xs = q.map((i) => u.P[i * 3]), zs = q.map((i) => u.P[i * 3 + 2]);
      G.tri(...q.map(vx));
      for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.max(...xs) / CELL; i++) for (let j = Math.floor(Math.min(...zs) / CELL); j <= Math.max(...zs) / CELL; j++) { const c = key(i, j); if (!at.has(c)) at.set(c, []); at.get(c).push(q); }
    }
  }
  const P = u.P, y = (x, z) => {
    for (const [a, b, c] of at.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || []) {
      const [ax, az, bx, bz, cx, cz] = [P[a * 3], P[a * 3 + 2], P[b * 3], P[b * 3 + 2], P[c * 3], P[c * 3 + 2]], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      const s = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, t = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
      if (s >= -0.001 && t >= -0.001 && s + t <= 1.001) return s * P[a * 3 + 1] + t * P[b * 3 + 1] + (1 - s - t) * P[c * 3 + 1];
    }
    return null;
  };
  await more?.(G, y);
  return { mesh: G.mesh(trailMaterial(ctx), `${KEY}:${name}`, true), y };
}

// The verge: where grade() lowered a node, the 5 m cells round it sag beyond the fine ground's edge as well. There the old
// surface is laid again in squares of 1.25 m, up to that edge and a little under it (on the street's side lower still: its kerb and lanes lie on top).
// The engine's walks would sag with the grid: those that cross such a place are laid here, on the old surface.
// ponytail: not between the pond's walls, where two levels meet inside one cell and nobody sees the ground
async function verge(ctx, G, was, fine, roads) {
  const T = was.now, { nx, x0, z0, H } = T, D = 1.25, old = (x, z) => heightOn(was, x, z), own = new Map();
  const pond = (x, z) => (x > 2936 && x < 3036 && z > 575 && z < 762) || (x > 3003 && x < 3028 && z > 1032 && z < 1047);   // (and the steps at the south gate)
  const pt = (i, j) => {
    const k = `${i},${j}`; let v = own.get(k);
    if (!v) { const x = x0 + i * D, z = z0 + j * D, f = fine(x, z), y = old(x, z); own.set(k, (v = { x, z, in: f !== null, y: Math.min(street(ctx, x, z), (f === null ? y : f - 0.06) - (z < 575 ? 0.12 : 0)), low: y - heightOn(T, x, z), f })); }
    return v;
  };
  const vx = (v) => (v.i ??= (() => { const a = old(v.x - 1, v.z) - old(v.x + 1, v.z), b = old(v.x, v.z - 1) - old(v.x, v.z + 1), l = Math.hypot(a, 2, b), city = v.z < 575 || (v.x > 3015 && v.z > 770 && v.z < 793); return G.vx(v.x, v.y, v.z, [a / l, 2 / l, b / l], v.x, v.z, city ? M.CON : M.LAWN, G.rgb(city ? '#C4BDAF' : '#6B9844'), 0); })());
  for (const [X0, Z0, X1, Z1] of [[2920, 540, 3060, 1080], [3355, 1030, 3500, 1150]]) for (let z = Z0; z < Z1; z += 5) for (let x = X0; x < X1; x += 5) {
    if (x === X0 && ctx.due()) await ctx.rest();
    const k = Math.round((z - z0) / 5) * nx + Math.round((x - x0) / 5);
    if (![k, k + 1, k + nx, k + nx + 1].some((n) => was.H[n] - H[n] > 0.1)) continue;
    const i0 = Math.round((x - x0) / D), j0 = Math.round((z - z0) / D);
    for (let i = i0; i < i0 + 4; i++) for (let j = j0; j < j0 + 4; j++) {
      const q = [pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j)], Y = q.map((v) => v.y);
      if (pond(q[0].x, q[0].z) || q.every((v) => v.in) || !q.some((v) => v.low > 0.12) || Math.max(...Y) - Math.min(...Y) > 1) continue;
      const a = q.map(vx); G.tri(a[0], a[1], a[2]); G.tri(a[0], a[2], a[3]);
    }
  }
  const col = G.rgb('#C4BDAF'), top = (x, z) => Math.max(...[-0.7, 0, 0.7].flatMap((a) => [-0.7, 0, 0.7].map((b) => Math.max(old(x + a, z + b), fine(x + a, z + b) ?? -99))));
  for (const r of roads) if (WALKS.includes(r.id)) {
    const p = r.pts, S = [];
    for (let i = 0; i + 3 < p.length; i += 2) { const n = Math.ceil(Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) / 1.2); for (let k = i ? 1 : 0; k <= n; k++) S.push([p[i] + (p[i + 2] - p[i]) * k / n, p[i + 1] + (p[i + 3] - p[i + 1]) * k / n]); }
    let last = null;
    S.forEach(([x, z], i) => {
      const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, e = [-1.2, 0, 1.2].map((u) => [x - tz * u, z + tx * u]), f = e.map((q) => fine(...q));
      const row = r.id !== WALKS[0] && f.every((v) => v !== null) ? null : e.map((q, j) => G.vx(q[0], Math.min(top(...q) + 0.05, street(ctx, ...q)), q[1], [0, 1, 0], q[0], q[1], M.CON, col, 0));
      if (row && last) for (const j of [0, 1]) { G.tri(last[j], last[j + 1], row[j]); G.tri(row[j], last[j + 1], row[j + 1]); }
      last = row;
    });
  }
}

// A wall without the runs that hold nothing up (the first seat's end, stumps under 3 m) and without the way through it at the top of the north steps.
const GATE = [3014.8, 590.9, 1.35];
function parts(w) {
  const at = (i) => [w.p[i * 2], w.p[i * 2 + 1], w.l[i], w.r[i]], out = [];
  let run = [];
  const end = () => { if (run.length > 1 && (w.lip || Math.hypot(run[0][0] - run[run.length - 1][0], run[0][1] - run[run.length - 1][1]) > 3)) out.push({ ...w, p: run.flatMap((v) => [v[0], v[1]]), l: run.map((v) => v[2]), r: run.map((v) => v[3]) }); run = []; };
  for (let i = 0; i < w.l.length; i++) {
    const a = at(i);
    if (!w.lip && Math.abs(a[2] - a[3]) < 0.25) { end(); continue; }
    if (i) { const b = at(i - 1), m = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.3)); if (Math.hypot(a[0] - GATE[0], a[1] - GATE[1]) < 4) for (let j = 1; j < m; j++) { const c = b.map((v, q) => v + (a[q] - v) * j / m); if (Math.hypot(c[0] - GATE[0], c[1] - GATE[1]) < GATE[2]) end(); else run.push(c); } }
    if (Math.hypot(a[0] - GATE[0], a[1] - GATE[1]) < GATE[2]) end(); else run.push(a);
  }
  end();
  return out;
}

// Granite walls with a pale cap; where the drop is deep, a steel railing on them.
function wall(k, R, w) {
  const n = w.p.length / 2, hi = w.l.map((v, i) => Math.max(v, w.r[i])), lo = w.l.map((v, i) => Math.min(v, w.r[i]));
  const win = (a, r, f) => a.map((_, i) => f(a.slice(Math.max(0, i - r), i + r + 1)));
  const seat = !w.lip, top = seat ? hi : win(win(hi, 2, (a) => a.sort((p, q) => p - q)[a.length >> 1]), 2, (a) => a.reduce((p, q) => p + q) / a.length).map((v, i) => Math.max(v, lo[i]) + w.lip);
  const P = [];
  for (let i = 0; i < n; i++) P.push([w.p[i * 2], w.p[i * 2 + 1], top[i], lo[i]]);
  const keep = [P[0]];   // straight runs of even height need no points between
  let last = 0;
  for (let i = 1; i < n - 1; i++) {
    const a = P[last], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let off = 0;
    for (let j = last + 1; j <= i; j++) { const f = ((P[j][0] - a[0]) * (b[0] - a[0]) + (P[j][1] - a[1]) * (b[1] - a[1])) / (L * L); off = Math.max(off, Math.abs((P[j][0] - a[0]) * (b[1] - a[1]) - (P[j][1] - a[1]) * (b[0] - a[0])) / L, Math.abs(P[j][2] - a[2] - (b[2] - a[2]) * f), (Math.abs(P[j][3] - a[3]) - 1) * 0.1); }
    if (off > 0.07 || L > 7) { keep.push(P[i]); last = i; }
  }
  keep.push(P[n - 1]);
  const m = keep.length, side = keep.map((p, i) => { const a = keep[Math.max(0, i - 1)], b = keep[Math.min(m - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; });
  const pt = (i, d, y) => [keep[i][0] + side[i][0] * d, y, keep[i][1] + side[i][1] * d];
  let u = 0;
  for (let i = 1; i < m; i++) {
    const a = keep[i - 1], b = keep[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), T = 0.12, bot = Math.min(a[3], b[3]) - 0.6;
    for (const s of [1, -1]) {
      const nr = [side[i][0] * s, 0, side[i][1] * s], f = (d, y0, y1, hex, kind) => { k.style(kind, hex); k.quad([pt(i - 1, d * s, y0[0]), pt(i, d * s, y0[1]), pt(i, d * s, y1[1]), pt(i - 1, d * s, y1[0])], nr, [[u, y0[0]], [u + L, y0[1]], [u + L, y1[1]], [u, y1[0]]]); };
      f(0.21, [bot, bot], [a[2] - T, b[2] - T], '#8C867C', M.GRANITE);
      f(0.26, [a[2] - T, b[2] - T], [a[2], b[2]], '#B9B3A7', M.CON);
    }
    k.style(M.CON, '#B9B3A7');
    k.quad([pt(i - 1, 0.26, a[2]), pt(i, 0.26, b[2]), pt(i, -0.26, b[2]), pt(i - 1, -0.26, a[2])], [0, 1, 0], [[u, 0], [u + L, 0], [u + L, 0.5], [u, 0.5]]);
    const r = ccw([...pt(i - 1, 0.24, 0), ...pt(i, 0.24, 0), ...pt(i, -0.24, 0), ...pt(i - 1, -0.24, 0)].filter((_, q) => q % 3 !== 1));
    k.solid(r, Math.max(a[2], b[2]) + (w.rail ? 1.05 : 0), bot, { walkable: !w.rail });
    u += L;
  }
  for (const [i, e] of [[0, -1], [m - 1, 1]]) { k.style(M.GRANITE, '#8C867C'); const t = [side[i][1] * e, 0, -side[i][0] * e], y0 = keep[i][3] - 0.6; k.quad([pt(i, 0.21, y0), pt(i, -0.21, y0), pt(i, -0.21, keep[i][2]), pt(i, 0.21, keep[i][2])], t, [[0, y0], [0.42, y0], [0.42, keep[i][2]], [0, keep[i][2]]]); }
  if (w.rail) R.rail(keep.map((p) => [p[0], p[2], p[1]]), 1.05, 0);
}

// a bridge or pier along the points L ([x, z][]), w wide, its top at y, with railings
function pier(k, R, L, w, y, rails = [1, -1], ends = false) {
  const n = L.length, side = L.map((_, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; });
  const p = (i, d, h) => [L[i][0] + side[i][0] * d, h, L[i][1] + side[i][1] * d], h = w / 2;
  let u = 0;
  for (let i = 1; i < n; i++) {
    const l = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]);
    k.style(M.BOARD, '#8C6E4E', i); k.quad([p(i - 1, h, y), p(i, h, y), p(i, -h, y), p(i - 1, -h, y)], [0, 1, 0], [[u, h], [u + l, h], [u + l, -h], [u, -h]]);
    k.style(M.STEEL, '#5B3A2C');
    for (const s of [1, -1]) k.quad([p(i - 1, h * s, y - 0.4), p(i, h * s, y - 0.4), p(i, h * s, y + 0.06), p(i - 1, h * s, y + 0.06)], [side[i][0] * s, 0, side[i][1] * s], [[u, 0], [u + l, 0], [u + l, 0.5], [u, 0.5]]);
    const ring = (a, b) => ccw([p(i - 1, a, 0), p(i, a, 0), p(i, b, 0), p(i - 1, b, 0)].flatMap((q) => [q[0], q[2]]));
    k.solid(ring(h, -h), y, y - 0.4);
    for (const s of rails) k.solid(ring((h - 0.1) * s, (h + 0.05) * s), y + 1.1, y - 0.4, { walkable: false });
    u += l;
  }
  for (const s of rails) R.rail(L.map((_, i) => p(i, (h - 0.04) * s, y)), 1.1, 0);
  if (ends) { const q = [p(n - 1, h - 0.04, y), p(n - 1, -h + 0.04, y)]; R.rail(q, 1.1, 0); k.solid(ccw(k.band([q[0][0], q[0][2]], [q[1][0], q[1][2]], 0.15)), y + 1.1, y - 0.4, { walkable: false }); }
}

const BRIDGE = [[3000.5, 600.2], [3003.6, 603.4], [3006.4, 606.7], [3008.8, 612.8], [3010, 619.7], [3008.6, 627.5], [3006.6, 633.3], [3002.8, 638.1], [2998.6, 642.2], [2997.7, 646.6], [2998.2, 651.7], [3002.6, 657]];
const OVERLOOKS = [[[2978.4, 652.4], [2985.6, 651]], [[3007.7, 694.6], [3000.8, 690.2]]];

// an invisible wall along the shore, with gaps for the bridge and the two decks
function shore(k) {
  const n = POND.length / 2, near = (x, z) => [[BRIDGE, 1.5], ...OVERLOOKS.map((l) => [l, 1.6])].some(([l, r]) => l.some((a, i) => { if (!i) return false; const b = l[i - 1], dx = a[0] - b[0], dz = a[1] - b[1], t = Math.max(0, Math.min(1, ((x - b[0]) * dx + (z - b[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - b[0] - dx * t, z - b[1] - dz * t) < r; }));
  for (let i = 0; i < n; i++) {
    const a = [POND[i * 2], POND[i * 2 + 1]], j = (i + 1) % n, b = [POND[j * 2], POND[j * 2 + 1]], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.8));
    let from = -1;
    for (let q = 0; q <= m; q++) {
      const free = q < m && !near(a[0] + (b[0] - a[0]) * (q + 0.5) / m, a[1] + (b[1] - a[1]) * (q + 0.5) / m);
      if (free && from < 0) from = q;
      if (!free && from >= 0) { const at = (s) => [a[0] + (b[0] - a[0]) * s / m, a[1] + (b[1] - a[1]) * s / m]; k.solid(ccw(k.band(at(from), at(q), 0.4)), YW + 2.2, YW - 2, { walkable: false }); from = -1; }
    }
  }
}

function park(ctx, k, R, y) {
  for (const w of WALLS.flatMap(parts)) wall(k, R, w);
  for (const s of STAIRS) {
    const deep = /^(nL|nR|east|basin|loop|rankin|west)$/.test(s.k), foot = k.stairs(s, '#B9B2A5', M.CON, deep ? 0.9 : 0.5), m = foot.length;
    for (const [i, j, h] of [[0, 2, s.lo], [s.p.length - 2, s.p.length - 4, s.hi]]) { const dx = s.p[i] - s.p[j], dz = s.p[i + 1] - s.p[j + 1], l = Math.hypot(dx, dz); k.solid(ccw(k.band([s.p[i] - dx / l * 0.1, s.p[i + 1] - dz / l * 0.1], [s.p[i] + dx / l * 0.6, s.p[i + 1] + dz / l * 0.6], s.w)), h, h - 2); }   // feet cross the joint with the ground
    for (const q of s.k === 'p2' ? [-1, 0, 1] : [-1, 1]) {
      const d = q * (s.w / 2 - 0.08), L = foot.filter((_, i) => i % 4 === 0 || i === m - 1).map(([x, h, z, tx, tz]) => [x - tz * d, h, z + tx * d]);
      R.rail(L, 0.95, deep ? 0 : 3);
    }
  }
  // the fan of steps at the south gate
  const arc = (r, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = (FAN.a[0] + (FAN.a[1] - FAN.a[0]) * i / n) * Math.PI / 180; return [FAN.c[0] + r * Math.cos(a), FAN.c[1] + r * Math.sin(a)]; });
  for (let i = 0; i < FAN.n; i++) {
    const f = (j) => FAN.r[1] + (FAN.r[0] - FAN.r[1]) * j / FAN.n, h = FAN.lo + (FAN.hi - FAN.lo) * (i + 1) / FAN.n, r = ccw([...arc(f(i)), ...arc(f(i + 1)).reverse()].flat());
    k.style(M.CON, '#B9B2A5'); k.box(r, h - 0.7, h); k.solid(r, h, h - 2);
  }
  { const r = ccw(k.band([3013.6, 591.9], [3015.9, 590], 2.5)); k.style(M.CON, '#C4BDAF'); k.box(r, -9.8, -9.02); k.solid(r, -9.02, -11); }   // from the north steps through the wall to the promenade
  shore(k);
  pier(k, R, BRIDGE, 3, DECK);
  for (const l of OVERLOOKS) pier(k, R, l, 3.2, DECK, [1, -1], true);
  k.style(M.STEEL, '#3A3230');
  for (const [x, z] of [...BRIDGE.slice(3, 10), [2984.6, 651.2], [3002, 690.9]]) k.walls(circle(x, z, 0.16, 6), YW - 0.5, DECK - 0.3);
}

export async function build(ctx) {
  const { THREE } = ctx, g = new THREE.Group(), k = things(ctx, KEY), R = sheet(ctx), F = sheet(ctx);
  if (!U) return null;
  const A = await ground(ctx, U[0], 'park');
  if (ctx.due()) await ctx.rest();
  const B = await ground(ctx, U[1], 'skatepark', (G, y) => verge(ctx, G, WAS, (x, z) => A.y(x, z) ?? y(x, z), ctx.world?.roads || []));
  U = WAS = null;
  if (ctx.due()) await ctx.rest();
  park(ctx, k, R, A.y);
  if (ctx.due()) await ctx.rest();
  furnish(ctx, k, R, F, A.y);
  if (ctx.due()) await ctx.rest();
  skate(ctx, k, R, B.y);
  if (ctx.due()) await ctx.rest();
  await town(ctx, k);
  if (ctx.due()) await ctx.rest();
  ctx.treeless.push(Float32Array.from(POND));
  for (const s of STAIRS) ctx.treeless.push(Float32Array.from(k.band(s.p.slice(0, 2), s.p.slice(-2), s.w + 1)));
  const T = k.mesh(`${KEY}:things`);
  T.material = trailMaterial(ctx);
  ctx.castShadow(T);
  const rushes = F.mesh(trailMaterial(ctx), `${KEY}:rushes`);
  g.add(A.mesh, B.mesh, T, rushes, R.mesh(railMaterial(ctx), `${KEY}:railings`));
  return g;
}
