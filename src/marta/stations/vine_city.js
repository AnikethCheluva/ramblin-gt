// Vine City: an island between two rows of tan brick columns, a line of light boxes whose steel runs through the rainbow, raw
// concrete behind the trains (films of 2024 to 2026; the blue and purple panels of older photographs are gone) and, past the house,
// an open cut to the west. -z = west, +x = north.
// In the middle row from west to east: escalator, stair, lift, a plant room, second escalator; order and spacing (bays of 12 m)
// are counted from a walk filmed in 2024, the house from OpenStreetMap; heights and the plan of the house are estimates.
import { END, BED } from '../parts.js';
import { PI, L, R, sin, cos, min, max, arcPts, rng } from './common.js';

const G = 10.1, H = G + 4.9, W = 8.95, T = 4.35, CUT = -33.6, RUN = 17;   // floor and roof of the house; track walls; slab over the tracks; where the cut opens; length of a flight
const BRICK = '#A98049', PAVE = '#A2896A', STONE = '#868886', CONC = '#837E71', DARK = '#38352F', STEEL = '#A3A8AB', GREY = '#3E464D', WHITE = '#DCDAD2';
const WEST = -20, STAIR = -0.6, LIFT = 28, EAST = 64;      // feet of the flights, front of the lift

// Where you stand after coming in from the street, in the order of doors.js; yaw = the way you face. The door is in the
// wall 2.3 m behind that point.
export const hall = [{ x: 7.6, y: G, z: 8, yaw: L }, { x: 5.8, y: G, z: 57.4, yaw: 0 }];

// Steel of the light boxes along the platform: [z from, outside, edge].
const HUE = [[-99, '#561815', '#BE4A2A'], [-21, '#7A5A22', '#D9A437'], [-9, '#274A6B', '#4C86B8'], [13, '#2C5638', '#6DAA62'], [34, '#8A6420', '#E0A83A'], [57, '#561815', '#BE4A2A']];

