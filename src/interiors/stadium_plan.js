// The plan of Mercedes-Benz Stadium's inside: where everything stands, as numbers. No drawing here, so test/stadium.test.js
// can walk through it.
// Room frame: origin = the middle of the field, +x along the field to the window (compass 80.6), +z to the south stand,
// y = 0 on the field, which is 26 in the world outside (the lidar's balcony, OSM and two solved photos agree within 0.5 m).
// Plan from the stadium's own map of the 100 level (0.2565 m a pixel), heights from the two photos, shell from downtown/stadium.js.
import { CatmullRomCurve3, Vector3 } from 'three';

export const FRAME = { x: -325.7, z: 2128.1, rot: 0.164 }, GROUND = 26;
const C = Math.cos(FRAME.rot), S = Math.sin(FRAME.rot);
export const toLocal = (X, Z) => [(X - FRAME.x) * C - (Z - FRAME.z) * S, (X - FRAME.x) * S + (Z - FRAME.z) * C];
export const toWorld = (x, z) => [FRAME.x + x * C + z * S, FRAME.z - x * S + z * C];
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Floors: the field, the 100 concourse (the plaza outside), the 200 and the 300 concourse.
export const CON = [0, 13.2, 26.12, 32.56];
// Seats. rows, height of the first, rise and depth of a row.
export const LOW = { rows: 37, y: 2, rise: 11.2 / 37, n: 36 };
export const MID = { rows: 12, y: 21.2, rise: 0.41, tread: 0.9, n: 50, first: 201 };
export const TOP = { rows: 26, y: 30.6, rise: 0.49, tread: 0.84, n: 51, first: 301, vom: [4, 10] };   // vom: the rows its doors cut
export const TALL = { y: 13.2, rise: 0.49, tread: 0.8, x: 100, parts: [[-7, 7, 18], [9.4, 19.8, 18], [22.2, 32.5, 14]] };   // 101 to 103 go on up
export const EDGE = 22;         // both upper concourses end this far behind the front of their stands
export const POST = { x: 54.864, half: 2.82, bar: 3.05, top: 13.7 };   // goal posts

// ---------------------------------------------------------------- the outside walls (world numbers of downtown/stadium.js)
const CX = -326, CZ = 2128, REC = 4.5;
const WINGS = [
  [-283.2, 2001.2, -386.2, 2019.8, -345.9, 2000.2], [-402.2, 2020.8, -458.2, 2093.2, -448.2, 2055.8],
  [-468.2, 2100.2, -457, 2190, -476.2, 2153.9], [-457.2, 2193.8, -373, 2249, -419.1, 2237.6],
  [-366.8, 2254.8, -262, 2236, -305.2, 2255.7], [-248.8, 2235.2, -192, 2161, -202.7, 2200.2],
  [-183.2, 2155.8, -194.8, 2068, -175.5, 2102.7], [-193.8, 2061.8, -278.2, 2007.8, -230, 2019.1]];
const STAR = [-269.2, 2022.2, -336.8, 2044.8, -370.2, 2027.8, -394.8, 2077.8, -447.2, 2088.2, -428.2, 2144.2, -447.2, 2169.2, -389.8, 2191.2,
  -380.8, 2235.2, -313.2, 2212.2, -279.2, 2228.8, -255.8, 2179.2, -202.8, 2168.8, -221.8, 2112.2, -203.8, 2087.2, -260.8, 2065.8];
const CROWN = [-359.8, 2083.8, -379.8, 2089.2, -391.8, 2102.2, -390.2, 2120.8, -400.2, 2137.2, -395.8, 2154.2, -381.8, 2160.8, -374.2, 2180.2,
  -362.8, 2185.8, -337.8, 2183.2, -318.2, 2192.2, -305.2, 2189.2, -291.2, 2173.8, -264.8, 2163.2, -258.2, 2154.8, -260.2, 2136.8,
  -250.2, 2123.2, -253.8, 2103.8, -269.8, 2094.8, -275.2, 2077.2, -288.2, 2070.8, -310.8, 2073.8, -333.8, 2065.2, -346.8, 2068.2];
// The petals' rails on the roof: the long trusses run under them.
const RAILS = [[-350, 2037.3, -313.6, 2056.7], [-366, 2042.4, -340, 2055.9], [-282.6, 2038.4, -271.4, 2084], [-269.3, 2043.9, -258.6, 2095.6],
  [-225, 2084.9, -261.7, 2133.4], [-221, 2098.4, -260.3, 2146.3], [-226.9, 2153.4, -291.4, 2168.7], [-234.3, 2167.7, -302.9, 2181.6],
  [-288.6, 2204.9, -344.6, 2178.9], [-305, 2209.9, -360, 2181], [-372, 2209, -385, 2155.6], [-386, 2204, -397, 2151.3],
  [-429.6, 2162.7, -404, 2133.4], [-434.3, 2148.4, -400.7, 2108.4], [-427.9, 2094, -388.6, 2086.3], [-420.3, 2079.9, -375.7, 2071.3]];
