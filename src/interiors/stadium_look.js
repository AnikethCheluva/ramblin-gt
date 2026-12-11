// The looks of Mercedes-Benz Stadium's inside: four materials, the boards' canvas and the atlas of signs.
// One big material paints nearly everything by `aK` = (kind, u, v, w), u and v in metres unless said otherwise. No club, league
// or sponsor marks anywhere: the boards show our own graphics.
import * as THREE from 'three';

export const K = { PLAIN: 0, CONC: 1, FLOOR: 2, METAL: 3, TREAD: 4, SUITE: 5, SIGN: 6, LAMP: 7, GLOW: 8, PETAL: 9, BELT: 10, BLOCK: 11, HALO: 12, RIBBON: 13, COLUMN: 14, SCREEN: 15, FIELD: 16, WOOD: 17, CLOTH: 18, SKY: 19, TOWER: 20, LAND: 21 };
export const G = { PANE: 0, RAIL: 1, FILM: 2, GLARE: 3 };

const PARS = 'attribute vec4 aK; varying vec4 vK; varying vec3 vP;', MAIN = 'vK = aK; vP = transformed;';
// ln: a line of half width h whose middle is d away, p metres a pixel: thin ones fade instead of crawling
// per: distance to the nearest multiple of s; tri: a net of triangles; film: daylight through white foil
const line = /* glsl */ `
  float ln(float d, float h, float p) { return clamp((h - d) / max(p, 1e-4) + 0.5, 0.0, 1.0) * min(1.0, 2.0 * h / max(p, 1e-4)); }
  float per(float x, float s) { return abs(fract(x / s + 0.5) - 0.5) * s; }
  float tri(vec2 q, float s, float h, float p) { return max(ln(per(q.y, s), h, p), max(ln(per(q.x * 0.866 + q.y * 0.5, s), h, p), ln(per(q.x * 0.866 - q.y * 0.5, s), h, p))); }
  vec3 film() { vec3 s = mix(uHorizon, uSkyMid, 0.35); return mix(s, vec3(luma(s)), 0.55) * 1.25; }
`;

