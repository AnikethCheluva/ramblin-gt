// Four generic airliners built in code from published dimensions, each as a near model and a far one of 28 triangles, drawn as
// one InstancedMesh per class and level (8 calls at most). Livery: white body, grey belly, one muted tail colour by a hash of
// the aircraft's id (never by its operator), no stripes, no text. Cockpit and cabin windows are painted in the shader.
// The model: nose along +x, y up, the wheels' bottom at y 0 (sim.js and traffic.js place it so).
import * as THREE from 'three';
import { LEN } from './sim.js';

// m. L length, S span, H height, D fuselage, c centre over the ground, wing (root chord, tip chord, quarter-chord sweep deg,
// dihedral deg, root leading edge as a share of L from the nose), e engine (diameter, length, from the middle, rear-mounted),
// fin (root chord, tip chord, sweep deg), tp tailplane (span, root chord, tip chord, sweep deg), g gear (track, wheelbase,
// wheel diameter, wheels a side), wl winglet height.
export const DIMS = [
  // A320 / 737-800: 37.6 / 39.5 m long, 35.8 m span, 11.8 / 12.5 m high, 3.95 m fuselage, CFM56 nacelles, track 7.6, wheelbase 12.6
  { L: LEN[0], S: 35.8, H: 12.0, D: 3.95, c: 3.3, wing: [6.1, 1.6, 25, 5.1, 0.39], e: [2.1, 4.3, 5.75, 0], fin: [6.0, 2.0, 35], tp: [12.5, 3.6, 1.3, 29], g: [7.6, 12.6, 1.14, 2], wl: 2.4 },
  // A321 / 757-200: 44.5 / 47.3 m, 35.8 / 38.1 m span, 11.8 / 13.6 m high, 2.5 m nacelles, wheelbase 16.9 / 18.3
  { L: LEN[1], S: 37.0, H: 13.0, D: 3.95, c: 3.5, wing: [7.0, 1.8, 25, 5.0, 0.38], e: [2.5, 5.0, 6.4, 0], fin: [6.8, 2.2, 35], tp: [14.6, 4.0, 1.4, 29], g: [7.4, 17.5, 1.17, 2], wl: 2.4 },
  // 787-9 / A330-300: 62.8 / 63.7 m, 60.1 / 60.3 m span, 17.0 / 16.8 m high, 5.8 / 5.6 m fuselage, 3.6 m nacelles, track 9.8, wheelbase 25.6
  { L: LEN[2], S: 60.0, H: 16.9, D: 5.75, c: 4.8, wing: [11.5, 2.6, 31, 6.0, 0.38], e: [3.6, 7.2, 9.8, 0], fin: [9.5, 3.2, 40], tp: [19.8, 6.0, 2.2, 34], g: [9.8, 25.6, 1.3, 4], wl: 0 },
  // CRJ900: 36.2 m, 24.9 m span, 7.5 m high, 2.69 m fuselage, CF34 engines on the rear fuselage, T-tail, track 4.0, wheelbase 17.3
  { L: LEN[3], S: 24.9, H: 7.5, D: 2.69, c: 2.25, wing: [4.2, 1.3, 26.9, 3.0, 0.42], e: [1.5, 3.4, 2.45, 1], fin: [4.6, 3.0, 40], tp: [8.5, 2.6, 1.1, 30], g: [4.0, 17.3, 0.9, 2], wl: 1.3, t: 1 },
];
// Muted tail colours that read as no carrier's livery (flights.md: no navy with red, no blue globe, no all-yellow, no green).
export const TAILS = ['#4a7c78', '#6b5878', '#737b4f', '#5d6b78', '#9a6a55', '#9c968c'];
export const tailOf = (id) => { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return TAILS[(h >>> 0) % TAILS.length]; };

const WHITE = '#f2f3f4', BELLY = '#a9adb2', WING = '#c9ccd0', METAL = '#b7bbc0', DARK = '#2a2d31', LEG = '#7d8288';
const deg = Math.PI / 180;

