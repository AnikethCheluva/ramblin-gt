// Georgia Tech Police Department (OSM w751387123), 965 Hemphill Ave NW at 10th Street, opened 2019: a two-storey brick bar
// with cream-framed windows, a glass wing cut off along Hemphill Avenue under a thin white roof, the patrol lot to the
// south with two chargers and parked black patrol cars, and the fenced yard to the east. Plan from OSM and the aerial,
// heights from brick courses on photographs (+-0.3 m); the east side is a guess (no picture).
// Two meshes, one material, as in scc.js: everything raised (casts shadows), and the ground decals plus the fence.
import { CAR_TYPES, nearCar } from '../core/cars.js';
import { kit } from './student_center.js';

export const meta = {
  key: 'gtpd_hq',
  name: 'Georgia Tech Police',
  osmIds: ['w751387123'],
  anchor: [-552, -725],
  facts: [
    'Opened in 2019 at 10th Street and Hemphill Avenue',
    'About 30,000 square feet, with the operations centre for the whole campus',
    'Three electric Mustang Mach-E GTs joined the patrol fleet in 2024',
  ],
};

const K = { PLAIN: 0, BRICK: 1, GLASS: 2, ASPH: 3, CONC: 4, GRASS: 5, TEXT: 6, FENCE: 7, LAMP: 8, BLUE: 9, ROOF: 10 };
const FF = 9.8, TOP = FF + 9.4, WING = FF + 8.2;   // ground floor, brick parapet, roof of the glass wing
const NW = [-583.3, -734.5], NE = [-518.5, -734.8], SE = [-518.5, -715.5], SW = [-577.2, -715.2], TIP = [-590.9, -730.7], JOG = [-583.2, -730.8];
const CREAM = '#CFC6B4', DARK = '#3A3B3D', BRICK = '#7B4E3E', CONC = '#CFCBC2', PAINT = '#E6E6DF', CAR = '#0F1012';
const STALL = (i) => -571 + 2.7 * i;               // the stall lines of the lot
const NL = 12;                                     // lamps that throw a pool of light
// Words of the atlas: [text, row, first px, last px] on 1024 x 256. The emergency post is written downwards, so each of its letters has a cell.
const WORDS = { plate: ['GEORGIA TECH POLICE DEPARTMENT', 0, 0, 1024], police: ['POLICE', 1, 0, 256], tech: ['GEORGIA TECH', 1, 256, 704] };
[...'EMERGENCY'].forEach((c, i) => { WORDS[i] = [c, 2, i * 64, i * 64 + 64]; });

const FRAG = /* glsl */ `
varying vec4 vA;
varying vec4 vB;
uniform vec3 uWarm, uCream, uMortar;
uniform vec4 uL[${NL}];
uniform sampler2D uText;
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float lines(float x, float p, float hw, float aa) { return thin(abs(fract(x / p + 0.5) - 0.5) * p, hw, aa); }
float pool(vec2 p) {
  float s = 0.0;
  for (int i = 0; i < ${NL}; i++) { vec2 d = p - uL[i].xy; s += uL[i].w * exp(-dot(d, d) / (uL[i].z * uL[i].z)); }
  return min(s, 1.0);
}
`;

