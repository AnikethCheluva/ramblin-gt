// Student Competition Center (OSM w43329453), 575 14th St NW: the tilt-up high bay over light-grey painted CMU, the
// low grey-brick office block toward 14th Street with its band of dark windows and the glass entrance, roll-up doors
// (two open on the north service yard, three open on the south front as game licence so the team cars read as rolling
// out), team name plaques in plain block letters, and the whole site the core data lacks: front lots, east drive and
// parking, the north yard with trailers, sheds and a chain-link fence. research/scc.md, research/scc_vehicles.md.
// Two meshes, one shader: everything raised (casts shadows), and the ground decals plus fence fabric (no shadow).
import { kit } from './student_center.js';
import { SIGNS, curb, shops } from './hemphill_14th.js';   // the shops round the corner use the same two meshes

export const meta = {
  key: 'scc',
  name: 'Student Competition Center',
  osmIds: ['w43329453'],
  anchor: [-826, -1339],
  showName: false,
  names: [{ name: 'Student Competition Center', sub: 'Team Row', ring: [-890, -1306, -838, -1306, -838, -1286, -890, -1286] }],
  facts: [
    'Home of 7 student competition teams since 2011',
    'HyTech, GT Motorsports, Solar Racing, Off-Road, Wreck Racing, EcoCAR, RoboJackets',
    '17,000 sq ft of team bays and a shared machine shop',
    "Successor to the 1941 'Tin Building'",
  ],
};

const K = { PLAIN: 0, WALL: 1, ROOF: 2, ASPH: 3, CONC: 4, GRASS: 5, GLASS: 6, DOOR: 7, INT: 8, PLAQUE: 9, FENCE: 10, LAMP: 11, METAL: 12, BUSH: 13 };

// plan, game metres (research/scc.md "Footprint")
const E = -744.1, W = -884.8, WW = -908.9, S = -1312.3, N = -1377.4, NOTCH = -1355.8;   // high bay and west wing
const OX0 = -839.6, OX1 = -790.0, OZ = -1300.2;                                          // office block, south face
const TOP = -7.7 + 13;                                                                   // OSM pad + height
const BASE = -8.9;
const SEAMS = [-1338, -1365];
// Team Row in the west front lot, noses to 14th Street. Order = team_vehicles.js DEFS (wreckracing, solar, hytech,
// gtm, baja, ecocar, kart), which readBays() may read by index; the spare wreck_818 stall stays last.
const BAYS = [
  ['wreck_conquest', -880.0], ['solar', -869.5], ['hytech', -864.5], ['gt_motorsports', -860.5],
  ['offroad', -856.0], ['ecocar', -850.5], ['robojackets', -845.0], ['wreck_818', -875.0],
];
const ROW_Z = -1300;
// plaques on the high wall above the row: [text, x centre]
const PLAQUES = [['WRECK|RACING', -877.5], ['SOLAR|RACING', -869.5], ['HYTECH|RACING', -864.5], ['GT|MOTORSPORTS', -860.5],
  ['GT|OFF-ROAD', -856.0], ['ECOCAR', -850.5], ['ROBO|JACKETS', -845.0]];
const CELL = [0.5, 0.1875];                                   // plaque atlas cell (512 x 192 of 1024 x 1024)
const PW = 3.6, PH = PW * 192 / 512;

const FRAG = /* glsl */ `
varying vec4 vA;
varying vec4 vB;
uniform vec3 uWarm, uLamp, uMull, uCap, uPanel, uNavy, uGold, uSafety, uRed;
uniform vec4 uSign;
uniform float uPull;
uniform vec4 uL[20];
uniform sampler2D uText;
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float lines(float x, float p, float hw, float aa) { return thin(abs(fract(x / p + 0.5) - 0.5) * p, hw, aa); }
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float pool(vec2 p) {
  float s = 0.0;
  for (int i = 0; i < 20; i++) { vec2 d = p - uL[i].xy; s += uL[i].w * exp(-dot(d, d) / (uL[i].z * uL[i].z)); }
  return min(s, 1.0);
}
`;

