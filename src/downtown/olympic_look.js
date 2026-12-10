// Centennial Olympic Park's one material: paving patterns, water, stone, bronze and signs, chosen by vW.z.
// vW = (u, v, kind, seed): metres along and across (paving: local or world x, z; walls: along, height).
import { centres } from './olympic_fountain.js';

export const M = { PLAIN: 0, GRANITE: 1, SHAFT: 2, LAMP: 3, BRONZE: 4, SIGN: 5, FLAG: 6, FALL: 7, GLASS: 8, SHRUB: 9, SEAM: 10, MURAL: 11, BARS: 12, BRICK: 13,
  SQUARES: 20, CROSS: 21, CHECK: 22, PLAZA: 23, COURT: 24, STONE: 25, JOINT: 26, QUILT: 27, SWIRL: 28, MULCH: 29, CREEK: 30, POOL: 31, CONCRETE: 32, TURF: 33, RUBBER: 34, FRAMES: 35, GRATE: 36 };

// Lettering of the whole area, in our own plain capitals: rows of one 512 px canvas.
export const ROWS = ['CENTENNIAL OLYMPIC PARK', '100', 'SKYVIEW ATLANTA', 'TABERNACLE', 'WAFFLE HOUSE', 'MARGARITAVILLE', 'EMBASSY SUITES', 'AC HOTEL', 'VISITOR INFORMATION', 'IN CELEBRATION', 'ATLANTA 1996', 'MOXY', 'CLUB WYNDHAM', 'PARKING', 'MUSEUM TOWER', 'OPEN ALL NIGHT'];
export function signTexture(THREE) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  ROWS.forEach((t, i) => { g.font = 'bold 29px Helvetica, Arial, sans-serif'; const w = g.measureText(t).width; g.setTransform(500 / w, 0, 0, 1, 256, i * 32 + 17); g.fillText(t, 0, 0); });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; tex.format = THREE.RedFormat;
  return tex;
}

