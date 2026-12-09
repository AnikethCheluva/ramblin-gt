// West Midtown: Westside Provisions District, Howell Mill Rd at the foot of 14th St. Contracts: AGENTS.md.
// - White Provision (w269748197): the 1910 / 1922-24 meatpacking plant, reopened as shops and offices in 2007-08.
//   South face on the 14th St extension: a 3-storey grey-brown brick front with big black steel windows over glazed
//   shopfronts, a 4-storey brick block, and the glass Room & Board box at the Howell Mill end. Behind them, on the rail
//   side, the 5-storey red-brick tower with the painted WHITE sign.
// - Westside Urban Market (1998): the main building with its courtyard (relation r3610409, not in world.json yet), the
//   L-shaped block on Howell Mill (w951696284) and the two shop buildings on the west lot (w269748277, w269748283).
//   Low brick and painted-brick buildings, glass shopfronts, black steel canopies, a covered patio over the tracks.
// - The 2008 footbridge (w414877112) over the Norfolk Southern cut: a rust-red pony truss with curved top chords
//   and mesh panels, from the market's south-east corner to the north face of White Provision.
// - Brick sidewalks, street trees, planters and lamps on the west side of Howell Mill (the outer zone has none).
// Footprints are OSM rings; heights and the massing come from the Jamestown and Westbridge photos and Esri aerials.
// The outer terrain mesh is a 20 m grid while heightAt is 5 m, so slabs sit on the higher of the two and every wall
// runs 2 m below the lowest ground.

const rect = (x0, x1, z0, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];

// White Provision (world.json ring) and its local frame: u along the long axis (east-south-east), v to the south.
const WP = [-1334.3, -1234.5, -1362.0, -1222.6, -1365.0, -1229.1, -1403.2, -1212.6, -1403.9, -1214.2, -1418.4, -1207.7,
  -1430.5, -1234.2, -1411.5, -1242.8, -1413.8, -1248.6, -1376.5, -1263.9, -1336.3, -1283.0];
const WO = [-1380, -1245], WT = -21 * Math.PI / 180, WC = Math.cos(WT), WS = Math.sin(WT);
const wu = (x, z) => (x - WO[0]) * WC + (z - WO[1]) * WS;
const wv = (x, z) => -(x - WO[0]) * WS + (z - WO[1]) * WC;
const wp = (u, v) => [WO[0] + u * WC - v * WS, WO[1] + u * WS + v * WC];

// Westside Urban Market main building (OSM relation 3610409: outer way 269748301, courtyard way 269748300).
const MK = [-1353.8, -1362.3, -1353.6, -1359.1, -1349.1, -1359.9, -1346.9, -1333.8, -1351.7, -1333.2, -1350.7, -1320.0,
  -1362.1, -1314.7, -1367.5, -1315.1, -1373.2, -1314.1, -1372.8, -1310.0, -1390.6, -1301.3, -1402.5, -1300.2,
  -1406.9, -1351.4, -1400.6, -1352.0, -1400.7, -1353.4, -1393.7, -1354.0, -1393.6, -1352.6, -1370.3, -1354.6,
  -1370.9, -1360.9, -1365.0, -1361.4];
const MK_HOLE = [-1385.4, -1334.3, -1384.1, -1317.8, -1383.5, -1310.4, -1380.5, -1310.7, -1380.7, -1313.9, -1376.7, -1314.2,
  -1377.0, -1318.5, -1375.2, -1319.1, -1372.5, -1318.5, -1373.7, -1335.1];
const MK_N = [-1404.8, -1431.7, -1357.2, -1436.3, -1351.9, -1383.8, -1365.7, -1382.8, -1368.2, -1408.5, -1383.2, -1420.3, -1403.4, -1418.8];   // w951696284
const MK_W1 = [-1446.2, -1378.0, -1428.9, -1371.9, -1433.8, -1358.2, -1432.0, -1357.5, -1437.4, -1342.2, -1456.5, -1348.9];   // w269748277
const MK_W2 = [-1443.3, -1424.5, -1431.3, -1420.9, -1437.2, -1401.0, -1432.2, -1399.5, -1436.7, -1384.8, -1452.3, -1389.4, -1450.8, -1394.3, -1452.2, -1394.7];   // w269748283

// Howell Mill centreline (OSM, south to north) and its half width; the road bridge over the tracks spans z -1287..-1331.
const HM = [[-1328, -1213], [-1326, -1232], [-1325, -1237], [-1327, -1287], [-1330, -1331], [-1331, -1336], [-1333, -1359],
  [-1335, -1374], [-1337, -1390], [-1341, -1443], [-1342, -1451]];
const hmX = (z) => {
  for (let i = 0; i + 1 < HM.length; i++) {
    const [ax, az] = HM[i], [bx, bz] = HM[i + 1];
    if (z <= az && z >= bz) return ax + (bx - ax) * (z - az) / (bz - az);
  }
  return z > HM[0][1] ? HM[0][0] : HM[HM.length - 1][0];
};
const hmHW = (z) => (z > -1232 ? 5.15 : 6.7);

// Footbridge: straight deck from the market's south-east corner to the terrace along White Provision's north face
// (it stops on the terrace's outer edge).
const BR_N = [-1372.9, -1309.2], BR_S = [-1373.3, -1268.4], BR_W = 3.6;

export const meta = {
  key: 'wm_provisions',
  name: 'Westside Provisions District',
  osmIds: ['w269748197', 'w269748277', 'w269748283', 'w951696284', 'r3610409', 'w414877112', 'w924979523'],
  anchor: [-1395, -1300],
  keepNames: true,
  facts: [
    'White Provision: 1910 meatpacking plant, expanded 1922-24',
    'Westside Urban Market opened in 1998 on a 1917 abattoir site',
    'A 2008 footbridge over the tracks joined them into one district',
    'About 262,000 sq ft of shops, offices and restaurants',
  ],
  names: [
    { name: 'White Provision', sub: '1910 meatpacking plant, shops and offices', ring: WP },
    { name: 'Westside Urban Market', sub: 'Shops and restaurants, 1998', ring: MK },
  ],
};

// Surface kinds (painted by the shader).
const PLAIN = 0, BRICK = 1, TOWER = 2, GLASS = 3, MARKET = 4, ROOF = 7, GREEN = 8, LED = 9, PAVE = 11, STEEL = 12, MESH = 13;

