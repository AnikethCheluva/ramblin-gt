// The fine ground of the Historic Fourth Ward Park as triangles. The data holds only points and, for each triangle, what it is
// made of (a byte, 255: outside); the triangles are made here, and by the tool that wrote the data, with the same arithmetic.

// Delaunay triangles of the points (x, y: whole numbers, all different), three corners each, in the order they were made.
// Points that follow each other should lie close together.
export function delaunay(x, y) {
  const n = x.length, X = Float64Array.from([...x, -4e6, 4e6, 0]), Y = Float64Array.from([...y, -4e6, -4e6, 6e6]);
  const T = new Int32Array(6 * n + 9), N = new Int32Array(6 * n + 9).fill(-1), stack = [];   // corners; the half edge across from i -> next(i)
  const nx = (e) => (e % 3 === 2 ? e - 2 : e + 1), pv = (e) => (e % 3 === 0 ? e + 2 : e - 1);
  const side = (a, b, p) => (X[b] - X[a]) * (Y[p] - Y[a]) - (Y[b] - Y[a]) * (X[p] - X[a]);
  const link = (a, b) => { N[a] = b; if (b >= 0) N[b] = a; };
  T.set([n, n + 1, n + 2]);
  let m = 1, at = 0;
  for (let p = 0; p < n; p++) {
    for (let k = 0, i = 0; k < 3 && i < 4 * n + 9; i++) {   // walk to the triangle p lies in
      const e = at * 3 + k;
      if (side(T[e], T[nx(e)], p) < 0) { at = (N[e] / 3) | 0; k = 0; } else k++;
    }
    const [a, b, c] = [T[at * 3], T[at * 3 + 1], T[at * 3 + 2]], [na, nb, nc] = [N[at * 3], N[at * 3 + 1], N[at * 3 + 2]], t0 = at * 3, t1 = m++ * 3, t2 = m++ * 3;
    T.set([a, b, p], t0); T.set([b, c, p], t1); T.set([c, a, p], t2);
    link(t0, na); link(t1, nb); link(t2, nc);
    link(t0 + 1, t1 + 2); link(t1 + 1, t2 + 2); link(t2 + 1, t0 + 2);
    stack.push(t0, t1, t2);
    while (stack.length) {   // e: an edge of a triangle of p, p opposite. Turn it when the corner behind it lies in their circle
      const e = stack.pop(), f = N[e];
      if (f < 0) continue;
      const u = T[e], v = T[nx(e)], q = T[pv(f)], ax = X[u] - X[q], ay = Y[u] - Y[q], bx = X[v] - X[q], by = Y[v] - Y[q], cx = X[p] - X[q], cy = Y[p] - Y[q];
      if ((ax * ax + ay * ay) * (bx * cy - by * cx) - (bx * bx + by * by) * (ax * cy - ay * cx) + (cx * cx + cy * cy) * (ax * by - ay * bx) <= 0) continue;
      const en = N[nx(e)], fn = N[nx(f)];   // behind v-p and u-q
      T[nx(e)] = q; T[nx(f)] = p;           // u q p and v p q
      link(e, fn); link(f, en); link(nx(e), nx(f));
      stack.push(e, pv(f));
    }
  }
  return T.subarray(0, m * 3);
}

// d: one of the records of fourth_ward_data.js -> { P: x y z of every point, N: normals, T: [kind, corners][], grid: [node, height][] }
export function unpack(d) {
  const s = atob(d.b), B = Uint8Array.from(s, (c) => c.charCodeAt(0));
  let o = 0;
  const take = (n) => { const a = new Int32Array(n); let v = 0; for (let i = 0; i < n; i++) { const z = B[o + i] | (B[o + n + i] << 8) | (B[o + 2 * n + i] << 16); a[i] = v += (z >>> 1) ^ -(z & 1); } o += 3 * n; return a; };
  const x = take(d.n), z = take(d.n), y = take(d.n), gi = take(d.g), gy = take(d.g), T = delaunay(x, z), kinds = B.subarray(o);
  const P = new Float32Array(d.n * 3), N = new Float32Array(d.n * 3), by = d.kinds.map((k) => [k, []]);
  for (let i = 0; i < d.n; i++) { P[i * 3] = d.x0 + x[i] / 100; P[i * 3 + 1] = y[i] / 50; P[i * 3 + 2] = d.z0 + z[i] / 100; }
  for (let t = 0; t * 3 < T.length; t++) {
    if (kinds[t] === 255) continue;
    const a = T[t * 3], b = T[t * 3 + 2], c = T[t * 3 + 1];   // z runs south: turned round, so that they face up
    by[kinds[t]][1].push(a, b, c);
    const e = [[a, b], [b, c], [c, a]].map(([p, q]) => [0, 1, 2].map((k) => P[q * 3 + k] - P[p * 3 + k])), L = e.map((v) => v[0] ** 2 + v[1] ** 2 + v[2] ** 2), [u, v] = e;
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    [a, b, c].forEach((p, i) => { for (let k = 0; k < 3; k++) N[p * 3 + k] += n[k] / (L[i] * L[(i + 2) % 3]); });   // weighted by the corner, so that thin triangles do not tip it
  }
  for (let i = 0; i < d.n; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) N[i * 3 + k] /= l; }
  return { P, N, T: by, grid: Array.from(gi, (i, k) => [i, gy[k] / 50]) };
}
