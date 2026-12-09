// The Interlock (West Midtown): S.J. Collins' mixed-use block at Howell Mill Rd and 14th St (phase one, 2021) and
// Interlock Tower on Northside Dr at 11th St (phase two, 2024).
// Sources (viewed): OSM ways w1135031681/2/3 (deck, Bellyard, office; not yet in world.json), Esri aerials z18-20,
// urbanize.city phase one tour (lead photo: red-brick office, blue steel corner frame, Chase at street level),
// marriott.com Bellyard exterior (dark brick, corrugated silver top floors, vertical "BELLYARD" blade),
// urbanize.city Interlock Tower renderings (white frame, blue louvres, office floors with balconies, blue X stair).
// - Office: 8 storeys of red brick and black steel windows, L along Howell Mill and 14th St, blue X-braced frame and
//   concrete balconies at the corner. Shops at street level (Chase, Velvet Taco, Holiday Bar).
// - Bellyard hotel: 161 rooms on 7 guest floors (5 brick, 2 corrugated) over two shop floors and a mezzanine lobby,
//   on 14th St at the east end; the BELLYARD blade stands at the east end of the 14th St face.
// - Parking deck in the middle (7 levels from the low east grade), the pool club on the deck level behind the office
//   with a glass pavilion under a ribbed retractable roof, and a shaded plaza with turf along Beeline Blvd.
// - Two older one-storey buildings south of Beeline (Ironworks shed, Barcelona).
// - Interlock Tower: retail base, 8 parking levels (blue louvres on Northside), 5 office floors with balconies.
// The phase two Publix never opened: Publix withdrew and Lidl opened under Theory Interlock (w1135031684, left to
// the procedural pass) on 22 Oct 2025.
// The ground falls about 6 m from Howell Mill to the site interior, so every street segment gets its own storefront
// height and walls run 2 m below the lowest ground under each footprint.

const rect = (x0, x1, z0, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];
const area = (r) => { let a = 0; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; a += r[i] * r[j + 1] - r[j] * r[i + 1]; } return a / 2; };
// Rings run so that the signed area is positive (outward normal of edge (dx, dz) is (dz, -dx)).
const orient = (r) => { if (area(r) >= 0) return r; const o = []; for (let i = r.length - 2; i >= 0; i -= 2) o.push(r[i], r[i + 1]); return o; };

// ---- footprints (OSM rings, the office's north face straightened onto the 14th St building line from the aerial)
// Howell Mill face of the office: x = HMX(z) (the street runs 8.5 deg west of north here).
const HMX = (z) => -1315 - (z + 1219.5) * 0.1499;
const NOTCH = 7;   // the glazed corner behind the blue steel frame
const OFFICE = orient([
  -1315 + NOTCH, -1219.5, -1266, -1219.5, -1266, -1201, -1295, -1201, -1295, -1144.5, -1299.3, -1144.5, -1300.4, -1129.3,
  -1325.4, -1130.2, -1324.9, -1136.6, -1327, -1136.9, HMX(-1219.5 + NOTCH), -1219.5 + NOTCH, -1315 + NOTCH, -1219.5 + NOTCH,
]);
const HOTEL = orient([-1247, -1218, -1211.1, -1216.6, -1212.5, -1176.5, -1231.2, -1176.8, -1228.9, -1194.4, -1249.4, -1197.4]);
// pool club podium between the office wings, the hotel and the deck
const PODIUM = orient([-1266, -1219.5, -1246.83, -1219.5, -1249.4, -1197.4, -1228.9, -1194.4, -1231.2, -1176.8, -1294.6, -1177.6, -1295, -1201, -1266, -1201]);
const PAVILION = orient([-1266, -1219.5, -1246.83, -1219.5, -1249.33, -1198, -1266, -1198]);
const DECK = orient([-1294.6, -1177.6, -1212.5, -1176.5, -1213.1, -1139.5, -1295, -1140.7]);
const SHED = orient([-1275.1, -1103.0, -1275.3, -1093.3, -1276.9, -1093.3, -1277.0, -1088.4, -1277.8, -1088.4, -1277.8, -1078.2,
  -1335.6, -1079.0, -1335.4, -1093.9, -1326.4, -1093.8, -1326.3, -1103.9]);
const BARCA = orient([-1262.1, -1096.6, -1233.4, -1095.5, -1232.7, -1113.0, -1261.5, -1114.0]);
const TOWER = orient([-956.1, -986.7, -955.8, -935.0, -988.2, -934.9, -988.2, -936.7, -1041.8, -936.4, -1042.0, -973.8,
  -1037.5, -973.8, -1037.5, -981.4, -974.4, -981.7, -974.5, -986.6]);
const T_TOP = rect(-1040, -958, -981, -937);   // office floors (balcony slab edge); glass 1.6 m in

export const meta = {
  key: 'wm_interlock',
  name: 'The Interlock',
  osmIds: ['w1135031681', 'w1135031682', 'w1135031683', 'w269748202', 'w973196727', 'w1482061820', 'w1385723578'],
  anchor: [-1200, -1100],
  facts: [
    'The Interlock (2021): $450M on old Westside Ironworks lots',
    'Bellyard hotel: 161 rooms on 7 floors over shops',
    "Atlanta's first office building with smart glass",
    'Phase two: Interlock Tower; Lidl opened Oct 2025',
  ],
  names: [
    { name: 'Bellyard hotel', sub: '161 rooms, 2021', ring: HOTEL },
    { name: 'The Interlock offices', sub: '8 storeys, WeWork and GT incubator', ring: OFFICE },
    { name: 'Interlock parking deck', sub: 'pool club on the top level', ring: DECK },
    { name: 'Interlock Tower', sub: 'offices over parking, 2024', ring: TOWER },
  ],
};

// Surface kinds (painted by the shader).
const PLAIN = 0, OFFB = 1, HOTB = 2, META = 3, DECKW = 4, STORE = 5, RIB = 6, ROOF = 7, GREEN = 8, LED = 9, TPARK = 10,
  LOUV = 11, WATER = 12, TOFF = 13, PARK = 14, CURT = 15;

