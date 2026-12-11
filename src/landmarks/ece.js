// Blake R. Van Leer ECE Building (Robert & Company, 1961). See research/klaus_ece.md (photos C7-C12, N6-N8, B1-B5).
// Read from the south lawn: a 58 x 56 m four-storey box whose south face is a wall of cream breeze-block screen
// between cream piers, with three stacks of projecting window boxes, over a recessed colonnade with coloured
// glass-block walls. East, north and west: red-brown brick with slit windows. South-west: the two-storey glass
// connector and the 1961 brick drum (the Hive makerspace since 2018): recessed base, concrete ring beam, rust fin
// bands, concrete coping, the curved wing wall by its south-west stair. On the roof: the white dish on its mount,
// the ~27 m (90 ft) guyed tower with crossed yagis on the penthouse, a second yagi mast and the pipe-mast frame
// with its HF beam (W4AQL radio club).
// One merged mesh, ONE material: screen blocks, brick, slits, glass, glass blocks, fins and night light are painted
// in the fragment shader from a per-vertex kind (aK). Coplanar layers are offset a few cm at build time.

export const meta = {
  key: 'ece',
  name: 'Van Leer (ECE)',
  osmIds: ['w42706132', 'w42706131'],
  anchor: [12, -126],
  facts: [
    'Completed 1961 for Electrical Engineering',
    'Precast concrete screen-block south face',
    'Brick drum: 1961 auditorium, the Hive makerspace since 2018',
    'Roof antennas of W4AQL, the GT amateur radio club',
  ],
};

// Surface kinds painted by the shader.
const PLAIN = 0, SCREEN = 1, BRICK = 2, STACK = 3, GLASS = 4, GBLOCK = 5, FINS = 6, DBRICK = 7, ROOF = 8, CONN = 9;

// Plan: OSM w42706132 squared up (<= 0.25 m). Main block, colonnade depth, floor to floor (C7, C8 perspective:
// parapet ~17 m above the colonnade floor, 4 floors of ~4.15 m; OSM says 16.5 m).
const XW = -11.8, XE = 46.3, ZN = -174.15, ZS = -118.35, DEP = 2.6, FF = 4.15;
// South face, fitted to C7 and C8 by perspective (3.8 px rms): three window-box stacks 21.5 m apart with a pier
// midway between them; the screen fills the bays and wraps both corners for one bay.
const STACKS = [[-5.75, -2.75], [15.75, 18.75], [37.25, 40.25]];
const PIERS = [6.5, 28.0];
const WRAP = 5.0;
// Connector (OSM; it runs into the drum's recessed base) and the drum: least-squares circle on the OSM arc.
const CX0 = -9.3, CX1 = 0.3, CZ1 = -103.1;
const DRUM = { x: -4.76, z: -93.21, r: 12.5 };
// Fin bands: compass bearings from the drum centre (ray-cast from C7, B2 and C12, +-15 deg); level 0 lower, 1 upper.
const BANDS = [[80, 112, 0], [160, 230, 0], [245, 259, 0], [277, 318, 0], [127, 176, 1]];

