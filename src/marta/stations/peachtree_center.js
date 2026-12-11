// A cavern in the rock: bare gneiss on both sides, smooth pale panels curving up to an egg-crate grid, a duct on posts along each
// track; two escalators at each end up to a balcony; fare halls under the same grid, and four long escalator shafts to the street.
// Plan of the shafts: OpenStreetMap. Banks, balconies and everything seen: photos of 2005 to 2026; the cavern is as much narrower
// than the real one as the island is.
import { END, BED } from '../parts.js';
import { rng, PI, sin, min, max, abs, L, R } from './common.js';

const G = 5, W = 7, SPR = 7.3, VW = 2.9;                                        // hall floor; cavern wall; where the vault starts; half a shaft
const NB = 27, NT = 36, NG = 41.5, NF = 50.5, NR = 77, SB = -38, ST = -47, SF = -50;   // north: foot and top of the bank, end of its landing, balcony front, back of the hall; south: foot, top, balcony front
const granite = '#3B3C3D', tile = '#A9A8A4', white = '#ECECE7', floor = '#7F8080', steel = '#A9ABAA', slate = '#3C444C', conc = '#B4B2A6', lamp = '#FFF6E0', grid = '#A3A29C', dark = '#17171A';

// The four shafts in the order of doors.js: middle, foot, way up along z, length (30 degrees), a stair between two escalators?
const SHAFTS = [[-16.4, 75.5, 1, 56.5, false], [14.6, 62, 1, 48, true], [-20.7, -103.5, -1, 45, false], [19.6, -124.5, -1, 56.5, true]].map(([x, z, s, len, mid]) => ({ x, z, s, len, mid, top: +(G + len * 0.577).toFixed(2) }));
const ROOM = 8.5;                                                               // depth of the street rooms
// Where you stand after coming in from the street, in the order of doors.js; yaw = the way you face. The door is in the
// wall 2.3 m behind that point.
export const hall = SHAFTS.map((q) => ({ x: q.x, y: q.top, z: q.z + q.s * (q.len + ROOM - 2.3), yaw: q.s > 0 ? 0 : PI }));

