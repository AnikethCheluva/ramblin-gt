// The Student Competition Center team vehicles (research/scc_vehicles.md): seven student-built cars parked in a row in
// front of the SCC on 14th Street. Walk up and press Q to collect one into your garage; collected cars appear in the
// UI hotbar (ui.js renders it from ctx.teamVehicles on 'teamVehicles:collect'), can be summoned anywhere from it and are driven as avatar modes 'veh:<key>'.
//
// Draw calls: ONE mesh for all seven (plus its shadow pass). Every vertex carries its vehicle index; the vertex shader
// places it with that vehicle's matrix from a uniform array and spins / steers its wheels and rocks its body. Team names
// and numbers are plain block letters on one small canvas atlas; liveries are colour blocks, bands and shader patterns
// (carbon check, solar cells, honeycomb). No GT marks, no sponsor decals.
//
//   ctx.teamVehicles = { list (defs), got (Set of keys), fleet, fleetGot (the same for the GT Police cars), pick(key), collect(key), state(key), getOut(),
//     home(x, z, r): parked cars within r go back to their bays; noExit: true takes 'Get out' off Q (a game owns the key);
//     gold: true letters all seven in gold (the autocross reward) }
//   save key 'teamVehicles': { got: [keys], fleet: [keys] }
//
// `fleet` cars are no team's: the two GT Police patrol cars (npc: nobody drives it) at their lot. They use the same code
// and shader, but a mesh of their own (gtpd_cars.js, loaded when the first one comes near), and they do not count as SCC vehicles.
import * as THREE from 'three';
import { drag, pull } from '../core/motion.js';
import { leave } from '../core/reap.js';

const NV = 7, G = 14;   // NV: cars in one mesh (the police mesh pads its numbers to as many, so the shader is the same)
// Fallback bays [x, z, yaw] when the sccBays anchor (matched by key) is missing: "Team Row" in the SCC's west front lot (research/scc.md),
// noses south toward 14th Street, in the order of the October 2024 car-show lineup.
const BAYS = [[-879, -1300], [-872, -1300], [-867, -1300], [-862, -1300], [-856, -1300], [-849, -1300], [-844, -1300]].map(([x, z]) => [x, z, Math.PI]);
const PAINT = 0, GLASS = 1, HEAD = 2, TAIL = 3, MATTE = 4, CARBON = 5, SOLAR = 6, HEX = 7, DECAL = 8, BAND = 9, CHROME = 10;   // 11: blue lights (gtpd_cars.js)
const SCC = { x: -860, z: -1292 };
const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Handling (m/s, m/s², W/kg; vc, vo, acc, pw, cd: src/core/motion.js; eb: engine braking off the throttle). From the teams
// (research/scc_vehicles.md): HT09 80 kW, 188 kg, 1.15 g off the line, 1.8 g in a bend, 77 mph; SR-4 65 mph; Conquest 2,774 lb
// with the 340 hp S4 drivetrain. Road tests: LYRIQ AWD 0-60 mph in 4.6 s, quarter mile in 13 s, 118 mph. Class figures:
// GTM about 80 hp and 70 mph, Baja 15 hp and 37 mph, kart 30 mph. Weights with the driver; the rest is estimated. kLat: sideways grip (low = slides), hand: kLat on the drift
// button, susp: body spring stiffness, slope: how much hills slow it, regen: one-pedal decel, snd: engine voice.
const DEFS = [
  { key: 'wreckracing', team: 'Wreck Racing', name: 'Conquest TS4', num: '42', short: 'Conquest', sub: '1987 Chrysler Conquest · Audi 4.2 V8 · AWD',
    wb: 2.44, hx: 0.74, rw: 0.31, len: [2.27, 2.08], hw: 0.88, top: 1.3, cam: [7.2, 2.0],
    h: { vc: 20, vo: 67, acc: 8, pw: 120, cd: 0.00035, eb: 1.1, brake: 10, grip: 10.5, kLat: 9, hand: 1.0, handYaw: 1.55, lock: 0.6, susp: 100, slope: 0.7 },
    snd: { wave: 'sawtooth', f0: 34, f1: 105, gears: 6, lp: 520, gain: 0.07, peak: 90 },
    band: [0.66, 0.70, 0, 0], lo: '#14284B', mid: '#B3A369', edge: '#FFFFFF' },
  { key: 'solar', team: 'GT Solar Racing', name: 'SR-4 Aurora', num: '49', short: 'Aurora', sub: 'Solar multi-occupant car · 4 seats',
    wb: 3.0, hx: 0.68, rw: 0.28, len: [2.5, 2.5], hw: 0.92, top: 1.22, cam: [8.0, 2.1],
    h: { vc: 13, vo: 29, acc: 1.7, pw: 20, cd: 0.00023, eb: 0.15, brake: 6, grip: 7, kLat: 16, hand: 6, handYaw: 1.1, lock: 0.5, susp: 90, slope: 0.7, sun: 1.05 },
    snd: { wave: 'sine', f0: 260, f1: 720, gears: 1, lp: 2000, gain: 0.012 } },
  { key: 'hytech', team: 'HyTech Racing', name: 'HT09', num: '204', short: 'HT09', sub: 'Formula SAE Electric · 4 in-wheel motors',
    wb: 1.535, hx: 0.6, rw: 0.235, len: [1.55, 1.42], hw: 0.74, top: 1.25, cam: [5.4, 1.45],
    h: { vc: 22, vo: 34.4, acc: 11.3, pw: 285, cd: 0.0033, eb: 1.5, brake: 16, grip: 17.7, kLat: 22, hand: 7, handYaw: 1.15, lock: 0.7, susp: 160, slope: 0.6 },
    snd: { wave: 'triangle', f0: 140, f1: 1500, gears: 1, lp: 3200, gain: 0.03 },
    band: [0.30, 0.38, 0.014, 0.10], lo: '#0E0E10', mid: '#C9A85C', edge: '#F2F2EE' },
  { key: 'gtm', team: 'GT Motorsports', name: '2025 FSAE car', num: '38', short: 'GTM 38', sub: 'Formula SAE · 600 cc four-cylinder',
    wb: 1.535, hx: 0.6, rw: 0.235, len: [1.55, 1.42], hw: 0.74, top: 1.25, cam: [5.4, 1.45],
    h: { vc: 22, vo: 31.5, acc: 9, pw: 175, cd: 0.0031, eb: 2, brake: 15, grip: 15, kLat: 10, hand: 2.2, handYaw: 1.35, lock: 0.7, susp: 160, slope: 0.6 },
    snd: { wave: 'sawtooth', f0: 110, f1: 460, gears: 6, lp: 2600, gain: 0.05 } },
  { key: 'baja', team: 'GT Off-Road', name: 'Baja car', num: '149', short: 'Baja 149', sub: 'Baja SAE · 15 hp single · CVT',
    wb: 1.5, hx: 0.68, rw: 0.30, len: [1.1, 1.0], hw: 0.82, top: 1.5, cam: [5.6, 1.9],
    h: { vc: 13, vo: 16.5, acc: 5, pw: 32, cd: 0.0027, eb: 1.2, brake: 7, grip: 7, kLat: 9, hand: 2.5, handYaw: 1.3, lock: 0.66, susp: 38, slope: 0.25, g: 10, off: true },
    snd: { wave: 'square', f0: 38, f1: 120, gears: 1, lp: 900, gain: 0.04 },
    band: [0.62, 0.62, 0, 0], lo: '#5E4630', mid: '#5E4630', edge: '#000000' },
  { key: 'ecocar', team: 'EcoCAR', name: 'Cadillac LYRIQ', num: '', short: 'LYRIQ', sub: 'EV Challenge · AWD · one-pedal driving',
    wb: 3.09, hx: 0.85, rw: 0.38, len: [2.5, 2.5], hw: 1.0, top: 1.62, cam: [8.2, 2.3],
    h: { vc: 16, vo: 52.7, acc: 6.5, pw: 110, cd: 0.00019, eb: 0.1, brake: 9, grip: 8.2, kLat: 15, hand: 5, handYaw: 1.15, lock: 0.55, susp: 85, slope: 0.6, regen: 3 },
    snd: { wave: 'sine', f0: 110, f1: 620, gears: 1, lp: 1600, gain: 0.014 },
    band: [0.56, 0.72, 0, 0], lo: '#8E9396', mid: '#3BB3AC', edge: '#000000' },
  { key: 'kart', team: 'RoboJackets', name: 'RoboRacing kart', num: '', short: 'Kart', sub: 'Autonomous electric go-kart',
    wb: 1.05, hx: 0.5, rw: 0.14, len: [0.95, 0.85], hw: 0.62, top: 1.0, cam: [4.2, 1.3],
    h: { vc: 11, vo: 13.4, acc: 4, pw: 40, cd: 0.0018, eb: 0.8, brake: 8, grip: 12, kLat: 14, hand: 3, handYaw: 1.3, lock: 0.8, susp: 200, slope: 0.7, auto: true },
    snd: { wave: 'triangle', f0: 180, f1: 900, gears: 1, lp: 2400, gain: 0.018 } },
  // 0-60 mph in 3.8 s, 124 mph, 480 hp, 2,240 kg.
  { key: 'gtpd', fleet: true, team: 'GT Police', name: 'Mustang Mach-E GT', num: '85', short: 'Mach-E', sub: 'Electric patrol car · 480 hp · AWD',
    wb: 2.984, hx: 0.806, rw: 0.364, len: [2.4, 2.39], hw: 0.94, top: 1.62, cam: [7.8, 2.2],
    h: { vc: 18, vo: 55.4, acc: 8.2, pw: 135, cd: 0.0002, eb: 0.1, brake: 10, grip: 9, kLat: 14, hand: 3.5, handYaw: 1.25, lock: 0.56, susp: 95, slope: 0.6, regen: 2.5 },
    snd: { wave: 'sine', f0: 120, f1: 700, gears: 1, lp: 1700, gain: 0.014 } },
  { key: 'gtpd_suv', fleet: true, npc: true, num: '71', wb: 3.025, hx: 0.85, rw: 0.382, len: [2.72, 2.55], hw: 1.0, top: 1.85, h: {} },
];
const SCC_CARS = DEFS.filter((d) => !d.fleet), FLEET = DEFS.filter((d) => d.fleet);

