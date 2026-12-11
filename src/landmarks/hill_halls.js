// Seven brick halls on and below the Hill: Savant, Swann, French, Lyman Hall, Engineering Science and Mechanics (ESM),
// Guggenheim and Coon. Plans are the OSM outlines; looks and proportions come from the Wikimedia Commons categories of
// each building (door and window widths set the metres). Savant's door is placed on Cherry Street, its street address.
import { halls, STYLE, PRECAST, rect, side, circle } from './_halls.js';

export const meta = {
  key: 'hill_halls',
  name: 'Guggenheim Building',
  osmIds: ['w42830543', 'w42830610', 'w42706702', 'w42706703', 'w42831050', 'w42831083', 'w42831047'],
  keepNames: true,
  anchor: [200, 270],
  facts: ['Lyman Hall, 1906: the first chemistry building', 'Aaron French Building, 1899: the textile school', 'Guggenheim, 1931: the school of aeronautics', 'John Saylor Coon Building, 1912: mechanical engineering'],
};

const RED = '#9F553F', BRK = '#9B5D48', COON = '#8B5547', LIME = '#D3C6A8', WHITE = '#E6E3DA', GL = '#3A464C', CAP = { h: 0.5, t: 0.35, cope: LIME, hex: '#8B877E' };
const win = (wall, o) => STYLE({ wall, n: 1, w: 1.6, sill: 1, head: 3, frame: 0.1, mull: 0.75, trim: WHITE, glass: GL, ...o });
const S = {
  lime: STYLE({ wall: LIME, surf: PRECAST }), white: STYLE({ wall: WHITE, surf: PRECAST }), slate: STYLE({ wall: '#5F6468', surf: PRECAST }), iron: STYLE({ wall: '#24282A', surf: PRECAST }),
  red: STYLE({ wall: RED }), brk: STYLE({ wall: BRK }), coon: STYLE({ wall: COON }), grey: STYLE({ wall: '#A7A59D', surf: PRECAST }),
  globe: STYLE({ wall: '#F0EDE4', surf: PRECAST, bay: 0.2, sh: 1, n: 1, w: 0.2, sill: 0, head: 1, glass: '#F0EDE4', lit: 1 }),
  door: STYLE({ wall: LIME, surf: PRECAST, bay: 2, sh: 3, n: 1, w: 1.9, sill: 0.05, head: 2.9, mull: 0.95, frame: 0.12, trim: '#4A2C20', glass: '#26313A', lit: 1 }),
  arch: STYLE({ wall: LIME, surf: PRECAST, bay: 3.2, sh: 4.4, n: 1, w: 2.3, sill: 0.05, head: 3.9, arch: 1.15, mull: 1.15, frame: 0.12, trim: '#4A2C20', glass: '#26313A', lit: 1 }),
  whiteDoor: STYLE({ wall: RED, bay: 3.4, sh: 4, n: 1, w: 2.7, sill: 0.05, head: 3.7, arch: 1.2, mull: 0.9, frame: 0.16, trim: WHITE, glass: '#59656A', lit: 1 }),
  sav: win(RED, { bay: 3.17, sh: 3.9, w: 1.7, head: 3.05 }), savE: win(RED, { bay: 3.55, sh: 3.9, w: 1.7, head: 3.05 }), savTop: win(RED, { bay: 3.17, sh: 3.9, w: 1.7, sill: 0.95, head: 2.6 }),
  swann: win(RED, { bay: 3.2, sh: 3.9, w: 1.5 }), swannTop: win(RED, { bay: 3.2, sh: 3.9, w: 1.5, sill: 1.1, head: 2.4 }),
  mill: win(RED, { bay: 4, sh: 4.1, w: 2, sill: 0.8, head: 3.3, arch: 0.35, mull: 1 }),
  pair: win(RED, { bay: 4.4, sh: 5.2, n: 2, w: 1.1, gap: 0.5, sill: 1.2, head: 3.9, mull: 0 }),
  pairTop: win(RED, { bay: 4.4, sh: 4.2, n: 2, w: 1.1, gap: 0.5, sill: 0.6, head: 3.4, arch: 0.55, mull: 0 }),
  stem: win(RED, { bay: 3.4, sh: 4.5, w: 1.3, sill: 1.2, head: 3.6, arch: 0.3 }),
  esm: STYLE({ wall: BRK, bay: 4.3, sh: 3.5, n: 1, w: 3.4, sill: 0.8, head: 3, sp: 0.35, frame: 0.16, mull: 0.62, trim: LIME, glass: GL }),
  esmSide: STYLE({ wall: BRK, bay: 6, sh: 3.5, n: 1, w: 1.1, sill: 1, head: 2.8, frame: 0.12, trim: LIME, glass: GL }),
  gug: STYLE({ wall: BRK, bay: 3.46, sh: 4.5, n: 1, w: 2.3, sill: 1, head: 3.8, sp: 0.3, frame: 0.28, mull: 0.58, trim: LIME, glass: GL }),
  balu: STYLE({ wall: LIME, surf: PRECAST, bay: 1.16, sh: 1, n: 2, w: 0.38, gap: 0.14, sill: 0.2, head: 0.75, glass: '#6E675A', lit: 0 }),
  coonA: win(COON, { bay: 4.7, sh: 4.2, w: 1.7, sill: 0.9, head: 3.1 }), coonTop: win(COON, { bay: 2.9, sh: 4.2, w: 1.7, sill: 0.7, head: 3.2 }),
  shop: win(COON, { bay: 4.2, sh: 4.2, w: 3, sill: 0.7, head: 3.3 }), shopArch: win(COON, { bay: 5.2, sh: 7, w: 3.6, sill: 1.2, head: 5.8, arch: 1.5, mull: 0.9 }),
};
const mid = (st, L) => ({ n: Math.max(1, Math.round(L / st.bay)), bay: L / Math.max(1, Math.round(L / st.bay)) });   // the bays a facade will draw
const V = (p, y) => [p[0], y, p[1]];