export default async function build({ p, kit, pause, ...S }) {
  const C = kit.collider, gl = { y: G, h: 1.1, color: steel, glass: true, tint: '#48555A', post: 1.8 }, open = { solid: false };
  // Upright faces on a plane of one x (z0 < z1) or one z (x0 < x1), looking toward d.
  const wx = (x, z0, z1, y0, y1, d, c = tile, k = 'glaze', o) => (d < 0 ? p.wall(x, z0, x, z1, y0, y1, c, k, d < 0 && o?.gap ? { ...o, open: o.gap.map(([a, b, ...q]) => [a - z0, b - z0, ...q]) } : o) : p.wall(x, z1, x, z0, y0, y1, c, k, o?.gap ? { ...o, open: o.gap.map(([a, b, ...q]) => [z1 - b, z1 - a, ...q]) } : o));
  const wz = (z, x0, x1, y0, y1, d, c = tile, k = 'glaze', o) => (d > 0 ? p.wall(x0, z, x1, z, y0, y1, c, k, o?.gap ? { ...o, open: o.gap.map(([a, b, ...q]) => [a - x0, b - x0, ...q]) } : o) : p.wall(x1, z, x0, z, y0, y1, c, k, o?.gap ? { ...o, open: o.gap.map(([a, b, ...q]) => [x1 - b, x1 - a, ...q]) } : o));
  const rail = (ax, az, bx, bz) => kit.railing(ax, az, bx, bz, gl);
  const lamps = (x0, z0, x1, z1, y, n, m) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) p.disc(x0 + (x1 - x0) * (i + 0.5) / n, y, z0 + (z1 - z0) * (j + 0.5) / m, 0.19, lamp); };
  // Round bar between two points of one plane z (or along it).
  const tube = (a, b, r, color = '#9FA19E') => {
    const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), u = abs(d[2]) > 0.9 * l ? [1, 0, 0] : [0, 0, 1], v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]].map((k) => k / l);
    const at = (q, i, k = r) => q.map((c, j) => c + (Math.cos(i * PI / 4) * u[j] + sin(i * PI / 4) * v[j]) * k);
    for (let i = 0; i < 8; i++) p.quad(at(a, i), at(b, i), at(b, i + 1), at(a, i + 1), at(a, i + 0.5, 99), color);
  };

  // Escalators with the yellow of 2026: the edges of the first steps, and a notice inside each outer balustrade.
  const moving = (x, z, y0, y1, yaw, o) => {
    const { lanes = 1, len, w = 1.35 * lanes } = o, n = Math.round((y1 - y0) / 0.2), s = yaw ? 1 : -1;
    p.escalator(x, z, y0, y1, yaw, o);
    for (let i = -1; i < 5; i++) { const y = y0 + (i + 1) * (y1 - y0) / n + 0.016, u = z + s * (max(0, i) * len / n - (i < 0 ? 0.36 : 0)); for (let k = 0; k < lanes; k++) p.quad([x - w / 2 + (k + 0.16) * w / lanes, y, u], [x - w / 2 + (k + 0.84) * w / lanes, y, u], [x - w / 2 + (k + 0.84) * w / lanes, y, u + s * 0.03], [x - w / 2 + (k + 0.16) * w / lanes, y, u + s * 0.03], 'up', '#E3B92F'); }
    for (const k of [-1, 1]) { const X = x + k * (w / 2 - 0.012); p.quad([X, y0 + 0.2, z - s * 0.5], [X, y0 + 0.28, z + s * 0.1], [X, y0 + 0.74, z + s * 0.1], [X, y0 + 0.74, z - s * 0.5], [x, y0 + 0.5, z], '#E8C32E'); }
  };

  // ---------------------------------------------------------------- tracks, platform, rock
  for (const s of [-1, 1]) p.tracks(s < 0 ? -7.9 : 2.7, s < 0 ? -2.7 : 7.9, [s * 4.65], { color: '#2B2824' });
  p.platform(-2.99, 2.99, [-2.99, 2.99], { color: floor, kind: 'slab', warn: '#E3C25A', pale: '#A7A298' });
  await pause();
  for (const s of [-1, 1]) {
    await rock(p, s, SF, NF, pause);
    for (const [a, b, y] of [[-END, SF, G - 0.6], [NF, NR, G - 0.6], [NR, END, SPR]]) wx(s * W, a, b, BED, y, -s, '#77766F', 'tile', { solid: false, ao: [0.45, 0.9] });
    for (const [a, b, h] of [[-END, SF, G - 1], [SF, NF, 11], [NF, NR, G - 1], [NR, END, 11]]) C.box(s * (W + 0.4), (a + b) / 2, 0.8, b - a, { y: BED, h: h - BED, walk: false });
    // the duct on its posts, with the elbows that feed it; under it a thin pipe and the band with the name
    const x = s * 6.63, duct = p.arc(x, 3.08, 0.35, 0.36, 0, 2 * PI, 10);
    for (let i = 1; i < duct.length; i++) p.vault([duct[i - 1], duct[i]], -END, END, [x + (duct[i - 1][0] + duct[i][0] - 2 * x) * 50, 3.08 + (duct[i - 1][1] + duct[i][1] - 6.16) * 50], '#81766A');
    for (let z = -88; z <= 88; z += 5.5) {                        // its legs: flat ducts with round edges that open out under it
      const leg = (w, d) => [[0.14, w], [-d * 0.5, w], [-d, w * 0.62], [-d, -w * 0.62], [-d * 0.5, -w], [0.14, -w]].map(([a, b]) => [x + s * a, z + b]), [A, B] = [leg(0.23, 0.13), leg(0.34, 0.2)];
      for (let i = 1; i < 6; i++) { const [a, b, c, d] = [A[i - 1], A[i], B[i], B[i - 1]], k = [0.72, 0.9, 1, 0.9, 0.72][i - 1], to = [x + (a[0] + b[0] - 2 * x) * 50, 1, z + (a[1] + b[1] - 2 * z) * 50];
        p.quad([a[0], BED, a[1]], [b[0], BED, b[1]], [b[0], 2.35, b[1]], [a[0], 2.35, a[1]], to, '#8B8980', undefined, [k * 0.6, k * 0.6, k, k]); p.quad([a[0], 2.35, a[1]], [b[0], 2.35, b[1]], [c[0], 2.85, c[1]], [d[0], 2.85, d[1]], to, '#8B8980', undefined, [k, k, k * 0.8, k * 0.8]); }
    }
    kit.box(s * 6.5, 2.02, 0, 0.06, 0.06, 2 * END, '#8B8983', { shade: false, bottom: true });
    kit.box(s * 6.47, 1.5, 0, 0.05, 0.22, 2 * END, slate, { shade: false, bottom: true });
    for (let z = -82.5; z <= 83; z += 11) { p.sign(S.name, s * 6.43, 1.61, z, s < 0 ? R : L, 1.25, 0.17, { bg: slate, small: true }); for (const [i, c] of ['#E0343B', '#F0B323'].entries()) p.disc(s * 6.43, 1.61, z - s * (0.72 + i * 0.16), 0.055, c, undefined, s < 0 ? R : L); }
    for (const z of [-44, -36, -22, -8, 6, 20, 34, 46]) { tube([s * 6.7, 3.3, z], [s * 6.75, 3.95, z], 0.26, '#776C60'); tube([s * 6.75, 3.85, z], [s * 7.6, 4.1, z], 0.26, '#776C60'); }
    await pause();
  }

  // ---------------------------------------------------------------- the vault
  // Half its profile from the rock to the grid, and the grid: a flat arch.
  const cove = (s) => [[6.82, 7.22], [6.78, 7.6], [6.55, 7.95], [6.15, 8.26], [5.65, 8.5], [5.1, 8.69], [4.5, 8.85], [3.9, 8.98]].map(([x, y]) => [s * x, y]);
  const crown = Array.from({ length: 7 }, (_, i) => { const x = -3.86 + i * 7.72 / 6; return [x, 9.4 - 0.4 * (x / 3.86) ** 2]; }), full = [[-W, 7.2], ...cove(-1), ...crown, ...cove(1).reverse(), [W, 7.2]];
  // Egg-crate: bars across and along, over a dark void.
  const crate = (pts, z0, z1) => {
    p.vault([[pts[0][0], pts[0][1] - 0.03], ...pts.map(([x, y]) => [x * 1.012, y + 0.13]), [pts.at(-1)[0], pts.at(-1)[1] - 0.03]], max(z0 - 0.4, 0.05 - END), min(z1 + 0.4, END - 0.05), [0, 4], dark);
    const bars = pts.length > 8 ? pts.filter((_, i) => !i || i > 20 || i % 2) : pts, n = Math.round((z1 - z0) / 0.6), q = (z1 - z0) / n, at = pts.slice(1).map((b, i) => Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1])), len = at.reduce((a, b) => a + b, 0), m = Math.round(len / 0.33);
    for (let i = 0; i < n; i++) p.vault(bars, z0 + i * q, z0 + i * q + 0.2, [0, 4], grid);
    const P = (u) => { let i = 0; while (i < at.length - 1 && u > at[i]) u -= at[i++]; const [a, b] = [pts[i], pts[i + 1]], t = u / at[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + 0.015]; };
    for (let i = 0; i <= m; i++) p.vault([P(max(0, len * i / m - 0.06)), P(min(len, len * i / m + 0.06))], z0, z1, [0, 4], grid);
  };
  const tone = [0.9, 1.02, 0.95, 1, 0.96, 1.03, 0.98];
  for (const [a, b] of [[SF, NF], [NR, END]]) {
    crate(crown, a, b);
    await pause();
    for (const s of [-1, 1]) {
      const c = cove(s);                                          // planks along the station, with open joints
      p.vault(c.map(([x, y]) => [x, y + 0.04]), a, b, [0, 3], '#4A4946');
      for (let i = 1; i < c.length; i++) {
        const [u, v] = [c[i - 1], c[i]], k = 0.03, m = (t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
        for (let z = a, j = i; z < b - 0.1; z += 12.6, j += 3) p.vault([m(k), m(1 - k)], z + 0.01, min(b, z + 12.6) - 0.01, [0, 3], '#E2E2DE', undefined, tone[j % 7] * (0.46 + 0.66 * (i / 7) ** 1.4));
      }
      p.flat(min(s * 6.86, s * 7.9), a, max(s * 6.86, s * 7.9), b, 7.7, false, '#100F0F');           // the dark gap over the rock
      for (let z = a + 0.2; z < b - 2; z += 2.5) p.quad([s * 4.02, 8.9, z], [s * 3.86, 8.93, z], [s * 3.86, 8.93, z + 2.4], [s * 4.02, 8.9, z + 2.4], 'down', lamp, 'light');   // the line of light along the grid
      kit.ceiling(min(s * 4, s * W), a, max(s * 4, s * W), b, 7.3);
      for (const z of a === SF ? [a, b - 0.3] : [a]) p.vault(c.map(([x, y]) => [x * 0.988, y - 0.06]), z, z + 0.3, [0, 3], '#E4E4E0');   // their rim, where the hall begins
    }
    kit.ceiling(-4, a, 4, b, 8.85);
    for (let z = a + 2; z < b - 1; z += 3.1) for (const x of [-2.75, 2.75]) p.disc(x, 9.13, z, 0.2, lamp);
    for (let z = a + 4; z < b - 2; z += 7.5) { kit.box(0, 9.2, z, 0.55, 0.14, 0.3, dark, { shade: false, bottom: true, top: false }); for (const x of [-1.3, 1.3]) { kit.box(x, 8.1, z + 2 + x, 0.025, 1.2, 0.025, '#C9C9C5', { shade: false, top: false }); kit.box(x, 8, z + 2 + x, 0.12, 0.12, 0.12, '#E8E8E4', { shade: false, bottom: true, top: false }); } }
    await pause();
  }
  for (const [a, b, band] of [[-END, SF, []], [NF, NR, [[56.6, 61.9], [66.3, 72.2]]]]) {                 // over the halls the grid runs from wall to wall, less a plain band where a passage leaves
    let z = a;
    for (const [u, v] of [...band, [b, b]]) { if (u > z) { crate(full, z, u); await pause(); } if (v > u) p.vault(full, u, v, [0, 4], '#BDBDB8', 'tile'); z = v; }
    for (const s of [-1, 1]) kit.ceiling(min(s * 4, s * W), a, max(s * 4, s * W), b, 7.3);
    kit.ceiling(-4, a, 4, b, 8.85);
    for (let k = a + 2; k < b - 1; k += 3.1) for (const x of [-5.4, -2.75, 2.75, 5.4]) p.disc(x, abs(x) > 4 ? 8.52 : 9.13, k, 0.2, lamp);
    await pause();
  }

  // ---------------------------------------------------------------- decks over the platform
  const deck = (x0, z0, x1, z1, o) => p.deck(x0, z0, x1, z1, G, { color: floor, kind: 'slab', under: '#8E8C85', t: 0.6, ...o });
  const front = (z, x0, x1, d, y = G - 0.7) => wz(z, x0, x1, y, G, d, conc, 'plain', open);
  deck(-W, NF, W, NR); deck(-W, -END, W, SF);
  deck(-5, NT, 1.75, NG, { t: 1.15 }); deck(-5, NG, -1.85, NF, { t: 1.15 }); deck(-1.95, SF, 1.95, ST, { t: 1.15 });   // the landings stand out from the balconies; the north one is joined to its hall by a bridge on the east side
  front(NF, -W, W, -1); front(NR, -W, W, 1); front(SF, -W, W, 1);
  front(NG, -1.85, 1.75, 1, G - 1.15); front(NT, -5, 1.75, -1, G - 1.15); front(ST, -1.95, 1.95, 1, G - 1.15);
  wx(1.75, NT, NG, G - 1.15, G, 1, conc, 'plain', open); wx(-5, NT, NF, G - 1.15, G, -1, conc, 'plain', open); wx(-1.85, NG, NF, G - 1.15, G, 1, conc, 'plain', open);
  for (const s of [-1, 1]) wx(s * 1.95, SF, ST, G - 1.15, G, s, conc, 'plain', open);
  for (const q of [[-5, NT, -5, NF], [-5, NT, -1.6, NT], [1.6, NT, 1.75, NT], [1.75, NT, 1.75, NG], [-1.85, NG, 1.75, NG], [-1.85, NG, -1.85, NF], [-W, NF, -5, NF], [1.7, NF, W, NF], [-W, NR, -1.75, NR], [1.75, NR, W, NR],
    [-W, SF, -1.95, SF], [1.95, SF, W, SF], [-1.95, SF, -1.95, ST], [1.95, SF, 1.95, ST]]) rail(...q);
  C.box(2.7, (NT + NG) / 2 - 1, 2, NG - NT + 2, { y: G, h: 1.1, walk: false });   // a leap at the escalator's newel must not slip through the thin rail
  for (const [a, b] of [[-END, SF - 0.5], [NF + 0.5, NR - 0.5]]) {                                        // from below: a strip of the same grid, with lamps
    const y = G - 0.6;
    p.flat(-2.2, a, 2.2, b, y - 0.01, false, dark);
    for (let z = a; z < b; z += 0.6) p.flat(-2.2, z, 2.2, min(b, z + 0.2), y - 0.04, false, grid);
    for (let i = 0; i <= 13; i++) p.flat(-2.2 + i * 4.4 / 13 - 0.06, a, -2.2 + i * 4.4 / 13 + 0.06, b, y - 0.03, false, grid);
    lamps(-2.6, a, 2.6, b, y - 0.06, 2, Math.round((b - a) / 4.5));
  }
  await pause();

  // ---------------------------------------------------------------- stairs and escalators of the platform
  // A bank from z0 (foot) to z1 (top) between tiled wedges with a black cap, low granite walls at its foot. parts: ['e' | 's', middle, width].
  const bank = (z0, z1, x0, x1, parts) => {
    const s = Math.sign(z1 - z0), len = abs(z1 - z0), yaw = s > 0 ? PI : 0, y = (u) => G * u / len, back = wz;
    for (const [k, x, w] of parts) k === 'e' ? moving(x, z0, 0, G, yaw, { len, lanes: Math.round(w / 1.1), w }) : p.flight(x, z0, 0, G, yaw, { len, w, color: '#A9A79F', tube: '#C2C5C4' });
    for (const x of [x0, x1]) {
      const t = 0.07, d = x === x0 ? -1 : 1;
      for (const q of [-1, 1]) p.quad([x + q * t, 0, z0], [x + q * t, 0, z1], [x + q * t, G + 1.15, z1], [x + q * t, 1.15, z0], [x + q * 9, 2, z0], '#55565A', 'tile', [0.7, 0.7, 1, 1]);
      p.bar([x, 1.2, z0], [x, G + 1.2, z1], 0.2, 0.07, '#1D1E20');
      const [, m, w] = parts.at(d < 0 ? 0 : -1), e = m + d * (w / 2 + 0.06), o = x + d * t;   // solid from the outside up to the handrail, so nobody is pushed through it, and higher than it looks: a leap down the stairs clears any wall
      for (let i = 0; i < 12; i++) C.box((e + o) / 2, z0 + s * len * (i + 0.5) / 12, abs(o - e), len / 12 + 0.02, { y: 0, h: y(len * (i + 1) / 12) + 2.7, walk: false });
      kit.box(x, 0, z0 - s * 0.75, 0.16, 1.02, 1.5, granite, { kind: 'stone', solid: true, walk: false, ao: [0.8, 1] });
    }
    back(z1, x0, x1, 0, G - 0.6, s, '#77766F', 'tile');
    for (const x of parts.length > 1 ? [(x0 + x1) / 2 + (parts[0][2] - parts[1][2]) / 2] : []) kit.box(x, 0, z0 - s * 0.75, 0.16, 1.02, 1.5, granite, { kind: 'stone', solid: true, walk: false, ao: [0.8, 1] });
  };
  bank(NB, NT, -1.6, 1.6, [['e', 0, 2.5]]); bank(SB, ST, -1.6, 1.6, [['e', 0, 2.5]]);
  bank(NG + 0.2, NF, -1.7, 1.6, [['e', -0.78, 1.1], ['s', 0.84, 1.35]]);
  bank(86, NR, -1.65, 1.65, [['e', -0.75, 1.1], ['s', 0.89, 1.35]]);
  await pause();

  // ---------------------------------------------------------------- signs
  // A steel pipe on two posts at the foot of each bank carries the directions, the way out at both ends and two screens.
  const portal = (z, exit, screens) => {
    const y = 3.02, half = 2.95;
    tube([-half, y, z], [half, y, z], 0.1);
    for (const s of [-1, 1]) {
      kit.cyl(s * 1.78, 0, z, 0.1, y, '#9FA19E', { sides: 10, solid: true, walk: false });
      p.hang('EXIT  ' + exit, s * 2.42, 2.74, z, 0, 0.94, 0.2, 2.74, [], { bg: slate, cap: slate });
      kit.box(s * 0.84, 2.6, z, 1.6, 0.3, 0.12, slate, { shade: false, bottom: true, ao: [1, 1] }); kit.box(s * 0.84, 2.44, z, 1.6, 0.15, 0.1, '#E9E6DC', { shade: false, bottom: true, ao: [1, 1] });
      for (const f of [-1, 1]) {                                  // f: the side it is read from; the arrow points at the track
        const yaw = f < 0 ? 0 : PI, right = s === f, name = s > 0 ? 'Southbound' : 'Northbound';
        p.sign(right ? name + '  →' : '←  ' + name, s * 0.84, 2.75, z + f * 0.07, yaw, 1.42, 0.27, { bg: slate });
        p.sign(s > 0 ? 'To Five Points ... Airport' : 'To Doraville or North Springs', s * 0.84, 2.515, z + f * 0.06, yaw, 1.36, 0.13, { bg: '#E9E6DC', fg: '#1B1D20', small: true });
      }
      if (screens) S.boards.push(...p.board(s * 1.75, 3.54, z, 'ns', s, 3.94));
    }
  };
  portal(NB - 0.3, 'To John Portman Blvd', true); portal(NG - 0.25, 'To John Portman Blvd'); portal(86.4, 'To John Portman Blvd'); portal(SB + 0.3, 'To Ellis Street', true);
  await pause();

  // ---------------------------------------------------------------- things on the platform
  for (const z of [-80, -66, -27, -15, -3, 9, 18, 66]) p.bench(0, z, { color: '#2C2C2D', kind: 'stone', w: 3 });
  for (const z of [-73, -21, 14, 61]) p.bin(0, z, '#8E918F', { r: 0.34 });
  for (const z of [-32, 22.5]) { kit.box(0, 0, z, 0.62, 2.9, 0.22, '#17181A', { solid: true, walk: false, ao: [0.9, 1] }); for (const s of [-1, 1]) p.sign('Directory', 0, 2.5, z + s * 0.125, s > 0 ? PI : 0, 0.58, 0.17, { bg: '#17181A', small: true }); }
  for (const z of [-9, 70]) {                                     // the map on its one post
    kit.cyl(0, 0, z, 0.13, 0.75, '#17181A', { sides: 8 }); C.box(0, z, 1.3, 0.16, { y: 0, h: 2.3, walk: false }); kit.box(0, 0.75, z, 1.34, 1.3, 0.12, '#17181A', { shade: false, bottom: true }); kit.box(0, 2.05, z, 1.34, 0.17, 0.12, '#E9E6DC', { shade: false, ao: [1, 1] });
    for (const s of [-1, 1]) {
      const at = (u) => -s * u, f = z + s * 0.066, yaw = s > 0 ? PI : 0;
      p.sign('Maps and Information', at(-0.16), 2.135, f, yaw, 0.94, 0.14, { bg: '#E9E6DC', fg: '#1B1D20', small: true, serif: true }); p.sign(S.name, 0, 1.92, f, yaw, 1.25, 0.17, { bg: slate, small: true });
      for (const [a, b] of [[-0.6, -0.14], [-0.08, 0.6]]) { kit.box(at((a + b) / 2), 0.83, f, b - a, 0.95, 0.02, '#A9ACAA', { shade: false }); kit.box(at((a + b) / 2), 0.86, f + s * 0.006, b - a - 0.06, 0.89, 0.02, '#D9DBD6', { shade: false }); }
      for (const [a, b, c, d, k] of [[0.2, 0.22, 0.95, 1.68, '#CE242B'], [0.24, 0.26, 0.95, 1.5, '#D4A723'], [0, 0.5, 1.3, 1.32, '#0075B2'], [0.08, 0.42, 1.27, 1.29, '#009D4B'], ...[0, 1, 2, 3, 4, 5].map((i) => [-0.55, -0.24 - 0.07 * (i % 3), 0.95 + i * 0.12, 0.975 + i * 0.12, '#8C9098'])]) p.quad([at(a), c, f + s * 0.02], [at(b), c, f + s * 0.02], [at(b), d, f + s * 0.02], [at(a), d, f + s * 0.02], [0, 1, f + s * 9], k);
    }
  }
  p.endWall(1, -7.9, 7.9, [-4.65, 4.65], 9.6, '#8A8984', 'tile'); p.endWall(-1, -7.9, 7.9, [-4.65, 4.65], G - 0.6, '#77766F', 'tile');
  for (const s of [-1, 1]) for (const k of [-1, 1]) kit.box(k * 0.5, 0, s * (END - 0.03), 0.96, 2.1, 0.06, '#6C6E6E', { shade: false });   // steel doors in the end walls

  // ---------------------------------------------------------------- the fare halls
  const lift = (z, s, d) => {                                     // the lift: a tiled shaft on the centre line, dark granite beside its door
    p.post(0, z, 2.3, 2.2, 0, G - 0.6, '#8F8E89', 'tile'); p.post(0, z, 2.3, 2.2, G, 8.4, '#BDBCB7', 'tile'); p.flat(-1.15, z - 1.1, 1.15, z + 1.1, 8.4, true, '#8F8E89');
    p.lift(0, z + s * 1.1, s > 0 ? PI : 0, 0); p.lift(0, z - d * 1.1, d > 0 ? 0 : PI, G);
    for (const k of [-1, 1]) kit.box(k * 0.96, G, z - d * 1.12, 0.36, 3.4, 0.06, granite, { kind: 'stone', shade: false });
    kit.box(0, 7.75, z - d * 1.14, 0.95, 0.55, 0.06, '#101114', { shade: false, bottom: true });
  };
  lift(54, -1, 1); lift(-54.2, 1, -1);
  // Gates across the hall under curved pipes, steel fences between them. d: the way to the trains along z.
  const row = (z, d, groups, fences) => {
    for (const [x, n, out] of groups) {
      const h = p.gates(x, z, n, L, G);
      const o = x + out * (h + 0.12), i = x - out * (h + 0.1), t = G + 2.36, b = 0.35;   // a pipe up on the outer side and bent over the lanes
      tube([o, G, z], [o, t - b, z], 0.08); tube([o, t - b, z], [o - out * 0.1, t - 0.1, z], 0.08); tube([o - out * 0.1, t - 0.1, z], [o - out * b, t, z], 0.08); tube([o - out * b, t, z], [i, t, z], 0.08);
      kit.box(x, G + 1.98, z, 2.5, 0.28, 0.12, slate, { shade: false, bottom: true });
      p.sign('↑  All Trains', x, G + 2.12, z - d * 0.07, d > 0 ? 0 : PI, 1.5, 0.26, { bg: slate }); p.sign('EXIT', x, G + 2.12, z + d * 0.07, d > 0 ? PI : 0, 0.42, 0.26, { bg: '#F7F2EC', fg: '#D3203F', glow: true });
    }
    for (const [a, b, door] of fences) p.fence(a, z, b, z, G, { door });
  };
  row(56, -1, [[3.66, 3, 1], [-3.66, 3, -1]], [[5.85, W], [-1.5, 1.5]]);
  row(73, 1, [[0, 3, 1]], [[-W, -2.15, 3.2], [2.15, W]]);
  row(-58.2, 1, [[3.66, 3, 1], [-3.66, 3, -1]], [[-W, -5.85], [-1.5, 1.5]]);
  for (const [x, z] of [[-6.4, 56], [6.4, -58.2]]) {              // the attendant's brown booth closes the row
    kit.box(x, G, z, 1.15, 2.15, 1.5, '#5C3A2A', { solid: true, walk: false });
    for (const s of [-1, 1]) kit.box(x, G + 1, z + s * 0.76, 0.8, 0.85, 0.02, '#1A2226', { shade: false });
    kit.box(x, G + 2.15, z, 1.25, 0.1, 1.6, '#3B2A22', { shade: false, bottom: true });
  }
  for (const s of [-1, 1]) {
    wx(s * W, NF, NR, G, SPR + 0.1, -s, tile, 'glaze', { gap: [s > 0 ? [57, 61.5, G, G + 2.25] : [66.7, 71.8, G, G + 2.25]] });
    wx(s * W, -END, SF, G, SPR + 0.1, -s, tile, 'glaze');
  }
  wz(-END, -W, W, G, 9.6, 1, tile, 'glaze', { gap: [[-3.4, 3.4, G, G + 2.6]] });
  for (const [x, z, w, d] of [[-3.7, -END + 0.485, 0.6, 1.03], [3.7, -END + 0.485, 0.6, 1.03], [W - 0.185, 62, 0.43, 0.9], [-W + 0.185, 66.2, 0.43, 0.9]]) p.post(x, z, w, d, G, G + 2.9 - (abs(x) > 6 ? 0.8 : 0), granite, 'stone');
  for (const [x, z] of [[-4, -72], [-3.6, 64.5]]) {               // information stand
    kit.box(x, G, z, 0.85, 2.05, 0.85, '#4A4D50', { solid: true, walk: false });
    for (const a of [0, R, PI, L]) kit.box(x + sin(a) * 0.43, G + 0.55, z - Math.cos(a) * 0.43, 0.68, 1.1, 0.02, '#E9E2CC', { yaw: a, shade: false });
  }
  p.tickets(W - 0.32, -66, L, G, 4); p.tickets(W - 0.32, 66.5, L, G, 3);
  for (const [x, z] of [[5.6, -80], [-5.6, 62.5]]) p.bin(x, z, '#8E918F', { y: G, r: 0.34 });
  await pause();

  // ---------------------------------------------------------------- lobbies at the foot of the shafts
  // Since 2026 the tile is painted white in its dark granite frame, and so is the ceiling; plain grey above; round lamps. gaps: { n, s, e, w: [[from, to, height], ...] }, n = the wall at z1.
  const lobby = (x0, z0, x1, z1, h, gaps, n = 2, m = 2) => {
    p.flat(x0, z0, x1, z1, G, true, floor, 'slab'); C.floor(x0, z0, x1, z1, G, 0.5);
    p.soffit(x0, z0, x1, z1, G + h, '#E0E0DC'); lamps(x0, z0, x1, z1, G + h - 0.02, n, m);
    for (const [k, f] of [['w', (...q) => wx(x1, z0, z1, ...q)], ['e', (...q) => wx(x0, z0, z1, ...q)], ['s', (...q) => wz(z0, x0, x1, ...q)], ['n', (...q) => wz(z1, x0, x1, ...q)]]) {
      const d = k === 'w' || k === 'n' ? -1 : 1, gap = (gaps[k] || []).map(([a, b, t]) => [a, b, G, G + t]);
      f(G, G + 0.16, d, '#2B2D2F', 'plain', { gap }); f(G + 0.16, G + 1.5, d, white, 'glaze', { gap }); f(G + 1.5, G + 1.66, d, '#2B2D2F', 'plain', { gap }); f(G + 1.66, G + h, d, '#A9A8A3', 'plain', { gap });
    }
  };
  const [NE, NW, SE, SW] = SHAFTS, hole = (q) => [q.x - VW, q.x + VW, 2.7];
  lobby(W, 53.5, 18.4, NW.z, 4.2, { e: [[57, 61.5, 2.25]], n: [hole(NW)] }, 3, 2);
  lobby(-20.3, 65.5, -W, NE.z, 4.2, { w: [[66.7, 71.8, 2.25]], n: [hole(NE)] }, 3, 2);
  lobby(-24.6, SE.z, 22.5, -END, 4.2, { n: [[-3.4, 3.4, 2.6]], s: [hole(SE), hole(SW)] }, 8, 2);
  p.lift(18.36, 56, L, G); p.lift(-24.56, -97.5, R, G);           // up to the street
  for (const [t, x, z, yaw] of [['Peachtree St', 9.4, 59.2, R], ['Peachtree St', -9.4, 69.2, L], ['Ellis St', -8, -97.5, L], ['Carnegie Way', 8, -97.5, R]]) p.hang('EXIT  ' + t, x, G + 2.5, z, yaw, 1.5, 0.3, G + 4.2, [], { bg: slate, cap: slate });
  for (const z of [56, -94.5]) for (const x of z > 0 ? [10] : [-13, 13]) p.bench(x, z, { color: '#2C2C2D', y: G, yaw: R, walk: true });
  await pause();

  // ---------------------------------------------------------------- up to the street
  const prof = [[-VW, 0], [-VW, 2.2], ...p.arc(0, 2.2, VW, 1.9, PI, 0, 10).slice(1, -1), [VW, 2.2], [VW, 0]];
  // The shape of a shaft from z0 to z1 with its floor rising from y0 to y1: white tile, then pale panels with thin ribs, a line of light each side.
  const barrel = (x, z0, z1, y0, y1) => {
    const q = prof.map(([a, b]) => [x + a, y0 + b]), dy = y1 - y0, to = [x, y0 + 2], n = Math.round(abs(z1 - z0) / 2.8);
    p.vault(q.slice(0, 2), z0, z1, to, white, 'glaze', 0.95, dy); p.vault(q.slice(-2), z0, z1, to, white, 'glaze', 0.95, dy); p.vault(q.slice(1, -1), z0, z1, to, '#DEDEDA', undefined, 1, dy);
    for (let i = 1; i < n; i++) { const t = i / n, a = 0.98; p.vault(prof.slice(1, -1).map(([u, v]) => [x + u * a, y0 + dy * t + 2.2 + (v - 2.2) * a]), z0 + (z1 - z0) * t - 0.04, z0 + (z1 - z0) * t + 0.04, to.map((c, j) => c + j * dy * t), '#A8A8A3'); for (const k of [-1, 1]) { const X = x + k * 2.745, Y = y0 + dy * t + 2.31, Z = z0 + (z1 - z0) * t; p.quad([X, Y - 0.14, Z - 0.03], [X, Y - 0.14, Z + 0.03], [X, Y, Z + 0.03], [X, Y, Z - 0.03], [x, Y, Z], '#55565A'); } }
    for (const k of [-1, 1]) p.bar([x + k * 2.82, y0 + 2.3, z0], [x + k * 2.82, y1 + 2.3, z1], 0.12, 0.12, lamp, 'light');
  };
  { // the long way to Carnegie Way is vaulted like the shaft behind it
    const x = SW.x; barrel(x, SE.z, SW.z, G, G); p.flat(x - VW, SW.z, x + VW, SE.z, G, true, floor, 'slab'); C.floor(x - VW, SW.z, x + VW, SE.z, G, 0.5); kit.ceiling(x - VW, SW.z, x + VW, SE.z, G + 3.6);
    for (const k of [-1, 1]) C.box(x + k * (VW + 0.25), (SE.z + SW.z) / 2, 0.5, SE.z - SW.z, { y: G - 0.3, h: 4.5, walk: false });
    back(x, SE.z, -1, G + 2.7);
  }
  // What is seen of a lobby's wall from inside a vault (the way up along s): the piece over its opening at z, or over the inner edge of its lintel at e.
  function back(x, z, s, y, e = z) { p.quad([x - VW, y, e], [x + VW, y, e], [x + VW, y + 2, e], [x - VW, y + 2, e], [x, y, e + s * 9], '#8F8E89', 'tile');
    for (const k of [-1, 1]) { const q = (u, v) => [x + k * u, y + v, z + s * 0.02]; p.quad(q(VW + 0.02, -0.5), q(VW + 0.02, 0.02), q(2.74, 0.02), q(2.83, -0.25), [x, y, z - s * 9], '#9B9A95'); }   // the corners between the square opening and the round vault
  }
  for (const { x, z, s, len, mid, top } of SHAFTS) {
    const at = (d) => z + s * d, up = s > 0 ? PI : 0, zz = (a, b) => [min(at(a), at(b)), max(at(a), at(b))], dy = top - G, e = at(len), far = at(len + ROOM), H = 5.2;
    barrel(x, z, e, G, top);
    if (z !== SW.z) { p.flat(x - VW, min(z, at(0.9)), x + VW, max(z, at(0.9)), G + 2.7, false, '#E0E0DC'); for (const k of [-1, 1]) p.disc(x + k * 1.2, G + 2.68, at(0.45), 0.19, lamp); back(x, z, s, G + 2.7, at(0.9)); }
    if (mid) { for (const k of [-1, 1]) moving(x + k * 1.75, z, G, top, up, { len, w: 1.1 }); p.flight(x, z, G, top, up, { len, w: 1.78, rise: 0.185, color: '#A09E97', tube: '#C2C5C4' }); }
    else moving(x, z, G, top, up, { len, lanes: 3, w: 4.6 });
    await pause();
    for (const k of [-1, 1]) {
      p.quad([x + k * 2.58, G + 0.96, z], [x + k * VW, G + 0.96, z], [x + k * VW, top + 0.96, e], [x + k * 2.58, top + 0.96, e], 'up', '#6E6F6D', 'stone');   // the ledge between escalator and wall, granite at its foot
      p.quad([x + k * (VW - 0.02), G, z], [x + k * (VW - 0.02), G, at(1.1)], [x + k * (VW - 0.02), G + 2.2 + 0.63, at(1.1)], [x + k * (VW - 0.02), G + 2.2, z], [x, G + 1, z], granite, 'stone');
      kit.box(x + k * 2.75, G, at(-0.5), 0.3, 1, 1, granite, { kind: 'stone', solid: true, walk: false });
      for (let i = 0; i < 24; i++) C.box(x + k * 3, at((i + 0.5) * len / 24), 0.82, len / 24 + 0.02, { y: G + dy * i / 24 - 1, h: dy / 24 + 6, walk: false });
    }
    for (let i = 0; i < 25; i++) { const [a, b] = zz(i * len / 25, (i + 1) * len / 25); kit.ceiling(x - VW, a, x + VW, b, G + dy * i / 25 + 3.8); }
    // the street room: high, white tile up to the ceiling, and you look down through a concrete arch in a dark granite wall
    const [a, b] = zz(len, len + ROOM), B = 4.6, arch = prof.map(([u, v]) => [x + u, top + v]);
    p.flat(x - B, a, x + B, b, top, true, floor, 'slab'); C.floor(x - B, a, x + B, b, top, 0.5);
    p.soffit(x - B, a, x + B, b, top + H, '#E0E0DC'); lamps(x - B, a, x + B, b, top + H - 0.02, 3, 2);
    for (const [y0, y1, c, kind] of [[0, 0.16, '#2B2D2F', 'plain'], [0.16, H, white, 'glaze']]) {
      for (const k of [-1, 1]) wx(x + k * B, a, b, top + y0, top + y1, -k, c, kind);
      wz(far, x - B, x + B, top + y0, top + y1, -s, c, kind);
    }
    wz(e, x - B, x + B, top, top + 2.2, s, '#4A4B4C', 'stone', { gap: [[x - VW, x + VW, top, top + 2.2]] });
    for (const k of [-1, 1]) wz(e, k < 0 ? x - B : x + VW, k < 0 ? x - VW : x + B, top + 2.2, top + H, s, '#4A4B4C', 'stone', open);
    p.spandrel(arch.slice(1, -1), e, far, top + H, '#4A4B4C', 'stone');
    for (let i = 1; i < arch.length; i++) {                       // the ring, standing 0.3 m out
      const out = ([u, v], k = 0.34) => { const l = Math.hypot(u - x, max(0, v - top - 2.2)) || 1; return [u + (u - x) / l * k, v + max(0, v - top - 2.2) / l * k]; }, [q, r] = [arch[i - 1], arch[i]], [Q, T] = [out(q), out(r)], f = e + s * 0.3;
      p.quad([...q, f], [...r, f], [...T, f], [...Q, f], [x, top, far], '#C8C6BC'); p.quad([...q, e], [...r, e], [...r, f], [...q, f], [x, top + 1.5, e], '#A9A79D'); p.quad([...Q, e], [...T, e], [...T, f], [...Q, f], [x + (Q[0] - x) * 50, top + (Q[1] - top) * 50 + 9, e], '#B8B6AC');
    }
    for (const k of [-1, 1]) C.box(x + k * (VW + 0.17), e + s * 0.15, 0.34, 0.3, { y: top - 0.3, h: 3, walk: false });
    await pause();
  }
}

