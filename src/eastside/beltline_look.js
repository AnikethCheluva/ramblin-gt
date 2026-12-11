// What the BeltLine and the Historic Fourth Ward Park share: one material for ground and things, one for railings, and a
// small writer of things (walls with caps, stairs, lamps, benches, railings) on skyline.js' kit.
// vW = (u, v, kind, seed): metres along and across (ground: world x, z; a trail: across, along; walls: along, height).
import { kit, circle } from '../landmarks/skyline.js';

export const M = { PLAIN: 0, LAMP: 1, GRANITE: 2, GLASS: 3, FINS: 4, ART: 5, LEAF: 6, STEEL: 7, PANEL: 8, BRICK: 9, UMBRELLA: 10, RUST: 11, FALL: 12, FLAT: 13,
  TRAIL: 20, CON: 21, LAWN: 22, BED: 23, REED: 24, WATER: 25, POOL: 26, AGG: 27, PAVER: 28, PLAZA: 29, RUBBER: 30, SKATE: 31, BOARD: 32, ASPHALT: 33, STONE: 34, SPLASH: 35, DISC: 36, GRAVEL: 37 };

let MAT = null, RAIL = null;
export function trailMaterial(ctx) {
  if (MAT) return MAT;
  const { look } = ctx, c = (hex) => { const v = look.linV(hex); return `vec3(${v.x.toFixed(4)}, ${v.y.toFixed(4)}, ${v.z.toFixed(4)})`; };
  return (MAT = look.litMaterial({
    vertexColors: true, vertexPars: 'attribute vec4 aW; varying vec4 vW;', vertexMain: 'vW = aW; vColor = pow(vColor, vec3(2.2));',
    fragmentPars: /* glsl */ `
varying vec4 vW;
float px(vec2 p) { return max(max(fwidth(p.x), fwidth(p.y)), 1e-4); }
float on(float d, float hw, float aa) { return clamp((hw - d) / aa + 0.5, 0.0, 1.0) * min(1.0, 2.0 * hw / aa); }
float odd(float x) { return mod(floor(x), 2.0); }
float tri(float x, float w) { return abs(fract(x / w + 0.5) - 0.5) * w; }   // distance to the nearest multiple of w
vec3 grit(vec3 c, vec2 p, float aa) { return c * (0.94 + 0.12 * vnoise(p * 0.45)) * (1.0 + (1.0 - smoothstep(0.015, 0.05, aa)) * 0.16 * (vnoise(p * 27.0) - 0.5)); }
vec3 brick(vec3 c, vec2 p, vec2 s, float aa) {
  vec2 q = p / s; q.x += 0.5 * odd(q.y);
  vec2 g = fract(q), id = floor(q);
  float f = 1.0 - smoothstep(0.1, 0.4, aa / s.y);
  return c * mix(0.95, (0.84 + 0.26 * hash2(id)) * (1.0 - 0.3 * max(step(g.x, 0.05), step(g.y, 0.1))), f) * (0.93 + 0.14 * vnoise(p * 0.4));
}
vec3 wet(vec3 bed, vec2 p) {
  vec3 v = normalize(vWorld - uCamPos);
  float r = vnoise(p * 1.1 + uTime * vec2(0.25, 0.15)) + vnoise(p * 2.7 - uTime * vec2(0.2, 0.3)) - 1.0;
  float f = pow(1.0 - clamp(abs(v.y) + r * 0.04, 0.0, 1.0), 3.0);
  return mix(bed * (0.92 + 0.14 * r), mix(uSkyMid, uHorizon, f) * (0.75 + 0.2 * r), 0.04 + 0.5 * f);
}
// a wall painting of our own: big leaning bands, discs and steps, picked by the seed. No real work is copied.
vec3 paint(float k) { k = fract(k) * 8.0;
  return k < 1.0 ? ${c('#E4572E')} : k < 2.0 ? ${c('#17BEBB')} : k < 3.0 ? ${c('#FFC914')} : k < 4.0 ? ${c('#2E282A')} : k < 5.0 ? ${c('#76B041')} : k < 6.0 ? ${c('#F2E8D5')} : k < 7.0 ? ${c('#5B4B9A')} : ${c('#EE8FB0')}; }
vec3 mural(vec2 p, float s, vec3 bare) {
  float W = 5.0 + 4.0 * fract(s * 7.7), cell = floor(p.x / W), h = hash2(vec2(cell, s * 37.0)), h2 = hash2(vec2(cell, s * 37.0 + 9.0)), h3 = hash2(vec2(cell, s * 37.0 + 21.0));
  vec2 q = vec2(p.x - (cell + 0.5) * W, p.y - 1.5);
  if (h3 < 0.22) return bare * (0.92 + 0.12 * vnoise(p * 1.3));   // some bays stay bare
  // four colours a picture, its ground, its bands and its figure
  vec3 c0 = paint(h3 * 1.7), c1 = paint(h3 * 1.7 + 0.26), c2 = paint(h3 * 1.7 + 0.55), c3 = paint(h3 * 1.7 + 0.8);
  float w = vnoise(vec2(p.x * 0.45, p.y * 0.45 + s * 11.0)) * 2.2, lean = (h - 0.5) * 1.6, t = floor((q.x * lean + q.y + w) * (0.5 + h2));
  vec3 a = mod(t, 3.0) < 0.5 ? c1 : mod(t, 3.0) < 1.5 ? c0 : mix(c0, c2, 0.45);
  float r = length((q - vec2(h2 * 2.0 - 1.0, h * 0.8 - 0.2)) * vec2(1.0, 1.0 + 0.3 * h));
  if (h2 < 0.3) a = r < 1.35 ? (r < 0.5 ? c2 : r < 0.95 ? c3 : c2) : a;
  else if (h2 < 0.55) a = abs(q.x) * 0.8 + abs(q.y - 0.2) < 1.2 ? (abs(q.x) * 0.8 + abs(q.y - 0.2) < 0.65 ? c3 : c2) : a;
  else if (h2 < 0.8) { float l = abs(fract(q.x * 0.55 + 0.5) - 0.5) / 0.55 * 2.0 + abs(q.y - 0.1) * 0.9; a = l < 1.0 ? c3 : a; }
  else a = q.y < sin(q.x * 1.3 + h * 6.0) * 0.6 - 0.3 ? c3 : a;
  a = mix(a, bare, step(W * 0.5 - 0.12, abs(q.x)));   // a strip of wall between two pictures
  return a * (0.82 + 0.2 * vnoise(p * 3.0));
}`,
    fragmentMain: /* glsl */ `
int k = int(vW.z + 0.5);
vec2 p = vW.xy;
float s = vW.w, aa = px(p), dist = length(vWorld - uCamPos);
vec3 c = vColor;
if (k >= 20) {
  if (k == 20) {
    // the trail: broomed concrete, a saw cut every 3 m, edges a little darker (u across, v along, s half the width)
    float f = 1.0 - smoothstep(0.02, 0.09, aa);
    c = grit(c, p, aa) * (1.0 + 0.05 * f * (vnoise(vec2(p.x * 2.0, p.y * 60.0)) - 0.5)) * (0.97 + 0.06 * hash2(vec2(floor(p.y / 3.0), 7.0)));
    c *= 1.0 - 0.34 * on(tri(p.y, 3.0), 0.008, aa) - 0.10 * smoothstep(s - 0.35, s, abs(p.x));
    albedo = c;
  } else if (k == 21) albedo = grit(c, p, aa) * (0.96 + 0.08 * vnoise(p * 1.7));
  else if (k == 22) {
    float f = 1.0 - smoothstep(20.0, 80.0, dist), m = fbm3(p * 0.16 + 31.7), m1 = fbm3(p * 0.017);
    c = mix(c * vec3(0.78, 0.9, 0.82), c * vec3(1.2, 1.05, 0.8), smoothstep(0.3, 0.7, m1));
    c *= 1.0 + (m - 0.5) * 0.4 + (vnoise(p * 1.9) - 0.5) * 0.28 * f + (vnoise(p * vec2(23.0, 13.0)) - 0.5) * 0.4 * (1.0 - smoothstep(0.012, 0.04, aa));
    albedo = c;
  } else if (k == 23 || k == 24) {
    // planting beds in December: mulch and leaves, with ivy or grasses in patches
    float m = fbm3(p * 0.35 + 11.0), f = 1.0 - smoothstep(0.01, 0.06, aa);
    c = mix(c, k == 23 ? ${c('#5F6E36')} : ${c('#A98F5E')}, smoothstep(0.42, 0.62, m) * 0.75);
    albedo = c * (0.78 + 0.44 * vnoise(p * 3.1)) * (1.0 + f * 0.6 * (vnoise(p * vec2(19.0, 29.0)) - 0.5));
  } else if (k == 25) albedo = wet(c * (0.85 + 0.3 * vnoise(p * 0.12)), p);
  else if (k == 26) { albedo = wet(c, p * 2.0); emissive += vec3(0.05, 0.10, 0.12) * uNight; }
  else if (k == 27) {
    // the pond walk: brown exposed aggregate
    float f = 1.0 - smoothstep(0.008, 0.03, aa);
    albedo = grit(c, p, aa) * (1.0 + f * 0.5 * (vnoise(p * 61.0) - 0.5));
  } else if (k == 28) {
    // brown pavers between pale bands that run with the plaza (s: the angle of its axis)
    vec2 q = mat2(cos(s), -sin(s), sin(s), cos(s)) * p;
    float b = max(on(tri(q.x, 3.3), 0.16, aa), on(tri(q.y, 3.3), 0.16, aa));
    albedo = mix(brick(c, q, vec2(0.3, 0.15), aa), grit(${c('#CFC9BD')}, p, aa), b);
  } else if (k == 29) {
    float b = max(on(tri(p.y, 4.4), 0.45, aa), on(tri(p.x + 1.0, 5.6), 0.22, aa));
    albedo = mix(brick(c, p, vec2(0.3, 0.15), aa), grit(${c('#C9C4B8')}, p, aa), b);
  } else if (k == 30) albedo = c * (0.95 + 0.08 * vnoise(p * 0.8)) * (1.0 + (1.0 - smoothstep(0.01, 0.04, aa)) * 0.35 * (vnoise(p * 43.0) - 0.5));
  else if (k == 31) {
    // trowelled skatepark concrete: cloudy, stained, saw cuts
    c *= 0.86 + 0.2 * fbm3(p * 0.6) + 0.06 * vnoise(p * 5.0);
    albedo = c * (1.0 - 0.22 * max(on(tri(p.x + p.y * 0.27, 3.6), 0.008, aa), on(tri(p.y - p.x * 0.27, 3.6), 0.008, aa)));
  } else if (k == 32) albedo = c * (0.82 + 0.3 * hash2(vec2(floor(p.x / 0.14), s))) * (1.0 - 0.5 * on(tri(p.x, 0.14), 0.008, aa)) * (0.9 + 0.2 * vnoise(p * vec2(3.0, 20.0)));
  else if (k == 33) albedo = grit(c, p, aa);
  else if (k == 34) albedo = brick(c, p, vec2(0.9, 0.6), aa);
  else if (k == 35) {
    // the splash pad: two rounds of coloured rings
    float r = min(length(p - vec2(2972.5, 916.6)), length(p - vec2(2980.0, 925.5)));
    vec3 a = mix(${c('#8FA9B5')}, ${c('#C2A58E')}, on(abs(r - 2.6), 1.1, aa));
    albedo = grit(mix(a, ${c('#B9C4C6')}, on(r, 1.1, aa)), p, aa) * (0.8 + 0.2 * smoothstep(0.3, 0.6, vnoise(p * 0.7)));
  } else if (k == 36) { vec2 q = p - vec2(2970.8, 903.4); albedo = brick(c, vec2(q.x + q.y * 0.4, q.y), vec2(0.9, 0.3), aa); }
  else albedo = c * (0.8 + 0.4 * vnoise(p * 13.0)) * (0.9 + 0.2 * vnoise(p * 0.8));
} else if (k == 0) albedo = c * (0.95 + 0.1 * vnoise(p * 0.9));
else if (k == 1) { albedo = c; emissive += c * s * uNight; }
else if (k == 2) {
  // rough ashlar, courses of uneven length
  float y = floor(p.y / 0.3), o = hash2(vec2(y, 3.0)) * 0.8, w = 0.55 + 0.5 * hash2(vec2(y, 8.0));
  vec2 g = vec2(tri(p.x + o, w), tri(p.y, 0.3));
  float f = 1.0 - smoothstep(0.03, 0.14, aa), id = hash2(vec2(floor((p.x + o) / w + 0.5), y));
  albedo = c * mix(0.97, (0.8 + 0.4 * id) * (0.9 + 0.2 * vnoise(p * 7.0)), f) * (1.0 - 0.45 * f * on(min(g.x, g.y), 0.012, aa));
} else if (k == 3) {
  // glazing s metres a bay, storeys of 3.2 m
  vec3 v = reflect(normalize(vWorld - uCamPos), n);
  float m = max(on(tri(p.x, s), 0.05, aa), on(tri(p.y, 3.2), 0.2, aa));
  albedo = mix(c + mix(uHorizon, uSkyMid, clamp(v.y * 2.0, 0.0, 1.0)) * 0.16, ${c('#4A4D50')}, m);
  emissive += vec3(1.0, 0.78, 0.5) * uNight * 0.55 * step(0.45, hash2(floor(vec2(p.x / (s * 4.0), p.y / 3.2)) + s * 13.0)) * (1.0 - m);
} else if (k == 4) {
  // the offices: black louvers on posts in front of the glass, storeys of 4.1 m
  vec3 v = reflect(normalize(vWorld - uCamPos), n);
  vec3 gl = c * (0.7 + 0.5 * hash2(floor(vec2(p.x / 3.0, p.y / 4.1)))) + mix(uHorizon, uSkyMid, clamp(v.y * 2.0, 0.0, 1.0)) * 0.13;
  float m = max(on(tri(p.y, 0.46), 0.12, aa), max(on(tri(p.x, 3.0), 0.1, aa), on(tri(p.y, 4.1), 0.3, aa)));
  albedo = mix(gl, ${c('#1A1B1D')} * (1.0 + 0.5 * clamp(n.y + 0.5, 0.0, 1.0)), m);
  emissive += vec3(1.0, 0.78, 0.5) * uNight * 0.6 * step(0.4, hash2(floor(vec2(p.x / 6.0, p.y / 4.1)) + 3.0)) * (1.0 - m);
} else if (k == 5) albedo = mural(p, s, c);
else if (k == 6) {
  float f = vnoise(vWorld.xz * 5.0 + vWorld.y * 6.0) * 0.6 + vnoise(vWorld.xz * 13.0 - vWorld.y * 11.0) * 0.4;
  albedo = c * (0.5 + 0.9 * f);
} else if (k == 7) albedo = c * (0.9 + 0.2 * vnoise(p * 2.0)) + 0.06 * pow(1.0 - abs(dot(normalize(vWorld - uCamPos), n)), 2.0);
else if (k == 8) {
  // a plain front: s metres between window pairs, storeys of 3.1 m
  vec2 q = vec2(tri(p.x + s * 0.5, s), fract(p.y / 3.1) * 3.1);
  float w = on(q.x, s * 0.3, aa) * on(abs(q.y - 1.65), 0.85, aa), fr = on(abs(q.x - s * 0.15), 0.04, aa);
  vec3 v = reflect(normalize(vWorld - uCamPos), n);
  albedo = mix(c * (0.95 + 0.1 * vnoise(p * 0.6)) * (1.0 - 0.12 * on(tri(p.y, 3.1), 0.03, aa)), mix(vec3(0.03, 0.04, 0.05) + mix(uHorizon, uSkyMid, clamp(v.y * 2.0, 0.0, 1.0)) * 0.12, vec3(0.05), fr), w);
  emissive += vec3(1.0, 0.72, 0.42) * uNight * 0.5 * w * step(0.55, hash2(vec2(floor(p.x / s + 0.5), floor(p.y / 3.1)) + 5.0));
} else if (k == 9) albedo = brick(c, p, vec2(0.22, 0.075), aa);
else if (k == 10) albedo = c * (0.75 + 0.25 * odd(p.x * 4.0));
else if (k == 11) albedo = c * (0.7 + 0.6 * fbm3(p * 1.3)) * (1.0 - 0.3 * on(tri(p.x, 0.28), 0.05, aa));
else if (k == 13) {
  // brick flats: storeys of 3.15 m in pairs under a belt, tall windows every 2.05 m, here and there three bays of open balconies
  vec2 q = p / vec2(2.05, 3.15), g = fract(q) - 0.5;
  float bal = step(hash2(vec2(floor(q.x / 3.0), floor(q.y / 2.0)) + s * 7.0), 0.2);
  float w = on(abs(g.x) * 2.05, 0.62, aa) * on(abs(g.y - 0.04) * 3.15, 0.98, aa), open = on(abs(fract(q.x / 3.0) - 0.5) * 6.15, 2.75, aa) * on(abs(g.y) * 3.15, 1.32, aa);
  float fr = max(on(abs(g.x) * 2.05, 0.03, aa), on(abs(g.y + 0.1) * 3.15, 0.03, aa)), lit = step(0.6, hash2(floor(q) + s * 3.0));
  vec3 v = reflect(normalize(vWorld - uCamPos), n), sky = mix(uHorizon, uSkyMid, clamp(v.y * 2.0, 0.0, 1.0));
  vec3 wall = brick(c, p, vec2(0.2, 0.07), aa) * (1.0 - 0.28 * on(tri(p.y, 6.3), 0.16, aa)), gl = mix(vec3(0.035, 0.045, 0.055) + sky * 0.16, vec3(0.04), fr);
  float rail = step(g.y * 3.15, -0.35) * 0.5;
  vec3 deep = mix(c * 0.28 + sky * 0.07, vec3(0.16), rail);
  albedo = mix(mix(wall, gl, w), mix(wall, deep, open), bal);
  emissive += vec3(1.0, 0.72, 0.42) * uNight * 0.5 * lit * mix(w * (1.0 - fr), open * 0.6, bal);
} else {
  float w = vnoise(vec2(p.x * 7.0, p.y * 1.4 + uTime * 5.0)) * 0.6 + vnoise(vec2(p.x * 17.0, p.y * 3.0 + uTime * 8.0)) * 0.4;
  albedo = mix(c, vec3(0.75, 0.80, 0.82), smoothstep(0.35, 0.65, w)); emissive += vec3(0.1, 0.16, 0.2) * uNight * w;
}`,
  }));
}