const at3 = (x, y, z) => { const [a, b] = toLocal(x, z); return [a, y - GROUND, b]; };
const pairs = (list, y) => Array.from({ length: list.length / 2 }, (_, i) => at3(list[i * 2], y, list[i * 2 + 1]));
export const shell = (() => {
  const W = WINGS.map(([hx, hz, lx, lz, ax, az]) => ({ H: at3(hx, 94.1, hz), L: at3(lx, 85.7, lz), A: at3(ax, 45, az) }));
  const [cx, , cz] = at3(CX, 0, CZ), unit = (x, z) => { const l = Math.hypot(x, z); return [x / l, z / l]; };
  const Q = W.map((w, i) => {                       // the wall on the ground stands REC behind the sill
    const a = W[(i + 7) % 8].A, b = w.A, c = W[(i + 1) % 8].A, n1 = unit(a[2] - b[2], b[0] - a[0]), n2 = unit(b[2] - c[2], c[0] - b[0]);
    const k = REC / (1 + n1[0] * n2[0] + n1[1] * n2[1]), s = n1[0] * (b[0] - cx) + n1[1] * (b[2] - cz) > 0 ? -1 : 1;
    return [b[0] + s * k * (n1[0] + n2[0]), b[2] + s * k * (n1[1] + n2[1])];
  });
  return { W, Q, star: pairs(STAR, 105.9), crown: pairs(CROWN, 112), apex: at3(CX, 120.5, CZ), rails: RAILS.map((r) => [...toLocal(r[0], r[1]), ...toLocal(r[2], r[3])]) };
})();
// A point of wall i (from corner i to i + 1): u metres along it, v metres into the building.
export const walls = shell.Q.map((a, i) => {
  const b = shell.Q[(i + 1) % 8], len = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const n = e[1] * a[0] - e[0] * a[1] > 0 ? [-e[1], e[0]] : [e[1], -e[0]];      // into the building
  const A = shell.W[i].A, B = shell.W[(i + 1) % 8].A;
  return { len, e, n, bays: Math.round(Math.hypot(B[0] - A[0], B[2] - A[2]) / 9), at: (u, v = 0) => [a[0] + e[0] * u + n[0] * v, a[1] + e[1] * u + n[1] * v] };
});

// ---------------------------------------------------------------- gates: the bay of the wall outside each stands in (between two leaning columns)
export const GATES = [[0, 10, 0], [6, 10, 1], [6, 1, 1], [5, 4, 1]].map(([wall, bay, floor], i) => {
  const w = walls[wall], u = w.len * (bay + 0.5) / w.bays, [x, z] = w.at(u), [X, Z] = toWorld(x, z);
  const o = toWorld(x - w.n[0], z - w.n[1]);
  return { n: i + 1, wall, u, floor, x, z, X, Z, yaw: Math.atan2(o[0] - X, Z - o[1]), in: Math.atan2(w.n[0], -w.n[1]) };   // yaw: out, in the world; in: into the room
});

// ---------------------------------------------------------------- the lower bowl: 36 straight sections. Aisle i is the line f -> b; section i lies behind it, clockwise
const Q1 = [[60.5, 6.2, 100, 8.2], [60.5, 18.5, 100, 21], [60.5, 31, 98.5, 34.5], [61, 31, 85, 53], [51, 34.3, 68.3, 60.5], [41, 37.9, 51.7, 67.9],
  [31, 41.5, 35, 75.4], [18.6, 41.5, 21, 75.4], [6.2, 41.5, 7, 75.4]];
const turn = (sx, sz) => Q1.map(([a, b, c, d]) => ({ f: [a * sx, b * sz], b: [c * sx, d * sz] }));
export const aisles = [...turn(1, 1), ...turn(-1, 1).reverse(), ...turn(-1, -1), ...turn(1, -1).reverse()];
export const lowPoint = (i, k) => mix(aisles[(i + 36) % 36].f, aisles[(i + 36) % 36].b, k / LOW.rows);
export const lowName = (i) => 101 + (i + 1) % 36;
// The ends and the corners next to them start at row 8, over the suites and the tunnels.
export const lowFirst = (i) => ([0, 1, 2, 14, 15, 16, 17, 18, 19, 20, 32, 33, 34, 35].includes(i) ? 8 : 0);