export async function build(ctx) {
  const { THREE } = ctx;
  const osm = ctx.world.buildings.find((b) => b.id === 'w42706132');
  // Ground floor = the east colonnade grade (~283.3 m). The DEM rises 4-8 m to the west and north: those faces go
  // into the slope, as the drum's south-west wing wall and stair suggest (B2).
  const Y0 = Math.round(ctx.heightAt(44.5, -146) * 20) / 20;
  const yLow = Math.min(osm ? osm.y0 : Y0, Y0) - 1.5;
  const L2 = Y0 + FF, RF = Y0 + 4 * FF, PAR = RF + 0.3, SOF = Y0 + 3.2, CT = Y0 + 9.0;
  const C = (hex) => ctx.look.lin(hex);
  const col = {
    screen: C('#DDD6C8'), pre: C('#E2DCCF'), soffit: C('#BDB6A8'), brick: C('#8C5A4C'), dbrick: C('#95604B'),
    gblock: C('#8C9894'), glass: C('#3E4F5C'), ring: C('#BDB9B0'), ringDark: C('#9E9A91'), coping: C('#CFCBC2'),
    rust: C('#B0452F'), steelD: C('#2E3134'), roof: C('#CFCDC6'), dome: C('#C4C1B8'), conc: C('#BDB8AE'),
    dish: C('#E8EAEA'), dishB: C('#D3D5D4'), mast: C('#8E9398'), canopy: C('#E6E6E2'), box: C('#C9C6BE'),
    pent: C('#B9B6AE'), hut: C('#D9D7D0'), conn: C('#3E4F5C'), sky: C('#2E2A2A'),
    gravel: C('#A39E94'), paving: C('#C9C5BC'),
  };
  const G = geo();
  const K = (k, a = 0, b = 0, d = 0) => [k, a, b, d];

  // ---------------------------------------------------------------- main block: ground floor and colonnade
  // Recessed walls behind the colonnades: glass block with dark glazed door bays on the south, dark glazing on the
  // east (C8, N6). Both read as the darkest band of the building.
  G.wall(XE - DEP, ZS - DEP, CX1, ZS - DEP, yLow, SOF, col.gblock, K(GBLOCK));
  G.wall(XE - DEP, ZN, XE - DEP, ZS - DEP, yLow, SOF, col.glass, K(GLASS, 1.6, 9, 0));
  G.wall(CX1, ZS - DEP, CX1, ZS, yLow, SOF, col.pre, K(PLAIN));
  // Soffits, and the thick cream fascia (second-floor slab edge) on both colonnade faces.
  G.hrect(CX1, XE + 0.18, ZS - DEP, ZS + 0.18, SOF, false, col.soffit, K(PLAIN));
  G.hrect(XE - DEP, XE + 0.18, ZN, ZS - DEP, SOF, false, col.soffit, K(PLAIN));
  G.box(CX1, XE + 0.18, SOF, L2 + 0.25, ZS, ZS + 0.18, col.pre, K(PLAIN), 'est');
  G.box(XE, XE + 0.18, SOF, L2 + 0.25, ZN, ZS, col.pre, K(PLAIN), 'ent');
  // Square cream columns on the face lines, under each pier and stack edge (C8).
  const cols = [...STACKS.flat(), ...PIERS].filter((x) => x > CX1 + 0.5).map((x) => [x, ZS - 0.3]);
  cols.push([XE - 0.3, ZS - 0.3], [XE - 0.3, ZN + 0.3]);
  for (let z = ZS - WRAP; z > ZN + 2; z -= 6.35) cols.push([XE - 0.3, z]);
  for (const [x, z] of cols) G.box(x - 0.3, x + 0.3, yLow, SOF, z - 0.3, z + 0.3, col.pre, K(PLAIN), 'nsew');
  // South-west end beside the connector (mostly below the DEM grade).
  G.wall(CX0, ZS, XW, ZS, yLow, L2, col.pre, K(PLAIN));

  // ---------------------------------------------------------------- main block: upper faces
  // South: screen bays between piers and window-box stacks.
  const edges = [XW, ...PIERS, ...STACKS.flat(), XE].sort((a, b) => a - b);
  for (let i = 0; i + 1 < edges.length; i++) {
    const x0 = edges[i], x1 = edges[i + 1], st = STACKS.find((s) => s[0] === x0);
    G.wall(x1, ZS, x0, ZS, L2, PAR, st ? col.pre : col.screen, st ? K(STACK, x0, x1) : K(SCREEN));
  }
  for (const x of PIERS) G.box(x - 0.25, x + 0.25, L2, PAR, ZS, ZS + 0.15, col.pre, K(PLAIN), 'sewt');
  for (const x of STACKS.flat()) G.box(x - 0.3, x + 0.3, L2, PAR, ZS, ZS + 0.15, col.pre, K(PLAIN), 'sewt');
  // Corner piers (C8, C12) and the piers that end the screen wraps on the east and west faces.
  G.box(XE - 0.65, XE + 0.15, L2, PAR, ZS - 0.65, ZS + 0.15, col.pre, K(PLAIN), 'nsewt');
  G.box(XW - 0.15, XW + 0.65, yLow, PAR, ZS - 0.65, ZS + 0.15, col.pre, K(PLAIN), 'nsewt');
  G.box(XE, XE + 0.15, L2, PAR, ZS - WRAP - 0.25, ZS - WRAP + 0.25, col.pre, K(PLAIN), 'enst');
  G.box(XW - 0.15, XW, yLow, PAR, ZS - WRAP - 0.25, ZS - WRAP + 0.25, col.pre, K(PLAIN), 'wnst');
  // Window boxes: hood, sill and side fins round one window per floor, floors 2-4 (C8). Over the connector the
  // west stack starts at its roof (C7, C12 show the floor-3 hood just clearing it).
  for (const [x0, x1] of STACKS) for (let f = 1; f <= 3; f++) {
    const fb = Y0 + f * FF, sb = x1 < CX1 ? Math.max(fb + 0.33, CT + 0.02) : fb + 0.33;
    if (sb > fb + 3.0) continue;
    G.box(x0 - 0.15, x1 + 0.15, fb + 3.35, fb + 3.72, ZS, ZS + 1.0, col.pre, K(PLAIN), 'sewtb');
    if (sb === fb + 0.33) G.box(x0 + 0.3, x1 - 0.3, fb + 0.33, fb + 0.48, ZS, ZS + 0.55, col.pre, K(PLAIN), 'sewtb');
    for (const x of [x0, x1]) G.box(x - 0.1, x + 0.1, sb, fb + 3.35, ZS, ZS + 0.6, col.pre, K(PLAIN), 'sew');
  }
  // East: one wrapped screen bay at the south end, then brick with slit windows (C8, C11).
  G.wall(XE, ZS - WRAP, XE, ZS, L2, PAR, col.screen, K(SCREEN));
  G.wall(XE, ZN, XE, ZS - WRAP, L2, PAR, col.brick, K(BRICK, 4.62, ZS - WRAP));
  // North (N8) and west (C12): brick with slits; the west wraps one screen bay at the south end.
  G.wall(XW, ZN, XE - DEP, ZN, yLow, PAR, col.brick, K(BRICK, 4.62, XW));
  G.wall(XE - DEP, ZN, XE, ZN, SOF, PAR, col.brick, K(BRICK, 4.62, XW));
  G.wall(XW, ZS, XW, ZS - WRAP, yLow, PAR, col.screen, K(SCREEN));
  G.wall(XW, ZS - WRAP, XW, ZN, yLow, PAR, col.brick, K(BRICK, 9.24, ZS - WRAP));
  // Roof, parapet inner faces and cap.
  const xi0 = XW + 0.3, xi1 = XE - 0.3, zi0 = ZN + 0.3, zi1 = ZS - 0.3;
  G.hrect(xi0, xi1, zi0, zi1, RF, true, col.roof, K(ROOF));
  G.box(xi0, xi1, RF, PAR, zi0, zi1, col.conc, K(PLAIN), 'NSEW');
  G.hrect(XW, XE, ZN, zi0, PAR, true, col.pre, K(PLAIN));
  G.hrect(XW, XE, zi1, ZS, PAR, true, col.pre, K(PLAIN));
  G.hrect(XW, xi0, zi0, zi1, PAR, true, col.pre, K(PLAIN));
  G.hrect(xi1, XE, zi0, zi1, PAR, true, col.pre, K(PLAIN));

  // ---------------------------------------------------------------- roof: penthouses and the antenna farm (AER)
  const P1 = RF + 3.2, P2 = P1 + 1.8, P3 = RF + 3.0;
  const roofBoxes = [[6.5, 28, -171.7, -161, P2], [-2.7, 37.5, -171.7, -152.7, P1], [18.5, 36.5, -139, -131.5, P3]];
  const roofAt = (x, z) => { for (const [a, b, c, d, y] of roofBoxes) if (x > a && x < b && z > c && z < d) return y; return RF; };
  G.box(-2.7, 37.5, RF, P1, -171.7, -152.7, col.brick, K(BRICK, 0, 0, 1), 'nsew');
  G.hrect(-2.7, 37.5, -171.7, -152.7, P1, true, col.roof, K(ROOF));
  G.box(6.5, 28, P1, P2, -171.7, -161, col.pent, K(PLAIN), 'nsewt');
  G.box(18.5, 36.5, RF, P3, -139, -131.5, col.pent, K(PLAIN), 'nsewt');
  G.box(-11.0, -5.4, RF, RF + 2.4, -130, -125.6, col.hut, K(PLAIN), 'nsewt');       // SW roof hut (C12)
  G.box(-10.9, -5.5, RF + 2.4, RF + 2.9, -129.9, -125.7, col.steelD, K(PLAIN), 'nsew');
  // White dish (~6.4 m) on a steel mount, its rim well above the parapet line in C7, C8 and C12; C7 and C8 show its
  // back, so it looks up and to the WSW (AER: x 11-17, z -140 to -132, leaning north in the imagery).
  {
    const az = (250 * Math.PI) / 180, el = (55 * Math.PI) / 180;
    const w = [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)];
    const dx = 16, dz = -129, rad = 3.2, depth = 1.2, f = (rad * rad) / (4 * depth);
    const V = [dx, RF + 5.6, dz], at = (s) => [V[0] + w[0] * s, V[1] + w[1] * s, V[2] + w[2] * s];
    G.box(dx - 1.1, dx + 1.1, RF, RF + 1.2, dz - 1.1, dz + 1.1, col.box, K(PLAIN), 'nsewt');
    G.beam([dx, RF + 1.2, dz], at(-0.7), 0.7, 4, col.mast, K(PLAIN));
    G.beam(at(-0.75), at(0.05), 1.1, 8, col.dishB, K(PLAIN));
    G.dish(V, w, rad, depth, 20, 4, col.dish, col.dishB, K(PLAIN));
    const F = at(f);
    for (const r of G.rimPoints(V, w, rad, depth, 3)) G.beam(r, F, 0.07, 4, col.dishB, K(PLAIN));
    G.beam(at(f - 0.35), at(f + 0.1), 0.4, 4, col.dishB, K(PLAIN));
  }
  // The 90 ft guyed VHF/UHF tower (W4AQL) on the penthouse, crossed yagis on top: C7, C8 and C12 sight lines cross
  // at ~(8, -157) and its top clears the frame at ~30 m above the roof.
  const MA = [8, -157], hA = RF + 30.5;
  G.beam([MA[0], P1, MA[1]], [MA[0], hA, MA[1]], 0.22, 3, col.mast, K(PLAIN));
  yagiX(G, MA[0], hA - 0.5, MA[1], 4.5, 5, 1.4, [45, 135], col.mast);
  for (const a of [0, 120, 240]) {
    const r = (a * Math.PI) / 180, ax = MA[0] + Math.sin(r) * 14, az = MA[1] - Math.cos(r) * 14;
    for (const y of [RF + 12, RF + 24]) G.beam([MA[0], y, MA[1]], [ax, roofAt(ax, az), az], 0.03, 3, col.mast, K(PLAIN));
  }
  // Shorter pipe mast with a big crossed yagi pair (C12).
  G.beam([18, RF, -145], [18, RF + 15, -145], 0.22, 4, col.mast, K(PLAIN));
  yagiX(G, 18, RF + 14.7, -145, 6, 6, 1.6, [30, 120], col.mast);
  // X-braced pipe frame at the east parapet carrying four thick tubes of different heights, a thin-wire HF beam above
  // them (C8; AER lattice at x 38-44, z -141 to -129).
  {
    const cx = 43.4, cz = -134, fx = [cx - 1.4, cx + 1.4], fz = [cz - 1.4, cz + 1.4], top = RF + 6.8;
    const tops = [top, top - 0.6, top - 0.3, top - 0.9];
    let i = 0;
    for (const x of fx) for (const z of fz) G.beam([x, RF, z], [x, tops[i++], z], 0.22, 4, col.mast, K(PLAIN));
    for (const [x, z, h] of [[fx[0], fz[0], RF + 8.3], [fx[1], fz[0], RF + 7.8], [fx[0], fz[1], RF + 7.2], [fx[1], fz[1], RF + 6.6]]) G.beam([x, top - 1.0, z], [x, h, z], 0.45, 6, col.mast, K(PLAIN));
    for (const y of [RF + 3.2, top - 1.0]) {
      G.beam([fx[0], y, fz[0]], [fx[1], y, fz[0]], 0.12, 4, col.mast, K(PLAIN));
      G.beam([fx[0], y, fz[1]], [fx[1], y, fz[1]], 0.12, 4, col.mast, K(PLAIN));
      G.beam([fx[0], y, fz[0]], [fx[0], y, fz[1]], 0.12, 4, col.mast, K(PLAIN));
      G.beam([fx[1], y, fz[0]], [fx[1], y, fz[1]], 0.12, 4, col.mast, K(PLAIN));
    }
    G.beam([fx[0], RF + 3.2, fz[1]], [fx[1], top - 1.0, fz[1]], 0.1, 4, col.mast, K(PLAIN));
    G.beam([fx[1], RF + 3.2, fz[1]], [fx[0], top - 1.0, fz[1]], 0.1, 4, col.mast, K(PLAIN));
    G.beam([fx[1], RF + 3.2, fz[0]], [fx[1], top - 1.0, fz[1]], 0.1, 4, col.mast, K(PLAIN));
    G.beam([fx[1], RF + 3.2, fz[1]], [fx[1], top - 1.0, fz[0]], 0.1, 4, col.mast, K(PLAIN));
    G.beam([cx, top - 1.0, cz], [cx, RF + 9.6, cz], 0.16, 4, col.mast, K(PLAIN));
    G.beam([cx, RF + 9.3, cz - 3.5], [cx, RF + 9.3, cz + 3.5], 0.07, 4, col.mast, K(PLAIN));
    for (const z of [cz - 3.2, cz, cz + 3.2]) G.beam([cx - 3.3, RF + 9.0, z], [cx + 3.3, RF + 9.0, z], 0.04, 4, col.mast, K(PLAIN));
  }
  // Small structure and whip near the NE end (C8).
  G.box(42, 43.6, RF, RF + 1.2, -171.3, -169.7, col.box, K(PLAIN), 'nsewt');
  G.beam([42.8, RF + 1.2, -170.5], [42.8, RF + 7.0, -170.5], 0.1, 4, col.mast, K(PLAIN));

  // ---------------------------------------------------------------- connector and west entrance (C7, C8, C12)
  // Ground floor glazed and set back 1 m under the cream slab edge; upper floor: vision glass between cream
  // mullions, a cream clerestory band and a dark top band.
  const cz0 = Y0 + 7.2, cz1 = Y0 + 8.0;
  G.wall(CX1 - 1.0, ZS, CX1 - 1.0, CZ1, yLow, SOF, col.glass, K(GLASS, 1.6, 9, 0));
  G.hrect(CX1 - 1.0, CX1, ZS, CZ1, SOF, false, col.soffit, K(PLAIN));
  G.wall(CX1, ZS, CX1, CZ1, SOF, L2, col.pre, K(PLAIN));
  G.wall(CX1, ZS, CX1, CZ1, L2, CT, col.conn, K(CONN, 2.4, cz0 - Y0, cz1 - Y0));
  G.wall(CX0, CZ1, CX0, ZS, yLow, L2, col.glass, K(GLASS, 1.6, 9, 0));
  G.wall(CX0, CZ1, CX0, ZS, L2, CT, col.conn, K(CONN, 2.4, cz0 - Y0, cz1 - Y0));
  G.hrect(CX0, CX1, ZS, CZ1, CT, true, col.roof, K(ROOF));
  // West entrance from Atlantic Drive: doors under a flat white canopy at the west grade.
  const gW = ctx.heightAt(CX0 - 1.5, -111.6);
  const CY = Math.min(Math.max(gW + 2.8, Y0 + 3.4), cz0 - 0.2);
  G.wall(CX0 - 0.03, -108.6, CX0 - 0.03, -114.6, gW - 0.3, CY - 0.35, col.glass, K(GLASS, 1.5, 9, 2));
  G.box(CX0 - 3.2, CX0, CY - 0.3, CY, -116.6, -106.6, col.canopy, K(PLAIN), 'wnstb');
  for (const z of [-116.3, -106.9]) G.box(CX0 - 3.1, CX0 - 2.94, yLow, CY - 0.3, z - 0.08, z + 0.08, col.canopy, K(PLAIN), 'nsew');

  // ---------------------------------------------------------------- the drum (1961; renovated 2016-18 by BLDGS)
  const { x: DX, z: DZ, r: R } = DRUM;
  const RB0 = Y0 + 3.7, RB1 = Y0 + 4.9, CP0 = Y0 + 11.3, CP1 = Y0 + 11.7, DS = Y0 + 10.9, TWO_PI = Math.PI * 2;
  const segs = 48;
  const ms2 = TWO_PI * (R - 1.3) / Math.round((TWO_PI * (R - 1.3)) / 1.7);
  G.cyl(DX, DZ, R - 1.3, 0, TWO_PI, yLow, RB0, segs, col.glass, K(GLASS, ms2, 9, 1));
  G.ann(DX, DZ, R - 1.3, R + 0.25, 0, TWO_PI, RB0, segs, false, col.ringDark, K(PLAIN));
  G.cyl(DX, DZ, R + 0.25, 0, TWO_PI, RB0, RB1, segs, col.ring, K(PLAIN));
  G.ann(DX, DZ, R, R + 0.25, 0, TWO_PI, RB1, segs, true, col.ring, K(PLAIN));
  G.cyl(DX, DZ, R, 0, TWO_PI, RB1, CP0, segs, col.dbrick, K(DBRICK));
  G.cyl(DX, DZ, R + 0.15, 0, TWO_PI, CP0, CP1, segs, col.coping, K(PLAIN));
  G.ann(DX, DZ, R, R + 0.15, 0, TWO_PI, CP0, segs, false, col.ringDark, K(PLAIN));
  G.ann(DX, DZ, R - 0.35, R + 0.15, 0, TWO_PI, CP1, segs, true, col.coping, K(PLAIN));
  G.cyl(DX, DZ, R - 0.35, 0, TWO_PI, DS, CP1, segs, col.conc, K(PLAIN), true);
  G.dome(DX, DZ, R - 0.35, DS, Y0 + 12.6, segs, 4, col.dome, K(ROOF));
  // Fin bands: curved glass behind rust fins in a steel frame proud of the brick; the lower band sits on the ring
  // beam, the upper one above it (B2, C7, C12).
  const fs = TWO_PI * R / Math.round((TWO_PI * R) / 0.45);
  for (const [b0, b1, lv] of BANDS) {
    const a0 = ((b0 - 90) * Math.PI) / 180, a1 = ((b1 - 90) * Math.PI) / 180;
    const y0 = lv ? Y0 + 7.6 : Y0 + 4.95, y1 = lv ? Y0 + 10.55 : Y0 + 7.45;
    const n = Math.max(2, Math.ceil((b1 - b0) / 5));
    G.cyl(DX, DZ, R + 0.16, a0, a1, y0, y1, n, col.rust, K(FINS, fs, y0 - Y0, y1 - Y0));
    G.ann(DX, DZ, R, R + 0.22, a0, a1, y1, n, true, col.steelD, K(PLAIN));
    G.ann(DX, DZ, R, R + 0.22, a0, a1, y0, n, false, col.steelD, K(PLAIN));
    G.radial(DX, DZ, a0, R, R + 0.22, y0, y1, -1, col.steelD, K(PLAIN));
    G.radial(DX, DZ, a1, R, R + 0.22, y0, y1, 1, col.steelD, K(PLAIN));
  }
  // Curved concrete wing wall round the drum's south-west side by the stair, 3.5 m out (BLDGS site plan): a low
  // retaining wall topping out near the ring beam, below the lower fin band, rising to a tall section at its west
  // end by the stair. Sight lines from B2 (a narrow slab, its curved face seen obliquely) and C12 (a broad light
  // wall right of the entrance) cross at bearing ~226.
  const WR0 = R + 3.3, WR1 = R + 3.7, WT = Y0 + 4.0, WS = [220, 238], WST = Y0 + 6.8;
  const wingSeg = (b0, b1, y0, y1, n) => {
    const a0 = ((b0 - 90) * Math.PI) / 180, a1 = ((b1 - 90) * Math.PI) / 180;
    G.cyl(DX, DZ, WR1, a0, a1, y0, y1, n, col.conc, K(PLAIN));
    G.cyl(DX, DZ, WR0, a0, a1, y0, y1, n, col.conc, K(PLAIN), true);
    G.ann(DX, DZ, WR0, WR1, a0, a1, y1, n, true, col.conc, K(PLAIN));
    G.radial(DX, DZ, a0, WR0, WR1, y0, y1, -1, col.conc, K(PLAIN));
    G.radial(DX, DZ, a1, WR0, WR1, y0, y1, 1, col.conc, K(PLAIN));
  };
  wingSeg(205, 238, yLow, WT, 8);
  wingSeg(WS[0], WS[1], WT, WST, 3);
  // Footprints as convex quads (collision, tree mask); the outer chords are pushed out to cover the arc.
  const arcQuad = (b) => [b[0], b[1], b[1], b[0]].map((d, i) => {
    const a = (d * Math.PI) / 180, r = i >= 2 ? WR1 + 0.1 : WR0;
    return [DX + Math.sin(a) * r, DZ - Math.cos(a) * r];
  });
  const wings = [[205, 216], [216, 227], [227, 238]].map(arcQuad), wingTall = arcQuad(WS);

  // ---------------------------------------------------------------- skywalk to Pettit (w42706131, N8)
  // A dark bronze metal box spanning the 6.5 m gap on the north side, glazed at both ends, open below. No south
  // face: it would be coplanar with Van Leer's north wall.
  const gS = ctx.heightAt(8, -177.4), SB0 = Math.max(Y0 + 2 * FF, gS + 3.0), SB1 = SB0 + 4.0;
  G.box(-5.3, 21.67, SB0, SB1, -180.7, ZN, col.sky, K(PLAIN), 'newtb');
  G.wall(-5.33, ZN - 0.3, -5.33, -180.4, SB0 + 1.1, SB1 - 0.55, col.glass, K(GLASS, 2.0, 0.8, 2));
  G.wall(21.73, -180.4, 21.73, ZN - 0.3, SB0 + 1.1, SB1 - 0.55, col.glass, K(GLASS, 2.0, 0.8, 2));

  // ---------------------------------------------------------------- gravel cafe strip and entrance plaza
  // Grey gravel between the lawn and the colonnade planting (C7, C8; aerial x 13..57, z -111..-101) and the paving
  // between the connector, the drum and the strip (aerial x 0.5..13, z -118..-86). 2 m quads on the DEM.
  const groundQuads = (x0, x1, z0, z1, c) => {
    for (let x = x0; x < x1; x += 2) for (let z = z0; z < z1; z += 2) {
      const xb = Math.min(x + 2, x1), zb = Math.min(z + 2, z1);
      G.poly([[x, z], [xb, z], [xb, zb], [x, zb]].map(([a, b]) => [a, ctx.heightAt(a, b) + 0.08, b]), [0, 1, 0], c, K(PLAIN));
    }
  };
  groundQuads(13, 57, -111, -101, col.gravel);
  groundQuads(0.5, 13, -118, -86, col.paving);

  // ---------------------------------------------------------------- mesh
  const mat = ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: FRAG_PARS,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uY0: { value: Y0 }, uFF: { value: FF }, uDrum: { value: new THREE.Vector3(DX, DZ, R) },
      uCream: { value: ctx.look.linV('#DDD6C8') }, uHole: { value: ctx.look.linV('#363531') },
      uMortar: { value: ctx.look.linV('#C9C2B4') }, uGlassLo: { value: ctx.look.linV('#222C33') },
      uGlassHi: { value: ctx.look.linV('#6C808C') }, uFrameW: { value: ctx.look.linV('#E4E2DC') },
      uFrameD: { value: ctx.look.linV('#2A2D30') }, uSteel: { value: ctx.look.linV('#2E3134') },
    },
  });
  const mesh = new THREE.Mesh(G.build(THREE), mat);
  mesh.matrixAutoUpdate = false;
  mesh.name = 'ece';
  const group = new THREE.Group();
  group.add(mesh);
  ctx.castShadow(group);

  // ---------------------------------------------------------------- collision (ids 'ece:...')
  const c = ctx.collide, low = yLow - 1;
  const F32 = (a) => new Float32Array(a);
  const rect = (x0, x1, z0, z1) => F32([x0, z0, x1, z0, x1, z1, x0, z1]);
  c.addPolygon(rect(XW - 0.15, XE + 0.18, ZN, ZS + 0.18), { top: PAR, bottom: SOF, id: 'ece:upper' });
  c.addPolygon(F32([XW, ZS, CX1, ZS, CX1, ZS - DEP, XE - DEP, ZS - DEP, XE - DEP, ZN, XW, ZN]), { top: PAR, bottom: low, id: 'ece:core' });
  for (const [x, z] of cols) c.addBox(x, z, 0.3, 0.3, 0, { top: SOF, bottom: low, id: 'ece:col', walkable: false });
  for (const [x0, x1] of STACKS) c.addPolygon(rect(x0 - 0.1, x1 + 0.1, ZS, ZS + 1.0), { top: Y0 + 3 * FF + 3.72, bottom: Math.max(L2 + 0.33, x1 < CX1 ? CT : 0), id: 'ece:stack' });
  c.addPolygon(rect(CX0, CX1, ZS, CZ1), { top: CT, bottom: SOF, id: 'ece:connector' });
  c.addPolygon(rect(CX0, CX1 - 1.0, ZS, CZ1), { top: CT, bottom: low, id: 'ece:connector' });
  c.addPolygon(rect(CX0 - 3.2, CX0, -116.6, -106.6), { top: CY, bottom: CY - 0.3, id: 'ece:canopy' });
  for (const z of [-116.3, -106.9]) c.addBox(CX0 - 3.02, z, 0.08, 0.08, 0, { top: CY - 0.3, bottom: low, id: 'ece:post', walkable: false });
  c.addCircle(DX, DZ, R + 0.25, { top: CP1, bottom: RB0, id: 'ece:drum' }, 32);
  c.addCircle(DX, DZ, R - 1.3, { top: CP1, bottom: low, id: 'ece:drum' }, 32);
  for (const ring of wings) c.addPolygon(F32(ring.flat()), { top: WT, bottom: low, id: 'ece:wing' });
  c.addPolygon(F32(wingTall.flat()), { top: WST, bottom: low, id: 'ece:wing' });
  for (const [x0, x1, z0, z1, top] of roofBoxes) c.addPolygon(rect(x0, x1, z0, z1), { top, bottom: RF - 0.5, id: 'ece:roof' });
  c.addPolygon(rect(-11.0, -5.4, -130, -125.6), { top: RF + 2.9, bottom: RF - 0.5, id: 'ece:roof', walkable: false });
  c.addPolygon(rect(42, 43.6, -171.3, -169.7), { top: RF + 1.2, bottom: RF - 0.5, id: 'ece:roof' });
  c.addCircle(16, -129, 1.6, { top: RF + 5.2, bottom: RF - 0.5, id: 'ece:dish', walkable: false }, 8);
  c.addCircle(14.6, -129.5, 3.3, { top: RF + 8.5, bottom: RF + 4.6, id: 'ece:dish', walkable: false }, 10);
  c.addPolygon(rect(-5.3, 21.7, -180.7, ZN), { top: SB1, bottom: SB0, id: 'ece:skywalk' });
  c.addBox(43.4, -134, 1.55, 1.55, 0, { top: RF + 9.6, bottom: RF - 0.5, id: 'ece:frame', walkable: false });
  c.addCircle(MA[0], MA[1], 0.4, { top: hA, bottom: P1 - 0.5, id: 'ece:mast', walkable: false }, 6);
  c.addCircle(18, -145, 0.2, { top: RF + 15, bottom: RF - 0.5, id: 'ece:mast', walkable: false }, 6);
  c.addCircle(42.8, -170.5, 0.15, { top: RF + 7.0, bottom: RF - 0.5, id: 'ece:mast', walkable: false }, 6);

  // Nothing grows through the window boxes, the canopy, the wing wall, the gravel or the paving (trees load after
  // landmarks). The gravel mask also drops the two OSM sapling rows in the strip: the trees module draws them as
  // mature canopies that hide the colonnade, and keeping one means leaving the cells round it unmasked, where grass
  // tufts then grow through the gravel.
  ctx.treeless.push(
    rect(XW - 0.5, XE + 0.6, ZS, ZS + 1.4),
    rect(CX0 - 3.8, CX0, -117.2, -106),
    ...wings.map((ring) => F32(ring.flat())),
    rect(13, 57, -111, -101), rect(0.5, 13, -118, -86),
  );
  return group;
}

