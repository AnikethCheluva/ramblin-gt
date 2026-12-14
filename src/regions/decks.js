// Downtown west of Ted Turner Drive walks on decks: streets and plazas 8 to 25 m over the railway gulch, the convention
// centre's service level and the Connector. The terrain grid is bare earth, so it has the ground under them. Here are the
// decks: their outlines and walking heights as surveyed (USGS lidar of 2018/19; data.decks from tools/bake.py), and the
// region's terrain as you walk it, `upper`: a deck where there is one, else the bare earth. Everything the region builds
// stands on `upper`; only streets and tracks that run under a deck (road.low) ask for `low`.
// Where a deck comes down to the ground its height runs into the ground's, so there is no step.
import * as THREE from 'three';
import { done } from '../core/breathe.js';

const SLAB = 1.3;      // m from the walking surface to the underside (slab and girders, estimated from photographs)
const CLEAR = 2.1;     // less room than this under a slab is solid: an abutment
const CS = 5;          // the terrain's grid
const RAIL = 1.07, WALL = 0.25;
const HEX = { deck: '#BDB7AA', under: '#8E8A82', side: '#B3AEA2', cream: '#CBC5B8', steel: '#8D8F90' };

const GATE_2 = [-226.8, 2024.6];   // Mercedes-Benz Stadium: where the way to its Gate 2 leaves the plaza
// The lidar's outline goes in steps of its 2 m cells. The lid over the Connector at Courtland St ends in straight walls
// (aerial): the corners beside these lines [x0, z0, x1, z1] go.
const STRAIGHT = [[1152.6, 1124, 1208, 1086.6], [1250, 1163.4, 1238.1, 1173.5], [1238.1, 1173.5, 1254, 1194.6]];
const stray = (x, z) => STRAIGHT.some(([ax, az, bx, bz]) => {
  const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), t = ((x - ax) * dx + (z - az) * dz) / l;
  return t > 0.5 && t < l - 0.5 && Math.abs((x - ax) * dz - (z - az) * dx) / l < 8;
});

