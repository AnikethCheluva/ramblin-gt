// The buildings round Centennial Olympic Park, one mesh on skyline.js' facade material. Outlines: OSM. Heights: OSM parts,
// published ones and sun shadows on the 2026 aerials (S/dt/olympic/olympic.md part 4.8 says which). Lettering, awnings
// and billboard go into the park's solids, whose material has the signs.
import { K, kit, rect, circle, ccw, scaleR, place } from '../landmarks/skyline.js';
import { M } from './olympic_look.js';

export const EDGE_IDS = ['w40712910', 'w40711971', 'w40712273', 'w680241801', 'w192795412', 'w192938893', 'w680241798', 'w40860491', 'w28912187', 'w537437628', 'w270358233', 'w270358204'];
const KEY = 'dt_olympic_park';
const CANOPIES = [[518, 1671, -18], [514.6, 1680.6, -18], [511.6, 1690, -18], [534.4, 1677.4, -18], [531, 1687.4, -18], [527, 1697.2, -18], [522.8, 1708.2, -18], [563.6, 1677.6, 90], [574, 1677.6, 90], [584.4, 1677.6, 90], [597.6, 1677.6, 90], [588, 1692, 0], [572, 1699, -20], [567.4, 1707.6, -20],
  [600, 1701, 45], [589.4, 1708, 45], [608.6, 1710.6, 45], [595, 1714.4, 45], [617.6, 1721, 45], [585, 1723.6, 45], [601, 1721, 45], [607, 1728, 45], [590, 1731, 45], [596.4, 1737.6, 45]];

