// The biotech quad north of Ferst Drive.
// - Petit and Ford ES&T share one language: red-brown brick with limestone quoins, windows three storeys tall between
//   piers, a light metal fascia, parapet gables with a name panel, half-round glass halls on the quad. ES&T has the
//   glass stair cylinder and an open arcade on the walk; Petit has the pier with the steel crown.
// - Whitaker: a curved curtain wall with white fins and a steel sunshade over a brick ground floor.
// - Marcus Nanotechnology: a blank block of woven metal panels beside a glass block with a white louvred canopy.
// Photos: Wikimedia Commons categories of the four buildings; aerial. Heights are scaled from window and door widths;
// the north sides have no photo and repeat the same bays.
import { halls, STYLE, PRECAST, METAL, STONE, rect, side, circle, ccw } from './_halls.js';

export const meta = {
  key: 'biotech_quad',
  name: 'Biotech Quad',
  osmIds: ['w42796745', 'w42796800', 'w43332682', 'w42796835'],
  keepNames: true,
  anchor: [60, -455],
  facts: ['Petit, Ford ES&T, Whitaker and the Marcus Nanotechnology Building', 'Marcus holds one of the largest university cleanrooms in the Southeast'],
};

const BRK = '#9A6A58', LIME = '#D8CCB4', TEAL = '#3F6B66', WHITE = '#E4E6E3', CAP = { h: 0.4, t: 0.4, cope: '#C9CDCB', hex: '#8F8D86' };
const grid = (glass, o) => STYLE({ wall: WHITE, surf: PRECAST, bay: 3, sh: 1.5, n: 1, w: 3, sill: 0, head: 1.5, frame: 0.05, mull: 1.5, trim: WHITE, glass, lit: 0.4, ...o });
const S = {
  brk: STYLE({ wall: BRK }), lime: STYLE({ wall: LIME, surf: PRECAST }), fascia: STYLE({ wall: '#C9CDCB', surf: PRECAST }), white: STYLE({ wall: WHITE, surf: PRECAST }),
  slate: STYLE({ wall: '#7B7F80', surf: PRECAST }), plant: STYLE({ wall: '#A9ADAC', surf: METAL }), granite: STYLE({ wall: '#B3B1AA', surf: STONE }), louvre: STYLE({ wall: '#5E6662', surf: METAL }),
  tall: grid(TEAL, { bay: 3.9, w: 3.9, mull: 0.78, sh: 1.8, head: 1.8 }), drum: grid('#4A7A74', { bay: 2.9, w: 2.9, mull: 1.45, sh: 1.8, head: 1.8 }), dark: grid('#2F4B4A', { bay: 2.9, w: 2.9, mull: 1.45, sh: 2.4, head: 2.4 }),
  tube: grid('#8FB5A8', { bay: 1, w: 1, mull: 0.5, sh: 1.25, head: 1.25, lit: 0.8 }),
  low: STYLE({ wall: BRK, bay: 5.8, sh: 4.6, n: 1, w: 3, sill: 1.3, head: 3.3, frame: 0.08, mull: 1, trim: WHITE, glass: TEAL }),
  door: STYLE({ wall: '#59605E', surf: PRECAST, bay: 1.3, sh: 2.9, n: 1, w: 1.15, sill: 0.08, head: 2.7, frame: 0.08, trim: WHITE, glass: '#2B4442', lit: 1 }),
  // Whitaker
  wbrk: STYLE({ wall: '#8F5A4C', bay: 6, sh: 4.1, n: 2, w: 1.35, gap: 0.5, sill: 0.8, head: 3.2, sp: 0.4, frame: 0.1, trim: '#A9C2B7', glass: '#4A6662' }),
  curtain: STYLE({ wall: '#B9CBC2', surf: PRECAST, bay: 3, sh: 4.13, n: 1, w: 3, sill: 0.75, head: 4, frame: 0.07, mull: 1.5, trim: WHITE, glass: '#5E7F7C', lit: 0.45 }),
  steel: STYLE({ wall: '#C9CDCB', surf: METAL }), slot: grid('#6F8F86', { bay: 1.6, w: 1.6, mull: 0.8, sh: 1.4, head: 1.4, lit: 0.8 }),
  // Marcus
  taupe: STYLE({ wall: '#655B5C', surf: METAL }), taupeA: STYLE({ wall: '#7A706E', surf: METAL }), taupeB: STYLE({ wall: '#4E4748', surf: METAL }), taupeC: STYLE({ wall: '#8E847F', surf: METAL }),
  concrete: STYLE({ wall: '#BDB4A4', surf: PRECAST }), clear: STYLE({ wall: '#D5DAD7', surf: PRECAST, bay: 3.2, sh: 4.1, n: 1, w: 3.2, sill: 0.06, head: 4, frame: 0.05, mull: 1.07, trim: '#DDE2DF', glass: '#54686C', lit: 0.5 }),
};

