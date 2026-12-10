// The SCC Baja course: shape of the lap, dirt, props and the race. Loaded by baja.js at the first start, never at boot.
// No import of three here (ctx.THREE): test/baja.test.js runs the course functions in node.
// The Baja course as pure functions: no three.js, no ctx, no random numbers. test/baja.test.js runs it in node.
//   near(x, z)  -> Q { s, t, d }: metres along the lap (0 = start line), metres right (+) or left (-) of the line, distance to it
//   relief(x, z) -> metres of dirt over the smoothed lot (the car park cannot be dug: everything is laid on top of it)
//   surface(x, z) -> one of SURF, or null off the dirt
export const HALF = 3, T0 = 0.35, START_Z = -1316;                  // half track width, dirt under the track, the start line (x = -714)
// Corners [x, z, radius] in driving order: up the east lot, over the bank, west along the fence, round, back along the
// wall, right at the building corner, down the lot, round.
const C = [[-714, -1301, 8.25], [-714, -1383, 14], [-727.5, -1409, 14], [-830, -1409, 10.25], [-830, -1388.5, 10.25], [-730.5, -1388.5, 8.5], [-730.5, -1301, 8.25]];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const span = (s, a, b, e) => sm(a - e, a, s) * (1 - sm(b, b + e, s));   // 1 on a..b, eased over e metres outside it

// Segments: { s, len, x, z, fx, fz } a straight, with r, sg (+1 right, -1 left), cx, cz, a0 an arc
const SEG = [];
let LEN = 0;
{
  const n = C.length, arcs = C.map((b, i) => {
    const a = C[(i + n - 1) % n], c = C[(i + 1) % n], lu = Math.hypot(b[0] - a[0], b[1] - a[1]), lw = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const ux = (b[0] - a[0]) / lu, uz = (b[1] - a[1]) / lu, wx = (c[0] - b[0]) / lw, wz = (c[1] - b[1]) / lw, turn = Math.atan2(ux * wz - uz * wx, ux * wx + uz * wz);
    const r = b[2], sg = Math.sign(turn), tl = r * Math.tan(Math.abs(turn) / 2), x = b[0] - ux * tl, z = b[1] - uz * tl;
    const cx = x - uz * sg * r, cz = z + ux * sg * r;
    return { x, z, fx: ux, fz: uz, r, sg, cx, cz, a0: Math.atan2(z - cz, x - cx), len: Math.abs(turn) * r, ex: b[0] + wx * tl, ez: b[1] + wz * tl, wx, wz };
  });
  let s = 0;
  for (let i = 1; i <= n; i++) {
    const p = arcs[i - 1], q = arcs[i % n], len = Math.hypot(q.x - p.ex, q.z - p.ez);
    if (len > 0.01) SEG.push({ s, len, x: p.ex, z: p.ez, fx: p.wx, fz: p.wz });
    s += Math.max(0, len); SEG.push({ ...q, s }); s += q.len;
  }
  LEN = s;
  const s0 = SEG[0].z - START_Z;   // the first straight runs north
  for (const g of SEG) g.s -= s0;
}
export { LEN, SEG };
export const Q = { s: 0, t: 0, d: 0 };
// from, range: only that part of the lap (the car's place: the two sides of the yard are 20 m apart)
export function near(x, z, from = 0, range = 1e9, o = Q) {
  o.d = 1e9;
  for (const g of SEG) {
    if (range < LEN / 2) { const m = g.s + g.len / 2, k = Math.abs(m - from - LEN * Math.round((m - from) / LEN)); if (k > range + g.len / 2) continue; }
    let u, t, d;
    if (g.r) {
      const dx = x - g.cx, dz = z - g.cz, p = Math.hypot(dx, dz);
      if (Math.abs(g.r - p) >= o.d) continue;
      let a = (Math.atan2(dz, dx) - g.a0) * g.sg; a -= 2 * Math.PI * Math.floor(a / (2 * Math.PI) + 0.25);
      if (a < 0 || a * g.r > g.len) continue;
      u = a * g.r; t = (g.r - p) * g.sg; d = Math.abs(t);
    } else {
      const dx = x - g.x, dz = z - g.z; t = dz * g.fx - dx * g.fz;
      if (Math.abs(t) >= o.d) continue;
      u = clamp(dx * g.fx + dz * g.fz, 0, g.len);
      d = Math.hypot(dx - g.fx * u, dz - g.fz * u);
    }
    if (d < o.d) { o.d = d; o.t = t; o.s = g.s + u; }
  }
  if (o.s < 0) o.s += LEN;
  return o;
}
export function at(s, t = 0, o = {}) {   // the point t metres right of the line at s, and the heading there
  s -= LEN * Math.floor(s / LEN);
  let g = SEG[0];
  for (const q of SEG) if (s >= q.s) g = q;
  if (s >= SEG[0].s + LEN) { g = SEG[0]; s -= LEN; }
  const u = s - g.s;
  if (g.r) { const a = g.a0 + (u / g.r) * g.sg, p = g.r - t * g.sg; o.x = g.cx + Math.cos(a) * p; o.z = g.cz + Math.sin(a) * p; o.yaw = Math.atan2(-Math.sin(a) * g.sg, -Math.cos(a) * g.sg); }
  else { o.x = g.x + g.fx * u - g.fz * t; o.z = g.z + g.fz * u + g.fx * t; o.yaw = Math.atan2(g.fx, -g.fz); }
  return o;
}

