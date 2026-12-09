// West Midtown rail corridor on West Marietta Street: King Plow Arts Center, Terminal West, Westside Paper and the
// Norfolk Southern main tracks beside them. Contracts: AGENTS.md. Sources (viewed): Esri and Bing aerials over the
// OSM outlines, the Wikimedia "King Plow Company ATL" photo, theatlanta100.com King Plow photo, Perkins&Will
// Westside Paper photos, Urbanize Atlanta drone photo (Sept 2022).
// - King Plow (1902 plow works, arts center since 1990): one big flat-roofed red-brick mass between the street and the
//   tracks, not a row of separate bars. Front hall along the street with tall green steel sash windows; its south-east
//   end is the taller block with the painted "KING PLOW CO." band and a stepped end parapet; a planted strip (the old
//   rail spur) splits it from the rear wing by the tracks; the gray-roofed south-east cluster holds Terminal West
//   with its roof deck facing the tracks. The north-west section has a raised roof monitor.
// - Westside Paper (1950s Atlanta Paper Co. warehouse, reused 2022): three one-storey brick blocks split by open cuts,
//   a three-storey charcoal-brick office set onto the middle block, a raised steel-and-glass hall on the north block,
//   and the courtyard with the pavilion, bleachers and a lawn sloping up to the street.
// - Tracks: NS Atlanta South District main tracks 1-3 (OSM ways), ballast with painted ties and steel rails.
// One merged lit mesh (shader-painted brick, sash and windows) + one cut-out sign mesh.