// ---------------------------------------------------------------- shaders
const VPARS = /* glsl */ `
attribute vec4 aV;            // vehicle, part (0 body, 1-4 wheels FL FR RL RR), finish
attribute vec2 aT;            // decal atlas uv
uniform mat4 uM[${NV}];       // vehicle placement
uniform vec4 uA[${NV}];       // wheel spin, steer, body pitch, body roll
uniform vec4 uG[${NV}];       // hub x, front hub z, rear hub z, wheel radius
uniform vec4 uS[${NV}];       // body bob, wheel drop
varying vec4 vV;
varying vec3 vLocal;
varying vec3 vNL;
varying vec2 vT;
`;
const VMAIN = /* glsl */ `
int id = int(aV.x + 0.5);
vV = aV; vLocal = transformed; vNL = objectNormal; vT = aT;
vec4 A = uA[id], Gm = uG[id];
if (aV.y > 0.5) {
  int wi = int(aV.y + 0.5) - 1;
  vec3 hub = vec3((wi == 0 || wi == 2) ? -Gm.x : Gm.x, Gm.w, wi < 2 ? Gm.y : Gm.z);
  vec3 p = transformed - hub, q = objectNormal;
  float ca = cos(A.x), sa = sin(A.x);
  p = vec3(p.x, ca * p.y - sa * p.z, sa * p.y + ca * p.z);
  q = vec3(q.x, ca * q.y - sa * q.z, sa * q.y + ca * q.z);
  if (wi < 2) {
    float cs = cos(A.y), ss = sin(A.y);
    p = vec3(cs * p.x + ss * p.z, p.y, cs * p.z - ss * p.x);
    q = vec3(cs * q.x + ss * q.z, q.y, cs * q.z - ss * q.x);
  }
  transformed = p + hub + vec3(0.0, uS[id].y, 0.0);
  objectNormal = q;
} else {
  vec3 p = transformed - vec3(0.0, 0.5, 0.0), q = objectNormal;
  float cp = cos(A.z), sp = sin(A.z), cr = cos(A.w), sr = sin(A.w);
  p = vec3(p.x, cp * p.y - sp * p.z, sp * p.y + cp * p.z);
  q = vec3(q.x, cp * q.y - sp * q.z, sp * q.y + cp * q.z);
  p = vec3(cr * p.x - sr * p.y, sr * p.x + cr * p.y, p.z);
  q = vec3(cr * q.x - sr * q.y, sr * q.x + cr * q.y, q.z);
  transformed = p + vec3(0.0, 0.5 + uS[id].x, 0.0);
  objectNormal = q;
}
transformed = (uM[id] * vec4(transformed, 1.0)).xyz;
objectNormal = mat3(uM[id]) * objectNormal;
`;
const FPARS = /* glsl */ `
varying vec4 vV;
varying vec3 vLocal;
varying vec3 vNL;
varying vec2 vT;
uniform sampler2D uTex;
uniform float uDrv, uLights, uBrake, uPlate, uMud, uBlue, uFlash;
uniform vec4 uBand[${NV}];    // stripe bottom, top, edge width, slope along z
uniform vec3 uBandLo[${NV}];
uniform vec3 uBandMid[${NV}];
uniform vec3 uBandEdge[${NV}];
uniform vec3 uGold, uNavy;
`;
const FMAIN = /* glsl */ `
int id = int(vV.x + 0.5);
float m = floor(vV.z + 0.5);
vec3 V = normalize(uCamPos - vWorld);
vec3 R = reflect(-V, n);
float fres = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 4.0);
float day = smoothstep(-0.04, 0.1, uSunDirSky.y);
vec3 sky = mix(uHorizon, uSkyMid, clamp(R.y * 1.4 + 0.2, 0.0, 1.0)) * (1.0 - 0.75 * uNight);
float glint = pow(max(dot(R, uSunDir), 0.0), 40.0) * day;
if (glint > 0.003) glint *= sunShadow(vWorld, n);
float me = abs(vV.x - uDrv) < 0.5 ? 1.0 : 0.0;
vec3 an = abs(vNL);
float gloss = 1.0;
if (m > 8.5 && m < 9.5) {                          // paint with a stripe band (and a different lower colour)
  vec4 b = uBand[id];
  float y = vLocal.y - b.w * vLocal.z;
  if (y < b.x) albedo = uBandLo[id]; else if (y < b.y) albedo = uBandMid[id];
  if (b.z > 0.0 && (abs(y - b.x) < b.z || abs(y - b.y) < b.z)) albedo = uBandEdge[id];
  m = 0.0;
} else if (m > 7.5 && m < 8.5) {                   // decal from the atlas (sRGB canvas)
  albedo = pow(texture2D(uTex, vT).rgb, vec3(2.2));
  albedo = mix(albedo, vec3(0.83, 0.40, 0.0) * albedo.g, uPlate);   // the autocross reward: white lettering and plates turn gold
  m = 0.0;
} else if (m > 4.5 && m < 5.5) {                   // bare carbon: a fine dark check, lacquered
  vec2 q = (an.x > max(an.y, an.z) ? vLocal.zy : an.y > an.z ? vLocal.xz : vLocal.xy) * 26.0;
  float ck = mod(floor(q.x) + floor(q.y), 2.0);
  albedo = mix(vec3(0.012), vec3(0.04), mix(ck, 0.5, smoothstep(0.3, 0.7, fwidth(q.x))));
  m = 0.0;
} else if (m > 5.5 && m < 6.5) {                   // white body whose flat top is a grid of solar cells
  float top = smoothstep(0.78, 0.9, vNL.y) * step(abs(vLocal.x), 0.7) * step(-0.62, vLocal.z) * step(vLocal.z, 2.0);
  vec2 q = vLocal.xz / vec2(0.155, 0.155);
  vec2 g = abs(fract(q) - 0.5);
  float line = smoothstep(0.43, 0.48, max(g.x, g.y)) * (1.0 - smoothstep(0.3, 0.6, fwidth(q.x)));
  vec3 cell = mix(vec3(0.010, 0.014, 0.035), vec3(0.32), line * 0.7);
  albedo = mix(albedo, cell, top);
  emissive += top * (sky * (0.08 + 0.5 * fres) + uSunColor * glint * 1.2);
  m = 0.0;
} else if (m > 6.5 && m < 7.5) {                   // honeycomb: gold and navy hexes over the body colour
  vec2 p = (an.x > an.y ? vLocal.zy : vLocal.zx) * 7.0;
  vec2 r = vec2(1.0, 1.7320508), h = r * 0.5;
  vec2 a = mod(p, r) - h, c = mod(p - h, r) - h;
  vec2 g = dot(a, a) < dot(c, c) ? a : c;
  vec2 cid = floor((p - g) * 2.0 + 0.5);
  float d = max(abs(g.x), dot(abs(g), vec2(0.5, 0.8660254)));
  float t = clamp((abs(vLocal.z) - 1.55) / 0.85, 0.0, 1.0);
  float pick = hash2(cid), pick2 = hash2b(cid);
  bool dark = dot(albedo, vec3(0.33)) < 0.1;
  vec3 hc = dark ? uGold : mix(uGold, uNavy, step(0.5, pick2));
  float on = dark ? step(pick, 0.5) : step(pick, mix(0.04, 0.7, t * t));
  float gap = smoothstep(0.4, 0.46, d) * (1.0 - smoothstep(0.2, 0.5, fwidth(p.x)));
  albedo = mix(albedo, hc, on * (1.0 - gap));
  m = 0.0;
}
if (id == 4 && uMud > 0.0) {                       // the Baja after a mud pit: cage, plates, helmet and wheels all turn one clay brown
  float k = smoothstep(1.0 - uMud, 1.2 - uMud, vnoise(vLocal.zy * 8.0 + vLocal.x * 5.0) * 0.75 + 0.3 * (1.0 - vLocal.y / 1.5));
  albedo = mix(albedo, uBandLo[4], k); if (k > 0.5) m = 4.0;
}
if (m < 0.5) {
  emissive += sky * fres * 0.12 + uSunColor * glint * 0.3;
} else if (m < 1.5) {
  albedo *= 0.6;
  emissive += sky * (0.09 + 0.6 * fres) + uSunColor * glint * 1.5;
} else if (m < 2.5) {
  albedo *= 0.4;
  emissive += sky * (0.25 + 0.5 * fres) * (1.0 - uLights * me) + vec3(1.0, 0.92, 0.8) * (0.05 + 2.2 * uLights * me);
} else if (m < 3.5) {
  emissive += vec3(1.0, 0.1, 0.05) * (0.08 + 0.9 * uLights * me + 1.4 * uBrake * me);
} else if (m > 10.5) {                             // blue lights: left and right in turn, 1.5 times a second (under 3: WCAG 2.3.1), steady with reduced motion (uFlash 0)
  float on = uBlue * me * mix(1.0, 0.12 + 0.88 * smoothstep(0.35, 0.65, 0.5 + 0.5 * sin(uTime * 9.42 + step(0.0, vLocal.x) * 3.1416)), uFlash);
  albedo = mix(albedo * 0.5, vec3(0.01, 0.03, 0.2), on);
  emissive += sky * 0.15 * (1.0 - on) + vec3(0.12, 0.6, 3.6) * on;
} else if (m > 9.5) {
  albedo *= 0.45;
  emissive += sky * (0.3 + 0.55 * fres) + uSunColor * glint * 2.0;
}
shadeK *= mix(0.65, 1.0, smoothstep(0.05, 0.5, vLocal.y)) * (1.0 - 0.3 * max(-n.y, 0.0));
`;

// ---------------------------------------------------------------- decal atlas
function makeAtlas() {
  const W = 1024, H = 512, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  let x = 0, y = 0, RH = 64;
  // spec: { text, fg, bg, panel (colour of a shape behind the text), shape: 'rect' | 'circle' | 'hex', aspect (w / h) },
  // or { draw(g, x, y, w, h), bg, aspect, rows: how many rows high }
  return {
    tex: null, cv,
    add(s) {
      const h = 64 * (s.rows || 1), w = Math.round(h * s.aspect);
      if (x + w > W || h !== RH) { x = 0; y += RH; RH = h; }
      g.fillStyle = s.bg; g.fillRect(x, y, w, RH);
      const r = [(x + 1) / W, 1 - (y + RH - 1) / H, (x + w - 1) / W, 1 - (y + 1) / H];
      if (s.draw) { s.draw(g, x, y, w, RH); x += w; return r; }
      const cx = x + w / 2, cy = y + RH / 2;
      if (s.panel) {
        g.fillStyle = s.panel;
        g.beginPath();
        if (s.shape === 'circle') g.arc(cx, cy, RH * 0.46, 0, Math.PI * 2);
        else if (s.shape === 'hex') for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; g.lineTo(cx + Math.cos(a) * RH * 0.5, cy + Math.sin(a) * RH * 0.46); }
        else g.rect(x + 4, y + 4, w - 8, RH - 8);
        g.fill();
      }
      g.fillStyle = s.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      let px = RH * (s.size || 0.62);
      g.font = `900 ${px}px "Arial Black", "Helvetica Neue", Arial, sans-serif`;
      const maxW = (s.shape === 'circle' || s.shape === 'hex' ? RH * 0.8 : w - 10);
      const tw = g.measureText(s.text).width;
      if (tw > maxW) { px *= maxW / tw; g.font = `900 ${px}px "Arial Black", "Helvetica Neue", Arial, sans-serif`; }
      g.fillText(s.text, cx, cy + px * 0.04);
      x += w;
      return r;
    },
  };
}

