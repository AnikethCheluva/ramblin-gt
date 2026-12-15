// MARTA in the open: the tracks of the Blue and Green Lines wherever they run above ground, and their trains in real time.
// Loaded by src/landmarks/marta.js when somebody comes near the line.
// - From Georgia State's east end to Inman Park the line stands on a viaduct (DeKalb Avenue, Decatur Street); between x 978
//   and 2245 it is up to 220 m south of the map's edge and drawn there too, with the stations Georgia State and King Memorial.
//   Cuts: Pryor Street, the gulch west of Five Points, Vine City. A bridge over Sunset Avenue. All else is tunnel: the Red and
//   Gold Lines never see daylight inside the map (their portals are at z -2815 and 2842), Civic Center's bridge has no windows.
// - Lines: time.js TRACK (OpenStreetMap). Levels: USGS lidar of 2018. Looks: street photos and the 2024 aerial, sizes +-0.5 m.
// Here s = metres along TRACK.wb, b = metres to the right of the westbound track (north); the eastbound one is at b = -gap.
import { TRACK, DEST, at, outdoor } from './time.js';
import { createTrains } from './train.js';
import { CUTS, brim } from './cuts.js';
import { breathe } from '../core/breathe.js';

const mix = (T, v) => { let i = 2; while (i < T.length - 2 && T[i] < v) i += 2; return T[i - 1] + (T[i + 1] - T[i - 1]) * Math.max(0, Math.min(1, (v - T[i - 2]) / (T[i] - T[i - 2]))); };
// top of the rails: s, y, ...
const RAIL = [-400, 31, 0, 31.25, 111, 31.55, 151, 31.9, 191, 32.55, 231, 33.45, 271, 34.5, 311, 35.65, 351, 36.75, 391, 37.75, 431, 38.55, 471, 39.2, 511, 39.55, 600, 39.4, 680, 39.1,
  760, 38.85, 840, 38.5, 900, 38.3, 1000, 37.95, 1060, 37.75, 1120, 37.5, 1180, 37.25, 1280, 37.2, 1340, 37.45, 1460, 37.85, 1580, 38.3, 1700, 38.65, 1820, 39.15, 1920, 39.45, 2050, 39.6,
  2160, 40.35, 2320, 40.9, 2460, 41.45, 2580, 41.6, 2620, 41.25, 2660, 40.5, 2700, 39.35, 2780, 36.95, 2860, 34.45, 2900, 33.25, 2940, 32.45, 2980, 32, 3060, 31.7, 3120, 31.5, 3180, 31.35, 3232, 31.25,
  3300, 30.5, 3398, 27.8, 3435, 27.5, 3480, 27.75, 3512, 28.05, 3717, 28.2, 3800, 28.2, 3855, 28, 3885, 27.7, 3915, 27, 3945, 26.1, 3975, 25.2, 4960, 14.7, 5010, 14.65, 5040, 14.5, 5085, 14.35, 5160, 14.3,
  5479, 15.3, 5490, 15.15, 5535, 14.8, 5565, 14.35, 5592, 13.75, 5640, 13.1];
export const rail = (s) => mix(RAIL, s);
export const height = (track, s) => rail(track === 'wb' ? s : wbOf(s));   // s along that track
// where a train can be seen, s: between two portals; the first begins inside Inman Park's station
export const OPEN = [[-325, 3230], [3416, 3488], [3819, 3945], [5047, 5160], [5484, 5592]];

// The eastbound track beside the westbound one: its own chainage e and the gap between the two at s.
const GAP = [], EB = [];
for (let s = -600; s < 5800; s += 10) {
  const p = at(TRACK.wb, s), T = TRACK.eb;
  let d = Infinity, e = 0;
  for (let i = 0; i + 3 < T.p.length; i += 2) {
    const ax = T.p[i], az = T.p[i + 1], dx = T.p[i + 2] - ax, dz = T.p[i + 3] - az, u = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz))), q = Math.hypot(p.x - ax - dx * u, p.z - az - dz * u);
    if (q < d) { d = q; e = T.s[i / 2] + Math.hypot(dx, dz) * u; }
  }
  GAP.push(s, d); EB.unshift(e, s);
}
export const gapAt = (s) => mix(GAP, s), wbOf = (e) => mix(EB, e);                                        // e of the eastbound track -> s
export const ebOf = (s) => { let a = 0, b = EB.length / 2 - 1; while (b - a > 1) { const m = (a + b) >> 1; if (EB[m * 2 + 1] > s) a = m; else b = m; } const k = (s - EB[a * 2 + 1]) / (EB[b * 2 + 1] - EB[a * 2 + 1]); return EB[a * 2] + (EB[b * 2] - EB[a * 2]) * k; };

// ---------------------------------------------------------------- the mesh
const CONC = 0, STEEL = 1, TIES = 2, PLAIN = 3, TEXT = 4, GRAVEL = 5, LIT = 6, LAMP = 7;   // LIT: concrete in a station's light
const C = { deck: '#A8A49B', red: '#7E4336', bed: '#857C70', track: '#8A7F70', rail: '#9A8C80', cover: '#D8D4C8', wall: '#A39E93', dark: '#0A0B0C', gravel: '#908A7F', pale: '#BDB7A8', roof: '#8F8C84', lot: '#5A5B5F', paver: '#CFC7B6' };
const NAMES = ['King Memorial', 'Georgia State', 'Inman Park'];

