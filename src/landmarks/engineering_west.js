// Three engineering buildings on the west side of Ferst Drive.
// - MARC (Manufacturing Research Center): long dark brick walls with stone-lined ribbon windows, drums at the corners
//   with black caps, a blue-black glass wall to the north with a clear middle and five louvred discs.
// - MRDC: a brick spine with fin towers and four ochre concrete ring walls, two rows of square openings each, in front
//   of square glass blocks.
// - Love: grey panel bays and brick under two standing-seam barrel roofs, a bowed glass lobby between them.
// Photos: Wikimedia Commons categories of the three buildings; aerial. Ring centres come from the OSM outline; floor
// heights are scaled from doors and from the footbridge that enters MARC's west side.
import { halls, STYLE, PRECAST, METAL, ROOF, rect, side, circle, ccw, inset } from './_halls.js';

export const meta = {
  key: 'engineering_west',
  name: 'Manufacturing Research Center',
  osmIds: ['w42872649', 'w42872689', 'w42872682'],
  keepNames: true,
  anchor: [-350, -270],
  facts: ['MRDC, Love and MARC: home of the Woodruff School of Mechanical Engineering', 'MRDC stands behind four free-standing concrete rings'],
};

const DARK = '#7A4B42', RED = '#8D5C4F', OCHRE = '#98865B', STONE = '#CFC8B8', CAP = { h: 0.5, t: 0.35, cope: '#B9B1A2', hex: '#DAD8D1' };
const grid = (glass, trim, o) => STYLE({ wall: trim, surf: PRECAST, bay: 2, sh: 2, n: 1, w: 2, sill: 0, head: 2, frame: 0.04, mull: 2, trim, glass, lit: 0.35, ...o });
const strip = { n: 1, w: 3, sill: 1.6, head: 3, trim: STONE, frame: 0.18, glass: '#26323F' };
const S = {
  dark: STYLE({ wall: DARK }), stone: STYLE({ wall: STONE, surf: PRECAST }), black: STYLE({ wall: '#24272A', surf: METAL }), louvre: STYLE({ wall: '#A9A39A', surf: METAL }), slate: STYLE({ wall: '#3C4146', surf: PRECAST }),
  long: STYLE({ wall: DARK, bay: 3, sh: 4.6, ...strip }), drum: STYLE({ wall: DARK, bay: 1, sh: 4.6, ...strip, w: 1 }),
  north: grid('#26323F', '#171D23', { lit: 0.12 }), clear: grid('#5F8290', '#B9C4C6', { lit: 0.8 }),
  door: STYLE({ wall: '#24272A', surf: PRECAST, bay: 1.3, sh: 2.9, n: 1, w: 1.15, sill: 0.08, head: 2.7, frame: 0.08, trim: '#8A8F92', glass: '#34444C', lit: 1 }),
  // MRDC
  brick: STYLE({ wall: RED }), ochre: STYLE({ wall: OCHRE, surf: PRECAST }), block: grid('#46545B', '#9DA3A3', { bay: 1.8, w: 1.8, mull: 1.8, sh: 2.4, head: 2.4 }),
  bar: STYLE({ wall: RED, bay: 6.1, sh: 4.1, n: 1, w: 2.6, sill: 0.8, head: 3.2, mull: 0.87, frame: 0.08, trim: '#2A2F32', glass: '#34434B' }), white: STYLE({ wall: '#E4E4DF', surf: METAL }),
  // Love
  panel: STYLE({ wall: '#B4B8B8', surf: PRECAST, bay: 5, sh: 4.2, n: 1, w: 4.4, sill: 1.1, head: 2.7, mull: 1.1, frame: 0.07, trim: '#DDE0DF', glass: '#50626B' }),
  love: STYLE({ wall: RED, bay: 4.5, sh: 4.2, n: 1, w: 2.6, sill: 0.9, head: 3, mull: 0.87, frame: 0.07, trim: '#5A6468', glass: '#3C4C54' }),
  concrete: STYLE({ wall: '#A2A59B', surf: PRECAST }), vents: STYLE({ wall: '#8E9494', surf: METAL }), seam: STYLE({ wall: '#A7AFB2', surf: PRECAST }), lobby: grid('#5C7580', '#C9CFCF', { sh: 1.6, head: 1.6, lit: 0.7 }),
};