// a -> b as an [s, d] frame: metres along the wall and out from it
const frame = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; return { L, at: (s, d) => [a[0] + ux * s + uz * d, a[1] + uz * s - ux * d] }; };

// n tall windows in limestone frames between brick piers, from s0 to s1 along a wall
function bays(h, a, b, s0, s1, n, low, y0, y1, eave) {
  const w = (s1 - s0) / n;
  for (let i = 0; i < n; i++) {
    const c = s0 + w * (i + 0.5);
    h.plate(a, b, c - 1.95, c + 1.95, y0, y1, S.tall, 0.14);
    for (const k of [-2.25, 1.95]) h.slab(a, b, c + k, c + k + 0.3, y0 - 0.3, y1 + 0.35, 0, 0.3, S.lime, 'tb');
    h.slab(a, b, c - 1.95, c + 1.95, y0 - 0.3, y0, 0, 0.3, S.lime, 'seb'); h.slab(a, b, c - 1.95, c + 1.95, y1, y1 + 0.35, 0, 0.3, S.lime, 'set');
  }
  for (let i = 0; i <= n; i++) { const c = Math.min(s1 - 0.4, Math.max(s0 + 0.4, s0 + w * i)); h.slab(a, b, c - 0.4, c + 0.4, low, eave - 1, 0, 0.55, S.brk, 't'); }
  h.slab(a, b, s0, s1, eave - 1, eave + 0.1, 0, 0.8, S.fascia);
}

// the outer wall: bays on the long sides, brick on the short ones; skip: edges drawn by hand
function shell(h, r, low, eave, y0, y1, skip = []) {
  const n = r.length / 2;
  h.prism(r, low, eave + 0.4, (i) => (skip.includes(i) ? null : S.brk));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = [r[i * 2], r[i * 2 + 1]], b = [r[j * 2], r[j * 2 + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (skip.includes(i)) continue;
    if (L > 9) { bays(h, a, b, 0, L, Math.round(L / 6), low, y0, y1, eave); if (low < -4) h.plate(a, b, 0.5, L - 0.5, y0 - 5.2, y0 - 0.6, S.low, 0.1); }
    else if (L > 3.2) h.slab(a, b, 0, L, eave - 1, eave + 0.1, 0, 0.8, S.fascia);
  }
}

// parapet gable 8.5 m wide standing 0.8 m proud of a wall, from s along it
function gablet(h, a, b, s, low, y0, y1, sh, rise, text) {
  const f = frame(a, b), W = 8.5, A = f.at(s, 0.8), B = f.at(s + W, 0.8), back = [f.at(s + W, -7), f.at(s, -7)], ring = [A, B, ...back].flat();
  h.prism(ring, low, sh, S.brk); h.collide(ring, sh, low);
  h.gable([A, B, ...back], sh, rise, S.slate, S.brk);
  const m = f.at(s + W / 2, 0.75), V = (p, y) => [p[0], y, p[1]], e = [f.at(s - 0.1, 0.75), f.at(s + W + 0.1, 0.75)];
  h.use(S.lime); for (const p of e) h.beam(V(p, sh + 0.1), V(m, sh + rise + 0.15), 0.5);
  for (const t of [-0.15, W - 0.55]) h.slab(A, B, t, t + 0.7, sh - 0.9, sh + 0.3, 0, 0.3, S.lime);     // kneelers
  for (let y = y0 - 1; y < sh - 1.6; y += 1.5) for (const t of [0, W - 0.9]) h.slab(A, B, t, t + 0.9, y, y + 0.42, 0, 0.12, S.lime);
  h.plate(A, B, W / 2 - 1.95, W / 2 + 1.95, y0, y1, S.tall, 0.14);
  for (const k of [-2.45, 1.95]) h.slab(A, B, W / 2 + k, W / 2 + k + 0.5, y0 - 0.4, y1 + 0.5, 0, 0.3, S.lime);
  h.slab(A, B, W / 2 - 1.95, W / 2 + 1.95, y1, y1 + 0.5, 0, 0.3, S.lime);
  const py = y1 + 1.2;                                                                     // limestone name panel
  h.slab(A, B, W / 2 - 2.5, W / 2 + 2.5, py, py + 2.2, 0, 0.16, S.lime);
  const g = frame(A, B), p = g.at(0, 0.16), q = g.at(W, 0.16);
  text.forEach(([t, cap], i) => h.sign(t, p, q, null, py + 1.35 - i * 0.65, cap, S.lime, '#6E5F4C'));
}

// half-round glass hall: ring of wall points, flat roof, dark band at the top
function drum(h, pts, low, y0, top) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    h.facade(a, b, low, y0, S.brk); h.facade(a, b, y0, top - 2.4, S.drum); h.facade(a, b, top - 2.4, top, S.dark);
    h.slab(a, b, -0.05, L + 0.05, top, top + 0.35, -0.3, 0.3, S.fascia); h.slab(a, b, -0.03, L + 0.03, y0 - 0.3, y0, 0, 0.25, S.lime);
  }
  const r = pts.flat(); h.use(h.plain('#8F8D86', 3)); h.cap(r, top + 0.05); h.collide(r, top, low);
}
const stacks = (h, x, z, y, n, dx, dz) => { for (let i = 0; i < n; i++) { h.use(S.white); h.box(circle(x + dx * i, z + dz * i, 0.6, 8), y, y + 3.2); } };

