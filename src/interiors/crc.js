// Campus Recreation Center: the Ferst Drive entrance, the entry lobby on a balcony over the fitness floor and the
// climbing wall, and through a door at its far end the McAuley Aquatic Center (the 1996 Olympic natatorium):
// a walkway leads to the spectator concourse, the stands step down to the deck, the 50 m pool and the dive well.
// Research and photos: research/interiors/crc.md. Exterior: src/landmarks/crc.js (door = its vestibule, u 87).
//
// Local frame (see src/interiors/README.md): origin on the walk just outside the vestibule glass, -z = west into
// the building (z = u - 88 in crc.js's frame), +x = north (x = 16.5 - v). y 0 = the Ferst Drive entry level;
// the fitness floor and the pool deck are one storey down at the field level (DECK).
import * as THREE from 'three';

export const meta = {
  key: 'crc',
  name: 'Campus Recreation Center',
  landmark: 'crc',
  // world door: crc.js frame (u 88, v 16.5), 1 m in front of the storefront; yaw = the long axis, 93.8 deg (east)
  doors: [{ x: -534.29, z: -88.7, yaw: 1.6371, label: 'Enter the CRC' }],
  spawn: { x: 0, y: 0, z: -6, yaw: 0 },
  exits: [{ x: 0, z: -1.7, r: 1.8, label: 'Leave the CRC' }],
  camDist: 5,
};

const DECK = -6.6;                       // field level: fitness floor and pool deck (Ferst Drive is ~6.6 m higher)
const AZ0 = -49.3, AZ1 = -3.8;           // the 2004 east wing (atrium) from the natatorium wall to the storefront
const AX0 = -8, AX1 = 42;
const NX0 = -15, NX1 = 44, NZ0 = -147.5; // the natatorium (the 1996 hall under the court slab)
const NH = 18;                           // deck to the slab soffit (59 ft)
const COMP = [-7, -108, 18, -58];        // 50 m x 25 m, 10 lanes, along the hall
const DIVE = [-7, -137, 16, -112];       // dive well, in line with it at the west end
const STAND_X = 36, ROWS = 12, RUN = 0.85, RISE = 0.45, SZ0 = -142;   // stands on the north side, top row at x 36
const AISLES = [-60, -72, -84, -96, -108, -120, -132];

const C = {
  stone: '#DAD3C4', white: '#EEEDE8', wing: '#E8E6DF', navy: '#0F2A4C', navy2: '#1F3A5F', gold: '#B3A369',
  rubber: '#2C2D30', rock: '#8F9193', cream: '#DCD1B6', panel: '#D8C28C', goldband: '#C9A84B', deck: '#E2DFD6',
  tile: '#BFDCE6', concrete: '#C8C4BA', seat: '#2B7E86', seatB: '#236A72', steel: '#3A3F45', soffit: '#EEEFEC',
};

