// ground: everything you walk on (AGENTS.md, DESIGN.md).
// - Terrain: 5 m tiles (~500 m) over the core + 150 m and (~1 km) over the east (Piedmont Park, the BeltLine, Ponce
//   City Market, Krog St), one 20 m outer grid plus a far ring that melts into the horizon. Skirts hide the cracks
//   where the two resolutions meet.
// - The Krog Street Tunnel: a lid with side walls over the road bed data.js cuts. Water shores get invisible walls.
// - Land cover painted into two canvases (1 m/px core, 4 m/px whole map), sampled in world space with three noise
//   scales on top. The cover's alpha channel is the water mask: water is shaded by the terrain shader itself.
// - Roads and paths: draped ribbons (<= 3 m samples), markings drawn procedurally, one material, 3x3 blocks.
// - Bridge decks over the Downtown Connector trench, level between the rims, with parapets and collision. Where the
//   highway is tagged as a tunnel under a wide deck (the 5th Street Bridge) a "lid" deck is built over it.
// ctx.ground = { coverAt(x, z) -> class, surfaceAt(x, z) -> terrain or deck height, visibleAt(x, z) -> height of the
//   mesh you see, decks, krogTunnel }

const CLASSES = ['none', 'grass', 'paved', 'road', 'water', 'wood', 'pitch', 'dirt', 'parking'];
const CLS = Object.fromEntries(CLASSES.map((c, i) => [c, i]));

// Land-cover palette (sRGB) and the class each paint reports through coverAt().
const COVER = {
  yard: ['#6F9646', 'grass'], lawn: ['#6B9A45', 'grass'], mulch: ['#5E4A34', 'grass'], wood: ['#4E5431', 'wood'],
  clay: ['#A8553A', 'dirt'], sand: ['#D3C39B', 'dirt'], urban: ['#A39E94', 'paved'], industrial: ['#8E8A82', 'paved'],
  ballast: ['#7A7268', 'paved'], concrete: ['#B9B4A8', 'paved'], plaza: ['#C3BDAF', 'paved'], brick: ['#9C5B45', 'paved'],
  gravel: ['#A39A86', 'paved'], boards: ['#8A6A48', 'paved'], play: ['#9A6A48', 'paved'], parking: ['#5E5F61', 'parking'],
  turf: ['#4C7740', 'pitch'], tennis: ['#3E7A5A', 'pitch'], court: ['#8E5A44', 'pitch'], track: ['#A4553F', 'pitch'],
  road: ['#55565A', 'road'], path: ['#C8C2B4', 'paved'], building: ['#A9A397', 'none'], water: ['#4C7F95', 'water'],
  tsqPaver: ['#9C6652', 'paved'],
};
// Hardscape from kerb to building line (research/tech_square.md "Street character": red brick pavers in Tech Square,
// paved sidewalks in Midtown). The Midtown ring's west edge runs about 50 m east of the Connector centreline so the
// trench's grass banks stay. Painted after land use and campus, before mapped grass, parks, parking and plazas.
const URBAN = [
  [Float32Array.of(570, -1500, 1250, -1500, 1250, 380, 707, 380, 695, 200, 693, 100, 680, 0, 666, -100, 655, -200, 653, -300, 640, -500, 600, -900, 577, -1300), 'urban'],
  [Float32Array.of(658, -335, 935, -335, 935, -45, 658, -45), 'tsqPaver'],
];

function areaKey(a) {
  const t = a.tag;
  switch (a.kind) {
    case 'water': return 'water';
    case 'wood': return 'wood';
    case 'grass': return t === 'flowerbed' ? 'mulch' : 'lawn';
    case 'pitch': return /tennis/.test(t) ? 'tennis' : /basketball/.test(t) ? 'court' : /volley/.test(t) ? 'sand' : t === 'athletics' ? 'track' : 'turf';
    case 'track': return 'track';
    case 'stadium': return 'concrete';
    case 'sports': return t === 'tennis' ? 'tennis' : 'court';
    case 'playground': return 'play';
    case 'parking': return t === 'gravel' ? 'gravel' : 'parking';
    case 'bridge': return 'concrete';
    case 'plaza': return BRICKS.has(t) ? 'brick' : t === 'gravel' ? 'gravel' : t === 'wood' ? 'boards' : 'plaza';
    case 'sand': return 'sand';
    case 'dirt': return 'clay';
    case 'lu_residential': return 'yard';
    case 'lu_commercial': case 'lu_retail': case 'lu_garages': return 'urban';
    case 'lu_industrial': return 'industrial';
    case 'lu_railway': return 'ballast';
    default: return 'lawn'; // campus, lu_education, lu_religious, lu_institutional
  }
}
const ORDER = { campus: 1, grass: 2, wood: 2, dirt: 2, sand: 3, stadium: 3, sports: 4, parking: 4, plaza: 5, playground: 5, bridge: 5, pitch: 6, track: 6, water: 7 };
const orderOf = (a) => (a.kind.startsWith('lu_') ? 0 : ORDER[a.kind] ?? 2);

// Road ribbon types (T, low 3 bits of the code) and marking flags (F).
// Code packed per vertex: T | F << 3 | lanes << 9 | bike lane left/right << 13 | parking left/right << 15 |
// lanes:backward << 17 (bake.py: bl, pk, lb).
const T_PLAIN = 0, T_ASPHALT = 1, T_CONCRETE = 2, T_BRICK = 3, T_STEPS = 4, T_ZEBRA = 5, T_LAWN = 6, T_LOOSE = 7;
const F_CENTER = 1, F_LANES = 2, F_EDGE = 4, F_MOTOR = 8, F_CURB = 16, F_DIV = 32;
// Crossings: F_EDGE = transverse edge lines (ladder, lines), F_CURB = no bars (lines only). Sidewalks: F_EDGE = brick
// curb band on the u > 0 side.
const RANK = { motorway: 7, trunk: 6, primary: 5, secondary: 4, tertiary: 3, unclassified: 2, residential: 2, service: 1, motorway_link: 5, trunk_link: 4, primary_link: 4, secondary_link: 3, tertiary_link: 2 };
const NEVER_LIFT = new Set(['motorway', 'motorway_link', 'trunk_link']);
const BIG_TUNNEL = new Set(['motorway', 'trunk', 'primary', 'secondary', 'motorway_link', 'trunk_link', 'primary_link']);
const BRICKS = new Set(['paving_stones', 'sett', 'brick', 'bricks', 'cobblestone', 'pebblestone', 'unhewn_cobblestone']);
const LOOSE = new Set(['gravel', 'fine_gravel', 'unpaved', 'compacted', 'dirt', 'ground', 'earth', 'mud', 'sand', 'woodchips']);
const CURB_H = 0.13, DECK_T = 1.2;
// Curb-return radius where two vehicle roads meet (m): tight for lanes and driveways, wide for arterials.
const filletR = (hwA, hwB) => Math.min(9, Math.max(3.5, 0.8 * Math.min(hwA, hwB) + 1.5));

function roadStyle(r, H) {
  const k = r.kind, rank = RANK[k], s = r.surface;
  if (rank !== undefined) {
    if (k === 'service' && (s === 'concrete' || BRICKS.has(s))) {
      return s === 'concrete' ? { T: T_CONCRETE, F: 0, col: '#B9B4A8', lift: 0.05, layer: 2.1, hw: r.width / 2, vehicle: true, rank }
        : { T: T_BRICK, F: 0, col: '#9C5B45', lift: 0.05, layer: 2.1, hw: r.width / 2, vehicle: true, rank };
    }
    const two = !r.oneway && !k.endsWith('_link') && k !== 'motorway';
    let F = 0, lanes = r.lanes || 0;
    if (k === 'motorway') { F = F_LANES | F_MOTOR; lanes = lanes || Math.max(2, Math.round(r.width / 3.6)); }
    else if (k.endsWith('_link')) F = F_EDGE;
    else if (k !== 'service') {
      F = F_CURB;
      lanes = lanes || (two ? Math.max(2, 2 * Math.round(r.width / 7)) : Math.max(1, Math.round(r.width / 3.5)));
      if (two && (rank >= 3 || r.width >= 9 || r.lanes >= 2)) F |= F_CENTER;
      if (lanes >= (two ? 3 : 2)) F |= F_LANES;
      if (rank >= 4) F |= F_EDGE;
    }
    // MUTCD 3B.06: the left edge line of a one-way roadway (each side of a divided road, ramps) is yellow.
    if (r.oneway && (F & F_EDGE)) F |= F_DIV;
    // Worn Atlanta asphalt (research/connector.md, freshman_hill.md); one colour so service joins show no seam.
    return {
      T: T_ASPHALT, F, lanes: Math.min(lanes, 15), col: '#55565A', lift: 0.05, layer: 2 + rank * 0.1, hw: r.width / 2, vehicle: true, rank,
      bike: (r.bike || 0) & 3, park: (r.park || 0) & 3, lb: two ? Math.min(r.lanesBack || 0, 15) : 0,
    };
  }
  if (s === 'grass' || s === 'stepping_stones') return null;
  const hw = Math.max(0.6, r.width / 2);
  if (r.footway === 'crossing') {
    const cm = r.marking || '';
    if (BRICKS.has(s)) return { T: T_BRICK, F: 0, col: '#9C5B45', lift: 0.07, layer: 3.2, hw: 1.5 };
    // OSM crossing:markings: none drawn for no/unmarked (the curb cut stays), ladder = bars and edge lines,
    // lines = edge lines only, anything else continental bars.
    return { T: T_ZEBRA, F: /ladder/.test(cm) ? F_EDGE : /lines/.test(cm) ? F_EDGE | F_CURB : 0, col: '#55565A', lift: 0.07, layer: 3.2, hw: 1.5, hide: /^(no|unmarked)$/.test(cm) };
  }
  if (k === 'steps') {
    // Steps the 5 m terrain shows as dead flat read as stairs painted on the ground: plain concrete there.
    const p = r.pts, n = p.length / 2;
    if (Math.abs(H(p[n * 2 - 2], p[n * 2 - 1]) - H(p[0], p[1])) < 0.1) return { T: T_CONCRETE, F: 0, col: '#BDB7AA', lift: 0.04, layer: 1.3, hw };
    return { T: T_STEPS, F: 0, col: '#BDB7AA', lift: 0.04, layer: 1.3, hw };
  }
  if (BRICKS.has(s)) return { T: T_BRICK, F: 0, col: '#9C5B45', lift: 0.04, layer: 1.2, hw };
  if (LOOSE.has(s)) return { T: T_LOOSE, F: 0, col: /gravel|compacted/.test(s) ? '#A39A86' : '#9A6A48', lift: 0.03, layer: 1.0, hw };
  if (s === 'wood') return { T: T_PLAIN, F: 0, col: '#8A6A48', lift: 0.05, layer: 1.25, hw };
  if (s === 'asphalt' && k !== 'footway') return { T: T_ASPHALT, F: 0, col: '#55565A', lift: 0.04, layer: 1.15, hw };
  return { T: T_CONCRETE, F: 0, col: '#C8C2B4', lift: 0.04, layer: 1.1, hw };
}

