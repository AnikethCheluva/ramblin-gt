// Kessler Campanile (OSM node n11698623873, not a building) and the 2022 plaza at its feet: the twisted, tapering
// stainless-steel shaft on its stepped granite base, the zero-entry D-shaped fountain with 12 jets, the light walk
// ring and the granite seat steps of the amphitheatre with its low retaining walls. research/student_center_campanile.md
// sections 2 and 3. Two meshes: everything opaque in one, the water jets (transparent, animated in the shader) in the other.
import { kit, circle } from './student_center.js';

export const meta = {
  key: 'campanile',
  name: 'Kessler Campanile',
  osmIds: [],
  anchor: [-78.9, 39.3],
  facts: [
    '24.4 m (80 ft) stainless steel tower built for the 1996 Olympics',
    'Artist Richard Hill; donor Richard C. Kessler',
    'Fountain, plaza and amphitheatre rebuilt in 2022',
    'Nicknamed "The Shaft"',
  ],
};

const K = { WATER: 0, GRANITE: 1, BRUSHED: 2, SHAFT: 3, MIRROR: 4, CONC: 5, STONE: 6, STEEL: 7, LAMP: 8, MULCH: 9 };

const FRAG = /* glsl */ `
varying vec4 vA;
varying vec4 vB;
uniform vec3 uP0, uP1, uP2, uWater;
uniform vec4 uChord;   // xy = point on the flat side, zw = its outward normal
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float lines(float x, float p, float hw, float aa) { return thin(abs(fract(x / p + 0.5) - 0.5) * p, hw, aa); }
vec3 skyR(vec3 V, vec3 nn) { vec3 r = reflect(V, nn); return mix(horizonColor(r), uSkyMid, smoothstep(0.05, 0.6, r.y)) * smoothstep(-0.3, 0.05, r.y) + vec3(0.03) * (1.0 - smoothstep(-0.3, 0.05, r.y)); }
`;