export async function edges(ctx, S) {
  const k = kit(ctx), { style, quad, walls, cap, box, loft, beam, Y, ring, side, panel, bands } = k, rest = async () => { if (ctx.due?.()) await ctx.rest(); };
  const blocks = (id, rows) => k.blocks(KEY, id, rows), far = (r, x, z) => { let b = 0, m = -1e9; for (let i = 0; i < r.length; i += 2) { const d = r[i] * x + r[i + 1] * z; if (d > m) { m = d; b = i; } } return [r[b], r[b + 1]]; };
  // parapet: the wall goes on h above the roof, with an inside face
  const parapet = (r, y, h, hex) => { style(K.PLAIN, hex); walls(r, Y(y), Y(y + h)); const q = scaleR(r, 0.985); loft(r, Y(y + h), q, Y(y + h + 0.02)); for (let i = 0, n = q.length / 2; i < n; i++) { const j = (i + 1) % n, a = [q[i * 2], q[i * 2 + 1]], b = [q[j * 2], q[j * 2 + 1]]; quad([[a[0], Y(y), a[1]], [b[0], Y(y), b[1]], [b[0], Y(y + h), b[1]], [a[0], Y(y + h), a[1]]], [a[1] - b[1], 0, b[0] - a[0]], [[0, 0], [1, 0], [1, h], [0, h]]); } };
  const unit = (x, z, w, d, h, y0, t) => { style(K.RIB, '#A9ABA8', 0.8); box(place(rect(-w / 2, w / 2, -d / 2, d / 2), x, z, h), Y(y0), Y(y0 + t)); };

  // American Cancer Society Center: blue-green mirror glass over a two-storey beige arcade, west third lower
  { const o = ring('w40712910'), hi = ring('w1453805213');
    if (blocks('w40712910', [[o, null, 8.4, K.STONE, '#B9AC98', 0.3], [o, 8.4, 34.75, K.GLASS, '#3F7F94', 0.2, '#B4B1A8'], ...(hi ? [[hi, 34.75, 39.3, K.GLASS, '#4A8AA0', 0.4, '#A9A69D']] : [])])) {
      style(K.PLAIN, '#C4B8A4'); bands(o, 9, 0.9, Y(8.1), Y(9.1), 0.35); bands(o, 9, 0.7, Y(34.1), Y(35), 0.3);
      for (const [x, z, w, d] of [[545, 1440, 14, 26], [580, 1415, 12, 8], [580, 1468, 12, 8], [556, 1395, 8, 6]]) unit(x, z, w, d, 0, 39.3, 3.2);
      const w = side(o, -1, 0); style(K.WARM, '#33414A', 0.2); for (let i = 0; i < 9; i++) panel(o, w, 3 + i * 8.4, 9.6 + i * 8.4, Y(0.4), Y(3.9), 0.12);
    } }
  await rest();
  // Museum Tower: brick shaft, cream foot and head, glass corners, stacks of balconies
  { const o = ring('w28912187'); if (blocks('w28912187', [[o, null, 13.6, K.STONE, '#D9CDB8', 0.1], [o, 13.6, 86, K.STONE, '#8A5A45', 0.5], [scaleR(o, 0.97), 86, 94, K.STONE, '#DDD2BE', 0.7]])) {
    style(K.GLASS, '#3D6480', 0.3); for (let i = 0; i < 4; i++) { const L = Math.hypot(o[((i + 1) % 4) * 2] - o[i * 2], o[((i + 1) % 4) * 2 + 1] - o[i * 2 + 1]); panel(o, i, 0.1, 4.2, Y(14), Y(85), 0.25); panel(o, i, L - 4.2, L - 0.1, Y(14), Y(85), 0.25); }
    style(K.PLAIN, '#D8CFBE'); for (let i = 0; i < 4; i++) for (const a of [9, 20]) for (let f = 0; f < 22; f++) { const y = 15 + f * 3.2; panel(o, i, a, a + 4.4, Y(y), Y(y + 1), 1); style(K.PLAIN, '#B9AE9C'); panel(o, i, a, a + 4.4, Y(y - 0.2), Y(y), 1); style(K.PLAIN, '#D8CFBE'); }
    style(K.COPPER, '#6E7F86', 200); k.pyramid(scaleR(o, 0.55), Y(94), Y(101)); style(K.WARM, '#3A444A', 0.4); panel(o, side(o, -1, 0), 2, 35, Y(0.5), Y(6), 0.15);
    S.sign(14, '#4A3A30', 0.6, [504.2 - 0.5, Y(7), 1328], 0, 1, 12, 1);
  } }
  if (blocks('w537437628', [[ring('w537437628'), null, 12.8, K.BAND, '#CFC4AE', 0.2, '#6F8A4A']])) parapet(ring('w537437628'), 12.8, 1.1, '#CFC4AE');
  await rest();

  // Embassy Suites: brick and cream bands, a round pavilion with wide flat eaves at the corner
  { const o = ring('w40711971'); if (blocks('w40711971', [[o, null, 5.2, K.STONE, '#D6CCBB', 0.2], [o, 5.2, 29.4, K.BAND, '#8E4F48', 0.5], [o, 29.4, 33, K.STONE, '#D6CCBB', 0.8, '#B8B2A6']])) {
    style(K.PLAIN, '#DDD4C4'); bands(o, 6, 0.6, Y(8), Y(28), 0.25); bands(o, 6, 0.9, Y(32.6), Y(33.6), 0.6);
    const [x, z] = far(o, 1, -0.4), c = [x - 5.5, z + 1.5]; style(K.GLASS, '#4B6873', 0.2); walls(circle(...c, 6.4, 20), Y(-1), Y(30)); style(K.PLAIN, '#D6CCBB'); for (const y of [5, 12, 19, 26]) walls(circle(...c, 6.6, 20), Y(y), Y(y + 0.9));
    const e = circle(...c, 9.2, 24); style(K.PLAIN, '#E4DCCD'); box(e, Y(33.4), Y(34.2)); cap(e, Y(33.4), false); style(K.STONE, '#D6CCBB', 0.3); walls(circle(...c, 6.4, 20), Y(30), Y(33.4)); box(circle(...c, 4, 16), Y(34.2), Y(36.4));
    ctx.collide.addPolygon(new Float32Array(circle(...c, 6.4, 12)), { top: Y(34), bottom: Y(-2), id: `${KEY}:embassy` });
    const at = [250, 1539], h = Math.atan2(28.5, 34.2); style(K.GLASS, '#86A6AE', 0.5); const g = place(rect(-13, 13, -5, 5), ...at, h - Math.PI / 2 + 0.3), t = place(rect(-13, 13, -0.2, 0.2), ...at, h - Math.PI / 2 + 0.3); loft(g, Y(33), t, Y(36.5));
  } }
  // 250 Park Avenue West: brick flats, dark green vault along the roof, round north end
  { const o = ring('w40712273'); if (blocks('w40712273', [[o, null, 4.4, K.STONE, '#D8CDB8', 0.6], [o, 4.4, 24.6, K.BAND, '#93584A', 0.1], [o, 24.6, 28, K.STONE, '#D8CDB8', 0.4]])) {
    style(K.PLAIN, '#E2D8C5'); for (let i = 0; i < o.length / 2; i++) { const j = (i + 1) % (o.length / 2), L = Math.hypot(o[j * 2] - o[i * 2], o[j * 2 + 1] - o[i * 2 + 1]); if (L > 30) for (let a = 6; a < L - 8; a += 12) for (let f = 1; f < 7; f++) panel(o, i, a, a + 4, Y(f * 3 + 1.4), Y(f * 3 + 2.4), 1.1); }
    style(K.COPPER, '#24463A', 200); const r = scaleR(o, 0.8), q = scaleR(o, 0.46); loft(r, Y(28), scaleR(o, 0.66), Y(30.3)); loft(scaleR(o, 0.66), Y(30.3), q, Y(31.4)); cap(q, Y(31.4));
  } }
  await rest();

  // Margaritaville / Club Wyndham: a thin slab, smooth glass to the north-west, pale ribs to the south-east, two white portal frames
  { const o = ring('w680241801'); if (o) {
    const tower = ccw([432, 1798.4, 471, 1763.8, 480, 1774, 441, 1809]), h = Math.atan2(39, 34.6);
    blocks('w680241801', [[o, null, 9, K.WARM, '#3C4A50', 0.3, '#8C8B84'], [tower, 9, 80, K.GLASS, '#3E6A78', 0.6]]);
    const se = side(tower, 0.66, 0.75), ne = side(tower, 0.75, -0.66), sw = side(tower, -0.75, 0.66), L = 52.1;
    style(K.RIB, '#C9CBCC', 1.2); panel(tower, se, 0, L, Y(9), Y(80), 0.2); style(K.GLASS, '#2C3C44', 0.3); for (let a = 3; a < L - 4; a += 6.6) panel(tower, se, a, a + 2.6, Y(11), Y(78), 0.35);
    style(K.PLAIN, '#EDEEEC'); for (const a of [4, 29]) { for (const b of [a, a + 17]) panel(tower, se, b, b + 1.3, Y(9), Y(72), 1); panel(tower, se, a, a + 18.3, Y(70.7), Y(72), 1); }
    for (const e of [ne, sw]) { style(K.PLAIN, '#E6E7E5'); for (let f = 0; f < 21; f++) panel(tower, e, 1, e === ne ? 6.5 : 4, Y(11 + f * 3.2), Y(12 + f * 3.2), 1.1); }
    parapet(tower, 80, 1.6, '#D9DBDB'); unit(456, 1786, 18, 6, h - Math.PI / 2, 80, 4);
    style(K.PLAIN, '#E8E8E4'); bands(o, 9, 0.7, Y(8.6), Y(9.4), 0.5);
    const t = [-0.748, 0.664], out = [-0.664, -0.748], at = (x, z, a, w, y) => [x + t[0] * a + out[0] * w, Y(y), z + t[1] * a + out[1] * w];   // the park side, read from the park
    S.sign(5, '#E9C24A', 1.6, at(471.6, 1759.5, 8, 0.8, 5.2), ...t, 16, 2); S.sign(12, '#F2F4F4', 1.6, at(471, 1763.8, 4, 0.3, 74), ...t, 14, 1.8);
  } }
  await rest();

  // The Tabernacle: brick, tall arched windows, white cornice and gable, hip roof with the name on it
  { const o = ring('w192795412'); if (o) {
    const body = ccw([541.6, 1790.1, 565.9, 1758.4, 567, 1757, 541.6, 1739.3, 540.4, 1740.7, 518, 1773.5]), base = k.seat(o);
    style(K.PLAIN, '#B9AE9E'); walls(o, base, Y(3)); style(K.PLAIN, '#7A3B30'); walls(o, Y(3), Y(12.6)); style(K.PLAIN, '#E4DED0'); walls(scaleR(o, 1.015), Y(12.6), Y(13.5)); cap(scaleR(o, 1.015), Y(13.5)); cap(scaleR(o, 1.015), Y(12.6), false);
    ctx.collide.addPolygon(new Float32Array(o), { top: Y(14), bottom: base, id: `${KEY}:tabernacle` });
    const eave = scaleR(body, 1.03), top = scaleR(body, 0.34); style(K.COPPER, '#6B4A3C', 200); loft(eave, Y(13.5), top, Y(19)); style(K.ROOF, '#D8D4CC'); cap(top, Y(19));
    for (let i = 0; i < o.length / 2; i++) {   // tall windows with round heads
      const j = (i + 1) % (o.length / 2), L = Math.hypot(o[j * 2] - o[i * 2], o[j * 2 + 1] - o[i * 2 + 1]); if (L < 9) continue;
      const n = Math.floor(L / 4.2), s = L / n, u0 = [o[i * 2], o[i * 2 + 1], (o[j * 2] - o[i * 2]) / L, (o[j * 2 + 1] - o[i * 2 + 1]) / L], mid = (a, b) => a.map((v, k) => (v + b[k]) / 2);
      for (let q = 0; q < n; q++) { const m = s * (q + 0.5); style(K.PLAIN, '#DDD5C4'); panel(o, i, m - 1.15, m + 1.15, Y(4), Y(4.3), 0.16); for (const [w, out, kind, hex, sd] of [[1.19, 0.1, K.PLAIN, '#DDD5C4'], [1.05, 0.14, K.WARM, '#4A3B4E', 0.7]]) { style(kind, hex, sd); panel(o, i, m - w, m + w, Y(4.3), Y(9.25), out); const c = (a) => [u0[0] + u0[2] * (m - w * Math.cos(a)) + u0[3] * out, Y(9.25 + w * Math.sin(a)), u0[1] + u0[3] * (m - w * Math.cos(a)) - u0[2] * out], a = Math.PI / 8, uv = (a) => [w - w * Math.cos(a), 5 + w * Math.sin(a)]; for (let z = 0; z < 8; z += 2) quad([c(z * a), c((z + 1) * a), c((z + 2) * a), mid(c(0), c(Math.PI))], [u0[3], 0, -u0[2]], [uv(z * a), uv((z + 1) * a), uv((z + 2) * a), [w, 5]]); } style(K.PLAIN, '#CFC6B4'); panel(o, i, m - 0.05, m + 0.05, Y(4.3), Y(10.2), 0.18); }
    }
    // the front is the north-west side of the outline (529.4, 1749.5): porch, gable, three doors
    const f = side(o, -0.83, -0.56), x = o[f * 2], z = o[f * 2 + 1], j = (f + 1) % (o.length / 2), L = Math.hypot(o[j * 2] - x, o[j * 2 + 1] - z), tx = (o[j * 2] - x) / L, tz = (o[j * 2 + 1] - z) / L, nx = tz, nz = -tx, p = (s, y, w) => [x + tx * s + nx * w, Y(y), z + tz * s + nz * w];
    style(K.PLAIN, '#E4DED0'); quad([p(0, 13.5, 0.3), p(L, 13.5, 0.3), p(L / 2, 13.5 + L * 0.13, 0.3), p(L / 2, 13.5 + L * 0.13, 0.3)], [nx, 0, nz], [[0, 0], [L, 0], [L / 2, 3], [L / 2, 3]]);
    for (const s of [0, 1]) quad([p(s ? L / 2 : 0, s ? 13.5 + L * 0.13 : 13.5, 0.5), p(s ? L : L / 2, s ? 13.5 : 13.5 + L * 0.13, 0.5), p(s ? L : L / 2, s ? 13.5 : 13.5 + L * 0.13, -1.5), p(s ? L / 2 : 0, s ? 13.5 + L * 0.13 : 13.5, -1.5)], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    for (let d = -1; d <= 1; d++) { style(K.PLAIN, '#DDD5C4'); panel(o, f, L / 2 + d * 3.1 - 1.2, L / 2 + d * 3.1 + 1.2, Y(0), Y(3.5), 0.12); style(K.WARM, '#3A2A24', 0.2); panel(o, f, L / 2 + d * 3.1 - 1, L / 2 + d * 3.1 + 1, Y(0), Y(3), 0.18); }
    // letters on the west roof slope, read from the wheel
    { const a = [540.4, 1740.7], b = [518, 1773.5], q = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / q, (b[1] - a[1]) / q], c = [542.5, 1764.6], lo = 0.34, hi = 0.7, E = [a, b].map((v) => [c[0] + (v[0] - c[0]) * 1.03, c[1] + (v[1] - c[1]) * 1.03]), T = [a, b].map((v) => [c[0] + (v[0] - c[0]) * 0.34, c[1] + (v[1] - c[1]) * 0.34]);
      const w = (s, t) => { const P0 = [E[0][0] + (E[1][0] - E[0][0]) * s, E[0][1] + (E[1][1] - E[0][1]) * s], P1 = [T[0][0] + (T[1][0] - T[0][0]) * 0.5, T[0][1] + (T[1][1] - T[0][1]) * 0.5]; const M0 = [(E[0][0] + E[1][0]) / 2, (E[0][1] + E[1][1]) / 2], up = [(P1[0] - M0[0]) * t, (P1[1] - M0[1]) * t]; return [P0[0] + up[0] - u[1] * 0.12, Y(13.5 + 5.5 * t + 0.14), P0[1] + up[1] + u[0] * 0.12]; };
      S.style(M.SIGN, '#EFE9DC', 0.5); const v1 = 1 - (3 + 0.06) / 16, v0 = 1 - (3 + 0.97) / 16; S.quad([w(0.2, lo), w(0.8, lo), w(0.8, hi), w(0.2, hi)], [-u[1], 1, u[0]], [[0, v0], [1, v0], [1, v1], [0, v1]]); }
  } }
  await rest();

  // Waffle House with its awnings, billboard and night mural; the white box behind it
  { const o = ring('w192938893');
    if (o && blocks('w192938893', [[o, null, 6.5, K.PLAIN, '#8C4B3C', 0, '#8A8884']])) {
      parapet(o, 6.5, 0.7, '#7A4033');
      const Y0 = k.pad;
      for (const [x, z, tx, tz, L] of [[497.8, 1641.2, 1, 0.004, 27], [498.4, 1623.2, -0.033, 1, 18]]) {   // south and west fronts: windows, door, awning, name
        const s = tz > 0.5 ? -1 : 1, n = s > 0 ? [0, 1] : [-1, 0], p = (a, y, w) => [x + tx * a + n[0] * w, Y0 + y, z + tz * a + n[1] * w], q = (a, b, c, d, w) => quad([p(a, c, w), p(b, c, w), p(b, d, w), p(a, d, w)], [n[0], 0, n[1]], [[a, c], [b, c], [b, d], [a, d]]);
        style(K.WARM, '#4A4038', 0.2); q(1, L - 1, 0.9, 3.1, 0.06); style(K.PLAIN, '#2A2624'); for (let a = 1; a < L; a += 3.1) q(a - 0.06, a + 0.06, 0.9, 3.1, 0.1); q(L / 2 - 1, L / 2 + 1, 0, 3.1, 0.08); style(K.WARM, '#5A4A3C', 0.1); for (const d of [-0.92, 0.06]) q(L / 2 + d, L / 2 + d + 0.86, 0.15, 2.9, 0.12);
        S.style(M.PLAIN, '#B02A2C'); for (const y of [0, -0.03]) S.quad([p(0.8, 3.2 + y, 1.3), p(L - 0.8, 3.2 + y, 1.3), p(L - 0.8, 4 + y, 0.05), p(0.8, 4 + y, 0.05)], y ? [-n[0], -1, -n[1]] : [n[0], 1, n[1]], [[0, 0], [L, 0], [L, 1], [0, 1]]);
        style(K.PLAIN, '#2A2420'); q(L / 2 - 5.6, L / 2 + 5.6, 4.3, 5.7, 0.08); const a = s > 0 ? p(L / 2 - 5.2, 4.45, 0.12) : p(L / 2 - 5.2, 4.45, 0.12); S.sign(4, '#E8C52E', 1.8, a, tx, tz, 10.4, 1.1);
      }
      const b = [512, 1632]; for (const s of [-6, -2, 2, 6]) { style(K.PLAIN, '#2B2C2E'); beam([b[0] + s, Y(6.5), b[1] - 1.4], [b[0] + s, Y(9.6), b[1]], 0.18); beam([b[0] + s, Y(6.5), b[1] + 1.4], [b[0] + s, Y(9.6), b[1]], 0.18); beam([b[0] + s, Y(9.6), b[1]], [b[0] + s, Y(15.4), b[1]], 0.18); }
      style(K.PLAIN, '#24303A'); box(rect(b[0] - 7, b[0] + 7, b[1] + 0.1, b[1] + 0.4), Y(9.4), Y(15.4)); style(K.LIT, '#27557E', 0.5); quad([[b[0] - 6.8, Y(9.6), b[1] + 0.44], [b[0] + 6.8, Y(9.6), b[1] + 0.44], [b[0] + 6.8, Y(15.2), b[1] + 0.44], [b[0] - 6.8, Y(15.2), b[1] + 0.44]], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      S.sign(15, '#F4EBD0', 1, [b[0] - 6, Y(11.4), b[1] + 0.5], 1, 0, 12, 2);
      S.style(M.MURAL, '#24364E'); S.quad([[524.9, Y(0.4), 1641], [524.9, Y(0.4), 1624], [524.9, Y(4.6), 1624], [524.9, Y(4.6), 1641]], [1, 0, 0], [[0, 0], [12, 0], [12, 3.2], [0, 3.2]]);
    }
    if (ring('w680241798')) { blocks('w680241798', [[ring('w680241798'), null, 5, K.PLAIN, '#D9D7D2', 0, '#A9A7A0']]); parapet(ring('w680241798'), 5, 0.6, '#D9D7D2'); }
  }
  if (ring('w270358204')) { blocks('w270358204', [[ring('w270358204'), null, 8, K.STONE, '#5A4138', 0.2, '#2C2D30']]); parapet(ring('w270358204'), 8, 0.8, '#4A352E'); }
  // AC Hotel: stucco slabs with narrow dark window strips, an eight-sided lift tower to the south
  { const o = ring('w40860491'); if (blocks('w40860491', [[o, null, 5, K.WARM, '#47525A', 0.4], [o, 5, 40, K.PLAIN, '#B3A89A', 0]])) {
    for (let i = 0; i < o.length / 2; i++) { const j = (i + 1) % (o.length / 2), L = Math.hypot(o[j * 2] - o[i * 2], o[j * 2 + 1] - o[i * 2 + 1]); if (L < 5) continue; for (let a = 1.6; a < L - 1.8; a += 3.6) { style(K.BAND, '#57534C', a * 0.17 % 1); panel(o, i, a, a + 1.6, Y(6), Y(38.6), 0.06); } }
    const c = [594, 1622.5]; style(K.STONE, '#C9C0B2', 0.3); box(circle(...c, 6.4, 8), Y(0), Y(44)); parapet(o, 40, 1.2, '#E8E8E6'); S.sign(7, '#2FA7A0', 1.6, [565.8 - 0.25, Y(35), 1620.4], 0, 1, 5, 1.2); S.sign(7, '#2FA7A0', 1.6, [572, Y(36.5), 1628.6], 1, -0.02, 14, 2.4);
  } }
  if (ring('w270358233') && blocks('w270358233', [[ring('w270358233'), null, 5, K.WARM, '#3F474C', 0.3], [ring('w270358233'), 5, 28, K.STONE, '#D9D9D6', 0.6], [ring('w270358233'), 28, 32, K.GLASS, '#4C5E68', 0.8]])) { const o = ring('w270358233'); style(K.PLAIN, '#3A3C40'); bands(o, 23, 0.8, Y(27.6), Y(28.5), 0.4); for (let i = 0; i < 4; i++) panel(o, i, 0, 5, Y(5), Y(28), 0.3); }
  await rest();

  // the solar car park: tilted canopies on single posts
  for (const [x, z, deg] of CANOPIES) {
    const h = deg * Math.PI / 180, c = Math.cos(h), s = Math.sin(h), y = ctx.terrain.heightAt(x, z), p = (u, v, t) => [x + u * c - v * s, y + 4.7 + u * 0.13 + t, z + u * s + v * c], uv = [[0, 0], [7, 0], [7, 10.4], [0, 10.4]], q = (t) => [p(-3.5, -5.2, t), p(3.5, -5.2, t), p(3.5, 5.2, t), p(-3.5, 5.2, t)];
    S.style(M.GRANITE, '#1B2C4A', 1.05); S.quad(q(0.1), [0, 1, 0], uv); S.style(M.PLAIN, '#B6BABC'); S.quad(q(0), [0, -1, 0], uv); S.style(M.PLAIN, '#E4E6E6');
    for (const [a, b] of [[[-3.5, -5.2], [3.5, -5.2]], [[3.5, -5.2], [3.5, 5.2]], [[3.5, 5.2], [-3.5, 5.2]], [[-3.5, 5.2], [-3.5, -5.2]]]) S.beam(p(...a, 0.05), p(...b, 0.05), 0.14);
    for (const v of [-2.6, 2.6]) S.beam(p(-3.2, v, -0.15), p(3.2, v, -0.15), 0.22); S.beam(p(0, -4.6, -0.3), p(0, 4.6, -0.3), 0.26); S.tube([x, y - 0.3, z], p(0, 0, -0.3), 0.22, 0.2, 8);
    ctx.collide.addCircle(x, z, 0.35, { top: y + 4.4, bottom: y - 1, walkable: false, id: `${KEY}:post` }, 6);
  }
  const mesh = k.mesh(`${KEY}:edges`);
  ctx.castShadow(mesh);
  return [mesh];
}
