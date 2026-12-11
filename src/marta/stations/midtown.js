// Midtown: plank-marked concrete under deep coffers. Two side platforms; on each side two stairs with an escalator drop from the
// middle of the fare hall to the far ends, behind a wall that carries a relief, under the hall's roof light and four light wells.
// Layout from OpenStreetMap (stairs, lifts, walls of the pavilion) and photos of 2005 to December 2026; heights are estimates.
import { END } from '../parts.js';
import { TO, R, L, PI, sin, cos, min, max, arcPts, rng } from './common.js';

// Everything mirrors about z = C and x = 0: `u` is the distance from C along the platform.
const C = 9.4, G = 8, Y = 7, E = 5;                       // middle of the stairs; floor of the hall; ceilings: middle, ends of the platforms
const XW = 10.6, XR = 12.4, XO = 14.8, XN = 7.9;          // relief wall, recess between the reliefs, outer wall, outer wall of the narrow ends
const JOG = 4.6, TOP = 7, WELL = 14.2, SLOPE = 16.6, FOOT = 24.2, COL = 24.9, NARROW = 33;   // recess ends; portal of the stair; end of its light well; its wall starts to fall; foot; columns; platform narrows
const CON = '#9A958A', SMOOTH = '#96918A', RIB = '#837E75', PANEL = '#4E4B45', FLOOR = '#787872', TILE = '#DAD6CA', STEEL = '#A9ABAA', DARK = '#1D1F21', ORANGE = '#DB6327', GREY = '#4B5258';

// Where you stand after coming in from the street, in the order of doors.js; yaw = the way you face. The door is in the
// wall 2.3 m behind that point. The third is the stone house north of 10th St, for southbound trains only.
export const hall = [{ x: 1.6, y: G, z: 27.7, yaw: 0 }, { x: 3.4, y: G, z: -11.7, yaw: PI }, { x: 12, y: G, z: 66.9, yaw: R }];