// Vertices with their normals and paint; faces turn away from `mid`, the middle of the part they belong to.
function kit(lin) {
  const P = [], N = [], C = [], B = [], F = [];
  let col = lin(WHITE), body = [0, 0, 0, 0], flag = 0, mid = [0, 0, 0];
  const put = (p, n, c = col, b = body) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(c.r, c.g, c.b); B.push(...b); F.push(flag); };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const K = {
    paint(hex, f = 0) { col = lin(hex); flag = f; return K; },   // f: 1 tail colour, 2 gear (folds away in the air), 3 nacelle
    around(m) { mid = m; return K; },
    tri(a, b, c) {
      let n = unit(cross(sub(b, a), sub(c, a)));
      const g = [(a[0] + b[0] + c[0]) / 3 - mid[0], (a[1] + b[1] + c[1]) / 3 - mid[1], (a[2] + b[2] + c[2]) / 3 - mid[2]];
      if (dot(n, g) < 0) { [b, c] = [c, b]; n = [-n[0], -n[1], -n[2]]; }
      put(a, n); put(b, n); put(c, n);
    },
    quad(a, b, c, d) { K.tri(a, b, c); K.tri(a, c, d); },
    // A smooth tube along x: rings [x, y, ry, rz], seg sides. attr(ring, side, up) -> [colour, body] or null for the defaults.
    tube(rings, seg, attr, z0 = 0) {
      const pts = rings.map(([x, y, ry, rz], i) => {
        const prev = rings[Math.max(0, i - 1)], next = rings[Math.min(rings.length - 1, i + 1)], slope = next[0] !== prev[0] ? -(next[2] - prev[2]) / (next[0] - prev[0]) : 0;
        return Array.from({ length: seg }, (_, j) => {
          const a = (j / seg) * Math.PI * 2, up = Math.cos(a), side = Math.sin(a), n = unit([slope, up, side]);
          const [c, b] = attr?.(i, j, up) || [col, body];
          return { p: [x, y + ry * up, z0 + rz * side], n: ry + rz > 0 ? n : [Math.sign(x - rings[1][0]), 0, 0], c, b };
        });
      });
      for (let i = 0; i + 1 < pts.length; i++) for (let j = 0; j < seg; j++) {
        const a = pts[i][j], b = pts[i][(j + 1) % seg], c = pts[i + 1][(j + 1) % seg], d = pts[i + 1][j];
        // outward: the side normal; order the corners so that the face's own normal (from its diagonals) agrees
        const o = dot(cross(sub(c.p, a.p), sub(d.p, b.p)), [a.n[0] + c.n[0], a.n[1] + c.n[1], a.n[2] + c.n[2]]) >= 0;
        for (const q of o ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) put(q.p, q.n, q.c, q.b);
      }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      g.setAttribute('aBody', new THREE.Float32BufferAttribute(B, 4));
      g.setAttribute('aFlag', new THREE.Float32BufferAttribute(F, 1));
      return g;
    },
  };
  return K;
}

// A tapered, swept surface from a root section to a tip section, both [x of the leading edge, y, z, chord, thickness].
function surface(K, r, t) {
  const sec = ([x, y, z, c, th]) => [[x, y, z], [x - 0.3 * c, y + th * 0.6, z], [x - c, y, z], [x - 0.3 * c, y - th * 0.4, z]];
  const A = sec(r), Bt = sec(t);
  K.around([(r[0] - r[3] / 2 + t[0] - t[3] / 2) / 2, (r[1] + t[1]) / 2, (r[2] + t[2]) / 2]);
  for (let i = 0; i < 4; i++) K.quad(A[i], A[(i + 1) % 4], Bt[(i + 1) % 4], Bt[i]);
  K.quad(Bt[0], Bt[1], Bt[2], Bt[3]);
}

