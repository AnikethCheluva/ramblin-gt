// Reck Garage (OSM w1280334945), home of the Ramblin' Wreck beside the John Lewis Student Center, opened in March
// 2023: a one-storey glass box under a thin white roof plate that overhangs 1.8 m all round, the turntable inside the
// open east door, the lift at the closed west door, on a brick apron with a sunken gravel terrace and granite steps
// toward the lawn. research/wreck.md. Two meshes: everything opaque in one (surface kinds painted in the shader),
// the glass (transparent, no shadow) in the other.
import { kit } from './student_center.js';

export const meta = {
  key: 'wreck_home',
  name: 'Reck Garage',
  osmIds: ['w1280334945'],
  anchor: [-58.5, 134.2],
  facts: [
    "Home of the Ramblin' Wreck, opened with a ribbon-cutting on 7 March 2023",
    'A 1,000 sq ft net-zero glass pavilion with thirty 400 W solar panels on the roof',
    'Turntable inside the east door, car lift at the west end',
    '2024 AIA Georgia Design Award of Honor',
  ],
};

const K = { PLAIN: 0, PANEL: 1, GLASSO: 2, GLASSI: 3, FASCIA: 4, SOFFIT: 5, ROOF: 6, BRICK: 7, CONC: 8, GRAVEL: 9, GRANITE: 10, FLOOR: 11, CEIL: 12, INWALL: 13, TEXT: 14, LAMP: 15 };

// plan (research/wreck.md section 2, bays and door measured from photos 31, 33, 34, 50)
const X0 = -64.9, X1 = -52.1, Z0 = 130.6, Z1 = 137.8;      // glass box, outside faces
const RX0 = -66.7, RX1 = -50.3, RZ0 = 128.8, RZ1 = 139.6;  // roof plate
const DZ0 = 131.08, DZ1 = 135.81, JZ = 135.98;             // door opening (both ends), white jamb to JZ
const TURN = [-55.0, 133.45], LIFT = [-61.4, 133.45];
const ROW = 72 / 256;                                      // text atlas row height (texture v)

const FRAG = /* glsl */ `
varying vec4 vA;
varying vec4 vB;
uniform float uFY;
uniform vec3 uWarm, uLed, uB0, uB1, uB2, uMort, uMull, uGold, uSteel, uTT;
uniform vec4 uTurn, uLift, uBox, uEng1, uEng2;
uniform sampler2D uText;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float lines(float x, float p, float hw, float aa) { return thin(abs(fract(x / p + 0.5) - 0.5) * p, hw, aa); }
vec3 skyR(vec3 V, vec3 nn) { vec3 r = reflect(V, nn); return mix(horizonColor(r), uSkyMid, smoothstep(0.05, 0.6, r.y)) * smoothstep(-0.3, 0.05, r.y) + vec3(0.03) * (1.0 - smoothstep(-0.3, 0.05, r.y)); }
// warm light thrown on the paving at night: strongest off the north glass and out of the open east door
float pool(vec2 p) {
  vec2 d = abs(p - uBox.xy) - uBox.zw;
  float od = length(max(d, 0.0));
  float side = p.y < uBox.y - uBox.w ? 1.0 : (p.x > uBox.x + uBox.z && p.y < uBox.y + 1.6) ? 0.9 : 0.2;
  return side * exp(-0.55 * od);
}
// one row of the text atlas, uv in the unit square of its world rectangle
float txt(vec2 uv, float row) {
  float m = inside(uv.x, 0.0, 1.0, 0.002) * inside(uv.y, 0.0, 1.0, 0.002);
  return m * texture(uText, vec2(uv.x, row + (uv.y - 0.5) * ${ROW.toFixed(6)})).r;
}
`;