// ---------------------------------------------------------------- geometry builder (all vehicles, one geometry)
function makeBuilder(lin, atlas) {
  const P = [], N = [], C = [], V = [], T = [], I = [];
  let col = lin('#808080'), fin = PAINT, part = 0, veh = 0, uv = [0, 0];
  const S = (hex, f = PAINT) => { col = lin(hex); fin = f; };
  const v = (x, y, z, nx, ny, nz) => {
    const l = Math.hypot(nx, ny, nz) || 1;
    P.push(x, y, z); N.push(nx / l, ny / l, nz / l); C.push(col.r, col.g, col.b); V.push(veh, part, fin, 0); T.push(uv[0], uv[1]);
    return P.length / 3 - 1;
  };
  function tri(a, b, d) {   // winds to agree with the vertex normals
    const a3 = a * 3, b3 = b * 3, d3 = d * 3;
    const ux = P[b3] - P[a3], uy = P[b3 + 1] - P[a3 + 1], uz = P[b3 + 2] - P[a3 + 2];
    const wx = P[d3] - P[a3], wy = P[d3 + 1] - P[a3 + 1], wz = P[d3 + 2] - P[a3 + 2];
    const fx = uy * wz - uz * wy, fy = uz * wx - ux * wz, fz = ux * wy - uy * wx;
    if (fx * fx + fy * fy + fz * fz < 1e-14) return;
    const s = fx * (N[a3] + N[b3] + N[d3]) + fy * (N[a3 + 1] + N[b3 + 1] + N[d3 + 1]) + fz * (N[a3 + 2] + N[b3 + 2] + N[d3 + 2]);
    if (s >= 0) I.push(a, b, d); else I.push(a, d, b);
  }
  const quad = (a, b, d, e) => { tri(a, b, d); tri(a, d, e); };
  const grid = (rows) => { for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i].length; j++) quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]); };
  function box(x0, y0, z0, x1, y1, z1) {
    for (const [nx, ny, nz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      const q = [];
      for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        if (nx) q.push(v(nx > 0 ? x1 : x0, s ? y1 : y0, t ? z1 : z0, nx, 0, 0));
        else if (ny) q.push(v(t ? x1 : x0, ny > 0 ? y1 : y0, s ? z1 : z0, 0, ny, 0));
        else q.push(v(s ? x1 : x0, t ? y1 : y0, nz > 0 ? z1 : z0, 0, 0, nz));
      }
      quad(q[0], q[1], q[2], q[3]);
    }
  }
  const boxS = (x0, x1, y0, y1, z0, z1) => { box(-x1, y0, z0, -x0, y1, z1); box(x0, y0, z0, x1, y1, z1); };
  function strut(ax, ay, az, bx, by, bz, r, sides = 4) {
    let tx = bx - ax, ty = by - ay, tz = bz - az;
    const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
    let ux = -tz, uy = 0, uz = tx;
    if (Math.hypot(ux, uz) < 0.1) { ux = 1; uy = 0; uz = 0; }
    const ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul;
    const wx = ty * uz - tz * uy, wy = tz * ux - tx * uz, wz = tx * uy - ty * ux;
    const ra = [], rb = [];
    for (let k = 0; k <= sides; k++) {
      const t = (k / sides) * Math.PI * 2 + Math.PI / 4, cs = Math.cos(t), sn = Math.sin(t);
      const nx = ux * cs + wx * sn, ny = uy * cs + wy * sn, nz = uz * cs + wz * sn;
      ra.push(v(ax + nx * r, ay + ny * r, az + nz * r, nx, ny, nz));
      rb.push(v(bx + nx * r, by + ny * r, bz + nz * r, nx, ny, nz));
    }
    grid([ra, rb]);
  }
  const strutS = (ax, ay, az, bx, by, bz, r, sides) => { strut(-ax, ay, az, -bx, by, bz, r, sides); strut(ax, ay, az, bx, by, bz, r, sides); };
  const path = (pts, r, sides) => { for (let i = 0; i + 1 < pts.length; i++) strut(...pts[i], ...pts[i + 1], r, sides); };
  const pathS = (pts, r, sides) => { path(pts, r, sides); path(pts.map(([x, y, z]) => [-x, y, z]), r, sides); };
  // Surface of revolution about x or z; rows [r, a, colour?, finish?] from the inner centre round the outside.
  function lathe(cx, cy, cz, axis, sg, prof, segs) {
    const same = (a, b) => a[0] === b[0] && a[1] === b[1], rows = [];
    for (let i = 0; i < prof.length; i++) {
      const p = prof[i];
      if (p[2]) col = lin(p[2]);
      if (p[3] !== undefined) fin = p[3];
      const pr = i > 0 && !same(prof[i - 1], p) ? prof[i - 1] : p, nx = i < prof.length - 1 && !same(prof[i + 1], p) ? prof[i + 1] : p;
      const nr = nx[1] - pr[1], na = -(nx[0] - pr[0]), row = [];
      for (let k = 0; k <= segs; k++) {
        const t = (k / segs) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
        if (axis === 'x') row.push(v(cx + sg * p[1], cy + p[0] * cs, cz + p[0] * sn, sg * na, nr * cs, nr * sn));
        else row.push(v(cx + p[0] * cs, cy + p[0] * sn, cz + sg * p[1], nr * cs, nr * sn, sg * na));
      }
      rows.push(row);
    }
    grid(rows);
  }
  const se = (t, hw, hh, e) => {
    const cs = Math.cos(t), sn = Math.sin(t);
    return [hw * Math.sign(cs) * Math.abs(cs) ** (2 / e), hh * Math.sign(sn) * Math.abs(sn) ** (2 / e)];
  };
  // Rounded hull: superellipse sections [z, cy, hw, hh] lofted along z, capped at both ends; cx shifts it sideways.
  function loft(secs, e, M = 16, cx = 0, caps = true) {
    const pts = secs.map(([z, cy, hw, hh]) => {
      const ring = [];
      for (let j = 0; j <= M; j++) { const [x, y] = se((j / M) * Math.PI * 2, hw, hh, e); ring.push([cx + x, cy + y, z, cy]); }
      return ring;
    });
    const rows = pts.map((ring, i) => ring.map((p, j) => {
      const jp = ring[j === M ? 1 : j + 1], jm = ring[j === 0 ? M - 1 : j - 1];
      const ip = pts[Math.min(i + 1, pts.length - 1)][j], im = pts[Math.max(i - 1, 0)][j];
      const ax = jp[0] - jm[0], ay = jp[1] - jm[1], az = jp[2] - jm[2], bx = ip[0] - im[0], by = ip[1] - im[1], bz = ip[2] - im[2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      if (nx * (p[0] - cx) + ny * (p[1] - p[3]) < 0) { nx = -nx; ny = -ny; nz = -nz; }
      return v(p[0], p[1], p[2], nx, ny, nz);
    }));
    grid(rows);
    if (!caps) return;
    for (const [s, k] of [[secs[0], -1], [secs[secs.length - 1], 1]]) {
      const nz = Math.sign(s[0] - secs[k < 0 ? secs.length - 1 : 0][0]), ctr = v(cx, s[1], s[0], 0, 0, nz), ring = [];
      for (let j = 0; j <= M; j++) { const [x, y] = se((j / M) * Math.PI * 2, s[2], s[3], e); ring.push(v(cx + x, s[1] + y, s[0], 0, 0, nz)); }
      for (let j = 0; j < M; j++) tri(ctr, ring[j], ring[j + 1]);
    }
  }
  // A flat decal quad. face: 'L' / 'R' (sides, reading nose to tail on the left), 'F' / 'B' (front, back), 'T' (top,
  // reading from the left). Both: L and R at x = -cx / +cx.
  function decal(face, cx, cy, cz, w, h, rect) {
    const [u0, v0, u1, v1] = rect, f0 = fin;
    fin = DECAL;
    const q = [];
    const corners = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const [s, t] of corners) {
      uv = [s ? u1 : u0, t ? v1 : v0];
      const a = (s - 0.5) * w, b = (t - 0.5) * h;
      if (face === 'L') q.push(v(cx, cy + b, cz + a, -1, 0, 0));
      else if (face === 'R') q.push(v(cx, cy + b, cz - a, 1, 0, 0));
      else if (face === 'F') q.push(v(cx - a, cy + b, cz, 0, 0, -1));
      else if (face === 'B') q.push(v(cx + a, cy + b, cz, 0, 0, 1));
      else q.push(v(cx + b, cy, cz + a, 0, 1, 0));
    }
    quad(q[0], q[1], q[2], q[3]);
    uv = [0, 0]; fin = f0;
  }
  const decalLR = (x, y, z, w, h, rect) => { decal('L', -x, y, z, w, h, rect); decal('R', x, y, z, w, h, rect); };
  // A piece of the flank at side s (1 right), e outside of it: X(y, z) is how far out the body is there. z: [text left, text
  // right] from y0 to y1, or four corners [z, y]. rect: a word of the atlas, else the colour and finish that are set.
  function sheet(s, z, y0, y1, X, rect, n = 10, k = 8) {
    const f0 = fin, e = rect ? 0.006 : 0.004 + y0, q = rect ? [[z[0], y0], [z[1], y0], [z[1], y1], [z[0], y1]] : z, rows = [];
    if (rect) fin = DECAL;
    for (let i = 0; i <= n; i++) {
      const u = i / n, row = [];
      for (let j = 0; j <= k; j++) {
        const t = j / k, at = (c) => (q[0][c] * (1 - u) + q[1][c] * u) * (1 - t) + (q[3][c] * (1 - u) + q[2][c] * u) * t, a = at(0), y = at(1);
        if (rect) uv = [rect[0] + (rect[2] - rect[0]) * u, rect[1] + (rect[3] - rect[1]) * t];
        const up = (X(y - 0.02, a) - X(y + 0.02, a)) / 0.04, l = Math.hypot(1, up);   // off the body along its normal: where it bends over to the hood, sideways is not off
        row.push(v(s * (X(y, a) + e / l), y + e * up / l, a, s, up, 0));
      }
      rows.push(row);
    }
    grid(rows); uv = [0, 0]; fin = f0;
  }
  // Four wheels (parts 1-4: FL FR RL RR) with a few spokes so the spin reads.
  function wheels(d, o) {
    const { hx, rw } = d, hz = d.wb / 2, w = o.w, rr = o.rim * rw;
    for (let i = 0; i < 4; i++) {
      part = i + 1;
      const sx = i % 2 ? 1 : -1, cx = sx * hx, cz = i < 2 ? -hz : hz;
      lathe(cx, rw, cz, 'x', sx, [[rr * 0.7, -w / 2, o.tyre, MATTE], [rw * 0.94, -w / 2], [rw, -w * 0.32], [rw, w * 0.32], [rw * 0.94, w / 2], [rr, w / 2],
        [rr, w / 2, o.rimCol, o.rimFin ?? PAINT], [rr * 0.92, w / 2 - 0.02], [rr * 0.25, w / 2 - 0.04], [0, w / 2 - 0.035]], o.segs || 14);
      S(o.spoke || o.rimCol, PAINT);
      const n = o.spokes ?? 5, xo = cx + sx * (w / 2 - 0.025);
      for (let k = 0; k < n; k++) {
        const t = (k / n) * Math.PI * 2;
        strut(xo, rw, cz, xo, rw + Math.cos(t) * rr * 0.9, cz + Math.sin(t) * rr * 0.9, Math.max(0.012, rr * 0.09), 3);
      }
    }
    part = 0;
  }
  // x of a superellipse hull's side at height y (for things laid on its flank).
  const sideX = (hw, hh, cy, e, y) => hw * Math.max(0, 1 - Math.abs((y - cy) / hh) ** e) ** (1 / e);

  return {
    S, v, quad, box, boxS, strut, strutS, path, pathS, lathe, loft, decal, decalLR, sheet, wheels, sideX,
    set veh(i) { veh = i; part = 0; }, set part(i) { part = i; },
    count: () => I.length / 3,
    atlas,
    finish() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      g.setAttribute('aV', new THREE.Float32BufferAttribute(V, 4));
      g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 2));
      g.setIndex(I);
      return g;
    },
  };
}

