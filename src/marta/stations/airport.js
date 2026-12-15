// Airport: the end of Red and Gold, raised inside the west end of the Domestic Terminal. One island 174 m long between two
// tracks 13 m apart, a light steel roof, the terminal's plain walls on both sides (it stands inside the building, layout.md).
// Escalators in the island go down to the hall at street level, which runs under the west track to the terminal's west door.
// -z = south (the way the trains come in), +x = west. Heights and the plan of the hall are estimates; the names are plain text.
import { END, BED } from '../parts.js';
import { PI, L, DOTS } from './common.js';
import { helpers } from './five_points.js';

const E = 4.84, W = 9.6, Z = 87, ROOF = 7, M = -8.8, SOFF = -2.6;       // platform edge, outer walls, half the platform, roof, street level (y 26.2), hall ceiling
const HX0 = -4, HX1 = 11.7, HZ0 = -28, HZ1 = -8, FOOT = -24, RUN = 16;  // the hall; the escalators' foot and length
const HOLE = [-2.1, -17, 2.1, HZ1];                                     // where they come up through the island
const CONC = '#B7B2A6', WALL = '#A8A397', FLOOR = '#9E9A90', ROOFC = '#E2E1DB', STEEL = '#C9CBC8', LAMP = '#FFF7E8';

// The way east into the terminal (src/interiors/atl.js): an opening in the hall's east wall, under the east track, through a row of
// gates to the terminal's atrium at the station's outer wall (x = -W).
export const PASSAGE = { x0: -W, z0: -27.6, x1: HX0, z1: -21.6, y: M };

// Where you stand after coming in from the street, in the order of doors.js; yaw = the way you face. The door is in the
// wall 2.3 m behind that point.
export const hall = [{ x: 9.4, y: M, z: -10, yaw: L }];

