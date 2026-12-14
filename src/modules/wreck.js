// The Ramblin' Wreck: Georgia Tech's 1930 Ford Model A Sport Coupe, parked at its home and drivable
// (DESIGN.md mechanic 1; proportions, colours and fittings from research/wreck.md).
//
// Draw calls: the car is ONE mesh with one material (plus its shadow pass). The wheels spin and steer, the body
// rides its springs and the two pennants flutter in the vertex shader, driven by a handful of uniforms. A second,
// world-space mesh holds the night headlamp beam on the ground, the lamp glows and puffs of exhaust and tyre dust in
// one premultiplied-blend call (additive light, alpha smoke); it is hidden whenever there is nothing to draw.
// No logos: the doors say TECH in plain block letters, the spare cover carries a blank shield, the pennants are plain.
//
//   ctx.wreck = { object, pos (live Vector3, ground under the axle midpoint), yaw, speed (m/s, signed), occupied,
//                 park(pos, yaw), pushOut(p, r) -> hit (trunks and street furniture, for the other vehicles) }
//   avatar mode 'wreck' (label 'Wreck'); event 'wreck:horn' { x, z } whenever the klaxon sounds.
import * as THREE from 'three';
import { drag, pull } from '../core/motion.js';
import { leave } from '../core/reap.js';

const WB = 2.63, TRACK = 1.42, RW = 0.36, HX = 0.71, HZ = 1.315;   // wheelbase, track, wheel radius, hub x / z (m)
// A 1930 Model A (40 hp, about 1,150 kg with two aboard): 0-30 mph in about 8 s and 58 mph flat out, as in Motor Trend's old
// test of one; drum brakes and narrow tyres. SHIFT: the time a change through the sliding-gear box takes off the throttle.
const V_CRUISE = 14, V_OPEN = 26, V_REV = 4;                       // top speeds (m/s): normal, "open it up", reverse
const CAR = { acc: 2.6, pw: 21, cd: 0.0009 }, SHIFT = 0.7;         // src/core/motion.js
const ACC_REV = 2, BRAKE = 6, GRIP = 7, G = 14;                    // m/s²
// Collision body: circles along the axis (centre offsets ahead of the axle midpoint, radius).
// ponytail: three circles, not an oriented box, so a corner can graze a wall by ~10 cm; sweep an OBB if that shows.
const CIRCLES = [0.95, -0.15, -1.25], CR = 0.83;
const BOX_HW = 0.86, BOX_NOSE = 1.77, BOX_TAIL = 2.03;              // body outline from the axle midpoint (m)
const TRUNK = 0.3, TCELL = 16, RIB = 0.05;                          // trunk radius, obstacle grid cell, road ribbon lift (m)
// Solid street furniture from ctx.trees.props: [kind, radius, half spacing of two circles along its length (0: one)].
const FURNITURE = [['lamp', 0.2, 0], ['banner', 0.2, 0], ['street', 0.2, 0], ['tear', 0.2, 0], ['kiosk', 0.45, 0], ['bin', 0.3, 0], ['bench', 0.3, 0.55], ['bikes', 0.35, 0.6]];
const GEARS = [3.11, 1.77, 1.0], GEAR_NAME = ['1st', '2nd', '3rd'];
const NP = 24;                                                      // exhaust / dust puffs
// Fallback homes [x, z, yaw] while no wreckHome anchor exists: the turntable inside the Reck Garage's east door
// (research/wreck.md "Game anchors"), or, while a solid stand-in block fills the garage, alongside its east wall
// facing south: the research's east apron has a tree trunk dead ahead and no room for the chase camera behind.
const HOME_TURNTABLE = [-55.0, 133.0, Math.PI / 2], HOME_APRON = [-46.8, 131.5, Math.PI];
const PAINT = 0, GLASS = 1, HEAD = 2, TAIL = 3, CHROME = 4, MESH = 5, MATTE = 6, FLAG = 7;
const COL = {
  gold: '#C4A15E', goldDk: '#7A5E2E', white: '#F2F1EC', fabric: '#ECE8DF', chrome: '#C9CED2', glass: '#2A3238',
  black: '#1A1A1A', tyre: '#1D1D1D', wall: '#EEEDE6', wire: '#B38D4E', mesh: '#2A2A2A', lens: '#D9DEE2',
  tail: '#C4302B', blue: '#1F3F8F', brass: '#C29A3A', cover: '#6B4A2E', shield: '#4E3220', cream: '#E8DCC0',
  pennant: '#D3921F', rubber: '#3A3A38', letter: '#FFFFFF', outline: '#151515',
};
const BUTTONS = [{ action: 'forward', label: 'GAS' }, { action: 'back', label: 'BRAKE' }, { action: 'horn', label: 'HORN' }, { action: 'jump', label: 'DRIFT' }];
const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- shaders
const CAR_VPARS = /* glsl */ `
attribute vec4 aK;          // part (0 body, 1-4 wheels FL FR RL RR, 5-6 pennants), finish, pennant u / v
uniform mat3 uBody;         // body pitch / roll on its springs (about a pivot 0.75 m up)
uniform vec3 uBodyOff;      // body bob
uniform vec4 uWheel;        // spin, steer (radians)
uniform vec4 uWheelY;       // per-wheel suspension travel
uniform vec4 uFlag;         // phase, airspeed 0..1, sideways swing
varying vec4 vK;
varying vec3 vLocal;
`;
const CAR_VMAIN = /* glsl */ `
vK = aK;
vLocal = transformed;
if (aK.x > 0.5 && aK.x < 4.5) {
  int wi = int(aK.x + 0.5) - 1;
  vec3 hub = vec3((wi == 0 || wi == 2) ? -${HX} : ${HX}, ${RW}, wi < 2 ? -${HZ} : ${HZ});
  vec3 p = transformed - hub, q = objectNormal;
  float ca = cos(uWheel.x), sa = sin(uWheel.x);
  p = vec3(p.x, ca * p.y - sa * p.z, sa * p.y + ca * p.z);
  q = vec3(q.x, ca * q.y - sa * q.z, sa * q.y + ca * q.z);
  if (wi < 2) {
    float cs = cos(uWheel.y), ss = sin(uWheel.y);
    p = vec3(cs * p.x + ss * p.z, p.y, cs * p.z - ss * p.x);
    q = vec3(cs * q.x + ss * q.z, q.y, cs * q.z - ss * q.x);
  }
  transformed = p + hub + vec3(0.0, uWheelY[wi], 0.0);
  objectNormal = q;
} else {
  if (aK.x > 4.5) {
    float u = aK.z, s = u * 0.85, sp = uFlag.y;
    float dr = mix(0.9, 0.08, sp);
    float ph = 7.5 * s - uFlag.x;
    float amp = mix(0.03, 0.09, sp) * pow(u, 1.25);
    float w = amp * sin(ph) + uFlag.z * s;
    float dw = amp * 7.5 * cos(ph) + uFlag.z;
    transformed = vec3(transformed.x + w, transformed.y - s * sin(dr) + 0.03 * u * sp * sin(ph * 0.6 + 1.7), transformed.z - s + s * cos(dr));
    objectNormal = normalize(vec3(objectNormal.x, 0.0, -objectNormal.x * dw));
  }
  transformed = uBody * (transformed - vec3(0.0, 0.75, 0.0)) + vec3(0.0, 0.75, 0.0) + uBodyOff;
  objectNormal = uBody * objectNormal;
}
`;
const CAR_FPARS = /* glsl */ `
varying vec4 vK;
varying vec3 vLocal;
uniform float uLights;
uniform float uBrake;
uniform float uPrize;
`;
const CAR_FMAIN = /* glsl */ `
float m = floor(vK.y + 0.5);
vec3 V = normalize(uCamPos - vWorld);
vec3 R = reflect(-V, n);
float fres = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 4.0);
float day = smoothstep(-0.04, 0.1, uSunDirSky.y);
vec3 sky = mix(uHorizon, uSkyMid, clamp(R.y * 1.4 + 0.2, 0.0, 1.0)) * (1.0 - 0.75 * uNight);
float glint = pow(max(dot(R, uSunDir), 0.0), 40.0) * day;
if (glint > 0.003) glint *= sunShadow(vWorld, n);   // the extra shadow taps only where a glint can show
vec2 gq = vLocal.xy * 34.0;
float gm = max(abs(fract(gq.x + gq.y) - 0.5), abs(fract(gq.x - gq.y) - 0.5));
float wire = mix(smoothstep(0.36, 0.42, gm), 0.3, smoothstep(0.2, 0.5, fwidth(gq.x)));
float lz = (vLocal.z + 0.80) / 0.0285, lf = fract(lz);
float louv = step(-0.80, vLocal.z) * step(vLocal.z, -0.36) * step(0.79, vLocal.y) * step(vLocal.y, 1.02)
  * step(0.3, abs(vLocal.x)) * (1.0 - smoothstep(0.35, 0.7, fwidth(lz)));
if (m < 0.5) {                       // paint; the hood's sides carry their louvres
  albedo *= 1.0 - louv * (0.55 * (smoothstep(0.5, 0.6, lf) - smoothstep(0.85, 0.95, lf)) - 0.25 * (smoothstep(0.38, 0.45, lf) - smoothstep(0.45, 0.52, lf)));
  emissive += sky * fres * 0.12 + uSunColor * glint * 0.3;
} else if (m < 1.5) {                // glass
  emissive += sky * (0.09 + 0.6 * fres) + uSunColor * glint * 1.5;
} else if (m < 2.5) {                // headlamp and cowl lamp lenses: by day clear glass over a silvered bowl (dark bulb
  bool cowl = abs(vLocal.x) > 0.6;   // in the middle, faint rings, a window highlight on the glass), lit at night
  vec2 ld = (vLocal.xy - vec2(sign(vLocal.x) * (cowl ? 0.705 : 0.40), cowl ? 1.13 : 0.98)) / (cowl ? 0.042 : 0.133);
  float lr = length(ld);
  float bowl = mix(0.2, 1.0, smoothstep(0.1, 0.9, lr)) + 0.12 * cos(lr * 31.4) * (1.0 - smoothstep(0.05, 0.1, fwidth(lr)));
  float hl = 1.0 - smoothstep(0.0, 0.32, length(ld - vec2(-0.3, 0.36)));
  albedo *= 0.3;
  emissive += (sky * (0.25 + 0.65 * bowl + 0.4 * fres) + vec3(0.7) * hl * day) * (1.0 - uLights) + uSunColor * glint * 1.5
    + vec3(1.0, 0.86, 0.6) * (0.05 + 2.4 * uLights);
} else if (m < 3.5) {                // tail lamps
  emissive += vec3(1.0, 0.1, 0.05) * (0.08 + 0.9 * uLights + 1.4 * uBrake);
} else if (m < 4.5) {                // chrome
  albedo *= 0.45;
  emissive += sky * (0.3 + 0.55 * fres) + uSunColor * glint * 2.0;
} else if (m < 5.5) {                // stone guard mesh in front of the radiator
  albedo = mix(albedo, vec3(0.45), wire);
} else if (m > 6.5) {                // pennants; the parade's prize pair: white at the hoist, bright gold beyond
  if (uPrize > 0.5) { albedo = vK.z < 0.3 ? vec3(0.85) : vec3(0.83, 0.40, 0.0); emissive = albedo * 0.3; }
}
shadeK *= mix(0.62, 1.0, smoothstep(0.1, 0.55, vLocal.y)) * (1.0 - 0.3 * max(-n.y, 0.0));
`;
const FX_VPARS = /* glsl */ `
attribute vec4 aE;          // kind (0 beam, 1 head glow, 2 tail glow, 3 puff), puff index, corner
uniform mat4 uCarMat;
uniform vec4 uPuff[${NP}];  // xyz, age 0..1 (+2 for dust, < 0 unused)
varying vec4 vE;
varying vec2 vL;
`;
const FX_VWORLD = /* glsl */ `
vE = aE; vL = position.xz;
vec3 cR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
vec3 cU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
if (aE.x < 0.5) {
  wp = uCarMat * vec4(position, 1.0);
} else if (aE.x < 2.5) {
  vec3 c = (uCarMat * vec4(position, 1.0)).xyz, tc = normalize(cameraPosition - c);
  vec3 fw = normalize(mat3(uCarMat) * vec3(0.0, 0.0, aE.x < 1.5 ? -1.0 : 1.0));
  vE.y = smoothstep(-0.2, 0.5, dot(fw, tc));
  wp = vec4(c + tc * 0.3 + (cR * aE.z + cU * aE.w) * (aE.x < 1.5 ? 0.55 : 0.3), 1.0);
} else {
  vec4 p = uPuff[int(aE.y + 0.5)];
  float kind = p.w >= 2.0 ? 1.0 : 0.0, age = p.w - 2.0 * kind;
  float s = p.w < 0.0 ? 0.0 : mix(0.12 + 0.75 * age, 0.3 + 1.5 * age, kind);
  wp = vec4(p.xyz + (cR * aE.z + cU * aE.w) * s, 1.0);
  vE.x = 3.0 + kind; vE.y = age;
}
`;
const FX_FPARS = /* glsl */ `
varying vec4 vE;
varying vec2 vL;
uniform float uBeam;
uniform float uTail;
`;
const FX_FMAIN = /* glsl */ `
albedo = vec3(0.0); alpha = 0.0;
float k = vE.x, r = length(vE.zw);
if (k < 0.5) {                       // two headlamp cones on the ground ahead (car-local x / z in vL)
  float d = -1.72 - vL.y, sp = 0.16 + d * 0.27;
  float c = (1.0 - smoothstep(0.3, 1.0, abs(vL.x - 0.4) / sp)) + (1.0 - smoothstep(0.3, 1.0, abs(vL.x + 0.4) / sp));
  float f = smoothstep(0.0, 2.0, d) * (1.0 - smoothstep(5.0, 17.0, d)) * (1.0 - 0.3 * smoothstep(1.0, 6.0, d));
  emissive = vec3(1.0, 0.8, 0.52) * c * f * 0.14 * uBeam;
} else if (k < 1.5) {
  emissive = vec3(1.0, 0.86, 0.62) * pow(max(1.0 - r, 0.0), 3.0) * vE.y * 0.6 * uBeam;
} else if (k < 2.5) {
  emissive = vec3(1.0, 0.12, 0.05) * pow(max(1.0 - r, 0.0), 2.5) * vE.y * 0.55 * uTail;
} else {                             // smoke puff, premultiplied: finalize(c * a^2.2) ~ finalize(c) * a
  float a = (1.0 - smoothstep(0.2, 1.0, r)) * pow(1.0 - vE.y, 1.5) * smoothstep(0.0, 0.06, vE.y) * (k < 3.5 ? 0.2 : 0.38);
  albedo = (k < 3.5 ? vec3(0.62, 0.63, 0.66) : vec3(0.74, 0.68, 0.6)) * mix(1.0, 0.22, uNight) * pow(a, 2.2);
  alpha = a;
}
`;