// The kinds of BIG, by number (kept out of the shader text, which is sent as it is):
//   1 CONC: concrete: cloudy, cast in 3 m panels
//   2 FLOOR: polished concrete floor
//   3 METAL: profiled sheet; w 1: the flat roof, a mesh of steel under it
//   4 TREAD: a step of the stands: u from its middle, w half its length; stairs at both ends
//   5 SUITE: suites: dim rooms behind a row of chairs, u along, v = height 0..1
//   8 GLOW: foil walls: bright by day, in a steel grid
//   9 PETAL: roof petals: pillows of white foil between a lattice of tubes
//  10 BELT: moving steps
//  11 BLOCK: painted blocks
//  12 HALO: the ring board: u 0..4 round it (the canvas repeats four times), v 0..1
//  13 RIBBON: ribbons: u in metres, v 0..1. The words stand, the red runs
//  14 COLUMN: the great column: u, v 0..1
//  15 SCREEN: the wide screen behind 101 to 103: letters of the atlas over moving colours, one picture over all three backs
//  16 FIELD: the field: x, z from its middle, in metres. NFL lines, the city's name in both end zones, read from the field
//  17 WOOD: timber boards
//  18 CLOTH: hanging cloth, u and v 0..1: chevrons in its own colour
//  19 to 21: what the window shows, with its own light: the sky, the towers (windows lit at night), the ground
const BIG = /* glsl */ `
  int k = int(vK.x + 0.5);
  vec2 q = vK.yz, qx = dFdx(q), qy = dFdy(q), fw = abs(qx) + abs(qy);
  float px = max(fw.x, fw.y);
  vec3 an = abs(normalize(vNormalW));
  vec2 g = an.y > 0.5 ? vP.xz : an.x > 0.5 ? vP.zy : vP.xy;
  if (k == 1) {
    albedo *= 0.86 + 0.26 * fbm3(g * 0.9) - 0.16 * max(ln(per(g.x, 3.0), 0.015, fwidth(g.x)), ln(per(g.y, 3.0), 0.015, fwidth(g.y)));
  } else if (k == 2) {
    float gl = 1.0 - abs(dot(n, normalize(uCamPos - vWorld)));
    albedo *= 0.88 + 0.2 * fbm3(g * 0.35) - 0.2 * max(ln(per(g.x, 6.0), 0.012, fwidth(g.x)), ln(per(g.y, 6.0), 0.012, fwidth(g.y)));
    albedo += 0.12 * gl * gl * gl * (0.6 + 0.6 * vnoise(g * 0.6));
  } else if (k == 3) {
    float r = abs(fract(q.x / 0.5) - 0.5) * 2.0;
    albedo *= mix(0.76 + 0.34 * smoothstep(0.25, 0.7, r), 0.95, clamp(fw.x * 2.8, 0.0, 1.0)) * (1.0 - 0.3 * ln(per(q.y, 9.0), 0.05, fw.y));
    if (vK.w > 0.5) albedo = vColor * (0.45 + 2.4 * tri(q, 4.6, 0.14, px) + 1.2 * tri(q.yx + 2.0, 2.9, 0.07, px));
  } else if (k == 4) {
    float e = vK.w - abs(q.x), a = clamp((0.6 - e) / max(fw.x, 1e-3) + 0.5, 0.0, 1.0);
    albedo *= mix(0.62, 1.12, a) * (0.9 + 0.2 * fbm3(g * 1.3));
    albedo = mix(albedo, vec3(0.75, 0.72, 0.6), a * 0.7 * ln(abs(q.y - 0.04), 0.035, fw.y));
  } else if (k == 5) {
    float c = floor(q.x / 4.6), f = fract(q.x / 4.6), h = hash2(vec2(c, 7.0));
    vec3 room = mix(vec3(0.17, 0.125, 0.085), vec3(0.11, 0.115, 0.125), step(0.6, h)) * (0.35 + 0.9 * q.y) * (0.55 + 0.6 * hash2b(vec2(c, 2.0)));
    room = mix(room, vec3(1.5, 1.2, 0.8), ln(abs(q.y - 0.93), 0.016, fw.y) * step(abs(f - 0.5), 0.3));
    room = mix(room, mix(vec3(0.25, 0.6, 1.2), vec3(1.2, 0.3, 0.25), step(0.5, hash2(vec2(c, floor(uTime * 0.2))))), step(abs(f - 0.4), 0.1) * step(abs(q.y - 0.63), 0.07));
    room *= 1.0 - 0.9 * step(q.y, 0.13 + 0.09 * step(0.25, fract(q.x * 1.6)));
    emissive = room * 0.3 * (1.0 - ln(0.5 - abs(f - 0.5), 0.025, fw.x / 4.6)); albedo = vec3(0.03);
  } else if (k == 6) {
    vec3 t = texture2D(uAtlas, q).rgb; albedo *= t; emissive = t * vK.w;
  } else if (k == 7) {
    emissive = vColor * vK.w; albedo = vec3(0.0);
  } else if (k == 8) {
    float l = max(ln(per(q.x, 3.2), 0.09, fw.x), ln(per(q.y, 3.2), 0.09, fw.y));
    emissive = film() * (0.8 + 0.25 * vnoise(q * 0.15)) * (1.0 - 0.8 * l); albedo *= 0.15;
  } else if (k == 9) {
    float l = tri(q, 4.2, 0.13, px * 1.1);
    emissive = film() * (0.82 + 0.2 * vnoise(q * 0.12 + 9.0)) * (1.0 - 0.75 * l) * (1.0 - 0.4 * ln(q.x, 0.5, fw.x)) + vec3(0.012, 0.013, 0.016) * uNight; albedo = vec3(0.10) * (1.0 - l);
  } else if (k == 10) {
    float s = per(q.y + uTime * 0.6, 0.4); albedo *= 1.0 - 0.6 * ln(s, 0.03, fw.y) - 0.25 * ln(per(q.x, 0.06), 0.012, fw.x);
    albedo = mix(albedo, vec3(0.8, 0.6, 0.1), ln(abs(abs(q.x) - vK.w), 0.03, fw.x));
  } else if (k == 11) {
    vec2 s = vec2(0.4, 0.2), c = g / s; c.x += 0.5 * mod(floor(c.y), 2.0); vec2 f = abs(fract(c) - 0.5);
    albedo *= 0.95 + 0.08 * hash2(floor(c)) - 0.18 * max(ln((0.5 - f.x) * s.x, 0.006, fwidth(g.x)), ln((0.5 - f.y) * s.y, 0.006, fwidth(g.y)));
  } else if (k == 12) {
    float u = fract(q.x), t = uTime * 0.05, d = abs(fract(q.x * 1.0 - q.y * 0.12 + t) - 0.5) * 2.0, e = abs(fract(q.x * 2.0 + q.y * 0.2 - t * 1.4) - 0.5) * 2.0;
    vec3 c = mix(vec3(0.012, 0.014, 0.022), vec3(0.55, 0.015, 0.03), smoothstep(0.55, 0.95, d));
    c = mix(c, vec3(0.02, 0.09, 0.30), smoothstep(0.7, 1.0, e) * 0.9);
    c += vec3(0.5) * smoothstep(0.985, 1.0, d) + vec3(0.9, 0.05, 0.08) * step(0.965, q.y) + vec3(0.9, 0.05, 0.08) * step(q.y, 0.03);
    vec4 m = texture2D(uBoard, vec2(u, 1.0 - (1.0 - q.y) * 0.4218));
    emissive = mix(c, m.rgb, m.a) * 0.95; albedo = vec3(0.0);
  } else if (k == 13) {
    vec4 m = texture2D(uBoard, vec2(fract(q.x / 46.0), 0.5605 - (1.0 - q.y) * 0.0625));
    float d = abs(fract(q.x / 23.0 - uTime * 0.07) - 0.5) * 2.0;
    vec3 c = mix(vec3(0.012, 0.016, 0.03), vec3(0.5, 0.012, 0.025), smoothstep(0.35, 0.9, d) * (0.5 + 0.5 * step(0.5, fract(q.x * 0.8 + q.y * 0.6))));
    emissive = mix(c, m.rgb, m.a) * 0.9; albedo = vec3(0.0);
  } else if (k == 14) {
    float d = abs(fract(q.y * 1.5 + abs(q.x - 0.5) * 0.7 - uTime * 0.12) - 0.5) * 2.0;
    vec3 c = mix(vec3(0.02, 0.03, 0.08), vec3(0.55, 0.012, 0.03), smoothstep(0.2, 0.9, q.y * 0.6 + d * 0.4));
    c += vec3(0.5, 0.45, 0.4) * smoothstep(0.93, 1.0, d);
    vec4 m = texture2D(uBoard, vec2(0.703 * q.y, 0.4218 - 0.375 * q.x));
    emissive = mix(c, m.rgb, m.a) * 0.95; albedo = vec3(0.0);
  } else if (k == 15) {
    float d = abs(fract((vP.z - vP.y * 0.7) / 17.0 - uTime * 0.04) - 0.5) * 2.0;
    vec3 c = mix(vec3(0.5, 0.012, 0.03), vec3(0.015, 0.06, 0.26), smoothstep(-4.0, 30.0, vP.z + vP.y * 0.8 - 14.0 + 9.0 * d)) * (0.55 + 0.6 * d) + 0.35 * smoothstep(0.975, 1.0, d);
    emissive = mix(c, vec3(1.0), texture2D(uAtlas, q).r) * 0.9; albedo = vec3(0.0);
  } else if (k == 16) {
    const float YD = 0.9144, X = 54.864, Z = 24.384;
    vec2 a = abs(q);
    float t = fbm3(q * 0.28) + 0.5 * vnoise(q * 9.0) * clamp(1.5 - px * 12.0, 0.0, 1.0);
    albedo = vec3(0.175, 0.275, 0.088) * (0.72 + 0.42 * t);
    float w = 0.0, o = max(a.x - X, a.y - Z), in_ = step(a.y, Z);
    float ow = max(fwidth(o), 1e-4); w = clamp(o / ow + 0.5, 0.0, 1.0) * clamp((1.83 - o) / ow + 0.5, 0.0, 1.0);
    if (o < 0.0) {
      if (a.x < 45.9) {
        w = max(w, ln(per(q.x, 5.0 * YD), 0.06, fw.x));
        w = max(w, ln(per(q.x, YD), 0.05, fw.x) * max(ln(abs(a.y - 2.82), 0.3, fw.y), ln(abs(a.y - Z + 0.45), 0.3, fw.y)));
        float c = floor(q.x / (10.0 * YD) + 0.5), r = (q.x - c * 10.0 * YD) * sign(q.y), v = (Z - 6.4 - a.y) / 1.83;
        if (abs(c) < 4.5 && v > 0.0 && v < 1.0 && abs(r) > 0.2 && abs(r) < 1.5) {
          float digit = r > 0.0 ? 0.0 : 5.0 - abs(c), u = r > 0.0 ? (r - 0.2) / 1.3 : (r + 1.5) / 1.3;
          w = max(w, textureGrad(uAtlas, vec2((digit + u) * 0.03125, 0.0625 * v), qx * vec2(0.024, 0.034), qy * vec2(0.024, 0.034)).r);
        }
      }
      float u = q.y * sign(q.x) / 33.0 + 0.5, v = (a.x - 47.7) / 5.2;
      if (abs(u - 0.5) < 0.5 && v > 0.0 && v < 1.0) w = max(w, textureGrad(uAtlas, vec2(0.21875 + u * 0.1875, 0.0625 * v), qx.yx * vec2(0.0057, 0.012), qy.yx * vec2(0.0057, 0.012)).r);
      w = max(w, ln(abs(a.x - 45.72), 0.1, fw.x));
      w = max(w, ln(abs(a.x - 43.9), 0.05, fw.x) * ln(a.y, 0.45, fw.y));
    }
    albedo = mix(albedo, vec3(0.72, 0.74, 0.7), w * 0.94);
    albedo = mix(albedo, vec3(0.6, 0.5, 0.04), 0.7 * ln(abs(o - 3.7), 0.05, px) * step(per(q.x + q.y, 1.4), 0.45));
  } else if (k == 17) {
    albedo *= 0.8 + 0.35 * hash2(vec2(floor(q.x / 0.18), 3.0)) - 0.35 * ln(per(q.x, 0.18), 0.008, fw.x) + 0.12 * (vnoise(vec2(q.x * 30.0, q.y * 2.0)) - 0.5);
  } else if (k == 18) {
    float d = fract(q.y * 2.5 + abs(q.x - 0.5) * 1.2);
    albedo = mix(albedo, vec3(0.75, 0.73, 0.7), step(abs(d - 0.5), 0.05) + step(0.93, max(abs(q.x - 0.5) * 2.0, 0.0)));
    albedo *= 0.85 + 0.2 * vnoise(vec2(q.x * 5.0, 2.0));
  } else if (k > 18) {
    vec3 d = normalize(vWorld - uCamPos); float day = 1.0 - uNight;
    vec3 hz = horizonColor(d), sky = mix(mix(hz, uSkyMid, smoothstep(0.0, 0.22, d.y)), uSkyTop, smoothstep(0.2, 0.9, d.y));
    if (k == 19) albedo = sky;
    else if (k == 20) {
      vec2 s = vec2(3.2, 3.7), c = floor(q / s), f = fract(q / s); float far = clamp(max(fwidth(q.x), fwidth(q.y)) * 0.5 - 0.3, 0.0, 1.0);
      float win = mix(step(0.18, f.x) * step(0.3, f.y) * step(f.y, 0.86), 0.45, far) * step(0.02, 1.0 - abs(n.y));
      float sun = 0.55 + 0.5 * max(dot(n, uSunDirSky), 0.0);
      albedo = vColor * sun * mix(0.03, 1.0, day) * mix(1.0, 0.5, win) + win * sky * 0.18;
      albedo += win * mix(step(0.62, hash2(c + vK.w)), 0.38, far) * vec3(1.0, 0.75, 0.42) * 0.85 * uNight;
      albedo = mix(albedo, hz, 0.16 + 0.2 * smoothstep(300.0, 1600.0, distance(vWorld, uCamPos)));
    } else albedo = mix(vColor * mix(0.05, 0.9, day), hz, smoothstep(120.0, 900.0, distance(vWorld, uCamPos)));
    emissive = albedo; albedo = vec3(0.0);
  }
  bool hall = k == 2 || k == 11 || k != 4 && vP.y < 25.6 && length(vP.xz / vec2(97.0, 74.0)) > 1.0, turf = abs(vP.x) < 61.0 && abs(vP.z) < 37.5 && vP.y < 14.0;
  albedo *= mix(1.0, k == 16 ? 1.65 : turf ? 1.2 : hall ? 0.85 : k == 3 ? 0.06 : 0.13, uDusk);`;

