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
  [-520, -1.2], [-450, 0.2], [-360, -0.4], [-250, -0.7], [-150, 0.6], [-50, 1.8], [30, 2.8], [130, 2.6],
  [230, 2.8], [300, 4.3], [372, 5.3], [450, 4.0], [560, 4.2], [680, 4.4],
];
export const TRENCH = { z0: -1440, z1: 660, x0: 440, x1: 900 };
const split = (z) => 3.3 * ss(250, 420, z) * (1 - ss(560, 640, z));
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

// The trench's ways in the decoded units (metres). Shared with the connector landmark.
export function trenchWays(roads, scale = 0.1) {
  const { x0, x1, z0, z1 } = TRENCH, out = [];
  for (const r of roads) {
    const k = r.k ?? r.kind;
    if ((k !== 'motorway' && k !== 'motorway_link') || (r.br ?? r.bridge)) continue;
    const raw = r.p ?? r.pts, p = new Float32Array(raw.length);
    for (let i = 0; i < raw.length; i++) p[i] = raw[i] * scale;
    let inside = false;
    for (let i = 0; i < p.length; i += 2) if (p[i] > x0 && p[i] < x1 && p[i + 1] > z0 - 40 && p[i + 1] < z1 + 40) inside = true;
    if (!inside) continue;
    const n = p.length / 2, main = k === 'motorway', hw = (r.w !== undefined ? r.w * scale : r.width) / 2;
    out.push({ id: r.id, ids: [r.id], main, nb: p[1] > p[n * 2 - 1], p, hw, e: main ? hw + 3 : Math.max(hw, 3) + 2, ha: 0, hb: 0, len: 0, cum: null });
  }
  // Chain ramps that continue one another (exit 249D is three ways) so each climbs once, over its whole length.
  const links = out.filter((r) => !r.main);
  for (let again = true; again;) {
    again = false;
    for (const a of links) {
      if (a.gone) continue;
      const n = a.p.length;
      const b = links.find((q) => q !== a && !q.gone && Math.hypot(q.p[0] - a.p[n - 2], q.p[1] - a.p[n - 1]) < 1);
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

export function carveTrench(w, H) {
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
  // Ramp ends: on the main line they start at its floor, elsewhere at the street they reach.
  const mainFloor = (x, z) => {
    for (const m of mains) if (near(m, x, z).d < m.e + 4) return floorAt(z, m.nb);
    return null;
  };
  for (const r of ways) if (!r.main) {
    const p = r.p, n = p.length / 2;
    const ea = mainFloor(p[0], p[1]), eb = mainFloor(p[n * 2 - 2], p[n * 2 - 1]);
    r.ha = Math.min(hAt(p[0], p[1]), ea ?? Infinity);
    r.hb = Math.min(hAt(p[n * 2 - 2], p[n * 2 - 1]), eb ?? Infinity);
    r.skip = ea === null && eb === null;   // street-level ramp that never meets the main line: leave it
  }
  for (let i = ways.length - 1; i >= 0; i--) if (ways[i].skip) ways.splice(i, 1);
  const target = (r, z, s) => (r.main ? floorAt(z, r.nb) : r.ha + (r.hb - r.ha) * ss(0, r.len, s));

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
  // lanes under a street ribbon). Marked as a vertex mask, half width + 0.5 m. Bridge ends too, footbridges included
  // (from 3 m outside each end to 2 m in): the abutments keep their height, so no slot opens between
  // a street and its deck; mid-span stays carved (lane clearance).
  const smask = new Uint8Array(W * R), tIds = new Set(ways.flatMap((r) => r.ids));
  for (const r of w.roads) {
    if (r.tn || r.k === 'motorway' || r.k === 'motorway_link' || (FOOT.has(r.k) && !r.br) || tIds.has(r.id)) continue;
    const q = r.p, n = q.length, hw = r.w * 0.05 + 0.5;
    if (q[0] < bx0w - 4000 || q[0] > bx1w + 4000 || q[1] < bz0w - 4000 || q[1] > bz1w + 4000) continue;
    const segs = [];
    if (!r.br) for (let s0 = 0; s0 < n - 2; s0 += 2) segs.push([q[s0], q[s0 + 1], q[s0 + 2], q[s0 + 3]]);
    else if (n >= 4) for (const [a, b] of [[0, 2], [n - 2, n - 4]]) {
      const L = Math.hypot(q[b] - q[a], q[b + 1] - q[a + 1]) || 1, ux = (q[b] - q[a]) / L, uz = (q[b + 1] - q[a + 1]) / L;
      segs.push([q[a] - ux * 30, q[a + 1] - uz * 30, q[a] + ux * 20, q[a + 1] + uz * 20]);
    }
    for (const sg of segs) {
      const ax = sg[0] * 0.1, az = sg[1] * 0.1, bx = sg[2] * 0.1 - ax, bz = sg[3] * 0.1 - az, L2 = bx * bx + bz * bz || 1;
      const i0 = Math.max(I0, Math.ceil((Math.min(ax, ax + bx) - hw - x0) / dx)), i1 = Math.min(I1, Math.floor((Math.max(ax, ax + bx) + hw - x0) / dx));
      const j0 = Math.max(J0, Math.ceil((Math.min(az, az + bz) - hw - z0) / dx)), j1 = Math.min(J1, Math.floor((Math.max(az, az + bz) + hw - z0) / dx));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = x0 + i * dx, z = z0 + j * dx, u = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / L2));
        if (Math.hypot(ax + bx * u - x, az + bz * u - z) < hw) smask[(j - J0) * W + (i - I0)] = 1;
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
    const k = j * nx + i, cut = (H0[k] - y) * taper;
    if (cut <= 0.01 || (smask[q] && ex[q] > 0) || underBuilding(x, z)) continue;
    H[k] = H0[k] - cut;
    changed++;
  }
  if (typeof window !== 'undefined') window.__trench = { ms: performance.now() - t0, changed };
}
