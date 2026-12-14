// Car bodies for street traffic and the Connector. A near, a far and a box mesh, each with four body types: the
// triangles are the same for every type, only the vertices move. The shapes live in a small float texture (a row per
// type; per vertex a position texel and a normal texel), so one instanced draw call shows all four.
//
// Use: const { near, far, box, uniforms } = carGeometries(); a material with CAR_PARS in vertexPars and `carBody(type)` in
// vertexMain sets `transformed` and `objectNormal`, and `vColor = carColor(tint, distance to the camera)`. Attribute aK
// per vertex: x 1 takes the instance colour, y lamps (1 head, 2 tail), z texture column, w 1 and up contact shadow and
// wheels (the far mesh can drop them), 2 and 3 the two halves of an alloy wheel's spokes.
// `position` holds a sedan shrunk until it fits inside every type: a plain shadow caster for all of them, no second
// shader needed (ponytail: a pickup's shadow is 0.4 m short at each end; a depthMaterial with carBody would fix it).
// near.userData.body: how many indices come before the contact shadow, for who draws a softer one (setDrawRange).
// nearCar(CAR_TYPES[i]) gives the plain lists of one type (P, N, C, K, I) for cars baked into other geometry.
// Models face -z, metres, wheels on y = 0.
import * as THREE from 'three';
import { linV } from './look.js';

// share: part of the traffic. L, W, H: size. zf, zr: axles. wr: wheel radius. top: body top line [z, y] front to rear (hood, belt, deck).
// cab: [windscreen foot z, roof front z, roof rear z, rear window foot z]. bed: [z0, z1] of an open bed, or null.
export const CAR_TYPES = [
  { name: 'sedan', share: 0.30, L: 4.88, W: 1.84, H: 1.445, zf: -1.44, zr: 1.38, wr: 0.335, cab: [-1.05, -0.25, 0.85, 1.75], bed: null,
    top: [[-2.44, 0.70], [-2.18, 0.79], [-1.0, 0.95], [1.65, 1.0], [2.2, 0.98], [2.44, 0.90]] },
  { name: 'SUV', share: 0.45, L: 4.6, W: 1.86, H: 1.68, zf: -1.39, zr: 1.3, wr: 0.36, cab: [-1.1, -0.4, 1.65, 2.2], bed: null,
    top: [[-2.3, 0.86], [-2.06, 0.97], [-0.95, 1.08], [1.6, 1.12], [2.1, 1.12], [2.3, 1.08]] },
  { name: 'pickup', share: 0.16, L: 5.89, W: 2.02, H: 1.94, zf: -1.98, zr: 1.7, wr: 0.41, cab: [-1.35, -0.65, 0.85, 1.02], bed: [1.18, 2.8],
    top: [[-2.945, 1.02], [-2.7, 1.12], [-1.5, 1.21], [1.0, 1.24], [2.7, 1.24], [2.945, 1.24]] },
  { name: 'van', share: 0.09, L: 5.17, W: 1.98, H: 1.76, zf: -1.62, zr: 1.44, wr: 0.36, cab: [-1.7, -0.65, 1.95, 2.45], bed: null,
    top: [[-2.585, 0.80], [-2.35, 0.91], [-1.6, 1.02], [1.9, 1.08], [2.35, 1.08], [2.585, 1.02]] },
];

const PAINT = '#FFFFFF', GLASS = '#2A3138', TYRE = '#1C1C1E', UNDER = '#111214', SHADOW = '#1B1C1F', LAMP = '#F4F0E0', TAIL = '#B0201A';
const yAt = (line, z) => {
  let i = 0;
  while (i < line.length - 2 && z > line[i + 1][0]) i++;
  const [z0, y0] = line[i], [z1, y1] = line[i + 1];
  return y0 + (y1 - y0) * Math.max(0, Math.min(1, (z - z0) / (z1 - z0)));
};

