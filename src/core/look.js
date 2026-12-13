// The look: shared uniforms, GLSL chunks, material helpers, time of day and the sun.
// Every world material is made with litMaterial() / unlitMaterial() so lighting, shadow, fog and the tone curve
// are identical everywhere. Nobody adds their own lights.
import * as THREE from 'three';

// ---------------------------------------------------------------- colours
// THREE.Color converts sRGB hex to the linear working space, so palettes can be written as hex.
export const lin = (hex) => new THREE.Color(hex);
export const linV = (hex) => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); };

// Georgia Tech brand colours for the game layer (UI, effects, team colours). sRGB hex.
export const GT = {
  navy: '#003057', gold: '#B3A369', buzz: '#EAAA00', medGold: '#A4925A', darkGold: '#857437',
  white: '#FFFFFF', grayMatter: '#54585A', piMile: '#D6DBD4', diploma: '#F9F6E5',
};

// ---------------------------------------------------------------- noise
// 256x256 value lattice. Read with texelFetch (hash) or texture() with linear filtering (smooth value noise).
// Never use sin()-based hashes in fragment shaders.
function makeNoise() {
  const N = 256, d = new Uint8Array(N * N);
  let s = 2463534242;
  for (let i = 0; i < d.length; i++) { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; d[i] = s & 255; }
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}
const noiseTex = makeNoise();
// A depth texture the GPU compares and filters itself (sampler2DShadow): one read is already a soft 2x2 sample.
export function shadowTexture(size, reversed, short) {   // short: 16 bits, steps of 5 cm along the light
  const t = new THREE.DepthTexture(size, size, short ? THREE.UnsignedShortType : THREE.UnsignedIntType);
  t.compareFunction = reversed ? THREE.GreaterEqualCompare : THREE.LessEqualCompare;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  return t;
}
const blankShadow = shadowTexture(1);
blankShadow.needsUpdate = true;   // never read: uShadowParams.z is 0 until shadow.js has a map
const noLamps = new THREE.DataTexture(new Uint8Array(4), 1, 1);
noLamps.needsUpdate = true;

// ---------------------------------------------------------------- shared uniforms
// One object, referenced by every material. Spread it into a material's uniforms: the {value} objects are shared.
export const U = {
  uTime: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) },      // light direction (sun by day, moon at night)
  uSunDirSky: { value: new THREE.Vector3(0, 1, 0) },   // the real sun, even below the horizon (sky glow)
  uSunTint: { value: new THREE.Vector3(1, 1, 1) },
  uShadeMul: { value: new THREE.Vector3(0.45, 0.5, 0.62) },
  uBounce: { value: new THREE.Vector3(0.1, 0.07, 0.04) },
  uSkyTop: { value: new THREE.Vector3() },
  uSkyMid: { value: new THREE.Vector3() },
  uHorizon: { value: new THREE.Vector3() },
  uHorizonSun: { value: new THREE.Vector3() },
  uSunColor: { value: new THREE.Vector3() },
  uFog: { value: new THREE.Vector4(0.00022, 0.00008, 1 / 35, 0.88) },
  uFogDesat: { value: 0.18 },
  uCamPos: { value: new THREE.Vector3() },
  uNight: { value: 0 },          // 0 day .. 1 night: windows, lamps, stars
  uExposure: { value: 1 },
  uWind: { value: new THREE.Vector2(0.7, 0.35) },  // xz direction * strength, for foliage and grass
  uNoise: { value: noiseTex },
  uShadowMap: { value: blankShadow },
  uShadowMat: { value: new THREE.Matrix4() },
  uShadowParams: { value: new THREE.Vector4(1 / 2048, 0.0006, 0, 0.06) }, // x texel (uv), y depth bias, z reads (0 off, 1, 4), w edge fade
  // Street lamps, up to four per 10 m cell of the terrain (trees.js paints it once), strongest first: texels (4i + 0..3, j)
  // = lamp x and z from the cell centre (0.25 m steps from -32), foot height (0.5 m steps from -40), kind (0 none, 0.5
  // walk lantern, 1 street light).
  uLampMap: { value: noLamps },
  uGrain: { value: 0 },          // 1: no antialiasing (phones on Low), so alphaToCoverage thins a surface by whole pixels
  uLampOrg: { value: new THREE.Vector2() },   // world x, z of cell (0, 0)
};