// flat stone arches over every window of a storey
function lintels(h, a, b, y, st, w) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = mid(st, L);
  for (let i = 0; i < m.n; i++) { const s = m.bay * (i + 0.5); h.slab(a, b, s - w / 2, s + w / 2, y, y + 0.42, 0, 0.12, S.lime, 'set'); }
}
// coping along a gable: p -> ridge -> q, w thick
function cope(h, p, q, y, rise, w, st) {
  const m = [(p[0] + q[0]) / 2, y + rise, (p[1] + q[1]) / 2];
  h.use(st); h.beam(V(p, y), m, w); h.beam(m, V(q, y), w);
}
// slate on the two long sides (x0 and x1), a flat roof between them, brick ends up to a parapet
function mansard(h, x0, x1, z0, z1, y, top, run, st) {
  h.use(S.slate);
  const up = top - y, l = Math.hypot(up, run), uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  h.quad([[x1, y, z0], [x1, y, z1], [x1 - run, top, z1], [x1 - run, top, z0]], [up / l, run / l, 0], uv);
  h.quad([[x0, y, z1], [x0, y, z0], [x0 + run, top, z0], [x0 + run, top, z1]], [-up / l, run / l, 0], uv);
  h.use(h.plain(CAP.hex, 3)); h.cap(rect(x0 + run, x1 - run, z0, z1), top);
  h.use(st);
  for (const [z, n] of [[z0, -1], [z1, 1]]) {
    h.quad([[x0, y, z], [x1, y, z], [x1 - run, top, z], [x0 + run, top, z]], [0, 0, n], [[0, y], [x1 - x0, y], [x1 - x0 - run, top], [run, top]]);
    h.use(S.lime);
    for (const [p, q] of [[[x0, y], [x0 + run, top]], [[x0 + run, top], [x1 - run, top]], [[x1 - run, top], [x1, y]]]) h.beam([p[0], p[1] + 0.15, z], [q[0], q[1] + 0.15, z], 0.5);
    h.use(st);
  }
}

