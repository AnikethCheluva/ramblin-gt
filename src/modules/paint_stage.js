// Last Jacket Standing: what it draws, in six instanced meshes (paint_game.js fills them every frame).
//   props:  every small thing, one shape a part: loot pods, markers in hands, Hive Cells and Drops, chutes, benches, scooters,
//           Banners, wings, smoke. One draw call: an instance shows only the vertices of its part, the others fold to a point.
//   trucks: the Tailgate Trucks (the pickup body of core/cars.js, gold and navy).
//   hive:   the airship (shown in the flight only). wall: the Overspray (an open cylinder of orange mist).
//   balls:  paintballs in the air. splats: paint left on streets and walls, a ring buffer.
// stage(ctx) makes it once and keeps it; fillVisual(ctx, group, kind): another player's vehicle or wing, drawn by the props
// and trucks of this stage from the group's place in the scene (multiplayer.js moves it).
import * as THREE from 'three';
import { carGeometries, nearCar, CAR_TYPES } from '../core/cars.js';

export const PART = { POD: 0, GUN: 1, CELL: 2, CRATE: 3, CHUTE: 4, BENCH: 5, SCOOT: 6, BANNER: 7, WING: 8, SMOKE: 9, GLINT: 10 };
const PROPS = 360, TRUCKS = 16, BALLS = 200;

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

