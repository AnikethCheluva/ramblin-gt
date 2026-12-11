// State Farm Arena, The CTR (the former CNN Center) with the Omni hotel, and Centennial Yards, as of December 2026.
// - Heights (y, metres over the game's zero) were read from the 2019 USGS lidar; what is younger comes from photos and the
//   February 2026 aerial. The arena's roofs are cubic surfaces fitted to the lidar (3 to 8 cm off).
// - The streets and decks these stand on (COP Drive 38 to 43, the gulch below them 28 to 30) are built by ground.js.
// - Names are plain text in our own lettering: no logos.
// The material and the tools (bench) at the top also serve congress_center.js.
import { kit, ccw, circle } from '../landmarks/skyline.js';

export const meta = {
  key: 'dt_arena_district',
  name: 'State Farm Arena and Centennial Yards',
  replaces: ['signia_cosm'],
  osmIds: ['w25312494', 'w41439893', 'w40741532', 'w1522340326', 'w1522340327', 'w1458151701', 'w1458151700', 'w1522475631',
    'w1522475630', 'w1524352298', 'w1524352299'],
  keepNames: true,
};

// ------------------------------------------------------------------ surfaces
// aW = (u, v, kind, seed): metres along and up; seed is the joint spacing, the light at night or (windows) the floor height.
export const K = { PLAIN: 0, ROOF: 1, SEAM: 2, PANEL: 3, RIB: 4, LIT: 5, LED: 6, SIGN: 7, FOOTBALL: 8, PRINT: 9, SHINGLE: 10, LAWN: 11, WATER: 12, GROOVE: 13, HEDGE: 14, DOOR: 15, FROST: 16, CONCRETE: 17 };
// Window walls, kind = 20 + row: bay, floor, pier, sill | head, mullion every, its half width, lit share | glass, mirror | warm, glow, depth
const GLASS = [
  [1.5, 1.5, 0.035, 0.035, 1.465, 0, 0, 1, '#22333F', 0.62, 0.45, 0.34, 0],      // 0 arena curtain
  [2, 2.4, 0.06, 0.06, 2.34, 0, 0, 1, '#15191D', 0.4, 0.7, 0.13, 0],            // 1 The CTR: black curtain
  [5, 3.55, 0.35, 1.05, 3.1, 1.6, 0.04, 0.4, '#273A48', 0.6, 0.5, 0.6, 0.5],      // 2 The CTR: office ribbons
  [4.2, 3.55, 0.3, 0.75, 3.15, 0, 0, 0.35, '#1B1D1F', 0.12, 0.9, 0.6, 1],         // 3 The CTR: hotel balconies
  [3.6, 3.1, 0.3, 0.5, 2.8, 1.8, 0.05, 0.35, '#3F6F8C', 0.5, 0.8, 0.6, 0.3],      // 4 Omni: white grid
  [1.5, 3.3, 0.05, 0.09, 3.22, 0, 0, 0.25, '#4F6C80', 0.75, 0.75, 0.6, 0],        // 5 Signia
  [1.6, 3.35, 0.06, 0.3, 3.3, 0, 0, 0.35, '#4A6272', 0.6, 0.85, 0.7, 0],          // 6 Phoenix
  [1.6, 3.2, 0.06, 0.3, 3.15, 0, 0, 0.4, '#3F5560', 0.5, 0.85, 0.7, 0.4],         // 7 The Mitchell
  [3, 4.8, 0.1, 0.12, 4.2, 1.5, 0.03, 0.85, '#232B31', 0.35, 0.85, 0.8, 0.2],       // 8 shop fronts
  [6.4, 8, 0.75, 0.5, 7.2, 1.28, 0.05, 0.6, '#2B363E', 0.5, 0.8, 0.8, 0.2],       // 9 Centennial Yards retail, upper floors
  [1.8, 3.4, 0.05, 0.06, 3.34, 0, 0, 1, '#1E2226', 0.4, 0.75, 0.26, 0],          // 10 congress center A
  [1.8, 3.4, 0.06, 0.06, 3.34, 0, 0, 1, '#5E7883', 0.55, 0.65, 0.22, 0],         // 11 congress center B
  [6, 5, 0, 1.7, 3.3, 1.5, 0.05, 0.5, '#2A3238', 0.4, 0.7, 0.6, 0.3],             // 12 strip windows
  [1.6, 3.35, 0.05, 0.22, 3.3, 0, 0, 0.2, '#41678C', 0.7, 0.8, 0.5, 0],           // 13 Virgin
  [9, 3.1, 0.35, 1.1, 2.95, 0, 0, 1, '#101112', 0, 0.9, 0.3, 1],                  // 14 parking decks
  [2.4, 4.6, 0.04, 0.2, 4.45, 0, 0, 0.6, '#4B6B7C', 0.5, 0.85, 0.8, 0],           // 15 Signia podium
];
export const G = { ARENA: 20, CURTAIN: 21, OFFICE: 22, BALCONY: 23, OMNI: 24, SIGNIA: 25, PHOENIX: 26, MITCHELL: 27, SHOP: 28, RETAIL: 29, HALL_A: 30, HALL_B: 31, STRIP: 32, VIRGIN: 33, PARKING: 34, PODIUM: 35 };

// Lettering: [text, height of its row in px] on one 512 px canvas.
const TEXTS = [['State Farm', 66], ['ATL', 62], ['COSM', 46], ['ARENA', 46], ['THE CTR', 42], ['SIGNIA', 42], ['PHOENIX', 38], ['OMNI HOTEL', 38], ['HALL OF FAME', 36], ['COLLEGE FOOTBALL', 36], ['GEORGIA WORLD', 38],
  ['CONGRESS CENTER', 38], ['GATE 2', 24], ['GATE 6', 24], ['THE MITCHELL', 26], ['SHAKE SHACK', 26], ['THE IRISH EXIT', 26], ['VIRGIN HOTELS', 28], ['CENTENNIAL YARDS', 28], ['BUILDING A', 26], ['BUILDING B', 26], ['BUILDING C', 26]];
