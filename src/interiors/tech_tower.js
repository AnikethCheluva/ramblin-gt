// Tech Tower inside: the first floor as it is today (2017 renovation). See research/interiors/tech_tower.md.
// Through the twin arched glass doors behind the portico arches into the vestibule in the tower base (portrait, exit-stair
// door, fountain), past the open 1888 honey-stained double doors into the lobby (the old double-stair hall: oak floor,
// tan walls over white wainscot, tray coffers with alabaster bowl pendants, two cased columns, a lounge, four campus
// history photos, the black console with its acrylic case, the elevator in its alcove on the right), on axis to the open
// REGISTRAR doors with the counter and the orange woven wall behind. The west cross corridor runs to the arched west door.
// The 1888 central stair was taken out in 1964; the stair you can climb is the 2016 enclosed stair off the lobby's
// north-east corner (white walls, khaki rails), up to its half landing and on to the closed second-floor door.
// Plan in WORLD metres (fitted to the landmark's tower, x 239.6..247.5, z 249.95..257.85); X() / Z() make them local.
export const meta = {
  key: 'tech_tower',
  name: 'Tech Tower',
  landmark: 'tech_tower',
  // the two arched doors behind the portico arches (landmark: x 242.2 / 244.9, tower face z 257.85, porch floor y 18.7)
  doors: [
    { x: 242.2, z: 258.05, y: 18.7, yaw: Math.PI, label: 'Enter Tech Tower' },
    { x: 244.9, z: 258.05, y: 18.7, yaw: Math.PI, label: 'Enter Tech Tower' },
  ],
  spawn: { x: 1.35, y: 0, z: -2.2, yaw: 0 },
  exits: [
    { x: 0, z: -1.0, r: 1.2, door: 0, label: 'Leave Tech Tower' },
    { x: 2.7, z: -1.0, r: 1.2, door: 1, label: 'Leave Tech Tower' },
  ],
  camDist: 3.8,
};

const OX = 242.2, OZ = 258.05;
const X = (x) => x - OX, Z = (z) => z - OZ;
const AX = 243.55;                         // the building's axis: main doors, 1888 doors, REGISTRAR doors

const C = {
  oak: '#B9875A', tan: '#C8A982', wains: '#F3F0E6', trim: '#F6F4EE', ceil: '#ECEAE3', door: '#A86A3A', door1888: '#A8622E',
  bronze: '#2E2A26', gilt: '#B08A3E', yellow: '#EADFA6', orange: '#D9773A', white: '#F1EFE9',
  khaki: '#B5A77A', tread: '#C6C9C8', nose: '#6B6150', black: '#1E1A18', sofa: '#4A4A4C', beige: '#CDB894', bowl: '#EFE2C8',
};

