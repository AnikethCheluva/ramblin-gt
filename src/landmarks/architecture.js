// Architecture East (1952) and West (1980) on the lawn north of Crosland.
// - East: one low modernist storey to the south, thin white roof slab, plain red brick, a black-framed glass entrance
//   beside a white marble panel; a link on white columns you can walk under; a taller studio bar to the north.
// - West: an exposed concrete frame, free-standing columns outside ribbon glass, deep beams, recessed ground floor,
//   and the concrete bridge that joins it to the bar.
// Photos: Wikimedia Commons, Category:Architecture_Building_(Georgia_Institute_of_Technology); aerial. The height of
// the north bar is inferred from one photo of the court.
import { halls, STYLE, PRECAST, METAL, rect, side, inset, circle } from './_halls.js';

export const meta = {
  key: 'architecture',
  name: 'College of Design',
  osmIds: ['w42829998', 'w179220688'],
  keepNames: true,
  anchor: [160, -145],
  facts: ['Architecture East, 1952: one of the first modernist buildings on campus', 'Architecture West, 1980: the whole frame stands outside the glass'],
};

const RED = '#B8745A', CON = '#B9B3A7', BLACK = '#23272A', GL = '#2E3B42';
const S = {
  red: STYLE({ wall: RED }), white: STYLE({ wall: '#E3E1DA', surf: PRECAST }), marble: STYLE({ wall: '#EFEDE8', surf: PRECAST }),
  glass: STYLE({ wall: BLACK, surf: PRECAST, bay: 1.55, sh: 2, n: 1, w: 1.55, sill: 0, head: 2, frame: 0.05, mull: 1.55, trim: BLACK, glass: GL, lit: 0.7 }),
  door: STYLE({ wall: BLACK, surf: PRECAST, bay: 1.1, sh: 2.5, n: 1, w: 0.95, sill: 0.1, head: 2.4, frame: 0.08, trim: '#D8D8D4', glass: GL, lit: 1 }),
  clere: STYLE({ wall: RED, bay: 2, sh: 2, n: 1, w: 2, sill: 0, head: 2, frame: 0.06, mull: 1, trim: '#D5D4CE', glass: '#3C4C54' }),
  studio: STYLE({ wall: RED, bay: 6.2, sh: 3.7, n: 1, w: 5, sill: 0.9, head: 3.1, frame: 0.07, mull: 1.25, trim: '#DDDBD4', glass: '#3C4C54' }),
  con: STYLE({ wall: CON, surf: PRECAST }), rib: STYLE({ wall: '#A49C90', surf: METAL }),
  ribbon: STYLE({ wall: '#A49C90', surf: METAL, bay: 3, sh: 4.2, n: 1, w: 3, sill: 1.2, head: 3.5, mull: 1.5, frame: 0.06, trim: '#2A2F32', glass: '#4A5C68', lit: 0.45 }),
  ground: STYLE({ wall: '#C0BAAE', surf: PRECAST, bay: 6, sh: 4, n: 1, w: 5, sill: 0.1, head: 3, mull: 1.25, frame: 0.07, trim: '#2A2F32', glass: '#34434B', lit: 0.7 }),
  pent: STYLE({ wall: '#9C988F', surf: METAL }),
};