const FRAG_MAIN = /* glsl */ `
int kind = int(vA.x + 0.5);
vec2 wp = vWorld.xz;
float y = vWorld.y, u = vA.y;
float ay = max(fwidth(y), 1e-4), axz = max(max(fwidth(wp.x), fwidth(wp.y)), 1e-4), au = max(fwidth(u), 1e-4);
if (kind == 0) {                                   // plain: p1 glow at night
  emissive += albedo * uWarm * vA.z * uNight;
} else if (kind == 1) {                            // running bond, 67.7 mm courses; a control joint every 9.3 m
  float row = floor(y / 0.0677), bu = u / 0.2032 + 0.5 * mod(row, 2.0), far = smoothstep(0.015, 0.06, max(ay, au));
  albedo *= mix(0.72 + 0.5 * hash2(vec2(floor(bu), row)), 0.97, far);
  albedo = mix(albedo, uMortar, 0.75 * max(lines(y, 0.0677, 0.005, ay), lines(bu * 0.2032, 0.2032, 0.005, au)));
  albedo *= (0.92 + 0.14 * vnoise(vec2(u * 0.35, y * 0.5))) * (1.0 - 0.35 * lines(u + 4.0, 9.3, 0.012, au));
} else if (kind == 2) {                            // glass from 0 to p2 along the wall, b.x to b.y high: mullions every p1, transoms b.z from both ends
  float mu = max(lines(u, vA.z, 0.035, au), max(thin(min(u, vA.w - u), 0.07, au), thin(min(y - vB.x, vB.y - y), 0.06, ay)));
  if (vB.z > 0.0) mu = max(mu, thin(min(abs(y - vB.x - vB.z), abs(vB.y - vB.z - y)), 0.03, ay));
  vec3 V = normalize(vWorld - uCamPos), r = reflect(V, n);
  vec2 pane = vec2(floor(u / vA.z) + vB.w * 7.0, floor((y - vB.x) / 4.2));
  albedo = mix(vColor, uCream, mu);
  emissive += (1.0 - mu) * (mix(horizonColor(r), uSkyMid, smoothstep(0.05, 0.6, r.y)) * (0.06 + 0.5 * pow(1.0 - abs(dot(V, n)), 4.0)) * (1.0 - uNight)
    + uWarm * uNight * (0.14 + 0.5 * step(0.4, hash2(vec2(vB.w, pane.y + 3.0)))) * (0.75 + 0.35 * hash2(pane)));
} else if (kind == 3 || kind == 4 || kind == 5) {  // asphalt, concrete, beds and lawn: lit pools at night
  if (kind == 3) albedo *= 0.82 + 0.3 * fbm3(wp * 0.35) - 0.12 * smoothstep(0.55, 0.8, vnoise(wp * 0.09));
  else if (kind == 4) albedo *= (0.9 + 0.15 * fbm3(wp * 0.5)) * (1.0 - 0.2 * max(lines(wp.x, 2.0, 0.008, axz), lines(wp.y, 2.0, 0.008, axz)));
  else albedo *= 0.75 + 0.45 * fbm3(wp * 0.6);
  emissive += albedo * uWarm * 0.8 * pool(wp) * uNight;
} else if (kind == 6) {                            // a word: u 0..1 runs through atlas columns p1..p2, b = bottom, top, row, style
  float m = texture(uText, vec2(mix(vA.z, vA.w, u), 1.0 - (vB.z + (vB.y - y) / (vB.y - vB.x)) / 4.0)).r;
  if (vB.w > 2.5) { if (m < 0.5) discard; emissive += albedo * uWarm * 0.35 * uNight; }                  // 3 cut out, 0 white, 1 dark, 2 gold letters on the colour
  else albedo = mix(albedo, vB.w < 0.5 ? vec3(0.8) : vB.w < 1.5 ? vec3(0.025) : vec3(0.55, 0.36, 0.06), m);
} else if (kind == 7) {                            // steel pickets, dithered coverage far away
  if (mix(lines(u, 0.115, 0.01, au), 0.15, smoothstep(0.02, 0.06, au)) < hash2(floor(gl_FragCoord.xy)) + 0.01) discard;
} else if (kind == 8) {
  emissive += uWarm * (0.03 + 2.6 * uNight);
} else if (kind == 9) {                            // the blue lamp of the emergency post
  emissive += vec3(0.03, 0.12, 1.0) * (0.35 + 1.2 * uNight);
} else {                                           // white membrane roof
  albedo *= (0.93 + 0.08 * vnoise(wp * 0.3)) * (1.0 - 0.06 * lines(wp.x, 3.0, 0.03, axz));
}
`;

function textAtlas(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [s, row, a, b] of Object.values(WORDS)) {
    g.font = '800 62px "Helvetica Neue", Helvetica, Arial, sans-serif';
    g.setTransform(Math.min(s.length > 1 ? 9 : 1, (b - a - 12) / g.measureText(s).width), 0, 0, 1.25, (a + b) / 2, row * 64 + 35);
    g.fillText(s, 0, 0);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace; t.format = THREE.RedFormat; t.anisotropy = 4;
  return t;
}

