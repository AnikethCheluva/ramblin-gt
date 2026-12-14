// The flying club's aircraft, built in code from the published dimensions of club.md (POH three-views; nothing copied).
// One builder per type (BUILD below): span, length, height, tailplane span, wheel track and base, the strut attach points,
// 1 deg 44' dihedral and 3 deg washout, a constant-chord inner panel and a tapered outer one, a two-blade 1.93 m propeller on
// the 172s and a three-blade 2.01 m one with cowl flaps on the 182T, no wheel fairings. Doors, windows and the club scheme
// (white; a navy #003057 stripe that widens into the tail band and runs up the lower fin; a gold #B3A369 pinstripe, spear and
// fin edge; the tail number in navy on both sides of the rear fuselage) are painted in the shader from each vertex's place on
// the airframe (attribute aP), so the paint is sharp without small triangles. No logos, maker marks or insignia.
// Model frame: facing -z, x to the right, y up from the ground under the tyres, z = 0 at the centre of gravity.
//   makePlane(type, tail) -> { body, prop, propAt, dims }   body and prop: BufferGeometry (position, normal, color, aP)
//   makeFar(type) -> BufferGeometry (a few dozen triangles, for far away)
//   planeMaterial(look) -> the one material of every aircraft (the tail numbers come from one small atlas)
import * as THREE from 'three';
import { FLEET } from './fleet.js';

export const ATLAS = 'gtfc-tail-numbers';
export const DIMS = {   // club.md: span, length, height, tailplane span, main wheel track, wheel base, propeller, its ground clearance
  '172S': { span: 11.0, len: 8.28, h: 2.72, ht: 3.45, track: 2.56, base: 1.65, prop: 1.93, blades: 2, clear: 0.29, dn: 0, dt: 0, wk: 1, dh: 0, tyre: 0.215 },
  '172P': { span: 10.97, len: 8.2, h: 2.68, ht: 3.45, track: 2.55, base: 1.65, prop: 1.93, blades: 2, clear: 0.298, dn: -0.08, dt: 0, wk: 1, dh: 0, tyre: 0.215 },
  '182T': { span: 10.97, len: 8.84, h: 2.84, ht: 3.56, track: 2.74, base: 1.69, prop: 2.01, blades: 3, clear: 0.276, dn: 0.3, dt: 0.26, wk: 1.05, dh: 0.06, tyre: 0.23, cowlFlaps: true },
};
const DIHEDRAL = (1 + 44 / 60) * (Math.PI / 180), INC = 1.5 * (Math.PI / 180);   // root +1.5 deg, tip -1.5 deg
// Paint kinds in aP.w (kind + 8 * tail): 0 plain (vertex colour), 1 fuselage, 2 wing, 3 fin, 4 tailplane, 7 tyre.
const K = { plain: 0, body: 1, wing: 2, fin: 3, ht: 4, tyre: 7 };
const COL = { white: '#F2F3F0', prop: '#26272A', tyre: '#1C1C1E', hub: '#C3C6C9', leg: '#DCDCD8', chrome: '#AEB3B8', cowl: '#2B2D30', red: '#C3262C', green: '#1F8A3B' };

// Fuselage stations of the 172S (club.md and its three-view): s m aft of the spinner tip, half width, bottom, top.
// The other types map them (longer cowl, longer tail cone, a little wider and taller).
const ST = [
  [0.32, 0.3, -0.25, 0.2], [0.55, 0.42, -0.37, 0.25], [1.0, 0.5, 0.76, 1.54], [1.45, 0.53, 0.7, 1.56], [1.6, 0.55, 0.66, 1.6],
  [2.05, 0.56, 0.63, 1.9], [2.65, 0.56, 0.62, 1.92], [3.6, 0.54, 0.66, 1.92], [4.3, 0.46, 0.78, 1.55], [5.5, 0.33, 0.92, 1.42],
  [6.8, 0.18, 1.05, 1.36], [7.55, 0.07, 1.12, 1.33],
];   // the first two are round the propeller hub (bottom and top relative to it)
const TAIL_END = 8.28, HT_Y = 1.2, CG = 2.4;

