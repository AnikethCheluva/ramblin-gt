// John Lewis Student Center, inside (research/interiors/student_center.md). You come in by the main east doors off
// the Campanile plaza into the Level 1 lobby; the navy grand stair rises west through a three-storey stair hall to
// Level 2: the Dixon Entrance Hall, the John Lewis mural with its blue booths, the "ANSWER" mural and ottomans, the
// Information Desk, Burdell's, DePoe Eye Center, the east glass lounge over the main door and the Dining Hub (counters
// round a central block under a navy soffit). A second flight climbs to a Level 3 landing. 1970s concrete joist ceilings.
// Local frame (kit): origin = the main door threshold, -z = west (into the building), +x = north. World = (-119.7 + z,
// 72 - x): x 51 is the Wenn north wall, z -38.8 its west wall.
import * as THREE from 'three';

export const meta = {
  key: 'student_center',
  name: 'Student Center',
  landmark: 'student_center',
  doors: [{ x: -119.7, z: 72.0, yaw: Math.PI / 2, label: 'Enter the John Lewis Student Center' }],
  spawn: { x: 2.0, y: 0, z: -7.6, yaw: -0.12 },
  exits: [{ x: 0, z: -1.0, r: 1.5, label: 'Leave the Student Center' }],
  camDist: 4.2,
};

// ------------------------------------------------ plan (local metres)
const E = -0.4, W = -38.8, N = 51, S = -10;        // inner faces: east glass, west, north (L2), south
const N1 = 10, W1 = -21;                            // Level 1 lobby: north and west walls
const L2 = 4.8, L3 = 9.6, SLAB = 0.1, JD = 0.5;     // floor levels; slab and joist depth (1970s pan joists)
const C1 = L2 - SLAB - JD, C2 = L3 - SLAB - JD;     // clear heights to the joists: 4.2, 9.0
const ROOF = L3 + 4.7, C3 = ROOF - JD;              // atrium roof slab underside 14.3, joists to 13.8
const R = L2 / 27;                                  // riser (both stairs: 27 risers per storey)
const S1 = { x0: -4.8, x1: 0.8, z0: -7.9, run: 0.34 };   // L1 -> L2 grand stair, rising west
S1.za = S1.z0 - 5 * S1.run;                          // 5 steps, then a 1.4 m landing (uzun2), then 22 steps
S1.z1 = S1.za - 1.4 - 22 * S1.run;                   // -18.48
const AT = { x0: -5, x1: 8.5, z0: -24.5, z1: -8 };   // the stair hall: open from L2 to the roof
const S2 = { x: 3.8, w: 5.6, z0: -24.0 };            // L2 -> L3 stair, rising east (6 steps, landing, 21 steps)
const LD = { x0: 1.0, x1: 8.5, z0: -14.3, z1: -8.0 }; // L3 landing

const C = {
  terrazzo: '#D9D4CA', conc: '#C9C6C0', ceil: '#E6E2DA', wall: '#E9E5DC', navy: '#1E2436', navy2: '#2B3550',
  soffit: '#1F3F78', oak: '#B98455', column: '#B8B4AA', blue: '#3D7FC9', cushion: '#5C5F66', booth: '#C9A77A',
  chrome: '#B9BDC2', white: '#F2F0EA', black: '#1C1C1E', gold: '#B3A369', stool: '#E2B33A', tread: '#D6D1C6',
  sofa: '#4A4D52', leather: '#4C4542', steel: '#9DA2A8',
};