export default async function build({ p, kit, pause, ...S }) {
  const solid = kit.collider.box, dark = { shade: false, top: false }, brick = (ax, az, bx, bz, y0, y1, o) => p.wall(ax, az, bx, bz, y0, y1, BRICK, 'brick', { solid: false, ...o });
  // ------------------------------------------------------------------ tracks and platform
  for (const s of [-1, 1]) p.tracks(s < 0 ? -W : 4.7, s < 0 ? -4.7 : W, [s * 6.64], { third: s });
  p.platform(-4.98, 4.98, [-4.98, 4.98], { color: PAVE, kind: 'paver', warn: '#E9BC22', pale: '#9B9A93' });
  for (const s of [-1, 1]) for (const x of [2.25, 1.14]) p.flat(s * x - 0.15, -END, s * x + 0.15, END, 0.012, true, STONE, 'stone');
  const cols = []; for (let z = WEST - 60; z < END; z += 12) cols.push(z);
  for (const z of cols) for (const s of [-1, 1]) p.flat(min(s * 1.29, s * 3.91), z - 0.15, max(s * 1.29, s * 3.91), z + 0.15, 0.014, true, STONE, 'stone');
  for (const z of [...cols, STAIR]) for (const s of [-1, 1]) {
    kit.box(s * 1.5, 0.14, z, 0.74, 3, 0.86, BRICK, { kind: 'brick', shade: false, top: false, bottom: true }); kit.box(s * 1.5, 0, z, 0.62, 0.14, 0.74, '#2A2B2C', { top: false }); kit.box(s * 1.5, 3.12, z, 0.6, 0.1, 0.7, '#25272A', dark);
    solid(s * 1.5, z, 0.74, 0.86, { y: -0.3, h: 3.6, walk: false });
  }
  await pause();

  // ------------------------------------------------------------------ track walls: concrete with upright steel ribs and a name band
  for (const s of [-1, 1]) {
    const x = s * W, yaw = s > 0 ? L : R, in_ = (d) => s * (W - d), wall = (a, b, y1, c) => p.wall(x, s > 0 ? a : b, x, s > 0 ? b : a, BED, y1, c, undefined, { ao: [0.62, 1] });
    for (let z = CUT; z < END - 0.1; z += 3.05) { wall(z, min(END, z + 3.05), T, [CONC, '#8A8578', '#7C776A'][Math.abs(Math.round(z * 7)) % 3]); kit.box(in_(0.008), BED, z, 0.03, T - BED, 0.035, '#4F4B43', { ...dark, bottom: false }); }
    for (let z = CUT + 0.9; z < END; z += 1.83) if (s < 0 || (z > -9 && z < 31)) for (const d of [-0.11, 0.11]) kit.box(in_(0.06), BED, z + d, 0.12, T - BED, 0.06, '#40342A', { ...dark, bottom: false, ao: [0.7, 1] });
    // the bracing of the north wall beside the stair and the lift
    if (s > 0) for (let z = 1; z < 24; z += 5.49) p.quad([in_(0.14), 0.2, z], [in_(0.14), 0.2, z + 0.16], [in_(0.14), 4.1, z + 2.9], [in_(0.14), 4.1, z + 2.74], [0, 2, z], '#40342A');
    kit.box(in_(0.13), 1.86, (CUT + END) / 2, 0.06, 0.2, END - CUT, GREY, { shade: false, bottom: true });
    for (let z = -30; z < END; z += 6.1) p.sign('Vine City', in_(0.17), 1.96, z, yaw, 0.9, 0.17, { bg: GREY, small: true });
    // the cut: lower concrete, ivy on the bank, the sky
    wall(-END, CUT, 3.2, '#8A8678'); const sky = (a, b, c, d) => p.quad(a, b, c, d, [0, 3, -60], '#8D8A80', 'window', undefined, [0.3, 0.2, 0.7, 0.2, 0.7, 0.8, 0.3, 0.8]);
    p.quad([x, 3.2, -END], [x, 3.2, CUT], [s * 13.5, 8.6, CUT], [s * 13.5, 8.6, -END], [0, 6, -60], '#2C4423', 'carpet');
    const rnd = rng(s * 50 + 977), green = () => ['#35532A', '#456B34', '#2B4523', '#557A3E'][Math.floor(rnd() * 4)];
    for (let k = 0, n = 0; k < 5; k++) for (let z = -END + rnd(); z < CUT - 0.6; z += 0.9 + 0.8 * rnd()) {   // clumps up the bank, each a little proud of the ones round it
      const v = min(0.96, 0.08 + 0.2 * k + 0.12 * rnd()), r = 0.75 + 0.5 * rnd(), d = 0.04 + (n++ * 0.618 % 1) * 0.22, c = green(), a0 = rnd() * 6, at = (a, f) => [s * (W + 4.55 * v + (cos(a) * r * f) * 0.645 - 0.765 * d), 3.2 + 5.4 * v + cos(a) * r * f * 0.765 + 0.645 * d, min(CUT - 0.02, max(-END, z + sin(a) * r * f))];
      const q = Array.from({ length: 8 }, (_, i) => at(a0 + i * PI / 4, i % 2 ? 0.72 + 0.15 * rnd() : 1)); for (const [a, b, e, f] of [[0, 1, 2, 3], [0, 3, 4, 7], [4, 5, 6, 7]]) p.quad(q[a], q[b], q[e], q[f], [0, 12, z], c, 'carpet');
    }
    for (let z = -END; z < CUT - 1; z += 0.35 + 0.75 * rnd() * rnd()) {    // and shoots of uneven length over the edge of the wall, bare concrete between them
      const w = 0.3 + 0.45 * rnd(), l = 0.15 + 1.25 * rnd() ** 2, d = 0.03 + 0.05 * rnd(), c = green(), m = z + w * (0.3 + 0.4 * rnd()), X = in_(d);
      p.quad([X, 3.5, z], [X, 3.5, z + w], [X, 3.25 - l * 0.55, z + w * 0.95], [X, 3.25 - l * 0.5, z + w * 0.06], [0, 3, z], c, 'carpet'); p.quad([X, 3.25 - l * 0.5, z + w * 0.06], [X, 3.25 - l * 0.55, z + w * 0.95], [X, 3.2 - l, m + 0.07], [X, 3.2 - l, m - 0.05], [0, 3, z], c, 'carpet');
    }
    sky([s * 13.5, 8.6, -END], [s * 13.5, 8.6, CUT], [s * 13.5, 13, CUT], [s * 13.5, 13, -END]);
    p.quad([s * 5.3, T, CUT], [s * 13.5, T, CUT], [s * 13.5, 13, CUT], [s * 5.3, 13, CUT], [0, 6, -60], CONC); p.quad([s * 5.3, 4.2, -END], [s * 13.5, 4.2, -END], [s * 13.5, 13, -END], [s * 5.3, 13, -END], [0, 6, -60], '#3F5B33');
    for (const [z, y] of [[CUT, T], [-END, 4.2]]) p.quad([s * (W - 0.05), 3, z], [s * 13.5, 3, z], [s * 13.5, y, z], [s * (W - 0.05), y, z], [0, 6, -60], z === CUT ? CONC : '#3F5B33');   // beside the tunnels' mouths
    kit.box(s * 5.3, 3.75, (CUT - END) / 2, 0.24, 1, CUT + END, CONC, { shade: false, bottom: true });
  }
  p.quad([-13.5, 13, -END], [13.5, 13, -END], [13.5, 13, CUT], [-13.5, 13, CUT], 'down', '#8D8A80', 'window', undefined, [0.3, 0.7, 0.7, 0.7, 0.7, 0.8, 0.3, 0.8]);
  p.endWall(-1, -W, W, [-6.64, 6.64], 4.2, '#8A8678'); p.endWall(1, -W, W, [-6.64, 6.64], T + 0.3, CONC);
  await pause();

  // ------------------------------------------------------------------ ceiling: beams over the columns, close ribs over the tracks
  p.soffit(-1.14, -END, 1.14, END, 4.7, '#3D3933', undefined, [[-1.14, WEST, 1.14, WEST + 12], [-1.14, STAIR, 1.14, STAIR + 8.2], [-1.14, EAST - 12, 1.14, EAST]]);
  for (const s of [-1, 1]) {
    for (const [a, b, e] of [[-END, CUT, 5.2], [CUT, END, W]]) {
      p.soffit(min(s * 1.86, s * e), a, max(s * 1.86, s * e), b, T, DARK);
      for (let z = a + 0.75; z < b; z += 1.5) kit.box(s * (1.86 + e) / 2, 3.86, z, e - 1.86, T - 3.86, 0.2, '#5F5A50', { ...dark, bottom: true, ao: [0.92, 0.6] });
    }
    kit.box(s * 1.5, 3.2, 0, 0.72, 1.55, 2 * END, '#706A5E', { ...dark, bottom: true, ao: [1, 0.8] });
    kit.ceiling(min(s * 1.14, s * 1.86), -END, max(s * 1.14, s * 1.86), END, 3.2);
    for (const [d, y, w] of [[0.08, 3.42, 0.09], [0.2, 3.5, 0.07], [0.07, 3.6, 0.06]]) kit.box(s * (1.86 + d), y, 0, w, w, 2 * END, '#5C5A54', { ...dark, bottom: true });
    for (let z = -87; z < END; z += 6) { kit.cyl(s * 3.5, 3.62, z, 0.27, 0.26, '#2B2D2F', { open: true, shade: false }); p.disc(s * 3.5, 3.63, z, 0.26, '#FFFDF4'); }
  }
  await pause();
  const inShaft = (z) => (z > WEST && z < WEST + 13) || (z > STAIR - 1 && z < STAIR + 8.8) || (z > EAST - 13 && z < EAST) || (z > LIFT && z < LIFT + 5);
  for (let z = -90; z < END; z += 3) if (!inShaft(z)) lightBox(z, 3.85, 0.85);
  function lightBox(z, y, h) {
    const [, out, edge] = HUE.findLast((q) => z > q[0]), a = 0.86, b = 0.58, i = 0.05;
    kit.box(0, y, z, 2 * a, h, 2 * b, out, { ...dark, bottom: false, ao: [1, 0.8] });
    for (const s of [-1, 1]) {
      p.flat(min(s * a, s * (a - i)), z - b, max(s * a, s * (a - i)), z + b, y, false, edge); p.flat(-a, min(z + s * b, z + s * (b - i)), a, max(z + s * b, z + s * (b - i)), y, false, edge);
      const u = s * (a - i), v = z + s * (b - i); p.quad([u, y, z - b], [u, y, z + b], [u, y + 0.22, z + b], [u, y + 0.22, z - b], [0, y, z], edge); p.quad([-a, y, v], [a, y, v], [a, y + 0.22, v], [-a, y + 0.22, v], [0, y, z], edge);
    }
    p.flat(-a, z - b, a, z + b, y + 0.2, false, '#FFF7E2', 'light');
  }
  await pause();

  // ------------------------------------------------------------------ the three flights, each in a brick shaft up to the house
  // foot at zf, going up toward z * d; the brick begins `from` metres up the flight and closes the space below it `to` metres on.
  function shaft(zf, d, from, to, escalator) {
    const z = (u) => zf + d * u, xi = 1.12, xo = 1.66, k = G / RUN, roof = (u) => max(4.7, min(u * k + 3.1, G - 0.5)), U = 11.1, yaw = d > 0 ? PI : 0;
    if (escalator) {
      p.escalator(0, zf, 0, G, yaw, { len: RUN, base: null });
      for (const s of [-1, 1]) { p.quad([s * 0.975, 0, z(0.5)], [s * 0.975, 0, z(from)], [s * 0.975, from * k - 0.3, z(from)], [s * 0.975, 0.05, z(0.5)], [s * 99, 1, z(1)], '#85898A'); solid(s * 0.83, z(from / 2 + 0.5), 0.3, from - 1, { y: -0.3, h: 2, walk: false });
        solid(s * 1.27, z(from / 2), 1.18, from + 2, { y: 2.8, h: 3.7, walk: false }); }   // up to the beam: nobody jumps from the steps over the side onto the track
    } else p.flight(0, zf, 0, G, yaw, { len: RUN, w: 2.2, color: '#CBC3B2', riser: '#A69E8E', tube: '#A77C47' });
    for (const s of [-1, 1]) {
      const pts = [from, (4.7 - 3.1) / k, to, U, RUN].sort((a, b) => a - b);                     // inner faces; over the platform's ceiling only, where the space below is open or closed off
      for (let i = 0; i + 1 < pts.length; i++) { const [u, v] = [pts[i], pts[i + 1]], y = u >= to || u < from ? 4.65 : 0, top = (w) => (u >= U ? G - 0.45 : roof(w)); if (v - u > 0.01) p.quad([s * xi, y, z(u)], [s * xi, y, z(v)], [s * xi, top(v), z(v)], [s * xi, top(u), z(u)], [0, 2, z(u)], BRICK, 'brick'); }
      p.quad([s * xo, 0, z(from)], [s * xo, 0, z(to)], [s * xo, 3.3, z(to)], [s * xo, 3.3, z(from)], [s * 99, 1, z(from)], BRICK, 'brick'); p.quad([s * xi, 0, z(from)], [s * xo, 0, z(from)], [s * xo, 3.3, z(from)], [s * xi, 3.3, z(from)], [0, 1, z(-99)], BRICK, 'brick');
      const [m, t] = escalator ? [1.17, 0.98] : [1.39, 0.54];    // in to the balustrade: no slot a running jump could end in
      solid(s * m, z((from + to) / 2), t, to - from, { y: -0.3, h: 5, walk: false }); solid(s * m, z((from + RUN) / 2), t, RUN - from, { y: 4.7, h: G - 3.6, walk: false });
      kit.box(s * (xo + 0.012), 0, z((from + to) / 2), 0.03, 0.14, to - from, '#2A2B2C', { shade: false });
      p.parapet(s * 1.39, z(U), s * 1.39, z(RUN - 0.4), G, 1.15, 0.54, BRICK, 'brick');
    }
    p.quad([-xo, 0, z(to)], [xo, 0, z(to)], [xo, 4.75, z(to)], [-xo, 4.75, z(to)], [0, 2, z(99)], BRICK, 'brick'); solid(0, z(to - 0.25), 3.3, 0.5, { y: -0.3, h: 5, walk: false });
    p.parapet(-1.66, z(U - 0.2), 1.66, z(U - 0.2), G, 1.15, 0.4, BRICK, 'brick'); solid(0, z(U - 0.2), 3.3, 0.4, { y: G - 0.4, h: 1.55, walk: false });
    const q = (4.7 - 3.1) / k; p.quad([-xi, 4.7, z(q)], [xi, 4.7, z(q)], [xi, roof(U), z(U)], [-xi, roof(U), z(U)], 'down', '#4A453D'); p.flat(-xi, min(z(0), z(q)), xi, max(z(0), z(q)), 4.7, false, '#3D3933');
    for (let u = 0; u < U; u += U / 12) kit.ceiling(-xi, min(z(u), z(u + U / 12)), xi, max(z(u), z(u + U / 12)), roof(u));
    for (let u = q + 1; u < U; u += 2) lightBox(z(u), roof(u) - 0.5, 0.75);
    kit.collider.floor(-xi, min(z(to), z(RUN)), xi, max(z(to), z(RUN)), 4.9, 0.3);
  }
  shaft(WEST, 1, 6, 12, true); await pause(); shaft(STAIR, 1, 0, 8.2, false); await pause(); shaft(EAST, -1, 6, 12, true); await pause();

  // ------------------------------------------------------------------ between the columns: lift, plant room, cases, seats
  const pic = (s, z, y, w, h, c, x = 1.66, d = 0.04) => kit.box(s * (x + d / 2), y - h / 2, z, d, h, w, c, { shade: false, bottom: true, ao: [1, 1] });
  function grey(z, f) {                                     // front of ribbed grey steel between two columns, facing z * f
    kit.box(0, 0, z - f * 0.1, 2.3, 3.4, 0.2, STEEL, { shade: false }); solid(0, z - f * 0.1, 3.3, 0.3, { y: -0.3, h: 3.7, walk: false });
    for (let x = -1.05; x <= 1.1; x += 0.15) kit.box(x, 0.1, z + f * 0.01, 0.03, 3.2, 0.04, '#8B9093', { shade: false });
  }
  for (const s of [-1, 1]) { brick(s * 1.66, s > 0 ? LIFT + 5 : LIFT, s * 1.66, s > 0 ? LIFT : LIFT + 5, 0, 3.3); solid(s * 1.4, LIFT + 2.5, 0.5, 5, { y: -0.3, h: 5, walk: false }); }
  grey(LIFT + 0.1, -1); p.lift(0, LIFT + 0.08, 0, 0); brick(-1.66, LIFT + 4.98, 1.66, LIFT + 4.98, 0, 3.3); grey(LIFT + 5, 1); kit.box(0, 0.95, LIFT + 5.03, 1.6, 1.35, 0.06, '#27557A', { shade: false, bottom: true }); kit.box(0, 1.1, LIFT + 5.04, 1.3, 0.3, 0.06, '#E7E3D8', { shade: false, bottom: true });
  grey(EAST - 12.1, -1); kit.box(0.25, 0.75, EAST - 12.15, 1.15, 1.2, 0.08, '#C7CACB', { shade: false, bottom: true }); kit.box(0.25, 1.3, EAST - 12.16, 1.05, 0.26, 0.08, '#B3272B', { shade: false, bottom: true }); kit.box(-0.65, 0.75, EAST - 12.15, 0.4, 1.2, 0.08, '#C7CACB', { shade: false, bottom: true }); kit.box(-0.65, 1.6, EAST - 12.16, 0.34, 0.26, 0.08, '#B3272B', { shade: false, bottom: true });
  for (const s of [-1, 1]) {
    const yaw = s > 0 ? R : L;
    for (const z of [-11.2, 55]) {                           // maps in a grey case, the name over it, a lamp
      pic(s, z, 1.55, 2.3, 3.1, STEEL, 1.66, 0.03); pic(s, z - 0.52, 1.5, 0.96, 1.2, '#30353A', 1.66, 0.06); pic(s, z + 0.52, 1.5, 0.96, 1.2, '#D6DAD6', 1.66, 0.06); for (let i = 0; i < 4; i++) pic(s, z - 0.52, 1.85 - i * 0.22, 0.76, 0.06, '#9BA1A5', 1.66, 0.07); pic(s, z + 0.5, 1.5, 0.1, 1, '#2B6CA3', 1.66, 0.07); pic(s, z + 0.55, 1.45, 0.7, 0.06, '#CE242B', 1.66, 0.075);
      p.sign('Maps and Information', s * 1.735, 2.28, z, yaw, 2.2, 0.21, { bg: '#E6E4DC', fg: '#23262B', small: true, serif: true }); pic(s, z, 2.28, 2.24, 0.25, '#E6E4DC', 1.66, 0.065); p.sign('Vine City', s * 1.76, 2.68, z, yaw, 1.5, 0.28, { bg: GREY }); pic(s, z, 2.68, 1.6, 0.36, GREY, 1.66, 0.09);
      kit.box(s * 1.76, 2.98, z, 0.14, 0.09, 1.1, '#F4F6F2', { kind: 'light', shade: false, bottom: true });
    }
    for (const [z, w, c, e] of [[-8.9, 1, '#D8B531', '#26292C'], [3.5, 2.9, '#256A72', '#E3DFD2'], [30.5, 2, '#D8B531', '#26292C'], [30.5 + 1.7, 0.9, '#8C3A6A', '#E9E6DC']]) { pic(s, z, 1.65, w + 0.1, 1.5, STEEL, 1.66, 0.03); pic(s, z, 1.65, w, 1.4, c); pic(s, z, 1.95, w * 0.7, 0.35, e, 1.66, 0.05); pic(s, z, 1.2, w * 0.8, 0.12, e, 1.66, 0.05); }
    p.hang('EXIT   To Stadium', s * 2.95, 2.75, EAST + 0.3, 0, 1.75, 0.34, 3.86, [], { bg: GREY }); p.hang('EXIT   To Street', s * 2.95, 2.75, WEST - 0.3, 0, 1.75, 0.34, 3.86, [], { bg: GREY }); p.hang('Elevator', s * 2.75, 2.75, LIFT - 2, 0, 1.2, 0.3, 3.86, [], { bg: GREY });
    for (const z of [-14, 13, 47]) S.boards.push(...p.board(s * 3.4, 2.85, z, 'ew', s, T));
  }
  for (const z of [WEST - 0.1, EAST + 0.1, STAIR - 0.1]) {
    kit.box(0, 2.36, z, 2.2, 0.66, 0.16, GREY, { shade: false, bottom: true, ao: [1, 1] }); kit.box(0, 2.35, z, 2.16, 0.25, 0.18, '#E6E4DC', { shade: false, bottom: true, ao: [1, 1] }); for (const s of [-0.8, 0.8]) kit.box(s, 3, z, 0.045, 1.7, 0.045, '#7E8184', { ...dark });
    for (const g of [-1, 1]) for (const [way, last, x] of [['Westbound', 'To H.E. Holmes', 0.55], ['Eastbound', 'To Five Points', -0.55]]) {   // over the side its trains are on
      p.sign(way, x, 2.81, z + g * 0.095, g > 0 ? PI : 0, 1.06, 0.3, { bg: GREY }); p.sign(last, x, 2.48, z + g * 0.105, g > 0 ? PI : 0, 1.06, 0.2, { bg: '#E6E4DC', fg: '#1B1D20', small: true });
    }
  }
  for (const z of [-74, -50, 10, 46, 82]) p.bench(0, z, { w: 2.6, color: BRICK, kind: 'brick', hoops: 1, yaw: z === 10 ? R : 0 });
  for (const z of [-64, -40, 20, 43, 78]) p.bin(0.2, z, '#2C3A52', { r: 0.32 });
  for (const z of [-62, -38, 19, 73]) p.hang('Vine City', 0, 2.8, z, 0, 1.5, 0.28, 4.7, [], { bg: GREY });
  await pause();
  await house({ p, kit, pause, brick, solid });
}