// A glint over loot worth running to: two crossed slim diamonds of light, 1.3 m tall, that glow in the item's colour.
function glintGeometry() {
  const p = [];
  for (const [ax, az] of [[0.09, 0], [0, 0.09]]) {
    const B = [0, 0.8, 0], T = [0, 2.1, 0], L = [-ax, 1.45, -az], Rt = [ax, 1.45, az];
    p.push(...B, ...Rt, ...T, ...B, ...T, ...L, ...B, ...T, ...Rt, ...B, ...L, ...T);   // both faces
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}
// The wing: a flat arrow 4.4 m wide over the head, both faces.
function wingGeometry() {
  const L = [-2.2, 2.4, 0.4], N = [0, 2.6, -0.6], Rt = [2.2, 2.4, 0.4], T = [0, 2.5, 0.5];
  const b = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...L, ...Rt, ...N, ...L, ...T, ...Rt, ...L, ...N, ...Rt, ...L, ...Rt, ...T], 3));
  b.computeVertexNormals();
  return b;
}
function propGeometry(merge) {
  const W = '#FFFFFF';   // white parts take the instance colour (tier, squad); others keep theirs
  const g = [
    ...part(PART.POD, [[cyl(0.36, 0.36, 0.34, 6, 0, 0.5), W], [cyl(0.44, 0.44, 0.04, 6, 0, 0.02), '#0E2240']]),
    ...part(PART.GUN, [[box(0.1, 0.16, 0.62, 0, 0, -0.1), '#23272C'], [new THREE.SphereGeometry(0.1, 8, 5).translate(0, 0.14, 0), W], [cyl(0.025, 0.025, 0.3, 6, 0, 0.02, -0.5).rotateX(0), '#9EA3A8']]),
    ...part(PART.CELL, [[cyl(0.62, 0.62, 0.8, 6, 0, 0.4), '#EAAA00'], [cyl(0.66, 0.66, 0.08, 6, 0, 0.82), '#0E2240'], [cyl(0.66, 0.66, 0.08, 6, 0, 0.04), '#0E2240']]),
    ...part(PART.CRATE, [[box(1.3, 1.1, 1.3, 0, 0.55), '#EAAA00'], [box(1.36, 0.14, 1.36, 0, 1.1), '#0E2240'], [box(0.2, 1.12, 1.38, 0, 0.55), '#0E2240']]),
    ...part(PART.CHUTE, [[new THREE.SphereGeometry(3, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2.6).translate(0, 4.2, 0), '#EAAA00'], ...[0, 1, 2, 3].map((k) => [cyl(0.03, 0.03, 4.4, 3, Math.cos(k * 1.57) * 1.4, 2.2, Math.sin(k * 1.57) * 1.4), '#D8D2C0'])]),
    ...part(PART.BENCH, [[box(1.7, 0.08, 0.8, 0, 0.9), '#6D4A2F'], ...[-0.75, 0.75].flatMap((x) => [[box(0.08, 0.9, 0.08, x, 0.45, -0.3), '#3A3F45'], [box(0.08, 0.9, 0.08, x, 0.45, 0.3), '#3A3F45']]), [box(0.3, 0.25, 0.2, 0.5, 1.06, 0), '#9B2335'], [box(0.5, 0.12, 0.12, -0.4, 1.0, 0), '#EAAA00']]),
    ...part(PART.SCOOT, [[box(0.18, 0.06, 1.0, 0, 0.16), W], [cyl(0.025, 0.025, 1.0, 6, 0, 0.66, -0.45), '#2B2F34'], [box(0.5, 0.04, 0.04, 0, 1.16, -0.45), '#2B2F34'], [cyl(0.1, 0.1, 0.05, 10, 0, 0.1, -0.45).rotateZ(Math.PI / 2).translate(0, 0, 0), '#111'], [cyl(0.1, 0.1, 0.05, 10).rotateZ(Math.PI / 2).translate(0, 0.1, 0.45), '#111']]),
    ...part(PART.BANNER, [[box(3, 1.7, 0.06, 0, 1.15), W], [box(3.04, 0.2, 0.08, 0, 2.05), '#0E2240'], [cyl(0.05, 0.05, 2.1, 6, -1.5, 1.05), '#3A3F45'], [cyl(0.05, 0.05, 2.1, 6, 1.5, 1.05), '#3A3F45']]),
    ...part(PART.WING, [[wingGeometry(), '#EAAA00'], [cyl(0.02, 0.02, 1.4, 3, -0.4, 1.7, 0).rotateZ(0.25), '#D8D2C0'], [cyl(0.02, 0.02, 1.4, 3, 0.4, 1.7, 0).rotateZ(-0.25), '#D8D2C0']]),
    ...part(PART.SMOKE, [[cyl(0.6, 1.8, 70, 6, 0, 35), '#F2C14E']]),
    ...part(PART.GLINT, [[glintGeometry(), W]]),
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
    vertexMain: 'if (abs(aPart - iPart) > 0.5) transformed = vec3(0.0); vGlow = abs(aPart - 10.0) < 0.5 ? 1.2 : abs(aPart) < 0.5 ? 0.3 : 0.0;',   // glints shine, pods a little
    fragmentPars: 'varying float vGlow;',
    fragmentMain: 'emissive = albedo * vGlow;',
  }), PROPS, 'props');
  props.setColorAt(0, new THREE.Color(1, 1, 1));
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
  let np = 0, nt = 0, nb = 0, sp = 0, spN = 0;
  const adopted = new Set();
  const S = {
    group, props, trucks, hive, wall, balls, splats, PART,
    /** one prop this frame: part, place, yaw (radians, as A.yaw), scale, colour (hex or THREE.Color), roll and pitch */
    prop(p, x, y, z, yaw = 0, s = 1, hex = '#FFFFFF', pitch = 0, roll = 0) {
      if (np >= PROPS) return;
      e.set(pitch, -yaw, roll, 'YXZ'); q.setFromEuler(e);
      props.setMatrixAt(np, m4.compose(v.set(x, y, z), q, s3.set(s, s, s)));
      props.setColorAt(np, typeof hex === 'string' ? col.set(hex) : hex);
      pPart.array[np++] = p;
    },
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
    clearSplats() { sp = 0; spN = 0; splats.count = 0; },
    setWall(x, z, r, on) {
      wall.visible = on && r > 0;
      wall.position.set(x, -20, z); wall.scale.set(Math.max(1, r), 320, Math.max(1, r));
    },
    adopt(g, kind) { g.userData.paintKind = kind; adopted.add(g); },
    /** after the game's own: draws others' forms, then uploads */
    flush() {
      for (const g of adopted) {
        if (!g.parent) { adopted.delete(g); continue; }
        if (!g.visible || !g.parent.visible) continue;
        g.updateWorldMatrix(true, false);
        const w = g.matrixWorld.elements, yaw = Math.atan2(-w[8], w[10]), k = g.userData.paintKind;
        if (k === 'truck') S.truck(w[12], w[13], w[14], yaw);
        else if (k === 'scoot') S.prop(PART.SCOOT, w[12], w[13], w[14], yaw, 1, '#EAAA00');
        else if (k === 'wing') S.prop(PART.WING, w[12], w[13], w[14], yaw, 1, '#EAAA00');
      }
      // uploads only while there is something to draw, or was last frame (after a round nothing goes to the graphics card)
      if (np || props.count) { props.instanceMatrix.needsUpdate = true; props.instanceColor.needsUpdate = true; pPart.needsUpdate = true; }
      if (nt || trucks.count) trucks.instanceMatrix.needsUpdate = true;
      if (nb || balls.count) { balls.instanceMatrix.needsUpdate = true; balls.instanceColor.needsUpdate = true; }
      props.count = np; trucks.count = nt; balls.count = nb;
      np = nt = nb = 0;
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
