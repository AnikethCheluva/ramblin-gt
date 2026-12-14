// Buzz (DESIGN.md mechanic 2): become an original yellow jacket and fly. Not the costume (GT controls its image,
// research/buzz_traditions.md 1.2): faceted hex compound eyes with a gold rim, a round blunt-jawed head, Buzz Gold fur,
// a black jersey with one gold hexagon, white gloves, sensor antennae, small white wings with honeycomb veins and a
// banded abdomen whose stinger glows (1.14).
//   The hotbar's Buzz slot: a honeycomb shell closes, a gold burst, the Buzz Flip (0.8 s). Its Walk slot (touch: also EXIT)
//   lands and changes back.
//   Flight: camera-relative, banks into turns, pitches with speed (8-16 m/s, sprint 30), Space up, X down.
//   Low and slow over any walkable top (terrain, roofs, decks) he lands and walks; Space takes off again.
//   F: stinger dive-dash (streak, 1.2 s cooldown), or what ctx.activity.fire() does instead (Steal the T together: distract).
//   G: a swarm of 24 small jackets (boids, one instanced call). ctx.activity.noSprint: Shift does nothing.
// Main-pass draw calls: body, wings, contrail, swarm, and while changing the transform FX + flash (<= 6). Shadow: body.
//   ctx.buzz = { active, carry(object3d) -> bool (false unless Buzz, or while carrying another), drop() -> object3d | null,
//                carrying, state, swarm, object, wave(seconds): he waves his arms and wags his stinger }
//   Other players' Buzz waves while their 'remote-player' object has userData.wave > ctx.time.
//   events: 'buzz:transform' {to}, 'buzz:sting' {pos, dir}, 'buzz:land' {pos}, 'buzz:carry' {object}, 'buzz:drop' {object, auto}
import * as THREE from 'three';

const TAU = Math.PI * 2;
const clamp = THREE.MathUtils.clamp;
const mix = (a, b, t) => a + (b - a) * t;
const wrap = (a) => a - TAU * Math.round(a / TAU);
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const backOut = (t) => { t -= 1; return 1 + t * t * (2.9 * t + 1.9); };
const inOut = (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));
let seed = 90210;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const CY = 0.95;                                     // body pivot above the feet
const NECK = [0, 1.47, 0], HEAD = [0, 1.665, -0.02];
const HINGE = [0, 1.36, 0.17], HX = 0.075, WTILT = 0.35;   // wing hinges between the shoulder blades
const ABD = [0, 0.98, 0.12], ABD_LEN = 0.7, ABD_REST = -0.873;
const XF = { T: 0.8, CLOSE: 0.34, BURST: 0.42 };
const SPD = { min: 8, cruise: 16, sprint: 30, back: 5, climb: 8, climbFast: 13, walk: 3, run: 6.5, dash: 42 };
const R_FLY = 0.55, R_WALK = 0.4, H_WALK = 1.8, CEIL = 420;
const DASH_T = 0.36, DASH_CD = 1.2;
const N_PART = 48, N_RING = 24, N_SHELL = 96, N_FX = N_PART + N_RING + N_SHELL, N_SWARM = 24;
const TN = 96, TRAIL_LIFE = 2, STREAK_LIFE = 0.55;
const C = { fur: '#EAAA00', jersey: '#16191E', black: '#131211', glove: '#F4F4F2', white: '#F2F2F0', shoe: '#1B1B1C', eye: '#003057', socket: '#0A0C10', wing: '#F1F2F2' };
const BUZZ_BTNS = [{ action: 'jump', label: 'UP' }, { action: 'down', label: 'DOWN' }, { action: 'fire', label: 'STING' }, { action: 'ability', label: 'SWARM' }];
const HELD = ['jump', 'down', 'fire', 'ability', 'interact'];

const ROT = /* glsl */ `
mat3 rX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 rY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 rZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }`;
const HEX = /* glsl */ `
vec4 hexCell(vec2 p) {
  const vec2 s = vec2(1.0, 1.7320508);
  vec4 c = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
  vec4 h = vec4(p - c.xy * s, p - (c.zw + 0.5) * s);
  return dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, c.xy) : vec4(h.zw, c.zw + 0.5);
}
float hexD(vec2 p) { p = abs(p); return max(dot(p, vec2(0.5, 0.8660254)), p.x); }`;

// ---------------------------------------------------------------- geometry
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _t = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0), XA = new THREE.Vector3(1, 0, 0);
const mat = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
const rbox = (w, h, d) => {
  const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const l = v.length(); v.multiplyScalar((l + (0.55 - l) * 0.6) / l); p.setXYZ(i, v.x * w, v.y * h, v.z * d); }
  return g;
};
// One band of a lathed abdomen, axis along -y, profile r(s) for s in [s0, s1] of the length (points by rising y).
const band = (s0, s1, len, prof, seg) => {
  const pts = [];
  for (let i = 3; i >= 0; i--) { const s = s0 + ((s1 - s0) * i) / 3; pts.push(new THREE.Vector2(Math.max(prof(s), 1e-4), -s * len)); }
  return new THREE.LatheGeometry(pts, seg);
};
// Flat-shaded parts with per-vertex colour (linear) and extra attributes, merged into one geometry.
function partList() {
  const list = [], col = new THREE.Color();
  return {
    list,
    put(g, hex, extra, m) {
      if (g.index) g = g.toNonIndexed();
      g.deleteAttribute('uv');
      const n = g.attributes.position.count, c = new Float32Array(n * 3);
      col.set(hex);
      for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      if (extra) extra(g, n);
      if (m) g.applyMatrix4(m);
      list.push(g);
      return g;
    },
  };
}

function buildBody(merge) {
  const L = partList();
  const P = { torso: 0, head: 1, antL: 2, antR: 3, armL: 4, armR: 5, legL: 6, legR: 7, abd: 8 };
  const K = { plain: 0, fur: 1, eye: 2, glow: 3, sting: 4, emblem: 5 };
  // part (animation joint, pivot in feet coordinates), kind (shading), eye = local (x, y) are eye coordinates
  const put = (g, hex, part, piv, kind = 0, m = null, eye = false) => L.put(g, hex, (geo, n) => {
    const pos = geo.attributes.position, r = new Float32Array(n * 4), k = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      r[i * 4] = piv[0]; r[i * 4 + 1] = piv[1] - CY; r[i * 4 + 2] = piv[2]; r[i * 4 + 3] = part;
      k[i * 3] = kind;
      if (eye) { k[i * 3 + 1] = pos.getX(i); k[i * 3 + 2] = pos.getY(i); }
    }
    geo.setAttribute('aRig', new THREE.BufferAttribute(r, 4));
    geo.setAttribute('aKind', new THREE.BufferAttribute(k, 3));
  }, m);
  const O = [0, 0, 0];

  // head: a round, wide dome with a blunt jaw (the costume's is a pointed teardrop)
  const head = new THREE.IcosahedronGeometry(1, 2), hp = head.attributes.position;
  for (let i = 0; i < hp.count; i++) { const y = hp.getY(i); if (y < -0.42) hp.setY(i, -0.42 + (y + 0.42) * 0.35); }
  put(head, C.fur, P.head, NECK, K.fur, mat(HEAD[0], HEAD[1], HEAD[2], -0.12, 0, 0, 0.255, 0.245, 0.24));
  put(new THREE.CylinderGeometry(0.085, 0.095, 0.16, 8), C.black, P.head, NECK, K.fur, mat(0, 1.5, 0));
  const hc = new THREE.Vector3(...HEAD);
  for (const s of [-1, 1]) {
    // compound eyes on the front-sides: hex facets drawn in the shader, a black socket behind each
    const d = new THREE.Vector3(s * 0.6, 0.16, -0.78).normalize();
    const zA = d.clone().negate(), xA = UP.clone().cross(zA).normalize(), yA = zA.clone().cross(xA);
    const basis = (sx, sy, sz, at) => new THREE.Matrix4().makeBasis(xA, yA, zA).scale(_s.set(sx, sy, sz)).setPosition(_v.copy(hc).addScaledVector(d, at));
    const dome = (k) => { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) p.setZ(i, p.getZ(i) * k); return g; };
    put(dome(0.2), C.socket, P.head, NECK, K.plain, basis(0.122, 0.154, 0.05, 0.208));
    put(dome(0.15), C.eye, P.head, NECK, K.eye, basis(0.106, 0.137, 0.082, 0.216), true);
    // sensor antennae: straight rods ending in glowing gold beads
    const part = s < 0 ? P.antL : P.antR, base = [s * 0.07, 1.86, -0.09];
    const dir = new THREE.Vector3(s * 0.28, 0.9, -0.33).normalize();
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...base), new THREE.Quaternion().setFromUnitVectors(UP, dir), new THREE.Vector3(1, 1, 1));
    put(new THREE.CylinderGeometry(0.012, 0.017, 0.31, 5).translate(0, 0.155, 0), C.black, part, base, K.plain, m);
    put(new THREE.IcosahedronGeometry(0.037, 1).translate(0, 0.33, 0), C.fur, part, base, K.glow, m);
    // small mandibles under the jaw
    put(new THREE.ConeGeometry(0.026, 0.085, 4).rotateX(Math.PI), C.black, P.head, NECK, K.plain, mat(s * 0.052, 1.5, -0.19, 0.55, 0, s * 0.4));
  }

  // black jersey, boxy and sleeveless, one gold hexagon on the chest (no letters, no interlock)
  put(new THREE.CylinderGeometry(0.255, 0.23, 0.52, 8).rotateY(Math.PI / 8), C.jersey, P.torso, O, K.plain, mat(0, 1.2, 0, 0, 0, 0, 1, 1, 0.72));
  put(new THREE.CylinderGeometry(0.09, 0.09, 0.01, 6).rotateX(Math.PI / 2), C.white, P.torso, O, K.emblem, mat(0, 1.27, -0.168));
  put(new THREE.CylinderGeometry(0.07, 0.07, 0.014, 6).rotateX(Math.PI / 2), C.fur, P.torso, O, K.emblem, mat(0, 1.27, -0.172));
  put(rbox(0.43, 0.22, 0.32), C.black, P.torso, O, K.fur, mat(0, 0.91, 0.01));

  // arms: gold fur sleeves, white cartoon gloves
  for (const s of [-1, 1]) {
    const part = s < 0 ? P.armL : P.armR, sh = [s * 0.3, 1.4, 0];
    put(new THREE.IcosahedronGeometry(0.09, 1), C.fur, part, sh, K.fur, mat(s * 0.3, 1.39, 0));
    put(new THREE.CylinderGeometry(0.068, 0.06, 0.42, 7), C.fur, part, sh, K.fur, mat(s * 0.31, 1.19, 0, 0, 0, s * 0.06));
    put(new THREE.CylinderGeometry(0.072, 0.068, 0.07, 8), C.glove, part, sh, K.plain, mat(s * 0.323, 0.97, 0));
    put(new THREE.IcosahedronGeometry(0.086, 1), C.glove, part, sh, K.plain, mat(s * 0.326, 0.88, -0.01, 0, 0, 0, 0.95, 1.15, 0.85));
    put(new THREE.IcosahedronGeometry(0.036, 0), C.glove, part, sh, K.plain, mat(s * 0.285, 0.91, -0.065));
  }
  // thin black legs, dark high-tops with white soles and toe caps (no stripes, no marks)
  for (const s of [-1, 1]) {
    const part = s < 0 ? P.legL : P.legR, hip = [s * 0.105, 0.9, 0], x = s * 0.105;
    put(new THREE.CylinderGeometry(0.052, 0.044, 0.76, 6), C.black, part, hip, K.plain, mat(x, 0.53, 0));
    put(new THREE.BoxGeometry(0.13, 0.12, 0.27), C.shoe, part, hip, K.plain, mat(x, 0.085, -0.04));
    put(new THREE.CylinderGeometry(0.068, 0.072, 0.12, 8), C.shoe, part, hip, K.plain, mat(x, 0.18, 0));
    put(new THREE.BoxGeometry(0.142, 0.04, 0.29), C.white, part, hip, K.plain, mat(x, 0.02, -0.045));
    put(new THREE.BoxGeometry(0.134, 0.075, 0.065), C.white, part, hip, K.plain, mat(x, 0.065, -0.157));
  }
  // abdomen: black, gold, black, gold, black tip; a glowing stinger beyond it
  const prof = (s) => 0.175 * Math.pow(Math.max(0, Math.sin(Math.PI * (0.22 + 0.78 * s))), 0.7);
  for (const [s0, s1, hex] of [[0, 0.24, C.black], [0.24, 0.44, C.fur], [0.44, 0.58, C.black], [0.58, 0.76, C.fur], [0.76, 1, C.black]])
    put(band(s0, s1, ABD_LEN, prof, 8), hex, P.abd, ABD, hex === C.fur ? K.fur : K.plain, mat(ABD[0], ABD[1], ABD[2], ABD_REST));
  put(new THREE.ConeGeometry(0.026, 0.16, 6).rotateX(Math.PI).translate(0, -(ABD_LEN + 0.02), 0), C.fur, P.abd, ABD, K.sting, mat(ABD[0], ABD[1], ABD[2], ABD_REST));

  for (const g of L.list) { g.translate(0, -CY, 0); g.computeVertexNormals(); }
  const geo = merge(L.list, false);
  for (const g of L.list) g.dispose();
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.9);
  return geo;
}