// ---------------------------------------------------------------- GLSL
export const GLSL_COMMON = /* glsl */ `
uniform float uTime;
uniform vec2 uWind;
uniform vec3 uCamPos;
uniform sampler2D uNoise;
float hash2(vec2 cell) { return texelFetch(uNoise, ivec2(mod(cell, 256.0)), 0).r; }
float hash2b(vec2 cell) { return texelFetch(uNoise, ivec2(mod(cell * 7.0 + 31.0, 256.0)), 0).r; }
float vnoise(vec2 p) { return textureLod(uNoise, (p + 0.5) / 256.0, 0.0).r; }   // smooth, period 256
float fbm3(vec2 p) { return 0.5 * vnoise(p) + 0.3 * vnoise(p * 2.07 + 17.3) + 0.2 * vnoise(p * 4.13 + 41.7); }
`;

export const GLSL_LOOK = /* glsl */ `
${GLSL_COMMON}
uniform vec3 uSunDir;
uniform vec3 uSunDirSky;
uniform vec3 uSunTint;
uniform vec3 uShadeMul;
uniform vec3 uBounce;
uniform vec3 uSkyTop;
uniform vec3 uSkyMid;
uniform vec3 uHorizon;
uniform vec3 uHorizonSun;
uniform vec3 uSunColor;
uniform vec4 uFog;
uniform float uFogDesat;
uniform float uNight;
uniform float uExposure;
uniform highp sampler2DShadow uShadowMap;
uniform sampler2D uLampMap;
uniform vec2 uLampOrg;
uniform mat4 uShadowMat;
uniform vec4 uShadowParams;

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

// Two-tone light. shadow: 0 in cast shadow, 1 lit. Shade keeps the surface hue.
vec3 twoTone(vec3 albedo, vec3 n, float shadow) {
  float ndl = dot(n, uSunDir);
  float lit = smoothstep(-0.05, 0.12, ndl) * shadow;
  float wall = 1.0 - abs(n.y);
  vec3 sun = albedo * uSunTint;
  vec3 form = albedo * mix(uShadeMul, vec3(0.80, 0.80, 0.86) * max(uShadeMul.b, 0.05) / 0.62, 0.6) + albedo * uBounce * wall;
  vec3 castSh = albedo * uShadeMul + albedo * uBounce * wall * 0.5;
  vec3 shade = ndl < 0.0 ? form : castSh;
  shade *= 0.94 + 0.10 * max(n.y, 0.0) + 0.26 * min(n.y, 0.0);   // hemisphere: tops a little lighter, undersides darker
  float cap = 0.6 * luma(sun) / max(luma(shade), 1e-4);
  shade *= min(1.0, max(cap, 0.0));
  sun *= mix(1.0, mix(0.82, 1.0, clamp(ndl, 0.0, 1.0)), wall);
  return mix(shade, sun, lit);
}

// Warm light from the street lamps near wp. It fades to nothing at 13 m (walk lanterns, globe at 4.2 m) or 18 m (street
// lights, 8.6 m) from the globe and falls on the side that faces it. No shadows: it does pass through walls.
vec3 lampLight(vec3 albedo, vec3 wp, vec3 n) {
  if (uNight < 0.03) return vec3(0.0);
  vec2 c = floor((wp.xz - uLampOrg) / 10.0);
  float e = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 t = texelFetch(uLampMap, ivec2(int(c.x) * 4 + i, int(c.y)), 0);
    if (t.a < 0.1) break;
    vec2 k = t.a > 0.75 ? vec2(8.6, 18.0) : vec2(4.2, 13.0);
    vec3 v = vec3(uLampOrg + (c + 0.5) * 10.0 + t.rg * 63.75 - 32.0, t.b * 127.5 - 40.0 + k.x).xzy - wp;
    float d = max(length(v), 0.1), f = max(1.0 - d / k.y, 0.0), h = 0.6 + 0.4 * dot(n, v) / d;
    e += f * f * h * h;
  }
  return albedo * vec3(1.0, 0.70, 0.40) * 2.2 * e * uNight;
}

vec3 horizonColor(vec3 dir) {
  vec2 a = dir.xz, b = uSunDirSky.xz;
  float toSun = pow(max(dot(normalize(a + 1e-5), normalize(b + 1e-5)), 0.0), 4.0);
  return mix(uHorizon, uHorizonSun, toSun);
}

float fogAmount(vec3 worldPos) {
  vec3 v = worldPos - uCamPos;
  float d = max(length(v), 1e-3);
  float fd = 1.0 - exp(-uFog.x * d / (1.0 + max(uCamPos.y - 1000.0, 0.0) / 1500.0));   // thinner air seen from a rocket
  float k = uFog.z, dy = v.y;
  float hInt = abs(dy) > 0.01
    ? (exp(-k * uCamPos.y) - exp(-k * worldPos.y)) / (k * dy) * d
    : exp(-k * uCamPos.y) * d;
  float fh = 1.0 - exp(-uFog.y * max(hInt, 0.0));
  return min(1.0 - (1.0 - fd) * (1.0 - fh), uFog.w);
}
vec3 applyFog(vec3 col, vec3 worldPos) {
  float f = fogAmount(worldPos);
  vec3 grey = vec3(dot(col, vec3(0.299, 0.587, 0.114)));
  col = mix(col, grey, uFogDesat * f);
  return mix(col, horizonColor(normalize(worldPos - uCamPos)), f);
}

// Soft-shoulder tone curve, then linear -> sRGB. Every material ends here.
vec3 finalize(vec3 c) {
  c = max(c * uExposure, 0.0);
  const float k = 0.72;
  vec3 over = max(c - k, 0.0);
  c = min(c, vec3(k)) + (1.0 - k) * (1.0 - exp(-over / (1.0 - k)));
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}

// Sun shadow from the shared shadow map (see shadow.js). 1 = lit.
float sunShadow(vec3 wp, vec3 n) {
  if (uShadowParams.z < 0.5) return 1.0;
  float ndl = dot(n, uSunDir);
  vec3 p = wp + n * (0.06 + 0.22 * (1.0 - abs(ndl)));
  vec3 c = (uShadowMat * vec4(p, 1.0)).xyz;
  if (c.x <= 0.0 || c.x >= 1.0 || c.y <= 0.0 || c.y >= 1.0 || c.z <= 0.0 || c.z >= 1.0) return 1.0;
  float d = c.z - uShadowParams.y;
  float t = uShadowParams.x;
  float s;
  if (uShadowParams.z < 2.0) s = textureLod(uShadowMap, vec3(c.xy, d), 0.0);
  else s = 0.25 * (textureLod(uShadowMap, vec3(c.xy + t * vec2(-0.2, -0.5), d), 0.0) + textureLod(uShadowMap, vec3(c.xy + t * vec2(0.5, -0.2), d), 0.0)
    + textureLod(uShadowMap, vec3(c.xy + t * vec2(0.2, 0.5), d), 0.0) + textureLod(uShadowMap, vec3(c.xy + t * vec2(-0.5, 0.2), d), 0.0));
  vec2 e = min(c.xy, 1.0 - c.xy);
  return mix(1.0, s, smoothstep(0.0, uShadowParams.w, min(e.x, e.y)));
}
`;

