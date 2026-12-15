// The hangar's aircraft, built in code from published dimensions (club.md for the Skyhawk, research/planes4.md for the other
// three; POH and maintenance-manual three-views, nothing copied). One builder per type (BUILD below).
//   172S: span, length, height, tailplane span, wheel track and base, the strut attach points, 1 deg 44' dihedral and 3 deg
//     washout, a constant-chord inner panel and a tapered outer one, a two-blade 1.93 m propeller, no wheel fairings. Doors,
//     windows and the club scheme (white; a navy #003057 stripe that widens into the tail band and runs up the lower fin; a gold
//     #B3A369 pinstripe, spear and fin edge; the tail number in navy on both sides of the rear fuselage) are painted in the
//     shader from each vertex's place on the airframe (attribute aP), so the paint is sharp without small triangles.
//   J3 (Piper Cub): a box fuselage under a constant-chord wing with rounded tips, V lift struts, the cylinder heads out of the
//     cowl, split-axle mains, a tail wheel, a wired tailplane, a 1.83 m wooden propeller. Built level (as it flies); on its
//     wheels it sits at the three-point attitude dims.td, pitched about its main wheels. Yellow, a black stripe and number.
//   SR22 (Cirrus): low tapered wing with 5.5 deg dihedral, long slim cowl, faired wheels, a three-blade 1.98 m propeller.
//   G58 (Baron): a long nose, a low wing with two nacelles, two three-blade 1.95 m propellers, the gear folding into the
//     nacelles and the nose (gear below, foldGear).
//   The three: one paint (kind 5) of plain colours: a stripe, the windshield, a row of side windows, the tail number.
//   No logos, maker marks or insignia on any of them.
// Model frame: facing -z, x to the right, y up from the ground under the tyres (gear down, level), z = 0 at the centre of gravity.
//   makePlane(type, tail) -> { body, prop, props, propAt, dims, gear }   body and prop: BufferGeometry (position, normal,
//     color, aP); props: where each propeller's hub is (prop is one propeller about its own hub); gear: the folding units, or null
//   propMesh(m, mat) -> one InstancedMesh for all of an aircraft's propellers (one draw call), with spin(angle)
//   foldGear(m, geo, k): the gear of geo (a clone of m.body) folded by k (0 down, 1 up)
//   makeFar(type) -> BufferGeometry (a few dozen triangles, for far away)
//   planeMaterial(look) -> the one material of every aircraft (the tail numbers come from one small atlas)
import * as THREE from 'three';
import { FLEET } from './fleet.js';

export const ATLAS = 'gtfc-tail-numbers';
export const DIMS = {   // span, length, height (J3: on its three wheels), tailplane span, main wheel track, wheel base, propeller, its ground clearance
  '172S': { span: 11.0, len: 8.28, h: 2.72, ht: 3.45, track: 2.56, base: 1.65, prop: 1.93, blades: 2, clear: 0.29, dn: 0, dt: 0, wk: 1, dh: 0, tyre: 0.215 },
  J3: { span: 10.74, len: 6.83, h: 2.03, ht: 3.0, track: 1.8, base: 4.9, prop: 1.83, blades: 2, clear: 0.2, tyre: 0.22, td: 0.21 },
  SR22: { span: 11.65, len: 7.9, h: 2.7, ht: 4.01, track: 2.77, base: 2.21, prop: 1.98, blades: 3, clear: 0.23, tyre: 0.2 },
  G58: { span: 11.53, len: 9.09, h: 2.97, ht: 4.85, track: 2.92, base: 2.72, prop: 1.95, blades: 3, clear: 0.3, tyre: 0.26 },
};
const DIHEDRAL = (1 + 44 / 60) * (Math.PI / 180), INC = 1.5 * (Math.PI / 180);   // root +1.5 deg, tip -1.5 deg
// Paint kinds in aP.w (kind + 8 * tail + 64 * scheme): 0 plain (vertex colour), 1 fuselage, 2 wing, 3 fin, 4 tailplane (the club
// scheme, the 172S), 5 another type's fuselage (scheme 1 J3, 2 SR22, 3 G58), 7 tyre.
const K = { plain: 0, body: 1, wing: 2, fin: 3, ht: 4, hull: 5, tyre: 7 }, PL = [0, 0, 0, K.plain];
const COL = { white: '#F2F3F0', prop: '#26272A', tyre: '#1C1C1E', hub: '#C3C6C9', leg: '#DCDCD8', chrome: '#AEB3B8', cowl: '#2B2D30', red: '#C3262C', green: '#1F8A3B', cub: '#F0BC1C', wood: '#7A5230' };

