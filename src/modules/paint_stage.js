// Last Jacket Standing: what it draws, in seven instanced meshes (paint_game.js fills them every frame).
//   props:  every small thing, one shape a part: loot (markers, ball boxes, heal bottles, coats, balloons, flags), Hive Cells and
//           Drops (chests), chutes, benches, scooters, Banners, the glider, smoke. One draw call: an instance shows only the vertices
//           of its part, the others fold to a point. An instance may glow (prop(..., glow)).
//   glow:   light that adds: columns over chests and loot, a halo on the ground under them, the glider's wingtip trails.
//   trucks: the Tailgate Trucks (the pickup body of core/cars.js, gold and navy).
//   hive:   the airship (shown in the flight only). wall: the Overspray (an open cylinder of orange mist).
//   balls:  paintballs in the air. splats: paint left on streets and walls, a ring buffer.
// stage(ctx) makes it once and keeps it; fillVisual(ctx, group, kind): another player's vehicle or wing, drawn by the props
// and trucks of this stage from the group's place in the scene (multiplayer.js moves it).
import * as THREE from 'three';
import { carGeometries, nearCar, CAR_TYPES } from '../core/cars.js';

export const PART = { BALLOON: 0, GUN: 1, CELL: 2, AMMO: 3, CHUTE: 4, BENCH: 5, SCOOT: 6, BANNER: 7, WING: 8, SMOKE: 9, HEAL: 10, COAT: 11, FLAG: 12 };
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
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cyl = (r0, r1, h, n, x = 0, y = 0, z = 0) => new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z);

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
    ...part(PART.GUN, [[box(0.1, 0.16, 0.62, 0, 0, -0.1), '#23272C'], [new THREE.SphereGeometry(0.1, 6, 4).translate(0, 0.14, 0), W], [new THREE.CylinderGeometry(0.025, 0.025, 0.3, 5).rotateX(Math.PI / 2).translate(0, 0.02, -0.5), '#9EA3A8'], [box(0.07, 0.2, 0.08, 0, -0.14, 0.08), '#23272C']]),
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
  // ---- props
  const pg = propGeometry(merge), pPart = new THREE.InstancedBufferAttribute(new Float32Array(PROPS), 1);
  pPart.setUsage(THREE.DynamicDrawUsage);
  pg.setAttribute('iPart', pPart);
  const props = inst(pg, look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute float aPart; attribute float iPart; varying float vGlow;',
    // white parts take the instance colour (tier, squad); the others keep theirs, dimmed by its brightness (a used bench); iPart = part + glow * 0.4
    vertexMain: `if (abs(aPart - iPart) > 0.45) transformed = vec3(0.0); vGlow = (iPart - aPart) * 2.5;
      vColor = all(greaterThan(color.rgb, vec3(0.99))) ? instanceColor : color.rgb * max(instanceColor.r, max(instanceColor.g, instanceColor.b));`,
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

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 0, 1), nrm = new THREE.Vector3();
  let np = 0, nt = 0, nb = 0, sp = 0, spN = 0, ng = 0;
  const adopted = new Set(), folds = [], trails = new Map(), tip = new THREE.Vector3(), xAxis = new THREE.Vector3(1, 0, 0);
  const S = {
    group, props, trucks, hive, wall, balls, splats, glowMesh: glow, PART, GLOW,
    /** one prop this frame: part, place, yaw (radians, as A.yaw), scale, colour (hex or THREE.Color), pitch, roll, glow (0..1) */
    prop(p, x, y, z, yaw = 0, s = 1, hex = '#FFFFFF', pitch = 0, roll = 0, glow = 0) {
      if (np >= PROPS) return;
      e.set(pitch, -yaw, roll, 'YXZ'); q.setFromEuler(e);
      props.setMatrixAt(np, m4.compose(v.set(x, y, z), q, s3.set(s, s, s)));
      props.setColorAt(np, typeof hex === 'string' ? col.set(hex) : hex);
      pPart.array[np++] = p + Math.min(1, glow) * 0.4;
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
    hide() { hive.visible = false; wall.visible = false; },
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
