// Klaus Advanced Computing Building: the Research Wing vestibule and the three-storey Klaus Atrium (room 1101).
// Research and photos: research/interiors/klaus.md. Kit contract: src/interiors/README.md.
// Local frame: origin = the Research Wing doors (world (75.7, -258.7), facing south onto the open-air walkway), so
// local x = world x - 75.7 and local z = world z + 258.7 (-z = north, into the building).
// Plan (local): vestibule x -4.5..4.5, z 0..-5; atrium x -4.5..24, z -5..-30, roof 12.8 m. L2 floor 4.8, L3 9.0.
// Green glass "Cinderella" stair up the west wall to the L2 lounge; white stair along the north wall to the L3
// balcony on its white column; mesh-guarded galleries north and east; pixel-mosaic north and east walls; south glass.
export const meta = {
  key: 'klaus',
  name: 'Klaus Building',
  landmark: 'klaus',
  doors: [{ x: 75.7, z: -258.7, yaw: Math.PI, label: 'Enter Klaus (Research Wing)' }],
  spawn: { x: 0, y: 0, z: -3, yaw: 0 },
  exits: [{ x: 0, z: -0.9, r: 1.6, label: 'Leave Klaus' }],
  light: { dir: [-0.15, 1, 0.55], tint: [1.06, 1.0, 0.93], shade: [0.68, 0.69, 0.72], bounce: [0.08, 0.07, 0.06] },
};

const X0 = -4.5, X1 = 24, ZS = -5, ZN = -30, H = 12.8, L2 = 4.8, L3 = 9.0;
const C = {
  terrazzo: '#D9CFBD', band: '#8E8C88', white: '#F2F2EE', silver: '#BFC3C6', steel: '#B8BCC0', maple: '#C99A5E',
  wood: '#A0673F', green: '#BCD9CE', maroon: '#6B2E35', carpet: '#4A4D52', grille: '#3A3C3F', mesh: '#9FA5AB',
  blue: '#2E4FA3', stool: '#6C7A8C', dark: '#2C3135', frame: '#E8E8E4',
};
const MOSAIC = ['#EDEDEA', '#EDEDEA', '#C9C8C3', '#C9C8C3', '#BDB5A6', '#A69C8E', '#B9B8A6', '#6E7074'];