// ---------------------------------------------------------------- the car, one merged geometry
function buildCar(lin) {
  const P = [], N = [], C = [], K = [], I = [];
  const c = {};
  for (const k in COL) c[k] = lin(COL[k]);
  let col = c.gold, mat = PAINT, part = 0;
  const S = (k, m = PAINT) => { col = c[k]; mat = m; };
  const v = (x, y, z, nx, ny, nz, u = 0, w = 0) => {
    const l = Math.hypot(nx, ny, nz) || 1;
    P.push(x, y, z); N.push(nx / l, ny / l, nz / l); C.push(col.r, col.g, col.b); K.push(part, mat, u, w);
    return P.length / 3 - 1;
  };
  // Triangles wind to agree with their vertex normals, so every helper only has to get the normals right.
  function tri(a, b, d) {
    const a3 = a * 3, b3 = b * 3, d3 = d * 3;
    const ux = P[b3] - P[a3], uy = P[b3 + 1] - P[a3 + 1], uz = P[b3 + 2] - P[a3 + 2];
    const wx = P[d3] - P[a3], wy = P[d3 + 1] - P[a3 + 1], wz = P[d3 + 2] - P[a3 + 2];
    const fx = uy * wz - uz * wy, fy = uz * wx - ux * wz, fz = ux * wy - uy * wx;
    if (fx * fx + fy * fy + fz * fz < 1e-14) return;
    const s = fx * (N[a3] + N[b3] + N[d3]) + fy * (N[a3 + 1] + N[b3 + 1] + N[d3 + 1]) + fz * (N[a3 + 2] + N[b3 + 2] + N[d3 + 2]);
    if (s >= 0) I.push(a, b, d); else I.push(a, d, b);
  }
  const quad = (a, b, d, e) => { tri(a, b, d); tri(a, d, e); };
  const grid = (rows) => {
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[i].length; j++) quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]);
  };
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
  const boxS = (sx, x0, x1, y0, y1, z0, z1) => box(sx < 0 ? -x1 : x0, y0, z0, sx < 0 ? -x0 : x1, y1, z1);
  // Round bar from a to b (smooth normals).
  function strut(ax, ay, az, bx, by, bz, r, sides = 4) {
    let tx = bx - ax, ty = by - ay, tz = bz - az;
    const tl = Math.hypot(tx, ty, tz); tx /= tl; ty /= tl; tz /= tl;
    let ux = -tz, uy = 0, uz = tx;                                       // t x up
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
  // Surface of revolution. prof rows: [r, a, colourKey?, finish?]; it runs from the back centre round the outside to the
  // front so (ta, -tr) points outward. A repeated point is a crease (or a colour edge). axis 'x' or 'z', sg flips it.
  function lathe(cx, cy, cz, axis, sg, prof, segs) {
    const same = (a, b) => a[0] === b[0] && a[1] === b[1], rows = [];
    for (let i = 0; i < prof.length; i++) {
      const p = prof[i];
      if (p[2]) col = c[p[2]];
      if (p[3] !== undefined) mat = p[3];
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
  // Flat superellipse face at z facing nz (an annulus when an inner size is given).
  function disc(z, cy, hw, hh, e, nz, hw2 = 0, hh2 = 0, M = 24) {
    const ctr = hw2 ? -1 : v(0, cy, z, 0, 0, nz), a = [], b = [];
    for (let j = 0; j <= M; j++) {
      const t = (j / M) * Math.PI * 2, [x, y] = se(t, hw, hh, e);
      a.push(v(x, cy + y, z, 0, 0, nz));
      if (hw2) { const [x2, y2] = se(t, hw2, hh2, e); b.push(v(x2, cy + y2, z, 0, 0, nz)); }
    }
    for (let j = 0; j < M; j++) if (hw2) quad(a[j], a[j + 1], b[j + 1], b[j]); else tri(ctr, a[j], a[j + 1]);
  }
  // Rounded body panel: superellipse sections [z, cy, halfWidth, halfHeight] lofted along z.
  function loft(secs, e, capA = false, capB = false, M = 24) {
    const pts = secs.map(([z, cy, hw, hh]) => {
      const ring = [];
      for (let j = 0; j <= M; j++) { const [x, y] = se((j / M) * Math.PI * 2, hw, hh, e); ring.push([x, cy + y, z, cy]); }
      return ring;
    });
    const rows = pts.map((ring, i) => ring.map((p, j) => {
      const jp = ring[j === M ? 1 : j + 1], jm = ring[j === 0 ? M - 1 : j - 1];
      const ip = pts[Math.min(i + 1, pts.length - 1)][j], im = pts[Math.max(i - 1, 0)][j];
      const ax = jp[0] - jm[0], ay = jp[1] - jm[1], az = jp[2] - jm[2], bx = ip[0] - im[0], by = ip[1] - im[1], bz = ip[2] - im[2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      if (nx * p[0] + ny * (p[1] - p[3]) < 0) { nx = -nx; ny = -ny; nz = -nz; }
      return v(p[0], p[1], p[2], nx, ny, nz);
    }));
    grid(rows);
    const A = secs[0], B = secs[secs.length - 1];
    if (capA) disc(A[0], A[1], A[2], A[3], e, Math.sign(A[0] - B[0]));
    if (capB) disc(B[0], B[1], B[2], B[3], e, Math.sign(B[0] - A[0]));
  }
  // Crowned fender swept along a side-view path [z, y, crown scale] that runs front to back over the wheel.
  function fender(sx, path, prof, x0) {
    const pts = path.map(([z, y, k], i) => {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
      const tz = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tz, ty), nz = -ty / tl, ny = tz / tl;
      return prof.map(([w, h]) => [sx * (x0 + w), y + h * k * ny, z + h * k * nz, ny, nz]);
    });
    const ni = pts.length, nj = prof.length;
    const nrm = (i, j) => {
      const A = pts[Math.min(ni - 1, i + 1)][j], B = pts[Math.max(0, i - 1)][j], E = pts[i][Math.min(nj - 1, j + 1)], F = pts[i][Math.max(0, j - 1)];
      const ax = A[0] - B[0], ay = A[1] - B[1], az = A[2] - B[2], bx = E[0] - F[0], by = E[1] - F[1], bz = E[2] - F[2];
      return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
    };
    const mid = pts[ni >> 1][nj >> 1], mn = nrm(ni >> 1, nj >> 1), sign = mn[1] * mid[3] + mn[2] * mid[4] < 0 ? -1 : 1;
    grid(pts.map((row, i) => row.map((p, j) => { const n = nrm(i, j); return v(p[0], p[1], p[2], n[0] * sign, n[1] * sign, n[2] * sign); })));
  }

  // ---- chassis, engine and running gear (dark)
  S('black', MATTE);
  box(-0.40, 0.32, -1.70, -0.33, 0.44, 1.80); box(0.33, 0.32, -1.70, 0.40, 0.44, 1.80);
  box(-0.60, 0.38, -0.25, 0.60, 0.49, 1.80);
  box(-0.29, 0.40, -1.25, 0.29, 0.72, -0.28);
  box(-0.45, 0.36, -1.62, 0.45, 0.47, -1.50);
  box(-0.56, 0.56, -1.62, -0.29, 0.60, -1.0); box(0.29, 0.56, -1.62, 0.56, 0.60, -1.0);
  strut(-0.64, RW, -HZ, 0.64, RW, -HZ, 0.028); strut(-0.64, RW, HZ, 0.64, RW, HZ, 0.034);
  box(-0.13, 0.26, 1.22, 0.13, 0.46, 1.41);
  box(-0.5, 0.47, -HZ - 0.04, 0.5, 0.53, -HZ + 0.04); box(-0.5, 0.47, HZ - 0.04, 0.5, 0.53, HZ + 0.04);
  strut(-0.30, 0.30, -0.2, -0.36, 0.28, 1.80, 0.025);

  // ---- old gold body: louvred hood, cowl and cab, rumble deck
  S('gold');
  loft([[-1.265, 0.92, 0.30, 0.215], [-0.27, 0.925, 0.345, 0.22]], 7);
  loft([[-0.29, 0.925, 0.35, 0.22], [-0.21, 0.83, 0.62, 0.355], [-0.16, 0.83, 0.66, 0.36], [1.0, 0.83, 0.66, 0.36]], 10, false, true);
  loft([[0.98, 0.80, 0.655, 0.33], [1.25, 0.785, 0.65, 0.315], [1.5, 0.75, 0.635, 0.27], [1.68, 0.70, 0.615, 0.2], [1.78, 0.63, 0.58, 0.11], [1.83, 0.60, 0.42, 0.05]], 6, false, true);
  for (const sx of [-1, 1]) {
    boxS(sx, 0.60, 0.668, 1.185, 1.645, -0.19, -0.15);                    // windshield post
    boxS(sx, 0.62, 0.668, 1.185, 1.61, 0.52, 0.58);                       // B pillar
  }
  box(-0.668, 1.60, -0.19, 0.668, 1.66, -0.14);                            // header
  box(-0.65, 1.645, -0.33, 0.65, 1.665, -0.17);                            // visor

  // ---- glass (opaque, with a sky sheen in the shader)
  S('glass', GLASS);
  box(-0.60, 1.19, -0.172, 0.60, 1.60, -0.166);
  for (const sx of [-1, 1]) boxS(sx, 0.648, 0.658, 1.20, 1.595, -0.15, 0.52);
  box(-0.24, 1.38, 1.02, 0.24, 1.53, 1.026);

  // ---- white fabric top: roof, rear quarters, back panel
  S('fabric', MATTE);
  for (const sx of [-1, 1]) boxS(sx, 0.62, 0.668, 1.185, 1.61, 0.58, 1.02);
  box(-0.655, 1.185, 0.965, 0.655, 1.60, 1.02);
  loft([[-0.205, 1.645, 0.62, 0.045], [-0.18, 1.655, 0.665, 0.062], [0.75, 1.66, 0.668, 0.062], [0.93, 1.64, 0.665, 0.057], [1.01, 1.60, 0.66, 0.05], [1.035, 1.575, 0.58, 0.028]], 3, true, true);

  // ---- doors: seams, handles, plain TECH block letters (a generic stand-in for the decal), landau irons
  const GL = {
    T: [[0, 0.122, 0.1, 0.15], [0.036, 0, 0.064, 0.122]],
    E: [[0, 0, 0.028, 0.15], [0.028, 0.122, 0.1, 0.15], [0.028, 0.061, 0.085, 0.089], [0.028, 0, 0.1, 0.028]],
    C: [[0, 0, 0.028, 0.15], [0.028, 0.122, 0.1, 0.15], [0.028, 0, 0.1, 0.028]],
    H: [[0, 0, 0.028, 0.15], [0.072, 0, 0.1, 0.15], [0.028, 0.061, 0.072, 0.089]],
  };
  for (const sx of [-1, 1]) {
    S('goldDk');
    boxS(sx, 0.655, 0.663, 0.50, 1.18, -0.135, -0.128); boxS(sx, 0.655, 0.663, 0.50, 1.18, 0.515, 0.522);
    boxS(sx, 0.655, 0.663, 0.495, 0.502, -0.135, 0.522);
    S('chrome', CHROME); boxS(sx, 0.658, 0.676, 1.06, 1.08, 0.40, 0.48);
    const total = 4 * 0.1 + 3 * 0.03, zc = 0.195;
    [...'TECH'].forEach((ch, i) => {
      for (const [u0, v0, u1, v1] of GL[ch]) {
        for (const [pad, x1, key, fin] of [[0.011, 0.666, 'outline', MATTE], [0, 0.669, 'letter', PAINT]]) {
          const a = i * 0.13 + u0 - pad, b = i * 0.13 + u1 + pad;          // reads front to back on the left, back to front on the right
          const z0 = sx < 0 ? zc - total / 2 + a : zc + total / 2 - b, z1 = sx < 0 ? zc - total / 2 + b : zc + total / 2 - a;
          S(key, fin); boxS(sx, 0.66, x1, 0.80 + v0 - pad, 0.80 + v1 + pad, z0, z1);
        }
      }
    });
    S('chrome', CHROME);
    const L = [[0.62, 1.24], [0.70, 1.30], [0.79, 1.33], [0.87, 1.39], [0.93, 1.48], [0.96, 1.58]];
    for (let i = 0; i + 1 < L.length; i++) strut(sx * 0.674, L[i][1], L[i][0], sx * 0.674, L[i + 1][1], L[i + 1][0], 0.011);
    S('brass'); boxS(sx, 0.668, 0.684, 1.31, 1.35, 0.77, 0.81);
  }

  // ---- white fenders, running boards and splash aprons
  const FP = [[0, -0.015], [0.03, 0.03], [0.09, 0.062], [0.165, 0.072], [0.24, 0.062], [0.295, 0.035], [0.322, 0.0], [0.33, -0.04]];
  const RP = [[0, -0.015], [0.03, 0.03], [0.08, 0.055], [0.13, 0.062], [0.19, 0.052], [0.235, 0.028], [0.255, -0.005], [0.262, -0.04]];
  const front = [], rear = [[0.84, 0.37, 0.3], [0.90, 0.40, 0.5], [0.955, 0.48, 0.75]];
  for (let i = 0; i <= 14; i++) { const a = ((172 - (134 * i) / 14) * Math.PI) / 180; front.push([-HZ + 0.43 * Math.cos(a), RW + 0.43 * Math.sin(a), 1]); }
  front.push([-0.89, 0.53, 0.85], [-0.79, 0.43, 0.6], [-0.70, 0.375, 0.4], [-0.62, 0.37, 0.3]);
  for (let i = 0; i <= 13; i++) { const a = ((140 - (128 * i) / 13) * Math.PI) / 180; rear.push([HZ + 0.40 * Math.cos(a), RW + 0.40 * Math.sin(a), 1]); }
  rear.push([1.76, 0.40, 0.8]);
  for (const sx of [-1, 1]) {
    S('white');
    fender(sx, front, FP, 0.53);
    fender(sx, rear, RP, 0.60);
    boxS(sx, 0.62, 0.86, 0.33, 0.37, -0.72, 0.90);
    boxS(sx, 0.60, 0.665, 0.355, 0.52, -0.72, 0.92);
    S('rubber', MATTE);
    for (const x of [0.66, 0.72, 0.78]) boxS(sx, x, x + 0.022, 0.37, 0.374, -0.66, 0.84);
  }

  // ---- chrome front: radiator shell with its stone-guard mesh, badge and cap, headlamps on a tie-bar, horn, bumper
  S('chrome', CHROME);
  loft([[-1.36, 0.86, 0.30, 0.31], [-1.255, 0.86, 0.30, 0.31]], 5);
  disc(-1.36, 0.86, 0.30, 0.31, 5, -1, 0.25, 0.262);
  loft([[-1.36, 0.86, 0.25, 0.262], [-1.345, 0.86, 0.25, 0.262]], 5);
  S('mesh', MESH); disc(-1.345, 0.86, 0.25, 0.262, 5, -1);
  S('blue'); box(-0.04, 1.128, -1.368, 0.04, 1.152, -1.36);
  S('chrome', CHROME);
  strut(0, 1.16, -1.31, 0, 1.205, -1.31, 0.03, 8);
  box(-0.008, 1.2, -1.37, 0.008, 1.245, -1.27);                            // radiator cap ornament
  box(-0.008, 1.13, -1.27, 0.008, 1.148, -0.27);                           // hood hinge
  const LAMP = [[0, -0.11, 'chrome', CHROME], [0.07, -0.105], [0.112, -0.075], [0.13, -0.03], [0.133, 0], [0.133, 0.012], [0.133, 0.012, 'lens', HEAD], [0.12, 0.016], [0.07, 0.026], [0, 0.03]];
  const COWL = [[0, -0.05, 'chrome', CHROME], [0.035, -0.045], [0.042, -0.01], [0.042, 0.005], [0.042, 0.005, 'lens', HEAD], [0.03, 0.01], [0, 0.013]];
  const TLAMP = [[0, -0.03, 'chrome', CHROME], [0.045, -0.025], [0.05, 0], [0.05, 0.015], [0.05, 0.015, 'tail', TAIL], [0.04, 0.02], [0, 0.024]];
  for (const sx of [-1, 1]) {
    lathe(sx * 0.40, 0.98, -1.50, 'z', -1, LAMP, 20);
    S('chrome', CHROME); strut(sx * 0.42, 0.86, -1.47, sx * 0.45, 0.55, -1.47, 0.012);
    lathe(sx * 0.705, 1.13, -0.16, 'z', -1, COWL, 12);
  }
  S('chrome', CHROME);
  strut(-0.42, 0.86, -1.47, 0.42, 0.86, -1.47, 0.013);
  lathe(-0.40, 0.74, -1.53, 'z', -1, [[0.02, -0.08, 'chrome', CHROME], [0.024, -0.02], [0.05, 0.03], [0.052, 0.04], [0.052, 0.04, 'black', MATTE], [0, 0.025]], 12);
  S('chrome', CHROME);
  box(-0.86, 0.375, -1.77, 0.86, 0.42, -1.735); box(-0.86, 0.455, -1.77, 0.86, 0.50, -1.735);
  for (const sx of [-1, 1]) {
    S('chrome', CHROME);
    for (const x of [0.55, 0.80]) boxS(sx, x - 0.02, x + 0.02, 0.365, 0.51, -1.778, -1.728);
    strut(sx * 0.82, 0.40, -1.755, sx * 0.82, 1.72, -1.755, 0.009, 6);   // pennant pole
    boxS(sx, 0.30, 0.78, 0.40, 0.45, 1.86, 1.895);                       // rear bumperette
    strut(sx * 0.74, 0.64, 1.60, sx * 0.74, 0.83, 1.62, 0.009, 6);        // tail lamp stem
    lathe(sx * 0.74, 0.86, 1.625, 'z', 1, TLAMP, 12);
    S('blue'); boxS(sx, 0.538, 0.562, 0.425, 0.45, -1.783, -1.776);
    S('brass'); strut(sx * 0.82, 1.715, -1.755, sx * 0.82, 1.755, -1.755, 0.02, 6);
    S('black', MATTE);
    strut(sx * 0.37, 0.44, -1.735, sx * 0.37, 0.44, -1.58, 0.02);
    strut(sx * 0.42, 0.425, 1.70, sx * 0.42, 0.425, 1.86, 0.02);
  }

  // ---- spare tyre on the back: brown cover with a blank cream-edged shield
  lathe(0, 0.66, 1.95, 'z', 1, [[0.22, -0.065, 'tyre', MATTE], [0.355, -0.065], [0.355, -0.065, 'cover', MATTE], [0.372, -0.03], [0.37, 0.03], [0.34, 0.062], [0.25, 0.076], [0, 0.08]], 28);
  const SH = [[-0.15, 0.16], [0.15, 0.16], [0.15, 0], [0.12, -0.09], [0, -0.19], [-0.12, -0.09], [-0.15, 0], [-0.15, 0.16]];
  for (const [key, z, k] of [['cream', 2.0325, 1.13], ['shield', 2.0345, 1]]) {
    S(key, MATTE);
    const ctr = v(0, 0.65, z, 0, 0, 1), ring = SH.map(([x, y]) => v(x * k, 0.66 + y * k, z, 0, 0, 1));
    for (let i = 0; i + 1 < ring.length; i++) tri(ctr, ring[i], ring[i + 1]);
  }
  S('black', MATTE); box(-0.04, 0.62, 1.80, 0.04, 0.70, 1.89);

  // ---- wheels: whitewall tyres on gold wire wheels with chrome caps (parts 1-4 spin and steer in the shader)
  const TYRE = [[0.245, -0.05, 'tyre', MATTE], [0.262, -0.062], [0.262, -0.062, 'wall'], [0.30, -0.068], [0.333, -0.062], [0.333, -0.062, 'tyre'],
    [0.352, -0.045], [0.36, -0.018], [0.36, 0.018], [0.352, 0.045], [0.333, 0.062], [0.333, 0.062, 'wall'], [0.30, 0.068], [0.262, 0.062],
    [0.262, 0.062, 'tyre'], [0.245, 0.05]];
  for (let i = 0; i < 4; i++) {
    part = i + 1;
    const sx = i % 2 ? 1 : -1, cx = sx * HX, cz = i < 2 ? -HZ : HZ;
    lathe(cx, RW, cz, 'x', sx, TYRE, 28);
    lathe(cx, RW, cz, 'x', sx, [[0.25, 0.042, 'wire', PAINT], [0.226, 0.042], [0.226, -0.042], [0.25, -0.042]], 28);
    lathe(cx, RW, cz, 'x', sx, [[0.19, -0.085, 'black', MATTE], [0.19, -0.035], [0.19, -0.035], [0, -0.035]], 16);
    lathe(cx, RW, cz, 'x', sx, [[0.075, -0.03, 'wire', PAINT], [0.075, 0.035], [0.075, 0.035, 'chrome', CHROME], [0.06, 0.058], [0.035, 0.075], [0, 0.08]], 14);
    S('wire', PAINT);
    for (let k = 0; k < 32; k++) {
      const t = (k / 32) * Math.PI * 2, th = t + (k % 4 < 2 ? 0.4 : -0.4), ah = k % 2 ? 0.028 : -0.02, ar = k % 2 ? 0.006 : -0.006;
      strut(cx + sx * ah, RW + 0.05 * Math.cos(th), cz + 0.05 * Math.sin(th), cx + sx * ar, RW + 0.227 * Math.cos(t), cz + 0.227 * Math.sin(t), 0.0055, 3);
    }
  }

  // ---- two plain golden pennants (parts 5, 6; flutter in the shader). u runs hoist to tip, w top / bottom edge.
  S('pennant', FLAG);
  for (const sx of [-1, 1]) {
    part = sx < 0 ? 5 : 6;
    const rows = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14, z = -1.746 + u * 0.85;
      rows.push([v(sx * 0.82, 1.70 - 0.14 * u, z, 1, 0, 0, u, 0), v(sx * 0.82, 1.42 + 0.14 * u, z, 1, 0, 0, u, 1)]);
    }
    grid(rows);
  }
  part = 0;

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4));
  g.setIndex(I);
  g.computeBoundingSphere();
  g.boundingSphere.radius += 0.6;                                          // pennants swing out of the rest pose
  return g;
}

