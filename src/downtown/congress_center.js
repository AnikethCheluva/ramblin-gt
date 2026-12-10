// Georgia World Congress Center halls A, B and C, the Signia hotel, the things on International Plaza and the College
// Football Hall of Fame, as of December 2026. Heights (y, metres over the game's zero) were read from the 2019 USGS lidar,
// the hotel and the Hall of Fame's front from photos. ground.js builds the plaza deck (38.55) and the streets.
import { circle } from '../landmarks/skyline.js';
import { bench, grow, K, G } from './arena_district.js';

export const meta = {
  key: 'dt_congress_center',
  name: 'Georgia World Congress Center',
  osmIds: ['w1163746274', 'r7692012', 'w28912241', 'w41439895', 'w536745670', 'w260555266', 'w1019876938', 'w536745671', 'w1522306587', 'w1522306588',
    'w1296688357', 'w1297138050', 'w260629516', 'w870838417', 'w270358316'],
  keepNames: true,
};
const { PLAIN, ROOF, SEAM, PANEL, RIB, LIT, FOOTBALL, PRINT, LAWN, WATER, HEDGE, DOOR, FROST, CONCRETE } = K;
const WHITE = [PLAIN, '#E6E8E6'], FLAT = [ROOF, '#D5D3CC'], CONC = [CONCRETE, '#A89C8F', 3], RIBBED = [RIB, '#A39689', 0.9], GA = [G.HALL_A, '#4A4D50'], GB = [G.HALL_B, '#C9CED0'];

// A curved roof: profile p = [[position, y], ...] along one axis ('x' or 'z'), between q0 and q1 on the other one.
// walls(i) gives the style of the wall at its start (0), its end (1) and its two gables (2, 3).
function vault(B, axis, p, q0, q1, base, skin, walls) {
  const { k, face } = B, V = (s, y, q) => (axis === 'x' ? [s, y, q] : [q, y, s]);
  let u = 0;
  for (let i = 0; i < p.length - 1; i++) {
    const [a, ya] = p[i], [b, yb] = p[i + 1], L = Math.hypot(b - a, yb - ya), m = [-(yb - ya) / L, (b - a) / L];
    k.style(...skin); k.quad([V(a, ya, q0), V(b, yb, q0), V(b, yb, q1), V(a, ya, q1)], axis === 'x' ? [m[0], m[1], 0] : [0, m[1], m[0]], [[u, q0], [u + L, q0], [u + L, q1], [u, q1]]);
    for (const [q, w, s] of [[q0, walls(2), -1], [q1, walls(3), 1]]) if (w) { const A = V(a, 0, q), C = V(b, 0, q); face({ i: 0, x: A[0], z: A[2], x1: C[0], z1: C[2], L: b - a, nx: axis === 'x' ? 0 : s, nz: axis === 'x' ? s : 0 }, base, [ya, yb], w[0] >= 20 ? [PANEL, w[1], 1.8] : w); }
    u += L;
  }
  for (const [[a, y], w, s] of [[p[0], walls(0), -1], [p[p.length - 1], walls(1), 1]]) if (w) { const A = V(a, 0, q0), C = V(a, 0, q1); face({ i: 1, x: A[0], z: A[2], x1: C[0], z1: C[2], L: Math.abs(q1 - q0), nx: axis === 'x' ? s : 0, nz: axis === 'x' ? 0 : s }, base, y, w); }
}
const E = (x, z, x1, z1, nx, nz, i = 1) => { const L = Math.hypot(x1 - x, z1 - z); return { i, x, z, x1, z1, L, tx: (x1 - x) / L, tz: (z1 - z) / L, nx, nz }; };

// the center's name, in two pieces of the lettering sheet, centred on (x, z)
function title(B, hex, x, y, z, nx, nz, h, glow) {
  const [a, b] = ['GEORGIA WORLD', 'CONGRESS CENTER'], w = B.at[a].k * h, v = B.at[b].k * h, p = (w + v + h * 0.6) / 2;
  B.sign(a, hex, x - nz * (p - w / 2), y, z + nx * (p - w / 2), nx, nz, h, glow); B.sign(b, hex, x + nz * (p - v / 2), y, z - nx * (p - v / 2), nx, nz, h, glow);
}
// plant on the roofs, read off the February 2026 aerial
const units = (B, xs, zs, y, hex = '#CFCDC6') => { for (const x of xs) for (const z of zs) B.post(x, z, 4, 5.5, y, y + 2.3, [PLAIN, hex]); };