export function build(ctx, kit) {
  const UP = new THREE.Vector3(0, 1, 0), qq = new THREE.Quaternion(), dv = new THREE.Vector3();
  // a straight member a -> b (4-sided), merged into the room mesh
  const beam = (a, b, r, color, kind) => {
    dv.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const L = dv.length();
    const g = new THREE.CylinderGeometry(r, r, L, 4, 1, true).translate(0, L / 2, 0);
    g.applyQuaternion(qq.setFromUnitVectors(UP, dv.normalize()));
    kit.add(g, color, { x: a[0], y: a[1], z: a[2], kind, ao: [1, 1] });
  };
  const floorQ = (x0, z0, x1, z1, y, color, kind) => kit.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], color, kind);
  const downQ = (x0, z0, x1, z1, y, color, kind, uv) => kit.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0], color, kind, undefined, uv);
  // pennant hanging from (xa..xb) at height y in the plane z, both faces
  const pennant = (xa, xb, y, z, L, color) => {
    const m = (xa + xb) / 2;
    kit.quad([xa, y, z], [m, y - L, z], [xb, y, z], [xb, y, z], [0, 0, 1], color, 'plain', [1, 1, 1, 1]);
    kit.quad([xb, y, z], [m, y - L, z], [xa, y, z], [xa, y, z], [0, 0, -1], color, 'plain', [1, 1, 1, 1]);
  };

  // ================================================================ vestibule (storefront glass, two banks of doors)
  kit.room({
    x0: -4.2, z0: AZ1, x1: 4.2, z1: -0.6, y: 0, h: 3.4, wall: C.wing, floor: '#3A3F44', floorKind: 'carpet', ceil: C.soffit, ceilKind: 'plain',
    open: [{ side: 'back', at: 4.2, w: 8.4, h: 3.4 }], shared: ['back'],
    windows: [{ side: 'front', at: 4.2, w: 8.2, h: 3.25, y: 0.02, pane: 1.4 }, { side: 'left', at: 1.6, w: 2.8, h: 3.0, y: 0.1, pane: 1.4 }, { side: 'right', at: 1.6, w: 2.8, h: 3.0, y: 0.1, pane: 1.4 }],
  });
  for (const x of [-2.1, 2.1]) kit.box(x, 0, -0.66, 0.08, 2.3, 0.06, '#B8BEC4', { ao: [1, 1] });   // door push bars (pairs)
  kit.box(0, 1.05, -0.64, 3.4, 0.06, 0.05, '#B8BEC4', { ao: [1, 1] });
  // inner doors: glass leaves at the sides, the middle pair stands open
  for (const [a, b] of [[-4.2, -1.8], [1.8, 4.2]]) kit.glass(a, AZ1, b, AZ1, { y: 0, h: 3.0 });
  for (const x of [-4.2, -1.8, 1.8, 4.2]) kit.box(x, 0, AZ1, 0.1, 3.4, 0.14, C.steel, { ao: [0.9, 1] });
  kit.box(0, 3.0, AZ1, 8.4, 0.4, 0.14, C.steel, { ao: [1, 1] });

  // ================================================================ the atrium: entry balcony over the fitness floor
  const ah = 19;   // fitness floor to the roof: 12.4 m over the entry level
  kit.room({
    x0: AX0, z0: AZ0, x1: AX1, z1: AZ1, y: DECK, h: ah, wall: C.wing, floor: C.rubber, floorKind: 'tile', ceil: C.soffit, ceilKind: 'plain',
    open: [
      { side: 'front', at: 0 - AX0, w: 8.4, h: 3.4, y: -DECK },                        // the vestibule
      { side: 'back', at: 39 - AX0, w: 3, h: 3, y: -DECK },                            // walkway door to the stands
    ],
    shared: ['front', 'back'],
    windows: [
      { side: 'front', at: 25, w: 48, h: 7.4, y: -DECK + 4.2, pane: 1.6, rows: 3 },    // the high glass over the entrance
      { side: 'front', at: -6.1 - AX0, w: 3.2, h: 2.9, y: -DECK + 0.3, pane: 1.6 },
      { side: 'front', at: 19.5 - AX0, w: 29, h: 2.9, y: -DECK + 0.3, pane: 1.6 },
      { side: 'right', at: 22, w: 42, h: 6, y: -DECK + 4.8, pane: 1.6, rows: 3 },      // north clerestory
      { side: 'right', at: 9, w: 9, h: 2.6, y: -DECK + 0.4, pane: 1.5 },
    ],
  });
  // entry level: a band along the storefront and a walkway along the north wall to the natatorium
  kit.slab(AX0, -15, 36, AZ1, { y: 0, t: 0.4, color: C.stone, kind: 'stone', under: C.soffit });
  kit.slab(36, AZ0, AX1, AZ1, { y: 0, t: 0.4, color: C.stone, kind: 'stone', under: C.soffit });
  // walls under the balcony edges (navy, mirrors toward the weights), glass railings on top
  kit.wall(AX0, -15.05, 36, -15.05, { y: DECK, h: 6.2, t: 0.3, color: C.navy2 });
  kit.wall(36.05, AZ0 + 0.004, 36.05, -15, { y: DECK, h: 6.2, t: 0.3, color: C.navy2 });
  for (let x = 15; x < 34; x += 2.4) kit.box(x, DECK + 0.3, -15.25, 2.2, 2.2, 0.04, '#9FB4C2', { ao: [0.9, 1.05] });
  for (let z = -18; z > -47; z -= 2.4) kit.box(35.85, DECK + 0.3, z, 0.04, 2.2, 2.2, '#9FB4C2', { ao: [0.9, 1.05] });
  kit.railing(AX0, -15, 10, -15, { y: 0, glass: true, color: '#9AA3AA' });
  kit.railing(13, -15, 36, -15, { y: 0, glass: true, color: '#9AA3AA' });
  kit.railing(36, -15, 36, AZ0 + 0.1, { y: 0, glass: true, color: '#9AA3AA' });

  // grand stair down to the fitness floor (white cheek walls with a rail, stone treads)
  const SN = 37, SRUN = 0.3, SZ = -15 - SN * SRUN;
  kit.stairs(11.5, SZ, { y: DECK, n: SN, rise: -DECK / SN, run: SRUN, w: 3, yaw: Math.PI, color: C.stone, kind: 'stone' });
  for (const X of [10, 13]) {
    const o = X < 11.5 ? -0.08 : 0.08;
    kit.quad([X + o, 0, -15], [X + o, DECK, SZ], [X + o, DECK + 1, SZ], [X + o, 1, -15], [1, 0, 0], C.white, 'plain', [1, 1, 1, 1]);
    kit.quad([X - o, 1, -15], [X - o, DECK + 1, SZ], [X - o, DECK, SZ], [X - o, 0, -15], [-1, 0, 0], C.white, 'plain', [1, 1, 1, 1]);
    beam([X, 1.0, -15], [X, DECK + 1.0, SZ], 0.04, '#9AA3AA');
    for (let i = 0; i < SN; i += 3) kit.collider.box(X, SZ + (i + 1.5) * SRUN, 0.16, 3 * SRUN, { y: DECK + (i * -DECK) / SN, h: 1.6, walk: false });
  }

  // Member Services desk (left), the BuzzCard gates, a glass barrier to the balcony, the navy directory pylon
  kit.box(-6.4, 0, -9.2, 1.0, 1.1, 6.0, C.navy, { solid: true, walk: false });
  kit.box(-6.4, 1.1, -9.2, 1.2, 0.05, 6.2, '#E8E2D2', { ao: [1, 1], bottom: true });
  kit.box(-7.85, 0, -9.2, 0.25, 3.4, 7.0, C.gold, { ao: [0.85, 1] });
  for (const z of [-7.2, -9.2, -11.2]) kit.box(-7.0, 1.15, z, 0.4, 0.35, 0.5, '#202428', { ao: [1, 1] });   // screens
  const GZ = -10.5;
  for (let x = -3.6; x <= 8.5; x += 1.15) {
    kit.box(x, 0, GZ, 0.24, 1.0, 1.3, '#B9C0C6', { solid: true, walk: false });
    kit.box(x, 1.0, GZ + 0.4, 0.24, 0.04, 0.3, '#111317', { ao: [1, 1], bottom: true });                   // card reader
  }
  kit.glass(8.6, GZ, 35.9, GZ, { y: 0, h: 1.05 });
  kit.box(22.25, 1.02, GZ, 27.3, 0.05, 0.08, '#9AA3AA', { ao: [1, 1] });
  kit.box(16, 0, -13.2, 1.5, 3.4, 0.35, C.navy, { solid: true, walk: false, ao: [0.9, 1] });
  for (const x of [22, 27, 32]) { kit.box(x, 0, -6, 2.2, 0.45, 0.6, '#5B6168', { solid: true }); }   // benches by the glass
  // trusses and a skylight strip under the white roof
  for (let z = -8; z >= -45; z -= 6) {
    const yb = 10.7, yt = 12.25;
    beam([AX0, yb, z], [AX1, yb, z], 0.1, C.white); beam([AX0, yt, z], [AX1, yt, z], 0.1, C.white);
    for (let i = 0; i < 20; i++) {
      const xa = AX0 + i * 2.5, xb = xa + 2.5;
      beam([xa, yb, z], [xa, yt, z], 0.05, C.white);
      beam(i % 2 ? [xa, yb, z] : [xa, yt, z], i % 2 ? [xb, yt, z] : [xb, yb, z], 0.05, C.white);
    }
    for (const x of [-2, 8, 18, 28, 38]) kit.light(x, z + 0.4, { y: 10.55, w: 3, d: 0.3 });
  }
  downQ(22, -47, 34, -6, 12.38, '#3A3F44', 'window', [0, 0, 8, 0, 8, 27, 0, 27]);
  // tall white steel columns rising past the balcony edge to the roof trusses, a gold band on the natatorium wall
  for (const x of [-4.5, 22, 34.5]) kit.column(x, -15.7, { y: DECK, h: 10.7 - DECK, r: 0.32, sides: 4, color: C.white });
  for (const z of [-22, -34]) kit.column(35.4, z, { y: DECK, h: 10.7 - DECK, r: 0.32, sides: 4, color: C.white });
  kit.box(17, DECK + 9.4, AZ0 + 0.06, AX1 - AX0 - 0.2, 0.7, 0.08, C.gold, { ao: [1, 1] });
  for (let x = -4; x < 36; x += 6) for (let z = -6; z > -14; z -= 4) kit.light(x, z, { y: -0.43, w: 1.2, d: 0.6 });   // under the balcony (hidden)

  // ================================================================ climbing wall (12 m of grey sculpted rock) and the floor
  const RZ0 = -46.5, RZ1 = -17.5, RH = 12.6;
  const bump = (y, z) => 0.35 + 0.3 * Math.sin(z * 0.9 + y * 0.35) * Math.cos(y * 0.7 - z * 0.25) + 0.22 * Math.sin(z * 2.1 + 1.3) * Math.sin(y * 1.7)
    + 0.9 * Math.exp(-((y - 7.5) ** 2) / 2.2) * (0.6 + 0.4 * Math.sin(z * 0.45)) + 0.5 * Math.exp(-((z + 26) ** 2) / 6) * Math.min(1, y / 4);
  {
    const g = new THREE.PlaneGeometry(RZ1 - RZ0, RH, 30, 14).rotateY(Math.PI / 2);   // normal +x, local x -> -z
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const y = P.getY(i) + RH / 2, z = P.getZ(i) + (RZ0 + RZ1) / 2;
      const edge = Math.min(1, (z - RZ0) / 1.5, (RZ1 - z) / 1.5, (RH - y) / 1.0);
      P.setX(i, bump(y, z) * Math.max(0, edge));
    }
    g.translate(0, RH / 2, (RZ0 + RZ1) / 2);
    g.computeVertexNormals();
    kit.add(g, C.rock, { x: AX0 + 0.05, y: DECK, kind: 'stone', ao: [0.8, 1.05] });
    const HC = ['#E24B8A', '#3FB65A', '#F2C230', '#2E7BD8', '#8A4FD0', '#F07A2A', '#EDEDED', '#D8362F'];
    for (let i = 0; i < 150; i++) {
      const z = RZ0 + 1.5 + kit.rand() * (RZ1 - RZ0 - 3), y = 0.3 + kit.rand() * (RH - 1.5), s = 0.12 + kit.rand() * 0.14;
      kit.box(AX0 + 0.05 + bump(y, z) + s * 0.3, DECK + y, z, s * 0.8, s, s, HC[(kit.rand() * HC.length) | 0], { ao: [0.85, 1] });
    }
    for (let z = RZ0 + 3; z < RZ1 - 2; z += 4.2) beam([AX0 + 1.2, DECK + 0.9, z], [AX0 + 0.6, DECK + RH - 0.4, z], 0.018, z % 2 > 0 ? '#7E5BC9' : '#3A6FD0');
    kit.box(AX0 + 1.6, DECK, (RZ0 + RZ1) / 2, 2.6, 0.32, RZ1 - RZ0, '#2E4A6E', { solid: true, ao: [0.85, 1] });   // crash pads
    kit.box(AX0 + 0.25, DECK + RH, (RZ0 + RZ1) / 2, 0.5, 0.25, RZ1 - RZ0 + 0.4, C.white, { ao: [1, 1] });
    kit.collider.box(AX0 + 0.6, (RZ0 + RZ1) / 2, 1.2, RZ1 - RZ0, { y: DECK + 0.32, h: RH, walk: false });
    // Kilter board: a 12 ft board leaning out beside the wall
    const KZ = AZ0 + 1.95;   // fully inside the atrium (the board is 3.6 m wide)
    const kb = new THREE.BoxGeometry(0.12, 3.6, 3.6).translate(0, 1.8, 0).rotateZ(-0.6);
    kit.add(kb, '#1C2B44', { x: AX0 + 0.4, y: DECK + 0.3, z: KZ, ao: [0.9, 1] });
    for (let i = 0; i < 24; i++) { const t = 0.3 + (i % 6) * 0.55, u = -0.9 + ((i / 6) | 0) * 0.6; kit.box(AX0 + 0.5 + t * Math.sin(0.6) + 0.07, DECK + 0.3 + t * Math.cos(0.6), KZ + u, 0.08, 0.08, 0.1, HC[i % 8]); }
  }
  kit.box(5.5, DECK, -16.0, 4.5, 1.05, 0.9, C.navy, { solid: true, walk: false });
  kit.box(5.5, DECK + 1.05, -16.0, 4.7, 0.05, 1.0, '#E8E2D2', { ao: [1, 1], bottom: true });
  // cardio rows facing the natatorium wall, strength racks between the stair and the rock
  for (const [z, kindM] of [[-44.5, 0], [-41, 0], [-36.5, 1], [-33, 1], [-28.5, 1]]) {
    for (let x = 16; x <= 34; x += 1.25) {
      if (kindM === 0) {
        kit.box(x, DECK, z, 0.8, 0.25, 1.9, '#2A2C30', { solid: true, walk: false });
        kit.box(x, DECK + 0.25, z - 0.82, 0.07, 1.1, 0.07, '#4A4F56'); kit.box(x, DECK + 1.25, z - 0.85, 0.75, 0.35, 0.18, '#1D1F22', { bottom: true });
      } else {
        kit.box(x, DECK, z, 0.6, 0.35, 1.7, '#3B3F45', { solid: true, walk: false });
        kit.box(x, DECK + 0.35, z - 0.65, 0.12, 1.25, 0.12, '#55595F'); kit.box(x, DECK + 1.45, z - 0.7, 0.5, 0.3, 0.12, '#1D1F22', { bottom: true });
      }
    }
  }
  for (let x = -1.5; x <= 7.5; x += 3) for (let z = -21; z >= -45; z -= 4) {
    for (const [px, pz] of [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]]) kit.box(x + px, DECK, z + pz, 0.08, 2.3, 0.08, '#1C1D20', { ao: [0.9, 1] });
    kit.box(x, DECK + 2.25, z, 1.3, 0.08, 1.3, '#1C1D20', { bottom: true, ao: [1, 1] });
    kit.box(x, DECK + 1.35, z, 2.1, 0.04, 0.04, '#B9BEC4', { ao: [1, 1] });                                             // the bar
    for (const s of [-1, 1]) kit.box(x + s * 0.92, DECK + 1.12, z, 0.06, 0.46, 0.46, '#222326');
    kit.box(x, DECK, z + 1.3, 0.35, 0.45, 1.2, '#4A1E22', { ao: [0.9, 1] });                                            // bench
    kit.collider.box(x, z, 1.4, 1.4, { y: DECK, h: 2.3, walk: false });
  }
  for (let x = 14; x < 34; x += 3.2) kit.box(x + 1.4, DECK, -16.4, 2.8, 0.9, 0.6, '#25272B', { solid: true, walk: false }); // dumbbell racks
  for (let x = 14.2; x < 34; x += 0.4) for (const y of [0.55, 0.9]) kit.box(x, DECK + y, -16.4, 0.28, 0.12, 0.14, '#3A3C40');
  for (let x = -2; x < 36; x += 6) for (let z = -20; z > -47; z -= 6.5) kit.light(x, z, { y: 12.36, w: 1.6, d: 0.6 });

  // ================================================================ the natatorium
  kit.room({
    x0: NX0, z0: NZ0, x1: NX1, z1: AZ0, y: DECK, h: NH, wall: C.cream, ceil: C.soffit, ceilKind: 'plain', noFloor: true,
    open: [
      { side: 'front', at: 39 - NX0, w: 3, h: 3, y: -DECK },
    ],
    shared: ['front'],
    windows: [
      ...[-56, -66, -76, -86, -96, -106, -116, -126, -136].map((z) => ({ side: 'left', at: z - NZ0, w: 6.6, h: 11, y: 3.4, pane: 1.65, rows: 4 })),
      { side: 'right', at: 49, w: 92, h: 3.2, y: 13.6, pane: 1.6, rows: 2 },
      { side: 'back', at: 29.5, w: 52, h: 3.2, y: 13.6, pane: 1.6, rows: 2 },
    ],
  });
  // deck around the two pools; the pools themselves block walking (no swimming)
  const [cx0, cz0, cx1, cz1] = COMP, [dx0, dz0, dx1, dz1] = DIVE;
  floorQ(NX0, NZ0, cx0, AZ0, DECK, C.deck, 'tile');
  floorQ(cx1, NZ0, NX1, AZ0, DECK, C.deck, 'tile');
  floorQ(cx0, cz1, cx1, AZ0, DECK, C.deck, 'tile');
  floorQ(cx0, dz1, cx1, cz0, DECK, C.deck, 'tile');
  floorQ(cx0, NZ0, cx1, dz0, DECK, C.deck, 'tile');
  floorQ(dx1, dz0, cx1, dz1, DECK, C.deck, 'tile');
  kit.collider.floor(NX0, NZ0, NX1, AZ0, DECK);
  const WY = DECK - 0.22;   // water level, just under the gutter
  for (const [x0, z0, x1, z1] of [COMP, DIVE]) {
    kit.collider.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, { y: DECK - 3, h: 3.06, walk: false });
    const yb = WY - 0.05;
    kit.quad([x0, yb, z0], [x1, yb, z0], [x1, DECK, z0], [x0, DECK, z0], [0, 0, 1], C.tile, 'tile');
    kit.quad([x1, yb, z1], [x0, yb, z1], [x0, DECK, z1], [x1, DECK, z1], [0, 0, -1], C.tile, 'tile');
    kit.quad([x0, yb, z1], [x0, yb, z0], [x0, DECK, z0], [x0, DECK, z1], [1, 0, 0], C.tile, 'tile');
    kit.quad([x1, yb, z0], [x1, yb, z1], [x1, DECK, z1], [x1, DECK, z0], [-1, 0, 0], C.tile, 'tile');
  }
  // starting blocks at both ends of the 50 m pool, a bulkhead across it, backstroke flags and pennants overhead
  for (let i = 0; i < 10; i++) {
    const x = cx0 + 1.25 + i * 2.5;
    for (const [z, s] of [[cz1 + 0.45, 1], [cz0 - 0.45, -1]]) {
      kit.box(x, DECK, z, 0.12, 0.7, 0.12, '#9AA0A6');
      kit.box(x, DECK + 0.7, z - s * 0.05, 0.55, 0.08, 0.7, '#F4F3EF', { yaw: 0, bottom: true, ao: [1, 1] });
    }
  }
  kit.box((cx0 + cx1) / 2, WY - 0.1, -83, cx1 - cx0, 0.42, 1.4, '#F4F3EF', { ao: [0.9, 1] });
  for (const z of [cz1 - 5, cz0 + 5, dz1 - 3, dz0 + 4]) {
    const x0 = z < cz0 ? dx0 : cx0, x1 = z < cz0 ? dx1 : cx1;
    beam([x0 - 0.6, DECK + 1.9, z], [x1 + 0.6, DECK + 1.9, z], 0.012, '#30343A');
    for (const x of [x0 - 0.6, x1 + 0.6]) kit.box(x, DECK, z, 0.07, 2.0, 0.07, '#B9BEC4');
    for (let x = x0, i = 0; x < x1 - 0.2; x += 0.5, i++) pennant(x, x + 0.4, DECK + 1.9, z, 0.32, i % 2 ? '#EAAA00' : '#1D2D4F');
  }
  for (const z of [-62, -74, -86, -98, -118, -130]) {
    beam([NX0, 8.2, z], [24, 8.2, z], 0.015, '#30343A');
    for (let x = NX0 + 1, i = 0; x < 23; x += 1.5, i++) pennant(x, x + 1.2, 8.2, z, 1.9, i % 2 ? '#EAAA00' : '#1D2D4F');
  }
  // lifeguard chairs and a row of blue bleachers on the south deck
  for (const [x, z] of [[cx1 + 1.2, -70], [cx0 - 1.2, -96], [dx0 - 1.2, -124]]) {
    for (const [px, pz] of [[-0.3, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.3, 0.3]]) kit.box(x + px, DECK, z + pz, 0.06, 1.9, 0.06, '#F4F3EF');
    kit.box(x, DECK + 1.9, z, 0.7, 0.08, 0.7, '#F4F3EF', { bottom: true }); kit.box(x, DECK + 1.98, z + 0.3, 0.7, 0.6, 0.06, '#C8102E');
  }
  for (let i = 0; i < 4; i++) kit.box(NX0 + 1 + i * 0.7, DECK, -66, 0.7 * (4 - i) + 0.01, 0.42 * (i + 1), 8 - 0.02 * i, '#2F5C9E', { solid: true, ao: [0.85, 1] });

  // the stands: 12 concrete rows down from the concourse, teal seats in sections, a front rail and aisle steps
  const SZ1 = AZ0 - 0.004, SLEN = SZ1 - SZ0;
  for (let i = 0; i < ROWS; i++) {
    const xb = STAND_X - RUN * i, xf = xb - RUN, top = -RISE * (i + 1);
    kit.box((xf + xb) / 2, DECK, (SZ0 + SZ1) / 2, RUN, top - DECK, SLEN, C.concrete, { solid: true, bottom: false, ao: [0.75, 1] });
    const bounds = [SZ0, ...[...AISLES].reverse(), SZ1];
    for (let s = 0; s < bounds.length - 1; s++) {
      const za = bounds[s] + (s ? 0.65 : 0.2), zb = bounds[s + 1] - (s < bounds.length - 2 ? 0.65 : 0.2), zm = (za + zb) / 2;
      kit.box(xf + 0.32, top, zm, 0.46, 0.42, zb - za, C.seat, { kind: 'tile', ao: [0.8, 1] });
      kit.box(xf + 0.6, top + 0.3, zm, 0.08, 0.55, zb - za, C.seatB, { kind: 'tile', ao: [0.9, 1] });
    }
  }
  const SFX = STAND_X - RUN * ROWS, SFY = -RISE * ROWS;
  {
    const gaps = [SZ0, ...[...AISLES].reverse().flatMap((z) => [z - 0.7, z + 0.7]), SZ1];
    for (let i = 0; i < gaps.length; i += 2) kit.railing(SFX + 0.06, gaps[i], SFX + 0.06, gaps[i + 1], { y: SFY, h: 1.0, color: '#9AA3AA' });
    for (const z of AISLES) kit.stairs(SFX - 7 * 0.32, z, { y: DECK, n: 7, rise: (SFY - DECK) / 7, run: 0.32, w: 1.3, yaw: Math.PI / 2, color: C.concrete });
  }
  kit.box(40, DECK, (NZ0 + SZ1) / 2, NX1 - STAND_X, -DECK, SZ1 - NZ0, '#CFC9BC', { solid: true, bottom: false, kind: 'tile' });   // concourse
  kit.wall(SFX + 0.01, SZ0, STAND_X, SZ0, { y: DECK, h: -DECK + 1.05, t: 0.25, color: C.cream });
  for (let z = -54; z > NZ0; z -= 9) kit.box(43.75, 0, z, 0.2, 2.3, 1.8, '#5A4A3A', { ao: [0.8, 1] });                   // concourse doors

  // the east wall: the gold Olympic panel with the scoreboard, square windows of the rooms behind
  kit.box(5.5, DECK, AZ0 - 0.12, 11, NH, 0.2, C.panel, { ao: [0.85, 1] });
  kit.box(5.5, DECK, AZ0 - 0.25, 10.98, 3.4, 0.08, C.goldband, { ao: [0.8, 1] });
  kit.box(5.5, DECK, AZ0 - 0.3, 2.2, 2.6, 0.06, '#5A4A3A', { ao: [0.85, 1] });
  kit.box(5.5, 1.2, AZ0 - 0.3, 7.6, 3.6, 0.3, '#15171B', { ao: [1, 1] });
  for (const y of [5.6, 8.6]) for (let x = NX0 + 1.5; x < NX1 - 1; x += 3.4) {
    if (x > -0.5 && x < 11.5) continue;
    kit.box(x, y, AZ0 - 0.04, 1.0, 1.0, 0.04, '#F2EFE6', { kind: 'light', ao: [1, 1] });
  }
  // V columns raking up to the soffit between the south windows, deep white beams across the hall, light strips
  for (let z = -51; z > NZ0; z -= 10) {
    for (const s of [-1, 1]) beam([NX0 + 2.4, DECK, z], [NX0 + 0.35, DECK + NH - 1.8, z + s * 2.6], 0.32, C.white);
    kit.collider.circle(NX0 + 2.3, z, 0.6, { y: DECK, h: 3, walk: false });
  }
  for (let z = -52; z > NZ0; z -= 7) kit.box((NX0 + NX1) / 2, DECK + NH - 1.8, z, NX1 - NX0, 1.8, 0.7, C.white, { top: false, bottom: true, ao: [0.9, 1] });
  for (let z = -55.5; z > NZ0 + 2; z -= 7) for (const x of [-9, 1, 11, 21, 31, 40]) kit.light(x, z, { y: DECK + NH - 0.02, w: 0.45, d: 4.8 });
  for (let z = -52; z > NZ0; z -= 7) for (const x of [-4, 6, 16, 26, 36]) kit.light(x, z, { y: DECK + NH - 1.82, w: 0.8, d: 0.45 });

  // the 10 m dive tower at the west end, springboards beside it
  {
    const tx = (dx0 + dx1) / 2, W = '#EFEFEB';
    kit.box(tx, DECK, -141, 4, 10.4, 2, W, { solid: true, walk: false, ao: [0.8, 1] });
    for (const [x, y, w] of [[tx, 10, 5], [tx - 4.5, 7.5, 3], [tx + 4.5, 5, 3], [tx - 4.5, 3, 3], [tx + 4.5, 1, 3]]) {
      kit.box(x, DECK + y - 0.5, -139.24, w, 0.5, 5.48, W, { bottom: true, ao: [0.85, 1] });
      if (x !== tx && y > 4) kit.box(x, DECK, -141.4, 0.6, y - 0.5, 0.6, W, { solid: true, walk: false, ao: [0.8, 1] });
      for (const s of [-1, 1]) kit.railing(x + s * (w / 2 - 0.05), -142, x + s * (w / 2 - 0.05), -137.5, { y: DECK + y, h: 1.0, color: '#B9BEC4' });
    }
    for (const [x, y] of [[dx1 - 2.5, 1], [dx1 - 5.5, 3], [dx0 + 2, 1]]) {
      kit.box(x, DECK, -139.6, 0.8, y, 1.2, '#4A6FA8', { solid: true, walk: false, ao: [0.85, 1] });
      kit.box(x, DECK + y, -137.4, 0.5, 0.08, 4.8, '#F2F0E8', { bottom: true, ao: [1, 1] });
    }
  }
  kit.box(-5, DECK + 4.2, NZ0 + 0.1, 8, 3.2, 0.12, C.navy, { ao: [1, 1] });
  for (let i = 0; i < 5; i++) kit.box(-5, DECK + 4.5 + i * 0.55, NZ0 + 0.17, 7.2, 0.05, 0.02, '#C9D6E8', { ao: [1, 1] });
  kit.box(20, DECK, NZ0 + 0.06, 2.2, 2.6, 0.1, '#5A4A3A', { ao: [0.85, 1] });

  // ================================================================ signs (generic text only), packed in pairs so the 1024 px atlas holds them all
  const S = (t, x, y, z, yaw, w, h, bg, fg, glow) => kit.sign(t, x, y, z, { yaw, w, h, bg, fg, glow });
  const DIR = (t, i, fg = '#F1E6C4') => S(t, 16, 2.85 - i * 0.44, -13.01, Math.PI, 1.3, 0.34, C.navy, fg);
  S('GEORGIA TECH', 5.5, 5.5, AZ0 - 0.32, 0, 7.6, 1.0, '#F4F2EA', '#003057');                       // scoreboard header
  S('EXIT', 0, 2.95, -0.68, 0, 0.8, 0.28, '#1E6B3A', '#FFFFFF', true);
  S('JACKETS  22.47', 5.5, 3.0, AZ0 - 0.47, 0, 6.8, 1.1, '#15171B', '#F2B33D', true);                // the scoreboard
  DIR('FITNESS CENTER', 0);
  S('MEMBER SERVICES', -7.7, 2.8, -9.2, Math.PI / 2, 4.4, 0.7, C.navy, '#F1E6C4');
  DIR('CLIMBING WALL', 1);
  S('CLIMBING WALL', AX0 + 0.6, DECK + RH + 1.0, -32, Math.PI / 2, 5, 0.8, C.navy, '#F1E6C4');
  DIR('AQUATIC CENTER', 2);
  S('FITNESS CENTER', 24, DECK + 4.9, -15.23, 0, 5.2, 0.8, C.navy2, '#F1E6C4');
  DIR('GYM  ·  TRACK  4-5', 3, '#C9D6E8');
  S('MAIN ISSUE', 5.5, DECK + 3.2, -15.23, 0, 2.6, 0.5, '#EAAA00', '#0F2A4C');
  S('RECORDS', -5, DECK + 7.0, NZ0 + 0.19, Math.PI, 3, 0.55, C.navy, '#EAAA00');
  S('GEORGIA TECH', (DIVE[0] + DIVE[2]) / 2, DECK + 9.75, -136.48, Math.PI, 4.6, 0.5, '#EFEFEB', '#003057');   // the 10 m platform
  S('McAULEY AQUATIC CENTER', 39, 3.6, AZ0 - 0.14, 0, 5.4, 0.5, C.navy, '#F1E6C4');
  S('SITE OF THE 1996 SUMMER OLYMPIC GAMES', 5.5, 0.4, AZ0 - 0.24, 0, 8.4, 0.55, C.panel, '#2A2A2A');
  S('SPECTATOR SEATING', 39, 3.6, AZ0 + 0.14, Math.PI, 3.6, 0.45, C.navy, '#F1E6C4');

  // ================================================================ water (its own mesh: lanes, ropes and the dive-well letters in the shader)
  const water = waterMesh(ctx, WY);
  return { group: water };
}

