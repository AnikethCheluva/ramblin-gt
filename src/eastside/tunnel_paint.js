// The paint of the Krog Street Tunnel, Cabbagetown and the Inman Park edge: one material for all of it, and one for fences.
// Vertex data aT = (u, v, kind, p): metres along and up a face (world x, z on flat things), the pattern, the pattern's own number.
// Every picture and every word on the walls is our own: letters from the stroke font below, laid over each other by the
// shader in layers, as paint gathers in the tunnel. Nothing is copied from a real wall.
import * as THREE from 'three';

// 12, 13 and 16 are the numbers the writer in downtown/pemberton_kit.js uses itself.
export const K = { PLAIN: 0, ART: 1, MURAL: 2, GLASS: 3, CONC: 4, SIDING: 5, BRICK: 6, SHINGLE: 7, FLAT: 8, SEAM: 9, CORR: 10, ARTCORR: 11, SIGN: 12, PAVE: 13, STONE: 14, MULCH: 15, LEAF: 16, WIN: 17, FLOOR: 18, BALLAST: 19, GLOW: 20, HEX: 21, STEEL: 22, STONES: 23 };

// ---------------------------------------------------------------- a font of strokes: points on a grid 5 wide, 7 high
const FONT = { A: '062046 1434', B: '0600304133031333 3344453606', C: '4130100105163645', D: '06002042442606', E: '40000646 0333', F: '400006 0333', G: '41301001051636454323', H: '0006 4046 0343', I: '2026', J: '4045361605',
  K: '0006 400346', L: '000646', M: '0600234046', N: '06004640', O: '1030414536160501 0110', P: '06003041423303', Q: '1030414536160501 0110 3447', R: '06003041423303 2346', S: '413010010213334445361605', T: '0040 2026', U: '000516364540',
  V: '002640', W: '0016233640', X: '0046 4006', Y: '002340 2326', Z: '00400646', 1: '112026', 3: '0110304142334445361605 1333', 9: '4313020110304146', '+': '2125 0343', '-': '0343', ' ': '' };
const strokes = (c) => FONT[c].split(' ').filter(Boolean).map((s) => s.match(/../g).map((p) => [+p[0] / 4, +p[1] / 6]));
const PIECES = ['KROG', 'ATLAS', 'EAST', 'PEACH', 'TRAIN', 'BUZZ', 'KUDZU', 'SOUL'];
const TAGS = ['WYLIE', 'INMAN', 'HELLO', 'STOMP', 'PICKLE', 'MOON', 'RAIN', 'ECHO', 'LOVE', 'YES', 'HONEY', 'NOVA', 'GRITS', 'PEACE', 'FERN', 'OKRA', 'JACKET', 'SUNNY', 'PLUM', 'TRACK 9', 'ROLL', 'DREAM', 'SING', 'FLY', 'SLOW', 'WOW', 'ZIGZAG', 'A+B', 'TURNIP', 'ROOTS', '1913', 'COMET'];

