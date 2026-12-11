// Dark plank-marked concrete, brown pavers and black slats; daylight falls on both track walls through slots from the tall fare hall
// above, and the wall across the northbound track carries reliefs. East of the hall a low passage leads to the buses, and above them
// a covered walk with coloured glass leads to the arts plaza. Plan and steps: OpenStreetMap; heights and looks: photos of 2005 to
// August 2026 (the renewal is still in design: MARTA's project page, 10 December 2026).
import { END, BED } from '../parts.js';
import { rng, arcPts, PI, sin, cos, min, max, abs, L, R } from './common.js';

const W = 8.15, IN = 4.9, T = 3.95, G = 4.8, ROOF = G + 6.5, H0 = -40, H1 = 56;   // track walls; edge of the slab over the island; its slats; hall floor and roof, ends of the hall
const B = 9.4, BX0 = -40, BX1 = -20, BZ0 = -50, BZ1 = 20, CAN = 13.3;             // bus level and its canopy
const P = 13.8, PX0 = -57.7, PX1 = -27, PZ0 = -13, PZ1 = 5, PH = 3.7;             // the walk to the plaza
const conc = '#82817A', dim = '#464541', pale = '#95948D', floor = '#554C44', paver = '#665B51', tilew = '#E4E2DA', steel = '#B4B7B5', lamp = '#FFF1D2', ORANGE = '#CC7022';

// Where you stand after coming in from the street, in the order of doors.js; yaw = the way you face. The door is in the
// wall 2.3 m behind that point.
export const hall = [{ x: 13.7, y: G, z: -5.6, yaw: L }, { x: PX0 + 2.3, y: P, z: -4.2, yaw: R }, { x: -24.3, y: B, z: BZ0 + 2.3, yaw: PI }];