async function hallA(B) {
  const { k, t, blk, face, slab, bar, sign, solid, on, post, walls, top } = B, side = (e) => (e.L > 30 ? RIBBED : CONC);
  blk('-24.2,1766 -24.6,1557.9 -8.9,1542.4 -9.1,1529.8 -2.8,1529.8 -2.7,1511.6 3.3,1511.4 3.5,1493.1 63.2,1493.2 63.2,1511.3 69.2,1511.3 69.4,1523.4 75.1,1523.5 75,1572 75,1766', 14, 36.8, side, FLAT);
  blk('75,1542.6 105.4,1572.7 106.1,1594.7 113.7,1594.9 113.6,1604.8 90,1604.8 90,1766 75,1766', 18, 42.5, side, FLAT);
  vault(B, 'x', [[90, 43], [94, 45.2], [98, 47.2], [102, 49.4], [106, 51.4], [109, 52.1], [114.5, 52.2]], 1595, 1752, 30, [SEAM, '#C9CCCB', 1.2], (i) => (i === 1 ? GA : i ? CONC : null));
  solid('90,1595 114.5,1595 114.5,1752 90,1752', 49, 18, 'vaultA');
  blk('114.5,1604.8 122,1604.8 122.4,1632.3 130.1,1632.2 129.9,1659.8 137.2,1660.2 138,1716.5 114.5,1716.5', 20, 43.3, (e) => (e.L > 25 ? RIBBED : CONC), FLAT);
  blk('90,1766 107,1750 120,1750 136,1766 136,1812 90,1812', 24, 51.8, (e) => (e.nz > 0.9 ? GA : CONC), FLAT);
  slab('99,1812 130,1812 130,1819 99,1819', 43.6, 44.2, WHITE);
  units(B, [8, 49, 56], [1520, 1567, 1623, 1652, 1707], 36.8);
  // east entrance: dark glass under a red fascia, and four white trusses that step down to the lawn
  const ee = E(115, 1717, 115, 1750, 1, 0);
  face(on(ee, 0, 33, 0.6), 35, 49, GA); face(on(ee, 2, 30.5, 0.75), 36.37, 38.77, [DOOR, '#26292C'], t);
  blk('114,1716 140,1716 140,1750 114,1750', 26, 36.36, CONC, [PANEL, '#B7AFA3', 1.5]);   // the level forecourt under the trusses (lidar 36.2 to 36.4)
  post(115.4, 1733.5, 1.6, 33.6, 49, 51.7, [PLAIN, '#8B3C41']); title(B, '#F2EFE8', 116.35, 49.75, 1733.5, 1, 0, 1.1, 0.8);
  for (let i = 0; i < 5; i++) {
    const z = 1718.5 + 7.4 * i;
    bar([116, 48.6, z], [138.4, 39.4, z], 0.5, WHITE, k); bar([116, 46.9, z], [137.6, 38, z], 0.35, WHITE, k);
    for (let j = 0; j < 8; j++) { const a = j / 8, b = (j + 1) / 8; bar([116 + 22 * a, (j % 2 ? 48.6 : 46.9) - 9.1 * a, z], [116 + 22 * b, (j % 2 ? 46.9 : 48.6) - 9.1 * b, z], 0.2, WHITE); }
    bar([138, 36, z], [138, 39.2, z], 0.5, WHITE, k); B.ctx.collide.addCircle(138, z, 0.4, { top: 39, bottom: 35, id: 'dt_congress_center:truss', walkable: false });
  }
  for (const [x, y] of [[119.6, 47.4], [126, 44.8], [132.5, 42.1], [138.2, 39.6]]) bar([x, y, 1717.5], [x, y, 1749], 0.55, WHITE, k);
  // two flagpoles beside it
  for (const z of [1753, 1757]) bar([141, 36, z], [141, 51, z], 0.14, WHITE);
  // south front: low vault, main vault with dark glass to the south, white space frames, drive-up canopies
  vault(B, 'z', [[1743, 43.6], [1747, 44.7], [1752, 45.4], [1757, 45.2], [1762, 44.5], [1766, 43.6]], -23, 62, 36, [SEAM, '#C9CCCB', 1.2], () => CONC);
  blk('-30.1,1766 90,1766 90,1771 -30.1,1771', 26, 40.6, CONC, FLAT);
  vault(B, 'z', [[1769.5, 43.5], [1772, 45.7], [1775, 48.6], [1778, 51.2], [1782, 55.6], [1787.5, 55.8]], -30, 68, 26, [SEAM, '#C9CCCB', 1.2], (i) => (i > 1 ? CONC : i ? GA : null));
  solid('-30,1769.5 68,1769.5 68,1787.5 -30,1787.5', 55, 26, 'vaultS');
  blk('68,1785 90,1785 90,1803.2 65.5,1802.3', 26, 42.5, CONC, FLAT);
  post(19, 1787.8, 98.6, 1.4, 53, 56, [PLAIN, '#B5C2CF']); title(B, '#2B3A4C', -4, 53.6, 1788.6, 0, 1, 1.7, 0.5);
  B.apron(E(-30, 1787.5, 68, 1787.5, 0, 1), 37, (e, y) => face(on(e, 0, e.L, 0.3), y, y + 2.4, [DOOR, '#26292C'], t), 9, 0.95);
  for (const [a, b] of [[-23, -10], [-8, 18], [21, 46], [48, 62]]) {
    const n = Math.round((b - a) / 6.5);
    for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; bar([x, 48, 1788], [x, 38.6, 1805.5], 0.45, WHITE, k); bar([x, 46.6, 1788], [x, 38, 1804], 0.28, WHITE); bar([x, 36, 1805], [x, 39, 1805], 0.45, WHITE, k); }
    for (const [z, y] of [[1790, 47.6], [1793.5, 45.6], [1798, 43.2], [1802.5, 40.8]]) bar([a, y, z], [b, y, z], 0.5, WHITE, k);
  }
  const can = [PLAIN, '#C9D2D8'];
  for (const r of ['-27,1814 66,1814 66,1818.5 -27,1818.5', '-5,1805.5 15,1805.5 15,1814 -5,1814', '23,1805.5 43,1805.5 43,1814 23,1814']) slab(r, 41.3, 41.8, can);
  for (let x = -25; x < 66; x += 9) { bar([x, 35.6, 1816.2], [x, 41.4, 1816.2], 0.4, WHITE, k); B.ctx.collide.addCircle(x, 1816.2, 0.3, { top: 41, bottom: 35, id: 'dt_congress_center:post', walkable: false }); }
  sign('BUILDING A', '#2B3A4C', 19, 41.95, 1818.4, 0, 1, 0.9, 0.5);
}