export async function build(ctx) {
  const { THREE, look } = ctx;
  const P = [], N = [], C = [], A = [], I = [];
  let nv = 0, col = [1, 1, 1], kind = PLAIN, seed = 0, pad = 0;
  const style = (k, hex, s = seed) => { kind = k; seed = s; col = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16) / 255); };
  const vx = (x, y, z, nx, ny, nz, u, v) => { P.push(x, y, z); N.push(nx, ny, nz); C.push(...col); A.push(u, v, kind, seed); return nv++; };
  const H = ctx.heightAt;
  const G = (x, z) => (ctx.ground && ctx.ground.visibleAt ? ctx.ground.visibleAt(x, z) : H(x, z));
  // vertical wall a -> b, outward normal (dz, -dx)
  function wall(ax, az, bx, bz, y0, y1, u0 = 0) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 0.01 || y1 <= y0) return u0 + len;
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
    const pts = [], hs = [];
    for (let i = 0; i < r.length; i += 2) pts.push(new THREE.Vector2(r[i], r[i + 1]));
    for (const h of holes) { const q = []; for (let i = 0; i < h.length; i += 2) q.push(new THREE.Vector2(h[i], h[i + 1])); hs.push(q); }
    const base = nv, ny = up ? 1 : -1;
    for (const p of [...pts, ...hs.flat()]) vx(p.x, y, p.y, 0, ny, 0, p.x, p.y);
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
  const box = (r, y0, y1, bottom = false) => { walls(r, y0, y1); cap(r, y1); if (bottom) cap(r, y0, false); };
  // box between two 3D points with a square section w (posts, beams, braces)
  function beam(ax, ay, az, bx, by, bz, w) {
    const d = new THREE.Vector3(bx - ax, by - ay, bz - az).normalize();
    const u = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const s = new THREE.Vector3().crossVectors(d, u).normalize(), t = new THREE.Vector3().crossVectors(s, d).normalize();
    const h = w / 2, corner = (p, i, j) => [p[0] + (s.x * i + t.x * j) * h, p[1] + (s.y * i + t.y * j) * h, p[2] + (s.z * i + t.z * j) * h];
    const ends = [[ax, ay, az], [bx, by, bz]], sq = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let k = 0; k < 4; k++) {
      const [i0, j0] = sq[k], [i1, j1] = sq[(k + 1) % 4];
      const n = new THREE.Vector3(s.x * (i0 + i1) + t.x * (j0 + j1), s.y * (i0 + i1) + t.y * (j0 + j1), s.z * (i0 + i1) + t.z * (j0 + j1)).normalize();
      const q = [corner(ends[0], i0, j0), corner(ends[0], i1, j1), corner(ends[1], i1, j1), corner(ends[1], i0, j0)].map((p) => vx(...p, n.x, n.y, n.z, 0, p[1] - pad));
      const e1 = [P[q[1] * 3] - P[q[0] * 3], P[q[1] * 3 + 1] - P[q[0] * 3 + 1], P[q[1] * 3 + 2] - P[q[0] * 3 + 2]];
      const e2 = [P[q[2] * 3] - P[q[0] * 3], P[q[2] * 3 + 1] - P[q[0] * 3 + 1], P[q[2] * 3 + 2] - P[q[0] * 3 + 2]];
      const cx = e1[1] * e2[2] - e1[2] * e2[1], cy = e1[2] * e2[0] - e1[0] * e2[2], cz = e1[0] * e2[1] - e1[1] * e2[0];
      if (cx * n.x + cy * n.y + cz * n.z > 0) I.push(q[0], q[1], q[2], q[0], q[2], q[3]); else I.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
    for (const [e, sg] of [[ends[1], 1], [ends[0], -1]]) {   // end caps
      const q = sq.map(([i, j]) => vx(...corner(e, i, j), d.x * sg, d.y * sg, d.z * sg, 0, e[1] - pad));
      const p0 = corner(e, -1, -1), p1 = corner(e, 1, -1), p2 = corner(e, 1, 1);
      const cr = [(p1[1] - p0[1]) * (p2[2] - p0[2]) - (p1[2] - p0[2]) * (p2[1] - p0[1]), (p1[2] - p0[2]) * (p2[0] - p0[0]) - (p1[0] - p0[0]) * (p2[2] - p0[2]), (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p1[1] - p0[1]) * (p2[0] - p0[0])];
      if (cr[0] * d.x * sg + cr[1] * d.y * sg + cr[2] * d.z * sg > 0) I.push(q[0], q[1], q[2], q[0], q[2], q[3]); else I.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  // Box against the face a -> b: from s0 to s1 metres along it, o0 to o1 metres out of it, y0..y1.
  function faceBox(ax, az, bx, bz, s0, s1, o0, o1, y0, y1, bottom = true) {
    const l = Math.hypot(bx - ax, bz - az), ex = (bx - ax) / l, ez = (bz - az) / l, nx = ez, nz = -ex;
    const p = (s, o) => [ax + ex * s + nx * o, az + ez * s + nz * o];
    const r = orient([...p(s0, o0), ...p(s1, o0), ...p(s1, o1), ...p(s0, o1)]);
    box(r, y0, y1, bottom);
    return r;
  }
  // Low-poly tree (trunk + two stacked eight-sided crowns) and street lamp, standing 0.4 m into the visible ground.
  function tree(x, z, s = 1) {
    const g = G(x, z);
    style(PLAIN, '#5A4632'); beam(x, g - 0.4, z, x, g + 2.6 * s, z, 0.28 * s);
    style(GREEN, '#55713A', (x * 0.37 + z * 0.11) % 1);
    for (const [yc, r, h] of [[3.9, 2.0, 1.7], [5.3, 1.4, 1.3]]) {
      const cy = g + yc * s, top = vx(x, cy + h * s, z, 0, 1, 0, 0, 0), bot = vx(x, cy - h * 0.8 * s, z, 0, -1, 0, 0, 0), ring = [];
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + x; ring.push(vx(x + Math.cos(a) * r * s, cy, z + Math.sin(a) * r * s, Math.cos(a), 0.2, Math.sin(a), 0, 0)); }
      for (let i = 0; i < 6; i++) { const a = ring[i], b = ring[(i + 1) % 6]; I.push(top, b, a, bot, a, b); }
    }
    C2.addCircle(x, z, 0.25 * s, { top: g + 2.6 * s, bottom: g - 0.4, id: `wm_interlock:tree${x | 0}_${z | 0}` });
  }
  function lamp(x, z, dx, dz) {
    const g = G(x, z);
    style(PLAIN, '#2C2E31'); beam(x, g - 0.4, z, x, g + 6.2, z, 0.18);
    beam(x, g + 6.1, z, x + dx * 1.3, g + 6.1, z + dz * 1.3, 0.12);
    style(LED, '#FFD9A0', 0.5); beam(x + dx * 1.0, g + 5.95, z + dz * 1.0, x + dx * 1.55, g + 5.95, z + dz * 1.55, 0.26);
    C2.addCircle(x, z, 0.15, { top: g + 6.2, bottom: g - 0.4, id: `wm_interlock:lamp${x | 0}_${z | 0}` });
  }
  // Terrain-hugging slab over the 5 m grid cells [x0, x1] x [z0, z1] (multiples of 5), dy above the ground, split
  // like terrain.js so it never cuts into the ground; a skirt round the edge hides the side.
  function slab(x0, x1, z0, z1, dy) {
    const T = ctx.terrain, nx = Math.round((x1 - x0) / T.dx), nz = Math.round((z1 - z0) / T.dx), b = nv;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * T.dx, z = z0 + j * T.dx; vx(x, H(x, z) + dy, z, 0, 1, 0, x, z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = b + j * (nx + 1) + i, bb = a + 1, c = a + nx + 1, d = c + 1;
      htri(a, c, bb, true); htri(bb, c, d, true);
    }
    const e = []; for (let i = 0; i <= nx; i++) e.push([x0 + i * T.dx, z0]);
    for (let j = 1; j <= nz; j++) e.push([x1, z0 + j * T.dx]);
    for (let i = nx - 1; i >= 0; i--) e.push([x0 + i * T.dx, z1]);
    for (let j = nz - 1; j >= 0; j--) e.push([x0, z0 + j * T.dx]);
    for (let k = 0; k + 1 < e.length; k++) {
      const [ax, az] = e[k], [bx, bz] = e[k + 1], l = Math.hypot(bx - ax, bz - az), nX = (bz - az) / l, nZ = -(bx - ax) / l;
      const ya = H(ax, az), yb = H(bx, bz);
      const q = [vx(ax, ya - 0.3, az, nX, 0, nZ, 0, 0), vx(bx, yb - 0.3, bz, nX, 0, nZ, l, 0), vx(bx, yb + dy, bz, nX, 0, nZ, l, 1), vx(ax, ya + dy, az, nX, 0, nZ, 0, 1)];
      I.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  // Facade of a ring: per street segment (<= 10 m) a storefront from 2 m under the lowest ground up to storeH above
  // that segment's highest ground, then the bands [[kind, hex, seed, yTop], ...] (heights above pad) up to the top.
  // bandsFor(edge, nx, nz) may return other bands for some faces.
  const gMin = (r) => ctx.terrain.ringStats(new Float32Array(r)).min;
  function facade(r, ylow, bands, storeH = 4.8, bandsFor = null, storeHex = '#2C3A42') {
    const n = r.length / 2, P0 = pad;
    let u = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1];
      const len = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(len / 10));
      const nX = (bz - az) / len, nZ = -(bx - ax) / len;
      const bs = (bandsFor && bandsFor(i, nX, nZ)) || bands;
      const sh = typeof storeH === 'function' ? storeH(i, nX, nZ) : storeH;
      for (let s = 0; s < m; s++) {
        const t0 = s / m, t1 = (s + 1) / m;
        const px = ax + (bx - ax) * t0, pz = az + (bz - az) * t0, qx = ax + (bx - ax) * t1, qz = az + (bz - az) * t1;
        // sample the ground a little outside the face (the sidewalk)
        const ox = (bz - az) / len * 1.5, oz = -(bx - ax) / len * 1.5;
        const g = Math.max(H(px + ox, pz + oz), H(qx + ox, qz + oz), H((px + qx) / 2 + ox, (pz + qz) / 2 + oz));
        const sTop = sh > 0 ? Math.min(g + sh, P0 + bs[bs.length - 1][3]) : ylow;
        pad = g; style(STORE, storeHex, 0.21 + 0.13 * (i % 5)); wall(px, pz, qx, qz, ylow, sTop, u + len * t0);
        pad = P0;
        let y = sTop;
        for (const [k, hex, sd, top] of bs) {
          if (P0 + top <= y) continue;
          style(k, hex, sd); wall(px, pz, qx, qz, y, P0 + top, u + len * t0);
          y = P0 + top;
        }
      }
      u += len;
    }
    pad = P0;
  }
  const C2 = ctx.collide, poly = (r, top, bottom, id) => C2.addPolygon(new Float32Array(r), { top, bottom, id: `wm_interlock:${id}` });
  const treeless = (r) => ctx.treeless && ctx.treeless.push(new Float32Array(r));
  const grow = (r, d) => {   // bounding box of a ring grown by d (for treeless)
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); }
    return rect(x0 - d, x1 + d, z0 - d, z1 + d);
  };

  // ================================================================ phase one levels
  // Floors are anchored to the Howell Mill sidewalk (office) and to the low interior grade (deck, hotel, pool club).
  const OFF_PAD = H(-1321, -1180), OFF_TOP = 35.8, OFF_ROOF = 34.4;
  const LOW = gMin(DECK), DECK_TOP = LOW + 21.7;   // 7 levels of 3.1 m
  const HOT_PAD = gMin(HOTEL), HOT_TOP = 38.0;   // two shop floors, the mezzanine lobby, 7 guest floors

  // ---------------------------------------------------------------- office (red brick, black steel windows)
  {
    pad = OFF_PAD;
    const ylow = gMin(OFFICE) - 2;
    // the two faces of the corner notch are a full-height glass wall behind the frame
    facade(OFFICE, ylow, [[OFFB, '#8C4A3A', 0.17, 33.0], [PLAIN, '#7A4033', 0, OFF_TOP]], 4.8, (i) => (notchEdge(i) ? [[CURT, '#33434C', 0.4, OFF_TOP]] : null));
    style(PLAIN, '#5E3A2E'); walls(OFFICE, OFF_PAD + OFF_ROOF, OFF_PAD + OFF_TOP, true);
    style(ROOF, '#9A968E', 0.3); cap(OFFICE, OFF_PAD + OFF_ROOF);
    // rooftop: plant rooms and the planted terrace over the south end (trees in planters, seen on the aerial)
    style(PLAIN, '#8E8A84');
    box(rect(-1300, -1284, -1215, -1206), OFF_PAD + OFF_ROOF, OFF_PAD + OFF_ROOF + 3.2);
    box(orient([HMX(-1196) + 6, -1196, -1300, -1196, -1300, -1186, HMX(-1186) + 6, -1186]), OFF_PAD + OFF_ROOF, OFF_PAD + OFF_ROOF + 4.0);
    style(GREEN, '#5F7F3B', 0.4);
    for (const z of [-1176, -1168, -1160]) box(orient([HMX(z) + 3, z, HMX(z) + 15, z, HMX(z + 3) + 15, z + 3, HMX(z + 3) + 3, z + 3]), OFF_PAD + OFF_ROOF, OFF_PAD + OFF_ROOF + 0.8);
    // blue steel frame round the glazed corner: 3 posts, ring beams and X bracing on both street faces
    const cx = -1315, cz = -1219.5, ex = -1315 + NOTCH, wx = HMX(-1219.5 + NOTCH), wz = -1219.5 + NOTCH;
    const ix = -1315 + NOTCH, iz = -1219.5 + NOTCH;
    const y0 = H(cx - 2, cz - 2), y1 = OFF_PAD + OFF_TOP + 0.6;
    style(PLAIN, '#2D4FA6', 0.1);
    for (const [px, pz] of [[cx, cz], [ex, cz], [wx, wz]]) beam(px, y0 - 1, pz, px, y1, pz, 0.6);
    const lv = [OFF_PAD + 5, OFF_PAD + 12.6, OFF_PAD + 20.2, OFF_PAD + 27.8, y1 - 0.3];
    for (const y of lv) { beam(cx, y, cz, ex, y, cz, 0.45); beam(cx, y, cz, wx, y, wz, 0.45); beam(ex, y, cz, ix, y, iz, 0.3); beam(wx, y, wz, ix, y, iz, 0.3); }
    for (let k = 0; k + 1 < lv.length; k++) {
      const a = lv[k], b = lv[k + 1];
      beam(cx, a, cz, ex, b, cz, 0.32); beam(ex, a, cz, cx, b, cz, 0.32);
      beam(cx, a, cz, wx, b, wz, 0.32); beam(wx, a, wz, cx, b, cz, 0.32);
    }
    C2.addCircle(cx, cz, 0.4, { top: y1, bottom: y0 - 1, id: 'wm_interlock:frame' });
    // stacked concrete balconies with glass rails on 14th St, east of the frame
    for (let f = 1; f < 8; f++) {
      const y = OFF_PAD + 5 + f * 4.2 - 4.2 + 0.1;
      if (f === 1) continue;
      style(PLAIN, '#C9C4BA'); box(rect(-1305, -1293, -1221.6, -1219.5), y - 0.3, y, true);
      style(PLAIN, '#A9BCC4'); box(rect(-1305, -1293, -1221.6, -1221.48), y, y + 1.05);
    }
    // small black steel balconies up the Howell Mill face
    const fa = [HMX(-1137), -1137, HMX(-1212.5), -1212.5];   // runs north, outward = west
    for (const s of [22, 47]) for (let f = 1; f < 8; f++) {
      const y = OFF_PAD + 5 + f * 4.2 - 4.2 + 0.1;
      style(PLAIN, '#232427'); faceBox(...fa, s, s + 2.6, 0, 1.2, y - 0.2, y);
      faceBox(...fa, s, s + 2.6, 1.12, 1.2, y, y + 1.0, false);
    }
    poly(OFFICE, OFF_PAD + OFF_ROOF, ylow, 'office');
    treeless(grow(OFFICE, 1));
  }
  // which ring edges are the notch faces: the two edges that touch the notch's inner corner
  function notchEdge(i) {
    const j = (i + 1) % (OFFICE.length / 2), ix = -1315 + NOTCH, iz = -1219.5 + NOTCH;
    const near = (k) => Math.hypot(OFFICE[k * 2] - ix, OFFICE[k * 2 + 1] - iz) < 0.01;
    return near(i) || near(j);
  }

  // ---------------------------------------------------------------- parking deck and the pool club podium
  {
    pad = LOW;
    const ylow = LOW - 2;
    // deck: shops along the plaza on the south face, open levels with concrete spandrels above
    facade(DECK, ylow, [[DECKW, '#B9B4AA', 0.2, 22.8]], (i, nx, nz) => (nz > 0.9 ? 4.6 : 0));
    style(PLAIN, '#AFAA9F'); walls(DECK, DECK_TOP, LOW + 22.8, true);
    style(PARK, '#8D8B86', 0.5); cap(DECK, DECK_TOP);
    // stair and lift cores on the top level
    style(PLAIN, '#A7A298');
    box(rect(-1222, -1214, -1173, -1166), DECK_TOP, DECK_TOP + 4.2);
    box(rect(-1262, -1255, -1146, -1141.5), DECK_TOP, DECK_TOP + 4.2);
    // light poles on the deck roof
    for (const x of [-1280, -1250, -1228]) { style(PLAIN, '#3A3C3F'); beam(x, DECK_TOP, -1158, x, DECK_TOP + 6, -1158, 0.16); style(LED, '#F2F4FF', 0.4); beam(x - 0.5, DECK_TOP + 6, -1158, x + 0.5, DECK_TOP + 6, -1158, 0.3); }
    poly(DECK, DECK_TOP, ylow, 'deck');

    // podium: its only open face is on 14th St between the office and the hotel (office brick, office floor lines)
    pad = OFF_PAD;
    facade(PODIUM, gMin(PODIUM) - 2, [[OFFB, '#8C4A3A', 0.5, DECK_TOP - OFF_PAD]], 4.8);
    pad = LOW;
    style(PLAIN, '#CFCAC0', 0.3); cap(PODIUM, DECK_TOP + 0.02);
    // pool (coping 0.35 m high, water inside) and loungers' timber deck
    const pool = rect(-1292, -1273, -1199, -1188.5);
    style(PLAIN, '#E4E0D6'); walls(pool, DECK_TOP, DECK_TOP + 0.35);
    band(pool, rect(-1291.5, -1273.5, -1198.5, -1189), DECK_TOP + 0.35, true);
    style(WATER, '#3E9FC4', 0.5); cap(rect(-1291.5, -1273.5, -1198.5, -1189), DECK_TOP + 0.25);
    style(PLAIN, '#9C7A55'); box(rect(-1292, -1273, -1187, -1180), DECK_TOP, DECK_TOP + 0.15);
    // the pool club pavilion: glass walls under a ribbed retractable roof
    pad = DECK_TOP;
    style(CURT, '#3A4B54', 0.7); walls(PAVILION, DECK_TOP, DECK_TOP + 6.0);
    style(RIB, '#8A8F93', 0.2); cap(PAVILION, DECK_TOP + 6.5); cap(PAVILION, DECK_TOP + 6.0, false);
    style(PLAIN, '#2E3134'); walls(PAVILION, DECK_TOP + 6.0, DECK_TOP + 6.5);
    pad = LOW;
    poly(PODIUM, DECK_TOP, gMin(PODIUM) - 2, 'podium');
    poly(PAVILION, DECK_TOP + 6.5, DECK_TOP, 'pavilion');
    poly(pool, DECK_TOP + 0.35, DECK_TOP, 'pool');
    treeless(grow(DECK, 1)); treeless(grow(PODIUM, 1));
  }

  // ---------------------------------------------------------------- Bellyard hotel
  let blade = null;
  {
    pad = HOT_PAD;
    const ylow = gMin(HOTEL) - 2;
    // two glazed shop floors to 10 m (storefront, then glass), plain brick for the mezzanine lobby, 5 brick guest
    // floors from 15 m, 2 corrugated floors
    facade(HOTEL, ylow, [[CURT, '#33434C', 0.55, 10.0], [HOTB, '#5B4A43', 0.33, 31.25], [PLAIN, '#2B2B2D', 0, 31.95], [META, '#BEBCB6', 0.61, HOT_TOP + 0.8]], 5.0);
    style(PLAIN, '#2B2B2D'); walls(HOTEL, HOT_PAD + HOT_TOP, HOT_PAD + HOT_TOP + 0.8, true);
    style(ROOF, '#A19D95', 0.7); cap(HOTEL, HOT_PAD + HOT_TOP);
    style(PLAIN, '#8E8A84'); box(rect(-1240, -1222, -1212, -1203), HOT_PAD + HOT_TOP, HOT_PAD + HOT_TOP + 3.5);
    // the vertical blade at the east end of the 14th St face (it frames the Downtown skyline in the Marriott photo),
    // from the top of the shop base, with light strips and the name at the top
    const fa = [-1247, -1218, -1211.1, -1216.6];   // north face, running east, outward = north
    const L = Math.hypot(35.9, 1.4);
    style(PLAIN, '#232325'); faceBox(...fa, L - 3.4, L, 0, 0.9, HOT_PAD + 10.0, HOT_PAD + HOT_TOP + 3.4);
    style(LED, '#FFE6B8', 0.3);
    for (const s of [L - 2.6, L - 0.8]) faceBox(...fa, s - 0.1, s + 0.1, 0.9, 0.95, HOT_PAD + 10.5, HOT_PAD + HOT_TOP - 1.0, false);
    blade = { fa, s0: L - 3.25, s1: L - 0.15, y: HOT_PAD + HOT_TOP + 0.7, out: 0.97 };
    poly(HOTEL, HOT_PAD + HOT_TOP, ylow, 'hotel');
    treeless(grow(HOTEL, 1));
  }

  // ---------------------------------------------------------------- plaza along Beeline Blvd: pavers, turf, shade sails
  {
    pad = LOW;
    style(ROOF, '#B4ABA0', 0.9); slab(-1305, -1205, -1145, -1120, 0.05);
    style(GREEN, '#5E8A3C', 0.2);
    for (const x of [-1280, -1255, -1230]) slab(x, x + 15, -1140, -1130, 0.15);
    for (const [x0, x1] of [[-1281, -1266], [-1256, -1241], [-1231, -1216]]) {
      const ya = G(x0, -1131), yb = G(x1, -1131), yc = G(x0, -1138.5), yd = G(x1, -1138.5);
      style(PLAIN, '#3B3E42');
      for (const [x, z, y] of [[x0, -1131, ya], [x1, -1131, yb], [x0, -1138.5, yc], [x1, -1138.5, yd]]) beam(x, y - 0.4, z, x, y + 4.2, z, 0.16);
      // tilted sail: a thin quad slab from 4.0 m (south) to 3.3 m (north), both sides
      style(PLAIN, '#2F5DA8', 0.5);
      const s = [[x0, ya + 4.0, -1131], [x1, yb + 3.7, -1131], [x1, yd + 3.0, -1138.5], [x0, yc + 3.3, -1138.5]];
      const q = s.map((p) => vx(p[0], p[1], p[2], 0, 1, 0, 0, 0)), r = s.map((p) => vx(p[0], p[1] - 0.06, p[2], 0, -1, 0, 0, 0));
      I.push(q[0], q[1], q[2], q[0], q[2], q[3], r[0], r[2], r[1], r[0], r[3], r[2]);
    }
    for (const x of [-1292, -1270, -1245, -1222]) tree(x, -1128.5, 0.9);
    for (const x of [-1284, -1210]) lamp(x, -1127, 0, 1);
    treeless(rect(-1305, -1205, -1145, -1120));
    // The ground steps up about 6 m from the plaza to the Barcelona / Ironworks level (a retaining wall and a paved
    // lot on the aerial), so a concrete terrace fills the bank: wall face at z -1121, top level with the upper ground,
    // stepping down eastward where the bank gets lower. Along Barcelona it stops at Barcelona's north wall.
    const xs = [-1305, -1290, -1275, -1262, -1247, -1233, -1225, -1215, -1205];
    for (let k = 0; k + 1 < xs.length; k++) {
      const x0 = xs[k], x1 = xs[k + 1], zb = (x0 >= -1262 && x1 <= -1233) ? -1114 : -1110;
      const r = rect(x0, x1, -1121, zb);
      let top = -1e9; for (let t = 0; t <= 1; t += 0.25) top = Math.max(top, G(x0 + (x1 - x0) * t, zb));
      style(PLAIN, '#A29E95'); box(r, gMin(r) - 1, top + 0.05);
      // guard rail along the drop: posts about 3.7 m apart and a top rail, 1.05 m high
      const y = top + 0.05, z = -1120.8, m = Math.ceil((x1 - x0) / 4);
      style(PLAIN, '#2C2E31');
      for (let i = 0; i <= m; i++) { const x = x0 + 0.15 + (x1 - x0 - 0.3) * i / m; beam(x, y, z, x, y + 1.05, z, 0.07); }
      beam(x0 + 0.15, y + 1.05, z, x1 - 0.15, y + 1.05, z, 0.07);
      poly(r, top + 0.05, gMin(r) - 1, `terrace${k}`); treeless(r);
    }
  }

  // ---------------------------------------------------------------- street trees and lamps (Howell Mill, 14th St)
  {
    for (let z = -1208; z <= -1140; z += 9) { if (Math.abs(z - -1172) < 2) continue; tree(HMX(z) - 5.0, z, 0.95); }
    for (const z of [-1194.5, -1167.5, -1149.5]) lamp(HMX(z) - 5.4, z, -0.99, -0.15);
    for (let x = -1300; x <= -1216; x += 12) tree(x, -1223.8, 0.95);
    for (const x of [-1294, -1258, -1222]) lamp(x, -1224.2, 0, -1);
  }

  // ---------------------------------------------------------------- older one-storey buildings south of Beeline
  {
    // Ironworks shed (Maple Street Biscuit, Dixon Rye): it spans the slope, so the roof sits 5.6 m over the high end
    let ylow = gMin(SHED) - 2;
    pad = ctx.terrain.ringStats(new Float32Array(SHED)).max;
    facade(SHED, ylow, [[PLAIN, '#7E4636', 0, 5.6]], 4.2, null, '#26343B');
    style(PLAIN, '#6E3C2E'); walls(SHED, pad + 5.0, pad + 5.6, true);
    style(ROOF, '#3C3D3F', 0.1); cap(SHED, pad + 5.0);
    poly(SHED, pad + 5.0, ylow, 'shed');
    treeless(grow(SHED, 1));
    // Barcelona: brick box with big windows and a fenced patio on the plaza side
    pad = ctx.terrain.ringStats(new Float32Array(BARCA)).max;
    ylow = gMin(BARCA) - 2;
    facade(BARCA, ylow, [[PLAIN, '#9A5A44', 0, 6.2]], 4.4, null, '#2A3A40');
    style(PLAIN, '#874C39'); walls(BARCA, pad + 5.6, pad + 6.2, true);
    style(ROOF, '#D5D2CB', 0.3); cap(BARCA, pad + 5.6);
    poly(BARCA, pad + 5.6, ylow, 'barcelona');
    treeless(grow(BARCA, 1));
  }

  // ================================================================ Interlock Tower (phase two, 11th St at Northside)
  {
    pad = ctx.terrain.ringStats(new Float32Array(TOWER)).median;
    const ylow = gMin(TOWER) - 2, BASE = 35.5, ROOF_Y = 56.0;
    // white frame over parking; blue louvres on the Northside (east) face between 25.5 and 34.5 m
    const std = [[TPARK, '#E3E1DB', 0.3, 34.5], [PLAIN, '#ECEAE4', 0, BASE]];
    facade(TOWER, ylow, std, 6.0, (i, nx) => (nx > 0.9 ? [[TPARK, '#E3E1DB', 0.3, 25.5], [LOUV, '#2F4C9C', 0.5, 34.5], [PLAIN, '#ECEAE4', 0, BASE]] : null), '#2A3A44');
    style(ROOF, '#B9B6AE', 0.2); cap(TOWER, pad + BASE);
    // office floors: glass 1.6 m behind slab edges with glass rails; 5 floors of 4.1 m
    const gl = rect(-1038.4, -959.6, -979.4, -938.6);
    for (let f = 0; f < 5; f++) {
      const y = pad + BASE + f * 4.1;
      style(TOFF, '#2E3A44', 0.45); walls(gl, y + 0.35, y + 4.1);
      if (f > 0) { style(PLAIN, '#EEECE6'); band(T_TOP, gl, y + 0.35, true); band(T_TOP, gl, y, false); walls(T_TOP, y, y + 0.35); }
      else { style(PLAIN, '#EEECE6'); band(T_TOP, gl, y + 0.35, true); walls(T_TOP, pad + BASE - 1, y + 0.35); }
      style(PLAIN, '#A9BCC4'); walls(T_TOP, y + 0.35, y + 1.4); walls(T_TOP, y + 0.35, y + 1.4, true);
      style(GREEN, '#557A3A', 0.3 + f * 0.1); box(rect(-1030 + f * 7, -1024 + f * 7, -938.4, -937.4), y + 0.35, y + 1.1);
    }
    // roof slab, parapet and the set-back plant room / roof terrace pavilion
    const yR = pad + ROOF_Y;
    // white columns at the balcony edges (about 8 m apart, as in the renderings), base roof to roof slab
    style(PLAIN, '#EEECE6');
    for (let i = 0; i <= 10; i++) for (const z of [-980.6, -937.4]) { const x = -1039.6 + i * 8.12; beam(x, pad + BASE, z, x, yR, z, 0.5); }
    for (let i = 1; i <= 4; i++) for (const x of [-1039.6, -958.4]) { const z = -980.6 + i * 8.64; beam(x, pad + BASE, z, x, yR, z, 0.5); }
    style(PLAIN, '#EEECE6'); band(T_TOP, gl, yR, false); walls(T_TOP, yR, yR + 1.6);
    style(PLAIN, '#DAD8D2'); walls(T_TOP, yR + 0.6, yR + 1.6, true);
    style(ROOF, '#A8A59E', 0.5); cap(T_TOP, yR + 0.6);
    style(CURT, '#33434C', 0.8); walls(rect(-1016, -984, -972, -950), yR + 0.6, yR + 5.0);
    style(PLAIN, '#EEECE6'); box(rect(-1017, -983, -973, -949), yR + 5.0, yR + 5.6, true);
    // blue X-braced stair on the Northside face
    const sx = -955.75, y0 = H(-955, -966) - 0.5, y1 = pad + 14.0;
    style(PLAIN, '#2D4FA6', 0.2);
    for (const z of [-969, -962]) beam(sx, y0, z, sx, y1, z, 0.4);
    for (const [a, b] of [[y0 + 0.5, pad + 7], [pad + 7, y1]]) { beam(sx, a, -969, sx, b, -962, 0.3); beam(sx, a, -962, sx, b, -969, 0.3); beam(sx, b, -969, sx, b, -962, 0.3); }
    poly(TOWER, pad + BASE, ylow, 'tower-base');
    poly(T_TOP, yR + 0.6, pad + BASE, 'tower-office');
    treeless(grow(TOWER, 1));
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
  mesh.name = 'wm_interlock';
  mesh.matrixAutoUpdate = false;
  const group = new THREE.Group();
  group.add(mesh);
  ctx.castShadow(mesh);

  // ------------------------------------------------------------------ sign: the hotel name on the blade (plain lettering)
  if (blade) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 128;
    const g = cv.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 92px "Arial Narrow", Helvetica, Arial, sans-serif';
    g.fillText('BELLYARD', 256, 68, 492);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = 4;
    const [ax, az, bx, bz] = blade.fa, l = Math.hypot(bx - ax, bz - az), ex = (bx - ax) / l, ez = (bz - az) / l, nx = ez, nz = -ex;
    // the face runs east; seen from the north (looking south) the text's left end is the east end (s1)
    const p = (s, y) => [ax + ex * s + nx * blade.out, y, az + ez * s + nz * blade.out];
    const h = (blade.s1 - blade.s0) * 0.25;
    const pos = [...p(blade.s1, blade.y), ...p(blade.s0, blade.y), ...p(blade.s0, blade.y + h), ...p(blade.s1, blade.y + h)];
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    sg.setAttribute('normal', new THREE.Float32BufferAttribute([nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz], 3));
    sg.setAttribute('color', new THREE.Float32BufferAttribute([1, 0.96, 0.9, 1, 0.96, 0.9, 1, 0.96, 0.9, 1, 0.96, 0.9], 3));
    sg.setAttribute('aT', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    sg.setIndex([0, 2, 1, 0, 3, 2]);
    sg.computeBoundingSphere();
    const signs = new THREE.Mesh(sg, look.litMaterial({
      vertexColors: true,
      vertexPars: 'attribute vec2 aT; varying vec2 vT;',
      vertexMain: 'vT = aT;',
      fragmentPars: 'uniform sampler2D uSign; varying vec2 vT;',
      fragmentMain: /* glsl */ `
float a = texture(uSign, vT).r;
if (a < 0.45) discard;
emissive += vColor * 0.9 * uNight;`,
      uniforms: { uSign: { value: tex } },
      side: THREE.DoubleSide,
    }));
    signs.name = 'wm_interlock:sign';
    signs.matrixAutoUpdate = false;
    group.add(signs);
  }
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
vec3 sky(float v) { return mix(uHorizon, uSkyMid, clamp(v / 120.0, 0.0, 1.0)); }`,
    fragmentMain: /* glsl */ `
float u = vW.x, v = vW.y, seed = vW.w;
int k = int(vW.z + 0.5);
float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4);
float winM = 0.0, avgW = 0.0, litShare = 0.45, glow = 1.0;
vec2 cell = vec2(0.0);
vec3 wallC = vColor;
vec3 sash = vec3(0.03, 0.03, 0.035);
if (k == 1 || k == 2 || k == 3) {
  // brick (office: 3.6 m bays, 4.2 m floors from 5 m, black steel sashes; hotel: 3.4 m bays, 3.25 m floors from
  // 15 m, plain below for the mezzanine, punched windows and a black vent beside each); corrugated metal uses the hotel grid
  bool off = k == 1;
  float bw = off ? 3.6 : 3.4, fh = off ? 4.2 : 3.25, v0 = off ? 5.0 : 15.0;
  float vv = v - v0;
  float bi = floor(u / bw), fi = floor(vv / fh);
  float fx = u - bi * bw, fy = vv - fi * fh;
  cell = vec2(bi + floor(seed * 211.0), fi);
  float h = hash2(cell);
  vec3 glass = vec3(0.05, 0.065, 0.075) * (0.8 + 0.4 * h) + sky(v) * 0.13 * (0.5 + 0.7 * fy / fh);
  float win, frame = 0.0, trim;
  if (off) {
    win = inside(fx, 0.45, bw - 0.45, au) * inside(fy, 0.55, fh - 0.45, av);
    float pw = (bw - 0.9) / 4.0;
    frame = max(thin(abs(fract((fx - 0.45) / pw + 0.5) - 0.5) * pw, 0.035, au), thin(abs(fy - 2.95), 0.04, av));
    trim = inside(fx, 0.37, bw - 0.37, au) * inside(fy, 0.47, fh - 0.37, av);
  } else {
    win = inside(fx, 0.55, 2.05, au) * inside(fy, 0.6, 2.7, av);
    frame = thin(abs(fy - 2.0), 0.03, av);
    trim = inside(fx, 0.48, 2.12, au) * inside(fy, 0.53, 2.77, av);
  }
  if (!off) { float g0 = step(0.0, vv); win *= g0; trim *= g0; }
  vec3 wallT = wallC * (0.9 + 0.14 * vnoise(vec2(u * 2.3, v * 7.0) + seed * 40.0));
  if (k == 3) { float r = smoothstep(0.2, 0.8, abs(fract(u / 0.15) - 0.5) * 2.0); wallT = wallC * (0.84 + 0.22 * mix(0.5, r, min(1.0, 0.05 / au))); }
  vec3 c = mix(wallT, sash, trim);
  c = mix(c, mix(glass, sash, frame), win);
  if (!off) c = mix(c, sash, inside(fx, 2.45, 2.95, au) * inside(fy, 1.55, 2.05, av) * step(0.0, vv));
  float fine = smoothstep(1.4, 4.0, min(bw / au, fh / av));
  avgW = off ? 0.55 : 0.32;
  albedo = mix(mix(wallT, glass, avgW), c, fine);
  winM = win * (1.0 - frame);
  litShare = off ? 0.3 : 0.55;
} else if (k == 4) {
  // ---- parking deck: concrete spandrel 1.05 m, open level above, columns every 8.4 m, strip lights at night
  float fh = 3.1, fy = fract(v / fh) * fh;
  float colm = thin(abs(fract(u / 8.4 + 0.5) - 0.5) * 8.4, 0.35, au);
  float open = inside(fy, 1.05, fh, av) * (1.0 - colm);
  vec3 dark = vec3(0.06, 0.065, 0.07) * (1.0 + 0.8 * inside(fy, fh - 0.45, fh, av));
  vec3 conc = wallC * (0.9 + 0.12 * vnoise(vec2(u * 0.5, v * 0.5) + seed * 30.0));
  float fine = smoothstep(1.0, 3.0, fh / av);
  albedo = mix(mix(conc, dark, 0.55), mix(conc, dark, open), fine);
  emissive += vec3(0.85, 0.92, 1.0) * 0.08 * mix(0.3, open * inside(fy, fh - 0.4, fh - 0.15, av) * 3.0, fine) * uNight;
} else if (k == 5) {
  // ---- storefront: tall glass from the sidewalk (v 0), black mullions every 1.6 m, kick plate, fascia band on top
  float mull = thin(abs(fract(u / 1.6 + 0.5) - 0.5) * 1.6, 0.05, au);
  float fas = inside(v, 4.15, 1e4, av);
  float kick = inside(v, -1e4, 0.35, av);
  cell = vec2(floor(u / 6.4) + floor(seed * 77.0), 0.0);
  vec3 glass = wallC * (0.75 + 0.35 * hash2(cell)) + sky(v + 20.0) * 0.12;
  albedo = mix(glass, sash, max(mull, kick));
  albedo = mix(albedo, vec3(0.16, 0.15, 0.15), fas);
  winM = (1.0 - mull) * (1.0 - kick) * (1.0 - fas);
  avgW = 0.8; litShare = 0.75; glow = 0.8;
  if (seed > 0.85) { winM = 0.0; avgW = 0.0; }   // glass rails
} else if (k == 15) {
  // ---- curtain wall: floor slabs every 4.2 m (from 5 m), mullions every 1.5 m
  float fy = fract((v - 5.0) / 4.2) * 4.2;
  float mull = thin(abs(fract(u / 1.5 + 0.5) - 0.5) * 1.5, 0.04, au);
  float sl = inside(fy, -0.1, 0.5, av);
  cell = vec2(floor(u / 4.5) + floor(seed * 97.0), floor((v - 5.0) / 4.2));
  vec3 glass = wallC * (0.75 + 0.4 * hash2(cell)) + sky(v) * 0.16;
  albedo = mix(glass, vec3(0.12), max(mull * 0.8, sl));
  winM = (1.0 - mull) * (1.0 - sl); avgW = 0.8; litShare = 0.5; glow = 0.8;
} else if (k == 10) {
  // ---- Interlock Tower parking: white frame, grey perforated screens, columns every 8.4 m, 3.15 m levels from 6 m
  float fh = 3.15, fy = fract((v - 6.0) / fh) * fh;
  float colm = thin(abs(fract(u / 8.4 + 0.5) - 0.5) * 8.4, 0.4, au);
  float open = inside(fy, 0.9, fh, av) * (1.0 - colm);
  float mesh = 0.85 + 0.15 * smoothstep(0.3, 0.7, abs(fract(u / 0.25) - 0.5) * 2.0) * min(1.0, 0.03 / au);
  vec3 scr = vec3(0.34, 0.36, 0.38) * mesh;
  albedo = mix(wallC * (0.95 + 0.06 * vnoise(vec2(u, v) * 0.4)), scr, open);
  emissive += vec3(0.85, 0.92, 1.0) * 0.05 * open * uNight;
} else if (k == 11) {
  // ---- blue vertical louvres
  float r = smoothstep(0.25, 0.75, abs(fract(u / 0.5) - 0.5) * 2.0);
  albedo = mix(wallC * 0.6, wallC * 1.15, mix(0.5, r, min(1.0, 0.05 / au)));
  albedo = mix(albedo, vec3(0.8), thin(abs(fract(v / 3.0) * 3.0 - 0.1), 0.1, av) * 0.6);
} else if (k == 13) {
  // ---- office glass: white mullions every 1.5 m, warm offices at night
  float mull = thin(abs(fract(u / 1.5 + 0.5) - 0.5) * 1.5, 0.05, au);
  cell = vec2(floor(u / 6.0) + floor(seed * 59.0), floor(v / 4.1));
  vec3 glass = wallC * (0.8 + 0.35 * hash2(cell)) + sky(v) * 0.14;
  albedo = mix(glass, vec3(0.85, 0.85, 0.83), mull);
  winM = 1.0 - mull; avgW = 0.85; litShare = 0.45;
} else if (k == 6) {
  // ---- ribbed retractable roof panels
  float r = smoothstep(0.2, 0.8, abs(fract(vWorld.x / 1.2) - 0.5) * 2.0);
  albedo = wallC * (0.8 + 0.3 * r) * (0.9 + 0.2 * step(0.5, fract(vWorld.z / 5.5)));
} else if (k == 7) {
  albedo = wallC * (0.86 + 0.2 * fbm3(vWorld.xz * 0.15 + seed * 40.0));
} else if (k == 8) {
  albedo = wallC * (0.7 + 0.5 * fbm3(vWorld.xz * 0.5 + vWorld.y * 0.3 + seed * 20.0));
} else if (k == 9) {
  albedo = wallC;
  emissive += wallC * 1.4 * uNight;
} else if (k == 12) {
  albedo = wallC * (0.8 + 0.35 * vnoise(vWorld.xz * 0.9 + uTime * 0.2));
  emissive += wallC * 0.25 * uNight;
} else if (k == 14) {
  // ---- deck top: concrete with white stall lines (stalls 2.7 m wide in rows 5.5 m deep)
  float rz = fract((vWorld.z + 1180.0) / 18.0) * 18.0;
  float stall = inside(rz, 1.0, 6.5, 0.05) + inside(rz, 11.5, 17.0, 0.05);
  float ln = thin(abs(fract(vWorld.x / 2.7 + 0.5) - 0.5) * 2.7, 0.06, max(fwidth(vWorld.x), 1e-3)) * stall;
  albedo = mix(wallC * (0.88 + 0.18 * fbm3(vWorld.xz * 0.2)), vec3(0.85), ln * 0.8);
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