const rect = (x0, x1, z0, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];
// Signed area > 0 is an outer ring (outward normal of edge a->b is (dz, -dx)).
function ccw(r) {
  let a = 0;
  for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; a += r[i] * r[j + 1] - r[j] * r[i + 1]; }
  if (a > 0) return r;
  const o = [];
  for (let i = r.length - 2; i >= 0; i -= 2) o.push(r[i], r[i + 1]);
  return o;
}
function inRing(r, x, z) {
  let c = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const xi = r[i], zi = r[i + 1], xj = r[j], zj = r[j + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// King Plow street frame: s along West Marietta Street (south-east), t from the street face toward the tracks.
const KP0 = [-1858.4, -934.4], KD = [0.55255, 0.83346], KN = [0.83346, -0.55255];
const kp = (s, t) => [KP0[0] + s * KD[0] + t * KN[0], KP0[1] + s * KD[1] + t * KN[1]];
const kpr = (pts) => ccw(pts.flatMap(([s, t]) => kp(s, t)));
// Westside Paper frame: u along the blocks' long south edge (east), v across (south).
const WP0 = [-2036.1, -886.9], WU = [0.9863, -0.1650], WV = [0.1650, 0.9863];
const wp = (u, v) => [WP0[0] + u * WU[0] + v * WV[0], WP0[1] + u * WU[1] + v * WV[1]];
const wpr = (pts) => ccw(pts.flatMap(([u, v]) => wp(u, v)));

// ---- King Plow blocks (s, t), cut from the OSM outline w269748267 along the roof joints seen in the aerials
const KP = {
  nw: kpr([[0, 0], [42, 0], [42, 44.2], [28.3, 44.5], [0.1, 41.9]]),
  hall: kpr([[42, 0], [115, 0], [115, 26.4], [97, 30.5], [54.1, 44], [42, 44.2]]),
  sign: kpr([[115, 0], [160, 0], [160, 17.5], [151.2, 18.4], [115, 26.4]]),
  // set back from the street beside the painted end wall: photos show a concrete drive climbing past the corner
  se: kpr([[172, 0], [205, 0], [203.5, 24], [197.4, 41.4], [168, 34.0], [159.6, 31.9], [145.1, 29.7], [151.2, 18.4], [160, 17.5], [160, 14], [172, 14]]),
  rear: kpr([[87.4, 40.2], [84.9, 54.4], [140.7, 65.5], [168, 69], [168, 34.0], [159.6, 31.9], [145.1, 29.7]]),
  east: kpr([[168, 34.0], [197.4, 41.4], [230, 45.8], [230, 70.9], [208.9, 68.1], [208.1, 73.9], [168, 69]]),
  tw: kpr([[230, 45.8], [278.5, 52.3], [275, 82.9], [251.3, 80.8], [237.7, 79.1], [238.7, 72], [230, 70.9]]),
  shed: ccw([-1723.2, -770.3, -1710.5, -751.5, -1721.5, -744.1, -1726.4, -751.4, -1727.2, -750.9, -1729.9, -754.9, -1728.7, -755.6, -1733.8, -763.2]),
  hut: ccw([-1699.2, -742.8, -1696.4, -745.4, -1693.8, -742.5, -1696.6, -740]),
};
// ---- Westside Paper blocks (OSM w269748193, w1498997051, w1498997050)
const WPB = {
  south: ccw([-2036.1, -886.9, -1960.2, -899.6, -1952.3, -853.1, -1964.8, -851, -1963.5, -843.3, -1945.5, -846.3, -1937.6, -800, -2018.9, -786.3]),
  office: ccw([-2036.8, -894.7, -1961.9, -907.1, -1967.7, -941.6, -2042.6, -929.2]),
  mid: ccw([-2042.6, -929.2, -1967.7, -941.6, -1974.1, -979.9, -2049, -967.5]),
  hall: ccw([-2068.6, -1054.5, -2042.0, -1059.1, -2028.3, -979.3, -2054.9, -974.8]),
  ell: ccw([-2042.0, -1059.1, -2010.9, -1064.4, -2007.2, -1042.8, -2022.4, -1040.3, -2014.5, -994.7, -1979.6, -1000.6, -1980, -1003, -1965.3, -1005.5, -1962.7, -990.5, -2028.3, -979.3]),
};
const COURT = wpr([[39, -149], [92, -149], [92, -104], [39, -104]]);
const LAWN = [[84, -150], [101, -150], [101, -103], [84, -103]];
// NS Atlanta South District main tracks 1-3 (OSM w484036316, w471970102, w886365915), x -2100 .. -1600.
const TRACKS = [
  [-2064.2, -1186, -2043.3, -1177.9, -2003.8, -1160.2, -1981.6, -1148.4, -1965.5, -1138.1, -1961, -1135.2, -1937, -1116.8, -1912.2, -1093.1, -1879.6, -1057.3, -1756.7, -919.6, -1712.3, -869.6, -1688.3, -842.6, -1658.8, -805.2, -1602, -740.5],
  [-2096.9, -1191.9, -2071.5, -1183.8, -2055.7, -1177.9, -2034.9, -1169.7, -2016.8, -1160.6, -1995.8, -1148.9, -1970.1, -1132.2, -1959.3, -1125.1, -1941.5, -1112, -1915.1, -1090.3, -1882.6, -1054.6, -1823, -987.7, -1793.5, -954.7, -1759.8, -916.9, -1715.5, -867, -1691.5, -840, -1661.9, -802.6, -1602, -733.6],
  [-2092.6, -1186.5, -2073.5, -1179.7, -2057.1, -1173.7, -2036.9, -1165.2, -2019.1, -1157.3, -1997.7, -1145.7, -1971.6, -1128.6, -1960.7, -1121.5, -1943.4, -1108.5, -1918.2, -1087.3, -1885.9, -1051.7, -1763.1, -914, -1738, -885.8, -1718.9, -864.4, -1694.8, -837.2, -1665.3, -799.8, -1602, -727],
];

export const meta = {
  key: 'wm_king_plow',
  name: 'King Plow Arts Center',
  osmIds: ['w269748267', 'w269748284', 'w269748239', 'w269748193', 'w1498997050', 'w1498997051'],
  anchor: [-1850, -900],
  keepNames: true,
  facts: [
    'King Plow Co. made plows here from 1902 to 1986',
    'Arts center since 1990; Terminal West plays at the east end',
    'Westside Paper (2022) reuses a 1950s paper warehouse',
    'Norfolk Southern main line runs past the old loading docks',
  ],
  names: [
    { name: 'Terminal West', sub: 'Music venue at King Plow', ring: KP.tw },
    { name: 'Westside Paper', sub: 'Offices, food and shops, 2022', ring: WPB.office },
  ],
};

// Surface kinds painted by the shader.
const PLAIN = 0, KPB = 1, BAND = 2, GLASS = 3, OFFICE = 4, ROOF = 5, METAL = 6, GREEN = 7, BALLAST = 8, LAMP = 9,
  WOOD = 10, CONC = 11, STEEL = 12, WPB_K = 13, RAIL = 14, ASPHALT = 15;
// West Marietta Street (OSM w1355459570, 4 lanes): not in world.json yet, so drawn here until the map data has it.
const WMS = 'w1355459570', WMS_T = [-18.0, -4.6];

export async function build(ctx) {
  const { THREE } = ctx;
  signs.length = 0;
  const P = [], N = [], C = [], A = [], I = [];
  let nv = 0, col = [1, 1, 1], kind = PLAIN, seed = 0, pad = 0;
  const style = (k, hex, s = 0) => { kind = k; seed = s; col = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16) / 255); };
  const vx = (x, y, z, nx, ny, nz, u, v) => { P.push(x, y, z); N.push(nx, ny, nz); C.push(...col); A.push(u, v, kind, seed); return nv++; };
  const vis = ctx.ground?.visibleAt ? (x, z) => ctx.ground.visibleAt(x, z) : ctx.heightAt;
  // vertical wall a -> b, outward normal (dz, -dx); v = height above the floor
  function wall(ax, az, bx, bz, y0, y1, u0 = 0) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 0.01 || y1 - y0 < 0.001) return u0 + len;
    const nx = dz / len, nz = -dx / len;
    const a = vx(ax, y0, az, nx, 0, nz, u0, y0 - pad), b = vx(bx, y0, bz, nx, 0, nz, u0 + len, y0 - pad);
    const c = vx(bx, y1, bz, nx, 0, nz, u0 + len, y1 - pad), d = vx(ax, y1, az, nx, 0, nz, u0, y1 - pad);
    I.push(a, c, b, a, d, c);
    return u0 + len;
  }
  // walls round a ring; each(i, ax, az, bx, bz) may restyle per edge and return false to skip the edge
  function walls(r, y0, y1, each = null, inward = false, u = 0) {
    const n = r.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1];
      if (each && each(i, ax, az, bx, bz) === false) { u += Math.hypot(bx - ax, bz - az); continue; }
      u = inward ? wall(bx, bz, ax, az, y0, y1, u) : wall(ax, az, bx, bz, y0, y1, u);
    }
  }
  function htri(a, b, c, up) {
    const ux = P[b * 3] - P[a * 3], uz = P[b * 3 + 2] - P[a * 3 + 2], wx = P[c * 3] - P[a * 3], wz = P[c * 3 + 2] - P[a * 3 + 2];
    if ((uz * wx - ux * wz > 0) === up) I.push(a, b, c); else I.push(a, c, b);
  }
  function cap(r, y, up = true) {
    const pts = [];
    for (let i = 0; i < r.length; i += 2) pts.push(new THREE.Vector2(r[i], r[i + 1]));
    const base = nv;
    for (const p of pts) vx(p.x, y, p.y, 0, up ? 1 : -1, 0, p.x, p.y);
    for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) htri(base + t[0], base + t[1], base + t[2], up);
  }
  const box = (r, y0, y1, bottom = false) => { walls(r, y0, y1); cap(r, y1); if (bottom) cap(r, y0, false); };
  // small oriented box centred at (x, z), half sizes hw (along heading h) / hd, from y0 to y1
  const obox = (x, z, hw, hd, h, y0, y1, bottom = false) => {
    const c = Math.cos(h), s = Math.sin(h), q = [];
    for (const [a, b] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]]) q.push(x + a * c - b * s, z + a * s + b * c);
    box(ccw(q), y0, y1, bottom);
  };
  // Floor at the lowest ground under the outline (terrain and the visible 20 m mesh); walls start 2 m below it.
  const seat = (r) => {
    let m = ctx.terrain.ringStats(new Float32Array(r)).min;
    for (let i = 0; i < r.length; i += 2) m = Math.min(m, vis(r[i], r[i + 1]));
    pad = m;
    return m - 2;
  };
  const Y = (h) => pad + h;
  // highest ground along a wall
  const bank = (ax, az, bx, bz) => { let m = -1e9; for (let f = 0; f <= 1.001; f += 0.125) m = Math.max(m, vis(ax + (bx - ax) * f, az + (bz - az) * f)); return m; };
  // A paved or planted surface that follows the ground: a grid over [a0, a1] x [b0, b1] of the frame f(a, b),
  // top = ground + lift(a, b), with skirts 0.4 m into the ground on all four sides so no edge ever floats.
  // Grid cells stay well under the 20 m terrain mesh spacing. Returns top(a, b).
  function slab(f, a0, a1, b0, b1, na, nb, lift) {
    const top = (a, b) => { const [x, z] = f(a, b); return vis(x, z) + lift(a, b); };
    const A = (i) => a0 + (a1 - a0) * i / na, B = (j) => b0 + (b1 - b0) * j / nb, ids = [];
    for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) { const [x, z] = f(A(i), B(j)); ids.push(vx(x, top(A(i), B(j)), z, 0, 1, 0, x, z)); }
    for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) {
      const p = j * (na + 1) + i;
      htri(ids[p], ids[p + 1], ids[p + na + 2], true); htri(ids[p], ids[p + na + 2], ids[p + na + 1], true);
    }
    const e = [];
    for (let i = 0; i < na; i++) e.push([A(i), b0]);
    for (let j = 0; j < nb; j++) e.push([a1, B(j)]);
    for (let i = na; i > 0; i--) e.push([A(i), b1]);
    for (let j = nb; j > 0; j--) e.push([a0, B(j)]);
    const w = e.map(([a, b]) => f(a, b));
    let area = 0;
    for (let k = 0; k < w.length; k++) { const q = w[(k + 1) % w.length]; area += w[k][0] * q[1] - q[0] * w[k][1]; }
    if (area < 0) { e.reverse(); w.reverse(); }
    for (let k = 0; k < e.length; k++) {
      const [ax, az] = w[k], [bx, bz] = w[(k + 1) % w.length], ta = top(...e[k]), tb = top(...e[(k + 1) % e.length]);
      wallQ(ax, az, bx, bz, vis(ax, az) - 0.4, ta, vis(bx, bz) - 0.4, tb);
    }
    return top;
  }
  // vertical quad a -> b (outward normal (dz, -dx)) with its own bottom and top at each end
  function wallQ(ax, az, bx, bz, ya0, ya1, yb0, yb1) {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
    if (l < 0.01) return;
    const nx = dz / l, nz = -dx / l;
    const a = vx(ax, ya0, az, nx, 0, nz, 0, 9), b = vx(bx, yb0, bz, nx, 0, nz, l, 9), c = vx(bx, yb1, bz, nx, 0, nz, l, 9), d = vx(ax, ya1, az, nx, 0, nz, 0, 9);
    I.push(a, c, b, a, d, c);
  }
  const C2 = ctx.collide;
  const poly = (r, top, bottom, id) => C2.addPolygon(new Float32Array(r), { top, bottom, id: `wm_king_plow:${id}` });
  const treeless = (r) => ctx.treeless && ctx.treeless.push(new Float32Array(r));
  // edge a->b shared with another block (a point just outside it lies in one of rings)
  const shared = (rings, ax, az, bx, bz) => {
    const l = Math.hypot(bx - ax, bz - az) || 1, ox = (bz - az) / l * 0.4, oz = -(bx - ax) / l * 0.4;
    return rings.some((q) => inRing(q, (ax + bx) / 2 + ox, (az + bz) / 2 + oz));
  };
  // A flat-roofed block: brick walls from 2 m below the floor, membrane roof, 0.5 m parapet (inner face too) on the
  // edges no neighbour covers. wallStyle(i, ax, az, bx, bz) styles each edge.
  // Each block sits on its own pad (lowest ground under it): the site climbs about 5 m from the north-west end of
  // King Plow to Terminal West and toward the tracks, so one pad for the whole complex would bury the east end.
  const pads = {};
  function block(r, h, wallStyle, roofHex, others, id, roofKind = ROOF) {
    seat(r); pads[id] = pad;
    const yb = pad - 2;
    walls(r, yb, Y(h + 0.5), (i, ax, az, bx, bz) => {
      if (shared(others, ax, az, bx, bz)) { style(PLAIN, '#5F392D'); wall(ax, az, bx, bz, yb, Y(h)); return false; }
      const res = wallStyle(i, ax, az, bx, bz);
      // where the ground banks up more than a metre against a wall (track side), raise the sash to just under the
      // eaves, or leave the wall blank if even that would be buried
      const rel = bank(ax, az, bx, bz) - pad;
      if (res !== false && (kind === KPB || kind === WPB_K) && seed > 0.5 && rel > 1.0) seed = h - 4.5 > rel + 0.3 ? h - 0.8 : 0;
      return res;
    });
    style(PLAIN, '#5F392D');
    walls(r, Y(h), Y(h + 0.5), (i, ax, az, bx, bz) => !shared(others, ax, az, bx, bz), true);
    style(roofKind, roofHex);
    cap(r, Y(h));
    poly(r, Y(h), yb, id);
  }

  // ================================================================ King Plow Arts Center
  const kpAll = Object.values(KP).slice(0, 7);
  const others = (r) => kpAll.filter((q) => q !== r);
  const brick = (head, hex = '#62352A') => () => { style(KPB, hex, head); };
  // north-west section: gray roof with a long glazed monitor
  block(KP.nw, 7.5, brick(5.2), '#8E8C86', others(KP.nw), 'kp-nw');
  {
    const m = kpr([[8, 17], [38, 17], [38, 25], [8, 25]]);
    style(GLASS, '#4C5A5E', 1); walls(m, Y(7.5), Y(9.0));
    style(METAL, '#7F8287'); walls(m, Y(9.0), Y(9.3)); cap(m, Y(9.3));
    poly(m, Y(9.3), Y(7.5), 'kp-monitor');
  }
  // front hall, lower, along the street
  block(KP.hall, 6.6, brick(4.8), '#D8D5CE', others(KP.hall), 'kp-hall');
  // the sign block: taller, painted band on the street face and on the south-east end wall
  {
    const r = KP.sign, h = 8.6;
    seat(r); pads['kp-sign'] = pad;
    const yb = pad - 2;
    signs.push(['kp', pad]);
    const isStreet = (ax, az, bx, bz) => { const a = kp(160, 0), b = kp(115, 0); return Math.hypot(ax - a[0], az - a[1]) + Math.hypot(bx - b[0], bz - b[1]) < 0.5 || Math.hypot(ax - b[0], az - b[1]) + Math.hypot(bx - a[0], bz - a[1]) < 0.5; };
    const isEnd = (ax, az, bx, bz) => { const a = kp(160, 0), b = kp(160, 17.5); return Math.hypot(ax - a[0], az - a[1]) + Math.hypot(bx - b[0], bz - b[1]) < 0.5 || Math.hypot(ax - b[0], az - b[1]) + Math.hypot(bx - a[0], bz - a[1]) < 0.5; };
    const oth = others(r);
    walls(r, yb, Y(h + 0.5), (i, ax, az, bx, bz) => {
      if (shared(oth, ax, az, bx, bz)) { style(KPB, '#62352A', 0); wall(ax, az, bx, bz, yb, Y(h)); return false; }
      const st = isStreet(ax, az, bx, bz), en = isEnd(ax, az, bx, bz);
      if (!st && !en) { style(KPB, '#62352A', 5.8); return true; }
      // both photos: the painted bands run from the window heads (street) or below them (end) up to the coping
      const b0 = st ? 5.75 : 5.1, b1 = h + 0.42;
      style(KPB, '#62352A', st ? 5.45 : 0); wall(ax, az, bx, bz, yb, Y(b0));
      const keep = pad; pad = Y(b0); style(BAND, '#93332A', b1 - b0); wall(ax, az, bx, bz, keep + b0, keep + b1); pad = keep;
      style(PLAIN, '#BDB6A8'); wall(ax, az, bx, bz, Y(b1), Y(h + 0.5));   // concrete coping
      return false;
    });
    style(PLAIN, '#5F392D'); walls(r, Y(h), Y(h + 0.5), (i, ax, az, bx, bz) => !shared(oth, ax, az, bx, bz), true);
    style(ROOF, '#D8D5CE'); cap(r, Y(h));
    poly(r, Y(h), yb, 'kp-sign');
    // stepped end parapet over the south-east wall (3 cm proud of it), sitting on the band's top edge
    style(KPB, '#62352A', 0);
    box(kpr([[159.7, 4.5], [160.03, 4.5], [160.03, 13], [159.7, 13]]), Y(h + 0.42), Y(10.1), true);
    box(kpr([[159.7, 6.6], [160.03, 6.6], [160.03, 10.9], [159.7, 10.9]]), Y(10.1), Y(10.9));
    style(PLAIN, '#BDB6A8');
    box(kpr([[159.6, 4.4], [160.1, 4.4], [160.1, 6.6], [159.6, 6.6]]), Y(10.1), Y(10.2));
    box(kpr([[159.6, 10.9], [160.1, 10.9], [160.1, 13.1], [159.6, 13.1]]), Y(10.1), Y(10.2));
    box(kpr([[159.6, 6.5], [160.1, 6.5], [160.1, 11.0], [159.6, 11.0]]), Y(10.9), Y(11.0));
    // red "887" placards on the parapet and at the end of the street band, a shade brighter than the band (the
    // white border and numbers are on the sign mesh)
    style(BAND, '#A0302A', 9);
    box(kpr([[160.03, 7.95], [160.06, 7.95], [160.06, 9.55], [160.03, 9.55]]), Y(9.2), Y(10.6));
    box(kpr([[151.6, -0.03], [153.2, -0.03], [153.2, 0], [151.6, 0]]), Y(7.3), Y(8.7));
  }
  block(KP.se, 6.0, brick(4.4), '#9A9891', others(KP.se), 'kp-se');
  // the concrete drive in the notch: a slab 8 cm over the ground, subdivided so the 20 m terrain mesh stays under it
  style(CONC, '#B3AEA4');
  slab(kp, 159.98, 172.02, -0.2, 14.02, 3, 3, () => 0.08);
  block(KP.rear, 7.8, brick(5.0), '#D8D5CE', others(KP.rear), 'kp-rear');
  block(KP.east, 8.4, brick(5.2), '#9A9891', others(KP.east), 'kp-east');
  block(KP.tw, 10.2, brick(6.2, '#5D3328'), '#8F8D88', others(KP.tw), 'kp-tw');
  // Terminal West roof deck facing the tracks: plank deck, rail posts and a shade canopy
  {
    // the deck stays inside the parapet line (t 79.4 at its west end); its railing stands on the deck's track edge
    const deck = kpr([[240, 64], [272, 64], [272, 79.0], [240, 79.0]]);
    style(WOOD, '#8A6748'); box(deck, Y(10.2), Y(10.32));
    poly(deck, Y(10.32), Y(10.2), 'kp-deck');
    style(STEEL, '#2B2C2E');
    const [ax, az] = kp(240.1, 78.9), [bx, bz] = kp(271.9, 78.9), L = Math.hypot(bx - ax, bz - az), hd = Math.atan2(bz - az, bx - ax);
    for (let k = 0; k <= 12; k++) { const f = k / 12; obox(ax + (bx - ax) * f, az + (bz - az) * f, 0.05, 0.05, hd, Y(10.3), Y(11.4)); }
    obox((ax + bx) / 2, (az + bz) / 2, L / 2, 0.05, hd, Y(11.32), Y(11.4), true);
    C2.addBox((ax + bx) / 2, (az + bz) / 2, L / 2, 0.06, hd, { top: Y(11.4), bottom: Y(10.3), id: 'wm_king_plow:tw-rail', walkable: false });
    const cp = kp(256, 72);
    for (const [ds, dt] of [[-6, -3.5], [6, -3.5], [-6, 3.5], [6, 3.5]]) { const [x, z] = kp(256 + ds, 72 + dt); obox(x, z, 0.09, 0.09, hd, Y(10.32), Y(13.2)); }
    style(METAL, '#4A4C4F'); obox(cp[0], cp[1], 7.5, 4.5, Math.atan2(KD[1], KD[0]), Y(13.2), Y(13.45), true);
    C2.addBox(cp[0], cp[1], 7.5, 4.5, Math.atan2(KD[1], KD[0]), { top: Y(13.45), bottom: Y(13.2), id: 'wm_king_plow:kp-canopy' });
  }
  // the small brick shed and the gate hut at the south-east entrance
  for (const [r, h, id] of [[KP.shed, 5.4, 'kp-shed'], [KP.hut, 3.0, 'kp-hut']]) {
    seat(r);
    block(r, h, brick(h > 4 ? 3.8 : 0), '#8F8D88', [], id);
  }
  // rooftop units
  style(PLAIN, '#B9BBB8');
  for (const [s, t, h, id] of [[60, 14, 6.6, 'kp-hall'], [78, 20, 6.6, 'kp-hall'], [95, 9, 6.6, 'kp-hall'], [125, 12, 8.6, 'kp-sign'], [110, 48, 7.8, 'kp-rear'], [130, 55, 7.8, 'kp-rear'], [188, 20, 6.0, 'kp-se'], [215, 55, 8.4, 'kp-east'], [262, 58, 10.2, 'kp-tw']]) {
    const [x, z] = kp(s, t);
    pad = pads[id];
    obox(x, z, 1.4, 1.0, Math.atan2(KD[1], KD[0]), Y(h), Y(h + 1.3));
    C2.addBox(x, z, 1.4, 1.0, Math.atan2(KD[1], KD[0]), { top: Y(h + 1.3), bottom: Y(h), id: `wm_king_plow:rtu${s}_${t}` });
  }
  // planted strip in the old spur between the front hall and the rear wing
  {
    const strip = kpr([[90, 31.5], [145, 21.5], [145, 29.5], [88, 39.6]]);
    treeless(strip);
  }
  // the aerials show the strip thick with trees; crowns stay inside its 7-9 m width
  for (const sv of [95, 105, 115, 125, 135]) tree(...kp(sv, 35 - (sv - 92) * 9 / 51), 7, 1.8);
  // sidewalk along the street face, lamps
  // topAt(x, z), if given, sets the top level at each station instead of the highest ground across the ribbon
  const ribbon = (pts, hw, lift, drop, k, hex, uOff = 0, topAt = null) => {
    style(k, hex);
    const n = pts.length / 2, L = [], R = [];
    let u = uOff;
    for (let i = 0; i < n; i++) {
      const p = Math.max(0, i - 1), q = Math.min(n - 1, i + 1);
      let tx = pts[q * 2] - pts[p * 2], tz = pts[q * 2 + 1] - pts[p * 2 + 1];
      const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const nx = tz, nz = -tx, x = pts[i * 2], z = pts[i * 2 + 1];
      if (i) u += Math.hypot(x - pts[i * 2 - 2], z - pts[i * 2 - 1]);
      const lx = x + nx * hw, lz = z + nz * hw, rx = x - nx * hw, rz = z - nz * hw;
      const top = (topAt ? topAt(x, z) : Math.max(vis(x, z), vis(lx, lz), vis(rx, rz))) + lift;
      L.push([lx, lz, top, vis(lx, lz) - drop, u, nx, nz]); R.push([rx, rz, top, vis(rx, rz) - drop, u, -nx, -nz]);
    }
    for (let i = 0; i + 1 < n; i++) {
      const a = L[i], b = L[i + 1], c = R[i], d = R[i + 1];
      const t0 = vx(a[0], a[2], a[1], 0, 1, 0, a[4], hw), t1 = vx(b[0], b[2], b[1], 0, 1, 0, b[4], hw);
      const t2 = vx(d[0], d[2], d[1], 0, 1, 0, d[4], -hw), t3 = vx(c[0], c[2], c[1], 0, 1, 0, c[4], -hw);
      htri(t0, t1, t2, true); htri(t0, t2, t3, true);
      for (const [e, f] of [[a, b], [d, c]]) {
        // sides: v = 9 keeps the shader's ties off them
        const s0 = vx(e[0], e[3], e[1], e[5], 0, e[6], e[4], 9), s1 = vx(f[0], f[3], f[1], f[5], 0, f[6], f[4], 9);
        const s2 = vx(f[0], f[2], f[1], f[5], 0, f[6], f[4], 9), s3 = vx(e[0], e[2], e[1], e[5], 0, e[6], e[4], 9);
        const ux = P[s1 * 3] - P[s0 * 3], uz = P[s1 * 3 + 2] - P[s0 * 3 + 2];
        if (uz * e[5] - ux * e[6] > 0) I.push(s0, s2, s1, s0, s3, s2); else I.push(s0, s1, s2, s0, s2, s3);
      }
    }
    return L.map((p, i) => [p[0], p[1], R[i][0], R[i][1], p[2]]);
  };
  {
    const pts = [];
    for (let s = -4; s <= 206; s += 5) pts.push(...kp(s, -2.4));
    ribbon(pts, 2.2, 0.12, 0.4, CONC, '#B8B3A8');
    const sw = kpr([[-4, -4.6], [206, -4.6], [206, -0.2], [-4, -0.2]]);
    treeless(sw);
    // West Marietta Street in front of the main facade (the view in both reference photos). Until the map data
    // brings it in, lay its 4-lane carriageway here: kerb at the sidewalk edge, following the ground in 5 m cells.
    if (!ctx.world.roads.some((r) => r.id === WMS)) {
      style(ASPHALT, '#4A4A48');
      slab(kp, -40, 290, WMS_T[0], WMS_T[1], 66, 3, () => 0.12);
    }
    treeless(kpr([[-40, -24], [290, -24], [290, -4.6], [-40, -4.6]]));
    for (let s = 20; s <= 200; s += 36) lamp(...kp(s, -3.9));
  }
  function lamp(x, z, hgt = 4.2) {
    const g = vis(x, z);
    style(STEEL, '#1E2022'); obox(x, z, 0.08, 0.08, 0, g - 0.5, g + hgt);
    style(STEEL, '#1E2022'); obox(x, z, 0.16, 0.16, 0, g - 0.1, g + 0.35);
    style(LAMP, '#FFE2B0'); obox(x, z, 0.2, 0.2, 0.785, g + hgt, g + hgt + 0.45, true);
    style(STEEL, '#1E2022'); obox(x, z, 0.24, 0.24, 0.785, g + hgt + 0.45, g + hgt + 0.55);
    C2.addCircle(x, z, 0.15, { top: g + hgt, bottom: g - 0.5, id: `wm_king_plow:lamp${x | 0}_${z | 0}`, walkable: false });
  }
  function tree(x, z, h = 6, r = 2.2) {
    const g = vis(x, z);
    style(PLAIN, '#5A4636'); obox(x, z, 0.13, 0.13, 0.4, g - 0.5, g + h * 0.45);
    style(GREEN, '#4F6E33');
    // rounded crown: three seven-sided rings between a top and a bottom point
    const N = 7, top = vx(x, g + h, z, 0, 1, 0, 0, 0), bot = vx(x, g + h * 0.36, z, 0, -1, 0, 0, 0);
    const rings = [[0.82, 0.88, 0.75], [0.62, 1.0, 0.1], [0.45, 0.72, -0.6]].map(([fy, fr, ny], k) => {
      const out = [];
      for (let i = 0; i < N; i++) {
        const a = (i + k * 0.5) * 2 * Math.PI / N + x, c = Math.cos(a), sn = Math.sin(a), rr = r * fr * (0.9 + 0.2 * ((i * 7 + k * 3) % 5) / 4);
        out.push(vx(x + c * rr, g + h * fy, z + sn * rr, c, ny, sn, 0, 0));
      }
      return out;
    });
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, [r0, r1, r2] = rings;
      I.push(top, r0[j], r0[i]);
      I.push(r0[i], r0[j], r1[j], r0[i], r1[j], r1[i]);
      I.push(r1[i], r1[j], r2[j], r1[i], r2[j], r2[i]);
      I.push(bot, r2[i], r2[j]);
    }
    C2.addCircle(x, z, 0.2, { top: g + h * 0.45, bottom: g - 0.5, id: `wm_king_plow:tree${x | 0}_${z | 0}`, walkable: false });
  }
  treeless(ccw([...kp(-6, -6), ...kp(212, -6), ...kp(285, 48), ...kp(282, 88), ...kp(80, 58), ...kp(-2, 46)]));

  // ================================================================ Westside Paper
  {
    const all = Object.values(WPB);
    seat(ccw([-2036.1, -886.9, -1937.6, -800, -2018.9, -786.3, -1962.7, -990.5, -2068.6, -1054.5, -2010.9, -1064.4]));
    const wpPad = pad;
    const wb = (head) => () => { style(WPB_K, '#8C4A36', head); };
    const oth = (r) => all.filter((q) => q !== r);
    block(WPB.south, 7.5, wb(5.6), '#DDDAD3', oth(WPB.south), 'wp-south');
    // two long skylights on the south block
    style(GLASS, '#5B6A70', 1);
    for (const [u0, u1, v0, v1] of [[33, 37, 10, 48], [55, 59, 52, 88]]) { const s = wpr([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); walls(s, Y(7.5), Y(8.1)); style(GLASS, '#3E4B52', 1); cap(s, Y(8.1)); style(GLASS, '#5B6A70', 1); }
    block(WPB.mid, 7.5, wb(5.6), '#DDDAD3', oth(WPB.mid), 'wp-mid');
    // office: brick warehouse base, three charcoal-brick office floors set on it
    {
      const r = WPB.office;
      seat(r); pads['wp-office'] = pad;
      const yb = pad - 2;
      style(WPB_K, '#8C4A36', 4.6); walls(r, yb, Y(5.7));
      style(OFFICE, '#3B3937', 0.3); walls(r, Y(6.0), Y(19.0));
      style(PLAIN, '#232425'); walls(r, Y(19.0), Y(19.6)); walls(r, Y(18.9), Y(19.6), null, true);
      style(ROOF, '#C9C7C2'); cap(r, Y(18.9));
      style(PLAIN, '#2A2B2C'); walls(r, Y(5.7), Y(6.0));   // slab edge where the new floors meet the old base
      poly(r, Y(18.9), yb, 'wp-office');
      style(PLAIN, '#9A9893');
      for (const [u, v] of [[22, -20], [50, -32]]) {
        const [x, z] = wp(u, v);
        obox(x, z, 2.5, 1.6, Math.atan2(WU[1], WU[0]), Y(18.9), Y(20.6));
        C2.addBox(x, z, 2.5, 1.6, Math.atan2(WU[1], WU[0]), { top: Y(20.6), bottom: Y(18.9), id: `wm_king_plow:wp-rtu${u}` });
      }
    }
    // north hall: brick to 6.5 m, a glass clerestory band, standing-seam roof
    {
      const r = WPB.hall, o = oth(r);
      seat(r); pads['wp-hall'] = pad;
      const yb = pad - 2;
      // same bank rule as block(): the 20 m ground climbs up to 4.7 m along the north and west faces, so the sash
      // moves up under the clerestory or the brick goes blank; the wall shared with the L gets none
      walls(r, yb, Y(6.5), (i, ax, az, bx, bz) => {
        if (shared(o, ax, az, bx, bz)) { style(PLAIN, '#5F392D'); wall(ax, az, bx, bz, yb, Y(6.5)); return false; }
        const rel = bank(ax, az, bx, bz) - pad;
        style(WPB_K, '#8C4A36', rel <= 1.0 ? 5.0 : 6.5 - 4.5 > rel + 0.3 ? 5.7 : 0);
      });
      style(GLASS, '#4D5D63', 1); walls(r, Y(6.5), Y(9.0));
      style(PLAIN, '#2B2D30'); walls(r, Y(9.0), Y(9.5)); walls(r, Y(9.0), Y(9.5), null, true);
      style(METAL, '#8C9297'); cap(r, Y(9.0));
      poly(r, Y(9.0), yb, 'wp-hall');
    }
    // The L round the courtyard: full-height storefront glass on the courtyard faces. The court paving sits up to
    // 3.5 m above the L's floor (the 20 m ground climbs north), so each court face gets a brick plinth up to the
    // paving and the storefront starts there; the block is raised so 5 m of wall stays above the highest paving.
    const toCourt = (ax, az, bx, bz) => {
      const l = Math.hypot(bx - ax, bz - az) || 1;
      return inRing(COURT, (ax + bx) / 2 + (bz - az) / l * 2, (az + bz) / 2 - (bx - ax) / l * 2);
    };
    seat(WPB.ell);
    let gMax = 0;
    { const r = WPB.ell, n = r.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n, e = [r[i * 2], r[i * 2 + 1], r[j * 2], r[j * 2 + 1]]; if (toCourt(...e)) gMax = Math.max(gMax, bank(...e) - pad + 0.08); } }
    const hEll = Math.max(7.5, gMax + 5.0);
    block(WPB.ell, hEll, (i, ax, az, bx, bz) => {
      if (toCourt(ax, az, bx, bz)) {
        // in 6 m bays, so the sill steps down with the paving instead of leaving a tall plinth at the low end
        const keep = pad, nb = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 6));
        let u = 0;
        for (let q = 0; q < nb; q++) {
          const x0 = ax + (bx - ax) * q / nb, z0 = az + (bz - az) * q / nb, x1 = ax + (bx - ax) * (q + 1) / nb, z1 = az + (bz - az) * (q + 1) / nb;
          const g = Math.max(0, bank(x0, z0, x1, z1) - keep + 0.1);
          style(WPB_K, '#8C4A36', 0); wall(x0, z0, x1, z1, keep - 2, keep + g, u);
          pad = keep + g;   // the storefront shader counts its transom from the paving
          style(GLASS, '#3C4A50', 0); wall(x0, z0, x1, z1, pad, pad + 4.4, u);
          pad = keep;
          style(WPB_K, '#8C4A36', 0); u = wall(x0, z0, x1, z1, keep + g + 4.4, Y(hEll + 0.5), u);
        }
        return false;
      }
      style(WPB_K, '#8C4A36', 5.6);
    }, '#DDDAD3', oth(WPB.ell), 'wp-ell');
    // steel trellis beams over the two cuts between the blocks
    style(STEEL, '#26282A');
    const hu = Math.atan2(WU[1], WU[0]);
    for (const [v0, v1, a, b] of [[-8.0, 0.0, 'wp-south', 'wp-office'], [-92, -82, 'wp-mid', 'wp-ell']]) {
      pad = Math.min(pads[a], pads[b]);   // beams rest on the lower roof and run into the higher block's wall
      for (let u = 4; u <= 72; u += 6) { const [x, z] = wp(u, (v0 + v1) / 2); obox(x, z, 0.12, (v1 - v0) / 2 + 0.3, hu, Y(7.3), Y(7.7)); }
    }
    // Courtyard: concrete pavers, pavilion, bleachers up to a lawn. The ground here climbs 2 m to the north across
    // the court, so the pavers follow it (a 5 % fall) rather than sitting on a flat plinth.
    pad = wpPad;
    const [cu0, cu1, cv0, cv1] = [39, LAWN[0][0], -149, -104];
    style(CONC, '#A9A59C');
    const court = slab(wp, cu0, cu1, cv0, cv1, 12, 12, () => 0.12);   // 3.75 m cells: terrain creases cannot poke through
    treeless(wpr([[cu0, cv0], [cu1, cv0], [cu1, cv1], [cu0, cv1]]));
    // highest / lowest paver top over a patch of the court
    const span = (ua, ub, va, vb) => { let hi = -1e9, lo = 1e9; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const y = court(ua + (ub - ua) * i / 4, va + (vb - va) * j / 4); hi = Math.max(hi, y); lo = Math.min(lo, y); } return [lo, hi]; };
    {
      const pv = wpr([[54, -147], [80, -147], [80, -138], [54, -138]]);
      const roof = span(54, 80, -147, -138)[1] + 4.3;
      style(STEEL, '#1F2022');
      for (const u of [57, 67, 77]) for (const v of [-145.5, -139.5]) {
        const [x, z] = wp(u, v), y0 = court(u, v) - 0.1;
        obox(x, z, 0.15, 0.15, hu, y0, roof); C2.addCircle(x, z, 0.2, { top: roof, bottom: y0, id: `wm_king_plow:pv${u}${v}`, walkable: false });
      }
      style(PLAIN, '#26282B'); walls(pv, roof, roof + 0.7);
      style(ROOF, '#D6D4CF'); cap(pv, roof + 0.7);
      style(WOOD, '#A77B52'); cap(pv, roof, false);
      poly(pv, roof + 0.7, roof, 'wp-pavilion');
    }
    // lawn berm: 1.5 m over the pavers at the bleachers, falling to the ground at its east edge
    {
      const [u0, u1, v0, v1] = [LAWN[0][0], LAWN[1][0], LAWN[0][1], LAWN[2][1]];
      const lift = (u) => 0.08 + 1.5 * (1 - (u - u0) / (u1 - u0));
      style(GREEN, '#5F7F38');
      const lawn = slab(wp, u0, u1, v0, v1, 4, 6, lift);
      // collision in cells at their mean height (the berm is a walkable ramp)
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
        const ua = u0 + (u1 - u0) * i / 4, ub = u0 + (u1 - u0) * (i + 1) / 4, va = v0 + (v1 - v0) * j / 3, vb = v0 + (v1 - v0) * (j + 1) / 3;
        const ys = [lawn(ua, va), lawn(ub, va), lawn(ub, vb), lawn(ua, vb)];
        poly(wpr([[ua, va], [ub, va], [ub, vb], [ua, vb]]), ys.reduce((a, b) => a + b) / 4, Math.min(...ys) - 2, `wp-lawn${i}_${j}`);
      }
      // bleachers: three wooden steps down to the pavers along the berm's west face, in three level runs
      style(WOOD, '#7A5638');
      for (let r = 0; r < 3; r++) {
        const va = v0 + 4 + r * (v1 - 22 - v0) / 3, vb = va + (v1 - 22 - v0) / 3;
        const [lo, hi] = span(u0 - 3.6, u0, va, vb), lawnLo = Math.min(lawn(u0, va), lawn(u0, vb));
        for (let k = 0; k < 3; k++) {
          const ua = u0 - (k + 1) * 1.2, ub = u0 - k * 1.2 + (k ? 0 : 0.02), top = Math.min(hi + 1.5 - (k + 1) * 0.375, lawnLo - 0.05);
          const st = wpr([[ua, va], [ub, va], [ub, vb], [ua, vb]]);
          walls(st, lo - 0.1, top); cap(st, top);
          poly(st, top, lo - 0.1, `wp-step${r}_${k}`);
        }
      }
      treeless(wpr([[u0 - 4, v0 - 2], [u1 + 2, v0 - 2], [u1 + 2, v1 + 2], [u0 - 4, v1 + 2]]));
      for (const v of [-146, -134, -122, -110]) tree(...wp(93, v), 7, 2.0);
    }
    for (const [u, v] of [[44, -112], [52, -120], [44, -128], [60, -112], [70, -122], [48, -136]]) tree(...wp(u, v), 6.5, 2.1);
    for (const [u, v] of [[86, -100], [40, -151]]) lamp(...wp(u, v), 4.0);
    // sign wall in front of the office entrance
    {
      const [x, z] = wp(82, -20), g = vis(x, z);
      style(CONC, '#B5B1A8'); obox(x, z, 0.25, 7, hu, g - 0.5, g + 1.25);
      C2.addBox(x, z, 0.25, 7, hu, { top: g + 1.25, bottom: g - 0.5, id: 'wm_king_plow:wp-sign' });
      signs.push(['wp', x, z, g]);
    }
    treeless(ccw([-2075, -1070, -2005, -1072, -1955, -1060, -1930, -800, -2025, -780, -2062, -975]));
  }

  // ================================================================ tracks
  // stations every 5 m or less along a polyline
  const dense = (t) => {
    const pts = [];
    for (let i = 0; i + 2 < t.length; i += 2) {
      const l = Math.hypot(t[i + 2] - t[i], t[i + 3] - t[i + 1]), k = Math.max(1, Math.ceil(l / 5));
      for (let j = 0; j < k; j++) pts.push(t[i] + (t[i + 2] - t[i]) * j / k, t[i + 1] + (t[i + 3] - t[i + 1]) * j / k);
    }
    pts.push(t[t.length - 2], t[t.length - 1]);
    return pts;
  };
  // Main tracks share one formation level, as on a real main line: the highest ground within 8 m of the middle
  // track at each of its stations, held over 25 m so the grade stays smooth. Any point reads it by projecting onto
  // the middle track, so side-by-side beds get the same top.
  const mid = dense(TRACKS[1]), nm = mid.length / 2;
  const raw = [];
  for (let i = 0; i < nm; i++) {
    const p = Math.max(0, i - 1), q = Math.min(nm - 1, i + 1);
    let tx = mid[q * 2] - mid[p * 2], tz = mid[q * 2 + 1] - mid[p * 2 + 1];
    const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    let m = -1e9;
    for (let o = -8; o <= 8; o += 1) m = Math.max(m, vis(mid[i * 2] + tz * o, mid[i * 2 + 1] - tx * o));
    raw.push(m);
  }
  const lev = raw.map((_, i) => Math.max(...raw.slice(Math.max(0, i - 2), i + 3)));
  // The west end (station 0) eases down over 40 m to the ground at the track, where ground.js's ground-level rails
  // carry on, so only the ballast shoulder remains there instead of a 0.8 m face.
  { const g0 = vis(mid[0], mid[1]); for (let k = 0; k < 8 && k < nm; k++) lev[k] = g0 + (lev[k] - g0) * (k / 8); }
  const formAt = (x, z) => {
    let best = 1e18, y = lev[0];
    for (let i = 0; i + 1 < nm; i++) {
      const ax = mid[i * 2], az = mid[i * 2 + 1], dx = mid[i * 2 + 2] - ax, dz = mid[i * 2 + 3] - az;
      const f = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      const d = (x - ax - dx * f) ** 2 + (z - az - dz * f) ** 2;
      if (d < best) { best = d; y = lev[i] + (lev[i + 1] - lev[i]) * f; }
    }
    return y;
  };
  for (const [ti, t] of TRACKS.entries()) {
    const pts = dense(t);
    // ballast half width: tracks are 3.7-4.5 m apart, so neighbouring beds meet; each track sits 3 cm over the
    // last so the overlapping tops never z-fight
    const BW = 2.4;
    const prof = ribbon(pts, BW, 0.32 + ti * 0.03, 0.6, BALLAST, '#7C766C', ti * 7.3, formAt);
    // two rails on the ballast top (0.72 m either side), embedded 2 cm
    for (const side of [0.72, -0.72]) {
      style(RAIL, '#5E5650');
      const rp = prof.map(([lx, lz, rx, rz, y]) => { const f = 0.5 - side / (2 * BW); return [lx + (rx - lx) * f, lz + (rz - lz) * f, y]; });
      for (let i = 0; i + 1 < rp.length; i++) {
        const [ax, az, ay] = rp[i], [bx, bz, by] = rp[i + 1], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = dz / l * 0.04, nz = -dx / l * 0.04;
        const q = [[ax + nx, az + nz, ay], [bx + nx, bz + nz, by], [bx - nx, bz - nz, by], [ax - nx, az - nz, ay]];
        const t0 = q.map(([x, z, y]) => vx(x, y + 0.16, z, 0, 1, 0, 0, 0));
        htri(t0[0], t0[1], t0[2], true); htri(t0[0], t0[2], t0[3], true);
        wall(q[0][0], q[0][1], q[1][0], q[1][1], ay - 0.02, ay + 0.16);
        wall(q[2][0], q[2][1], q[3][0], q[3][1], ay - 0.02, ay + 0.16);
      }
    }
    const ring = (seg) => ccw([...seg.flatMap((p) => [p[0], p[1]]), ...seg.slice().reverse().flatMap((p) => [p[2], p[3]])]);
    // ballast collision per 5 m station (walkable, top at the station's mean level, so it never floats over the stones)
    for (let i = 0; i + 1 < prof.length; i++) {
      const seg = prof.slice(i, i + 2);
      poly(ring(seg), (seg[0][4] + seg[1][4]) / 2, Math.min(seg[0][4], seg[1][4]) - 3, `rail${ti}_${i}`);
    }
    for (let i = 0; i + 1 < prof.length; i += 5) {
      const seg = prof.slice(i, Math.min(prof.length - 1, i + 5) + 1);
      // no grass or trees in the 2 m either side of the bed either
      const wide = (p, a, b) => [p[a] + (p[a] - (p[0] + p[2]) / 2) * 0.85, p[b] + (p[b] - (p[1] + p[3]) / 2) * 0.85];
      treeless(ccw([...seg.flatMap((p) => wide(p, 0, 1)), ...seg.slice().reverse().flatMap((p) => wide(p, 2, 3))]));
    }
  }

  // ------------------------------------------------------------------ main mesh
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setAttribute('aW', new THREE.Float32BufferAttribute(A, 4));
  geo.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, facadeMaterial(ctx));
  mesh.name = 'wm_king_plow';
  mesh.matrixAutoUpdate = false;
  const group = new THREE.Group();
  group.add(mesh);
  ctx.castShadow(mesh);
  group.add(signMesh(ctx));
  return group;
}
// Filled during build, read by signMesh: ['kp', floor y] and ['wp', x, z, ground y] (the Westside Paper sign wall).
const signs = [];