export async function build(ctx) {
  const { THREE, look } = ctx, H = ctx.heightAt, col = ctx.collide, ID = 'gtpd_hq:';
  const k = kit(ctx), G = kit(ctx);   // k: raised, casts shadows; G: ground decals and the fence
  const F = (r) => new Float32Array(r.flat()), rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const lamps = [];

  // ------------------------------------------------ a wall from a to b: u metres along it, o metres outwards (right to left for who looks at it)
  const wall = (a, b) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
    const P = (u, o = 0) => [a[0] + dx * u + dz * o, a[1] + dz * u - dx * o];
    const w = {
      L, P,
      quad: (u0, u1, y0, y1, o = 0, v0 = u0, v1 = u1, o1 = o) => {   // o1: at its far end, for a board at an angle
        const p = P(u0, o), q = P(u1, o1), s = Math.hypot(u1 - u0, o1 - o), du = (u1 - u0) / s, dn = (o - o1) / s;
        k.face([[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [dz * du + dx * dn, 0, dz * dn - dx * du], [v0, v1, v1, v0]);
      },
      box: (u0, u1, o0, o1, y0, y1) => { k.prism([P(u0, o1), P(u1, o1), P(u1, o0), P(u0, o0)], y0, y1); under([P(u0, o1), P(u1, o1), P(u1, o0), P(u0, o0)], y0); },
    };
    // Brick from y0 to y1 with holes: [u0, u1, bottom, top, lights, side of the wide splayed jamb (-1 at u0, 1 at u1, 0 none), leaf (1: a dark door), depth]
    w.brick = (y0, y1, holes = []) => {
      const us = [0, ...holes.flatMap((h) => [h[0], h[1]]), L].sort((p, q) => p - q);
      k.S(K.BRICK, BRICK);
      for (let i = 0; i + 1 < us.length; i++) {
        if (us[i + 1] - us[i] < 1e-3) continue;
        const m = (us[i] + us[i + 1]) / 2;
        let y = y0;
        for (const h of holes.filter((e) => e[0] < m && e[1] > m).sort((p, q) => p[2] - q[2])) { w.quad(us[i], us[i + 1], y, h[2]); y = h[3]; }
        w.quad(us[i], us[i + 1], y, y1);
      }
      holes.forEach(([u0, u1, b, t, lights, jamb, leaf, d = 0.22], i) => {
        const edge = (u, s) => k.face([P(u, 0), P(u, -d)].flatMap((p, j) => (j ? [[p[0], t, p[1]], [p[0], b, p[1]]] : [[p[0], b, p[1]], [p[0], t, p[1]]])), [dx * s, 0, dz * s], [0, 0, d, d]);
        k.S(d > 0.5 ? K.BRICK : K.PLAIN, d > 0.5 ? BRICK : CREAM);
        edge(u0, 1); edge(u1, -1);
        k.S(K.PLAIN, d > 0.5 ? '#6A655F' : CREAM);
        for (const [yy, s] of [[b, 1], [t, -1]]) k.face([P(u0), P(u1), P(u1, -d), P(u0, -d)].map((p) => [p[0], yy, p[1]]), [0, s, 0]);
        let a0 = u0, a1 = u1;
        if (jamb) {   // the wide cream board that closes one side at an angle
          const e = Math.min(0.62, (u1 - u0) * 0.3);
          if (jamb < 0) w.quad(u0 + 0.02, u0 + e, b, t, -0.01, 0, 0, -d + 0.01); else w.quad(u1 - e, u1 - 0.02, b, t, -d + 0.01, 0, 0, -0.01);
          if (jamb < 0) a0 += e; else a1 -= e;
        }
        if (leaf) { k.S(K.PLAIN, '#55504B'); w.quad(u0, u1, b, b + 2.2, -d + 0.01); b += 2.2; }
        k.S(K.GLASS, '#1F2529', { p1: (a1 - a0) / lights, p2: a1 - a0, b: [b, t, t - b > 2 ? 0.62 : 0, i + L] });
        w.quad(a0, a1, b, t, -d + 0.01, 0, a1 - a0);
      });
    };
    return w;
  };
  const under = (ring, y) => k.face(ring.map((p) => [p[0], y, p[1]]), [0, -1, 0]);
  const word = (w, name, u0, u1, y0, y1, o, style, hex) => {
    const [, row, a, b] = WORDS[name];
    k.S(K.TEXT, hex, { p1: a / 1024, p2: b / 1024, b: [y0, y1, row, style] });
    w.quad(u0, u1, y0, y1, o, 1, 0);   // u runs from right to left for somebody in front of the wall
  };

  // ------------------------------------------------ the brick bar
  const low = 5.2, up = FF + 4.3, hd = FF + 7.25;
  const N = wall(NW, NE), S = wall(SE, SW), E = wall(NE, SE);
  const nx = (a, b, ...o) => [a - NW[0], b - NW[0], ...o], sx = (a, b, ...o) => [SE[0] - b, SE[0] - a, ...o];
  N.brick(low, TOP, [
    nx(-580.4, -575.2, up, hd, 2, 1), ...[[-573.4, -566], [-564.2, -556.7], [-554.9, -547.2], [-545.4, -537.5], [-535.5, -528.1]].map(([a, b]) => nx(a, b, up, hd, 3, 1)), nx(-526.1, -523.5, up, hd, 1, 1),
    nx(-577.9, -574.7, FF - 0.1, FF + 2.85, 1, 0, 1, 0.9), nx(-551.8, -550.3, FF - 1.1, FF + 1.75, 1, 0, 1, 0.5), nx(-545.5, -540.1, FF + 0.2, FF + 2.2, 3, 1),
    ...[-534.4, -525.9, -519.8].map((x) => nx(x, x + 0.8, FF - 0.2, FF + 2.2, 1, 0)),
  ]);
  S.brick(low, TOP, [
    sx(-572, -571.2, FF, FF + 2.2, 1, 0), sx(-568, -563, up, hd, 2, 1), sx(-560.6, -553.5, up, hd, 3, 1), sx(-551.9, -549.5, up, hd, 1, 1), sx(-538.6, -534.2, up, hd, 2, 1),
    sx(-565.7, -563.8, FF, FF + 2.2, 1, 1), sx(-562.1, -560, FF, FF + 2.2, 1, 1), sx(-543.1, -540.4, 8.2, hd, 2, 0),
  ]);
  E.brick(low, TOP);
  wall(JOG, NW).brick(low, TOP);
  const bar = [NW, NE, SE, SW, JOG];
  const back = wall(SW, JOG);        // the bar's own end, above the roof of the glass wing
  k.S(K.BRICK, BRICK); back.quad(0, back.L, WING - 0.3, TOP);
  k.S(K.ROOF, '#F2F2EE'); k.flat(bar, TOP - 0.12);
  k.S(K.PLAIN, '#D5D1C8');
  for (const w of [N, E, S, wall(JOG, NW), back]) w.box(0, w.L, -0.3, 0.05, TOP - 0.1, TOP + 0.03);
  k.S(K.PLAIN, '#B9BCBC');           // roof units, as on the aerial
  for (const [x, z, w, d, h] of [[-546.5, -733.4, 3, 2, 1.1], [-538, -722.2, 2, 1.4, 0.9], [-528, -724, 1.2, 5, 1.3], [-579, -727, 2, 1.6, 0.8]]) k.box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, TOP - 0.2, TOP + h);
  // sills, the sign on 10th Street, the yard doors, the stair door with its little roof
  k.S(K.PLAIN, CREAM);
  for (const [a, b] of [[-580.4, -575.2], [-573.4, -566], [-564.2, -556.7], [-554.9, -547.2], [-545.4, -537.5], [-535.5, -528.1], [-526.1, -523.5]]) N.box(a - NW[0] - 0.05, b - NW[0] + 0.05, 0, 0.07, up - 0.1, up);
  for (const [a, b] of [[-568, -563], [-560.6, -553.5], [-551.9, -549.5], [-538.6, -534.2]]) S.box(SE[0] - b - 0.05, SE[0] - a + 0.05, 0, 0.07, up - 0.1, up);
  const pl = nx(-573, -565.3);
  k.S(K.PLAIN, '#D8D2C4', { p1: 0.25 }); N.box(pl[0], pl[1], 0, 0.07, FF + 2.33, FF + 2.87);
  word(N, 'plate', pl[0] + 0.15, pl[1] - 0.15, FF + 2.4, FF + 2.8, 0.085, 1, '#D8D2C4');
  k.S(K.PLAIN, '#8D9092'); E.quad(4, 9.2, 5.9, 9.3, 0.03);   // sally port door to the yard (place assumed)
  k.S(K.PLAIN, '#55504B'); E.quad(12, 13.1, 5.9, 8.1, 0.03);
  k.S(K.PLAIN, DARK); { const d = sx(-543.8, -539.7); S.box(d[0], d[1], 0, 1.1, 10.75, 10.85); for (const u of [d[0] + 0.08, d[1] - 0.14]) S.box(u, u + 0.06, 1, 1.06, 7.6, 10.75); }
  k.S(K.PLAIN, '#6E6A63'); S.quad(SE[0] + 540.6, SE[0] + 541.7, 8.1, 10.4, -0.19);

  // ------------------------------------------------ the glass wing
  const D = wall(SW, TIP), V = wall(TIP, JOG), bands = [2.85, 4.3, 7.15];
  for (const [w, bays] of [[D, 14], [V, 5]]) {
    const step = w.L / bays;
    k.S(K.PLAIN, '#A39E9A'); w.box(0, w.L, -0.2, 0.06, low, FF);   // grey block plinth, higher as the ground falls
    k.S(K.GLASS, '#1F2529', { p1: step, p2: w.L, b: [FF, FF + 8, 0, bays] }); w.quad(0, w.L, FF, FF + 8);
    k.S(K.PLAIN, CREAM);
    for (let i = 1; i < bays; i++) w.box(i * step - 0.035, i * step + 0.035, 0, 0.12, FF, FF + 8);
    for (const y of bands) w.box(w === D ? -0.2 : -0.32, w.L + (w === D ? 0.35 : 0), 0, 0.34, FF + y - 0.09, FF + y + 0.09);
  }
  k.S(K.PLAIN, CREAM); D.box(D.L - 0.34, D.L + 0.02, 0, 0.14, FF, FF + 8); V.box(0, 0.34, 0, 0.13, FF, FF + 8);   // the corner post
  {
    const a = D.P(-0.4, 1.5), b = D.P(D.L + 2.6, 1.5), ring = [JOG, SW, a, b, [JOG[0], b[1]]];   // the white roof overhangs Hemphill by 1.5 m
    k.S(K.PLAIN, '#ECEBE5', { p1: 0.12 }); k.prism(ring, FF + 8, WING, false); under(ring, FF + 8);
    k.S(K.ROOF, '#F2F2EE'); k.flat(ring, WING);
  }
  // white metal doors in the second bay from the brick, the dark canopy on two posts and the letters on it
  const dr = V.L - 2 * (V.L / 5);
  k.S(K.PLAIN, '#D9D7D0');
  for (const u of [dr + 0.05, dr + 0.74, dr + 1.43]) V.box(u - 0.05, u + 0.05, 0, 0.09, FF, FF + 2.15);
  V.box(dr, dr + 1.48, 0, 0.09, FF + 2.1, FF + 2.2);
  k.S(K.PLAIN, '#17181A'); for (const u of [dr + 0.62, dr + 0.86]) V.box(u - 0.02, u + 0.02, 0.08, 0.14, FF + 0.8, FF + 1.5);
  k.S(K.LAMP, '#F4F1E8'); for (let i = 0; i < 4; i++) V.box(dr + 0.2 + i * 0.36, dr + 0.3 + i * 0.36, 0.02, 0.08, FF + 2.48, FF + 2.58);
  k.S(K.PLAIN, DARK); V.box(dr - 0.9, V.L + 0.4, 0.3, 1.9, FF + 2.8, FF + 2.9);
  for (const u of [dr - 0.7, V.L - 0.35]) V.box(u - 0.05, u + 0.05, 1.7, 1.8, FF - 0.3, FF + 2.8);
  for (let i = 0; i < 5; i++) word(V, 'police', dr - 0.1, dr + 1.9, FF + 2.88, FF + 3.4, 1.66 + i * 0.025, 3, '#F2F2EE');   // five sheets make solid letters
  // the second public door, on the lot side of the glass
  k.S(K.PLAIN, '#D9D7D0'); for (const u of [1.6, 2.35, 3.1]) D.box(u - 0.05, u + 0.05, 0, 0.14, 8.5, FF + 1.1); D.box(1.55, 3.15, 0, 0.14, FF + 1.05, FF + 1.15);
  k.S(K.GLASS, '#1F2529', { p1: 0.75, p2: 1.5, b: [8.5, FF + 1.1, 0, 4] }); D.quad(1.6, 3.1, 8.5, FF + 1.1, 0.075, 0, 1.5);
  k.S(K.PLAIN, DARK); D.box(0.9, 4.1, 0.1, 1.7, FF + 1.75, FF + 1.85);
  for (let i = 0; i < 5; i++) word(D, 'police', 1.5, 3.5, FF + 1.83, FF + 2.35, 1.46 + i * 0.025, 3, '#F2F2EE');
  lamps.push([-587, -733.5, 6, 0.9], [-580.5, -712, 5, 0.8]);

  // ------------------------------------------------ ground, 9 cm up; the asphalt 14, over the service drives ground.js draws (up to 13), and in their colour: from far away they show through
  const drape = (kind, hex, ring, lift = kind === K.ASPH ? 0.14 : 0.09) => { G.S(kind, hex); G.drape(ring, lift); };
  drape(K.ASPH, '#5B5C5F', rect(-577, -703.8, -501.6, -697.2));
  drape(K.ASPH, '#5B5C5F', rect(SE[0], -735, -502.6, -715));                               // the yard
  for (const r of [[-571, -709.5, -501.6, -703.6], [-570, -697.4, -501.6, -691.5], [-545, -691.5, -506, -685.5]]) drape(K.CONC, '#A6A5A0', rect(...r));   // the stalls are paler, and go on 20 cm under the asphalt
  drape(K.CONC, CONC, rect(-571, -712, -501.6, -709.5));
  drape(K.CONC, CONC, [[-592.6, -717], [-576, -717], [-571, -714.9], [-571, -709.5], [-587, -709.5]]);
  for (const r of [[[-600, -741.4], [-590, -741.4], [-583.3, -735], [-583.3, -730.6], [-590.9, -730.6], [-597, -735.5]], [[-604.3, -733.8], [-600, -741.4], [-597, -735.5], [-601, -729.4]],
    [[-600, -741.4], [-595.6, -741.4], [-606, -751.4], [-611, -751.4]], [[-592, -741.4], [-588, -739.6], [-580, -748.6], [-583.5, -748.6]]]) drape(K.CONC, CONC, r);
  for (const r of [[[-579, -739.1], [-518.5, -748], [-518.5, -734.9], [-583.2, -734.6]], [[-599.4, -729.2], [-591.4, -730.4], [-579.6, -717], [-590.4, -717]]]) drape(K.GRASS, '#8A8F4A', r, 0.07);   // tall grasses along 10th Street and Hemphill
  for (const [a, b] of [[-571, -543], [-534, -531]]) drape(K.GRASS, '#6B9A45', rect(a, -715, b, -712));   // open at the stair door
  drape(K.CONC, CONC, rect(-543, -715, -534, -712));
  drape(K.GRASS, '#6B9A45', rect(-525, -715, -501.6, -712));
  // islands with a kerb
  for (const [x0, z0, x1, z1] of [[-578, -709.5, -571, -704], [STALL(9) - 0.4, -709.5, STALL(10) + 0.2, -704.2], [STALL(23) + 0.6, -712, -501.8, -704], [-547, -697, STALL(10), -691.5], [-506, -697, -501.8, -683.5]]) {
    const r = rect(x0, z0, x1, z1);
    drape(K.CONC, '#BFBCB3', r, 0.17); drape(K.GRASS, '#5F8A3E', rect(x0 + 0.2, z0 + 0.2, x1 - 0.2, z1 - 0.2), 0.2);
    G.S(K.CONC, '#B4B1A8');
    for (let i = 0; i < 4; i++) {
      const a = r[i], b = r[(i + 1) % 4], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      for (let j = 0; j < n; j++) { const p = at(j / n), q = at((j + 1) / n), o = [Math.sign(b[1] - a[1]), 0, -Math.sign(b[0] - a[0])]; G.face([[p[0], H(...p), p[1]], [q[0], H(...q), q[1]], [q[0], H(...q) + 0.17, q[1]], [p[0], H(...p) + 0.17, p[1]]], o); }
    }
  }
  const line = (x0, z0, x1, z1) => drape(K.PLAIN, PAINT, rect(x0, z0, x1, z1), 0.13);
  for (let i = 0; i <= 23; i++) {
    const x = STALL(i);
    if (i !== 9) line(x - 0.05, -709.4, x + 0.05, -704.2);
    if (i && i < 23 && i !== 9) line(x - 0.05, -696.9, x + 0.05, i > 9 ? -686 : -691.6);
  }
  line(STALL(10), -691.55, STALL(22), -691.45);   // the drive to Center Street runs beside it

  // ------------------------------------------------ things on it
  const solid = (name, x0, z0, x1, z1, top, walkable = true) => col.addPolygon(F(rect(x0, z0, x1, z1)), { top, bottom: top - 12, id: ID + name, walkable });
  const post = (name, x, z, r, h) => col.addCircle(x, z, r, { top: H(x, z) + h, bottom: H(x, z) - 1, id: ID + name, walkable: false }, 8);
  { // generator cabinet by the south wall
    const g = H(-528, -713.6);
    k.S(K.PLAIN, '#8C9192'); k.box(-530.4, -714.6, -525.6, -712.8, g - 0.4, g + 2.1); solid('generator', -530.4, -714.6, -525.6, -712.8, g + 2.1);
    k.S(K.PLAIN, '#5E6364'); for (const x of [-529.6, -527.6]) k.face([[x, g + 0.4, -712.78], [x + 1.4, g + 0.4, -712.78], [x + 1.4, g + 1.7, -712.78], [x, g + 1.7, -712.78]], [0, 0, 1]);
  }
  for (const i of [5, 6]) {   // the two chargers, both on the line between their stalls, and the wheel stops
    const X = STALL(i + 0.5), x = STALL(6) + (i - 5.5) * 0.6, g = H(x, -710);
    k.S(K.PLAIN, '#C9CCCD'); k.box(x - 0.17, -710.12, x + 0.17, -709.88, g - 0.2, g + 2); k.S(K.PLAIN, '#22262A', { p1: 0.6 }); k.box(x - 0.13, -709.89, x + 0.13, -709.85, g + 1.25, g + 1.7);
    k.S(K.PLAIN, DARK); k.beam([x + 0.17, g + 1.5, -710], [x + 0.3, g + 0.6, -709.9], 0.04); k.beam([x + 0.3, g + 0.6, -709.9], [x + 0.17, g + 1, -709.95], 0.04);
    k.S(K.PLAIN, '#E8E8E2'); k.box(X - 0.9, -709.35, X + 0.9, -709.2, g - 0.1, g + 0.22);
    post(`charger${i}`, x, -710, 0.2, 2);
  }
  { // emergency post: dark bronze, the word downwards on all four sides, camera and blue lamp on an arm
    const x = -588.2, z = -743.2, g = H(x, z), r = 0.19;
    k.S(K.PLAIN, '#47362C'); k.box(x - r, z - r, x + r, z + r, g - 0.3, g + 2.75);
    const sides = [[[x - r, z - r], [x + r, z - r]], [[x + r, z - r], [x + r, z + r]], [[x + r, z + r], [x - r, z + r]], [[x - r, z + r], [x - r, z - r]]].map(([a, b]) => wall(a, b));
    for (const w of sides) for (let i = 0; i < 9; i++) word(w, i, 0.07, 0.31, g + 2.38 - i * 0.235, g + 2.6 - i * 0.235, 0.01, 0, '#47362C');
    k.S(K.PLAIN, DARK); k.box(x - 0.03, z - 0.03, x + 0.03, z + 0.03, g + 2.75, g + 4); k.beam([x, g + 3.95, z], [x - 0.45, g + 3.95, z], 0.05);
    k.S(K.PLAIN, '#E8E8E4'); k.box(x - 0.55, z - 0.1, x - 0.35, z + 0.1, g + 3.65, g + 3.9);
    k.S(K.BLUE, '#1E46FF'); k.box(x - 0.1, z - 0.1, x + 0.1, z + 0.1, g + 4, g + 4.25);
    post('emergency', x, z, 0.28, 2.8);
  }
  for (const [x, z, ax, az] of [[STALL(3), -711, 0, 1], [-529, -711, 0, 1], [STALL(9) + 1, -694, 0, -1], [-505, -690, -1, 0], [-579.6, -705.5, 1, 0], [-503.4, -733, -1, 0], [-604.6, -743, 1, 0]]) {   // dark poles with one arm
    const g = H(x, z), h = 6.6, X = x + ax * 1.2, Z = z + az * 1.2;
    k.S(K.PLAIN, '#232528'); k.box(x - 0.07, z - 0.07, x + 0.07, z + 0.07, g - 0.3, g + h); k.beam([x, g + h - 0.05, z], [X, g + h - 0.05, Z], 0.07); k.box(X - 0.28, Z - 0.28, X + 0.28, Z + 0.28, g + h - 0.1, g + h + 0.02);
    k.S(K.LAMP, '#F4F1E8'); k.face([[X - 0.22, g + h - 0.11, Z - 0.22], [X + 0.22, g + h - 0.11, Z - 0.22], [X + 0.22, g + h - 0.11, Z + 0.22], [X - 0.22, g + h - 0.11, Z + 0.22]], [0, -1, 0]);
    lamps.push([X, Z, 9, 1]); post(`pole${x}`, x, z, 0.12, h);
  }
  // black steel fence on a low concrete kerb: round the yard (gate open to Center Street) and behind the lot
  [[[-518.4, -735.2], [-502.4, -735.2], [-502.4, -728]], [[-502.4, -721.2], [-502.4, -714.8], [-518.4, -714.8]], [[-570, -691], [-545.4, -691]], [[-545.4, -685], [-506.4, -685]]].forEach((pts, f) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 2.4) || 1, at = (j) => [ax + (bx - ax) * j / n, az + (bz - az) * j / n], s = [(bz - az) / L, 0, (ax - bx) / L];
      for (let j = 0; j < n; j++) {
        const p = at(j), q = at(j + 1), g0 = H(...p), g1 = H(...q), u = j * L / n, v = u + L / n;
        G.S(K.FENCE, '#17181A');
        for (const d of [1, -1]) G.face([[p[0], g0 + 0.22, p[1]], [q[0], g1 + 0.22, q[1]], [q[0], g1 + 1.95, q[1]], [p[0], g0 + 1.95, p[1]]], s.map((e) => e * d), [u, v, v, u]);
        k.S(K.PLAIN, '#17181A'); k.box(p[0] - 0.035, p[1] - 0.035, p[0] + 0.035, p[1] + 0.035, g0, g0 + 2.02);
        k.beam([p[0], g0 + 1.75, p[1]], [q[0], g1 + 1.75, q[1]], 0.035); k.beam([p[0], g0 + 0.4, p[1]], [q[0], g1 + 0.4, q[1]], 0.035);
        k.S(K.CONC, '#B8B4AB'); k.beam([p[0], g0 + 0.06, p[1]], [q[0], g1 + 0.06, q[1]], 0.2, 0.32);
      }
      col.addBox((ax + bx) / 2, (az + bz) / 2, Math.abs(bx - ax) / 2 + 0.08, Math.abs(bz - az) / 2 + 0.08, 0, { top: Math.max(H(ax, az), H(bx, bz)) + 2, bottom: Math.min(H(ax, az), H(bx, bz)) - 1, id: `${ID}fence${f}${i}`, walkable: false });
    }
  });
  // the fleet at home, baked in: [type in cars.js, stall, z, nose north, marked]
  for (const [t, i, z, north, marked] of [[1, 0, -706.7, 1, 1], [0, 4, -706.7, 1, 1], [1, 12, -706.7, 1, 0], [1, 16, -706.7, 1, 1], [1, 1, -694.4, 0, 1], [2, 5, -694.4, 0, 1], [0, 13, -694.4, 0, 1], [1, 19, -688.6, 1, 0]]) {
    const T = CAR_TYPES[t], m = nearCar(T), cx = STALL(i + 0.5), s = north ? 1 : -1, at = (X, Z) => [cx + X * s, z + Z * s], Y = (X, Z) => H(...at(X, Z)) + 0.1;
    for (let e = 0; e < m.body; e += 3) {
      const q = m.I.slice(e, e + 3), tint = m.K[q[0] * 4] > 0.5, c = [0, 1, 2].map((o) => m.C[q[0] * 3 + o]), N3 = [0, 1, 2].map((o) => m.N[q[0] * 3 + o]);
      k.S(K.PLAIN, tint ? CAR : `#${new THREE.Color(...c).getHexString()}`);
      k.face(q.map((v) => { const X = m.P[v * 3], Z = m.P[v * 3 + 2], p = at(X, Z); return [p[0], m.P[v * 3 + 1] + Y(X, Z), p[1]]; }), [N3[0] * s, N3[1], N3[2] * s]);
    }
    if (marked) for (const sd of [1, -1]) {
      const X = sd * (T.W / 2 + 0.012), w = wall(at(X, sd * -1.1), at(X, sd * 1.1)), g = Y(X, 0);   // the doors, words as on the real cars: gold over white
      word(w, 'tech', 0.15, 1.75, g + 0.84, g + 1, 0, 2, CAR); word(w, 'police', 0.2, 1.7, g + 0.52, g + 0.82, 0, 0, CAR);
    }
    col.addBox(cx, z, T.W / 2, T.L / 2, 0, { top: H(cx, z) + T.H, bottom: H(cx, z) - 0.5, id: `${ID}car${i}${z}` });
  }

  // ------------------------------------------------ material, meshes
  const U = (h) => ({ value: look.linV(h) });
  const mat = look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aA; attribute vec4 aB; varying vec4 vA; varying vec4 vB;',
    vertexMain: 'vA = aA; vB = aB;',
    fragmentPars: FRAG,
    fragmentMain: FRAG_MAIN,
    uniforms: { uWarm: U('#FFD7A0'), uCream: U(CREAM), uMortar: U('#B79A86'), uL: { value: Array.from({ length: NL }, (_, i) => new THREE.Vector4(...(lamps[i] || [0, 0, 1, 0]))) }, uText: { value: textAtlas(THREE) } },
  });
  const group = new THREE.Group(), main = k.mesh(mat);
  group.name = 'gtpd_hq';
  group.add(main, G.mesh(mat));
  ctx.castShadow(main);

  // ------------------------------------------------ collision and hand-offs
  col.addPolygon(F(bar), { top: TOP, bottom: low, id: ID + 'bar' });
  col.addPolygon(F([JOG, SW, TIP]), { top: WING, bottom: low, id: ID + 'wing' });
  for (const u of [dr - 0.7, V.L - 0.35]) col.addCircle(...V.P(u, 1.75), 0.08, { top: FF + 2.8, bottom: FF - 2, id: ID + 'canopy', walkable: false }, 6);
  ctx.treeless.push(F([[-604, -742], [-518, -748.5], [-501, -736], [-501, -683], [-571, -690], [-580, -704], [-593, -718]]));
  const trees = [-591, -579, -566, -554, -542, -530, -518, -506].flatMap((x) => [x, -751.8, 0, 0.55]);   // young oaks along 10th Street, big ones south of the lot
  trees.push(-610, -744, 0, 0.45, -605, -737, 0, 0.45, -597, -726, 0, 0.5, -574.5, -706.6, 0, 0.45, STALL(9) + 1, -707, 0, 0.5, -504.4, -707.5, 0, 0.6, -561, -687, 0, 1.2, -552, -685.5, 0, 1.2, -524, -681, 0, 1.1);
  const prevT = ctx.anchors.landmarkTrees;
  ctx.anchors.landmarkTrees = prevT ? Float32Array.from([...prevT, ...trees]) : new Float32Array(trees);
  // Where team_vehicles.js parks the two patrol cars that are not baked in.
  ctx.anchors.gtpdBays = [['gtpd', 5], ['gtpd_suv', 6]].map(([key, i]) => ({ key, x: STALL(i + 0.5), z: -706.5, yaw: Math.PI, y: H(STALL(i + 0.5), -706.5) + 0.06 }));
  return group;
}
