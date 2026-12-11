// Two faces in one plane flicker: the depth buffer cannot say which of them is in front. After a landmark is built,
// the face that was added first sinks 2.3 cm behind the one that lies over it. Nothing is added, removed or recoloured.
// (The later one could rise instead, but it would then cover the thin details that stand 1 or 2 cm off a wall.)
// Where a material shows both sides, the back of a ledge also fights with the wall it hangs on: it goes 3.5 cm into the wall.
// Of two whole walls back to back one goes 1.2 cm the way it looks: more would open a slit at its corner.
const STEP = 0.023, SAME = 0.004, LAYERS = 4;   // 2.3 cm: builders like to set a pane back by a round 2
const flat = (m) => !m.transparent && !m.polygonOffset && m.depthWrite;

export function apart(root) {
  const F = [], planes = new Map(), both = new Map();   // F: faces (runs of triangles that share corners in one plane), in drawing order
  let sunk = 0, at = [], space = 0, o0;   // space: faces are compared within meshes that stand at the same place
  const put = (map, f, s) => {
    const [x, y, z] = f.n, key = ((space * 130 + Math.floor(s * x * 50 + 60.31)) * 130 + Math.floor(s * y * 50 + 60.31)) * 130 + Math.floor(s * z * 50 + 60.31);
    const list = map.get(key);
    if (list) list.push(f); else map.set(key, [f]);
  };
  root?.updateMatrixWorld(true);
  root?.traverse((o) => {
    const { geometry: g, material: m } = o, p = g?.attributes?.position?.array;
    if (!o.isMesh || o.isInstancedMesh || g.isInstancedBufferGeometry || !(p instanceof Float32Array) || Array.isArray(m) || !flat(m)) return;
    const ix = g.index?.array, N = g.attributes.normal?.array, n = ix ? ix.length : p.length / 3;
    const mesh = { p, c: g.attributes.color, cut: /\bdiscard\b/.test(m.fragmentShader || ''), two: m.side === 2, more: Object.entries(g.attributes).filter(([k]) => !/^(position|normal|color)$/.test(k)).map(([, a]) => a) };
    if (!at.length || at.some((v, i) => v !== o.matrixWorld.elements[i])) { at = o.matrixWorld.elements; o0 = [p[0], p[1], p[2]]; space++; }
    let last = null;
    for (let t = 0; t + 2 < n; t += 3) {
      const a = ix ? ix[t] : t, b = ix ? ix[t + 1] : t + 1, c = ix ? ix[t + 2] : t + 2, A = a * 3, B = b * 3, D = c * 3;
      const ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], vx = p[D] - p[A], vy = p[D + 1] - p[A + 1], vz = p[D + 2] - p[A + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz);
      if (l < 0.004) { last = null; continue; }   // under 20 cm2
      nx /= l; ny /= l; nz /= l;
      // the written normal is exact, the one from 32 bit corners is not
      if (N && N[A] * nx + N[A + 1] * ny + N[A + 2] * nz > 0.9999) { nx = N[A]; ny = N[A + 1]; nz = N[A + 2]; }
      const d = nx * (p[A] - o0[0]) + ny * (p[A + 1] - o0[1]) + nz * (p[A + 2] - o0[2]);
      if (last && last.d - d < SAME && d - last.d < SAME && last.n[0] * nx + last.n[1] * ny + last.n[2] * nz > 0.99999 && last.v.some((q) => q === a || q === b || q === c)) { last.v.push(a, b, c); continue; }
      last = { i: F.length, mesh, v: [a, b, c], n: [nx, ny, nz], d, deep: 0, over: null, by: null };
      F.push(last);
      put(planes, last, 1);
      if (mesh.two) put(both, last, Math.abs(nx) > 0.5 ? Math.sign(nx) : Math.abs(ny) > 0.5 ? Math.sign(ny) : Math.sign(nz));
    }
  });
  for (const list of both.values()) sunk += backs(list);
  for (const list of planes.values()) {
    if (list.length < 2) continue;
    list.sort((a, b) => a.d - b.d);
    for (let i = 0, j; i < list.length; i = j) {
      for (j = i + 1; j < list.length && list[j].d - list[j - 1].d < SAME;) j++;
      if (j - i > 1) sunk += plane(list.slice(i, j));
    }
  }
  return sunk;
}

// f seen along an axis: its corners in two numbers, and its box
function drawn(f, x, y) {
  f.q = f.v.map((i) => [f.mesh.p[i * 3 + x], f.mesh.p[i * 3 + y]]);
  f.x0 = Math.min(...f.q.map((q) => q[0])); f.x1 = Math.max(...f.q.map((q) => q[0]));
  f.y0 = Math.min(...f.q.map((q) => q[1])); f.y1 = Math.max(...f.q.map((q) => q[1]));
}