// Fuselage stations of the 172S (club.md and its three-view): s m aft of the spinner tip, half width, bottom, top.
// The other types map them (longer cowl, longer tail cone, a little wider and taller).
const ST = [
  [0.32, 0.3, -0.25, 0.2], [0.55, 0.42, -0.37, 0.25], [1.0, 0.5, 0.76, 1.54], [1.45, 0.53, 0.7, 1.56], [1.6, 0.55, 0.66, 1.6],
  [2.05, 0.56, 0.63, 1.9], [2.65, 0.56, 0.62, 1.92], [3.6, 0.54, 0.66, 1.92], [4.3, 0.46, 0.78, 1.55], [5.5, 0.33, 0.92, 1.42],
  [6.8, 0.18, 1.05, 1.36], [7.55, 0.07, 1.12, 1.33],
];   // the first two are round the propeller hub (bottom and top relative to it)
const TAIL_END = 8.28, HT_Y = 1.2, CG = 2.4;

// One builder per type.
export const BUILD = { '172S': (tail) => cessna('172S', tail), J3: cub, SR22: cirrus, G58: baron };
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
  propeller(P, D.prop / 2, D.blades, 0.19 * D.wk, 0.34);
  const body = finish(A), prop = finish(P);
  const at = [0, propY, Z(0.33)];
  return { body, prop, props: [at], propAt: at, gear: null, dims: { ...D, cgZ: -z0, wheelZ: mz, noseZ: Z(0), tailZ: Z(TAIL_END), htY: HT_Y, tie: [2.4, 1.86] } };
}

// a propeller about its own hub (turned by the caller about z): a spinner (sr, sl long; none if sr is 0) and thin twisted blades
function propeller(P, R, blades, sr, sl, { segs = 16, n = 7, color = COL.prop, cap = COL.white } = {}) {
  if (sr) addGeo(P, new THREE.ConeGeometry(sr, sl, segs, 3).rotateX(-Math.PI / 2).translate(0, 0, -sl / 2), cap, PL);
  for (let b = 0; b < blades; b++) {
    const rot = (b / blades) * Math.PI * 2, pos = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const r = 0.12 + (R - 0.12) * (i / n), ch = 0.17 - 0.07 * (i / n) - (i === n ? 0.05 : 0), pitch = 0.6 - 0.35 * (i / n), th = 0.018 - 0.01 * (i / n);
      for (const [u, v] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) {   // chord, thickness: a thin flat section
        const cx = u * ch * Math.cos(pitch) - (v - 0.5) * th * Math.sin(pitch), cz = u * ch * Math.sin(pitch) + (v - 0.5) * th * Math.cos(pitch);
        pos.push(Math.cos(rot) * cx - Math.sin(rot) * r, Math.sin(rot) * cx + Math.cos(rot) * r, cz + 0.02);
      }
      if (i < n) for (let f = 0; f < 4; f++) { const a = i * 4 + f, bq = i * 4 + ((f + 1) % 4); idx.push(a, bq, a + 4, bq, bq + 4, a + 4); }
    }
    idx.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3, 0, 2, 1, 0, 3, 2);
    part(P, pos, idx, color, PL);
  }
}