// Collects flat quads and triangles: corners in order, seen from outside they run anticlockwise.
function mesh() {
  const m = { P: [], N: [], C: [], K: [], I: [] };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  m.face = (pts, hex, tint = 0, glow = 0, flag = 0, side = 1) => {   // side -1: the mirrored face, order reversed
    if (side < 0) pts = pts.slice().reverse();
    a.fromArray(pts[0]); b.fromArray(pts[1]).sub(a); c.fromArray(pts[2]).sub(a);
    const n = b.clone().cross(c);
    if (pts[3]) n.add(c.clone().cross(new THREE.Vector3().fromArray(pts[3]).sub(a)));
    n.normalize();
    const base = m.P.length / 3, L = linV(hex);
    for (const p of pts) { m.P.push(...p); m.N.push(n.x, n.y, n.z); m.C.push(L.x, L.y, L.z); m.K.push(tint, glow, 0, flag); }
    for (let i = 2; i < pts.length; i++) m.I.push(base, base + i - 1, base + i);
  };
  // A flat panel facing the front (dir -1) or the rear (dir 1).
  m.panel = (x0, x1, y0, y1, z, dir, hex, glow = 0) => m.face([[x1, y0, z], [x1, y1, z], [x0, y1, z], [x0, y0, z]], hex, 0, glow, 0, dir);
  return m;
}
const mx = (s, p) => [s * p[0], p[1], p[2]];

// The contact shadow: the body outline with its corners cut, so no hard rectangle shows round the car.
function shadow(m, T) {
  const x = T.W / 2 - 0.02, z = T.L / 2 - 0.06, k = 0.35, y = 0.03;
  const o = [[x, y, z - k], [x - k, y, z], [k - x, y, z], [-x, y, z - k], [-x, y, k - z], [k - x, y, -z], [x - k, y, -z], [x, y, k - z]];
  m.face([...o].reverse(), SHADOW, 0, 0, 1);
}