// Railings on a see-through sheet, u along, v up, p.z its height: 0 steel pickets, 1 mesh panels between posts, 2 chain-link.
export function railMaterial(ctx) {
  return (RAIL ||= ctx.look.litMaterial({
    vertexColors: true, transparent: true, side: ctx.THREE.DoubleSide, vertexPars: 'attribute vec4 aW; varying vec4 vP;', vertexMain: 'vP = aW; vColor = pow(vColor, vec3(2.2));', fragmentPars: 'varying vec4 vP;',
    fragmentMain: /* glsl */ `
float ax = max(fwidth(vP.x), 1e-4), ay = max(fwidth(vP.y), 1e-4), h = vP.w;
int k = int(vP.z + 0.5);
#define LN(x, w, r, a) (clamp(((r) - abs(fract((x) / (w) + 0.5) - 0.5) * (w)) / (a) + 0.5, 0.0, 1.0) * min(1.0, 2.0 * (r) / (a)))
float post = LN(vP.x, 2.0, 0.03, ax), rail = clamp((0.03 - abs(vP.y - h + 0.03)) / ay + 0.5, 0.0, 1.0) * min(1.0, 0.06 / ay) + clamp((0.02 - abs(vP.y - 0.1)) / ay + 0.5, 0.0, 1.0) * min(1.0, 0.04 / ay);
float fill = k == 0 ? mix(LN(vP.x, 0.12, 0.009, ax), 0.15, smoothstep(0.03, 0.06, ax))
  : k == 1 ? mix(max(LN(vP.x, 0.05, 0.003, ax), LN(vP.y, 0.05, 0.003, ay)), 0.2, smoothstep(0.015, 0.035, ax))
  : mix(max(LN(vP.x + vP.y, 0.07, 0.003, ax + ay), LN(vP.x - vP.y, 0.07, 0.003, ax + ay)), 0.16, smoothstep(0.015, 0.035, ax));
albedo = vColor; alpha = min(1.0, max(max(post, rail), fill));
if (alpha < 0.03) discard;`,
  }));
}