// ---------------------------------------------------------------- material helpers
//
// litMaterial({
//   vertexPars, vertexMain, vertexWorld,   // GLSL: declarations; edits to `transformed`/`objectNormal`/`vColor`
//                                          // before the model matrix; edits to `wp` (world vec4) after it
//   fragmentPars, fragmentMain,            // GLSL: set `albedo` (linear), `emissive`, `alpha`, `n`, `shadeK`
//   uniforms, defines, vertexColors, side, transparent, depthWrite, polygonOffset   // [factor, units]: a unit of -1
//                                          // brings the face closer by 0.01% of its distance (1 cm at 100 m)
// })
// Available in fragmentMain: vWorld (world position), n (world normal, flipped for back faces when DoubleSide),
// vColor (vertex / instance colour, linear) when USE_COLOR, and everything in GLSL_LOOK.
export function vertexShader(o) {
  return /* glsl */ `
${GLSL_COMMON}
varying vec3 vWorld;
varying vec3 vNormalW;
#if defined(USE_COLOR) || defined(USE_INSTANCING_COLOR)
varying vec3 vColor;
#endif
${o.vertexPars || ''}
void main() {
  vec3 transformed = position;
  vec3 objectNormal = normal;
#if defined(USE_COLOR) || defined(USE_INSTANCING_COLOR)
  vColor = vec3(1.0);
#endif
#ifdef USE_COLOR
  vColor = color.rgb;
#endif
#ifdef USE_INSTANCING_COLOR
  vColor *= instanceColor;
#endif
  ${o.vertexMain || ''}
  vec4 wp = vec4(transformed, 1.0);
  vec3 wn = objectNormal;
#ifdef USE_INSTANCING
  wp = instanceMatrix * wp;
  wn = mat3(instanceMatrix) * wn;
#endif
  wp = modelMatrix * wp;
  wn = mat3(modelMatrix) * wn;
  ${o.vertexWorld || ''}
  vWorld = wp.xyz;
  vNormalW = wn;
  gl_Position = projectionMatrix * viewMatrix * wp;
  ${o.polygonOffset ? `gl_Position.z += projectionMatrix[3][2] * ${(-o.polygonOffset[1] * 1e-4).toFixed(5)};` : ''}
}`;
}

