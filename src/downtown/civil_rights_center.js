// National Center for Civil and Human Rights, with the two wings opened on 8 November 2025. The old building (2014,
// Freelon Group with HOK) from lidar and the 2024 aerial: two curved walls that lean in, like cupped hands, about a glass
// front in the south and a bronze one in the north. The wings from the February 2026 satellite picture (+-1.5 m) and
// photographs of October 2025 to November 2026 (heights +-1.3 m); E marks an estimate by eye.
import { K, writer, lerp, at, rect, circle, curve, offset, orient } from './pemberton_kit.js';

export const meta = {
  key: 'dt_civil_rights_center', names: [{ name: 'Center for Civil and Human Rights', sub: 'Its plazas and terrace', ring: [351.4, 1186, 352.4, 1194.6, 357, 1198.6, 371, 1193.2, 389, 1197.4, 410, 1199.4, 421, 1195.4, 433, 1187.6, 439, 1176, 440, 1162, 433, 1141, 425.4, 1129.6, 413, 1127.6, 377.6, 1128, 388, 1141, 391, 1147, 372, 1153, 361, 1172] }],
  name: 'National Center for Civil and Human Rights', anchor: [400, 1172], keepNames: true, osmIds: ['w317976752', 'w907149338', 'w345699642'],
  facts: ['Opened in 2014, with two new wings since 8 November 2025', 'It keeps papers of Dr. Martin Luther King Jr.', 'The west wing is Arthur M. Blank Inspiration Hall, the east one the Shirley Clarke Franklin Pavilion'],
};
const C = { strip: '#dcc0a0', blade: '#dcb48c', rib: '#6b2f14', coping: '#b59a7c', bronze: '#43352a', copper: '#b4521c', copperE: '#bb7446', glass: '#5d7f82', conc: '#d6cdbb', pale: '#cfcac0', roof: '#eceae3', sedum: '#8a8f62', steel: '#8c9298', lawn: '#7c8f4c' };

