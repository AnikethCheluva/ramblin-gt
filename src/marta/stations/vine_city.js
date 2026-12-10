// Tan-orange brick everywhere, square yellow light boxes, dark blue panels behind the trains, one long straight stair.
import { END, BED } from '../parts.js';
import { SW, sides, overhead, PI, L, R, SH, BLUE } from './common.js';

// Where you stand after coming in from the street, in the order of doors.js; yaw = the way you face. The door is in the
// wall 2.3 m behind that point.
export const hall = [{ x: 6.7, y: 10.1, z: 8, yaw: L }, { x: 0, y: 10.1, z: 19.7, yaw: 0 }];
export default async function build({ p, kit, pause, ...S }) {
  S = { p, ...S };
  const W = 8.95, brick = '#B5875A', G = 10.1, T = 4.35, hole = [-1.6, -17.3, 1.6, -2.2], H = 13.7;
  for (const s of [-1, 1]) p.tracks(s < 0 ? -W : 4.7, s < 0 ? -4.7 : W, [s * 6.64]);
  p.platform(-4.98, 4.98, [-4.98, 4.98], { color: '#9A6D48', kind: 'tile', warn: '#E3C25A', pale: '#B8AF9E' });
  sides(p, W, -END, END, BED, 3, '#313644', undefined, { ao: [0.6, 1] }); sides(p, W, -END, END, 3, T, brick, 'brick');
  for (const s of [-1, 1]) {
    p.endWall(s, -W, W, [-6.64, 6.64], T, brick, 'brick');
    for (let z = -END + 3.05, i = 0; z < END; z += 3.05, i++) kit.box(s * (W - 0.03), BED, z, 0.06, 3 - BED, i % 2 ? 1.5 : 0.1, i % 2 ? '#4C5468' : '#1C2029', { shade: false, top: false, bottom: false, ao: [0.6, 1] });
    for (let z = -75; z <= 75; z += 25) p.sign(S.name, s * (W - 0.1), 2.3, z, s < 0 ? R : L, 2.4, 0.45, { bg: BLUE });
  }
  await pause();
  // concrete beams and light boxes
  p.soffit(-W, -END, W, END, T, '#8E887B', undefined, [hole]);
  for (let z = -88; z <= 88; z += 4) if (z < -17.5 || z > -2) {
    kit.box(0, T - 0.42, z + 2, 2 * W, 0.42, 0.4, '#A39C8C', { shade: false, top: false });
    for (const x of [-2.6, 2.6]) { kit.box(x, T - 0.16, z, 1.5, 0.16, 1.5, '#6E5A2E', { shade: false, top: false }); p.flat(x - 0.66, z - 0.66, x + 0.66, z + 0.66, T - 0.17, false, '#FFD37A', 'light'); }
  } else for (const x of [-3.4, 3.4]) { kit.box(x, T - 0.16, z, 1.3, 0.16, 1.3, '#6E5A2E', { shade: false, top: false }); p.flat(x - 0.56, z - 0.56, x + 0.56, z + 0.56, T - 0.17, false, '#FFD37A', 'light'); }
  await pause();
  for (let z = -78; z <= 78; z += 12) if (z < -24 || z > 2) { kit.box(0, 0, z, 1.35, T, 1.35, brick, { kind: 'brick', solid: true, walk: false, top: false, bottom: false }); if (z % 24) for (const s of [-1, 1]) { p.sign(S.name, 0, 2.5, z + s * 0.7, s > 0 ? PI : 0, 1.3, 0.244, { bg: BLUE }); p.bench(s * 1, z, { color: '#8D6A45', kind: 'brick' }); } else p.bin(0, z + 1.3); }
  // the stair between brick walls, with light boxes all the way up
  p.flight(0, -19, 0, G, PI, { len: 16.8, w: 3, rise: 0.1804, color: '#CBC3B2', riser: '#8F8878', cheeks: [], t: 0.2 });
  const roof = (z) => (z + 19) * 0.601 + 3.45;
  for (const s of [-1, 1]) {
    const x = s * 1.6, o = s * 1.9;
    p.quad([x, 0, -19.3], [x, 0, -17.3], [x, T, -17.3], [x, T, -19.3], [0, 2, -18], brick, 'brick'); p.quad([x, 0, -17.3], [x, 0, -8], [x, roof(-8), -8], [x, T, -17.3], [0, 3, -12], brick, 'brick'); p.quad([x, 0, -8], [x, 0, -2.2], [x, G, -2.2], [x, G, -8], [0, 6, -5], brick, 'brick');
    p.quad([o, 0, -19.3], [o, 0, -2], [o, T, -2], [o, T, -19.3], [s * 20, 2, -10], brick, 'brick'); p.quad([x, 0, -19.3], [o, 0, -19.3], [o, T, -19.3], [x, T, -19.3], [0, 2, -60], brick, 'brick');
    kit.collider.box(s * 1.78, -10.65, 0.36, 17.4, { y: -0.5, h: G + 1.6, walk: false });
    p.bar([s * 1.5, 0.95 + 0.18, -19], [s * 1.5, G + 0.95, -2.2], 0.07, 0.07, '#3A3B3D');
  }
  p.quad([1.9, 0, -2], [-1.9, 0, -2], [-1.9, T, -2], [1.9, T, -2], [0, 2, 40], brick, 'brick'); kit.collider.box(0, -2.1, 3.8, 0.3, { y: -0.5, h: G, walk: false });
  p.quad([-1.6, T, -17.3], [1.6, T, -17.3], [1.6, roof(-8), -8], [-1.6, roof(-8), -8], 'down', '#A39C8C');
  for (let z = -16.2; z < -8.6; z += 1.9) { const y = roof(z) - 0.08; p.quad([-0.6, y - 0.36, z - 0.6], [0.6, y - 0.36, z - 0.6], [0.6, y + 0.36, z + 0.6], [-0.6, y + 0.36, z + 0.6], 'down', '#FFD37A', 'light'); }
  for (let z = -17.3; z < -8.1; z += 0.93) kit.ceiling(-1.6, z, 1.6, z + 0.93, roof(z));
  await pause();
  // station house
  p.deck(-9, -8, 9, 22, G, { color: '#9A6D48', kind: 'tile', under: null, rim: brick, holes: [[-1.6, -8, 1.6, -2.2]] });
  p.guard(-1.7, -8, 1.7, -2.2, G, ['z0', 'z1'], { solid: true, color: brick, kind: 'brick', t: 0.2 });
  sides(p, 9, -8, 22, G, H, brick, 'brick'); p.wall(-9, -8, 9, -8, G, H, brick, 'brick', { open: [[7.4, 10.6, G - 4, roof(-8)]] }); p.wall(9, 22, -9, 22, G, H, brick, 'brick');
  p.soffit(-9, -8, 9, 22, H, '#A39C8C');
  for (let z = -6; z < 22; z += 4) { kit.box(0, H - 0.4, z + 2, 18, 0.4, 0.4, '#8E887B', { shade: false, top: false }); for (const x of [-6, 0, 6]) { kit.box(x, H - 0.16, z, 1.5, 0.16, 1.5, '#6E5A2E', { shade: false, top: false }); p.flat(x - 0.66, z - 0.66, x + 0.66, z + 0.66, H - 0.17, false, '#FFD37A', 'light'); } }
  for (const [a, b] of [[-7, 5], [11, 20]]) kit.window(8.96, a, 8.96, b, { y: G + 0.8, h: 2, pane: 1.5, face: [-1, 0] }); kit.window(-8.96, -7, -8.96, 20, { y: G + 0.8, h: 2, pane: 1.5, face: [1, 0] });
  for (const [a, b] of [[-8, -2.4], [2.4, 8]]) kit.window(a, 21.96, b, 21.96, { y: G + 0.8, h: 2, pane: 1.4, face: [0, -1] });
  p.gates(0, 2.6, 5, R, G); for (const s of [-1, 1]) kit.railing(s * 3.9, 2.6, s * 9, 2.6, { y: G, color: '#55585C' });
  p.tickets(-8.5, 12, R, G);
  for (const x of [-5.5, 5.5]) kit.box(x, G, 16, 1, H - G, 1, brick, { kind: 'brick', solid: true, walk: false, top: false, bottom: false });
  overhead(S, 'ew', { 1: 3.4, '-1': -3.4 }, 2.95, T - 0.4, [-60, -36, 24, 60], [-32, 32]);
  for (const z of [-22, 46]) p.hang('EXIT   Electric Ave, Northside Dr', 0, 2.95, z, 0, SW, SH, T - 0.4, [], { glow: true, bg: BLUE });
}
