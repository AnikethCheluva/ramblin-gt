// Howey Physics and Boggs Chemistry: blank 1960s brick with low wings.
// - Howey: a seven-level tower at the west end of the H block, a three-storey ribbon-window wing east of it, and the
//   lecture wing on Tech Walkway with its recessed entrance behind brick piers under a concrete beam.
// - Boggs: brick panels between pilasters with precast ledges, paired white-framed windows, four blank corner towers
//   and a one-storey south annex beside the Ferst Center.
// Photos: Wikimedia Commons categories for both buildings; aerials. Where the tower ends was read from a north photo.
import { halls, STYLE, PRECAST, METAL, rect, ccw } from './_halls.js';

export const meta = {
  key: 'science_halls',
  name: 'Howey Physics Building',
  osmIds: ['r3178624', 'r3178624_1', 'w88636657'],
  keepNames: true,
  anchor: [-110, -306],
  facts: ['Howey Physics: tower, laboratory wing and lecture halls', 'Boggs: the chemistry building beside the Ferst Center'],
};

const RED = '#A15D47', DARK = '#262D33', CAP = { cope: '#B5B0A4', hex: '#8F8A80', t: 0.3 };
const S = {
  red: STYLE({ wall: RED }), beam: STYLE({ wall: '#B5B0A4', surf: PRECAST }), ledge: STYLE({ wall: '#BDB8AC', surf: PRECAST }), duct: STYLE({ wall: '#B9BEC2', surf: METAL }),
  ribbon: STYLE({ wall: RED, bay: 6, sh: 4.1, n: 1, w: 6, sill: 1.5, head: 3.1, mull: 1.5, trim: '#4A4440', glass: DARK }),
  top: STYLE({ wall: RED, bay: 4, sh: 4, n: 1, w: 0.9, sill: 1.1, head: 2.9, frame: 0.07, trim: '#CFCABF', glass: DARK }),
  slot: STYLE({ wall: '#5E3A2E', bay: 3, sh: 40, n: 1, w: 1.2, sill: 1, head: 38, mull: 0.6, trim: '#3B2A24', glass: DARK, lit: 0 }),
  recess: STYLE({ wall: '#5E3A2E' }),
  entry: STYLE({ wall: RED, bay: 4, sh: 3.4, n: 1, w: 2.8, sill: 0.08, head: 2.9, mull: 0.95, frame: 0.07, trim: '#4A4440', glass: DARK, lit: 0.9 }),
  link: STYLE({ wall: RED, bay: 3.5, sh: 4, n: 1, w: 3.2, sill: 0.1, head: 2.9, mull: 1.05, frame: 0.07, trim: '#E4E1D8', glass: DARK, lit: 0.9 }),
  clere: STYLE({ wall: '#B5B0A4', surf: PRECAST, bay: 4, sh: 3, n: 1, w: 2.6, sill: 1.0, head: 2.3, mull: 1.3, trim: '#4A4440', glass: DARK }),
  pair: STYLE({ wall: RED, bay: 3.3, sh: 4.05, n: 2, w: 0.85, gap: 0.3, sill: 0.95, head: 2.85, frame: 0.08, trim: '#E4E1D8', glass: '#33404B' }),
  wide: STYLE({ wall: RED, bay: 3.2, sh: 4.05, n: 1, w: 2.4, sill: 0.8, head: 2.9, frame: 0.1, mull: 1.2, trim: '#E4E1D8', glass: '#33404B', sp: 0.5 }),
};

