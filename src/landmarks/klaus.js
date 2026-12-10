// Christopher W. Klaus Advanced Computing Building (Perkins+Will, 2006), the Binary Bridge to the College of
// Computing and the paved parts of the Computer Science and Engineering Quadrangle. Research: research/klaus_ece.md
// (photos C1-C5, A1, A2, N1-N5 and the aerial). Contracts: AGENTS.md.
// From Ferst Drive: one 180 m arc (R 128.2 m about (15.3, -255.9)) of pale-aqua curtain wall striped with white sun
// louvers under a continuous cantilevered white visor, over a recessed colonnade on a red-brick base storey; the grand
// stair climbs through the portal under the KLAUS ADVANCED COMPUTING BUILDING band into the courtyard. From the
// courtyard: brick wings, the glass atrium with paired white fins above the roofline, the Binary Bridge.
// One merged mesh, ONE material: brick coursing, mullions, the visor grille, the sign, binary frit and night light are
// painted in the fragment shader from a per-vertex kind (aK). Coplanar layers are offset a few cm at build time.

export const meta = {
  key: 'klaus',
  name: 'Klaus Advanced Computing Building',
  osmIds: ['w42706123', 'w42105298'],   // the building and the Binary Bridge footway (built here)
  anchor: [112, -270],
  facts: [
    'Opened 2006 · Perkins+Will · LEED Gold',
    'A 180 m curved facade under a white steel visor',
    'Labs for the College of Computing and ECE',
    'Binary Bridge: its glass spells KLAUS in 0s and 1s',
  ],
};

// Surface kinds painted by the shader (aK.x). aK.y, aK.z: per-kind parameters. aK.w: radius of a curved wall (u = bearing * R).
const PLAIN = 0, BRICK = 1, CW = 2, L1 = 3, VISOR = 4, BAND = 5, ROOF = 6, GLASS = 7, BINARY = 8, CANOPY = 9, PAVE = 10,
  PANEL = 11, LAMP = 12, BED = 13, STONE = 14, STAIR = 15;

// The east arc, fitted to the OSM outline (residual <= 0.11 m). Bearings are compass angles from its centre.
const CX = 15.3, CZ = -255.9, D2R = Math.PI / 180;
const R_VIS = 128.2, R_B = 124.75, R_O = 124.4, R_L1 = 123.55, R_BAND = 124.95, R_IN = 108.2, R_W = 133.6;
const TH_N = 36.7 * D2R, TH_S = 117.1 * D2R, NSEG = 64, DTH = (TH_S - TH_N) / NSEG, PIER = 4.5 / R_O;
// Datums (world y). Courtyard ~-0.2 and east plaza ~-6.7 (DEM); heights from C2 (door scale) and A1, +-2 m.
const Y_COURT = -0.2, Y_BRICK = -0.3, Y_L1 = 2.0, Y_BAND = 3.25, Y_CW = 12.9, Y_ROOF = 12.6, Y_PAR = 13.2;
const Y_VIS = 13.75, Y_FAN = 12.0, Y_SW = 8.6, Y_ATR = 14.8, Y_FIN = 17.4, Y_DECK = 7.2;
const LOUVERS = [4.625, 6.0, 7.375, 8.75, 10.125, 11.5];   // one blade per curtain-wall unit (1.375 m)
// Portal on the stair axis: facade opening z -259.55..-247.35; the open-air notch behind it z -258.8..-248.1.
const Z_PN = -259.55, Z_PS = -247.35, Z_NN = -258.8, Z_NS = -248.1, Z_AX = -253.45;
// The grand stair: the lower flight runs between cheek walls (z Z_LN..Z_LS), the upper flight in the portal between
// the grey tower and the mesh box (Z_UN..Z_US). The walls and both boxes end on the column line, x X_MOUTH.
const Z_LN = -257.65, Z_LS = -249.25, Z_UN = -256.6, Z_US = -250.3, X_MOUTH = 140.15;
// The Binary Bridge (OSM way 42105298): Klaus atrium (east end) to the CCB (west end, lands at grade).
const BR_E = [62.8, -267.9], BR_W = [-2.8, -268.7];

const A = (R, t) => [CX + R * Math.sin(t), CZ - R * Math.cos(t)];
const thAt = (z, R) => Math.acos((CZ - z) / R);
const xAt = (z, R) => CX + Math.sqrt(R * R - (z - CZ) * (z - CZ));
const radial = (t, s = 1) => [Math.sin(t) * s, 0, -Math.cos(t) * s];
const steps = (t0, t1) => Math.max(1, Math.round(Math.abs(t1 - t0) / DTH));
const arcPts = (R, t0, t1) => { const n = steps(t0, t1), o = []; for (let i = 0; i <= n; i++) o.push(A(R, t0 + ((t1 - t0) * i) / n)); return o; };
const flat = (pts) => new Float32Array(pts.flat());