// One class, near (full) or far (28 triangles).
export function build(cls, lin, far = false) {
  const d = DIMS[cls], K = kit(lin), R = d.D / 2, L = d.L, nose = L / 2, tail = -L / 2;
  const [wr, wt, sweep, dihedral, at] = d.wing, wingY = d.c - 0.3 * d.D, rootX = nose - at * L, half = d.S / 2;
  const chord = (z) => wr + (wt - wr) * Math.max(0, z - R) / (half - R);
  const leX = (z) => rootX - 0.25 * wr - Math.tan(sweep * deg) * Math.max(0, z - R) + 0.25 * chord(z);   // leading edge at z
  const wy = (z) => wingY + Math.tan(dihedral * deg) * Math.max(0, z - R);
  // fin's root leading edge: its tip's trailing edge ends over the tail cone; the tailplane's tip too (or on the fin's top: T-tail)
  const finRoot = d.c + R * 0.8, finTop = d.H, finX = tail + Math.tan(d.fin[2] * deg) * (finTop - finRoot) + d.fin[1] + 0.3;
  const tpY = d.t ? finTop - 0.25 : d.c + R * 0.2, tpX = d.t ? finX - Math.tan(d.fin[2] * deg) * (finTop - finRoot) + 0.2 : tail + Math.tan(d.tp[3] * deg) * d.tp[0] / 2 + d.tp[2] + 0.5;
  if (far) {
    K.paint(WHITE).around([0, d.c, 0]);
    const ring = (x, r) => [[x, d.c + r, 0], [x, d.c, r], [x, d.c - r, 0], [x, d.c, -r]];
    const a = ring(nose - d.D, R), b = ring(tail + d.D * 1.6, R * 0.85), tip = [nose, d.c - R * 0.2, 0], end = [tail, d.c + R * 0.5, 0];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; K.quad(a[i], a[j], b[j], b[i]); K.tri(a[i], a[j], tip); K.tri(b[i], b[j], end); }
    // flat plates seen from both sides: wings and tailplane as arrowheads, the fin as a quad
    const both = (pts, off) => { for (const sgn of [-1, 1]) { K.around(pts[0].map((v, i) => v + sgn * off[i])); for (let i = 1; i + 1 < pts.length; i++) K.tri(pts[0], pts[i], pts[i + 1]); } };
    const arrow = (x, y, w, root, tip, sw) => { const tx = x - Math.tan(sw * deg) * w; return [[x, y, 0], [tx, y, w], [tx - tip, y, w], [x - root, y, 0], [tx - tip, y, -w], [tx, y, -w]]; };
    K.paint(WING); both(arrow(rootX, wingY, half, wr, wt, sweep), [0, 1, 0]);
    both(arrow(tpX, tpY, d.tp[0] / 2, d.tp[1], d.tp[2], d.tp[3]), [0, 1, 0]);
    const fs = Math.tan(d.fin[2] * deg) * (finTop - finRoot);
    K.paint(WHITE, 1); both([[finX, finRoot, 0], [finX - fs, finTop, 0], [finX - fs - d.fin[1], finTop, 0], [finX - d.fin[0], finRoot, 0]], [0, 0, 1]);
    return K.geometry();
  }
  // fuselage: nose cone, the cabin, the tail cone sweeping up; belly grey; windows by aBody (m from the nose, up, D, cabin 1)
  const st = [[0, 0.0], [0.006, 0.3], [0.02, 0.58], [0.045, 0.8], [0.08, 0.94], [0.12, 1], [0.2, 1], [0.66, 1], [0.72, 1], [0.8, 0.86], [0.88, 0.6], [0.95, 0.36], [1, 0.12]];
  const rings = st.map(([s, r]) => { const x = nose - s * L, rise = s > 0.72 ? ((s - 0.72) / 0.28) ** 1.4 * R * 0.62 : 0, droop = s < 0.12 ? -(0.12 - s) / 0.12 * R * 0.25 : 0; return [x, d.c + rise + droop, R * r, R * r * (s < 0.12 ? 1 : 0.985)]; });
  const white = lin(WHITE), belly = lin(BELLY);
  K.paint(WHITE).tube(rings, 16, (i, j, up) => [up < -0.42 ? belly : white, [st[i][0] * L, up, d.D, st[i][0] >= 0.12 && st[i][0] <= 0.66 ? 1 : 0]]);
  // wings, with a winglet
  for (const sz of [-1, 1]) {
    const z0 = R * 0.6, z1 = half - (d.wl ? 0.3 : 0);
    K.paint(WING);
    surface(K, [leX(R) + 0.4, wy(0), sz * z0, chord(R) * 1.08, chord(R) * 0.13], [leX(z1), wy(z1), sz * z1, chord(z1), chord(z1) * 0.1]);
    if (d.wl) { const c1 = chord(z1) * 0.8; surface(K, [leX(z1) - 0.2, wy(z1), sz * z1, c1, 0.15], [leX(z1) - 0.2 - d.wl * 0.6, wy(z1) + d.wl, sz * (z1 + 0.25), c1 * 0.45, 0.1]); }
  }
  // engines: nacelle, fan face, pylon
  const [ed, el, ez, rear] = d.e, er = ed / 2;
  for (const sz of [-1, 1]) {
    const z = sz * ez;
    const ey = rear ? d.c + R * 0.35 : wy(ez) - er * 0.75, ex = rear ? tail + 0.3 * L + el : leX(ez) + el * 0.55;
    K.paint(WHITE, 3).tube([[ex, ey, er * 0.88, er * 0.88], [ex - el * 0.25, ey, er, er], [ex - el * 0.75, ey, er * 0.88, er * 0.88], [ex - el, ey, er * 0.62, er * 0.62], [ex - el - er * 0.9, ey, er * 0.12, er * 0.12]], 10, null, z);
    K.paint(DARK).tube([[ex - 0.15, ey, er * 0.86, er * 0.86], [ex - 0.35, ey, 0, 0]], 10, null, z);
    K.paint(METAL).around([ex - el * 0.5, rear ? d.c + R * 0.35 : wy(ez) - 0.2, z]);
    if (rear) { const zi = sz * R * 0.7, ym = ey; K.quad([ex - el * 0.2, ym + 0.15, zi], [ex - el * 0.8, ym + 0.15, zi], [ex - el * 0.8, ym + 0.15, z], [ex - el * 0.2, ym + 0.15, z]); K.quad([ex - el * 0.2, ym - 0.15, zi], [ex - el * 0.8, ym - 0.15, zi], [ex - el * 0.8, ym - 0.15, z], [ex - el * 0.2, ym - 0.15, z]); }
    else { const yt = wy(ez) + 0.1, yb = ey + er * 0.7; K.quad([ex - el * 0.15, yb, z - 0.2], [ex - el * 0.95, yb, z - 0.2], [ex - el * 0.95 - 1, yt, z - 0.2], [ex - el * 0.3, yt, z - 0.2]); K.quad([ex - el * 0.15, yb, z + 0.2], [ex - el * 0.95, yb, z + 0.2], [ex - el * 0.95 - 1, yt, z + 0.2], [ex - el * 0.3, yt, z + 0.2]); }
  }
  // fin (tail colour) and tailplane
  const fr = d.fin[0], ft = d.fin[1], fs = Math.tan(d.fin[2] * deg) * (finTop - finRoot);
  K.paint(WHITE, 1).around([finX - fr / 2, (finRoot + finTop) / 2, 0]);
  const fin = (y, x, c, th) => [[x, y, 0], [x - 0.3 * c, y, th * 0.5], [x - c, y, 0], [x - 0.3 * c, y, -th * 0.5]];
  const f0 = fin(finRoot - 0.4, finX + 0.3, fr + 0.4, fr * 0.11), f1 = fin(finTop, finX - fs, ft, ft * 0.1);
  for (let i = 0; i < 4; i++) K.quad(f0[i], f0[(i + 1) % 4], f1[(i + 1) % 4], f1[i]);
  K.quad(f1[0], f1[1], f1[2], f1[3]);
  const [ts, tr, tt, tsw] = d.tp;
  for (const sz of [-1, 1]) { K.paint(WING); surface(K, [tpX, tpY, sz * (d.t ? 0.1 : R * 0.35), tr, tr * 0.11], [tpX - Math.tan(tsw * deg) * ts / 2, tpY + (d.t ? 0 : Math.tan(6 * deg) * ts / 2), sz * ts / 2, tt, tt * 0.1]); }
  // gear: legs and wheels (folded away in the air through aFlag 2)
  const [track, base, wd, wheels] = d.g, wr2 = wd / 2, mainX = rootX - wr * 0.62, noseX = mainX + base;
  const leg = (x, z, top) => { K.paint(LEG, 2).around([x, top / 2, z]); const w = 0.14; K.quad([x - w, wr2, z - w], [x + w, wr2, z - w], [x + w, top, z - w], [x - w, top, z - w]); K.quad([x - w, wr2, z + w], [x + w, wr2, z + w], [x + w, top, z + w], [x - w, top, z + w]); K.quad([x - w, wr2, z - w], [x - w, wr2, z + w], [x - w, top, z + w], [x - w, top, z - w]); K.quad([x + w, wr2, z - w], [x + w, wr2, z + w], [x + w, top, z + w], [x + w, top, z - w]); };
  const wheel = (x, z) => { K.paint(DARK, 2).around([x, wr2, z]); const n = 8, w = wd * 0.3; const ring = (zz) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 2 * Math.PI) * wr2, wr2 + Math.sin((i / n) * 2 * Math.PI) * wr2, zz]); const a = ring(z - w / 2), b = ring(z + w / 2); for (let i = 0; i < n; i++) K.quad(a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]); for (let i = 1; i + 1 < n; i++) { K.tri(a[0], a[i], a[i + 1]); K.tri(b[0], b[i], b[i + 1]); } };
  for (const sz of [-1, 1]) {
    const z = sz * track / 2;
    leg(mainX, z, wingY);
    for (let k = 0; k < wheels; k++) wheel(mainX + (wheels > 2 ? (k >> 1 ? -0.8 : 0.8) : 0), z + ((k & 1) ? 0.45 : -0.45) * wd);
  }
  leg(noseX, 0, d.c - R * 0.7);
  wheel(noseX, -0.32 * wd * 0.9); wheel(noseX, 0.32 * wd * 0.9);
  return K.geometry();
}

