// Last Jacket Standing: what it draws, in seven instanced meshes (paint_game.js fills them every frame).
//   props:  every small thing, one shape a part: loot (the four markers, ball boxes, heal bottles, coats, balloons, flags), Hive Cells
//           and Drops (chests), chutes, benches, scooters, Banners, the glider, smoke, and the markers in hands (hold). One draw call:
//           an instance draws only the vertices of its part. An instance may glow (prop(..., glow)).
//   glow:   light that adds: columns over chests and loot, a halo on the ground under them, the glider's wingtip trails.
//   trucks: the Tailgate Trucks (the pickup body of core/cars.js, gold and navy).
//   hive:   the airship (shown in the flight only). wall: the Overspray (an open cylinder of orange mist).
//   balls:  paintballs in the air. splats: paint left on streets and walls, a ring buffer.
// stage(ctx) makes it once and keeps it; fillVisual(ctx, group, kind): another player's vehicle or wing, drawn by the props
// and trucks of this stage from the group's place in the scene (multiplayer.js moves it).
import * as THREE from 'three';
import { carGeometries, nearCar, CAR_TYPES } from '../core/cars.js';

export const PART = { BALLOON: 0, POP: 1, CELL: 2, AMMO: 3, CHUTE: 4, BENCH: 5, SCOOT: 6, BANNER: 7, WING: 8, SMOKE: 9, HEAL: 10, COAT: 11, FLAG: 12, SWARM: 13, BUCKET: 14, THEO: 15 };
export const GLOW = { BEAM: 0, HALO: 1, TRAIL: 2 };
// the glider: lines from the harness (its origin, at the pilot's shoulders) up to the canopy; its wingtips for the trails
export const WING_UP = 0.7, WING_TIP = [3.05, 2.35, 0.35];
const PROPS = 360, TRUCKS = 16, BALLS = 200, GLOWS = 360;

// One part: merged geometries in its colours, with aPart on every vertex.
function part(id, list) {
  const out = [];
  for (const [g0, hex] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    g.deleteAttribute('uv');
    const n = g.attributes.position.count, c = new THREE.Color(hex), col = new Float32Array(n * 3), p = new Float32Array(n).fill(id);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aPart', new THREE.BufferAttribute(p, 1));
    out.push(g);
  }
  return out;
}
const box = (w, h, d, x = 0, y = 0, z = 0, rx = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z);
const cyl = (r0, r1, h, n, x = 0, y = 0, z = 0) => new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z);
// along z: a tube from rb (back) to rf (front, -z), l long, its middle at z; oct: a body of eight faces (a box with its edges bevelled)
const tube = (rf, rb, l, n, y, z, x = 0) => new THREE.CylinderGeometry(rf, rb, l, n).rotateX(-Math.PI / 2).translate(x, y, z);
const oct = (w, h, l, y, z) => new THREE.CylinderGeometry(0.5, 0.5, l, 8).rotateY(Math.PI / 8).rotateX(Math.PI / 2).scale(w / 0.924, h / 0.924, 1).translate(0, y, z);

// The markers, each its own silhouette (original designs, the game's plain shapes). Their origin is the right hand on the grip; the
// muzzle is -z. Body in gunmetal, grips in rubber, metal parts in steel; the white parts take the tier's colour. hand: the left hand's
// place; butt: where the stock meets the shoulder (none: held out in both hands); loot: its scale on the ground, mid: its middle (z);
// ready: the right hand at the ready, [x, y, z, pitch, yaw, roll] in the chest's frame; aim: the stock's place aimed (a sidearm: the hand's).
const GUNMETAL = '#2C323B', RUBBER = '#16181B', STEEL = '#9EA5AD', DARK = '#3D444E', PALE = '#C9D2DA';
export const GUNS = {
  1: { part: PART.POP, hand: [-0.036, -0.03, 0.01], butt: null, loot: 2.3, mid: -0.08, ready: [0.3, 0.24, -0.17, 1.2, -0.35, 0.3], aim: [0.2, 0.47, -0.42] },
  2: { part: PART.SWARM, hand: [0, -0.005, -0.14], butt: [0, 0.03, 0.2], loot: 1.65, mid: -0.13, ready: [0.3, 0.06, -0.19, 1, -0.35, 0.4], aim: [0.16, 0.46, -0.085] },
  3: { part: PART.BUCKET, hand: [0, 0.02, -0.15], butt: [0, 0.03, 0.2], loot: 1.55, mid: -0.15, ready: [0.3, 0.05, -0.2, 0.9, -0.3, -0.5], aim: [0.16, 0.46, -0.085] },
  4: { part: PART.THEO, hand: [0, 0.0, -0.12], butt: [0, 0.045, 0.22], loot: 1.4, mid: -0.2, ready: [0.3, 0.06, -0.19, 1, -0.35, 0.4], aim: [0.16, 0.46, -0.085] },
};
const grip = (z = 0.005) => [[box(0.034, 0.1, 0.046, 0, -0.012, z, -0.26), RUBBER], [box(0.012, 0.01, 0.062, 0, -0.038, z - 0.05), STEEL],
  [box(0.012, 0.036, 0.01, 0, -0.02, z - 0.08), STEEL], [box(0.008, 0.03, 0.01, 0, -0.012, z - 0.042, 0.35), RUBBER]];   // grip, trigger guard, trigger
