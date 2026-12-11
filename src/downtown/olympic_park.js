// Centennial Olympic Park, December 2026, and the buildings on its edges. Research: S/dt/olympic/olympic.md (positions from
// the 2022 county aerials and OSM, levels from USGS 3DEP). The park keeps its real 16 m slope: paving lies on the terrain
// triangle by triangle, the level places (court, quilts, pools) are plates.
// olympic_look.js: the material. olympic_fountain.js: the jets. olympic_wheel.js: SkyView. olympic_edge.js: the buildings.
// No rings emblem anywhere: the rings sculpture is its plinth and the "100" stone, the white flags are plain.
import { kit, rect, circle, ccw, place } from '../landmarks/skyline.js';
import { BEDS, PATHS, WATER, FENCES, GATES, TREES, WAYS } from './olympic_data.js';
import { M, parkMaterial, fenceMaterial, signTexture } from './olympic_look.js';
import { fountain, due, FLOOR } from './olympic_fountain.js';
import { wheel, wheelBase } from './olympic_wheel.js';
import { edges, EDGE_IDS } from './olympic_edge.js';

export const meta = {
  key: 'dt_olympic_park', name: 'Centennial Olympic Park', anchor: [411, 1673], keepNames: true,
  osmIds: ['w192835863', 'w40817414', 'w697018732', ...EDGE_IDS, ...WAYS.split(' ')], minor: true,
  facts: ['Opened for the 1996 Olympic Games', 'Fountain of Rings: 256 jets, shows at 12:00, 2:30, 6:30 and 9:00 pm', 'Eight 22 m light towers'],
};

const KEY = 'dt_olympic_park', TEAL = '#0E6F70', LIGHT = '#CFCDC8', GREY = '#A3A5A6', DARK = '#3C4044', BRONZE = '#4A3325', CONC = '#BDB8AC', MULCH = '#5A3426';
const R45 = Math.PI / 4;
// name, centre, level, what stands in it
const QUILTS = [['Nations', 461.4, 1446.6, 19.45], ['Olympic Spirit', 461.2, 1478.3, 20.8], ['Origins', 460.4, 1510.8, 22.35], ['Remembrance', 460.7, 1542.2, 23.75], ['Dreams', 460.2, 1574.5, 25.75]];
const TOWERS = [[363.5, 1625.2], [459.5, 1625.9], [458.8, 1722], [362.9, 1721.4], [363.2, 1673.6], [459.1, 1674.2], [411.5, 1625.5], [410.8, 1721.7]];
const POLES = [[382.5, 1643.4], [392.2, 1643.5], [401.8, 1643.6], [411.3, 1643.7], [420.9, 1643.8], [430.7, 1643.8], [440.2, 1643.9], [382, 1702.1], [391.7, 1702.2], [401.4, 1702.3], [410.9, 1702.4], [420.4, 1702.5], [430, 1702.5], [439.7, 1702.6],
  [382.4, 1655.4], [382.3, 1663.9], [382.2, 1673.8], [382.1, 1683], [382.1, 1692.6], [440.1, 1655.8], [440.1, 1664.3], [439.9, 1674.2], [439.8, 1683.4], [439.8, 1693.1]];
const TX = [368.7, 378.4, 397.1, 406.9, 416.4, 426, 444.9, 454.7], TZ = [1630, 1640, 1658.6, 1668.4, 1677.8, 1687.3, 1706.4, 1716.2];
const PLAZA_TREES = TX.flatMap((x, i) => TZ.map((z, j) => [x, z, i, j])).filter(([, , i, j]) => j < 2 || ((i < 2 || i > 5) && j < 6) || (j > 5));

// ---------------------------------------------------------------- paving: polygons laid over the terrain
function sheet(ctx) {
  const { THREE, terrain: T } = ctx, P = [], N = [], C = [], A = [], I = [], H = T.heightAt, D = T.dx;
  let nv = 0;
  const rgb = (hex) => [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16) / 255);
  const vx = (x, y, z, n, u, v, kind, col, seed) => { P.push(x, y, z); N.push(...n); C.push(...col); A.push(u, v, kind, seed); return nv++; };
  // the part of a convex polygon [[x, z], ...] on the side where f >= 0
  function cut(p, f) {
    const o = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length], fa = f(a), fb = f(b);
      if (fa >= 0) o.push(a);
      if ((fa > 1e-6 && fb < -1e-6) || (fa < -1e-6 && fb > 1e-6)) { const t = fa / (fa - fb); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return o;
  }
  // ring: flat [x, z, ...]. Follows the terrain `up` metres over it, or lies at level y (a number or f(x, z)) where the
  // terrain leaves room. Each piece stays within one terrain triangle, so nothing pokes through.
  function lay(ring, kind, hex, { y = null, up = 0.05, seed = 0, uv = null } = {}) {
    const q = [], col = rgb(hex), seen = new Map(), n = [0, 1, 0];
    for (let i = 0; i < ring.length; i += 2) q.push([ring[i], ring[i + 1]]);
    const tris = q.length === 4 ? [q] : THREE.ShapeUtils.triangulateShape(q.map((p) => new THREE.Vector2(p[0], p[1])), []).map((t) => t.map((i) => q[i]));
    const put = (p) => {
      const k = Math.round(p[0] * 50) * 1e6 + Math.round(p[1] * 50);
      let i = seen.get(k);
      if (i === undefined) {
        const h = H(p[0], p[1]) + up, l = y === null ? h : Math.max(h, typeof y === 'number' ? y : y(p[0], p[1])), w = uv ? uv(p[0], p[1]) : p;
        seen.set(k, (i = vx(p[0], l, p[1], n, w[0], w[1], kind, col, seed)));
      }
      return i;
    };
    for (const t of tris) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [x, z] of t) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      for (let i = Math.floor((x0 - T.x0) / D); i * D + T.x0 < x1; i++) {
        const gx = T.x0 + i * D, col1 = cut(cut(t, (p) => p[0] - gx), (p) => gx + D - p[0]);
        if (col1.length > 2) for (let j = Math.floor((z0 - T.z0) / D); j * D + T.z0 < z1; j++) {
          const gz = T.z0 + j * D, cell = cut(cut(col1, (p) => p[1] - gz), (p) => gz + D - p[1]);
          if (cell.length > 2) for (const s of [1, -1]) {
            const c = cut(cell, (p) => s * (D - (p[0] - gx) - (p[1] - gz)));
            if (c.length < 3) continue;
            const id = c.map(put);
            for (let k = 1; k < id.length - 1; k++) {
              const [a, b, d] = [c[0], c[k], c[k + 1]], w = (b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]);
              if (Math.abs(w) < 2e-3) continue;
              if (w > 0) I.push(id[0], id[k], id[k + 1]); else I.push(id[0], id[k + 1], id[k]);
            }
          }
        }
      }
    }
  }
  // a straight walk of width w; u runs along it, v across
  function walk(ax, az, bx, bz, w, kind, o = {}) {
    const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, h = w / 2;
    lay([ax - dz * h, az + dx * h, ax + dz * h, az - dx * h, bx + dz * h, bz - dx * h, bx - dz * h, bz + dx * h], kind, '#A5523F', { seed: w, up: 0.09, uv: (x, z) => [(x - ax) * dx + (z - az) * dz, (z - az) * dx - (x - ax) * dz], ...o });
  }
  function path(w, p, kind, hex, o) {   // mitred strips
    const n = p.length / 2, at = (i) => [p[i * 2], p[i * 2 + 1]], off = [];
    for (let i = 0; i < n; i++) {
      const a = at(Math.max(0, i - 1)), b = at(i), c = at(Math.min(n - 1, i + 1));
      let dx = c[0] - a[0], dz = c[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      off.push([b[0] - dz * w / 2, b[1] + dx * w / 2, b[0] + dz * w / 2, b[1] - dx * w / 2]);
    }
    for (let i = 0; i < n - 1; i++) lay([off[i][0], off[i][1], off[i][2], off[i][3], off[i + 1][2], off[i + 1][3], off[i + 1][0], off[i + 1][1]], kind, hex, o);
  }
  // an upright strip seen from both sides (fences)
  function strip(ax, az, bx, bz, ya, yb, h, kind, hex) {
    const L = Math.hypot(bx - ax, bz - az), n = [(bz - az) / L, 0, (ax - bx) / L], col = rgb(hex);
    for (const s of [1, -1]) {
      const m = n.map((v) => v * s), b = nv;
      vx(ax, ya, az, m, 0, 0, kind, col, 0); vx(bx, yb, bz, m, L, 0, kind, col, 0); vx(bx, yb + h, bz, m, L, h, kind, col, 0); vx(ax, ya + h, az, m, 0, h, kind, col, 0);
      if (s < 0) I.push(b, b + 1, b + 2, b, b + 2, b + 3); else I.push(b, b + 2, b + 1, b, b + 3, b + 2);
    }
  }
  function mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(A, 4));
    g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.name = `${KEY}:${name}`; m.matrixAutoUpdate = false;
    return m;
  }
  return { lay, walk, path, strip, mesh, H };
}

