// The Fox Theatre, 660 Peachtree St NE (1929), one block south-east of Tech Square. Cream and tan striped brick,
// the onion dome over the Ponce de Leon front, two verdigris side domes, the minarets, marquee and FOX blade sign on
// Peachtree. Plan and dome diameters from the OSM parts; other sizes are estimates from two Wikimedia Commons photos
// (Side_and_elevated_view_of_Fabulous_Fox_Threater.JPG, Fox_Theatre,_Atlanta_(2024)-104A8449.jpg).
// Geometry kit and facade material are shared with skyline.js.
import { K, kit, rect, circle } from './skyline.js';

export const meta = {
  key: 'fox_theatre',
  name: 'Fox Theatre',
  osmIds: ['w208355446'],
  anchor: [1094, 235],
  facts: [
    'Opened on Christmas Day 1929',
    'Begun as the Yaarab Temple, a Shriners\' headquarters',
    'Saved from demolition by a public campaign in the 1970s',
  ],
};

const BRICK = '#CFC1A3', TRIM = '#E4D7B8', DARK = '#2E2A26';
const HALL = [1093.1, 236, 1094.5, 219.3, 1091.2, 219, 1092.2, 205.4, 1089.1, 205.2, 1089.3, 201.9, 1097.5, 202.6, 1098.1, 195.9, 1122.7, 197.7, 1120, 234.5, 1106.7, 233.5, 1106.6, 236.5];
const FRONT = [1106.6, 236.5, 1105.8, 256.5, 1083.2, 256.7, 1083.6, 250.4, 1088.9, 250.8, 1089.8, 237.8, 1093.1, 236];
const ENTRY = [1142.7, 216.9, 1141.8, 228.9, 1125.1, 227.7, 1126, 215.7];

const MINARETS = [[1140.6, 218.9], [1140, 227.1]];

