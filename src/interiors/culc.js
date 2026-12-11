// Clough Undergraduate Learning Commons, inside (see research/interiors/culc.md, "Build notes").
// You walk in through the south glass box at plaza level (L2): Kaldi's counter to the right, the Core Desk and the
// monumental concrete stair under the folded white lantern ahead, the tall west glass onto Tech Green on the left.
// North of the atrium the oak bleachers and a stair drop to the double-height west gallery (L1), which runs 47 m to
// the north porch doors (a second exit). The stair climbs to an L3 ring with a bridge across the void; L4 and L5 are
// seen, not walked. Outside the glass: a cheap diorama of the real surroundings (terrain, OSM buildings and paths,
// trees, today's sky) in one extra draw call, darkened at night.
// Local frame (kit): origin = the south doors at plaza level, -z north into the building, +x east. No rotation:
// local x = world x - 71.2, local z = world z - 49.6.
import * as THREE from 'three';

export const meta = {
  key: 'culc',
  name: 'Clough Commons',
  landmark: 'culc',
  doors: [
    { x: 71.2, z: 49.6, yaw: Math.PI, label: 'Enter Clough Commons' },          // main south doors (glass box, L2)
    { x: 71.0, z: -43.6, yaw: 0, label: 'Enter Clough Commons' },               // north porch vestibule (L1)
  ],
  spawn: { x: 0, y: 0, z: -3.2, yaw: 0 },
  spawns: [{ x: 0, y: 0, z: -3.2, yaw: 0 }, { x: -0.2, y: -4.45, z: -87.5, yaw: Math.PI }],   // per door (see report)
  exits: [
    { x: 0, z: -1.2, r: 1.8, door: 0, label: 'Leave Clough Commons' },
    { x: -0.2, y: -4.45, z: -89.9, r: 1.8, door: 1, label: 'Leave Clough Commons (north porch)' },
  ],
  bounds: { y0: -5, y1: 21 },
};

// ------------------------------------------------ datums (local metres)
const L1 = -4.45, L3 = 4.5, L4 = 8.7, L5 = 12.9, TOP = 16.8, SL = 0.4;   // floors (L2 = 0), atrium ceiling, slab
const XW = -4.8, XE = 24, ZG = -91.2;                                      // west glass, east wall, gallery north glass
const VX1 = 16.6, VZ0 = -33, VZ1 = -11;                                    // the void: x XW..VX1, z VZ0..VZ1
const SZ0 = -37, SZ1 = -7;                                                 // the atrium shaft: z SZ0..SZ1, x XW..XE
const BX0 = 3, BX1 = 6;                                                    // the bridges
// colours (sRGB, from the photos listed in the research notes)
const FLOOR2 = '#6A6158', FLOOR1 = '#9A9187', CONC = '#A9A59C', TREAD = '#CFCCC5', MAPLE = '#D2A866', VENEER = '#C79A63';
const OAK = '#DDB57E', STEEL = '#C4C8CB', WHITE = '#ECEEEF', PLASTER = '#E6E3DC', CARPET = '#6E7276', BLUE = '#3E5C8A';
const MULL = '#3A3F44', LOUNGE = '#4A4D52', LED = '#FFF3DD';

