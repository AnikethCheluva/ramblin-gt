// The plans of McCamish Pavilion and State Farm Arena, seen from inside: where everything stands, as numbers. No drawing here, so
// test/arenas.test.js can walk through them. bowl.js builds both from these tables.
// Room frame: origin = the centre spot of the court, +x along it, +z away from the benches, y = 0 on the floor, metres.
// Court: NBA rule 1 and the NCAA's. McCamish: the seating chart and photographs of 2012 to 2025. State Farm Arena: the arena's own maps
// of 2026, fitted to our building. The heights inside both are chosen: no section drawing was found.

export const COURT = { x: 14.326, z: 7.62, rim: 12.725, rimY: 3.048, rimR: 0.2286, board: 13.106, ft: 8.534, circle: 1.829, small: 1.219 };

// A rounded rectangle a x b (half sizes, corner radius r), walked from (a, 0) over +z. at(s, d): s metres along it, d metres outside it.
export function roundRing(a, b, r) {
  const X = a - r, Z = b - r, arc = r * Math.PI / 2, q = Z + arc + X, len = 4 * q;
  const at = (s, d = 0) => {
    s = ((s % len) + len) % len;
    const k = Math.min(3, Math.floor(s / q)), t = k & 1 ? q - (s - k * q) : s - k * q, w = (t - Z) / r;
    const [x, z] = t <= Z ? [a + d, t] : t < Z + arc ? [X + (r + d) * Math.cos(w), Z + (r + d) * Math.sin(w)] : [X - (t - Z - arc), b + d];
    return [k === 1 || k === 2 ? -x : x, k > 1 ? -z : z];
  };
  const find = (x, z) => {                                    // the other way round: { s, d }
    const u = Math.abs(x) - X, v = Math.abs(z) - Z, k = x >= 0 ? (z >= 0 ? 0 : 3) : z >= 0 ? 1 : 2;
    const [t, d] = u > 0 && v > 0 ? [Z + r * Math.atan2(v, u), Math.hypot(u, v) - r] : u - v > 0 ? [Z + v, u - r] : [Z + arc - u, v - r];
    return { s: k & 1 ? (k + 1) * q - t : k * q + t, d };
  };
  return { len, q, corner: (i) => (i & 1 ? (i + 1) * q - Z - arc / 2 : i * q + Z + arc / 2), at, find };   // corner i: +x+z, -x+z, -x-z, +x-z
}

// Aisles of the lower bowl: one quarter [front x, front z, back x, back z, tunnel] from the +x end to the +z side, mirrored three times.
// Section i lies between aisle i and i + 1, straight from one to the other.
const quarters = (Q) => {
  const q = (x, z) => Q.filter((p) => z > 0 || p[1]).map(([a, b, c, d, t]) => ({ f: [a * x, b * z], b: [c * x, d * z], tunnel: !!t }));
  return [...q(1, 1), ...q(-1, 1).reverse(), ...q(-1, -1), ...q(1, -1).reverse()];
};
export const rowY = (T, k) => T.y + T.rise * k + T.grow * k * (k - 1) / 2;

// Upper tiers: n rows, the first one d behind the ring, at height y; `under` is the flat ceiling below them. spans: [s0, s1, sections, the
// first one's number, letter before it]. Gaps between the spans are where the stairs are.
// towers: stairs in a gap. flights [u0, u1, d0, d1, y0, y1]: u along the ring from the middle of the corner. landings [u0, u1, d0, d1, y].
const mcc = roundRing(39.7, 33.1, 24.6), sfa = roundRing(43.1, 35.1, 26.7);

