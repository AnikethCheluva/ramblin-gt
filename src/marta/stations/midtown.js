// Tan plank-marked concrete, deep square coffers, bright reliefs high on the walls, a day-lit pavilion over it all.
import { END, BED } from '../parts.js';
import { TO, SW, DOTS, sides, names, overhead, midRail, rng, arcPts, PI, sin, cos, min, max, abs, R, SH } from './common.js';

// Where you stand after coming in from the street, in the order of doors.js; yaw = the way you face. The door is in the
// wall 2.3 m behind that point.
export const hall = [{ x: 1.5, y: 7.6, z: 27.7, yaw: 0 }, { x: 3.5, y: 7.6, z: -11.7, yaw: PI }, { x: 12, y: 7.6, z: 27.7, yaw: 0 }];
export default async function build({ p, kit, pause, ...S }) {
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
}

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
