// Four lines cross, as rebuilt in 2026. Red and Gold below: slate floor, white tile walls under blue light, orange bays
// between granite pillars, two tall openings with bridges and escalators, an old bank front saved over the north tunnel.
// Blue and Green above, a quarter turned. On top the old brick concourse, propped while the plaza over it is taken down.
// Plan after the survey drawings in MARTA's 2023 environmental assessment; +x is west (Forsyth St), +z north.
import { makeParts, quarterTurn, END } from '../parts.js';
import { TO, DOTS, arcPts, PI, cos, sin, min, max, abs, L, R } from './common.js';

const B = 5.8, C = 10.3, F = 15.5, TOP = 14.3;                       // floors: Blue and Green, concourse, Forsyth St; underside of the plaza
const E = 22, J = -9.4, D = 33, K = -21.5, N = -53;                  // walls and edges across the Red and Gold tracks, north to south
const H = 22, T = 12, A = 48, X = 24.5;                                  // half widths: hall, tunnel, corner stairs, concourse over the openings
const GRAN = '#A69E92', PALE = '#B5ADA1', SLATE = '#656E70', CONC = '#8A867D', ORANGE = '#BA5F38', ORANGE2 = '#A65531', BLACK = '#1B1C1F', STEEL = '#9DA1A3', METAL = '#5B5A58', WHITE = '#D5D9DB', BRICK = '#54413A', LAMP = '#F4F7FF';