// ------------------------------------------------------------------ small geometry helpers (flat [x, z, ...] rings)
function inRing(x, z, r) {
  let inside = false;
  for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) {
    const xi = r[i * 2], zi = r[i * 2 + 1], xj = r[j * 2], zj = r[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function bbox(r) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (let i = 0; i < r.length; i += 2) { a = Math.min(a, r[i]); c = Math.max(c, r[i]); b = Math.min(b, r[i + 1]); d = Math.max(d, r[i + 1]); }
  return [a, b, c, d];
}
function ringArea(r) {
  let a = 0;
  for (let i = 0, n = r.length / 2, j = n - 1; i < n; j = i++) a += r[j * 2] * r[i * 2 + 1] - r[i * 2] * r[j * 2 + 1];
  return a / 2;
}
function hull(pts) { // [[x, z]] -> convex hull, counter-clockwise in (x, z)
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function clipHalf(poly, a, b, c) { // keep a*x + b*z + c >= 0 (Sutherland-Hodgman, one plane)
  const out = [];
  for (let i = 0, n = poly.length / 2; i < n; i++) {
    const j = (i + 1) % n, x0 = poly[i * 2], z0 = poly[i * 2 + 1], x1 = poly[j * 2], z1 = poly[j * 2 + 1];
    const f0 = a * x0 + b * z0 + c, f1 = a * x1 + b * z1 + c;
    if (f0 >= 0) out.push(x0, z0);
    if ((f0 >= 0) !== (f1 >= 0)) { const t = f0 / (f0 - f1); out.push(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t); }
  }
  return out;
}
function minAreaRect(ring) { // oriented bounding rectangle of the hull: centre, long axis, long and short side
  const pts = [];
  for (let i = 0; i < ring.length; i += 2) pts.push([ring[i], ring[i + 1]]);
  const h = hull(pts);
  let best = null;
  for (let i = 0; i < h.length; i++) {
    const a = h[i], b = h[(i + 1) % h.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1e-6) continue;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const q of h) { const u = q[0] * ux + q[1] * uz, v = -q[0] * uz + q[1] * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const A = (u1 - u0) * (v1 - v0);
    if (!best || A < best.A) {
      const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
      best = { A, cx: cu * ux - cv * uz, cz: cu * uz + cv * ux, ux, uz, a: u1 - u0, b: v1 - v0 };
    }
  }
  if (!best) return null;
  if (best.b > best.a) { [best.a, best.b] = [best.b, best.a]; [best.ux, best.uz] = [-best.uz, best.ux]; }
  return { cx: best.cx, cz: best.cz, ux: best.ux, uz: best.uz, L: best.a, S: best.b };
}
function selfCrosses(r) {
  const n = r.length / 2;
  for (let i = 0; i < n; i++) {
    const ax = r[i * 2], az = r[i * 2 + 1], bx = r[((i + 1) % n) * 2], bz = r[((i + 1) % n) * 2 + 1];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const cx = r[j * 2], cz = r[j * 2 + 1], dx = r[((j + 1) % n) * 2], dz = r[((j + 1) % n) * 2 + 1];
      const d1 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx), d2 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
      const d3 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax), d4 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
      if (d1 * d2 < 0 && d3 * d4 < 0) return true;
    }
  }
  return false;
}
// Offset a polyline both ways (mitred) into a closed ring.
function bufferLine(p, hw) {
  const n = p.length / 2, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    let tx = p[b * 2] - p[a * 2], tz = p[b * 2 + 1] - p[a * 2 + 1];
    const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    let m = 1;
    if (i > 0 && i < n - 1) {
      const ox = p[(i + 1) * 2] - p[i * 2], oz = p[(i + 1) * 2 + 1] - p[i * 2 + 1], ol = Math.hypot(ox, oz) || 1;
      m = 1 / Math.max(0.5, (tx * ox + tz * oz) / ol);
    }
    const sx = -tz * hw * m, sz = tx * hw * m;
    L.push(p[i * 2] - sx, p[i * 2 + 1] - sz); R.push(p[i * 2] + sx, p[i * 2 + 1] + sz);
  }
  const ring = [...R];
  for (let i = n - 1; i >= 0; i--) ring.push(L[i * 2], L[i * 2 + 1]);
  return ring;
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ------------------------------------------------------------------ GLSL
const GLSL_GROUND = /* glsl */ `
// Ground break-up at three scales, all in world space: macro patches (~50 m), mid clumps (~5 m), fine brush (~0.5 m).
vec3 groundVariation(vec3 c, vec2 p, float dist) {
  float veg = clamp((c.g - max(c.r, c.b)) * 10.0, 0.0, 1.0);
  float m1 = fbm3(p * 0.017);
  float m0 = vnoise(p * 0.0045 + 5.3);
  float m2 = fbm3(p * 0.16 + 31.7);
  float m3 = vnoise(p * 1.9 + 7.3);
  float fk = 1.0 - smoothstep(20.0, 80.0, dist);
  float mk = 1.0 - smoothstep(600.0, 1800.0, dist);
  // Lawns: warm dry patches and deeper lush ones (tens of metres), darker clumps (metres), a fine brush.
  vec3 dry = c * vec3(1.20, 1.04, 0.78);
  vec3 lush = c * vec3(0.74, 0.88, 0.80);
  float pick = smoothstep(0.25, 0.75, m1 * 0.75 + m0 * 0.5 - 0.12);
  c = mix(c, mix(lush, dry, pick), veg * 0.9) * (1.0 - 0.08 * veg);
  c *= 1.0 + (m2 - 0.5) * (0.10 + 0.36 * veg) * mk + (m3 - 0.5) * 0.30 * fk * (0.35 + 0.65 * veg);
  c *= 1.0 - (1.0 - veg) * 0.10 * smoothstep(0.45, 0.8, m1);
  return c;
}
`;

const TERRAIN_PARS = /* glsl */ `
uniform sampler2D uCovF;
uniform sampler2D uCovC;
uniform vec4 uRF;
uniform vec4 uRC;
uniform vec3 uWater;
${GLSL_GROUND}
vec3 farCover(vec2 p) {
  float m = fbm3(p * 0.0035 + 3.1);
  float k = vnoise(p * 0.03 + 9.0);
  vec3 c = mix(vec3(0.075, 0.13, 0.045), vec3(0.24, 0.23, 0.21), smoothstep(0.42, 0.62, m));
  return mix(c, vec3(0.15, 0.30, 0.07), 0.25 * smoothstep(0.55, 0.8, k));
}
`;

const TERRAIN_MAIN = /* glsl */ `
vec2 p = vWorld.xz;
vec3 toCam = vWorld - uCamPos;
float dist = length(toCam);
// Sharper-than-bilinear lookup (edges blur over ~0.4 texel, not 1) plus a little world-space jitter, so painted
// edges read as organic boundaries instead of texels. Mip selection keeps the plain derivatives.
float nearK = 1.0 - smoothstep(30.0, 120.0, dist);
vec2 pj = p + (vec2(vnoise(p * 0.9 + 3.0), vnoise(p * 0.9 + 41.0)) - 0.5) * 0.7 * nearK;
vec2 uf = (pj - uRF.xy) * uRF.zw;
vec2 uc = (p - uRC.xy) * uRC.zw;
vec2 szF = vec2(textureSize(uCovF, 0));
vec2 tf = uf * szF - 0.5;
vec2 ufs = (floor(tf) + smoothstep(0.22, 0.78, fract(tf)) + 0.5) / szF;
vec4 cf = textureGrad(uCovF, ufs, dFdx(uf), dFdy(uf));
vec4 cc = texture(uCovC, uc);
vec2 ef = min(uf, 1.0 - uf) / uRF.zw;
vec2 ec = min(uc, 1.0 - uc) / uRC.zw;
float wf = smoothstep(0.0, 30.0, min(ef.x, ef.y));
float wc = smoothstep(-20.0, 150.0, min(ec.x, ec.y));
vec4 cv = mix(cc, cf, wf);
float a = mix(1.0, cv.a, wc);
vec3 gc = mix(farCover(p), clamp(cv.rgb / max(cv.a, 0.02), 0.0, 1.0), wc);
gc = groundVariation(gc, p, dist);
// Water: the cover's alpha is 0 on water. Sky reflection, gentle ripples, a sun glint.
float wet = 1.0 - a;
float wm = clamp((wet - 0.5) / max(fwidth(wet) * 1.5, 0.002) + 0.5, 0.0, 1.0);
if (wm > 0.0) {
  vec3 V = toCam / max(dist, 1e-3);
  vec2 tq = p * 0.9 + vec2(uTime * 0.35, uTime * 0.21);
  float r1 = vnoise(tq), r2 = vnoise(p * 1.7 - vec2(uTime * 0.27, -uTime * 0.33) + 17.0);
  float b1 = vnoise(p * 0.07 + vec2(uTime * 0.04, 3.0)), b2 = vnoise(p * 0.07 + vec2(11.0, uTime * 0.03));
  float rk = 1.0 - smoothstep(25.0, 160.0, dist);   // small ripples only up close (far away they alias into speckle)
  vec3 N = normalize(vec3(((r1 - 0.5) * rk + (b1 - 0.5) * 0.6) * 0.14, 1.0, ((r2 - 0.5) * rk + (b2 - 0.5) * 0.6) * 0.14));
  vec3 R = reflect(V, N);
  float fres = 0.05 + 0.95 * pow(1.0 - max(dot(-V, N), 0.0), 5.0);
  vec3 skyR = mix(horizonColor(R), uSkyMid, smoothstep(0.0, 0.6, R.y));
  vec3 wcol = mix(uWater, skyR, clamp(0.12 + fres, 0.0, 1.0));
  gc = mix(gc, wcol, wm);
  n = normalize(mix(n, vec3(0.0, 1.0, 0.0), wm));
  emissive += uSunColor * pow(max(dot(R, uSunDirSky), 0.0), 400.0) * 1.5 * wm * (1.0 - uNight);
}
albedo = gc;
// Far away the ground melts into the horizon colour (fog alone is capped).
float far = smoothstep(4000.0, 8500.0, dist);
albedo *= 1.0 - far;
emissive += horizonColor(toCam / max(dist, 1e-3)) * (1.0 - uFog.w) * far;
`;