// Schemes, all in the tail colour on the white body, none a carrier's (flights.md): 0 tail only, 1 a coloured belly, 2 a
// cheatline under the windows, 3 coloured nacelles. By a hash of the id, as the tail colour is.
export const schemeOf = (id) => { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return ((h >>> 0) >> 5) % 4; };

// The shader: tail colour, the fade and a code from the instance (aInst: rgb, then +-(code * 2 + fade), < 0 = gear up; code:
// the scheme + 4 for a freighter, no cabin windows), windows from aBody.
const VERT = {
  vertexPars: 'attribute vec4 aBody; attribute float aFlag; attribute vec4 aInst; varying vec4 vBody; varying vec4 vInst; varying float vFlag; varying float vFade; varying float vCode;',
  vertexMain: `vBody = aBody; vInst = aInst; vFlag = aFlag; vCode = floor(abs(aInst.w) * 0.5); vFade = abs(aInst.w) - 2.0 * vCode;
  if (aFlag > 1.5 && aFlag < 2.5 && aInst.w < 0.0) transformed = vec3(0.0);`,
};
const DITHER = 'if (vFade <= fract(52.983 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))))) discard;';
const FRAG = {
  fragmentPars: 'varying vec4 vBody; varying vec4 vInst; varying float vFlag; varying float vFade; varying float vCode;',
  fragmentMain: `${DITHER}
  float scheme = mod(vCode, 4.0);
  if (vFlag > 0.5 && vFlag < 1.5) albedo = vInst.rgb;
  if (vFlag > 2.5 && scheme > 2.5) albedo = vInst.rgb;
  if (vBody.z > 0.0) {
    float s = vBody.x, v = vBody.y, D = vBody.z;
    if (scheme > 0.5 && scheme < 1.5 && v < -0.42) albedo = vInst.rgb * 0.85;
    if (scheme > 1.5 && scheme < 2.5 && v > -0.16 && v < 0.0 && s > 0.5 * D) albedo = vInst.rgb;
    float cockpit = step(0.62 * D, s) * step(s, 0.98 * D) * step(0.28, v) * step(v, 0.6);
    float w = fwidth(s), row = step(0.06, v) * step(v, 0.24) * step(0.999, vBody.w) * step(vCode, 3.5);
    float holes = w > 0.25 ? 0.45 : step(fract(s / 0.508), 0.45);
    albedo = mix(albedo, vec3(0.025, 0.03, 0.035), max(cockpit, row * holes));
  }`,
};

