// The eight MARTA stations underground: platforms, stairs and halls, built with parts.js over the interior kit.
// Station-local metres: y 0 = platform floor = car floor, -z = the way a southbound (westbound) train goes, +x = its
// right hand. Level differences and colours are estimates from photos and map data; the art is our own.
// The ride (src/interiors/marta.js) adds the edge walls, the cars, the tunnel mouths and the arrival boards.
import { makeParts, quarterTurn, END, BED } from './parts.js';
import { STOPS } from './doors.js';

const { PI, sin, cos, min, max, abs } = Math, L = -PI / 2, R = PI / 2;   // headings: 0 = -z, R = +x, PI = +z, L = -x

// Where you stand after coming in from the street, in the order of doors.js; yaw = the way you face. The door is in the
// wall 2.3 m behind that point.
export const HALL = {
  arts_center: [{ x: 11.7, y: 4.8, z: 0, yaw: L }, { x: -9.7, y: 4.8, z: 4, yaw: R }, { x: -8, y: 4.8, z: -10.7, yaw: PI }],
  midtown: [{ x: 1.5, y: 7.6, z: 27.7, yaw: 0 }, { x: 3.5, y: 7.6, z: -11.7, yaw: PI }, { x: 12, y: 7.6, z: 27.7, yaw: 0 }],
  north_avenue: [{ x: -3, y: 4.5, z: -94.7, yaw: PI }, { x: 7.7, y: 4.5, z: 90, yaw: L }, { x: -3, y: 4.5, z: 94.7, yaw: 0 }],
  civic_center: [{ x: -7.3, y: 4.2, z: -27.4, yaw: L }, { x: 7.3, y: 4.2, z: -3.6, yaw: R }],
  peachtree_center: [{ x: -1.75, y: 33, z: 157.2, yaw: 0 }, { x: 1.75, y: 33, z: 157.2, yaw: 0 }, { x: -1.75, y: 33, z: -157.2, yaw: PI }, { x: 1.75, y: 33, z: -157.2, yaw: PI }],
  five_points: [{ x: 19.7, y: 10.3, z: 13.3, yaw: L }],
  sec_district: [{ x: 0, y: 9.9, z: 92.7, yaw: 0 }, { x: 0, y: 4.5, z: -107.7, yaw: PI }],
  vine_city: [{ x: 6.7, y: 10.1, z: 8, yaw: L }, { x: 0, y: 10.1, z: 19.7, yaw: 0 }],
};

const ORANGE = '#B9502C', BLUE = '#2B6CA3', STEEL = '#A9ABAA';
const TO = { ns: { 1: 'Southbound', '-1': 'Northbound' }, ew: { 1: 'Westbound', '-1': 'Eastbound' } };
const SW = 2.4, SH = 0.45;                                          // every hung sign: two fit in a row of the kit's canvas
const DOTS = { ns: ['Red', 'Gold'], ew: ['Blue', 'Green'] };

// kit: a fresh kit in this station's frame (Five Points: the Red and Gold frame). Returns { boards: [{ x, y, z, yaw, net,
// dir }] }: middle of each 2.4 x 0.6 m board and the heading it faces.
export async function buildStation(ctx, kit, key, pause) {
  const p = makeParts(kit), stop = STOPS.find((s) => s.key === key);
  const S = { p, kit, pause, name: stop.name, boards: [], doors: stop.doors.map((d) => d.to) };
  await BUILD[key](S);
  HALL[key].forEach((h, i) => p.door(h, S.doors[i]));
  return { boards: S.boards };
}

// ------------------------------------------------------------------ what every station has
// Both long walls at x = +-W.
function sides(p, W, z0, z1, y0, y1, color, kind, o) { p.wall(-W, z1, -W, z0, y0, y1, color, kind, o); p.wall(W, z0, W, z1, y0, y1, color, kind, o); }
// Orange (blue) name bands on the walls at +-W, every `zs`.
function names(S, W, y, zs, { w = 2.4, h = 0.45, bg = ORANGE, off = 0.03 } = {}) {
  for (const z of zs) { S.p.sign(S.name, -W + off, y, z, R, w, h, { bg }); S.p.sign(S.name, W - off, y, z, L, w, h, { bg }); }
}
// Signs with the direction over each edge, arrival boards and exit signs. x: { 1: ..., '-1': ... } = over which line.
function overhead(S, net, x, y, top, zs, boards, p = S.p, put = (b) => b) {
  for (const d of [1, -1]) {
    for (const z of zs) p.hang(TO[net][d], x[d], y, z, 0, 1.9, 0.36, top, DOTS[net]);
    for (const z of boards) S.boards.push(...p.board(x[d], y - 0.05, z, net, d, top).map(put));
  }
}
// Posts and an orange top rail between two tracks (nobody can reach it).
function midRail(p, kit, color = '#B5562E', z = END, step = 4.2) {
  kit.box(0, 0.95, 0, 0.12, 0.14, 2 * z, color, { shade: false, bottom: true });
  for (let k = -z + 2; k < z; k += step) kit.box(0, BED, k, 0.09, 0.95 - BED, 0.09, '#1C1D20', { shade: false, top: false, bottom: false });
}