export default async function build({ p, kit, pause, ...S }) {
  const C = kit.collider, open = { solid: false }, glass = { color: steel, glass: true, tint: '#A9CFC2', post: 1.8, h: 1.1 };
  // Upright faces on a plane of one x (z0 < z1) or one z (x0 < x1), looking toward d. gap: openings [[from, to, y0, y1], ...] along it.
  const wx = (x, z0, z1, y0, y1, d, c = conc, k = 'boards', { gap = [], ...o } = {}) => (d < 0 ? p.wall(x, z0, x, z1, y0, y1, c, k, { ...o, open: gap.map(([a, b, ...q]) => [a - z0, b - z0, ...q]) }) : p.wall(x, z1, x, z0, y0, y1, c, k, { ...o, open: gap.map(([a, b, ...q]) => [z1 - b, z1 - a, ...q]) }));
  const wz = (z, x0, x1, y0, y1, d, c = conc, k = 'boards', { gap = [], ...o } = {}) => (d > 0 ? p.wall(x0, z, x1, z, y0, y1, c, k, { ...o, open: gap.map(([a, b, ...q]) => [a - x0, b - x0, ...q]) }) : p.wall(x1, z, x0, z, y0, y1, c, k, { ...o, open: gap.map(([a, b, ...q]) => [x1 - b, x1 - a, ...q]) }));
  const rail = (ax, az, bx, bz, y = G, o = glass) => kit.railing(ax, az, bx, bz, { ...o, y });
  const tubes = (x, z, y, w = 1.25) => p.flat(x - w / 2, z - 0.13, x + w / 2, z + 0.13, y, false, lamp, 'light');
  const rnd = rng(77);

  // ---------------------------------------------------------------- tracks, platform, walls
  for (const s of [-1, 1]) p.tracks(s < 0 ? -W : 3.9, s < 0 ? -3.9 : W, [s * 5.8], { color: '#26231F' });
  p.platform(-4.14, 4.14, [-4.14, 4.14], { color: floor, kind: 'slab', warn: '#B9BBB6', pale: '#9B9484' });
  for (const s of [-1, 1]) p.endWall(s, -W, W, [-5.8, 5.8], T + 0.2, dim, 'boards');
  await pause();
  wx(W, -END, END, BED, T + 0.2, -1, dim, 'boards', { ao: [0.6, 1] });
  const RZ = [-28.5, 41.4];                                      // how far the reliefs reach
  wx(-W, -END, RZ[0], BED, T + 0.2, 1, dim, 'boards', { ao: [0.6, 1] }); wx(-W, RZ[1], END, BED, T + 0.2, 1, dim, 'boards', { ao: [0.6, 1] }); wx(-W, ...RZ, BED, T + 0.2, 1, pale, 'plain', { ao: [0.6, 1] });
  // the orange line with the name: the whole west wall, and the east wall where it has no relief
  const line = (s, a, b) => { kit.box(s * (W - 0.05), 1.72, (a + b) / 2, 0.1, 0.22, b - a, ORANGE, { shade: false, bottom: true }); for (let z = a + 6; z < b - 2; z += 12) p.sign(S.name, s * (W - 0.12), 1.83, z, s < 0 ? R : L, 1.1, 0.19, { bg: ORANGE, small: true }); };
  line(1, -END, END); line(-1, -END, RZ[0] - 1); line(-1, RZ[1] + 1, END);
  await pause();

  // Six groups of eight tall panels over a row of blank ones; two more groups at the height of the hall.
  const east = (z1, y0) => (u, t, d) => [-W + 0.02 + d, y0 + t, z1 - u];
  for (let i = 0; i < 6; i++) { relief(p, east(40.4 - i * 11.5, 1.12), 9.6, 2.98, rng(4242 + i * 97)); await pause(); }
  for (let z = RZ[0] + 1.2; z < RZ[1]; z += 1.2) p.quad([-W + 0.015, BED, z - 0.012], [-W + 0.015, BED, z + 0.012], [-W + 0.015, 1.04, z + 0.012], [-W + 0.015, 1.04, z - 0.012], [0, 0, z], '#4E4A41');
  p.quad([-W + 0.016, 1.04, RZ[0]], [-W + 0.016, 1.04, RZ[1]], [-W + 0.016, 1.07, RZ[1]], [-W + 0.016, 1.07, RZ[0]], [0, 1, 0], '#4E4A41');

  // ---------------------------------------------------------------- the slab over the island and the slots beside it
  // Banks: [x0, x1, foot z, top z, middle cheeks, [kind, middle, width] ...]
  const BANKS = [[-2.33, 2.73, -14.9, -5.6, [0.05], ['e', -1.2, 1.1], ['s', 1.45, 2]], [-1.78, 0.48, 12.6, 4.2, [], ['e', -0.65, 1.1]], [-2.68, 2.68, 45, 35.7, [0], ['s', -1.34, 2.2], ['s', 1.34, 2.2]]];
  const holes = BANKS.map(([a, b, f, t]) => [a, min(f, t), b, max(f, t)]);
  p.soffit(-IN, -END, IN, END, T + 0.12, '#0E0E0F', undefined, holes);
  for (let z = -END, i = 0; z < END - 0.1; z += 0.3, i++) { const beam = i % 23 === 10; p.pieces(-IN, z, IN, z + (beam ? 0.3 : 0.21), holes.map(([a, b, c, d]) => [a, b - 0.3, c, d]), (...q) => p.flat(...q, beam ? T - 0.05 : T, false, beam ? '#4A463F' : '#322F2C')); }   // steel slats across, a beam every seven metres
  for (const s of [-1, 1]) {
    for (const [a, b] of [[-END, H0], [H1, END]]) p.soffit(min(s * IN, s * W), a, max(s * IN, s * W), b, T + 0.2, '#24231F');
    wx(s * IN, -END, END, T - 0.12, s * 1 && G, s, '#5C574D', 'plain', { ...open, ao: [1, 1] });
    p.flat(min(s * (IN - 0.35), s * IN), -END, max(s * (IN - 0.35), s * IN), END, T - 0.12, false, '#4C4840');
    for (let z = -86; z < 90; z += 6.9) if (z > H0 && z < H1) kit.box(s * (IN + W) / 2, T + 0.08, z, W - IN, 0.75, 0.45, '#6E685C', { shade: false, bottom: true });   // beams across the slot
    kit.ceiling(s * IN, -END, s * W, END, T + 0.2);
  }
  const clear = (x, z) => !holes.some(([a, b, c, d]) => x > a - 0.8 && x < c + 0.8 && z > b - 0.3 && z < d + 0.3);
  for (let z = -89, i = 0; z < 90; z += 1.75, i++) for (const x of i % 2 ? [-3.75, -1.25, 1.25, 3.75] : []) if (clear(x, z)) tubes(x, z, T - 0.07);
  for (const x of [-2.5, 2.5]) for (const [a, b] of [[-END, -15.2], [-5.2, 3.8], [13, 35.2], [45.4, END]]) kit.box(x, T - 0.16, (a + b) / 2, 0.12, 0.14, b - a, '#1A1A1B', { shade: false, bottom: true });   // conduits
  await pause();

  // ---------------------------------------------------------------- things that stand on the island
  // Dark joints between the planks, on a face at x (z0 to z1) or at z (x0 to x1) looking toward d.
  const joints = (k, at, a, b, y0, y1, d) => { const X = at + d * 0.008; for (let u = a + 0.1 + rnd() * 0.15; u < b - 0.05; u += 0.2 + rnd() * 0.14) { const e = u + 0.014, t = typeof y1 === 'function' ? y1(u) : y1; k === 'x' ? p.quad([X, y0, u], [X, y0, e], [X, t, e], [X, t, u], [X + d * 9, y0, u], '#45413A') : p.quad([u, y0, X], [e, y0, X], [e, t, X], [u, t, X], [u, y0, X + d * 9], '#45413A'); } };
  // Cheek wall of a bank: planked, level at chest height for `lead` metres in front of the foot, then up with the steps.
  const cheek = (x, f, t, y0, y1, w, lead = 2, out = [], base = y0) => {
    const s = Math.sign(t - f), len = abs(t - f), top = (u) => y0 + 1.12 + (y1 - y0) * max(0, u) / len, n = Math.round(len / 0.55);
    const U = [-lead, ...(lead > 1 ? [-lead / 2] : []), ...Array.from({ length: n + 1 }, (_, i) => len * i / n)];
    for (let i = 1; i < U.length; i++) {
      const [a, b] = [U[i - 1], U[i]], za = f + s * a, zb = f + s * b, k = 0.86 + rnd() * 0.16;
      for (const q of [-1, 1]) p.quad([x + q * w / 2, base, za], [x + q * w / 2, base, zb], [x + q * w / 2, top(b), zb], [x + q * w / 2, top(a), za], [x + q * 9, base, za], conc, undefined, [k * 0.8, k * 0.8, k, k]);
      p.quad([x - w / 2, top(a), za], [x + w / 2, top(a), za], [x + w / 2, top(b), zb], [x - w / 2, top(b), zb], 'up', '#A09E95');
      C.box(x, (za + zb) / 2, w, abs(zb - za) + 0.02, { y: base - 0.3, h: top(b) - base + (out.length && b > 0 ? 1.9 : 0.3), walk: false });   // beside the tracks higher than it looks: a leap down the stairs clears any wall
    }
    for (const q of out) joints('x', x + q * w / 2, min(f - s * lead, t), max(f - s * lead, t), base, (z) => top((z - f) * s), q);
    for (const [u, g] of [[-lead, -1], [len, 1]]) p.quad([x - w / 2, base, f + s * u], [x + w / 2, base, f + s * u], [x + w / 2, top(u), f + s * u], [x - w / 2, top(u), f + s * u], [x, base, f + s * (u + g * 9)], conc);
  };
  for (const [x0, x1, f, t, mid, ...parts] of BANKS) {
    const s = Math.sign(t - f), len = abs(t - f), yaw = s > 0 ? PI : 0;
    for (const [k, x, w] of parts) k === 'e' ? p.escalator(x, f, 0, G, yaw, { len, w, cheek: '#33363A' }) : p.flight(x, f, 0, G, yaw, { len, w, color: '#9E9C94', tube: steel });
    cheek(x0 + 0.13, f, t, 0, G, 0.26, 2, [-1]); cheek(x1 - 0.13, f, t, 0, G, 0.26, 2, [1]); for (const x of mid) cheek(x, f, t, 0, G, 0.36);
    wz(t + s * 0.02, x0, x1, 0, T + 0.2, s, conc); joints('z', t + s * 0.02, x0, x1, 0, T, s);                          // closed behind
    p.rimWalls(x0, min(f, t), x1, max(f, t), T, G - 0.5, conc, undefined, open);
  }
  await pause();
  kit.box(0.9, 0.55, -5.53, 1.5, 1.1, 0.1, '#6E7274', { shade: false, bottom: true }); kit.box(0.9, 1.72, -5.55, 0.6, 0.2, 0.06, '#9E2A22', { shade: false, bottom: true });   // the fire cabinet
  for (const [x, s, z] of [[-2.33, -1, -8.9], [0.48, 1, 6.5], [-1.78, -1, 6.5]]) {   // posters and the name on the long sides of the banks
    for (const q of [-0.65, 0.65]) { kit.box(x + s * 0.03, 1, z + q, 0.05, 1.45, 1.15, '#B4B7B5', { shade: false, bottom: true }); kit.box(x + s * 0.045, 1.06, z + q, 0.05, 1.33, 1.03, q < 0 ? '#C9C3B2' : '#3A4450', { shade: false, bottom: true }); }
    p.sign(S.name, x + s * 0.09, 2.95, z, s < 0 ? L : R, 1.505, 0.26, { bg: ORANGE, small: true });
  }
  kit.box(-1.2, 0, 4.17, 0.95, 2.1, 0.05, '#2A2826', { shade: false }); kit.box(-1.2, 1.5, 4.14, 0.2, 0.3, 0.02, '#E6E2D8', { shade: false });   // the steel door behind the middle bank
  // Big planked block with cut corners.
  const block = (z, w, d) => {
    const c = 0.45, a = w / 2, b = d / 2, Y = T + 0.1;
    wz(z - b, -a + c, a - c, 0, Y, -1, conc, 'boards', open); wz(z + b, -a + c, a - c, 0, Y, 1, conc, 'boards', open); wx(-a, z - b + c, z + b - c, 0, Y, -1, conc, 'boards', open); wx(a, z - b + c, z + b - c, 0, Y, 1, conc, 'boards', open);
    for (const q of [-1, 1]) { joints('z', z + q * b, -a + c, a - c, 0, Y, q); joints('x', q * a, z - b + c, z + b - c, 0, Y, q); }
    for (const s of [-1, 1]) for (const q of [-1, 1]) p.quad([s * a, 0, z + q * (b - c)], [s * (a - c), 0, z + q * b], [s * (a - c), Y, z + q * b], [s * a, Y, z + q * (b - c)], [s * 99, 1, z + q * 99], conc, undefined, [0.75, 0.75, 0.95, 0.95]);
    C.ring([-a + c, z - b, a - c, z - b, a, z - b + c, a, z + b - c, a - c, z + b, -a + c, z + b, -a, z + b - c, -a, z - b + c], { y: -0.5, h: T + 1, walk: false });
  };
  block(23.5, 3.4, 3); block(54.5, 3.6, 5); block(-34, 2.9, 3.2);
  kit.box(0, 0.75, 21.97, 2.3, 1.35, 0.06, '#C8CAC6', { shade: false, bottom: true }); for (const [x, c] of [[-0.82, '#3E7CB0'], [-0.2, '#EDEBE2'], [0.45, '#26282C'], [0.95, '#26282C']]) kit.box(x, 0.85, 21.93, 0.5, 1.05, 0.03, c, { shade: false, bottom: true });   // rider information on the block
  const col = (x, z, r, y0 = 0, y1 = T + 0.1) => kit.column(x, z, { y: y0, h: y1 - y0, r, sides: 14, color: pale });
  for (const s of [-1, 1]) for (const z of [-3, 9.5, 17.8]) col(s * 2.4, z, 0.2);
  for (const z of [-80, -71, -62, -53, -44, 64, 73, 82]) col(0, z, 0.3);
  for (const [x, z] of [[1.1, 19.4], [-1.1, 19.4], [0.8, 6.5], [1.9, 29], [-1.9, 29], [1.9, -24], [-1.9, -24], [0, -57.5], [0, 68.5]]) { kit.box(x, 0, z, 0.5, 0.3, 0.9, '#6E695E', { bottom: false }); kit.box(x, 0.3, z, 0.62, 0.14, 2, '#8E887A', { shade: false, bottom: true }); C.box(x, z, 0.62, 2, { y: 0, h: 0.44, walk: x === 0.8 }); }   // slab benches; the one against a wall bears you, or a leap onto it would push you through
  for (const [x, z] of [[2.1, 14.6], [0, -38], [1.6, -19.5], [0, 50.4], [-1.5, 32]]) p.bin(x, z, '#55575A', { r: 0.34 });

  // ---------------------------------------------------------------- signs over the island
  // Orange: the directions with a white strip below. f: the side it is read from, the arrows point at the tracks.
  const both = (z, y = 2.85) => {
    for (const s of [-1, 1]) {
      kit.box(s * 0.86, y - 0.16, z, 1.72, 0.32, 0.14, ORANGE, { shade: false, bottom: true, ao: [1, 1] }); kit.box(s * 0.86, y - 0.32, z, 1.72, 0.15, 0.12, '#E9E6DC', { shade: false, bottom: true, ao: [1, 1] });
      kit.box(s * 0.75, y + 0.16, z, 0.05, T - y - 0.16, 0.05, '#77797A', { shade: false, top: false });
      for (const f of [-1, 1]) {
        const yaw = f < 0 ? 0 : PI, name = s > 0 ? 'Southbound' : 'Northbound';
        p.sign(s === f ? name + '  →' : '←  ' + name, s * 0.86, y, z + f * 0.08, yaw, 1.52, 0.29, { bg: ORANGE });
        p.sign(s > 0 ? 'To Five Points ... Airport' : 'To Lindbergh ... Doraville or N. Springs', s * 0.86, y - 0.245, z + f * 0.07, yaw, 1.48, 0.14, { bg: '#E9E6DC', fg: '#1B1D20', small: true, serif: true });
      }
    }
  };
  for (const z of [-47.5, -18.2, 15.6, 47.9]) both(z);
  for (const [t, x, z] of [['EXIT  West Peachtree St', 3.05, -16.6], ['EXIT  West Peachtree St', -3.05, 14.4], ['EXIT  Arts Center', -3.05, -16.6], ['EXIT  Arts Center', 3.05, 46.6], ['EXIT  Arts Center', 0, -29]]) p.hang(t, x, 2.75, z, 0, 1.5, 0.26, T, [], { bg: '#2B2D31' });
  p.hang('Elevator', 3, 2.75, 0.8, 0, 0.75, 0.22, T, [], { bg: '#2B2D31', small: true }); p.hang('Elevator', -3, 2.75, 0.8, 0, 0.75, 0.22, T, [], { bg: '#2B2D31', small: true });
  for (const d of [1, -1]) for (const z of [-56, 27.5]) S.boards.push(...p.board(d * 2.75, 2.85, z, 'ns', d, T));
  await pause();

  // ---------------------------------------------------------------- the fare hall
  p.deck(-IN, H0, IN, H1, G, { color: paver, kind: 'slab', under: null, rim: conc, holes });
  const west = [-18.4, 4], eastw = [-11.2, 0.4];                  // where the floor runs on over the tracks, to the gates on both sides
  for (const [s, [a, b]] of [[1, west], [-1, eastw]]) {
    p.deck(min(s * IN, s * W), a, max(s * IN, s * W), b, G, { color: paver, kind: 'slab', under: '#3B3833' });
    wz(a, min(s * IN, s * W), max(s * IN, s * W), G - 0.5, G, -1, conc, 'plain', open); wz(b, min(s * IN, s * W), max(s * IN, s * W), G - 0.5, G, 1, conc, 'plain', open);
    rail(s * IN, H0, s * IN, a); rail(s * IN, b, s * IN, H1); rail(s * IN, a, s * W, a); rail(s * IN, b, s * W, b);
  }
  for (const [x0, z0, x1, z1, up] of holes.map((h, i) => [...h, BANKS[i][3] < BANKS[i][2]])) { rail(x0, z0, x0, z1); rail(x1, z0, x1, z1); rail(x0, up ? z1 : z0, x1, up ? z1 : z0); }
  // the lift in its planked shaft, from the platform to the hall
  p.post(1.45, 4.2, 1.9, 3, 0, T, conc, 'boards'); p.post(1.45, 4.2, 1.9, 3, G, G + 5.2, conc, 'boards'); p.flat(0.5, 2.7, 2.4, 5.7, G + 5.2, true, conc);
  for (const [a, b] of [[0, T], [G, G + 5.2]]) { joints('z', 2.7, 0.5, 2.4, a, b, -1); joints('z', 5.7, 0.5, 2.4, a, b, 1); joints('x', 0.5, 2.7, 5.7, a, b, -1); joints('x', 2.4, 2.7, 5.7, a, b, 1); }
  p.lift(1.45, 2.7, 0, 0); p.lift(1.45, 2.7, 0, G);
  await pause();
  // long walls: plain panels over a dark ledge, a band of windows under the roof
  for (const s of [-1, 1]) {
    const gap = [s > 0 ? [-17.6, 3.2, G, G + 3.3] : [-10.6, -0.2, G, G + 2.9]];
    wx(s * W, H0, H1, T + 0.2, G + 2.75, -s, pale, 'plain', { gap, ao: [0.9, 1] }); wx(s * W, H0, H1, G + 3, G + 5.15, -s, pale, 'plain', { gap, ao: [1, 1] });
    for (const [a, b] of s > 0 ? [[H0, -17.6], [3.2, H1]] : [[H0, H1]]) kit.box(s * (W - 0.06), G + 2.75, (a + b) / 2, 0.16, 0.26, b - a, '#5A5244', { shade: false, bottom: true });
    for (let z = H0 + 2.4; z < H1; z += 2.4) if (!gap.some(([a, b]) => z > a && z < b)) p.quad([s * (W - 0.015), G + 3.02, z - 0.012], [s * (W - 0.015), G + 3.02, z + 0.012], [s * (W - 0.015), G + 5.1, z + 0.012], [s * (W - 0.015), G + 5.1, z - 0.012], [0, 8, z], '#5F5A4E');
    wx(s * W, H0, H1, G + 5.15, ROOF, -s, '#3F3C36', 'plain');
    for (let z = H0 + 0.3; z < H1 - 1; z += 8) kit.window(s * (W - 0.02), z, s * (W - 0.02), min(H1 - 0.3, z + 7.4), { y: G + 5.25, h: 0.85, pane: 1.85, face: [-s, 0] });
  }
  wz(H0, -W, W, T + 0.2, ROOF, 1); wz(H1, -W, W, T + 0.2, ROOF, -1);
  await pause();
  // roof: deep beams every eight metres, slanting ribs between them, round lamps
  p.soffit(-W, H0, W, H1, ROOF, '#3A3731');
  for (let z = H0 + 4; z < H1; z += 8) {
    kit.box(0, ROOF - 0.95, z, 2 * W, 0.95, 0.5, '#7C766A', { shade: false, top: false, bottom: true });
    if (z < H1 - 8) for (const s of [-1, 1]) { p.bar([0, ROOF, z + 0.2], [s * W, ROOF, z + 7.8], 0.3, 0.6, '#6E685C'); p.bar([0, ROOF, z + 7.8], [s * 4.1, ROOF, z + 4], 0.24, 0.5, '#6E685C'); kit.cyl(s * 4.6, ROOF - 0.75, z + 2.6, 0.24, 0.4, '#2E2D2B', { sides: 10 }); p.disc(s * 4.6, ROOF - 0.76, z + 2.6, 0.2, lamp); }
  }
  for (const z of [3, 14.7]) relief(p, east(z + 9.6, G + 0.12), 9.6, 2.55, rng(991 + z * 7));
  await pause();
  // bright pictures by children, hung aslant over the way to the buses
  [[-1.3, 0.05], [-3.4, -0.16], [-5.6, 0.1], [-7.7, -0.07], [-9.7, 0.14]].forEach(([z, a], i) => {
    const q = (u, t, d) => [-W + 0.05 + d, G + 4.1 + t * cos(a) + u * sin(a), z - u * cos(a) + t * sin(a)], n = i % 2 ? 2 : 3, cols = ['#E5952C', '#2C64B4', '#3A8A48', '#D8C13A', '#B8362C', '#E8E4D8', '#20242C', '#4FA3C7'];
    for (let m = 0; m < n; m++) for (let k = 0; k < 2; k++) {
      const u = -0.35 * n + 0.7 * m, t = 0.7 * k - 0.7, v = i * 3 + m * 2 + k * 5, put = (d, c, ...a) => p.quad(...a.map(([x, y]) => q(u + x, t + y, d)), [99, G + 4, z], cols[c % 8]);
      put(0, v, [0, 0], [0.7, 0], [0.7, 0.7], [0, 0.7]);           // ground; then a house, hills with a sun, a road or a face
      if (v % 4 === 0) { put(0.012, v + 3, [0.18, 0.1], [0.5, 0.1], [0.5, 0.36], [0.18, 0.36]); put(0.012, v + 5, [0.1, 0.36], [0.58, 0.36], [0.34, 0.6], [0.34, 0.6]); }
      else if (v % 4 === 1) { put(0.012, v + 2, [0, 0], [0.7, 0], [0.5, 0.3], [0.16, 0.22]); put(0.012, v + 3, [0.42, 0.42], [0.55, 0.36], [0.62, 0.5], [0.48, 0.58]); }
      else if (v % 4 === 2) { put(0.012, 6, [0.1, 0], [0.5, 0], [0.4, 0.45], [0.33, 0.45]); put(0.012, v + 4, [0.02, 0.45], [0.68, 0.45], [0.6, 0.62], [0.1, 0.58]); }
      else { put(0.012, v + 1, [0.15, 0.1], [0.55, 0.15], [0.6, 0.5], [0.2, 0.6]); put(0.022, v + 4, [0.27, 0.36], [0.36, 0.36], [0.36, 0.45], [0.27, 0.45]); put(0.022, v + 4, [0.42, 0.36], [0.5, 0.36], [0.5, 0.45], [0.42, 0.45]); }
    }
  });
  const brown = (t, x, z, yaw, y = G + 2.45, top = G + 2.9) => p.hang(t, x, y, z, yaw, 1.8462, 0.32, top, [], { bg: '#2B2D31' });
  p.gates(6.5, -7.5, 12, PI, G); p.fence(6.5, west[0], 6.5, -15.5, G); p.fence(6.5, 0.5, 6.5, west[1], G, { door: 1.7 });
  kit.box(IN + 0.9, G + 2.7, -7.5, 0.16, 0.42, 3.2, ORANGE, { shade: false, bottom: true }); for (const s of [-1, 1]) { kit.box(IN + 0.9, G + 3.1, -7.5 + s * 1.2, 0.05, ROOF - G - 3.1, 0.05, '#77797A', { shade: false }); p.sign('↑  All Trains', IN + 0.9 + s * 0.09, G + 2.91, -7.5, s > 0 ? R : L, 2.077, 0.36, { bg: ORANGE }); }
  // bicycles at the rail of the middle stairs: the hoops they are chained to
  for (let i = 0; i < 5; i++) { const x = -1.6 + i * 0.55; for (const k of [0, 0.5]) kit.box(x, G, 13.2 + k, 0.045, 0.75, 0.045, '#9B9E9D', { shade: false }); kit.box(x, G + 0.73, 13.45, 0.045, 0.045, 0.54, '#9B9E9D', { shade: false }); } C.box(-0.5, 13.35, 2.4, 1.1, { y: G, h: 0.78, walk: false });
  for (const [x, z] of [[3.9, 9.5], [-3.9, 2.6]]) p.bin(x, z, '#55575A', { y: G, r: 0.34 });
  await pause();

  // ---------------------------------------------------------------- the house on West Peachtree Street
  const X1 = 16, Z0 = -18, Z1 = 4, HW = 3.6;
  p.deck(W, Z0, X1, Z1, G, { color: paver, kind: 'slab', under: null });
  p.soffit(W, Z0, X1, Z1, G + HW, '#4A463E'); for (let z = Z0 + 1.2; z < Z1; z += 2.4) kit.box((W + X1) / 2, G + HW - 0.5, z, X1 - W, 0.5, 0.26, '#7C766A', { shade: false, top: false, bottom: true });
  for (const z of [-15, -10.2, -3, 1.8]) p.disc(12, G + HW - 0.05, z, 0.22, lamp);
  wx(X1, Z0, Z1, G, G + HW, -1); wz(Z0, W, X1, G, G + HW, 1); wz(Z1, W, X1, G, G + HW, -1); wx(W, Z0, Z1, G, G + HW, 1, conc, 'boards', { gap: [[-17.6, 3.2, G, G + 3.3]] });
  for (const z of [-12.5, -7.2, -2]) col(W, z, 0.32, G, G + 3.3);
  for (const [a, b] of [[-17.4, -8.2], [-3, 3.6]]) kit.window(X1 - 0.03, a, X1 - 0.03, b, { y: G + 0.5, h: 2.6, pane: 1.5, rows: 2, face: [-1, 0] });
  kit.window(W + 1, Z0 + 0.03, X1 - 0.5, Z0 + 0.03, { y: G + 0.5, h: 2.6, pane: 1.5, rows: 2, face: [0, 1] });
  p.tickets(11.6, Z1 - 0.32, 0, G, 4); p.bin(14.6, -14, '#55575A', { y: G, r: 0.34 });
  brown('EXIT  West Peachtree St', 9.6, -5.6, R, G + 2.4, G + HW);

  // ---------------------------------------------------------------- east: gates, the low passage, up to the buses
  const E = -34.6, EZ = [-10.6, -0.2], CH = 2.9, WELL = [-33.4, -19.9, -28.2, -10.6];
  p.deck(E, EZ[0], -W, EZ[1], G, { color: paver, kind: 'slab', under: null });
  p.soffit(E, EZ[0], -W, EZ[1], G + CH, '#2C2A26');
  for (let x = E + 0.8; x < -W; x += 1.6) kit.box(x, G + CH - 0.3, (EZ[0] + EZ[1]) / 2, 0.22, 0.3, EZ[1] - EZ[0], '#5F594E', { shade: false, top: false, bottom: true });
  for (let x = E + 2.4; x < -W; x += 3.2) for (const z of [-8, -2.8]) p.disc(x, G + CH - 0.06, z, 0.2, lamp);
  wz(EZ[1], E, -W, G, G + CH, -1, tilew, 'glaze'); wz(EZ[0], E, -W, G, G + CH, 1, tilew, 'glaze', { gap: [[WELL[0], WELL[2], G, G + CH]] }); wx(E, ...EZ, G, G + CH, 1, pale, 'plain'); wx(-W, ...EZ, G, G + CH, -1, tilew, 'glaze', { gap: [[...EZ, G, G + CH]] });
  for (const z of EZ) kit.cyl(E + 0.35, G, z + (z < -5 ? 0.35 : -0.35), 0.8, CH, tilew, { sides: 16, open: true, kind: 'glaze', solid: true, walk: false });   // rounded corners
  figures(p, (u, t, d) => [E + 0.02 + d, G + t, EZ[1] - 0.95 - u], 8.5, CH - 0.35);
  p.gates(-9.9, -5.4, 6, PI, G); p.fence(-9.9, EZ[0], -9.9, -9.46, G); p.fence(-9.9, -1.34, -9.9, EZ[1], G);
  brown('EXIT  Buses', -8.6, -5.4, L); brown('EXIT  Buses', E + 1.2, -5.4, L); brown('↑  All Trains', -13, -5.4, R);
  p.tickets(-16.5, EZ[1] - 0.32, 0, G, 3); p.tickets(-21.5, EZ[0] + 0.32, PI, G, 2);
  await pause();
  // stairs and an escalator south, up into the bus level
  {
    const [a, t, b, f] = WELL, len = f - t;
    p.flight(-29.4, f, G, B, 0, { len, w: 2.1, color: '#9E9C94', tube: steel }); p.escalator(-32.2, f, G, B, 0, { len, w: 1.1 });
    cheek(-30.8, f, t, G, B, 0.7, 0.3);
    for (const [x, d] of [[a, 1], [b, -1]]) { wx(x, t, f, G, B - 0.5, d, tilew, 'glaze'); C.box(x - d * 1.6, (t + f) / 2, 3, len + 2, { y: G - 1, h: B - G + 0.9, walk: false }); } wz(t, a, b, G, B - 0.5, 1, conc); wz(f, a, b, G + CH, B - 0.5, -1, conc, 'plain', open);
    p.quad([b, G + 0.2, f + 0.1], [b, B + 0.2, t], [-28.4, B + 0.2, t], [-28.4, G + 0.2, f + 0.1], 'up', conc); p.quad([b, G, f + 0.1], [b, G + 0.2, f + 0.1], [-28.4, G + 0.2, f + 0.1], [-28.4, G, f + 0.1], [-29, G, f + 9], conc);   // the curb between the steps and the wall
    for (const [x, w] of [[a + 0.17, 0.2], [b - 0.1, 0.2], [-31.07, 1.2]]) for (let i = 0; i < 8; i++) C.box(x, f - len * (i + 0.5) / 8, w, len / 8, { y: G, h: (B - G) * (i + 1) / 8 + 1, walk: false });   // the last one fills the slot between escalator and stairs
  }

  // ---------------------------------------------------------------- the bus level
  const tan = '#9C8E77', canopy = [[-37.7, -21.6, -35.5, PZ0], [-33.4, PZ1, -28.3, 13.6]];   // holes for the way up to the walk
  p.deck(BX0, BZ0, BX1, BZ1, B, { color: tan, kind: 'stone', under: null, holes: [WELL] });
  p.flat(-46.5, BZ0, BX0, BZ1, B - 0.16, true, '#5B5954', 'stone'); C.floor(-46.5, BZ0, BX0, BZ1, B - 0.16, 0.5); kit.ceiling(-46.5, BZ0, BX0, BZ1, CAN - 0.5); wx(BX0, BZ0, BZ1, B - 0.16, B, -1, '#C8C3B4', 'plain', open); p.flat(BX0, BZ0, BX0 + 0.25, BZ1, B + 0.012, true, '#C8C3B4');
  p.soffit(-46.5, BZ0, BX1, BZ1, CAN, '#A7A9A4', undefined, canopy); for (const [a, b, c, d] of canopy) p.rimWalls(a, b, c, d, CAN, P, conc, undefined, open);
  for (let x = -46.2; x < BX1; x += 0.6) p.pieces(x, BZ0, x + 0.3, BZ1, canopy.filter((h) => h[0] < x + 0.3 && h[2] > x).map((h) => [x - 1, h[1], x + 1, h[3]]), (...q) => p.flat(...q, CAN - 0.06, false, '#C3C5C0'));   // folded steel deck
  for (let z = BZ0 + 3; z < BZ1; z += 7.2) {
    if (z < PZ1 + 8.6 && z > PZ0 - 8.6 && (z > PZ1 || z < PZ0)) { kit.box(-24, CAN - 0.5, z, 8, 0.42, 0.2, '#CDCFCA', { shade: false, bottom: true }); kit.box(-42.2, CAN - 0.5, z, 8.6, 0.42, 0.2, '#CDCFCA', { shade: false, bottom: true }); } else kit.box((BX1 - 46.5) / 2, CAN - 0.5, z, BX1 + 46.5, 0.42, 0.2, '#CDCFCA', { shade: false, bottom: true });
    for (const x of [-38.6, -22.6]) { col(x, z, 0.36, B, CAN - 0.08); }
    tubes(-26, z + 3.6, CAN - 0.12); tubes(-38.4, z + 3.6, CAN - 0.12);
  }
  for (const x of [-38.6, -26.2]) kit.box(x, CAN - 0.5, (BZ0 + BZ1) / 2, 0.2, 0.42, BZ1 - BZ0, '#CDCFCA', { shade: false, bottom: true });
  await pause();
  // the open side: a low wall across the bus lane, the day above it
  const far = (ax, az, bx, bz, y, h, low, face) => { const k = ax === bx; (k ? wx(ax, min(az, bz), max(az, bz), y, y + h, face[0], conc, 'plain') : wz(az, min(ax, bx), max(ax, bx), y, y + h, face[1], conc, 'plain')); kit.window(ax + face[0] * 0.02, az + face[1] * 0.02, bx + face[0] * 0.02, bz + face[1] * 0.02, { y: y + low, h: h - low - 0.1, pane: 3, face }); };
  far(-46.5, BZ0, -46.5, BZ1, B - 0.16, CAN - B + 0.16, 1.3, [1, 0]); far(-46.5, BZ1, BX1, BZ1, B - 0.16, CAN - B + 0.16, 1.2, [0, -1]); far(-46.5, BZ0, -34, BZ0, B - 0.16, CAN - B + 0.16, 1.2, [0, 1]);
  wz(BZ0, -34, BX1, B, CAN, 1); wx(BX1, BZ0, BZ1, B, CAN, -1);
  for (const [a, b, c, d] of [[WELL[0], WELL[3], WELL[2], WELL[3]], [WELL[0], WELL[1], WELL[0], WELL[3]], [WELL[2], WELL[1], WELL[2], WELL[3]]]) p.parapet(a, b, c, d, B, 1.1, 0.2, conc);
  for (const z of [-40, -28, 14]) p.bench(-23.6, z, { color: '#8E887A', y: B, walk: true });
  for (const z of [-34, 8]) { p.hang('No Smoking', -36, B + 2.7, z, 0, 0.9, 0.3, CAN, [], { bg: '#22303A' }); p.bin(-25.5, z, '#55575A', { y: B, r: 0.34 }); }
  brown('EXIT  Arts Center', -36.6, -23.4, 0, B + 2.6, CAN); brown('↑  All Trains', -30.8, -22, 0, B + 2.6, CAN);
  await pause();

  // ---------------------------------------------------------------- up to the walk over the bus lane, and the plaza
  const up = (kind, x, f, t) => { const yaw = t > f ? PI : 0, len = abs(t - f); kind === 'e' ? p.escalator(x, f, B, P, yaw, { len, w: 1.1 }) : p.flight(x, f, B, P, yaw, { len, w: 2.2, color: '#9E9C94', tube: steel }); };
  up('e', -36.6, -21.6, PZ0); cheek(-37.6, -21.6, PZ0, B, P, 0.2, 1); cheek(-35.6, -21.6, PZ0, B, P, 0.2, 1);
  up('s', -29.6, 13.6, PZ1); up('e', -32.2, 13.6, PZ1); for (const x of [-33.3, -31, -28.4]) cheek(x, 13.6, PZ1, B, P, x === -31 ? 0.5 : 0.2, 1);
  wz(PZ0 + 0.02, -37.7, -35.5, B, CAN, 1, conc); wz(PZ1 - 0.02, -33.4, -28.3, B, CAN, -1, conc);
  p.deck(PX0, PZ0, PX1, PZ1, P, { color: '#6F5546', kind: 'slab', under: null });   // (below it hangs the bus canopy)
  const Y1 = P + PH;
  p.soffit(PX0, PZ0, PX1, PZ1, Y1, '#4A463E'); for (const [a, b, c, d] of canopy) p.soffit(a, b, c, d, Y1, '#4A463E');
  for (let x = PX0 + 1; x < PX1 - 4; x += 2.6) p.bar([x, Y1, PZ0], [x + 3, Y1, PZ1], 0.28, 0.6, '#7C766A');
  kit.box((PX0 + PX1) / 2, Y1 - 0.75, -4, PX1 - PX0, 0.75, 0.5, '#7C766A', { shade: false, top: false, bottom: true });
  const bars = { color: '#2E3133', post: 1.2, h: 1.1 }, art = [-53.4, -42.6];
  for (const [z, d, gap] of [[PZ0, 1, [-37.7, -35.5]], [PZ1, -1, [-33.4, -28.3]]]) {
    const side = (a, b) => { far(a, z, b, z, P, PH, 0.05, [0, d]); rail(a, z + d * 0.35, b, z + d * 0.35, P, bars); };
    if (d < 0) { side(PX0, art[0]); side(art[1], gap[0]); } else side(PX0, gap[0]);
    side(gap[1], PX1);
  }
  wx(PX0, PZ0, PZ1, P, Y1, 1); wx(PX1, PZ0, PZ1, P, Y1, -1);
  for (const [a, b, c, d] of canopy) { wx(a, b, d, P, Y1, 1, conc, 'plain'); wx(c, b, d, P, Y1, -1, conc, 'plain'); const k = b < PZ0 ? b : d; wz(k, a, c, P, Y1, b < PZ0 ? 1 : -1, conc, 'plain'); }
  window6(p, kit, art, PZ1, P);
  wz(PZ1, ...art, P, Y1, -1, '#1B1C1E', 'plain'); rail(art[0], PZ1 - 0.6, art[1], PZ1 - 0.6, P, bars);
  for (const x of [-50, -43, -35]) p.disc(x, Y1 - 0.8, -4, 0.22, lamp);
  kit.box(0, 2.14, 21.96, 2.3, 0.2, 0.08, '#E9E6DC', { shade: false, bottom: true, ao: [1, 1] }); p.sign('Maps and Information', 0.5, 2.24, 21.9, 0, 1.2, 0.18, { bg: '#E9E6DC', fg: '#1B1D20', small: true, serif: true });   // over the rider information (painted last: the canvas is full)
  brown('EXIT  Arts Center', -47, -4.2, R, P + 2.6, P + PH); brown('↑  All Trains', -40, -4.2, L, P + 2.6, P + PH);
}