const FRAG_MAIN = /* glsl */ `
int kind = int(vA.x + 0.5);
float y = vWorld.y - uFY;
vec2 wp = vWorld.xz;
float u = vA.y;
float ay = max(fwidth(y), 1e-4), axz = max(max(fwidth(wp.x), fwidth(wp.y)), 1e-4), au = max(fwidth(u), 1e-4);
vec3 V = normalize(vWorld - uCamPos);
float fr = pow(1.0 - abs(dot(V, n)), 4.0);
float pl = pool(wp) * uNight;
if (kind == 0) {                                   // plain: frames, furniture, poles. p1 night glow, p2 day glow
  emissive += albedo * uWarm * (vA.z * uNight + vA.w);
} else if (kind == 1) {                            // pale grey wall panels: joints every p1, shadow gap at the base
  albedo *= 0.8 + 0.2 * smoothstep(0.0, 2.7, y) + 0.06 * (vnoise(vec2(u * 0.9, y * 0.6)) - 0.5);
  albedo *= 1.0 - 0.45 * lines(u, vA.z, 0.007, au);
  albedo *= 1.0 - 0.5 * (1.0 - smoothstep(0.015, 0.03 + ay, y));
  if (n.z > 0.5) {                                 // the fight-song lines cut into the south wall
    float e = txt(vec2((wp.x - uEng1.x) / (uEng1.y - uEng1.x), (y - uEng1.z) / (uEng1.w - uEng1.z)), 0.5)
            + txt(vec2((wp.x - uEng2.x) / (uEng2.y - uEng2.x), (y - uEng2.z) / (uEng2.w - uEng2.z)), ${(1 - 210 / 256).toFixed(6)});
    albedo = mix(albedo, vec3(1.0), 0.85 * min(e, 1.0));
  }
} else if (kind == 2) {                            // clerestory glass from outside: sky, mullions every p1, glow at night
  float mu = lines(u, vA.z, 0.03, au);
  albedo = mix(mix(vColor, skyR(V, n) * 0.5, 0.1 + 0.35 * fr), uMull, mu);
  emissive += (1.0 - mu) * (skyR(V, n) * 0.04 * (1.0 - uNight) + uWarm * 0.75 * uNight);
} else if (kind == 3) {                            // clerestory from inside: daylight through it
  float mu = lines(u, vA.z, 0.03, au);
  albedo = mix(vColor, uMull, mu);
  shadeK = 0.3;
  emissive += (1.0 - mu) * uSkyMid * 0.15 * (1.0 - uNight);
} else if (kind == 4) {                            // white fascia and head bands
  albedo *= 0.96 + 0.05 * vnoise(wp * 2.0 + y);
} else if (kind == 5) {                            // soffit: joints square to the wall, lit from the box at night
  float v = clamp((y - 3.75) / 0.7, 0.0, 1.0) * 1.8;
  shadeK = 0.6 * (0.9 + 0.1 * dot(normalize(n.xz + 1e-4), normalize(uSunDir.xz + 1e-4)));   // always shaded: dark band, a tone per face
  albedo *= (0.7 + 0.3 * smoothstep(0.0, 1.8, v)) * (1.0 - 0.6 * lines(u - vA.w, vB.x, 0.02, au));
  emissive += albedo * uWarm * uNight * vA.z * (0.1 + 0.8 * exp(-1.6 * v));
} else if (kind == 6) {                            // roof membrane with the 3 x 10 solar array in the middle
  vec2 q = (wp - uBox.xy) / vec2(1.02, 1.72);
  float pv = inside(q.x, -5.0, 5.0, axz) * inside(q.y, -1.5, 1.5, axz);
  float fl = max(lines(q.x, 1.0, 0.02, axz / 1.02), lines(q.y, 1.0, 0.012, axz / 1.72));
  vec3 pc = mix(mix(vec3(0.02, 0.026, 0.045), skyR(V, n) * 0.35, 0.25 + 0.5 * fr), vec3(0.55), fl);
  albedo = mix(albedo * (0.95 + 0.08 * vnoise(wp * 0.7)), pc, pv);
} else if (kind == 7) {                            // brick pavers: running bond, per-brick colour fading with distance
  vec2 b = wp / vec2(0.2, 0.1);
  b.x += 0.5 * mod(floor(b.y), 2.0);
  vec2 cell = floor(b);
  float h = hash2(cell + 13.0);
  vec3 bc = (h < 0.4 ? uB0 : h < 0.8 ? uB1 : uB2) * (0.88 + 0.24 * hash2b(cell));
  albedo = mix((uB0 + uB1 + uB2) * 0.32, bc, 1.0 - smoothstep(0.01, 0.04, axz));
  vec2 f = (0.5 - abs(fract(b) - 0.5)) * vec2(0.2, 0.1);
  albedo = mix(albedo, uMort, 0.7 * max(thin(f.x, 0.004, axz), thin(f.y, 0.004, axz)));
  albedo *= 0.9 + 0.15 * vnoise(wp * 0.35);
  emissive += albedo * uWarm * 0.9 * pl;
} else if (kind == 8) {                            // concrete: saw-cut slabs, brick bands across every p1 m
  albedo *= 0.92 + 0.12 * fbm3(wp * 0.6);
  albedo *= 1.0 - 0.2 * max(lines(wp.x - vA.w, 1.28, 0.006, axz), lines(wp.y - vB.y, 1.3, 0.006, axz));
  float band = max(inside(fract((wp.x - vA.w) / max(vA.z, 0.01)) * vA.z, 0.0, 0.2, axz), max(inside(wp.y, vB.x, vB.y, axz), inside(wp.y, vB.z, vB.w, axz)));
  albedo = mix(albedo, uB0 * (0.9 + 0.2 * vnoise(wp * 3.0)), band * step(0.0, vA.z));
  emissive += albedo * uWarm * 0.9 * pl;
} else if (kind == 9) {                            // dark gravel
  float g = hash2(floor(wp * 30.0));
  albedo = mix(albedo, albedo * mix(0.7, 1.35, g), 1.0 - smoothstep(0.02, 0.06, axz)) * (0.9 + 0.2 * vnoise(wp * 1.3));
  emissive += albedo * uWarm * 0.9 * pl;
} else if (kind == 10) {                           // granite: mottled, speckled, joints every 1.2 m
  float sp = hash2(floor(wp * 60.0 + y * 37.0));
  albedo *= 0.88 + 0.2 * vnoise(wp * 2.0 + y * 3.0) + 0.12 * (sp - 0.5) * (1.0 - smoothstep(0.01, 0.03, axz));
  albedo *= 1.0 - 0.3 * (abs(n.y) > 0.5 ? lines(wp.x, 1.2, 0.004, axz) : lines(u, 1.2, 0.004, au));
  emissive += albedo * uWarm * 0.6 * pl;
} else if (kind == 11) {                           // garage floor: turntable and lift bay set into it
  shadeK = 0.3;                                    // indoors: lit only through the glass and doors by day
  albedo *= 0.94 + 0.08 * vnoise(wp * 0.8);
  vec2 q = wp - uTurn.xy;
  float r = length(q);
  vec2 dq = vec2(q.x + q.y, q.y - q.x) * 0.7071;
  float tread = max(lines(dq.x, 0.12, 0.012, axz), lines(dq.y, 0.12, 0.012, axz)) * (1.0 - smoothstep(0.01, 0.03, axz));
  albedo = mix(albedo, uTT * (0.9 + 0.35 * tread), inside(r, -1.0, uTurn.z, axz));
  albedo = mix(albedo, uSteel, thin(abs(r - uTurn.z + 0.06), 0.06, axz));
  albedo *= 1.0 - 0.6 * thin(abs(r - uTurn.z - 0.015), 0.012, axz);
  vec2 lq = abs(wp - uLift.xy);
  float bay = inside(lq.x, -1.0, uLift.z, axz) * inside(lq.y, -1.0, uLift.w, axz);
  float trim = bay * (1.0 - inside(lq.x, -1.0, uLift.z - 0.09, axz) * inside(lq.y, -1.0, uLift.w - 0.09, axz));
  albedo = mix(albedo, uSteel * 0.55, inside(lq.x, -1.0, uLift.z - 0.25, axz) * inside(abs(lq.y - 0.62), -1.0, 0.27, axz));
  albedo = mix(albedo, uGold, trim);
  emissive += albedo * uWarm * (0.05 + 0.5 * uNight);
} else if (kind == 12) {                           // black mesh ceiling with LED strips running north-south
  albedo *= 1.0 + 0.6 * max(lines(wp.x, 0.1, 0.006, axz), lines(wp.y, 0.1, 0.006, axz)) * (1.0 - smoothstep(0.01, 0.03, axz));
  float led = lines(wp.x - uBox.x - 1.065, 2.13, 0.035, axz) * inside(abs(wp.y - uBox.y), -1.0, 3.1, axz);
  emissive += uLed * (led * (1.2 + 1.5 * uNight) + 0.2 * uNight);   // the lit grid reads between the strips at night
} else if (kind == 13) {                           // closets lining the solid walls: grey below, white above
  shadeK = 0.3;
  albedo = mix(albedo, vec3(0.78), smoothstep(1.24, 1.26, y));
  albedo *= 1.0 - 0.3 * lines(u, 0.64, 0.004, au) - 0.25 * thin(abs(y - 1.25), 0.004, ay);
  emissive += albedo * uLed * (0.04 + 0.8 * uNight);
} else if (kind == 14) {                           // monument sign face: dark capitals, lit at night
  float uu = (wp.x - vB.x) / (vB.y - vB.x);
  if (vA.w < 0.0) uu = 1.0 - uu;
  float m = txt(vec2(uu, (vWorld.y - vB.z) / (vB.w - vB.z)), vA.z);
  albedo = mix(albedo, vec3(0.02, 0.025, 0.03), m);
  emissive += albedo * uWarm * 0.5 * uNight;
} else {                                           // lamp heads
  emissive += uLed * vA.z * (n.y < -0.5 ? 1.0 : 0.3) * (0.02 + 3.0 * uNight);
}
`;

