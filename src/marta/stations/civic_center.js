// A bridge over the motorway. Beside each platform, on the same floor, a fare hall with windows over the cars; red fins
// in the openings between hall and platform; stairs and escalators up to the street under a long glass vault; and an
// underpass below the tracks. Station x < 0 is the east (northbound) side, x > 0 the west (southbound) side.
import { END, BED } from '../parts.js';
import { ORANGE, TO, DOTS, names, overhead, arcPts, PI, sin, cos, min, max, abs, L, R } from './common.js';

const W = 8, HW = 8.8, OUT = 18, T = 3.5, H = 3.1, G = 4.9, U = 8.2, V = 8.7;   // platform wall, hall wall, windows; ceilings: platform, hall; street floor, its ceiling, foot of the vault
const IN = 12.55, EX = 16.85, B = -5.25, WELL = -40.4, FOOT = -49.4, S0 = -57;  // the stair well to the street: x; the underpass: floor, stair top and foot, south end
const ZC = { '-1': -5, 1: 10 };                                                 // middle of each house along the platform (aerial photo)
const DOOR = -19;                                                               // the street door, from that middle
const white = '#E4E6E3', dark = '#434A4C', ground = '#5B615F', conc = '#B9B3A6', board = '#A69C8D', black = '#1E1F22', steel = '#A9ABAA', frame = '#26282A', red = '#A93A22', cream = '#C9B88E', lamp = '#FFF1D2';

// Where you stand after coming in from the street, in the order of doors.js; yaw = the way you face. The door is in the
// wall 2.3 m behind that point.
export const hall = [-1, 1].map((s) => ({ x: s * (HW + 2.3), y: G, z: ZC[s] + DOOR, yaw: s < 0 ? L : R }));

