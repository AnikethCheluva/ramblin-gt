// Price Gilbert Library (renewed 2020) inside, with the link to Crosland Tower. Research: research/interiors/library.md.
// You come in by the Grove Level doors at the east end of PG's north face (the landmark's "PRICE GILBERT LIBRARY" doors).
// - Grove Level (y 0, 3.4 m): full north glass under an amber wood-batten ceiling with linear LEDs, round dark columns,
//   the INFODesk and Gadgets shelf, the 40 ft curved Interactive Media Zone screen, study tables and workstations,
//   Sideways Cafe in the SE corner (walnut counter, subway tile, the sepia Sideways mural) and the link east to Crosland.
// - A light wood stair up to Level 1: the double-height reading room behind the big north glass (blue-grey mullions,
//   three tiers), long walnut tables, round dark columns, the navy east wall with its white clock and the light wood
//   stair up to the Level 2 mezzanine (glass rail, wood fascia) along the south side.
// - Crosland's Grove book room through the link: double height under a field of white cylinder pendants.
// Local frame: origin at the door, -z = south (into PG), +x = west. Built with the kit: 1 opaque mesh, 1 glass mesh and
// 1 small mesh for the IMZ screen (animated), the mural (canvas) and the painted views out of the three north glass walls.

export const meta = {
  key: 'library',
  name: 'Price Gilbert Library',
  landmark: 'crosland_pg',
  // The Grove Level doors, just outside the recessed glass under the cantilever (crosland_pg: s -33.85, t PN + 2.0).
  doors: [{ x: 166.92, z: 19.26, yaw: 0.0117, label: 'Enter Price Gilbert Library' }],
  spawn: { x: 0, y: 0, z: -4.4, yaw: 0 },
  exits: [{ x: 0, z: -1.3, r: 1.6, label: 'Leave Price Gilbert Library' }],
  camDist: 3.8,
};

// Levels (local y): Grove 0, its wood ceiling 3.4; Level 1 = the plaza level 3.82 (crosland_pg LP); the Level 2
// mezzanine 7.72; the reading room ceiling 10.72 (under the frame's middle band).
const L1 = 3.82, L2 = 7.72, TOP = 10.72, GC = 3.4;
const E = -3.9, W = 50.0, NG = -0.5, S = -29.6;        // Grove: east wall, west wall, north glass, south wall
const NR = 1.75, SR = -17.5, MZ = -11.5;                // reading room: north glass (cantilevered), south wall, mezzanine edge
const COLS = [4.5, 12.9, 21.3, 29.7, 38.1, 46.5];       // the 8.42 m bays of PG's south face
const C = {
  conc: '#A39E96', woodCeil: '#C9935A', col: '#3E4246', wall: '#E4E2DD', carpet: '#4A4C50', navy: '#2E4560',
  walnut: '#7A4A2C', black: '#2B2D30', lightWood: '#D8B98A', quartz: '#F0EFEC', tile: '#F4F4F2', steel: '#C4C8CB',
  mull: '#2F3B4E', white: '#EEEEEC', fascia: '#B98A55',
};