// Cross-sections swept along the track. A section is a list of [b, y], counter-clockwise seen along the way west (right side
// up, over the top to the left, down): its faces look outward.
export function mesher(heightAt) {
  const pos = [], nor = [], col = [], kuv = [], idx = [];
  function quad(a, b, c, d, hex, kind, ua = [0, 0], ub = ua, uc = ua, ud = ua) {   // counter-clockwise from outside
    const x = c[0] - a[0], y = c[1] - a[1], z = c[2] - a[2], X = d[0] - b[0], Y = d[1] - b[1], Z = d[2] - b[2];
    let n = [y * Z - z * Y, z * X - x * Z, x * Y - y * X]; const l = Math.hypot(...n), v = pos.length / 3;
    if (l < 1e-6) return;
    n = n.map((q) => q / l);
    [[a, ua], [b, ub], [c, uc], [d, ud]].forEach(([p, u]) => { pos.push(...p); nor.push(...n); col.push(hex); kuv.push(kind, u[0], u[1]); });
    idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
  }
  // points every `step` m and at every bend of a track from s0 to s1, with the direction to the right
  function path(s0, s1, step = 14, T = TRACK.wb) {
    const S = [s0, ...T.s.filter((s) => s > s0 + 0.5 && s < s1 - 0.5), s1], o = [];
    for (let i = 0; i + 1 < S.length; i++) { const n = Math.max(1, Math.round((S[i + 1] - S[i]) / step)); for (let k = 0; k < n; k++) o.push(S[i] + (S[i + 1] - S[i]) * k / n); }
    return [...o, s1].map((s) => {
      const p = at(T, s), a = at(T, s - 1.5), b = at(T, s + 1.5), l = Math.hypot(b.x - a.x, b.z - a.z), w = T === TRACK.wb ? s : wbOf(s);
      return { s, w, x: p.x, z: p.z, nx: -(b.z - a.z) / l, nz: (b.x - a.x) / l, y: rail(w), gap: gapAt(w) };
    });
  }
  const spot = (p, b, y) => [p.x + p.nx * b, y, p.z + p.nz * b];
  function sweep(P, section, hex, kind = CONC, caps = false) {
    const Q = P.map((p) => section(p));
    for (let i = 0; i + 1 < P.length; i++) {
      const p = P[i], q = P[i + 1];
      let v = 0;
      for (let k = 0; k + 1 < Q[i].length; k++) {
        const [a, b] = [Q[i][k], Q[i][k + 1]], [c, d] = [Q[i + 1][k], Q[i + 1][k + 1]], w = v + Math.hypot(b[0] - a[0], b[1] - a[1]), t = kind === TIES ? [a[0], b[0]] : [v, w];
        quad(spot(p, ...a), spot(q, ...c), spot(q, ...d), spot(p, ...b), hex, kind, [p.s, t[0]], [q.s, t[0]], [q.s, t[1]], [p.s, t[1]]);
        v = w;
      }
    }
    if (caps) for (const [p, S, f] of [[P[0], Q[0], 1], [P.at(-1), Q.at(-1), 0]]) for (let k = 1; k + 2 < S.length; k++) {   // a closed convex section's ends
      const t = [S[0], S[k], S[k + 1], S[k + 1]].map((e) => spot(p, ...e)); if (f) quad(t[0], t[1], t[2], t[2], hex, kind); else quad(t[0], t[2], t[1], t[1], hex, kind);
    }
  }
  const loop = (b0, b1, y0, y1) => [[b1, y0], [b1, y1], [b0, y1], [b0, y0], [b1, y0]];
  // a straight box between s0 and s1 (a chord), from b0 to b1
  const box = (s0, s1, b0, b1, y0, y1, hex, kind) => sweep(path(s0, s1, 1e3), () => loop(b0, b1, y0, y1), hex, kind, true);

  // one track: bed, two rails, the third rail under its cover. side: where that lies. deep: how far the ballast goes down
  function track(P, b, side, deep = 0.25) {
    sweep(P, (p) => [[b(p) + 1.45 + deep * 0.5, p.y - 0.2 - deep], [b(p) + 1.45, p.y - 0.2], [b(p) - 1.45, p.y - 0.2], [b(p) - 1.45 - deep * 0.5, p.y - 0.2 - deep]].map(([x, y]) => [x, y]), C.track, deep > 0.3 ? GRAVEL : TIES);
    if (deep > 0.3) sweep(P, (p) => [[b(p) + 1.3, p.y - 0.185], [b(p) - 1.3, p.y - 0.185]], C.track, TIES);
    for (const r of [-0.76, 0.76]) sweep(P, (p) => loop(b(p) + r - 0.05, b(p) + r + 0.05, p.y - 0.22, p.y).slice(0, 4), C.rail, PLAIN);
    if (side) sweep(P, (p) => loop(b(p) + side * 1.36 - 0.1, b(p) + side * 1.36 + 0.1, p.y - 0.12, p.y + 0.14).slice(0, 4), C.cover, PLAIN);
  }
  const tracks = (P, deep) => { track(P, () => 0, 1, deep); track(P, (p) => -p.gap, -1, deep); };
  const ground = (p, b) => heightAt(p.x + p.nx * b, p.z + p.nz * b);
  return { pos, nor, col, kuv, idx, quad, path, spot, sweep, loop, box, track, tracks, ground };
}