// Where you stand after coming in from the street, in the order of doors.js; yaw = the way you face. The door is in the
// wall 2.3 m behind that point.
export const hall = [{ x: 63.7, y: F, z: 6.3, yaw: L }];
export default async function build({ p, kit, pause, ...S }) {
  p = stones(p); S = { p, ...S };
  const g = helpers(p, kit), S2 = [-1, 1];
  const pave = { color: SLATE, kind: 'tile', warn: '#E9BE2E', pale: '#8F9089', side: '#8B8E8F' };
  // ---------------------------------------------------------------- Red and Gold: floors and walls
  for (const s of S2) p.tracks(s < 0 ? -8.5 : 4.5, s < 0 ? -4.5 : 8.5, [s * 6.5]);
  p.platform(-4.84, 4.84, [-4.84, 4.84], pave);
  for (const s of S2) {
    p.platform(min(s * 8.16, s * T), max(s * 8.16, s * T), [s * 8.16], pave);
    for (const [a, b, c, d] of [[T, N, H, D], [H, E, 36, 27.5], [H, 27.5, 34, D], [T, D, 14, D + 2], [T, N - 2, 14, N], [H, -16, 36, J], [H, K, 34, -16]]) g.floor(min(s * a, s * c), b, max(s * a, s * c), d, 0, SLATE);
  }
  g.specks(-3.6, -90, 3.6, 89, 0, 70); for (const s of S2) g.specks(s * 10.2 - 0.6, -90, s * 10.2 + 1.2, 89, 0, 30), g.specks(s > 0 ? 15 : -21.6, -52, s > 0 ? 21 : -15.6, 31, 0, 46);
  await pause();
  // the outer wall, seen from inside, from the south tunnel round the halls to the north tunnel: [corners], top of the blue ribs
  const arc = (x, z, r, a, b) => arcPts(x, z, r, a, b, 5);
  for (const s of S2) {
    p.flat(min(s * H, s * 46), K - 0.4, max(s * H, s * 46), K, 5.3, false, BLACK);   // closes the niche of the blue ribs
    for (const [pts, top] of [
      [[[T, -END], ...arc(14, N - 2, 2, PI, PI / 2), ...arc(20, N + 2, 2, -PI / 2, 0), [H, K]], 5.3],
      [[[H, K], [46, K]], 5.3], [[[36, -15.8], [36, J], [H, J]], 5.44], [[[H, J], [H, E]], 4.1], [[[H, E], [36, E], [36, 27.3]], 5.44],
      [[[46, D], ...arc(14, D + 2, 2, -PI / 2, -PI), [T, END]], 5.3]]) g.run(s > 0 ? pts : pts.map(([x, z]) => [-x, z]).reverse(), 0, top);
    await pause();
  }
  for (const s of S2) p.endWall(s, -T - 0.4, T + 0.4, [-6.5, 6.5], 5.3, GRAN, 'slab');
  p.wall(-H - 0.4, N, H + 0.4, N, 4.85, TOP, PALE, 'slab');                    // the marble wall over the south tunnel
  p.wall(A, D, -A, D, 4.85, TOP, '#A7A298', 'boards', { ao: [0.9, 0.9] });
  for (const s of S2) {
    const w = (x0, z0, x1, z1, ...o) => s > 0 ? p.wall(x0, z0, x1, z1, ...o) : p.wall(-x1, z1, -x0, z0, ...o);
    w(H + 0.4, N, H + 0.4, K, 5.3, TOP, '#9E988D', 'boards', { solid: false });
    w(H, K, A, K, 5.3, TOP, '#A7A298', 'boards');
    w(A, K, A, J, B, TOP, GRAN, 'slab'); w(A, E, A, D, B, TOP, GRAN, 'slab');
    w(X, E, A, E, 9.5, TOP, GRAN, 'slab'); w(A, J, X, J, 9.5, TOP, GRAN, 'slab');
  }
  await pause();
  // ---------------------------------------------------------------- Red and Gold: ceilings
  for (const [a, b] of [[-END, N], [D, END]]) {                                                      // low parts: blue coffers over the tracks
    for (const s of S2) { p.coffers(min(s * 4.5, s * 8.5), b > 0 ? a + 0.02 : a, max(s * 4.5, s * 8.5), b > 0 ? b : b - 0.02, 4.95, g.blue(0.5)); g.panel(min(s * 8.5, s * 12.5), a, max(s * 8.5, s * 12.5), b, 4.9); }
    g.panel(-4.5, a, 4.5, b, 4.9); kit.ceiling(-T, (b > 0 ? D : N) - 0.1, T, (b > 0 ? D : N) + 0.1, 4.9);
    for (const x of [-9, -4, 4, 9]) g.line(x, a, x, b, 4.88);
    for (const s of S2) g.panel(min(s * 12.5, s * 14.4), b > 0 ? D - 0.2 : N - 2.4, max(s * 12.5, s * 14.4), b > 0 ? D + 2.4 : N + 0.2, 4.9);
    p.wall(b > 0 ? T : -T, b > 0 ? D : N, b > 0 ? -T : T, b > 0 ? D : N, 4.88, 5.46, GRAN, 'slab', { solid: false });
  }
  await pause();
  for (const [a, b, dep, d = H + 0.4, c = -H - 0.4] of [[J + 0.02, -2.86, 0.85], [-2.86, 0.46, 0.3], [0.46, 12.14, 0.85], [12.14, 15.46, 0.3], [15.46, E, 0.85, -1.28], [15.46, 17.5, 0.85, 1.28, -1.28], [15.46, E, 0.85, H + 0.4, 1.28]]) p.coffers(c, a, d, b, 4, { depth: dep, pitch: 2.4, bw: 0.4, beam: CONC, panel: '#6F6C65', lamp: 3, r: 0.17, light: LAMP });   // the waffle under the Blue and Green level
  kit.ceiling(-H, J - 0.05, H, J + 0.05, 4); for (const z of [J, E]) kit.ceiling(-A, z - 0.05, A, z + 0.05, TOP - 0.8);   // the seams between them
  for (const [z0, z1] of [[K, J], [E, 26.9]]) {                                                       // dark metal under the concourse
    p.soffit(-X, z0, X, z1, 9.85, METAL, 'domes', z0 > 0 ? [[-6, E, 6, 26.9]] : []);
    for (let x = -22; x <= 22; x += 4) for (let z = z0 + 1.4; z < z1; z += 3) if (z0 < 0 || abs(x) > 6) p.disc(x, 9.83, z, 0.1, LAMP);
  }
  const waffle = { depth: 0.75, pitch: 2.6, bw: 0.45, beam: CONC, panel: '#5F5C56', lamp: 1, r: 0.22, light: LAMP };
  p.coffers(-H - 0.4, N, H + 0.4, K, TOP - 0.8, waffle);
  for (const s of S2) p.coffers(min(s * X, s * A), K, max(s * X, s * A), J - 0.02, TOP - 0.8, waffle);
  p.coffers(-A, E + 0.02, A, D, TOP - 0.8, { ...waffle, nx: 38, nz: 2, bw: 0.5 });
  await pause();
  // ---------------------------------------------------------------- pillars, orange bays, the bank front
  const side = [[21.1, 4], [6.3, 4], [-8.5, 4], [-20.85, TOP], [-31, TOP], [-41.7, TOP]], gap = [[6.95, 20.45], [-7.85, 5.65], [-30.35, -21.5], [-41.05, -31.65]];
  for (const s of S2) {
    for (const [z, h] of side) p.post(s * 13.3, z, 2.6, 1.3, 0, h, GRAN, 'slab');
    for (const [a, b] of gap) g.bay(s * 13.3, 2.6, a, b, 3.3, a > 0 || a > -9 ? 4 : 4.2);
    kit.box(s * 13.3, 4.2, (N + J) / 2, 2.1, 1.9, J - N, PALE, { bottom: true, ao: [0.8, 1], shade: false });   // the long marble beams at bridge height
    for (const t of [-1, 1]) p.joints(s * 13.3 + t * 1.05, t < 0 ? N : J, s * 13.3 + t * 1.05, t < 0 ? J : N, 4.2, 6.1, PALE);
  }
  await pause();
  for (const [z, d, h] of [[16.85, 1.3, 4], [6.3, 2.4, 4], [-8.35, 1.9, 4], ...[-58, -68.3, -78.6, -88.9, 44, 54.3, 64.6, 74.9, 85.2].map((z) => [z, 1.3, 4.9])]) p.post(0, z, 2.4, d, 0, h, GRAN, 'slab');
  for (const [a, b, h] of [[7.5, 16.2, 4], [-7.4, 5.1, 4], [-67.65, -58.65, 4.9], [-88.25, -79.25, 4.9], [44.65, 53.65, 4.9], [65.25, 74.25, 4.9]]) g.bay(0, 2.4, a, b, 3.3, h);
  g.front();
  for (let i = 0, x = -14.5, z = 29.9, y = 12.2; i < 6; i++) {           // a big slow fan beside it
    const a = i * PI / 3, c = cos(a), t = sin(a);
    if (!i) { kit.cyl(x, y - 0.12, z, 0.26, 0.34, '#3A3D41', { sides: 10 }); kit.box(x, y + 0.2, z, 0.09, TOP - 1 - y, 0.09, '#3A3D41', { shade: false }); }
    p.bar([x + c * 0.25, y, z + t * 0.25], [x + c * 2.4, y, z + t * 2.4], 0.2, 0.035, '#B4B8BA');
  }
  kit.box(0, 4.85, D - 0.4, 2 * H, 1.05, 0.8, '#84888B', { bottom: true, shade: false, ao: [0.8, 1] });                        // steel beam at its foot
  await pause();
  // ---------------------------------------------------------------- ways up from Red and Gold
  g.bank(0, 34.84, 0, C, 0, 17.84, [[0, 1.3, 1]], [[-0.8, 'steel'], [0.8, 'steel']]);                  // (top: the concourse at z 17)
  g.bank(0, 27, 0, B, 0, 9.5, [[0, 2.1]], [[-1.17, 'stone'], [1.17, 'stone']], 0);                      // marble stair to the Westbound side
  g.bank(0, -26.7, 0, B, 0, 10.5, [[0, 2]], [[-1.12, 'stone'], [1.12, 'stone']], 0);                    // two from the bridge
  g.bank(0, -52.2, 0, B, PI, 10.5, [[0, 2]], [[-1.12, 'stone'], [1.12, 'stone']], 0);
  p.post(0, -39.45, 2.5, 4.5, 0, 5, ORANGE, 'tile'); for (const s of S2) for (const z of [-41.5, -39.45, -37.4]) kit.box(s * 1.26, 0, z, 0.03, 5, 0.12, BLACK, { shade: false });
  g.bank(0, -29.3, B, C, PI, 7.8, [[0, 1.3, 1]], [[-0.8, 'steel'], [0.8, 'steel']]);                    // concourse to the bridge
  for (const s of S2) g.bank(s * 16.8, -39.3, 0, C, PI, 17.8, [[0, 1.3, 1]], [[-0.8, 'steel'], [0.8, 'steel']]);
  await pause();
  for (const s of S2) {
    for (const z of [D - 2.84, K + 2.84]) g.bank(s * 33.7, z, 0, B, s * R, 12.1, [[-1.95, 1.3, 1], [0, 2], [1.95, 1.3, 1]], [[-2.72, 'stone'], [-1.15, 'steel'], [1.15, 'steel'], [2.72, 'stone']], 0);
    for (const z of [24.55, -11.95]) g.bank(s * 33, z, B, C, -s * R, 8.5, [[-1.5, 1.2, 1], [0, 1.4], [1.5, 1.2, 1]], [[-2.22, 'stone'], [-0.8, 'steel'], [0.8, 'steel'], [2.22, 'stone']]);
    await pause();
  }
  // ---------------------------------------------------------------- Blue and Green: a plan turned by a quarter
  const k2 = quarterTurn(kit, -0.3, B, 6.3), q = stones(makeParts(k2, p.atlas)), gq = helpers(q, k2), W = 15.7;
  const toB = ([x0, z0, x1, z1]) => [z0 - 6.3, -(x1 + 0.3), z1 - 6.3, -(x0 + 0.3)], put = (b) => ({ x: -b.z - 0.3, y: b.y + B, z: b.x + 6.3, yaw: b.yaw + R, net: b.net, dir: b.dir });
  const well = [-1.28, 17.5, 1.28, E];
  for (const s of S2) q.tracks(s < 0 ? -9.5 : 5.5, s < 0 ? -5.5 : 9.5, [s * 7.5]);
  q.platform(-5.84, 5.84, [-5.84, 5.84], { ...pave, t: 0.5 });
  q.platform(9.16, W, [9.16], { ...pave, t: 0.5, holes: [toB(well)] }); q.platform(-W, -9.16, [-9.16], { ...pave, t: 0.5 });
  for (const s of S2) { q.endWall(s, -W, W, [-7.5, 7.5], 4.2, GRAN, 'slab'); for (const z of [1.8, 8.4]) g.specks(s > 0 ? 24 : -88, z, s > 0 ? 88 : -24, z + 1.8, B, 22); g.specks(-88, s > 0 ? 17.4 : -8.4, 88, s > 0 ? 20.4 : -5.4, B, 40); }
  p.rimWalls(...well, 4, B, PALE, undefined, { solid: false });
  p.guard(...well, B, ['z0', 'z1'], { solid: true, color: PALE });
  await pause();
  for (const s of S2) {                                                                                  // landings of the corner stairs, and the edges over the halls
    for (const [z0, z1, z2] of [[E, 27.2, D], [J, -15.7, K]]) {
      for (const [a, b, c, d] of [[33, z0, A, z1], [45.8, z1, A, z2]]) g.slab(min(s * a, s * c), min(b, d), max(s * a, s * c), max(b, d), B, 0.35, SLATE, 'tile', '#5F5D58');
      g.curb([[s * 33.1, z0 > 0 ? 26.9 : -14.3], [s * 33.1, z1], [s * 45.8, z1]], 5.44, B + 1.1);
    }
    g.curb([[s * 1.3, E], [s * 33, E]], 3.95, B + 1.1);
    const round = arcPts(7.4, J - 2, 2, PI / 2, PI, 5);
    g.curb([[s * 33, J], [s * 7.4, J]], 3.95, B + 1.1); g.curb([...round, [5.4, N]].map(([x, z]) => [s * x, z]), 4.94, B + 1.1);
    g.fan(round.map(([x, z]) => [s * x, z]), J, B, 0.85, SLATE, 'tile');
    g.run(s > 0 ? [[A, J], [91.2, J]] : [[-91.8, J], [-A, J]], B, 9.6); g.run(s > 0 ? [[91.2, E], [A, E]] : [[-A, E], [-91.8, E]], B, 9.6);
  }
  const deep = [[-1.15, -36.9, 1.15, -31.3], [-1.15, -47.4, 1.15, -41.95]];                                // the bridge over the island, with its two stairs
  g.slab(-5.4, N, 5.4, J, B, 0.85, SLATE, 'tile', '#A5A6A3', deep);
  for (const s of S2) g.line(s * 5, N, s * 5, J, 4.93);
  for (const [h, side] of [[deep[0], 'z0'], [deep[1], 'z1']]) p.guard(...h, B, side, { solid: true, color: PALE });
  p.wall(7.4, J, -7.4, J, 3.95, 5, PALE, undefined, { solid: false }); p.lift(0, N + 0.02, PI, B);
  await pause();
  // ceilings: perforated panels over the platforms, blue coffers over the tracks
  const down = [[-4.3, 5.1, 4.8, 7.5], [13.2, 5.5, 21.2, 7.1], [-21.2, 5.5, -13.2, 7.1]], slot = [-1, 17, 1, E];
  for (const s of S2) { const a = 6.3 + min(s * 5.5, s * 9.5), b = 6.3 + max(s * 5.5, s * 9.5); p.coffers(-91.8, a, 91.2, b, 9.6, g.blue(0.38)); for (const z of [a - 0.35, b + 0.35]) g.line(-91.8, z, 91.2, z, 9.53, down); }
  for (const [a, b] of [[-91.8, -A], [A, 91.2]]) { g.panel(a, J - 0.4, b, J, 9.55); g.panel(a, E, b, E + 0.4, 9.55); }   // out to the ribs of blue light, which stand back
  g.panel(-91.8, 0.8, 91.2, 11.8, 9.55, down); g.panel(-91.8, 15.8, 91.2, E, 9.55, [slot]); g.panel(-91.8, J, 91.2, -3.2, 9.55);
  for (let x = -90; x < 91; x += 3) for (const [a, b] of [[J, -3.2], [0.8, 11.8], [15.8, E]]) if (a < 0 || !down.some((h) => x > h[0] && x < h[2]) && x) p.flat(x - 0.015, a, x + 0.015, b, 9.535, false, '#8D908F');
  for (const h of [...down, slot]) p.rimWalls(...h, 9.55, 10.01, PALE, undefined, { solid: false });
  await pause();
  for (const x of [13.3, 24.2, 36.8]) for (const s of S2) for (const z of [21, -8.4]) p.post(s * x, z, 2.2, 1.7, B, 9.6, GRAN, 'slab');
  for (const x of [49.4, 60, 72, 84]) for (const s of S2) p.post(s * x, 6.3, 2.6, 2.2, B, 9.6, GRAN, 'slab');
  for (const s of S2) { p.post(s * 11.6, 6.3, 3.2, 2.2, B, 9.6, GRAN, 'slab'); p.post(s * 25.6, 6.3, 2.6, 2.2, B, 9.6, GRAN, 'slab'); p.post(s * 36.8, 6.3, 2.6, 2.2, B, 9.6, GRAN, 'slab'); }
  p.post(5.5, 6.3, 1.4, 2.3, B, 9.6, GRAN, 'slab');
  for (const [a, b] of [[38.15, 48.05], [61.35, 70.65], [73.35, 82.65]]) { gq.bay(0, 2.2, a - 0.3, b - 0.3, 3.1, 3.75); gq.bay(0, 2.2, -b - 0.3, -a - 0.3, 3.1, 3.75); }
  // the line comes out into the open east of here: daylight behind a black screen at the end of the north platform
  k2.window(15.2, END - 0.03, 9.9, END - 0.03, { y: 0.55, h: 2.75, pane: 5.3, face: [0, -1] });
  for (let i = 0; i <= 12; i++) k2.box(9.9 + i * 5.3 / 12, 0, END - 0.1, i % 4 ? 0.05 : 0.14, 3.3, 0.08, BLACK, { shade: false, bottom: false });
  for (const y of [0.5, 1.1, 3.25]) k2.box(12.55, y, END - 0.1, 5.4, 0.1, 0.1, BLACK, { shade: false, bottom: true });
  g.bank(-4.3, 6.3, B, C, R, 9.1, [[0, 2]], [[-1.12, 'stone'], [1.12, 'stone']], B);
  for (const s of S2) g.bank(s * 21.2, 6.3, B, C, -s * R, 8, [[0, 1.3, 1]], [[-0.8, 'steel'], [0.8, 'steel']], B);
  await pause();
  // ---------------------------------------------------------------- concourse
  g.slab(-38, J, 58.5, E, C, 0.3, BRICK, 'paver', null, [...down, [-1.1, 17, 1.1, E]]);
  for (const s of S2) { const round = arcPts(6, E, 4.9, PI, PI / 2, 6).map(([x, z]) => [s * x, z]); g.slab(min(s * 6, s * X), E, max(s * 6, s * X), 26.9, C, 0.45, BRICK, 'paver', null); g.fan(round, E, C, 0.45, BRICK, 'paver', METAL); g.curb([[s * 1.1, 17], ...round, [s * X, 26.9]], 9.8, C + 1.1); }
  g.slab(-X, K, X, J, C, 0.45, BRICK, 'paver', null);
  for (const s of S2) { g.curb([[s * 0.95, K], [s * 15.85, K]], 9.8, C + 1.1); g.curb([[s * 17.75, K], [s * X, K], [s * X, -14.2]], 9.8, C + 1.1); }
  p.guard(...down[0], C, 'x1', { solid: true, color: PALE }); p.guard(...down[1], C, 'x0', { solid: true, color: PALE }); p.guard(...down[2], C, 'x1', { solid: true, color: PALE });
  const w = (x0, z0, x1, z1, y0, y1, c = GRAN, k = 'slab') => p.wall(x0, z0, x1, z1, C + y0, C + y1, c, k);
  w(X, J, 66, J, 0, 9); w(66, E, X, E, 0, 9); w(-38, J, -X, J, 0, 4); w(-X, E, -38, E, 0, 4); w(-38, E, -38, J, 0, 4);
  w(58.5, J, 58.5, E, 0, 4.9); w(66, J, 66, E, 5.2, 9); p.wall(48, E, 48, J, TOP - 0.7, 19.3, GRAN, 'slab', { solid: false });
  const lid = [[-12, -6, 12, 18.5]];                                                                     // where the canopy stood: closed with planks on steel beams
  await pause();
  g.barrels(-38, J, 48, E, TOP - 0.3, 2.45, lid);
  await pause();
  g.barrels(-X, K, X, J, TOP - 0.3, 2.45); g.barrels(-X, E, X, 26.9, TOP - 0.3, 2.45);
  p.soffit(...lid[0], TOP + 0.1, '#8B6F4C', 'wood'); p.rimWalls(...lid[0], TOP - 0.3, TOP + 0.1, '#5C5E61', undefined, { solid: false });
  for (let x = -10; x <= 10; x += 4) p.bar([x, TOP + 0.09, -6], [x, TOP + 0.09, 18.5], 0.2, 0.3, '#5E6164');
  p.coffers(48, J, 66, E, 18.6, { depth: 0.7, pitch: 3.2, beam: CONC, panel: '#6A675F', lamp: 1, r: 0.2, light: LAMP });
  await pause();
  // December 2026: steel towers hold the plaza up while it is taken down
  for (const x of [-9.5, 9.5]) for (const z of [-3.5, 15.5]) g.tower(x, z, C, TOP - 0.2);
  for (const x of [-9.5, 9.5]) for (const z of [-14.5]) g.tower(x, z, C, TOP - 0.3);
  for (const x of [13.3, 24.2, 36.8]) for (const s of S2) for (const z of [21, -8.4]) if (x * s > -37 || x < 30) p.post(s * x, z, 2.2, 1.7, C, TOP - 0.2, PALE, 'slab');
  await pause();
  // the street: two stairs with an escalator beside each, down from Forsyth St
  g.slab(58.5, J, 66, E, F, 0.4, BRICK, 'paver', null);
  p.sign(S.name, 48.03, 15.6, 6.3, R, 6.4, 1.2);
  for (const [z, m] of [[14, 1], [-1.4, -1]]) g.bank(49.5, z, C, F, R, 9, [[-0.95 * m, 1.9], [0.95 * m, 1.3, 1]], [[-2 * m, 'stone'], [0.14 * m, 'steel'], [1.76 * m, 'steel']], C);
  for (const [a, b] of [[J, -3.35], [0.5, 12], [15.9, E]]) kit.railing(58.6, a, 58.6, b, { y: F, h: 1.1, color: '#8D9092', post: 1.5 });
  await pause();
  // ways that are closed for the works: a shutter between pale ribbed panels
  for (const z of [-4, 6.3, 16.6]) g.shutter(-37.95, z, R, S.p);
  g.shutter(31, J + 0.05, PI, S.p); g.shutter(43, J + 0.05, PI, S.p);
  for (const z of [0.5, 12.1]) p.gates(26, z, 7, 0, C);
  for (const [a, b] of [[J, -4.2], [5.2, 7.4], [16.8, E]]) p.fence(26, a, 26, b, C);
  p.tickets(38, E - 0.35, 0, C); p.tickets(44, E - 0.35, 0, C); p.maps(32, E - 0.02, 0, C);
  for (const [x, z] of [[17, 2.6], [17, 10.4], [-18, 1.5], [-18, 11.2]]) kit.railing(x - 4, z, x + 4, z, { y: C, color: '#B6B8B6', post: 2 });
  p.bin(34, -7.6, undefined, { y: C }); p.bin(20, 18, undefined, { y: C });
  await pause();
  // ---------------------------------------------------------------- signs and benches
  const a = 1.9, b = 0.36, RG = DOTS.ns, BG = DOTS.ew;
  signs(S, p, q, put);
  await pause();
  for (const x of [-3, 3]) p.hang('Blue, Green, EXIT', x, 3.1, 14.5, 0, a, b, 4, BG);
  for (const s of S2) { p.hang('Blue, Green, EXIT', s * 18, 3.1, 19, 0, a, b, 4, BG); p.hang('Red and Gold', s * 31, B + 2.9, 17.6, L, a, b, 9.55, RG); p.hang('Red and Gold', s * 31, B + 2.9, -5, L, a, b, 9.55, RG); p.hang('All trains', s * 20, C + 2.8, 24.4, L, a, b, TOP - 0.3, [...RG, ...BG]); p.hang('All trains', s * 20, C + 2.8, -12, L, a, b, TOP - 0.3, [...RG, ...BG]); }
  p.hang('Red and Gold', 0, B + 2.9, -17, 0, a, b, 9.85, RG); p.hang('EXIT   Forsyth St', 22.5, C + 2.8, 6.3, L, 2.4, 0.45, TOP - 0.3); p.hang('EXIT   Forsyth St', 47, C + 2.8, 6.3, L, 2.4, 0.45, TOP - 0.3);
  for (const z of [14, -1.4]) p.hang('All trains', 58, F + 2.6, z, L, a, b, 18.6, [...RG, ...BG]);
  p.hang('EXIT   Forsyth St', 8, B + 2.9, 8.8, L, 2.4, 0.45, 9.55); p.hang('All trains', 29, C + 2.8, 6.3, L, a, b, TOP - 0.3, [...RG, ...BG]);
}