// One builder per type (they differ in the numbers above and in what each has).
export const BUILD = { '172S': (tail) => cessna('172S', tail), '172P': (tail) => cessna('172P', tail), '182T': (tail) => cessna('182T', tail) };
export const makePlane = (type, tail = 0) => BUILD[type](tail);

// ---------------------------------------------------------------- geometry accumulation
function acc() { return { p: [], n: [], c: [], a: [], i: [] }; }
const _c = new THREE.Color();
// a part: positions [x, y, z, ...], triangle indices, colour (hex) and aP (a fixed [4] or a function of the vertex index)
function part(A, pos, idx, color, ap, flip = false) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(flip ? idx.map((_, k) => idx[k - (k % 3) + 2 - (k % 3)]) : idx);
  g.computeVertexNormals();
  const n = g.attributes.normal.array, base = A.p.length / 3;
  _c.set(color);
  for (let v = 0; v < pos.length / 3; v++) {
    A.p.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); A.n.push(n[v * 3], n[v * 3 + 1], n[v * 3 + 2]); A.c.push(_c.r, _c.g, _c.b);
    const q = typeof ap === 'function' ? ap(v) : ap;
    A.a.push(q[0], q[1], q[2], q[3]);
  }
  for (const k of g.index.array) A.i.push(base + k);
  g.dispose();
}
function addGeo(A, g, color, ap) {   // an indexed three.js geometry, moved into place already
  part(A, Array.from(g.attributes.position.array), Array.from(g.index.array), color, ap);
  g.dispose();
}
// rings of equal length -> a closed tube (quads between rings, each ring a loop); caps optional
function sweep(A, rings, color, ap, { flip = false, cap0 = false, cap1 = false } = {}) {
  const M = rings[0].length, pos = [], idx = [], aps = [];
  for (const r of rings) for (const v of r) { pos.push(v[0], v[1], v[2]); aps.push(v[3] || ap); }
  for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < M; j++) {
    const a = k * M + j, b = k * M + ((j + 1) % M), c = (k + 1) * M + ((j + 1) % M), d = (k + 1) * M + j;
    idx.push(a, b, d, b, c, d);
  }
  part(A, pos, idx, color, (v) => aps[v], flip);
  const cap = (r, out) => {   // a fan from the ring's middle
    const P = [], I = [], m = [0, 0, 0];
    for (const v of r) { m[0] += v[0] / M; m[1] += v[1] / M; m[2] += v[2] / M; }
    P.push(...m); for (const v of r) P.push(v[0], v[1], v[2]);
    for (let j = 0; j < M; j++) out ? I.push(0, 1 + j, 1 + ((j + 1) % M)) : I.push(0, 1 + ((j + 1) % M), 1 + j);
    part(A, P, I, color, (v) => (v ? r[v - 1][3] || ap : r[0][3] || ap), flip);
  };
  if (cap0) cap(rings[0], false);
  if (cap1) cap(rings[rings.length - 1], true);
}
function finish(A) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(A.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(A.n, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(A.c, 3));
  g.setAttribute('aP', new THREE.Float32BufferAttribute(A.a, 4));
  g.setIndex(A.i);
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}
// a straight rod p -> q with an elliptical (or, n = 4, rectangular) section, a across along `along`, b across the other way
function rod(A, p, q, a, b, along, color, n = 8) {
  const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize();
  const e1 = new THREE.Vector3(...along).addScaledVector(d, -d.dot(new THREE.Vector3(...along))).normalize(), e2 = new THREE.Vector3().crossVectors(d, e1);
  const ring = (o) => Array.from({ length: n }, (_, j) => {
    const t = ((j + (n === 4 ? 0.5 : 0)) / n) * Math.PI * 2, ca = Math.cos(t) * a, sb = Math.sin(t) * b;
    return [o[0] + e1.x * ca + e2.x * sb, o[1] + e1.y * ca + e2.y * sb, o[2] + e1.z * ca + e2.z * sb];
  });
  sweep(A, [ring(p), ring(q)], color, [0, 0, 0, K.plain], { cap0: true, cap1: true });
}