export async function build(ctx) {
  const { THREE } = ctx;
  const H = ctx.heightAt;
  const osm = ctx.world.buildings.find((b) => b.id === 'w42706123');
  const yLow = Math.min(osm ? osm.y0 : -4.3, H(156, Z_AX)) - 1.6;   // every wall starts below the lowest grade
  const low = yLow - 2;
  const C = (h) => ctx.look.lin(h);
  const col = {
    brick: C('#8E4F42'), glass: C('#6E8FA5'), white: C('#E6E6E2'), steel: C('#E8E8E4'), under: C('#CFD2D3'),
    cream: C('#E2DFD6'), band: C('#E4E6E6'), ledge: C('#D3CDBF'), roof: C('#BDBCB6'), panel: C('#8F9498'),
    soffit: C('#9A8F84'), tower: C('#8C9194'), bed: C('#6B5040'), stone: C('#9E9A90'), cap: C('#C2BFB6'),
    step: C('#CEC8BB'), riser: C('#8F8A80'), concrete: C('#C9C4B8'), plaza: C('#DDD3C4'), deck: C('#BCB8AE'),
    canopy: C('#D8D7D2'), binary: C('#9DBDB8'), guard: C('#A9ADB0'), louvred: C('#E3DFD3'), mech: C('#C4C5C2'),
    black: C('#1F2123'), silver: C('#B8BCBF'), lampGlass: C('#E9DFC4'), louver: C('#A9B0B5'), door: C('#3B3F42'),
  };
  const G = builder();

  // ---------------------------------------------------------------- curved helpers
  const yv = (y, t) => (typeof y === 'function' ? y(t) : y);
  // curved wall at radius R over bearings t0..t1; dir 1 faces away from the arc centre, -1 toward it
  function arcWall(R, t0, t1, y0, y1, c, k, dir = 1) {
    const n = steps(t0, t1), kk = [k[0], k[1] || 0, k[2] || 0, R];
    for (let i = 0; i < n; i++) {
      const ta = t0 + ((t1 - t0) * i) / n, tb = t0 + ((t1 - t0) * (i + 1)) / n;
      const [ax, az] = A(R, ta), [bx, bz] = A(R, tb), na = radial(ta, dir), nb = radial(tb, dir);
      G.quadN([[ax, yv(y0, ta), az], [bx, yv(y0, tb), bz], [bx, yv(y1, tb), bz], [ax, yv(y1, ta), az]], [na, nb, nb, na], c, kk);
    }
  }
  // annular strip from its inner edge (R0, y0) to its outer edge (R1 > R0, y1); up 1 faces up, -1 down
  function arcStrip(R0, y0, R1, y1, t0, t1, up, c, k) {
    const n = steps(t0, t1), kk = [k[0], k[1] || 0, k[2] || 0, 0];
    for (let i = 0; i < n; i++) {
      const ta = t0 + ((t1 - t0) * i) / n, tb = t0 + ((t1 - t0) * (i + 1)) / n;
      const [a0x, a0z] = A(R0, ta), [b0x, b0z] = A(R0, tb), [a1x, a1z] = A(R1, ta), [b1x, b1z] = A(R1, tb);
      const ya0 = yv(y0, ta), yb0 = yv(y0, tb), ya1 = yv(y1, ta), yb1 = yv(y1, tb);
      const dR = R1 - R0, dy = (ya1 + yb1 - ya0 - yb0) / 2, l = Math.hypot(dR, dy), nr = (-dy / l) * up, ny = (dR / l) * up;
      const ra = radial(ta, nr), rb = radial(tb, nr), na = [ra[0], ny, ra[2]], nb = [rb[0], ny, rb[2]];
      G.quadN([[a0x, ya0, a0z], [b0x, yb0, b0z], [b1x, yb1, b1z], [a1x, ya1, a1z]], [na, nb, nb, na], c, kk);
    }
  }
  // radial wall at bearing t; side 1 faces toward larger bearings (south), -1 toward smaller (north)
  function radialWall(t, R0, R1, y0, y1, side, c, k) {
    const [ax, az] = A(R0, t), [bx, bz] = A(R1, t);
    G.poly([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [Math.cos(t) * side, 0, Math.sin(t) * side], c, [k[0], k[1] || 0, k[2] || 0, 0]);
  }
  // walls on every edge of a ring ([x, z] points) whose `shared` flag is off, faces out
  function ringWalls(ring, shared, y0, y1, c, k) {
    const n = ring.length, pos = signedArea(ring) > 0;
    for (let i = 0; i < n; i++) {
      if (shared[i]) continue;
      const a = ring[i], b = ring[(i + 1) % n];
      if (pos) G.wall(a[0], a[1], b[0], b[1], y0, y1, c, k); else G.wall(b[0], b[1], a[0], a[1], y0, y1, c, k);
    }
  }
  // parapet inner faces and coping on the unshared edges of a ring
  function parapet(ring, shared, yRoof, yTop, c, k, cap) {
    const pos = signedArea(ring) > 0, r = pos ? ring : [...ring].reverse(), sh = pos ? shared : ring.map((_, i) => shared[(ring.length * 2 - 2 - i) % ring.length]);
    const inner = offsetRing(flat(r), 0.3), n = r.length;
    for (let i = 0; i < n; i++) {
      if (sh[i]) continue;
      const j = (i + 1) % n, ix = inner[i * 2], iz = inner[i * 2 + 1], jx = inner[j * 2], jz = inner[j * 2 + 1];
      G.wall(jx, jz, ix, iz, yRoof, yTop, c, k);
      G.poly([[r[i][0], yTop, r[i][1]], [r[j][0], yTop, r[j][1]], [jx, yTop, jz], [ix, yTop, iz]], [0, 1, 0], cap, [PLAIN]);
    }
  }

  // ---------------------------------------------------------------- the east arc (C1-C4, A2)
  const T0 = TH_N + PIER, T1 = TH_S - PIER;               // curtain-wall range between the brick end piers
  const tPN = (R) => thAt(Z_PN, R), tPS = (R) => thAt(Z_PS, R);
  // Base storey: red brick with tall white-framed slot windows, broken by the portal.
  for (const [a, b] of [[TH_N, tPN(R_B)], [tPS(R_B), TH_S]]) arcWall(R_B, a, b, yLow, Y_BRICK, col.brick, [BRICK, 1]);
  // L1: gridded glass recessed behind cream columns, on a cast-stone ledge, under the white band.
  for (const [a, b] of [[T0, tPN(R_L1)], [tPS(R_L1), T1]]) {
    arcWall(R_L1, a, b, Y_BRICK, Y_L1, col.glass, [L1]);
    arcStrip(R_L1, Y_BRICK, R_B, Y_BRICK, a, b, 1, col.ledge, [PLAIN]);
  }
  for (const [a, b] of [[T0, tPN(R_BAND)], [tPS(R_BAND), T1]]) arcStrip(R_L1, Y_L1, R_BAND, Y_L1, a, b, -1, col.white, [PLAIN, 0.25]);
  const colsAt = (a, b) => { const n = Math.max(1, Math.round(((b - a) * R_O) / 6.2)), o = []; for (let i = 1; i < n; i++) o.push(a + ((b - a) * i) / n); return o; };
  for (const t of [...colsAt(T0, tPN(R_O)), ...colsAt(tPS(R_O), T1)]) {
    const [x, z] = A(R_O + 0.12, t);
    G.box(x, z, Math.sin(t), -Math.cos(t), 0.32, 0.45, Y_BRICK - 0.02, Y_L1 + 0.02, col.cream, [PLAIN], false);
  }
  // The white band (name sign over the portal) runs the whole arc; the curtain wall and the fascia above it.
  arcWall(R_BAND, TH_N, TH_S, Y_L1, Y_BAND, col.band, [BAND]);
  arcStrip(R_O, Y_BAND, R_BAND, Y_BAND, TH_N, TH_S, 1, col.white, [PLAIN]);
  radialWall(TH_N, R_B - 0.05, R_BAND, Y_L1, Y_BAND, -1, col.white, [PLAIN]);
  radialWall(TH_S, R_B - 0.05, R_BAND, Y_L1, Y_BAND, 1, col.white, [PLAIN]);
  arcWall(R_O, T0, T1, Y_BAND, Y_CW, col.glass, [CW]);
  arcWall(R_O, T0, T1, Y_CW, Y_VIS, col.white, [PLAIN]);
  // Brick end piers (A2), full height.
  for (const [a, b, s] of [[TH_N, T0, 1], [T1, TH_S, -1]]) {
    arcWall(R_B, a, b, Y_BRICK - 0.01, Y_VIS, col.brick, [BRICK]);
    const t = s > 0 ? b : a;
    radialWall(t, R_L1 - 0.02, R_B, Y_BRICK, Y_L1, s, col.brick, [BRICK]);
    radialWall(t, R_O - 0.02, R_B, Y_BAND, Y_VIS, s, col.brick, [BRICK]);
  }
  // Sun louvers: one white blade per curtain-wall unit, ~0.8 m deep, tipped down ~30 deg (N5), so from the plaza
  // they read as thin light lines (C2) rather than bands.
  for (const y of LOUVERS) {
    arcStrip(R_O + 0.03, y, R_O + 0.8, y - 0.45, T0, T1, 1, col.steel, [PLAIN]);
    arcStrip(R_O + 0.03, y - 0.06, R_O + 0.8, y - 0.51, T0, T1, -1, col.louver, [PLAIN]);
  }
  // The visor: a grille slab on tapered radial ribs, cantilevered from the fascia to the OSM outline, with an edge beam.
  const R_V1 = R_VIS - 0.25, yVb = Y_VIS - 0.15;
  arcStrip(R_O, Y_VIS, R_V1, Y_VIS, TH_N, TH_S, 1, col.steel, [VISOR, 1]);
  arcStrip(R_O, yVb, R_V1, yVb, TH_N, TH_S, -1, col.steel, [VISOR, 0]);
  arcWall(R_VIS, TH_N, TH_S, Y_VIS - 0.5, Y_VIS + 0.1, col.steel, [PLAIN]);
  arcWall(R_V1, TH_N, TH_S, Y_VIS - 0.5, Y_VIS + 0.1, col.steel, [PLAIN], -1);
  arcStrip(R_V1, Y_VIS - 0.5, R_VIS, Y_VIS - 0.5, TH_N, TH_S, -1, col.under, [PLAIN]);
  arcStrip(R_V1, Y_VIS + 0.1, R_VIS, Y_VIS + 0.1, TH_N, TH_S, 1, col.steel, [PLAIN]);
  for (const [t, s] of [[TH_N, -1], [TH_S, 1]]) radialWall(t, R_O, R_VIS, Y_VIS - 0.5, Y_VIS + 0.1, s, col.steel, [PLAIN]);
  for (let i = 0; i <= NSEG; i++) {
    const t = TH_N + i * DTH, gx = Math.cos(t), gz = Math.sin(t), w = 0.07;
    const p = (R, y, s) => { const [x, z] = A(R, t); return [x + gx * w * s, y, z + gz * w * s]; };
    for (const s of [-1, 1]) G.poly([p(R_O, Y_CW + 0.05, s), p(R_V1, Y_VIS - 0.45, s), p(R_V1, yVb, s), p(R_O, yVb, s)], [gx * s, 0, gz * s], col.steel, [PLAIN]);
    G.poly([p(R_O, Y_CW + 0.05, -1), p(R_V1, Y_VIS - 0.45, -1), p(R_V1, Y_VIS - 0.45, 1), p(R_O, Y_CW + 0.05, 1)], [0, -1, 0], col.under, [PLAIN]);
  }
  // Roof of the arc bar, the fascia's back and the inner parapet.
  arcStrip(R_IN, Y_ROOF, R_O, Y_ROOF, TH_N, TH_S, 1, col.roof, [ROOF]);
  arcWall(R_O - 0.3, TH_N, TH_S, Y_ROOF, Y_VIS, col.white, [PLAIN], -1);
  arcStrip(R_O - 0.3, Y_VIS, R_O, Y_VIS, TH_N, TH_S, 1, col.white, [PLAIN]);
  arcWall(R_IN + 0.3, TH_N, TH_S, Y_ROOF, Y_PAR, col.brick, [BRICK], 1);
  arcStrip(R_IN, Y_PAR, R_IN + 0.3, Y_PAR, TH_N, TH_S, 1, col.white, [PLAIN]);
  // Inner face of the arc bar: brick over the north-west lot, louvered glass over the low south wing (A1).
  const tFan = Math.atan2(103.9 - CX, CZ + 317.9), tNN = thAt(Z_NN, R_IN), tNS = thAt(Z_NS, R_IN);
  arcWall(R_IN, TH_N, tFan, yLow, Y_PAR, col.brick, [BRICK, 2], -1);
  arcWall(R_IN, tFan, tNN, Y_FAN - 0.3, Y_PAR, col.brick, [BRICK], -1);
  // In the notch: a two-storey white-grid glazed front under a brick band, then louvered glass (A1). The portal
  // passes under it; storefront glass either side of a central opening (C2 crop). The portal ceiling is the L2 floor
  // at the band's top: from the stair the courtyard and sky show tall above the top step (2021-24 photos).
  arcWall(R_IN, tNN, tNS, Y_BAND, 8.3, col.glass, [GLASS, 1, 99], -1);
  arcWall(R_IN, tNN, tNS, 8.3, 9.1, col.brick, [BRICK], -1);
  arcWall(R_IN, tNN, tNS, 9.1, Y_PAR, col.glass, [CW, 1], -1);
  const store = [[tNN, thAt(Z_AX - 2.3, R_IN)], [thAt(Z_AX + 2.3, R_IN), tNS]];
  for (const [a, b] of store) for (const d of [-1, 1]) arcWall(R_IN - 0.05, a, b, Y_COURT - 0.05, Y_BAND, col.glass, [GLASS, 1, 99], d);
  arcWall(R_IN, tNS, TH_S, Y_SW - 0.3, Y_PAR, col.glass, [CW, 1], -1);
  // Radial end faces: brick.
  radialWall(TH_N, R_IN, R_B, yLow, Y_VIS, -1, col.brick, [BRICK]);
  radialWall(TH_S, R_IN, R_B, yLow, Y_VIS, 1, col.brick, [BRICK]);

  // ---------------------------------------------------------------- the portal and the grand stair (C2, C3)
  const pw = (z, R) => [xAt(z, R), z];
  for (const [z, face, zn] of [[Z_PN, 1, Z_NN], [Z_PS, -1, Z_NS]]) {
    const o = pw(z, R_B), i = pw(z, R_IN), r = pw(zn, R_IN);
    G.poly([[o[0], yLow, z], [i[0], yLow, z], [i[0], Y_BAND, z], [o[0], Y_BAND, z]], [0, 0, face], col.panel, [PANEL, 1.2, 0.9]);
    G.poly([[i[0], yLow, z], [r[0], yLow, zn], [r[0], Y_BAND, zn], [i[0], Y_BAND, z]], [1, 0, 0], col.panel, [PANEL, 1.2, 0.9]);
  }
  // The band is a deep beam over the mouth on the columns; behind it the ceiling.
  const R_BM = R_O - 0.4, under = (R0, R1, y) => G.hpoly([...arcPts(R0, tPN(R0), tPS(R0)), ...arcPts(R1, tPS(R1), tPN(R1))].flat(), y, false, col.soffit, [PLAIN, 0.45]);
  under(R_IN, R_BM, Y_BAND);
  under(R_BM, R_BAND, Y_L1);
  arcWall(R_BM, tPN(R_BM), tPS(R_BM), Y_L1, Y_BAND, col.soffit, [PLAIN, 0.45], -1);
  // The Progress Pride Staircase: painted by the artist Ting for the Pride Alliance, unveiled 22 July 2021 and still
  // painted in 2024-26 photos. Each riser and the tread above it share a colour. Lower flight, plaza to the column
  // line, bottom up: purple 4, blue 4, green 1 + the deep green landing, green 1, yellow 5, orange 5, red 1 (its tread
  // is the short top landing round the centre column). Upper flight in the portal: pink 2, white 4, light blue 2 (its
  // tread is a landing), black 6, brown 1. 36 risers carry the datums (plaza ~-6.6, courtyard -0.2): 0.18 m risers
  // on 0.37 m treads.
  const RUNS = [['#8A3A82', 4], ['#4466C8', 4], ['#22A85A', 2], ['#F0D51E', 5], ['#F28A26', 5], ['#E53946', 1],
    ['#E3A3B6', 2], ['#E8E6E3', 4], ['#74AEE0', 2], ['#1C1B1D', 6], ['#6A4520', 1]];
  const paint = RUNS.flatMap(([h, n]) => Array(n).fill(C(h)));
  const NR = paint.length, NL = 21, NM = 29, TD = 0.37, LAND = 1.95, LAND2 = 1.2, X_UP = 139.1;
  const xr = [];                                          // face of riser k; tread k runs west from it to riser k + 1
  xr[NL] = 140.3;
  for (let k = NL - 1; k >= 1; k--) xr[k] = xr[k + 1] + (k === 9 ? LAND : TD);
  xr[NL + 1] = X_UP;
  for (let k = NL + 2; k <= NR; k++) xr[k] = xr[k - 1] - (k === NM + 1 ? LAND2 : TD);
  const X_FLOOR = xr[NR] - TD, yBase = H(xr[1], Z_AX) + 0.08, rise = (Y_COURT - yBase) / NR, yk = (k) => yBase + rise * k;
  // In the portal, either side of the upper flight: a grey metal-panel tower from the plaza to the band on the north,
  // with a door at plaza level, and a lower grey mesh enclosure on the south. Their east faces stand on the column
  // line; the side columns are inside them (C2, 2021-26 photos).
  const TWR = [(X_FLOOR + X_MOUTH) / 2, (Z_PN + 0.02 + Z_UN) / 2, (X_MOUTH - X_FLOOR) / 2, (Z_UN - Z_PN - 0.02) / 2];
  G.box(TWR[0], TWR[1], 1, 0, TWR[2], TWR[3], yLow, Y_BAND + 0.01, col.tower, [PANEL, 0.9, 1.5], false);
  { const g = H(X_MOUTH + 0.6, -258.8) + 0.05, x = X_MOUTH + 0.02;
    G.poly([[x, g - 0.2, -259.3], [x, g - 0.2, -258.3], [x, g + 2.2, -258.3], [x, g + 2.2, -259.3]], [1, 0, 0], col.door, [PLAIN]); }
  const GRD = [TWR[0], (Z_US + Z_PS) / 2, TWR[2], (Z_PS - Z_US) / 2, Y_COURT + 0.6];
  G.box(GRD[0], GRD[1], 1, 0, GRD[2], GRD[3], yLow, GRD[4], col.tower, [PANEL, 1.15, 0.5]);
  // South of the stair the brick base runs on to the cheek wall, under the mesh box (C2).
  G.poly([[X_MOUTH + 0.01, yLow, Z_LS + 0.35], [X_MOUTH + 0.01, yLow, Z_PS], [X_MOUTH + 0.01, Y_BRICK, Z_PS], [X_MOUTH + 0.01, Y_BRICK, Z_LS + 0.35]], [1, 0, 0], col.brick, [BRICK]);
  { const x0 = xAt(Z_PS, R_B) - 0.02;   // its return to the base storey's face
    G.poly([[x0, yLow, Z_PS], [X_MOUTH + 0.01, yLow, Z_PS], [X_MOUTH + 0.01, Y_BRICK, Z_PS], [x0, Y_BRICK, Z_PS]], [0, 0, 1], col.brick, [BRICK]); }
  // Round white columns: one on the landing, one on the brick base at each edge of the portal (C2, 2021 photos).
  const portalCols = [[Z_PN - 0.45, R_O - 0.1, Y_BRICK], [Z_AX, R_O, yLow], [Z_PS + 0.45, R_O - 0.1, Y_BRICK]].map(([z, R, y]) => [...A(R, thAt(z, R)), y]);
  for (const [x, z, y] of portalCols) G.cyl(x, z, 0.39, y, Y_L1 + 0.02, 12, col.steel, [PLAIN]);
  const stair = [];                                       // walkable treads [x0, x1, z0, z1, top]
  const tread = (x0, x1, z0, z1, y, c, k) => { G.poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, 1, 0], c, k); stair.push([x0, x1, z0, z1, y]); };
  for (let k = 1; k <= NR; k++) {
    const up = k > NL, z0 = up ? Z_UN : Z_LN, z1 = up ? Z_US : Z_LS, x = xr[k], y = yk(k), yb = k === 1 ? yBase - 0.4 : yk(k - 1);
    G.poly([[x, yb, z0], [x, yb, z1], [x, y, z1], [x, y, z0]], [1, 0, 0], paint[k - 1], [STAIR]);
    if (k === NL) { tread(X_MOUTH, x, Z_LN, Z_LS, y, paint[k - 1], [STAIR]); tread(X_UP, X_MOUTH, Z_UN, Z_US, y, paint[k - 1], [STAIR]); }
    else tread(k === NR ? X_FLOOR : xr[k + 1], x, z0, z1, y, paint[k - 1], [STAIR]);
  }
  tread(123.0, X_FLOOR, Z_PN, Z_PS, Y_COURT, col.step, [PLAIN]);   // the floor through the portal at courtyard level
  // Concrete cheek walls: a straight sloped top, a stainless handrail on brackets along the nosings, louvered step
  // lights and a stainless guard on top (2021 photos). They run from the plaza to the tower and the mesh box.
  const XW = xr[1] + 0.3, sW = (yk(NL) - yk(1)) / (xr[1] - xr[NL]), wTop = (x) => yk(1) + 0.9 + (xr[1] - x) * sW;
  const nose = [[xr[1] + 0.25, yk(1) - (0.25 * rise) / TD], [xr[9], yk(9)], [xr[10] + TD, yk(9)], [xr[NL], yk(NL)], [X_MOUTH + 0.05, yk(NL)]];
  const noseAt = (x) => { for (let i = 0; i < nose.length - 1; i++) { const [xa, ya] = nose[i], [xb, yb] = nose[i + 1]; if (x <= xa && x >= xb) return ya + ((yb - ya) * (xa - x)) / (xa - xb); } return yk(NL); };
  const rail = (pts, z) => { for (let i = 0; i < pts.length - 1; i++) G.rod([pts[i][0], pts[i][1] + 0.86, z], [pts[i + 1][0], pts[i + 1][1] + 0.86, z], 0.025, 4, col.silver, [PLAIN]); };
  const cheeks = [];
  for (const [zo, zi, s] of [[Z_LN - 0.35, Z_LN, 1], [Z_LS + 0.35, Z_LS, -1]]) {   // outer face, inner face, inner normal z
    const ya = wTop(X_MOUTH), yb = wTop(XW), zc = (zo + zi) / 2;
    for (const [z, f] of [[zo, -s], [zi, s]]) G.poly([[X_MOUTH, yLow, z], [XW, yLow, z], [XW, yb, z], [X_MOUTH, ya, z]], [0, 0, f], col.concrete, [PLAIN]);
    G.poly([[X_MOUTH, ya, zo], [XW, yb, zo], [XW, yb, zi], [X_MOUTH, ya, zi]], [0, 1, 0], col.concrete, [PLAIN]);
    G.poly([[XW, yLow, zo], [XW, yLow, zi], [XW, yb, zi], [XW, yb, zo]], [1, 0, 0], col.concrete, [PLAIN]);
    rail(nose, zi + 0.07 * s);
    for (let i = 0; i < 7; i++) { const x = XW - 0.15 - ((XW - X_MOUTH - 0.45) * i) / 6; G.box(x, zc, 1, 0, 0.03, 0.03, wTop(x) - 0.02, wTop(x) + 1.05, col.silver, [PLAIN]); }
    for (const dy of [0.12, 1.05]) G.rod([XW - 0.1, wTop(XW - 0.1) + dy, zc], [X_MOUTH + 0.02, wTop(X_MOUTH + 0.02) + dy, zc], 0.025, 4, col.silver, [PLAIN]);
    for (let x = 141.9; x < XW - 0.4; x += 1.8) {                                  // every 1.8 m, as in the shader
      const y = noseAt(x) + 0.45, z = zi + 0.015 * s;
      G.poly([[x - 0.12, y - 0.06, z], [x + 0.12, y - 0.06, z], [x + 0.12, y + 0.06, z], [x - 0.12, y + 0.06, z]], [0, 0, s], col.silver, [PLAIN, 1.6]);
    }
    for (const [x0, x1] of [[X_MOUTH, 143.5], [143.5, 147.0], [147.0, XW]]) cheeks.push([x0, x1, Math.min(zo, zi), Math.max(zo, zi), wTop(x0) + 1.05]);
  }
  // Handrails on the tower and the mesh box beside the upper flight; level across its landing.
  const noseU = [[X_MOUTH - 0.05, yk(NL)], [X_UP + TD, yk(NL)], [xr[NM], yk(NM)], [xr[NM + 1] + TD, yk(NM)], [xr[NR], yk(NR)], [xr[NR] - 0.4, yk(NR)]];
  for (const z of [Z_UN + 0.07, Z_US - 0.07]) rail(noseU, z);
  // Concrete walls ~1 m above the nosings line both sides of the upper flight under the boxes' panels, wrapping round
  // the landing's back corners from the cheek walls (2021-24 photos).
  const dado = (pts, z, s, top) => { for (let i = 0; i < pts.length - 1; i++) { const [xa, ya] = pts[i], [xb, yb] = pts[i + 1];
    G.poly([[xa, ya - 0.3, z], [xb, yb - 0.3, z], [xb, Math.min(yb + 1.05, top), z], [xa, Math.min(ya + 1.05, top), z]], [0, 0, s], col.concrete, [PLAIN]); } };
  dado(noseU, Z_UN + 0.012, 1, 9);
  dado(noseU, Z_US - 0.012, -1, GRD[4] - 0.01);
  for (const [za, zb] of [[Z_LN - 0.35, Z_UN], [Z_US, Z_LS + 0.35]]) { const x = X_MOUTH + 0.012, y = yk(NL);
    G.poly([[x, y - 0.3, za], [x, y - 0.3, zb], [x, y + 1.05, zb], [x, y + 1.05, za]], [1, 0, 0], col.concrete, [PLAIN]); }

  // ---------------------------------------------------------------- courtyard blocks: fan block, south wing, atrium
  // Plans from the OSM outline (w42706123) with the arc replaced by the arc bar's inner face (R 108.2).
  const fanPts = [[105.3, -258.1], [105.0, -263.8], [80.3, -264.3], [80.3, -273.55], [66.8, -273.5], [66.9, -281.1], [63.1, -287.8],
    [64.8, -288.8], [62.6, -292.5], [67.3, -295.0], [66.7, -296.2]];
  const fanArc = arcPts(R_IN, tFan, tNN);
  const FAN = [...fanPts, ...fanArc];
  const fanSh = FAN.map((_, i) => i === 2 || i === 3 || (i >= fanPts.length && i < FAN.length - 1));
  ringWalls(FAN, fanSh, yLow, Y_FAN + 0.6, col.brick, [BRICK, 2]);
  parapet(FAN, fanSh, Y_FAN, Y_FAN + 0.6, col.brick, [BRICK], col.white);
  G.hpoly(FAN.flat(), Y_FAN, true, col.roof, [ROOF]);
  const swArc = arcPts(R_IN, tNS, TH_S);
  const SW = [[99.1, -249.0], ...swArc, [96.8, -213.7], [100.3, -221.1], [98.6, -221.8], [102.1, -232.2], [98.7, -232.3]];
  const swSh = SW.map((_, i) => i >= 1 && i < swArc.length);
  ringWalls(SW, swSh, yLow, Y_SW + 0.7, col.brick, [BRICK, 3]);
  parapet(SW, swSh, Y_SW, Y_SW + 0.7, col.brick, [BRICK], col.white);
  G.hpoly(SW.flat(), Y_SW, true, col.roof, [ROOF]);
  const TOWER = [[118.5, -202.7], [116.7, -199.1], [113.1, -200.9], [115.1, -205.3]];
  ringWalls(TOWER, [false, false, false, true], yLow, Y_SW + 0.7, col.brick, [BRICK]);
  G.hpoly(TOWER.flat(), Y_SW + 0.7, true, col.roof, [ROOF]);
  // Sawtooth skylights on the south wing (AER x 106-117, z -236..-215), glazing to the north.
  for (let z = -236; z < -215.5; z += 4.2) {
    const za = z, zb = z + 4.2, yt = Y_SW + 1.5;
    G.poly([[106, Y_SW, zb], [117, Y_SW, zb], [117, yt, za], [106, yt, za]], [0, 1, 0.3], col.roof, [ROOF]);
    G.poly([[106, Y_SW, za], [117, Y_SW, za], [117, yt, za], [106, yt, za]], [0, 0, -1], col.glass, [GLASS, 1, yt + 1]);
    G.poly([[106, Y_SW, za], [106, Y_SW, zb], [106, yt, za]], [-1, 0, 0], col.white, [PLAIN]);
    G.poly([[117, Y_SW, za], [117, Y_SW, zb], [117, yt, za]], [1, 0, 0], col.white, [PLAIN]);
  }
  // The atrium (A1, N3): a three-storey pale glass box where the bridge lands, its fin bay projecting south.
  const ATR = [[62.7, -262.6], [71.2, -262.6], [71.15, -258.7], [80.2, -258.7], [80.3, -264.3], [80.3, -273.55], [62.9, -273.6]];
  ringWalls(ATR, [false, false, false, false, true, true, false], yLow, Y_ATR, col.glass, [GLASS, 0, Y_ATR]);
  G.wall(80.3, -264.3, 80.3, -273.55, Y_FAN - 0.3, Y_ATR, col.glass, [GLASS, 0, Y_ATR]);
  G.wall(80.3, -273.55, 66.8, -273.5, Y_FAN - 0.3, Y_ATR, col.glass, [GLASS, 0, Y_ATR]);
  G.wall(66.8, -273.5, 62.9, -273.6, yLow, Y_ATR, col.glass, [GLASS, 0, Y_ATR]);
  G.hpoly(ATR.flat(), Y_ATR, true, col.roof, [ROOF]);
  // Paired white fins rising ~2.6 m above the atrium roof: the highest point of Klaus.
  // Plates 0.35 m deep, standing on the glass in pairs on the mullion lines (A1, N3); gaps between them read from
  // ~9 deg off the row. On the east face their tops step down (N3).
  const fins = [];
  for (const x of [72.3, 74.55, 76.8, 79.05]) for (const d of [-0.17, 0.17]) fins.push([x + d, -258.505, 0.05, 0.175, Y_FIN]);
  for (const [z, y] of [[-259.9, Y_FIN - 0.5], [-261.9, Y_FIN - 1.0], [-263.9, Y_FIN - 1.5]]) for (const d of [-0.17, 0.17]) fins.push([80.495, z + d, 0.175, 0.05, y]);
  for (const [x, z, hx, hz, y] of fins) G.box(x, z, 1, 0, hx, hz, Y_COURT - 0.2, y, col.steel, [PLAIN]);
  // Two-storey glazed front across the courtyard end of the notch under a brick band (A1); the walk to the portal
  // passes through an opening in its lower storey.
  // Rooftop: glazed and louvered penthouses over the portal (A1) and the raised roof on the south part (AER).
  const pent = (t0, t1, r0, r1, y1, c, k) => {
    arcWall(r1, t0, t1, Y_ROOF - 0.1, y1, c, k);
    arcWall(r0, t0, t1, Y_ROOF - 0.1, y1, c, k, -1);
    radialWall(t0, r0, r1, Y_ROOF - 0.1, y1, -1, c, k);
    radialWall(t1, r0, r1, Y_ROOF - 0.1, y1, 1, c, k);
    arcStrip(r0, y1, r1, y1, t0, t1, 1, col.roof, [ROOF]);
  };
  pent(85.5 * D2R, 90.5 * D2R, 110.5, 119.5, 15.4, col.glass, [GLASS, 1, 15.1]);
  pent(90.5 * D2R, 96.0 * D2R, 110.5, 119.5, 15.4, col.louvred, [PANEL, 3.1, 0.3]);
  pent(103 * D2R, 113.5 * D2R, 110.0, 121.0, 14.6, col.mech, [PANEL, 2.4, 0.6]);

  // ---------------------------------------------------------------- the Binary Bridge (C5, N1, N2, N4, H1)
  const bdx = BR_W[0] - BR_E[0], bdz = BR_W[1] - BR_E[1], BL = Math.hypot(bdx, bdz);
  const ux = bdx / BL, uz = bdz / BL, sx = uz, sz = -ux;           // along (east -> west) and across (south)
  const BP = (s, t) => [BR_E[0] + ux * s + sx * t, BR_E[1] + uz * s + sz * t];
  const bWall = (s0, s1, t, y0, y1, face, c, k) => { const a = BP(s0, t), b = BP(s1, t); G.poly([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [sx * face, 0, sz * face], c, k); };
  const bFlat = (s0, s1, t0, t1, y, up, c, k) => G.poly([BP(s0, t0), BP(s1, t0), BP(s1, t1), BP(s0, t1)].map((q) => [q[0], y, q[1]]), [0, up, 0], c, k);
  const bBox = (s, t, hl, hw, y0, y1, c, k, caps = true) => { const [x, z] = BP(s, t); G.box(x, z, ux, uz, hl, hw, y0, y1, c, k, caps, caps); };
  const TN = -1.8, TS = 1.8, YS = Y_DECK - 0.55, YC = Y_DECK + 3.4, CT0 = -2.25, CT1 = 3.4;
  bFlat(-0.1, BL, TN, TS, Y_DECK, 1, col.deck, [PLAIN]);
  bFlat(-0.1, BL, TN - 0.05, TS + 0.05, YS, -1, col.under, [PLAIN]);
  bWall(-0.1, BL, TS + 0.05, YS, Y_DECK + 0.02, 1, col.steel, [PLAIN]);
  bWall(-0.1, BL, TN - 0.05, YS, Y_DECK + 0.02, -1, col.steel, [PLAIN]);
  { const a = BP(BL, TN - 0.05), b = BP(BL, TS + 0.05); G.poly([[a[0], YS, a[1]], [b[0], YS, b[1]], [b[0], Y_DECK, b[1]], [a[0], Y_DECK, a[1]]], [ux, 0, uz], col.steel, [PLAIN]); }
  // North side: full-height pale-aqua glass with white binary frit, both faces. South side: perforated guard and rail.
  bWall(-0.1, BL, TN, Y_DECK, YC, 1, col.binary, [BINARY]);
  bWall(-0.1, BL, TN - 0.04, Y_DECK, YC, -1, col.binary, [BINARY]);
  bWall(-0.1, BL, TS, Y_DECK, Y_DECK + 1.2, 1, col.guard, [PANEL, 1.64, 9]);
  bWall(-0.1, BL, TS - 0.04, Y_DECK, Y_DECK + 1.2, -1, col.guard, [PANEL, 1.64, 9]);
  bBox(BL / 2, TS - 0.02, BL / 2, 0.05, Y_DECK + 1.2, Y_DECK + 1.28, col.steel, [PLAIN]);
  // Translucent canopy on white beams, overhanging the south side.
  bFlat(-0.2, BL + 0.2, CT0, CT1, YC + 0.08, 1, col.canopy, [CANOPY]);
  bFlat(-0.2, BL + 0.2, CT0, CT1, YC, -1, col.canopy, [CANOPY]);
  bWall(-0.2, BL + 0.2, CT1, YC - 0.14, YC + 0.12, 1, col.steel, [PLAIN]);
  bWall(-0.2, BL + 0.2, CT0, YC - 0.14, YC + 0.12, -1, col.steel, [PLAIN]);
  { const a = BP(BL + 0.2, CT0), b = BP(BL + 0.2, CT1); G.poly([[a[0], YC - 0.14, a[1]], [b[0], YC - 0.14, b[1]], [b[0], YC + 0.12, b[1]], [a[0], YC + 0.12, a[1]]], [ux, 0, uz], col.steel, [PLAIN]); }
  // Support frames every ~13 m: paired white columns, a mid strut, X tension rods above and below it crossing on
  // square clevis plates (C5, N4); they rise on through the deck as canopy posts. Intermediate posts and a transverse
  // beam at every post line.
  const SUP = [6.8, 19.9, 33.0, 46.1], posts = [0.5, BL - 0.4];
  for (const s of SUP) posts.push(s - 1.25, s + 1.25);
  for (let i = 0; i < SUP.length - 1; i++) posts.push((SUP[i] + SUP[i + 1]) / 2);
  posts.push((SUP[SUP.length - 1] + BL) / 2);
  for (const s of posts) {
    for (const t of [TN - 0.12, TS + 0.12]) bBox(s, t, 0.1, 0.1, YS, YC, col.steel, [PLAIN], false);
    const [x, z] = BP(s, (CT0 + CT1) / 2);
    G.box(x, z, sx, sz, (CT1 - CT0) / 2, 0.08, YC - 0.3, YC, col.steel, [PLAIN], false, true);
  }
  const supCols = [];
  for (const s of SUP) {
    for (const t of [TN - 0.12, TS + 0.12]) {
      const pa = BP(s - 1.25, t), pb = BP(s + 1.25, t), ga = H(pa[0], pa[1]), gb = H(pb[0], pb[1]);
      bBox(s - 1.25, t, 0.18, 0.18, ga - 0.3, YS, col.steel, [PLAIN], false);
      bBox(s + 1.25, t, 0.18, 0.18, gb - 0.3, YS, col.steel, [PLAIN], false);
      const g = Math.max(ga, gb), ym = g + 0.38 * (YS - g);
      for (const [y0, y1] of [[ym, YS - 0.1], [g + 0.3, ym - 0.09]]) {   // upper X (strut to deck), lower X (foot to strut)
        G.rod([pa[0], y0, pa[1]], [pb[0], y1, pb[1]], 0.05, 4, col.steel, [PLAIN]);
        G.rod([pb[0], y0, pb[1]], [pa[0], y1, pa[1]], 0.05, 4, col.steel, [PLAIN]);
        bBox(s, t, 0.25, 0.03, (y0 + y1) / 2 - 0.25, (y0 + y1) / 2 + 0.25, col.steel, [PLAIN]);
      }
      bBox(s, t, 1.25, 0.07, ym - 0.09, ym + 0.09, col.steel, [PLAIN]);
      supCols.push(pa, pb);
    }
  }
  // West end: the deck lands at grade by the CCB; a few steps take up the last ~0.6 m.
  const bSteps = [];
  for (let k = 1; k < 10; k++) {
    const s0 = BL + (k - 1) * 0.45, s1 = s0 + 0.45, y = Y_DECK - 0.16 * k, m = BP((s0 + s1) / 2, 0);
    if (y < H(m[0], m[1]) + 0.04) break;
    bFlat(s0, s1, TN, TS, y, 1, col.deck, [PLAIN]);
    const a = BP(s0, TN), b = BP(s0, TS);
    G.poly([[a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + 0.16, b[1]], [a[0], y + 0.16, a[1]]], [ux, 0, uz], col.riser, [PLAIN]);
    for (const [t, f] of [[TN, -1], [TS, 1]]) bWall(s0, s1, t, y - 1.2, y, f, col.concrete, [PLAIN]);
    bSteps.push([s0, s1, y]);
  }

  // ---------------------------------------------------------------- paving, lamps
  // Draped on the terrain: grid-aligned patches use the terrain's own vertices and split, so they match it exactly;
  // all are pulled toward the camera in the vertex shader so they win over the ground's footway ribbons.
  const UP = [0, 1, 0], TR = ctx.terrain;
  const drape = (us, vs, map, c, k, lift, skip) => {
    const nu = us.length, idx = [];
    for (const v of vs) for (const u of us) { const [x, z] = map(u, v); idx.push(G.vtx([x, H(x, z) + lift, z], UP, c, k)); }
    for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < nu - 1; i++) {
      if (skip) { const [x, z] = map((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2); if (skip(x, z)) continue; }
      const a = idx[j * nu + i], b = a + 1, cc = a + nu, d = cc + 1;
      G.tri(a, cc, b, UP); G.tri(b, cc, d, UP);
    }
  };
  const lines = (a, b, o, st) => { const out = [a]; for (let v = o + (Math.floor((a - o) / st) + 1) * st; v < b - 0.05; v += st) out.push(v); out.push(b); return out; };
  const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  const polar = (r, t) => A(r, t);
  // Courtyard walks: concrete with red-brick cross bands (A1); brick panels on the forecourt under the bridge (C5).
  const COURT = [[52.0, 62.6, -272.0, -250.7, 2], [62.6, 71.1, -262.5, -250.7, 0], [71.1, 80.2, -258.6, -250.7, 0], [80.2, 99.0, -256.5, -250.7, 0], [99.0, 123.3, -258.7, -248.2, 0]];
  for (const [x0, x1, z0, z1, pat] of COURT) drape(lines(x0, x1, TR.x0, TR.dx / 2), lines(z0, z1, TR.z0, TR.dx / 2), (x, z) => [x, z], col.plaza, [PAVE, pat], 0.08);
  // East plaza at the foot of the stair, its bands concentric with the arc (C2-C4).
  // South of the stair it runs on to the curving walk (OSM w43615344, R ~152).
  const P0 = 82.5 * D2R, P1 = 99.5 * D2R, P2 = 104 * D2R;
  drape(span(R_W, 156.2, 14), span(P0, P1, 26), polar, col.plaza, [PAVE, 1], 0.08);   // the stair foot stands on it
  drape(span(R_W, 151.2, 12), span(P1, P2, 7), polar, col.plaza, [PAVE, 1], 0.08);
  // Rain gardens on the slope between the base and a low fieldstone wall (C1, C4); gaps for the stair and the
  // two parking-deck drives.
  const tW = (z) => thAt(z, R_W), gY = (R, t) => H(...A(R, t));
  // North of the stair a paved walk at plaza level leads along the cheek wall to the door in the tower (C2).
  const Z_WALK = -259.45;
  drape(span(R_B + 0.02, R_W, 5), span(tW(Z_WALK), tW(Z_LN - 0.35), 2), polar, col.plaza, [PAVE, 1], 0.08);
  const beds = [[TH_N + 0.01, 57.5 * D2R], [66.5 * D2R, tW(Z_WALK)], [tW(Z_LS + 0.35), 114 * D2R]];
  for (const [a, b] of beds) {
    drape(span(R_B + 0.02, R_W - 0.35, 4), span(a, b, steps(a, b)), polar, col.bed, [BED], 0.1);
    const top = (t) => gY(R_W, t) + 0.55;
    arcWall(R_W, a, b, (t) => gY(R_W + 0.6, t) - 0.4, top, col.stone, [STONE]);
    arcWall(R_W - 0.4, a, b, (t) => gY(R_W - 0.4, t), top, col.stone, [STONE], -1);
    arcStrip(R_W - 0.42, top, R_W + 0.03, top, a, b, 1, col.cap, [PLAIN]);
    radialWall(a, R_W - 0.4, R_W, gY(R_W, a) - 0.4, top(a), -1, col.stone, [STONE]);
    radialWall(b, R_W - 0.4, R_W, gY(R_W, b) - 0.4, top(b), 1, col.stone, [STONE]);
  }
  // Lamp posts: black lanterns on the east plaza (C2), silver conical caps in the courtyard (A1, C4).
  const lamps = [];
  for (const [x, z] of [[157.6, -262.3], [157.6, -244.6], [166.0, -264.6], [166.0, -242.4]]) {
    const g = H(x, z);
    G.cyl(x, z, 0.07, g - 0.3, g + 3.4, 6, col.black, [PLAIN]);
    G.box(x, z, 1, 0, 0.17, 0.17, g + 3.4, g + 3.92, col.lampGlass, [LAMP], false);
    G.box(x, z, 1, 0, 0.24, 0.24, g + 3.92, g + 4.02, col.black, [PLAIN], true, true);
    G.cone(x, z, g + 4.02, g + 4.32, 0.24, 4, col.black);
    lamps.push([x, z, g + 4.3]);
  }
  for (const [x, z] of [[60.0, -249.6], [74.6, -249.6], [89.2, -249.6], [74.6, -233.0]]) {
    const g = H(x, z);
    G.cyl(x, z, 0.07, g - 0.3, g + 3.75, 6, col.silver, [PLAIN]);
    G.cyl(x, z, 0.15, g + 3.45, g + 3.78, 8, col.lampGlass, [LAMP]);
    G.cone(x, z, g + 3.76, g + 4.12, 0.5, 10, col.silver);
    lamps.push([x, z, g + 4.1]);
  }

  // ---------------------------------------------------------------- mesh
  // The two parking-deck drives enter the base under the visor (OSM tunnels w1526195292/3): painted openings.
  const garage = [60.4, 64.3].map((d) => [d * D2R * R_B, gY(R_B + 1, d * D2R) + 3.6]);
  const atlas = makeAtlas(THREE);
  const tc = thAt(Z_AX, R_BAND), half = 6.75 / R_BAND;
  const mat = ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    vertexWorld: 'if (abs(aK.x - 10.0) < 0.5 || abs(aK.x - 13.0) < 0.5) wp.xyz = mix(wp.xyz, uCamPos, 0.0035);',
    fragmentPars: FRAG_PARS,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uAtlas: { value: atlas }, uSign: { value: new THREE.Vector4(tc - half, tc + half, Y_L1 + 0.05, Y_BAND - 0.05) },
      uGlassLo: { value: ctx.look.linV('#405A70') }, uGlassMid: { value: ctx.look.linV('#6E95AB') }, uGlassHi: { value: ctx.look.linV('#A6CDD3') },
      uGar: { value: new THREE.Vector4(...garage[0], ...garage[1]) },
      uWhite: { value: ctx.look.linV('#E6E6E2') }, uMortar: { value: ctx.look.linV('#C9C2B6') }, uInk: { value: ctx.look.linV('#202326') },
      uBinLo: { value: ctx.look.linV('#557378') }, uBinHi: { value: ctx.look.linV('#A6CBC5') }, uPaveBrick: { value: ctx.look.linV('#A8604C') },
    },
  });
  const mesh = new THREE.Mesh(G.build(THREE), mat);
  mesh.matrixAutoUpdate = false;
  mesh.name = 'klaus';
  const group = new THREE.Group();
  group.add(mesh);
  ctx.castShadow(group);

  // ---------------------------------------------------------------- collision (ids 'klaus:...')
  const c = ctx.collide;
  const tPNi = tPN(R_IN), tPSi = tPS(R_IN), tPNb = tPN(R_B), tPSb = tPS(R_B);
  c.addPolygon(flat([...arcPts(R_IN, TH_N, tPNi), ...arcPts(R_B, tPNb, TH_N)]), { top: Y_ROOF, bottom: low, id: 'klaus:arc' });
  c.addPolygon(flat([...arcPts(R_IN, tPSi, TH_S), ...arcPts(R_B, TH_S, tPSb)]), { top: Y_ROOF, bottom: low, id: 'klaus:arc' });
  c.addPolygon(flat([...arcPts(R_IN, tPNi, tPSi), ...arcPts(R_BM, tPS(R_BM), tPN(R_BM))]), { top: Y_ROOF, bottom: Y_BAND, id: 'klaus:arc' });
  c.addPolygon(flat([...arcPts(R_BM, tPN(R_BM), tPS(R_BM)), ...arcPts(R_B, tPSb, tPNb)]), { top: Y_ROOF, bottom: Y_L1, id: 'klaus:arc' });
  c.addPolygon(flat([...arcPts(R_B, TH_N, TH_S), ...arcPts(R_VIS, TH_S, TH_N)]), { top: Y_VIS + 0.1, bottom: Y_CW, id: 'klaus:visor' });
  c.addPolygon(flat(FAN), { top: Y_FAN, bottom: low, id: 'klaus:fan' });
  c.addPolygon(flat(SW), { top: Y_SW, bottom: low, id: 'klaus:wing' });
  c.addPolygon(flat(TOWER), { top: Y_SW + 0.7, bottom: low, id: 'klaus:wing' });
  c.addPolygon(flat(ATR), { top: Y_ATR, bottom: low, id: 'klaus:atrium' });
  for (const [x, z, hx, hz, y] of fins) c.addBox(x, z, hx, hz, 0, { top: y, bottom: low, id: 'klaus:fin', walkable: false });
  for (const [a, b] of store) c.addPolygon(flat([...arcPts(R_IN - 0.2, a, b), ...arcPts(R_IN + 0.1, b, a)]), { top: Y_L1, bottom: low, id: 'klaus:arc', walkable: false });
  c.addBox(GRD[0], GRD[1], GRD[2], GRD[3], 0, { top: GRD[4], bottom: low, id: 'klaus:stair', walkable: false });
  c.addBox(TWR[0], TWR[1], TWR[2], TWR[3], 0, { top: Y_L1, bottom: low, id: 'klaus:arc', walkable: false });
  for (const [a, b] of beds) {
    const n = Math.max(1, Math.round((b - a) / (DTH * 3)));
    for (let i = 0; i < n; i++) {
      const ta = a + ((b - a) * i) / n, tb = a + ((b - a) * (i + 1)) / n;
      const top = Math.max(gY(R_W, ta), gY(R_W, tb)) + 0.55;
      c.addPolygon(flat([...arcPts(R_W - 0.4, ta, tb), ...arcPts(R_W, tb, ta)]), { top, bottom: low, id: 'klaus:garden', walkable: false });
    }
  }
  for (const [x, z] of portalCols) c.addCircle(x, z, 0.39, { top: Y_L1, bottom: low, id: 'klaus:col', walkable: false }, 10);
  for (const [x0, x1, z0, z1, y] of stair) c.addPolygon(flat([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]), { top: y, bottom: low, id: 'klaus:stair' });
  for (const [x0, x1, z0, z1, y] of cheeks) c.addPolygon(flat([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]), { top: y, bottom: low, id: 'klaus:stair', walkable: false });
  for (const [t0, t1, r0, r1, y1] of [[85.5, 96, 110.5, 119.5, 15.4], [103, 113.5, 110, 121, 14.6]])
    c.addPolygon(flat([...arcPts(r0, t0 * D2R, t1 * D2R), ...arcPts(r1, t1 * D2R, t0 * D2R)]), { top: y1, bottom: Y_ROOF - 0.5, id: 'klaus:roof' });
  const bPoly = (s0, s1, t0, t1) => flat([BP(s0, t0), BP(s1, t0), BP(s1, t1), BP(s0, t1)]);
  c.addPolygon(bPoly(-0.5, BL, TN - 0.05, TS + 0.05), { top: Y_DECK, bottom: YS, id: 'klaus:bridge' });
  c.addPolygon(bPoly(-0.5, BL, TN - 0.3, TN), { top: YC, bottom: Y_DECK - 0.1, id: 'klaus:bridge', walkable: false });
  c.addPolygon(bPoly(-0.5, BL, TS, TS + 0.25), { top: Y_DECK + 1.28, bottom: Y_DECK - 0.1, id: 'klaus:bridge', walkable: false });
  c.addPolygon(bPoly(-0.2, BL + 0.2, CT0, CT1), { top: YC + 0.08, bottom: YC - 0.3, id: 'klaus:bridge' });
  for (const [s0, s1, y] of bSteps) c.addPolygon(bPoly(s0, s1, TN, TS), { top: y, bottom: y - 1.2, id: 'klaus:bridge' });
  for (const [x, z] of supCols) c.addBox(x, z, 0.2, 0.2, 0, { top: YS, bottom: low, id: 'klaus:bridge', walkable: false });
  for (const [x, z, y] of lamps) c.addCircle(x, z, 0.12, { top: y, bottom: low, id: 'klaus:lamp', walkable: false }, 6);

  // ---------------------------------------------------------------- trees stay off the paving and the bridge
  ctx.treeless.push(
    bPoly(-1.0, BL + 3.5, CT0 - 0.8, CT1 + 0.8),
    flat([[139.5, Z_PN - 0.6], [156.5, Z_PN - 0.6], [156.5, Z_PS + 0.6], [139.5, Z_PS + 0.6]]),
    flat([...arcPts(R_W, P0, P1), ...arcPts(156.2, P1, P0)]),
    flat([...arcPts(R_W, P1, P2), ...arcPts(151.2, P2, P1)]),
    ...COURT.map(([x0, x1, z0, z1]) => flat([[x0, z0], [x1, z0], [x1, z1], [x0, z1]])),
  );
  return group;
}

