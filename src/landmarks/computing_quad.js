// The two brick buildings round the plaza on Tech Walkway.
// - College of Computing (801 Atlantic Drive): buff brick under a brown brick band, a deep ribbon window on the top
//   floor, and the red brick entrance wedge with its sloped slate roof and the dusty pink chevron screen.
// - Pettit Microelectronics Research Center: two low brick storeys with deep window strips, the blank block beside the
//   entrance, teal-green gabled canopy and skylights; a further floor shows only on the downhill side.
// Photos: Wikimedia Commons categories for both buildings; aerial. Heights are scaled from door widths in the photos.
import { halls, STYLE, PRECAST, METAL, rect, ccw } from './_halls.js';

export const meta = {
  key: 'computing_quad',
  name: 'College of Computing',
  osmIds: ['w42706125', 'w42706129'],
  keepNames: true,
  anchor: [0, -270],
  facts: ['College of Computing, 801 Atlantic Drive', 'Pettit Microelectronics Research Center: clean rooms since the 1980s', 'The Binary Bridge links it to Klaus'],
};

const BUFF = '#CB9C6E', RED = '#A4543F', PINK = '#9C6B72', BRK = '#A5694C', TEAL = '#3E8C8A';
const S = {
  buff: STYLE({ wall: BUFF }), brown: STYLE({ wall: '#A07C62' }), red: STYLE({ wall: RED }), dark: STYLE({ wall: '#6E3027' }),
  cream: STYLE({ wall: '#D9D2C0', surf: PRECAST }), white: STYLE({ wall: '#E6E3DA', surf: PRECAST }), pink: STYLE({ wall: PINK, surf: PRECAST }),
  slate: STYLE({ wall: '#5E6266', surf: METAL }), concrete: STYLE({ wall: '#C6C0B4', surf: PRECAST }),
  small: STYLE({ wall: BUFF, bay: 3.2, sh: 4, n: 1, w: 1.5, sill: 1.0, head: 2.5, frame: 0.2, trim: '#6E3027', glass: '#2A3238' }),
  ribbon: STYLE({ wall: BUFF, bay: 3, sh: 4, n: 1, w: 3, sill: 0.02, head: 4, mull: 1.5, trim: '#6A3A3A', glass: '#222A30', lit: 0.4 }),
  screen: STYLE({ wall: PINK, surf: PRECAST, bay: 1.47, sh: 1.6, n: 1, w: 1.3, sill: 0.1, head: 1.5, trim: PINK, glass: '#4F6E86', lit: 0.5 }),
  doors: STYLE({ wall: '#6A2F33', surf: PRECAST, bay: 1.47, sh: 3.4, n: 1, w: 1.2, sill: 0.08, head: 3.2, trim: '#6A2F33', glass: '#26313A', lit: 1 }),
  // Pettit
  brk: STYLE({ wall: BRK }), strip: STYLE({ wall: BRK, bay: 3, sh: 3, n: 1, w: 3, sill: 0.02, head: 3, mull: 1.5, trim: '#2E4A4A', glass: '#3F6F6E', lit: 0.35 }),
  down: STYLE({ wall: BRK, bay: 6, sh: 8.5, n: 1, w: 2.6, sill: 4.2, head: 6.2, frame: 0.08, trim: '#2E4A4A', glass: '#3F6F6E' }),
  teal: STYLE({ wall: TEAL, surf: METAL }), tealEnd: STYLE({ wall: '#9CC3C4', surf: METAL }), frame: STYLE({ wall: '#2F6B69', surf: PRECAST }),
};