function marc(h) {
  const LOW = -2, V = -0.9, R = V + 4 * 4.6, T = R + 1.2, x0 = -393, x1 = -349.4, zN = -367.4, zS = -282.7, r = rect(x0, x1, zN, zS);
  h.prism(r, LOW, T, (i) => (i === 0 ? null : S.long), V);
  h.roof(r, R, { ...CAP, h: 1.2 }); h.collide(r, R, LOW);
  const n = side.n(x0, x1, zN), L = x1 - x0, c = L / 2;
  h.facade(...n, LOW, 1.8, S.dark); h.facade(...n, 1.8, T - 0.5, S.north); h.facade(...n, T - 0.5, T, S.black);
  h.plate(...n, c - 6, c + 6, 1.8, T - 0.5, S.clear, 0.14);
  for (let i = 0; i < 5; i++) h.disc(...n, c, 6.5 + i * 2.45, 1.05, 0.5, S.louvre);
  h.collide(h.slab(...n, c - 3.2, c + 3.2, 5.1, 5.35, 0.14, 2.6, S.black), 5.35, 5.1);
  for (const s of [c - 3, c + 3]) h.solid(circle(x0 + s, zN - 2.3, 0.09, 6), 0, 5.1, S.black, { walkable: false });
  h.plate(...n, c - 2, c + 1.9, 2.15, 5.05, S.door, 0.28);
  for (const [x, z] of [[-351.4, -369.8], [-391, -369.8], [-351.6, -280.2], [-391.2, -280.2]]) {      // corner drums
    const d = circle(x, z, 2.45, 14);
    h.prism(d, LOW, T, S.drum, V); h.prism(circle(x, z, 2.35, 14), T, T + 2.9, S.black); h.use(S.slate); h.cap(circle(x, z, 2.35, 14), T + 2.9); h.use(S.stone); h.cap(d, T); h.collide(d, T + 2.9, LOW);
  }
  for (let i = 0; i < 8; i++) {                                                             // saw-tooth skylights
    const z = -363 + i * 8.5, q = rect(-375, -367, z, z + 7);
    h.tilt(q, R, (x, zz) => R + 1 + ((zz - z) / 7) * 1.8, S.slate, S.slate); h.collide(q, R + 2, R);
  }
  for (const x of [-386, -358]) h.solid(rect(x - 2, x + 2, -330, -318), R, R + 1.8, S.louvre);
  // west entrance: cream lintel on two short columns over the footbridge, curved balcony under it; a plain door east and south
  const w = side.w(x0, zN, zS), B = 8.3, s = zS + 333.5;
  h.slab(...w, s - 3.4, s + 3.4, B + 3.4, B + 5, 0, 0.9, S.stone); h.slab(...w, s - 3.4, s + 3.4, B - 1.2, B, 0, 0.9, S.stone);
  h.plate(...w, s - 2.6, s + 2.6, B, B + 3.4, S.door, 0.14);
  for (const k of [-1.7, 1.7]) h.solid(circle(x0 - 0.7, zS - (s + k), 0.35, 10), B, B + 3.4, S.stone, { walkable: false });
  h.sign('MANUFACTURING RESEARCH CENTER', ...side.w(x0 - 0.9, -336.9, -330.1), null, B + 4.1, 0.2, S.stone, '#4A443A');
  h.plate(...side.e(x1, zN, zS), 30.5, 34.4, 6.3, 9.2, S.door); h.plate(...side.s(x0, x1, zS), 20.5, 24.4, 10.8, 13.7, S.door);
}

