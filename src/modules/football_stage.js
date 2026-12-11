// Football: everything you see and hear of a match. football_sim.js plays it, football_game.js starts both and draws the HUD.
//
//   const stage = await createStage(ctx, place, teams)   place { key, x, z, y, yaw, layer, crowd, rows }, teams [home, visitors] (football_teams.js)
//   stage.draw(s, { mine, team, names }, dt)             once a frame after the steps of the simulation
//   stage.at(i, out) -> { x, y, on }                     CSS pixels of the point 2.3 m over athlete i
//   stage.dispose()
//
// The players are students of ctx.characters, so they look like everyone else and cost no draw call. Four instanced meshes
// with one material put the gear on their joints: helmets, shoulder pads with the numbers, and socks and gloves (one mesh). player.js
// lends two hooks for it: c.over changes a pose, c.after reads the joints. Poses are blended in and out by weight, so an
// action may start and stop at any moment (a correction from the host does that).
// Field frame: x along the field, y to its right, heading 0 = +x; the world is place.yaw away from it (see football_sim.js).
import { PHASE, ACT, BALL, WHY, HZ, N, GOAL, END, SIDE, OFFENCE, dir, gained, kickAngle, punting } from './football_sim.js';
import { noiseLoop, murmurLoop } from './ambience.js';

const R = Math.PI / 180, TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = (a) => a - TAU * Math.round(a / TAU);
const key = (t, ...k) => {   // value at t between keys: time, value, time, value, ...
  if (t <= k[0]) return k[1];
  for (let i = 2; i < k.length; i += 2) if (t < k[i]) return mix(k[i - 1], k[i + 1], ease(k[i - 2], k[i], t));
  return k[k.length - 1];
};
const NUMBERS = [[7, 22, 55, 64, 81, 18, 88], [12, 28, 54, 72, 84, 11, 83]];
const SKINS = ['#E6B591', '#CC9466', '#A9714A', '#7D4F31', '#55331F'];
const SIZE = [1.04, 1.02, 1.13, 1.15, 1.06, 1.03, 1.07], WIDE = [1, 1.03, 1.17, 1.17, 1, 1, 1];   // by place in the team: linemen are bigger

// ---------------------------------------------------------------- poses
// Joint angles as in player.js: thigh, upper arm and elbow + forward, knee - bent, spine - leaning forward, head + up, z + outward on the
// right side. T is the pose being made (it starts as the normal run), each function returns the height of the pelvis.
const PEL = 0, SPI = 3, HED = 6, AL = 9, EL = 12, AR = 15, ER = 18, TL = 21, SL = 24, FL = 27, TR = 30, SR = 33, FR = 36;
const T = new Float32Array(39);
function leg(left, hip, knee) {   // hip: against the ground, whatever the pelvis does. The sole stays flat. Returns how high it holds the pelvis
  const a = left ? TL : TR;
  T[a] = hip - T[PEL]; T[a + 1] = T[a + 2] = 0; T[a + 3] = knee; T[a + 6] = -hip - knee;
  return 0.42 * Math.cos(hip) + 0.42 * Math.cos(hip + knee) + 0.09;
}
const legs = (h1, k1, h2, k2) => Math.max(leg(true, h1 * R, k1 * R), leg(false, h2 * R, k2 * R));
function arm(left, fwd, out, elbow, twist = 0) { const a = left ? AL : AR; T[a] = fwd * R; T[a + 1] = twist * R; T[a + 2] = (left ? -out : out) * R; T[a + 3] = elbow * R; }
const body = (pelvis, spine, turn = 0, head = -0.6 * (pelvis + spine)) => { T[PEL] = pelvis * R; T[SPI] = spine * R; T[SPI + 1] = turn * R; T[HED] = head * R; T[HED + 1] = -0.7 * turn * R; };
const POSE = {
  set(a) {   // before the snap, by what he does in the team
    if (a.k === 2 || a.k === 3 ? a.off : !a.off && a.k < 2) {   // the line: one hand on the turf
      body(-38, -42, 0, 62); arm(false, 84, 2, 4); arm(true, 62, 6, 70);
      return legs(62, -92, 34, -88);
    }
    if (a.off && a.k === 0) { body(-6, -14); arm(false, 48, -12, 48); arm(true, 48, -12, 48); return legs(18, -32, 14, -30); }   // waiting for the ball
    if (a.off ? a.k > 3 : a.k === 4 || a.k === 6) { body(-12, -20, 8); arm(false, 34, 8, 58); arm(true, -14, 10, 50); return legs(44, -46, -16, -34); }   // out wide: one foot back
    body(-14, -30); arm(false, 42, 12, 34); arm(true, 42, 12, 34);   // hands on the knees
    return legs(40, -66, 36, -64);
  },
  pass(a) {   // the quarterback looks for somebody: both hands on the ball, at the chest
    T[SPI + 1] += -12 * R; arm(false, 30, -20, 98); arm(true, 38, -26, 90);
    return a.c.pelvisY - 0.02;
  },
  tuck() { arm(false, 22, 10, 102, 20); return null; },   // running with the ball under the right arm
  stiff() { arm(true, 88, 22, 8); return null; },         // a runner keeps somebody off with the left
  throw(a, t) {
    const turn = key(t, 0, -15, 0.09, -48, 0.2, 26, 0.36, 44);
    T[SPI] = key(t, 0, 0, 0.1, 6 * R, 0.24, -20 * R, 0.4, -24 * R); T[SPI + 1] = turn * R; T[HED + 1] = -0.85 * turn * R;
    arm(false, key(t, 0, 95, 0.09, 112, 0.2, 128, 0.36, 42), key(t, 0, 60, 0.09, 88, 0.2, 22, 0.36, -22), key(t, 0, 104, 0.1, 96, 0.2, 12, 0.36, 24));
    arm(true, key(t, 0, 60, 0.09, 86, 0.22, 24, 0.36, 8), key(t, 0, 0, 0.09, 14, 0.22, 18), key(t, 0, 80, 0.09, 14, 0.22, 88));
    if (a.still > 0.5) return legs(key(t, 0, 10, 0.14, 30), key(t, 0, -14, 0.14, -24), key(t, 0, -8, 0.2, -24), key(t, 0, -18, 0.2, -30));
    return null;
  },
  catch(a, t, b) {   // both hands at the ball: side and height of it as he sees them
    const up = clamp(b.up / R, -55, 75), fold = ease(0.12, 0, b.left) * 45;
    T[SPI + 1] += clamp(b.side, -55 * R, 55 * R); T[SPI] += clamp(up, 0, 60) * 0.2 * R;
    T[HED + 1] = clamp(b.side, -100 * R, 100 * R) * 0.45; T[HED] = clamp(up, -30, 45) * R;
    arm(false, 88 + up - fold * 0.8, -6, 14 + fold); arm(true, 88 + up - fold * 0.8, -6, 14 + fold);
    return null;
  },
  dodge(a) { T[PEL + 2] += a.lean * 24 * R; T[SPI + 2] -= a.lean * 12 * R; T[SPI] -= 10 * R; arm(true, 60, 58, 24); return a.c.pelvisY - 0.07; },
  dive(a, t) {
    body(key(t, 0, -10, 0.2, -78, 0.45, -86), key(t, 0, -14, 0.2, 8), 0, key(t, 0, 20, 0.2, 58));
    arm(false, key(t, 0, 50, 0.16, 165), 10, key(t, 0, 50, 0.16, 8)); arm(true, key(t, 0, 50, 0.16, 160), 14, 12);
    T[TL] = key(t, 0, 10, 0.2, -12) * R; T[SL] = -14 * R; T[FL] = -60 * R; T[TR] = key(t, 0, 30, 0.2, 4) * R; T[SR] = key(t, 0, -60, 0.3, -30) * R; T[FR] = -60 * R;
    return key(t, 0, 0.84, 0.16, 0.78, 0.46, 0.17);
  },
  down(a, t) {   // brought down: on his front, or rolling on his back
    const back = a.back;
    body(back * key(t, 0, 4, 0.34, 84, 0.5, 88), key(t, 0, -24, 0.4, back < 0 ? 2 : -10), 0, back < 0 ? key(t, 0, 10, 0.4, 30) : -22);
    T[PEL + 2] = key(t, 0, 0, 0.4, 14 * a.lean) * R;
    arm(false, key(t, 0, 25, 0.4, 70), 10, key(t, 0, 100, 0.4, 96)); arm(true, key(t, 0, 60, 0.4, back < 0 ? 140 : 40), key(t, 0, 10, 0.4, 42), key(t, 0, 10, 0.4, 40));
    T[TL] = key(t, 0, 30, 0.4, 14) * R; T[SL] = key(t, 0, -70, 0.4, -34) * R; T[FL] = -40 * R; T[TR] = key(t, 0, 0, 0.4, 2) * R; T[SR] = key(t, 0, -50, 0.4, -10) * R; T[FR] = -50 * R;
    return key(t, 0, 0.82, 0.36, 0.2, 0.48, 0.24, 0.6, 0.18);
  },
  block(a, t) {   // hands in his chest, feet apart, pushing
    const push = Math.sin(a.c.t * 9 + a.i) * 8;
    body(-10, -20, 0, 18); arm(false, 74 + push, 2, 42 - push); arm(true, 74 - push, 2, 42 + push);
    return a.still > 0.5 ? legs(38 + push, -56, -4 - push, -42) : a.c.pelvisY - 0.05;
  },
  cheer(a, t) {
    const hop = Math.abs(Math.sin(t * 7 + a.i));
    T[SPI] = 4 * R; T[HED] = 14 * R;
    if (a.i % 3 === 1) { arm(false, 150 + 22 * hop, 8, 60 - 50 * hop); T[AL] = 20 * R; } else { arm(false, 168, 14 + 8 * hop, 8); arm(true, 168, 14 + 8 * hop, 8); }
    if (a.still < 0.5) return null;
    return Math.max(0.93, legs(16 * (1 - hop), -30 * (1 - hop), 16 * (1 - hop), -30 * (1 - hop))) * (1 - 0.04 * (1 - hop)) + 0.3 * hop;
  },
  kick(a, t) {   // the leg goes back, through the ball and up
    body(key(t, 0, -6, 0.2, 12), key(t, 0, -14, 0.2, -10, 0.4, 4), key(t, 0, 24, 0.22, -24), -18);
    arm(false, key(t, 0, 40, 0.25, -34), 34, 20); arm(true, key(t, 0, -30, 0.25, 70), 40, 20);
    return legs(key(t, 0, -8, 0.16, 8), -10, key(t, 0, -44, 0.13, 8, 0.28, 78, 0.6, 20), key(t, 0, -92, 0.13, -14, 0.28, -8, 0.6, -20));
  },
  hold() {   // he kneels and holds the ball for the kick: so he does not hide the arrow either
    body(-12, -46, 0, 26); arm(false, 78, -14, 8); arm(true, 40, 0, 60);
    return legs(92, -98, -2, -88);
  },
  leap() { arm(false, 172, 6, 4); arm(true, 172, 6, 4); T[HED] = 16 * R; return null; },   // a rusher reaches for the kick
  // the referee
  good() { arm(false, 176, 3, 0); arm(true, 176, 3, 0); T[HED] = 8 * R; return null; },
  first() { arm(false, 88, 6, 2); return null; },
  no(a) { const s = Math.sin(a.c.t * 6.5) * 48; arm(false, 40, s, 6); arm(true, 40, s, 6); return null; },
};
const NAMES = Object.keys(POSE), IN = { down: 22, dive: 22, throw: 26, kick: 24, catch: 9, set: 8, leap: 14 }, OUT = { down: 3.2, dive: 3.2, set: 9, throw: 7 };