// At night (uDusk) only the field is lit, and the halls and concourses by their own lamps. Not in an arena, where the lamps are always on.

// Seats are two leaning strips a row (aK: row, seats along it, height 0..1, part) with the gaps cut out while you can see them.
// Whole seats within 3 m of the camera are left out: it goes through them behind you, as you walk down an aisle. Part 2 is no seat:
// any plain thing that has to give way to the camera in the same manner.
const SEAT = /* glsl */ `
  float f = fract(vK.y), far = clamp(fwidth(vK.y) * 3.2 - 0.6, 0.0, 1.0), x = abs(f - 0.5), y = vK.z;
  bool back = vK.w < 0.5;
  vec3 al = normalize(cross(vec3(0.0, 1.0, 0.0), n) + 1e-5), at = vWorld;   // along the row; at: the middle of this seat
  if (vK.w < 1.5) { at -= al * (f - 0.5) * 0.52 * sign(dot(al, dFdx(vWorld)) * dFdx(vK.y) + dot(al, dFdy(vWorld)) * dFdy(vK.y)); at.y += back ? 0.45 - 0.86 * y : 0.03 - 0.3 * y; }
  if (distance(at, uCamPos) < 3.0) discard;
  float b = back ? (y - 0.46) / 0.54 : y;                       // 0..1 up the shell itself; below it the back strip is legs
  vec2 c = vec2(x - 0.34, max(b - 0.72, 0.28 - b) - 0.0) ;
  bool on = b > 0.0 && x < 0.455 && !(c.x > 0.0 && c.y > 0.0 && length(c / vec2(0.115, 0.28)) > 1.0), leg = back && b <= 0.0 && x > 0.46;
  if (vK.w < 1.5 && far < 0.6 && !on && !leg) discard;
  if (vK.w > 1.5) {} else if (leg) albedo = vec3(0.05); else {
    albedo *= 0.93 + 0.14 * hash2(vec2(floor(vK.y), floor(vP.y * 7.0)));
    albedo *= back ? 0.8 + 0.28 * b : 0.72 + 0.2 * b;
    albedo *= mix(1.0 - 0.25 * smoothstep(0.36, 0.455, x), 0.74, far);
    if (far >= 0.6 && back && b <= 0.0) albedo *= 0.3;
  }
  albedo *= 1.0 - 0.8 * uDusk;`;