function petit(h) {
  const LOW = -5, F = 3.6, EAVE = 17.6, DECK = 17.2;
  const d = [[22.9, -485.6], [30.4, -483.7], [33.9, -481.5], [36.8, -478.5], [38.9, -474.9], [40.3, -471], [40.2, -462.7], [36.5, -455.3], [30, -450.2], [22.3, -448.6]];
  const r = [38.2, -526.5, 37.8, -495.2, 33.2, -495.3, 33.1, -490, 22.9, -490.2, ...d[0], ...d[9], 22.2, -444.3, 17, -441.3, 10.8, -438, 5.5, -435, 5.5, -431.3,
    -26.2, -431.7, -26, -450, -22.3, -451, -22.3, -458.2, 8.1, -458, 8.2, -471.2, -22.3, -471.5, -22.3, -479, -25.3, -480.2, -25.3, -485.3, -31.8, -485.3,
    -31.7, -498.3, 7.1, -497.7, 11.1, -493.3, 11.3, -523.8, 18.7, -523.7, 19, -526.6, 26.4, -526.8];
  shell(h, r, LOW, EAVE, F + 1.2, F + 12, [5, 11]); h.roof(r, DECK, { ...CAP, h: 0.8 }); h.collide(r, DECK, LOW);
  const s = [[5.5, -431.3], [-26.2, -431.7]], L = 31.7;                                     // south front: four bays, the gable at the west end
  h.facade(...s, LOW, EAVE + 0.4, S.brk); bays(h, ...s, 0, L - 8.5, 4, LOW, F + 1.2, F + 12, EAVE);
  gablet(h, ...s, L - 8.5, LOW, F + 0.6, F + 12, 21, 2.6, [['PARKER H. PETIT', 0.34], ['BIOTECHNOLOGY BUILDING', 0.26]]);
  drum(h, d, LOW, F + 0.8, 18.4);
  h.plate([40.3, -471], [40.2, -462.7], 2.2, 6.1, F, F + 2.9, S.door, 0.3);
  // brick pier with the stepped steel crown
  const t = [17.4, -441.6, 19.2, -438.2, 15.2, -436.1, 13.4, -439.5];
  h.block(t, LOW, 24, S.brk, CAP);
  for (let i = 0; i < 4; i++) { const a = [t[i * 2], t[i * 2 + 1]], b = [t[(i * 2 + 2) % 8], t[(i * 2 + 3) % 8]], W = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const [q, y] of [[0.05, 27], [W / 2 - 0.15, 28.4], [W - 0.35, 27]]) h.slab(a, b, q, q + 0.3, 19, y, 0, 0.45, S.white); for (const y of [23.4, 25.2]) h.slab(a, b, 0, W, y, y + 0.25, 0.1, 0.35, S.white); }
  h.use(S.plant); h.box([17, -441, 18.4, -438.5, 15.6, -436.9, 14.2, -439.4], 24, 26.6);
  for (const [x0, x1, z0, z1, y] of [[-20, 2, -446, -437, 2.6], [-20, 2, -492, -478, 2.6], [17, 32, -518, -502, 3], [10, 18, -480, -456, 2]]) h.solid(rect(x0, x1, z0, z1), DECK, DECK + y, S.plant);
  stacks(h, -16, -448, DECK, 5, 2.4, 0); stacks(h, -16, -475, DECK, 5, 2.4, 0); stacks(h, 34.5, -516, DECK, 4, 0, 2.4);
  h.fence([[8, -408.5], [-20, -408.5]], 0.5, 0.95, S.granite);                             // rubble wall along Ferst Drive
}