export function build(ctx, kit) {
  const H = Math.hypot;

  // ------------------------------------------------ small helpers
  const floor = (x0, z0, x1, z1, y, color, kind = 'stone') => {
    kit.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], color, kind);
    kit.collider.floor(x0, z0, x1, z1, y);
  };
  const ceil = (x0, z0, x1, z1, y, color, kind = 'plain') => kit.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0], color, kind);
  // quad with a given normal, wound to face it
  const quadN = (a, b, c, d, n, color, kind, uv) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * n[0] + cy * n[1] + cz * n[2] >= 0) kit.quad(a, b, c, d, n, color, kind, undefined, uv);
    else kit.quad(a, d, c, b, n, color, kind, undefined, uv && [uv[0], uv[1], uv[6], uv[7], uv[4], uv[5], uv[2], uv[3]]);
  };
  const strip = (x0, z0, x1, z1, y) => kit.light((x0 + x1) / 2, (z0 + z1) / 2, { y, w: Math.abs(x1 - x0), d: Math.abs(z1 - z0), color: LED });

  // Glass curtain wall with mullions and transoms (kit glass is the collider).
  function curtain(ax, az, bx, bz, y0, y1, o = {}) {
    kit.glass(ax, az, bx, bz, { y: y0, h: y1 - y0, solid: o.solid !== false, tint: '#C7DCE0' });
    const len = H(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, yaw = Math.atan2(dz, dx);
    const n = Math.max(1, Math.round(len / (o.pane ?? 1.5)));
    for (let i = 0; i <= n; i++) kit.box(ax + dx * len * (i / n), y0, az + dz * len * (i / n), 0.07, y1 - y0, 0.14, MULL, { yaw, ao: [1, 1], top: false, bottom: false });
    for (let y = y0 + (o.row ?? 2.4); y < y1 - 0.3; y += o.row ?? 2.4) kit.box((ax + bx) / 2, y, (az + bz) / 2, len, 0.07, 0.14, MULL, { yaw, ao: [1, 1] });
    kit.box((ax + bx) / 2, y1 - 0.12, (az + bz) / 2, len, 0.12, 0.16, MULL, { yaw, ao: [1, 1] });
  }
  // Stainless cable rail (posts, top rail, five cables), level.
  function rail(ax, az, bx, bz, y, solid = true) {
    const len = H(bx - ax, bz - az), yaw = Math.atan2(bz - az, bx - ax), mx = (ax + bx) / 2, mz = (az + bz) / 2;
    kit.box(mx, y + 1.0, mz, len, 0.05, 0.07, STEEL, { yaw, ao: [1, 1] });
    kit.box(mx, y, mz, len, 0.1, 0.12, CONC, { yaw, ao: [1, 1], bottom: false });
    for (const h of [0.26, 0.44, 0.62, 0.8]) kit.box(mx, y + h, mz, len, 0.014, 0.014, STEEL, { yaw, ao: [1, 1], top: false, bottom: false });
    const n = Math.max(1, Math.round(len / 1.5));
    for (let i = 0; i <= n; i++) kit.box(ax + (bx - ax) * (i / n), y, az + (bz - az) * (i / n), 0.05, 1.0, 0.05, STEEL, { ao: [0.9, 1], top: false, bottom: false });
    if (solid) kit.collider.box(mx, mz, len, 0.16, { y, h: 1.15, yaw, walk: false });
  }
  // Solid parapet of horizontal maple slats with a thin steel cap (the void's long edges; cm01, am_culc_atrium_space).
  function parapet(ax, az, bx, bz, y, solid = true) {
    const len = H(bx - ax, bz - az), yaw = Math.atan2(bz - az, bx - ax), mx = (ax + bx) / 2, mz = (az + bz) / 2;
    kit.box(mx, y, mz, len, 1.1, 0.12, MAPLE, { yaw, kind: 'wood', ao: [0.85, 1], bottom: false });
    kit.box(mx, y + 1.1, mz, len, 0.04, 0.14, STEEL, { yaw, ao: [1, 1] });
    if (solid) kit.collider.box(mx, mz, len, 0.16, { y, h: 1.15, yaw, walk: false });
  }
  // Sloped rail along a flight (visual).
  function slopeRail(ax, ay, az, bx, by, bz) {
    const lh = H(bx - ax, bz - az), dy = by - ay, L = H(lh, dy), yaw = Math.atan2(bz - az, bx - ax), ang = Math.atan2(dy, lh);
    const mx = (ax + bx) / 2, my = (ay + by) / 2, mz = (az + bz) / 2;
    kit.add(new THREE.BoxGeometry(L, 0.05, 0.07).rotateZ(ang), STEEL, { x: mx, y: my + 1.0, z: mz, yaw, ao: [1, 1] });
    for (const h of [0.35, 0.65]) kit.add(new THREE.BoxGeometry(L, 0.014, 0.014).rotateZ(ang), STEEL, { x: mx, y: my + h, z: mz, yaw, ao: [1, 1] });
    const n = Math.max(1, Math.round(lh / 1.5));
    for (let i = 0; i <= n; i++) kit.box(ax + (bx - ax) * (i / n), ay + dy * (i / n), az + (bz - az) * (i / n), 0.05, 1.0, 0.05, STEEL, { ao: [0.9, 1], top: false, bottom: false });
  }
  // A floating flight (steps on an inclined board-formed soffit, cable rails both sides), visual only.
  function flight(x0, z, y0, dir, n, rise, run, w) {
    for (let i = 0; i < n; i++) kit.box(x0 + dir * run * (i + 0.5), y0 + rise * i, z, run, rise, w, TREAD, { ao: [0.85, 1], bottom: false });
    const ang = Math.atan2(rise, run), L = H(run * n, rise * n);
    kit.add(new THREE.BoxGeometry(L, 0.32, w - 0.02).rotateZ(ang), CONC, { x: x0 + (dir * run * n) / 2, y: y0 + (rise * n) / 2 - 0.17 / Math.cos(ang), z, yaw: dir > 0 ? 0 : Math.PI, ao: [0.8, 1] });
    for (const s of [-1, 1]) slopeRail(x0, y0, z + (s * w) / 2, x0 + dir * run * n, y0 + rise * n, z + (s * w) / 2);
    kit.box(x0 + (dir * run * n) / 2, y0 + (rise * n) / 2 - 0.4, z + w / 2 + 0.01, run * n * 0.96, 0.05, 0.02, LED, { kind: 'light', ao: [1, 1], top: false, bottom: false });
  }
  function lounge(x, z, yaw, color = LOUNGE) {
    const ps = Math.sin(yaw), pc = Math.cos(yaw), P = (px, pz) => [x + px * pc - pz * ps, z + px * ps + pz * pc];
    kit.box(x, 0, z, 0.82, 0.42, 0.8, color, { yaw, ao: [0.75, 1] });
    let [px, pz] = P(0, 0.32); kit.box(px, 0, pz, 0.82, 0.82, 0.18, color, { yaw, ao: [0.75, 1] });
    for (const s of [-1, 1]) { [px, pz] = P(s * 0.37, 0); kit.box(px, 0, pz, 0.1, 0.6, 0.78, color, { yaw, ao: [0.75, 1] }); }
  }
  function loungeY(x, y, z, yaw, color = LOUNGE) {
    const ps = Math.sin(yaw), pc = Math.cos(yaw), P = (px, pz) => [x + px * pc - pz * ps, z + px * ps + pz * pc];
    kit.box(x, y, z, 0.82, 0.42, 0.8, color, { yaw, ao: [0.75, 1], bottom: false });
    let [px, pz] = P(0, 0.32); kit.box(px, y, pz, 0.82, 0.82, 0.18, color, { yaw, ao: [0.75, 1], bottom: false });
    for (const s of [-1, 1]) { [px, pz] = P(s * 0.37, 0); kit.box(px, y, pz, 0.1, 0.6, 0.78, color, { yaw, ao: [0.75, 1], bottom: false }); }
    kit.collider.box(x, z, 0.85, 0.85, { y, h: 0.45, yaw });
  }
  function studyTable(x, z, y = 0, yaw = 0, chair = '#2B2D30') {
    kit.table(x, z, { y, w: 1.8, d: 0.9, yaw, top: '#EDEDEA', legs: '#3A3D40' });
    const ps = Math.sin(yaw), pc = Math.cos(yaw);
    for (const s of [-1, 1]) for (const t of [-0.45, 0.45]) {
      const lx = t, lz = s * 0.72;
      kit.chair(x + lx * pc - lz * ps, z + lx * ps + lz * pc, { y, yaw: yaw + (s > 0 ? 0 : Math.PI), color: chair });
    }
  }
  function roundTable(x, z, y = 0) {
    kit.cyl(x, y + 0.71, z, 0.4, 0.04, '#F0EFEC', { sides: 14, ao: [1, 1] });
    kit.cyl(x, y, z, 0.05, 0.71, '#2B2D30', { sides: 6 });
    kit.cyl(x, y, z, 0.25, 0.03, '#2B2D30', { sides: 8 });
    kit.collider.circle(x, z, 0.42, { y, h: 0.75 });
  }

  // ================================================= floors
  floor(XW, -44, XE, -6.4, 0, FLOOR2);                 // L2 commons and atrium floor (dark polished concrete)
  floor(-7.6, -6.4, XE, -1, 0, FLOOR2);                // entry box and Kaldi's
  floor(-7.6, -1, 7.5, 0, 0, FLOOR2);                  // inside the doors
  floor(-10.2, -26, XW, -16.2, 0, FLOOR2);             // bay C
  floor(XW, ZG, 9, -44, L1, FLOOR1);                   // L1 west gallery
  kit.box(0, 0.002, -2.6, 9, 0.01, 3, '#3A3B3D', { kind: 'carpet', ao: [1, 1], bottom: false });   // entrance mat

  // ================================================= slabs (L3 floor plates, walkable on top; ceilings under)
  const slabO = (under, kind = 'carpet') => ({ y: L3, t: SL, color: CARPET, kind, under, underKind: under === MAPLE ? 'wood' : 'plain' });
  kit.slab(XW, -11, XE, 0, slabO(MAPLE));              // over the commons strip and the cafe; L3 south strip on top
  kit.slab(-7.6, -6.4, XW, 0, slabO(MAPLE));           // over the entry box's west jog (nothing past the glass)
  kit.slab(XW, -44, XE, VZ0, slabO(MAPLE));            // over the north commons; L3 north strip on top
  kit.slab(VX1, VZ0, XE, VZ1, slabO(MAPLE));           // L3 stair landing (east)
  kit.slab(XW, ZG, 9, -44, { y: L3, t: SL, color: CONC, under: '#9C988F' });   // gallery ceiling: exposed concrete
  kit.slab(3.5, ZG, 9, -44, { y: 0, t: 0.45, color: FLOOR2, kind: 'stone', under: PLASTER });   // the mezzanine (L2)
  kit.wall(3.5, -44.1, 9.15, -44.1, { y: L1, h: -L1 - 0.01, t: 0.2, color: VENEER, kind: 'wood' });   // gallery south end, east of the stair (walls under a floor stop 1 cm short of its top)
  // L4 / L5 rings and the bridges (seen from below, never reached: the stair is gated at L3)
  for (const y of [L4, L5]) {
    kit.slab(XW, SZ0, XE, VZ0, { y, t: SL, color: CARPET, kind: 'carpet', under: MAPLE, underKind: 'wood' });
    kit.slab(XW, VZ1, XE, SZ1, { y, t: SL, color: CARPET, kind: 'carpet', under: MAPLE, underKind: 'wood' });
    kit.slab(VX1, VZ0, XE, VZ1, { y, t: SL, color: CARPET, kind: 'carpet', under: MAPLE, underKind: 'wood' });
  }
  for (const y of [L3, L4, L5]) {
    kit.slab(BX0, VZ0, BX1, VZ1, { y, t: 0.6, color: CONC, kind: 'stone', under: CONC });
    for (const x of [BX0 - 0.01, BX1 + 0.01]) kit.box(x, y - 0.6, (VZ0 + VZ1) / 2, 0.02, 0.09, VZ1 - VZ0, BLUE, { ao: [1, 1], top: false, bottom: false });
  }
  // slab edge fascias with the blue stripe along the void
  for (const y of [L3, L4, L5]) {
    for (const [x0, x1, z] of [[XW, BX0, VZ0], [BX1, VX1, VZ0], [XW, BX0, VZ1], [BX1, VX1, VZ1]]) kit.box((x0 + x1) / 2, y - SL - 0.07, z, x1 - x0, 0.07, 0.04, BLUE, { ao: [1, 1], top: false, bottom: false });
    kit.box(VX1, y - SL - 0.07, (VZ0 + VZ1) / 2, 0.04, 0.07, VZ1 - VZ0, BLUE, { ao: [1, 1], top: false, bottom: false });
  }

  // ================================================= the shell
  // West glass onto Tech Green: the gallery (with exterior louvre blades), the north commons, the atrium and bay C.
  curtain(XW, ZG, XW, -44, L1, L3 - SL, { row: 2.2 });
  for (let y = L1 + 3.1; y < L3 - 0.6; y += 0.62) kit.box(XW - 0.55, y, (ZG - 44) / 2, 0.5, 0.04, 44 - -ZG, '#E9ECEE', { ao: [1, 1] });
  curtain(XW, -44, XW, SZ0, 0, L3 - SL);
  // Either side of bay C the brick bar (landmark: underside local 2.05, parapet 12.05) closes the atrium's west side:
  // gallery glass under it, its inner wall with the landmark's two ribbon windows, clerestory glass above it.
  for (const [z0, z1] of [[SZ0, -26], [-16.2, SZ1]]) {
    const len = Math.abs(z1 - z0), ribbons = [[4.35, 6.1], [8.5, 9.85]];
    curtain(XW, z0, XW, z1, 0, 2.05, { row: 2.1 });
    // two storeys, a ribbon each: kit.wall takes openings side by side, not one over the other
    [[2.05, 7.3], [7.3, 12.05]].forEach(([y0, y1], i) => kit.wall(XW - 0.15, z0, XW - 0.15, z1, { y: y0, h: y1 - y0, t: 0.3, color: PLASTER, ao: [0.9, 0.9],
      open: [{ at: len / 2, w: len - 0.6, y: ribbons[i][0] - y0, h: ribbons[i][1] - ribbons[i][0] }] }));
    for (const [a, b] of ribbons) curtain(XW, z0 + 0.3, XW, z1 - 0.3, a, b, { row: 9 });
    curtain(XW, z0, XW, z1, 12.05, TOP + 0.8, { row: 2.1, solid: false });
  }
  curtain(XW, -26, XW, -16.2, 13, TOP + 0.8, { row: 2.1, solid: false });
  curtain(XW, SZ1, XW, -6.4, 0, L3 - SL);
  // bay C: a glass box projecting west toward the green, floor at L2, 13 m tall
  curtain(-10.2, -26, -10.2, -16.2, 0, 13, { row: 2.15 });
  curtain(-10.2, -26, XW, -26, 0, 13, { row: 2.15 });
  curtain(-10.2, -16.2, XW, -16.2, 0, 13, { row: 2.15 });
  ceil(-10.2, -26, XW, -16.2, 13, WHITE);
  kit.ceiling(-10.2, -26, XW, -16.2, 13);
  // the entry box (south): west glass, the jog, the five pairs of doors
  curtain(-7.6, -6.4, -7.6, 0, 0, L3 - SL);
  curtain(-7.6, -6.4, XW, -6.4, 0, L3 - SL);
  curtain(-7.6, 0, 7.5, 0, 0, L3 - SL, { pane: 1.31, row: 2.45 });
  for (let i = 0; i < 5; i++) {
    const cx = -6.6 + 2.62 * (i + 0.5);
    for (const s of [-1, 1]) kit.box(cx + s * 0.62, 1.0, -0.12, 0.7, 0.04, 0.04, STEEL, { ao: [1, 1] });   // push bars
  }
  kit.wall(7.5, -1, 7.5, 0, { y: 0, h: L3 - 0.01, t: 0.3, color: '#A9B1B8' });
  // Kaldi's storefront (south) and the north porch glass with its vestibule doors
  curtain(7.5, -1, XE, -1, 0, L3 - SL, { pane: 1.8, row: 3.0 });
  curtain(XW, ZG, 9, ZG, L1, L3 - SL, { pane: 1.52, row: 3.0 });
  for (const s of [-1, 1]) kit.box(-0.2 + s * 0.6, L1 + 1.0, ZG + 0.12, 0.7, 0.04, 0.04, STEEL, { ao: [1, 1] });
  kit.box(-0.2, L1 + 2.4, ZG + 0.1, 3.2, 0.12, 0.12, MULL, { ao: [1, 1] });
  // east side of the gallery: wood veneer under the mezzanine (auditorium doors), plaster above
  kit.wall(9.15, ZG, 9.15, -44, { y: L1, h: -L1 - 0.45, t: 0.3, color: VENEER, kind: 'wood' });
  kit.wall(9.15, ZG, 9.15, SZ0 - 0.3, { y: -0.45, h: L3 + 0.44, t: 0.3, color: PLASTER });
  // north wall of the L2 east rooms; the atrium shaft walls (maple slats above L3)
  kit.wall(9, SZ0 - 0.15, XE, SZ0 - 0.15, { y: 0, h: L3 - 0.01, t: 0.3, color: VENEER, kind: 'wood' });
  kit.wall(XW, SZ0 - 0.15, XE, SZ0 - 0.15, { y: L3, h: TOP + 0.8 - L3, t: 0.3, color: MAPLE, kind: 'wood' });
  kit.wall(XW, SZ1 + 0.15, XE, SZ1 + 0.15, { y: L3, h: TOP + 0.8 - L3, t: 0.3, color: MAPLE, kind: 'wood' });
  kit.wall(XE + 0.15, SZ0, XE + 0.15, SZ1, { y: L3, h: TOP + 0.8 - L3, t: 0.3, color: MAPLE, kind: 'wood' });
  kit.wall(XE + 0.15, -44, XE + 0.15, -1, { y: 0, h: L3, t: 0.3, color: PLASTER });

  // ================================================= the atrium: lantern, folded ceiling, columns
  const LX0 = 0, LX1 = 14.4, LZ0 = -28, LZ1 = -16, LT = TOP + 3.7;
  for (let i = 0; i < 6; i++) {
    const a = XW + i * 4.8, b = a + 4.8, m = a + 2.4, inLantern = a >= LX0 - 0.01 && b <= LX1 + 0.01;
    for (const [z0, z1] of inLantern ? [[SZ0, LZ0], [LZ1, SZ1]] : [[SZ0, SZ1]]) {
      quadN([a, TOP, z0], [m, TOP + 0.7, z0], [m, TOP + 0.7, z1], [a, TOP, z1], [0.7 / 2.5, -2.4 / 2.5, 0], WHITE, 'plain');
      quadN([m, TOP + 0.7, z0], [b, TOP, z0], [b, TOP, z1], [m, TOP + 0.7, z1], [-0.7 / 2.5, -2.4 / 2.5, 0], WHITE, 'plain');
    }
  }
  quadN([LX0, TOP, LZ0], [LX1, TOP, LZ0], [LX1, LT, LZ0], [LX0, LT, LZ0], [0, 0, 1], WHITE, 'plain');
  quadN([LX0, TOP, LZ1], [LX1, TOP, LZ1], [LX1, LT, LZ1], [LX0, LT, LZ1], [0, 0, -1], WHITE, 'plain');
  quadN([LX0, TOP, LZ0], [LX0, TOP, LZ1], [LX0, LT, LZ1], [LX0, LT, LZ0], [1, 0, 0], WHITE, 'plain');
  quadN([LX1, TOP, LZ0], [LX1, TOP, LZ1], [LX1, LT, LZ1], [LX1, LT, LZ0], [-1, 0, 0], WHITE, 'plain');
  quadN([LX0, LT, LZ0], [LX1, LT, LZ0], [LX1, LT, LZ1], [LX0, LT, LZ1], [0, -1, 0], '#DADDE0', 'window', [0, 0, 8, 0, 8, 6, 0, 6]);
  kit.ceiling(XW, SZ0, XE, SZ1, TOP);
  // round board-formed concrete columns (about 1 m) at the void edges and along the west glass
  for (const [x, z] of [[-0.5, VZ0], [9.5, VZ0], [-0.5, VZ1], [9.5, VZ1], [VX1, VZ0], [VX1, VZ1], [-3.6, -29.9]]) kit.column(x, z, { h: TOP, r: 0.5, color: CONC });
  for (const z of [-83.9, -74.9, -65.9, -56.9, -47.9]) kit.column(-3.6, z, { y: L1, h: L3 - SL - L1, r: 0.5, color: CONC });
  kit.column(-3.6, -38.9, { h: L3 - SL, r: 0.5, color: CONC });
  kit.sign('2', -0.5, 2.7, VZ1 + 0.53, { yaw: Math.PI, w: 0.55, h: 0.7, bg: CONC, fg: '#F4F4F2' });
  kit.sign('3', -0.5, L3 + 2.4, VZ0 - 0.53, { yaw: 0, w: 0.55, h: 0.7, bg: CONC, fg: '#F4F4F2' });
  kit.sign('4', 9.5, L4 + 2.4, VZ1 + 0.53, { yaw: Math.PI, w: 0.55, h: 0.7, bg: CONC, fg: '#F4F4F2' });

  // ================================================= the monumental stair
  // L2 -> L3, walkable: a wide flight east, a landing, a second flight east onto the L3 landing (solid concrete mass).
  const SZ = -26.5, W = 3;
  kit.stairs(7, SZ, { y: 0, w: W, n: 12, rise: 0.1875, run: 0.3, yaw: Math.PI / 2, color: TREAD });
  kit.box(13.6, 0, SZ, 6, 2.25, W, CONC, { solid: true, ao: [0.8, 1] });
  kit.stairs(13, SZ, { y: 2.25, w: W, n: 12, rise: 0.1875, run: 0.3, yaw: Math.PI / 2, color: TREAD });
  for (const s of [-1, 1]) {
    const z = SZ + s * (W / 2 + 0.03);
    slopeRail(7, 0, z, 10.6, 2.25, z);
    rail(10.6, z, 13, z, 2.25, false);
    slopeRail(13, 2.25, z, VX1, L3, z);
    kit.collider.box(11.8, z + s * 0.05, 9.6, 0.1, { y: 0, h: 6, walk: false });
    kit.box(11.8, 2.25 - 0.45, z + s * 0.02, 3.6, 0.04, 0.02, LED, { kind: 'light', ao: [1, 1], top: false, bottom: false });
  }
  // L3 -> L4 -> L5, seen only: scissor flights back west to the bridges
  flight(VX1, -30.5, L3, -1, 12, 0.175, 0.3, W);
  kit.box(11.3, L3 + 2.1 - 0.3, -30.5, 3.4, 0.3, W, CONC, { bottom: true });
  flight(9.6, -30.5, L3 + 2.1, -1, 12, 0.175, 0.3, W);
  flight(VX1, SZ, L4, -1, 12, 0.175, 0.3, W);
  kit.box(11.3, L4 + 2.1 - 0.3, SZ, 3.4, 0.3, W, CONC, { bottom: true });
  flight(9.6, SZ, L4 + 2.1, -1, 12, 0.175, 0.3, W);
  kit.ceiling(BX0, VZ0, BX1, VZ1, L4 - 0.6);           // under the L4 bridge
  // Camera ceilings under the upper flights, for someone on L2 or the stair: kept below L3 feet + 1 so they never
  // apply on L3 (ceilingAt ignores a ceiling under feet + 1).
  kit.ceiling(13, -32.2, VX1, -28.8, L3 - 0.5);
  kit.ceiling(6, -32.2, 13, -28.8, L3 + 0.9);
  // From L3 the camera pulls in against the flights instead: stepped colliders under the treads (unreachable: the
  // L3 rails at VX1, VZ0 and BX1 fence them off, and on L2 their bottom is above head height).
  for (const [x0, x1, y0, y1] of [[15.4, VX1, L3 - 0.4, L3 + 0.7], [14.2, 15.4, L3 - 0.4, L3 + 1.4], [13, 14.2, L3 - 0.4, L3 + 2.1],
    [9.6, 13, L3 + 1.7, L3 + 2.2], [6, 9.6, L3 + 1.7, L4]]) kit.collider.box((x0 + x1) / 2, -30.5, x1 - x0, W + 0.2, { y: y0, h: y1 - y0, walk: false });
  // the gate at the foot of the upper flights
  kit.sign('LEVELS 4 - 5 CLOSED', VX1 + 0.1, L3 + 0.75, -30.5, { yaw: Math.PI / 2, w: 1.5, h: 0.28, bg: '#2B2D30', fg: '#F4F4F2' });

  // ================================================= railings at the void (L3 walkable; L4 / L5 seen)
  // maple-slat parapets on the ring edges, stainless cable rails on the bridges and as the gate across the upper flight
  for (const [y, solid] of [[L3, true], [L4, false], [L5, false]]) {
    parapet(XW, VZ0, BX0, VZ0, y, solid); parapet(BX1, VZ0, VX1, VZ0, y, solid);
    parapet(XW, VZ1, BX0, VZ1, y, solid); parapet(BX1, VZ1, VX1, VZ1, y, solid);
    if (y === L3) { parapet(VX1, VZ0, VX1, -32.1, y); rail(VX1, -32.1, VX1, -28.9, y); parapet(VX1, -28.9, VX1, -28, y); parapet(VX1, -25, VX1, VZ1, y); }
    else { parapet(VX1, VZ0, VX1, -32.1, y, solid); parapet(VX1, -28.9, VX1, -28.1, y, solid); parapet(VX1, -24.9, VX1, VZ1, y, solid); }
    rail(BX0, VZ0, BX0, VZ1, y, solid); rail(BX1, VZ0, BX1, VZ1, y, solid);
  }

  // ================================================= L3 ring: room fronts, lights, a few seats
  for (const x of [0.5, 7.5, 13.5, 20.5]) {
    kit.box(x, L3, SZ0 + 0.02, 1.0, 2.3, 0.08, '#6B4A2E', { kind: 'wood', ao: [0.85, 1], bottom: false });
    kit.box(x - 2.4, L3 + 0.9, SZ0 + 0.02, 2.6, 1.6, 0.06, '#2F3A40', { ao: [1, 1] });
    kit.box(x, L3, SZ1 - 0.02, 1.0, 2.3, 0.08, '#6B4A2E', { kind: 'wood', ao: [0.85, 1], bottom: false });
  }
  [['321', 0.5], ['325', 7.5], ['331', 13.5], ['337', 20.5]].forEach(([t, x]) => kit.sign(t, x + 0.8, L3 + 1.6, SZ0 + 0.08, { yaw: Math.PI, w: 0.34, h: 0.2, bg: '#2B2D30', fg: '#F4F4F2' }));
  for (const y of [L3, L4, L5]) {
    const yy = y + (y === L5 ? TOP - L5 : L4 - L3) - SL - 0.02;
    for (let x = -3; x < 23; x += 4.4) { strip(x, -35.1, x + 3, -34.9, y === L5 ? L5 + 3.4 : yy); strip(x, -9.1, x + 3, -8.9, y === L5 ? L5 + 3.4 : yy); }
  }
  for (const x of [-2.2, 1.0, 9.5, 12.5]) loungeY(x, L3, -34.6, 0);
  for (const x of [-1.5, 11]) { kit.table(x, -9, { y: L3, w: 1.6, d: 0.8, top: '#EDEDEA' }); kit.chair(x - 0.4, -9.6, { y: L3, color: '#2B2D30' }); kit.chair(x + 0.4, -9.6, { y: L3, color: '#2B2D30' }); }
  // elevators on the east wall (L2 and L3)
  for (const y of [0, L3]) for (const z of [-22.5, -19.5]) kit.box(XE - 0.03, y, z, 0.06, 2.2, 1.2, '#B8BCBF', { ao: [0.9, 1], bottom: false });
  kit.sign('ELEVATORS', XE - 0.07, 2.75, -21, { yaw: -Math.PI / 2, w: 1.4, h: 0.28, bg: '#2B2D30', fg: '#F4F4F2' });
  kit.box(XE - 0.03, 0, -14.5, 0.06, 2.2, 1.0, '#6B4A2E', { kind: 'wood', ao: [0.9, 1], bottom: false });
  kit.sign('RESTROOMS', XE - 0.07, 2.55, -14.5, { yaw: -Math.PI / 2, w: 1.3, h: 0.26, bg: '#2B2D30', fg: '#F4F4F2' });

  // ================================================= L2: Core Desk at the foot of the stair
  kit.box(9, 0, -21.6, 5, 1.05, 1.0, VENEER, { kind: 'wood', solid: true, walk: false, ao: [0.7, 1] });
  kit.box(9, 1.05, -21.6, 5.1, 0.05, 1.1, '#F0EFEC', { ao: [1, 1] });
  kit.box(9, 0, -19.5, 4.6, 2.9, 0.3, VENEER, { kind: 'wood', solid: true, walk: false, ao: [0.8, 1] });
  kit.sign('ASK US', 7.85, 1.95, -19.67, { yaw: 0, w: 1.05, h: 0.6, bg: '#1E3A5F', fg: '#F4F4F2', glow: true });
  kit.sign('OPEN 24 HOURS', 10.15, 1.95, -19.67, { yaw: 0, w: 1.05, h: 0.6, bg: '#1E3A5F', fg: '#F4F4F2', glow: true });
  kit.chair(8, -20.7, { yaw: Math.PI, color: '#2B2D30' }); kit.chair(10, -20.7, { yaw: Math.PI, color: '#2B2D30' });

  // ================================================= L2: Kaldi's Coffee (east of the entry)
  kit.box(19, 0, -6.4, 1.0, 1.05, 7, VENEER, { kind: 'wood', solid: true, walk: false, ao: [0.7, 1] });
  kit.box(19, 1.05, -6.4, 1.1, 0.05, 7.1, '#F0EFEC', { ao: [1, 1] });
  kit.box(19, 1.1, -9.2, 0.9, 0.5, 1.3, '#DDE6E8', { ao: [0.9, 1] });                     // pastry case
  kit.box(23.55, 0, -6.4, 0.8, 0.95, 8, '#5A4632', { kind: 'wood', solid: true, walk: false, ao: [0.7, 1] });
  for (const z of [-8.2, -6.2, -4.4]) kit.box(23.55, 0.95, z, 0.6, 0.5, 0.7, '#B8BCBF', { ao: [0.8, 1] });
  kit.sign("KALDI'S COFFEE", XE - 0.04, 3.55, -6.4, { yaw: -Math.PI / 2, w: 3.4, h: 0.45, bg: '#2B2D30', fg: '#EAD9A0' });
  kit.sign('COFFEE  ESPRESSO  TEA', XE - 0.04, 2.55, -8.0, { yaw: -Math.PI / 2, w: 2.5, h: 0.75, bg: '#1C1C1C', fg: '#F4F4F2' });
  kit.sign('PASTRIES  SANDWICHES', XE - 0.04, 2.55, -4.8, { yaw: -Math.PI / 2, w: 2.5, h: 0.75, bg: '#1C1C1C', fg: '#F4F4F2' });
  for (const z of [-9, -6.4, -3.8]) { kit.cyl(19, 2.75, z, 0.22, 0.28, '#2B2D30', { sides: 10, r2: 0.06 }); kit.light(19, z, { y: 2.74, w: 0.3, d: 0.3 }); }
  for (const [x, z] of [[10, -8.5], [12.6, -8.5], [15.2, -8.5], [10, -4.5], [12.6, -4.5], [15.2, -4.5]]) {
    roundTable(x, z);
    kit.chair(x - 0.62, z, { yaw: Math.PI / 2, color: '#2E4A6B' }); kit.chair(x + 0.62, z, { yaw: -Math.PI / 2, color: '#2E4A6B' });
  }

  // ================================================= L2: study tables and lounges
  for (const [x, z] of [[-2.4, -30.5], [0.9, -30.5], [-2.4, -13.5], [0.9, -13.5], [-2.4, -41], [1.4, -41], [5.6, -41]]) studyTable(x, z);
  for (const [x, z] of [[-8.6, -23.4], [-8.6, -19.2]]) studyTable(x, z, 0, Math.PI / 2);   // in the glass bay
  for (const [x, z, yaw] of [[18.5, -31.5, Math.PI], [20, -31.5, Math.PI], [21.5, -31.5, Math.PI], [19.2, -15, 0], [20.8, -15, 0], [-2.8, -21.5, Math.PI / 2], [-2.8, -18.8, Math.PI / 2]]) lounge(x, z, yaw);
  for (const [x, z] of [[20, -33.5], [20, -12.8]]) kit.box(x, 0, z, 1.2, 0.38, 0.6, '#3A3D40', { ao: [0.8, 1], solid: true });

  // ================================================= L1 gallery: bleachers, stair, mezzanine, lounges
  // oak bleacher terraces rising south along the west glass (b08, c07), a concrete stair beside them
  for (let i = 0; i < 10; i++) {
    const z = -62 + 1.8 * (i + 0.5), top = L1 + 0.445 * (i + 1);
    kit.box(-1.8, L1, z, 6, top - L1, 1.8, i % 2 ? OAK : '#D6AC72', { kind: 'wood', solid: true, ao: [0.72, 1] });
  }
  kit.stairs(2.35, -62, { y: L1, w: 2.3, n: 20, rise: -L1 / 20, run: 0.9, yaw: Math.PI, color: '#B8B4AC' });
  slopeRail(3.48, L1, -62, 3.48, 0, -44);
  slopeRail(1.25, L1, -62, 1.25, 0, -44);
  kit.collider.box(3.52, -53, 0.08, 18, { y: L1, h: 5.6, walk: false });
  // mezzanine edge: glass and cable rail (b04)
  kit.railing(3.5, ZG + 0.3, 3.5, -44, { y: 0, glass: true, color: STEEL, post: 1.6 });
  // exposed beams, ducts and linear lights over the gallery (b04)
  for (let z = ZG + 4.5; z < -44; z += 4.5) kit.box(2.1, L3 - SL - 0.7, z, 13.8, 0.7, 0.45, CONC, { ao: [0.9, 1], bottom: true });
  for (const x of [-1.2, 1.6]) kit.add(new THREE.CylinderGeometry(0.28, 0.28, 47, 8, 1, true).rotateX(Math.PI / 2), '#BFC3C6', { x, y: L3 - SL - 1.1, z: (ZG - 44) / 2, ao: [0.9, 1] });
  for (let z = ZG + 2.2; z < -45; z += 4.5) strip(-4, z - 0.05, 3.2, z + 0.05, L3 - SL - 0.85);
  for (let z = ZG + 2.2; z < -45; z += 4.5) strip(4.2, z - 0.05, 8.6, z + 0.05, -0.47);   // under the mezzanine
  for (let z = -42.5; z < -38; z += 3) strip(-4, z - 0.05, 8.6, z + 0.05, L3 - SL - 0.02);
  for (let z = -10; z < -1; z += 3) strip(-7, z - 0.05, 23, z + 0.05, L3 - SL - 0.02);
  for (let z = VZ0 + 2; z < VZ1; z += 3) strip(VX1 + 1, z - 0.05, XE - 1, z + 0.05, L3 - SL - 0.02);
  for (let x = XW + 1.2; x < 8.6; x += 3) strip(x - 0.05, ZG + 1, x + 0.05, -45, -0.47);
  // auditorium doors on the veneer wall (L1)
  for (const [z, n] of [[-80, '144'], [-66, '152']]) {
    kit.box(8.98, L1, z, 0.06, 2.3, 2.0, '#8A5F38', { kind: 'wood', ao: [0.85, 1], bottom: false });
    kit.sign(`AUDITORIUM ${n}`, 8.93, L1 + 2.75, z, { yaw: -Math.PI / 2, w: 1.6, h: 0.28, bg: '#2B2D30', fg: '#F4F4F2' });
  }
  // lounges along the glass and on the mezzanine, a few study tables
  for (const z of [-88, -86.8, -79, -77.8, -71, -69.8]) loungeY(-2.2, L1, z, -Math.PI / 2, z === -79 ? '#8E3B3B' : LOUNGE);
  for (const z of [-87.4, -78.4, -70.4]) { kit.box(-0.9, L1, z, 0.7, 0.4, 0.7, '#3A3D40', { ao: [0.85, 1], solid: true }); }
  for (const z of [-84, -76, -68]) studyTable(1.5, z, L1, Math.PI / 2);
  for (const z of [-88, -82, -76, -70, -64, -58, -52]) { loungeY(4.6, 0, z, -Math.PI / 2); loungeY(4.6, 0, z + 1.1, -Math.PI / 2); }
  kit.sign('EXIT', -0.2, L1 + 3.0, ZG + 0.14, { yaw: Math.PI, w: 0.8, h: 0.28, bg: '#1E6B3A', fg: '#FFFFFF', glow: true });
  kit.sign('EXIT', 0, 3.0, -0.14, { yaw: 0, w: 0.8, h: 0.28, bg: '#1E6B3A', fg: '#FFFFFF', glow: true });

  const group = diorama(ctx, kit);
  return { group };
}

