// The city south of the map's edge, z 2640 to 4500: plain boxes, the main roads and the gold dome of the State Capitol,
// to be seen from downtown's roofs, from its tall buildings and from the air. Nobody gets there: no colliders, no shadows.
// One draw call. Places, sizes and roads: OpenStreetMap (tools/south.py); untagged heights are estimates by size.
// The Capitol: its outline from the map, dome 22.9 m across and 72 m to the top (published), the rest by eye.
import { DATA, DOME } from './south.data.js';

const WALL = ['#B9AD9B', '#C9C0AE', '#8E5844', '#9C6A52', '#A7A49C', '#8D9299', '#D2CBBD', '#7F7B74'], ROOF = ['#A9A69E', '#C4C2BB', '#8B8985', '#D6D4CE', '#77736C'];

export async function build(ctx) {
  const { THREE, look, terrain: T } = ctx, pos = [], nor = [], col = [], idx = [], lin = {};
  // the ground out there, as ground.js draws it: the map's edge carried outward, down to the edge's mean height
  const mx = (T.x0 + T.xMax) / 2, mz = (T.z0 + T.zMax) / 2;
  let hm = 0, n = 0;
  for (let i = 0; i < T.nx; i += 4) { hm += T.H[i] + T.H[(T.nz - 1) * T.nx + i]; n += 2; }
  for (let j = 0; j < T.nz; j += 4) { hm += T.H[j * T.nx] + T.H[j * T.nx + T.nx - 1]; n += 2; }
  hm /= n;
  const groundY = (x, z) => {
    const f = (T.zMax - mz) / (z - mz), d = Math.hypot(x - mx, z - mz) * (1 - f), e = T.heightAt(mx + (x - mx) * f, T.zMax - 0.1), a = e + (hm - e) * 0.6;
    return d < 300 ? e + (a - e) * d / 300 : d < 1000 ? a + (hm - a) * (d - 300) / 700 : hm - 12 * (d - 1000) / 1500;
  };
  const quad = (a, b, c, d, m, hex) => {
    const k = (lin[hex] ||= look.linV(hex)), v = pos.length / 3;
    pos.push(...a, ...b, ...c, ...d);
    for (let i = 0; i < 4; i++) { nor.push(...m); col.push(k.x, k.y, k.z); }
    idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
  };
  const box = (x, z, a, b, yaw, y0, y1, wall, roof) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), p = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]);
    p.forEach(([ax, az], i) => { const [bx, bz] = p[(i + 1) % 4], l = Math.hypot(bx - ax, bz - az) || 1; quad([bx, y0, bz], [ax, y0, az], [ax, y1, az], [bx, y1, bz], [(bz - az) / l, 0, (ax - bx) / l], wall); });
    quad(...[3, 2, 1, 0].map((i) => [p[i][0], y1, p[i][1]]), [0, 1, 0], roof);
  };
  const D = new DataView(Uint8Array.from(atob(DATA), (q) => q.charCodeAt(0)).buffer), X = (o) => D.getUint16(o, true) / 10 - 1600, Z = (o) => D.getUint16(o, true) / 10 + 2600;
  const N = D.getUint16(0, true);
  let o = 2;
  for (let i = 0; i < N; i++, o += 8) {
    if (ctx.due()) await ctx.rest();
    const x = X(o), z = Z(o + 2), y = groundY(x, z), q = (i * 2654435761) >>> 0;
    box(x, z, D.getUint8(o + 4) / 2, D.getUint8(o + 5) / 2, D.getUint8(o + 6) / 256 * Math.PI, y - 6, y + D.getUint8(o + 7) / 2, WALL[(q >>> 8) % 8], ROOF[(q >>> 12) % 5]);
  }
  while (o < D.byteLength) {
    if (ctx.due()) await ctx.rest();
    const n = D.getUint8(o), w = D.getUint8(o + 1) / 2; o += 2;
    for (let i = 0; i + 1 < n; i++) {
      const ax = X(o + i * 4), az = Z(o + i * 4 + 2), bx = X(o + i * 4 + 4), bz = Z(o + i * 4 + 6), L = Math.hypot(bx - ax, bz - az) || 1, m = Math.ceil(L / 60), ux = (bz - az) / L * w, uz = (ax - bx) / L * w;
      const at = (t, s) => { const x = ax + (bx - ax) * t, z = az + (bz - az) * t; return [x + ux * s, groundY(x, z) + 0.8, z + uz * s]; };
      for (let k = 0; k < m; k++) quad(at(k / m, 1), at(k / m, -1), at((k + 1) / m, -1), at((k + 1) / m, 1), [0, 1, 0], '#6A6A6B');
    }
    o += n * 4;
  }
  {
    const [x, z, a, b, yaw] = DOME, y = groundY(x, z), STONE = '#CFC6B4', GOLD = '#D9A520';
    box(x, z, a / 2, b / 2, yaw, y - 6, y + 22, STONE, '#B9B5AB');
    const turn = (P, hex) => { for (let j = 0; j + 1 < P.length; j++) for (let i = 0; i < 16; i++) {
      const c = [i, i + 1].map((k) => [Math.cos(k * Math.PI / 8), Math.sin(k * Math.PI / 8)]), [r0, y0] = P[j], [r1, y1] = P[j + 1], at = ([p, q], r, h) => [x + p * r, y + h, z + q * r], l = Math.hypot(r1 - r0, y1 - y0), g = Math.cos((i + 0.5) * Math.PI / 8), f = Math.sin((i + 0.5) * Math.PI / 8);
      quad(at(c[1], r0, y0), at(c[0], r0, y0), at(c[0], r1, y1), at(c[1], r1, y1), [g * (y1 - y0) / l, (r0 - r1) / l, f * (y1 - y0) / l], hex);
    } };
    turn([[13, 22], [13, 30], [11.5, 30], [11.5, 41], [12.4, 42]], STONE);
    turn([[11.5, 42], [11, 46.5], [9.2, 51], [6.4, 54.6], [2.6, 56.8]], GOLD);
    turn([[2.6, 56.8], [2.4, 63]], STONE);
    turn([[2.6, 63], [1.4, 65.5], [0.5, 67], [0.4, 72]], GOLD);
  }
  const g = new THREE.BufferGeometry();
  for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, look.litMaterial({ vertexColors: true }));
  m.name = 'downtown:south';
  ctx.addLayer('south', m);
  return m;
}