export function build(ctx, kit) {
  const { THREE } = ctx;

  // ------------------------------------------------ helpers (world plan in, local out)
  // A board (door leaf, picture) of size w x h x t whose face is along heading `yaw` (box yaw: local x along the board),
  // centred at (x, z), bottom y; `panels` [cols, rows] raised a hair on both faces in a darker tone.
  const board = (x, y, z, yaw, w, h, t, color, panels, pc = '#8E5A30') => {
    kit.box(X(x), y, Z(z), w, h, t, color, { yaw, ao: [0.85, 1], bottom: y > 0 });
    if (!panels) return;
    const [cols, rows] = panels, m = 0.12, pw = (w - m * (cols + 1)) / cols, ph = (h - 0.25 - m * (rows + 1)) / rows;
    const ux = Math.cos(yaw), uz = Math.sin(yaw);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const u = -w / 2 + m + pw / 2 + i * (pw + m), v = y + 0.25 + m + j * (ph + m);
      kit.box(X(x + ux * u), v, Z(z + uz * u), pw, ph, t + 0.02, pc, { yaw, ao: [0.9, 1], bottom: true });
    }
  };
  const yawAlong = (nx, nz) => Math.atan2(-nx, nz);     // box yaw for a board facing inward normal (nx, nz)
  // Closed door on a wall line through (x, z), inward normal (nx, nz): white casing and a panelled leaf.
  const door = (x, z, nx, nz, w = 0.95, h = 2.3, color = C.door, panels = [1, 3], y = 0) => {
    const yaw = yawAlong(nx, nz);
    kit.box(X(x + nx * 0.02), y, Z(z + nz * 0.02), w + 0.3, h + 0.15, 0.04, C.trim, { yaw, ao: [0.9, 1], bottom: y > 0 });
    board(x + nx * 0.05, y, z + nz * 0.05, yaw, w, h, 0.04, color, panels, '#8A5530');
  };
  // An open leaf: hinged at (hx, hz), swung along (dx, dz). A thin collider along it (player and camera stop at it).
  const leaf = (hx, hz, dx, dz, w, h, color, panels, pc) => {
    const cx = hx + dx * w / 2, cz = hz + dz * w / 2, yaw = Math.atan2(dz, dx);
    board(cx, 0, cz, yaw, w, h, 0.05, color, panels, pc);
    kit.collider.box(X(cx), Z(cz), w, 0.1, { h, yaw, walk: false });
  };
  // Casing around an opening in a wall line (gives the thin room walls a reveal): jambs and head, both faces.
  const casing = (x, z, nx, nz, w, h) => {
    const yaw = yawAlong(nx, nz), ux = Math.cos(yaw), uz = Math.sin(yaw);
    for (const s of [-1, 1]) kit.box(X(x + ux * s * (w / 2 + 0.06)), 0, Z(z + uz * s * (w / 2 + 0.06)), 0.14, h + 0.12, 0.32, C.trim, { yaw, ao: [0.85, 1] });
    kit.box(X(x), h, Z(z), w + 0.26, 0.14, 0.32, C.trim, { yaw, ao: [1, 1], bottom: true });
  };
  // Wall trim on a room wall a -> b (inward normal n): beadboard wainscot with a cap rail, a baseboard and a crown
  // under the ceiling at `top`. gaps: [[centre, width], ...] along the wall from a (doorways).
  const trim = (ax, az, bx, bz, nx, nz, top, gaps = []) => {
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, yaw = Math.atan2(dz, dx);
    const piece = (u0, u1, y, h, t, col) => {
      const m = (u0 + u1) / 2, o = t * 0.6 + 0.004;   // 4 mm clear of the wall and its ends: the room next door has its wall in the same plane
      kit.box(X(ax + dx * m + nx * o), y, Z(az + dz * m + nz * o), u1 - u0 - 0.008, h, t, col, { yaw, ao: [0.82, 1], bottom: y > 0 });
    };
    let u = 0;
    for (const [c, w] of [...gaps].sort((p, q) => p[0] - q[0]).concat([[len + 1, 0]])) {
      const u1 = Math.min(len, c - w / 2 - 0.2);
      if (u1 > u + 0.05) { piece(u, u1, 0, 1.08, 0.025, C.wains); piece(u, u1, 1.04, 0.07, 0.05, C.trim); piece(u, u1, 0, 0.16, 0.035, C.trim); }
      u = c + w / 2 + 0.2;
    }
    piece(0, len, top - 0.16, 0.16, 0.09, C.trim);
  };
  // Generic portrait in a gilt frame (no real sitter): dark ground, dark coat, a pale face; a brass picture light.
  const portrait = (x, y, z, nx, nz, w = 0.8, h = 1.0) => {
    const yaw = yawAlong(nx, nz), o = (d) => [x + nx * d, z + nz * d];
    let [px, pz] = o(0.04); kit.box(X(px), y - h / 2, Z(pz), w, h, 0.07, C.gilt, { yaw, ao: [0.85, 1], bottom: true });
    [px, pz] = o(0.085); kit.box(X(px), y - h / 2 + 0.1, Z(pz), w - 0.2, h - 0.2, 0.02, '#2F2A22', { yaw, ao: [0.8, 1.05], bottom: true });
    [px, pz] = o(0.1); kit.box(X(px), y - h / 2 + 0.1, Z(pz), w * 0.55, h * 0.34, 0.01, '#141210', { yaw, ao: [1, 1], bottom: true });
    kit.box(X(px), y - h / 2 + 0.1 + h * 0.3, Z(pz), w * 0.12, h * 0.07, 0.012, '#E4DED0', { yaw, ao: [1, 1], bottom: true });
    kit.add(new THREE.SphereGeometry(0.1, 10, 6).scale(w / 0.8, (1.3 * h) / 1.0, 0.15), '#C59C78', { x: X(px), y: y - h / 2 + 0.1 + h * 0.47, z: Z(pz), yaw, ao: [0.85, 1] });
    [px, pz] = o(0.14); kit.box(X(px), y + h / 2 + 0.06, Z(pz), w * 0.6, 0.06, 0.08, '#9C7B3C', { yaw, ao: [1, 1], bottom: true });
  };
  // A black-framed black-and-white campus photo (generic: sky, a building, a lawn).
  const photo = (x, y, z, nx, nz, w = 0.6, h = 0.46) => {
    const yaw = yawAlong(nx, nz), at = (d, yy, hh, ww, col) => kit.box(X(x + nx * d), yy, Z(z + nz * d), ww, hh, 0.012, col, { yaw, ao: [1, 1], bottom: true });
    kit.box(X(x + nx * 0.02), y - h / 2, Z(z + nz * 0.02), w, h, 0.035, '#151515', { yaw, ao: [1, 1], bottom: true });
    at(0.04, y - h / 2 + 0.03, h - 0.06, w - 0.06, '#EDEBE5');
    at(0.05, y - h / 2 + 0.08, h - 0.16, w - 0.18, '#A9A9A4');
    at(0.058, y - h / 2 + 0.08, (h - 0.16) * 0.3, w - 0.18, '#5F5F5B');
    at(0.062, y - h / 2 + 0.08 + (h - 0.16) * 0.3, (h - 0.16) * 0.35, (w - 0.18) * 0.55, '#3E3E3B');
  };
  // Alabaster bowl pendant on a chain from the ceiling at `top`, bowl bottom at `y`.
  const pendant = (x, z, top, y = 3.05, r = 0.5) => {
    kit.add(new THREE.CylinderGeometry(r, r * 0.38, 0.28, 14, 1, false).translate(0, 0.14, 0), C.bowl, { x: X(x), y, z: Z(z), kind: 'light' });
    kit.box(X(x), y + 0.28, Z(z), 0.025, top - y - 0.28, 0.025, '#4A3F30', { ao: [1, 1], bottom: true });
    kit.cyl(X(x), top - 0.06, Z(z), 0.09, 0.06, '#E8E3D6', { sides: 10 });
  };
  const downlight = (x, z, y) => kit.light(X(x), Z(z), { y: y - 0.015, w: 0.22, d: 0.22, color: '#FFE9C4' });
  // Sloped rail along z from (x, y0, z0) to (x, y1, z1).
  const rail = (x, y0, z0, y1, z1, col = C.khaki) => {
    const len = Math.hypot(y1 - y0, z1 - z0), th = Math.atan2(y1 - y0, z0 - z1);
    kit.add(new THREE.BoxGeometry(0.05, 0.05, len).rotateX(th), col, { x: X(x), y: (y0 + y1) / 2, z: Z((z0 + z1) / 2), ao: [1, 1] });
  };

  // ------------------------------------------------ the rooms (thin shared walls; colliders 0.3 m outside)
  const VX0 = 240.65, VX1 = 246.45, VZ0 = 250.4, VZ1 = 257.5, VH = 4.2;           // vestibule, in the tower base
  const LX0 = 236.5, LX1 = 250.8, LZ0 = 241.5, LZ1 = VZ0, LH = 4.3, LB = 4.0;      // lobby (coffers 4.3, beams 4.0)
  const WX0 = 226.6, WZ0 = 247.6, WH = 3.6;                                        // west cross corridor
  const RX0 = 237.5, RX1 = 247.0, RZ0 = 236.6, RH = 5.4;                           // Registrar counter zone (old chapel end)
  const SX0 = 247.3, SX1 = LX1, SZ0 = 234.0, SH = 8.2;                             // 2016 stair
  const SD = 249.95;                                                               // stair door centre x
  const wood = { floor: C.oak, floorKind: 'wood', wall: C.tan, t: 0.3 };

  kit.room({ ...wood, x0: X(VX0), z0: Z(VZ0), x1: X(VX1), z1: Z(VZ1), h: VH, ceil: '#EFEBE2', ceilKind: 'plain',
    open: [{ side: 'back', at: AX - VX0, w: 2.4, h: 3.0 }], shared: ['back'] });
  kit.room({ ...wood, x0: X(LX0), z0: Z(LZ0), x1: X(LX1), z1: Z(LZ1), h: LH, ceil: C.ceil, ceilKind: 'tile',
    open: [{ side: 'front', at: AX - LX0, w: 2.4, h: 3.0 }, { side: 'left', at: 249.0 - LZ0, w: 2.4, h: 2.9 },
      { side: 'back', at: AX - LX0, w: 2.2, h: 3.0 }, { side: 'back', at: SD - LX0, w: 1.1, h: 2.25 }],
    shared: ['front', 'left', 'back'] });
  kit.room({ ...wood, x0: X(WX0), z0: Z(WZ0), x1: X(LX0), z1: Z(LZ1), h: WH, ceil: '#EFEBE2', ceilKind: 'plain',
    open: [{ side: 'right', at: 249.0 - WZ0, w: 2.4, h: 2.9 }], shared: ['right'] });
  kit.room({ x0: X(RX0), z0: Z(RZ0), x1: X(RX1), z1: Z(LZ0), h: RH, wall: C.yellow, floor: '#9C9E9A', floorKind: 'tile', ceil: '#EFEDE6', t: 0.3,
    open: [{ side: 'front', at: AX - RX0, w: 2.2, h: 3.0 }], shared: ['front'] });
  kit.room({ x0: X(SX0), z0: Z(SZ0), x1: X(SX1), z1: Z(LZ0), h: SH, wall: C.white, floor: '#A7A49C', floorKind: 'plain', ceil: C.white, ceilKind: 'plain', t: 0.3,
    open: [{ side: 'front', at: SD - SX0, w: 1.1, h: 2.25 }], shared: ['front'] });

  // REGISTRAR letters, mounted straight on the lobby's north wall: bg = the tan wall with its AO at y 3.5, so no plate
  // reads. Registered first and a full atlas row wide (w / h = 1024 / 96) so its cell edges clamp to the atlas border
  // instead of bleeding the dark signs next to it (the letters stay ~1.35 m wide, centred). The blank sign after it is a
  // spacer that fills the next atlas row with wall colour too (a 4 cm quad hidden behind the letters).
  // ponytail: layout trick for an atlas without gutters; drop the spacer if kit.sign ever pads its cells.
  kit.sign('REGISTRAR', X(AX), 3.5, Z(LZ0 + 0.02), { yaw: Math.PI, w: 3.63, h: 0.34, bg: '#C0A37D', fg: '#5E5850', font: '600 62px Georgia, "Times New Roman", serif' });
  kit.sign('', X(AX), 3.5, Z(LZ0 + 0.01), { yaw: Math.PI, w: 0.0363, h: 0.0034, bg: '#C0A37D' });

  // ------------------------------------------------ vestibule
  trim(VX0, VZ1, VX0, VZ0, 1, 0, VH);
  trim(VX1, VZ0, VX1, VZ1, -1, 0, VH, [[252.0 - VZ0, 1.0]]);
  trim(VX0, VZ0, VX1, VZ0, 0, 1, VH, [[AX - VX0, 2.4]]);
  trim(VX1, VZ1, VX0, VZ1, 0, -1, VH, [[VX1 - 242.2, 1.5], [VX1 - 244.9, 1.5]]);
  // tray ceiling: a soffit band round the edge, one alabaster bowl in the middle
  for (const [x0, z0, x1, z1] of [[VX0, VZ0, VX1, VZ0 + 0.6], [VX0, VZ1 - 0.6, VX1, VZ1], [VX0, VZ0, VX0 + 0.6, VZ1], [VX1 - 0.6, VZ0, VX1, VZ1]])
    kit.box(X((x0 + x1) / 2), 3.85, Z((z0 + z1) / 2), x1 - x0, VH - 3.85, z1 - z0, C.trim, { ao: [0.95, 1], bottom: true, top: false });
  kit.ceiling(X(VX0), Z(VZ0), X(VX1), Z(VZ1), 3.85);
  pendant(AX, (VZ0 + VZ1) / 2, VH, 2.95, 0.42);
  // the two arched glass doors (dark bronze frames, fanlights) and the black entry mat
  for (const cx of [242.2, 244.9]) {
    const z = VZ1 - 0.02, w = 1.3, hd = 2.75, r = w / 2;
    kit.window(X(cx - w / 2), Z(z), X(cx + w / 2), Z(z), { y: 0, h: hd, pane: 0.65, rows: 3, face: [0, -1] });
    kit.add(new THREE.CircleGeometry(r, 14, 0, Math.PI).rotateY(Math.PI), C.bronze, { x: X(cx), y: hd, z: Z(z), kind: 'window' });
    kit.add(new THREE.RingGeometry(r, r + 0.16, 14, 1, 0, Math.PI).rotateY(Math.PI), C.trim, { x: X(cx), y: hd, z: Z(z - 0.01) });
    for (const s of [-1, 1]) kit.box(X(cx + s * (r + 0.08)), 0, Z(z - 0.02), 0.16, hd, 0.08, C.trim, { ao: [0.85, 1] });
    for (const u of [-r, 0, r]) kit.box(X(cx + u), 0, Z(z - 0.03), 0.07, hd, 0.05, C.bronze, { ao: [1, 1] });
    kit.box(X(cx), hd - 0.04, Z(z - 0.03), w, 0.08, 0.05, C.bronze, { ao: [1, 1], bottom: true });
    kit.box(X(cx), 0.95, Z(z - 0.08), w - 0.2, 0.05, 0.05, '#8D8F90', { ao: [1, 1], bottom: true });   // push bar
  }
  kit.box(X(AX), 0, Z(VZ1 - 0.9), 4.4, 0.012, 1.5, '#262626', { kind: 'carpet', ao: [1, 1] });
  // west wall: the portrait under its picture light. East wall: the exit-stair door, exit sign, fountain, restroom sign.
  portrait(VX0, 1.9, 253.6, 1, 0, 0.85, 1.1);
  door(VX1, 252.0, -1, 0, 0.95, 2.3);
  kit.sign('EXIT', X(VX1 - 0.04), 2.65, Z(252.0), { yaw: -Math.PI / 2, w: 0.5, h: 0.18, bg: '#2A0A08', fg: '#FF4A3A', glow: true });
  kit.box(X(VX1 - 0.18), 0.72, Z(254.7), 0.32, 0.3, 0.5, '#B7BABC', { ao: [0.8, 1], bottom: true });
  kit.box(X(VX1 - 0.02), 0.45, Z(254.7), 0.04, 0.75, 0.6, '#C4C7C9', { ao: [0.9, 1], bottom: true });
  kit.sign('RESTROOMS  >', X(VX1 - 0.02), 1.6, Z(255.6), { yaw: -Math.PI / 2, w: 0.7, h: 0.16, bg: '#2B2F33', fg: '#F2F2F2' });
  // the original 1888 double doors, standing open into the vestibule (honey-stained, six panels)
  for (const s of [-1, 1]) leaf(AX + s * 1.2, VZ0 + 0.03, 0, 1, 1.15, 3.0, C.door1888, [2, 3], '#8C4F22');
  casing(AX, VZ0, 0, 1, 2.4, 3.0);

  // ------------------------------------------------ lobby
  trim(LX1, LZ0, LX0, LZ0, 0, 1, LB, [[LX1 - AX, 2.2], [LX1 - SD, 1.1]]);
  trim(LX0, LZ0, LX0, LZ1, 1, 0, LB, [[249.0 - LZ0, 2.4]]);
  trim(LX1, LZ1, LX1, LZ0, -1, 0, LB, [[LZ1 - 249.0, 1.9], [LZ1 - 244.7, 2.8]]);
  trim(LX0, LZ1, LX1, LZ1, 0, -1, LB, [[AX - LX0, 2.4]]);
  // tray coffers: a soffit band round the walls and beams on two column lines, acoustic tile above
  const BX = [241.27, 246.03], BZ = 245.95;
  const beam = (x0, z0, x1, z1) => kit.box(X((x0 + x1) / 2), LB, Z((z0 + z1) / 2), x1 - x0 - 0.008, LH - LB, z1 - z0 - 0.008, C.trim, { ao: [0.95, 1], bottom: true, top: false });   // 4 mm clear of the next room's wall
  beam(LX0, LZ0, LX1, LZ0 + 0.45); beam(LX0, LZ1 - 0.45, LX1, LZ1); beam(LX0, LZ0, LX0 + 0.45, LZ1); beam(LX1 - 0.45, LZ0, LX1, LZ1);
  for (const x of BX) beam(x - 0.25, LZ0, x + 0.25, LZ1);
  beam(LX0, BZ - 0.25, LX1, BZ + 0.25);
  kit.ceiling(X(LX0), Z(LZ0), X(LX1), Z(LZ1), LB);
  const CX = [(LX0 + BX[0]) / 2, (BX[0] + BX[1]) / 2, (BX[1] + LX1) / 2], CZ = [(LZ0 + BZ) / 2, (BZ + LZ1) / 2];
  for (const x of CX) for (const z of CZ) {
    pendant(x, z, LH, 3.15);
    for (const [dx, dz] of [[-1.3, -1], [1.3, -1], [-1.3, 1], [1.3, 1]]) downlight(x + dx, z + dz, LH);
  }
  // the two free-standing columns under the beam crossings, cased white on beadboard bases
  for (const x of BX) {
    kit.box(X(x), 0, Z(BZ), 0.45, LB, 0.45, C.trim, { ao: [0.85, 1], solid: true, walk: false });
    kit.box(X(x), 0, Z(BZ), 0.56, 1.1, 0.56, C.wains, { ao: [0.8, 1] });
    kit.box(X(x), 1.06, Z(BZ), 0.6, 0.07, 0.6, C.trim, { ao: [1, 1], bottom: true });
    kit.box(X(x), LB - 0.22, Z(BZ), 0.58, 0.22, 0.58, C.trim, { ao: [1, 1], bottom: true });
  }
  // REGISTRAR: open double doors on the axis (standing open out into the lobby, closers on the lobby side) under
  // dark bronze letters (the sign is registered first, above)
  casing(AX, LZ0, 0, 1, 2.2, 3.0);
  for (const s of [-1, 1]) leaf(AX + s * 1.1, LZ0 + 0.03, 0, 1, 1.05, 3.0, C.door, [1, 3]);
  // the stair door (oak, held open against the wall) and its sign
  casing(SD, LZ0, 0, 1, 1.1, 2.25);
  leaf(SD - 0.55, LZ0 + 0.03, 0, 1, 1.0, 2.25, C.door, [1, 3]);
  kit.sign('STAIR', X(SD), 2.62, Z(LZ0 + 0.02), { yaw: Math.PI, w: 0.55, h: 0.17, bg: '#2B2F33', fg: '#F2F2F2' });
  // lounge (north-west): sofa under four campus photos, two armchairs, side chairs, glass coffee table, striped rug
  kit.box(X(239.0), 0, Z(243.9), 3.2, 0.012, 2.5, '#D8CDB4', { kind: 'carpet', ao: [1, 1] });
  for (let i = 0; i < 5; i++) kit.box(X(239.0), 0.012, Z(242.9 + i * 0.5), 3.2, 0.004, 0.08, '#B9AC90', { ao: [1, 1] });
  kit.box(X(239.0), 0, Z(LZ0 + 0.5), 2.3, 0.44, 0.85, C.sofa, { ao: [0.7, 1], solid: true });
  kit.box(X(239.0), 0.44, Z(LZ0 + 0.17), 2.3, 0.42, 0.2, C.sofa, { ao: [0.85, 1], bottom: true });
  for (const s of [-1, 1]) kit.box(X(239.0 + s * 1.07), 0.44, Z(LZ0 + 0.5), 0.16, 0.2, 0.85, C.sofa, { ao: [0.9, 1], bottom: true });
  kit.box(X(239.55), 0.44, Z(LZ0 + 0.42), 0.4, 0.34, 0.14, '#D9773A', { yaw: 0.2, ao: [0.9, 1], bottom: true });
  kit.box(X(239.0), 0.36, Z(243.4), 1.1, 0.04, 0.6, '#9FB4B6', { ao: [1, 1], bottom: true });
  for (const [dx, dz] of [[-0.5, -0.25], [0.5, -0.25], [0.5, 0.25], [-0.5, 0.25]]) kit.box(X(239.0 + dx), 0, Z(243.4 + dz), 0.03, 0.36, 0.03, C.black, { ao: [1, 1], top: false });
  kit.collider.box(X(239.0), Z(243.4), 1.1, 0.6, { h: 0.4 });
  for (const x of [238.2, 239.8]) {
    kit.box(X(x), 0, Z(244.75), 0.8, 0.42, 0.8, C.beige, { ao: [0.7, 1], solid: true });
    kit.box(X(x), 0.42, Z(245.08), 0.8, 0.4, 0.16, C.beige, { ao: [0.9, 1], bottom: true });
    for (const s of [-1, 1]) kit.box(X(x + s * 0.34), 0.42, Z(244.75), 0.12, 0.18, 0.8, C.beige, { ao: [0.9, 1], bottom: true });
  }
  kit.chair(X(237.2), Z(243.4), { yaw: -Math.PI / 2, color: '#1C1C1C' });
  kit.chair(X(240.8), Z(243.4), { yaw: Math.PI / 2, color: '#1C1C1C' });
  for (let i = 0; i < 4; i++) photo(237.875 + i * 0.75, 1.75, LZ0, 0, 1);
  // console (north-east) with the acrylic case and its dark iron artefact
  kit.box(X(246.9), 0.75, Z(LZ0 + 0.25), 1.9, 0.05, 0.45, C.black, { ao: [1, 1], bottom: true });
  kit.box(X(246.9), 0.15, Z(LZ0 + 0.25), 1.8, 0.04, 0.4, C.black, { ao: [1, 1], bottom: true });
  for (const [dx, dz] of [[-0.92, -0.19], [0.92, -0.19], [0.92, 0.19], [-0.92, 0.19]]) kit.box(X(246.9 + dx), 0, Z(LZ0 + 0.25 + dz), 0.05, 0.75, 0.05, C.black, { ao: [1, 1] });
  kit.collider.box(X(246.9), Z(LZ0 + 0.25), 1.9, 0.45, { h: 0.8 });
  kit.box(X(246.9), 0.8, Z(LZ0 + 0.25), 0.9, 0.06, 0.3, '#2C2B2A', { ao: [1, 1], bottom: true });
  kit.cyl(X(246.75), 0.86, Z(LZ0 + 0.25), 0.07, 0.32, '#2C2B2A', { sides: 8 });
  kit.box(X(247.05), 0.86, Z(LZ0 + 0.25), 0.22, 0.18, 0.12, '#3A3836', { ao: [0.8, 1], bottom: true });
  for (const [ax, az, bx, bz] of [[246.3, LZ0 + 0.05, 247.5, LZ0 + 0.05], [246.3, LZ0 + 0.45, 247.5, LZ0 + 0.45], [246.3, LZ0 + 0.05, 246.3, LZ0 + 0.45], [247.5, LZ0 + 0.05, 247.5, LZ0 + 0.45]])
    kit.glass(X(ax), Z(az), X(bx), Z(bz), { y: 0.8, h: 0.55, solid: false, tint: '#DDE8EA' });
  // east wall: elevator in its alcove (lower soffit, dark doors), the closed double door to the east offices
  const EZ = 244.7;
  for (const s of [-1, 1]) kit.box(X(250.2), 0, Z(EZ + s * 1.3), 1.2, LB, 0.24, C.tan, { ao: [0.8, 1], solid: true, walk: false });
  for (const s of [-1, 1]) {   // the wainscot wraps the alcove's wing walls (r03)
    kit.box(X(250.17), 0, Z(EZ + s * 1.3), 1.26, 1.08, 0.29, C.wains, { ao: [0.82, 1] });
    kit.box(X(250.15), 1.04, Z(EZ + s * 1.3), 1.3, 0.07, 0.33, C.trim, { ao: [1, 1], bottom: true });
  }
  kit.box(X(250.2), 2.6, Z(EZ), 1.2, LB - 2.6, 2.36, C.trim, { ao: [0.95, 1], bottom: true });
  kit.box(X(LX1 - 0.04), 0, Z(EZ), 0.08, 2.25, 1.3, '#55585B', { ao: [0.85, 1] });
  kit.box(X(LX1 - 0.07), 0, Z(EZ), 0.04, 2.15, 1.1, '#34373A', { ao: [0.85, 1.05] });
  kit.box(X(LX1 - 0.09), 0, Z(EZ), 0.02, 2.15, 0.015, '#55595C', { ao: [1, 1] });
  kit.box(X(LX1 - 0.03), 1.0, Z(EZ - 0.95), 0.05, 0.25, 0.12, '#B9BCBE', { ao: [1, 1], bottom: true });
  downlight(250.2, EZ - 0.5, 2.6); downlight(250.2, EZ + 0.5, 2.6);
  door(LX1, 249.0, -1, 0, 1.7, 2.6, C.door, [2, 3]);
  // ------------------------------------------------ Registrar (the end of the old chapel): counter, orange woven wall
  trim(RX0, RZ0, RX0, LZ0, 1, 0, RH); trim(RX1, LZ0, RX1, RZ0, -1, 0, RH);
  // the woven wall (s_835x500): thick orange ribbons over and under, on a darker backing
  kit.box(X((RX0 + RX1) / 2), 0, Z(RZ0 + 0.03), RX1 - RX0 - 0.1, 3.6, 0.05, '#B85E2A', { ao: [0.85, 1] });
  for (let i = 0; i < 16; i++) for (let j = 0; j < 6; j++) {
    const h = (i + j) % 2, x = RX0 + 0.45 + i * 0.55, y = 0.3 + j * 0.55;
    kit.box(X(x), y + (h ? 0.12 : 0.02), Z(RZ0 + 0.1), h ? 0.52 : 0.3, h ? 0.3 : 0.5, 0.1, h ? C.orange : '#E08A4C', { ao: [0.75, 1.05], bottom: true });
  }
  // the counter: greige front panels between dark posts, a black top with monitors
  const KZ = 239.0, KW = RX1 - RX0, KC = (RX0 + RX1) / 2;
  kit.box(X(KC), 0, Z(KZ), KW, 1.02, 0.6, '#B9B19A', { ao: [0.75, 1], solid: true, walk: false });
  kit.box(X(KC), 1.02, Z(KZ), KW, 0.05, 0.7, '#2A2826', { ao: [1, 1], bottom: true });
  kit.box(X(KC), 0, Z(KZ + 0.31), KW, 0.1, 0.02, '#6E6656', { ao: [1, 1] });
  for (let x = RX0; x <= RX1 + 0.01; x += KW / 7) kit.box(X(x), 0, Z(KZ + 0.31), 0.06, 1.02, 0.03, '#6E6656', { ao: [0.9, 1] });
  for (const x of [239.2, 241.6, 245.5]) {
    kit.box(X(x), 1.07, Z(KZ - 0.15), 0.5, 0.32, 0.04, '#202326', { ao: [1, 1], bottom: true });
    kit.chair(X(x), Z(KZ - 0.85), { yaw: Math.PI, color: '#2B2B2E' });
  }
  for (const x of [239.5, 243.55, 245.4]) kit.light(X(x), Z(238.2), { y: RH - 0.02, w: 1.2, d: 0.6 });
  kit.light(X(242.2), Z(240.3), { y: RH - 0.02, w: 1.2, d: 0.6 });
  kit.light(X(244.9), Z(240.3), { y: RH - 0.02, w: 1.2, d: 0.6 });

  // ------------------------------------------------ west cross corridor, ending at the arched west door
  trim(WX0, WZ0, LX0, WZ0, 0, 1, WH, [[229.5 - WX0, 0.95], [233.5 - WX0, 0.95]]);
  trim(LX0, LZ1, WX0, LZ1, 0, -1, WH, [[LX0 - 231.5, 0.95]]);
  trim(WX0, LZ1, WX0, WZ0, 1, 0, WH, [[LZ1 - 249.0, 1.3]]);
  door(229.5, WZ0, 0, 1); door(233.5, WZ0, 0, 1); door(231.5, LZ1, 0, -1);
  portrait(228.3, 1.9, LZ1, 0, -1, 0.7, 0.9);
  portrait(234.6, 1.9, LZ1, 0, -1, 0.7, 0.9);
  kit.box(X(231.5), 0, Z(WZ0 + 0.22), 1.1, 0.78, 0.38, '#5A3B26', { kind: 'wood', ao: [0.75, 1], solid: true });
  kit.cyl(X(231.2), 0.78, Z(WZ0 + 0.22), 0.07, 0.4, '#3A332A', { sides: 8 });
  kit.add(new THREE.CylinderGeometry(0.13, 0.2, 0.26, 12, 1, true), '#F3E3C2', { x: X(231.2), y: 1.3, z: Z(WZ0 + 0.22), kind: 'light' });
  for (let x = 228.0; x < 236.4; x += 2.0) downlight(x, 249.0, WH);
  {
    const z = 249.0, w = 1.2, hd = 2.4, r = w / 2, x = WX0 + 0.02;
    kit.window(X(x), Z(z - w / 2), X(x), Z(z + w / 2), { y: 0, h: hd, pane: 0.6, rows: 3, face: [1, 0] });
    kit.add(new THREE.CircleGeometry(r, 14, 0, Math.PI).rotateY(Math.PI / 2), C.bronze, { x: X(x), y: hd, z: Z(z), kind: 'window' });
    kit.add(new THREE.RingGeometry(r, r + 0.16, 14, 1, 0, Math.PI).rotateY(Math.PI / 2), C.trim, { x: X(x + 0.01), y: hd, z: Z(z) });
    for (const s of [-1, 1]) kit.box(X(x + 0.04), 0, Z(z + s * (r + 0.08)), 0.08, hd, 0.16, C.trim, { ao: [0.85, 1] });
    for (const u of [-r, 0, r]) kit.box(X(x + 0.03), 0, Z(z + u), 0.05, hd, 0.07, C.bronze, { ao: [1, 1] });
  }

  // ------------------------------------------------ the 2016 stair: up the east half to the half landing, back up the west half
  const N = 13, RISE = 2.3 / N, RUN = 0.28, ZL = 240.6 - N * RUN;                 // ZL: the landing's front edge (236.96)
  // (r05: light grey treads with dark nosings, white walls, khaki rails and balusters round an open well)
  kit.stairs(X(250.05), Z(240.6), { n: N, rise: RISE, run: RUN, w: 1.5, yaw: 0, color: C.tread });
  kit.box(X((SX0 + SX1) / 2), 0, Z((SZ0 + ZL) / 2), SX1 - SX0, 2.3, ZL - SZ0, C.tread, { ao: [0.8, 1], solid: true });
  kit.box(X(248.15), 0, Z((ZL + 240.6) / 2), 1.7, 2.3, 240.6 - ZL, C.white, { ao: [0.75, 1], solid: true });
  kit.stairs(X(248.15), Z(ZL), { y: 2.3, n: N, rise: RISE, run: RUN, w: 1.7, yaw: Math.PI, color: C.tread });
  kit.box(X(248.15), 0, Z((240.6 + LZ0 - 0.04) / 2), 1.7, 4.6, LZ0 - 0.04 - 240.6, C.white, { ao: [0.8, 1], solid: true });
  kit.box(X(248.15), 4.59, Z((240.6 + LZ0 - 0.04) / 2), 1.7, 0.012, LZ0 - 0.04 - 240.6, C.tread, { ao: [1, 1], bottom: true });
  for (let i = 0; i < N; i++) {
    const y1 = RISE * (i + 1), y2 = 2.3 + y1, z1 = 240.6 - RUN * i, z2 = ZL + RUN * i;
    kit.box(X(250.05), y1 - 0.008, Z(z1 - 0.025), 1.5, 0.012, 0.06, C.nose, { ao: [1, 1], bottom: true });
    kit.box(X(248.15), y2 - 0.008, Z(z2 + 0.025), 1.7, 0.012, 0.06, C.nose, { ao: [1, 1], bottom: true });
    kit.box(X(249.32), y1, Z(z1 - RUN / 2), 0.025, 0.9, 0.025, C.khaki, { ao: [1, 1], bottom: true });
    kit.box(X(249.08), y2, Z(z2 + RUN / 2), 0.025, 0.9, 0.025, C.khaki, { ao: [1, 1], bottom: true });
  }
  kit.box(X(249.2), 0, Z((ZL + 240.6) / 2), 0.36, 0.12, 240.6 - ZL, C.white, { ao: [0.9, 1] });          // the curb under the well
  kit.collider.box(X(249.2), Z((ZL + LZ0 - 0.04) / 2), 0.36, LZ0 - 0.04 - ZL, { h: 5.6, walk: false });   // the open well (no falling in)
  kit.railing(249.03 - OX, 240.62 - OZ, 249.03 - OX, LZ0 - 0.06 - OZ, { y: 4.6, h: 0.95, color: C.khaki, post: 0.4 });
  rail(SX1 - 0.06, 0.9, 240.6, 2.3 + 0.9, ZL); rail(249.33, 0.9, 240.6, 2.3 + 0.9, ZL);
  rail(SX0 + 0.06, 2.3 + 0.9, ZL, 4.6 + 0.9, 240.6); rail(249.07, 2.3 + 0.9, ZL, 4.6 + 0.9, 240.6);
  kit.box(X(249.2), 2.3 + 0.9, Z(ZL - 0.02), 0.3, 0.05, 0.05, C.khaki, { ao: [1, 1], bottom: true });
  kit.box(X((SX0 + SX1) / 2), 3.2, Z(SZ0 + 0.06), SX1 - SX0 - 0.1, 0.05, 0.05, C.khaki, { ao: [1, 1], bottom: true });
  door(SX0, 241.05, 1, 0, 0.85, 2.2, '#8E6A48', [1, 1], 4.6);
  kit.sign('2', X(SX0 + 0.03), 4.6 + 2.45, Z(240.6 + 0.2), { yaw: Math.PI / 2, w: 0.22, h: 0.22, bg: '#2B2F33', fg: '#F2F2F2' });
  kit.sign('1', X(SD + 0.7), 1.6, Z(LZ0 - 0.02), { w: 0.22, h: 0.22, bg: '#2B2F33', fg: '#F2F2F2' });
  kit.light(X(249.05), Z(236.0), { y: SH - 0.02, w: 1.2, d: 0.6 });
  kit.light(X(249.05), Z(239.6), { y: SH - 0.02, w: 1.2, d: 0.6 });
}
