import { done } from '../core/breathe.js';

// The Connector's ground round the Piedmont Ave deck, for ground.js (its campus run; why there). Kept out of the boot
// bundle: ground.js loads it when it runs.
export function levelArea(T, roads, nearArea, distToLine, NEVER_LIFT, RANK) {
  smooth(T);
  const low = new Map(), { nx, x0, z0, dx: D } = T, mw = roads.filter((r) => NEVER_LIFT.has(r.kind) && !r.bridge);
  for (const r of mw) if (!r.tunnel) for (let i = 0, p = r.pts, e = r.width / 2 + 1.8; i + 2 < p.length; i += 2) {
    const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L = Math.hypot(dx, dz);
    for (let s = 0; s <= L; s++) {
      const x = p[i] + (dx * s) / L, z = p[i + 1] + (dz * s) / L, y = T.heightAt(x, z);
      if (nearArea(x, z)) for (let o = -e; o <= e; o++) {
        const fx = (x - (dz * o) / L - x0) / D, fz = (z + (dx * o) / L - z0) / D, I = Math.floor(fx), J = Math.floor(fz), k = J * nx + I;
        for (const q of [k + 1, k + nx, fx - I + fz - J > 1 ? k + nx + 1 : k]) low.set(q, Math.max(low.get(q) ?? y, y));
      }
    }
  }
  // (as there, a street's own ground stays up more than a metre past the lanes' pavement, away from its bridges; the
  // motorways' own count as streets here too, but their 2.8 m wider band lets them down again)
  // (a point off a road's box by its margin or more is not near it)
  const box = new Map(), bb = (r) => { let b = box.get(r); if (!b) { const p = r.pts; b = [Infinity, Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.length; i += 2) { b[0] = Math.min(b[0], p[i]); b[1] = Math.min(b[1], p[i + 1]); b[2] = Math.max(b[2], p[i]); b[3] = Math.max(b[3], p[i + 1]); } box.set(r, b); } return b; };
  const st = roads.filter((r) => RANK[r.kind] > 1 && !r.bridge && !r.tunnel), d = (x, z, r, m) => { const b = bb(r), e = r.width / 2 + m; return x >= b[0] - e && x <= b[2] + e && z >= b[1] - e && z <= b[3] + e && distToLine(x, z, r.pts) < e; };
  for (const [k, y] of low) {
    const x = x0 + (k % nx) * D, z = z0 + Math.floor(k / nx) * D;
    if (!st.some((r) => d(x, z, r, 0)) || mw.some((r) => d(x, z, r, 2.8))) T.H[k] = Math.min(T.H[k], y);
  }
}

// The survey's heights come in whole decimetres, so on a gentle grade the 5 m grid is a flight of 10 cm steps and every
// street draped on it rises in kinks (2 % in 5 m, every few cells). One binomial pass (1 4 6 4 1, each way) smooths the
// steps out; no corner moves more than half a step from its height, so walls, banks and kerbs stay where they are.
function smooth({ H, nx, nz }) {
  const X = new Float32Array(H.length), B = 0.05;
  for (let j = 0; j < nz; j++) for (let i = 2, k = j * nx + 2; i < nx - 2; i++, k++) X[k] = (H[k - 2] + H[k + 2] + 4 * (H[k - 1] + H[k + 1]) + 6 * H[k]) / 16;
  for (let j = 2; j < nz - 2; j++) for (let i = 2, k = j * nx + 2; i < nx - 2; i++, k++) {
    const q = H[k], a = (X[k - 2 * nx] + X[k + 2 * nx] + 4 * (X[k - nx] + X[k + nx]) + 6 * X[k]) / 16;
    H[k] = a < q - B ? q - B : a > q + B ? q + B : a;
  }
}

