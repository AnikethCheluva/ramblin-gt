// Ponce City Market and Krog Street Market from afar: what the skyline shows until the east side's region is loaded (and again when one
// is far away). The models themselves are src/eastside/ponce*.js and krog*.js; levels and outlines here are theirs. One mesh, one
// material without a texture; the letters of the roof sign are small bars.

const PCM = [2999.7,224.3,2999,233.8,3009,234.5,3002.4,325.8,2998.5,325.5,2993,325.1,2992.2,336.6,2931.1,332.3,2938.6,228.2,2939.2,220.6,2939.7,214.1,2939.9,210.7,2935.8,210.4,2898.8,207.8,2865.6,205.4,2861.7,259,2826,256.5,2828.5,221.8,2832.9,160.3,2878.8,163.5,2933.2,167.4,2933.4,163.8,2943.3,164.5,2950.4,165,2950.2,168.7,3003.4,172.5];
const SHED = [3023.4,215,3025.7,225.7,3046.4,322.7,3039.5,324.7,3018.9,225.2,3017,216.8];
const P725 = [3071.3,263.4,3098.3,249.5,3122.9,297.4,3127.1,305.4,3123.7,373.6,3105.7,373.3,3102.9,368.6,3099.1,368.4,3093.6,368.2,3093.9,362.2,3096.4,311.8];
const FORD = [3083.9,141,3101.1,234.1,3064.8,241.8,3060.1,242.8,3056,223.7,3040.9,154.2];
const KSM = [3064.7,1928.6,3067.2,1902.1,3067.1,1900.5,3078.3,1900.8,3080.3,1915,3086,1914.1,3086.9,1919.2,3088.3,1922.3,3090.5,1924.4,3094.4,1925.4,3108.1,1926.3,3110.5,1927.3,3111.9,1928.9,3111.9,1935.1,3105.8,1935.2,3097.4,2021.4,3056.8,2022,3058.6,1989.8,3056.4,1989.6,3057,1971.4,3060,1971.6,3062.9,1935.9];
const SIGNAL = [3028.5, 301, 3045.5, 303, 3049.6, 316, 3047.8, 371.5, 3028.2, 370.4], PODIUM = [3005.3, 374.9, 3008.9, 329.9, 3009.6, 318, 3028, 319.5, 3044, 325.3, 3050.8, 372.4, 3040.6, 377.6];
const SCOUT = [2757, 213, 2812.4, 217, 2810.8, 236, 2780.4, 233.7, 2778.8, 254, 2754.6, 252.2], P619 = [2757, 149.8, 2822.2, 154.7, 2817.6, 207.5, 2755.6, 203];

export const meta = {
  key: 'ponce_krog', far: true, keepNames: true,   // (names below: the list holds Krog's market too)
  name: 'Ponce City Market',
  osmIds: ['w184803195', 'w335151383', 'w223977988', 'w741961703', 'w182531217', 'w269992060', 'w1139043884', 'r5413435'],
  anchor: [2915, 150],
  facts: [
    'Built 1926 as a Sears, Roebuck & Co. warehouse and store',
    'Later City Hall East; reopened 2014 as a food hall and offices',
    '2.1 million sq ft, one of the largest buildings in the Southeast',
    'Skyline Park on the roof; the BeltLine runs past its back door',
  ],
  names: [
    { name: 'Ponce City Market', sub: '1926 Sears building, food hall', ring: PCM },
    { name: 'Krog Street Market', sub: 'Food hall in a 1920s stove works', ring: KSM },
    { name: 'Krog Street Tunnel', sub: 'Graffiti underpass below the CSX line', ring: [3092, 2342, 3108, 2336, 3150, 2458, 3134, 2464] },
  ],
};

// The market's own frame: a along the avenue's front, b to the south
const TH = Math.atan2(7.1, 100.3), CO = Math.cos(TH), SI = Math.sin(TH);
const RL = (a0, b0, a1, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].flatMap(([a, b]) => [2832.9 + a * CO - b * SI, 160.3 + a * SI + b * CO]);
// letters as rows of five bits, top row first
const BITS = { P: [30, 17, 30, 16, 16], O: [14, 17, 17, 17, 14], N: [17, 25, 21, 19, 17], C: [15, 16, 16, 16, 15], E: [31, 16, 30, 16, 31], I: [4, 4, 4, 4, 4], T: [31, 4, 4, 4, 4], Y: [17, 10, 4, 4, 4], M: [17, 27, 21, 17, 17], A: [14, 17, 31, 17, 17], R: [30, 17, 30, 18, 17], K: [18, 20, 24, 20, 18], ' ': [0, 0, 0, 0, 0] };

