// Landscapes painted on tile stand on benches along both platforms, under a wall of white tile and a high metal ceiling
// with unbroken lines of light. The south fare hall reaches up to the plaza: painted wall, glass, deep triangular beams.
// The north end comes out inside Tower Square. Station x < 0 is the east (northbound) side, z < 0 the south end.
import { END, BED } from '../parts.js';
import { ORANGE, TO, DOTS, overhead, midRail, rng, arcPts, PI, sin, cos, min, max, abs, L, R, SH } from './common.js';

const F = 9.2, W = 10, T = 5.75, G = 4.2, C = 7.1, EDGE = 62.5;       // pier fronts, side walls; platform ceiling; fare floor and its ceiling; where the fare floor ends over the platforms
const ST = 9.2, TOP = 12.6, E = -16.5, O = -3.5, K = 13 / 3;          // plaza level, roof beams; the south hall from east to west, the grid of its beams
const white = '#DAD7CD', floor = '#6F675D', dark = '#45423F', conc = '#A9A498', metal = '#979389', steel = '#A9ABAA', lamp = '#FFF6E4';

// Where you stand after coming in from the street, in the order of doors.js; yaw = the way you face. The door is in the
// wall 2.3 m behind that point.
export const hall = [{ x: -10, y: ST, z: -113.5, yaw: PI }, { x: 29, y: G, z: 91.5, yaw: L }, { x: 4.3, y: G + 1.05, z: 117.5, yaw: 0 }];