export async function build(ctx) {
  const k = kit(ctx), { style, quad, walls, cap, box, pyramid, loft, beam, Y, ring, side, panel, along } = k;
  const outline = ring('w208355446');
  if (!outline) return null;
  // the OSM outline takes in the marquee over the sidewalk: pull that corner back to the wall
  const base = [];
  for (let i = 0; i < outline.length; i += 2) {
    if (outline[i] > 1145) base.push(ENTRY[0], ENTRY[1]); else if (outline[i] < 1144) base.push(outline[i], outline[i + 1]);
  }
  const aud = ring('w1341948188');
  k.blocks('fox_theatre', 'w208355446', [
    [base, null, 8, K.STRIPE, BRICK], ['w1341948188', 8, 24, K.STRIPE, BRICK], [HALL, 8, 20.2, K.STRIPE, BRICK], [FRONT, 8, 16.5, K.STRIPE, BRICK],
    ['w1341948189', 8, 16.5, K.STRIPE, BRICK], ['w1341948190', 8, 16.5, K.STRIPE, BRICK], [ENTRY, 8, 13, K.STRIPE, BRICK],
    [rect(1083.4, 1089.1, 250.7, 256.5), 16.5, 18, K.STRIPE, BRICK], [rect(1099.2, 1105.6, 250.7, 256.4), 16.5, 18, K.STRIPE, BRICK],
  ]);
  // crenellated parapets
  style(K.PLAIN, BRICK);
  for (const [r, y] of [[HALL, 20.2], [FRONT, 16.5], [ENTRY, 13], [aud || HALL, aud ? 24 : 20.2]]) along(r, 1.6, (x, z) => box(rect(x - 0.4, x + 0.4, z - 0.4, z + 0.4), Y(y), Y(y + 1)));

  // ---- the Ponce de Leon front: horseshoe arches as flat layers on the wall, s = metres from its east corner
  const S = side(base, 0, 1), E = side(base, 1, 0);
  // a door or window w wide from y0 in one outline: the jambs run up to where they meet the horseshoe head
  function arch(s, w, y0, y1, o) {
    const r = w * 0.56, c = y1 + w * 0.3, a0 = -Math.acos(0.5 / 0.56), n = w > 5 ? 20 : 12;
    const p = (i) => { const a = a0 + (i / n) * (Math.PI - 2 * a0); return [1139.5 - s - r * Math.cos(a), Y(c + r * Math.sin(a)), 256.2 + s * 0.0097 + o]; };
    const m = [1139.5 - s, p(0)[1], p(0)[2]], foot = (v) => [v[0], Y(y0), v[2]];
    const flat = (q) => quad(q, [0, 0, 1], q.map((v) => [v[0], v[1] - k.pad]));
    flat([p(0), m, foot(m), foot(p(0))]); flat([m, p(n), foot(p(n)), foot(m)]);
    for (let i = 0; i < n; i += 2) flat([m, p(i), p(i + 1), p(i + 2)]);
  }
  const MID = 45.4;   // the axis of the great arch and the dome, x 1094
  style(K.PLAIN, TRIM); arch(MID, 8.6, 0, 5, 0.15);
  style(K.PLAIN, '#A48D66'); arch(MID, 7.4, 0, 5, 0.3);
  style(K.PLAIN, TRIM); panel(base, S, MID - 3.6, MID + 3.6, Y(5.9), Y(6.7), 0.45);          // balcony
  style(K.LIT, '#3A3024', 12);   // dark by day, one warm glow at night
  arch(MID, 2.3, 0.2, 3.4, 0.45);
  for (const d of [-1, 1]) {
    arch(MID + d * 2.5, 1.5, 0.2, 2.8, 0.45);
    for (const t of [0, 1.5]) arch(MID + d * (0.75 + t), 0.9, 7.2, 8.8 - t * 0.5, 0.45);     // the window above the balcony
    const c = MID + d * 8;
    arch(c, 2.4, 0.2, 3, 0.2);
    for (const t of [-0.6, 0.6]) { arch(c + t, 0.8, 8.2, 9.8, 0.2); arch(c + t, 0.4, 12.6, 14, 0.2); }
  }
  // ---- shopfronts along Ponce and Peachtree, the doors under the marquee
  const shop = (i, a, b) => {
    style(K.WARM, DARK, 0.6); panel(base, i, a, b, Y(0.9), Y(4.4));
    style(K.PLAIN, '#6B4A32'); panel(base, i, a, b, Y(4.4), Y(5.5));
  };
  for (let s = 1.6; s < 30; s += 5.4) shop(S, s, s + 4.2);
  for (let s = 1.2; s < 24; s += 5.4) shop(E, s, s + 4.2);
  const door = ENTRY.slice(0, 4);
  style(K.WARM, '#4A2F22', 0.2); panel(door, 0, 1, 11, Y(0.9), Y(4.4));

  // ---- domes: [radius, height] profiles. The main one is tiled in a brown diamond lattice
  const cx = 1094.3, cz = 251, SEG = 24;
  style(K.PLAIN, TRIM); walls(circle(cx, cz, 4.7, SEG), Y(16.5), Y(18));
  style(K.LATTICE, '#8F6A5C', 0.4);
  const prof = [[4.9, 18], [5.2, 19.2], [5.2, 20.5], [4.9, 21.9], [4.3, 23.3], [3.4, 24.6], [2.3, 25.8], [1.1, 26.8], [0.15, 27.6]];
  for (let j = 0; j + 1 < prof.length; j++) {
    const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], n = Math.hypot(y1 - y0, r0 - r1);
    for (let i = 0; i < SEG; i++) {
      const a = (i / SEG) * 2 * Math.PI, b = ((i + 1) / SEG) * 2 * Math.PI, m = (a + b) / 2, p = (r, t, y) => [cx + r * Math.cos(t), Y(y), cz + r * Math.sin(t)];
      const u0 = i * 2 / 3, u1 = (i + 1) * 2 / 3, v0 = j * 0.75, v1 = v0 + 0.75;   // 16 diamonds round
      quad([p(r0, a, y0), p(r0, b, y0), p(r1, b, y1), p(r1, a, y1)], [Math.cos(m) * (y1 - y0) / n, (r0 - r1) / n, Math.sin(m) * (y1 - y0) / n], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
    }
  }
  style(K.PLAIN, '#B08A3C'); beam([cx, Y(27.4), cz], [cx, Y(29.4), cz], 0.16); box(rect(cx - 0.3, cx + 0.3, cz - 0.1, cz + 0.1), Y(29), Y(29.6));
  const dome = (x, z, y, r, h, n) => {
    let a = r, b = y;
    for (const [s, t] of [[0.94, 0.35], [0.72, 0.7], [0.4, 0.92]]) { loft(circle(x, z, a, n), Y(b), circle(x, z, r * s, n), Y(y + h * t)); a = r * s; b = y + h * t; }
    pyramid(circle(x, z, a, n), Y(b), Y(y + h));
  };
  style(K.RIB, '#7FB0A0', 0.6); dome(1086.4, 253.6, 18, 2.8, 3, 16); dome(1102.1, 253.5, 18, 2.8, 3, 16);

  // ---- Peachtree: two minarets, the marquee, the blade sign
  for (const [x, z] of MINARETS) {
    style(K.STRIPE, BRICK); walls(circle(x, z, 1.7, 8), Y(8), Y(17.4));
    style(K.PLAIN, BRICK); loft(circle(x, z, 1.7, 8), Y(17.4), circle(x, z, 2.1, 8), Y(18)); box(circle(x, z, 2.1, 8), Y(18), Y(18.8));
    walls(circle(x, z, 1.2, 8), Y(18.8), Y(21.2));
    style(K.WARM, DARK, 0.4); for (let i = 0; i < 8; i += 2) panel(circle(x, z, 1.2, 8), i, 0.2, 0.72, Y(19.2), Y(20.7), 0.12);
    style(K.RIB, '#A79F8C', 0.4); dome(x, z, 21.2, 1.35, 2, 8);
  }
  const mq = ring('w1341948185');
  if (mq) {
    style(K.LIT, '#8E2026', 0.4); walls(mq, Y(4.4), Y(7.2)); cap(mq, Y(7.2));
    style(K.LIT, '#F5D9A0', 1.6); cap(mq, Y(4.4), false);
    for (let i = 0; i < mq.length / 2; i++) {
      const L = Math.hypot(mq[(i * 2 + 2) % mq.length] - mq[i * 2], mq[(i * 2 + 3) % mq.length] - mq[i * 2 + 1]);
      style(K.LIT, '#F2CF86', 2); panel(mq, i, 0, L, Y(4.4), Y(4.9), 0.13); panel(mq, i, 0, L, Y(6.8), Y(7.2), 0.13);
      style(K.LIT, '#E8E6DE', 1); panel(mq, i, 0.4, L - 0.4, Y(5.1), Y(6.6), 0.13);
    }
    ctx.collide.addPolygon(new Float32Array(mq), { top: Y(7.2), bottom: Y(4.4), id: 'fox_theatre:marquee' });
  }
  const bx = 1144.4, bz = 219, letters = {   // strokes on a 1 x 2 grid, centre 0
    F: [[-0.5, -1, -0.5, 1], [-0.5, 1, 0.5, 1], [-0.5, 0.1, 0.35, 0.1]],
    O: [[-0.5, -0.7, -0.5, 0.7], [0.5, -0.7, 0.5, 0.7], [-0.5, 0.7, -0.2, 1], [-0.2, 1, 0.2, 1], [0.2, 1, 0.5, 0.7], [-0.5, -0.7, -0.2, -1], [-0.2, -1, 0.2, -1], [0.2, -1, 0.5, -0.7]],
    X: [[-0.5, -1, 0.5, 1], [-0.5, 1, 0.5, -1]],
  };
  style(K.LIT, '#B3262B', 0.55); box(rect(bx - 1.1, bx + 1.1, bz - 0.35, bz + 0.35), Y(8.2), Y(19.2)); cap(rect(bx - 1.1, bx + 1.1, bz - 0.35, bz + 0.35), Y(8.2), false);
  pyramid(rect(bx - 0.8, bx + 0.8, bz - 0.35, bz + 0.35), Y(19.2), Y(20.6));
  beam([1141, Y(17.8), bz], [bx - 1, Y(17.8), bz], 0.3); beam([1141, Y(9.5), bz], [bx - 1, Y(9.5), bz], 0.3);
  style(K.LIT, '#D9A93C', 1);
  for (const x of [bx - 1.1, bx + 1.1]) beam([x, Y(8.2), bz], [x, Y(19.4), bz], 0.24);
  style(K.LIT, '#F2E6C0', 2);
  for (const f of [1, -1]) 'FOX'.split('').forEach((c, i) => {   // f = 1: the south face, read with west on the left
    const y = 17 - i * 3.3, z = bz + f * 0.4;
    for (const [x0, y0, x1, y1] of letters[c]) beam([bx + f * x0 * 1.2, Y(y + y0 * 1.15), z], [bx + f * x1 * 1.2, Y(y + y1 * 1.15), z], 0.34);
  });

  // the roofs above the walls are solid, and nothing grows in front of the arch or the blade sign
  const solid = (x, z, r, y0, y1) => ctx.collide.addCircle(x, z, r, { top: Y(y1), bottom: Y(y0), id: 'fox_theatre:roof' });
  solid(cx, cz, 4.9, 16.5, 22.5); solid(cx, cz, 3, 22.5, 25.5);
  for (const x of [1086.4, 1102.1]) solid(x, 253.55, 2.3, 18, 20.2);
  for (const [x, z] of MINARETS) { solid(x, z, 1.8, 8, 18.8); solid(x, z, 1.25, 18.8, 22.4); }
  ctx.collide.addBox(bx, bz, 1.1, 0.35, 0, { top: Y(19.2), bottom: Y(8.2), id: 'fox_theatre:sign' });
  ctx.treeless.push(new Float32Array(rect(1082, 1108, 256.5, 276)), new Float32Array(rect(1141, 1152, 212, 232)));

  // the white cone on the Georgian Terrace's corner turret across Peachtree (its walls are procedural)
  const tr = ctx.world.byId.get('w1341948172');
  if (tr) {
    style(K.PLAIN, '#E4E6E4'); pyramid(circle(1191.9, 207.8, 5.9, 12), tr.top + 1.05, tr.top + 7); beam([1191.9, tr.top + 6.5, 207.8], [1191.9, tr.top + 9.5, 207.8], 0.3);
    ctx.collide.addCircle(1191.9, 207.8, 3, { top: tr.top + 4, bottom: tr.top, id: 'fox_theatre:terrace-cone' });
  }

  const mesh = k.mesh('fox_theatre');
  ctx.castShadow(mesh);
  const group = new ctx.THREE.Group();
  group.add(mesh);
  return group;
}