function random(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

// 512 x 512: red = bodies of the pieces, green = bodies with their outlines (2 x 4 cells), blue = tags (4 x 8), alpha = line pictures (4 x 4)
function artwork() {
  const S = 512, R = random(1913), layer = (draw) => {
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.strokeStyle = g.fillStyle = '#fff'; draw(g);
    return g.getImageData(0, 0, S, S).data;
  };
  const cell = (g, x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(g); g.restore(); };
  const line = (g, pts, close) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); if (close) g.closePath(); };
  // the letters of a piece: [strokes in pixels, width, round]
  const set = PIECES.map((word, k) => {
    const n = word.length, round = k % 2 === 1, adv = 200 / n, w = adv * (round ? 0.5 : 0.36);
    return [...word].map((c, i) => {
      const x0 = 28 + i * adv + adv * 0.2, y0 = 34 + (R() - 0.5) * 16, sw = adv * 0.66, sh = 60 + R() * 10, sl = round ? (R() - 0.5) * 0.2 : 0.22, t = (R() - 0.5) * 0.22;
      const put = ([a, b]) => { const x = (a - 0.5) * sw + (0.5 - b) * sh * sl, y = (b - 0.5) * sh; return [x0 + sw / 2 + x * Math.cos(t) - y * Math.sin(t), y0 + sh / 2 + x * Math.sin(t) + y * Math.cos(t)]; };
      const L = strokes(c).map((s) => s.map(put));
      if (!round && (i === 0 || i === n - 1)) {   // an arrow swings out of the first and the last letter
        const a = put(i ? [1, 0.9] : [0, 0.12]), d = i ? 1 : -1, b = [a[0] + d * 20, a[1] + d * 13], e = [b[0] + d * 3, b[1] - d * 21];
        L.push([a, b, e], [[e[0] - 9, e[1] + d * 9], e, [e[0] + 9, e[1] + d * 7]]);
      }
      return [L, w, round];
    });
  });
  const pieces = (extra) => (g) => set.forEach((letters, k) => cell(g, (k % 2) * 256, (k >> 1) * 128, 256, 128, () => {
    for (const [L, w, round] of letters) {
      g.lineJoin = g.lineCap = round ? 'round' : 'miter'; if (!round) g.lineCap = 'square'; g.miterLimit = 3;
      if (!extra) { g.strokeStyle = '#000'; g.lineWidth = w + 7; for (const s of L) { line(g, s); g.stroke(); } g.strokeStyle = '#fff'; }   // the dark gap where a letter lies over the next
      g.lineWidth = w + extra; for (const s of L) { line(g, s); g.stroke(); }
    }
  }));
  const tags = (g) => TAGS.forEach((word, k) => cell(g, (k % 4) * 128, (k >> 2) * 64, 128, 64, () => {
    const n = word.length, adv = Math.min(24, 104 / n), x0 = 64 - adv * n / 2; g.lineWidth = 4.6; g.lineJoin = g.lineCap = 'round';
    [...word].forEach((c, i) => {
      const up = R() * 8, h = 27 + R() * 8, wob = () => (R() - 0.5) * 3;
      for (const s of strokes(c)) { line(g, s.map(([a, b]) => [x0 + i * adv + a * adv * 0.8 + (1 - b) * 8 + wob(), 12 + up + b * h + wob()])); g.stroke(); }
    });
    if (k % 3 === 0) { g.lineWidth = 3; line(g, [[14, 56], [60, 52], [112, 57], [104, 60]]); g.stroke(); }
    if (k % 4 === 1) { g.lineWidth = 3; line(g, [[8, 20], [14, 6], [18, 16], [24, 4], [28, 18]]); g.stroke(); }   // three points over the first letter
  }));
  const arc = (g, x, y, r, a = 0, b = 7, ry = r) => { g.beginPath(); g.ellipse(x, y, r, ry, 0, a, b); };
  const PICS = [
    (g) => { arc(g, 64, 64, 46); g.stroke(); for (const x of [46, 82]) { arc(g, x, 54, 12); g.stroke(); arc(g, x + 3, 56, 5); g.fill(); } line(g, [[38, 84], [52, 94], [64, 88], [78, 95], [92, 82]]); g.stroke(); },   // a round face
    (g) => { line(g, [[64, 112], [18, 62], [20, 34], [42, 22], [64, 42], [86, 22], [108, 34], [110, 62]], 1); g.stroke(); line(g, [[40, 60], [56, 60], [64, 44], [74, 76], [80, 60], [92, 60]]); g.stroke(); },   // heart
    (g) => { const P = []; for (let i = 0; i < 10; i++) { const r = i & 1 ? 22 : 54, a = i / 10 * 6.283 - 1.57; P.push([64 + r * Math.cos(a), 66 + r * Math.sin(a)]); } line(g, P, 1); g.stroke(); arc(g, 64, 66, 9); g.fill(); },   // star
    (g) => { line(g, [[16, 96], [16, 36], [40, 66], [64, 24], [88, 66], [112, 36], [112, 96]], 1); g.stroke(); line(g, [[18, 108], [110, 108]]); g.stroke(); },   // crown
    (g) => { g.beginPath(); g.moveTo(10, 64); g.quadraticCurveTo(64, 12, 118, 64); g.quadraticCurveTo(64, 116, 10, 64); g.stroke(); arc(g, 64, 64, 22); g.stroke(); arc(g, 64, 64, 10); g.fill(); for (let i = 0; i < 5; i++) { line(g, [[28 + i * 18, 26 - (i === 2 ? 8 : 0)], [30 + i * 17, 12 - (i === 2 ? 8 : 0)]]); g.stroke(); } },   // eye
    (g) => { arc(g, 64, 64, 13); g.fill(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.beginPath(); g.ellipse(64 + 34 * Math.cos(a), 64 + 34 * Math.sin(a), 18, 10, a, 0, 7); g.stroke(); } },   // flower
    (g) => { g.beginPath(); g.moveTo(14, 70); g.quadraticCurveTo(50, 26, 92, 62); g.lineTo(116, 40); g.lineTo(112, 92); g.lineTo(92, 74); g.quadraticCurveTo(50, 112, 14, 70); g.stroke(); arc(g, 36, 64, 5); g.fill(); for (const x of [52, 66, 80]) { arc(g, x - 6, 68, 12, -1, 1); g.stroke(); } },   // fish
    (g) => { g.beginPath(); g.moveTo(52, 70); g.bezierCurveTo(50, 92, 46, 104, 42, 112); g.lineTo(86, 112); g.bezierCurveTo(80, 104, 78, 92, 76, 70); g.stroke(); g.beginPath(); g.moveTo(12, 70); g.bezierCurveTo(20, 6, 108, 6, 116, 70); g.closePath(); g.stroke(); for (const [x, y, r] of [[44, 48, 9], [76, 40, 11], [94, 58, 6]]) { arc(g, x, y, r); g.fill(); } },   // mushroom
    (g) => { line(g, [[26, 104], [26, 34], [40, 50], [64, 42], [88, 50], [102, 34], [102, 104]], 1); g.stroke(); for (const x of [46, 82]) { arc(g, x, 70, 13); g.stroke(); arc(g, x, 70, 5); g.fill(); } line(g, [[58, 84], [64, 94], [70, 84]], 1); g.fill(); },   // owl
    (g) => { arc(g, 64, 64, 26); g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, r = i & 1 ? 48 : 57; line(g, [[64 + 33 * Math.cos(a), 64 + 33 * Math.sin(a)], [64 + r * Math.cos(a), 64 + r * Math.sin(a)]]); g.stroke(); } },   // sun
    (g) => { g.beginPath(); g.moveTo(64, 112); g.quadraticCurveTo(58, 70, 64, 20); g.stroke(); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { g.beginPath(); g.ellipse(64 + s * 19, 30 + i * 16, 19, 7, -s * 0.5, 0, 7); g.stroke(); } },   // leaf stalk
    (g) => { for (let i = 0; i < 3; i++) { g.beginPath(); for (let x = 4; x <= 124; x += 4) g.lineTo(x, 40 + i * 24 + 10 * Math.sin(x / 11 + i)); g.stroke(); } },   // waves
    (g) => { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64, 60); g.bezierCurveTo(64 + s * 20, 8, 64 + s * 64, 20, 64 + s * 48, 62); g.bezierCurveTo(64 + s * 56, 108, 64 + s * 18, 112, 64, 70); g.stroke(); arc(g, 64 + s * 32, 44, 8); g.fill(); arc(g, 64 + s * 28, 84, 6); g.fill(); } line(g, [[64, 44], [64, 92]]); g.stroke(); },   // butterfly
    (g) => { g.beginPath(); for (let a = 0; a < 19; a += 0.25) g.lineTo(64 + a * 2.8 * Math.cos(a), 64 + a * 2.8 * Math.sin(a)); g.stroke(); },   // spiral
    (g) => { line(g, [[20, 40], [84, 40], [108, 64], [108, 88], [20, 88]], 1); g.stroke(); for (const x of [38, 64, 92]) { arc(g, x, 94, 9); g.fill(); } line(g, [[30, 52], [50, 52], [50, 68], [30, 68]], 1); g.stroke(); line(g, [[60, 52], [80, 52], [80, 68], [60, 68]], 1); g.stroke(); line(g, [[34, 40], [34, 20], [48, 20], [48, 40]]); g.stroke(); },   // an engine
    (g) => { line(g, [[12, 100], [40, 44], [54, 70], [78, 24], [116, 100]], 1); g.stroke(); arc(g, 28, 26, 10); g.stroke(); line(g, [[66, 46], [78, 56], [90, 46]]); g.stroke(); },   // hills
  ];
  const pics = (g) => { g.lineWidth = 6; g.lineJoin = g.lineCap = 'round'; PICS.forEach((f, k) => cell(g, (k % 4) * 128, (k >> 2) * 128, 128, 128, f)); };
  const C = [layer(pieces(0)), layer(pieces(13)), layer(tags), layer(pics)], D = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) for (let k = 0; k < 4; k++) D[i * 4 + k] = C[k][i * 4];
  const tex = new THREE.DataTexture(D, S, S, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;
  return tex;
}