function mrdc(h) {
  const LOW = -1, F = 8.1, R = 20.6, bar = [-312.4, -279.5, -289.7, -279.5, -289.7, -229.9, -302.8, -229.9, -302.8, -221.1, -312.4, -221.1], roof = { ...CAP, hex: '#8F8D86' };
  const put = (r, st, v0 = F) => { h.prism(r, LOW, R + 0.5, st, v0); h.roof(r, R, roof); h.collide(r, R, LOW); };
  put(bar, S.bar, F - 4.1); put(rect(-289.7, -253, -237.5, -229.9), S.bar, F - 4.1);
  // fin towers at the jogs of the outline
  for (let i = 0; i < 6; i++) {
    h.solid(rect(-314.1, -312.4, -255.9 + i * 6.08, -253.2 + i * 6.08), LOW, R + 2.6, S.brick);
    h.solid(rect(-289.7, -287.5, -277.2 + i * 6.08, -274.4 + i * 6.08), LOW, R + 2.6, S.brick);
  }
  // four rings: [centre, glass block, is this point of the ring left out because the building runs through it?]
  // The gap between ring and glass has a dark deck just under the lower sills, so nobody who lands there is trapped:
  // the openings are real and lead out.
  const RR = 13.5, N = 24, SILL = 11.6, rows = [[LOW, SILL], [14, 15.2], [17.6, 20.1]], gaps = [[SILL, 14], [15.2, 17.6]];
  for (const [cx, cz, b, cut] of [
    [-311.9, -291.2, [-321.2, -302.6, -300.5, -276], (x, z) => z > -281], [-330.4, -267.4, [-339.7, -312, -276.7, -258.1], (x) => x > -319.5],
    [-271.8, -245.5, [-281.1, -262.5, -254.8, -236], (x, z) => z > -237.5], [-253.7, -221, [-263, -244.4, -230.5, -211.7], (x, z) => z < -229.5 && x < -252]]) {
    put(rect(...b), S.block, 8);
    const P = circle(cx, cz, RR, N);
    h.use(h.plain('#6E6C67', ROOF)); h.cap(inset(P, 0.3), SILL - 0.12); h.collide(P, SILL - 0.12, LOW);
    const at = (i) => [P[(i % N) * 2], P[(i % N) * 2 + 1]], gone = (i) => { const p = at(i + N), q = at(i + N + 1); return cut((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); };
    for (let i = 0; i < N; i++) {
      if (gone(i)) continue;
      const p = at(i), q = at(i + 1), L = Math.hypot(q[0] - p[0], q[1] - p[1]), s = gone(i - 1) ? '' : 's', e = gone(i + 1) ? '' : 'e';   // ends hidden by the next piece
      const part = (s0, s1, y0, y1, hide) => h.collide(h.slab(p, q, s0, s1, y0, y1, -0.6, 0, S.ochre, hide), y1, y0);
      for (const [y0, y1] of rows) part(0, L, y0, y1, s + e);
      for (const [y0, y1] of gaps) {
        if (cz === -221 && y0 === SILL && (i === 5 || i === 6)) part(0, L, y0, y1, 'setb');                    // solid behind the door
        else { part(0, 0.6, y0, y1, s + 'tb'); part(L - 0.6, L, y0, y1, e + 'tb'); }
      }
    }
  }
  h.plate(...side.s(-256, -251.6, -207.5), 0.2, 4.1, 10.3, 13, S.door, 0.16);               // into the south-east ring
  // entry bay: white ribbed panels in a black frame
  const e = side.e(-289.7, -244.3, -237.5);
  h.slab(...e, 0, 6.8, LOW, R - 1, 0, 2, S.slate); h.collide(rect(-289.7, -287.7, -244.3, -237.5), R - 1, LOW);
  for (let i = 0; i < 3; i++) h.plate(...e, 0.5, 6.3, F + 3.2 + i * 2.8, F + 5.6 + i * 2.8, S.white, 2.14);
  h.plate(...e, 1.5, 5.4, F - 0.1, F + 2.8, S.door, 2.14);
  for (const [x0, x1, z0, z1, y] of [[-306, -296, -272, -262, 2.4], [-308, -300, -246, -236, 2], [-280, -270, -236, -232, 1.6]]) h.solid(rect(x0, x1, z0, z1), R, R + y, S.louvre);
}

function love(h) {
  const LOW = 5, V = 7.2, T = V + 4 * 4.2, G = 15.6;
  const put = (r, st, y = T, v0 = V) => { h.prism(r, LOW, y + 0.5, st, v0); h.roof(r, y, CAP); h.collide(r, y, LOW); };
  const barrel = (x0, x1, z0, z1, ns, y, rise) => {                                        // louvred attic under a barrel roof
    h.prism(rect(x0, x1, z0, z1), T, y, S.vents);
    const X0 = x0 - 0.8, X1 = x1 + 0.8, Z0 = z0 - 0.8, Z1 = z1 + 0.8;
    h.use(S.vents); h.cap(rect(X0, X1, Z0, Z1), y, false);
    h.vault(ns ? [[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]] : [[X0, Z1], [X0, Z0], [X1, Z0], [X1, Z1]], y, rise, S.seam, S.vents);
    h.collide(rect(x0, x1, z0, z1), y + rise * 0.8, T);
  };
  const stack = (x, z) => { h.use(S.concrete); h.box(rect(x - 0.6, x + 0.6, z - 0.6, z + 0.6), T, T + 3.4); h.use(S.seam); h.box(circle(x, z, 0.25, 6), T + 3.4, T + 6.2); };
  // north hall
  put(rect(-428, -399, -263, -218.2), S.love); put(rect(-432.4, -428, -258.3, -218.5), S.love);
  for (const [x0, x1, z0, z1] of [[-436.8, -432.4, -253, -242.9], [-436.8, -432.4, -233.4, -223.2], [-399, -393.6, -252.5, -242.2], [-399, -393.6, -232.7, -222.5]]) put(rect(x0, x1, z0, z1), S.panel);
  barrel(-424, -403, -263.6, -222, true, T + 2.6, 3.2);
  for (let i = 0; i < 6; i++) { stack(-426, -258 + i * 7); stack(-401, -258 + i * 7); }
  // south-east hall
  put(rect(-403.3, -366.4, -200.9, -172.7), S.love);
  for (const [x0, x1, z0, z1] of [[-399.3, -386, -205.5, -200.9], [-379.8, -366.4, -204.5, -200.9], [-401.9, -389.8, -172.7, -169], [-386.8, -380, -172.7, -169.5], [-377, -366.6, -172.7, -168]]) put(rect(x0, x1, z0, z1), S.panel);
  put(rect(-366.4, -361.2, -192.7, -175.6), S.concrete);
  barrel(-402.6, -366.8, -198.5, -176, false, T + 2, 3);
  for (let i = 0; i < 5; i++) { stack(-398 + i * 7, -200); stack(-398 + i * 7, -174.4); }
  // south-west block: concrete base, panel band with a ribbon window, brick above
  const b = [-422.8, -407.2, -199, -165], r = rect(...b);
  h.prism(r, LOW, T + 1, (i) => (i === 3 ? S.brick : S.love), G); h.roof(r, T + 0.5, CAP); h.collide(r, T + 0.5, LOW);
  const w = side.w(-422.8, -199, -165);
  h.slab(...w, 4, 26, LOW, G + 3.4, 0, 0.3, S.concrete); h.plate(...w, 4, 26, G + 3.4, G + 7.2, S.panel, 0.2);
  h.sign('J. ERSKINE LOVE JR. MANUFACTURING BUILDING', ...side.w(-423.1, -199, -165), 5.5, G + 2.4, 0.4, S.concrete, '#4A4C48');
  put(rect(-418.4, -414.8, -205.4, -199), S.concrete, T + 3.4);
  // lobby: bowed glass between the halls, pointed canopies over both doors
  const lob = ccw([-427.8, -218.4, -427.8, -211, -425.8, -208.6, -421.5, -206.6, -414.8, -205.2, -403.5, -205.2, -403.5, -218.4]);
  h.prism(lob, LOW, G, S.concrete); h.prism(lob, G, T + 0.3, S.lobby); h.roof(lob, T, { ...CAP, h: 0.3 }); h.collide(lob, T, LOW);
  for (const q of [[-427.6, -218.5, -433.5, -211.5, -423, -206.4], [-403.6, -216, -392.8, -214, -403.6, -207.4]]) { const c = ccw(q); h.use(S.stone); h.box(c, 19.2, 19.6); h.cap(c, 19.2, false); h.collide(c, 19.6, 19.2); }
  h.plate(...side.w(-427.8, -218.4, -211), 2.4, 6.3, G, G + 2.9, S.door); h.plate(...side.e(-403.5, -218.4, -205.2), 3, 6.9, G, G + 2.9, S.door);
}

export async function build(ctx) {
  const h = halls(ctx, meta.key);
  marc(h); mrdc(h); love(h);
  return h.finish();
}