// ---------------------------------------------------------------- gear
function gearGeometry(THREE, merge) {
  const tag = (g, kind) => {   // kind 0 in the first colour, 1 grey bars, 2 pads with a number, 3 sock, 4 glove
    g = g.index ? g.toNonIndexed() : g;
    g.deleteAttribute('uv');
    g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(kind), 1));
    return g;
  };
  const grid = (nu, nv, at, skip) => {   // a surface of nu x nv quads, smooth: at(u, v) -> [x, y, z]
    const p = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...at(i / nu, j / nv));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      if (skip?.((i + 0.5) / nu, (j + 0.5) / nv)) continue;
      const a = j * (nu + 1) + i, b = a + nu + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal;   // the seam: first and last column share their normal
    for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu; for (const k of ['X', 'Y', 'Z']) { const m = n[`get${k}`](a) + n[`get${k}`](b); n[`set${k}`](a, m); n[`set${k}`](b, m); } }
    if (!skip) return g;
    for (let i = 0; i <= nu; i++) n.setXYZ(i, 0, 1, 0);   // the crown
    return g;
  };
  const bar = (pts, r) => {   // a bent bar through points
    const out = [];
    for (let i = 1; i < pts.length; i++) {
      const a = new THREE.Vector3(...pts[i - 1]), b = new THREE.Vector3(...pts[i]), g = new THREE.CylinderGeometry(r, r, a.distanceTo(b) + r, 5, 1, true);
      out.push(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())).translate(...a.add(b).multiplyScalar(0.5).toArray()));
    }
    return out;
  };
  // Helmet, on the head joint, face at -z. The shell is open in front below the brow; its sides come down over the jaw.
  const HX = 0.158, HYT = 0.18, HZ = 0.182, CY = 0.19, top = 90 * R, low = -54 * R;
  const shell = grid(26, 11, (u, v) => {
    const az = u * TAU, el = mix(top, low, v), front = Math.max(0, Math.cos(az)), r = el > 0 ? Math.cos(el) : 1 - 0.13 * (el / low) ** 2;
    return [-Math.sin(az) * HX * r, CY + HYT * Math.sin(el) * (el < 0 ? 0.86 + 0.14 * front : 1), 0.012 - Math.cos(az) * HZ * r * (el < 0 ? 1 - 0.1 * front : 1)];
  }, (u, v) => { const az = Math.abs(u < 0.5 ? u : u - 1) * 360, el = mix(90, -54, v); return az < 62 && el < 16; });
  const mask = [];
  const arc = (y, reach, to) => { const p = []; for (let i = -3; i <= 3; i++) { const a = (i / 3) * to * R; p.push([Math.sin(a) * 0.15, y + 0.02 * Math.abs(i / 3), 0.012 - Math.cos(a) * reach]); } return p; };
  for (const [y, reach] of [[0.128, 0.214], [0.083, 0.224], [0.04, 0.212]]) mask.push(...bar(arc(y, reach, 68), 0.0095));
  for (const s of [-1, 1]) {
    mask.push(...bar([[s * 0.036, 0.13, -0.196], [s * 0.034, 0.084, -0.206], [s * 0.032, 0.04, -0.196]], 0.0085));
    mask.push(...bar([[s * 0.118, 0.236, -0.104], [s * 0.126, 0.136, -0.102], [s * 0.12, 0.055, -0.098]], 0.0095));
  }
  const helmet = merge([tag(shell, 0), ...mask.map((g) => tag(g, 1))]);
  // Shoulder pads under the shirt, on the spine joint: wide over the shoulders, tight at the waist. Rings of a rounded box.
  const RINGS = [[0.0, 0.178, 0.118], [0.1, 0.188, 0.132], [0.22, 0.212, 0.15], [0.31, 0.242, 0.163], [0.365, 0.272, 0.163], [0.41, 0.274, 0.148], [0.446, 0.24, 0.128], [0.478, 0.16, 0.106], [0.49, 0.098, 0.09]];
  const pads = grid(24, RINGS.length - 1, (u, v) => {
    const [y, w, d] = RINGS[Math.round((1 - v) * (RINGS.length - 1))], a = -u * TAU, c = Math.cos(a), s = Math.sin(a), q = (c ** 4 + s ** 4) ** -0.25;
    return [s * q * w, y - 0.05 * Math.max(0, Math.abs(s * q * w) - 0.1) / 0.2 * (y > 0.4 ? 1 : 0), -c * q * d];
  });
  const caps = [-1, 1].map((s) => new THREE.SphereGeometry(1, 10, 6, 0, TAU, 0, Math.PI * 0.58).scale(0.094, 0.078, 0.112).rotateZ(-s * 0.4).translate(s * 0.243, 0.38, 0));
  const top2 = merge([tag(pads, 2), ...caps.map((g) => tag(g, 2))]);
  // Sock on the shin and glove on the forearm: one mesh, each instance shows its half.
  const tube = (r1, r0, y1, y0) => new THREE.CylinderGeometry(r1, r0, y1 - y0, 8, 1, true).translate(0, (y0 + y1) / 2, 0);
  const hand = new THREE.SphereGeometry(1, 7, 5).scale(0.041, 0.074, 0.062).translate(0, -0.308, -0.008);
  const thumb = new THREE.SphereGeometry(0.023, 5, 4).scale(1, 2, 1).translate(0, -0.288, -0.058);
  const limb = merge([tag(tube(0.079, 0.064, -0.15, -0.42), 3), tag(tube(0.05, 0.049, -0.2, -0.27), 4), tag(hand, 4), tag(thumb, 4)]);
  return { helmet, pads: top2, limb };
}
// The figures 0 to 9 as block figures with cut corners: red the figure, green its outline.
function digitTexture(THREE, aniso) {
  const W = 64, H = 96, cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.width = W * 10; cv.height = H;
  g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, H);
  const D = ['2 0 4 0 6 2 6 8 4 10 2 10 0 8 0 2 2 0 4 0', '1.4 1.6 3.2 0 3.2 10,1.2 10 5.2 10', '0 2.6 0 2 2 0 4 0 6 2 6 3.6 0 9 0 10 6 10', '0 2 2 0 4 0 6 2 6 3.6 4.6 4.8 2.4 4.8,4.6 4.8 6 6 6 8 4 10 2 10 0 8', '4.4 10 4.4 0 0 6.8 6.4 6.8',
    '5.8 0 0.2 0 0.2 4.4 4 4.4 6 6 6 8 4 10 2 10 0 8.4', '6 2 4 0 2 0 0 2 0 8 2 10 4 10 6 8 6 6.4 4.4 4.6 0 4.6', '0 0 6 0 6 1.4 2.4 10', '2 0 4 0 6 1.8 6 3 4.4 4.7 1.6 4.7 0 3 0 1.8 2 0 4 0,1.6 4.7 0 6.4 0 8.2 2 10 4 10 6 8.2 6 6.4 4.4 4.7', '0 8 2 10 4 10 6 8 6 2 4 0 2 0 0 2 0 3.6 1.6 5.4 6 5.4'];
  g.globalCompositeOperation = 'lighter'; g.lineJoin = 'bevel'; g.lineCap = 'butt';
  for (const [w, c] of [[21, '#00ff00'], [13, '#ff0000']]) D.forEach((d, n) => {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath();
    for (const line of d.split(',')) { const v = line.split(' ').map(Number); for (let i = 0; i < v.length; i += 2) g[i ? 'lineTo' : 'moveTo'](n * W + 14 + v[i] * 6, 14 + v[i + 1] * 6.8); }
    g.stroke();
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = aniso; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

export async function createStage(ctx, place, teams) {
  const { THREE, look, camera, audio, collide: col } = ctx, merge = ctx.utils.mergeGeometries, calm = () => ctx.ui.reducedMotion;
  const FX = Math.sin(place.yaw), FZ = -Math.cos(place.yaw), RX = Math.cos(place.yaw), RZ = Math.sin(place.yaw), FLOOD = 0.45;
  const toWorld = (x, y, h, out) => out.set(place.x + FX * x + RX * y, place.y + h, place.z + FZ * x + RZ * y);
  const root = new THREE.Group(), field = new THREE.Group(), trash = [], people = [];
  root.name = 'football';
  field.position.set(place.x, place.y, place.z); field.rotation.y = -place.yaw;   // in it: x = across, z = -along
  root.add(field);
  const keep = (x) => { trash.push(x); return x; }, uNum = { value: keep(digitTexture(THREE, 4)) };
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), NONE = new THREE.Matrix4().makeScale(0, 0, 0);
  const instanced = (geo, mat, n, shadow) => {
    const m = new THREE.InstancedMesh(keep(geo), mat, n);
    m.frustumCulled = false; m.layers.enable(5); keep(m);   // 5: rooms
    for (let i = 0; i < n; i++) m.setMatrixAt(i, NONE);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (shadow) ctx.castShadow(m);
    return m;
  };

  // ---------------------------------------------------------------- gear: colours per instance, the rest in the shader
  const gearMat = keep(look.litMaterial({
    uniforms: { uNum },
    vertexPars: 'attribute float aKind; attribute vec4 aA, aB, aC; varying vec3 vO, vON; flat varying vec4 vA, vB, vC; varying float vK;',
    vertexMain: `vO = position; vON = normal; vA = aA; vB = aB; vC = aC; vK = aKind;
      if ((aKind > 2.5 && aKind < 3.5 && aC.w > 0.5) || (aKind > 3.5 && aC.w < 0.5)) transformed = vec3(0.0);`,
    fragmentPars: 'uniform sampler2D uNum; varying vec3 vO, vON; flat varying vec4 vA, vB, vC; varying float vK;',
    fragmentMain: `
      albedo = vA.rgb;
      float shine = 0.0;
      if (vK < 0.5) shine = 1.0;
      else if (vK < 1.5) albedo = vec3(0.5, 0.52, 0.55);
      else if (vK < 2.5) {
        if (vB.w > 0.5) {
          float s = vO.x * 11.0 + 0.5, w = fwidth(s);
          albedo = mix(vec3(0.85), vec3(0.02), clamp((abs(fract(s) - 0.5) - 0.25) / max(w, 0.001) + 0.5, 0.0, 1.0) * step(vO.y, 0.47));
        } else {
          float front = step(vON.z, 0.0), h = mix(0.275, 0.225, front), w = h * 0.64, two = step(9.5, vA.w);
          float u = (front > 0.5 ? -vO.x : vO.x) / w, v = (vO.y - mix(0.1, 0.12, front)) / h, at = u * 0.94 + 0.5 * two + 0.5;
          vec2 dx = vec2(dFdx(u) * 0.094, dFdx(v)), dy = vec2(dFdy(u) * 0.094, dFdy(v));
          float cell = floor(at), on = step(0.0, at) * step(cell, two) * step(0.0, v) * step(v, 1.0) * step(0.35, abs(vON.z));
          float d = two > 0.5 && cell < 0.5 ? floor(vA.w / 10.0) : mod(vA.w, 10.0);
          vec2 t = textureGrad(uNum, vec2((d + fract(at)) / 10.0, v), dx, dy).rg * on;
          albedo = mix(mix(albedo, vC.rgb, smoothstep(0.35, 0.65, t.g)), vB.rgb, smoothstep(0.35, 0.65, t.r));
        }
      } else if (vK < 3.5) { float b = step(abs(vO.y + 0.2), 0.016); albedo = mix(albedo, vB.rgb, b); }
      if (!gl_FrontFacing) { n = -n; albedo *= 0.3; shine = 0.0; }
      vec3 e = normalize(uCamPos - vWorld);
      float g = pow(max(dot(n, normalize(e + uSunDir)), 0.0), 60.0) * shine;
      emissive = albedo * ${FLOOD} * uNight + (0.35 * g + 0.1 * shine * pow(1.0 - max(dot(n, e), 0.0), 3.0)) * uSunTint;`,
    side: THREE.DoubleSide,
  }));
  const gear = gearGeometry(THREE, merge), G = { helmet: instanced(gear.helmet, gearMat, N, true), pads: instanced(gear.pads, gearMat, N + 1, true), limb: instanced(gear.limb, gearMat, N * 4, false) };
  const paint = (mesh, i, a, aw, b, bw, c, cw) => [[a, aw], [b, bw], [c, cw]].forEach(([hex, w], k) => {
    const name = ['aA', 'aB', 'aC'][k], at = mesh.geometry.attributes[name] || mesh.geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(mesh.count * 4), 4)).attributes[name];
    _c.set(hex); at.setXYZW(i, _c.r, _c.g, _c.b, w);
  });
  const luma = (hex) => { _c.set(hex); return 0.2126 * _c.r + 0.7152 * _c.g + 0.0722 * _c.b; };
  root.add(G.helmet, G.pads, G.limb);

  // ---------------------------------------------------------------- players and the referee
  const hand = new THREE.Matrix4();
  let holder = -1, ballSpin = 0;
  function person(i, k, look0) {
    const c = ctx.characters.make(look0), a = { i, k, c, h: 0, sp: 0, hip: 0, still: 1, off: false, run: 0, back: -1, lean: 1, act: 0, seen: false, w: {}, t: {}, catch: { side: 0, up: 0, left: 1 } };
    for (const n of NAMES) a.w[n] = 0, a.t[n] = 0;
    c.over = () => pose(a);
    c.after = (J) => {
      if (i < N) {
        G.helmet.setMatrixAt(i, J[2]);
        G.limb.setMatrixAt(i * 4, J[8]); G.limb.setMatrixAt(i * 4 + 1, J[11]); G.limb.setMatrixAt(i * 4 + 2, J[4]); G.limb.setMatrixAt(i * 4 + 3, J[6]);
        G.pads.setMatrixAt(i, J[1]);
        if (i === holder) hand.copy(J[6]);
      } else G.pads.setMatrixAt(i, _m.copy(J[1]).scale(_s.set(0.82, 0.99, 0.95)));
    };
    root.add(c.object); people.push(a);
    return a;
  }
  teams.forEach((t, team) => {
    const sock = luma(t.trousers) < 0.35 ? '#F2F2EE' : luma(t.shirt) < 0.05 ? t.shirt : t.trim, sockBand = sock === '#F2F2EE' ? t.trim : '#F2F2EE';
    for (let k = 0; k < 7; k++) {
      const i = team * 7 + k;
      const a = person(i, k, { top: 'jersey', topColor: t.shirt, bottom: 'joggers', bottomColor: t.trousers, shoes: 'black sneakers', hairStyle: 'buzz', hat: 'none', hairColor: '#1F1813', skin: SKINS[(i * 7 + 3) % 5] });
      _c.set(t.trim); a.c.paint.set([_c.r, _c.g, _c.b], 12);   // the sleeve bands
      a.c.object.scale.set(SIZE[k] * WIDE[k], SIZE[k], SIZE[k] * WIDE[k]); a.size = SIZE[k];
      paint(G.helmet, i, t.helmet, 0, t.trim, 0, t.trim, 0);
      paint(G.pads, i, t.shirt, NUMBERS[team][k], t.number, 0, t.trim === t.number ? t.shirt : t.trim, 0);
      for (let j = 0; j < 4; j++) paint(G.limb, i * 4 + j, j < 2 ? sock : '#F2F2EE', 0, sockBand, 0, sock, j < 2 ? 0 : 1);
    }
  });
  const ref = person(N, 1, { top: 'polo', topColor: '#F2F2EE', bottom: 'joggers', bottomColor: '#1B1B1D', shoes: 'black sneakers', hairStyle: 'short', hat: 'GT cap', skin: SKINS[0] });
  ref.c.paint.set([0.01, 0.01, 0.012], (7) * 4); ref.c.paint.set([0.75, 0.75, 0.75], 8 * 4); ref.size = 1;   // a plain black cap
  paint(G.pads, N, '#FFFFFF', 0, '#000000', 1, '#000000', 0);
  ref.x = 0; ref.y = SIDE + 1.6; ref.sign = ''; ref.signT = 0;

  function pose(a) {
    const r = a.c.rot, c = a.c;
    if (a.hip) { r[PEL + 1] -= a.hip; r[SPI + 1] += a.hip; }   // the legs go where he runs, the chest faces the ball
    for (const n of NAMES) {
      const w = a.w[n];
      if (w < 0.004) continue;
      T.set(r);
      const y = POSE[n](a, a.t[n], a.catch);
      for (let j = 0; j < 39; j++) r[j] += (T[j] - r[j]) * w;
      if (y != null) c.pelvisY = mix(c.pelvisY, y, w);
    }
  }
  function blend(a, name, dt) {   // `name`: what he does now
    for (const n of NAMES) {
      const on = n === name || (n === a.also);
      a.w[n] = on ? Math.min(1, a.w[n] + dt * (IN[n] || 12)) : Math.max(0, a.w[n] - dt * (OUT[n] || 6));
      if (!on) a.t[n] += dt;
    }
  }

  // ---------------------------------------------------------------- the ball: it spins about its long axis along the flight; a kick turns end over end
  const TRAIL = 12, prof = [];
  for (let i = 0; i <= 14; i++) { const s = (i / 14) * 2 - 1; prof.push(new THREE.Vector2(0.086 * (1 - s * s) ** 0.75 + 1e-4, s * 0.142)); }
  const ballMat = keep(look.litMaterial({   // as in field_goal.js; a colour above 1 marks the trail, which only glows
    vertexPars: 'varying vec3 vO;', vertexMain: 'vO = position;', fragmentPars: 'varying vec3 vO;', transparent: true,
    fragmentMain: `
      if (vColor.r > 1.2) { albedo = vec3(0.0); emissive = vec3(1.0, 0.95, 0.8) * 0.9; alpha = (vColor.r - 1.2) * 0.5; }
      else {
        float a = abs(vO.y), lace = step(0.0, vO.z) * step(a, 0.06) * max(step(abs(vO.x), 0.007), step(abs(vO.x), 0.022) * step(0.6, fract(vO.y * 55.0)));
        albedo = mix(vColor, vec3(0.85), max(lace, step(0.082, a) * step(a, 0.1)));
        emissive = albedo * ${FLOOD} * uNight;
      }`,
  }));
  const ball = instanced(new THREE.LatheGeometry(prof, 12), ballMat, 1 + TRAIL, true);
  for (let i = 0; i <= TRAIL; i++) ball.setColorAt(i, i ? _c.setRGB(1.2 + 1.1 * (1 - i / (TRAIL + 1)), 1, 1) : _c.set('#8A4726'));
  ball.count = 1; ball.renderOrder = 5;
  root.add(ball);
  const B = { pos: new THREE.Vector3(), from: new THREE.Vector3(), q: new THREE.Quaternion(), vel: new THREE.Vector3(), last: new THREE.Vector3(), st: -1, i: -1, join: 9, loose: 9, trail: Array.from({ length: TRAIL }, () => new THREE.Vector3()), tn: 0, tt: 0 };
  const AXIS = new THREE.Vector3(0, 1, 0);
  function drawBall(s, dt) {
    const b = s.ball, held = b.st === BALL.HELD && b.i >= 0, fly = b.st === BALL.PASS || b.st === BALL.KICK;
    if (held !== (B.st === BALL.HELD) || (held && B.i !== b.i) || b.st !== B.st) {
      if (held) { B.join = 0; B.from.copy(B.pos); }
      if (fly) { B.tn = 0; B.tt = 0; B.join = 0; B.from.copy(B.pos); }
      if (b.st === BALL.GROUND && B.st === BALL.PASS) { B.loose = 0; }
    }
    if (!held && b.st !== B.st) B.last.set(NaN, 0, 0);
    B.st = b.st; B.i = b.i; B.join += dt;
    let scale = 1.18;
    if (held) {
      const a = people[b.i], w2 = a.w.pass, up = a.w.throw;
      _v.set(mix(-0.05, -0.07, w2), mix(-0.16, -0.3, Math.max(w2, up)), mix(-0.085, -0.09, w2)).applyMatrix4(hand);
      _w.setFromMatrixColumn(hand, 1).normalize();   // along the forearm under the arm, across it in both hands
      if (w2 > 0.5 || up > 0.5) _w.setFromMatrixColumn(hand, up > 0.5 ? 2 : 0).normalize();
      _q.setFromUnitVectors(AXIS, _w);
      B.q.slerp(_q, Math.min(1, dt * 22));
      B.vel.set(0, 0, 0);
    } else {
      toWorld(b.x, b.y, Math.max(0.1, b.z), _v);
      if (dt > 0 && B.last.x === B.last.x) { _w.copy(_v).sub(B.last).divideScalar(dt); if (_w.lengthSq() < 3000) B.vel.lerp(_w, 0.5); }
      B.last.copy(_v);
      if (fly) {
        if (B.vel.lengthSq() > 1) {
          _w.copy(B.vel).normalize();
          if (b.st === BALL.PASS) { _w.y += 0.12; _w.normalize(); ballSpin += dt * 62; _q.setFromUnitVectors(AXIS, _w).multiply(_m1q.setFromAxisAngle(AXIS, ballSpin)); } else {   // end over end
            ballSpin += dt * 13; _s.crossVectors(_w, UP).normalize(); _q.setFromUnitVectors(AXIS, _w.set(_w.x, 0, _w.z).normalize()).premultiply(_m1q.setFromAxisAngle(_s, ballSpin));
          }
          B.q.copy(_q);
        }
        scale = clamp(camera.position.distanceTo(_v) / (b.st === BALL.PASS ? 13 : 9), 1.25, 3);   // seen from far it is drawn larger
      } else if (B.loose < 1.2) {   // it hops on after it was dropped
        B.loose += dt; const u = B.loose;
        _v.y = place.y + 0.1 + Math.abs(Math.sin(u * 7)) * 0.7 * Math.exp(-3.4 * u); _v.addScaledVector(_w.set(B.vel.x, 0, B.vel.z), 0.18 * (1 - Math.exp(-2.5 * u)));
        B.q.multiply(_m1q.setFromAxisAngle(_s.set(1, 0, 0.3).normalize(), dt * 16 * Math.exp(-2 * u)));
      } else { _w.set(FX, b.z > 0.2 || s.phase === PHASE.KICK ? 3 : 0, FZ).normalize(); B.q.setFromUnitVectors(AXIS, _w); }
    }
    const k = ease(0, 0.16, B.join);
    B.pos.copy(_v); if (k < 1) B.pos.lerpVectors(B.from, _v, k);
    ball.setMatrixAt(0, _m.compose(B.pos, B.q, _s.setScalar(scale)));
    if (fly && !calm()) {
      if ((B.tt -= dt) <= 0) { B.tt = 0.022; for (let i = TRAIL - 1; i > 0; i--) B.trail[i].copy(B.trail[i - 1]); B.trail[0].copy(B.pos); B.tn = Math.min(TRAIL, B.tn + 1); }
    } else B.tn = 0;
    for (let i = 0; i < B.tn; i++) { const f = scale * 0.8 * (1 - i / (TRAIL + 1)); ball.setMatrixAt(i + 1, _m.compose(B.trail[i], B.q, _s.set(f, f * 1.2, f))); }
    ball.count = 1 + B.tn; ball.instanceMatrix.needsUpdate = true;
  }
  const _m1q = new THREE.Quaternion();

  // ---------------------------------------------------------------- marks on the turf: one flat mesh, its figures drawn in the shader
  const MARKS = 48, markGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const markCol = new THREE.InstancedBufferAttribute(new Float32Array(MARKS * 4), 4), markPar = new THREE.InstancedBufferAttribute(new Float32Array(MARKS * 4), 4);
  markGeo.setAttribute('aC', markCol); markGeo.setAttribute('aP', markPar);
  const LINE = 0, RING = 1, DASH = 2, ARROW = 3;
  const marks = instanced(markGeo, keep(look.unlitMaterial({
    transparent: true, depthWrite: false, polygonOffset: [-2, -6],
    vertexPars: 'attribute vec4 aC, aP; varying vec4 vC, vP; varying vec2 vQ;', vertexMain: 'vC = aC; vP = aP; vQ = position.xz;',
    fragmentPars: 'varying vec4 vC, vP; varying vec2 vQ;',
    fragmentMain: `   // vP: figure, its share 0..1, width and length in metres
      vec2 m = vQ * vP.zw, f = max(fwidth(m), vec2(0.002)), h = vP.zw * 0.5;
      float a = clamp((h.x - abs(m.x)) / f.x, 0.0, 1.0) * clamp((h.y - abs(m.y)) / f.y, 0.0, 1.0);
      if (vP.x > 2.5) {   // arrow along -z
        float y = m.y + h.y, head = min(0.36 * vP.w, vP.z * 1.1), w = y < head ? h.x * y / head : h.x * 0.3;
        a *= clamp((w - abs(m.x)) / f.x, 0.0, 1.0);
      } else if (vP.x > 1.5) a *= smoothstep(0.0, f.y * 1.5, abs(fract(m.y / 1.5 + vP.y) - 0.5) * 1.5 - 0.3);
      else if (vP.x > 0.5) {
        float r = length(m), t = fract(atan(m.x, -m.y) / 6.2832 + 1.0), w = 0.1 + 0.02 * h.x, e = fwidth(r);
        a = clamp((h.x - r) / e, 0.0, 1.0) * clamp((r - h.x + w) / e, 0.0, 1.0) * (t < vP.y ? 1.0 : 0.22);
      }
      albedo = vC.rgb; alpha = a * vC.a;`,
  })), MARKS);
  marks.renderOrder = 2; field.add(marks);
  const HEX = Object.fromEntries(Object.entries({ blue: '#2E7BFF', gold: '#FFC81E', white: '#FFFFFF', ball: '#FFE9A8' }).map(([k, h]) => [k, look.linV(h)]));
  let nm = 0;
  function mark(kind, x, y, w, l, turn, c, alpha, share = 1) {   // at field x, y; `turn`: heading of its length
    if (nm >= MARKS) return;
    marks.setMatrixAt(nm, _m.compose(_v.set(y, 0.03 + 0.0006 * nm, -x), _q.setFromAxisAngle(UP, -turn), _s.set(w, 1, l)));
    markCol.setXYZW(nm, c.x, c.y, c.z, alpha); markPar.setXYZW(nm++, kind, share, w, l);
  }
  function drawMarks(s, v) {
    nm = 0;
    const ph = s.phase, live = ph === PHASE.LIVE, b = s.ball, kicking = ph === PHASE.KICK || ph === PHASE.FLY, d = dir(s.off);
    if ((ph === PHASE.PICK || ph === PHASE.SET || live || ph === PHASE.DEAD) && s.down > 0) {
      mark(LINE, s.los, 0, 0.26, SIDE * 2, Math.PI / 2, HEX.blue, live ? 0.6 : 0.85);
      if (Math.abs(s.ltg) < GOAL - 0.2) mark(LINE, s.ltg, 0, 0.3, SIDE * 2, Math.PI / 2, HEX.gold, 0.9);
    }
    const m = v.mine;
    if (ph === PHASE.SET && m >= 0 && (m < 7 ? 0 : 1) === s.off && s.play[0] >= 0 && s.play[0] < OFFENCE.length) {   // his own team's routes, thin
      const O = OFFENCE[s.play[0]], at = (p, o) => { o[0] = s.los + d * p[0]; o[1] = clamp(s.by + d * s.side * p[1], -22.5, 22.5); return o; };
      O.routes.forEach((route, k) => {
        if (!route?.length || !(O.targets.includes(k) || O.run === k)) return;
        at(O.spots[k], P0);
        const mineOne = m % 7 === k;
        route.forEach((p, j) => {
          at(p, P1);
          const dx = P1[0] - P0[0], dy = P1[1] - P0[1], l = Math.hypot(dx, dy), h = Math.atan2(dy, dx);
          if (l > 0.3) mark(j === route.length - 1 ? ARROW : LINE, P0[0] + dx / 2, P0[1] + dy / 2, j === route.length - 1 ? 0.75 : 0.22, l, h, mineOne ? HEX.gold : HEX.white, mineOne ? 0.8 : 0.45);
          P0[0] = P1[0]; P0[1] = P1[1];
        });
      });
    }
    if (ph !== PHASE.BREAK && ph !== PHASE.END) for (let i = 0; i < N; i++) {
      if (!s.who[i] || people[i].w.down > 0.5) continue;
      if (i === m) mark(RING, people[i].x, people[i].y, 1.75, 1.75, s.hd[i], HEX.gold, 0.95, clamp(s.en[i] / 100, 0, 1));
      else mark(RING, people[i].x, people[i].y, 1.5, 1.5, 0, HEX.white, 0.5);
    }
    if (live && b.st === BALL.PASS) { const u = clamp(b.t / Math.max(1, b.T), 0, 1), w = mix(4.4, 2, u); mark(RING, b.x1, b.y1, w, w, 0, HEX.ball, 0.9); }
    if (ph === PHASE.KICK && !punting(s) && s.tick > 50) { const h = Math.atan2(-b.y, d * END - b.x) + kickAngle(s); mark(ARROW, b.x + 4.6 * Math.cos(h), b.y + 4.6 * Math.sin(h), 1.1, 7, h, HEX.gold, 0.95); }
    if (live && m >= 0 && b.st === BALL.HELD && b.i !== m && b.i >= 0 && !api.at(b.i, P2).on) {   // the runner is out of the picture: this way
      const h = Math.atan2(s.py[b.i] - s.py[m], s.px[b.i] - s.px[m]);
      mark(ARROW, s.px[m] + 2.3 * Math.cos(h), s.py[m] + 2.3 * Math.sin(h), 0.9, 1.7, h, HEX.gold, 0.95);
    }
    marks.count = nm; marks.instanceMatrix.needsUpdate = markCol.needsUpdate = markPar.needsUpdate = true;
  }
  const P0 = [0, 0], P1 = [0, 0], P2 = { x: 0, y: 0, on: false };

  // ---------------------------------------------------------------- crowd: cards of five people on the rows of the stands
  const uCrowd = { value: new THREE.Vector4(0, 0, 0, 0) };   // home up, visitors up, time of the wave, 0
  let crowd = null;
  function buildCrowd(rects, rows) {   // rows: [x0, y, z0, x1, z1, dx, dz] in the world, one row of seats and the way it looks (a room knows them)
    const spots = [], STEP = 0.8, W = 2.75, seat = (x, z, top) => col.groundAt(x, z, top, 0);
    for (const [x0, z0, x1, z1, top] of rects) {
      const alongZ = z1 - z0 > x1 - x0, back = alongZ ? (x0 + x1) / 2 > place.x ? 1 : -1 : (z0 + z1) / 2 > place.z ? 1 : -1;   // up the stand, away from the field
      const lo = alongZ ? x0 : z0, hi = alongZ ? x1 : z1, a0 = alongZ ? z0 : x0, a1 = alongZ ? z1 : x1;
      for (let q = lo + 0.2; q < hi; q += STEP) for (let a = a0 + W / 2; a < a1 - W / 2; a += W) {
        const x = alongZ ? q : a, z = alongZ ? a : q, h = seat(x, z, top);
        if (h < place.y + 1) continue;
        const bx = alongZ ? back * STEP : 0, bz = alongZ ? 0 : back * STEP, rise = Math.abs(seat(x + bx, z + bz, top) - h), fall = Math.abs(seat(x - bx, z - bz, top) - h);
        if (!((rise > 0.2 && rise < 0.9) || (fall > 0.2 && fall < 0.9))) continue;
        const ex = alongZ ? 0 : 1.2, ez = alongZ ? 1.2 : 0;   // a card lies on one row from end to end
        if (Math.abs(seat(x + ex, z + ez, top) - h) > 0.12 || Math.abs(seat(x - ex, z - ez, top) - h) > 0.12) continue;
        spots.push(x, h, z, alongZ ? (back > 0 ? -Math.PI / 2 : Math.PI / 2) : back > 0 ? Math.PI : 0);
      }
    }
    for (const [x0, y, z0, x1, z1, dx, dz] of rows) {
      const l = Math.hypot(x1 - x0, z1 - z0), m = Math.round(l / W);
      for (let i = 0; i < m; i++) { const t = (i + 0.5) / m; spots.push(mix(x0, x1, t), y, mix(z0, z1, t), Math.atan2(dx, dz)); }
    }
    const all = spots.length / 4, most = (rows.length ? 8000 : 5000) * (ctx.quality.detail < 0.7 ? 0.5 : 1), n = Math.min(all, most);
    if (!n) return null;
    const geo = keep(new THREE.InstancedBufferGeometry()), plane = new THREE.PlaneGeometry(2.7, 1.3).translate(0, 0.62, 0), at = new Float32Array(n * 4), seed = new Float32Array(n * 2);
    geo.index = plane.index; geo.setAttribute('position', plane.attributes.position); geo.setAttribute('normal', plane.attributes.normal); geo.setAttribute('uv', plane.attributes.uv);
    for (let i = 0; i < n; i++) {
      const j = Math.floor((i * all) / n) * 4;
      at.set(spots.slice(j, j + 4), i * 4);
      const fx = (spots[j] - place.x) * FX + (spots[j + 2] - place.z) * FZ, fy = (spots[j] - place.x) * RX + (spots[j + 2] - place.z) * RZ;
      seed[i * 2] = (i * 37) % 251; seed[i * 2 + 1] = fx < -24 && fy < -30 ? 1 : 0;   // the visitors sit together in one corner
    }
    geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 2));
    geo.instanceCount = n;
    const shirts = teams.flatMap((t) => [look.linV(t.helmet), look.linV(luma(t.trim) > 0.6 ? t.number : t.trim), look.linV('#E9E7DF')]);
    const mesh = new THREE.Mesh(geo, keep(look.litMaterial({
      uniforms: { uCrowd, uShirt: { value: shirts } },
      vertexPars: 'attribute vec4 aAt; attribute vec2 aSeed; uniform vec4 uCrowd; varying vec2 vU; flat varying vec3 vS;',
      vertexMain: `vU = vec2(uv.x * 5.0, position.y);
        float up = mix(uCrowd.x, uCrowd.y, aSeed.y) * smoothstep(-0.5, 0.4, sin(aAt.x * 0.09 + aAt.z * 0.07 - uCrowd.z * 3.0) + 0.6);
        vS = vec3(aSeed, up);
        transformed.y *= 1.0 + 0.32 * up + 0.015 * sin(uTime * 3.0 + aSeed.x);
        float c = cos(aAt.w), s = sin(aAt.w);
        transformed = vec3(transformed.x * c, transformed.y, transformed.x * -s) + aAt.xyz;
        objectNormal = normalize(vec3(s, 0.5, c));`,
      fragmentPars: 'uniform vec3 uShirt[6]; varying vec2 vU; flat varying vec3 vS;',
      fragmentMain: `
        float who = floor(vU.x), x = (fract(vU.x) - 0.5) * 0.54, y = vU.y, r1 = hash2(vec2(vS.x + who * 13.0, who)), r2 = hash2(vec2(who * 7.0 + 3.0, vS.x)), r3 = hash2b(vec2(vS.x, who));
        x += (r2 - 0.5) * 0.06; y -= (r1 - 0.5) * 0.09;
        float head = 1.0 - smoothstep(0.1, 0.125, length(vec2(x, (y - 1.02) * 0.85)));
        float trunk = step(abs(x), 0.2 - 0.07 * smoothstep(0.72, 0.9, y)) * step(y, 0.9), arms = step(0.55, vS.z) * step(r1, 0.85) * step(abs(abs(x) - 0.19 - 0.04 * (y - 0.8)), 0.035) * step(0.7, y) * step(y, 1.2);
        if (r3 > 0.94 || max(max(head, trunk), arms) < 0.5) discard;
        int t = vS.y > 0.5 ? 3 : 0;
        vec3 shirt = r1 < 0.36 ? uShirt[t] : r1 < 0.7 ? uShirt[t + 1] : r1 < 0.9 ? uShirt[t + 2] : vec3(0.12 + 0.3 * r2, 0.14, 0.2);
        vec3 skin = mix(vec3(0.75, 0.46, 0.3), vec3(0.12, 0.055, 0.03), r2);
        albedo = trunk > 0.5 ? (y < 0.3 ? vec3(0.05, 0.06, 0.09) + 0.1 * r3 : shirt * (0.8 + 0.3 * r3)) : y > 1.06 && head > 0.5 && arms < 0.5 ? (r3 < 0.35 ? uShirt[t] : vec3(0.05, 0.03, 0.02) + 0.16 * r3 * r3) : skin;
        shadeK = 0.72 + 0.28 * smoothstep(0.1, 0.8, y);
        emissive = albedo * 0.3 * uNight;`,
    })));
    mesh.frustumCulled = false; mesh.layers.enable(5); mesh.name = 'football crowd';
    root.add(mesh);
    return mesh;
  }
  if (place.crowd?.length || place.rows?.length) crowd = buildCrowd(place.crowd || [], place.rows || []);

  // ---------------------------------------------------------------- camera: always looks the way your team attacks, and stays over the field
  const fov0 = camera.fov, cam = { pos: new THREE.Vector3(), look: new THREE.Vector3() }, eye = { x: 0, y: 0, h: 8, lx: 0, ly: 0, lh: 1, fov: 58, on: false };
  const TALL = 86;   // degrees, upright screens
  function moveCamera(s, v, dt) {
    const D = dir(v.team), b = s.ball, ph = s.phase, m = v.mine, tall = camera.aspect < 1, attack = s.off === v.team, los = s.los * D;
    const tanV = Math.tan((tall ? TALL / 2 : 29) * R), tanH = tanV * camera.aspect;
    const bi = b.st === BALL.HELD ? b.i : -1, bu = (bi >= 0 ? s.px[bi] + s.ox[bi] : b.x) * D, by = bi >= 0 ? s.py[bi] + s.oy[bi] : b.y;
    const kick = (ph === PHASE.KICK || ph === PHASE.FLY || (ph === PHASE.DEAD && eye.kick)) && !(ph === PHASE.DEAD && s.tick > 100), punt = kick && punting(s);
    eye.kick = kick;
    // u: along, the way we attack. Where the camera stands (u, y, h) and what it looks at (lu, ly, lh)
    let u, y, h, lu, ly, lh = 1;
    const deep = bi >= 0 || (ph === PHASE.DEAD && s.res.why === WHY.TOUCHDOWN), last = deep ? -53.4 - 6 * ease(-49, -52, bu) : -54;   // in front of our own posts, behind them only for somebody who has the ball deep in our end zone
    const ours = bi >= 0 && !attack && (bi < 7 ? 0 : 1) === v.team;   // we took the ball away and run back with it
    const reach = tall ? clamp(18.2 / tanH, 23, 42) : 0, wide = tall ? reach * 0.77 : 18.4, high = tall ? reach * 0.65 : 8.7;   // the whole line-up is in the picture, 35 m from left to right
    if (kick && !punt) {
      const bx = b.x0 || b.x, u0 = (ph === PHASE.KICK ? b.x : bx) * D, y0 = ph === PHASE.KICK ? b.y : b.y0, px = attack ? END : -END, l = Math.hypot(px - u0, y0) || 1;
      if (attack) { const back = tall ? 13 : 9.5; u = u0 - (back * (px - u0)) / l; y = y0 + (back * y0) / l; h = tall ? 4.6 : 3.4; lu = px; ly = 0; lh = 4.6; if (ph !== PHASE.KICK) { const go = b.T ? b.t / b.T : 1; u = Math.min(u + (px - u0) * 0.5 * go, 45); h += 2.2 * go; lh = mix(Math.max(3, b.z), 4.6, 0.4); } }   // after the ball, up to the goal line
      else { u = -59; y = 0; h = 5.4; lu = Math.max(bu, -40); ly = by * 0.6; lh = mix(1.6, b.z, 0.6); }   // theirs: from behind our own posts, the ball comes at us. We go on looking up the field when it is past us
    } else if (punt) {
      const land = ph === PHASE.FLY ? b.x1 * D : los - 28;   // it comes down 38 yards this side of the line
      if (attack) { u = bu - wide * 0.8; h = high; lu = bu + 12; } else { u = Math.min(bu, land) - wide; h = high; lu = u + 26; lh = mix(1, b.z, 0.7); }
      y = by * 0.7; ly = by;
    } else if (ph === PHASE.LIVE && (ours || attack) && (ours ? true : bi >= 0 ? bu > los - 1 || (m >= 0 && bi !== m && bi % 7 !== 0) || bi % 7 === 1 : false)) {   // a runner of ours
      const open = ours ? 0.6 : ease(los - 3, los + 6, bu); u = bu - mix(wide * 0.8, tall ? 13 : 9.5, open); h = mix(high * 0.85, tall ? 8 : 5, open); y = by * 0.86; lu = bu + 9; ly = by;
    } else if (ph === PHASE.LIVE && b.st === BALL.PASS && attack) { const near = ease(0.2, 1, b.t / Math.max(1, b.T)); u = bu - mix(wide * 0.85, tall ? 14 : 11, near); h = mix(high * 0.95, tall ? 9 : 6, near); y = by * 0.8; lu = bu + 8; ly = by; }   // nearer as the ball comes down
    else if (ph === PHASE.LIVE && m >= 0 && !attack) {   // we chase: both, the ball and you
      const mu = s.px[m] * D, my = s.py[m], low = Math.min(mu, bu), half = Math.abs(by - my) / 2 + 3;
      const back = clamp(Math.max(tall ? 13 : 9.5, half / tanH), 9, 34); u = Math.max(low - back, last); h = (tall ? 8 : 5.6) + 0.22 * (back - 9) + 0.06 * Math.abs(mu - bu); lu = mix(Math.max(mu, bu), low, 0.45) + 2;
      const room = Math.max(4, bu - u) * tanH * 0.6; ly = clamp((by + my) / 2, by - room, by + room); y = ly * 0.94;   // too far apart for the picture: then the ball
    } else {   // line-up, drop back, the end of a play
      const c = ph === PHASE.DEAD && !attack ? bu : ph === PHASE.DEAD ? bu : ph === PHASE.LIVE ? Math.min(los, Math.max(bu + 5, los - 3)) : los;
      u = Math.max(c - (tall && ph === PHASE.DEAD ? 23 : wide), last); h = high * clamp((c - u) / wide, 0.6, 1); y = ph === PHASE.DEAD ? by * 0.7 : s.by * 0.95; lu = c + (tall ? 0 : 7); ly = ph === PHASE.DEAD ? by * 0.8 : s.by * 0.95;
      if (tall && ph !== PHASE.DEAD) {   // no room behind: higher. The quarterback stands at two thirds of the height, over the thumbs
        const back = c - u; h = clamp(Math.sqrt(Math.max(0, reach * reach - back * back)), high, 30);
        lu = u + (h - 1) / Math.tan(Math.atan2(h - 1, Math.max(4, back - 4.6)) - Math.atan(0.32 * tanV));
      }
    }
    if (!(kick && !punt)) u = clamp(u, last, 53.4);
    u = clamp(u, -59.5, 59.5); y = clamp(y, -20, 20);
    if (calm()) { h = kick ? h : high; }
    const down = Math.atan2(h - 1, Math.max(0.5, bu - u)) - Math.atan(tanV) * 0.75;   // the ball close by: look down far enough to keep it in the picture
    if (ph === PHASE.LIVE && down > 0.05) lu = Math.min(lu, u + h / Math.tan(down));
    const ahead = Math.max(6, lu - u); lu = u + ahead; ly = clamp(ly, y - ahead * 0.45, y + ahead * 0.45);   // never more than 25 degrees to the side
    const far = Math.hypot(u * D - eye.x, y - eye.y), snap = !eye.on || far > 75 || ((ph === PHASE.PICK || ph === PHASE.BREAK) && eye.ph !== ph && far > 30);   // a cut to a new drive or half far away: no flight over empty grass
    eye.ph = ph;
    const k = snap ? 1 : 1 - Math.exp(-(ph === PHASE.LIVE || punt ? 5 : 3) * dt), kl = snap ? 1 : 1 - Math.exp(-5 * dt);
    let dx = (u * D - eye.x) * k, dy = (y - eye.y) * k; const l = Math.hypot(dx, dy), most = 25 * dt;
    if (!snap && l > most) { dx *= most / l; dy *= most / l; }
    eye.x += dx; eye.y += dy; eye.h += (h - eye.h) * k; eye.lx += (lu * D - eye.lx) * kl; eye.ly += (ly - eye.ly) * kl; eye.lh += (lh - eye.lh) * kl; eye.on = true;
    toWorld(eye.x, eye.y, eye.h, cam.pos);
    cam.pos.y = Math.max(cam.pos.y, col.groundAt(cam.pos.x, cam.pos.z, cam.pos.y, 0) + 1.5);
    // the look point never falls behind or beside the camera while both glide
    const la = Math.max(4, (eye.lx - eye.x) * D); toWorld(eye.x + la * D, clamp(eye.ly, eye.y - la * 0.47, eye.y + la * 0.47), eye.lh, cam.look);
    const fov = tall ? TALL : 58;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.position.copy(cam.pos); camera.lookAt(cam.look); camera.updateMatrixWorld();   // main.js does it again; `at` needs it now
    ctx.camOverride = cam;
  }

  // ---------------------------------------------------------------- sound: all of it into one bus on the ambience level
  const S = { bus: null, hum: null, level: 0, loops: [] };
  function soundOn() {
    const ac = audio.ac;
    if (S.bus || !ac) return;
    S.bus = ac.createGain(); S.bus.connect(audio.amb); S.hum = ac.createGain(); S.hum.gain.value = 0; S.hum.connect(S.bus);
    const loop = (d, g, ...filters) => {
      const buf = ac.createBuffer(1, d.length, 22050), src = ac.createBufferSource(), gain = ac.createGain();
      buf.copyToChannel(d, 0); src.buffer = buf; src.loop = true; gain.gain.value = g;
      let n = src; for (const [type, f, q] of filters) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; n.connect(b); n = b; }
      n.connect(gain).connect(S.hum); src.start(); S.loops.push(src);
    };
    const noise = noiseLoop();
    loop(noise, 0.5, ['bandpass', 620, 0.7]); loop(noise, 0.22, ['bandpass', 1500, 0.9]); loop(murmurLoop(), 0.9);
  }
  const noise = (dur, gain, filter, f, o) => audio.noise({ dur, gain, filter, f, dest: S.bus, ...o }), tone = (type, f, dur, gain, o) => audio.tone({ type, f, dur, gain, dest: S.bus, ...o });
  const SND = {
    snap() { noise(0.05, 0.16, 'lowpass', 900, { attack: 0.002 }); },
    pads(k = 1) { noise(0.09, 0.3 * k, 'lowpass', 700, { attack: 0.002 }); noise(0.05, 0.14 * k, 'bandpass', 2400, { attack: 0.001, q: 1.4 }); tone('sine', 110, 0.14, 0.2 * k, { f1: 48, attack: 0.002 }); },
    toss() { noise(0.22, 0.07, 'bandpass', 900, { f1: 2100, q: 1.2, attack: 0.05 }); },
    grab() { noise(0.045, 0.28, 'bandpass', 1300, { q: 0.9, attack: 0.001 }); tone('sine', 190, 0.07, 0.1, { f1: 90, attack: 0.001 }); },
    boot() { noise(0.12, 0.3, 'lowpass', 420, { attack: 0.003 }); tone('sine', 130, 0.16, 0.25, { f1: 55, attack: 0.003 }); },
    drop() { for (const at of [0, 0.26, 0.45]) tone('sine', 120, 0.08, 0.09, { f1: 70, at, attack: 0.002 }); },
    whistle(long) {   // a pea whistle: a high tone that trembles
      const ac = audio.ac, t = ac.currentTime, o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(), d = long ? 0.7 : 0.32;
      o.type = 'triangle'; o.frequency.value = 2850; l.frequency.value = 38; lg.gain.value = 170; l.connect(lg).connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.02); g.gain.setValueAtTime(0.05, t + d - 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(S.bus); o.start(t); l.start(t); o.stop(t + d); l.stop(t + d);
    },
    cheer(k) {   // thousands of them: noise that swells, and a few voices out of it
      const d = 1.4 + 2.4 * k;
      noise(d, 0.2 * k, 'bandpass', 900, { f1: 1250, q: 0.5, attack: 0.18 }); noise(d * 0.8, 0.07 * k, 'bandpass', 2600, { q: 0.8, attack: 0.12 });
      for (let i = 0; i < 4 + 6 * k; i++) tone('sawtooth', 330 + Math.random() * 260, 0.5 + Math.random() * 0.5, 0.006 * k, { f1: 560 + Math.random() * 300, at: Math.random() * d * 0.5, attack: 0.09 });
    },
    groan(k) { noise(1.5, 0.13 * k, 'bandpass', 640, { f1: 330, q: 0.8, attack: 0.15 }); for (let i = 0; i < 4; i++) tone('sawtooth', 210 + Math.random() * 60, 0.9, 0.007 * k, { f1: 130, at: Math.random() * 0.2, attack: 0.12 }); },
  };
  const was = { phase: -1, st: -1, i: -1, act: new Uint8Array(N), off: 0, count: -1, t: 9 }, up = [0, 0];
  const react = (team, k) => {   // the ground is full of home supporters; the visitors' corner answers
    up[team] = Math.max(up[team], k); if (!S.bus) return;
    if (team === 0) SND.cheer(k); else { SND.cheer(k * 0.35); SND.groan(k); }
  };
  function events(s, dt) {
    soundOn();
    const b = s.ball, r = s.res, on = S.bus && was.phase >= 0 && audio.ac.state === 'running', ph = s.phase;
    was.t += dt;
    if (was.phase >= 0) {
      if (on) {
        if (ph === PHASE.LIVE && was.phase === PHASE.SET) { SND.snap(); was.t = 0; }
        if (ph === PHASE.LIVE && was.t > 0.35 && was.t - dt <= 0.35) SND.pads(0.5);   // the lines meet
        if (b.st === BALL.PASS && was.st !== BALL.PASS) SND.toss();
        if (b.st === BALL.KICK && was.st !== BALL.KICK) SND.boot();
        if (b.st === BALL.HELD && was.st === BALL.PASS) SND.grab();
        if (b.st === BALL.GROUND && was.st === BALL.PASS) SND.drop();
        for (let i = 0; i < N; i++) if (s.act[i] === ACT.DOWN && was.act[i] !== ACT.DOWN) SND.pads(1);
      }
      if (b.st === BALL.HELD && was.st === BALL.PASS && b.i >= 0) react(b.i < 7 ? 0 : 1, (b.i < 7 ? 0 : 1) === s.off ? 0.5 : 0.9);
      if (ph === PHASE.DEAD && was.phase !== PHASE.DEAD) {
        if (on) SND.whistle(r.why === WHY.TOUCHDOWN || r.why === WHY.SAFETY);
        const by = r.i >= 0 ? (r.i < 7 ? 0 : 1) : s.off, d = 1 - s.off;
        if (r.why === WHY.TOUCHDOWN) react(by, 1);
        else if (r.why === WHY.GOOD) react(s.off, 0.8);
        else if (r.why === WHY.MISSED || r.why === WHY.SAFETY || r.why === WHY.DOWNS) react(d, 0.7);
        else if (r.why === WHY.INCOMPLETE) react(d, 0.35);
        else if (r.yd >= 10) react(s.off, 0.6);
        else if (r.yd < 0) react(d, 0.45);
        ref.sign = r.why === WHY.TOUCHDOWN || r.why === WHY.GOOD ? 'good' : r.why === WHY.INCOMPLETE || r.why === WHY.MISSED ? 'no' : gained(s) && (r.why === WHY.TACKLE || r.why === WHY.OUT) ? 'first' : '';
        ref.signT = ref.sign === 'good' ? 2.6 : 1.8;
      }
      if (on && ph === PHASE.END && was.phase !== ph) SND.whistle(true);
    }
    was.phase = ph; was.st = b.st; was.i = b.i; was.act.set(s.act);
    // the crowd: how loud, and who stands
    const hot = ph === PHASE.LIVE ? (b.st === BALL.PASS ? 1 : 0.7) : ph === PHASE.SET ? 0.5 + 0.12 * s.down : 0.4;
    S.level += (hot - S.level) * Math.min(1, dt * (hot > S.level ? 4 : 1.2));
    if (S.hum) S.hum.gain.value = ctx.state === 'play' ? 0.11 * S.level : 0.03;
    up[0] = Math.max(0, up[0] - dt * 0.28); up[1] = Math.max(0, up[1] - dt * 0.28);
    const k = calm() ? 0 : 1, c = uCrowd.value; c.x += (Math.min(1, up[0] * 1.6) * k - c.x) * Math.min(1, dt * 5); c.y += (Math.min(1, up[1] * 1.6) * k - c.y) * Math.min(1, dt * 5); c.z += dt * k;
  }

  // ---------------------------------------------------------------- a frame
  const DOING = { [ACT.THROW]: 'throw', [ACT.DODGE]: 'dodge', [ACT.DIVE]: 'dive', [ACT.DOWN]: 'down', [ACT.BLOCK]: 'block', [ACT.CHEER]: 'cheer', [ACT.KICK]: 'kick', [ACT.STANCE]: 'set' };
  function drawPlayers(s, dt) {
    const b = s.ball, ph = s.phase, live = ph === PHASE.LIVE;
    holder = b.st === BALL.HELD ? b.i : -1;
    const bx = holder >= 0 ? s.px[holder] : b.x, by = holder >= 0 ? s.py[holder] : b.y, d = dir(s.off), runs = s.off * 7, placed = (ph === PHASE.KICK || ph === PHASE.FLY) && !punting(s);
    for (let i = 0; i < N; i++) {
      const a = people[i], c = a.c, vx = s.vx[i], vy = s.vy[i]; let x = s.px[i] + s.ox[i], y = s.py[i] + s.oy[i];
      const sp = Math.hypot(vx, vy), act = s.act[i], team = i < 7 ? 0 : 1, home = dir(team) > 0 ? 0 : Math.PI;
      a.off = team === s.off;
      // the kicker runs the last step up to the ball (the simulation leaves him 1.5 m behind it)
      a.run = clamp(a.run + (placed && act === ACT.KICK ? dt / 0.16 : -dt / 0.7), 0, 1);
      if (a.run > 0) { const to = s.los - d * 6.75; if (Math.abs(to - x) < 3) { x += (to - x) * a.run; y += (s.by - d * 0.14 - y) * a.run; } }
      a.x = x; a.y = y;
      const holds = i === runs + 1 && placed && sp < 1.5 && !act;
      const passer = i === holder && live && i === runs && (s.los - s.px[i]) * d > 0.3;
      if (act !== a.act) { if (act === ACT.DOWN) { a.back = a.act !== ACT.DIVE && (s.count + i) % 3 === 0 ? 1 : -1; a.lean = i % 2 ? 1 : -1; a.fell = a.act === ACT.DIVE ? 0.5 : 0; } a.act = act; }
      // which way he looks
      let face = s.hd[i];
      const lying = act === ACT.DIVE || act === ACT.DOWN;
      if (!lying) {
        if (act === ACT.THROW) face = b.st === BALL.PASS ? Math.atan2(b.y1 - y, b.x1 - x) : b.from >= 0 && b.from !== i ? Math.atan2(s.py[b.from] - y, s.px[b.from] - x) : home;
        else if (passer && sp < 7) face = home;
        else if (holds) face = Math.atan2(s.by - y, s.los - d * 6.4 - x);
        else if (ph === PHASE.SET || act === ACT.STANCE || ph === PHASE.KICK) face = home;
        else if (live && !a.off && sp < 3.5) face = Math.atan2(by - y, bx - x);
        else if (sp < 0.6) face = live || ph === PHASE.DEAD || (ph === PHASE.FLY && s.tick > 26 + (i * 5) % 14) ? (i === holder ? s.hd[i] : Math.atan2(by - y, bx - x)) : home;
      }
      if (!a.seen) { a.h = face; a.seen = true; }
      a.h = wrap(a.h + wrap(face - a.h) * (lying ? 1 - Math.exp(-5 * dt) : 1 - Math.exp(-11 * dt)));
      // feet go where he goes: turned hips up to 100 degrees off, else backwards
      let off = sp > 0.5 && !lying ? wrap(Math.atan2(vy, vx) - a.h) : 0, back = false;
      if (Math.abs(off) > 100 * R) { off = wrap(off + Math.PI); back = true; }
      a.hip += (clamp(off, -75 * R, 75 * R) * 0.85 - a.hip) * Math.min(1, dt * 9);
      a.still = 1 - ease(0.5, 1.8, sp);
      const p0 = c.phase;
      c.update(dt, lying ? 0 : sp / a.size);
      if (back) { c.phase = 2 * p0 - c.phase; c.phase -= Math.floor(c.phase); }
      c.landT = Math.max(c.landT, 0.35);
      // what he does
      let now = DOING[act] || '';
      const t = s.at[i] / HZ;
      if (now) a.t[now] = t + (act === ACT.DOWN ? a.fell : 0);   // after a dive he lies already
      if (act === ACT.DODGE && t < 0.08) { const side = Math.sin(wrap(Math.atan2(vy, vx) - s.hd[i])); a.lean = side < 0 ? 1 : -1; }
      let reach = false;
      if (b.st === BALL.PASS && !lying && b.i === i) {
        const left = (b.T - b.t) / HZ, dx = b.x - x, dy = b.y - y;
        if ((reach = left < 0.5 && Math.hypot(b.x1 - x, b.y1 - y) < 4)) { a.catch.side = -wrap(Math.atan2(dy, dx) - a.h); a.catch.up = Math.atan2(b.z - 1.45, Math.max(0.4, Math.hypot(dx, dy))); a.catch.left = left; }
      }
      if (reach || (act === ACT.CATCH && t < 0.16)) now = 'catch';
      else if (passer && !now) now = 'pass';
      a.also = i === holder && !passer && act !== ACT.THROW && act !== ACT.DOWN ? 'tuck' : i === holder && act === ACT.DODGE ? 'stiff' : '';
      if (!now && ph === PHASE.SET) now = 'set';
      if (holds) now = 'hold';
      let up = 0;
      if (placed && ph === PHASE.FLY && !a.off && i % 7 < 3) { const j = (s.tick - 4 - (i % 7) * 4) / 34; if (j > 0 && j < 1) { now = 'leap'; up = 2.2 * j * (1 - j); } }   // three of them jump at the ball
      else if (placed && ph === PHASE.FLY && s.tick > 44 && now === 'block') now = '';
      blend(a, now, dt);
      toWorld(x, y, up, c.object.position); c.object.rotation.y = -(place.yaw + a.h);
      const far = camera.aspect < 1 ? 1 + 0.35 * ease(20, 36, camera.position.distanceTo(c.object.position)) : 1;   // on an upright phone the whole line-up only fits from far away: drawn larger there
      if (far !== a.far) { a.far = far; c.object.scale.set(a.size * WIDE[i % 7] * far, a.size * far, a.size * WIDE[i % 7] * far); }
    }
    // The referee: beside the line, on the side without the ball, and along with the play
    const side = ref.y > 0 ? 1 : -1, gx = clamp(live || ph === PHASE.DEAD ? mix(s.los, bx, 0.8) : kickPhase(ph) ? d * 50 : s.los, -52, 52), gy = side * (SIDE + (kickPhase(ph) ? -12 : 1.6)), rx = gx - ref.x, ry = gy - ref.y, rl = Math.hypot(rx, ry), rv = Math.min(6.5, Math.max(0, rl - 0.4) * 2.2);
    if (!ref.seen) { ref.x = gx; ref.y = gy; ref.seen = true; }
    ref.v = mix(ref.v || 0, rv, Math.min(1, dt * 5));
    if (rl > 0.05) { ref.x += (rx / rl) * ref.v * dt; ref.y += (ry / rl) * ref.v * dt; }
    const rf = ref.v > 1.2 ? Math.atan2(ry, rx) : ref.sign === 'first' ? (d > 0 ? 0 : Math.PI) : Math.atan2(by - ref.y, bx - ref.x);
    ref.h = wrap(ref.h + wrap(rf - ref.h) * (1 - Math.exp(-8 * dt)));
    ref.signT -= dt; ref.still = 1; blend(ref, ref.signT > 0 && ref.v < 3 ? ref.sign : '', dt);
    ref.c.update(dt, ref.v);
    toWorld(ref.x, ref.y, 0, ref.c.object.position); ref.c.object.rotation.y = -(place.yaw + ref.h);
  }
  const kickPhase = (ph) => ph === PHASE.KICK || ph === PHASE.FLY;

  const api = {
    draw(s, view, dt) {
      dt = Math.min(dt, 0.1);
      events(s, dt);
      drawPlayers(s, dt);
      moveCamera(s, view, dt);
      ctx.characters.sync();   // now, so that the gear and the ball get this frame's joints
      for (const k in G) G[k].instanceMatrix.needsUpdate = true;
      drawBall(s, dt);
      drawMarks(s, view);
    },
    at(i, out) {
      const o = people[i].c.object.position;
      _v.set(o.x, o.y + 2.3, o.z).applyMatrix4(camera.matrixWorldInverse);
      const front = _v.z < -0.5; _v.applyMatrix4(camera.projectionMatrix);
      out.x = (_v.x * 0.5 + 0.5) * innerWidth; out.y = (0.5 - _v.y * 0.5) * innerHeight; out.on = front && Math.abs(_v.x) < 1 && Math.abs(_v.y) < 1;
      return out;
    },
    dispose() {
      for (const a of people) a.c.dispose();
      for (const m of [G.helmet, G.pads, ball]) ctx.uncastShadow(m);
      root.removeFromParent();
      for (const t of trash) t.dispose();
      for (const l of S.loops) l.stop();
      S.bus?.disconnect(); S.hum?.disconnect();
      if (ctx.camOverride === cam) ctx.camOverride = null;
      if (ctx.characters.flood) ctx.characters.flood.value = 0;
      camera.fov = fov0; camera.updateProjectionMatrix();
    },
  };
  root.visible = false;
  ctx.scene.add(root);
  try { await ctx.renderer.compileAsync(root, camera, ctx.scene); } catch (e) { api.dispose(); throw e; }
  root.visible = true;
  if (ctx.characters.flood) ctx.characters.flood.value = FLOOD;
  return api;
}