export default async function build({ p, kit, pause, ...S }) {
  const box = kit.collider.box, rnd = rng(77);
  // Upright face between two points [x, z], turned to the side of `to`: concrete cast against narrow planks, each with its own tone.
  // top: a height, or a function of the share of the way from a to b.
  function planks(a, b, to, y0, top, { solid = true, color = CON, dim = 0.8 } = {}) {
    if (-(b[1] - a[1]) * (to[0] - a[0]) + (b[0] - a[0]) * (to[1] - a[1]) < 0) { [a, b] = [b, a]; if (typeof top === 'function') { const f = top; top = (k) => f(1 - k); } }
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), n = [-dz / len, 0, dx / len], h = typeof top === 'function' ? top : () => top, P = (k, y) => [a[0] + dx * k, y, a[1] + dz * k];
    for (let k = 0; k < 1;) {
      const e = min(1, k + (0.1 + 0.15 * rnd()) / len), q = 1 - e < 0.1 / len ? 1 : e, g = 0.76 + 0.28 * rnd();
      kit.quad(P(k, y0), P(q, y0), P(q, h(q)), P(k, h(k)), n, color, undefined, [dim * g, dim * g, g, g]); k = q;
    }
    if (solid) box(a[0] + dx / 2 - n[0] * 0.25, a[1] + dz / 2 - n[2] * 0.25, Math.abs(dx) || 0.5, Math.abs(dz) || 0.5, { y: y0 - 0.3, h: h(0) - y0 + 0.3, walk: false });
  }
  const tiles = (a, b, to, y0, y1, o) => { if (-(b[1] - a[1]) * (to[0] - a[0]) + (b[0] - a[0]) * (to[1] - a[1]) < 0) [a, b] = [b, a]; p.wall(...a, ...b, y0, y1, TILE, 'glaze', { ao: [0.84, 1], ...o }); };
  const beam = (x0, x1, z, w, y0, y1, color = SMOOTH) => kit.box((x0 + x1) / 2, y0, z, x1 - x0, y1 - y0, w, color, { shade: false, top: false, bottom: true, ao: [0.94, 0.8] });
  const c = { beam: RIB, panel: PANEL, depth: 0.55, bw: 0.15, lamp: 4.5, r: 0.23, light: '#FFF6E6' };

  // The canvas for signs is full to the last row: the long texts are painted first, below the ground, in an order that fits.
  const old = { bg: ORANGE, serif: true }, strip = { bg: '#EDEAE2', fg: '#23262B', small: true, serif: true };
  for (const [text, w, h, o] of [['Midtown N4', 0.72, 0.14, { ...old, small: true }], ['Northbound', 1.7, 0.3, old], ['To Doraville or N. Springs', 1.7, 0.18, strip], ['Maps and Information', 2.1, 0.2, strip], ['Midtown N4', 1.75, 0.3, old], ['Elevator', 1.3, 0.3, { bg: GREY }],
    ['EXIT', 0.48, 0.304, { bg: '#F7F2EC', fg: '#D3203F' }], ['10th St, Peachtree Pl', 1.8, 0.4, { bg: GREY }], ['Elevator', 0.5, 0.1, { small: true }], ['Southbound', 1.7, 0.3, old], ['To Five Points ... Airport', 1.7, 0.18, strip], ['All Trains', 2.2, 0.36, { bg: ORANGE }], ['10th St, north side', 1.8, 0.4, { bg: GREY }]]) p.sign(text, 0, -3, 0, 0, w, h, o);
  // ------------------------------------------------------------------ platforms, tracks and the orange rail
  p.tracks(-4.7, 4.7, [-2.75, 2.75]);
  for (const s of [-1, 1]) p.platform(min(s * 4.41, s * XO), max(s * 4.41, s * XO), [s * 4.41], { color: FLOOR, kind: 'stone', warn: '#CBC8BE', pale: '#AAAAA5' });
  for (const s of [-1, 1]) for (let z = -END + 1.5; z < END; z += 3) p.flat(min(s * 5.5, s * XN), z - 0.007, max(s * 5.5, s * XN), z + 0.007, 0.012, true, '#45443F');   // joints of the poured floor
  await pause();
  for (const t of [-1, 1]) for (let u = COL; u < 103; u += 5.5) if (Math.abs(C + t * u) < END - 1) post(0, C + t * u, -1.35, E, 0.78);
  function post(x, z, y0, y1, w, solid) {
    const a = w / 2, q = [[-a, -a], [a, -a], [a, a], [-a, a]];
    q.forEach((k, i) => { const m = q[(i + 1) % 4]; planks([x + k[0], z + k[1]], [x + m[0], z + m[1]], [x + (k[0] + m[0]) * 9, z + (k[1] + m[1]) * 9], y0, y1, { solid: false }); });
    if (solid) { kit.box(x, y0, z, w + 0.14, 0.14, w + 0.14, SMOOTH, { bottom: false }); box(x, z, w, w, { y: y0 - 0.3, h: y1 - y0 + 0.3, walk: false }); }
  }
  for (let z = -END + 0.4; z < END - 3; z += 3.9) {
    kit.box(0, 0.95, z + 1.9, 0.07, 0.17, 3.8, ORANGE, { shade: false, bottom: true });
    for (const d of [0.7, 3.1]) kit.box(0, -1.35, z + d, 0.09, 2.3, 0.09, '#26272A', { shade: false, top: false, bottom: false });
    for (const s of [-1, 1]) p.sign('Midtown N4', s * 0.05, 1.035, z + 1.9, s * R, 0.72, 0.14, { bg: ORANGE, small: true, serif: true });
  }
  await pause();

  // ------------------------------------------------------------------ ceilings
  p.coffers(-XW, C - 23.7, XW, C + 23.7, Y, { ...c, nx: 15, nz: 34 });
  for (const s of [-1, 1]) {
    p.coffers(min(s * XW, s * XR), C - JOG, max(s * XW, s * XR), C + JOG, Y, { ...c, nx: 1, nz: 7, lamp: 9 });
    for (const t of [-1, 1]) p.coffers(min(s * XW, s * XO), min(C + t * WELL, C + t * 23.7), max(s * XW, s * XO), max(C + t * WELL, C + t * 23.7), Y, { ...c, nx: 3, nz: 7 });
  }
  for (const t of [-1, 1]) {
    const z = (u) => C + t * u, span = (a, b) => [min(z(a), t * b), max(z(a), t * b)], [a, b] = [min(z(26.1), z(NARROW)), max(z(26.1), z(NARROW))], [d, e] = span(NARROW, END);
    beam(-XW, XW, z(4.6), 1.2, 6.15, Y + 0.1); beam(-XO, XO, z(17), 1.2, 6.15, Y + 0.1);
    beam(-XO, XO, z(24.9), 2.4, E - 0.02, Y + 0.55); beam(-XO, XO, z(NARROW), 0.9, 4.5, E + 0.1);
    kit.ceiling(-XO, min(z(23.7), z(26.1)), XO, max(z(23.7), z(26.1)), E);
    p.coffers(-XO, a, XO, b, E, { ...c, nx: 21, nz: 5 }); p.coffers(-XN, d, XN, e, E, { ...c, nx: 11, nz: Math.round((e - d) / 1.4) });
    await pause();
  }

  // ------------------------------------------------------------------ walls of the platforms, stairs
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const x = (v) => s * v, z = (u) => C + t * u, mid = [0, C], out = [s * 99, C], far = [0, z(999)];
    // the wall of the relief, its other face seen from the escalator, and the end that falls with the stair
    planks([x(XW), z(JOG)], [x(XW), z(SLOPE)], mid, 0, Y, { solid: false });
    const fall = (k) => 4.9 - 3.85 * k, tail = 23.6;
    planks([x(XW), z(SLOPE)], [x(XW), z(tail)], mid, 0, fall, { solid: false }); planks([x(XW + 0.3), z(SLOPE)], [x(XW + 0.3), z(tail)], out, 0, fall, { solid: false });
    planks([x(XW + 0.3), z(WELL)], [x(XW + 0.3), z(SLOPE)], out, 2, Y, { solid: false }); planks([x(XW), z(SLOPE)], [x(XW + 0.3), z(SLOPE)], far, 4.8, Y, { solid: false }); planks([x(XW), z(tail)], [x(XW + 0.3), z(tail)], far, 0, 1.05, { solid: false });
    p.quad([x(XW), 4.9, z(SLOPE)], [x(XW + 0.3), 4.9, z(SLOPE)], [x(XW + 0.3), 1.05, z(tail)], [x(XW), 1.05, z(tail)], 'up', SMOOTH);
    box(x(XW + 0.15), z((JOG + SLOPE) / 2), 0.3, SLOPE - JOG, { y: -0.3, h: Y + 0.8, walk: false });
    for (let i = 0; i < 7; i++) box(x(XW + 0.15), z(SLOPE + i + 0.5), 0.3, 1, { y: -0.3, h: fall(i / 7) + 0.3, walk: false });
    // the recess between the reliefs (half of it), with a joint where the bands of metal run elsewhere
    planks([x(XW), z(JOG)], [x(XR), z(JOG)], mid, 0, Y); planks([x(XR), C], [x(XR), z(JOG)], mid, 0, Y);
    kit.box(x(XR - 0.01), 3.42, z(JOG / 2), 0.03, 0.04, JOG, '#5B564B', { shade: false });
    // white tile behind the stair and round the wide end of the platform, then the narrow end
    planks([x(XO), z(TOP)], [x(XO), z(WELL)], mid, 2, G - 0.4);
    tiles([x(XO), z(WELL)], [x(XO), z(NARROW)], mid, 0, Y); tiles([x(XO), z(NARROW)], [x(XN), z(NARROW)], [0, C], 0, E + 0.5);
    kit.box(x(XO - 0.03), 3.3, z((FOOT - 4 + NARROW) / 2), 0.1, 0.3, NARROW - FOOT + 4, '#8C9092', { shade: false, bottom: true }); kit.box(x(XO - 0.02), 0, z((FOOT + NARROW) / 2), 0.05, 0.16, NARROW - FOOT, '#4D4A44', { shade: false });
    kit.box(x((XO + XN) / 2), 3.3, z(NARROW - 0.03), XO - XN, 0.3, 0.1, '#8C9092', { shade: false, bottom: true }); kit.box(x((XO + XN) / 2), 0, z(NARROW - 0.02), XO - XN, 0.16, 0.05, '#4D4A44', { shade: false });
    const z0 = z(NARROW), z1 = t * END, gap = s > 0 && t > 0 ? [[HZ0, HZ3]] : [];
    for (const [a, b] of cut(z0, z1, gap)) { tiles([x(XN), a], [x(XN), b], mid, 0, E + 0.5); kit.box(x(XN - 0.02), 0, (a + b) / 2, 0.05, 0.16, Math.abs(b - a), '#4D4A44', { shade: false }); }
    if (gap.length) tiles([x(XN), HZ0], [x(XN), HZ3], mid, 2.9, E + 0.5);
    kit.box(x(XN - 0.03), 3.3, (z0 + z1) / 2, 0.1, 0.3, Math.abs(z1 - z0), '#8C9092', { shade: false, bottom: true });
    post(x(7.75), z(COL), 0, E, 0.78, true);
    await pause();
    // stair on the outer side, with a landing half way; escalator on the inner side
    const up = t > 0 ? 0 : PI, xs = x(13.95), xe = x(11.9), o = { len: 7.8, w: 1.7, color: '#8E887C', riser: '#78736A', cheeks: [-s * t], cheek: SMOOTH, t: 0.22, rail: '#B7B8B6' };
    p.flight(xs, z(FOOT), 0, G / 2, up, o); p.flight(xs, z(14.8), G / 2, G, up, { ...o, base: 3 });
    p.flat(min(x(13.1), x(XO)), min(z(14.8), z(16.4)), max(x(13.1), x(XO)), max(z(14.8), z(16.4)), G / 2, true, '#8E887C'); kit.collider.floor(min(x(13.1), x(XO)), min(z(14.8), z(16.4)), max(x(13.1), x(XO)), max(z(14.8), z(16.4)), G / 2, 0.6);
    p.parapet(x(12.99), z(16.4), x(12.99), z(14.8), 3, 2.12, 0.22, SMOOTH); p.parapet(x(12.99), z(8.6), x(12.99), z(TOP + 0.1), G, 1.12, 0.22, SMOOTH);
    p.escalator(xe, z(22.9), 0, G, up, { len: 14.4 });
    p.flat(min(x(11.2), x(12.6)), min(z(22.9), z(24.1)), max(x(11.2), x(12.6)), max(z(22.9), z(24.1)), 0.015, true, STEEL); p.flat(min(x(11.2), x(12.6)), min(z(7.2), z(8.5)), max(x(11.2), x(12.6)), max(z(7.2), z(8.5)), G + 0.015, true, STEEL);
    for (let u = TOP; u < 22; u += 1.5) kit.collider.floor(min(x(XW), x(XO)), min(z(u), z(u + 1.5)), max(x(XW), x(XO)), max(z(u), z(u + 1.5)), (22.5 - u) * 0.46 - 0.5, 9);   // solid below the stairs
    await pause();
    wallThings(s, t, x, z);
    relief(p, (a, b, d) => [x(XW - 0.02 - d), 3.65 + b, z(5.3 + a)], (s > 0 ? 0 : 2) + (t > 0 ? 0 : 1));
    await pause();
  }
  for (const s of [-1, 1]) {
    p.endWall(s, -XN, XN, [-2.75, 2.75], E + 0.5, SMOOTH);
    // the louvre, the lift and a bench in the recess
    const x = s * (XR - 0.05), yaw = s > 0 ? L : R, q = (z0, z1, y0, y1, d, col) => p.quad([x - s * d, y0, z0], [x - s * d, y0, z1], [x - s * d, y1, z1], [x - s * d, y1, z0], [0, y0, z0], col);
    kit.box(x, 1.5, C - 0.4, 0.1, 1.95, 2.7, '#C3C5C4', { shade: false, bottom: true });
    for (let i = 0; i < 8; i++) q(C - 1.71 + i * 0.33, C - 1.43 + i * 0.33, 2.5, 3.39, 0.07, '#24272B');
    for (const a of [1.56, 2.02]) q(C - 1.71, C + 0.91, a, a + 0.4, 0.07, '#3A3F45');
    p.lift(s * XR, C + 3.2, yaw, 0); bench(p, kit, s * (XR - 0.28), C - 0.4, 2.6, s);
    p.hang('Elevator', s * 8.9, 3.9, C + 3.4, 0, 1.3, 0.3, Y, [], { bg: GREY });
  }

  // what hangs on the wall under a relief, in the order of the photos, from the recess outward
  function wallThings(s, t, x, z) {
    const yaw = s > 0 ? L : R, w = XW, pic = (u, y, a, b, col, d = 0.03) => kit.box(x(w - d / 2), y - b / 2, z(u), d, b, a, col, { shade: false, bottom: true, ao: [1, 1] });
    kit.box(x(w - 0.05), 3.2, z(10.9), 0.12, 0.34, 11.4, '#8C9092', { shade: false, bottom: true }); for (const y of [3.26, 3.33, 3.4]) pic(10.9, y, 11.3, 0.03, '#5E6264', 0.13);
    direction(s, x(w - 0.07), z(7.8), 2.72, yaw);
    pic(6.9, 1.5, 1.1, 1.35, '#8E9294'); pic(6.9, 1.5, 1.0, 1.25, t > 0 ? '#2F5D8C' : '#B9472E', 0.04); pic(6.9, 1.2, 1.0, 0.4, '#E6E2D6', 0.05);
    pic(10.2, 1.1, 1.06, 2.2, '#101113', 0.04); pic(10.2, 1.62, 0.16, 0.3, '#D9D6CC', 0.05);
    pic(12.4, 1.5, 2.7, 1.3, '#A7AAAA', 0.1); for (const d of [-0.66, 0.66]) pic(12.4 + d, 1.5, 1.2, 1.16, d * t > 0 ? '#E4E6E2' : '#23272C', 0.11); for (let i = 0; i < 5; i++) pic(12.4 - t * 0.66, 1.86 - i * 0.17, 0.9, 0.05, '#A9ADB0', 0.12);
    kit.box(x(w - 0.07), 2.16, z(12.4), 0.14, 0.26, 2.74, '#E9E7E0', { shade: false, bottom: true }); p.sign('Maps and Information', x(w - 0.145), 2.29, z(12.4), yaw, 2.1, 0.2, { bg: '#EDEAE2', fg: '#23262B', small: true, serif: true });
    pic(16.4, 1.55, 2.1, 1.3, '#8E9294'); pic(16.4, 1.55, 2.0, 1.2, t * s > 0 ? '#3C7F9C' : '#D2A23B', 0.04); pic(16.4, 1.2, 2.0, 0.3, '#EEEAE0', 0.05);
    name(x(w - 0.06), z(17.6), 2.72, yaw); pic(20.2, 1.35, 0.34, 1.1, '#B9BCBC', 0.14); pic(20.2, 1.78, 0.3, 0.2, '#2C6FB0', 0.15);
    bench(p, kit, x(w - 0.28), z(7.3), 2.4, s); bench(p, kit, x(w - 0.28), z(16.4), 2.4, s);
    p.bin(x(w - 1.35), z(19.4), '#2A2C2E');
    kit.cyl(x(8.6), 5.2, z(14.6), 0.26, 0.2, '#6F7476', { r2: 0.1, sides: 10 }); kit.box(x(8.6), 5.4, z(14.6), 0.03, Y - 5.3, 0.03, '#55585C', { shade: false, top: false });
    // the wide end: screens facing the stair, a cabinet, the way out
    for (const d of [-1.05, 0, 1.05]) { kit.box(x(11.6 + d), 1, z(NARROW - 0.06), 0.96, 1.6, 0.1, '#141619', { shade: false, bottom: true }); kit.box(x(11.6 + d), 1.07, z(NARROW - 0.07), 0.86, 1.46, 0.1, '#3F6178', { kind: 'light', shade: false }); }
    kit.box(x(XO - 0.06), 1, z(29), 0.12, 0.9, 0.8, '#B3332B', { shade: false, bottom: true });
    name(x(XO - 0.06), z(30.8), 2.5, yaw); name(x(XN - 0.06), z(46), 2.5, yaw); name(x(XN - 0.06), z(64), 2.5, yaw); direction(s, x(XN - 0.06), z(40), 2.5, yaw);
    p.hang('EXIT   10th St, Peachtree Pl', x(10), 3.3, z(26.6), 0, 2.4, 0.4, E, [], { bg: GREY });
    S.boards.push(...p.board(x(6.4), 3.4, z(21.5), 'ns', s, Y));
  }
  function name(x, z, y, yaw) { kit.box(x, y - 0.18, z, 0.1, 0.36, 2, ORANGE, { shade: false, bottom: true }); p.sign('Midtown N4', x + sin(yaw) * 0.065, y, z, yaw, 1.75, 0.3, { bg: ORANGE, serif: true }); }
  function direction(s, x, z, y, yaw) {
    kit.box(x, y - 0.3, z, 0.12, 0.5, 1.72, '#EDEAE2', { shade: false, bottom: true });
    p.sign(TO.ns[s], x + sin(yaw) * 0.075, y + 0.05, z, yaw, 1.7, 0.3, { bg: ORANGE, serif: true }); p.sign(s > 0 ? 'To Five Points ... Airport' : 'To Doraville or N. Springs', x + sin(yaw) * 0.075, y - 0.2, z, yaw, 1.7, 0.18, { bg: '#EDEAE2', fg: '#23262B', small: true, serif: true });
  }

  await fareHall({ p, kit, pause, planks, post, beam, c });
  await northHouse({ p, kit, pause, tiles });
}