export function nearCar(T) {
  const m = mesh(), W = T.W / 2, f = T.L / 2, AR = T.wr + 0.07, NA = 5, yb = 0.24;
  // Body: cross-sections at stations front to rear, [z, bottom y, half width]; the bottom follows the wheel arches.
  const arch = (z) => Array.from({ length: NA + 1 }, (_, i) => {
    const t = Math.PI * (1 - i / NA);
    return [z + AR * Math.cos(t), i % NA ? T.wr - 0.02 + AR * Math.sin(t) : yb, W];
  });
  const st = [[-f, yb + 0.06, W * 0.84], [-f + 0.26, yb, W], ...arch(T.zf), ...arch(T.zr), [f - 0.24, yb, W], [f, yb + 0.08, W * 0.87]];
  const sec = st.map(([z, y0, w]) => { const y1 = yAt(T.top, z); return [[w * 0.97, y0, z], [w, Math.max(y0 + 0.02, y1 - 0.2), z], [w * 0.92, y1, z]]; });
  for (let i = 0; i + 1 < sec.length; i++) {
    const a = sec[i], b = sec[i + 1];
    for (const s of [1, -1]) for (const j of [0, 1]) m.face([a[j], a[j + 1], b[j + 1], b[j]].map((p) => mx(s, p)), PAINT, 1, 0, 0, s);
    m.face([a[2], mx(-1, a[2]), mx(-1, b[2]), b[2]], PAINT, 1);
  }
  for (const [c, s] of [[sec[0], 1], [sec[sec.length - 1], -1]]) m.face([c[0], mx(-1, c[0]), mx(-1, c[1]), mx(-1, c[2]), c[2], c[1]], PAINT, 1, 0, 0, s);
  // Underside and wheel wells: a dark core between the wheels, and a lid over them.
  const u = W - 0.28, z0 = -f + 0.3, z1 = f - 0.3, ya = T.wr + AR - 0.02;
  for (const s of [1, -1]) m.face([[u, yb, z1], [u, yb, z0], [u, ya, z0], [u, ya, z1]].map((p) => mx(s, p)), UNDER, 0, 0, 0, s);
  for (const [w, y] of [[u, yb + 0.02], [W - 0.04, ya]]) m.face([[w, y, z0], [w, y, z1], [-w, y, z1], [-w, y, z0]], UNDER);

  // Cabin: glass all round, then painted roof and pillars on top of it.
  const [c0, c1, c2, c3] = T.cab, bw = W * 0.88, rw = W * 0.74, yr = T.H - 0.05, cm = (c1 + c2) / 2, bm = (c0 + c3) / 2;
  const foot = (z) => yAt(T.top, z) - 0.02;
  const A = [bw, foot(c0), c0], B = [rw, yr, c1], R = [rw, T.H - 0.01, cm], C = [rw, yr, c2], D = [bw, foot(c3), c3], M = [bw, foot(bm), bm];
  m.face([A, mx(-1, A), mx(-1, B), B], GLASS);
  m.face([C, mx(-1, C), mx(-1, D), D], GLASS);
  for (const s of [1, -1]) { m.face([A, B, R, M].map((p) => mx(s, p)), GLASS, 0, 0, 0, s); m.face([M, R, C, D].map((p) => mx(s, p)), GLASS, 0, 0, 0, s); }
  const [B2, R2, C2] = [B, R, C].map(([x, y, z]) => [x + 0.015, y, z]);   // a hair wider than the glass, no slit above it
  m.face([B2, mx(-1, B2), mx(-1, R2), R2], PAINT, 1);
  m.face([R2, mx(-1, R2), mx(-1, C2), C2], PAINT, 1);
  const on = (z, zr, t) => [bw + (rw - bw) * t + 0.014, foot(z) + (yr - foot(z)) * t + 0.01, z + (zr - z) * t];   // on the side glass
  for (const s of [1, -1]) {
    for (const [a, b, w] of [[c0 - 0.02, c1 - 0.02, 0.09], [cm - 0.02, cm - 0.02, 0.1], [c3 - 0.2, c2 - 0.14, 0.2]]) {
      m.face([on(a, b, 0), on(a, b, 1), on(a + w, b + w * 0.8, 1), on(a + w, b + w * 0.8, 0)].map((p) => mx(s, p)), PAINT, 1, 0, 0, s);
    }
    // mirror: front and back face and a top
    const zm = c0 + 0.32, y0 = foot(zm) + 0.03, x0 = bw - 0.03, x1 = W + 0.14;
    m.face([[x1, y0, zm], [x0, y0, zm], [x0, y0 + 0.14, zm], [x1, y0 + 0.14, zm]].map((p) => mx(s, p)), PAINT, 1, 0, 0, s);
    m.face([[x0, y0, zm + 0.1], [x1, y0, zm + 0.1], [x1, y0 + 0.14, zm + 0.1], [x0, y0 + 0.14, zm + 0.1]].map((p) => mx(s, p)), GLASS, 0, 0, 0, s);
    m.face([[x1, y0 + 0.14, zm], [x0, y0 + 0.14, zm], [x0, y0 + 0.14, zm + 0.1], [x1, y0 + 0.14, zm + 0.1]].map((p) => mx(s, p)), PAINT, 1, 0, 0, s);
    // wheels: tyre disc, alloy face (one dark grey; carColor adds the spokes up close) and the tread below the arch
    const N = 10, x2 = W - 0.02, x3 = x2 - 0.24;
    for (const z of [T.zf, T.zr]) {
      const p = (i, r, x) => { const t = ((i + 0.5) / N) * Math.PI * 2; return [x, T.wr - r * Math.cos(t), z - r * Math.sin(t)]; };
      m.face(Array.from({ length: N }, (_, i) => p(i, T.wr, x2)).map((q) => mx(s, q)), TYRE, 0, 0, 1, s);
      for (let i = 0; i < N; i++) m.face([[x2 + 0.012, T.wr, z], p(i, T.wr * 0.68, x2 + 0.012), p(i + 1, T.wr * 0.68, x2 + 0.012)].map((q) => mx(s, q)), '#484B4F', 0, 0, 2 + i % 2, s);
      for (let i = -3; i < 2; i++) m.face([p(i, T.wr, x2), p(i, T.wr, x3), p(i + 1, T.wr, x3), p(i + 1, T.wr, x2)].map((q) => mx(s, q)), TYRE, 0, 0, 1, s);
    }
  }

  // Front: lamps, grille, plate. Rear: lamps, plate. The bed of a pickup is a dark tray on the deck.
  const lf = sec[0][1][0] - 0.02, lr = sec[sec.length - 1][1][0] - 0.02, yf = yAt(T.top, -f) - 0.11, yt = yAt(T.top, f) - 0.14;
  for (const s of [1, -1]) {
    m.panel(...(s > 0 ? [lf - 0.36, lf] : [-lf, 0.36 - lf]), yf - 0.07, yf + 0.06, -f - 0.012, -1, LAMP, 1);
    m.panel(...(s > 0 ? [lr - 0.34, lr] : [-lr, 0.34 - lr]), yt - 0.08, yt + 0.08, f + 0.012, 1, TAIL, 2);
  }
  m.panel(0.4 - lf, lf - 0.4, yf - 0.16, yf + 0.04, -f - 0.012, -1, '#15171A');
  m.panel(-0.26, 0.26, yf - 0.32, yf - 0.2, -f - 0.012, -1, '#D8DAD6');
  m.panel(-0.26, 0.26, yt - 0.22, yt - 0.1, f + 0.012, 1, '#D8DAD6');
  const [b0, b1] = T.bed || [0, 0], bx = T.bed ? W * 0.78 : 0, by = T.bed ? yAt(T.top, 2) + 0.025 : 0.5;
  m.face([[bx, by, b0], [-bx, by, b0], [-bx, by, b1], [bx, by, b1]], '#17181A');
  m.body = m.I.length;
  shadow(m, T);
  return m;
}