// ---------------------------------------------------------------- solids: skyline.js' kit plus round things
export function solids(ctx) {
  const k = kit(ctx), id = { n: 0 };
  // tapered round bar between two points
  k.tube = (a, b, ra, rb = ra, n = 6) => {
    const d = b.map((v, i) => v - a[i]), L = Math.hypot(...d) || 1, w = d.map((v) => v / L), h = Math.abs(w[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    let e = cr(w, h); const l = Math.hypot(...e); e = e.map((v) => v / l); const f = cr(w, e);
    const dir = (i) => { const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); return e.map((v, j) => v * c + f[j] * s); };
    for (let i = 0; i < n; i++) {
      const p = dir(i), q = dir(i + 1), m = dir(i + 0.5), at = (o, u, r) => o.map((v, j) => v + u[j] * r), u0 = (i / n) * ra * 6.28, u1 = u0 + ra * 6.28 / n;
      k.quad([at(a, p, ra), at(a, q, ra), at(b, q, rb), at(b, p, rb)], m, [[u0, 0], [u1, 0], [u1, L], [u0, L]]);
    }
  };
  k.ball = (x, y, z, r, ry = r, n = 8) => { let pr = 0.02, py = y - ry; for (const t of [-0.55, 0, 0.55, 1]) { const a = t * Math.PI / 2, q = Math.max(0.02, Math.cos(a) * r), yy = y + Math.sin(a) * ry; k.loft(circle(x, z, pr, n), py, circle(x, z, q, n), yy); pr = q; py = yy; } };
  k.hoop = (x, z, r, y, h, w, n = 12) => { const o = circle(x, z, r, n), q = circle(x, z, r - w, n); k.walls(o, y, y + h); k.loft(o, y + h, q, y + h + 0.01); k.loft(q, y - 0.01, o, y); k.loft(q.slice().reverse().reduce((a, _, i, s) => (i % 2 ? a : [...a, s[i + 1], s[i]]), []), y, q.slice().reverse().reduce((a, _, i, s) => (i % 2 ? a : [...a, s[i + 1], s[i]]), []), y + h); };
  k.block = (x0, x1, z0, z1, y0, y1) => k.box(rect(x0, x1, z0, z1), y0, y1);
  k.turned = (cx, cz, w, d, h, y0, y1) => { const r = place(rect(-w / 2, w / 2, -d / 2, d / 2), cx, cz, h); k.box(r, y0, y1); return r; };
  // lettering: row of the sign canvas on a flat panel from a (reader's left foot) along (tx, tz), w wide, h high
  k.sign = (row, hex, glow, a, tx, tz, w, h, cut = [0, 1]) => {
    const v1 = 1 - (row + 0.06) / 16, v0 = 1 - (row + 0.97) / 16, b = [a[0] + tx * w, a[1], a[2] + tz * w];
    k.style(M.SIGN, hex, glow);
    k.quad([a, b, [b[0], b[1] + h, b[2]], [a[0], a[1] + h, a[2]]], [-tz, 0, tx], [[cut[0], v0], [cut[1], v0], [cut[1], v1], [cut[0], v1]]);
  };
  k.solid = (ring, top, bottom, o = {}) => ctx.collide.addPolygon(new Float32Array(ring), { top, bottom, id: `${KEY}:${o.name || 's'}${id.n++}`, ...o });
  return k;
}

export async function build(ctx) {
  const { THREE } = ctx, rest = async () => { if (ctx.due?.()) await ctx.rest(); };
  const mat = parkMaterial(ctx, signTexture(THREE)), G = sheet(ctx), F = sheet(ctx), S = solids(ctx), { style, quad, loft, walls, cap, box, beam, tube, ball, block, solid } = S, g = G.H;
  const trees = [];   // [x, z, species (0: oak), scale]

  // ============================================================ walks
  for (const b of BEDS) { G.lay(b, M.MULCH, MULCH, { up: 0.03 }); await rest(); }
  for (const [w, p] of PATHS) { G.path(w, p, M.CONCRETE, CONC, { up: 0.07 }); await rest(); }
  const SQ = M.SQUARES, CS = M.CROSS, CK = M.CHECK;
  for (const w of [
    [349.2, 1392, 349.2, 1633, 5, SQ], [412.8, 1384, 412.8, 1603, 4.8, SQ], [286, 1384, 286, 1447, 4.4, SQ], [260, 1445.4, 449, 1445.4, 4.4, SQ], [349, 1509.8, 449, 1509.8, 4.4, SQ],
    [413, 1478, 449, 1478, 4.2, SQ], [413, 1542, 449, 1542, 4.2, SQ], [349, 1573.6, 449, 1573.6, 4.8, SQ], [378, 1605.5, 478, 1605.5, 4.8, CS], [244, 1402, 281, 1441, 4.4, SQ],
    [322, 1541, 345, 1568, 3.2, CK], [353, 1579, 380, 1603, 3.2, CK], [344, 1580, 318, 1606, 3.2, CK], [285, 1570, 345, 1633, 3.2, CK], [274, 1648.6, 338, 1648.6, 5, CS], [345, 1664, 290, 1720, 6, CS],
    [249, 1378.5, 466, 1378.5, 3.6, CK], [260, 1413, 349, 1413, 3, CK], [413, 1414.5, 474, 1414.5, 3, CK], [290, 1745.5, 436, 1745.5, 4.5, CS], [387, 1722, 387, 1795, 4.5, CS], [337.5, 1716, 337.5, 1792, 4.5, CS],
    [337.5, 1792, 387, 1792, 4.5, CK], [362.5, 1797, 362.5, 1822, 4, CS], [446, 1384, 446, 1414, 3, CK], [317.6, 1384, 317.6, 1413, 3, CK], [447, 1411, 453.5, 1405, 2.6, CK], [434.5, 1722, 434.5, 1743, 4, CS], [387, 1769.6, 411, 1769.6, 4, CS],
    [411, 1745, 411, 1770, 3, CK], [385.3, 1607.8, 385.3, 1625, 5.4, CS], [439.6, 1607.8, 439.6, 1625, 5.4, CS], [319.5, 1689.8, 331, 1702, 3, CK],
  ].map((q, i) => [...q, 0.08 + (i % 4) * 0.012])) { G.walk(w[0], w[1], w[2], w[3], w[4], w[5], { up: w[6] }); await rest(); }
  for (const [x, z] of [[349.2, 1445.4], [349.2, 1509.8], [412.8, 1445.4], [412.8, 1509.8], [412.8, 1573.6], [286, 1445.4], [412.8, 1542], [412.8, 1478], ...QUILTS.map((q) => [445.3, q[2]])]) G.lay(rect(x - 2.5, x + 2.5, z - 2.5, z + 2.5), M.JOINT, GREY, { up: 0.14, uv: (a, b) => [a - x, b - z] });
  // brick links between the quilts, with granite steps in the middle of each
  for (const [a, b] of [[1417, 1437.5], [1455.8, 1469], [1487.5, 1501.6], [1520, 1533], [1551.5, 1565.3], [1583.7, 1603]]) {
    const n = 5, zm = (a + b) / 2, up = Math.max(g(461.3, b), g(461.3, a)), lo = Math.min(g(461.3, a), g(461.3, b));
    G.lay(rect(459.1, 463.5, a, b), M.BRICK, '#6E3A30', { up: 0.08 });
    if (up - lo > 0.6) for (let i = 0; i < n; i++) {
      const z0 = zm - 2 + i * 0.8, y = lo + ((up - lo) * (i + 1)) / n;
      style(M.GRANITE, LIGHT, 0); block(459, 463.6, z0, z0 + 0.8, lo - 1, Math.min(y, g(461.3, z0 + 0.4) + 0.2));
    }
  }
  await rest();

  // ============================================================ the plaza and the fountain court
  for (const r of [rect(363.4, 460.6, 1625, 1654.4), rect(363.4, 392.8, 1654.4, 1692.6), rect(431.2, 460.6, 1654.4, 1692.6), rect(363.4, 460.6, 1692.6, 1722)]) { G.lay(r, M.PLAZA, GREY, { up: 0.06 }); await rest(); }
  G.lay(rect(395.9, 428.2, 1657.6, 1689.5), M.COURT, GREY, { y: FLOOR, up: 0.03 });
  G.lay(rect(392.8, 431.2, 1654.4, 1657.6), M.STONE, '#B9B8B4', { y: FLOOR + 0.04, up: 0.06, seed: 1.4 });
  for (const r of [rect(392.8, 395.9, 1657.6, 1663.5), rect(428.2, 431.2, 1657.6, 1663.5)]) G.lay(r, M.STONE, '#B9B8B4', { y: FLOOR + 0.04, up: 0.06, seed: 1.4 });
  // seat steps: each starts further south, where the plaza has climbed another step
  for (const [i, z0] of [1663.5, 1667.6, 1677.8, 1687.4].entries()) {
    const o = i * 0.84, y = FLOOR + 0.36 * (i + 1);
    style(M.GRANITE, LIGHT, 1.6);
    for (const r of [rect(392.6, 396 - o, z0, 1692.8), rect(428.1 + o, 431.4, z0, 1692.8), rect(396 - o, 428.1 + o, 1689.4 + o, 1692.8)]) { box(r, 27, y); solid(r, y, 26); G.lay(r, M.STONE, LIGHT, { y: y + 0.01, up: 0.05, seed: 1.6 }); }
  }
  style(M.GRANITE, '#3A3F42', 1.65); walls(rect(401.3, 421.1, 1690.9, 1692.5), 27, FLOOR + 1.7);
  style(M.GRANITE, LIGHT, 0); block(401.1, 421.3, 1690.7, 1692.7, FLOOR + 1.7, FLOOR + 1.88);
  solid(rect(401.1, 421.3, 1690.7, 1692.7), FLOOR + 1.88, 26);
  style(M.PLAIN, '#D8D2C0'); quad([[408.6, FLOOR + 0.75, 1690.86], [413.6, FLOOR + 0.75, 1690.86], [413.6, FLOOR + 1.45, 1690.86], [408.6, FLOOR + 1.45, 1690.86]], [0, 0, -1], [[0, 0], [5, 0], [5, 1], [0, 1]]);
  S.sign(9, '#5A4B32', 0, [413.2, FLOOR + 0.85, 1690.82], -1, 0, 4.2, 0.5);
  // granite cubes and concrete planter balls along the open side
  for (const x of [393.1, 402.6, 411.3, 421.4, 430.8]) { style(M.GRANITE, GREY, 0); block(x - 0.5, x + 0.5, 1655.2, 1656.2, 27.8, 29.05); solid(rect(x - 0.5, x + 0.5, 1655.2, 1656.2), 29.05, 26, { walkable: false }); }
  for (const [x, z] of [...[395.2, 397.4, 399.8, 404.7, 407, 409.1, 413.6, 416.1, 418.7, 423.5, 425.8, 428.6].map((x) => [x, 1655.7]), ...[1658.2, 1660.2, 1662.4].flatMap((z) => [[393.9, z], [430, z]])]) {
    const y = Math.max(FLOOR, g(x, z)) + 0.05;
    style(M.PLAIN, '#C9BEA6'); let pr = 0.3, py = y;
    for (const [r, h] of [[0.52, 0.28], [0.58, 0.6], [0.4, 0.95]]) { loft(circle(x, z, pr, 8), py, circle(x, z, r, 8), y + h); pr = r; py = y + h; }
    style(M.SHRUB, '#55803A'); S.pyramid(circle(x, z, 0.4, 6), y + 0.93, y + 1.25);
    ctx.collide.addCircle(x, z, 0.5, { top: y + 1, bottom: y - 1, walkable: false, id: `${KEY}:planter` }, 8);
  }
  for (const [i, [x, z]] of POLES.entries()) {
    const y = g(x, z);
    style(M.GRANITE, GREY, 0); block(x - 0.45, x + 0.45, z - 0.45, z + 0.45, y - 0.4, y + 0.85);
    style(M.PLAIN, TEAL); tube([x, y + 0.85, z], [x, y + 10.7, z], 0.11, 0.08); block(x - 0.22, x + 0.22, z + 0.1, z + 0.4, y + 4.4, y + 4.8);
    walls(circle(x, z, 0.3, 8), y + 10.65, y + 10.95); cap(circle(x, z, 0.3, 8), y + 10.95);
    style(M.LAMP, '#DCE8EE', 2.4); loft(circle(x, z, 0.12, 8), y + 10.4, circle(x, z, 0.28, 8), y + 10.65);
    style(i % 2 ? M.PLAIN : M.FLAG, '#EDEDEA');   // the United States flag and a plain white one in turn
    for (let s = 0; s < 4; s++) {
      const a = s / 4, b = a + 0.25, w = (t) => [x + 0.1 + t * 1.35, z + Math.sin(t * 5 + i) * 0.16 * t, t * -0.35], A = w(a), B = w(b), q = [[A[0], y + 9.3 + A[2], A[1]], [B[0], y + 9.3 + B[2], B[1]], [B[0], y + 10.2 + B[2], B[1]], [A[0], y + 10.2 + A[2], A[1]]], uv = [[a, 0], [b, 0], [b, 1], [a, 1]];
      quad(q, [0, 0, 1], uv); quad(q, [0, 0, -1], uv);
    }
    ctx.collide.addCircle(x, z, 0.5, { top: y + 10.6, bottom: y - 1, walkable: false, id: `${KEY}:lamp${i}` }, 6);
  }
  for (const [x, z] of PLAZA_TREES) { await rest(); G.lay(rect(x - 2.4, x + 2.4, z - 2.4, z + 2.4), M.GRATE, GREY, { up: 0.085, uv: (a, b) => [a - x, b - z] }); trees.push(x, z, 0, 0.82 + 0.1 * Math.sin(x * 3 + z)); }
  await rest();

  // ============================================================ eight light towers, 22.5 m
  for (const [x, z] of TOWERS) {
    const y = g(x, z) - 0.02, C = (r, n = 16) => circle(x, z, r, n);
    style(M.GRANITE, DARK, 0); box(C(1.95, 8), y - 0.8, y + 0.5);
    style(M.GRANITE, '#8E9092', 1.45); loft(C(1.45), y + 0.5, C(1.3), y + 4.9);
    style(M.GRANITE, '#B2B3B1', 0); loft(C(1.42), y + 4.9, C(1.42), y + 5.1); cap(C(1.42), y + 5.1); walls(C(1.3), y + 5.1, y + 5.4); cap(C(1.3), y + 5.4);
    style(M.SHAFT, '#D2CABB'); loft(C(1.2), y + 5.4, C(0.96), y + 12.7); loft(C(0.96), y + 12.7, C(0.72), y + 20);
    style(M.PLAIN, '#B9A987');
    for (const [h, r] of [[18.6, 0.86], [19.7, 0.84], [20.9, 0.98], [21.7, 1.16], [22.3, 1.34]]) S.hoop(x, z, r, y + h, 0.16, 0.12, 10);
    for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); beam([x + c * 0.8, y + 18.6, z + s * 0.8], [x + c * 0.84, y + 20.6, z + s * 0.84], 0.16); beam([x + c * 0.84, y + 20.6, z + s * 0.84], [x + c * 1.26, y + 22.35, z + s * 1.26], 0.16); }
    style(M.LAMP, '#FFD9A0', 1.5); walls(C(0.5, 8), y + 20, y + 20.7); cap(C(0.5, 8), y + 20.7);
    ctx.collide.addCircle(x, z, 1.6, { top: y + 22, bottom: y - 2, walkable: false, id: `${KEY}:tower` }, 8);
    await rest();
  }

  // ============================================================ the reflecting pool and its water chutes
  G.lay(rect(392.8, 431.2, 1610, 1622.8), M.POOL, '#2C3A48', { y: 27.2, up: 0.04 });
  style(M.GRANITE, LIGHT, 1.5);
  for (const r of [rect(390.5, 433.5, 1608, 1609.1), rect(390.5, 391.9, 1609.1, 1625.6), rect(432.1, 433.5, 1609.1, 1625.6)]) { box(r, 26.4, 27.62); solid(r, 27.62, 25.5); }
  style(M.PLAIN, '#3A3630'); block(391.9, 392.8, 1609.1, 1622.8, 26.5, 27.3); block(431.2, 432.1, 1609.1, 1622.8, 26.5, 27.3);
  style(M.FALL, '#4A5A60'); quad([[392, 27.25, 1609.75], [432, 27.25, 1609.75], [432, 27.58, 1609.12], [392, 27.58, 1609.12]], [0, 0.4, 0.9], [[0, 0], [40, 0], [40, 0.6], [0, 0.6]]);
  for (let i = 0; i < 3; i++) { const r = rect(391.9, 432.1, 1622.8 + i * 0.93, 1625.6); style(M.GRANITE, LIGHT, 1.6); box(r, 26.4, 27.68 + i * 0.19); solid(r, 27.68 + i * 0.19, 25.5); }
  for (const [a, b] of [[393, 395.6], [399.4, 405.2], [418.8, 424.4], [428.4, 431]]) {
    style(M.GRANITE, '#4A4B4C', 0); block(a - 0.3, b + 0.3, 1622.7, 1625.7, 27, 28.14);
    style(M.FALL, '#3E4A50'); quad([[a, 27.15, 1622.45], [b, 27.15, 1622.45], [b, 28.17, 1625.2], [a, 28.17, 1625.2]], [0, 0.93, -0.36], [[0, 0], [b - a, 0], [b - a, 3], [0, 3]]);
  }

  // ============================================================ quilts, stair pools, rock creeks
  const WATERS = [['bS', 23.8], ['bN', 22.85], ['dS', 20.55], ['dN', 19.7]];
  for (const [n, y] of WATERS) G.lay(WATER[n], M.SWIRL, '#3D4E5E', { y, up: 0.03 });
  for (const [zs, yt, yb] of [[1525.9, 23.85, 22.8], [1463, 20.6, 19.65]]) {   // the sloped stone stair between the halves
    style(M.FALL, '#6A6E70'); quad([[442.8, yb, zs - 1.2], [458.4, yb, zs - 1.2], [458.4, yt + 0.12, zs + 1.1], [442.8, yt + 0.12, zs + 1.1]], [0, 0.92, -0.39], [[0, 0], [15.6, 0], [15.6, 2.4], [0, 2.4]]);
    style(M.GRANITE, GREY, 1.4); block(458.5, 459, zs - 12, zs + 6, yb - 1, yb + 0.3 + (zs > 1500 ? 0 : 0)); block(441.6, 442.2, zs - 14, zs + 13.5, yb - 1.2, yb + 0.35);
    block(441.6, 442.2, zs - 0.8, zs + 13.5, yt - 1, yt + 0.32);
  }
  let rs = 7; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  const rock = (x, z, r, y) => {
    const n = 6, a = [], b = [], c = [], t = rnd() * 6;
    for (let i = 0; i < n; i++) { const q = t + (i / n) * 6.283, e = r * (0.75 + rnd() * 0.45); a.push(x + Math.cos(q) * e, z + Math.sin(q) * e); b.push(x + Math.cos(q) * e * 0.95, z + Math.sin(q) * e * 0.95); c.push(x + Math.cos(q) * e * 0.5, z + Math.sin(q) * e * 0.5); }
    style(M.GRANITE, ['#B8A283', '#A8957A', '#C4B295'][rnd() * 3 | 0], 0); loft(a, y - 0.4, b, y + r * 0.45); loft(b, y + r * 0.45, c, y + r * 0.85); cap(c, y + r * 0.85);
    if (r > 0.55) ctx.collide.addCircle(x, z, r * 0.75, { top: y + r * 0.8, bottom: y - 1, walkable: false, id: `${KEY}:rock` }, 6);
  };
  for (const n of ['creekA', 'creekC']) {
    const r = WATER[n];
    G.lay(r, M.CREEK, '#7C7663', { up: 0.06 });
    for (let i = 0; i < r.length; i += 2) if (i % 4 || rnd() < 0.5) rock(r[i] + rnd() - 0.5, r[i + 1] + rnd() - 0.5, 0.4 + rnd() * 0.8, g(r[i], r[i + 1]));
  }
  for (const [x, z] of [[436, 1489], [438, 1491.5], [434.5, 1494], [437, 1496], [441, 1488], [436, 1557.5], [439, 1559.5], [440.5, 1553]]) rock(x, z, 1 + rnd() * 0.5, g(x, z));
  await rest();
  for (const [i, [, x, z, y]] of QUILTS.entries()) {
    const c = Math.SQRT1_2, at = (u, v) => [x + (u - v) * c, z + (u + v) * c], r = place(rect(-8.5, 8.5, -8.5, 8.5), x, z, R45);
    G.lay(r, M.QUILT, GREY, { y, up: 0.16, seed: i, uv: (a, b) => [((a - x) + (b - z)) * c, ((b - z) - (a - x)) * c] });
    style(M.GRANITE, LIGHT, 1.7); walls(r, y - 1.2, y - 0.01);   // the edge of the level square over the falling ground
    const Y = y + 0.02;
    if (i === 0) {   // Nations: a pergola of curved beams and coloured glass on four tapered piers
      style(M.PLAIN, '#CDBFA4');
      for (const [u, v] of [[-2.7, -2.7], [2.7, -2.7], [2.7, 2.7], [-2.7, 2.7]]) { const [a, b] = at(u, v); loft(place(rect(-0.46, 0.46, -0.46, 0.46), a, b, R45), Y, place(rect(-0.34, 0.34, -0.34, 0.34), a, b, R45), Y + 4.3); cap(place(rect(-0.34, 0.34, -0.34, 0.34), a, b, R45), Y + 4.3); solid(place(rect(-0.46, 0.46, -0.46, 0.46), a, b, R45), Y + 4.3, Y - 1); }
      for (let q = -2; q <= 2; q++) { const pts = [[-3.9, 5.1], [-3.3, 4.55], [0, 4.35], [3.3, 4.55], [3.9, 5.1]].map(([u, h]) => { const [a, b] = at(u, q * 1.5); return [a, Y + h, b]; }); for (let t = 0; t < 4; t++) beam(pts[t], pts[t + 1], 0.22); }
      for (const v of [-2.7, 0, 2.7]) beam([at(v, -3.4)[0], Y + 4.6, at(v, -3.4)[1]], [at(v, 3.4)[0], Y + 4.6, at(v, 3.4)[1]], 0.14);
      const glass = ['#8FBFC4', '#B7D1C2', '#C9744F', '#5E93AE', '#D8C58A', '#A8C6CE'];
      for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) if ((u * 7 + v * 3) % 5) { style(M.PLAIN, glass[(u * 5 + v * 11) % 6]); const p = place(rect(-0.33, 0.33, -0.28, 0.28), ...at(-3 + u * 0.86, -3 + v * 0.86), R45); cap(p, Y + 4.75); cap(p, Y + 4.73, false); }
    } else if (i === 1) {   // Olympic Spirit: four lobed blocks round a cross, black steles at the corners
      for (const [u, v] of [[2.1, 0], [0, 2.1], [-2.1, 0], [0, -2.1]]) { const [a, b] = at(u, v), o = circle(0, 0, 1, 10).map((q, j) => q * (j % 2 ? (v ? 1.25 : 0.72) : (u ? 1.25 : 0.72))); const p = place(o, a, b, R45); style(M.GRANITE, GREY, 0); box(p, Y - 0.2, Y + 0.55); solid(p, Y + 0.55, Y - 1); }
      for (const [u, v] of [[5.7, 5.7], [-5.7, 5.7], [-5.7, -5.7], [5.7, -5.7]]) { style(M.GRANITE, '#2F2D2B', 0); const p = S.turned(...at(u, v), 0.9, 0.9, 0, Y, Y + 1.25); solid(p, Y + 1.25, Y - 1, { walkable: false }); }
      for (const [u, v] of [[-4.3, 2.4], [2.4, -4.3]]) { const p = S.turned(...at(u, v), u < 0 ? 0.6 : 2.6, u < 0 ? 2.6 : 0.6, R45, Y, Y + 0.5); solid(p, Y + 0.5, Y - 1); }
    } else if (i === 2) {   // Origins: a bronze fan with three runners on a rough rock
      style(M.GRANITE, '#77756E', 0); const ro = (r, w, dx) => circle(0, 0, r, 9).map((v, j) => v * w[(j / 2 | 0) % 9] + (j % 2 ? z : x + dx)), p = ro(1.5, [1, 0.78, 1.12, 0.86, 1.2, 0.92, 0.74, 1.1, 0.88], 0), m = ro(1.3, [0.86, 1, 0.8, 1.12, 0.84, 1.08, 0.9, 0.78, 1.04], 0.1), t = ro(0.8, [1.1, 0.8, 1.2, 0.8, 1, 1.15, 0.8, 1.1, 0.9], -0.12); loft(p, Y, m, Y + 0.55); loft(m, Y + 0.55, t, Y + 1.15); cap(t, Y + 1.15); solid(p, Y + 4, Y - 1);
      // the fan: a solid plate 24 cm thick that leans back 14 degrees, its rim rolled
      const V = (u, w, s) => [x + u, Y + w, z + s * 0.12 - (w - 0.7) * 0.25], arc = [[0, 0.7]]; for (let q = 0; q <= 8; q++) { const a = -1 + q * 0.25; arc.push([Math.sin(a) * 2.9, 0.7 + Math.cos(a) * 3]); }
      for (let q = 0; q < 10; q++) {
        const A = arc[q], B = arc[(q + 1) % 10], O = arc[0]; style(M.BRONZE, '#5C4A36', 0.4);
        if (q % 2 && q < 9) for (const s of [-1, 1]) { const D = arc[q + 2]; quad([V(...O, s), V(...A, s), V(...B, s), V(...D, s)], [0, 0.24 * s, s], [O, A, B, D]); }
        quad([V(...A, -1), V(...B, -1), V(...B, 1), V(...A, 1)], [A[1] - B[1], B[0] - A[0], 0], [[0, 0], [1, 0], [1, 0.24], [0, 0.24]]);
        style(M.BRONZE, '#8A8A78', 0.3); beam(V(...A, 0), V(...B, 0), 0.27);
      }
      style(M.BRONZE, '#6E7466', 0.5); for (const [o, h, s] of [[-1.15, 1.35, 0.62], [-0.15, 1.45, 0.86], [1, 1.4, 1]]) man(S, x + o, Y + h, z + 0.12 - (h - 0.7 + 0.5 * s) * 0.25 + 0.2 * s, s, Math.PI, 'run');
    } else if (i === 3) {   // Remembrance: a black cone under water with a small light, and the white stele at the west wall. Kept plain
      style(M.GRANITE, '#191A1C', 0); loft(circle(x, z, 1.1, 16), Y, circle(x, z, 0.62, 16), Y + 0.75); style(M.GRANITE, '#7E8082', 0); walls(circle(x, z, 0.6, 16), Y + 0.75, Y + 1); loft(circle(x, z, 0.6, 16), Y + 1, circle(x, z, 0.12, 16), Y + 1.3);
      style(M.LAMP, '#F4F4F0', 1.4); S.turned(x, z, 0.2, 0.2, R45, Y + 1.25, Y + 1.62); solid(circle(x, z, 1.1, 8), Y + 1.3, Y - 1, { walkable: false });
      const [a, b] = at(-7.4, 1.5); style(M.GRANITE, DARK, 0); S.turned(a, b, 0.6, 1, R45, Y, Y + 0.45); style(M.LAMP, '#EFEEEA', 0.9); S.turned(a, b, 0.3, 0.6, R45, Y + 0.45, Y + 2.05); solid(place(rect(-0.3, 0.3, -0.5, 0.5), a, b, R45), Y + 2, Y - 1);
    } else {   // Dreams: a man in bronze, a fluted column with a gold flame, two curved black walls
      const [a, b] = [x + 0.2, z - 0.4];
      style(M.GRANITE, '#34332F', 0); box(circle(a, b, 0.55, 12), Y, Y + 0.45); box(circle(a, b, 0.42, 12), Y + 0.45, Y + 0.65); style(M.BRONZE, BRONZE, 0.05); man(S, a, Y + 0.65, b, 1.08, -2.4, 'stand'); ctx.collide.addCircle(a, b, 0.6, { top: Y + 2.6, bottom: Y - 1, walkable: false, id: `${KEY}:statue` }, 8);
      const [e, f] = at(-1, 9.6); style(M.GRANITE, '#C2A67C', 0); box(circle(e, f, 0.34, 8), Y - 0.5, Y + 0.25); style(M.PLAIN, '#C2A67C'); walls(circle(e, f, 0.22, 8), Y + 0.2, Y + 2.2); box(circle(e, f, 0.33, 8), Y + 2.2, Y + 2.4);
      style(M.PLAIN, '#D6A93C'); ball(e, Y + 2.75, f, 0.22, 0.4, 6);
      const [m, o] = at(-1, 7.2);
      G.lay(circle(m, o, 4.6, 16), M.STONE, LIGHT, { y: Y - 0.04, up: 0.12, seed: 0 });
      for (const s of [-1, 1]) for (let q = 0; q < 6; q++) {
        const t0 = Math.PI * 0.75 + s * (0.28 + q * 0.2), t1 = t0 + s * 0.2, h = 1.2 - q * 0.1, P = (t, r) => [m + Math.cos(t) * r, o + Math.sin(t) * r], r = ccw([...P(t0, 4.4), ...P(t1, 4.4), ...P(t1, 4.9), ...P(t0, 4.9)]), w = ccw([...P(t0, 3.95), ...P(t1, 3.95), ...P(t1, 4.4), ...P(t0, 4.4)]);
        style(M.GRANITE, '#17181B', 0); box(r, Y - 1, Y + h); box(w, Y - 1, Y + 0.46); solid(r, Y + h, Y - 2, { walkable: false }); solid(w, Y + 0.46, Y - 2);
      }
    }
    await rest();
  }

  // ============================================================ the corner with the rings' plinth and the "100" stone
  G.lay([461, 1633, 467, 1627, 473.4, 1627, 473, 1658, 463, 1657.6, 460.6, 1655.2, 460.6, 1640], M.STONE, '#C4BFB4', { up: 0.08, seed: 2.4 });
  G.lay(rect(463, 472.6, 1658, 1668), M.STONE, '#C4BFB4', { y: 30.15, up: 0.1, seed: 2.4 });
  G.lay(rect(460.6, 463, 1655.2, 1668), M.STONE, '#C4BFB4', { up: 0.07, seed: 2.4 });
  { const r = circle(469, 1650.6, 5.5, 28), y = 30.45;
    style(M.GRANITE, '#8B8B87', 2.2); walls(r, 28, y); style(M.GRANITE, LIGHT, 1.8); cap(r, y); solid(r, y, 26);
    for (let i = 0; i < 4; i++) { const q = rect(462.9 + i * 0.4, 467.4, 1656.2, 1658.4); style(M.GRANITE, LIGHT, 0); box(q, 28, 29.45 + i * 0.25); solid(q, 29.45 + i * 0.25, 26); }
    style(M.PLAIN, '#B8BCBE'); for (const z of [1656.3, 1658.2]) beam([462.9, 30.2, z], [464.8, 31.2, z], 0.06);
    style(M.GRANITE, GREY, 0); walls(rect(466, 468.6, 1662.7, 1663.3), 29.4, 32.2);
    quad([[466, 32.2, 1662.7], [468.6, 32.2, 1662.7], [468.6, 33, 1662.7], [466, 32.6, 1662.7]], [0, 0, -1], [[0, 0], [2.6, 0], [2.6, 0.8], [0, 0.4]]); quad([[466, 32.2, 1663.3], [468.6, 32.2, 1663.3], [468.6, 33, 1663.3], [466, 32.6, 1663.3]], [0, 0, 1], [[0, 0], [2.6, 0], [2.6, 0.8], [0, 0.4]]);
    quad([[466, 32.6, 1662.7], [468.6, 33, 1662.7], [468.6, 33, 1663.3], [466, 32.6, 1663.3]], [-0.15, 1, 0], [[0, 0], [2.6, 0], [2.6, 0.6], [0, 0.6]]); walls(rect(466, 466.01, 1662.7, 1663.3), 32.2, 32.6); walls(rect(468.59, 468.6, 1662.7, 1663.3), 32.2, 33);
    solid(rect(466, 468.6, 1662.6, 1663.4), 33, 28, { walkable: false });
    S.sign(1, '#26282A', 0, [468.3, 30.6, 1662.66], -1, 0, 2, 1.5); S.sign(1, '#26282A', 0, [466.3, 30.6, 1663.34], 1, 0, 2, 1.5); }
  solid(rect(392, 432, 1609.2, 1623), 27.18, 25);   // the pool's floor: ankle deep, so nobody is caught in it
  // the stair from the plaza up to the Drive, 11 steps
  for (let i = 0; i < 11; i++) { const x = 460.8 + i * 1.02, q = rect(x, 473, 1695.8, 1699.6), y = Math.max(30 + ((31.85 - 30) * (i + 1)) / 11, g(x + 1.02, 1697.7) + 0.06); style(M.GRANITE, LIGHT, 0); box(q, 28.5, y); solid(q, y, 27); }
  style(M.PLAIN, TEAL); for (const z of [1695.8, 1697.7, 1699.6]) beam([460.8, 31, z], [472.4, 32.85, z], 0.06);
  // planted bank by the Drive and the clipped hedge south of the plaza
  const hedge = (ax, az, bx, bz, w, h, hex) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 5)), dx = (bx - ax) / L, dz = (bz - az) / L; for (let i = 0; i < n; i++) { const x = ax + dx * L * (i + 0.5) / n, z = az + dz * L * (i + 0.5) / n, y = g(x, z); style(M.SHRUB, hex); const r = place(rect(-w / 2, w / 2, -L / n / 2, L / n / 2), x, z, Math.atan2(dx, -dz)), c = [x, z], s = r.map((v, j) => c[j % 2] + (v - c[j % 2]) * 0.8); loft(r, y - 0.6, r, y + h * 0.6); loft(r, y + h * 0.6, s, y + h); cap(s, y + h); } };
  for (const [x, hex] of [[462.6, '#7A3440'], [464.8, '#4E7434'], [467, '#7A3440']]) { hedge(x, 1669.5, x, 1694, 1.3, 0.9, hex); hedge(x - 1, 1701.5, x - 5, 1718, 1.3, 0.9, hex); }
  hedge(390, 1733.4, 432, 1733.4, 3.4, 1.1, '#5B7A3A'); hedge(437, 1733.4, 456, 1731, 3, 1.1, '#5B7A3A');
  for (const z of [1611, 1614.5, 1618, 1621.5]) hedge(353, z, 381, z, 2, 1, '#3F6A34');
  for (const z of [1611, 1615, 1619]) hedge(447, z, 470, z, 2, 1, z === 1615 ? '#7A3440' : '#3F6A34');
  for (const [a, b] of [[1418, 1437], [1455, 1469], [1487, 1501], [1519.5, 1533], [1551, 1565], [1584, 1602]]) for (const [x, hex] of [[466.2, '#466F36'], [470.5, '#6A3A3C'], [455.6, '#466F36']]) if (x > 460 || a !== 1455 && a !== 1519.5) hedge(x, a, x, b, 2, 0.9, hex);
  await rest();

  // ============================================================ podium plaza, Coubertin's gate, Ivan Allen, Belvedere
  G.lay([349.4, 1636.6, 362.6, 1649.9, 348.9, 1662.6, 335.8, 1649.4], M.FRAMES, LIGHT, { up: 0.15, uv: (a, b) => [((a - 349.2) + (b - 1649.6)) * Math.SQRT1_2, ((b - 1649.6) - (a - 349.2)) * Math.SQRT1_2] });
  style(M.GRANITE, LIGHT, 0); { const p = S.turned(349.2, 1649.6, 1.5, 1.5, R45, 28.6, 29.75); solid(p, 29.75, 27); style(M.BRONZE, '#8A6A3C', 0); cap(place(rect(-0.55, 0.55, -0.55, 0.55), 349.2, 1649.6, R45), 29.77); }
  G.lay([349, 1567.4, 355.4, 1573.8, 349, 1580.2, 342.6, 1573.8], M.STONE, GREY, { y: 26.85, up: 0.17, seed: 1.5 });
  { // Gateway of Dreams: faces south-west; f = forward, s = to its left
    const cx = 349, cz = 1573.8, Y = 26.95, h = -0.75 * Math.PI, at = (s, f) => [cx + Math.cos(h) * s + Math.sin(h) * f, cz + Math.sin(h) * s - Math.cos(h) * f], bx2 = (s, f, w, d) => place(rect(-w / 2, w / 2, -d / 2, d / 2), ...at(s, f), h);
    style(M.GRANITE, '#D9B384', 0); for (let i = 0; i < 3; i++) { const r = bx2(0, -0.3 * i, 4.6 - i * 0.3, 3 - i * 0.6); box(r, Y - 0.6, Y + 0.25 * (i + 1)); solid(r, Y + 0.25 * (i + 1), Y - 2); }
    for (const s of [-1.55, 1.55]) {
      style(M.PLAIN, '#D9B384'); for (const o of [-0.48, 0.48]) { const p = at(s + o, -0.9); walls(circle(...p, 0.45, 10), Y + 0.75, Y + 0.95); loft(circle(...p, 0.37, 10), Y + 0.95, circle(...p, 0.31, 10), Y + 3.9); walls(circle(...p, 0.43, 10), Y + 3.9, Y + 4.05); }
      style(M.GRANITE, '#D9B384', 0); const r = bx2(s, -0.9, 1.95, 1); box(r, Y + 4.05, Y + 5.1); cap(r, Y + 4.05, false); box(bx2(s * 0.62, -0.9, 0.7, 0.9), Y + 4.45, Y + 5.02);
      solid(bx2(s, -0.9, 1.8, 0.9), Y + 5, Y, { walkable: false });
    }
    style(M.BRONZE, BRONZE, 0.35);
    for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4, y = Y + 5.1 + Math.cos(a) * 0.9 + 0.2; const P = (c, t, f) => { const q = at(Math.sin(a) * (1.1 + c) + Math.cos(a) * t, -0.9 + f); return [q[0], y + Math.cos(a) * c - Math.sin(a) * t, q[1]]; };
      beam(P(-0.2, 0, 0), P(0.2, 0, 0.04), 0.1); beam(P(0.16, 0, 0.04), P(0.27, 0, 0.06), 0.06); for (const e of [-1, 1]) for (const v of [-1, 1]) quad([P(-0.12, 0, 0), P(0.14, 0, 0.03), P(0.2, e * 0.46, 0.14), P(0.2, e * 0.46, 0.14)], [Math.sin(h) * v, 0, -Math.cos(h) * v], [[0, 0], [0.3, 0], [0.3, 0.4], [0.3, 0.4]]); }   // doves over the gap
    style(M.BRONZE, BRONZE, 0.1); man(S, ...((p) => [p[0], Y + 0.5, p[1]])(at(0.3, 0.65)), 1.25, h, 'climb');
    solid(bx2(0.3, 0.65, 0.7, 0.7), Y + 2.6, Y, { walkable: false });
  }
  G.lay([275.5, 1690, 284, 1683, 303, 1702, 296, 1709, 289, 1723, 283, 1724, 277, 1712], M.CONCRETE, CONC, { up: 0.07 });
  G.lay([238.6, 1611, 251.4, 1599.7, 264, 1611, 252, 1620.5, 275.5, 1648.6, 262.5, 1661, 246.5, 1647, 237, 1628], M.CONCRETE, CONC, { up: 0.07 });
  { const x = 283.9, z = 1694.3, y = g(x, z), q = (w) => place(rect(-w, w, -w, w), x, z, R45); style(M.GRANITE, '#8B867C', 0); box(q(1.1), y - 0.5, y + 0.35); style(M.BRONZE, '#6A6258', 0.1); loft(q(0.82), y + 0.35, q(0.48), y + 2.6); S.pyramid(q(0.48), y + 2.6, y + 3.05); solid(q(1.1), y + 3, y - 1, { walkable: false }); style(M.PLAIN, '#B98C3A'); walls(q(0.86), y + 0.55, y + 0.7); }
  G.lay([340.9, 1530.3, 338.7, 1528.1, 332.3, 1521.4, 323.5, 1528.9, 327.3, 1533.6, 331.4, 1538.2, 338.3, 1532.4], M.BRICK, '#A85F45', { y: 26, up: 0.1 });
  for (const [x, z] of [[332.3, 1521.4], [323.5, 1528.9], [331.4, 1538.2], [340.2, 1527.2], [341.6, 1533.2]]) { const y = g(x, z); style(M.GRANITE, GREY, 0.45); box(place(rect(-0.5, 0.5, -0.5, 0.5), x, z, R45), y - 1, y + 1.3); style(M.GRANITE, LIGHT, 0); box(place(rect(-0.6, 0.6, -0.6, 0.6), x, z, R45), y + 1.3, y + 1.45); solid(place(rect(-0.5, 0.5, -0.5, 0.5), x, z, R45), y + 1.45, y - 1); }
  await rest();

  // ============================================================ the north edge: gate plaza, playgrounds, Paralympic plaza, Unity Plaza
  G.lay([345, 1376.4, 355.3, 1376.4, 355.3, 1385.5, 351.8, 1389.5, 351.8, 1392.5, 346.6, 1392.5, 346.6, 1389.5, 345, 1387], M.STONE, '#B4B2AC', { up: 0.13, seed: 1.7 });
  G.lay([226.4, 1401.3, 235.6, 1392.4, 246, 1383.9, 246, 1399, 241, 1404.6, 236, 1399], M.STONE, '#B9B5AB', { up: 0.06, seed: 2 });
  G.lay(circle(334.4, 1399.2, 11.6, 20), M.CONCRETE, CONC, { up: 0.08 }); G.lay(circle(334.4, 1399.2, 8.8, 20), M.RUBBER, GREY, { up: 0.12 });
  G.lay([359.8, 1391.6, 372.8, 1391.6, 372.8, 1404.8, 359.8, 1404.8], M.STONE, '#8E8C86', { up: 0.08, seed: 1.2 }); G.lay(rect(361.4, 371.2, 1393.2, 1403.2), M.STONE, '#A9ABA9', { up: 0.12, seed: 0.6 }); G.lay([366.3, 1394, 370.4, 1398.2, 366.3, 1402.4, 362.2, 1398.2], M.STONE, '#DAD6CC', { up: 0.16, seed: 0 });
  G.lay([384, 1397, 386, 1390, 392, 1389, 395, 1386.8, 403, 1386.8, 409, 1390, 410.4, 1397, 409.5, 1405, 403, 1410, 394, 1410.6, 387, 1407], M.TURF, '#C9BC9C', { up: 0.12 });
  for (const [a, b, c, d, y] of [[394.6, 401.2, 1386.4, 1390.6, 3.8], [391.6, 402.2, 1395, 1401.4, 4.6], [400.2, 409.6, 1403.8, 1408.6, 3.6]]) {   // shade sails
    const yb = g(a, c), q = [[a, yb + y + 0.7, c], [b, yb + y - 0.3, c], [b, yb + y + 0.5, d], [a, yb + y - 0.4, d]]; style(M.PLAIN, '#EDEEEE'); quad(q, [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]); quad(q.map((v) => [v[0], v[1] - 0.04, v[2]]), [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]); style(M.PLAIN, '#C9CCCE'); for (const v of q) tube([v[0], yb - 0.5, v[2]], v, 0.09, 0.07, 5);
  }
  for (const [x, z, h, hex] of [[331, 1395, 3.4, '#2F7F55'], [336.4, 1402, 3, '#2F7F55'], [329.4, 1401.5, 2.2, '#3C9668'], [336.6, 1395, 2, '#3C9668'], [388.6, 1393.4, 1.5, '#4E8C5C'], [398, 1404.6, 1.8, '#C9744F'], [406, 1394.5, 1.6, '#4E8C5C']]) {   // play towers: a deck, four posts, a little roof and a slide
    const y = g(x, z) + 0.1; style(M.PLAIN, hex); for (const [a, b] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]) beam([x + a, y, z + b], [x + a, y + h + 1, z + b], 0.12); block(x - 0.9, x + 0.9, z - 0.9, z + 0.9, y + h * 0.45, y + h * 0.45 + 0.12); S.pyramid(rect(x - 1.1, x + 1.1, z - 1.1, z + 1.1), y + h + 0.9, y + h + 1.7);
    quad([[x + 0.9, y + h * 0.5, z - 0.35], [x + 0.9, y + h * 0.5, z + 0.35], [x + 0.9 + h, y + 0.2, z + 0.35], [x + 0.9 + h, y + 0.2, z - 0.35]], [0.5, 0.87, 0], [[0, 0], [1, 0], [1, 2], [0, 2]]); solid(rect(x - 0.9, x + 0.9, z - 0.9, z + 0.9), y + h + 1, y - 1, { walkable: false });
  }
  { const x = 429, z = 1398.6, y = 18.62; G.lay(circle(x, z, 7.6, 24), M.STONE, '#C9C6BD', { y, up: 0.1, seed: 1.2 }); G.lay(circle(x + 1, z - 0.4, 4.4, 20), M.STONE, '#E2DFD8', { y: y + 0.04, up: 0.14, seed: 0 });
    for (const [a, h, r] of [[0.2, 3.6, 1.5], [1.5, 3, 1.8], [2.7, 2.5, 2.1], [4.2, 2, 2.3]]) { style(M.BRONZE, '#B9BDC0', 0); const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 4; i++) { const t = i / 4, q = (i + 1) / 4, p = (u, w) => place([0, 0], x + c * r + Math.cos(a + 1.57) * (w - 0.6 + u * 0.5), z + s * r + Math.sin(a + 1.57) * (w - 0.6 + u * 0.5), 0); const A = p(t, 0), B = p(t, 1.2 - t * 0.9), D2 = p(q, 1.2 - q * 0.9), E = p(q, 0), yy = y + 0.05; for (const sg of [1, -1]) quad([[A[0], yy + t * h, A[1]], [B[0], yy + t * h, B[1]], [D2[0], yy + q * h, D2[1]], [E[0], yy + q * h, E[1]]], [c * sg, 0, s * sg], [[0, t], [1, t], [1, q], [0, q]]); } ctx.collide.addCircle(x + c * r, z + s * r, 0.5, { top: y + 2.5, bottom: y - 1, walkable: false, id: `${KEY}:fin` }, 6); } }
  G.lay([447, 1388, 460.2, 1390.1, 460.2, 1398.2, 462.1, 1400.1, 470.3, 1400.3, 470.2, 1404, 458, 1404, 452, 1403.4], M.STONE, '#A9A79F', { up: 0.08, seed: 1.6 });
  G.lay(WATER.unity, M.CREEK, '#3C4650', { y: 16.12, up: 0.05 });
  style(M.GRANITE, GREY, 0); for (let i = 0; i < 5; i++) { const a = [454 - i * 0.55, 1405.2 + i * 0.5], y = 16.75 + i * 0.22; const r = place(rect(-2.3, 2.3, -0.4, 0.4), a[0], a[1], -0.84); box(r, 15, y); solid(r, y, 14); }
  { // Androgyne Planet: a split column of brushed steel, 7.9 m, with two slatted wings, by a wall of stacked stone
    const x = 464.7, z = 1395.9, y = 16, P = [[0.42, 0], [0.5, 2.2], [0.72, 4.6], [0.9, 6.2], [0.78, 7]];
    for (const s of [1, -1]) { style(M.BRONZE, '#A9AFB2', 0); for (let i = 0; i < 4; i++) { const A = P[i], B = P[i + 1]; quad([[x - A[0], y + A[1], z + s * 0.2], [x + A[0], y + A[1], z + s * 0.2], [x + B[0], y + B[1], z + s * 0.2], [x - B[0], y + B[1], z + s * 0.2]], [0, 0, s], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
      for (const t of [1, -1]) quad([[x, y + 6.6, z + s * 0.2], [x + t * 0.78, y + 7, z + s * 0.2], [x + t * 0.62, y + 7.9, z + s * 0.2], [x + t * 0.55, y + 7.6, z + s * 0.2]], [0, 0, s], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      for (let i = 0; i < 4; i++) { const A = P[i], B = P[i + 1]; quad([[x + s * A[0], y + A[1], z - 0.2], [x + s * A[0], y + A[1], z + 0.2], [x + s * B[0], y + B[1], z + 0.2], [x + s * B[0], y + B[1], z - 0.2]], [s, 0, 0], [[0, 0], [0.4, 0], [0.4, 1], [0, 1]]); }
      style(M.PLAIN, '#26292B'); for (const h of [5.5, 5.9, 6.3]) block(x - 0.35, x + 0.35, z + s * 0.2 - 0.02, z + s * 0.2 + 0.02, y + h, y + h + 0.1);
      style(M.SEAM, '#7A4A30'); for (let i = 0; i < 9; i++) { const h = 3 + i * 0.26, r = 0.75 + i * 0.07; beam([x + s * 0.5, y + h, z - 0.1], [x + s * (0.55 + r), y + h + 0.1, z + 0.45], 0.16); } }
    ctx.collide.addCircle(x, z, 0.8, { top: y + 7.5, bottom: y - 2, walkable: false, id: `${KEY}:androgyne` }, 8);
    style(M.GRANITE, '#6A6863', 0.35); box(place(rect(-3.4, 3.4, -0.5, 0.5), 468.2, 1391.6, 0.75), 14.8, 17.3); solid(place(rect(-3.4, 3.4, -0.5, 0.5), 468.2, 1391.6, 0.75), 17.3, 14); }
  // low granite wall with a channel along the west half of Baker Street
  style(M.GRANITE, '#C9C2AE', 1.5); for (let x = 254; x < 318; x += 8) { const y = g(x + 4, 1381.6); block(x, x + 8, 1380.9, 1382.3, y - 1, y + 0.5); }
  await rest();

  // ============================================================ amphitheatre
  { const y0 = 31.55;
    G.lay(rect(354, 370.2, 1761.5, 1779), M.TURF, '#5E8A3C', { y: y0, up: 0.04 });
    G.lay(rect(353.9, 371.8, 1747.8, 1761.5), M.STONE, '#B5B3AC', { y: 31.8, up: 0.08, seed: 2 }); solid(rect(354.4, 371.2, 1751, 1761.4), 32.3, 30); style(M.PLAIN, '#8F8E88'); block(354.4, 371.2, 1751, 1761.4, 31, 32.3);
    for (let i = 0; i < 4; i++) {   // terraces: a granite edge to sit on, grass behind it
      const o = i * 2.1, y = y0 + 0.42 * (i + 1), w0 = 354 - o, e0 = 370.2 + o, s0 = 1779 + o * 0.95;
      for (const r of [rect(w0 - 2.1, w0, 1762, s0 + 2), rect(e0, e0 + 2.1, 1762, s0 + 2), rect(w0, e0, s0, s0 + 2)]) {
        style(M.TURF, '#5E8A3C'); cap(r, y - 0.02); solid(r, y, 29);
      }
      style(M.GRANITE, LIGHT, 2);
      for (const r of [rect(w0 - 0.55, w0, 1762, s0 + 0.55), rect(e0, e0 + 0.55, 1762, s0 + 0.55), rect(w0, e0, s0, s0 + 0.55)]) box(r, 30.5, y);
    }
    const sail = (x0, x1, z0, z1, h, fall) => {   // a tilted white panel on slanted posts; h[4]: heights of its corners
      const y = g((x0 + x1) / 2, (z0 + z1) / 2), q = [[x0, y + h[0], z0], [x1, y + h[1], z0], [x1, y + h[2], z1], [x0, y + h[3], z1]], uv = [[0, 0], [x1 - x0, 0], [x1 - x0, z1 - z0], [0, z1 - z0]], n = [(h[0] - h[1]) / (x1 - x0), 1, (h[0] - h[3]) / (z1 - z0)];
      style(M.PLAIN, '#DADBD9'); quad(q, n, uv); for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; quad([[a[0], a[1] - 0.35, a[2]], [b[0], b[1] - 0.35, b[2]], b, a], [b[2] - a[2], 0, a[0] - b[0]], uv); }
      style(M.SEAM, '#8F9092'); quad(q.map((v) => [v[0], v[1] - 0.35, v[2]]), n.map((v) => -v), uv);
      style(M.PLAIN, '#ECECEA'); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      for (const v of q) { const fx = v[0] + (cx - v[0]) * fall, fz = v[2] + (cz - v[2]) * fall, yb = g(fx, fz); tube([fx, yb - 0.3, fz], [v[0] + (cx - v[0]) * 0.1, v[1] - 0.3, v[2] + (cz - v[2]) * 0.1], 0.16, 0.12, 6); ctx.collide.addCircle(fx, fz, 0.25, { top: yb + 5, bottom: yb - 1, walkable: false, id: `${KEY}:post` }, 6); }
    };
    sail(354.6, 369.6, 1750, 1761, [5.6, 5.6, 8, 8], 0.12); sail(355, 369.4, 1780, 1790, [6, 6.6, 5, 4.6], 0.2);
    for (const [a, b, c, d] of [[342, 349.2, 1758, 1766], [342, 349.2, 1771.5, 1779.5]]) sail(a, b, c, d, [4.2, 5.4, 5.4, 4.2], 0.25);
    for (const [a, b, c, d] of [[375, 382.2, 1758, 1766], [375, 382.2, 1771.5, 1779.5]]) sail(a, b, c, d, [5.4, 4.2, 4.2, 5.4], 0.25);
  }
  await rest();

  // ============================================================ visitor centre and the two garden pavilions
  for (const [r, long] of [[[416.5, 1450, 426.2, 1450, 426.2, 1472.9, 416.5, 1472.9], 1], [[385.3, 1433.5, 408.9, 1433.5, 408.9, 1442, 385.3, 1442], 0]]) {
    const st = ctx.terrain.ringStats(new Float32Array(r)), y = st.max, [x0, z0, x1] = r, z1 = r[5];
    G.lay(r, M.CONCRETE, CONC, { y: y + 0.02, up: 0.1 });
    style(M.GRANITE, LIGHT, 1.5); walls(r, st.min - 0.5, y + 0.03);
    const e = [x0 - 0.8, z0 - 0.8, x1 + 0.8, z0 - 0.8, x1 + 0.8, z1 + 0.8, x0 - 0.8, z1 + 0.8], m = 4.6, t = long ? [(x0 + x1) / 2 - 0.1, z0 + m, (x0 + x1) / 2 + 0.1, z0 + m, (x0 + x1) / 2 + 0.1, z1 - m, (x0 + x1) / 2 - 0.1, z1 - m] : [x0 + m, (z0 + z1) / 2 - 0.1, x1 - m, (z0 + z1) / 2 - 0.1, x1 - m, (z0 + z1) / 2 + 0.1, x0 + m, (z0 + z1) / 2 + 0.1];
    style(M.SEAM, '#86B9A2'); loft(e, y + 3.05, t, y + 5.1); cap(t, y + 5.1); style(M.PLAIN, '#3E7A66'); walls(e, y + 2.75, y + 3.05); style(M.SEAM, '#B9AE98'); cap(e, y + 2.85, false);
    for (let i = 0; i <= 6; i++) for (const s of [0, 1]) { const x = long ? (s ? x1 - 0.2 : x0 + 0.2) : x0 + 0.2 + ((x1 - x0 - 0.4) * i) / 6, z = long ? z0 + 0.2 + ((z1 - z0 - 0.4) * i) / 6 : (s ? z1 - 0.2 : z0 + 0.2); style(M.PLAIN, '#1F4A40'); beam([x, y, z], [x, y + 2.9, z], 0.16); ctx.collide.addCircle(x, z, 0.15, { top: y + 2.9, bottom: y - 1, walkable: false, id: `${KEY}:post` }, 4); }
    for (const t2 of [0.3, 0.7]) { style(M.PLAIN, '#6B5138'); const x = long ? (x0 + x1) / 2 : x0 + (x1 - x0) * t2, z = long ? z0 + (z1 - z0) * t2 : (z0 + z1) / 2; block(x - 1, x + 1, z - 0.4, z + 0.4, y + 0.68, y + 0.76); block(x - 1, x + 1, z - 0.95, z - 0.65, y + 0.4, y + 0.46); block(x - 1, x + 1, z + 0.65, z + 0.95, y + 0.4, y + 0.46); beam([x, y, z], [x, y + 0.7, z], 0.2); }
  }
  visitorCentre(ctx, S, G);
  await rest();

  // ============================================================ teal lamp poles, fence, piers, benches' neighbours
  const lamps = [];
  for (let z = 1400; z < 1605; z += 29) lamps.push([352.6, z], [409.5, z]);
  for (let x = 262; x < 345; x += 28) lamps.push([x, 1448.6]);
  for (let x = 367; x < 408; x += 22) lamps.push([x, 1448.4], [x, 1512.8], [x, 1570.2]);
  lamps.push([330, 1553], [326, 1602], [302, 1590], [300, 1645.2], [322, 1645.2], [330, 1684], [312, 1703], [305, 1742], [320, 1742], [400, 1742.4], [425, 1742.4], [383.8, 1755], [383.8, 1775], [340.6, 1755], [340.6, 1786], [365.4, 1805], [464.5, 1430], [458, 1462.4], [464.6, 1494], [464.6, 1526], [464.6, 1558], [464.6, 1592], [424, 1406], [380, 1412], [320.5, 1409], [428, 1440], [431, 1521], [272, 1426]);
  for (const [i, [x, z]] of lamps.entries()) {
    const y = g(x, z), a = i * 1.57; style(M.PLAIN, TEAL); tube([x, y - 0.2, z], [x, y + 8.4, z], 0.09, 0.06, 5); block(x - 0.16, x + 0.16, z - 0.16, z + 0.16, y - 0.2, y + 0.5);
    for (const s of [1, -1]) { const hx = x + Math.cos(a) * 0.45 * s, hz = z + Math.sin(a) * 0.45 * s; const r = rect(hx - 0.28, hx + 0.28, hz - 0.28, hz + 0.28); style(M.PLAIN, TEAL); cap(r, y + 8.55); style(M.LAMP, '#E9E2CF', 2.2); walls(r, y + 8.35, y + 8.55); cap(r, y + 8.35, false); }
    ctx.collide.addCircle(x, z, 0.14, { top: y + 8.5, bottom: y - 1, walkable: false, id: `${KEY}:lamp${100 + i}` }, 4);
  }
  await rest();
  let far = 0, was = false;
  for (const f of FENCES) for (let i = 0; i + 3 < f.length; i += 2) {
    const [ax, az, bx, bz] = f.slice(i, i + 4), L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 4)), p = (t) => [ax + (bx - ax) * t, az + (bz - az) * t];
    for (let j = 0; j < n; j++) {
      const a = p(j / n), b = p((j + 1) / n), m = p((j + 0.5) / n);
      let gate = false; for (let q = 0; q < GATES.length; q += 2) gate ||= Math.hypot(GATES[q] - m[0], GATES[q + 1] - m[1]) < 3;
      far += L / n;
      if (gate !== was || (far > 13 && !gate)) { const [x, z] = a, y = g(x, z); style(M.GRANITE, '#8F8F8C', 0.45); block(x - 0.42, x + 0.42, z - 0.42, z + 0.42, y - 0.6, y + 1.6); style(M.GRANITE, LIGHT, 0); block(x - 0.5, x + 0.5, z - 0.5, z + 0.5, y + 1.6, y + 1.75); solid(rect(x - 0.42, x + 0.42, z - 0.42, z + 0.42), y + 1.75, y - 1, { walkable: false }); far = 0; }
      was = gate;
      if (gate) continue;
      F.strip(a[0], a[1], b[0], b[1], g(a[0], a[1]), g(b[0], b[1]), 1.2, M.BARS, '#1A1C1C');
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = ((b[1] - a[1]) / l) * 0.04, nz = ((a[0] - b[0]) / l) * 0.04;
      solid([a[0] + nx, a[1] + nz, b[0] + nx, b[1] + nz, b[0] - nx, b[1] - nz, a[0] - nx, a[1] - nz], g(m[0], m[1]) + 1.2, g(m[0], m[1]) - 1, { walkable: false });
    }
    await rest();
  }

  // ============================================================ trees
  // The 48 in the plaza's grates and the ones the lidar list lacks; all others are measured ones, kept off these places.
  (ctx.anchors.regionTrees ||= []).push(...trees, ...TREES, 406.5, 1387.5, 0, 0.5);
  for (const r of [rect(363, 461, 1605, 1722), ...Object.values(WATER), ...QUILTS.map((q) => place(rect(-8.5, 8.5, -8.5, 8.5), q[1], q[2], R45)), rect(346.7, 351.7, 1384, 1634), rect(410.4, 415.2, 1384, 1604), rect(349, 449, 1507.6, 1512), rect(260, 449, 1443.2, 1447.6), rect(349, 449, 1571.2, 1576),
    rect(274, 338, 1646, 1651), [349.4, 1636.6, 362.6, 1649.9, 348.9, 1662.6, 335.8, 1649.4], rect(341, 384, 1747, 1790), circle(429, 1398.6, 8, 12), circle(334.4, 1399.2, 12, 12), [385.7, 1410.9, 386.1, 1384.8, 411.8, 1385.2, 411.5, 1411.1], rect(290, 436, 1743, 1748), rect(385, 389.4, 1722, 1795), [342, 1660, 349, 1664, 292, 1723, 287, 1718]]) ctx.treeless.push(new Float32Array(r));

  // ============================================================ put together
  const group = new THREE.Group(); group.name = `landmark:${KEY}`;
  wheelBase(ctx, S, G);
  await rest();
  const around = await edges(ctx, S);
  await rest();
  const ground = G.mesh(mat, 'ground');
  await rest();
  const fence = F.mesh(fenceMaterial(ctx), 'fence'), solidMesh = S.mesh(`${KEY}:things`);
  solidMesh.material = mat;
  ctx.castShadow(solidMesh);
  await rest();
  const jets = fountain(ctx), sky = wheel(ctx);
  group.add(ground, solidMesh, fence, jets.mesh, ...sky.meshes);
  group.add(...around);
  live = { jets, sky };
  ctx.interact?.add({ id: `${KEY}:show`, pos: new THREE.Vector3(411.5, FLOOR, 1664), r: 17, label: 'Start the fountain show', when: () => ctx.avatar.mode === 'walk' && jets.uShow.value < 0 && !ctx.activity, use: () => { jets.start(); ctx.ui.toast('Fountain of Rings', 1800); } });
  return group;
}