// Headlamp beam, lamp glows and puffs: quads whose real shape is made in the vertex shader.
function buildFx() {
  const P = [], E = [], I = [];
  const q = (vs) => { const b = P.length / 3; for (const [x, y, z, k, i, a, w] of vs) { P.push(x, y, z); E.push(k, i, a, w); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  // ponytail: the beam is a flat quad in the car's frame, so over a crest or dip its far end floats or sinks (depth
  // tested, polygon offset); drape it on groundAt per vertex if that ever shows.
  q([[-0.6, 0.06, -1.85, 0, 0, 0, 0], [0.6, 0.06, -1.85, 0, 0, 0, 0], [5.8, 0.06, -19.5, 0, 0, 0, 0], [-5.8, 0.06, -19.5, 0, 0, 0, 0]]);
  const cn = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [k, x, y, z] of [[1, -0.4, 0.98, -1.64], [1, 0.4, 0.98, -1.64], [2, -0.74, 0.86, 1.66], [2, 0.74, 0.86, 1.66]]) q(cn.map(([a, w]) => [x, y, z, k, 0, a, w]));
  for (let i = 0; i < NP; i++) q(cn.map(([a, w]) => [0, 0, 0, 3, i, a, w]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length), 3));
  g.setAttribute('aE', new THREE.Float32BufferAttribute(E, 4));
  g.setIndex(I);
  return g;
}