// ---------------------------------------------------------------- the other three: parts
// a fuselage (or a nacelle at x0) of superellipse sections st = [[s, half width, bottom, top, exponent], ...], s m aft of the
// nose; aP = (s, height fraction, y - numY, code), so a code of kind 5 is painted by the shader and kind 0 is plain
function hull(A, st, Z, code, numY, color, NR = 20, x0 = 0) {
  const rings = st.map(([s, w, b, t, n]) => Array.from({ length: NR }, (_, j) => {
    const th = (j / NR) * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
    const x = w * Math.sign(c) * Math.abs(c) ** (2 / n), fy = Math.sign(sn) * Math.abs(sn) ** (2 / n), y = (b + t) / 2 + ((t - b) / 2) * fy;
    return [x0 + x, y, Z(s), [s, 0.5 + 0.5 * fy, y - numY, code]];
  }));
  sweep(A, rings, color, null, { cap0: true, cap1: true });
}
// both wings (or both halves of a tailplane): at(x) -> [LE station, chord, incidence, y of the chord line at the LE], a ring at
// each x of xs (the first inside the fuselage)
function wings(A, foil, xs, at, Z, color) {
  for (const side of [1, -1]) {
    const r = xs.map((x) => { const [le, c, inc, y] = at(x); return section(foil, c, (cx, cy) => [side * x, y + cy - cx * c * Math.tan(inc), Z(le + cx * c), PL]); });
    sweep(A, r, color, null, { flip: side < 0, cap1: true });
  }
}
// a fin and rudder: rows [y, LE, TE] from inside the fuselage to the top, T its half thickness (m)
function fin(A, rows, Z, color, T) {
  const r = rows.map(([y, le, te]) => section(SYM, te - le, (cx, cy) => [(cy / (0.045 * (te - le))) * T, y, Z(le + cx * (te - le)), PL]));
  sweep(A, r, color, null, { flip: true, cap1: true });
}
function wheel(A, x, y, z, r, w, segs = 12) {
  addGeo(A, new THREE.CylinderGeometry(r, r, w, segs).rotateZ(Math.PI / 2).translate(x, y, z), COL.tyre, [0, 0, 0, K.tyre]);
  addGeo(A, new THREE.CylinderGeometry(r * 0.45, r * 0.45, w + 0.01, 8).rotateZ(Math.PI / 2).translate(x, y, z), COL.hub, PL);
}
const DEG = Math.PI / 180;

