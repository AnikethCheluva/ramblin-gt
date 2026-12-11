// One low, wide vault over an empty island: square coffers with dark red panels, ribbed walls with a thin blue line of
// signs, a shiny brown floor. Flat waffle ceilings at both ends: daylight under the road bridges in the west, escalators
// to a half-way floor in the east. The way to the arena leaves that floor sideways (+x, north).
import { END, BED } from '../parts.js';
import { TO, DOTS, PI, min, max, L, R, BLUE } from './common.js';
import { helpers } from './five_points.js';

// Where you stand after coming in from the street, in the order of doors.js; yaw = the way you face. The door is in the
// wall 2.3 m behind that point.
export const hall = [{ x: 55.7, y: 9.9, z: 70, yaw: L }, { x: 0, y: 4.5, z: -107.7, yaw: PI }];
const W = 11.3, M = 5.5, G = 9.9, WA = -60, EA = 34, HW = 7.6, HE = 9.3, WO = -66;   // half width; floors; ends of the vault; flat ceilings; where the west walls open
const CONC = '#6B665A', WALL = '#575248', RIB = '#50493F', RIB2 = '#3F3A31', RED = '#5E281C', FLOOR = '#46302A', LAMP = '#FFF6E6';
export default async function build({ p, kit, pause, ...S }) {
  S = { p, ...S };
  const g = helpers(p, kit), S2 = [-1, 1], mir = (s, x0, z0, x1, z1) => s > 0 ? [x0, z0, x1, z1] : [-x1, z1, -x0, z0];
  for (const s of S2) p.tracks(s < 0 ? -11.9 : 7, s < 0 ? -7 : 11.9, [s * 8.97]);
  p.platform(-7.31, 7.31, [-7.31, 7.31], { color: FLOOR, kind: 'paver', warn: '#EBC02F', pale: '#A7A196', side: '#6E6A60' });
  // the floor shines: paler under the middle row of lamps and toward the daylight in the west (the same brick, 12 mm up)
  const shine = (x0, z0, x1, z1, a, b, c, d) => p.quad([x0, 0.012, z0], [x1, 0.012, z0], [x1, 0.012, z1], [x0, 0.012, z1], 'up', FLOOR, 'paver', [a, b, c, d]);
  for (const s of [-1, 1]) { const q = (z0, z1, m0, m1) => { const a = 1 + m0, b = 1 + m1; s > 0 ? shine(0, z0, 5.6, z1, a, 1, 1, b) : shine(-5.6, z0, 0, z1, 1, a, b, 1); }; q(-83, -62, 1.1, 0.55); q(-62, -40, 0.55, 0.3); q(-40, 30, 0.3, 0.3); q(30, 32, 0.3, 0); }
  // ---------------------------------------------------------------- walls: a smooth foot, a ledge, upright ribs, a pipe and the blue line
  for (const s of S2) {
    const cut = [[WO, END, 4], [-84, WO, 2.5]];                    // [from, to, top]: in the west only a low wall, then nothing
    p.wall(...mir(s, 11.6, -END, 11.6, -84), BED, 0.25, WALL, undefined, { solid: false });
    p.wall(...mir(s, 11.6, -84, 11.6, END), BED, 0.75, WALL, undefined, { solid: false, ao: [0.6, 0.95] });
    p.flat(min(s * 11.6, s * W), -84, max(s * 11.6, s * W), END, 0.75, true, CONC); p.wall(...mir(s, W, -84, W, END), 0.7, 0.8, CONC, undefined, { solid: false });
    for (const [a, b, top] of cut) for (let z = a, n = Math.round((b - a) / 0.21), d = (b - a) / n, i = 0; i < n; i++, z += d) p.quad([s * W, 0.8, z], [s * W, 0.8, z + d], [s * W, top, z + d], [s * W, top, z], [0, 2, z], i % 2 ? RIB : RIB2, undefined, [0.8, 0.8, 1, 1]);
    p.flat(min(s * W, s * (W + 0.5)), -84, max(s * W, s * (W + 0.5)), WO, 2.5, true, CONC);
    kit.collider.box(s * 11.95, 0, 1.3, 2 * END, { y: BED - 0.5, h: M - BED, walk: false });
    kit.box(s * (W - 0.06), 2.0, 3.75, 0.12, 0.24, 2 * END - 7.5, BLUE, { shade: false, bottom: true }); kit.box(s * (W - 0.1), 2.38, 3.75, 0.1, 0.1, 2 * END - 7.5, '#57534A', { shade: false, bottom: true });
    for (let z = -80; z <= 84; z += 9) p.sign(S.name, s * (W - 0.135), 2.12, z, -s * R, 1.17, 0.22, { bg: BLUE });
    p.quad([s * W, 3.98, WA], [s * W, 3.98, EA], [s * 11.54, 4.56, EA], [s * 11.54, 4.56, WA], [0, 3, 0], CONC);
    await pause();
    // above the ribs: plain concrete up to the flat ceilings
    const w = (a, b, y0, y1) => p.wall(...mir(s, W, a, W, b), y0, y1, WALL, 'boards', { solid: false });
    w(WO, WA, 4, HW); w(EA, 64, 4, HE); w(64, 76, 4, s > 0 ? M : HE); w(76, END, 4, HE); if (s > 0) w(64, 76, 8.9, HE);
  }
  for (const s of S2) kit.collider.box(s * 11.8, s > 0 ? (EA + 64) / 2 : 62, 1, s > 0 ? 64 - EA : 2 * (62 - EA), { y: M - 0.3, h: 5, walk: false });
  kit.collider.box(11.8, 82, 1, 12, { y: M - 0.3, h: 5, walk: false });
  // ---------------------------------------------------------------- the vault
  const arc = (r) => p.arc(0, 6.3 - 28.9, r, r, PI / 2 + 0.402, PI / 2 - 0.402, 10), inner = arc(28.9), arch = arc(29.45), bw = 0.36, ribs = 40, step = (EA - WA) / ribs, ao = [0.85, 0.45, 0.45, 0.85], glow = (x) => 1.35 - 0.75 * Math.abs(x) / W;
  p.vault(arch, WA, EA, [0, 0], RED, undefined, 0.8);
  for (let i = 1; i < inner.length - 1; i++) {
    const [x, y] = inner[i], [X, Y] = arch[i];
    const k = glow(x); p.quad([x - bw / 2, y - 0.01, WA], [x + bw / 2, y - 0.01, WA], [x + bw / 2, y - 0.01, EA], [x - bw / 2, y - 0.01, EA], 'down', CONC, undefined, [k, k, k, k]);
    for (const s of S2) p.quad([x + s * bw / 2, y, WA], [X + s * bw / 2, Y, WA], [X + s * bw / 2, Y, EA], [x + s * bw / 2, y, EA], [x + s * 9, y, 0], CONC, undefined, ao);
  }
  await pause();
  for (let j = 0; j <= ribs; j++) {
    const z = min(EA - bw / 2, max(WA + bw / 2, WA + j * step));
    for (let i = 1; i < arch.length; i++) { const a = glow(inner[i - 1][0]), b = glow(inner[i][0]); p.quad([...inner[i - 1], z - bw / 2], [...inner[i], z - bw / 2], [...inner[i], z + bw / 2], [...inner[i - 1], z + bw / 2], [0, 0, z], CONC, undefined, [a, b, b, a]); }
    for (let i = 1; i < arch.length; i++) for (const s of S2) p.quad([...inner[i - 1], z + s * bw / 2], [...inner[i], z + s * bw / 2], [...arch[i], z + s * bw / 2], [...arch[i - 1], z + s * bw / 2], [0, 4, z + s * 99], CONC, undefined, [0.85, 0.85, 0.45, 0.45]);
    if (j % 10 === 9) await pause();
  }
  for (let i = 1; i < inner.length; i++) kit.ceiling(min(inner[i - 1][0], inner[i][0]) - 0.6, WA, max(inner[i - 1][0], inner[i][0]) + 0.6, EA, min(inner[i - 1][1], inner[i][1]));
  const can = (x, z, y, d = 0.55) => { kit.cyl(x, y - d, z, 0.2, d, '#D9D6CE', { sides: 10 }); p.disc(x, y - d - 0.01, z, 0.18, LAMP); };   // white drum lamps under the ribs
  for (let j = 1; j < ribs; j += 2) can(0, WA + j * step, 6.3, 0.45);
  for (let j = 3; j < ribs; j += 4) for (const k of [2, 4, 6, 8]) if ((j + k) % 8 < 4) can(inner[k][0], WA + j * step, inner[k][1], 0.45);
  await pause();
  // the arch beams that close it, and the flat waffles beyond
  for (const [z, H, s] of [[WA, HW, -1], [EA, HE, 1]]) {
    const deep = inner.map(([x, y]) => [x * 1.001, y - 0.18]);
    for (let i = 1; i < deep.length; i++) for (const [f, t] of [[s * 0.02, s], [-s * 1.1, -s]]) if (t === s || i) p.quad([...deep[i - 1], z + f], [...deep[i], z + f], [deep[i][0], t === s ? H : inner[i][1] + 0.02, z + f], [deep[i - 1][0], t === s ? H : inner[i - 1][1] + 0.02, z + f], [0, 5, z + t * 99], CONC);
    p.vault(deep, min(z + s * 0.02, z - s * 1.1), max(z + s * 0.02, z - s * 1.1), [0, 0], '#9A9484');
  }
  const flat = { depth: 0.75, pitch: 2.1, bw: 0.28, beam: CONC, panel: '#5A5548', lamp: 99 };
  p.coffers(-W - 0.05, -END, W + 0.05, WA, HW, flat);
  for (const [i, k] of [[3, 0], [3, 1], [3, 2], [3, 4], [1, 0], [1, 1], [1, 4], [-1, 3], [-1, 4], [-2, 8], [2, 8], [0, 11]]) { const x = i * 2.064, z = -61.05 - 2.1 * k; p.disc(x, HW + 0.28, z, 0.2, '#FFFDF6'); p.flat(x - 0.84, z - 0.84, x + 0.84, z + 0.84, HW + 0.38, false, '#E4DECF'); }   // lamps shut in single coffers
  await pause();
  // ---------------------------------------------------------------- west: daylight under the road bridges, stair, lift
  for (const s of S2) {
    const x = s * 11.35;
    // the near end of the opening has cut corners
    p.quad([x, 2.5, WO], [x, 2.5, WO - 1.3], [x, 2.5, WO], [x, 4, WO], [0, 4, WO], WALL); p.quad([x, HW, WO], [x, HW, WO - 1.3], [x, HW, WO], [x, 6.1, WO], [0, 4, WO], WALL);
    p.flat(min(s * W, s * 16), -END, max(s * W, s * 16), WO + 2, HW - 0.3, false, '#4B4840'); p.flat(min(s * 11.6, s * 16), -END, max(s * 11.6, s * 16), WO + 2, 0.2, true, '#7F7C70', 'stone');
    if (s > 0) kit.window(16, -END, 16, WO + 2, { y: 0.2, h: 7.6, pane: 40, face: [-1, 0] }); else kit.window(-16, WO + 2, -16, -END, { y: 0.2, h: 7.6, pane: 40, face: [1, 0] });
    p.wall(...mir(s, 16, WO + 2, W, WO + 2), 0.2, 7.3, '#5F5B50', undefined, { solid: false });
    p.wall(...mir(s, W, -END, 16, -END), 0.2, 7.7, '#5F5B50', undefined, { solid: false }); kit.box(s * 11.47, 7.2, (WO - END) / 2, 0.3, 0.42, WO + END, CONC, { shade: false, bottom: true });
    for (const z of [-70.5, -76, -81.5, -87]) kit.cyl(s * 13.1, 0.2, z, 0.6, 7.1, '#C2BCAE', { sides: 12, open: true });
    kit.box(s * 15.2, 4.9, (WO - END) / 2, 0.8, 1.3, WO + END, '#A8A294', { shade: false, bottom: true });   // the road bridge outside
    kit.box(s * 14.6, 0.2, -77, 0.3, 1.5, 28, '#8C5F4C', { kind: 'paver', shade: false });
    kit.window(...(s > 0 ? [7.2, -END + 0.02, 11.2, -END + 0.02] : [-11.2, -END + 0.02, -7.2, -END + 0.02]), { y: 4.1, h: 3.1, pane: 4, face: [0, 1] });
    for (const x of [7.1, 9.2, 11.3]) kit.box(s * x, 3.8, -END + 0.15, 0.4, 3.8, 0.3, CONC, { shade: false, bottom: false });
  }
  p.endWall(-1, -12, 12, [-8.97, 8.97], HW + 0.7, WALL, 'boards', { open: [[-2.6, 2.6, 4.5, 7.3]] });
  p.flight(0, -83.7, 0, 4.5, 0, { len: 7.8, w: 4.2, cheeks: [-1, 1], cheek: CONC, color: '#7C7468' });
  p.post(-4.5, -90, 2.6, 2.9, 0, HW, WALL); p.lift(-4.5, -88.54, PI, 0); p.post(4.0, -90.4, 1.6, 2.1, 0, HW, WALL);
  p.deck(-6, -110, 6, -END, 4.5, { color: FLOOR, kind: 'paver' });
  p.wall(-6, -110, 6, -110, 4.5, 7.9, WALL, 'boards'); for (const s of S2) p.wall(...mir(s, 6, -110, 6, -END), 4.5, 7.9, WALL, 'boards'); p.wall(6, -END, -6, -END, 4.5, 7.9, WALL, 'boards', { open: [[3.4, 8.6, 4.5, 7.3]] });
  p.coffers(-6, -110, 6, -END, 7.4, { depth: 0.65, pitch: 2.4, beam: CONC, panel: RED, lamp: 1, r: 0.2, light: LAMP });
  p.gates(0, -101, 6, R, 4.5); for (const s of S2) p.fence(s * 4.02, -101, s * 5.95, -101, 4.5);
  p.tickets(5.6, -106, L, 4.5, 2); p.maps(-5.98, -105, R, 4.5);
  await pause();
  // ---------------------------------------------------------------- east: escalators from both sides to the half-way floor
  const pit = [-2.5, 79, 0.9, 86];
  g.bank(0, 33, 0, M, PI, 9.5, [[-1, 1.35, 1], [1, 1.35, 1]], [[-1.85, 'steel'], [0, 'steel'], [1.85, 'steel']]);
  g.bank(-0.8, 88.5, 0, M, 0, 9.5, [[-0.85, 1.3, 1], [0.8, 1.45]], [[-1.65, 'steel'], [0, 'steel'], [1.65, 'steel']]);
  g.slab(-4.6, 42.5, 4.6, 58, M, 0.5, FLOOR, 'paver', null); g.slab(-W - 0.1, 58, W + 0.1, 87, M, 0.5, FLOOR, 'paver', null, [pit]);
  for (const s of S2) { g.curb([[s * 2, 42.6], [s * 4.5, 42.6], [s * 4.5, 58.1], [s * W, 58.1]], 4.2, M + 1.1); g.curb([[s > 0 ? 1.0 : -2.6, 78.9], [s > 0 ? 1.0 : -2.6, 86.1]], 4.3, M + 1.1); }
  g.curb([[-2.6, 86.1], [1, 86.1]], 4.3, M + 1.1);
  const low = { depth: 0.6, pitch: 2.4, bw: 0.3, beam: CONC, panel: '#565144', lamp: 2, r: 0.2, light: LAMP };
  p.coffers(-4.6, 42.5, 4.6, 58, 4.35, low); p.coffers(-W - 0.05, 58, W + 0.05, 78.9, 4.35, low); p.coffers(-W - 0.05, 86.2, W + 0.05, END, 4.35, low); p.coffers(-W - 0.05, 78.9, -2.6, 86.2, 4.35, low); p.coffers(1, 78.9, W + 0.05, 86.2, 4.35, low);
  p.endWall(1, -12, 12, [-8.97, 8.97], 4.5, WALL, 'boards'); p.wall(W, 87, -W, 87, M, HE, WALL, 'boards');
  for (const s of S2) kit.cyl(s * 3.6, 0, 76, 0.5, 4.4, CONC, { sides: 14, open: true, solid: true, walk: false }), kit.cyl(s * 3.6, 0, 61, 0.5, 4.4, CONC, { sides: 14, open: true, solid: true, walk: false });
  p.coffers(-W - 0.05, EA, W + 0.05, 87, HE, { ...flat, panel: RED, lamp: 1, r: 0.2, light: LAMP });
  await pause();
  relief(p);
  // the passage to the arena: gates, four escalators side by side, the landing at plaza level
  const A = 64, Z = 76, F = 42.6, T = 50.1, X = 58;
  g.slab(W, A, T, Z, M, 0.5, FLOOR, 'paver', null); g.slab(T, A, X, Z, G, 0.4, FLOOR, 'paver', null);
  p.wall(W, A, X, A, M, 13.4, WALL, 'boards'); p.wall(X, Z, W, Z, M, 13.4, WALL, 'boards'); p.wall(X, A, X, Z, G, 13.4, WALL, 'boards'); p.wall(T, A, T, Z, M, G - 0.4, WALL, 'boards'); p.wall(40, Z, 40, A, 8.8, 13.4, WALL, 'boards', { solid: false });
  p.coffers(W, A, 40, Z, 8.9, { ...low, depth: 0.5, panel: RED, lamp: 1 }); p.coffers(40, A, X, Z, 13, { depth: 0.5, pitch: 2, bw: 0.14, beam: '#C9C6BC', panel: '#A7A49A', lamp: 1, r: 0.2, light: LAMP });
  g.bank(F, 70, M, G, R, T - F, [-2.7, -0.9, 0.9, 2.7].map((o) => [o, 1.4, 1]), [-3.6, -1.8, 0, 1.8, 3.6].map((o) => [o, 'steel']), M);
  for (const s of S2) kit.railing(T + 0.1, 70 + s * 3.75, T + 0.1, 70 + s * 6, { y: G, h: 1.1, color: '#8D9092' });
  for (const s of S2) kit.cyl(53.5, G, 70 + s * 4.6, 0.45, 3.1, CONC, { sides: 14, open: true, solid: true, walk: false });
  p.gates(19, 70, 8, 0, M); for (const s of S2) p.fence(19, 70 + s * 5.4, 19, 70 + s * 5.95, M);
  p.tickets(27, Z - 0.35, 0, M); p.tickets(32, Z - 0.35, 0, M); p.maps(27, A + 0.02, PI, M); p.bin(35, 65.4, undefined, { y: M });
  await pause();
  for (const [z, s] of [[A, 1], [Z, -1]]) {                              // both long walls: joints between the panels, framed sheets of plain colour
    const sheet = (a, b, y0, y1, o, c, k) => p.quad([a, y0, z + s * o], [b, y0, z + s * o], [b, y1, z + s * o], [a, y1, z + s * o], [0, 7, z + s * 99], c, k, [0.95, 0.95, 1, 1]);
    for (let x = W + 2.4; x < 40; x += 2.4) sheet(x - 0.015, x + 0.015, M, 8.9, 0.012, '#39352D');
    for (const [i, x] of (s > 0 ? [14.9, 22.1, 31.7, 36.5] : [14.9, 22.1, 36.5]).entries()) {
      sheet(x - 0.62, x + 0.62, 6.45, 8.1, 0.02, '#2A2B2D'); sheet(x - 0.55, x + 0.55, 6.52, 8.03, 0.032, '#DAD5C6');
      sheet(x - 0.45, x + 0.45, 6.95, 7.93, 0.044, ['#3C6E8F', '#B4573A', '#5C7F55', '#C79A3C'][i]); sheet(x - 0.45, x + 0.1 * i, 6.65, 6.72, 0.044, '#55565A');
    }
  }
  // ---------------------------------------------------------------- signs and things
  const full = 'Sports, Entertainment and Convention District', a = 1.9, b = 0.36;
  for (const z of [-36, 4]) p.hang(full, 0, 3.2, z, 0, 4.3, 0.46, 6.1, [], { sub: 'State Farm Arena, GWCC     Mercedes-Benz Stadium' });
  for (const d of [1, -1]) {
    for (const z of [-10, 14]) p.hang(TO.ew[d], d * 5.4, 3.2, z, 0, a, b, 5.7, DOTS.ew, { bg: BLUE });
    for (const z of [-30, 10]) S.boards.push(...p.board(d * 4.6, 3.3, z, 'ew', d, 5.8));
    const z = d > 0 ? 30.5 : -50, X = d > 0 ? -2.7 : 0, at = (n, x, y, ...o) => p.sign(n, x, y, z + o[0] * 0.08, o[0] > 0 ? PI : 0, ...o.slice(1));   // both ways on one blue sign with a white strip
    kit.box(X, 2.78, z, 4.6, 0.4, 0.14, BLUE, { shade: false, bottom: true }); kit.box(X, 2.56, z, 4.6, 0.2, 0.12, '#E9E6DC', { shade: false, bottom: true });
    for (const x of [-1.9, 1.9]) kit.box(X + x, 3.18, z, 0.045, 3, 0.045, '#7E8184', { shade: false, top: false });
    for (const f of S2) for (const e of S2) { at(TO.ew[e], X + e * 1.25, 2.98, f, 1.9, 0.36, { bg: BLUE }); at(e > 0 ? 'To Bankhead or H. E. Holmes' : 'To Five Points, Indian Creek', X + e * 1.25, 2.66, f, 1.9, 0.17, { bg: '#E9E6DC', fg: '#1B1D20', small: true, serif: true }); }
    p.hang(TO.ew[d], d * 5.4, 3.1, 70, 0, a, b, 4.35, DOTS.ew, { bg: BLUE }); p.hang(TO.ew[d], d * 5.4, 3.2, -76, 0, a, b, HW, DOTS.ew, { bg: BLUE });
  }
  p.hang('EXIT   State Farm Arena', 2.6, 3.1, 30.5, 0, 2.4, 0.45, 6.1); p.hang('EXIT   State Farm Arena', 10, M + 2.7, 70, L, 2.4, 0.45, HE); p.hang('EXIT   State Farm Arena', -0.8, 3.2, 90, 0, 2.4, 0.45, 4.35);
  p.hang('EXIT   Mercedes-Benz Stadium', 0, 4.0, -78, 0, 2.4, 0.45, HW); p.hang('All trains', 22, M + 2.6, 70, L, a, b, 8.9, DOTS.ew);
  p.sign('EXIT   State Farm Arena', 18.5, M + 2.35, 64.05, PI, 2.4, 0.45); p.sign('EXIT   State Farm Arena', 18.5, M + 2.35, 75.95, 0, 2.4, 0.45);
  // the brown steel box on the platform, with an emergency telephone, and the two-sided map stand
  kit.box(-1.5, 0, 17, 2.6, 2.5, 4.2, '#5A4B42', { solid: true, walk: false, top: true }); for (const s of S2) { kit.box(-1.5 + s * 1.31, 0.3, 17, 0.02, 1.9, 1.1, '#3E342E', { shade: false }); p.phone(-1.5 + s * 1.31, 15.7, s * R); }
  kit.box(0.4, 0, -22, 0.95, 1.95, 0.16, '#1B1C1F', { solid: true, walk: false }); for (const s of S2) p.quad([0.02, 0.75, -22 + s * 0.095], [0.78, 0.75, -22 + s * 0.095], [0.78, 1.8, -22 + s * 0.095], [0.02, 1.8, -22 + s * 0.095], [0.4, 1, s * 99], '#D7D2BF');
  for (const [x, z] of [[-5, -79], [1.6, -38], [3.6, 25]]) p.bin(x, z); p.bin(1.5, 88.4);
}