// NACA 2412 (wing) and a symmetric 9 % section (tail): x/c, upper, lower
const N2412 = [[0, 0, 0], [0.025, 0.0299, -0.0227], [0.1, 0.0563, -0.0375], [0.2, 0.0726, -0.0423], [0.3, 0.0788, -0.0412], [0.5, 0.0724, -0.0334], [0.7, 0.0518, -0.0214], [0.9, 0.0208, -0.0082], [1, 0.0013, -0.0013]];
const SYM = N2412.map(([x]) => { const t = 0.45 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4); return [x, Math.max(t, 0.0015), -Math.max(t, 0.0015)]; });
// a section ring: upper surface LE -> TE, then lower TE -> LE (without repeating the ends); (c, y) -> [x, y, z] by place()
function section(foil, chord, place) {
  const r = [];
  for (const [x, yu] of foil) r.push(place(x, yu * chord));
  for (let k = foil.length - 2; k > 0; k--) r.push(place(foil[k][0], foil[k][2] * chord));
  return r;
}

// ---------------------------------------------------------------- one aircraft
function cessna(type, tail) {
  const D = DIMS[type], A = acc(), P = acc();
  // canonical station s (172S) -> this type's station -> model z
  const kt = (TAIL_END - 4.3 + D.dt) / (TAIL_END - 4.3);
  const S = (s) => (s <= 1.45 ? (s * (1.45 + D.dn)) / 1.45 : s <= 4.3 ? s + D.dn : 4.3 + D.dn + (s - 4.3) * kt);
  const z0 = S(CG), Z = (s) => S(s) - z0;
  const propY = D.clear + D.prop / 2;
  const sec = (k) => {   // [s, half width, bottom, top] of station k for this type
    const [s, w, b, t] = ST[k];
    return k < 2 ? [s, w * D.wk, propY + b, propY + t] : [s, w * D.wk, b - (k < 5 ? 0.02 * D.dn / 0.3 : 0), t + D.dh * Math.min(1, k / 5)];
  };

  // fuselage: superellipse sections; aP = (station, height fraction t, y - tailplane height, kind)
  const NR = 28, code = K.body + 8 * tail;
  const rings = [];
  for (let k = 0; k < ST.length; k++) {
    const [s, w, b, t] = sec(k), m = (b + t) / 2, hh = (t - b) / 2, n = k < 3 ? 2.2 : k > 8 ? 2.3 : 2.8;
    rings.push(Array.from({ length: NR }, (_, j) => {
      const th = (j / NR) * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
      const x = w * Math.sign(c) * Math.abs(c) ** (2 / n), fy = Math.sign(sn) * Math.abs(sn) ** (2 / n), y = m + hh * fy;
      return [x, y, Z(s), [s, 0.5 + 0.5 * fy, y - HT_Y, code]];
    }));
  }
  sweep(A, rings, COL.white, null, { cap1: true });
  // the cowl's nose face behind the spinner: dark air inlets round the hub
  sweep(A, [rings[0], rings[0].map((v) => [v[0] * 0.55, propY + (v[1] - propY) * 0.55, v[2] - 0.02, [0, 0, 0, K.plain]])], COL.cowl, [0, 0, 0, K.plain], { cap1: true, flip: true });

  // wing: root (centre line) to 2.54 m constant chord 1.63 m, then tapered to a 1.07 m tip; LE at station 2.0
  const half = D.span / 2 - 0.05, rootY = 1.92 + D.dh, tipLE = 2.36, tipTE = 3.43;
  const wingAt = (x) => {   // -> [LE station, chord, incidence, y of the chord line at the LE]
    const o = Math.max(0, (x - 2.54) / (half - 2.54)), le = 2.0 + (tipLE - 2.0) * o, te = 3.63 + (tipTE - 3.63) * o;
    return [le, te - le, INC - 2 * INC * o, rootY + 0.02 + x * Math.tan(DIHEDRAL)];
  };
  const wingBottom = (x, s) => { const [le, c, inc, y] = wingAt(x); return y - (s - le) * Math.tan(inc) - 0.03 * c; };
  for (const side of [1, -1]) {
    const wr = [0, 1.27, 2.54, 3.5, 4.5, half].map((x) => {
      const [le, c, inc, y] = wingAt(x);
      return section(N2412, c, (cx, cy) => [side * x, y + cy - cx * c * Math.tan(inc), Z(le + cx * c), [cx, x, 0, K.wing]]);
    });
    sweep(A, wr, COL.white, null, { flip: side < 0, cap1: true });
    // navigation lights at the tips: red left, green right
    const [le, , , y] = wingAt(half);
    addGeo(A, new THREE.BoxGeometry(0.05, 0.05, 0.1).translate(side * (half + 0.02), y + 0.03, Z(le + 0.08)), side < 0 ? COL.red : COL.green, [0, 0, 0, K.plain]);
    // strut: lower fuselage beside the door sill to the wing's front spar, about 2.4 m out (club.md, measured +-5 cm)
    const sw = 2.4, ss = 2.3;
    rod(A, [side * 0.58 * D.wk, 0.78, Z(2.15)], [side * sw, wingBottom(sw, ss), Z(ss)], 0.06, 0.02, [0, 0, 1], COL.white);
  }

  // tailplane, no dihedral; elevator trailing edge behind the tail cone
  const htLE = (o) => 6.85 + 0.35 * o, htTE = (o) => 8.1 - 0.05 * o;
  for (const side of [1, -1]) {
    const hr = [0, 0.6, D.ht / 2 - 0.03].map((x) => {
      const o = x / (D.ht / 2), le = htLE(o), c = htTE(o) - le;
      return section(SYM, c, (cx, cy) => [side * x, HT_Y + cy * 0.95, Z(le + cx * c), [cx, x, 0, K.ht]]);
    });
    sweep(A, hr, COL.white, null, { flip: side < 0, cap1: true });
  }
  // fin and rudder: swept leading edge with the dorsal fillet at its root, upright rudder trailing edge at the tail end
  const finRoot = 1.3 + D.dh * 0.5, top = D.h - 0.02;
  const fr = [[0, 5.3], [0.1, 6.3], [0.33, 6.62], [0.7, 7.13], [1, 7.55]].map(([h, le]) => {
    const te = TAIL_END - 0.1 * h, y = finRoot + (top - finRoot) * h, c = te - le, th = (h < 0.1 ? 0.6 : 1.1 - 0.45 * h) * (2.13 / c);
    return section(SYM, c, (cx, cy) => [cy * th, y, Z(le + cx * c), [cx, h, 0, K.fin + 8 * tail]]);
  });
  sweep(A, fr, COL.white, null, { flip: true, cap1: true });

  // gear: tubular-steel... spring legs to the mains, an oleo strut and fork to the steerable nose wheel; no fairings
  const mz = Z(2.55), nzz = mz - D.base, tr = D.tyre;
  for (const side of [1, -1]) {
    const ax = side * D.track / 2;
    rod(A, [side * 0.46 * D.wk, 0.7, mz - 0.05], [ax - side * 0.1, tr, mz], 0.05, 0.022, [0, 0, 1], COL.leg, 4);
    addGeo(A, new THREE.CylinderGeometry(tr, tr, 0.15, 16).rotateZ(Math.PI / 2).translate(ax, tr, mz), COL.tyre, [0, 0, 0, K.tyre]);
    addGeo(A, new THREE.CylinderGeometry(0.1, 0.1, 0.16, 10).rotateZ(Math.PI / 2).translate(ax, tr, mz), COL.hub, [0, 0, 0, K.plain]);
  }
  const nt = tr - 0.025;
  rod(A, [0, sec(3)[2] + 0.05, nzz - 0.08], [0, nt + 0.12, nzz], 0.04, 0.04, [0, 0, 1], COL.chrome, 8);
  rod(A, [0.07, nt + 0.14, nzz], [0.07, nt, nzz], 0.02, 0.012, [0, 0, 1], COL.leg, 4);
  rod(A, [-0.07, nt + 0.14, nzz], [-0.07, nt, nzz], 0.02, 0.012, [0, 0, 1], COL.leg, 4);
  addGeo(A, new THREE.CylinderGeometry(nt, nt, 0.12, 14).rotateZ(Math.PI / 2).translate(0, nt, nzz), COL.tyre, [0, 0, 0, K.tyre]);
  if (D.cowlFlaps) for (const side of [1, -1]) {   // 182T: the cowl flaps at the lower rear of the cowl, a little open
    const s = S(1.4), y = sec(3)[2] + 0.06;
    addGeo(A, new THREE.BoxGeometry(0.3, 0.012, 0.16).rotateX(-0.3).translate(side * 0.24, y - 0.02, s - z0 + 0.06), COL.white, [0, 0, 0, K.plain]);
  }

  // propeller and spinner, about their own hub (turned by the caller about z)
  const R = D.prop / 2, sr = 0.19 * D.wk;
  addGeo(P, new THREE.ConeGeometry(sr, 0.34, 16, 3).rotateX(-Math.PI / 2).translate(0, 0, -0.17), COL.white, [0, 0, 0, K.plain]);
  for (let b = 0; b < D.blades; b++) {
    const rot = (b / D.blades) * Math.PI * 2, pos = [], idx = [], n = 7;
    for (let i = 0; i <= n; i++) {
      const r = 0.12 + (R - 0.12) * (i / n), ch = 0.17 - 0.07 * (i / n) - (i === n ? 0.05 : 0), pitch = 0.6 - 0.35 * (i / n), th = 0.018 - 0.01 * (i / n);
      for (const [u, v] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) {   // chord, thickness: a thin flat section
        const cx = u * ch * Math.cos(pitch) - (v - 0.5) * th * Math.sin(pitch), cz = u * ch * Math.sin(pitch) + (v - 0.5) * th * Math.cos(pitch);
        pos.push(Math.cos(rot) * cx - Math.sin(rot) * r, Math.sin(rot) * cx + Math.cos(rot) * r, cz + 0.02);
      }
      if (i < n) for (let f = 0; f < 4; f++) { const a = i * 4 + f, bq = i * 4 + ((f + 1) % 4); idx.push(a, bq, a + 4, bq, bq + 4, a + 4); }
    }
    idx.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3, 0, 2, 1, 0, 3, 2);
    part(P, pos, idx, COL.prop, [0, 0, 0, K.plain]);
  }
  const body = finish(A), prop = finish(P);
  return { body, prop, propAt: [0, propY, Z(0.33)], dims: { ...D, cgZ: -z0, wheelZ: mz, noseZ: nzz } };
}