// ---------------------------------------------------------------- Piper J-3 Cub
function cub(tail) {
  const D = DIMS.J3, A = acc(), P = acc(), Z = (s) => s - 1.75, Y = 1.12, col = COL.cub;
  hull(A, [[0.1, 0.22, 0.88, 1.36, 2.2], [0.45, 0.35, 0.74, 1.44, 3], [1.0, 0.37, 0.68, 1.46, 3.2], [1.4, 0.37, 0.66, 1.92, 3.4], [2.9, 0.36, 0.67, 1.92, 3.4],
    [3.6, 0.3, 0.8, 1.74, 3.2], [4.6, 0.2, 0.98, 1.58, 3], [5.6, 0.11, 1.15, 1.47, 2.8], [6.4, 0.04, 1.26, 1.4, 2.5]], Z, K.hull + 8 * tail + 64, 1.3, col);
  for (const side of [1, -1]) for (const s of [0.42, 0.66]) addGeo(A, new THREE.BoxGeometry(0.14, 0.17, 0.13).translate(side * 0.38, Y + 0.02, Z(s)), COL.cowl, PL);   // cylinder heads
  // wing: 1.6 m chord on the cabin top, 1 deg dihedral, 2 deg incidence, rounded tips
  const half = D.span / 2, wingAt = (x) => { const o = Math.max(0, (x - (half - 0.45)) / 0.45) ** 2; return [1.4 + 0.45 * o, 1.6 - 0.95 * o, 2 * DEG, 1.95 + x * Math.tan(DEG)]; };
  wings(A, N2412, [0, 1.2, 3, half - 0.45, half - 0.2, half], wingAt, Z, col);
  const under = (x, s) => { const [le, c, inc, y] = wingAt(x); return y - (s - le) * Math.tan(inc) - 0.05 * c; };
  for (const side of [1, -1]) {
    // two lift struts from the lower longeron to the spars, a jury strut; the split-axle mains on their V legs
    const foot = [side * 0.36, 0.72, Z(1.62)], front = [side * 2.85, under(2.85, 1.8), Z(1.8)], rear = [side * 2.85, under(2.85, 2.6), Z(2.6)];
    rod(A, foot, front, 0.045, 0.015, [0, 0, 1], col, 4); rod(A, foot, rear, 0.04, 0.015, [0, 0, 1], col, 4);
    rod(A, [side * 1.9, 0.72 + (front[1] - 0.72) * 0.62, Z(1.75)], [side * 1.9, under(1.9, 2.2), Z(2.2)], 0.015, 0.015, [0, 0, 1], col, 4);
    const ax = [side * 0.84, D.tyre + 0.02, Z(1.25)];
    rod(A, [side * 0.33, 0.68, Z(1.0)], ax, 0.025, 0.025, [0, 0, 1], col, 4); rod(A, [side * 0.33, 0.68, Z(1.6)], ax, 0.025, 0.025, [0, 0, 1], col, 4);
    rod(A, ax, [side * 0.05, 0.52, Z(1.3)], 0.02, 0.02, [0, 0, 1], COL.leg, 4);
    wheel(A, side * D.track / 2, D.tyre, Z(1.25), D.tyre, 0.15);
    // the tailplane's bracing wires, below to the fuselage and above to the fin
    rod(A, [side * 0.95, 1.4, Z(6.05)], [side * 0.06, 1.2, Z(5.95)], 0.008, 0.008, [0, 0, 1], COL.leg, 4);
    rod(A, [side * 0.95, 1.44, Z(6.05)], [0, 2.05, Z(6.25)], 0.008, 0.008, [0, 0, 1], COL.leg, 4);
  }
  wings(A, SYM, [0, 0.8, 1.25, 1.5], (x) => { const o = (x / 1.5) ** 2; return [5.75 + 0.3 * o, 0.95 - 0.5 * o, 0, 1.42]; }, Z, col);
  fin(A, [[1.35, 5.75, 6.5], [1.5, 5.98, 6.8], [2.05, 6.18, 6.83], [2.33, 6.33, 6.75], [2.42, 6.48, 6.62]], Z, col, 0.04);
  // the tail wheel: base x tan(td) up when level, so it touches with the nose td up
  const tw = D.base * Math.tan(D.td) + 0.076, tz = Z(1.25 + D.base);
  rod(A, [0, 1.22, tz - 0.2], [0, tw, tz], 0.03, 0.008, [0, 0, 1], COL.leg, 4);
  wheel(A, 0, tw, tz, 0.076, 0.05, 8);
  propeller(P, D.prop / 2, 2, 0.07, 0.1, { segs: 8, n: 6, color: COL.wood, cap: COL.cowl });
  const at = [0, Y, Z(0.1)];
  return { body: finish(A), prop: finish(P), props: [at], propAt: at, gear: null, dims: { ...D, wheelZ: Z(1.25), noseZ: Z(0), tailZ: Z(D.len), htY: 0.42, tie: [2.85, under(2.85, 1.8) * Math.cos(D.td) - 0.5 * Math.sin(D.td)] } };
}