// ---------------------------------------------------------------- the seven cars (built facing -z, origin on the ground
// between the axles)
function formula(B, d, gtm) {
  const { S, box, boxS, strut, strutS, pathS, lathe, loft, decalLR, decal, wheels, atlas } = B;
  const hz = d.wb / 2, body = gtm ? CARBON : BAND, blk = '#0E0E10', gold = gtm ? '#C8A24A' : '#C9A85C';
  // tub, nose to tail
  S(blk, body);
  loft([[-1.44, 0.21, 0.05, 0.05], [-1.2, 0.24, 0.13, 0.09], [-0.8, 0.29, 0.2, 0.14], [-0.35, 0.34, 0.26, 0.19], [0.25, 0.35, 0.29, 0.2], [0.65, 0.33, 0.26, 0.18], [0.98, 0.3, 0.15, 0.12]], 3);
  S('#050506', MATTE); box(-0.19, 0.5, -0.36, 0.19, 0.548, 0.18);                               // cockpit opening
  S(blk, body); loft([[0.18, 0.5, 0.2, 0.08], [0.6, 0.47, 0.18, 0.1], [0.98, 0.36, 0.1, 0.05]], 3);   // engine / battery cover
  // sidepods
  if (gtm) { S('#1A1A1C', CARBON); boxS(0.28, 0.55, 0.13, 0.4, -0.15, 0.55); S(gold, PAINT); boxS(0.28, 0.555, 0.395, 0.415, -0.15, 0.55); boxS(0.545, 0.56, 0.13, 0.4, -0.16, -0.12); }
  else { S(gold, PAINT); boxS(0.28, 0.55, 0.13, 0.27, -0.15, 0.55); S('#F2F2EE', PAINT); boxS(0.28, 0.552, 0.27, 0.29, -0.15, 0.55); S(blk, PAINT); boxS(0.28, 0.55, 0.29, 0.4, -0.15, 0.55); }
  S('#0A0A0A', MATTE); box(-0.52, 0.04, -0.5, 0.52, 0.07, 0.95);                                // floor
  // front wing: main plane, flap, endplates
  S(gtm ? '#1A1A1C' : '#0E0E10', gtm ? CARBON : PAINT); box(-0.72, 0.05, -1.55, 0.72, 0.08, -1.28);
  S(gtm ? '#1A1A1C' : '#F2F2EE', gtm ? CARBON : PAINT); box(-0.72, 0.1, -1.38, 0.72, 0.125, -1.22);
  if (gtm) { S(gold, PAINT); box(-0.72, 0.08, -1.56, 0.72, 0.09, -1.53); box(-0.72, 0.125, -1.39, 0.72, 0.135, -1.36); }
  S(gtm ? '#1A1A1C' : gold, gtm ? CARBON : PAINT); boxS(0.7, 0.725, 0.04, 0.26, -1.58, -1.2);
  // rear wing on two struts: three elements, tall endplates
  S('#151515', MATTE); strutS(0.13, 0.4, 0.9, 0.13, 1.0, 1.15, 0.02);
  S(gtm ? '#1A1A1C' : blk, gtm ? CARBON : PAINT);
  box(-0.5, 0.9, 1.0, 0.5, 0.95, 1.4); box(-0.5, 1.02, 0.98, 0.5, 1.06, 1.22); box(-0.5, 1.12, 0.97, 0.5, 1.16, 1.1);
  if (gtm) { S(gold, PAINT); box(-0.5, 0.95, 1.0, 0.5, 0.96, 1.05); box(-0.5, 1.06, 0.98, 0.5, 1.07, 1.03); box(-0.5, 1.16, 0.97, 0.5, 1.17, 1.01); }
  S(gtm ? '#1A1A1C' : '#0E0E10', gtm ? CARBON : PAINT); boxS(0.5, 0.525, 0.8, 1.26, 0.92, 1.44);
  if (!gtm) { S(gold, PAINT); boxS(0.5, 0.525, 1.1, 1.26, 0.92, 1.44); }
  const num = atlas.add(gtm ? { text: d.num, fg: '#111', bg: '#1A1A1C', panel: '#FFFFFF', shape: 'circle', aspect: 1 } : { text: d.num, fg: '#111', bg: '#F2F2EE', aspect: 1.6 });
  decalLR(0.528, 0.97, 1.18, gtm ? 0.3 : 0.4, gtm ? 0.3 : 0.25, num);
  // roll hoop (GTM: an old-gold arch above the helmet)
  if (gtm) { S(gold, PAINT); pathS([[0.22, 0.48, 0.3], [0.21, 0.78, 0.31], [0.16, 0.95, 0.32], [0.0, 1.0, 0.32]], 0.03, 5); }
  else { S('#151515', MATTE); pathS([[0.2, 0.48, 0.28], [0.18, 0.93, 0.3], [0.0, 0.95, 0.3]], 0.022); }
  S('#151515', MATTE); strutS(0.18, 0.55, -0.35, 0.12, 0.66, -0.3, 0.015);                   // front hoop
  strutS(0.12, 0.93, 0.3, 0.1, 0.45, 0.8, 0.015);                                              // hoop braces
  // helmet and steering wheel
  lathe(0, 0.78, 0.04, 'z', 1, [[0, -0.15, gtm ? '#F2F2EE' : '#E8E8E8', PAINT], [0.11, -0.11], [0.15, 0], [0.12, 0.1], [0, 0.15]], 10);
  S('#1A2330', GLASS); box(-0.1, 0.74, -0.13, 0.1, 0.81, -0.08);
  // suspension: wishbones and pushrods to every hub
  S('#202020', MATTE);
  for (const z of [-hz, hz]) {
    strutS(0.5, 0.29, z, 0.24, 0.3, z - 0.18, 0.013, 3); strutS(0.5, 0.29, z, 0.24, 0.3, z + 0.18, 0.013, 3);
    strutS(0.5, 0.17, z, 0.22, 0.16, z - 0.2, 0.013, 3); strutS(0.5, 0.17, z, 0.22, 0.16, z + 0.2, 0.013, 3);
    strutS(0.48, 0.18, z, 0.22, 0.42, z, 0.012, 3);
  }
  if (gtm) {   // exposed engine, exhaust, a number on the engine cover
    S('#3A3B3E', MATTE); box(-0.2, 0.12, 0.58, 0.2, 0.36, 0.92);
    S('#B9BCC0', CHROME); strut(0.12, 0.3, 0.7, 0.22, 0.42, 1.22, 0.035, 6);
    const team = atlas.add({ text: 'GT MOTORSPORTS', fg: '#FFFFFF', bg: '#141416', aspect: 5 });
    decalLR(0.556, 0.27, 0.2, 0.62, 0.124, team);
    decal('T', 0, 0.55, 0.42, 0.22, 0.22, num);
  } else {
    const team = atlas.add({ text: 'HYTECH RACING', fg: '#FFFFFF', bg: '#0E0E10', aspect: 5 });
    decalLR(0.552, 0.345, 0.2, 0.6, 0.1, team);
    const n2 = atlas.add({ text: d.num, fg: '#111', bg: '#F2F2EE', aspect: 1.6 });
    decal('T', 0, 0.33, -1.0, 0.13, 0.2, n2);
  }
  wheels(d, { w: 0.2, rim: 0.62, tyre: '#151515', rimCol: gtm ? '#3A3A3A' : '#1A1A1A', spoke: gtm ? '#C8A24A' : '#E8E8E8', spokes: 5, segs: 14 });
}

function solar(B, d) {
  const { S, box, strut, loft, decalLR, wheels, atlas, sideX, v } = B;
  const navy = '#14284B', white = '#F4F4F0';
  const secs = [[-2.5, 0.48, 0.05, 0.05], [-2.38, 0.5, 0.45, 0.22], [-2.1, 0.56, 0.72, 0.3], [-1.6, 0.64, 0.88, 0.4], [-0.6, 0.7, 0.92, 0.42],
    [1.0, 0.7, 0.92, 0.42], [1.9, 0.67, 0.82, 0.36], [2.3, 0.62, 0.55, 0.24], [2.5, 0.6, 0.06, 0.05]];
  S(white, HEX); loft(secs.slice(0, 4), 3.2, 20, 0, false);
  S(white, SOLAR); loft(secs.slice(3, 7), 3.2, 20, 0, false);
  S(white, HEX); loft(secs.slice(6), 3.2, 20, 0, false);
  // canopy bubble over the front seats
  S('#141B24', GLASS); loft([[-1.95, 0.97, 0.28, 0.05], [-1.6, 1.05, 0.5, 0.15], [-1.05, 1.1, 0.52, 0.16], [-0.65, 1.08, 0.4, 0.09]], 2.4, 16);
  // front wheel pods: navy, ringed with gold hexes
  for (const sx of [-1, 1]) { S(navy, HEX); loft([[-1.98, 0.44, 0.12, 0.24], [-1.5, 0.47, 0.17, 0.33], [-1.02, 0.44, 0.12, 0.24]], 2.4, 12, sx * 0.76); }
  // two big doors each side: black outlines and window frames laid on the flank
  S('#111111', MATTE);
  const e = 3.2, cy = 0.7, hw = 0.92, hh = 0.42;
  for (const sx of [-1, 1]) {
    for (const [z0, z1] of [[-0.55, 0.3], [0.4, 1.25]]) {
      const P = [[0.42, z0], [0.98, z0], [0.98, z1], [0.42, z1], [0.42, z0]].map(([y, z]) => [sx * (sideX(hw, hh, cy, e, y) + 0.012), y, z]);
      for (let i = 0; i < 4; i++) strut(...P[i], ...P[i + 1], 0.014, 3);
      // window: dark quad in the upper half of the door
      const y0 = 0.74, y1 = 0.95, xa = sx * (sideX(hw, hh, cy, e, y0) + 0.008), xb = sx * (sideX(hw, hh, cy, e, y1) + 0.008);
      S('#1A222C', GLASS);
      const nx = sx;
      const a = v(xa, y0, z0 + 0.06, nx, 0.2, 0), b = v(xa, y0, z1 - 0.06, nx, 0.2, 0), c = v(xb, y1, z1 - 0.06, nx, 0.2, 0), dd = v(xb, y1, z0 + 0.06, nx, 0.2, 0);
      B.quad(a, b, c, dd);
      S('#111111', MATTE);
    }
  }
  const n = atlas.add({ text: d.num, fg: navy, bg: white, panel: '#FFFFFF', shape: 'hex', aspect: 1 });
  decalLR(sideX(0.84, 0.37, 0.67, e, 0.7) + 0.02, 0.72, 1.75, 0.34, 0.34, n);
  const t = atlas.add({ text: 'GT SOLAR RACING', fg: navy, bg: white, aspect: 6.5 });
  decalLR(sideX(hw, hh, cy, e, 0.5) + 0.012, 0.5, 0.35, 1.3, 0.2, t);
  S('#D9DDE0', HEAD); box(-0.5, 0.52, -2.395, -0.25, 0.56, -2.37); box(0.25, 0.52, -2.395, 0.5, 0.56, -2.37);
  S('#C4302B', TAIL); box(-0.4, 0.6, 2.42, 0.4, 0.64, 2.46);
  wheels(d, { w: 0.12, rim: 0.7, tyre: '#151515', rimCol: '#F2F2F2', spokes: 4, segs: 14 });
}

function wreckRacing(B, d) {
  const { S, box, boxS, strut, loft, decalLR, wheels, atlas, sideX } = B;
  const white = '#F2F1EC', navy = '#14284B';
  const e = 6, secs = [[-2.08, 0.48, 0.8, 0.17], [-1.85, 0.51, 0.86, 0.22], [-1.0, 0.57, 0.87, 0.3], [1.2, 0.59, 0.87, 0.31], [2.0, 0.61, 0.85, 0.3], [2.26, 0.63, 0.8, 0.26]];
  S(white, BAND); loft(secs, e, 20);
  // glasshouse and a white roof
  S('#141A22', GLASS); loft([[-0.6, 0.88, 0.76, 0.03], [-0.15, 1.07, 0.7, 0.19], [0.95, 1.09, 0.68, 0.19], [2.0, 0.91, 0.78, 0.04]], 4, 16);
  S(white, PAINT); box(-0.6, 1.255, -0.05, 0.6, 1.3, 1.0);
  boxS(0.66, 0.71, 0.88, 1.25, -0.2, -0.12);                                                  // A pillars
  // box flares front and rear (banded like the body)
  S(white, BAND); boxS(0.8, 0.94, 0.34, 0.74, -1.68, -0.78); boxS(0.8, 0.94, 0.34, 0.76, 0.74, 1.72);
  // black splitter and lower nose, headlight pods, intake pipe, hatch lip, tail lamps
  S('#0B0B0B', MATTE); box(-0.94, 0.18, -2.34, 0.94, 0.22, -1.8); box(-0.84, 0.22, -2.13, 0.84, 0.47, -1.96);
  S(white, PAINT); boxS(0.42, 0.82, 0.6, 0.8, -2.03, -1.72);
  S('#DDE2E6', HEAD); boxS(0.47, 0.77, 0.63, 0.77, -2.04, -2.02);
  S('#1A1A1A', MATTE); strut(0.28, 0.85, -0.85, 0.34, 1.02, -1.35, 0.065, 6);
  S('#0B0B0B', MATTE); box(-0.8, 0.93, 2.02, 0.8, 0.97, 2.32);
  S('#C4302B', TAIL); boxS(0.3, 0.8, 0.72, 0.82, 2.235, 2.27);
  // door panel number and team name, plain block letters
  const xs = sideX(0.87, 0.3, 0.57, e, 0.55) + 0.012;
  const n = atlas.add({ text: `${d.num} GTUS`, fg: '#111', bg: navy, panel: '#FFFFFF', aspect: 2.6 });
  decalLR(xs, 0.57, -0.3, 0.55, 0.21, n);
  const t = atlas.add({ text: 'WRECK RACING', fg: '#FFFFFF', bg: navy, aspect: 6 });
  decalLR(xs, 0.42, 0.22, 0.9, 0.15, t);
  const h = atlas.add({ text: 'WRECK RACING', fg: '#FFFFFF', bg: '#0B0B0B', aspect: 6 });
  B.decal('F', 0, 0.34, -2.135, 0.84, 0.14, h);
  wheels(d, { w: 0.24, rim: 0.66, tyre: '#151515', rimCol: '#F2F2F2', spokes: 8, segs: 16 });
}