async function hallB(B) {
  const { k, t, blk, face, slab, bar, sign, solid, post } = B;
  blk('-240.4,1328.4 -240.5,1283.1 -219.6,1261.6 -104,1261.9 -84.8,1280.8 -84.8,1760 -214.1,1759.7 -214.8,1499.4 -237.5,1499.4 -237.2,1484 -240.9,1484 -241,1474.4 -230.9,1474.4 -229.2,1328.4', 10, 28, (e) => (e.L > 30 ? RIBBED : CONC), FLAT);
  blk('-103,1564 -82,1564 -82,1745 -103,1745', 27, 41, CONC, FLAT);
  vault(B, 'x', [[-82, 41.6], [-79, 43.8], [-75, 46.4], [-71, 48.6], [-67, 50.8], [-64.5, 51.8], [-57, 51.9]], 1573, 1742, 18, [SEAM, '#C9CCCB', 1.2], (i) => (i === 1 ? GB : i ? CONC : null));
  solid('-82,1573 -57,1573 -57,1742 -82,1742', 49, 18, 'vaultB'); blk('-57,1573 -53.6,1573 -50.1,1771 -57,1771', 18, 41.8, GB, FLAT);
  blk('-84.8,1331.7 -69.3,1331.7 -69.6,1344.9 -63.6,1344.7 -64.2,1412 -84.8,1412', 14, 42, (e) => (e.nx > 0.9 && e.L > 20 ? GB : CONC), FLAT);
  blk('-84.8,1412 -74.7,1412 -76.4,1440 -71.8,1472 -84.8,1472', 14, 36.9, GB, FLAT);
  blk('-84.8,1472 -71.8,1473.9 -60.8,1471.2 -55.1,1471.2 -55.8,1508.4 -84.8,1508.4', 14, 42, (e) => (e.nx > 0.9 && e.L > 20 ? GB : CONC), FLAT);
  blk('-84.8,1508.4 -66.5,1508.4 -66.2,1573 -84.8,1573', 14, 35, GB, FLAT);
  units(B, [-195, -139], [1272, 1300, 1328, 1355, 1383, 1411, 1439, 1468], 28); units(B, [-158], [1280, 1308, 1337, 1420, 1449], 28); units(B, [-173, -127], [1503, 1535, 1578, 1627, 1661, 1700], 28);
  // lobbies on the plaza side
  const glass = (e) => (e.nz > 0.6 ? GB : CONC);
  blk('-129,1757 -111,1742 -82,1742 -62,1760 -62,1800 -82,1820 -110,1820 -129,1801', 26, 56.8, glass, FLAT);
  blk('-144,1764 -129,1764 -129,1801 -144,1801', 26, 56.6, glass, FLAT); blk('-195.9,1762 -144,1762 -144,1801.5 -183.8,1801 -195.8,1800.8', 26, 50.3, glass, FLAT); blk('-208.3,1766 -195.9,1766 -195.9,1784 -208.3,1780.4', 26, 43.1, CONC, FLAT);
  blk('-62,1752 -50.5,1752 -50.5,1817 -78,1817 -62,1800', 26, 51, glass, FLAT);
  slab('-181,1801.4 -145,1801.4 -145,1806 -181,1806', 47.9, 48.6, WHITE); slab('-187,1801.4 -156,1801.4 -156,1810 -187,1810', 40.4, 40.9, WHITE); slab('-145,1801.4 -130,1801.4 -130,1810 -145,1810', 44.4, 45, WHITE);
  for (let x = -185; x < -130; x += 9) bar([x, 36.8, 1809.3], [x, 40.6, 1809.3], 0.35, WHITE, k);
  B.apron(E(-183.5, 1801.6, -156, 1801.6, 0, 1), 37.4); B.apron(E(-156, 1801.6, -122, 1801.6, 0, 1), 37.4);   // the lobby floor under the canopies
  face(E(-181, 1802.2, -131, 1802.2, 0, 1), 37.42, 39.82, [DOOR, '#4A5052'], t); face(E(-108, 1820.1, -84, 1820.1, 0, 1), 37.4, 39.8, [DOOR, '#4A5052'], t);
  title(B, '#EDF0F0', -96, 54.6, 1820.15, 0, 1, 1.1, 0.7); sign('BUILDING B', '#2B3A4C', -171, 41.05, 1809.9, 0, 1, 0.9, 0.5);
  // the bridge between A and B
  slab('-50.5,1767 -23,1767 -23,1798.5 -50.5,1798.5', 36.6, 42.2, GB, FLAT, CONC); slab('-50.5,1771.5 -23,1771.5 -23,1792 -50.5,1792', 42.2, 45.8, GB, FLAT, CONC); solid('-50.5,1767 -23,1767 -23,1798.5 -50.5,1798.5', 45.8, 36.6, 'link');
}