// ---------------------------------------------------------------- Cirrus SR22
function cirrus(tail) {
  const D = DIMS.SR22, A = acc(), P = acc(), Z = (s) => s - 2.45, Y = D.clear + D.prop / 2, col = COL.white;
  hull(A, [[0.4, 0.24, Y - 0.24, Y + 0.24, 2.2], [0.9, 0.42, 0.82, 1.5, 2.4], [1.55, 0.56, 0.62, 1.55, 2.6], [2.35, 0.63, 0.56, 1.92, 2.8], [3.4, 0.64, 0.56, 1.95, 2.8],
    [4.15, 0.56, 0.62, 1.8, 2.7], [5.1, 0.4, 0.8, 1.55, 2.5], [6.2, 0.24, 1.0, 1.36, 2.3], [7.15, 0.11, 1.12, 1.3, 2.2], [7.7, 0.04, 1.18, 1.27, 2.2]], Z, K.hull + 8 * tail + 128, 1.2, col);
  const half = D.span / 2, wingAt = (x) => { const o = x / half, r = Math.max(0, (x - (half - 0.25)) / 0.25) ** 2; return [2.05 + 0.25 * o + 0.2 * r, 1.5 - 0.68 * o - 0.4 * r, (2 - 2.5 * o) * DEG, 0.68 + x * Math.tan(5.5 * DEG)]; };
  wings(A, N2412, [0, 1.0, 2.5, 4.0, half - 0.25, half], wingAt, Z, col);
  wings(A, SYM, [0, 0.9, 1.8, 2.0], (x) => { const o = x / 2.0, r = Math.max(0, (x - 1.8) / 0.2) ** 2; return [6.35 + 0.3 * o + 0.15 * r, 1.0 - 0.4 * o - 0.3 * r, 0, 1.15 + x * Math.tan(3 * DEG)]; }, Z, col);
  fin(A, [[1.2, 5.6, 7.6], [1.42, 6.35, 7.8], [2.1, 6.85, 7.9], [2.69, 7.15, 7.86]], Z, col, 0.06);
  // fixed gear in fairings: composite legs from the wing roots, an oleo to the castering nose wheel
  for (const side of [1, -1]) {
    const x = side * D.track / 2;
    rod(A, [side * 0.75, 0.62, Z(3.05)], [x - side * 0.08, D.tyre + 0.05, Z(3.25)], 0.06, 0.025, [0, 0, 1], col, 4);
    wheel(A, x, D.tyre, Z(3.25), D.tyre, 0.15);
    addGeo(A, new THREE.SphereGeometry(1, 8, 5).scale(0.12, 0.21, 0.42).translate(x, D.tyre + 0.05, Z(3.22)), col, PL);
  }
  rod(A, [0, 0.9, Z(1.0)], [0, 0.25, Z(1.04)], 0.045, 0.045, [0, 0, 1], COL.chrome, 6);
  wheel(A, 0, 0.17, Z(1.04), 0.17, 0.11);
  addGeo(A, new THREE.SphereGeometry(1, 8, 5).scale(0.1, 0.19, 0.36).translate(0, 0.21, Z(1.04)), col, PL);
  propeller(P, D.prop / 2, 3, 0.21, 0.4, { segs: 12, n: 6 });
  const at = [0, Y, Z(0.4)];
  return { body: finish(A), prop: finish(P), props: [at], propAt: at, gear: null, dims: { ...D, wheelZ: Z(3.25), noseZ: Z(0), tailZ: Z(D.len), htY: 1.15, tie: [2.6, 0.84] } };
}