// Nine boxes a person, sitting, arms in the lap or up. Twice as tall in its matrix: somebody standing, legs and arms turned down, at true height again.
const CROWD_V = /* glsl */ `
  vec2 id = floor(instanceMatrix[3].xz * 7.0);
  float h1 = texelFetch(uNoise, ivec2(mod(id, 256.0)), 0).r, h2 = texelFetch(uNoise, ivec2(mod(id * 3.0 + 17.0, 256.0)), 0).r;
  float beat = abs(fract(uTime * (0.22 + 0.2 * h1) + h2) - 0.5) * 2.0, up = step(0.93, h1) * smoothstep(0.3, 0.8, beat);
  if (distance((modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz + vec3(0.0, 0.8, 0.0), uCamPos) < 3.0) transformed *= 0.0;   // as the seats
  else if (aP == 3.0) transformed = vec3(position.x * 1.1, mix(position.y, 1.75 - position.y * 0.55, up), position.z * mix(1.0, 0.4, up));   // arms: in the lap, or up
  transformed.x += (beat - 0.5) * 0.05 * max(0.0, position.y - 0.4);
  if (aP == 1.0 || aP == 3.0) vColor = mix(mix(vec3(0.62, 0.36, 0.23), vec3(0.16, 0.075, 0.04), step(0.5, h2)), vec3(0.36, 0.19, 0.11), step(0.75, h1));
  if (aP == 2.0) vColor = mix(vec3(0.03, 0.04, 0.08), vec3(0.12, 0.11, 0.09), step(0.6, h2));
  if (aP == 4.0) vColor = mix(vec3(0.02, 0.013, 0.01), vColor, step(0.7, h2));
  float tall = instanceMatrix[1].y;
  if (tall > 1.5) {
    vec3 p = position;
    if (aP == 2.0) transformed = p.z < -0.46 || p.z > -0.4 && p.z < 0.0 ? vec3(p.x, p.y, p.z + 0.42) : vec3(p.x, 0.88 + p.z, 0.52 - p.y);
    else if (aP == 3.0) transformed = p.x * (h1 - 0.3) > 0.0 ? vec3(p.x, 1.2 + p.z, 0.76 - p.y) : p + vec3(0.0, 0.35, 0.0);
    else transformed.y += 0.36;
    transformed.y *= (tall - 1.0) / tall;
  } else vColor *= 1.0 - 0.72 * uDusk;`;

