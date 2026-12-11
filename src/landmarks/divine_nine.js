// Divine Nine Plaza (NPHC plots and amphitheatre, opened 28 Oct 2023), research/divine_nine.md. It sits in the notch
// north of the Student Center deck, between Pavilion East, Smithgall and the Experiential Path. No OSM feature.
// Grey gravel ring round a lawn oval, nine C-shaped wood benches on split-face granite walls, a plain-text sign at
// each plot, a two-tier seat-step amphitheatre facing a pale concrete stage. One mesh, one material, one text atlas.
import { kit, circle } from './student_center.js';

export const meta = {
  key: 'divine_nine',
  name: 'Divine Nine Plaza',
  osmIds: [],
  anchor: [-255, -2],
  facts: [
    'Opened 28 October 2023, at Homecoming',
    'Nine plots, one for each National Pan-Hellenic Council organisation',
    'Amphitheatre and stage open to everyone',
  ],
};

const K = { GRAVEL: 0, LAWN: 1, MULCH: 2, CONC: 3, GRANITE: 4, WOOD: 5, STEEL: 6, SIGN: 7, LAMP: 8, SHRUB: 9 };

// Clockwise from the south-east. Order on site is not documented (ZPB and PBS side by side on the south with the deck
// behind, Omega on the north by the path, Kappa in the north-east are from the photos; the rest are placed).
const ORGS = [
  ['ALPHA PHI ALPHA', 'FRATERNITY, INC.', 'December 4, 1906'],
  ['ZETA PHI BETA', 'SORORITY, INC.', 'January 16, 1920', 'GAMMA RHO CHAPTER', 'February 26, 2000'],
  ['PHI BETA SIGMA', 'FRATERNITY, INC.', 'January 9, 1914', 'NU BETA CHAPTER', 'May 11, 1981'],
  ['SIGMA GAMMA RHO', 'SORORITY, INC.', 'November 12, 1922'],
  ['DELTA SIGMA THETA', 'SORORITY, INC.', 'January 13, 1913'],
  ['IOTA PHI THETA', 'FRATERNITY, INC.', 'September 19, 1963'],
  ['ALPHA KAPPA ALPHA', 'SORORITY, INC.', 'January 15, 1908', 'NU BETA CHAPTER', 'April 14, 1979'],
  ['OMEGA PSI PHI', 'FRATERNITY, INC.', 'November 17, 1911', 'DELTA KAPPA CHAPTER', 'November 20, 1976'],
  ['KAPPA ALPHA PSI', 'FRATERNITY, INC.', 'January 5, 1911', 'LAMBDA DELTA CHAPTER', 'February 6, 1982'],
];
const PW = 0.5, PH = 1.15, PY = 0.38;   // sign panel width, height, bottom above gravel

const FRAG = /* glsl */ `
varying vec4 vA;
uniform sampler2D uText;
uniform vec4 uLamps;
uniform vec3 uPanel, uInk;
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float lines(float x, float p, float hw, float aa) { return thin(abs(fract(x / p + 0.5) - 0.5) * p, hw, aa); }
`;

