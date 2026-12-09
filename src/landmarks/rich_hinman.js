// Rich Computer Center and the Hinman high bay, north of Crosland.
// - Rich: a brick terrace with wavy walls and concrete joints, paved deck, one dark glass pavilion on it and a plain
//   brick block behind. The deck meets the ground at its south-west corner, where you can walk onto it.
// - Hinman (1939, former research building): a brick hall under a shallow vault with a steel-sash window wall to the
//   west, between low wings. The street side is one floor above the hall's floor.
// Photos: Wikimedia Commons (Rich; Hinman about 1951); the published sections of the 2011 renovation give the profile.
import { halls, STYLE, PRECAST, METAL, rect, side } from './_halls.js';

export const meta = {
  key: 'rich_hinman',
  name: 'Hinman Research Building',
  osmIds: ['r4578449', 'r4578450'],
  keepNames: true,
  anchor: [214, -30],
  facts: ['Hinman, 1939: a 15 m high bay, now an architecture studio', 'Rich Computer Center: the campus mainframes sat under its terrace'],
};

const BRK = '#A05C48', HIN = '#9E5A46', CAP = { h: 0.4, t: 0.3, cope: '#B9B1A2', hex: '#77726A' }, WHITE = { ...CAP, hex: '#DAD8D1' };
const sash = { glass: '#38464C', trim: '#E4E2DA', frame: 0.08 };
const S = {
  brick: STYLE({ wall: BRK }), joint: STYLE({ wall: '#9B978E', surf: PRECAST }), paver: STYLE({ wall: '#9A6350' }), duct: STYLE({ wall: '#B4B8B8', surf: METAL }),
  glass: STYLE({ wall: '#15181A', surf: PRECAST, bay: 3, sh: 3.2, n: 1, w: 3, sill: 0.1, head: 3.1, mull: 1.5, trim: '#15181A', glass: '#1F2A30', lit: 0.55 }),
  fascia: STYLE({ wall: '#2A2D2F', surf: METAL }),
  hin: STYLE({ wall: HIN }), stone: STYLE({ wall: '#CFC8B8', surf: PRECAST }), vault: STYLE({ wall: '#DEDCD6', surf: PRECAST }),
  strip: STYLE({ wall: HIN, bay: 4.4, sh: 3.6, n: 1, w: 3.7, sill: 1.1, head: 2.6, mull: 0.92, ...sash }),
  clere: STYLE({ wall: HIN, bay: 4.4, sh: 1.5, n: 1, w: 3.7, sill: 0.05, head: 1.45, mull: 0.92, ...sash }),
  wall: STYLE({ wall: '#E4E2DA', surf: PRECAST, bay: 1.3, sh: 1.35, n: 1, w: 1.3, sill: 0, head: 1.35, mull: 1.3, ...sash, lit: 0.6 }),
  door: STYLE({ wall: HIN, bay: 1.5, sh: 2.7, n: 1, w: 1.25, sill: 0.08, head: 2.6, trim: '#3B2A24', glass: '#26313A', frame: 0.1, lit: 1 }),
};