// ---------------------------------------------------------------- the obstacles, at their place on the lap (metres)
export const F = {
  rollers: [22, 46], camber: [80, 100], table: [133, 144], water: [163, 173], berm: [188, 216], mud: [230, 250], logs: [257, 268], rocks: [276, 286], hill: [333, 346.2], berm2: [386, 407],
};
const tan = (deg) => Math.tan((deg * Math.PI) / 180);
// Slabs in the rock garden [u along, t across, radius, height]. The smooth line is on the right, t about 1.9.
export const ROCKS = [[0.8, -2.1, 0.9, 0.2], [1.2, -0.4, 0.8, 0.16], [2.4, 0.5, 0.8, 0.2], [2.7, -1.5, 1.0, 0.26], [4.1, -0.3, 0.9, 0.24], [4.4, -2.4, 0.8, 0.2], [5.4, 0.7, 0.8, 0.18], [5.8, -1.3, 1.0, 0.28], [7.2, -0.1, 0.9, 0.22], [7.4, -2.3, 0.9, 0.2], [8.6, 0.6, 0.8, 0.18], [8.9, -1.2, 0.9, 0.24]];
export const LOGS = [[1, 15], [3.5, -15], [6, 15], [8.5, -15]];   // u at the middle of the track, degrees off square
const LOG_H = 0.18;
// Spoil heaps between the tracks [x, z, radius, height]
export const HEAPS = [[-722.3, -1340, 4.5, 0.9], [-722, -1362, 4, 0.7], [-800, -1399, 5, 1.0], [-784, -1398.5, 4, 0.6], [-757, -1398.8, 5.5, 1.1]];

const pit = (u, len, ramp, deep) => deep * Math.min(sm(0, ramp, u), 1 - sm(len - ramp, len, u));
// how deep the floor lies under the track here: [mud, water]
function dips(s, t, d) {
  const [f, len, ramp, deep] = s < 200 ? [F.water, 10, 1.2, 0.15] : [F.mud, 20, 3, 0.3];
  if (s < f[0] || s > f[1] || d > 3.8) return 0;
  const edge = 3 + 0.35 * Math.sin(s * 1.3) + 0.2 * Math.sin(s * 2.9 + t), k = 1 - sm(edge - 0.5, edge + 0.2, d);   // no straight banks
  const u = s - f[0] + 0.5 * Math.sin(t * 1.4), q = pit(u, len, ramp, deep);
  return k * q * (f === F.mud ? 1 - 0.6 * (1 - sm(-1.7, -1.1, t)) : 1);   // the mud has a firmer line on the left
}
// what the logs and slabs add for the wheels. They are drawn as logs and slabs, so the mesh leaves this out.
export function bumps(q) {
  const { s, t, d } = q, a = F.logs[0], b = F.rocks[0];
  let h = 0;
  if (d < 3.6 && s > a && s < F.logs[1]) for (const [u, deg] of LOGS) h += LOG_H * Math.max(0, 1 - Math.abs(s - a - u - t * tan(deg)) / 0.6);
  if (d < 4 && s > b - 1 && s < F.rocks[1] + 1) for (const [u, v, r, rh] of ROCKS) { const p = Math.hypot(s - b - u, t - v); if (p < r) h += rh * (1 - (p / r) ** 2); }
  return h;
}
// distance inside the dirt area (negative outside): the east lot and the yard, short of the fence, the walls and the flats next door
export const inside = (x, z) => Math.min(Math.max(Math.min(x + 743.6, -706.8 - x, z + 1415.4, -1294.8 - z), Math.min(x + 836.2, -730 - x, z + 1415.4, -1377.9 - z)),
  ((x + 686) * -50.1 + (z + 1375.6) * 42.4) / 65.63 - 4);
export function relief(x, z) {
  const e = inside(x, z);
  if (e < 0) return -1;
  const { s, t, d } = near(x, z), side = (w) => 1 - sm(HALF, HALF + w, d);
  let h = T0 - 0.06 * sm(3, 5, d) + 0.13 * sm(3, 3.9, d) * (1 - sm(3.9, 4.9, d)) + sm(4.5, 7, d) * 0.05 * Math.sin(x * 0.9 + Math.sin(z * 0.5)) * Math.sin(z * 0.8);   // spoil pushed to the edges
  for (const [hx, hz, r, hh] of HEAPS) { const p = Math.hypot(x - hx, z - hz); if (p < r) h += hh * (0.5 + 0.5 * Math.cos((Math.PI * p) / r)) * sm(4.2, 5.5, d); }
  if (d < 8) {
    let a = F.rollers[0], b = F.rollers[1];
    if (s > a && s < b) h += side(1.5) * 0.225 * (1 - Math.cos(((s - a) * Math.PI) / 2));                                            // six, 0.45 m, every 4 m
    [a, b] = F.table; if (s > a && s < b) h += side(2.6) * Math.min(1.1, (s - a) * tan(16), (b - s) * tan(20));
    [a, b] = F.hill; if (s > a && s < b) h += side(4) * Math.min(2, (s - a) * tan(26), (b - s) * tan(18));
    const c = span(s, F.camber[0], F.camber[1], 6); if (c) h += c * tan(10) * clamp(HALF - t, 0, 6) * (t < -HALF ? 1 - sm(3, 6.5, -t) : 1);   // the inside is the high side
    for (const [f, m] of [[F.berm, 22], [F.berm2, 20]]) { const w = span(s, f[0], f[1], 5); if (w && t > 0) h += w * tan(m) * Math.min(t, 3.2) * (1 - sm(3.4, 5.6, t)); }
    h -= dips(s, t, d);
  }
  return -0.12 + (h + 0.12) * sm(0, 1.6, e);   // runs out under the asphalt at the border: no step, no skirt
}
export const depth = (x, z, q = near(x, z)) => dips(q.s, q.t, q.d);