// A carriageway is one plane across and rises smoothly along: draped on the 5 m grid its rows fold wherever a corner of
// the grid stands on a bank beside it (the 248C ramp under Piedmont Ave), and crease between the grid's triangles.
// Each row (R.v: [x, y, z] across at prof's offsets) is laid on the line through it that most of its points lie on (within
// 5 cm, the flattest such), at most `lim` across. jn(x, z): how far off the nearest other carriageway is.
// A main road's rows (main) also take the mean height and fall of the rows up to 6 m either side, its ends kept; where a
// point of one lies on or beside another carriageway (a ramp beside the main line, the next way end to end) its line
// goes through that point's drape (up to 8 % across), so the two still meet edge to edge, unless the row folds there
// (25 cm off the line through the rest of it: a bank under the edge).
// A street moves no point more than 3 cm down or 4 cm up, so its kerbs, walks and crossings still meet it and it stays
// over the ground it lies on (lift 5 cm); where it meets or runs beside another it keeps its drape, fading in over 10 m.
// Rows on a deck (ons) are left alone. -> the rows laid ([x, y, z, how far it went down] across), for under().
export function flat(rows, S, prof, ons, jn, lim, main) {
  const u = prof.map((p) => p[0]), dy = prof.map((p) => p[1]), n = u.length, L = [], c01 = (e) => Math.max(0, Math.min(1, e));
  rows.forEach((R, k) => {
    if (ons[k] || !R.inside || n < 2) return;
    const v = R.v, y = v.map((p, q) => p[1] - dy[q]);
    let best = [0, y[0], 0];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const b = (y[j] - y[i]) / (u[j] - u[i] || 1), a = y[i] - b * u[i];
      let c = 0;
      for (let q = 0; q < n; q++) if (Math.abs(y[q] - a - b * u[q]) < 0.05) c++;
      if (c > best[0] || (c === best[0] && Math.abs(b) < Math.abs(best[2]))) best = [c, a, b];
    }
    // (a main road's point on or within 1.5 m of another carriageway, not folded, holds the line to its drape)
    const fit = (wt) => {
      let su = 0, sy = 0, c = 0, sxy = 0, sxx = 0;
      for (let q = 0; q < n; q++) { su += wt[q] * u[q]; sy += wt[q] * y[q]; c += wt[q]; }
      su /= c; sy /= c;
      for (let q = 0; q < n; q++) { sxy += wt[q] * (u[q] - su) * (y[q] - sy); sxx += wt[q] * (u[q] - su) ** 2; }
      return [su, sy, sxx > 1e-6 ? sxy / sxx : best[2]];
    };
    const [su, sy, b0] = fit(y.map((e, q) => +(Math.abs(e - best[1] - best[2] * u[q]) < 0.05))), m = v[n >> 1];
    const held = main ? y.map((e, q) => Math.abs(e - sy - b0 * (u[q] - su)) < 0.25 && jn(v[q][0], v[q][2]) < 1.5) : [];
    let [tu, ty, tb] = [su, sy, b0], lm = lim;
    if (held.some((h) => h)) { [tu, ty, tb] = fit(y.map((e, q) => (held[q] ? 50 : +(Math.abs(e - sy - b0 * (u[q] - su)) < 0.05)))); lm = Math.max(lim, 0.08); }
    const b = Math.max(-lm, Math.min(lm, tb)), w = main ? 1 : c01(Math.min(jn(v[0][0], v[0][2]), jn(m[0], m[2]), jn(v[n - 1][0], v[n - 1][2])) / 10);
    if (w) L[k] = [ty - b * tu, b, w];
  });
  if (main) {   // along: the mean of the rows up to 6 m either side, as far as both sides reach (so the ends stay)
    const a = L.map((l) => l && [l[0], l[1]]);
    L.forEach((l, k) => {
      let r = 0, t = 0, c = 0;
      while (L[k - r - 1] && L[k + r + 1] && S[k].s - S[k - r - 1].s <= 6 && S[k + r + 1].s - S[k].s <= 6) r++;
      for (let j = k - r; j <= k + r; j++) { t += a[j][0]; c += a[j][1]; }
      l[0] = t / (2 * r + 1); l[1] = c / (2 * r + 1);
    });
  }
  return rows.map((R, k) => {
    const l = L[k];
    if (!l) return null;
    return R.v.map((p, q) => {
      let e = l[2] * (l[0] + l[1] * u[q] + dy[q] - p[1]);
      if (!main) e = Math.max(-0.03, Math.min(0.04, e));
      p[1] += e;
      return [p[0], p[1], p[2], Math.max(0, -e)];
    });
  });
}

// How far (x, z) is from the edge of a carriageway other than r's (list: ground.js's vehicle segments near it), at most 12 m.
export function gap(list, r, x, z) {
  let b = 12;
  for (const q of list || []) if (q[7] !== r) {
    const dx = q[2] - q[0], dz = q[3] - q[1], t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (z - q[1]) * dz) / (dx * dx + dz * dz || 1)));
    b = Math.min(b, Math.hypot(q[0] + dx * t - x, q[1] + dz * t - z) - q[4]);
  }
  return b;
}