// ---------------------------------------------------------------- the line the upper stands, the suites and the concourses follow: round the bowl from
// the window's south side clockwise to its north side. at(s, d): s metres along it, d metres behind it.
export const ring = (() => {
  const q = [[0, 76], [-35.3, 75.9], [-68.8, 61], [-85.6, 53.6], [-99.2, 35], [-100.9, 20]], half = [...q, [-100.9, 0]];
  const pts = [[98.7, 34.8], [85.6, 53.6], [68.8, 61], [35.3, 75.9], ...half, ...[...q].reverse().map(([x, z]) => [x, -z]), [35.3, -75.9], [68.8, -61], [85.6, -53.6], [98.7, -34.8]];
  const curve = new CatmullRomCurve3(pts.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal');
  curve.arcLengthDivisions = 800;
  const len = curve.getLength(), N = 260, P = [], D = [];
  for (let i = 0; i <= N; i++) { const p = curve.getPointAt(i / N); P.push([p.x, p.z]); }
  for (let i = 0; i <= N; i++) {
    let x = 0, z = 0;
    for (let k = -4; k <= 4; k++) { const a = P[Math.max(0, Math.min(N, i + k - 1))], b = P[Math.max(0, Math.min(N, i + k + 1))]; x += a[1] - b[1]; z += b[0] - a[0]; }   // softened over 15 m
    const t = Math.min(1, Math.min(i, N - i) / N * len / 26), l = Math.hypot(x, z), e = t * t * (3 - 2 * t);      // the ends are cut square to the window
    const nx = -x / l * e + 0.996 * (1 - e), nz = -z / l * e + 0.09 * (i < N / 2 ? 1 : -1) * (1 - e), m = Math.hypot(nx, nz);
    D.push([nx / m, nz / m]);
  }
  const at = (s, d = 0) => {
    const f = Math.max(0, Math.min(N, s / len * N)), i = Math.min(N - 1, Math.floor(f)), t = f - i, p = mix(P[i], P[i + 1], t), n = mix(D[i], D[i + 1], t), l = Math.hypot(...n);
    return [p[0] + n[0] / l * d, p[1] + n[1] / l * d];
  };
  // The other way round: where (x, z) lies. Brute force over the line; asked while building only.
  const find = (x, z) => {
    let best = Infinity, s = 0;
    for (let i = 0; i <= N; i++) { const v = (P[i][0] - x) ** 2 + (P[i][1] - z) ** 2; if (v < best) { best = v; s = i; } }
    const n = D[s], d = (x - P[s][0]) * n[0] + (z - P[s][1]) * n[1];
    return { s: s * len / N, d };
  };
  return { len, at, find };
})();
export const sec = (T, j) => ring.len * j / T.n;                            // the aisle before section j of an upper tier
// The same point on the straight line between the two aisles of its section: the stands and floors are straight from aisle to aisle,
// so whatever is cut into them or stands on their edge must be too, or it leaves slits to fall through.
export const chord = (T, s, d) => { const w = ring.len / T.n, j = Math.max(0, Math.min(T.n - 1, Math.floor(s / w + 1e-6))); return mix(ring.at(j * w, d), ring.at((j + 1) * w, d), s / w - j); };
export const isVom = (j) => j % 2 === 1 && j < TOP.n;                        // aisles with a door into the 300 stand

// ---------------------------------------------------------------- stairs. Straight flights: from (u0, y0) to (u1, y1) in the lane w0..w1, through at(u, w)
// Four towers lead from the 100 up to the 200 and the 300 concourse; they hang on the outer edge of the plates, the fourth on
// the bridges in front of the window.
export const BRIDGE = { x0: ring.at(0, 17)[0], x1: ring.at(0, EDGE)[0], z: ring.at(0, EDGE)[1] };
const mid = (x, z) => ring.find(x, z).s;
export const towers = [mid(0, 80), mid(-101, 0), mid(0, -80)].map((s) => (u, w) => ring.at(s + u, EDGE + w)).concat([(u, w) => [BRIDGE.x1 + w, u + 3]]);
export const FLIGHTS = [{ from: 1, u0: -12.5, u1: 12, w0: 1.6, w1: 4.8 }, { from: 2, u0: 12, u1: -1, w0: 5.2, w1: 8.4 }];
export const LANDINGS = [{ floor: 2, u0: 12, u1: 15.6 }, { floor: 3, u0: -4.6, u1: -1 }];      // w from 0 to 8.4
// The hall behind Gate 1, at the height of the field: u along the north-west wall from its west corner, v into the building.
const W0 = walls[0];
export const hall = { u0: 1.5, u1: 66, v1: 24, at: (u, v) => W0.at(W0.len - u, v), flight: { u0: 33, u1: 58, w0: 9.5, w1: 15 }, hole: [40, 58] };
export const steps = (f) => Math.round((CON[f.to ?? f.from + 1] - CON[f.from]) / 0.215);
// The four tunnels to the field and the way from the north-west one to the hall.
export const TUNNEL = { x0: 62, x1: 94.7, z0: 23.5, z1: 28.9, top: 3.9, turn: 89.3 };
export const onHall = (x) => { const a = hall.at(0, hall.v1), b = hall.at(10, hall.v1); return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };   // z of the hall's inner wall

export const PIERS = [[126.2, 32.5, 3.7], [126.2, -32.5, 3.7], [-125, 32.5, 3.4], [-125, -32.5, 3.4], [46, 102.5, 3.2], [46, -102.5, 3.2], [-46, 102.5, 3.2], [-46, -102.5, 3.2]];   // the second carries the boards
export const BOWL = aisles.map((a) => a.b);                                   // the inner edge of the 100 concourse
export const CLUBS = [[-34, 77.5, 34, 96], [-34, -93.5, 34, -77.5]];            // rooms behind the middle of the long sides, closed
export const inside = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > p[1] !== r[j][1] > p[1] && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