// ------------------------------------------------------------------ the stations
const BUILD = {
  // Tan plank-marked concrete, deep square coffers, bright reliefs high on the walls, a day-lit pavilion over it all.
  async midtown({ p, kit, pause, ...S }) {
    const W = 15.5, tan = '#A39D8C', hall = '#A8A299', G = 7.6;
    S = { p, ...S };
    p.tracks(-4.7, 4.7, [-2.75, 2.75]);
    for (const s of [-1, 1]) p.platform(min(s * 4.41, s * W), max(s * 4.41, s * W), [s * 4.41], { color: hall, kind: 'stone' });
    await pause();
    for (const [a, b, tile] of [[-END, -78], [-78, -48, 1], [-48, 46], [46, 76, 1], [76, END]]) sides(p, W, a, b, 0, 7.1, tile ? '#CFCBBF' : tan, tile ? 'tile' : 'boards');
    for (const s of [-1, 1]) p.endWall(s, -W, W, [-2.75, 2.75], 7.1, tan, 'boards');
    // roof of the platforms, and the hall with its opening over the tracks
    const c = { pitch: 2.9, beam: '#8D8778', panel: '#5F5A4E', lamp: 2, r: 0.24 }, y = 6.35;
    p.coffers(-W, -END, W, -14, y, c); await pause();
    p.coffers(-W, 30, W, END, y, c); await pause();
    for (const s of [-1, 1]) {
      const r = (a, z0, b, z1) => p.coffers(min(s * a, s * b), z0, max(s * a, s * b), z1, y, c);
      r(4, -14, 12.85, 30); r(12.85, -14, W, 10); r(12.85, 20, W, 30);
    }
    p.coffers(-4, -14, 4, -6, y, c); p.coffers(-4, 19, 4, 30, y, c);
    await pause();
    p.deck(-16, -14, 16, 30, G, { color: hall, kind: 'stone', under: null, rim: tan, holes: [[-4, -6, 4, 19], [-W, 10, -12.85, 20], [12.85, 10, W, 20]] });
    for (const s of [-1, 1]) {
      p.flight(s * 14.3, 7, 0, G, PI, { len: 13, w: 2.35, cheeks: [s], cheek: tan, cheekKind: 'boards', color: '#A39E92' });
      p.hang(TO.ns[s], s * 14.1, G + 2.8, 20.5, 0, 1.9, 0.36, 11.4, DOTS.ns);
      p.guard(min(s * 12.95, s * 15.45), 10, max(s * 12.95, s * 15.45), 20, G, ['z1', s > 0 ? 'x1' : 'x0'], { solid: true, color: tan, kind: 'boards' });
    }
    p.guard(-4.1, -6.1, 4.1, 19.1, G, '', { solid: true, color: tan, kind: 'boards', t: 0.25 });
    for (const s of [-1, 1]) kit.collider.box(s * 15.75, 15, 0.5, 10, { y: 6.8, h: 3, walk: false });   // the ledge behind the stairs is out of bounds
    // hall: glass between concrete piers
    p.wall(-16, -14, 16, -14, G, 12.2, tan, 'boards'); p.wall(16, 30, -16, 30, G, 12.2, tan, 'boards'); sides(p, 16, -14, 30, G, 12.2, tan, 'boards');
    for (const s of [-1, 1]) for (let z = -13; z < 29; z += 7) kit.window(s * 15.96, z, s * 15.96, z + 6, { y: G + 0.4, h: 2.9, pane: 2, face: [-s, 0] });
    for (const [a, b] of [[-15, -2], [5, 9.5]]) kit.window(a, 29.96, b, 29.96, { y: G + 0.4, h: 2.9, pane: 2.1, face: [0, -1] });
    for (const [a, b] of [[-15, 0.5], [6.5, 15]]) kit.window(a, -13.96, b, -13.96, { y: G + 0.4, h: 2.9, pane: 2.1, face: [0, 1] });
    p.coffers(-16, -14, 16, 30, 11.4, { ...c, pitch: 3.2, lamp: 1, r: 0.28 });
    await pause();
    p.gates(0, 23.6, 7, R, G); p.gates(0, -9.2, 7, R, G);
    for (const z of [23.6, -9.2]) for (const s of [-1, 1]) kit.railing(s * 5.2, z, s * 16, z, { y: G, color: '#55585C' });
    p.tickets(-8, 29.5, 0, G); p.tickets(-6, -13.5, PI, G);
    // between the tracks
    midRail(p, kit);
    for (let z = -84; z <= 84; z += 12) if (z < -6 || z > 19) p.post(0, z, 0.95, 0.95, BED, 7, '#9A9484', 'boards', { solid: false });
    await pause();
    // reliefs
    const zs = [[-62, 3], [-30, 1], [-6, 2], [38, 4]];
    for (const s of [-1, 1]) for (const [z, seed] of zs) {
      relief(p, (u, t, d) => [s * (W - 0.02 - d), 3.15 + t, z - s * -u], 9, 2.9, seed * 2 + (s > 0));
      await pause();
    }
    names(S, W, 2.45, [-82, -54, -20, 4, 48, 80]);
    await pause();
    overhead(S, 'ns', { 1: 6, '-1': -6 }, 3.6, 6.35, [-58, -14, 34, 66], [-34, 0]);
    for (const s of [-1, 1]) {
      p.hang('EXIT   10th St, Peachtree Pl', s * 11, 3.6, 5, 0, SW, SH, 6.35, [], { glow: true });
      for (const z of [-70, -40, -18, 28, 52, 72]) p.bench(s * 14.9, z, { walk: true });
      for (const z of [-46, 25, 62]) p.bin(s * (W - 1.05), z);
    }
  },

  // White tile with painted landscapes in frames, a smooth low ceiling with unbroken lines of light, round columns.
  async north_avenue({ p, kit, pause, ...S }) {
    const W = 10, white = '#D9D6CC', floor = '#827465', G = 4.5, T = 4.1;
    S = { p, ...S };
    p.tracks(-4.75, 4.75, [-2.8, 2.8]);
    for (const s of [-1, 1]) p.platform(min(s * 4.46, s * W), max(s * 4.46, s * W), [s * 4.46], { color: floor, kind: 'stone', warn: '#E6E1D2' });
    sides(p, W, -END, END, 0, T + 0.1, white, 'tile');
    for (const s of [-1, 1]) p.endWall(s, -W, W, [-2.8, 2.8], T, white, 'tile');
    const holes = [];
    for (const a of [-1, 1]) for (const b of [-1, 1]) holes.push([min(a * 7.2, a * W), min(b * 72.4, b * 79), max(a * 7.2, a * W), max(b * 72.4, b * 79)]);
    p.soffit(-W, -END, W, END, T, '#A7A39A', undefined, holes);
    for (const x of [-5.4, 5.4]) { p.flat(x - 0.14, -END, x + 0.14, END, T - 0.03, false, '#FFF4DE', 'light'); for (const s of [-1, 1]) p.wall(x + s * 0.2, s * -END, x + s * 0.2, s * END, T - 0.1, T, '#6F6C66', undefined, { solid: false }); }
    for (const x of [-8.6, 8.6]) p.flat(x - 0.1, -70, x + 0.1, 70, T - 0.03, false, '#FFF4DE', 'light');
    midRail(p, kit);
    for (let z = -87.5; z <= 88; z += 7) kit.cyl(0, BED, z, 0.42, T - BED, '#9C978B', { sides: 12, open: true });
    await pause();
    // tile piers and, between them, the landscapes
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const z = -65 + i * 26;
        kit.box(s * (W - 0.35), 0, z, 0.7, T, 3.2, white, { kind: 'tile', bottom: false, top: false, solid: true, walk: false });
        if (i < 5) {
          landscape(p, (u, t, d) => [s * (W - 0.03 - d), 0.85 + t, z + 13 + s * u], 9.5, 2.75, i + (s > 0 ? 5 : 0));
          p.bench(s * (W - 0.4), z + 13, { w: 9.5, color: '#8B8377', walk: true });
          p.bin(s * (W - 1.05), z + 19.5);
        }
      }
      await pause();
    }
    names(S, W, 2.6, [-84, -70.6, 70.6, 84]); names(S, W - 0.7, 2.6, [-65, -39, -13, 13, 39, 65]);
    overhead(S, 'ns', { 1: 6.2, '-1': -6.2 }, 3.2, T, [-58, -20, 20, 58], [-34, 34]);
    // the halls over both ends
    for (const s of [-1, 1]) {
      const o = (z) => s * z, z0 = min(o(70), o(97)), z1 = max(o(70), o(97)), conc = '#B4AFA3', top = 9.4;
      p.deck(-W, z0, W, z1, G, { t: 0.35, color: '#A08E79', kind: 'stone', under: null, rim: white, holes: holes.filter((h) => h[1] * s > 0) });
      for (const a of [-1, 1]) {
        p.flight(a * 8.7, o(71), 0, G, s > 0 ? PI : 0, { len: 8, w: 2.55, cheeks: [s * a], cheek: white, cheekKind: 'tile', color: '#8E8676' });
        p.guard(min(a * 7.28, a * 10), min(o(72.4), o(79)), max(a * 7.28, a * 10), max(o(72.4), o(79)), G, [s > 0 ? 'z1' : 'z0', a > 0 ? 'x1' : 'x0'], { solid: true, color: white, kind: 'tile' });
        p.hang(TO.ns[a], a * 8.6, G + 2.7, o(79.5), 0, 1.9, 0.36, top - 0.8, DOTS.ns);
        p.hang(s > 0 ? 'EXIT   West Peachtree St, 3rd St' : 'EXIT   North Ave', a * 7, 3.2, o(66), 0, SW, SH, T, [], { glow: true });
      }
      sides(p, W, z0, z1, G, top, conc, 'boards');
      p.wall(-W, z0, W, z0, G, top, conc, 'boards'); p.wall(W, z1, -W, z1, G, top, conc, 'boards');
      p.coffers(-W, z0, W, z1, top - 0.8, { pitch: 3.3, beam: '#A39D8F', panel: '#7C776B', lamp: 1, r: 0.26 });
      await pause();
      for (const a of [-1, 1]) kit.window(a * 9.96, o(80), a * 9.96, o(s > 0 && a > 0 ? 86 : 96), { y: G + 2.1, h: 2, pane: 2, face: [-a, 0] });
      p.gates(1, o(84), 6, R, G); for (const a of [-1, 1]) kit.railing(a > 0 ? 5.6 : -3.6, o(84), a * W, o(84), { y: G, color: '#55585C' });
      p.tickets(5.5, o(96.5), s > 0 ? 0 : PI, G);
      // a skyline over the opening to the stairs
      skyline(p, (u, t, d) => [s * u, G + 1.1 + t, o(70.04 + d)], 18.6, 2.9);
      await pause();
    }
  },

  // Windows over the motorway, black columns, white tile on a dark base, a glass vault with red metal over the stair.
  async civic_center({ p, kit, pause, ...S }) {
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
  },

  // Very dark and low: plank-marked concrete, brown pavers, black slats with short separate tubes.
  async arts_center({ p, kit, pause, ...S }) {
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
  },

  // A cavern: rough dark rock both sides, pale curved panels, a grid with lamps down the middle, and the long escalators.
  async peachtree_center({ p, kit, pause, ...S }) {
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
  },

  // Four lines cross. Red and Gold below: orange tile, dark ceiling with lines of light, an old shop front saved in the
  // wall. Blue and Green above, a quarter turned: pale marble under long barrel coffers.
  async five_points({ p, kit, pause, ...S }) {
    S = { p, ...S };
    const W = 13.5, B = 5.8, C = 10.3, orange = '#CF5B33', marble = '#D6CFC4', floor = '#76726A', D = 7.5;
    const Z0 = -8.7, Z1 = 21.3, A0 = 31, A1 = 53;                      // the crossing, and the tall part with the old front
    const gold = { color: floor, kind: 'stone', warn: '#E5B833', pale: '#8E8A80' };
    for (const s of [-1, 1]) p.tracks(s < 0 ? -8.5 : 4.5, s < 0 ? -4.5 : 8.5, [s * 6.5]);
    p.platform(-4.84, 4.84, [-4.84, 4.84], gold);
    for (const s of [-1, 1]) p.platform(min(s * 8.16, s * W), max(s * 8.16, s * W), [s * 8.16], gold);
    // Red and Gold walls: orange tile to 2.7 m, pale stone above
    sides(p, W, -END, END, 0, 2.7, orange, 'tile'); for (const [a, b, y] of [[-END, Z0, 5.4], [Z0, Z1, 4.15], [Z1, A0, 5.4], [A1, END, 5.4]]) sides(p, W, a, b, 2.7, y, marble, 'tile');
    p.wall(W, A0, W, A1, 2.7, 11, marble, 'tile'); p.wall(-W, A1, -W, A0, 2.7, 11, marble, 'tile');
    for (const s of [-1, 1]) p.endWall(s, -W, W, [-6.5, 6.5], 5.4, marble, 'tile');
    await pause();
    const up = [[-1.6, 3.2, 1.6, 9.9], [-W, 3.2, -11, 9.9], [11, 3.2, W, 9.9]], dark = { pitch: 0.75, w: 0.5, color: '#3C3E42', back: '#101114', gap: 0.25 };
    p.slats(-W, -END, W, Z0, 5.1, dark); p.slats(-W, Z1, W, A0, 5.1, dark); p.slats(-W, A1, W, END, 5.1, dark); p.slats(-W, A0, W, A1, 10.7, dark);
    p.slats(-W, Z0, W, Z1, 4.0, { ...dark, gap: 0.12, holes: up });
    for (const [z, a, b, s] of [[Z0, 4, 5.4, -1], [Z1, 4, 5.4, 1], [A0, 5.1, 11, 1], [A1, 5.1, 11, -1]]) s > 0 ? p.wall(-W, z, W, z, a, b, marble, 'tile', { solid: false }) : p.wall(W, z, -W, z, a, b, marble, 'tile', { solid: false });
    await pause();
    for (const [a, b, y] of [[-END, Z0, 5], [Z1, A0, 5], [A0, A1, 10.6], [A1, END, 5], [Z0, Z1, 3.96]]) for (const s of [-1, 1]) {
      p.flat(s * 4.2 - 0.09, a, s * 4.2 + 0.09, b, y, false, '#F4F7FF', 'light'); p.flat(s * 9.2 - 0.09, a, s * 9.2 + 0.09, b, y, false, '#F4F7FF', 'light');
      if (y > 4.5) p.flat(s * 6.5 - 0.1, a, s * 6.5 + 0.1, b, y, false, '#2B7FD6', 'light');
    }
    // square marble columns on the island
    for (let z = -84; z <= 84; z += 12) if (z < -4 || z > 14) { const h = z > A0 && z < A1 ? 10.94 : 5.34; kit.box(0, 0, z, 1.3, h, 1.3, marble, { kind: 'tile', solid: true, walk: false, top: false, bottom: false }); p.sign(S.name, 0, 2.5, z - 0.67, 0, 1.24, 0.2325); p.sign(S.name, 0, 2.5, z + 0.67, PI, 1.24, 0.2325); if (z % 24) { p.bench(1.05, z, { color: '#5E5B55' }); p.bench(-1.05, z, { color: '#5E5B55' }); } else p.bin(0, z + 1.4); }
    facade(p, (u, t, d) => [W - 0.02 - d, t, 42 + u], 20);
    await pause();
    for (const s of [-1, 1]) for (let z = -80; z <= 80; z += 20) if (abs(z - 42) > 13 || s < 0) p.sign(S.name, s * (W - 0.04), 3.1, z, s < 0 ? R : L, 2.4, 0.45);
    overhead(S, 'ns', { 1: 3, '-1': -3 }, 3.2, 5.1, [-46, 26], [-28, 62]);
    for (const d of [1, -1]) p.hang(TO.ns[d], d * 10, 3.2, -30, 0, 1.9, 0.36, 5.1, DOTS.ns);
    for (const x of [-12.2, 0, 12.2]) p.hang('Blue, Green, EXIT', x, 3.2, -1, 0, 1.9, 0.36, 4, ['Blue', 'Green']);
    for (const x of [-12.2, 0, 12.2]) p.flight(x, 1.2, 0, B, PI, { len: 8.7, w: x ? 2.4 : 3, rise: 0.187, cheeks: x ? [Math.sign(x)] : [-1, 1], cheek: marble, cheekKind: 'tile', color: '#8C877C' });
    await pause();
    // ---------------- Blue and Green
    const k2 = quarterTurn(kit, -0.3, B, 6.3), q = makeParts(k2, S.p.atlas), inB = (a, b, c, d) => [min(b, d), -max(a, c), max(b, d), -min(a, c)];   // [x0, z0, x1, z1] here -> there
    const toB = ([x0, z0, x1, z1]) => [z0 - 6.3, -(x1 + 0.3), z1 - 6.3, -(x0 + 0.3)], put = (b) => ({ x: -b.z - 0.3, y: b.y + B, z: b.x + 6.3, yaw: b.yaw + R, net: b.net, dir: b.dir });
    const pave = { color: '#6A5F54', kind: 'tile', warn: '#E5B833', pale: '#A49E92', t: 0.5 };
    for (const s of [-1, 1]) q.tracks(s < 0 ? -9.5 : 5.5, s < 0 ? -5.5 : 9.5, [s * D]);
    q.platform(-5.84, 5.84, [-5.84, 5.84], { ...pave, holes: up.map(toB) });
    for (const s of [-1, 1]) q.platform(min(s * 9.16, s * 15), max(s * 9.16, s * 15), [s * 9.16], pave);
    for (const h of up.map(toB)) q.rimWalls(...h, -1.85, 0, marble, 'tile', { solid: false });
    for (const h of up) p.guard(h[0], h[1], h[2], h[3], B, h[0] < -2 ? ['z1', 'x0'] : h[0] > 2 ? ['z1', 'x1'] : 'z1', { solid: true, color: marble, kind: 'tile' });
    for (const s of [-1, 1]) p.parapet(s * W, 3.2, s * W, 9.9, B, 1.08, 0.18, marble, 'tile');
    sides(q, 15, -END, END, 0, 4.4, marble, 'tile');
    for (const s of [-1, 1]) q.endWall(s, -15, 15, [-D, D], 4.4, marble, 'tile');
    await pause();
    const down = [[15, 5, 21.7, 7.6], [15, 18.7, 21.7, Z1], [15, Z0, 21.7, -6.1], [-21.7, 5, -15, 7.6]];   // stairs to the concourse
    barrels(q, -15, -END, 15, END, 3.8, down.map(toB));
    for (const h of down) p.rimWalls(...h, B + 3.75, C - 0.4, marble, 'tile', { solid: false });
    await pause();
    for (let z = -84; z <= 84; z += 12) for (const s of [-1, 1]) if (abs(z + 0.3) > 24.5) k2.box(s * 2.9, 0, z, 1.1, 3.85, 1.1, marble, { kind: 'tile', solid: true, walk: false, top: false, bottom: false });
    for (const s of [-1, 1]) for (let z = -80; z <= 80; z += 20) if (z !== -20) q.sign(S.name, s * 14.96, 2.5, z, s < 0 ? R : L, 2.4, 0.45, { bg: BLUE });
    for (const s of [-1, 1]) for (const z of [-60, -34, 34, 60]) { q.bench(s * 14.5, z, { color: '#8C877C', walk: true }); q.bin(s * 13.95, z + 3); }
    overhead(S, 'ew', { 1: 4.4, '-1': -4.4 }, 2.75, 3.8, [-50, 50], [-30, 30], q, put);
    for (const s of [-1, 1]) q.hang('Red and Gold', 0, 2.75, s * 15, 0, 1.9, 0.36, 3.8, ['Red', 'Gold']);
    q.hang('EXIT   Forsyth St', 0, 2.75, -26, 0, SW, SH, 3.8, [], { glow: true }); q.hang('EXIT   Forsyth St', 0, 2.75, 26, 0, SW, SH, 3.8, [], { glow: true });
    await pause();
    // ---------------- concourse
    const cw = 22, cz0 = -14, cz1 = 26, ct = 14.6;
    p.deck(-cw, cz0, cw, cz1, C, { t: 0.4, color: '#6A5F54', kind: 'tile', under: null, rim: marble, holes: down });
    for (const [x, z, w, yaw, ch] of [[23.1, 6.3, 2.5, L, [-1, 1]], [23.1, 20.05, 2.4, L, [1]], [23.1, -7.45, 2.4, L, [-1]], [-23.1, 6.3, 2.5, R, [-1, 1]]]) p.flight(x, z, B, C, yaw, { len: 8.1, w, rise: 0.1667, cheeks: ch, cheek: marble, cheekKind: 'tile', color: '#8C877C' });
    for (const [i, h] of down.entries()) p.guard(h[0], h[1], h[2], h[3], C, [i < 3 ? 'x0' : 'x1'], { solid: true, color: marble, kind: 'tile' });
    sides(p, cw, cz0, cz1, C, ct, marble, 'tile'); p.wall(-cw, cz0, cw, cz0, C, ct, marble, 'tile'); p.wall(cw, cz1, -cw, cz1, C, ct, marble, 'tile');
    p.coffers(-cw, cz0, cw, cz1, ct - 0.9, { pitch: 5, depth: 0.85, bw: 0.6, beam: '#B3ADA1', panel: '#86817A', lamp: 1, r: 0.32 });
    await pause();
    for (const [x, zz, f] of [[0, cz0 + 0.05, PI], [-12, cz1 - 0.05, 0], [8, cz1 - 0.05, 0]]) {       // closed for the works above
      kit.box(x, C, zz, 8, 2.9, 0.08, '#8E9092', { shade: false }); for (let i = 1; i < 12; i++) p.bar([x - 3.95, C + i * 0.24, zz + (f ? 0.05 : -0.05)], [x + 3.95, C + i * 0.24, zz + (f ? 0.05 : -0.05)], 0.05, 0.03, '#6B6D70');
      p.sign('Closed for construction', x, C + 3.3, zz + (f ? 0.06 : -0.06), f, 2.88, 0.54, { bg: '#D9822B' });
    }
    p.gates(9.5, 11, 6, 0, C); for (const [a, b] of [[7, cz0], [15, cz1]]) kit.railing(9.5, a, 9.5, b, { y: C, color: '#55585C' });
    for (const [x, z] of [[-9, -8], [-9, 20], [3, -8], [3, 20]]) kit.box(x, C, z, 1.4, ct - C, 1.4, marble, { kind: 'tile', solid: true, walk: false, top: false, bottom: false });
    p.tickets(21.5, 0, L, C);
    p.hang('All trains', 6, C + 2.7, 11, L, 1.9, 0.36, ct - 0.9, ['Blue', 'Green', 'Red', 'Gold']);
  },

  // One wide vault over an empty island: square coffers with dark red panels, leaning ribbed walls, a shiny brown floor.
  async sec_district({ p, kit, pause, ...S }) {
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
  },

  // Tan-orange brick everywhere, square yellow light boxes, dark blue panels behind the trains, one long straight stair.
  async vine_city({ p, kit, pause, ...S }) {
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
  },
};