async function hallC(B) {
  const { blk, face, sheet, solid, slab, top, sign } = B, side = (e) => (e.L > 30 ? RIBBED : CONC), STRIP = [G.STRIP, '#C6C4BE', 14];
  blk('-409.3,1338 -402.2,1340.2 -395.7,1321.3 -303.2,1322.3 -300,1331.3 -297,1331.3 -297,1622 -413,1622 -413,1380.5', 9, 27, side, [ROOF, '#7D776E']); top('-413,1512 -297,1512 -297,1622 -413,1622', 27.06, [ROOF, '#DDE5EC']);
  units(B, [-385, -331], [1335, 1365, 1385, 1418, 1447, 1470, 1498, 1530, 1553, 1585], 27, '#B4AA96');
  blk('-297,1331.3 -287.8,1331.5 -287.8,1327.6 -229.2,1328.4 -230.9,1474.4 -266.4,1472.7 -266.8,1573 -297,1573', 9, 29.2, side, FLAT);
  blk('-297,1573 -266.8,1573 -266.8,1640 -288,1640 -288,1622 -297,1622', 9, 35.2, CONC, FLAT); blk('-237.5,1499.4 -237.2,1484 -266.6,1483.5 -266.8,1498.7', 9, 27.4, CONC, FLAT);
  // the west concourse: a long bow of light grey metal over glass, rising southward
  const zs = [1373, 1430, 1487, 1544, 1600, 1650, 1696], xw = [-437, -447, -453, -456, -457.5, -456.5, -454], xe = [-420, -420.5, -421, -422, -424, -428, -430], yw = [33.6, 35.4, 37.6, 40, 41.4, 43.2, 43.8], bow = (a, b) => { const i = Math.round(a * 6); return [xw[i] + (xe[i] - xw[i]) * b, yw[i] - 1.2 * b, zs[i]]; };
  sheet(bow, 6, 1, 1.4, (a, b) => [a * 330, 30 * b], [SEAM, '#AEB0AE', 0.6], [PANEL, '#A9ABAA', 1.5], [PLAIN, '#CFD2D2']);
  for (let i = 0; i < 6; i++) { const L = Math.hypot(xw[i + 1] - xw[i], zs[i + 1] - zs[i]), e = { i, x: xw[i] + 1.5, z: zs[i], x1: xw[i + 1] + 1.5, z1: zs[i + 1], L, nx: -(zs[i + 1] - zs[i]) / L, nz: (xw[i + 1] - xw[i]) / L }; face(e, 9, 20, RIBBED); face(e, 20, [yw[i] - 1.4, yw[i + 1] - 1.4], [G.HALL_B, '#BFC4C6', 20]); }
  solid([...xw.flatMap((x, i) => [x + 1.5, zs[i]]), ...xe.flatMap((x, i) => [x, zs[i]]).reduce((a, v, i, s) => (i % 2 ? a : [v, s[i + 1], ...a]), [])], 33, 9, 'bow');
  for (const [z, n, y, x0, x1] of [[1373, -1, 32.2, -435.5, -420], [1696, 1, 42.2, -452.5, -430]]) face(E(x0, z, x1, z, 0, n), 9, y, CONC);
  blk('-422,1380.5 -413,1380.5 -413,1622 -398,1622 -398,1692 -429.4,1689 -429.4,1600 -421,1540', 9, 35.3, CONC, FLAT);
  // ballroom: a flat arch from west to east
  vault(B, 'x', [[-398, 39.6], [-384, 41.5], [-366, 43.5], [-348, 44.5], [-332, 44.7], [-314, 44], [-300, 42.9], [-288, 41.4]], 1622, 1682, 9, [SEAM, '#BFC0BD', 1.2], (i) => (i === 3 ? STRIP : CONC));
  solid('-398,1622 -288,1622 -288,1682 -398,1682', 42, 9, 'ballroom'); blk('-398,1682 -288,1682 -288,1640 -259.8,1640 -259.8,1669.8 -238.8,1669.8 -239,1694.6 -258.4,1694 -365,1690 -398,1691', 9, 37.1, (e) => (e.nz > 0.8 ? STRIP : CONC), FLAT);
  // the footbridge to B
  const br = '-240.5,1742.7 -239.2,1742.6 -214.1,1759.7 -203.7,1766.6 -205.6,1773.9 -208.3,1773.3 -240.6,1764.7'; slab(br, 37, 42.3, GB, FLAT, CONC); solid(br, 42.3, 37, 'bridge');
  blk('-248.5,1694.4 -239,1694.6 -240.6,1764.7 -248.5,1758.7', 9, 42.3, (e) => (e.nx > 0.8 ? GB : CONC), FLAT);
  sign('BUILDING C', '#2B3A4C', -453.2, 36, 1660, -1, 0, 1.4, 0.5);
}

async function signia(B) {
  const { k, t, blk, face, walls, top, solid, slab, sign, edges, R, on, bar, floor } = B, GL = [G.SIGNIA, '#B9C6CE'], POD = [G.PODIUM, '#DDE4E8', 20.2];
  const T = R('-366.6,1774.5 -366.4,1795.7 -347.3,1795.6 -279.3,1795.1 -279.5,1773.8');
  walls(T, 18, 43, POD); walls(T, 43, 146.5, [GL[0], GL[1], 43.2]); walls(T, 146.5, 151.5, [G.ARENA, '#DDE4E8', 146.5]); top(T, 147.5, [ROOF, '#9DA1A3']); walls(R('-345,1779 -300,1779 -300,1790 -345,1790'), 147.5, 150.6, [PANEL, '#8D9498', 2]); top('-345,1779 -300,1779 -300,1790 -345,1790', 150.6, [ROOF, '#9DA1A3']); solid(T, 147.5, 18, 'signia');
  for (const e of edges(T)) if (e.L > 60 || (Math.abs(e.nz) > 0.9 && e.L > 40)) { const s = e.L * (e.nz > 0 ? 0.36 : 0.4); face(on(e, s, s + 2.6, 0.12), 43, 146.5, [G.CURTAIN, '#20262C', 43.2]); }
  for (const x of [-366.6, -279.4]) for (const z of [1774, 1795.4]) bar([x, 18, z], [x, 151.6, z], 0.5, WHITE, k);
  sign('SIGNIA', '#F4F6F6', -288.5, 147.6, 1795.6, 0, 1, 2.2, 1.6);
  sign('SIGNIA', '#F4F6F6', -357, 147.6, 1773.6, 0, -1, 2.2, 1.6);
  // lobby podium with the pool deck to the south, ballroom block to the north, spa wing to the west
  const pod = '-333.4,1795.5 -333.6,1822.2 -265.2,1822 -265.2,1773.8 -279.5,1773.8 -279.3,1795.1';   // one long front, as the photos of 2023 and the aerial of 2026 have it
  blk('-367.4,1795 -333.4,1795 -333.4,1798.4 -367.4,1798.4', 13, 33.8, POD, [LAWN, '#6E8A45']);
  // the forecourt at street level beside the service ramp
  blk('-371,1774.5 -366.5,1774.5 -366.5,1798.4 -333.5,1798.4 -333.5,1824 -371,1824', 12, 19.6, CONC, [PANEL, '#B9B2A7', 1.5]); blk('-371.3,1774.5 -371,1774.5 -371,1824 -371.3,1824', 12, 20.7, CONC, FLAT);
  blk(pod, 12, 35.5, (e) => (e.L > 3 ? POD : WHITE), [PANEL, '#BFB9AE', 2]); top('-325,1805 -311,1805 -311,1811 -325,1811', 35.62, [WATER, '#4FB3CF']);
  for (const e of edges(R(pod))) if (e.nz > 0.5 || Math.abs(e.nx) > 0.5) face(on(e, 0, e.L, 0.06), 35.5, 36.6, [PLAIN, '#AFC4CC']);
  k.style(HEDGE, '#5A7F40'); k.box(R('-331,1815 -306,1815 -306,1820 -331,1820'), 35.5, 36.3);
  blk('-341.2,1697.2 -340.7,1774.3 -253.4,1773.6 -253.4,1771.8 -248.5,1771.7 -248.5,1702.8 -309.2,1705 -309.1,1700.3 -330.1,1697.6', 9, 43, (e) => (e.L > 20 ? POD : [PANEL, '#D6DADB', 3]), [ROOF, '#E4E4E0']);
  blk('-366.7,1697.5 -341.2,1697.2 -340.7,1774.3 -366.6,1774.5', 9, 40, POD, [ROOF, '#CFCDC6']);
  // the entrance court is on the west side, north of the tower: a flat white canopy on slim posts over the driveway
  { const y = floor(-372, 1755, 22); slab('-367,1744 -367,1766 -384,1766 -384,1744', y + 5.6, y + 6.2, WHITE); for (const x of [-383, -374]) for (const z of [1745.5, 1764.5]) { bar([x, y - 1, z], [x, y + 5.8, z], 0.45, WHITE, k); B.ctx.collide.addCircle(x, z, 0.3, { top: y + 5.6, bottom: y - 1, id: 'dt_congress_center:post', walkable: false }); }
    B.apron(E(-366.6, 1746.5, -366.6, 1763.5, -1, 0), 21.6, (e, v) => face(on(e, 0, e.L, 0.25), v, v + 2.4, [DOOR, '#3A4044'], t), 9, 1.2); }
  face(E(-330, 1822.35, -308, 1822.35, 0, 1), 19.75, 22.15, [DOOR, '#3A4044'], t);
}

