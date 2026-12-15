// Player: the student character, walking, the camera rig, and ctx.characters (students for every module).
//
// Every character, the player and any NPC, is one instance of ONE instanced mesh. Rigid parts (pelvis, spine, head,
// arms, legs; hair, hats and clothes as variants) are merged into one geometry whose vertices carry (joint, colour
// slot, variant conditions). Each visible character gets a row of a float texture, packed anew every frame so that nobody
// hidden is drawn: 13 joint matrices, a colour palette and its chosen variants. Dozens of students cost one draw call
// plus one shadow call. Three more matrices per row place soft dark quads (contact shadows): the student's own and two
// spare ones for vehicles, all drawn in one more call with the same shader. The gait is keyframed per
// joint and blended idle / walk / run / air / landing. Its phase advances by distance (stride measured from the
// keyframes), and the pelvis height comes from the legs' own forward kinematics, so planted feet stay planted.
//
//   ctx.characters.make(look?) -> { object, update(dt, speed, airborne), setLook(look), dispose() }
//     Position and turn `object` (a Group; add it to the scene, rotation.y = -yaw). A hidden or detached object
//     hides the student. No look = a random student. ctx.characters.randomLook() is there too.
//   ctx.contact.add(x, y, z, yaw, halfW, halfL, pitch = 0)   a soft contact shadow under a vehicle, for this frame:
//     y = the ground under it, pitch = nose up (radians). Call it every frame; beyond 120 m it does nothing.
//   avatar.buffs: Map name -> { speedMul, until (ctx.time seconds) }. Walking speed is multiplied by all of them.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { tick } from '../core/reap.js';

const D = Math.PI / 180;
const clamp = THREE.MathUtils.clamp;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

// ---------------------------------------------------------------- looks
const LOOK_OPTIONS = {
  skin: ['#F3D3BC', '#E6B591', '#CC9466', '#A9714A', '#7D4F31', '#55331F'],
  hairStyle: ['short', 'buzz', 'curly', 'long', 'bun', 'ponytail'],
  hairColor: ['#1F1813', '#3B2519', '#6B4229', '#9B4F2B', '#D5B06E', '#A9A9A6', '#B3A369'],
  top: ['GT tee', 'hoodie', 'polo', 'jersey', 'crewneck'],
  topColor: ['#003057', '#B3A369', '#F2F2EE', '#8E9194', '#EAAA00', '#26282B'],
  bottom: ['shorts', 'jeans', 'joggers', 'skirt'],
  bottomColor: ['#C3B091', '#41597C', '#1E2D44', '#2B2C2F', '#7F8387', '#E9E6DC'],
  shoes: ['white sneakers', 'navy sneakers', 'gold sneakers', 'black sneakers', 'boots'],
  hat: ['none', 'RAT cap', 'GT cap', 'beanie'],
};
const DEFAULT_LOOK = {
  skin: '#E6B591', hairStyle: 'short', hairColor: '#3B2519', top: 'GT tee', topColor: '#003057',
  bottom: 'shorts', bottomColor: '#C3B091', shoes: 'white sneakers', hat: 'none',
};
const SHOE = { 'white sneakers': ['#EEEEE9', '#B9B6AE'], 'navy sneakers': ['#1E3352', '#F2F2EE'], 'gold sneakers': ['#EAAA00', '#F2F2EE'], 'black sneakers': ['#28292C', '#ECECE6'], boots: ['#6D4A2F', '#2A2421'] };
// The RAT cap: the gold freshman cap, short brim turned up, navy band. GT cap: navy, gold patch. Beanie: navy, gold cuff.
const HAT = { none: ['#000000', '#000000'], 'RAT cap': ['#EAAA00', '#003057'], 'GT cap': ['#003057', '#B3A369'], beanie: ['#003057', '#EAAA00'] };
const lumaHex = (h) => { const n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };

function normLook(l) {
  const o = { ...DEFAULT_LOOK };
  if (l && typeof l === 'object') for (const k in o) {
    const v = l[k];
    if (typeof v !== 'string') continue;
    if (k === 'skin' || k.endsWith('Color')) { if (/^#[0-9a-f]{6}$/i.test(v)) o[k] = v; } else if (LOOK_OPTIONS[k].includes(v)) o[k] = v;
  }
  return o;
}
function randomLook(r = Math.random) {
  const O = LOOK_OPTIONS, pick = (a, n = a.length) => a[Math.floor(r() * n) % n];
  return {
    skin: pick(O.skin), hairStyle: pick(O.hairStyle), hairColor: pick(O.hairColor, r() < 0.9 ? 6 : 7),
    top: pick(O.top), topColor: pick(O.topColor), bottom: pick(O.bottom), bottomColor: pick(O.bottomColor),
    shoes: pick(O.shoes), hat: r() < 0.7 ? 'none' : pick(O.hat.slice(1)),
  };
}

// ---------------------------------------------------------------- skeleton and texture layout
const NJ = 13, COL0 = NJ * 3, NSLOT = 10, VAR0 = COL0 + NSLOT, DISC = 17, NDISC = 3, TW = DISC * 3 + NDISC * 3;   // DISC: after VAR0 + 2 texels
const P = 0, S = 1, H = 2, UAL = 3, FAL = 4, UAR = 5, FAR = 6, TL = 7, SL = 8, FL = 9, TR = 10, SR = 11, FR = 12;
const JP = [-1, P, S, S, UAL, S, UAR, P, TL, SL, P, TR, SR];             // parent joint
const JX = [0, 0, 0, -0.21, 0, 0.21, 0, -0.098, 0, 0, 0.098, 0, 0];      // rest pivot in the parent's frame
const JY = [0, 0.07, 0.46, 0.395, -0.29, 0.395, -0.29, 0, -0.42, -0.42, 0, -0.42, -0.42];
const L_T = 0.42, L_S = 0.42;                                             // thigh, shin; ankle 0.09 above the sole
const SKIN = 0, HAIR = 1, TOP = 2, ACC = 3, BOT = 4, SHOE_C = 5, SOLE = 6, HAT_C = 7, HAT_ACC = 8, DARK = 9;
const G = { hairStyle: 1, hat: 2, top: 3, bottom: 4, shoes: 5 };
const when = (group, ...opts) => group * 65536 + opts.reduce((m, o) => m | (1 << o), 0);

// Unit glyphs (0..0.6 wide, 0..1 tall) for the tee print and jersey numbers.
const GLYPH = (() => {
  const seg = { a: [0, 0.84, 0.6, 1], b: [0.44, 0.5, 0.6, 1], c: [0.44, 0, 0.6, 0.5], d: [0, 0, 0.6, 0.16], e: [0, 0, 0.16, 0.5], f: [0, 0.5, 0.16, 1], g: [0, 0.42, 0.6, 0.58] };
  const g = { G: [[0, 0, 0.17, 1], [0, 0.83, 0.6, 1], [0, 0, 0.6, 0.17], [0.43, 0, 0.6, 0.5], [0.3, 0.38, 0.6, 0.52]], T: [[0, 0.83, 0.6, 1], [0.215, 0, 0.385, 0.83]] };
  ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'].forEach((s, i) => (g[i] = [...s].map((k) => seg[k])));
  return g;
})();

function buildGeometry(merge) {
  const v = new THREE.Vector3(), list = [];
  const put = (g, joint, slot, a = 0, b = 0) => {
    g.deleteAttribute('uv');
    g = toCreasedNormals(g, 1.1);                                         // round limbs shade smooth, edges over 63 degrees stay hard
    const n = g.attributes.position.count, d = new Float32Array(n * 4);
    for (let i = 0; i < n * 4; i += 4) { d[i] = joint; d[i + 1] = slot; d[i + 2] = a; d[i + 3] = b; }
    g.setAttribute('aPart', new THREE.BufferAttribute(d, 4));
    list.push(g);
  };
  const prism = (r1, r0, y0, y1, seg = 7, dz = 1, open = false) =>
    new THREE.CylinderGeometry(r1, r0, y1 - y0, seg, 1, open).rotateY(Math.PI / seg).scale(1, 1, dz).translate(0, (y0 + y1) / 2, 0);
  // A sleeve of radius r down to y0, its top rounded off so the shoulder reads as one with the torso.
  const sleeve = (r, y0) => {
    const g = new THREE.CylinderGeometry(0, 1, 3, 8, 3).rotateY(Math.PI / 8), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = Math.round(p.getY(i) + 1.5), l = Math.hypot(p.getX(i), p.getZ(i)), m = l > 1e-6 ? [r, 0.061, 0.036, 0][k] / l : 0;
      p.setXYZ(i, p.getX(i) * m, [y0, -0.008, 0.02, 0.028][k], p.getZ(i) * m);
    }
    return g;
  };
  const ring = (r, y0, y1, dz = 1.1, z = 0.012) => new THREE.CylinderGeometry(r, r, y1 - y0, 12, 1, true).scale(1, 1, dz).translate(0, (y0 + y1) / 2, z);
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const rbox = (w, h, d, x, y, z) => {                                    // a 2x2x2 box pulled toward a sphere
    const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const l = v.length();
      v.multiplyScalar((l + (0.55 - l) * 0.6) / l);
      p.setXYZ(i, v.x * w, v.y * h, v.z * d);
    }
    return g.translate(x, y, z);
  };
  const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, det = 0) => new THREE.IcosahedronGeometry(r, det).scale(sx, sy, sz).translate(x, y, z);
  const tr = (y) => 0.166 + (0.034 * (y + 0.03)) / 0.47;                   // torso radius at spine height y
  const fz = (y) => -tr(y) * Math.cos(Math.PI / 8) * 0.6;                  // torso front face z
  const text = (str, cy, h, front, slot, cond) => {                       // box letters on the chest or back
    const adv = 0.8 * h, w = str.length * adv - 0.2 * h;
    for (let k = 0; k < str.length; k++) for (const [u0, v0, u1, v1] of GLYPH[str[k]]) {
      const u = -w / 2 + k * adv + ((u0 + u1) / 2) * h, y = cy - h / 2 + ((v0 + v1) / 2) * h;
      put(box((u1 - u0) * h, (v1 - v0) * h, 0.01, front ? -u : u, y, front ? fz(y) - 0.004 : 0.004 - fz(y)), S, slot, cond);
    }
  };

  // pelvis: the waist of shorts / pants; skirt
  put(prism(0.18, 0.158, -0.075, 0.1, 8, 0.66), P, BOT);
  put(prism(0.188, 0.28, -0.33, 0.07, 10, 0.82), P, BOT, when(G.bottom, 3));
  // torso with gently sloped shoulders
  const torso = prism(tr(0.44), tr(-0.03), -0.03, 0.44, 8, 0.6), tp = torso.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const ax = Math.abs(tp.getX(i));
    if (tp.getY(i) > 0.43 && ax > 0.07) tp.setY(i, tp.getY(i) - (0.035 * (ax - 0.07)) / 0.13);
  }
  put(torso, S, TOP);
  // tops: GT tee print, hoodie, polo, jersey numbers, crewneck bands
  text('GT', 0.29, 0.07, true, ACC, when(G.top, 0));
  const hoodie = when(G.top, 1), polo = when(G.top, 2), jersey = when(G.top, 3), crew = when(G.top, 4);
  put(rbox(0.26, 0.13, 0.12, 0, 0.42, 0.088), S, TOP, hoodie);
  put(box(0.2, 0.095, 0.014, 0, 0.085, fz(0.085) - 0.004), S, TOP, hoodie);
  put(new THREE.CylinderGeometry(0.082, 0.092, 0.045, 10, 1, true).scale(1, 1, 0.85).translate(0, 0.455, 0), S, TOP, polo);
  put(box(0.024, 0.1, 0.008, 0, 0.38, fz(0.38) - 0.003), S, ACC, polo);
  text('12', 0.25, 0.12, true, ACC, jersey);
  text('12', 0.23, 0.17, false, ACC, jersey);
  put(prism(tr(0.29) + 0.006, tr(0.22) + 0.006, 0.22, 0.29, 8, 0.62), S, ACC, crew);
  put(prism(tr(0.02) + 0.006, tr(-0.03) + 0.006, -0.03, 0.02, 8, 0.62), S, ACC, crew);

  // head, face, hair, hats (head joint at the base of the neck; the head is drawn 8% large, a stylised read)
  put(prism(0.052, 0.058, -0.04, 0.07), H, SKIN);
  const hp = (g, slot, a, b) => put(g.translate(0, -0.03, 0).scale(1.08, 1.08, 1.08).translate(0, 0.03, 0), H, slot, a, b);
  hp(rbox(0.19, 0.235, 0.215, 0, 0.155, -0.005), SKIN);
  hp(box(0.026, 0.04, 0.03, 0, 0.142, -0.118), SKIN);
  for (const s of [-1, 1]) {
    hp(box(0.024, 0.034, 0.012, s * 0.043, 0.166, -0.114), DARK);
    hp(box(0.042, 0.01, 0.012, s * 0.043, 0.2, -0.112), HAIR);
    hp(box(0.024, 0.05, 0.04, s * 0.099, 0.152, 0.002), SKIN);
  }
  hp(rbox(0.205, 0.17, 0.225, 0, 0.205, 0.02), HAIR);
  hp(rbox(0.17, 0.055, 0.04, 0, 0.245, -0.097), HAIR, when(G.hairStyle, 0, 3, 5));
  hp(ball(0.155, 0, 0.235, 0.03, 1, 0.8, 1, 1), HAIR, when(G.hairStyle, 2), when(G.hat, 0));
  hp(rbox(0.2, 0.3, 0.06, 0, 0.07, 0.088), HAIR, when(G.hairStyle, 3));
  for (const s of [-1, 1]) hp(rbox(0.035, 0.22, 0.09, s * 0.1, 0.11, 0.025), HAIR, when(G.hairStyle, 3));
  hp(ball(0.068, 0, 0.3, 0.07), HAIR, when(G.hairStyle, 4));
  hp(ball(0.035, 0, 0.215, 0.138), HAIR, when(G.hairStyle, 5));
  hp(prism(0.042, 0.016, -0.2, 0, 6).rotateX(-0.35).translate(0, 0.215, 0.15), HAIR, when(G.hairStyle, 5));
  const rat = when(G.hat, 1), cap = when(G.hat, 2), bea = when(G.hat, 3);
  hp(rbox(0.222, 0.115, 0.242, 0, 0.268, 0.014), HAT_C, rat);
  hp(ring(0.113, 0.207, 0.233), HAT_ACC, rat);
  hp(new THREE.BoxGeometry(0.16, 0.055, 0.014).rotateX(0.25).translate(0, 0.245, -0.124), HAT_C, rat);
  hp(rbox(0.218, 0.105, 0.238, 0, 0.268, 0.012), HAT_C, cap);
  hp(new THREE.BoxGeometry(0.17, 0.014, 0.1).rotateX(-0.12).translate(0, 0.22, -0.155), HAT_C, cap);
  hp(box(0.062, 0.04, 0.008, 0, 0.272, -0.117), HAT_ACC, cap);
  hp(box(0.018, 0.01, 0.018, 0, 0.326, 0.012), HAT_ACC, cap);
  hp(rbox(0.222, 0.13, 0.242, 0, 0.275, 0.012), HAT_C, bea);
  hp(ring(0.117, 0.205, 0.238), HAT_ACC, bea);
  hp(ball(0.04, 0, 0.35, 0.012), HAT_ACC, bea);

  // arms: skin underneath, sleeves over it
  for (const [ua, fa, s] of [[UAL, FAL, 1], [UAR, FAR, -1]]) {           // s: the side the body is on
    put(prism(0.049, 0.047, -0.3, -0.02), ua, SKIN);                     // inside every sleeve
    put(sleeve(0.068, -0.15), ua, TOP, when(G.top, 0, 2, 3));
    put(prism(0.0725, 0.0725, -0.145, -0.118, 8), ua, ACC, jersey);
    put(sleeve(0.061, -0.31), ua, TOP, when(G.top, 1, 4));
    put(prism(0.049, 0.041, -0.25, 0.012), fa, SKIN);
    put(prism(0.061, 0.053, -0.24, 0.03), fa, TOP, when(G.top, 1, 4));
    put(prism(0.058, 0.058, -0.255, -0.215), fa, ACC, crew);
    put(rbox(0.05, 0.11, 0.088, 0, -0.305, -0.006), fa, SKIN);
    put(ball(0.017, s * 0.016, -0.29, -0.046, 1, 2.1, 1), fa, SKIN);      // thumb
  }
  // legs: skin underneath, shorts / pants over it, shoes
  for (const [th, sh, ft] of [[TL, SL, FL], [TR, SR, FR]]) {
    put(prism(0.085, 0.066, -0.43, 0.04), th, SKIN);
    put(prism(0.1, 0.093, -0.3, 0.07), th, BOT, when(G.bottom, 0));
    put(prism(0.097, 0.076, -0.44, 0.07), th, BOT, when(G.bottom, 1, 2));
    put(prism(0.064, 0.046, -0.42, 0.02), sh, SKIN);
    put(prism(0.075, 0.066, -0.41, 0.03), sh, BOT, when(G.bottom, 1));
    put(prism(0.074, 0.054, -0.36, 0.03), sh, BOT, when(G.bottom, 2));
    put(prism(0.06, 0.06, -0.395, -0.35), sh, BOT, when(G.bottom, 2));
    const shoe = new THREE.BoxGeometry(0.11, 0.07, 0.275, 1, 1, 2).translate(0, -0.032, -0.062), sp = shoe.attributes.position;
    for (let i = 0; i < sp.count; i++) if (sp.getZ(i) < -0.13 && sp.getY(i) > -0.02) sp.setY(i, sp.getY(i) - 0.032);
    put(shoe, ft, SHOE_C);
    put(box(0.116, 0.026, 0.29, 0, -0.077, -0.06), ft, SOLE);
    const boots = when(G.shoes, 4);                                       // the tall shaft on bare legs; inside long trousers one thinner than the hem
    put(prism(0.066, 0.07, -0.05, 0.13, 8, 1.1), ft, SHOE_C, boots, when(G.bottom, 0, 3));
    put(prism(0.053, 0.053, -0.45, -0.36, 7, 1, true), sh, SHOE_C, boots, when(G.bottom, 1, 2));
  }
  const geo = merge(list, false);
  for (const g of list) g.dispose();
  return geo;
}