export default async function build({ p, kit, pause, ...S }) {
  S = { p, ...S };
  const solid = (x0, z0, x1, z1, y, h) => kit.collider.box((x0 + x1) / 2, (z0 + z1) / 2, abs(x1 - x0), abs(z1 - z0), { y, h, walk: false });
  // Upright faces on a plane of one x or one z, looking toward d.
  const wx = (x, a, b, y0, y1, d, c = white, k = 'tile', o) => { const z0 = min(a, b), z1 = max(a, b); d < 0 ? p.wall(x, z0, x, z1, y0, y1, c, k, o) : p.wall(x, z1, x, z0, y0, y1, c, k, o); };
  const wz = (z, a, b, y0, y1, d, c = white, k = 'tile', o) => { const x0 = min(a, b), x1 = max(a, b); d > 0 ? p.wall(x0, z, x1, z, y0, y1, c, k, o) : p.wall(x1, z, x0, z, y0, y1, c, k, o); };
  const slab = (x0, a, x1, b, y, c = floor, k = 'tile', t = 0.34) => { const z0 = min(a, b), z1 = max(a, b); p.flat(x0, z0, x1, z1, y, true, c, k); kit.collider.floor(x0, z0, x1, z1, y, t); };
  const slats = (x0, a, x1, b, y, o) => p.slats(x0, min(a, b), x1, max(a, b), y, { pitch: 0.42, w: 0.385, color: metal, back: '#57534C', gap: 0.05, ...o });
  const lights = (x, a, b, y, w = 0.3) => { for (let z = a; z < b - 1.1; z += 1.28) p.flat(x - w / 2, z, x + w / 2, z + 1.22, y, false, lamp, 'light'); };
  const decor = { solid: false };

  // ---------------------------------------------------------------- tracks and platforms
  p.tracks(-4.75, 4.75, [-2.8, 2.8]);
  for (const s of [-1, 1]) {
    p.platform(min(s * 4.46, s * W), max(s * 4.46, s * W), [s * 4.46], { color: floor, warn: '#E6E1D2', pale: '#A69883' });
    p.endWall(s, -W, W, [-2.8, 2.8], G, white, 'tile');
    lights(s * 5.75, -EDGE + 0.4, EDGE, T - 0.03); for (let z = -56; z < 56; z += 9.6) lights(s * 8.1, z, z + 5.2, T - 0.03, 0.22);
    for (const d of [-1, 1]) { lights(s * 5.4, min(d * EDGE, d * END) + 0.5, max(d * EDGE, d * END), G - 0.37); wx(s * W, d * EDGE, d * END, 0, G - 0.3, -s); wz(d * EDGE, s * F, s * W, 0, G - 0.3, d); }
  }
  slats(-F - 0.1, -EDGE, F + 0.1, EDGE, T); kit.box(0, T - 0.12, 0, 0.5, 0.12, 2 * EDGE, '#7E7A70', { shade: false, bottom: true });
  midRail(p, kit);
  for (let z = -87.5; z <= 88; z += 7) kit.cyl(0, BED, z, 0.44, (abs(z) < EDGE ? T : G - 0.3) - BED, '#A29D91', { sides: 14, open: true });
  overhead(S, 'ns', { 1: 6.6, '-1': -6.6 }, 3.35, T, [-52, -17, 17, 52], [-34, 34]);
  await pause();

  // ---------------------------------------------------------------- the platform walls: three niches, a wide pier, and again
  for (const s of [-1, 1]) {
    const X = (a) => s * a, face = s < 0 ? R : L;
    wx(X(F - 0.05), -EDGE, EDGE, 3.15, T, -s, white, 'tile', decor); wx(X(F), -EDGE, EDGE, 2.8, 3.15, -s, dark, 'plain', { solid: false, ao: [1, 0.8] });
    p.flat(min(X(F - 0.05), X(F)), -EDGE, max(X(F - 0.05), X(F)), EDGE, 3.15, false, dark);
    for (let i = 0; i < 7; i++) {
      const m = -53.4 + 17.8 * i, a = m - 6.45, b = m + 6.45;
      wx(X(W), a, b, 0, 2.8, -s, white, 'tile', { ao: [0.7, 1] }); p.flat(min(X(F), X(W)), a, max(X(F), X(W)), b, 2.8, false, '#6E6B65'); kit.ceiling(X(F), a, X(W), b, 2.8);
      kit.box(X(9.36), 0, m, 1.32, 0.45, b - a, '#8F877B', { solid: true }); p.flat(min(X(9.1), X(W)), a, max(X(9.1), X(W)), b, 0.462, true, '#77695D', 'stone');
      wx(X(F), b, i < 6 ? b + 4.9 : EDGE, 0, 2.8, -s); wz(b, X(F), X(W), 0, 2.8, -1); wz(a, X(F), X(W), 0, 2.8, 1);
      if (!i) wx(X(F), -EDGE, a, 0, 2.8, -s);
      for (const q of [m - 2.35, m + 2.35]) p.post(X(9.6), q, 0.8, 1.2, 0.45, 2.8, white, 'tile');
      for (let k = -1; k < 2; k++) {
        const z = m + 4.7 * k;
        landscape(p, (u, t, o) => [X(W - 0.02 - o), 0.47 + t, z + s * u], 3.5, 2.33, i * 3 + k + 1 + (s > 0 ? 11 : 0));
        for (let n = 0; n < 4; n++) p.flat(min(X(9.4), X(9.72)), z - 1.6 + n * 0.82, max(X(9.4), X(9.72)), z - 0.86 + n * 0.82, 2.77, false, lamp, 'light');
        for (const q of [-0.9, -0.2, 1]) for (const [u, v] of [[[8.78, 0.45], [8.78, 0.72]], [[8.78, 0.72], [9.2, 0.72]], [[9.2, 0.72], [9.2, 0.45]]]) p.bar([X(u[0]) + (u[0] === v[0] ? 0.02 : 0), u[1], z + q], [X(v[0]), v[1], z + q], 0.05, 0.05, '#C6C9C8');
      }
      if (i < 6) {                                                              // on the wide pier: the name, a door, a map, a bin in front
        p.sign(S.name, X(F - 0.07), 2.98, b + 2.45, face, 1.72, 0.32, { bg: ORANGE });
        kit.box(X(F - 0.02), 0, b + 1, 0.06, 2.1, 0.95, '#E4E2DA', { shade: false }); kit.box(X(F - 0.02), 1.05, b + 3.2, 0.06, 1.2, 1.5, i % 2 ? '#C98A2E' : '#5F86A0', { shade: false }); kit.box(X(F - 0.03), 1.15, b + 3.2, 0.06, 1, 1.3, '#E9E3D0', { shade: false });
        if (i % 2) p.bin(X(8.0), b + 4.4);
      }
      if (i === 3) await pause();
    }
    await pause();
  }

  // ---------------------------------------------------------------- the fare floor over both ends of the platforms
  for (const d of [-1, 1]) {
    const yaw = d > 0 ? PI : 0, z = (v) => d * v, box = (x0, a, x1, b) => [min(x0, x1), min(z(a), z(b)), max(x0, x1), max(z(a), z(b))];
    const holes = [-1, 1].map((a) => box(a * 6.1, 68.2, a * W, 75.6));
    p.deck(...box(-W, EDGE, W, END), G, { t: 0.34, color: floor, under: metal, rim: white, holes });
    for (const a of [-1, 1]) {
      p.escalator(a * 6.95, z(68.2), 0, G, yaw, { len: 7.4, w: 1.1 });
      p.flight(a * 8.9, z(68.2), 0, G, yaw, { len: 7.4, w: 2.1, color: '#8E8676' }); wx(a * W, z(68.2), z(75.6), 0, G, -a);
      p.guard(...box(a * 6.1, 68.2, a * (W - 0.1), 75.6), G, [d > 0 ? 'z1' : 'z0', a > 0 ? 'x1' : 'x0'], { solid: true, color: '#B9B2A4', kind: 'tile' });
      p.post(a * 7.1, z(64.6), 1.9, 2, 0, C, '#B5B7B5'); p.lift(a * 7.1, z(65.6), yaw, 0); p.lift(a * 7.1, z(65.6), yaw, G);
      p.hang(TO.ns[a], a * 8.0, G + 2.35, z(76.4), 0, 1.9, 0.36, C, DOTS.ns, { bg: ORANGE });
      p.hang(d < 0 ? 'EXIT   North Ave' : 'EXIT   Tower Square, 3rd St', a * 7.6, 3.3, z(67), 0, 2.4, 0.36, G - 0.34, [], { glow: true });
    }
    // the balcony at the edge, the platform's ceiling behind it
    p.parapet(-F, z(EDGE), F, z(EDGE), G, 1.05, 0.2, '#35322F', 'tile'); wz(z(EDGE), -F - 0.1, F + 0.1, G - 0.34, G, -d, '#35322F', 'plain', decor); wz(z(EDGE), -W, W, T - 0.02, C, d, '#8B877D', 'plain'); solid(-W, z(EDGE), W, z(EDGE + 0.1), G, C - G);
    slats(-W, EDGE * d, W, END * d, C, d < 0 ? { holes: [[-W, -END, O, -77]] } : {});
    for (const x of [-4, 3]) lights(x, min(z(EDGE), z(END)) + (d < 0 ? 14 : 1), max(z(EDGE), z(END)) - 1, C - 0.03);
    wx(W, z(EDGE), z(d < 0 ? END : 87), G, C, -1);
    await pause();
  }
  await southHall(); await pause();
  northHall();

  // ---------------------------------------------------------------- south: up to the plaza at North Avenue
  async function southHall() {
    const line = (x) => -70.5 - (x - E);                                        // the glass side runs at 45 degrees from (E, -70.5) to (O, -83.5)
    slab(-24, -67, -W, -END, G, floor, 'stone'); slab(-24, -END, O, -101, G, floor, 'stone');
    for (const [a, b] of [[[-15.2, -101], [-14.7, -101]], [[-12.6, -91.5], [-12.1, -91.5]]]) p.flat(a[0], -91.4, b[0], -83, G + 0.016, true, '#A79C8B', 'tile');   // pale bands in the floor
    p.flat(-16.4, -83.4, O, -82.9, G + 0.016, true, '#A79C8B', 'tile');
    // low ceiling round the tall part
    p.quad([E, C, -70.5], [-W, C, -77], [-W, C, -67], [E, C, -67], 'down', metal); p.quad([-W, C, -77], [O, C, -83.5], [O, C, -77], [-W, C, -77], 'down', metal);
    p.flat(-24, -86, E, -67, C, false, metal); kit.ceiling(-24, -86, E, -67, C);
    for (let x = E; x < O - 0.1; x += 1) kit.ceiling(x, x < -W ? -67 : -77, min(O, x + 1), line(x + 0.5), C);
    for (const [x, z] of [[-20, -72], [-20, -78], [-12, -70], [-6, -79.5]]) p.disc(x, C - 0.03, z, 0.22, lamp);
    // the walls below
    wx(-W, -EDGE, -67, G, C, 1); wz(-67, -24, -W, G, C, -1); wx(-24, -86, -67, G, C, 1); wz(-86, -24, E, G, C, 1); wx(E, -101, -86, G, C, 1);
    wz(-101, E, O, G, ST, 1); wx(O, -101, -83.5, G, C, -1); wx(O + 0.2, -END, -82, G, C, 1); wz(-END, O + 0.2, W, G, C, 1); wz(-83.5, O, O + 0.2, G, C, 1);
    kit.box(-23.95, G, -76, 0.1, 2.35, 3.4, '#85888A', { shade: false }); for (let y = 0.3; y < 2.3; y += 0.3) kit.box(-23.9, G + y, -76, 0.06, 0.03, 3.3, '#6A6D6F', { shade: false }); p.sign('Buses', -23.9, G + 2.62, -76, R, 1.9, 0.36);
    // gates and fence
    p.gates(-8.6, -82.4, 6, R, G); for (const q of [[O, -82.4, -4.6, -82.4], [-12.6, -82.4, -15.4, -82.4], [-15.4, -82.4, -18.4, -67]]) fence(...q);
    p.hang(TO.ns[1], -5, G + 2.42, -80.2, 0, 1.9, 0.36, C, DOTS.ns, { bg: ORANGE }); p.hang(TO.ns[-1], -12.2, G + 2.42, -72.8, 0, 1.9, 0.36, C, DOTS.ns, { bg: ORANGE });
    p.tickets(E + 0.36, -91, R, G, 5); bin(-13.4, -83.6); bin(-5, -84.8);
    // what the tall part shows: tile and glass to the west, the painted wall to the east
    for (const [a, b, f] of [[[O, -83.5], [E, -70.5], [-1, -1]], [[O, -101], [O, -83.5], [-1, 0]]]) {
      p.wall(...a, ...b, C, 9.4, white, 'tile', decor); p.wall(...a, ...b, 9.4, 9.5, '#6F6C66', 'plain', decor);
      kit.window(...a, ...b, { y: 9.5, h: TOP - 9.5, pane: 1.9, face: f, frame: '#8D9092' });
    }
    solid(O, -115.8, O + 0.2, -83.5, C, 6);
    p.quad([O, C, -83.5], [E, C, -70.5], [E, C, -70.8], [O - 0.3, C, -83.5], 'down', '#7A766C');
    wx(E, -70.5, -101, C, TOP, 1, '#27336B', 'tile'); p.bar([E - 0.1, C + 0.02, -101], [E - 0.1, C + 0.02, -70.5], 0.35, 0.25, '#8B867A');
    mural(p, (u, t, o) => [E + 0.015 + o, C + t, -85.75 - u], 30.5, TOP - C);
    const at = (u, v, o) => { const q = Math.SQRT1_2; return [O - 13 * u - q * o, v, -83.5 + 13 * u - q * o]; };   // along the glass side
    const sx = at(0.62, 8.5, 0.12); kit.box(sx[0], 8.0, sx[2], 1.5, 1.0, 0.16, '#15171A', { yaw: -PI / 4, shade: false, bottom: true });
    p.quad(at(0.575, 8.12, 0.22), at(0.665, 8.12, 0.22), at(0.665, 8.88, 0.22), at(0.575, 8.88, 0.22), [-12, 8, -95], '#2C6FA6', 'light');
    for (const [x, z] of [[-9.2, -80.9]]) { kit.cyl(x, 11.0, z, 0.16, TOP - 11, '#5A5C5E', { sides: 6 }); kit.cyl(x, 10.8, z, 0.3, 0.3, '#B89A2C', { sides: 8 }); for (let i = 0; i < 6; i++) kit.box(x + cos(i * PI / 3) * 1.05, 10.9, z + sin(i * PI / 3) * 1.05, 1.7, 0.05, 0.22, '#2B2D30', { yaw: i * PI / 3, shade: false, bottom: true }); }   // the big fan
    await pause();
    // stair and escalators to the plaza
    p.escalator(-10.5, -92, G, ST, 0, { len: 9, lanes: 2, w: 2.5 });
    p.flight(-7.55, -92, G, ST, 0, { len: 9, w: 2.8, cheeks: [1], cheek: white, cheekKind: 'tile', color: '#A39A8C', rail: steel });
    p.deck(E, -115.8, O, -101, ST, { t: 0.3, color: '#7A7064', kind: 'stone', under: null });
    for (const [a, b] of [[E, -12.1], [-5.9, O]]) { p.parapet(a, -101.1, b, -101.1, ST, 1.08, 0.2, white, 'tile'); p.bar([a, ST + 1.16, -101.1], [b, ST + 1.16, -101.1], 0.24, 0.07, steel); }
    wx(E, -115.8, -101, ST, TOP, 1, conc, 'boards'); wz(-115.8, E, O, ST, TOP, 1, conc, 'boards'); wx(O, -115.8, -101, ST, ST + 0.45, -1, conc, 'plain');
    kit.window(O, -115.8, O, -101, { y: ST + 0.45, h: TOP - ST - 0.45, pane: 1.9, face: [-1, 0], frame: '#3A3D40' });
    kit.box(E + 0.05, ST + 1, -108.5, 0.08, 1.3, 2.2, '#23262B', { shade: false }); kit.box(E + 0.08, ST + 1.1, -108.5, 0.06, 1.1, 1.3, '#E9E3D0', { shade: false });
    p.hang('EXIT   North Ave', -8.3, G + 2.42, -77, 0, 2.4, 0.36, C, [], { glow: true });
    // the roof: deep concrete beams in triangles under skylights at both ends, metal slats between
    const zs = -70.5 - 4 * K; slats(E, -186.3 - zs, O, zs, TOP); kit.ceiling(E, -115.8, O, -70.5, TOP);
    for (const x of [-13, -10, -7]) for (const z of [-90, -93.2, -96.4]) p.flat(x - 0.2, z - 0.2, x + 0.2, z + 0.2, TOP - 0.03, false, lamp, 'light');
    for (const n of [0, 1]) {
      const at2 = (i, j, y) => (n ? [O - i * K, y, -115.8 + j * K] : [E + i * K, y, -70.5 - j * K]), beam = (a, b) => p.bar(at2(...a, TOP + 1.3), at2(...b, TOP + 1.3), 0.34, 1.3, '#8E8A7F');
      for (let j = 1; j < 5; j++) beam([0, j], [min(3, j), j]);
      for (let i = 0; i < 4; i++) { if (i) beam([i, i], [i, 4]); beam([0, i], [4 - i > 3 ? 3 : 4 - i, min(4, i + 3)]); }
      for (const [a, b] of [[[0, 0], [0, 4]], [[3, 3], [3, 4]]]) beam(a, b);
      p.quad(at2(0, 0, TOP + 1.28), at2(3, 3, TOP + 1.28), at2(3, 4, TOP + 1.28), at2(0, 4, TOP + 1.28), 'down', '#B9C6CC', 'window', [1, 1, 1, 1], [0, 0, 3, 3, 3, 4, 0, 4]);
      for (let j = 0; j < 4; j++) for (let i = 0; i <= min(2, j); i++) for (const [a, b] of [[0.3, 0.72], [0.7, 0.26]]) { if (i === j && b < a) continue; const q = at2(i + a, j + b, TOP + 0.25); p.flat(q[0] - 0.24, q[2] - 0.2, q[0] + 0.24, q[2] + 0.2, q[1], false, lamp, 'light'); kit.box(q[0], q[1] + 0.02, q[2], 0.56, 0.1, 0.48, '#4C4A46', { shade: false, bottom: true }); }
    }
    p.quad([O, TOP, -115.8], [E, TOP, -115.8], [E, TOP, -102.8], [O, TOP, -115.8], 'down', conc);
  }
  // A fence of upright steel bars, as high as a person.
  function fence(ax, az, bx, bz) {
    const l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 0.19), dx = (bx - ax) / l, dz = (bz - az) / l, yaw = Math.atan2(dz, dx), at = (u, y) => [ax + dx * u, y, az + dz * u], c = '#8A8375';
    for (const y of [0.16, 1.5]) p.bar(at(0, G + y), at(l, G + y), 0.05, 0.05, c);
    for (let i = 0; i <= n; i++) { const [x, , z] = at(l * i / n, 0), post = i % 12 === 0 || i === n; kit.box(x, G, z, post ? 0.08 : 0.022, post ? 1.62 : 1.5, post ? 0.08 : 0.022, c, { yaw, shade: false, top: post, ao: [1, 1] }); }
    kit.collider.box((ax + bx) / 2, (az + bz) / 2, l, 0.12, { y: G, h: 1.62, yaw, walk: false });
  }
  function bin(x, z) { kit.cyl(x, G, z, 0.3, 0.85, '#7B7D78', { sides: 10, solid: true, walk: false }); kit.cyl(x, G + 0.85, z, 0.22, 0.02, '#1B1C1E', { sides: 8 }); }

  // ---------------------------------------------------------------- north: through Tower Square to West Peachtree St and 3rd St
  function northHall() {
    const stone = '#C4BDB0', H = G + 6, glass = '#C9D3D6';
    slab(-W, END, W, 100, G); slats(-W, END, W, 100, C); for (const x of [-4, 3]) lights(x, 92, 99, C - 0.03);
    wx(-W, EDGE, 100, G, C, 1); wz(100, -W, 0.6, G, C, -1); wz(100, 8, W, G, C, -1); wx(W, 96, 100, G, C, -1);
    p.gates(0.4, 83.6, 6, R, G); fence(-W, 83.6, -3.7, 83.6); fence(4.5, 83.6, W, 83.6);
    for (const a of [-1, 1]) p.hang(TO.ns[a], a * 2.2, G + 2.42, 83, 0, 1.9, 0.36, C, DOTS.ns, { bg: ORANGE });
    p.tickets(-W + 0.36, 92, R, G); bin(-6, 98.6);
    // west: a passage, then the arcade with its glass roof
    slab(W, 87, 31.3, 96, G, '#9A8F82'); p.soffit(W, 87, 17, 96, C, metal); for (const z of [89.5, 93.5]) for (const x of [11.5, 15]) p.disc(x, C - 0.03, z, 0.22, lamp);
    wz(87, W, 17, G, C, 1); wz(96, W, 17, G, C, -1);
    wz(87, 17, 31.3, G, H, 1, stone, 'plain'); wz(96, 17, 31.3, G, H, -1, stone, 'plain'); wx(17, 87, 96, C, H, 1, stone, 'plain', decor); wx(31.3, 87, 96, G, H, -1, stone, 'plain');
    p.flat(17, 87, 31.3, 96, H, false, glass, 'window'); p.quad([17, H, 87], [31.3, H, 87], [31.3, H, 96], [17, H, 96], 'down', glass, 'window', [1, 1, 1, 1], [0, 0, 7, 0, 7, 4, 0, 4]); kit.ceiling(17, 87, 31.3, 96, H);
    for (let x = 17; x < 31.4; x += 3.57) p.bar([x, H - 0.02, 87], [x, H - 0.02, 96], 0.14, 0.2, '#8D9092');
    p.hang('EXIT   West Peachtree St', 12, G + 2.42, 91.5, R, 2.4, 0.36, C, [], { glow: true });
    // north: a few steps up to 3rd St
    slab(0.6, 100, 8, 106, G, '#9A8F82'); p.flight(4.3, 106, G, G + 1.05, PI, { len: 1.95, w: 7.3, color: '#A79D90' }); slab(0.6, 107.95, 8, 119.8, G + 1.05, '#9A8F82');
    p.soffit(0.6, 100, 8, 119.8, C + 1.2, metal); wz(100, 0.6, 8, C, C + 1.2, 1, stone, 'plain', decor);
    for (const [x, d] of [[0.6, 1], [8, -1]]) wx(x, 100, 119.8, G, C + 1.2, d, stone, 'plain'); wz(119.8, 0.6, 8, G, C + 1.2, -1, stone, 'plain');
    for (const z of [103, 109, 115]) for (const x of [2.6, 6]) p.disc(x, C + 1.17, z, 0.22, lamp);
    p.hang('EXIT   Tower Square, 3rd St', 4.3, G + 2.42, 99.4, 0, 2.4, 0.36, C, [], { glow: true });
  }
}