function savant(h) {
  const LOW = 12, F = 15.5, x0 = 178.2, x1 = 203.65, z0 = 270.3, z1 = 298.7, r = rect(x0, x1, z0, z1), Y = F + 11.6;
  h.prism(r, LOW, F + 7.8, (i) => (i === 1 ? S.savE : S.sav), F);
  h.prism(r, F + 7.8, Y, S.savTop);
  for (const [w, st] of [[side.n(x0, x1, z0), S.sav], [side.e(x1, z0, z1), S.savE], [side.s(x0, x1, z1), S.sav], [side.w(x0, z0, z1), S.sav]]) {
    const L = Math.hypot(w[1][0] - w[0][0], w[1][1] - w[0][1]);
    for (const y of [F + 3.05, F + 6.95]) lintels(h, ...w, y, st, 2.4);
    h.slab(...w, 0, L, F + 8.3, F + 8.6, 0, 0.12, S.lime); h.slab(...w, 0, L, LOW, F + 0.5, 0, 0.1, S.lime);
  }
  h.hip(r, Y, 3, 6.5, S.slate, S.white, { over: 1, top: S.white }); h.collide(r, Y + 0.35, LOW);
  // stone door case between two globe lamps
  const d = side.w(x0, z0, z1), c = (z1 - z0) / 2;
  h.slab(...d, c - 2.1, c + 2.1, LOW, F + 4.1, 0, 0.35, S.lime); h.slab(...d, c - 2.5, c + 2.5, F + 4.1, F + 4.5, 0, 0.7, S.lime);
  h.plate(...d, c - 1, c + 1, F - 0.05, F + 2.95, S.door, 0.47);
  h.sign('D. P. SAVANT BUILDING', ...side.w(x0 - 0.35, z0, z1), null, F + 3.45, 0.24, S.lime, '#2A2622');
  for (const z of [c - 2.5, c + 2.5]) {
    h.solid(rect(x0 - 1.6, x0 - 0.75, z0 + z - 0.42, z0 + z + 0.42), LOW, F + 0.8, S.lime);
    h.use(S.iron); h.box(circle(x0 - 1.17, z0 + z, 0.08, 6), F + 0.8, F + 2.1); h.prism(circle(x0 - 1.17, z0 + z, 0.24, 8), F + 2.1, F + 2.55, S.globe); h.use(S.white); h.cap(circle(x0 - 1.17, z0 + z, 0.24, 8), F + 2.55);
  }
}