let atlas = null, MAT = null;
function lettering(THREE) {
  if (atlas) return atlas;
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const g = cv.getContext('2d'), at = {};
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  const rows = [];   // [y, height, next x]: each name goes in the first row with room, the tall ones first
  for (const [t, h] of [...TEXTS].sort((a, b) => b[1] - a[1])) {
    const cap = h - 6;
    g.font = `bold ${cap / 0.72}px Helvetica, Arial, sans-serif`;
    const w = g.measureText(t).width;
    let r = rows.find((q) => q[2] + w < 511);
    if (!r) { const l = rows[rows.length - 1]; rows.push((r = [l ? l[0] + l[1] : 0, h, 3])); }
    g.fillText(t, r[2], r[0] + h - 3);
    at[t] = { u0: r[2] / 512, u1: (r[2] + w) / 512, v0: 1 - (r[0] + h - 2) / 512, v1: 1 - (r[0] + 2) / 512, k: w / cap };
    r[2] += w + 5;
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; tex.format = THREE.RedFormat;
  return (atlas = { tex, at });
}

export function material(ctx) {
  if (MAT) return MAT;
  const f = (n) => Number(n).toFixed(3), v4 = (q) => `vec4(${q.map(f).join(', ')})`;
  const table = (name, pick) => `const vec4[${GLASS.length}] ${name} = vec4[${GLASS.length}](${GLASS.map((r) => v4(pick(r))).join(', ')});`;
  const c3 = (hex) => { const c = ctx.look.linV(hex); return [c.x, c.y, c.z]; };
  return (MAT = ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aW; varying vec4 vW;',
    vertexMain: 'vW = aW; vColor = pow(vColor, vec3(2.2));',
    uniforms: { uAtlas: { value: lettering(ctx.THREE).tex } },
    fragmentPars: /* glsl */ `
varying vec4 vW;
uniform sampler2D uAtlas;
${table('WA', (r) => r.slice(0, 4))}
${table('WB', (r) => r.slice(4, 8))}
${table('WG', (r) => [...c3(r[8]), r[9]])}
${table('WN', (r) => [r[10], r[11], r[12], 0])}
float span(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
// a line of half width hw every p metres; smaller than a pixel it becomes its share of the surface
float lines(float x, float p, float hw, float aa) { return mix(2.0 * hw / p, clamp((hw - abs(fract(x / p + 0.5) - 0.5) * p) / aa + 0.5, 0.0, 1.0) * min(1.0, 2.0 * hw / aa), smoothstep(1.0, 3.0, p / aa)); }
// what a pane mirrors: sky above, a dark town below the horizon
vec3 mirror(vec3 view, vec3 nn, float wob) {
  vec3 r = reflect(view, nn);
  float y = r.y + wob;
  return mix(uHorizon * 0.3, mix(uHorizon, uSkyMid, clamp(y * 1.8, 0.0, 1.0)), smoothstep(-0.05, 0.1, y - 0.1 * vnoise(vec2(atan(r.z, r.x) * 24.0, 3.0))));
}`,
    fragmentMain: /* glsl */ `
int k = int(vW.z + 0.5);
float u = vW.x, v = vW.y, s = vW.w;
float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4);
vec3 c = vColor;
if (k >= 20) {
  vec4 a = WA[k - 20], b = WB[k - 20], g = WG[k - 20], q = WN[k - 20];
  float y = v - s;
  vec2 id = floor(vec2(u / a.x, y / a.y));
  float fx = u - id.x * a.x, fy = y - id.y * a.y, share = (a.x - 2.0 * a.z) / a.x * (b.x - a.w) / a.y;
  float win = span(fx, a.z, a.x - a.z, au) * span(fy, a.w, b.x, av);
  if (b.z > 0.0) win *= 1.0 - lines(u, b.y, b.z, au);
  win = mix(share, win, smoothstep(1.0, 3.0, min(a.x / au, a.y / av)));
  vec3 view = normalize(vWorld - uCamPos);
  float fr = g.a * (0.4 + 0.6 * pow(1.0 - abs(dot(view, n)), 2.0)), wob = 0.1 * (vnoise(vec2(u * 0.11, y * 0.07) + s) - 0.5) + 0.05 * (hash2(id + 5.0) - 0.5);
  vec3 pane = mix(g.rgb * (0.75 + 0.5 * hash2(id)), mirror(view, n, wob), fr) * (1.0 - q.z * 0.7 * smoothstep(0.45, 0.0, (b.x - fy) / (b.x - a.w)));
  albedo = mix(c * (0.94 + 0.1 * vnoise(vec2(u, v) * 0.35)), pane, win);
  vec2 room = vec2(floor(u / (a.x < 2.5 ? a.x * 3.0 : a.x)), floor(y / max(a.y, 3.0)));
  float on = step(hash2b(room + floor(s)), b.w), far = smoothstep(1.0, 3.0, min(3.0 / au, 3.0 / av));
  emissive += mix(vec3(0.62, 0.8, 1.0), vec3(1.0, 0.63, 0.32), clamp(q.x + 0.5 * hash2(room + 9.0) - 0.25, 0.0, 1.0)) * q.y * (b.w > 0.95 ? 0.35 + 0.9 * vnoise(vec2(u * 0.16, y * 0.22)) : 0.35 + 0.5 * hash2(room + 3.0)) * mix(b.w, on, far) * mix(1.0, 0.5 + 0.5 * fract(y / a.y) + 0.35 * (vnoise(vec2(u, y) * 1.7) - 0.5), far * step(3.0, a.y)) * win * uNight;
} else if (k == 7) {
  if (texture2D(uAtlas, vW.xy, -1.0).r < mix(0.45, 0.33, smoothstep(0.7, 2.5, au * 512.0))) discard;   // far letters keep their weight
  albedo = c; emissive += c * s * uNight;
} else if (k == 1) {
  albedo = c * (0.9 + 0.14 * fbm3(vWorld.xz * 0.12)) * (1.0 - 0.08 * max(lines(u, 6.0, 0.06, au), lines(v, 12.0, 0.06, av)));
} else if (k == 2) {
  albedo = c * (0.95 + 0.08 * vnoise(vec2(u * 0.7, v * 0.05))) * (1.0 - 0.3 * lines(u, s, 0.045, au));
} else if (k == 3) {
  vec2 id = floor(vec2(u, v) / s);
  albedo = c * (0.95 + 0.09 * hash2(id)) * (1.0 - 0.35 * max(lines(u, s, 0.018, au), lines(v, s, 0.018, av)));
} else if (k == 4) {
  albedo = c * (0.95 + 0.08 * vnoise(vec2(u, v) * 0.3)) * (1.0 - 0.45 * lines(u, s, s * 0.22, au));
} else if (k == 5) {
  albedo = c; emissive += c * s * uNight;
} else if (k == 6) {
  // a video wall showing slow bands of colour, nothing readable
  vec2 p = vec2(u, v) * 0.16;
  float t = vnoise(p + uTime * vec2(0.13, 0.05)) + 0.6 * vnoise(p * 2.3 - uTime * 0.11 + s);
  vec3 l = mix(mix(vec3(0.5, 0.02, 0.04), vec3(0.03, 0.12, 0.5), smoothstep(0.45, 0.75, t)), vec3(0.9, 0.5, 0.12), smoothstep(0.85, 1.15, t));
  albedo = l * 0.25; emissive += l * (0.55 + 0.35 * uNight);
} else if (k == 8) {
  // leather: flat panels in three browns, laid like bricks
  float r = floor(v / 2.9), x = u / 1.45 + 0.5 * mod(r, 2.0), h = hash2(vec2(floor(x), r));
  c = mix(c, h < 0.5 ? vec3(0.37, 0.065, 0.012) : vec3(0.6, 0.23, 0.13), h < 0.25 || h > 0.8 ? 0.6 : 0.0);
  albedo = c * (1.0 - 0.4 * max(lines(x * 1.45, 1.45, 0.016, au), lines(v, 2.9, 0.016, av)));
} else if (k == 9) {
  // pale green printed glass, two storeys
  float ink = 0.5 + 0.5 * smoothstep(0.35, 0.65, vnoise(vec2(u * 0.5 + v * 0.25, v * 0.9 - u * 0.2)));
  c = mix(c, mirror(normalize(vWorld - uCamPos), n, 0.0), 0.18) * mix(0.82, 1.12, ink);
  albedo = mix(c, vec3(0.5, 0.53, 0.53), max(lines(u, 1.55, 0.03, au), lines(v, 2.3, 0.03, av)));
  emissive += vec3(0.5, 0.85, 0.75) * 0.28 * ink * uNight;
} else if (k == 10) {
  // black shingles, some hold a small warm lamp
  vec2 p = vec2(u / 1.5 + 0.5 * mod(floor(v / 1.1), 2.0), v / 1.1), id = floor(p), q = fract(p);
  albedo = c * (0.7 + 0.5 * hash2(id)) * (1.0 - 0.4 * lines(v, 1.1, 0.05, av));
  float l = step(mod(id.x + id.y * 2.0, 5.0), 1.5) * smoothstep(0.5, 0.2, length((q - 0.5) * vec2(1.0, 1.5)));
  emissive += vec3(1.0, 0.68, 0.36) * 0.8 * mix(0.035, l, smoothstep(1.5, 4.0, 1.5 / au)) * uNight;
  albedo = mix(albedo, vec3(0.45, 0.36, 0.24), 0.5 * l);
} else if (k == 11) {
  albedo = c * (0.82 + 0.3 * fbm3(vWorld.xz * 0.9)) * (0.94 + 0.12 * vnoise(vWorld.xz * 6.0));
} else if (k == 12) {
  albedo = mix(c, mirror(normalize(vWorld - uCamPos), normalize(n + vec3(0.06, 0.0, 0.06) * (vnoise(vWorld.xz * 2.5 + uTime * 0.7) - 0.5)), 0.0), 0.3);
  emissive += c * 0.5 * uNight;
} else if (k == 13) {
  // steel box letters: a dark groove near both edges, s = width of the member
  float d = abs(abs(u - s * 0.5) - s * 0.5 + 0.22);
  albedo = c * (1.0 - 0.75 * clamp((0.035 - d) / au + 0.5, 0.0, 1.0) * min(1.0, 0.07 / au)) * (1.0 - 0.15 * lines(v, 3.0, 0.012, av));
  emissive += c * vec3(1.0, 0.93, 0.85) * 0.3 * uNight;
} else if (k == 14) {
  float t = fbm3(vec2(u + vWorld.x, v + vWorld.z) * 2.6);
  albedo = c * (0.45 + 1.0 * t);
} else if (k == 15) {
  // glass double doors, u from 0: leaves 0.95 m wide, push bar, frame
  float x = mod(u, 1.9), leaf = mod(x, 0.95);
  float f = max(1.0 - span(leaf, 0.07, 0.88, au), 1.0 - span(v, 0.22, 2.2, av));
  float bar = span(abs(x - 0.95), 0.12, 0.2, au) * span(v, 0.75, 1.5, av);
  vec3 pane = mix(vec3(0.02, 0.024, 0.028), mirror(normalize(vWorld - uCamPos), n, 0.0), 0.25);
  albedo = mix(mix(pane, vec3(0.55), bar), c, f);
  emissive += vec3(1.0, 0.7, 0.42) * 0.55 * (1.0 - f) * (1.0 - bar) * uNight;
} else if (k == 16) {
  // the plaza towers: seven frosted panes over each other, lit from inside at night
  float f = max(lines(v, s, 0.06, av), 1.0 - span(u, 0.06, 3.14, au));
  albedo = mix(c * (0.92 + 0.1 * v / 20.0), vec3(0.75), f);
  emissive += vec3(0.55, 0.9, 0.85) * 0.55 * (1.0 - f) * uNight;
} else if (k == 17) {
  // cast concrete: joints every s metres up and every 2 s along, rain streaks
  albedo = c * (0.9 + 0.1 * vnoise(vec2(u * 0.9, v * 0.06)) + 0.08 * vnoise(vec2(u, v) * 0.25)) * (1.0 - 0.28 * max(lines(v, s, 0.025, av), 0.6 * lines(u, s * 2.0, 0.02, au)));
} else albedo = c * (0.95 + 0.08 * vnoise(vWorld.xz * 0.5 + vWorld.y * 0.4));`,
  }));
}