// ---------------------------------------------------------------- far away: a few dozen triangles
export function makeFar(type) {
  const D = DIMS[type], A = acc(), L = D.len, nose = -2.4 - D.dn, tail0 = nose + L;
  const sec = (z, w, b, t) => [[w, b, z], [w, t, z], [-w, t, z], [-w, b, z]].map((v) => [...v, [0, 0, 0, K.plain]]);
  sweep(A, [sec(nose + 0.3, 0.3, 1.0, 1.45), sec(nose + 1.6, 0.55, 0.66, 1.6), sec(nose + 3.6, 0.55, 0.66, 1.92), sec(tail0 - 0.8, 0.08, 1.12, 1.33)], COL.white, null, { cap0: true, cap1: true });
  addGeo(A, new THREE.BoxGeometry(D.span, 0.18, 1.5).translate(0, 2.0, nose + 2.75), COL.white, [0, 0, 0, K.plain]);
  addGeo(A, new THREE.BoxGeometry(D.ht, 0.08, 1.1).translate(0, HT_Y, tail0 - 0.7), COL.white, [0, 0, 0, K.plain]);
  addGeo(A, new THREE.BoxGeometry(0.1, D.h - 1.3, 1.1).translate(0, (D.h + 1.3) / 2, tail0 - 0.6), '#22476E', [0, 0, 0, K.plain]);
  return finish(A);
}