// Two water rectangles in room-local metres. uv = metres in the pool (x across, y from the east end), aP 0 = 50 m
// pool, 1 = dive well. The bottom pattern wobbles; lane ropes ride on the surface; "GT" in plain letters on the
// dive-well floor (a canvas texture, no logo).
function waterMesh(ctx, y) {
  const { lin, litMaterial } = ctx.look;
  const p = [], n = [], c = [], uv = [], k = [];
  for (const [[x0, z0, x1, z1], hex, kind] of [[COMP, '#3E97C8', 0], [DIVE, '#1E4F80', 1]]) {
    const col = lin(hex), L = z1 - z0;
    const V = [[x0, z1, 0, 0], [x1, z1, x1 - x0, 0], [x1, z0, x1 - x0, L], [x0, z0, 0, L]];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [x, z, u, v] = V[i];
      p.push(x, y, z); n.push(0, 1, 0); c.push(col.r, col.g, col.b); uv.push(u, v); k.push(kind);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aP', new THREE.Float32BufferAttribute(k, 1));
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 128;
  const x2 = cv.getContext('2d');
  x2.fillStyle = '#000'; x2.fillRect(0, 0, 256, 128);
  x2.fillStyle = '#fff'; x2.font = '800 120px system-ui, sans-serif'; x2.textAlign = 'center'; x2.textBaseline = 'middle';
  x2.fillText('GT', 128, 70);
  const tex = new THREE.CanvasTexture(cv);
  const mat = litMaterial({
    vertexColors: true,
    vertexPars: 'attribute float aP; varying float vP; varying vec2 vQ;',
    vertexMain: 'vP = aP; vQ = uv;',
    fragmentPars: 'varying float vP; varying vec2 vQ; uniform sampler2D uGT; uniform vec3 uNavy; uniform vec3 uGold; uniform vec3 uLine; uniform vec3 uGTc;',
    uniforms: { uGT: { value: tex }, uNavy: { value: ctx.look.linV('#14284A') }, uGold: { value: ctx.look.linV('#E8B020') }, uLine: { value: ctx.look.linV('#13284F') }, uGTc: { value: ctx.look.linV('#8EC6E6') } },
    fragmentMain: /* glsl */ `
      vec2 q = vQ;
      float t = uTime;
      float w1 = vnoise(q * 0.8 + vec2(t * 0.35, t * 0.21)), w2 = vnoise(q * 1.6 - vec2(t * 0.27, -t * 0.31) + 40.0);
      vec2 b = q + (vec2(w1, w2) - 0.5) * 0.14;
      vec3 wcol = vColor;
      float rope = 0.0;
      vec3 ropeCol = uGold;
      if (vP < 0.5) {
        float lc = abs(fract(b.x / 2.5) - 0.5) * 2.5;
        float line = (1.0 - smoothstep(0.12, 0.17, lc)) * step(2.0, b.y) * step(b.y, 48.0);
        float tee = (1.0 - smoothstep(0.5, 0.56, lc)) * max(1.0 - smoothstep(0.14, 0.2, abs(b.y - 2.0)), 1.0 - smoothstep(0.14, 0.2, abs(b.y - 48.0)));
        wcol = mix(wcol, uLine, max(line, tee) * 0.85);
        float d = abs(fract(q.x / 2.5 + 0.5) - 0.5) * 2.5;
        rope = (1.0 - smoothstep(0.06, 0.09, d)) * step(1.0, q.x) * step(q.x, 24.0);
        float seg = mod(floor(q.y / 0.45), 2.0);
        ropeCol = (q.y < 5.0 || q.y > 45.0) ? uGold : mix(uNavy, uGold, seg);
      } else {
        vec2 gq = 0.5 - (b - vec2(11.5, 12.5)) / vec2(17.0, 8.5);   // tops toward the east end: reads from the tower
        if (gq.x > 0.0 && gq.x < 1.0 && gq.y > 0.0 && gq.y < 1.0) wcol = mix(wcol, uGTc, texture(uGT, gq).r * 0.8);
      }
      float caust = smoothstep(0.5, 0.62, vnoise(b * 2.2 + t * 0.4)) * smoothstep(0.45, 0.6, vnoise(b * 2.9 - t * 0.33 + 17.0));
      wcol += vec3(0.05, 0.09, 0.1) * caust;
      vec3 V = normalize(uCamPos - vWorld);
      float fr = pow(1.0 - clamp(V.y, 0.0, 1.0), 4.0);
      albedo = mix(wcol, ropeCol, rope);
      emissive = (wcol * 0.22 + vec3(0.45, 0.5, 0.55) * fr * 0.45) * (1.0 - rope);
    `,
  });
  const m = new THREE.Mesh(g, mat);
  m.name = 'crc-water';
  return m;
}