async function plaza(B) {
  const { k, R, top, bar, post, floor, solid } = B, collide = B.ctx.collide, D = 38.4, hue = '#5F8F3F';
  const at = (x, z, dy = 0) => floor(x, z, D) + dy;
  // lawns between the walks that run through the rows of towers
  for (const [a, b] of [[-156.6, -153.6], [-153.6, -122.8], [-120.2, -89.2], [-86.7, -80.4]]) for (const [c, d] of [[1861.5, 1864.6], [1867.2, 1897.8], [1900.4, 1931.6], [1934.4, 1964.8]]) top([a, c, b, c, b, d, a, d], at((a + b) / 2, (c + d) / 2, 0.06), [LAWN, hue]);
  // the round garden: a walk round it, two that cross off its middle, a paved square, four beds of ground cover
  const cx = -118, cz = 1936, g = at(cx, cz), X = -122, Z = 1933, r = 17.5, h = 1.4, paving = [PANEL, '#B3ABA0', 0.6];
  top(circle(cx, cz, 20, 40), g + 0.12, paving); solid(circle(cx, cz, 20, 24), g + 0.12, g - 1, 'garden');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x0 = X + sx * h, z0 = Z + sz * h, qx = sx < 0 ? -128 : -109, qz = sz < 0 ? 1926 : 1945;
    const a0 = Math.atan2(Math.sqrt(r * r - (x0 - cx) ** 2) * sz, x0 - cx), a1 = Math.atan2(z0 - cz, Math.sqrt(r * r - (z0 - cz) ** 2) * sx);
    let da = a1 - a0; da -= Math.PI * 2 * Math.round(da / (Math.PI * 2));
    const bed = [x0, qz, ...Array.from({ length: 11 }, (_, i) => [cx + r * Math.cos(a0 + da * i / 10), cz + r * Math.sin(a0 + da * i / 10)]).flat(), qx, z0, qx, qz];
    k.style(HEDGE, '#4B6B45'); const q = R(bed); k.walls(q, g + 0.1, g + 0.42); k.cap(q, g + 0.42);
  }
  // twelve light towers: white legs, a white box, seven frosted panes on the east side, an open ladder behind, a flat cap
  for (const x of [-154.7, -121.3, -87.9]) for (const z of [1865.7, 1899.2, 1932.6, 1966.5]) {
    const y = at(x, z), w = 1.6, Y1 = y + 8, Y2 = 59.8;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { k.style(...WHITE); k.beam([x + a * 1.9, y - 0.4, z + b * 1.9], [x + a * 1.35, Y1, z + b * 1.35], 0.42); collide.addCircle(x + a * 1.8, z + b * 1.8, 0.35, { top: y + 5, bottom: y - 1, id: 'dt_congress_center:leg', walkable: false }); }
    k.box(R([x - w, z - w, x + w, z - w, x + w, z + w, x - w, z + w]), Y1 - 0.6, Y1 + 2); k.cap(R([x - w, z - w, x + w, z - w, x + w, z + w, x - w, z + w]), Y1 - 0.6, false);
    k.style(FROST, '#A9C8C4', 1.6); for (const s of [1, -1]) k.quad([[x + w * 0.9, Y1 + 2, z - w], [x + w * 0.9, Y1 + 2, z + w], [x + w * 0.9, Y2 - 0.3, z + w], [x + w * 0.9, Y2 - 0.3, z - w]].map((p) => [p[0] + s * 0.06, p[1], p[2]]), [s, 0, 0], [[0, 0], [3.2, 0], [3.2, Y2 - Y1 - 2.3], [0, Y2 - Y1 - 2.3]]);
    for (const b of [-1, 1]) { bar([x - w * 0.8, Y1 + 2, z + b * 1.2], [x - w * 0.8, Y2 - 0.3, z + b * 1.2], 0.2, WHITE, k); bar([x + w * 0.8, Y1 + 2, z + b * 1.5], [x + w * 0.8, Y2 - 0.3, z + b * 1.5], 0.2, WHITE, k); }
    for (let i = 0; i <= 7; i++) { const yy = Y1 + 2 + (Y2 - Y1 - 2.4) * i / 7; bar([x - w * 0.8, yy, z - 1.2], [x - w * 0.8, yy, z + 1.2], 0.13, WHITE); for (const b of [-1, 1]) if (i < 7) bar([x - w * 0.8, yy, z + b * 1.2], [x + w * 0.8, yy + 1.5, z + b * 1.5], 0.13, WHITE); }
    post(x, z, 3.9, 3.9, Y2 - 0.3, Y2, [PLAIN, '#3A3D40']);
  }
  await B.rest();
  // the gymnast: a bronze figure, head down on a ring, about 8 m
  { const x = -115.5, z = 1942, y = at(x, z, 0.12), br = [PLAIN, '#6B5230']; post(x, z, 2.4, 2.4, y - 0.2, y + 0.7, [PLAIN, '#8B8982']); solid(circle(x, z, 1.7, 8), y + 5, y - 0.3, 'gymnast', false);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.2832, b = ((i + 1) / 14) * 6.2832; bar([x + 1.35 * Math.sin(a), y + 2 + 1.35 * Math.cos(a), z], [x + 1.35 * Math.sin(b), y + 2 + 1.35 * Math.cos(b), z], 0.34, br, k); }
    const m = (p, q, w) => bar([x + p[0], y + p[1], z + p[2]], [x + q[0], y + q[1], z + q[2]], w, br, k);
    m([0.2, 3.3, 0], [-0.2, 4.4, 0.1], 0.3); m([0.5, 3.2, 0.2], [0.4, 4.4, 0.2], 0.3); post(x + 0.25, z + 0.1, 0.5, 0.5, y + 3.75, y + 4.35, br); m([0.1, 4.3, 0.1], [-0.5, 5.9, 0.1], 0.8); m([-0.5, 5.8, 0.2], [0.6, 7, 0.3], 0.45); m([0.6, 7, 0.3], [1.5, 8, 0.3], 0.34); m([-0.5, 5.8, 0], [-1.2, 7, -0.2], 0.45); m([-1.2, 7, -0.2], [-0.5, 8.1, -0.3], 0.34); }
  // kiosk on Andrew Young with its red pylon, two more red pylons
  B.blk('-119.6,1851 -119.7,1857.6 -136.7,1857.2 -136.6,1850.6', 36, 41.4, (e) => (e.nz < -0.5 ? [G.SHOP, '#4B4E50', 37.6] : CONC), null); B.slab('-118.8,1850 -118.9,1858.2 -137.6,1857.8 -137.5,1849.6', 41.4, 41.9, WHITE);
  for (const [x, z, y1] of [[-139.5, 1854, 48.4], [-68.5, 1881, 47], [-162, 1954, 47]]) { const y = B.ctx.ground.surfaceAt(x, z) - 0.3, c = post(x, z, 1, 3.4, y, y1, [PANEL, '#A3252B', 1.7]); solid(c, y1, y, 'pylon', false); }
  // square steel-blue light pylons and bollards with a yellow band on the drive in front of A and B
  for (const [x, z] of [[-22, 1822], [-2, 1822], [19, 1822], [40, 1822], [62, 1822], [-60, 1824], [-84, 1824], [-108, 1824], [-150, 1814], [-178, 1814]]) {
    const y = floor(x, z, 36.8); post(x, z, 1.7, 1.7, y - 0.3, y + 1, [PLAIN, '#9A9B9A']); post(x, z, 1.4, 1.4, y + 1, y + 7.4, [PANEL, '#5F6F80', 1.6]); const c = post(x, z, 1.4, 1.4, y + 7.4, y + 9, [LIT, '#E3EAEC', 1.1]); solid(c, y + 9, y - 0.3, 'light', false);
  }
  for (let x = -26; x < 66; x += 4.6) for (const z of [1820.5]) { const y = floor(x, z, 36.6); B.bollard(x, z, 36.6, '#77797B'); k.style(PLAIN, '#D8B13A'); k.walls(circle(x, z, 0.32, 6), y + 0.62, y + 0.78); }
  // planted islands along Andrew Young, the hedge on the west side of the lawn
  for (const [x, w] of [[-152, 25], [-117, 24], [-84, 6], [-70.5, 11], [-49.5, 23]]) {   // five, with open wells down to the street between them (lidar)
    const y = at(x + w / 2, 1841), c = [x, 1829.6, x + w, 1829.6, x + w, 1839.6, x, 1839.6], g = grow(R(c), -0.5); k.style(PLAIN, '#A9A39A'); k.box(R(c), y - 0.7, y + 0.45);
    k.style(HEDGE, '#567B3B'); k.loft(g, y + 0.45, grow(g, -0.6), y + 1.1); k.cap(grow(g, -0.6), y + 1.1); solid(c, y + 1.1, y - 0.7, 'island', false);
  }
  for (const q of ['-160,1863 -157.2,1863 -157.2,1897.4 -160,1897.4', '-160,1900.8 -157.2,1900.8 -157.2,1931.2 -160,1931.2', '-160,1934.8 -157.2,1934.8 -157.2,1957 -160,1957', '-153,1858.4 -123,1858.4 -123,1860.4 -153,1860.4', '-119.6,1858.4 -89.6,1858.4 -89.6,1860.4 -119.6,1860.4']) { const c = R(q), y = at(c[0], c[1]); k.style(HEDGE, '#48692F'); k.box(c, y - 0.2, y + 0.85); solid(c, y + 0.85, y - 0.3, 'hedge', false); }
  for (let i = 0; i < 10; i++) B.bollard(-68.5 - 1.3 * i, 1964 + 1.9 * i, D, '#3A3C3E');   // the slanting row at the south-east corner
}