const HZ0 = 65.4, HZ1 = 68.2, HZ2 = 68.5, HZ3 = 71.1;     // north house: passage to the lift, then the stair
// [from, to] without the gaps
function cut(a, b, gaps) { const r = []; let k = min(a, b); for (const [u, v] of gaps) { r.push([k, u]); k = v; } r.push([k, max(a, b)]); return r; }

// Black slab on the wall with two steel loops.
function bench(p, kit, x, z, w, s) {
  kit.box(x, 0.3, z, 0.52, 0.15, w, '#1E2022', { bottom: true }); kit.collider.box(x, z, 0.52, w, { y: 0, h: 0.45 });
  for (const d of [-0.28, 0.28]) { for (const e of [-0.16, 0.16]) kit.box(x + e, 0.45, z + d * w, 0.035, 0.2, 0.035, '#C4C6C5', { shade: false }); kit.box(x, 0.64, z + d * w, 0.355, 0.035, 0.035, '#C4C6C5', { shade: false, bottom: true }); }
}

// ------------------------------------------------------------------ the fare hall at street level
async function fareHall({ p, kit, pause, planks, post, beam, c }) {
  const box = kit.collider.box, H = 12.5, XH = 17, holes = [];
  const rect = (a, b, u, v) => [min(a, b), min(u, v), max(a, b), max(u, v)];
  for (const s of [-1, 1]) for (const t of [-1, 1]) holes.push(rect(s * (XW + 0.3), s * 12.99, C + t * 8.5, C + t * WELL), rect(s * 12.99, s * XO, C + t * TOP, C + t * WELL));
  p.deck(-XH, -14, XH, 30, G, { t: 0.45, color: FLOOR, kind: 'stone', under: null, rim: SMOOTH, holes });
  const hc = { ...c, bw: 0.14, r: 0.2 }, RX = 11, RA = C - 7.2, RB = C + 7.2;
  p.coffers(-XH, -14, XH, RA, H, { ...hc, nx: 22, nz: 10 }); p.coffers(-XH, RB, XH, 30, H, { ...hc, nx: 22, nz: 9 });
  for (const s of [-1, 1]) p.coffers(min(s * XH, s * RX), RA, max(s * XH, s * RX), RB, H, { ...hc, nx: 4, nz: 10 });
  // the roof light over the middle, seen through the grid
  p.coffers(-RX, RA, RX, RB, H, { ...hc, depth: 0.14, nx: 15, nz: 10, lamp: 99 }); p.flat(-RX, RA, RX, RB, H + 0.12, false, '#DDE4E6', 'light');
  for (const z of [RA - 0.3, RB + 0.3]) beam(-XH, XH, z, 0.5, H - 0.3, H + 0.1);
  await pause();
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const x = (v) => s * v, z = (u) => C + t * u, e = t > 0 ? 30 : -14, mid = [0, C], out = [s * 99, C], b = 0.02, sg = t > 0 ? 0 : PI;
    planks([x(XW), z(9.2)], [x(XW), e], mid, G, H + 0.3, { solid: false }); planks([x(XW), z(9.2)], [x(XW + 0.3), z(9.2)], mid, G, H + 0.3, { solid: false });
    box(x(XW + 0.15), (z(9.2) + e) / 2, 0.3, Math.abs(e - z(9.2)), { y: G - 0.5, h: 5.5, walk: false });
    // light well: the portal's beam and soffit, then four walls up to the glass
    planks([x(XW + 0.3 + b), z(9.2)], [x(XW + 0.3 + b), z(WELL)], out, Y, 14.2, { solid: false }); planks([x(XO - b), z(TOP)], [x(XO - b), z(WELL)], mid, G - 0.4, 14.2);
    planks([x(XW + 0.3), z(WELL - b)], [x(XO), z(WELL - b)], mid, Y, 14.2); planks([x(XW + 0.3), z(8.6)], [x(XO), z(8.6)], [0, z(99)], G + 2.35, 14.2, { solid: false }); planks([x(XW), z(8.58)], [x(XO), z(8.58)], mid, G + 3.3, H + 0.3, { solid: false });
    kit.box(x((XW + XO) / 2 + 0.15), G + 2.35, z(7.8), XO - XW, 0.95, 1.5, SMOOTH, { shade: false, bottom: true, ao: [0.95, 1] });
    p.quad([x(XW + 0.3), 14.1, z(8.6)], [x(XO), 14.1, z(8.6)], [x(XO), 14.1, z(WELL)], [x(XW + 0.3), 14.1, z(WELL)], 'down', '#8D8A80', 'window', undefined, [0, 0, 3, 0, 3, 4, 0, 4]);
    kit.ceiling(x(XW), z(7), x(XO), z(8.6), G + 2.35); kit.ceiling(x(XW), z(8.6), x(XO), z(WELL), 14);
    post(x(XW + 0.02), z(7.33), G, H, 0.66, true); kit.box(x(XW + 0.02), H - 0.85, z(7.33), 1.3, 0.85, 1.3, SMOOTH, { shade: false, bottom: true });
    p.parapet(x(XW + 0.15), z(7.6), x(XW + 0.15), z(9.25), G, 1.1, 0.3, SMOOTH);
    for (let u = 7.75; u < 9.2; u += 0.16) kit.box(x(XW + 0.15), G + 1.1, z(u), 0.025, 1.25, 0.025, '#8C8F8E', { shade: false, top: false });
    box(x(XW + 0.15), z(8.4), 0.1, 1.6, { y: G + 1, h: 1.4, walk: false });
    kit.box(x(12.9), G + 2.44, z(7.02), 2.44, 0.76, 0.1, '#EDEAE2', { shade: false, bottom: true });
    p.sign(TO.ns[s], x(12.9), G + 2.96, z(6.95), sg, 2.44, 0.4306, { bg: ORANGE, serif: true }); p.sign(s > 0 ? 'To Five Points ... Airport' : 'To Doraville or N. Springs', x(12.9), G + 2.59, z(6.95), sg, 2.44, 0.2584, { bg: '#EDEAE2', fg: '#23262B', small: true, serif: true });
    // beside the portal a staff door, at the end a window on the street
    planks([x(XO), z(TOP)], [x(XH), z(TOP)], mid, G, H + 0.3); kit.box(x(15.75), G, z(TOP - 0.03), 1.05, 2.2, 0.06, '#131416', { shade: false }); kit.box(x(15.75), G + 1.25, z(TOP - 0.04), 1.05, 0.22, 0.06, '#9EA1A1', { shade: false });
    await pause();
  }
  for (const s of [-1, 1]) { planks([s * XH, C - TOP], [s * XH, C + TOP], [0, C], G, H + 0.3); kit.window(s * (XH - 0.04), C - 6.4, s * (XH - 0.04), C + 6.4, { y: G + 0.15, h: 3.2, pane: 1.6, face: [-s, 0] }); kit.railing(s * (XH - 0.35), C - 6.9, s * (XH - 0.35), C + 6.9, { y: G, color: '#8C8F8E' }); }
  // dark glass to the street, and in it the portal of brushed steel round the doors
  for (const [z, f, q] of [[30, -1, hall[0]], [-14, 1, hall[1]]]) {
    planks([-XW, z], [XW, z], [0, C], G, H + 0.3); beam(-XW, XW, z + f * 0.2, 0.4, G + 3.5, G + 4.3);
    for (const [a, b] of [[-XW + 0.1, q.x - 2.7], [q.x + 2.7, XW - 0.1]]) kit.window(a, z + f * 0.05, b, z + f * 0.05, { y: G + 0.2, h: 3.2, pane: 1.5, face: [0, f], frame: DARK });
    for (const s of [-1, 1]) kit.box(q.x + s * 2.2, G, z + f * 0.2, 0.9, 2.72, 0.4, '#B4B2AC', { solid: true, walk: false }); kit.box(q.x, G + 2.72, z + f * 0.03, 5.3, 0.78, 0.06, '#B4B2AC', { shade: false, bottom: true });
    // fare line: gates in the middle, a steel fence out to the columns of the two portals
    const g = C - f * 7.35, half = p.gates(0, g, 6, R, G, { wide: 1.5 }) || 5; p.fence(-XW + 0.35, g, -half, g, G, { h: 2.2 }); p.fence(half, g, XW - 0.35, g, G, { h: 2.2, door: 1.6 });
    p.hang('All Trains', 0, G + 3.1, g - f * 1.2, 0, 2.2, 0.36, H, [], { bg: ORANGE });
    p.hang(`EXIT   ${f < 0 ? '10th Street' : 'Peachtree Place'}`, 0, G + 3.1, g + f * 3, 0, 1.9, 0.4, H, [], { bg: GREY });
    p.tickets(f * -(XW - 0.32), z + f * 5.2, f < 0 ? L : R, G); p.bin(f * (XW - 1.4), z + f * 2.4, '#2A2C2E');
    for (const d of [4.4, 5.6]) { kit.box(f * (XW - 0.36), G, z + f * d, 0.62, 1.75, 1.05, '#77797A', { solid: true, walk: false }); kit.box(f * (XW - 0.7), G + 0.9, z + f * d, 0.06, 0.7, 0.9, '#D9A62A', { shade: false }); }
    await pause();
  }
  // the lifts, mapped in the middle of both end walls
  for (const s of [-1, 1]) { kit.box(s * 16.2, G, C, 1.6, H - G, 2.3, CON, { solid: true, walk: false, top: false }); p.lift(s * 15.4, C, s > 0 ? L : R, G); }
  // the map on its concrete pier in the middle
  kit.box(0, G, C, 2.6, 2.5, 0.5, SMOOTH, { solid: true, walk: false });
  for (const s of [-1, 1]) { kit.box(0, G + 0.75, C + s * 0.27, 2.3, 1.3, 0.06, '#DEDFDA', { shade: false, bottom: true }); for (const [a, b, k, w, h] of [[-0.5, 1.4, '#CE242B', 0.05, 1.1], [-0.4, 1.35, '#D4A723', 0.05, 1], [-0.45, 1.35, '#0075B2', 1, 0.05], [0.7, 1.4, '#2B3238', 0.55, 1.1]]) kit.box(a * -s, G + b - h / 2, C + s * 0.31, w, h, 0.02, k, { shade: false }); p.sign('Maps and Information', 0, G + 2.25, C + s * 0.26, s > 0 ? PI : 0, 2.3, 0.219, { bg: '#EDEAE2', fg: '#23262B', small: true, serif: true }); }
}