const rgb = (hex) => [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16) / 255);

// A raw mesh of the same vertex layout: ground surfaces and railings.
export function sheet(ctx) {
  const P = [], N = [], C = [], A = [], I = [];
  let nv = 0;
  const vx = (x, y, z, n, u, v, kind, col, seed) => { P.push(x, y, z); N.push(n[0], n[1], n[2]); C.push(col[0], col[1], col[2]); A.push(u, v, kind, seed); return nv++; };
  const railings = { steel: '#3B3D3F' };
  return {
    vx, rgb, tri: (a, b, c) => I.push(a, b, c), get count() { return I.length; },
    // a railing on the points p = [x, y, z][], h high; y is its foot
    rail(p, h = 1.07, kind = 0, hex = railings.steel) {
      const col = rgb(hex);
      let u = 0, a = -1, b = -1;
      p.forEach((q, i) => {
        const e = p[Math.min(p.length - 1, i + 1)], d = p[Math.max(0, i - 1)], L = Math.hypot(e[0] - d[0], e[2] - d[2]) || 1, n = [(e[2] - d[2]) / L, 0, (d[0] - e[0]) / L];
        if (i) u += Math.hypot(q[0] - p[i - 1][0], q[2] - p[i - 1][2]);
        const s = vx(q[0], q[1], q[2], n, u, 0, kind, col, h), t = vx(q[0], q[1] + h, q[2], n, u, h, kind, col, h);
        if (i) I.push(a, s, b, b, s, t);
        a = s; b = t;
      });
    },
    mesh(mat, name, floor = false) {
      const { THREE } = ctx, g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(A, 4));
      g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat);
      m.name = name; m.matrixAutoUpdate = false;
      if (floor) m.userData.floor = true;   // ground.js: all of it is walked on, steep or high
      return m;
    },
  };
}