// The fleet's meshes: near[c] and far[c] InstancedMeshes, `cap` instances each. Everything is added through add().
export function createFleet(ctx, add, { near = 64, far = 360 } = {}) {
  const { litMaterial, depthMaterial, lin } = ctx.look;
  const material = litMaterial({ vertexColors: true, ...VERT, ...FRAG });
  const depth = depthMaterial({ ...VERT, fragmentPars: FRAG.fragmentPars, depthMain: DITHER });
  const make = (c, isFar) => {
    const g = build(c, lin, isFar), n = isFar ? far : near;
    g.setAttribute('aInst', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage));
    const m = new THREE.InstancedMesh(g, material, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.count = 0; m.visible = false;
    m.name = `airliners:${c}${isFar ? 'far' : ''}`;
    add(m);
    return m;
  };
  const nearM = [0, 1, 2, 3].map((c) => make(c, false)), farM = [0, 1, 2, 3].map((c) => make(c, true));
  for (const m of nearM) ctx.castShadow?.(m, depth);
  const counts = new Int32Array(8), col = new THREE.Color();
  return {
    near: nearM, far: farM, material, depth,
    begin() { counts.fill(0); },
    // -> false when that level is full. m: the instance's world matrix; fade 0..1; gear down or not; code: scheme + 4 freighter
    put(c, isNear, m, tail, fade, gear, code = 0) {
      const k = c + (isNear ? 0 : 4), mesh = isNear ? nearM[c] : farM[c], i = counts[k];
      if (i >= mesh.instanceMatrix.count) return false;
      m.toArray(mesh.instanceMatrix.array, i * 16);
      col.set(tail);
      const a = mesh.geometry.attributes.aInst.array, w = code * 2 + Math.min(Math.max(fade, 0.002), 0.999);
      a[i * 4] = col.r; a[i * 4 + 1] = col.g; a[i * 4 + 2] = col.b; a[i * 4 + 3] = gear ? w : -w;
      counts[k] = i + 1;
      return true;
    },
    end() {
      [...nearM, ...farM].forEach((mesh, k) => {
        mesh.count = counts[k]; mesh.visible = counts[k] > 0;
        if (!counts[k]) return;
        mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.addUpdateRange(0, counts[k] * 16); mesh.instanceMatrix.needsUpdate = true;
        const a = mesh.geometry.attributes.aInst; a.clearUpdateRanges(); a.addUpdateRange(0, counts[k] * 4); a.needsUpdate = true;
      });
    },
    dispose() {
      for (const m of [...nearM, ...farM]) { ctx.uncastShadow?.(m); m.removeFromParent(); m.geometry.dispose(); m.dispose?.(); }
      material.dispose(); depth.dispose();
    },
  };
}