function swann(h) {
  const LOW = 11, F = 15.4, Y = F + 11.6, x0 = 180.6, x1 = 196.75, z0 = 306.5, z1 = 350.6, r = rect(x0, x1, z0, z1), P0 = 323.9, P1 = 333.4;
  h.prism(r, LOW, F + 7.8, S.swann, F); h.prism(r, F + 7.8, Y, S.swannTop);
  for (const w of [side.n(x0, x1, z0), side.e(x1, z0, z1), side.s(x0, x1, z1), side.w(x0, z0, z1)]) {
    const L = Math.hypot(w[1][0] - w[0][0], w[1][1] - w[0][1]);
    lintels(h, ...w, F + 3, S.swann, 2.1); h.slab(...w, 0, L, Y - 0.75, Y, 0, 0.3, S.white); h.slab(...w, 0, L, LOW, F + 0.4, 0, 0.1, S.lime);
  }
  h.hip(r, Y, 3.8, 8, S.slate, S.white, { over: 0.9 }); h.collide(r, Y + 0.35, LOW);
  h.block(rect(184.7, 187.05, 302.9, z0), LOW, F + 7, S.red, { h: 0.2, t: 0.2, cope: WHITE, hex: CAP.hex });
  // limestone portico, two storeys, four columns
  const cx = 199.2, T = F + 7.4;
  h.solid(rect(x1, cx + 0.4, P0 - 0.3, P1 + 0.3), LOW, F + 0.25, S.lime); h.solid(rect(cx + 0.4, cx + 0.8, P0 - 0.3, P1 + 0.3), LOW, F + 0.1, S.lime);
  for (let i = 0; i < 4; i++) { const z = P0 + 0.6 + (i * (P1 - P0 - 1.2)) / 3; h.solid(circle(cx - 0.35, z, 0.42, 12), F, T, S.lime, { walkable: false }); h.use(S.lime); h.box(rect(cx - 0.9, cx + 0.2, z - 0.55, z + 0.55), T - 0.35, T); h.box(rect(cx - 0.85, cx + 0.15, z - 0.5, z + 0.5), F + 0.25, F + 0.5); }
  h.use(S.lime); h.cap(rect(x1, cx + 0.2, P0, P1), T, false); h.box(rect(x1, cx + 0.2, P0, P1), T, T + 1.1); h.cap(rect(x1, cx + 0.7, P0 - 0.5, P1 + 0.5), T + 1.1, false); h.box(rect(x1, cx + 0.7, P0 - 0.5, P1 + 0.5), T + 1.1, T + 1.45);
  h.collide(rect(x1, cx + 0.2, P0, P1), T + 1.45, T);
  h.sign('THE JAMES AVSTELL SWANN', ...side.e(cx + 0.2, P0, P1), null, T + 0.4, 0.38, S.lime, '#8C8068');
  h.plate(...side.e(x1, P0, P1), 3.75, 5.75, F + 0.25, F + 3.25, S.door, 0.15);
}

function french(h) {
  const LOW = 7, F = 13.4, Y = F + 12.3, x0 = 231.9, x1 = 279.9, z0 = 180, z1 = 202.2, r = rect(x0, x1, z0, z1);
  h.prism(r, LOW, Y, S.mill, F); h.roof(r, Y + 0.1, { h: 0, hex: '#DAD8D1' }); h.collide(r, Y, LOW);
  h.use(S.white); h.cap(rect(x0 - 0.9, x1 + 0.9, z0 - 0.9, z1 + 0.9), Y - 0.1, false); h.prism(rect(x0 - 0.9, x1 + 0.9, z0 - 0.9, z1 + 0.9), Y - 0.1, Y + 0.25, S.white); h.cap(rect(x0 - 0.9, x1 + 0.9, z0 - 0.9, z1 + 0.9), Y + 0.25);
  for (const w of [side.n(x0, x1, z0), side.e(x1, z0, z1), side.s(x0, x1, z1), side.w(x0, z0, z1)]) {
    const L = Math.hypot(w[1][0] - w[0][0], w[1][1] - w[0][1]), n = Math.round(L / 2);
    for (let i = 0; i <= n; i++) { const s = 0.1 + ((L - 0.2) * i) / n; h.slab(...w, s - 0.09, s + 0.09, Y - 0.55, Y - 0.1, 0, 0.7, S.white); }   // eave brackets
  }
  for (const [a, b, c] of [[234, 242.6, 176.5], [258.1, 264.5, 177]]) h.block(rect(a, b, c, z0), LOW, Y - 1.2, S.red, { h: 0.3, ...CAP });
  const d = side.s(x0, x1, z1), s = x1 - 258.2, g = 14.35;
  h.slab(...d, s - 1.8, s + 1.8, LOW, g + 4.3, 0, 0.3, S.red); h.plate(...d, s - 1.7, s + 1.7, g, g + 4, S.whiteDoor, 0.42);
  h.collide(h.slab(...d, s - 1.9, s + 1.9, LOW, g, 0.3, 1.5, S.lime), g, LOW);
}

