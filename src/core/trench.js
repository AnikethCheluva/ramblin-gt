// The Downtown Connector (I-75/85) trench: lowers the terrain grid under the motorway before the ground mesh is built.
// Called from data.js right after fixTerrain, before makeTerrain. Owned by the connector agent (see AGENTS.md).
// w: the raw world.json object (w.terrain {x0, z0, dx, nx, nz}, w.roads [{id, k, n, p (decimetres x,z), w (dm), br, tn,
// ly}], w.buildings [{id, r (decimetres x,z ring), ...}]). H: Float32Array of heights in metres, index j * nx + i.
//
// The 5 m DEM smears the cut into a shallow V. Here the floor is set to a smooth longitudinal profile (research/
// connector.md: road y from the 3DEP lidar, deepened so every cross-street deck keeps its real clearance and the
// walls their real height under the game's rims), the transition is squeezed into one row of triangles at the wall
// line (the connector landmark's retaining walls stand there and hide it), the SB west bank 10th-5th stays a grass
// slope, and ramps blend from the floor to the street along their length. Only ever lowers; never under a building.

// Floor y (game metres) along z for the southbound carriageway; NB adds the split level south of North Ave.
const PROFILE = [
  [-1440, -21.5], [-1330, -23.0], [-1200, -16.5], [-1000, -9.0], [-880, -5.8], [-760, -7.9], [-620, -5.4],
  [-520, -1.2], [-450, 0.2], [-360, -0.4], [-250, -0.7], [-200, -0.4],
  // 5th St to North Ave: no deck in between, so the floor follows the lidar road level (just under the DEM minimum
  // under the lanes: +1.5 at z -150, +3.3 at -50, +5.7 around z 100-200). [-200, -0.4] holds the floor under the 5th
  // St deck's south edge (z -212) where it was, for 5.6 m or more under its girders. The dip at z 270-330 keeps the
  // floor under the North Ave bridge (z 355-395) where it was (within 2 cm), so its clearance does not change.
  [-150, 1.8], [-50, 3.3], [30, 4.3], [100, 5.7], [200, 5.8], [270, 4.6], [330, 4.6], [372, 5.3],
  [450, 4.0], [560, 4.2], [680, 4.4],
];
export const TRENCH = { z0: -1440, z1: 660, x0: 440, x1: 900 };
// The NB lanes run higher than SB south of North Ave: about 1 m at North Ave, rising to 3.2 m at z 560 (the raw DEM
// under the NB lanes: 5.9 at z 340, 6.2 at 380, 6.6 at 440, 7.0 at 500, 7.4 at 560). The old 3.3 m from z 420 sat
// 1-1.6 m above the road there, so under the North Ave deck (where the DEM is smeared up to the slab) the NB entry
// ramp was only lowered to that level and had 3.9 m under the girders.
const split = (z) => (1 + 2.2 * ss(330, 560, z)) * ss(230, 300, z);
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Profile sampled every 5 m, linear between anchors, then box-smoothed (3 passes of +-30 m): no kinks, no bumps.
const PZ0 = -1500, PDZ = 5, PN = 461;
const PROF = (() => {
  let a = new Float32Array(PN);
  for (let i = 0; i < PN; i++) {
    const z = PZ0 + i * PDZ;
    let k = 0;
    while (k < PROFILE.length - 2 && z > PROFILE[k + 1][0]) k++;
    const [za, ya] = PROFILE[k], [zb, yb] = PROFILE[k + 1], t = Math.min(1, Math.max(0, (z - za) / (zb - za)));
    a[i] = ya + (yb - ya) * t;
  }
  for (let pass = 0; pass < 3; pass++) {
    const b = new Float32Array(PN);
    for (let i = 0; i < PN; i++) { let s = 0, n = 0; for (let j = Math.max(0, i - 6); j <= Math.min(PN - 1, i + 6); j++) { s += a[j]; n++; } b[i] = s / n; }
    a = b;
  }
  return a;
})();
export function floorAt(z, nb) {
  const f = Math.min(PN - 1.001, Math.max(0, (z - PZ0) / PDZ)), i = f | 0, u = f - i;
  return PROF[i] * (1 - u) + PROF[i + 1] * u + (nb ? split(z) : 0);
}

