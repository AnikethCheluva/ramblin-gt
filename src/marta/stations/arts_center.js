// Very dark and low: plank-marked concrete, brown pavers, black slats with short separate tubes.
import { END, BED } from '../parts.js';
import { ORANGE, SW, sides, overhead, rng, arcPts, PI, min, abs, L, R, SH } from './common.js';

// Where you stand after coming in from the street, in the order of doors.js; yaw = the way you face. The door is in the
// wall 2.3 m behind that point.
export const hall = [{ x: 11.7, y: 4.8, z: 0, yaw: L }, { x: -9.7, y: 4.8, z: 4, yaw: R }, { x: -8, y: 4.8, z: -10.7, yaw: PI }];
export default async function build({ p, kit, pause, ...S }) {
  const W = 8.15, conc = '#66635C', floor = '#655749', G = 4.8, T = 3.95, hole = [-1.5, -13, 1.5, -6];
  S = { p, ...S };
  for (const s of [-1, 1]) p.tracks(s < 0 ? -W : 3.9, s < 0 ? -3.9 : W, [s * 5.8], { color: '#26231F' });
  p.platform(-4.14, 4.14, [-4.14, 4.14], { color: floor, warn: '#A39D90', pale: '#8B8374' });
  sides(p, W, -END, END, BED, T + 0.15, '#4C4943', 'boards', { ao: [0.6, 1] });
  for (const s of [-1, 1]) p.endWall(s, -W, W, [-5.8, 5.8], T + 0.15, '#4C4943', 'boards');
  p.slats(-W, -END, W, END, T, { pitch: 0.36, w: 0.26, color: '#3B3936', back: '#0B0B0C', gap: 0.15, holes: [hole] });
  for (let z = -88, i = 0; z < 90; z += 3.2, i++) for (const x of i % 2 ? [-2.6, 1.2] : [-0.9, 3]) if (z < -14 || z > -5 || abs(x) > 2.3) p.flat(x - 0.65, z - 0.1, x + 0.65, z + 0.1, T - 0.04, false, '#FFF1D2', 'light');
  await pause();
  for (const s of [-1, 1]) kit.box(s * (W - 0.05), 1.75, 0, 0.1, 0.26, 2 * END, ORANGE, { shade: false, bottom: true });
  for (let z = -80; z <= 80; z += 20) { p.sign(S.name, -W + 0.12, 1.88, z, R, 1.36, 0.255, { bg: ORANGE }); p.sign(S.name, W - 0.12, 1.88, z, L, 1.36, 0.255, { bg: ORANGE }); }
  // cast relief, dark on dark, across the northbound track
  cast(p, (u, t, d) => [-W + 0.03 + d, 0.2 + t, 24 - u], 17, 3.1);
  await pause();
  // concrete blocks on the island
  for (const z of [-66, -40, 14, 40, 66]) {
    p.post(0, z, 2.6, 2.6, 0, T + 0.1, conc, 'boards');
    for (const s of [-1, 1]) p.sign(S.name, 0, 2.3, z + s * 1.33, s > 0 ? PI : 0, 2.13, 0.4, { bg: ORANGE });
    p.bench(1.6, z, { color: '#55524C', kind: 'plain' }); p.bench(-1.6, z, { color: '#55524C', kind: 'plain' });
  }
  for (const z of [-30, 4, 52]) p.bin(1.6, z, '#77736A');
  p.flight(0, -14.4, 0, G, PI, { len: 8.4, w: 2.5, cheeks: [-1, 1], cheek: conc, cheekKind: 'boards', color: '#857968', hp: 1.15 });
  overhead(S, 'ns', { 1: 2.8, '-1': -2.8 }, 2.9, T, [-50, 28], [-24, 24]);
  for (const z of [-17.5, 54]) p.hang('EXIT   West Peachtree St, Arts Center', 0, 2.75, z, 0, SW, SH, T, [], { glow: true });
  // the fare hall: brick floor, concrete ribs, a row of coloured glass
  p.deck(-12, -13, 14, 16, G, { color: '#8A6A52', kind: 'tile', under: null, rim: conc, holes: [hole] });
  p.rimWalls(...hole, T, G - 0.5, conc, undefined, { solid: false });
  p.guard(-1.6, -13, 1.6, -6, G, 'z1', { solid: true, color: conc, kind: 'boards', t: 0.22 });
  p.wall(-12, -13, 14, -13, G, 8.9, conc, 'boards'); p.wall(14, 16, -12, 16, G, 8.9, conc, 'boards'); p.wall(-12, 16, -12, -13, G, 8.9, conc, 'boards'); p.wall(14, -13, 14, 16, G, 8.9, conc, 'boards');
  p.soffit(-12, -13, 14, 16, 8.9, '#4A4640');
  for (let z = -12; z < 16; z += 2.2) { kit.box(1, 8.15, z, 26, 0.8, 0.32, '#807A6E', { shade: false, top: false }); if (z < 14) for (const x of [-7, 1, 9]) p.flat(x - 0.6, z + 1, x + 0.6, z + 1.2, 8.8, false, '#FFF1D2', 'light'); }
  for (const [a, b] of [[-12.5, -4], [4, 15]]) kit.window(13.96, a, 13.96, b, { y: G + 0.3, h: 2.7, pane: 2.1, face: [-1, 0] });
  await pause();
  const glass = ['#D8442F', '#E9A227', '#2F7FB8', '#3E9C5B', '#7A4A9E', '#E4672A', '#1FA3A0', '#C43B6B'];
  for (let i = 0; i < 18; i++) { const x = -10.6 + i * 1.32; kit.box(x, G + 0.35, 15.86, 1.1, 2.6, 0.06, glass[(i * 5) % 8], { kind: 'light', shade: false }); kit.box(x + 0.66, G, 15.8, 0.1, 3.2, 0.2, '#3A3833', { shade: false }); }
  p.gates(5.5, 2, 5, 0, G); kit.railing(5.5, -1.4, 5.5, -13, { y: G, color: '#55585C' }); kit.railing(5.5, 5.4, 5.5, 16, { y: G, color: '#55585C' });
  p.gates(-5.5, 2, 5, 0, G); kit.railing(-5.5, -1.4, -5.5, -13, { y: G, color: '#55585C' }); kit.railing(-5.5, 5.4, -5.5, 16, { y: G, color: '#55585C' });
  p.tickets(13.5, 8, L, G); p.tickets(-11.5, -4, R, G);
}

// Arts Center: a wall of shallow waves and figures cast in the same dark concrete.
function cast(p, at, w, h) {
  const rnd = rng(4242), c = ['#5A564E', '#4A4740', '#67625A'];
  p.strip(at, [[0, 0], [w, 0]], [[0, h], [w, h]], 0, 0.08, '#3E3B36');
  for (let i = 0; i < 46; i++) {
    const x = 0.6 + (w - 1.2) * ((i * 0.618) % 1), y = 0.5 + (h - 1) * rnd(), r = min(0.22 + rnd() * 0.42, y - 0.05, h - y - 0.05), a = rnd() * 6.28;
    p.strip(at, arcPts(x, y, r, a, a + 4, 6), arcPts(x, y, r - 0.1, a, a + 4, 6), 0.08, 0.14 + rnd() * 0.08, c[i % 3]);
  }
}
