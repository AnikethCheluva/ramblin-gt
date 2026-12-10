// Windows over the motorway, black columns, white tile on a dark base, a glass vault with red metal over the stair.
import { END, BED } from '../parts.js';
import { ORANGE, TO, SW, DOTS, sides, names, overhead, midRail, arcPts, PI, min, max, L, R, SH } from './common.js';

// Where you stand after coming in from the street, in the order of doors.js; yaw = the way you face. The door is in the
// wall 2.3 m behind that point.
export const hall = [{ x: -7.3, y: 4.2, z: -27.4, yaw: L }, { x: 7.3, y: 4.2, z: -3.6, yaw: R }];
export default async function build({ p, kit, pause, ...S }) {
  const W = 9.6, white = '#D9D6CC', dark = '#4E5154', G = 4.2, T = 3.95;
  S = { p, ...S };
  p.tracks(-4.4, 4.4, [-2.45, 2.45]);
  for (const s of [-1, 1]) p.platform(min(s * 4.11, s * W), max(s * 4.11, s * W), [s * 4.11], { color: dark, kind: 'tile', warn: '#D8D4C8' });
  sides(p, W, -END, END, 0, 0.35, '#3A3D40', 'tile'); sides(p, W, -END, END, 0.35, T + 0.1, white, 'tile');
  for (const s of [-1, 1]) p.endWall(s, -W, W, [-2.45, 2.45], T + 0.1, white, 'tile');
  const hE = [-W, -10.5, -7.0, -5], hW = [7.0, 9.5, W, 15];
  p.slats(-W, -END, W, END, T, { pitch: 0.32, w: 0.23, color: '#DAD7CE', holes: [hE, hW] });
  for (const x of [-5.3, 5.3]) for (let z = -90; z < 90; z += 3.1) p.flat(x - 0.2, z, x + 0.2, z + 2.8, T - 0.02, false, '#FFF6E2', 'light');
  await pause();
  for (const s of [-1, 1]) for (let z = -86; z < 86; z += 8.6) {
    if (s < 0 ? z > -45 && z < 2 : z > -24 && z < 20) continue;
    kit.window(s * (W - 0.03), z, s * (W - 0.03), z + 7.2, { y: 0.95, h: 2.1, pane: 1.8, face: [-s, 0] });
    kit.box(s * (W - 0.08), 0.85, z + 3.6, 0.2, 0.1, 7.4, '#2A2C2F', { shade: false });
  }
  midRail(p, kit);
  for (let z = -84; z <= 84; z += 6) kit.box(0, BED, z, 0.8, T - BED, 0.8, '#1E1F22', { kind: 'tile', shade: false, top: false, bottom: false, ao: [0.7, 1] });
  await pause();
  // two street houses and the bridge over the tracks
  const D = { t: 0.25, color: dark, kind: 'tile', under: null, rim: white };
  p.deck(-15, -40, -5, -5, G, { ...D, holes: [[-W, -10.5, -7.0, -5]] }); p.deck(5, -20, 15, 15, G, { ...D, holes: [[7.0, 9.5, W, 15]] }); p.deck(-5, -16, 5, -10, G, D);
  const H = 8.4;
  p.wall(-15, -5, -15, -40, G, H, white, 'tile'); p.wall(-15, -40, -5, -40, G, H, white, 'tile'); p.wall(-5, -5, -15, -5, G, H, white, 'tile'); p.wall(-5, -40, -5, -5, G, H, white, 'tile', { open: [[24, 30, G, 7.4]] });
  p.wall(15, -20, 15, 15, G, H, white, 'tile'); p.wall(5, -20, 15, -20, G, H, white, 'tile'); p.wall(15, 15, 5, 15, G, H, white, 'tile'); p.wall(5, 15, 5, -20, G, H, white, 'tile', { open: [[25, 31, G, 7.4]] });
  p.wall(-5, -16, 5, -16, G, 7.4, white, 'tile'); p.wall(5, -10, -5, -10, G, 7.4, white, 'tile');
  for (const [z, n] of [[-15.96, 1], [-10.04, -1]]) kit.window(-4.6, z, 4.6, z, { y: G + 0.9, h: 1.7, pane: 1.8, face: [0, n] });
  p.slats(-5, -16, 5, -10, 7.28, { pitch: 0.32, w: 0.23 }); p.flat(-4, -13.2, 4, -12.8, 7.26, false, '#FFF6E2', 'light');
  kit.window(-14.96, -39, -14.96, -6, { y: G + 0.9, h: 2.2, pane: 2, face: [1, 0] }); kit.window(14.96, -19, 14.96, 14, { y: G + 0.9, h: 2.2, pane: 2, face: [-1, 0] });
  p.slats(-15, -40, -5, -5, H - 0.12, { pitch: 0.32, w: 0.23 });
  for (const x of [-12.5, -7.5]) p.flat(x - 0.2, -38, x + 0.2, -7, H - 0.14, false, '#FFF6E2', 'light');
  await pause();
  const v = [6.1, 11.1, -8, 14.6], cx = 8.6, r = 2.5;          // the vault: x0, x1, z0, z1
  p.slats(5, -20, 15, 15, H - 0.12, { pitch: 0.32, w: 0.23, holes: [[v[0], v[2], v[1], v[3]]] });
  p.flat(12.8, -18, 13.2, 13, H - 0.14, false, '#FFF6E2', 'light');
  for (const s of [0, 1]) p.wall(v[s], s ? v[2] : v[3], v[s], s ? v[3] : v[2], H - 0.2, H + 0.5, '#C9C5BA', undefined, { solid: false });
  p.wall(v[0], v[2], v[1], v[2], H - 0.2, H + 0.5, '#C9C5BA', undefined, { solid: false }); p.wall(v[1], v[3], v[0], v[3], H - 0.2, H + 0.5, '#C9C5BA', undefined, { solid: false });
  const A = p.arc(cx, H + 0.5, r, r, 0, PI, 8);
  A.slice(1).forEach((b, i) => { const a = A[i]; p.quad([a[0], a[1], v[2]], [b[0], b[1], v[2]], [b[0], b[1], v[3]], [a[0], a[1], v[3]], [cx, H, 3], '#D7DADB', 'window', [1, 1, 1, 1], [0, i, 0, i + 1, 18, i + 1, 18, i]); });
  for (const z of [v[2], v[3]]) for (let i = 0; i < 4; i++) p.quad([A[i][0], A[i][1], z], [A[i + 1][0], A[i + 1][1], z], [A[7 - i][0], A[7 - i][1], z], [A[8 - i][0], A[8 - i][1], z], [cx, H, 3], '#D7DADB', 'window', [1, 1, 1, 1], [i, i, i, i + 1, 4 - i, i + 1, 4 - i, i]);
  kit.ceiling(v[0], v[2], v[1], v[3], H + 1.6);
  sculpture(p, cx, H + 0.75, v[2] + 1.5, v[3] - 1);
  await pause();
  p.flight(-8.3, -3, 0, G, 0, { len: 7.5, w: 2.4, cheeks: [1], cheek: dark, cheekKind: 'tile', color: '#54575A' });
  p.flight(8.3, 17, 0, G, 0, { len: 7.5, w: 2.4, cheeks: [-1], cheek: dark, cheekKind: 'tile', color: '#54575A' });
  p.guard(-W, -10.5, -7.1, -5, G, ['z0', 'z1', 'x0'], { solid: true, color: white, kind: 'tile' }); p.guard(7.1, 9.5, W, 15, G, ['z0', 'z1', 'x1'], { solid: true, color: white, kind: 'tile' });
  // beside the holes the hall floor goes on to the outer walls
  p.parapet(-W, -10.5, -W, -5, G, 1.08, 0.18, white, 'tile'); p.parapet(W, 9.5, W, 15, G, 1.08, 0.18, white, 'tile');
  for (const s of [-1, 1]) {
    const z = s < 0 ? -20 : 1.5;
    p.gates(s * 10, z + (s < 0 ? 0 : 3), 4, R, G); for (const [a, b] of [[5, 7.0], [13.0, 15]]) kit.railing(s * a, z + (s < 0 ? 0 : 3), s * b, z + (s < 0 ? 0 : 3), { y: G, color: '#55585C' });
    p.tickets(s * 14.4, s < 0 ? -34 : -12, s < 0 ? R : L, G);
    p.hang(TO.ns[s], s * 8.3, G + 2.3, s < 0 ? -5.12 : 14.88, 0, 1.9, 0.36, G, DOTS.ns);   // on the wall over the stair
    p.hang('EXIT   ' + S.doors[s < 0 ? 0 : 1], s * 6.6, 2.95, s < 0 ? 2 : 21, 0, SW, SH, T, [], { glow: true });
    p.bin(s * (W - 1.05), s < 0 ? 8 : 26);
    for (const z2 of [-70, -50, 34, 56, 76]) p.bench(s * 9.05, z2, { color: '#2F3235', kind: 'tile', walk: true });
  }
  names(S, W, 3.32, [-82, -60, 30, 60, 82], { h: 0.4, w: 2.13 }); for (const [s, z] of [[-1, -30], [-1, 4], [1, -8], [1, 21.5]]) p.sign(S.name, s * (W - 0.03), 2.2, z, s < 0 ? R : L, 2.4, 0.45, { bg: ORANGE });   // between the windows
  for (let x = -13.9; x < -8; x += 0.95) { kit.box(x, G, -39.4, 0.8, 1.5, 0.12, '#9E2B20', { shade: false }); kit.box(x, G + 0.4, -39.0, 0.8, 0.1, 0.7, '#9E2B20', { solid: true, walk: false }); }   // red seats in a row
  overhead(S, 'ns', { 1: 6.1, '-1': -6.1 }, 2.95, T, [-62, -22, 44, 70], [-40, 30]);
}

// Civic Center: red bent plates round a spine under the glass vault.
function sculpture(p, x, y, z0, z1) {
  const red = ['#B7352A', '#8E241D', '#C94A36'], n = 9;
  p.bar([x, y + 0.06, z0], [x, y + 0.06, z1], 0.16, 0.12, '#7E211B');
  for (let i = 0; i < n; i++) {
    const z = z0 + (z1 - z0) * (i + 0.5) / n, a = i * 0.8, at = (s, t, d) => [x + s, y + t, z - 0.15 + d * 1];
    for (const [r, q, o, sw, dd] of [[0.95, 0.3, a, 2.3, 0.1], [0.62, 0.2, a + 3.1, 2.6, 0.3]]) { const A = arcPts(0, 0, r, o, o + sw, 7), B = arcPts(0, 0, r - q, o, o + sw, 7); p.strip(at, A, B, dd, dd + 0.12, red[i % 3]); p.strip((s, t, d) => at(s, t, 2 * dd - d), A, B, dd, dd + 0.001, red[i % 3]); }
  }
}