// The trench's ways in the decoded units (metres). Shared with the connector landmark, which takes every motorway on the
// map (all): `far` the ones outside the trench, `br` their bridges.
export function trenchWays(roads, scale = 0.1, all = false) {
  const { x0, x1, z0, z1 } = TRENCH, out = [];
  for (const r of roads) {
    const k = r.k ?? r.kind;
    const br = !!(r.br ?? r.bridge);
    if ((k !== 'motorway' && k !== 'motorway_link') || (br && !all)) continue;
    const raw = r.p ?? r.pts, p = new Float32Array(raw.length);
    for (let i = 0; i < raw.length; i++) p[i] = raw[i] * scale;
    let inside = false;
    for (let i = 0; i < p.length; i += 2) if (p[i] > x0 && p[i] < x1 && p[i + 1] > z0 - 40 && p[i + 1] < z1 + 40) inside = true;
    if (!inside && !all) continue;
    const n = p.length / 2, main = k === 'motorway', hw = (r.w !== undefined ? r.w * scale : r.width) / 2;
    out.push({ id: r.id, ids: [r.id], far: !inside, br, main, nb: p[1] > p[n * 2 - 1], tn: !!(r.tn ?? r.tunnel), p, hw, e: main ? hw + 3 : Math.max(hw, 3) + 2, ha: 0, hb: 0, len: 0, cum: null });
  }
  // Chain ramps that continue one another (exit 249D is three ways) so each climbs once, over its whole length.
  const links = out.filter((r) => !r.main);
  for (let again = true; again;) {
    again = false;
    for (const a of links) {
      if (a.gone) continue;
      const n = a.p.length;
      const b = links.find((q) => q !== a && !q.gone && q.far === a.far && !q.br && !a.br && (!a.far || Math.abs(q.hw - a.hw) < 0.3) && Math.hypot(q.p[0] - a.p[n - 2], q.p[1] - a.p[n - 1]) < 1);
      if (!b) continue;
      const p = new Float32Array(n + b.p.length - 2);
      p.set(a.p); p.set(b.p.subarray(2), n);
      a.p = p; a.ids.push(...b.ids); a.hw = Math.max(a.hw, b.hw); a.e = Math.max(a.e, b.e);
      b.gone = true; again = true;
    }
  }
  return out.filter((r) => !r.gone);
}

// Paths along the rim may run over the wall tops; streets keep their ground.
export const FOOT = new Set(['footway', 'path', 'cycleway', 'steps', 'pedestrian', 'track', 'bridleway', 'corridor']);
const SLOPE = 0.55;   // grass bank rise per metre (about 29 degrees)
// The paved shoulder ground.js lays past a motorway's OSM half width (ground's MOTORWAY.pad; the terrain is carved
// before ground loads, so the value is repeated here).
const PAD = 1.8;
// Williams St runs on the rim right behind the NB wall, 2.3-3.3 m from the paved shoulder: closer than one 5 m grid
// cell, so the grid cannot hold both level. North Ave's first metres east of its bridge (w311764292) sit right over
// the outer edge of the NB entry ramp under the deck (x 691). These streets give way to the pavement (see the hold
// rule below).
const RIM_ST = new Set(['w62607076', 'w9269253', 'w311764292']);

// Motorway bridges outside the trench: way id -> the deck's height at both ends (m) and whether it is solid to the ground, from tools/bake.py motorways().
export const DECK_Y = new Map();

// The 17th Street Bridge (built by the connector landmark), west to east: [x, z] of its centre, and [x, top] of its deck
// from the lidar. It crests over the motorway; a ramp meets it at grade at each end.
export const B17_LINE = [[330, -1826], [361, -1826], [380, -1828.5], [420, -1839.5], [625, -1902], [655, -1909]], B17_HALF = 20.9;
const B17_Y = [[330, -7.75], [407, -7.75], [420, -7.5], [434, -7.15], [461, -5.9], [488, -4.6], [516, -3.8], [536, -3.6], [557, -3.8], [584, -4.65], [611, -6], [635, -7.45], [655, -8.95]];
export const b17Y = (x) => { let i = 0; while (i < B17_Y.length - 2 && x > B17_Y[i + 1][0]) i++; const [a, p] = B17_Y[i], [b, q] = B17_Y[i + 1]; return p + (q - p) * Math.min(1, Math.max(0, (x - a) / (b - a))); };
// its top at (x, z), null off the deck
export function b17At(x, z) {
  if (x < 320 || x > 665 || z < -1935 || z > -1800) return null;
  let d = Infinity, px = 0;
  for (let i = 0; i < B17_LINE.length - 1; i++) {
    const [ax, az] = B17_LINE[i], bx = B17_LINE[i + 1][0] - ax, bz = B17_LINE[i + 1][1] - az;
    const u = Math.min(1, Math.max(0, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz))), e = Math.hypot(ax + bx * u - x, az + bz * u - z);
    if (e < d) { d = e; px = ax + bx * u; }
  }
  return d < B17_HALF ? b17Y(px) : null;
}

