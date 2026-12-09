// West Midtown, Howell Mill south corridor: Star Metals, Northside Tavern and 1050 Brickworks. Contracts: AGENTS.md.
// Checked against photos and aerials (Esri World Imagery, OSM outlines):
// - Star Metals Offices (Oppenheim, 2021; CTBUH 59 m, 13 floors): a dark parking podium with a perforated metal screen
//   over glass shops, then seven office floors as cream concrete slab bands with dark blue ribbon glass. The floors
//   are shifted against each other and step back to the south, so planted terraces face 11th St. Dark rooftop
//   restaurant at the north-west corner of the roof.
// - Star Metals Residences (9 storeys): a charcoal corrugated-metal C round a courtyard, with a big rounded corner on
//   Howell Mill and a glass shop base, and a silver corrugated block to its west whose north-west side fans out in a
//   saw-tooth of angled bays. The pool deck sits in a notch two floors below that block's roof. The silver block is
//   not in OSM yet; it is traced from the aerial.
// - Northside Tavern: a squat 1940s one-storey stucco bar (a former grocery and gas station) with murals.
// - 1050 Brickworks (HKS, 2024): 14 storeys. A dark precast garage podium (6 levels, red parapet) with a glass atrium
//   at the Marietta / 8th St corner, then a dark glass office box on top. Two small brick lofts of the historic
//   Brickworks complex across Marietta St.
// One merged mesh, one material: window grids, mesh screens and corrugation are painted in the shader.

const rect = (x0, x1, z0, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];
const area = (r) => { let s = 0; const n = r.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += r[2 * i] * r[2 * j + 1] - r[2 * j] * r[2 * i + 1]; } return s / 2; };
// Outer rings must have positive signed area (AGENTS.md); flip the ones that do not.
const ccw = (r) => { if (area(r) >= 0) return r; const o = []; for (let i = r.length - 2; i >= 0; i -= 2) o.push(r[i], r[i + 1]); return o; };
// Small square of side s turned to heading h, centred at (x, z).
const sq = (x, z, s, h = 0) => { const c = Math.cos(h), n = Math.sin(h), o = []; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = a * s / 2, lz = b * s / 2; o.push(x + lx * c - lz * n, z + lx * n + lz * c); } return o; };

// ---------------------------------------------------------------- footprints (metres, game frame)
// Star Metals Offices: OSM w973196728, a parallelogram whose side faces follow Howell Mill.
const OFF = [-1317.7, -933.5, -1332.4, -996.4, -1247.7, -996.0, -1231.9, -932.3];
const xw = (z) => -1332.4 + 0.2337 * (z + 996.4);   // west face x at z
// Floor plate u0..u1 metres east of the west face, from zN (north) to zS (south).
const plate = (u0, u1, zN, zS) => [xw(zN) + u0, zN, xw(zN) + u1, zN, xw(zS) + u1, zS, xw(zS) + u0, zS];
const PODIUM_H = 21, FLOOR_H = 4.5;
// Seven office floors: shifted east-west, stepping back to the north as they rise (terraces on the south side).
const PLATES = [
  plate(6, 82, -995.0, -950.0), plate(3, 84, -996.0, -955.5), plate(8, 80, -994.5, -958.5), plate(2, 84.5, -996.0, -961.5),
  plate(6.5, 82, -995.0, -964.0), plate(4, 84, -996.0, -967.5), plate(9, 80.5, -994.5, -975.0),
];

// Star Metals Residences, the charcoal C: OSM w884945606 with its chamfered south-east corner rounded (aerial).
function bezier(a, p, b, n) { const o = []; for (let i = 1; i < n; i++) { const t = i / n, s = 1 - t; o.push(s * s * a[0] + 2 * s * t * p[0] + t * t * b[0], s * s * a[1] + 2 * s * t * p[1] + t * t * b[1]); } return o; }
const T1 = [-1346.6, -935.0], PC = [-1341.8, -913.5], T2 = [-1362.9, -907.4];
const RES = [-1398.5, -991.7, -1360.8, -969.2, -1351.5, -956.7, ...T1, ...bezier(T1, PC, T2, 8), ...T2,
  -1414.0, -892.8, -1420.5, -920.4, -1367.9, -934.7, -1373.3, -952.9, -1416.5, -977.6];
const RES_SHARED = 12, RES_COURT = new Set([13, 14, 15]), RES_WEST = 16;   // edge indices (edge i: vertex i -> i + 1)

// The silver fan block west of the C (not in OSM): traced from the aerial. Edges 2..7 get the saw-tooth bays.
const SIL_BASE = [-1420.5, -920.4, -1414.0, -892.8, -1493.0, -871.0, -1495.0, -901.0, -1490.0, -925.0, -1477.0, -945.0,
  -1460.0, -958.0, -1450.0, -963.0, -1431.0, -947.0, -1421.0, -938.0];
const SIL_TEETH = new Set([2, 3, 4, 5, 6, 7]);
const SIL_HOLE = rect(-1474, -1432, -926, -897);   // pool courtyard, two floors deep
function sawtooth(base, teeth, pitch = 4.2, depth = 1.3) {
  const n = base.length / 2, out = [], kinds = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = base[2 * i], az = base[2 * i + 1], bx = base[2 * j], bz = base[2 * j + 1];
    out.push(ax, az); kinds.push(teeth.has(i) ? 1 : 0);
    if (!teeth.has(i)) continue;
    const L = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(L / pitch)), p = L / m, nx = (bz - az) / L, nz = -(bx - ax) / L;
    for (let k = 0; k < m; k++) {
      const t = (k + 0.78) * p / L;
      out.push(ax + (bx - ax) * t + nx * depth, az + (bz - az) * t + nz * depth); kinds.push(2);   // tip: then the short return face
      if (k < m - 1) { const t2 = (k + 1) * p / L; out.push(ax + (bx - ax) * t2, az + (bz - az) * t2); kinds.push(1); }
    }
  }
  return { ring: out, kinds };
}
const SIL = sawtooth(SIL_BASE, SIL_TEETH);