export function fragmentShader(o, lit) {
  return /* glsl */ `
${GLSL_LOOK}
#ifdef ALPHA_TO_COVERAGE
uniform float uGrain;
#endif
varying vec3 vWorld;
varying vec3 vNormalW;
#ifdef USE_COLOR
varying vec3 vColor;
#endif
${o.fragmentPars || ''}
void main() {
  vec3 n = normalize(vNormalW);
#ifdef DOUBLE_SIDED
  n = gl_FrontFacing ? n : -n;
#endif
  vec3 albedo = vec3(0.6);
#ifdef USE_COLOR
  albedo = vColor;
#endif
  vec3 emissive = vec3(0.0);
  float alpha = 1.0;
  float shadeK = 1.0;
  ${o.fragmentMain || ''}
  ${lit
    ? 'vec3 col = (twoTone(albedo, n, sunShadow(vWorld, n)) + lampLight(albedo, vWorld, n)) * shadeK;'
    : 'vec3 col = albedo * shadeK;'}
  ${o.fog === false ? 'col += emissive;' : 'col = applyFog(col, vWorld) + emissive;'}
#ifdef ALPHA_TO_COVERAGE
  if (uGrain > 0.5 && alpha <= fract(52.983 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))))) discard;
#endif
  gl_FragColor = vec4(finalize(col), alpha);
}`;
}

export const SOURCE = new WeakMap();   // material -> { o, lit }: share.js puts several landmark shaders in one program
function make(o, lit) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, ...(o.uniforms || {}) },
    vertexShader: vertexShader(o),
    fragmentShader: fragmentShader(o, lit),
    defines: { ...(o.defines || {}) },
    vertexColors: !!o.vertexColors,
    side: o.side ?? THREE.FrontSide,
    transparent: !!o.transparent,
    depthWrite: o.depthWrite ?? true,
    depthTest: o.depthTest ?? true,
  });
  if (o.polygonOffset) { m.polygonOffset = true; m.polygonOffsetFactor = o.polygonOffset[0]; }   // (its units: in vertexShader)
  if (o.blending !== undefined) m.blending = o.blending;
  SOURCE.set(m, { o, lit });
  return m;
}

