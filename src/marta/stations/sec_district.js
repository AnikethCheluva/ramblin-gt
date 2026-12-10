// One wide vault over an empty island: square coffers with dark red panels, leaning ribbed walls, a shiny brown floor.
import { END, BED } from '../parts.js';
import { SW, sides, overhead, PI, min, max, L, R, SH, BLUE } from './common.js';

// Where you stand after coming in from the street, in the order of doors.js; yaw = the way you face. The door is in the
// wall 2.3 m behind that point.
export const hall = [{ x: 0, y: 9.9, z: 92.7, yaw: 0 }, { x: 0, y: 4.5, z: -107.7, yaw: PI }];
export default async function build({ p, kit, pause, ...S }) {
  S = { p, ...S };
  const W = 11.3, conc = '#5F5A4E', G = 9.9, E = 50, Z = 95, H = 14.2;
  for (const s of [-1, 1]) p.tracks(s < 0 ? -12 : 7, s < 0 ? -7 : 12, [s * 8.97]);
  p.platform(-7.31, 7.31, [-7.31, 7.31], { color: '#7D6250', kind: 'tile', warn: '#E3C25A', pale: '#A39D90' });
  // leaning ribbed walls
  for (const s of [-1, 1]) {
    for (let z = -END, i = 0; z < END - 0.1; z += 0.915, i++) p.quad([s * 11.85, BED, z], [s * 11.85, BED, z + 0.915], [s * W, 4.2, z + 0.915], [s * W, 4.2, z], [0, 2, z], i % 2 ? '#5F5A4E' : '#524D43', undefined, [0.7, 0.7, 1, 1]);
    kit.collider.box(s * 11.95, 0, 1, 2 * END, { y: BED - 0.5, h: 16.5, walk: false });
    kit.box(s * (W - 0.1), 2.3, 0, 0.1, 0.2, 2 * END, BLUE, { shade: false, bottom: true });
    for (let z = -75; z <= 75; z += 30) p.sign(S.name, s * (W - 0.17), 2.4, z, s < 0 ? R : L, 2.13, 0.4, { bg: BLUE });
    await pause();
  }
  // the vault
  const arch = p.arc(0, -2.9, 13.5, 12, PI - 0.578, 0.578, 10), inner = arch.map(([x, y]) => [x * 0.965, y - 0.55]);
  p.vault(arch, -END, E, [0, 0], '#7A3323', undefined, 0.75);
  const bw = 0.34, ribs = 46, step = (E + END) / ribs;
  for (let i = 1; i < inner.length - 1; i++) { const [x, y] = inner[i], [X, Y] = arch[i]; p.flat(x - bw / 2, -END, x + bw / 2, E, y, false, '#8A8475'); for (const s of [-1, 1]) p.quad([x + s * bw / 2, y, -END], [X + s * bw / 2, Y, -END], [X + s * bw / 2, Y, E], [x + s * bw / 2, y, E], [x + s * 9, y, 0], '#8A8475', undefined, [0.8, 0.45, 0.45, 0.8]); }
  for (let j = 0; j <= ribs; j++) {
    const z = min(E - bw / 2, max(-END + bw / 2, -END + j * step));
    p.vault(inner, z - bw / 2, z + bw / 2, [0, 0], '#8A8475', undefined, 0.95);
    for (let i = 1; i < arch.length; i++) for (const s of [-1, 1]) p.quad([inner[i - 1][0], inner[i - 1][1], z + s * bw / 2], [inner[i][0], inner[i][1], z + s * bw / 2], [arch[i][0], arch[i][1], z + s * bw / 2], [arch[i - 1][0], arch[i - 1][1], z + s * bw / 2], [0, 4, z + s * 99], '#8A8475', undefined, [0.8, 0.8, 0.45, 0.45]);
    if (j % 2 && j < ribs) for (const i of [3, 5, 7]) { const x = (inner[i - 1][0] + inner[i][0]) / 2; if ((j + i) % 4 < 2) p.disc(x, (inner[i - 1][1] + inner[i][1]) / 2 + 0.1, z + step / 2, 0.22, '#FFF3DC'); }
    if (j % 12 === 11) await pause();
  }
  for (let i = 1; i < inner.length; i++) kit.ceiling(min(inner[i - 1][0], inner[i][0]) - 0.6, -END, max(inner[i - 1][0], inner[i][0]) + 0.6, E, min(inner[i - 1][1], inner[i][1]));
  // the tall east end: arch wall, hall and a wide bank of escalators
  for (let i = 1; i < arch.length; i++) p.quad([arch[i - 1][0], inner[i - 1][1], E], [arch[i][0], inner[i][1], E], [arch[i][0], H, E], [arch[i - 1][0], H, E], [0, 8, E + 50], '#777163', 'boards');
  sides(p, W, E, Z, 4.2, H, '#777163', 'boards');
  p.wall(W, Z, -W, Z, G, H, '#777163', 'boards');
  p.endWall(1, -W, W, [-8.97, 8.97], G - 0.5, conc, 'boards'); p.endWall(-1, -12, 12, [-8.97, 8.97], 9.4, conc, 'boards', { open: [[-3, 3, 4.5, 7.4]] });
  p.coffers(-W, E, W, Z, H - 0.9, { pitch: 3.6, beam: '#8A8475', panel: '#5F594C', lamp: 1, r: 0.28 });
  p.deck(-W, 71.5, W, Z, G, { color: '#7D6250', kind: 'tile', under: '#6E685B', rim: conc });
  p.flight(0, 54.5, 0, G, PI, { len: 17, w: 8.4, cheeks: [-1, 1], cheek: '#8D877A', color: '#55575A', riser: '#3F4144', lanes: 4 });
  for (const s of [-1, 1]) { p.parapet(s * 4.42, 71.5, s * W, 71.5, G - 0.5, 1.58, 0.2, '#8D877A'); }
  await pause();
  p.gates(0, 82, 8, R, G); for (const s of [-1, 1]) kit.railing(s * 5.9, 82, s * W, 82, { y: G, color: '#55585C' });
  for (const [a, b] of [[-10.5, -2.6], [2.6, 10.5]]) kit.window(a, Z - 0.04, b, Z - 0.04, { y: G + 0.3, h: 2.7, pane: 2, face: [0, -1] });
  for (const s of [-1, 1]) kit.cyl(s * 8.4, G, 88.5, 1.1, H - 0.9 - G, '#8D877A', { sides: 14, open: true, solid: true, walk: false });
  p.tickets(-7.5, 94.5, 0, G); p.hang('EXIT   State Farm Arena', 0, 4.4, 48, 0, SW, SH, 8, [], { glow: true, bg: BLUE });
  // the short stair and the hall at the west end
  p.flight(0, -83.7, 0, 4.5, 0, { len: 7.8, w: 5, cheeks: [-1, 1], cheek: '#8D877A', color: '#75695C' });
  p.deck(-6, -110, 6, -END, 4.5, { color: '#7D6250', kind: 'tile' });
  p.wall(-6, -110, 6, -110, 4.5, 7.9, '#777163', 'boards'); sides(p, 6, -110, -END, 4.5, 7.9, '#777163', 'boards'); p.wall(6, -END, -6, -END, 4.5, 7.9, '#777163', 'boards', { open: [[3, 9, 4.5, 7.4]] });
  p.coffers(-6, -110, 6, -END, 7.8, { depth: 0.65, pitch: 3, beam: '#8A8475', panel: '#7A3323', lamp: 1, r: 0.24 });
  p.gates(0, -101, 5, R, 4.5); for (const s of [-1, 1]) kit.railing(s * 3.9, -101, s * 6, -101, { y: 4.5, color: '#55585C' });
  p.tickets(5.5, -105.5, L, 4.5, 2); p.hang('EXIT   Mercedes-Benz Stadium', 0, 4.1, -80, 0, SW, SH, 8, [], { glow: true, bg: BLUE });
  overhead(S, 'ew', { 1: 5.8, '-1': -5.8 }, 3.4, 6.2, [-50, 10], [-20, 30]);
  for (const z of [-66, -2]) p.bin(0, z);
}