const FRAG_MAIN = /* glsl */ `
int kind = int(vA.x + 0.5);
vec2 wp = (vWorld.xz - uCamPos.xz * uPull) / (1.0 - uPull);
float y = vWorld.y, u = vA.y;
float ay = max(fwidth(y), 1e-4), axz = max(max(fwidth(wp.x), fwidth(wp.y)), 1e-4), au = max(fwidth(u), 1e-4);
if (kind == 0) {                                   // plain: p1 glow at night, p2 glow by day
  emissive += albedo * uWarm * (vA.z * uNight + vA.w);
} else if (kind == 1) {                            // painted CMU / brick below the reveal p1, tilt-up panels p2 wide above
  float wu = abs(n.z) > 0.5 ? wp.x : wp.y, aw = abs(n.z) > 0.5 ? max(fwidth(wp.x), 1e-4) : max(fwidth(wp.y), 1e-4);
  if (y < vA.z) {
    albedo *= 1.0 - 0.12 * lines(y, 0.2, 0.008, ay) - 0.08 * lines(wu + 0.2 * step(0.5, fract(y / 0.4)), 0.4, 0.008, aw);
    albedo *= 0.93 + 0.07 * smoothstep(-8.5, -6.0, y);
  } else {
    albedo = uPanel * (0.95 + 0.07 * hash2(vec2(floor(wu / vA.w), floor(n.x * 3.0 + n.z * 7.0) + 9.0)));
    albedo *= 1.0 - 0.4 * lines(wu, vA.w, 0.012, aw);
    albedo *= 0.96 + 0.06 * vnoise(vec2(wu * 0.4, y * 0.5));
  }
  albedo *= 1.0 - 0.45 * thin(abs(y - vA.z), 0.025, ay);
  albedo = mix(albedo, uCap, step(vB.x - 0.35, y));
  if (n.z > 0.5 && wp.y < -1290.0) {               // office parapet sign, plain block capitals (not on the shops)
    vec2 q = vec2((wp.x - uSign.x) / (uSign.y - uSign.x), (y - uSign.z) / (uSign.w - uSign.z));
    float m = inside(q.x, 0.0, 1.0, 0.001) * inside(q.y, 0.0, 1.0, 0.001) * texture(uText, vec2(q.x, 1.0 - (960.0 + (1.0 - q.y) * 48.0) / 1024.0)).r;
    albedo = mix(albedo, uNavy, m);
    emissive += m * uWarm * 0.55 * uNight;
  }
} else if (kind == 2) {                            // white membrane roof, seams running east-west
  albedo *= 0.93 + 0.08 * vnoise(wp * 0.3);
  albedo *= 1.0 - 0.06 * lines(wp.x, 3.0, 0.03, axz);
  albedo *= 1.0 - 0.3 * (thin(abs(wp.y + 1338.0), 0.12, axz) + thin(abs(wp.y + 1365.0), 0.12, axz));
} else if (kind == 3 || kind == 4 || kind == 5) {  // asphalt, concrete, lawn: lit pools at night
  if (kind == 3) albedo *= 0.82 + 0.3 * fbm3(wp * 0.35) - 0.12 * smoothstep(0.55, 0.8, vnoise(wp * 0.09));
  else if (kind == 4) albedo *= (0.9 + 0.15 * fbm3(wp * 0.5)) * (1.0 - 0.2 * max(lines(wp.x, 1.5, 0.008, axz), lines(wp.y, 1.5, 0.008, axz)));
  else albedo *= 0.8 + 0.35 * fbm3(wp * 0.22);
  emissive += albedo * uWarm * (kind == 5 ? 0.12 : 0.8) * pool(wp) * uNight;   // (grass is far lighter than asphalt)
} else if (kind == 6) {                            // dark window glass, aluminium mullions every p1
  float mu = max(lines(abs(n.z) > 0.5 ? wp.x : wp.y, vA.z, 0.04, axz), thin(abs(y - vA.w), 0.04, ay));
  vec3 V = normalize(vWorld - uCamPos), r = reflect(V, n);
  albedo = mix(vColor, uMull, mu);
  emissive += (1.0 - mu) * (mix(horizonColor(r), uSkyMid, smoothstep(0.05, 0.6, r.y)) * 0.14 * (1.0 - uNight) + uWarm * 0.6 * uNight);
} else if (kind == 7) {                            // galvanised roll-up door slats
  albedo *= (1.0 - 0.28 * lines(y, 0.12, 0.012, ay)) * (0.94 + 0.08 * vnoise(vec2(u * 2.0, y)));
} else if (kind == 8) {                            // lit workshop inside an open bay
  shadeK = 0.55;
  if (n.y > 0.5) {                                 // sealed floor, hatched crosswalk just inside the door
    float di = (vB.x - wp.y) * vB.y;
    float hz = inside(di, 0.5, 1.4, axz) * step(0.5, fract((wp.x + wp.y) / 0.6));
    albedo = mix(albedo * (0.92 + 0.1 * vnoise(wp * 0.7)), uSafety, max(hz, thin(abs(di - 3.0), 0.06, axz)));
  }
  emissive += albedo * uWarm * (0.3 + 0.5 * uNight);
} else if (kind == 9) {                            // navy plaque, white block letters from the atlas
  vec2 q = vec2((wp.x - vB.x) / (vB.y - vB.x), (y - vB.z) / (vB.w - vB.z));
  float m = texture(uText, vec2(vA.z + q.x * ${CELL[0]}, 1.0 - (vA.w + (1.0 - q.y) * ${CELL[1]}))).r;
  albedo = mix(albedo, vec3(0.88), m);
  emissive += m * uWarm * 0.7 * uNight;
} else if (kind == 10) {                           // chain-link fabric: diamonds up close, dithered coverage far away
  vec2 q = vec2(u + y, u - y) / 0.07;
  vec2 f = abs(fract(q) - 0.5);
  float wire = 1.0 - smoothstep(0.06, 0.14, min(f.x, f.y));
  float cov = mix(wire, 0.32, smoothstep(0.004, 0.02, max(au, ay)));
  if (cov < hash2(floor(gl_FragCoord.xy))) discard;
} else if (kind == 11) {                           // lamp heads
  emissive += uLamp * (n.y < -0.5 ? 1.0 : 0.3) * (0.03 + 3.0 * uNight);
} else if (kind == 12) {                           // corrugated metal sheds
  if (abs(n.y) < 0.5) albedo *= 1.0 - 0.2 * lines(u, 0.25, 0.04, au);
  albedo *= 0.93 + 0.1 * vnoise(wp * 0.5 + vec2(y));
} else if (kind == 14) {                           // shop name: from p1 to p2 high, vB its place on the sheet and the ink
  float m = texture(uText, vec2(vB.x + u * vB.z, 1.0 - vB.y - (vA.w - y) / (vA.w - vA.z) / 16.0)).r;
  albedo = mix(albedo, vB.w > 1.5 ? uRed : vB.w > 0.5 ? uMull * 0.06 : vec3(0.88), m);
  emissive += albedo * uWarm * 0.55 * uNight;
} else {                                           // clipped hedges and tree crowns
  albedo *= 0.72 + 0.5 * vnoise(wp * 1.3 + vec2(y * 1.7));
}
`;