// ------------------------------------------------ outside the glass: terrain, OSM buildings and paths, trees, sky
function diorama(ctx, kit) {
  const P = [], N = [], C = [], K = [];
  const col = new THREE.Color();
  const d0 = meta.doors[0], doorY = ctx.heightAt(d0.x, d0.z);
  const w = new THREE.Vector3(), l = new THREE.Vector3();
  const gy = (x, z) => { kit.toWorld(x, 0, z, w); return ctx.heightAt(w.x, w.z) - doorY; };
  const loc = (X, Z) => { kit.toLocal(X, 0, Z, l); return [l.x, l.z]; };
  const inside = (x, z) => x > XW - 0.01 && x < 46 && z > ZG - 0.01 && z < 0.01;
  function tri(a, b, c, color, k, cb, cc) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    const cs = [color, cb || color, cc || color];
    [a, b, c].forEach((p, i) => { P.push(p[0], p[1], p[2]); N.push(nx, ny, nz); col.set(cs[i]); C.push(col.r, col.g, col.b); K.push(k); });
  }
  const quad = (a, b, c, d, color, k) => { tri(a, b, c, color, k); tri(a, c, d, color, k); };

  // terrain: 8 m grid aligned to the west glass and the south doors; nothing inside the building
  const S = 8, xs = [], zs = [];
  for (let x = XW - S * 37; x <= 150; x += S) xs.push(x);
  for (let z = -264; z <= 152; z += S) zs.push(z);
  const hy = zs.map((z) => xs.map((x) => { const y = gy(x, z); return x > XW + 0.01 && x < 46 && z > ZG && z < -0.01 ? Math.min(y, L1 - 0.3) : y; }));
  const lawn = ['#6E9A44', '#729E47', '#6A9440'];
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    const x0 = xs[i], x1 = xs[i + 1], z0 = zs[j], z1 = zs[j + 1];
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    if (inside(mx, mz)) {                                 // where the building stands in the ground: the earth's cut edge, seen from in here, and the foundation, seen from bay C
      const lo = L1 - 1, at = (a, b) => hy[b][a];
      for (const [p, q, nx, nz] of [[[i, j], [i, j + 1], mx - S, mz], [[i + 1, j + 1], [i + 1, j], mx + S, mz], [[i + 1, j], [i, j], mx, mz - S], [[i, j + 1], [i + 1, j + 1], mx, mz + S]]) {
        if (inside(nx, nz)) continue;
        const A = (y) => [xs[p[0]], y, zs[p[1]]], B = (y) => [xs[q[0]], y, zs[q[1]]];
        quad(A(at(...p)), B(at(...q)), B(lo), A(lo), '#9C988F', 0);
        if (mz > -44) quad(B(0), A(0), A(lo), B(lo), '#9C988F', 0);
      }
      continue;
    }
    const c = lawn[(i * 7 + j * 3) % 3];
    quad([x0, hy[j + 1][i], z1], [x1, hy[j + 1][i + 1], z1], [x1, hy[j][i + 1], z0], [x0, hy[j][i], z0], c, 0);
  }
  quad([7.5, 0, 0.05], [46, 0, 0.05], [46, 0, -1], [7.5, 0, -1], '#C2BFB6', 0);   // the strip in front of Kaldi's storefront, 1 m behind the doors' line
  // the plaza in front of the south doors and the porch paving at the north end
  for (const [x0, z0, x1, z1] of [[-14, 0.05, 42, 16], [-8, ZG - 12, 10, ZG - 0.05]]) {
    const n = 4, dx = (x1 - x0) / n, dz = (z1 - z0) / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = x0 + i * dx, b = a + dx, c = z0 + j * dz, d = c + dz, y = (x, z) => Math.max(gy(x, z), z > 0 ? -0.04 : L1 - 0.04) + 0.05;
      quad([a, y(a, d), d], [b, y(b, d), d], [b, y(b, c), c], [a, y(a, c), c], '#C2BFB6', 0);
    }
  }
  // paths and streets (OSM), within 330 m
  const R2 = 330 * 330;
  for (const r of ctx.world.roads) {
    if (r.tunnel || r.bridge) continue;
    const foot = /footway|path|pedestrian|steps|cycleway|living/.test(r.kind), color = foot ? '#CFCAC0' : '#5E6266', up = foot ? 0.1 : 0.07, hw = Math.max(1, (r.width || (foot ? 3 : 7)) / 2);
    const p = r.pts;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const [ax, az] = loc(p[i], p[i + 1]), [bx, bz] = loc(p[i + 2], p[i + 3]);
      if (ax * ax + az * az > R2 && bx * bx + bz * bz > R2) continue;
      if (inside(ax, az) || inside(bx, bz)) continue;
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.1) continue;
      const nx = (-(bz - az) / len) * hw, nz = ((bx - ax) / len) * hw;
      const ya = Math.max(gy(ax, az), gy(ax + nx, az + nz), gy(ax - nx, az - nz)) + up, yb = Math.max(gy(bx, bz), gy(bx + nx, bz + nz), gy(bx - nx, bz - nz)) + up;
      quad([ax - nx, ya, az - nz], [bx - nx, yb, bz - nz], [bx + nx, yb, bz + nz], [ax + nx, ya, az + nz], color, 0);
    }
  }
  // low stone walls (OSM barriers)
  for (const b of ctx.world.barriers || []) {
    if (b.kind !== 'wall' && b.kind !== 'retaining_wall') continue;
    for (let i = 0; i + 3 < b.pts.length; i += 2) {
      const [ax, az] = loc(b.pts[i], b.pts[i + 1]), [bx, bz] = loc(b.pts[i + 2], b.pts[i + 3]);
      if (ax * ax + az * az > 250 * 250 || inside(ax, az) || inside(bx, bz)) continue;
      const len = Math.hypot(bx - ax, bz - az); if (len < 0.1) continue;
      const nx = (-(bz - az) / len) * 0.25, nz = ((bx - ax) / len) * 0.25, ya = gy(ax, az), yb = gy(bx, bz);
      for (const s of [-1, 1]) quad([ax + s * nx, ya - 0.3, az + s * nz], [bx + s * nx, yb - 0.3, bz + s * nz], [bx + s * nx, yb + 1, bz + s * nz], [ax + s * nx, ya + 1, az + s * nz], '#B9AE9A', 1.5);
      quad([ax - nx, ya + 1, az - nz], [bx - nx, yb + 1, bz - nz], [bx + nx, yb + 1, bz + nz], [ax + nx, ya + 1, az + nz], '#C9BFAC', 1.5);
    }
  }
  // buildings (OSM outlines extruded; windows painted in the shader), within 380 m
  const brick = ['#9C5C48', '#A8603F', '#B0623F', '#8E5A44', '#C9C0B0'];
  for (const b of ctx.world.buildings) {
    if (b.outer || b.hasParts || b.id === 'r3178622' || b.of === 'r3178622') continue;
    const [cx, cz] = loc(b.cx, b.cz);
    if (cx * cx + cz * cz > 380 * 380 || inside(cx, cz)) continue;
    const ring = b.ring, n = ring.length / 2, yb = (b.part ? b.bottom : b.y0 - 1) - doorY, yt = b.top - doorY;
    const color = b.color || brick[(b.id.length * 7 + Math.round(b.cx)) % brick.length];
    const pts = [];
    for (let i = 0; i < n; i++) pts.push(loc(ring[i * 2], ring[i * 2 + 1]));
    for (let i = 0; i < n; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % n];
      // outer rings run with positive signed area: the outward side of a -> b is (dz, -dx); wind the quad to face it
      quad([bx, yb, bz], [ax, yb, az], [ax, yt, az], [bx, yt, bz], color, 1);
    }
    const tris = THREE.ShapeUtils.triangulateShape(pts.map(([x, z]) => new THREE.Vector2(x, z)), []);
    const roof = b.roofColor || '#8D8A84';
    for (const [i, j, k] of tris) {
      const A = [pts[i][0], yt, pts[i][1]], B = [pts[j][0], yt, pts[j][1]], Cc = [pts[k][0], yt, pts[k][1]];
      const up = (B[0] - A[0]) * (Cc[2] - A[2]) - (B[2] - A[2]) * (Cc[0] - A[0]) < 0;
      if (up) tri(A, B, Cc, roof, 4); else tri(A, Cc, B, roof, 4);
    }
  }
  // trees: the mapped ones nearby plus the rows along Tech Green's east edge and the south grove (world x, z)
  const treePts = [];
  const tw = ctx.world.trees;
  for (let i = 0; i < tw.length; i += 2) { const [x, z] = loc(tw[i], tw[i + 1]); if (x * x + z * z < 300 * 300 && !inside(x, z)) treePts.push([x, z, 1]); }
  for (let Z = -52; Z <= 40; Z += 13) treePts.push([...loc(36.5, Z), 1.25]);
  for (let Z = -44; Z <= 36; Z += 16) treePts.push([...loc(54.5, Z + 6), 0.8]);
  for (const [X, Z] of [[-25, 50], [-8, 53], [10, 49], [24, 54], [-30, 30], [5, 30], [-12, -20], [12, 8], [55, 62], [88, 63], [100, 60], [62, -60], [80, -63]]) treePts.push([...loc(X, Z), 1.1]);
  const leaf = ['#4F7A33', '#5E8236', '#46702E', '#577C35'];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [x, z, s] of treePts) {
    const y = gy(x, z), r = (3.2 + rnd() * 1.8) * s, th = 3 + rnd() * 1.5;
    const trunk = new THREE.CylinderGeometry(0.22 * s, 0.32 * s, th + r * 0.6, 5, 1, true).toNonIndexed();
    const crown = new THREE.IcosahedronGeometry(r, 1);
    const cp = crown.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const vx = cp.getX(i), vy = cp.getY(i), vz = cp.getZ(i), k = 0.85 + 0.3 * Math.abs(Math.sin(vx * 1.7 + vz * 2.3 + x) * Math.cos(vy * 1.9 + z));
      cp.setXYZ(i, vx * k, vy * k * 0.82, vz * k);
    }
    crown.computeVertexNormals();
    const c = leaf[Math.floor(rnd() * leaf.length)];
    for (const [g, cc, oy, kind] of [[trunk, '#5A4A3E', y + (th + r * 0.6) / 2, 2], [crown, c, y + th + r * 0.75, 2]]) {
      const p = g.attributes.position, nn = g.attributes.normal;
      col.set(cc);
      for (let i = 0; i < p.count; i++) { P.push(x + p.getX(i), oy + p.getY(i), z + p.getZ(i)); N.push(nn.getX(i), nn.getY(i), nn.getZ(i)); C.push(col.r, col.g, col.b); K.push(kind); }
      g.dispose();
    }
  }
  // the sky: an inward cylinder and a lid, coloured in the shader from today's horizon and zenith
  const RS = 460, segs = 24, yb = -80, yt = 320;
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
    const A = [Math.cos(a0) * RS, yb, Math.sin(a0) * RS], B = [Math.cos(a1) * RS, yb, Math.sin(a1) * RS];
    quad(A, B, [B[0], yt, B[2]], [A[0], yt, A[2]], '#000000', 3);
    tri([0, yt, 0], [A[0], yt, A[2]], [B[0], yt, B[2]], '#000000', 3);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1));
  g.computeBoundingSphere();
  const mat = ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute float aK; varying float vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: 'varying float vK; uniform float uBaseY;',
    fragmentMain: /* glsl */ `
      vec3 V = vWorld - uCamPos; float d = length(V);
      if (vK > 2.5 && vK < 3.5) {                         // sky
        float e = V.y / d;
        emissive = mix(uHorizon, uSkyTop, smoothstep(-0.02, 0.5, e)) * 0.95;
        albedo = vec3(0.0); shadeK = 0.0;
      } else {
        if (vK > 0.5 && vK < 1.4) {                       // facades: window bands, a few lit at night
          float ry = vWorld.y - uBaseY, u = (vWorld.x + vWorld.z) / 2.6;
          float win = step(0.38, fract(ry / 3.8)) * step(fract(ry / 3.8), 0.82) * step(0.22, fract(u)) * step(abs(n.y), 0.5);
          albedo = mix(albedo, vec3(0.05, 0.07, 0.09), win * 0.7);
          emissive += vec3(1.0, 0.72, 0.4) * 0.55 * win * uNight * step(hash2(vec2(floor(u), floor(ry / 3.8)) + 3.0), 0.4);
        }
        albedo *= 0.9 + 0.2 * vnoise(vWorld.xz * 0.21);
        albedo *= mix(1.0, 0.09, uNight);
        float haze = smoothstep(25.0, 360.0, d);
        albedo = mix(albedo, uHorizon * 0.8, haze * 0.65);
        emissive += uHorizon * haze * 0.3;
      }`,
    uniforms: { uBaseY: { value: kit.origin.y } },
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'culc-outside';
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