export const MCCAMISH = (() => {
  const low = { n: 24, y: 0.45, rise: 0.2, grow: 0.009, first: 106, base: 100, aisles: quarters([[18.6, 4.4, 39.7, 8.5], [15.8, 10.15, 32.5, 25.9], [11.05, 12, 15.1, 33.1], [5, 12, 5, 33.1]]) };
  const con = { y: rowY(low, low.n), d: 7 }, c = mcc.corner(1), g = 8, lobbyS = mcc.find(-30.3, -41.1).s;
  return {
    key: 'mccamish', name: 'McCamish Pavilion', frame: { x: 421, z: -667, rot: 0 }, ring: mcc, low, con,
    lane: 1.829, three: 6.75, side: 6.601, wood: [17.2, 10.4],
    tiers: [{ n: 5, d: 0.9, tread: 0.84, y: 10.65, rise: 0.42, grow: 0, back: con.d, under: 10.3, parapet: 0.45, spans: [[c + g, c - g + mcc.len, 16, 212, '']] }],
    towers: [{ c, g, flights: [[1.2, 5.6, 4.6, 6.8, con.y, 10.65], [-1.2, -5.6, 4.6, 6.8, con.y, 10.65]], landings: [[5.6, g, 0.9, 7.2, 10.65], [-g, -5.6, 0.9, 7.2, 10.65]] }],
    lobby: { s0: lobbyS - 10, s1: lobbyS + 10, d: con.d, y: con.y, depth: 12, h: 6.2, doors: [0] },
    board: { w: 6, d: 6, cut: 1.1, y0: 10.5, y1: 14.7 }, top: 30.4,
    doors: [[381.06, -721.05, -7.68, -0.891]],
  };
})();

export const ARENA = (() => {
  const low = { n: 27, y: 0.45, rise: 0.2, grow: 0.01, first: 103, base: 101, vom: 11, hw: 1.6,
    aisles: quarters([[20.4, 0, 43.1, 0], [20.4, 8.4, 43.1, 8.4], [19.23, 11.23, 35.28, 27.28, 1], [16.4, 12.4, 16.4, 35.1], [9.9, 12.4, 9.9, 35.1], [3.3, 12.4, 3.3, 35.1]]) };
  const con = { y: rowY(low, low.n), d: 6 }, walk = { y: 14.3, d0: 7.3, d1: 13 }, g = 5.5, c = [0, 1, 2, 3].map(sfa.corner), L = sfa.len;
  const up = 17.4;
  return {
    key: 'arena', name: 'State Farm Arena', frame: { x: 78.2, z: 1928, rot: -0.8433 }, ring: sfa, low, con, walk,
    lane: 2.438, three: 7.239, side: 6.706, wood: [16.5, 9.8],
    tiers: [
      { n: 6, d: 1.9, tread: 0.9, y: 12.2, rise: 0.35, grow: 0, under: 11.9, parapet: 0.3, spans: [[c[3] + g - L, c[0] - g, 7, 2, 'T'], [c[1] + g, c[2] - g, 8, 9, 'T'], [c[2] + g, c[3] - g, 9, 18, 'T']] },
      { n: 14, d: 6.9, tread: 0.84, y: up, rise: 0.45, grow: 0.003, under: 16.9, parapet: 0.3, spans: [[c[3] + g - L, c[0] - g, 5, 201, ''], [c[0] + g, c[1] - g, 6, 206, ''], [c[1] + g, c[2] - g, 5, 213, ''], [c[2] + g, c[3] - g, 8, 219, '']] },
    ],
    towers: c.map((c) => ({ c, g, flights: [[-3.6, 3, 3.6, 5.8, con.y, walk.y], [1.8, -2.6, 6.9, 9, walk.y, up]], landings: [[3, g, 3.6, 6, walk.y], [-g, -2.6, 6.9, 9, up]] })),
    suites: { s0: c[0] + g, s1: c[1] - g, floors: [12.2, 14.8] },
    lobby: { s0: -8.4, s1: 8.4, d: walk.d1, y: walk.y, depth: 22.9, h: 8, doors: [-2.7, -7] },
    board: { w: 13.1, d: 11.6, r: 1.5, y0: 12, y1: 20.46 }, top: 28.5,
    doors: [[131.7, 1984, 41, 2.752], [155.7, 1972.6, 40.6, 2.752]],
  };
})();