export function build(ctx, kit) {
  const { box, cyl, wall, slab } = kit;

  // ------------------------------------------------ helpers
  // (signs: the kit's 1024 px atlas packs rows greedily and is full; 3.5:1 signs pack three to a row)
  // Quad with its winding fixed to face n (corners in order round the quad).
  const face = (a, b, c, d, n, color, kind) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * n[0] + cy * n[1] + cz * n[2] < 0) kit.quad(d, c, b, a, n, color, kind);
    else kit.quad(a, b, c, d, n, color, kind);
  };
  // Ceiling: slab underside at y with E-W pan joists (0.91 m centres, JD deep) and a camera ceiling at their bottom.
  const ceiling = (x0, z0, x1, z1, y) => {
    face([x0, y - 0.015, z0], [x1, y - 0.015, z0], [x1, y - 0.015, z1], [x0, y - 0.015, z1], [0, -1, 0], C.ceil);
    for (let k = Math.ceil(x0 / 0.91 + 0.2); k * 0.91 < x1 - 0.15; k++) box(k * 0.91, y - JD, (z0 + z1) / 2, 0.2, JD, z1 - z0 - 0.02, C.ceil, { top: false, ao: [0.86, 1] });
    kit.ceiling(x0, z0, x1, z1, y - JD);
  };
  // A bar from a to b ([x, y, z]), w wide and h tall (any slope in the y-z or y-x plane).
  const bar = (a, b, w, h, color) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
    const g = new THREE.BoxGeometry(w, h, L).rotateX(Math.atan2(-dy, Math.hypot(dx, dz))).rotateY(Math.atan2(dx, dz));
    kit.add(g, color, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, ao: [1, 1] });
  };
  // Cable rail from a to b ([x, y, z] = walking surface at each end): navy flat-bar posts, oak cap, steel cables.
  const cableRail = (a, b, collide = true) => {
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / 1.4));
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
      box(x, y, z, 0.06, 1.02, 0.06, C.navy, { ao: [0.9, 1], bottom: false });
    }
    const up = (p, h) => [p[0], p[1] + h, p[2]];
    bar(up(a, 1.05), up(b, 1.05), 0.09, 0.05, C.oak);
    for (const h of [0.22, 0.44, 0.66, 0.86]) bar(up(a, h), up(b, h), 0.015, 0.015, C.chrome);
    if (collide) kit.collider.box((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, Math.max(Math.abs(b[0] - a[0]), 0.12), Math.max(Math.abs(b[2] - a[2]), 0.12), { y: Math.min(a[1], b[1]), h: Math.abs(b[1] - a[1]) + 1.1, walk: false });
  };
  // Oak panels in big offset rectangles on a navy wall (wall face at line a -> b, facing n).
  const oakWall = (ax, az, bx, bz, y0, y1, n) => {
    const L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, yaw = Math.atan2(tz, tx);
    face([ax + n[0] * 0.01, y0, az + n[2] * 0.01], [bx + n[0] * 0.01, y0, bz + n[2] * 0.01], [bx + n[0] * 0.01, y1, bz + n[2] * 0.01], [ax + n[0] * 0.01, y1, az + n[2] * 0.01], n, C.navy);
    const rows = Math.max(1, Math.round((y1 - y0) / 1.25)), rh = (y1 - y0) / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 1.3 - 0.4;
      for (let u = off; u < L; u += 2.6) {
        const u0 = Math.max(0.05, u + 0.04), u1 = Math.min(L - 0.05, u + 2.56);
        if (u1 - u0 < 0.4) continue;
        const m = (u0 + u1) / 2;
        box(ax + tx * m + n[0] * 0.03, y0 + r * rh + 0.04, az + tz * m + n[2] * 0.03, u1 - u0, rh - 0.08, 0.04, C.oak, { yaw, kind: 'wood', ao: [0.92, 1], bottom: false });
      }
    }
  };
  const heading = (nx, nz) => Math.atan2(nx, -nz);   // sign yaw for a face whose outward normal is (nx, nz)
  const sofa = (x, z, fx, fz, len, y, color = C.sofa) => {   // sitter faces (fx, fz)
    const yaw = Math.atan2(fx, -fz);
    box(x + fx * 0.05, y, z + fz * 0.05, len, 0.42, 0.85, color, { yaw: yaw, ao: [0.75, 1] });
    box(x - fx * 0.38, y, z - fz * 0.38, len, 0.85, 0.22, color, { yaw: yaw, ao: [0.75, 1] });
    for (const s of [-1, 1]) box(x + Math.cos(yaw) * s * (len / 2 + 0.1), y, z + Math.sin(yaw) * s * (len / 2 + 0.1), 0.2, 0.62, 0.95, color, { yaw: yaw, ao: [0.75, 1] });
    kit.collider.box(x, z, Math.abs(Math.cos(yaw)) * (len + 0.4) + Math.abs(Math.sin(yaw)) * 0.95, Math.abs(Math.sin(yaw)) * (len + 0.4) + Math.abs(Math.cos(yaw)) * 0.95, { y, h: 0.85, walk: false });
  };
  const ottoman = (x, z, y, r = 0.42, color = C.leather) => cyl(x, y, z, r, 0.45, color, { sides: 14, ao: [0.7, 1], solid: true });
  const pendant = (x, z, yTop, drop, r = 0.17) => {   // white cylinder pendant on a cord
    box(x, yTop - drop + 0.4, z, 0.015, drop - 0.4, 0.015, C.black, { ao: [1, 1] });
    cyl(x, yTop - drop, z, r, 0.4, C.white, { sides: 10, ao: [0.9, 1] });
    kit.light(x, z, { y: yTop - drop - 0.005, w: r * 1.5, d: r * 1.5 });
  };
  const linear = (x, z, y, len, alongX) => {           // linear LED pendant
    box(x, y, z, alongX ? len : 0.1, 0.07, alongX ? 0.1 : len, '#2A2D33', { ao: [1, 1] });
    kit.light(x, z, { y: y - 0.005, w: alongX ? len - 0.05 : 0.07, d: alongX ? 0.07 : len - 0.05, color: '#FFF4E0' });
  };
  const column = (x, z, y0, y1) => kit.column(x, z, { y: y0, h: y1 - y0, r: 0.42, sides: 4, color: C.column, kind: 'stone' });

  // ------------------------------------------------ murals: one canvas, one extra mesh (lit like everything else)
  const cv = document.createElement('canvas');
  cv.width = 2048; cv.height = 1024;
  paintMurals(cv.getContext('2d'));
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mp = [], mn = [], mu = [];
  // Mural centred at (cx, cz), w wide, from y0 to y1, facing (nx, nz); r = canvas rect [x, y, w, h] in px.
  const mural = (cx, cz, w, y0, y1, nx, nz, r) => {
    const rx = nz, rz = -nx, h = w / 2;            // viewer's right
    const a = [cx - rx * h, cz - rz * h], b = [cx + rx * h, cz + rz * h];
    const u0 = r[0] / 2048, u1 = (r[0] + r[2]) / 2048, v1 = 1 - r[1] / 1024, v0 = 1 - (r[1] + r[3]) / 1024;
    const P = [[a[0], y0, a[1], u0, v0], [b[0], y0, b[1], u1, v0], [b[0], y1, b[1], u1, v1], [a[0], y1, a[1], u0, v1]];
    for (const i of [0, 1, 2, 0, 2, 3]) { mp.push(P[i][0], P[i][1], P[i][2]); mn.push(nx, 0, nz); mu.push(P[i][3], P[i][4]); }
  };
  const MJL = [0, 0, 1536, 512], MANS = [0, 512, 1280, 512], MSTU = [1280, 512, 768, 512], MHEX = [1536, 0, 512, 512];

  // ================================================ LEVEL 1: east doors, vestibule, lobby, grand stair
  slab(S, W1, N1, E, { y: 0, t: 0.3, color: C.terrazzo, kind: 'stone' });
  // A window in a wall's opening: 4 mm behind the wall's face and 1 cm larger all round, so nothing shows between the two.
  const pane = (ax, az, bx, bz, o) => {
    const x = ax < bx ? 0.01 : 0, z = az < bz ? 0.01 : 0;
    kit.window(ax - x, az - z, bx + x, bz + z, { ...o, y: o.y - 0.01, h: o.h + 0.02 });
  };
  // east: the recessed glass wall of the porch (x -8..8), brick piers beyond; two door pairs at x -1.9..1.9
  wall(S, E + 0.15, N1, E + 0.15, { h: L2, t: 0.3, color: C.wall, open: [{ at: 10, w: 16, h: C1 }] });
  kit.collider.box(0, E + 0.15, 16, 0.3, { y: -1, h: L2 + 1, walk: false });
  pane(-8, E + 0.004, 8, E + 0.004, { y: 0, h: C1, pane: 1.6, rows: 2, face: [0, -1] });
  for (const x of [-1.9, -0.95, 0, 0.95, 1.9]) box(x, 0, E - 0.06, 0.09, 2.45, 0.06, C.black, { ao: [1, 1], bottom: false });
  box(0, 2.45, E - 0.06, 3.9, 0.09, 0.06, C.black, { ao: [1, 1] });
  for (const x of [-1.45, -0.5, 0.5, 1.45]) box(x, 1.0, E - 0.1, 0.04, 0.04, 0.5, C.chrome, { ao: [1, 1] });   // pulls
  // vestibule: glass sides, inner door set, low ceiling, mat
  for (const x of [-2.5, 2.5]) kit.glass(x, E, x, -3.6, { h: 2.9 });
  kit.glass(-2.5, -3.6, -1.6, -3.6, { h: 2.45 }); kit.glass(1.6, -3.6, 2.5, -3.6, { h: 2.45 });
  box(0, 2.45, -3.6, 5.1, 0.45, 0.14, C.black, { ao: [1, 1] });
  for (const x of [-2.5, -1.6, 1.6, 2.5]) box(x, 0, -3.6, 0.08, 2.45, 0.1, C.black, { ao: [1, 1], bottom: false });
  box(0, 2.9, -2.0, 5.1, 0.12, 3.3, C.white, { ao: [1, 1] });
  kit.ceiling(-2.5, -3.6, 2.5, E, 2.9);
  kit.light(0, -2.0, { y: 2.89, w: 0.8, d: 0.8 });
  box(0, 0, -2.0, 4.7, 0.012, 3.0, '#2A2C30', { kind: 'carpet', ao: [1, 1] });
  kit.sign('EXIT', 0, 2.7, -3.69, { yaw: 0, w: 0.56, h: 0.2, bg: '#1E6B3A', glow: true });
  // north wall: restrooms, elevator, the Tech Rec doors
  wall(N1 + 0.15, W1, N1 + 0.15, E, { h: L2 - 0.01, t: 0.3, color: C.wall });
  box(N1 - 0.03, 0, -6.6, 0.06, 2.3, 1.0, C.oak, { kind: 'wood', ao: [0.9, 1], bottom: false });
  box(N1 - 0.03, 0, -8.0, 0.06, 2.3, 1.0, C.oak, { kind: 'wood', ao: [0.9, 1], bottom: false });
  box(N1 - 0.04, 0, -10.8, 0.08, 2.4, 1.3, C.steel, { ao: [0.95, 1.05], bottom: false });
  box(N1 - 0.03, 0, -10.8, 0.06, 2.6, 1.6, C.navy, { ao: [0.9, 1], bottom: false });
  kit.sign('Restrooms  ·  Elevator', N1 - 0.07, 2.85, -8.9, { yaw: -Math.PI / 2, w: 2.4, h: 0.5, bg: C.navy, fg: '#FFFFFF' });
  box(N1 - 0.05, 0, -15.6, 0.1, 2.7, 3.2, '#12151C', { ao: [0.9, 1], bottom: false });
  for (const z of [-14.0, -15.6, -17.2]) box(N1 - 0.1, 0, z, 0.06, 2.7, 0.08, C.black, { ao: [1, 1], bottom: false });
  kit.sign('TECH REC', N1 - 0.07, 3.3, -15.6, { yaw: -Math.PI / 2, w: 2.1, h: 0.6, bg: C.navy, fg: C.gold, glow: true });
  // south wall: package lockers, post office window, vending
  wall(S - 0.15, W1, S - 0.15, E, { h: L2, t: 0.3, color: C.wall });
  box(S + 0.25, 0, -7.6, 0.5, 2.1, 4.8, '#C7CBD0', { kind: 'tile', ao: [0.85, 1], solid: true, walk: false });
  kit.sign('Package Lockers', S + 0.03, 2.75, -7.6, { yaw: Math.PI / 2, w: 1.75, h: 0.5, bg: C.navy, fg: '#FFFFFF' });
  oakWall(S, -11.6, S, -17.6, 0, C1, [1, 0, 0]);
  box(S + 0.06, 0.95, -14.6, 0.08, 1.35, 2.6, '#AEB4BA', { ao: [0.9, 1.05] });                // roller shutter
  box(S + 0.3, 0, -14.6, 0.6, 1.0, 3.0, C.navy2, { solid: true, ao: [0.8, 1] });
  box(S + 0.3, 1.0, -14.6, 0.7, 0.05, 3.1, C.white, { ao: [1, 1] });
  kit.sign('Post Office', S + 0.08, 2.75, -14.6, { yaw: Math.PI / 2, w: 1.75, h: 0.5, bg: C.white, fg: C.navy });
  for (const z of [-19.0, -20.1]) {
    box(S + 0.45, 0, z, 0.85, 1.9, 1.0, '#2A2F3A', { solid: true, walk: false, ao: [0.8, 1] });
    box(S + 0.88, 0.5, z, 0.02, 1.25, 0.8, '#8FB4D8', { kind: 'light', ao: [1, 1] });
  }
  // west wall: oak panels, Piedmont Room
  wall(S, W1 - 0.15, N1, W1 - 0.15, { h: L2 - 0.01, t: 0.3, color: C.wall });
  oakWall(S, W1, -5.2, W1, 0, C1, [0, 0, 1]);
  box(-7.6, 0, W1 + 0.03, 1.9, 2.4, 0.06, '#7E5A3A', { kind: 'wood', ao: [0.9, 1], bottom: false });
  kit.sign('Piedmont Room', -7.6, 2.85, W1 + 0.07, { yaw: Math.PI, w: 1.75, h: 0.5, bg: C.navy, fg: '#FFFFFF' });
  // the honeycomb panel by the Tech Rec corridor
  mural(N1 - 0.02, -3.2, 3.6, 0.3, 3.9, -1, 0, MHEX);
  // grand stair: light treads with black nosings, navy stringer walls, cable rails, a steel rail up the middle
  const xm1 = (S1.x0 + S1.x1) / 2, w1 = S1.x1 - S1.x0, zb = S1.za - 1.4;
  kit.stairs(xm1, S1.z0, { w: w1, n: 5, rise: R, run: S1.run, yaw: 0, color: C.tread, kind: 'stone' });
  box(xm1, 0, S1.za - 0.7, w1, 5 * R, 1.4, C.tread, { kind: 'stone', solid: true, ao: [0.9, 1] });
  kit.stairs(xm1, zb, { y: 5 * R, w: w1, n: 22, rise: R, run: S1.run, yaw: 0, color: C.tread, kind: 'stone' });
  box(xm1, 0, (zb + S1.z1) / 2, w1, 5 * R, zb - S1.z1, C.navy, { top: false, ao: [0.9, 1] });   // under flight 2
  face([S1.x0, 0, S1.z1 - 0.01], [S1.x1, 0, S1.z1 - 0.01], [S1.x1, L2 - SLAB - 0.02, S1.z1 - 0.01], [S1.x0, L2 - SLAB - 0.02, S1.z1 - 0.01], [0, 0, -1], C.navy);   // its back
  for (let i = 0; i < 27; i++) box(xm1, R * (i + 1), S1.z0 - S1.run * i - (i >= 5 ? 1.4 : 0) - 0.05, w1, 0.012, 0.09, C.black, { ao: [1, 1], bottom: false });
  // the rail / stringer line: flight 1, landing, flight 2 ([z, y] of the walking line)
  const PL = [[S1.z0 - 0.15, R], [S1.za, 5 * R], [zb, 5 * R], [S1.z1, L2]];
  for (const [x, s] of [[S1.x0 - 0.03, -1], [S1.x1 + 0.03, 1]]) {
    for (let i = 0; i < 3; i++) {
      const [za, ya] = PL[i], [zc, yc] = PL[i + 1], z0 = i ? za : S1.z0, y0 = i ? ya + 0.25 : R + 0.25;
      face([x, 0, z0], [x, 0, zc], [x, yc + (i === 2 ? 0.02 : 0.25), zc], [x, y0, z0], [s, 0, 0], C.navy);
      cableRail([x - s * 0.05, ya, za], [x - s * 0.05, yc, zc], false);
    }
    kit.collider.box(x, (S1.z0 + S1.z1) / 2, 0.1, S1.z0 - S1.z1, { y: 0, h: L2 + 1.1, walk: false });
  }
  {
    const P = [[S1.z0 - 0.4, R], [S1.za, 5 * R], [zb, 5 * R], [S1.z1 + 0.4, L2 - R]];
    for (let i = 0; i < 4; i++) box(xm1, P[i][1], P[i][0], 0.05, 0.9, 0.05, C.chrome, { ao: [1, 1], bottom: false });
    for (let i = 0; i < 3; i++) bar([xm1, P[i][1] + 0.9, P[i][0]], [xm1, P[i + 1][1] + 0.9, P[i + 1][0]], 0.05, 0.05, C.chrome);
    kit.collider.box(xm1, (S1.z0 + S1.z1) / 2, 0.1, S1.z0 - S1.z1 - 0.8, { y: 0, h: L2 + 1, walk: false });
  }
  // lobby furniture: bench at the stair foot, lounge chairs by the glass, a rug
  box(4.0, 0, -9.0, 0.6, 0.45, 2.6, '#6F7378', { solid: true, ao: [0.75, 1] });
  box(5.6, 0, -3.6, 3.6, 0.01, 4.2, C.navy2, { kind: 'carpet', ao: [1, 1] });
  sofa(5.6, -5.0, 0, 1, 2.2, 0); sofa(7.6, -2.6, -1, 0, 1.8, 0);
  box(5.4, 0, -3.0, 1.1, 0.4, 0.7, C.white, { solid: true, ao: [0.8, 1] });
  // blade sign at the stair foot
  box(-2.0, 3.6 + 0.3, -6.6, 0.02, C1 - 3.9, 0.02, C.black, { ao: [1, 1] });
  box(-2.0, 3.32, -6.62, 2.7, 0.56, 0.03, C.white, { ao: [1, 1] });
  kit.sign('Dining Hub  ·  Information Desk', -2.0, 3.6, -6.6 + 0.02, { yaw: Math.PI, w: 2.6, h: 0.5, bg: C.white, fg: C.navy });
  // L1 ceiling (under the L2 slab) round the stair void, pendants
  ceiling(S, W1, S1.x0, E, L2 - SLAB);
  ceiling(S1.x1, W1, N1, E, L2 - SLAB);
  ceiling(S1.x0, W1, S1.x1, S1.z1, L2 - SLAB);
  ceiling(S1.x0, S1.z0, S1.x1, E, L2 - SLAB);
  for (const x of [-7.5, 5.5]) for (const z of [-5.5, -10.5, -15.5, -19.5]) pendant(x, z, C1, 0.9);
  column(S1.x0 - 0.5, S1.z0 + 0.1, 0, ROOF);

  // ================================================ LEVEL 2
  // floor slabs round the stair void (they are the lobby's ceiling too)
  for (const [x0, z0, x1, z1] of [[S, W, S1.x0, E], [S1.x1, W, N, E], [S1.x0, W, S1.x1, S1.z1], [S1.x0, S1.z0, S1.x1, E]]) {
    slab(x0, z0, x1, z1, { y: L2, t: SLAB, color: C.conc, kind: 'stone' });
  }
  for (const [a, b] of [[[S1.x0, L2, S1.z0], [S1.x0, L2, S1.z1]], [[S1.x1, L2, S1.z0], [S1.x1, L2, S1.z1]], [[S1.x0, L2, S1.z0], [S1.x1, L2, S1.z0]]]) cableRail(a, b);
  // perimeter
  const H2 = L3 - SLAB - L2;
  wall(S, E + 0.15, N, E + 0.15, { y: L2, h: H2, t: 0.3, color: C.wall, open: [{ at: 13, w: 26, h: C2 - L2 - 0.1, y: 0.1 }, { at: 30, w: 7, h: 2.8, y: 0.9 }, { at: 42, w: 7, h: 2.8, y: 0.9 }, { at: 54.5, w: 13, h: C2 - L2 - 0.1, y: 0.1 }] });
  kit.collider.box(20.5, E + 0.15, 61, 0.3, { y: L2 - 1, h: H2 + 1, walk: false });
  pane(S, E + 0.004, 16, E + 0.004, { y: L2 + 0.1, h: C2 - L2 - 0.1, pane: 1.5, rows: 2, face: [0, -1] });
  pane(16.5, E + 0.004, 23.5, E + 0.004, { y: L2 + 0.9, h: 2.8, pane: 1.2, face: [0, -1] });
  pane(28.5, E + 0.004, 35.5, E + 0.004, { y: L2 + 0.9, h: 2.8, pane: 1.2, face: [0, -1] });
  pane(38, E + 0.004, N, E + 0.004, { y: L2 + 0.1, h: C2 - L2 - 0.1, pane: 1.5, rows: 2, face: [0, -1] });
  wall(N + 0.15, W, N + 0.15, E, { y: L2, h: H2, t: 0.3, color: C.wall, open: [{ at: 4.5, w: 5, h: 2.8, y: 0.9 }, { at: 12.5, w: 4, h: 3.0, y: 0 }, { at: 26.5, w: 8, h: 2.8, y: 0.9 }] });
  kit.collider.box(N + 0.15, (W + E) / 2, 0.3, E - W, { y: L2 - 1, h: H2 + 1, walk: false });
  pane(N + 0.004, W + 2, N + 0.004, W + 7, { y: L2 + 0.9, h: 2.8, pane: 1.25, face: [-1, 0] });
  pane(N + 0.004, W + 10.5, N + 0.004, W + 14.5, { y: L2, h: 3.0, pane: 1.0, face: [-1, 0] });   // north doors
  pane(N + 0.004, W + 22.5, N + 0.004, W + 30.5, { y: L2 + 0.9, h: 2.8, pane: 1.25, face: [-1, 0] });
  for (const z of [W + 11.5, W + 12.5, W + 13.5]) box(N - 0.06, L2, z, 0.06, 2.45, 0.08, C.black, { ao: [1, 1], bottom: false });
  wall(S, W - 0.15, N, W - 0.15, { y: L2, h: H2, t: 0.3, color: C.wall, open: [{ at: 12, w: 6, h: 3.2, y: 0 }] });
  kit.collider.box(2, W - 0.15, 6, 0.3, { y: L2 - 1, h: H2 + 1, walk: false });
  pane(-1, W - 0.004, 5, W - 0.004, { y: L2, h: 3.2, pane: 1.0, face: [0, 1] });                // Dixon entrance doors
  for (const x of [0, 1, 2, 3, 4]) box(x, L2, W + 0.06, 0.08, 2.5, 0.06, C.black, { ao: [1, 1], bottom: false });
  box(2, L2 + 2.5, W + 0.06, 6, 0.1, 0.06, C.black, { ao: [1, 1] });
  kit.sign('Dixon Entrance Hall', 2, L2 + 3.75, W + 0.04, { yaw: Math.PI, w: 2.6, h: 0.5, bg: C.navy, fg: '#FFFFFF' });
  wall(S - 0.15, W, S - 0.15, E, { y: L2, h: H2, t: 0.3, color: C.wall });
  ceiling(S, W, AT.x0, E, L3 - SLAB);
  ceiling(AT.x1, W, N, E, L3 - SLAB);
  ceiling(AT.x0, W, AT.x1, AT.z0, L3 - SLAB);
  ceiling(AT.x0, AT.z1, AT.x1, E, L3 - SLAB);
  // white ducts and linear pendants
  for (const [z, x0, x1] of [[-2.6, S + 0.5, N - 0.5], [-33.6, S + 0.5, N - 0.5]]) {
    kit.add(new THREE.CylinderGeometry(0.28, 0.28, x1 - x0, 10, 1, true).rotateZ(Math.PI / 2), C.white, { x: (x0 + x1) / 2, y: C2 - 0.45, z, ao: [0.85, 1] });
  }
  for (const x of [18, 24, 30, 36, 42, 48]) { linear(x, -5.4, C2 - 0.8, 3.2, true); linear(x, -33.4, C2 - 0.8, 3.2, true); }
  for (const z of [-12, -19, -26]) linear(47.8, z, C2 - 0.8, 3.2, false);
  for (const x of [-7.5, -2]) for (const z of [-28, -34]) linear(x, z, C2 - 0.8, 3.2, false);
  for (const x of [-7.5, 2.5, 9.5, 13.5]) pendant(x, -3.8, C2, 1.3, 0.2);
  for (const z of [-13, -19]) pendant(-7.5, z, C2, 1.3, 0.2);
  for (const [x, z] of [[21.5, -4.0], [30.5, -4.0], [39.5, -4.0], [21.5, -36.2], [39.5, -36.2], [AT.x0 - 0.3, AT.z0 - 0.3], [AT.x1 + 0.3, AT.z0 - 0.3]]) column(x, z, L2, C2);

  // ---- east glass lounge over the main door, the "ANSWER" mural on the south wall with its ottomans
  box(-3.6, L2, -4.0, 6.0, 0.012, 4.0, C.navy2, { kind: 'carpet', ao: [1, 1] });
  sofa(-3.6, -1.7, 0, -1, 2.4, L2); sofa(-3.6, -6.5, 0, 1, 2.4, L2, '#6A6E74');
  box(-3.6, L2, -4.1, 1.4, 0.38, 0.8, C.white, { solid: true, ao: [0.8, 1] });
  mural(S + 0.02, -6.3, 10, L2 + 0.2, L2 + 4.1, 1, 0, MANS);
  for (const z of [-3.3, -5.3, -7.3, -9.3]) ottoman(S + 1.6, z, L2);
  // hanging blade sign seen from the lounge
  box(2.2, L2 + 3.25 + 0.55, -3.0, 0.02, C2 - L2 - 3.8, 0.02, C.black, { ao: [1, 1] });
  box(2.2, L2 + 3.25, -3.02, 0.03, 0.56, 2.9, C.white, { ao: [1, 1] });
  kit.sign('Information Desk  ·  DePoe Eye Center', 2.2 + 0.03, L2 + 3.53, -3.02, { yaw: Math.PI / 2, w: 2.6, h: 0.5, bg: C.white, fg: C.navy });

  // ---- the John Lewis mural wall and its row of blue booths (faces east, toward the lounge)
  wall(4.0, -7.75, 16.0, -7.75, { y: L2, h: C2 - L2, t: 0.3, color: C.navy });
  mural(10, -7.58, 11.6, L2 + 0.25, L2 + 4.1, 0, 1, MJL);
  oakWall(4.0, -7.92, 16.0, -7.92, L2, C2, [0, 0, -1]);
  for (let i = 0; i < 4; i++) {
    const xb = 5.6 + i * 2.8, zt = -6.6;
    kit.table(xb, zt, { y: L2, w: 0.8, d: 1.6, top: C.booth, legs: C.chrome });
    for (const s of [-1, 1]) {
      box(xb + s * 0.78, L2, zt, 0.55, 0.38, 1.7, C.blue, { ao: [0.75, 1], solid: true, walk: false });
      box(xb + s * 0.8, L2 + 0.38, zt, 0.5, 0.08, 1.6, C.cushion, { ao: [1, 1] });
      box(xb + s * 1.13, L2, zt, 0.16, 1.15, 1.7, C.blue, { ao: [0.75, 1], solid: true, walk: false });
    }
  }

  // ---- Information Desk and Burdell's on the south wall, Dixon hall lounge
  box(S + 1.0, L2, -21.0, 0.9, 1.05, 5.2, C.oak, { kind: 'wood', solid: true, ao: [0.8, 1] });
  box(S + 1.0, L2 + 1.05, -21.0, 1.0, 0.05, 5.3, C.white, { ao: [1, 1] });
  oakWall(S, -17.6, S, -24.4, L2, C2, [1, 0, 0]);
  kit.sign('Information Desk', S + 0.06, L2 + 2.9, -21.0, { yaw: Math.PI / 2, w: 2.1, h: 0.6, bg: C.white, fg: C.navy });
  // Burdell's (the store south of the desk on the Second Floor Directory): its shop window on the hall, east of the desk
  for (const z of [-12.7, -14.6, -16.5]) kit.shelf(S + 0.25, z, { y: L2, yaw: Math.PI / 2, w: 1.8, h: 2.2, color: '#7A5C40' });
  kit.glass(S + 0.62, -11.7, S + 0.62, -17.5, { y: L2, h: 2.9 });
  box(S + 0.31, L2 + 2.9, -14.6, 0.62, 0.12, 5.8, C.navy, { ao: [1, 1] });
  kit.sign("Burdell's", S + 0.64, L2 + 3.35, -14.6, { yaw: Math.PI / 2, w: 2.1, h: 0.6, bg: C.navy, fg: C.gold });
  // DePoe Eye Center in the SW corner by the Dixon stairs: eyewear display shelves behind glass
  for (let i = 0; i < 5; i++) kit.shelf(S + 0.25, -28.0 - i * 1.9, { y: L2, yaw: Math.PI / 2, w: 1.8, h: 2.2, color: '#7A5C40', books: false });
  for (const z of [-29.5, -35.0]) box(-7.8, L2, z, 1.2, 0.9, 1.6, '#7A5C40', { kind: 'wood', solid: true, ao: [0.8, 1] });
  kit.glass(-6.0, -26.8, -6.0, -30.4, { y: L2, h: 3.0 }); kit.glass(-6.0, -33.0, -6.0, -38.6, { y: L2, h: 3.0 });
  box(-6.0, L2 + 3.0, -32.7, 0.25, C2 - L2 - 3.0, 11.8, C.navy, { ao: [1, 1] });
  for (const z of [-26.8, -30.4, -33.0, -38.6]) box(-6.0, L2, z, 0.1, 3.0, 0.1, C.black, { ao: [1, 1], bottom: false });
  kit.wall(S, -26.75, -6.0, -26.75, { y: L2, h: C2 - L2, t: 0.1, color: C.navy });
  kit.sign('DePoe Eye Center', -5.85, L2 + 3.5, -32.7, { yaw: Math.PI / 2, w: 2.1, h: 0.6, bg: C.navy, fg: '#FFFFFF' });
  kit.ceiling(S, W, -6.0, -26.8, L2 + 3.0);
  box((S - 6.0) / 2, L2 + 3.01, (-26.8 + W) / 2, 4.0, 0.08, -26.8 - W, C.ceil, { top: false, ao: [1, 1] });
  for (const z of [-29, -33, -37]) kit.light(-8.0, z, { y: L2 + 2.99, w: 1.4, d: 0.4 });
  box(0.5, L2, -31.0, 5.0, 0.012, 5.0, C.navy2, { kind: 'carpet', ao: [1, 1] });
  sofa(0.5, -29.0, 0, -1, 2.4, L2, '#3B4A66'); sofa(0.5, -33.0, 0, 1, 2.4, L2);
  for (const [x, z] of [[-1.5, -31.0], [2.5, -31.0]]) ottoman(x, z, L2, 0.4, '#5A4A3E');
  box(0.5, L2, -31.0, 1.4, 0.38, 0.8, C.white, { solid: true, ao: [0.8, 1] });

  // ---- L2 -> L3 stair (rising east), the L3 landing and the stair hall above
  const st2 = kit.stairs(S2.x, S2.z0, { y: L2, w: S2.w, n: 6, rise: R, run: 0.3, yaw: Math.PI, color: C.tread, kind: 'stone' });
  box(S2.x, L2, st2.z + 0.8, S2.w, 6 * R, 1.6, C.tread, { kind: 'stone', solid: true, ao: [0.9, 1] });
  const st2b = kit.stairs(S2.x, st2.z + 1.6, { y: L2 + 6 * R, w: S2.w, n: 21, rise: R, run: 0.3, yaw: Math.PI, color: C.tread, kind: 'stone' });
  box(S2.x, L2, (st2.z + 1.6 + st2b.z) / 2, S2.w, 6 * R, st2b.z - st2.z - 1.6, C.navy, { top: false, ao: [0.9, 1] });   // under flight 2
  for (let i = 0; i < 6; i++) box(S2.x, L2 + R * (i + 1), S2.z0 + 0.3 * i + 0.05, S2.w, 0.012, 0.09, C.black, { ao: [1, 1], bottom: false });
  for (let i = 0; i < 21; i++) box(S2.x, L2 + 6 * R + R * (i + 1), st2.z + 1.6 + 0.3 * i + 0.05, S2.w, 0.012, 0.09, C.black, { ao: [1, 1], bottom: false });
  for (const [x, s] of [[S2.x - S2.w / 2 - 0.03, -1], [S2.x + S2.w / 2 + 0.03, 1]]) {
    face([x, L2, S2.z0], [x, L2, st2b.z], [x, L3 + 0.25, st2b.z], [x, L2 + 0.25, S2.z0], [s, 0, 0], C.navy);
    cableRail([x - s * 0.05, L2 + R, S2.z0 + 0.15], [x - s * 0.05, L3, st2b.z], false);
    kit.collider.box(x, (S2.z0 + st2b.z) / 2, 0.1, st2b.z - S2.z0, { y: L2, h: L3 - L2 + 1.1, walk: false });
  }
  slab(LD.x0, LD.z0, LD.x1, LD.z1, { y: L3, t: 0.6, color: C.conc, kind: 'stone', under: C.ceil });
  cableRail([LD.x0, L3, LD.z0 + 0.0], [LD.x0, L3, LD.z1]);
  cableRail([S2.x + S2.w / 2 + 0.05, L3, LD.z0], [LD.x1, L3, LD.z0]);
  // stair hall walls above the L2 ceiling, the roof
  wall(AT.x0 - 0.1, AT.z0, AT.x0 - 0.1, AT.z1, { y: C2, h: ROOF - C2, t: 0.2, color: C.navy });
  wall(AT.x1 + 0.1, AT.z0, AT.x1 + 0.1, AT.z1, { y: C2, h: ROOF - C2, t: 0.2, color: C.navy });
  wall(AT.x0, AT.z0 - 0.1, AT.x1, AT.z0 - 0.1, { y: C2, h: ROOF - C2, t: 0.2, color: C.wall });
  wall(AT.x0, AT.z1 + 0.1, AT.x1, AT.z1 + 0.1, { y: C2, h: ROOF - C2, t: 0.2, color: C.navy });
  oakWall(AT.x1, AT.z0, AT.x1, LD.z0, C2 + 0.6, C3, [-1, 0, 0]);
  oakWall(AT.x0, AT.z0 + 1, AT.x0, AT.z1 - 1, C2 + 0.6, C3, [1, 0, 0]);
  ceiling(AT.x0, AT.z0, AT.x1, AT.z1, ROOF);
  box(4.6, L3, AT.z1 - 0.02, 2.0, 2.4, 0.06, '#7E5A3A', { kind: 'wood', ao: [0.9, 1], bottom: false });
  kit.sign('Ehmer Theater  ·  Meeting Rooms', 4.6, L3 + 2.85, AT.z1 - 0.06, { yaw: 0, w: 2.6, h: 0.5, bg: C.navy, fg: '#FFFFFF' });
  for (const [x, z] of [[-1.8, -12.5], [-1.8, -21.0], [4.0, -19.5], [-1.8, -16.7]]) {
    box(x, C3 - (C3 - 11.2), z, 0.015, C3 - 11.2, 0.015, C.black, { ao: [1, 1] });
    cyl(x, 10.9, z, 0.22, 0.32, '#202329', { sides: 10, r2: 0.08, ao: [1, 1] });
    kit.light(x, z, { y: 10.89, w: 0.3, d: 0.3 });
  }
  for (const z of [-11, -15, -19, -23]) linear(AT.x1 - 0.6, z, C3 - 0.3, 2.5, false);

  // ---- Dining Hub: the central block of counters under a navy soffit, counters on the west wall, seating
  const BX0 = 16, BX1 = 44, BZ0 = -28, BZ1 = -10, SOF = 1.3, YS = L2 + 3.0;
  box((BX0 + BX1) / 2, L2, (BZ0 + BZ1) / 2, BX1 - BX0, C2 - L2, BZ1 - BZ0, C.wall, { top: false, solid: true, walk: false, ao: [0.85, 1] });
  box((BX0 + BX1) / 2, YS, (BZ0 + BZ1) / 2, BX1 - BX0 + 2 * SOF, C2 - YS, BZ1 - BZ0 + 2 * SOF, C.soffit, { top: false, ao: [1, 1] });
  kit.ceiling(BX0 - SOF, BZ0 - SOF, BX1 + SOF, BZ1 + SOF, YS);
  kit.light((BX0 + BX1) / 2, BZ1 + SOF - 0.3, { y: YS - 0.01, w: BX1 - BX0, d: 0.12 });
  kit.light((BX0 + BX1) / 2, BZ0 - SOF + 0.3, { y: YS - 0.01, w: BX1 - BX0, d: 0.12 });
  kit.light(BX1 + SOF - 0.3, (BZ0 + BZ1) / 2, { y: YS - 0.01, w: 0.12, d: BZ1 - BZ0 });
  const orders = [];
  // a counter on the face line p0 -> p1 with outward normal n; soffit: draw a soffit for wall counters
  const counter = (p0, p1, n, name, accent, soffit) => {
    const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), tx = (p1[0] - p0[0]) / L, tz = (p1[1] - p0[1]) / L, yaw = Math.atan2(tz, tx);
    const cx = (p0[0] + p1[0]) / 2, cz = (p0[1] + p1[1]) / 2, at = (o) => [cx + n[0] * o, cz + n[1] * o];
    let q = at(0.04); box(q[0], L2 + 1.0, q[1], L, 2.0, 0.06, accent, { yaw, kind: 'tile', ao: [0.9, 1] });
    const ns = Math.max(2, Math.floor(L / 1.7));
    for (let i = 0; i < ns; i++) {
      const u = (i + 0.5) / ns * L - L / 2, x = cx + tx * u + n[0] * 0.09, z = cz + tz * u + n[1] * 0.09;
      box(x, L2 + 2.0, z, 1.3, 0.75, 0.04, '#15181E', { yaw, ao: [1, 1] });
      box(x + n[0] * 0.025, L2 + 2.05, z + n[1] * 0.025, 1.2, 0.65, 0.02, '#6F8099', { yaw, kind: 'light', ao: [1, 1] });
    }
    q = at(0.45); box(q[0], L2, q[1], L, 1.0, 0.8, C.navy2, { yaw, solid: true, walk: false, ao: [0.75, 1] });
    q = at(0.47); box(q[0], L2 + 1.0, q[1], L + 0.06, 0.05, 0.92, '#E8E6E0', { yaw, ao: [1, 1] });
    const g0 = [p0[0] + n[0] * 0.62, p0[1] + n[1] * 0.62], g1 = [p1[0] + n[0] * 0.62, p1[1] + n[1] * 0.62];
    kit.glass(g0[0] + tx * 0.3, g0[1] + tz * 0.3, g1[0] - tx * 0.3, g1[1] - tz * 0.3, { y: L2 + 1.05, h: 0.45, solid: false });
    if (soffit) {
      q = at(SOF / 2); box(q[0], YS, q[1], L + 0.6, C2 - YS, SOF, C.soffit, { yaw, top: false, ao: [1, 1] });
      q = at(SOF - 0.3); kit.light(q[0], q[1], { y: YS - 0.01, w: Math.abs(tx) * L + 0.12, d: Math.abs(tz) * L + 0.12 });
      const a = at(0), b = at(SOF);
      kit.ceiling(Math.min(p0[0], p1[0], a[0], b[0]) - 0.3, Math.min(p0[1], p1[1], a[1], b[1]) - 0.3, Math.max(p0[0], p1[0], a[0], b[0]) + 0.3, Math.max(p0[1], p1[1], a[1], b[1]) + 0.3, YS);
    }
    q = at(SOF + 0.02);
    kit.sign(name, q[0], YS + 0.6, q[1], { yaw: heading(n[0], n[1]), w: 1.95, h: 0.55, bg: '#FFFFFF', fg: C.soffit });
    orders.push({ name, p: at(1.4) });
  };
  counter([18, BZ1], [23, BZ1], [0, 1], 'Kinnamons', '#C98E5A');
  counter([25, BZ1], [31, BZ1], [0, 1], 'taim', '#7FA36A');
  counter([33, BZ1], [41, BZ1], [0, 1], 'Fresh Brothers Pizza', '#B8452F');
  counter([BX1, -26.5], [BX1, -23], [1, 0], 'Krafted', '#3F6E8C');
  counter([BX1, -22], [BX1, -18], [1, 0], 'Wander Dawgs', '#D19A2A');
  counter([BX1, -17], [BX1, -11.5], [1, 0], "Benny's Cheesesteaks", '#8C3B3B');
  counter([30, BZ0], [37, BZ0], [0, -1], 'Big Chicken', '#C8A13A');
  counter([25, BZ0], [19, BZ0], [0, -1], 'Tech It To Go', '#4F7FA8');
  counter([31, W], [25, W], [0, 1], 'Blenz Bowls', '#6BAA9A', true);
  counter([47, W], [41, W], [0, 1], 'Twisted Taco', '#D0623A', true);
  // the block's south face: restrooms, elevator, honeycomb panel
  box(BX0 - 0.03, L2, -24.5, 0.06, 2.3, 1.0, C.oak, { kind: 'wood', ao: [0.9, 1], bottom: false });
  box(BX0 - 0.03, L2, -26.0, 0.06, 2.3, 1.0, C.oak, { kind: 'wood', ao: [0.9, 1], bottom: false });
  box(BX0 - 0.04, L2, -17.0, 0.08, 2.4, 1.3, C.steel, { ao: [0.95, 1.05], bottom: false });
  kit.sign('Restrooms  ·  Elevator', BX0 - SOF - 0.02, YS + 0.6, -21.5, { yaw: -Math.PI / 2, w: 2.4, h: 0.5, bg: '#FFFFFF', fg: C.soffit });
  mural(BX0 - 0.02, -13.0, 3.6, L2 + 0.2, YS - 0.1, -1, 0, MHEX);
  // seating: two rows of four-tops along the east windows, more in the west aisle, long tables with gold stools
  const fourTop = (x, z, k) => {
    kit.table(x, z, { y: L2, w: 1.4, d: 0.8, top: '#DAD6CC', legs: '#2F3236' });
    for (const s of [-1, 1]) for (const t of [-0.35, 0.35]) kit.chair(x + t, z + s * 0.68, { y: L2, yaw: s > 0 ? 0 : Math.PI, color: (k + (t > 0 ? 1 : 0)) % 2 ? '#E9E9E6' : '#8C9096' });
  };
  let k = 0;
  for (let x = 18.5; x <= 45.6; x += 3.0) { fourTop(x, -5.8, k++); fourTop(x, -2.3, k++); }
  for (const x of [11.5, 14.5, 21.5, 33.5, 36.5, 41.5]) fourTop(x, -32.6, k++);
  for (const z of [-35.5, -31.0, -26.5, -22.0, -17.5, -13.0]) {
    kit.table(48.6, z, { y: L2, w: 0.9, d: 3.4, top: '#5A4232', legs: C.black, h: 0.95 });
    for (const s of [-1, 1]) for (const t of [-1.1, 0, 1.1]) cyl(48.6 + s * 0.78, L2, z + t, 0.19, 0.68, C.stool, { sides: 10, ao: [0.7, 1] });
  }
  mural(N - 0.02, -20.6, 6.0, L2 + 0.3, L2 + 4.2, -1, 0, MSTU);
  // booths along the north windows
  for (const z of [-9.5, -6.0, -2.8]) {
    kit.table(49.6, z, { y: L2, w: 1.4, d: 0.8, top: C.booth, legs: C.chrome });
    for (const s of [-1, 1]) box(49.6, L2, z + s * 0.75, 1.6, 0.45, 0.5, C.blue, { ao: [0.75, 1], solid: true, walk: false });
  }

  // ------------------------------------------------ interactions: order at a counter, the desk, the mural
  const facts = [
    'Information Desk: the building was renamed for Rep. John Lewis in 2022.',
    'Information Desk: Tech Rec downstairs has six bowling lanes and billiards.',
    'Information Desk: the Post Office and package lockers are on Level 1.',
    'Information Desk: the Stamps Commons addition opened in 2022.',
  ];
  let fi = 0;
  const near = () => ctx.state === 'play' && ctx.inside?.key === meta.key;
  const add = (id, x, y, z, r, label, use) => ctx.interact.add({ id: `in:student_center:${id}`, pos: kit.toWorld(x, y, z), r, label, when: near, use });
  add('desk', S + 2.2, L2, -21.0, 1.6, 'Ask at the Information Desk', () => ctx.ui.toast(facts[fi++ % facts.length], 3200));
  add('mural', 10, L2, -5.2, 2.0, 'Read the mural', () => ctx.ui.toast('John Lewis (1940-2020) represented Georgia\'s 5th District for 33 years.', 3600));
  orders.forEach((o, i) => add(`order${i}`, o.p[0], L2, o.p[1], 1.3, `Order at ${o.name}`, () => ctx.ui.toast(`${o.name}: order up!`, 2000)));

  // ------------------------------------------------ the mural mesh
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(mp, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(mn, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(mu, 2));
  const mat = ctx.look.litMaterial({
    vertexPars: 'varying vec2 vM;', vertexMain: 'vM = uv;',
    fragmentPars: 'varying vec2 vM; uniform sampler2D uMural;', fragmentMain: 'albedo = texture(uMural, vM).rgb;',
    uniforms: { uMural: { value: tex } },
  });
  const group = new THREE.Group();
  group.name = 'student_center:murals';
  group.add(new THREE.Mesh(g, mat));
  return { group };
}