// Two wings x three ghost copies (phase-shifted, fainter) that read as a beat blur. Hinge-local, x = side.
function buildWings(merge) {
  const list = [];
  for (let ghost = 0; ghost < 3; ghost++) for (const s of [-1, 1]) for (const [ang, len, wid] of [[0, 0.44, 0.19], [-0.55, 0.3, 0.13]]) {
    const g = new THREE.CircleGeometry(1, 12).scale(len / 2, wid / 2, 1).translate(len / 2 - 0.02, 0, 0).rotateZ(ang).toNonIndexed();
    g.deleteAttribute('uv');
    const p = g.attributes.position, n = p.count, w = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { w[i * 4] = s; w[i * 4 + 1] = ghost; w[i * 4 + 2] = p.getX(i); w[i * 4 + 3] = p.getY(i); }
    g.setAttribute('aWing', new THREE.BufferAttribute(w, 4));
    g.scale(s, 1, 1).translate(s * HX, 0, 0);
    g.computeVertexNormals();
    list.push(g);
  }
  const geo = merge(list, false);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.8);
  return geo;
}

// A small generic yellow jacket for the swarm (not a little Buzz): black head and thorax, banded abdomen, wings.
function buildJacket(merge) {
  const L = partList();
  const put = (g, hex, w, m) => L.put(g, hex, (geo, n) => geo.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(n).fill(w), 1)), m);
  put(new THREE.IcosahedronGeometry(0.062, 1), C.black, 0, mat(0, 0.03, -0.16));
  put(new THREE.IcosahedronGeometry(0.05, 0), C.fur, 0, mat(0, 0.012, -0.196, 0, 0, 0, 0.9, 0.85, 0.6));
  put(new THREE.IcosahedronGeometry(0.075, 1), C.black, 0, mat(0, 0.035, -0.065, 0, 0, 0, 1, 0.9, 1.15));
  const prof = (s) => 0.075 * Math.pow(Math.max(0, Math.sin(Math.PI * (0.18 + 0.82 * s))), 0.7);
  for (const [s0, s1, hex] of [[0, 0.3, C.fur], [0.3, 0.48, C.black], [0.48, 0.7, C.fur], [0.7, 1, C.black]])
    put(band(s0, s1, 0.25, prof, 7), hex, 0, mat(0, 0.03, 0, -Math.PI / 2 + 0.25));
  for (const s of [-1, 1]) for (const flip of [0, Math.PI]) {
    const g = new THREE.CircleGeometry(1, 8).scale(0.1, 0.04, 1).rotateX(-Math.PI / 2 + flip).translate(0.1, 0, 0).rotateY(-s * 0.35);
    if (s < 0) g.scale(-1, 1, 1).rotateX(Math.PI).rotateX(Math.PI);
    put(g, C.wing, s, mat(s * 0.035, 0.075, -0.05));
  }
  for (const g of L.list) g.computeVertexNormals();
  return merge(L.list, false);
}