// seam: the first run's decks (ctx.ground.decks): where one of its area decks goes on past the grid's east edge, the edge
// takes its height, 0.2 m down: that deck starts 3.5 m inside the grid (ground.js, AREA_DECKS) and lies over it there.
export const makeDecks = (...a) => done(deckSteps(...a));
export function* deckSteps({ rings, kinds, x0, z0, rows, h }, T, seam = []) {   // the same, a row of cells at a time (breathe.js)
  for (let n = 0; n < rings.length; n++) {
    if (!(n & 7)) yield;
    const R = rings[n], keep = [];
    for (let i = 0; i < R.length; i += 2) if (!stray(R[i], R[i + 1])) keep.push(i);
    if (keep.length * 2 === R.length) continue;
    rings[n] = new Float32Array(keep.flatMap((i) => [R[i], R[i + 1]]));
    kinds[n] = keep.map((i) => kinds[n][i / 2]).join('');
  }
  // heights on the grid, a cell or two past the edges too; NaN further off
  const low = T.heightAt;
  let nx = 0, nz = 0;
  for (const [i, j, n] of rows) { nx = Math.max(nx, i + n); nz = Math.max(nz, j + 1); }
  const XE = x0 + (nx - 1) * CS, ZE = z0 + (nz - 1) * CS;   // the grid's last lines: the region's edge
  // Where OSM maps the same deck as an outline (the Piedmont Ave deck, an area deck of the first run's that goes on past the
  // edge), the lidar's 2 m steps beside it go onto that outline: corners within 3.5 m of it move to its nearest point.
  const outline = [];
  for (const d of seam) if (d.area && d.ring) for (let i = 0, R = d.ring, n = R.length; i < n; i += 2) {
    const e = [R[i], R[i + 1], R[(i + 2) % n], R[(i + 3) % n]];
    if (!(Math.abs(e[0] - e[2]) < 0.01 && e[0] > XE - 3.6)) outline.push(e);   // (not where it is cut, 3.5 m inside the edge)
  }
  // (asked only within 8 m: the edges by 16 m cells, each in those it comes within 8 m of, in their order)
  const og = new Map(), oc = (i, j) => i * 100003 + j;
  for (const e of outline) for (let i = Math.floor((Math.min(e[0], e[2]) - 8) / 16); i <= Math.floor((Math.max(e[0], e[2]) + 8) / 16); i++) for (let j = Math.floor((Math.min(e[1], e[3]) - 8) / 16); j <= Math.floor((Math.max(e[1], e[3]) + 8) / 16); j++) { const l = og.get(oc(i, j)); if (l) l.push(e); else og.set(oc(i, j), [e]); }
  const onOutline = (x, z) => {   // [distance, nearest point] to the outline, if under 8 m
    let b = [Infinity, x, z];
    for (const [ax, az, bx, bz] of og.get(oc(Math.floor(x / 16), Math.floor(z / 16))) || []) {
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z);
      if (d < b[0]) b = [d, px, pz];
    }
    return b;
  };
  yield;
  if (outline.length) for (const R of rings) for (let i = 0; i < R.length; i += 2) {
    const [d, px, pz] = onOutline(R[i], R[i + 1]);
    if (d < 3.5) { R[i] = px; R[i + 1] = pz; }
  }
  const inRing = (r, x, z) => {
    let s = false;
    for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) s = !s;
    return s;
  };
  const U = new Float32Array(nx * nz).fill(NaN), cell = new Int32Array(nx * nz).fill(-1);   // cell: -1 no deck, -2 all of it, else its place in `pieces`
  yield;
  let q = 0;
  for (const [i, j, n] of rows) for (let k = 0; k < n; k++) {
    const x = x0 + (i + k) * CS, z = z0 + j * CS, g = low(x, z), d = h[q++] / 20 - g;
    U[j * nx + i + k] = g + d * Math.max(0, Math.min(1, (d - 0.6) / 0.7));
  }
  // where an edge was straightened the lidar may already see the road below: the deck goes on at its neighbours' height
  // (by an outline, only inside the deck's own: outside it the road at the tunnel's mouth keeps its height)
  for (let j = 1; j < nz - 1; j++) {
    yield;
    for (let i = 1; i < nx - 1; i++) {
      const k = j * nx + i, x = x0 + i * CS, z = z0 + j * CS, up = (q) => U[q] - low(x0 + (q % nx) * CS, z0 + Math.floor(q / nx) * CS) > 4;
      if (!(stray(x, z) || (outline.length && onOutline(x, z)[0] < 8 && rings.some((R) => inRing(R, x, z)))) || up(k)) continue;
      const near = [-nx - 1, -nx, 1 - nx, -1, 1, nx - 1, nx, nx + 1].filter((o) => up(k + o)).map((o) => U[k + o]);
      if (near.length) U[k] = Math.max(...near);
    }
  }
  for (const d of seam) if (d.area && d.ring && d.heightAt) for (let j = 0; j < nz; j++) {
    const k = j * nx + nx - 1, z = z0 + j * CS, y = d.heightAt(XE, z);
    if (inRing(d.ring, XE + 0.5, z) && Math.abs(y - U[k]) < 1) U[k] = y - 0.2;
  }
  // The deck's surface at (x, z), run on a little past its edges.
  function deckAt(x, z) {
    const fx = (x - x0) / CS, fz = (z - z0) / CS, i = Math.min(Math.floor(fx), nx - 2), j = Math.min(Math.floor(fz), nz - 2);
    if (!(fx >= 0 && fz >= 0 && fx <= nx - 1 && fz <= nz - 1)) return NaN;   // (on the grid's last line too: the deck runs to the region's edge)
    const u = fx - i, v = fz - j, k = j * nx + i, b = U[k + 1], c = U[k + nx];
    if (u + v <= 1) { const a = U[k]; return a + (b - a) * u + (c - a) * v; }
    const d = U[k + nx + 1];
    return d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  const over = (x, z) => { const y = deckAt(x, z); return y === y ? y : low(x, z); };

  // Cells the outlines cross: what each of the cell's two triangles has of the deck, as a flat ring.
  const pieces = [], half = (p, a, b, c) => {   // keep a x + b z + c >= 0
    const o = [];
    for (let i = 0, n = p.length; i < n; i += 2) {
      const x = p[i], z = p[i + 1], X = p[(i + 2) % n], Z = p[(i + 3) % n], d = a * x + b * z + c, e = a * X + b * Z + c;
      if (d >= 0) o.push(x, z);
      if ((d > 0 && e < 0) || (d < 0 && e > 0)) { const t = d / (d - e); o.push(x + (X - x) * t, z + (Z - z) * t); }
    }
    return o;
  };
  // without double points and without the walks out and back along a cut that a hollow outline leaves: they upset the triangles
  const trim = (p) => {
    const r = p.slice();
    for (let i = 0; i < r.length && r.length >= 6;) {
      const n = r.length, a = (i + n - 2) % n, b = (i + 2) % n, ux = r[i] - r[a], uz = r[i + 1] - r[a + 1], vx = r[b] - r[i], vz = r[b + 1] - r[i + 1], l = Math.hypot(ux, uz), m = Math.hypot(vx, vz);
      if (l < 1e-4 || m < 1e-4 || (Math.abs(ux * vz - uz * vx) < 1e-4 * l * m && ux * vx + uz * vz < 0)) { r.splice(i, 2); i = Math.max(0, i - 2); } else i += 2;
    }
    return r;
  };
  for (const R of rings) {
    const cross = new Set(), n = R.length;
    let a0 = Infinity, b0 = Infinity, a1 = -Infinity, b1 = -Infinity;
    for (let i = 0; i < n; i += 2) {
      const ax = R[i], az = R[i + 1], bx = R[(i + 2) % n], bz = R[(i + 3) % n], m = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25) || 1;
      a0 = Math.min(a0, ax); a1 = Math.max(a1, ax); b0 = Math.min(b0, az); b1 = Math.max(b1, az);
      for (let k = 0; k <= m; k++) cross.add(Math.floor((az + ((bz - az) * k) / m - z0) / CS) * nx + Math.floor((ax + ((bx - ax) * k) / m - x0) / CS));
    }
    for (let j = Math.max(0, Math.floor((b0 - z0) / CS)); j < Math.min(nz - 1, (b1 - z0) / CS); j++) {
      yield;
      const X = x0, Z = z0 + j * CS, zc = Z + CS / 2, xs = [];
      for (let a = 0, b = n - 2; a < n; b = a, a += 2) if ((R[a + 1] > zc) !== (R[b + 1] > zc)) xs.push(((R[b] - R[a]) * (zc - R[a + 1])) / (R[b + 1] - R[a + 1]) + R[a]);
      const inRow = (x) => { let s = false; for (const c of xs) if (x < c) s = !s; return s; };   // inRing(R, x, zc), the row's crossings found once
      let strip = null;   // the outline between this row's two lines
      for (let i = Math.max(0, Math.floor((a0 - x0) / CS)); i < Math.min(nx - 1, (a1 - x0) / CS); i++) {
        const c = j * nx + i, x = X + i * CS;
        if (!cross.has(c)) { if (inRow(x + CS / 2)) cell[c] = -2; continue; }
        strip ??= half(half(R, 0, 1, -Z), 0, -1, Z + CS);
        const box = half(half(strip, 1, 0, -x), -1, 0, x + CS), s = x + Z + CS;   // the diagonal: x + z = s
        const two = [half(box, -1, -1, s), half(box, 1, 1, -s)].map(trim);
        if (two[0].length < 6 && two[1].length < 6) continue;
        if (cell[c] < 0) { cell[c] = pieces.length; pieces.push([]); }
        pieces[cell[c]].push(...two.filter((r) => r.length >= 6));
      }
    }
  }
  const on = (x, z) => {
    const i = Math.floor((x - x0) / CS), j = Math.floor((z - z0) / CS);
    if (i < 0 || j < 0 || i >= nx || j >= nz) return false;
    const c = cell[j * nx + i];
    return c === -2 || (c >= 0 && pieces[c].some((r) => inRing(r, x, z) || inRing(r, x + 1e-3, z + 1e-3)));   // (no crack between two pieces)
  };
  const heightAt = (x, z) => (on(x, z) ? over(x, z) : low(x, z));
  const upper = { ...T, heightAt, normalAt: (x, z, out) => T.normalAt(x, z, out, heightAt), ringStats: (r) => T.ringStats(r, heightAt) };

  // Every triangle of the decks: f(ax, az, bx, bz, cx, cz), counter-clockwise seen from above.
  function* triangles() {
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const c = cell[j * nx + i], x = x0 + i * CS, z = z0 + j * CS, X = x + CS, Z = z + CS;
      if (c === -1) continue;
      if (c === -2) { yield [x, z, x, Z, X, z]; yield [X, z, x, Z, X, Z]; continue; }
      for (const r of pieces[c]) {
        const p = [];
        for (let k = 0; k < r.length; k += 2) p.push(new THREE.Vector2(r[k], r[k + 1]));
        for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(p, [])) {
          const A = p[a], B = p[b], D = p[d], s = (B.x - A.x) * (D.y - A.y) - (B.y - A.y) * (D.x - A.x);
          if (Math.abs(s) > 1e-4) yield s < 0 ? [A.x, A.y, B.x, B.y, D.x, D.y] : [A.x, A.y, D.x, D.y, B.x, B.y];
        }
      }
    }
  }

  // The walking surface, to be drawn like the ground.
  async function topGeometry({ due, rest }) {
    const at = new Map(), pos = [], nor = [], idx = [], N = new THREE.Vector3();
    const vert = (x, z) => {
      const k = Math.round(x * 100) * 4e6 + Math.round(z * 100);
      let v = at.get(k);
      if (v === undefined) { at.set(k, (v = pos.length / 3)); pos.push(x, over(x, z), z); T.normalAt(x, z, N, over); nor.push(N.x, N.y, N.z); }
      return v;
    };
    for (const [a, b, c, d, e, f] of triangles()) { if (due()) await rest(); idx.push(vert(a, b), vert(c, d), vert(e, f)); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  }

  let lane = () => false;   // (ax, az, bx, bz, y0, y1): a motorway lane passes that line (modules/highway.js)

  // What carries them: undersides, edges, parapets, columns, abutments. vert(x, y, z, u, v, hw, code, colour) adds a corner
  // to ground.js's deck mesh and returns its number, tri(a, b, c) a triangle. bents: [x, z, ux, uz, half width] across streets;
  // clear(x, z): no street or track there. crosses(x, z, ux, uz, d): a street or its sidewalk runs on
  // across an edge of that direction and height, to the ground or a bridge. rail: the see-through railing's code. roofs: the
  // rings and tops of parking decks one drives onto from a deck; they get an edge wherever no deck goes on at their height.
  async function build({ vert, tri, collide, lin, bents, clear, crosses, rail, roofs = [], due, rest }) {
    const C = Object.fromEntries(Object.entries(HEX).map(([k, v]) => [k, lin(v)]));
    const quad = (a, b, c, d) => { tri(a, b, c); tri(c, b, d); tri(a, c, b); tri(c, d, b); };   // seen from both sides
    const face = (ax, az, bx, bz, la, lb, ha, hb, col) => quad(vert(ax, ha, az, 0, 0, 0, 0, col), vert(ax, la, az, 0, 0, 0, 0, col), vert(bx, hb, bz, 0, 0, 0, 0, col), vert(bx, lb, bz, 0, 0, 0, 0, col));
    const room = (x, z) => over(x, z) - SLAB - low(x, z), thin = (ax, az, bx, bz, w) => { const l = Math.hypot(bx - ax, bz - az) || 1, X = (-(bz - az) / l) * w, Z = ((bx - ax) / l) * w; return new Float32Array([ax, az, bx, bz, bx + X, bz + Z, ax + X, az + Z]); };
    // undersides, where one can stand under them, and the abutments where that ends
    const seen = new Map(), below = (x, z) => { const k = Math.round(x * 100) * 4e6 + Math.round(z * 100); let v = seen.get(k); if (v === undefined) seen.set(k, (v = vert(x, over(x, z) - SLAB, z, 0, 0, 0, 0, C.under))); return v; };
    for (const t of triangles()) {
      if (due()) await rest();
      const r = [room(t[0], t[1]) - CLEAR, room(t[2], t[3]) - CLEAR, room(t[4], t[5]) - CLEAR];
      if (Math.max(...r) <= 0) continue;
      tri(below(t[0], t[1]), below(t[4], t[5]), below(t[2], t[3]));
      if (Math.min(...r) > 0) continue;
      const p = [];
      for (let k = 0; k < 3; k++) { const n = (k + 1) % 3; if (r[k] > 0 !== r[n] > 0) { const f = r[k] / (r[k] - r[n]); p.push(t[k * 2] + (t[n * 2] - t[k * 2]) * f, t[k * 2 + 1] + (t[n * 2 + 1] - t[k * 2 + 1]) * f); } }
      if (p.length < 4 || Math.hypot(p[2] - p[0], p[3] - p[1]) < 0.05) continue;
      const [ax, az, bx, bz] = p, ya = over(ax, az) - SLAB, yb = over(bx, bz) - SLAB;
      if (lane(ax, az, bx, bz, Math.min(low(ax, az), low(bx, bz)) - 2, Math.max(ya, yb))) continue;   // the Connector runs on under the region's edge
      face(ax, az, bx, bz, low(ax, az) - 0.3, low(bx, bz) - 0.3, ya, yb, C.side);
      collide.addPolygon(thin(ax, az, bx, bz, 0.3), { top: Math.min(ya, yb), bottom: Math.min(low(ax, az), low(bx, bz)) - 0.5, id: 'ground:abutment', walkable: false });
    }
    // edges
    for (let n = 0; n < rings.length; n++) {
      const R = rings[n];
      for (let i = 0; i < R.length / 2; i++) {
        if (due()) await rest();
        const kind = +kinds[n][i];
        if (kind === 9) continue;   // the slit to a hole
        const ax = R[i * 2], az = R[i * 2 + 1], bx = R[(i * 2 + 2) % R.length], bz = R[(i * 2 + 3) % R.length], L = Math.hypot(bx - ax, bz - az), m = Math.ceil(L / 5);
        if ((Math.abs(ax - XE) < 0.01 && Math.abs(bx - XE) < 0.01) || (Math.abs(az - ZE) < 0.01 && Math.abs(bz - ZE) < 0.01)) continue;   // the region's edge: the deck goes on past it
        const ix = -(bz - az) / L, iz = (bx - ax) / L;   // inward
        for (let k = 0; k < m; k++) {
          const px = ax + ((bx - ax) * k) / m, pz = az + ((bz - az) * k) / m, qx = ax + ((bx - ax) * (k + 1)) / m, qz = az + ((bz - az) * (k + 1)) / m;
          const ya = over(px, pz), yb = over(qx, qz), ga = low(px, pz), gb = low(qx, qz), d = Math.max(ya - ga, yb - gb);
          if (d < 0.04) continue;
          const shut = kind === 2 || Math.min(ya - ga, yb - gb) - SLAB < CLEAR, la = shut ? ga - 0.3 : ya - SLAB, lb = shut ? gb - 0.3 : yb - SLAB;
          if (kind === 1) { face(px, pz, qx, qz, la, lb, ya, yb, C.side); continue; }
          if (d < 0.6 || Math.hypot((px + qx) / 2 - GATE_2[0], (pz + qz) / 2 - GATE_2[1]) < 2 || crosses((px + qx) / 2, (pz + qz) / 2, iz, -ix, d)) {   // no wall across the end of a street or the way to a door
            face(px, pz, qx, qz, la, lb, ya, yb, C.side);
            continue;
          }
          // kerb and steel rail, or a wall with its cap, the fence on it
          const up = kind === 3 ? 0.25 : kind === 5 ? 0.85 : RAIL, col = kind === 4 ? C.cream : C.side, jx = ix * WALL, jz = iz * WALL;
          face(px, pz, qx, qz, la, lb, ya + up, yb + up, col);
          face(px + jx, pz + jz, qx + jx, qz + jz, ya - 0.05, yb - 0.05, ya + up, yb + up, col);
          quad(vert(px, ya + up, pz, 0, 0, 0, 0, col), vert(px + jx, ya + up, pz + jz, 0, 0, 0, 0, col), vert(qx, yb + up, qz, 0, 0, 0, 0, col), vert(qx + jx, yb + up, qz + jz, 0, 0, 0, 0, col));
          if (kind === 3 || kind === 5) {
            const t = kind === 3 ? RAIL - 0.25 : 1.35, s = (L * k) / m, e = s + L / m, X = jx / 2, Z = jz / 2;
            quad(vert(px + X, ya + up + t, pz + Z, s, t, t, rail, C.steel), vert(px + X, ya + up, pz + Z, s, 0, t, rail, C.steel), vert(qx + X, yb + up + t, qz + Z, e, t, t, rail, C.steel), vert(qx + X, yb + up, qz + Z, e, 0, t, rail, C.steel));
          }
          collide.addPolygon(new Float32Array([px, pz, qx, qz, qx + jx, qz + jz, px + jx, pz + jz]), { top: Math.max(ya, yb) + (kind === 5 ? 2.2 : RAIL), bottom: Math.min(la, lb), id: 'ground:parapet', walkable: false });
        }
      }
    }
    for (const { ring: R, top } of roofs) for (let i = 0, n = R.length; i < n; i += 2) {
      const ax = R[i], az = R[i + 1], bx = R[(i + 2) % n], bz = R[(i + 3) % n], L = Math.hypot(bx - ax, bz - az), m = Math.ceil(L / 2), ux = (bx - ax) / L, uz = (bz - az) / L, jx = -uz * WALL, jz = ux * WALL;   // inward
      const open = (k) => { const x = ax + ux * L * (k + 0.5) / m + uz * 0.7, z = az + uz * L * (k + 0.5) / m - ux * 0.7; return on(x, z) && Math.abs(over(x, z) - top) < 1; };
      for (let k = 0, e; k < m; k = e) {
        e = k + 1;
        if (open(k)) continue;
        while (e < m && !open(e)) e++;
        const px = ax + ux * L * k / m, pz = az + uz * L * k / m, qx = ax + ux * L * e / m, qz = az + uz * L * e / m, y = top + RAIL;
        face(px, pz, qx, qz, top - 0.1, top - 0.1, y, y, C.side);
        face(px + jx, pz + jz, qx + jx, qz + jz, top - 0.1, top - 0.1, y, y, C.side);
        quad(vert(px, y, pz, 0, 0, 0, 0, C.side), vert(px + jx, y, pz + jz, 0, 0, 0, 0, C.side), vert(qx, y, qz, 0, 0, 0, 0, C.side), vert(qx + jx, y, qz + jz, 0, 0, 0, 0, C.side));
        collide.addPolygon(new Float32Array([px, pz, qx, qz, qx + jx, qz + jz, px + jx, pz + jz]), { top: y, bottom: top - 0.5, id: 'ground:parapet', walkable: false });
      }
    }
    // columns: a row under every bent of a street, else 18 m apart
    const put = new Set(), near = (x, z, r) => { for (let i = Math.floor((x - r) / 8); i <= Math.floor((x + r) / 8); i++) for (let j = Math.floor((z - r) / 8); j <= Math.floor((z + r) / 8); j++) if (put.has(i * 1e4 + j)) return true; return false; };
    const column = (x, z) => {
      const yb = over(x, z) - SLAB, yg = low(x, z) - 0.4;
      if (!on(x, z) || yb - yg < 2.6 || !clear(x, z) || lane(x, z, x, z, yg - 2, yb)) return;
      const ring = [0, 1, 2, 3, 4, 5].map((k) => [x + 0.5 * Math.cos((k * Math.PI) / 3), z + 0.5 * Math.sin((k * Math.PI) / 3)]);
      ring.forEach(([a, b], k) => { const [c, d] = ring[(k + 1) % 6]; face(a, b, c, d, yg, yg, yb, yb, C.side); });
      collide.addCircle?.(x, z, 0.5, { top: yb, bottom: yg, id: 'ground:pier', walkable: false });
      put.add(Math.floor(x / 8) * 1e4 + Math.floor(z / 8));
    };
    for (const [x, z, ux, uz, hw] of bents) {
      if (due()) await rest();
      if (near(x, z, 5)) continue;
      const n = hw > 9 ? 4 : 3, y = over(x, z) - SLAB, beam = [];
      if (y - low(x, z) < 3) continue;
      for (let k = 0; k < n; k++) { const u = (k / (n - 1) - 0.5) * 2 * (hw - 1.2); column(x - uz * u, z + ux * u); }
      for (const [s, t] of [[-0.55, -1], [0.55, -1], [0.55, 1], [-0.55, 1]]) { const u = t * (hw - 0.4), X = x + ux * s - uz * u, Z = z + uz * s + ux * u; beam.push([X, Z, over(X, Z) - SLAB]); }
      if (!beam.every(([X, Z]) => on(X, Z))) continue;
      beam.forEach(([a, b, yy], k) => { const [c, d, y2] = beam[(k + 1) % 4]; face(a, b, c, d, yy - 0.9, y2 - 0.9, yy, y2, C.under); });
      const v = beam.map(([a, b, yy]) => vert(a, yy - 0.9, b, 0, 0, 0, 0, C.under));
      quad(v[0], v[1], v[3], v[2]);
    }
    for (let z = z0 + 9; z < z0 + nz * CS; z += 18) for (let x = x0 + 9; x < x0 + nx * CS; x += 18) { if (due()) await rest(); if (on(x, z) && !near(x, z, 12)) column(x, z); }
  }
  return { upper, low, on, over, topGeometry, build, rings, lane: (f) => { lane = f; } };
}
