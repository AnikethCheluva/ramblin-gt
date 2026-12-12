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
  const st = roads.filter((r) => RANK[r.kind] > 1 && !r.bridge && !r.tunnel), d = (x, z, r, m) => distToLine(x, z, r.pts) < r.width / 2 + m;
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
// 5 cm, the flattest such), at most `lim` across; a main road's rows (jn null) also take the mean height and fall of the
// rows up to 6 m either side, its ends kept. A street keeps its drape where it meets or runs beside another (jn(x, z): how
// far off the nearest other carriageway is), so the two still lie on the same ground: fully on it, fading out over 10 m
// (not where it folds).
// Rows on a deck (ons) are left alone. -> the rows laid, for under().
export function flat(rows, S, prof, ons, jn, lim) {
  const u = prof.map((p) => p[0]), dy = prof.map((p) => p[1]), n = u.length, L = [];
  rows.forEach((R, k) => {
    let w = ons[k] || !R.inside ? 0 : 1;
    if (!w || n < 2) return;
    const y = R.v.map((p, q) => p[1] - dy[q]);
    let best = [0, y[0], 0];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const b = (y[j] - y[i]) / (u[j] - u[i] || 1), a = y[i] - b * u[i];
      let c = 0;
      for (let q = 0; q < n; q++) if (Math.abs(y[q] - a - b * u[q]) < 0.05) c++;
      if (c > best[0] || (c === best[0] && Math.abs(b) < Math.abs(best[2]))) best = [c, a, b];
    }
    let su = 0, sy = 0, c = 0, sxy = 0, sxx = 0;
    const on = y.map((v, q) => Math.abs(v - best[1] - best[2] * u[q]) < 0.05);
    for (let q = 0; q < n; q++) if (on[q]) { su += u[q]; sy += y[q]; c++; }
    su /= c; sy /= c;
    for (let q = 0; q < n; q++) if (on[q]) { sxy += (u[q] - su) * (y[q] - sy); sxx += (u[q] - su) ** 2; }
    const b0 = sxx > 1e-6 ? sxy / sxx : best[2], b = Math.max(-lim, Math.min(lim, b0));
    // (a row folded over a bank, a point 25 cm and more off the line through the rest, is laid flat whatever it meets there)
    if (jn && y.every((v, q) => Math.abs(v - sy - b0 * (u[q] - su)) < 0.25)) { const v = R.v, m = v[v.length >> 1]; w = Math.max(0, Math.min(1, Math.min(jn(v[0][0], v[0][2]), jn(m[0], m[2]), jn(v[n - 1][0], v[n - 1][2])) / 10)); }
    if (w) L[k] = [sy - b * su, b, w];
  });
  if (!jn) {   // along: the mean of the rows up to 6 m either side, as far as both sides reach (so the ends stay)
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
    R.v.forEach((p, q) => { p[1] += l[2] * (l[0] + l[1] * u[q] + dy[q] - p[1]); });
    return R.v;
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
// over them less their lift (the corners of the 5 m triangle under each point, every 2 m, by what is missing there).
// The tiles built already are built again where it moved. -> [x0, z0, x1, z1] of the corners moved, or null.
export function under(T, list, tiles = [], LEVELS, free) {
  const { H, nx, x0, z0, dx } = T;
  let b = null;
  for (const [rows, lift] of list) for (let k = 0; k + 1 < rows.length; k++) {
    const A = rows[k], B = rows[k + 1];
    if (A && B) for (let q = 0; q + 1 < A.length; q++) for (const [a, e, f] of [[A[q], A[q + 1], B[q]], [A[q + 1], B[q + 1], B[q]]]) {
      const m = Math.max(1, Math.ceil(Math.max(Math.hypot(e[0] - a[0], e[2] - a[2]), Math.hypot(f[0] - a[0], f[2] - a[2]), Math.hypot(f[0] - e[0], f[2] - e[2])) / 2));
      for (let i = 0; i <= m; i++) for (let j = 0; i + j <= m; j++) {
        const s = i / m, t = j / m, x = a[0] + (e[0] - a[0]) * s + (f[0] - a[0]) * t, z = a[2] + (e[2] - a[2]) * s + (f[2] - a[2]) * t;
        const fx = (x - x0) / dx, fz = (z - z0) / dx, I = Math.floor(fx), J = Math.floor(fz), U = fx - I, V = fz - J, o = J * nx + I;
        const C = U + V <= 1 ? [[o, 1 - U - V], [o + 1, U], [o + nx, V]] : [[o + nx + 1, U + V - 1], [o + nx, 1 - U], [o + 1, 1 - V]];
        const d = C.reduce((h, [c, w]) => h + w * H[c], 0) - (a[1] + (e[1] - a[1]) * s + (f[1] - a[1]) * t - lift + 0.01);
        if (!(d > 0)) continue;   // (NaN: off the grid)
        for (const [c] of C) H[c] -= d;
        b = b ? [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)] : [x, z, x, z];
      }
    }
  }
  if (b) for (const t of tiles) {
    const [p, q, r, s] = t.box;
    if (t.level < 0 || p > b[2] + 5 || r < b[0] - 5 || q > b[3] + 5 || s < b[1] - 5) continue;
    t.geo.forEach((g) => g.dispose());
    const g = T.gridGeometry(...t.at, LEVELS[t.level], 5);
    g.computeBoundingSphere(); free(g);
    t.geo = []; t.geo[t.level] = t.m.geometry = g;
  }
  return b;
}