// Glass: tinted, reflects a treeline and the sky by day, lets the lit interior through at night.
const GLASS = /* glsl */ `
vec3 V = normalize(vWorld - uCamPos);
float fr = 0.06 + 0.94 * pow(1.0 - abs(dot(V, n)), 5.0);
vec3 r = reflect(V, n);
float nz = vnoise(vWorld.xz * 0.5 + vWorld.y * 0.4);
float tl = smoothstep(0.09, 0.13, r.y + 0.05 * (nz - 0.5));    // reflected treeline, sky from about 6 degrees up
vec3 sky = mix(mix(vec3(0.025, 0.035, 0.025), vec3(0.08, 0.1, 0.07), vnoise(vWorld.xz * 1.7 + vWorld.y * 2.1)), mix(horizonColor(r), uSkyMid, smoothstep(0.2, 0.6, r.y)), tl);
albedo = vColor * 0.45;
emissive += sky * (0.45 + 0.55 * fr) * (1.0 - uNight) + uWarm * 0.16 * uNight;
alpha = mix(0.68 + 0.3 * fr, 0.1 + 0.4 * fr, uNight);
`;

// Text atlas: 'RECK GARAGE' (row at canvas y 40) and the two engraved lines (y 128 and 210), white on black.
function textAtlas(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = '#fff'; g.textBaseline = 'middle';
  g.font = '700 54px "Helvetica Neue", Helvetica, Arial, sans-serif';
  const l1 = "I'M A RAMBLIN' WRECK FROM GEORGIA TECH", l2 = 'AND A HELL OF AN ENGINEER';
  const s = 1000 / g.measureText(l1).width;
  g.textAlign = 'left';
  g.setTransform(s, 0, 0, 1, 12, 128); g.fillText(l1, 0, 0);
  g.setTransform(s, 0, 0, 1, 12, 210); g.fillText(l2, 0, 0);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.textAlign = 'center';
  g.fillText('RECK GARAGE', 512, 40);
  const signPx = g.measureText('RECK GARAGE').width;
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace; t.format = THREE.RedFormat;
  t.anisotropy = 4;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return { t, signPx };
}