// The ground under rows laid by flat() (list: [rows, lift] each, null rows skipped) goes down until it stands nowhere
// over them less their lift, but never by more than the row itself went down there (a row that lay under the ground
// already, in a cut or under a lid, digs nothing): the corners of the 5 m triangle under each point, every 2 m, each by
// its share (the least that does it, and none further down than the row there). Only corners own(x, z) holds move (a region keeps to its rectangle).
// The tiles built already are built again where it moved. -> [x0, z0, x1, z1] of the corners moved, or null.
// underSteps is the same as a generator, a row or a tile at a time (breathe.js steps: a region builds while you play).
export const under = (...a) => done(underSteps(...a));
export function* underSteps(T, list, tiles = [], LEVELS, free, own = () => true) {
  const { H, nx, x0, z0, dx } = T, was = new Map();   // corner -> its height before
  let b = null, bx0 = 0, bz0 = 0, bx1 = 0, bz1 = 0;   // (scalars, the box made at the end: no arrays per sample)
  for (const [rows, lift] of list) for (let k = 0; k + 1 < rows.length; k++) {
    const A = rows[k], B = rows[k + 1];
    if (A && B) for (let q = 0; q + 1 < A.length; q++) for (let tri = 0; tri < 2; tri++) {   // triangles A[q] A[q+1] B[q] and A[q+1] B[q+1] B[q]
      const a = tri ? A[q + 1] : A[q], e = tri ? B[q + 1] : A[q + 1], f = B[q];
      if (!(a[3] || e[3] || f[3])) continue;
      const m = Math.max(1, Math.ceil(Math.max(Math.hypot(e[0] - a[0], e[2] - a[2]), Math.hypot(f[0] - a[0], f[2] - a[2]), Math.hypot(f[0] - e[0], f[2] - e[2])) / 2));
      for (let i = 0; i <= m; i++) for (let j = 0; i + j <= m; j++) {
        const s = i / m, t = j / m, x = a[0] + (e[0] - a[0]) * s + (f[0] - a[0]) * t, z = a[2] + (e[2] - a[2]) * s + (f[2] - a[2]) * t;
        const y = a[1] + (e[1] - a[1]) * s + (f[1] - a[1]) * t, dn = a[3] + (e[3] - a[3]) * s + (f[3] - a[3]) * t;
        const fx = (x - x0) / dx, fz = (z - z0) / dx, I = Math.floor(fx), J = Math.floor(fz), U = fx - I, V = fz - J, o = J * nx + I;
        let c0, w0, c1, w1, c2, w2;   // the triangle's three corners and their weights
        if (U + V <= 1) { c0 = o; w0 = 1 - U - V; c1 = o + 1; w1 = U; c2 = o + nx; w2 = V; } else { c0 = o + nx + 1; w0 = U + V - 1; c1 = o + nx; w1 = 1 - U; c2 = o + 1; w2 = 1 - V; }
        const h = w0 * H[c0] + w1 * H[c1] + w2 * H[c2], d = h - Math.max(y - lift + 0.01, w0 * (was.get(c0) ?? H[c0]) + w1 * (was.get(c1) ?? H[c1]) + w2 * (was.get(c2) ?? H[c2]) - dn);
        if (!(d > 0)) continue;   // (NaN: off the grid)
        const k0 = own(x0 + (c0 % nx) * dx, z0 + Math.floor(c0 / nx) * dx), k1 = own(x0 + (c1 % nx) * dx, z0 + Math.floor(c1 / nx) * dx), k2 = own(x0 + (c2 % nx) * dx, z0 + Math.floor(c2 / nx) * dx);
        const sq = (k0 ? w0 * w0 : 0) + (k1 ? w1 * w1 : 0) + (k2 ? w2 * w2 : 0);
        if (sq < 0.1) continue;
        if (k0) { if (!was.has(c0)) was.set(c0, H[c0]); H[c0] = Math.max(H[c0] - (d * w0) / sq, was.get(c0) - dn); }
        if (k1) { if (!was.has(c1)) was.set(c1, H[c1]); H[c1] = Math.max(H[c1] - (d * w1) / sq, was.get(c1) - dn); }
        if (k2) { if (!was.has(c2)) was.set(c2, H[c2]); H[c2] = Math.max(H[c2] - (d * w2) / sq, was.get(c2) - dn); }
        if (b) { bx0 = Math.min(bx0, x); bz0 = Math.min(bz0, z); bx1 = Math.max(bx1, x); bz1 = Math.max(bz1, z); } else { b = true; bx0 = bx1 = x; bz0 = bz1 = z; }
      }
    }
    yield;
  }
  if (b) b = [bx0, bz0, bx1, bz1];
  if (b) for (const t of tiles) {
    const [p, q, r, s] = t.box;
    if (t.level < 0 || p > b[2] + 5 || r < b[0] - 5 || q > b[3] + 5 || s < b[1] - 5) continue;
    t.geo.forEach((g) => g?.dispose());   // (a phone's tile holds null where it went coarser: ground.js setLevels)
    const g = T.gridGeometry(...t.at, LEVELS[t.level], 5);
    g.computeBoundingSphere(); free(g);
    t.geo = []; t.geo[t.level] = t.m.geometry = g;
    yield;
  }
  return b;
}