function howey(ctx, h) {
  const LOW = 0, FL = 8, TOP = 32.8, E = 20.3;
  // ---- tower, with stair shafts 3 m over the roof and dark slots beside them
  const t = [-146.9, -329.2, -125, -328.7, -125.2, -282, -147.9, -282.5, -147.7, -292, -155.9, -294.2, -155.8, -301.9, -154.3, -303.3,
    -154.2, -311.4, -155.5, -312.9, -155.4, -320.5, -146.9, -320.5];
  const TF = TOP - 4;
  h.prism(t, LOW, E, S.red);
  h.prism(t, E, TF, (i, L, nx) => (nx > 0.9 ? S.ribbon : S.red), E - 0.6);
  h.prism(t, TF, TOP, (i, L, nx) => (nx > 0.9 ? S.ribbon : L > 6 ? S.top : S.red));
  h.prism(t, TOP, TOP + 0.6, S.red);
  h.roof(t, TOP, CAP); h.collide(t, TOP, LOW);
  const shaft = (x0, x1, z0, z1, y = TOP + 3) => h.block(rect(x0, x1, z0, z1), LOW, y, S.red, { h: 0.3, ...CAP });
  shaft(-133.5, -128, -287, -280.8); shaft(-130.6, -124.2, -330.4, -324.5); shaft(-157, -151.5, -311, -303.6, TOP + 1);
  h.facade([-126.1, -281.85], [-127.9, -281.9], FL, TOP - 0.5, S.slot); h.facade([-133.6, -282.02], [-135.2, -282.06], FL, TOP - 0.5, S.slot);
  h.facade([-132.4, -329.05], [-130.7, -329], 4, TOP - 0.5, S.slot);
  for (const z of [-294.4, -302.9, -311.1, -319.6]) h.facade([-156.05, z], [-156.05, z - 0.6], 2, TOP, S.recess);   // brick recesses on the west face
  h.solid(rect(-146, -134, -320, -309), TOP, TOP + 2.6, S.beam); h.solid(rect(-144, -138, -306, -299), TOP, TOP + 1.8, S.duct);

  // ---- three-storey wing: ribbon windows on every side, a lower strip with the colonnade along the south
  const e = [-125, -328.7, -94.8, -328.1, -94.9, -321.5, -93, -317.7, -93, -313.3, -96.1, -313.3, -96.3, -298.8, -93.1, -298.8, -93.1, -294.5, -96.4, -294.5, -96.2, -287.5, -125, -288];
  h.prism(e, LOW, E + 0.6, (i, L) => (L > 6 ? S.ribbon : S.red), FL);
  h.roof(e, E, CAP); h.collide(e, E, LOW);
  h.block(rect(-116, -100, -318, -300), E, E + 3, S.red, { h: 0.3, ...CAP });
  const a = [-96, -281.3], b = [-118.4, -281.8], lowTop = 14.8, BEAM = FL + 3.2;
  h.prism(rect(-118.4, -96, -288, -284.4), LOW, BEAM, S.entry, FL); h.collide(rect(-118.4, -96, -288, -284.4), BEAM, LOW);
  const strip = ccw([-118.4, -288, -96, -287.5, ...a, ...b]);
  h.use(S.beam); h.cap(strip, BEAM, false);
  h.prism(strip, BEAM, lowTop + 0.6, S.red); h.roof(strip, lowTop, CAP); h.collide(strip, lowTop, BEAM);
  h.slab(a, b, 0, 22.4, BEAM, BEAM + 0.6, -0.1, 0.5, S.beam);
  for (const r of h.ribs(a, b, 5, LOW, BEAM, 0.8, 0.8, S.red, -0.5)) h.collide(r, BEAM, LOW, { walkable: false });

  // ---- lecture wing: blank blocks at both ends, the recessed entrance between them
  const W0 = -81.8, T2 = 17.3, MID = 15.2, N = -322.4, SO = -287.9, floor = 8.45, B2 = 11.7;
  h.block(ccw([W0, -338.3, -58.4, -338.4, -58.5, N, W0, N]), LOW, T2, S.red, CAP);
  const south = ccw([W0, SO, -59, SO, -59.8, -272, -82.3, -272.6]);
  h.block(south, LOW, T2, S.red, CAP);
  h.sign('PHYSICS BUILDING', [-59.8, -272], [-82.3, -272.6], 10, 14.6, 0.55, S.red);
  const mid = rect(W0, -59.1, N, SO);
  h.prism(mid, B2, MID, (i) => (i === 1 ? S.clere : S.red)); h.roof(mid, MID, { h: 0, ...CAP }); h.collide(mid, MID, B2);
  const inner = rect(W0, -62.2, N, SO);
  h.prism(inner, LOW, B2, (i) => (i === 1 ? S.entry : S.red), floor); h.collide(inner, B2, LOW);
  h.use(S.beam); h.cap(rect(-62.3, -59.1, N, SO), B2 - 0.1, false);
  const p = [-59.1, N], q = [-59.1, SO], Lm = SO - N;
  h.collide(h.slab(p, q, 0.1, Lm - 0.1, B2 - 0.1, B2 + 0.55, 0, 2.7, S.beam), B2 + 0.55, B2 - 0.1);
  h.solid(rect(-62.2, -57, N, SO), LOW, floor, S.beam);
  // brick piers, every 4 m; the one at z -304 is wider (it carries a campus plaque)
  for (let i = 0; i < 9; i++) {
    const z = N + 2.35 + i * 4, wide = Math.abs(z + 304.05) < 2, c = wide ? -304.05 : z, w = wide ? 0.95 : 0.45;
    h.solid(rect(-59.2, -57.6, c - w, c + w), LOW, B2 - 0.1, S.red, { walkable: false });
    h.solid(rect(-59.3, -58.5, c - 0.45, c + 0.45), B2 + 0.55, MID + 0.5, S.red, { walkable: false });
  }
  for (const [z0, z1] of [[-320.5, -307.2], [-303.1, -289]]) h.solid(rect(-54.3, -53.8, z0, z1), LOW + 4, floor + 0.55, S.red);
  ctx.treeless.push(new Float32Array(rect(-60, -53, N, SO)));
}