export async function init(ctx) {
  const { look, collide, input, avatar: A } = ctx;
  const SU = ctx.U, au = ctx.audio;

  // ---------------------------------------------------------------- meshes
  const uni = {
    uBody: { value: new THREE.Matrix3() }, uBodyOff: { value: new THREE.Vector3() }, uWheel: { value: new THREE.Vector4() },
    uWheelY: { value: new THREE.Vector4() }, uFlag: { value: new THREE.Vector4() }, uLights: { value: 0 }, uBrake: { value: 0 }, uPrize: { value: 0 },
  };
  const vopts = { vertexPars: CAR_VPARS, vertexMain: CAR_VMAIN, uniforms: uni, side: THREE.DoubleSide };
  const car = new THREE.Mesh(buildCar(look.lin), look.litMaterial({ ...vopts, vertexColors: true, fragmentPars: CAR_FPARS, fragmentMain: CAR_FMAIN }));
  car.name = 'wreck';
  car.rotation.order = 'YXZ';
  ctx.castShadow(car, look.depthMaterial(vopts));
  const puffU = new Float32Array(NP * 4).fill(-1);
  const fxU = { uCarMat: { value: new THREE.Matrix4() }, uPuff: { value: puffU }, uBeam: { value: 0 }, uTail: { value: 0 } };
  const fxMat = look.unlitMaterial({
    fog: false, transparent: true, depthWrite: false, polygonOffset: [-2, -8], uniforms: fxU,
    vertexPars: FX_VPARS, vertexWorld: FX_VWORLD, fragmentPars: FX_FPARS, fragmentMain: FX_FMAIN,
  });
  fxMat.blending = THREE.CustomBlending; fxMat.blendSrc = THREE.OneFactor; fxMat.blendDst = THREE.OneMinusSrcAlphaFactor;
  const fx = new THREE.Mesh(buildFx(), fxMat);
  fx.frustumCulled = false; fx.visible = false; fx.renderOrder = 2;
  const group = new THREE.Group();
  group.add(car, fx);
  ctx.addLayer('wreck', group);

  // ---------------------------------------------------------------- state
  const S = {
    pos: new THREE.Vector3(), x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, vf: 0, w: 0, aLong: 0, slip: 0,
    pitch: 0, roll: 0, air: false, steer: 0, spin: 0, thr: 0, brake: 0, hand: false, shift: 0,
    bp: 0, bpv: 0, br: 0, brv: 0, bb: 0, bbv: 0, shake: 0, ephase: 0, rpm: 600, gear: 0,
    occupied: false, wantExit: false, exitFrame: -1, enterFrame: -1, settle: 0, driven: false, told: false,
    odo: Number(ctx.save.get('wreck:odo', 0)) || 0, lights: 0, brakeL: 0, flagPh: 0, flagSp: 0, sway: 0,
    puffT: 0, dustT: 0, dustSide: 1, squealT: 0, audioT: 0, panelT: 0, bumpT: 0, still: 0, saveT: 20,
  };
  const gw = [0, 0, 0, 0], tmp = new THREE.Vector3(), m4 = new THREE.Matrix4(), eul = new THREE.Euler();
  const home = { p: new THREE.Vector3(), yaw: Math.PI / 2, anchored: false };
  const mk = { x: 0, z: 0, label: 'Wreck', color: '#B3A369', kind: 'wreck', range: 250 };   // range: no screen waypoint beyond it

  function readHome() {
    const a = ctx.anchors.wreckHome;
    if (a && a.pos) {
      home.p.set(a.pos.x, Number.isFinite(a.pos.y) ? a.pos.y : NaN, a.pos.z);
      home.yaw = Number.isFinite(a.yaw) ? a.yaw : Math.PI / 2;
      home.anchored = true;
      return;
    }
    const gy = ctx.heightAt(HOME_TURNTABLE[0], HOME_TURNTABLE[1]);
    const blocked = collide.shapesAt(HOME_TURNTABLE[0], HOME_TURNTABLE[1]).some((p) => p.top > gy + 0.6 && p.bottom < gy + 1.5);
    const h = blocked ? HOME_APRON : HOME_TURNTABLE;
    home.p.set(h[0], NaN, h[1]);
    home.yaw = h[2];
  }

  // Tree trunks and street furniture, gathered from ctx.trees as upright circles [x, z, base y, radius] (benches and bike
  // racks as two along their length) and bucketed on a grid: at boot, and again when a region's take their place.
  // ponytail: one trunk radius for every species.
  let O = null, OG = null;
  function gather() {
    const T = ctx.trees, OB = [];
    if (T) {
      for (let i = 0; i < T.count; i++) if (T.y[i] > -1e3) OB.push(T.x[i], T.z[i], T.y[i], TRUNK);   // (below: a slot left empty)
      for (const [k, r, half] of FURNITURE) {
        const L = (T.props && T.props[k]) || [];
        for (let i = 0; i + 3 < L.length; i += 4) {
          const ax = Math.cos(L[i + 3]) * half, az = Math.sin(L[i + 3]) * half;   // a prop's length runs along (cos yaw, sin yaw)
          OB.push(L[i] + ax, L[i + 2] + az, L[i + 1], r);
          if (half) OB.push(L[i] - ax, L[i + 2] - az, L[i + 1], r);
        }
      }
    }
    O = new Float32Array(OB);
    const ON = O.length / 4, t = ctx.terrain, nx = Math.ceil((t.xMax - t.x0) / TCELL), nz = Math.ceil((t.zMax - t.z0) / TCELL);
    if (!ON) return;
    const cell = (i) => clamp(Math.floor((O[i * 4] - t.x0) / TCELL), 0, nx - 1) + clamp(Math.floor((O[i * 4 + 1] - t.z0) / TCELL), 0, nz - 1) * nx;
    const start = new Uint32Array(nx * nz + 1), idx = new Uint32Array(ON);
    for (let i = 0; i < ON; i++) start[cell(i) + 1]++;
    for (let c = 0; c < nx * nz; c++) start[c + 1] += start[c];
    const fill = start.slice(0, nx * nz);
    for (let i = 0; i < ON; i++) idx[fill[cell(i)]++] = i;
    OG = { nx, nz, x0: t.x0, z0: t.z0, start, idx };
  }
  gather();
  ctx.on('region', gather);
  // The same trunks and furniture for every other vehicle (team cars, rocket bike, trike): moves p (a Vector3, feet)
  // off any post within r and returns true on a hit. ctx.trees.pushOut only knows trunks.
  function pushOut(p, r) {
    if (!OG) return false;
    const R = r + 0.35;
    let hit = false;
    const gx0 = Math.max(0, Math.floor((p.x - R - OG.x0) / TCELL)), gx1 = Math.min(OG.nx - 1, Math.floor((p.x + R - OG.x0) / TCELL));
    const gz0 = Math.max(0, Math.floor((p.z - R - OG.z0) / TCELL)), gz1 = Math.min(OG.nz - 1, Math.floor((p.z + R - OG.z0) / TCELL));
    for (let gz = gz0; gz <= gz1; gz++) for (let gx = gx0; gx <= gx1; gx++) {
      const c = gx + gz * OG.nx;
      for (let k = OG.start[c]; k < OG.start[c + 1]; k++) {
        const i = OG.idx[k] * 4, rr = r + O[i + 3], dx = p.x - O[i], dz = p.z - O[i + 1], d2 = dx * dx + dz * dz;
        if (d2 >= rr * rr || p.y > O[i + 2] + 2.5 || p.y + 1.5 < O[i + 2]) continue;
        const d = Math.sqrt(d2);
        if (d < 1e-4) p.x += rr; else { p.x += (dx / d) * (rr - d); p.z += (dz / d) * (rr - d); }
        hit = true;
      }
    }
    return hit;
  }
  // A trunk or post is small next to the car, so it is tested against the body's real outline (the parked collider's
  // box) rather than the wall circles, whose gaps and corners would let a pole 0.3 m into a fender, and pushes the car
  // straight off it; a hit off the axis swings the car like a wall does.
  function obstacles() {
    if (!OG) return;
    const R = 2.21 + 0.35, fx = Math.sin(S.yaw), fz = -Math.cos(S.yaw);   // farthest box corner + widest obstacle
    const gx0 = Math.max(0, Math.floor((S.x - R - OG.x0) / TCELL)), gx1 = Math.min(OG.nx - 1, Math.floor((S.x + R - OG.x0) / TCELL));
    const gz0 = Math.max(0, Math.floor((S.z - R - OG.z0) / TCELL)), gz1 = Math.min(OG.nz - 1, Math.floor((S.z + R - OG.z0) / TCELL));
    for (let gz = gz0; gz <= gz1; gz++) for (let gx = gx0; gx <= gx1; gx++) {
      const c = gx + gz * OG.nx;
      for (let k = OG.start[c]; k < OG.start[c + 1]; k++) {
        const i = OG.idx[k] * 4, r = O[i + 3], ex = O[i] - S.x, ez = O[i + 1] - S.z;
        if (ex * ex + ez * ez > R * R || Math.abs(O[i + 2] - S.y) > 2.5) continue;   // not one below a deck
        const lx = ez * fx - ex * fz, lf = ex * fx + ez * fz;              // in the car's frame: right, forward
        const qx = clamp(lx, -BOX_HW, BOX_HW), qf = clamp(lf, -BOX_TAIL, BOX_NOSE);
        let nx = lx - qx, nf = lf - qf, d = Math.hypot(nx, nf), depth = r - d;
        if (depth <= 0) continue;
        if (d > 1e-6) { nx /= d; nf /= d; } else {                         // centre inside the outline: out the nearest side
          const sx = BOX_HW - Math.abs(lx), sn = BOX_NOSE - lf, st = lf + BOX_TAIL;
          if (sx < Math.min(sn, st)) { nx = lx < 0 ? -1 : 1; nf = 0; depth = sx + r; } else { nx = 0; nf = sn < st ? 1 : -1; depth = Math.min(sn, st) + r; }
        }
        const dx = (nx * fz - nf * fx) * depth, dz = -(nx * fx + nf * fz) * depth;
        S.x += dx; S.z += dz;
        S.yaw = wrap(S.yaw + (0.35 * qf * (fx * dz - fz * dx)) / (qf * qf + 0.6));
      }
    }
  }

  // ---------------------------------------------------------------- pose, ground, parking
  function pose() {
    S.pos.set(S.x, S.y, S.z);
    car.position.copy(S.pos);
    car.rotation.set(S.pitch, -S.yaw, S.roll);
    car.updateMatrix();
    fxU.uCarMat.value.copy(car.matrix);
    m4.makeRotationFromEuler(eul.set(S.bp, 0, S.br));
    uni.uBody.value.setFromMatrix4(m4);
    uni.uBodyOff.value.set(0, S.bb + S.shake, 0);
  }
  // Four wheel ground samples (terrain, roofs, bridge decks) -> chassis height, pitch, roll and per-wheel travel.
  function ground(dt) {
    const fx = Math.sin(S.yaw), fz = -Math.cos(S.yaw), y = S.y + 0.1;
    for (let i = 0; i < 4; i++) {
      const lx = i % 2 ? HX : -HX, lf = i < 2 ? HZ : -HZ;
      const wx = S.x - fz * lx + fx * lf, wz = S.z + fx * lx + fz * lf, g = collide.groundAt(wx, wz, y, 0.45);
      gw[i] = g === ctx.heightAt(wx, wz) && !ctx.area ? g + RIB : g;   // road ribbons sit RIB above the terrain (ground.js lift; the airport has none)
    }
    const p = Math.atan2(gw[0] + gw[1] - gw[2] - gw[3], 2 * WB), r = Math.atan2(gw[1] + gw[3] - gw[0] - gw[2], 2 * TRACK);
    if (!dt) { S.pitch = p; S.roll = r; } else if (!S.air) { const k = 1 - Math.exp(-18 * dt); S.pitch += (p - S.pitch) * k; S.roll += (r - S.roll) * k; }
    const tw = S.air ? 0 : clamp((gw[0] - gw[1] - gw[2] + gw[3]) / 4, -0.07, 0.07), d = S.air ? -0.05 : 0;
    uni.uWheelY.value.set(tw + d, d - tw, d - tw, tw + d);
    return (gw[0] + gw[1] + gw[2] + gw[3]) / 4;
  }
  function collider() {
    collide.remove('wreck:car');
    const o = (BOX_NOSE - BOX_TAIL) / 2;
    collide.addBox(S.x + Math.sin(S.yaw) * o, S.z - Math.cos(S.yaw) * o, BOX_HW, (BOX_NOSE + BOX_TAIL) / 2, -S.yaw, { top: S.y + 1.72, bottom: S.y - 0.3, id: 'wreck:car' });
  }
  function marker() { mk.x = S.x; mk.z = S.z; ctx.markers.set('wreck', mk); }
  function syncAvatar() { A.pos.set(S.x, S.y, S.z); A.yaw = S.yaw; A.vel.set(S.vx, 0, S.vz); }
  function park(p, yaw) {
    const px = p.x, pz = p.z, py = Number.isFinite(p.y) ? p.y : ctx.heightAt(px, pz);
    S.x = px; S.z = pz;
    if (Number.isFinite(yaw)) S.yaw = wrap(yaw);
    S.y = collide.groundAt(px, pz, py + 0.3);
    S.vx = S.vz = S.vy = S.vf = S.w = S.aLong = S.steer = 0;
    S.bp = S.bpv = S.br = S.brv = S.bb = S.bbv = 0;
    S.air = false;
    ground(0);
    pose();
    if (S.occupied) { syncAvatar(); A.camYaw = S.yaw; } else { collider(); marker(); S.settle = 0; }   // R and teleports: camera behind
  }

  // ---------------------------------------------------------------- driving
  function push() {                      // three circles along the body against buildings and landmark colliders
    let px = 0, pz = 0;
    const fx = Math.sin(S.yaw), fz = -Math.cos(S.yaw), sp = Math.hypot(S.vx, S.vz), mx = sp > 0.1 ? S.vx / sp : 0, mz = sp > 0.1 ? S.vz / sp : 0;
    for (let i = 0; i < CIRCLES.length; i++) {
      const off = CIRCLES[i], cx = S.x + fx * off, cz = S.z + fz * off;
      // A drivable ledge just ahead (kerb, bridge deck lip, ramp) is climbed by the wheels, not hit as a wall.
      const gy = collide.groundAt(cx + mx * CR, cz + mz * CR, S.y + 0.1, 0.45);
      tmp.set(cx, Math.max(S.y, gy) + 0.35, cz);
      if (!collide.resolve(tmp, CR, 1.4)) continue;
      const dx = tmp.x - cx, dz = tmp.z - cz;
      S.x += dx; S.z += dz; px += dx; pz += dz;
      S.yaw = wrap(S.yaw + (0.35 * off * (fx * dz - fz * dx)) / (off * off + 0.6));   // a glancing nose or tail swings off the wall
    }
    const x0 = S.x, z0 = S.z;
    obstacles();
    px += S.x - x0; pz += S.z - z0;
    const l = Math.hypot(px, pz);
    if (l < 1e-6) return 0;
    const nx = px / l, nz = pz / l, vn = S.vx * nx + S.vz * nz;
    if (vn >= 0) return 0;
    S.vx = (S.vx - 1.25 * vn * nx) * 0.9; S.vz = (S.vz - 1.25 * vn * nz) * 0.9;
    return -vn;
  }

  function sim(dt, drive) {
    if (!(dt > 0)) return;               // two frames on one timestamp: nothing to integrate (and no 0 / 0)
    let fx = Math.sin(S.yaw), fz = -Math.cos(S.yaw), vf = S.vx * fx + S.vz * fz;
    const v = Math.abs(vf), pbrake = !S.occupied;
    let thr = 0, steerIn = 0, open = false, hand = false;
    if (drive) {                         // keys give a normalised diagonal: square it back so W+D is full throttle and full lock
      const m = input.move, k = Math.max(Math.abs(m.x), Math.abs(m.y)), s = k > 1e-6 ? Math.hypot(m.x, m.y) / k : 0;
      thr = m.y * s; steerIn = m.x * s; open = input.held('sprint'); hand = input.held('jump');
    }
    if (S.wantExit) { thr = v > 0.3 ? -Math.sign(vf) : 0; hand = false; }   // Q at speed: brake to a stop, then get out
    // steering: speed-sensitive lock, eased; past the grip limit the tail steps out
    S.steer += (steerIn * (0.62 / (1 + v / 7.5)) - S.steer) * (1 - Math.exp(-(steerIn ? 7 : 5) * dt));
    let w = (vf * Math.tan(S.steer)) / WB;
    const wMax = (GRIP * 1.25) / Math.max(v, 3);                         // about 1 g of cornering, then it slides
    if (Math.abs(w) > wMax) w = Math.sign(w) * wMax;
    if (hand && v > 3) w *= 1.35;
    const over = (v * Math.abs(w)) / GRIP;
    let kLat = over > 1 ? 14 / (over * over) : 14;
    if (hand) kLat = Math.min(kLat, 2.2);
    if (S.air) { w *= 0.3; kLat = 0.3; }
    S.w = w;
    S.yaw = wrap(S.yaw + w * dt);
    // throttle, brakes, reverse, drag, rolling resistance and hills
    const vmax = open ? V_OPEN : V_CRUISE;
    let a = 0, braking = false;
    if (!S.air) {                        // the stick's travel sets the speed it settles at; the pedal tops out at vmax
      if (thr > 0.05 && vf > -0.3 && vf < vmax * thr) a = S.shift > 0 ? 0 : pull(CAR, v, vmax * thr);
      else if (thr < -0.05 && vf < 0.3 && vf > V_REV * thr) a = -ACC_REV * Math.pow(1 - vf / (V_REV * thr), 0.7);
      else {
        if (thr * vf < 0 && Math.abs(thr) > 0.05) { a = -Math.sign(vf) * BRAKE * Math.abs(thr); braking = true; }
        a -= Math.sign(vf) * 0.9;                                         // engine braking
      }
      if (hand || pbrake) { a -= Math.sign(vf) * (pbrake ? 8 : 5); braking = braking || v > 0.5; }
      a -= Math.sign(vf) * drag(CAR, vf);                                 // rolling resistance and air
      if (vf > vmax) a -= Math.min(1.5, (vf - vmax) * 1.2);
      a -= 9.8 * Math.sin(S.pitch) * (pbrake && v < 0.5 ? 0 : 0.7);           // hills; the parking brake holds it
      if (v > 4 && over > 0.8) a -= Math.sign(vf) * 2.5 * (over - 0.8);     // tyre scrub: a long hard turn bleeds speed
    }
    fx = Math.sin(S.yaw); fz = -Math.cos(S.yaw);
    vf = S.vx * fx + S.vz * fz;
    let vr = S.vx * -fz + S.vz * fx;
    const vf0 = vf, idle = Math.abs(thr) <= 0.05;
    vf += a * dt;
    if ((idle || braking) && (vf0 * vf < 0 || (idle && Math.abs(vf) < 0.04))) vf = 0;   // brakes and friction stop, never reverse
    vr *= Math.exp(-kLat * dt);
    S.vx = fx * vf - fz * vr; S.vz = fz * vf + fx * vr;
    S.aLong += ((vf - vf0) / dt - S.aLong) * (1 - Math.exp(-10 * dt));
    S.vf = vf; S.thr = thr; S.brake = braking ? 1 : 0; S.hand = hand;
    S.slip = Math.abs(vr) / Math.max(Math.abs(vf), 2);

    // move in short steps so nothing tunnels; bumps stop it
    const n = Math.min(6, Math.ceil((Math.hypot(S.vx, S.vz) * dt) / 0.35) || 1);
    let impact = 0;
    for (let i = 0; i < n; i++) { S.x += (S.vx * dt) / n; S.z += (S.vz * dt) / n; impact = Math.max(impact, push()); }
    if (impact > 1.2) bump(impact);
    S.vf = S.vx * Math.sin(S.yaw) - S.vz * Math.cos(S.yaw);

    // vertical: hug the road through grade changes (the 5 m terrain grid has a small crest at every line), fly off
    // real ledges, fall with gravity, land with a thump
    const h = ground(dt), up = h - S.y;
    if (!S.air) {
      if (up > -(0.05 + Math.abs(S.vf) * dt * 0.35)) {
        if (up > 0.04) S.bb -= up * 0.6;                                  // a step up: the body lags, then springs up
        S.vy = up > 0.05 ? 0 : clamp(up / dt, -12, 1.5);
        S.y = h;
      } else S.air = true;
    }
    if (S.air) {
      const yb = S.y + S.vy * dt - 0.5 * G * dt * dt;
      if (h >= yb - 0.005) {
        if (S.vy < -2.5) { S.bbv += S.vy * 0.3; bump(-S.vy * 0.6); }
        S.y = h; S.vy = 0; S.air = false;
      } else { S.vy -= G * dt; S.y = yb; }
    }

    // never lost: broken numbers or the edge of the world (or of the area you are in: the airport's fence)
    const t = ctx.area || ctx.terrain;
    if (!Number.isFinite(S.x + S.y + S.z + S.yaw + S.vx + S.vz)) { const h = ctx.area?.home; park(h || home.p, h ? h.yaw : home.yaw); return; }
    const cx = clamp(S.x, t.x0 + 20, t.xMax - 20), cz = clamp(S.z, t.z0 + 20, t.zMax - 20);
    if (cx !== S.x || cz !== S.z) { S.x = cx; S.z = cz; S.vx = S.vz = 0; }

    // body on its springs: squat and dive, roll out of corners, bob over the road; wheels; three-speed box
    const tp = clamp(S.aLong * 0.009, -0.06, 0.05), tr = clamp(S.vf * S.w * 0.0065, -0.075, 0.075);
    S.bpv += ((tp - S.bp) * 90 - S.bpv * 9) * dt; S.bp += S.bpv * dt;
    S.brv += ((tr - S.br) * 80 - S.brv * 8) * dt; S.br += S.brv * dt;
    const vv = Math.abs(S.vf);
    S.odo += vv * dt;
    // road swell 10-27 m long, so the bob lands near the springs' 1.7 Hz at cruise instead of being filtered out
    S.bbv += Math.sin(S.odo * 0.6) * Math.sin(S.odo * 0.23 + 2) * Math.min(vv, 14) * 0.15 * dt;
    S.bbv += (-S.bb * 110 - S.bbv * 8) * dt; S.bb += S.bbv * dt;
    S.spin = (S.spin - (S.vf / RW) * dt) % (Math.PI * 2);
    uni.uWheel.value.set(S.spin, -S.steer, 0, 0);
    S.shift -= dt;
    if (S.gear < 2 && vv > (S.gear ? 11.5 : 6.2)) { S.gear++; S.shift = SHIFT; }
    else if (S.gear > 0 && vv < (S.gear === 2 ? 9.5 : 4.6)) S.gear--;
    const rpm = Math.max(600 + (vv < 2 ? 700 * Math.max(0, thr) : 0), vv * 98.1 * GEARS[S.gear]);   // 0.442 rev/m x 60 x 3.7 final drive
    S.rpm += (rpm - S.rpm) * (1 - Math.exp(-7 * dt));
    S.ephase += dt * (S.rpm / 30) * Math.PI;
    S.shake = S.occupied ? 0.0022 * Math.sin(S.ephase) : 0;
    pose();
  }

  // ---------------------------------------------------------------- sound (all synthesised)
  let eng = null, wave = null, hornBus = null, hornEnd = 0;
  function engineStart() {
    const ac = au.ac;
    if (!ac || eng) return;
    if (!wave) { const re = new Float32Array(48), im = new Float32Array(48); re.fill(1, 1); wave = ac.createPeriodicWave(re, im); }
    const o = ac.createOscillator(), lp = ac.createBiquadFilter(), pk = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
    o.setPeriodicWave(wave);                                                  // a pulse train: one putt per firing
    lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 0.8;
    pk.type = 'peaking'; pk.frequency.value = 110; pk.Q.value = 1.3; pk.gain.value = 8;
    o.connect(lp).connect(pk).connect(g).connect(au.out);
    o.frequency.setValueAtTime(7, t); o.frequency.linearRampToValueAtTime(9, t + 0.5);   // crank, catch, settle to idle
    o.frequency.linearRampToValueAtTime(30, t + 0.72); o.frequency.setTargetAtTime(20, t + 0.75, 0.3);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.08); g.gain.setValueAtTime(0.05, t + 0.55);
    g.gain.linearRampToValueAtTime(0.09, t + 0.72); g.gain.setTargetAtTime(0.045, t + 0.8, 0.4);
    o.start(t);
    eng = { o, lp, g, ready: t + 1.2 };
  }
  function engineStop() {
    if (!eng) return;
    const t = au.ac.currentTime;
    eng.g.gain.setTargetAtTime(0, t, 0.09);
    eng.o.stop(t + 0.6);
    eng = null;
  }
  function engineTick() {
    const ac = au.ac;
    if (!ac) return;
    if (!eng) { if (S.occupied && ctx.state === 'play') engineStart(); return; }
    const t = ac.currentTime;
    if (t < eng.ready) return;
    const f = clamp(S.rpm / 30, 12, 90) * (1 + (Math.random() - 0.5) * 0.06), load = Math.max(0, S.thr);
    eng.o.frequency.setTargetAtTime(f, t, 0.05);
    eng.lp.frequency.setTargetAtTime(260 + 900 * load + 5 * f, t, 0.08);
    eng.g.gain.setTargetAtTime(ctx.state === 'play' ? 0.04 + 0.045 * load + 0.0004 * f : 0, t, 0.08);
  }
  // The klaxon: a motor-driven "a-OO-ga". Saw + square swept up, held and dropped, rattled, overdriven, nasal.
  function horn() {
    const ac = au.ac;
    if (ac && ac.currentTime < hornEnd - 0.5) return;                   // still blaring
    ctx.emit('wreck:horn', { x: S.x, z: S.z });
    if (!ac) return;
    const t = ac.currentTime + 0.005;
    hornEnd = t + 1.05;
    if (!hornBus) {
      const sh = ac.createWaveShaper(), curve = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) curve[i] = Math.tanh(((i / 1023) * 2 - 1) * 3.5);
      sh.curve = curve; sh.oversample = '2x';
      const pk = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), g = ac.createGain();
      pk.type = 'peaking'; pk.frequency.value = 1150; pk.Q.value = 1.8; pk.gain.value = 9;
      lp.type = 'lowpass'; lp.frequency.value = 3400; g.gain.value = 0.16;
      sh.connect(pk).connect(lp).connect(g).connect(au.out);
      hornBus = sh;
    }
    const env = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
    for (const [type, k] of [['sawtooth', 1], ['square', 1.006]]) {
      const o = ac.createOscillator(), f = o.frequency;
      o.type = type;
      f.setValueAtTime(175 * k, t); f.exponentialRampToValueAtTime(420 * k, t + 0.24);
      f.linearRampToValueAtTime(432 * k, t + 0.6); f.exponentialRampToValueAtTime(238 * k, t + 0.98);
      o.connect(env); o.start(t); o.stop(t + 1.08);
    }
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(1.6, t + 0.04);
    env.gain.setValueAtTime(1.6, t + 0.86); env.gain.linearRampToValueAtTime(0, t + 1.04);
    lfo.type = 'square'; lfo.frequency.value = 31; lg.gain.value = 0.35;
    lfo.connect(lg).connect(env.gain); lfo.start(t); lfo.stop(t + 1.08);
    env.connect(hornBus);
  }
  function bump(k) {
    if (ctx.time - S.bumpT < 0.25) return;
    S.bumpT = ctx.time;
    S.bbv -= Math.min(k, 8) * 0.06;
    au.noise({ dur: 0.18, gain: Math.min(0.28, 0.035 * k), filter: 'lowpass', f: 240, q: 0.8, attack: 0.004 });
    au.tone({ type: 'square', f: 95, f1: 42, dur: 0.14, gain: Math.min(0.07, 0.01 * k), attack: 0.003 });
    if (k > 5) au.tone({ type: 'triangle', f: 1650, f1: 1400, dur: 0.22, gain: 0.025, attack: 0.002 });
  }
  function door() {
    au.noise({ dur: 0.09, gain: 0.09, filter: 'lowpass', f: 650, q: 0.7, attack: 0.003 });
    au.tone({ type: 'sine', f: 160, f1: 75, dur: 0.12, gain: 0.07, attack: 0.003 });
  }

  // ---------------------------------------------------------------- puffs: exhaust when slow, dust when sliding
  const PD = new Float32Array(NP * 8);        // x y z vx vy vz age life (life < 0: dust)
  let pNext = 0;
  function puff(lx, ly, lz, vx, vy, vz, life) {
    const fx = Math.sin(S.yaw), fz = -Math.cos(S.yaw), o = pNext * 8;
    pNext = (pNext + 1) % NP;
    PD[o] = S.x - fz * lx - fx * lz; PD[o + 1] = S.y + ly; PD[o + 2] = S.z + fx * lx - fz * lz;
    PD[o + 3] = vx; PD[o + 4] = vy; PD[o + 5] = vz; PD[o + 6] = 0; PD[o + 7] = life;
  }
  function stepPuffs(dt) {
    let alive = 0;
    const dr = Math.exp(-2.2 * dt);
    for (let i = 0; i < NP; i++) {
      const o = i * 8, life = PD[o + 7];
      if (!life) continue;
      PD[o + 6] += dt / Math.abs(life);
      if (PD[o + 6] >= 1) { PD[o + 7] = 0; puffU[i * 4 + 3] = -1; continue; }
      PD[o + 3] *= dr; PD[o + 5] *= dr; PD[o + 4] = PD[o + 4] * dr + 0.3 * dt;
      PD[o] += PD[o + 3] * dt; PD[o + 1] += PD[o + 4] * dt; PD[o + 2] += PD[o + 5] * dt;
      puffU[i * 4] = PD[o]; puffU[i * 4 + 1] = PD[o + 1]; puffU[i * 4 + 2] = PD[o + 2]; puffU[i * 4 + 3] = PD[o + 6] + (life < 0 ? 2 : 0);
      alive++;
    }
    return alive;
  }

  // ---------------------------------------------------------------- per frame visuals, sound, HUD
  function visuals(dt) {
    const v = Math.abs(S.vf), hx = Math.sin(S.yaw), hz = -Math.cos(S.yaw);
    S.flagSp += (clamp(S.vf / 12, 0, 1) - S.flagSp) * (1 - Math.exp(-2.5 * dt));
    S.sway += (clamp(-S.vf * S.w * 0.012, -0.35, 0.35) - S.sway) * (1 - Math.exp(-4 * dt));
    S.flagPh = (S.flagPh + dt * (3 + 20 * S.flagSp)) % (10 * Math.PI);
    uni.uFlag.value.set(S.flagPh, S.flagSp, S.sway, 0);
    S.lights += ((S.occupied && SU.uNight.value > 0.2 ? 1 : 0) - S.lights) * (1 - Math.exp(-6 * dt));
    S.brakeL += ((S.occupied && S.brake ? 1 : 0) - S.brakeL) * (1 - Math.exp(-14 * dt));
    uni.uLights.value = S.lights; uni.uBrake.value = S.brakeL;
    fxU.uBeam.value = S.lights; fxU.uTail.value = S.lights * 0.9 + S.brakeL * 0.7;

    if (S.occupied && ctx.camera.position.distanceToSquared(S.pos) < 22500) {
      if (v < 4 && (S.puffT -= dt) <= 0) {   // exhaust at idle and pulling away; at speed it would trail as a row of discs
        S.puffT = 0.2 - 0.13 * Math.max(0, S.thr);
        puff(-0.36, 0.28, 1.82, -hx * 1.1 + S.vx * 0.25 + (Math.random() - 0.5) * 0.3, 0.25, -hz * 1.1 + S.vz * 0.25 + (Math.random() - 0.5) * 0.3, 0.9 + Math.random() * 0.4);
      }
      const skid = !S.air && v > 4 && (S.slip > 0.14 || S.hand), launch = S.thr > 0.8 && v > 0.5 && v < 5 && !S.air;
      if ((skid || launch) && (S.dustT -= dt) <= 0) {
        S.dustT = skid ? 0.045 : 0.09;
        S.dustSide = -S.dustSide;
        puff(S.dustSide * HX, 0.1, HZ, S.vx * 0.2 + (Math.random() - 0.5) * 1.6, 0.6 + Math.random() * 0.4, S.vz * 0.2 + (Math.random() - 0.5) * 1.6, -1.4);
      }
      if (skid && (S.squealT -= dt) <= 0) {
        S.squealT = 0.11;
        const k = Math.min(1, S.slip * 3);
        au.tone({ type: 'triangle', f: 1180 + Math.random() * 120, f1: 1050, dur: 0.16, gain: 0.012 * k, attack: 0.02 });
        au.noise({ dur: 0.14, gain: 0.02 * k, filter: 'bandpass', f: 2200, q: 3, attack: 0.02 });
      }
    }
    const alive = stepPuffs(dt);
    fx.visible = S.lights > 0.003 || S.brakeL > 0.003 || alive > 0;

    if ((S.audioT -= dt) <= 0) { S.audioT = 1 / 15; engineTick(); }
    if (S.occupied && (S.panelT -= dt) <= 0) {
      S.panelT = 0.25;
      const g = S.vf < -0.3 ? 'R' : GEAR_NAME[S.gear];
      ctx.ui.panel('wreck', `<div class="rb-k">Ramblin' Wreck</div><b style="font-size:20px">${Math.round(v * 2.237)}</b> mph · ${g} · ${(S.odo / 1609.34).toFixed(1)} mi`, 'rb-veh');
    }
  }

  // ---------------------------------------------------------------- the avatar mode and the prompts
  function driveUpdate(dt) {
    if (input.pressed('reset')) {
      if (ctx.activity?.reset) ctx.activity.reset(); else { park(home.p, home.yaw); ctx.ui.toast('Back home at the Reck Garage'); }
    }
    if (input.pressed('horn')) horn();
    sim(dt, true);
    S.still = Math.abs(S.vf) < 0.3 ? S.still + dt : 0;
    if ((S.saveT -= dt) <= 0) { S.saveT = 20; ctx.save.set('wreck:odo', Math.round(S.odo)); }   // a closed tab keeps its miles
    if (S.wantExit && Math.abs(S.vf) < 1.2) { S.wantExit = false; getOut(); if (!S.occupied) return; }
    syncAvatar();
    const k = smooth(6, 22, Math.abs(S.vf));
    A.cam.dist = 7 + 1.4 * k; A.cam.height = 2.05; A.cam.fov = 58 + 13 * k; A.cam.shoulder = 0; A.cam.follow = true;
  }
  // Beside the driver's (left) door if it is free, else the other door, behind, in front: ground level with the car (not
  // a parapet top, which counts as floor, nor a drop) that the door reaches without crossing a wall. False if there is
  // none; made to leave anyway (another mode took over), the walker gets the most level spot.
  const EXITS = [[-1.45, 0.25], [1.45, 0.25], [-1.45, -0.9], [1.45, -0.9], [0, 2.8], [0, -2.6]];
  function exitSpot(out, force) {
    const fx = Math.sin(S.yaw), fz = -Math.cos(S.yaw);
    let best = Infinity, bx = S.x, bz = S.z;
    for (let pass = 0; pass < 2; pass++) {
      for (const [lx, lz] of EXITS) {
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
  A.modes.set('wreck', {
    label: 'Wreck',
    enter(c, from) {
      S.occupied = true; S.wantExit = false; S.enterFrame = ctx.frame; S.driven = true; S.settle = 0; S.still = 0;
      collide.remove('wreck:car');
      ctx.markers.delete('wreck');
      A.camYaw = S.yaw; A.camPitch = -0.2;   // start behind the car, whichever side you got in from
      syncAvatar();
      Object.assign(A.cam, { dist: 7, height: 2.05, fov: 58, shoulder: 0, follow: true });
      ctx.emit('ui:buttons', { owner: 'wreck', buttons: BUTTONS });
      door();
      engineStart();
      if (!S.told) {                         // the first time: a short title
        S.told = true;
        ctx.ui.banner("Ramblin' Wreck", '1930 Ford Model A Sport Coupe', 1800);
      }
    },
    exit(c, to) {
      S.occupied = false; S.wantExit = false; S.exitFrame = ctx.frame; S.settle = 1.5;
      exitSpot(A.pos, true);
      A.yaw = S.yaw; A.vel.set(0, 0, 0);
      ctx.emit('ui:buttons', { owner: 'wreck', buttons: [] });
      ctx.ui.panel('wreck', null);
      engineStop();
      door();
      ctx.save.set('wreck:odo', Math.round(S.odo));
    },
    update: driveUpdate,
  });
  ctx.interact.add({ id: 'wreck', pos: S.pos, r: 3.2, label: 'Drive the Wreck', when: () => A.mode === 'walk' && ctx.frame !== S.exitFrame, use: () => A.setMode('wreck') });
  // At speed Q pulls over (Q again carries on); stopped, it gets out if there is somewhere to stand.
  const exitP = new THREE.Vector3();
  const getOut = () => {
    if (Math.abs(S.vf) >= 1.2) {
      S.wantExit = !S.wantExit;
      ctx.ui.toast(S.wantExit ? `Pulling over… (${ctx.isTouch ? 'EXIT' : 'Q'} to cancel)` : 'Carry on', 1500);
    } else if (exitSpot(exitP)) A.setMode('walk');
    else ctx.ui.toast('No room to get out here', 1500);
  };
  // While driving the avatar sits on S.pos, so one of these two is always the nearest item and Q never reaches a prompt
  // outside. 'Get out' shows only once the car has stood still for a moment; otherwise the prompt is hidden (empty
  // label) so it does not sit over the car, and Q (or EXIT) still pulls over and gets out.
  const standing = () => S.occupied && S.still > 1.5 && ctx.frame !== S.enterFrame;
  ctx.interact.add({ id: 'wreck:exit', pos: S.pos, r: 4, out: true, label: 'Get out', when: () => standing() && !ctx.wreck.noExit, use: getOut });
  ctx.interact.add({ id: 'wreck:stop', pos: S.pos, r: 4, out: true, label: '', when: () => S.occupied && !standing() && !ctx.wreck.noExit, use: getOut });
  ctx.on('teleport', () => { if (S.occupied) park(A.pos, A.yaw); });   // rb.tp, map jumps: the car comes along

  ctx.wreck = {
    object: car, pos: S.pos,
    noExit: false,                                     // true takes 'Get out' off Q (the parade owns the key)
    set prize(on) { uni.uPrize.value = on ? 1 : 0; },  // the parade's gold pennants
    get yaw() { return S.yaw; }, get speed() { return S.vf; }, get occupied() { return S.occupied; },
    park(p, yaw) { park(p, yaw ?? S.yaw); },
    pushOut,
    // Other players' Wrecks (multiplayer): the same geometry with its own parked-pose uniforms, so it never follows this car.
    makeVisual() {
      const m = car.material.clone();
      m.uniforms = { ...car.material.uniforms, uBody: { value: new THREE.Matrix3() }, uBodyOff: { value: new THREE.Vector3() },
        uWheel: { value: new THREE.Vector4() }, uWheelY: { value: new THREE.Vector4() }, uFlag: { value: new THREE.Vector4() }, uLights: { value: 0 }, uBrake: { value: 0 }, uPrize: { value: 0 } };
      const o = new THREE.Mesh(car.geometry, m), u = m.uniforms;
      let spin = 0, phase = 0, air = 0;
      Object.assign(o.userData, { base: [HZ, HX], size: [BOX_HW, (BOX_NOSE + BOX_TAIL) / 2], animate(dt, r) {
        spin = (spin - (r.v / RW) * dt) % (Math.PI * 2);
        air += (clamp(r.v / 12, 0, 1) - air) * (1 - Math.exp(-2.5 * dt));
        phase = (phase + dt * (3 + 20 * air)) % (10 * Math.PI);
        u.uWheel.value.set(spin, -r.steer(WB), 0, 0);
        u.uFlag.value.set(phase, air, clamp(-r.v * r.turn * 0.012, -0.35, 0.35), 0);
        u.uLights.value = r.night; u.uBrake.value = r.brake;
      } });
      return o;
    },
  };
  readHome();
  park(home.p, home.yaw);
  leave({ pos: S.pos, home: home.p, out: () => !S.occupied && !S.settle && Math.hypot(S.x - home.p.x, S.z - home.p.z) > 4, back: () => park(home.p, home.yaw) });

  return {
    update(dt) {
      // The wreck_home landmark sets the anchor; adopt it whenever it appears, as long as nobody has driven off yet.
      if (!home.anchored && ctx.anchors.wreckHome) { readHome(); if (!S.driven) park(home.p, home.yaw); }
      if (ctx.state !== 'play') { if ((S.audioT -= dt) <= 0) { S.audioT = 1 / 15; engineTick(); } return; }
      if (!S.occupied) {
        if (S.settle > 0 || Math.abs(S.vf) > 0.05) {
          const t = ctx.area || ctx.terrain;   // left in another place than the one you are in (the airport, or the campus from there): it stops there
          if (S.x < t.x0 || S.x > t.xMax || S.z < t.z0 || S.z > t.zMax) S.settle = S.vx = S.vz = S.vf = 0; else { sim(dt, false); S.settle -= dt; }
          if (S.settle <= 0 && Math.abs(S.vf) <= 0.05) { S.settle = 0; collider(); }
        }
        // a waypoint once it stands, but not while it is right there on screen (10 / 12 m, so it does not flicker)
        const d = Math.hypot(A.pos.x - S.x, A.pos.z - S.z);
        if (S.settle || d < 10) ctx.markers.delete('wreck'); else if (d > 12) marker();
      }
      visuals(dt);
    },
  };
}