// ---------------------------------------------------------------- module
export async function init(ctx) {
  const { input, collide: col } = ctx;
  const A = ctx.avatar, LK = ctx.look, TR = ctx.terrain, au = ctx.audio;
  const P = A.pos, V = A.vel;
  const gold = LK.linV(LK.GT.buzz), navy = LK.linV(LK.GT.navy);
  const group = new THREE.Group();
  ctx.addLayer('buzz', group);
  const v4 = () => ({ value: new THREE.Vector4() });

  // ------------------------------------------------ Buzz: one body mesh (and its shadow), one wing mesh
  const RU = { uHead: v4(), uAnt: v4(), uArm: v4(), uLeg: v4(), uAbd: v4(), uFx: v4(), uGold: { value: gold }, uNavy: { value: navy } };
  const bodyV = {
    vertexPars: `attribute vec4 aRig; attribute vec3 aKind; uniform vec4 uHead; uniform vec4 uAnt; uniform vec4 uArm; uniform vec4 uLeg; uniform vec4 uAbd; varying vec3 vKind; ${ROT}`,
    vertexMain: /* glsl */ `
  int part = int(aRig.w + 0.5);
  vec3 piv = aRig.xyz;
  mat3 M = mat3(1.0);
  if (part >= 1 && part <= 3) {
    if (part > 1) {
      mat3 W = part == 2 ? rX(uAnt.x) * rZ(uAnt.y) : rX(uAnt.z) * rZ(uAnt.w);
      transformed = W * (transformed - piv) + piv; objectNormal = W * objectNormal;
      piv = vec3(0.0, ${(NECK[1] - CY).toFixed(3)}, ${NECK[2].toFixed(3)});
    }
    M = rY(uHead.y) * rX(uHead.x) * rZ(uHead.z);
  } else if (part == 4) M = rX(uArm.x) * rZ(-uArm.y);
  else if (part == 5) M = rX(uArm.z) * rZ(uArm.w);
  else if (part == 6) M = rX(uLeg.x) * rZ(-uLeg.z);
  else if (part == 7) M = rX(uLeg.y) * rZ(uLeg.w);
  else if (part == 8) M = rY(uAbd.y) * rX(uAbd.x);
  transformed = M * (transformed - piv) + piv;
  objectNormal = M * objectNormal;
  vKind = aKind;`,
    uniforms: RU,
  };
  const bodyMat = LK.litMaterial({
    ...bodyV, vertexColors: true,
    fragmentPars: `varying vec3 vKind; uniform vec4 uAbd; uniform vec4 uFx; uniform vec3 uGold; uniform vec3 uNavy; ${HEX}`,
    fragmentMain: /* glsl */ `
  float kd = vKind.x;
  if (kd > 1.5 && kd < 2.5) {                       // compound eye: hex facets, navy to black, a thin gold rim
    vec2 e = vKind.yz;
    vec4 h = hexCell(e * 3.3 + vec2(0.25, 0.1));
    float edge = smoothstep(0.37, 0.47, hexD(h.xy));
    float rn = hash2(h.zw + 40.0);
    albedo = mix(uNavy * 1.7, vec3(0.002, 0.004, 0.01), smoothstep(-0.7, 0.9, 0.3 * e.x - e.y)) * (0.6 + 0.8 * rn);
    albedo = mix(albedo, vec3(0.001), edge * 0.9);
    float glint = (1.0 - smoothstep(0.05, 0.4, length(e - vec2(-0.32, 0.42)))) * (1.0 - edge);
    emissive += vec3(0.55, 0.65, 0.8) * glint * 0.32;
    emissive += uGold * smoothstep(0.8, 0.9, length(e)) * (0.3 + 0.9 * uNight);
    emissive += uGold * (1.0 - edge) * rn * rn * rn * 0.12 * (0.25 + uNight);
    shadeK = 1.15;
  } else if (kd > 2.5 && kd < 3.5) emissive += uGold * (0.9 + 0.8 * uNight + uFx.z);
  else if (kd > 3.5 && kd < 4.5) emissive += uGold * (0.4 + 0.6 * uNight + 2.5 * uAbd.z);
  else if (kd > 4.5) emissive += uGold * (0.06 + 0.3 * uNight);
  emissive += albedo * 0.12 * uNight + uGold * uFx.x;`,
  });
  const WU = { uWing: v4(), uWing2: { value: new THREE.Vector4(1, WTILT, 0, 0) }, uGold: { value: gold } };
  const wingMat = LK.litMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: WU,
    vertexPars: `attribute vec4 aWing; uniform vec4 uWing; uniform vec4 uWing2; varying vec3 vWing; ${ROT}`,
    vertexMain: /* glsl */ `
  float sd = aWing.x;
  float th = uWing.x + uWing.y * sin(uWing.z - aWing.y * 0.8);
  vec3 hg = vec3(sd * ${HX.toFixed(3)}, 0.0, 0.0);
  mat3 M = rX(uWing2.y) * rZ(sd * th);
  transformed = M * (transformed - hg) + hg; objectNormal = M * objectNormal;
  vWing = vec3(aWing.zw, aWing.y);`,
    fragmentPars: `varying vec3 vWing; uniform vec4 uWing; uniform vec4 uWing2; uniform vec3 uGold; ${HEX}`,
    fragmentMain: /* glsl */ `
  float w = vWing.z < 0.5 ? 1.0 : (vWing.z < 1.5 ? 0.5 : 0.26) * uWing2.x;
  float vein = smoothstep(0.36, 0.47, hexD(hexCell(vWing.xy * 15.0).xy));
  albedo = vec3(0.9, 0.91, 0.94) * (1.0 - 0.3 * vein);
  alpha = uWing.w * w * (0.62 + 0.38 * vein);
  emissive += uGold * vein * 0.2 * uNight * w;
  if (alpha < 0.02) discard;`,
  });
  const rig = new THREE.Group();
  rig.rotation.order = 'YXZ';
  rig.visible = false;
  const body = new THREE.Mesh(buildBody(ctx.utils.mergeGeometries), bodyMat);
  const wings = new THREE.Mesh(buildWings(ctx.utils.mergeGeometries), wingMat);
  wings.renderOrder = 1;
  rig.add(body, wings);
  group.add(rig);
  const bodyDepth = LK.depthMaterial(bodyV);
  ctx.castShadow(body, bodyDepth);

  // ------------------------------------------------ transform FX: hex flakes (one instanced call) and a flash
  const hexGeo = new THREE.CylinderGeometry(1, 1, 0.22, 6, 1).toNonIndexed();
  hexGeo.deleteAttribute('uv');
  hexGeo.computeVertexNormals();
  {
    const n = hexGeo.attributes.normal, c = new Float32Array(n.count * 3);
    for (let i = 0; i < n.count; i++) c.fill(Math.abs(n.getY(i)) > 0.5 ? 1 : 0.45, i * 3, i * 3 + 3);
    hexGeo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  const glowArr = new Float32Array(N_FX), glowAttr = new THREE.InstancedBufferAttribute(glowArr, 1);
  glowAttr.setUsage(THREE.DynamicDrawUsage);
  hexGeo.setAttribute('aGlow', glowAttr);
  const fx = new THREE.InstancedMesh(hexGeo, LK.litMaterial({
    vertexColors: true, uniforms: { uNavy: { value: navy } },
    vertexPars: 'attribute float aGlow; varying float vGlow; varying vec2 vLoc;',
    vertexMain: 'vGlow = aGlow; vLoc = position.xz;',
    fragmentPars: 'varying float vGlow; varying vec2 vLoc; uniform vec3 uNavy;',
    fragmentMain: /* glsl */ `
  float rim = smoothstep(0.74, 0.86, max(abs(vLoc.x), dot(abs(vLoc), vec2(0.5, 0.8660254))) / 0.8660254);
  albedo = mix(vColor, uNavy * 0.6, rim);
  emissive += vColor * vGlow * (1.0 - 0.7 * rim);`,
  }), N_FX);
  fx.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fx.frustumCulled = false;
  const PAL = [LK.lin('#EAAA00'), LK.lin('#FFE7A3'), LK.lin('#D2C29A')];
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < N_FX; i++) { fx.setMatrixAt(i, ZERO); fx.setColorAt(i, PAL[i < N_PART ? 1 : 0]); }
  fx.visible = false;
  group.add(fx);
  const flashU = { uA: { value: 0 }, uGold: { value: gold } };
  const flash = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), LK.unlitMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: flashU,
    fragmentPars: 'uniform float uA; uniform vec3 uGold;',
    fragmentMain: 'float f = 1.0 - abs(dot(n, normalize(uCamPos - vWorld))); albedo = uGold * 0.5; alpha = uA * (0.1 + 0.55 * f * f); emissive = mix(uGold, vec3(1.0, 0.94, 0.78), 0.45) * alpha * 1.5;',
  }));
  flash.visible = false;
  flash.frustumCulled = false;
  group.add(flash);

  // shell cells: a Fibonacci ellipsoid of hexes around the changing body; per-change random fly-in
  const SH = { tx: new Float32Array(N_SHELL * 3), nrm: new Float32Array(N_SHELL * 3), st: new Float32Array(N_SHELL * 3), delay: new Float32Array(N_SHELL), q: [], axis: [], spd: new Float32Array(N_SHELL) };
  for (let i = 0; i < N_SHELL; i++) {
    const y = 1 - (2 * (i + 0.5)) / N_SHELL, r = Math.sqrt(1 - y * y), th = i * 2.399963;
    const x = Math.cos(th) * r, z = Math.sin(th) * r;
    SH.tx.set([x * 1.05, y * 1.25, z * 1.05], i * 3);
    _v.set(x / 1.05, y / 1.25, z / 1.05).normalize();
    SH.nrm.set([_v.x, _v.y, _v.z], i * 3);
    SH.q.push(new THREE.Quaternion().setFromUnitVectors(UP, _v).multiply(_q.setFromAxisAngle(UP, th)));
    SH.axis.push(new THREE.Vector3(rnd() - 0.5, 0, rnd() - 0.5).normalize());
  }
  const RING = { t: 9, x: 0, y: 0, z: 0, q: [] };
  for (let k = 0; k < N_RING; k++) { const a = (k / N_RING) * TAU; RING.q.push(new THREE.Quaternion().setFromUnitVectors(UP, _v.set(Math.cos(a), 0, Math.sin(a)))); }
  const PS = { x: new Float32Array(N_PART * 6), life: new Float32Array(N_PART), max: new Float32Array(N_PART), size: new Float32Array(N_PART), glow: new Float32Array(N_PART), grav: new Float32Array(N_PART), axis: [], next: 0 };
  for (let i = 0; i < N_PART; i++) PS.axis.push(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize());
  let flashT = 9, colorDirty = false;
  function emitP(x, y, z, vx, vy, vz, life, size, pal, glow, grav) {
    const i = PS.next, o = i * 6;
    PS.next = (i + 1) % N_PART;
    PS.x[o] = x; PS.x[o + 1] = y; PS.x[o + 2] = z; PS.x[o + 3] = vx; PS.x[o + 4] = vy; PS.x[o + 5] = vz;
    PS.life[i] = PS.max[i] = life; PS.size[i] = size; PS.glow[i] = glow; PS.grav[i] = grav;
    fx.setColorAt(i, PAL[pal]); colorDirty = true;
  }
  function burstFx(x, y, z) {
    flashT = 0; flash.position.set(x, y, z);
    RING.t = 0; RING.x = x; RING.y = y - 0.7; RING.z = z;
    for (let i = 0; i < 40; i++) {
      const u = rnd() * 2 - 1, a = rnd() * TAU, r = Math.sqrt(1 - u * u), sp = 6 + rnd() * 7;
      emitP(x, y, z, Math.cos(a) * r * sp, (Math.abs(u) * 0.8 + 0.2) * sp, Math.sin(a) * r * sp, 0.45 + rnd() * 0.35, 0.05 + rnd() * 0.06, rnd() < 0.7 ? 1 : 0, 2.2, 1);
    }
    RU.uFx.value.x = 0.7;
    sfx.burst();
  }
  function fxTick(dt) {
    let count = 0;
    // particles
    for (let i = 0; i < N_PART; i++) {
      if (PS.life[i] <= 0) { if (PS.size[i] > 0) { PS.size[i] = 0; fx.setMatrixAt(i, ZERO); glowArr[i] = 0; } continue; }
      const o = i * 6, k = Math.exp(-1.6 * dt);
      PS.life[i] -= dt;
      PS.x[o + 4] -= 9.8 * PS.grav[i] * dt;
      PS.x[o + 3] *= k; PS.x[o + 4] *= k; PS.x[o + 5] *= k;
      PS.x[o] += PS.x[o + 3] * dt; PS.x[o + 1] += PS.x[o + 4] * dt; PS.x[o + 2] += PS.x[o + 5] * dt;
      const f = clamp(PS.life[i] / PS.max[i], 0, 1), sc = PS.size[i] * Math.min(1, f / 0.35);
      _q.setFromAxisAngle(PS.axis[i], (PS.max[i] - PS.life[i]) * 9);
      fx.setMatrixAt(i, _m.compose(_p.set(PS.x[o], PS.x[o + 1], PS.x[o + 2]), _q, _s.set(sc, sc, sc)));
      glowArr[i] = PS.glow[i] * f;
      count = i + 1;
    }
    // shock ring of hexes
    if (RING.t < 0.55) {
      RING.t += dt;
      const tau = RING.t, f = Math.max(0, 1 - tau / 0.55), r = 0.5 + 8.5 * tau - 5 * tau * tau, sc = 0.16 * f;
      for (let k = 0; k < N_RING; k++) {
        const a = (k / N_RING) * TAU;
        fx.setMatrixAt(N_PART + k, _m.compose(_p.set(RING.x + Math.cos(a) * r, RING.y, RING.z + Math.sin(a) * r), RING.q[k], _s.set(sc, sc, sc)));
        glowArr[N_PART + k] = 2 * f;
      }
      count = N_PART + N_RING;
    }
    // the shell
    if (xf.on) {
      const t = xf.t;
      for (let i = 0; i < N_SHELL; i++) {
        const j = N_PART + N_RING + i, o = i * 3;
        let x, y, z, sc, glow, ang;
        if (t < XF.BURST) {
          const u = clamp((t - SH.delay[i]) / 0.18, 0, 1), k = backOut(u);
          x = mix(SH.st[o], SH.tx[o], k); y = mix(SH.st[o + 1], SH.tx[o + 1], k); z = mix(SH.st[o + 2], SH.tx[o + 2], k);
          sc = 0.235 * smooth(0, 0.4, u) * (1 - 0.07 * smooth(XF.CLOSE, XF.BURST, t));
          glow = 0.12 + 1.5 * smooth(XF.CLOSE - 0.1, XF.BURST, t);
          ang = (1 - k) * 2.8;
        } else {
          const tau = t - XF.BURST, d = ((1 - Math.exp(-3.5 * tau)) / 3.5) * SH.spd[i];
          x = SH.tx[o] + SH.nrm[o] * d; y = SH.tx[o + 1] + SH.nrm[o + 1] * d + 1.5 * tau - 4 * tau * tau; z = SH.tx[o + 2] + SH.nrm[o + 2] * d;
          sc = 0.235 * (1 - smooth(0.02, XF.T - XF.BURST, tau));
          glow = 1.8 * Math.exp(-5 * tau);
          ang = tau * 9;
        }
        _q.copy(SH.q[i]).multiply(_q2.setFromAxisAngle(SH.axis[i], ang));
        fx.setMatrixAt(j, _m.compose(_p.set(xf.cx + x, xf.cy + y, xf.cz + z), _q, _s.set(sc, sc, sc)));
        glowArr[j] = glow;
      }
      count = N_FX;
    }
    fx.visible = count > 0;
    if (count) {
      fx.count = count;
      fx.instanceMatrix.needsUpdate = true;
      glowAttr.needsUpdate = true;
      if (colorDirty) { fx.instanceColor.needsUpdate = true; colorDirty = false; }
    }
    // flash
    if (flashT < 0.26) {
      flashT += dt;
      const u = Math.min(1, flashT / 0.26), s = 0.5 + 1.9 * (1 - (1 - u) * (1 - u));
      flash.scale.set(s, s, s);
      flashU.uA.value = 1 - u;
      flash.visible = u < 1;
    } else flash.visible = false;
  }

  // ------------------------------------------------ contrails: two wing-tip ribbons and the dash streak
  const TS = { x: new Float32Array(3 * TN), y: new Float32Array(3 * TN), z: new Float32Array(3 * TN), t: new Float32Array(3 * TN), a: new Float32Array(3 * TN), head: [0, 0, 0], n: [0, 0, 0], last: [-9, -9, -9] };
  const tPos = new Float32Array(3 * TN * 2 * 3), tAt = new Float32Array(3 * TN * 2 * 2);
  const tGeo = new THREE.BufferGeometry();
  tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3).setUsage(THREE.DynamicDrawUsage));
  tGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(tPos.length), 3));
  tGeo.setAttribute('aT', new THREE.BufferAttribute(tAt, 2).setUsage(THREE.DynamicDrawUsage));
  {
    const idx = new Uint16Array(3 * (TN - 1) * 6);
    let o = 0;
    for (let r = 0; r < 3; r++) for (let k = 0; k < TN - 1; k++) { const a = (r * TN + k) * 2; idx.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], o); o += 6; }
    tGeo.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  const trail = new THREE.Mesh(tGeo, LK.unlitMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uGold: { value: gold } },
    vertexPars: 'attribute vec2 aT; varying vec2 vT;', vertexMain: 'vT = aT;',
    fragmentPars: 'varying vec2 vT; uniform vec3 uGold;',
    fragmentMain: 'vec3 c = mix(uGold, vec3(1.0, 0.88, 0.6), vT.y); albedo = c; alpha = vT.x * smoothstep(1.5, 7.0, distance(vWorld, uCamPos)); emissive = c * (0.3 + 0.8 * vT.y + 0.6 * uNight) * alpha;',
  }));
  trail.frustumCulled = false;
  trail.visible = false;
  group.add(trail);
  const tip = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], tipOn = [false, false, false], tipA = [0, 0, 0];
  const bx = new Float32Array(TN + 1), by = new Float32Array(TN + 1), bz = new Float32Array(TN + 1), bAge = new Float32Array(TN + 1), bA = new Float32Array(TN + 1);
  function trailTick() {
    const now = ctx.time, cam = ctx.camera.position;
    let any = false;
    for (let r = 0; r < 3; r++) {
      const life = r === 2 ? STREAK_LIFE : TRAIL_LIFE, base = r * TN;
      if (tipOn[r] && now - TS.last[r] >= (r === 2 ? 0.012 : 0.022)) {
        const h = (TS.head[r] + 1) % TN, i = base + h;
        TS.head[r] = h; TS.x[i] = tip[r].x; TS.y[i] = tip[r].y; TS.z[i] = tip[r].z; TS.t[i] = now; TS.a[i] = tipA[r];
        TS.n[r] = Math.min(TN, TS.n[r] + 1); TS.last[r] = now;
      }
      // gather: the live tip, then stored samples newest first, until they are too old
      let k = 0;
      if (tipOn[r]) { bx[0] = tip[r].x; by[0] = tip[r].y; bz[0] = tip[r].z; bAge[0] = 0; bA[0] = tipA[r]; k = 1; }
      let j = 0;
      for (; j < TS.n[r]; j++) {
        const i = base + ((TS.head[r] - j + TN) % TN), age = now - TS.t[i];
        if (age >= life) break;
        if (k < TN) { bx[k] = TS.x[i]; by[k] = TS.y[i]; bz[k] = TS.z[i]; bAge[k] = age; bA[k] = TS.a[i]; k++; }
      }
      TS.n[r] = j;
      if (k < 2) { k = 0; if (!tipOn[r]) TS.n[r] = 0; }
      any = any || k > 0;
      for (let q = 0; q < TN; q++) {
        const v = (base + q) * 2, o = v * 3;
        if (q >= k) {                                   // collapse unused points onto the last one
          const src = k ? (base + k - 1) * 6 : o;
          for (let c = 0; c < 6; c++) tPos[o + c] = tPos[src + (c % 3)];
          tAt[v * 2] = tAt[v * 2 + 2] = 0;
          continue;
        }
        const a = Math.max(0, q - 1), b = Math.min(k - 1, q + 1);
        const txv = bx[a] - bx[b], tyv = by[a] - by[b], tzv = bz[a] - bz[b];
        const cx = cam.x - bx[q], cy = cam.y - by[q], cz = cam.z - bz[q];
        let sx = tyv * cz - tzv * cy, sy = tzv * cx - txv * cz, sz = txv * cy - tyv * cx;
        const sl = Math.hypot(sx, sy, sz) || 1;
        const u = bAge[q] / life;
        let hw, al;
        if (r < 2) { hw = 0.025 + 0.13 * u; al = 0.4 * bA[q] * Math.pow(1 - u, 1.5) * Math.min(1, 0.2 + bAge[q] * 8); }
        else { hw = 0.03 + 0.12 * (1 - u); al = 0.75 * bA[q] * (1 - u) * (1 - u); }
        sx *= hw / sl; sy *= hw / sl; sz *= hw / sl;
        tPos[o] = bx[q] + sx; tPos[o + 1] = by[q] + sy; tPos[o + 2] = bz[q] + sz;
        tPos[o + 3] = bx[q] - sx; tPos[o + 4] = by[q] - sy; tPos[o + 5] = bz[q] - sz;
        tAt[v * 2] = tAt[v * 2 + 2] = al; tAt[v * 2 + 1] = tAt[v * 2 + 3] = r === 2 ? 0.55 : 0;
      }
    }
    trail.visible = any;
    if (any) { tGeo.attributes.position.needsUpdate = true; tGeo.attributes.aT.needsUpdate = true; }
  }

  // ------------------------------------------------ the swarm: 24 small jackets, boids, one instanced call
  const swarmMesh = new THREE.InstancedMesh(buildJacket(ctx.utils.mergeGeometries), LK.litMaterial({
    vertexColors: true,
    vertexPars: `attribute float aW; ${ROT}`,
    vertexMain: /* glsl */ `if (aW != 0.0) {
    vec3 h = vec3(aW * 0.035, 0.075, -0.05);
    mat3 M = rZ(aW * (0.45 + 0.6 * sin(uTime * 63.0 + float(gl_InstanceID) * 2.37)));
    transformed = M * (transformed - h) + h; objectNormal = M * objectNormal;
  }`,
    fragmentMain: 'emissive += albedo * 0.14 * uNight;',
  }), N_SWARM);
  swarmMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  swarmMesh.frustumCulled = false;
  for (let i = 0; i < N_SWARM; i++) swarmMesh.setMatrixAt(i, ZERO);
  swarmMesh.visible = false;
  group.add(swarmMesh);
  const SW = { on: false, p: new Float32Array(N_SWARM * 3), v: new Float32Array(N_SWARM * 3), s: new Float32Array(N_SWARM), yaw: new Float32Array(N_SWARM), roll: new Float32Array(N_SWARM),
    r: new Float32Array(N_SWARM), h: new Float32Array(N_SWARM), w: new Float32Array(N_SWARM), size: new Float32Array(N_SWARM), k: 0, cx: 0, cy: 0, cz: 0 };
  for (let i = 0; i < N_SWARM; i++) {
    SW.r[i] = 1.5 + 2.2 * ((i * 0.618034) % 1); SW.h[i] = -0.7 + 1.9 * ((i * 0.381966) % 1);
    SW.w[i] = (0.5 + 0.7 * ((i * 0.7548) % 1)) * (i % 2 ? 1 : -1); SW.size[i] = 0.72 + 0.26 * ((i * 0.5698) % 1);
  }
  function swarmSet(on) {
    if (on === SW.on) return;
    SW.on = on;
    if (on) {
      for (let i = 0; i < N_SWARM; i++) {
        const o = i * 3, a = rnd() * TAU, e = rnd() * 2 - 1, r = Math.sqrt(1 - e * e), sp = 4 + rnd() * 4;
        SW.p[o] = SW.cx + Math.cos(a) * 0.2; SW.p[o + 1] = SW.cy + e * 0.2; SW.p[o + 2] = SW.cz + Math.sin(a) * 0.2;
        SW.v[o] = Math.cos(a) * r * sp + V.x; SW.v[o + 1] = e * sp + V.y; SW.v[o + 2] = Math.sin(a) * r * sp + V.z;
        SW.s[i] = 0; SW.yaw[i] = Math.atan2(SW.v[o], -SW.v[o + 2]);
      }
      swarmMesh.visible = true;
    }
    sfx.swarm(on);
    ctx.emit('buzz:swarm', { on });
  }
  function swarmTick(dt) {
    if (!swarmMesh.visible) return;
    const t = ctx.time, active = rig.visible;
    const bvx = active ? V.x : 0, bvy = active ? V.y : 0, bvz = active ? V.z : 0, vmax = Math.hypot(bvx, bvy, bvz) + 14;
    let alive = 0;
    for (let i = 0; i < N_SWARM; i++) {
      const o = i * 3;
      let x = SW.p[o], y = SW.p[o + 1], z = SW.p[o + 2], vx = SW.v[o], vy = SW.v[o + 1], vz = SW.v[o + 2];
      let tx = SW.cx, ty = SW.cy, tz = SW.cz;
      if (SW.on) {
        const ang = i * 2.399963 + t * SW.w[i], rad = SW.r[i] * (1 + 0.15 * Math.sin(t * 0.9 + i));
        tx += Math.cos(ang) * rad - bvx * 0.16; ty += SW.h[i] + 0.25 * Math.sin(t * 1.4 + i * 1.7) - bvy * 0.08; tz += Math.sin(ang) * rad - bvz * 0.16;
      }
      const ks = SW.on ? 7 : 16;
      let ax = ks * (tx - x) + 3.5 * (bvx - vx), ay = ks * (ty - y) + 3.5 * (bvy - vy), az = ks * (tz - z) + 3.5 * (bvz - vz);
      for (let j = 0; j < N_SWARM; j++) {                 // separation
        if (j === i) continue;
        const dx = x - SW.p[j * 3], dy = y - SW.p[j * 3 + 1], dz = z - SW.p[j * 3 + 2], d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < 0.49 && d2 > 1e-6) { const d = Math.sqrt(d2), f = ((0.7 - d) / d) * 30; ax += dx * f; ay += dy * f; az += dz * f; }
      }
      if (SW.on) { ax += 2.5 * Math.sin(t * 1.7 + i * 3.1); ay += 1.5 * Math.sin(t * 2.3 + i * 1.3); az += 2.5 * Math.cos(t * 1.9 + i * 2.1); }
      vx += ax * dt; vy += ay * dt; vz += az * dt;
      const sp = Math.hypot(vx, vy, vz);
      if (sp > vmax) { const f = vmax / sp; vx *= f; vy *= f; vz *= f; }
      x += vx * dt; y += vy * dt; z += vz * dt;
      const gh = ctx.heightAt(x, z) + 0.3;
      if (y < gh) { y = gh; if (vy < 0) vy = 0; }
      if (SW.on) SW.s[i] = Math.min(1, SW.s[i] + dt * 3);
      else if ((x - SW.cx) ** 2 + (y - SW.cy) ** 2 + (z - SW.cz) ** 2 < 0.8) SW.s[i] = Math.max(0, SW.s[i] - dt * 5);
      else SW.s[i] = Math.max(0, SW.s[i] - dt * 0.6);
      if (SW.s[i] > 0) alive++;
      const hs = Math.hypot(vx, vz);
      if (hs > 0.4) {
        const ny = Math.atan2(vx, -vz), turn = wrap(ny - SW.yaw[i]);
        SW.yaw[i] = ny;
        SW.roll[i] += (clamp((-turn / Math.max(dt, 1e-3)) * 0.08, -0.8, 0.8) - SW.roll[i]) * damp(6, dt);
      }
      SW.p[o] = x; SW.p[o + 1] = y; SW.p[o + 2] = z; SW.v[o] = vx; SW.v[o + 1] = vy; SW.v[o + 2] = vz;
      const sc = SW.s[i] * SW.size[i];
      _q.setFromEuler(_e.set(clamp(Math.atan2(vy, hs + 0.5), -0.8, 0.8), -SW.yaw[i], SW.roll[i], 'YXZ'));
      swarmMesh.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q, _s.set(sc, sc, sc)));
    }
    // a few jackets a frame are kept out of walls and on top of roofs
    for (let n = 0; n < 6; n++) {
      const i = SW.k = (SW.k + 1) % N_SWARM, o = i * 3;
      _t.set(SW.p[o], SW.p[o + 1] - 0.15, SW.p[o + 2]);
      if (col.resolve(_t, 0.25, 0.3)) { SW.p[o] = _t.x; SW.p[o + 2] = _t.z; }
      const g = col.groundAt(SW.p[o], SW.p[o + 2], SW.p[o + 1] + 0.3, 0) + 0.25;
      if (SW.p[o + 1] < g) SW.p[o + 1] = g;
    }
    swarmMesh.instanceMatrix.needsUpdate = true;
    if (!SW.on && alive === 0) swarmMesh.visible = false;
  }

  // ------------------------------------------------ carrying (traditions: steal the T)
  const hook = new THREE.Group();
  hook.name = 'buzz:hook';
  group.add(hook);
  const CB = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, len: 1, len0: 1.0, hang: 1, yaw: 0 };   // len0: the load hangs below the feet, in view
  const box = new THREE.Box3();
  let carried = null;
  function carry(obj) {
    if (!obj || !obj.isObject3D || A.mode !== 'buzz') return false;
    if (carried === obj) return true;
    if (carried) return false;                                  // one load at a time: its owner drops it first
    obj.updateWorldMatrix(true, true);
    box.setFromObject(obj);
    if (box.isEmpty()) box.setFromCenterAndSize(obj.getWorldPosition(_v), _s.set(0.5, 0.5, 0.5));
    CB.hang = Math.max(0.2, box.max.y - box.min.y);
    CB.x = (box.min.x + box.max.x) / 2; CB.y = box.max.y; CB.z = (box.min.z + box.max.z) / 2;
    CB.vx = CB.vy = CB.vz = 0; CB.yaw = A.yaw;
    CB.len = Math.max(CB.len0, Math.hypot(CB.x - P.x, CB.y - (P.y + CY - 0.35), CB.z - P.z));
    hook.position.set(CB.x, CB.y, CB.z);
    hook.quaternion.setFromAxisAngle(UP, -CB.yaw);
    hook.updateMatrixWorld(true);
    hook.attach(obj);
    carried = obj;
    ctx.emit('buzz:carry', { object: obj });
    return true;
  }
  function drop(auto = false) {
    if (!carried) return null;
    const o = carried;
    carried = null;
    o.updateWorldMatrix(true, false);
    o.removeFromParent();
    o.matrixWorld.decompose(o.position, o.quaternion, o.scale);
    o.matrix.copy(o.matrixWorld);
    ctx.emit('buzz:drop', { object: o, auto });
    return o;
  }
  // Changing back while carrying: set the load down on the ground below and tell whoever owns it.
  function autoDrop() {
    const o = drop(true);
    if (!o || o.parent) return;
    ctx.scene.add(o);
    o.updateMatrixWorld(true);
    box.setFromObject(o);
    const g = col.groundAt((box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2, box.min.y + 0.5, 0);
    o.position.y += g - box.min.y;
    o.updateMatrix();
    o.updateMatrixWorld(true);
  }
  function carryTick(dt) {
    if (!carried || dt <= 0) return;
    // a damped pendulum on a rigid rod: swings when Buzz stops, trails behind with air drag at speed
    const ax = P.x, ay = P.y + CY - 0.35 + F.bob, az = P.z, k = Math.exp(-2.2 * dt), air = Math.exp(-0.4 * dt);
    CB.vx = (V.x + (CB.vx - V.x) * k) * air; CB.vy = (V.y + (CB.vy - V.y) * k) * air - 9.8 * dt; CB.vz = (V.z + (CB.vz - V.z) * k) * air;
    CB.x += CB.vx * dt; CB.y += CB.vy * dt; CB.z += CB.vz * dt;
    CB.len = Math.max(CB.len0, CB.len - 6 * dt);                  // reel the load in
    let dx = CB.x - ax, dy = CB.y - ay, dz = CB.z - az, d = Math.hypot(dx, dy, dz);
    if (d < 1e-4) { dx = 0; dy = -1; dz = 0; d = 1; }
    {
      let nx = dx / d, ny = dy / d, nz = dz / d;
      if (ny > -0.25) {                       // it dangles: swing it down (4 rad/s at most) when it is level or above
        let h = Math.hypot(nx, nz);
        if (h < 1e-4) { nx = -Math.sin(A.yaw) * 1e-3; nz = Math.cos(A.yaw) * 1e-3; h = 1e-3; }
        const tx = (nx / h) * 0.968, tz = (nz / h) * 0.968, ty = -0.25;
        const th = Math.acos(clamp(nx * tx + ny * ty + nz * tz, -1, 1)), f = Math.min(1, (4 * dt) / Math.max(th, 1e-4));
        nx += (tx - nx) * f; ny += (ty - ny) * f; nz += (tz - nz) * f;
        const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
        if (CB.vy > V.y) CB.vy = V.y;
      }
      const vr = (CB.vx - V.x) * nx + (CB.vy - V.y) * ny + (CB.vz - V.z) * nz;
      dx = nx * CB.len; dy = ny * CB.len; dz = nz * CB.len; d = CB.len;
      CB.x = ax + dx; CB.y = ay + dy; CB.z = az + dz;
      CB.vx -= nx * vr; CB.vy -= ny * vr; CB.vz -= nz * vr;
    }
    const g = col.groundAt(CB.x, CB.z, CB.y, 0) + CB.hang;
    if (CB.y < g) { CB.y = g; if (CB.vy < 0) CB.vy = 0; }
    CB.yaw += wrap(A.yaw - CB.yaw) * damp(3, dt);
    hook.position.set(CB.x, CB.y, CB.z);
    if (d > 1e-4) _q.setFromUnitVectors(DOWN, _v.set(dx / d, dy / d, dz / d)); else _q.identity();
    hook.quaternion.copy(_q).multiply(_q2.setFromAxisAngle(UP, -CB.yaw));
  }

  // ------------------------------------------------ sound (synthesised): wing buzz loop and one-shots
  const sfx = {
    in() { au.noise({ dur: 0.5, gain: 0.07, filter: 'bandpass', f: 260, f1: 2600, q: 1.1, attack: 0.3 }); au.tone({ type: 'sine', f: 180, f1: 720, dur: 0.42, gain: 0.035, attack: 0.3 }); },
    out() { au.noise({ dur: 0.5, gain: 0.07, filter: 'bandpass', f: 2600, f1: 300, q: 1.1, attack: 0.3 }); au.tone({ type: 'sine', f: 720, f1: 200, dur: 0.42, gain: 0.03, attack: 0.3 }); },
    burst() {
      au.tone({ type: 'sine', f: 110, f1: 45, dur: 0.32, gain: 0.09, attack: 0.005 });
      au.noise({ dur: 0.4, gain: 0.05, filter: 'highpass', f: 2200, q: 0.7, attack: 0.005 });
      au.tone({ type: 'triangle', f: 1320, f1: 1980, dur: 0.3, gain: 0.03, attack: 0.01 });
      au.tone({ type: 'triangle', f: 1760, f1: 2640, dur: 0.34, gain: 0.02, attack: 0.02, at: 0.04 });
    },
    dash() { au.noise({ dur: 0.34, gain: 0.08, filter: 'bandpass', f: 500, f1: 3800, q: 2.2, attack: 0.01 }); au.tone({ type: 'sawtooth', f: 260, f1: 1100, dur: 0.2, gain: 0.025, attack: 0.005 }); },
    denied() { au.tone({ type: 'square', f: 196, dur: 0.06, gain: 0.015 }); },
    land() { au.tone({ type: 'sine', f: 150, f1: 70, dur: 0.12, gain: 0.045, attack: 0.004 }); au.noise({ dur: 0.09, gain: 0.025, filter: 'lowpass', f: 900, q: 0.7, attack: 0.003 }); },
    takeoff() { au.noise({ dur: 0.25, gain: 0.04, filter: 'bandpass', f: 400, f1: 1400, q: 1.5, attack: 0.02 }); },
    bump(k) { au.tone({ type: 'sine', f: 85, f1: 40, dur: 0.22, gain: 0.05 + 0.05 * k, attack: 0.003 }); au.noise({ dur: 0.12, gain: 0.04 * k, filter: 'lowpass', f: 500, q: 0.8 }); },
    swarm(on) { for (let i = 0; i < 4; i++) au.tone({ type: 'sawtooth', f: on ? 380 + i * 70 : 700 - i * 60, f1: on ? 900 + i * 90 : 300 - i * 30, dur: 0.22, gain: 0.012, attack: 0.02, at: i * 0.05 }); },
    step() { au.noise({ dur: 0.05, gain: 0.012, filter: 'lowpass', f: 700 + rnd() * 400, q: 0.7, attack: 0.004 }); },
  };
  let loop = null;
  function audioOn() {
    const ac = au.ac;
    if (!ac || loop) return;
    const out = ac.createGain(), filt = ac.createBiquadFilter(), am = ac.createGain(), g2 = ac.createGain(), lg = ac.createGain();
    const o1 = ac.createOscillator(), o2 = ac.createOscillator(), lfo = ac.createOscillator();
    out.gain.value = 0; out.connect(au.out);
    filt.type = 'lowpass'; filt.frequency.value = 900; filt.Q.value = 4; filt.connect(out);
    am.gain.value = 0.6; am.connect(filt);
    o1.type = 'sawtooth'; o1.frequency.value = 150; o1.connect(am);
    o2.type = 'square'; o2.frequency.value = 151.3; g2.gain.value = 0.35; o2.connect(g2).connect(am);
    lfo.frequency.value = 28; lg.gain.value = 0.4; lfo.connect(lg).connect(am.gain);
    // the swarm: a thin, higher chorus
    const sw = ac.createGain(), sf = ac.createBiquadFilter(), o3 = ac.createOscillator(), o4 = ac.createOscillator();
    sw.gain.value = 0; sw.connect(au.out);
    sf.type = 'bandpass'; sf.frequency.value = 1400; sf.Q.value = 1.5; sf.connect(sw);
    o3.type = o4.type = 'sawtooth'; o3.frequency.value = 420; o4.frequency.value = 433; o3.connect(sf); o4.connect(sf);
    for (const o of [o1, o2, lfo, o3, o4]) o.start();
    loop = { out, filt, o1, o2, lfo, sw, o3, o4 };
  }
  function audioOff() {
    if (!loop) return;
    const t = au.ac.currentTime;
    loop.out.gain.setTargetAtTime(0, t, 0.05); loop.sw.gain.setTargetAtTime(0, t, 0.05);
    for (const o of [loop.o1, loop.o2, loop.lfo, loop.o3, loop.o4]) o.stop(t + 0.4);
    loop = null;
  }
  function audioTick() {
    if (!loop) { if (A.mode === 'buzz' && au.ac) audioOn(); if (!loop) return; }
    if (ctx.frame % 4) return;                                   // 15 Hz is plenty for a drone
    const t = au.ac.currentTime, sp = V.length(), play = ctx.state === 'play';
    const f = 120 + sp * 4.2 + F.dashW * 60;
    loop.o1.frequency.setTargetAtTime(f, t, 0.08); loop.o2.frequency.setTargetAtTime(f * 1.009, t, 0.08);
    loop.lfo.frequency.setTargetAtTime(22 + sp * 0.6, t, 0.1);
    loop.filt.frequency.setTargetAtTime(600 + sp * 55, t, 0.1);
    const fly = rig.visible && (F.state === 'fly' || xf.on);
    loop.out.gain.setTargetAtTime(!play ? 0 : fly ? 0.028 + 0.03 * Math.min(1, sp / 30) : F.flutT > 0 ? 0.012 : 0, t, 0.07);
    loop.sw.gain.setTargetAtTime(play && SW.on ? 0.006 : 0, t, 0.2);
    loop.o3.frequency.setTargetAtTime(380 + sp * 6, t, 0.1); loop.o4.frequency.setTargetAtTime(397 + sp * 6, t, 0.1);
  }

  // ------------------------------------------------ state
  const F = { state: 'off', gy: 0, yawRate: 0, spd: 0, sE: 0, pitch: 0, roll: 0, flip: 0, bob: 0, flyW: 0, dashW: 0, walkPh: 0, walkSpd: 0,
    dashT: 0, dashCd: 0, wave: 0, wallT: 0, dx: 0, dy: 0, dz: 0, landT: 9, landing: false, autoLand: false, cp0: 0, cpBack: false, flutT: 0, flutNext: 3, wingPh: 0, pulse: 0, bumpCd: 0,
    perchHint: false, landHints: 0, ms: 0 };
  const xf = { on: false, dir: 0, t: 0, swapped: false, cx: 0, cy: 0, cz: 0, gy: 0 };
  const SPAWN = { x: P.x, z: P.z, yaw: A.yaw };
  const touch = () => ctx.isTouch || input.state.touch;

  // touch buttons: a rebuilt button under a finger never sees its pointerup, so wait until nothing is held
  let pendingBtns = null;
  function flushButtons() {
    if (!pendingBtns) return;
    for (const a of HELD) if (input.held(a)) return;
    ctx.emit('ui:buttons', { owner: 'buzz', buttons: pendingBtns });
    pendingBtns = null;
  }
  ctx.on('modeChange', ({ to }) => {
    pendingBtns = to === 'buzz' ? BUZZ_BTNS : [];
    if (to === 'buzz' && xf.on && xf.dir > 0 && A.object) A.object.visible = true;   // player.js just hid the walker: the shell closes on it first
  });
  // Customize from pause: the editor shows the walker it edits, not Buzz (the swarm, trail and load hide with him)
  let edHide = false;
  ctx.on('state', ({ from, to }) => {
    if (to === 'editor' && A.mode === 'buzz') { edHide = true; group.visible = false; if (A.object) A.object.visible = true; }
    else if (from === 'editor' && edHide) { edHide = false; group.visible = true; if (A.object) A.object.visible = A.mode === 'walk' || (xf.on && xf.dir > 0 && !xf.swapped); }
  });

  // ------------------------------------------------ transformation
  function xfStart(dir) {
    xf.on = true; xf.dir = dir; xf.t = 0; xf.swapped = false;
    xf.cx = P.x; xf.cz = P.z; xf.gy = dir > 0 ? P.y : F.gy; xf.cy = xf.gy + 1.05;
    for (let i = 0; i < N_SHELL; i++) {
      const o = i * 3, d = 2.2 + rnd() * 1.4;
      SH.st[o] = SH.nrm[o] * d + (rnd() - 0.5) * 1.2; SH.st[o + 1] = SH.nrm[o + 1] * d + rnd() * 1.6 - 0.4; SH.st[o + 2] = SH.nrm[o + 2] * d + (rnd() - 0.5) * 1.2;
      SH.delay[i] = 0.015 + 0.13 * (1 - (SH.nrm[o + 1] + 1) / 2) + 0.035 * rnd();
      SH.spd[i] = 5 + rnd() * 4;
    }
    F.dashT = 0; F.landing = F.autoLand = false; V.set(0, 0, 0);
    Object.assign(A.cam, { dist: 4.6, height: 1.35, fov: 54, shoulder: 0.15, follow: false });
    if (dir > 0) sfx.in(); else sfx.out();
  }
  function xfTick(dt) {
    xf.t += dt;
    if (F.cpBack) A.camPitch += (F.cp0 - A.camPitch) * damp(8, dt);   // after an auto-land: the view comes back up
    if (xf.t >= XF.T) F.cpBack = false;
    if (!xf.swapped && xf.t >= XF.BURST) {
      xf.swapped = true;
      burstFx(xf.cx, xf.cy, xf.cz);
      if (xf.dir > 0) { if (A.object) A.object.visible = false; rig.visible = true; F.flyW = 1; F.pitch = 0.1; F.roll = 0; F.spd = 0; }
      else { rig.visible = false; A.setMode('walk'); }
    }
    if (xf.t >= XF.T) {
      xf.on = false;
      if (xf.dir > 0 && A.mode === 'buzz') {
        F.state = 'fly'; V.set(0, 0.8, 0); F.gy = col.groundAt(P.x, P.z, P.y + 0.3, 0);
        ctx.ui.banner('BUZZ', '', 1300);
        ctx.emit('buzz:transform', { to: 'buzz' });
      } else if (xf.dir < 0) ctx.emit('buzz:transform', { to: 'walk' });
    }
  }
  function changeBack() {   // the hotbar's Walk slot or EXIT (ui.js)
    if (xf.on || A.mode !== 'buzz') return;
    if (F.autoLand) { F.autoLand = false; return; }
    if (carried) autoDrop();
    if (F.state === 'perch' || P.y - F.gy < 1.6) xfStart(-1);
    else {
      F.autoLand = true; F.dashT = 0; F.cp0 = A.camPitch;
      if (F.landHints++ < 2) ctx.ui.toast(touch() ? 'Landing · tap EXIT again to keep flying' : 'Landing · Walk again to keep flying', 1600);   // learnt fast; on a phone it covers Buzz
    }
  }

  // ------------------------------------------------ movement
  function toSpawn() {
    P.set(SPAWN.x, col.groundAt(SPAWN.x, SPAWN.z), SPAWN.z);
    A.yaw = A.camYaw = SPAWN.yaw; A.camPitch = -0.15;
    ctx.emit('teleport', { x: SPAWN.x, z: SPAWN.z });
  }
  ctx.on('teleport', () => {
    if (A.mode !== 'buzz') return;
    if (xf.on) { xf.cx = P.x; xf.cz = P.z; xf.gy = P.y; xf.cy = P.y + 1.05; return; }
    F.state = 'perch'; F.dashT = 0; F.landing = F.autoLand = false; V.set(0, 0, 0); F.gy = P.y; F.landT = 9;
    TS.n[0] = TS.n[1] = TS.n[2] = 0;
    SW.cx = P.x; SW.cy = P.y + CY; SW.cz = P.z;
    for (let i = 0; i < N_SWARM; i++) { SW.p[i * 3] = P.x + (rnd() - 0.5) * 3; SW.p[i * 3 + 1] = P.y + 1 + rnd(); SW.p[i * 3 + 2] = P.z + (rnd() - 0.5) * 3; SW.v.fill(0, i * 3, i * 3 + 3); }
    if (carried) { CB.len = CB.len0; CB.x = P.x; CB.y = P.y + CY - 0.35 - CB.len0; CB.z = P.z; CB.vx = CB.vy = CB.vz = 0; }
  });

  function startDash() {
    if (F.dashCd > 0) { sfx.denied(); return; }
    const air = F.state === 'fly' && P.y - F.gy > 2.5, dy = air ? -0.42 : 0.12, l = Math.hypot(1, dy);
    F.dx = Math.sin(A.yaw) / l; F.dz = -Math.cos(A.yaw) / l; F.dy = dy / l;
    F.state = 'fly'; F.landing = F.autoLand = false;
    F.dashT = DASH_T; F.dashCd = DASH_CD;
    sfx.dash();
    ctx.emit('buzz:sting', { pos: P.clone(), dir: new THREE.Vector3(F.dx, F.dy, F.dz) });
  }
  function bump(k) {
    F.bumpCd = 0.35;
    sfx.bump(Math.min(1, k / 25));
    for (let i = 0; i < 6; i++) emitP(P.x, P.y + 1, P.z, (rnd() - 0.5) * 5, rnd() * 4, (rnd() - 0.5) * 5, 0.35, 0.05, 1, 1.6, 1);
  }
  function land() {
    const auto = F.autoLand;
    F.state = 'perch'; F.landing = F.autoLand = false;
    P.y = F.gy; V.set(0, 0, 0); F.landT = 0; F.yawRate = 0;
    sfx.land();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; emitP(P.x + Math.cos(a) * 0.3, P.y + 0.05, P.z + Math.sin(a) * 0.3, Math.cos(a) * 2.2, 0.6, Math.sin(a) * 2.2, 0.4, 0.07, 2, 0.15, 0.3); }
    ctx.emit('buzz:land', { pos: P.clone() });
    if (auto) { F.cpBack = true; xfStart(-1); }
    else if (!F.perchHint) { F.perchHint = true; ctx.ui.toast(touch() ? 'Perched. Tap UP to fly' : 'Perched. SPACE to fly', 2200); }
  }
  function bound() {                                          // stay over the terrain (or in the area you are in: the airport)
    const T = ctx.area || TR, cx = clamp(P.x, T.x0 + 30, T.xMax - 30), cz = clamp(P.z, T.z0 + 30, T.zMax - 30);
    if (cx !== P.x) { P.x = cx; V.x = 0; }
    if (cz !== P.z) { P.z = cz; V.z = 0; }
  }
  function flyMove(dt) {
    F.wallT -= dt;
    const R = R_FLY + 0.35 * F.sE, H = mix(2.1, 1.3, F.sE);   // upright with antennae ~2.2 m, the superman pose ~1.3 m
    // vertical: never sink through a top, never climb into an overhang
    let ny = P.y + V.y * dt;
    if (V.y < 0) { const g0 = col.groundAt(P.x, P.z, P.y + 0.05, 0); if (ny < g0) { ny = g0; V.y = 0; } }
    else if (V.y > 0) { _t.set(P.x, ny, P.z); if (col.resolve(_t, R * 0.7, H) > 0) { ny = P.y; V.y = 0; } }
    if (ny > CEIL) { ny = CEIL; if (V.y > 0) V.y = 0; }
    P.y = ny;
    // horizontal in steps shorter than the body radius, so fast flight never skips a wall; slide along walls
    const dx = V.x * dt, dz = V.z * dt, n = Math.min(24, Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.3)));
    let px = 0, pz = 0;
    for (let i = 0; i < n; i++) {
      P.x += dx / n; P.z += dz / n;
      const g = col.groundAt(P.x, P.z, P.y, 0.5);         // low ledges and rising ground lift Buzz over them
      if (g > P.y) P.y = g;
      _t.copy(P);
      if (col.resolve(P, R, H)) { px += P.x - _t.x; pz += P.z - _t.z; }
    }
    const pl = Math.hypot(px, pz);
    if (pl > 1e-4) {
      const nx = px / pl, nz = pz / pl, vn = V.x * nx + V.z * nz;
      if (nx * Math.sin(A.yaw) - nz * Math.cos(A.yaw) < -0.5) F.wallT = 0.3;   // facing a wall: climb it (flyStep)
      if (vn < 0) {
        V.x -= nx * vn; V.z -= nz * vn;
        if (-vn > 9 && F.bumpCd <= 0) bump(-vn);
        if (F.dashT > 0 && -vn > SPD.dash * 0.5) F.dashT = 0;
      }
    }
    bound();
    F.gy = col.groundAt(P.x, P.z, P.y + 0.3, 0);
    if (P.y < F.gy) { P.y = F.gy; if (V.y < 0) V.y = 0; }
    if (carried) { const lift = F.gy + CB.hang + CB.len0 - (CY - 0.35) + 0.1 - P.y; if (lift > 0) V.y = Math.max(V.y, 4 * lift); }   // keep the load off the ground
  }
  function flyStep(dt) {
    const m = input.move, sprint = input.held('sprint') && !ctx.activity?.noSprint;
    let mag = Math.min(1, Math.hypot(m.x, m.y)), up = (input.held('jump') ? 1 : 0) - (input.held('down') ? 1 : 0);
    if (F.autoLand) up = -1;                                 // the stick still steers toward a landing spot
    if (F.landing && (up > 0 || mag > 0.3)) F.landing = false;
    const hs0 = Math.hypot(V.x, V.z);
    let tYaw = mag < 0.08 && hs0 < 2 && !F.autoLand ? A.camYaw : A.yaw, ts = 0;   // idle: face where the camera looks
    if (mag > 0.08) {
      const sy = Math.sin(A.camYaw), cy = Math.cos(A.camYaw);
      if (m.y < -0.35 && Math.abs(m.x) < -m.y) { tYaw = A.camYaw; ts = -SPD.back * mag; }       // back up, still facing ahead
      else { const wx = sy * m.y + cy * m.x, wz = -cy * m.y + sy * m.x; tYaw = Math.atan2(wx, -wz); ts = sprint ? SPD.sprint : touch() ? mix(SPD.min, SPD.cruise, mag) : SPD.cruise; }
    }
    const maxRate = 5.5 - 3.7 * F.sE;
    let rT = clamp(wrap(tYaw - A.yaw) * 4.5, -maxRate, maxRate);
    if (F.dashT > 0) rT *= 0.3;
    F.yawRate += (rT - F.yawRate) * damp(10, dt);
    A.yaw = wrap(A.yaw + F.yawRate * dt);
    const fx = Math.sin(A.yaw), fz = -Math.cos(A.yaw);
    if (F.dashT > 0) {
      F.dashT -= dt;
      const h = Math.hypot(F.dx, F.dz) * SPD.dash;
      V.set(fx * h, F.dy * SPD.dash, fz * h);
      if ((ctx.frame & 1) === 0) { stingTip(_v); emitP(_v.x, _v.y, _v.z, (rnd() - 0.5) * 2, (rnd() - 0.5) * 2, (rnd() - 0.5) * 2, 0.4, 0.045, 0, 2, 0.2); }
    } else {
      let along = V.x * fx + V.z * fz, lx = V.x - fx * along, lz = V.z - fz * along;
      along += (ts - along) * damp(ts > along ? 1.5 : 2.4, dt);
      const lk = Math.exp(-5 * dt);
      lx *= lk; lz *= lk;
      V.x = fx * along + lx; V.z = fz * along + lz;
      let tvy = up * (sprint ? SPD.climbFast : SPD.climb);
      if (F.wallT > 0 && ts > 0) tvy = Math.max(tvy, sprint ? 12 : 9);
      if (F.autoLand || F.landing) tvy = -clamp((P.y - F.gy) * (F.autoLand ? 3 : 1.8), 2.5, F.autoLand ? 70 : 6);
      V.y += (tvy - V.y) * damp(F.autoLand ? 6 : 4, dt);
      // the rig's pivot trails a fast drop by about v/10: look down with the speed so Buzz stays in frame
      if (F.autoLand) A.camPitch += (Math.max(-0.95, Math.min(F.cp0, -0.15 + 0.0125 * V.y)) - A.camPitch) * damp(6, dt);
    }
    flyMove(dt);
    const h = P.y - F.gy, hs = Math.hypot(V.x, V.z);
    if (!F.landing && !F.autoLand && !carried && F.dashT <= 0 && h < 0.9 && hs < 4.5 && V.y <= 0.3 && up <= 0 && (up < 0 || mag < 0.08)) F.landing = true;
    if ((F.landing || F.autoLand) && h < 0.06) land();
  }
  function perchStep(dt) {
    if (input.pressed('jump')) { F.state = 'fly'; V.y = 6.5; P.y += 0.05; F.walkSpd = 0; sfx.takeoff(); return; }
    const m = input.move, mag = Math.min(1, Math.hypot(m.x, m.y));
    const sy = Math.sin(A.camYaw), cy = Math.cos(A.camYaw), wx = sy * m.y + cy * m.x, wz = -cy * m.y + sy * m.x;
    const want = mag > 0.05 ? (input.held('sprint') && !ctx.activity?.noSprint ? SPD.run : touch() ? 3.6 * mag : SPD.walk) : 0;
    const tx = mag > 0.05 ? (wx / mag) * want : 0, tz = mag > 0.05 ? (wz / mag) * want : 0;
    const dvx = tx - V.x, dvz = tz - V.z, dl = Math.hypot(dvx, dvz), acc = (want > 0.1 ? 12 : 16) * dt;
    if (dl > acc) { V.x += (dvx / dl) * acc; V.z += (dvz / dl) * acc; } else { V.x = tx; V.z = tz; }
    V.y = 0;
    const sp = Math.hypot(V.x, V.z), y0 = A.yaw;
    if (mag > 0.05 || sp > 0.3) { const ty = mag > 0.05 ? Math.atan2(wx, -wz) : Math.atan2(V.x, -V.z); A.yaw = wrap(A.yaw + wrap(ty - A.yaw) * Math.min(1, 12 * dt)); }
    F.yawRate = wrap(A.yaw - y0) / Math.max(dt, 1e-3);
    P.x += V.x * dt; P.z += V.z * dt;
    bound();
    if (sp > 0.1) {
      const ax = P.x + (V.x / sp) * 0.4, az = P.z + (V.z / sp) * 0.4, ga = col.groundAt(ax, az, P.y, 0.5);
      if (ga > P.y + 0.02 && ga > ctx.heightAt(ax, az) + 0.05) P.y = ga;
    }
    col.resolve(P, R_WALK, H_WALK);
    ctx.trees?.pushOut(P, R_WALK);
    const g = col.groundAt(P.x, P.z, P.y, 0.5);
    F.gy = g;
    if (g < P.y - 0.6) { F.state = 'fly'; V.y = 0; return; }   // walked off a roof edge: the wings take over
    P.y = g;
    F.walkSpd = sp;
    const ph = F.walkPh;
    F.walkPh += (sp * dt) / 1.15;
    if (Math.floor(F.walkPh * 2) !== Math.floor(ph * 2) && sp > 0.6) sfx.step();
  }
  function modeUpdate(dt) {
    if (xf.on || F.state === 'off') {                        // frozen while changing
      V.set(0, 0, 0);
      if (xf.dir > 0) {
        if (!xf.swapped) { if (A.object) A.object.visible = true; }
        else { const u = clamp((xf.t - XF.BURST) / (XF.T - XF.BURST), 0, 1); P.y = xf.gy + 1.25 * (1 - (1 - u) ** 3); }
      } else P.y += (xf.gy - P.y) * damp(14, dt);
      return;
    }
    if (input.pressed('fire')) { if (ctx.activity?.fire) ctx.activity.fire(); else startDash(); }
    if (carried && F.state === 'perch') { F.state = 'fly'; V.y = 5; }   // no perching with a load: it has to hang
    if (F.state === 'perch') perchStep(dt); else flyStep(dt);
    if (!Number.isFinite(P.x + P.y + P.z + V.x + V.y + V.z)) { V.set(0, 0, 0); toSpawn(); return; }
    A.grounded = F.state === 'perch';
    const Cm = A.cam;
    if (F.state === 'perch') { Cm.dist = 5.2; Cm.height = 1.75; Cm.fov = 56; Cm.shoulder = 0.35; Cm.follow = false; }
    else { const s = F.sE; Cm.dist = 5.4 + 1.8 * s + 1.0 * F.dashW; Cm.height = 1.4 + 0.4 * s; Cm.fov = 58 + 10 * s + 8 * F.dashW; Cm.shoulder = 0; Cm.follow = true; }
  }
  A.modes.set('buzz', {
    label: 'BUZZ',
    enter() {
      F.state = 'off'; F.yawRate = 0; F.walkSpd = 0;
      A.grounded = true;
      xfStart(1);
      audioOn();
    },
    exit() {
      if (carried) autoDrop();
      if (!(xf.on && xf.dir < 0 && xf.swapped)) {          // someone else switched modes: pop the shell where Buzz was
        if (rig.visible || xf.on) burstFx(P.x, P.y + 1.05, P.z);
        xf.on = false;
      }
      rig.visible = false;
      F.state = 'off'; F.dashT = 0; F.dashW = 0; F.autoLand = F.landing = false;
      tipOn[0] = tipOn[1] = tipOn[2] = false;
      if (SW.on) swarmSet(false);
      audioOff();
    },
    update: modeUpdate,
  });

  // ------------------------------------------------ pose (uniforms) and placement
  function stingTip(out) {
    const ab = RU.uAbd.value;
    out.set(0, -Math.cos(ABD_REST), -Math.sin(ABD_REST)).multiplyScalar(ABD_LEN + 0.1).applyAxisAngle(XA, ab.x).applyAxisAngle(UP, ab.y);
    out.x += ABD[0]; out.y += ABD[1] - CY; out.z += ABD[2];
    return out.applyMatrix4(body.matrixWorld);
  }
  function wingTip(side, out) {
    const th = WU.uWing.value.x, y = 0.42 * Math.sin(th);
    return out.set(side * (HX + 0.42 * Math.cos(th)), y * Math.cos(WTILT), y * Math.sin(WTILT)).applyMatrix4(wings.matrixWorld);
  }
  // Distract (Steal the T together): both arms up over the head, waving side to side; k 0..1 blends it in
  function waveArms(t, k, aL, ao, aR) {
    const w = 0.45 * Math.sin(t * 11);
    return [mix(aL, 2.9, k), mix(ao, 0.5 + w, k), mix(aR, 2.9, k), mix(ao, 0.5 - w, k)];
  }
  function pose(dt) {
    const t = ctx.time, fly = F.state === 'fly' || (xf.on && xf.dir > 0) ? 1 : 0;
    F.flyW += (fly - F.flyW) * damp(7, dt);
    F.spd += (Math.hypot(V.x, V.z) - F.spd) * damp(6, dt);
    const sN = clamp(F.spd / SPD.sprint, 0, 1);
    F.sE = sN * sN * (3 - 2 * sN);
    const sE = F.sE, fw = F.flyW, vyN = clamp(V.y / SPD.climbFast, -1, 1);
    F.dashW += ((F.dashT > 0 ? 1 : 0) - F.dashW) * damp(F.dashT > 0 ? 24 : 6, dt);
    const dw = F.dashW;
    let tuck = 0, u = 0;
    if (xf.on && xf.dir > 0) { u = clamp((xf.t - XF.BURST) / (XF.T - XF.BURST), 0, 1); tuck = 1 - smooth(0.55, 1, u); }
    else if (xf.on) tuck = smooth(0.05, XF.CLOSE, xf.t);
    F.flip = xf.on && xf.dir > 0 && xf.swapped ? TAU * inOut(u) : 0;
    // the whole body leans with speed (the superman pose), banks into turns
    let pT = fw * (0.12 + 1.15 * sE - 0.3 * vyN * (1 - 0.6 * sE)) + (1 - fw) * 0.07 * Math.min(1, F.walkSpd / 6);
    pT = mix(mix(pT, 1.5, dw), 0.25, tuck);
    F.pitch += (pT - F.pitch) * damp(6, dt);
    F.roll += (fw * clamp(-F.yawRate * (1.5 + F.spd) * 0.045, -1.05, 1.05) * (1 - tuck) - F.roll) * damp(5, dt);
    F.landT += dt;
    const hov = fw * (1 - sE), fast = fw * sE, grd = 1 - fw;
    const wW = Math.min(1, F.walkSpd / 1.4) * grd, sw = Math.sin(TAU * F.walkPh);
    F.bob = hov * 0.07 * Math.sin(t * 3.1) + wW * 0.035 * Math.abs(sw) - 0.07 * Math.exp(-F.landT * 9) * grd;
    // arms: swing on foot, paddle in a hover, reach forward at speed, tuck for the dash and the flip
    let aL = grd * (0.12 - 0.5 * sw * wW + 0.05 * Math.sin(t * 2.1)) + hov * (0.55 + 0.14 * Math.sin(t * 3.1)) + fast * 2.85;
    let aR = grd * (0.12 + 0.5 * sw * wW + 0.05 * Math.sin(t * 2.1 + 1)) + hov * (0.55 + 0.14 * Math.sin(t * 3.1 + 0.6)) + fast * 2.85;
    let ao = grd * (0.16 + 0.04 * Math.sin(t * 1.7)) + hov * 0.62 + fast * 0.14;
    aL = mix(mix(aL, -0.55, dw), 1.5, tuck); aR = mix(mix(aR, -0.55, dw), 1.5, tuck); ao = mix(mix(ao, 0.14, dw), 0.06, tuck);
    let aoL = ao, aoR = ao;
    F.wave = Math.max(0, F.wave - dt);
    if (F.wave > 0) { const k = smooth(0, 0.25, F.wave); [aL, aoL, aR, aoR] = waveArms(t, k, aL, ao, aR); }
    RU.uArm.value.set(aL, aoL, aR, aoR);
    // legs: walk, tap a foot when idle (never stands still), dangle in a hover, trail at speed
    const tap = grd * (1 - wW) * 0.16 * Math.pow(Math.max(0, Math.sin(t * 5.3)), 6);
    let lL = grd * 0.5 * sw * wW + hov * (-0.18 + 0.14 * Math.sin(t * 2.4)) + fast * 0.04 * Math.sin(t * 9);
    let lR = grd * (-0.5 * sw * wW + tap) + hov * (-0.28 + 0.14 * Math.sin(t * 2.4 + 1.5)) - fast * 0.04 * Math.sin(t * 9);
    lL = mix(mix(lL, 0.1, dw), 1.1, tuck); lR = mix(mix(lR, 0.1, dw), 1.1, tuck);
    RU.uLeg.value.set(lL, lR, 0.04 * fw, 0.04 * fw);
    // abdomen: hangs, trails in flight, curls under to sting, shakes after a landing
    let abP = grd * 0.08 * Math.sin(2 * TAU * F.walkPh) * wW + hov * (0.22 + 0.07 * Math.sin(t * 2.2)) + fast * 0.62;
    abP = mix(mix(abP, 1.55, dw), 1.15, tuck);
    const shake = 0.5 * Math.sin(F.landT * 30) * Math.max(0, 1 - F.landT / 0.7);
    F.pulse = Math.max(0, F.pulse - dt * 2.5);
    const wag = F.wave > 0 ? smooth(0, 0.25, F.wave) : 0;
    RU.uAbd.value.set(mix(abP, 0.9, wag), grd * 0.1 * Math.sin(t * 1.3) + fw * clamp(F.yawRate * 0.12, -0.3, 0.3) + shake + wag * 0.6 * Math.sin(t * 13), Math.max(dw, F.pulse, wag), 0);
    // head: looks where Buzz goes, glances around when idle
    RU.uHead.value.set(fw * F.pitch * 0.62 + grd * 0.05 * Math.sin(t * 1.2) - tuck * 0.2,
      clamp(-F.yawRate * 0.14, -0.45, 0.45) + grd * 0.22 * Math.sin(t * 0.7) * Math.sin(t * 0.43), -F.roll * 0.25, 0);
    const an = 0.08 * Math.sin(t * 2.6) + 0.5 * sE * fw + 0.25 * dw;
    RU.uAnt.value.set(an, 0.06 * Math.sin(t * 3.3), an + 0.05 * Math.sin(t * 2.9 + 1), -0.06 * Math.sin(t * 3.1));
    RU.uFx.value.x = Math.max(0, RU.uFx.value.x - dt * 3);
    RU.uFx.value.z = F.pulse;
    // wings: a blur of three ghosts in flight; folded, with a flutter now and then, on foot
    if (grd > 0.5 && !xf.on) { F.flutT -= dt; if (F.flutT < -F.flutNext) { F.flutT = 0.45; F.flutNext = 2 + rnd() * 3; } }
    const flut = F.flutT > 0 ? grd : 0;
    F.wingPh = (F.wingPh + dt * TAU * (fw * (15 + 5 * sE) + flut * 11)) % (TAU * 64);
    const mean = mix(mix(fw * mix(0.38, 0.14, sE) + grd * 0.95, -0.15, dw), 1.1, tuck * 0.8);
    WU.uWing.value.set(mean, (fw * mix(0.62, 0.42, sE) + flut * 0.4) * (1 - 0.75 * dw) * (1 - tuck * 0.7), F.wingPh, 0.85);
    WU.uWing2.value.x = clamp((fw + flut) * (1 - 0.5 * dw), 0, 1);
    // place the rig: yaw and bank on the rig, pitch (and the flip) on the body; wings ride the upper back
    rig.position.set(P.x, P.y + CY + F.bob, P.z);
    rig.rotation.set(0, -A.yaw, F.roll);
    const pa = -(F.pitch + F.flip), c = Math.cos(pa), s = Math.sin(pa), hy = HINGE[1] - CY, hz = HINGE[2];
    body.rotation.x = pa;
    wings.position.set(0, hy * c - hz * s, hy * s + hz * c);
    wings.rotation.x = -(F.pitch * 0.35 + F.flip);
    rig.updateMatrixWorld(true);
    SW.cx = rig.position.x; SW.cy = rig.position.y; SW.cz = rig.position.z;
  }

  // ------------------------------------------------ the public hand-off (AGENTS.md "Gameplay hand-offs")
  ctx.buzz = {
    get active() { return A.mode === 'buzz'; },
    carry, drop: () => drop(false),
    get carrying() { return carried; },
    get state() { return xf.on ? 'transform' : F.state; },
    get swarm() { return SW.on; },
    get waving() { return F.wave > 0; },
    wave(secs) { F.wave = secs; },
    object: rig,
    // Other players' Buzz (multiplayer): own uniforms, the same geometry.
    makeVisual() {
      const bm = bodyMat.clone(), wm = wingMat.clone(), g = new THREE.Group();
      bm.uniforms = { ...bodyMat.uniforms, uHead: v4(), uAnt: v4(), uArm: v4(), uLeg: v4(), uAbd: v4(), uFx: v4() };
      wm.uniforms = { ...wingMat.uniforms, uWing: { value: new THREE.Vector4(0.38, 0.62, 0, 0.85) }, uWing2: { value: new THREE.Vector4(1, WTILT, 0, 0) } };
      const b = new THREE.Mesh(body.geometry, bm), w = new THREE.Mesh(wings.geometry, wm), r = new THREE.Group(), u = bm.uniforms;
      w.position.set(0, HINGE[1] - CY, HINGE[2]); w.renderOrder = 1;
      r.position.y = CY; r.add(b, w); g.add(r);
      // pose() above without the transform, dash and sting, driven by the motion the network gives
      const f = { fw: 1, pitch: 0, roll: 0, walk: 0, wing: 0, wave: 0 };
      Object.assign(g.userData, { size: [0.4, 0.4], animate(dt, m) {
        const t = ctx.time;
        f.fw += ((m.air ? 1 : 0) - f.fw) * damp(7, dt);
        const fw = f.fw, grd = 1 - fw, sE = smooth(0, 1, m.speed / SPD.sprint), vyN = clamp(m.vy / SPD.climbFast, -1, 1), hov = fw * (1 - sE), fast = fw * sE;
        f.pitch += (fw * (0.12 + 1.15 * sE - 0.3 * vyN * (1 - 0.6 * sE)) + grd * 0.07 * Math.min(1, m.speed / 6) - f.pitch) * damp(6, dt);
        f.roll += (fw * clamp(-m.turn * (1.5 + m.speed) * 0.045, -1.05, 1.05) - f.roll) * damp(5, dt);
        f.walk = (f.walk + (grd * m.speed * dt) / 1.1) % 1;
        const wW = Math.min(1, m.speed / 1.4) * grd, sw = Math.sin(TAU * f.walk);
        const arm = hov * (0.55 + 0.14 * Math.sin(t * 3.1)) + fast * 2.85 + grd * 0.12, ao = grd * 0.16 + hov * 0.62 + fast * 0.14;
        let top = g.parent;
        while (top && top.name !== 'remote-player') top = top.parent;
        f.wave += ((top?.userData.wave > t ? 1 : 0) - f.wave) * damp(10, dt);
        const W = f.wave > 0.01 ? waveArms(t, f.wave, arm - 0.5 * sw * wW, ao, arm + 0.5 * sw * wW) : [arm - 0.5 * sw * wW, ao, arm + 0.5 * sw * wW, ao];
        u.uArm.value.set(W[0], W[1], W[2], W[3]);
        u.uLeg.value.set(0.5 * sw * wW + hov * (-0.18 + 0.14 * Math.sin(t * 2.4)), -0.5 * sw * wW + hov * (-0.28 + 0.14 * Math.sin(t * 2.4 + 1.5)), 0.04 * fw, 0.04 * fw);
        u.uAbd.value.set(mix(hov * (0.22 + 0.07 * Math.sin(t * 2.2)) + fast * 0.62, 0.9, f.wave), fw * clamp(m.turn * 0.12, -0.3, 0.3) + f.wave * 0.6 * Math.sin(t * 13), f.wave, 0);
        u.uHead.value.set(fw * f.pitch * 0.62, clamp(-m.turn * 0.14, -0.45, 0.45), -f.roll * 0.25, 0);
        const an = 0.08 * Math.sin(t * 2.6) + 0.5 * fast;
        u.uAnt.value.set(an, 0.06 * Math.sin(t * 3.3), an, -0.06 * Math.sin(t * 3.1));
        f.wing = (f.wing + dt * TAU * fw * (15 + 5 * sE)) % (TAU * 64);
        wm.uniforms.uWing.value.set(fw * mix(0.38, 0.14, sE) + grd * 0.95, fw * mix(0.62, 0.42, sE), f.wing, 0.85);
        wm.uniforms.uWing2.value.x = fw;
        r.position.y = CY + hov * 0.07 * Math.sin(t * 3.1) + wW * 0.035 * Math.abs(sw);
        r.rotation.z = f.roll;
        const c = Math.cos(-f.pitch), s = Math.sin(-f.pitch), hy = HINGE[1] - CY, hz = HINGE[2];
        b.rotation.x = -f.pitch;
        w.position.set(0, hy * c - hz * s, hy * s + hz * c); w.rotation.x = -f.pitch * 0.35;
      } });
      return g;
    },
    get debug() {
      let sw = 0;
      for (let i = 0; i < N_SWARM; i++) if (SW.s[i] > 0) sw++;
      return { state: xf.on ? 'transform' : F.state, xf: xf.t, dashT: F.dashT, dashCd: F.dashCd, swarmOn: SW.on, swarmShown: sw, trail: [...TS.n], pitch: F.pitch, roll: F.roll, gy: F.gy, autoLand: F.autoLand, ms: F.ms };
    },
  };

  // Compile every program now, not at the first BUZZ burst (r187 compile also visits hidden meshes). The shadow pass
  // draws into a render target (linear output), so its depth program needs one bound to get the same program key.
  ctx.renderer.compile(group, ctx.camera, ctx.scene);
  {
    const r = ctx.renderer, rt = new THREE.WebGLRenderTarget(1, 1), prev = r.getRenderTarget();
    r.setRenderTarget(rt);
    r.compile(new THREE.Mesh(body.geometry, bodyDepth), ctx.camera, ctx.scene);
    r.setRenderTarget(prev);
    rt.dispose();
  }

  return {
    update(dt) {
      const t0 = performance.now(), play = ctx.state === 'play';
      flushButtons();
      if (play) {
        if (input.pressed('transform')) changeBack();
        if (A.mode === 'buzz' && !xf.on && input.pressed('ability')) swarmSet(!SW.on);
        if (xf.on) xfTick(dt);
        if (F.dashCd > 0) { F.dashCd -= dt; if (F.dashCd <= 0) F.pulse = 1; }
        F.bumpCd -= dt;
      }
      if (rig.visible) {
        pose(dt);
        const fly = play && F.state === 'fly';
        tipOn[0] = tipOn[1] = fly && (F.spd > 5 || F.dashT > 0);
        tipOn[2] = fly && F.dashT > 0;
        if (tipOn[0]) { wingTip(-1, tip[0]); wingTip(1, tip[1]); tipA[0] = tipA[1] = Math.max(smooth(7, 24, F.spd), F.dashW); }
        if (tipOn[2]) { stingTip(tip[2]); tipA[2] = 1; }
      }
      if (trail.visible || tipOn[0] || tipOn[2]) trailTick();
      const pdt = play ? dt : 0;
      fxTick(pdt);
      swarmTick(pdt);
      carryTick(pdt);
      audioTick();
      F.ms += (performance.now() - t0 - F.ms) * 0.05;          // running average, for ctx.buzz.debug
    },
  };
}