function gunParts(k) {
  const W = '#FFFFFF';
  if (k === 1) return [   // Pop: a compact sidearm with a gas bulb under its nose
    [oct(0.042, 0.064, 0.24, 0.07, -0.075), GUNMETAL], [box(0.044, 0.014, 0.17, 0, 0.104, -0.08), W], ...grip(0.01),
    [tube(0.013, 0.013, 0.05, 6, 0.075, -0.215), STEEL], [tube(0.019, 0.019, 0.014, 8, 0.075, -0.243), DARK],
    [tube(0.017, 0.017, 0.1, 6, 0.024, -0.14), STEEL], [tube(0.007, 0.017, 0.028, 6, 0.024, -0.204), STEEL],
    [box(0.03, 0.016, 0.012, 0, 0.116, 0.03), DARK], [box(0.006, 0.014, 0.01, 0, 0.116, -0.175), DARK], [box(0.04, 0.012, 0.056, 0, -0.064, 0.028, -0.26), W]];
  if (k === 2) return [   // Swarm: a rapid marker under a tall feed hopper, its gas tank for a stock, a front grip
    [oct(0.055, 0.084, 0.28, 0.072, -0.06), GUNMETAL], [box(0.059, 0.036, 0.15, 0, 0.068, -0.07), W], ...grip(),
    [tube(0.016, 0.016, 0.3, 6, 0.085, -0.35), DARK], [tube(0.021, 0.021, 0.014, 8, 0.085, -0.46), STEEL], [tube(0.023, 0.021, 0.022, 8, 0.085, -0.5), STEEL],
    [cyl(0.021, 0.021, 0.05, 6, 0, 0.135, -0.07), DARK], [new THREE.CylinderGeometry(0.056, 0.064, 0.16, 8).scale(0.82, 1, 1).translate(0, 0.235, -0.07), PALE],
    [new THREE.CylinderGeometry(0.044, 0.054, 0.03, 8).scale(0.82, 1, 1).translate(0, 0.33, -0.07), W],
    [tube(0.033, 0.033, 0.17, 8, 0.03, 0.115), STEEL], [new THREE.SphereGeometry(0.033, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).translate(0, 0.03, 0.2), STEEL],
    [tube(0.02, 0.02, 0.035, 6, 0.03, 0.025), DARK], [box(0.028, 0.035, 0.05, 0, 0.045, 0.06), DARK],
    [box(0.034, 0.018, 0.12, 0, 0.042, -0.2), DARK], [box(0.03, 0.085, 0.034, 0, -0.005, -0.15, 0.12), RUBBER], [box(0.006, 0.018, 0.01, 0, 0.122, -0.19), DARK]];
  if (k === 3) return [   // Bucket: a pump marker, a wide bell muzzle for the spread, a ribbed pump, a short stock
    [oct(0.06, 0.08, 0.24, 0.072, -0.05), GUNMETAL], [box(0.064, 0.03, 0.12, 0, 0.074, -0.05), W], ...grip(),
    [box(0.046, 0.08, 0.2, 0, 0.045, 0.12, 0.14), GUNMETAL], [box(0.052, 0.1, 0.024, 0, 0.028, 0.215, 0.14), RUBBER],
    [tube(0.02, 0.02, 0.3, 8, 0.085, -0.31), DARK], [tube(0.052, 0.024, 0.085, 8, 0.085, -0.5), W], [tube(0.054, 0.054, 0.01, 8, 0.085, -0.54), DARK],
    [tube(0.013, 0.013, 0.24, 6, 0.042, -0.29), STEEL], [tube(0.029, 0.029, 0.12, 8, 0.04, -0.2), RUBBER],
    [tube(0.032, 0.032, 0.012, 8, 0.04, -0.16), DARK], [tube(0.032, 0.032, 0.012, 8, 0.04, -0.24), DARK],
    [box(0.07, 0.05, 0.09, 0, 0.135, -0.03), PALE], [box(0.074, 0.012, 0.094, 0, 0.164, -0.03), DARK], [box(0.008, 0.012, 0.008, 0, 0.11, -0.45), STEEL]];
  return [   // Theodolite: a long marker under a surveyor's scope (lens, level vial), a folded rest under the barrel, a skeleton stock
    [oct(0.054, 0.078, 0.3, 0.07, -0.05), GUNMETAL], ...grip(),
    [tube(0.014, 0.014, 0.42, 6, 0.08, -0.4), DARK], [tube(0.025, 0.025, 0.16, 6, 0.08, -0.28), W], [tube(0.02, 0.02, 0.03, 8, 0.08, -0.62), STEEL],
    [tube(0.024, 0.024, 0.24, 8, 0.165, -0.05), DARK], [tube(0.036, 0.024, 0.05, 8, 0.165, -0.195), DARK], [tube(0.032, 0.032, 0.006, 8, 0.165, -0.221), '#7FD3FF'],
    [tube(0.024, 0.03, 0.04, 8, 0.165, 0.09), DARK], [box(0.02, 0.05, 0.022, 0, 0.125, -0.13), STEEL], [box(0.02, 0.05, 0.022, 0, 0.125, 0.02), STEEL],
    [cyl(0.013, 0.013, 0.026, 6, 0, 0.197, -0.05), STEEL], [box(0.012, 0.012, 0.045, 0.03, 0.17, -0.05), '#8FE3A0'],
    [box(0.04, 0.03, 0.2, 0, 0.085, 0.16), GUNMETAL], [box(0.034, 0.024, 0.2, 0, 0.01, 0.14, -0.3), GUNMETAL], [box(0.046, 0.12, 0.024, 0, 0.045, 0.235), RUBBER],
    [box(0.044, 0.018, 0.1, 0, 0.108, 0.15), PALE], [tube(0.026, 0.026, 0.17, 8, 0.02, -0.17), STEEL],
    [box(0.05, 0.022, 0.03, 0, 0.055, -0.34), STEEL], [box(0.01, 0.01, 0.2, -0.016, 0.05, -0.45), DARK], [box(0.01, 0.01, 0.2, 0.016, 0.05, -0.45), DARK]];
}