// ---------------------------------------------------------------- what stands where
// The viaduct: a concrete deck with parapets on a steel box, in one colour with its piers (steel on DeKalb Avenue, else concrete).
const half = (p) => p.gap / 2 + 2.5;
function deck(M, P, under) {
  const c = (p) => -p.gap / 2;
  M.sweep(P, (p) => { const m = c(p), w = half(p), y = p.y - 0.25; return [[m + 2.1, y - 1.2], [m + w, y - 0.75], [m + w, y + 0.9], [m + w - 0.25, y + 0.9], [m + w - 0.25, y], [m - w + 0.25, y], [m - w + 0.25, y + 0.9], [m - w, y + 0.9], [m - w, y - 0.75], [m - 2.1, y - 1.2]]; }, C.deck, CONC);
  M.sweep(P, (p) => [[c(p) + 0.45, p.y - 0.25], [c(p) + 0.45, p.y + 0.1], [c(p) - 0.45, p.y + 0.1], [c(p) - 0.45, p.y - 0.25]], C.pale, CONC);   // the walk between the tracks
  M.sweep(P, (p) => { const m = c(p), y = p.y - 1.45; return [[m - 2.1, y], [m - 1.8, y - 1.7], [m + 1.8, y - 1.7], [m + 2.1, y]]; }, under, under === C.red ? STEEL : CONC);
  M.tracks(P);
}
// A pier at s; returns its ring and top.
function pier(M, s, hex, across = 1.4, along = 1) {
  const [p] = M.path(s, s + 1e-3), m = -p.gap / 2, y = p.y - 3.14, kind = hex === C.red ? STEEL : CONC, lo = p.x > 3675 || p.z > 2635 ? 2 : Math.min(M.ground(p, m - 2), M.ground(p, m), M.ground(p, m + 2)) - 5;   // beyond the edge the drawn ground falls away
  M.box(s - along, s + along, m - across, m + across, lo, y, hex, kind);
  return { ring: [[-along, -across], [along, -across], [along, across], [-along, across]].flatMap(([a, b]) => { const q = M.spot(p, m + b, 0); return [q[0] + p.nz * a, q[2] - p.nx * a]; }), top: y, bottom: lo };
}
// A tunnel mouth at s. out: -1 the track comes out towards smaller s (east), 1 towards larger. b0..b1: the headwall, deep: how far
// it reaches into the hill, holes: [b, half width]. Solid, also the dark 0.8 m inside the mouth; a fence runs along the roof's edge.
function portal(M, s, out, b0, b1, top, deep, holes, y = rail(s)) {   // y: top of its rails
  const y0 = y - 2.5, lintel = y + 4.5, in1 = s - out * deep, r = (a, b) => [Math.min(a, b), Math.max(a, b)];
  const block = (from, l, h, lo, hi) => { const [p] = M.path(...r(from, in1), 1e3), q = M.path(...r(from, in1), 1e3).at(-1); M.solid?.([[p, l], [q, l], [q, h], [p, h]].flatMap(([e, v]) => [e.x + e.nx * v, e.z + e.nz * v]), hi, lo); };
  let b = b0;
  for (const [h, w] of [...holes, [b1, 0]]) { if (h - w > b + 0.05) { M.box(...r(s, in1), b, h - w, y0, top, C.wall); block(s, b, h - w, y0, top); } b = h + w; }
  for (const [h, w] of holes) {
    M.box(...r(s, in1), h - w, h + w, lintel, top, C.wall); block(s, h - w, h + w, lintel, top); block(s - out * 0.8, h - w, h + w, y0, lintel + 0.1);
    // the dark inside the mouth, and the box closed at its far end: the ground under a street's bridge can lie lower there
    for (const [a, way, hex, kind] of [[s - out * 0.8, out, C.dark, PLAIN], [in1, -out, C.wall, CONC]]) {
      const [q] = M.path(a, a + 1e-3), k = [M.spot(q, h - w, y0), M.spot(q, h + w, y0), M.spot(q, h + w, lintel), M.spot(q, h - w, lintel)];
      M.quad(...(way > 0 ? k.reverse() : k), hex, kind);
    }
  }
  const [e] = M.path(s - out * 0.15, s - out * 0.15 + 1e-3), n = Math.ceil((b1 - b0) / 3);
  M.fence?.(Array.from({ length: n + 1 }, (_, i) => { const v = b0 + (b1 - b0) * i / n; return { s: v, x: e.x + e.nx * v, z: e.z + e.nz * v, nx: e.nz, nz: -e.nx }; }), 0, () => top, 0.2);
}
const two = (gap, w = 2.35) => (gap > 7 ? [[-gap, w], [0, w]] : [[-gap / 2, gap / 2 + w]]);   // holes for two tracks, one or two
// A retaining wall at b, its face to the track on the side `inn` (+1: the track is at larger b), y(s) high
function wall(M, P, b, inn, y, lo = 1.6) { const t = b - inn * 0.4; M.sweep(P, (p) => M.loop(Math.min(b, t), Math.max(b, t), p.y - lo, y(p.s) + 0.25), C.wall, CONC, true); }
// What lies behind it: the level strip over all that the cut (cuts.js) bent down. Its edge runs into the level ground beyond, in
// paved ground it is a low kerb
function shelf(M, P, b, inn, y, wide, hex, kerb = 0) {
  const t = b - inn * 0.4, far = b - inn * wide, e = far - inn * (kerb ? 0.01 : 1.5);
  M.sweep(P, (p) => { const h = y(p.s) + (p === P[0] || p === P.at(-1) ? -0.2 : 0.1) + kerb, S = [[t, h], [far, h], [e, h - 0.3], [e, h - 0.8]]; return inn < 0 ? S.reverse() : S; }, hex, GRAVEL);
  for (const p of [P[0], P.at(-1)]) M.box(p.s - 0.15, p.s + 0.15, Math.min(t, far), Math.max(t, far), y(p.s) - 1.7, y(p.s) - 0.22 + kerb, hex, GRAVEL);   // its ends go down too: a path may run in a hollow there
}
const rim = (c, side) => (s) => mix([c.s[0], c.rim[0][side], c.s[1], c.rim[1][side]], s);