function coc(ctx, h) {
  const LOW = -3, F1 = 7.4, F2 = 11.4, F3 = 15.4, BAND = 17.6, DECK = 19, TOP = 19.6;
  const r = [-26.6, -292.2, -25.9, -322.5, -27.6, -324.3, -28.3, -326.7, -27.3, -329.8, -25.7, -331.1, -25.6, -334.7, 38.6, -333.2,
    38.3, -321.2, 31.6, -321.4, 31.2, -303.4, 18.8, -303.7, 18.1, -271.2, -5, -271.3, -13.4, -279.8, -13.4, -291.9];
  const last = r.length / 2 - 1, court = (i) => i === last || i === last - 1;          // the two walls on the sunken court
  const hidden = (i) => i === last - 2;                                                 // diagonal behind the wedge
  h.prism(r, LOW, F1, (i) => (court(i) ? S.buff : S.small), F1 - 4);
  h.prism(r, F1, F2, (i) => (court(i) ? S.ribbon : S.small));
  h.prism(r, F2, F3, S.small);
  h.band(r, F3, BAND, 1, 11, 2.1, (i, L) => (L < 4 || hidden(i) ? null : S.ribbon), S.buff);
  h.prism(r, BAND, TOP, S.brown);
  h.roof(r, DECK, { h: 0.6, t: 0.5, cope: '#D9D2C0', hex: '#9A958B' });
  h.collide(r, DECK, LOW);
  const P = (i) => [r[i * 2], r[i * 2 + 1]], len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (const i of [last, last - 1, last - 3]) {                                         // court walls and the south front
    const a = P(i), b = P((i + 1) % (last + 1)), L = len(a, b), n = Math.round(L / 3.2);
    if (court(i)) h.slab(a, b, 0, L, F2 - 0.55, F2, 0, 0.14, S.white);                  // white lintel over the ribbon
    for (let j = 0; j < n; j++) {                                                       // white tile in a dark brick square
      const s = (L * (j + 0.5)) / n;
      h.slab(a, b, s - 0.42, s + 0.42, F2 + 2.75, F2 + 3.55, 0, 0.12, S.dark);
      h.slab(a, b, s - 0.2, s + 0.2, F2 + 2.97, F2 + 3.37, 0.12, 0.24, S.white);
    }
  }
  const door = (a, b, y) => h.facade(a, b, y, y + 3.4, S.doors);
  door([-13.55, -280.3], [-13.55, -284.8], 3.7);                                       // court level
  door([-2.3, -271.2], [-5.2, -271.2], F1 - 0.2);                                       // off the end of the bridge
  for (const [x, z, w, d] of [[8, -318, 5, 4], [20, -316, 4, 7], [-8, -296, 3, 3]]) h.solid(rect(x - w, x + w, z - d, z + d), DECK, DECK + 2.6, S.concrete);

  // ---- the entrance wedge: A -> B is the front, split where the brown band ends
  const A = [-11.6, -267.5], B = [-17.3, -273.5], L = len(A, B), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, nx = uz, nz = -ux;
  const at = (s, d) => [A[0] + ux * s + nx * d, A[1] + uz * s + nz * d], SP = 2.9;       // SP: the plain brick part with the letters
  const w = [-5.2, -280, -5.2, -271.6, -10.2, -267.5, ...A, ...at(SP, 0), ...B, -17.3, -274.9, -9, -283.2];
  const yAt = (x, z) => TOP + 4.6 * (1 - ((x - A[0]) * ux + (z - A[1]) * uz) / L);
  const FRONT = 4, HEAD = 17.2;
  h.prism(w, LOW, HEAD, (i) => (i === FRONT ? null : S.red));
  h.tilt(w, HEAD, yAt, (i) => (i >= FRONT && i < 7 ? S.brown : S.red), S.slate);
  h.use(S.cream);
  for (let i = 2; i < 7; i++) {                                                         // coping along the slope
    const a = [w[i * 2], w[i * 2 + 1]], b = [w[i * 2 + 2], w[i * 2 + 3]];
    h.beam([a[0], yAt(...a) + 0.1, a[1]], [b[0], yAt(...b) + 0.1, b[1]], 0.6);
  }
  h.beam([-5.2, yAt(-5.2, -271.6) + 0.1, -271.6], [-10.2, yAt(-10.2, -267.5) + 0.1, -267.5], 0.6);
  // recessed opening: brick jambs, glass wall, doors, then the pink frame with eight pairs of chevron bars
  const s0 = SP + 0.35, s1 = L - 0.75, D = -1.5, y0 = F1 + 0.05, YB = y0 + 3.4;
  h.slab(A, B, SP, s0, LOW, HEAD, D, 0, S.red); h.slab(A, B, s1, L, LOW, HEAD, D, 0, S.red);
  h.slab(A, B, s0, s1, HEAD - 0.25, HEAD, D, 0, S.brown);
  h.facade(at(s0, D), at(s1, D), YB, HEAD, S.screen);
  h.facade(at(s0, D + 0.3), at(s1, D + 0.3), y0, YB, S.doors);
  h.slab(A, B, s0, s1, YB, YB + 0.75, D, 0.35, S.pink);
  for (const [a, b] of [[s0, s0 + 0.2], [s1 - 0.2, s1], [(s0 + s1) / 2 - 0.1, (s0 + s1) / 2 + 0.1]]) h.slab(A, B, a, b, YB + 0.75, HEAD - 0.25, 0, 0.2, S.pink);
  h.slab(A, B, s0, s1, HEAD - 0.45, HEAD - 0.25, 0, 0.2, S.pink);
  h.use(S.pink);
  for (let i = 0; i < 8; i++) for (const side of [s0 + 0.1, s1 - 0.1]) {
    const y = YB + 0.95 + i * 0.6, m = at((s0 + s1) / 2, 0.1), q = at(side, 0.1);
    h.beam([m[0], y, m[1]], [q[0], Math.min(HEAD - 0.35, y + 1.15), q[1]], 0.13);
  }
  h.sign('COLLEGE OF COMPUTING', A, B, 0.22, F1 + 4.1, 0.155, S.red);
  h.sign('801', A, B, 1.1, F1 + 3.4, 0.3, S.red);
  const step = h.slab(A, B, s0 - 0.4, s1 + 0.3, F1 - 1.5, F1 + 0.05, D, 1.7, S.concrete);
  h.collide(step, F1 + 0.05, F1 - 1.5); ctx.treeless.push(new Float32Array(step));
  h.collide([-5.2, -280, -5.2, -271.6, -10.2, -267.5, ...A, ...at(s0, 0), ...at(s0, D + 0.3), ...at(s1, D + 0.3), ...at(s1, 0), ...B, -17.3, -274.9, -9, -283.2], TOP, LOW);
}