// plain words: [text, row, first column, columns (of 512)], rows 64 high
const WORDS = [['HELLO INMAN PARK', 0, 0, 512], ['HELLO CABBAGETOWN', 1, 0, 512], ['97 ESTORIA', 2, 0, 250], ['CABBAGETOWN', 2, 256, 256], ['DOUGHNUTS', 3, 0, 250], ['BOCCALUPA', 3, 256, 250], ['12-2', 4, 0, 90], ['1055', 4, 96, 96], ['MOTOR WORKS', 4, 200, 300], ['GROCERY', 5, 0, 190], ['EDGE', 5, 200, 120], ['STOP', 5, 330, 110], ['CSX', 5, 450, 60],
  ['PAINT INSIDE ONLY', 6, 0, 300], ['KROG POCKET PARK', 6, 306, 206], ['EDGEWOOD AVENUE SCHOOL', 7, 0, 400]];
export const ASPECT = {};
function letters() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  for (const [t, row, x, w] of WORDS) {
    g.font = 'bold 50px Helvetica, Arial, sans-serif';
    const n = g.measureText(t).width, s = Math.min(1, (w - 6) / n);
    g.setTransform(s, 0, 0, 1, x + 3, row * 64 + 49); g.fillText(t, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
    ASPECT[t] = { x: (x + 1) / 512, w: (n * s + 4) / 512, y: 1 - (row * 64 + 60) / 512, h: 56 / 512, a: (n + 4) / 56 };
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.format = THREE.RedFormat; tex.anisotropy = 4;
  return tex;
}

// The tunnel's own frame: t metres along Krog Street from the north portal, s across (+ west). Shared with tunnel.js.
export const AX = { x: 3099, z: 2344, ux: 42 / Math.hypot(42, 116), uz: 116 / Math.hypot(42, 116), L: 122.4 };

export function paint(look) {
  const mat = look.litMaterial({ vertexColors: true, uniforms: { uArt: { value: artwork() }, uWords: { value: letters() } }, vertexPars: 'attribute vec4 aT; varying vec4 vT;', vertexMain: 'vT = aT;', fragmentPars: PARS, fragmentMain: MAIN });
  // vF.z: the height h; under 0 (-h) white balusters on a porch; over 9 (10 + h) chain link between pipes; else black iron bars
  const fence = look.litMaterial({
    transparent: true, depthWrite: false, vertexPars: 'attribute vec3 aF; varying vec3 vF;', vertexMain: 'vF = aF;', fragmentPars: 'varying vec3 vF;',
    fragmentMain: /* glsl */ `
float ax = max(fwidth(vF.x), 1e-4), ay = max(fwidth(vF.y), 1e-4), h = vF.z > 9.0 ? vF.z - 10.0 : abs(vF.z);
if (vF.z > 9.0) {
  float a = fwidth(vF.x) + fwidth(vF.y), p = 0.075;
  float q = min(abs(fract((vF.x + vF.y) / p) - 0.5), abs(fract((vF.x - vF.y) / p) - 0.5)) * p;
  float net = mix(clamp((0.0035 - q) / a * 2.0 + 0.5, 0.0, 1.0), 0.2, smoothstep(0.012, 0.03, a));
  float pipe = max(clamp((0.03 - abs(vF.y - h + 0.04)) / ay + 0.5, 0.0, 1.0), clamp((0.02 - abs(vF.y - 0.06)) / ay + 0.5, 0.0, 1.0));
  albedo = vec3(0.17, 0.18, 0.18); alpha = max(net, pipe);
} else {
  float w = vF.z < 0.0 ? 0.024 : 0.011, p = vF.z < 0.0 ? 0.15 : 0.13;
  float bar = mix(clamp((w - abs(fract(vF.x / p) - 0.5) * p) / ax + 0.5, 0.0, 1.0), w * 2.0 / p, smoothstep(0.03, 0.06, ax));
  float rail = (clamp((0.035 - abs(vF.y - h + 0.04)) / ay + 0.5, 0.0, 1.0) + clamp((0.025 - abs(vF.y - 0.12)) / ay + 0.5, 0.0, 1.0)) * min(1.0, 0.05 / ay);
  albedo = vF.z < 0.0 ? vec3(0.66) : vec3(0.012, 0.013, 0.015); alpha = min(1.0, max(bar, rail));
}
if (alpha < 0.02) discard;`,
  });
  return { mat, fence };
}

const n2 = (v) => v.toFixed(5);
const PARS = /* glsl */ `
varying vec4 vT;
uniform sampler2D uArt, uWords;
const vec3 PAL[16] = vec3[16](vec3(0.86, 0.03, 0.08), vec3(1.0, 0.24, 0.01), vec3(1.0, 0.62, 0.02), vec3(0.93, 0.85, 0.12), vec3(0.2, 0.62, 0.05), vec3(0.01, 0.4, 0.22), vec3(0.02, 0.55, 0.58), vec3(0.06, 0.4, 0.86),
  vec3(0.02, 0.09, 0.55), vec3(0.22, 0.05, 0.5), vec3(0.62, 0.06, 0.46), vec3(0.98, 0.2, 0.42), vec3(0.92, 0.9, 0.86), vec3(0.42, 0.75, 0.9), vec3(0.95, 0.55, 0.5), vec3(0.5, 0.82, 0.55));
vec3 pal(float h) { return PAL[int(min(h, 0.999) * 16.0)]; }
float pl(float x, float p, float w, float fx) { float d = abs(fract(x / p + 0.5) - 0.5) * p; return clamp((w * 0.5 - d) / fx + 0.5, 0.0, 1.0) * min(1.0, w / fx); }
float dn(float a, float b, float x) { return 1.0 - smoothstep(a, b, x); }
vec3 skyAt(vec3 r) { return r.y < 0.0 ? uHorizon * 0.32 : mix(mix(uHorizon, uSkyMid, smoothstep(0.0, 0.3, r.y)), uSkyTop, smoothstep(0.3, 0.9, r.y)); }
vec4 cellAt(vec2 c, vec2 f, vec2 g, vec2 dx, vec2 dy) { return textureGrad(uArt, vec2(c.x + clamp(f.x, 0.015, 0.985), c.y + 1.0 - clamp(f.y, 0.015, 0.985)) / g, dx / g, dy / g); }
vec2 turn(vec2 f, float a, vec2 size) { vec2 q = (f - 0.5) * size; float c = cos(a), s = sin(a); return vec2(q.x * c - q.y * s, q.x * s + q.y * c) / size + 0.5; }

// one row of big letters, each cell its own word, colours, hatching, block shadow and halo
vec3 pieces(vec3 c, vec2 u, vec2 dx, vec2 dy, vec2 size, float s, float amount, float cover) {
  float row = floor(u.y / size.y), x = u.x / size.x + hash2(vec2(row + 7.0, s)), i = floor(x);
  vec2 k = vec2(i + s * 13.0, row + s * 5.0); float h = hash2(k), h2 = hash2b(k), h3 = hash2(k + vec2(41.0, 11.0)), h4 = hash2b(k + vec2(3.0, 57.0));
  if (h > amount) return c;
  dx /= size; dy /= size;
  vec2 f = turn(vec2(fract(x), fract(u.y / size.y)), (h4 - 0.5) * 0.28, size), id = vec2(mod(floor(h2 * 8.0), 2.0), floor(h2 * 4.0)), g = vec2(2.0, 4.0);
  float w = clamp(128.0 * max(length(dx), length(dy)), 0.1, 0.5);
  vec4 a = cellAt(id, f, g, dx, dy), b = cellAt(id, f + vec2(0.018, 0.04), g, dx, dy), e = cellAt(id, f + vec2(0.012, -0.022), g, dx, dy), o = cellAt(id, f, g, max(abs(dx), vec2(0.07, 0.0)), max(abs(dy), vec2(0.0, 0.1)));
  vec3 c1 = pal(h3), c2 = pal(fract(h3 + 0.12 + 0.3 * h4)), ink = h4 < 0.6 ? vec3(0.012) : h4 < 0.8 ? PAL[8] : vec3(0.85), halo = h4 < 0.6 ? pal(fract(h2 * 7.0)) : vec3(0.02);
  vec3 fill = mix(c1, c2, smoothstep(0.2, 0.8, f.y + 0.12 * sin(f.x * 25.0)));
  vec2 q = f * size;
  fill = mix(fill, mix(c2, vec3(0.95), 0.5), (h < 0.3 ? dn(0.035, 0.05, length(fract(q / 0.16) - 0.5) * 0.16) : h < 0.5 ? step(0.72, fract((q.x + q.y) / 0.22)) : step(0.62, vnoise(q * 5.0 + 20.0 * h))) * 0.55 * step(f.y, 0.62));
  float puff = smoothstep(0.1, 0.22, o.g + 0.12 * (vnoise(q * 3.0 + h * 90.0) - 0.5));
  c = mix(c, halo * (0.8 + 0.3 * vnoise(q * 1.3)), puff * 0.85 * cover * step(h3, 0.75));
  c = mix(c, ink == vec3(0.85) ? PAL[0] * 0.5 : mix(ink, pal(fract(h2 * 3.0)), 0.5 * step(0.4, h2)), smoothstep(0.5 - w, 0.5 + w, b.g) * cover);
  c = mix(c, ink, smoothstep(0.5 - w, 0.5 + w, a.g) * cover);
  float body = smoothstep(0.5 - w, 0.5 + w, a.r);
  c = mix(c, fill, body * cover);
  return mix(c, vec3(0.95), body * (1.0 - smoothstep(0.4, 0.6, e.r)) * 0.8 * cover * dn(0.02, 0.06, length(dx)));
}
vec3 tags(vec3 c, vec2 u, vec2 dx, vec2 dy, vec2 size, float s, float amount) {
  float row = floor(u.y / size.y), x = u.x / size.x + hash2(vec2(row + 3.0, s + 90.0)), i = floor(x);
  vec2 k = vec2(i + s * 29.0, row * 3.0 + s * 7.0 + 100.0); float h = hash2(k), h2 = hash2b(k), h3 = hash2(k + 71.0);
  if (h > amount) return c;
  dx /= size; dy /= size;
  float w = clamp(64.0 * max(length(dx), length(dy)), 0.12, 0.5);
  float m = smoothstep(0.5 - w, 0.5 + w, cellAt(vec2(mod(floor(h2 * 32.0), 4.0), floor(h2 * 8.0)), turn(vec2(fract(x), fract(u.y / size.y)), (h3 - 0.5) * 0.5, size), vec2(4.0, 8.0), dx, dy).b);
  return mix(c, h3 < 0.45 ? vec3(0.015) : h3 < 0.65 ? vec3(0.9) : pal(h3 * 2.7 - 1.7), m * 0.92);
}
vec3 pics(vec3 c, vec2 u, vec2 dx, vec2 dy, float size, float s, float amount) {
  float row = floor(u.y / size), x = u.x / size + hash2(vec2(row + 23.0, s + 40.0)), i = floor(x);
  vec2 k = vec2(i * 5.0 + s * 3.0, row + s * 11.0 + 60.0); float h = hash2(k), h2 = hash2b(k), h3 = hash2(k + 19.0);
  if (h > amount) return c;
  dx /= size; dy /= size;
  vec2 f = turn(vec2(fract(x), fract(u.y / size)), (h3 - 0.5) * 0.4, vec2(1.0)); float w = clamp(64.0 * max(length(dx), length(dy)), 0.12, 0.5);
  vec2 id = vec2(mod(floor(h2 * 16.0), 4.0), floor(h2 * 4.0));
  vec3 c1 = pal(h3), c2 = h3 > 0.5 ? vec3(0.015) : vec3(0.92);
  c = mix(c, c1, dn(0.36, 0.385, length(f - 0.5) + 0.05 * vnoise(f * 9.0 + h * 50.0)) * step(0.25, h2));
  return mix(c, c2, smoothstep(0.5 - w, 0.5 + w, cellAt(id, f, vec2(4.0), dx, dy).a));
}
// years of paint: rolled patches, old big letters, tags, fresh letters, pictures, tags, drips. big: 1 a wall, 0.45 a column
vec3 graffiti(vec3 wall, vec2 u, float s, float big) {
  vec2 dx = dFdx(u), dy = dFdy(u); float fa = max(length(dx), length(dy)), near = dn(0.1, 0.3, fa);
  vec3 c = wall;
  for (int i = 0; i < 2; i++) {   // rolled patches
    vec2 size = vec2(3.1 - float(i), 1.25 + 0.5 * float(i)) * big, q = u / size + vec2(hash2(vec2(floor(u.y / size.y), s + float(i))) * 5.0, 0.0), k = floor(q); float h = hash2(k + s * 17.0 + float(i) * 50.0), h2 = hash2b(k + s * 3.0);
    vec2 e = min(fract(q), 1.0 - fract(q)) * size + 0.05 * (vnoise(u * 12.0) - 0.5);
    vec3 r = h2 < 0.2 ? vec3(0.03) : h2 < 0.45 ? vec3(0.72, 0.7, 0.66) : h2 < 0.6 ? vec3(0.3, 0.3, 0.29) : pal(fract(h2 * 9.0)) * 0.75 + 0.06;
    c = mix(c, r, step(h, 0.72) * smoothstep(0.02, 0.05 + fa, min(e.x, e.y)) * (0.82 + 0.15 * vnoise(u * vec2(3.0, 22.0))));
  }
  c = pieces(c, u + vec2(1.7, -0.1), dx, dy, vec2(4.4, 2.2) * big, s + 1.0, 0.95, 0.75);
  c = tags(c, u, dx, dy, vec2(1.5, 0.75) * mix(big, 1.0, 0.4), s + 2.0, 0.55 * near);
  c = pieces(c, u - vec2(0.0, 0.25), dx, dy, vec2(3.7, 1.85) * big, s + 3.0, 0.72, 1.0);
  c = pics(c, u - vec2(0.0, 0.5 * big), dx, dy, 1.5 * mix(big, 1.0, 0.3), s + 4.0, 0.22);
  c = tags(c, u + vec2(0.4, 0.3), dx, dy, vec2(1.15, 0.57) * mix(big, 1.0, 0.5), s + 5.0, 0.6 * near);
  float i = floor(u.x / 0.07), h = hash2(vec2(i, s + 8.0)), top = 0.6 + 2.6 * hash2b(vec2(i, s + 1.0)), len = 0.25 + 0.9 * hash2(vec2(i, s + 33.0));
  c = mix(c, pal(fract(h * 31.0)) * 0.8, step(h, 0.16) * dn(0.004, 0.011 + fa, abs(fract(u.x / 0.07) - 0.5) * 0.07) * step(u.y, top) * step(top - len, u.y) * near);
  return c * (0.82 + 0.26 * vnoise(u * vec2(1.3, 0.5) + s)) * (0.9 + 0.14 * vnoise(u * 9.0));
}
float petals(vec2 q, float n, float r) { return length(q) - r * (0.55 + 0.45 * abs(cos(atan(q.y, q.x) * n * 0.5))); }
// The long wall on Wylie Street: one large picture after the other, each on its own ground, bare stained concrete over them. p: the wall's height
vec3 mural(vec3 wall, vec2 u, float top) {
  vec2 dx = dFdx(u), dy = dFdy(u); float fa = max(length(dx), length(dy));
  float b = u.x / 8.5, i = floor(b), j0 = i + 0.3 * (hash2(vec2(i, 5.0)) - 0.5), j1 = i + 1.0 + 0.3 * (hash2(vec2(i + 1.0, 5.0)) - 0.5);
  if (b < j0) { i -= 1.0; j1 = j0; j0 = i + 0.3 * (hash2(vec2(i, 5.0)) - 0.5); } else if (b > j1) { i += 1.0; j0 = j1; j1 = i + 1.0 + 0.3 * (hash2(vec2(i + 1.0, 5.0)) - 0.5); }
  float h = hash2(vec2(i, 77.0)), h2 = hash2b(vec2(i, 13.0)), h3 = hash2(vec2(i, 140.0)), W = (j1 - j0) * 8.5, H = min(top - 0.4, 4.4 + 1.6 * h3), edge = min(min((b - j0), (j1 - b)) * 8.5, H - u.y);
  vec2 q = vec2((b - j0) * 8.5, u.y), m = q - vec2(W, H) * 0.5;
  vec3 g = pal(h2), c1 = pal(fract(h2 + 0.27)), c2 = pal(fract(h2 + 0.55)), c3 = pal(fract(h2 + 0.79)), c = g * 0.85;
  int kind = int(h * 8.0); float a = max(fa, 0.015);
  if (kind == 0) {                  // big flowers over dark leaves
    c = mix(vec3(0.015, 0.05, 0.09), vec3(0.02, 0.16, 0.14), step(0.5, vnoise(q * vec2(1.4, 0.9) + i * 7.0)));
    for (int n = 0; n < 5; n++) { vec2 o = vec2(W * (0.12 + 0.19 * float(n)), H * (0.25 + 0.55 * hash2(vec2(i, float(n) + 20.0)))); float r = 0.75 + 0.5 * hash2(vec2(i, float(n) + 40.0)), d = petals(q - o, 7.0 + float(n), r);
      c = mix(c, vec3(0.012), dn(0.07, 0.07 + a, d)); c = mix(c, mix(n % 2 == 0 ? c1 : c2, vec3(0.95, 0.9, 0.8), smoothstep(0.1, r, length(q - o)) * 0.7), dn(0.0, a, d)); c = mix(c, c3, dn(r * 0.28, r * 0.28 + a, length(q - o))); }
  } else if (kind == 1) {           // a sun with rays over hills
    vec2 o = q - vec2(W * (0.3 + 0.4 * h3), H * 0.52); float r = length(o), t = atan(o.y, o.x) / 6.2832 * 18.0;
    c = mix(mix(c1, c2, step(0.5, fract(t))), vec3(0.95, 0.75, 0.2), dn(1.15, 1.15 + a, r)); c = mix(c, vec3(0.95), dn(0.06, 0.06 + a, abs(r - 1.3)));
    for (int n = 0; n < 3; n++) { float y = H * (0.42 - 0.12 * float(n)) + 0.4 * sin(q.x * (0.7 + 0.2 * float(n)) + h * 40.0 + float(n) * 2.0); c = mix(c, n == 0 ? PAL[9] : n == 1 ? PAL[6] : PAL[5], dn(y, y + a, q.y)); }
  } else if (kind == 2) {           // coloured triangles
    vec2 s = q / 1.3, k = floor(s), f = fract(s); float tri = step(f.x + f.y, 1.0); if (hash2(k + i) > 0.5) tri = step(f.x, f.y);
    c = pal(hash2(k * 2.0 + tri + i * 5.0)); c = mix(c, vec3(0.95), max(pl(q.x, 1.3, 0.06, a), pl(q.y, 1.3, 0.06, a)));
  } else if (kind == 3) {           // scales of a wave
    vec2 s = q / vec2(1.2, 0.6); float row = floor(s.y); vec2 f = vec2(fract(s.x + 0.5 * mod(row, 2.0)) - 0.5, fract(s.y)); float r = length(vec2(f.x * 1.2, f.y * 0.6));
    c = mix(PAL[8], PAL[13], fract(r * 3.4) * 0.8); c = mix(c, vec3(0.93), step(0.5, fract(r * 5.0)) * 0.5); c = mix(c, PAL[1], dn(0.9, 0.9 + a, length(m + vec2(1.0, -0.4)))); c = mix(c, vec3(0.95), dn(0.05, 0.05 + a, abs(length(m + vec2(1.0, -0.4)) - 1.0)));
  } else if (kind == 4) {           // one row of very big letters
    c = mix(g * 0.7, c1 * 0.6, smoothstep(0.0, H, q.y + 0.6 * vnoise(q))); c = pieces(c, q + vec2(0.0, 0.4) + vec2(i * 40.0, 0.0), dx, dy, vec2(W, H * 0.9), 20.0, 2.0, 1.0);
  } else if (kind == 5) {           // line pictures, one large, on two grounds
    c = mix(g * 0.8, c1 * 0.8, step(0.0, m.x * 0.5 + m.y + 0.5 * sin(q.x * 2.0))); float z = min(W, H) * 0.95; vec2 f = m / z + 0.5; vec2 id = vec2(mod(floor(h3 * 16.0), 4.0), floor(h3 * 4.0));
    if (f.x > 0.0 && f.x < 1.0) { float l = cellAt(id, f, vec2(4.0), dx / z, dy / z).a; c = mix(c, vec3(0.94), dn(0.43, 0.43 + a / z, length(f - 0.5))); c = mix(c, h2 < 0.5 ? vec3(0.015) : PAL[8], smoothstep(0.4, 0.6, l)); }
  } else if (kind == 6) {           // stripes and discs
    c = mix(c1, vec3(0.93, 0.88, 0.74), step(0.5, fract((q.x + q.y * 0.5) / 1.1))); for (int n = 0; n < 3; n++) { float r = length(q - vec2(W * (0.2 + 0.3 * float(n)), H * (0.4 + 0.2 * mod(float(n), 2.0)))); c = mix(c, mod(floor(r * 4.5), 2.0) < 1.0 ? c2 : vec3(0.02), dn(1.25, 1.25 + a, r)); }
  } else {                          // pale ground with stalks and buds
    c = vec3(0.78, 0.82, 0.7); for (int n = 0; n < 6; n++) { float x0 = W * (0.1 + 0.16 * float(n)), y1 = H * (0.5 + 0.35 * hash2(vec2(float(n), i))), x = q.x - x0 - 0.25 * sin(q.y * 1.1 + float(n)); c = mix(c, PAL[5], dn(0.04, 0.04 + a, abs(x)) * step(q.y, y1)); vec2 l = vec2(abs(x) - 0.28, fract(q.y / 0.7) - 0.4 - abs(x)); c = mix(c, PAL[5], dn(0.1, 0.1 + a, length(l * vec2(0.4, 0.7))) * step(q.y, y1 - 0.3)); c = mix(c, n % 2 == 0 ? c1 : c2, dn(0.0, a, petals(q - vec2(x0 + 0.25 * sin(y1 * 1.1 + float(n)), y1), 5.0, 0.55))); }
  }
  c = tags(c, u, dx, dy, vec2(1.5, 0.75), 60.0, 0.09 * dn(1.6, 2.0, u.y));
  c *= 0.86 + 0.2 * vnoise(u * 2.0);
  return mix(wall, c, step(h3, 0.93) * smoothstep(0.0, 0.03 + fa, edge + 0.04 * (vnoise(u * 9.0) - 0.5)));
}
vec3 oldConcrete(vec3 c, vec2 u, float fa) {   // boards 0.15 m high, lifts, rain streaks
  float st = vnoise(vec2(u.x * 1.7, u.y * 0.12)) * 0.6 + 0.4 * vnoise(vec2(u.x * 5.0, u.y * 0.3));
  return c * (0.72 + 0.4 * fbm3(u * 0.8)) * (0.72 + 0.42 * smoothstep(0.25, 0.7, st)) * (1.0 - 0.16 * pl(u.y, 0.15, 0.012, fa)) * (1.0 - 0.3 * pl(u.y, 1.5, 0.03, fa));
}
`;
const MAIN = /* glsl */ `
  int k = int(vT.z + 0.5); vec2 u = vT.xy; float p = vT.w;
  vec2 f = max(fwidth(u), vec2(1e-4)); float fa = max(f.x, f.y);
  vec3 eye = normalize(vWorld - uCamPos), refl = reflect(eye, n);
  float fre = pow(1.0 - clamp(abs(dot(eye, n)), 0.0, 1.0), 4.0), clear = 1.0 - fogAmount(vWorld);
  if (k == 1) {                       // the paint of the tunnel; p: its own number, + 32 on columns (small), + 64 bare concrete with tags
    albedo = oldConcrete(vColor, u, fa);
    if (p < 63.5) albedo = graffiti(albedo, u, mod(p, 32.0), p < 31.5 ? 1.0 : 0.42);
    else { vec2 dx = dFdx(u), dy = dFdy(u); albedo = tags(tags(pics(albedo, u, dx, dy, 1.1, p, 0.12), u, dx, dy, vec2(1.9, 0.95), p, 0.4), u + 0.3, dx, dy, vec2(1.2, 0.6), p + 1.0, 0.4); }
  }
  else if (k == 2) albedo = mural(oldConcrete(vColor, u, fa), u, p);
  else if (k == 3) {                  // shop and loft glass: bars every p metres
    float j = max(pl(u.x, p, 0.07, f.x), pl(u.y, 1.3, 0.06, f.y)), h = hash2(floor(u / vec2(p * 2.0, 2.6)));
    albedo = mix(vec3(0.05, 0.06, 0.07) * (0.6 + 0.8 * h), vColor, j);
    emissive = (skyAt(refl) * (0.1 + 0.6 * fre) * clear + vec3(1.0, 0.7, 0.36) * uNight * step(0.35, h) * (0.35 + 0.4 * vnoise(u * 1.3))) * (1.0 - j);
  } else if (k == 4) albedo = oldConcrete(vColor, u, fa);
  else if (k == 5) {                  // boards, p of them high
    float s = fract(u.y / p); albedo *= mix(0.95, (0.9 + 0.14 * smoothstep(0.0, 0.5, s)) * (1.0 - 0.4 * dn(0.06, 0.13, s)), dn(0.12, 0.36, f.y / p)) * (0.95 + 0.07 * vnoise(u * vec2(0.5, 4.0)));
  } else if (k == 6) {                // brick, stained; p > 0: painted over
    vec2 q = u / vec2(0.21, 0.075); q.x += 0.5 * mod(floor(q.y), 2.0); float a = dn(0.015, 0.05, fa);
    albedo *= mix(0.92, (0.78 + 0.32 * mix(hash2(floor(q)), 0.5, p)) * (1.0 - 0.3 * max(step(fract(q.x), 0.06), step(fract(q.y), 0.14))), a) * (0.88 + 0.18 * vnoise(u * 0.6));
  } else if (k == 7) {                // shingles
    vec2 q = u / vec2(0.3, 0.14); q.x += 0.5 * mod(floor(q.y), 2.0); albedo *= mix(0.95, 0.8 + 0.34 * hash2(floor(q)), dn(0.04, 0.14, fa)) * (0.86 + 0.22 * fbm3(u * 0.4));
  } else if (k == 8) albedo *= (0.85 + 0.2 * fbm3(u * 0.3)) * (1.0 - 0.07 * max(pl(u.x, 3.0, 0.06, f.x), pl(u.y, 3.0, 0.06, f.y)));
  else if (k == 9) {                  // standing seams
    float r = pl(u.x, 0.45, 0.05, f.x); albedo *= (0.9 + 0.14 * vnoise(u * vec2(0.7, 0.2))) * (1.0 - 0.28 * r); emissive = skyAt(refl) * vColor * 0.12 * clear;
  } else if (k == 10 || k == 11) {    // corrugated steel: containers, and the painted row of them along the trail
    float s = fract(u.x / 0.28), a = dn(0.08, 0.2, f.x), r = mix(0.9, 0.7 + 0.4 * smoothstep(0.1, 0.3, s) * dn(0.6, 0.8, s), a);
    if (k == 11) albedo = graffiti(vColor, u, p, 1.15);
    else albedo *= 0.8 + 0.3 * vnoise(u * vec2(0.4, 1.3) + p);
    albedo *= r; albedo = mix(albedo, vec3(0.16, 0.06, 0.03), 0.6 * smoothstep(0.72, 0.85, fbm3(u * 1.7 + p * 9.0)));
  } else if (k == 12) {               // words: p 0 white, 1 black, 2 red, 3 yellow; over 9: pale light at night
    float w = smoothstep(0.35, 0.65, texture2D(uWords, u).r), m = mod(p, 10.0); vec3 c = m < 0.5 ? vec3(0.85) : m < 1.5 ? vec3(0.015) : m < 2.5 ? vec3(0.6, 0.02, 0.02) : vec3(0.9, 0.55, 0.05);
    albedo = mix(vColor, c, w); emissive = c * w * uNight * 0.7 * step(9.5, p);
  } else if (k == 13) {               // concrete walks, joints every p metres
    albedo *= (0.84 + 0.22 * fbm3(u * 0.45)) * (1.0 + 0.1 * (vnoise(u * 17.0) - 0.5) * dn(0.03, 0.12, fa)) * (1.0 - 0.3 * (p > 0.0 ? max(pl(u.x * ${n2(AX.ux)} + u.y * ${n2(AX.uz)}, p, 0.03, fa), 0.0) : 0.0));
  } else if (k == 14) {               // rubble and stone walls
    vec2 q = u / vec2(0.46, 0.26); float row = floor(q.y + 0.3 * vnoise(vec2(u.x * 1.5, 3.0))); q.x += 0.43 * row; q.x += 0.3 * hash2(vec2(floor(q.x), row)); vec2 g = fract(vec2(q.x, q.y + 0.3 * vnoise(vec2(u.x * 1.5, 3.0))));
    float a = dn(0.05, 0.2, fa), j = max(step(g.x, 0.08), step(g.y, 0.13)); albedo *= mix(0.85, (0.6 + 0.65 * hash2(vec2(floor(q.x), row + 9.0))) * (1.0 - 0.5 * j), a) * (0.85 + 0.25 * vnoise(u * 3.0));
  } else if (k == 15) albedo *= (0.6 + 0.75 * fbm3(u * 2.2)) * (0.8 + 0.4 * vnoise(u * 19.0));
  else if (k == 16) {                 // leaves
    float a = vnoise((vWorld.xz + vWorld.y * vec2(0.7, 1.3)) * 5.0), b = vnoise((vWorld.zx - vWorld.y * vec2(1.1, 0.6)) * 13.0);
    albedo *= 0.55 + 0.5 * a + 0.4 * b * dn(0.03, 0.15, fa); shadeK = 0.8;
  } else if (k == 17) {               // a window: u from 0 to 1 both ways, p its own number; white frame, two sashes
    vec2 e = min(u, 1.0 - u); float fr = max(dn(0.09, 0.09 + f.x, e.x), max(dn(0.06, 0.06 + f.y, e.y), dn(0.025, 0.025 + f.y, abs(u.y - 0.5)))), h = hash2(vec2(p, 7.0));
    fr = max(fr, 0.8 * dn(0.02, 0.02 + f.x, abs(u.x - 0.5)) * step(0.4, fract(p * 0.37)));
    albedo = mix(mix(vec3(0.035, 0.045, 0.055), vec3(0.5, 0.48, 0.42), 0.6 * step(0.6, h) * step(1.0 - 0.6 * h, u.y)), vColor, fr);
    emissive = (skyAt(refl) * (0.08 + 0.6 * fre) * clear + vec3(1.0, 0.66, 0.32) * uNight * step(hash2(vec2(p, 31.0)), 0.5) * (0.45 + 0.3 * u.y)) * (1.0 - fr);
  } else if (k == 18) {               // the old road in the tunnel: patched, cracked, worn pale in the wheel tracks
    float s = dot(vWorld.xz - vec2(${n2(AX.x)}, ${n2(AX.z)}), vec2(-${n2(AX.uz)}, ${n2(AX.ux)})), w = abs(abs(abs(s) - 2.6) - 0.8);
    float crack = dn(0.012, 0.02 + fa, abs(vnoise(u * 0.9) - 0.5) * 0.25) * step(0.45, vnoise(u * 0.21 + 9.0));
    albedo *= (0.72 + 0.42 * fbm3(u * 0.5)) * (0.9 + 0.2 * vnoise(u * 23.0) * dn(0.02, 0.1, fa)) * (1.0 + 0.16 * dn(0.1, 0.5, w)) * (1.0 - 0.5 * crack * dn(0.03, 0.1, fa));
    albedo = mix(albedo, vec3(0.05, 0.045, 0.04), 0.6 * smoothstep(0.58, 0.72, fbm3(u * 0.35 + 30.0)));
    albedo = mix(albedo, vec3(0.16, 0.1, 0.05), 0.5 * dn(4.95, 4.4, abs(s)) * vnoise(u * 2.0));
  } else if (k == 19) {                 // ballast; p > 0: with sleepers, u along the track
    albedo *= (0.62 + 0.6 * vnoise(u * 9.0)) * (0.8 + 0.3 * vnoise(u * 0.7));
    if (p > 0.5) albedo = mix(albedo, vec3(0.09, 0.07, 0.055), mix(0.4, step(fract(u.x / 0.6), 0.4), dn(0.15, 0.4, f.x)));
  }
  else if (k == 20) emissive = vColor * (p + (1.0 - p) * uNight);
  else if (k == 21) {                 // hexagon blocks 0.3 m across
    vec2 q = u / 0.3, r = vec2(1.0, 1.732), a = mod(q, r) - r * 0.5, b = mod(q - r * 0.5, r) - r * 0.5, g = dot(a, a) < dot(b, b) ? a : b; float e = 0.5 - max(abs(g.x), dot(abs(g), vec2(0.5, 0.866)));
    albedo *= mix(0.95, (0.84 + 0.24 * hash2(floor((q - g) * 2.0))) * (1.0 - 0.4 * dn(0.03, 0.06, e)), dn(0.04, 0.14, fa)) * (0.9 + 0.15 * vnoise(u));
  } else if (k == 22) {               // painted steel box and piers, rust runs
    float r = vnoise(vec2(u.x * 2.2, u.y * 0.15)); albedo *= (0.86 + 0.2 * fbm3(u * 0.4)) * (1.0 - 0.25 * smoothstep(0.6, 0.85, r)) * (1.0 - 0.12 * pl(u.x, 3.2, 0.03, f.x));
  }
  else if (k == 23) {                 // the painted crossing: stones of two colours; u: metres from its south-east end, its middle towards (-16.3, -9.9)
    float v = dot(u, vec2(0.519, -0.855)), e = abs(v); vec2 q = vec2(dot(u, vec2(-0.855, -0.519)), v) / 0.62, c = floor(q); float d1 = 9.0, d2 = 9.0, h = 0.0;
    for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) { vec2 o = c + vec2(i, j), w = o + 0.15 + 0.7 * vec2(hash2(o), hash2b(o)); float d = length(q - w); if (d < d1) { d2 = d1; d1 = d; h = hash2(o + 9.0); } else d2 = min(d2, d); }
    vec3 s = h < 0.45 ? vec3(0.2, 0.5, 0.82) : h < 0.6 ? vec3(0.42, 0.7, 0.9) : vec3(0.72, 0.66, 0.14);
    albedo = mix(vec3(0.045, 0.04, 0.12), s, mix(0.75, smoothstep(0.1, 0.1 + fa * 2.0 + 0.04, d2 - d1), dn(0.15, 0.5, fa)));
    albedo = mix(albedo, vec3(0.8), smoothstep(1.5, 1.5 + fa, e)) * (0.88 + 0.16 * vnoise(u * 5.0));
  }
  // Under the tracks: daylight dies a few metres in; yellow lamps on both rows of piers, day and night.
  vec2 tp = vWorld.xz - vec2(${n2(AX.x)}, ${n2(AX.z)}); float tt = dot(tp, vec2(${n2(AX.ux)}, ${n2(AX.uz)})), ts = dot(tp, vec2(-${n2(AX.uz)}, ${n2(AX.ux)}));
  if (tt > 0.6 && tt < ${n2(AX.L - 0.9)} && ts > -9.3 && ts < 7.9 && vWorld.y < 28.75) {
    float inn = min(tt, ${n2(AX.L)} - tt), day = exp(-inn / 8.0), l = 0.0;
    for (int i = 0; i < 2; i++) { float ls = i == 0 ? 4.55 : -4.35; vec3 d = vec3((fract((tt - 4.6) / 9.2) - 0.5) * 9.2 + 0.0, ts - ls, vWorld.y - 27.3); d.x = abs(d.x); float r = dot(d, d);
      vec3 w = vec3(dot(n.xz, vec2(${n2(AX.ux)}, ${n2(AX.uz)})) * -sign(fract((tt - 4.6) / 9.2) - 0.5), dot(n.xz, vec2(-${n2(AX.uz)}, ${n2(AX.ux)})), n.y); l += (0.45 + 0.55 * max(0.0, -dot(w, vec3(d.x, d.y, d.z)) / sqrt(r + 0.01))) / (1.0 + 0.16 * r); }
    emissive += albedo * vec3(1.0, 0.83, 0.36) * l * mix(0.75, 0.62, uNight) * (1.0 - 0.75 * day * (1.0 - uNight));
    emissive += albedo * uHorizon * 0.5 * day * (1.0 - uNight);
    shadeK *= mix(0.1, 0.75, day);
  }
`;