// 40 triangles: two boxes, wheels, shadow and lamps.
function farCar(T) {
  const m = mesh(), W = T.W / 2, f = T.L / 2 - 0.05, [c0, c1, c2, c3] = T.cab, y0 = 0.26, yf = yAt(T.top, -2), yr = yAt(T.top, 2), rw = W * 0.74, bw = W * 0.88, F = [W, y0, -f], G = [W, yf, -f], H = [W, yr, f], J = [W, y0, f];
  const A = [bw, yf, c0], B = [rw, T.H, c1], C = [rw, T.H, c2], D = [bw, yr, c3];
  for (const s of [1, -1]) {
    m.face([F, G, H, J].map((p) => mx(s, p)), PAINT, 1, 0, 0, s);
    m.face([A, B, C, D].map((p) => mx(s, p)), GLASS, 0, 0, 0, s);
    for (const z of [T.zf, T.zr]) m.face([[-1, 0.02], [-1, 1.75], [1, 1.75], [1, 0.02]].map(([a, h]) => [s * (W + 0.04), h * T.wr, z + a * 0.85 * T.wr]), TYRE, 0, 0, 1, s);
    const a = [W * 0.42, W * 0.84], b = s > 0 ? a : [-a[1], -a[0]], yl = yAt(T.top, -f) - 0.11, yt = yAt(T.top, f) - 0.14;
    m.panel(...b, yl - 0.08, yl + 0.08, -f - 0.04, -1, LAMP, 1);
    m.panel(...b, yt - 0.09, yt + 0.09, f + 0.04, 1, TAIL, 2);
  }
  m.face([F, mx(-1, F), mx(-1, G), G], PAINT, 1);
  m.face([J, mx(-1, J), mx(-1, H), H], PAINT, 1, 0, 0, -1);
  m.face([G, mx(-1, G), mx(-1, H), H], PAINT, 1);
  m.face([A, mx(-1, A), mx(-1, B), B], GLASS);
  m.face([C, mx(-1, C), mx(-1, D), D], GLASS);
  m.face([B, mx(-1, B), mx(-1, C), C], PAINT, 1);
  shadow(m, T);
  return m;
}