const ROAD_VERT_PARS = /* glsl */ `
attribute vec4 aRoad;
attribute vec2 aMisc;
varying vec4 vRoad;
varying vec4 vMisc;
`;
// Layering without polygon offset: pull each ribbon a tiny fraction of its distance toward the camera. Moving a
// point along its view ray keeps its pixel and only lowers its depth, so layers never z-fight at any range.
const ROAD_VERT_WORLD = /* glsl */ `
vMisc = vec4(aMisc.x, aMisc.y, wp.x, wp.z);
wp.xyz = mix(wp.xyz, uCamPos, aMisc.y * 0.0004);
`;
const ROAD_PARS = /* glsl */ `
varying vec4 vRoad;
varying vec4 vMisc;
uniform vec3 uYellow;
uniform vec3 uWhite;
uniform vec3 uCurb;
uniform vec3 uMortar;
uniform vec3 uBrick;
${GLSL_GROUND}
float aaLine(float d, float w) {
  float fw = max(fwidth(d), 1e-4);
  return clamp((0.5 * w - abs(d)) / fw + 0.5, 0.0, 1.0) * clamp(w / fw, 0.0, 1.0);
}
// Running-bond pavers (0.22 x 0.11 m) in ribbon coordinates.
vec3 pavers(vec3 c, float u, float v, float fk, float n2) {
  float row = floor(u / 0.11);
  float off = mod(row, 2.0) * 0.11;
  float cell = floor((v + off) / 0.22);
  vec3 bc = c * (0.84 + 0.30 * hash2(vec2(row + 97.0, cell)));
  float mortar = max(aaLine((fract(u / 0.11 + 0.5) - 0.5) * 0.11, 0.014), aaLine((fract((v + off) / 0.22 + 0.5) - 0.5) * 0.22, 0.014));
  return mix(c * (1.0 + n2 * 0.12), mix(bc, uMortar, mortar * 0.75), fk);
}
`;
const ROAD_MAIN = /* glsl */ `
vec3 fn = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
n = fn;
float u = vRoad.x, v = vRoad.y, hw = vRoad.z, au = abs(u);
int code = int(vRoad.w + 0.5);
int T = code & 7;
int F = (code >> 3) & 63;
float lanes = float((code >> 9) & 15);
vec2 p = vMisc.zw;
float jf = vMisc.x;
float dist = length(vWorld - uCamPos);
float fk = 1.0 - smoothstep(15.0, 60.0, dist);
float n1 = vnoise(p * 2.3) - 0.5;
float n2 = fbm3(p * 0.07) - 0.5;
vec3 c = vColor;
if (T == 5) {
  // Crosswalk paint only (the road shows between): 0.6 m continental bars at 1.2 m pitch and/or 0.3 m edge lines.
  float bars = (F & 16) != 0 ? 0.0 : aaLine((fract(v / 1.2) - 0.5) * 1.2, 0.6) * step(au, hw - 0.2);
  float rails = (F & 4) != 0 ? aaLine(au - (hw - 0.15), 0.3) : 0.0;
  if (max(bars, rails) < 0.5) discard;
  c = uWhite * (1.0 + n1 * 0.08 * fk + n2 * 0.1);
} else if (T == 1) {
  c *= 1.0 + n1 * 0.10 * fk + n2 * 0.16;
  float fv = fwidth(v);
  float dash = mix(step(fract(v / 12.0), 0.25), 0.25, smoothstep(0.6, 2.5, fv));
  // Travel lanes sit between the bike lanes / parking lanes on either side (left = u < 0; u > 0 is the forward side).
  float bL = float((code >> 13) & 1) * 1.5, bR = float((code >> 14) & 1) * 1.5;
  float pL = float((code >> 15) & 1) * 2.2, pR = float((code >> 16) & 1) * 2.2;
  float lb = float((code >> 17) & 15);
  float e0 = -hw + bL + pL, e1 = hw - bR - pR, lw = (e1 - e0) / max(lanes, 1.0);
  bool two = (F & 1) != 0;
  // Odd lane count with no direction split: a two-way left-turn lane in the middle.
  bool twl = two && lb < 0.5 && lanes > 2.5 && mod(lanes, 2.0) > 0.5;
  float uc = lb > 0.5 ? e0 + lw * lb : 0.5 * (e0 + e1);
  if (two) {
    float dc = abs(u - uc);
    float y = twl ? max(aaLine(dc - lw * 0.5 - 0.11, 0.1), aaLine(dc - lw * 0.5 + 0.11, 0.1) * dash) : aaLine(dc - 0.11, 0.1);
    c = mix(c, uYellow, y * jf);
  }
  if ((F & 2) != 0 && lanes > 1.5) {
    float d = two ? abs(u - uc) - (twl ? lw * 0.5 : 0.0) : u - e0;
    float nl = two ? (lb > 0.5 ? (u > uc ? lanes - lb : lb) : floor(lanes * 0.5)) : lanes;
    float r = d / lw, k = floor(r + 0.5);
    float on = step(0.5, k) * step(k, nl - 0.99);
    c = mix(c, uWhite, aaLine((r - k) * lw, 0.12) * on * dash * jf);
  }
  // Edge lines: the bike-lane line where there is one, else the arterial edge line; yellow on a divided road's left.
  if (bR + pR > 0.0 || (F & 4) != 0) c = mix(c, uWhite, aaLine(u - (bR + pR > 0.0 ? e1 : hw - 0.3), bR > 0.0 ? 0.15 : 0.12) * jf);
  if (bL + pL > 0.0 || (F & 36) != 0) c = mix(c, (F & 32) != 0 ? uYellow : uWhite, aaLine(u - (bL + pL > 0.0 ? e0 : -hw + 0.3), bL > 0.0 ? 0.15 : 0.12) * jf);
  if (bR * pR > 0.0) c = mix(c, uWhite, aaLine(u - (hw - pR), 0.12) * jf);
  if (bL * pL > 0.0) c = mix(c, uWhite, aaLine(u - (pL - hw), 0.12) * jf);
  if ((F & 8) != 0) {
    c = mix(c, uYellow, aaLine(u + hw - 0.45, 0.13));
    c = mix(c, uWhite, aaLine(u - hw + 0.45, 0.13));
  }
  if ((F & 16) != 0) {   // gutter and curb; both vanish where the curb is cut (junctions, crossings)
    c *= 1.0 - 0.14 * smoothstep(hw - 0.5, hw, au) * jf;
    if (au > hw - 0.003) c = mix(c, uCurb * (fn.y < 0.7 ? 0.58 : 1.0) * (1.0 + n1 * 0.08 * fk), smoothstep(0.3, 0.8, jf));
  }
} else if (T == 2) {
  c *= 1.0 + n1 * 0.07 * fk + n2 * 0.12;
  c *= 1.0 - 0.26 * aaLine((fract(v / 1.6) - 0.5) * 1.6, 0.025) * fk;
  c *= 1.0 - 0.10 * smoothstep(hw - 0.12, hw, au);
  // Campus sidewalks: a red brick paver band about 1 m wide on the street side (research/freshman_hill.md, bcm.md).
  if ((F & 4) != 0) c = mix(c, pavers(uBrick, u, v, fk, n2), clamp((u - hw + 1.0) / max(fwidth(u), 1e-4) + 0.5, 0.0, 1.0));
} else if (T == 3) {
  c = pavers(c, u, v, fk, n2);
} else if (T == 4) {
  float st = fract(v / 0.34);
  float tread = mix(0.72 + 0.28 * smoothstep(0.0, 0.2, st), 0.9, smoothstep(0.1, 0.4, fwidth(v)));
  c *= tread * (1.0 + n1 * 0.06 * fk + n2 * 0.1);
} else if (T == 6) {
  c = groundVariation(c, p, dist);
} else if (T == 7) {
  c *= 1.0 + (hash2(floor(p * 6.0)) - 0.5) * 0.3 * fk + n2 * 0.18;
} else {
  c *= 1.0 + n2 * 0.08 + n1 * 0.04 * fk;
}
albedo = c;
`;