export const litMaterial = (o = {}) => make(o, true);
export const unlitMaterial = (o = {}) => make(o, false);

// Shadow-pass material for casters with custom vertex code or alpha cut-outs. Same vertex options as litMaterial;
// `depthMain` may `discard` (e.g. leaf cards). Plain casters need nothing: the default depth material is used.
export function depthMaterial(o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, ...(o.uniforms || {}) },
    vertexShader: vertexShader(o),
    fragmentShader: `${GLSL_COMMON}
varying vec3 vWorld;
varying vec3 vNormalW;
#ifdef USE_COLOR
varying vec3 vColor;
#endif
${o.fragmentPars || ''}
void main() { ${o.depthMain || ''} gl_FragColor = vec4(1.0); }`,
    defines: { ...(o.defines || {}) },
    vertexColors: !!o.vertexColors,
    side: o.side ?? THREE.FrontSide,
  });
}

// ---------------------------------------------------------------- sun
// Real solar position (NOAA approximations) for Atlanta on a fixed date, Eastern Daylight Time.
// +x east, +z south. Returns elevation/azimuth in radians and a unit vector toward the sun.
export const DAY_OF_YEAR = 283; // 10 October
export function sunPosition(hour, day = DAY_OF_YEAR, lat = 33.77466, lon = -84.39733, tz = -4, out = new THREE.Vector3()) {
  const g = ((2 * Math.PI) / 365) * (day - 1 + (hour - 12) / 24);
  const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const tst = hour * 60 + eqt + 4 * lon - 60 * tz;
  const H = ((tst / 4 - 180) * Math.PI) / 180;
  const phi = (lat * Math.PI) / 180;
  const el = Math.asin(Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(H));
  const az = Math.atan2(-Math.sin(H) * Math.cos(decl), Math.cos(phi) * Math.sin(decl) - Math.sin(phi) * Math.cos(decl) * Math.cos(H));
  out.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  return { el, az, dir: out };
}