// 14 triangles, for motorway cars 900 m and more away (a few pixels): one box of the car's side area, paint below fading to glass at
// the top of the sides and ends, a paint lid, and one lamp band at each end (as wide as the far car's two lamps).
function boxCar(T) {
  const m = mesh(), W = T.W / 2, f = T.L / 2 - 0.05, y0 = 0.26, yb = (yAt(T.top, -2) + yAt(T.top, 2)) / 2, y1 = yb + 0.4 * (T.H - yb);
  const yl = yAt(T.top, -f) - 0.11, yt = yAt(T.top, f) - 0.14;
  const quad = (pts, side = 1) => {   // bottom two corners paint, top two glass
    const base = m.P.length / 3;
    m.face(pts, PAINT, 1, 0, 0, side);
    const L = linV(GLASS);
    for (let v = base; v < base + 4; v++) if (m.P[v * 3 + 1] > y0 + 0.01) { m.C.splice(v * 3, 3, L.x, L.y, L.z); m.K[v * 4] = 0; }
  };
  for (const s of [1, -1]) quad([[W, y0, -f], [W, y1, -f], [W, y1, f], [W, y0, f]].map((p) => mx(s, p)), s);
  quad([[W, y0, -f], [-W, y0, -f], [-W, y1, -f], [W, y1, -f]]);
  quad([[-W, y0, f], [W, y0, f], [W, y1, f], [-W, y1, f]]);
  m.face([[W, y1, -f], [-W, y1, -f], [-W, y1, f], [W, y1, f]], PAINT, 1);
  m.panel(-W * 0.42, W * 0.42, yl - 0.08, yl + 0.08, -f - 0.04, -1, LAMP, 1);
  m.panel(-W * 0.42, W * 0.42, yt - 0.09, yt + 0.09, f + 0.04, 1, TAIL, 2);
  return m;
}

export const CAR_PARS = /* glsl */ `
attribute vec4 aK;
uniform sampler2D uCar;
// Vertex of this body type; returns the height of the lamp it belongs to (0 for other parts).
float carBody(float type, inout vec3 pos, inout vec3 nor) {
  ivec2 t = ivec2(int(aK.z + 0.5) * 2, int(type + 0.5));
  vec4 p = texelFetch(uCar, t, 0);
  pos = p.xyz; nor = texelFetch(uCar, t + ivec2(1, 0), 0).xyz;
  return p.w;
}
// The vertex colour: painted parts take the tint. Spokes show within 5 m and are gone by 12 m, where they would sparkle.
vec3 carColor(vec3 tint, float dist) {
  float spokes = aK.w < 1.5 ? 0.0 : (aK.w < 2.5 ? 0.2 : 1.5) * (1.0 - smoothstep(5.0, 12.0, dist));
  return color.rgb * mix(vec3(1.0 + spokes), tint, aK.x);
}`;

// A body type by its share of the traffic; u is a random number 0..1.
export const pickCarType = (u) => { const i = CAR_TYPES.findIndex((t) => (u -= t.share) <= 0); return i < 0 ? 0 : i; };

let made = null;
export function carGeometries() {
  if (made) return made;
  const tiers = [nearCar, farCar, boxCar].map((f) => CAR_TYPES.map(f)), nv = tiers.map((t) => t[0].P.length / 3), cols = nv[0] + nv[1] + nv[2];
  const tex = new Float32Array(cols * 2 * 4 * CAR_TYPES.length);
  const geos = tiers.map((types, k) => {
    const first = nv.slice(0, k).reduce((a, b) => a + b, 0), m = types[0];
    types.forEach((t, row) => {
      for (let v = 0; v < nv[k]; v++) {
        tex.set([t.P[v * 3], t.P[v * 3 + 1], t.P[v * 3 + 2], 0, t.N[v * 3], t.N[v * 3 + 1], t.N[v * 3 + 2], 0], (row * cols + first + v) * 8);
      }
      for (let v = 0; v < nv[k];) {   // lamp quads: the mean height goes into w
        if (!t.K[v * 4 + 1]) { v++; continue; }
        const y = (t.P[v * 3 + 1] + t.P[v * 3 + 4] + t.P[v * 3 + 7] + t.P[v * 3 + 10]) / 4;
        for (let e = 0; e < 4; e++) tex[(row * cols + first + v + e) * 8 + 3] = y;
        v += 4;
      }
    });
    for (let v = 0; v < nv[k]; v++) m.K[v * 4 + 2] = first + v;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(m.P.map((p, i) => (i % 3 === 2 ? p * 0.92 : p * 0.98)), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(m.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(m.C, 3));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(m.K, 4));
    g.setIndex(m.I);
    g.userData.body = m.body;
    return g;
  });
  const map = new THREE.DataTexture(tex, cols * 2, CAR_TYPES.length, THREE.RGBAFormat, THREE.FloatType);
  map.magFilter = map.minFilter = THREE.NearestFilter;
  map.needsUpdate = true;
  return (made = { near: geos[0], far: geos[1], box: geos[2], uniforms: { uCar: { value: map } } });
}