export const PIERS = [];   // s of the piers, for the tests
// Builds everything with what ctx gives; pure geometry apart from ctx.collide. Returns meshes' arrays: [{ M, name }], and the fences.
export async function build(ctx, rest = breathe) {
  const { collide, terrain: T } = ctx, H = T.heightAt, out = [], fences = [];
  const inMap = (p) => p.x > T.x0 && p.x < T.xMax && p.z > T.z0 && p.z < T.zMax;
  const solid = (pts, top, bottom, walkable = true) => collide.addPolygon(new Float32Array(pts), { top, bottom, id: 'marta:open', walkable });
  // colliders along a path, from b0 to b1 (numbers or functions)
  const solids = (P, b0, b1, top, bottom, walkable) => {
    const f = (v, p) => (typeof v === 'function' ? v(p) : v);
    for (let i = 0; i + 1 < P.length; i++) { const p = P[i], q = P[i + 1]; if (!inMap(p) && !inMap(q)) continue;
      const a = [[p, b0], [q, b0], [q, b1], [p, b1]].flatMap(([e, b]) => { const v = [e.x + e.nx * f(b, e), e.z + e.nz * f(b, e)]; return v; }); solid(a, (f(top, p) + f(top, q)) / 2, Math.min(f(bottom, p), f(bottom, q)), walkable); }
  };
  // a chain-link fence 2.2 m high that nobody gets over; y(p) its foot
  const fence = (P, b, y, lo = 2) => { fences.push([P, b, y]); solids(P, b - 0.1, b + 0.1, (p) => y(p) + 2.6, (p) => y(p) - lo, false); };
  const M0 = () => { const M = mesher(H); M.solid = (r, top, lo) => { if (r.some((_, i) => i % 2 === 0 && inMap({ x: r[i], z: r[i + 1] }))) solid(r, top, lo); }; M.fence = fence; out.push(M); return M; };

  // Where a pier may stand: clear of every street (its width and 0.8 m), else up to 12 m along the line
  const near = [], box = [-325, 3000].map((s) => at(TRACK.wb, s));
  for (const r of ctx.world.roads) if (r.kind !== 'rail' && !r.bridge) for (let i = 0; i + 3 < r.pts.length; i += 2) {
    const x = (r.pts[i] + r.pts[i + 2]) / 2, z = (r.pts[i + 1] + r.pts[i + 3]) / 2;
    if (z > 2150 && x > 2100 && x < box[0].x || x < -1100 && x > -1300 && z > 1950 && z < 2110) near.push([r.pts[i], r.pts[i + 1], r.pts[i + 2], r.pts[i + 3], r.width / 2]);
  }
  const room = (s) => { const p = at(TRACK.wb, s), q = at(TRACK.wb, s + 1), m = gapAt(s) / 2, x = p.x + (q.z - p.z) * m, z = p.z - (q.x - p.x) * m; let d = Infinity;
    for (const [ax, az, bx, bz, w] of near) { const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - ax - dx * u, z - az - dz * u) - w); } return d; };
  function piers(M, s0, s1, every, hex) {
    for (let s = s0; s < s1; s += every) {
      let best = s;
      for (const o of [0, 2, -2, 4, -4, 6, -6, 8, -8, 10, -10, 12, -12]) if (room(s + o) > 2.2) { best = s + o; break; }
      PIERS.push(best);
      const k = pier(M, best, hex), p = at(TRACK.wb, best);
      if (inMap(p)) solid(k.ring, k.top, k.bottom, false);
    }
  }
  const viaduct = (M, s0, s1, under, every, first) => {
    const P = M.path(s0, s1, 20);
    deck(M, P, under); piers(M, first, s1 - 4, every, under);
    const c = (d) => (p) => -p.gap / 2 + d * half(p), e = (d) => (p) => -p.gap / 2 + d * (half(p) - 0.25);
    solids(P, c(-1), c(1), (p) => p.y - 0.25, (p) => p.y - 3.1);
    for (const d of [-1, 1]) solids(P, d < 0 ? c(-1) : e(1), d < 0 ? e(-1) : c(1), (p) => p.y + 0.65, (p) => p.y - 1.4);
  };

  // ------------------------------------------------ east: Inman Park to King Memorial
  let M = M0();
  inmanPark(M);
  viaduct(M, -325, 1915, C.red, 26, -214);
  await rest();
  // ------------------------------------------------ outside the map: King Memorial, the viaduct to Georgia State
  kingMemorial(M);
  viaduct(M, 2125, 2962, C.deck, 30, 2150);
  await rest();
  // ------------------------------------------------ Georgia State and the way under Washington Street
  M = M0();
  georgiaState(M);
  { const P = M.path(2960, 3233, 14); M.tracks(P, 0.3);
    M.sweep(P, (p) => M.loop(-p.gap - 2.6, 2.6, p.y - (p.s > 3150 ? 2 : 18), p.y - 0.42), C.gravel, GRAVEL);
    const Q = M.path(3146, 3226, 8); solids(Q, -7.4, 2.6, (p) => p.y - 0.42, 20); for (const b of [3.4, -8]) fence(Q, b, (p) => M.ground(p, b));
    portal(M, 3230, -1, -9.6, 3.6, 37.2, 3, two(gapAt(3230))); }
  await rest();
  // ------------------------------------------------ the cut at Pryor Street: three levels on its north side
  M = M0();
  {
    const c = CUTS.pryor, P = M.path(...c.s, 8), W = M.path(3416, 3488, 8), [a0, wide] = brim(c, 0), Q = M.path(c.s[0] - a0, c.s[1] + a0, 4), south = rim(c, 0), north = rim(c, 1);
    M.sweep(P, (p) => [[3.3, p.y - 0.42], [-13, p.y - 0.42]], C.gravel, GRAVEL);
    M.tracks(P, 0.3);
    wall(M, W, -13, 1, south); shelf(M, Q, -13, 1, south, wide, C.paver, 0.08); wall(M, W, 3.3, -1, () => 29.45); wall(M, W, 10.6, -1, north); shelf(M, Q, 10.6, -1, north, wide, C.lot);
    M.sweep(W, () => [[10.6, 29.5], [3.6, 29.5]], C.gravel, GRAVEL);
    M.track(W.map((p) => ({ ...p, y: 29.95 })), () => 7, 0, 0.35);   // the freight track of the old Western & Atlantic on the terrace
    solids(Q, -13 - wide, -13, (p) => south(p.s) + 0.1, 20); solids(W, 3.3, 10.7, 29.5, 20); solids(Q, 10.6, 10.6 + wide, (p) => north(p.s) + 0.1, 20); solids(W, -13, 3.3, (p) => p.y - 0.42, 20);
    fence(W, -13.2, (p) => south(p.s) + 0.25); fence(W, 10.8, (p) => north(p.s) + 0.25);
    for (const [s, o, top] of [[3416, 1, 35.5], [3488, -1, 35.8]]) { portal(M, s, o, -13.4, 3.7, top, a0 + 2, two(gapAt(s))); portal(M, s, o, 3.7, 11, top, a0 + 2, [[7, 2.6]], 29.95); }
  }
  await rest();
  // ------------------------------------------------ the cut in the gulch
  {
    const c = CUTS.gulch, P = M.path(...c.s, 8), W = M.path(3819, 3945, 8), [a0, wide] = brim(c, 0), Q = M.path(c.s[0] - a0, c.s[1] + a0, 4), south = rim(c, 0), north = rim(c, 1);
    M.sweep(P, (p) => [[2, p.y - 0.42], [-13, p.y - 0.42]], C.gravel, GRAVEL);
    M.tracks(P, 0.3);
    wall(M, W, -13, 1, south); shelf(M, Q, -13, 1, south, wide, C.gravel); wall(M, W, 2, -1, north); shelf(M, Q, 2, -1, north, wide, C.gravel);
    solids(Q, -13 - wide, -13, (p) => south(p.s) + 0.1, 20); solids(Q, 2, 2 + wide, (p) => north(p.s) + 0.1, 20); solids(W, -13, 2, (p) => p.y - 0.42, 18);
    fence(W, -13.2, (p) => south(p.s) + 0.25); fence(W, 2.2, (p) => north(p.s) + 0.25);
    portal(M, 3819, 1, -13.4, 2.4, 33.4, a0 + 2, two(gapAt(3819), 2)); portal(M, 3945, -1, -13.4, 2.4, 31.5, a0 + 2, two(gapAt(3945), 2));
  }
  await rest();
  // ------------------------------------------------ the cut west of Vine City, and the bridge over Sunset Avenue
  M = M0();
  {
    const P = M.path(...CUTS.vine.s, 12), W = M.path(5047, 5160, 8);   // the natural banks stay, up to 11 m high in the south
    M.sweep(P, (p) => M.loop(-15.2, 3.6, p.y - 3, p.y - 0.42), C.gravel, GRAVEL); solids(W, -15.2, 3.6, (p) => p.y - 0.42, 10);
    M.tracks(P, 0.3);
    for (const b of [-15.2, 3.6]) fence(W, b, (p) => p.y - 0.42);
    portal(M, 5047, 1, -17.8, 3.9, 19.7, 46, two(gapAt(5047))); portal(M, 5160, -1, -25, 9, 20.8, 14, two(gapAt(5160)));
  }
  viaduct(M, 5484, 5592, C.deck, 24, 5496);
  portal(M, 5484, 1, -9, 4, 21, 14, two(gapAt(5484))); portal(M, 5592, -1, -9, 4, 19.4, 34, two(gapAt(5592)));   // the hill is 34 m further on: out here the ground is drawn on a 20 m grid, too coarse for a track on it
  { const P = M.path(5486, 5590, 12); for (const d of [-1, 1]) fences.push([P, (p) => -p.gap / 2 + d * (half(p) - 0.12), (p) => p.y + 0.65]); }
  return { parts: out, fences };
}