function rich(ctx, h) {
  const LOW = -4, D = 4.9;
  // the terrace outline from its south-west corner round the north to the east side (OSM), closed along the brick block
  const r = [191.6, -34.4, 180.6, -34.5, 180.6, -55.5, 181.6, -55.5, 181.6, -59.7, 180.6, -59.6, 180.8, -64.9, 181.6, -67.4, 183.2, -69.1, 185.2, -70,
    193.9, -69.9, 193.8, -71.7, 193, -71.8, 193.2, -73.7, 193.9, -75.6, 195.7, -77.5, 198.1, -78.2, 206.3, -78.2, 206.2, -79.9, 205.4, -80, 205.8, -82.7,
    207.2, -85.1, 209.8, -86.5, 224.5, -86.3, 224.5, -88.1, 223.6, -88.2, 225.1, -92.6, 227, -94.1, 228.8, -94.5, 232.9, -94.5, 233, -98.6, 244.3, -98.5,
    246.7, -97.8, 248.4, -95.8, 249, -93.6, 249.1, -87.6, 251.2, -87.6, 250.8, -79.6, 248.3, -79.6, 248, -45, 191.6, -45];
  const n = r.length / 2, P = (i) => [r[(i % n) * 2], r[(i % n) * 2 + 1]];
  for (let i = 0; i < n - 2; i++) {
    const a = P(i), b = P(i + 1), L = Math.hypot(b[0] - a[0], b[1] - a[1]), st = [2, 3, 4, 10, 11, 17, 18, 23, 24, 29].includes(i) ? S.joint : S.brick;
    h.facade(a, b, LOW, D, st);
    const s1 = i ? L : L - 5.5;                                        // the way in from the path, at grade
    h.collide(h.slab(a, b, 0, s1, D, D + 0.95, -0.35, 0, st), D + 0.95, LOW);
  }
  h.stair([186.1, -34.45], P(1), D, 4, S.joint);
  h.roof(r, D, { h: 0, hex: '#C2BAAB' });
  h.collide(r, D, LOW);
  for (const q of [rect(214, 231, -85, -80), rect(239, 247, -95, -80.5), rect(182.6, 190, -68, -61), rect(182.6, 188, -50, -40)]) { h.use(S.paver); h.cap(q, D + 0.12); h.prism(q, D, D + 0.12, S.paver); }

  const pav = rect(199, 244, -77.5, -52), gl = rect(199.6, 243.4, -76.9, -52);
  h.prism(gl, D, D + 3.2, S.glass);
  h.use(S.fascia); h.cap(pav, D + 3.1, false);
  h.prism(pav, D + 3.1, D + 4.6, S.fascia); h.roof(pav, D + 4.2, { h: 0.4, t: 0.3, cope: '#2A2D2F', hex: '#6E6A64' });
  h.collide(gl, D + 4.2, D);
  for (const [x, z] of [[213, -72], [226, -72], [209, -62], [232, -62], [220, -57]]) h.solid(rect(x - 1.2, x + 1.2, z - 0.7, z + 0.7), D + 4.2, D + 4.9, S.duct);
  h.solid(rect(201, 205, -76, -74), D + 4.2, D + 5.8, S.duct);

  // plain brick behind the terrace, a lower mechanical court south of it, the white link to Hinman
  const top = D + 5.5;
  h.block(rect(187, 246, -52, -37.2), LOW, top, S.brick, CAP);
  h.block(rect(195, 224, -37.2, -24.8), LOW, 9.2, S.brick, CAP);
  h.block(rect(224, 231.6, -37.2, -24.8), LOW, 9.9, S.brick, WHITE);
  h.plate(...side.w(187, -52, -37.2), 5.2, 8.2, D, D + 2.8, S.door);
  for (const [x0, x1, z0, z1, y] of [[208, 213, -35, -27, 2.2], [214, 222, -34, -31, 1.8], [214, 222, -29.5, -26.5, 1.8]]) h.solid(rect(x0, x1, z0, z1), 9.2, 9.2 + y, S.duct);
  for (const [x0, x1, z0, z1, y] of [[226, 233, -49, -44, 2], [237, 243, -47, -41, 2.6], [194, 197, -44, -41, 1.4]]) h.solid(rect(x0, x1, z0, z1), top, top + y, S.duct);
}

