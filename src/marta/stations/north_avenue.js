// White tile with painted landscapes in frames, a smooth low ceiling with unbroken lines of light, round columns.
import { END, BED } from '../parts.js';
import { TO, SW, DOTS, sides, names, overhead, midRail, rng, arcPts, PI, sin, min, max, abs, L, R, SH } from './common.js';

// Where you stand after coming in from the street, in the order of doors.js; yaw = the way you face. The door is in the
// wall 2.3 m behind that point.
export const hall = [{ x: -3, y: 4.5, z: -94.7, yaw: PI }, { x: 7.7, y: 4.5, z: 90, yaw: L }, { x: -3, y: 4.5, z: 94.7, yaw: 0 }];
export default async function build({ p, kit, pause, ...S }) {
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