async function fame(B) {
  const { k, t, R, blk, face, walls, top, solid, slab, bar, post, sign, on, rest } = B, METAL = [PANEL, '#BDB3A4', 1.4], S = 29.2;
  // body: flat and barrel roofs behind the street front
  blk('145.7,1591.3 172.5,1580.9 166.9,1565.1 177.5,1560.6 182.4,1572.9 186.1,1571.6 189.9,1582 193.8,1580.9 211.7,1632.2 205,1635 162,1637', 22, 40.3, (e) => (e.nx > 0.85 && e.L > 30 ? null : METAL), FLAT);
  const d = [0.327, 0.945], o = [0.945, -0.327];           // along the street southward, out to the street
  // barrel: across the middle, highest in its centre line
  { const c = [183, 1619], A = [0.94, -0.34]; B.sheet((a, b) => { const p = (a - 0.5) * 38, q = (b - 0.5) * 42; return [c[0] + A[0] * p - A[1] * q, 44.2 + 1.8 * (1 - (2 * b - 1) ** 2), c[1] + A[1] * p + A[0] * q]; }, 1, 10, 3.9, (a, b) => [42 * b, 38 * a], [SEAM, '#DCDDDA', 0.8], null, [PANEL, '#B5AC9E', 1.4]); }
  blk('162,1637 205,1635 206,1657 211.8,1662.1 220.8,1670.8 193.7,1695.9 188.3,1690.4 179.4,1681.3', 22, 44, METAL, FLAT);
  // street front: open ground floor on round columns, two storeys of pale green printed glass leaning out, a white eave
  const e = { i: 0, x: 193.8, z: 1580.9, x1: 211.7, z1: 1632.2, L: 54.3, tx: d[0], tz: d[1], nx: o[0], nz: o[1] }, P = (s, m, y) => [e.x + d[0] * s + o[0] * m, y, e.z + d[1] * s + o[1] * m];
  B.ctx.treeless.push(new Float32Array([...P(-4, 0, 0), ...P(-4, 9, 0), ...P(84, 9, 0), ...P(84, -6, 0)].filter((_, i) => i % 3 !== 1)));
  face(e, 22, S - 0.2, CONC); face(on(e, 0, e.L, 0), S - 0.2, 34.6, [G.SHOP, '#4A4D4E', S - 0.2]); face(on(e, 20, 27.6, 0.08), S, S + 2.4, [DOOR, '#33373A'], t);
  k.style(PRINT, '#8FBDB8'); k.quad([P(0, 1.4, 34.6), P(e.L, 1.4, 34.6), P(e.L, 3.6, 43), P(0, 3.6, 43)], [o[0] * 0.97, -0.25, o[1] * 0.97], [[0, 0], [e.L, 0], [e.L, 8.7], [0, 8.7]]);
  for (const [a, b, n] of [[0, 1.4, -1], [e.L, 1.4, 1]]) { k.style(...METAL); k.quad([P(a, 0, 34.6), P(a, b, 34.6), P(a, 3.6, 43), P(a, 0, 43)], [d[0] * n, 0, d[1] * n], [[0, 0], [1.4, 0], [3.6, 8.4], [0, 8.4]]); }
  slab([...P(0, 0, 0), ...P(e.L, 0, 0), ...P(e.L, 1.4, 0), ...P(0, 1.4, 0)].filter((_, i) => i % 3 !== 1), 34.3, 34.6, WHITE); slab([...P(-0.5, -4, 0), ...P(e.L, -4, 0), ...P(e.L, 4.4, 0), ...P(-0.5, 4.4, 0)].filter((_, i) => i % 3 !== 1), 43, 43.5, WHITE, FLAT);
  for (let s = 2; s < e.L; s += 6.3) { const [x, , z] = P(s, 1, 0); k.style(PLAIN, '#C9CAC8'); k.walls(circle(x, z, 0.35, 8), S - 0.6, 34.5); B.ctx.collide.addCircle(x, z, 0.36, { top: 34.5, bottom: S - 1, id: 'dt_congress_center:col', walkable: false }); }
  // white mast frame between the glass and the box
  for (const [s, m] of [[e.L + 0.4, 1], [e.L + 0.4, 4.2], [e.L + 3, 1], [e.L + 3, 4.2]]) bar(P(s, m, S - 0.4), P(s, m, 47.4), 0.36, WHITE, k);
  for (let y = 33; y < 47; y += 3.4) for (const m of [1, 4.2]) { bar(P(e.L + 0.4, m, y), P(e.L + 3, m, y + 3.4), 0.2, WHITE); bar(P(e.L + 0.4, 1, y), P(e.L + 0.4, 4.2, y), 0.2, WHITE); }
  // beige metal box with one large window, standing out in front of the ball, the name on the edge of its roof (lidar: roof 43.5, front 8.4 m out, letters to 46.6)
  const q = (s, m) => { const p = P(e.L + s, m, 0); return [p[0], p[2]]; }, box = R([...q(3.4, -6), ...q(3.4, 4), ...q(7.8, 8.55), ...q(20.4, 8.55), ...q(20.4, -6)]), low = R([...q(3.4, -6), ...q(3.4, 0.5), ...q(13, 0.5), ...q(13, -6)]);
  const be = { ...e, x: q(7.8, 8.55)[0], z: q(7.8, 8.55)[1], x1: q(20.4, 8.55)[0], z1: q(20.4, 8.55)[1], L: 12.6 };
  walls(box, 34.2, 43.5, METAL); top(box, 43.5, FLAT); top(box, 34.2, [PANEL, '#8E877C', 1.4], false); solid(box, 43.5, 34.2, 'box'); walls(low, 22, 34.2, (w) => (w.nx > 0.8 ? [G.SHOP, '#4A4D4E', S - 0.2] : METAL)); solid(low, 43.5, 22, 'box');
  face(on(be, 1.2, 11.4, 0.15), 38.8, 42.8, [G.CURTAIN, '#5A5347', 38.8], t);
  { const c = [(be.x + be.x1) / 2 - o[0] * 0.15, (be.z + be.z1) / 2 - o[1] * 0.15]; sign('COLLEGE FOOTBALL', '#F6F5F0', c[0], 45.55, c[1], ...o, 0.95, 1.3, true); sign('HALL OF FAME', '#F6F5F0', c[0] + o[0] * 0.2, 43.8, c[1] + o[1] * 0.2, ...o, 1.45, 1.3, true); }
  await rest();
  // the ball: half a football standing on its blunt end, flat metal panels, the rim cut and open to the sky
  const cx = 214.3, cz = 1648.3, n = 28, prof = [[29.95, 9.5], [33, 10.4], [37, 10.9], [41, 11], [44, 10.75], [46.5, 10.1], [49, 9.35], [51, 8.5], [52.4, 7.8]], lean = (i, y, a) => (i > 5 ? (i - 5) * 0.16 * Math.sin(a) * 3 : 0) + y;
  k.style(FOOTBALL, '#B9602E');
  const V = (i, j, r = 0) => { const a = (j / n) * Math.PI * 2, [y, q0] = prof[i]; return [cx + (q0 + r) * Math.cos(a), lean(i, y, a), cz + (q0 + r) * Math.sin(a)]; };
  for (let j = 0; j < n; j++) for (let i = 0; i < 8; i++) {
    if (i > 5 && j === 7) continue;                          // the notch, where the laces would start
    const a = ((j + 0.5) / n) * Math.PI * 2, [y0, r0] = prof[i], [y1, r1] = prof[i + 1], l = Math.hypot(y1 - y0, r1 - r0), m = [(y1 - y0) / l, (r0 - r1) / l], u = (j / n) * 70, du = 70 / n;
    k.style(FOOTBALL, '#B9602E'); k.quad([V(i, j), V(i, j + 1), V(i + 1, j + 1), V(i + 1, j)], [m[0] * Math.cos(a), m[1], m[0] * Math.sin(a)], [[u, y0 - 29], [u + du, y0 - 29], [u + du, y1 - 29], [u, y1 - 29]]);
    if (i > 5) { k.style(PANEL, '#9C8F84', 1.2); k.quad([V(i, j, -0.35), V(i, j + 1, -0.35), V(i + 1, j + 1, -0.35), V(i + 1, j, -0.35)], [-m[0] * Math.cos(a), -m[1], -m[0] * Math.sin(a)], [[u, y0], [u + du, y0], [u + du, y1], [u, y1]]); }
    if (i === 7) { k.style(PLAIN, '#8A4A26'); k.quad([V(8, j), V(8, j + 1), V(8, j + 1, -0.35), V(8, j, -0.35)], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  }
  for (const j of [7, 8]) { k.style(PLAIN, '#8A4A26'); const a = (j / n) * Math.PI * 2, s = j === 7 ? 1 : -1; for (const i of [6, 7]) k.quad([V(i, j), V(i, j, -0.35), V(i + 1, j, -0.35), V(i + 1, j)], [-Math.sin(a) * s, 0, Math.cos(a) * s], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  top(circle(cx, cz, 9.6, n), 49.3, FLAT); top(circle(cx, cz, 9.6, n), 30, [PLAIN, '#3B2A20'], false); walls(circle(cx, cz, 8.6, 16), 24, 30, [PLAIN, '#3A3A3A']); solid(circle(cx, cz, 10.6, 16), 49.3, 22, 'ball');
  // one narrow window box looks down the street
  { const a = 0.75, n0 = [Math.cos(a), Math.sin(a)], x = cx + 10.9 * n0[0], z = cz + 10.9 * n0[1]; post(x, z, 2.2, 1.6, 40.4, 45, [PLAIN, '#7E7468'], -n0[1], n0[0]); face({ i: 0, x: x + 0.82 * n0[0] + 0.8 * n0[1], z: z + 0.82 * n0[1] - 0.8 * n0[0], x1: x + 0.82 * n0[0] - 0.8 * n0[1], z1: z + 0.82 * n0[1] + 0.8 * n0[0], L: 1.6, nx: n0[0], nz: n0[1] }, 40.8, 44.6, [G.CURTAIN, '#3B3733', 40.8], t); }
  for (const [x, z] of [[228.5, 1663], [225.5, 1666]]) bar([x, S - 0.6, z], [x, 41, z], 0.12, WHITE);
  // covered walk from the congress center to the Omni
  slab('193.7,1695.9 173.3,1715.2 173.7,1724.8 137.4,1724.7 138,1716.5 160.5,1717.4 188.3,1690.4', 40.5, 41.1, WHITE, FLAT);
  for (const [x, z] of [[140, 1717.5], [150, 1717.8], [160, 1718], [140, 1723.8], [150, 1723.8], [160, 1723.8], [171, 1723.8], [168, 1711], [176, 1703], [184, 1695.5]]) { bar([x, 29.5, z], [x, 40.6, z], 0.4, WHITE, k); B.ctx.collide.addCircle(x, z, 0.3, { top: 40, bottom: 29, id: 'dt_congress_center:walk', walkable: false }); }
}

export async function build(ctx) {
  const B = bench(ctx, meta.key);
  for (const part of [hallA, hallB, hallC, signia, plaza, fame]) { await part(B); await B.rest(); }
  return B.done();
}