function lyman(h) {
  const LOW = 5, F = 12.75, M = F + 5.2, B = M + 4.2, x0 = 283.9, x1 = 305.8, z0 = 188.2, z1 = 202, r = rect(x0, x1, z0, z1);
  h.prism(r, LOW, M, S.pair, F); h.prism(r, M, B, S.pairTop);
  const walls = [side.n(x0, x1, z0), side.e(x1, z0, z1), side.s(x0, x1, z1), side.w(x0, z0, z1)];
  for (const w of walls) {
    const L = Math.hypot(w[1][0] - w[0][0], w[1][1] - w[0][1]);
    h.ribs(...w, Math.round(L / 4.4), LOW, B, 0.75, 0.25, S.red);
    h.slab(...w, -0.3, L + 0.3, LOW, F + 0.5, 0, 0.35, S.lime); h.slab(...w, -0.25, L + 0.25, M - 0.2, M + 0.15, 0, 0.3, S.red);
    h.slab(...w, -0.3, L + 0.3, B, B + 1.1, 0, 0.35, S.white);
  }
  const E = B + 1.1;
  h.hip(r, E, 3.4, 6.8, S.slate, S.white, { over: 0.95 }); h.collide(r, E + 0.3, LOW);
  // pediment over the middle three bays
  const c = (x0 + x1) / 2, w = 7, zf = z1 + 0.75, p = [[c + w, zf], [c - w, zf], [c - w, z0 + 6], [c + w, z0 + 6]], rise = 3.1;
  h.slab(...side.s(c - w + 0.4, c + w - 0.4, z1), 0, 2 * w - 0.8, B, E, 0, 0.75, S.white);
  h.slab(...side.s(c - w, c + w, z1), -0.3, 2 * w + 0.3, E, E + 0.35, 0, 1.2, S.white);
  h.gable(p, E + 0.35, rise, S.slate, S.white);
  cope(h, [c + w + 0.3, zf + 0.2], [c - w - 0.3, zf + 0.2], E + 0.45, rise, 0.5, S.white);
  h.disc([c + w, zf], [c - w, zf], w, E + 1.45, 0.62, 0.15, S.grey);
  for (const x of [c - 6.6, c - 2.2, c + 2.2, c + 6.6]) h.slab(...side.s(x - 0.5, x + 0.5, z1), 0, 1, LOW, B, 0.25, 0.75, S.red);
  h.plate(...side.s(c - 1.75, c + 1.75, z1), 0, 3.5, F, F + 4, S.whiteDoor, 0.4);
  h.sign('LYMAN HALL', ...side.s(c - 2, c + 2, z1 + 0.25), null, F + 4.72, 0.28, S.red, '#D9C9B4'); h.sign('LABORATORY OF CHEMISTRY', ...side.s(c - 2, c + 2, z1 + 0.25), null, F + 4.3, 0.165, S.red, '#D9C9B4');
  h.solid(rect(c - 2.2, c + 2.2, z1 + 0.35, z1 + 1.9), LOW, F, S.lime); h.solid(rect(c - 2.2, c + 2.2, z1 + 1.9, z1 + 2.3), LOW, F - 0.2, S.lime);
  // the older laboratory wing behind
  const s = rect(288.4, 301.9, 167.5, z0);
  h.prism(s, LOW, B - 0.6, S.stem, F - 4.5); h.collide(s, B - 0.6, LOW);
  h.gable([[288, 167.1], [302.3, 167.1], [302.3, z0 + 2], [288, z0 + 2]], B - 0.6, 3.4, S.slate, S.red);
}