export function build(ctx, kit) {
  const { THREE } = ctx;

  // ---------------------------------------------------------------- small helpers
  // vertical quad a -> b facing the side (nx, nz) points to (same winding rule as the kit's walls)
  function panel(ax, az, bx, bz, y0, y1, nx, nz, color, kind) {
    if (nx * -(bz - az) + nz * (bx - ax) < 0) [ax, az, bx, bz] = [bx, bz, ax, az];
    kit.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], [nx, 0, nz], color, kind);
  }
  const floorQuad = (x0, z0, x1, z1, y, color, kind) => kit.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], color, kind);
  // round rod p -> q (handrails)
  const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), q4 = new THREE.Quaternion();
  function rod(p, q, r, color) {
    dir.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    const len = dir.length();
    q4.setFromUnitVectors(up, dir.normalize());
    const g = new THREE.CylinderGeometry(r, r, len, 6, 1, true).applyQuaternion(q4).translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
    kit.add(g, color, { ao: [1, 1] });
  }
  // gallery guard: stainless mesh (two tinted layers), posts, maple cap rail
  function guard(ax, az, bx, bz, y) {
    const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, yaw = Math.atan2(uz, ux), n = Math.max(1, Math.round(len / 1.5));
    kit.glass(ax, az, bx, bz, { y: y + 0.05, h: 1.0, tint: C.mesh });
    kit.glass(ax - uz * 0.03, az + ux * 0.03, bx - uz * 0.03, bz + ux * 0.03, { y: y + 0.05, h: 1.0, tint: C.mesh, solid: false });
    kit.box((ax + bx) / 2, y + 1.05, (az + bz) / 2, len, 0.06, 0.12, C.maple, { yaw, kind: 'wood', ao: [1, 1], bottom: true });
    for (let i = 0; i <= n; i++) kit.box(ax + ux * len * (i / n), y, az + uz * len * (i / n), 0.05, 1.05, 0.05, C.steel, { ao: [0.9, 1], top: false });
  }
  // stepped clear-glass guard along a stair's open side, with steel handrails
  function stairGuard(x, z, yaw, n, rise, run, y0, side, w) {
    const fx = Math.sin(yaw), fz = -Math.cos(yaw), sx = -fz * side * w / 2, sz = fx * side * w / 2;   // sx/sz: to the open side
    for (let i = 0; i < n; i++) {
      const ax = x + sx + fx * run * i, az = z + sz + fz * run * i;
      kit.glass(ax, az, ax + fx * run, az + fz * run, { y: y0 + rise * (i + 1), h: 1.0, tint: '#CFE3E3' });
    }
    const top = y0 + rise * n;
    for (const k of [side, 0, -side]) {
      const ox = -fz * k * (w / 2 - 0.08), oz = fx * k * (w / 2 - 0.08);
      rod([x + ox, y0 + 0.95 + rise, z + oz], [x + ox + fx * run * n, top + 0.95, z + oz + fz * run * n], 0.022, C.steel);
    }
    // white stringer on the open side
    const ax = x + sx * 1.01, az = z + sz * 1.01, bx = ax + fx * run * n, bz = az + fz * run * n;
    const nx = sx, nz = sz, l = Math.hypot(nx, nz);
    const pts = [[ax, y0, az], [bx, top - rise, bz], [bx, top + 0.02, bz], [ax, y0 + rise + 0.02, az]];
    if (nx * -(bz - az) + nz * (bx - ax) < 0) pts.reverse();
    kit.quad(pts[0], pts[1], pts[2], pts[3], [nx / l, 0, nz / l], C.white, 'plain');
  }
  const door2 = (x, z, yaw, w = 1.9) => {                // wood double doors (thin box) with steel pulls
    kit.box(x, 0, z, w, 2.4, 0.08, C.wood, { yaw, kind: 'wood', ao: [0.85, 1] });
    kit.box(x, 2.4, z, w + 0.16, 0.08, 0.1, C.frame, { yaw, ao: [1, 1], bottom: true });
  };
  const sinY = Math.sin, cosY = Math.cos;
  function chairsAround(tx, tz, r, n, color, a0 = Math.PI / 4) {
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * Math.PI * 2, dx = cosY(a) * r, dz = sinY(a) * r;
      kit.chair(tx + dx, tz + dz, { yaw: Math.atan2(-dx, dz), color });
    }
  }
  function cafeTable(x, z, y = 0) {
    kit.cyl(x, y + 0.71, z, 0.45, 0.04, '#E6E3DC', { sides: 16, ao: [1, 1] });
    kit.cyl(x, y, z, 0.05, 0.71, '#3A3D40', { sides: 6 });
    kit.cyl(x, y, z, 0.28, 0.03, '#3A3D40', { sides: 12 });
    kit.collider.circle(x, z, 0.45, { y, h: 0.75 });
  }
  function barTable(x, z) {
    kit.cyl(x, 1.02, z, 0.38, 0.04, '#D8D4CC', { sides: 16, ao: [1, 1] });
    kit.cyl(x, 0, z, 0.04, 1.02, '#A9ADB0', { sides: 6 });
    kit.cyl(x, 0, z, 0.26, 0.03, '#A9ADB0', { sides: 12 });
    kit.collider.circle(x, z, 0.38, { y: 0, h: 1.06 });
    for (let i = 0; i < 3; i++) {                       // stools with blue-grey shells
      const a = 0.6 + i * 2.1, sx = x + cosY(a) * 0.62, sz = z + sinY(a) * 0.62;
      kit.cyl(sx, 0.72, sz, 0.21, 0.06, C.stool, { sides: 10, ao: [1, 1] });
      kit.box(sx + cosY(a) * 0.19, 0.78, sz + sinY(a) * 0.19, 0.38, 0.32, 0.04, C.stool, { yaw: Math.atan2(sinY(a), cosY(a)) + Math.PI / 2, ao: [1, 1], bottom: true });
      kit.cyl(sx, 0, sz, 0.025, 0.72, '#A9ADB0', { sides: 5 });
      kit.cyl(sx, 0.3, sz, 0.17, 0.02, '#A9ADB0', { sides: 10, r2: 0.17 });
    }
  }

  // ---------------------------------------------------------------- shells
  // Vestibule (9 x 5 m): walk-off grille, two round columns, glass doors front and back.
  kit.room({
    x0: X0, z0: ZS, x1: 4.5, z1: 0, h: 3.6, wall: C.white, floor: C.terrazzo, floorKind: 'stone', ceil: C.white,
    open: [{ side: 'back', at: 4.5, w: 8.6, h: 3.6 }], shared: ['back'],
    windows: [{ side: 'front', at: 4.5, w: 8.4, h: 2.9, y: 0.02, pane: 1.05 }],
  });
  floorQuad(-3.6, -2.4, 3.6, 0, 0.006, C.grille, 'carpet');
  for (const x of [-3.5, 3.5]) kit.column(x, -2.6, { h: 3.6, r: 0.3, color: C.white });
  kit.box(0, 2.92, -0.08, 8.6, 0.68, 0.1, C.frame, { ao: [1, 1], bottom: true });       // transom over the outer doors
  for (const x of [-2.1, 0, 2.1]) kit.box(x, 0, -0.06, 0.08, 2.92, 0.08, C.frame, { ao: [1, 1], top: false });
  kit.sign('EXIT', 0, 3.25, -0.14, { yaw: 0, w: 0.9, h: 0.3, bg: '#1E6B3A', glow: true });
  // inner glass wall with the open pair of doors in the middle
  for (const [a, b] of [[-4.3, -1.5], [1.5, 4.3]]) kit.glass(a, ZS, b, ZS, { y: 0, h: 3.4 });
  for (const x of [-4.35, -1.5, 1.5, 4.35]) kit.box(x, 0, ZS, 0.1, 3.4, 0.12, C.frame, { ao: [1, 1] });
  kit.box(0, 2.7, ZS, 3.0, 0.12, 0.12, C.frame, { ao: [1, 1], bottom: true });
  kit.box(0, 3.4, ZS, 8.8, 0.2, 0.14, C.frame, { ao: [1, 1], bottom: true });
  kit.sign('KLAUS ATRIUM', 0, 3.1, ZS + 0.09, { yaw: Math.PI, w: 2.2, h: 0.32, bg: C.white, fg: '#6E7378' });
  for (const x of [-2.5, 0, 2.5]) kit.light(x, -2.5, { y: 3.58, w: 0.5, d: 0.5 });

  // The atrium: three storeys, cream terrazzo, south glass on three levels.
  kit.room({
    x0: X0, z0: ZN, x1: X1, z1: ZS, h: H, wall: C.white, floor: C.terrazzo, floorKind: 'stone', ceil: '#EEEEEA',
    open: [{ side: 'front', at: 4.5, w: 8.6, h: 3.6 }], shared: ['front'],
    windows: [
      { side: 'front', at: 18.75, w: 19.3, h: 3.9, y: 0.05, pane: 1.5, rows: 2 },     // L1 storefront
      { side: 'front', at: 14.25, w: 28.2, h: 3.4, y: 5.25, pane: 1.375, rows: 2 },   // L2 band
      { side: 'front', at: 14.25, w: 28.2, h: 2.9, y: 9.5, pane: 1.375, rows: 2 },    // L3 band
      { side: 'left', at: 12, w: 22.6, h: 2.9, y: 9.5, pane: 1.4, rows: 2 },           // west glass box, above the bridge level
      { side: 'left', at: 18, w: 11.4, h: 3.0, y: 5.3, pane: 1.4, rows: 2 },
    ],
  });
  // white louvers across the upper bands (seen from inside as horizontal blades)
  for (const y of [6.95, 8.6, 11.0, 12.35]) kit.box(9.75, y, ZS - 0.06, 28.4, 0.08, 0.1, C.white, { ao: [1, 1], bottom: true });
  // floor storey lines on the south glass
  for (const [y, h] of [[4.1, 1.05], [8.7, 0.75]]) kit.box(9.75, y, ZS - 0.07, 28.4, h, 0.12, C.white, { ao: [0.95, 1], bottom: true });
  // three big round white columns along the south glass, full height
  for (const x of [7.2, 12.6, 18.0]) kit.column(x, ZS - 0.9, { h: H, r: 0.33, color: C.white });
  for (const x of [9.9, 15.3, 20.9]) {
    for (const dx of [-0.95, 0, 0.95]) kit.box(x + dx, 0, ZS - 0.06, 0.08, 2.4, 0.08, C.frame, { ao: [1, 1], top: false });
    kit.box(x, 2.36, ZS - 0.06, 1.98, 0.1, 0.08, C.frame, { ao: [1, 1], bottom: true });
    kit.box(x, 1.0, ZS - 0.1, 1.7, 0.06, 0.06, C.steel, { ao: [1, 1], bottom: true });
    kit.sign('EXIT ONLY', x, 2.62, ZS - 0.09, { yaw: 0, w: 1.0, h: 0.22, bg: C.white, fg: '#333' });
  }

  // Terrazzo: a grey band sweeping from the vestibule round the café floor, dark carpet under the café tables.
  {
    const cx = 22, cz = -2, r0 = 17.2, r1 = 17.8, n = 22, a0 = Math.PI * 0.98, a1 = Math.PI * 1.5;
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n;
      const P = (r, t) => [cx + cosY(t) * r, 0.004, cz + sinY(t) * r];
      const p = [P(r0, a), P(r1, a), P(r1, b), P(r0, b)];
      const ok = p.every(([x, , z]) => x > X0 && z < ZS && z > ZN);
      if (ok) kit.quad(p[0], p[3], p[2], p[1], [0, 1, 0], C.band, 'stone');
    }
    floorQuad(X0 + 0.01, -5.9, X1 - 0.01, -5.3, 0.004, C.band, 'stone');
  }
  floorQuad(4.2, -18.2, 17.6, -8.6, 0.006, C.carpet, 'carpet');

  // ---------------------------------------------------------------- pixel-mosaic north and east walls
  // ~1.5 x 1.2 m panels in a random checker; a few are punched windows into lit offices.
  {
    const lit = '#B7B09C';
    const rows = Math.round(H / 1.2), ph = H / rows;
    const pick = () => MOSAIC[Math.floor(kit.rand() * MOSAIC.length)];
    // north: x X0..X1 at z ZN
    const nc = 19, pwN = (X1 - X0) / nc;
    for (let i = 0; i < nc; i++) for (let j = 0; j < rows; j++) {
      const x0 = X0 + i * pwN + 0.02, x1 = x0 + pwN - 0.04, y0 = j * ph + 0.02, y1 = y0 + ph - 0.04;
      const win = j >= 4 && j % 4 !== 3 && kit.rand() < 0.16;
      panel(x0, ZN + 0.015, x1, ZN + 0.015, y0, y1, 0, 1, win ? lit : pick(), win ? 'light' : 'plain');
    }
    // east: z ZS..ZN at x X1
    const ec = 17, pwE = (ZS - ZN) / ec;
    for (let i = 0; i < ec; i++) for (let j = 0; j < rows; j++) {
      const z0 = ZN + i * pwE + 0.02, z1 = z0 + pwE - 0.04, y0 = j * ph + 0.02, y1 = y0 + ph - 0.04;
      const win = j >= 4 && j % 4 !== 3 && kit.rand() < 0.14;
      panel(X1 - 0.015, z0, X1 - 0.015, z1, y0, y1, -1, 0, win ? lit : pick(), win ? 'light' : 'plain');
    }
    // tall white pilasters on the east wall
    for (const z of [-11.5, -21.5]) kit.box(X1 - 0.2, 0, z, 0.4, H, 0.7, C.white, { ao: [0.85, 1], solid: true, walk: false });
  }

  // ---------------------------------------------------------------- upper floors
  // L2: west landing / study lounge (maroon carpet), north gallery, east gallery. L3: balcony and east gallery.
  const slab = (x0, z0, x1, z1, y, top, kind) => {
    kit.slab(x0, z0, x1, z1, { y, t: 0.45, color: C.silver, under: C.white });
    floorQuad(x0, z0, x1, z1, y + 0.008, top, kind);
  };
  slab(X0, ZN, 2, -18.6, L2, C.maroon, 'carpet');
  slab(2, ZN, X1, -24, L2, C.terrazzo, 'stone');
  slab(20, -24, X1, ZS, L2, C.terrazzo, 'stone');
  slab(9.72, ZN, X1, -25, L3, C.terrazzo, 'stone');
  slab(21, -25, X1, ZS, L3, C.terrazzo, 'stone');
  guard(2, -18.6, 2, -24, L2);
  guard(-1.7, -18.6, 2, -18.6, L2);
  guard(2, -24, 20, -24, L2);
  guard(20, -24, 20, ZS + 0.05, L2);
  guard(9.72, -25, 21, -25, L3);
  guard(9.72, -25, 9.72, -28.4, L3);
  guard(21, -25, 21, ZS + 0.05, L3);
  // L1 columns under the gallery edges, the white column under the L3 balcony (stands on L2)
  for (const [x, z] of [[1.6, -19], [4.6, -24.3], [13.9, -24.3], [20.3, -24.3], [20.3, -17], [20.3, -10.5]]) kit.column(x, z, { h: L2 - 0.45, r: 0.27, color: C.white });
  kit.column(10.6, -25.45, { y: L2, h: L3 - L2 - 0.4, r: 0.3, color: C.white });

  // The green glass "Cinderella" stair: up the west wall, rising north to the L2 lounge.
  {
    const n = 27, rise = L2 / n, run = 0.3, x = -3.1, z = -10.5;
    kit.stairs(x, z, { n, rise, run, w: 2.8, yaw: 0, color: C.green });
    stairGuard(x, z, 0, n, rise, run, 0, 1, 2.8);
  }
  // The white stair L2 -> L3 along the north wall, rising east to the balcony.
  {
    const n = 24, rise = (L3 - L2) / n, run = 0.28, x = 3, z = -29.2;
    kit.stairs(x, z, { y: L2, n, rise, run, w: 1.6, yaw: Math.PI / 2, color: '#E9E9E5' });
    stairGuard(x, z, Math.PI / 2, n, rise, run, L2, 1, 1.6);
  }

  // ---------------------------------------------------------------- L1: doors, the sign band, signs
  // north wall under the gallery: two wood double doors, a dark window into a meeting room, the mailroom recess
  door2(0.2, ZN + 0.05, 0);
  door2(12.6, ZN + 0.05, 0);
  kit.box(5.6, 0.9, ZN + 0.04, 2.6, 1.7, 0.06, '#33393E', { ao: [1, 1], bottom: true });
  kit.box(16.0, 0, ZN + 0.05, 1.6, 2.4, 0.1, '#3B3530', { ao: [0.8, 1] });                      // mailroom opening
  kit.box(16.0, 0.9, ZN + 0.12, 1.4, 1.2, 0.04, '#B08A62', { kind: 'tile', ao: [1, 1] });         // mail cubbies
  // the white sign band hung under the north gallery, brushed-metal letters
  kit.box(7.5, 3.25, -25.3, 17, 1.1, 0.3, C.white, { ao: [1, 1], bottom: true });
  kit.sign('CHRISTOPHER W. KLAUS', 9.2, 4.02, -25.14, { yaw: Math.PI, w: 5.6, h: 0.5, bg: C.white, fg: '#8D9399', font: '600 46px Georgia, "Times New Roman", serif' });
  kit.sign('ADVANCED COMPUTING BUILDING', 9.2, 3.55, -25.137, { yaw: Math.PI, w: 6.4, h: 0.55, bg: C.white, fg: '#8D9399', font: '600 50px Georgia, "Times New Roman", serif' });
  // east wall: doors to the labs, with the sign over them
  door2(X1 - 0.06, -14.5, -Math.PI / 2);
  kit.sign('TO RESTROOMS, LABS AND OFFICES', X1 - 0.08, 2.85, -14.5, { yaw: -Math.PI / 2, w: 2.8, h: 0.26, bg: '#3A3F44', fg: '#F2F2EE' });
  // west wall: side entrance (glass door) and the catering kitchen door under the lounge
  kit.box(X0 + 0.04, 0, -7.6, 1.8, 2.5, 0.06, '#3E4F5C', { yaw: Math.PI / 2, ao: [1, 1] });
  kit.sign('SIDE ENTRANCE', X0 + 0.09, 2.8, -7.6, { yaw: Math.PI / 2, w: 1.6, h: 0.24, bg: '#3A3F44', fg: '#F2F2EE' });
  door2(X0 + 0.06, -25.5, Math.PI / 2, 1.8);
  kit.sign('TO CATERING KITCHEN', X0 + 0.09, 2.8, -25.5, { yaw: Math.PI / 2, w: 2.0, h: 0.24, bg: '#3A3F44', fg: '#F2F2EE' });
  // upper-floor office doors off the galleries
  for (const [z, y] of [[-13.2, L2], [-19, L2], [-13.2, L3], [-19, L3]]) kit.box(X1 - 0.06, y, z, 1.0, 2.3, 0.08, C.wood, { yaw: -Math.PI / 2, kind: 'wood', ao: [0.85, 1] });
  for (const x of [13, 18]) kit.box(x, L2, ZN + 0.05, 1.0, 2.3, 0.08, C.wood, { kind: 'wood', ao: [0.85, 1] });
  kit.box(16, L3, ZN + 0.05, 1.0, 2.3, 0.08, C.wood, { kind: 'wood', ao: [0.85, 1] });
  kit.sign('TO BINARY BRIDGE', 16, L3 + 2.75, ZN + 0.06, { yaw: Math.PI, w: 2.6, h: 0.26, bg: '#3A3F44', fg: '#F2F2EE' });
  kit.sign('LEVEL 2', -0.8, L2 + 2.7, ZN + 0.06, { yaw: Math.PI, w: 1.2, h: 0.24, bg: '#3A3F44', fg: '#F2F2EE' });

  // ---------------------------------------------------------------- furniture
  // café tables with royal-blue chairs on the carpet inset, bar tables with stools in front of the sign band
  for (const [x, z] of [[6.6, -10.6], [10.9, -10.6], [15.2, -10.6], [6.6, -15.6], [10.9, -15.6], [15.2, -15.6]]) {
    cafeTable(x, z);
    chairsAround(x, z, 0.85, 4, C.blue);
  }
  for (const [x, z] of [[3.6, -21.6], [8.4, -21.6], [14.6, -21.6]]) barTable(x, z);
  // bins, a planter, an upholstered bench by the east doors
  for (const [x, z] of [[5.0, -23.6], [17.0, -23.6], [7.9, -6.4]]) kit.cyl(x, 0, z, 0.22, 0.85, '#7D858C', { sides: 10, solid: true });
  kit.cyl(19.3, 0, -26.4, 0.3, 0.55, '#B8BCC0', { sides: 12, solid: true });
  kit.cyl(19.3, 0.55, -26.4, 0.5, 1.0, '#3E6B45', { sides: 7, r2: 0.25 });
  kit.box(X1 - 0.6, 0, -18.6, 0.6, 0.45, 1.8, '#5E6A57', { solid: true });
  // L2 lounge: tables and chairs on the maroon carpet, armchairs facing the atrium
  for (const [x, z] of [[-2.6, -22], [-2.6, -26.6]]) {
    kit.table(x, z, { y: L2, w: 1.4, d: 0.9, top: '#D9B27C' });
    for (const s of [-1, 1]) for (const t of [-0.35, 0.35]) kit.chair(x + t, z + s * 0.7, { y: L2, yaw: s > 0 ? 0 : Math.PI, color: '#3C4048' });
  }
  for (const z of [-20.3, -22.6]) {
    kit.box(1.0, L2, z, 0.85, 0.42, 0.85, '#5A6170', { ao: [0.8, 1] });
    kit.box(0.6, L2, z, 0.18, 0.8, 0.85, '#5A6170', { ao: [0.85, 1] });
  }
  // L2 north gallery: a bench under the white stair; L3: high counter with stools along the balcony guard
  kit.box(15.5, L2, -29.4, 2.4, 0.45, 0.5, '#7A8189', { solid: true });
  for (const x of [13.2, 15.0, 17.6, 19.4]) {               // armchairs on the L3 balcony, facing the atrium
    kit.box(x, L3, -26.2, 0.85, 0.42, 0.8, '#7C8794', { ao: [0.8, 1] });
    kit.box(x, L3, -26.55, 0.85, 0.8, 0.16, '#7C8794', { ao: [0.85, 1] });
  }
  kit.cyl(16.3, L3, -26.2, 0.3, 0.45, '#D9B27C', { sides: 12, kind: 'wood', solid: true });

  // ---------------------------------------------------------------- lights
  for (let x = -1.5; x <= 22; x += 4.7) for (let z = -7.5; z >= -28.5; z -= 4.2) kit.light(x, z, { y: H - 0.02, w: 1.2, d: 1.2 });
  const down = (x, z, y) => kit.light(x, z, { y, w: 0.28, d: 0.28, color: '#FFF4DE' });
  for (let x = 3.5; x <= 23; x += 3) down(x, -27, L2 - 0.47);
  for (let z = -20.5; z >= -28.5; z -= 2.7) for (const x of [-3, 0.5]) down(x, z, L2 - 0.47);
  for (let z = -7; z >= -22; z -= 3) down(22, z, L2 - 0.47);
  for (let z = -7; z >= -24; z -= 3) down(22.5, z, L3 - 0.47);
  for (let x = 11.5; x <= 23; x += 3) down(x, -27.5, L3 - 0.47);
}