const TAVERN = [-1368.1, -997.2, -1354.6, -995.1, -1352.8, -979.3, -1365.4, -978.6, -1365.7, -986.2, -1370.9, -986.7];   // OSM w230684250

// 1050 Brickworks: OSM w1353711488 is the garage podium; the office box is the 71 x 30 m main bar above it.
const BW = [-1368.6, -553.1, -1365.2, -549.5, -1359.0, -555.3, -1340.5, -535.0, -1336.6, -542.3, -1300.2, -524.4,
  -1310.7, -502.8, -1335.8, -479.5, -1339.1, -483.4, -1342.4, -480.6, -1390.7, -533.0];
const BW_BOX = [-1390.7, -533.0, -1368.7, -553.2, -1320.4, -500.8, -1342.4, -480.6];
// Historic Brickworks lofts across Marietta St (OSM w269748190, w269748195).
const LOFT_A = [-1250.2, -551.3, -1238.5, -549.8, -1243.5, -538.1, -1239.4, -536.4, -1240.8, -533.5, -1233.4, -529.5, -1237.6, -518.1, -1255.7, -526.9, -1253.1, -533.8, -1256.9, -535.2];
const LOFT_B = [-1288.2, -556.8, -1278.4, -555.1, -1278.3, -554.2, -1257.0, -552.4, -1260.3, -545.5, -1265.5, -548.1, -1272.2, -533.8, -1291.9, -545.1, -1288.3, -551.9];

// Howell Mill Rd centreline here (OSM w361218259, w9254772), south to north, and its half width.
const HM = [-1316, -867, -1318, -879, -1320, -893, -1325, -907, -1328, -922, -1342, -985, -1347, -1012];
const HM_HW = 5.15;

export const meta = {
  key: 'wm_star_metals',
  name: 'Star Metals',
  osmIds: ['w973196728', 'w884945606', 'w884945605', 'w230684250', 'w1353711488', 'w269748190', 'w269748195'],
  anchor: [-1330, -950],
  facts: [
    'Star Metals Offices (2021): 59 m, 13 floors of shifted plates',
    'Star Metals Residences: 9 storeys in corrugated metal',
    'Northside Tavern: 1940s gas station, now a blues bar',
    '1050 Brickworks (2024): 14-storey glass offices',
  ],
  names: [
    { name: 'Star Metals Offices', sub: '13 floors, 59 m, 2021', ring: OFF },
    { name: 'Star Metals Residences', sub: '9-storey apartments', ring: [...RES, ...SIL_BASE.slice(4)] },
    { name: 'Northside Tavern', sub: 'Blues bar', ring: TAVERN },
    { name: '1050 Brickworks', sub: '14-storey offices, 2024', ring: BW },
  ],
};

// Surface kinds (painted by the shader).
const PLAIN = 0, GLASS = 1, SLAB = 2, SCREEN = 3, STORE = 4, CORR = 5, SILVER = 6, ROOF = 7, GREEN = 8, EMIT = 9,
  BRICK = 10, CURTAIN = 11, PRECAST = 12, STUCCO = 13, MURAL = 14;