// ------------------------------------------------------------------ the art, all our own
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const arcPts = (x, y, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => [x + cos(a0 + (a1 - a0) * i / n) * r, y + sin(a0 + (a1 - a0) * i / n) * r]);

// Midtown: a deep panel of loose arcs, bars and discs in plain strong colours.
function relief(p, at, w, h, seed) {
  const rnd = rng(seed * 7919 + 11), col = ['#F0BE1E', '#D8372A', '#1F63B5', '#17181A', '#E4E0D4'], pick = () => col[Math.floor(rnd() * 5)], back = seed % 2 ? '#8E2E25' : '#B7332A';
  const box = (a, b, c, d, d0, d1, k) => p.strip(at, [[a, b], [c, b]], [[a, d], [c, d]], d0, d1, k);
  box(0 - w / 2, 0, w / 2, h, 0, 0.12, back); box(-w / 2 + w * 0.12, 0, -w / 2 + w * 0.45, h, 0.12, 0.17, '#5C5F63'); box(w * 0.1, h * 0.45, w * 0.42, h, 0.12, 0.17, '#1F63B5');
  for (let i = 0; i < 19; i++) {
    const x = -w / 2 + 0.9 + (w - 1.8) * ((i * 0.618 + rnd() * 0.12) % 1), y = 0.55 + (h - 1.1) * rnd(), d = 0.2 + rnd() * 0.3, t = rnd(), c = pick();
    if (t < 0.45) { const r = 0.45 + rnd() * 0.65, a = rnd() * 6.28, s = 1.6 + rnd() * 2.4, q = 0.16 + rnd() * 0.2, Y = min(h - r - 0.05, max(r + 0.05, y)); p.strip(at, arcPts(x, Y, r, a, a + s, 7), arcPts(x, Y, r - q, a, a + s, 7), 0.12, d, c); }
    else if (t < 0.8) { const a = rnd() * 3.14, l = 0.5 + rnd() * 0.7, q = 0.1 + rnd() * 0.14, ux = cos(a) * l, uy = min(0.9, abs(sin(a)) * l), Y = min(h - uy - 0.1, max(uy + 0.1, y)), v = l ? [-uy / l * q, ux / l * q] : [0, q]; p.strip(at, [[x - ux + v[0], Y - uy + v[1]], [x + ux + v[0], Y + uy + v[1]]], [[x - ux - v[0], Y - uy - v[1]], [x + ux - v[0], Y + uy - v[1]]], 0.12, d, c); }
    else { const r = 0.16 + rnd() * 0.26; p.strip(at, arcPts(x, y, r, PI / 2, PI * 1.5, 5), arcPts(x, y, r, PI / 2, -PI / 2, 5), 0.12, d, c); }
  }
}