// Signs over every edge of both lines, the arrival boards, the station's name and a few benches.
function signs(S, p, q, put) {
  const a = 1.9, b = 0.36;
  for (const d of [1, -1]) {
    for (const [x, zs] of [[3, [-62, 48]], [9.9, [-68, 42]]]) for (const z of zs) p.hang(TO.ns[d], d * x, 3.2, z, 0, a, b, 4.9, DOTS.ns);
    for (const x of [3, 9.9]) { p.hang(TO.ns[d], d * x, 3.15, -4, 0, a, b, 4, DOTS.ns); p.hang(S.name, d * x, 3.15, 8, 0, a, b, 4); p.hang(S.name, d * x, 3.2, 60, 0, a, b, 4.9); p.hang(S.name, d * x, 3.2, -80, 0, a, b, 4.9); }
    S.boards.push(...p.board(d * 3, 3.1, 70, 'ns', d, 4.9), ...p.board(d * 3, 2.95, 2, 'ns', d, 4), ...p.board(d * 9.9, 2.95, 14, 'ns', d, 4), ...p.board(d * 9.9, 3.1, -60, 'ns', d, 4.9));
    for (const z of [-56, -28, 28, 56]) { q.hang(TO.ew[d], d * 4.3, 2.75, z, 0, a, b, 3.75, DOTS.ew); q.hang(TO.ew[d], d * 10.8, 2.75, z + 5, 0, a, b, 3.75, DOTS.ew); q.hang(S.name, d * 10.8, 2.75, z - 6, 0, a, b, 3.75); }
    for (const z of [-40, 40]) S.boards.push(...q.board(d * 4.3, 2.65, z, 'ew', d, 3.75).map(put), ...q.board(d * 10.8, 2.65, z * 0.4, 'ew', d, 3.75).map(put));
    for (const z of [-54.5, 54.5]) { q.bench(0, z + 1.6 * d, { color: '#A49E94' }); if (d > 0) q.bin(0, z + 4); }
    for (const z of [-80, -60, 60, 80]) p.bin(d * 10.6, z, '#A9ACAB');
    for (const z of [-30, 44]) p.phone(d * 1.21, z > 0 ? 44.3 : -58, d * R);
  }
}