export async function build(ctx) {
  const { THREE, look } = ctx;
  const H = ctx.heightAt;
  const col = ctx.collide;
  const k = kit(ctx), G = kit(ctx);
  const F = (r) => new Float32Array(r.flat());
  const ID = 'wreck_home:';
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const maxH = (x0, z0, x1, z1) => {
    let m = -Infinity;
    for (let x = x0; x <= x1 + 1e-6; x += 0.5) for (let z = z0; z <= z1 + 1e-6; z += 0.5) m = Math.max(m, H(x, z));
    return m;
  };

  // ------------------------------------------------ levels: floor and brick apron are one level, clear of the ground
  const FY = Math.max(maxH(RX0, RZ0, RX1, RZ1) + 0.18, maxH(-77, 124.2, -47, 140.6) + 0.1);
  const L1 = Math.max(FY - 0.45, maxH(-68.5, 124.2, -49.5, 128.6) + 0.03);   // sunken gravel terrace
  const r3 = (FY - L1) / 3;                                                  // three granite steps
  const LB = Math.max(L1 - 0.2, maxH(-58.5, 123.7, -49.5, 124.2) + 0.05);   // and one down to the lawn in front of them
  const Y = (h) => FY + h;
  const hP = (x, z) => Math.max(H(x, z) + 0.07, FY - Math.max(0, x + 47) * 0.15);   // east apron ramps down to the path

  // ------------------------------------------------ helpers (absolute heights)
  const wN = (x0, x1, z, y0, y1, u0 = 0) => k.wall(x0, z, x1, z, y0, y1, u0);   // faces north (-z)
  const wS = (x0, x1, z, y0, y1, u0 = 0) => k.wall(x1, z, x0, z, y0, y1, u0);   // faces south
  const wE = (z0, z1, x, y0, y1, u0 = 0) => k.wall(x, z0, x, z1, y0, y1, u0);   // faces east (+x)
  const wW = (z0, z1, x, y0, y1, u0 = 0) => k.wall(x, z1, x, z0, y0, y1, u0);   // faces west
  const flat = (x0, z0, x1, z1, y, dir = 1, m = k) => m.face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, dir, 0]);
  const box = (x0, z0, x1, z1, y0, y1, top = true) => k.box(x0, z0, x1, z1, y0, y1, top);
  const box6 = (x0, z0, x1, z1, y0, y1) => { k.box(x0, z0, x1, z1, y0, y1); flat(x0, z0, x1, z1, y0, -1); };
  // integer metre breaks (the 5 m terrain grid's lines) between a and b
  const ticks = (a, b) => { const t = [a]; for (let v = Math.floor(a) + 1; v < b; v++) if (v - a > 0.05 && b - v > 0.05) t.push(v); t.push(b); return t; };
  // height field over a rectangle, split like the terrain triangles so it never dips under the ground it follows
  const sheet = (x0, x1, z0, z1, hf) => {
    const xs = ticks(x0, x1), zs = ticks(z0, z1);
    const p = (x, z) => [x, hf(x, z), z];
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) {
      const a = p(xs[i], zs[j]), b = p(xs[i + 1], zs[j]), c = p(xs[i], zs[j + 1]), e = p(xs[i + 1], zs[j + 1]);
      for (const t of [[a, c, b], [b, c, e]]) {
        const s = [t[1][0] - t[0][0], t[1][1] - t[0][1], t[1][2] - t[0][2]], w = [t[2][0] - t[0][0], t[2][1] - t[0][1], t[2][2] - t[0][2]];
        let nn = [s[1] * w[2] - s[2] * w[1], s[2] * w[0] - s[0] * w[2], s[0] * w[1] - s[1] * w[0]];
        const L = Math.hypot(nn[0], nn[1], nn[2]) * Math.sign(nn[1]);
        nn = nn.map((q) => q / L);
        k.face(t, nn);
      }
    }
  };
  // plinth faces from a top edge down to 0.3 m below grade
  const curX = (x0, x1, z, top, dz) => {
    const xs = ticks(x0, x1);
    for (let i = 0; i + 1 < xs.length; i++) {
      const a = xs[i], b = xs[i + 1];
      k.face([[a, H(a, z) - 0.3, z], [b, H(b, z) - 0.3, z], [b, top(b, z), z], [a, top(a, z), z]], [0, 0, dz], [a, b, b, a]);
    }
  };
  const curZ = (z0, z1, x, top, dx) => {
    const zs = ticks(z0, z1);
    for (let i = 0; i + 1 < zs.length; i++) {
      const a = zs[i], b = zs[i + 1];
      k.face([[x, H(x, a) - 0.3, a], [x, H(x, b) - 0.3, b], [x, top(x, b), b], [x, top(x, a), a]], [dx, 0, 0], [a, b, b, a]);
    }
  };
  const cFY = () => FY, cL1 = () => L1;

  // ------------------------------------------------ site: brick apron, concrete walk and ramp, sunken terrace
  k.S(K.BRICK, '#A96446');
  k.flat([[-77, 124.2], [-68.5, 124.2], [-68.5, 128.6], [-49.5, 128.6], [-49.5, 124.2], [-47, 124.2], [-47, 137.8], [-77, 137.8]], FY, 1, [rect(X0, Z0, X1, Z1)]);
  k.S(K.CONC, '#CFC9BB', { p1: 2.56, p2: X0 - 0.1, b: [137.8, 138.0, 140.4, 140.6] });
  flat(-77, 137.8, -47, 140.6, FY);
  k.S(K.BRICK, '#A96446');
  sheet(-47, -44.6, 124.2, 137.8, hP);
  k.S(K.CONC, '#CFC9BB', { p1: 2.56, p2: X0 - 0.1, b: [137.8, 138.0, 140.4, 140.6] });
  sheet(-47, -44.6, 137.8, 140.6, hP);
  k.S(K.GRAVEL, '#6E6B63');
  flat(-68.5, 124.7, -49.5, 127.8, L1);
  flat(-68.5, 127.8, -58.5, 128.6, L1);
  k.S(K.GRANITE, '#C6C2B8');
  flat(-68.5, 124.2, -49.5, 124.7, L1);                       // lawn-step cap
  flat(-58.5, 128.2, -49.5, 128.6, FY - r3);                  // treads
  flat(-58.5, 127.8, -49.5, 128.2, FY - 2 * r3);
  flat(-58.5, 123.7, -49.5, 124.2, LB);
  k.S(K.GRANITE, '#B0AA9D');
  wN(-58.5, -49.5, 128.6, FY - r3, FY);                       // risers
  wN(-58.5, -49.5, 128.2, FY - 2 * r3, FY - r3);
  wN(-58.5, -49.5, 127.8, L1, FY - 2 * r3);
  k.face([[-58.5, L1, 127.8], [-58.5, L1, 128.6], [-58.5, FY - 2 * r3, 128.6], [-58.5, FY - 2 * r3, 127.8]], [-1, 0, 0]);
  k.face([[-58.5, FY - 2 * r3, 128.2], [-58.5, FY - 2 * r3, 128.6], [-58.5, FY - r3, 128.6], [-58.5, FY - r3, 128.2]], [-1, 0, 0]);
  wN(-68.5, -58.5, 128.6, L1, FY);                            // seat wall
  wE(124.2, 128.6, -68.5, L1, FY);                            // cheek walls
  wW(124.2, 128.6, -49.5, L1, FY);
  k.S(K.GRANITE, '#A39E93');                                  // plinth edges round the whole site
  curZ(124.2, 140.6, -77, cFY, -1);
  curX(-58.5, -49.5, 123.7, () => LB, -1); curZ(123.7, 124.2, -58.5, () => LB, -1); curZ(123.7, 124.2, -49.5, () => LB, 1);
  curX(-77, -68.5, 124.2, cFY, -1); curX(-68.5, -49.5, 124.2, cL1, -1); curX(-49.5, -47, 124.2, cFY, -1); curX(-47, -44.6, 124.2, hP, -1);
  curZ(124.2, 140.6, -44.6, hP, 1);
  curX(-77, -47, 140.6, cFY, 1); curX(-47, -44.6, 140.6, hP, 1);
  k.S(K.GRANITE, '#B0AA9D');
  box(-49.8, 137.95, -47.2, 138.6, FY, Y(0.55));              // granite block on the walk

  // ------------------------------------------------ the glass box
  k.S(K.FLOOR, '#3A3D40'); flat(X0, Z0, X1, Z1, FY);
  k.S(K.CEIL, '#1E1F21'); flat(X0, Z0, X1, Z1, Y(3.55), -1);
  k.S(K.FASCIA, '#E9E7E0'); flat(X0, Z0, X1, Z1, Y(4.5), -1);  // inside of the roof plate, above the ceiling
  // north: full-height glass in ten bays between the corner piers, black mullions and transom
  const NX0 = X0 + 0.45, NX1 = X1 - 0.45, bay = (NX1 - NX0) / 10;
  k.S(K.PLAIN, '#2B2B2B');
  box(NX0, Z0, NX1, Z0 + 0.14, FY, Y(0.08));
  box6(NX0, Z0 + 0.02, NX1, Z0 + 0.12, Y(2.79), Y(2.85));
  box6(NX0, Z0, NX1, Z0 + 0.14, Y(3.58), Y(3.75));
  for (let i = 1; i < 10; i++) { const x = NX0 + i * bay; box(x - 0.03, Z0, x + 0.03, Z0 + 0.14, Y(0.08), Y(3.58), false); }
  G.S(0, '#55656E');
  G.face([[NX0, Y(0.08), Z0 + 0.07], [NX1, Y(0.08), Z0 + 0.07], [NX1, Y(3.58), Z0 + 0.07], [NX0, Y(3.58), Z0 + 0.07]], [0, 0, -1]);
  k.S(K.PLAIN, '#E8E8E4');
  box(X0, Z0, X0 + 0.45, DZ0, FY, Y(3.75), false);           // corner piers
  box(X1 - 0.45, Z0, X1, DZ0, FY, Y(3.75), false);
  // south wall: panels with the engraving, white sill, clerestory, head band; closets inside
  k.S(K.PANEL, '#C9C5BD', { p1: 1.28 }); wS(X0, X1, Z1, FY, Y(2.7));
  k.S(K.PLAIN, '#E8E8E4'); wS(X0, X1, Z1, Y(2.7), Y(2.76));
  k.S(K.GLASSO, '#2F3A40', { p1: 1.28 }); wS(X0, X1, Z1, Y(2.76), Y(3.6));
  k.S(K.FASCIA, '#F2F2EC'); wS(X0, X1, Z1, Y(3.6), Y(3.75));
  k.S(K.INWALL, '#8E9296'); wN(X0 + 0.25, X1 - 0.25, Z1 - 0.25, FY, Y(2.7));
  k.S(K.GLASSI, '#56646C', { p1: 1.28 }); wN(X0 + 0.25, X1 - 0.25, Z1 - 0.25, Y(2.7), Y(3.55));
  // ends: solid strip south of the door, white jamb, and the clerestory band carried over the 3 m door head
  const DH = 3.0;
  for (const s of [1, -1]) {
    const xo = s > 0 ? X1 : X0, xi = xo - 0.25 * s;
    const out = s > 0 ? wE : wW, inn = s > 0 ? wW : wE;
    k.S(K.PANEL, '#C9C5BD', { p1: 0.91 }); out(JZ, Z1, xo, FY, Y(2.7));
    k.S(K.PLAIN, '#E8E8E4'); out(JZ, Z1, xo, Y(2.7), Y(2.76));
    k.S(K.GLASSO, '#2F3A40', { p1: 0.91 }); out(JZ, Z1, xo, Y(2.76), Y(3.6));
    k.S(K.GLASSO, '#2F3A40', { p1: 1.18 }); out(DZ0, DZ1, xo, Y(DH + 0.08), Y(3.6));
    k.S(K.FASCIA, '#F2F2EC'); out(DZ0, Z1, xo, Y(3.6), Y(3.75));
    k.S(K.INWALL, '#8E9296'); inn(JZ, Z1 - 0.25, xi, FY, Y(2.7));
    k.S(K.GLASSI, '#56646C', { p1: 0.91 }); inn(JZ, Z1 - 0.25, xi, Y(2.7), Y(3.55));
    k.S(K.GLASSI, '#56646C', { p1: 1.18 }); inn(DZ0, DZ1, xi, Y(DH), Y(3.55));
    k.S(K.PLAIN, '#E8E8E4');
    box(Math.min(xo + 0.02 * s, xo - 0.3 * s), DZ1, Math.max(xo + 0.02 * s, xo - 0.3 * s), JZ, FY, Y(3.75), false);
    out(DZ0, DZ1, xo, Y(DH), Y(DH + 0.08));                     // white door head
    flat(Math.min(xo, xi), DZ0, Math.max(xo, xi), DZ1, Y(DH), -1);
  }
  // west door, closed: one glass panel in a white 4 x 5 grid
  k.S(K.PLAIN, '#E8E8E4');
  for (let i = 0; i <= 4; i++) { const z = DZ0 + (i * (DZ1 - DZ0)) / 4; box(X0 + 0.07, Math.max(DZ0, z - 0.03), X0 + 0.13, Math.min(DZ1, z + 0.03), FY, Y(DH), false); }
  for (let j = 0; j <= 5; j++) { const h = (j * DH) / 5; box6(X0 + 0.07, DZ0, X0 + 0.13, DZ1, Y(Math.max(0, h - 0.03)), Y(Math.min(DH, h + 0.03))); }
  G.face([[X0 + 0.1, FY, DZ0], [X0 + 0.1, FY, DZ1], [X0 + 0.1, Y(DH), DZ1], [X0 + 0.1, Y(DH), DZ0]], [-1, 0, 0]);
  // east door, raised: the pivoting panel lies level just under the head, a third inside, two thirds out as a canopy
  const cy0 = Y(DH - 0.1), cy1 = Y(DH - 0.04), cx0 = X1 - 1.0, cx1 = X1 + 2.0, cz0 = DZ0 + 0.06, cz1 = DZ1 - 0.06;
  for (let i = 0; i <= 4; i++) { const z = cz0 + (i * (cz1 - cz0)) / 4; box6(cx0, Math.max(cz0, z - 0.03), cx1, Math.min(cz1, z + 0.03), cy0, cy1); }
  for (let j = 0; j <= 5; j++) { const x = cx0 + (j * (cx1 - cx0)) / 5; box6(Math.max(cx0, x - 0.03), cz0, Math.min(cx1, x + 0.03), cz1, cy0, cy1); }
  G.face([[cx0, Y(DH - 0.07), cz0], [cx1, Y(DH - 0.07), cz0], [cx1, Y(DH - 0.07), cz1], [cx0, Y(DH - 0.07), cz1]], [0, 1, 0]);
  // inside: white counter run along the north glass, blue display case on the south wall
  k.S(K.PLAIN, '#F0F0EC', { p1: 0.45, p2: 0.05 });
  box(NX0, Z0 + 0.15, NX0 + 4 * bay, Z0 + 0.75, FY, Y(0.95));
  k.S(K.PLAIN, '#DADAD5', { p1: 0.3 });
  box6(NX0, Z0 + 0.13, NX0 + 4 * bay + 0.02, Z0 + 0.78, Y(0.95), Y(1.0));
  k.S(K.PLAIN, '#4A6C90', { p1: 0.6, p2: 0.03 });
  box(-59.2, Z1 - 0.75, -57.6, Z1 - 0.25, FY, Y(2.2));

  // ------------------------------------------------ roof plate: thin white edge, soffit sloping up to it, solar array
  k.S(K.ROOF, '#D9D8D2'); flat(RX0, RZ0, RX1, RZ1, Y(4.6));
  k.S(K.FASCIA, '#F2F2EC');
  wN(RX0, RX1, RZ0, Y(4.45), Y(4.6)); wS(RX0, RX1, RZ1, Y(4.45), Y(4.6));
  wE(RZ0, RZ1, RX1, Y(4.45), Y(4.6)); wW(RZ0, RZ1, RX0, Y(4.45), Y(4.6));
  const yw = Y(3.75), ye = Y(4.45), nl = Math.hypot(1.8, 0.7), ny = -1.8 / nl, nh = 0.7 / nl;
  // joints run out from the wall head on the wall's panel module (1.28 m long sides, 1.2 m ends)
  const sof = (pts, nrm, s, us, mod, ph) => { k.S(K.SOFFIT, '#B4B0A8', { p1: s, p2: ph, b: [mod, 0, 0, 0] }); k.face(pts, nrm, us); };
  const ux = [X0 - RX0, X1 - RX0, RX1 - RX0, 0], uz = [Z0 - RZ0, Z1 - RZ0, RZ1 - RZ0, 0];
  sof([[X0, yw, Z0], [X1, yw, Z0], [RX1, ye, RZ0], [RX0, ye, RZ0]], [0, ny, -nh], 1.0, ux, 1.28, X0 - RX0);
  sof([[X0, yw, Z1], [X1, yw, Z1], [RX1, ye, RZ1], [RX0, ye, RZ1]], [0, ny, nh], 0.3, ux, 1.28, X0 - RX0);
  sof([[X1, yw, Z0], [X1, yw, Z1], [RX1, ye, RZ1], [RX1, ye, RZ0]], [nh, ny, 0], 0.85, uz, 1.2, Z0 - RZ0);
  sof([[X0, yw, Z0], [X0, yw, Z1], [RX0, ye, RZ1], [RX0, ye, RZ0]], [-nh, ny, 0], 0.5, uz, 1.2, Z0 - RZ0);

  // ------------------------------------------------ fittings: pole lights, lantern, monument sign, furniture
  const lamp = (x, z, y0) => {
    k.S(K.PLAIN, '#18191A'); box(x - 0.06, z - 0.06, x + 0.06, z + 0.06, y0, y0 + 4.0, false);
    k.S(K.LAMP, '#18191A', { p1: 1 }); box6(x - 0.1, z - 0.3, x + 0.1, z + 0.3, y0 + 4.0, y0 + 4.16);
    col.addCircle(x, z, 0.12, { top: y0 + 4.16, bottom: y0 - 1, id: ID + 'lamp', walkable: false }, 8);
  };
  lamp(-60.3, 126.4, L1); lamp(-47.6, 129.6, FY); lamp(-74.0, 127.5, FY); lamp(-71.5, 136.5, FY);
  {
    const x = -67.5, z = 141.4, y0 = H(x, z);
    k.S(K.PLAIN, '#18191A');
    box(x - 0.09, z - 0.09, x + 0.09, z + 0.09, y0 - 0.2, y0 + 0.45);
    box(x - 0.045, z - 0.045, x + 0.045, z + 0.045, y0 + 0.45, y0 + 3.0, false);
    box6(x - 0.13, z - 0.13, x + 0.13, z + 0.13, y0 + 3.0, y0 + 3.06);
    k.rbox(x, z, 0.17, 0.17, Math.PI / 4, y0 + 3.48, y0 + 3.56);
    box(x - 0.04, z - 0.04, x + 0.04, z + 0.04, y0 + 3.56, y0 + 3.72);
    k.S(K.LAMP, '#25292D', { p1: 3 }); box(x - 0.11, z - 0.11, x + 0.11, z + 0.11, y0 + 3.06, y0 + 3.48, false);
    col.addCircle(x, z, 0.12, { top: y0 + 3.72, bottom: y0 - 1, id: ID + 'lantern', walkable: false }, 8);
  }
  const atlas = textAtlas(THREE);
  {
    k.S(K.GRANITE, '#8C887E'); box(-48.75, 125.2, -46.45, 125.55, FY, Y(0.2));
    k.S(K.PLAIN, '#F4F3EE'); box(-48.7, 125.25, -46.5, 125.5, Y(0.2), Y(1.0));
    const sw = (1.5 * 1024) / atlas.signPx, sh = (sw * 72) / 1024, sy = Y(0.62);
    k.S(K.TEXT, '#F4F3EE', { p1: 1 - 40 / 256, p2: -1, b: [-47.6 - sw / 2, -47.6 + sw / 2, sy - sh / 2, sy + sh / 2] });
    k.face([[-48.7, Y(0.2), 125.23], [-46.5, Y(0.2), 125.23], [-46.5, Y(1.0), 125.23], [-48.7, Y(1.0), 125.23]], [0, 0, -1]);
    col.addBox(-47.6, 125.375, 1.15, 0.175, 0, { top: Y(1.0), bottom: FY - 1, id: ID + 'sign', walkable: false });
  }
  const chair = (x, z, y0, a) => {       // a: compass bearing from the table to the chair
    const r = Math.PI - a, sx = Math.sin(a), sz = -Math.cos(a);
    k.rbox(x, z, 0.22, 0.22, r, y0 + 0.42, y0 + 0.46);
    k.rbox(x + sx * 0.2, z + sz * 0.2, 0.22, 0.02, r, y0 + 0.46, y0 + 0.85);
    k.rbox(x, z, 0.03, 0.03, r, y0, y0 + 0.42, false);
  };
  const table = (x, z, y0, seats) => {
    k.S(K.PLAIN, '#F0F0EE');
    box6(x - 0.4, z - 0.4, x + 0.4, z + 0.4, y0 + 0.72, y0 + 0.75);
    box(x - 0.05, z - 0.05, x + 0.05, z + 0.05, y0, y0 + 0.72, false);
    for (const a of seats) chair(x + Math.sin(a) * 0.7, z - Math.cos(a) * 0.7, y0, a);
    col.addCircle(x, z, 0.45, { top: y0 + 0.75, bottom: y0 - 1, id: ID + 'table' }, 8);
  };
  const lounger = (x, z, y0) => {
    k.S(K.PLAIN, '#F0F0EE');
    box(x - 0.3, z - 0.85, x + 0.3, z + 0.35, y0 + 0.26, y0 + 0.32);
    box(x - 0.26, z - 0.8, x + 0.26, z + 0.3, y0, y0 + 0.26, false);
    k.beam([x, y0 + 0.3, z + 0.32], [x, y0 + 0.78, z + 0.85], 0.6, 0.05);
    col.addBox(x, z, 0.32, 0.9, 0, { top: y0 + 0.36, bottom: y0 - 1, id: ID + 'lounger' });
  };
  const P = Math.PI;
  table(-61.8, 129.5, FY, [P / 2, -P / 2]);
  table(-63.5, 126.4, L1, [0, P / 2, -P / 2]);
  table(-55.0, 126.0, L1, [P, P / 2, -P / 2]);
  table(-48.4, 127.0, FY, [P / 2, -P / 2]);
  table(-72.5, 130.5, FY, [0, P / 2, -P / 2]);
  table(-73.0, 134.5, FY, [P, P / 2, -P / 2]);
  lounger(-67.6, 126.5, L1); lounger(-66.6, 126.5, L1);

  // ------------------------------------------------ materials and meshes
  const pars = 'attribute vec4 aA; attribute vec4 aB; varying vec4 vA; varying vec4 vB;';
  const U = (h) => ({ value: look.linV(h) });
  const e1 = 3.6 * 1024 / 1000, ex = 12 / 1024 * e1;          // engraved lines: 3.6 m of text, caps about 10 cm
  const mat = look.litMaterial({
    vertexColors: true,
    vertexPars: pars,
    vertexMain: 'vA = aA; vB = aB;',
    fragmentPars: FRAG,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uFY: { value: FY },
      uWarm: U('#FFD7A0'), uLed: U('#FFF1DE'),
      uB0: U('#7E4632'), uB1: U('#A96446'), uB2: U('#B8704E'), uMort: U('#B9B1A2'),
      uMull: U('#2B2B2B'), uGold: U('#E0B030'), uSteel: U('#8A8E92'), uTT: U('#5F6266'),
      uTurn: { value: new THREE.Vector4(TURN[0], TURN[1], 2.2, 0) },
      uLift: { value: new THREE.Vector4(LIFT[0], LIFT[1], 2.3, 1.25) },
      uBox: { value: new THREE.Vector4((X0 + X1) / 2, (Z0 + Z1) / 2, (X1 - X0) / 2, (Z1 - Z0) / 2) },
      uEng1: { value: new THREE.Vector4(-59.6 - ex, -59.6 - ex + e1, 1.62 - 0.1, 1.62 + 0.1) },
      uEng2: { value: new THREE.Vector4(-56.8 - ex, -56.8 - ex + e1, 1.33 - 0.1, 1.33 + 0.1) },
      uText: { value: atlas.t },
    },
  });
  const gmat = look.litMaterial({
    vertexColors: true,
    vertexPars: pars,
    vertexMain: 'vA = aA; vB = aB;',
    fragmentPars: 'varying vec4 vA; varying vec4 vB; uniform vec3 uWarm;',
    fragmentMain: GLASS,
    uniforms: { uWarm: U('#FFD7A0') },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const group = new THREE.Group();
  group.name = 'wreck_home';
  const main = k.mesh(mat);
  group.add(main);
  ctx.castShadow(main);
  group.add(G.mesh(gmat));

  // ------------------------------------------------ collision: thin walls, open east door, walkable apron and steps
  const wall = (name, x0, z0, x1, z1, top = Y(3.75)) => col.addPolygon(F(rect(x0, z0, x1, z1)), { top, bottom: FY - 1, id: ID + name, walkable: false });
  wall('north-glass', X0, Z0 - 0.05, X1, Z0 + 0.2);
  wall('south-wall', X0, Z1 - 0.25, X1, Z1);
  wall('east-wall', X1 - 0.3, DZ1, X1 + 0.02, Z1);
  wall('west-wall', X0 - 0.02, DZ1, X0 + 0.3, Z1);
  wall('ne-pier', X1 - 0.45, Z0, X1, DZ0);
  wall('nw-pier', X0, Z0, X0 + 0.45, DZ0);
  wall('west-door', X0, DZ0, X0 + 0.15, DZ1);
  wall('display', -59.2, Z1 - 0.75, -57.6, Z1 - 0.25, Y(2.2));
  col.addPolygon(F(rect(NX0, Z0 + 0.13, NX0 + 4 * bay + 0.02, Z0 + 0.78)), { top: Y(1.0), bottom: FY - 1, id: ID + 'counter' });
  col.addPolygon(F(rect(RX0, RZ0, RX1, RZ1)), { top: Y(4.6), bottom: Y(4.0), id: ID + 'roof' });
  col.addPolygon(F([[-77, 124.2], [-68.5, 124.2], [-68.5, 128.6], [-49.5, 128.6], [-49.5, 124.2], [-47, 124.2], [-47, 140.6], [-77, 140.6]]), { top: FY, bottom: FY - 1.5, id: ID + 'apron' });
  col.addPolygon(F(rect(-68.5, 124.2, -49.5, 128.6)), { top: L1, bottom: L1 - 1.5, id: ID + 'terrace' });
  col.addPolygon(F(rect(-58.5, 128.2, -49.5, 128.6)), { top: FY - r3, bottom: L1 - 1.5, id: ID + 'step-1' });
  col.addPolygon(F(rect(-58.5, 127.8, -49.5, 128.2)), { top: FY - 2 * r3, bottom: L1 - 1.5, id: ID + 'step-2' });
  col.addPolygon(F(rect(-58.5, 123.7, -49.5, 124.2)), { top: LB, bottom: LB - 1.5, id: ID + 'step-lawn' });
  col.addPolygon(F(rect(-49.8, 137.95, -47.2, 138.6)), { top: Y(0.55), bottom: FY - 1, id: ID + 'block' });
  for (let i = 0; i < 4; i++) for (const [z0, z1] of [[124.2, 131], [131, 136], [136, 140.6]]) {
    const x0 = -47 + 0.6 * i, x1 = x0 + 0.6, t = hP((x0 + x1) / 2, (z0 + z1) / 2);
    col.addPolygon(F(rect(x0, z0, x1, z1)), { top: t, bottom: t - 1.5, id: ID + 'ramp' });
  }

  // trees and street furniture stay off the plaza, the lawn in front and the drive-out to the path
  ctx.treeless.push(F(rect(-78, 123.5, -43, 141.2)), F(rect(-67, 116, -50, 123.5)), F(rect(-43, 130, -36, 137)));
  // the Wreck parks on the turntable, nose to the open east door
  ctx.anchors.wreckHome = { pos: new THREE.Vector3(TURN[0], FY, TURN[1]), yaw: Math.PI / 2 };
  return group;
}
