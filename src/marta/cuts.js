// The ground under MARTA's tracks in the open (src/marta/open.js draws floor, walls and what lies behind them); src/core/data.js
// calls gradeCuts when the terrain is loaded, so this file is in the boot chunk. The 5 m grid cannot hold a wall, and
// the DEM has V-shaped ditches there with their flanks over the tracks. p: x, z, floor, ... along the westbound track between s[0] and
// s[1]; b: the sides, metres to its right. Every grid vertex whose triangles touch the floor goes down to it; those of the next
// triangles out go to the rim [left, right] at both ends, so a flat strip 2 * spread() wide behind each wall covers all that the
// grid bends down and meets level ground. ends: how far beyond the two mouths hollows are filled up to the rim.
// Without `rim` the natural banks stay.
export const CUTS = {
  washington: { s: [3148, 3222], b: [-7.6, 2.6], p: [980.2, 2643.1, 30.45, 960, 2625.3, 30.4, 940.7, 2609.3, 30.35, 923.7, 2595.3, 30.3] },
  pryor: { s: [3414.5, 3489.5], b: [-13, 10.6], rim: [[34.95, 35.35], [35, 35.65]], ends: [16, 24], p: [767.3, 2483.2, 26.8, 762.2, 2479.2, 26.8, 734.3, 2454.9, 26.8, 712, 2432.6, 27] },
  gulch: { s: [3817.5, 3946.5], b: [-13, 2], rim: [[32.8, 31.25], [30.2, 30.1]], ends: [9, 9], p: [451.2, 2235, 27.2, 416.2, 2210.9, 27.1, 379.9, 2186, 26.4, 344.9, 2161.9, 25.2] },
  vine: { s: [5045.5, 5161.5], b: [-15.2, 3.6], p: [-723.1, 2001, 13.7, -748.5, 2002.5, 13.6, -787.5, 2004.7, 13.5, -838.8, 2008.2, 13.5] },
};
// How far (m) a grid vertex's triangles reach in the direction (ax, az): they form a hexagon, the cells are split from x to z.
const spread = (ax, az, dx = 5) => dx * Math.max(Math.abs(ax), Math.abs(az), Math.abs(ax - az));
// [along, across] a cut at its end e (0 | 1): 2 * spread, what the grid bends around its floor
export const brim = ({ p }, e) => { const i = e ? p.length - 6 : 0, x = p[i + 3] - p[i], z = p[i + 4] - p[i + 1], l = Math.hypot(x, z); return [2 * spread(x / l, z / l), 2 * spread(-z / l, x / l)]; };
function grade({ p, b: [b0, b1], rim, ends = [0, 0] }, H, nx, x0, z0, dx) {
  const P = [], R = 45; let total = 0;
  for (let i = 0; i + 5 < p.length; i += 3) {
    const [ax, az, ya, bx, bz, yb] = p.slice(i, i + 6), L = Math.hypot(bx - ax, bz - az);
    P.push({ ax, az, ya, yb, L, ux: (bx - ax) / L, uz: (bz - az) / L, at: total }); total += L;
  }
  const xs = p.filter((_, i) => i % 3 === 0), zs = p.filter((_, i) => i % 3 === 1), low = new Map(), edge = new Map();
  for (let j = Math.floor((Math.min(...zs) - R - z0) / dx); j <= (Math.max(...zs) + R - z0) / dx; j++) for (let i = Math.floor((Math.min(...xs) - R - x0) / dx); i <= (Math.max(...xs) + R - x0) / dx; i++) {
    const x = x0 + i * dx, z = z0 + j * dx, k = j * nx + i;
    let best = Infinity;
    if (i < 0 || j < 0 || i >= nx || !(k < H.length)) continue;
    for (const q of P) {
      const px = x - q.ax, pz = z - q.az, t = px * q.ux + pz * q.uz, b = pz * q.ux - px * q.uz;
      // is the hexagon round the vertex, n times as large, clear of the floor? (no axis separates them)
      const touch = (n) => [[q.ux, q.uz], [-q.uz, q.ux], [1, 0], [0, 1], [1, 1]].every(([a, c]) => Math.abs((t - q.L / 2) * (q.ux * a + q.uz * c) + (b - (b0 + b1) / 2) * (q.ux * c - q.uz * a))
        < q.L / 2 * Math.abs(q.ux * a + q.uz * c) + (b1 - b0) / 2 * Math.abs(q.ux * c - q.uz * a) + n * spread(a, c, dx));
      if (touch(1)) low.set(k, Math.min(low.get(k) ?? Infinity, q.ya + (q.yb - q.ya) * Math.min(1, Math.max(0, t / q.L))));
      const off = Math.max(0, -t, t - q.L), T = q.at + t, over = Math.max(-T, T - total);   // over: beyond a mouth
      if (!rim || off >= best || !(touch(2) || (over > 0 && over < ends[T < 0 ? 0 : 1] && b > b0 && b < b1))) continue;
      best = off;
      const f = Math.min(1, Math.max(0, T / total)), l = rim[0][0] + (rim[1][0] - rim[0][0]) * f, r = rim[0][1] + (rim[1][1] - rim[0][1]) * f;
      edge.set(k, [l + (r - l) * Math.min(1, Math.max(0, (b - b0) / (b1 - b0))), over > 0]);
    }
  }
  for (const [k, [y, raise]] of edge) if (!low.has(k)) H[k] = raise ? Math.max(H[k], y) : y;
  for (const [k, y] of low) H[k] = Math.min(H[k], y);
}
export const gradeCuts = (...grid) => { for (const c of Object.values(CUTS)) grade(c, ...grid); };