// The glass: panes; rails (a post every 1.6 m, a bar on top, fine wires); the glare round the floodlights; the window's foil in a white frame.
export function materials(ctx, uBoard, uAtlas, dusk = true) {
  const litMaterial = (o) => ctx.look.litMaterial({ ...o, vertexMain: o.vertexMain.replace('uDusk', dusk ? 'uNight' : '0.0'), fragmentMain: o.fragmentMain?.replace('uDusk', dusk ? 'uNight' : '0.0') }), pars = 'varying vec4 vK; varying vec3 vP;' + line;
  return {
    big: litMaterial({ vertexColors: true, vertexPars: PARS, vertexMain: MAIN, fragmentPars: pars + 'uniform sampler2D uBoard, uAtlas;', fragmentMain: BIG, uniforms: { uBoard, uAtlas } }),
    seat: litMaterial({ vertexColors: true, side: THREE.DoubleSide, vertexPars: PARS, vertexMain: MAIN, fragmentPars: pars, fragmentMain: SEAT }),
    crowd: litMaterial({ vertexPars: 'attribute float aP; uniform float uNight;', vertexMain: CROWD_V }),
    glass: litMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexPars: PARS, vertexMain: MAIN, fragmentPars: pars, fragmentMain: /* glsl */ `
      vec2 q = vK.yz, fw = fwidth(q);
      if (vK.x < 0.5) { alpha = 0.16 + 0.75 * max(ln(per(q.x, 2.4), 0.04, fw.x), ln(per(q.y, 3.3), 0.04, fw.y)); albedo *= 0.5; emissive = film() * 0.05; }
      else if (vK.x < 1.5) {
        float a = max(ln(per(q.x, 1.6), 0.03, fw.x), ln(abs(q.y - vK.w), 0.06, fw.y)), m = max(ln(per(q.y, 0.11), 0.004, fw.y), ln(per(q.x, 0.11), 0.004, fw.x));
        alpha = max(a, m * 0.8); albedo *= 1.0 - 0.6 * uDusk; if (alpha < 0.02) discard;
      } else if (vK.x > 2.5) {
        vec2 g = 1.0 - q * q; alpha = pow(max(g.x * g.y, 0.0), 2.5) * (0.22 + 0.4 * uNight); albedo = vec3(0.0); emissive = vec3(0.95, 0.98, 1.0);
      } else {
        float l = max(ln(per(q.x, 7.4), 0.16, fw.x), ln(per(q.y, 4.1), 0.11, fw.y));
        alpha = mix(0.4, 1.0, l); albedo *= 0.5; emissive = mix(film() * 0.75, film() * 0.35, l);
      }` }),
  };
}