// The parts with one more kind of wall, 'slab': tall sheets of granite, 0.9 x 1.5 m, with fine joints.
function stones(p) {
  const joints = (ax, az, bx, bz, y0, y1, color, open = []) => {
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, nu = Math.round(len / 0.92), nv = Math.round((y1 - y0) / 1.5), e = 0.008;
    const P = (u, v) => [ax + dx * u - dz * 0.012, v, az + dz * u + dx * 0.012], line = (u0, v0, u1, v1) => p.quad(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), P(0, 0).map((c, i) => c + [-dz, 0, dx][i] * 99), color, undefined, [0.62, 0.62, 0.62, 0.62]);
    const free = (a, b, cut, fn) => { for (const [c, d] of cut.sort((p, q) => p[0] - q[0])) { if (c > a) fn(a, min(b, c)); a = max(a, d); } if (b > a) fn(a, b); };
    for (let i = 1; i < nu; i++) { const u = len * i / nu; free(y0, y1, open.filter((o) => o[0] < u && o[1] > u).map((o) => [o[2], o[3]]), (a, b) => line(u - e, a, u + e, b)); }
    for (let j = 1; j < nv; j++) { const v = y0 + (y1 - y0) * j / nv; free(0.016, len - 0.016, open.filter((o) => o[2] < v && o[3] > v).map((o) => [o[0], o[1]]), (a, b) => line(a, v - e, b, v + e)); }
  };
  return { ...p, joints,
    wall(ax, az, bx, bz, y0, y1, color, kind, o) { if (kind !== 'slab') return p.wall(ax, az, bx, bz, y0, y1, color, kind, o); p.wall(ax, az, bx, bz, y0, y1, color, undefined, o); joints(ax, az, bx, bz, y0, y1, color, o?.open); },
    post(x, z, w, d, y0, y1, color, kind) { if (kind !== 'slab') return p.post(x, z, w, d, y0, y1, color, kind); p.post(x, z, w, d, y0, y1, color); const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2; for (const f of [[b, c, a, c], [a, e, b, e], [a, c, a, e], [b, e, b, c]]) joints(...f, y0, y1, color); },
    endWall(side, x0, x1, xs, y1, color, kind, o) { p.endWall(side, x0, x1, xs, y1, color, undefined, o); const f = side > 0 ? (x) => x1 - x : (x) => x - x0; joints(side > 0 ? x1 : x0, side * END, side > 0 ? x0 : x1, side * END, -1.3, y1, color, xs.map((x) => [min(f(x - 2.3), f(x + 2.3)), max(f(x - 2.3), f(x + 2.3)), -1.3, 3.7])); },
  };
}