function east(ctx, h) {
  const LOW = -9, F = 0.12, T = 5.9, X0 = 158.9, X1 = 198.7, ZS = -115.8, ZN = -131, roof = { h: 0, hex: '#E6E5E0' };
  // ---- south wing: walls by parts, west to east along the front
  const south = side.s(X0, X1, ZS), L = X1 - X0, at = (x) => X1 - x;                      // at(x): metres along the front
  const run = (x0, x1, y0, y1, st, d = 0) => h.plate(...south, at(x1), at(x0), y0, y1, st, d);
  run(173.5, X1, LOW, T, S.red); run(166, 167.3, LOW, T, S.red); run(X0, 160.2, LOW, T, S.red); run(160.2, 166, LOW, T, S.red);
  h.facade(...side.n(X0, X1, ZN), LOW, T, S.red); h.facade(...side.w(X0, ZN, ZS), LOW, T, S.red); h.facade(...side.e(X1, ZN, ZS), LOW, T, S.red);
  run(182, X1 - 0.4, T - 2, T, S.clere, 0.12); h.plate(...side.e(X1, ZN, ZS), 0.4, 14.8, T - 2, T, S.clere); h.plate(...side.n(X0, X1, ZN), 17, 39, T - 2, T, S.clere);
  run(160.4, 165.8, F + 3, T, S.glass, 0.12);                                             // ribbon window over the marble
  h.slab(...south, at(166.1), at(160), F + 0.6, F + 3, 0, 0.3, S.marble);
  // entrance: glass set back between the brick ends
  const e = -117.1;
  h.facade(...side.s(167.3, 173.5, e), F, T, S.glass); h.plate(...side.s(167.3, 173.5, e), 0.9, 5.3, F, F + 2.5, S.door);
  h.facade([167.3, e], [167.3, ZS], LOW, T, S.red); h.facade([173.5, ZS], [173.5, e], LOW, T, S.red);
  h.solid(rect(167.3, 173.5, e, ZS + 1.4), LOW, F + 0.02, S.con);
  const plan = [X0, ZN, X1, ZN, X1, ZS, 173.5, ZS, 173.5, e, 167.3, e, 167.3, ZS, X0, ZS];
  h.collide(plan, T + 0.45, LOW);
  h.use(S.white); h.box(rect(X0 - 0.8, X1 + 0.8, ZN - 0.8, ZS + 0.8), T, T + 0.4); h.cap(rect(X0 - 0.8, X1 + 0.8, ZN - 0.8, ZS + 0.8), T, false);
  const can = rect(159.9, 174.4, -119, ZS + 2.2);                                         // thicker slab over the entrance
  h.use(S.white); h.box(can, T + 0.15, T + 0.75); h.cap(can, T + 0.15, false); h.collide(can, T + 0.75, T);
  h.sign('ARCHITECTURE', ...south, at(179.4), F + 2.9, 0.42, S.red, '#1E2022');
  h.solid(rect(176.5, 180, -127.5, -125), T + 0.4, T + 1.5, S.pent);

  // ---- link, one storey up on white columns
  const under = 1, link = rect(163.8, 174.8, -157, ZN);
  h.prism(link, under, T, (i) => (i === 1 || i === 3 ? S.red : null)); h.use(S.white); h.cap(link, under, false);
  h.plate(...side.e(174.8, -157, ZN), 2, 22, T - 2, T, S.clere);
  h.use(S.white); h.box(rect(163.2, 175.4, -157, ZN - 0.8), T, T + 0.4); h.cap(rect(163.2, 175.4, -157, ZN - 0.8), T, false);
  h.collide(link, T + 0.4, under);
  for (let z = -152; z < -133; z += 5.3) for (const x of [164.4, 174.2]) h.solid(rect(x - 0.22, x + 0.22, z - 0.22, z + 0.22), LOW, under, S.white, { walkable: false });

  // ---- north bar: studios on four levels, the lowest one open to the downhill side only
  const TOP = 9.2, bar = [154.2, -171.8, 218.6, -171.6, 218.5, -155.9, 210.8, -155.9, 210.9, -160.6, 184, -160.8, 184, -156.6, 154, -157];
  h.prism(bar, LOW, TOP + 0.3, (i, len) => (len > 20 ? S.studio : S.red), TOP - 14.9);
  h.roof(bar, TOP, { h: 0.3, t: 0.4, cope: '#E3E1DA', hex: '#E6E5E0' }); h.collide(bar, TOP, LOW);
  h.slab([154.2, -171.8], [218.6, -171.6], -0.5, 64.9, TOP, TOP + 0.35, 0, 0.6, S.white);
  h.plate([175.5, -156.7], [164, -156.9], 4, 7.3, -2.2, 0.4, S.door, 0.15);               // from the court, under the link
  h.solid(rect(161, 168, -170, -162), TOP, TOP + 2.6, S.red); h.solid(rect(196, 200, -168, -165), TOP, TOP + 1.2, S.pent);
}