export async function build(ctx) {
  const { THREE } = ctx;
  const P = [], N = [], C = [], A = [], I = [];
  let nv = 0, col = [1, 1, 1], kind = PLAIN, seed = 0, pad = 0;
  const style = (k, hex, s = seed) => { kind = k; seed = s; col = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16) / 255); };
  const vx = (x, y, z, nx, ny, nz, u, v) => { P.push(x, y, z); N.push(nx, ny, nz); C.push(...col); A.push(u, v, kind, seed); return nv++; };
  // vertical wall a -> b, outward normal (dz, -dx); v = height above the building's pad
  function wall(ax, az, bx, bz, y0, y1, u0 = 0) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 0.01 || y1 <= y0) return u0;
    const nx = dz / len, nz = -dx / len;
    const a = vx(ax, y0, az, nx, 0, nz, u0, y0 - pad), b = vx(bx, y0, bz, nx, 0, nz, u0 + len, y0 - pad);
    const c = vx(bx, y1, bz, nx, 0, nz, u0 + len, y1 - pad), d = vx(ax, y1, az, nx, 0, nz, u0, y1 - pad);
    I.push(a, c, b, a, d, c);
    return u0 + len;
  }
  // walls round a ring; each(i) may set the style and return false to skip edge i
  function walls(r, y0, y1, inward = false, each = null) {
    const n = r.length / 2;
    let u = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (each && each(i) === false) { u += Math.hypot(r[j * 2] - r[i * 2], r[j * 2 + 1] - r[i * 2 + 1]); continue; }
      u = inward ? wall(r[j * 2], r[j * 2 + 1], r[i * 2], r[i * 2 + 1], y0, y1, u) : wall(r[i * 2], r[i * 2 + 1], r[j * 2], r[j * 2 + 1], y0, y1, u);
    }
  }
  function htri(a, b, c, up) {
    const ux = P[b * 3] - P[a * 3], uz = P[b * 3 + 2] - P[a * 3 + 2], wx = P[c * 3] - P[a * 3], wz = P[c * 3 + 2] - P[a * 3 + 2];
    if ((uz * wx - ux * wz > 0) === up) I.push(a, b, c); else I.push(a, c, b);
  }
  // flat cap over a ring (and optional hole rings) at height y
  function cap(r, y, up = true, holes = []) {
    const pts = [], hs = holes.map((h) => { const o = []; for (let i = 0; i < h.length; i += 2) o.push(new THREE.Vector2(h[i], h[i + 1])); return o; });
    for (let i = 0; i < r.length; i += 2) pts.push(new THREE.Vector2(r[i], r[i + 1]));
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
  const box = (r, y0, y1) => { walls(r, y0, y1); cap(r, y1); };
  // miter offset of a ring by d (out positive)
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
  // flat roof with a parapet of height ph and thickness t on ring r (the outer face is the caller's wall)
  function roof(r, y, ph, hex, wallHex, t = 0.3) {
    const inr = offset(r, -t);
    style(ROOF, hex, 0.3); cap(inr, y);
    style(PLAIN, wallHex); walls(inr, y, y + ph, true); band(r, inr, y + ph, true);
  }
  // visible ground (the 20 m outer mesh out here) and the footprint seat: walls start 2 m below the lowest ground
  const G = ctx.ground;
  const gy = (x, z) => (G && G.visibleAt ? G.visibleAt(x, z) : ctx.heightAt(x, z));
  const seat = (r) => {
    const s = ctx.terrain.ringStats(new Float32Array(r));
    let lo = s.min;
    for (let i = 0; i < r.length; i += 2) lo = Math.min(lo, gy(r[i], r[i + 1]));
    pad = s.min;
    return lo - 2;
  };
  const Y = (h) => pad + h;
  const C2 = ctx.collide;
  const poly = (r, top, bottom, id, holes) => C2.addPolygon(new Float32Array(r), { top, bottom, id: `wm_star_metals:${id}`, holes: holes && holes.map((h) => new Float32Array(h)) });
  const treeless = (r) => ctx.treeless && ctx.treeless.push(new Float32Array(r));
  const pip = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const zi = r[i + 1], zj = r[j + 1]; if ((zi > z) !== (zj > z) && x < ((r[j] - r[i]) * (z - zi)) / (zj - zi) + r[i]) c = !c; } return c; };

  // ================================================================ Star Metals Offices
  {
    const yb = seat(OFF);
    // podium: shopfronts, then the dark perforated screen over five parking levels
    walls(OFF, yb, Y(6), false, (i) => style(STORE, '#2C3A40', i === 3 || i === 0 ? 0.93 : 0.21));   // murals along 11th St and Howell Mill
    style(SCREEN, '#3A3936', 0.4); walls(OFF, Y(6), Y(PODIUM_H + 1.0));
    style(PLAIN, '#2E2D2B'); walls(offset(OFF, 0.12), Y(5.6), Y(6.3));   // canopy band over the shops
    cap(offset(OFF, 0.12), Y(5.6), false); band(offset(OFF, 0.12), OFF, Y(6.3), true);
    {
      const inr = offset(OFF, -0.3);
      style(GREEN, '#6C8746', 0.2); cap(inr, Y(PODIUM_H));
      style(PLAIN, '#3A3936'); walls(inr, Y(PODIUM_H), Y(PODIUM_H + 1.0), true); band(OFF, inr, Y(PODIUM_H + 1.0), true);
    }
    // office floors: cream slab band, recessed dark blue ribbon glass, terrace pavers where the floor above steps back
    PLATES.forEach((r, k) => {
      const y0 = Y(PODIUM_H + k * FLOOR_H), y1 = y0 + FLOOR_H, gl = offset(r, -0.9);
      style(SLAB, '#E3DDD0', 0.1 + k * 0.1); walls(r, y0, y0 + 1.15); cap(r, y0, false);
      band(r, gl, y0 + 1.15, true); band(r, gl, y1, false);
      style(GLASS, '#26364A', 0.13 + k * 0.11); walls(gl, y0 + 1.15, y1);
      style(ROOF, '#C8BFAE', 0.5 + k * 0.05); cap(r, y1);
      // glass guard on the terrace edge, 1.1 m (a dark line in the shader)
      if (k < PLATES.length - 1) { style(PLAIN, '#9AA3A8'); walls(offset(r, -0.05), y1, y1 + 1.1); walls(offset(r, -0.05), y1, y1 + 1.1, true); }
      poly(r, y1, y0, `off-floor${k}`);
    });
    // roof: parapet, rooftop restaurant at the north-west corner, plant room
    const top = PLATES[PLATES.length - 1], yT = Y(PODIUM_H + PLATES.length * FLOOR_H);
    style(SLAB, '#E3DDD0', 0.9); walls(top, yT, yT + 1.1); band(top, offset(top, -0.3), yT + 1.1, true);
    style(PLAIN, '#B8B2A6'); walls(offset(top, -0.3), yT + 0.02, yT + 1.1, true);
    const rest = plate(11, 34, -993.5, -979.5);
    style(STORE, '#2A3238', 0.62); walls(rest, yT, yT + 3.6);
    style(PLAIN, '#4A3B33'); walls(offset(rest, 0.1), yT + 3.6, yT + 5.0); band(offset(rest, 0.1), rest, yT + 3.6, false); cap(offset(rest, 0.1), yT + 5.0);
    style(PLAIN, '#B9B6AE'); box(plate(46, 62, -990, -982), yT + 0.02, yT + 3.2);
    poly(OFF, Y(PODIUM_H), yb, 'off-podium');
    poly(top, yT + 1.1, yT - FLOOR_H, 'off-roof');
    poly(rest, yT + 5.0, yT, 'off-restaurant');
  }

  // ================================================================ Star Metals Residences: the charcoal C
  const RES_TOP = 32.6;
  let resPad = 0;
  {
    const yb = seat(RES);
    resPad = pad;
    const street = (i) => i !== RES_SHARED && !RES_COURT.has(i) && i !== RES_WEST;
    walls(RES, yb, Y(5.0), false, (i) => { if (i === RES_SHARED) return false; if (street(i)) style(STORE, '#24303A', 0.33); else style(CORR, '#3A3C3E', 0.17); });
    style(CORR, '#3A3C3E', 0.17); walls(RES, Y(5.0), Y(RES_TOP + 1.2), false, (i) => i !== RES_SHARED);
    // a thin dark canopy over the shops on the street faces
    style(PLAIN, '#26282A');
    for (let i = 0; i < RES.length / 2; i++) {
      if (!street(i)) continue;
      const j = (i + 1) % (RES.length / 2), ax = RES[2 * i], az = RES[2 * i + 1], bx = RES[2 * j], bz = RES[2 * j + 1];
      const L = Math.hypot(bx - ax, bz - az), nx = (bz - az) / L * 1.6, nz = -(bx - ax) / L * 1.6;
      const r = [bx, bz, ax, az, ax + nx, az + nz, bx + nx, bz + nz];   // positive area; edge 0 (b -> a) is against the building
      walls(r, Y(4.6), Y(5.0), false, (e) => e !== 0); cap(r, Y(5.0)); cap(r, Y(4.6), false);
    }
    roof(RES, Y(RES_TOP), 1.2, '#D6D6D1', '#3A3C3E');
    // condenser rows down both wings
    style(PLAIN, '#A9ABA8');
    for (const [ax, az, bx, bz] of [[-1407.5, -984.7, -1369.0, -962.0], [-1416.0, -906.6, -1368.0, -920.0]]) {
      const L = Math.hypot(bx - ax, bz - az), h = Math.atan2(bz - az, bx - ax), m = Math.floor(L / 3.2);
      for (let k = 1; k < m; k++) {
        const t = k / m, s = (k % 2 ? 1.6 : -1.6);
        box(sq(ax + (bx - ax) * t - Math.sin(h) * s, az + (bz - az) * t + Math.cos(h) * s, 1.3, h), Y(RES_TOP), Y(RES_TOP + 1.1));
      }
    }
    poly(RES, Y(RES_TOP), yb, 'res-c');
  }

  // ================================================================ Star Metals Residences: the silver fan block
  {
    const ring = SIL.ring, yb = seat(SIL_BASE);
    pad = Math.max(pad, resPad);   // one floor grid for the whole complex
    const DECK = RES_TOP - 6.9;
    walls(ring, yb, Y(5.0), false, (i) => { if (i === 0) return false; style(i === 1 ? STORE : SILVER, i === 1 ? '#24303A' : '#BFC3C6', 0.47); });
    walls(ring, Y(5.0), Y(RES_TOP + 1.2), false, (i) => { if (i === 0) return false; style(SILVER, SIL.kinds[i] === 2 ? '#DCDEDF' : '#BFC3C6', 0.47 + (SIL.kinds[i] === 2 ? 0.5 : 0)); });
    // this block sits up to 2 m higher than the C, so close the shared edge above the C's roof (faces east, onto it)
    style(SILVER, '#BFC3C6', 0.47); wall(SIL_BASE[0], SIL_BASE[1], SIL_BASE[2], SIL_BASE[3], resPad + RES_TOP, Y(RES_TOP + 1.2));
    style(ROOF, '#D6D6D1', 0.55); cap(ring, Y(RES_TOP), true, [SIL_HOLE]);
    style(PLAIN, '#C9CCCD'); walls(ring, Y(RES_TOP), Y(RES_TOP + 1.2), true);
    // the parapet is a ring 0.3 m inside the toothed wall would self-cross at the teeth; a cap strip at the top instead
    band(ring, offset(ring, 0.001), Y(RES_TOP + 1.2), true);
    // pool courtyard: white walls two floors high, pavers, pool, a cabana frame
    style(SILVER, '#E4E5E3', 0.91); walls(SIL_HOLE, Y(DECK), Y(RES_TOP), true);
    style(ROOF, '#D9D2C4', 0.7); cap(SIL_HOLE, Y(DECK));
    style(EMIT, '#4FB4C8', 0.2); box(rect(-1450, -1437, -916, -903), Y(DECK), Y(DECK + 0.05));
    style(PLAIN, '#2B2C2E'); box(rect(-1462, -1452, -922, -918), Y(DECK), Y(DECK + 2.6));
    style(GREEN, '#5E7F3A', 0.4); box(rect(-1472, -1466, -924, -899), Y(DECK), Y(DECK + 0.9));
    poly(ring, Y(RES_TOP), yb, 'res-silver', [SIL_HOLE]);
    poly(SIL_HOLE, Y(DECK), yb, 'res-deck');
  }

  // ================================================================ Northside Tavern
  {
    const yb = seat(TAVERN);
    // murals on the two street walls (east and south), stucco elsewhere
    walls(TAVERN, yb, Y(4.4), false, (i) => { if (i === 0 || i === 1) style(MURAL, '#8C8E8A', 0.3 + i * 0.2); else style(STUCCO, '#8C8E8A', 0.6); });
    roof(TAVERN, Y(4.0), 0.4, '#B5B4AE', '#8C8E8A', 0.2);
    poly(TAVERN, Y(4.4), yb, 'tavern');
  }

  // ================================================================ 1050 Brickworks
  {
    const yb = seat(BW);
    const PODH = 22.5, TOPH = 56.9;
    const atrium = (ax, az) => (Math.abs(ax + 1368.6) < 0.2 && Math.abs(az + 553.1) < 0.2) || (Math.abs(ax + 1365.2) < 0.2 && Math.abs(az + 549.5) < 0.2);
    const n = BW.length / 2;
    let u = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = BW[2 * i], az = BW[2 * i + 1], bx = BW[2 * j], bz = BW[2 * j + 1], L = Math.hypot(bx - ax, bz - az);
      if (atrium(ax, az)) { style(CURTAIN, '#26313B', 0.31); wall(ax, az, bx, bz, yb, Y(PODH + 0.8), u); u += L; continue; }
      // the Marietta face next to the atrium: 12 m of glass, then the garage
      let sx = ax, sz = az;
      if (Math.abs(ax + 1359.0) < 0.2 && Math.abs(az + 555.3) < 0.2) {
        const t = 12 / L; sx = ax + (bx - ax) * t; sz = az + (bz - az) * t;
        style(CURTAIN, '#26313B', 0.31); wall(ax, az, sx, sz, yb, Y(PODH + 0.8), u);
      }
      const u1 = u + Math.hypot(sx - ax, sz - az);
      style(STORE, '#28323A', 0.57); wall(sx, sz, bx, bz, yb, Y(5.5), u1);
      style(PRECAST, '#34363A', 0.44); wall(sx, sz, bx, bz, Y(5.5), Y(PODH), u1);
      style(PLAIN, '#C23A32'); wall(sx, sz, bx, bz, Y(PODH), Y(PODH + 0.8), u1);
      u += L;
    }
    {
      const inr = offset(BW, -0.3);
      style(ROOF, '#9E9C96', 0.8); cap(inr, Y(PODH));
      style(PLAIN, '#C23A32'); walls(inr, Y(PODH), Y(PODH + 0.8), true); band(BW, inr, Y(PODH + 0.8), true);
    }
    // podium roof terrace pavers and planters east of the office box
    style(GREEN, '#5F7E3C', 0.6); box(rect(-1322, -1314, -532, -526), Y(PODH), Y(PODH + 0.7));
    // office box: a 0.6 m cantilever all round, dark glass with a lighter top band
    const bx2 = offset(ccw(BW_BOX), 0.6);
    style(CURTAIN, '#26313B', 0.77); walls(bx2, Y(PODH), Y(TOPH + 1.3)); cap(bx2, Y(PODH), false);
    roof(bx2, Y(TOPH), 1.3, '#C9C9C4', '#2A3138');
    {
      // plant room centred on the roof, along the bar
      const cx = -1355.6, cz = -516.9, h = Math.atan2(52.4, 48.3), c = Math.cos(h), s = Math.sin(h), o = [];
      for (const [a, b] of [[-14, -6], [14, -6], [14, 6], [-14, 6]]) o.push(cx + a * c - b * s, cz + a * s + b * c);
      style(PLAIN, '#3C4146'); box(ccw(o), Y(TOPH), Y(TOPH + 4.2));
      poly(ccw(o), Y(TOPH + 4.2), Y(TOPH), 'bw-plant');
    }
    poly(BW, Y(PODH), yb, 'bw-podium');
    poly(bx2, Y(TOPH), Y(PODH), 'bw-box');
  }

  // ================================================================ historic Brickworks lofts
  for (const [r, id, s] of [[LOFT_A, 'loft-a', 0.15], [LOFT_B, 'loft-b', 0.65]]) {
    const yb = seat(r);
    style(BRICK, '#8A4B36', s); walls(r, yb, Y(8.6));
    roof(r, Y(8.0), 0.6, '#8D8B86', '#7E4431', 0.3);
    poly(r, Y(8.6), yb, id);
  }

  // ================================================================ Howell Mill streetscape: young trees and lamps
  {
    const blocked = [OFF, RES, SIL.ring, TAVERN];
    const near = (x, z) => blocked.some((r) => pip(x, z, r) || pip(x, z, offset(r, 1.8)));
    // points along the centreline every `step` metres, offset d (west positive)
    const along = (step, d, fn) => {
      let carry = 0;
      for (let i = 0; i + 3 < HM.length; i += 2) {
        const ax = HM[i], az = HM[i + 1], bx = HM[i + 2], bz = HM[i + 3], L = Math.hypot(bx - ax, bz - az);
        const nx = (bz - az) / L, nz = -(bx - ax) / L;
        for (let t = carry; t < L; t += step) fn(ax + (bx - ax) * t / L + nx * d, az + (bz - az) * t / L + nz * d, nx, nz);
        carry = (carry - L) % step; if (carry < 0) carry += step;
      }
    };
    // Concrete sidewalk on the west side, kerb to shopfronts (the aerial shows paving and cafe tables there; the ground
    // paints lawn). 6 cm proud (sampled every 1.5 m so it follows the 20 m ground mesh) so it clears the ground's own sidewalk tiles where they reach this far; the kerb and
    // end faces run 0.5 m down so no gap shows on the slope. It runs on under the residences and the tavern, hidden.
    {
      const pts = [];   // resampled centreline, every 1.5 m, from z -896 north to z -997
      for (let i = 0; i + 3 < HM.length; i += 2) {
        const ax = HM[i], az = HM[i + 1], bx = HM[i + 2], bz = HM[i + 3], L = Math.hypot(bx - ax, bz - az), m = Math.ceil(L / 1.5);
        for (let k = 0; k < m; k++) { const t = k / m, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (z <= -896 && z >= -997) pts.push([x, z]); }
      }
      const D = []; for (let d = HM_HW + 0.05; d < HM_HW + 16; d += 1.5) D.push(d); D.push(HM_HW + 16);
      // highest visible ground within half a cell, so the slab also clears the ground's raised lot edges (sharp 18 cm steps)
      const gHi = (x, z) => Math.max(gy(x, z), gy(x + 0.75, z), gy(x - 0.75, z), gy(x, z + 0.75), gy(x, z - 0.75));
      const rows = pts.map(([x, z], k) => {
        const [px, pz] = pts[Math.max(0, k - 1)], [qx, qz] = pts[Math.min(pts.length - 1, k + 1)], L = Math.hypot(qx - px, qz - pz);
        const nx = (qz - pz) / L, nz = -(qx - px) / L;   // west of a northbound line
        return D.map((d) => { const sx = x + nx * d, sz = z + nz * d; return [sx, gHi(sx, sz) + 0.06, sz]; });
      });
      style(ROOF, '#BDB7AB', 0.35);
      for (let k = 0; k + 1 < rows.length; k++) for (let j = 0; j + 1 < D.length; j++) {
        const a = rows[k][j], b = rows[k][j + 1], c = rows[k + 1][j + 1], d = rows[k + 1][j], base = nv;
        for (const p of [a, b, c, d]) vx(p[0], p[1], p[2], 0, 1, 0, p[0], p[2]);
        htri(base, base + 1, base + 2, true); htri(base, base + 2, base + 3, true);
      }
      // kerb face along the road, the back edge and the two end faces: skirts from the slab edge to 0.5 m below it
      style(PLAIN, '#A8A398');
      const skirt = (p, q) => {
        const dx = q[0] - p[0], dz = q[2] - p[2], L = Math.hypot(dx, dz), base = nv, nx = dz / L, nz = -dx / L;
        vx(p[0], p[1] - 0.5, p[2], nx, 0, nz, 0, 0); vx(q[0], q[1] - 0.5, q[2], nx, 0, nz, L, 0); vx(q[0], q[1], q[2], nx, 0, nz, L, 0.5); vx(p[0], p[1], p[2], nx, 0, nz, 0, 0.5);
        I.push(base, base + 2, base + 1, base, base + 3, base + 2);
        I.push(base, base + 1, base + 2, base, base + 2, base + 3);   // both sides: cheap, and no culling surprises
      };
      for (let k = 0; k + 1 < rows.length; k++) { skirt(rows[k][0], rows[k + 1][0]); skirt(rows[k + 1][D.length - 1], rows[k][D.length - 1]); }
      for (let j = 0; j + 1 < D.length; j++) { skirt(rows[0][j], rows[0][j + 1]); skirt(rows[rows.length - 1][j], rows[rows.length - 1][j + 1]); }
      treeless([...rows.map((r) => [r[0][0], r[0][2]]), ...rows.slice().reverse().map((r) => [r[D.length - 1][0], r[D.length - 1][2]])].flat());
    }
    // skip the 11th St mouth, the tavern lot and the residences' south drive
    const gap = (x, z) => (z > -931 && z < -914 && x > -1336) || (z > -1006 && z < -998) || (z > -900 && z < -880 && x < -1322);
    const trunk = new THREE.CylinderGeometry(0.11, 0.16, 1, 5, 1, true);
    const crown = new THREE.IcosahedronGeometry(1, 1);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), T = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
    const addGeo = (g, m) => {
      const p = g.attributes.position, nn = g.attributes.normal, idx = g.index, base = nv, nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), w = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m); w.fromBufferAttribute(nn, i).applyMatrix3(nm).normalize();
        vx(v.x, v.y, v.z, w.x, w.y, w.z, v.x + v.z, v.y);
      }
      if (idx) for (let i = 0; i < idx.count; i++) I.push(base + idx.getX(i)); else for (let i = 0; i < p.count; i++) I.push(base + i);
    };
    let ti = 0;
    for (const d of [HM_HW + 2.2, -(HM_HW + 2.2)]) along(9.5, d, (x, z) => {
      if (near(x, z) || gap(x, z)) return;
      const y = gy(x, z) - 0.3, h = 3.6 + 0.8 * ((ti * 0.618) % 1), r = 1.5 + 0.4 * ((ti * 0.381) % 1);
      ti++;
      style(PLAIN, '#5A4A3C'); addGeo(trunk, M.compose(T.set(x, y + (h * 0.6 + 0.3) / 2, z), Q.identity(), S.set(1, h * 0.6 + 0.3, 1)));
      style(GREEN, ti % 3 ? '#5D7F38' : '#6B8A3E', (ti * 0.13) % 1); addGeo(crown, M.compose(T.set(x, y + h, z), Q.setFromAxisAngle(UP, ti), S.set(r, r * 1.3, r)));
      // tree pit kerb, a touch above the new west sidewalk slab (+0.06)
      style(PLAIN, '#4B4A47'); const pit = sq(x, z, 1.4); walls(pit, y, y + 0.43); cap(pit, y + 0.43);
      C2.addCircle(x, z, 0.2, { top: y + h, bottom: y - 1, id: `wm_star_metals:tree${ti}` });
    });
    let li = 0;
    for (const d of [HM_HW + 0.7, -(HM_HW + 0.7)]) along(28, d, (x, z, nx, nz) => {
      if (gap(x, z) || blocked.some((r) => pip(x, z, r))) return;
      const y = gy(x, z) - 0.5, s = d > 0 ? -1.6 : 1.6;   // the arm reaches out over the road
      const hx = x + nx * s, hz = z + nz * s, px = -nz * 0.06, pz = nx * 0.06;
      style(PLAIN, '#2D2F31'); box(sq(x, z, 0.22), y, y + 8.3);
      box(ccw([x + px, z + pz, hx + px, hz + pz, hx - px, hz - pz, x - px, z - pz]), y + 8.1, y + 8.25);
      style(EMIT, '#FFD9A0', 0.1); const head = sq(hx, hz, 0.5); walls(head, y + 7.95, y + 8.1); cap(head, y + 7.95, false);
      style(PLAIN, '#2D2F31'); box(offset(head, 0.04), y + 8.1, y + 8.3);
      C2.addCircle(x, z, 0.14, { top: y + 8.3, bottom: y - 1, id: `wm_star_metals:lamp${li++}` });
    });
  }

  // keep trees and street furniture out of the buildings and the new pool block
  for (const r of [OFF, RES, SIL.ring, TAVERN, BW, LOFT_A, LOFT_B]) treeless(offset(r, 1.5));

  // ------------------------------------------------------------------ mesh
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setAttribute('aW', new THREE.Float32BufferAttribute(A, 4));
  geo.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, facadeMaterial(ctx));
  mesh.name = 'wm_star_metals';
  mesh.matrixAutoUpdate = false;
  const group = new THREE.Group();
  group.add(mesh);
  ctx.castShadow(mesh);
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
vec3 sky(float v) { return mix(uHorizon, uSkyMid, clamp(v / 160.0, 0.0, 1.0)); }
// painterly mural colour fields (noise bands, no imagery)
vec3 mural(float u, float v, float seed) {
  float f = vnoise(vec2(u * 0.22 + seed * 13.0, v * 0.35)) * 0.7 + vnoise(vec2(u * 0.9, v * 1.1) + seed * 7.0) * 0.3;
  float h = fract(f * 3.1 + seed), h2 = vnoise(vec2(u * 2.0, v * 2.0));
  vec3 pal = h < 0.3 ? vec3(0.55, 0.13, 0.11) : h < 0.55 ? vec3(0.13, 0.25, 0.42) : h < 0.8 ? vec3(0.80, 0.60, 0.20) : vec3(0.88, 0.86, 0.80);
  return pal * (0.85 + 0.25 * h2);
}`,
    fragmentMain: /* glsl */ `