export function parkMaterial(ctx, tex) {
  const { look } = ctx, c = (hex) => { const v = look.linV(hex); return `vec3(${v.x.toFixed(4)}, ${v.y.toFixed(4)}, ${v.z.toFixed(4)})`; };
  const RED = c('#9A5747'), TAN = c('#BF9274'), YEL = c('#C7B48C'), DRED = c('#7C382C'), GRA = c('#A3A5A6'), LIGHT = c('#D0CECA'), ORA = c('#B07B60');
  return look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aW; varying vec4 vW;',
    vertexMain: 'vW = aW; vColor = pow(vColor, vec3(2.2));',
    uniforms: { uSign: { value: tex }, uRing: { value: centres(ctx.THREE) } },
    fragmentPars: /* glsl */ `
varying vec4 vW;
uniform sampler2D uSign;
uniform vec2 uRing[5];
float px(vec2 p) { return max(max(fwidth(p.x), fwidth(p.y)), 1e-4); }
float on(float d, float hw, float aa) { return clamp((hw - d) / aa + 0.5, 0.0, 1.0); }   // 1 where d < hw
float odd(float x) { return mod(floor(x), 2.0); }
// bricks 0.2 x 0.1 m in running bond; they melt into their mean colour before they get smaller than a pixel
vec3 brick(vec3 c, vec2 p, float aa) {
  float f = 1.0 - smoothstep(0.014, 0.05, aa);
  vec2 q = p / vec2(0.2, 0.1);
  q.x += 0.5 * odd(q.y);
  vec2 g = fract(q), id = floor(q);
  return c * mix(0.94, (0.86 + 0.24 * hash2(id)) * (1.0 - 0.28 * max(step(g.x, 0.06), step(g.y, 0.12))), f) * (0.93 + 0.14 * vnoise(p * 0.4));
}
vec3 stone(vec3 c, vec2 p, float joint, float aa) {
  float f = 1.0 - smoothstep(0.02, 0.1, aa);
  vec2 g = abs(fract(p / joint) - 0.5) * joint;
  float j = joint > 0.0 ? on(joint * 0.5 - max(g.x, g.y), 0.012, aa) : 0.0;
  return c * (0.94 + 0.1 * vnoise(p * 0.7)) * (1.0 + f * 0.16 * (vnoise(p * 31.0) - 0.5)) * (1.0 - 0.35 * j * f);
}
// Light on water: a little sky straight down, much of it at a flat angle.
vec3 wet(vec3 bed, vec2 p) {
  vec3 v = normalize(vWorld - uCamPos);
  float r = vnoise(p * 2.1 + uTime * vec2(0.5, 0.3)) + vnoise(p * 3.7 - uTime * vec2(0.4, 0.6)) - 1.0;
  float f = pow(1.0 - clamp(abs(v.y) + r * 0.05, 0.0, 1.0), 3.0);
  return mix(bed * (0.92 + 0.14 * r), mix(uSkyMid, uHorizon, f) * (0.8 + 0.3 * r), 0.1 + 0.6 * f);
}`,
    fragmentMain: /* glsl */ `
int k = int(vW.z + 0.5);
vec2 p = vW.xy;
float s = vW.w, aa = px(p);
vec3 c = vColor;
if (k >= 20) {
  if (k <= 22) {
    // walks: s = width. Granite edges; nested squares, cross stripes or a checker inside
    float av = abs(p.y), e = s * 0.5 - (k == 20 ? 0.45 : 0.3);
    if (k == 20) {
      float b = max(abs(fract(p.x / 3.6) - 0.5) * 3.6, av);
      c = mix(${DRED}, ${TAN}, on(b, 1.36, aa));
      c = mix(c, ${RED}, on(b, 0.95, aa));
      c = mix(c, ${TAN}, on(b, 0.5, aa));
    } else {
      float w = k == 21 ? 1.2 : 0.6, a = k == 21 ? odd(p.x / w) : abs(odd(p.x / w) - odd(p.y / w + 20.0));
      c = mix(mix(${RED}, ${TAN}, a), mix(${RED}, ${TAN}, 0.5), smoothstep(0.15, 0.6, aa / w));
    }
    albedo = mix(stone(${GRA}, p, 0.9, aa), brick(c, p, aa), on(av, e, aa));
  } else if (k == 23) {
    // the plaza: 9.72 m cells between granite strips, three strips of brick in each
    vec2 q = (p - vec2(363.4, 1625.0)) / vec2(9.72, 9.65), id = floor(q), f = (q - id) * vec2(9.72, 9.65);
    bool mid = id.x > 2.5 && id.x < 6.5, prom = abs(p.y - 1649.3) < 4.8;
    float a = odd((mid ? f.x : f.y) / 3.24 + id.x + id.y);
    if (prom && !mid) a = abs(odd(f.x / 3.24) - odd(f.y / 3.22 + id.x));
    c = brick(mix(${RED}, ${TAN}, a), p, aa);
    vec2 d = min(f, vec2(9.72, 9.65) - f);
    float g = max(on(min(d.x, d.y), 0.225, aa), on(max(abs(f.x - 4.86), abs(f.y - 4.82)), 0.3, aa) * 0.8);
    g = max(g, max(on(abs(p.y - 1644.4), 0.75, aa), on(abs(p.y - 1654.2), 0.6, aa)));
    albedo = mix(c, stone(${GRA}, p, 1.2, aa), g);
  } else if (k == 24) {
    // the fountain court: paler brick fields, five plain granite rings flush with it, wet round the jets
    vec2 q = (p - vec2(402.0, 1664.1)) / 9.57, d = abs(fract(q + 0.5) - 0.5) * 9.57, id = floor((p - vec2(395.9, 1654.5)) / 3.2);
    float t = odd(id.x + id.y);
    c = mix(mix(${RED}, ${TAN}, 0.45), mix(${TAN}, ${YEL}, step(0.5, hash2(id + 9.0))), t);
    c = mix(brick(c, p, aa), ${LIGHT} * 0.82, on(min(d.x, d.y), 0.175, aa));
    c = mix(c, vec3(0.03), on(max(abs(abs(p.x - 411.6) - 4.85), abs(abs(p.y - 1673.7) - 7.9)), 0.3, aa));
    float w = 9.0;
    for (int i = 0; i < 5; i++) {
      vec2 v = p - uRing[i];
      float r = length(v);
      w = min(w, abs(r - 3.0));
      float j = on(abs(fract(atan(v.y, v.x) * 5.73 + 0.5) - 0.5) * 0.6, 0.012, aa);
      c = mix(c, ${GRA} * (0.95 + 0.1 * vnoise(p * 3.0)) * (1.0 - 0.4 * j), on(abs(r - 3.415), 0.465, aa));
    }
    albedo = c * mix(0.62, 1.0, smoothstep(0.4, 1.7, w + 1.1 * (vnoise(p * 1.3) - 0.5)));
  } else if (k == 25) albedo = stone(c, p, s, aa);
  else if (k == 26) {
    // where two walks cross: grey granite, a lighter cross and a dark middle
    vec2 q = abs(p);
    albedo = stone(mix(${GRA} * 0.86, ${LIGHT}, max(on(min(abs(q.x - 1.2), abs(q.y - 1.2)), 0.6, aa) * on(max(q.x, q.y), 1.8, aa), on(max(q.x, q.y), 0.55, aa))), p, 1.2, aa);
  } else if (k == 27) {
    // a quilt: local x, z from its centre, s = which one
    vec2 q = abs(p), id = floor(p / 3.8);
    float m = max(q.x, q.y), r = length(p);
    c = brick(mix(${ORA}, ${RED}, step(5.0, abs(id.x + 0.5) * 2.0 + abs(id.y + 0.5) * 2.0)), p, aa);
    vec2 g = abs(fract(p / 3.8 + 0.5) - 0.5) * 3.8;
    c = mix(c, ${GRA} * 0.9, on(min(g.x, g.y), 0.16, aa));
    vec3 G = stone(${GRA}, p, 0.95, aa), L = stone(${LIGHT}, p, 0.0, aa);
    if (s < 0.5) c = mix(c, mix(G, G * 0.8, abs(odd(p.x / 0.95) - odd(p.y / 0.95 + 8.0))), on(m, 3.7, aa));
    else if (s < 1.5) c = mix(c, mix(G * 0.75, L, on(min(q.x, q.y), 0.8, aa)), on(m, 3.8, aa));
    else if (s < 2.5) c = mix(c, mix(G, brick(${RED}, p, aa), on(m, 2.6, aa)), on(m, 3.6, aa));
    else if (s < 3.5) c = mix(mix(c, G * 0.7, on(m, 3.7, aa)), mix(L, vec3(0.08), step(0.72, hash2(floor(p * 2.4))) * on(max(abs(fract(p.x * 2.4) - 0.5), abs(fract(p.y * 2.4) - 0.5)), 0.28, aa * 2.4)), on(length(p * vec2(1.0, 1.1)), 3.5, aa));
    else {
      float a = atan(p.y, p.x) / 0.5236, pet = abs(fract(a) - 0.5);
      c = mix(c, mix(L, G * 0.55, on(abs(r - 2.5), 0.5, aa) * step(pet, 0.36)), on(r, 3.3, aa));
      c = mix(c, G * 0.8, on(abs(r - 3.45), 0.16, aa));
    }
    albedo = mix(c, L, 1.0 - on(m, 7.6, aa));
  } else if (k == 28) {
    // stair pools: blue-grey tiles, pinwheels under shallow water
    vec2 id = floor(p / 2.65), q = p - (id + 0.5) * 2.65;
    float r = length(q), a = atan(q.y, q.x);
    float w = on(abs(fract((a * 4.0 + r * 3.6) / 6.2832) - 0.5) * r * 0.9, 0.13, max(aa, 0.02)) * step(0.22, r) * on(r, 1.5, aa);
    albedo = wet(mix(c, ${c('#8FA0A6')}, w * 0.75) * (0.9 + 0.2 * hash2(floor(p / 0.3))), p);
    emissive += vec3(0.10, 0.22, 0.30) * uNight * (0.4 + 0.6 * w);
  } else if (k == 29) albedo = c * (0.7 + 0.6 * fbm3(p * 2.2)) * (0.85 + 0.3 * vnoise(p * 19.0));
  else if (k == 30) albedo = wet(mix(${c('#5D6A55')}, c, smoothstep(0.35, 0.7, vnoise(p * 1.4))), p * 1.6);
  else if (k == 31) {
    // the reflecting pool: five dark slate bands and four green ones
    float x = abs(p.x - 412.0), g = min(abs(x - 4.8), abs(x - 14.5));
    albedo = wet(mix(${c('#2C3A44')}, ${c('#5C7068')}, on(g, 1.6, aa)), p * 0.8);
  } else if (k == 33) albedo = c * (0.9 + 0.2 * vnoise(p * 1.1)) * (0.92 + 0.16 * vnoise(p * 23.0));
  else if (k == 34) albedo = mix(${c('#8E3A30')}, vec3(0.03), abs(odd(p.x / 1.2) - odd(p.y / 1.2))) * (0.9 + 0.2 * vnoise(p * 9.0));
  else if (k == 35) {
    // the podium plaza: pale granite, two broken grey frames
    vec2 q = abs(p);
    float m = max(q.x, q.y), f = max(on(abs(m - 4.7), 0.45, aa), on(abs(m - 6.3), 0.18, aa)) * step(0.9, min(q.x, q.y) + step(6.0, m) * 2.0);
    albedo = stone(mix(${LIGHT}, ${GRA} * 0.7, f), p, 1.55, aa);
  } else if (k == 36) {
    // a tree grate: steel square in a grey one
    vec2 q = abs(p);
    float m = max(q.x, q.y), b = on(abs(fract(m / 0.16) - 0.5) * 0.16, 0.035, aa) * (1.0 - smoothstep(0.03, 0.12, aa));
    albedo = mix(stone(${GRA}, p, 1.2, aa), mix(${c('#4A3A30')}, vec3(0.02), b), on(m, 1.22, aa));
  } else albedo = stone(c, p, 1.5, aa);
} else if (k == 0) albedo = c * (0.94 + 0.1 * vnoise(p * 0.9));
else if (k == 1) albedo = stone(c, p, s, aa);
else if (k == 2) {
  // light tower skin: staggered holes; at night each is a warm point
  vec2 q = p / vec2(0.26, 0.24);
  q.x += 0.5 * odd(q.y);
  float f = 1.0 - smoothstep(0.05, 0.16, aa), h = on(length(fract(q) - 0.5), 0.24, aa / 0.25);
  albedo = c * (0.95 + 0.08 * vnoise(p * 1.3)) * mix(0.86, 1.0 - 0.72 * h, f);
  emissive += vec3(1.0, 0.72, 0.38) * uNight * mix(0.34, 1.5 * h, f);
} else if (k == 3) { albedo = c; emissive += c * s * uNight; }
else if (k == 4) {
  // bronze: s = how green
  float g = vnoise(p * 3.0 + vWorld.y * 2.0), fr = pow(1.0 - abs(dot(normalize(vWorld - uCamPos), n)), 2.0);
  albedo = mix(c, ${c('#5F8F78')}, s * smoothstep(0.3, 0.75, g)) * (0.8 + 0.4 * g) + 0.10 * fr;
} else if (k == 5) {
  if (texture(uSign, p).r < 0.45) discard;
  albedo = c; emissive += c * s * uNight;
} else if (k == 6) {
  // the flag of the United States: 13 stripes and the canton
  vec2 q = vec2(p.x * 6.0, p.y * 5.0 + odd(p.x * 6.0) * 0.5);
  albedo = mix(vec3(0.82), vec3(0.45, 0.02, 0.03), odd(p.y * 13.0 + 1.0));
  if (p.x < 0.4 && p.y > 0.46) albedo = mix(vec3(0.02, 0.04, 0.16), vec3(0.8), on(length((fract(vec2(p.x * 15.0, p.y * 12.0)) - 0.5)), 0.28, 0.2));
} else if (k == 7) {
  float w = vnoise(vec2(p.x * 9.0, p.y * 1.4 + uTime * 5.0)) * 0.6 + vnoise(vec2(p.x * 21.0, p.y * 3.0 + uTime * 8.0)) * 0.4;
  albedo = mix(c, vec3(0.78, 0.84, 0.88), smoothstep(0.3, 0.6, w));
  emissive += vec3(0.25, 0.4, 0.55) * uNight * w;
} else if (k == 8) {
  // glazing: a mullion every s metres, floors of 3.2 m
  vec2 g = abs(fract(p / vec2(s, 3.2)) - 0.5) * vec2(s, 3.2);
  float m = max(on(s * 0.5 - g.x, 0.05, aa), on(1.6 - g.y, 0.06, aa));
  vec3 v = reflect(normalize(vWorld - uCamPos), n);
  albedo = mix(c + mix(uHorizon, uSkyMid, clamp(v.y * 2.0, 0.0, 1.0)) * 0.22, vec3(0.62), m * (1.0 - smoothstep(0.1, 0.5, aa)));
  emissive += vec3(1.0, 0.72, 0.42) * uNight * 0.5 * step(0.35, hash2(floor(p / vec2(s * 2.0, 3.2)) + 5.0)) * (1.0 - m);
} else if (k == 9) {
  float f = vnoise(vWorld.xz * 5.0 + vWorld.y * 6.0) * 0.6 + vnoise(vWorld.xz * 13.0 - vWorld.y * 11.0) * 0.4;
  albedo = c * (0.45 + 1.0 * f);
} else if (k == 10) albedo = c * (1.0 - 0.3 * on(abs(fract(p.x / 0.5) - 0.5) * 0.5, 0.03, aa) * (1.0 - smoothstep(0.08, 0.3, aa))) * (0.95 + 0.1 * vnoise(p));
else if (k == 11) {
  // a cheerful wall painting of our own: hills, a rainbow, round trees, a purple friend
  vec2 q = vec2(p.x, p.y);
  albedo = mix(${c('#6FC3D8')}, ${c('#F2D35B')}, smoothstep(2.6, 0.4, q.y));
  float r = length(q - vec2(2.6, 0.2));
  if (r > 1.3 && r < 2.2) albedo = 0.55 + 0.45 * cos(6.2832 * ((r - 1.3) / 1.1 + vec3(0.0, 0.67, 0.33)));
  albedo = mix(albedo, ${c('#8E5BB5')}, on(length((q - vec2(5.4, 1.4)) * vec2(1.0, 0.8)), 1.05, aa));
  albedo = mix(albedo, vec3(0.9), on(min(length(q - vec2(5.05, 1.8)), length(q - vec2(5.7, 1.8))), 0.22, aa));
  albedo = mix(albedo, vec3(0.02), on(min(length(q - vec2(5.08, 1.8)), length(q - vec2(5.67, 1.8))), 0.1, aa));
  albedo = mix(albedo, ${c('#D8506A')}, on(abs(q.y - 2.85 - 0.15 * sin(q.x * 3.0)), 0.16, aa));
  vec2 t = vec2((fract(q.x / 1.15) - 0.5) * 1.15, q.y - 0.42 - 0.2 * hash2(vec2(floor(q.x / 1.15), 3.0)));
  albedo = mix(albedo, ${c('#4FA04A')}, on(length(t), 0.42, aa));
} else albedo = brick(c, p, aa);`,
  });
}

// The park fence: steel bars 12 cm apart between two rails, on a see-through sheet so that far away it fades to a veil.
export function fenceMaterial(ctx) {
  return ctx.look.litMaterial({
    vertexColors: true, transparent: true, depthWrite: false, vertexPars: 'attribute vec4 aW; varying vec2 vP;', vertexMain: 'vP = aW.xy; vColor = pow(vColor, vec3(2.2));', fragmentPars: 'varying vec2 vP;',
    fragmentMain: /* glsl */ `
float ax = max(fwidth(vP.x), 1e-4), ay = max(fwidth(vP.y), 1e-4);
float bar = mix(clamp((0.011 - abs(fract(vP.x / 0.12) - 0.5) * 0.12) / ax + 0.5, 0.0, 1.0), 0.19, smoothstep(0.03, 0.06, ax));
float rail = (clamp((0.025 - abs(vP.y - 1.12)) / ay + 0.5, 0.0, 1.0) + clamp((0.025 - abs(vP.y - 0.12)) / ay + 0.5, 0.0, 1.0)) * min(1.0, 0.05 / ay);
albedo = vColor; alpha = min(1.0, max(bar, rail));
if (alpha < 0.02) discard;`,
  });
}