export async function build(ctx) {
  const { THREE } = ctx;
  const H5 = ctx.heightAt, T = ctx.terrain;
  // The outer terrain mesh (20 m grid, same triangle split as heightAt).
  const H20 = (x, z) => {
    const d = T.dx * 4;
    const fx = (x - T.x0) / d, fz = (z - T.z0) / d, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    const h = (a, b) => H5(T.x0 + (i + a) * d, T.z0 + (j + b) * d);
    if (u + v <= 1) { const h00 = h(0, 0); return h00 + (h(1, 0) - h00) * u + (h(0, 1) - h00) * v; }
    const h11 = h(1, 1); return h11 + (h(0, 1) - h11) * (1 - u) + (h(1, 0) - h11) * (1 - v);
  };
  const gTop = (x, z) => Math.max(H5(x, z), H20(x, z));
  const gLow = (x, z) => Math.min(H5(x, z), H20(x, z));
  const ringMin = (r) => {
    let m = 1e9;
    const n = r.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      for (const t of [0, 0.25, 0.5, 0.75]) m = Math.min(m, gLow(r[i * 2] + (r[j * 2] - r[i * 2]) * t, r[i * 2 + 1] + (r[j * 2 + 1] - r[i * 2 + 1]) * t));
    }
    return m;
  };

  const P = [], N = [], C = [], A = [], I = [];
  let nv = 0, col = [1, 1, 1], kind = PLAIN, seed = 0, pad = 0;
  const style = (k, hex, s = seed) => { kind = k; seed = s; col = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16) / 255); };
  const vx = (x, y, z, nx, ny, nz, u, v) => { P.push(x, y, z); N.push(nx, ny, nz); C.push(...col); A.push(u, v, kind, seed); return nv++; };
  // vertical wall a -> b, outward normal (dz, -dx); u runs along the wall, v is height above the pad
  function wall(ax, az, bx, bz, y0, y1, u0 = 0) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 0.01 || y1 - y0 < 0.005) return u0;
    const nx = dz / len, nz = -dx / len;
    const a = vx(ax, y0, az, nx, 0, nz, u0, y0 - pad), b = vx(bx, y0, bz, nx, 0, nz, u0 + len, y0 - pad);
    const c = vx(bx, y1, bz, nx, 0, nz, u0 + len, y1 - pad), d = vx(ax, y1, az, nx, 0, nz, u0, y1 - pad);
    I.push(a, c, b, a, d, c);
    return u0 + len;
  }
  function walls(r, y0, y1, inward = false) {
    const n = r.length / 2;
    let u = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      u = inward ? wall(r[j * 2], r[j * 2 + 1], r[i * 2], r[i * 2 + 1], y0, y1, u) : wall(r[i * 2], r[i * 2 + 1], r[j * 2], r[j * 2 + 1], y0, y1, u);
    }
  }
  function htri(a, b, c, up) {
    const ux = P[b * 3] - P[a * 3], uz = P[b * 3 + 2] - P[a * 3 + 2], wx = P[c * 3] - P[a * 3], wz = P[c * 3 + 2] - P[a * 3 + 2];
    if ((uz * wx - ux * wz > 0) === up) I.push(a, b, c); else I.push(a, c, b);
  }
  function cap(r, y, up = true, holes = []) {
    const V = (q) => { const o = []; for (let i = 0; i < q.length; i += 2) o.push(new THREE.Vector2(q[i], q[i + 1])); return o; };
    const pts = V(r), hs = holes.map(V);
    const base = nv;
    for (const p of [pts, ...hs].flat()) vx(p.x, y, p.y, 0, up ? 1 : -1, 0, p.x, p.y);
    for (const t of THREE.ShapeUtils.triangulateShape(pts, hs)) htri(base + t[0], base + t[1], base + t[2], up);
  }
  // horizontal band between two rings with the same vertex count
  function band(o, i, y, up) {
    const n = o.length / 2;
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n, b = nv;
      for (const [r, q] of [[o, k], [o, m], [i, m], [i, k]]) vx(r[q * 2], y, r[q * 2 + 1], 0, up ? 1 : -1, 0, r[q * 2], r[q * 2 + 1]);
      htri(b, b + 1, b + 2, up); htri(b, b + 2, b + 3, up);
    }
  }
  // Miter offset of a ring by d (outward for a positive ring).
  function offset(r, d) {
    const n = r.length / 2, o = [];
    for (let i = 0; i < n; i++) {
      const p = (i + n - 1) % n, q = (i + 1) % n;
      let ax = r[i * 2] - r[p * 2], az = r[i * 2 + 1] - r[p * 2 + 1], bx = r[q * 2] - r[i * 2], bz = r[q * 2 + 1] - r[i * 2 + 1];
      const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1;
      ax /= la; az /= la; bx /= lb; bz /= lb;
      let nx = az + bz, nz = -ax - bx;
      const l = Math.hypot(nx, nz) || 1, cosh = (nx / l) * az + (nz / l) * -ax;
      nx /= l; nz /= l;
      const k = d / Math.max(0.35, cosh);
      o.push(r[i * 2] + nx * k, r[i * 2 + 1] + nz * k);
    }
    return o;
  }
  // Keep the part of a ring where f(x, z) >= 0 (Sutherland-Hodgman against one half-plane).
  function clip(r, f) {
    const n = r.length / 2, o = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1], fa = f(ax, az), fb = f(bx, bz);
      if (fa >= 0) o.push(ax, az);
      if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); o.push(ax + (bx - ax) * t, az + (bz - az) * t); }
    }
    return o;
  }
  // Axis-aligned box in a frame: centre (cx, cz), half sizes, heading h (radians, 0 = local x east).
  function obox(cx, cz, hw, hd, h, y0, y1, top = true, bottom = false) {
    const c = Math.cos(h), s = Math.sin(h), r = [];
    for (const [a, b] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]]) r.push(cx + a * c - b * s, cz + a * s + b * c);
    walls(r, y0, y1);
    if (top) cap(r, y1);
    if (bottom) cap(r, y0, false);
    return r;
  }
  // Low-poly blob (octahedron split once) for tree crowns and shrubs.
  function blob(cx, cy, cz, rx, ry, rz) {
    const V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    const F = [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [4, 3, 0], [1, 3, 4], [5, 3, 1], [0, 3, 5]];
    for (const [a, b, c] of F) {
      const m = (p, q) => { const x = (V[p][0] + V[q][0]) / 2, y = (V[p][1] + V[q][1]) / 2, z = (V[p][2] + V[q][2]) / 2, l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
      const pa = V[a], pb = V[b], pc = V[c], ab = m(a, b), bc = m(b, c), ca = m(c, a);
      for (const t of [[pa, ab, ca], [ab, pb, bc], [ca, bc, pc], [ab, bc, ca]]) {
        const base = nv;
        for (const p of t) {
          const jit = 0.9 + 0.2 * (((p[0] * 7.1 + p[1] * 3.7 + p[2] * 5.3 + cx) * 13.7) % 1 + 1) % 1;
          vx(cx + p[0] * rx * jit, cy + p[1] * ry * jit, cz + p[2] * rz * jit, p[0], p[1], p[2], cx + p[0], cy + p[1]);
        }
        I.push(base, base + 1, base + 2);
      }
    }
  }
  const C2 = ctx.collide;
  const poly = (r, top, bottom, id, holes) => C2.addPolygon(new Float32Array(r), { top, bottom, id: `wm_provisions:${id}`, holes: holes ? holes.map((h) => new Float32Array(h)) : undefined });
  const treeless = (r) => ctx.treeless && ctx.treeless.push(new Float32Array(r));
  const pads = {};
  // Positive quad off a ring edge a -> b, from t0 to t1 along it, reaching d out along the outward normal.
  function strip(ax, az, bx, bz, d, t0 = 0, t1 = 1) {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), nx = dz / l, nz = -dx / l;
    const p0 = [ax + dx * t0, az + dz * t0], p1 = [ax + dx * t1, az + dz * t1];
    return [p0[0], p0[1], p0[0] + nx * d, p0[1] + nz * d, p1[0] + nx * d, p1[1] + nz * d, p1[0], p1[1]];
  }
  // Mesh railing a -> b (both faces, 1.05 m high from y) with a solid collider; uses the current style.
  function rail(ax, az, bx, bz, y) {
    const l = Math.hypot(bx - ax, bz - az);
    if (l < 0.05) return;
    wall(ax, az, bx, bz, y, y + 1.05); wall(bx, bz, ax, az, y, y + 1.05);
    C2.addBox((ax + bx) / 2, (az + bz) / 2, 0.06, l / 2, Math.atan2(bx - ax, bz - az), { top: y + 1.05, bottom: y - 0.5, id: 'wm_provisions:rail', walkable: false });
  }
  // Cantilevered steel canopies (0.22 m slabs) on the long walls of a ring that pass a facing test.
  function canopies(r, test, padOf, h, d) {
    const n = r.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1];
      const l = Math.hypot(bx - ax, bz - az);
      if (l < 8 || !test((bz - az) / l, -(bx - ax) / l)) continue;
      pad = padOf((ax + bx) / 2, (az + bz) / 2);
      const y = pad + h, q = strip(ax, az, bx, bz, d, 1 / l, 1 - 1 / l);
      walls(q, y - 0.22, y); cap(q, y); cap(q, y - 0.22, false);
    }
  }

  // A building block: walls from 2 m under the lowest ground to a parapet, a coping band, roof and inner parapet face.
  function block(r, h, k, hex, s, id, coping = '#A49A8C', par = 0.8, padY = null) {
    const st = T.ringStats(new Float32Array(r));
    pad = padY ?? st.median;
    const y0 = ringMin(r) - 2, top = pad + h;
    style(k, hex, s); walls(r, y0, top + par - 0.3);
    style(PLAIN, coping); walls(r, top + par - 0.3, top + par);
    const inner = offset(r, -0.3);
    walls(inner, top, top + par, true);
    band(r, inner, top + par, true);
    style(ROOF, '#A9A69F', s); cap(inner, top);
    poly(r, top, y0, id);
    pads[id] = pad;
    return { pad, top, y0 };
  }

  // ================================================================ White Provision
  // Cut the outline with half-planes one at a time (each f(x, z) >= 0 keeps a side).
  const cut = (r, ...fs) => fs.reduce(clip, r);
  const uMin = (a) => (x, z) => wu(x, z) - a, uMax = (b) => (x, z) => b - wu(x, z);
  const vMin = (a) => (x, z) => wv(x, z) - a, vMax = (b) => (x, z) => b - wv(x, z);
  const xMin = (a) => (x) => x - a, xMax = (b) => (x) => b - x, zMin = (a) => (x, z) => z - a, zMax = (b) => (x, z) => b - z;
  const WA = cut(WP, uMax(-29.5));
  const WBs = cut(WP, uMin(-29.5), uMax(8), vMin(1));
  const WBn = cut(WP, uMin(-29.5), uMax(8), vMax(1));
  // east of the notch: 4-storey brick, with the glass Room & Board box on the Howell Mill / 14th St corner
  const WC1 = cut(WP, uMin(8), xMax(-1356));
  const WC2 = cut(WP, xMin(-1356), zMax(-1260));
  const WD = cut(WP, xMin(-1356), zMin(-1260));
  block(WA, 13.2, BRICK, '#8C7A6A', 0.13, 'wp-west');
  block(WBs, 13.4, BRICK, '#8A7663', 0.29, 'wp-front');   // shopfront and two full floors
  const tw = block(WBn, 24.2, TOWER, '#7C4433', 0.47, 'wp-tower', '#9C8E7E', 1.0);
  // The footbridge lands on a terrace along the 4-storey block's north face at the market's floor level, which is
  // also Howell Mill's grade: both halves of the block keep their main floor at that level (on the rail side the
  // lower storey shows as a brick base under it).
  const mkPad = T.ringStats(new Float32Array(MK)).median, deckY = Math.max(mkPad + 0.05, 10.3);
  const eastPad = (r) => Math.max(T.ringStats(new Float32Array(r)).median, deckY - 0.05);
  block(WC1, 17.8, BRICK, '#80604E', 0.61, 'wp-east', undefined, undefined, eastPad(WC1));
  block(WC2, 17.8, BRICK, '#80604E', 0.64, 'wp-east2', undefined, undefined, eastPad(WC2));
  // the terrace: brick retaining wall over the cut, pavers on top, railed except where the bridge lands
  {
    const ax = -1376.5, az = -1263.9, bx = -1336.3, bz = -1283.0, d = 3.5;
    // it runs 1.5 m past the building's corner to meet the Howell Mill road bridge's sidewalk
    const terr = strip(ax, az, bx, bz, d, 0, 1 + 1.5 / Math.hypot(bx - ax, bz - az)), yT = deckY + 0.04;
    style(MARKET, '#7E4636', 0.93); walls(terr, ringMin(terr) - 2, yT);
    style(PAVE, '#A8A196', 0.65); cap(terr, yT);
    poly(terr, yT, ringMin(terr) - 2, 'wp-terrace');
    treeless(offset(terr, 0.5));
    // outer edge from terr[2..3] to terr[4..5]; the bridge's sides cross it at x = BR_S.x -/+ (BR_W / 2 + 0.1)
    const [ox, oz, qx, qz] = [terr[2], terr[3], terr[4], terr[5]];
    const atX = (x) => [x, oz + (qz - oz) * (x - ox) / (qx - ox)];
    style(MESH, '#2E2C2A', 0.45);
    const g0 = atX(BR_S[0] - BR_W / 2 - 0.1), g1 = atX(BR_S[0] + BR_W / 2 + 0.1);
    rail(ox, oz, g0[0], g0[1], yT); rail(g1[0], g1[1], qx, qz, yT);
    rail(terr[0], terr[1], ox, oz, yT);   // the west end, over the drop beside the tower
  }
  block(WD, 16.2, GLASS, '#BDB7AC', 0.83, 'wp-glass', '#C9C4BA', 0.6);
  // tower stair and lift penthouse
  {
    const [cx, cz] = wp(-6, -9);
    pad = tw.pad; style(PLAIN, '#7C4433', 0.5);
    obox(cx, cz, 5, 3.5, WT, tw.top, tw.top + 3.6);
  }
  // shopfront canopies along the south face (black steel, cantilevered from the wall over the shopfronts)
  style(STEEL, '#2B2B2C', 0.2);
  canopies(WP, (nx, nz) => nz > 0.8, (x, z) => { const u = wu(x, z); return pads[u < -29.5 ? 'wp-west' : u < 8 ? 'wp-front' : x < -1356 ? 'wp-east' : 'wp-glass']; }, 4.45, 2.2);

  // ================================================================ Westside Urban Market
  {
    const st = T.ringStats(new Float32Array(MK));
    pad = st.median;
    const y0 = ringMin(MK) - 2, h = 9.6, top = pad + h;
    style(MARKET, '#8A4B36', 0.21); walls(MK, y0, top + 0.5);
    walls(MK_HOLE, pad - 0.5, top + 0.5);   // courtyard faces (the hole ring winds the other way, so they face in)
    style(PLAIN, '#A49A8C'); walls(MK, top + 0.5, top + 0.8); walls(MK_HOLE, top + 0.5, top + 0.8);
    const inner = offset(MK, -0.3);
    walls(inner, top, top + 0.8, true);
    band(MK, inner, top + 0.8, true);
    // the hole: parapet inner face and top band, ring offset into the roof
    const hIn = offset(MK_HOLE, -0.3);
    walls(hIn, top, top + 0.8, true);
    band(MK_HOLE, hIn, top + 0.8, true);
    style(ROOF, '#ADA9A1', 0.4); cap(inner, top, true, [hIn]);
    // courtyard floor: pavers, with a tree
    style(PAVE, '#9A6A55', 0.3); cap(MK_HOLE, pad + 0.04);
    poly(MK, top, y0, 'market', [MK_HOLE]);
    pads.market = pad;
    // rooftop units
    style(PLAIN, '#9C9C98');
    for (const [x, z] of [[-1392, -1340], [-1360, -1345], [-1395, -1312]]) obox(x, z, 2.2, 1.6, 0, top, top + 1.6);
    // covered patio on the south side, over the cut: steel canopy on posts
    {
      // the wall from the market's south-east corner to the west (ring order), patio on its west 70 %
      const yP = pad + 3.8, a = [-1372.8, -1310.0], b = [-1390.6, -1301.3], T0 = 0.3;
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = dz / l, nz = -dx / l;   // outward (south)
      const r = strip(a[0], a[1], b[0], b[1], 4.2, T0, 1);
      style(STEEL, '#2A2A2B', 0.4); walls(r, yP - 0.3, yP); cap(r, yP); cap(r, yP - 0.3, false);
      // patio deck: a raised terrace on a brick retaining wall
      const deck = strip(a[0], a[1], b[0], b[1], 4.4, T0, 1);
      style(MARKET, '#7E4636', 0.9); walls(deck, ringMin(deck) - 2, pad + 0.05);
      style(PAVE, '#A8A196', 0.6); cap(deck, pad + 0.05);
      poly(deck, pad + 0.05, ringMin(deck) - 2, 'patio');
      treeless(offset(deck, 0.5));
      style(STEEL, '#2A2A2B', 0.4);
      for (let t = T0 + 0.04; t < 1; t += 0.22) {
        const px = a[0] + dx * t + nx * 3.9, pz = a[1] + dz * t + nz * 3.9;
        obox(px, pz, 0.1, 0.1, 0, pad + 0.05, yP - 0.3, false);
        C2.addCircle(px, pz, 0.15, { top: yP, bottom: pad, id: 'wm_provisions:patio-post', walkable: false });
      }
      // railing along the terrace edge and across both open ends (mesh panels)
      style(MESH, '#6E3A22', 0.4);
      const w0 = [a[0] + dx * (T0 + 0.01), a[1] + dz * (T0 + 0.01)], w1 = [b[0] - dx * 0.01, b[1] - dz * 0.01];
      const e0 = [w0[0] + nx * 4.35, w0[1] + nz * 4.35], e1 = [w1[0] + nx * 4.35, w1[1] + nz * 4.35];
      rail(e0[0], e0[1], e1[0], e1[1], pad + 0.05);
      rail(w0[0], w0[1], e0[0], e0[1], pad + 0.05); rail(e1[0], e1[1], w1[0], w1[1], pad + 0.05);
    }
  }
  block(MK_N, 10.4, MARKET, '#8C4E38', 0.55, 'market-north');
  block(MK_W1, 8.2, MARKET, '#D9D4C9', 0.71, 'market-w1', '#B9B3A8');
  block(MK_W2, 8.6, MARKET, '#C6B396', 0.33, 'market-w2', '#A99A82');
  // steel canopies on the shopfronts facing the parking lot (east faces of the west buildings)
  style(STEEL, '#272728', 0.6);
  canopies(MK_W1, (nx) => nx > 0.75, () => pads['market-w1'], 3.6, 2.4);
  canopies(MK_W2, (nx) => nx > 0.75, () => pads['market-w2'], 3.6, 2.4);
  canopies(MK_N, (nx) => nx > 0.75, () => pads['market-north'], 4.0, 2.0);

  // ================================================================ footbridge over the tracks
  // deckY (set above): about 7 m over the rails in the cut
  {
    const [nx0, nz0] = BR_N, [sx0, sz0] = BR_S;
    const dx = sx0 - nx0, dz = sz0 - nz0, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, px = -uz, pz = ux;   // along, across
    const at = (t, s) => [nx0 + ux * t + px * s, nz0 + uz * t + pz * s];
    const camber = (t) => 0.9 * Math.sin(Math.PI * t / L);
    const hw = BR_W / 2, SEG = 12;
    pad = deckY;
    // deck slab: concrete top, steel edge girders under it
    for (let k = 0; k < SEG; k++) {
      const t0 = L * k / SEG, t1 = L * (k + 1) / SEG, y0 = deckY + camber(t0), y1 = deckY + camber(t1);
      const a = at(t0, -hw), b = at(t1, -hw), c = at(t1, hw), d = at(t0, hw);
      style(PLAIN, '#C9C6BE', 0.8);   // smooth light concrete
      let q = nv;
      vx(a[0], y0, a[1], 0, 1, 0, a[0], a[1]); vx(b[0], y1, b[1], 0, 1, 0, b[0], b[1]); vx(c[0], y1, c[1], 0, 1, 0, c[0], c[1]); vx(d[0], y0, d[1], 0, 1, 0, d[0], d[1]);
      htri(q, q + 1, q + 2, true); htri(q, q + 2, q + 3, true);
      style(STEEL, '#7A3E24', 0.3);
      for (const s of [-1, 1]) {   // girder faces (outer side, 0.9 deep) and the soffit
        const e0 = at(t0, s * hw), e1 = at(t1, s * hw);
        q = nv;
        const nX = px * s, nZ = pz * s;
        vx(e0[0], y0 + 0.02, e0[1], nX, 0, nZ, t0, 0); vx(e1[0], y1 + 0.02, e1[1], nX, 0, nZ, t1, 0);
        vx(e1[0], y1 - 0.9, e1[1], nX, 0, nZ, t1, -0.9); vx(e0[0], y0 - 0.9, e0[1], nX, 0, nZ, t0, -0.9);
        if (s < 0) I.push(q, q + 1, q + 2, q, q + 2, q + 3); else I.push(q, q + 2, q + 1, q, q + 3, q + 2);
      }
      q = nv;
      vx(a[0], y0 - 0.9, a[1], 0, -1, 0, 0, 0); vx(b[0], y1 - 0.9, b[1], 0, -1, 0, 0, 0); vx(c[0], y1 - 0.9, c[1], 0, -1, 0, 0, 0); vx(d[0], y0 - 0.9, d[1], 0, -1, 0, 0, 0);
      htri(q, q + 1, q + 2, false); htri(q, q + 2, q + 3, false);
    }
    // pony trusses: bottom chord on the deck edge, a curved top chord, posts every L / SEG, mesh panels between
    for (const s of [-1, 1]) {
      const so = s * (hw - 0.12);
      style(STEEL, '#7E4026', 0.55);
      for (let k = 0; k < SEG; k++) {
        const t0 = L * k / SEG, t1 = L * (k + 1) / SEG;
        const r0 = 1.25 + 0.35 * Math.sin(Math.PI * t0 / L), r1 = 1.25 + 0.35 * Math.sin(Math.PI * t1 / L);
        const a = at(t0, so), b = at(t1, so);
        // top chord: a 0.22 m square tube between the post tops
        const ya = deckY + camber(t0) + r0, yb = deckY + camber(t1) + r1;
        for (const [o0, o1] of [[-0.11, 0.11]]) {
          const A0 = at(t0, so + o0), A1 = at(t0, so + o1), B0 = at(t1, so + o0), B1 = at(t1, so + o1);
          let q = nv;   // top
          vx(A0[0], ya, A0[1], 0, 1, 0, 0, 0); vx(B0[0], yb, B0[1], 0, 1, 0, 0, 0); vx(B1[0], yb, B1[1], 0, 1, 0, 0, 0); vx(A1[0], ya, A1[1], 0, 1, 0, 0, 0);
          htri(q, q + 1, q + 2, true); htri(q, q + 2, q + 3, true);
          for (const [P0, P1, sg] of [[A0, B0, -1], [A1, B1, 1]]) {
            q = nv;
            vx(P0[0], ya, P0[1], px * sg, 0, pz * sg, t0, 1); vx(P1[0], yb, P1[1], px * sg, 0, pz * sg, t1, 1);
            vx(P1[0], yb - 0.22, P1[1], px * sg, 0, pz * sg, t1, 0); vx(P0[0], ya - 0.22, P0[1], px * sg, 0, pz * sg, t0, 0);
            if (sg < 0) I.push(q, q + 1, q + 2, q, q + 2, q + 3); else I.push(q, q + 2, q + 1, q, q + 3, q + 2);
          }
          q = nv;   // underside
          vx(A0[0], ya - 0.22, A0[1], 0, -1, 0, 0, 0); vx(B0[0], yb - 0.22, B0[1], 0, -1, 0, 0, 0); vx(B1[0], yb - 0.22, B1[1], 0, -1, 0, 0, 0); vx(A1[0], ya - 0.22, A1[1], 0, -1, 0, 0, 0);
          htri(q, q + 1, q + 2, false); htri(q, q + 2, q + 3, false);
        }
        // post at t0 (and the last one at t1)
        for (const [t, rr] of k === SEG - 1 ? [[t0, r0], [t1, r1]] : [[t0, r0]]) {
          const [cx, cz] = at(t, so);
          obox(cx, cz, 0.09, 0.11, Math.atan2(uz, ux), deckY + camber(t), deckY + camber(t) + rr - 0.2, false);
        }
        // mesh panel (both faces), from the deck to just under the top chord
        style(MESH, '#7A3E24', 0.5);
        const ma = at(t0, so), mb = at(t1, so);
        let q = nv;
        const yA0 = deckY + camber(t0) + 0.02, yB0 = deckY + camber(t1) + 0.02;
        for (const sg of [1, -1]) {
          q = nv;
          vx(ma[0], yA0, ma[1], px * sg, 0, pz * sg, t0, 0); vx(mb[0], yB0, mb[1], px * sg, 0, pz * sg, t1, 0);
          vx(mb[0], yb - 0.22, mb[1], px * sg, 0, pz * sg, t1, yb - 0.22 - yB0); vx(ma[0], ya - 0.22, ma[1], px * sg, 0, pz * sg, t0, ya - 0.22 - yA0);
          if (sg < 0) I.push(q, q + 1, q + 2, q, q + 2, q + 3); else I.push(q, q + 2, q + 1, q, q + 3, q + 2);
        }
        // Warren web: one diagonal per panel, alternating, just outboard of the mesh
        style(STEEL, '#7E4026', 0.55);
        {
          // a 0.14 m-deep bar (cut vertically, so it keeps its depth at this shallow angle)
          const sd = so + s * 0.06, dh = 0.14;
          const [tb, tt, yb0, yt0] = k % 2 === 0 ? [t0, t1, yA0, yb - 0.22] : [t1, t0, yB0, ya - 0.22];
          const B = at(tb, sd), U = at(tt, sd), flip = tt < tb;
          for (const sg of [1, -1]) {
            q = nv;
            const nX = px * sg, nZ = pz * sg;
            vx(B[0], yb0, B[1], nX, 0, nZ, 0, 0); vx(U[0], yt0 - dh, U[1], nX, 0, nZ, 0, 0);
            vx(U[0], yt0, U[1], nX, 0, nZ, 0, 0); vx(B[0], yb0 + dh, B[1], nX, 0, nZ, 0, 0);
            if ((sg < 0) !== flip) I.push(q, q + 1, q + 2, q, q + 2, q + 3); else I.push(q, q + 2, q + 1, q, q + 3, q + 2);
          }
        }
      }
    }
    // two steel bents in the cut, clear of the tracks (rails at about z -1283 and -1288 under the deck)
    style(STEEL, '#6E3A22', 0.7);
    for (const zc of [-1277.5, -1295.5]) {
      const t = (zc - nz0) / uz, yT = deckY + camber(t) - 0.9;
      for (const s of [-1, 1]) {
        const [cx, cz] = at(t, s * (hw - 0.3));
        const g = gLow(cx, cz) - 2;
        obox(cx, cz, 0.25, 0.25, Math.atan2(uz, ux), g, yT, false);
        C2.addCircle(cx, cz, 0.35, { top: yT, bottom: g, id: 'wm_provisions:bridge-pier', walkable: false });
      }
      const [cx, cz] = at(t, 0);
      obox(cx, cz, 0.35, hw + 0.15, Math.atan2(uz, ux), yT - 0.6, yT, false, true);
      // concrete footings
      style(PLAIN, '#A7A39A', 0.2);
      for (const s of [-1, 1]) { const [fx, fz] = at(t, s * (hw - 0.3)); const g = gTop(fx, fz); obox(fx, fz, 0.55, 0.55, 0, gLow(fx, fz) - 2, g + 0.3); }
      style(STEEL, '#6E3A22', 0.7);
    }
    // north landing: a brick terrace along the market's south side and up its east side to Howell Mill, where the
    // ground comes up to deck level; railed over the drop into the cut
    {
      const yL = deckY + 0.04;
      for (const land of [rect(-1375.4, -1343.5, -1320.5, -1309.0), rect(-1351.0, -1343.5, -1334.0, -1320.5)]) {
        style(MARKET, '#7E4636', 0.95); walls(land, ringMin(land) - 2, yL);
        style(PAVE, '#A8A196', 0.7); cap(land, yL);
        poly(land, yL, ringMin(land) - 2, 'bridge-landing');
        treeless(offset(land, 0.5));
      }
      style(MESH, '#2E2C2A', 0.45);
      rail(BR_N[0] + hw + 0.1, -1309.06, -1343.56, -1309.06, yL);
      rail(-1343.56, -1309.06, -1343.56, -1330.0, yL);
    }
    // walkable deck: one collider per segment at its mid height, so it follows the camber in steps of 0.25 m or less
    for (let k = 0; k < SEG; k++) {
      const t0 = L * k / SEG, t1 = L * (k + 1) / SEG, y = deckY + camber((t0 + t1) / 2) + 0.01;
      poly([...at(t0, -hw), ...at(t1, -hw), ...at(t1, hw), ...at(t0, hw)], y, y - 1.2, 'bridge-deck');
    }
    const deckRing = [...at(0, -hw), ...at(L, -hw), ...at(L, hw), ...at(0, hw)];
    for (const s of [-1, 1]) {
      const [a0, a1] = at(0, s * (hw - 0.12)), [b0, b1] = at(L, s * (hw - 0.12));
      C2.addBox((a0 + b0) / 2, (a1 + b1) / 2, 0.12, L / 2, Math.atan2(ux, uz), { top: deckY + 2.6, bottom: deckY, id: 'wm_provisions:bridge-rail', walkable: false });
    }
    treeless(offset(deckRing, 1.5));
  }

  // ================================================================ Howell Mill west sidewalk, trees, planters, lamps
  const props = [];
  {
    const runs = [[-1205, -1283], [-1336, -1440]];   // south of the road bridge, north of it
    for (const [zA, zB] of runs) {
      const steps = Math.ceil((zA - zB) / 4);
      const row = [];
      for (let k = 0; k <= steps; k++) {
        const z = zA + (zB - zA) * k / steps, x = hmX(z), hw = hmHW(z);
        // curb line, back of walk (held off White Provision's east wall, which runs (-1334.3, -1234.5) -> (-1336.3, -1283))
        const xa = x - hw, wx = -1334.3 + (-2.0) * (z + 1234.5) / (-48.5);
        let xb = x - hw - 3.4;
        if (z < -1234.5 && z > -1283.5) xb = Math.max(xb, wx + 0.05);
        row.push([xa, xb, z]);
      }
      // slab top: the higher of the two terrain meshes plus 5 cm, rising to a 12 cm curb face on the road side
      const tops = row.map(([xa, xb, z]) => Math.max(gTop(xa, z), gTop((xa + xb) / 2, z), gTop(xb, z)) + 0.12);
      pad = 0;
      style(PAVE, '#9C5E48', 0.15);
      for (let k = 0; k < row.length - 1; k++) {
        const [a0, b0, z0] = row[k], [a1, b1, z1] = row[k + 1], y0 = tops[k], y1 = tops[k + 1];
        const q = nv;
        vx(a0, y0, z0, 0, 1, 0, a0, z0); vx(a1, y1, z1, 0, 1, 0, a1, z1); vx(b1, y1, z1, 0, 1, 0, b1, z1); vx(b0, y0, z0, 0, 1, 0, b0, z0);
        htri(q, q + 1, q + 2, true); htri(q, q + 2, q + 3, true);
        poly([b0, z0, b1, z1, a1, z1, a0, z0], Math.max(y0, y1), Math.min(y0, y1) - 1, 'walk');
      }
      // curb face (granite) and back face, down to below the ground
      style(PLAIN, '#B3AEA4', 0.1);
      for (let k = 0; k < row.length - 1; k++) {
        const [a0, b0, z0] = row[k], [a1, b1, z1] = row[k + 1];
        const g0 = Math.min(gLow(a0, z0), gLow(a1, z1)) - 0.3, g1 = Math.min(gLow(b0, z0), gLow(b1, z1)) - 0.3;
        // road side faces east (+x): wall from (a1) to (a0) when z decreases northward
        let q = nv;
        vx(a0, tops[k], z0, 1, 0, 0, 0, 0); vx(a1, tops[k + 1], z1, 1, 0, 0, 0, 0); vx(a1, g0, z1, 1, 0, 0, 0, 0); vx(a0, g0, z0, 1, 0, 0, 0, 0);
        I.push(q, q + 2, q + 1, q, q + 3, q + 2);
        q = nv;
        vx(b0, tops[k], z0, -1, 0, 0, 0, 0); vx(b1, tops[k + 1], z1, -1, 0, 0, 0, 0); vx(b1, g1, z1, -1, 0, 0, 0, 0); vx(b0, g1, z0, -1, 0, 0, 0, 0);
        I.push(q, q + 1, q + 2, q, q + 2, q + 3);
      }
      // end faces
      for (const [k, sgn] of [[0, 1], [row.length - 1, -1]]) {
        const [a, b, z] = row[k], g = Math.min(gLow(a, z), gLow(b, z)) - 0.3, ny = zA > zB ? sgn : -sgn;
        const q = nv;
        vx(a, tops[k], z, 0, 0, ny, 0, 0); vx(b, tops[k], z, 0, 0, ny, 0, 0); vx(b, g, z, 0, 0, ny, 0, 0); vx(a, g, z, 0, 0, ny, 0, 0);
        if (ny > 0) I.push(q, q + 1, q + 2, q, q + 2, q + 3); else I.push(q, q + 2, q + 1, q, q + 3, q + 2);
      }
      treeless([...row.flatMap(([xa, , z]) => [xa + 0.3, z]), ...row.slice().reverse().flatMap(([, xb, z]) => [xb - 0.3, z])]);
      // trees, planters and lamps along the curb
      for (let k = 2; k < row.length - 1; k += 3) {
        const [xa, , z] = row[k], y = tops[k], x = xa - 1.1;
        const slot = Math.round(k / 3) % 4;
        // beside White Provision the walk is too narrow for a crown: planters there
        const narrow = z < -1230 && z > -1287;
        props.push([slot === 1 ? 'lamp' : slot === 3 || narrow ? 'planter' : 'tree', x, z, y]);
      }
    }
  }
  // the market courtyard tree and a few trees on White Provision's south walk
  props.push(['tree', -1379, -1328, pads.market + 0.04]);
  for (const [u, vv] of [[-40, 25.8], [-20, 26.3], [-9, 25.6], [20, 32.0]]) {
    const [x, z] = wp(u, vv);
    props.push(['tree', x, z, gTop(x, z) + 0.02]);
  }
  for (const [k, x, z, y] of props) {
    if (k === 'tree') {
      style(PLAIN, '#5A4A3C', (x * 0.37) % 1);
      pad = y;
      obox(x, z, 0.14, 0.14, 0.4, gLow(x, z) - 0.5, y + 3.2, false);
      // tree pit grate
      style(STEEL, '#3A3936', 0.1); obox(x, z, 0.7, 0.7, 0, y - 0.05, y + 0.015, true);
      style(GREEN, '#557A32', (x * 0.13 + z * 0.07) % 1);
      blob(x, y + 4.6, z, 2.3, 1.9, 2.3);
      blob(x + 0.6, y + 5.6, z - 0.4, 1.5, 1.3, 1.5);
      C2.addCircle(x, z, 0.25, { top: y + 3, bottom: y - 1, id: 'wm_provisions:tree', walkable: false });
    } else if (k === 'lamp') {
      style(STEEL, '#1E1F20', 0.3);
      pad = y;
      obox(x, z, 0.18, 0.18, 0, gLow(x, z) - 0.5, y + 0.5);
      obox(x, z, 0.07, 0.07, 0, y + 0.5, y + 4.3, false);
      obox(x, z, 0.24, 0.24, 0, y + 4.95, y + 5.1);   // lantern roof
      style(LED, '#FFD9A0', 0.5); obox(x, z, 0.18, 0.18, 0, y + 4.3, y + 4.95, false, true);
      C2.addCircle(x, z, 0.2, { top: y + 5, bottom: y - 1, id: 'wm_provisions:lamp', walkable: false });
    } else {
      style(PLAIN, '#B9B3A7', 0.4);
      pad = y;
      obox(x, z, 0.65, 0.65, 0, gLow(x, z) - 0.3, y + 0.6);
      style(GREEN, '#4F7230', (x * 0.21) % 1);
      blob(x, y + 0.95, z, 0.7, 0.55, 0.7);
      C2.addCircle(x, z, 0.7, { top: y + 0.6, bottom: y - 1, id: 'wm_provisions:planter' });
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
  mesh.name = 'wm_provisions';
  mesh.matrixAutoUpdate = false;
  const group = new THREE.Group();
  group.add(mesh);
  ctx.castShadow(mesh);
  treeless(WP); treeless(MK); treeless(MK_N); treeless(MK_W1); treeless(MK_W2);

  // ------------------------------------------------------------------ painted and lettered signs (one cut-out atlas)
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center';
  g.font = 'bold 118px Georgia, "Times New Roman", serif';
  g.fillText('WHITE', 512, 64);
  g.font = 'bold 76px Helvetica, Arial, sans-serif';
  g.fillText('WESTSIDE PROVISIONS', 512, 192);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  const SP = [], SC = [], SG = [], ST = [], SN = [], SI = [];
  let sn = 0;
  // quad on a wall a -> b (outward normal (dz, -dx)), centred at t (0..1), w wide, y0..y1, atlas rows v0..v1, 4 cm proud
  function sign(ax, az, bx, bz, t, w, y0, y1, v0, v1, hex, glow) {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), nx = dz / l, nz = -dx / l, o = 0.04;
    const c = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);
    const t0 = t - w / 2 / l, t1 = t + w / 2 / l;
    const pt = (s, y) => [ax + dx * s + nx * o, y, az + dz * s + nz * o];
    // facing the wall, end b is on the viewer's left, so the text runs from t1 (left) to t0
    for (const [p, uv] of [[pt(t1, y0), [0, v0]], [pt(t0, y0), [1, v0]], [pt(t0, y1), [1, v1]], [pt(t1, y1), [0, v1]]]) {
      SP.push(...p); SC.push(...c); SG.push(glow); ST.push(...uv); SN.push(nx, 0, nz);
    }
    SI.push(sn + 1, sn + 3, sn, sn + 1, sn + 2, sn + 3);
    sn += 4;
  }
  {
    // WHITE: painted at the top of the tower's north face (the edge of WBn facing the tracks), seen from the bridge
    let best = -1, bl = 0;
    const n = WBn.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, dx = WBn[j * 2] - WBn[i * 2], dz = WBn[j * 2 + 1] - WBn[i * 2 + 1], l = Math.hypot(dx, dz);
      if (-dx / l < -0.8 && l > bl) { bl = l; best = i; }
    }
    if (best >= 0) {
      const j = (best + 1) % n;
      sign(WBn[best * 2], WBn[best * 2 + 1], WBn[j * 2], WBn[j * 2 + 1], 0.42, 14, tw.top - 3.4, tw.top - 0.6, 0.5, 1, '#ECE6DA', 0);
    }
    // WESTSIDE PROVISIONS over the passage on the south face
    const pf = pads['wp-front'];
    sign(-1365.0, -1229.1, -1403.2, -1212.6, 0.2, 9, pf + 5.0, pf + 5.9, 0, 0.5, '#E9C98A', 1);   // ring edge, south face of WBs
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3));
  sg.setAttribute('normal', new THREE.Float32BufferAttribute(SN, 3));
  sg.setAttribute('color', new THREE.Float32BufferAttribute(SC, 3));
  sg.setAttribute('aG', new THREE.Float32BufferAttribute(SG, 1));
  sg.setAttribute('aT', new THREE.Float32BufferAttribute(ST, 2));
  sg.setIndex(SI);
  sg.computeBoundingSphere();
  const signs = new THREE.Mesh(sg, ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec2 aT; attribute float aG; varying vec2 vT; varying float vGlow;',
    vertexMain: 'vT = aT; vGlow = aG; vColor = pow(vColor, vec3(2.2));',
    fragmentPars: 'uniform sampler2D uSign; varying vec2 vT; varying float vGlow;',
    fragmentMain: /* glsl */ `
float a = texture(uSign, vT).r;
if (a < 0.45) discard;
albedo = vColor * (0.82 + 0.25 * vnoise(vWorld.xy * 1.7 + vWorld.z));
emissive += vColor * 0.9 * vGlow * uNight;`,
    uniforms: { uSign: { value: tex } },
  }));
  signs.name = 'wm_provisions:signs';
  signs.matrixAutoUpdate = false;
  group.add(signs);
  return group;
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
vec3 sky(float v) { return mix(uHorizon, uSkyMid, clamp(v / 60.0, 0.0, 1.0)); }`,
    fragmentMain: /* glsl */ `