// ------------------------------------------------ mural canvas (2048 x 1024): all drawn, no photos, no logos
function paintMurals(g) {
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const hex = (cx, cy, r, fill, stroke, lw = 3) => {
    g.beginPath();
    for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; g.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
  };
  // a run of text pieces [text, px, bold] on one baseline, scaled to fit maxW
  const line = (x, y, parts, color, maxW, family = 'Georgia, "Times New Roman", serif') => {
    const fontOf = (p, s) => `${p[2] ? 'bold ' : 'italic '}${Math.round(p[1] * s)}px ${family}`;
    let wsum = 0;
    for (const p of parts) { g.font = fontOf(p, 1); wsum += g.measureText(p[0]).width; }
    const s = Math.min(1, maxW / wsum);
    g.fillStyle = color; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    for (const p of parts) { g.font = fontOf(p, s); g.fillText(p[0], x, y); x += g.measureText(p[0]).width; }
  };

  // --- John Lewis mural (0, 0, 1536, 512): sepia brick photo, portrait, quote
  g.save(); g.beginPath(); g.rect(0, 0, 1536, 512); g.clip();
  g.fillStyle = '#B9A07A'; g.fillRect(0, 0, 1536, 512);
  for (let r = 0; r * 26 < 512; r++) for (let x = -80 + (r % 2) * 40; x < 1536; x += 80) {
    g.fillStyle = `rgba(70,48,24,${0.06 + rnd() * 0.16})`; g.fillRect(x + 2, r * 26 + 2, 76, 22);
  }
  const fade = g.createLinearGradient(640, 0, 1536, 0);
  fade.addColorStop(0, 'rgba(228,212,182,0)'); fade.addColorStop(1, 'rgba(228,212,182,0.45)');
  g.fillStyle = fade; g.fillRect(0, 0, 1536, 512);
  g.strokeStyle = 'rgba(255,255,255,0.13)'; g.lineWidth = 2;
  for (let x = 700; x < 1700; x += 14) { g.beginPath(); g.moveTo(x, 512); g.lineTo(x - 260, 0); g.stroke(); }
  hex(70, 330, 62, 'rgba(58,111,176,0.9)'); hex(110, 70, 48, null, '#3A6FB0'); hex(520, 250, 52, null, '#3A6FB0');
  hex(600, 360, 38, null, '#3A6FB0'); hex(1440, 170, 34, '#3A6FB0'); hex(1475, 430, 36, null, '#3A6FB0'); hex(1300, 470, 28, null, '#3A6FB0');
  // stylised black-and-white portrait: shirt, collar, tie, neck, head (no likeness detail)
  g.fillStyle = '#ECEBE8';
  g.beginPath(); g.moveTo(30, 512); g.quadraticCurveTo(50, 395, 190, 355); g.lineTo(410, 355); g.quadraticCurveTo(550, 395, 570, 512); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 3;
  for (const x of [120, 170, 430, 480]) { g.beginPath(); g.moveTo(x, 512); g.quadraticCurveTo(x + (x < 300 ? 30 : -30), 440, x + (x < 300 ? 60 : -60), 390); g.stroke(); }
  g.fillStyle = '#4A4A4A'; g.fillRect(250, 280, 100, 85);
  g.fillStyle = '#FFFFFF';
  g.beginPath(); g.moveTo(245, 345); g.lineTo(300, 372); g.lineTo(262, 410); g.lineTo(228, 362); g.fill();
  g.beginPath(); g.moveTo(355, 345); g.lineTo(300, 372); g.lineTo(338, 410); g.lineTo(372, 362); g.fill();
  g.fillStyle = '#3A3536';
  g.beginPath(); g.moveTo(286, 372); g.lineTo(314, 372); g.lineTo(322, 395); g.lineTo(336, 512); g.lineTo(264, 512); g.lineTo(278, 395); g.fill();
  g.fillStyle = 'rgba(200,200,200,0.25)';
  for (let y = 400; y < 512; y += 16) for (let x = 274; x < 330; x += 14) g.fillRect(x + (y % 32 ? 7 : 0), y, 3, 3);
  g.fillStyle = '#404040'; g.beginPath(); g.ellipse(300, 190, 92, 120, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(208, 205, 16, 30, 0, 0, Math.PI * 2); g.ellipse(392, 205, 16, 30, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#1C1C1C'; g.beginPath(); g.ellipse(300, 112, 90, 46, 0, Math.PI, Math.PI * 2); g.fill();
  const lightF = g.createRadialGradient(270, 170, 10, 290, 190, 110);
  lightF.addColorStop(0, 'rgba(140,140,140,0.55)'); lightF.addColorStop(1, 'rgba(140,140,140,0)');
  g.fillStyle = lightF; g.beginPath(); g.ellipse(300, 190, 92, 120, 0, 0, Math.PI * 2); g.fill();
  // soft greyscale features (poster style): brows, eye shadows, nose light, mouth, jaw shade
  g.fillStyle = 'rgba(20,20,20,0.75)';
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(300 + s * 36, 182, 22, 9, 0, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = '#151515'; g.lineWidth = 7; g.lineCap = 'round';
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(300 + s * 14, 166); g.quadraticCurveTo(300 + s * 36, 156, 300 + s * 60, 164); g.stroke(); }
  g.fillStyle = 'rgba(170,170,170,0.5)'; g.beginPath(); g.moveTo(296, 186); g.lineTo(308, 186); g.lineTo(318, 232); g.lineTo(290, 232); g.fill();
  g.fillStyle = 'rgba(15,15,15,0.7)'; g.beginPath(); g.ellipse(300, 236, 20, 6, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#1A1A1A'; g.lineWidth = 6; g.beginPath(); g.moveTo(272, 266); g.quadraticCurveTo(300, 272, 328, 266); g.stroke();
  const jaw = g.createLinearGradient(300, 190, 392, 190); jaw.addColorStop(0, 'rgba(0,0,0,0)'); jaw.addColorStop(1, 'rgba(0,0,0,0.35)');
  g.fillStyle = jaw; g.beginPath(); g.ellipse(300, 190, 92, 120, 0, 0, Math.PI * 2); g.fill();
  line(660, 150, [['“...and ', 50, false], ['STAND UP', 104, true]], '#FFFFFF', 820);
  line(640, 290, [['for what you ', 46, false], ['TRULY', 150, true]], '#FFFFFF', 860);
  line(700, 425, [['BELIEVE.”', 150, true]], '#FFFFFF', 800);
  g.font = 'bold 21px Helvetica, Arial, sans-serif'; g.fillStyle = '#FFFFFF';
  g.fillText('-REP. JOHN LEWIS, CONGRESSMAN', 1080, 462); g.fillText("TO GEORGIA'S 5TH DISTRICT, 1987-2020", 1080, 488);
  g.restore();

  // --- "ANSWER" mural (0, 512, 1280, 512): navy pinstripe, Atlanta skyline, sand brick corner
  g.save(); g.translate(0, 512); g.beginPath(); g.rect(0, 0, 1280, 512); g.clip();
  g.fillStyle = '#2C4A70'; g.fillRect(0, 0, 1280, 512);
  g.fillStyle = 'rgba(255,255,255,0.06)'; for (let x = 0; x < 1280; x += 11) g.fillRect(x, 0, 2, 512);
  g.fillStyle = '#C9B48A'; g.fillRect(980, 0, 300, 170);
  for (let r = 0; r * 18 < 170; r++) for (let x = 980 + (r % 2) * 25; x < 1280; x += 50) { g.fillStyle = `rgba(90,70,40,${0.1 + rnd() * 0.18})`; g.fillRect(x + 2, r * 18 + 2, 46, 15); }
  const bf = g.createLinearGradient(980, 0, 1110, 170); bf.addColorStop(0, 'rgba(44,74,112,1)'); bf.addColorStop(0.6, 'rgba(44,74,112,0)');
  g.fillStyle = bf; g.fillRect(980, 0, 300, 170);
  let x = 0;
  while (x < 1280) {
    const w = 30 + rnd() * 55, h = 70 + rnd() * (x > 560 && x < 820 ? 260 : 150);
    g.fillStyle = rnd() < 0.35 ? '#56708F' : '#1D3E66'; g.fillRect(x, 512 - h, w, h);
    if (rnd() < 0.3) { g.beginPath(); g.moveTo(x, 512 - h); g.lineTo(x + w / 2, 512 - h - 30); g.lineTo(x + w, 512 - h); g.fill(); }
    x += w + 2;
  }
  hex(1180, 260, 44, null, 'rgba(255,255,255,0.4)'); hex(1225, 340, 30, null, 'rgba(255,255,255,0.35)'); hex(60, 430, 36, null, 'rgba(255,255,255,0.3)');
  line(70, 100, [['I urge you to', 46, false]], '#FFFFFF', 600);
  line(70, 215, [['ANSWER ', 108, true], ['the ', 50, false], ['HIGHEST', 108, true]], '#FFFFFF', 1060);
  line(70, 330, [['CALLING ', 108, true], ['of ', 50, false], ['YOUR HEART', 108, true]], '#FFFFFF', 1060);
  g.font = 'bold 22px Helvetica, Arial, sans-serif'; g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillText('-REP. JOHN LEWIS', 76, 380);
  g.restore();

  // --- navy feature wall (1280, 512, 768, 512): hexagons, a Tech Tower outline, cut-out students in greyscale
  g.save(); g.translate(1280, 512); g.beginPath(); g.rect(0, 0, 768, 512); g.clip();
  g.fillStyle = '#203D73'; g.fillRect(0, 0, 768, 512);
  for (const [hx, hy, r] of [[90, 80, 50], [690, 90, 40], [380, 60, 34], [720, 420, 46], [40, 300, 30]]) hex(hx, hy, r, null, 'rgba(255,255,255,0.55)', 3);
  g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 4;
  g.strokeRect(560, 190, 80, 322); g.beginPath(); g.moveTo(552, 190); g.lineTo(600, 130); g.lineTo(648, 190); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(600, 130); g.lineTo(600, 100); g.stroke();
  for (let wy = 220; wy < 500; wy += 40) for (const wx of [575, 610]) g.strokeRect(wx, wy, 14, 22);
  const person = (px, w, h, shade, accent) => {
    const top = 512 - h;
    g.fillStyle = shade; g.beginPath(); g.arc(px, top + w * 0.28, w * 0.24, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(px - w * 0.5, 512); g.quadraticCurveTo(px - w * 0.55, top + w * 0.7, px, top + w * 0.6); g.quadraticCurveTo(px + w * 0.55, top + w * 0.7, px + w * 0.5, 512); g.fill();
    if (accent) { g.fillStyle = accent; g.fillRect(px - w * 0.3, top + w * 1.0, w * 0.6, w * 0.18); }
  };
  person(120, 150, 400, '#D9D9D6', '#2A2A2A'); person(250, 140, 360, '#BEBEBA'); person(380, 150, 420, '#E6E6E3', '#555555'); person(490, 130, 330, '#C8C8C4');
  g.restore();

  // --- honeycomb panel (1536, 0, 512, 512): navy and gold
  g.save(); g.translate(1536, 0); g.beginPath(); g.rect(0, 0, 512, 512); g.clip();
  g.fillStyle = '#203D73'; g.fillRect(0, 0, 512, 512);
  const hr = 46, hw = hr * Math.sqrt(3);
  for (let r = -1; r < 8; r++) for (let c = -1; c < 7; c++) {
    const cx = c * hw + (r % 2 ? hw / 2 : 0), cy = r * hr * 1.5, v = rnd();
    hex(cx, cy, hr - 3, v < 0.22 ? '#B3A369' : v < 0.4 ? '#2B4D86' : null, 'rgba(179,163,105,0.7)', 3);
  }
  g.restore();
}