function est(ctx, h) {
  const LOW = -10, EAVE = 15.5, DECK = 15.1, A = 7.2, y0 = 3.4, y1 = 14;
  const d = [[130.3, -476.2], [137.9, -474.4], [144.2, -469.3], [147.7, -462], [147.6, -453.8], [144.1, -446.5], [137.7, -441.5], [130.1, -439.8]];
  const r = [96.6, -525.7, 122.9, -525.7, 125, -523.2, 128.5, -523, 128.5, -516.7, 152.2, -516.9, 152.4, -511.5, 156.9, -511.5, 156.8, -491.8, 152.1, -491.4, 152.1, -486.7, 132.3, -486.8, 130.3, -480,
    ...d[0], ...d[7], 130, -435.7, 132, -436, 132, -429.2, 151.7, -429.1, 152, -424, 156.4, -423.9, 156.3, -404.2, 151.4, -404, 151.4, -398.9, 125.7, -399.2, 125.7, -402.4, 120.1, -402.4, 120.1, -408.2,
    91.8, -408.4, 92, -438.1, 108.8, -438, 108.8, -456.1, 106.5, -463, 106.5, -470, 109, -477.9, 109.1, -496, 92.3, -496.1, 92.2, -520.7, 96.6, -520.6];
  const n = r.length / 2, E = (i) => [[r[i * 2], r[i * 2 + 1]], [r[((i + 1) % n) * 2], r[((i + 1) % n) * 2 + 1]]];
  const find = (x, z) => { for (let i = 0; i < n; i++) if (r[i * 2] === x && r[i * 2 + 1] === z) return i; return -1; };
  const iE = find(151.4, -398.9), iW = find(120.1, -408.2), iA = find(91.8, -408.4), iN = iA + 1, iD = find(...d[0]);
  shell(h, r, LOW, EAVE, y0, y1, [iE, iW, iA, iN, iD]); h.roof(r, DECK, { ...CAP, h: 0.8 }); h.collide(r, DECK, A);
  // the south front: gables at both ends, two and three bays between, lower windows where the ground falls away
  let [a, b] = E(iE), L = 25.7;
  h.facade(a, b, LOW, EAVE + 0.4, S.brk); bays(h, a, b, 8.5, L, 3, LOW, y0, y1, EAVE); h.plate(a, b, 8.7, L - 0.2, y0 - 5.4, y0 - 0.8, S.low, 0.1);
  gablet(h, a, b, 0, LOW, 0, y1, 18.7, 2.6, [['FORD ENVIRONMENTAL', 0.3], ['SCIENCE & TECHNOLOGY', 0.28]]);
  [a, b] = E(iW); L = 28.3;
  h.facade(a, b, A, EAVE + 0.4, S.brk); h.facade(a, [98, -408.36], LOW, A, S.brk);
  bays(h, a, b, 1.4, 14.2, 2, 1, y0, y1, EAVE); h.slab(a, b, 22.7, L, EAVE - 1, EAVE + 0.1, 0, 0.8, S.fascia);
  gablet(h, a, b, 14.2, LOW, 2.6, y1, 18.7, 2.6, [['FORD ENVIRONMENTAL', 0.3], ['SCIENCE & TECHNOLOGY', 0.28]]);
  h.plate(a, b, 23.7, 27.3, 8.2, y1, S.tall, 0.14);
  // west side: an arcade on the walk under the labs
  const yb = 8.4; [a, b] = E(iA); h.facade(a, b, A, EAVE + 0.4, S.brk); bays(h, a, b, 0, 29.7, 5, A, yb, y1, EAVE);
  for (const p of h.ribs(a, b, 5, 0, A, 1.1, 1.1, S.brk, -1.1)) h.collide(p, A, 0, { walkable: false });
  h.slab(a, b, 0, 29.7, A - 0.5, A, -0.2, 0.2, S.lime);
  [a, b] = E(iN); h.facade(a, b, A, EAVE + 0.4, S.brk); bays(h, a, b, 0, 16.8, 3, A, yb, y1, EAVE);
  for (const p of h.ribs(a, b, 3, 0, A, 1.1, 1.1, S.brk, -1.1).slice(1)) h.collide(p, A, 0, { walkable: false });
  h.use(S.lime); h.cap(ccw([91.8, -408.4, 98, -408.4, 98, -433.5, 108.8, -433.5, 108.8, -438, 92, -438.1]), A, false);
  h.facade([98, -408.4], [98, -433.5], LOW, A, S.brk); h.facade([98, -433.5], [108.8, -433.5], LOW, A, S.brk); h.facade([108.8, -433.5], [108.8, -438], LOW, A, S.brk);
  h.plate([98, -408.4], [98, -433.5], 8, 11.9, 3.1, 6, S.door, 0.14);
  h.collide([...r.slice(0, iW * 2 + 2), 98, -408.4, 98, -433.5, 108.8, -433.5, ...r.slice((iN + 1) * 2)], A, LOW);
  h.collide(h.slab([98.5, -408.4], [91.4, -408.4], 0, 7.1, A - 1, A, 0, 3.4, S.white), A, A - 1);          // white canopy at the corner
  ctx.treeless.push(new Float32Array(rect(91.8, 98, -438, -405)), new Float32Array(rect(98, 109, -438, -433.5)));

  // rubble walls behind the Ferst Drive pavement, open where the path crosses to the stair cylinder; the west end turns
  // up beside the path to the arcade. Line and height from photos, set 2.2 m behind the mapped pavement.
  h.fence([[135, -364.2], [127.4, -371.7], [122.8, -375.7]], 0.5, 0.9, S.granite);
  h.fence([[117.4, -379.6], [110.2, -384.9], [104.1, -388.9], [94.9, -393.4], [92.2, -397.8]], 0.5, 0.9, S.granite);

  // the glass stair cylinder with its white cap
  const c = circle(123, -404, 3.7, 16);
  h.prism(c, LOW, -0.6, S.lime); h.prism(c, -0.6, 19.4, S.tube); h.use(S.white); h.box(circle(123, -404, 3.95, 16), 19.4, 20.2); h.cap(circle(123, -404, 3.95, 16), 19.4, false); h.collide(c, 20.2, LOW);
  drum(h, d, LOW, -2, 16.2);
  h.plate(d[3], d[4], 2.2, 6.1, -6, -3, S.door, 0.3);
  for (const [x0, x1, z0, z1, y] of [[96, 118, -434, -414, 2.8], [130, 148, -424, -406, 2.8], [98, 120, -520, -502, 2.8], [132, 150, -512, -492, 2.8], [112, 126, -490, -440, 2.2]]) h.solid(rect(x0, x1, z0, z1), DECK, DECK + y, S.plant);
  stacks(h, 136, -403, DECK, 4, 2.4, 0); stacks(h, 112, -411, DECK, 4, 2.4, 0); stacks(h, 134, -514.5, DECK, 5, 2.4, 0); stacks(h, 100, -499, DECK, 5, 2.4, 0);
}