// ------------------------------------------------------------------ the house north of 10th St: gates, a lift, a stair back down to the platform
// Its box and its door are mapped; how the stair lies inside is an estimate.
async function northHouse({ p, kit, pause, tiles }) {
  const X0 = 9.7, X1 = 25.9, Z0 = 62.2, Z1 = 71.6, H = G + 3.6, stone = '#B8AC95', o = { color: '#A8A091', kind: 'stone' };
  p.flat(XO, HZ0 - 0.2, 24.2, HZ3 + 0.2, 0, true, FLOOR, 'stone'); kit.collider.floor(XO, HZ0 - 0.2, 24.2, HZ3 + 0.2, 0, 1);
  // passage to the lift, and the stair beside it
  const far = [XN - 99, HZ1]; kit.ceiling(XN, HZ0, 17.4, HZ1, 2.7); p.flat(XN, HZ0, 17.4, HZ1, 2.7, false, '#A29A88');
  tiles([XN, HZ0], [17.4, HZ0], [9, 99], 0, 2.9); tiles([9.3, HZ1], [17.4, HZ1], [9, 0], 0, 2.9, { solid: false }); tiles([17.4, HZ0], [17.4, HZ1], far, 0, 2.9);
  const under = G - 0.45;                                          // the house's floor begins
  tiles([9.3, HZ1], [9.3, HZ2], far, 0, under, { solid: false }); tiles([9.3, HZ2], [24.2, HZ2], [9, 99], 0, under, { solid: false }); tiles([XN, HZ2], [9.3, HZ2], [9, 99], 2.9, under, { solid: false }); tiles([XN, HZ3], [24.2, HZ3], [9, 0], 0, under);
  tiles([XN + 0.04, HZ1], [XN + 0.04, HZ3], [99, 70], 2.9, under, { solid: false }); p.flat(XN, HZ1, 9.3, HZ2, 2.9, false, '#A29A88');
  kit.collider.box((9.3 + 24.2) / 2, (HZ1 + HZ2) / 2, 14.9, HZ2 - HZ1, { y: -0.3, h: 7.9, walk: false });
  p.lift(17.4, 66.8, L, 0); for (const z of [HZ0 - 0.15, HZ3 + 0.15]) kit.box(XN - 0.05, 0, z, 0.14, 3, 0.36, '#B9BBBA', { shade: false }); kit.box(XN - 0.05, 2.86, (HZ0 + HZ3) / 2, 0.14, 0.2, HZ3 - HZ0, '#B9BBBA', { shade: false, bottom: true });
  p.flight(9.2, (HZ2 + HZ3) / 2, 0, G, R, { len: 15, w: HZ3 - HZ2 - 0.04, color: '#8E887C', riser: '#78736A' });
  p.soffit(XN, HZ1, 15.9, HZ3, G - 0.45, '#8D8778');
  await pause();
  p.deck(X0, Z0, X1, Z1, G, { t: 0.45, ...o, under: null, rim: stone, holes: [[15.9, HZ2, 24.2, HZ3]] }); p.guard(15.9, HZ2, 24.2, HZ3, G, 'x1', { h: 1.1 });
  kit.ceiling(15.9, HZ2, 24.2, HZ3, H);
  p.wall(X0, Z1, X0, Z0, G, H, stone, 'stone'); p.wall(X1, Z0, X1, Z1, G, H, stone, 'stone'); p.wall(X0, Z0, X1, Z0, G, H, stone, 'stone'); p.wall(X1, Z1, X0, Z1, G, H, stone, 'stone');
  for (const [z, f] of [[Z0 + 0.04, 1], [Z1 - 0.04, -1]]) for (const x of [12, 15.6, 20, 23.6]) kit.window(x - 1.2, z, x + 1.2, z, { y: G + 0.5, h: 2.5, pane: 0.6, rows: 2, face: [0, f] });
  p.soffit(X0, Z0, X1, Z1, H, '#B7AF9F'); for (const x of [12, 15.6, 22]) for (const z of [64, 69.6]) p.disc(x, H - 0.03, z, 0.22, '#FFF3DC');
  const half = p.gates(15.2, 66.9, 4, 0, G, { wide: 1.4 }) || 3; p.fence(15.2, Z0 + 0.1, 15.2, 66.9 - half, G, { h: 2.2 }); p.fence(15.2, 66.9 + half, 15.2, Z1 - 0.1, G, { h: 2.2 });
  kit.box(18.2, G, 66.9, 2.2, H - G, 2.4, '#C9BD9F', { solid: true, walk: false, top: false, bottom: false }); p.lift(17.1, 66.9, L, G);
  kit.box(14.2, G + 2.6, 66.9, 0.1, 0.4, 2.1, ORANGE, { shade: false, bottom: true }); for (const s of [-0.8, 0.8]) kit.box(14.2, G + 3, 66.9 + s, 0.04, 0.6, 0.04, '#7E8184', { shade: false, top: false });
  p.sign('Southbound', 14.14, G + 2.8, 66.9, L, 1.927, 0.34, { bg: ORANGE, serif: true }); p.tickets(11.6, Z0 + 0.34, PI, G, 2);
  // the platform's side: the sign at the passage, and across the tracks the shutter of the northbound house (closed)
  p.hang('EXIT   10th St, north side', 6.6, 3.3, HZ0 - 1.2, 0, 2.4, 0.4, E, [], { bg: GREY });
  kit.box(-XN + 0.04, 0, 66.8, 0.1, 2.7, 2.8, '#83878A', { shade: false }); for (let y = 0.12; y < 2.7; y += 0.14) kit.box(-XN + 0.1, y, 66.8, 0.02, 0.03, 2.7, '#5F6366', { shade: false });
}