function esm(h) {
  const LOW = 10, F = 15.4, Y = F + 10.5, T = Y + 3.1, x0 = 133.7, x1 = 154.3, z0 = 274.3, z1 = 310.5;
  h.facade(...side.e(x1, z0, z1 - 4.8), LOW, Y, S.esm, F); h.facade(...side.e(x1, z1 - 4.8, z1), LOW, Y, S.brk);
  h.facade(...side.w(x0, z0, z1), LOW, Y, S.esm, F); h.facade(...side.s(x0, x1, z1), LOW, Y, S.esmSide, F);
  h.collide(rect(x0, x1, z0, z1), Y, LOW); h.collide(rect(x0 + 3, x1 - 3, z0, z1), T, Y);
  mansard(h, x0, x1, z0, z1, Y, T, 3.4, S.brk);
  h.ribs(...side.e(x1, z0, z1 - 4.8), 7, LOW, Y, 0.35, 0.2, S.lime);
  h.slab(...side.e(x1, z0, z1), 0, z1 - z0, Y - 0.35, Y + 0.05, 0, 0.4, S.lime);
  // north pavilion and the low link to Montgomery Knight
  const n = rect(133.3, 157, 265.8, z0);
  h.block(n, LOW, T - 1, S.esmSide, { v0: F, ...CAP }); h.slab(...side.e(157, 265.8, z0), 0, 8.5, Y - 0.35, Y, 0, 0.14, S.lime);
  h.block(rect(127.6, x0, 273.8, 297.1), LOW, F + 7, S.esmSide, { v0: F, ...CAP });
  // south door in its limestone case, a tall window over it
  const d = side.e(x1, 306.1, 310.1);
  h.slab(...d, 0, 4, LOW, F + 4.7, 0, 0.5, S.lime); h.plate(...d, 0.4, 3.6, F, F + 4.4, S.arch, 0.62);
  h.plate(...d, 0.4, 3.6, F + 5.2, Y - 0.6, S.gug, 0.14);
  h.solid(rect(x1 + 0.5, x1 + 2.2, 305.9, 310.3), LOW, F + 0.04, S.grey);
}