export async function build(ctx, kit) {
  const { THREE } = ctx;
  const PI = Math.PI;
  const floorQ = (x0, z0, x1, z1, y, color, kind) => { kit.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], color, kind); kit.collider.floor(x0, z0, x1, z1, y); };
  const ceilQ = (x0, z0, x1, z1, y, color, kind) => { kit.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0], color, kind); kit.ceiling(x0, z0, x1, z1, y); };

  // ================================================================ Grove Level
  floorQ(E, S, W, NG, 0, C.conc, 'stone');
  // North glass from the floor to the wood ceiling, 1.6 m panes (the facade's rhythm), with the entrance doors: the
  // view out (gravel bed, the Grove's trees) is painted in screens() below.
  kit.collider.box((E + W) / 2, NG + 0.25, W - E + 1, 0.5, { y: -1, h: GC + 1, walk: false });   // stops at the Grove ceiling: L1 has its own glass
  for (const x of [-2.2, -1.1, 0, 1.1, 2.2]) kit.box(x, 0, NG - 0.06, 0.07, 2.4, 0.07, '#2E3A44', { ao: [1, 1] });   // door stiles
  kit.box(0, 2.4, NG - 0.06, 4.5, 0.09, 0.09, '#2E3A44', { ao: [1, 1] });
  for (const x of [-1.65, -0.55, 0.55, 1.65]) kit.box(x + (x < 0 ? 0.35 : -0.35), 1.0, NG - 0.13, 0.03, 0.03, 0.06, C.steel, { ao: [1, 1] });   // pulls
  // Glass vestibule (airlock), a walk-off mat.
  kit.glass(-2.3, NG - 0.05, -2.3, -3.3, { h: 2.6 });
  kit.glass(2.3, NG - 0.05, 2.3, -3.3, { h: 2.6 });
  kit.glass(-2.3, -3.3, -1.0, -3.3, { h: 2.6 }); kit.glass(1.0, -3.3, 2.3, -3.3, { h: 2.6 });
  kit.box(-2.3, 2.6, -1.9, 0.08, 0.08, 2.8, '#2E3A44', { ao: [1, 1] }); kit.box(2.3, 2.6, -1.9, 0.08, 0.08, 2.8, '#2E3A44', { ao: [1, 1] });
  kit.box(0, 2.6, -3.3, 4.7, 0.08, 0.08, '#2E3A44', { ao: [1, 1] });
  kit.box(0, 0, -1.95, 4.4, 0.012, 2.6, '#2B2D30', { ao: [1, 1] });
  // Walls: east (the link to Crosland through it), west, south. White inside.
  kit.wall(E - 0.1, NG, E - 0.1, S, { h: GC + 0.05, color: C.wall, open: [{ at: 19.0, w: 3.0, h: 2.8 }] });
  kit.wall(W + 0.1, NG, W + 0.1, S, { h: GC + 0.05, color: C.wall });
  kit.wall(E, S - 0.1, W, S - 0.1, { h: GC + 0.05, color: C.wall });
  // Wood batten ceiling over the south band (the Level 1 slab's underside covers the rest), linear LEDs.
  ceilQ(E, S, W, SR, GC - 0.01, C.woodCeil, 'wood');
  for (let x = E + 1.7; x < W - 1; x += 3.2) {
    for (const [z0, z1] of [[-1.2, -8.0], [-11.0, -17.0], [-18.2, -23.4], [-24.6, -29.0]]) {
      if (x > 25 && x < 33.4 && z0 === -1.2) { kit.light(x, -4.4, { y: GC - 0.02, w: 0.07, d: 6.2, color: '#FFE6C0' }); continue; }   // stops short of the stair well
      kit.light(x, (z0 + z1) / 2, { y: GC - 0.02, w: 0.07, d: z0 - z1, color: '#FFE6C0' });
    }
  }
  for (const x of COLS) for (const z of [-2.0, -12.5, -21.0]) kit.column(x, z, { h: GC, r: 0.3, color: C.col });

  // ---------------------------------------------------------------- INFODesk and Gadgets (straight ahead of the door)
  kit.box(5.0, 0, -8.6, 6.0, 1.0, 0.8, C.walnut, { kind: 'wood', solid: true, walk: false });
  kit.box(5.0, 1.0, -8.55, 6.2, 0.05, 0.95, C.quartz, { ao: [1, 1], bottom: true });
  kit.box(5.0, 0, -8.18, 6.0, 0.12, 0.04, C.steel, { ao: [1, 1] });
  for (const x of [3.2, 5.0, 6.8]) { kit.box(x, 1.05, -8.75, 0.55, 0.36, 0.04, '#1C1E22', { ao: [1, 1], bottom: true }); kit.box(x, 1.05, -8.8, 0.06, 0.1, 0.06, '#1C1E22'); }
  kit.sign('INFODesk', 5.0, 2.75, -8.6, { yaw: PI, w: 2.4, h: 0.5, bg: '#003057', fg: '#FFFFFF' });
  kit.box(5.0, 2.98, -8.6, 0.02, GC - 2.98, 0.02, '#30302E', { top: false, bottom: false });
  kit.shelf(5.0, -10.45, { w: 5.4, h: 1.9, d: 0.45, yaw: PI, color: '#ECEBE8', books: false });
  for (let i = 0; i < 16; i++) {
    const x = 2.7 + (i % 8) * 0.62, y = 0.55 + Math.floor(i / 8) * 0.72;
    kit.box(x, y, -10.15, 0.32 + kit.rand() * 0.14, 0.12 + kit.rand() * 0.12, 0.2, ['#2B2D30', '#5E6670', '#B3A369', '#3E6DA8'][i % 4], { ao: [0.9, 1], bottom: true });
  }
  kit.sign('GADGETS', 5.0, 2.12, -10.2, { yaw: PI, w: 1.5, h: 0.34, bg: '#2B2D30', fg: '#EAD9A0' });

  // ---------------------------------------------------------------- the Interactive Media Zone: a 12.6 m curved screen
  const IC = [12.0, -8.0], IR = 9.0, A0 = -0.70, A1 = 0.70, NSEG = 12;
  const arc = (a, r) => [IC[0] + Math.cos(a) * r, IC[1] + Math.sin(a) * r];
  for (let i = 0; i < NSEG; i++) {
    const [ax, az] = arc(A0 + ((A1 - A0) * i) / NSEG, IR + 0.12), [bx, bz] = arc(A0 + ((A1 - A0) * (i + 1)) / NSEG, IR + 0.12);
    kit.wall(ax, az, bx, bz, { h: GC, t: 0.26, color: '#2B2E33' });
  }
  for (let i = 0; i < 10; i++) {                         // ten touch-tablet stations facing the screen
    const a = -0.56 + (1.12 * i) / 9, [x, z] = arc(a, 6.6);
    kit.cyl(x, 0, z, 0.035, 0.95, C.steel, { sides: 6 });
    kit.box(x, 0.95, z, 0.32, 0.03, 0.24, '#1C1E22', { yaw: -a + PI / 2, bottom: true });
  }
  kit.sign('INTERACTIVE MEDIA ZONE', arc(0, IR - 0.02)[0], 2.75, IC[1], { yaw: -PI / 2, w: 3.0, h: 0.4, bg: '#2B2E33', fg: '#EAD9A0' });

  // ---------------------------------------------------------------- open study: lounge by the glass, tables, workstations
  for (const x of [25.5, 33.9, 42.3]) {                  // lounge chairs (centred in the column bays) and low tables along the north glass
    for (const dx of [-1.1, 1.1]) {
      kit.box(x + dx, 0, -1.9, 0.85, 0.42, 0.8, dx < 0 ? '#4F8C98' : '#5E6670', { ao: [0.8, 1] });
      kit.box(x + dx, 0.42, -2.25, 0.85, 0.4, 0.14, dx < 0 ? '#4F8C98' : '#5E6670', { ao: [0.9, 1], bottom: true });
    }
    kit.cyl(x, 0, -1.6, 0.35, 0.42, C.walnut, { sides: 12, kind: 'wood' });
  }
  const studyTable = (x, z, w, y = 0, seat = C.black, top = C.walnut) => {
    kit.table(x, z, { y, w, d: 1.2, top });
    const n = Math.max(1, Math.round(w / 1.3));
    for (let i = 0; i < n; i++) {
      const cx = x - w / 2 + (w / n) * (i + 0.5);
      kit.chair(cx, z - 0.85, { y, yaw: 0, color: seat });
      kit.chair(cx, z + 0.85, { y, yaw: PI, color: seat });
    }
  };
  for (const x of [26.0, 34.5, 43.0]) studyTable(x, -5.6, 5.0);
  for (const x of [36.0, 44.5]) studyTable(x, -9.6, 5.0);
  for (let r = 0; r < 3; r++) {                          // community workstations: rows of desks with monitors
    const z = -14.6 - r * 2.6;
    for (const x of [28.5, 33.5, 38.5, 43.5]) {
      kit.table(x, z, { w: 4.2, d: 0.8, top: '#ECEBE8', kind: 'plain' });
      for (const dx of [-1.4, 0, 1.4]) {
        kit.box(x + dx, 0.75, z + 0.15, 0.56, 0.36, 0.03, '#1C1E22', { ao: [1, 1], bottom: true });
        kit.box(x + dx, 0.75, z + 0.2, 0.05, 0.12, 0.05, '#1C1E22');
        kit.chair(x + dx, z - 0.65, { yaw: 0, color: C.black });
      }
    }
  }
  // Back-of-house wall: elevators, restrooms, study rooms.
  kit.wall(9.0, -24.0, W, -24.0, { h: GC, color: C.wall });
  for (const x of [20.2, 22.6]) { kit.box(x, 0, -23.86, 1.1, 2.2, 0.06, C.steel, { ao: [0.9, 1] }); kit.box(x, 0, -23.84, 0.02, 2.2, 0.08, '#8E9398'); }
  kit.box(21.4, 0, -23.88, 4.0, 2.7, 0.04, '#D8B98A', { kind: 'wood', ao: [0.85, 1] });
  kit.sign('ELEVATORS', 21.4, 2.95, -23.84, { yaw: PI, w: 1.5, h: 0.3, bg: '#2B2D30' });
  for (const x of [13.0, 15.4]) kit.box(x, 0, -23.86, 1.0, 2.2, 0.06, '#5E6670', { ao: [0.9, 1] });
  kit.sign('RESTROOMS', 14.2, 2.55, -23.84, { yaw: PI, w: 1.5, h: 0.3, bg: '#2B2D30' });
  for (const x of [30, 35, 40, 45]) kit.box(x, 0, -23.86, 1.0, 2.2, 0.06, C.walnut, { kind: 'wood', ao: [0.9, 1] });
  kit.sign('GROUP STUDY', 37.5, 2.55, -23.84, { yaw: PI, w: 1.6, h: 0.3, bg: '#2B2D30' });

  // ---------------------------------------------------------------- Sideways Cafe (SE corner)
  kit.box(2.55, 0, S + 0.06, 13.0, GC - 0.02, 0.06, C.tile, { kind: 'tile', ao: [0.9, 1] });          // subway-tile back wall
  kit.box(2.0, 0, S + 0.45, 10.0, 0.92, 0.65, '#ECEBE8', { solid: true, walk: false });              // back counter
  kit.box(2.0, 0.92, S + 0.45, 10.0, 0.04, 0.7, C.quartz, { ao: [1, 1], bottom: true });
  for (const [x, w] of [[-1.2, 0.6], [0.2, 0.7], [4.4, 0.5]]) kit.box(x, 0.96, S + 0.4, w, 0.5, 0.45, C.steel, { ao: [0.85, 1], bottom: true });
  for (const y of [1.65, 2.1]) kit.box(7.0, y, S + 0.18, 3.2, 0.05, 0.28, C.walnut, { kind: 'wood', ao: [1, 1], bottom: true });   // floating shelves
  kit.sign('FRESH SMOOTHIES', -0.6, 2.35, S + 0.12, { yaw: PI, w: 2.6, h: 0.7, bg: '#1F2124', fg: '#F4F4F2' });
  kit.sign('BREAKFAST SANDWICHES', 2.6, 2.35, S + 0.12, { yaw: PI, w: 3.2, h: 0.7, bg: '#1F2124', fg: '#F4F4F2' });
  kit.sign('COFFEE  ESPRESSO  TEA', 2.55, 3.0, S + 0.12, { yaw: PI, w: 3.0, h: 0.42, bg: C.tile, fg: '#4E3426' });
  // The curved walnut counter with a white quartz top and a steel kick plate.
  const cc = [6.2, -27.4], cr = 1.5, cz = -25.9;
  kit.box(1.9, 0, cz, 8.6, 1.02, 0.7, '#4E3426', { kind: 'wood', solid: true, walk: false });
  kit.box(1.9, 1.02, cz - 0.05, 8.7, 0.05, 0.85, C.quartz, { ao: [1, 1], bottom: true });
  kit.box(1.9, 0, cz + 0.36, 8.6, 0.12, 0.03, C.steel, { ao: [1, 1] });
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * (PI / 2 / 4), x = cc[0] + Math.sin(a) * cr, z = cc[1] + Math.cos(a) * cr;
    kit.box(x, 0, z, 0.62, 1.02, 0.7, '#4E3426', { yaw: -a, kind: 'wood', solid: true, walk: false });
    kit.box(x, 1.02, z, 0.66, 0.05, 0.85, C.quartz, { yaw: -a, ao: [1, 1], bottom: true });
  }
  kit.box(-0.6, 1.07, cz - 0.1, 0.4, 0.3, 0.3, '#2B2D30');                                           // register
  // The mural of Sideways (extra mesh below) on the east wall, the raised letters over it.
  kit.sign('sideways cafe', E + 0.05, 3.0, -25.3, { yaw: PI / 2, w: 2.6, h: 0.5, bg: '#8A8070', fg: '#FFFFFF' });
  // Walnut bar tables and black stools.
  for (const [x, z] of [[0.5, -22.6], [4.0, -22.6], [7.5, -22.6], [11.0, -20.5], [11.0, -17.0]]) {
    kit.table(x, z, { w: 1.8, d: 0.6, h: 1.05, top: '#5A3A28' });
    for (const s of [-1, 1]) for (const dx of [-0.45, 0.45]) { const sx = x + dx, sz = z + s * 0.6; kit.cyl(sx, 0, sz, 0.025, 0.74, C.black, { sides: 4 }); kit.cyl(sx, 0.28, sz, 0.16, 0.025, C.black, { sides: 8 }); kit.cyl(sx, 0.74, sz, 0.2, 0.06, '#1E1F22', { sides: 10 }); }
  }
  kit.box(9.2, 0, -26.8, 0.3, 1.4, 5.6, '#F2F1EE', { solid: true, walk: false });                    // white cubby divider

  // ---------------------------------------------------------------- the link east to Crosland Tower
  const LX = -16.0, LZ0 = -21.0, LZ1 = -18.0;
  floorQ(LX, LZ0, E, LZ1, 0, C.conc, 'stone');
  ceilQ(LX, LZ0, E - 0.2, LZ1, 3.0, C.white, 'tile');
  kit.wall(E - 0.2, LZ1 - 0.1, LX - 0.005, LZ1 - 0.1, { h: 3.0, t: 0.2, color: '#E6E7E6' });
  kit.wall(E - 0.2, LZ0 + 0.1, LX - 0.005, LZ0 + 0.1, { h: 3.0, t: 0.2, color: '#E6E7E6' });
  for (const x of [-7, -10.5, -14]) kit.light(x, -19.5, { y: 2.98, w: 1.6, d: 0.25 });
  kit.sign('CROSLAND TOWER', E + 0.02, 3.1, -19.5, { yaw: PI / 2, w: 2.2, h: 0.4, bg: '#2B2D30', fg: '#FFFFFF' });
  kit.sign('PRICE GILBERT', LX - 0.02, 3.2, -19.5, { yaw: -PI / 2, w: 2.0, h: 0.38, bg: '#2B2D30', fg: '#FFFFFF' });

  // ================================================================ Crosland Grove book room (double height, pendants)
  const CX0 = -34.0, CX1 = LX, CZ0 = -32.0, CZ1 = -14.5, CH = 8.4;
  kit.room({ x0: CX0, z0: CZ0, x1: CX1, z1: CZ1, h: CH, wall: '#E6E7E6', floor: C.carpet, floorKind: 'carpet', ceil: C.white,
    open: [{ side: 'right', at: LZ0 - CZ0 + 1.5, w: 3.0, h: 2.8 }] });
  // (the tall north glass, with Hinman's brick highbay across the gravel, is painted in screens() below)
  for (let x = CX0 + 1.2; x < CX1 - 1; x += 2.1) kit.box(x + 0.9, 0, CZ1 - 0.45, 1.9, 1.05, 0.5, '#F2F1EE', { solid: true, walk: false });   // low white shelves
  kit.slab(CX0, CZ0, CX0 + 5.0, CZ1, { y: 4.2, t: 0.4, color: '#E6E7E6', under: C.white });          // mezzanine at the east end
  kit.box(CX0 + 5.02, 4.2, (CZ0 + CZ1) / 2, 0.06, 1.1, CZ1 - CZ0, '#E6E7E6', { solid: true, walk: false });   // perforated white balustrade
  for (let z = CZ0 + 1.2; z < CZ1 - 1; z += 2.0) kit.shelf(CX0 + 0.25, z + 1.0, { w: 1.9, yaw: PI / 2, color: '#ECEBE8' });
  kit.box(CX0 + 3.0, 0, -24.0, 1.0, 1.05, 4.0, '#2B2D30', { solid: true, walk: false });            // dark service desk
  [-18.5, -22.0, -25.5, -29.0].forEach((z, j) => {        // long wood-grain tables, orange / blue / teal seats
    kit.table(-23.5, z, { w: 9.0, d: 1.1, top: '#B4865A' });
    for (let i = 0; i < 7; i++) {
      const x = -27.6 + i * 1.37, seat = ['#D9772E', '#3E6DA8', '#4F8C98'][(i + j) % 3];
      kit.chair(x, z - 0.8, { yaw: 0, color: seat }); kit.chair(x, z + 0.8, { yaw: PI, color: seat });
    }
  });
  for (let i = 0; i < 9; i++) for (let j = 0; j < 12; j++) {   // the pendant "chandelier" field
    const x = -28.4 + i * 1.35 + (j % 2) * 0.4, z = -16.0 - j * 1.32, y = 4.4 + kit.rand() * 2.8;
    kit.cyl(x, y, z, 0.11, 0.5, '#F4F4F2', { sides: 6, ao: [1, 1] });
    kit.light(x, z, { y: y - 0.004, w: 0.15, d: 0.15, color: '#FFE9C2' });
    kit.box(x, y + 0.5, z, 0.012, CH - y - 0.5, 0.012, '#3A3A38', { top: false, bottom: false, ao: [1, 1] });
  }
  for (let x = CX0 + 2; x < CX1 - 1; x += 3) kit.light(x, -23, { y: CH - 0.02, w: 0.1, d: 16 });
  kit.sign('GROVE LEVEL', CX1 - 0.02, 3.4, -24.5, { yaw: -PI / 2, w: 1.6, h: 0.36, bg: '#2B2D30' });

  // ================================================================ the stair up to Level 1
  kit.stairs(26.0, -9.5, { y: 0, w: 2.0, n: 22, rise: L1 / 22, run: 0.3, yaw: PI / 2, color: C.lightWood, kind: 'wood' });
  handrail(25.95, 32.6, -8.45, 0, L1);
  handrail(25.95, 32.6, -10.55, 0, L1);
  kit.sign('LEVEL 1  READING ROOM', 24.0, 2.7, -8.2, { yaw: PI, w: 2.0, h: 0.36, bg: '#003057', fg: '#FFFFFF' });
  kit.box(24.0, 2.87, -8.2, 0.02, GC - 2.87, 0.02, '#30302E', { top: false, bottom: false });

  // ================================================================ Level 1: the double-height reading room
  const HX0 = 21.9, HX1 = 32.7, HZ0 = -10.6, HZ1 = -8.4;       // the stair well (long enough that the trailing camera stays in it on the climb)
  const slab = (x0, z0, x1, z1) => kit.slab(x0, z0, x1, z1, { y: L1, t: 0.42, color: C.carpet, kind: 'carpet', under: C.woodCeil, underKind: 'wood' });
  slab(E, HZ1, W, NR); slab(E, SR, W, HZ0); slab(E, HZ0, HX0, HZ1); slab(HX1, HZ0, W, HZ1);
  kit.room({ x0: E, z0: SR, x1: W, z1: NR, y: L1, h: TOP - L1, wall: C.wall, ceil: C.white, noFloor: true });
  // (the north glass itself, with the view of the Grove's trees and the Midtown skyline, is in screens() below)
  kit.box(E + 0.03, L1, (NR + SR) / 2, 0.05, TOP - L1, NR - SR, C.navy, { ao: [0.85, 1] });           // navy east wall
  kit.add(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 24).rotateZ(PI / 2), '#F4F4F2', { x: E + 0.09, y: 9.4, z: -6.0, ao: [1, 1] });
  kit.box(E + 0.13, 9.4, -6.0, 0.02, 0.46, 0.035, '#1C1E22', { ao: [1, 1], bottom: true });
  kit.box(E + 0.13, 9.38, -6.15, 0.02, 0.035, 0.32, '#1C1E22', { ao: [1, 1], bottom: true });
  kit.box((E + W) / 2, L1, SR + 0.04, W - E, L2 - L1 - 0.45, 0.06, '#3E4246', { ao: [0.8, 1] });   // dark grey under the mezzanine
  railing(HX0, HZ1, HX1, HZ1, L1); railing(HX0, HZ0, HX1, HZ0, L1); railing(HX0, HZ1, HX0, HZ0, L1);
  for (const x of COLS) for (const z of [-2.0, -12.5]) kit.column(x, z, { y: L1, h: TOP - L1, r: 0.35, color: C.col });
  for (let x = E + 1.5; x < W - 0.5; x += 2.4) kit.light(x, -4.6, { y: TOP - 0.02, w: 0.09, d: 11.6 });
  for (let x = E + 2.0; x < W - 1; x += 3.6) for (const z of [-13.6, -16.0]) kit.light(x, z, { y: L2 - 0.475, w: 1.2, d: 0.3 });
  // Long walnut tables parallel to the glass, black chairs; lounge seats in the cantilever strip.
  for (const x of [2.0, 9.0, 16.4, 23.0, 36.6, 43.4]) { studyTable(x, -4.7, 5.2, L1); if (x !== 23.0) studyTable(x, -7.6, 5.2, L1); }
  for (const x of [29.2]) studyTable(x, -4.7, 5.2, L1);
  for (const x of [6, 14, 22, 34, 42]) for (const dx of [-0.6, 0.6]) {
    kit.box(x + dx, L1, 0.6, 0.8, 0.42, 0.75, '#5E6670', { ao: [0.8, 1], bottom: true });
    kit.box(x + dx, L1 + 0.42, 0.95, 0.8, 0.45, 0.12, '#5E6670', { ao: [0.9, 1], bottom: true });
  }
  // Under the mezzanine: wood shelves along the south wall, more tables.
  for (let x = E + 3.0; x < W - 1; x += 1.9) kit.shelf(x, SR + 0.25, { y: L1, w: 1.8, h: 2.2, yaw: PI, color: '#8A5A36' });
  for (const x of [5, 15, 25, 35, 45]) studyTable(x, -14.4, 4.0, L1);

  // ---------------------------------------------------------------- the light wood stair to the Level 2 mezzanine
  const top = kit.stairs(E + 0.8, -4.9, { y: L1, w: 1.4, n: 22, rise: (L2 - L1) / 22, run: 0.3, yaw: 0, color: C.lightWood, kind: 'wood' });
  handrailZ(E + 1.52, -4.9, top.z, L1, L2);
  kit.slab(E, SR, W, MZ, { y: L2, t: 0.45, color: C.carpet, kind: 'carpet', under: C.white });
  kit.box((E + W) / 2, L2 - 0.45, MZ + 0.03, W - E, 0.445, 0.06, C.fascia, { kind: 'wood', ao: [1, 1], bottom: true });   // wood fascia
  railing(E + 1.55, MZ, W, MZ, L2);
  for (let x = E + 3.0; x < W - 1; x += 1.9) kit.shelf(x, SR + 0.25, { y: L2, w: 1.8, h: 2.2, yaw: PI, color: '#8A5A36' });
  for (const x of [6, 18, 30, 42]) studyTable(x, -14.6, 4.0, L2, '#7E3B4A', '#D8B98A');
  kit.sign('QUIET STUDY', W - 0.05, L2 + 2.4, -14.5, { yaw: -PI / 2, w: 1.5, h: 0.32, bg: '#2B2D30' });

  function railing(ax, az, bx, bz, y) { kit.railing(ax, az, bx, bz, { y, h: 1.07, glass: true, color: '#8E9398', post: 6 }); }
  // A sloped steel handrail 1 m over the nosings of a stair climbing +x (handrail) or -z (handrailZ).
  function handrail(x0, x1, z, y0, y1) {
    const len = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
    kit.add(new THREE.BoxGeometry(len, 0.05, 0.05).rotateZ(a), C.steel, { x: (x0 + x1) / 2, y: (y0 + y1) / 2 + 1.0, z, ao: [1, 1] });
  }
  function handrailZ(x, z0, z1, y0, y1) {
    const len = Math.hypot(z1 - z0, y1 - y0), a = Math.atan2(y1 - y0, z0 - z1);
    kit.add(new THREE.BoxGeometry(0.05, 0.05, len).rotateX(a), C.steel, { x, y: (y0 + y1) / 2 + 1.0, z: (z0 + z1) / 2, ao: [1, 1] });
  }

  // ================================================================ the IMZ screen and the mural: one small mesh
  return { group: screens(ctx, IC, IR - 0.16, A0, A1) };
}