function west(ctx, h) {
  const F = -1.8, LOW = -8, SH = 4.2, EAVE = F + 2 * SH + 3.5, TOP = F + 13;
  const r = [90.2, -177.3, 146.4, -177.2, 146.4, -158.2, 136.6, -158.2, 136.4, -140.4, 89.8, -140.5];
  const wall = inset(r, 1.7), base = inset(r, 3.6);
  h.prism(base, LOW, F + SH, S.ground, F); h.collide(base, F + SH, LOW);
  h.use(S.con); h.cap(wall, F + SH - 0.3, false);
  h.prism(wall, F + SH - 0.3, EAVE + 0.3, S.ribbon, F + SH); h.collide(wall, TOP, F + SH - 0.3);
  // roof edge: a deep concrete band on the outline with beam ends under it
  const band = inset(r, 0.5);
  h.prism(band, EAVE + 0.1, TOP, S.con); h.use(S.con); h.cap(band, EAVE + 0.1, false);
  h.roof(band, TOP - 0.5, { h: 0.5, t: 0.4, cope: CON, hex: '#8C867C' });
  const n = r.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = [r[i * 2], r[i * 2 + 1]], b = [r[j * 2], r[j * 2 + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / 9.2));
    for (let k = 0; k <= m; k++) {                                                        // free-standing round columns and the beams back to the wall
      const s = Math.min(L - 0.5, Math.max(0.5, (L * k) / m)), c = [a[0] + ((b[0] - a[0]) * s) / L, a[1] + ((b[1] - a[1]) * s) / L];
      if (k < m || i === 2 || i === 3) h.solid(circle(...c, 0.4, 10), LOW, TOP + 0.35, S.con, { walkable: false });
      for (const y of [F + SH, F + 2 * SH]) h.slab(a, b, s - 0.2, s + 0.2, y - 0.35, y + 0.15, -1.7, 0, S.con);
    }
    for (const y of [F + SH, F + 2 * SH]) h.slab(a, b, 1.7, L - 1.7, y - 0.1, y + 0.1, -1.7, -0.9, S.con);        // sun ledges
    for (let s = 1.5; s < L - 1; s += 1.55) h.slab(a, b, s - 0.12, s + 0.12, EAVE - 0.35, EAVE + 0.1, -1.7, -0.6, S.con);
  }
  h.plate([base[10] + 46, base[9]], [base[10], base[11]], 18, 20.2, F, F + 2.5, S.door, 0.15);
  h.solid(rect(100, 136, -170, -151), TOP - 0.5, TOP + 2.6, S.pent);
  for (const [x, z] of [[107, -160], [130, -154], [130, -166]]) h.solid(rect(x - 3, x + 3, z - 3, z + 3), TOP + 2.6, TOP + 3, S.con);

  // bridge to the bar: two floors over the path between the buildings
  const br = rect(146.4, 154.1, -166, -160.4), B0 = 1.9, B1 = 9.6;
  h.prism(br, B0, B1, (i) => (i % 2 ? null : S.ribbon), B0); h.use(S.con); h.cap(br, B0, false);
  h.roof(br, B1 - 0.3, { h: 0.3, cope: CON, hex: '#8C867C' }); h.collide(br, B1, B0);
  for (const y of [B0, B0 + 4.2, B1 - 0.9]) for (const [a, b] of [side.s(146.4, 154.1, -160.4), side.n(146.4, 154.1, -166)]) h.slab(a, b, 0, 7.7, y, y + 0.9, 0, 0.4, S.con);
}

export async function build(ctx) {
  const h = halls(ctx, meta.key);
  east(ctx, h);
  west(ctx, h);
  return h.finish();
}