// ---------------------------------------------------------------- the one material
// The tail numbers: one row each in a 512 x 512 mask (red channel), in the order of FLEET. Upright sans-serif capitals,
// 27 cm tall on a 1.08 x 0.34 m box on the rear fuselage, ahead of the tailplane, read from both sides.
let shared = null;
export function planeMaterial(look) {
  if (shared) return shared;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 512;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  FLEET.forEach((p, r) => {
    g.font = '700 112px Arial, Helvetica, sans-serif';
    const w = g.measureText(p.tail).width, sx = Math.min(1, 470 / w);
    g.save(); g.translate(256, r * 100 + 90); g.scale(sx, 1); g.fillText(p.tail, 0, 0); g.restore();   // capitals 80 of the 100 px
  });
  const tex = new THREE.Texture(cv);
  tex.name = ATLAS; tex.format = THREE.RedFormat; tex.anisotropy = 4; tex.needsUpdate = true;
  const L = look.linV;
  shared = look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aP; varying vec4 vP; varying float vSide;',
    vertexMain: 'vP = aP; vSide = position.x;',
    fragmentPars: /* glsl */ `
uniform sampler2D uTails; uniform vec3 uNavy, uGold, uGlass, uSeam;
varying vec4 vP; varying float vSide;
float inside(float v, float a, float b, float w) { return smoothstep(a - w, a + w, v) * (1.0 - smoothstep(b - w, b + w, v)); }
float ramp(float x, float x0, float x1) { return clamp((x - x0) / (x1 - x0), 0.0, 1.0); }
float line(float v, float at, float w) { return 1.0 - smoothstep(0.0, w, abs(v - at)); }
float box(vec2 p, vec4 r, vec2 w) { return inside(p.x, r.x, r.z, w.x) * inside(p.y, r.y, r.w, w.y); }
float frame(vec2 p, vec4 r, vec2 w) { return clamp(box(p, r + vec4(-0.012, -0.02, 0.012, 0.02), w) - box(p, r, w), 0.0, 1.0); }`,
    fragmentMain: /* glsl */ `
float code = vP.w + 0.01, kind = mod(code, 8.0), row = floor(code / 8.0);
float u = vSide > 0.0 ? (6.8 - vP.x) / 1.08 : (vP.x - 5.72) / 1.08, v = (vP.z + 0.17) / 0.34;   // the tail number's box
float tm = texture2D(uTails, vec2(clamp(u, 0.0, 1.0), 1.0 - (row + 1.0 - clamp(v, 0.0, 1.0)) * 100.0 / 512.0)).r;
if (kind > 0.5 && kind < 4.5) {
  vec3 c = albedo;
  vec2 p = vP.xy, w = fwidth(p) * 0.8 + 1e-4;
  if (kind < 1.5) {   // fuselage: stations (m), height fraction
    // behind the rear window a broad navy band over the lower half of the tail cone, which then sweeps up into the fin, so
    // the number aft of it stands on white
    float nb = 0.30 + 0.02 * ramp(p.x, 2.05, 3.6) + 0.05 * ramp(p.x, 3.6, 4.3) + 0.04 * ramp(p.x, 4.3, 5.0) + 0.65 * ramp(p.x, 5.0, 5.75);
    float nt = 0.33 + 0.04 * ramp(p.x, 0.4, 1.45) + 0.02 * ramp(p.x, 1.45, 2.05) + 0.09 * ramp(p.x, 2.05, 3.6) + 0.22 * ramp(p.x, 3.6, 4.3) + 0.10 * ramp(p.x, 4.3, 5.0) + 0.30 * ramp(p.x, 5.0, 5.75);
    float on = step(0.4, p.x) * step(p.x, 5.8);
    c = mix(c, uGold, on * inside(p.y, nt + 0.025, nt + 0.05, w.y) * step(p.x, 5.0));
    c = mix(c, uNavy, on * inside(p.y, nb, nt, w.y));
    float st = nb - 0.05, sb = max(st - 0.6 * ramp(p.x, 3.95, 5.65), 0.06);   // the spear: a point forward, about 28 cm tall aft
    c = mix(c, uGold, inside(p.x, 3.95, 5.65, w.x) * inside(p.y, sb, st, w.y) * step(sb, st));
    // tail number: 1.08 m x 0.34 m, level with the tailplane root and ending 5 cm ahead of it, reading forward to aft on both sides
    if (u > 0.0 && u < 1.0 && v > 0.0 && v < 1.0 && p.y > 0.05 && p.y < 0.92) c = mix(c, uNavy, tm);
    // windows: windshield, door, rear side, the wrap-round rear window; their frames; door and cowl seams
    float glass = max(max(box(p, vec4(1.62, 0.74, 2.04, 1.1), w), box(p, vec4(2.1, 0.56, 2.62, 0.93), w)), max(box(p, vec4(2.72, 0.58, 3.52, 0.93), w), box(p, vec4(3.64, 0.62, 4.22, 1.1), w)));
    float seam = max(frame(p, vec4(2.1, 0.56, 2.62, 0.93), w), frame(p, vec4(2.72, 0.58, 3.52, 0.93), w));
    seam = max(seam, max(line(p.x, 2.06, w.x * 1.5) * inside(p.y, 0.1, 0.97, w.y), line(p.x, 2.66, w.x * 1.5) * inside(p.y, 0.1, 0.97, w.y)));
    seam = max(seam, line(p.y, 0.1, w.y * 1.5) * inside(p.x, 2.06, 2.66, w.x));
    seam = max(seam, line(p.x, 1.45, w.x * 1.5) * step(p.y, 0.9));
    if (vSide < 0.0) seam = max(seam, frame(p, vec4(3.2, 0.14, 3.58, 0.42), w));   // the baggage door, left side
    c = mix(c, uSeam, seam * 0.55);
    c = mix(c, uGlass * (0.8 + 0.4 * max(n.y, 0.0)), glass);
  } else if (kind < 2.5) {   // wing: chord fraction, metres from the centre line: flap and aileron lines
    float hinge = line(p.x, 0.74, w.x * 1.5) * inside(p.y, 0.6, 5.2, w.y);
    hinge = max(hinge, (line(p.y, 3.65, w.y * 1.5) + line(p.y, 5.2, w.y * 1.5)) * step(0.74, p.x));
    c = mix(c, uSeam, hinge * 0.5);
  } else if (kind < 3.5) {   // fin: navy up the leading edge over its lower part, a gold edge, the rudder line
    float edge = 0.27 + 0.15 * (1.0 - p.x);
    c = mix(c, uGold, inside(p.y, edge, edge + 0.035, w.y));
    c = mix(c, uNavy, 1.0 - smoothstep(edge - w.y, edge + w.y, p.y));
    c = mix(c, uSeam, line(p.x, 0.66, w.x * 1.5) * step(0.05, p.y) * 0.5);
  } else {   // tailplane: the elevator line
    c = mix(c, uSeam, line(p.x, 0.62, w.x * 1.5) * 0.5);
  }
  albedo = c;
}`,
    uniforms: { uTails: { value: tex }, uNavy: { value: L('#003057') }, uGold: { value: L('#B3A369') }, uGlass: { value: L('#24313B') }, uSeam: { value: L('#5E646A') } },
  });
  return shared;
}