function guggenheim(ctx, h) {
  const LOW = 10, F = 14.6, Y = F + 9, x0 = 129.8, x1 = 157.5, z0 = 340, z1 = 349.6, END = 5.2;
  const front = side.s(x0, x1, z1), L = x1 - x0;
  h.facade([x1 - END, z1], [x0 + END, z1], LOW, Y, S.gug, F);
  h.prism(rect(x0, x1, z0, z1), LOW, Y, (i) => (i === 2 ? null : S.gug), F);
  for (const s of [0, L - END]) {                                                          // end bays under shaped gables
    const a = [x1 - s, z1], b = [x1 - s - END, z1];
    h.slab(a, b, 0, END, LOW, Y + 0.6, 0, 0.45, S.brk);
    for (const y of [F, F + 4.5]) h.plate(a, b, END / 2 - 1.73, END / 2 + 1.73, y, y + 4.5, S.gug, 0.57);
    const p = [a[0], z1 + 0.45], q = [b[0], z1 + 0.45];
    h.gable([p, q, [b[0], z1 - 4.5], [a[0], z1 - 4.5]], Y + 0.6, 3.2, S.slate, S.brk);
    cope(h, [a[0] + 0.1, z1 + 0.35], [b[0] - 0.1, z1 + 0.35], Y + 0.75, 3.2, 0.55, S.lime);
    for (const t of [0, END]) h.slab(a, b, t - 0.4, t + 0.4, Y - 0.2, Y + 1.5, 0, 0.6, S.lime);
    h.disc(p, q, END / 2, Y + 1.3, 0.62, 0.14, S.lime);
    h.use(S.lime); h.box(rect((a[0] + b[0]) / 2 - 0.25, (a[0] + b[0]) / 2 + 0.25, z1 + 0.1, z1 + 0.6), Y + 3.8, Y + 5);
  }
  // limestone entablature with the school's name, the pierced balustrade and five dormers
  h.slab(...front, END, L - END, Y - 1.2, Y, 0, 0.25, S.lime); h.slab(...front, END, L - END, Y, Y + 0.2, 0, 0.5, S.lime);
  h.sign('DANIEL GUGGENHEIM SCHOOL OF AERONAUTICS', ...side.s(x0, x1, z1 + 0.25), null, Y - 0.85, 0.47, S.lime, '#9F9478');
  h.plate(...front, END, L - END, Y + 0.2, Y + 1.2, S.balu, 0.3); h.slab(...front, END, L - END, Y + 1.2, Y + 1.4, 0, 0.45, S.lime);
  h.facade([x0 + END, z1 + 0.05], [x1 - END, z1 + 0.05], Y, Y + 1.2, S.lime);
  h.gable([[x0, z1 - 0.3], [x0, z0], [x1, z0], [x1, z1 - 0.3]], Y + 0.1, 4.4, S.slate, S.brk);
  for (let i = 0; i < 5; i++) {
    const x = x0 + END + (L - 2 * END) * ((i + 0.5) / 5), z = z1 - 1.6;
    h.use(S.lime); h.box(rect(x - 0.95, x + 0.95, z - 2.4, z), Y + 0.8, Y + 2.4);
    h.plate(...side.s(x - 0.65, x + 0.65, z), 0, 1.3, Y + 1.3, Y + 2.3, S.dormer, 0.12);
    h.gable([[x + 1.1, z + 0.2], [x - 1.1, z + 0.2], [x - 1.1, z - 3], [x + 1.1, z - 3]], Y + 2.4, 0.7, S.slate, S.lime);
  }
  h.collide(rect(x0, x1, z0, z1), Y + 0.1, LOW);
  for (const [a, b] of [[[x1 + 0.05, z0], [x1 + 0.05, z1 - 0.3]], [[x0 - 0.05, z1 - 0.3], [x0 - 0.05, z0]]]) cope(h, a, b, Y + 0.3, 4.4, 0.55, S.lime);
  // stone door case with an arched door, up a short flight from North Avenue
  h.slab(...front, L / 2 - 2, L / 2 + 2, LOW, F + 5, 0, 0.5, S.lime); h.slab(...front, L / 2 - 2.2, L / 2 + 2.2, F + 5, F + 5.5, 0, 0.75, S.lime);
  h.plate(...front, L / 2 - 1.6, L / 2 + 1.6, F + 0.3, F + 4.7, S.arch, 0.62);
  h.solid(rect(141.6, 145.7, z1 + 0.5, z1 + 1.7), LOW, F + 0.3, S.lime); h.solid(rect(141.6, 145.7, z1 + 1.7, z1 + 2.1), LOW, F + 0.12, S.lime);
  ctx.treeless.push(new Float32Array(rect(141, 146, z1, z1 + 4)));

  // north wing: blank diaper brick below, one high row of windows, slate towards Cherry Street; the door bay between
  const N = Y - 0.6, nx = 155.9;
  h.prism(rect(130.5, nx, 327, z0), LOW, N, (i) => (i === 1 || i === 3 ? S.gug : S.brk), F); h.collide(rect(130.5, nx, 327, z0), N + 2, LOW);
  h.facade(...side.e(nx + 0.12, 327, 336.5), LOW, F + 4.4, S.brk);
  mansard(h, 130.5, nx, 327, z0, N, N + 2.6, 3.6, S.brk);
  const d = side.e(nx, 336.6, z0);
  h.slab(...d, 0, 3.4, LOW, N + 1.4, 0, 0.7, S.brk); h.slab(...d, 0.1, 3.3, LOW, F + 4.4, 0.7, 0.95, S.lime);
  h.plate(...d, 0.1, 3.3, F - 0.1, F + 4.3, S.arch, 1.07); h.plate(...d, 0.2, 3.2, F + 4.7, F + 8.3, S.gug, 0.82);
}
S.dormer = STYLE({ wall: LIME, surf: PRECAST, bay: 1.3, sh: 1, n: 1, w: 1.3, sill: 0, head: 1, frame: 0.08, mull: 0.65, trim: WHITE, glass: GL });