// ------------------------------------------------------------------ geometry builder (indexed, per-vertex normals)
function builder() {
  const P = [], N = [], Cc = [], K = [], I = [];
  let nv = 0;
  const vtx = (p, n, c, k) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); Cc.push(c.r, c.g, c.b); K.push(k[0], k[1] || 0, k[2] || 0, k[3] || 0); return nv++; };
  // triangle wound so its face normal agrees with h
  const tri = (a, b, c, h) => {
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
    const d = (uy * vz - uz * vy) * h[0] + (uz * vx - ux * vz) * h[1] + (ux * vy - uy * vx) * h[2];
    if (d < 0) I.push(a, c, b); else I.push(a, b, c);
  };
  const G = {
    vtx, tri,
    // planar convex polygon, one flat normal oriented along `hint`
    poly(pts, hint, c, k) {
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
      }
      const l = Math.hypot(nx, ny, nz) || 1;
      let n = [nx / l, ny / l, nz / l];
      if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) n = [-n[0], -n[1], -n[2]];
      const b = nv;
      for (const p of pts) vtx(p, n, c, k);
      for (let i = 1; i < pts.length - 1; i++) tri(b, b + i, b + i + 1, n);
    },
    // quad with per-vertex normals (curved strips)
    quadN(p, ns, c, k) {
      const b = nv;
      for (let i = 0; i < 4; i++) vtx(p[i], ns[i], c, k);
      const h = [ns[0][0] + ns[2][0], ns[0][1] + ns[2][1], ns[0][2] + ns[2][2]];
      tri(b, b + 1, b + 2, h); tri(b, b + 2, b + 3, h);
    },
    // vertical wall a -> b with outward normal (dz, -dx) (edges of positive-area rings face out)
    wall(ax, az, bx, bz, y0, y1, c, k) {
      const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
      G.poly([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [dz / l, 0, -dx / l], c, k);
    },
    // horizontal polygon from a flat [x, z, ...] ring (ear clipping), facing up or down
    hpoly(ring, y, up, c, k) {
      const pts = [];
      for (let i = 0; i < ring.length; i += 2) pts.push([ring[i], ring[i + 1]]);
      const n = [0, up ? 1 : -1, 0], b = nv;
      for (const p of pts) vtx([p[0], y, p[1]], n, c, k);
      for (const [x, yy, z] of earcut(pts)) tri(b + x, b + yy, b + z, n);
    },
    // oriented box: centre, unit axis (ax, az), half length along it, half width across, y0..y1
    box(cx, cz, ax, az, hl, hw, y0, y1, c, k, top = true, bottom = false) {
      const Q = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([a, b]) => [cx + ax * a - az * b, cz + az * a + ax * b]);
      for (let i = 0; i < 4; i++) {
        const p = Q[i], q = Q[(i + 1) % 4];
        G.poly([[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [(p[0] + q[0]) / 2 - cx, 0, (p[1] + q[1]) / 2 - cz], c, k);
      }
      if (top) G.poly(Q.map((p) => [p[0], y1, p[1]]), [0, 1, 0], c, k);
      if (bottom) G.poly(Q.map((p) => [p[0], y0, p[1]]), [0, -1, 0], c, k);
    },
    // vertical cylinder, smooth sides
    cyl(x, z, r, y0, y1, sides, c, k) {
      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2;
        const n0 = [Math.cos(a0), 0, Math.sin(a0)], n1 = [Math.cos(a1), 0, Math.sin(a1)];
        G.quadN([[x + n0[0] * r, y0, z + n0[2] * r], [x + n1[0] * r, y0, z + n1[2] * r], [x + n1[0] * r, y1, z + n1[2] * r], [x + n0[0] * r, y1, z + n0[2] * r]], [n0, n1, n1, n0], c, k);
      }
    },
    // cone cap (lamp hats): sloped top and a flat underside
    cone(x, z, y0, y1, r, sides, c) {
      const ring = [];
      for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2 + Math.PI / sides; ring.push([x + Math.cos(a) * r, y0, z + Math.sin(a) * r]); }
      for (let i = 0; i < sides; i++) G.poly([ring[i], ring[(i + 1) % sides], [x, y1, z]], [0, 1, 0], c, [PLAIN]);
      G.poly(ring, [0, -1, 0], c, [PLAIN]);
    },
    // square rod between two points (tension rods)
    rod(a, b, r, sides, c, k) {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d);
      const dn = d.map((v) => v / l);
      let e1 = [dn[2], 0, -dn[0]];
      const l1 = Math.hypot(...e1) || 1;
      e1 = l1 < 1e-3 ? [1, 0, 0] : e1.map((v) => v / l1);
      const e2 = [dn[1] * e1[2] - dn[2] * e1[1], dn[2] * e1[0] - dn[0] * e1[2], dn[0] * e1[1] - dn[1] * e1[0]];
      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2;
        const o = (an) => [e1[0] * Math.cos(an) + e2[0] * Math.sin(an), e1[1] * Math.cos(an) + e2[1] * Math.sin(an), e1[2] * Math.cos(an) + e2[2] * Math.sin(an)];
        const o0 = o(a0), o1 = o(a1), m = o((a0 + a1) / 2);
        const at = (p, q) => [p[0] + q[0] * r, p[1] + q[1] * r, p[2] + q[2] * r];
        G.poly([at(a, o0), at(a, o1), at(b, o1), at(b, o0)], m, c, k);
      }
    },
    build(THREE) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
      g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4));
      g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
      g.computeBoundingSphere();
      return g;
    },
    get tris() { return I.length / 3; },
  };
  return G;
}