function hinman(ctx, h) {
  const LOW = -1, F = 9.9, W = 13.2, E = 19.3, RISE = 1.4, X0 = 190.4, X1 = 224, Z0 = -10, Z1 = 8.4;     // F: street floor, W: wing roofs, E: eaves
  h.block(rect(187, 246, -24.8, -9.6), LOW, W, S.strip, { v0: F - 3.6, ...WHITE });
  h.block(rect(187, 224, Z1, 17.6), LOW, W, S.strip, { v0: F, ...WHITE });
  h.block(rect(187, X0, -9.6, Z1), LOW, W, S.hin, { v0: F, ...WHITE });
  h.solid(rect(205, 214, -20, -14), W, W + 1.6, S.duct); h.solid(rect(224, 240, -16, -12), W, W + 1.8, S.duct); h.solid(rect(206, 218, 11, 15.5), W, W + 1.5, S.duct);

  // the high bay: brick, a band of windows under the eaves on both long sides, the vault
  const bay = rect(X0, X1, Z0, Z1);
  h.prism(bay, W - 0.2, E, S.hin); h.facade(...side.e(X1, -9.6, Z1), LOW, W, S.hin); h.collide(bay, E + RISE, LOW);
  for (const [a, b] of [side.n(X0 + 1, X1 - 1, Z0), side.s(X0 + 1, X1 - 1, Z1)]) {
    h.plate(a, b, 0, X1 - X0 - 2, 15.6, 18.6, S.clere, 0.12);
    h.slab(a, b, 0, X1 - X0 - 2, 15.4, 15.6, 0, 0.25, S.stone);
    h.slab(a, b, -1, X1 - X0 - 1, E - 0.3, E, 0, 0.35, S.stone);
  }
  h.vault([[X0, Z1 + 0.3], [X0, Z0 - 0.3], [X1, Z0 - 0.3], [X1, Z1 + 0.3]], E, RISE, S.vault, S.hin);
  // west: the steel window wall between brick shoulders, its head following the vault; east: the same wall down to the yard
  const mid = (Z0 + Z1) / 2, half = 5.2, west = side.w(X0, mid - half, mid + half);
  h.plate(...west, 0, half * 2, W + 0.9, E + 0.35, S.wall);
  h.slab(...west, -0.2, half * 2 + 0.2, W + 0.6, W + 0.9, 0, 0.3, S.stone);
  h.use(S.stone);
  const yAt = (z) => { const t = (z - Z0 + 0.3) / (Z1 - Z0 + 0.6); return E + RISE * 4 * t * (1 - t) + 0.15; };
  for (const x of [X0 - 0.05, X1 + 0.05]) for (let i = 0; i < 8; i++) {
    const a = Z0 - 0.3 + ((Z1 - Z0 + 0.6) * i) / 8, b = Z0 - 0.3 + ((Z1 - Z0 + 0.6) * (i + 1)) / 8;
    h.beam([x, yAt(a), a], [x, yAt(b), b], 0.4);
  }
  h.plate(...side.e(X1, mid - 4, mid + 4), 0, 8, 6, 17, S.wall);

  // street front: window bands either side of the brick entrance block with its flat canopy
  const front = side.w(187, -9.6, Z1), L = Z1 + 9.6;
  for (const s of [0.6, L - 5]) h.plate(...front, s, s + 4.4, F - 0.02, F + 3, S.strip);
  h.collide(h.slab(...front, 5.6, L - 5.6, LOW, W + 1, 0, 0.35, S.hin), W + 1, LOW);
  h.plate(...front, L / 2 - 1.5, L / 2 + 1.5, F, F + 2.7, S.door, 0.47);
  h.collide(h.slab(...front, L / 2 - 2.6, L / 2 + 2.6, F + 2.9, F + 3.15, 0.35, 2.4, S.stone), F + 3.15, F + 2.9);
  h.collide(h.slab(...front, L / 2 - 2.4, L / 2 + 2.4, LOW, F, 0.35, 2.2, S.stone), F, LOW);
  h.slab(...front, -15.2, L + 9.2, W - 0.1, W + 0.4, 0, 0.2, S.stone);
}

export async function build(ctx) {
  const h = halls(ctx, meta.key);
  rich(ctx, h);
  hinman(ctx, h);
  return h.finish();
}