export function helpers(p, kit) {
  const cb = kit.collider, flat2 = (x0, z0, x1, z1, y, c, k) => p.flat(x0, z0, x1, z1, y, false, c, k);
  const off = (pts, d) => pts.map((q, i) => {                          // the same line d metres behind it, corners mitred
    const n = [pts[i - 1] && [pts[i - 1], q], pts[i + 1] && [q, pts[i + 1]]].filter(Boolean).map(([a, b]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    const [a, b = a] = n, k = d / (1 + a[0] * b[0] + a[1] * b[1]);
    return [q[0] - (a[0] + b[0]) * k, q[1] - (a[1] + b[1]) * k];
  });
  const along = (pts, fn) => { for (let i = 1; i < pts.length; i++) fn(pts[i - 1], pts[i], i); };
  const block = ([ax, az], [bx, bz], t, y0, y1, back = 0) => { const l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l; cb.box((ax + bx) / 2 - nx * back, (az + bz) / 2 - nz * back, l + (back ? 0 : t), t, { y: y0, h: y1 - y0, yaw: Math.atan2(bz - az, bx - ax), walk: false }); };
  const g = {
    blue: (depth) => ({ depth, pitch: 2, bw: 0.22, beam: '#4E7A99', panel: '#1B78B8', lamp: 99 }),
    floor(x0, z0, x1, z1, y, color) { p.flat(x0, z0, x1, z1, y, true, color, 'tile'); cb.floor(x0, z0, x1, z1, y, 1.35); },
    slab(x0, z0, x1, z1, y, t, color, kind, under, holes = []) { p.deck(x0, z0, x1, z1, y, { t, color, kind, under, rim: PALE, holes }); },
    panel: (x0, z0, x1, z1, y, holes) => p.soffit(x0, z0, x1, z1, y, '#AEB2B2', 'domes', holes),
    line(x0, z0, x1, z1, y, holes = []) { const e = 0.045, a = min(x0, x1) - (x0 === x1 ? e : 0), b = max(x0, x1) + (x0 === x1 ? e : 0), c = z0 - (z0 === z1 ? e : 0), d = z1 + (z0 === z1 ? e : 0); p.pieces(a, c, b, d, holes, (...f) => flat2(...f, y, LAMP, 'light')); },
    // the paler stones scattered in the slate, one slab here and there on its grid
    specks(x0, z0, x1, z1, y, n) { for (let i = 0, r = 11, seen = new Set(); i < n; i++) { const f = () => (r = (r * 16807) % 2147483647) / 2147483647, x = Math.round((x0 + f() * (x1 - x0)) / 0.6) * 0.6, z = Math.round((z0 + f() * (z1 - z0)) / 1.2) * 1.2, k = `${x.toFixed(1)},${z.toFixed(1)}`; if (abs(x) <= 2.5 || seen.has(k)) continue; seen.add(k); p.flat(x, z, x + 0.6, z + 1.2, y + 0.012, true, f() < 0.6 ? '#7E8788' : '#8A9292', 'stone'); } },
    // outer wall: a black foot, white upright tile under a lip at 2.9 m, above it and set back ribs in blue light
    run(pts, y, top) {
      const back = off(pts, 0.4), lip = off(pts, -0.2);
      along(pts, (a, b, i) => {
        const O = { solid: false, ao: [0.85, 1] }, q = back[i - 1], r = back[i], u = lip[i - 1], v = lip[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), far = [(a[0] + b[0]) / 2 - (b[1] - a[1]) / l * 9, y + 3, (a[1] + b[1]) / 2 + (b[0] - a[0]) / l * 9];
        p.wall(...a, ...b, y, y + 0.26, BLACK, undefined, O); p.wall(...a, ...b, y + 0.26, y + 2.8, WHITE, l > 1 ? 'boards' : undefined, O); p.wall(...u, ...v, y + 2.8, y + 2.98, '#E4E7E8', undefined, O);
        p.quad([u[0], y + 2.98, u[1]], [v[0], y + 2.98, v[1]], [r[0], y + 2.98, r[1]], [q[0], y + 2.98, q[1]], 'up', '#8FC1E2'); p.quad([a[0], y + 2.8, a[1]], [b[0], y + 2.8, b[1]], [v[0], y + 2.8, v[1]], [u[0], y + 2.8, u[1]], 'down', '#B9BEC1');
        if (l < 1) for (const t of [0, 0.5]) { const e = 0.035 / l, M = (k, h) => [a[0] + (b[0] - a[0]) * k - (b[1] - a[1]) / l * 0.015, h, a[1] + (b[1] - a[1]) * k + (b[0] - a[0]) / l * 0.015]; p.quad(M(t - e, y + 0.26), M(t + e, y + 0.26), M(t + e, y + 2.8), M(t - e, y + 2.8), far, '#3C4248'); }   // dark mirror strips on the curves
        const n = max(1, Math.round(Math.hypot(r[0] - q[0], r[1] - q[1]) / 0.6)), P = (t, v) => [q[0] + (r[0] - q[0]) * t, v, q[1] + (r[1] - q[1]) * t];
        for (let k = 0; k < n; k++) for (const [u0, u1, c] of [[0, 0.7, '#1E86CC'], [0.7, 1, '#0D4F86']]) p.quad(P((k + u0) / n, y + 2.98), P((k + u1) / n, y + 2.98), P((k + u1) / n, top), P((k + u0) / n, top), far, c, 'light', [1, 1, 0.6, 0.6]);
        block(a, b, 0.5, y - 0.3, top, 0.25);
      });
    },
    // low wall along a line of corners, from y0 (hanging below the floor's edge) up to y1, with a pale rounded top
    curb(pts, y0, y1, t = 0.24) {
      const a = off(pts, t / 2), b = off(pts, -t / 2), O = { solid: false, ao: [0.8, 1] };
      along(pts, (u, v, i) => {
        p.wall(...b[i - 1], ...b[i], y0, y1, PALE, undefined, O); p.wall(...a[i], ...a[i - 1], y0, y1, PALE, undefined, O);
        p.bar([u[0], y1 + 0.04, u[1]], [v[0], y1 + 0.04, v[1]], t * 0.7, 0.05, '#D8D2C6');
        p.quad([a[i - 1][0], y1, a[i - 1][1]], [a[i][0], y1, a[i][1]], [b[i][0], y1, b[i][1]], [b[i - 1][0], y1, b[i - 1][1]], 'up', PALE);
        p.quad([a[i - 1][0], y0, a[i - 1][1]], [a[i][0], y0, a[i][1]], [b[i][0], y0, b[i][1]], [b[i - 1][0], y0, b[i - 1][1]], 'down', PALE);
        block(u, v, t, y0, y1);
      });
      for (const [k, m] of [[0, 1], [pts.length - 1, pts.length - 2]]) p.quad([a[k][0], y0, a[k][1]], [b[k][0], y0, b[k][1]], [b[k][0], y1, b[k][1]], [a[k][0], y1, a[k][1]], [2 * pts[k][0] - pts[m][0], y0, 2 * pts[k][1] - pts[m][1]], PALE, 'tile');
    },
    // floor between a round edge and the line z = zEdge
    fan(pts, zEdge, y, t, color, kind, under = '#A5A6A3') {
      along(pts, ([a, b], [c, d]) => {
        if (abs(a - c) < 0.01) return;
        for (const [h, way, col, k] of [[y, 'up', color, kind], [y - t, 'down', under]]) p.quad([a, h, zEdge], [c, h, zEdge], [c, h, d], [a, h, b], way, col, k);
        const far = abs(b - zEdge) > abs(d - zEdge) ? b : d; cb.floor(min(a, c), min(zEdge, far), max(a, c), max(zEdge, far), y, t);
      });
    },
    // orange bay between two pillars: tile on both ends, floor, low plinths to sit on, a ceiling with two lines of light, black fascia
    bay(x, w, z0, z1, h, top) {
      const a = x - w / 2, b = x + w / 2, l = z1 - z0, m = (z0 + z1) / 2;
      p.flat(a, z0, b, z1, 0.012, true, ORANGE2, 'tile'); for (const u of [a + 0.06, a + w / 3, b - w / 3, b - 0.06]) p.flat(u - 0.03, z0, u + 0.03, z1, 0.024, true, BLACK);
      flat2(a, z0, b, z1, h, '#C46A42', 'domes'); for (const u of [a + 0.35, x, b - 0.35]) g.line(u, z0 + 0.2, u, z1 - 0.2, h - 0.02);
      for (const s of [-1, 1]) {
        kit.box(x + s * (w / 2 - 0.03), h - 0.1, m, 0.1, top - h + 0.1, l, '#26282B', { shade: false, bottom: true, ao: [1, 1] });
        const z = s < 0 ? z0 + 0.07 : z1 - 0.07; kit.box(x, 0, z, w - 0.14, h, 0.14, ORANGE, { kind: 'tile', shade: false, bottom: false });
        for (const u of [-0.5, 0, 0.5]) kit.box(x + u * (w - 0.2), 0, z, u ? 0.2 : 0.07, h, u ? 0.2 : 0.17, BLACK, { shade: false, bottom: false });
      }
      const k = l > 11 ? 3 : 2;
      for (let i = 0; i < k; i++) { const z = z0 + l * (i + 0.5) / k, v = (i % 2 ? -1 : 1) * (w > 2.5 ? 0.45 : 0.25), q = w > 2.5 ? 1.2 : 1.1; kit.box(x + v, 0, z, q, 0.36, 2.2, '#232427', { bottom: false, top: false }); kit.box(x + v, 0.36, z, q + 0.04, 0.09, 2.24, ORANGE, { kind: 'tile', shade: false, bottom: false }); cb.box(x + v, z, q, 2.2, { y: 0, h: 0.45, walk: true }); }
    },
    // Stairs and escalators side by side, hanging free or (base) standing on a floor. units: [offset to the right, width, escalator?];
    // cheeks: [offset, 'stone' or 'steel'].
    bank(x, z, y0, y1, yaw, len, units, cheeks, base) {
      let P; const k = (y1 - y0) / len;
      for (const [o, w, esc] of units) P = p.flight(x + cos(yaw) * o, z + sin(yaw) * o, y0, y1, yaw, esc ? { len, w, rise: 0.2, color: '#4A4C4F', riser: '#36383A', lanes: 1 } : { len, w, color: '#8A8C8A', rails: [], nose: '#B9BBB5' }).P, P.o = o;
      const pt = (u, v, y) => P(u, v - P.o, y), face = (a, b, c, d, v, s, col, kd) => p.quad(pt(a[0], v, a[1]), pt(b[0], v, b[1]), pt(c[0], v, c[1]), pt(d[0], v, d[1]), pt(len / 2, v + s * 99, y0), col, kd, [0.8, 0.8, 1, 1]);
      // a flank in sheets about 1.2 m long between two slopes, a fine joint at each; steel sheets catch the light unevenly
      const panels = (lo, hi, v, s, col, kd, bend = 0) => {
        for (let i = 0, n = Math.round(len / 1.2), U = [...new Set([...Array(n + 1).keys()].map((j) => len * j / n).concat(bend))].sort((a, b) => a - b); i < U.length - 1; i++) {
          const a = U[i], b = U[i + 1], g = col === STEEL ? [0.9, 1.06, 0.97][i % 3] : 1;
          p.quad(pt(a, v, lo(a)), pt(b, v, lo(b)), pt(b, v, hi(b)), pt(a, v, hi(a)), pt(len / 2, v + s * 99, y0), col, kd, [0.8 * g, 0.8 * g, g, g]);
          if (i && a !== bend) face([a - 0.01, lo(a)], [a + 0.01, lo(a)], [a + 0.01, hi(a)], [a - 0.01, hi(a)], v + s * 0.006, s, col === STEEL ? '#6C7073' : '#8A8378');
        }
      };
      for (const [i, [o, m]] of cheeks.entries()) {
        const over = i % (cheeks.length - 1) ? 0.2 : 1.5, st = m === 'stone', t = st ? 0.24 : 0.3, h = st ? 1.1 : 0.95, col = st ? PALE : STEEL, kd = undefined, e = 1, f = e / k, low = (u) => base !== undefined ? base : max(y0, y0 + u * k - e), hi = (u) => y0 + u * k + h;
        for (const s of [-1, 1]) {
          const v = o + s * t / 2;
          if (base !== undefined) { panels(() => base, hi, v, s, st ? col : PALE); if (!st) panels((u) => y0 + u * k, hi, v + s * 0.012, s, STEEL); }
          else { panels((u) => max(y0, y0 + u * k - e), hi, v, s, col, kd, f); const w = v + s * 0.012; face([f, y0], [len, y1 - e], [len, y1 - e + 0.22], [f, y0 + 0.22], w, s, BLACK); }

        }
        const cap = (c, w, dy) => p.bar(pt(0, o, hi(0) + dy), pt(len, o, hi(len) + dy), w, 0.06, c), across = (u, a, b) => p.quad(pt(u, o - t / 2, a), pt(u, o + t / 2, a), pt(u, o + t / 2, b), pt(u, o - t / 2, b), pt(u ? 99 : -99, o, a), col, kd);
        if (st) { cap('#D8D2C6', t * 1.1, 0.05); across(0, y0, hi(0)); across(len, y1 - (base === undefined ? e : 0), hi(len)); }
        else { cap('#17181A', 0.12, 0.06); for (const [u, d, y] of [[0, -1, y0], [len, 1, y1]]) { p.newel(pt, u, d, o, y, y + h, t, col, [0], 0.12, '#17181A'); const c = pt(u + d * 0.49, o, 0); cb.box(c[0], c[2], t, 0.98, { y: y - 0.3, h: h + 0.5, yaw, walk: false }); } }
        if (base === undefined) p.quad(pt(f, o - t / 2, y0), pt(f, o + t / 2, y0), pt(len, o + t / 2, y1 - e), pt(len, o - t / 2, y1 - e), 'down', BLACK);
        for (let j = 0, n = Math.ceil(len / 1.1); j < n; j++) {          // (higher than it looks on the outside: nobody running down vaults over it)
          const c = pt(len * (j + 0.5) / n, o, 0), b = low(len * j / n); cb.box(c[0], c[2], t + 0.04, len / n, { y: b, h: hi(len * (j + 1) / n) - b + over, yaw, walk: false });
        }
      }
    },
    // brick barrels between concrete beams, a tube of light in every second one
    barrels(x0, z0, x1, z1, y, pitch, holes = []) {
      const n = Math.round((x1 - x0) / pitch), w = (x1 - x0) / n, beam = '#8B857A';
      kit.ceiling(x0, z0, x1, z1, y);
      for (let i = 0; i < n; i++) p.pieces(x0 + i * w, z0, x0 + (i + 1) * w, z1, holes, (a, c, b, d) => {
        const m = (a + b) / 2, r = (b - a) / 2 - 0.2;
        if (r < 0.2) return flat2(a, c, b, d, y, beam);
        for (const [u, v] of [[a, a + 0.2], [b - 0.2, b]]) flat2(u, c, v, d, y, beam);
        p.vault(p.arc(m, y, r, 0.6, PI, 0, 6), c, d, [m, y - 3], '#BEB9AE', undefined, 0.9);
        const k = max(1, Math.round((d - c) / 3.1)), e = (d - c) / k;
        for (let j = 0; j <= k; j++) { const z = min(max(c + j * e, c + 0.17), d - 0.17); kit.box(m, y - 0.02, z, b - a - 0.02, 0.62, 0.3, beam, { shade: false, bottom: true, top: false, ao: [1, 0.6] }); if (j < k && (i + j) % 2 === 0) { const q = c + (j + 0.5) * e; kit.box(m, y + 0.3, q, 0.16, 0.08, 1.25, '#FFF9EC', { kind: 'light', shade: false, bottom: true, top: false }); } }
      });
    },
    // shoring: four steel legs, frames and crossed braces
    tower(x, z, y0, y1) {
      const a = 0.75, c = '#B9BDBF', n = 4, h = (y1 - y0 - 0.5) / n;
      for (const s of [-a, a]) for (const t of [-a, a]) { kit.box(x + s, y0, z + t, 0.1, y1 - y0 - 0.2, 0.1, c, { bottom: false }); kit.box(x + s, y0, z + t, 0.3, 0.04, 0.3, '#6A6D70', { shade: false, bottom: false }); }
      for (let i = 0; i < n; i++) { const y = y0 + 0.2 + i * h; for (const s of [-a, a]) { p.bar([x - a, y + h, z + s], [x + a, y + h, z + s], 0.06, 0.06, c); p.bar([x + s, y + h, z - a], [x + s, y + h, z + a], 0.06, 0.06, c); p.bar([x - a, y + (i % 2 ? h : 0), z + s], [x + a, y + (i % 2 ? 0 : h), z + s], 0.05, 0.05, '#D0A13A'); p.bar([x + s, y + (i % 2 ? 0 : h), z - a], [x + s, y + (i % 2 ? h : 0), z + a], 0.05, 0.05, '#D0A13A'); } }
      for (const s of [-0.5, 0.5]) kit.box(x, y1 - 0.2, z + s, 2.4, 0.2, 0.16, '#5E6164', { shade: false, bottom: true });
      for (const t of [-a - 0.12, a + 0.12]) { kit.box(x, y0 + 0.55, z + t, 1.8, 0.16, 0.03, '#E7872B', { shade: false, bottom: true }); kit.box(x + t, y0 + 0.55, z, 0.03, 0.16, 1.8, '#E7872B', { shade: false, bottom: true }); }
      cb.box(x, z, 1.8, 1.8, { y: y0, h: y1 - y0, walk: false });
    },
    // a closed way out: roller shutter under a dark beam, cream ribbed panels round it, facing yaw
    shutter(x, z, yaw) {
      const c = cos(yaw), s = sin(yaw), at = (r, f) => [x + c * r + s * f, z + s * r - c * f], box = (r, f, y, w, h, d, col) => { const [a, b] = at(r, f); kit.box(a, C + y, b, w, h, d, col, { yaw, shade: false, bottom: true }); };
      for (let i = 0; i < 24; i++) box(-4.25 + i * 0.37, 0.03, i > 2 && i < 21 ? 3.05 : 0.6, 0.2, i > 2 && i < 21 ? 0.62 : 3.07, 0.07, '#CFC7B4');
      box(0, 0.08, 2.75, 7, 0.3, 0.16, '#1D1F22'); box(0, 0.03, 0, 6.6, 2.75, 0.06, '#8D9092');
      for (let i = 1; i < 14; i++) box(0, 0.06, i * 0.195, 6.6, 0.03, 0.03, '#6B6E71');
      for (const r of [-3.4, 3.4]) box(r, 0.1, 0, 0.45, 2.75, 0.2, PALE);
      const [a, b] = at(0, 0.1); p.sign('Closed for construction', a, C + 1.7, b, yaw, 2.4, 0.45, { bg: '#D9822B' });
    },
    // The front of the old Eiseman building: three arched windows over panels and square windows, white brick, carved bands. Plain shapes of our own.
    front() {
      const at = (u, t, d) => [u, 5.9 + t, D - 0.02 - d], white = '#E6DCC4', cream = '#D8CAA9', dark = '#B9A67F', frame = '#2E2723', glass = '#39434B', w = 21.7, r = 2.35, Y = 4.85;
      const box = (a, b, c, d, d0, d1, k, kind) => p.strip(at, [[a, b], [c, b]], [[a, d], [c, d]], d0, d1, k, kind), ring = (c, a, b, d, k, n = 10) => p.strip(at, arcPts(c, Y, a, 0, PI, n), arcPts(c, Y, b, 0, PI, n), 0.12, d, k);
      box(-w / 2, 0, w / 2, 8.5, 0, 0.12, white, 'brick');
      for (const c of [-6.1, 0, 6.1]) {
        box(c - r, 0.2, c + r, 2.75, 0.12, 0.14, glass); p.strip(at, [[c - r, 3.8], [c - r, Y], ...arcPts(c, Y, r, PI, PI / 2, 7).slice(1)], [[c + r, 3.8], [c + r, Y], ...arcPts(c, Y, r, 0, PI / 2, 7).slice(1)], 0.12, 0.14, glass);
        for (const x of [-r, -r / 2, 0, r / 2, r]) box(c + x - 0.07, 0.2, c + x + 0.07, 2.75, 0.14, 0.26, frame);
        for (const t of [0.15, 1.45, 2.65]) box(c - r, t, c + r, t + 0.12, 0.14, 0.27, frame);
        for (const x of [-r + 0.07, -0.8, 0.8, r - 0.07]) box(c + x - 0.07, 3.8, c + x + 0.07, abs(x) > 1 ? Y : Y + 2.2, 0.14, 0.26, frame);
        for (const t of [3.75, Y - 0.06, Y + 0.95]) { const k = t > Y ? 2.1 : r; box(c - k, t, c + k, t + 0.11, 0.14, 0.27, frame); }
        ring(c, r + 0.04, r - 0.16, 0.3, frame); ring(c, r + 0.5, r + 0.04, 0.36, white); ring(c, r + 0.62, r + 0.5, 0.42, cream);
        box(c - r - 0.1, 2.85, c + r + 0.1, 3.72, 0.12, 0.34, cream); for (let i = 0; i < 4; i++) { const u = c - r + 0.14 + i * 1.14; box(u, 3.0, u + 1.0, 3.58, 0.34, 0.4, dark); box(u + 0.16, 3.1, u + 0.84, 3.48, 0.4, 0.46, cream); }
        box(c - 0.26, Y + r, c + 0.26, Y + r + 0.72, 0.12, 0.52, cream);
      }
      for (const x of [-3.05, 3.05]) {                                  // narrow piers, carved heads, a standing figure on each
        box(x - 0.5, 0, x + 0.5, Y - 0.5, 0.12, 0.4, white, 'brick'); box(x - 0.6, Y - 0.5, x + 0.6, Y - 0.36, 0.12, 0.5, cream); box(x - 0.52, Y - 0.36, x + 0.52, Y - 0.02, 0.12, 0.5, dark); box(x - 0.66, Y - 0.02, x + 0.66, Y + 0.12, 0.12, 0.58, cream);
        p.strip(at, [[x - 0.34, Y + 0.12], [x - 0.22, Y + 0.95], [x - 0.36, Y + 1.5], [x - 0.12, Y + 1.72]], [[x + 0.34, Y + 0.12], [x + 0.22, Y + 0.95], [x + 0.36, Y + 1.5], [x + 0.12, Y + 1.72]], 0.12, 0.56, cream);
        p.strip(at, arcPts(x, Y + 1.94, 0.19, PI / 2, PI * 1.5, 4), arcPts(x, Y + 1.94, 0.19, PI / 2, -PI / 2, 4), 0.12, 0.6, cream); box(x - 0.5, Y + 2.2, x + 0.5, Y + 2.4, 0.12, 0.55, dark);
        for (const s of [-1, 1]) p.strip(at, [[x + s * 0.3, Y + 1.5], [x + s * 0.95, Y + 1.75]], [[x + s * 0.3, Y + 1.25], [x + s * 1.1, Y + 2.2]], 0.12, 0.45, dark);
      }
      for (const x of [-9.85, 9.85]) {                                  // the big end pilasters with ornament bands and a scroll head
        box(x - 0.95, 0, x + 0.95, 6.5, 0.12, 0.55, white, 'brick');
        for (const t of [0.6, 2.0, 3.4, 4.8]) { box(x - 1, t, x + 1, t + 0.4, 0.55, 0.66, dark); for (let i = 0; i < 5; i++) box(x - 0.86 + i * 0.36, t + 0.08, x - 0.6 + i * 0.36, t + 0.32, 0.66, 0.71, cream); }
        box(x - 1.05, 6.35, x + 1.05, 6.55, 0.12, 0.68, cream); box(x - 0.9, 6.55, x + 0.9, 7.15, 0.12, 0.66, dark);
        for (const s of [-1, 1]) p.strip(at, arcPts(x + s * 0.82, 6.88, 0.34, PI / 2, PI * 1.5, 5), arcPts(x + s * 0.82, 6.88, 0.34, PI / 2, -PI / 2, 5), 0.66, 0.9, cream);
        p.strip(at, [[x - 0.2, 6.6], [x - 0.34, 6.95]], [[x + 0.2, 6.6], [x + 0.34, 6.95]], 0.66, 0.84, cream); box(x - 1.15, 7.15, x + 1.15, 7.35, 0.12, 0.8, cream);
      }
      box(-w / 2, 7.55, w / 2, 7.8, 0.12, 0.5, cream); for (let i = 0; i < 36; i++) box(-w / 2 + 0.15 + i * 0.6, 7.35, -w / 2 + 0.45 + i * 0.6, 7.55, 0.12, 0.44, dark); box(-w / 2, 7.8, w / 2, 8.1, 0.12, 0.8, cream);
    },
  };
  return g;
}