// North Avenue: fields, hills and clouds seen from the air, flat colours in a frame. Ten versions.
function landscape(p, at, w, h, i) {
  const rnd = rng(i * 4133 + 77), X = (u) => -w / 2 + w * u, hor = h * 0.52, lay = (n) => 0.012 * n;
  const skies = ['#2E6FC4', '#3E86CF', '#1F57A8', '#5FA3D8', '#2A62B6'], hills = [['#7A5BA8', '#5A3F8C'], ['#8E6BB3', '#4E4A92'], ['#6A58A6', '#463A82']][i % 3], fields = ['#3E8E3C', '#6FB043', '#D9B13B', '#2C6B35', '#8C2F2B', '#A9C24A', '#C98A33', '#1F5A35'];
  const fill = (pts, y0, n, c) => p.strip(at, pts, pts.map(([x]) => [x, y0]), 0, lay(n), c);
  p.strip(at, [[X(0), hor], [X(1), hor]], [[X(0), h], [X(1), h]], 0, lay(1), skies[i % 5]);
  for (let k = 0; k < 3; k++) {                                                     // clouds with flat feet
    const x = X(0.15 + 0.33 * k + rnd() * 0.08), y = h * (0.68 + rnd() * 0.14), r = 0.2 + rnd() * 0.14;
    const top = [[-2.4, 0], [-2.1, 0.8], [-1.2, 1], [-0.7, 1.9], [0.4, 2.1], [0.9, 1.2], [1.8, 1.1], [2.4, 0]].map(([a, b]) => [x + a * r, min(h, y + b * r)]);
    fill(top, y, 2, k % 2 ? '#F2EFE6' : '#F7E9C8');
  }
  const ridge = (n, amp, base) => Array.from({ length: n + 1 }, (_, k) => [X(k / n), hor + base + amp * (0.35 + 0.65 * abs(sin(k * 1.7 + i * 2.1))) * (k % 2 ? 1 : 0.55)]);
  fill(ridge(9, h * 0.3, 0), hor - 0.02, 3, hills[0]); fill(ridge(7, h * 0.16, 0), hor - 0.02, 4, hills[1]);
  const rows = [1, 0.78, 0.5, 0], cols = 7, van = 0.3 + (i % 4) * 0.13, gx = (u, t) => X(min(1, max(0, van + (u - van) * (1.7 - 1.0 * t) + 0.04 * sin(t * 6 + u * 9) * (1 - t))));
  for (let r = 0; r < 3; r++) for (let c = 0; c < cols; c++) {                       // fields running to a point on the horizon
    const t0 = rows[r], t1 = rows[r + 1], a = c / cols, b = (c + 1) / cols;
    p.strip(at, [[c ? gx(a, t0) : X(0), hor * t0], [c ? gx(a, t1) : X(0), hor * t1]], [[c < cols - 1 ? gx(b, t0) : X(1), hor * t0], [c < cols - 1 ? gx(b, t1) : X(1), hor * t1]], 0, lay(1), fields[(c * 3 + r * 5 + i) % 8]);
  }
  const river = [[0.5, 1], [0.44, 0.82], [0.54, 0.62], [0.46, 0.4], [0.62, 0.18], [0.5, 0]].map(([u, t]) => [X(u + (i % 3 - 1) * 0.12), hor * t, 0.05 + (1 - t) * 0.3]);
  p.strip(at, river.map(([x, y, q]) => [x - q, y]), river.map(([x, y, q]) => [x + q, y]), 0, lay(3), i % 2 ? '#E5C98F' : '#4E9AD6');
  for (const [a, b, c, d] of [[-0.09, -0.09, 1, 0], [-0.09, h, 1, h + 0.09]]) p.strip(at, [[X(0) - 0.09, b], [X(1) + 0.09, b]], [[X(0) - 0.09, b + 0.09], [X(1) + 0.09, b + 0.09]], 0, 0.08, '#4A4640');
  for (const x of [X(0) - 0.09, X(1)]) p.strip(at, [[x, 0], [x, h]], [[x + 0.09, 0], [x + 0.09, h]], 0, 0.08, '#4A4640');
}