// Aircraft lights at night, one additive Points draw: red and green nav lights at the wing tips and a red beacon on top while
// it moves (none on a parked one), white strobes every 1.2 s on the runway and in the air, landing lights in the air or above
// 20 m/s. Sized in pixels; drawn only while uNight > 0. put(m, cls, o, phase) per plane, between begin() and end().
const LIGHT = [[1, 0.08, 0.06], [0.1, 1, 0.3], [1, 0.12, 0.08], [1, 1, 1], [1, 0.97, 0.9]];   // nav red, nav green, beacon, strobe, landing
const PX = [4, 4, 5, 7, 11];
export function createLights(ctx, add, cap = 1600) {
  const pos = new Float32Array(cap * 3), col = new Float32Array(cap * 3), size = new Float32Array(cap);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
  const material = new THREE.ShaderMaterial({
    uniforms: { uNight: ctx.U.uNight, uPx: { value: 1 } },
    vertexShader: `attribute float aSize; attribute vec3 color; varying vec3 vC; uniform float uPx;
      void main() { vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPx * clamp(900.0 / -mv.z, 0.6, 1.8); }`,
    fragmentShader: `varying vec3 vC; uniform float uNight;
      void main() { float a = 1.0 - smoothstep(0.15, 0.5, length(gl_PointCoord - 0.5)); gl_FragColor = vec4(vC * a * min(1.0, uNight * 2.0), 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(g, material);
  pts.frustumCulled = false; pts.visible = false; pts.name = 'airliners-lights';
  add(pts);
  // per class, plane-local points: wing tips (left, right), the beacon, the landing lights (left, right)
  const at = DIMS.map((d) => {
    const R = d.D / 2, half = d.S / 2, rootX = d.L / 2 - d.wing[4] * d.L, tipX = rootX - 0.25 * d.wing[0] - Math.tan(d.wing[2] * deg) * (half - R) - 0.5;
    const wy = d.c - 0.3 * d.D + Math.tan(d.wing[3] * deg) * (half - R);
    return [[tipX, wy, -half], [tipX, wy, half], [0, d.c + R + 0.2, 0], [rootX + 0.3, d.c - 0.3 * d.D, -R - 1.2], [rootX + 0.3, d.c - 0.3 * d.D, R + 1.2]];
  });
  const v = new THREE.Vector3();
  let n = 0;
  const one = (m, p, k) => { if (n >= cap) return; v.set(p[0], p[1], p[2]).applyMatrix4(m); v.toArray(pos, n * 3); col.set(LIGHT[k], n * 3); size[n] = PX[k]; n++; };
  return {
    points: pts,
    get on() { return ctx.U.uNight.value > 0; },
    begin() { n = 0; },
    put(m, cls, o, phase) {
      if (o.stand >= 0) return;
      const P = at[cls], t = Date.now() / 1000 + phase;
      one(m, P[0], 0); one(m, P[1], 1);
      if (t % 1.0 < 0.15) one(m, P[2], 2);
      if ((o.air || o.v > 15) && t % 1.2 < 0.08) { one(m, P[0], 3); one(m, P[1], 3); }
      if (o.air || o.v > 20) { one(m, P[3], 4); one(m, P[4], 4); }
    },
    end() {
      pts.visible = n > 0 && ctx.U.uNight.value > 0;
      material.uniforms.uPx.value = ctx.renderer?.getPixelRatio?.() || 1;
      g.setDrawRange(0, n);
      for (const k of ['position', 'color', 'aSize']) { const a = g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
    },
    dispose() { pts.removeFromParent(); g.dispose(); material.dispose(); },
  };
}