// ---------------------------------------------------------------- gait
// Periodic Catmull-Rom through [phase, degrees, ...] keys (first key at phase 0). Left leg; the right is +0.5.
function curve(keys) {
  const n = keys.length / 2, ph = [], val = [];
  for (let i = 0; i < n; i++) { ph.push(keys[i * 2]); val.push(keys[i * 2 + 1] * D); }
  return (p) => {
    p -= Math.floor(p);
    let i = n - 1;
    while (ph[i] > p) i--;
    const j = (i + 1) % n, t = (p - ph[i]) / ((j ? ph[j] : 1) - ph[i]);
    const a = val[(i + n - 1) % n], b = val[i], c = val[j], d = val[(i + 2) % n];
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  };
}
// hip: thigh swing (+ forward); knee: (- flexed); foot: sole pitch relative to the body (+ toe up, 0 flat).
const WALK = {
  hip: curve([0, 26, 0.12, 21, 0.3, 4, 0.5, -18, 0.62, -11, 0.75, 13, 0.88, 30]),
  knee: curve([0, -4, 0.12, -17, 0.3, -6, 0.45, -9, 0.55, -26, 0.66, -60, 0.78, -46, 0.9, -8]),
  foot: curve([0, 16, 0.07, 0, 0.2, 0, 0.32, 0, 0.42, 0, 0.55, -18, 0.64, -38, 0.74, -12, 0.88, 8, 0.96, 16]),
  arm: 0.6, armMid: 6 * D,
};
const RUN = {
  hip: curve([0, 30, 0.12, 10, 0.28, -22, 0.4, -14, 0.55, 22, 0.72, 52, 0.87, 42]),
  knee: curve([0, -20, 0.1, -38, 0.28, -16, 0.42, -80, 0.58, -122, 0.74, -96, 0.9, -32]),
  foot: curve([0, 6, 0.05, 0, 0.14, 0, 0.22, 0, 0.32, -42, 0.48, -55, 0.66, -22, 0.85, 4]),
  arm: 0.95, armMid: 14 * D,
};
// Lowest sole point (heel or toe) below the hip joint, for a leg pose (2D, sagittal plane). _toe: it is the toe.
let _toe = false;
function legDrop(hip, knee, foot) {
  const k = hip + knee, ay = -L_T * Math.cos(hip) - L_S * Math.cos(k);
  const c = Math.cos(foot), s = Math.sin(foot), toe = 0.205 * s - 0.09 * c, heel = -0.085 * s - 0.09 * c;
  _toe = toe < heel;
  return -(ay + Math.min(toe, heel));
}
// Metres per unit of phase that keep the supporting foot's contact point still, sampled over the cycle. The phase
// advances by distance through this table, so a planted heel or toe stays planted.
const contactFwd = (g, q, toe) => {
  const h = g.hip(q), k = h + g.knee(q), f = g.foot(q), c = Math.cos(f), s = Math.sin(f);
  return L_T * Math.sin(h) + L_S * Math.sin(k) + (toe ? 0.205 * c + 0.09 * s : -0.085 * c + 0.09 * s);
};
for (const g of [WALK, RUN]) {
  const N = 64, tab = new Float32Array(N + 1);
  for (let i = 0; i < N; i++) {
    const p = i / N, dl = legDrop(g.hip(p), g.knee(p), g.foot(p)), tl = _toe, dr = legDrop(g.hip(p + 0.5), g.knee(p + 0.5), g.foot(p + 0.5));
    const q = dl >= dr ? p : p + 0.5, toe = dl >= dr ? tl : _toe;
    tab[i] = (contactFwd(g, q - 0.004, toe) - contactFwd(g, q + 0.004, toe)) / 0.008;
  }
  const avg = tab.reduce((a, b) => a + b) / N;
  for (let i = 0; i < N; i++) tab[i] = clamp(tab[i], avg * 0.4, avg * 2.5);
  tab[N] = tab[0];
  g.stride = (p) => { const x = (p - Math.floor(p)) * N, i = x | 0; return tab[i] + (tab[i + 1] - tab[i]) * (x - i); };
}

