// The Yellow Jacket Flying Club hangar on Ramp 20 at Hartsfield-Jackson (the airport builds its outside). A steel hangar,
// 60 x 36 m inside and 9 m to the eaves, with four aircraft of four kinds (src/planes) parked nose to the doors, staggered,
// on tie-downs (the Cub on its tail wheel). A plain-text board tells the club's story (club.md). Q at an aircraft adds it to
// your garage: save 'planes' = { got: [ids] }, event 'planes:collect' { id }, and a banner. Kit contract: src/interiors/README.md.
// Local frame: origin = the door in the south face (world (-2979, 13454.4)), -z = north into the hangar.
import * as THREE from 'three';
import { FLEET, owned as saved } from '../planes/fleet.js';
import { makePlane, planeMaterial, propMesh } from '../planes/models.js';

export const meta = {
  key: 'flying_club',
  name: 'Yellow Jacket Flying Club hangar',
  landmark: null,
  doors: [{ x: -2979, z: 13454.4, y: 18.9, yaw: Math.PI, label: 'Enter the Yellow Jacket Flying Club hangar' }],
  spawn: { x: 0, y: 0, z: -3, yaw: 0 },
  exits: [{ x: 0, z: -0.9, r: 1.6, label: 'Leave the hangar' }],
  camDist: 5,
};

const W = 30, D = 36, H = 9;
const C = { wall: '#D3D7D9', floor: '#B7B4AC', ceil: '#BFC3C5', steel: '#8E979E', door: '#A9B0B5', rib: '#979EA3', yellow: '#E2B33C', ring: '#7F858A', rope: '#D9C9A3', navy: '#003057' };
// Where each one stands: [id, x, z] (local, the centre of gravity), all facing the doors (+z)
const PARK = [['n885gt', -11, -15], ['n365gt', 11, -15], ['n922gt', -16, -28], ['n558gt', 16, -28]];