// Outline of a heap of cloud: bumps [x, radius] side by side on the line y; drawn as a pale rim and the colour inside it.
function cloud(p, at, bumps, y, n, color, rim, kind = 'tile', top = 99) {
  for (const [x, r] of bumps) {
    const A = arcPts(x, y, r, PI, 0, 7).map(([a, b]) => [a, min(b, top)]), B = arcPts(x, y, r * 0.93 - 0.02, PI, 0, 7).map(([a, b]) => [a, min(b, top)]), F2 = (P) => P.map(([a]) => [a, y]);
    if (rim) p.strip(at, A, F2(A), 0, 0.012 * n, rim, kind);
    p.strip(at, B, F2(B), 0, 0.012 * (n + 1), color, kind);
  }
}

// On the platforms: fields, hills, rivers and clouds seen from the air, flat colours painted over the whole niche.
function landscape(p, at, w, h, i) {
  const rnd = rng(i * 4133 + 77), X = (u) => -w / 2 + w * u, hor = h * (0.4 + 0.12 * rnd()), k = i % 4, K = 'tile';
  const flat = (n, c, ...q) => { for (let j = 1; j + 1 < q.length; j++) p.strip(at, [q[0], q[j]], [q[0], q[j + 1]], 0, 0.012 * n, c, K); };
  const fill = (pts, y0, n, c) => p.strip(at, pts, pts.map(([x]) => [x, y0]), 0, 0.012 * n, c, K);
  fill([[X(0), h], [X(1), h]], hor - 0.02, 1, ['#2C63B8', '#3F8FCE', '#253C86', '#2F74C2'][k]);
  const cl = k === 2 ? ['#69B2D6', '#F0E2BC'] : ['#F2E6C6', '#FFFFFF'], cx = X(0.2 + 0.55 * rnd()), r = h * (0.1 + 0.05 * rnd()), cy = h * (k === 1 ? 0.7 : 0.58);
  cloud(p, at, [[cx - 1.6 * r, 0.8 * r], [cx - 0.4 * r, 1.35 * r], [cx + 0.9 * r, r], [cx + 2 * r, 0.6 * r]].filter(([x, q]) => abs(x) + q < w / 2), cy, 2, ...cl, K, h);
  const ridge = (n, amp, ph, c, u0 = 0, u1 = 1) => fill(Array.from({ length: 7 }, (_, j) => { const u = j / 6; return [X(u0 + (u1 - u0) * u), hor + h * amp * (0.25 + 0.75 * abs(sin(u * 4.2 + ph)))]; }), hor - 0.03, n, c);
  const hills = [['#8A4F9E', '#5E4596'], ['#2F7F8E', '#245E86'], ['#7E56A8', '#93406E'], ['#6B5BB0', '#3E7F9A']][(i >> 1) % 4];
  ridge(4, 0.26, i * 1.3, hills[0]); ridge(5, 0.15, i * 2.1 + 1, hills[1]);
  // fields: a net of slanted lines drawn toward a point on the horizon
  const green = ['#2F7D3A', '#6DB13F', '#1E5A36', '#A6C63E', '#D9A93A', '#3F9447', '#7A2B2A', '#E07F32'], v = 0.25 + 0.5 * rnd(), rows = [0, 0.48, 0.78, 1], cols = 5;
  const g = (c, t) => [X(min(1, max(0, c === 0 ? 0 : c === cols ? 1 : v + (c / cols - v) * (1.35 - 0.95 * t) + 0.05 * sin(c * 5 + t * 7 + i)))), hor * t];
  for (let j = 0; j < 3; j++) for (let c = 0; c < cols; c++) p.strip(at, [g(c, rows[j]), g(c, rows[j + 1])], [g(c + 1, rows[j]), g(c + 1, rows[j + 1])], 0, 0.012 * 2, green[(c * 3 + j * 5 + i) % 8], K);
  // a ploughed hill in front, and a river or a road
  const m = i % 3 ? 1 : -1; flat(4, ['#6E2430', '#C9542B', '#245F33'][i % 3], [m * X(0), 0], [m * X(0), hor * 0.75], [m * X(0.35), hor * 0.62], [m * X(0.75), hor * 0.2], [m * X(0.85), 0]);
  const riv = [[v, 1, 0.02], [v - 0.06, 0.8, 0.035], [v + 0.07, 0.58, 0.055], [v, 0.34, 0.09], [v + 0.1, 0, 0.15]], at2 = (d) => riv.map(([u, t, q]) => [X(min(1, max(0, u + d * q))), hor * t]);
  p.strip(at, at2(-1), at2(1), 0, 0.06, i % 2 ? '#E8C98B' : '#4DA3D8', K);
  if (k === 2) cloud(p, at, [[X(0.16), 0.5], [X(0.42), 0.34], [X(0.7), 0.6], [X(0.9), 0.33]], 0, 6, '#2F4E9C', '#F0DDB0');
}