// ---------------------------------------------------------------- module
export async function init(ctx) {
  const { scene, camera, input, collide: col } = ctx;
  const A = ctx.avatar;
  const _c = new THREE.Color();

  // ---------------------------------------------- the shared character mesh
  // Three textures share one array and take turns, so a frame never rewrites a texture the GPU may still be reading.
  let cap = 8, data, texs, turn = 0;
  const uChars = { value: null }, uFlood = { value: 0 };
  function makeTextures(rows) {
    const d = new Float32Array(TW * rows * 4);
    if (data) d.set(data);
    if (texs) for (const t of texs) t.dispose();
    data = d;
    texs = [0, 1, 2].map(() => {
      const t = new THREE.DataTexture(data, TW, rows, THREE.RGBAFormat, THREE.FloatType);
      t.magFilter = t.minFilter = THREE.NearestFilter;
      t.generateMipmaps = false;
      return t;
    });
    uChars.value = texs[turn];
  }
  makeTextures(cap);
  const vertexPars = /* glsl */ `
attribute vec4 aPart;          // joint, colour slot, two variant conditions (group * 65536 + option mask)
uniform sampler2D uChars;      // one row per character: joint matrices (3 texels each), colours, chosen variants
varying vec3 vCol;
varying vec3 vDisc;            // contact shadows: place on the quad (-1..1), strength (< 0: a rounded box); students (0, 0, 1)
bool chOn(float code, vec4 s0, float s4) {
  int c = int(code + 0.5);
  if (c == 0) return true;
  int g = c >> 16;
  float sel = g == 1 ? s0.x : g == 2 ? s0.y : g == 3 ? s0.z : g == 4 ? s0.w : s4;
  return ((c >> int(sel + 0.5)) & 1) == 1;
}`;
  const vertexMain = /* glsl */ `
  int row = gl_InstanceID;
  vec4 s0 = texelFetch(uChars, ivec2(${VAR0}, row), 0);
  float s4 = texelFetch(uChars, ivec2(${VAR0 + 1}, row), 0).x;
  int jt = int(aPart.x + 0.5) * 3;
  vec4 r0 = texelFetch(uChars, ivec2(jt, row), 0);
  vec4 r1 = texelFetch(uChars, ivec2(jt + 1, row), 0);
  vec4 r2 = texelFetch(uChars, ivec2(jt + 2, row), 0);
  vec4 q = vec4(chOn(aPart.z, s0, s4) && chOn(aPart.w, s0, s4) ? transformed : vec3(0.0), 1.0);
  transformed = vec3(dot(r0, q), dot(r1, q), dot(r2, q));
  objectNormal = vec3(dot(r0.xyz, objectNormal), dot(r1.xyz, objectNormal), dot(r2.xyz, objectNormal));
  bool disc = aPart.x > ${DISC - 0.5};
  vDisc = disc ? vec3(position.xz, r1.y) : vec3(0.0, 0.0, 1.0);
  vCol = disc ? vec3(0.0) : texelFetch(uChars, ivec2(${COL0} + int(aPart.y + 0.5), row), 0).rgb;`;
  const opts = {
    vertexPars, vertexMain, uniforms: { uChars, uFlood }, blending: THREE.CustomBlending,
    // Paths and streets can be drawn up to 10 cm over the ground a student or a bus stands on: bring the disc nearer along
    // the line of sight, as if it lay that much higher, so it clears them and stays where it is on the screen.
    vertexWorld: 'if (disc) wp.xyz += (uCamPos - wp.xyz) * min(0.1 / max(uCamPos.y - wp.y, 0.01), 0.2);',
    fragmentPars: 'varying vec3 vCol; varying vec3 vDisc; uniform float uFlood;',
    fragmentMain: 'albedo = vCol; emissive = vCol * uFlood * uNight; alpha = abs(vDisc.z) * (1.0 - smoothstep(0.2, 1.0, length(vDisc.z < 0.0 ? vDisc.xy * vDisc.xy : vDisc.xy)));',
  };
  // Two materials, one GL program: three keys programs on "opaque", so the students blend too, as (1, 0) = a plain write.
  const mat = ctx.look.litMaterial(opts), contactMat = ctx.look.litMaterial({ ...opts, depthWrite: false, polygonOffset: [-2, -8] });
  mat.blendSrc = THREE.OneFactor; mat.blendDst = THREE.ZeroFactor;
  const depthMat = ctx.look.depthMaterial({ vertexPars, vertexMain, uniforms: { uChars } });
  const geo = new THREE.InstancedBufferGeometry().copy(buildGeometry(ctx.utils.mergeGeometries));
  geo.instanceCount = 0;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;                                             // instances are placed by the texture
  mesh.renderOrder = 4;                                                   // after their contact shadows, which so never paint the shoes
  ctx.addLayer('characters', mesh);
  ctx.castShadow(mesh, depthMat);
  const cgeo = new THREE.InstancedBufferGeometry(), cpos = [], cpart = [];
  for (let k = 0; k < NDISC; k++) for (const [x, z] of [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]]) { cpos.push(x, 0, z); cpart.push(DISC + k, 0, 0, 0); }
  cgeo.setAttribute('position', new THREE.Float32BufferAttribute(cpos, 3));
  cgeo.setAttribute('normal', new THREE.Float32BufferAttribute(cpos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  cgeo.setAttribute('aPart', new THREE.Float32BufferAttribute(cpart, 4));
  cgeo.instanceCount = 0;
  const contacts = new THREE.Mesh(cgeo, contactMat);
  contacts.frustumCulled = false;
  contacts.renderOrder = 3;                                               // after the ground, the lawn's tufts and mulch
  mesh.onBeforeRender = contacts.onBeforeRender = sync;                   // after every module moved its students
  contacts.layers.enable(5);                                              // interiors.js LAYER: drawn indoors too
  mesh.add(contacts);

  const chars = new Set(), free = [];
  let next = 0, synced = -1;

  // What a look puts in a row, after the joints: the palette and the chosen variants. sync() copies it into the row of the frame.
  function writeLook(d, look) {
    const O = LOOK_OPTIONS, sh = SHOE[look.shoes], ht = HAT[look.hat];
    const cols = [look.skin, look.hairColor, look.topColor, lumaHex(look.topColor) < 0.4 ? '#B3A369' : '#003057', look.bottomColor, sh[0], sh[1], ht[0], ht[1], '#1C1817'];
    let o = 0;
    for (const h of cols) { _c.set(h); d[o] = _c.r; d[o + 1] = _c.g; d[o + 2] = _c.b; d[o + 3] = 1; o += 4; }
    d[o] = O.hairStyle.indexOf(look.hairStyle); d[o + 1] = O.hat.indexOf(look.hat); d[o + 2] = O.top.indexOf(look.top);
    d[o + 3] = O.bottom.indexOf(look.bottom); d[o + 4] = O.shoes.indexOf(look.shoes);
  }
  function zeroJoints(row) {
    data.fill(0, row * TW * 4, (row * TW + COL0) * 4);
    data.fill(0, (row * TW + DISC * 3) * 4, (row * TW + DISC * 3 + 3) * 4);
  }

  // A contact quad in column k of a row: centre, heading, half width and length, ground slope (dy/dx, dy/dz), strength.
  function disc(row, k, x, y, z, yaw, hw, hl, sx, sz, a) {
    const c = Math.cos(yaw), s = Math.sin(yaw), o = (row * TW + (DISC + k) * 3) * 4, d = data;
    d[o] = c * hw; d[o + 1] = 0; d[o + 2] = -s * hl; d[o + 3] = x;
    d[o + 4] = (c * sx + s * sz) * hw; d[o + 5] = a; d[o + 6] = (c * sz - s * sx) * hl; d[o + 7] = y;
    d[o + 8] = s * hw; d[o + 9] = 0; d[o + 10] = c * hl; d[o + 11] = z;
  }
  let nExtra = 0, wasExtra = 0;
  const ground = ctx.ground?.visibleAt || ctx.heightAt;
  ctx.contact = {
    add(x, y, z, yaw, halfW, halfL, pitch = 0) {
      const d = Math.hypot(x - camera.position.x, z - camera.position.z), row = nExtra >> 1, t = Math.tan(pitch);
      if (d > 120 || row >= cap) return;
      disc(row, 1 + (nExtra++ & 1), x, y + 0.03, z, yaw, halfW, halfL, t * Math.sin(yaw), -t * Math.cos(yaw), -0.5 * (1 - smooth(80, 120, d)));
    },
  };

  function make(look) {
    let slot = free.length ? free.pop() : next++;
    if (slot >= cap) makeTextures(cap *= 2);                              // a row for everybody
    const c = {
      slot, object: new THREE.Group(), look: null, paint: new Float32Array((DISC * 3 - COL0) * 4),
      phase: Math.random(), t: Math.random() * 60, speed: 0, moveW: 0, runW: 0, airW: 0, airT: 0, air: false, vy: 0,
      landT: 9, landK: 0, lean: 0, roll: 0, yaw: 0, step: false, over: null, after: null, hidden: true, pelvisY: 0.93, rot: new Float32Array(NJ * 3),
      update(dt, speed = 0, airborne = false, vy) { animate(c, dt, speed, airborne, vy); },
      setLook(l) { c.look = normLook(l); writeLook(c.paint, c.look); return c.look; },
      dispose() { if (!chars.delete(c)) return; free.push(slot); c.object.removeFromParent(); },
    };
    c.object.name = 'character';
    c.setLook(look || randomLook());
    chars.add(c);
    return c;
  }

  // Advance one character's animation state (cheap; the pose itself is built at render time).
  function animate(c, dt, speed, air, vy) {
    c.t += dt;
    const sp = air ? c.speed : speed;
    c.lean += (clamp((-(sp - c.speed) / Math.max(dt, 1e-3)) * 0.018, -0.14, 0.1) - c.lean) * (1 - Math.exp(-6 * dt));
    c.speed = sp;
    c.moveW += (Math.min(1, sp / 0.9) - c.moveW) * (1 - Math.exp(-9 * dt));
    c.runW += (smooth(1.9, 3.4, sp) - c.runW) * (1 - Math.exp(-6 * dt));
    if (air) c.airT += dt;
    c.vy = vy ?? (c.airT < 0.3 ? 3 : -4);
    if (c.air && !air && c.airT > 0.12) { c.landT = 0; c.landK = clamp(vy === undefined ? c.airT * 1.5 : (-c.lastVy - 2) / 8, 0.2, 1); }
    if (!air) c.airT = 0;
    c.air = air; c.lastVy = c.vy;
    c.airW += ((air && (c.airT > 0.1 || c.vy > 0.5) ? 1 : 0) - c.airW) * (1 - Math.exp(-(air ? 10 : 18) * dt));
    c.landT += dt;
    c.step = false;
    if (!air && sp > 0.05) {
      const before = Math.floor(c.phase * 2);
      c.phase += (sp * dt) / mix(WALK.stride(c.phase), RUN.stride(c.phase), c.runW);
      if (Math.floor(c.phase * 2) !== before) c.step = sp > 0.6;
      c.phase -= Math.floor(c.phase);
    }
  }

  // Build the pose (joint Euler angles + pelvis height) from the animation state.
  const leg = [0, 0, 0];
  function legPose(c, q, left, cr) {
    const mw = c.moveW, rw = c.runW, aw = c.airW;
    let hip = mix(WALK.hip(q), RUN.hip(q), rw) * mw, knee = mix(WALK.knee(q), RUN.knee(q), rw) * mw - 3 * D * (1 - mw);
    let foot = mix(WALK.foot(q), RUN.foot(q), rw) * mw;
    if (aw > 0.001) {
      const f = smooth(1, -4, c.vy);
      hip = mix(hip, left ? mix(42, 20, f) * D : mix(14, -4, f) * D, aw);
      knee = mix(knee, left ? mix(-80, -35, f) * D : mix(-38, -18, f) * D, aw);
      foot = mix(foot, (left ? mix(-10, 0, f) : mix(-18, -10, f)) * D, aw);
    }
    hip += 35 * D * cr; knee -= 70 * D * cr; foot *= 1 - cr;
    leg[0] = hip; leg[1] = knee; leg[2] = foot;
    return legDrop(hip, knee, foot);
  }
  function armPose(c, r, ua, fa, q, s, breath, cr) {
    const mw = c.moveW, rw = c.runW, aw = c.airW;
    const ws = -WALK.arm * (WALK.hip(q - 0.04) - WALK.armMid), rs = -RUN.arm * (RUN.hip(q - 0.03) - RUN.armMid);
    let sx = mix(ws, rs, rw) * mw + 2 * D * (1 - mw);
    let sz = s * (7 * D + 4 * D * rw * mw + 0.012 * breath * (1 - mw));
    let el = mix(14 * D + 0.8 * Math.max(0, ws), 78 * D + 0.35 * rs, rw) * mw + 9 * D * (1 - mw);
    if (aw > 0.001) {
      const f = smooth(1, -4, c.vy), fl = Math.sin(c.t * 9 + (s > 0 ? 0 : 2)) * 12 * D * f;
      sx = mix(sx, mix(s < 0 ? 55 : 30, 15, f) * D + fl, aw);
      sz = mix(sz, s * mix(25, 72, f) * D, aw);
      el = mix(el, mix(55, 25, f) * D, aw);
    }
    r[ua * 3] = sx + 18 * D * cr; r[ua * 3 + 1] = 0; r[ua * 3 + 2] = sz; r[fa * 3] = el + 20 * D * cr;
  }
  function pose(c) {
    const r = c.rot, p = c.phase, mw = c.moveW, rw = c.runW, aw = c.airW, t = c.t;
    const cr = c.landK * Math.max(0, 1 - c.landT / 0.34) ** 2;            // landing crouch
    const dl = legPose(c, p, true, cr);
    r[TL * 3] = leg[0]; r[SL * 3] = leg[1]; r[FL * 3] = leg[2] - leg[0] - leg[1];
    const dr = legPose(c, p + 0.5, false, cr);
    r[TR * 3] = leg[0]; r[SR * 3] = leg[1]; r[FR * 3] = leg[2] - leg[0] - leg[1];
    const h = (p - Math.floor(p)) * 2 % 1;                                 // run flight between steps
    c.pelvisY = Math.max(dl, dr) + (h > 0.6 ? Math.sin(((h - 0.6) / 0.4) * Math.PI) * 0.09 * rw * mw * (1 - aw) : 0);
    // arms swing against the legs
    const breath = Math.sin(t * 1.65), cyc = Math.cos(2 * Math.PI * p) * mw;
    armPose(c, r, UAL, FAL, p, -1, breath, cr);
    armPose(c, r, UAR, FAR, p + 0.5, 1, breath, cr);
    // pelvis and spine counter-rotate; the head steadies itself and idles around
    const pt = mix(5, 7, rw) * D, stw = mix(4, 9, rw) * D, sway = 0.026 * Math.sin(t * 0.88) * (1 - mw);
    r[P * 3] = 0; r[P * 3 + 1] = -pt * cyc; r[P * 3 + 2] = c.roll + sway;
    r[S * 3] = mix(-3, -12, rw) * D * mw + 0.02 * breath * (1 - mw) + c.lean + mix(0, 5 * D, aw) - 14 * D * cr;
    r[S * 3 + 1] = (pt + stw) * cyc; r[S * 3 + 2] = -0.6 * sway;
    r[H * 3] = -0.5 * r[S * 3] + 0.035 * Math.sin(t * 1.18) * (1 - mw);
    r[H * 3 + 1] = -0.75 * stw * cyc + 0.17 * Math.sin(t * 0.72) * Math.sin(t * 0.44) * (1 - mw);
    r[H * 3 + 2] = 0;
  }

  // Joint matrices -> texture, once per frame. Our camera drivers call sync() after every module has moved its
  // students and before the shadow pass starts: uploading the texture from inside a render pass (lazily, at the
  // first draw) costs ~0.3 ms on Apple GPUs. Other states sync in update(); onBeforeRender covers camOverride.
  const mJ = Array.from({ length: NJ }, () => new THREE.Matrix4()), mL = new THREE.Matrix4(), eul = new THREE.Euler();
  function shown(o) { for (; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; } return false; }
  function sync() {
    if (synced === ctx.frame) return;
    synced = ctx.frame;
    if (player.object.parent === scene && A.mode !== 'ride') {                                 // the player follows the avatar exactly
      player.object.position.copy(A.pos); player.object.rotation.y = -A.yaw; player.object.updateMatrixWorld(true);
    }
    const d = data, dt = Math.max(ctx.dt, 1e-3);
    let top = 0, near = 0;
    for (const c of chars) {
      if (!shown(c.object)) { c.hidden = true; continue; }
      c.object.updateWorldMatrix(true, false);
      const w = c.object.matrixWorld.elements, yaw = Math.atan2(-w[8], w[10]);
      const roll = c.hidden ? 0 : clamp(-wrap(yaw - c.yaw) / dt * c.speed * 0.03, -0.2, 0.2);
      c.roll += (roll - c.roll) * (1 - Math.exp(-6 * dt));
      c.yaw = yaw; c.hidden = false;
      pose(c);
      c.over?.(c);   // football_stage.js: another pose, and (after) what the joints carry
      const r = c.rot, row = top++, base = row * TW * 4;
      d.set(c.paint, base + COL0 * 4);
      for (let j = 0; j < NJ; j++) {
        mL.makeRotationFromEuler(eul.set(r[j * 3], r[j * 3 + 1], r[j * 3 + 2]));
        const e = mL.elements;
        e[12] = JX[j]; e[13] = j === P ? c.pelvisY : JY[j]; e[14] = 0;
        const m = mJ[j].multiplyMatrices(j === P ? c.object.matrixWorld : mJ[JP[j]], mL).elements, o = base + j * 12;
        d[o] = m[0]; d[o + 1] = m[4]; d[o + 2] = m[8]; d[o + 3] = m[12];
        d[o + 4] = m[1]; d[o + 5] = m[5]; d[o + 6] = m[9]; d[o + 7] = m[13];
        d[o + 8] = m[2]; d[o + 9] = m[6]; d[o + 10] = m[10]; d[o + 11] = m[14];
      }
      c.after?.(mJ);
      // the contact shadow: none on a seat (riders hold landT at 0), smaller and fainter up to a 1.5 m jump, gone by 80 m
      const x = w[12], y = w[13], z = w[14], far = Math.hypot(x - camera.position.x, z - camera.position.z), lift = c.air ? Math.max(0, y - col.groundAt(x, z, y)) / 1.5 : 0;
      const a = c.landT === 0 ? 0 : 0.45 * Math.max(0, 1 - lift) * (1 - smooth(50, 80, far));
      if (far < 25) near++;
      let sx = 0, sz = 0, fy = y - lift * 1.5;
      const g0 = a > 0 ? ground(x, z) : 0;
      if (a > 0 && Math.abs(g0 - fy) < 0.25) {                  // outdoors, not on a floor or a step: lie along the slope
        if (far < 30) { sx = (ground(x + 0.3, z) - ground(x - 0.3, z)) / 0.6; sz = (ground(x, z + 0.3) - ground(x, z - 0.3)) / 0.6; }
        fy = Math.max(fy, g0);
      }
      const k = a > 0 ? 1 - 0.4 * lift : 0;
      disc(row, 0, x, fy + 0.02, z, yaw, 0.42 * k, 0.36 * k, sx, sz, a);
    }
    for (let i = top; i < geo.instanceCount; i++) zeroJoints(i);            // the discs of vehicles may reach past the last student
    geo.instanceCount = top; ctx.characters.near = near;
    for (let i = nExtra; i < wasExtra; i++) disc(i >> 1, 1 + (i & 1), 0, 0, 0, 0, 0, 0, 0, 0, 0);
    cgeo.instanceCount = Math.max(top, (nExtra + 1) >> 1);
    wasExtra = nExtra; nExtra = 0;
    const t = texs[turn = (turn + 1) % 3];
    t.needsUpdate = true;
    uChars.value = t;
    ctx.renderer.initTexture(t);                                          // upload now, outside any render pass
  }

  ctx.characters = { make, flood: uFlood, randomLook, LOOK_OPTIONS, sync, near: 0, get count() { return chars.size; }, get texture() { return uChars.value; } };

  // ---------------------------------------------- the player
  const player = make(A.look || DEFAULT_LOOK);
  scene.add(A.object = (A.body = player).object);   // A.body: the student (paint_stage.js poses its arms)
  A.LOOK_OPTIONS = LOOK_OPTIONS;
  A.look = player.look;
  A.applyLook = (look) => { const l = player.setLook(look); A.look = l; ctx.save.set('look', l); ctx.emit('player:look', l); return l; };
  A.wear = (over) => { A.worn = over; player.setLook(over ? { ...A.look, ...over } : A.look); };   // a round's outfit; not saved
  A.buffs = A.buffs || new Map();

  // ---------------------------------------------- walking
  const WALK_V = 1.6, JOG_V = 3.6, RUN_V = 6, GRAV = 22, JUMP_V = 6.6, STEP = 0.5, RADIUS = 0.35, HEIGHT = 1.75;
  const WALK_CAM = { dist: 4.6, height: 1.55, fov: 55, shoulder: 0.45, follow: false };
  const spawn = { x: A.pos.x, z: A.pos.z, yaw: A.yaw };
  const st = { coyote: 0, jumpBuf: 0 };
  const t = ctx.terrain;

  function toSpawn() {
    A.pos.set(spawn.x, col.groundAt(spawn.x, spawn.z), spawn.z);
    A.yaw = A.camYaw = spawn.yaw; A.camPitch = -0.15;
    ctx.emit('teleport', { x: spawn.x, z: spawn.z });
  }
  ctx.on('teleport', () => {
    A.vel.set(0, 0, 0); A.grounded = true; st.coyote = 0;
    player.landT = 9; player.airW = 0; player.air = false; rig.snap = true;
  });

  function walkUpdate(dt) {
    const m = input.move, mag = Math.min(1, Math.hypot(m.x, m.y));
    const sy = Math.sin(A.camYaw), cy = Math.cos(A.camYaw);
    const wx = sy * m.y + cy * m.x, wz = -cy * m.y + sy * m.x;            // camera-relative wish direction
    const sprint = input.held('sprint'), touch = input.state.touch;
    let mul = 1;
    A.buffs.forEach((b, k) => { if (b.until != null && b.until < ctx.time) A.buffs.delete(k); else mul *= b.speedMul ?? 1; });
    const want = (sprint ? RUN_V : touch ? JOG_V * mag : WALK_V) * mul * (mag > 0.05 ? 1 : 0);
    const tx = mag > 0.05 ? (wx / mag) * want : 0, tz = mag > 0.05 ? (wz / mag) * want : 0;
    const v = A.vel, dvx = tx - v.x, dvz = tz - v.z, dl = Math.hypot(dvx, dvz);
    const acc = (A.grounded ? (want > 0.1 ? 12 : 16) : 2.5) * dt;
    if (dl > acc) { v.x += (dvx / dl) * acc; v.z += (dvz / dl) * acc; } else { v.x = tx; v.z = tz; }
    const sp = Math.hypot(v.x, v.z);
    if (mag > 0.05 || sp > 0.3) {                                         // turn toward where we walk
      const ty = mag > 0.05 ? Math.atan2(wx, -wz) : Math.atan2(v.x, -v.z);
      A.yaw = wrap(A.yaw + wrap(ty - A.yaw) * Math.min(1, 12 * dt));
    }

    // move, step up onto low ledges, slide along walls
    const p = A.pos;
    p.x += v.x * dt; p.z += v.z * dt;
    if (A.grounded && sp > 0.1) {
      const ax = p.x + (v.x / sp) * 0.4, az = p.z + (v.z / sp) * 0.4, ga = col.groundAt(ax, az, p.y, STEP);
      if (ga > p.y + 0.02 && ga > ctx.heightAt(ax, az) + 0.05) p.y = ga;   // a deck or step ahead, not just slope
    }
    col.resolve(p, RADIUS, HEIGHT, STEP);
    ctx.trees?.pushOut(p, RADIUS);
    st.jumpBuf = input.pressed('jump') ? 0.15 : st.jumpBuf - dt;
    const g = col.groundAt(p.x, p.z, p.y, STEP);
    if (A.grounded) {
      if (g >= p.y - (STEP + sp * dt)) { p.y = g; v.y = 0; st.coyote = 0.12; } else { A.grounded = false; v.y = 0; }
    } else {
      st.coyote -= dt;
      v.y -= GRAV * dt; p.y += v.y * dt;
      if (p.y <= g && v.y <= 0) { p.y = g; A.grounded = true; if (v.y < -8) footstep(1.6); else footstep(0.9); v.y = 0; }
    }
    if (st.jumpBuf > 0 && (A.grounded || st.coyote > 0)) { v.y = JUMP_V; A.grounded = false; st.jumpBuf = 0; st.coyote = 0; p.y += 0.01; }

    // never lost: out of the world, under the terrain or broken numbers go back to solid ground
    if (!Number.isFinite(p.x + p.y + p.z)) { toSpawn(); return; }
    if (ctx.inside) return;   // a room catches its own falls (interiors.js), and some stand over far places (the airport's hangar and station)
    // (in an area of its own, as the airport: its rectangle and its ground, src/airport/area.js)
    const R = ctx.area?.rect, hAt = (R && ctx.area.heightAt) || ctx.heightAt;
    const cx = R ? clamp(p.x, R[0], R[2]) : clamp(p.x, t.x0 + 20, t.xMax - 20), cz = R ? clamp(p.z, R[1], R[3]) : clamp(p.z, t.z0 + 20, t.zMax - 20);
    if (cx !== p.x || cz !== p.z || p.y < (R ? hAt(cx, cz) : Math.min(hAt(cx, cz), ctx.ground?.visibleAt?.(cx, cz) ?? Infinity)) - 1) {
      p.set(cx, hAt(cx, cz), cz); col.resolve(p, RADIUS, HEIGHT); p.y = col.groundAt(p.x, p.z, p.y + 0.5);
      v.set(0, 0, 0); A.grounded = true;
    }
  }
  // Rocket bike, based on the student-built bike's rear equipment rack and engine.
  const bike = new THREE.Group();
  bike.name = 'rocket-bike';
  const bikeMat = ctx.look.litMaterial({ vertexColors: true });
  const parts = [];
  function bikePart(geometry, color) {
    if (geometry.index) geometry = geometry.toNonIndexed();
    geometry.deleteAttribute('uv');
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    const c = ctx.look.linV(color);
    for (let i = 0; i < colors.length; i += 3) { colors[i] = c.x; colors[i + 1] = c.y; colors[i + 2] = c.z; }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts.push(geometry);
  }
  function tube(a, b, radius, color) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const geometry = new THREE.CylinderGeometry(radius, radius, start.distanceTo(end), 8);
    geometry.rotateX(Math.PI / 2);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), end.clone().sub(start).normalize()));
    geometry.translate(...start.add(end).multiplyScalar(0.5).toArray());
    bikePart(geometry, color);
  }
  for (const z of [-0.75, 0.75]) {
    bikePart(new THREE.TorusGeometry(0.36, 0.035, 8, 24).rotateY(Math.PI / 2).translate(0, 0.37, z), '#202329');
    tube([0, 0.37, z], [0, 0.37, z + 0.001], 0.06, '#92989A');
  }
  for (const [a, b] of [
    [[0, 0.37, 0.75], [0, 0.8, 0.25]], [[0, 0.8, 0.25], [0, 0.4, -0.1]],
    [[0, 0.4, -0.1], [0, 0.37, 0.75]], [[0, 0.8, 0.25], [0, 0.85, -0.55]],
    [[0, 0.85, -0.55], [0, 0.4, -0.1]], [[0, 0.85, -0.55], [0, 0.37, -0.75]],
    [[0, 0.85, -0.55], [0, 1.05, -0.62]], [[-0.3, 1.05, -0.62], [0.3, 1.05, -0.62]],
  ]) tube(a, b, 0.025, '#34383C');
  bikePart(new THREE.BoxGeometry(0.25, 0.05, 0.24).translate(0, 0.87, 0.25), '#202329');
  bikePart(new THREE.BoxGeometry(0.55, 0.28, 0.65).translate(0, 0.87, 0.82), '#D6D5CC');
  bikePart(new THREE.CylinderGeometry(0.12, 0.15, 0.65, 12).rotateX(Math.PI / 2).translate(0, 1.09, 0.87), '#45494B');
  const bikeMesh = new THREE.Mesh(ctx.utils.mergeGeometries(parts), bikeMat);
  bike.add(bikeMesh); bike.visible = false; scene.add(bike); ctx.castShadow(bikeMesh);
  ctx.characters.makeBikeMesh = () => {   // other players' bikes; see multiplayer.js for userData
    const o = bikeMesh.clone(), flame = exhaust.clone();
    flame.visible = false;
    o.add(flame);
    Object.assign(o.userData, { seat: [0.9, 0.15], base: [0.75, 0], size: [0.35, 1.2], animate(dt, m) { flame.visible = m.v > 13; } });   // 10 m/s without the boost
    return o;
  };
  const exhaust = new THREE.Group();
  const flameMaterial = (color) => ctx.look.unlitMaterial({
    uniforms: { uFlame: { value: ctx.look.linV(color) } },
    fragmentPars: 'uniform vec3 uFlame;',
    fragmentMain: 'albedo = uFlame; emissive = uFlame * 1.2;',
  });
  const outerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.3, 12).rotateX(Math.PI / 2).translate(0, 0, 0.65), flameMaterial('#FF6A12'));
  const innerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.8, 12).rotateX(Math.PI / 2).translate(0, 0, 0.4), flameMaterial('#FFF1A1'));
  exhaust.add(outerFlame, innerFlame);
  exhaust.position.set(0, 1.09, 1.2);
  exhaust.visible = false;
  bike.add(exhaust);
  const bikeRider = ctx.characters.make(A.look);
  bike.add(bikeRider.object);
  let bikeSpeed = 0, bikeVy = 0;
  bike.rotation.order = 'YXZ';   // pitch about the bike's own axle line
  A.modes.set('rocket-bike', {
    label: 'Rocket Bike',
    enter() {
      bikeSpeed = 0; bikeVy = 0; A.grounded = true; bike.visible = true; exhaust.visible = false; bikeRider.setLook(A.look);
      bike.position.copy(A.pos); bike.rotation.set(0, -A.yaw, 0);
      Object.assign(A.cam, { dist: 4.5, height: 1.5, fov: 65, shoulder: 0, follow: true });
      ctx.emit('ui:buttons', { owner: 'bike', buttons: [{ action: 'forward', label: 'GAS' }, { action: 'back', label: 'BRAKE' }, { action: 'sprint', label: 'BOOST' }] });
    },
    exit() { bike.visible = false; bikeSpeed = 0; A.vel.set(0, 0, 0); ctx.emit('ui:buttons', { owner: 'bike', buttons: [] }); },
    update(dt) {
      const m = input.move, boosting = input.held('sprint') && m.y > 0.05;
      const max = boosting ? 36 : 10;
      exhaust.visible = boosting;
      if (boosting) exhaust.scale.z = 0.9 + 0.1 * Math.sin(ctx.time * 35);
      bikeSpeed += (m.y * max - bikeSpeed) * Math.min(1, dt * 2);
      A.yaw = wrap(A.yaw + m.x * bikeSpeed * dt * 0.15 / (1 + Math.abs(bikeSpeed) * 0.08));
      const fx = Math.sin(A.yaw), fz = -Math.cos(A.yaw);
      A.pos.x += fx * bikeSpeed * dt; A.pos.z += fz * bikeSpeed * dt;
      const R = ctx.area?.rect;   // (the airport's fence)
      if (R) { A.pos.x = clamp(A.pos.x, R[0], R[2]); A.pos.z = clamp(A.pos.z, R[1], R[3]); }
      // step 0.5: deck and plaza lips are ridden up (groundAt below), not walls; trunks and street furniture block
      if (col.resolve(A.pos, 0.45, 1.5, 0.5)) bikeSpeed *= 0.4;
      const obs = ctx.wreck?.pushOut ? ctx.wreck : ctx.trees;
      if (obs?.pushOut(A.pos, 0.45)) bikeSpeed *= 0.4;
      // gravity off ledges; stays glued to the ground over small dips while it is rolling on it
      const g = col.groundAt(A.pos.x, A.pos.z, A.pos.y, 0.5);
      bikeVy -= 14 * dt; A.pos.y += bikeVy * dt;
      if (A.pos.y <= g || (A.grounded && A.pos.y - g < 0.3)) { A.pos.y = g; bikeVy = 0; A.grounded = true; } else A.grounded = false;
      A.vel.set(fx * bikeSpeed, bikeVy, fz * bikeSpeed);
      bike.position.copy(A.pos); bike.rotation.y = -A.yaw;
      if (A.grounded) {   // pitch with the slope under the wheels (0.75 m ahead and behind)
        const y0 = A.pos.y + 0.5, hF = col.groundAt(A.pos.x + fx * 0.75, A.pos.z + fz * 0.75, y0, 0.5), hB = col.groundAt(A.pos.x - fx * 0.75, A.pos.z - fz * 0.75, y0, 0.5);
        bike.rotation.x += (Math.atan2(hF - hB, 1.5) - bike.rotation.x) * Math.min(1, dt * 12);
      }
      bikeRider.update(dt, Math.abs(bikeSpeed) > 0.15 ? 1 : 0, false);
      bikeRider.landT = 0; bikeRider.landK = 1.45;
      bikeRider.object.position.set(0, 0.9 - bikeRider.pelvisY, 0.15);
    },
  });
  A.modes.set('walk', {
    label: 'Walk',
    enter() {
      Object.assign(A.cam, WALK_CAM); A.object.visible = true; A.vel.set(0, 0, 0); A.grounded = false;
    },
    exit() { A.object.visible = false; },
    update: walkUpdate,
  });
  ctx.on('modeChange', ({ to }) => { A.object.visible = to === 'walk'; });

  // ---------------------------------------------- footsteps (quiet, synthesised)
  // [filter, Hz, seconds, gain, attack, heel thump] by what is underfoot (ctx.ground.coverAt)
  const GRASS = ['lowpass', 900, 0.1, 1.8, 0.014, 0.7], HARD = ['bandpass', 2200, 0.04, 1.2, 0.002, 1.5], ROAD = ['bandpass', 1500, 0.05, 1.3, 0.003, 1.5], DIRT = ['bandpass', 1300, 0.09, 1.2, 0.008, 1];
  const STEPS = { grass: GRASS, wood: GRASS, pitch: GRASS, dirt: DIRT, road: ROAD, parking: ROAD, water: ['lowpass', 1500, 0.18, 2, 0.02, 0.4] };
  function footstep(k) {
    const au = ctx.audio, p = A.pos;
    if (!au.ac) return;
    const onGround = !ctx.inside && p.y < (ctx.ground?.surfaceAt?.(p.x, p.z) ?? ctx.heightAt(p.x, p.z)) + 0.4;   // else a floor, steps or a roof
    const [filter, f, dur, gain, attack, thump] = (onGround && STEPS[ctx.ground?.coverAt(p.x, p.z)]) || HARD;
    au.noise({ dur: dur * (0.8 + 0.4 * k), gain: gain * (0.012 + 0.012 * k), filter, f: f * (0.85 + Math.random() * 0.3), q: 0.7, attack });
    au.tone({ type: 'sine', f: 95 + Math.random() * 25, f1: 55, dur: 0.06, gain: 0.012 * k * thump, attack: 0.003 });
  }

  // ---------------------------------------------- camera rig
  const rig = { dist: 4.6, height: 1.55, fov: 55, shoulder: 0.45, sh: 0.45, cur: 4.6, wide: 0, idle: 9, snap: true, zoom: new Map() };
  const ZOOM = { walk: [0.45, 2.2], wreck: [0.6, 1.8], buzz: [0.5, 2.4] };
  const SENS = 0.0024, piv = new THREE.Vector3(), tgt = new THREE.Vector3(), cam = new THREE.Vector3();
  ctx.on('state', ({ from }) => { if (from === 'title' || from === 'loading') rig.snap = true; });

  function drive(dt, orbit) {
    const C = A.cam, ease = (r) => (rig.snap ? 1 : 1 - Math.exp(-r * dt));
    if (orbit) A.camYaw += ctx.ui.reducedMotion ? 0 : dt * 0.12;
    else {
      const L = input.look;
      if (L.dx || L.dy) { A.camYaw += L.dx * SENS; A.camPitch -= L.dy * SENS; rig.idle = 0; } else rig.idle += dt;
      if (input.zoom) {
        const zr = ZOOM[A.mode] || [0.5, 2];
        rig.zoom.set(A.mode, clamp((rig.zoom.get(A.mode) || 1) * 1.12 ** input.zoom, zr[0], zr[1]));
      }
    }
    const hs = Math.hypot(A.vel.x, A.vel.z);
    if (C.follow && !orbit && rig.idle > 0.8 && hs > 0.5) {               // drift behind the vehicle / flyer
      const k = 1 - Math.exp(-2.2 * dt * Math.min(1, hs / 4));
      A.camYaw += wrap(A.yaw - A.camYaw) * k;
      A.camPitch += (-0.2 - A.camPitch) * k * 0.5;
    }
    A.camYaw = wrap(A.camYaw);
    A.camPitch = clamp(A.camPitch, -1.3, 0.7);
    const zm = rig.zoom.get(A.mode) || 1;
    rig.dist += (C.dist * zm - rig.dist) * ease(4);
    rig.height += (C.height - rig.height) * ease(4);
    rig.shoulder += (C.shoulder - rig.shoulder) * ease(4);
    rig.fov += (C.fov - rig.fov) * ease(4);

    // pivot: exact in x/z, softened in y (steps, jumps)
    if (rig.snap || piv.distanceToSquared(A.pos) > 400) piv.copy(A.pos);
    if (C.spring) piv.lerp(A.pos, ease(1 / C.spring));   // spring (s): soft in x, y and z (the aircraft)
    else { piv.x = A.pos.x; piv.z = A.pos.z; piv.y = C.lockY ? A.pos.y : piv.y + (A.pos.y - piv.y) * ease(10); }   // lockY: fast climbs (rockets)
    const yaw = A.camYaw, pit = A.camPitch, cp = Math.cos(pit);
    const fx = Math.sin(yaw) * cp, fy = Math.sin(pit), fz = -Math.cos(yaw) * cp, rx = Math.cos(yaw), rz = Math.sin(yaw);
    const hx = piv.x, hy = piv.y + rig.height, hz = piv.z;
    // over the shoulder, unless a wall is right there
    let sh = rig.shoulder * (camera.aspect < 1 ? 0.45 : 1);              // portrait screens keep the student nearer the middle
    const ts = sh > 0.01 ? col.segmentHit(hx, hy, hz, hx + rx * (sh + 0.3), hy, hz + rz * (sh + 0.3)) : 1;
    if (ts < 1) sh = Math.max(0, ts * (sh + 0.3) - 0.3);
    rig.sh = sh < rig.sh || rig.snap ? sh : rig.sh + (sh - rig.sh) * ease(3);
    tgt.set(hx + rx * rig.sh, hy, hz + rz * rig.sh);
    // back along the view ray until a wall, the terrain or a roof is in the way
    let d = rig.dist;
    const tw = col.segmentHit(tgt.x, tgt.y, tgt.z, tgt.x - fx * (d + 0.3), tgt.y - fy * (d + 0.3), tgt.z - fz * (d + 0.3));
    if (tw < 1) d = Math.max(0.3, tw * (d + 0.3) - 0.3);
    let m0 = 1;
    for (let i = 1; i <= 5; i++) {
      const s = (d * i) / 5, x = tgt.x - fx * s, z = tgt.z - fz * s;
      const m1 = tgt.y - fy * s - (col.groundAt(x, z, tgt.y, 0) + 0.3);
      if (m1 < 0) { d = Math.max(0.3, (d * (i - 1 + m0 / (m0 - m1))) / 5); break; }
      m0 = m1;
    }
    rig.cur = d < rig.cur || rig.snap ? d : rig.cur + (d - rig.cur) * ease(3);
    cam.set(tgt.x - fx * rig.cur, tgt.y - fy * rig.cur, tgt.z - fz * rig.cur);
    // the near plane stays out of walls and above the ground
    const y = cam.y;
    cam.y -= 0.2; col.resolve(cam, 0.25, 0.4); cam.y = y;
    cam.y = Math.max(cam.y, col.groundAt(cam.x, cam.z, tgt.y, 0) + 0.3);
    camera.position.copy(cam);
    camera.lookAt(tgt);
    // field of view: a touch wider at a sprint, much wider on portrait screens
    rig.wide += ((A.mode === 'walk' && hs > 4.2 ? 6 : 0) - rig.wide) * ease(3);
    const fov = Math.min(100, (rig.fov + rig.wide) * (camera.aspect < 1 ? 1.36 : 1));
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    rig.snap = false;
  }
  ctx.cameraDrivers.play = (dt) => { drive(dt, false); sync(); };
  ctx.cameraDrivers.pause = (dt) => { camera.up.set(0, 1, 0); drive(dt, true); sync(); };   // the orbit: level (a plane banks the view in play)
  // Character editor fallback (the UI may own it): a close-up in front of the student.
  ctx.cameraDrivers.editor ??= () => {
    const s = Math.sin(A.yaw), c = Math.cos(A.yaw);
    camera.position.set(A.pos.x + s * 2.3 - c * 0.5, A.pos.y + 1.35, A.pos.z - c * 2.3 - s * 0.5);
    camera.lookAt(A.pos.x - c * 0.3, A.pos.y + 1.0, A.pos.z - s * 0.3);
    sync();
  };

  return {
    update(dt) {
      const walking = A.mode === 'walk' && ctx.state === 'play';
      const hs = walking ? Math.hypot(A.vel.x, A.vel.z) : 0;
      player.update(dt, hs, walking && !A.grounded, walking ? A.vel.y : 0);
      if (player.step && walking) footstep(0.5 + hs / 8);
      if (ctx.state !== 'play' && ctx.state !== 'pause') sync();          // title / editor cameras are not ours: NPCs lag a frame
      tick(ctx, dt);
    },
  };
}