// ------------------------------------------------------------------ module
export async function init(ctx) {
  const { THREE, world: W, terrain: T, look } = ctx;
  const H = T.heightAt;
  const t0 = performance.now();
  const group = new THREE.Group();
  group.name = 'ground';

  // ---------------------------------------------------------------- regions
  // Fine region: core + 150 m, snapped to the 20 m outer grid so the outer mesh can cut an exact hole for it.
  const snapLo = (v) => Math.max(0, Math.floor(v / 4) * 4), snapHi = (v, n) => Math.min(n - 1, Math.ceil(v / 4) * 4);
  const [kx0, kz0, kx1, kz1] = W.core;
  const I0 = snapLo((kx0 - 150 - T.x0) / T.dx), I1 = snapHi((kx1 + 150 - T.x0) / T.dx, T.nx);
  const J0 = snapLo((kz0 - 150 - T.z0) / T.dx), J1 = snapHi((kz1 + 150 - T.z0) / T.dx, T.nz);
  const FX0 = T.x0 + I0 * T.dx, FX1 = T.x0 + I1 * T.dx, FZ0 = T.z0 + J0 * T.dx, FZ1 = T.z0 + J1 * T.dx;
  const inFine = (x, z, m = 1) => x > FX0 + m && x < FX1 - m && z > FZ0 + m && z < FZ1 - m;
  // East fine terrain (Piedmont Park, the BeltLine, Ponce City Market, Historic Fourth Ward Park, Krog St): 5 m tiles
  // so landmark ribbons and footprints that follow heightAt neither float nor sink. Grid index boxes [i0, j0, i1, j1],
  // snapped like the core and not overlapping (cover and roads there stay the coarse paint).
  const EAST = [[1690, -2400, 2760, -900], [1690, -900, 2600, -780], [2600, -900, 3560, 2480]]
    .map(([a, b, c, d]) => [snapLo((a - T.x0) / T.dx), snapLo((b - T.z0) / T.dx), snapHi((c - T.x0) / T.dx, T.nx), snapHi((d - T.z0) / T.dx, T.nz)]);
  const EASTW = EAST.map(([a, b, c, d]) => [T.x0 + a * T.dx, T.z0 + b * T.dx, T.x0 + c * T.dx, T.z0 + d * T.dx]);
  const inFiveM = (x, z) => inFine(x, z, 0) || EASTW.some((e) => x >= e[0] && x <= e[2] && z >= e[1] && z <= e[3]);
  const lowMem = ctx.quality.detail < 0.7 || ctx.isTouch;

  // ---------------------------------------------------------------- decks (bridges over dips, lids over trenches)
  const decks = [];
  const deckH = (d, x, z) => d.h0 + d.g * ((x - d.cx) * d.dx + (z - d.cz) * d.dz);
  // Walk outward from a bridge end while the ground keeps rising steeply: that is where the trench rim is.
  function rimWalk(x, z, dx, dz) {
    let h = H(x, z), d = 0;
    while (d < 40) {
      const h2 = H(x + dx * (d + 2.5), z + dz * (d + 2.5));
      if (h2 - h < 0.12) break;
      h = h2; d += 2.5;
    }
    return { x: x + dx * d, z: z + dz * d, h, d };
  }
  const roadIn = (r) => { for (let i = 0; i < r.pts.length; i += 2) if (inFine(r.pts[i], r.pts[i + 1], 30)) return true; return false; };
  const addDeck = (d) => {
    if (ringArea(d.ring) < 0) { const r = d.ring, n = r.length / 2, o = []; for (let i = n - 1; i >= 0; i--) o.push(r[i * 2], r[i * 2 + 1]); d.ring = o; }
    d.bb = bbox(d.ring);
    decks.push(d);
  };
  const insideAnyDeck = (r) => {
    let k = 0;
    for (let i = 0; i < r.pts.length; i += 2) if (decks.some((d) => inRing(r.pts[i], r.pts[i + 1], d.ring))) k++;
    return k >= (r.pts.length / 2) * 0.6;
  };

  // OSM bridges: wide ones first so their sidewalks fold into them.
  const deckSrc = new Set();
  for (const r of W.roads.filter((r) => r.bridge && !r.tunnel && roadIn(r)).sort((a, b) => b.width - a.width)) {
    if (insideAnyDeck(r)) continue;
    const p = r.pts, n = p.length / 2;
    if (n < 2) continue;
    const nrm = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
    const [dax, daz] = nrm(p[0] - p[2], p[1] - p[3]), [dbx, dbz] = nrm(p[n * 2 - 2] - p[n * 2 - 4], p[n * 2 - 1] - p[n * 2 - 3]);
    const A = rimWalk(p[0], p[1], dax, daz), B = rimWalk(p[n * 2 - 2], p[n * 2 - 1], dbx, dbz);
    let low = Infinity;
    for (let i = 0; i < n - 1; i++) {
      const ax = p[i * 2], az = p[i * 2 + 1], bx = p[i * 2 + 2], bz = p[i * 2 + 3], k = Math.ceil(Math.hypot(bx - ax, bz - az) / 2);
      for (let j = 0; j <= k; j++) low = Math.min(low, H(ax + ((bx - ax) * j) / k, az + ((bz - az) * j) / k));
    }
    if (low > Math.min(A.h, B.h) - 1.5) continue;             // nothing to span: leave it draped
    const line = [A.x, A.z, ...p, B.x, B.z];
    const L = Math.hypot(B.x - A.x, B.z - A.z) || 1;
    addDeck({
      id: r.id, kind: 'bridge', ring: bufferLine(line, r.width / 2 + (RANK[r.kind] !== undefined ? 2.6 : 0.5)),
      cx: A.x, cz: A.z, dx: (B.x - A.x) / L, dz: (B.z - A.z) / L, h0: A.h, g: (B.h - A.h) / L, t0: 0, t1: L, src: new Set([r.id]), lawn: null,
    });
    deckSrc.add(r.id);
  }

  // Lids: big roads tagged as tunnels with other roads crossing over them (the 5th Street Bridge over the
  // Connector). The tunnelled highway is drawn (it runs under the deck); real tunnels stay hidden.
  const drawTunnel = new Set();
  {
    const tun = W.roads.filter((r) => r.tunnel && BIG_TUNNEL.has(r.kind) && roadIn(r));
    const groups = [];
    const near = (a, b) => { for (let i = 0; i < a.pts.length; i += 2) for (let j = 0; j < b.pts.length; j += 2) if (Math.hypot(a.pts[i] - b.pts[j], a.pts[i + 1] - b.pts[j + 1]) < 45) return true; return false; };
    for (const r of tun) {
      const gs = groups.filter((g) => g.some((q) => near(q, r)));
      const merged = [r, ...gs.flat()];
      for (const g of gs) groups.splice(groups.indexOf(g), 1);
      groups.push(merged);
    }
    const segX = (ax, az, bx, bz, cx, cz, dx, dz) => {
      const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, den = rx * sz - rz * sx;
      if (Math.abs(den) < 1e-9) return null;
      const t = ((cx - ax) * sz - (cz - az) * sx) / den, u = ((cx - ax) * rz - (cz - az) * rx) / den;
      return t > 0.001 && t < 0.999 && u > 0.001 && u < 0.999 ? [ax + rx * t, az + rz * t, rx, rz] : null;
    };
    for (const g of groups) {
      const crossers = [];
      for (const r of W.roads) {
        if (r.tunnel || r.bridge || RANK[r.kind] === undefined || NEVER_LIFT.has(r.kind) || !roadIn(r)) continue;
        let hit = null;
        for (let i = 0; i < r.pts.length - 2 && !hit; i += 2) for (const t of g) for (let j = 0; j < t.pts.length - 2 && !hit; j += 2)
          hit = segX(r.pts[i], r.pts[i + 1], r.pts[i + 2], r.pts[i + 3], t.pts[j], t.pts[j + 1], t.pts[j + 2], t.pts[j + 3]);
        if (hit) crossers.push({ r, hit });
      }
      if (!crossers.length) continue;
      crossers.sort((a, b) => b.r.width - a.r.width);
      const [X, Z, rx, rz] = crossers[0].hit, rl = Math.hypot(rx, rz), dx = rx / rl, dz = rz / rl;
      const pts = [];
      for (const t of g) { const b = bufferLine(t.pts, t.width / 2 + 1); for (let i = 0; i < b.length; i += 2) pts.push([b[i], b[i + 1]]); }
      let h = hull(pts), tmin = Infinity, tmax = -Infinity;
      for (const q of h) { const t = (q[0] - X) * dx + (q[1] - Z) * dz; tmin = Math.min(tmin, t); tmax = Math.max(tmax, t); }
      const A = rimWalk(X + dx * tmin, Z + dz * tmin, -dx, -dz), B = rimWalk(X + dx * tmax, Z + dz * tmax, dx, dz);
      const ta = tmin - A.d, tb = tmax + B.d, gr = (B.h - A.h) / (tb - ta), h0 = A.h - gr * ta;
      // Stretch the lid out to the rims so the road meets the ground level. The rims were found on the crossing
      // road's centreline; where the ground off it is still lower than the deck, keep going (up to 15 m more) until
      // it is within 0.3 m, so no end of the lid stands up as a lip (the west end of the 5th Street Bridge).
      h = hull(h.flatMap((q) => {
        const t = (q[0] - X) * dx + (q[1] - Z) * dz, w = t < (tmin + tmax) / 2 ? -1 : 1;
        let s = w < 0 ? -A.d : B.d;
        for (let k = 0; k < 6 && H(q[0] + dx * s, q[1] + dz * s) < h0 + gr * (t + s) - 0.3; k++) s += w * 2.5;
        return [q, [q[0] + dx * s, q[1] + dz * s]];
      }));
      const w0 = crossers[0].r.width / 2;
      addDeck({
        id: g[0].id, kind: 'lid', ring: h.flat(), cx: X, cz: Z, dx, dz, h0, g: gr, t0: ta, t1: tb,
        src: new Set(crossers.map((c) => c.r.id)), lawn: { t0: tmin + 7, t1: tmax - 7, s0: w0 + 4.5, s1: w0 + 14 },
      });
      for (const t of g) drawTunnel.add(t.id);
    }
  }
  // The Krog Street Tunnel (Krog St SE under the CSX embankment; fixTerrain in data.js cuts the road bed to 24.6):
  // a level lid at the embankment top between the portals (t 2.2..121.1 m along the road, just behind the portal
  // faces ponce_krog.js draws at t 1.6 and 121.7), 9.5 m each side at the portals widening to 22 m over the cut, and
  // concrete side walls at 7.5 m from the road bed up to the lid's underside. Travel (d) runs across the road, so only
  // the two portal ends get a parapet.
  const KROG = { ax: 3099, az: 2344, ux: 42 / Math.hypot(42, 116), uz: 116 / Math.hypot(42, 116), y0: 24.6, half: 7.5, t0: 2.2, t1: 121.1 };
  {
    const K = KROG, P = (t, s) => [K.ax + K.ux * t - K.uz * s, K.az + K.uz * t + K.ux * s];
    let top = -Infinity;
    for (let t = 20; t <= 105; t += 5) for (const s of [-22, 22]) top = Math.max(top, H(...P(t, s)));
    K.top = top + 0.03; K.under = K.top - DECK_T;
    const ring = [[K.t0, -9.5], [18, -22], [K.t1 - 15.8, -22], [K.t1, -9.5], [K.t1, 9.5], [K.t1 - 15.8, 22], [18, 22], [K.t0, 9.5]].flatMap(([t, s]) => P(t, s));
    addDeck({ id: 'krog_tunnel', kind: 'lid', ring, cx: K.ax, cz: K.az, dx: -K.uz, dz: K.ux, h0: K.top, g: 0, t0: -22, t1: 22, src: new Set(), lawn: null, walls: K });
  }
  const deckAt = (x, z) => {
    for (const d of decks) if (x >= d.bb[0] && x <= d.bb[2] && z >= d.bb[1] && z <= d.bb[3] && inRing(x, z, d.ring)) return d;
    return null;
  };
  // Lawn strips on a lid (both sides of the road, in the deck's own frame) as rings.
  const lawnRings = (d) => {
    if (!d.lawn) return [];
    const { t0, t1, s0, s1 } = d.lawn, ex = -d.dz, ez = d.dx, out = [];
    for (const sg of [1, -1]) {
      const q = [[t0, s0], [t1, s0], [t1, s1], [t0, s1]].map(([t, s]) => [d.cx + d.dx * t + ex * s * sg, d.cz + d.dz * t + ez * s * sg]);
      let ring = q.flat();
      // keep inside the lid with a 3 m margin
      for (let i = 0, n = d.ring.length / 2; i < n && ring.length >= 6; i++) {
        const ax = d.ring[i * 2], az = d.ring[i * 2 + 1], bx = d.ring[((i + 1) % n) * 2], bz = d.ring[((i + 1) % n) * 2 + 1];
        const L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L; // inward for a CCW ring
        ring = clipHalf(ring, nx, nz, -(nx * ax + nz * az) - 3);
      }
      if (ring.length >= 6) out.push(ring);
    }
    return out;
  };

  // ---------------------------------------------------------------- land cover painting
  const areas = W.areas
    .filter((a) => !(a.kind.startsWith('lu_') && a.ring.length > 16 && selfCrosses(a.ring)))   // broken multipolygons
    .map((a) => ({ a, key: areaKey(a), o: orderOf(a), A: Math.abs(ringArea(a.ring)) }))
    .sort((p, q) => p.o - q.o || q.A - p.A);
  const drawn = W.roads.filter((r) => (!r.tunnel || drawTunnel.has(r.id)) && !ctx.suppress.has(r.id));   // landmark-built bridges
  const styles = new Map(drawn.map((r) => [r, roadStyle(r, H)]));
  const nodeKey = (x, z) => `${Math.round(x * 10)},${Math.round(z * 10)}`;
  // Vehicle segments in 50 m cells: [ax, az, bx, bz, hw, rank].
  const VC = 50, vehCells = new Map();
  for (const r of drawn) {
    const st = styles.get(r);
    if (!st || !st.vehicle) continue;
    for (let i = 0; i < r.pts.length - 2; i += 2) {
      const ax = r.pts[i], az = r.pts[i + 1], bx = r.pts[i + 2], bz = r.pts[i + 3], e = st.hw + 12;
      for (let cx = Math.floor((Math.min(ax, bx) - e) / VC); cx <= Math.floor((Math.max(ax, bx) + e) / VC); cx++)
        for (let cz = Math.floor((Math.min(az, bz) - e) / VC); cz <= Math.floor((Math.max(az, bz) + e) / VC); cz++) {
          const k = `${cx},${cz}`;
          if (!vehCells.has(k)) vehCells.set(k, []);
          vehCells.get(k).push([ax, az, bx, bz, st.hw, st.rank]);
        }
    }
  }
  // Nearest vehicle segment to (x, z) of a road ranked above minRank: { d (distance minus its half width), q, t }.
  const nearVeh = (x, z, minRank = -1) => {
    let best = null;
    for (const q of vehCells.get(`${Math.floor(x / VC)},${Math.floor(z / VC)}`) || []) {
      if (q[5] <= minRank) continue;
      const dx = q[2] - q[0], dz = q[3] - q[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (z - q[1]) * dz) / L2));
      const d = Math.hypot(q[0] + dx * t - x, q[1] + dz * t - z) - q[4];
      if (!best || d < best.d) best = { d, q, t };
    }
    return best;
  };
  // Width tapers: where two vehicle ways join end to end (OSM splits a street at every tag change), the wider one
  // narrows to the other's half width over up to 30 m instead of stepping. h0 / h1: half width at the start / end.
  {
    const vEnd = new Map();
    for (const r of drawn) {
      const st = styles.get(r);
      if (!st || !st.vehicle) continue;
      const p = r.pts, n = p.length / 2;
      for (let i = 0; i < n; i++) {
        const k = nodeKey(p[i * 2], p[i * 2 + 1]);
        let e = vEnd.get(k);
        if (!e) vEnd.set(k, (e = { ends: [], mid: 0 }));
        if (i === 0 || i === n - 1) e.ends.push(st); else e.mid++;
      }
    }
    for (const r of drawn) {
      const st = styles.get(r);
      if (!st || !st.vehicle) continue;
      const p = r.pts, n = p.length / 2;
      const other = (i) => {
        const e = vEnd.get(nodeKey(p[i * 2], p[i * 2 + 1]));
        if (!e || e.mid || e.ends.length !== 2) return st.hw;
        return Math.min(st.hw, (e.ends[0] === st ? e.ends[1] : e.ends[0]).hw);
      };
      st.h0 = other(0); st.h1 = other(n - 1);
    }
  }
  // Campus sidewalks get their brick curb band on the street side: ribbons run so that side is u > 0.
  const flip = new Map();
  for (const r of drawn) {
    const st = styles.get(r);
    if (!st || r.footway !== 'sidewalk' || st.T !== T_CONCRETE || r.kind === 'steps') continue;
    const p = r.pts, i = (p.length >> 2) << 1, j = Math.min(i + 2, p.length - 2), a = j - 2;
    if (!W.campus.some((c) => inRing(p[i], p[i + 1], c))) continue;
    const nv = nearVeh(p[i], p[i + 1]);
    if (!nv || nv.d > 12) continue;
    const q = nv.q, rx = q[0] + (q[2] - q[0]) * nv.t - p[i], rz = q[1] + (q[3] - q[1]) * nv.t - p[i + 1];
    st.F |= F_EDGE;
    // u > 0 is (-tz, tx) of the travel direction; reverse the ribbon when the street is on the other side.
    if (-(p[j + 1] - p[a + 1]) * rx + (p[j] - p[a]) * rz < 0) {
      const o = new Float32Array(p.length);
      for (let k = 0; k < p.length; k += 2) { o[k] = p[p.length - 2 - k]; o[k + 1] = p[p.length - 1 - k]; }
      flip.set(r, o);
    }
  }
  const parkingLots = W.areas.filter((a) => a.kind === 'parking' && a.tag !== 'gravel' && Math.abs(ringArea(a.ring)) > 300).map((a) => ({ a, bb: bbox(a.ring) }));
  const trace = (g, r) => { g.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) g.lineTo(r[i], r[i + 1]); g.closePath(); };
  const strokeLine = (g, p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };

  // Curb returns: where vehicle roads meet, the asphalt between two neighbouring roads' edges is filled with a
  // curved fillet (corner C, points Pa / Pb filletR out along each edge). The ribbons' curbs are cut back to the
  // same distance. Painted into the cover, so the corners read as road instead of lawn.
  const fillets = [];
  {
    const ends = new Map();
    for (const r of drawn) {
      const s = styles.get(r);
      if (!s || !s.vehicle) continue;
      const p = r.pts, n = p.length / 2;
      for (let i = 0; i < n; i++) {
        const k = `${Math.round(p[i * 2] * 10)},${Math.round(p[i * 2 + 1] * 10)}`;
        let e = ends.get(k);
        if (!e) ends.set(k, (e = { x: p[i * 2], z: p[i * 2 + 1], d: [] }));
        for (const j of [i - 1, i + 1]) {
          if (j < 0 || j >= n) continue;
          const dx = p[j * 2] - p[i * 2], dz = p[j * 2 + 1] - p[i * 2 + 1], L = Math.hypot(dx, dz);
          if (L > 0.5) e.d.push({ x: dx / L, z: dz / L, hw: s.hw, a: Math.atan2(dz, dx) });
        }
      }
    }
    for (const e of ends.values()) {
      if (e.d.length < 3) continue;
      e.d.sort((p, q) => p.a - q.a);
      for (let i = 0; i < e.d.length; i++) {
        const A = e.d[i], B = e.d[(i + 1) % e.d.length];
        let gap = B.a - A.a;
        if (gap <= 0) gap += 2 * Math.PI;
        if (gap < 0.35 || gap > 2.8) continue;   // merges and straight-through sides have no corner
        // A's edge facing B: e + nA*hwA + t*A, nA = (-A.z, A.x). B's edge facing A: e + nB*hwB + s*B, nB = (B.z, -B.x).
        const rx = B.z * B.hw + A.z * A.hw, rz = -B.x * B.hw - A.x * A.hw, det = -Math.sin(gap);
        const t = (-rx * B.z + B.x * rz) / det, s = (A.x * rz - A.z * rx) / det;
        if (!(t > 0 && s > 0 && t < 40 && s < 40)) continue;
        const cx = e.x - A.z * A.hw + t * A.x, cz = e.z + A.x * A.hw + t * A.z;
        const R = filletR(A.hw, B.hw);
        fillets.push([cx, cz, cx + A.x * R, cz + A.z * R, cx + B.x * R, cz + B.z * R]);
      }
    }
  }

  function paint(g, cls, bounds, fine) {
    const style = (key) => (cls ? `rgb(${CLS[COVER[key][1]] * 25},0,0)` : COVER[key][0]);
    const fillAreas = (ring, holes, key) => { g.beginPath(); trace(g, ring); if (holes) for (const h of holes) trace(g, h); g.fillStyle = style(key); g.fill('evenodd'); };
    const [x0, z0, x1, z1] = bounds;
    const vis = (r) => { const b = bbox(r); return b[2] > x0 && b[0] < x1 && b[3] > z0 && b[1] < z1; };
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.fillStyle = style('yard'); g.fillRect(x0 - 10, z0 - 10, x1 - x0 + 20, z1 - z0 + 20);
    for (const r of W.campus) if (vis(r)) fillAreas(r, null, 'lawn');
    let urb = false;
    // Campus parcels wholly inside the Midtown ring (the Academy of Medicine's lawn) stay lawn over the paving.
    const urban = () => {
      urb = true;
      for (const [r, k] of URBAN) if (vis(r)) fillAreas(r, null, k);
      for (const r of W.campus) if (bbox(r)[0] > URBAN[0][0][0] && vis(r)) fillAreas(r, null, 'lawn');
    };
    for (const { a, key, o } of areas) {
      if (!urb && o >= 2) urban();
      if (!vis(a.ring)) continue;
      if (key !== 'water') { fillAreas(a.ring, a.holes, key); continue; }
      if (cls) { fillAreas(a.ring, a.holes, 'water'); continue; }
      if (/swim/.test(a.tag)) { g.beginPath(); trace(g, a.ring); g.strokeStyle = '#CFC9BB'; g.lineWidth = 1.4; g.stroke(); }
      g.globalCompositeOperation = 'destination-out';
      fillAreas(a.ring, a.holes, 'water');
      g.globalCompositeOperation = 'source-over';
    }
    if (!urb) urban();
    if (!cls && fine) paintDetails(g, vis);
    // Roads: paths first, then roads by rank so bigger roads win at junctions.
    const list = drawn.filter((r) => styles.get(r) && !styles.get(r).hide && styles.get(r).T !== T_ZEBRA && !(fine && deckSrc.has(r.id)) && vis(r.pts))
      .sort((a, b) => (styles.get(a).rank || 0) - (styles.get(b).rank || 0) || styles.get(a).layer - styles.get(b).layer);
    for (const r of list) {
      const s = styles.get(r);
      g.strokeStyle = cls ? style(s.vehicle ? 'road' : 'path') : `${s.col}`;
      // In the fine canvas paint stays a little inside the ribbon (and its tapered ends) so the shader's edge
      // jitter never shows it.
      g.lineWidth = Math.max(0.5, Math.min(s.hw, s.h0 ?? s.hw, s.h1 ?? s.hw) * 2 + (fine ? -0.35 : (s.F & F_CURB ? 0.6 : 0)));
      strokeLine(g, r.pts);
    }
    {   // the Krog Street Tunnel's road bed (OSM east of the data edge is not in the pack)
      const K = KROG;
      g.strokeStyle = style('road'); g.lineWidth = 2 * K.half + 4;   // the walls hide the overlap
      strokeLine(g, [K.ax - K.ux * 10, K.az - K.uz * 10, K.ax + K.ux * 132, K.az + K.uz * 132]);
    }
    g.fillStyle = style('road');
    for (const [cx, cz, ax, az, bx, bz] of fillets) {
      if (cx < x0 || cx > x1 || cz < z0 || cz > z1) continue;
      g.beginPath(); g.moveTo(cx, cz); g.lineTo(ax, az); g.quadraticCurveTo(cx, cz, bx, bz); g.closePath(); g.fill();
    }
    g.fillStyle = style('building');
    for (const b of W.buildings) {
      if (b.part || b.type === 'roof' || !vis(b.ring)) continue;
      g.beginPath(); trace(g, b.ring); g.fill();
    }
    if (cls) {  // what you stand on, on top of a deck
      for (const d of decks) {
        fillAreas(d.ring, null, d.kind === 'lid' ? 'plaza' : 'concrete');
        for (const lr of lawnRings(d)) fillAreas(lr, null, 'lawn');
        g.strokeStyle = style('road');
        for (const r of drawn) if (d.src.has(r.id)) { g.lineWidth = r.width; strokeLine(g, r.pts); }
      }
    }
  }

  // Painter's details at 1 m/px: parking stalls along aisles, pitch lines, leaf litter, clay.
  function paintDetails(g, vis) {
    const rnd = mulberry(1234567);
    for (const { a, key } of areas) {
      if (!vis(a.ring)) continue;
      if (key === 'wood' || key === 'clay') {
        const [bx0, bz0, bx1, bz1] = bbox(a.ring), N = Math.min(6000, ((bx1 - bx0) * (bz1 - bz0)) / 5);
        const cols = key === 'wood' ? ['#5E4A2E', '#6B5A36', '#3F4626', '#5B633A', '#71603C'] : ['#97492F', '#B8694A', '#8A4430', '#B0603F'];
        g.save(); g.beginPath(); trace(g, a.ring); g.clip();
        g.globalAlpha = 0.45;
        for (let i = 0; i < N; i++) {
          g.fillStyle = cols[(rnd() * cols.length) | 0];
          g.beginPath(); g.ellipse(bx0 + rnd() * (bx1 - bx0), bz0 + rnd() * (bz1 - bz0), 0.5 + rnd() * 1.6, 0.4 + rnd() * 1.0, rnd() * 3.14, 0, Math.PI * 2); g.fill();
        }
        g.restore();
      }
      if (a.kind === 'pitch') pitchLines(g, a);
    }
    // Stalls on both sides of the aisles (service roads) inside surface lots.
    g.strokeStyle = 'rgba(214,212,204,0.6)'; g.lineWidth = 0.2;
    for (const { a, bb } of parkingLots) {
      if (!vis(a.ring)) continue;
      const aisles = drawn.filter((r) => {
        if (r.kind !== 'service') return false;
        const m = (r.pts.length >> 2) << 1, x = r.pts[m], z = r.pts[m + 1];
        return x > bb[0] && x < bb[2] && z > bb[1] && z < bb[3] && inRing(x, z, a.ring);
      });
      if (!aisles.length) continue;
      g.save(); g.beginPath(); trace(g, a.ring); g.clip(); g.beginPath();
      for (const r of aisles) {
        const p = r.pts, hw = r.width / 2;
        for (let i = 0; i < p.length - 2; i += 2) {
          const ax = p[i], az = p[i + 1], L = Math.hypot(p[i + 2] - ax, p[i + 3] - az);
          if (L < 4) continue;
          const tx = (p[i + 2] - ax) / L, tz = (p[i + 3] - az) / L;
          for (let d = 1.4; d < L - 1.2; d += 2.75) for (const sd of [-1, 1]) {
            const px = ax + tx * d, pz = az + tz * d;
            g.moveTo(px - tz * sd * (hw + 0.3), pz + tx * sd * (hw + 0.3)); g.lineTo(px - tz * sd * (hw + 5.6), pz + tx * sd * (hw + 5.6));
          }
        }
      }
      g.stroke(); g.restore();
    }
  }

  function pitchLines(g, a) {
    const R = minAreaRect(a.ring);
    if (!R || R.S < 8) return;
    const tag = a.tag || '';
    g.save(); g.translate(R.cx, R.cz); g.rotate(Math.atan2(R.uz, R.ux));
    g.strokeStyle = 'rgba(246,246,240,0.92)'; g.lineWidth = 0.32;
    const box = (x, z, w, h) => g.strokeRect(x - w / 2, z - h / 2, w, h);
    if (/american_football/.test(tag)) {
      const s = Math.min(R.L / 112, R.S / 51, 1.3), L = 109.7 * s, Wd = 48.8 * s, ez = 9.14 * s;
      g.fillStyle = '#356F32';
      g.fillRect(-L / 2, -Wd / 2, ez, Wd); g.fillRect(L / 2 - ez, -Wd / 2, ez, Wd);
      box(0, 0, L, Wd);
      g.beginPath();
      for (let k = 0; k <= 20; k++) { const x = -L / 2 + ez + k * 4.572 * s; g.moveTo(x, -Wd / 2); g.lineTo(x, Wd / 2); }
      g.stroke();
    } else if (/soccer|multi/.test(tag) || (a.kind === 'pitch' && !tag && R.L > 60)) {
      const s = Math.min(R.L / 108, R.S / 71, 1.2), L = 105 * s, Wd = 68 * s;
      box(0, 0, L, Wd);
      g.beginPath(); g.moveTo(0, -Wd / 2); g.lineTo(0, Wd / 2); g.stroke();
      g.beginPath(); g.arc(0, 0, 9.15 * s, 0, Math.PI * 2); g.stroke();
      for (const sg of [-1, 1]) { box(sg * (L / 2 - 8.25 * s), 0, 16.5 * s, 40.3 * s); box(sg * (L / 2 - 2.75 * s), 0, 5.5 * s, 18.3 * s); }
    } else if (/tennis/.test(tag) && R.L > 20 && R.L < 42 && R.S > 9 && R.S < 24) {
      const L = 23.77, Wd = 10.97;
      box(0, 0, L, Wd); box(0, 0, L, 8.23);
      g.beginPath(); g.moveTo(0, -Wd / 2); g.lineTo(0, Wd / 2);
      for (const sg of [-1, 1]) { g.moveTo(sg * 6.4, -4.115); g.lineTo(sg * 6.4, 4.115); }
      g.moveTo(-6.4, 0); g.lineTo(6.4, 0); g.stroke();
    } else if (/baseball|softball/.test(tag)) {
      // Home plate is the sharpest corner of the field; the infield is a clay fan with a grass diamond.
      const r = a.ring, n = r.length / 2;
      let best = -1, bc = 2;
      for (let i = 0; i < n; i++) {
        const p0 = (i + n - 1) % n, p1 = (i + 1) % n;
        const ax = r[p0 * 2] - r[i * 2], az = r[p0 * 2 + 1] - r[i * 2 + 1], bx = r[p1 * 2] - r[i * 2], bz = r[p1 * 2 + 1] - r[i * 2 + 1];
        const c = (ax * bx + az * bz) / ((Math.hypot(ax, az) * Math.hypot(bx, bz)) || 1);
        if (Math.abs(c) < 0.45 && Math.hypot(ax, az) > 15 && Math.hypot(bx, bz) > 15 && (best < 0 || Math.abs(c) < bc)) { best = i; bc = Math.abs(c); }
      }
      g.restore();
      if (best < 0) return;
      const hx = r[best * 2], hz = r[best * 2 + 1];
      let fx = R.cx - hx, fz = R.cz - hz; const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
      const sc = /softball/.test(tag) ? 0.67 : 1;
      g.save(); g.translate(hx, hz); g.rotate(Math.atan2(fz, fx));
      g.fillStyle = '#A0583C';
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 29 * sc, -Math.PI / 4, Math.PI / 4); g.closePath(); g.fill();
      g.fillStyle = '#3F8F3A';
      const b = 27.43 * sc * 0.86;
      g.beginPath(); g.moveTo(2.5 * sc, 0); g.lineTo(2.5 * sc + b * 0.707, -b * 0.707); g.lineTo(2.5 * sc + b * 1.414, 0); g.lineTo(2.5 * sc + b * 0.707, b * 0.707); g.closePath(); g.fill();
      g.fillStyle = '#A0583C';
      g.beginPath(); g.arc(18.4 * sc, 0, 2.7 * sc, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(0, 0, 4 * sc, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(246,246,240,0.9)'; g.lineWidth = 0.3;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(100 * 0.707, -100 * 0.707); g.moveTo(0, 0); g.lineTo(100 * 0.707, 100 * 0.707); g.stroke();
    }
    g.restore();
  }

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function coverTexture(bounds, ppm, fine) {
    const [x0, z0, x1, z1] = bounds, w = Math.ceil((x1 - x0) * ppm), h = Math.ceil((z1 - z0) * ppm);
    const c = canvas(w, h), g = c.getContext('2d');
    g.setTransform(w / (x1 - x0), 0, 0, h / (z1 - z0), (-x0 * w) / (x1 - x0), (-z0 * h) / (z1 - z0));
    paint(g, false, bounds, fine);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = false;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = Math.min(8, ctx.renderer.capabilities.getMaxAnisotropy());
    ctx.renderer.initTexture(tex);
    c.width = c.height = 1;  // uploaded; free the pixels
    return tex;
  }
  function classRaster(bounds, ppm) {
    const [x0, z0, x1, z1] = bounds, w = Math.ceil((x1 - x0) * ppm), h = Math.ceil((z1 - z0) * ppm);
    const c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true });
    g.setTransform(w / (x1 - x0), 0, 0, h / (z1 - z0), (-x0 * w) / (x1 - x0), (-z0 * h) / (z1 - z0));
    paint(g, true, bounds, false);
    const px = g.getImageData(0, 0, w, h).data, data = new Uint8Array(w * h);
    let last = CLS.grass;
    for (let i = 0; i < w * h; i++) {          // antialiased edges blend codes: keep the last clean one
      // (a blend can land on a third code, parking + none = water, so a code counts only where a neighbour agrees)
      const R = px[i * 4], k = Math.round(R / 25);
      if (Math.abs(R - k * 25) <= 5 && k < CLASSES.length && (R === px[(i - 1) * 4] || R === px[(i - w) * 4])) last = k;
      data[i] = last;
    }
    c.width = c.height = 1;
    return { x0, z0, sx: w / (x1 - x0), sz: h / (z1 - z0), w, h, data };
  }

  const fineB = [FX0, FZ0, FX1, FZ1], allB = [T.x0, T.z0, T.xMax, T.zMax];
  const texF = coverTexture(fineB, lowMem ? 0.5 : 1, true);
  const texC = coverTexture(allB, 0.25, false);
  const clsF = classRaster(fineB, 0.5), clsC = classRaster(allB, 0.125);
  const tPaint = performance.now();

  // ---------------------------------------------------------------- terrain
  const terrainMat = look.litMaterial({
    uniforms: {
      uCovF: { value: texF }, uCovC: { value: texC },
      uRF: { value: new THREE.Vector4(FX0, FZ0, 1 / (FX1 - FX0), 1 / (FZ1 - FZ0)) },
      uRC: { value: new THREE.Vector4(T.x0, T.z0, 1 / (T.xMax - T.x0), 1 / (T.zMax - T.z0)) },
      uWater: { value: look.linV('#4C7F95') },
    },
    fragmentPars: TERRAIN_PARS,
    fragmentMain: TERRAIN_MAIN,
  });
  // A vertical strip under a list of edge points [x, y, z, ...]: hides cracks between resolutions.
  function skirtGeometry(pts, drop) {
    const n = pts.length / 3, pos = new Float32Array(n * 6), nor = new Float32Array(n * 6), idx = [];
    for (let i = 0; i < n; i++) {
      pos.set([pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2], pts[i * 3], pts[i * 3 + 1] - drop, pts[i * 3 + 2]], i * 6);
      nor.set([0, 1, 0, 0, 1, 0], i * 6);
      if (i < n - 1) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, c, b, d, a, c, b, c, d, b); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
    return g;
  }
  const gridPt = (i, j) => [T.x0 + i * T.dx, T.H[j * T.nx + i], T.z0 + j * T.dx];
  const edge = (i0, j0, i1, j1, st) => { const o = []; const n = Math.max(Math.abs(i1 - i0), Math.abs(j1 - j0)) / st; for (let k = 0; k <= n; k++) o.push(...gridPt(i0 + Math.sign(i1 - i0) * k * st, j0 + Math.sign(j1 - j0) * k * st)); return o; };

  // Fine tiles: 5 m grid, at most `size` cells a side (core about 500 m; each east box is one mesh, so the east costs
  // 3 calls at most), skirts on each region's boundary.
  let fineTris = 0;
  function fineTiles(I0, J0, I1, J1, size, tag) {
    const NTX = Math.ceil((I1 - I0) / size), NTZ = Math.ceil((J1 - J0) / size);
    for (let a = 0; a < NTX; a++) for (let b = 0; b < NTZ; b++) {
      const i0 = I0 + Math.round((a * (I1 - I0)) / NTX), i1 = I0 + Math.round(((a + 1) * (I1 - I0)) / NTX);
      const j0 = J0 + Math.round((b * (J1 - J0)) / NTZ), j1 = J0 + Math.round(((b + 1) * (J1 - J0)) / NTZ);
      const parts = [T.gridGeometry(i0, j0, i1, j1, 1)];
      if (b === 0) parts.push(skirtGeometry(edge(i0, j0, i1, j0, 1), 4));
      if (b === NTZ - 1) parts.push(skirtGeometry(edge(i0, j1, i1, j1, 1), 4));
      if (a === 0) parts.push(skirtGeometry(edge(i0, j0, i0, j1, 1), 4));
      if (a === NTX - 1) parts.push(skirtGeometry(edge(i1, j0, i1, j1, 1), 4));
      const geo = parts.length > 1 ? ctx.utils.mergeGeometries(parts) : parts[0];
      geo.computeBoundingSphere();
      fineTris += geo.index.count / 3;
      const m = new THREE.Mesh(geo, terrainMat);
      m.name = `ground:tile:${tag}${a},${b}`;
      group.add(m);
    }
  }
  fineTiles(I0, J0, I1, J1, 100, '');
  EAST.forEach(([i0, j0, i1, j1], k) => fineTiles(i0, j0, i1, j1, 1e9, `e${k}:`));

  // Outer: one 20 m grid over the whole map with the fine regions cut out, their skirts, and a far ring to ~9 km.
  {
    const go = T.gridGeometry(0, 0, T.nx - 1, T.nz - 1, 4);
    const cols = (T.nx - 1) / 4, rows = (T.nz - 1) / 4, src = go.index.array, keep = new Uint32Array(src.length);
    const cut = [[I0, J0, I1, J1], ...EAST];
    let q = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (cut.some(([a0, b0, a1, b1]) => c * 4 >= a0 && c * 4 + 4 <= a1 && r * 4 >= b0 && r * 4 + 4 <= b1)) continue;
      const k = (r * cols + c) * 6;
      for (let e = 0; e < 6; e++) keep[q++] = src[k + e];
    }
    go.setIndex(new THREE.BufferAttribute(keep.slice(0, q), 1));
    const parts = [go];
    for (const [i0, j0, i1, j1] of cut) {
      for (const [a0, b0, a1, b1] of [[i0, j0, i1, j0], [i0, j1, i1, j1], [i0, j0, i0, j1], [i1, j0, i1, j1]]) parts.push(skirtGeometry(edge(a0, b0, a1, b1, 4), 4));
    }
    // Far ring: the map's edge at 20 m spacing, pushed outward and down so it slips under the horizon.
    const loop = [];
    for (let i = 0; i < T.nx - 1; i += 4) loop.push([i, 0]);
    for (let j = 0; j < T.nz - 1; j += 4) loop.push([T.nx - 1, j]);
    for (let i = T.nx - 1; i > 0; i -= 4) loop.push([i, T.nz - 1]);
    for (let j = T.nz - 1; j > 0; j -= 4) loop.push([0, j]);
    let hm = 0;
    for (const [i, j] of loop) hm += T.H[j * T.nx + i];
    hm /= loop.length;
    const D = [0, 300, 1000, 2500, 6500], n = loop.length, rp = new Float32Array(n * D.length * 3), rn = new Float32Array(n * D.length * 3), ri = [];
    const mx = (T.x0 + T.xMax) / 2, mz = (T.z0 + T.zMax) / 2;
    loop.forEach(([i, j], k) => {
      const [x, y, z] = gridPt(i, j), l = Math.hypot(x - mx, z - mz), ux = (x - mx) / l, uz = (z - mz) / l;
      const hs = [y, y + (hm - y) * 0.6, hm, hm - 12, hm - 80];
      D.forEach((d, r) => { rp.set([x + ux * d, hs[r], z + uz * d], (r * n + k) * 3); rn.set([0, 1, 0], (r * n + k) * 3); });
    });
    for (let r = 0; r < D.length - 1; r++) for (let k = 0; k < n; k++) {
      const a = r * n + k, b = r * n + ((k + 1) % n), c = a + n, d = b + n;
      ri.push(a, c, b, b, c, d, a, b, c, b, d, c);
    }
    const ring = new THREE.BufferGeometry();
    ring.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    ring.setAttribute('normal', new THREE.BufferAttribute(rn, 3));
    ring.setIndex(new THREE.BufferAttribute(new Uint32Array(ri), 1));
    parts.push(ring);
    const geo = ctx.utils.mergeGeometries(parts);
    const m = new THREE.Mesh(geo, terrainMat);
    m.name = 'ground:outer';
    m.frustumCulled = false;
    group.add(m);
  }
  const tTerrain = performance.now();

  // ---------------------------------------------------------------- roads and paths
  const roadMat = look.litMaterial({
    vertexColors: true,
    vertexPars: ROAD_VERT_PARS,
    vertexMain: 'vRoad = aRoad;',
    vertexWorld: ROAD_VERT_WORLD,
    fragmentPars: ROAD_PARS,
    fragmentMain: ROAD_MAIN,
    uniforms: { uYellow: { value: look.linV('#E2B227') }, uWhite: { value: look.linV('#EDEDE6') }, uCurb: { value: look.linV('#BDB7AA') }, uMortar: { value: look.linV('#B9A894') }, uBrick: { value: look.linV('#9C5B45') } },
  });
  const RB = 3, bw = (FX1 - FX0) / RB, bh = (FZ1 - FZ0) / RB;
  const blockOf = (x, z) => Math.min(RB - 1, Math.max(0, Math.floor((x - FX0) / bw))) + RB * Math.min(RB - 1, Math.max(0, Math.floor((z - FZ0) / bh)));
  const batches = new Map();
  const batch = (k) => { let b = batches.get(k); if (!b) batches.set(k, (b = { pos: [], col: [], road: [], misc: [], idx: [], n: 0 })); return b; };
  const colCache = new Map();
  const linCol = (hex) => { let c = colCache.get(hex); if (!c) colCache.set(hex, (c = look.lin(hex))); return c; };
  const vert = (b, x, y, z, u, v, hw, code, jf, layer, col) => {
    b.pos.push(x, y, z); b.col.push(col.r, col.g, col.b); b.road.push(u, v, hw, code); b.misc.push(jf, layer);
    return b.n++;
  };

  // Junctions: nodes where three or more way-ends meet. Markings fade and curbs drop (curb cuts) around them.
  const nodes = new Map();
  for (const r of drawn) {
    if (!styles.get(r)) continue;
    const p = r.pts, n = p.length / 2, hw = styles.get(r).hw;
    for (let i = 0; i < n; i++) {
      const k = nodeKey(p[i * 2], p[i * 2 + 1]);
      let e = nodes.get(k);
      if (!e) nodes.set(k, (e = { deg: 0, w1: 0, w2: 0 }));
      e.deg += i === 0 || i === n - 1 ? 1 : 2;
      if (hw > e.w1) { e.w2 = e.w1; e.w1 = hw; } else if (hw > e.w2) e.w2 = hw;
    }
  }

  // Paths that cross a road without sharing a node (crosswalks mapped curb to curb) also get curb cuts.
  const PC = 50, pathCells = new Map();
  for (const r of drawn) {
    const st = styles.get(r);
    if (!st || st.vehicle) continue;
    for (let i = 0; i < r.pts.length - 2; i += 2) {
      const ax = r.pts[i], az = r.pts[i + 1], bx = r.pts[i + 2], bz = r.pts[i + 3];
      for (let cx = Math.floor(Math.min(ax, bx) / PC); cx <= Math.floor(Math.max(ax, bx) / PC); cx++)
        for (let cz = Math.floor(Math.min(az, bz) / PC); cz <= Math.floor(Math.max(az, bz) / PC); cz++) {
          const k = `${cx},${cz}`;
          if (!pathCells.has(k)) pathCells.set(k, []);
          pathCells.get(k).push([ax, az, bx, bz, st.hw]);
        }
    }
  }
  function pathCuts(p, out) {   // [arc length, radius] where a path crosses polyline p
    let s = 0;
    for (let i = 0; i < p.length - 2; i += 2) {
      const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3], L = Math.hypot(bx - ax, bz - az), seen = new Set();
      for (let cx = Math.floor(Math.min(ax, bx) / PC); cx <= Math.floor(Math.max(ax, bx) / PC); cx++)
        for (let cz = Math.floor(Math.min(az, bz) / PC); cz <= Math.floor(Math.max(az, bz) / PC); cz++)
          for (const q of pathCells.get(`${cx},${cz}`) || []) {
            if (seen.has(q)) continue;
            seen.add(q);
            const rx = bx - ax, rz = bz - az, sx = q[2] - q[0], sz = q[3] - q[1], den = rx * sz - rz * sx;
            if (Math.abs(den) < 1e-9) continue;
            const t = ((q[0] - ax) * sz - (q[1] - az) * sx) / den, u = ((q[0] - ax) * rz - (q[1] - az) * rx) / den;
            if (t >= 0 && t <= 1 && u >= 0 && u <= 1) out.push([s + t * L, q[4] + 1.0]);
          }
      s += L;
    }
  }

  // Sample a polyline every <= 3 m. Each sample: x, z, arc length, tangent, miter scale.
  function resample(p, step = 3) {
    const out = [], n = p.length / 2;
    let s = 0;
    for (let i = 0; i < n - 1; i++) {
      const ax = p[i * 2], az = p[i * 2 + 1], bx = p[i * 2 + 2], bz = p[i * 2 + 3], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.05) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L, k = Math.max(1, Math.ceil(L / step));
      for (let j = 0; j < k; j++) out.push({ x: ax + ((bx - ax) * j) / k, z: az + ((bz - az) * j) / k, s: s + (L * j) / k, tx, tz, m: 1, corner: j === 0, node: j === 0 ? i : -1 });
      s += L;
    }
    if (!out.length) return out;
    const l = out[out.length - 1];
    out.push({ x: p[n * 2 - 2], z: p[n * 2 - 1], s, tx: l.tx, tz: l.tz, m: 1, corner: false, node: n - 1 });
    for (let q = 1; q < out.length - 1; q++) {
      const o = out[q];
      if (!o.corner) continue;
      const pr = out[q - 1];
      let ax = pr.tx + o.tx, az = pr.tz + o.tz;
      const al = Math.hypot(ax, az);
      if (al < 1e-3) continue;
      ax /= al; az /= al;
      o.m = 1 / Math.max(0.5, ax * o.tx + az * o.tz);
      o.tx = ax; o.tz = az;
    }
    return out;
  }

  let roadTris = 0;
  for (const r of drawn) {
    const st = styles.get(r);
    if (!st || st.hide || !roadIn(r)) continue;
    const P = flip.get(r) || r.pts, zebra = st.T === T_ZEBRA, apron = st.vehicle && st.T !== T_ASPHALT;
    // Crosswalk paint stays on the carriageway: sampled every 0.5 m, kept where a vehicle road is under it. Concrete
    // and brick drives stop at the edge of the street they join.
    const S = resample(P, zebra ? 0.5 : apron ? 1 : 3);
    if (S.length < 2) continue;
    const hw = st.hw, curb = (st.F & F_CURB) !== 0;
    // cross-section: [u, dy, curbShare]
    const prof = [];
    const m = Math.max(1, Math.ceil((2 * hw) / 5));
    if (curb) prof.push([-(hw + 0.3), -0.07, 0], [-(hw + 0.3), 0, 1], [-hw, 0, 1]);
    for (let k = 0; k <= m; k++) prof.push([-hw + (2 * hw * k) / m, 0, 0]);
    if (curb) prof.push([hw, 0, 1], [hw + 0.3, 0, 1], [hw + 0.3, -0.07, 0]);
    // junction cuts along this road
    const cuts = [];
    if (st.vehicle) for (const o of S) {
      if (o.node < 0) continue;
      const e = nodes.get(nodeKey(P[o.node * 2], P[o.node * 2 + 1]));
      if (!e || e.deg < 3) continue;
      const ow = e.w1 === hw ? e.w2 : e.w1;
      cuts.push([o.s, ow + filletR(hw, ow) - 2]);   // curb back in full where the curb return ends
    }
    if (curb) pathCuts(P, cuts);
    const jfAt = (s) => { let d = Infinity; for (const [cs, R] of cuts) d = Math.min(d, Math.abs(s - cs) - R); return Math.max(0, Math.min(1, d / 2)); };
    const lift = !NEVER_LIFT.has(r.kind) && !drawTunnel.has(r.id);
    const code = st.T + 8 * st.F + 512 * (st.lanes || 0) + 8192 * (st.bike || 0) + 32768 * (st.park || 0) + 131072 * (st.lb || 0), col = linCol(st.col);
    // Taper factor on the half width at arc length s (see h0 / h1); markings keep the untapered u so they squeeze too.
    const L = S[S.length - 1].s, TL = Math.min(30, L / 2), h0 = st.h0 ?? hw, h1 = st.h1 ?? hw;
    const kAt = (s) => Math.min(1, h0 < hw ? (h0 + (hw - h0) * Math.min(1, s / TL)) / hw : 1, h1 < hw ? (h1 + (hw - h1) * Math.min(1, (L - s) / TL)) / hw : 1);
    // Samples are up to a few metres apart: lift a row by how far the ground between it and its neighbours bulges
    // above the straight line, so ribbons never dip under a crest (off decks; motorways in the trench never lift).
    const bump = (k) => { let e = 0; for (const q of [k - 1, k + 1]) { const o2 = S[q]; if (!o2) continue; const mx = (S[k].x + o2.x) / 2, mz = (S[k].z + o2.z) / 2; e = Math.max(e, H(mx, mz) - (H(S[k].x, S[k].z) + H(o2.x, o2.z)) / 2); } return e; };
    const rows = S.map((o, k) => {
      const bk = lift ? bump(k) : 0;
      const d = lift ? deckAt(o.x, o.z) : null;
      const on = d && (d.src.has(r.id) || Math.abs(o.tx * d.dx + o.tz * d.dz) > 0.6) ? d : null;
      const jf = st.vehicle ? jfAt(o.s) : 1;
      const sx = -o.tz, sz = o.tx, kk = kAt(o.s);
      return {
        o, jf, inside: inFine(o.x, o.z, 2) && (!zebra || (nearVeh(o.x, o.z)?.d ?? 1) < -0.3) && !(apron && (nearVeh(o.x, o.z, st.rank)?.d ?? 1) < 0),
        v: prof.map(([u, dy, cs]) => {
          const ut = Math.sign(u) * (Math.min(Math.abs(u), hw) * kk + Math.max(0, Math.abs(u) - hw));
          const x = o.x + sx * ut * o.m, z = o.z + sz * ut * o.m;
          return [x, (on ? deckH(on, x, z) : H(x, z)) + st.lift + dy + (on ? 0 : bk) + cs * CURB_H * jf, z, u];
        }),
      };
    });
    let lastB = null, prevBase = -1;
    for (let k = 0; k < rows.length - 1; k++) {
      const A = rows[k], B = rows[k + 1];
      if (!A.inside || !B.inside) { lastB = null; continue; }
      const b = batch(blockOf((A.o.x + B.o.x) / 2, (A.o.z + B.o.z) / 2));
      const emitRow = (R) => { const base = b.n; for (const [x, y, z, u] of R.v) vert(b, x, y, z, u, R.o.s, hw, code, R.jf, st.layer, col); return base; };
      const a0 = lastB === b ? prevBase : emitRow(A);
      const b0 = emitRow(B);
      for (let q = 0; q < prof.length - 1; q++) { b.idx.push(a0 + q, a0 + q + 1, b0 + q, a0 + q + 1, b0 + q + 1, b0 + q); roadTris += 2; }
      lastB = b; prevBase = b0;
    }
  }
  // Curb returns in the road mesh too (asphalt, no markings), so a junction's corners get the ribbons' shade and grain
  // instead of the terrain's.
  {
    const ca = linCol('#55565A'), N = 6;
    for (const [cx, cz, ax, az, bx, bz] of fillets) {
      if (!inFine(cx, cz, 2) || deckAt(cx, cz)) continue;
      const b = batch(blockOf(cx, cz)), base = b.n;
      vert(b, cx, H(cx, cz) + 0.04, cz, 0, 0, 0, T_ASPHALT, 0, 2.0, ca);
      for (let i = 0; i <= N; i++) {
        const t = i / N, x = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * cx + t * t * bx, z = (1 - t) * (1 - t) * az + 2 * (1 - t) * t * cz + t * t * bz;
        vert(b, x, H(x, z) + 0.04, z, 0, 0, 0, T_ASPHALT, 0, 2.0, ca);
      }
      const up = (az - cz) * (bx - cx) - (ax - cx) * (bz - cz) > 0;
      for (let i = 0; i < N; i++) { if (up) b.idx.push(base, base + 1 + i, base + 2 + i); else b.idx.push(base, base + 2 + i, base + 1 + i); roadTris++; }
    }
  }
  const toMesh = (b, name) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    g.setAttribute('aRoad', new THREE.Float32BufferAttribute(b.road, 4));
    g.setAttribute('aMisc', new THREE.Float32BufferAttribute(b.misc, 2));
    g.setIndex(b.idx);
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, roadMat);
    m.name = name;
    return m;
  };
  for (const [k, b] of batches) if (b.idx.length) group.add(toMesh(b, `ground:roads:${k}`));
  const tRoads = performance.now();

  // ---------------------------------------------------------------- deck structures, parapets, collision
  const DB = { pos: [], col: [], road: [], misc: [], idx: [], n: 0 };
  const cTop = linCol('#BDB7AA'), cPlaza = linCol('#C3BDAF'), cSide = linCol('#B3AEA2'), cUnder = linCol('#8E8A82'), cLawn = linCol('#6B9A45'), cYard = linCol(COVER.yard[0]);
  const plain = T_PLAIN, quad = (a, b, c, d) => DB.idx.push(a, b, c, c, b, d, a, c, b, c, d, b);
  // Vehicle roads near a deck: where one crosses a parapet line at the deck's height (a ramp leaving the side of a
  // flyover, a lot drive at a footbridge end), that piece of parapet is left open.
  const joins = W.roads.filter((r) => !r.tunnel && RANK[r.kind] !== undefined && decks.some((d) => {
    const b = bbox(r.pts);
    return b[0] < d.bb[2] + 10 && b[2] > d.bb[0] - 10 && b[1] < d.bb[3] + 10 && b[3] > d.bb[1] - 10;
  }));
  const roadThrough = (x, z, y) => joins.some((r) => {
    if (!r.bridge && Math.abs(H(x, z) - y) > 1.2) return false;
    for (let p = r.pts, i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < r.width / 2 + 0.3) return true;
    }
    return false;
  });
  for (const d of decks) {
    const r = d.ring, n = r.length / 2, h = (x, z) => deckH(d, x, z);
    const contour = [];
    for (let i = 0; i < n; i++) contour.push(new THREE.Vector2(r[i * 2], r[i * 2 + 1]));
    const tris = THREE.ShapeUtils.triangulateShape(contour, []);
    // the Krog lid is the embankment's grassy top (lawn shading, like the terrain's yard paint around it)
    const top = d.walls ? cYard : d.kind === 'lid' ? cPlaza : cTop, topT = d.walls ? T_LAWN : plain;
    const tb = DB.n;
    for (let i = 0; i < n; i++) vert(DB, r[i * 2], h(r[i * 2], r[i * 2 + 1]) + 0.01, r[i * 2 + 1], 0, 0, 0, topT, 1, 0.5, top);
    const bb = DB.n;
    for (let i = 0; i < n; i++) vert(DB, r[i * 2], h(r[i * 2], r[i * 2 + 1]) - DECK_T, r[i * 2 + 1], 0, 0, 0, plain, 1, 0, cUnder);
    for (const [a, b, c] of tris) DB.idx.push(tb + a, tb + b, tb + c, tb + a, tb + c, tb + b, bb + a, bb + c, bb + b, bb + a, bb + b, bb + c);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 0.05) continue;
      const ex = (bx - ax) / L, ez = (bz - az) / L, nx = -ez, nz = ex;   // inward for a CCW (positive area) ring
      // Edges along the travel direction get a parapet, unless another deck continues past them (a sidewalk
      // bridge mapped beside its road). ponytail: tests the edge midpoint only; partial overlaps keep the wall.
      const ox = (ax + bx) / 2 - nx * 0.6, oz = (az + bz) / 2 - nz * 0.6;
      const para = Math.abs(ex * d.dx + ez * d.dz) > 0.64 &&
        !decks.some((e) => e !== d && inRing(ox, oz, e.ring) && Math.abs(deckH(e, ox, oz) - deckH(d, ox, oz)) < 0.6);
      const s = DB.n;
      vert(DB, ax, h(ax, az) + 0.01, az, 0, 0, 0, plain, 1, 0, cSide); vert(DB, bx, h(bx, bz) + 0.01, bz, 0, 0, 0, plain, 1, 0, cSide);
      vert(DB, ax, h(ax, az) - DECK_T, az, 0, 0, 0, plain, 1, 0, cSide); vert(DB, bx, h(bx, bz) - DECK_T, bz, 0, 0, 0, plain, 1, 0, cSide);
      quad(s, s + 2, s + 1, s + 3);
      if (!para) continue;
      // parapet in pieces of <= 4 m (the collision top follows the slope); pieces a road passes through stay open
      const pieces = Math.ceil(L / 4);
      for (let k = 0; k < pieces; k++) {
        const t0 = k / pieces, t1 = (k + 1) / pieces, x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
        const h0 = h(x0, z0), h1 = h(x1, z1), hh = Math.max(h0, h1);
        if (roadThrough(x0, z0, hh) || roadThrough((x0 + x1) / 2, (z0 + z1) / 2, hh) || roadThrough(x1, z1, hh)) continue;
        const ix = nx * 0.32, iz = nz * 0.32, p = DB.n;
        vert(DB, x0, h0 + 1, z0, 0, 0, 0, plain, 1, 0, cSide); vert(DB, x1, h1 + 1, z1, 0, 0, 0, plain, 1, 0, cSide);
        vert(DB, x0 + ix, h0 + 1, z0 + iz, 0, 0, 0, plain, 1, 0, cSide); vert(DB, x1 + ix, h1 + 1, z1 + iz, 0, 0, 0, plain, 1, 0, cSide);
        vert(DB, x0 + ix, h0, z0 + iz, 0, 0, 0, plain, 1, 0, cSide); vert(DB, x1 + ix, h1, z1 + iz, 0, 0, 0, plain, 1, 0, cSide);
        vert(DB, x0, h0 + 0.01, z0, 0, 0, 0, plain, 1, 0, cSide); vert(DB, x1, h1 + 0.01, z1, 0, 0, 0, plain, 1, 0, cSide);
        quad(p, p + 2, p + 1, p + 3); quad(p + 2, p + 4, p + 3, p + 5); quad(p, p + 6, p + 1, p + 7);
        ctx.collide.addPolygon(new Float32Array([x0, z0, x1, z1, x1 + nx * 0.35, z1 + nz * 0.35, x0 + nx * 0.35, z0 + nz * 0.35]), { top: hh + 1.0, bottom: hh - DECK_T - 0.5, id: `ground:parapet:${d.id}` });
      }
    }
    if (d.walls) {   // tunnel side walls under a lid, along the road (t) at s = +-half, with colliders
      const K = d.walls, P = (t, s) => [K.ax + K.ux * t - K.uz * s, K.az + K.uz * t + K.ux * s];
      for (const sg of [-1, 1]) {
        const [x0, z0] = P(K.t0, sg * K.half), [x1, z1] = P(K.t1, sg * K.half), s = DB.n;
        vert(DB, x0, K.under, z0, 0, 0, 0, plain, 1, 0, cSide); vert(DB, x1, K.under, z1, 0, 0, 0, plain, 1, 0, cSide);
        vert(DB, x0, K.y0 - 0.4, z0, 0, 0, 0, plain, 1, 0, cSide); vert(DB, x1, K.y0 - 0.4, z1, 0, 0, 0, plain, 1, 0, cSide);
        quad(s, s + 2, s + 1, s + 3);
        const [x2, z2] = P(K.t1, sg * (K.half + 0.4)), [x3, z3] = P(K.t0, sg * (K.half + 0.4));
        ctx.collide.addPolygon(new Float32Array([x0, z0, x1, z1, x2, z2, x3, z3]), { top: K.top, bottom: K.y0 - 1, id: `ground:wall:${d.id}`, walkable: false });
      }
    }
    for (const lr of lawnRings(d)) {
      const m = lr.length / 2, base = DB.n, c2 = [];
      for (let i = 0; i < m; i++) { vert(DB, lr[i * 2], h(lr[i * 2], lr[i * 2 + 1]) + 0.07, lr[i * 2 + 1], 0, 0, 0, T_LAWN, 1, 1.0, cLawn); c2.push(new THREE.Vector2(lr[i * 2], lr[i * 2 + 1])); }
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(c2, [])) DB.idx.push(base + a, base + b, base + c, base + a, base + c, base + b);
    }
    // Walkable deck: strips across the travel direction, each flat, at most ~4 cm apart in height.
    const step = Math.min(25, Math.max(0.75, 0.04 / Math.max(Math.abs(d.g), 1e-4)));
    const proj = (x, z) => (x - d.cx) * d.dx + (z - d.cz) * d.dz;
    let tmin = Infinity, tmax = -Infinity;
    for (let i = 0; i < n; i++) { const t = proj(r[i * 2], r[i * 2 + 1]); tmin = Math.min(tmin, t); tmax = Math.max(tmax, t); }
    let k = 0;
    for (let t = tmin; t < tmax; t += step, k++) {
      const c0 = d.dx * d.cx + d.dz * d.cz;
      let poly = clipHalf(r, d.dx, d.dz, -(c0 + t));
      poly = clipHalf(poly, -d.dx, -d.dz, c0 + t + step);
      if (poly.length < 6) continue;
      const tm = Math.min(t + step / 2, tmax), top = d.h0 + d.g * tm;
      ctx.collide.addPolygon(new Float32Array(poly), { top: top + 0.03, bottom: top - DECK_T, id: `ground:bridge:${d.id}:${k}` });
    }
  }
  let deckMesh = null;
  if (DB.idx.length) {
    deckMesh = toMesh(DB, 'ground:decks');
    group.add(deckMesh);
    ctx.castShadow(deckMesh, look.depthMaterial({ side: THREE.DoubleSide }));
  }

  ctx.addLayer('ground', group);

  // Water is not for walking: an invisible knee-high wall along every lake and pond shore (Lake Clara Meer, the
  // reservoirs, park ponds; not pools or fountains), in pieces of <= 6 m whose tops follow the bank. Added once the
  // landmarks are built, so a pier or deck reaching over the water (Dockside) leaves its stretch of shore open.
  let waterWalls = 0;
  ctx.on('ready', () => {
    for (const a of W.areas) {
      if (a.kind !== 'water' || /swim/.test(a.tag) || /fountain/i.test(a.name) || Math.abs(ringArea(a.ring)) < 150) continue;
      const r = a.ring, n = r.length / 2, sg = ringArea(r) > 0 ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const ax = r[i * 2], az = r[i * 2 + 1], bx = r[((i + 1) % n) * 2], bz = r[((i + 1) % n) * 2 + 1], L = Math.hypot(bx - ax, bz - az);
        if (L < 0.05) continue;
        const nx = (-(bz - az) / L) * sg, nz = ((bx - ax) / L) * sg;   // into the water
        for (let k = 0, m = Math.ceil(L / 6); k < m; k++) {
          const x0 = ax + ((bx - ax) * k) / m, z0 = az + ((bz - az) * k) / m, x1 = ax + ((bx - ax) * (k + 1)) / m, z1 = az + ((bz - az) * (k + 1)) / m;
          const wx = (x0 + x1) / 2 + nx * 1.5, wz = (z0 + z1) / 2 + nz * 1.5;
          if (ctx.collide.groundAt(wx, wz) > H(wx, wz) + 0.3) continue;   // something walkable over the water here
          const top = Math.max(H(x0, z0), H(x1, z1), H(x0 - nx * 1.5, z0 - nz * 1.5), H(x1 - nx * 1.5, z1 - nz * 1.5)) + 1.2;
          ctx.collide.addPolygon(new Float32Array([x0, z0, x1, z1, x1 + nx * 0.5, z1 + nz * 0.5, x0 + nx * 0.5, z0 + nz * 0.5]), { top, bottom: top - 8, id: 'ground:water', walkable: false });
          waterWalls++;
        }
      }
    }
    ctx.ground.stats.waterWalls = waterWalls;
  });

  // ---------------------------------------------------------------- public
  // The outer mesh's height: the grid at every 4th vertex, split like terrain.js splits a cell.
  const NX4 = (T.nx - 1) / 4, NZ4 = (T.nz - 1) / 4, D4 = T.dx * 4, v4 = (i, j) => T.H[j * 4 * T.nx + i * 4];
  function h20(x, z) {
    let fx = (x - T.x0) / D4, fz = (z - T.z0) / D4;
    fx = fx < 0 ? 0 : fx > NX4 - 1.0001 ? NX4 - 1.0001 : fx;
    fz = fz < 0 ? 0 : fz > NZ4 - 1.0001 ? NZ4 - 1.0001 : fz;
    const i = fx | 0, j = fz | 0, u = fx - i, w = fz - j, a = v4(i, j), b = v4(i + 1, j), c = v4(i, j + 1), d = v4(i + 1, j + 1);
    return u + w <= 1 ? a + (b - a) * u + (c - a) * w : d + (c - d) * (1 - u) + (b - d) * (1 - w);
  }
  const lookup = (R, x, z) => {
    const i = Math.floor((x - R.x0) * R.sx), j = Math.floor((z - R.z0) * R.sz);
    return i >= 0 && j >= 0 && i < R.w && j < R.h ? R.data[j * R.w + i] : -1;
  };
  ctx.ground = {
    // Land-cover class at a point: 'grass' | 'paved' | 'road' | 'water' | 'wood' | 'pitch' | 'dirt' | 'parking' | 'none'
    // ('none' = under a building, or off the map). Top surface wins on bridges.
    coverAt(x, z) {
      let k = lookup(clsF, x, z);
      if (k < 0) k = lookup(clsC, x, z);
      return k < 0 ? 'none' : CLASSES[k];
    },
    // Walkable ground height: bridge deck where there is one, else terrain.
    surfaceAt(x, z) { const d = deckAt(x, z); return d ? deckH(d, x, z) : H(x, z); },
    // Height of the ground mesh you see: a deck or lid where there is one, else the 5 m tiles (= heightAt) or the
    // 20 m outer grid between and beyond them.
    visibleAt(x, z) { const d = deckAt(x, z); return d ? deckH(d, x, z) : inFiveM(x, z) ? H(x, z) : h20(x, z); },
    // The Krog Street Tunnel: road axis from (ax, az) along (ux, uz), portals at t 1.6 / 121.7 m, road bed y0, side
    // walls at +-half, lid underside `under` and top `top` (ponce_krog.js opens its portals to match).
    krogTunnel: { ...KROG },
    decks: decks.map((d) => ({ id: d.id, kind: d.kind, ring: d.ring, heightAt: (x, z) => deckH(d, x, z) })),
    stats: {
      ms: { paint: +(tPaint - t0).toFixed(0), terrain: +(tTerrain - tPaint).toFixed(0), roads: +(tRoads - tTerrain).toFixed(0), total: +(performance.now() - t0).toFixed(0) },
      fineTris, roadTris, blocks: batches.size, decks: decks.map((d) => `${d.kind}:${d.id}`), fine: fineB,
    },
  };
  return {};
}