// The painted wall of the south hall: an evening sky in layers, a window on fields and towers, and heaps of clouds below.
function mural(p, at, w, h) {
  const K = 'tile', navy = '#27336B', blue = '#62B3D3', sand = '#F0D9A6', fill = (pts, y0, n, c) => p.strip(at, pts, pts.map(([x]) => [x, y0]), 0, 0.012 * n, c, K);
  const wave = (a, b, y, amp, ph, m = 14) => Array.from({ length: m + 1 }, (_, i) => { const u = i / m; return [a + (b - a) * u, min(h, y + amp * (sin(u * 5 + ph) * 0.6 + abs(sin(u * 11 + ph * 2)) * 0.5))]; });
  const a = 3.2, b = w / 2;                                                     // the evening
  fill([[a, h], [b, h]], 0, 1, '#7B2C5E'); [['#B23650', 0.88, 0.3, 0.4], ['#D8482F', 0.76, 0.45, 1.7], ['#E9702F', 0.62, 0.4, 3.1], ['#B93A33', 0.5, 0.4, 4.4], ['#5B2F5E', 0.42, 0.3, 5.6], [navy, 0.34, 0.35, 0.9]].forEach(([c, y, q, ph], i) => fill(wave(a, b, h * y, q, ph), 0, 2 + i, c));
  const c = -11.6, d = a, hor = h * 0.5;                                        // fields and towers
  fill([[c, h * 0.94], [d, h * 0.94]], 0, 2, '#3E6FB5'); fill(wave(c, d, h * 0.76, 0.35, 2.2), 0, 3, blue);
  cloud(p, at, [[-9.6, 0.5], [-8.7, 0.8], [-7.6, 0.55], [-2.6, 0.45], [-1.6, 0.75], [-0.5, 0.5]], hor + 0.75, 4, '#EAF3F0', sand, K, h * 0.94);
  fill(wave(c, -3, hor + 0.15, 0.55, 0.6, 10), hor - 0.05, 6, '#8C5AA6'); fill(wave(-8, d, hor + 0.05, 0.35, 2.9, 10), hor - 0.05, 7, '#4F3A86');
  const v = -3.4, cols = ['#E9C83C', '#4C9A47', '#B8CF45', '#2B6B45', '#C64A30', '#8DBB3F', '#E08A35', '#3A8E8A', '#D8D24C'], g = (i, t) => [max(c, min(d, v + (c + (d - c) * i / 9 - v) * (2.1 - 1.9 * t))), hor * t];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const t0 = [0, 0.4, 0.75][j], t1 = [0.4, 0.75, 1][j]; p.strip(at, [g(i, t0), g(i, t1)], [g(i + 1, t0), g(i + 1, t1)], 0, 0.012 * 5, cols[(i * 2 + j * 4) % 9], K); }
  [[-6.6, 0.5, 0.9, '#D8542F'], [-6.0, 0.55, 1.5, '#3D3578'], [-5.3, 0.6, 0.7, '#EFB63C'], [-4.6, 0.42, 1.9, '#8E2F3C'], [-4.1, 0.7, 1.2, '#3E7DB0'], [-3.3, 0.5, 0.8, '#E58A34'], [-2.7, 0.45, 1.6, '#6B3A7C'], [-2.1, 0.7, 0.6, '#C23F2D']].forEach(([x, q, t, k], i) => p.strip(at, [[x, hor - 0.1 - (i % 2) * 0.15], [x, hor + t]], [[x + q, hor - 0.1 - (i % 2) * 0.15], [x + q, hor + t]], 0, 0.012 * (8 + i % 2), k, K));
  // clouds: a big heap at the far end, smaller ones under everything
  cloud(p, at, [[-13.6, 1.6], [-12.1, 1.15], [-11.0, 1.9], [-9.2, 1.1], [-7.8, 1.35], [-5.9, 0.9], [-4.4, 1.25], [-2.6, 0.95], [-1.2, 1.4], [0.6, 1.0], [2.0, 1.2], [3.3, 0.7], [4.2, 0.35]], h * 0.16, 10, navy, sand);
  fill([[-w / 2, h * 0.163], [4.6, h * 0.163]], 0, 11, navy); fill([[-w / 2, h], [c, h]], h * 0.16, 1, navy);
  cloud(p, at, [[-14.2, 0.9], [-12.8, 1.45], [-11.3, 1.0], [-9.9, 0.7], [-3.6, 0.65], [-2.5, 0.95], [-1.3, 0.6], [6.4, 0.7], [7.6, 1.15], [9, 0.8], [13, 0.9], [14.2, 0.7]], 0, 12, blue, sand);
  cloud(p, at, [[-13.6, 0.55], [-12.4, 0.8], [-11.3, 0.5], [7.2, 0.5], [8.1, 0.65]], 0, 14, '#F3E3BD', null);
}