// ---------------------------------------------------------------- the stations outside the map, as seen from its edge
function sign(M, s0, b, y, h, name, flip) {   // the name on a wall at b, 8 x h wide, read from outside
  const [p] = M.path(s0, s0 + 1e-3), [q] = M.path(s0 + h * 8, s0 + h * 8 + 1e-3), r = NAMES.indexOf(name), U = [[0, r + 1], [1, r + 1], [1, r], [0, r]];
  const [l, e] = flip ? [p, q] : [q, p];
  M.quad(M.spot(l, b, y), M.spot(e, b, y), M.spot(e, b, y + h), M.spot(l, b, y + h), C.pale, TEXT, ...U);
}
function kingMemorial(M) {
  const P = M.path(1915, 2125, 16), R = M.path(1935, 2122, 1e3), c = -gapAt(2017) / 2, W = 11.6, f = 40.75;
  const at0 = (d) => (p) => c + d * (p.gap / 2 + 1.66);
  deck(M, P, C.pale);
  for (const d of [-1, 1]) {   // platform, the high wall behind it, the roof's columns
    M.sweep(P, (p) => { const a = at0(d)(p), b = c + d * W, [l, r] = [Math.min(a, b), Math.max(a, b)]; return M.loop(l, r, p.y - 2.2, p.y + 1.12); }, C.pale, LIT, true);
    M.sweep(P, () => M.loop(Math.min(c + d * W, c + d * (W + 0.5)), Math.max(c + d * W, c + d * (W + 0.5)), f - 2.4, f + 2.7), C.deck, LIT, true);
    M.box(1940, 2120, c + d * 8 - 0.15, c + d * 8 + 0.15, 45.1, 45.32, '#FFF4DC', LAMP);
    for (let s = 1938; s < 2122; s += 12) M.box(s, s + 0.5, c + d * 9.5 - 0.25, c + d * 9.5 + 0.25, f, 45.6, C.pale, CONC);
    for (let s = 1930; s < 2122; s += 15) M.box(s, s + 1.8, c + d * 8 - 0.9, c + d * 8 + 0.9, 8, 37.6, C.pale, CONC);
    sign(M, 1985, c + d * (W + 0.53), f + 0.4, 1.7, 'King Memorial', d < 0);
  }
  M.sweep(R, () => M.loop(c - 13, c + 13, 45.3, 46.4), C.roof, LIT, true);
  M.box(1992, 2046, c - 4, c + 4, 46.4, 48.8, C.roof, CONC);
  M.box(1985, 2050, c - 10, c + 10, 8, 37.6, C.deck, CONC);                                                // the hall under the tracks
  M.box(1962, 1974, c + W + 0.5, c + W + 5.5, 8, 44.2, C.pale, CONC); M.box(2062, 2074, c + W + 0.5, c + W + 5.5, 8, 44.2, C.pale, CONC);   // stairs on the street side
}
function georgiaState(M) {
  const P = M.path(2962, 3145, 1e3), g = (p) => p.gap;
  for (const d of [-1, 1]) {
    const b = (p, v) => (d > 0 ? v : -g(p) - v), sec = (u, v, y0, y1) => (p) => M.loop(Math.min(b(p, u), b(p, v)), Math.max(b(p, u), b(p, v)), y0(p), y1(p));
    M.sweep(P, sec(1.66, 7, (p) => p.y - 18, (p) => p.y + 1.12), C.pale, LIT, true);
    M.sweep(M.path(2962, 3145, 1e3), sec(2, 6.6, () => 36.1, () => 36.6), C.roof, LIT, true);
    M.sweep(P, sec(4.1, 4.4, () => 35.95, () => 36.12), '#FFF4DC', LAMP, true);
    for (let s = 2966; s < 3144; s += 9) { const [p] = M.path(s, s + 0.4), m = b(p, 4.6); M.box(s, s + 0.4, m - 0.2, m + 0.2, p.y + 1.1, 36.1, C.deck, CONC); }
    const [p] = M.path(3126, 3127); sign(M, 3128, b(p, 6.65), 35.2, 0.9, 'Georgia State', d < 0);
  }
}
function inmanPark(M) {   // the line's east end: trains stop inside its hall and are never seen to vanish
  const c = -gapAt(-325) / 2;
  const box = (s0, s1, b0, b1, lo, hi, hex, kind) => {
    M.box(s0, s1, b0, b1, lo, hi, hex, kind);
    const P = M.path(s0, s1, 1e3), p = P[0], q = P.at(-1); M.solid?.([[p, b0], [q, b0], [q, b1], [p, b1]].flatMap(([e, v]) => [e.x + e.nx * v, e.z + e.nz * v]), hi, lo);
  };
  box(-364, -287, c - 13, c + 13, 35.6, 42.5, C.pale, CONC);
  for (const d of [-1, 1]) { box(-364, -287, c + d * 12 - 0.5, c + d * 12 + 0.5, 2, 35.6, C.deck, CONC); box(-415, -235, c + d * 7 - 2.4, c + d * 7 + 2.4, 26, 32.3, C.pale, CONC); }
  box(-364, -325, c - 12, c + 12, 27, 35.6, C.dark, PLAIN);   // solid behind the dark: nobody walks in
  sign(M, -350, c + 13.05, 37, 2.6, 'Inman Park', false);
}

