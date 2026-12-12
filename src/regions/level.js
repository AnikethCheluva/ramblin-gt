// The Connector's ground round the Piedmont Ave deck, for ground.js (its campus run; why there). Kept out of the boot
// bundle: ground.js loads it when it runs.
export function levelArea(T, roads, nearArea, distToLine, NEVER_LIFT, RANK) {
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