// Bare rock along x = side * W from z0 to z1: ledges that lean out and break back, lit from the line of light above and dark
// underneath and where they lie deep, streaks of white mineral from the top, plates of rock bolts.
async function rock(p, s, z0, z1, pause) {
  const rnd = rng(s > 0 ? 991 : 313), nz = Math.round((z1 - z0) / 0.95), ny = 22, dz = (z1 - z0) / nz, dy = (7.9 - BED) / ny, lump = Array.from({ length: 60 }, () => Array.from({ length: 12 }, rnd));
  const hue = ['#5A4E45', '#544A43', '#5E5249', '#4F4741', '#584D46'];
  const soft = (u, v) => { const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (m, n) => lump[(i + m) % 60][(j + n) % 12]; return (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b; };
  const g = Array.from({ length: nz + 1 }, (_, i) => Array.from({ length: ny + 1 }, (_, j) => {   // [distance from the line, height, z]; the beds of the rock lie aslant
    const jag = (n, k) => (n ? (rnd() - 0.5) * k : 0), bed = j / 4.2 + i / 22 + soft(i / 4 + 9, j / 8) * 1.6, end = i && i < nz;
    return [end ? min(0.88, max(0, soft(i / 4 + j / 14, j / 5.6) * 0.7 + 0.42 * (1 - bed % 1) + rnd() * 0.22 - 0.28)) : 0, BED + (j + jag(j && j < ny, 0.7)) * dy, z0 + (i + (end ? (j % 2 - 0.5) * 0.4 : 0) + jag(end, 0.5)) * dz];
  }));
  const at = ([d, y, z]) => [s * (W + 0.02 + d), y, z];
  let wet = 0, down = 0;
  for (let i = 0; i < nz; i++) {
    if (--wet < 0 && rnd() < 0.12) { wet = 1 + Math.floor(rnd() * 5); down = 5 + rnd() * 14; }   // a streak of mineral
    for (let j = 0; j < ny; j++) {
      const q = [g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]], up = (q[2][0] + q[3][0] - q[0][0] - q[1][0]) / 2 / dy, side = (q[1][0] + q[2][0] - q[0][0] - q[3][0]) / 2 / dz;   // how far it leans back, and turns
      const lit = max(0.22, 0.5 + 0.62 * up + 0.22 * side) * (0.62 + 0.5 * j / ny), pale = wet > 0 && j > ny - down && up > -0.25 && rnd() < 0.55;
      p.quad(...q.map(at), [0, q[0][1], q[0][2]], pale ? ['#8E8778', '#A19A8A', '#7A7163'][Math.floor(rnd() * 3)] : hue[Math.floor(rnd() * 5)], 'carpet', q.map(([d]) => min(1.25, lit * (1.25 - 0.75 * d))));
    }
    if (i % 14 === 13) await pause();
  }
  for (let z = z0 + 2; z < z1 - 1; z += 4.6) for (const y of [1.6 + rnd(), 4.4 + rnd() * 0.6, 6.2 + rnd() * 0.5]) { const x = s * (W - 0.02), q = z + rnd() * 2; p.disc(x, y, q, 0.14, '#5F574C', 'plain', -s * PI / 2); p.disc(x - s * 0.02, y, q, 0.05, '#1D1A18', 'plain', -s * PI / 2); }
}