const FRAG_MAIN = /* glsl */ `
int kind = int(vA.x + 0.5);
float y = vWorld.y;
vec2 wp = vWorld.xz;
float ay = max(fwidth(y), 1e-4), axz = max(max(fwidth(wp.x), fwidth(wp.y)), 1e-4);
vec3 V = normalize(vWorld - uCamPos);
if (kind == 0) {                                   // zero-entry basin: blue-grey "pixel" pavers under shallow water
  vec2 pc = floor(wp / 0.6);
  float h = hash2(pc + 71.0);
  vec3 pav = h < 0.33 ? uP0 : h < 0.7 ? uP1 : uP2;
  pav *= 1.0 - 0.12 * max(lines(wp.x, 0.6, 0.012, axz), lines(wp.y, 0.6, 0.012, axz));
  float depth = smoothstep(0.0, 7.0, -dot(wp - uChord.xy, uChord.zw));   // 0 at the flat (walk) side
  vec2 q = wp * 1.1 + vec2(uTime * 0.31, uTime * 0.17);
  float n0 = vnoise(q), nx = vnoise(q + vec2(0.2, 0.0)), nz = vnoise(q + vec2(0.0, 0.2));
  float n1 = vnoise(q * 2.3 - vec2(uTime * 0.4, 0.0));
  vec3 wn = normalize(vec3((n0 - nx) * 0.5 + (n1 - 0.5) * 0.08, 1.0, (n0 - nz) * 0.5));
  float fr = 0.06 + 0.9 * pow(1.0 - max(dot(-V, wn), 0.0), 4.0);
  vec3 under = mix(pav, pav * uWater * 1.25, 0.4 + 0.4 * depth) * (0.95 - 0.2 * depth);
  albedo = mix(under, skyR(V, wn), min(fr, 0.85) * (0.35 + 0.65 * depth));
  emissive += uSunColor * pow(max(dot(reflect(V, wn), uSunDir), 0.0), 300.0) * 1.5 * (1.0 - uNight) * (0.3 + 0.7 * depth);
  emissive += mix(vec3(0.85, 0.3, 0.65), vec3(0.8, 0.85, 0.95), smoothstep(0.35, 0.65, vnoise(wp * 0.12 + vec2(uTime * 0.03, 0.0)))) * 0.09 * uNight * (0.4 + 0.6 * depth);
} else if (kind == 1) {                            // polished dark mauve-brown granite slabs (base): mottled, mirror sheen
  albedo = vColor * (0.85 + 0.3 * vnoise(wp * 3.0 + y * 4.0));
  albedo = mix(albedo, skyR(V, n), 0.12 + 0.25 * pow(1.0 - abs(dot(V, n)), 3.0));
  float sl = fract((y - vA.z) / 0.2);   // each slab: bright polished lip on top, shadow line under it
  albedo = mix(albedo, vColor * 1.5, max(step(0.7, n.y) * 0.4, thin(abs(sl - 0.97) * 0.2, 0.008, ay) * step(n.y, 0.5)));
  albedo *= 1.0 - 0.45 * thin(abs(sl - 0.03) * 0.2, 0.01, ay) * step(n.y, 0.5);
} else if (kind == 2) {                            // brushed stainless collar with a row of fasteners
  albedo = vColor * (0.9 + 0.12 * vnoise(vec2((wp.x + wp.y) * 40.0, y * 0.5)));
  float r = length(fract(vec2((wp.x + wp.y) * 2.5, (y - vA.z) * 2.5)) - 0.5);
  albedo *= 1.0 - 0.35 * (1.0 - smoothstep(0.08, 0.14, r)) * step(abs(n.y), 0.5);
  albedo = mix(albedo, skyR(V, n), 0.15);
} else if (kind == 3) {                            // louvred shaft: thin plates, dark gaps, bright plate lips
  float s = fract((y - vA.z) / 0.073);
  float plate = smoothstep(0.28, 0.28 + ay / 0.073 + 0.02, s);
  vec3 c = mix(vec3(0.024, 0.025, 0.027), vec3(0.068, 0.07, 0.073), plate);
  c = mix(c, vec3(0.26, 0.25, 0.23), thin(abs(s - 0.92) * 0.073, 0.005, ay));
  albedo = mix(vec3(0.05), c, smoothstep(1.2, 3.0, 0.073 / ay));
  albedo = mix(albedo, skyR(V, n), 0.04 + 0.12 * pow(1.0 - abs(dot(V, n)), 3.0));
  emissive += vec3(0.7, 0.78, 0.9) * 0.18 * uNight * (1.0 - smoothstep(vA.z + 1.0, vA.z + 12.0, y));
} else if (kind == 4) {                            // mirror-polished crown: reflects the sky, flashes in the sun
  albedo = mix(vColor * 0.3, skyR(V, n), 0.85);
  emissive += uSunColor * pow(max(dot(reflect(V, n), uSunDir), 0.0), 60.0) * 0.8 * (1.0 - uNight);
} else if (kind == 5) {                            // light concrete walk ring: saw-cut joints
  albedo = vColor * (0.92 + 0.12 * vnoise(wp * 0.8));
  vec2 d = wp - vB.xy;
  albedo *= 1.0 - 0.15 * lines(atan(d.y, d.x) * vB.z, 1.6, 0.012, max(fwidth(atan(d.y, d.x) * vB.z), 1e-4));
} else if (kind == 6) {                            // light granite: curb, seat steps, low walls
  albedo = vColor * (0.9 + 0.14 * vnoise(wp * 2.0 + y * 3.0)) * mix(0.8, 1.0, step(0.5, n.y));
  albedo *= 1.0 - 0.18 * lines(vA.y, 1.8, 0.012, max(fwidth(vA.y), 1e-4));
} else if (kind == 7) {                            // steel
  albedo = vColor;
} else if (kind == 9) {                            // mulch beds, berm lawn
  albedo = vColor * (0.8 + 0.4 * vnoise(wp * 7.0));
} else {                                           // lantern glass
  albedo = vColor * 0.5;
  emissive += vec3(1.0, 0.7, 0.38) * 0.8 * uNight;
}
`;

// Jets: tapered water columns pulsing in the vertex shader (aA = (0, height 0..1, base y, phase)).
const JET_VERT = /* glsl */ `
float pulse = 0.8 + 0.2 * sin(uTime * 2.3 + aA.w) + 0.05 * sin(uTime * 7.1 + aA.w * 3.0);
transformed.y = aA.z + (transformed.y - aA.z) * pulse;
vA = aA;
`;
const JET_FRAG = /* glsl */ `
float t = vA.y;
float st = vnoise(vec2((vWorld.x + vWorld.z) * 9.0, vWorld.y * 2.2 - uTime * 7.0));
albedo = vec3(0.86, 0.9, 0.94);
alpha = (0.25 + 0.45 * st) * (1.0 - smoothstep(0.7, 1.0, t)) * smoothstep(0.0, 0.08, t) * (0.8 + 0.2 * abs(n.y));
emissive += mix(vec3(0.95, 0.35, 0.75), vec3(0.85, 0.9, 1.0), step(3.0, mod(vA.w, 6.0))) * 0.5 * uNight * (0.5 + st);
alpha = min(1.0, alpha + 0.25 * uNight);
`;