float u = vW.x, v = vW.y, seed = vW.w;
int k = int(vW.z + 0.5);
float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4);
float winM = 0.0, avgW = 0.0, litShare = 0.45, glow = 1.0;
vec2 cell = vec2(0.0);
vec3 wallC = vColor;
float brickN = 0.9 + 0.12 * vnoise(vec2(u * 0.9, v * 1.3) + seed * 40.0) + 0.06 * (hash2(floor(vec2(u / 0.4, v / 0.15)) + seed * 91.0) - 0.5) * smoothstep(0.08, 0.02, max(au, av));
if (k == 1 || k == 2 || k == 4) {
  // ---- brick walls: 1 = big black steel windows (White Provision), 2 = punched windows (the tower),
  //      4 = market (taller shopfronts, few upper windows). Ground floor glazed shopfronts; below the pad, plain base.
  bool tw = k == 2, mk = k == 4;
  float bw = tw ? 3.2 : mk ? 6.5 : 4.4, fh = tw ? 3.9 : mk ? 4.6 : 4.3, gh = mk ? 4.3 : 4.6;
  vec3 brick = wallC * brickN;
  vec3 c = brick;
  if (v < 0.0) {
    c = brick * 0.82;                                                     // exposed foundation on the low side
    c = mix(c, vec3(0.42, 0.40, 0.37), inside(v, -0.45, 0.0, av));        // concrete water table
  } else if (v < gh) {
    // shopfronts: black steel frames, mullions 1.5 m, a transom at 3.2 m, brick piers between bays
    float bi = floor(u / bw), fx = u - bi * bw;
    cell = vec2(bi + floor(seed * 211.0), 0.0);
    float pier = 1.0 - inside(fx, 0.55, bw - 0.55, au);
    float gl = inside(v, 0.25, gh - 0.55, av) * (1.0 - pier);
    vec3 glass = vec3(0.05, 0.065, 0.07) * (0.8 + 0.4 * hash2(cell)) + sky(v) * 0.12;
    float mul = max(thin(abs(fract((fx - 0.55) / 1.5 + 0.5) - 0.5) * 1.5, 0.05, au), thin(abs(v - 3.2), 0.05, av));
    c = mix(brick, mix(glass, vec3(0.06), mul), gl);
    if (mk) c = mix(c, brick * 0.75, inside(v, gh - 0.5, gh, av));
    winM = gl * (1.0 - mul); avgW = 0.6; litShare = 0.85; glow = 1.25;
  } else {
    float bi = floor(u / bw), fi = floor((v - gh) / fh), fx = u - bi * bw, fy = v - gh - fi * fh;
    cell = vec2(bi + floor(seed * 211.0), fi + 1.0);
    float h = hash2(cell);
    float wx0 = tw ? 0.85 : mk ? 2.2 : 0.6, wy0 = tw ? 0.9 : mk ? 1.2 : 0.75, wy1 = tw ? 0.75 : mk ? 1.4 : 0.45;
    float win = inside(fx, wx0, bw - wx0, au) * inside(fy, wy0, fh - wy1, av);
    // the tower was cold storage: mostly blank brick, windows only in a few vertical stacks
    if (tw && hash2(vec2(bi + floor(seed * 211.0), 0.0) + 5.0) > 0.3) win = 0.0;
    vec3 glass = vec3(0.05, 0.07, 0.08) * (0.75 + 0.5 * h) + sky(v) * 0.14 * (0.5 + 0.5 * fy / fh);
    // steel window grid: panes 0.5 x 0.6 m with a darker frame, an opening hopper band in the middle
    float pane = max(thin(abs(fract((fx - wx0) / 0.5 + 0.5) - 0.5) * 0.5, 0.025, au), thin(abs(fract((fy - wy0) / 0.6 + 0.5) - 0.5) * 0.6, 0.025, av));
    pane *= tw ? 0.6 : 1.0;
    vec3 wc = mix(glass, vec3(0.05, 0.05, 0.05), pane * 0.85);
    // pier-and-spandrel: piers a touch lighter, a soldier course and a sill under each window
    vec3 b2 = brick * (1.0 + 0.08 * (1.0 - inside(fx, 0.3, bw - 0.3, au)));
    b2 = mix(b2, vec3(0.45, 0.43, 0.40), inside(fy, wy0 - 0.18, wy0, av) * inside(fx, wx0 - 0.1, bw - wx0 + 0.1, au));
    b2 = mix(b2, brick * 0.8, inside(fy, fh - wy1, fh - wy1 + 0.25, av) * inside(fx, wx0, bw - wx0, au));
    if (mk && hash2(cell + 3.0) < 0.35) win = 0.0;
    // white cast-stone band under the painted sign (the tower is 24.2 m over its pad)
    if (tw) { float band = inside(v, 20.0, 20.45, av); b2 = mix(b2, vec3(0.80, 0.78, 0.73), band); win *= 1.0 - band; }
    float fine = smoothstep(1.3, 4.0, min(bw / au, fh / av));
    float share = (bw - 2.0 * wx0) * (fh - wy0 - wy1) / (bw * fh);
    if (tw) share *= 0.3;
    vec3 avg = mix(brick, glass, share);
    c = mix(avg, mix(b2, wc, win), fine);
    winM = win * (1.0 - pane); avgW = share; litShare = tw ? 0.4 : 0.5;
  }
  albedo = c;
} else if (k == 3) {
  // ---- the glass box: light concrete frame 6 x 4.2 m, glazing with mullions every 1.5 m
  float bw = 6.0, fh = 4.2;
  float bi = floor(u / bw), fi = floor(max(v, 0.0) / fh), fx = u - bi * bw, fy = v - fi * fh;
  cell = vec2(bi + floor(seed * 97.0), fi);
  float fr = 1.0 - inside(fx, 0.35, bw - 0.35, au) * inside(fy, 0.6, fh, av);
  float mul = thin(abs(fract(fx / 1.5 + 0.5) - 0.5) * 1.5, 0.04, au);
  vec3 glass = vec3(0.07, 0.09, 0.10) * (0.8 + 0.35 * hash2(cell)) + sky(v) * 0.2;
  albedo = mix(mix(glass, vec3(0.08), mul), wallC * brickN, fr);
  if (v < 0.0) albedo = wallC * 0.8;
  winM = (1.0 - fr) * (1.0 - mul) * step(0.0, v); avgW = 0.75 * step(0.0, v); litShare = 0.7; glow = 1.1;
} else if (k == 7) {
  albedo = wallC * (0.88 + 0.18 * fbm3(vWorld.xz * 0.15 + seed * 40.0));
} else if (k == 8) {
  albedo = wallC * (0.65 + 0.55 * fbm3(vWorld.xz * 0.9 + vWorld.y * 0.7 + seed * 20.0));
} else if (k == 9) {
  albedo = wallC;
  emissive += wallC * 2.2 * uNight;
} else if (k == 11) {
  // ---- brick pavers (running bond, 0.2 x 0.1 m) in world x/z
  vec2 p = vWorld.xz;
  float row = floor(p.y / 0.1), off = mod(row, 2.0) * 0.1;
  float aw = max(fwidth(p.x), 1e-4);
  float mort = max(thin(abs(fract((p.x + off) / 0.2 + 0.5) - 0.5) * 0.2, 0.008, aw), thin(abs(fract(p.y / 0.1 + 0.5) - 0.5) * 0.1, 0.008, aw));
  float fine = smoothstep(0.05, 0.01, aw);
  vec3 b = wallC * (0.85 + 0.25 * hash2(vec2(floor((p.x + off) / 0.2), row) + seed * 50.0));
  albedo = mix(wallC * (0.95 + 0.1 * vnoise(p * 0.5)), mix(b, wallC * 1.25, mort * 0.7), fine);
} else if (k == 12) {
  // ---- weathering steel / painted steel
  albedo = wallC * (0.82 + 0.3 * vnoise(vWorld.xz * 2.1 + vWorld.y * 1.7 + seed * 30.0));
} else if (k == 13) {
  // ---- woven mesh panel: diamond lattice, see-through
  float d1 = abs(fract((u + v) / 0.16) - 0.5), d2 = abs(fract((u - v) / 0.16) - 0.5);
  float aw = max(fwidth((u + v) / 0.16), 1e-4);
  float wire = max(1.0 - smoothstep(0.08, 0.08 + aw, d1), 1.0 - smoothstep(0.08, 0.08 + aw, d2));
  float far = smoothstep(0.3, 0.9, aw);
  if (max(wire, far * 0.5) < 0.5 && hash2(floor(gl_FragCoord.xy)) > far * 0.6) discard;
  albedo = wallC * (0.85 + 0.2 * vnoise(vWorld.xz * 3.0));
} else {
  albedo = wallC * (0.93 + 0.12 * vnoise(vWorld.xz * 0.3 + vWorld.y * 0.2));
}
// night: a share of windows lit warm; far away a dim average
if (avgW > 0.0) {
  float lit = step(hash2b(cell * 1.37 + 11.0), litShare);
  float hw = hash2(cell + 7.0);
  vec3 wc = mix(vec3(1.0, 0.55, 0.24), vec3(1.0, 0.76, 0.47), hw) * (0.4 + 0.4 * hash2(cell + 23.0));
  float fineN = smoothstep(1.2, 3.5, min(3.0 / au, 3.2 / av));
  emissive += wc * glow * mix(litShare * 0.45 * avgW, lit * winM, fineN) * uNight;
}`,
  });
}