function whitaker(h) {
  const LOW = -2, F = 3.5, G = 7.6, TOP = 20;
  const r = [81.9, -413.5, 78.9, -413.5, 78.8, -408.9, 69.8, -409.1, 69.4, -407.9, 26.8, -408.8, 19.7, -410.7, 14.1, -413.8, 9.4, -418, 7.9, -421.3, 12.1, -423.6, 9.9, -425.8, 32.3, -438.2, 82.3, -437.4];
  h.prism(r, LOW, G, (i, L) => (L > 5 ? S.wbrk : S.brk), F); h.prism(r, G, TOP, S.curtain); h.roof(r, TOP - 0.4, { h: 0.4, t: 0.4, cope: WHITE, hex: '#8F8D86' }); h.collide(r, TOP - 0.4, LOW);
  const P = (i) => [r[i * 2], r[i * 2 + 1]];
  for (let i = 2; i < 9; i++) {                                                            // south front: white band over the brick, fins on the curve, sunshades east
    const a = P(i), b = P(i + 1), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    h.slab(a, b, 0, L, G - 0.15, G + 0.45, 0, 0.35, S.white);
    if (i === 4) {
      for (let s = 27.4; s < L; s += 1.5) h.slab(a, b, s - 0.06, s + 0.06, G + 0.45, TOP + 0.3, 0, 0.45, S.white);
      for (let y = G + 1.7; y < TOP; y += 1.38) h.slab(a, b, 0, 21.4, y, y + 0.1, 0, 0.5, S.white);
    } else if (i > 4) { const n = Math.max(1, Math.round(L / 1.5)); for (let k = 0; k < n; k++) h.slab(a, b, (L * k) / n - 0.06, (L * k) / n + 0.06, G + 0.45, TOP + 0.3, 0, 0.45, S.white); }
  }
  // steel sunshade ring standing over the curve
  const arc = [[42, -408.5], ...[5, 6, 7, 8, 9].map(P)], out = (p, i, d) => { const q = arc[Math.max(0, i - 1)], s = arc[Math.min(arc.length - 1, i + 1)], l = Math.hypot(s[0] - q[0], s[1] - q[1]); return [p[0] + ((s[1] - q[1]) / l) * d, p[1] - ((s[0] - q[0]) / l) * d]; };
  h.use(S.white);
  const Y = TOP + 1.9;
  for (const [d, w] of [[-0.6, 0.2], [0.1, 0.12], [0.7, 0.12], [1.5, 0.26]]) for (let i = 0; i < arc.length - 1; i++) { const a = out(arc[i], i, d), b = out(arc[i + 1], i + 1, d); h.beam([a[0], Y, a[1]], [b[0], Y, b[1]], w); }
  for (let i = 0; i < arc.length - 1; i++) {
    const n = Math.round(Math.hypot(arc[i + 1][0] - arc[i][0], arc[i + 1][1] - arc[i][1]) / 3);
    for (let k = 0; k < n; k++) { const t = k / n, mix = (d) => { const a = out(arc[i], i, d), b = out(arc[i + 1], i + 1, d); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }; const p = mix(-0.6), q = mix(1.5); h.beam([p[0], Y - 0.05, p[1]], [q[0], Y - 0.05, q[1]], 0.16); h.beam([p[0], TOP - 0.4, p[1]], [p[0], Y, p[1]], 0.16); }
  }
  const t = rect(42.6, 47.6, -413, -407.2);                                                // metal stair tower with a glass slot
  h.block(t, LOW, 21.6, S.steel, { h: 0.3, t: 0.2, cope: WHITE, hex: '#8F8D86' }); h.plate(...side.s(42.6, 47.6, -407.2), 1.7, 3.3, F + 3.6, 20.6, S.slot); h.plate(...side.s(42.6, 47.6, -407.2), 1.2, 3.8, F - 0.1, F + 2.8, S.door);
  h.solid(rect(38, 79, -435, -415), TOP - 0.4, TOP + 2.8, S.louvre); h.solid(rect(50, 78.5, -412, -410.4), TOP - 0.4, TOP + 1.3, S.steel);
  h.plate(...side.n(40, 56, -438.1), 7, 9.6, F, F + 2.9, S.door, 0.25);
}