// ---------------------------------------------------------------- time of day
// Keyed by sun elevation (degrees) so the sky always agrees with the sun. Colours sRGB hex; multipliers linear.
const K = [
  { e: -18, top: '#030916', mid: '#081430', hor: '#10203f', horSun: '#142449', sun: '#26365c', tint: [0.085, 0.11, 0.2], shade: [0.05, 0.07, 0.14], bounce: [0.008, 0.008, 0.012], fog: [0.0003, 0.00006, 1 / 35, 0.92], night: 1, exp: 1.3 },
  { e: -8, top: '#0a1734', mid: '#172a54', hor: '#283a63', horSun: '#4a3b5e', sun: '#3a2a3a', tint: [0.1, 0.12, 0.22], shade: [0.07, 0.09, 0.17], bounce: [0.01, 0.01, 0.014], fog: [0.0003, 0.00006, 1 / 35, 0.92], night: 1, exp: 1.25 },
  { e: -3, top: '#1a3160', mid: '#43588a', hor: '#7a7593', horSun: '#d0744c', sun: '#ff7a3d', tint: [0.3, 0.24, 0.26], shade: [0.18, 0.19, 0.3], bounce: [0.03, 0.02, 0.02], fog: [0.00028, 0.00008, 1 / 38, 0.92], night: 0.8, exp: 1.15 },
  { e: 0, top: '#33558f', mid: '#7f8bb0', hor: '#cfa79a', horSun: '#f29a58', sun: '#ff9446', tint: [0.95, 0.55, 0.3], shade: [0.34, 0.34, 0.48], bounce: [0.1, 0.05, 0.02], fog: [0.00028, 0.0001, 1 / 40, 0.92], night: 0.35, exp: 1.05 },
  { e: 5, top: '#4776b6', mid: '#8fb0d6', hor: '#dcd0c0', horSun: '#f7c27c', sun: '#ffbf72', tint: [1.18, 0.82, 0.52], shade: [0.4, 0.43, 0.58], bounce: [0.12, 0.07, 0.03], fog: [0.00026, 0.0001, 1 / 40, 0.9], night: 0, exp: 1 },
  { e: 12, top: '#4f86c8', mid: '#8dbae2', hor: '#d7dde0', horSun: '#f0dcb0', sun: '#ffe0ad', tint: [1.2, 1.0, 0.8], shade: [0.42, 0.48, 0.62], bounce: [0.11, 0.075, 0.04], fog: [0.00016, 0.00009, 1 / 36, 0.88], night: 0, exp: 1 },
  { e: 25, top: '#4a8ad6', mid: '#8cc0ea', hor: '#cfe0ea', horSun: '#e9e8dd', sun: '#fff2dc', tint: [1.18, 1.12, 1.02], shade: [0.44, 0.5, 0.64], bounce: [0.1, 0.07, 0.04], fog: [0.00014, 0.00008, 1 / 35, 0.88], night: 0, exp: 1 },
  { e: 50, top: '#3e82d4', mid: '#86bceb', hor: '#cde1ec', horSun: '#e3ebee', sun: '#fff6e8', tint: [1.15, 1.12, 1.06], shade: [0.46, 0.52, 0.64], bounce: [0.1, 0.07, 0.04], fog: [0.00014, 0.00008, 1 / 35, 0.88], night: 0, exp: 1 },
].map((k) => ({
  ...k, top: linV(k.top), mid: linV(k.mid), hor: linV(k.hor), horSun: linV(k.horSun), sun: linV(k.sun),
  tint: new THREE.Vector3(...k.tint), shade: new THREE.Vector3(...k.shade), bounce: new THREE.Vector3(...k.bounce),
  fog: new THREE.Vector4(...k.fog),
}));

const MOON = new THREE.Vector3(0.35, 0.72, 0.6).normalize();   // high in the south-east at night
const _sun = new THREE.Vector3();

export function updateLook(hour, camera, time) {
  const { el, dir } = sunPosition(hour, DAY_OF_YEAR, undefined, undefined, undefined, _sun);
  const e = (el * 180) / Math.PI;
  let i = 0;
  while (i < K.length - 2 && e > K[i + 1].e) i++;
  const a = K[i], b = K[i + 1];
  const t = THREE.MathUtils.clamp((e - a.e) / (b.e - a.e), 0, 1);
  U.uSkyTop.value.lerpVectors(a.top, b.top, t);
  U.uSkyMid.value.lerpVectors(a.mid, b.mid, t);
  U.uHorizon.value.lerpVectors(a.hor, b.hor, t);
  U.uHorizonSun.value.lerpVectors(a.horSun, b.horSun, t);
  U.uSunColor.value.lerpVectors(a.sun, b.sun, t);
  U.uSunTint.value.lerpVectors(a.tint, b.tint, t);
  U.uShadeMul.value.lerpVectors(a.shade, b.shade, t);
  U.uBounce.value.lerpVectors(a.bounce, b.bounce, t);
  U.uFog.value.lerpVectors(a.fog, b.fog, t);
  U.uNight.value = a.night + (b.night - a.night) * t;
  U.uExposure.value = a.exp + (b.exp - a.exp) * t;
  U.uSunDirSky.value.copy(dir);
  // Light comes from the sun by day and the moon by night, crossfading while the sun is near the horizon.
  const k = THREE.MathUtils.smoothstep(e, -4, 2);
  U.uSunDir.value.copy(MOON).lerp(dir, k).normalize();
  if (U.uSunDir.value.y < 0.05) { U.uSunDir.value.y = 0.05; U.uSunDir.value.normalize(); }
  U.uCamPos.value.copy(camera.position);
  U.uTime.value = time;
  return { elevation: e, night: U.uNight.value };
}