// ------------------------------------------------------------------ painted signs (plain lettering, cut-out atlas)
// Atlas 2048 x 512, four rows of 128 px. Each text is drawn pre-squeezed so it keeps its proportions on its quad.
function signMesh(ctx) {
  const { THREE } = ctx;
  const W = 2048, RH = 128;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = RH * 4;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, W, RH * 4);
  g.fillStyle = '#fff'; g.textBaseline = 'middle';
  // text centred in the box (x0, row, w), for a quad of the given width / height, extra letter spacing in em
  function row(text, x0, r, w, aspect, space, font, fsk = 0.78, fit = 0.96) {
    const stretch = aspect / (w / RH), fs = RH * fsk;
    g.save();
    g.translate(x0 + w / 2, r * RH + RH / 2);
    g.scale(1 / stretch, 1);
    g.font = `${font} ${fs}px Helvetica, Arial, sans-serif`;
    const ws = [...text].map((ch) => g.measureText(ch).width), gap = fs * space;
    let tot = ws.reduce((a, b) => a + b, 0) + gap * (text.length - 1);
    const k = Math.min(1, (w * stretch * fit) / tot);
    g.scale(k, k);
    let x = -tot / 2;
    [...text].forEach((ch, i) => { g.fillText(ch, x, 0); x += ws[i] + gap; });
    g.restore();
  }
  row('KING PLOW CO.', 0, 0, W, 34 / 3.6, 0.25, 'bold');
  row('KING', 0, 1, W, 11.5 / 1.7, 0.25, 'bold');
  row('PLOW CO.', 0, 2, W, 11.5 / 1.7, 0.12, 'bold');
  // the "887" placard (1.6 x 1.4 m): white numbers inside a white border, inset from the red edge
  row('887', 0, 3, 512, 1.6 / 1.4, 0.05, 'bold', 0.5, 0.72);
  g.fillRect(20, 3 * RH + 5, 472, 7); g.fillRect(20, 4 * RH - 12, 472, 7);
  g.fillRect(20, 3 * RH + 5, 26, RH - 10); g.fillRect(466, 3 * RH + 5, 26, RH - 10);
  row('WESTSIDE PAPER', 512, 3, W - 512, 12 / 0.6, 0.3, '600');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  const SP = [], SC = [], ST = [], SN = [], SI = [];
  let sn = 0;
  // quad from p (x, z) along (dx, dz) for len metres, y0..y1, 4 cm out along the wall normal (nx, nz)
  function quad(px, pz, dx, dz, len, nx, nz, y0, y1, u0, u1, v0, v1) {
    const c = [0.93, 0.91, 0.85], o = 0.04, ax = px + nx * o, az = pz + nz * o, bx = ax + dx * len, bz = az + dz * len;
    for (const [x, y, z, u, v] of [[ax, y0, az, u0, v0], [bx, y0, bz, u1, v0], [bx, y1, bz, u1, v1], [ax, y1, az, u0, v1]]) { SP.push(x, y, z); SC.push(...c); ST.push(u, v); SN.push(nx, 0, nz); }
    if (dz * nx - dx * nz > 0) SI.push(sn, sn + 2, sn + 1, sn, sn + 3, sn + 2); else SI.push(sn, sn + 1, sn + 2, sn, sn + 2, sn + 3);
    sn += 4;
  }
  const rv = (r) => [1 - (r + 1) / 4, 1 - r / 4];
  for (const sgn of signs) {
    if (sgn[0] === 'kp') {
      const pd = sgn[1];
      let [x, z] = kp(116.5, 0);
      quad(x, z, KD[0], KD[1], 34, -KN[0], -KN[1], pd + 5.6, pd + 9.2, 0, 1, ...rv(0));
      [x, z] = kp(151.6, -0.03);
      quad(x, z, KD[0], KD[1], 1.6, -KN[0], -KN[1], pd + 7.3, pd + 8.7, 0, 0.25, ...rv(3));
      [x, z] = kp(160, 1.5);
      quad(x, z, KN[0], KN[1], 11.5, KD[0], KD[1], pd + 7.15, pd + 8.85, 0, 1, ...rv(1));
      [x, z] = kp(160, 1.5);
      quad(x, z, KN[0], KN[1], 11.5, KD[0], KD[1], pd + 5.3, pd + 7.0, 0, 1, ...rv(2));
      [x, z] = kp(160.06, 7.95);
      quad(x, z, KN[0], KN[1], 1.6, KD[0], KD[1], pd + 9.2, pd + 10.6, 0, 0.25, ...rv(3));
    } else {
      // Westside Paper sign wall: east face, text running north
      const [, x, z, gy] = sgn, sx = x + WU[0] * 0.25 + WV[0] * 6, sz = z + WU[1] * 0.25 + WV[1] * 6;
      quad(sx, sz, -WV[0], -WV[1], 12, WU[0], WU[1], gy + 0.45, gy + 1.05, 0.25, 1, ...rv(3));
    }
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3));
  sg.setAttribute('color', new THREE.Float32BufferAttribute(SC, 3));
  sg.setAttribute('aT', new THREE.Float32BufferAttribute(ST, 2));
  sg.setAttribute('normal', new THREE.Float32BufferAttribute(SN, 3));
  sg.setIndex(SI);
  sg.computeBoundingSphere();
  const m = new THREE.Mesh(sg, ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec2 aT; varying vec2 vT;',
    vertexMain: 'vT = aT; vColor = pow(vColor, vec3(2.2));',
    fragmentPars: 'uniform sampler2D uSign; varying vec2 vT;',
    fragmentMain: /* glsl */ `
float a = texture(uSign, vT).r;
if (a < 0.45) discard;
albedo = vColor * (0.82 + 0.2 * vnoise(vWorld.xz * 1.7 + vWorld.y * 2.3));`,
    uniforms: { uSign: { value: tex } },
  }));
  m.name = 'wm_king_plow:signs';
  m.matrixAutoUpdate = false;
  return m;
}