function marcus(ctx, h) {
  const LOW = -11, WT = 12.6, ET = 16.6;
  // ---- cleanroom block: woven metal panels on the street and the west side, concrete at the glass
  const w = [-95, -509.9, -95.9, -457, -97.7, -457, -97.7, -422.1, -138.7, -421.8, -138.7, -423.2, -147.3, -423.3, -147.3, -428.1, -150.8, -428.1, -150.8, -479.2, -139.8, -479.2, -139.8, -503.9, -137, -503.9, -137, -509];
  const metal = (i) => i >= 3 && i <= 12;
  h.prism(w, LOW, WT + 0.5, (i) => (metal(i) ? S.taupe : S.concrete)); h.roof(w, WT, { h: 0.5, t: 0.4, cope: '#C9CDCB', hex: '#E2E1DC' }); h.collide(w, WT, LOW);
  const tones = [S.taupeA, S.taupeB, S.taupeC], n = w.length / 2;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 3; i <= 12; i++) {
    const a = [w[i * 2], w[i * 2 + 1]], b = [w[((i + 1) % n) * 2], w[((i + 1) % n) * 2 + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), s0 = i === 3 ? 5 : 0, m = Math.round((L - s0) / 1.15);
    if (i === 3) h.plate(a, b, 0, 5, LOW, WT + 0.5, S.concrete);
    for (let k = 0; k < m; k++) for (let y = WT + 0.4 - rnd() * 1.6; y > -4; y -= 2.9) {
      if (rnd() < 0.42) continue;
      const s = s0 + ((L - s0) * k) / m;
      h.plate(a, b, s + 0.12, s + 1.0, Math.max(-5, y - 1.3 - rnd() * 1.4), y, tones[Math.floor(rnd() * 3)], 0.13);
    }
  }
  // ---- glass block, louvred canopy on slim columns, ribbed penthouse
  const e = [-97.7, -458.6, -60.5, -459.3, -60.4, -460.9, -49.3, -460.8, -49.4, -437.8, -47.6, -437.8, -47.5, -429.2, -97.7, -430.3], S0 = [-47.5, -429.2], S1 = [-97.7, -430.3];
  h.prism(e, LOW, 0.2, S.concrete); h.prism(e, 0.2, ET, S.clear); h.roof(e, ET - 0.4, { h: 0.4, t: 0.4, cope: WHITE, hex: '#E2E1DC' }); h.collide(e, ET - 0.4, LOW);
  h.slab(S0, S1, 0, 50.2, ET - 0.5, ET + 0.15, 0, 0.35, S.white);
  const C = 12.7;
  for (let d = 0.2; d < 5.2; d += 0.5) h.slab(S0, S1, -0.6, 50, C, C + 0.12, d, d + 0.3, S.white);
  for (let i = 0; i <= 15; i++) h.slab(S0, S1, i * 3.3 - 0.06, i * 3.3 + 0.06, C - 0.3, C - 0.02, 0, 5.2, S.white);
  h.slab(S0, S1, -0.7, 50.1, C - 0.35, C + 0.2, 5.1, 5.35, S.white);
  h.collide([...S0, S0[0], S0[1] + 5.2, S1[0], S1[1] + 5.2, ...S1], C + 0.12, C - 0.3);
  for (let i = 0; i < 6; i++) { const x = -49.5 - i * 8.9; h.solid(circle(x, -425, 0.2, 8), -2, C - 0.3, S.white, { walkable: false }); }
  ctx.treeless.push(new Float32Array(rect(-98, -47, -431, -424)));
  h.solid(rect(-88, -57, -454, -441), ET - 0.4, ET + 3.4, S.steel);
  h.plate(S0, S1, 45.3, 49.2, 0.35, 3.2, S.door); h.plate(...side.e(-49.4, -460.8, -437.8), 3, 6.9, 0.35, 3.2, S.door);
  h.sign('MARCUS NANOTECHNOLOGY BUILDING', ...side.e(-49.3, -460.8, -437.8), 3, 4.0, 0.42, S.clear, '#F2F2EE');
}

export async function build(ctx) {
  const h = halls(ctx, meta.key);
  petit(h); est(ctx, h); whitaker(h); marcus(ctx, h);
  return h.finish();
}