// Where the lidar put one ramp into another (decimetres, as in data/world.json; p: the way's points, y: the deck at its two ends).
// 16th Street's on-ramp comes up beside the 17th Street viaduct and is level with it before the two lie over each other; the
// on-ramp from 17th Street leaves its bridge at the bridge's edge, not under it. The HOV ramp between the carriageways at Edgewood Avenue is as high as they are.
const RAMPS = {
  'w435231687~1': { y: [-170, -137] }, w435231688: { y: [-137, -100] }, 'w435231688~1': { y: [-100, -73] },
  w631611890: { p: [6400, -16032, 6375, -16269, 6340, -16473, 6290, -16701], y: [-194, -99] }, 'w631611890~1': { p: [6290, -16701, 6258, -16871], y: [-99, -90] },
  'w631611890~2': { p: [6258, -16871, 6244, -16924, 6236, -17041], y: [-90, -78] }, 'w631611890~3': { p: [6236, -17041, 6229, -17383] },
  w1003022423: { y: [225, 224] }, w1003022424: { y: [224, 212] }, w286684571: { y: [212, 186] },
  'w963930666~2': { p: [6242, -18916, 6243, -19235], y: [-69, -69] }, 'w963930666~3': { p: [6243, -19235, 6245, -19283, 6239, -19627, 6225, -19853], y: [-69, -135] },
};

