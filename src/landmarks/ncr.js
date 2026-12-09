// NCR Global Headquarters (Midtown, Spring St at 8th St; Duda|Paine, 2018). Contracts: AGENTS.md.
// Photos viewed (December 2026): Duda|Paine project page (dudapaine.com/featured-projects/workplace/ncr-headquarters:
// DPA_NCR_01 from the Connector, DPA_NCR_03 at dusk, DPA_NCR_10 Spring St walk, DPA_NCR_14 exploded axonometric,
// DPA_NCR_20 / NCR_48 sky garden), Wikimedia Commons (ANCRHQMT2511-0888 aerial 2025, NCR_World_Headquarters),
// Flickr 40927570502 (night from across the Connector), SkyscraperPage NCR thread p.7 (dusk at Spring and 8th),
// Vox GHQ_Exterior_Night_1, Esri World Imagery over the block.
// What was built from them:
// - North Tower (OSM w886033995, 20-21 floors, about 97 m): a "folded" glass prism. Its top outline is not its
//   footprint: each face runs from a straight edge low down (one floor up at the street corners, the garage roof
//   where the podium wraps it) to a shifted, sloping top edge, so every face breaks along one diagonal crease that
//   runs nearly the full height (DPA_NCR_01, ANCRHQMT2511-0888). Blue reflective glass, a dark slab band at every
//   floor, "NCR" near the top of the west face (north end) and the south face (west end), as in DPA_NCR_03 and the
//   2025 aerial (plain text, generic sans).
// - South Tower (w886033999; 14 floors per the press, OSM's 46.5 m is short): the same folded glass, smaller twist,
//   "NCR" near the east end of its north face (DPA_NCR_10, SkyscraperPage dusk photo).
// - The podium (w886034005, 5 levels, 20.2 m): the 1,000-car garage behind white precast fins (west and south),
//   the tall glass lobby / amenity pavilion on 8th St and Spring St with a wood soffit canopy, and on its roof the
//   sky garden that joins the towers (lawn, a grid of trees, pavers, a glass pavilion).
// - "NCR Parking" (w1453493453, 16.7 m): a precast open parking deck south of the South Tower.
// - LED lines: a thin white line traces the whole top edge of both towers (DPA_NCR_03 and Flickr night: North Tower;
//   SkyscraperPage dusk photo: South Tower, lit magenta), so it is an RGB strip: white most of the time, now and then
//   a slow magenta scene.
// One merged body mesh (one facade material), one sign mesh, one LED line mesh: 3 draw calls.

import { ledLines } from './_led.js';

export const meta = {
  key: 'ncr',
  name: 'NCR Global Headquarters',
  osmIds: ['w26795281', 'w886033995', 'w886033999', 'w886034005', 'w1453493453'],
  anchor: [706, -478],
  facts: [
    "Built 2018 as NCR's global headquarters (Duda|Paine)",
    'Two folded-glass towers, 20 and 14 floors',
    'A sky garden on the 1,000-car garage joins them',
    'LED lines trace the tower tops at night',
  ],
};

// OSM rings (game metres), used if the data is missing. Positive orientation is fixed up at run time.
const FALLBACK = {
  w886033995: [703.2, -501.2, 700.4, -495.3, 689.4, -492.3, 636, -493.1, 637.2, -529.3, 639.8, -530.9, 703.3, -530.9],
  w886033999: [773.2, -457, 778.8, -443.7, 778.9, -419, 708.7, -419.4, 708.3, -457],
  w886034005: [703.3, -530.9, 760.1, -530.9, 761, -526.5, 772.3, -522.3, 774.1, -509.1, 769.3, -507.1, 765, -475.1,
    764.4, -461.9, 767, -461.1, 767.1, -457.3, 640.2, -456.9, 640.2, -492.8, 689.4, -492.3, 700.4, -495.3, 703.2, -501.2],
  w1453493453: [778.9, -419, 778.3, -400.6, 759.3, -401, 759.3, -392.8, 703.8, -393.1, 704.3, -414.7, 699.5, -414.7,
    700.6, -457, 708.3, -457, 708.7, -419.4],
};
// Top outlines of the folded towers (same vertex order as the OSM rings above) and their top heights above the pad.
const T1_TOP = [[707.5, -503.0], [704.5, -491.5], [689.0, -487.6], [637.0, -487.8], [633.2, -527.0], [637.0, -533.6], [700.0, -534.4]];
const T1_H = [95.4, 94.8, 94.2, 93.2, 95.8, 96.6, 97.0];
const T1_DIAG = [1, 0, 1, 0, 1, 0, 1];
const T2_TOP = [[775.0, -459.6], [781.4, -445.0], [776.6, -416.2], [705.6, -421.0], [709.2, -459.6]];
const T2_H = [57.0, 56.7, 56.3, 55.9, 56.6];
const T2_DIAG = [0, 1, 0, 1, 0];

// Kinds of surface (painted by the facade shader).
const GLASS = 0, GARAGE = 1, PODG = 2, DECK = 3, ROOF = 5, PLAIN = 7, LEAF = 10, LAWN = 11, PAVG = 12;

const signedArea = (r) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
const pairs = (f) => { const r = []; for (let i = 0; i < f.length; i += 2) r.push([f[i], f[i + 1]]); return r; };
// Ring moved inward by d (miter offset; rings are positive, outward normal (dz, -dx)).
function insetRing(r, d) {
  const n = r.length;
  return r.map((p, k) => {
    const a = r[(k + n - 1) % n], b = r[(k + 1) % n];
    let e1x = p[0] - a[0], e1z = p[1] - a[1], e2x = b[0] - p[0], e2z = b[1] - p[1];
    const l1 = Math.hypot(e1x, e1z) || 1, l2 = Math.hypot(e2x, e2z) || 1;
    const n1 = [e1z / l1, -e1x / l1], n2 = [e2z / l2, -e2x / l2];
    let mx = n1[0] + n2[0], mz = n1[1] + n2[1];
    const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    const s = d / Math.max(0.3, mx * n1[0] + mz * n1[1]);
    return [p[0] - mx * s, p[1] - mz * s];
  });
}
// Parts of the edge a -> b not lying along any of `covers` (segments of taller neighbours), as [t0, t1] in 0..1.
function freeSpans(a, b, covers) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
  if (len < 0.01) return [];
  const ux = dx / len, uz = dz / len, cut = [];
  for (const [p, q] of covers) {
    const dp = Math.abs((p[0] - a[0]) * uz - (p[1] - a[1]) * ux), dq = Math.abs((q[0] - a[0]) * uz - (q[1] - a[1]) * ux);
    if (dp > 0.8 || dq > 0.8) continue;
    let s0 = ((p[0] - a[0]) * ux + (p[1] - a[1]) * uz) / len, s1 = ((q[0] - a[0]) * ux + (q[1] - a[1]) * uz) / len;
    if (s0 > s1) [s0, s1] = [s1, s0];
    s0 = Math.max(0, s0); s1 = Math.min(1, s1);
    if (s1 - s0 > 1e-3) cut.push([s0, s1]);
  }
  cut.sort((x, y) => x[0] - y[0]);
  const out = [];
  let t = 0;
  for (const [s0, s1] of cut) { if (s0 > t + 0.05 / len) out.push([t, s0]); t = Math.max(t, s1); }
  if (t < 1 - 0.05 / len) out.push([t, 1]);
  return out;
}