export function build(ctx, kit) {
  kit.room({ x0: -W, z0: -D, x1: W, z1: 0, h: H, wall: C.wall, floor: C.floor, ceil: C.ceil, wallKind: 'plain', floorKind: 'plain', ceilKind: 'plain',
    windows: [{ side: 'left', at: 12, w: 14, y: 6.2, h: 1.6, pane: 1.4 }, { side: 'right', at: 12, w: 14, y: 6.2, h: 1.6, pane: 1.4 }, { side: 'back', at: 30, w: 30, y: 6.4, h: 1.4, pane: 1.5 }] });
  // the sliding doors on the inside of the south face, with the walk-in door in the middle leaf
  for (let i = 0; i < 6; i++) {
    const x = -27.5 + i * 11;
    kit.box(x, 0, -0.08, 10.8, 7.6, 0.06, C.door, { ao: [0.85, 1] });
    for (let r = -2; r <= 2; r++) kit.box(x + r * 2.1, 0.02, -0.13, 0.12, 7.5, 0.05, C.rib, { ao: [0.9, 1] });
  }
  kit.box(0, 7.65, -0.25, 2 * W, 0.4, 0.4, C.steel, { ao: [1, 1] });   // the door track
  kit.box(0, 0, -0.17, 1.1, 2.2, 0.05, '#3B4954');
  kit.sign('EXIT', 0, 2.55, -0.2, { w: 0.9, h: 0.3, bg: '#1E6B3A', glow: true });
  // steel frames: columns along the side walls, rafters across under the roof
  for (let z = -6; z > -D; z -= 6) {
    for (const x of [-W + 0.25, W - 0.25]) kit.box(x, 0, z, 0.5, H, 0.4, C.steel, { ao: [0.8, 1] });
    kit.box(0, H - 0.7, z, 2 * W, 0.6, 0.3, C.steel, { ao: [1, 1] });
  }
  for (const x of [-20, 0, 20]) for (const z of [-7, -19, -31]) kit.light(x, z, { y: H - 0.02, w: 2.6, d: 0.7 });
  // floor: the safety line along the doors and a lead-in line to each aircraft
  kit.box(0, 0, -4.2, 56, 0.012, 0.12, C.yellow, { ao: [1, 1] });
  for (const [, x, z] of PARK) kit.box(x, 0, (z + 2.8 - 4.2) / 2, 0.12, 0.012, Math.abs(z + 2.8 + 4.2), C.yellow, { ao: [1, 1] });

  // the club corner: a table and chairs, and the board (plain text only)
  kit.table(24, -8, { w: 2.4, d: 1.0, yaw: Math.PI / 2 });
  for (const dz of [-0.7, 0.7]) { kit.chair(23.3, -8 + dz, { yaw: Math.PI / 2 }); kit.chair(24.7, -8 + dz, { yaw: -Math.PI / 2 }); }
  const board = [['Yellow Jacket Flying Club', 0.55], ['Founded in July 1945 as the Georgia Tech Flying Club', 0.34], ['Flew from Candler Field, today Hartsfield-Jackson, 1945-48', 0.34],
    ['Today based at DeKalb-Peachtree Airport (PDK)', 0.34], ["The club's own Skyhawk: N885GT", 0.34]];   // (the Cub, the SR22 and the Baron are the game's, not the real club's)
  kit.box(W - 0.06, 1.25, -8, 0.06, 2.75, 6.2, C.navy, { ao: [1, 1] });
  let y = 3.65;
  for (const [text, h] of board) { kit.sign(text, W - 0.1, y, -8, { yaw: -Math.PI / 2, w: 5.6, h, bg: C.navy }); y -= h + 0.13; }

  // the aircraft, their tie-downs (a ring under each wing strut and the tail, a rope up to each) and their prompts
  const group = new THREE.Group(), mat = planeMaterial(ctx.look), byId = new Map(FLEET.map((p, i) => [p.id, [p, i]]));
  const rope = (x0, y0, z0, x1, y1, z1) => {
    const d = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0), len = d.length();
    const g = new THREE.CylinderGeometry(0.012, 0.012, len, 5, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    kit.add(g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), C.rope, { ao: [1, 1] });
  };
  const owned = () => new Set(saved(ctx.save));
  for (const [id, x, z] of PARK) {
    const [p, row] = byId.get(id), m = makePlane(p.type, row), d = m.dims;
    const body = new THREE.Mesh(m.body, mat), prop = propMesh(m, mat);
    prop.spin(0.35 * row);
    body.add(prop);
    // facing the doors; a tail wheel aircraft pitched up by td about its main wheels (they stay where they were)
    const td = d.td || 0, wheel = new THREE.Vector3(0, 0, d.wheelZ);
    body.rotation.set(td, Math.PI, 0, 'YXZ');
    body.position.set(x, 0, z).add(wheel.clone().applyEuler(new THREE.Euler(0, Math.PI, 0))).sub(wheel.applyEuler(body.rotation));
    group.add(body);
    const tz = z, tail = z - d.tailZ * Math.cos(td) + 0.5, [tx, ty] = d.tie;
    for (const s of [1, -1]) { kit.cyl(x + s * tx, 0, z, 0.09, 0.03, C.ring, { sides: 10 }); rope(x + s * tx, 0.03, z, x + s * tx, ty, tz - 0.05); }
    kit.cyl(x, 0, tail, 0.09, 0.03, C.ring, { sides: 10 }); rope(x, 0.03, tail, x, d.htY - 0.15, tail + 0.1);
    // a body to walk round (the wings are above head height, or low ones are stepped round with it)
    kit.collider.box(x, z - (d.noseZ + d.tailZ) / 2, 1.2, d.tailZ - d.noseZ - 0.4, { y: 0.55, h: 1.45, walk: false });
    kit.collider.box(x, tail + 0.3, d.ht, 1.1, { y: d.htY - 0.15, h: 0.3, walk: false });
    if (d.tie[1] < 1.2) kit.collider.box(x, z, d.span, 1.6, { y: 0.5, h: 0.6, walk: false });   // a low wing
    ctx.interact.add({
      id: `gtfc:${id}`, pos: kit.toWorld(x + 1.25, 0, z + 0.1), r: 2.4,
      get label() { return owned().has(id) ? `${p.tail} · in your garage` : `Add ${p.tail} to your garage`; },
      when: () => ctx.inside?.key === 'flying_club' && ctx.avatar.mode === 'walk',
      use: () => collect(p),
    });
  }
  function collect(p) {
    const got = owned();
    if (got.has(p.id)) { ctx.ui.toast(`${p.tail} is in your garage: pick it from the hotbar or inventory`, 2600); return; }
    got.add(p.id);
    ctx.save.set('planes', { got: FLEET.map((q) => q.id).filter((i) => got.has(i)) });
    ctx.ui.banner('New item unlocked', `${p.tail} · ${p.name} · in your garage (${got.size}/${FLEET.length})`, 3200);
    ctx.audio.tone?.({ type: 'triangle', f: 660, f1: 990, dur: 0.25, gain: 0.05, attack: 0.01 });
    ctx.emit('planes:collect', { id: p.id, count: got.size });
  }
  return { group };
}