export function carveTrench(w, H) {
  for (const r of w.roads) Object.assign(r, RAMPS[r.id]);
  for (const r of w.roads) if (r.y) DECK_Y.set(r.id, [r.y[0] * 0.1, r.y[1] * 0.1, !!r.y[2]]);
  const { x0, z0, dx, nx, nz } = w.terrain;
  const t0 = performance.now();
  const H0 = H;   // read before any write: hAt runs first, and each vertex below is read once, then written once
  const hAt = (x, z) => {
    let fx = (x - x0) / dx, fz = (z - z0) / dx;
    fx = Math.max(0, Math.min(nx - 1.0001, fx)); fz = Math.max(0, Math.min(nz - 1.0001, fz));
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * nx + i;
    if (u + v <= 1) return H0[k] + (H0[k + 1] - H0[k]) * u + (H0[k + nx] - H0[k]) * v;
    return H0[k + nx + 1] + (H0[k + nx] - H0[k + nx + 1]) * (1 - u) + (H0[k + 1] - H0[k + nx + 1]) * (1 - v);
  };
  const ways = trenchWays(w.roads);
  const mains = ways.filter((r) => r.main);
  // Nearest point on a way: distance, arc position, side (+1 = right of travel).
  const near = (r, x, z) => {
    const p = r.p;
    let best = 1e9, s = 0, side = 1, acc = 0;
    for (let i = 0; i < p.length - 2; i += 2) {
      const ax = p[i], az = p[i + 1], bx = p[i + 2] - ax, bz = p[i + 3] - az, L2 = bx * bx + bz * bz || 1, L = Math.sqrt(L2);
      const u = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / L2)), qx = ax + bx * u - x, qz = az + bz * u - z;
      const d = Math.hypot(qx, qz);
      if (d < best) { best = d; s = acc + u * L; side = (bx * (z - az) - bz * (x - ax)) > 0 ? 1 : -1; }
      acc += L;
    }
    return { d: best, s, side };
  };
  for (const r of ways) {
    const p = r.p, n = p.length / 2;
    r.cum = new Float32Array(n);
    for (let i = 1; i < n; i++) r.cum[i] = r.cum[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
    r.len = r.cum[n - 1] || 1;
    r.bb = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.length; i += 2) { r.bb[0] = Math.min(r.bb[0], p[i]); r.bb[1] = Math.min(r.bb[1], p[i + 1]); r.bb[2] = Math.max(r.bb[2], p[i]); r.bb[3] = Math.max(r.bb[3], p[i + 1]); }
  }
  // Ramp ends: on the main line they start at its floor, elsewhere at the street they reach. A ramp that leaves or
  // joins the main line runs inside its carriageway for a while (exit 249D is an exit-only lane for ~150 m): there it
  // keeps the main floor, and it only climbs between s0 and s1, where its lanes are clear of every main carriageway.
  const mainNear = (x, z) => mains.find((m) => near(m, x, z).d < m.e + 4) || null;
  const pointAt = (r, s) => {
    const p = r.p, c = r.cum;
    let i = 0;
    while (i < c.length - 2 && c[i + 1] < s) i++;
    const u = Math.min(1, Math.max(0, (s - c[i]) / (c[i + 1] - c[i] || 1)));
    return [p[i * 2] + (p[i * 2 + 2] - p[i * 2]) * u, p[i * 2 + 1] + (p[i * 2 + 3] - p[i * 2 + 1]) * u];
  };
  // Clear = the ramp's lanes are 1.5 m or more outside the main carriageway's paved shoulder, and not under a bridge
  // (a ramp passing under a deck keeps the main floor there, so it has the main line's clearance: the NB entry under
  // North Ave climbed into the deck's girders).
  const decks = [];
  for (const q of w.roads) {
    if (!q.br || q.k === 'motorway' || q.k === 'motorway_link') continue;
    const c = q.p, hwb = q.w * 0.05;
    for (let i = 0; i < c.length - 2; i += 2) {
      const ax = c[i] * 0.1, az = c[i + 1] * 0.1, bx = c[i + 2] * 0.1, bz = c[i + 3] * 0.1;
      if (Math.max(ax, bx) > TRENCH.x0 - 50 && Math.min(ax, bx) < TRENCH.x1 + 50 && Math.max(az, bz) > TRENCH.z0 - 50 && Math.min(az, bz) < TRENCH.z1 + 50) decks.push(ax, az, bx - ax, bz - az, hwb);
    }
  }
  const underDeck = (x, z, m) => {
    for (let i = 0; i < decks.length; i += 5) {
      const ax = decks[i], az = decks[i + 1], bx = decks[i + 2], bz = decks[i + 3], L2 = bx * bx + bz * bz || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / L2));
      if (Math.hypot(ax + bx * u - x, az + bz * u - z) < decks[i + 4] + m) return true;
    }
    return false;
  };
  const clear = (r, s) => {
    const [x, z] = pointAt(r, s);
    return mains.every((m) => near(m, x, z).d > m.hw + PAD + r.hw + 1.5) && !underDeck(x, z, r.hw + 1);
  };
  for (const r of ways) if (!r.main) {
    const p = r.p, n = p.length / 2;
    r.ma = mainNear(p[0], p[1]); r.mb = mainNear(p[n * 2 - 2], p[n * 2 - 1]);
    r.skip = !r.ma && !r.mb;   // street-level ramp that never meets the main line: leave it
    r.s0 = 0; r.s1 = r.len;
    if (r.ma) while (r.s0 < r.len && !clear(r, r.s0)) r.s0 += 2;
    if (r.mb) while (r.s1 > r.s0 && !clear(r, r.s1)) r.s1 -= 2;
    if (r.s1 - r.s0 < 20) { r.s0 = 0; r.s1 = r.len; }   // never clear of the main line: climb over the whole length
    const [xa, za] = pointAt(r, r.s0), [xb, zb] = pointAt(r, r.s1);
    r.ha = Math.min(hAt(xa, za), r.ma ? floorAt(za, r.ma.nb) : Infinity);
    r.hb = Math.min(hAt(xb, zb), r.mb ? floorAt(zb, r.mb.nb) : Infinity);
  }
  const free = ways.filter((r) => r.skip);   // kept only for their beds under decks (the last pass below)
  for (let i = ways.length - 1; i >= 0; i--) if (ways[i].skip) ways.splice(i, 1);
  // Under a street deck the bare-earth lidar has no road: it interpolates across the hole from the abutment slopes, so
  // a ramp there humped up toward the girders (the SB collector under 14th St: -17.0 under the deck between -19.9 and
  // -18.7 either side, 3 m clear). Each ramp's bed under a deck is graded straight between the ground 4 m past the
  // deck's edges along it (cap, every 2 m of s; Infinity elsewhere).
  for (const r of [...ways, ...free]) {
    if (r.main) continue;
    const n = Math.ceil(r.len / 2) + 1, cap = new Float32Array(n).fill(Infinity);
    let a = -1;
    for (let i = 0; i <= n; i++) {
      const u = i < n && underDeck(...pointAt(r, i * 2), r.hw);
      if (u && a < 0) a = i;
      if (!u && a >= 0) {
        const sa = Math.max(0, a * 2 - 4), sb = Math.min(r.len, i * 2 + 2), ya = hAt(...pointAt(r, sa)), yb = hAt(...pointAt(r, sb));
        for (let k = a; k < i; k++) cap[k] = ya + ((yb - ya) * (k * 2 - sa)) / (sb - sa || 1);
        a = -1;
      }
    }
    if (cap.some(Number.isFinite)) r.cap = cap;
  }
  const target = (r, z, s) => {
    if (r.main) return floorAt(z, r.nb);
    if (s < r.s0) return floorAt(z, r.ma.nb);
    if (s > r.s1) return floorAt(z, r.mb.nb);
    const T = r.ha + (r.hb - r.ha) * ss(r.s0, r.s1, s);
    return r.cap ? Math.min(T, r.cap[Math.min(r.cap.length - 1, Math.round(s / 2))]) : T;
  };

  // Per vertex: the way it belongs to (smallest d - e), its floor target, and whether it is inside the road zone.
  const I0 = Math.max(1, Math.floor((TRENCH.x0 - x0) / dx)), I1 = Math.min(nx - 2, Math.ceil((TRENCH.x1 - x0) / dx));
  const J0 = Math.max(1, Math.floor((TRENCH.z0 - 60 - z0) / dx)), J1 = Math.min(nz - 2, Math.ceil((TRENCH.z1 + 60 - z0) / dx));
  const W = I1 - I0 + 1, R = J1 - J0 + 1;
  // Buildings: never lower a vertex of any grid cell a footprint touches (so no point under it moves). Tested only for
  // the vertices about to be lowered, against the footprints bucketed on a 50 m grid.
  const inRing = (x, z, r) => {
    let c = false;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const xi = r[i], zi = r[i + 1], xj = r[j], zj = r[j + 1];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  const BK = 50, buckets = new Map();
  const bx0w = (TRENCH.x0 - 20) * 10, bx1w = (TRENCH.x1 + 20) * 10, bz0w = (TRENCH.z0 - 80) * 10, bz1w = (TRENCH.z1 + 80) * 10;
  for (const b of w.buildings) {
    const q = b.r;
    let x0b = Infinity, z0b = Infinity, x1b = -Infinity, z1b = -Infinity;
    for (let i = 0; i < q.length; i += 2) { if (q[i] < x0b) x0b = q[i]; if (q[i] > x1b) x1b = q[i]; if (q[i + 1] < z0b) z0b = q[i + 1]; if (q[i + 1] > z1b) z1b = q[i + 1]; }
    if (x1b < bx0w || x0b > bx1w || z1b < bz0w || z0b > bz1w) continue;
    const ring = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) ring[i] = q[i] * 0.1;
    const f = { ring, bb: [x0b * 0.1, z0b * 0.1, x1b * 0.1, z1b * 0.1] };
    for (let i = Math.floor((f.bb[0] - dx) / BK); i <= Math.floor((f.bb[2] + dx) / BK); i++) for (let j = Math.floor((f.bb[1] - dx) / BK); j <= Math.floor((f.bb[3] + dx) / BK); j++) {
      const k = i * 100003 + j;
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(f);
    }
  }
  const segBox = (ax, az, bx, bz, x0q, z0q, x1q, z1q) => {   // segment vs axis-aligned box (slab test)
    let t0 = 0, t1 = 1;
    const dxs = bx - ax, dzs = bz - az;
    for (const [p, d, lo, hi] of [[ax, dxs, x0q, x1q], [az, dzs, z0q, z1q]]) {
      if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return false; continue; }
      let u0 = (lo - p) / d, u1 = (hi - p) / d;
      if (u0 > u1) { const t = u0; u0 = u1; u1 = t; }
      t0 = Math.max(t0, u0); t1 = Math.min(t1, u1);
      if (t0 > t1) return false;
    }
    return true;
  };
  const underBuilding = (x, z) => {
    const list = buckets.get(Math.floor(x / BK) * 100003 + Math.floor(z / BK));
    if (!list) return false;
    const x0q = x - dx, x1q = x + dx, z0q = z - dx, z1q = z + dx;   // the four cells around the vertex
    for (const f of list) {
      if (f.bb[2] < x0q || f.bb[0] > x1q || f.bb[3] < z0q || f.bb[1] > z1q) continue;
      const r = f.ring;
      if (inRing(x, z, r)) return true;
      for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (segBox(r[j], r[j + 1], r[i], r[i + 1], x0q, z0q, x1q, z1q)) return true;
    }
    return false;
  };

  // Streets along the rim: the wall line may come close to them, but they keep their ground (no carving beside the
  // lanes under a street ribbon). Marked as a vertex mask (1), half width + 0.5 m. Bridge ends too (2), footbridges
  // included (from 3 m outside each end to 2 m in): the abutments keep their height, so no slot opens between
  // a street and its deck; mid-span stays carved (lane clearance). A wider band (3), half width + 3 m, holds the vertex
  // one grid cell further out where the main line is well clear of it: with only 0.5 m, a vertex 4 m from Williams
  // St was dropped to the floor and the street's edge sagged into the trench along every triangle that reached it.
  const smask = new Uint8Array(W * R), tIds = new Set(ways.flatMap((r) => r.ids)), rimSt = new Uint8Array(W * R);
  // A street that ends at a bridge gets no round cap at that end: the bridge's own end mask covers it (and may give way
  // beside the main line), where the cap reached over the motorway's shoulder (10th St's west approach).
  const bEnds = [];
  for (const r of w.roads) if (r.br && r.p.length >= 4 && r.p[0] > bx0w - 4000 && r.p[0] < bx1w + 4000 && r.p[1] > bz0w - 4000 && r.p[1] < bz1w + 4000) bEnds.push(r.p[0], r.p[1], r.p[r.p.length - 2], r.p[r.p.length - 1]);
  const atBridge = (x, z) => { for (let i = 0; i < bEnds.length; i += 2) if (Math.abs(bEnds[i] - x) < 10 && Math.abs(bEnds[i + 1] - z) < 10) return true; return false; };
  for (const r of w.roads) {
    if (r.tn || r.k === 'motorway' || r.k === 'motorway_link' || (FOOT.has(r.k) && !r.br) || tIds.has(r.id)) continue;
    const q = r.p, n = q.length, hw = r.w * 0.05 + 0.5, hr = r.br ? hw : hw + 2.5;
    if (q[0] < bx0w - 4000 || q[0] > bx1w + 4000 || q[1] < bz0w - 4000 || q[1] > bz1w + 4000) continue;
    const segs = [];
    if (!r.br) {
      const capA = !atBridge(q[0], q[1]), capB = !atBridge(q[n - 2], q[n - 1]);
      for (let s0 = 0; s0 < n - 2; s0 += 2) segs.push([q[s0], q[s0 + 1], q[s0 + 2], q[s0 + 3], s0 > 0 || capA, s0 < n - 4 || capB]);
    }
    else if (n >= 4) for (const [a, b] of [[0, 2], [n - 2, n - 4]]) {
      const L = Math.hypot(q[b] - q[a], q[b + 1] - q[a + 1]) || 1, ux = (q[b] - q[a]) / L, uz = (q[b + 1] - q[a + 1]) / L;
      segs.push([q[a] - ux * 30, q[a + 1] - uz * 30, q[a] + ux * 20, q[a + 1] + uz * 20]);
    }
    for (const sg of segs) {
      const ax = sg[0] * 0.1, az = sg[1] * 0.1, bx = sg[2] * 0.1 - ax, bz = sg[3] * 0.1 - az, L2 = bx * bx + bz * bz || 1;
      const i0 = Math.max(I0, Math.ceil((Math.min(ax, ax + bx) - hr - x0) / dx)), i1 = Math.min(I1, Math.floor((Math.max(ax, ax + bx) + hr - x0) / dx));
      const j0 = Math.max(J0, Math.ceil((Math.min(az, az + bz) - hr - z0) / dx)), j1 = Math.min(J1, Math.floor((Math.max(az, az + bz) + hr - z0) / dx));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = x0 + i * dx, z = z0 + j * dx, u0 = ((x - ax) * bx + (z - az) * bz) / L2, u = Math.max(0, Math.min(1, u0));
        if ((u0 < 0 && sg[4] === false) || (u0 > 1 && sg[5] === false)) continue;
        const d = Math.hypot(ax + bx * u - x, az + bz * u - z), v = d < hw ? (r.br ? 2 : 1) : d < hr ? 3 : 0;
        const m = (j - J0) * W + (i - I0);
        if (v && (!smask[m] || v < smask[m])) smask[m] = v;   // 1 wins over 2 over 3
        if (v && v !== 2 && RIM_ST.has(r.id)) rimSt[m] = 1;
      }
    }
  }

  const N = W * R, BIG = 1e9;
  const ex = new Float32Array(N).fill(BIG), tgt = new Float32Array(N).fill(NaN), bank = new Uint8Array(N);
  const wi = new Int16Array(N).fill(-1), ws = new Float32Array(N), wside = new Int8Array(N);
  const sv = new Float32Array(N).fill(BIG), nv = new Float32Array(N).fill(BIG), sl = new Uint8Array(N), nl = new Uint8Array(N);
  // Rasterise every segment over the vertices within reach (cheap: no per-vertex search over all ways).
  ways.forEach((r, ri) => {
    const p = r.p, reach = r.e + 25;
    for (let s0 = 0; s0 < p.length - 2; s0 += 2) {
      const ax = p[s0], az = p[s0 + 1], bx = p[s0 + 2] - ax, bz = p[s0 + 3] - az, L2 = bx * bx + bz * bz || 1, L = Math.sqrt(L2), c0 = r.cum[s0 / 2];
      const i0 = Math.max(I0, Math.floor((Math.min(ax, ax + bx) - reach - x0) / dx)), i1 = Math.min(I1, Math.ceil((Math.max(ax, ax + bx) + reach - x0) / dx));
      const j0 = Math.max(J0, Math.floor((Math.min(az, az + bz) - reach - z0) / dx)), j1 = Math.min(J1, Math.ceil((Math.max(az, az + bz) + reach - z0) / dx));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = x0 + i * dx, z = z0 + j * dx, q = (j - J0) * W + (i - I0);
        const u = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / L2));
        const v = Math.hypot(ax + bx * u - x, az + bz * u - z) - r.e;
        if (v > reach - r.e) continue;
        const left = bx * (z - az) - bz * (x - ax) < 0;
        if (v < ex[q]) { ex[q] = v; wi[q] = ri; ws[q] = c0 + u * L; wside[q] = left ? -1 : 1; }
        if (r.main) {
          if (r.nb) { if (v < nv[q]) { nv[q] = v; nl[q] = left ? 1 : 0; } }
          else if (v < sv[q]) { sv[q] = v; sl[q] = left ? 1 : 0; }
        }
      }
    }
  });
  for (let q = 0; q < N; q++) {
    if (wi[q] < 0) continue;
    const r = ways[wi[q]], z = z0 + (J0 + Math.floor(q / W)) * dx;
    let T = target(r, z, ws[q]);
    // Median: between the two carriageways (on the left of both) and under 45 m wide: part of the floor.
    if (ex[q] > 0 && r.main && sl[q] && nl[q] && sv[q] < 40 && nv[q] < 40 && sv[q] + nv[q] < 45) {
      const a = Math.max(0, sv[q]), b = Math.max(0, nv[q]);
      T = floorAt(z, false) + (floorAt(z, true) - floorAt(z, false)) * (a / (a + b || 1));
      ex[q] = 0;
    }
    tgt[q] = T;
    // The SB west bank between 10th and 5th is a grass slope, not a wall (west = right of southbound travel).
    if (r.main && !r.nb && wside[q] > 0 && z > -745 && z < -330) bank[q] = 1;
  }

  // Lower: zone vertices and every vertex sharing a triangle with one (so the floor stays flat right up to the wall
  // line), the bank as a slope; tapered to nothing at the ends of the stretch. Never raise, never under buildings.
  const NB6 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
  let changed = 0;
  for (let j = J0 + 1; j < J1; j++) for (let i = I0 + 1; i < I1; i++) {
    const q = (j - J0) * W + (i - I0), z = z0 + j * dx, x = x0 + i * dx;
    const taper = ss(TRENCH.z0, TRENCH.z0 + 70, z) * (1 - ss(TRENCH.z1 - 70, TRENCH.z1, z));
    if (taper <= 0 || Number.isNaN(tgt[q])) continue;
    let core = ex[q] <= 0, T = tgt[q];
    if (!core) for (const [a, b] of NB6) {
      const k = q + b * W + a;
      if (ex[k] <= 0) { core = true; T = Math.min(T, tgt[k]); }
    }
    let y = Infinity;
    if (core) y = T;
    else if (bank[q] && ex[q] < 20) y = T + ex[q] * SLOPE;
    if (y === Infinity) continue;
    // A street beside a tunnel way (the motorway under the 5th St plaza lid) runs on the lid, not on this ground: its
    // mask does not hold the vertex up, so the floor stays flat out to the abutment walls. Only a grid row or more
    // inside the tunnel's ends, though: past them (Williams St north of the lid) the street is on the ground again and
    // has to stay up. Nor does a bridge end within
    // 2.3 m of a way's zone (10th St's west abutment held the SB shoulder 3-4 m up its bank, North Ave's east abutment
    // the edge of the NB entry ramp under it; the end of North Ave's street just west of its deck held the SB
    // shoulder 6 m up, so a street's own mask gives way there too beside a main line), nor
    // the wide street band within the paved shoulder plus 1 m (any closer and the triangle from the held vertex to the
    // carved one inside it tilts the shoulder: there the street's edge has to sag instead).
    // Nor a vertex of a RIM_ST street that shares a triangle with a vertex on a way's paved width, where holding
    // it would tilt the edge of that pavement up by more than 0.3 m (north of the 5th St deck: up to 2.4 m into the
    // wall). The shoulder wins; the connector landmark carries the street's sagging edge on a slab.
    const k = j * nx + i, cut = (H0[k] - y) * taper, wq = ways[wi[q]], sm = smask[q];
    const lid = wq.tn && z > wq.bb[1] + dx && z < wq.bb[3] - dx;
    let paved = false;
    if (rimSt[q]) for (const [a, b] of NB6) {
      const kq = q + b * W + a, wk = wi[kq];
      if (wk < 0) continue;
      const din = ways[wk].hw + (ways[wk].main ? PAD : 0) - ways[wk].e - ex[kq];   // how far inside the pavement
      if (din > 0 && (din / Math.max(1, ex[q] - ex[kq])) * (H0[k] - tgt[kq]) > 0.3) paved = true;
    }
    const held = sm && ex[q] > 0 && !lid && !paved && !((sm === 2 || (sm === 1 && wq.main)) && ex[q] < PAD + 0.5) && !(sm === 3 && ex[q] < PAD + 1);
    if (cut <= 0.01 || held || underBuilding(x, z)) continue;
    H[k] = H0[k] - cut;
    changed++;
  }
  // Ramps that never meet the main line (the SB collector beside it from 17th St to 10th St) are otherwise left on the
  // DEM: only their beds under decks are graded, within half width + 1 m of the centreline, eased out over 4 m.
  for (const r of free) {
    if (!r.cap) continue;
    const p = r.p;
    for (let s0 = 0; s0 < p.length - 2; s0 += 2) {
      const ax = p[s0], az = p[s0 + 1], bx = p[s0 + 2] - ax, bz = p[s0 + 3] - az, L2 = bx * bx + bz * bz || 1, L = Math.sqrt(L2), c0 = r.cum[s0 / 2], R0 = r.hw + 5;
      const i0 = Math.max(I0, Math.floor((Math.min(ax, ax + bx) - R0 - x0) / dx)), i1 = Math.min(I1, Math.ceil((Math.max(ax, ax + bx) + R0 - x0) / dx));
      const j0 = Math.max(J0, Math.floor((Math.min(az, az + bz) - R0 - z0) / dx)), j1 = Math.min(J1, Math.ceil((Math.max(az, az + bz) + R0 - z0) / dx));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = x0 + i * dx, z = z0 + j * dx, u = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / L2));
        const d = Math.hypot(ax + bx * u - x, az + bz * u - z), c = r.cap[Math.min(r.cap.length - 1, Math.round((c0 + u * L) / 2))];
        const e = Math.min(1, (R0 - d) / 4), k = j * nx + i;
        if (e <= 0 || !Number.isFinite(c) || H[k] <= c || underBuilding(x, z)) continue;
        H[k] -= e * (H[k] - c);
      }
    }
  }
  if (typeof window !== 'undefined') window.__trench = { ms: performance.now() - t0, changed };
}