// The round relief near the escalators (Julian Harris, 1979, is the real one): a tilted field of flat facets and steps in pale
// stone on a wall of broad plank-marked sheets. Our own composition.
function relief(p) {
  const at = (u, t, d) => [-W + 0.02 + d, M + t, 68.5 + u], tone = ['#A08C74', '#94806A', '#AB9780'], r = 1.35, y = 1.95, rim = (a) => [Math.cos(a) * r, y + Math.sin(a) * r];
  for (let i = 0; i < 8; i++) p.strip(at, [[-5 + i * 1.25, 0.04], [-3.76 + i * 1.25, 0.04]], [[-5 + i * 1.25, 3.72], [-3.76 + i * 1.25, 3.72]], 0, 0.05, i % 2 ? '#8A7C68' : '#837562');
  p.strip(at, p.arc(0, y, r, r, 0, PI, 14), p.arc(0, y, r, r, 0, -PI, 14), 0.05, 0.16, tone[1]);
  const inside = (f, g, d, c) => p.strip(at, f, g, 0.16, d, c), on = (a, k) => [Math.cos(a) * r * k, y + Math.sin(a) * r * k];
  for (let i = 0; i < 6; i++) { const a = 1.9 + i * 0.2, b = 5.1 - i * 0.16; inside([on(a, 0.95), on(a + 0.12, 0.95)], [on(b, 0.5 + 0.06 * i), on(b - 0.1, 0.5 + 0.06 * i)], 0.19 + 0.02 * (i % 3), tone[i % 3]); }   // long slanting steps
  for (const [a, k, b, l, c, m, e, d, q] of [[0.1, 0.94, 1.0, 0.94, 0.8, 0.35, 0, 0.26, 2], [1.1, 0.94, 1.7, 0.94, 1.5, 0.3, 0.9, 0.22, 0], [5.3, 0.94, 6.1, 0.94, 5.9, 0.3, 5, 0.28, 0], [4.2, 0.94, 5.1, 0.94, 4.9, 0.4, 4, 0.24, 2], [0.4, 0.28, 2.2, 0.3, 5.4, 0.25, 3.6, 0.33, 2]]) inside([on(a, k), on(b, l)], [on(e, m), on(c, m)], d, tone[q]);
}
