// The Atlanta Streetcar: its single-track loop from Centennial Olympic Park to the King Historic District, its twelve
// stops, and two cars you can board, ride and leave like the Stinger buses (src/modules/stingers.js).
//
// Sources. LOOP: OpenStreetMap ways 335295929, 1021044125 and 1388892980 in their direction of travel (2026-12-10,
// simplified to 5 cm). STOPS: the OSM tram_stop nodes; the six platforms OSM draws gave their side, length and width, the
// others are 20 x 2.5 m beside the track (estimated). Measured on photos and the 2024 aerial (research/dt/streets): rails
// in a pale concrete slab 2.6-3.0 m wide, low concrete platforms with a dark red edge, glass shelters with a flat dark
// roof, a dark blue post with the stop's name, thin dark poles with a bracket arm, one contact wire. The car: a Siemens S70
// (24.2 x 2.65 m, two halves on a short middle), blue and grey, plain text only.
// Estimated: the poles' places (about every 33 m, on the pavement side), the wire at 5.8 m, the timetable. Two cars run,
// as in December 2026; really they come about every 15 minutes, here the loop takes 15.4, so one comes every 7.7.
//
// Where a car is follows from the wall clock alone, so every player sees it at the same place. Near the camera it is held
// back by red lights, cars and whoever stands on the rails (c.late, seconds), and makes that up afterwards.
// Half of the loop lies east of the region. That half and the cars are in the campus scene, not in the region's group, and
// npcs.js calls ctx.streetcar.update() every frame, so a ride goes on where downtown is put away.
import * as THREE from 'three';
import { RECT } from '../regions/downtown.data.js';
import { build as signals } from './traffic.js';
import { TRACK_STREETS } from '../modules/outer_roads.js';

export const meta = { key: 'dt_streetcar', name: 'Atlanta Streetcar', osmIds: [] };

export const LOOP = [614.7,1799.2,645.7,1836.6,659.0,1851.8,664.5,1857.8,714.6,1913.5,717.0,1916.2,758.7,1965.4,763.8,1971.0,772.4,1982.1,800.0,2022.8,807.0,2031.6,814.2,2039.8,838.1,2063.4,854.6,2078.3,860.4,2084.0,865.7,2094.4,866.2,2103.8,842.5,2159.1,825.0,2195.8,822.9,2202.0,822.5,2207.5,822.7,2212.1,828.2,2224.3,831.6,2227.4,834.8,2229.5,838.8,2231.4,844.1,2232.7,848.3,2232.9,860.6,2232.9,904.3,2232.1,993.6,2232.6,1034.3,2232.4,1161.6,2234.3,1202.8,2235.2,1390.3,2236.8,1486.9,2237.9,1527.1,2240.2,1575.7,2241.7,1602.9,2242.1,1648.2,2243.0,1657.3,2243.3,1690.5,2243.8,1755.1,2245.0,1782.9,2245.4,1793.5,2245.0,1841.5,2242.7,1917.6,2243.2,1942.2,2243.5,2015.8,2244.8,2099.1,2246.5,2104.3,2246.0,2110.0,2244.7,2117.2,2240.8,2122.6,2235.2,2125.2,2229.9,2126.5,2224.8,2127.1,2217.2,2127.4,2204.6,2127.7,2181.4,2127.9,2146.2,2127.4,2138.6,2126.0,2132.9,2123.5,2128.0,2118.8,2123.2,2113.9,2119.6,2108.4,2117.5,2103.8,2116.7,2098.4,2116.7,2073.8,2116.9,2011.7,2116.1,1941.8,2115.4,1918.6,2115.4,1791.9,2113.6,1763.1,2113.5,1712.6,2113.0,1656.9,2112.3,1580.9,2112.0,1416.4,2110.6,1402.4,2110.5,1395.0,2110.4,1180.3,2109.3,1037.1,2108.7,1028.1,2108.6,968.6,2108.5,915.8,2107.8,899.5,2104.6,892.8,2101.7,885.9,2097.5,877.6,2090.2,864.8,2078.4,846.5,2061.1,834.7,2050.2,832.0,2047.2,830.2,2044.7,827.6,2039.1,826.9,2036.7,826.6,2034.4,826.4,2032.5,826.4,2030.9,826.7,2027.4,827.3,2024.4,829.5,2017.8,855.2,1965.7,872.0,1932.6,896.6,1882.6,901.2,1872.6,903.1,1865.7,903.7,1862.2,904.2,1856.9,904.5,1828.7,904.8,1815.7,903.9,1808.9,901.7,1802.7,898.0,1797.7,894.3,1794.7,891.5,1792.8,888.0,1791.3,883.6,1790.2,880.0,1789.8,875.8,1790.0,860.3,1791.2,830.9,1794.3,822.2,1794.2,816.6,1793.2,809.8,1790.2,807.4,1788.5,804.0,1786.5,800.7,1782.8,781.5,1760.0,731.0,1701.0,702.1,1667.1,697.8,1662.3,695.7,1660.0,692.1,1656.9,688.8,1654.8,686.0,1653.5,682.9,1652.4,668.3,1651.1,656.5,1650.8,637.6,1650.6,631.8,1650.2,625.6,1649.5,604.8,1648.1,518.9,1647.3,515.3,1647.4,511.1,1647.9,507.0,1649.4,502.7,1651.8,499.1,1654.6,494.8,1660.5,492.5,1666.3,491.9,1670.3,491.2,1704.3,491.6,1707.7,492.3,1710.2,493.8,1714.2,496.3,1718.1,500.0,1721.7,503.2,1724.1,506.5,1725.7,510.4,1727.1,542.7,1735.0,552.4,1738.8,565.8,1746.7,576.0,1755.3,609.5,1793.1];
// name, x, z, platform: 1 on the right of travel, -1 on the left; length, width (m)
export const STOPS = [
  ['Luckie at Cone', 645.7, 1836.6, 1, 22, 2.5], ['Park Place', 842.5, 2159.1, 1, 23, 2.5], ['Hurt Park', 1104.3, 2233.4, 1, 30, 4.2],
  ['Sweet Auburn Market', 1602.9, 2242.1, 1, 20, 2.5], ['Edgewood at Hilliard', 1942.2, 2243.5, 1, 20, 2.5], ['King Historic District', 2073.8, 2116.9, 1, 20, 2.5],
  ['Dobbs Plaza', 1712.6, 2113, 1, 20, 2.5], ['Auburn at Piedmont', 1416.4, 2110.6, 1, 22, 2.7], ['Woodruff Park', 846.5, 2061.1, 1, 20, 2.2],
  ['Peachtree Center', 904.5, 1828.7, 1, 22, 2.3], ['Carnegie at Spring', 708.5, 1674.8, 1, 20, 2.5], ['Centennial Olympic Park', 491.5, 1688.2, -1, 20, 2.5],
];
const STEP = 2, CRUISE = 9, ACC = 0.9, DWELL = 22, EPOCH = 1.7e9, CARS = 2;                  // m, m/s (20 mph; its limit is 25), m/s2, s
const HALF = 12.1, HW = 1.325, TRUCK = 7.7, GAP = 1.42, PLAT = 0.35, WIRE = 5.8;            // a car: half length, half width, its truck's distance from the middle
const C = { slab: '#CFC2AC', rail: '#5E5B57', edge: '#7A2F2B', conc: '#B9B4A8', steel: '#8F959A', dark: '#1D2422', roof: '#2B2F33', post: '#16325C', grey: '#C3C8CC', mid: '#8B9298', blue: '#1F5C9E', navy: '#173F70', black: '#17191B', glass: '#1B2329', seat: '#3A4B5C' };
const PAINT = 0, GLASS = 1, SIGN = 2, HEAD = 3, TAIL = 4, LIGHT = 5, DARK = 6;   // DARK: glass with no light behind it
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// The loop every STEP metres: x, z, speed and the time of arrival (s) at each sample, standing DWELL s at the stops.
export function timetable() {
  const n0 = LOOP.length / 2;
  let L = 0;
  const cum = [0];
  for (let i = 0; i < n0; i++) { const j = (i + 1) % n0; L += Math.hypot(LOOP[j * 2] - LOOP[i * 2], LOOP[j * 2 + 1] - LOOP[i * 2 + 1]); cum.push(L); }
  const N = Math.round(L / STEP), ds = L / N, X = new Float32Array(N), Z = new Float32Array(N), V = new Float32Array(N), T = new Float32Array(N + 1);
  for (let i = 0, k = 0; i < N; i++) {
    while (cum[k + 1] < i * ds) k++;
    const f = (i * ds - cum[k]) / (cum[k + 1] - cum[k]), j = (k + 1) % n0;
    X[i] = LOOP[k * 2] + (LOOP[j * 2] - LOOP[k * 2]) * f; Z[i] = LOOP[k * 2 + 1] + (LOOP[j * 2 + 1] - LOOP[k * 2 + 1]) * f;
  }
  const at = (i) => ((i % N) + N) % N;
  for (let i = 0; i < N; i++) {   // the curve over 12 m each way: 0.5 m/s2 sideways
    const a = at(i - 6), b = at(i + 6), h = Math.atan2(X[b] - X[i], Z[b] - Z[i]) - Math.atan2(X[i] - X[a], Z[i] - Z[a]), r = 12 / Math.max(1e-3, Math.abs(Math.atan2(Math.sin(h), Math.cos(h))));
    V[i] = Math.min(CRUISE, Math.max(2.5, Math.sqrt(0.5 * r)));
  }
  const stops = STOPS.map(([name, x, z, side, len, wid]) => {
    let i = 0, bd = 1e9;
    for (let k = 0; k < N; k++) { const d = (X[k] - x) ** 2 + (Z[k] - z) ** 2; if (d < bd) { bd = d; i = k; } }
    V[i] = 0;
    return { name, side, len, wid, i };
  }).sort((a, b) => a.i - b.i);
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < N * 2; i++) V[at(i + 1)] = Math.min(V[at(i + 1)], Math.sqrt(V[at(i)] ** 2 + 2 * ACC * ds));
    for (let i = N * 2; i > 0; i--) V[at(i - 1)] = Math.min(V[at(i - 1)], Math.sqrt(V[at(i)] ** 2 + 2 * ACC * ds));
  }
  const halt = new Uint8Array(N);
  for (const s of stops) halt[s.i] = 1;
  for (let i = 0; i < N; i++) T[i + 1] = T[i] + (halt[i] ? DWELL : 0) + (2 * ds) / (V[i] + V[at(i + 1)]);
  return { N, ds, L, X, Z, V, T, halt, stops, lap: T[N], at };
}