// ------------------------------------------------------------------ tools
// ring r moved out by d metres (in: negative), corners kept sharp
export function grow(r, d) {
  r = ccw(r);
  const n = r.length / 2, o = [], nrm = (i) => { const a = (i % n) * 2, b = ((i + 1) % n) * 2, x = r[b] - r[a], z = r[b + 1] - r[a + 1], l = Math.hypot(x, z) || 1; return [z / l, -x / l]; };
  for (let i = 0; i < n; i++) { const [a, b] = nrm(i + n - 1), [c, e] = nrm(i), q = d / Math.max(0.35, 1 + a * c + b * e); o.push(r[i * 2] + (a + c) * q, r[i * 2 + 1] + (b + e) * q); }
  return o;
}
// k: the big mesh, casts shadows. t: signs, rails and other thin things, casts none. A style is [kind, '#hex', seed].
export function bench(ctx, key) {
  const { THREE } = ctx, k = kit(ctx), t = kit(ctx), { at } = lettering(THREE), poly = k.collide(key);
  const R = (s) => ccw(Array.isArray(s) ? s : s.split(/[ ,]+/).map(Number));
  const edges = (r) => Array.from({ length: r.length / 2 }, (_, i) => {
    const j = ((i + 1) % (r.length / 2)) * 2, x = r[i * 2], z = r[i * 2 + 1], L = Math.hypot(r[j] - x, r[j + 1] - z) || 1e-6;
    return { i, x, z, x1: r[j], z1: r[j + 1], L, tx: (r[j] - x) / L, tz: (r[j + 1] - z) / L, nx: (r[j + 1] - z) / L, nz: (x - r[j]) / L };
  });
  // one upright face from (x, z) to (x1, z1), facing (nx, nz); windows get whole bays. y0 and y1 may be [start, end].
  function face(e, y0, y1, [kd, hex, s], g = k) {
    const a = [].concat(y0), b = [].concat(y1), a1 = a[1] ?? a[0], b1 = b[1] ?? b[0];
    let w = e.L, u0 = 0;
    if (kd >= 20) {
      const bay = GLASS[kd - 20][0], m = Math.round(w / bay);
      if (!m) kd = 0; else { w = m * bay; u0 = (e.i || 0) * 60 * bay; }
      s ??= a[0];
    }
    g.style(kd, hex, s ?? 0);
    const o = kd === K.DOOR ? a[0] : 0;
    g.quad([[e.x, a[0], e.z], [e.x1, a1, e.z1], [e.x1, b1, e.z1], [e.x, b[0], e.z]], [e.nx, 0, e.nz], [[u0, a[0] - o], [u0 + w, a1 - o], [u0 + w, b1 - o], [u0, b[0] - o]]);
  }
  // windows set back by d: floor slabs and piers stand out from the glass, taken from the same table as the painted ones
  function relief(e, y0, y1, [kd, hex, s = y0], d) {
    face(e, y0, y1, [kd, hex, s]);
    const [bay, fh, pier, sill, head] = GLASS[kd - 20], m = Math.round(e.L / bay), w = e.L / Math.max(m, 1), pw = pier * w / bay;
    if (!m) return;
    const P = (a, o, y) => [e.x + e.tx * a + e.nx * o, y, e.z + e.tz * a + e.nz * o], uv = (a, b, y, z) => [[a, y], [b, y], [b, z], [a, z]];
    k.style(K.CONCRETE, hex, fh);
    for (let i = Math.floor((y0 - s) / fh) - 1; s + i * fh < y1; i++) {
      const a = Math.max(y0, s + i * fh + head), b = Math.min(y1, s + (i + 1) * fh + sill);
      if (b - a < 0.05) continue;
      k.quad([P(0, d, a), P(e.L, d, a), P(e.L, d, b), P(0, d, b)], [e.nx, 0, e.nz], uv(0, e.L, a, b));
      for (const [y, n] of [[a, -1], [b, 1]]) k.quad([P(0, 0, y), P(e.L, 0, y), P(e.L, d, y), P(0, d, y)], [0, n, 0], uv(0, e.L, 0, d));
      for (const [q, n] of [[0, -1], [e.L, 1]]) k.quad([P(q, 0, a), P(q, d, a), P(q, d, b), P(q, 0, b)], [e.tx * n, 0, e.tz * n], uv(0, d, a, b));
    }
    if (pier > 0.12) for (let j = 0; j <= m; j++) {
      const a = Math.max(0, j * w - pw), b = Math.min(e.L, j * w + pw), o = d - 0.04;
      k.quad([P(a, o, y0), P(b, o, y0), P(b, o, y1), P(a, o, y1)], [e.nx, 0, e.nz], uv(a, b, y0, y1));
      for (const [q, n] of [[a, -1], [b, 1]]) k.quad([P(q, 0, y0), P(q, o, y0), P(q, o, y1), P(q, 0, y1)], [e.tx * n, 0, e.tz * n], uv(0, d, y0, y1));
    }
  }
  // side(edge) or one style for all walls
  const walls = (r, y0, y1, side) => { for (const e of edges(R(r))) if (e.L > 0.05) { const q = typeof side === 'function' ? side(e) : side; if (q) face(e, y0, y1, q); } };
  const top = (r, y, [kd, hex, s = 0], up = true) => { k.style(kd, hex, s); k.cap(R(r), y, up); };
  const solid = (r, y1, y0, id, walkable = true) => ctx.collide.addPolygon(new Float32Array(R(r)), { top: y1, bottom: y0, id: `${key}:${id}`, walkable });
  let nth = 0;
  // a block: walls, roof and (hit) a collider
  function blk(r, y0, y1, side, roof, hit = true) { walls(r, y0, y1, side); if (roof) top(r, y1, roof); if (hit) solid(r, y1, y0, `b${nth++}`); }
  // strip on a wall: from a to b metres along edge e, o metres proud
  const on = (e, a, b, o = 0.12) => ({ ...e, x: e.x + e.tx * a + e.nx * o, z: e.z + e.tz * a + e.nz * o, x1: e.x + e.tx * b + e.nx * o, z1: e.z + e.tz * b + e.nz * o, L: b - a });
  // flat projecting slab (canopy, cornice): edges and both faces
  const slab = (r, y0, y1, side, roof = side, under = side) => { walls(r, y0, y1, side); top(r, y1, roof); top(r, y0, under, false); };
  // upright box about (x, z), turned by dir (tx, tz)
  const post = (x, z, w, d, y0, y1, st, tx = 1, tz = 0, g = k) => {
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([p, q]) => [x + p * w / 2 * tx - q * d / 2 * tz, z + p * w / 2 * tz + q * d / 2 * tx]);
    g.style(...st); g.box(ccw(c), y0, y1); return c;
  };
  const bar = (a, b, w, st, g = t) => { g.style(...st); g.beam(a, b, w); };
  // curved surface f(i/nu, j/nv) -> [x, y, z] with its underside t below and closed edges. uv(p, q) in metres.
  function sheet(f, nu, nv, th, uv, skin, under, rim) {
    const P = (i, j) => f(i / nu, j / nv), cell = (q, st, up) => {
      const [a, b, , d] = q, e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      let m = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...m) * ((m[1] > 0) === up ? 1 : -1);
      return m.map((x) => x / l);
    };
    const low = (p) => [p[0], p[1] - th, p[2]];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const ij = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], q = ij.map(([a, b]) => P(a, b)), m = ij.map(([a, b]) => uv(a / nu, b / nv));
      k.style(...skin); k.quad(q, cell(q, skin, true), m);
      if (under) { k.style(...under); k.quad(q.map(low), cell(q, under, false), m); }
    }
    if (!rim) return;
    const mid = P(nu / 2, nv / 2);
    const side = (a, b) => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; let m = [(b[2] - a[2]) / L, 0, (a[0] - b[0]) / L]; if (m[0] * (a[0] - mid[0]) + m[2] * (a[2] - mid[2]) < 0) m = m.map((x) => -x); k.style(...rim); k.quad([low(a), low(b), b, a], m, [[0, 0], [L, 0], [L, th], [0, th]]); };
    for (let i = 0; i < nu; i++) { side(P(i, 0), P(i + 1, 0)); side(P(i, nv), P(i + 1, nv)); }
    for (let j = 0; j < nv; j++) { side(P(0, j), P(0, j + 1)); side(P(nu, j), P(nu, j + 1)); }
  }
  // text on any surface: f(0..1 along, 0..1 up) -> [x, y, z], n its normal
  function text(name, hex, glow, f, n, cols = 1) {
    const q = at[name];
    t.style(K.SIGN, hex, glow);
    for (let i = 0; i < cols; i++) {
      const a = i / cols, b = (i + 1) / cols, ua = q.u0 + (q.u1 - q.u0) * a, ub = q.u0 + (q.u1 - q.u0) * b;
      t.quad([f(a, 0), f(b, 0), f(b, 1), f(a, 1)], n, [[ua, q.v0], [ub, q.v0], [ub, q.v1], [ua, q.v1]]);
    }
  }
  // upright lettering h high, its foot at y, centred on (x, z), facing (nx, nz); both: also on the back, in grey
  function sign(name, hex, x, y, z, nx, nz, h, glow = 0.9, both = false) {
    const w = at[name].k * h, p = (a, b) => [x + nz * w * (a - 0.5), y + h * b, z - nx * w * (a - 0.5)];
    text(name, hex, glow, p, [nx, 0, nz]);
    if (both) text(name, '#4A4C4E', 0, (a, b) => [p(a, b)[0] - nx * 0.1, p(a, b)[1], p(a, b)[2] - nz * 0.1], [-nx, 0, -nz]);
    return w;
  }
  const signOn = (name, hex, e, at0, y, h, glow, o = 0.2) => sign(name, hex, e.x + e.tx * at0 + e.nx * o, y, e.z + e.tz * at0 + e.nz * o, e.nx, e.nz, h, glow);
  // height of the street or deck at (x, z) if it is near the researched one
  const floor = (x, z, want) => { const y = ctx.ground.surfaceAt(x, z); return Math.abs(y - want) < 1.6 ? y : want; };
  // The decks end at the mapped outlines. Where my wall stands behind that line, a floor of mine closes the slot, so
  // nobody falls in: pieces of 6 m along edge e out to the deck. Calls piece(edge, y) for each, for doors on that level.
  function apron(e, want, piece, max = 9, tol = 1.6) {
    const n = Math.max(1, Math.round(e.L / 6)), W = typeof want === 'function' ? want : () => want;
    const far = (d) => { for (let o = 0.3; o < max; o += 0.3) { const y = ctx.ground.surfaceAt(e.x + e.tx * d + e.nx * o, e.z + e.tz * d + e.nz * o); if (Math.abs(y - W(d)) < tol) return [o, y]; } return [0, W(d)]; };
    for (let i = 0; i < n; i++) {
      const a = e.L * i / n, b = e.L * (i + 1) / n, p = far(a + 0.2), q = far(b - 0.2), y = (p[1] + q[1]) / 2 + 0.02, d = Math.max(p[0], q[0]);
      if (d > 0.4) { const u = on(e, a, b, -0.1), w = d * 0.3, v = on(e, i ? a : -w, i < n - 1 ? b : e.L + w, d + 0.8), c = ccw([u.x, u.z, u.x1, u.z1, v.x1, v.z1, v.x, v.z]); slab(c, y - 0.4, y, [K.PANEL, '#B7AFA3', 1.5]); solid(c, y, y - 0.4, 'sill'); }
      if (piece) piece(on(e, a, b), y);
    }
  }
  const bollard = (x, z, want, hex = '#C2B49A') => { const y = floor(x, z, want); k.style(K.PLAIN, hex); k.box(circle(x, z, 0.3, 6), y - 0.2, y + 0.95); ctx.collide.addCircle(x, z, 0.32, { top: y + 0.95, bottom: y - 0.3, id: `${key}:p`, walkable: false }); };
  // two meshes: far culls the thin one away by size on its own
  function done(...extra) {
    const g = new THREE.Group();
    for (const [q, n, cast] of [[k, 'mass', true], [t, 'signs', false], ...extra]) { const m = q.mesh(`${key} ${n}`); m.material = material(ctx); g.add(m); if (cast) ctx.castShadow(m); }
    return g;
  }
  return { ctx, k, t, at, R, edges, face, relief, walls, top, solid, blk, on, slab, post, bar, sheet, text, sign, signOn, floor, apron, bollard, done, rest: async () => { if (ctx.due()) await ctx.rest(); } };
}
const { PLAIN, ROOF, SEAM, PANEL, RIB, LIT, LED, SHINGLE, LAWN, WATER, GROOVE, HEDGE, DOOR, CONCRETE } = K;