const FRAG_MAIN = /* glsl */ `
int kind = int(vA.x + 0.5);
vec2 wp = vWorld.xz;
float y = vWorld.y, u = vA.y;
float ay = max(fwidth(y), 1e-4), au = max(fwidth(u), 1e-4);
float tx = texture(uText, vec2(u, clamp((y - vA.z) / ${PH.toFixed(3)}, 0.0, 1.0))).r;   // uniform control flow
float pool = exp(-dot(wp - uLamps.xy, wp - uLamps.xy) / 30.0) + exp(-dot(wp - uLamps.zw, wp - uLamps.zw) / 30.0);
if (kind == 0) {                                   // crushed granite gravel: speckled grey
  float h = hash2(floor(wp * 18.0));
  albedo = vColor * (0.84 + 0.22 * vnoise(wp * 2.5)) * (0.86 + 0.28 * h);
} else if (kind == 1) {                            // lawn oval: mottled, faint mow bands
  albedo = vColor * (0.82 + 0.3 * vnoise(wp * 1.3)) * (0.95 + 0.06 * step(0.5, fract(wp.x / 1.6)));
} else if (kind == 2) {                            // pine straw and mulch
  albedo = vColor * (0.7 + 0.55 * vnoise(wp * 4.0));
} else if (kind == 3) {                            // broom-finished concrete, 1.5 m saw cuts
  albedo = vColor * (0.93 + 0.1 * vnoise(wp * 0.7));
  float ax = max(fwidth(wp.x), 1e-4);
  albedo *= 1.0 - 0.12 * max(lines(wp.x, 1.5, 0.01, ax), lines(wp.y, 1.5, 0.01, ax)) * step(0.5, n.y);
  albedo *= mix(0.9, 1.0, step(0.5, n.y));
} else if (kind == 4) {                            // split-face granite in 0.2 m courses, smooth cap
  float c = floor((y - vA.z) / 0.2);
  float blk = hash2(vec2(c, floor(u / 0.45 + 0.5 * c)));
  albedo = vColor * (0.86 + 0.12 * blk) * (0.85 + 0.3 * vnoise(vec2(u * 6.0, y * 9.0)));
  albedo *= 1.0 - 0.3 * lines(y - vA.z, 0.2, 0.008, ay) * step(abs(n.y), 0.5);
  albedo = mix(albedo, vColor * 1.06, step(0.5, n.y));
} else if (kind == 5) {                            // honey hardwood: short radial blocks with dark gaps
  albedo = vColor * (0.85 + 0.25 * vnoise(vec2(u * 9.0, y * 40.0)));
  albedo *= 1.0 - 0.55 * lines(u, 0.16, 0.012, au);
} else if (kind == 6) {                            // dark powder-coated steel / bronze
  albedo = vColor;
} else if (kind == 7) {                            // sign face: plain lettering on white
  albedo = mix(uPanel, uInk, tx);
  emissive += vec3(1.0, 0.92, 0.8) * 0.22 * uNight * (1.0 - 0.85 * tx);
} else if (kind == 8) {                            // lantern glass
  albedo = vColor * 0.6;
  emissive += vec3(1.0, 0.74, 0.42) * 1.1 * uNight;
} else {                                           // shrubs and grasses
  albedo = vColor * (0.7 + 0.5 * vnoise(wp * 2.2 + y * 3.0));
}
if (kind <= 5) emissive += vec3(1.0, 0.72, 0.42) * 0.07 * uNight * pool * albedo / max(max(albedo.r, albedo.g), 0.05);
`;