function coon(h) {
  const LOW = 7, F = 16.4, Y = F + 12.6, x0 = 138, x1 = 157.9, z0 = 224.6, z1 = 241.8, r = rect(x0, x1, z0, z1);
  h.prism(r, LOW, F + 8.4, S.coonA, F); h.prism(r, F + 8.4, Y, S.coonTop);
  for (const w of [side.n(x0, x1, z0), side.e(x1, z0, z1), side.s(x0, x1, z1), side.w(x0, z0, z1)]) {
    const L = Math.hypot(w[1][0] - w[0][0], w[1][1] - w[0][1]), n = Math.round(L / 1.45);
    h.slab(...w, 0, L, LOW, F + 0.3, 0, 0.14, S.lime); h.slab(...w, 0, L, F + 8.3, F + 8.85, 0, 0.2, S.lime); h.slab(...w, 0, L, Y - 0.6, Y, 0, 0.12, S.lime);
    for (let i = 0; i <= n; i++) { const s = 0.15 + ((L - 0.3) * i) / n; h.slab(...w, s - 0.08, s + 0.08, Y - 0.4, Y, 0.12, 0.85, S.iron); }
  }
  h.hip(r, Y, 3, 8.5, S.slate, S.iron, { over: 1.1 }); h.collide(r, Y + 0.35, LOW);
  // Cherry Street door: limestone arch, iron balcony above, five steps between cheek walls
  const c = 235, d = side.e(x1, c - 2, c + 2);
  h.plate(...d, 0.4, 3.6, F, F + 4.4, S.arch, 0.2); h.slab(...d, 1.8, 2.2, F + 4, F + 4.7, 0.2, 0.45, S.lime);
  h.slab(...d, 0.7, 3.3, F + 5, F + 5.15, 0, 0.8, S.iron); h.slab(...d, 0.7, 3.3, F + 5.15, F + 5.95, 0.74, 0.8, S.iron);
  h.solid(rect(x1 + 0.14, x1 + 1.5, c - 1.5, c + 1.5), LOW, F, S.lime);
  h.stair(...side.e(x1 + 1.5, c - 1.5, c + 1.5), F, 15.05, S.lime);
  for (const s of [-1, 1]) h.solid(rect(x1 + 0.14, x1 + 2.6, c + s * 1.75 - 0.25, c + s * 1.75 + 0.25), LOW, F + 0.3, S.lime);

  // long shop wing on Cherry Street, the arched shop to the west, a flat-roofed block and infill between them
  const G = 16.2, W = G + 8.6, w = rect(139.9, 153.5, 162.2, z0);
  h.prism(w, LOW, W, S.shop, G); h.collide(w, W, LOW);
  h.slab(...side.e(153.5, 162.2, z0), 0, z0 - 162.2, LOW, G + 0.3, 0, 0.12, S.lime); h.slab(...side.e(153.5, 162.2, z0), 0, z0 - 162.2, W - 0.5, W, 0, 0.3, S.lime);
  h.gable([[139.5, 161.9], [153.9, 161.9], [153.9, z0], [139.5, z0]], W, 3, S.slate, S.coon);
  const A = 11.4, AY = A + 7.2, a = rect(116.2, 129.8, 174.6, 226);
  h.prism(a, LOW, AY, S.shopArch, A); h.collide(a, AY, LOW);
  h.gable([[115.8, 174.2], [130.2, 174.2], [130.2, 226], [115.8, 226]], AY, 2.8, S.slate, S.coon);
  h.solid(rect(121.2, 124.8, 180, 220), AY + 1.6, AY + 3.6, S.grey);
  h.block(rect(116.1, x0 + 0.4, 226, z1), LOW, 22, S.coonA, { v0: 13.2, ...CAP });
  h.block(rect(129.4, 140.3, 200.3, 226.4), LOW, 18.4, S.coonA, { v0: 13, ...CAP });
}

export async function build(ctx) {
  const h = halls(ctx, meta.key);
  savant(h); swann(h); french(h); lyman(h); esm(h); guggenheim(ctx, h); coon(h);
  return h.finish();
}