export async function build(ctx) {
  const W = writer(ctx, 'dt_civil_rights_center'), { H, foot } = W, rev = (L) => L.slice().reverse(), trees = [];
  const lay = (R, ...a) => { W.sheet(R, ...a); ctx.treeless.push(Float32Array.from(R.flat())); };

  // ================================================================ the old building
  // each wall: its foot and its top edge with the heights; south to north for the west one, north to south for the east one
  const WF = curve([[370, 1194], [370.6, 1185], [372.6, 1176], [377.6, 1167.6], [385, 1161], [394.6, 1156.2], [402, 1153.8], [408.5, 1152.2]], 2), WT = curve([[375.9, 1192.4], [374.8, 1185], [375.8, 1176.6], [379.6, 1168.9], [386.3, 1162.6], [395.5, 1158], [404.5, 1155.2], [414.6, 1151.6]], 2);
  const EF = curve([[425.5, 1168.5], [423, 1174.5], [418.5, 1180.5], [412, 1186], [404, 1190], [396, 1192.6], [389, 1194.4]], 2), ET = curve([[422.6, 1161.4], [418.8, 1169], [415.4, 1175], [410.3, 1180.6], [403.2, 1185.3], [395.6, 1188.8], [387.6, 1191.6]], 2);
  const lean = (F, T, hi, side, blade = 0) => {   // side 1: outside is to the left of the walk; blade: the first pieces stand free in front of the glass, darker
    const n = Math.min(F.length, T.length), y = (i) => at(hi, i / (n - 1)), f = F.slice(0, n), t = T.slice(0, n), thick = 2.2, I = offset(t, side * -thick), J = offset(f, side * -1.3), low = (i) => W.H(f[i][0], f[i][1]) - .8; f[n - 1] = F[F.length - 1]; t[n - 1] = T[T.length - 1];
    if (blade) for (const [A, B] of [[I, t], [J, f]]) A[0] = [lerp(B[0][0], A[0][0], .4), lerp(B[0][1], A[0][1], .4)];
    let s = 0;
    for (let i = 0; i < n - 1; i++) {
      const l = Math.hypot(f[i + 1][0] - f[i][0], f[i + 1][1] - f[i][1]), a = [f[i][0], low(i), f[i][1]], b = [f[i + 1][0], low(i + 1), f[i + 1][1]], c = [t[i + 1][0], y(i + 1), t[i + 1][1]], d = [t[i][0], y(i), t[i][1]], q = side > 0 ? [b, a, d, c] : [a, b, c, d], u = side > 0 ? [s + l, s, s, s + l] : [s, s + l, s + l, s], v = q.map((p, k) => [u[k], p[1] - 11]);
      W.quad(...q, i < blade ? C.blade : C.strip, K.STRIPS, { t: v, p: i < blade ? 2 : 0 }); if (i < blade) W.quad([J[i][0], low(i), J[i][1]], [J[i + 1][0], low(i + 1), J[i + 1][1]], [I[i + 1][0], y(i + 1) - .35, I[i + 1][1]], [I[i][0], y(i) - .35, I[i][1]], C.blade, K.STRIPS, { p: 2 });
      const e = [I[i][0], y(i) - .35, I[i][1]], g = [I[i + 1][0], y(i + 1) - .35, I[i + 1][1]]; W.quad(...(side > 0 ? [c, d, e, g] : [d, c, g, e]), C.coping, K.RIB, { t: [[s, 0], [s + l, 0], [s + l, 2], [s, 2]] }); W.quad(...(side > 0 ? [g, e, [e[0], 29, e[2]], [g[0], 29, g[2]]] : [e, g, [g[0], 29, g[2]], [e[0], 29, e[2]]]), C.coping);
      s += l;
    }
    // its two ends: 2.2 m thick at the top, half that at the foot
    for (const [i, flip] of [[0, side > 0], [n - 1, side < 0]]) { const o = J[i], a = [f[i][0], low(i), f[i][1]], b = [o[0], low(i), o[1]], c = [I[i][0], y(i) - .35, I[i][1]], d = [t[i][0], y(i), t[i][1]]; W.quad(...(flip ? [a, b, c, d] : [b, a, d, c]), blade && !i ? '#c79a52' : '#c9b28f', K.PLAIN); }
    for (let i = 0; i < n - 1; i++) { const Q = offset(f, side * -1.6); W.solid([f[i], f[i + 1], Q[i + 1], Q[i]], y(i), 5); }
  };
  lean(WF, WT, [[0, 30.7], [.2, 31.4], [.5, 32.4], [.8, 33.2], [1, 33.7]], 1, 4);
  lean(EF, ET, [[0, 33.3], [.3, 32.6], [.7, 31.6], [1, 31]], 1);
  await W.breathe();
  // south front: fins of dark bronze before the glass, doors on the right; north front: bronze with a lit band on top and at the foot
  const pane = (a, b, c, d, v0) => { const u = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(...u); W.quad(a, b, c, d, C.glass, K.FINS, { p: 4.2, t: [a, b, c, d].map((p) => [((p[0] - a[0]) * u[0] + (p[2] - a[2]) * u[1]) / l, p[1] - v0]) }); };   // a slanting pane with level fins
  pane([371.4, 16.6, 1189.75], [388.6, 16.6, 1193.6], [388.6, 30.2, 1193.6], [376.6, 30.2, 1190.9], 17.5); W.bar([[376.6, 1190.6], [389, 1193.4]], .7, 29.9, 30.5, C.bronze);
  for (const s of [.18, .35, .52]) { const a = lerp(373.4, 388.6, s), b = lerp(1190.2, 1193.6, s); W.lathe(a, b - 1.2, [[.2, 17], [.2, 30]], 6, '#6d675e'); }
  W.box([[383.6, 1193.2], [388.6, 1194.3], [388.1, 1196.4], [383.1, 1195.3]], 20.6, 20.9, C.bronze); W.wall([[388.2, 1193.75], [383.8, 1192.75]], 17, 20.6, '#22282a', K.GLASS, { p: 1.1, v0: 17.5 });
  const NW = [[409.2, 1154.4], [421, 1165.2]]; W.wall(NW, foot, 15.2, '#6f7a70', K.GLASS, { p: 1.4, v0: 11.4 }); W.wall(NW, 15.2, 23.6, C.bronze, K.STONE, { p: 3.4, out: .15 }); W.wall(NW, 23.6, 26.8, '#8c9a90', K.GLASS, { p: 1.2, v0: 22.6 }); W.wall(NW, 26.8, 30.5, C.bronze, K.STONE, { p: 3.4, out: .15 });
  const inner = [...WT.slice(1, -2), [409.2, 1154.4], [421, 1165.2], ...ET.slice(3), [388.6, 1193.6], [376.6, 1190.9]];
  W.cap(inner, 30.1, C.sedum, K.SEDUM); W.solid(inner, 30.1, 5);
  { const w = rect(399, 1174, 411, 1187), c = orient([[399.4, 1174.6], [409.6, 1172.4], [412, 1179.6], [402.8, 1186]]); W.bar([...c, c[0]], .4, 30, 31.5, C.coping, 0, { open: true }); W.cap(c, 30.2, '#6c6f70'); for (let i = 0; i < 6; i++) { const x = 402.4 + (i % 2) * 2.4, z = 1176.4 + (i >> 1) * 2.5; W.lathe(x, z, [[1, 30.2], [1, 31.2], [0, 31.15]], 10, '#3a3e40'); } W.box(rect(407, 1175, 409.6, 1178), 30.2, 31.4, '#b9bcb8', K.SHUTTER); w; }
  for (const [x, z] of [[394.4, 1166], [405.8, 1164.6], [399.6, 1171.6], [385.6, 1173.8], [381, 1182.8], [394.6, 1182.8]]) W.box(rect(x - .7, z - .6, x + .7, z + .6), 30, 30.6, '#c9c4b4'); W.lathe(390.8, 1174.4, [[1.8, 30], [1.8, 30.5], [1.3, 30.55], [0, 30.35]], 14, '#b3a98f');
  await W.breathe();

  // ================================================================ the west wing of 2025: a box of copper panels that leans back to the top, most of all (3.5 m) at its south-west corner
  {
    const Y = 32, outer = curve([[391, 1147], [372, 1153], [366, 1160], [361, 1172], [358, 1190]], 2.2), base = (x, z) => foot(x, z);
    // from the south end to the north, outside on the left hand; the mapped outline lies half way up (E)
    const mid0 = rev(outer), shift = (d) => offset(mid0, d).map((p, i) => { const q = mid0[i], w = at([[1153, .35], [1172, 1], [1190, 1.75]], q[1]); return [lerp(q[0], p[0], w), lerp(q[1], p[1], w)]; }), footRing = shift(1), wallRing = shift(-1);
    const gl = (z) => z > 1179;   // the ground floor at the south-west corner is glass to y 21
    for (let i = 0; i + 1 < wallRing.length; i++) {
      const m = (footRing[i][1] + footRing[i + 1][1]) / 2, seg = [footRing[i], footRing[i + 1]], tp = [wallRing[i], wallRing[i + 1]], mid = tp.map((p, k) => [lerp(seg[k][0], p[0], .27), lerp(seg[k][1], p[1], .27)]), u0 = i * 2.2;
      if (gl(m)) { W.wall(seg, base, 21, '#36474b', K.GLASS, { p: 1.5, v0: 17, u0, top: mid }); W.wall(mid, 21, Y, C.copper, K.COPPER, { p: 1.2, u0, top: tp }); }
      else W.wall(seg, base, Y, C.copper, K.COPPER, { p: 1.2, u0, top: tp });
      // dark sheets that stand proud, in three staggered rows
      const d = [seg[1][0] - seg[0][0], seg[1][1] - seg[0][1]], l = Math.hypot(...d), N = [d[1] / l * .3, -d[0] / l * .3], R = [d[0] / l * .17, d[1] / l * .17], Q = (s, h, o, r) => { const t = (h - 16.8) / (Y - 16.8), p = [0, 1].map((k) => lerp(lerp(seg[0][k], seg[1][k], s), lerp(tp[0][k], tp[1][k], s), t)); return [p[0] + N[0] * o + R[0] * r, h, p[1] + N[1] * o + R[1] * r]; };
      for (let j = 0; j < 9; j++) {
        const v = (i * 9 + j) * 37 % 23 / 23, s = (j % 3 + .2 + v * .5) / 3, h = [17, 21.2, 26.6][j / 3 | 0] + v * 1.2, e = Math.min(h + 3.6 + v * 1.8, Y - .1); if (gl(m) && h < 21) continue;
        W.quad(Q(s, h, 1, 1), Q(s, h, 1, -1), Q(s, e, 1, -1), Q(s, e, 1, 1), C.rib, K.RIB); W.quad(Q(s, h, 1, -1), Q(s, h, 0, -1), Q(s, e, 0, -1), Q(s, e, 1, -1), C.rib); W.quad(Q(s, h, 0, 1), Q(s, h, 1, 1), Q(s, e, 1, 1), Q(s, e, 0, 1), C.rib);
      }
      W.solid([seg[0], seg[1], [seg[1][0] + 3, seg[1][1] + 1], [seg[0][0] + 3, seg[0][1] + 1]], Y, 5);
    }
    // south face: glass and one copper pier at the foot, over them one sheet of copper between two leaning edges
    const a = footRing[0], b = [363.8, 1190.8], A = wallRing[0], B = [365.4, 1191.1], f = (p, q) => [lerp(p[0], q[0], .27), lerp(p[1], q[1], .27)], a1 = f(a, A), b1 = f(b, B), c = [b[0] - 2.2, lerp(b[1], a[1], .3)], c1 = [c[0] + .3, lerp(b1[1], a1[1], .3)];
    W.wall([c, a], base, 21, '#36474b', K.GLASS, { p: 1.4, v0: 17, top: [c1, a1] }); W.wall([b, c], base, 21, C.copper, K.COPPER, { p: 1.1, top: [b1, c1] }); W.wall([b1, a1], 21, Y, C.copper, K.COPPER, { p: 1.1, u0: 4, top: [B, A] });
    for (const [s, h, e] of [[.22, 26.2, 29.8], [.34, 25.6, 30.4], [.42, 27.8, 31.6], [.6, 21.4, 25.2], [.7, 22.2, 26.6]]) { const g = (r, o, y) => { const t = (y - 21) / (Y - 21), x = lerp(lerp(a1[0], A[0], t), lerp(b1[0], B[0], t), s) + r; return [x, y, lerp(lerp(a1[1], A[1], t), lerp(b1[1], B[1], t), s) + o]; }; W.quad(g(0, .3, h), g(.5, .3, h), g(.5, .3, e), g(0, .3, e), '#8f3f16', K.RIB); W.quad(g(0, 0, h), g(0, .3, h), g(0, .3, e), g(0, 0, e), C.rib); W.quad(g(.5, .3, h), g(.5, 0, h), g(.5, 0, e), g(.5, .3, e), C.rib); }
    W.sign('Arthur M. Blank', [362.9, 20.1, 1190.96], [.99, .13], .2, 0, '#a94c1a'); W.sign('Inspiration Hall', [362.9, 19.75, 1190.96], [.99, .13], .2, 0, '#a94c1a');
    const N0 = wallRing[wallRing.length - 1], n0 = footRing[footRing.length - 1]; W.wall([n0, [393, 1156]], base, Y, C.copper, K.COPPER, { p: 1.2, top: [N0, [393, 1156]] });
    const back = [B, [366.6, 1176.8], [371.6, 1169.6], [384.4, 1160.6], [393, 1156]]; W.wall(rev(back), 22, Y, C.copper, K.COPPER, { p: 1.2 }); W.wall(back, 22, 23, C.copper); W.wall([[365.4, 1184.4], b], foot, 22, C.copper, K.COPPER, { p: 1.2 });
    const R = [...rev(wallRing), ...back]; W.cap(R, Y - .5, C.roof, K.ROOF); const E = orient(R); W.bar([...E, E[0]], .35, Y - .6, Y + .02, '#8e4116', 0, { open: true }); W.solid([...footRing, [393, 1156], ...rev(back)], Y - .5, 5);
    // glass link to the old wall
    const lk = [[365.2, 1187.6], [371.2, 1186.6], [371.6, 1184], [374, 1176], [379, 1167.6], [386.4, 1161.2], [394, 1157], [384.4, 1160.6], [371.6, 1169.6], [366.6, 1176.8]]; W.cap(lk, 27.6, C.roof, K.ROOF); pane([365, 16.4, 1187.7], [370.9, 16.4, 1186.7], [374.4, 27.8, 1186.1], [365.4, 27.8, 1187.6], 17.3); W.wall([[394, 1157], [393, 1156]].reverse(), foot, 27.6, C.glass, K.GLASS, { p: 1.4 }); W.solid(lk, 27.6, 5);
    // cafe terrace behind a low wall, the wall with the name
    lay([[356.4, 1192.4], [365, 1192.2], [371, 1192.6], [366, 1197], [357, 1198.2], [352.4, 1194.6], [351.4, 1186], [355.6, 1184]], C.pale, K.PAVE, .075, { p: 1.5 });
    const nm = [[354.6, 1197.4], [360, 1197.8], [366, 1196.2], [371.2, 1192.8]], Nw = nm; W.bar(Nw, .4, foot, (x, z) => at([[354.6, 18.1], [371.2, 18.75]], x), C.conc, K.STONE, { p: 3 }); W.solidBar(Nw, .4, 18.6, 15);
    { const q = [[356.4, 1197.65], [360.4, 1197.8], [366.2, 1196.1]], s0 = .04; W.bar([q[0], q[1], q[2]].map((p) => [p[0] + .0, p[1] + .03]), .44, 17.5, 18.3, C.conc, 0); const d = [q[2][0] - q[1][0], q[2][1] - q[1][1]], l = Math.hypot(...d), r = [d[0] / l, d[1] / l]; W.sign('CENTER FOR CIVIL AND HUMAN RIGHTS', [lerp(q[1][0], q[2][0], .5) - r[1] * .27, 17.62, lerp(q[1][1], q[2][1], .5) + r[0] * .27 + s0], r, .3, 1, C.conc); }
    for (const [x, z] of [[358.4, 1194.2], [361.8, 1194.6]]) { const y = H(x, z); W.lathe(x, z, [[.04, y], [.04, y + 2.2]], 5, C.steel); W.lathe(x, z, [[1.3, y + 2.1], [0, y + 2.6]], 8, '#cdb9a0'); W.lathe(x, z, [[0, y + 2.55], [1.3, y + 2.08]], 8, '#8d8070'); W.lathe(x, z, [[.4, y + .72], [0, y + .74]], 8, '#b9bcb8'); W.solid(circle(x, z, .35, 6), y + .74, y - 1, { walkable: false }); }
    W.hedge(curve([[350.6, 1190], [354, 1191.6], [355.4, 1189]], 1.4), 1.8, 1.1, '#4b6232'); for (let i = 0; i < 16; i++) W.shrub(353.4 + (i % 4) * 1.3 + (i * 7 % 3) * .3, 1176 + (i >> 2) * 2.5, .6, .7, i % 2 ? '#5f7a3c' : '#8a8d52');
    trees.push(352.8, 1193.2, 0, .32, 362.4, 1195.2, 0, .32);
  }
  await W.breathe();

  // ================================================================ the east wing of 2025: a copper wall in the slope, behind it a terrace level with the south plaza
  {
    const L = curve([[410, 1198], [416, 1196.4], [421, 1194], [427.6, 1190.2], [433, 1186], [436, 1181], [437.6, 1176], [439, 1169]], 1.8), top = (z) => at([[1169, 12.9], [1178, 17.5], [1186, 21.4], [1194, 22.8], [1198, 23.5]], z), rise = L.map((p) => top(p[1])), n = L.length;
    W.wall(rev(L), foot, (x, z) => top(z), C.copperE, K.COPPER, { p: 1.1, u0: 2, out: .5, outHi: 0, round: true });   // the foot stands .5 m out
    W.wall(L, (x, z) => Math.min(15, top(z) - 1), (x, z) => top(z), C.copperE, K.COPPER, { p: 1.1, out: .5, round: true }); for (let i = 0; i + 1 < n; i++) { const I = offset(L, .5); W.quad([L[i][0], rise[i], L[i][1]], [I[i][0], rise[i], I[i][1]], [I[i + 1][0], rise[i + 1], I[i + 1][1]], [L[i + 1][0], rise[i + 1], L[i + 1][1]], '#9a5c36'); }
    W.wall([L[0], offset(L, .5)[0]], foot, rise[0], C.copperE, K.PLAIN); W.solidBar(L, .7, (x, z) => top(z), 5);
    // five slanted slots near its west end
    for (const s of [2, 2.6, 3.4, 4, 4.6]) { const i = Math.floor(s), t = s - i, p = [lerp(L[i][0], L[i + 1][0], t), lerp(L[i][1], L[i + 1][1], t)], d = [L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]], l = Math.hypot(...d), r = [d[0] / l, d[1] / l], nn = [-r[1] * .3, r[0] * .3], q = (u, y) => [p[0] + r[0] * u + nn[0], y, p[1] + r[1] * u + nn[1]], Y1 = top(p[1]) - .9; W.quad(q(-.1, Y1 - 1.9), q(.2, Y1 - 1.9), q(.45, Y1), q(.15, Y1), '#15130f', K.PLAIN); }
    // the terrace and the planted slope that sinks behind the wall to the north plaza
    const TY = 17.55, inN = [421.9, 1177.2], T = [[404.6, 1191], [412.4, 1187], [418.8, 1181.4], inN, [436.2, 1177.6], ...offset(L, .2).filter((p) => p[1] > 1177.8).reverse()];
    W.sheet(T, C.pale, K.PAVE, .05, { p: 2.2, y: TY }); W.solid(T, TY, 5); ctx.treeless.push(Float32Array.from(T.flat()));
    const G = [inN, [425.9, 1169.4], [438.4, 1169.4], [436.9, 1176], [436, 1177.6]]; W.cap(G, (x, z) => Math.min(TY - .45, top(z) - .6), '#68743f', K.SEDUM); for (let z = 1169.4; z < 1177; z += 1.6) { const q = z + 1.6, e = (a) => lerp(425.9, 421.9, (a - 1169.4) / 7.8); W.solid([[e(z), z], [438.4 - (z - 1169.4) * .3, z], [438.4 - (q - 1169.4) * .3, q], [e(q), q]], Math.min(TY - .45, top((z + q) / 2) - .6), 5, { walkable: true }); }
    W.wall([[425.6, 1169.35], [439, 1169.35]], foot, 12.9, C.copperE, K.COPPER, { p: 1.1 }); W.bar([inN, [436, 1177.6]], .25, TY - 1.2, TY + .35, C.conc); W.bar([inN, [436, 1177.6]], .06, TY + 1.05, TY + 1.12, C.steel); for (let i = 0; i < 8; i++) W.post(lerp(inN[0], 436, i / 7), lerp(inN[1], 1177.6, i / 7), .05, TY, TY + 1.1, C.steel); W.solidBar([inN, [436, 1177.6]], .3, TY + 1.12, TY - 2);
    const rail = L.filter((p) => p[1] < 1184 && p[1] > 1176); W.bar(offset(rail, .9), .06, TY + 1.05, TY + 1.12, C.steel); W.solidBar(offset(rail, .9), .1, TY + 1.12, TY - 1);
    // flat entrance roof from the old wall to the new one, a round steel column, the lobby glass, the letters on the terrace side
    const RF = [[402.6, 1190.6], [411.6, 1186.4], [416, 1183.4], [424.6, 1190.8], [416.6, 1195.6], [409.9, 1197.6], [405.4, 1196.2]], r2 = orient(RF); W.cap(RF, 21.6, C.roof, K.ROOF); W.cap(RF, 21.2, '#b99a78', K.SOFFIT, { up: false }); W.wall([...r2, r2[0]], 21.2, 21.6, '#cdb08a'); W.solid(RF, 21.6, 21.2);
    for (const [x, z] of [[407.4, 1194.9], [413.8, 1192.4]]) { W.lathe(x, z, [[.16, 17], [.16, 21.2]], 10, '#b5ab98'); W.solid(circle(x, z, .18, 6), 21.2, 16, { walkable: false }); }
    W.wall([[413.6, 1186.4], [405.4, 1190.6]], TY - .2, 21.2, '#4b5c60', K.GLASS, { p: 1.3, v0: TY }); const at2 = (i, y) => { const p = offset(L, .56)[i]; return [p[0], y, p[1]]; }, q = L[1], dd = [L[0][0] - L[2][0], L[0][1] - L[2][1]], l2 = Math.hypot(...dd), rr = [dd[0] / l2, dd[1] / l2]; q;
    ['Shirley', 'Clarke', 'Franklin', 'Pavilion'].forEach((w, i) => { const p = at2(1, 20.45 - i * .5); W.sign(w, [p[0] + rr[1] * .03, p[1], p[2] - rr[0] * .03], rr, .3, 0, '#b56c3e'); });
  }
  await W.breathe();

  // ================================================================ plazas: south 17.5 (paved by Pemberton Place), north 11.4
  lay([[378, 1128.4], [413, 1128], [425.4, 1130], [419, 1135.2], [428.4, 1138.4], [431.8, 1143], [433.6, 1152], [433.4, 1161], [431.6, 1168.8], [425.6, 1168.8], [421, 1165], [409, 1153.6], [394, 1156.6], [392.4, 1149], [391, 1146.4], [388.8, 1140.2], [386, 1134.4]], C.pale, K.PAVE, .05, { p: -3 });
  const lens = curve([[393, 1150.4], [393.6, 1146.8], [397.6, 1141.6], [403.6, 1138.4], [409.6, 1138.6], [411.6, 1140.4], [407.6, 1143.6], [400.4, 1147.8], [395.4, 1151.4]], 2, true); W.sheet(lens, '#5c4038', K.MULCH, .1); ctx.treeless.push(Float32Array.from(lens.flat())); W.ringBar(lens, .35, foot, (x, z) => H(x, z) + .4, C.conc); W.solidBar([...lens, lens[0]], .35, (x, z) => H(x, z) + .4, 8);
  for (let i = 0; i < 18; i++) { const t = i / 17, x = lerp(396, 408.6, t), z = lerp(1147.4, 1140.6, t) + (i % 3 - 1) * 1.1; W.shrub(x, z, .75, .7, i % 4 ? '#4b6232' : '#6a3443'); } trees.push(409, 1140.6, 2, .6, 399.4, 1145.2, 0, .4);
  const lw = curve([[418.9, 1135.2], [422.4, 1132], [425.6, 1130], [433, 1128.7], [441, 1128.3]], 2); W.bar(lw, .4, foot, (x, z) => Math.max(H(x, z) + .5, 11.9), C.conc, K.STONE, { p: 2 }); W.solidBar(lw, .4, 12.2, 5);
  // the quotations: two frames of steel and glass that lean together to an A, each in a half-round pool
  { const c = [423.2, 1147.4], a = [-.513, .859], b = [.859, .513], y0 = 11.3, y1 = 20.7, e = (s, o, h) => { const k = (h - y0) / (y1 - y0), d = lerp(4.3, .35, Math.pow(Math.max(0, k), .8)) * s, w = lerp(1, .72, k); return [c[0] + a[0] * d + b[0] * o * w, h, c[1] + a[1] * d + b[1] * o * w]; };
    for (const s of [1, -1]) {
      const f = [c[0] + a[0] * 4.3 * s, c[1] + a[1] * 4.3 * s], H0 = H(...f);
      for (const o of [-1.5, 1.5]) for (let i = 0; i < 4; i++) { const h0 = lerp(y0 - .4, y1, i / 4), h1 = lerp(y0 - .4, y1, (i + 1) / 4); W.tube(e(s, o, h0), e(s, o, h1), lerp(.38, .24, (i + .5) / 4), 4, C.steel); }
      W.tube(e(s, -1.7, y1), e(s, 1.7, y1), .26, 4, C.steel);
      const g = [e(s, -1.2, 12.6), e(s, 1.2, 12.6), e(s, 1.2, 20.3), e(s, -1.2, 20.3)]; W.quad(...g, '#a9c0c2', K.GLASS, { p: 9 }); W.quad(g[1], g[0], g[3], g[2], '#a9c0c2', K.GLASS, { p: 9 });
      const P = Array.from({ length: 11 }, (_, i) => { const t = Math.PI * (i / 10), u = [a[0] * s, a[1] * s]; return [f[0] + (b[0] * Math.cos(t) + u[0] * Math.sin(t)) * 3 - u[0] * .6, f[1] + (b[1] * Math.cos(t) + u[1] * Math.sin(t)) * 3 - u[1] * .6]; }); W.cap(P, H0 + .32, '#3f5358', K.WATER); W.ringBar(P, .35, H0 - .5, H0 + .42, C.conc); W.solid(P, H0 + .4, H0 - 1, { walkable: false });
      W.solid([e(s, -1.9, y0), e(s, 1.9, y0), e(s, 1.9, 13.4), e(s, -1.9, 13.4)].map((p) => [p[0], p[2]]), 14, 5, { walkable: false });
    } }
  // six white seats in pairs along the edge of the slope
  for (const [x, z] of [[428.5, 1139.8], [430.4, 1143.6], [431.2, 1148.2], [432.2, 1152.7], [432.6, 1158], [432.2, 1161.3]]) { const y = H(x, z) + .05; W.box(rect(x - .55, z - .8, x + .55, z + .8), y + .38, y + .48, '#34383a'); for (const o of [-.8, .8]) W.box(rect(x - .6, z + o - .05, x + .6, z + o + .05), y - .1, y + .85, '#eceae4'); W.box(rect(x + .5, z - .8, x + .6, z + .8), y + .4, y + .85, '#eceae4'); W.solid(rect(x - .6, z - .85, x + .6, z + .85), y + .5, y - 1); }
  // light columns of the north plaza, slim elms beside the slope
  for (const [x, z] of [[424, 1136.6], [428.4, 1164.6], [414, 1133], [398, 1133.4]]) { const y = H(x, z); W.post(x, z, .2, y - .2, y + 3.1, '#2c2723'); W.post(x, z, .21, y + 3.1, y + 4, '#ffe9c4', K.GLOW); W.solid(circle(x, z, .16, 6), y + 4, y - 1, { walkable: false }); }
  for (const [x, z] of [[437.4, 1146], [437.6, 1151], [437, 1156.4], [436, 1161.4], [434.8, 1166]]) { const y = H(x, z); W.lathe(x, z, [[.12, y - .2], [.08, y + 1.9]], 5, '#5a4a3c'); W.lathe(x, z, [[.25, y + 1.3], [.85, y + 2.6], [.8, y + 4.6], [.4, y + 6.4], [0, y + 7.4]], 7, '#4f6b36', K.LEAF); W.solid(circle(x, z, .2, 6), y + 5, y - 1, { walkable: false }); }
  trees.push( 429, 1132.6, 0, .45, 435.6, 1131.6, 0, .45, ...[[366, 1133], [368.6, 1143], [364.6, 1152.4], [359.4, 1160], [378, 1133.6], [383, 1133]].flatMap((p, i) => [p[0], p[1], i % 2 ? 2 : 0, .55]));
  // black fence round the big lawn toward the avenue and from the wing to Ivan Allen Jr Boulevard; it ends at the south
  W.fence([[439.6, 1169.6], [443.6, 1174], [447.6, 1158], [452.6, 1141], [454.8, 1131.6], [454.8, 1124.6], [466, 1123], [479.6, 1122.6], [483.6, 1124.8], [485, 1128.6], [483.6, 1165], [481.6, 1200]], 1.3);
  (ctx.anchors.regionTrees ||= []).push(...trees);
  return W.finish();
}