// ------------------------------------------------------------------ State Farm Arena
// Roof heights: cubics in X = (x - 90) / 50, Z = (z - 1930) / 50, terms X^i Z^j for i = 0..3, j = 0..3 - i.
const cubic = (c) => (x, z) => { const X = (x - 90) / 50, Z = (z - 1930) / 50; let s = 0, m = 0; for (let i = 0; i < 4; i++) for (let j = 0; j < 4 - i; j++) s += c[m++] * X ** i * Z ** j; return s; };
const MAIN = cubic([70.629, -1.6662, -1.9242, -0.0039, 1.9095, 4.1212, -0.1038, -2.1199, -0.0327, -0.1025]);
const SOUTH = cubic([60.5869, 4.4527, -2.6066, 0.4312, 13.8001, -6.1068, 1.7464, -11.1463, 1.9089, 0.5027]);
const EAST = cubic([59.192, -9.4202, -3.1096, 0.3171, 7.2262, 9.8849, 2.8752, 0.3528, -2.0339, -3.7948]);
const LIP = cubic([35.5012, 41.6259, -25.3227, 5.1303, 26.417, -26.2936, 8.411, -12.0335, 3.0743, -0.0208]);

async function arena(B) {
  const { k, t, R, face, walls, top, solid, slab, post, bar, sheet, text, sign, on, edges, rest } = B;
  const GLASSY = [G.ARENA, '#8E979B'], METAL = '#B9BCBB', BEIGE = [PANEL, '#C9BDB1', 1.22], FASCIA = [PLAIN, '#C3C6C5'], SOFFIT = [PANEL, '#A9ABAA', 1.5];
  // The street front: s metres along COP Drive from its west end, o metres in from the roof edge.
  const T = [0.9252, -0.3795], N = [-0.3795, -0.9252], at = (s, o) => [82.5 + T[0] * s + N[0] * o, 2016.4 + T[1] * s + N[1] * o], out = [0.3795, 0.9252];
  const back = (s) => 8.5 + 0.055 * s, street = (s) => 41.85 - 0.0145 * s;

  // body up to the flat roof; the south front is glass, set back under the lip
  const front = [0, 18, 36, 54, 72, 89.5].map((s) => at(s, back(s)));
  const body = R([15.4, 1856.9, 12.3, 1974.1, 45.2, 1975.2, 62.8, 2001.6, 70.5, 2003, 72, 2009.5, ...front.flat(), 159.9, 1958.9, 162.1, 1861.8, 162.3, 1851.2, 130.8, 1864.8, 131.2, 1859.1, 99.3, 1858.5, 93.8, 1853.5, 87.6, 1858.3]);
  const isGlass = (e) => e.nz > 0.4 && e.x + e.x1 > 95 && e.z + e.z1 > 3900;
  walls(body, 27, 57, (e) => (isGlass(e) ? null : BEIGE));
  for (const e of edges(body)) if (isGlass(e)) { face(e, 27, 40.6, [CONCRETE, '#B5ADA2', 1.5]); face(e, 40.6, e.x + e.x1 > 155 ? [LIP(e.x, e.z), LIP(e.x1, e.z1)].map((y) => Math.max(y, 50)) : [59.5, 59.5], GLASSY); }
  walls(R([15.4, 1856.9, 12.3, 1974.1, 45.2, 1975.2, 60, 1997.4, 160, 1925, 162.1, 1861.8, 162.3, 1851.2, 130.8, 1864.8, 131.2, 1859.1, 99.3, 1858.5, 93.8, 1853.5, 87.6, 1858.3]), 57, 59, (e) => (e.x1 > 60 && e.z + e.z1 > 3900 ? null : BEIGE));
  top('15.4,1856.9 12.3,1974.1 45.2,1975.2 60,1997.4 90,1960 100,1858.5 93.8,1853.5 87.6,1858.3', 59, [ROOF, '#DAD9D4']);
  top('100,1858.5 131.2,1859.1 130.8,1864.8 162.3,1851.2 162.1,1861.8 150,1880 100,1880', 59, [ROOF, '#DAD9D4']);
  solid(body, 59, 27, 'arena');
  // the walk behind the letters, up to the glass
  [[72, 2009.5], ...front].forEach(([x, z], i, F) => { if (i > 5) return; const [x1, z1] = F[i + 1], L = Math.hypot(x1 - x, z1 - z), tx = (x1 - x) / L, tz = (z1 - z) / L; B.apron({ x, z, x1, z1, L, tx, tz, nx: -tz, nz: tx }, (d) => (i ? street(18 * i - 18 + d) : 41.8), null, 14, 0.5); });
  // main roof: straight along its seams (north-west to south-east), curved across them
  const main = (a, b, o = 0) => { const x = 92.5 + 60.5 * a - 77 * b, z = 1853 + 68 * a + 76 * b - 1 * a * b; return [x - 11 * a * b, MAIN(x - 11 * a * b, z + 8 * a * b) + o, z + 8 * a * b]; };
  sheet(main, 2, 16, 1.5, (a, b) => [108 * b, 91 * a], [SEAM, METAL, 1.1], SOFFIT, FASCIA);
  const rim = (a0, b0, a1, b1, n, low, st) => { for (let i = 0; i < n; i++) { const p = main(a0 + (a1 - a0) * i / n, b0 + (b1 - b0) * i / n), q = main(a0 + (a1 - a0) * (i + 1) / n, b0 + (b1 - b0) * (i + 1) / n); const L = Math.hypot(q[0] - p[0], q[2] - p[2]); face({ i, x: p[0], z: p[2], x1: q[0], z1: q[2], L, nx: (q[2] - p[2]) / L, nz: (p[0] - q[0]) / L }, low, [p[1] - 1.4, q[1] - 1.4], st); } };
  rim(0.02, 0.97, 0.02, 0.03, 8, 58.5, BEIGE);          // north-west
  rim(0.02, 0.02, 0.98, 0.02, 4, 57, BEIGE);            // north-east
  rim(0.98, 0.02, 0.98, 0.98, 8, 57, GLASSY);           // south-east: clerestory over the second roof
  rim(0.98, 0.98, 0.02, 0.98, 6, 57, GLASSY);           // south-west
  await rest();
  // second roof, one metal sheet from the south front round to the east side
  const S = [-6, 2, 14, 26, 38, 50, 62, 74, 84, 89.5];
  const south = (a, b) => {
    const i = Math.round(a * 9), s = S[i], p = i ? at(s, back(s) - 1.2) : [72.2, 2012.6], m = i === 9 ? [160.6, 1921] : i ? [66 + 87 * (s / 86), 2003.5 - 82 * (s / 86) - 1.5] : [71.5, 1997.5];
    const x = p[0] + (m[0] - p[0]) * b, z = p[1] + (m[1] - p[1]) * b; return [x, Math.max(SOUTH(x, z), 57.5), z];
  };
  sheet(south, 9, 4, 0.9, (a, b) => [S[Math.round(a * 9)], 50 * b], [SEAM, METAL, 1.1], SOFFIT, FASCIA);
  const east = (a, b) => { const x = 113 + 49 * a + (153 + 7.6 * a - 113 - 49 * a) * b, z = 1873.5 - 21.5 * a + (1921 - 1873.5 + 21.5 * a) * b; return [x, EAST(x, z), z]; };
  sheet(east, 3, 5, 0.9, (a, b) => [49 * a, 60 * b], [SEAM, METAL, 1.1], null, FASCIA);
  const wall = (p, q, y0, y1, st) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); face({ i: 1, x: p[0], z: p[1], x1: q[0], z1: q[1], L, nx: (q[1] - p[1]) / L, nz: (p[0] - q[0]) / L }, y0, y1, st); };
  wall([160.3, 1851.5], [160.3, 1921], 57, [EAST(160, 1853) - 0.5, EAST(160, 1921) - 0.5], BEIGE);
  wall([160.3, 1921], [160, 1970], 57, [SOUTH(160, 1921) - 0.5, SOUTH(160, 1970) - 0.5], BEIGE);
  wall([114, 1874], [161, 1853], 57, [EAST(114, 1874) - 0.5, EAST(161, 1853) - 0.5], BEIGE);
  // lip roof over the letters
  const lip = (a, b) => { const s = 93 * a, [x, z] = at(s, (back(s) + 0.6) * b); return [x, LIP(x, z), z]; };
  sheet(lip, 12, 2, 1.3, (a, b) => [93 * a, 10 * b], [SEAM, METAL, 1.1], SOFFIT, FASCIA);
  // clerestory between the two roofs
  for (let i = 1; i < 9; i++) { const p = at(S[i], back(S[i])), q = at(S[i + 1], back(S[i + 1])); wall(q, p, [LIP(...q) - 1, LIP(...p) - 1], [SOUTH(...q) - 0.8, SOUTH(...p) - 0.8], GLASSY); }
  await rest();

  // A T L A N T A: white-grey steel boxes, each a quadrilateral [foot left, foot right, head right, head left] in (s, y)
  const under = (s) => LIP(...at(s, 2.2)) - 1.25, g0 = (s) => street(s) + 0.1;
  const P = (s, y, o) => { const [x, z] = at(s, 2.2 + o); return [x, y, z]; };
  const member = (c, w, foot) => {
    const L = Math.hypot(c[3][0] - c[0][0], c[3][1] - c[0][1]), uv = [[0, 0], [w, 0], [w, L], [0, L]];
    k.style(GROOVE, '#C7CBCD', w);
    k.quad(c.map(([s, y]) => P(s, y, -0.5)), [out[0], 0, out[1]], uv); k.quad(c.map(([s, y]) => P(s, y, 0.5)), [N[0], 0, N[1]], uv);
    k.style(PLAIN, '#B4B8BA');
    const mid = [(c[0][0] + c[2][0]) / 2, (c[0][1] + c[2][1]) / 2];
    for (let i = 0; i < 4; i++) {
      const a = c[i], b = c[(i + 1) % 4]; let m = [b[1] - a[1], a[0] - b[0]]; const l = Math.hypot(...m); if (l < 0.01) continue;
      if (m[0] * (a[0] - mid[0]) + m[1] * (a[1] - mid[1]) < 0) m = [-m[0], -m[1]];
      k.quad([P(a[0], a[1], -0.5), P(b[0], b[1], -0.5), P(b[0], b[1], 0.5), P(a[0], a[1], 0.5)], [T[0] * m[0] / l, m[1] / l, T[1] * m[0] / l], uv);
    }
    if (foot) { const s = c[0][0], s1 = c[1][0], k2 = 2.3 / (c[3][1] - c[0][1]), d = (c[3][0] - c[0][0]) * k2, p = at(Math.min(s, s + d), 1.6), q = at(Math.max(s1, s1 + d), 1.6), q2 = at(Math.max(s1, s1 + d), 2.8), p2 = at(Math.min(s, s + d), 2.8); solid([...p, ...q, ...q2, ...p2], c[0][1] + 2.3, c[0][1] - 1, 'letter', false); }
  };
  const leg = (s0, s1, w = 1.7) => member([[s0, g0(s0)], [s0 + w, g0(s0)], [s1 + w, under(s1 + w / 2)], [s1, under(s1 + w / 2)]], w, true);
  const beamTop = (a, b, h = 1.7) => member([[a, under(a)], [a, under(a) - h], [b, under(b) - h], [b, under(b)]], h);
  const beamLow = (a, b, h = 1.5) => member([[a, g0(a) + h], [a, g0(a) - 0.3], [b, g0(b) - 0.3], [b, g0(b) + h]], h);
  const A = (a, m, b) => { leg(a, m - 1.5); leg(b, m + 0.1); };
  A(0.6, 8.2, 13.6);                                                         // A
  leg(16.2, 16.2); beamTop(17.9, 27.6); leg(27.6, 27.6); beamLow(29.3, 35.2);  // T and L
  A(34.2, 41.6, 46.6);                                                       // A
  leg(49.6, 49.6); member([[60.2, g0(60)], [62, g0(60)], [52.6, under(52)], [50.8, under(52)]], 1.8, true); leg(61.2, 61.2);   // N
  beamTop(62.9, 71.4); leg(71.4, 71.4); beamLow(73.1, 78.6, 1.2);             // T
  A(78, 84, 89.6);                                                           // A
  for (const s of [9, 44, 84.6]) { const y = g0(s) + 5; if (s > 80) member([[s - 2.6, y - 1.4], [s + 2.8, y - 1.4], [s + 2.2, y - 0.5], [s - 2, y - 0.5]], 0.9); }
  // gates behind the letters, under black fascias
  for (const [s, w, name] of [[20.2, 7.6, 'GATE 2'], [54, 7.6, 'GATE 2'], [79.6, 9.5, 'GATE 2']]) {
    const p = at(s, back(s) - 0.35), q = at(s + w, back(s + w) - 0.35), y = street(s + w / 2), e = { x: p[0], z: p[1], x1: q[0], z1: q[1], L: w, nx: out[0], nz: out[1] };
    face(e, y, y + 2.4, [DOOR, '#1B1D1F'], t); face(e, y + 2.4, y + 3.4, [PLAIN, '#17181A'], t);
    if (name) sign(name, '#E8E8E4', (p[0] + q[0]) / 2 + out[0] * 0.1, y + 2.65, (p[1] + q[1]) / 2 + out[1] * 0.1, ...out, 0.5);
  }
  // the freestanding name on the lip roof, and the one painted on the main roof
  const ny = 60.6, w1 = B.at['State Farm'].k * 2.9, w2 = B.at.ARENA.k * 2.2, mid = (s, o) => at(s, o);
  { const [x, z] = mid(15 + w1 / 2, 1.1), [x2, z2] = mid(15.8 + w1 + w2 / 2, 1.1);
    sign('State Farm', '#C8102E', x, ny, z, ...out, 2.9, 1.2, true); sign('ARENA', '#8C9093', x2, ny, z2, ...out, 2.2, 0.9, true);
    for (let s = 15.5; s < 16 + w1 + w2; s += 3) { const q = at(s, 1.3); bar([q[0], LIP(...q), q[1]], [q[0], ny + 1.6, q[1]], 0.12, [PLAIN, '#8E9294']); } }
  const roofText = (name, hex, a0, b0, len) => { const h = len / B.at[name].k; text(name, hex, 0.5, (a, b) => main((a0 + len * a) / 91, (b0 - h * b) / 108, 0.25), [0, 1, 0], 3); };
  roofText('State Farm', '#C8102E', 20.5, 45.2, 50); roofText('ARENA', '#6D7174', 31.5, 55.7, 28);
  await rest();

  // west side: a big square window, three small blue triangles, the red banner on the glass under the prow
  const west = edges(body);
  for (const e of west) {
    if (e.nx < -0.9 && e.L > 60) {
      face(on(e, e.L * 0.28, e.L * 0.28 + 18), 41, 52, [G.ARENA, '#4B565C'], t);
      for (const s of [0.12, 0.42, 0.72]) { const q = on(e, e.L * s, e.L * s + 2.4, 0.14); t.style(PLAIN, '#274C7A'); t.quad([[q.x, 53.6, q.z], [q.x1, 53.6, q.z1], [(q.x + q.x1) / 2, 55.6, (q.z + q.z1) / 2], [(q.x + q.x1) / 2, 55.6, (q.z + q.z1) / 2]], [e.nx, 0, e.nz], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
      face(on(e, e.L * 0.3, e.L * 0.3 + 15.2, 0.2), 37, 39.4, [DOOR, '#2A2D2F'], t);
    }
    if (e.L > 28 && e.nz > 0.4 && e.nx < -0.5) face(on(e, 3, 7), 45, 55, [PLAIN, '#B3202C'], t);
    if (e.nz < -0.95 && e.L > 30 && e.x > 90) { slab([e.x, e.z, e.x1, e.z1, e.x1, e.z1 - 5, e.x, e.z - 5], 42.4, 43, FASCIA); face(on(e, 8, 23.2), 37, 39.4, [DOOR, '#2A2D2F'], t); B.signOn('GATE 6', '#2A2D2F', e, 15.6, 40, 0.7, 0); }
  }
  // the walk in front: white rails between the gates, round concrete bollards at the kerb
  for (const [a, b] of [[30, 34], [63, 71], [2, 13]]) for (const h of [0.5, 1.05]) bar([...P(a, street(a) + h, -1.4)], [...P(b, street(b) + h, -1.4)], 0.07, [PLAIN, '#E4E4E0']);
  for (const [a, b] of [[30, 34], [63, 71], [2, 13]]) for (let s = a; s <= b; s += 2) bar(P(s, street(s) - 0.1, -1.4), P(s, street(s) + 1.05, -1.4), 0.07, [PLAIN, '#E4E4E0']);
  for (let s = 3; s < 92; s += 4.4) B.bollard(...at(s, -4.2), street(s));
}

// ------------------------------------------------------------------ The CTR and the Omni
async function ctr(B) {
  const { k, t, R, face, relief, top, solid, blk, slab, bar, sign, signOn, on, edges, post, rest } = B;
  const CONC = '#B9AFA2', wall = [CONCRETE, CONC, 3.55], roof = [ROOF, '#A9A296'], dark = [G.CURTAIN, '#23262A', 36.5];
  // Concrete wings (roof 91.3) round a black glass core (98.5). Long outer faces have windows; their ends stay blank.
  const wing = (r, y0, pick) => { blk(r, y0, 91.3, () => null, roof); for (const e of edges(R(r))) {
    const w = e.L > 11 && pick(e);
    if (!w) { face(e, y0, 91.3, wall); continue; }
    const m = 2.4, d = w === G.BALCONY ? 1.2 : 0.55, lo = Math.max(y0, 41.5);   // blank corners and parapet stand out with the slabs
    relief(on(e, m, e.L - m, -d), lo, 88.6, [w, CONC, 49.9 - 3.55 * 3], d); face(on(e, m, e.L - m, 0), y0, lo, wall); face(on(e, 0, e.L, 0), 88.6, 91.3, wall);
    for (const [a, b] of [[0, m], [e.L - m, e.L]]) face(on(e, a, b, 0), y0, 88.6, wall);
    for (const [a, n] of [[m, 1], [e.L - m, -1]]) { const x = e.x + e.tx * a, z = e.z + e.tz * a; face({ x, z, x1: x - e.nx * d, z1: z - e.nz * d, L: d, nx: e.tx * n, nz: e.tz * n }, lo, 88.6, wall); }
  } };
  const SE = (e) => e.nx > 0.4 && e.nz > 0.4, NW = (e) => e.nx < -0.4 && e.nz < -0.4, NE = (e) => e.nx > 0.4 && e.nz < -0.4;
  blk('231,1800 282,1800 284,1812 291,1824 283,1834 257,1837 242,1860 262,1864 242,1887 256,1901 243,1902 226,1887 200,1912 194,1921 194,1871 213,1858 221,1850 233,1838', 30, 98.5, dark, [ROOF, '#6E6A64']);
  wing('166,1861 222,1800.5 233,1810 233,1838 221,1850 213,1858 200,1868 171,1868', 30, (e) => NW(e) && G.OFFICE);
  wing('223.4,1789.5 236,1774 243,1778.5 249,1774 256,1779 262,1775 270,1779.5 277,1775 282,1779 297,1798 285,1811 282,1800 231,1800', 30, (e) => (NE(e) || NW(e)) && G.BALCONY);
  wing('257,1837 283,1834 291,1824 285,1811 297,1798 309,1825 302,1831 308,1838 290,1857 282,1861 269,1851 260,1858 246,1844', 30, (e) => (e.nx > 0.5 && e.x > 280) && G.BALCONY);
  wing('262,1864 282,1861 290,1857 301,1870 261,1908 256,1901 242,1887', 30, (e) => (SE(e) || (NE(e) && e.x > 285)) && G.OFFICE);
  wing('200,1912 226,1887 243,1902 243,1913 202,1951 195,1944 196,1921', 30, (e) => SE(e) && G.OFFICE);
  for (const [r, y] of [['184,1847 207,1826 214,1834 191,1856', 98.4], ['232,1785 263,1786 263,1795 237,1795', 94.8], ['208,1923 214,1917 219,1924 213,1930', 95], ['284,1876 294,1866 298,1871 288,1882', 96.2]]) blk(r, 91.3, y, [RIB, '#9C9488', 0.6], roof, false);
  await rest();
  // the west side: the black glass comes down in ten steps, between two low concrete corners
  const steps = [[164.5, 57.4], [168, 61.9], [171, 66.6], [174, 71.2], [177.5, 75.7], [181, 80.3], [184, 84.9], [187, 89.4], [190, 94.1]];
  steps.forEach(([x, y], i) => {
    const x1 = steps[i + 1]?.[0] ?? 194, za = 1871 + (194 - x) * 0.9, zb = 1921 + (194 - x) * 0.85, y0 = i ? steps[i - 1][1] : 49.8;
    face({ i, x, z: za, x1: x, z1: zb, L: zb - za, nx: -1, nz: 0 }, y0, y, [G.CURTAIN, '#3A3F44']);
    for (const [z, n] of [[za, -1], [zb, 1]]) face({ x, z, x1: 194, z1: z, L: 194 - x, nx: 0, nz: n }, y0, y, dark);
    top([x, za, x1, za, x1, zb, x, zb], y, [PANEL, '#4A5158', 1.5]);
  });
  blk('186,1871 194,1871 194,1886 178,1886 170,1893 166,1893 166,1871', 49.8, 68.3, wall, [PANEL, '#4A5158', 1.5], false);
  blk('194,1921 194,1945 182,1945 182,1932', 49.8, 67.3, wall, [PANEL, '#4A5158', 1.5], false);
  blk('168,1939 180,1933 189,1945 189,1953 168,1953', 49.8, 56.5, wall, roof, false);
  // base ledges (49.8): stone over shop fronts
  const base = (r, w = wall) => blk(r, 30, 49.8, w, [ROOF, '#A39C90']);
  base('162.3,1861.8 171,1868 194,1868 194,1952 189.8,1960 159.9,1958.9');
  base('162,1843 216,1797.5 222,1800.5 166,1861 162.3,1861.8');
  const se = R('202,1951 243,1913 243,1902 256,1901 261,1908 301,1870 304,1879 262,1920 259,1917 240,1935 243,1938 211,1958');
  base(se);
  for (const e of [...edges(R(se)), ...edges(R('162.3,1861.8 171,1868 194,1868 194,1952 189.8,1960 159.9,1958.9'))]) if (e.nz > 0.4 && e.z1 > 1945 && e.x < 212 && e.x1 < 212) B.apron(e, 37, null, 9, 0.6);
  { const c = '189.8,1959.5 194,1951 194,1942 203,1950.5 211,1957.5', y = B.floor(200, 1957, 36.8) + 0.02; slab(c, y - 0.4, y, [PANEL, '#B7AFA3', 1.5]); solid(c, y, y - 0.4, 'sill'); }   // the notch between the two bases
  blk('245.7,1772.4 259.8,1758.4 266.2,1757.1 280.3,1772.8 278,1778 256,1780 236,1780', 30, 49.7, wall, [ROOF, '#A39C90']);
  { const q = '218.9,1758.4 226.6,1750.9 245.7,1772.4 237.5,1777.3'; slab(q, 38.9, 42.3, [G.CURTAIN, '#4B4F52', 39.2], [ROOF, '#A39C90'], [PANEL, '#77726A', 1.5]); solid(q, 42.3, 38.9, 'link'); }   // over Andrew Young Boulevard
  // the corner of Marietta Street and COP Drive: a blue glass box over shops, a dark red band, a video wall above
  const box = R('297,1798.5 309,1811 316,1834 313,1857 296,1860 290,1857 308,1838 302,1831 309,1825');
  blk(box, 30, 49.8, (e) => (e.nx > 0.3 ? null : wall), [ROOF, '#A39C90']);
  for (const e of edges(box)) if (e.nx > 0.3) {
    const y = 34.9;
    face(e, 28, y, wall); face(e, y, y + 3.2, [G.SHOP, '#2E3134', y - 1]); face(on(e, 0, e.L, 0.3), y + 3.2, y + 4.4, [PLAIN, '#6E2A22']);
    face(e, y + 3.2, 48.6, [G.ARENA, '#33515F', y + 4.4]); face(on(e, 0, e.L, 0.25), 48.6, 49.9, [PLAIN, '#43474A']);
    if (e.L > 20) { slab([e.x, e.z, e.x1, e.z1, e.x1 + e.nx * 2.4, e.z1 + e.nz * 2.4, e.x + e.nx * 2.4, e.z + e.nz * 2.4], y + 2.9, y + 3.05, [PLAIN, '#5E8F8C']); face(on(e, 4, 15.4, 0.26), 50.4, 57, [LED, '#FFFFFF', 3], t); post((e.x + e.tx * 9.7), (e.z + e.tz * 9.7), 11.8, 0.4, 49.8, 57.3, [PLAIN, '#2A2C2E'], e.tx, e.tz); }
  }
  await rest();
  // south entrance: a bronze frame two storeys high with dark glass, in the notch between the two south wings
  for (const e of edges(se)) if (SE(e) && e.L > 24 && e.L < 28) {
    const m = e.L / 2, y = 37.65, p = on(e, m - 8.5, m + 8.5, 2.2), q = on(e, m - 8.5, m + 8.5, 0.3);
    slab([e.x + e.tx * (m - 10), e.z + e.tz * (m - 10), e.x + e.tx * (m + 10), e.z + e.tz * (m + 10), p.x1 + e.tx * 1.5, p.z1 + e.tz * 1.5, p.x - e.tx * 1.5, p.z - e.tz * 1.5], 47.2, 48.8, [PANEL, '#4E453B', 1.6]);
    for (const s of [m - 9.4, m + 9.4]) { const c = post(e.x + e.tx * s + e.nx, e.z + e.tz * s + e.nz, 1.4, 2.2, 30, 47.2, [PANEL, '#4E453B', 1.6], e.tx, e.tz); solid(c, 47.2, 30, 'frame'); }
    face(q, y + 2.6, 47.2, [G.ARENA, '#3A3D3E', y]); face(q, y, y + 2.4, [DOOR, '#4E453B'], t); face(q, y + 2.4, y + 2.6, [PLAIN, '#4E453B']);
    signOn('THE CTR', '#F0EEE8', e, m, 47.35, 1.2, 1.1, 2.35);
    // ATL, two storeys tall, stands on the walk
    const a = e.x + e.tx * (m + 1) + e.nx * 6, b = e.z + e.tz * (m + 1) + e.nz * 6, yy = B.floor(a, b, y), w = B.at.ATL.k * 3.6;
    for (let i = 0; i < 4; i++) sign('ATL', i ? '#9C1F2C' : '#D5303F', a - e.nx * i * 0.18, yy + 0.25, b - e.nz * i * 0.18, e.nx, e.nz, 3.6, i ? 0.2 : 0.9, i === 3);
    solid(post(a - e.nx * 0.27, b - e.nz * 0.27, w + 0.4, 1.1, yy - 0.3, yy + 0.25, [PLAIN, '#8E8B86'], e.tx, e.tz), yy + 3.8, yy - 0.3, 'atl', false);
  }
  for (const e of edges(R('297,1798 309,1825 302,1831 290,1820'))) if (NE(e)) { const q = { ...e, x: 309, z: 1825 }; signOn('OMNI HOTEL', '#2C2E30', e, e.L - 8, 84, 1.7, 0.5, 0.6); }

  // ---- the Omni: podium, and a tall white grid over blue glass
  const stone = [CONCRETE, '#C9C2B6', 3], low = R('250.1,1703.5 249.7,1700.9 241.1,1688.5 230.6,1678.3 227.5,1676.6 220.9,1675.5 218.7,1672.8 173.3,1715.2 198.2,1748.7 247,1702.5');
  blk(low, 24, 53, (e) => (e.L > 12 ? [G.OMNI, '#CFC9BE', 36.4] : stone), roof);
  blk('218.7,1672.8 173.3,1715.2 180.5,1723 226,1681', 53, 56.8, stone, roof, false);
  const omni = (r, y) => { blk(r, 24, y, () => null, roof); for (const e of edges(R(r))) { face(e, 24, 36.4, stone); relief(e, 36.4, y - 3, [G.OMNI, '#DDDDD9', 36.5], 0.3); face(e, y - 3, y, [G.CURTAIN, '#9FB6C4', y - 3]); } };
  omni('226.6,1750.9 218.9,1758.4 208.5,1766.4 201.8,1757.6 198.2,1748.7 214,1733.8', 125.2);
  omni('214,1733.8 247,1702.5 250.1,1703.5 233,1719.5 219.6,1739', 123.4);
  omni('219.6,1739 233,1719.5 250.1,1703.5 252.6,1705 253.1,1706.5 252.8,1709.9 258.1,1719.7 226.6,1750.9', 118);
  for (const e of edges(R('219.6,1739 250,1703.5 258.1,1719.7 226.6,1750.9'))) if (SE(e)) signOn('OMNI HOTEL', '#F2F2EE', e, e.L - 13, 115.2, 2.1, 1.3, 0.35);
  face({ i: 3, x: 214, z: 1733.8, x1: 219.6, z1: 1739, L: 7.6, nx: 0.68, nz: -0.73 }, 118, 125.2, stone);

  // ---- the skywalk over COP Drive: a dark steel truss, then the stair box and the frames of the old walk on the car park
  const steel = [PLAIN, '#4A4844'];
  slab('189.2,1950 196.2,1950 196.2,2003 189.2,2003', 46.6, 47, steel); slab('189.2,1950 196.2,1950 196.2,2003 189.2,2003', 50.2, 50.6, steel);
  solid('189.2,1950 196.2,1950 196.2,2003 189.2,2003', 50.6, 46.6, 'skywalk');
  for (const x of [189.4, 196]) {
    for (let i = 0; i <= 10; i++) { const z = 1950 + 5.3 * i; bar([x, 46.8, z], [x, 50.4, z], 0.28, steel, k); if (i < 10) bar([x, i % 2 ? 50.3 : 46.9, z], [x, i % 2 ? 46.9 : 50.3, z + 5.3], 0.24, steel, k); }
    face({ i: 1, x: x + (x > 190 ? -0.4 : 0.4), z: 1950, x1: x + (x > 190 ? -0.4 : 0.4), z1: 2003, L: 53, nx: x > 190 ? 1 : -1, nz: 0 }, 47, 50.2, [G.CURTAIN, '#55585A', 47.4]);
  }
  slab('179,2006 190,1998 196.2,2003 196.2,2006 184,2014', 45.5, 46.1, [PLAIN, '#CFCDC6'], [ROOF, '#D9D8D2'], steel); for (const [x, z] of [[180.2, 2006], [190, 1999], [195.4, 2003.4], [195.4, 2005.6], [184.4, 2012.8]]) { bar([x, 28.9, z], [x, 45.6, z], 0.4, steel, k); B.ctx.collide.addCircle(x, z, 0.3, { top: 45, bottom: 28, id: 'dt_arena_district:stair', walkable: false }); }
  for (const [x0, z0, x1, z1] of [[186, 2012, 222, 2057], [227, 2062, 271, 2118]]) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 3.2), tx = (x1 - x0) / L, tz = (z1 - z0) / L;
    for (let i = 0; i <= n; i++) { const a = [x0 + tx * L * i / n, z0 + tz * L * i / n], b = [a[0] + tz * 3, a[1] - tx * 3]; for (const p of [a, b]) bar([p[0], 42.9, p[1]], [p[0], 45.6, p[1]], 0.12, steel); bar([a[0], 45.5, a[1]], [b[0], 45.5, b[1]], 0.12, steel); }
    for (const o of [0, 3]) bar([x0 + tz * o, 45.5, z0 - tx * o], [x1 + tz * o, 45.5, z1 - tx * o], 0.14, steel);
  }
}