// White-on-black lettering, one 256 px column per sign; v = 0 at the panel bottom (flipY).
function textAtlas(THREE) {
  const W = 256, Hh = 592, cv = document.createElement('canvas');
  cv.width = W * ORGS.length; cv.height = Hh;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, Hh);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const F = (w, px) => `${w} ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  const line = (x, y, s, w, px, maxW = 220) => {
    g.font = F(w, px);
    const k = Math.min(1, maxW / g.measureText(s).width);
    g.setTransform(k, 0, 0, 1, x, y); g.fillText(s, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
  };
  ORGS.forEach(([a, b, founded, chapter, chartered], i) => {
    const x = W * i + W / 2;
    line(x, 110, a, 800, 58, 240);
    line(x, 172, b, 700, 34);
    g.fillRect(x - 70, 222, 140, 3);
    line(x, 280, 'Founded', 400, 26);
    line(x, 316, founded, 400, 28);
    if (chapter) {
      line(x, 400, chapter, 800, 28);
      line(x, 452, 'Chartered', 400, 26);
      line(x, 488, chartered, 400, 28);
    }
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;
  t.format = THREE.RedFormat;   // the shader reads one channel: a quarter of the memory
  t.anisotropy = 4;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

export async function build(ctx) {
  const { THREE, look } = ctx;
  const H = ctx.heightAt, col = ctx.collide, ID = 'divine_nine:';
  const k = kit(ctx);
  const F = (r) => new Float32Array(r.flat());
  const deg = Math.PI / 180;

  const C = [-259.5, -3.0];            // plot ring centre
  const S = [-240.5, -0.9];            // stage / amphitheatre centre
  const P = (c, r, t) => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)];

  // Curved band (r0..r1, t0..t1 radians, x-z math angle) with per-point top, a bottom below grade and end caps.
  const band = (c, r0, r1, t0, t1, n, top, bot, kind, hex, coll, o = {}) => {
    k.S(kind, hex, o);
    for (let i = 0; i < n; i++) {
      const a = t0 + (t1 - t0) * i / n, b = t0 + (t1 - t0) * (i + 1) / n;
      const q = [P(c, r0, a), P(c, r1, a), P(c, r1, b), P(c, r0, b)];
      const yt = q.map((p, j) => top(p, j === 0 || j === 3 ? 0 : 1)), yb = q.map(bot);
      const s0 = r1 * a, s1 = r1 * b;
      k.face(q.map((p, j) => [p[0], yt[j], p[1]]), [0, 1, 0], [s0, s0, s1, s1]);
      const rm = [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)];
      for (const [m0, m1, sg] of [[0, 3, -1], [1, 2, 1]])
        k.face([[q[m0][0], yb[m0], q[m0][1]], [q[m1][0], yb[m1], q[m1][1]], [q[m1][0], yt[m1], q[m1][1]], [q[m0][0], yt[m0], q[m0][1]]], rm.map((v) => v * sg), [s0, s1, s1, s0]);
      for (const [e, t, m0, m1] of [[i === 0, a, 0, 1], [i === n - 1, b, 3, 2]]) {
        if (!e) continue;
        const nn = t === a ? [Math.sin(t), 0, -Math.cos(t)] : [-Math.sin(t), 0, Math.cos(t)];
        k.face([[q[m0][0], yb[m0], q[m0][1]], [q[m1][0], yb[m1], q[m1][1]], [q[m1][0], yt[m1], q[m1][1]], [q[m0][0], yt[m0], q[m0][1]]], nn, [0, r1 - r0, r1 - r0, 0]);
      }
      if (coll) col.addPolygon(F(q), { top: Math.max(...yt), bottom: Math.min(...yb) - 1, id: ID + coll.id, walkable: !!coll.walk });
    }
  };
  const below = (p) => H(p[0], p[1]) - 0.35;

  // ------------------------------------------------ ground: mulch planting band, gravel ring, lawn oval
  const RG = 8.4, RA = 8.2;            // gravel disc radius, alcove centre radius
  // plots 6 and 7 sit 2.5 deg further apart so entrance (a) between them is wide enough to walk through
  const plots = ORGS.map((_, i) => (55 + i * 31.25 + (i < 7 ? -2.5 : 2.5)) * deg);
  k.S(K.MULCH, '#7A5A3A');
  for (let a = 50; a < 310; a += 10) if (a !== 250 && a !== 260) k.drape([P(C, RG - 0.3, a * deg), P(C, 11.8, a * deg), P(C, 11.8, (a + 10) * deg), P(C, RG - 0.3, (a + 10) * deg)], 0.02);
  k.S(K.GRAVEL, '#A9A69F');
  k.drape(circle(C[0], C[1], RG, 40), 0.06);
  for (const t of plots) { const p = P(C, RA, t); k.drape(circle(p[0], p[1], 1.65, 14), 0.06); }
  // gravel apron joining the ring to the back of the amphitheatre
  k.drape([P(C, RG - 0.5, -50 * deg), P(S, 9.0, 245 * deg), P(S, 9.0, 110 * deg), P(C, RG - 0.5, 50 * deg)], 0.06);
  // entrance (a): gravel walk from the Experiential Path through the planting, between plots 6 and 7
  const walk = [P(C, 7.9, 252 * deg), P(C, 15.5, 254 * deg), P(C, 15.5, 262 * deg), P(C, 7.9, 264 * deg)];
  k.drape(walk, 0.065);
  k.S(K.LAWN, '#6F9B3F');
  k.drape(Array.from({ length: 32 }, (_, i) => [-257.6 + 5.5 * Math.cos(i / 32 * 2 * Math.PI), -3.6 + 4.0 * Math.sin(i / 32 * 2 * Math.PI)]), 0.08);

  // ------------------------------------------------ nine plots: granite seat wall, C-shaped wood bench, sign
  const signs = [];
  plots.forEach((t, i) => {
    const c = P(C, RA, t), g = H(c[0], c[1]) + 0.06, o = t + Math.PI;   // o: the alcove opens toward the lawn
    const a0 = o + 80 * deg, a1 = o + 280 * deg;
    band(c, 1.62, 1.92, a0, a1, 10, () => g + 0.56, below, K.GRANITE, i % 2 ? '#C4C0B9' : '#BAB6AF', { id: 'wall' }, { p1: g - 0.4 });
    band(c, 1.3, 1.42, a0 + 6 * deg, a1 - 6 * deg, 9, () => g + 0.12, below, K.STEEL, '#3A3632', null);
    for (let j = 0; j < 6; j++) { const q = P(c, 1.33, a0 + 8 * deg + (a1 - a0 - 16 * deg) * j / 5); k.rbox(q[0], q[1], 0.03, 0.03, 0, g + 0.12, g + 0.36, false); }
    const wood = i % 2 ? '#B87A47' : '#C08250';
    band(c, 1.05, 1.6, a0 + 4 * deg, a1 - 4 * deg, 10, () => g + 0.46, () => g + 0.33, K.WOOD, wood, { id: 'seat' });
    // two horizontal back slats on dark posts, just inside the granite wall
    for (const [y0, y1] of [[0.6, 0.71], [0.78, 0.89]]) band(c, 1.53, 1.6, a0 + 4 * deg, a1 - 4 * deg, 10, () => g + y1, () => g + y0, K.WOOD, wood, null);
    k.S(K.STEEL, '#2E2C2A');
    for (const f of [0.08, 0.36, 0.64, 0.92]) { const a = a0 + (a1 - a0) * f, q = P(c, 1.58, a); k.rbox(q[0], q[1], 0.025, 0.025, 0, g + 0.46, g + 0.88, false); }
    signs.push({ p: P(C, RA - 1.55, t + 15.6 * deg), i });
  });
  for (const { p, i } of signs) {
    const g = H(p[0], p[1]) + 0.06;
    const f = [C[0] - p[0], C[1] - p[1]], fl = Math.hypot(f[0], f[1]); f[0] /= fl; f[1] /= fl;   // faces the lawn
    const rt = [-f[1], f[0]], r = Math.atan2(f[0], f[1]);
    k.S(K.STEEL, '#4A3A2F');
    // open frame round the panel (same border as before from the front) and a mid-grey powder-coated back
    const at = (s, y0, y1, hw) => k.rbox(p[0] + rt[0] * s, p[1] + rt[1] * s, hw, 0.04, r, y0, y1);
    for (const s of [-1, 1]) at(s * 0.2875, g + 0.3, g + 1.6, 0.0375);
    at(0, g + 0.3, g + PY, 0.25); at(0, g + PY + PH, g + 1.6, 0.25);
    k.S(K.STEEL, '#8C8478');
    k.rbox(p[0], p[1], 0.25, 0.03, r, g + PY, g + PY + PH, false);
    k.S(K.STEEL, '#4A3A2F');
    for (const s of [-0.27, 0.27]) k.rbox(p[0] + rt[0] * s, p[1] + rt[1] * s, 0.035, 0.035, r, g - 0.3, g + 0.3);
    k.S(K.SIGN, '#F3F1EC', { p1: g + PY });
    const L = (s) => [p[0] + rt[0] * s * PW / 2 + f[0] * 0.046, p[1] + rt[1] * s * PW / 2 + f[1] * 0.046];
    const l = L(-1), rr = L(1), u0 = i / ORGS.length, u1 = (i + 1) / ORGS.length;
    k.face([[l[0], g + PY, l[1]], [rr[0], g + PY, rr[1]], [rr[0], g + PY + PH, rr[1]], [l[0], g + PY + PH, l[1]]], [f[0], 0, f[1]], [u1, u0, u0, u1]);
    col.addBox(p[0], p[1], 0.33, 0.06, r, { top: g + 1.6, bottom: g - 1, id: ID + 'sign', walkable: false });
  }
  // shrubs and grasses in the planting band, behind and between the alcoves
  const hs = (a) => { const s = Math.sin(a * 127.1) * 43758.5453; return s - Math.floor(s); };
  // 7-sided mound, about s m across and s tall
  const mound = (c, s, a0) => {
    const y0 = H(c[0], c[1]);
    const eq = [0, 1, 2, 3, 4, 5, 6].map((q) => [c[0] + 1.0 * s * Math.cos(a0 + q * 2 * Math.PI / 7), y0 + 0.45 * s, c[1] + 1.0 * s * Math.sin(a0 + q * 2 * Math.PI / 7)]);
    for (let q = 0; q < 7; q++) for (const tip of [[c[0], y0 + 0.95 * s, c[1]], [c[0], y0 - 0.1, c[1]]]) {
      const A = eq[q], B = eq[(q + 1) % 7], uu = A.map((v, j) => v - tip[j]), ww = B.map((v, j) => v - tip[j]);
      const nn = [uu[1] * ww[2] - uu[2] * ww[1], uu[2] * ww[0] - uu[0] * ww[2], uu[0] * ww[1] - uu[1] * ww[0]];
      const m = [c[0], y0 + 0.5 * s, c[1]], Ln = Math.hypot(...nn) * Math.sign(nn.reduce((acc, v, j) => acc + v * ((tip[j] + A[j] + B[j]) / 3 - m[j]), 0));
      k.face([tip, A, B], nn.map((v) => v / Ln));
    }
  };
  k.S(K.SHRUB, '#5E7F3A');
  plots.forEach((t, i) => {
    for (const [dt, rr] of [[0, 10.7], [15.6, 10.0], [-15.6, 10.4]]) {
      if ((dt < 0 && i) || (dt > 0 && i === 6)) continue;   // nothing on the entrance walk
      mound(P(C, rr, t + dt * deg), 0.7 + 0.35 * hs(i * 3 + dt), hs(i + dt * 0.1) * 3);
    }
  });

  // ------------------------------------------------ stage and amphitheatre (two seat steps, concave to the east)
  k.S(K.CONC, '#D0CCC4');
  // teardrop: round west half on the amphitheatre, narrower east end toward Smithgall's walk (x -246..-236.5)
  k.drape([...Array.from({ length: 19 }, (_, j) => P(S, 6.0, (90 + 10 * j) * deg)),
    ...Array.from({ length: 17 }, (_, j) => { const t = (-80 + 10 * j) * deg; return [S[0] + 4.0 * Math.cos(t), S[1] + 6.0 * Math.sin(t)]; })], 0.1);
  const T0 = 110 * deg, T1 = 245 * deg, NT = 14;
  const edge = (p) => { const t = Math.atan2(p[1] - S[1], p[0] - S[0]); const e = P(S, 6.0, t); return H(e[0], e[1]) + 0.1; };
  // top tread at most 0.35 m above the ring-side ground, so the steps can be walked down from the ring
  const top2 = (p) => { const t = Math.atan2(p[1] - S[1], p[0] - S[0]); const e = P(S, 9.6, t), g9 = P(S, 9.2, t); return Math.min(Math.max(H(e[0], e[1]) + 0.07, edge(p) + 0.6), H(g9[0], g9[1]) + 0.35); };
  const top1 = (p) => (edge(p) + top2(p)) / 2;
  band(S, 6.0, 7.5, T0, T1, NT, top1, below, K.CONC, '#C9C5BD', { id: 'step', walk: true });
  band(S, 7.5, 9.0, T0, T1, NT, top2, below, K.CONC, '#C3BFB7', { id: 'step', walk: true });
  // wood seat strips on the two treads
  band(S, 6.9, 7.45, T0 + 3 * deg, T1 - 3 * deg, NT, (p) => top1(p) + 0.05, (p) => top1(p) - 0.01, K.WOOD, '#B87A47', null);
  band(S, 8.4, 8.95, T0 + 3 * deg, T1 - 3 * deg, NT, (p) => top2(p) + 0.05, (p) => top2(p) - 0.01, K.WOOD, '#B87A47', null);
  // gravel skirt from the top step back down to the ring
  k.S(K.GRAVEL, '#A9A69F');
  for (let i = 0; i < NT; i++) {
    const a = T0 + (T1 - T0) * i / NT, b = T0 + (T1 - T0) * (i + 1) / NT;
    const q = [P(S, 9.0, a), P(S, 10.6, a), P(S, 10.6, b), P(S, 9.0, b)];
    const y = q.map((p, j) => (j === 0 || j === 3 ? top2(p) : Math.max(H(p[0], p[1]) + 0.07, edge(p) + 0.3)));
    k.face(q.map((p, j) => [p[0], y[j], p[1]]), [0, 1, 0]);
  }
  // planted ends of the amphitheatre
  k.S(K.SHRUB, '#6E8F3E');
  for (const t of [T0 - 6 * deg, T1 + 6 * deg]) for (const r of [6.8, 7.8, 8.8]) mound(P(S, r, t), 0.6, r + t);
  // curved wood bench on a dark base along the stage's east edge
  const SB = [-242.5, -0.9];
  band(SB, 5.75, 6.0, -45 * deg, 45 * deg, 8, (p) => H(p[0], p[1]) + 0.36, below, K.STEEL, '#2E2C2A', null);
  band(SB, 5.6, 6.1, -45 * deg, 45 * deg, 8, (p) => H(p[0], p[1]) + 0.46, (p) => H(p[0], p[1]) + 0.36, K.WOOD, '#B87A47', { id: 'seat' });
  // movable Adirondack-style chairs on the stage, turned toward the lawn (news_divinenine)
  k.S(K.STEEL, '#C9A86A');
  [150, 165, 180, 195, 210].forEach((d) => {
    const c = P(S, 3.6, d * deg), g = H(c[0], c[1]) + 0.1, f = [C[0] - c[0], C[1] - c[1]], fl = Math.hypot(...f);
    const fx = f[0] / fl, fz = f[1] / fl, r = Math.atan2(fx, fz);
    k.rbox(c[0], c[1], 0.34, 0.32, r, g + 0.28, g + 0.36);                                         // seat
    for (const s of [-1, 1]) k.rbox(c[0] - fz * 0.36 * s, c[1] + fx * 0.36 * s, 0.04, 0.4, r, g, g + 0.62);   // sides and arms
    const b = [c[0] - fx * 0.42, c[1] - fz * 0.42];
    k.rbox(b[0], b[1], 0.34, 0.05, r, g + 0.3, g + 0.66);                                         // back, reclined in two steps
    k.rbox(b[0] - fx * 0.1, b[1] - fz * 0.1, 0.32, 0.05, r, g + 0.66, g + 1.0);
    col.addBox(c[0], c[1], 0.4, 0.45, r, { top: g + 1.0, bottom: g - 0.5, id: ID + 'chair', walkable: false });
  });

  // ------------------------------------------------ black lantern posts (NE by the path, W toward Pavilion East)
  const lamps = [[-249.0, -12.0], [-271.5, 1.5]];
  for (const [x, z] of lamps) {
    const g = H(x, z) + 0.04;
    k.S(K.STEEL, '#1E2022');
    k.box(x - 0.16, z - 0.16, x + 0.16, z + 0.16, g - 0.3, g + 0.5);
    k.box(x - 0.07, z - 0.07, x + 0.07, z + 0.07, g + 0.5, g + 3.6, false);
    k.box(x - 0.24, z - 0.24, x + 0.24, z + 0.24, g + 4.15, g + 4.3);
    k.S(K.LAMP, '#FFF2D8');
    k.box(x - 0.18, z - 0.18, x + 0.18, z + 0.18, g + 3.6, g + 4.15, false);
    col.addCircle(x, z, 0.16, { top: g + 4.3, bottom: g - 1, id: ID + 'lamp', walkable: false }, 6);
  }

  const mat = look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aA; varying vec4 vA;',
    vertexMain: 'vA = aA;',
    fragmentPars: FRAG,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uText: { value: textAtlas(THREE) },
      uLamps: { value: new THREE.Vector4(lamps[0][0], lamps[0][1], lamps[1][0], lamps[1][1]) },
      uPanel: { value: look.linV('#F3F1EC') },
      uInk: { value: look.linV('#3C3C3C') },
    },
  });
  const group = new THREE.Group();
  group.name = 'divine_nine';
  const mesh = k.mesh(mat);
  group.add(mesh);
  ctx.castShadow(mesh);

  // no trees or street furniture on the ring, the planting band, the stage or the steps (the south lawn oaks stay)
  ctx.treeless.push(F(circle(C[0], C[1], 12.2, 32)), F(circle(S[0], S[1], 10.8, 28)), F(walk));
  return group;
}