// Two crossed yagis at the top of a mast: booms of length L at the given compass azimuths, n elements of width e.
function yagiX(G, x, y, z, L, n, e, azs, c) {
  for (const azd of azs) {
    const a = (azd * Math.PI) / 180, dx = Math.sin(a), dz = -Math.cos(a);
    G.beam([x - dx * L / 2, y, z - dz * L / 2], [x + dx * L / 2, y, z + dz * L / 2], 0.08, 4, c, [PLAIN, 0, 0, 0]);
    for (let i = 0; i < n; i++) {
      const t = -L / 2 + 0.2 + ((L - 0.4) * i) / (n - 1), px = x + dx * t, pz = z + dz * t, h = e * (i === 0 ? 0.6 : 0.5);
      G.beam([px + dz * h, y, pz - dx * h], [px - dz * h, y, pz + dx * h], 0.06, 4, c, [PLAIN, 0, 0, 0]);
    }
  }
}

// ------------------------------------------------------------------ geometry builder (indexed, per-face normals)
function geo() {
  const P = [], N = [], Cc = [], A = [], I = [];
  let nv = 0;
  const v = (x, y, z, nx, ny, nz, c, k) => { P.push(x, y, z); N.push(nx, ny, nz); Cc.push(c.r, c.g, c.b); A.push(k[0], k[1], k[2], k[3]); return nv++; };
  // Triangle wound so its geometric normal agrees with (nx, ny, nz).
  const tri = (a, b, c, nx, ny, nz) => {
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, wx = P[c * 3] - ax, wy = P[c * 3 + 1] - ay, wz = P[c * 3 + 2] - az;
    const d = (uy * wz - uz * wy) * nx + (uz * wx - ux * wz) * ny + (ux * wy - uy * wx) * nz;
    if (d < 0) I.push(a, c, b); else I.push(a, b, c);
  };
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const basis = (w) => { const s = norm(cross(w, Math.abs(w[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); return [s, cross(w, s)]; };
  // Quad strip over a grid of [x,y,z] rows with per-vertex normals: rows[i][j], normals[i][j].
  function grid(rows, nrm, c, k, closed) {
    const base = nv, m = rows[0].length;
    rows.forEach((row, i) => row.forEach((p, j) => { const q = nrm[i][j]; v(p[0], p[1], p[2], q[0], q[1], q[2], c, k); }));
    const jn = closed ? m : m - 1;
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < jn; j++) {
      const a = base + i * m + j, b = base + i * m + ((j + 1) % m), cc = base + (i + 1) * m + j, d = base + (i + 1) * m + ((j + 1) % m);
      const q = nrm[i][j];
      tri(a, b, d, q[0], q[1], q[2]); tri(a, d, cc, q[0], q[1], q[2]);
    }
  }
  const G = {
    // Planar convex polygon (fan), flat normal from Newell, oriented along hint.
    poly(pts, hint, c, k) {
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
      }
      let n = norm([nx, ny, nz]);
      if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) n = [-n[0], -n[1], -n[2]];
      const base = nv;
      for (const p of pts) v(p[0], p[1], p[2], n[0], n[1], n[2], c, k);
      for (let i = 1; i < pts.length - 1; i++) tri(base, base + i, base + i + 1, n[0], n[1], n[2]);
    },
    // Vertical wall from (ax, az) to (bx, bz); outward normal (dz, -dx).
    wall(ax, az, bx, bz, y0, y1, c, k) {
      G.poly([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [bz - az, 0, ax - bx], c, k);
    },
    hrect(x0, x1, z0, z1, y, up, c, k) { G.poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, up ? 1 : -1, 0], c, k); },
    // Axis-aligned box; faces: n s e w t b (outward), N S E W (inward, for parapet insides).
    box(x0, x1, y0, y1, z0, z1, c, k, faces = 'nsewtb') {
      if (faces.includes('n')) G.wall(x0, z0, x1, z0, y0, y1, c, k);
      if (faces.includes('s')) G.wall(x1, z1, x0, z1, y0, y1, c, k);
      if (faces.includes('e')) G.wall(x1, z0, x1, z1, y0, y1, c, k);
      if (faces.includes('w')) G.wall(x0, z1, x0, z0, y0, y1, c, k);
      if (faces.includes('N')) G.wall(x1, z0, x0, z0, y0, y1, c, k);
      if (faces.includes('S')) G.wall(x0, z1, x1, z1, y0, y1, c, k);
      if (faces.includes('E')) G.wall(x1, z1, x1, z0, y0, y1, c, k);
      if (faces.includes('W')) G.wall(x0, z0, x0, z1, y0, y1, c, k);
      if (faces.includes('t')) G.hrect(x0, x1, z0, z1, y1, true, c, k);
      if (faces.includes('b')) G.hrect(x0, x1, z0, z1, y0, false, c, k);
    },
    // Vertical prism over a convex [x, z] ring: walls and top.
    prismXZ(ring, y0, y1, c, k) {
      const n = ring.length;
      let a = 0;
      for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; }
      for (let i = 0; i < n; i++) {
        const p = ring[i], q = ring[(i + 1) % n];
        if (a > 0) G.wall(p[0], p[1], q[0], q[1], y0, y1, c, k); else G.wall(q[0], q[1], p[0], p[1], y0, y1, c, k);
      }
      G.poly(ring.map(([x, z]) => [x, y1, z]), [0, 1, 0], c, k);
    },
    // Smooth cylinder band, angle a = atan2(z - cz, x - cx) from a0 to a1, outward (or inward) normals.
    cyl(cx, cz, r, a0, a1, y0, y1, n, c, k, inward = false) {
      const closed = a1 - a0 >= Math.PI * 2 - 1e-6, m = closed ? n : n + 1, s = inward ? -1 : 1;
      const ring = (y) => Array.from({ length: m }, (_, j) => { const a = a0 + ((a1 - a0) * j) / n; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; });
      const nr = Array.from({ length: m }, (_, j) => { const a = a0 + ((a1 - a0) * j) / n; return [s * Math.cos(a), 0, s * Math.sin(a)]; });
      grid([ring(y0), ring(y1)], [nr, nr], c, k, closed);
    },
    // Horizontal annulus between radii r0 < r1 over angles a0..a1, facing up or down.
    ann(cx, cz, r0, r1, a0, a1, y, n, up, c, k) {
      const closed = a1 - a0 >= Math.PI * 2 - 1e-6, m = closed ? n : n + 1, ny = up ? 1 : -1;
      const ring = (r) => Array.from({ length: m }, (_, j) => { const a = a0 + ((a1 - a0) * j) / n; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; });
      const nr = Array.from({ length: m }, () => [0, ny, 0]);
      grid([ring(r0), ring(r1)], [nr, nr], c, k, closed);
    },
    // Radial end cap of a band at angle a, facing along the tangent (side +1 = increasing angle).
    radial(cx, cz, a, r0, r1, y0, y1, side, c, k) {
      const ca = Math.cos(a), sa = Math.sin(a);
      G.poly([[cx + ca * r0, y0, cz + sa * r0], [cx + ca * r1, y0, cz + sa * r1], [cx + ca * r1, y1, cz + sa * r1], [cx + ca * r0, y1, cz + sa * r0]], [-sa * side, 0, ca * side], c, k);
    },
    // Spherical cap from radius r at y0 to the apex at y1.
    dome(cx, cz, r, y0, y1, n, rings, c, k) {
      const h = y1 - y0, Rs = (r * r + h * h) / (2 * h), yc = y1 - Rs, t0 = Math.asin(Math.min(1, r / Rs));
      const rows = [], nrm = [];
      for (let i = 0; i <= rings; i++) {
        const t = t0 * (1 - i / rings), row = [], nr = [];
        for (let j = 0; j < n; j++) {
          const a = (j / n) * Math.PI * 2, d = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)];
          row.push([cx + d[0] * Rs, yc + d[1] * Rs, cz + d[2] * Rs]); nr.push(d);
        }
        rows.push(row); nrm.push(nr);
      }
      grid(rows, nrm, c, k, true);
    },
    // Paraboloid dish, vertex V, unit axis w (concave side), both faces.
    dish(V, w, rad, depth, n, rings, cf, cb, k) {
      const f = (rad * rad) / (4 * depth), [s1, s2] = basis(w);
      const rows = [], nf = [], nb = [];
      for (let i = 0; i <= rings; i++) {
        const rho = Math.max(0.05, (rad * i) / rings), hh = (rho * rho) / (4 * f), row = [], a = [], b = [];
        for (let j = 0; j < n; j++) {
          const ph = (j / n) * Math.PI * 2, rd = [s1[0] * Math.cos(ph) + s2[0] * Math.sin(ph), s1[1] * Math.cos(ph) + s2[1] * Math.sin(ph), s1[2] * Math.cos(ph) + s2[2] * Math.sin(ph)];
          row.push([V[0] + w[0] * hh + rd[0] * rho, V[1] + w[1] * hh + rd[1] * rho, V[2] + w[2] * hh + rd[2] * rho]);
          const q = norm([w[0] - rd[0] * rho / (2 * f), w[1] - rd[1] * rho / (2 * f), w[2] - rd[2] * rho / (2 * f)]);
          a.push(q); b.push([-q[0], -q[1], -q[2]]);
        }
        rows.push(row); nf.push(a); nb.push(b);
      }
      grid(rows, nf, cf, k, true);
      grid(rows, nb, cb, k, true);
    },
    rimPoints(V, w, rad, depth, count) {
      const f = (rad * rad) / (4 * depth), [s1, s2] = basis(w), hh = (rad * rad) / (4 * f), out = [];
      for (let i = 0; i < count; i++) {
        const ph = (i / count) * Math.PI * 2 + 0.5;
        out.push([0, 1, 2].map((e) => V[e] + w[e] * hh + (s1[e] * Math.cos(ph) + s2[e] * Math.sin(ph)) * rad));
      }
      return out;
    },
    // Thin prism (mast, boom, strut, guy) from a to b, `sides` faces of width w, no end caps.
    beam(a, b, w, sides, c, k) {
      const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), [s1, s2] = basis(d), r = w / 2 / Math.cos(Math.PI / sides);
      const off = Array.from({ length: sides }, (_, i) => { const t = ((i + 0.5) / sides) * Math.PI * 2; return [0, 1, 2].map((e) => (s1[e] * Math.cos(t) + s2[e] * Math.sin(t)) * r); });
      for (let i = 0; i < sides; i++) {
        const o = off[i], q = off[(i + 1) % sides];
        G.poly([[a[0] + o[0], a[1] + o[1], a[2] + o[2]], [a[0] + q[0], a[1] + q[1], a[2] + q[2]], [b[0] + q[0], b[1] + q[1], b[2] + q[2]], [b[0] + o[0], b[1] + o[1], b[2] + o[2]]], [o[0] + q[0], o[1] + q[1], o[2] + q[2]], c, k);
      }
    },
    build(THREE) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
      g.setAttribute('aK', new THREE.Float32BufferAttribute(A, 4));
      g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
      g.computeBoundingSphere();
      return g;
    },
  };
  return G;
}