export async function build(ctx) {
  const { THREE, look, collide } = ctx, P = [], N = [], C = [], A = [], cols = {};
  const col = (h) => { if (!cols[h]) { const c = look.lin(h); cols[h] = [c.r, c.g, c.b]; } return cols[h]; };
  // corners counter-clockwise from outside; kind: 0 plain, 1 windows (bay bw, floor fh, share of the wall w), 2 lit at night
  const quad = (a, b, c, d, n, h, k = 0, u0 = 0, u1 = 0, v0 = 0, v1 = 0, s = 0) => { for (const [p, u, v] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [a, u0, v0], [c, u1, v1], [d, u0, v1]]) { P.push(...p); N.push(...n); C.push(...col(h)); A.push(u, v, k, s); } };
  function prism(R, y0, y1, h, o = {}) {
    const n = R.length / 2; let a = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += R[i * 2] * R[j * 2 + 1] - R[j * 2] * R[i * 2 + 1]; }
    const V = Array.from({ length: n }, (_, i) => [R[i * 2], R[i * 2 + 1]]); if (a < 0) V.reverse();
    for (let i = 0; i < n; i++) {
      const p = V[i], q = V[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < .05) continue;
      const m = o.bw ? Math.max(1, Math.round(l / o.bw)) : 0, f = o.bw ? (y1 - y0) / o.fh : 0;
      quad([q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], [(q[1] - p[1]) / l, 0, -(q[0] - p[0]) / l], h, o.bw ? 1 : 0, m, 0, 0, f, o.w || .6);
    }
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(V.map((p) => new THREE.Vector2(p[0], p[1])), [])) for (const t of [i, k, j]) { P.push(V[t][0], y1, V[t][1]); N.push(0, 1, 0); C.push(...col(o.roof || '#c4c3bd')); A.push(0, 0, 0, 0); }
    if (o.id) collide.addPolygon(Float32Array.from(R), { top: y1, bottom: Math.min(y0, -16), id: `ponce_krog:${o.id}` });
  }
  const BN = '#673d31', BC = '#845443', STONE = '#aaa490', steel = { bw: 6.9, fh: 3.6, w: .68 };
  prism(RL(0, 42.7, 35.7, 96.4), -16, 26.8, BC, { ...steel, id: 'pcm' }); prism(RL(110.3, 42.7, 170.9, 164.6), -16, 26.8, BC, { ...steel, id: 'pcm' }); prism(RL(0, 0, 170.9, 42.7), -16, 29.3, BN, { ...steel, id: 'pcm' });
  prism(RL(171, 61.6, 180.9, 153), -16, 19, '#a39f96', { bw: 9, fh: 3.5, w: .95, id: 'pcm' }); prism(RL(35.8, 42.4, 110.2, 97.4), -12, -1, '#7c4c3c', { roof: '#5d7338', id: 'pcm' });
  prism(RL(100.9, 20.4, 118.2, 45.4), 20, 34.9, BC); for (const [a, b, c, d, y] of [[-4.6, 44.4, 4, 56.6, 33], [109.4, 98, 117.5, 116, 32.3], [148.5, 30.5, 165.5, 43.4, 34], [165, 110, 171.5, 124, 31.8], [33.3, .1, 52.2, 1, 30.8], [152, .1, 170.9, 1, 30.8]]) prism(RL(a, b, c, d), 20, y, BC);
  // tower: shaft, stone belt, loggia, eave, green hipped roof, staff
  const T = [100.5, -3.6, 117.6, 20.4], grow = (e) => RL(T[0] - e, T[1] - e, T[2] + e, T[3] + e);
  prism(RL(...T), -16, 39.4, BN, { bw: 8.5, fh: 3.5, w: .34, id: 'tower' }); prism(grow(.6), 39.4, 41, STONE); prism(RL(...T), 41, 49.5, BN, { bw: 8.5, fh: 8.5, w: .3 }); prism(grow(.3), 49.5, 50.7, STONE); prism(grow(1.75), 50.7, 51.3, '#b3b09c');
  { const E = grow(1.75), c = RL(108.3, 7.6, 109.8, 9.2); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, p = [E[i * 2], 51.3, E[i * 2 + 1]], q = [E[j * 2], 51.3, E[j * 2 + 1]], s = [c[j * 2], 56.8, c[j * 2 + 1]], t = [c[i * 2], 56.8, c[i * 2 + 1]], l = Math.hypot(q[0] - p[0], q[2] - p[2]); quad(q, p, t, s, [(q[2] - p[2]) / l * .5, .86, -(q[0] - p[0]) / l * .5], '#8fb0a2'); } const at = (i) => [E[i * 2], 50.7, E[i * 2 + 1]]; quad(at(0), at(1), at(2), at(3), [0, -1, 0], '#8a8778'); prism(RL(108.95, 8.3, 109.15, 8.5), 56, 74.2, '#c9cccd'); }
  // the roof: lawn, restaurant, drop tower, the red sign to the south
  prism(RL(47.7, 7, 99.8, 27.2), 29, 29.4, '#6f8a3f', { roof: '#6f8a3f' }); prism(RL(4, 19.6, 30.6, 35.5), 29, 33.2, '#2f3a3a'); prism(RL(127.5, 14, 154.2, 33.8), 32.4, 34, '#e9e7e1', { roof: '#e9e7e1' }); prism(RL(69.95, 20.05, 71.45, 21.55), 29, 39.5, '#eceae4', { roof: '#c8321a' });
  for (let i = 0; i <= 7; i++) { const a = 52 + i * 5.77; prism(RL(a - .12, 38, a + .12, 38.3), 28.5, 37, '#68767d'); }
  { let a = 52.4; const px = .5, h = 4.4; for (const c of 'PONCE CITY MARKET') { for (let r = 0; r < 5; r++) for (let b = 0; b < 5; b++) if (BITS[c][r] >> (4 - b) & 1) { let e = b; while (e < 4 && BITS[c][r] >> (3 - e) & 1) e++; const [x0, z0, x1, z1] = RL(a + b * px, 38.8, a + (e + 1) * px, 38.8), y = 33.3 + (4 - r) * h / 5; for (const [f, g, s] of [[[x0, z0], [x1, z1], 1], [[x1, z1], [x0, z0], -1]]) quad([f[0], y, f[1]], [g[0], y, g[1]], [g[0], y + h / 5, g[1]], [f[0], y + h / 5, f[1]], [-SI * s, 0, CO * s], '#d9301c', 2); b = e; } a += c === ' ' ? px * 2.6 : px * (c === 'I' ? 5 : 5.6); } }
  if (ctx.due?.()) await ctx.rest();

  // what stands round it
  prism(SHED, -14, 6, '#93341a', { roof: '#26292b', id: 'shed' }); prism(FORD, -9, 13.6, '#7c3527', { bw: 6.1, fh: 5, w: .72, id: 'ford' }); prism(P725, -8, 53.2, '#b3aea3', { bw: 9, fh: 4.4, w: .8, id: '725' });
  prism(PODIUM, -15, 9.5, '#9d9b96', { id: 'signal' }); prism(SIGNAL, 9, 62.5, '#e6e5e0', { bw: 4.4, fh: 3.15, w: .86, id: 'signal' }); prism(P619, -13.5, 10.4, '#bcc0b4', { bw: 4.6, fh: 4.6, w: .74, id: '619' }); prism(SCOUT, -14, 59.4, '#dcd7cc', { bw: 4.1, fh: 3.1, w: .66, id: '619' });
  {   // Krog Street Market: brick under three white gables
    const y = ctx.terrain.ringStats(Float32Array.from(KSM)).median; prism(KSM, y - 3, y + 5.5, '#8A4532', { bw: 6, fh: 8.5, w: .5 }); prism(KSM, y + 5.5, y + 7.2, '#E4E2DC', { id: 'ksm' });
    for (let g = 0; g < 3; g++) { const a = 3058 + g * 16, b = a + 16, m = a + 8, z0 = 1936, z1 = 2021, r = y + 7.2, t = y + 10.2; quad([a, r, z0], [a, r, z1], [m, t, z1], [m, t, z0], [-.35, .94, 0], '#E4E2DC'); quad([b, r, z1], [b, r, z0], [m, t, z0], [m, t, z1], [.35, .94, 0], '#E4E2DC'); quad([b, r, z0], [a, r, z0], [m, t, z0], [m, t, z0], [0, 0, -1], '#E4E2DC'); quad([a, r, z1], [b, r, z1], [m, t, z1], [m, t, z1], [0, 0, 1], '#E4E2DC'); }
  }
  for (const R of [PCM, KSM, P725, FORD, SHED, PODIUM, P619, SCOUT]) ctx.treeless.push(Float32Array.from(R));

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setAttribute('aT', new THREE.Float32BufferAttribute(A, 4));
  const mesh = new THREE.Mesh(geo, look.litMaterial({ vertexColors: true, vertexPars: 'attribute vec4 aT; varying vec4 vT;', vertexMain: 'vT = aT;', fragmentPars: 'varying vec4 vT;', fragmentMain: MAIN }));
  mesh.name = 'ponce_krog:body'; mesh.matrixAutoUpdate = false;
  const group = new THREE.Group(); group.name = 'landmark:ponce_krog'; group.add(mesh); ctx.castShadow(group);
  return group;
}

// rows of windows that melt into one grey where they get smaller than a pixel
const MAIN = /* glsl */ `
if (vT.z > 1.5) emissive = vColor * (0.15 + 1.6 * uNight);
else if (vT.z > 0.5) {
  vec2 f = max(fwidth(vT.xy), vec2(1e-4)), c = abs(fract(vT.xy) - 0.5), e = vec2(0.5 * vT.w, 0.32), m = clamp((e - c) / f + 0.5, 0.0, 1.0), s = smoothstep(1.0, 3.0, 1.0 / f);
  float w = mix(vT.w, m.x, s.x) * mix(0.64, m.y, s.y), far = min(s.x, s.y);
  albedo = mix(vColor, mix(vec3(0.06, 0.08, 0.1), uHorizon, 0.28), w);
  emissive = vec3(1.0, 0.74, 0.45) * uNight * w * mix(0.13, 0.45 * step(0.78, hash2(floor(vT.xy) + 3.0)), far);
}
`;