// skyline's kit plus what stands along a trail. key: the first part of its colliders' names.
export function things(ctx, key) {
  const k = kit(ctx);
  let id = 0;
  k.solid = (ring, top, bottom, o) => ctx.collide.addPolygon(Float32Array.from(ring), { top, bottom, id: `${key}:${id++}`, ...o });
  k.round = (x, z, r, top, bottom) => ctx.collide.addCircle(x, z, r, { top, bottom, walkable: false, id: `${key}:${id++}` }, 6);
  // a straight strip of width w round a -> b, as a ring
  k.band = (a, b, w) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (-(b[1] - a[1]) / L) * w / 2, z = ((b[0] - a[0]) / L) * w / 2; return [a[0] + x, a[1] + z, a[0] - x, a[1] - z, b[0] - x, b[1] - z, b[0] + x, b[1] + z]; };
  // a lamp: dark pole, flat square head; t: where its arm points
  k.lamp = (x, z, y, t = [1, 0], h = 4.6) => {
    k.style(M.PLAIN, '#8F8C86'); k.walls(circle(x, z, 0.22, 8), y - 0.4, y + 0.12); k.cap(circle(x, z, 0.22, 8), y + 0.12);
    k.style(M.STEEL, '#2A2B2D'); k.walls(circle(x, z, 0.065, 6), y + 0.1, y + h);
    const r = ccwRing(k.band([x - t[0] * 0.08, z - t[1] * 0.08], [x + t[0] * 0.78, z + t[1] * 0.78], 0.34));
    k.walls(r, y + h - 0.1, y + h); k.cap(r, y + h);
    k.style(M.LAMP, '#FFE9C4', 2.4); k.cap(r, y + h - 0.1, false);
    ctx.collide.addCircle(x, z, 0.16, { top: y + h, bottom: y - 1, walkable: false, id: `${key}:lamp${id++}` }, 6);   // `lamp`: the engine lights the ground under it
  };
  // a slatted bench along t
  k.bench = (x, z, y, t, L = 1.8, hex = '#7A5B3C', back = true) => {
    const p = (s, d) => [x + t[0] * s - t[1] * d, z + t[1] * s + t[0] * d], box = (s0, s1, d0, d1, y0, y1) => k.box(ccwRing([...p(s0, d0), ...p(s1, d0), ...p(s1, d1), ...p(s0, d1)]), y + y0, y + y1);
    k.style(M.STEEL, '#2F3032'); for (const s of [-L * 0.4, L * 0.4]) box(s - 0.03, s + 0.03, -0.2, 0.2, -0.1, 0.4);
    k.style(M.PLAIN, hex); box(-L / 2, L / 2, -0.23, 0.2, 0.4, 0.46); if (back) box(-L / 2, L / 2, 0.2, 0.25, 0.46, 0.85);
    k.solid(ccwRing([...p(-L / 2, -0.23), ...p(L / 2, -0.23), ...p(L / 2, 0.25), ...p(-L / 2, 0.25)]), y + 0.46, y - 0.5);
  };
  // steps from lo to hi along the line p (flat [x, z, ...], bottom first), n of them in the flights fl = [from, to][] (metres
  // along p), level in between; side walls reach down to `under`
  k.stairs = ({ p, w, n, fl, lo, hi }, hex = '#C4BFB3', kind = M.CON, under = 0.7) => {
    const pts = [], L = [0];
    for (let i = 0; i < p.length; i += 2) pts.push([p[i], p[i + 1]]);
    for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const at = (s) => { let i = 1; while (i < L.length - 1 && L[i] < s) i++; const [a, b] = [pts[i - 1], pts[i]], f = (s - L[i - 1]) / (L[i] - L[i - 1]), d = L[i] - L[i - 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
    const run = fl.reduce((a, f) => a + f[1] - f[0], 0), riser = (hi - lo) / n, cuts = [];
    let done = 0, s = 0;
    for (const [a, b] of fl) {
      const m = Math.max(1, Math.round(n * (done + b - a) / run) - Math.round(n * done / run)), first = Math.round(n * done / run);
      if (a > s + 0.02) cuts.push([s, a, first]);
      for (let i = 0; i < m; i++) cuts.push([a + (b - a) * i / m, a + (b - a) * (i + 1) / m, first + i + 1]);
      done += b - a; s = b;
    }
    const end = L[L.length - 1];
    if (end > s + 0.02) cuts.push([s, end, n]);
    k.style(kind, hex);
    const foot = [];
    for (const [a, b, i] of cuts) {
      const m = Math.max(1, Math.ceil((b - a) / 1.5));   // long landings bend with the line
      for (let j = 0; j < m; j++) {
        const A = at(a + (b - a) * j / m), B = at(a + (b - a) * (j + 1) / m), y = lo + riser * i, h = w / 2;
        const r = ccwRing([A[0] - A[3] * h, A[1] + A[2] * h, A[0] + A[3] * h, A[1] - A[2] * h, B[0] + B[3] * h, B[1] - B[2] * h, B[0] - B[3] * h, B[1] + B[2] * h]);
        k.box(r, y - riser - under, y); k.solid(r, y, y - 1.5 - under);
        if (!j) foot.push([A[0], y, A[1], A[2], A[3]]);
        if (b === end && j === m - 1) foot.push([B[0], y, B[1], B[2], B[3]]);
      }
    }
    return foot;   // [x, y, z, tx, tz] of every edge, for a handrail
  };
  return k;
}
export const ccwRing = (r) => { let a = 0; const n = r.length; for (let i = 0; i < n; i += 2) a += r[i] * r[(i + 3) % n] - r[(i + 2) % n] * r[i + 1]; if (a > 0) return r; const o = []; for (let i = n - 2; i >= 0; i -= 2) o.push(r[i], r[i + 1]); return o; };

// ornamental grass in December: a sheaf of tan blades, each a thin triangle seen from both sides
export function tuft(F, x, y, z, h, i) {
  const rnd = (a) => { let t = Math.imul((i * 131 + a) ^ 0x9e3779b9, 0x85ebca6b); t ^= t >>> 13; t = Math.imul(t, 0xc2b2ae35); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
  const col = F.rgb(['#BDA671', '#A99362', '#8F9058', '#CDB98A'][(rnd(0) * 4) | 0]), dark = col.map((v) => v * 0.7);
  for (let b = 0; b < 11; b++) {
    const a = (b + rnd(b + 1)) * 0.571, l = h * (0.7 + 0.5 * rnd(b + 20)), out = l * (0.25 + 0.45 * rnd(b + 40)), c = Math.cos(a), s = Math.sin(a), w = 0.05 + 0.05 * h;
    const p = (r, d, v, q) => F.vx(x + c * r - s * d, y + v, z + s * r + c * d, [c * 0.4, 0.9, s * 0.4], r, v, M.LEAF, q, 0), A = p(0.05, -w, -0.08, dark), B = p(0.05, w, -0.08, dark), T = p(out, 0, l, col);
    F.tri(A, B, T); F.tri(B, A, T);
  }
}