// ---------------------------------------------------------------- Beechcraft Baron G58
function baron(tail) {
  const D = DIMS.G58, A = acc(), P = acc(), Z = (s) => s - 3.6, Y = D.clear + D.prop / 2, col = COL.white, NX = 1.75, gear = [];
  hull(A, [[0, 0.06, 0.98, 1.1, 2.2], [0.35, 0.3, 0.78, 1.26, 2.3], [0.9, 0.46, 0.64, 1.38, 2.5], [1.6, 0.54, 0.58, 1.46, 2.6], [2.05, 0.6, 0.55, 1.5, 2.8],
    [2.8, 0.63, 0.54, 1.96, 2.8], [3.8, 0.64, 0.54, 1.98, 2.8], [4.7, 0.6, 0.58, 1.92, 2.8], [5.5, 0.48, 0.7, 1.78, 2.6], [6.6, 0.32, 0.92, 1.58, 2.4],
    [7.8, 0.17, 1.12, 1.45, 2.3], [8.65, 0.07, 1.24, 1.38, 2.2]], Z, K.hull + 8 * tail + 192, 1.26, col);
  const half = D.span / 2, wingAt = (x) => { const o = x / half; return [3.0 + 0.25 * o, 2.1 - 1.05 * o, (2 - 2 * o) * DEG, 0.72 + x * Math.tan(6 * DEG)]; };
  wings(A, N2412, [0, 1.0, 2.4, 3.6, 4.9, half], wingAt, Z, col);
  for (const side of [1, -1]) hull(A, [[1.42, 0.2, Y - 0.2, Y + 0.2, 2.2], [1.9, 0.32, 0.86, 1.56, 2.4], [3.0, 0.32, 0.76, 1.54, 2.5], [4.2, 0.27, 0.82, 1.3, 2.4], [5.0, 0.08, 0.95, 1.05, 2.2]], Z, K.plain, 0, col, 12, side * NX);
  wings(A, SYM, [0, 1.0, 2.425], (x) => { const o = x / 2.425; return [7.55 + 0.3 * o, 1.15 - 0.42 * o, 0, 1.32]; }, Z, col);
  fin(A, [[1.35, 6.6, 8.7], [1.62, 7.35, 8.9], [2.3, 7.85, 9.07], [2.96, 8.25, 9.0]], Z, col, 0.06);
  // the gear, each unit recorded for foldGear: the mains fold forward into the nacelles, the nose wheel aft into the nose
  const unit = (pivot, ang, dx, build) => { const v0 = A.p.length / 3; build(); gear.push({ v0, v1: A.p.length / 3, pivot, ang, dx }); };
  for (const side of [1, -1]) {
    const x = side * D.track / 2;
    unit([side * 1.5, 1.05, Z(4.05)], Math.PI / 2, side * 0.25, () => { rod(A, [side * 1.5, 1.05, Z(4.05)], [x, D.tyre + 0.02, Z(4.05)], 0.05, 0.05, [0, 0, 1], COL.chrome, 6); wheel(A, x, D.tyre, Z(4.05), D.tyre, 0.17); });
  }
  unit([0, 0.8, Z(1.33)], -Math.PI / 2, 0, () => { rod(A, [0, 0.8, Z(1.33)], [0, 0.3, Z(1.33)], 0.04, 0.04, [0, 0, 1], COL.chrome, 6); wheel(A, 0, 0.18, Z(1.33), 0.18, 0.12); });
  propeller(P, D.prop / 2, 3, 0.2, 0.38, { segs: 10, n: 5 });
  const props = [[-NX, Y, Z(1.42)], [NX, Y, Z(1.42)]];
  return { body: finish(A), prop: finish(P), props, propAt: props[0], gear, dims: { ...D, wheelZ: Z(4.05), noseZ: Z(0), tailZ: Z(D.len), htY: 1.32, tie: [2.6, 0.9] } };
}

// ---------------------------------------------------------------- propellers and gear, per aircraft
// All of an aircraft's propellers in one InstancedMesh (one draw call for the Baron's two); spin(a) turns each about its hub.
export function propMesh(m, mat) {
  const o = new THREE.InstancedMesh(m.prop, mat, m.props.length), q = new THREE.Matrix4();
  o.spin = (a) => { m.props.forEach((p, i) => o.setMatrixAt(i, q.makeRotationZ(a + 1.1 * i).setPosition(p[0], p[1], p[2]))); o.instanceMatrix.needsUpdate = true; };
  o.spin(0);
  o.computeBoundingSphere();
  return o;
}
// The gear of geo (its own clone of m.body: each aircraft folds its own) folded by k, 0 down to 1 up: each unit turns about its
// pivot's x axis by ang and moves dx sideways. ponytail: the whole buffer goes up while it moves (6 s); an update range if that shows.
export function foldGear(m, geo, k) {
  const p = geo.attributes.position.array, n = geo.attributes.normal.array, P0 = m.body.attributes.position.array, N0 = m.body.attributes.normal.array;
  for (const u of m.gear) {
    const c = Math.cos(u.ang * k), s = Math.sin(u.ang * k), [, py, pz] = u.pivot;
    for (let v = u.v0 * 3; v < u.v1 * 3; v += 3) {
      const y = P0[v + 1] - py, z = P0[v + 2] - pz;
      p[v] = P0[v] + u.dx * k; p[v + 1] = py + y * c - z * s; p[v + 2] = pz + y * s + z * c;
      n[v + 1] = N0[v + 1] * c - N0[v + 2] * s; n[v + 2] = N0[v + 1] * s + N0[v + 2] * c;
    }
  }
  geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
}