// ------------------------------------------------------------------ reliefs of painted metal
// Our own compositions in the character of the real ones: flat shapes of strong plain colours standing off the concrete, maroon
// fields at the ends. at(a, b, d): a metres from the recess outward (0 .. 11), b up (0 .. 3.3), d off the wall.
function relief(p, at, n) {
  const Yl = '#F2B91D', Rd = '#CF3325', Or = '#E2662B', Bl = '#2C76BE', Nv = '#22407A', Gr = '#2F8F5B', Mr = '#6F231F', Wh = '#D8D4C8', Bk = '#25262A';
  const poly = (L, Rr, d, k, d0 = 0.05) => p.strip(at, L, Rr, d0, d, k);
  const bar = (x0, y0, x1, y1, w, k, d = 0.2) => { w *= 1.25; const l = Math.hypot(x1 - x0, y1 - y0), a = -(y1 - y0) / l * w / 2, b = (x1 - x0) / l * w / 2; poly([[x0 + a, y0 + b], [x1 + a, y1 + b]], [[x0 - a, y0 - b], [x1 - a, y1 - b]], d, k); };
  const arc = (x, y, r, w, a, b, k, d = 0.18, m = 9) => poly(arcPts(x, y, r, a, b, m), arcPts(x, y, r - w * 1.25, a, b, m), d, k);
  const disc = (x, y, r, k, d = 0.16, d0) => poly(arcPts(x, y, r, PI / 2, PI * 1.5, 6), arcPts(x, y, r, PI / 2, -PI / 2, 6), d, k, d0);
  const field = (a, b, c, d) => p.strip(at, [[a, b], [c, b]], [[a, d], [c, d]], 0, 0.02, Mr);
  const teeth = (x0, y0, x1, y1, m, h, k) => { for (let i = 0; i < m; i++) { const X = x0 + (x1 - x0) * (i + 0.5) / m, Q = y0 + (y1 - y0) * (i + 0.5) / m, l = Math.hypot(x1 - x0, y1 - y0), e = l / m * 0.42, a = (x1 - x0) / l, b = (y1 - y0) / l; poly([[X - a * e, Q - b * e], [X - b * h, Q + a * h]], [[X + a * e, Q + b * e], [X - b * h, Q + a * h]], 0.14, k); } };
  if (n === 0) {                                                        // southbound, north: a yellow machine
    field(0, 0, 1.6, 3.3); field(9.6, 0, 11, 3.3); field(1.6, 0, 9.6, 0.35);
    bar(0.75, 0.5, 0.75, 2.9, 0.42, Bl); bar(0.55, 0.62, 2, 0.62, 0.3, Nv, 0.26);
    arc(3.4, 2.5, 1.9, 0.4, PI * 1.08, PI * 1.72, Yl, 0.26); bar(2.4, 0.5, 3.7, 2.9, 0.36, Yl, 0.2); bar(3.7, 2.9, 5, 1.3, 0.36, Yl, 0.3); teeth(3.95, 2.35, 4.8, 1.3, 6, -0.22, '#B98511');
    arc(5.4, 0.55, 0.62, 0.26, 0, PI, Yl); disc(5.4, 0.45, 0.2, Yl); bar(5.3, 2, 8, 2.55, 0.3, Yl, 0.28); bar(6.3, 2.95, 7.1, 2.1, 0.26, Yl, 0.2); arc(8.1, 3.4, 1.1, 0.36, PI * 1.2, PI * 1.85, Bl, 0.24); disc(7, 0.75, 0.42, Yl, 0.24); bar(7.8, 0.4, 8.8, 0.62, 0.24, Or);
    for (let i = 0; i < 4; i++) bar(8.6 + i * 0.16, 3, 9.5 + i * 0.16, 0.45, 0.13, [Yl, Mr, Bk, Yl][i], 0.22 + (i % 2) * 0.05); arc(10.35, 2.05, 0.72, 0.4, -PI / 2, PI / 2, Rd, 0.22); bar(10.4, 2.9, 10.4, 3.2, 0.3, Yl); disc(2, 2.75, 0.2, Rd);
  } else if (n === 1) {                                                 // southbound, south: blue, red and yellow pieces
    field(9.2, 0, 11, 3.3); field(0, 0, 9.2, 0.3); field(3.6, 0.3, 5.1, 2.9);
    arc(9.3, 1.75, 1.05, 0.62, PI * 0.95, PI * 1.95, Bl, 0.28, 11); disc(10.4, 2.55, 0.34, '#777B80'); bar(8.2, 3.1, 7.2, 1.9, 0.34, Bl, 0.24); bar(7.2, 1.9, 8, 1.35, 0.3, Wh, 0.24); bar(8.9, 3, 8.1, 2.2, 0.3, Nv, 0.3);
    bar(6.9, 2.9, 6.3, 0.95, 0.3, Rd, 0.22); disc(6.15, 2.6, 0.34, Or, 0.26); arc(5.5, 1.7, 1.05, 0.2, -PI * 0.42, PI * 0.5, Yl, 0.24, 11); disc(6, 1.2, 0.19, Yl); bar(8.6, 0.55, 6.7, 0.35, 0.24, Nv, 0.2); bar(6.7, 0.35, 6, 0.5, 0.24, Yl, 0.2);
    bar(4.9, 0.75, 3.2, 0.42, 0.26, Yl, 0.26); bar(4.1, 0.6, 3.7, 0.52, 0.3, Bl, 0.3); bar(4.6, 2.8, 3.3, 1.75, 0.34, Bl, 0.22); bar(3.3, 1.75, 3.1, 1.1, 0.26, Rd, 0.22); arc(4.3, 1.7, 0.42, 0.24, 0.4, 3.4, Rd, 0.3);
    for (let i = 0; i < 4; i++) bar(1.3 + i * 0.22, 2.95 - i * 0.12, 0.7 + i * 0.22, 0.7, 0.15, [Or, Nv, Yl, Bl][i], 0.2 + (i % 2) * 0.06); bar(0.4, 0.62, 1.9, 0.62, 0.3, Bl, 0.28); disc(2.3, 2.75, 0.36, Bk);
  } else if (n === 2) {                                                 // northbound, north: a wheel with blades, long bars, short dashes
    field(0, 0, 11, 0.3); field(0, 0.3, 1.3, 2.1); field(9.9, 0.3, 11, 3.3);
    const X = 4.7, Z = 1.75; for (let i = 0; i < 7; i++) { const a = i * PI * 2 / 7 + 0.3; bar(X + cos(a) * 0.6, Z + sin(a) * 0.6, X + cos(a + 0.35) * 1.3, Z + sin(a + 0.35) * 1.3, 0.26, [Rd, Yl, Gr][i % 3], 0.16); }
    disc(X, Z, 0.75, Yl, 0.24); disc(X, Z, 0.5, Wh, 0.3, 0.24); for (let i = 0; i < 5; i++) { const a = i * PI * 2 / 5; bar(X + cos(a) * 0.12, Z + sin(a) * 0.12, X + cos(a) * 0.42, Z + sin(a) * 0.42, 0.14, Rd, 0.34); } disc(X, Z, 0.18, Gr, 0.4, 0.3);
    bar(0.5, 2.6, 3, 3, 0.3, Gr, 0.22); bar(0.6, 0.7, 2.6, 1.2, 0.34, Yl, 0.24); bar(0.6, 0.75, 0.9, 1.9, 0.3, Rd, 0.2);
    for (let i = 0; i < 4; i++) bar(6.5 + i * 0.85, 0.75 + i * 0.5, 7.1 + i * 0.85, 1.1 + i * 0.5, 0.22, [Yl, Rd, Gr, Yl][i], 0.16 + 0.04 * (i % 2));
    bar(7.8, 0.6, 10.5, 0.9, 0.36, Rd, 0.24); bar(10.4, 1, 10.1, 2.7, 0.3, Yl, 0.2); arc(6.9, 2.6, 0.62, 0.24, -0.4, PI * 0.9, Gr, 0.2);
  } else {                                                              // northbound, south: two suns among loose blocks
    field(0, 0, 2.2, 3.3); field(2.2, 0, 11, 0.3); field(9.7, 0.3, 11, 1.8);
    for (const [x, y, r, k, q] of [[3.6, 2.1, 0.85, Yl, Rd], [8.6, 1.2, 0.55, Or, Yl]]) { disc(x, y, r, k, 0.26); disc(x, y, r * 0.55, q, 0.32, 0.26); disc(x, y, r * 0.25, Bk, 0.38, 0.32); for (let i = 0; i < 9; i++) { const a = i * PI * 2 / 9; bar(x + cos(a) * r, y + sin(a) * r, x + cos(a) * r * 1.22, y + sin(a) * r * 1.22, 0.15, k, 0.2); } }
    bar(0.5, 0.6, 1.4, 2.8, 0.3, Gr, 0.24); bar(1.2, 0.5, 2.1, 1.7, 0.26, Bl, 0.2); bar(5, 0.6, 7.4, 1, 0.3, Gr, 0.26); bar(5.2, 1.3, 6.2, 2.9, 0.34, Bl, 0.22); bar(6.2, 2.9, 7.2, 2, 0.3, Yl, 0.28); arc(7.6, 2.6, 0.7, 0.3, PI, PI * 2, Rd, 0.24); bar(6, 1.55, 7, 1.45, 0.24, Rd, 0.32);
    arc(9.7, 2.6, 0.62, 0.26, 0, PI * 1.3, Bl, 0.24); bar(9.9, 0.6, 10.7, 1.5, 0.28, Yl, 0.24); bar(9.4, 0.5, 10.2, 0.5, 0.24, Nv); disc(5.1, 2.75, 0.22, Or); bar(2.2, 0.55, 4.4, 0.5, 0.22, Yl, 0.2);
  }
}