// ------------------------------------------------------------------ facade material
function facadeMaterial(ctx) {
  return ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aW; varying vec4 vW;',
    vertexMain: 'vW = aW; vColor = pow(vColor, vec3(2.2));',
    fragmentPars: /* glsl */ `
varying vec4 vW;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
vec3 sky(float v) { return mix(uHorizon, uSkyMid, clamp(v / 160.0, 0.0, 1.0)); }`,
    fragmentMain: /* glsl */ `
float u = vW.x, v = vW.y, seed = vW.w;
int k = int(vW.z + 0.5);
float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4);
float winM = 0.0, avgW = 0.0, litShare = 0.35, glow = 1.0;
vec2 cell = vec2(0.0);
vec3 wallC = vColor;
if (k == 1 || k == 13) {
  // ---- brick (King Plow red-brown / Westside Paper red with a concrete base course), steel sash windows
  bool wp = k == 13;
  float fine = 1.0 - smoothstep(0.015, 0.05, max(au, av));
  vec2 bc = vec2(floor(u / 0.21 + 0.5 * mod(floor(v / 0.075), 2.0)), floor(v / 0.075));
  float bt = hash2(bc);
  vec3 c = wallC * (0.9 + 0.2 * mix(0.5, bt, fine)) * (0.9 + 0.16 * vnoise(vec2(u * 0.12, v * 0.25) + vWorld.xz * 0.01));
  float mortar = thin(abs(fract(v / 0.075 + 0.5) - 0.5) * 0.075, 0.005, av) * fine;
  c = mix(c, vec3(0.40, 0.38, 0.35), mortar * 0.55);
  if (wp) c = mix(c, vec3(0.46, 0.43, 0.38) * (0.85 + 0.25 * vnoise(vec2(u * 0.6, v * 3.0))), 1.0 - smoothstep(0.95, 1.05, v));
  albedo = c;
  float head = seed;
  if (head > 0.5) {
    float bw = 5.2, ww = wp ? 3.4 : 3.9, sill = head - (wp ? 3.6 : 3.7);
    float bi = floor(u / bw), fx = u - bi * bw - (bw - ww) * 0.5;
    float win = inside(fx, 0.0, ww, au) * inside(v, sill, head, av);
    float pw = ww / 8.0, ph = (head - sill) / 8.0;
    float bars = max(thin(abs(fract(fx / pw + 0.5) - 0.5) * pw, 0.035, au), thin(abs(fract((v - sill) / ph + 0.5) - 0.5) * ph, 0.035, av));
    float barsF = mix(0.22, bars, smoothstep(1.2, 3.0, pw / au));
    vec3 frame = wp ? vec3(0.05, 0.05, 0.055) : vec3(0.13, 0.25, 0.17);
    cell = vec2(bi, head * 3.0) + floor(vWorld.xz / 64.0) * 13.0;
    vec3 glass = vec3(0.03, 0.04, 0.042) * (0.75 + 0.6 * hash2(vec2(floor(fx / pw), floor((v - sill) / ph)) + bi * 3.0)) + sky(v) * 0.012;
    albedo = mix(albedo, mix(glass, frame, barsF), win);
    float lintel = inside(fx, -0.15, ww + 0.15, au) * inside(v, head, head + 0.24, av);
    albedo *= 1.0 - 0.18 * lintel;
    float sillB = inside(fx, -0.1, ww + 0.1, au) * inside(v, sill - 0.15, sill, av);
    albedo = mix(albedo, vec3(0.45, 0.43, 0.40), sillB);
    winM = win * (1.0 - bars);
    avgW = 0.45 * ww / bw * step(sill, v) * step(v, head);
    litShare = 0.3; glow = 0.8;
  }
} else if (k == 2) {
  // ---- painted sign band: weathered red paint with white trim lines, brick showing through in patches
  float H = seed;
  float wear = smoothstep(0.62, 0.8, fbm3(vec2(u * 0.35, v * 0.8) + 3.1));
  vec3 paint = wallC * (0.86 + 0.2 * vnoise(vec2(u * 0.9, v * 2.0)));
  vec3 brickC = vec3(0.30, 0.12, 0.08);
  albedo = mix(paint, brickC, wear * 0.7);
  float trim = max(inside(v, 0.05, 0.2, av), inside(v, H - 0.2, H - 0.05, av));
  albedo = mix(albedo, vec3(0.82, 0.80, 0.74), trim * (1.0 - wear * 0.5));
} else if (k == 3) {
  // ---- glass: storefronts (seed 0) or factory clerestory sash (seed 1); warm at night
  bool cl = seed > 0.5;
  float mw = cl ? 0.6 : 1.5, fh = cl ? 0.5 : 4.4;
  float mull = thin(abs(fract(u / mw + 0.5) - 0.5) * mw, cl ? 0.03 : 0.05, au);
  float tr = cl ? thin(abs(fract(v / fh + 0.5) - 0.5) * fh, 0.03, av) : inside(v, 3.0, 3.15, av);
  float lines = max(mull, tr);
  lines = mix(cl ? 0.18 : 0.08, lines, smoothstep(1.2, 3.0, mw / au));
  cell = vec2(floor(u / 6.0), floor(v / 3.0)) + floor(vWorld.xz / 64.0) * 7.0;
  vec3 glass = wallC * (0.75 + 0.35 * hash2(cell)) + sky(v) * 0.03;
  albedo = mix(glass, vec3(0.08, 0.085, 0.09), lines);
  winM = 1.0 - lines; avgW = 0.7; litShare = cl ? 0.4 : 0.6; glow = cl ? 0.45 : 0.7;
} else if (k == 4) {
  // ---- office floors: charcoal brick, big windows in dark frames, 4.3 m floors from 6 m
  float fv = v - 6.0, fh = 4.3, bw = 3.2;
  float fi = floor(fv / fh), fy = fv - fi * fh, bi = floor(u / bw), fx = u - bi * bw;
  float win = inside(fx, 0.35, bw - 0.35, au) * inside(fy, 0.7, fh - 0.45, av);
  float mid = thin(abs(fy - 2.9), 0.04, av);
  cell = vec2(bi + 37.0, fi);
  vec3 glass = vec3(0.05, 0.07, 0.08) * (0.8 + 0.4 * hash2(cell)) + sky(v) * 0.035;
  vec3 brk = wallC * (0.9 + 0.15 * vnoise(vec2(u * 0.3, v * 0.6)));
  albedo = mix(brk, mix(glass, vec3(0.06), mid), win);
  float fine = smoothstep(1.2, 3.0, min(bw / au, fh / av));
  albedo = mix(mix(brk, glass, 0.45), albedo, fine);
  winM = win * (1.0 - mid); avgW = 0.5; litShare = 0.5;
} else if (k == 5) {
  albedo = wallC * (0.86 + 0.18 * fbm3(vWorld.xz * 0.12 + 1.7));
} else if (k == 6) {
  float r = smoothstep(0.25, 0.75, abs(fract(vWorld.x * 0.45 + vWorld.z * 0.2) - 0.5) * 2.0);
  albedo = wallC * (0.85 + 0.2 * mix(0.5, r, min(1.0, 0.05 / max(au, av))));
} else if (k == 7) {
  albedo = wallC * (0.7 + 0.5 * fbm3(vWorld.xz * 0.45 + vWorld.y * 0.3));
} else if (k == 8) {
  // ---- ballast with timber ties every 0.6 m under the rails
  float stone = 0.75 + 0.35 * vnoise(vWorld.xz * 3.1) + 0.12 * fbm3(vWorld.xz * 0.4 + 2.0);
  vec3 c = wallC * stone;
  float tie = inside(abs(v), -1.0, 1.25, max(av, 0.02)) * inside(fract(u / 0.6) * 0.6, 0.0, 0.24, max(au, 0.01));
  float far = smoothstep(0.03, 0.12, au);
  tie = mix(tie, 0.4 * step(abs(v), 1.25), far);
  albedo = mix(c, vec3(0.20, 0.15, 0.11) * (0.8 + 0.3 * hash2(vec2(floor(u / 0.6), 5.0))), tie);
} else if (k == 9) {
  albedo = wallC;
  emissive += wallC * 1.6 * uNight;
} else if (k == 10) {
  float plank = thin(abs(fract(u / 0.15 + 0.5) - 0.5) * 0.15, 0.01, au);
  albedo = wallC * (0.85 + 0.2 * vnoise(vec2(u * 0.3, v * 6.0) + vWorld.xz * 0.2)) * (1.0 - 0.25 * plank);
} else if (k == 11) {
  float j = max(thin(abs(fract(u / 1.5 + 0.5) - 0.5) * 1.5, 0.012, au), 0.0);
  albedo = wallC * (0.9 + 0.12 * vnoise(vWorld.xz * 0.8)) * (1.0 - 0.25 * j);
} else if (k == 14) {
  albedo = wallC * (n.y > 0.7 ? 1.5 : 0.8);
} else if (k == 15) {
  // ---- West Marietta Street asphalt: double yellow centre line, dashed white lane lines (King Plow street frame)
  vec2 q = vWorld.xz - vec2(-1858.4, -934.4);
  float s = dot(q, vec2(0.55255, 0.83346)), t = dot(q, vec2(0.83346, -0.55255)) - (${((WMS_T[0] + WMS_T[1]) / 2).toFixed(2)});
  float aw = max(fwidth(t), 1e-3);
  albedo = wallC * (0.85 + 0.2 * vnoise(vWorld.xz * 0.7) + 0.08 * fbm3(vWorld.xz * 0.05));
  if (n.y > 0.5) {
    float yel = max(inside(t, -0.25, -0.1, aw), inside(t, 0.1, 0.25, aw));
    float dash = step(fract(s / 9.0), 0.33);
    float wht = max(inside(abs(t), 3.27, 3.42, aw), 0.0) * dash;
    albedo = mix(albedo, vec3(0.62, 0.48, 0.12), yel * 0.9);
    albedo = mix(albedo, vec3(0.70, 0.70, 0.67), wht * 0.85);
  }
} else {
  albedo = wallC * (0.93 + 0.12 * vnoise(vWorld.xz * 0.3 + vWorld.y * 0.2));
}
if (avgW > 0.0) {
  float lit = step(hash2b(cell * 1.37 + 11.0), litShare);
  float hw = hash2(cell + 7.0);
  vec3 wc = mix(vec3(1.0, 0.55, 0.24), vec3(1.0, 0.76, 0.47), hw) * (0.4 + 0.4 * hash2(cell + 23.0));
  float fineN = smoothstep(1.2, 3.5, min(3.0 / au, 3.2 / av));
  emissive += wc * glow * mix(litShare * 0.45 * avgW, lit * winM, fineN) * uNight;
}`,
  });
}