// ---------------------------------------------------------------- far away: a few dozen triangles
// The other three from their own numbers above: cg station, three fuselage sections [s, half width, bottom, top], the wing
// [y, LE station, chord], the tailplane [y, LE, chord], the fin [LE, chord, top], the nacelles' x (the Baron), colour.
const FAR = {
  J3: { cg: 1.75, st: [[0.1, 0.25, 0.85, 1.38], [1.4, 0.37, 0.66, 1.92], [6.4, 0.04, 1.26, 1.4]], wing: [2.0, 1.4, 1.6], ht: [1.42, 5.75, 0.85], fin: [6.0, 0.75, 2.4], col: COL.cub },
  SR22: { cg: 2.45, st: [[0.2, 0.2, 1.0, 1.4], [2.8, 0.63, 0.56, 1.93], [7.7, 0.04, 1.18, 1.27]], wing: [0.9, 2.15, 1.15], ht: [1.18, 6.5, 0.8], fin: [6.8, 1.0, 2.7], col: COL.white },
  G58: { cg: 3.6, st: [[0, 0.1, 0.95, 1.12], [3.3, 0.63, 0.54, 1.97], [8.65, 0.07, 1.24, 1.38]], wing: [0.9, 3.1, 1.6], ht: [1.32, 7.7, 0.95], fin: [7.9, 1.1, 2.97], nac: 1.75, col: COL.white },
};
export function makeFar(type) {
  const D = DIMS[type], A = acc(), F = FAR[type];
  const sec = (z, w, b, t) => [[w, b, z], [w, t, z], [-w, t, z], [-w, b, z]].map((v) => [...v, PL]);
  if (F) {
    const Z = (s) => s - F.cg;
    sweep(A, F.st.map(([s, w, b, t]) => sec(Z(s), w, b, t)), F.col, null, { cap0: true, cap1: true });
    addGeo(A, new THREE.BoxGeometry(D.span, 0.16, F.wing[2]).translate(0, F.wing[0], Z(F.wing[1] + F.wing[2] / 2)), F.col, PL);
    addGeo(A, new THREE.BoxGeometry(D.ht, 0.08, F.ht[2]).translate(0, F.ht[0], Z(F.ht[1] + F.ht[2] / 2)), F.col, PL);
    addGeo(A, new THREE.BoxGeometry(0.1, F.fin[2] - 1.3, F.fin[1]).translate(0, (F.fin[2] + 1.3) / 2, Z(F.fin[0] + F.fin[1] / 2)), F.col, PL);
    if (F.nac) for (const x of [-F.nac, F.nac]) sweep(A, [sec(Z(1.4), 0.28, 0.85, 1.52), sec(Z(4.8), 0.08, 0.92, 1.08)].map((r) => r.map((v) => [v[0] + x, v[1], v[2], v[3]])), F.col, null);
    return finish(A);
  }
  const L = D.len, nose = -2.4 - D.dn, tail0 = nose + L;
  sweep(A, [sec(nose + 0.3, 0.3, 1.0, 1.45), sec(nose + 1.6, 0.55, 0.66, 1.6), sec(nose + 3.6, 0.55, 0.66, 1.92), sec(tail0 - 0.8, 0.08, 1.12, 1.33)], COL.white, null, { cap0: true, cap1: true });
  addGeo(A, new THREE.BoxGeometry(D.span, 0.18, 1.5).translate(0, 2.0, nose + 2.75), COL.white, PL);
  addGeo(A, new THREE.BoxGeometry(D.ht, 0.08, 1.1).translate(0, HT_Y, tail0 - 0.7), COL.white, PL);
  addGeo(A, new THREE.BoxGeometry(0.1, D.h - 1.3, 1.1).translate(0, (D.h + 1.3) / 2, tail0 - 0.6), '#22476E', PL);
  return finish(A);
}