export default async function build({ p, kit, pause, ...S }) {
  S = { p, ...S };
  const C = kit.collider, solid = (x0, z0, x1, z1, y, h) => C.box((x0 + x1) / 2, (z0 + z1) / 2, abs(x1 - x0), abs(z1 - z0), { y, h, walk: false });
  // Upright faces on a plane of one x (z0 < z1) or one z (x0 < x1), looking toward d; tiled: white on a dark base.
  const wx = (x, z0, z1, y0, y1, d, c = white, k = 'glaze', o) => (d < 0 ? p.wall(x, z0, x, z1, y0, y1, c, k, o) : p.wall(x, z1, x, z0, y0, y1, c, k, o));
  const wz = (z, a, b, y0, y1, d, c = white, k = 'glaze', o) => { const x0 = min(a, b), x1 = max(a, b); d > 0 ? p.wall(x0, z, x1, z, y0, y1, c, k, o) : p.wall(x1, z, x0, z, y0, y1, c, k, o); };
  const tx = (x, z0, z1, y0, y1, d) => { wx(x, z0, z1, y0, y0 + 0.35, d, dark); wx(x, z0, z1, y0 + 0.35, y1, d); };
  const tz = (z, a, b, y0, y1, d) => { wz(z, a, b, y0, y0 + 0.35, d, dark); wz(z, a, b, y0 + 0.35, y1, d); };
  const floor = (a, z0, b, z1, y, t) => { const x0 = min(a, b), x1 = max(a, b); p.flat(x0, z0, x1, z1, y, true, ground, 'slab'); C.floor(x0, z0, x1, z1, y, t); };
  const slats = (a, z0, b, z1, y, o) => p.slats(min(a, b), z0, max(a, b), z1, y, { pitch: 0.22, w: 0.185, color: '#CFCCC3', ...o });
  const lights = (x, z0, z1, y, w = 0.42) => { for (let z = z0; z < z1 - 1.4; z += 1.6) p.flat(x - w / 2, z, x + w / 2, z + 1.48, y, false, lamp, 'light'); };
  const decor = { solid: false };

  // ---------------------------------------------------------------- tracks and platforms
  p.tracks(-4.4, 4.4, [-2.45, 2.45]);
  for (const s of [-1, 1]) {
    p.platform(min(s * 4.11, s * W), max(s * 4.11, s * W), [s * 4.11], { color: ground, kind: 'slab', warn: '#D8D4C8', pale: '#C2AE86' });
    p.endWall(s, -W, W, [-2.45, 2.45], 4.05, white, 'glaze');
    for (const d of [-1, 1]) kit.box(s * 6.6, 0, d * (END - 0.03), 1.05, 2.1, 0.06, '#D8D6CE', { shade: false });
    slats(s * 4.95, -END, s * (W - 0.1), END, T);
    wx(s * 4.2, -END, END, T - 0.02, 4.05, -s, '#8F8B82', 'plain', decor);
    p.flat(min(s * 4.2, s * 4.95), -END, max(s * 4.2, s * 4.95), END, T - 0.02, false, '#B4B0A6');
    kit.ceiling(s * 4.2, -END, s * 4.95, END, T - 0.02);
    lights(s * 4.66, -END + 1, END - 1, T - 0.05);
    // a steel rail along the pillars, painted red, with the station's name
    kit.box(s * 0.47, 1.0, 0, 0.1, 0.12, 2 * END, '#B23A2A', { shade: false, bottom: true });
    for (let z = -81; z <= 81; z += 12) p.sign(S.name, s * 0.53, 1.06, z, s > 0 ? R : L, 0.56, 0.105, { bg: ORANGE });
  }
  slats(-4.2, -END, 4.2, END, 4.05, { pitch: 0.28, w: 0.235, color: '#A9A69D' });
  for (let z = -84; z <= 84; z += 6) kit.box(0, BED, z, 0.82, 4.05 - BED, 0.82, black, { kind: 'glaze', shade: false, top: false, bottom: false, ao: [0.7, 1] });
  overhead(S, 'ns', { 1: 6.3, '-1': -6.3 }, 2.93, T, [-66, -31, 8, 52], [-46, 34]);
  await pause();

  for (const s of [-1, 1]) {
    const zc = ZC[s], N = zc + 31.5, t = (v) => zc + v, x = (v) => s * v, face = s < 0 ? L : R, back = s < 0 ? R : L;
    // ------------------------------------------------------------ the wall between platform and hall
    const open = [[S0 + 0.5, -51.6], [-50.6, -46.2], [-45.2, WELL - 0.9], ...(s < 0 ? [[-36.2, -31.6]] : [[-38.8, -34.2], [-21.2, -16.6]]), [t(-25.6), t(-21)], [t(-11.6), t(-9.2)], [t(-8.2), t(-5.8)], [t(21), t(25.6)], [t(26.6), t(31)]];
    let z = S0;
    const pier = (a, b) => {
      const m = (a + b) / 2, d = b - a;
      if (d > 1.05 || m < WELL || abs(m - t(-8.7)) < 1) { p.post(x(8.4), m, 0.8, d, 0, 0.35, dark, 'glaze'); p.post(x(8.4), m, 0.8, d, 0.35, 2.6, white, 'glaze'); return; }
      kit.cyl(x(8.4), 0, m, 0.52, 0.35, dark, { kind: 'glaze', sides: 14, open: true, solid: true, walk: false }); kit.cyl(x(8.4), 0.35, m, 0.52, 2.25, white, { kind: 'glaze', sides: 14, open: true, solid: true, walk: false });
    };
    for (const [a, b] of open) { if (a > z) pier(z, a); z = b; }
    pier(z, N);
    tx(x(W), -END, S0, 0, 2.6, -s); tx(x(W), N, END, 0, 2.6, -s);
    wx(x(W - 0.1), -END, END, 2.6, T + 0.1, -s, conc, 'plain', { ao: [0.9, 1], solid: false }); wx(x(HW + 0.1), S0, N, 2.6, H + 0.1, s, conc, 'plain', { ao: [0.9, 1], solid: false });
    p.flat(min(x(W - 0.1), x(HW + 0.1)), S0, max(x(W - 0.1), x(HW + 0.1)), N, 2.6, false, '#8E897E'); for (const [a, b] of [[-END, S0], [N, END]]) p.flat(min(x(W - 0.1), x(W)), a, max(x(W - 0.1), x(W)), b, 2.6, false, '#8E897E'); kit.ceiling(x(W - 0.1), S0, x(HW + 0.1), N, 2.6);
    p.flat(min(x(W), x(HW)), S0, max(x(W), x(HW)), N, 0, true, ground, 'slab'); C.floor(x(W), S0, x(HW), N, 0, 1.35);
    p.flat(min(x(HW), x(9.05)), S0, max(x(HW), x(9.05)), WELL, 0, true, ground, 'slab'); C.floor(x(HW), S0, x(9.1), WELL, 0, 0.6);
    for (const [a, b] of open.slice(0, 3)) {                                    // glass and a round rail over the stair well
      kit.glass(x(8.4), a, x(8.4), b, { y: 0, h: 1.0, solid: false }); p.bar([x(8.4), 1.16, a], [x(8.4), 1.16, b], 0.12, 0.12, steel);
      solid(x(W), a, x(HW), b, -0.3, 1.5);
    }
    for (const [a, b] of [[t(-11.6), t(-9.2)], [t(-8.2), t(-5.8)]]) fins(a, b);
    await pause();

    // ------------------------------------------------------------ the hall: floor, ceiling, windows over the motorway
    floor(x(HW), WELL, x(OUT), N, 0, 1);
    slats(x(HW + 0.1), WELL, x(IN), N, H); for (const [a, b] of [[WELL, t(-15.4)], [t(15.4), N]]) slats(x(IN), a, x(OUT), b, H);
    p.flat(min(x(EX), x(OUT)), t(-15.4), max(x(EX), x(OUT)), t(15.4), H, false, '#A8A396'); kit.ceiling(x(EX), t(-15.4), x(OUT), t(15.4), H);
    lights(x(11.2), WELL + 1, N - 1, H - 0.03);
    wx(x(OUT), WELL, N, 0, 0.45, -s, dark); wx(x(OUT), WELL, N, 2.65, H, -s, conc, 'plain'); solid(x(OUT), WELL, x(OUT + 0.5), N, 0, H);
    kit.glass(x(OUT), WELL, x(OUT), N, { y: 0.45, h: 2.2, solid: false }); motorway(WELL, N);
    p.bar([x(OUT - 0.12), 1.06, WELL], [x(OUT - 0.12), 1.06, N], 0.1, 0.1, steel);
    for (let v = -12.9; v < 13; v += 4.3) column(17.25, t(v), H);
    for (const v of [-8.6, 8.6]) column(12.1, t(v), H);
    tz(N, x(HW), x(OUT), 0, H, -1); kit.box(x(15), 0, N - 0.03, 1.05, 2.1, 0.06, '#D8D6CE', { shade: false });
    // two fare lines, machines, what hangs on the walls
    for (const v of [-20, 20]) {
      p.gates(x(13.2), t(v), 6, R, 0);
      for (const [a, b] of [[HW, 9.1], [17.3, OUT]]) kit.railing(x(a), t(v), x(b), t(v), { color: steel });
      p.sign(TO.ns[s], x(HW + 0.13), 2.85, t(v) + (v < 0 ? -3.3 : 3.3), face, 1.9, 0.36, { bg: ORANGE });
      p.hang(TO.ns[s], x(13.2), 2.65, t(v), 0, 1.9, 0.36, H, DOTS.ns);
      p.hang('EXIT   West Peachtree St', x(10.9), 2.6, t(v * 0.23), 0, 2.4, 0.36, H, [], { glow: true });
    }
    p.tickets(x(HW + 0.4), t(1.2), face, 0);
    mapCase(x(HW + 0.03), t(-3.4), s); mapCase(x(W - 0.03), t(-3.4), -s); mapCase(x(W - 0.03), t(12), -s); mapCase(x(W - 0.03), 62, -s); mapCase(x(W - 0.03), -74, -s);
    for (const v of [-13.8, -8.7, 5, 14]) kit.box(x(HW + 0.02), 1.5, t(v), 0.06, 0.85, v === -8.7 ? 0.7 : 1.7, '#A7A9A6', { shade: false, bottom: true });   // air grilles
    p.bin(x(11.6), t(3.4), '#2B2D30'); p.bin(x(W - 1.05), t(16)); p.bin(x(W - 1.05), -69);
    for (const q of [-82, -63, 50, 66, 80]) p.bench(x(W - 0.4), q, { color: '#2F3235', kind: 'tile', walk: true });
    for (const q of [t(-15), 70, -86]) fan(x(W - 0.2), q);
    await pause();

    // ------------------------------------------------------------ up to the street: two banks that face each other under the vault
    for (const d of [-1, 1]) {
      const yaw = d > 0 ? PI : 0, o = { len: 9.4 };
      p.escalator(x(13.6), t(d * 6), 0, G, yaw, { ...o, w: 1.1 });
      p.flight(x(15.45), t(d * 6), 0, G, yaw, { ...o, w: 2, cheeks: [d > 0 ? -s : s], cheek: steel, color: '#55595A', riser: '#3A3D3E' });
      solid(x(16.5), t(d * 6), x(16.7), t(d * 15.4), 0, 8.5);                   // no jump over the rail: it would end behind the pillars or outside
      wz(t(d * 15.45), x(IN), x(EX), 0, H, d); wz(t(d * 15.48), x(13.1), x(16.3), 0.35, 2.5, d, dark, 'glaze', decor);       // under the stairs: dark tile with the notices
      kit.box(x(14.1), 1.0, t(d * 15.52), 1.1, 1.3, 0.06, '#D9D6CC', { shade: false }); kit.box(x(15.4), 1.0, t(d * 15.52), 0.9, 1.3, 0.06, '#8FB2BE', { shade: false });
      p.deck(min(x(HW), x(EX)), min(t(d * 15.4), t(d * 23)), max(x(HW), x(EX)), max(t(d * 15.4), t(d * 23)), G, { t: 0.3, color: ground, kind: 'slab', under: null });
      // the landing: windows, the end wall and what closes the vault
      wz(t(d * 23), x(HW), x(EX), G, V, -d, conc, 'boards'); kit.window(x(9.6), t(d * 22.96), x(16), t(d * 22.96), { y: G + 0.9, h: 1.9, pane: 1.6, face: [0, -d], frame });
      const E = p.arc(x(14.7), V, 2.15, 2.15, 0, PI, 8); for (let i = 0; i < 8; i++) p.quad([E[i][0], V, t(d * 23)], [E[i + 1][0], V, t(d * 23)], [...E[i + 1], t(d * 23)], [...E[i], t(d * 23)], [x(14.7), V, zc], '#D7DADB', 'window', undefined, [i, 0, i + 1, 0, i + 1, 1, i, 1]);
    }
    p.deck(min(x(HW), x(IN)), t(-15.4), max(x(HW), x(IN)), t(15.4), G, { t: 0.3, color: ground, kind: 'slab', under: null });
    slats(x(HW), t(-23), x(IN), t(23), U); lights(x(10.6), t(-22), t(22), U - 0.03);
    // the sides of the well: planked concrete, a band of windows, the beam that carries the vault
    for (const [xx, d] of [[IN, s], [EX, -s]]) {
      wx(x(xx), t(-15.4), t(15.4), H, 5.9, d, board, 'boards', { ao: [0.85, 1] }); wx(x(xx), t(-23), t(23), 7.5, V, d, conc, 'plain', { ao: [0.9, 1] });
    }
    wx(x(IN - 0.15), t(-15.4), t(15.4), G, 5.9, -s, conc, 'plain'); wx(x(IN - 0.15), t(-23), t(23), 7.5, U, -s, conc, 'plain', decor);
    p.flat(min(x(IN), x(IN - 0.15)), t(-23), max(x(IN), x(IN - 0.15)), t(23), 7.5, false, '#8E897E');
    kit.glass(x(IN - 0.08), t(-15.4), x(IN - 0.08), t(15.4), { y: 5.9, h: 1.6, solid: false }); solid(x(IN - 0.15), t(-15.4), x(IN), t(15.4), G, 3);
    for (let v = -15.4; v < 15.5; v += 1.54) kit.box(x(IN - 0.08), 5.9, t(v), 0.16, 1.6, 0.09, frame, { shade: false, top: false });
    for (const d of [-1, 1]) solid(x(IN - 0.15), t(d * 15.4), x(IN), t(d * 15.3), G, 3);
    kit.window(x(EX), t(-23), x(EX), t(23), { y: 5.9, h: 1.6, pane: 1.54, face: [-s, 0], frame });
    for (const d of [-1, 1]) wx(x(EX), min(t(d * 15.4), t(d * 23)), max(t(d * 15.4), t(d * 23)), G, 5.9, -s, conc, 'plain');
    solid(x(EX), t(-23), x(EX + 0.5), t(23), G, 4);
    // the street side: glass, concrete above and below
    wx(x(HW), t(-23), t(23), G, G + 0.35, s, conc, 'plain'); wx(x(HW), t(-23), t(23), G + 2.75, U, s, conc, 'plain'); solid(x(HW - 0.5), t(-23), x(HW), t(23), G, 3.5);
    kit.window(x(HW + 0.01), t(-23), x(HW + 0.01), t(23), { y: G + 0.35, h: 2.4, pane: 1.6, face: [s, 0], frame });
    for (const [a, b, c] of [[0.35, 0.58, '#B2AEA4'], [0.58, 0.8, '#6A6D6F'], [0.8, 0.92, '#A7A294'], [0.92, 1.75, '#57554F'], [1.75, 2.25, '#AAA598']]) wx(x(HW + 0.03), t(-23), t(23), G + a, G + b, s, c, 'plain', { solid: false, ao: [1, 1] });   // the pavement, the road and the long low house on its other side
    for (let v = -22.4; v < 22; v += 1.6) wx(x(HW + 0.042), t(v), t(v + 1.1), G + 1.05, G + 1.6, s, v % 4 < -2 ? '#3C474E' : '#2E373D', 'plain', { solid: false, ao: [1, 1] });
    for (let v = -23; v <= 23; v += 1.6) kit.box(x(HW + 0.06), G + 0.35, t(v), 0.08, 2.4, 0.07, frame, { shade: false, top: false, ao: [1, 1] });
    p.hang('EXIT   West Peachtree St', x(10.8), G + 2.5, t(-14.6), 0, 2.4, 0.36, U, [], { glow: true }); p.hang('EXIT   West Peachtree St', x(10.8), G + 2.5, t(14.6), 0, 2.4, 0.36, U, [], { glow: true });
    await pause();

    // the vault, its beams and the painted steel under it
    const cx = x(14.7), A = p.arc(cx, V, 2.15, 2.15, 0, PI, 8);
    A.slice(1).forEach((b, i) => { const a = A[i]; p.quad([a[0], a[1], t(-23)], [b[0], b[1], t(-23)], [b[0], b[1], t(23)], [a[0], a[1], t(23)], [cx, G, zc], '#D7DADB', 'window', [1, 1, 1, 1], [0, i, 0, i + 1, 30, i + 1, 30, i]); });
    kit.ceiling(x(IN), t(-23), x(EX), t(23), V + 1.2);
    for (const v of [-8.6, 0, 8.6]) {
      p.bar([x(IN), G, t(v)], [x(EX), G, t(v)], 0.55, 0.95, conc);
      for (const d of [-1, 1]) {                                                // arms from the beam up to the spine
        const at = (a, b, q) => [cx + d * a, b, t(v) - 0.1 + q], I = [[1.2, G], [0.98, G + 0.5], [1.02, G + 0.95], [0.3, V + 0.35], [0.42, V + 0.8]], O = [[2.14, G], [2.14, G + 0.8], [1.6, G + 1.1], [0.55, V + 0.35], [0.5, V + 0.8]];
        p.strip(at, I, O, 0, 0.2, cream); p.strip((a, b, q) => at(a, b, 0.2 - q), I, O, 0.2, 0.201, cream);
      }
    }
    sculpture(p, kit, cx, V + 0.75, t(-21.5), t(21.5), s);
    await pause();

    // ------------------------------------------------------------ the underpass: stairs in two flights beside a tiled spine
    floor(x(9.05), S0, x(14.35), FOOT, B, 0.5);
    p.flight(x(10.3), FOOT, B, 0, PI, { len: WELL - FOOT, w: 2.4, cheeks: [-s], cheek: dark, cheekKind: 'glaze', t: 0.4, hp: 1, color: '#34373A', riser: '#25272A' });
    p.flight(x(13.1), FOOT, B, 0, PI, { len: WELL - FOOT, w: 2.4, color: '#34373A', riser: '#25272A' });
    wx(x(9.05), FOOT, WELL, -2.4, 0, s, dark); tx(x(9.05), FOOT, WELL, B, -2.4, s);
    p.quad([x(9.07), B, FOOT - 0.25], [x(9.07), -2.4, FOOT + 4.55], [x(9.07), -2.4, FOOT + 2.8], [x(9.07), B + 1.1, FOOT - 0.25], [x(12), B, FOOT], dark, 'glaze');
    wx(x(9.05), S0, FOOT, -1.5, 0, s, dark); wx(x(9.05), S0, FOOT, -2.4, -1.5, s, '#C9C2B2', 'plain');
    tx(x(14.35), S0, WELL, B, -2.4, -s); wx(x(14.35), S0, WELL, -2.4, 0, -s, dark); wx(x(14.35), S0, WELL, 0, H, -s);
    tz(S0, x(9.05), x(14.35), B, -2.4, 1); wz(S0, x(9.05), x(14.35), -2.4, 0, 1, dark); wz(S0, x(8.4), x(14.35), 0, H, 1);
    kit.box(x(11.7), -3.75, S0 + 0.06, 1.3, 0.75, 0.1, '#16181B', { shade: false }); kit.box(x(11.7), -3.7, S0 + 0.12, 1.2, 0.65, 0.02, '#4FA3C8', { kind: 'light', shade: false });
    slats(x(HW + 0.1), S0, x(14.35), WELL, H); for (const q of [-55, -51.5, -48, -44.5]) for (const a of [10.3, 13.1]) p.disc(x(a), H - 0.03, q, 0.2, lamp);
    tz(WELL, x(14.35), x(OUT), 0, H, 1); p.lift(x(15.9), WELL, PI, 0); p.lift(x(14.35), -53.4, back, B);
    p.hang('Underpass to ' + TO.ns[-s], x(11.7), 2.6, WELL + 0.4, 0, 3.6, 0.45, H, [], { bg: ORANGE, sub: s < 0 ? 'To North Avenue, Doraville or North Springs' : 'To Peachtree Center, Five Points and the Airport' });
    await pause();

    // ------------------------------------------------------------ helpers of this side
    function column(a, q, top) {
      kit.cyl(x(a), 0, q, 0.46, 0.35, dark, { kind: 'glaze', sides: 14, open: true, solid: true, walk: false }); kit.cyl(x(a), 0.35, q, 0.46, top - 0.35, white, { kind: 'glaze', sides: 14, open: true, solid: true, walk: false });
    }
    // Nine steel fins hung in an opening, bars above them.
    function fins(a, b) {
      for (const y of [0.36, 1.2, 2.5]) p.bar([x(8.5), y, a], [x(8.5), y, b], 0.07, 0.07, steel);
      for (let q = a + 0.1; q < b; q += 0.157) kit.box(x(8.5), 1.2, q, 0.025, 1.3, 0.025, steel, { shade: false, top: false, ao: [1, 1] });
      const P = Array.from({ length: 11 }, (_, i) => { const w = -2.2 + 4.4 * i / 10; return [0.4 * cos(w), 0.44 * sin(w)]; }), Q = P.map(([u, v], i) => [-0.16 + 0.1 * (i > 2 && i < 8), v * 0.8]);
      for (let i = 0; i < 9; i++) {
        const q = a + 0.2 + i * 0.25, at = (u, v, d) => [x(8.62 + u), 0.8 + v, q + d];
        p.strip(at, P, Q, 0, 0.045, red); p.strip((u, v, d) => at(u, v, -d), P, Q, 0, 0.001, '#8C2E1B');
        for (let k = 1; k < P.length; k++) p.quad(at(...P[k - 1], 0), at(...P[k], 0), at(...P[k], 0.045), at(...P[k - 1], 0.045), at(3 * P[k][0], 3 * P[k][1], 0), '#C8583A');
      }
      solid(x(W), a, x(HW + 0.2), b, 0, 2.6);
    }
    // What the windows look at: the motorway running away below, six lanes each way between banks, offices on both sides and the sky.
    // All of it is ours and stands within the length of the platform; far things are hazy.
    function motorway(z0, z1) {
      const Y = -6.6, far = 95, mid = (z0 + z1) / 2, hw = 25, a0 = z0 - 26, a1 = z1 + 26, flat = (u0, b0, u1, b1, y, c) => p.flat(min(x(u0), x(u1)), b0, max(x(u0), x(u1)), b1, y, true, c);
      const to = [x(0), 4, mid], sky = (a, b, c, d) => p.quad(a, b, c, d, to, '#8D8A80', 'window', undefined, [0.3, 0.1, 0.7, 0.1, 0.7, 0.75, 0.3, 0.75]);
      sky([x(far), -8, a0], [x(far), -8, a1], [x(far), 70, a1], [x(far), 70, a0]); for (const b of [a0, a1]) sky([x(OUT), -8, b], [x(far), -8, b], [x(far), 70, b], [x(OUT), 70, b]);
      p.quad([x(OUT), 70, a0], [x(far), 70, a0], [x(far), 70, a1], [x(OUT), 70, a1], to, '#8D8A80', 'window', undefined, [0.5, 0.75, 0.5, 0.75, 0.5, 0.75, 0.5, 0.75]);
      flat(OUT + 0.02, mid - hw, far, mid + hw, Y, '#86888A');
      for (const d of [-1, 1]) {
        const e = mid + d * hw, g = mid + d * (hw + 9), b = d > 0 ? a1 : a0;
        p.quad([x(OUT + 0.02), Y, e], [x(far), Y, e], [x(far), 0.2, g], [x(OUT + 0.02), 0.2, g], [x(30), 20, mid], '#62774F', 'carpet'); flat(OUT + 0.02, min(g, b), far, max(g, b), 0.2, '#9A988F');
        for (let i = 1; i < 6; i++) for (let u = OUT + 3 + i % 2 * 2; u < far; u += 9) flat(u, mid + d * (3 + i * 3.6) - 0.1, u + 3.4, mid + d * (3 + i * 3.6) + 0.1, Y + 0.03, '#E4E4DE');
        flat(OUT + 0.02, mid + d * 2.6 - 0.1, far, mid + d * 2.6 + 0.1, Y + 0.03, '#D9B64A'); flat(OUT + 0.02, mid + d * 24.4 - 0.1, far, mid + d * 24.4 + 0.1, Y + 0.03, '#E4E4DE');
        for (let i = 0; i < 26; i++) {                         // cars, in the middle of their lanes
          const u = OUT + 4 + i * 2.85 + (i * 7 % 5) * 0.4, w = mid + d * (4.8 + (i * 5 % 6) * 3.6), c = ['#D8D9D6', '#23262A', '#8E9497', '#7A2320', '#2E4662', '#B9BCBB', '#4A4D50'][i * 3 % 7], car = (l, y, h, b2, k) => kit.box(x(u), Y + y, w, l, h, b2, k, { shade: false, bottom: false, ao: [0.8, 1] });
          car(4.5, 0.3, 0.6, 1.8, c); car(2.5, 0.9, 0.55, 1.6, '#2B3238'); flat(u - 1.1, w - 0.7, u + 1.1, w + 0.7, Y + 1.47, c);
        }
        for (let i = 0; i < 4; i++) {                          // the offices: bands of windows
          const u = OUT + 14 + i * 17, h = [13, 26, 18, 34][(i + (d > 0 ? 2 : 0)) % 4], c = ['#C2BBAC', '#A9B4BC', '#B9B4A8', '#9FAEBB'][(i + (d > 0 ? 1 : 0)) % 4], face = g + d * (2 + i % 2 * 2), l = 12;
          kit.box(x(u + l / 2), 0, (face + b) / 2, l, h, abs(b - face) - 0.1, c, { shade: false, bottom: false, ao: [1, 1] });
          for (let y = 1.5; y < h - 1; y += 3.2) { p.quad([x(u + 0.4), y, face - d * 0.04], [x(u + l - 0.4), y, face - d * 0.04], [x(u + l - 0.4), y + 1.7, face - d * 0.04], [x(u + 0.4), y + 1.7, face - d * 0.04], to, '#5D6F7D'); p.quad([x(u - 0.04), y, face], [x(u - 0.04), y, b], [x(u - 0.04), y + 1.7, b], [x(u - 0.04), y + 1.7, face], to, '#5D6F7D'); }
        }
      }
      kit.box(x((OUT + far) / 2), Y, mid, far - OUT - 2, 1, 0.5, '#B5B1A6', { shade: false, bottom: false, ao: [0.9, 1] });
      for (const [u, w, c] of [[far - 14, mid - 17, '#A9B7C2'], [far - 8, mid - 4, '#B7BFC4'], [far - 12, mid + 12, '#B9B7AE']]) kit.box(x(u), 0, w, 8, 22 + abs(w - mid), 11, c, { shade: false, bottom: true, ao: [1, 1] });   // downtown at the end of it
      flat(far - 20, mid - hw - 9, far, mid + hw + 9, 0.1, '#8E948C'); p.quad([x(far - 20), Y, mid - hw - 9], [x(far - 20), Y, mid + hw + 9], [x(far - 20), 0.1, mid + hw + 9], [x(far - 20), 0.1, mid - hw - 9], to, '#8F8B80');   // where it passes under a bridge
      for (let a = z0; a <= z1; a += 1.5) kit.box(x(OUT - 0.06), 0.45, a, 0.08, 2.2, 0.07, frame, { shade: false, top: false, ao: [1, 1] });
    }
    function mapCase(xx, q, d) {
      const k = d > 0 ? R : L;
      kit.box(xx, 0.85, q, 0.12, 1.5, 2.3, '#8D9092', { shade: false, bottom: true }); wx(xx + d * 0.07, q - 1.05, q + 0.2, 1.0, 2.1, d, '#E4E0D2', 'plain', { solid: false, ao: [1, 1] }); wx(xx + d * 0.07, q + 0.3, q + 1.05, 1.0, 2.1, d, '#5E8FA8', 'plain', { solid: false, ao: [1, 1] });
      p.sign(S.name, xx + d * 0.07, 2.22, q, k, 1.07, 0.2, { bg: ORANGE });
    }
    function fan(xx, q) { p.disc(xx - s * 0.1, 2.95, q, 0.42, '#3A3C3E', 'plain', back); kit.box(xx, 2.9, q, 0.25, 0.12, 0.12, '#2A2C2E', { shade: false }); }
  }

  // ---------------------------------------------------------------- the passage below the tracks
  p.flat(-9.05, S0, 9.05, FOOT, B, true, ground, 'slab'); C.floor(-9.05, S0, 9.05, FOOT, B, 0.5);
  tz(S0, -9.05, 9.05, B, -2.4, 1); tz(FOOT, -9.05, 9.05, B, -2.4, -1);
  p.soffit(-9.05, S0, 9.05, FOOT, -2.28, '#15161A'); kit.ceiling(-9.05, S0, 9.05, FOOT, -2.4);
  for (let z = S0 + 0.11; z < FOOT; z += 0.22) p.flat(-9.05, z - 0.0925, 9.05, z + 0.0925, -2.4, false, '#CFCCC3');
  for (const z of [-55.2, -51.2]) for (let x = -8.4; x < 8; x += 1.7) p.flat(x, z - 0.25, x + 1.55, z + 0.25, -2.43, false, '#F6F8F4', 'light');
  names(S, W, 2.85, [-80, -64, 48, 64, 80], { h: 0.36, w: 1.92, off: 0.13 }); for (const [s, z] of [[-1, -14], [-1, 6], [1, -26], [1, 10]]) p.sign(S.name, s * (W - 0.13), 2.85, z, s < 0 ? R : L, 1.92, 0.36, { bg: ORANGE });
}