function baja(B, d) {
  const { S, box, boxS, strut, strutS, pathS, path, lathe, decalLR, decal, wheels, atlas } = B;
  const steel = '#8E8068', navy = '#1B2638', hz = d.wb / 2;
  // tube frame (banded: mud on the lower half)
  S(steel, BAND);
  pathS([[0.2, 0.42, -1.05], [0.38, 0.36, -0.5], [0.38, 0.36, 0.5], [0.3, 0.42, 0.95]], 0.022);
  pathS([[0.38, 0.36, 0.35], [0.34, 1.0, 0.33], [0.3, 1.45, 0.3], [0.28, 1.4, -0.15], [0.2, 0.75, -0.95], [0.2, 0.42, -1.05]], 0.022);
  pathS([[0.38, 0.36, -0.5], [0.33, 0.95, -0.38]], 0.02);
  pathS([[0.4, 0.72, -0.5], [0.37, 0.72, 0.34]], 0.02);
  pathS([[0.3, 0.42, 0.95], [0.3, 0.82, 0.8], [0.32, 1.25, 0.32]], 0.02);
  for (const [y, z] of [[1.45, 0.3], [1.4, -0.15], [0.75, -0.95], [0.42, -1.05], [0.36, 0.35], [0.82, 0.8], [0.42, 0.95]]) strut(-0.3, y, z, 0.3, y, z, 0.02);
  path([[-0.3, 1.45, 0.3], [0.28, 1.4, -0.15]], 0.018);
  // panels: floor, firewall, navy side panels, skid box
  S('#141414', BAND); box(-0.37, 0.34, -0.95, 0.37, 0.37, 0.92);
  S('#111111', BAND); box(-0.33, 0.42, 0.34, 0.33, 1.25, 0.37);
  S(navy, BAND); boxS(0.385, 0.405, 0.4, 0.7, -0.48, 0.32);
  S('#222222', BAND); box(-0.21, 0.32, -1.12, 0.21, 0.5, -0.65);
  // seat, driver's helmet, engine, CVT cover, muffler
  S('#0E0E0E', MATTE); box(-0.2, 0.37, -0.05, 0.2, 0.95, 0.28);
  lathe(0, 1.08, 0.05, 'z', 1, [[0, -0.15, '#F2F2EE', PAINT], [0.11, -0.11], [0.15, 0], [0.12, 0.1], [0, 0.15]], 10);
  S('#1A2330', GLASS); box(-0.1, 1.03, -0.13, 0.1, 1.11, -0.08);
  S('#5A5C60', BAND); box(-0.22, 0.38, 0.45, 0.2, 0.74, 0.88);
  S('#141414', BAND); box(0.2, 0.4, 0.5, 0.3, 0.68, 0.85);
  S('#B9BCC0', CHROME); strut(-0.15, 0.6, 0.85, -0.2, 0.72, 1.08, 0.05, 6);
  // suspension: front double A-arms, rear trailing arms, long coil-overs
  S('#2A2A2A', BAND);
  strutS(0.6, 0.27, -hz, 0.2, 0.44, -hz - 0.2, 0.016, 3); strutS(0.6, 0.27, -hz, 0.2, 0.44, -hz + 0.2, 0.016, 3);
  strutS(0.6, 0.4, -hz, 0.2, 0.66, -hz - 0.15, 0.016, 3); strutS(0.6, 0.4, -hz, 0.2, 0.66, -hz + 0.15, 0.016, 3);
  strutS(0.6, 0.3, hz, 0.36, 0.42, 0.0, 0.02, 3);
  S('#C8582A', PAINT); strutS(0.52, 0.42, -hz + 0.05, 0.3, 1.0, -0.55, 0.03, 5); strutS(0.56, 0.42, hz - 0.05, 0.32, 1.1, 0.45, 0.03, 5);
  // number plate up front on the cage, team name on the side panels
  const n = atlas.add({ text: d.num, fg: '#FFFFFF', bg: '#111111', aspect: 2 });
  S('#111111', MATTE); box(-0.26, 1.14, -0.15, 0.26, 1.36, -0.12);
  decal('F', 0, 1.25, -0.155, 0.4, 0.2, n);
  decal('B', 0, 1.0, 0.375, 0.4, 0.2, n);
  const t = atlas.add({ text: 'GT OFF-ROAD', fg: '#FFFFFF', bg: navy, aspect: 5 });
  decalLR(0.407, 0.6, -0.08, 0.6, 0.12, t);
  // a small old-gold flag on a whip
  S('#222222', MATTE); strut(0.28, 1.45, 0.3, 0.3, 2.35, 0.45, 0.008, 3);
  S('#B3A369', MATTE); box(0.296, 2.12, 0.46, 0.304, 2.34, 0.8);
  wheels(d, { w: 0.25, rim: 0.55, tyre: '#2A2520', rimCol: '#3A3A3A', spokes: 5, segs: 12 });
}

function ecocar(B, d) {
  const { S, box, boxS, loft, decalLR, wheels, atlas, sideX } = B;
  const e = 5, grey = '#8E9396';
  S(grey, BAND);
  loft([[-2.5, 0.68, 0.86, 0.22], [-2.36, 0.7, 0.95, 0.34], [-1.6, 0.73, 0.99, 0.38], [1.3, 0.75, 0.99, 0.4], [2.2, 0.77, 0.95, 0.36], [2.5, 0.79, 0.86, 0.27]], e, 20);
  S('#111418', GLASS); loft([[-1.3, 1.1, 0.9, 0.03], [-0.6, 1.37, 0.82, 0.25], [1.0, 1.39, 0.8, 0.24], [2.1, 1.25, 0.82, 0.12], [2.42, 1.12, 0.84, 0.03]], 4, 16);
  S('#0E0E10', PAINT); box(-0.72, 1.6, -0.45, 0.72, 1.64, 1.05);                               // black roof
  S('#0B0C0E', GLASS); box(-0.88, 0.74, -2.53, 0.88, 1.0, -2.46);                                 // full-width black nose panel
  S('#E8EEF2', HEAD); boxS(0.8, 0.86, 0.55, 1.02, -2.54, -2.48);                                 // vertical light blades
  S('#C4302B', TAIL); box(-0.86, 0.98, 2.49, 0.86, 1.04, 2.53); boxS(0.8, 0.86, 0.7, 1.04, 2.48, 2.54);
  S('#1A1B1D', MATTE); boxS(0.97, 1.0, 0.34, 0.8, -1.98, -1.1); boxS(0.97, 1.0, 0.34, 0.8, 1.1, 1.98); box(-0.9, 0.3, -2.45, 0.9, 0.45, -2.3);
  const t = atlas.add({ text: 'ECOCAR', fg: '#FFFFFF', bg: '#3BB3AC', aspect: 4.5 });
  decalLR(sideX(0.99, 0.4, 0.75, e, 0.64) + 0.012, 0.64, 0.1, 0.6, 0.13, t);
  wheels(d, { w: 0.26, rim: 0.68, tyre: '#151515', rimCol: '#4A4D52', spoke: '#2A2C30', spokes: 5, segs: 16 });
}

function kart(B, d) {
  const { S, box, boxS, strut, strutS, lathe, decalLR, wheels, atlas } = B;
  const navy = '#14284B', hz = d.wb / 2;
  S('#141414', MATTE);
  strutS(0.3, 0.12, -0.72, 0.3, 0.12, 0.62, 0.016);
  strut(-0.3, 0.12, -0.72, 0.3, 0.12, -0.72, 0.016); strut(-0.3, 0.12, 0.62, 0.3, 0.12, 0.62, 0.016);
  strut(-0.48, 0.12, -hz, 0.48, 0.12, -hz, 0.02); strut(-0.48, 0.12, hz, 0.48, 0.12, hz, 0.025);
  box(-0.28, 0.08, -0.7, 0.28, 0.11, 0.6);
  S('#B3A369', PAINT); strut(-0.4, 0.16, -0.88, 0.4, 0.16, -0.88, 0.022); strutS(0.4, 0.16, -0.88, 0.3, 0.12, -0.72, 0.018);
  S(navy, PAINT); box(-0.25, 0.12, -0.92, 0.25, 0.3, -0.7);                                       // nose fairing
  boxS(0.3, 0.5, 0.11, 0.26, -0.3, 0.28);                                                       // side pods
  S('#0E0E0E', MATTE); box(-0.22, 0.12, 0.0, 0.22, 0.25, 0.35); box(-0.22, 0.25, 0.28, 0.22, 0.62, 0.36);   // seat
  strut(0, 0.3, -0.55, 0, 0.55, -0.3, 0.015);                                                    // steering column
  lathe(0, 0.56, -0.29, 'z', 1, [[0.1, -0.015, '#111111', MATTE], [0.12, 0], [0.1, 0.015]], 10);
  // electronics box, sensor mast, lidar puck, camera box
  S(navy, PAINT); box(-0.24, 0.12, 0.38, 0.24, 0.4, 0.7);
  S('#8A8D91', PAINT); strut(0, 0.4, 0.55, 0, 0.98, 0.55, 0.02, 4);
  lathe(0, 1.02, 0.55, 'z', 1, [[0, -0.04, '#1A1A1A', MATTE], [0.08, -0.04], [0.08, 0.04], [0, 0.04]], 12);
  S('#111111', MATTE); box(-0.09, 0.8, 0.43, 0.09, 0.88, 0.52);
  S('#24303C', GLASS); box(-0.04, 0.82, 0.425, 0.04, 0.86, 0.432);
  const t = atlas.add({ text: 'ROBOJACKETS', fg: '#FFFFFF', bg: navy, aspect: 5.5 });
  decalLR(0.502, 0.185, -0.01, 0.5, 0.09, t);
  wheels(d, { w: 0.16, rim: 0.6, tyre: '#151515', rimCol: '#B3A369', spokes: 3, segs: 12 });
}