// ------------------------------------------------------------------ the house: brick below, glass above, white trusses under a steel roof
async function house({ p, kit, pause, brick, solid }) {
  const X0 = -9, X1 = 9.9, Z0 = -9.5, Z1 = 59.7, top = G + 2.5, U = 11.1, hole = (a, b) => [-1.12, min(a, b), 1.12, max(a, b)], pal = { shade: false, bottom: true };
  p.deck(X0, Z0, X1, Z1, G, { t: 0.45, color: '#8F6A52', kind: 'paver', under: null, rim: BRICK, holes: [hole(WEST + U, WEST + RUN), hole(STAIR + U, STAIR + RUN), hole(EAST - U, EAST - RUN)] });
  p.soffit(X0, Z0, X1, Z1, H, '#C9C7BF');
  for (const x of [X0, X1]) { const s = x > 0 ? 1 : -1, [a, b] = s > 0 ? [Z0, Z1] : [Z1, Z0]; brick(x, a, x, b, G, top, { solid: true }); p.wall(x, a, x, b, top, H, '#B9B7AF', undefined, { solid: false }); kit.window(x - s * 0.03, Z0 + 0.3, x - s * 0.03, Z1 - 0.3, { y: top + 0.1, h: 1.5, pane: 1.5, face: [-s, 0], frame: WHITE }); }
  for (const [z, f] of [[Z0, 1], [Z1, -1]]) { const [a, b] = f > 0 ? [X0, X1] : [X1, X0]; brick(a, z, b, z, G, top, { solid: true }); p.wall(a, z, b, z, top, H, '#B9B7AF', undefined, { solid: false }); kit.window(X0 + 0.3, z + f * 0.03, X1 - 0.3, z + f * 0.03, { y: top + 0.1, h: 1.5, pane: 1.5, face: [0, f], frame: WHITE }); }
  await pause();
  for (let z = Z0 + 2.9; z < Z1; z += 6) {                   // trusses, purlins, lamps
    kit.box((X0 + X1) / 2, H - 1.15, z, X1 - X0, 0.16, 0.16, WHITE, pal); kit.box((X0 + X1) / 2, H - 0.2, z, X1 - X0, 0.18, 0.2, WHITE, pal);
    for (let x = X0, i = 0; x < X1 - 1; x += 1.89, i++) p.bar([x, H - (i % 2 ? 0.1 : 1.0), z], [x + 1.89, H - (i % 2 ? 1.0 : 0.1), z], 0.09, 0.09, WHITE);
    for (const x of [-5.5, 5.5]) { kit.cyl(x, H - 1.7, z + 3, 0.3, 0.2, WHITE, { sides: 10, shade: false }); p.disc(x, H - 1.71, z + 3, 0.26, '#FFF4DA'); kit.box(x, H - 1.5, z + 3, 0.04, 1.5, 0.04, WHITE, { shade: false, top: false }); }
  }
  for (const x of [-5.5, 0, 5.5]) kit.box(x, H - 0.1, (Z0 + Z1) / 2, 0.14, 0.12, Z1 - Z0, WHITE, pal);
  await pause();
  // the lift comes up between the stair and the second escalator
  kit.box(0, G, LIFT + 2.5, 3.3, 3.3, 5, BRICK, { kind: 'brick', solid: true, walk: false, shade: false }); p.lift(0, LIFT, 0, G);
  // lobby to the bus loop: gates along z, brick on both sides, ticket machines on the right hand of those who come in
  const lob = (a, b, c, d) => { brick(a, b, c, d, G, top + 0.4, { solid: false }); brick(c, d, a, b, G, top + 0.4, { solid: false }); solid((a + c) / 2, (b + d) / 2, max(0.3, Math.abs(a - c)), max(0.3, Math.abs(b - d)), { y: G - 0.3, h: 3.4, walk: false }); p.flat(min(a, c) - 0.02, min(b, d) - 0.02, max(a, c) + 0.02, max(b, d) + 0.02, top + 0.4, true, BRICK); };
  lob(4.6, 1.6, X1, 1.6); lob(4.6, 14.4, X1, 14.4);
  let h = p.gates(4.6, 8, 5, 0, G, { wide: 1.5 }) || 4; p.fence(4.6, 1.7, 4.6, 8 - h, G, { h: 2.2 }); p.fence(4.6, 8 + h, 4.6, 14.3, G, { h: 2.2, door: 1 });
  p.tickets(7.4, 1.95, PI, G); for (const z of [3.6, 12.4]) post(5.2, z); p.bin(9.2, 13.3, '#8E918F', { y: G });
  p.hang('Vine City', 4.6, G + 2.95, 8, L, 1.9, 0.355, H - 1.15, ['Blue', 'Green'], { bg: GREY });
  // lobby to the footbridge and the stadium, beside the shaft of the second escalator
  lob(-1.66, 48, X0, 48); brick(1.67, Z1, 1.67, 50.6, G, H - 1.2); brick(-1.67, 48, -1.67, Z1, G, H - 1.2); brick(1.64, 50.6, 1.64, Z1, G, H - 1.2); brick(-1.64, Z1, -1.64, 48, G, H - 1.2);
  solid(0, 56.4, 3.4, 6.6, { y: G - 0.3, h: 4, walk: false });   // nobody behind the brick beside the shaft
  h = p.gates(5.8, 50.6, 4, R, G, { wide: 1.5 }) || 3; p.fence(1.8, 50.6, 5.8 - h, 50.6, G, { h: 2.2 }); p.fence(5.8 + h, 50.6, X1, 50.6, G, { h: 2.2 });
  p.tickets(X1 - 0.33, 54.4, L, G, 2); post(2.1, 51.4); p.bin(2.4, 58.6, '#8E918F', { y: G });
  p.hang('Vine City', 5.8, G + 2.95, 50.6, 0, 1.9, 0.355, H - 1.15, ['Blue', 'Green'], { bg: GREY });
  for (const [z, f, t] of [[-1.6, 0, 'To Trains'], [44.6, PI, 'To Trains'], [16.9, 0, 'To Trains']]) p.hang(t, 0, G + 2.75, z, f, 1.5, 0.28, H - 1.15, [], { bg: GREY });
  function post(x, z) { kit.box(x, G, z, 0.22, H - G, 0.22, WHITE, { solid: true, walk: false, top: false }); }
  p.bench(X0 + 0.4, 24, { y: G, color: BRICK, kind: 'brick', walk: true }); p.bench(X0 + 0.4, 36, { y: G, color: BRICK, kind: 'brick', walk: true });
  await pause();
  mural(p, (a, b, d) => [X0 + 0.02 + d, G + 0.25 + b, -2 + a]);
}