let live = null, hour = null;
export function update(dt, ctx) {
  if (!live) return;
  const h = ctx.clock.hour, p = ctx.camera.position;
  if (hour !== null && due(hour, h)) live.jets.start();
  hour = h;
  live.jets.update(dt, Math.hypot(p.x - 411.6, p.z - 1673.6));
  live.sky.update(dt, ctx);
}

// A figure about 1.85 m tall times s, standing at (x, y, z), facing compass heading h.
function man(S, x, y, z, s, h, how) {
  const c = Math.cos(h), n = Math.sin(h), at = (r, u, f) => [x + (c * r + n * f) * s, y + u * s, z + (n * r - c * f) * s];
  const pose = { stand: [[-0.1, 0, 0.05], [0.11, 0, -0.04], [-0.3, 0.85, 0.12], [0.34, 1.02, 0.22]], run: [[-0.1, 0.12, -0.5], [0.1, 0, 0.34], [-0.34, 1.02, 0.34], [0.32, 1, -0.32]], climb: [[-0.1, 0, -0.18], [0.12, 0.3, 0.32], [-0.3, 0.95, -0.14], [0.36, 1.15, 0.26]] }[how];
  const lean = how === 'stand' ? 0 : 0.1, tube = (a, b, r0, r1) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), e = b.map((v, i) => (v - a[i]) / l * 0.05 * s); S.tube(a.map((v, i) => v - e[i]), b.map((v, i) => v + e[i]), r0 * s, r1 * s, 5); };   // limbs run 5 cm into each other
  { const q = at(0, 0.93, 0), t = at(0, 1.48, lean); S.ball(q[0], q[1], q[2], 0.205 * s, 0.14 * s, 7); S.ball(t[0], t[1], t[2], 0.23 * s, 0.13 * s, 7); }
  for (const [i, f] of pose.slice(0, 2).entries()) { const r = i ? 0.11 : -0.11, k = [f[0], (0.95 + f[1]) / 2, f[2] * 0.4 + 0.12]; tube(at(...f), at(...k), 0.075, 0.095); tube(at(...k), at(r * 0.9, 0.95, 0), 0.095, 0.12); S.beam(at(f[0], f[1] + 0.04, f[2] - 0.08), at(f[0], f[1] + 0.04, f[2] + 0.2), 0.1 * s); }
  S.tube(at(0, 0.88, 0), at(0, 1.2, lean * 0.6), 0.2 * s, 0.19 * s, 7); S.tube(at(0, 1.2, lean * 0.6), at(0, 1.5, lean), 0.19 * s, 0.22 * s, 7); S.tube(at(0, 1.5, lean), at(0, 1.6, lean), 0.22 * s, 0.07 * s, 7);
  for (const [i, f] of pose.slice(2).entries()) { const r = i ? 1 : -1, e = [r * 0.34, 1.2, lean * 0.5]; tube(at(r * 0.17, 1.48, lean), at(...e), 0.075, 0.06); tube(at(...e), at(...f), 0.06, 0.045); }
  const q = at(0, 1.73, lean + 0.02); S.ball(q[0], q[1], q[2], 0.1 * s, 0.135 * s, 7);
}