export async function build(ctx) {
  const { THREE, look } = ctx;
  const H = ctx.heightAt;
  const k = kit(ctx);
  const col = ctx.collide;
  const F = (r) => new Float32Array(r.flat());
  const ID = 'campanile:';

  // ------------------------------------------------ plan: basin circle cut by the NNW-SSE walkway into a D
  const CX = -71.9, CZ = 35.0, RB = 13.3;
  const NW = [0.8647, -0.5023], CH = 7.64;               // chord normal (toward the walkway) and its distance
  const phiN = Math.atan2(NW[1], NW[0]), al = Math.acos(CH / RB);
  const th0 = phiN + al, th1 = phiN + 2 * Math.PI - al;  // the curved side runs th0 -> th1 (math angle in x-z)
  const P = (r, t) => [CX + r * Math.cos(t), CZ + r * Math.sin(t)];
  const NA = 28, ang = (i) => th0 + (th1 - th0) * i / NA;
  const hp = (p, d = 0) => H(p[0], p[1]) + d;

  // basin: draped water film over pixel pavers
  const D = [];
  for (let i = 0; i <= NA; i++) D.push(P(RB, ang(i)));
  k.S(K.WATER, '#939CA6');
  k.drape(D, 0.05);
  // curb (light granite) round the curved side
  const band = (r0, r1, t0, t1, n, top, bot, kind, hex, collide) => {
    k.S(kind, hex);
    for (let i = 0; i < n; i++) {
      const a = t0 + (t1 - t0) * i / n, b = t0 + (t1 - t0) * (i + 1) / n;
      const q = [P(r0, a), P(r1, a), P(r1, b), P(r0, b)];
      const y = q.map((p, j) => top(p, j < 2 ? a : b, j === 0 || j === 3 ? r0 : r1));
      const s0 = r0 * a, s1 = r0 * b;
      k.face(q.map((p, j) => [p[0], y[j], p[1]]), [0, 1, 0], [s0, s0, s1, s1]);
      const ra = [Math.cos(a), 0, Math.sin(a)], rb = [Math.cos(b), 0, Math.sin(b)], rm = [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)];
      k.face([[q[0][0], bot(q[0]), q[0][1]], [q[3][0], bot(q[3]), q[3][1]], [q[3][0], y[3], q[3][1]], [q[0][0], y[0], q[0][1]]], rm.map((v) => -v), [s0, s1, s1, s0]);
      k.face([[q[1][0], bot(q[1]), q[1][1]], [q[2][0], bot(q[2]), q[2][1]], [q[2][0], y[2], q[2][1]], [q[1][0], y[1], q[1][1]]], rm, [s0, s1, s1, s0]);
      if (i === 0) k.face([[q[0][0], bot(q[0]), q[0][1]], [q[1][0], bot(q[1]), q[1][1]], [q[1][0], y[1], q[1][1]], [q[0][0], y[0], q[0][1]]], [ra[2], 0, -ra[0]]);
      if (i === n - 1) k.face([[q[3][0], bot(q[3]), q[3][1]], [q[2][0], bot(q[2]), q[2][1]], [q[2][0], y[2], q[2][1]], [q[3][0], y[3], q[3][1]]], [-rb[2], 0, rb[0]]);
      if (collide) col.addPolygon(F(q), { top: Math.max(...y), bottom: Math.min(...y) - 1.5, id: ID + collide });
    }
  };
  band(RB, RB + 0.45, th0, th1, NA, (p) => hp(p, 0.17), (p) => hp(p, -0.3), K.STONE, '#CACDCF', 'curb');
  // light concrete walk ring, draped
  k.S(K.CONC, '#D4D7D8', { b: [CX, CZ, 15, 0] });
  for (let i = 0; i < NA; i++) k.drape([P(RB + 0.45, ang(i)), P(16.3, ang(i)), P(16.3, ang(i + 1)), P(RB + 0.45, ang(i + 1))], 0.11);
  // three granite seat-step tiers round the west side (bearings 205-335), lower at the south end
  const T0 = (115 / 180) * Math.PI, T1 = (245 / 180) * Math.PI;
  for (const [a0, a1] of [[th0, T0], [T1, th1]]) {
    const n = Math.ceil((a1 - a0) / 0.15);
    for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; k.drape([P(16.3, a), P(17.2, a), P(17.2, b), P(16.3, b)], 0.11); }
  }
  const ringTop = (t) => hp(P(16.3, t), 0.11);
  const taper = (t) => 0.45 + 0.55 * Math.min(1, Math.max(0, (t - T0) / 0.5));
  const TA = (245 / 180) * Math.PI - 0.9, dA = 0.65 / 17.6;   // aisle with the handrail, 1.3 m wide
  for (let tier = 1; tier <= 3; tier++) {
    const r0 = 16.3 + 0.9 * (tier - 1), r1 = r0 + 0.9;
    const top = (p, t) => Math.max(ringTop(t) + (0.4 * tier - 0.1) * taper(t), hp(p, 0.03));   // 0.3 m first riser, then 0.4 m
    band(r0, r1, T0, TA - dA, 9, top, (p) => hp(p, -0.4), K.STONE, tier === 3 ? '#C5CCD3' : '#C9CED3', 'step');
    band(r0, r1, TA + dA, T1, 6, top, (p) => hp(p, -0.4), K.STONE, tier === 3 ? '#C5CCD3' : '#C9CED3', 'step');
  }
  // lawn berm behind tier 3, flush with its top (hg_campanile2022), in three radial steps so it merges into the rising
  // ground. It stops 17 deg short of the north end, where the ground falls away and it would stand as a 1 m plinth.
  const TB = T1 - 0.3, berm = (t) => ringTop(t) + 1.1 * taper(t);
  for (const [r0, r1] of [[19.0, 21.0], [21.0, 23.0], [23.0, 25.0]])
    band(r0, r1, T0, TB, 16, (p, t) => Math.max(berm(t), hp(p, 0.1)), (p) => hp(p, -0.4), K.MULCH, '#6B9A45', null);   // 0.1: clear of bed mulch (0.04)
  for (let i = 0; i < 16; i++) {   // flat walkable top; where the lawn is higher, groundAt takes the terrain
    const a = T0 + (TB - T0) * i / 16, b = T0 + (TB - T0) * (i + 1) / 16, y = berm((a + b) / 2);
    col.addPolygon(F([P(19.0, a), P(25.0, a), P(25.0, b), P(19.0, b)]), { top: y, bottom: y - 1.5, id: ID + 'berm' });
  }
  // aisle: two half-height steps per tier (the seat risers are too tall to walk up)
  [0.1, 0.3, 0.5, 0.7, 0.9, 1.1].forEach((h, s) => {
    const r0 = 16.3 + 0.45 * s;
    band(r0, r0 + 0.45, TA - dA, TA + dA, 1, (p) => Math.max(ringTop(TA) + h, hp(p, 0.03)), (p) => hp(p, -0.4), K.STONE, '#C9CED3', 'aisle');
  });
  // stainless handrail up the steps
  {
    const t = TA, a = P(16.0, t), b = P(19.3, t), ya = ringTop(t), yb = Math.max(ringTop(t) + 1.25, hp(P(19, t), 0.05));
    k.S(K.STEEL, '#B9BDBF');
    k.beam([a[0], ya + 0.9, a[1]], [b[0], yb + 0.9, b[1]], 0.05);
    for (const s of [0, 0.5, 1]) { const x = a[0] + (b[0] - a[0]) * s, z = a[1] + (b[1] - a[1]) * s, yy = ya + (yb - ya) * s; k.beam([x, yy, z], [x, yy + 0.9, z], 0.045); }
  }
  // low stone retaining walls holding the amphitheatre lawn tiers (OSM barrier=retaining_wall, 0.5 m)
  k.S(K.STONE, '#A9ACAA');
  for (const b of ctx.world.barriers) {
    if (b.kind !== 'retaining_wall') continue;
    const p = b.pts;
    if (p[0] < -115 || p[0] > -70 || p[1] < 20 || p[1] > 70) continue;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2));
      const nx = (bz - az) / L * 0.2, nz = -(bx - ax) / L * 0.2;
      for (let j = 0; j < n; j++) {
        const s0 = j / n, s1 = (j + 1) / n;
        const c0 = [ax + (bx - ax) * s0, az + (bz - az) * s0], c1 = [ax + (bx - ax) * s1, az + (bz - az) * s1];
        const q = [[c0[0] + nx, c0[1] + nz], [c1[0] + nx, c1[1] + nz], [c1[0] - nx, c1[1] - nz], [c0[0] - nx, c0[1] - nz]];
        const y = q.map((v) => hp(v, 0.5)), u0 = L * s0, u1 = L * s1;
        k.face(q.map((v, m) => [v[0], y[m], v[1]]), [0, 1, 0], [u0, u1, u1, u0]);
        for (const [m0, m1, sg] of [[0, 1, 1], [2, 3, -1]]) k.face([[q[m0][0], y[m0] - 1.0, q[m0][1]], [q[m1][0], y[m1] - 1.0, q[m1][1]], [q[m1][0], y[m1], q[m1][1]], [q[m0][0], y[m0], q[m0][1]]], [sg * nx * 5, 0, sg * nz * 5], [u0, u1, u1, u0]);
        col.addPolygon(F(q), { top: Math.max(...y), bottom: Math.min(...y) - 1.5, id: ID + 'wall' });
      }
    }
  }
  // black lantern posts on the ring
  for (const t of [100, 255, 300].map((d) => (d / 180) * Math.PI)) {
    const [x, z] = P(16.9, t), g = H(x, z) + 0.06;
    k.S(K.STEEL, '#1E2022'); k.box(x - 0.07, z - 0.07, x + 0.07, z + 0.07, g, g + 3.4, false); k.box(x - 0.25, z - 0.25, x + 0.25, z + 0.25, g + 3.95, g + 4.07);
    k.S(K.LAMP, '#FFF2D8'); k.box(x - 0.18, z - 0.18, x + 0.18, z + 0.18, g + 3.4, g + 3.95, false);
    col.addCircle(x, z, 0.12, { top: g + 4, bottom: g - 1, id: ID + 'lamp', walkable: false }, 6);
  }

  // ------------------------------------------------ 2022 planting (hg_campanile2022, gtnews): OSM tags the beds round the
  // plaza natural=wood, but they are fresh red-brown mulch with 3-6 m saplings, so trees.js keeps out of them (and of one
  // lawn) and they get mulch and saplings here. The beds are concave: triangulate, then drape each triangle.
  const rings = [];
  for (const id of ['w1453498880', 'w1453498881', 'w1453498882', 'w1453230951', 'w1453498876', 'w1453498877', 'w1453668245', 'w1453668246', 'w1453668247', 'w1453668248', 'w1453668250', 'w1453668244']) {
    const a = ctx.world.areas.find((q) => q.id === id);
    if (!a) continue;
    ctx.treeless.push(a.ring);
    const r = [];
    for (let i = 0; i < a.ring.length; i += 2) r.push([a.ring[i], a.ring[i + 1]]);
    if (r.length > 3 && r[0][0] === r.at(-1)[0] && r[0][1] === r.at(-1)[1]) r.pop();
    rings.push(r);
    if (a.kind !== 'wood') continue;   // w1453668244 stays lawn
    k.S(K.MULCH, '#795C4A');
    for (const [i, j, m] of THREE.ShapeUtils.triangulateShape(r.map((p) => new THREE.Vector2(p[0], p[1])), [])) k.drape([r[i], r[j], r[m]], 0.04);
  }
  // saplings on a jittered 5.5 m grid, at least 1 m inside a bed, off the amphitheatre, paving, patio and terrace stair
  const hs = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const inRing = (x, z, r) => { let s = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) s = !s; } return s; };
  const edgeD = (x, z, r) => Math.min(...r.map((a, i) => {
    const b = r[(i + 1) % r.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
  }));
  const SKIP = [[-117.6, 66.3, -65.6, 85.3], [-65.6, 66.5, -47.0, 77.0], [-112.7, 42.5, -100.8, 59.7], [-117.6, 8.0, -114.2, 39.0]];
  const G = 5.5, xs = rings.flat().map((p) => p[0]), zs = rings.flat().map((p) => p[1]);
  for (let gi = Math.floor(Math.min(...xs) / G); gi <= Math.floor(Math.max(...xs) / G); gi++) for (let gj = Math.floor(Math.min(...zs) / G); gj <= Math.floor(Math.max(...zs) / G); gj++) {
    const x = (gi + 0.5 + (hs(gi, gj) * 2 - 1) * 1.5 / G) * G, z = (gj + 0.5 + (hs(gj, gi) * 2 - 1) * 1.5 / G) * G;
    if (Math.hypot(x - CX, z - CZ) < 25.1 || SKIP.some((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3])) continue;
    if (!rings.some((r) => inRing(x, z, r) && edgeD(x, z, r) >= 1)) continue;
    const g = H(x, z), s = 0.8 + 0.4 * hs(gi + 7, gj - 3), c = [x, g + 3.4 * s, z], a0 = hs(gi - 5, gj + 9) * 3;
    k.S(K.STEEL, '#5A4636'); k.beam([x, g, z], [x, g + 2.6 * s, z], 0.09);
    k.S(K.MULCH, '#6F8F45');   // dappled like leaves
    const eq = [0, 1, 2, 3].map((q) => [x + 1.2 * s * Math.cos(a0 + q * Math.PI / 2), c[1], z + 1.2 * s * Math.sin(a0 + q * Math.PI / 2)]);
    for (let q = 0; q < 4; q++) for (const tip of [[x, g + 4.6 * s, z], [x, g + 2.2 * s, z]]) {   // octahedron crown, faces facing out of c
      const A = eq[q], B = eq[(q + 1) % 4], u = A.map((v, i) => v - tip[i]), w = B.map((v, i) => v - tip[i]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const L = Math.hypot(...n) * Math.sign(n.reduce((acc, v, i) => acc + v * ((tip[i] + A[i] + B[i]) / 3 - c[i]), 0));
      k.face([tip, A, B], n.map((v) => v / L));
    }
    col.addCircle(x, z, 0.12, { top: g + 2.6 * s, bottom: g - 0.5, id: ID + 'tree', walkable: false }, 6);
  }

  // ------------------------------------------------ the tower: granite base, steel collar, twisted louvred shaft, crown
  const TX = -78.9, TZ = 39.3, y0 = H(TX, TZ) + 0.05, deg = Math.PI / 180;
  let rot = 30 * deg;
  for (let i = 0; i < 14; i++) {                         // 14 polished slabs, each turned a little more
    k.S(K.GRANITE, i % 2 ? '#5E5250' : '#544948', { p1: y0 });
    k.rbox(TX, TZ, 2.2 - 1.15 * i / 13, 2.2 - 1.15 * i / 13, rot, i ? y0 + 0.2 * i : y0 - 0.5, y0 + 0.2 * (i + 1));
    rot += 1.3 * deg;
  }
  const yC0 = y0 + 2.8, yC1 = yC0 + 0.8;
  k.S(K.BRUSHED, '#8A8680', { p1: yC0 });
  k.rbox(TX, TZ, 0.925, 0.925, rot, yC0, yC1);
  // shaft: 24 twisted segments, 1.75 -> 0.75 m wide, about 30 degrees of twist
  const yS0 = yC1, yS1 = y0 + 21.3, NSEG = 24, twist = 30 * deg;
  const corner = (h, a, j) => { const t = a + j * Math.PI / 2 + Math.PI / 4, r = h * Math.SQRT2; return [TX + r * Math.cos(t), TZ - r * Math.sin(t)]; };
  k.S(K.SHAFT, '#464646', { p1: yS0 });
  for (let i = 0; i < NSEG; i++) {
    const t0 = i / NSEG, t1 = (i + 1) / NSEG;
    const h0 = 0.875 - 0.5 * t0, h1 = 0.875 - 0.5 * t1, a0 = rot + twist * t0, a1 = rot + twist * t1, ya = yS0 + (yS1 - yS0) * t0, yb = yS0 + (yS1 - yS0) * t1;
    for (let j = 0; j < 4; j++) {
      const p = corner(h0, a0, j), q = corner(h0, a0, j + 1), r = corner(h1, a1, j + 1), s = corner(h1, a1, j);
      const mx = (p[0] + q[0]) / 2 - TX, mz = (p[1] + q[1]) / 2 - TZ, ml = Math.hypot(mx, mz);
      k.face([[p[0], ya, p[1]], [q[0], ya, q[1]], [r[0], yb, r[1]], [s[0], yb, s[1]]], [mx / ml, 0.03, mz / ml]);
    }
  }
  // crown: faceted cap, four corner spikes and the central needle (tip at 24.4 m)
  const aT = rot + twist, hT = 0.375;
  const pyramid = (cx, cz, hw, a, yA, yB, tip = true, hw2 = 0) => {
    for (let j = 0; j < 4; j++) {
      const t0 = a + j * Math.PI / 2 + Math.PI / 4, t1 = t0 + Math.PI / 2, r = hw * Math.SQRT2, r2 = hw2 * Math.SQRT2;
      const p = [cx + r * Math.cos(t0), yA, cz - r * Math.sin(t0)], q = [cx + r * Math.cos(t1), yA, cz - r * Math.sin(t1)];
      const mid = (t0 + t1) / 2, nrm = [Math.cos(mid), (hw - hw2) / (yB - yA), -Math.sin(mid)], nl = Math.hypot(...nrm);
      if (tip) k.face([p, q, [cx, yB, cz]], nrm.map((v) => v / nl));
      else k.face([p, q, [cx + r2 * Math.cos(t1), yB, cz - r2 * Math.sin(t1)], [cx + r2 * Math.cos(t0), yB, cz - r2 * Math.sin(t0)]], nrm.map((v) => v / nl));
    }
  };
  k.S(K.MIRROR, '#C8CDD2');
  pyramid(TX, TZ, hT, aT, yS1, yS1 + 0.55, false, 0.2);
  pyramid(TX, TZ, 0.17, aT, yS1 + 0.55, y0 + 24.4);
  for (let j = 0; j < 4; j++) { const c = corner(hT - 0.06, aT, j); pyramid(c[0], c[1], 0.07, aT, yS1 - 0.1, yS1 + 1.3); }
  col.addBox(TX, TZ, 2.0, 2.0, rot - 14 * 1.3 * deg, { top: y0 + 24.4, bottom: y0 - 1, id: ID + 'tower', walkable: false });

  // ------------------------------------------------ jets (second mesh, transparent, no shadow)
  const J = kit(ctx);
  ctx.world.props.filter((p) => p.k === 'fountain' && Math.hypot(p.x - CX, p.z - CZ) < RB).forEach((p, i) => {
    const g = H(p.x, p.z) + 0.05, h = 1.3 + 1.1 * ((i * 5) % 7) / 6;
    J.S(0, '#FFFFFF', { p1: g, p2: i * 1.7 });
    for (let j = 0; j < 6; j++) {
      const a0 = (j / 6) * 2 * Math.PI, a1 = ((j + 1) / 6) * 2 * Math.PI, am = (a0 + a1) / 2;
      const P0 = (r, a, y) => [p.x + r * Math.cos(a), y, p.z + r * Math.sin(a)];
      J.face([P0(0.05, a0, g), P0(0.05, a1, g), P0(0.15, a1, g + h), P0(0.15, a0, g + h)], [Math.cos(am), 0.1, Math.sin(am)], [0, 0, 1, 1]);
    }
  });

  const pars = 'attribute vec4 aA; attribute vec4 aB; varying vec4 vA; varying vec4 vB;';
  const mat = look.litMaterial({
    vertexColors: true,
    vertexPars: pars,
    vertexMain: 'vA = aA; vB = aB;',
    fragmentPars: FRAG,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uP0: { value: look.linV('#6F7882') }, uP1: { value: look.linV('#939CA6') }, uP2: { value: look.linV('#B3BBC3') },
      uWater: { value: look.linV('#5E7A86') },
      uChord: { value: new THREE.Vector4(CX + NW[0] * CH, CZ + NW[1] * CH, NW[0], NW[1]) },
    },
  });
  const jmat = look.litMaterial({
    vertexColors: true,
    vertexPars: pars,
    vertexMain: JET_VERT,
    fragmentPars: 'varying vec4 vA; varying vec4 vB;',
    fragmentMain: JET_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const group = new THREE.Group();
  group.name = 'campanile';
  const main = k.mesh(mat);
  group.add(main);
  ctx.castShadow(main);
  if (J.tris()) group.add(J.mesh(jmat));

  // trees and street furniture stay off the plaza, the seat steps and the amphitheatre lawn
  ctx.treeless.push(F(circle(CX, CZ, 25.1, 32)));
  const lawn = ctx.world.areas.find((a) => a.id === 'w1453498883');
  if (lawn) ctx.treeless.push(lawn.ring);
  return group;
}