// ------------------------------------------------------------------ shader
const FRAG_PARS = /* glsl */ `
varying vec4 vK;
uniform float uY0, uFF;
uniform vec3 uDrum, uCream, uHole, uMortar, uGlassLo, uGlassHi, uFrameW, uFrameD, uSteel;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float gridD(float x, float s) { float f = fract(x / s); return min(f, 1.0 - f) * s; }
vec3 glassTone(float t, float h) { return mix(uGlassLo, uGlassHi, 0.15 + 0.5 * t * t) * (0.85 + 0.3 * h) + uHorizon * 0.05; }
// Brick: 67.7 mm courses, 203 mm bricks, running bond; the average colour once courses are sub-pixel.
vec3 brickC(vec3 base, float u, float v, float au, float av) {
  float c = v / 0.0677, row = floor(c);
  float bu = u / 0.203 + 0.5 * mod(row, 2.0);
  float fineB = clamp(0.3 / max(av / 0.0677, 1e-4) - 0.2, 0.0, 1.0);
  vec3 br = base * (0.92 + 0.12 * vnoise(vec2(u, v) * 0.35));
  vec3 brD = br * (0.86 + 0.24 * hash2(vec2(floor(bu), row)));
  float joint = max(thin(gridD(c, 1.0) * 0.0677, 0.006, av), thin(gridD(bu, 1.0) * 0.203, 0.006, au));
  return mix(mix(br, uMortar, 0.06), mix(brD, uMortar, joint), fineB);
}
// Floor lines (half-height hw) at L3 and L4: the slab edge sits back in shadow behind the screen, a lit lip under
// it (C7, C8 close-ups read them as dark grey lines); the weathered coping at the parapet top.
vec3 floorBands(vec3 c, float v, float av, float hw) {
  float k = floor(v / uFF + 0.5), dk = v - k * uFF, on = step(1.5, k) * step(k, 3.5);
  c = mix(c, uCream * 0.5, inside(dk, -hw, hw, av) * on);
  c = mix(c, uCream * 0.95, thin(abs(dk + hw + 0.02), 0.02, av) * on);
  return mix(c, uCream * 0.62, inside(v, 4.0 * uFF + 0.14, 99.0, av));
}
`;