function textAtlas(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 1024;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const fit = (s, x, y, px, maxW) => {
    g.font = `800 ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
    const w = g.measureText(s).width, k = Math.min(1, maxW / w);
    g.setTransform(k, 0, 0, 1, x, y); g.fillText(s, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
  };
  PLAQUES.forEach(([t], i) => {
    const cx = (i % 2) * 512 + 256, cy = Math.floor(i / 2) * 192;
    const ls = t.split('|');
    if (ls.length === 1) fit(ls[0], cx, cy + 96, 92, 460);
    else { fit(ls[0], cx, cy + 58, 68, 460); fit(ls[1], cx, cy + 136, 68, 460); }
  });
  fit('STUDENT COMPETITION CENTER', 512, 984, 40, 1010);
  for (const [t, [s, y, w]] of Object.entries(SIGNS)) fit(t, (s + w / 2) * 1024, y * 1024 + 34, 58, w * 1024 - 24);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;
  t.format = THREE.RedFormat;   // the shader reads one channel: a quarter of the memory
  t.anisotropy = 4;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

export async function build(ctx) {
  const { THREE, look } = ctx;
  const H = ctx.heightAt, col = ctx.collide, ID = 'scc:';
  const k = kit(ctx), G = kit(ctx);                     // k: raised, casts shadows; G: ground decals and fence fabric
  const F = (r) => new Float32Array(r.flat());
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const maxH = (x0, z0, x1, z1) => {
    let m = -Infinity;
    for (let x = x0; x <= x1 + 1e-6; x += 1) for (let z = z0; z <= z1 + 1e-6; z += 1) m = Math.max(m, H(x, z));
    return m;
  };
  const block = (name, x0, z0, x1, z1, top, walkable = false) => col.addPolygon(F(rect(x0, z0, x1, z1)), { top, bottom: top - 12, id: ID + name, walkable });

  // ------------------------------------------------ helpers
  const wN = (x0, x1, z, y0, y1) => k.wall(x0, z, x1, z, y0, y1);   // faces north (-z)
  const wS = (x0, x1, z, y0, y1) => k.wall(x1, z, x0, z, y0, y1);   // faces south
  const wE = (z0, z1, x, y0, y1) => k.wall(x, z0, x, z1, y0, y1);   // faces east
  const wW = (z0, z1, x, y0, y1) => k.wall(x, z1, x, z0, y0, y1);   // faces west
  const qz = (m, x0, x1, z, y0, y1, s) => m.face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, s], [x0, x1, x1, x0]);
  const qx = (m, z0, z1, x, y0, y1, s) => m.face([[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], [s, 0, 0], [z0, z1, z1, z0]);
  const flat = (m, x0, z0, x1, z1, y, d = 1) => m.face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, d, 0]);
  const gbox = (x0, z0, x1, z1, h, lift = 0) => { const g = maxH(x0, z0, x1, z1); k.box(x0, z0, x1, z1, Math.min(H(x0, z0), H(x1, z1)) - 0.3, g + lift + h); return g + lift; };
  // Lots and lawns stand 9 cm up, clear of the OSM service drives ground.js lays across them at 5 cm (some run on past
  // the lots, so they stay drawn); the paint 4 cm above that.
  const drape = (kind, hex, x0, z0, x1, z1, lift = 0.09) => { G.S(kind, hex); G.drape(rect(x0, z0, x1, z1), lift); };

  // ------------------------------------------------ shell walls (openings: [x centre, width, open])
  const DW = 4.6, DH = 4.9;
  const southDoors = [-873, -861, -849].map((x) => ({ x, w: DW, open: true }));
  const northDoors = [[-900, false], [-880, true], [-860, true], [-840, false]].map(([x, open]) => ({ x, w: 4.3, open }));
  const sillOf = (d, zw, s) => maxH(d.x - d.w / 2 - 1.5, Math.min(zw, zw - s * 8), d.x + d.w / 2 + 1.5, Math.max(zw + s * 1.5, zw)) + 0.06;
  for (const d of southDoors) d.y = sillOf(d, S, 1);
  for (const d of northDoors) d.y = sillOf(d, N, -1);
  const REVEAL = Math.max(...southDoors.map((d) => d.y)) + 5.4;
  const wallStyle = (top) => k.S(K.WALL, '#BFC3C3', { p1: REVEAL, p2: 6.6, b: [top, 0, 0, 0] });

  // a wall line along z = zw from xa to xb facing s (+1 south, -1 north), with the open doors cut out
  const doorWall = (xa, xb, zw, s, doors) => {
    const q = (x0, x1, y0, y1) => (s > 0 ? wS : wN)(x0, x1, zw, y0, y1);
    let x = xa;
    for (const d of doors.filter((o) => o.open).sort((a, b) => a.x - b.x)) {
      const l = d.x - d.w / 2, r = d.x + d.w / 2;
      q(x, l, BASE, TOP); q(l, r, d.y + DH, TOP); q(l, r, BASE, d.y);
      x = r;
    }
    q(x, xb, BASE, TOP);
  };
  wallStyle(TOP);
  doorWall(W, E, S, 1, southDoors);
  doorWall(WW, E, N, -1, northDoors);
  wE(N, S, E, BASE, TOP);
  wW(NOTCH, S, W, BASE, TOP);
  wS(WW, W, NOTCH, BASE, TOP);
  wW(N, NOTCH, WW, BASE, TOP);
  k.S(K.ROOF, '#E6E6E0');
  k.flat([[E, N], [E, S], [W, S], [W, NOTCH], [WW, NOTCH], [WW, N]], TOP, 1);

  // the open bays: a lit workshop room behind each opening, the rolled-up door drum, banners, a bench, a curtain
  const banner = ['#B3A369', '#003057', '#EAAA00', '#1F6E8C', '#B3A369'];
  [...southDoors.map((d) => [d, S, 1]), ...northDoors.filter((d) => d.open).map((d) => [d, N, -1])].forEach(([d, zw, s], i) => {
    const l = d.x - d.w / 2 - 1.6, r = d.x + d.w / 2 + 1.6, zi = zw - s * 8, y0 = d.y, y1 = d.y + DH + 1.8;
    const za = Math.min(zw, zi), zb = Math.max(zw, zi);
    k.S(K.INT, '#A9A49A', { b: [zw, s, 0, 0] }); flat(k, l, za, r, zb, y0);
    k.S(K.INT, '#D2D1CB'); qz(k, l, r, zi, y0, y1, s); qx(k, za, zb, l, y0, y1, 1); qx(k, za, zb, r, y0, y1, -1);
    k.S(K.INT, '#8E9396'); flat(k, l, za, r, zb, y1, -1);
    k.S(K.DOOR, '#A9ADAE');                                        // door rolled up under the header
    k.box(d.x - d.w / 2, Math.min(zw - s * 0.15, zw - s * 0.75), d.x + d.w / 2, Math.max(zw - s * 0.15, zw - s * 0.75), d.y + DH - 0.55, d.y + DH);
    flat(k, d.x - d.w / 2, Math.min(zw - s * 0.15, zw - s * 0.75), d.x + d.w / 2, Math.max(zw - s * 0.15, zw - s * 0.75), d.y + DH - 0.55, -1);
    k.S(K.PLAIN, banner[i], { p1: 0.5, p2: 0.25 });                // team banner on the back wall
    qz(k, d.x - 1.8, d.x + 1.8, zi + s * 0.03, y0 + 3.4, y0 + 4.6, s);
    k.S(K.PLAIN, '#6E7378', { p2: 0.2 });                          // workbench and tool chest
    k.box(l + 0.2, zi + s * 0.2 - (s > 0 ? 0 : 0.8), l + 2.6, zi + s * 0.2 + (s > 0 ? 0.8 : 0), y0, y0 + 0.92);
    k.S(K.PLAIN, '#A3332B', { p2: 0.2 });
    k.box(r - 0.9, zi + s * 0.25 - (s > 0 ? 0 : 0.55), r - 0.25, zi + s * 0.25 + (s > 0 ? 0.55 : 0), y0, y0 + 1.05);
    k.S(K.PLAIN, '#D9892A', { p1: 0.6, p2: 0.35 });                // amber welding curtain on the side wall
    qx(k, zi + s * 2.2 - (s > 0 ? 0 : 2.4), zi + s * 2.2 + (s > 0 ? 2.4 : 0), l + 0.04, y0 + 0.1, y0 + 2.0, 1);
    k.S(K.LAMP, '#F4F1E8');                                       // high-bay lights
    for (const f of [0.3, 0.7]) k.box(d.x - 0.35, zw - s * 8 * f - 0.35, d.x + 0.35, zw - s * 8 * f + 0.35, y1 - 0.35, y1 - 0.05, false), flat(k, d.x - 0.35, zw - s * 8 * f - 0.35, d.x + 0.35, zw - s * 8 * f + 0.35, y1 - 0.35, -1);
  });
  // closed galvanised doors, wall packs over every door
  k.S(K.DOOR, '#A9ADAE');
  for (const d of northDoors.filter((o) => !o.open)) qz(k, d.x - d.w / 2, d.x + d.w / 2, N - 0.04, d.y, d.y + DH, -1);
  const lamps = [];
  for (const [ds, zw, s] of [[southDoors, S, 1], [northDoors, N, -1]]) for (const d of ds) {
    k.S(K.PLAIN, '#5C6064'); k.box(d.x - 0.2, Math.min(zw, zw + s * 0.25), d.x + 0.2, Math.max(zw, zw + s * 0.25), d.y + 5.15, d.y + 5.45);
    k.S(K.LAMP, '#F4F1E8'); flat(k, d.x - 0.2, Math.min(zw, zw + s * 0.25), d.x + 0.2, Math.max(zw, zw + s * 0.25), d.y + 5.15, -1);
    lamps.push([d.x, zw + s * 2.5, d.open ? 6.5 : 5, d.open ? 1.3 : 1.0]);
  }

  // team plaques above Team Row
  const PY = Math.max(...southDoors.map((d) => d.y)) + 5.9;
  PLAQUES.forEach(([, x], i) => {
    const x0 = x - PW / 2, x1 = x + PW / 2;
    k.S(K.PLAQUE, '#0E2A47', { p1: (i % 2) * 0.5, p2: Math.floor(i / 2) * CELL[1], b: [x0, x1, PY, PY + PH] });
    qz(k, x0, x1, S + 0.06, PY, PY + PH, 1);
    k.S(K.PLAIN, '#0B2038'); qx(k, S, S + 0.06, x0, PY, PY + PH, -1); qx(k, S, S + 0.06, x1, PY, PY + PH, 1); flat(k, x0, S, x1, S + 0.06, PY + PH);
  });

  // three low steps along the roof, rooftop units
  k.S(K.ROOF, '#E6E6E0');
  for (const [x, z] of [[-888, -1368.5], [-872, -1347.5], [-872, -1325.5]]) k.box(x, z - 1.5, -756, z + 1.5, TOP, TOP + 0.45);
  k.S(K.METAL, '#A7ABAA');
  for (const [x, z, w, d, h] of [[-860, -1345, 2.6, 1.8, 1.3], [-800, -1328, 3.2, 2.0, 1.5], [-780, -1360, 2.2, 1.6, 1.1], [-830, -1370, 2.4, 1.6, 1.2], [-762, -1322, 2.0, 1.4, 1.0], [-896, -1367, 2.2, 1.6, 1.1], [-842, -1322, 1.6, 1.2, 0.9]])
    k.box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, TOP, TOP + h);

  // ------------------------------------------------ office block: painted grey brick, window band, glass entrance
  const DZ = -1305.4, FY = H(-843, DZ) + 0.6;         // the door faces the west lot; its floor, some 0.6 m of steps above it
  const OT = FY + 4.7;
  k.S(K.WALL, '#BBBFBF', { p1: 99, p2: 6.6, b: [OT, 0, 0, 0] });
  wS(OX0, OX1, OZ, BASE, OT); wE(S, OZ, OX1, BASE, OT); wW(S, OZ, OX0, BASE, OT);
  k.S(K.ROOF, '#DCDCD5'); flat(k, OX0, S, OX1, OZ, OT);
  k.S(K.GLASS, '#3E4F5C', { p1: 1.6, p2: FY + 2.55 });
  qz(k, -838.4, -791.6, OZ + 0.04, FY + 0.9, FY + 3.3, 1);
  k.S(K.PLAIN, '#B8BCBE');                            // aluminium sill and head
  k.box(-838.5, OZ, -791.5, OZ + 0.12, FY + 0.8, FY + 0.9); k.box(-838.5, OZ, -791.5, OZ + 0.1, FY + 3.3, FY + 3.4);
  k.S(K.PLAIN, '#DADBD6');                            // light piers either side of the doors
  for (const z of [DZ - 1.35, DZ + 1.35]) k.box(OX0 - 0.3, z - 0.35, OX0, z + 0.35, FY - 0.6, FY + 3.4);
  k.S(K.GLASS, '#2E3A44', { p1: 1.0, p2: FY + 2.5 });
  qx(k, DZ - 1, DZ + 1, OX0 - 0.04, FY, FY + 3.2, -1);
  k.S(K.LAMP, '#F4F1E8');
  for (const z of [DZ - 2.4, DZ + 2.4]) k.box(OX0 - 0.12, z - 0.12, OX0, z + 0.12, FY + 3.0, FY + 3.2);
  lamps.push([OX0 - 2.5, DZ, 4, 1.0]);
  const SW = 1024 * 0.7 / 48;                         // sign: 0.7 m capitals, the atlas row is 1024 x 48 px
  const sign = new THREE.Vector4(-808 - SW / 2, -808 + SW / 2, FY + 3.7, FY + 4.4);

  // stoop, steps, pipe rails
  const X0 = OX0 - 1.7, X3 = X0 - 1.05, g0 = H(X3, DZ), st = (FY - g0) / 3;
  k.S(K.CONC, '#C8C2B4');
  k.box(X0, DZ - 2, OX0, DZ + 2, BASE, FY);
  for (let i = 1; i <= 3; i++) k.box(X0 - i * 0.35, DZ - 2, X0 - (i - 1) * 0.35, DZ + 2, BASE, FY - i * st + 0.001);
  k.S(K.PLAIN, '#E2A21B');                            // yellow edges of the steps
  for (let i = 0; i < 3; i++) k.box(X0 - i * 0.35 - 0.02, DZ - 2, X0 - i * 0.35 + 0.06, DZ + 2, FY - i * st - 0.1, FY - i * st + 0.02);
  k.S(K.PLAIN, '#B9BDBF');
  for (const z of [DZ - 1.9, DZ + 1.9]) {
    k.beam([OX0 - 0.1, FY + 0.95, z], [X0, FY + 0.95, z], 0.05);
    k.beam([X0, FY + 0.95, z], [X3, g0 + 0.95, z], 0.05);
    for (const x of [OX0 - 0.15, X0 + 0.1, X3 + 0.05]) k.box(x - 0.03, z - 0.03, x + 0.03, z + 0.03, x < X0 ? g0 : FY, (x < X0 ? g0 : FY) + 0.95, false);
  }

  // ------------------------------------------------ ground: lots, drive, yard, lawns, beds (draped on the terrain)
  const ZS = -1286.2, ZL = -1288.7;                   // north edge of 14th Street; back of its sidewalk, which ground.js draws
  const LOT = '#55565A', LAWN = '#6B9A45';            // the asphalt of ground.js, which draws the drives up to the lots
  const lay = (kind, hex, ring, lift = 0.09) => { G.S(kind, hex); G.drape(ring, lift); };
  drape(K.ASPH, LOT, -885, S, OX0, -1295.6);          // west front lot, Team Row, and the mouth of its drive
  lay(K.ASPH, LOT, [[-850, -1295.6], [-846.5, -1292.5], [-841.9, -1292.5], [-841.9, -1295.6]], 0.13);
  drape(K.ASPH, LOT, OX1, S, E, -1294, 0.14);         // east front lot: the drive that runs on into it stands up to 14 cm over the dip here
  lay(K.ASPH, LOT, [[-786, -1294], [-786, -1290.8], [-781.3, -1290.8], [-777.5, -1294]], 0.16);
  lay(K.GRASS, LAWN, [[-885, -1295.6], [-850, -1295.6], [-846.5, -1292.5], [-846.5, ZL], [-885, ZL - 0.65]]);
  drape(K.GRASS, LAWN, -841.9, -1295.6, OX0, ZL);
  drape(K.GRASS, LAWN, OX0, -1298.2, OX1, ZL);
  drape(K.GRASS, LAWN, OX1, -1294, -786, ZL);
  lay(K.GRASS, LAWN, [[-777.5, -1294], [-781.3, -1290.8], [-781.3, ZL], [E, ZL], [E, -1294]], 0.13);
  // west of the building, from its wall to the sidewalk of Hemphill Avenue (w1206976610)
  lay(K.GRASS, LAWN, [[-886.9, ZL - 0.7], [-885, ZL - 0.7], [-885, NOTCH], [-915.4, NOTCH], [-908.7, -1337.8]]);
  lay(K.GRASS, LAWN, [[-915.4, NOTCH], [WW, NOTCH], [WW, -1416], [-925, -1416], [-925, -1384.5], [-921.2, -1371.1]]);
  // the strip of grass between the sidewalk and 14th Street's kerb, which holds the wooden poles
  for (const q of [[[-878, -1286.64], [-850, -1286.5], [-850, -1285.6], [-860, -1285.9], [-878, -1286.45]], rect(-838.2, -1286.38, -789.5, -1285.42), rect(-778, -1286.38, -738, -1285.4)]) lay(K.GRASS, LAWN, q, 0.06);
  drape(K.ASPH, '#4A4B4D', E, -1416, -706, ZL);       // east drive and parking
  drape(K.ASPH, '#47484A', -909, -1416, E, N);        // north service yard
  drape(K.PLAIN, '#5A4232', OX0, OZ, OX1, -1298.2);    // mulch bed along the office
  drape(K.PLAIN, '#5A4232', -841.8, -1303.2, OX0, OZ); drape(K.PLAIN, '#5A4232', -841.8, S, OX0, DZ - 2.2);
  // paint: [x0, z0, x1, z1, hex]
  const paint = [];
  const lineX = (x, z0, z1, hex = '#E6E6DF') => paint.push([x - 0.06, z0, x + 0.06, z1, hex]);
  const lineZ = (z, x0, x1, hex = '#E6E6DF') => paint.push([x0, z - 0.06, x1, z + 0.06, hex]);
  const byX = BAYS.map((b) => b[1]).sort((a, b) => a - b);
  const divs = [byX[0] - 2.8, ...byX.slice(1).map((x, i) => (x + byX[i]) / 2), byX[byX.length - 1] + 2.6];
  for (const x of divs) lineX(x, ROW_Z - 3.2, ROW_Z + 3.2);
  lineZ(ROW_Z + 3.2, divs[0], divs[divs.length - 1], '#B3A369');
  lineZ(ROW_Z - 3.2, divs[0], divs[divs.length - 1], '#B3A369');
  for (let x = -878; x <= -856; x += 2.7) lineX(x, -1310, -1305);
  for (const x of [-853, -847]) paint.push([x - 0.8, -1306.4, x + 0.8, -1304.8, '#2F6FB5']);   // two ADA stalls, hatched between
  for (const x of [-851.4, -848.6]) lineX(x, -1310, -1304.8);
  for (let z = -1309.6; z < -1305; z += 0.9) lineZ(z, -851.4, -848.6);
  for (let x = -779; x <= -746; x += 2.7) { lineX(x, S, -1306.9); lineX(x, -1300, -1294.4); }
  for (let z = -1374; z <= -1300; z += 2.7) { lineZ(z, -734, -728.6); lineZ(z, -711.4, -706.2); }
  for (let x = -800; x <= -746; x += 2.7) { lineX(x, -1388.7, -1383.3); lineX(x, -1412.7, -1407.3); }
  for (const [x0, z0, x1, z1, hex] of paint) { G.S(K.PLAIN, hex); G.drape(rect(x0, z0, x1, z1), x0 > OX1 && x1 < E && z0 >= S ? 0.18 : 0.13); }

  // yellow painted curbs round the mouths of the drives and by the entrance, clipped hedges along the office and before the
  // west lot (cars push through that one)
  for (const l of [[[-850, -1295.6], [-846.5, -1292.5], [-846.5, ZL - 0.2]], [[-841.9, -1295.4], [-841.9, ZL - 0.2]], [[-786, -1294], [-786, ZL - 0.2]], [[-777.5, -1294], [-781.3, -1290.8], [-781.3, ZL - 0.2]],
    [[OX0, OZ], [-841.8, OZ], [-841.8, DZ + 2.2]], [[-841.8, DZ - 2.2], [-841.8, S + 0.2]]]) curb(k, H, l, '#E2A21B', 0.24);
  k.S(K.BUSH, '#3F5F2E');
  const hedges = [[-839.2, -1300, -822.4, -1298.6], [-821.6, -1300, -806, -1298.6], [-804, -1300, -790.4, -1298.6], [-841.6, -1303, -840, -1300.6], [-841.6, -1311.8, -840, -1307.8]];
  for (const q of hedges) gbox(...q, 0.95);
  for (const [x0, x1] of [[-876, -862.4], [-862.4, -849]]) gbox(x0, -1294.8, x1, -1291, 0.8);

  // Trees, planted by the trees module: [x, z, species (0 oak, 1 magnolia), scale]. Evergreens at the corners, bare-trunked
  // ones on the bank towards the street and down to Hemphill.
  ctx.anchors.landmarkTrees = Float32Array.from([...(ctx.anchors.landmarkTrees || []), -897, -1318, 0, 0.7, -892, -1329, 0, 0.8, -900, -1340, 0, 0.7, -893, -1349, 0, 0.75, -900.5, -1327, 0, 0.6,
    -917, -1365, 1, 0.8, -916, -1373, 1, 0.8, -916, -1395, 0, 0.7, -888.5, -1309, 1, 0.9, -886, -1297, 0, 0.6, -835.5, -1292, 1, 0.6, -821.5, -1291.4, 0, 0.6, -817.4, -1294.6, 0, 0.6, -799, -1291.6, 0, 0.55, -793, -1293, 1, 0.6,
    -776, -1291.4, 0, 0.6, -762, -1291.2, 0, 0.6, -749, -1291.4, 0, 0.5]);

  // light poles
  const poles = [[-878, -1289.5], [-858, -1289.5], [-806, -1289.5], [-770, -1290.0], [-739, -1305], [-739, -1345], [-739, -1385], [-875, -1397], [-822, -1397], [-772, -1397]];
  for (const [x, z] of poles) {
    const g = H(x, z);
    k.S(K.PLAIN, '#6B7074'); k.box(x - 0.09, z - 0.09, x + 0.09, z + 0.09, g - 0.2, g + 8.0, false);
    k.S(K.PLAIN, '#4D5155'); k.box(x - 0.35, z - 0.2, x + 0.35, z + 0.2, g + 7.75, g + 8.0);
    k.S(K.LAMP, '#F4F1E8'); flat(k, x - 0.35, z - 0.2, x + 0.35, z + 0.2, g + 7.75, -1);
    col.addCircle(x, z, 0.15, { top: g + 8, bottom: g - 1, id: ID + `pole${x},${z}` });
    lamps.push([x, z, 9, 1.0]);
  }

  // north yard: four white semi-trailers, the OSM sheds, chain-link fence
  for (const [i, x] of [-896, -891.5, -887, -882.5].entries()) {
    const g = maxH(x - 1.3, -1406, x + 1.3, -1392);
    k.S(K.PLAIN, i === 2 ? '#E4E4DE' : '#EFEFEA');
    k.box(x - 1.3, -1406, x + 1.3, -1392, g + 1.25, g + 4.0); flat(k, x - 1.3, -1406, x + 1.3, -1392, g + 1.25, -1);
    k.S(K.PLAIN, '#26282A');
    k.box(x - 1.2, -1396.2, x + 1.2, -1393.2, g - 0.1, g + 1.15);
    k.box(x - 0.9, -1403.2, x + 0.9, -1402.8, g - 0.1, g + 1.25);
    block(`trailer${i}`, x - 1.3, -1406, x + 1.3, -1392, g + 4.0);
  }
  const sheds = [[-847, -1387, -841, -1384, 2.6, '#A8ADAF'], [-844, -1409, -836, -1401, 3.0, '#A8ADAF'], [-897, -1389, -890, -1382, 2.8, '#B3B6B2'],
    [-904, -1400, -900, -1394, 2.4, '#A8ADAF'], [-904, -1409, -898, -1401, 2.6, '#B3B6B2'], [-705, -1329, -694, -1302, 6.0, '#C9C3B4']];
  sheds.forEach(([x0, z0, x1, z1, h, hex], i) => {
    k.S(K.METAL, hex);
    const t = gbox(x0 - 0.04, z0 - 0.04, x1 + 0.04, z1 + 0.04, h + 0.04);   // the map draws a plain box in the same place
    block(`shed${i}`, x0, z0, x1, z1, t + h, true);
  });
  // fence: posts and top rail in k, fabric both ways in G
  const fence = (pts) => {
    let u = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 3));
      for (let j = 0; j < n; j++) {
        const x0 = ax + (bx - ax) * j / n, z0 = az + (bz - az) * j / n, x1 = ax + (bx - ax) * (j + 1) / n, z1 = az + (bz - az) * (j + 1) / n;
        const g0 = H(x0, z0), g1 = H(x1, z1), sl = L / n;
        G.S(K.FENCE, '#9A9FA2');
        G.face([[x0, g0 + 0.05, z0], [x1, g1 + 0.05, z1], [x1, g1 + 2.1, z1], [x0, g0 + 2.1, z0]], [(z1 - z0) / sl, 0, -(x1 - x0) / sl], [u, u + sl, u + sl, u]);
        G.face([[x0, g0 + 0.05, z0], [x1, g1 + 0.05, z1], [x1, g1 + 2.1, z1], [x0, g0 + 2.1, z0]], [-(z1 - z0) / sl, 0, (x1 - x0) / sl], [u, u + sl, u + sl, u]);
        k.S(K.PLAIN, '#8E9396');
        k.box(x0 - 0.04, z0 - 0.04, x0 + 0.04, z0 + 0.04, g0 - 0.2, g0 + 2.2, false);
        k.beam([x0, g0 + 2.12, z0], [x1, g1 + 2.12, z1], 0.05);
        u += sl;
      }
      const g = H(bx, bz);
      k.box(bx - 0.04, bz - 0.04, bx + 0.04, bz + 0.04, g - 0.2, g + 2.2, false);
      const cx = (ax + bx) / 2, cz = (az + bz) / 2;
      col.addBox(cx, cz, Math.abs(bx - ax) / 2 + 0.05, Math.abs(bz - az) / 2 + 0.05, 0, { top: Math.max(H(ax, az), H(bx, bz)) + 2.2, bottom: Math.min(H(ax, az), H(bx, bz)) - 1, id: ID + `fence${i}`, walkable: false });
    }
  };
  fence([[-909, N], [-909, -1416], [-706, -1416], [-706, -1380]]);

  shops(ctx, k, G, K);

  // ------------------------------------------------ material, meshes
  const pars = 'attribute vec4 aA; attribute vec4 aB; varying vec4 vA; varying vec4 vB;';
  const U = (h) => ({ value: look.linV(h) });
  const L = Array.from({ length: 20 }, (_, i) => new THREE.Vector4(...(lamps[i] || [0, 0, 1, 0])));
  const uniforms = {
    uWarm: U('#FFD7A0'), uLamp: U('#FFF1DE'), uMull: U('#B8BCBE'), uCap: U('#B3B6B5'), uPanel: U('#A9ACAA'),
    uNavy: U('#1C2F4A'), uGold: U('#B3A369'), uSafety: U('#E8B21F'), uRed: U('#9E2A24'),
    uSign: { value: sign }, uL: { value: L }, uText: { value: textAtlas(THREE) },
  };
  // pull: ground.js draws its streets by up to 0.12 % of the distance nearer than they are; what lies on them must be nearer still
  const mat = (pull) => look.litMaterial({
    vertexColors: true,
    vertexPars: pars + 'uniform float uPull;',
    vertexMain: 'vA = aA; vB = aB;',
    vertexWorld: 'wp.xyz = mix(wp.xyz, uCamPos, uPull);',
    fragmentPars: FRAG,
    fragmentMain: FRAG_MAIN,
    uniforms: { ...uniforms, uPull: { value: pull } },
  });
  const group = new THREE.Group();
  group.name = 'scc';
  const main = k.mesh(mat(0));
  group.add(main);
  ctx.castShadow(main);
  group.add(G.mesh(mat(0.0014)));

  // ------------------------------------------------ collision
  col.addPolygon(F([[E, N], [E, S], [W, S], [W, NOTCH], [WW, NOTCH], [WW, N]]), { top: TOP, bottom: BASE, id: ID + 'shell' });
  block('office', OX0, S, OX1, OZ, OT, true);
  block('stoop', X0, DZ - 2, OX0, DZ + 2, FY, true);
  for (let i = 1; i <= 3; i++) block(`step${i}`, X0 - i * 0.35, DZ - 2, X0 - (i - 1) * 0.35, DZ + 2, FY - i * st, true);
  for (const q of hedges) block(`hedge${q[0]},${q[1]}`, ...q, maxH(...q) + 0.95);

  // ------------------------------------------------ hand-offs
  ctx.treeless.push(F(rect(-926, -1418, -705, ZS)), F(rect(-706, -1332, -692, -1300)));
  ctx.anchors.sccBays = BAYS.map(([key, x]) => ({ key, x, z: ROW_Z, yaw: Math.PI, y: H(x, ROW_Z) + 0.06 }));
  ctx.markers.set('scc', { x: -860, z: -1292, label: 'Student Competition Center', color: '#B3A369', kind: 'pin', range: 600 });
  return group;
}