// ------------------------------------------------------------------ Centennial Yards
async function yards(B) {
  const { k, t, R, face, relief, walls, top, solid, blk, slab, bar, post, signOn, on, edges, floor, rest } = B;
  const CHAR = '#3C4046', BRICK = [PANEL, '#4B4A4C', 0.9], COPPER = [PANEL, '#8A5A3C', 1.2], white = [ROOF, '#DEDDD8'], plain = [PLAIN, '#33363B'];
  // A podium: shops, a brick band, an open floor with round columns under a copper ceiling, another brick band.
  function podium(r, y0, y1, street) {
    const q = grow(r, -3), shop = street + 4.6, open = shop + 2.4, ceil = y1 - 4.4;
    walls(r, y0, street - 0.4, [CONCRETE, '#4A4B4D', 2.5]); walls(r, street - 0.4, shop, [G.SHOP, '#2B2D30', street - 0.4]);
    walls(r, shop, open, BRICK); top(r, open, [PLAIN, '#77736C']); walls(q, open, ceil, [G.SHOP, '#2B2D30', open]); top(r, ceil, COPPER, false); walls(r, ceil, y1, BRICK); top(r, y1, [ROOF, '#A5A19A']);
    k.along(r, 8, (x, z, e) => { k.style(PLAIN, '#B8B2A8'); k.walls(circle(x - e.tz * 1.4, z + e.tx * 1.4, 0.45, 8), open, ceil); });
    solid(r, y1, y0, 'podium');
  }
  // ---- Hotel Phoenix
  podium(R('-82,2180.7 -85.2,2187.9 -86.9,2193.2 -88,2198.4 -88.2,2203.2 -87,2206.7 -84.2,2208.5 -79.4,2209.1 -72.7,2208.8 -40.5,2209.4 -40.3,2202.6 -36.5,2202.9 -36.8,2180 -39.9,2180.2 -40.6,2156.3 -37.4,2151.7 -38.2,2123.8 -41.2,2121.3 -56.3,2139.3 -79.5,2176.1'), 27, 58, 42);
  const PH = R('-87.5,2181.5 -57.9,2136.5 -45.8,2134.8 -45.2,2154.3 -66.5,2180.4'), NWf = (e) => e.nx < -0.5 && e.L > 40;
  walls(PH, 58, 120, (e) => (NWf(e) ? [G.PHOENIX, CHAR, 58.5] : e.nx > 0.5 && e.nz > 0.4 ? [G.PHOENIX, '#4A4F55', 58.5] : [PANEL, CHAR, 3.35]));
  top(PH, 120, [ROOF, '#9C9A95']); solid(PH, 120, 58, 'phoenix'); top(PH, 58.02, COPPER, false);
  for (const e of edges(PH)) {
    if (NWf(e)) for (let y = 62; y < 118; y += 3.35) { const q = on(e, 2, e.L - 14, 1.7); slab([e.x + e.tx * 2, e.z + e.tz * 2, e.x + e.tx * (e.L - 14), e.z + e.tz * (e.L - 14), q.x1, q.z1, q.x, q.z], y - 0.18, y + 0.02, plain); face(on(e, 2, e.L - 14, 1.68), y, y + 1.05, [PLAIN, '#59646C'], t); }
    if (e.nx > 0.9) { face(on(e, 3, e.L - 2), 108, 118.6, [PANEL, CHAR, 3.35]); signOn('PHOENIX', '#F2F0EA', e, e.L / 2, 112.8, 1.9, 1.4, 0.2); }
    if (e.nz > 0.9 || (e.nx < 0.2 && e.nz > 0.4)) { face(on(e, 8, 11.2), 59, 119, [G.PHOENIX, '#2F5E86', 58.5], t); face(on(e, 14, 16.4), 59, 119, [G.CURTAIN, '#26292D', 58.5], t); }
    if (e.nx > 0.5 && e.nz > 0.4) for (const [a, b] of [[0, 1.6], [e.L - 1.6, e.L]]) face(on(e, a, b, 0.3), 58, 120, [PANEL, CHAR, 3.35]);
  }
  // roof garden and pool, two upright screens at the north tip, an orange-red one on the south side
  top('-78,2186 -56,2186 -56,2202 -78,2202', 58.12, [LAWN, '#5E8A3E']); top('-52,2184 -42,2184 -42,2203 -52,2203', 58.14, [WATER, '#3F9DBA']);
  for (const [x, z, nx, nz] of [[-42.5, 2120.6, 0.64, -0.77], [-48.8, 2128.3, -0.77, -0.64]]) { post(x, z, 7.4, 0.8, 41, 67, plain, nz, -nx); const e = { x: x - nz * 3.4 + nx * 0.5, z: z + nx * 3.4 + nz * 0.5, x1: x + nz * 3.4 + nx * 0.5, z1: z - nx * 3.4 + nz * 0.5, L: 6.8, nx, nz }; face(e, 42.5, 66.5, [LED, '#FFFFFF', x], t); }
  face({ x: -70, z: 2209.6, x1: -63, z1: 2209.6, L: 7, nx: 0, nz: 1 }, 47, 56, [LIT, '#E2401F', 1.2], t);
  await rest();
  // ---- The Mitchell
  B.apron({ x: -87, z: 2238.8, x1: -37.7, z1: 2238.8, L: 49.3, tx: 1, tz: 0, nx: 0, nz: -1 }, 42);
  podium(R('-87,2238.8 -87.1,2294.9 -42.4,2317.4 -42.3,2258.5 -37.7,2258.5 -37.7,2238.8'), 27, 50 + 3.4, 41.6);
  const MI = R('-93,2239.8 -48,2240.2 -49.3,2257.8 -67.2,2260.2 -71.1,2287.6 -75.9,2301.8 -91.5,2295.9');
  blk(MI, 55, 110, (e) => (e.L > 14 ? [G.MITCHELL, '#33363B', 55.3] : [PANEL, '#33363B', 3.2]), [ROOF, '#8F8C86']); top(MI, 55, COPPER, false);
  walls(grow(MI, -2.5), 53, 55, [G.SHOP, '#2B2D30', 50.6]);
  for (const e of edges(MI)) if (e.nx > 0.7 && e.L > 14) for (let y = 58.5; y < 109; y += 3.2) { const q = on(e, 1, e.L - 1, 1.7); slab([e.x + e.tx, e.z + e.tz, e.x1 - e.tx, e.z1 - e.tz, q.x1, q.z1, q.x, q.z], y - 0.18, y + 0.02, plain); face(on(e, 1, e.L - 1, 1.68), y, y + 1.05, [PLAIN, '#59646C'], t); }
  top('-62,2276 -47,2276 -47,2300 -62,2296', 53.5, [WATER, '#3F9DBA']);
  signOn('THE MITCHELL', '#F2F0EA', { x: -87, z: 2238.8, tx: 1, tz: 0, nx: 0, nz: -1 }, 20, 47, 1.1, 1.2);
  await rest();
  // ---- Cosm: ribbed metal over clear glass, a floating white roof with a red line of light, the white dome box behind
  const CO = R('8.1,2135.4 48.7,2133 50.9,2131.9 51.9,2130.1 50.2,2081 49.5,2078.6 48,2076.4 46,2075.2 43.6,2073.6 4.3,2076.8'), y = 42;
  walls(CO, 27, y, [CONCRETE, '#5A5B5D', 2.5]); walls(CO, y, 47, [G.SHOP, '#2B2E32', y - 0.1]); walls(grow(CO, 0.6), 47, 55.4, [RIB, '#33383D', 0.45]); top(grow(CO, 0.6), 47, [PANEL, '#6B6F72', 1.5], false); top(grow(CO, 0.6), 55.4, [PLAIN, '#55585A']);
  walls(grow(CO, -2.2), 55.4, 58.8, [G.SHOP, '#2B2E32', 54.6]); slab(grow(CO, 0.9), 58.8, 59.5, [PLAIN, '#2E3236'], white, COPPER);
  walls(grow(CO, 0.3), 58.55, 58.82, [LIT, '#FF2A20', 1.6]);
  blk('8,2135.4 40,2133.5 40,2105.5 6.3,2106', 27, 63.3, [PANEL, '#DAD8D2', 3], white, false); blk('10,2106 38,2104 37,2082 12,2083', 59.5, 62.6, [RIB, '#C8BCA6', 0.5], [ROOF, '#8B8882'], false);
  solid(CO, 59.5, 27, 'cosm');
  for (const e of edges(CO)) {
    if (e.nx > 0.9 && e.L > 20) { signOn('COSM', '#FFFFFF', e, e.L * 0.7, 50.4, 2.6, 1.4, 0.7); face(on(e, e.L * 0.42, e.L * 0.42 + 5.7, 0.06), y, y + 2.4, [DOOR, '#2B2E32'], t); }
    if (e.nz < -0.9 && e.L > 30) { signOn('COSM', '#FFFFFF', e, e.L * 0.82, 50.8, 1.8, 1.4, 0.7); face(on(e, 2, 13, 1.1), 48.6, 55, [LED, '#FFFFFF', 9], t); k.style(PLAIN, '#24272A'); }
  }
  // ---- the retail block
  const RE = R('74.2,2046.9 64.9,2054.7 65.3,2084.5 97.8,2123.2 126.9,2099.1 85.6,2050 80.4,2054.3'), tip = (e) => e.z + e.z1 < 4115 && e.L < 16;
  walls(RE, 27, 42, [CONCRETE, '#7D786F', 2.5]);
  walls(RE, 42, 46.6, (e) => [G.SHOP, tip(e) ? '#202326' : '#A79A8C', 41.8]); for (const e of edges(RE)) if (tip(e)) face(e, 46.6, 55.2, [G.CURTAIN, '#202326', 46.8]); else relief(e, 46.6, 55.2, [G.RETAIL, '#A79A8C', 47], 0.35); walls(grow(RE, 0.5), 55.2, 56.4, [PLAIN, '#2C2F32']);
  k.style(...white); k.cap(RE, 56.2, true, [[85, 2078, 93, 2072, 101, 2081, 93, 2088]]); for (const e of edges(R('85,2078 93,2072 101,2081 93,2088'))) face({ ...e, nx: -e.nx, nz: -e.nz }, 51, 56.2, [PLAIN, '#5B5D5F']); top('85,2078 93,2072 101,2081 93,2088', 51, [ROOF, '#77746E']);
  solid(RE, 56.4, 27, 'retail');
  for (const e of edges(RE)) {
    if (tip(e) && e.nx < -0.4) { face(on(e, 1, e.L - 1, 0.35), 48.2, 55, [LED, '#FFFFFF', 5], t); slab([e.x, e.z, e.x1, e.z1, e.x1 + e.nx * 3, e.z1 + e.nz * 3, e.x + e.nx * 3, e.z + e.nz * 3], 46.2, 46.6, [PLAIN, '#E6E6E2']); }
    if (e.nx < -0.95) { signOn('SHAKE SHACK', '#F4F4F0', e, e.L * 0.4, 45.7, 0.95, 1.3, 0.35); }
    if (e.nx < -0.5 && e.nz > 0.4) { signOn('THE IRISH EXIT', '#F4F4F0', e, 16, 45.7, 0.95, 1.3, 0.35); signOn('CENTENNIAL YARDS', '#F4F4F0', e, e.L * 0.6, 53.2, 1.1, 1.3, 0.35); }
    if (e.L > 25) for (const s of [0.2, 0.5, 0.8]) face(on(e, e.L * s, e.L * s + 1.9, 0.06), 42, 44.4, [DOOR, '#2C2F32'], t);
  }
  await rest();
  // ---- Live Nation's hall: the shell is closed, the shops are not finished
  const LN = R('10.1,2154.1 12.2,2206.1 98.6,2202.6 96.5,2150.6'), up = R('14,2158 15.8,2202 80,2199.4 78.2,2155.4'), hoard = [PANEL, '#8F2A2C', 2.4];
  walls(LN, 27, y, [CONCRETE, '#7D7A74', 2.5]); walls(LN, y, 46.5, [PLAIN, '#2A2B2D']); walls(LN, 46.5, 55.5, [PANEL, '#D9C2B2', 1.5]); top(LN, 55.5, white); blk(up, 55.5, 69, [SHINGLE, '#2A2A2B'], [ROOF, '#6F6D69'], false); solid(LN, 69, 27, 'hall');
  walls(grow(LN, 0.6), y, y + 2.4, hoard);
  // ---- Virgin: two slabs in a V round a black lift tower, blue glass behind white fins, low shops to the south-east
  const VI = R('135.8,2110.8 111.3,2132 115.3,2195 167.1,2149.1'), sides = [R('111.3,2132 129.4,2131 132,2180.2 115.3,2195'), R('135.8,2110.8 167.1,2149.1 153.4,2161.2 122,2122.8')];
  walls(VI, 27, y, [CONCRETE, '#7D7A74', 2.5]); walls(VI, y, 46.5, [G.SHOP, '#2B2D30', y]); walls(VI, 46.5, 50, [PLAIN, '#2E3033']); top(VI, 50, [ROOF, '#A5A19A']); solid(VI, 50, 27, 'virgin'); walls(grow(VI, 0.6), y, y + 2.4, hoard);
  sides.forEach((r, i) => {
    walls(r, 50, 52.6, [G.SHOP, '#2B2D30', 49.4]); top(r, 52.6, COPPER, false); walls(r, 52.6, 88 + i * 0.1, [G.VIRGIN, '#4E5257', 52.8]); top(r, 88 + i * 0.1, [ROOF, '#A5A19A']); solid(r, 88, 50, `slab${i}`);
    for (const e of edges(r)) { const n = Math.round(e.L / 6.4); for (let j = 0; j <= n; j++) { const p = on(e, e.L * j / n - 0.25, e.L * j / n + 0.25, 0.4); k.style(PLAIN, '#E9E9E5'); k.beam([(p.x + p.x1) / 2, 52.6, (p.z + p.z1) / 2], [(p.x + p.x1) / 2, 87.6, (p.z + p.z1) / 2], 0.5); } for (let yy = 59.3; yy < 88; yy += 6.7) face(on(e, 0, e.L, 0.45), yy, yy + 0.4, [PLAIN, '#E9E9E5']); }
  });
  blk('124,2126 133,2126 139,2136 133,2142 124,2142', 50, 91.5, [RIB, '#1E2022', 0.7], [ROOF, '#55534F'], false); B.sign('VIRGIN HOTELS', '#E03A3A', 136.2, 86.5, 2139.2, 0.707, 0.707, 0.8, 1.5);
  // one tower crane over the last site
  const red = [PLAIN, '#B5242B'], cx = 105.5, cz = 2181, hy = 121;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bar([cx + a, 26, cz + b], [cx + a, hy, cz + b], 0.22, red);
  for (let q = 28, i = 0; q < hy - 4; q += 4, i++) { const s = i % 2 ? 1 : -1; for (const o of [-1, 1]) { bar([cx - s, q, cz + o], [cx + s, q + 4, cz + o], 0.12, red); bar([cx + o, q, cz - s], [cx + o, q + 4, cz + s], 0.12, red); } }
  for (const z of [-0.8, 0.8]) bar([cx - 48, hy, cz + z - 20], [cx + 16, hy, cz + z + 6.7], 0.3, red); bar([cx - 46, hy + 1.6, cz - 19.2], [cx, hy + 1.6, cz], 0.26, red); bar([cx, hy, cz], [cx, hy + 7, cz], 0.6, red); bar([cx, hy + 7, cz], [cx - 34, hy + 1.6, cz - 14.2], 0.1, red); bar([cx, hy + 7, cz], [cx + 14, hy, cz + 5.8], 0.1, red); post(cx + 14, cz + 5.8, 3, 2, hy - 3, hy, [PLAIN, '#8F8D88']);
  await rest();
  B.ctx.treeless.push(new Float32Array([4, 2072, 64, 2050, 76, 2040, 170, 2110, 170, 2150, 112, 2200, 8, 2212]));
  // ---- the plaza between Cosm and the shops: raised round beds, benches, black lamp posts
  for (const [x, z, r] of [[57.5, 2092, 2.6], [58, 2106, 3], [62, 2121, 3.2], [72, 2112, 2.4], [84, 2132, 3], [58, 2140, 2.6]]) {
    const g = floor(x, z, y), c = circle(x, z, r, 14); k.style(PLAIN, '#9A9C9D'); k.walls(c, g - 0.3, g + 0.5); k.cap(c, g + 0.5); k.style(HEDGE, '#54753A'); k.loft(grow(c, -0.3), g + 0.5, grow(c, -0.8), g + 1.2); k.cap(grow(c, -0.8), g + 1.2); solid(c, g + 1.2, g - 0.3, 'bed', false);
  }
  for (const [x, z] of [[56, 2085], [63, 2099], [56, 2114], [67, 2128], [78, 2121], [92, 2140], [60, 2147]]) { const g = floor(x, z, y); bar([x, g - 0.2, z], [x, g + 4, z], 0.14, [PLAIN, '#1B1C1E']); t.style(LIT, '#FFDDB0', 1.6); t.box(circle(x, z, 0.28, 6), g + 4, g + 4.25); B.ctx.collide.addCircle(x, z, 0.12, { top: g + 4, bottom: g - 0.3, id: 'dt_arena_district:lamp', walkable: false }); }
  for (const [x, z] of [[61, 2092], [66, 2108], [70, 2121], [88, 2138]]) { const g = floor(x, z, y); post(x, z, 2, 0.5, g - 0.1, g + 0.45, [PLAIN, '#8B6A48'], 0.6, 0.8); }
}