const FRAG_MAIN = /* glsl */ `
float kind = floor(vK.x + 0.5);
vec3 P = vWorld;
vec2 dq = P.xz - uDrum.xy;
float ang = atan(dq.y, dq.x);
float cu = ang * uDrum.z;
float acu = max(min(fwidth(cu), fwidth(atan(-dq.y, -dq.x) * uDrum.z)), 1e-4);   // seam-free derivative
bool curved = (kind > 5.5 && kind < 7.5) || (kind > 3.5 && kind < 4.5 && abs(vK.w - 1.0) < 0.5);
float uf = abs(n.x) > abs(n.z) ? P.z : P.x;
float u = curved ? cu : uf;
float au = curved ? acu : max(fwidth(uf), 1e-4);
float v = P.y - uY0;
float av = max(fwidth(v), 1e-4);
float fi = floor(v / uFF), fy = v - fi * uFF;
vec3 base = vColor;
float glow = 0.0;
vec3 glowC = vec3(1.0, 0.74, 0.46);
if (kind < 0.5) {
  // ---------------- plain: precast, concrete, steel, the dish
  albedo = base * (0.95 + 0.08 * vnoise(P.xz * 0.7 + P.y * 0.5));
} else if (kind < 1.5) {
  // ---------------- breeze-block screen (C7, C8 close-ups): openings ~0.36 x 0.38 m on a 0.43 m, 9-per-floor
  // module with thin ribs; two opposite corners of each opening are swept round, so the ribs read as pinwheels. The
  // blocks are ~0.1 m deep: seen obliquely their inner faces fill part of each opening. Windows behind.
  vec2 msz = vec2(0.43, uFF / 9.0), hs = vec2(0.18, 0.19);
  vec2 q = vec2(u, v) / msz;
  vec2 f = (fract(q) - 0.5) * msz;
  float aq = max(au, av);
  vec3 vd = normalize(uCamPos - P);
  vec3 tg = abs(n.x) > abs(n.z) ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
  vec2 sh = 0.1 * vec2(dot(vd, tg), vd.y) / max(dot(vd, n), 0.2);   // the back edge's shift across the opening
  vec2 g = f - sh;
  float r0 = f.x * f.y < 0.0 ? 0.13 : 0.03, r1 = g.x * g.y < 0.0 ? 0.13 : 0.03;
  vec2 d0 = abs(f) - hs + r0, d1 = abs(g) - hs + r1;
  float sdF = length(max(d0, 0.0)) + min(max(d0.x, d0.y), 0.0) - r0;
  float sdB = length(max(d1, 0.0)) + min(max(d1.x, d1.y), 0.0) - r1;
  float fine = 1.0 - smoothstep(0.05, 0.1, aq);
  // Seen obliquely the columns blur before the rows: fade each axis to its own mean so rows survive as stripes.
  float fx = 1.0 - smoothstep(0.1, 0.21, au), fyy = 1.0 - smoothstep(0.08, 0.16, av);
  vec2 avg = 2.0 * hs / msz, ovl = max(1.0 - abs(sh) / (2.0 * hs), 0.0);
  float ix = inside(abs(f.x), -1.0, hs.x, au), iy = inside(abs(f.y), -1.0, hs.y, av);
  float oF = mix(avg.x, ix, fx) * mix(avg.y, iy, fyy);
  float oB = mix(avg.x * ovl.x, ix * inside(abs(g.x), -1.0, hs.x, au), fx) * mix(avg.y * ovl.y, iy * inside(abs(g.y), -1.0, hs.y, av), fyy);
  float inF = 1.0 - smoothstep(-aq, aq, sdF);
  float open = mix(oF * 0.95, inF, fine), thru = min(mix(oB * 0.95, inF * (1.0 - smoothstep(-aq, aq, sdB)), fine), open);
  vec3 cream = base * (0.93 + 0.1 * vnoise(q * 0.37));
  float wz = inside(fy, 0.9, 3.45, av) * step(0.5, fi);
  vec3 dark = mix(uHole, uGlassLo * 0.8 + uHorizon * 0.04, 0.5 * wz);
  float wy = abs(sh.y) / (abs(sh.x) + abs(sh.y) + 1e-3);
  vec3 face = cream * mix(0.28, sh.y > 0.0 ? 0.62 : 0.3, wy);     // block sides inside the holes; sills lit, heads shaded
  albedo = cream * (1.0 - open) + face * (open - thru) + dark * thru;
  float lit = step(hash2b(vec2(floor(u / 3.1), fi) * 1.37 + 11.0), 0.42) * step(fi, 3.5);
  glow = wz * lit * thru * 0.6;
  albedo = floorBands(albedo, v, av, 0.09);
} else if (kind < 2.5) {
  // ---------------- brick with tall slit windows on floors 2-4 (vK.y spacing, 0 = none; vK.z phase; vK.w 1 = no bands)
  albedo = brickC(base * mix(0.84, 1.08, smoothstep(0.0, 17.0, v)), u, v, au, av);
  if (vK.y > 0.5) {
    // slits staggered by half a bay on alternate floors (C8)
    float s = vK.y, ph = u - vK.z + 0.5 * s * mod(fi, 2.0), px = mod(ph, s) - 0.5 * s;
    float rowOk = step(0.5, fi) * step(fi, 3.5);
    // thin() keeps sub-pixel slits as faint coverage-weighted lines, as they read in C8.
    float fineS = smoothstep(1.2, 3.0, 0.34 / au);
    float frame = thin(abs(px), 0.12, au) * inside(fy, 0.49, 3.91, av) * rowOk;
    float win = thin(abs(px), 0.07, au) * inside(fy, 0.55, 3.85, av) * rowOk;
    vec2 cell = vec2(floor(ph / s), fi);
    vec3 g = mix(glassTone(clamp((fy - 0.55) / 3.3, 0.0, 1.0), hash2(cell + 3.0)), uFrameW * 0.8, 0.5 * (1.0 - fineS));
    albedo = mix(albedo, uFrameW, frame);
    albedo = mix(albedo, g, win);
    float lit = step(hash2b(cell * 1.37 + 11.0), 0.5) * (0.55 + 0.35 * hash2(cell + 23.0));
    glow = win * lit + 0.02 * rowOk;
  }
  if (vK.w < 0.5) {                                              // brick floor lines: thin dark joints (C8)
    float k = floor(v / uFF + 0.5), on = step(1.5, k) * step(k, 3.5);
    albedo = mix(albedo, uSteel * 1.6, thin(abs(v - k * uFF), 0.05, av) * on);
    albedo = mix(albedo, uCream * 0.85, inside(v, 4.0 * uFF + 0.14, 99.0, av));
  }
} else if (kind < 3.5) {
  // ---------------- window-box bay: precast with one framed window per floor between x vK.y and vK.z (C8)
  albedo = base * (0.94 + 0.08 * vnoise(vec2(u, v) * 0.6));
  float rowOk = step(0.5, fi) * step(fi, 3.5);
  float px = u - 0.5 * (vK.y + vK.z), hw = 0.5 * (vK.z - vK.y) - 0.34;
  float win = inside(abs(px), -1.0, hw, au) * inside(fy, 0.55, 3.27, av) * rowOk;
  float frame = inside(abs(px), -1.0, hw + 0.04, au) * inside(fy, 0.51, 3.31, av) * rowOk - win;
  float mull = max(thin(abs(px), 0.035, au), max(thin(abs(fy - 1.45), 0.03, av), thin(abs(fy - 2.4), 0.03, av))) * win;
  vec2 cell = vec2(floor(vK.y), fi);
  vec3 g = glassTone(clamp((fy - 0.55) / 2.7, 0.0, 1.0), hash2(cell + 3.0));
  albedo = mix(albedo, uFrameW, clamp(frame, 0.0, 1.0));
  albedo = mix(albedo, mix(g, uFrameW, mull), win);
  glow = win * (1.0 - mull) * step(hash2b(cell * 1.37 + 5.0), 0.62) * 0.75;
  albedo = floorBands(albedo, v, av, 0.09);
} else if (kind < 4.5) {
  // ---------------- glazing: mullions every vK.y, transoms every vK.z; vK.w 0 plain, 1 drum base, 2 doors
  float st = floor(vK.w + 0.5);
  float ms = max(vK.y, 0.3), ts = max(vK.z, 0.3);
  float mul = thin(gridD(u, ms), st == 1.0 ? 0.07 : 0.045, au);
  float tr = thin(gridD(v, ts), 0.05, av);
  float fy2 = fract(v / ts);
  vec2 cell = vec2(floor(u / ms), floor(v / ts));
  vec3 g = glassTone(fy2, hash2(cell + 5.0));
  float solid = st == 1.0 ? step(hash2(cell + 41.0), 0.45) : 0.0;    // charcoal panels between the drum's windows
  g = mix(g, vec3(0.06, 0.065, 0.07), solid);
  vec3 fr = st == 1.0 ? uFrameD : st == 2.0 ? uFrameD * 1.5 : uFrameW * 0.8;
  albedo = mix(g, fr, max(mul, tr));
  float lit = st == 2.0 ? 1.0 : step(hash2b(cell * 1.37 + 11.0), 0.7);
  glow = (1.0 - max(mul, tr)) * (1.0 - solid) * lit * (0.5 + 0.3 * hash2(cell + 23.0));
} else if (kind < 5.5) {
  // ---------------- glass-block wall: 200 mm clear wavy blocks with scattered 2 x 2 colour groups (N6)
  vec2 q = vec2(u, v) / 0.2;
  vec2 cell = floor(q), f = fract(q);
  float aq = max(au, av) / 0.2;
  float fine = 1.0 - smoothstep(0.25, 0.5, aq);
  float h = hash2(floor(q / 2.0) + vec2(17.0, 3.0));
  vec3 acc = h < 0.035 ? vec3(0.75, 0.15, 0.03) : h < 0.06 ? vec3(0.78, 0.52, 0.06) : h < 0.085 ? vec3(0.06, 0.38, 0.38) : h < 0.1 ? vec3(0.5, 0.06, 0.05) : vec3(-1.0);
  float isAcc = step(0.0, acc.x);
  vec3 clear = base * (0.58 + 0.3 * hash2(cell + 9.0)) * (0.9 + 0.2 * vnoise(q * 1.3));
  vec3 cc = mix(clear, acc, isAcc);
  float mort = max(thin(min(f.x, 1.0 - f.x), 0.06, aq), thin(min(f.y, 1.0 - f.y), 0.06, aq));
  cc = mix(cc, uMortar * 0.55, mort);
  albedo = mix(base * 0.68 + vec3(0.62, 0.3, 0.1) * 0.08, cc, fine);
  shadeK *= 0.85;
  glow = 0.42;
  glowC = mix(vec3(1.0, 0.8, 0.55), acc * 1.4, isAcc * fine);
  // dark glazed door bays between the glass-block panels (C8)
  float bay = floor(u / 3.2), dg = step(hash2(vec2(bay, 41.0)), 0.4) * step(v, 3.0);
  albedo = mix(albedo, glassTone(clamp(v / 3.0, 0.0, 1.0), hash2(vec2(bay, 5.0))), dg);
  glowC = mix(glowC, vec3(1.0, 0.8, 0.55), dg);
} else if (kind < 6.5) {
  // ---------------- drum fin band: rust fins every vK.y over glass, band from vK.z to vK.w (B2, C7)
  float s = vK.y;
  float pd = gridD(u, s);
  float side = 1.0 - abs(dot(normalize(uCamPos - P), n));
  float fw = s * (0.3 + 0.45 * side);                            // fins overlap when seen obliquely
  float fin = 1.0 - smoothstep(fw - au, fw + au, pd);
  float fineF = smoothstep(1.2, 3.0, s / au);
  float cover = clamp(2.0 * fw / s, 0.0, 1.0);
  vec3 rust = base * (0.86 + 0.2 * hash2(vec2(floor(u / s + 0.5), 7.0))) * (0.9 + 0.1 * smoothstep(0.0, fw, pd));
  vec3 behind = base * 0.3 + uGlassLo * 0.3;
  float fr = 1.0 - inside(v, vK.z + 0.12, vK.w - 0.12, av);
  albedo = mix(mix(behind, base * 0.93, cover), mix(behind, rust, fin), fineF);
  albedo = mix(albedo, uSteel, fr);
  float gl = mix(1.0 - cover, 1.0 - fin, fineF);
  glow = (1.0 - fr) * (gl * 0.95 + (1.0 - gl) * 0.22);
  glowC = vec3(1.0, 0.6, 0.3);
} else if (kind < 7.5) {
  // ---------------- drum brick with dark steel joint strips every 24 degrees (B2)
  albedo = brickC(base * mix(0.9, 1.06, smoothstep(4.0, 12.0, v)), u, v, au, av);
  albedo = mix(albedo, uSteel, thin(gridD(ang + 0.05, 6.2831853 / 15.0) * uDrum.z, 0.06, au));
} else if (kind < 8.5) {
  // ---------------- roof membrane and the drum's dome
  albedo = base * (0.86 + 0.18 * fbm3(P.xz * 0.13));
  albedo *= 1.0 - 0.06 * thin(gridD(P.x, 1.83), 0.03, max(fwidth(P.x), 1e-4));
} else {
  // ---------------- connector upper floor: vision glass, cream clerestory from vK.z, dark band from vK.w (C7, C12)
  float mul = thin(gridD(u, vK.y), 0.06, au);
  float cl = inside(v, vK.z, vK.w, av), dk = inside(v, vK.w, 99.0, av);
  vec2 cell = vec2(floor(u / vK.y), 0.0);
  vec3 g = glassTone(clamp((v - uFF) / (vK.z - uFF), 0.0, 1.0), hash2(cell + 5.0));
  g = mix(g, uCream * 0.9, cl);
  albedo = mix(g, uFrameW * 0.9, mul * (1.0 - dk));
  albedo = mix(albedo, uSteel * 1.25, dk);
  albedo = mix(albedo, uCream, thin(abs(v - vK.z), 0.05, av) * (1.0 - dk));
  float lit = step(hash2b(cell * 1.37 + 3.0), 0.75);
  glow = (1.0 - mul) * (1.0 - dk) * lit * mix(0.7, 0.35, cl);
}
emissive += glowC * glow * uNight;
`;