function boggs(ctx, h) {
  const LOW = 2, F0 = 8.4, TOP = F0 + 4 * 4.05 + 0.1;
  const c = [[-249.7, -147.7], [-208.6, -147], [-209.9, -73.4], [-251, -73.6]], r = c.flat();
  for (let i = 0; i < 4; i++) {
    const a = c[i], b = c[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (s) => [a[0] + ((b[0] - a[0]) * s) / L, a[1] + ((b[1] - a[1]) * s) / L];
    const run = (s0, s1, st) => h.facade(at(s0), at(s1), LOW, TOP + 0.6, st, F0);
    if (i % 2 === 0) {                                                                    // short sides
      if (i === 2) run(7.5, L - 7.5, S.pair);
      else { run(7.5, 11.5, S.wide); run(11.5, L - 11.5, S.red); run(L - 11.5, L - 7.5, S.wide); }
      continue;
    }
    run(7.5, 17.5, S.pair); run(L - 17.5, L - 7.5, S.pair);
    run(17.5, L - 17.5, S.red);
    const n = 6, w = (L - 35) / n;
    for (let j = 0; j <= n; j++) {
      const s = 17.5 + j * w;
      h.slab(a, b, s - 0.4, s + 0.4, LOW, TOP + 0.6, 0, 0.5, S.red);
      if (j < n) for (let f = 1; f < 4; f++) h.slab(a, b, s + 0.4, s + w - 0.4, F0 + f * 4.05 + 2.7, F0 + f * 4.05 + 3.1, 0, 0.3, S.ledge);
    }
  }
  h.roof(r, TOP, CAP); h.collide(r, TOP, LOW);
  // corner stair towers, one precast band each
  for (const [x, z] of [[-246.3, -144.1], [-212.1, -143.5], [-213.5, -76.9], [-247.4, -77.1]]) {
    const o = rect(x - 4.2, x + 4.2, z - 4.2, z + 4.2), TT = TOP + 4;
    h.block(o, LOW, TT, S.red, { h: 0.4, ...CAP });
    for (let i = 0; i < 4; i++) h.slab([o[i * 2], o[i * 2 + 1]], [o[(i * 2 + 2) % 8], o[(i * 2 + 3) % 8]], 0, 8.4, TOP - 1.2, TOP - 0.2, 0, 0.16, S.ledge);
  }
  h.sign('GILBERT H. BOGGS', [-250.5, -139.9], [-250.5, -148.3], 1.2, 18.3, 0.38, S.red);
  h.sign('CHEMISTRY BUILDING', [-250.5, -139.9], [-250.5, -148.3], 0.9, 17.7, 0.38, S.red);
  for (const [x, z, w, d, y, st] of [[-232, -125, 5, 12, 2.4, S.beam], [-222, -112, 3, 16, 1.6, S.duct], [-239, -104, 3, 12, 1.8, S.duct], [-228, -92, 6, 4, 2.8, S.beam]]) h.solid(rect(x - w, x + w, z - d, z + d), TOP, TOP + y, st);
  h.facade([-227, -73.35], [-231, -73.35], 12.1, 15.5, S.entry);                        // south door, from the lawn path
  h.facade([-208.85, -134.2], [-208.8, -130.6], 7.2, 10.4, S.entry);                    // parking-lot door

  // ---- one-storey south annex: a glazed link, then brick with paired windows
  const AT = 14.6;
  h.block(rect(-219, -195.6, -73.4, -66), LOW, AT - 0.7, (i) => (i === 1 || i === 3 ? S.link : S.red), { h: 0.3, v0: AT - 4, ...CAP });
  h.block(ccw([-221, -66, -195.5, -66, -195.9, -35.1, -221.4, -35.5]), LOW, AT, S.pair, { v0: AT - 4.05, ...CAP });
}

export async function build(ctx) {
  const h = halls(ctx, meta.key);
  howey(ctx, h);
  boggs(ctx, h);
  return h.finish();
}
