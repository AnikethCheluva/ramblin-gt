// A cavern: rough dark rock both sides, pale curved panels, a grid with lamps down the middle, and the long escalators.
import { END, BED } from '../parts.js';
import { ORANGE, SW, sides, overhead, rng, PI, min, max, L, R, SH } from './common.js';

// Where you stand after coming in from the street, in the order of doors.js; yaw = the way you face. The door is in the
// wall 2.3 m behind that point.
export const hall = [{ x: -1.75, y: 33, z: 157.2, yaw: 0 }, { x: 1.75, y: 33, z: 157.2, yaw: 0 }, { x: -1.75, y: 33, z: -157.2, yaw: PI }, { x: 1.75, y: 33, z: -157.2, yaw: PI }];
export default async function build({ p, kit, pause, ...S }) {
  const G = 5, TOP = 33, Z0 = 106, Z1 = 155.5, Z2 = 159.5, floor = '#A6A5A3';
  S = { p, ...S };
  for (const s of [-1, 1]) p.tracks(s < 0 ? -7.9 : 2.7, s < 0 ? -2.7 : 7.9, [s * 4.65], { color: '#2B2824' });
  p.platform(-2.99, 2.99, [-2.99, 2.99], { color: floor, warn: '#E3C25A', pale: '#8F8D88' });
  for (const s of [-1, 1]) { await rock(p, kit, s, pause); kit.collider.box(s * 7.4, 0, 0.8, 2 * END, { y: BED, h: 9.5, walk: false }); }
  // the vault: panels from the rock up to the flat grid
  const side = (s) => [[6.95, 4.15], [6.5, 5.4], [5.6, 6.5], [4.4, 7.35], [3.1, 7.95], [1.9, 8.2], [1.88, 8.34]].map(([x, y]) => [s * x, y]), zEnd = Z0;
  for (const s of [-1, 1]) {
    for (let z = -zEnd, i = 0; z < zEnd - 0.1; z += 2.65, i++) p.vault(side(s), z, z + 2.6, [0, 3], '#F0EFEB', undefined, i % 2 ? 0.95 : 1.02);
    p.vault(side(s).map(([x, y]) => [x, y + 0.03]), -zEnd, zEnd, [0, 3], '#55534E');
    await pause();
  }
  p.flat(-1.9, -zEnd, 1.9, zEnd, 8.32, false, '#1D1D1F');
  for (let i = 0; i <= 8; i++) p.flat(-1.9 + i * 0.475 - 0.06, -zEnd, -1.9 + i * 0.475 + 0.06, zEnd, 8.2, false, '#8E8D89');
  for (let z = -zEnd; z <= zEnd; z += 0.62) p.flat(-1.9, z, 1.9, z + 0.16, 8.205, false, '#8E8D89');
  for (let z = -100; z <= 100; z += 4) for (const x of [-1.2, 1.2]) p.disc(x, 8.17, z, 0.2, '#FFF6E0');
  for (const s of [-1, 1]) { kit.box(s * 2.05, 8.02, 0, 0.1, 0.2, 2 * zEnd, '#FFF6E0', { kind: 'light', shade: false, bottom: true }); kit.ceiling(min(s * 1.9, s * 4.4), -zEnd, max(s * 1.9, s * 4.4), zEnd, 7.2); kit.ceiling(min(s * 4.4, s * 7.8), -END, max(s * 4.4, s * 7.8), END, 5.6); }
  kit.ceiling(-1.9, -zEnd, 1.9, zEnd, 8.1);
  await pause();
  // air ducts on posts along both walls, over an orange line
  for (const s of [-1, 1]) {
    p.pipe(s * 6.62, 2.95, 0.3, -END, END, '#8B8983');
    for (let z = -87; z <= 87; z += 6) kit.box(s * 6.72, BED, z, 0.16, 2.7 - BED, 0.16, '#7A7872', { shade: false, top: false, bottom: false });
    kit.box(s * 6.66, 1.5, 0, 0.06, 0.22, 2 * END, ORANGE, { shade: false, bottom: true });
    for (let z = -75; z <= 75; z += 30) p.sign(S.name, s * 6.58, 1.61, z, s < 0 ? R : L, 2.13, 0.4, { bg: ORANGE });
  }
  await pause();
  overhead(S, 'ns', { 1: 1.55, '-1': -1.55 }, 3, 8.2, [-55, 55], [-20, 20]);
  for (const z of [-74, 74]) p.hang('EXIT   Peachtree St', 0, 3, z, 0, SW, SH, 8.2, [], { glow: true });
  for (const z of [-64, -38, -10, 10, 38, 64]) { p.bench(0, z, { color: '#55534F', w: 3 }); p.bin(0, z + 2.6); }
  for (const z of [-45, 45]) { kit.box(0, 0, z, 0.7, 3, 0.25, '#17181A', { solid: true, walk: false }); for (const s of [-1, 1]) p.sign('DIRECTORY', 0, 2.5, z + s * 0.14, s > 0 ? PI : 0, 0.66, 0.2, { bg: '#17181A' }); }
  for (const s of [-1, 1]) {                                     // one end each
    const o = (z) => s * z, up = s > 0 ? PI : 0, zz = (a, b) => [min(o(a), o(b)), max(o(a), o(b))];
    p.endWall(s, -7.9, 7.9, [-4.65, 4.65], G - 0.2, '#8A8883', 'tile');
    p.flight(0, o(82.5), 0, G, up, { len: 9, w: 3, cheeks: [-1, 1], cheek: '#8F8D88', cheekKind: 'tile', color: '#8C8A86' });
    let [a, b] = zz(END, Z0);
    p.deck(-7.2, a, 7.2, b, G, { color: floor, under: null });
    for (const k of [-1, 1]) { p.parapet(k * 1.72, o(END), k * 7, o(END), G - 0.5, 1.6, 0.2, '#B9B7B2'); for (const f of [-1, 1]) p.sign(k * s > 0 ? 'Southbound' : 'Northbound', k * 4.2, G + 0.7, o(END) + f * 0.12, f > 0 ? PI : 0, 1.9, 0.36, { bg: ORANGE }); }
    sides(p, 7, a, b, G, 8.6, '#A5A39E', 'tile');
    if (s > 0) p.wall(7, b, -7, b, G, 8.6, '#A5A39E', 'tile', { open: [[4.3, 9.7, G, 8.3]] }); else p.wall(-7, a, 7, a, G, 8.6, '#A5A39E', 'tile', { open: [[4.3, 9.7, G, 8.3]] });
    p.gates(0, o(97), 5, R, G); for (const k of [-1, 1]) {                                    // rails stop you where the vault comes down
      kit.railing(k * 3.9, o(97), k * 4.8, o(97), { y: G, color: '#55585C' }); kit.railing(k * 4.8, o(END), k * 4.8, o(Z0), { y: G, color: '#55585C' });
      kit.collider.box(k * 5, o((END + Z0) / 2), 0.4, Z0 - END, { y: G - 0.5, h: 3, walk: false }); kit.ceiling(min(k * 4.4, k * 5.2), a, max(k * 4.4, k * 5.2), b, 6.9);
    }
    p.tickets(3.8, o(105.5), s > 0 ? 0 : PI, G, 2);
    // the escalator shaft, 58 m long
    const w = 5.4, dy = TOP - G, n = 8;
    const f = p.flight(0, o(Z0), G, TOP, up, { w, rise: 0.2, len: Z1 - Z0, color: '#4A4C4F', riser: '#36383A', lanes: 3 });
    const prof = [[-2.7, 0], [-2.7, 2.3], ...p.arc(0, 2.3, 2.7, 2.2, PI, 0, n).slice(1, -1), [2.7, 2.3], [2.7, 0]].map(([x, y]) => [x, y + G]);
    p.vault(prof.slice(0, 2), o(Z0), o(Z1), [0, G + 2], '#A9A8A4', 'tile', 0.85, dy); p.vault(prof.slice(-2), o(Z0), o(Z1), [0, G + 2], '#A9A8A4', 'tile', 0.85, dy);
    p.vault(prof.slice(1, -1), o(Z0), o(Z1), [0, G + 2], '#E6E5E1', undefined, 1, dy);
    p.spandrel(prof.slice(1, -1), o(Z0), 0, 8.6, '#A5A39E', 'tile'); p.spandrel(prof.slice(1, -1).map(([x, y]) => [x, y + dy]), o(Z1), o(200), 36.8, '#A5A39E', 'tile');
    for (const [z, y, to] of [[Z0, 8.3, o(200)], [Z1, 36.8, 0]]) p.quad([-2.7, y, o(z)], [2.7, y, o(z)], [2.7, y + 1.3, o(z)], [-2.7, y + 1.3, o(z)], [0, y, to], '#A5A39E', 'tile');   // the arch stands higher than the rooms at its ends
    for (const k of [-1, 1]) {
      p.bar([k * 2.6, G + 2.35, o(Z0)], [k * 2.6, TOP + 2.35, o(Z1)], 0.14, 0.16, '#FFF8E8', 'light');
      p.bar([k * 2.52, G + 1, o(Z0)], [k * 2.52, TOP + 1, o(Z1)], 0.1, 0.08, '#191B1D');
      for (let i = 0; i < 12; i++) { const h = dy / 12, d = (Z1 - Z0) / 12; kit.collider.box(k * 3.0, o(Z0 + (i + 0.5) * d), 0.6, d + 0.1, { y: G + h * i - 1, h: h + 6, walk: false }); }
    }
    for (let i = 0; i < 25; i++) { const d = (Z1 - Z0) / 25, [q0, q1] = zz(Z0 + i * d, Z0 + (i + 1) * d); kit.ceiling(-2.7, q0, 2.7, q1, G + dy * i / 25 + 4.0); }
    await pause();
    // street landing
    [a, b] = zz(Z1, Z2);
    p.deck(-7, a, 7, b, TOP, { color: '#8F8D88', under: null });
    sides(p, 7, a, b, TOP, 36.8, '#A5A39E', 'tile'); p.soffit(-7, a, 7, b, 36.8, '#C9C8C4');
    if (s > 0) { p.wall(7, b, -7, b, TOP, 36.8, '#A5A39E', 'tile'); p.wall(-7, a, 7, a, TOP, 36.8, '#A5A39E', 'tile', { open: [[4.3, 9.7, TOP, 36.4]] }); }
    else { p.wall(-7, a, 7, a, TOP, 36.8, '#A5A39E', 'tile'); p.wall(7, b, -7, b, TOP, 36.8, '#A5A39E', 'tile', { open: [[4.3, 9.7, TOP, 36.4]] }); }
    for (const x of [-4.2, 0, 4.2]) p.flat(x - 0.9, o(157.3) - 0.2, x + 0.9, o(157.3) + 0.2, 36.77, false, '#FFF6E0', 'light');
  }
}

// Peachtree Center: bare rock, rough quads pushed in and out, along x = side * 7.
async function rock(p, kit, s, pause) {
  const rnd = rng(s > 0 ? 991 : 313), nz = 200, ny = 7, dz = 2 * END / nz, ys = [BED, -0.4, 0.45, 1.3, 2.1, 2.9, 3.7, 5.2], g = [], tone = ['#4A4239', '#574E42', '#3D362F', '#6A6053', '#2F2B27'];
  for (let i = 0; i <= nz; i++) g.push(ys.map((y, j) => [s * (7.0 + rnd() * 0.75 + (j === ny ? 0.1 : 0)), y + (j && j < ny ? (rnd() - 0.5) * 0.5 : 0), -END + (i + (i && i < nz ? (rnd() - 0.5) * 0.5 : 0)) * dz]));
  for (let i = 0; i < nz; i++) {
    for (let j = 0; j < ny; j++) { const k = 0.75 + rnd() * 0.4; p.quad(g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1], [0, 2, g[i][j][2]], tone[Math.floor(rnd() * 5)], 'carpet', [k, k, k, k]); }
    if (i % 40 === 39) await pause();
  }
}