// Painted steel along the whole vault: a dark spine with lamps in drums, round plates beside it, and big pale blades.
function sculpture(p, kit, x, y, z0, z1, s) {
  const or = '#B9663F', n = 10;
  p.bar([x, y + 0.3, z0], [x, y + 0.3, z1], 0.42, 0.3, '#4A3A34');
  for (const d of [-1, 1]) p.bar([x + d * 0.27, y + 0.34, z0], [x + d * 0.27, y + 0.34, z1], 0.07, 0.4, or);
  for (let i = 0; i < n; i++) {
    const z = z0 + (z1 - z0) * (i + 0.5) / n, two = (at, A, B, c) => { p.strip(at, A, B, 0.03, 0.031, c); p.strip((a, b, d) => at(a, b, -d), A, B, 0.03, 0.031, c); };
    kit.cyl(x, y - 0.42, z, 0.42, 0.36, or, { sides: 12, open: true }); p.disc(x, y - 0.38, z, 0.36, '#FFE9B8');
    for (const d of [-1, 1]) {
      const at = (a, b, q) => [x + d * a, y + b, z + 0.5 + q], far = (a, b, q) => [x + d * a, y + b, z + 2.1 + q];
      two(at, arcPts(0.66, -0.12, 0.34, PI / 2, -PI / 2, 5), arcPts(0.66, -0.12, 0.34, PI / 2, 3 * PI / 2, 5), or);
      two(far, arcPts(0.5, 0.1, 0.52, 1.9, -1.9, 7), arcPts(0.5, 0.1, 0.36, 1.9, -1.9, 7), or);
      two((a, b, q) => far(a, b, q + 0.25), arcPts(0.55, 0.15, 0.95, 1.75, -1.75, 7), arcPts(0.7, 0.15, 0.5, 1.75, -1.75, 7), cream);
    }
    const e = (i % 2 ? 1 : -1) * s;                                             // a blade that curves down, left and right in turn
    two((a, b, q) => [x + e * a, y + b, z + q], [[0.35, 0], [0.7, 0.3], [1.15, 0.22], [1.55, -0.2], [1.7, -0.75], [1.66, -1.35]], [[0.35, -0.3], [0.6, -0.35], [0.9, -0.5], [1.2, -0.8], [1.42, -1.1], [1.64, -1.4]], cream);
  }
}