// ---------------------------------------------------------------- the boards' canvas, 1024 x 512: the ring (216 high), a ribbon (32), the column
// (720 x 192, lying down). Only the clock changes, once a second, and is the same for everybody.
export function makeBoards() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 4;
  const font = (px, w = 800) => { g.font = `${w} ${px}px "Helvetica Neue", Arial, system-ui, sans-serif`; };
  const text = (s, x, y, px, col = '#fff', a = 'center', w) => { font(px, w); g.textAlign = a; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); };
  let last = '';
  return {
    tex,
    draw(now = Date.now(), m = null) {   // m: the football match that is on here, { t, half, a, b } (football.js)
      const s = Math.floor(now / 1000), left = 900 - s % 900, q = 1 + Math.floor(s / 900) % 4, t = m ? m.t : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      const part = !m ? `QUARTER ${q}` : m.half > 2 ? 'EXTRA TIME' : `HALF ${m.half}`, all = `${t} ${part} ${m?.a} ${m?.b}`;
      if (all === last) return;
      last = all;
      g.clearRect(0, 0, 1024, 512);
      text('ATLANTA', 270, 82, 112); g.fillStyle = '#C8102E'; g.fillRect(48, 146, 444, 8); text('WELCOME TO THE CITY IN THE FOREST', 270, 176, 22, '#E6E2DA', 'center', 600);
      g.fillStyle = 'rgba(4,6,12,.82)'; g.fillRect(580, 14, 404, 188); g.fillStyle = '#C8102E'; g.fillRect(580, 14, 404, 6);
      text(t, 782, 92, 118); text('HOME', 640, 170, 26, '#C9C4BB', 'center', 700); text(String(m ? m.a : 0), 708, 168, 46); text(m ? `H${m.half}` : `Q${q}`, 782, 170, 34, '#F2B632'); text(String(m ? m.b : 0), 856, 168, 46); text('GUEST', 926, 170, 26, '#C9C4BB', 'center', 700);
      for (const [x, w] of [[130, 'ATLANTA'], [390, t], [640, 'MAKE SOME NOISE'], [890, part]]) text(w, x, 241, 25, x === 390 ? '#F2B632' : '#fff');
      text('ATLANTA', 306, 398, 125); text(t, 656, 396, 40); g.fillStyle = '#fff'; g.fillRect(606, 424, 100, 4);
      tex.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------- signs: packed from the top as they are asked for; the bottom row keeps the field's digits
export function makeAtlas(W = 2048, H = 1024) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c), have = new Map();
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  g.fillStyle = '#000'; g.fillRect(0, H - 64, W, 64); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 66px Rockwell, Georgia, serif';
  for (let d = 0; d < 6; d++) g.fillText(String(d), d * 64 + 32, H - 29, 54);
  g.textBaseline = 'alphabetic'; g.font = '800 84px "Helvetica Neue", Arial, system-ui, sans-serif'; g.fillText('ATLANTA', 640, H - 2, 380); g.textBaseline = 'middle';   // the end zones
  const shelf = {}; let next = 0;                             // one shelf a letter size
  // -> [u0, v0, u1, v1]
  function sign(text, w, h, bg = '#1B1D20', fg = '#fff', px = 64, size = 0.7) {
    const key = text + bg + fg + px, ph = px, pw = Math.min(W, Math.round(px * w / h));
    if (have.has(key)) return have.get(key);
    let l = shelf[px];
    if (!l || l.x + pw > W) { l = shelf[px] = { x: 0, y: next }; next += ph; }
    const { x, y } = l;
    if (y + ph > H - 64) { console.warn(`stadium: no room for the sign "${text}"`); return [0, 0, 0, 0]; }
    g.fillStyle = bg; g.fillRect(x, y, pw, ph); g.fillStyle = fg;
    let fs = ph * size; const f = () => { g.font = `700 ${fs}px "Helvetica Neue", Arial, system-ui, sans-serif`; };
    for (f(); fs > 10 && g.measureText(text).width > pw * 0.9; f()) fs -= 2;
    g.fillText(text, x + pw / 2, y + ph * 0.54);
    const r = [(x + 0.5) / W, 1 - (y + ph - 0.5) / H, (x + pw - 0.5) / W, 1 - (y + 0.5) / H];
    l.x += pw; have.set(key, r); tex.needsUpdate = true;
    return r;
  }
  return { tex, sign };
}