// The curved IMZ screen (animated GT navy / gold patterns) and the sepia Sideways mural (canvas), one mesh.
function screens(ctx, IC, R, A0, A1) {
  const { THREE } = ctx;
  const p = [], n = [], uv = [], N = 24, y0 = 0.95, y1 = 2.2;
  const push = (x, y, z, nx, nz, u, v) => { p.push(x, y, z); n.push(nx, 0, nz); uv.push(u, v); };
  for (let i = 0; i < N; i++) {
    const a = A0 + ((A1 - A0) * i) / N, b = A0 + ((A1 - A0) * (i + 1)) / N;
    const [ax, az, bx, bz] = [IC[0] + Math.cos(a) * R, IC[1] + Math.sin(a) * R, IC[0] + Math.cos(b) * R, IC[1] + Math.sin(b) * R];
    const ua = 1 - i / N, ub = 1 - (i + 1) / N;           // u runs left to right as you face the screen
    const q = [[ax, y0, az, -Math.cos(a), -Math.sin(a), ua, 0], [bx, y0, bz, -Math.cos(b), -Math.sin(b), ub, 0], [bx, y1, bz, -Math.cos(b), -Math.sin(b), ub, 1], [ax, y1, az, -Math.cos(a), -Math.sin(a), ua, 1]];
    for (const k of [0, 2, 1, 0, 3, 2]) push(...q[k]);
  }
  // Mural on the east wall (x = -3.85), facing +x, z -22.6 .. -28.4, y 0.3 .. 2.75. u from 2 to 3.
  const mx = -3.84, mz0 = -22.6, mz1 = -28.4, my0 = 0.3, my1 = 2.75;
  const mq = [[mx, my0, mz0, 1, 0, 2, 0], [mx, my0, mz1, 1, 0, 3, 0], [mx, my1, mz1, 1, 0, 3, 1], [mx, my1, mz0, 1, 0, 2, 1]];
  for (const k of [0, 2, 1, 0, 3, 2]) push(...mq[k]);
  // North glass, each facing -z, u from `u` to u + 1 (the shader picks the view by floor(u / 2)), returns its size:
  // Level 1 reading room (2.1 m panes, three tiers): the Grove's trees and Midtown beyond. u 4.
  // Grove Level (1.6 m panes, floor to the wood ceiling): the gravel bed, the walk and the Grove's oaks. u 6.
  // Crosland book room (2.0 m panes, three tiers): gravel, then Hinman's brick highbay with its top windows. u 8.
  const glassQ = (x0, x1, z, y0, y1, u) => {
    const q = [[x0, y0, z, 0, -1, u, 0], [x1, y0, z, 0, -1, u + 1, 0], [x1, y1, z, 0, -1, u + 1, 1], [x0, y1, z, 0, -1, u, 1]];
    for (const k of [0, 2, 1, 0, 3, 2]) push(...q[k]);
    return new THREE.Vector2(x1 - x0, y1 - y0);
  };
  const uGL = glassQ(E + 0.4, W - 0.4, NR - 0.02, L1 + 0.4, TOP - 0.02, 4);
  const uGG = glassQ(E, W, NG - 0.02, 0, GC, 6);
  const uGC = glassQ(-33.7, -16.3, -14.52, 0.45, 8.05, 8);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const tex = new THREE.CanvasTexture(mural());
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = ctx.look.litMaterial({
    vertexPars: 'varying vec2 vU;', vertexMain: 'vU = uv;',
    fragmentPars: 'varying vec2 vU; uniform sampler2D uMural; uniform vec2 uGL; uniform vec2 uGG; uniform vec2 uGC;',
    uniforms: { uMural: { value: tex }, uGL: { value: uGL }, uGG: { value: uGG }, uGC: { value: uGC } }, side: THREE.DoubleSide,
    fragmentMain: /* glsl */ `
      if (vU.x > 3.5) {
        float k = floor(vU.x * 0.5);                                   // 2 reading room, 3 Grove, 4 Crosland
        vec2 L = k < 2.5 ? uGL : (k < 3.5 ? uGG : uGC);
        float m = (vU.x - 2.0 * k) * L.x, h = vU.y * L.y, hz = 1.7;   // metres from the east end, metres up the glass
        vec3 sky = mix(uHorizon, uSkyTop, clamp((h - hz) / (L.y - hz), 0.0, 1.0) * 0.85 + 0.1);
        vec3 leaf = mix(vec3(0.045, 0.08, 0.035), vec3(0.006, 0.01, 0.012), uNight);
        vec3 gravel = mix(vec3(0.07, 0.07, 0.068), vec3(0.006, 0.008, 0.014), uNight) * (0.75 + 0.5 * vnoise(vec2(m * 9.0, h * 30.0)));
        vec3 col; float pw = 2.1, rows = 3.0;
        if (k < 2.5) {
          float cell = floor(m / 2.6), r = hash2(vec2(cell, 7.0));
          float tall = step(0.7, r) * 3.4 * (1.0 - smoothstep(8.0, 34.0, m));   // Midtown's towers toward the east end
          float bh = hz + 0.2 + r * 0.9 * (1.0 - 0.5 * smoothstep(12.0, 50.0, m)) + tall * r;
          vec3 bc = mix(uHorizon, vec3(0.30, 0.34, 0.40), 0.5) * (0.7 + 0.3 * hash2(vec2(cell, 3.0)));
          bc = mix(bc, vec3(0.008, 0.012, 0.025), uNight);
          float lit = step(0.6, hash2(floor(vec2(m / 0.3, h / 0.26)))) * uNight * step(fract(m / 2.6), 0.85);
          bc += vec3(0.8, 0.6, 0.35) * lit * 0.45;
          float tree = hz - 0.4 + 1.3 * vnoise(vec2(m * 0.3, 1.0)) + 0.5 * vnoise(vec2(m * 1.4, 4.0));
          col = h < tree ? leaf * (0.8 + 0.4 * vnoise(vec2(m * 3.0, h * 3.0))) : (h < bh ? bc : sky);
        } else if (k < 3.5) {
          // Grove: the dark gravel bed, the pale walk, lawn, then oak trunks under a high canopy with sky between.
          pw = 1.6; rows = 1.0;
          vec3 walk = mix(vec3(0.42, 0.41, 0.38), vec3(0.02, 0.025, 0.04), uNight);
          vec3 lawn = mix(vec3(0.10, 0.15, 0.05), vec3(0.006, 0.012, 0.01), uNight) * (0.8 + 0.4 * vnoise(vec2(m * 2.0, h * 8.0)));
          col = h < 0.55 ? gravel : (h < 0.78 ? walk : (h < 1.45 ? lawn : sky));
          float tc = floor(m / 5.5), tx = (tc + 0.25 + 0.5 * hash2(vec2(tc, 2.0))) * 5.5;
          float trunk = step(abs(m - tx), 0.09 + 0.06 * hash2(vec2(tc, 5.0))) * step(1.2, h);
          float crown = 2.05 - 0.35 * vnoise(vec2(m * 0.45, 2.0)) - 0.2 * vnoise(vec2(m * 1.7, 6.0));
          float gap = step(0.62, vnoise(vec2(m * 0.9, h * 1.6)));
          vec3 canopy = leaf * (0.75 + 0.6 * vnoise(vec2(m * 2.5, h * 4.0)));
          col = mix(col, mix(vec3(0.09, 0.07, 0.05), vec3(0.008), uNight), trunk);
          if (h > crown && gap < 0.5) col = canopy;
          float lamp = uNight * smoothstep(0.1, 0.02, length(vec2((fract(m / 11.0) - 0.5) * 11.0, h - 1.6)));   // Grove lamps
          col += vec3(1.0, 0.78, 0.45) * lamp * 0.6;
        } else {
          // Crosland: gravel, then across the strip Hinman's red brick highbay with its band of top windows.
          pw = 2.0;
          float top = 5.6 + 0.15 * step(0.5, fract(m / 14.0));
          vec2 c = vec2(m / 0.6 + 0.5 * floor(h / 0.2), h / 0.2);
          vec3 brick = mix(vec3(0.24, 0.105, 0.07), vec3(0.012, 0.01, 0.016), uNight) * (0.8 + 0.35 * hash2(floor(c)));
          brick *= 0.75 + 0.25 * step(0.08, min(fract(c.x), fract(c.y)));
          float wb = step(3.9, h) * step(h, 5.0) * step(0.18, fract(m / 1.8)) * step(fract(m / 1.8), 0.92);
          vec3 win = mix(mix(sky, vec3(0.05, 0.06, 0.08), 0.6), vec3(0.75, 0.55, 0.3) * 0.07 * step(0.55, hash2(vec2(floor(m / 1.8), 9.0))), uNight);
          col = h < 0.7 ? gravel : (h < top ? mix(brick, win, wb) : sky);
        }
        vec2 f = fract(vec2(m / pw, vU.y * rows));
        float e = min(min(f.x, 1.0 - f.x) * pw, min(f.y, 1.0 - f.y) * L.y / rows);
        float fr = 1.0 - smoothstep(0.03, 0.045, e);
        albedo = vec3(0.03, 0.045, 0.08);
        emissive = col * 0.95 * (1.0 - fr);
      } else if (vU.x > 1.5) { albedo = texture(uMural, vec2(vU.x - 2.0, vU.y)).rgb; }
      else {
        vec2 q = vU;
        float t = uTime;
        float w = 0.5 + 0.5 * cos(6.2832 * (q.x * 1.6 - t * 0.05) + 2.2 * cos(6.2832 * (q.y * 0.8 + q.x * 0.5 + t * 0.03)));
        vec3 c = mix(vec3(0.0, 0.03, 0.1), vec3(0.45, 0.37, 0.14), smoothstep(0.25, 0.85, w));
        vec2 cell = floor(vec2(q.x * 120.0, q.y * 12.0));
        float tw = step(0.93, hash2(cell + floor(t * 1.2)));
        c += vec3(0.35, 0.4, 0.5) * tw * (0.5 + 0.5 * w);
        vec2 f = fract(vec2(q.x * 120.0, q.y * 12.0));
        c *= 0.85 + 0.15 * step(0.08, min(f.x, f.y));
        float bez = step(0.03, q.y) * step(q.y, 0.97) * step(0.004, q.x) * step(q.x, 0.996);
        albedo = vec3(0.015);
        emissive = c * 1.6 * bez;
      }`,
  });
  const m = new THREE.Mesh(g, mat);
  m.name = 'library:screens';
  return m;
}