float u = vW.x, v = vW.y, seed = vW.w;
int k = int(vW.z + 0.5);
float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4);
float winM = 0.0, avgW = 0.0, litShare = 0.45, glow = 1.0;
vec2 cell = vec2(0.0);
vec3 wallC = vColor;
float sd = floor(seed * 211.0);
if (k == 1 || k == 11) {
  // ---- office glass: ribbon (Star Metals, mullions 1.5 m) / curtain wall (Brickworks, floor lines every 4.3 m)
  bool cw = k == 11;
  float fh = cw ? 4.3 : 4.5, f0 = cw ? 22.5 : 21.0;
  float fy = mod(v - f0, fh);
  float mull = thin(abs(fract(u / 1.5 + 0.5) - 0.5) * 1.5, cw ? 0.06 : 0.045, au);
  float spand = cw ? inside(fy, -0.1, 0.9, av) : 0.0;
  cell = vec2(floor(u / 3.0) + sd, floor((v - f0) / fh));
  float refl = 0.8 + 0.3 * hash2(cell) + 0.15 * vnoise(vec2(u * 0.05 + sd, v * 0.02));
  vec3 glass = wallC * refl + sky(v) * (cw ? 0.07 : 0.10);
  vec3 fin = cw ? vec3(0.13, 0.14, 0.15) : vec3(0.55, 0.57, 0.58);
  albedo = mix(mix(glass, wallC * 0.75, spand), fin, mull);
  float fine = smoothstep(1.0, 3.5, 1.5 / au);
  albedo = mix(mix(glass, fin, 0.08), albedo, fine);
  winM = (1.0 - mull) * (1.0 - spand) * step(f0 + 0.5, v);
  avgW = 0.75 * step(f0 + 0.5, v); litShare = cw ? 0.42 : 0.5;
} else if (k == 2) {
  // ---- concrete slab band: a shadow line at its foot, faint board marks
  albedo = wallC * (0.93 + 0.08 * vnoise(vec2(u * 0.6, v * 3.0) + seed * 30.0));
  albedo *= 1.0 - 0.25 * inside(mod(v - 21.0, 4.5), -0.1, 0.12, av);
} else if (k == 3) {
  // ---- perforated metal screen over the parking levels: slab edges behind it every 3 m
  float fy = mod(v - 6.0, 3.0);
  float perf = 0.86 + 0.2 * smoothstep(0.3, 0.7, abs(fract(u / 0.24) - 0.5) * 2.0) * min(1.0, 0.02 / au);
  albedo = wallC * perf;
  albedo = mix(albedo, wallC * 0.55, inside(fy, 0.0, 0.45, av) * 0.6);
  albedo = mix(albedo, wallC * 1.25, thin(abs(fract(u / 9.0 + 0.5) - 0.5) * 9.0, 0.12, au));   // panel seams
  emissive += vec3(1.0, 0.82, 0.55) * 0.035 * uNight * (1.0 - inside(fy, 0.0, 0.45, av));
} else if (k == 4) {
  // ---- shopfront glass: mullions every 1.6 m, a transom, warm at night
  float fh = v < 5.6 ? 5.6 : 4.5, fy = v < 5.6 ? v : mod(v - 5.6, fh);
  float mull = thin(abs(fract(u / 1.6 + 0.5) - 0.5) * 1.6, 0.05, au);
  float tran = thin(abs(fy - 3.4), 0.05, av) + inside(fy, -1.0, 0.35, av);
  cell = vec2(floor(u / 6.4) + sd, floor(v / 4.5) + 40.0);
  vec3 glass = wallC * (0.8 + 0.3 * hash2(cell)) + sky(v) * 0.1;
  albedo = mix(glass, vec3(0.12, 0.12, 0.13), max(mull, min(tran, 1.0)));
  winM = (1.0 - mull) * (1.0 - min(tran, 1.0)) * 0.6;
  if (seed > 0.9 && v < 5.6 && hash2(vec2(floor(u / 6.4), 3.0)) < 0.55) {   // painted panels between the shop bays
    float m = inside(fy, 0.4, 5.0, av) * inside(mod(u, 6.4), 0.2, 6.2, au);
    albedo = mix(albedo, mural(u, v, seed), m); winM *= 1.0 - m;
  }
  avgW = 0.8; litShare = 0.8; glow = 0.7;
} else if (k == 5 || k == 6) {
  // ---- corrugated metal apartments: charcoal punched windows (5), silver piers and balconies (6); floors from 5 m
  bool sil = k == 6;
  float fh = 3.45, bw = sil ? 3.6 : 3.3;
  float fv = v - 5.0, fi = floor(fv / fh), fy = fv - fi * fh;
  float bi = floor(u / bw), fx = u - bi * bw;
  cell = vec2(bi + sd, fi);
  float rib = 0.9 + 0.16 * smoothstep(0.2, 0.8, abs(fract(u / 0.16) - 0.5) * 2.0) * min(1.0, 0.012 / au);
  vec3 panel = wallC * rib;
  vec3 glass = vec3(0.05, 0.065, 0.08) * (0.8 + 0.5 * hash2(cell)) + sky(v) * 0.12;
  float win, frame;
  if (!sil) {
    win = inside(fx, 0.45, bw - 0.45, au) * inside(fy, 0.55, fh - 0.45, av);
    frame = win * (1.0 - inside(fx, 0.55, bw - 0.55, au) * inside(fy, 0.65, fh - 0.55, av)) + win * thin(abs(fx - 0.5 * bw), 0.04, au);
    albedo = mix(panel, mix(glass, vec3(0.06), frame), win);
  } else {
    float pier = 1.0 - inside(fx, 0.35, bw - 0.35, au);
    float bal = step(0.55, hash2(vec2(bi + sd, 7.0)));
    win = (1.0 - pier) * inside(fy, 0.75, fh - 0.15, av);
    float sp = (1.0 - pier) * (1.0 - win);
    vec3 recess = mix(glass, vec3(0.04), 0.35);
    float rail = bal * thin(abs(fy - 1.75), 0.04, av) * win;
    frame = win * thin(abs(fract(fx / (bw / 3.0) + 0.5) - 0.5) * (bw / 3.0), 0.035, au) * (1.0 - bal);
    vec3 c = mix(panel * 0.82, mix(bal > 0.5 ? recess : glass, vec3(0.08), max(frame, rail)), win);
    albedo = mix(c, vec3(0.9, 0.91, 0.91) * rib, pier);
    albedo = mix(albedo, panel * 0.7, sp * 0.4);
  }
  float fine = smoothstep(1.2, 3.5, min(bw / au, fh / av));
  avgW = sil ? 0.5 : 0.42;
  albedo = mix(mix(panel, glass, avgW), albedo, fine);
  albedo = v < 5.0 ? panel : albedo;
  winM = win * step(5.0, v);
  avgW *= step(5.0, v); litShare = 0.48;
} else if (k == 7) {
  albedo = wallC * (0.88 + 0.18 * fbm3(vWorld.xz * 0.15 + seed * 40.0));
} else if (k == 8) {
  albedo = wallC * (0.7 + 0.5 * fbm3(vWorld.xz * 0.5 + seed * 20.0));
} else if (k == 9) {
  albedo = wallC;
  emissive += wallC * 1.2 * uNight;
} else if (k == 10) {
  // ---- red brick loft: running bond, big steel-framed windows (4 m bays, two floors)
  float fh = 4.0, bw = 4.0;
  float fi = floor(v / fh), fy = v - fi * fh, bi = floor(u / bw), fx = u - bi * bw;
  float course = floor(v / 0.075);
  float mort = max(thin(abs(fract(v / 0.075 + 0.5) - 0.5) * 0.075, 0.006, av), thin(abs(fract(u / 0.21 + 0.5 * mod(course, 2.0) + 0.5) - 0.5) * 0.21, 0.006, au));
  vec3 brick = wallC * (0.85 + 0.3 * hash2(vec2(floor(u / 0.21 + 0.5 * mod(course, 2.0)), course)));
  brick = mix(brick, vec3(0.62, 0.58, 0.52), mort * smoothstep(0.02, 0.006, max(au, av)));
  float win = inside(fx, 0.7, bw - 0.7, au) * inside(fy, 0.9, fh - 0.45, av) * step(v, 7.6);
  float bars = max(thin(abs(fract((fx - 0.7) / 0.65 + 0.5) - 0.5) * 0.65, 0.03, au), thin(abs(fract((fy - 0.9) / 0.66 + 0.5) - 0.5) * 0.66, 0.03, av));
  cell = vec2(bi + sd, fi);
  vec3 glass = vec3(0.06, 0.07, 0.075) * (0.8 + 0.5 * hash2(cell)) + sky(v) * 0.1;
  albedo = mix(brick, mix(glass, vec3(0.07), bars), win);
  float fine = smoothstep(1.2, 3.5, min(bw / au, fh / av));
  albedo = mix(mix(wallC * 0.95, glass, 0.3), albedo, fine);
  winM = win * (1.0 - bars); avgW = 0.3; litShare = 0.55;
} else if (k == 12) {
  // ---- dark precast garage: 4.2 m bays, 3.4 m levels over the 5.5 m shops, louvred openings
  float fv = v - 5.5, fi = floor(fv / 3.4), fy = fv - fi * 3.4, fx = mod(u, 4.2);
  float open = inside(fx, 0.55, 3.65, au) * inside(fy, 0.9, 3.0, av);
  float louv = 0.55 + 0.45 * smoothstep(0.3, 0.7, abs(fract(fy / 0.18) - 0.5) * 2.0) * min(1.0, 0.015 / av);
  albedo = mix(wallC * (0.95 + 0.08 * vnoise(vec2(u, v) * 0.7)), vec3(0.05, 0.055, 0.06) * louv * 1.6, open);
  emissive += vec3(1.0, 0.85, 0.6) * 0.03 * uNight * open;
} else if (k == 13 || k == 14) {
  // ---- stucco bar: small barred windows; the street walls carry murals in blocks of colour
  albedo = wallC * (0.9 + 0.14 * vnoise(vec2(u, v) * 1.3 + seed * 9.0));
  if (k == 14) {
    float m = inside(v, 0.3, 3.8, av) * inside(mod(u, 14.0), 0.6, 13.4, au);
    albedo = mix(albedo, mural(u, v, seed), m * 0.92);
  }
  float fx = mod(u, 5.0);
  float win = inside(fx, 1.6, 3.2, au) * inside(v, 1.2, 2.5, av) * step(0.5, hash2(vec2(floor(u / 5.0), seed * 9.0)));
  float bars = thin(abs(fract(fx / 0.2 + 0.5) - 0.5) * 0.2, 0.02, au);
  albedo = mix(albedo, mix(vec3(0.05, 0.05, 0.06), vec3(0.15), bars), win);
  emissive += vec3(1.0, 0.45, 0.25) * 0.5 * uNight * win * (1.0 - bars);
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