// A chest: a box with a rounded lid, navy straps and base, a pale latch at the front (-z). About 1.1 m long, 0.9 m high.
function chestParts(W) {
  const lid = (r, len, x, n) => new THREE.CylinderGeometry(r, r, len, n, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(x, 0.56, 0);
  return [[box(1.04, 0.54, 0.68, 0, 0.29), W], [lid(0.34, 1.04, 0, 8), W], [box(1.1, 0.07, 0.74, 0, 0.035), '#0E2240'],
    ...[-0.34, 0.34].flatMap((x) => [[box(0.11, 0.55, 0.7, x, 0.285), '#0E2240'], [lid(0.355, 0.11, x, 8), '#0E2240']]),
    [box(0.18, 0.22, 0.06, 0, 0.5, -0.36), '#F2F2EE'], [box(1.06, 0.035, 0.7, 0, 0.56), '#0E2240']];
}
// The glider: a ram-air canopy 6.2 m across, arched, its cells striped in two colours, on four lines down to the harness at the origin.
function wingGeometry(W) {
  const out = [], N = 10, R = 3.4, top = 3.2, A0 = 1.12, ch = 1.7;   // cells, arch radius, height of the middle, half arc (rad), chord
  for (let i = 0; i < N; i++) {
    const a0 = -A0 + (2 * A0 * i) / N, a1 = -A0 + (2 * A0 * (i + 1)) / N, p = [];
    const pt = (a, z, t) => [Math.sin(a) * (R + t), top - R + Math.cos(a) * (R + t), z];
    // top skin, under skin and the open leading edge's lip, as quads (both faces where seen from below)
    for (const [t0, t1] of [[0.18, 0.18], [0, 0]]) {
      const A = pt(a0, -ch * 0.5, t0), B = pt(a1, -ch * 0.5, t0), C = pt(a1, ch * 0.5, t1 * 0.4), D = pt(a0, ch * 0.5, t1 * 0.4);
      p.push(...A, ...C, ...B, ...A, ...D, ...C, ...A, ...B, ...C, ...A, ...C, ...D);
    }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    out.push([g, i % 2 ? '#F2F2EE' : W]);
  }
  for (const s of [-1, 1]) for (const z of [-0.45, 0.45]) {   // lines: harness to the canopy's underside
    const a = new THREE.Vector3(s * 0.2, 0, 0), b = new THREE.Vector3(...[Math.sin(s * 0.75) * R, top - R + Math.cos(0.75) * R, z]), d = b.clone().sub(a);
    out.push([new THREE.CylinderGeometry(0.012, 0.012, d.length(), 3).translate(0, d.length() / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(a.x, a.y, a.z), '#D8D2C0']);
  }
  return out;
}
function propGeometry(merge) {
  const W = '#FFFFFF';   // white parts take the instance colour (tier, squad); others keep theirs
  const g = [
    // loot, each kind its own shape (the instance colour: tier or kind): a balloon (also in flight), a marker, a box of balls,
    // a heal bottle with a cross, a coat on a hanger, a Banner's flag
    ...part(PART.BALLOON, [[new THREE.SphereGeometry(0.24, 8, 6).scale(1, 1.15, 1).translate(0, 0.62, 0), W], [new THREE.ConeGeometry(0.05, 0.08, 5).translate(0, 0.33, 0), W], [cyl(0.008, 0.008, 0.3, 3, 0, 0.15), '#D8D2C0']]),
    ...[1, 2, 3, 4].flatMap((k) => part(GUNS[k].part, gunParts(k))),
    ...part(PART.CELL, chestParts(W)),
    ...part(PART.AMMO, [[box(0.46, 0.24, 0.32, 0, 0.12), '#2B3A55'], [box(0.47, 0.07, 0.33, 0, 0.13), W], ...[-0.13, 0, 0.13].map((x) => [new THREE.IcosahedronGeometry(0.07, 0).translate(x, 0.3, 0), W])]),
    ...part(PART.CHUTE, [[new THREE.SphereGeometry(3, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2.6).translate(0, 4.2, 0), '#EAAA00'], ...[0, 1, 2, 3].map((k) => [cyl(0.03, 0.03, 4.4, 3, Math.cos(k * 1.57) * 1.4, 2.2, Math.sin(k * 1.57) * 1.4), '#D8D2C0'])]),
    ...part(PART.BENCH, [[box(1.7, 0.08, 0.8, 0, 0.9), '#6D4A2F'], ...[-0.75, 0.75].flatMap((x) => [[box(0.08, 0.9, 0.08, x, 0.45, -0.3), '#3A3F45'], [box(0.08, 0.9, 0.08, x, 0.45, 0.3), '#3A3F45']]), [box(0.3, 0.25, 0.2, 0.5, 1.06, 0), '#9B2335'], [box(0.5, 0.12, 0.12, -0.4, 1.0, 0), '#EAAA00']]),
    ...part(PART.SCOOT, [[box(0.18, 0.06, 1.0, 0, 0.16), W], [cyl(0.025, 0.025, 1.0, 6, 0, 0.66, -0.45), '#2B2F34'], [box(0.5, 0.04, 0.04, 0, 1.16, -0.45), '#2B2F34'], [cyl(0.1, 0.1, 0.05, 10, 0, 0.1, -0.45).rotateZ(Math.PI / 2).translate(0, 0, 0), '#111'], [cyl(0.1, 0.1, 0.05, 10).rotateZ(Math.PI / 2).translate(0, 0.1, 0.45), '#111']]),
    ...part(PART.BANNER, [[box(3, 1.7, 0.06, 0, 1.15), W], [box(3.04, 0.2, 0.08, 0, 2.05), '#0E2240'], [cyl(0.05, 0.05, 2.1, 6, -1.5, 1.05), '#3A3F45'], [cyl(0.05, 0.05, 2.1, 6, 1.5, 1.05), '#3A3F45']]),
    ...part(PART.WING, wingGeometry(W)),
    ...part(PART.SMOKE, [[cyl(0.6, 1.8, 70, 6, 0, 35), '#F2C14E']]),
    ...part(PART.HEAL, [[cyl(0.12, 0.12, 0.36, 8, 0, 0.18), W], [cyl(0.05, 0.08, 0.08, 6, 0, 0.4), '#F2F2EE'], [box(0.09, 0.08, 0.16, 0, 0.47, -0.03), '#2B2F34'],
      [box(0.15, 0.05, 0.02, 0, 0.2, -0.122), '#F7F7F7'], [box(0.05, 0.15, 0.02, 0, 0.2, -0.122), '#F7F7F7']]),
    ...part(PART.COAT, [[cyl(0.17, 0.3, 0.56, 4, 0, 0.36).rotateY(Math.PI / 4).scale(1, 1, 0.35), W], [box(0.62, 0.1, 0.12, 0, 0.6), W], [box(0.08, 0.3, 0.12, -0.3, 0.45).rotateZ(0.1), W], [box(0.08, 0.3, 0.12, 0.3, 0.45).rotateZ(-0.1), W],
      [new THREE.TorusGeometry(0.06, 0.012, 3, 6, Math.PI * 1.4).translate(0, 0.74, 0), '#9EA3A8'], [box(0.5, 0.02, 0.02, 0, 0.66, 0), '#9EA3A8']]),
    ...part(PART.FLAG, [[cyl(0.02, 0.02, 0.9, 4, 0, 0.45), '#9EA3A8'], [box(0.44, 0.28, 0.02, 0.23, 0.72), W], [box(0.44, 0.05, 0.025, 0.23, 0.62), '#0E2240']]),
  ];
  return merge(g);
}

// The Hive: a long gold envelope with navy bands, fins and a gondola. About 900 triangles.
function hiveGeometry(merge) {
  const env = new THREE.SphereGeometry(1, 28, 12).scale(14, 12, 62).toNonIndexed(), p = env.attributes.position, c = new Float32Array(p.count * 3);
  const gold = new THREE.Color('#EAAA00'), navy = new THREE.Color('#0E2240');
  for (let i = 0; i < p.count; i += 3) {   // per face: bands every 12 m and a navy belly
    const z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const k = (Math.abs(z) % 12 < 2.2 || y < -9) ? navy : gold;
    for (let v = 0; v < 3; v++) c.set([k.r, k.g, k.b], (i + v) * 3);
  }
  env.setAttribute('color', new THREE.BufferAttribute(c, 3));
  env.deleteAttribute('uv');
  const rest = [[box(5, 3.2, 16, 0, -13.5, -4), '#0E2240'], [box(5.2, 0.9, 15, 0, -12.8, -4), '#D8E2EA'], [box(0.6, 12, 10, 0, 6, 54), '#0E2240'], [box(16, 0.6, 9, 0, 0, 55), '#0E2240']].map(([g, hex]) => {
    const n = g.toNonIndexed(); n.deleteAttribute('uv');
    const col = new THREE.Color(hex), a = new Float32Array(n.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) a.set([col.r, col.g, col.b], i);
    n.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return n;
  });
  return merge([env, ...rest]);
}

// The Tailgate Truck: cars.js' near pickup, its paint gold and its trim navy, baked into plain colours.
function truckGeometry() {
  carGeometries();
  const m = nearCar(CAR_TYPES[2]), n = m.P.length / 3, col = new Float32Array(n * 3), gold = new THREE.Color('#EAAA00');
  for (let i = 0; i < n; i++) { const t = m.K[i * 4]; col.set([m.C[i * 3] * (t ? gold.r : 1), m.C[i * 3 + 1] * (t ? gold.g : 1), m.C[i * 3 + 2] * (t ? gold.b : 1)], i * 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(m.P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(m.N, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(m.I.slice(0, m.body));
  return g;
}

// Glow: a column of two crossed quads (u across -1..1, v up 0..1), a halo on the ground (u, v -1..1) and a trail piece lying along
// +x (two crossed quads, u along 0..1, v across). aG = [part, u, v].
function glowGeometry() {
  const P = [], G = [];
  const quad = (k, a, b, c, d, ua, ub) => {   // corners a b c d, (u, v) of a and c
    for (const [p, u, v] of [[a, ua[0], ua[1]], [b, ub[0], ua[1]], [c, ub[0], ub[1]], [a, ua[0], ua[1]], [c, ub[0], ub[1]], [d, ua[0], ub[1]]]) { P.push(...p); G.push(k, u, v); }
  };
  quad(0, [-1, 0, 0], [1, 0, 0], [1, 1, 0], [-1, 1, 0], [-1, 0], [1, 1]); quad(0, [0, 0, -1], [0, 0, 1], [0, 1, 1], [0, 1, -1], [-1, 0], [1, 1]);
  quad(1, [-1, 0.03, -1], [1, 0.03, -1], [1, 0.03, 1], [-1, 0.03, 1], [-1, -1], [1, 1]);
  quad(2, [0, -1, 0], [1, -1, 0], [1, 1, 0], [0, 1, 0], [0, -1], [1, 1]); quad(2, [0, 0, -1], [1, 0, -1], [1, 0, 1], [0, 0, 1], [0, -1], [1, 1]);
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setAttribute('aG', new THREE.Float32BufferAttribute(G, 3));
}

// An arm of a student (player.js: shoulder 0.21 out and 0.395 up the chest, upper arm 0.29, the hand 0.305 down the forearm) reaching
// for t in the chest's frame: two bones, the elbow down, out and back. Writes the angles of the upper arm (j) and the forearm (j + 3).
const ik = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), ikE = new THREE.Euler();
export function reach(r, j, side, t) {   // r: the joints' angles (c.rot), side 1 right, -1 left
  const L1 = 0.29, L2 = 0.305, [d, u, p, w] = ik;
  d.set(t.x - side * 0.21, t.y - 0.395, t.z);
  const l = Math.min(Math.max(d.length(), 0.08), L1 + L2 - 0.002), bend = Math.PI - Math.acos((L1 * L1 + L2 * L2 - l * l) / (2 * L1 * L2));
  // the arm's own frame (at rest, elbow bent forward): the hand's direction, the elbow off that line; then the same in the chest's
  // frame with the elbow down, out and back
  u.set(0, -L1 - L2 * Math.cos(bend), -L2 * Math.sin(bend)).normalize();
  p.set(0, -L1, 0).addScaledVector(u, L1 * u.y).normalize();
  mB.makeBasis(u, p, w.crossVectors(u, p)).transpose();
  d.normalize(); p.set(side * 0.7, -1, 0.35); p.addScaledVector(d, -p.dot(d)).normalize();
  ikE.setFromRotationMatrix(mA.makeBasis(d, p, w.crossVectors(d, p)).multiply(mB), 'XYZ');
  r[j] = ikE.x; r[j + 1] = ikE.y; r[j + 2] = ikE.z; r[j + 3] = bend; r[j + 4] = 0; r[j + 5] = 0;
}

// Where marker k sits in the chest's frame (its matrix into m): a from 0 (at the ready, barrel up beside the right shoulder) to 1 (aimed
// at pitch p: the stock in the right shoulder's pocket, a sidearm out at eye height)
const gE = new THREE.Euler(), gA = new THREE.Vector3(), gB = new THREE.Vector3();
export function gunPose(k, a, p, m) {
  const G = GUNS[k], rd = G.ready;
  m.makeRotationFromEuler(gE.set(p, 0, 0, 'YXZ'));
  gA.set(...G.aim);
  if (G.butt) gA.sub(gB.set(...G.butt).applyMatrix4(m));
  m.makeRotationFromEuler(gE.set(rd[3] + (p - rd[3]) * a, rd[4] * (1 - a), rd[5] * (1 - a), 'YXZ'));
  return m.setPosition(gB.set(rd[0], rd[1], rd[2]).lerp(gA, a));
}

function make(ctx) {
  const { look, scene } = ctx, merge = ctx.utils.mergeGeometries, lean = ctx.lean || 0;
  const group = new THREE.Group();
  group.name = 'paint';
  scene.add(group);
  const inst = (geo, mat, n, name) => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.name = `paint:${name}`; m.count = 0; m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(m);
    return m;
  };
  // ---- props: the vertices of all parts live in a texture (position + colour as sRGB bytes, normal); an instance draws only its own
  // part's (gl_VertexID), so each costs as much as the largest part, not all of them together
  const pg0 = propGeometry(merge), pa = pg0.attributes, nv = pa.position.count, TW = 1024, range = [], cc = new THREE.Color();
  const tex = new Float32Array(TW * Math.ceil((nv * 2) / TW) * 4);
  for (let i = 0; i < nv; i++) {
    (range[pa.aPart.array[i]] ||= [i, 0])[1]++;
    tex.set([pa.position.getX(i), pa.position.getY(i), pa.position.getZ(i), cc.fromBufferAttribute(pa.color, i).getHex(), pa.normal.getX(i), pa.normal.getY(i), pa.normal.getZ(i), 0], i * 8);
  }
  pg0.dispose();
  const pTex = new THREE.DataTexture(tex, TW, tex.length / 4 / TW, THREE.RGBAFormat, THREE.FloatType);
  pTex.needsUpdate = true;
  const pg = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.max(...range.map((r) => r[1])) * 3), 3));
  const pPart = new THREE.InstancedBufferAttribute(new Float32Array(PROPS), 1);
  pPart.setUsage(THREE.DynamicDrawUsage);
  pg.setAttribute('iPart', pPart);
  const props = inst(pg, look.litMaterial({
    vertexColors: true,
    uniforms: { uProps: { value: pTex }, uRange: { value: range.map(([a, n]) => new THREE.Vector2(a, n)) } },
    vertexPars: `attribute float iPart; uniform highp sampler2D uProps; uniform vec2 uRange[${range.length}]; varying float vGlow;`,
    // white parts take the instance colour (tier, squad); the others keep theirs, dimmed by its brightness (a used bench); iPart = part + glow * 0.4
    vertexMain: `int k = int(iPart), v = gl_VertexID; vec2 rg = uRange[k]; vGlow = (iPart - float(k)) * 2.5; transformed = vec3(0.0);
      if (float(v) < rg.y) {
        int t = (int(rg.x) + v) * 2;
        vec4 a = texelFetch(uProps, ivec2(t % ${TW}, t / ${TW}), 0), b = texelFetch(uProps, ivec2(t % ${TW} + 1, t / ${TW}), 0);
        vec3 s = vec3(floor(a.w / 65536.0), mod(floor(a.w / 256.0), 256.0), mod(a.w, 256.0)) / 255.0;
        transformed = a.xyz; objectNormal = b.xyz;
        vColor = a.w > 16777214.5 ? instanceColor : mix(s / 12.92, pow((s + 0.055) / 1.055, vec3(2.4)), step(0.04045, s)) * max(instanceColor.r, max(instanceColor.g, instanceColor.b));
      }`,
    fragmentPars: 'varying float vGlow;',
    fragmentMain: 'emissive = albedo * vGlow * (0.75 + 0.25 * sin(uTime * 3.0));',
  }), PROPS, 'props');
  props.setColorAt(0, new THREE.Color(1, 1, 1));
  // ---- glow: adds light, never hides anything (no depth written), not fogged so it reads from afar
  const gg = glowGeometry(), gPart = new THREE.InstancedBufferAttribute(new Float32Array(GLOWS), 1);
  gPart.setUsage(THREE.DynamicDrawUsage);
  gg.setAttribute('iPart', gPart);
  const glow = inst(gg, look.unlitMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    vertexPars: 'attribute vec3 aG; attribute float iPart; varying vec3 vG;',
    vertexMain: 'vG = aG; if (abs(aG.x - iPart) > 0.5) transformed = vec3(0.0);',
    fragmentPars: 'varying vec3 vG;',
    fragmentMain: `
      float a;
      vec3 eye = vWorld - cameraPosition;
      if (vG.x < 0.5) {   // the column: brightest at its foot; none right beside it (no wall of light) nor seen from above (no streak)
        a = pow(1.0 - vG.y * vG.y, 2.0) * pow(1.0 - vG.z, 1.6) * (0.35 + 0.65 * exp(-vG.z * 6.0));
        a *= smoothstep(3.0, 18.0, length(eye.xz)) * (1.0 - smoothstep(0.55, 0.9, abs(normalize(eye).y)));
      }
      else if (vG.x < 1.5) a = pow(max(0.0, 1.0 - length(vG.yz)), 2.0);
      else a = (1.0 - vG.z * vG.z) * smoothstep(6.0, 11.0, length(eye));   // a trail: none near the eye (added over a bright sky even a faint one is a wedge)
      albedo = vec3(0.0); emissive = vColor * a;`,
  }), GLOWS, 'glow');
  glow.setColorAt(0, new THREE.Color(1, 1, 1));
  glow.renderOrder = 6;
  // ---- trucks
  const trucks = inst(truckGeometry(), look.litMaterial({ vertexColors: true }), TRUCKS, 'trucks');
  // ---- hive
  const hive = new THREE.Mesh(hiveGeometry(merge), look.litMaterial({ vertexColors: true }));
  hive.name = 'paint:hive'; hive.visible = false; hive.frustumCulled = false;
  group.add(hive);
  // ---- the Overspray: mist that thickens toward the ground and drifts
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 128, 1, true).translate(0, 0.5, 0), look.unlitMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    fragmentMain: `
      float h = clamp((vWorld.y - 0.0) / 260.0, 0.0, 1.0), drift = vnoise(vec2(atan(vWorld.z, vWorld.x) * 90.0 + uTime * 0.6, vWorld.y * 0.05));
      alpha = (0.55 - 0.45 * h) * (0.55 + 0.45 * drift);
      albedo = vec3(1.0, 0.19, 0.01); emissive = albedo * 0.6;`,
  }));
  wall.name = 'paint:wall'; wall.visible = false; wall.frustumCulled = false; wall.renderOrder = 2;
  group.add(wall);
  // ---- balls and splats
  const balls = inst(new THREE.IcosahedronGeometry(0.09, 0), look.unlitMaterial({ vertexColors: false, fragmentMain: 'albedo = vColor; emissive = vColor * 0.4;' }), BALLS, 'balls');
  balls.setColorAt(0, new THREE.Color(1, 1, 1));
  const SPL = lean ? 160 : 420;
  const splats = inst(new THREE.CircleGeometry(1, 14), look.litMaterial({
    polygonOffset: [-2, -4], depthWrite: false, transparent: true,
    vertexPars: 'varying vec2 vP;', vertexMain: 'vP = position.xy;',
    fragmentPars: 'varying vec2 vP;',
    fragmentMain: `
      float a = atan(vP.y, vP.x), r = length(vP), edge = 0.62 + 0.22 * cos(a * 5.0 + 1.3) + 0.12 * cos(a * 9.0 + 0.4);
      if (r > edge) discard;
      albedo = vColor; alpha = 0.95;`,
  }), SPL, 'splats');
  splats.setColorAt(0, new THREE.Color(1, 1, 1));
  splats.count = 0;
  for (const m of [props, balls, splats]) m.layers.enable(5);   // and in a room's view (interiors.js LAYER): MARTA in a round

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 0, 1), nrm = new THREE.Vector3();
  // ---- a marker in the hands, in the chest's frame (player.js joint 1). At the ready it is carried barrel up (the paintball way) in the
  // right hand beside the shoulder, where the camera behind sees it, the left arm swinging free; aimed, the stock sits in the right
  // shoulder's pocket (a sidearm is held out at eye height) and the left hand takes the front grip. The arms reach the grips (two
  // bones, the elbows down and out); after the joints are known the marker is drawn on the chest.
  const gunM = new THREE.Matrix4(), hand = new THREE.Vector3(), holders = new Set();
  function holdPose(c) {
    c.legs?.(c);   // paint_game.js: the legs turned to where the player goes, first (the chest then faces the aim from them)
    const h = c.paintHold;
    if (!h || h.f !== ctx.frame) return;
    const r = c.rot, w = c.aimW ?? h.aim;
    const a = (c.aimW = w + (h.aim - w) * (1 - Math.exp(-(h.aim > w ? 30 : 9) * (ctx.dt || 0.016))));   // up fast, down slowly
    r[4] = -r[1]; r[7] = 0; r[3] -= 0.06 * a; r[6] += h.pitch * 0.6 * a;   // the chest faces the aim (no twist with the stride) and leans in, the head looks along it
    reach(r, 15, 1, hand.setFromMatrixPosition(gunPose(h.k, a, h.pitch - r[3], gunM)));
    const l = c.paintL ||= new Float32Array(6);
    l.set(r.subarray(9, 15));   // the left arm as the stride swings it, kept at the ready
    reach(r, 9, -1, hand.set(...GUNS[h.k].hand).applyMatrix4(gunM));
    if (a < 1) for (let j = 0; j < 6; j++) r[9 + j] = l[j] + (r[9 + j] - l[j]) * a;
  }
  function holdPlace(c, J) {
    const h = c.paintHold;
    if (!h || h.f !== ctx.frame || h.i < 0) return;
    props.setMatrixAt(h.i, m4.multiplyMatrices(J[1], gunM));
  }
  let np = 0, nt = 0, nb = 0, sp = 0, spN = 0, ng = 0;
  const adopted = new Set(), folds = [], trails = new Map(), tip = new THREE.Vector3(), xAxis = new THREE.Vector3(1, 0, 0);
  const S = {
    group, props, trucks, hive, wall, balls, splats, glowMesh: glow, PART, GLOW,
    /** one prop this frame: part, place, yaw (radians, as A.yaw), scale, colour (hex or THREE.Color), pitch, roll, glow (0..1) */
    prop(p, x, y, z, yaw = 0, s = 1, hex = '#FFFFFF', pitch = 0, roll = 0, glow = 0) {
      if (np >= PROPS) return -1;
      e.set(pitch, -yaw, roll, 'YXZ'); q.setFromEuler(e);
      props.setMatrixAt(np, m4.compose(v.set(x, y, z), q, s3.set(s, s, s)));
      props.setColorAt(np, typeof hex === 'string' ? col.set(hex) : hex);
      pPart.array[np] = p + Math.min(1, glow) * 0.4;
      return np++;
    },
    /** a marker on the ground: kind k turning (yaw) about its middle at x y z, in hex (its tier) */
    loot(k, x, y, z, yaw, hex, glow) { const G = GUNS[k], m = -G.mid * G.loot; S.prop(G.part, x - Math.sin(yaw) * m, y, z + Math.cos(yaw) * m, yaw, G.loot, hex, 0, 0, glow); },
    /** c (a student of ctx.characters) holds marker kind k this frame, in hex: aim 0 (at the ready) to 1 (shouldered, at pitch up) */
    hold(c, k, hex, aim = 0, pitch = 0) {
      const h = c.paintHold ||= {};
      h.f = ctx.frame; h.i = S.prop(GUNS[k].part, 0, -1e4, 0, 0, 0, hex); h.k = k; h.aim = aim; h.pitch = pitch;
      if (c.over !== holdPose) { c.over = holdPose; c.after = c.paintAfter ||= (J) => holdPlace(c, J); holders.add(c); }
    },
    /** light this frame: GLOW.BEAM (a column w wide, h high, from y up), HALO (w the radius) or TRAIL (from x y z to x1 y1 z1, w wide), k its strength */
    glow(g, x, y, z, w, h, hex, k = 1, x1 = 0, y1 = 0, z1 = 0) {
      if (ng >= GLOWS) return;
      if (g === GLOW.TRAIL) { v.set(x1 - x, y1 - y, z1 - z); const L = v.length() || 1e-3; q.setFromUnitVectors(xAxis, v.divideScalar(L)); s3.set(L, w, w); }
      else { q.identity(); s3.set(w, g === GLOW.BEAM ? h : 1, w); }
      glow.setMatrixAt(ng, m4.compose(v.set(x, y, z), q, s3));
      glow.setColorAt(ng, (typeof hex === 'string' ? col.set(hex) : col.copy(hex)).multiplyScalar(k));
      gPart.array[ng++] = g;
    },
    /** the glider: open 0..1 (it unfolds), pitch and roll (it banks); id keeps its wingtip trails */
    wing(id, x, y, z, yaw, hex, open = 1, pitch = 0, roll = 0) {
      const s = open < 1 ? 0.25 + 0.75 * Math.sin(Math.min(1, open) * Math.PI / 2) : 1;
      S.prop(PART.WING, x, y + WING_UP, z, yaw, s, hex, pitch, roll);
      let T = trails.get(id);
      if (!T) trails.set(id, (T = { pts: [[], []], t: 0, hex }));
      T.hex = hex; T.seen = true;
      if (open < 0.8) return;
      e.set(pitch, -yaw, roll, 'YXZ'); q.setFromEuler(e);
      const now = performance.now() / 1000;
      if (now - T.t < 0.06) return;
      T.t = now;
      [-1, 1].forEach((sd, k) => {
        const P = T.pts[k], l = P[P.length - 1];
        tip.set(sd * WING_TIP[0], WING_TIP[1], WING_TIP[2]).applyQuaternion(q).add(v.set(x, y + WING_UP, z));
        if (l && (l[0] - tip.x) ** 2 + (l[1] - tip.y) ** 2 + (l[2] - tip.z) ** 2 > 36) P.length = 0;   // a jump (a new place): no streak across it
        P.push([tip.x, tip.y, tip.z, now]); if (P.length > 6) P.shift();
      });
    },
    /** the glider folds away where it landed */
    fold(x, y, z, yaw, hex) { folds.push({ x, y, z, yaw, hex, t: performance.now() / 1000 }); },
    truck(x, y, z, yaw, pitch = 0) {
      if (nt >= TRUCKS) return;
      e.set(pitch, -yaw, 0, 'YXZ'); q.setFromEuler(e);
      trucks.setMatrixAt(nt++, m4.compose(v.set(x, y, z), q, s3.set(1, 1, 1)));
    },
    ball(x, y, z, hex) {
      if (nb >= BALLS) return;
      balls.setMatrixAt(nb, m4.makeTranslation(x, y, z));
      balls.setColorAt(nb++, typeof hex === 'string' ? col.set(hex) : hex);
    },
    /** paint left on a surface: n the normal (up for the ground) */
    splat(x, y, z, nx, ny, nz, hex, size = 0.5) {
      nrm.set(nx, ny, nz).normalize();
      q.setFromUnitVectors(up, nrm);
      q.multiply(new THREE.Quaternion().setFromAxisAngle(up, Math.random() * 6.28));
      splats.setMatrixAt(sp, m4.compose(v.set(x + nrm.x * 0.02, y + nrm.y * 0.02, z + nrm.z * 0.02), q, s3.set(size, size, size)));
      splats.setColorAt(sp, typeof hex === 'string' ? col.set(hex) : hex);
      sp = (sp + 1) % SPL; spN = Math.min(SPL, spN + 1);
      splats.count = spN;
      splats.instanceMatrix.needsUpdate = true; splats.instanceColor.needsUpdate = true;
    },
    /** the paint in a car (frame a: x, y over y0, z, yaw, src/marta/time.js) moved with it to frame b */
    carry(a, b, y0) {
      const inv = new THREE.Matrix4().makeRotationY(-a.yaw).setPosition(a.x, y0 + a.y, a.z).invert(), X = new THREE.Matrix4().makeRotationY(-b.yaw).setPosition(b.x, y0 + b.y, b.z).multiply(inv);
      for (let i = 0; i < spN; i++) {
        splats.getMatrixAt(i, m4);
        v.setFromMatrixPosition(m4).applyMatrix4(inv);
        if (Math.abs(v.x) < 1.8 && Math.abs(v.z) < 48.5 && v.y > -0.5 && v.y < 3) splats.setMatrixAt(i, m4.premultiply(X));
      }
      splats.instanceMatrix.needsUpdate = true;
    },
    clearSplats() { sp = 0; spN = 0; splats.count = 0; trails.clear(); folds.length = 0; },
    setWall(x, z, r, on) {
      wall.visible = on && r > 0;
      wall.position.set(x, -20, z); wall.scale.set(Math.max(1, r), 320, Math.max(1, r));
    },
    adopt(g, kind) { g.userData.paintKind = kind; adopted.add(g); },
    /** after the game's own: draws others' forms, the folds and the trails, then uploads */
    flush() {
      const now = performance.now() / 1000;
      for (const g of adopted) {
        const u = g.userData;
        let o = g;
        while (o && o.visible) o = o.parent;   // shown only if it and all above it are (a player hidden by ctx.seen)
        if (!g.parent || o) {   // put away (its player changed form) or hidden: a wing that was flying folds where it was
          if (u.at && g.userData.paintKind === 'wing') S.fold(...u.at);
          u.at = null; u.t0 = 0;
          continue;
        }
        g.updateWorldMatrix(true, false);
        const w = g.matrixWorld.elements, yaw = Math.atan2(-w[8], w[10]), k = u.paintKind;
        if (k === 'truck') S.truck(w[12], w[13], w[14], yaw);
        else if (k === 'scoot') S.prop(PART.SCOOT, w[12], w[13], w[14], yaw, 1, '#EAAA00');
        else if (k === 'wing') {
          u.t0 ||= now;
          const turn = u.yaw == null ? 0 : Math.atan2(Math.sin(yaw - u.yaw), Math.cos(yaw - u.yaw)) / Math.max(1e-3, ctx.dt || 0.016);
          u.roll = (u.roll || 0) + (Math.max(-0.35, Math.min(0.35, turn * 0.35)) - (u.roll || 0)) * 0.1; u.yaw = yaw;   // banks into a turn
          S.wing(g, w[12], w[13], w[14], yaw, '#EAAA00', (now - u.t0) / 0.6, 0, u.roll);
          u.at = [w[12], w[13], w[14], yaw, '#EAAA00'];
        }
      }
      for (let i = folds.length - 1; i >= 0; i--) {   // a canopy that collapses forward and sinks in 0.7 s
        const f = folds[i], k = (now - f.t) / 0.7;
        if (k >= 1) { folds.splice(i, 1); continue; }
        S.prop(PART.WING, f.x, f.y + WING_UP * (1 - k), f.z, f.yaw, 1 - 0.75 * k, f.hex, -1.3 * k * k, 0);
      }
      for (const [id, T] of trails) {   // the wingtips' light: pieces that fade over 0.3 s (some 5 m: it ends well before the camera 9 m behind)
        if (!T.seen && !T.pts[0].length) { trails.delete(id); continue; }
        T.seen = false;
        for (const P of T.pts) {
          while (P.length && now - P[0][3] > 0.3) P.shift();
          for (let j = 1; j < P.length; j++) { const a = P[j - 1], b = P[j]; S.glow(GLOW.TRAIL, a[0], a[1], a[2], 0.09, 0, T.hex, 0.9 * (1 - (now - b[3]) / 0.3), b[0], b[1], b[2]); }
        }
      }
      // uploads only while there is something to draw, or was last frame (after a round nothing goes to the graphics card)
      if (np || props.count) { props.instanceMatrix.needsUpdate = true; props.instanceColor.needsUpdate = true; pPart.needsUpdate = true; }
      if (nt || trucks.count) trucks.instanceMatrix.needsUpdate = true;
      if (nb || balls.count) { balls.instanceMatrix.needsUpdate = true; balls.instanceColor.needsUpdate = true; }
      if (ng || glow.count) { glow.instanceMatrix.needsUpdate = true; glow.instanceColor.needsUpdate = true; gPart.needsUpdate = true; }
      props.count = np; trucks.count = nt; balls.count = nb; glow.count = ng;
      np = nt = nb = ng = 0;
    },
    hide() {
      hive.visible = false; wall.visible = false;
      for (const c of holders) if (c.over === holdPose) c.over = c.after = null;   // (the students go back as they came)
      holders.clear();
    },
    warm() { return ctx.renderer.compileAsync?.(group, ctx.camera, scene).catch(() => {}); },
  };
  return S;
}

export function stage(ctx) { return (ctx.paintStage ||= make(ctx)); }

// Another player's form for modes veh:pb_* (paint.js makeVisual): the stage draws it where multiplayer.js puts it.
export function fillVisual(ctx, g, kind) {
  const S = stage(ctx);
  if (kind === 'wing' || kind === 'scoot' || kind === 'truck') S.adopt(g, kind);
  ctx.paint.stageTick ||= () => S.flush();
}