// ---------------------------------------------------------------- the one material
// The tail numbers: one row each in a 512 x 512 mask (red channel), in the order of FLEET. Upright sans-serif capitals,
// 27 cm tall on a 1.08 x 0.34 m box on the rear fuselage, ahead of the tailplane, read from both sides. Kind 5 (the other
// three) has per scheme: the windshield and the row of side windows (station, height fraction; the row's pitch and the share of
// it that is glass), the stripe, the colours and the station where the number begins.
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
uniform sampler2D uTails; uniform vec3 uNavy, uGold, uGlass, uSeam, uBlack, uBlue, uWine;
varying vec4 vP; varying float vSide;
float inside(float v, float a, float b, float w) { return smoothstep(a - w, a + w, v) * (1.0 - smoothstep(b - w, b + w, v)); }
float ramp(float x, float x0, float x1) { return clamp((x - x0) / (x1 - x0), 0.0, 1.0); }
float line(float v, float at, float w) { return 1.0 - smoothstep(0.0, w, abs(v - at)); }
float box(vec2 p, vec4 r, vec2 w) { return inside(p.x, r.x, r.z, w.x) * inside(p.y, r.y, r.w, w.y); }
float frame(vec2 p, vec4 r, vec2 w) { return clamp(box(p, r + vec4(-0.012, -0.02, 0.012, 0.02), w) - box(p, r, w), 0.0, 1.0); }`,
    fragmentMain: /* glsl */ `
float code = vP.w + 0.01, kind = mod(code, 8.0), row = mod(floor(code / 8.0), 8.0), scheme = floor(code / 64.0);
vec4 sW = vec4(1.02, 0.6, 1.4, 1.02), sR = vec4(1.47, 0.58, 2.85, 0.97), sS = vec4(0.15, 0.3, 4.0, 0.38);   // J3
float sP = 1.38, sF = 1.0, sN = 4.25; vec3 sC = uBlack, sI = uBlack;
if (scheme > 1.5 && scheme < 2.5) { sW = vec4(1.6, 0.55, 2.33, 1.02); sR = vec4(2.42, 0.58, 4.08, 0.92); sS = vec4(0.5, 0.36, 5.4, 0.42); sP = 0.85; sF = 0.88; sN = 5.6; sC = uBlue; sI = uNavy; }
else if (scheme > 2.5) { sW = vec4(2.08, 0.62, 2.78, 1.02); sR = vec4(2.92, 0.58, 4.92, 0.86); sS = vec4(0.3, 0.38, 5.8, 0.45); sP = 0.5; sF = 0.8; sN = 6.0; sC = uWine; sI = uNavy; }
float n0 = kind > 4.5 ? sN : 5.72;
float u = vSide > 0.0 ? (n0 + 1.08 - vP.x) / 1.08 : (vP.x - n0) / 1.08, v = (vP.z + 0.17) / 0.34;   // the tail number's box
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
} else if (kind > 4.5 && kind < 5.5) {   // the other three's fuselage: stations (m), height fraction
  vec2 p = vP.xy, w = fwidth(p) * 0.8 + 1e-4;
  vec3 c = mix(albedo, sC, box(p, sS, w));
  float glass = max(box(p, sW, w), box(p, sR, w) * (1.0 - smoothstep(sF - w.x / sP, sF + w.x / sP, fract((p.x - sR.x) / sP))));
  if (u > 0.0 && u < 1.0 && v > 0.0 && v < 1.0 && p.y > 0.08 && p.y < 0.92) c = mix(c, sI, tm);
  albedo = mix(c, uGlass * (0.8 + 0.4 * max(n.y, 0.0)), glass);
}`,
    uniforms: { uTails: { value: tex }, uNavy: { value: L('#003057') }, uGold: { value: L('#B3A369') }, uGlass: { value: L('#24313B') }, uSeam: { value: L('#5E646A') },
      uBlack: { value: L('#17181A') }, uBlue: { value: L('#2A4D7A') }, uWine: { value: L('#7A1F2B') } },
  });
  return shared;
}