// The mural on the brick opposite the gates, our own drawing in the manner of the real one: white figures of leaves, waves and birds on
// black, with plain red, blue and green. at(a, b, d): a metres along the wall (0 .. 19), b up (0 .. 2.2), d off the wall.
function mural(p, at) {
  const Wh = '#E9E5DA', Rd = '#C2302B', Bl = '#2E62A8', Gr = '#3E7D4A', Bk = '#191A1C', Ye = '#DDA92F';
  const poly = (A, B, k, d) => p.strip(at, A, B, 0, d, k), disc = (x, y, r, k, d) => poly(arcPts(x, y, r, PI / 2, PI * 1.5, 7), arcPts(x, y, r, PI / 2, -PI / 2, 7), k, d);
  poly([[0, 2.2], [19, 2.2]], [[0, 0], [19, 0]], Bk, 0.008);
  const wave = (y, h, w, k, d, x0 = 0, x1 = 19) => { const A = [], B = []; for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 24) { const v = y + h * sin(x * 1.35 + y * 4); A.push([x, v + w / 2]); B.push([x, v - w / 2]); } poly(A, B, k, d); };
  wave(0.36, 0.14, 0.34, Bl, 0.012); wave(0.3, 0.14, 0.05, Wh, 0.016); wave(0.5, 0.14, 0.05, Wh, 0.016); wave(1.95, 0.08, 0.06, Wh, 0.014); wave(1.8, 0.08, 0.06, Rd, 0.014);
  const leaf = (x, y, a, l, w, k, d) => { const A = [], B = []; for (let i = 0; i <= 6; i++) { const u = i / 6, v = sin(u * PI) * w; A.push([x + cos(a) * l * u - sin(a) * v, y + sin(a) * l * u + cos(a) * v]); B.push([x + cos(a) * l * u + sin(a) * v, y + sin(a) * l * u - cos(a) * v]); } poly(A, B, k, d); };
  for (let i = 0; i < 6; i++) {
    const x = 1.6 + i * 3.15, y = 1.12 + 0.12 * (i % 2);
    if (i % 2) { for (let j = 0; j < 8; j++) leaf(x, y, j * PI / 4, 0.62, 0.15, j % 2 ? Rd : Wh, 0.02 + 0.002 * (j % 2)); disc(x, y, 0.17, Ye, 0.028); }
    else { for (const s of [-1, 1]) { leaf(x, y - 0.2, PI / 2 - s * 0.85, 1.1, 0.2, Wh, 0.02); leaf(x, y - 0.2, PI / 2 - s * 1.35, 0.9, 0.15, Rd, 0.024); } leaf(x, y - 0.55, PI / 2, 1.25, 0.17, Bl, 0.028); disc(x, y + 0.6, 0.15, Wh, 0.032); }
    for (const s of [-1, 1]) leaf(x + 1.55, 0.75, PI / 2 + s * 0.5, 0.85, 0.12, Gr, 0.022);
  }
}