export async function build(ctx) {
  const { THREE, look } = ctx;
  const ringOf = (id) => {
    const b = ctx.world.buildings.find((q) => q.id === id);
    return pairs(b ? Array.from(b.ring) : FALLBACK[id]);
  };
  // Tower rings keep the vertex order of the top outlines above (checked against the fallback order).
  // (the fallback rings are positive; data with another start vertex or order falls back to them)
  const fixed = (id, tops) => {
    let r = ringOf(id);
    const fb = pairs(FALLBACK[id]);
    if (r.length !== fb.length || Math.hypot(r[0][0] - fb[0][0], r[0][1] - fb[0][1]) > 2 || signedArea(r) < 0) r = fb;
    return { r, t: tops };
  };
  const posRing = (r) => (signedArea(r) < 0 ? r.slice().reverse() : r);
  const stats = (r) => ctx.terrain.ringStats(new Float32Array(r.flat()));

  const t1 = fixed('w886033995', T1_TOP), t2 = fixed('w886033999', T2_TOP);
  const h1 = T1_H, h2 = T2_H, d1 = T1_DIAG, d2 = T2_DIAG;
  const podR = posRing(ringOf('w886034005')), parkR = posRing(ringOf('w1453493453'));
  const s1 = stats(t1.r), s2 = stats(t2.r), sp = stats(podR), sk = stats(parkR);
  const pad1 = s1.median, pad2 = s2.median, padP = sp.median, padK = sk.median;
  const yb = Math.min(s1.min, s2.min, sp.min, sk.min) - 1.5;
  const POD_TOP = padP + 20.2, PARK_TOP = padK + 16.7, PAR = 1.1;

  // ------------------------------------------------------------------ vertex writer (one merged mesh)
  const B = { p: [], n: [], c: [], a: [], q: [], i: [], nv: 0 };
  let col = [255, 255, 255], kind = PLAIN, prm = [0, 0, 0, 0], vpad = 0;
  const style = (k, hex, q = [0, 0, 0, 0]) => {
    kind = k; col = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16));
    prm = q.map((x) => Math.round(Math.max(0, Math.min(1, x)) * 255));
  };
  function vx(x, y, z, nx, ny, nz, u, v, L) {
    B.p.push(x, y, z); B.n.push(nx, ny, nz); B.c.push(col[0], col[1], col[2]);
    B.a.push(u, v, L, kind); B.q.push(prm[0], prm[1], prm[2], prm[3]);
    return B.nv++;
  }
  function tri(a, b, c, nx, ny, nz) {
    const P = B.p, ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, wx = P[c * 3] - ax, wy = P[c * 3 + 1] - ay, wz = P[c * 3 + 2] - az;
    const d = (uy * wz - uz * wy) * nx + (uz * wx - ux * wz) * ny + (ux * wy - uy * wx) * nz;
    if (d < 0) B.i.push(a, c, b); else B.i.push(a, b, c);
  }
  // Flat-shaded triangle from points [x, y, z, u, v] with its own normal, turned to agree with `hint`.
  function face3(P0, P1, P2, hint, L) {
    const ux = P1[0] - P0[0], uy = P1[1] - P0[1], uz = P1[2] - P0[2], wx = P2[0] - P0[0], wy = P2[1] - P0[1], wz = P2[2] - P0[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const ids = [P0, P1, P2].map((p) => vx(p[0], p[1], p[2], nx, ny, nz, p[3], p[4], L));
    tri(ids[0], ids[1], ids[2], nx, ny, nz);
    return [nx, ny, nz];
  }
  // Planar quad (Newell normal oriented along `hint`); uv defaults to (x, y - pad).
  function quad(pts, hint, uv, L = 0) {
    let nx = 0, ny = 0, nz = 0;
    for (let k = 0; k < 4; k++) {
      const p = pts[k], q = pts[(k + 1) % 4];
      nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const v = pts.map((p, k) => vx(p[0], p[1], p[2], nx, ny, nz, uv ? uv[k][0] : p[0] + p[2], uv ? uv[k][1] : p[1] - vpad, L));
    tri(v[0], v[1], v[2], nx, ny, nz); tri(v[0], v[2], v[3], nx, ny, nz);
  }
  // Vertical wall a -> b (positive ring order: outward normal (dz, -dx)), world y0..y1, u from u0, pattern length L.
  function wall(a, b, y0, y1, u0 = 0, L = 0) {
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 0.01 || y1 <= y0) return;
    const nx = dz / len, nz = -dx / len, Lt = L || len;
    const i0 = vx(a[0], y0, a[1], nx, 0, nz, u0, y0 - vpad, Lt), i1 = vx(b[0], y0, b[1], nx, 0, nz, u0 + len, y0 - vpad, Lt);
    const i2 = vx(b[0], y1, b[1], nx, 0, nz, u0 + len, y1 - vpad, Lt), i3 = vx(a[0], y1, a[1], nx, 0, nz, u0, y1 - vpad, Lt);
    tri(i0, i1, i2, nx, 0, nz); tri(i0, i2, i3, nx, 0, nz);
  }
  function hpoly(r, y, up = true) {
    const pts = r.map((p) => new THREE.Vector2(p[0], p[1]));
    const ny = up ? 1 : -1, base = B.nv;
    for (const p of pts) vx(p.x, y, p.y, 0, ny, 0, p.x, p.y, 0);
    for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) tri(base + t[0], base + t[1], base + t[2], 0, ny, 0);
  }
  const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];   // z0 north of z1: positive
  function box(r, y0, y1, top = true) {
    for (let k = 0; k < r.length; k++) wall(r[k], r[(k + 1) % r.length], y0, y1);
    if (top) hpoly(r, y1, true);
  }
  // Regular n-sided prism / cone from radius r0 at y0 to r1 at y1 (trunks, posts), with an optional top cap.
  function prism(x, z, y0, y1, r0, r1, n, cap = false) {
    const ring = [];
    for (let k = 0; k < n; k++) {
      const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2, am = (a0 + a1) / 2;
      quad([[x + Math.cos(a0) * r0, y0, z + Math.sin(a0) * r0], [x + Math.cos(a1) * r0, y0, z + Math.sin(a1) * r0],
        [x + Math.cos(a1) * r1, y1, z + Math.sin(a1) * r1], [x + Math.cos(a0) * r1, y1, z + Math.sin(a0) * r1]], [Math.cos(am), 0.2, Math.sin(am)]);
      ring.push([x + Math.cos(a0) * r1, z + Math.sin(a0) * r1]);
    }
    if (cap) hpoly(ring.reverse().map((p) => p), y1, true);
  }

  // ------------------------------------------------------------------ the folded towers
  // Straight walls from below the ground to each corner's fold base yFk[k] (one floor up at a street corner, the
  // garage roof where the podium or the deck wraps the corner), then every face runs to the shifted top edge as two
  // triangles that meet along a diagonal crease. Corners share one line, so no gaps open between faces. A glass
  // parapet screen stands above the roof; the roof meets the facade where it crosses the roof level, so no gap.
  const towerSegs = [];
  function tower(r, tops, topH, diag, pad, yFk, roofH, seed) {
    const n = r.length, tY = topH.map((h) => pad + h), roofY = pad + roofH;
    vpad = pad;
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n, a = r[k], b = r[m], ta = tops[k], tb = tops[m], fa = yFk[k], fb = yFk[m];
      const lb = Math.hypot(b[0] - a[0], b[1] - a[1]), lt = Math.hypot(tb[0] - ta[0], tb[1] - ta[1]);
      style(GLASS, '#2A4258', [seed, (k * 0.173 + seed) % 1, 0, 0]);
      const hint = [(b[1] - a[1]) / lb, 0, -(b[0] - a[0]) / lb];
      quad([[a[0], yb, a[1]], [b[0], yb, b[1]], [b[0], fb, b[1]], [a[0], fa, a[1]]], hint,
        [[0, yb - pad], [lb, yb - pad], [lb, fb - pad], [0, fa - pad]], lb);
      const B0 = [a[0], fa, a[1], 0, fa - pad], B1 = [b[0], fb, b[1], lb, fb - pad];
      const T0 = [ta[0], tY[k], ta[1], 0, tY[k] - pad], T1 = [tb[0], tY[m], tb[1], lt, tY[m] - pad];
      // u runs 0..lb on both edges, so the panels continue the straight part below and stretch a little to the top
      T1[3] = lb;
      if (diag[k]) { face3(B0, B1, T1, hint, lb); face3(B0, T1, T0, hint, lb); } else { face3(B0, B1, T0, hint, lb); face3(B1, T1, T0, hint, lb); }
    }
    // where corner k's edge is at height y (straight up below its fold base, then straight to the top corner)
    const at = (k, y) => { const f = Math.max(0, (y - yFk[k]) / (tY[k] - yFk[k])); return [r[k][0] + (tops[k][0] - r[k][0]) * f, r[k][1] + (tops[k][1] - r[k][1]) * f]; };
    const roofR = r.map((_, k) => at(k, roofY));
    const inR = insetRing(roofR, 0.35), inT = insetRing(tops, 0.35);
    style(ROOF, '#C9C8C2', [0, seed, 0, 0]); hpoly(roofR, roofY);
    // parapet: inner face (dark metal backing) and a thin metal coping on the top edge
    style(PLAIN, '#2B3138');
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n;
      quad([[inR[m][0], roofY, inR[m][1]], [inR[k][0], roofY, inR[k][1]], [inT[k][0], tY[k], inT[k][1]], [inT[m][0], tY[m], inT[m][1]]],
        [-(tops[m][1] - tops[k][1]), 0, tops[m][0] - tops[k][0]]);
    }
    style(PLAIN, '#9EA6AD');
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n;
      quad([[tops[k][0], tY[k], tops[k][1]], [tops[m][0], tY[m], tops[m][1]], [inT[m][0], tY[m], inT[m][1]], [inT[k][0], tY[k], inT[k][1]]], [0, 1, 0]);
      const ex = tops[m][0] - tops[k][0], ez = tops[m][1] - tops[k][1], el = Math.hypot(ex, ez) || 1;
      towerSegs.push([[tops[k][0], tY[k], tops[k][1]], [tops[m][0], tY[m], tops[m][1]], [ez / el, -ex / el]]);
    }
    return { roofY, roofR, inR, tY, at };
  }
  // Fold bases per corner. North Tower: corners 0-2 and 6 touch the podium, 3-5 stand on the street.
  // South Tower: 0 and 4 touch the podium, 1 and 2 are on Spring St, 3 is buried in the parking deck.
  const yF1 = [POD_TOP, POD_TOP, POD_TOP, pad1 + 4.5, pad1 + 4.5, pad1 + 4.5, POD_TOP];
  const yF2 = [POD_TOP, pad2 + 4.5, pad2 + 4.5, PARK_TOP, POD_TOP];
  const T1 = tower(t1.r, t1.t, h1, d1, pad1, yF1, 90.6, 0.21);
  const T2 = tower(t2.r, t2.t, h2, d2, pad2, yF2, 54.3, 0.63);
  // Rooftop mechanical screens (light grey metal) set back on each roof.
  vpad = pad1;
  style(PLAIN, '#B9BDBF');
  box(rect(652, 690, -520, -504), T1.roofY, T1.roofY + 2.6);
  box(rect(660, 676, -502, -497), T1.roofY, T1.roofY + 1.8);
  vpad = pad2;
  box(rect(726, 762, -448, -428), T2.roofY, T2.roofY + 1.6);

  // ------------------------------------------------------------------ podium (garage, lobby and amenity pavilion)
  // Walls are left out where a taller neighbour stands on the same line (the towers); the parapet is a separate band.
  const segsOf = (r) => r.map((p, k) => [p, r[(k + 1) % r.length]]);
  const t1Segs = segsOf(t1.r), t2Segs = segsOf(t2.r);
  const podIn = insetRing(podR, 0.3);
  vpad = padP;
  const podCovers = [...t1Segs, ...t2Segs];
  const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  let uP = 0;
  for (let k = 0; k < podR.length; k++) {
    const m = (k + 1) % podR.length, a = podR[k], b = podR[m], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const garage = Math.max(a[0], b[0]) < 709 || (Math.abs(a[1] - b[1]) < 1 && a[1] > -460);
    for (const [s0, s1] of freeSpans(a, b, podCovers)) {
      const A = lerp2(a, b, s0), Bq = lerp2(a, b, s1);
      style(garage ? GARAGE : PODG, garage ? '#E3E1DA' : '#2E3A44', [0.3 + 0.1 * k / podR.length, 0, 0, 0]);
      wall(A, Bq, yb, POD_TOP, uP + s0 * len, 0);
      style(PLAIN, garage ? '#D9D7D0' : '#30363C');
      wall(A, Bq, POD_TOP, POD_TOP + PAR, uP + s0 * len, 0);
      // inner face and coping of the parapet over this span
      const Ai = lerp2(podIn[k], podIn[m], s0), Bi = lerp2(podIn[k], podIn[m], s1);
      style(PLAIN, '#BDBBB4');
      wall(Bi, Ai, POD_TOP, POD_TOP + PAR);
      style(PLAIN, garage ? '#E6E4DE' : '#5A6168');
      quad([[A[0], POD_TOP + PAR, A[1]], [Bq[0], POD_TOP + PAR, Bq[1]], [Bi[0], POD_TOP + PAR, Bi[1]], [Ai[0], POD_TOP + PAR, Ai[1]]], [0, 1, 0]);
    }
    uP += len;
  }
  // Sky garden floor: pavers over the whole podium roof (beds and the pavilion stand on it).
  style(ROOF, '#B79E8E', [0, 0.4, 1, 0]); hpoly(podR, POD_TOP);
  // Wood soffit canopy along the Spring St glass (DPA_NCR_10): warm cedar underside, white fascia, 3 m deep.
  // One mitred slab along two podium edges, so the bend has neither a gap nor an overlap.
  const canopy = [];
  {
    const cy = padP + 6.2, D = 3.0, pl = [[769.3, -507.1], [765.0, -475.1], [764.4, -461.9]];
    const nrm = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [dz / l, -dx / l]; };
    const n1 = nrm(pl[0], pl[1]), n2 = nrm(pl[1], pl[2]);
    let mx = n1[0] + n2[0], mz = n1[1] + n2[1]; const ml = Math.hypot(mx, mz); mx /= ml; mz /= ml;
    const mk = D / (mx * n1[0] + mz * n1[1]);
    const po = [[pl[0][0] + n1[0] * D, pl[0][1] + n1[1] * D], [pl[1][0] + mx * mk, pl[1][1] + mz * mk], [pl[2][0] + n2[0] * D, pl[2][1] + n2[1] * D]];
    for (let k = 0; k < 2; k++) {
      const a = pl[k], b = pl[k + 1], ao = po[k], bo = po[k + 1];
      style(PLAIN, '#A86B40'); quad([[a[0], cy, a[1]], [b[0], cy, b[1]], [bo[0], cy, bo[1]], [ao[0], cy, ao[1]]], [0, -1, 0]);
      style(PLAIN, '#EDEDEA'); quad([[a[0], cy + 0.6, a[1]], [b[0], cy + 0.6, b[1]], [bo[0], cy + 0.6, bo[1]], [ao[0], cy + 0.6, ao[1]]], [0, 1, 0]);
      wall(ao, bo, cy, cy + 0.6);
      canopy.push([a, b, bo, ao]);
    }
    style(PLAIN, '#EDEDEA');
    wall(pl[0], po[0], cy, cy + 0.6);   // north end
    wall(po[2], pl[2], cy, cy + 0.6);   // south end
  }

  // Sky garden on the garage roof between the towers: lawn bed, a grid of trees, planters, a glass pavilion.
  const R0 = POD_TOP;
  const ico = new THREE.IcosahedronGeometry(1, 1), ip = ico.attributes.position.array;
  const jit = (a, b, c) => { const h = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return h - Math.floor(h); };
  function tree(x, g, z, t, s = 1) {
    style(PLAIN, '#5A4B40');
    prism(x, z, g - 0.3, g + 3.6 * s, 0.14 * s, 0.09 * s, 6);
    style(LEAF, ['#4F7A33', '#5E8236', '#4C6A35'][t % 3], [0, (t * 0.137) % 1, 0, 0]);
    const blobs = [[0, 5.0, 0, 1.6], [0.9, 4.4, 0.4, 1.2], [-0.8, 4.6, -0.6, 1.25], [0.1, 4.0, 0.9, 1.05]].map((q) => q.map((v) => v * s));
    for (const [ox, oy, oz, sz] of blobs) {
      const P = (k) => { const rr = sz * (0.82 + 0.36 * jit(ip[k] + t, ip[k + 1] + ox, ip[k + 2] + oz)); return [x + ox + ip[k] * rr, g + oy + ip[k + 1] * rr * 0.85, z + oz + ip[k + 2] * rr]; };
      for (let k = 0; k < ip.length; k += 9) {
        const v = [P(k), P(k + 3), P(k + 6)];
        const cx = (ip[k] + ip[k + 3] + ip[k + 6]) / 3, cy = (ip[k + 1] + ip[k + 4] + ip[k + 7]) / 3, cz = (ip[k + 2] + ip[k + 5] + ip[k + 8]) / 3;
        const cl = Math.hypot(cx, cy + 0.25, cz) || 1;
        const ids = v.map((p) => vx(p[0], p[1], p[2], cx / cl, (cy + 0.25) / cl, cz / cl, 0, 0, 0));
        tri(ids[0], ids[1], ids[2], cx, cy, cz);
      }
    }
  }
  function bed(r, hex, h = 0.45) {
    style(PLAIN, '#9C978C'); for (let k = 0; k < r.length; k++) wall(r[k], r[(k + 1) % r.length], R0, R0 + h);
    style(LAWN, hex, [0, 0.3, 0, 0]); hpoly(r, R0 + h);
  }
  const lawn = rect(646, 700, -489, -461);
  bed(lawn, '#6E9A45');
  const roofTrees = [];
  for (const z of [-483.5, -467.0]) for (const x of [652.5, 664.5, 676.5, 688.5]) roofTrees.push([x + (z > -470 ? 2 : 0), z]);
  const treeBeds = [];
  roofTrees.forEach(([x, z], t) => {
    const r = rect(x - 1.3, x + 1.3, z - 1.3, z + 1.3);
    style(PLAIN, '#8E8A80'); for (let k = 0; k < 4; k++) wall(r[k], r[(k + 1) % 4], R0 + 0.4, R0 + 0.95);
    style(LAWN, '#4F6A30', [0, 0.7, 0, 0]); hpoly(r, R0 + 0.95);
    treeBeds.push(r);
    tree(x, R0 + 0.95, z, t, 1.25);
  });
  // timber benches on the pavers along the lawn
  style(PLAIN, '#9C7653');
  for (const x of [656, 670, 684]) box(rect(x - 2, x + 2, -459.9, -459.3), R0, R0 + 0.45);
  // planters on the NE terrace (over the lobby)
  const planters = [rect(712, 740, -527.5, -525.5), rect(744, 758, -527.5, -525.5), rect(706.5, 708.5, -522, -500), rect(714, 730, -505, -503)];
  for (const r of planters) {
    style(PLAIN, '#A49C8F'); for (let k = 0; k < 4; k++) wall(r[k], r[(k + 1) % 4], R0, R0 + 0.7);
    style(LAWN, '#4A6230', [0, 0.6, 0, 0]); hpoly(r, R0 + 0.7);
  }
  // Glass pavilion (marketplace / fitness bar) on the garden: clear glass under a thin white roof slab.
  const PAV = rect(714, 758, -487, -466), PAV_H = 5.4;
  vpad = R0;
  style(PODG, '#2E3A44', [0.9, 0, 0, 0]);
  for (let k = 0; k < 4; k++) wall(PAV[k], PAV[(k + 1) % 4], R0, R0 + PAV_H);
  const PAVo = rect(712.8, 759.2, -488.2, -464.8);
  style(PLAIN, '#E9E9E6');
  box(PAVo, R0 + PAV_H, R0 + PAV_H + 0.5);
  hpoly(PAVo, R0 + PAV_H, false);

  // ------------------------------------------------------------------ "NCR Parking": precast open deck
  vpad = padK;
  const parkIn = insetRing(parkR, 0.3);
  const parkCovers = [...t2Segs, ...segsOf(podR)];
  for (let k = 0; k < parkR.length; k++) {
    const m = (k + 1) % parkR.length, a = parkR[k], b = parkR[m], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (const [s0, s1] of freeSpans(a, b, parkCovers)) {
      const A = lerp2(a, b, s0), Bq = lerp2(a, b, s1);
      style(DECK, '#CFC9BC', [0, 0, 0, 0]); wall(A, Bq, yb, PARK_TOP + PAR, s0 * len, 0);
      const Ai = lerp2(parkIn[k], parkIn[m], s0), Bi = lerp2(parkIn[k], parkIn[m], s1);
      style(PLAIN, '#BEB8AB'); wall(Bi, Ai, PARK_TOP, PARK_TOP + PAR);
      style(PLAIN, '#D6D0C3');
      quad([[A[0], PARK_TOP + PAR, A[1]], [Bq[0], PARK_TOP + PAR, Bq[1]], [Bi[0], PARK_TOP + PAR, Bi[1]], [Ai[0], PARK_TOP + PAR, Ai[1]]], [0, 1, 0]);
    }
  }
  style(ROOF, '#3E4042', [0, 0.2, 0.5, 0]); hpoly(parkR, PARK_TOP);
  // stair and lift core at the Spring St end
  const CORE = rect(766, 776, -413, -404);
  style(PLAIN, '#C4BEB1'); box(CORE, PARK_TOP, PARK_TOP + 4.2);

  ico.dispose();

  // ------------------------------------------------------------------ mesh
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(B.c), 3, true));
  geo.setAttribute('aW', new THREE.Float32BufferAttribute(B.a, 4));
  geo.setAttribute('aP', new THREE.BufferAttribute(new Uint8Array(B.q), 4, true));
  geo.setIndex(B.nv > 65535 ? new THREE.Uint32BufferAttribute(B.i, 1) : new THREE.Uint16BufferAttribute(B.i, 1));
  geo.computeBoundingSphere();
  const body = new THREE.Mesh(geo, facadeMaterial(look));
  body.matrixAutoUpdate = false;
  body.name = 'ncr:body';

  // ------------------------------------------------------------------ "NCR" letters near the tower tops
  // North Tower: west face (the Connector) at its north end, south face (over the sky garden) at its west end.
  // South Tower: north face at its east end (seen from Spring St). `pick(ta, tb)` is true when the sign goes near ta.
  const signs = [];
  function signOn(r, tp, hs, ds, pad, yFk, dir, pick) {
    const n = r.length;
    const tY = hs.map((h) => pad + h);
    // the face whose bottom edge best matches the wanted outward direction
    const faceToward = (dir) => {
      let best = 0, bd = -2;
      for (let k = 0; k < n; k++) {
        const a = r[k], b = r[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const d = ((b[1] - a[1]) / l) * dir[0] + (-(b[0] - a[0]) / l) * dir[1];
        if (d > bd && l > 20) { bd = d; best = k; }
      }
      return best;
    };
    {
      const k = faceToward(dir), m = (k + 1) % n;
      const a = [r[k][0], yFk[k], r[k][1]], b = [r[m][0], yFk[m], r[m][1]], ta = [tp[k][0], tY[k], tp[k][1]], tb = [tp[m][0], tY[m], tp[m][1]];
      // the triangle holding the top edge: with diagonal a-tb it is (a, tb, ta); otherwise (b, tb, ta)
      const p0 = (ds[k] ? a : b), e1 = [tb[0] - p0[0], tb[1] - p0[1], tb[2] - p0[2]], e2 = [ta[0] - p0[0], ta[1] - p0[1], ta[2] - p0[2]];
      let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
      const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      if (nx * dir[0] + nz * dir[1] < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const f = pick(ta, tb) ? 0.26 : 0.74;
      const top = [ta[0] + (tb[0] - ta[0]) * f, ta[1] + (tb[1] - ta[1]) * f, ta[2] + (tb[2] - ta[2]) * f];
      // in-plane axes: horizontal h, up v
      let hx = nz, hz = -nx; const hl = Math.hypot(hx, hz); hx /= hl; hz /= hl;   // h = up x n: the viewer's right
      const vxv = ny * hz - 0, vy = nz * hx - nx * hz, vz = 0 - ny * hx;   // v = n x h
      const vl = Math.hypot(vxv, vy, vz), V = [vxv / vl, vy / vl, vz / vl];
      if (V[1] < 0) { V[0] = -V[0]; V[1] = -V[1]; V[2] = -V[2]; }
      const H = 6.2, W = H * 2.75, drop = 2.2 + H / 2;
      const c = [top[0] - V[0] * drop / V[1] + nx * 0.25, top[1] - drop + ny * 0.25, top[2] - V[2] * drop / V[1] + nz * 0.25];
      signs.push({ c, h: [hx, 0, hz], v: V, n: [nx, ny, nz], W, H });
    }
  }
  signOn(t1.r, t1.t, h1, d1, pad1, yF1, [-1, 0], (ta, tb) => ta[2] < tb[2]);   // west face, north end
  signOn(t1.r, t1.t, h1, d1, pad1, yF1, [0, 1], (ta, tb) => ta[0] < tb[0]);    // south face, west end
  signOn(t2.r, t2.t, h2, d2, pad2, yF2, [0, -1], (ta, tb) => ta[0] > tb[0]);   // South Tower north face, east end
  const signMesh = makeSignMesh(THREE, look, signs);

  // ------------------------------------------------------------------ LED lines on the tower tops
  const led = ledLines(ctx, towerSegs, { color: '#F4F2EC', colorB: '#E040C8', cycle: 1, out: 0.06, name: 'ncr:led' });

  const group = new THREE.Group();
  group.name = 'landmark:ncr';
  group.add(body, signMesh, led);
  ctx.castShadow(body);

  // ------------------------------------------------------------------ collision (ids prefixed with the key)
  const C = ctx.collide, F = (r) => new Float32Array(r.flat()), id = (s) => `ncr:${s}`;
  // Towers: stacked slices that follow the sloping faces (each slice takes the outline at its mid height).
  const slices = (t, T, pad, nS, name) => {
    for (let i = 0; i < nS; i++) {
      const y0 = pad + (T.roofY - pad) * i / nS, y1 = pad + (T.roofY - pad) * (i + 1) / nS;
      C.addPolygon(F(t.r.map((_, k) => T.at(k, (y0 + y1) / 2))), { top: y1, bottom: i ? y0 : yb - 1, id: id(`${name}${i}`) });
    }
  };
  slices(t1, T1, pad1, 8, 'north-tower');
  slices(t2, T2, pad2, 5, 'south-tower');
  C.addPolygon(F(t1.t), { holes: [F(insetRing(t1.t, 0.35))], top: Math.max(...T1.tY), bottom: T1.roofY - 0.2, id: id('north-parapet'), walkable: false });
  C.addPolygon(F(t2.t), { holes: [F(insetRing(t2.t, 0.35))], top: Math.max(...T2.tY), bottom: T2.roofY - 0.2, id: id('south-parapet'), walkable: false });
  C.addPolygon(F(podR), { top: POD_TOP, bottom: yb - 1, id: id('podium') });
  C.addPolygon(F(podR), { holes: [F(podIn)], top: POD_TOP + PAR, bottom: POD_TOP - 0.2, id: id('podium-parapet'), walkable: false });
  C.addPolygon(F(parkR), { top: PARK_TOP, bottom: yb - 1, id: id('parking') });
  C.addPolygon(F(parkR), { holes: [F(parkIn)], top: PARK_TOP + PAR, bottom: PARK_TOP - 0.2, id: id('parking-parapet'), walkable: false });
  C.addPolygon(F(CORE), { top: PARK_TOP + 4.2, bottom: PARK_TOP - 0.5, id: id('parking-core') });
  C.addPolygon(F(PAVo), { top: R0 + PAV_H + 0.5, bottom: R0 - 0.2, id: id('pavilion') });
  C.addPolygon(F(lawn), { top: R0 + 0.45, bottom: R0 - 0.2, id: id('lawn') });
  treeBeds.forEach((r, k) => C.addPolygon(F(r), { top: R0 + 0.95, bottom: R0 - 0.2, id: id(`bed${k}`) }));
  planters.forEach((r, k) => C.addPolygon(F(r), { top: R0 + 0.7, bottom: R0 - 0.2, id: id(`planter${k}`) }));
  roofTrees.forEach(([x, z], k) => C.addCircle(x, z, 0.25, { top: R0 + 5.5, bottom: R0, id: id(`tree${k}`), walkable: false }, 8));
  canopy.forEach((r, k) => C.addPolygon(F(r), { top: padP + 6.8, bottom: padP + 6.2, id: id(`canopy${k}`) }));

  // Nothing grows inside the buildings or under the canopy.
  ctx.treeless.push(F(posRing(ringOf('w26795281'))), F(parkR));
  canopy.forEach((r) => ctx.treeless.push(F(r)));
  return group;
}

// ---------------------------------------------------------------------- the "NCR" letters
// White letters from a canvas (generic bold sans, not the company's typeface), cut out with an alpha test, lit at night.
function makeSignMesh(THREE, look, signs) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 192;
  const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 168px "Helvetica Neue", Helvetica, Arial, sans-serif';
  if ('letterSpacing' in g) g.letterSpacing = '6px';
  g.fillText('NCR', 256, 100);
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  const P = [], N = [], UV = [], I = [];
  for (const s of signs) {
    const b = P.length / 3;
    for (const [fu, fv] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
      P.push(s.c[0] + s.h[0] * fu * s.W + s.v[0] * fv * s.H, s.c[1] + s.v[1] * fv * s.H, s.c[2] + s.h[2] * fu * s.W + s.v[2] * fv * s.H);
      N.push(...s.n);
      UV.push(fu + 0.5, fv + 0.5);
    }
    // wound to face outward
    const e1 = [s.h[0], 0, s.h[2]], cr = [e1[1] * s.v[2] - e1[2] * s.v[1], e1[2] * s.v[0] - e1[0] * s.v[2], e1[0] * s.v[1] - e1[1] * s.v[0]];
    if (cr[0] * s.n[0] + cr[1] * s.n[1] + cr[2] * s.n[2] > 0) I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    else { I.push(b, b + 2, b + 1, b, b + 3, b + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('aUv', new THREE.Float32BufferAttribute(UV, 2));
  geo.setIndex(I);
  geo.computeBoundingSphere();
  const mat = look.litMaterial({
    uniforms: { uSign: { value: tex } },
    vertexPars: 'attribute vec2 aUv; varying vec2 vSignUv;',
    vertexMain: 'vSignUv = aUv;',
    // pulled toward the camera a little with distance, so the glass 25 cm behind never shows through far away
    vertexWorld: 'wp.xyz += normalize(uCamPos - wp.xyz) * min(distance(uCamPos, wp.xyz) * 0.0006, 2.0);',
    fragmentPars: 'uniform sampler2D uSign; varying vec2 vSignUv;',
    fragmentMain: /* glsl */ `
if (texture(uSign, vSignUv).a < 0.5) discard;
albedo = vec3(0.86, 0.87, 0.88);
emissive += vec3(0.95, 0.96, 1.0) * (0.04 + 1.5 * uNight);`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.matrixAutoUpdate = false;
  m.name = 'ncr:signs';
  return m;
}

// ---------------------------------------------------------------------- the facade material
function facadeMaterial(look) {
  const u = (hex) => ({ value: look.linV(hex) });
  return look.litMaterial({
    vertexColors: true,
    uniforms: { uGlassB: u('#2B4A66'), uSpand: u('#16212C'), uMull: u('#3A4550'), uFin: u('#E6E4DE'), uPrecast: u('#CFC9BC') },
    vertexPars: /* glsl */ `
attribute vec4 aW; attribute vec4 aP;
varying vec4 vW; varying vec4 vP;`,
    vertexMain: /* glsl */ `
vColor = pow(vColor, vec3(2.2));
vW = aW; vP = aP;`,
    fragmentPars: /* glsl */ `
varying vec4 vW; varying vec4 vP;
uniform vec3 uGlassB, uSpand, uMull, uFin, uPrecast;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
// What the glass mirrors: street and buildings when the reflected ray points down, a muted sky when it points up.
vec3 skyRefl(vec3 R, vec3 nn, float tilt) {
  vec3 rf = reflect(R, nn);
  float y = rf.y + tilt;
  vec3 s = mix(uHorizon, uSkyMid, clamp(y * 1.6 + 0.15, 0.0, 1.0));
  s = mix(vec3(0.11, 0.12, 0.13) + uHorizon * 0.3, s, smoothstep(-0.02, 0.22, y));   // below: streets and buildings
  return mix(s, vec3(luma(s)), 0.25);
}`,
    fragmentMain: /* glsl */ `
int kind = int(vW.w + 0.5);
float u = vW.x, v = vW.y, L = max(vW.z, 0.05);
float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4);
vec3 n0 = n;
vec3 R = normalize(vWorld - uCamPos);
float rN = max(-dot(R, n0), 0.04);
vec3 wc = vec3(1.0, 0.82, 0.6);
float glow = 0.0;
if (kind == 0) {
  // ---- folded tower glass: 1.5 m panels, 4.2 m floors with a dark slab band; blue reflective coating
  float nb = max(1.0, floor(L / 1.5 + 0.5)), pw = L / nb;
  float ci = floor(u / pw), fu = u - ci * pw;
  const float FH = 4.2;
  float fl = floor(v / FH), fv = v - fl * FH;
  float h1 = hash2(vec2(ci + floor(vP.y * 97.0), fl + 31.0));
  float spand = inside(fv, -0.1, 0.8, av);
  vec3 base = mix(uGlassB * (0.85 + 0.3 * h1), uSpand, spand);
  float fres = 0.4 + 0.5 * pow(1.0 - rN, 2.0);
  vec3 rf = reflect(R, n0);
  vec3 sr = skyRefl(R, n0, (h1 - 0.5) * 0.06) * vec3(0.8, 0.9, 1.06);
  // clouds seen in the mirror: looked up along the reflected ray, so each folded plane shows a different patch of sky
  vec2 cp = rf.xz / max(rf.y, 0.12) * 0.9 + vWorld.xz * 0.002;
  float cl = smoothstep(0.48, 0.78, fbm3(cp)) * smoothstep(-0.05, 0.25, rf.y) * (1.0 - uNight);
  sr = mix(sr, vec3(0.86, 0.88, 0.9) * (0.6 + 0.4 * luma(uSkyMid) / max(luma(uSkyMid), 0.2)), cl * 0.55);
  sr *= 1.0 - 0.82 * uNight;   // the night sky in the glass is dark, the rooms behind it show
  vec3 c = mix(base, sr, fres * (1.0 - 0.35 * spand));
  float mul = max(thin(min(fu, pw - fu), 0.035, au), thin(abs(fv - 0.8), 0.04, av));
  c = mix(c, uMull * 0.7, mul);
  // panels and floors fade out separately, so floors still read on a face seen at a grazing angle
  float fineU = smoothstep(1.6, 4.5, pw / au), fineV = smoothstep(1.6, 4.5, FH / av);
  float fres0 = fres;
  vec3 avg = mix(uGlassB, sr, fres0) * (1.0 - 0.19) + uSpand * 0.19 * (1.0 - fres0 * 0.5) + uMull * 0.03;
  vec3 avgRow = mix(mix(uGlassB, sr, fres0), uSpand, spand);
  albedo = mix(mix(avg, avgRow, fineV), c, fineU) * 1.08;
  n = vec3(0.0, -1.0, 0.0);   // mirror glass: lit by what it reflects, not by the sun
  // sun glint on the tilted panes
  emissive += vec3(1.0, 0.94, 0.82) * pow(max(dot(rf, uSunDir), 0.0), 160.0) * 0.5 * (1.0 - uNight);
  // offices: short runs of a floor lit (about 3 panels), scattered; mostly warm-white rooms, some cool
  float run = floor(ci / 3.0);
  float lit = step(hash2b(vec2(run + floor(vP.y * 61.0), fl * 3.0 + 1.0)), 0.42);
  float hw = hash2(vec2(run, fl) + 13.0);
  wc = mix(vec3(1.0, 0.88, 0.7), vec3(0.92, 0.93, 0.95), step(0.6, hw));
  float clg = smoothstep(1.2, 3.9, fv);
  glow = mix(0.035 * (1.0 - spand * fineV), lit * (1.0 - spand) * (1.0 - mul) * (0.12 + 0.22 * clg) * (0.8 + 0.4 * hash2(vec2(ci, fl) + 3.0)), fineU);
  glow *= 1.3 - fres;   // rooms fade behind the mirror where the glass is seen at a grazing angle
  // at night the glass mirrors the deep blue sky (albedo hardly shows then, so it is added as light; DPA_NCR_03)
  emissive += uNight * fres * mix(uHorizon, uSkyMid, 0.4) * vec3(0.8, 1.0, 1.25) * (1.0 - 0.6 * spand * fineV);
} else if (kind == 1) {
  // ---- garage: white precast fins (1.2 m pitch) over the dark open levels; slab edges every 3.35 m
  float P = 1.2, fi = floor(u / P), fu = u - fi * P;
  float fin = inside(fu, 0.0, 0.66, au);
  float lv = v - 4.6, lf = floor(lv / 3.35), lfr = lv - lf * 3.35;
  float slab = inside(lfr, -0.05, 0.45, av) * step(0.0, lv);
  vec3 dark = vec3(0.07, 0.075, 0.08) * (0.8 + 0.5 * hash2(vec2(fi, lf) + 3.0));
  vec3 finC = uFin * (0.94 + 0.08 * hash2(vec2(fi, 7.0)));
  float shadeFin = 0.82 + 0.18 * smoothstep(0.0, 0.66, fu);   // fins read rounded: their edges a little darker
  albedo = mix(dark, finC * shadeFin, max(fin, slab * 0.9));
  // street level: a dark storefront band with a concrete base
  float st = 1.0 - step(4.6, v);
  albedo = mix(albedo, mix(vec3(0.07, 0.08, 0.085), vec3(0.42, 0.41, 0.39), 1.0 - step(0.6, v)), st);
  float fine = smoothstep(1.2, 3.0, P / au);
  albedo = mix(mix(uFin * 0.66 + dark * 0.34, albedo, st), albedo, fine);
  glow = (1.0 - fin) * (1.0 - slab) * (1.0 - st) * 0.22 * mix(0.34, 1.0, fine);
  wc = vec3(1.0, 0.86, 0.66);   // the garage reads warm at dusk (DPA_NCR_03)
} else if (kind == 2) {
  // ---- lobby / pavilion glass: tall clear panes, dark mullions, a lit interior behind
  float nb = max(1.0, floor(L / 1.6 + 0.5)), pw = L / nb;
  float ci = floor(u / pw), fu = u - ci * pw;
  float FH = vP.x > 0.8 ? 5.4 : 5.05;
  float fl = floor(v / FH), fv = v - fl * FH;
  float slab = inside(fv, -0.1, 0.75, av) * step(0.5, v) * step(vP.x, 0.8);   // floor slab edges (not on the pavilion)
  float mul = max(max(thin(min(fu, pw - fu), 0.06, au), thin(min(fv, FH - fv), 0.07, av)), slab);
  float h1 = hash2(vec2(ci, fl) + 21.0);
  float fres = 0.22 + 0.5 * pow(1.0 - rN, 2.0);
  vec3 inside0 = vec3(0.16, 0.14, 0.12) * (0.7 + 0.6 * h1) * mix(1.0, 1.6, smoothstep(3.6, 4.8, fv));
  vec3 c = mix(inside0, skyRefl(R, n0, 0.0) * 0.8, fres);
  c = mix(c, vec3(0.05, 0.055, 0.06), mul);
  float fine = smoothstep(1.6, 4.5, pw / au);
  albedo = mix(vec3(0.09, 0.1, 0.11) + skyRefl(R, n0, 0.0) * fres * 0.6, c, fine);
  n = vec3(0.0, -1.0, 0.0);
  glow = (1.0 - mul) * (0.16 + 0.14 * h1 + 0.22 * smoothstep(3.4, 4.8, fv)) * (0.75 + 0.5 * hash2(vec2(floor(ci / 3.0), fl) + 8.0));
  wc = vec3(1.0, 0.84, 0.6);
} else if (kind == 3) {
  // ---- open parking deck: precast spandrel panels at every level, dark open bays between
  float lv = v, lf = floor(lv / 3.3), lfr = lv - lf * 3.3;
  float span = inside(lfr, 1.1, 2.35, av);
  float pier = thin(abs(fract(u / 9.0 + 0.5) - 0.5) * 9.0, 0.3, au);
  vec3 pre = uPrecast * (0.92 + 0.1 * vnoise(vec2(u * 0.4, v * 0.8)));
  vec3 bay = vec3(0.06, 0.062, 0.065) * (0.8 + 0.6 * hash2(vec2(floor(u / 2.6), lf) + 5.0));
  albedo = mix(bay, pre, max(span, pier));
  albedo = mix(albedo, pre * 0.85, 1.0 - step(1.1, v));
  float fine = smoothstep(1.2, 3.0, 2.35 / av);
  albedo = mix(pre * 0.6 + bay * 0.4, albedo, fine);
  glow = (1.0 - max(span, pier)) * step(1.1, v) * 0.3;
  wc = vec3(1.0, 0.9, 0.72);
} else if (kind == 5) {
  // ---- roofs: membrane; vP.z = 1 pavers (sky garden), vP.z = 0.5 deck asphalt with stall lines
  vec2 p = vWorld.xz;
  float ax = max(fwidth(p.x), 1e-4), az = max(fwidth(p.y), 1e-4);
  albedo = vColor * (0.86 + 0.2 * fbm3(p * 0.11 + vP.y * 50.0));
  if (vP.z > 0.75) {
    float j = max(thin(abs(fract(p.x / 1.2 + 0.5) - 0.5) * 1.2, 0.015, ax), thin(abs(fract(p.y / 0.6 + 0.5) - 0.5) * 0.6, 0.012, az));
    albedo *= (1.0 - 0.14 * j) * (0.94 + 0.12 * hash2(floor(p / vec2(1.2, 0.6))));
  } else if (vP.z > 0.25) {
    float stall = thin(abs(fract(p.x / 2.7 + 0.5) - 0.5) * 2.7, 0.06, ax) * (1.0 - inside(fract((p.y + 393.0) / 26.0) * 26.0, 7.5, 18.5, az));
    albedo = mix(albedo, vec3(0.7, 0.7, 0.66), stall * 0.8);
  }
} else if (kind == 10) {
  // ---- tree crowns
  albedo = vColor * (0.72 + 0.4 * vnoise(vWorld.xz * 1.3 + vWorld.y * 0.9)) * (0.82 + 0.22 * n0.y);
  shadeK *= 0.82 + 0.18 * clamp(n0.y + 0.5, 0.0, 1.0);
} else if (kind == 11) {
  // ---- lawn and planted beds
  albedo = vColor * (0.78 + 0.35 * fbm3(vWorld.xz * 0.9 + vP.y * 20.0));
} else {
  // ---- plain metal, stone, timber; vP.x makes it a light
  albedo = vColor * (0.95 + 0.08 * vnoise(vWorld.xz * 0.5 + vWorld.y * 0.3));
  emissive += vColor * vP.x * 1.4 * uNight;
}
emissive += wc * glow * uNight;
`,
  });
}