// The strips behind the north walls cover drives, parking aisles and paths of two lots: such a way ends where a strip begins
// (its ribbon would stand out of it in pieces). r: a road of the world; returns what is left of it, in as many pieces as it takes.
const BOX = [Infinity, Infinity, -Infinity, -Infinity];   // round all the strips
const STRIPS = Object.values(CUTS).filter((c) => c.rim).map((c) => {
  const { p, b: [, b1] } = c, n = p.length, l = Math.hypot(p[n - 3] - p[0], p[n - 2] - p[1]), ux = (p[n - 3] - p[0]) / l, uz = (p[n - 2] - p[1]) / l, [a, w] = brim(c, 0);
  for (const t of [-a, l + a]) for (const b of [0, b1 + w + 1]) { const x = p[0] + ux * t - uz * b, z = p[1] + uz * t + ux * b; BOX[0] = Math.min(BOX[0], x); BOX[1] = Math.min(BOX[1], z); BOX[2] = Math.max(BOX[2], x); BOX[3] = Math.max(BOX[3], z); }
  return (x, z) => { const px = x - p[0], pz = z - p[1], t = px * ux + pz * uz, b = pz * ux - px * uz; return t > -a && t < l + a && b > 0 && b < b1 + w + 1; };
});
export function besideCuts(r) {
  const p = r.pts, on = (x, z) => STRIPS.some((f) => f(x, z));
  if (r.tunnel || r.bridge || !/^(service|footway|path|steps|cycleway|pedestrian)$/.test(r.kind) || !p.some((v, i) => !(i & 1) && v > 250 && v < 900 && p[i + 1] > 2050 && p[i + 1] < 2600)) return [r];
  const out = []; let run = [], cut = false;
  const end = () => { if (run.length > 4 && Math.hypot(run.at(-2) - run[0], run.at(-1) - run[1]) > 3) out.push({ ...r, pts: new Float32Array(run) }); run = []; };
  for (let i = 0; i + 1 < p.length; i += 2) {
    const last = i + 3 >= p.length, dx = last ? 0 : p[i + 2] - p[i], dz = last ? 0 : p[i + 3] - p[i + 1], n = Math.max(1, Math.ceil(Math.hypot(dx, dz)));
    if (Math.max(p[i], p[i] + dx) < BOX[0] || Math.min(p[i], p[i] + dx) > BOX[2] || Math.max(p[i + 1], p[i + 1] + dz) < BOX[1] || Math.min(p[i + 1], p[i + 1] + dz) > BOX[3]) { run.push(p[i], p[i + 1]); continue; }   // (far from them: only its first point stays)
    for (let k = 0; k < n; k++) {   // every metre; kept are the way's own points and the ends of each piece
      const x = p[i] + dx * k / n, z = p[i + 1] + dz * k / n;
      if (on(x, z)) { cut = true; end(); } else if (!k || !run.length || on(p[i] + dx * (k + 1) / n, p[i + 1] + dz * (k + 1) / n)) run.push(x, z);
    }
  }
  if (!cut) return [r];
  end();
  return out;
}