export default async function build({ p, kit, pause, ...S }) {
  // ------------------------------------------------------------------ tracks, island, the walls and the roof
  for (const s of [-1, 1]) p.tracks(s < 0 ? -W : E, s < 0 ? -E : W, [s * 6.5]);
  p.platform(-E, E, [-E, E], { z: Z, color: FLOOR, kind: 'stone', warn: '#E4BE2C', pale: '#C4BFB3', holes: [HOLE] });
  for (const s of [-1, 1]) {
    p.flat(-E, s > 0 ? Z : -END, E, s > 0 ? END : -Z, -0.3, true, CONC);   // the island's bare ends, behind a railing
    kit.railing(-E, s * Z, E, s * Z, { h: 1.1, color: '#5C6166' });
    p.endWall(s, -W, W, [-6.5, 6.5], ROOF, WALL, 'boards');
  }
  // the terminal round it: walls up to the roof on both sides (no window: the room floats, there is nothing to see)
  for (const s of [-1, 1]) p.wall(s * W, -s * END, s * W, s * END, BED, ROOF, WALL, 'boards', { solid: false });
  p.soffit(-W, -END, W, END, ROOF, ROOFC);
  for (let z = -END + 3; z < END; z += 9) p.bar([-W, ROOF, z], [W, ROOF, z], 0.32, 0.55, STEEL);
  for (const x of [-2.6, 2.6]) p.flat(x - 0.12, -Z, x + 0.12, Z, ROOF - 0.02, false, LAMP, 'light');
  await pause();

  // ------------------------------------------------------------------ signs and boards: every train leaves north from here
  for (const d of [1, -1]) {
    for (const z of [-60, 0, 55]) p.hang('Northbound', d * 2.6, 3.2, z, 0, 1.9, 0.36, ROOF, DOTS.ns, { sub: 'To North Springs or Doraville' });
    for (const z of [-40, 30]) S.boards.push(...p.board(d * 2.6, 3.3, z, 'ns', d, ROOF));
  }
  for (const z of [-75, 15, 75]) p.hang(S.name, 0, 3.6, z, 0, 2.4, 0.45, ROOF);
  p.hang('EXIT   Domestic Terminal', 0, 3.2, -5.5, 0, 2.4, 0.45, ROOF);
  for (const z of [-70, -35, 25, 60]) p.sign(S.name, W - 0.03, 2.4, z, L, 2.4, 0.45, { bg: '#2B2F33' });
  for (const [x, z] of [[0, -50], [0, 40]]) p.bench(x, z, { w: 2.4, yaw: 0 });
  p.bin(-3.3, -30); p.bin(3.3, 20);
  await pause();

  // ------------------------------------------------------------------ escalators down to the hall at street level
  helpers(p, kit).bank(0, FOOT, M, 0, PI, RUN, [[-1, 1.35, 1], [1, 1.35, 1]], [[-1.85, 'steel'], [0, 'steel'], [1.85, 'steel']], M);
  p.guard(...HOLE, 0, 'z1', { color: '#5C6166' });
  const shaft = { solid: false };   // between the hall's ceiling and the island
  p.wall(HOLE[0], HOLE[3], HOLE[0], HOLE[1], SOFF, 0, CONC, undefined, shaft); p.wall(HOLE[2], HOLE[1], HOLE[2], HOLE[3], SOFF, 0, CONC, undefined, shaft);
  p.wall(HOLE[0], HOLE[1], HOLE[2], HOLE[1], SOFF, 0, CONC, undefined, shaft);
  // the hall: a floor, four walls (the street door is in the west one), a plain ceiling with the escalators' hole and lamps
  p.flat(HX0, HZ0, HX1, HZ1, M, true, FLOOR, 'stone'); kit.collider.floor(HX0, HZ0, HX1, HZ1, M, 1);
  p.wall(HX0, HZ1, HX0, HZ0, M, SOFF, WALL, undefined, { open: [[HZ1 - PASSAGE.z1, HZ1 - PASSAGE.z0, M, SOFF]] }); p.wall(HX1, HZ0, HX1, HZ1, M, SOFF, WALL);
  p.wall(HX0, HZ0, HX1, HZ0, M, SOFF, WALL); p.wall(HX1, HZ1, HX0, HZ1, M, SOFF, WALL);
  p.soffit(HX0, HZ0, HX1, HZ1, SOFF, '#CFCBC1', undefined, [HOLE]);
  for (const x of [-2.8, 4, 9]) p.flat(x - 0.1, HZ0 + 1, x + 0.1, HZ1 - 1, SOFF - 0.01, false, LAMP, 'light');
  // fare gates across the hall, between the street door and the escalators
  const g = p.gates(6, -18, 6, 0, M);
  p.fence(6, -18 - g, 6, HZ0, M); p.fence(6, -18 + g, 6, HZ1, M);
  p.tickets(9.4, HZ0 + 0.02, PI, M, 2); p.maps(9.6, HZ1 - 0.02, 0, M);
  p.hang('Trains to Downtown', 2.5, M + 3.1, -22, L, 2.4, 0.45, SOFF, DOTS.ns);
  p.hang('EXIT   Street', 6, M + 3.1, -13, -L, 2.4, 0.45, SOFF);
  // the way into the terminal: floor, walls and ceiling under the east track, gates across it, a sign over it on the hall's side
  const { x0, z0, x1, z1 } = PASSAGE, mid = (z0 + z1) / 2;
  p.flat(x0, z0, x1, z1, M, true, FLOOR, 'stone'); kit.collider.floor(x0, z0, x1, z1, M, 1);
  p.wall(x1, z1, x0, z1, M, SOFF, WALL); p.wall(x0, z0, x1, z0, M, SOFF, WALL);
  p.soffit(x0, z0, x1, z1, SOFF, '#CFCBC1');
  p.flat(-7.9, z0 + 0.6, -7.7, z1 - 0.6, SOFF - 0.01, false, LAMP, 'light');
  p.gates(-6.2, mid, 4, 0, M);
  p.hang('Domestic Terminal  ·  Trains to All Gates', HX0 + 1, M + 3.1, mid, L, 4.2, 0.45, SOFF);
}