// Grip and drag for sim() in team_vehicles.js: pull x drive, grip x cornering, side x sideways grip, slope x how hills count;
// roll (m/s2) and drag (1/s) hold the car back.
export const SURF = {
  dirt: { pull: 0.8, grip: 0.8, side: 0.65, slope: 3, roll: 0.35, drag: 0.03 },
  bank: { pull: 0.8, grip: 1.1, side: 0.95, slope: 3, roll: 0.35, drag: 0.03 },     // the outer half of a berm holds the car
  loose: { pull: 0.7, grip: 0.65, side: 0.5, slope: 3, roll: 0.6, drag: 0.12 },     // off the track
  mud: { pull: 0.45, grip: 0.45, side: 0.35, slope: 3, roll: 1.2, drag: 0.5 },
  firm: { pull: 0.6, grip: 0.55, side: 0.45, slope: 3, roll: 0.8, drag: 0.36 },
  water: { pull: 0.7, grip: 0.6, side: 0.5, slope: 3, roll: 0.5, drag: 0.22 },
  logs: { pull: 0.7, grip: 0.8, side: 0.7, slope: 3, roll: 0.4, drag: 0.5 },
  rocks: { pull: 0.7, grip: 0.9, side: 0.8, slope: 3, roll: 0.5, drag: 0.75 },
};
export function surface(x, z, q = near(x, z)) {
  if (inside(x, z) < 0.8) return null;
  const { s, t, d } = q, on = ([a, b], m = 0) => s > a + m && s < b - m;
  if (d > 3.6) return SURF.loose;
  if (t > 0.3 && (on(F.berm) || on(F.berm2))) return SURF.bank;
  if (d < 3.2) {
    if (on(F.mud, 1.5)) return t < -1.4 ? SURF.firm : SURF.mud;
    if (on(F.water, 0.6)) return SURF.water;
    if (on(F.logs)) return SURF.logs;
    if (on(F.rocks)) return t > 1.2 ? SURF.dirt : SURF.rocks;
  }
  return SURF.dirt;
}
// Gates: s of each, 6 m wide. The last one is the start line.
export const GATES = [14, 54, 92, 122, 152, 178, 202, 224, 253, 272, 296, 326, 358, 396, LEN];
const K = { LEN, Q, T0, F, GATES, ROCKS, LOGS, SURF, near, at, inside, relief, bumps, depth, surface };   // as the parts below call them
// The dirt: one height grid, read by the wheels and drawn by the mesh (prototype of the part that goes into baja_run.js)
const X0 = -836.5, Z0 = -1415.5, NX = 261, NZ = 243, DX = 0.5;
function makeDirt(ctx, flat) {
  const { THREE } = ctx, G = new Float32Array(NX * NZ), B = new Float32Array(NX * NZ), M = new Float32Array(NX * NZ), O = new Float32Array(NX * NZ);
  let baked = false;
  function bake() {
    for (let j = 0, k = 0; j < NZ; j++) for (let i = 0; i < NX; i++, k++) { const x = X0 + i * DX, z = Z0 + j * DX, h = ctx.heightAt(x, z); M[k] = B[k] = K.inside(x, z) < -3 ? h : Math.max(h, flat(x, z, h + 0.3, 0.3)); }
    const R = 3, tmp = new Float32Array(Math.max(NX, NZ));   // kerbs and ribbon edges come out of the dirt's base: box blur, 3.5 m, twice
    for (let pass = 0; pass < 2; pass++) for (const [n, m, sn, sm] of [[NX, NZ, 1, NX], [NZ, NX, NX, 1]]) for (let a = 0; a < m; a++) {
      const o = a * sm; let sum = 0;
      for (let i = 0; i < n; i++) tmp[i] = B[o + i * sn];
      for (let i = -R; i <= R; i++) sum += tmp[Math.max(0, i)];
      for (let i = 0; i < n; i++) { B[o + i * sn] = sum / (2 * R + 1); sum += tmp[Math.min(n - 1, i + R + 1)] - tmp[Math.max(0, i - R)]; }
    }
    for (let j = 0, k = 0; j < NZ; j++) for (let i = 0; i < NX; i++, k++) {
      const x = X0 + i * DX, z = Z0 + j * DX, e = K.inside(x, z);
      if (e < 0) { G[k] = -Infinity; continue; }
      const y = B[k] + K.relief(x, z);   // relief leaves near(x, z) in K.Q
      G[k] = e > 1.6 && !(K.depth(x, z, K.Q) > 0.02) ? Math.max(y, M[k] + 0.15) : y;
      O[k] = K.bumps(K.Q); G[k] += O[k];
    }
    baked = true;
  }
  const fine = new Uint8Array(((NX - 1) / 2) * ((NZ - 1) / 2));
  function coarsen() {   // 1 m cells off the track: their edge midpoints go onto the line between the corners, so wheels and mesh agree and no cracks show
    const cx = (NX - 1) / 2, cz = (NZ - 1) / 2;
    for (let j = 0; j < cz; j++) for (let i = 0; i < cx; i++) { const q = K.near(X0 + i + 0.5, Z0 + j + 0.5); fine[j * cx + i] = q.d < 4.8 ? 1 : 0; }
    for (let j = 0; j < cz; j++) for (let i = 0; i < cx; i++) if (!fine[j * cx + i]) {
      const a = j * 2 * NX + i * 2, b = a + 2, c = a + 2 * NX, d = c + 2, mid = (p, q) => (G[p] + G[q]) / 2;
      if ([a, b, c, d].some((k) => G[k] === -Infinity)) continue;
      G[a + 1] = mid(a, b); G[a + NX] = mid(a, c); G[b + NX] = mid(b, d); G[c + 1] = mid(c, d); G[a + NX + 1] = mid(b, c);
    }
  }
  const h = (x, z) => {
    const fx = (x - X0) / DX, fz = (z - Z0) / DX, i = Math.floor(fx), j = Math.floor(fz);
    if (i < 0 || j < 0 || i >= NX - 1 || j >= NZ - 1) return -Infinity;
    const u = fx - i, v = fz - j, k = j * NX + i, a = G[k], b = G[k + 1], c = G[k + NX], d = G[k + NX + 1];
    const y = u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
    return y === y ? y : -Infinity;
  };
  function geometry() {
    const pos = [], col = [], idx = [], map = new Int32Array(NX * NZ).fill(-1), cx = (NX - 1) / 2;
    const vid = (k) => {
      if (map[k] < 0) {
        map[k] = pos.length / 3; const i = k % NX, j = (k / NX) | 0, x = X0 + i * DX, z = Z0 + j * DX, q = K.near(x, z), wet = K.surface(x, z, q);
        pos.push(x, G[k] - O[k], z);
        const near = (f, r) => f[0] - r < q.s && q.s < f[1] + r && q.d < 4.5;
        col.push(wet === K.SURF.mud || wet === K.SURF.firm ? 1 : near(K.F.mud, 8) || near(K.F.water, 7) ? 0.6 : 0.15 * (q.d < 3), Math.max(0, Math.min(1, (G[k] - O[k] - B[k] - 0.1) / 1.6)), Math.min(8, q.d) / 8);
      }
      return map[k];
    };
    const ok = (...k) => k.every((q) => G[q] > -Infinity);
    for (let j = 0; j < NZ - 1; j += 2) for (let i = 0; i < NX - 1; i += 2) {
      const a = j * NX + i;
      const quad = (p, w) => { const b = p + w, c = p + w * NX, d = c + w; if (ok(p, b, c, d)) idx.push(vid(p), vid(c), vid(b), vid(b), vid(c), vid(d)); };
      if (fine[(j / 2) * cx + i / 2]) { quad(a, 1); quad(a + 1, 1); quad(a + NX, 1); quad(a + NX + 1, 1); } else quad(a, 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  function wetGeometry() {   // the surface of the mud and the water, over the floor the wheels stand on
    const pos = [], col = [], idx = [];
    for (const [f, dy, w] of [[K.F.mud, 0.05, 0], [K.F.water, 0.03, 1]]) {
      const nu = Math.ceil((f[1] - f[0]) / 0.5), nv = 15, p0 = pos.length / 3, p = {};
      for (let i = 0; i <= nu; i++) for (let k = 0; k <= nv; k++) {
        const s = f[0] + ((f[1] - f[0]) * i) / nu, t = -3.75 + (7.5 * k) / nv; K.at(s, t, p);
        const gi = Math.round((p.x - X0) / DX), gj = Math.round((p.z - Z0) / DX);
        pos.push(p.x, B[gj * NX + gi] + K.T0 - dy, p.z); col.push(w, t < -1.4 ? 1 : 0, i / nu);
        if (i < nu && k < nv) { const a = p0 + i * (nv + 1) + k; idx.push(a, a + nv + 1, a + 1, a + 1, a + nv + 1, a + nv + 2); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  return { bake, coarsen, h, geometry, wetGeometry, G, B };
}
// Everything standing on the course: one merged mesh with vertex colours, and the cones (instanced: they fall over)
function makeProps(ctx, h) {
  const { THREE } = ctx, parts = [], solids = [], P = {}, M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const paint = (g, hex) => { if (g.index) g = g.toNonIndexed(); g.deleteAttribute('uv'); const c = ctx.look.linV(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.x, c.y, c.z], i * 3); return g.setAttribute('color', new THREE.BufferAttribute(a, 3)); };
  const put = (g, hex, x, y, z, yaw = 0, pitch = 0, roll = 0) => parts.push(paint(g, hex).applyMatrix4(M.compose(v.set(x, y, z), q.setFromEuler(e.set(pitch, -yaw, roll)), one)));
  const on = (s, t, y = 0) => { K.at(s, t, P); P.y = Math.max(h(P.x, P.z), -99) + y; return P; };   // a place on the dirt, beside the line
  const solid = (r, top) => solids.push([P.x, P.z, r, P.y + top]);
  const box = (w, hh, d) => new THREE.BoxGeometry(w, hh, d);
  // start gantry: two posts and a chequered beam
  for (const t of [-4.2, 4.2]) { on(0, t, 2.1); put(box(0.25, 4.6, 0.25), '#14284B', P.x, P.y, P.z); solid(0.2, 2.5); }
  on(0, 0); const gy = P.y + 3.9;
  for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) put(box(0.6, 0.42, 0.14), (i + j) % 2 ? '#F2F2EE' : '#14284B', P.x - 3.9 + i * 0.6, gy + j * 0.42, P.z);
  // bales: the crests, the pole inside the right turn, the outside of that turn
  const bale = (s, t, dy = 0, turn = 0) => { on(s, t, 0.18 + dy); put(box(0.46, 0.36, 0.95), (parts.length % 2) ? '#C9A24E' : '#B8913F', P.x, P.y, P.z, P.yaw + turn); if (!dy) solid(0.45, 0.2); };
  for (const s of [137.4, 138.6, 139.8, 337.9, 339, 340.1]) for (const t of [-3.5, 3.5]) bale(s, t);
  for (const [dx, dz, a] of [[0.5, 0, 0], [-0.5, 0, 0], [0, 0.65, 1.57], [0, -0.65, 1.57]]) for (const y of [0.18, 0.54]) { P.x = -739 + dx; P.z = -1385 + dz; P.y = h(P.x, P.z); put(box(0.46, 0.36, 0.95), '#C9A24E', P.x, P.y + y, P.z, a); if (y < 0.3) solid(0.4, 0.7); }
  // tyres
  const tyre = (R, r, w) => new THREE.LatheGeometry([[r, 0], [R, 0.06 * w], [R, 0.94 * w], [r, w], [r, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 10);
  for (let s = 301; s <= 312; s += 2.2) { on(s, -4.1); for (let k = 0; k < 3; k++) put(tyre(0.33, 0.18, 0.22), k === 1 ? '#E9E7DF' : '#1C1B1A', P.x, P.y + k * 0.22, P.z); solid(0.34, 0.66); }
  for (const [x, z] of [[-812.5, -1398.8], [-746, -1399.5], [-722.3, -1316.5], [-722.3, -1373]]) { P.x = x; P.z = z; P.y = h(x, z); put(tyre(0.9, 0.45, 0.7), '#232120', x, P.y, z); solid(0.9, 0.7); }
  // logs and rocks: what the bumps in relief() are made of
  for (const [u, deg] of K.LOGS) { on(K.F.logs[0] + u, 0); const y = P.y; put(new THREE.CylinderGeometry(0.16, 0.16, 7.2, 8, 1), u % 2 ? '#8A6A48' : '#9B8062', P.x, y - 0.14, P.z, P.yaw - deg * Math.PI / 180, 0, Math.PI / 2); }
  for (const [i, [u, t, r, hh]] of K.ROCKS.entries()) { on(K.F.rocks[0] + u, t); const g = new THREE.DodecahedronGeometry(1, 0); g.scale(r * 0.75, hh * 0.95, r * 0.6); put(g, i % 2 ? '#83868A' : '#97958F', P.x, P.y - hh * 0.85, P.z, i * 1.7, 0.08); }
  for (const [s, t, r] of [[276.5, -4.1, 0.6], [279, -4.4, 0.45], [282, -4, 0.7], [285.5, -4.3, 0.5], [277.5, 4.2, 0.5], [281, 4.4, 0.65], [284.5, 4.1, 0.45]]) { on(s, t, r * 0.3); const g = new THREE.DodecahedronGeometry(r, 0); put(g, '#7A7C7E', P.x, P.y, P.z, s, 0.4); solid(r * 0.8, r * 0.6); }
  // concrete blocks along the start
  for (let s = -5; s <= 8; s += 2.1) { on(s, 5.2, 0.3); put(box(0.6, 0.7, 1.9), '#B9B6AC', P.x, P.y, P.z, P.yaw); solid(0.6, 0.4); }
  // stakes and tape: both edges, a stake every 4 m
  const tape = [], tcol = [], red = ctx.look.linV('#C8322B'), yel = ctx.look.linV('#F5C400');
  for (const t of [-4.7, 4.7]) { let a = null; const n = 104;
    for (let i = 0; i <= n; i++) {
      on((i * K.LEN) / n, t);
      const ok = P.y > -50 && Math.hypot(P.x + 739, P.z + 1385) > 1.4, b = ok ? [P.x, P.y, P.z] : null;
      if (ok && i < n) put(box(0.045, 1.2, 0.045), '#C9B48A', P.x, P.y + 0.4, P.z);
      if (a && b) { const c = i % 2 ? red : yel, sag = 0.06; tape.push(a[0], a[1] + 0.86, a[2], b[0], b[1] + 0.86, b[2], a[0], a[1] + 0.94, a[2], a[0], a[1] + 0.94, a[2], b[0], b[1] + 0.86, b[2], b[0], b[1] + 0.94, b[2]); for (let k = 0; k < 6; k++) tcol.push(c.x, c.y, c.z); }
      a = b;
    } }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tape, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(tcol, 3)); tg.computeVertexNormals(); parts.push(tg);
  const geo = ctx.utils.mergeGeometries(parts);
  // cones: gates lime (2 each), corners orange
  const cones = [];
  for (const s of K.GATES.slice(0, -1)) for (const t of [-3.3, s === 202 || s === 396 ? 4.3 : 3.3]) {   // on the berms the outer cone stands behind the rim: the fast line runs up there
    on(s, t); cones.push([P.x, P.y, P.z, 1]); }
  for (const [a, b, t] of [[64, 102, -3.4], [188, 217, -3.4], [299, 313, 3.4], [385, 408, -3.4]]) for (let s = a; s <= b; s += 5) { on(s, t); cones.push([P.x, P.y, P.z, 0]); }
  const cg = ctx.utils.mergeGeometries([paint(box(0.4, 0.04, 0.4).translate(0, 0.02, 0), '#555555'), paint(new THREE.CylinderGeometry(0.03, 0.16, 0.68, 8, 1, true).translate(0, 0.36, 0), '#FFFFFF')]);
  return { geo, solids, cones, cg };
}
const DIRT = /* glsl */ `
float w0 = vColor.r, t = vColor.b * 8.0, on = 1.0 - smoothstep(2.5, 3.7, t);
vec2 p = vWorld.xz;
float f = fbm3(p * 0.22), g = vnoise(p * 1.9), c = vnoise(p * 7.0);
vec3 dry = vec3(0.381, 0.202, 0.077), damp = vec3(0.195, 0.102, 0.045), mud = vec3(0.078, 0.044, 0.022);
albedo = mix(dry, damp, clamp(on * 0.7 + (f - 0.5) * 1.3, 0.0, 1.0));
albedo = mix(albedo, mud, smoothstep(0.35, 0.95, w0 + (g - 0.5) * 0.5));
float rut = 1.0 - smoothstep(0.1, 0.3, abs(abs(t + (vnoise(p * 0.21) - 0.5) * 0.7) - 0.68));
albedo *= 1.0 - 0.3 * rut * on;
albedo *= 0.80 + 0.26 * g + 0.16 * c;
float sl = dot(n, uSunDir) / max(uSunDir.y, 0.25);
albedo *= clamp(0.35 + 0.65 * sl, 0.55, 1.25) * mix(0.72, 1.0, smoothstep(0.86, 0.985, n.y));
emissive = albedo * uNight * (0.12 + 0.5 * on);   // portable floodlights along the track
`;
const WET = /* glsl */ `
vec2 p = vWorld.xz;
float w = vColor.r, g = fbm3(p * 0.8), r = vnoise(p * 3.0 + uTime * (0.2 + w));
vec3 V = normalize(uCamPos - vWorld);
n = normalize(vec3((r - 0.5) * 0.25, 1.0, (vnoise(p * 3.0 - uTime * 0.3 + 9.0) - 0.5) * 0.25));
float fres = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 4.0);
vec3 sky = mix(uHorizon, uSkyMid, 0.5) * (1.0 - 0.75 * uNight);
albedo = mix(mix(vec3(0.062, 0.035, 0.018), vec3(0.12, 0.068, 0.034), smoothstep(0.4, 0.7, g)), vec3(0.15, 0.092, 0.047), w);
albedo = mix(albedo, vec3(0.16, 0.085, 0.038), vColor.g * smoothstep(0.35, 0.6, g) * 0.7);
emissive = sky * (mix(0.03, 0.05, w) + fres * mix(0.35, 0.5, w)) * smoothstep(0.35, 0.65, g * 0.6 + w);
`;

// ---------------------------------------------------------------- the game
const LAPS = 3, NG = GATES.length, CONE_S = 2, GATE_S = 10, CREW_S = 10, LIMIT = 360, MODE = 'veh:baja';

export function create(ctx, retry) {
  const { THREE, ui, look, collide, audio } = ctx, G = ctx.games, V = ctx.teamVehicles, T = ctx.traditions, A = ctx.avatar, S = V.state('baja'), GT = look.GT;
  const P = {}, q = {}, R = { on: false };
  const flat = collide.groundAt, dirt = makeDirt(ctx, flat);
  dirt.bake(); dirt.coarsen();
  const h = dirt.h;
  collide.groundAt = (x, z, y, s) => { const g = flat(x, z, y, s); return R.on ? Math.max(g, h(x, z)) : g; };   // wrapped once, for good
  const under = (x, z, y) => (y < h(x, z) + 0.4 ? surface(x, z) : null);   // null in the air

  // ---- what is drawn: dirt, mud and water, props, cones
  const props = makeProps(ctx, h), group = new THREE.Group();
  const add = (o, name) => { o.name = `baja:${name}`; group.add(o); return o; };
  add(new THREE.Mesh(dirt.geometry(), look.litMaterial({ vertexColors: true, fragmentMain: DIRT })), 'dirt');
  add(new THREE.Mesh(dirt.wetGeometry(), look.litMaterial({ vertexColors: true, side: THREE.DoubleSide, fragmentMain: WET })), 'wet');
  ctx.castShadow(add(new THREE.Mesh(props.geo, look.litMaterial({ vertexColors: true, side: THREE.DoubleSide })), 'props'));
  const cones = props.cones.map(([x, y, z, gate]) => ({ x, y, z, gate, px: x, pz: z, tip: 0, yaw: 0, vx: 0, vz: 0, down: false }));
  const mesh = add(new THREE.InstancedMesh(props.cg, look.litMaterial({ vertexColors: true, fragmentMain: 'emissive = vColor * 0.25 * uNight;' }), cones.length), 'cones');
  const lime = look.lin('#C8F000'), orange = look.lin('#F4581C');
  const m4 = new THREE.Matrix4(), rot = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  function place(c, i) {
    mesh.setMatrixAt(i, m4.compose(v3.set(c.px, c.down ? h(c.px, c.pz) + 0.14 * Math.sin(c.tip) : c.y, c.pz), rot.setFromEuler(eul.set(-c.tip, -c.yaw, 0)), one));
    mesh.instanceMatrix.needsUpdate = true;
  }
  cones.forEach((c, i) => { mesh.setColorAt(i, c.gate ? lime : orange); place(c, i); });
  mesh.computeBoundingSphere(); mesh.boundingSphere.radius += 12;
  ctx.castShadow(mesh);
  group.visible = false;
  ctx.addLayer('baja', group);

  function show(on) {
    R.on = group.visible = on;
    collide.surface = on ? under : null;
    collide.remove('baja');
    if (on) for (const [x, z, r, top] of props.solids) collide.addCircle(x, z, r, { top, id: 'baja', walkable: false }, 6);
  }

  // ---- one race
  const goal = (k) => Math.floor(k / NG) * LEN + GATES[k % NG];   // metres from the line to gate k of the whole race
  const total = () => R.t + R.hits * CONE_S + R.miss * GATE_S + R.crew * CREW_S;
  const last = () => R.gate === LAPS * NG - 1;
  const gold = look.lin(GT.buzz), dim = gold.clone().multiplyScalar(0.35), white = new THREE.Color(0.9, 0.9, 0.9);
  function arches() {
    const L = [];
    for (const k of [R.gate, R.gate + 1]) if (k < LAPS * NG) { at(GATES[k % NG], 0, P); L.push([P.x, P.z, P.yaw, 3, k === LAPS * NG - 1 ? white : k === R.gate ? gold : dim]); }
    T?.setGates(L);
    at(GATES[R.gate % NG], 0, P);
    ctx.markers.set('baja:next', { x: P.x, z: P.z, label: last() ? 'Finish' : `Gate ${(R.gate % NG) + 1}`, color: GT.gold, kind: 'pin' });
  }
  function start(party, t0) {
    const lent = party && !V.got.has('baja');
    if (lent) V.got.add('baja');   // only for pick(): not saved, not collected
    V.pick('baja');
    if (lent) V.got.delete('baja');
    if (A.mode !== MODE) { G.release(); return; }
    V.home(-775, -1355, 90);
    const w = ctx.wreck, home = ctx.anchors.wreckHome;
    if (w && home && Math.hypot(w.pos.x + 775, w.pos.z + 1355) < 90) w.park(home.pos, home.yaw);
    show(true);
    at(-2, 0, P);
    const side = party ? Math.ceil((ctx.party.mine.members.length - 1) / 2) || 1 : 1, spot = G.spot(P.x, P.z, P.yaw, 1.8 / side);
    Object.assign(R, { t: 0, s: LEN - 2, dist: -2, gate: 0, hits: 0, miss: 0, crew: 0, laps: [], mark: 0, slow: 0, lost: 0, mud: 0, air: 0, snd: 0, puff: 0, hud: 0, was: null, party, lent, at: { x: spot.x, z: spot.z, yaw: P.yaw } });
    V.mud = 0;
    cones.forEach((c, i) => { Object.assign(c, { px: c.x, pz: c.z, tip: 0, yaw: 0, vx: 0, vz: 0, down: false }); place(c, i); });
    G.teleport(R.at.x, R.at.z, R.at.yaw);
    arches();
    ctx.emit('ui:buttons', { owner: 'baja', buttons: [{ action: 'reset', label: 'BACK' }] });
    G.progress(0);
    // a party: the first start loads and builds the course, so everyone's GO is counted from the moment the round began
    G.countdown(party ? Math.max(1, 5 - (performance.now() - t0) / 1000) : 3.4, null, `${LAPS} laps · cone +${CONE_S} s, missed gate +${GATE_S} s`);
  }
  function clear() {   // the flat car park again; safe at any moment, also twice
    if (!R.on) return;
    show(false);
    V.mud = 0;
    T?.setGates([]); ctx.markers.delete('baja:next'); ui.panel('baja', null);
    ctx.emit('ui:buttons', { owner: 'baja', buttons: [] });
    if (R.lent) { R.lent = false; if (A.mode === MODE) A.setMode('walk'); V.home(S.x, S.z, 0.5); }
  }
  function stop() { clear(); G.release(); }
  function back() {   // R: the crew puts the car down at the last gate
    if (!R.on || G.counting > 0) return;
    R.crew++; R.slow = R.lost = 0;
    if (R.gate) { at(GATES[(R.gate - 1) % NG], 0, P); R.dist = goal(R.gate - 1); } else { Object.assign(P, R.at); R.dist = -2; }
    R.s = ((R.dist % LEN) + LEN) % LEN;
    G.teleport(P.x, P.z, P.yaw);
    ui.toast(`Crew help: +${CREW_S} s`, 1800);
  }
  function done(value) {
    const { laps, hits, miss, crew } = R, best = Math.min(...laps), pen = hits * CONE_S + miss * GATE_S + crew * CREW_S;
    if (value != null) { G.sfx.fanfare(); T?.confetti(A.pos.x, A.pos.y + 2, A.pos.z, 40); }
    clear();
    G.finish({ id: 'baja', value, retry, ...(value == null && { title: 'Out of time' }),
      lines: [...laps.map((t, i) => ({ k: `Lap ${i + 1}`, v: G.fmt(t), hi: t === best })), { k: 'Penalties', v: pen ? `+${pen} s` : 'none' }] });
  }
  function progress(dt) {
    near(S.x, S.z, R.s, 12, q);
    let ds = q.s - R.s; ds -= LEN * Math.round(ds / LEN);
    const ok = q.d < 12 && ds > -6 && ds < 12;   // cutting across, or jumping to another part of the lap, does not count
    R.lost = ok ? 0 : R.lost + dt;
    if (!ok) return;
    R.s = q.s; R.dist += ds;
    while (R.dist >= goal(R.gate)) {
      if (q.d <= 3.4) G.sfx.gate();
      else { R.miss++; ui.toast(`Gate missed: +${GATE_S} s`, 1800); audio.tone({ type: 'square', f: 200, f1: 120, dur: 0.3, gain: 0.05, attack: 0.01 }); }
      R.gate++;
      G.progress(R.gate / (LAPS * NG));
      if (R.gate % NG === 0) {
        R.laps.push(R.t - R.mark); R.mark = R.t;
        if (R.gate === LAPS * NG) { done(total()); return; }
        ui.banner(R.laps.length === LAPS - 1 ? 'Last lap' : `Lap ${R.laps.length + 1} of ${LAPS}`, `Lap ${R.laps.length}: ${G.fmt(R.laps.at(-1))}`, 1800);
      }
      arches();
      if (!R.party) { if (R.gate === 7) ui.toast('Mud pit: keep your speed, or take the firm edge on the left.', 2400); if (R.gate === 9) ui.toast('Rocks: the smooth line is on the right.', 2400); }
    }
  }
  function knock(dt) {
    const fx = Math.sin(S.yaw), fz = -Math.cos(S.yaw), d = S.d, r0 = 0.17;
    cones.forEach((c, i) => {
      if (!c.down) {
        const dx = c.x - S.x, dz = c.z - S.z, f = dx * fx + dz * fz, r = dz * fx - dx * fz;
        if (S.y > c.y + 0.6 || f > d.len[0] + r0 || f < -d.len[1] - r0 || Math.abs(r) > d.hw + r0) return;
        c.down = true; R.hits++;
        c.vx = S.vx * 0.8 - fz * Math.sign(r) * 1.5; c.vz = S.vz * 0.8 + fx * Math.sign(r) * 1.5; c.yaw = Math.atan2(c.vx, -c.vz);
        ui.toast(`Cone: +${CONE_S} s`, 1200);
        audio.noise({ dur: 0.12, gain: 0.12, filter: 'bandpass', f: 700, q: 1.5, attack: 0.003 });
      } else if (c.tip < Math.PI / 2 || Math.hypot(c.vx, c.vz) > 0.2) {
        const k = Math.exp(-2.5 * dt);
        c.tip = Math.min(Math.PI / 2, c.tip + 9 * dt);
        if (h(c.px + c.vx * dt, c.pz + c.vz * dt) > -99) { c.px += c.vx * dt; c.pz += c.vz * dt; }
        c.vx *= k; c.vz *= k;
        place(c, i);
      }
    });
  }
  const MUDC = look.lin('#4F3B29'), WATC = look.lin('#6B5540'), DUST = look.lin('#A67C4E'), rnd = (a) => (Math.random() - 0.5) * a;
  function spray(n, kind, c, up, size, life) {   // from the four wheels, sideways and up
    const fx = Math.sin(S.yaw), fz = -Math.cos(S.yaw);
    while (n-- > 0) {
      const w = (Math.random() * 4) | 0, a = w % 2 ? S.d.hx : -S.d.hx, f = w < 2 ? 0.75 : -0.75;
      T?.fx(kind, S.x - fz * a + fx * f, S.y + 0.2, S.z + fx * a + fz * f, S.vx * 0.5 - fz * a * 2 + rnd(2), up * (0.4 + Math.random()), S.vz * 0.5 + fx * a * 2 + rnd(2), life, size * (0.5 + Math.random()), c);
    }
  }
  function feel(dt) {   // mud on the car, what flies off the wheels, and the sounds
    const f = S.air ? null : under(S.x, S.z, S.y), v = Math.abs(S.vf), wet = f === SURF.mud || f === SURF.firm, water = f === SURF.water;
    R.mud = Math.min(1, Math.max(0, R.mud + dt * (f === SURF.mud ? 0.3 : f === SURF.firm ? 0.15 : water ? -0.4 : 0)));
    V.mud = R.mud;
    if (water && R.was !== SURF.water) audio.noise({ dur: 0.5, gain: 0.14, filter: 'bandpass', f: 900, q: 0.6 });
    R.was = f;
    if ((wet || water) && v > 0.5) {   // by time, not by frame: 220 places for everything that flies
      R.puff += dt * (ctx.quality.name === 'low' ? 90 : 150);
      spray(R.puff | 0, 4, water ? WATC : MUDC, 1.5 + 0.35 * v, 0.08, 0.9); R.puff %= 1;
      if ((R.snd -= dt) < 0) { R.snd = 0.15; audio.noise({ dur: 0.18, gain: 0.05, filter: 'lowpass', f: 320 }); }
    } else if (f && v > 5 && (R.puff += dt * 12) >= 1) { R.puff = 0; spray(1, 0, DUST, 0.4, 0.35, 0.8); }
    if (S.air) R.air += dt; else { if (R.air > 0.35) spray(8, 0, DUST, 0.8, 0.5, 0.9); R.air = 0; }
  }
  function hud() {
    const b = G.get('baja').best, pen = total() - R.t;
    ui.panel('baja', `<div class="rb-k">Baja · Lap ${Math.min(LAPS, R.laps.length + 1)}/${LAPS}</div><b style="font-size:22px">${G.fmt(total())}</b><div>Gate ${(R.gate % NG) + 1}/${NG}${pen ? ` · +${Math.round(pen)} s` : ''}</div><div class="rb-k">${b == null ? G.targets('baja') : `Best ${G.fmt(b)}`}${ctx.isTouch ? '' : ' · R: last gate'}</div>`);
  }
  function update(dt) {
    if (!R.on) return;
    if (A.mode !== MODE) { stop(); ui.toast('Baja race over: you left the car.'); return; }
    if (inside(S.x, S.z) < -40) { stop(); ui.toast('Baja race over: you left the course.'); return; }
    if (!G.live) return;
    if (G.counting > 0) { S.x = R.at.x; S.z = R.at.z; S.yaw = R.at.yaw; S.vx = S.vz = 0; return; }
    R.t += dt;
    knock(dt);
    feel(dt);
    progress(dt);
    if (!R.on) return;
    R.slow = Math.abs(S.vf) < 0.4 && Math.abs(S.thr) > 0.3 ? R.slow + dt : 0;
    if (Math.max(R.slow, R.lost) > 3) { R.slow = R.lost = -6; ui.toast(`${ctx.isTouch ? 'BACK' : 'R'} puts you back at the last gate: +${CREW_S} s.`, 2600); }
    if (R.t > LIMIT && !R.party) { done(null); return; }
    if ((R.hud -= dt) <= 0) { R.hud = 0.1; hud(); }
  }
  return { start, stop, back, update, h, state: R, get on() { return R.on; } };
}