// The former Googie burger bar: folded white roof plates with one long point, a grey seamed pyramid, pale blue walls, a
// painted north-west wall. Closed for restoration since 2025: the doors are shut.
function visitorCentre(ctx, S, G) {
  const { style, quad, cap, walls, beam, solid } = S, Y = 29.62, cx = 352.6, cz = 1697.2, h = R45;
  const at = (u, v) => [cx + (u - v) * Math.SQRT1_2, cz + (u + v) * Math.SQRT1_2];   // u to the south-east, v to the south-west
  const sq = (a) => ccw([...at(-a, -a), ...at(a, -a), ...at(a, a), ...at(-a, a)]), p3 = (u, v, y) => { const q = at(u, v); return [q[0], Y + y, q[1]]; };
  G.lay(sq(10), M.STONE, '#AFACA4', { y: Y - 0.06, up: 0.08, seed: 1.5 });
  const W = 6.6, uv = (w, t) => [[0, 0], [w, 0], [w, t], [0, t]];
  const wall = (a, b, n, t, kind, hex, seed = 0, y0 = -0.6) => { style(kind, hex, seed); const A = p3(...a, y0), B = p3(...b, y0); quad([A, B, [B[0], Y + t, B[2]], [A[0], Y + t, A[2]]], n, uv(Math.hypot(B[0] - A[0], B[2] - A[2]), t - y0)); };
  const c = Math.SQRT1_2, NE = [c, 0, -c], SE = [c, 0, c], SW = [-c, 0, c], NW = [-c, 0, -c];   // v- is north-east, u- north-west
  wall([-W, -W], [-W, W], NW, 3.2, M.MURAL, '#8FC7D6'); wall([-W, W], [W, W], SW, 3.2, M.BRICK, '#A4B7BE'); wall([W, W], [W, -W], SE, 3.2, M.GLASS, '#22303A', 1.6); wall([W, -W], [-W, -W], NE, 3.2, M.GLASS, '#22303A', 1.6);
  for (const t of [-1, 1]) wall([t * 1 + 0.85, -W - 0.05], [t * 1 - 0.85, -W - 0.05], NE, 2.3, M.GLASS, '#3A4A52', 1.7);   // double door
  style(M.PLAIN, '#D8DADB'); for (const u of [-1.9, 0, 1.9]) beam(p3(u, -W - 0.06, 0), p3(u, -W - 0.06, 2.35), 0.1); beam(p3(-1.9, -W - 0.06, 2.35), p3(1.9, -W - 0.06, 2.35), 0.1); for (const u of [-0.25, 0.25]) beam(p3(u, -W - 0.14, 0.95), p3(u, -W - 0.14, 1.3), 0.05);
  solid(sq(W), Y + 4, Y - 2, { walkable: false });
  // folded roof: corners low, the middle of each side lifted into a point; the north-east one runs out 4 m further
  const E = [[-7.6, -7.6, 3.1], [0, -12.4, 4.6], [7.6, -7.6, 3.1], [9.6, 0, 4.2], [7.6, 7.6, 3.1], [0, 8.8, 3.9], [-7.6, 7.6, 3.1], [-9.4, 0, 4.2]], I = [[-4.4, -4.4, 4.3], [0, -4.9, 4.8], [4.4, -4.4, 4.3], [4.9, 0, 4.8], [4.4, 4.4, 4.3], [0, 4.9, 4.8], [-4.4, 4.4, 4.3], [-4.9, 0, 4.8]];
  for (let i = 0; i < 8; i++) {
    const a = E[i], b = E[(i + 1) % 8], d = I[(i + 1) % 8], e = I[i], mid = at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), n = [(mid[0] - cx) * 0.06, 1, (mid[1] - cz) * 0.06], out = [mid[0] - cx, 0, mid[1] - cz];
    style(M.PLAIN, '#E2E0E0'); quad([p3(...a), p3(...b), p3(...d), p3(...e)], n, uv(7, 4)); quad([p3(a[0], a[1], a[2] - 0.5), p3(b[0], b[1], b[2] - 0.5), p3(...b), p3(...a)], out, uv(7, 0.5));
    style(M.PLAIN, i === 7 || i === 0 ? '#A03A55' : '#C9C7C4'); quad([p3(a[0], a[1], a[2] - 0.5), p3(b[0], b[1], b[2] - 0.5), p3(d[0], d[1], 3.1), p3(e[0], e[1], 3.1)], [-n[0], -1, -n[2]], uv(7, 4));
  }
  style(M.SEAM, '#75757A'); const base = sq(5.2), top = sq(0.9); S.loft(base, Y + 4.2, top, Y + 8.2); style(M.PLAIN, '#5B5B60'); walls(top, Y + 8.2, Y + 8.7); cap(top, Y + 8.6);
  style(M.PLAIN, '#3A3D40'); beam(p3(0.4, 0.2, 8.6), p3(0.4, 0.2, 12), 0.06); beam(p3(-0.5, 0, 8.6), p3(-0.5, 0, 10.6), 0.05);
  S.sign(8, '#F2F2F0', 0.8, p3(6.2, -W - 0.08, 2.5), -c, -c, 4.1, 0.45);
  const q = p3(-W - 0.04, -5.6, 0.02); style(M.PLAIN, '#4B2E83'); walls(place(rect(-0.12, 0.12, -0.03, 0.03), q[0], q[2], -h), Y, Y + 0.28);   // the tiny door
}
