// A small test lobby that exercises every kit helper (debug only: ?inside=sample, or ?idebug and E on Tech Green).
// Local frame: the door at (0, 0), the room runs toward -z, +x is to your right as you walk in.
export const meta = {
  key: 'sample',
  name: 'Test Room',
  landmark: null,
  doors: [{ x: 9, z: 0, yaw: -Math.PI / 2 }],   // copied into the INTERIORS list
  spawn: { x: 0, z: -2.5, yaw: 0 },
  exits: [{ x: 0, z: -0.9, r: 1.6 }],
};

export function build(ctx, kit) {
  // the lobby: double height, terrazzo floor, windows down both sides, an opening to a side room on the right
  kit.room({
    x0: -7, z0: -18, x1: 7, z1: 0, h: 7.6, wall: '#E7E1D5', floor: '#C9C2B4', floorKind: 'stone', ceil: '#EFEBE3',
    windows: [{ side: 'left', at: 6, w: 6, h: 2.2, y: 1 }, { side: 'left', at: 6, w: 6, h: 2, y: 4.6 }, { side: 'right', at: 7, w: 4, h: 2.2, y: 1 }],
    open: [{ side: 'right', at: 14, w: 2.4, h: 2.6 }], shared: ['right'],
  });
  // side room through the opening: carpet, wood panelled walls, a reading table
  kit.room({ x0: 7, z0: -9, x1: 13, z1: 0, h: 3.2, wall: '#9C7752', wallKind: 'wood', floor: '#4E5B6E', floorKind: 'carpet',
    open: [{ side: 'left', at: 5, w: 2.4, h: 2.6 }], shared: ['left'], windows: [{ side: 'right', at: 4.5, w: 5, h: 1.6, y: 0.9 }] });
  kit.table(10, -4.5, { w: 2.4, d: 1.1, yaw: Math.PI / 2 });
  for (const s of [-1, 1]) for (const t of [-0.6, 0.6]) kit.chair(10 + s * 0.8, -4.5 + t, { yaw: s > 0 ? -Math.PI / 2 : Math.PI / 2 });
  for (const lz of [-6.5, -2.5]) kit.light(10, lz, { y: 3.19, w: 1.2, d: 0.6 });

  // entrance: the door you came in by, with an exit sign
  kit.box(0, 0, -0.06, 2.2, 2.7, 0.1, '#2C3B46', { ao: [0.8, 1] });
  kit.sign('EXIT', 0, 3.05, -0.13, { yaw: 0, w: 0.9, h: 0.3, bg: '#1E6B3A', glow: true });

  // mezzanine at the back, stairs up the left wall, glass railing along its edge
  kit.slab(-7, -18, 7, -12, { y: 3.8, color: '#D2CABB', kind: 'wood', under: '#ECE7DE' });
  kit.stairs(-6.1, -12 + 21 * 0.42, { n: 21, rise: 3.8 / 21, run: 0.42, w: 1.6, yaw: 0, color: '#BFB7A7', kind: 'stone' });   // tops out at the mezzanine edge
  kit.railing(-5.3, -12, 7, -12, { y: 3.8, glass: true });
  for (const x of [-4.5, -1.5, 1.5, 4.5]) kit.column(x, -12.2, { h: 3.45, r: 0.22, color: '#F0ECE4' });
  for (let i = 0; i < 6; i++) kit.shelf(-4.75 + i * 1.9, -17.5, { y: 3.8, yaw: Math.PI, w: 1.8 });
  kit.sign('TEST ROOM', 0, 6.5, -17.95, { yaw: Math.PI, w: 4.4, h: 0.8, bg: '#003057', fg: '#EAD9A0' });

  // the floor: study tables, a glass study room, lights
  for (const [x, z] of [[-2, -6], [2, -6], [-2, -9], [2, -9]]) {
    kit.table(x, z, { w: 1.8, d: 0.9 });
    for (const s of [-1, 1]) for (const t of [-0.45, 0.45]) kit.chair(x + t, z + s * 0.75, { yaw: s > 0 ? 0 : Math.PI, color: s > 0 ? '#B3A369' : '#2E4A6B' });
  }
  kit.glass(3.5, -11.6, 6.9, -11.6, { h: 2.7 });
  kit.glass(3.5, -11.6, 3.5, -8.6, { h: 2.7 });
  kit.box(5.2, 0, -10.1, 2.2, 0.75, 1, '#C9A878', { kind: 'wood', solid: true });
  for (let x = -4.5; x <= 4.5; x += 3) for (let z = -2.5; z >= -10.5; z -= 4) kit.light(x, z, { y: 7.58, w: 1.4, d: 0.7 });
  for (let x = -4.5; x <= 4.5; x += 3) kit.light(x, -15, { y: 3.4, w: 1.2, d: 0.5 });
}