function pettit(ctx, h) {
  const LOW = -5, G = 8.4, DECK = 17.6, r = [27.5, -248.6, 27.3, -218.8, 25, -218.6, 24.9, -212.7, 21.9, -212.6, 21.7, -180.5, -5.1, -180.3, -29.6, -180.1,
    -29.5, -186.1, -32.5, -186.1, -32.3, -227.4, -29.1, -227.5, -29.1, -233.5, -9.7, -233.4, -9.7, -241.1, -9.7, -248.9];
  const glass = (i, L, nx) => (L < 4 || (i >= 13 && nx < 0) ? null : S.strip);
  h.prism(r, LOW, G, (i, L, nx, nz) => (nx > 0.5 || nz < -0.5 ? S.down : S.brk), G - 8.5);
  h.band(r, G, G + 3, 1.2, 7.5, 1.3, glass, S.brk);
  h.prism(r, G + 3, G + 4.6, S.brk);
  h.band(r, G + 4.6, G + 7.6, 1.2, 7.5, 1.3, glass, S.brk);
  h.prism(r, G + 7.6, DECK + 0.6, S.brk);
  h.roof(r, DECK, { h: 0.6, cope: '#B9A78F', hex: '#8F8A80' });
  h.collide(r, DECK, LOW);
  h.sign('JOSEPH MAYO PETTIT', [-32.5, -186.1], [-32.3, -227.4], 30, G + 8.7, 0.36, S.brk);
  h.sign('MICROELECTRONICS RESEARCH CENTER', [-32.5, -186.1], [-32.3, -227.4], 28.5, G + 8.1, 0.3, S.brk);

  // blank block on the plaza, the raised bay with the glazed gable behind it, roof skylights
  h.block(rect(-17.6, -1.6, -256, -241.1), LOW, 13.2, S.brk, { h: 0.3, cope: '#B9A78F', hex: '#8F8A80' });
  const bay = rect(-9.7, -0.5, -247.5, -236.5);
  h.prism(bay, DECK - 5, DECK + 2, S.brk); h.collide(bay, DECK + 2, DECK - 5);
  const G4 = (x0, x1, z0, z1, ew) => (ew ? [[x0, z1], [x0, z0], [x1, z0], [x1, z1]] : [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
  h.gable(G4(-10, -0.2, -247.8, -236.2, true), DECK + 2, 2.6, S.teal, S.tealEnd);
  for (const [x0, x1, z0, z1, ew] of [[-9, -4.4, -224, -198, false], [-24, -9.4, -210, -206, true]]) {
    h.solid(rect(x0 + 0.2, x1 - 0.2, z0 + 0.2, z1 - 0.2), DECK, DECK + 0.8, S.frame);
    h.gable(G4(x0, x1, z0, z1, ew), DECK + 0.8, 1.3, S.teal, S.tealEnd);
  }
  h.solid(rect(8, 20, -222, -210), DECK, DECK + 2.4, S.concrete);

  // entrance canopy: gable end to the plaza on two brick-based posts, doors at the back
  const gnd = 7.85, cx0 = -27.5, cz0 = -240.9, cz1 = -234.2, E = gnd + 3.1;
  h.gable(G4(cx0, -9.8, cz0, cz1, true), E, 1.9, S.teal, S.tealEnd);
  for (const z of [cz0, cz1]) h.slab([cx0, z], [-9.8, z], 0, 17.7, E - 0.3, E, -0.12, 0.12, S.frame);
  h.slab([cx0, cz1], [cx0, cz0], 0, cz1 - cz0, E - 0.3, E, -0.12, 0.12, S.frame);
  for (const x of [cx0 + 0.5, -19]) for (const z of [cz0 + 0.5, cz1 - 0.4]) {
    h.solid(rect(x - 0.35, x + 0.35, z - 0.35, z + 0.35), gnd - 1, gnd + 1, S.brk, { walkable: false });
    h.solid(rect(x - 0.13, x + 0.13, z - 0.13, z + 0.13), gnd + 1, E, S.frame, { walkable: false });
  }
  ctx.treeless.push(new Float32Array(rect(cx0 - 1, -9, cz0, cz1)));
  h.facade([-9.85, -234.6], [-9.85, -240.4], gnd - 0.2, gnd + 2.9, S.entry);
}
S.entry = STYLE({ wall: '#2F6B69', surf: PRECAST, bay: 1.45, sh: 3.1, n: 1, w: 1.2, sill: 0.1, head: 2.8, trim: '#2F6B69', glass: '#2B4A50', lit: 1 });

export async function build(ctx) {
  const h = halls(ctx, meta.key);
  coc(ctx, h);
  pettit(ctx, h);
  return h.finish();
}