// A sepia mural: Sideways the dog trotting (his crooked gait) beside a student; drawn plainly, no copied artwork.
function mural() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 216;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, 216);
  bg.addColorStop(0, '#C9BEA9'); bg.addColorStop(1, '#8E8372');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 216);
  const vg = g.createRadialGradient(256, 110, 60, 256, 110, 300);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(40,28,16,0.45)');
  g.fillStyle = vg; g.fillRect(0, 0, 512, 216);
  g.fillStyle = '#4E4234';
  // the student: legs, body, head, an arm reaching down
  g.fillRect(332, 120, 16, 86); g.fillRect(356, 120, 16, 86);
  g.beginPath(); g.roundRect(322, 52, 62, 76, 14); g.fill();
  g.beginPath(); g.arc(353, 34, 22, 0, Math.PI * 2); g.fill();
  g.save(); g.translate(330, 66); g.rotate(0.55); g.fillRect(-8, 0, 15, 64); g.restore();
  // the dog: body, head turned, ears, legs splayed sideways, tail
  g.fillStyle = '#3F352A';
  g.beginPath(); g.ellipse(196, 140, 74, 32, -0.08, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(270, 110, 28, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(298, 120, 20, 12, 0.3, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(252, 92); g.lineTo(246, 62); g.lineTo(268, 86); g.fill();
  g.beginPath(); g.moveTo(276, 86); g.lineTo(290, 60); g.lineTo(292, 92); g.fill();
  for (const [x, a] of [[140, 0.25], [160, -0.15], [226, 0.3], [246, -0.2]]) { g.save(); g.translate(x, 160); g.rotate(a); g.fillRect(-7, 0, 14, 46); g.restore(); }
  g.save(); g.translate(124, 128); g.rotate(-0.9); g.fillRect(-5, -40, 10, 42); g.restore();
  g.fillStyle = '#E6DCC8';
  g.beginPath(); g.ellipse(250, 140, 16, 20, 0, 0, Math.PI * 2); g.fill();          // pale chest
  g.beginPath(); g.arc(278, 104, 4, 0, Math.PI * 2); g.fill();                      // eye glint
  return c;
}