// ------------------------------------------------------------------ the plaza west of State Farm Drive
// The long white canopy (aerials of 2024 and 2026; not yet there in the lidar of 2019): open sides, both long edges cut in
// scallops of 6.6 m. Its height, about 6.3 m, comes from its shadow; the posts are an estimate. Beside it the white
// bays of the small car park (its asphalt is painted by ground.js), from the aerial.
function plaza(B) {
  const { k, t, sheet, solid } = B, y = (x, z) => B.ctx.ground.surfaceAt(x, z), BAYS = 16, white = [PLAIN, '#ECECE8'], UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const roof = (a, b) => { const w = 0.6 * Math.sin(Math.PI * ((a * BAYS) % 1)); return [-49.3 - w + (16 + 2 * w) * b, 44.9 + 0.7 * Math.sin(Math.PI * b), 1855 + 4.5 * b + 102.5 * a]; };
  sheet(roof, BAYS * 4, 2, 0.12, (a, b) => [102 * a, 16 * b], white, [PLAIN, '#C9CAC6'], white);
  for (let i = 0; i <= BAYS; i += 2) for (const b of [0.03, 0.97]) {
    const [x, h, z] = roof(i / BAYS, b), c = circle(x, z + (i ? i === BAYS ? -0.4 : 0 : 0.4), 0.14, 6), g = y(x, z);
    k.style(...white); k.walls(c, g - 0.2, h - 0.1); solid(c, h, g - 0.3, 'canopy', false);
  }
  const lot = (q, up) => q.map(([x, z]) => [x, y(x, z) + up, z]);
  t.style(PLAIN, '#D8D8D2');
  const line = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), a = (z1 - z0) / L * 0.06, b = (x0 - x1) / L * 0.06; t.quad(lot([[x0 - a, z0 - b], [x1 - a, z1 - b], [x1 + a, z1 + b], [x0 + a, z0 + b]], 0.09), [0, 1, 0], UV); };
  for (let i = 0; i < 20; i++) { const z = 1862 + 2.77 * i; line(-11, z, -7.5, z); line(-7.5, z, -4.2, z); if (i) line(-15.1, z - 3, -11.2, z + 0.6); }
  for (let z = 1862; z < 1914; z += 6) line(-11.1, z, -11.1, Math.min(z + 6, 1914.6));
  B.ctx.treeless.push(new Float32Array([-52, 1852, -2, 1852, -2, 1964, -52, 1964]));
}

export async function build(ctx) {
  const B = bench(ctx, meta.key);
  plaza(B);
  await arena(B); await B.rest(); await ctr(B); await B.rest(); await yards(B); await B.rest();
  return B.done();
}