// ---------------------------------------------------------------- module
export async function init(ctx) {
  const { look, collide, input, avatar: A } = ctx;
  const au = ctx.audio, lin = look.lin;

  // ---- geometry, material, mesh: one set for the SCC cars, one for the patrol cars
  const builders = { wreckracing: wreckRacing, solar, hytech: (b, d) => formula(b, d, false), gtm: (b, d) => formula(b, d, true), baja, ecocar, kart };
  function meshOf(cars, name) {
    const row = (f) => ({ value: Array.from({ length: NV }, (_, i) => f(cars[i] || cars[0])) });
    const uni = {
      uM: row(() => new THREE.Matrix4()),
      uA: row(() => new THREE.Vector4(0, 0, 0, 0)),   // a bare Vector4 has w = 1, here a radian of body roll
      uG: row((d) => new THREE.Vector4(d.hx, -d.wb / 2, d.wb / 2, d.rw)),
      uS: row(() => new THREE.Vector4()),
      uBand: row((d) => new THREE.Vector4(...(d.band || [-9, -9, 0, 0]))),
      uBandLo: row((d) => look.linV(d.lo || '#000000')),
      uBandMid: row((d) => look.linV(d.mid || '#000000')),
      uBandEdge: row((d) => look.linV(d.edge || '#000000')),
      uGold: { value: look.linV('#C9A85C') }, uNavy: { value: look.linV('#14284B') },
      uTex: { value: null }, uDrv: { value: -1 }, uLights: { value: 0 }, uBrake: { value: 0 }, uPlate: { value: 0 }, uMud: { value: 0 }, uBlue: { value: 0 }, uFlash: { value: 1 },
    };
    const vopts = { vertexPars: VPARS, vertexMain: VMAIN, uniforms: uni, side: THREE.DoubleSide };
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), look.litMaterial({ ...vopts, vertexColors: true, fragmentPars: FPARS, fragmentMain: FMAIN }));
    mesh.name = name;
    mesh.frustumCulled = false;   // the vertices are placed in the shader; hidden by distance below instead
    ctx.castShadow(mesh, look.depthMaterial(vopts));
    ctx.addLayer(name, mesh);
    const M = { uni, mesh, cars, at: [0], built: false };   // at: where each car starts in the index
    M.build = (made) => {
      const atlas = makeAtlas(), B = makeBuilder(lin, atlas);
      cars.forEach((d, i) => { B.veh = i; made[d.key](B, d); M.at.push(B.count()); });
      uni.uTex.value = new THREE.CanvasTexture(atlas.cv);
      uni.uTex.value.colorSpace = THREE.NoColorSpace; uni.uTex.value.anisotropy = 4;
      mesh.geometry.copy(B.finish());
      M.built = true;
    };
    return M;
  }
  const MAIN = meshOf(SCC_CARS, 'team_vehicles'), POLICE = meshOf(FLEET, 'patrol_cars');
  MAIN.build(builders);
  let coming = null;
  const police = () => (coming ||= import('./gtpd_cars.js').then((m) => POLICE.build(m.builders)).catch((e) => { coming = null; console.warn('[team_vehicles]', e); }));

  // ---- per-vehicle state
  const saved = ctx.save.get('teamVehicles', null);
  const kept = (cars, list) => new Set((Array.isArray(list) ? list : []).filter((k) => cars.some((d) => d.key === k && !d.npc)));
  const got = kept(SCC_CARS, saved?.got), fleetGot = kept(FLEET, saved?.fleet), has = (d) => (d.fleet ? fleetGot : got).has(d.key);
  const bays = readBays();
  const VS = DEFS.map((d, i) => {
    const ext = [d.len[0], d.len[1]], cr = Math.min(d.hw, 0.95);
    const span = ext[0] + ext[1] - 2 * cr, nc = Math.max(1, Math.ceil(span / (1.3 * cr)) + 1), circles = [];
    for (let k = 0; k < nc; k++) circles.push(nc === 1 ? (ext[0] - ext[1]) / 2 : ext[0] - cr - (span * k) / (nc - 1));
    const M = d.fleet ? POLICE : MAIN;
    return {
      d, M, uni: M.uni, i: M.cars.indexOf(d), H: d.h, pos: new THREE.Vector3(), x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, vf: 0, w: 0, aLong: 0, slip: 0,
      pitch: 0, roll: 0, air: false, steer: 0, spin: 0, thr: 0, brake: 0, bp: 0, bpv: 0, br: 0, brv: 0, bb: 0, bbv: 0, odo: 0,
      occupied: false, wantExit: false, settle: 0, still: 0, exitFrame: -1, enterFrame: -1, bay: bays[i], circles, cr,
      sunT: 0, sunMul: 1, autoT: 12, autoOn: 0, gw: [0, 0, 0, 0],
    };
  });
  const tmp = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), one = new THREE.Vector3(1, 1, 1);
  let drv = null;   // the vehicle being driven

  function readBays() {
    const a = [...(ctx.anchors.sccBays || []), ...(ctx.anchors.gtpdBays || [])], out = [];
    const ALIAS = { wreckracing: 'wreck_conquest', gtm: 'gt_motorsports', baja: 'offroad', kart: 'robojackets' };
    for (let i = 0; i < DEFS.length; i++) {
      const k = ALIAS[DEFS[i].key] || DEFS[i].key;
      const b = a.find((e) => e && e.key === k) || null, p = b && (b.pos || b);
      const x = p ? (Array.isArray(p) ? p[0] : p.x) : NaN, z = p ? (Array.isArray(p) ? p[1] : p.z) : NaN;
      const yaw = b ? (Array.isArray(b) ? b[2] : b.yaw) : NaN;
      out.push(Number.isFinite(x) && Number.isFinite(z) ? [x, z, Number.isFinite(yaw) ? yaw : Math.PI] : BAYS[i] || [-556.15 + 2.7 * (i - NV), -706.5, Math.PI]);   // the GT Police lot (landmarks/gtpd_hq.js)
    }
    return out;
  }

  // ---- pose, ground, parking
  function pose(S) {
    S.pos.set(S.x, S.y, S.z);
    eul.set(S.pitch, -S.yaw, S.roll);
    q.setFromEuler(eul);
    S.uni.uM.value[S.i].compose(S.pos, q, one);
    S.uni.uA.value[S.i].z = S.bp; S.uni.uA.value[S.i].w = S.br;
    S.uni.uS.value[S.i].x = S.bb;
  }
  function ground(S, dt) {
    const d = S.d, fx = Math.sin(S.yaw), fz = -Math.cos(S.yaw), y = S.y + 0.1, hz = d.wb / 2, gw = S.gw;
    for (let i = 0; i < 4; i++) {
      const lx = i % 2 ? d.hx : -d.hx, lf = i < 2 ? hz : -hz;
      const wx = S.x - fz * lx + fx * lf, wz = S.z + fx * lx + fz * lf, g = collide.groundAt(wx, wz, y, 0.45);
      gw[i] = g === ctx.heightAt(wx, wz) && !ctx.area ? g + 0.05 : g;   // road ribbons sit 5 cm above the terrain (ground.js lift; the airport has none)
    }
    const p = Math.atan2(gw[0] + gw[1] - gw[2] - gw[3], 2 * d.wb), r = Math.atan2(gw[1] + gw[3] - gw[0] - gw[2], 4 * d.hx);
    if (!dt) { S.pitch = p; S.roll = r; } else if (!S.air) { const k = 1 - Math.exp(-18 * dt); S.pitch += (p - S.pitch) * k; S.roll += (r - S.roll) * k; }
    S.uni.uS.value[S.i].y = S.air ? -0.05 * (d.h.off ? 2 : 1) : 0;
    return (gw[0] + gw[1] + gw[2] + gw[3]) / 4;
  }
  // A car left in another place than the one you are in (the airport, or the campus from there) stops where it is: the ground
  // and the fence here are not its own.
  const away = (S) => { const t = ctx.area || ctx.terrain; return S.x < t.x0 || S.x > t.xMax || S.z < t.z0 || S.z > t.zMax; };
  function collider(S) {
    const id = `tv:${S.d.key}`, d = S.d, o = (d.len[0] - d.len[1]) / 2;
    collide.remove(id);
    collide.addBox(S.x + Math.sin(S.yaw) * o, S.z - Math.cos(S.yaw) * o, d.hw, (d.len[0] + d.len[1]) / 2, -S.yaw, { top: S.y + d.top, bottom: S.y - 0.3, id, walkable: false });
  }
  function park(S, x, z, yaw, y) {
    S.x = x; S.z = z;
    if (Number.isFinite(yaw)) S.yaw = wrap(yaw);
    S.y = collide.groundAt(x, z, (Number.isFinite(y) ? y : ctx.heightAt(x, z)) + 0.3);
    S.vx = S.vz = S.vy = S.vf = S.w = S.aLong = S.steer = 0;
    S.bp = S.bpv = S.br = S.brv = S.bb = S.bbv = 0;
    S.air = false; S.ax = null;
    ground(S, 0);
    pose(S);
    if (!S.occupied) { collider(S); S.settle = 0; }
  }

  // ---- driving (the Wreck's model, with each car's numbers)
  function push(S) {
    let px = 0, pz = 0;
    const fx = Math.sin(S.yaw), fz = -Math.cos(S.yaw), sp = Math.hypot(S.vx, S.vz), mx = sp > 0.1 ? S.vx / sp : 0, mz = sp > 0.1 ? S.vz / sp : 0, CR = S.cr;
    for (const off of S.circles) {
      const cx = S.x + fx * off, cz = S.z + fz * off;
      const gy = collide.groundAt(cx + mx * CR, cz + mz * CR, S.y + 0.1, 0.45);
      tmp.set(cx, Math.max(S.y, gy) + 0.3, cz);
      let hit = collide.resolve(tmp, CR, Math.max(0.8, S.d.top - 0.3));
      const obs = ctx.wreck?.pushOut ? ctx.wreck : ctx.trees;   // the Wreck's list adds lamps, benches, bins, racks
      if (obs && obs.pushOut(tmp, CR)) hit = true;
      if (!hit) continue;
      const dx = tmp.x - cx, dz = tmp.z - cz;
      S.x += dx; S.z += dz; px += dx; pz += dz;
      S.yaw = wrap(S.yaw + (0.35 * off * (fx * dz - fz * dx)) / (off * off + 0.6));
    }
    const l = Math.hypot(px, pz);
    if (l < 1e-6) return 0;
    const nx = px / l, nz = pz / l, vn = S.vx * nx + S.vz * nz;
    if (vn >= 0) return 0;
    S.vx = (S.vx - 1.25 * vn * nx) * 0.9; S.vz = (S.vz - 1.25 * vn * nz) * 0.9;
    return -vn;
  }
  // An off-road car's two axles, each thrown and caught by the ground on its own: the front leaves a lip with the ramp's climb
  // while the rear still climbs. ax: [yFront, vyFront, yRear, vyRear].
  function axles(S, dt, g) {
    const X = S.ax ||= [S.y, 0, S.y, 0], gw = S.gw, v = Math.abs(S.vf), was = S.air;
    let off = 0, thump = 0;
    for (let i = 0; i < 4; i += 2) {
      const gy = (gw[i] + gw[i + 1]) / 2, y0 = X[i], yb = y0 + X[i + 1] * dt - 0.5 * g * dt * dt;
      if (gy >= yb) {   // on the ground: its climb goes into the axle through the springs
        const climb = clamp((gy - y0) / dt, -12, Math.max(1.5, v * 0.6));
        thump = Math.max(thump, climb - X[i + 1]);
        X[i + 1] = climb < X[i + 1] ? climb : X[i + 1] + (climb - X[i + 1]) * (1 - Math.exp(-dt / 0.05)); X[i] = gy;
      } else { X[i + 1] -= g * dt; X[i] = yb; if (yb - gy > 0.06) off++; }   // the last 6 cm: the springs still hold the wheels down
    }
    const lo = X[0] < X[2] ? 0 : 2, hi = 2 - lo, k = S.d.wb * 0.9;   // one axle over a ledge: the belly catches it at 42 degrees
    if (X[hi] - X[lo] > k) { X[lo] = X[hi] - k; X[lo + 1] = Math.max(X[lo + 1], X[hi + 1]); }
    S.y = (X[0] + X[2]) / 2; S.vy = (X[1] + X[3]) / 2; S.air = off === 2;
    S.pitch = Math.atan2(X[0] - X[2], S.d.wb);
    if (was && !S.air && thump > 2.5) { S.bbv -= thump * 0.5; if (S.occupied) bump(thump * 0.3); }
  }
  function sim(S, dt, drive, autoThr = 0, autoSteer = 0) {
    if (!(dt > 0)) return;
    const d = S.d, F = collide.surface?.(S.x, S.z, S.y), h0 = S.H;   // F: { pull, grip, side, slope, roll, drag } under the car (the Baja course), or null
    const H = F ? (F[d.key] ||= { ...h0, acc: h0.acc * F.pull, pw: h0.pw * F.pull, grip: h0.grip * F.grip, kLat: h0.kLat * F.side, slope: h0.slope * F.slope }) : h0, GR = H.grip, g = H.g || G;
    let fx = Math.sin(S.yaw), fz = -Math.cos(S.yaw), vf = S.vx * fx + S.vz * fz;
    const v = Math.abs(vf), pbrake = !S.occupied && !autoThr;
    let thr = autoThr, steerIn = autoSteer, open = false, hand = false;
    if (drive) {
      const mv = input.move, k = Math.max(Math.abs(mv.x), Math.abs(mv.y)), s = k > 1e-6 ? Math.hypot(mv.x, mv.y) / k : 0;
      thr = mv.y * s; steerIn = mv.x * s; open = input.held('sprint'); hand = input.held('jump');
    }
    if (S.wantExit) { thr = v > 0.3 ? -Math.sign(vf) : 0; hand = false; }
    S.steer += (steerIn * (H.lock / (1 + v / 7.5)) - S.steer) * (1 - Math.exp(-(steerIn ? 8 : 5) * dt));
    let w = (vf * Math.tan(S.steer)) / d.wb;
    const wMax = (GR * 1.25) / Math.max(v, 3);
    if (Math.abs(w) > wMax) w = Math.sign(w) * wMax;
    if (hand && v > 3) w *= H.handYaw;
    const over = (v * Math.abs(w)) / GR;
    let kLat = over > 1 ? H.kLat / (over * over) : H.kLat;
    if (hand) kLat = Math.min(kLat, H.hand);
    if (S.air) { w *= 0.3; kLat = 0.3; }
    S.w = w;
    S.yaw = wrap(S.yaw + w * dt);
    const vmax = (open ? H.vo : H.vc) * S.sunMul;
    let a = 0, braking = false;
    if (!S.air) {
      if (thr > 0.05 && vf > -0.3 && vf < vmax * thr) a = pull(H, v, vmax * thr);
      else if (thr < -0.05 && vf < 0.3 && vf > 5 * thr) a = -3.4 * Math.pow(1 - vf / (5 * thr), 0.7);
      else {
        if (thr * vf < 0 && Math.abs(thr) > 0.05) { a = -Math.sign(vf) * H.brake * Math.abs(thr); braking = true; }
        a -= Math.sign(vf) * H.eb;
        if (H.regen && Math.abs(thr) <= 0.05 && v > 0.2) { a -= Math.sign(vf) * H.regen; braking = true; }   // one-pedal driving
      }
      if (hand || pbrake) { a -= Math.sign(vf) * (pbrake ? 8 : 5); braking = braking || v > 0.5; }
      a -= Math.sign(vf) * drag(H, vf);
      if (F) a -= Math.sign(vf) * Math.min(v / dt, F.roll + F.drag * v);   // mud and loose dirt hold the wheels
      if (vf > vmax) a -= Math.min(2, (vf - vmax) * 1.2);   // Shift let go: it eases down to town speed
      a -= 9.8 * Math.sin(S.pitch) * (pbrake && v < 0.5 ? 0 : H.slope);
      if (v > 4 && over > 0.8) a -= Math.sign(vf) * 2.5 * (over - 0.8);
    }
    fx = Math.sin(S.yaw); fz = -Math.cos(S.yaw);
    vf = S.vx * fx + S.vz * fz;
    let vr = S.vx * -fz + S.vz * fx;
    const vf0 = vf, idle = Math.abs(thr) <= 0.05;
    vf += a * dt;
    if ((idle || braking) && (vf0 * vf < 0 || (idle && Math.abs(vf) < 0.04))) vf = 0;
    vr *= Math.exp(-kLat * dt);
    S.vx = fx * vf - fz * vr; S.vz = fz * vf + fx * vr;
    S.aLong += ((vf - vf0) / dt - S.aLong) * (1 - Math.exp(-10 * dt));
    S.thr = thr; S.brake = braking ? 1 : 0;
    S.slip = Math.abs(vr) / Math.max(Math.abs(vf), 2);
    const n = Math.min(8, Math.ceil((Math.hypot(S.vx, S.vz) * dt) / 0.3) || 1);
    let impact = 0;
    for (let i = 0; i < n; i++) { S.x += (S.vx * dt) / n; S.z += (S.vz * dt) / n; impact = Math.max(impact, push(S)); }
    if (impact > 1.2 && S.occupied) bump(impact);
    S.vf = S.vx * Math.sin(S.yaw) - S.vz * Math.cos(S.yaw);
    // vertical: hug the road, fly off ledges, land with a thump (the Baja floats longer and soaks it up)
    const h = ground(S, dt), up = h - S.y;
    const ax = H.off && collide.surface;   // only while the Baja course lies there: everywhere else the car drives as before
    if (ax) axles(S, dt, g); else S.ax = null;
    if (!ax && !S.air) {
      if (up > -(0.05 + Math.abs(S.vf) * dt * 0.35)) {
        if (up > 0.04) S.bb -= up * 0.6;
        S.vy = up > 0.05 ? 0 : clamp(up / dt, -12, 1.5);
        S.y = h;
      } else S.air = true;
    }
    if (!ax && S.air) {
      const yb = S.y + S.vy * dt - 0.5 * g * dt * dt;
      if (h >= yb - 0.005) {
        if (S.vy < -2.5) { S.bbv += S.vy * (H.off ? 0.5 : 0.3); if (S.occupied) bump(-S.vy * (H.off ? 0.3 : 0.6)); }
        S.y = h; S.vy = 0; S.air = false;
      } else { S.vy -= g * dt; S.y = yb; }
    }
    const t = ctx.area || ctx.terrain;   // (the area you are in: the airport's fence)
    if (!Number.isFinite(S.x + S.y + S.z + S.yaw + S.vx + S.vz)) { const h = ctx.area?.home; park(S, ...(h ? [h.x, h.z, h.yaw] : S.bay)); return; }
    const cx = clamp(S.x, t.x0 + 20, t.xMax - 20), cz = clamp(S.z, t.z0 + 20, t.zMax - 20);
    if (cx !== S.x || cz !== S.z) { S.x = cx; S.z = cz; S.vx = S.vz = 0; }
    // body on its springs
    const k = H.susp, tp = clamp(S.aLong * 0.008, -0.06, 0.05), tr = clamp(S.vf * S.w * 0.005 * (100 / k), -0.09, 0.09);
    S.bpv += ((tp - S.bp) * k * 0.8 - S.bpv * Math.sqrt(k) * 0.9) * dt; S.bp += S.bpv * dt;
    S.brv += ((tr - S.br) * k * 0.8 - S.brv * Math.sqrt(k) * 0.8) * dt; S.br += S.brv * dt;
    const vv = Math.abs(S.vf);
    S.odo += vv * dt;
    S.bbv += Math.sin(S.odo * 0.6) * Math.sin(S.odo * 0.23 + 2) * Math.min(vv, 14) * (H.off ? 0.5 : 0.1) * dt;
    S.bbv += (-S.bb * k - S.bbv * Math.sqrt(k) * (H.off ? 0.5 : 0.8)) * dt; S.bb += S.bbv * dt;
    S.spin = (S.spin - (S.vf / d.rw) * dt) % (Math.PI * 2);
    S.uni.uA.value[S.i].x = S.spin; S.uni.uA.value[S.i].y = -S.steer;
    pose(S);
  }

  // ---- sound: one voice for the car being driven
  let eng = null;
  function engineStart(S) {
    const ac = au.ac;
    if (!ac || eng) return;
    const s = S.d.snd, o = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
    o.type = s.wave; o.frequency.value = s.f0;
    lp.type = 'lowpass'; lp.frequency.value = s.lp; lp.Q.value = 1.2;
    let tail = lp;
    if (s.peak) { const pk = ac.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = s.peak; pk.Q.value = 1.3; pk.gain.value = 9; lp.connect(pk); tail = pk; }
    o.connect(lp); tail.connect(g).connect(au.out);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(s.gain, t + 0.4);
    o.start(t);
    eng = { o, lp, g, s };
  }
  function engineStop() {
    if (!eng) return;
    const t = au.ac.currentTime;
    eng.g.gain.setTargetAtTime(0, t, 0.08);
    eng.o.stop(t + 0.5);
    eng = null;
  }
  function engineTick(S) {
    if (!au.ac) return;
    if (!eng) { if (S && ctx.state === 'play') engineStart(S); return; }
    const s = eng.s, t = au.ac.currentTime, H = S.H, v = Math.abs(S.vf), load = Math.max(0, S.thr);
    let fr;
    if (s.gears > 1) {   // stepped gearbox: the note climbs through each gear and drops on the shift
      const span = H.vo / s.gears, gi = Math.min(s.gears - 1, Math.floor(v / span));
      fr = (0.3 + 0.7 * ((v - gi * span) / span)) * (0.75 + 0.25 * (gi / (s.gears - 1)));
    } else fr = v / H.vo;
    const f = (s.f0 + (s.f1 - s.f0) * clamp(fr, 0, 1)) * (1 + (Math.random() - 0.5) * (s.wave === 'sine' ? 0 : 0.04));
    eng.o.frequency.setTargetAtTime(f, t, 0.05);
    eng.lp.frequency.setTargetAtTime(s.lp * (0.6 + 0.8 * load), t, 0.08);
    eng.g.gain.setTargetAtTime(ctx.state === 'play' ? s.gain * (0.55 + 0.6 * load + 0.3 * fr) : 0, t, 0.08);
  }
  function horn(S) {
    if (S.d.fleet) {   // a short chirp and 3 s of blue lights, for fun only
      blueT = 3;
      for (const [t, f, f1] of [[0, 650, 1300], [0.22, 1300, 700]]) au.tone({ type: 'sawtooth', f, f1, dur: 0.2, gain: 0.03, attack: 0.01, at: t });
      return;
    }
    au.tone({ type: 'square', f: 520, dur: 0.22, gain: 0.05, attack: 0.005 });
    au.tone({ type: 'square', f: 420, dur: 0.22, gain: 0.04, attack: 0.005 });
  }
  function bump(k) {
    au.noise({ dur: 0.16, gain: Math.min(0.25, 0.03 * k), filter: 'lowpass', f: 260, q: 0.8, attack: 0.004 });
    au.tone({ type: 'square', f: 90, f1: 40, dur: 0.12, gain: Math.min(0.06, 0.01 * k), attack: 0.003 });
  }
  const door = () => au.noise({ dur: 0.08, gain: 0.08, filter: 'lowpass', f: 700, q: 0.7, attack: 0.003 });

  // ---- garage: collect, summon (the hotbar lives in ui.js)
  const save = () => ctx.save.set('teamVehicles', { got: [...got], fleet: [...fleetGot] });
  function collect(S) {
    const d = S.d;
    if (has(d)) return;
    (d.fleet ? fleetGot : got).add(d.key); save();
    ctx.ui.banner(d.team, `${d.name}${d.num ? ` #${d.num}` : ''} · in your garage${d.fleet ? '' : ` (${got.size}/${NV})`}`, 2600);
    ctx.ui.toast(got.size === NV && !d.fleet ? 'Every SCC vehicle collected!' : 'Summon it any time from the hotbar or inventory', 2600);
    au.tone({ type: 'triangle', f: 660, f1: 990, dur: 0.25, gain: 0.05, attack: 0.01 });
    ctx.interact.remove(`tv:${d.key}`); addPrompt(S);    // refresh the prompt's label
    ctx.emit('teamVehicles:collect', { key: d.key, count: got.size });
  }
  const busy = (key) => ctx.activity && !ctx.activity.allow?.includes(`veh:${key}`);   // the autocross lets you swap cars
  function enter(S) {
    if (busy(S.d.key)) { ctx.ui.toast(ctx.activity.why || `Finish ${ctx.activity.name} first`); return; }
    if (A.mode !== 'walk' && A.mode !== 'rocket-bike') { ctx.ui.toast('Leave your current vehicle first.'); return; }
    A.setMode(`veh:${S.d.key}`);
  }
  function pick(key) {
    const S = VS.find((s) => s.d.key === key);
    if (!S || S.d.npc) return;
    if (!has(S.d)) { ctx.ui.toast(S.d.fleet ? 'Collect it at the GT Police lot, 10th Street and Hemphill Avenue, first.' : 'Collect it at the Student Competition Center on 14th St first.'); return; }
    if (A.mode === `veh:${key}`) return;
    if (busy(key)) { ctx.ui.toast(ctx.activity.why || `Finish ${ctx.activity.name} first`); return; }
    if (A.mode.startsWith('veh:')) A.setMode('walk');
    if (A.mode !== 'walk' && A.mode !== 'rocket-bike') { ctx.ui.toast(A.mode !== 'buzz' ? 'Leave your current vehicle first.' : 'Pick Walk in the hotbar to land first.'); return; }
    if (Math.hypot(S.x - A.pos.x, S.z - A.pos.z) > 6) {   // summon: it rolls up where you stand
      collide.remove(`tv:${key}`);
      park(S, A.pos.x, A.pos.z, A.yaw, A.pos.y);
      collide.remove(`tv:${key}`);
      ctx.ui.toast(`${S.d.team} ${S.d.short} summoned`, 1600);
    }
    A.setMode(`veh:${key}`);
  }
  function addPrompt(S) {
    const d = S.d;
    ctx.interact.add({
      id: `tv:${d.key}`, pos: S.pos, r: Math.max(3, d.len[0] + 1.6),
      label: has(d) ? `Drive the ${d.team} ${d.short}` : `Collect: ${d.team} ${d.name}`,
      when: () => !S.occupied && (A.mode === 'walk' || A.mode === 'rocket-bike') && ctx.frame !== S.exitFrame,
      use: () => (has(d) ? enter(S) : collect(S)),
    });
  }

  // ---- avatar modes and exits
  const EXITS = [[-1, 0.2], [1, 0.2], [-1, -0.9], [1, -0.9], [0, 1], [0, -1]];
  function exitSpot(S, out, force) {
    const fx = Math.sin(S.yaw), fz = -Math.cos(S.yaw), d = S.d;
    let best = Infinity, bx = S.x, bz = S.z;
    for (let pass = 0; pass < 2; pass++) {
      for (const [sx, sf] of EXITS) {
        const lx = sx * (d.hw + 0.6), lz = sf > 0.5 ? d.len[1] + 0.8 : sf < -0.5 ? -(d.len[0] + 0.8) : sf;
        const x = S.x - fz * lx - fx * lz, z = S.z + fx * lx - fz * lz, gy = collide.groundAt(x, z, S.y + 0.6), dy = Math.abs(gy - S.y);
        if (dy < best) { best = dy; bx = x; bz = z; }
        if (dy > 0.45 || (!pass && collide.segmentHit(S.x, S.y + 0.5, S.z, x, S.y + 0.5, z) < 1)) continue;
        out.set(x, gy, z);
        if (!collide.resolve(out, 0.36, 1.7) || pass) return true;
      }
    }
    if (force) { out.set(bx, collide.groundAt(bx, bz, S.y + 0.6), bz); collide.resolve(out, 0.36, 1.7); }
    return false;
  }
  const exitP = new THREE.Vector3(), drvPos = new THREE.Vector3();
  function getOut() {
    const S = drv;
    if (!S) return;
    if (Math.abs(S.vf) >= 1.2) {
      S.wantExit = !S.wantExit;
      ctx.ui.toast(S.wantExit ? `Pulling over… (${ctx.isTouch ? 'EXIT' : 'Q'} to cancel)` : 'Carry on', 1500);
    } else if (exitSpot(S, exitP)) A.setMode('walk');
    else ctx.ui.toast('No room to get out here', 1500);
  }
  const BUTTONS = [{ action: 'forward', label: 'GAS' }, { action: 'back', label: 'BRAKE' }, { action: 'horn', label: 'HORN' }, { action: 'jump', label: 'DRIFT' }, { action: 'sprint', label: 'BOOST' }];
  const told = new Set(ctx.save.get('teamVehicles:told', []) || []);
  let panelT = 0, audioT = 0, blueT = 0;   // blueT: s left of the patrol car's blue lights (its horn)
  for (const S of VS) {
    const d = S.d;
    park(S, S.bay[0], S.bay[1], S.bay[2]);
    if (d.npc) continue;
    A.modes.set(`veh:${d.key}`, {
      label: d.short,
      enter() {
        drv = S; S.occupied = true; S.wantExit = false; S.enterFrame = ctx.frame; S.still = 0; S.settle = 0;
        collide.remove(`tv:${d.key}`);
        A.pos.set(S.x, S.y, S.z); A.yaw = S.yaw; A.camYaw = S.yaw; A.camPitch = -0.18; A.vel.set(0, 0, 0);
        Object.assign(A.cam, { dist: d.cam[0], height: d.cam[1], fov: 58, shoulder: 0, follow: true });
        if (d.fleet) police();
        S.uni.uDrv.value = S.i;
        ctx.emit('ui:buttons', { owner: 'tv', buttons: BUTTONS });
        door(); engineStart(S);
        if (!told.has(d.key)) { told.add(d.key); ctx.save.set('teamVehicles:told', [...told]); ctx.ui.banner(`${d.team}`, d.sub, 1800); }
      },
      exit() {
        S.occupied = false; S.wantExit = false; S.exitFrame = ctx.frame; S.settle = 1.5;
        exitSpot(S, A.pos, true);
        A.yaw = S.yaw; A.vel.set(0, 0, 0);
        S.uni.uDrv.value = -1; S.uni.uBrake.value = 0; S.uni.uLights.value = 0;
        ctx.emit('ui:buttons', { owner: 'tv', buttons: [] });
        ctx.ui.panel('tv', null);
        engineStop(); door();
        drv = null;
      },
      update(dt) {
        if (input.pressed('reset')) {
          if (ctx.activity?.reset) ctx.activity.reset();
          else { park(S, S.bay[0], S.bay[1], S.bay[2]); ctx.ui.toast(d.fleet ? 'Back at the GT Police lot' : 'Back at the Student Competition Center'); }
        }
        if (input.pressed('horn')) horn(S);
        if (S.H.sun && (S.sunT -= dt) <= 0) {   // the solar car picks up a little speed in open sun
          S.sunT = 0.5;
          const sd = ctx.U.uSunDirSky.value, lit = sd.y > 0.08 && collide.segmentHit(S.x, S.y + 1.3, S.z, S.x + sd.x * 60, S.y + 1.3 + sd.y * 60, S.z + sd.z * 60) >= 1;
          S.sunMul = lit ? S.H.sun : 1;
        }
        sim(S, dt, true);
        S.still = Math.abs(S.vf) < 0.3 ? S.still + dt : 0;
        if (S.wantExit && Math.abs(S.vf) < 1.2) { S.wantExit = false; getOut(); if (!S.occupied) return; }
        A.pos.set(S.x, S.y, S.z); A.yaw = S.yaw; A.vel.set(S.vx, 0, S.vz); A.grounded = !S.air;
        const k = smooth(6, S.H.vo, Math.abs(S.vf));
        A.cam.dist = d.cam[0] + 1.4 * k; A.cam.height = d.cam[1]; A.cam.fov = 58 + 13 * k; A.cam.shoulder = 0; A.cam.follow = true;
        drvPos.copy(S.pos);
      },
    });
    addPrompt(S);
    leave({ pos: S.pos, home: { x: S.bay[0], z: S.bay[1] }, out: () => !S.occupied && !S.settle && !(S.autoOn > 0) && Math.hypot(S.x - S.bay[0], S.z - S.bay[1]) > 2, back: () => park(S, S.bay[0], S.bay[1], S.bay[2]) });
  }
  // While driving, these are always the nearest prompts (Q never reaches one outside): 'Get out' once stopped, a hidden one
  // that pulls over at speed.
  const standing = () => !!drv && drv.still > 1.5 && ctx.frame !== drv.enterFrame;
  ctx.interact.add({ id: 'tv:exit', pos: drvPos, r: 4, out: true, label: 'Get out', when: () => standing() && !ctx.teamVehicles.noExit, use: getOut });
  ctx.interact.add({ id: 'tv:stop', pos: drvPos, r: 4, out: true, label: '', when: () => !!drv && !standing() && ctx.frame !== drv.enterFrame && !ctx.teamVehicles.noExit, use: getOut });
  ctx.on('teleport', () => { if (drv) { park(drv, A.pos.x, A.pos.z, A.yaw, A.pos.y); drvPos.copy(drv.pos); } });
  if (!ctx.markers.has('scc')) ctx.markers.set('scc', { x: SCC.x, z: SCC.z, label: 'Student Competition Center', color: '#B3A369', kind: 'pin', range: 600 });

  ctx.teamVehicles = {
    list: SCC_CARS, got, fleet: FLEET.filter((d) => !d.npc), fleetGot, pick, collect: (key) => { const S = VS.find((s) => s.d.key === key); if (S && !S.d.npc) collect(S); },
    state: (key) => VS.find((s) => s.d.key === key), get tris() { return [MAIN, POLICE].flatMap((M) => M.at.slice(1).map((n, i) => n - M.at[i])); }, noExit: false,
    get blue() { return blueT > 0 && !!drv?.d.fleet; },   // the player's own patrol car has its blue lights on
    home(x, z, r) { for (const S of VS) if (!S.occupied && Math.hypot(S.x - x, S.z - z) < r) { S.autoOn = 0; park(S, ...S.bay); } },
    set mud(k) { MAIN.uni.uMud.value = k; },   // 0-1: mud on the Baja
    set gold(on) { MAIN.uni.uPlate.value = on ? 1 : 0; },
    // One car for other players (multiplayer): its slice of the shared index buffer, placed by its Object3D (uM = identity).
    makeVisual(key) {
      const d = DEFS.find((e) => e.key === key);
      if (!d) return null;
      const M = d.fleet ? POLICE : MAIN, i = M.cars.indexOf(d), g = new THREE.BufferGeometry(), m = M.mesh.material.clone(), all = (w) => ({ value: Array.from({ length: NV }, w) });
      const fill = () => {
        for (const [name, attr] of Object.entries(M.mesh.geometry.attributes)) g.setAttribute(name, attr);
        g.setIndex(M.mesh.geometry.index);
        g.boundingBox = M.mesh.geometry.boundingBox; g.boundingSphere = M.mesh.geometry.boundingSphere;   // all the cars' (local) bounds; the arrays may be gone (freeArrays) and null bounds would be worked out from them
        g.setDrawRange(M.at[i] * 3, (M.at[i + 1] - M.at[i]) * 3);
      };
      if (M.built) fill(); else police().then(() => M.built && fill());   // a patrol car stays empty until its body is here
      m.uniforms = { ...M.mesh.material.uniforms, uM: all(() => new THREE.Matrix4()), uA: all(() => new THREE.Vector4(0, 0, 0, 0)),
        uS: all(() => new THREE.Vector4()), uDrv: { value: -1 }, uLights: { value: 0 }, uBrake: { value: 0 }, uPlate: { value: 0 }, uBlue: { value: 0 }, uFlash: { value: 1 } };
      const o = new THREE.Mesh(g, m);
      const u = m.uniforms;
      u.uDrv.value = i;   // its lamps work
      Object.assign(o.userData, { tagY: d.top + 0.4, base: [d.wb / 2, d.hx], size: [d.hw, (d.len[0] + d.len[1]) / 2], animate(dt, r) {   // tagY: the shared bounding box spans all cars of the mesh
        const a = u.uA.value[i];
        a.x = (a.x - (r.v / d.rw) * dt) % (Math.PI * 2); a.y = -r.steer(d.wb);
        u.uLights.value = r.night; u.uBrake.value = r.brake;
        if (d.fleet) { u.uBlue.value = r.blue ? 1 : 0; u.uFlash.value = ctx.ui.reducedMotion ? 0 : 1; }
      } });
      return o;
    },
    getOut: () => { if (drv && !drv.wantExit) getOut(); },   // pull over (at speed) or step out
  };

  return {
    update(dt) {
      // hide everything when no car is near the camera (the shader places them, so three cannot cull them)
      const cp = ctx.camera.position;
      const near = (M, r) => VS.some((S) => S.M === M && (S.x - cp.x) ** 2 + (S.z - cp.z) ** 2 < r * r);
      MAIN.mesh.visible = near(MAIN, 900);
      const here = near(POLICE, 300);
      if (here && ctx.state === 'play') police();
      POLICE.mesh.visible = here && POLICE.built;
      if ((audioT -= dt) <= 0) { audioT = 1 / 15; engineTick(drv); }
      if (ctx.state !== 'play') return;
      for (const S of VS) {
        if (S.occupied) continue;
        // the kart's gag: left alone near you, it drives itself a little loop
        if (S.H.auto && got.has(S.d.key)) {
          const dp = Math.hypot(A.pos.x - S.x, A.pos.z - S.z);
          if (S.autoOn > 0 && !away(S)) {
            S.autoOn -= dt;
            sim(S, dt, false, S.autoOn > 0.6 ? 0.3 : 0, 1);
            if (S.autoOn <= 0) { S.settle = 1; S.autoT = 15; }
            continue;
          }
          if (dp > 4 && dp < 25 && A.mode === 'walk' && !S.settle && (S.autoT -= dt) <= 0) { S.autoOn = 6.5; collide.remove(`tv:${S.d.key}`); continue; }
        }
        if (S.settle > 0 || Math.abs(S.vf) > 0.05) {
          if (away(S)) S.settle = S.autoOn = S.vx = S.vz = S.vf = 0; else { sim(S, dt, false); S.settle -= dt; }
          if (S.settle <= 0 && Math.abs(S.vf) <= 0.05) { S.settle = 0; collider(S); }
        }
      }
      if (drv) {
        const S = drv;
        const u = S.uni;
        u.uLights.value += ((ctx.U.uNight.value > 0.2 ? 1 : 0) - u.uLights.value) * (1 - Math.exp(-6 * dt));
        u.uBrake.value += ((S.brake ? 1 : 0) - u.uBrake.value) * (1 - Math.exp(-14 * dt));
        if (S.d.fleet) { u.uBlue.value = (blueT -= dt) > 0 ? 1 : 0; u.uFlash.value = ctx.ui.reducedMotion ? 0 : 1; }
        if ((panelT -= dt) <= 0) {
          panelT = 0.25;
          ctx.ui.panel('tv', `<div class="rb-k">${S.d.team}</div><b style="font-size:20px">${Math.round(Math.abs(S.vf) * 2.237)}</b> mph · ${S.d.short}${S.sunMul > 1 ? ' · ☀ sun boost' : ''}`, 'rb-veh');
        }
      }
    },
  };
}