// ---------------------------------------------------------------- materials
function names(ctx) {
  const cv = document.createElement('canvas'), g = (cv.width = 512, cv.height = 64 * NAMES.length, cv.getContext('2d'));
  g.fillStyle = '#12386E'; g.fillRect(0, 0, 512, cv.height); g.fillStyle = '#fff'; g.font = '600 44px Arial, Helvetica, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center';
  NAMES.forEach((n, i) => g.fillText(n, 256, i * 64 + 34));
  const t = new ctx.THREE.CanvasTexture(cv); t.colorSpace = ctx.THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4;
  t.onUpdate = () => { cv.width = cv.height = 1; };   // painted once: after its upload the canvas only holds memory
  return t;
}
const material = (ctx) => ctx.look.litMaterial({
  vertexColors: true, vertexPars: 'attribute vec3 aK; varying vec3 vK;', vertexMain: 'vK = aK;', uniforms: { uNames: { value: names(ctx) } },
  fragmentPars: 'varying vec3 vK; uniform sampler2D uNames;',
  fragmentMain: /* glsl */ `
int k = int(vK.x + 0.5);
float w = max(fwidth(vK.y), 1e-4);
if (k == ${CONC} || k == ${LIT}) {
  float j = smoothstep(0.05, 0.0, abs(fract(vK.y / 13.0) - 0.5) * 13.0) * clamp(0.2 / w, 0.0, 1.0);
  albedo *= 0.86 + 0.2 * vnoise(vec2(vK.y * 0.35, vWorld.y * 0.22)) - 0.1 * vnoise(vec2(vK.y * 2.3, vWorld.y * 0.3)) - 0.25 * j;
  if (k == ${LIT}) emissive = albedo * vec3(1.0, 0.86, 0.62) * uNight * 0.55;
} else if (k == ${STEEL}) {
  albedo *= 0.88 + 0.18 * vnoise(vec2(vK.y * 0.5 + vWorld.x * 0.2, vWorld.y * 0.35)) - 0.2 * smoothstep(0.04, 0.0, abs(fract(vK.y / 13.0) - 0.5) * 13.0) * clamp(0.2 / w, 0.0, 1.0);
} else if (k == ${TIES}) {
  float t = smoothstep(0.17, 0.11, abs(fract(vK.y / 0.76) - 0.5) * 0.76) * step(abs(abs(vK.z) - 0.0), 99.0), f = clamp(1.6 - w * 4.0, 0.0, 1.0);
  albedo = mix(albedo * (0.8 + 0.35 * vnoise(vWorld.xz * 6.0)), vec3(0.16, 0.135, 0.11), mix(0.36, t, f));
} else if (k == ${GRAVEL}) albedo *= 0.8 + 0.25 * vnoise(vWorld.xz * 0.4) + 0.2 * vnoise(vWorld.xz * 5.0);
else if (k == ${LAMP}) emissive = albedo * uNight * 1.6;
else if (k == ${TEXT}) { vec3 t = texture2D(uNames, vec2(vK.y, vK.z / ${NAMES.length}.0)).rgb; albedo = t; emissive = t * uNight * 0.8; }`,
});
const chainLink = (ctx) => ctx.look.litMaterial({
  transparent: true, depthWrite: false, side: ctx.THREE.DoubleSide, vertexPars: 'attribute vec2 aW; varying vec2 vP;', vertexMain: 'vP = aW;', fragmentPars: 'varying vec2 vP;',
  fragmentMain: /* glsl */ `
vec2 a = max(fwidth(vP), vec2(1e-4)), d = vec2(vP.x + vP.y, vP.x - vP.y) / 0.09, e = abs(fract(d) - 0.5) * 0.09;
float near = 1.0 - smoothstep(0.012, 0.04, max(a.x, a.y)), wire = max(smoothstep(0.006, 0.002, e.x), smoothstep(0.006, 0.002, e.y));
float bar = max(clamp((0.03 - abs(fract(vP.x / 3.0) - 0.5) * 3.0) / a.x + 0.5, 0.0, 1.0) * min(1.0, 0.06 / a.x), clamp((0.03 - abs(vP.y - 2.17)) / a.y + 0.5, 0.0, 1.0) * min(1.0, 0.06 / a.y));
albedo = vec3(0.34, 0.36, 0.36); alpha = max(bar, mix(0.17, wire * 0.85, near));
if (alpha < 0.02) discard;`,
});