// Ear clipping for simple polygons ([x, z] points, any winding) -> [[a, b, c], ...].
function earcut(pts) {
  const n = pts.length, idx = [...Array(n).keys()], out = [];
  let area = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1]; }
  const s = area > 0 ? 1 : -1;
  const cross = (a, b, c) => ((pts[b][0] - pts[a][0]) * (pts[c][1] - pts[a][1]) - (pts[b][1] - pts[a][1]) * (pts[c][0] - pts[a][0])) * s;
  const inTri = (p, a, b, c) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  let guard = 0;
  while (idx.length > 3 && guard++ < 4000) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length];
      if (cross(a, b, c) <= 1e-9) continue;
      if (idx.some((p) => p !== a && p !== b && p !== c && inTri(p, a, b, c))) continue;
      out.push([a, b, c]); idx.splice(i, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
  return out;
}

function signedArea(r) {
  let a = 0;
  for (let i = 0; i < r.length; i++) { const j = (i + 1) % r.length; a += r[i][0] * r[j][1] - r[j][0] * r[i][1]; }
  return a * 0.5;
}

// Miter offset of a flat ring, d > 0 into the solid for a positive-area ring.
function offsetRing(r, d) {
  const n = r.length / 2, out = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const p = (i + n - 1) % n, q = (i + 1) % n, x = r[i * 2], z = r[i * 2 + 1];
    let e0x = x - r[p * 2], e0z = z - r[p * 2 + 1], e1x = r[q * 2] - x, e1z = r[q * 2 + 1] - z;
    const l0 = Math.hypot(e0x, e0z) || 1, l1 = Math.hypot(e1x, e1z) || 1;
    e0x /= l0; e0z /= l0; e1x /= l1; e1z /= l1;
    let mx = -e0z - e1z, mz = e0x + e1x;
    const ml = Math.hypot(mx, mz);
    if (ml < 1e-6) { mx = -e0z; mz = e0x; } else { mx /= ml; mz /= ml; }
    const c = Math.max(mx * -e0z + mz * e0x, 0.34);
    out[i * 2] = x + (mx * d) / c; out[i * 2 + 1] = z + (mz * d) / c;
  }
  return out;
}