// ------------------------------------------------------------------ reliefs and glass: the place, the size and the manner of the real ones, not their pictures
// A line of width w through points [s, t], lying d off the wall.
function line(p, at, pts, w, color, d = 0.03) {
  const n = pts.length - 1, off = (k) => pts.map(([x, y], i) => { const a = pts[max(0, i - 1)], b = pts[min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - (b[1] - a[1]) / l * k, y + (b[0] - a[0]) / l * k]; });
  p.strip(at, off(w / 2), off(-w / 2), d - 0.01, d, color);
}
// Somebody in a long coat standing at x, h tall: a darker shape, its outline, the folds inside it.
const BODY = [[0, 0.2], [0.24, 0.14], [0.46, 0.1], [0.64, 0.17], [0.78, 0.17], [0.85, 0.05]];
// up: how far before the others, so that one stands in front of the next.
function person(p, wall, x, y, h, lean, dark, fill, w = 0.026, folds = 1, up = 0) {
  const at = (u, t, d) => wall(u, t, d + up), mid = (t) => x + lean * t + 0.03 * h * sin(t * 7 + x * 5), side = (k) => BODY.map(([t, a]) => [mid(t) + k * a * h, y + t * h]), r = h * 0.085, hx = mid(0.9) + lean * 0.1, hy = y + h * 0.92;
  p.strip(at, side(-1), side(1), 0.012, 0.022, fill);
  for (const k of [-1, 1]) { line(p, at, side(k), w, dark, 0.034); for (let i = 1; i <= folds; i++) line(p, at, side(k * (1 - i / (folds + 0.6))).slice(0, 5), w * 0.8, dark, 0.034); }
  const g = lean < 0 ? -1 : 1, q = (t, a) => [mid(t) + g * a * h, y + t * h]; line(p, at, [q(0.74, 0.12), q(0.56, 0.3), q(0.66, 0.42)], w, dark, 0.038);   // an arm held out
  const o = arcPts(hx, hy, r, 0, 2 * PI, 8); p.strip(at, o.slice(0, 5), [o[0], ...o.slice(4, 8).reverse()], 0.012, 0.024, fill); line(p, at, o, w, dark, 0.034); line(p, at, arcPts(hx, hy, r * 1.55, -0.4, PI * 0.95, 3), w * 0.8, dark, 0.034);
}
// Eight tall panels, w long and h high: wheels over ripples, trains head on, people under rays, beams; pale concrete, a few dull colours.
function relief(p, at, w, h, rnd) {
  const n = 8, q = w / n, dark = '#4C463A', tone = ['#6F7D60', '#978249', '#643F36', '#7A8870', '#666A64'], fill = ['#8A877C', '#7D7A70', '#918E83'], glaze = ['#8DA097', '#8F766B', '#A69A7E', '#7C8F87', '#A48E74'], pick = (a) => a[Math.floor(rnd() * a.length)], to = (u, t) => at(u, t, 99);
  const patch = (c, ...pts) => p.quad(...pts.map(([u, t]) => at(u, t, 0.015)), to(...pts[0]), c), box = (x0, y0, x1, y1, c = pick(tone)) => patch(c, [x0, y0], [x1, y0], [x1, y1], [x0, y1]);
  p.quad(at(0, 0, 0.005), at(w, 0, 0.005), at(w, h, 0.005), at(0, h, 0.005), to(0, 0), '#A3A198');
  line(p, at, [[0, 0], [w, 0], [w, h], [0, h], [0, 0.02]], 0.06, '#4A463C', 0.04);
  for (let i = 1; i < n; i++) line(p, at, [[i * q, 0], [i * q, h]], 0.04, '#4A463C', 0.04);
  const draw = (...pts) => line(p, at, pts, 0.045, dark), arc = (x, y, r, a, b, m = 5) => line(p, at, arcPts(x, y, r, a, b, m), 0.045, dark);
  for (let i = 0, last = -1; i < n; i++) {
    const c = (i + 0.5) * q, e = q * 0.46; let k = Math.floor(rnd() * 4); if (k === last) k = (k + 1) % 4; last = k;
    if (k === 0) {                                               // wheels with spokes, ripples falling from them
      for (const [x, y, r] of [[c - e * 0.42, h * 0.87, 0.27], [c + e * 0.48, h * 0.71, 0.24]]) { const f = pick(tone); box(x - r * 0.55, y - r * 0.55, x + r * 0.55, y + r * 0.55, f); arc(x, y, r * 0.35, 0, 2 * PI, 7); arc(x, y, r * 0.75, 0, 2 * PI, 8); arc(x, y, r, 0, 2 * PI, 9); for (let a = 0; a < 6; a++) draw([x + cos(a * 1.05) * r * 0.4, y + sin(a * 1.05) * r * 0.4], [x + cos(a * 1.05) * r, y + sin(a * 1.05) * r]); }
      for (let j = 0; j < 8; j++) arc(c - e * 0.75 + (j % 2) * e * 0.75, h * 0.66 - j * 0.13, 0.2 + j * 0.03, -0.3, PI * 0.95, 4);
    } else if (k === 1) {                                        // a train head on, its rails running at you
      const y = h * 0.6, a = e * 0.9; box(c - a, y + 0.3, c - 0.04, y + 0.66); box(c + 0.04, y + 0.3, c + a, y + 0.66); box(c - a, y + 0.02, c + a, y + 0.26, '#8C8676');
      draw([c - a, y], [c - a, y + 0.74], [c - a * 0.5, y + 1], [c + a * 0.5, y + 1], [c + a, y + 0.74], [c + a, y], [c - a, y]); draw([c - a, y + 0.28], [c + a, y + 0.28]); draw([c, y + 0.28], [c, y + 0.7]); draw([c - a, y + 0.7], [c + a, y + 0.7]);
      for (const s of [-1, 1]) { arc(c + s * a * 0.55, y + 0.14, 0.09, 0, 2 * PI, 7); for (const m of [0.15, 0.5, 0.85]) draw([c + s * a * m, y], [c + s * a * (m * 1.5 - 0.1), h * 0.36]); }
    } else if (k === 2) {                                        // rays and a lattice over the crowd
      for (let j = -4; j <= 4; j++) draw([c + j * 0.035, h * 0.6], [c + j * e * 0.25, h * 0.98]);
      for (const t of [0.7, 0.79, 0.88, 0.96]) { const a = e * (t - 0.55) * 2.4; draw([c - min(a, e), h * t], [c, h * (t + 0.02)], [c + min(a, e), h * t]); }
      patch(pick(tone), [c - e, h * 0.7], [c - e * 0.45, h * 0.7], [c - e * 0.62, h * 0.97], [c - e, h * 0.97]); patch(pick(tone), [c + e, h * 0.62], [c + e * 0.35, h * 0.62], [c + e * 0.5, h * 0.8], [c + e, h * 0.8]);
    } else {                                                     // beams, stairs and hooks
      for (let j = 0; j < 6; j++) draw([c - e, h * 0.97 - j * 0.11], [c + e * 0.1, h * 0.86 - j * 0.11], [c + e, h * 0.98 - j * 0.11]);
      box(c - e * 0.9, h * 0.6, c - e * 0.1, h * 0.7); draw([c - e, h * 0.5], [c - e * 0.6, h * 0.5], [c - e * 0.6, h * 0.56], [c - e * 0.2, h * 0.56], [c - e * 0.2, h * 0.62], [c + e * 0.2, h * 0.62], [c + e * 0.2, h * 0.68], [c + e, h * 0.68]);
      for (let j = 0; j < 4; j++) arc(c + e * 0.45, h * 0.56, 0.1 + j * 0.08, -0.5, PI * 1.1, 5);
    }
    for (const x of [i % 2 ? -0.02 : -0.3]) patch(pick(glaze), [c + e * (x - 0.3 * rnd()), 0.06], [c + e * (x + 0.45), 0.06], [c + e * (x + 0.2), h * (0.2 + 0.2 * rnd())], [c + e * (x - 0.2), h * (0.14 + 0.2 * rnd())]);
    const tall = [[[-0.46, 0.6], [0.42, 0.46]], [[-0.5, 0.42], [0.08, 0.58], [0.55, 0.36]], [[-0.2, 0.5], [0.3, 0.62]], [[-0.56, 0.56], [0, 0.34], [0.5, 0.52]]][(i + Math.floor(rnd() * 2)) % 4], lit = Math.floor(rnd() * 3);   // of uneven height, one before the other, one in a glazed coat
    tall.forEach(([x, m], k) => person(p, at, c + e * x, 0.07, h * (m + rnd() * 0.08), (rnd() - 0.5) * 0.5, dark, k === lit ? pick(glaze) : pick(fill), 0.05, 1, k * 0.018));
  }
}
// The wall at the end of the passage: five plain panels, a crowd in grooves under a fan of lines.
function figures(p, at, w, h) {
  const dark = '#5F5A4D', rnd = rng(57);
  for (let i = 0; i <= 5; i++) line(p, at, [[w * i / 5, 0], [w * i / 5, h]], 0.04, '#58523F');
  for (let i = 0; i <= 18; i++) line(p, at, [[w * (0.25 + 0.5 * i / 18), h * 0.83], [w * i / 18, h]], 0.022, dark);
  for (let i = 0; i < 14; i++) person(p, at, 0.5 + i * (w - 1) / 13 + (rnd() - 0.5) * 0.25, 0.1 + rnd() * 0.12, h * (0.56 + rnd() * 0.16), (rnd() - 0.5) * 0.35, dark, '#8E8A80', 0.028, 3);
}
// Six tall panes of coloured glass from x0 to x1 in front of the wall at z: shapes of our own on the six grounds.
function window6(p, kit, [x0, x1], z, y) {
  const q = (x1 - x0) / 6, ground = ['#C8332C', '#17181C', '#2FA860', '#17181C', '#2457B8', '#D9C22E'], hue = ['#E0592A', '#35A36A', '#F0E6C8', '#3C7FD0', '#E9B52E', '#1C1D22', '#D8443A'], rnd = rng(606), h = 3.1;
  for (let i = 0; i < 6; i++) {
    const a = x0 + i * q + 0.06, b = a + q - 0.12, c = (a + b) / 2, at = (u, t, d) => [c - u, y + 0.15 + t, z - 0.06 - d], put = (pts, k, d) => p.quad(...pts.map(([u, t]) => at(u, t, d)), [c, y + 1, z - 99], k, 'light');
    put([[-q / 2 + 0.06, 0], [q / 2 - 0.06, 0], [q / 2 - 0.06, h], [-q / 2 + 0.06, h]], ground[i], 0);
    for (let j = 0; j < 9; j++) {                                // mirrored left and right, like masks one above the other
      const t = 0.25 + j * 0.33, k = hue[(i * 2 + j * 3) % 7], e = hue[(i + j * 2 + 1) % 7], r = 0.14 + rnd() * 0.16, m = rnd();
      for (const s of [-1, 1]) put(m < 0.5 ? [[s * 0.1, t - r], [s * (0.1 + r * 1.6), t], [s * 0.1, t + r], [s * 0.04, t]] : [[s * 0.2, t - r], [s * (0.2 + r), t - r * 0.6], [s * (0.2 + r * 1.3), t + r], [s * 0.3, t + r * 0.5]], k, 0.01);
      put([[-r * 0.7, t - 0.05], [0, t - r * 0.8], [r * 0.7, t - 0.05], [0, t + r * 0.9]], e, 0.02);
    }
    kit.box(a - 0.06, y, z - 0.08, 0.1, h + 0.3, 0.1, '#101113', { shade: false });
  }
  kit.box(x1, y, z - 0.08, 0.1, h + 0.3, 0.1, '#101113', { shade: false }); for (const t of [0.05, h + 0.15]) kit.box((x0 + x1) / 2, y + t, z - 0.08, x1 - x0, 0.1, 0.1, '#101113', { shade: false, bottom: true });
}