// ---------------------------------------------------------------- in the game
const MANY = 10, REACH = 1900;   // trains drawn at most; nothing is drawn further away
export async function start(ctx) {
  const { THREE, look } = ctx, { parts, fences } = await build(ctx), mat = material(ctx), group = new THREE.Group(), lin = new Map();
  for (const M of parts) {
    const g = new THREE.BufferGeometry(), c = new Float32Array(M.col.length * 3);
    M.col.forEach((hex, i) => { if (!lin.has(hex)) lin.set(hex, look.lin(hex).toArray()); c.set(lin.get(hex), i * 3); });
    for (const [n, a] of [['position', M.pos], ['normal', M.nor], ['aK', M.kuv]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3));
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(M.idx); g.computeBoundingSphere(); g.computeBoundingBox();
    for (const a of [...Object.values(g.attributes), g.index]) a.onUpload(function () { this.array = null; });
    const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.name = 'marta:open'; m.userData.far = M === parts[0] ? REACH : 1100; group.add(m);   // the cuts are small
    ctx.castShadow(m);
    await breathe();
  }
  let links;
  const ends = fences.map(([[p]]) => [p.x, p.y, p.z]);   // `fences` holds on to all of build()'s meshes: nothing below may use it
  {
    const pos = [], nor = [], uv = [], idx = [];
    for (const [P, b, y] of fences) for (let i = 0; i + 1 < P.length; i++) {
      const v = pos.length / 3, f = (p, q) => (typeof b === 'function' ? b(p) : b) * p[q];
      for (const p of [P[i], P[i + 1]]) for (const h of [0, 2.2]) { pos.push(p.x + f(p, 'nx'), y(p) + h, p.z + f(p, 'nz')); nor.push(p.nx, 0, p.nz); uv.push(p.s, h); }
      idx.push(v, v + 1, v + 3, v, v + 3, v + 2);
    }
    const g = new THREE.BufferGeometry();
    for (const [n, a, k] of [['position', pos, 3], ['normal', nor, 3], ['aW', uv, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    g.setIndex(idx); g.computeBoundingSphere(); g.computeBoundingBox(); group.add(links = Object.assign(new THREE.Mesh(g, chainLink(ctx)), { name: 'marta:fences', matrixAutoUpdate: false }));
  }
  const set = createTrains(ctx, { trains: MANY, inside: false });
  group.add(set.mesh);
  await ctx.renderer.compileAsync(group, ctx.camera, ctx.scene);
  ctx.addLayer('marta-open', group);

  const O = { line: '', dest: '', lead: 1, left: 0, right: 0, climb: 0, cut: [0, 0] }, P = {}, Q = {}, A = ctx.avatar.pos;
  const spans = { wb: OPEN, eb: OPEN.map(([a, b]) => [ebOf(b), ebOf(a)]) };
  const pinned = ctx.params.get('martat') === null ? null : +ctx.params.get('martat');   // ctx.marta comes with the first station
  let n = 0, loud = 0, next = 0;
  const draw = (track, s, v, line) => {
    const span = spans[track].find(([a, b]) => s + 47 > a && s - 47 < b), T = TRACK[track], cam = ctx.camera.position;
    if (!span || n >= MANY) return;
    at(T, s, P);
    if (Math.hypot(P.x - cam.x, P.z - cam.z) > REACH) return;
    const y = height(track, s);
    O.line = line; O.dest = DEST[line][track === 'wb' ? 0 : 1];
    for (const e of [0, 1]) {   // each half points from the middle to its own nose, so the train bends and climbs with the track
      const k = e ? -1 : 1, yn = height(track, s + k * 47.1); at(T, s + k * 47.1, Q);
      O.climb = (yn - y) / 47.1;
      O.cut[0] = e ? span[0] - 0.7 - s : s - span[1] - 0.7; O.cut[1] = e ? span[1] + 0.7 - s : s - span[0] + 0.7;   // what is past a tunnel's mouth is not drawn
      set.setHalf(n * 2 + e, P.x, y + 1.12, P.z, Math.atan2(Q.x - P.x, P.z - Q.z), O);
      push(P, Q, y, yn, k);
    }
    n++;
    const d = Math.hypot(P.x - A.x, P.z - A.z);
    if (v > 1 && d < 160) loud = Math.max(loud, v / 22 * (1 - d / 160));
  };
  // Nobody is hit: whoever stands in a train's way (Buzz can land up there) is put beside it.
  function push(a, b, ya, yb, side) {
    const l = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, u = (A.x - a.x) * ux + (A.z - a.z) * uz, r = (A.z - a.z) * ux - (A.x - a.x) * uz;
    if (u < -1 || u > l + 2 || Math.abs(r) > 1.95) return;
    const y = ya + (yb - ya) * u / l; if (A.y > y + 4.6 || A.y < y - 1) return;
    const k = 1.95 * side - r; A.x -= uz * k; A.z += ux * k;   // to the train's right: away from the other track
  }
  return { update() {
    const t = ctx.marta?.clock ?? pinned ?? Date.now() / 1000;
    n = loud = 0;
    outdoor(t, draw);
    set.count(n); set.mesh.visible = n > 0;
    const c = ctx.camera.position;
    for (const m of group.children) if (m !== set.mesh) m.visible = m.geometry.boundingBox.distanceToPoint(c) < (m.userData.far ?? REACH);
    links.visible = ends.some(([x, y, z]) => Math.hypot(x - c.x, y - c.y, z - c.z) < 400);
    if (loud && ctx.state === 'play' && ctx.audio && ctx.time > next) { next = ctx.time + 0.5; ctx.audio.noise({ dur: 0.9, attack: 0.3, gain: 0.1 * loud, filter: 'lowpass', f: 90 + 120 * loud }); }
  } };
}