// Mask atlas. Red, top half: the name band (dark capitals, C2). Bottom half: rows of KLAUS in 8-bit ASCII (green), a
// few digits in filled boxes (blue, N2), 80 digits per row so the pattern wraps seamlessly along the bridge.
function makeAtlas(THREE) {
  const W = 2048, cv = document.createElement('canvas');
  cv.width = W; cv.height = 512;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, W, 512);
  g.fillStyle = '#f00'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '600 124px "Helvetica Neue", Helvetica, Arial, sans-serif';
  const text = 'KLAUS ADVANCED COMPUTING BUILDING';
  g.setTransform(Math.min(1, 1715 / g.measureText(text).width), 0, 0, 1, W / 2, 132);
  g.fillText(text, 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  const bits = [...'KLAUS'].map((ch) => ch.charCodeAt(0).toString(2).padStart(8, '0')).join('');
  g.font = '700 25px Menlo, Consolas, "Courier New", monospace';
  g.textAlign = 'center';
  const cw = W / 80, rh = 256 / 8;
  let seed = 12345;
  for (let r = 0; r < 8; r++) {
    const y = 256 + rh * (r + 0.5);
    for (let i = 0; i < 80; i++) {
      const x = cw * (i + 0.5);
      seed = (seed * 16807) % 2147483647;
      if (seed % 23 === 0) { g.fillStyle = '#00f'; g.fillRect(x - cw * 0.45, y - rh * 0.42, cw * 0.9, rh * 0.84); }
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = '#0f0';
      g.fillText(bits[(i + r * 11) % bits.length], x, y + 1);
      g.globalCompositeOperation = 'source-over';
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// ------------------------------------------------------------------ shader
const FRAG_PARS = /* glsl */ `
varying vec4 vK;
uniform sampler2D uAtlas;
uniform vec4 uSign;
uniform vec3 uGlassLo, uGlassMid, uGlassHi, uWhite, uMortar, uInk, uBinLo, uBinHi, uPaveBrick;
uniform vec4 uGar;
const vec2 ARC_C = vec2(${CX}, ${CZ});
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float gridD(float x, float s) { float f = fract(x / s); return min(f, 1.0 - f) * s; }
`;

const FRAG_MAIN = /* glsl */ `
float kind = floor(vK.x + 0.5);
vec3 P = vWorld;
vec2 dC = P.xz - ARC_C;
float th = atan(dC.x, -dC.y);
float rr = length(dC);
vec2 tg = normalize(vec2(n.z, -n.x) + vec2(1e-5, 0.0));   // u runs to the viewer's right
float u = vK.w > 0.5 ? th * vK.w : dot(P.xz, tg);
float au = max(fwidth(u), 1e-4), ay = max(fwidth(P.y), 1e-4);
vec3 base = vColor;
float glow = 0.0;
vec3 glowC = vec3(1.0, 0.82, 0.58);
if (kind < 0.5) {
  // ---------------- plain: white steel, cream columns, concrete; vK.y = night light (lit soffits)
  albedo = base * (0.95 + 0.08 * vnoise(P.xz * 0.6 + P.y * 0.45));
  glow = vK.y;
  glowC = vec3(1.0, 0.86, 0.66);
} else if (kind < 1.5) {
  // ---------------- brick: light mortar, per-brick tint, faded to the average when courses are sub-pixel
  float c = P.y / 0.0677, row = floor(c);
  float bu = u / 0.203 + 0.5 * mod(row, 2.0);
  float fineB = clamp(0.35 / max(fwidth(c), 1e-4) - 0.25, 0.0, 1.0);
  vec3 br = base * mix(0.86, 1.05, smoothstep(-7.0, 12.0, P.y)) * (0.92 + 0.14 * vnoise(vec2(u * 0.3, P.y * 0.35)));
  vec3 brD = br * (0.86 + 0.26 * hash2(vec2(floor(bu), row)));
  float joint = max(thin(gridD(c, 1.0) * 0.0677, 0.005, ay), thin(gridD(bu, 1.0) * 0.203, 0.005, au));
  brD = mix(brD, uMortar, joint * 0.85);
  albedo = mix(mix(br, uMortar, 0.05), brD, fineB);
  float mode = floor(vK.y + 0.5);
  float win = 0.0, frame = 0.0, wy = 0.0;
  vec2 cell = vec2(0.0);
  if (mode == 1.0) {
    // east base storey: tall, narrow, white-framed slot windows on an irregular rhythm (C1-C4)
    float bi = floor(u / 7.4);
    float px = u - (bi + 0.5) * 7.4 + (hash2(vec2(bi, 4.0)) - 0.5) * 3.0;
    float on = step(0.3, hash2(vec2(bi, 9.0)));
    win = on * inside(abs(px), -1.0, 0.3, au) * inside(P.y, -5.7, -0.95, ay);
    frame = on * inside(abs(px), -1.0, 0.42, au) * inside(P.y, -5.82, -0.83, ay) - win;
    wy = (P.y + 5.7) / 4.75;
    cell = vec2(bi, 1.0);
    float gar = max(inside(u, uGar.x - 3.0, uGar.x + 3.0, au) * step(P.y, uGar.y), inside(u, uGar.z - 3.0, uGar.z + 3.0, au) * step(P.y, uGar.w));
    win *= 1.0 - gar; frame *= 1.0 - gar;
    albedo = mix(albedo, uInk * 0.4, gar);
  } else if (mode >= 2.0) {
    // courtyard faces: punched windows on 4.1 m floors, cast-stone floor bands (mode 3: the low wing, sparser)
    float fh = 4.1, fl = floor((P.y + 0.2) / fh), fy = P.y + 0.2 - fl * fh;
    float bi = floor(u / 3.2), px = u - (bi + 0.5) * 3.2;
    float nf = mode == 3.0 ? 1.0 : 2.0, ww = mode == 3.0 ? 0.45 : 0.75;
    float on = step(mode == 3.0 ? 0.6 : 0.12, hash2(vec2(bi, fl + 17.0))) * step(-0.5, fl) * step(fl, nf);
    win = on * inside(abs(px), -1.0, ww, au) * inside(fy, 1.0, 3.1, ay);
    frame = on * inside(abs(px), -1.0, ww + 0.08, au) * inside(fy, 0.92, 3.18, ay) - win;
    wy = (fy - 1.0) / 2.1;
    cell = vec2(bi, fl);
    albedo = mix(albedo, uWhite * 0.86, inside(fy, -0.05, 0.3, ay) * step(0.5, fl) * step(fl, nf + 1.0));
  }
  vec3 g = mix(uGlassLo * 0.65, uGlassMid * 0.8, clamp(wy, 0.0, 1.0)) * (0.85 + 0.25 * hash2(cell + 3.0)) + uHorizon * 0.04;
  albedo = mix(albedo, uWhite, clamp(frame, 0.0, 1.0));
  albedo = mix(albedo, g, win);
  glow = win * step(hash2b(cell * 1.37 + 11.0), 0.55) * (0.45 + 0.4 * hash2(cell + 23.0));
} else if (kind < 2.5) {
  // ---------------- curtain wall: 1.55 m mullions, a louver line every 1.375 m unit, light frit band under each
  // blade, an opaque slab band at L3 and the fascia zone; floor-by-floor light at night
  float fy = P.y - ${Y_BAND.toFixed(3)}, unit = 1.375, ui = floor(fy / unit), uy = fy / unit - ui;
  float mul = thin(gridD(u, 1.55), 0.045, au), tr = thin(gridD(fy, unit), 0.05, ay);
  // painted louver at mid-unit with its shadow below; vision glass under it, light frit above (C1, C4)
  float lv = thin(abs(uy - 0.5) * unit, 0.03, ay), lvS = inside((0.5 - uy) * unit, 0.03, 0.17, ay);
  vec2 cell = vec2(floor(u / 1.55), ui);
  float h = hash2(cell + 5.0);
  vec3 vis = mix(uGlassLo * 0.62, uGlassMid * 0.7, 0.1 + 0.55 * uy) * (0.88 + 0.2 * h) + uHorizon * 0.03;
  vec3 frit = uGlassHi * (0.94 + 0.08 * h);
  float isF = smoothstep(0.66, 0.72, uy);
  vec3 gl = mix(vis, frit, isF) * (1.0 - 0.3 * lvS);
  mul = max(mul, lv);
  float slab = max(inside(P.y, 7.62, 8.38, ay), inside(P.y, 12.85, 99.0, ay));
  gl = mix(gl, uGlassHi * 0.9, slab);
  shadeK *= 1.0 - 0.22 * smoothstep(0.72, 1.0, uy);
  float fineC = smoothstep(1.2, 3.5, min(1.55 / au, unit / ay));
  albedo = mix(gl, uWhite * 0.9, max(mul, tr));
  albedo = mix(mix(mix(vis, frit, 0.32), uWhite, 0.1), albedo, fineC);
  vec2 bay = vec2(floor(u / 3.1), step(7.9, P.y));
  float lit = step(hash2b(bay * 1.37 + 11.0 + vK.y * 5.0), 0.72);
  glow = lit * (1.0 - slab) * (1.0 - max(mul, tr) * fineC) * mix(0.36, 0.1, isF) * (0.4 + 0.6 * hash2(bay + 23.0));
  glowC = vec3(1.0, 0.86, 0.66);
} else if (kind < 3.5) {
  // ---------------- L1: gridded glass in white frames behind the colonnade
  float mul = thin(gridD(u, 1.55), 0.06, au), tr = thin(gridD(P.y + 0.3, 0.77), 0.05, ay);
  vec3 g = mix(uGlassLo * 0.72, uGlassMid * 0.85, smoothstep(-0.3, 2.0, P.y)) * (0.88 + 0.22 * hash2(vec2(floor(u / 1.55), 5.0))) + uHorizon * 0.05;
  albedo = mix(g, uWhite, max(mul, tr));
  glow = (1.0 - max(mul, tr)) * step(hash2b(vec2(floor(u / 6.2), 2.0) * 1.37 + 7.0), 0.8) * 0.8;
  glowC = vec3(1.0, 0.85, 0.62);
} else if (kind < 4.5) {
  // ---------------- visor grille: slats along the arc; from below the sky shows through the gaps
  float ar = max(fwidth(rr), 1e-4);
  float slat = max(thin(gridD(rr - ${R_O.toFixed(2)}, 0.34), 0.075, ar), thin(gridD(th * 126.0, 0.92), 0.03, max(fwidth(th * 126.0), 1e-4)));
  float sh = mix(0.48, slat, smoothstep(0.8, 2.5, 0.34 / ar));
  if (vK.y < 0.5) {
    albedo = base * sh;
    emissive += mix(uHorizon, uSkyMid, 0.6) * (1.0 - sh) * 0.9;
    glow = 0.25 * (1.0 - smoothstep(${R_O.toFixed(2)}, ${(R_O + 1.6).toFixed(2)}, rr));
  } else {
    albedo = mix(base * 0.3, base, sh);
  }
} else if (kind < 5.5) {
  // ---------------- the white band; KLAUS ADVANCED COMPUTING BUILDING in dark capitals over the portal
  albedo = base * (0.96 + 0.05 * vnoise(vec2(u * 0.5, P.y)));
  albedo *= 1.0 - 0.12 * thin(gridD(u, 3.1), 0.012, au);
  float s = (uSign.y - th) / (uSign.y - uSign.x), t = (P.y - uSign.z) / (uSign.w - uSign.z);
  if (s > 0.0 && s < 1.0 && t > 0.0 && t < 1.0) albedo = mix(albedo, uInk, texture(uAtlas, vec2(s, 0.5 + 0.5 * t)).r);
  glow = 0.12;
  glowC = vec3(1.0, 0.9, 0.76);
} else if (kind < 6.5) {
  // ---------------- roof membrane
  albedo = base * (0.88 + 0.16 * fbm3(P.xz * 0.13));
  albedo *= 1.0 - 0.06 * thin(gridD(P.x, 1.83), 0.03, max(fwidth(P.x), 1e-4));
} else if (kind < 7.5) {
  // ---------------- gridded glass: atrium (vK.y 0: pale, bright at night) or link / penthouse (1); white coping at vK.z
  float mul = thin(gridD(u, 1.5), 0.065, au), tr = thin(gridD(P.y + 0.2, 1.62), 0.06, ay);
  vec2 cell = vec2(floor(u / 1.5), floor((P.y + 0.2) / 1.62));
  float fy = fract((P.y + 0.2) / 1.62), h = hash2(cell + 7.0);
  vec3 g = vK.y < 0.5
    ? mix(uGlassMid, uGlassHi, 0.25 + 0.45 * fy) * (0.86 + 0.2 * h) + uHorizon * 0.06
    : mix(uGlassLo, uGlassMid, 0.3 + 0.4 * fy) * (0.86 + 0.2 * h) + uHorizon * 0.05;
  float cope = inside(P.y, vK.z - 0.4, vK.z + 1.0, ay);
  // the atrium's west bay carries white light shelves at every transom, shadowed below (N3)
  float fyr = fract((P.y + 0.2) / 1.62) * 1.62, sh = vK.y < 0.5 ? step(P.x, 71.0) : 0.0;
  tr = max(tr, sh * thin(min(fyr, 1.62 - fyr), 0.08, ay));
  g *= 1.0 - 0.35 * sh * inside(1.62 - fyr, 0.08, 0.42, ay);
  albedo = mix(mix(g, uWhite, max(mul, tr)), uWhite, cope);
  glow = (1.0 - max(mul, tr)) * (1.0 - cope) * (vK.y < 0.5 ? 0.9 : 0.55) * (0.8 + 0.2 * hash2(cell + 9.0));
  glowC = vec3(1.0, 0.88, 0.7);
} else if (kind < 8.5) {
  // ---------------- binary glass: pale aqua panes with white 0/1 frit (KLAUS in ASCII), washed by spotlights at night
  float vy = P.y - ${Y_DECK.toFixed(2)};
  float mul = thin(gridD(u, 1.64), 0.04, au), tr = thin(gridD(vy, 1.03), 0.035, ay);
  float f = fract(vy / 1.03);
  vec4 tx = texture(uAtlas, vec2(u / 5.6, f * 0.5));
  float d = tx.g * (0.3 + 0.7 * smoothstep(0.05, 0.75, f));   // the frit thins toward the bottom of each pane (H1)
  vec3 gl = mix(uBinLo, uBinHi, 0.35 + 0.45 * f) + uHorizon * 0.05;
  albedo = mix(gl, vec3(0.05, 0.08, 0.16), tx.b * 0.8);
  albedo = mix(albedo, vec3(0.86, 0.9, 0.88), d * 0.85);
  albedo = mix(albedo, uWhite * 0.85, max(mul, tr));
  emissive += mix(uHorizon, uSkyMid, 0.4) * 0.15 * (1.0 - max(mul, tr));
  glow = (0.2 + 0.6 * d) * (1.0 - max(mul, tr));
  glowC = vec3(0.78, 0.96, 1.0);
} else if (kind < 9.5) {
  // ---------------- translucent canopy panels on a light grid; sky light through them from below
  vec2 q = P.xz;
  float fr = max(thin(gridD(q.x, 1.64), 0.04, max(fwidth(q.x), 1e-4)), thin(gridD(q.y, 1.12), 0.04, max(fwidth(q.y), 1e-4)));
  albedo = base * (0.94 + 0.06 * vnoise(q * 0.7));
  albedo = mix(albedo, uWhite, fr * 0.6);
  if (n.y < 0.0) { emissive += mix(uHorizon, uSkyMid, 0.5) * 0.28 * (1.0 - fr); glow = 0.3 * (1.0 - fr); }
} else if (kind < 10.5) {
  // ---------------- plaza concrete with red-brick bands (vK.y 0: across x, 1: concentric with the arc)
  vec2 q = P.xz;
  float bq = vK.y > 0.5 ? rr : q.x, ab = max(fwidth(bq), 1e-4);
  float bands = max(inside(gridD(bq - 0.6, 5.6), -1.0, 0.62, ab), inside(gridD(bq - 3.4, 5.6), -1.0, 0.2, ab));
  if (vK.y > 1.5) {
    float ox = mod(floor(q.y / 4.2), 2.0) * 3.3;
    bands = inside(gridD(q.x + ox, 6.6), -1.0, 2.4, max(fwidth(q.x), 1e-4)) * inside(gridD(q.y - 2.1, 4.2), -1.0, 0.65, max(fwidth(q.y), 1e-4));
  }
  float j = max(thin(gridD(q.x, 1.5), 0.012, max(fwidth(q.x), 1e-4)), thin(gridD(q.y, 1.5), 0.012, max(fwidth(q.y), 1e-4)));
  vec3 conc = base * (0.92 + 0.1 * fbm3(q * 0.35)) * (1.0 - 0.16 * j);
  vec3 brk = uPaveBrick * (0.9 + 0.16 * vnoise(q * 3.0));
  albedo = mix(conc, brk, bands);
} else if (kind < 11.5) {
  // ---------------- metal / stone panels: joints every vK.y m across, vK.z m up (louvered at 0.3)
  float sp = max(vK.y, 0.3), sv = max(vK.z, 0.1);
  float jv = thin(gridD(u, sp), 0.02, au), jh = thin(gridD(P.y, sv), sv < 0.5 ? 0.03 : 0.02, ay);
  albedo = base * (0.94 + 0.08 * hash2(vec2(floor(u / sp), floor(P.y / sv)) + 9.0));
  albedo *= 1.0 - 0.25 * max(jv, jh);
} else if (kind < 12.5) {
  // ---------------- lamp glass
  albedo = base;
  glow = 1.8;
  glowC = vec3(1.0, 0.76, 0.46);
} else if (kind < 13.5) {
  // ---------------- rain-garden beds: mulch, clumps of shrubs and grasses, a few purple flowers (C1, C2, C4)
  vec2 q = P.xz;
  float s = smoothstep(0.4, 0.6, fbm3(q * 0.8 + 7.0));
  vec3 mulch = base * (0.75 + 0.45 * vnoise(q * 3.1));
  vec3 shrub = mix(vec3(0.05, 0.11, 0.035), vec3(0.13, 0.21, 0.06), fbm3(q * 1.7));
  albedo = mix(mulch, shrub, s);
  albedo = mix(albedo, vec3(0.3, 0.21, 0.5), smoothstep(0.68, 0.76, vnoise(q * 1.3 + 3.0)) * s * 0.8);
  shadeK *= 0.85 + 0.25 * s;
} else if (kind < 14.5) {
  // ---------------- fieldstone: irregular grey stones in rough courses
  float row = floor(P.y / 0.21), su = u / 0.42 + hash2(vec2(row, 3.0)) * 3.0;
  vec3 st = base * (0.76 + 0.42 * hash2(vec2(floor(su), row) + 11.0));
  float j = max(thin(gridD(P.y, 0.21), 0.014, ay), thin(gridD(su, 1.0) * 0.42, 0.014, au));
  albedo = mix(st, base * 0.5, j);
} else {
  // ---------------- painted stair: flat paint, faint scuffs. At night the paint shows by the real lights only: pools
  // from the louvered step lights in both cheek walls, and in the portal the lit soffit.
  albedo = base * (0.93 + 0.1 * vnoise(P.xz * 2.1 + P.y * 2.7));
  float dW = max(min(P.z - (${Z_LN}), ${Z_LS} - P.z), 0.0);
  float fx = gridD(P.x - 141.9, 1.8);
  float pool = 0.1 + 0.8 * exp(-dW / 1.3) * (0.55 + 0.45 * exp(-fx * fx / 0.7));
  pool = mix(0.42, pool, smoothstep(${(X_MOUTH - 0.3).toFixed(2)}, ${(X_MOUTH + 0.8).toFixed(2)}, P.x)) * (0.55 + 0.45 * max(n.y, 0.0));
  emissive += albedo * pool * 0.6 * uNight;
}
emissive += glowC * glow * uNight;
`;