// back to back in one plane: a narrow face goes the way it looks, into what the larger one belongs to
function backs(list) {
  if (list.length < 2) return 0;
  const a = list[0].n, dot = (f) => a[0] * f.n[0] + a[1] * f.n[1] + a[2] * f.n[2] < 0 ? -1 : 1;
  const up = Math.abs(a[1]) > 0.7, x = up || Math.abs(a[2]) > Math.abs(a[0]) ? 0 : 2, y = up ? 2 : 1, size = (f) => (f.x1 - f.x0) * (f.y1 - f.y0), moved = new Map();
  for (const f of list) drawn(f, x, y);
  const [A, B] = [1, -1].map((s) => list.filter((f) => dot(f) === s));
  for (const f of A) for (const g of B) {
    if (Math.abs(f.d + g.d) > SAME || f.x0 > g.x1 - 0.01 || g.x0 > f.x1 - 0.01 || f.y0 > g.y1 - 0.01 || g.y0 > f.y1 - 0.01 || moved.has(f) || moved.has(g) || !fights(f, g)) continue;
    const s = size(f) < size(g) ? f : g;
    moved.set(s, Math.min(s.x1 - s.x0, s.y1 - s.y0) < 0.6 ? 0.035 : 0.012);
  }
  for (const [f, by] of moved) for (const i of new Set(f.v)) for (let k = 0; k < 3; k++) f.mesh.p[i * 3 + k] += f.n[k] * by;
  return moved.size;
}

// the faces of one plane: which lies over which, then the lower ones sink
function plane(S) {
  const n = S[0].n, up = Math.abs(n[1]) > 0.7, x = up || Math.abs(n[2]) > Math.abs(n[0]) ? 0 : 2, y = up ? 2 : 1;   // seen along its axis
  for (const f of S) { f.over = []; f.by = []; drawn(f, x, y); }
  S.sort((a, b) => a.x0 - b.x0);
  const met = new Set();
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length && S[j].x0 < S[i].x1 - 0.01; j++) {
    const a = S[i], b = S[j];
    if (a.y0 > b.y1 - 0.01 || b.y0 > a.y1 - 0.01 || !fights(a, b)) continue;
    const [first, later] = a.i < b.i ? [a, b] : [b, a];
    const inside = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)) > (later.x1 - later.x0) * (later.y1 - later.y0) / 2;
    (inside ? first.over : first.by).push(later); met.add(first);
  }
  // From the last one back: behind all that lies on it. Where two only meet at a corner any other depth will do, or the
  // sides of a long parapet would go down like a staircase.
  const L = [...met].sort((a, b) => b.i - a.i);
  for (const f of L) {
    f.deep = Math.max(0, ...f.over.map((o) => o.deep + 1));
    while (f.deep < LAYERS && f.by.some((o) => o.deep === f.deep)) f.deep++;
    f.deep = Math.min(f.deep, LAYERS);
  }
  for (const f of L) if (f.deep) for (const i of new Set(f.v)) for (let k = 0; k < 3; k++) f.mesh.p[i * 3 + k] -= f.n[k] * f.deep * STEP;
  return L.filter((f) => f.deep).length;
}

function fights(a, b) {
  for (let i = 0; i < a.q.length; i += 3) for (let j = 0; j < b.q.length; j += 3) {
    const P = a.q.slice(i, i + 3), Q = b.q.slice(j, j + 3);
    if (!clear(P, Q) && !clear(Q, P) && !alike(a, i, P, b, j, Q)) return true;
  }
  return false;
}

// some edge of triangle P has all of Q on its other side (1 cm of overlap does not count)
function clear(P, Q) {
  const s = Math.sign((P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[1][1] - P[0][1]) * (P[2][0] - P[0][0]));
  for (let i = 0; i < 3; i++) {
    const a = P[i], b = P[(i + 1) % 3], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) * 0.01;
    if (Q.every((q) => s * (dx * (q[1] - a[1]) - dy * (q[0] - a[0])) < l)) return true;
  }
  return false;
}

// Nobody sees two faces of one look trade places. The squares of cut-out letters overlap and differ in their place on
// the letter sheet only: in such a mesh just the numbers that hold for a whole face count.
function alike(a, i, P, b, j, Q) {
  const A = a.mesh;
  if (A !== b.mesh) return false;
  // a point in both triangles' middles, and the corners' shares of it
  const m = [0, 1].map((k) => (Math.max(Math.min(P[0][k], P[1][k], P[2][k]), Math.min(Q[0][k], Q[1][k], Q[2][k])) + Math.min(Math.max(P[0][k], P[1][k], P[2][k]), Math.max(Q[0][k], Q[1][k], Q[2][k]))) / 2);
  const wa = shares(P, m), wb = shares(Q, m);
  const off = (t, tol, kinds) => {
    const h = t.array, s = t.itemSize;
    for (let k = 0; k < s; k++) {
      if (kinds && !(even(h, s, k, a.v, i) && even(h, s, k, b.v, j))) continue;
      let d = 0;
      for (let e = 0; e < 3; e++) d += wa[e] * h[a.v[i + e] * s + k] - wb[e] * h[b.v[j + e] * s + k];
      if (Math.abs(d) > tol) return true;
    }
    return false;
  };
  if (A.c && off(A.c, 0.008 * (A.c.normalized ? 255 : 1))) return false;
  return !A.more.some((t) => off(t, 0.01, A.cut));
}

const even = (h, s, k, v, i) => h[v[i] * s + k] === h[v[i + 1] * s + k] && h[v[i] * s + k] === h[v[i + 2] * s + k];

function shares([p, q, r], m) {
  const w = (q[1] - r[1]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[1] - r[1]);
  const s = ((q[1] - r[1]) * (m[0] - r[0]) + (r[0] - q[0]) * (m[1] - r[1])) / w, t = ((r[1] - p[1]) * (m[0] - r[0]) + (p[0] - r[0]) * (m[1] - r[1])) / w;
  return [s, t, 1 - s - t];
}