export async function build(ctx) {
  const game = Object.getPrototypeOf(ctx), { ground: G, look, collide, camera } = ctx, A = ctx.avatar, GROUND = game.ground;
  const rest = async () => { if (ctx.due()) await ctx.rest(); };
  lamps = await signals(ctx);
  await game.outerRoads?.bed;   // the streets east of downtown lie there (src/modules/outer_roads.js): the track goes on top
  const R = timetable(), { N, ds, X, Z, V, T, halt, stops, lap, at } = R;
  const inRect = (x, z) => x > RECT[0] && x < RECT[2] && z > RECT[1] && z < RECT[3];
  const top = (x, z) => (inRect(x, z) ? G : GROUND).drawnAt(x, z);
  // the top of the rails: what is drawn there, and never under either edge of the slab
  const Y = new Float32Array(N), DX = new Float32Array(N), DZ = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    if (!(i & 15)) await rest();
    const a = at(i - 1), b = at(i + 1), l = Math.hypot(X[b] - X[a], Z[b] - Z[a]);
    DX[i] = (X[b] - X[a]) / l; DZ[i] = (Z[b] - Z[a]) / l;
  }
  const SLAB = 1.4, YL = new Float32Array(N), YR = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    if (!(i & 15)) await rest();
    YL[i] = top(X[i] + DZ[i] * SLAB, Z[i] - DX[i] * SLAB); YR[i] = top(X[i] - DZ[i] * SLAB, Z[i] + DX[i] * SLAB);
    Y[i] = Math.max(top(X[i], Z[i]), (YL[i] + YR[i]) / 2);
  }
  for (const a of [YL, YR, Y]) {   // a stray kerb or hole of one sample: the middle of three
    const o = a.slice();
    for (let i = 0; i < N; i++) { const p = o[at(i - 1)], q = o[i], r = o[at(i + 1)]; a[i] = Math.max(Math.min(p, q), Math.min(Math.max(p, q), r)); }
  }

  // ---------------------------------------------------------------- geometry
  function Shape() {
    const p = [], n = [], c = [], s = [], lin = {};
    let tris = 0;
    const col = (h) => (lin[h] ||= look.linV(h));
    // a quad a b c d, seen counter-clockwise; uv: [u0, v0, u1, v1] over a-b and a-d; door: how far it slides (m, sign: side)
    const quad = (q, h, kind = PAINT, uv = null, door = 0) => {
      const [a, b, , d] = q, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      let m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const l = Math.hypot(...m) || 1; m = m.map((v) => v / l);
      const k = col(h), U = uv ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] : null;
      for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...q[i]); n.push(...m); c.push(k.x, k.y, k.z); s.push(kind, U ? U[i][0] : door, U ? U[i][1] : 0); }
    };
    // a box in a frame: origin o, right unit (rx, rz) and forward unit (fx, fz); half sizes along right, up, forward
    const box = (o, r, hx, hy, hz, h, kind = PAINT, faces = 'xXyzZ') => {
      const f = [-r[1], r[0]], v = (a, b, d) => [o[0] + r[0] * a * hx + f[0] * d * hz, o[1] + b * hy, o[2] + r[1] * a * hx + f[1] * d * hz];
      const F = { X: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], x: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], y: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], Y: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], z: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], Z: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]] };
      for (const k of faces) quad(F[k].map((q) => v(...q)), h, kind);
    };
    const rod = (a, b, w, h) => {   // a square bar from a to b
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], up = Math.abs(d[1]) > Math.hypot(d[0], d[2]), l = Math.hypot(d[0], d[2]) || 1;
      const u = up ? [w, 0, 0] : [(-d[2] / l) * w, 0, (d[0] / l) * w], v = up ? [0, 0, w] : [0, w, 0], sg = up ? -Math.sign(d[1]) : 1;
      const pt = (e, i, j) => [e[0] + u[0] * i + v[0] * j, e[1] + u[1] * i + v[1] * j, e[2] + u[2] * i + v[2] * j];
      for (const [i0, j0, i1, j1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) quad(sg > 0 ? [pt(a, i0, j0), pt(a, i1, j1), pt(b, i1, j1), pt(b, i0, j0)] : [pt(a, i1, j1), pt(a, i0, j0), pt(b, i0, j0), pt(b, i1, j1)], h);
    };
    return { quad, box, rod, get tris() { return tris; }, done() {
      const g = new THREE.BufferGeometry();
      for (const [k, a, m] of [['position', p, 3], ['normal', n, 3], ['color', c, 3], ['aS', s, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, m));
      g.computeBoundingSphere(); g.computeBoundingBox();
      tris = p.length / 9;
      p.length = n.length = c.length = s.length = 0;   // copied; the running cars keep this function's scope alive
      return g;
    } };
  }

  // ---------------------------------------------------------------- words: the stops' names, and what the cars show
  const cv = document.createElement('canvas'), words = [...stops.map((s) => s.name), 'Atlanta Streetcar', 'Downtown Loop', 'Tickets'];
  cv.width = cv.height = 512;
  const g2 = cv.getContext('2d');
  g2.fillStyle = C.post; g2.fillRect(0, 0, 512, 512);
  g2.fillStyle = '#F2F4F5'; g2.textBaseline = 'middle'; g2.textAlign = 'center';
  words.forEach((t, i) => {
    if (i === words.length - 2) { g2.fillStyle = C.black; g2.fillRect(0, i * 34, 512, 34); g2.fillStyle = '#FFB648'; }
    g2.font = '600 25px "Helvetica Neue", Arial, sans-serif'; g2.fillText(t, 256, i * 34 + 18, 500);
    g2.fillStyle = '#F2F4F5';
  });
  const atlas = new THREE.CanvasTexture(cv);
  atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4;
  const word = (t, w, h) => {   // the middle of its row, as wide as a sign of w x h m shows undistorted
    const i = words.indexOf(t), u = Math.min(0.5, Math.max(g2.measureText(t).width + 8, (34 * w) / h) / 1024);
    return [0.5 - u, 1 - ((i + 1) * 34) / 512, 0.5 + u, 1 - (i * 34) / 512];
  };

  // ---------------------------------------------------------------- track, wire and poles
  const west = Shape(), east = Shape(), in2 = (i) => (inRect(X[at(i)], Z[at(i)]) ? west : east);
  const side = (i, o, y) => { i = at(i); return [X[i] - DZ[i] * o, y, Z[i] + DX[i] * o]; };   // o metres right of the middle
  const yAt = (i, o) => { i = at(i); return Y[i] + (o < 0 ? (YL[i] - Y[i]) * (-o / SLAB) : (YR[i] - Y[i]) * (o / SLAB)); };
  // pieces as long as the street stays flat and straight to 2.5 cm (12 samples at most)
  const bars = [[-SLAB, SLAB, 0.03, C.slab], [-0.79, -0.645, 0.045, C.rail], [0.645, 0.79, 0.045, C.rail]];   // (3 cm: the asphalt may bulge that much between two samples)
  const fits = (a, b) => {
    for (let k = a + 1; k < b; k++) {
      const f = (k - a) / (b - a), x = X[at(a)] + (X[at(b)] - X[at(a)]) * f, z = Z[at(a)] + (Z[at(b)] - Z[at(a)]) * f, i = at(k);
      if (Math.hypot(x - X[i], z - Z[i]) > 0.06) return false;
      for (const W of [YL, Y, YR]) if (Math.abs(W[at(a)] + (W[at(b)] - W[at(a)]) * f - W[i]) > 0.025) return false;
    }
    return true;
  };
  for (let a = 0; a < N;) {
    let b = a + 1;
    while (b < N && b - a < 12 && fits(a, b + 1)) b++;
    b = Math.min(b, N);
    const S = in2(a);
    for (const [l, r, up, h] of bars) S.quad([side(a, l, yAt(a, l) + up), side(a, r, yAt(a, r) + up), side(b, r, yAt(b, r) + up), side(b, l, yAt(b, l) + up)], h);
    const q = [side(a, -2, 0), side(a, 2, 0), side(b, 2, 0), side(b, -2, 0)];
    ctx.treeless.push(new Float32Array(q.flatMap((v) => [v[0], v[2]])));   // no lamp, tree or bin in the cars' way
    a = b;
    await rest();
  }
  // East of downtown no street is drawn under the track: Edgewood and Auburn Avenues, the track in their right lane.
  const ROAD = [[-10.2, '#A9A59B'], [-8.2, '#57585B'], [-4.8, '#57585B'], [-1.95, '#C9A23A'], [-1.8, '#57585B'], [-1.4, ''], [1.4, '#57585B'], [4, '#A9A59B'], [6, '']];
  for (let i = 0, row = null; i <= N; i += 2) {
    await rest();
    const on = in2(i) === east;
    const to = on && ROAD.map(([o]) => { const p = side(i, o, 0); p[1] = clamp(top(p[0], p[2]), Y[at(i)] - 0.8, Y[at(i)] + 0.8) + 0.05; return p; });
    if (row && to) for (let k = 0; k < ROAD.length - 1; k++) if (ROAD[k][1]) east.quad([row[k], row[k + 1], to[k + 1], to[k]], ROAD[k][1]);
    row = to;
  }
  // poles on the pavement: the first free place 2.2 to 8 m beside the track, its kerb side first
  const solid = (x, z, y) => { for (const p of game.collide.shapesAt(x, z)) if (p.top > y + 1 && p.bottom < y + 3) return true; return false; };
  const streets = ctx.world.roads.filter((r) => /^(primary|secondary|tertiary|residential|unclassified|living_street|busway)/.test(r.kind) && !r.tunnel);
  const onStreet = (x, z, near) => near.some((r) => { for (let k = 2, p = r.pts; k < p.length; k += 2) { const ex = p[k] - p[k - 2], ez = p[k + 1] - p[k - 1], t = clamp(((x - p[k - 2]) * ex + (z - p[k - 1]) * ez) / (ex * ex + ez * ez || 1), 0, 1); if (Math.hypot(x - p[k - 2] - ex * t, z - p[k - 1] - ez * t) < r.width / 2 + 0.35) return true; } return false; });
  const outer = game.world.roads.concat(TRACK_STREETS).filter((r) => /^(primary|secondary|tertiary|residential|unclassified)/.test(r.kind) && !r.tunnel && r.pts[0] > 1300 && r.pts[0] < 2300 && r.pts[1] > 1900 && r.pts[1] < 2500);
  const walls = ctx.world.buildings.filter((b) => b.mh < 4 && Math.hypot(b.cx - 850, b.cz - 1950) < 800);
  const inWall = (x, z) => walls.some((b) => { let c = false; const r = b.ring; if (Math.abs(b.cx - x) > 120 || Math.abs(b.cz - z) > 120) return false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; });
  const poles = [];
  const near = (i) => { const x = X[i], z = Z[i]; return (inRect(x, z) ? streets : outer).filter((r) => { for (let k = 0; k < r.pts.length; k += 2) if (Math.abs(r.pts[k] - x) < 90 && Math.abs(r.pts[k + 1] - z) < 90) return true; return false; }); };
  for (let i = 0; i < N - 8;) {
    await rest();
    const list = near(i);
    let hit = null;
    for (const sg of [1, -1]) for (let k = 0; k < 14 && !hit; k++) {   // up to 26 m further on past a junction or a platform
      const j = at(i + k);
      if (stops.some((s) => s.side === sg && Math.abs(s.i - j) * ds < s.len / 2 + 2)) continue;
      for (let o = 2.2; o < 8.2 && !hit; o += 0.5) { const [x, , z] = side(j, o * sg, 0); if (!onStreet(x, z, list) && G.coverAt(x, z) !== 'road' && !inWall(x, z) && !solid(x, z, Y[j])) hit = { i: j, o: o * sg, x, z }; }
    }
    if (hit) { hit.y = (inRect(hit.x, hit.z) ? G : GROUND).surfaceAt(hit.x, hit.z); if (Math.abs(hit.y - Y[hit.i]) < 1.2) poles.push(hit); i = hit.i + Math.round(33 / ds); } else i += 8;
  }
  for (const p of poles) {
    const S = in2(p.i), y = Y[p.i] + WIRE;
    S.rod([p.x, p.y - 0.3, p.z], [p.x, y + 0.9, p.z], 0.075, C.dark);
    const [x, , z] = side(p.i, -Math.sign(p.o) * 0.2, 0);
    S.rod([p.x, y + 0.35, p.z], [x, y + 0.25, z], 0.035, C.dark); S.rod([p.x, y + 0.85, p.z], [x, y + 0.28, z], 0.018, C.dark);
    (inRect(p.x, p.z) ? ctx : game).collide.addCircle(p.x, p.z, 0.12, { top: y, bottom: p.y - 1, id: 'streetcar', walkable: false }, 6);
    ctx.treeless.push(new Float32Array([p.x - 1, p.z - 1, p.x + 1, p.z - 1, p.x + 1, p.z + 1, p.x - 1, p.z + 1]));
  }
  // the wire, over the middle of the track: longer pieces on the straight
  for (let a = 0; a < N;) {
    let b = a + 2;
    const off = (m) => { const f = (m - a) / (b - a); return Math.hypot(X[at(a)] + (X[at(b)] - X[at(a)]) * f - X[at(m)], Z[at(a)] + (Z[at(b)] - Z[at(a)]) * f - Z[at(m)]); };
    while (b < N && b - a < 17 && off((a + b) >> 1) < 0.18) b++;
    b = Math.min(b, N);
    in2(a).rod(side(a, 0, Y[at(a)] + WIRE), side(b, 0, Y[at(b)] + WIRE), 0.014, C.black);
    a = b;
  }

  // ---------------------------------------------------------------- stops
  for (const s of stops) {
    await rest();
    const S = in2(s.i), i = s.i, r = [-DZ[i] * s.side, DX[i] * s.side], f = [DX[i], DZ[i]];   // r: from the track over the platform
    const pt = (o, l) => [X[i] + r[0] * o + f[0] * l, Z[i] + r[1] * o + f[1] * l], col = inRect(X[i], Z[i]) ? ctx.collide : game.collide;
    const y0 = (l) => { const k = i + l / ds, a = Math.floor(k), t = k - a; return Y[at(a)] + (Y[at(a + 1)] - Y[at(a)]) * t + PLAT; };
    const yaw = Math.atan2(f[0], -f[1]), mid = GAP + s.wid / 2;
    s.x = pt(mid, 0)[0]; s.z = pt(mid, 0)[1]; s.y = y0(0);
    for (let l = -s.len / 2; l < s.len / 2 - 0.1; l += s.len / 6) {   // six pieces that follow the street's fall
      const m = l + s.len / 6, q = (o, e, d = 0) => { const p = pt(o, e); return [p[0], y0(e) - d, p[1]]; }, w = GAP + s.wid;
      const face = (a, b, c, d, h) => S.quad(s.side > 0 ? [a, b, c, d] : [b, a, d, c], h);
      face(q(GAP + 0.6, l), q(w, l), q(w, m), q(GAP + 0.6, m), C.conc);
      face(q(GAP, l), q(GAP + 0.6, l), q(GAP + 0.6, m), q(GAP, m), C.edge);
      face(q(GAP, l, 0.6), q(GAP, l), q(GAP, m), q(GAP, m, 0.6), C.conc);
      face(q(w, l), q(w, l, 0.6), q(w, m, 0.6), q(w, m), C.conc);
      if (l < -s.len / 2 + 0.1) face(q(GAP, l, 0.6), q(w, l, 0.6), q(w, l), q(GAP, l), C.conc);
      if (m > s.len / 2 - 0.1) face(q(GAP, m), q(w, m), q(w, m, 0.6), q(GAP, m, 0.6), C.conc);
      const c = pt(mid, (l + m) / 2), y = Math.max(y0(l), y0(m));
      col.addBox(c[0], c[1], s.wid / 2, s.len / 12, yaw, { top: y, bottom: y - 1.2, id: 'streetcar' });
    }
    // shelter: four posts, glass back, dark roof with a lit underside, a bench. Ahead of where you get off (doorSpot), so its roof is not in the camera's way.
    const SH = 5.6, bk = GAP + s.wid - 0.22, hl = 2.6, yb = y0(SH), sp = (o, l) => pt(o, l + SH), at3 = (o, l, y) => { const p = sp(o, l); return [p[0], y, p[1]]; };
    for (const l of [-hl, hl]) { S.rod(at3(bk, l, yb - 0.1), at3(bk, l, yb + 2.5), 0.04, C.steel); S.rod(at3(bk - 1.25, l, yb - 0.1), at3(bk - 1.25, l, yb + 2.5), 0.04, C.steel); }
    S.box(at3(bk - 0.62, 0, yb + 2.56), r, 1.0, 0.06, hl + 0.35, C.roof);
    const under = [[-1.5, -hl], [0.2, -hl], [0.2, hl], [-1.5, hl]].map(([o, l]) => at3(bk + o, l, yb + 2.49));
    S.quad(s.side > 0 ? [under[1], under[0], under[3], under[2]] : under, C.grey, LIGHT);
    S.box(at3(bk, 0, yb + 1.25), r, 0.02, 0.95, hl, '#7F97A0', PAINT, 'xXy');
    S.box(at3(bk - 0.4, 0, yb + 0.44), r, 0.2, 0.04, 1.3, C.steel, PAINT, 'xXyzZ');
    S.box(at3(bk - 0.3, hl + 1.1, yb + 0.85), r, 0.22, 0.85, 0.3, C.navy);                       // ticket machine
    const c = sp(bk, 0); col.addBox(c[0], c[1], 0.06, hl, yaw, { top: yb + 2.6, bottom: yb - 0.3, id: 'streetcar:shelter', walkable: false });
    const tm = sp(bk - 0.3, hl + 1.1); col.addBox(tm[0], tm[1], 0.22, 0.3, yaw, { top: yb + 1.7, bottom: yb - 0.3, id: 'streetcar:shelter', walkable: false });
    // name post: the name upright on both long faces
    const pl = -hl - 1.6, pp = at3(bk - 0.1, pl, yb + 1.45), uv = word(s.name, 2.4, 0.28);
    S.box(pp, r, 0.06, 1.45, 0.2, C.post);
    for (const e of [1, -1]) {
      const o = [pp[0] + r[0] * 0.066 * e, pp[2] + r[1] * 0.066 * e], v = (a, y) => [o[0] + f[0] * a, y, o[1] + f[1] * a], k = 0.14 * e * s.side;
      const q = [v(-k, pp[1] - 1.1), v(k, pp[1] - 1.1), v(k, pp[1] + 1.3), v(-k, pp[1] + 1.3)];   // read from the bottom up
      const [u0, v0, u1, v1] = uv, Q = [q[1], q[2], q[3], q[0]];
      S.quad(Q, C.post, SIGN, [u0, v0, u1, v1]);
    }
    const c2 = sp(bk - 0.1, pl); col.addBox(c2[0], c2[1], 0.08, 0.22, yaw, { top: yb + 2.9, bottom: yb - 0.3, id: 'streetcar:shelter', walkable: false });
    const ring = [[0, -1], [1, -1], [1, 1], [0, 1]].flatMap(([o, l]) => pt(GAP - 0.5 + o * (s.wid + 1.5), l * (s.len / 2 + 0.5)));
    ctx.treeless.push(new Float32Array(ring));
  }

  // ---------------------------------------------------------------- half a car: its middle at the origin, its nose at -z
  const B = Shape(), w = HW, z1 = -HALF, zs = -10.5;
  for (const s of [1, -1]) {
    const sideQ = (za, zb, ya, yb, h, kind = PAINT, x = w, door = 0) => {   // za nearer the nose
      const q = [[s * x, ya, zb], [s * x, ya, za], [s * x, yb, za], [s * x, yb, zb]];
      B.quad(s > 0 ? q : [q[1], q[0], q[3], q[2]], h, kind, null, door);
    };
    sideQ(zs, 0, 0.18, 0.42, C.mid); sideQ(zs, 0, 0.42, 1.05, C.grey); sideQ(zs, 0, 1.05, 2.35, C.glass, GLASS); sideQ(zs, 0, 2.35, 2.62, C.blue); sideQ(zs, 0, 2.62, 3.1, C.grey);
    sideQ(zs, 0, 0.42, 0.62, C.blue, PAINT, w + 0.004);
    for (const z of [-9.4, -6.9, -5.3, -2.75, -1.1]) sideQ(z - 0.07, z + 0.07, 1.05, 2.35, C.mid, PAINT, w + 0.004);
    for (const z of [-8.15, -1.95]) {   // two doors a side: a lit opening behind two leaves that slide apart on the platform's side
      sideQ(z - 0.75, z + 0.75, 0.36, 2.4, C.mid, LIGHT, w + 0.006);
      for (const e of [-1, 1]) { sideQ(z + Math.min(0, e * 0.74), z + Math.max(0, e * 0.74), 0.36, 2.4, C.blue, PAINT, w + 0.03, e * s * 0.7); sideQ(z + Math.min(e * 0.1, e * 0.64), z + Math.max(e * 0.1, e * 0.64), 0.6, 2.25, C.glass, GLASS, w + 0.035, e * s * 0.7); }
    }
    sideQ(-4.6, -3.9, 2.4, 2.6, C.black, PAINT, w + 0.008);
    const u = word('Atlanta Streetcar', 2.7, 0.2), q = [[s * (w + 0.009), 2.39, s * 1.35 - 4.1], [s * (w + 0.009), 2.39, -s * 1.35 - 4.1], [s * (w + 0.009), 2.59, -s * 1.35 - 4.1], [s * (w + 0.009), 2.59, s * 1.35 - 4.1]];
    B.quad(q, C.post, SIGN, u);
    // nose: the side runs in to 0.95 m over the last 1.6 m
    const nose = (ya, yb, h, kind = PAINT, rake0 = 0, rake1 = 0) => {
      const q2 = [[s * w, ya, zs], [s * 0.95, ya, z1 + rake0], [s * 0.95, yb, z1 + rake1], [s * w, yb, zs]];
      B.quad(s > 0 ? q2 : [q2[1], q2[0], q2[3], q2[2]], h, kind);
    };
    nose(0.18, 1.1, C.blue); nose(1.1, 2.5, C.glass, DARK, 0, 0.45); nose(2.5, 3.1, C.blue, PAINT, 0.45, 0.8);
    B.box([s * 0.68, 0.86, z1 - 0.01], [1, 0], 0.14, 0.07, 0.02, C.grey, HEAD, 'z'); B.box([s * 0.68, 0.7, z1 - 0.01], [1, 0], 0.14, 0.05, 0.02, C.edge, TAIL, 'z');
    for (const z of [-TRUCK, -0.9]) B.box([s * 0.95, 0.26, z], [1, 0], 0.12, 0.2, 0.95, C.black, PAINT, 'xXzZ');
  }
  B.quad([[0.95, 0.18, z1], [-0.95, 0.18, z1], [-0.95, 1.1, z1], [0.95, 1.1, z1]], C.blue);
  B.quad([[0.95, 1.1, z1], [-0.95, 1.1, z1], [-0.95, 2.5, z1 + 0.45], [0.95, 2.5, z1 + 0.45]], C.glass, DARK);
  B.quad([[0.95, 2.5, z1 + 0.45], [-0.95, 2.5, z1 + 0.45], [-0.95, 3.1, z1 + 0.8], [0.95, 3.1, z1 + 0.8]], C.blue);
  B.quad([[0.75, 2.2, z1 + 0.335], [-0.75, 2.2, z1 + 0.335], [-0.75, 2.47, z1 + 0.42], [0.75, 2.47, z1 + 0.42]], C.black, SIGN, word('Downtown Loop', 1.5, 0.28));
  B.quad([[-w, 3.1, 0], [w, 3.1, 0], [w, 3.1, zs], [-w, 3.1, zs]], C.grey); B.quad([[-w, 3.1, zs], [w, 3.1, zs], [0.95, 3.1, z1 + 0.8], [-0.95, 3.1, z1 + 0.8]], C.grey);
  for (const [z, l] of [[-3, 1.5], [-7.6, 1.8]]) B.box([0, 3.28, z], [1, 0], 0.85, 0.18, l, C.mid);
  B.box([0, 1.62, 0], [1, 0], 1.16, 1.42, 0.42, C.black);                                                             // the bellows
  B.rod([-0.45, 3.1, -0.4], [-0.45, 4.6, -1.5], 0.03, C.dark); B.rod([0.45, 3.1, -0.4], [0.45, 4.6, -1.5], 0.03, C.dark);   // pantograph
  B.rod([-0.45, 4.6, -1.5], [-0.3, WIRE - 0.04, -0.35], 0.025, C.dark); B.rod([0.45, 4.6, -1.5], [0.3, WIRE - 0.04, -0.35], 0.025, C.dark); B.box([0, WIRE - 0.04, -0.35], [1, 0], 0.8, 0.02, 0.12, C.dark);
  await rest();

  // ---------------------------------------------------------------- material: the same for the street and the cars
  const opts = {
    vertexColors: true, uniforms: { uWords: { value: atlas } },
    vertexPars: 'attribute vec3 aS; varying vec3 vS;\n#ifdef USE_INSTANCING\nattribute vec3 aCar;\n#endif',
    vertexMain: `vS = aS;
#ifdef USE_INSTANCING
  if (abs(aS.y) > 0.01 && (aS.x < 1.5)) { float o = aCar.x * step(0.0, aCar.y * sign(position.x)); transformed.z += aS.y * sign(position.x) * o; }   // the door leaves
  if (aS.x > 2.5 && aS.x < 4.5) vS.y = abs(aS.x - 3.0) < 0.5 ? aCar.z : 1.0 - aCar.z;   // head lamps in front, tail lamps behind
#endif`,
    // the track as the streets' layers (ground.js): nearer than the asphalt it lies on, however far off
    vertexWorld: '#ifndef USE_INSTANCING\nwp.xyz = mix(wp.xyz, uCamPos, 0.0015);\n#endif',
    fragmentPars: 'varying vec3 vS; uniform sampler2D uWords;',
    fragmentMain: `
  int k = int(vS.x + 0.5);
  if (k == 1 || k == 6) { vec3 v = normalize(vWorld - cameraPosition); albedo = mix(albedo, vec3(0.30, 0.38, 0.44), 0.55 * pow(1.0 - abs(dot(v, n)), 2.0)); emissive = vec3(0.95, 0.80, 0.55) * (k == 1 ? 0.2 * uNight : 0.0); }
  else if (k == 2) { albedo = texture(uWords, vS.yz).rgb; emissive = albedo * 0.55 * uNight; }
  else if (k == 3) emissive = vec3(1.0, 0.95, 0.85) * vS.y * (0.25 + 2.2 * uNight);
  else if (k == 4) emissive = vec3(0.9, 0.06, 0.04) * vS.y * (0.15 + 1.3 * uNight);
  else if (k == 5) emissive = vec3(1.0, 0.90, 0.70) * (0.04 + 0.6 * uNight);`,
  };
  const mat = look.litMaterial(opts);
  const group = new THREE.Group(), far = new THREE.Group(), track = new THREE.Mesh(west.done(), mat), rest2 = new THREE.Mesh(east.done(), mat);
  group.add(track); ctx.castShadow(track);
  far.add(rest2);
  const carGeo = B.done(), aCar = new THREE.InstancedBufferAttribute(new Float32Array(CARS * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  carGeo.setAttribute('aCar', aCar);
  const cars = new THREE.InstancedMesh(carGeo, mat, CARS * 2);
  cars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  cars.boundingSphere = new THREE.Sphere();
  far.add(cars);
  game.addLayer('streetcar', far);
  game.castShadow(cars);   // (the doors stay shut in the shadow)
  ctx.renderer && await ctx.renderer.compileAsync(far, camera, ctx.scene);

  // ---------------------------------------------------------------- where the cars are
  const list = [];
  for (let k = 0; k < CARS; k++) list.push({ k, late: 0, lost: 0, v: 0, s: 0, j: 0, door: 0, side: 1, dwell: false, x: 0, y: 0, z: 0, half: [0, 1].map(() => ({ on: false, x: 0, y: 0, z: 0, dx: 0, dz: 1, v: 0, ty: { len: HALF + 0.6, hw: HW } })) });
  const ips = { x: 0, y: 0, z: 0 };
  const P = (s, o) => { const f = (((s / ds) % N) + N) % N, i = Math.floor(f) % N, j = (i + 1) % N, t = f - Math.floor(f); o.x = X[i] + (X[j] - X[i]) * t; o.y = Y[i] + (Y[j] - Y[i]) * t; o.z = Z[i] + (Z[j] - Z[i]) * t; return o; };
  // car c by the timetable at wall clock t, c.late seconds behind it
  function pose(c, t) {
    const u = ((((t - EPOCH - c.late) + (c.k * lap) / CARS) % lap) + lap) % lap;
    let a = 0, b = N;
    while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= u) a = m; else b = m; }
    let w2 = u - T[a];
    c.dwell = false; c.door = 0;
    if (halt[a]) {
      c.dwell = w2 < DWELL;
      if (c.dwell) { const e = Math.min(w2 - 1.2, DWELL - 2.2 - w2); c.door = clamp(e / 1.4, 0, 1); }
      w2 = Math.max(0, w2 - DWELL);
    }
    const v0 = V[a], v1 = V[(a + 1) % N], tt = (2 * ds) / (v0 + v1), acc = (v1 - v0) / tt;
    c.s = a * ds + v0 * w2 + 0.5 * acc * w2 * w2; c.v0 = c.dwell ? 0 : v0 + acc * w2;
    let j = stops.findIndex((q) => q.i * ds > c.s + 0.01); if (j < 0) j = 0;   // the next stop
    c.next = j; c.stop = (j + stops.length - 1) % stops.length; c.side = stops[c.stop].side;
    c.eta = ((T[stops[j].i] - u) % lap + lap) % lap;
    P(c.s, ips); c.x = ips.x; c.y = ips.y; c.z = ips.z;
    for (let h = 0; h < 2; h++) {
      const b2 = c.half[h], sg = h ? -1 : 1;
      P(c.s + sg * TRUCK, ips);
      const dx = ips.x - c.x, dy = ips.y - c.y, dz = ips.z - c.z, l = Math.hypot(dx, dz) || 1;
      b2.jx = dx / l; b2.jz = dz / l; b2.pitch = Math.atan2(dy, l);
      b2.x = c.x + b2.jx * (HALF / 2 - 0.1); b2.z = c.z + b2.jz * (HALF / 2 - 0.1); b2.y = c.y + (dy / l) * (HALF / 2);
      b2.dx = b2.jx * sg; b2.dz = b2.jz * sg; b2.v = c.v;
    }
  }

  // ---------------------------------------------------------------- riding
  const ride = { car: null, want: false, place: true }, board = { car: null, pos: new THREE.Vector3() }, wp = new THREE.Vector3();
  const now = () => Date.now() / 1000 + api.skew;
  const esc = (t) => t.replace(/&/g, '&amp;');
  const hiss = () => { if (ctx.audio?.ac) ctx.audio.noise({ dur: 0.5, gain: 0.04, filter: 'highpass', f: 2400, attack: 0.02 }); };
  function doorSpot(c, out, lat) {   // on the platform outside the front car half's rear door
    const h = c.half[0], rx = -h.jz * c.side, rz = h.jx * c.side;
    return out.set(c.x + h.jx * 1.95 + rx * (HW + lat), c.y + PLAT, c.z + h.jz * 1.95 + rz * (HW + lat));
  }
  let hudT = 0;
  function hud(c) {
    const key = ctx.isTouch ? 'EXIT' : 'Q';
    ctx.ui.panel('streetcar', `<div class="rb-k"><span style="display:inline-block;width:9px;height:9px;margin-right:6px;background:${C.blue}"></span>Atlanta Streetcar</div>`
      + `${c.dwell ? `At <b>${esc(stops[c.stop].name)}</b><br>` : ''}Next stop <b>${esc(stops[c.next].name)}</b>${c.dwell ? '' : ` · ${Math.round(c.eta)} s`}`
      + `<div style="opacity:.7">${c.dwell ? `${key}: get off here` : ride.want ? 'Stop requested' : `${key}: get off at the next stop`}</div>`);
  }
  A.modes.set('streetcar', {
    label: 'Streetcar',
    enter() {
      const c = ride.car = board.car; ride.want = false; ride.place = true; hudT = 0;
      A.camYaw = Math.atan2(c.half[0].jx, -c.half[0].jz); A.camPitch = -0.2;
      Object.assign(A.cam, { dist: 18, height: 3.6, fov: 60, shoulder: 0, follow: true });
      hiss(); ctx.ui.toast('Boarded the Atlanta Streetcar', 1800);
    },
    exit() {
      const c = ride.car;
      if (c && ride.place) {
        doorSpot(c, A.pos, 0.75);
        A.pos.y = collideAll.groundAt(A.pos.x, A.pos.z, c.y + 0.9);
        collideAll.resolve(A.pos, 0.36, 1.7);
        const h = c.half[0];
        A.yaw = Math.atan2(-h.jz * c.side, -h.jx * c.side); A.camYaw = Math.atan2(h.jx, -h.jz);
        hiss();
      }
      A.vel.set(0, 0, 0); ride.car = null; ride.want = false;
      ctx.ui.panel('streetcar', null);
    },
    update() {
      const c = ride.car;
      if (!c) { A.setMode('walk'); return; }
      pose(c, now());
      const h = c.half[0];
      A.pos.set(c.x, c.y + 0.4, c.z); A.yaw = Math.atan2(h.jx, -h.jz); A.vel.set(h.jx * c.v, 0, h.jz * c.v);
      if (ride.want && c.dwell && c.door > 0.7) { A.setMode('walk'); return; }
      if (c.dwell !== ride.was) { ride.was = c.dwell; hudT = 0; }
      if ((hudT -= 1) <= 0) { hudT = 15; hud(c); }
    },
  });
  const collideAll = game.collide, riding = () => A.mode === 'streetcar' && ride.car;
  const getOff = () => { if (ride.car?.dwell && ride.car.door > 0.3) A.setMode('walk'); else { ride.want = !ride.want; hudT = 0; } };
  ctx.interact.add({ id: 'streetcar:off', pos: A.pos, r: 4, out: true, label: 'Get off', when: () => riding() && ride.car.dwell, use: getOff });
  ctx.interact.add({ id: 'streetcar:cord', pos: A.pos, r: 4, out: true, label: '', when: () => riding() && !ride.car.dwell, use: getOff });
  ctx.interact.add({ id: 'streetcar:board', pos: board.pos, r: 4, label: 'Board the Atlanta Streetcar', when: () => A.mode === 'walk' && !!board.car, use: () => { if (board.car) A.setMode('streetcar'); } });
  ctx.on('teleport', () => { if (A.mode === 'streetcar') { ride.place = false; A.setMode('walk'); } });

  // ---------------------------------------------------------------- what holds a car back
  const spot = { x: 0, y: 0, z: 0 };
  // metres from the nose to a body (x, z, radius r) on the rails ahead, Infinity if there is none within 34 m
  function ahead(c, x, z, r) {
    if ((x - c.x) ** 2 + (z - c.z) ** 2 > 2500) return Infinity;
    for (let d = HALF - 1; d < HALF + 34; d += 1.5) { P(c.s + d, spot); if ((spot.x - x) ** 2 + (spot.z - z) ** 2 < (HW + r) ** 2) return Math.max(0, d - HALF - r); }
    return Infinity;
  }
  function pushOut(b, p, rad) {
    const ox = p.x - b.x, oz = p.z - b.z, along = ox * b.dx + oz * b.dz, lat = ox * -b.dz + oz * b.dx, px = HW + rad - Math.abs(lat), pz = HALF / 2 + 0.2 + rad - Math.abs(along);
    if (px <= 0 || pz <= 0) return false;
    if (px < pz) { const s = Math.sign(lat) * px; p.x += -b.dz * s; p.z += b.dx * s; } else { const s = Math.sign(along) * pz; p.x += b.dx * s; p.z += b.dz * s; }
    return true;
  }
  const bodies = list.flatMap((c) => c.half), arr = cars.instanceMatrix.array;
  let markT = 0, shown = false;
  // seconds until each car is at stop s, the next one first; 0 while one stands there
  const waits = (s, t = now()) => list.map((c) => { const w = ((T[s.i] - (((t - EPOCH - c.late) + (c.k * lap) / CARS) % lap)) % lap + lap) % lap; return w > lap - DWELL ? 0 : w; }).sort((a, b) => a - b);
  const mins = (w) => (w ? `${Math.ceil(w / 60)} min` : 'now');
  function arrivals(s, w) {
    shown = true;
    const at = (q) => (q ? `${Math.floor(q / 60)}:${String(Math.floor(q % 60)).padStart(2, '0')}` : 'here');
    ctx.ui.panel('streetcar:stop', `<div class="rb-k"><span style="display:inline-block;width:9px;height:9px;margin-right:6px;background:${C.blue}"></span>Atlanta Streetcar</div><b>${esc(s.name)}</b>`
      + w.map((q, k) => `<div style="display:flex;justify-content:space-between;gap:12px"><span>${k ? 'Then' : 'Next streetcar'}</span><b>${at(q)}</b></div>`).join(''));
  }
  function update(dt) {
    const t = now(), cam = camera.position, cw = ctx.state === 'play';
    dt = Math.min(dt, 0.1);
    // the half east of downtown: where you could see it
    far.visible = Math.hypot(Math.max(480 - cam.x, 0, cam.x - 2130), Math.max(1640 - cam.z, 0, cam.z - 2250)) < 520;
    rest2.visible = Math.hypot(Math.max(1400 - cam.x, 0, cam.x - 2130), Math.max(2100 - cam.z, 0, cam.z - 2250)) < 520;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z2 = -Infinity, y0 = Infinity, y1 = -Infinity, best = null, bd = 16;
    for (let k = 0; k < list.length; k++) {
      const c = list[k], seen = (c.x - cam.x) ** 2 + (c.z - cam.z) ** 2 < 360000;
      pose(c, t);
      if (!seen && c !== ride.car) c.late = 0;   // out of sight it is on time again
      else if (!c.dwell) {
        let gap = Infinity, over = Infinity;
        const h = c.half[0], yaw = Math.atan2(h.jx, -h.jz);
        if (cw && A.mode !== 'streetcar' && Math.abs(A.pos.y - c.y) < 3) gap = ahead(c, A.pos.x, A.pos.z, A.mode === 'walk' ? 0.4 : 1.2);
        const W = ctx.wreck; if (W?.pos && Math.abs(W.pos.y - c.y) < 3) gap = Math.min(gap, ahead(c, W.pos.x, W.pos.z, 1.5));
        for (const b of list[(k + 1) % CARS].half) if (Math.abs(b.y - c.y) < 3) gap = Math.min(gap, ahead(c, b.x, b.z, HALF / 2));   // the other car, when the one in front runs very late
        const S = ctx.npcs?.traffic?.list;
        if (S) for (let i = 0; i < S.length; i++) if (S[i].on && Math.abs(S[i].y - c.y) < 3) over = Math.min(over, ahead(c, S[i].x, S[i].z, 1.3));
        const red = ctx.signals ? ctx.signals.stopAhead(c.x + h.jx * HALF, c.z + h.jz * HALF, yaw, c.v, c.y) : Infinity;
        // a car that waits for the streetcar that waits for it: after 15 s with no red light ahead it goes, until it is past, and npcs.js takes the car away
        c.lost = over < 6 && red > 60 ? c.lost + (c.v < 0.3 || c.lost > 15 ? dt : 0) : 0;
        if (c.lost < 15) gap = Math.min(gap, over);
        gap = Math.min(gap, red + 1.5);
        // how fast it may go, against how fast the timetable goes there: the difference is time lost
        const may = gap < Infinity ? Math.sqrt(Math.max(0, 2.4 * (gap - 2))) : Infinity, plan = Math.max(c.v0, 0.3);
        const want = Math.min(may, plan * (c.late > 0 ? 1.25 : 1)), v = clamp(want, c.v - 5 * dt, c.v + 1.3 * dt);
        if (c.late > 0 || v < plan - 0.05) c.late = Math.max(0, c.late + dt * (1 - v / plan));
        c.v = c.late > 0 ? v : c.v0;
      } else { c.v = 0; }
      const draw = far.visible && (c.x - cam.x) ** 2 + (c.z - cam.z) ** 2 < 1.2e6;
      for (let h = 0; h < 2; h++) {
        const b = c.half[h], o = (k * 2 + h) * 16, cp = draw ? Math.cos(b.pitch) : 0, sp = draw ? Math.sin(b.pitch) : 0, fx = b.jx, fz = b.jz, m = draw ? 1 : 0;
        b.on = true;
        arr[o] = -fz * m; arr[o + 1] = 0; arr[o + 2] = fx * m; arr[o + 4] = -fx * sp; arr[o + 5] = cp; arr[o + 6] = -fz * sp;
        arr[o + 8] = -fx * cp; arr[o + 9] = -sp; arr[o + 10] = -fz * cp; arr[o + 12] = c.x; arr[o + 13] = c.y; arr[o + 14] = c.z; arr[o + 15] = 1;
        aCar.array[(k * 2 + h) * 3] = c.door; aCar.array[(k * 2 + h) * 3 + 1] = h ? -c.side : c.side; aCar.array[(k * 2 + h) * 3 + 2] = h ? 0 : 1;
        if (draw) ctx.contact?.add(b.x, b.y, b.z, Math.atan2(b.dx, -b.dz), HW + 0.25, HALF / 2 + 0.2, b.pitch * (h ? -1 : 1));
        if (cw && A.mode !== 'streetcar' && A.mode !== 'wreck' && Math.abs(A.pos.x - b.x) < 12 && Math.abs(A.pos.z - b.z) < 12 && A.pos.y < b.y + 3.2 && A.pos.y > b.y - 1.5 && pushOut(b, A.pos, 0.36)) collideAll.resolve(A.pos, 0.36, 1.7);
        const W = ctx.wreck;
        if (W?.pos && Math.abs(W.pos.x - b.x) < 12 && Math.abs(W.pos.z - b.z) < 12 && Math.abs(W.pos.y - b.y) < 3) { wp.copy(W.pos); if (pushOut(b, wp, 0.9)) W.park(wp, W.yaw); }
      }
      if (draw) { x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); y0 = Math.min(y0, c.y); y1 = Math.max(y1, c.y); z0 = Math.min(z0, c.z); z2 = Math.max(z2, c.z); }
      if (c.dwell && c.door > 0.5 && c !== ride.car) { doorSpot(c, wp, 0.7); const d = Math.hypot(wp.x - A.pos.x, wp.z - A.pos.z); if (d < bd) { bd = d; best = c; board.pos.copy(wp); if (d < 12) board.pos.copy(A.pos); } }
    }
    board.car = bd < 12 ? best : null;   // anywhere along the car while its doors are open
    cars.visible = x1 >= x0;
    if (cars.visible) { cars.boundingSphere.center.set((x0 + x1) / 2, (y0 + y1) / 2 + 2, (z0 + z2) / 2); cars.boundingSphere.radius = Math.hypot(x1 - x0, y1 - y0, z2 - z0) / 2 + 14; }
    cars.instanceMatrix.needsUpdate = aCar.needsUpdate = true;
    if ((markT -= dt) <= 0) {   // the nearest stop on foot, with the wait; the next one while riding
      markT = 0.5;
      let mk = null, d0 = 160;
      if (riding()) { const s = stops[ride.car.next]; mk = { x: s.x, z: s.z, label: `Next stop · ${s.name}`, color: C.blue, kind: 'pin' }; }
      let here = null;
      if (!mk && cw) for (const s of stops) {
        const d = Math.hypot(s.x - A.pos.x, s.z - A.pos.z);
        if (d < d0) { d0 = d; here = s; mk = { x: s.x, z: s.z, label: `Streetcar · ${s.name} · ${mins(waits(s, t)[0])}`, color: C.blue, kind: 'pin', range: 160 }; }
      }
      if (here && d0 < 60 && !ctx.activity && Math.abs(A.pos.y - here.y) < 8) arrivals(here, waits(here, t)); else if (shown) { shown = false; ctx.ui.panel('streetcar:stop', null); }
      if (mk) ctx.markers.set('streetcar:stop', mk); else ctx.markers.delete('streetcar:stop');
    }
  }
  const api = game.streetcar = { update, line: LOOP, waits, mins, bodies, cars: list, stops, ride, pose, lap, skew: 0, stats: { west: west.tris, east: east.tris, half: B.tris, poles: poles.length } };   // skew: seconds added to the clock (tests)
  return group;
}

// The signals' lamps, while downtown is shown.
let lamps = null;
export function update() { lamps?.(); }