// North Avenue halls: layered sunset clouds with towers.
function skyline(p, at, w, h) {
  const box = (a, b, c, d, n, k) => p.strip(at, [[a, b], [c, b]], [[a, d], [c, d]], 0, 0.012 * n, k), bands = ['#1E2A55', '#5B2C5E', '#B5392F', '#E2682F', '#F0A33A'];
  bands.forEach((c, i) => box(-w / 2, h * (0.9 - i * 0.16) - (i === 4 ? h * 0.26 : 0), w / 2, h * (1 - i * 0.15), i + 1, c));
  [[-6.5, 1.3, 1.5], [-4.9, 0.9, 2.1], [-3.7, 1.2, 1.2], [-1.9, 0.8, 1.8], [-0.4, 1.4, 1.35], [1.6, 0.9, 2.3], [3.2, 1.3, 1.6], [5, 1, 1.95], [6.6, 1.3, 1.3]].forEach(([x, q, t], i) => box(x - q / 2, 0, x + q / 2, t, 7, ['#2F4C8A', '#C4B23A', '#3F9A8C', '#8E3B62', '#2A7CB8'][i % 5]));
  for (let i = 0; i < 9; i++) { const x = -w / 2 + 1 + i * 2.07, r = 0.75 + (i * 7 % 4) * 0.14; p.strip(at, arcPts(x, 0, r, PI, 0, 8), Array.from({ length: 9 }, (_, k) => [x - r + 2 * r * k / 8, 0]), 0, 0.1 + (i % 2) * 0.02, i % 2 ? '#232C5C' : '#5FB0C4'); }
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

// Arts Center: a wall of shallow waves and figures cast in the same dark concrete.
function cast(p, at, w, h) {
  const rnd = rng(4242), c = ['#5A564E', '#4A4740', '#67625A'];
  p.strip(at, [[0, 0], [w, 0]], [[0, h], [w, h]], 0, 0.08, '#3E3B36');
  for (let i = 0; i < 46; i++) {
    const x = 0.6 + (w - 1.2) * ((i * 0.618) % 1), y = 0.5 + (h - 1) * rnd(), r = min(0.22 + rnd() * 0.42, y - 0.05, h - y - 0.05), a = rnd() * 6.28;
    p.strip(at, arcPts(x, y, r, a, a + 4, 6), arcPts(x, y, r - 0.1, a, a + 4, 6), 0.08, 0.14 + rnd() * 0.08, c[i % 3]);
  }
}

// Five Points: the saved front of an old bank building: cream brick, carved bands, two tall arched windows over square ones.
function facade(p, at, w) {
  const cream = '#E2D3AE', stone = '#EDE2C6', frame = '#57381F', glass = '#3C4A54', A = 3.2, Y = 6.1;   // arch half width, its springing
  const box = (a, b, c, d, d0, d1, k, kind) => p.strip(at, [[a, b], [c, b]], [[a, d], [c, d]], d0, d1, k, kind);
  box(-w / 2, 0, w / 2, 10.6, 0, 0.12, cream, 'brick');
  for (const c of [-4.6, 4.6]) {
    box(c - A, 0.55, c + A, 3.5, 0.12, 0.14, glass); p.strip(at, [[c - A, 4.35], [c - A, Y], ...arcPts(c, Y, A, PI, PI / 2, 6).slice(1)], [[c + A, 4.35], [c + A, Y], ...arcPts(c, Y, A, 0, PI / 2, 6).slice(1)], 0.12, 0.14, glass);
    for (const s of [-1, 1]) { box(c + s * A - 0.1, 0.5, c + s * A + 0.1, 3.5, 0.12, 0.26, frame); box(c + s * A - 0.1, 4.35, c + s * A + 0.1, Y, 0.12, 0.26, frame); }
    for (const x of [-1.07, 1.07]) { box(c + x - 0.06, 0.5, c + x + 0.06, 3.5, 0.12, 0.24, frame); box(c + x - 0.06, 4.35, c + x + 0.06, Y + 2.85, 0.12, 0.24, frame); }
    for (const t of [0.5, 2.1, 3.4, 4.3, Y]) box(c - A, t, c + A, t + 0.12, 0.12, 0.25, frame);
    p.strip(at, arcPts(c, Y, A + 0.12, 0, PI, 12), arcPts(c, Y, A - 0.1, 0, PI, 12), 0.12, 0.27, frame);
    p.strip(at, arcPts(c, Y, A + 0.62, 0, PI, 12), arcPts(c, Y, A + 0.12, 0, PI, 12), 0.12, 0.34, stone);
    p.strip(at, arcPts(c, Y, A * 0.55, 0, PI, 8), arcPts(c, Y, A * 0.55 - 0.1, 0, PI, 8), 0.12, 0.24, frame);
    box(c - A, 3.55, c + A, 4.28, 0.12, 0.3, stone); for (let i = 0; i < 6; i++) box(c - A + 0.2 + i * 1.04, 3.68, c - A + 0.95 + i * 1.04, 4.14, 0.3, 0.36, '#CDB98C');
    box(c - 0.28, Y + A, c + 0.28, Y + A + 0.75, 0.12, 0.45, stone);
  }
  for (const x of [-8.95, 0, 8.95]) {                                                // pilasters with carved heads
    box(x - 0.75, 0, x + 0.75, 8.2, 0.12, 0.4, cream, 'brick'); box(x - 0.9, 0, x + 0.9, 0.5, 0.12, 0.5, stone);
    for (const t of [2, 3.6, 5.2, 6.8]) box(x - 0.8, t, x + 0.8, t + 0.22, 0.4, 0.5, '#CDB98C');
    box(x - 0.85, 8.2, x + 0.85, 8.5, 0.12, 0.5, stone); box(x - 1.0, 8.5, x + 1.0, 9.05, 0.12, 0.58, '#CDB98C'); box(x - 1.15, 9.05, x + 1.15, 9.3, 0.12, 0.66, stone);
    for (const s of [-1, 1]) p.strip(at, arcPts(x + s * 0.85, 8.72, 0.3, PI / 2, PI * 1.5, 5), arcPts(x + s * 0.85, 8.72, 0.3, PI / 2, -PI / 2, 5), 0.5, 0.7, stone);
  }
  box(-w / 2, 9.75, w / 2, 10.05, 0.12, 0.6, stone); box(-w / 2, 10.05, w / 2, 10.6, 0.12, 0.85, stone);
  for (let i = 0; i < 26; i++) box(-w / 2 + 0.2 + i * 0.77, 9.5, -w / 2 + 0.55 + i * 0.77, 9.75, 0.12, 0.5, '#CDB98C');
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
// Five Points, Blue and Green: long barrels between beams, a tube of light across each bay.
function barrels(q, x0, z0, x1, z1, y, holes) {
  const n = 9, w = (x1 - x0) / n, beam = '#B7B1A5';
  for (const h of holes) q.pieces(h[0] - 0.35, h[1] - 0.35, h[2] + 0.35, h[3] + 0.35, [h], (...f) => q.flat(...f, y - 0.015, false, beam));   // a flat frame over the cut ends of the barrels
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w, b = a + w;
    q.pieces(a, z0, b, z1, holes, (xa, za, xb, zb) => {
      if (xb - xa < 0.6) return q.soffit(xa, za, xb, zb, y, beam);
      const m = (xa + xb) / 2, r = (xb - xa) / 2 - 0.22, A = q.arc(m, y, r, 0.5, PI, 0, 6);
      q.soffit(xa, za, xa + 0.22, zb, y, beam); q.soffit(xb - 0.22, za, xb, zb, y, beam);
      for (const [z, s] of [[za, 1], [zb, -1]]) if (holes.some((h) => h[0] < b && h[2] > a && (h[1] === z || h[3] === z))) for (let k = 1; k < 7; k++) q.quad([A[k - 1][0], y, z], [A[k][0], y, z], [...A[k], z], [...A[k - 1], z], [m, y, z + s * 9], '#CFC9BD');   // closed at a hole
      q.vault(A, za, zb, [m, y - 3], '#CFC9BD', undefined, 0.92);
      q.ceil(xa, za, xb, zb, y + 0.1);
      for (let z = Math.ceil(za / 4) * 4; z < zb; z += 4) { q.flat(xa, max(za, z - 0.2), xb, min(zb, z + 0.2), y - 0.01, false, beam); if (z + 2 < zb && i % 2 === 0) q.flat(m - 0.09, z + 1.1, m + 0.09, min(zb, z + 2.9), y + 0.22, false, '#FFF8E6', 'light'); }
    });
  }
}
