// Lead the Ramblin' Wreck Parade (games-11): Homecoming on Fowler Street. Drive the Wreck from 10th to Ferst Drive at walking
// pace with the parade behind you. Keep the first entry 6 to 20 m back or the parade loses spirit, sound the klaxon (H) at the
// cheer spots, and stop when a contraption breaks down. Game id: parade.
//
// Score = spirit left x 5 + 50 per cheer spot + 100 for a finish in 85-110 s + 50 per size step above the short parade.
//
// Built at the first start: all entries are one merged mesh (each vertex carries its entry's index; the shader places it by a
// matrix from a uniform array, as team_vehicles.js does) plus one borrowed team car. Pushers and spectators are
// ctx.characters. Hidden 15 s after the end. Every contraption is our own design.
// Party: everyone leads a parade of their own, side by side in their Wrecks; each browser shows only its own entries.
import * as THREE from 'three';

const PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ROUTE = [[347.5, -748], [346.3, -628.2], [345.5, -553.4], [345.4, -542.1], [343.7, -400], [343.6, -389], [342.7, -318.6], [342, -262]];
const LEAD = 88;                       // m along ROUTE where the Wreck starts (z -660): the longest parade lines up behind it
const V_MAX = 5, GAP = 9, NEAR = 6;    // followers: top speed, spacing (centre to centre); too close below NEAR
const SIZES = [{ n: 5, far: 20, breaks: [0.45], label: 'Short parade · 5 entries' }, { n: 7, far: 17, breaks: [0.3, 0.68], label: 'Full parade · 7 entries' }, { n: 9, far: 14, breaks: [0.28, 0.66], label: 'Homecoming parade · 9 entries' }];
const CHEERS = [[38, 1], [100, -1], [160, 1], [220, -1], [284, 1], [342, -1]], CHEER_R = 8;   // m past the start, side (1 east)
const PULL = 1, BRAKE = 4;             // followers' m/s2: people pushing a couch get going slowly, so a burst of speed opens the gap
const GAIN = 1, LOSS = 8;              // spirit per second inside and outside the band
const PACE = [85, 110], HALT = 4;

// Entries in parade order. push: how many students push it (these can break down); veh: a borrowed team car; hl: half length.
const ENTRIES = [
  { name: 'convertible', hl: 2.5 }, { name: 'couch', push: 2, hl: 1.3 }, { name: 'yellow jacket', hl: 2.3 }, { name: 'bathtub', push: 1, hl: 1.2 }, { name: 'Conquest', veh: 'wreckracing', hl: 2.2 },
  { name: 'RAT cap', push: 2, hl: 1.5 }, { name: 'woody wagon', hl: 2.4 }, { name: 'four-poster bed', push: 2, hl: 1.4 }, { name: 'whistle truck', hl: 2.5 },
];
const RING = ENTRIES.length, NM = RING + 1;   // the last matrix places the cheer spot's ring

// ---------------------------------------------------------------- the entries' geometry, facing -z, metres
function buildEntries(ctx) {
  const parts = [], mtx = new THREE.Matrix4(), eul = new THREE.Euler();
  let id = 0;
  const put = (g, hex, wheel) => {   // wheel: [radius, hub z], turns about its axle
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute('uv');
    const n = g.attributes.position.count, c = ctx.look.linV(hex), col = new Float32Array(n * 3), f = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { col.set([c.x, c.y, c.z], i * 3); f.set(wheel ? [id, wheel[0], wheel[0], wheel[1]] : [id, 0, 0, 0], i * 4); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aF', new THREE.BufferAttribute(f, 4));
    parts.push(g);
  };
  const turn = (g, x, y, z, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(mtx.makeRotationFromEuler(eul.set(rx, ry, rz)).setPosition(x, y, z));
  const box = (x0, x1, y0, y1, z0, z1, hex, top) => {   // top: [front z, rear z, x scale] of the upper face
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).toNonIndexed(), P = g.attributes.position;
    if (top) { for (let i = 0; i < P.count; i++) if (P.getY(i) > y1 - 1e-4) P.setXYZ(i, P.getX(i) * top[2], y1, P.getZ(i) < (z0 + z1) / 2 ? top[0] : top[1]); g.computeVertexNormals(); }
    put(g, hex);
  };
  const cyl = (r0, r1, h, x, y, z, hex, rx = 0, rz = 0, seg = 12) => put(turn(new THREE.CylinderGeometry(r1, r0, h, seg), x, y, z, rx, 0, rz), hex);
  const ball = (r, x, y, z, hex, sx = 1, sy = 1, sz = 1) => put(new THREE.SphereGeometry(r, 12, 8).scale(sx, sy, sz).translate(x, y, z), hex);
  const wheels = (xs, zs, r, w, hub) => {   // tyre, hub cap and three crossed spokes, so the turning shows
    for (const z of zs) for (const x of [-xs, xs]) {
      put(turn(new THREE.CylinderGeometry(r, r, w, 16), x, r, z, 0, 0, PI / 2), '#1C1C1E', [r, z]);
      const o = x + Math.sign(x) * (w / 2 + 0.006);
      put(turn(new THREE.CylinderGeometry(r * 0.3, r * 0.3, 0.02, 10), o, r, z, 0, 0, PI / 2), hub, [r, z]);
      for (let k = 0; k < 3; k++) put(new THREE.BoxGeometry(0.014, r * 1.56, 0.035).applyMatrix4(mtx.makeRotationX((k * PI) / 3).setPosition(o, r, z)), hub, [r, z]);
    }
  };
  const SKIN = ['#E6B591', '#A9714A', '#7D4F31', '#F3D3BC'], SHIRT = ['#003057', '#B3A369', '#F2F2EE', '#EAAA00'];
  let who = 0;
  const rider = (x, y, z, wave) => {   // a seated student from the hips up, one arm up if they wave
    const s = SKIN[who % 4], t = SHIRT[(who * 3 + 1) % 4]; who++;
    box(x - 0.19, x + 0.19, y, y + 0.5, z - 0.12, z + 0.12, t, [z - 0.1, z + 0.1, 1]);
    ball(0.13, x, y + 0.68, z, s, 1, 1.15, 1.05); ball(0.137, x, y + 0.72, z + 0.025, '#2A1D14', 1, 1.0, 1);
    cyl(0.05, 0.045, 0.5, x - 0.24, y + 0.25, z - 0.06, s, 0.35, 0, 6);
    if (wave) cyl(0.05, 0.04, 0.6, x + 0.28, y + 0.72, z, s, 0, -0.3, 6); else cyl(0.05, 0.045, 0.5, x + 0.24, y + 0.25, z - 0.06, s, 0.35, 0, 6);
  };
  const bunting = (x, y, z0, z1, n) => { for (let i = 0; i < n; i++) { const a = z0 + ((z1 - z0) * i) / n, b = z0 + ((z1 - z0) * (i + 1)) / n, g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([x, y, a, x, y, b, x, y - 0.26, (a + b) / 2], 3)); g.computeVertexNormals(); put(g, i % 2 ? '#EAAA00' : '#F2F2EE'); } };
  const sides = (f) => { f(-1); f(1); };
  const CREAM = '#EFE7D2', GLASS = '#2A3138', CHROME = '#C9CED2', NAVY = '#003057', GOLD = '#B3A369', BUZZ = '#EAAA00', WOOD = '#A66B38', DARK = '#1F1F22';

  id = 0;   // a finned convertible, navy over cream, two riders on the back deck
  box(-0.95, 0.95, 0.32, 0.7, -2.5, 2.5, CREAM); box(-0.95, 0.95, 0.7, 0.98, -2.45, 2.45, NAVY, [-2.3, 2.4, 0.96]);
  box(-0.72, 0.72, 0.98, 1.0, -0.6, 1.1, '#7C2B26'); box(-0.75, 0.75, 0.98, 1.4, -0.92, -0.86, GLASS, [-0.62, -0.56, 0.92]);
  box(-0.7, 0.7, 0.98, 1.2, 1.12, 1.3, '#7C2B26'); box(-0.7, 0.7, 0.98, 1.22, 0.05, 0.2, '#7C2B26');
  sides((s) => { const a = [s * 0.86, s * 0.95].sort((p, q) => p - q); box(a[0], a[1], 0.95, 1.28, 1.2, 2.5, NAVY, [2.2, 2.5, 1]); cyl(0.07, 0.07, 0.05, s * 0.9, 1.1, 2.52, '#B0201A', PI / 2, 0, 8); cyl(0.12, 0.12, 0.06, s * 0.72, 0.78, -2.48, '#F4F0E0', PI / 2, 0, 10); });
  box(-0.98, 0.98, 0.34, 0.46, -2.6, -2.5, CHROME); box(-0.98, 0.98, 0.34, 0.46, 2.5, 2.6, CHROME); box(-0.55, 0.55, 0.52, 0.7, -2.54, -2.48, CHROME);
  rider(-0.38, 1.0, -0.1, false); rider(-0.35, 1.2, 1.2, true); rider(0.35, 1.2, 1.2, true); bunting(-0.97, 0.94, -2.2, 2.2, 10); bunting(0.97, 0.94, -2.2, 2.2, 10); wheels(0.85, [-1.6, 1.5], 0.35, 0.2, CHROME);

  id = 1;   // a couch on four bicycle wheels under a patio umbrella
  box(-1.0, 1.0, 0.55, 0.62, -0.95, 1.0, WOOD); box(-0.95, 0.95, 0.62, 0.95, -0.45, 0.6, '#8C3B34'); box(-0.95, 0.95, 0.95, 1.5, 0.35, 0.62, '#9E463D', [0.45, 0.66, 1]);
  sides((s) => { const a = [s * 0.78, s * 1.0].sort((p, q) => p - q); box(a[0], a[1], 0.62, 1.2, -0.5, 0.62, '#9E463D'); }); box(-0.75, -0.02, 0.95, 1.06, -0.42, 0.36, '#B5544A'); box(0.02, 0.75, 0.95, 1.06, -0.42, 0.36, '#B5544A');
  cyl(0.025, 0.025, 1.9, 0, 1.6, 0.75, CHROME, 0, 0, 6);
  for (let i = 0; i < 8; i++) put(new THREE.ConeGeometry(1.25, 0.45, 2, 1, true, (i * PI) / 4, PI / 4).translate(0, 2.6, 0.75), i % 2 ? '#F2F2EE' : BUZZ);
  box(-0.7, 0.7, 1.0, 1.05, 1.5, 1.55, DARK); sides((s) => cyl(0.02, 0.02, 0.75, s * 0.6, 0.83, 1.25, DARK, 0.85, 0, 6)); rider(-0.38, 1.06, 0.05, true); rider(0.38, 1.06, 0.05, false); wheels(1.1, [-0.7, 0.75], 0.42, 0.06, CHROME);

  id = 2;   // a hatchback dressed as a yellow jacket: stripes, wings, feelers, a stinger
  box(-0.86, 0.86, 0.3, 0.85, -2.0, 2.0, BUZZ); for (const z of [-1.1, -0.2, 0.7, 1.55]) box(-0.875, 0.875, 0.29, 0.865, z - 0.22, z + 0.22, DARK);
  box(-0.78, 0.78, 0.85, 1.4, -0.9, 1.9, GLASS, [-0.3, 1.5, 0.86]); box(-0.68, 0.68, 1.39, 1.45, -0.32, 1.5, BUZZ); box(-0.69, 0.69, 1.4, 1.46, 0.2, 0.7, DARK);
  sides((s) => { ball(0.3, s * 0.42, 1.0, -1.75, '#F2F2EE'); ball(0.14, s * 0.44, 1.03, -2.0, DARK); cyl(0.025, 0.02, 0.9, s * 0.4, 1.6, -1.6, DARK, 0.5, -s * 0.3, 6); ball(0.09, s * 0.53, 2.0, -1.83, BUZZ); put(turn(new THREE.SphereGeometry(1, 14, 6).scale(0.85, 0.03, 0.45), s * 0.95, 1.85, 0.6, 0, s * 0.35, s * 0.5), '#E4EDF1'); });
  put(turn(new THREE.ConeGeometry(0.3, 0.9, 12), 0, 0.75, 2.4, PI / 2), DARK); wheels(0.78, [-1.3, 1.3], 0.32, 0.22, '#F2F2EE');

  id = 3;   // a bathtub on tricycle wheels with a shower rail
  put(new THREE.CylinderGeometry(0.5, 0.36, 0.62, 20).scale(1.15, 1, 1.9).translate(0, 0.98, 0), '#F4F4F0'); put(new THREE.TorusGeometry(0.5, 0.05, 6, 24).rotateX(PI / 2).scale(1.17, 1, 1.92).translate(0, 1.29, 0), '#FFFFFF');
  put(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 20).scale(1.12, 1, 1.85).translate(0, 1.22, 0), '#BFE3EE'); for (let i = 0; i < 9; i++) ball(0.1 + 0.03 * (i % 3), 0.35 * Math.sin(i * 2.1), 1.27, 0.75 * Math.cos(i * 1.3), '#FFFFFF');
  sides((s) => cyl(0.02, 0.02, 1.1, s * 0.5, 1.85, 0.1, CHROME, 0, 0, 6)); box(-0.5, 0.5, 2.38, 2.42, 0.08, 0.12, CHROME); for (let i = 0; i < 6; i++) box(-0.5 + i / 6 + 0.01, -0.5 + (i + 1) / 6 - 0.01, 1.75, 2.38, 0.09, 0.11, i % 2 ? '#F2F2EE' : BUZZ);
  rider(0, 1.05, 0.5, true); box(-0.55, 0.55, 0.5, 0.58, -0.7, 0.75, DARK); box(-0.5, 0.5, 1.05, 1.1, 1.35, 1.4, DARK); sides((s) => cyl(0.02, 0.02, 0.85, s * 0.45, 0.82, 1.1, DARK, 0.9, 0, 6)); wheels(0.62, [-0.6, 0.65], 0.36, 0.07, BUZZ);

  id = 5;   // the giant rolling RAT cap
  put(new THREE.SphereGeometry(1.15, 20, 8, 0, PI * 2, 0, PI / 2).scale(1, 0.95, 1.1).translate(0, 0.85, 0.1), BUZZ); cyl(1.16, 1.16, 0.24, 0, 0.82, 0.1, NAVY, 0, 0, 24);
  put(new THREE.CylinderGeometry(0.85, 0.95, 0.1, 18, 1, false, PI / 2, PI).rotateX(0.5).translate(0, 0.98, -1.1), BUZZ); ball(0.11, 0, 1.97, 0.1, NAVY);
  box(-0.18, 0.18, 1.15, 1.55, -1.12, -1.04, '#F2F2EE'); box(-0.8, 0.8, 0.45, 0.6, -1.0, 1.2, WOOD); box(-0.7, 0.7, 1.0, 1.05, 1.7, 1.75, DARK); sides((s) => cyl(0.02, 0.02, 0.75, s * 0.6, 0.8, 1.45, DARK, 0.85, 0, 6)); wheels(0.95, [-0.75, 0.85], 0.3, 0.09, CHROME);

  id = 6;   // a wood-sided wagon with a surf of pennants on the roof
  box(-0.88, 0.88, 0.34, 0.95, -2.35, 2.3, '#2F5D50'); box(-0.895, 0.895, 0.45, 0.9, -0.5, 2.2, WOOD); for (const z of [-0.5, 0.4, 1.3, 2.16]) box(-0.905, 0.905, 0.42, 0.95, z, z + 0.07, '#D9B27C');
  box(-0.8, 0.8, 0.95, 1.5, -0.75, 2.2, GLASS, [-0.4, 2.1, 0.94]); box(-0.8, 0.8, 1.49, 1.57, -0.5, 2.2, '#D9B27C'); box(-0.8, 0.8, 0.95, 1.1, -2.25, -0.85, '#2F5D50', [-2.1, -0.8, 0.8]);
  sides((s) => { cyl(0.13, 0.13, 0.08, s * 0.66, 0.8, -2.36, '#F4F0E0', PI / 2, 0, 10); cyl(0.012, 0.012, 0.9, s * 0.65, 2.0, 1.9, CHROME, 0, 0, 5); bunting(s * 0.8, 1.57, -0.4, 2.1, 7); });
  box(-0.9, 0.9, 0.36, 0.48, -2.46, -2.36, CHROME); box(-0.65, 0.65, 2.2, 2.45, 1.88, 1.92, NAVY); box(-0.6, 0.6, 2.28, 2.37, 1.865, 1.935, BUZZ); wheels(0.8, [-1.5, 1.4], 0.34, 0.2, '#F2F2EE');

  id = 7;   // a four-poster bed
  box(-0.95, 0.95, 0.5, 0.65, -1.15, 1.15, WOOD); box(-0.9, 0.9, 0.65, 0.95, -1.1, 1.1, '#F4F4F0'); box(-0.93, 0.93, 0.68, 0.99, -1.12, 0.45, NAVY); box(-0.94, 0.94, 0.69, 1.0, -0.35, -0.05, GOLD); sides((s) => box(s * 0.42 - 0.32, s * 0.42 + 0.32, 0.95, 1.1, 0.62, 1.02, '#FFFFFF'));
  sides((s) => { for (const z of [-1.1, 1.1]) cyl(0.04, 0.03, 1.9, s * 0.9, 1.55, z, WOOD, 0, 0, 8); bunting(s * 0.92, 2.48, -1.1, 1.1, 6); }); box(-0.95, 0.95, 2.46, 2.52, -1.15, 1.15, GOLD); box(-0.9, 0.9, 0.65, 1.5, 1.1, 1.16, WOOD);
  rider(0, 1.0, 0.1, true); wheels(1.02, [-0.85, 0.85], 0.3, 0.07, CHROME);

  id = 8;   // a flatbed with a steam whistle and a T
  box(-0.95, 0.95, 0.5, 0.62, -2.4, 2.5, DARK); box(-0.88, 0.88, 0.45, 1.15, -2.45, -0.6, GOLD, [-2.35, -0.6, 0.97]); box(-0.82, 0.82, 1.15, 1.75, -1.55, -0.6, GLASS, [-1.25, -0.65, 0.92]); box(-0.78, 0.78, 1.74, 1.82, -1.28, -0.62, GOLD);
  box(-1.0, 1.0, 0.62, 0.74, -0.5, 2.5, WOOD); cyl(0.32, 0.32, 1.0, 0, 1.24, 0.4, '#B5763A', 0, 0, 16); cyl(0.36, 0.2, 0.2, 0, 1.84, 0.4, '#D6A35C', 0, 0, 16); cyl(0.16, 0.16, 0.55, 0, 2.2, 0.4, '#D6A35C', 0, 0, 12); ball(0.17, 0, 2.48, 0.4, '#D6A35C'); box(-0.5, 0.5, 1.05, 1.1, 0.72, 0.76, CHROME);
  box(-0.7, 0.7, 2.1, 2.45, 1.6, 1.85, BUZZ); box(-0.2, 0.2, 0.74, 2.1, 1.6, 1.85, BUZZ); sides((s) => { cyl(0.13, 0.13, 0.06, s * 0.62, 0.82, -2.46, '#F4F0E0', PI / 2, 0, 10); bunting(s * 1.01, 0.74, -0.5, 2.5, 8); }); wheels(0.86, [-1.7, 1.5], 0.36, 0.22, '#F2F2EE');
  id = RING; put(new THREE.TorusGeometry(CHEER_R, 0.13, 5, 56).rotateX(PI / 2), BUZZ);
  return ctx.utils.mergeGeometries(parts);
}

const FVERT = {
  vertexPars: `attribute vec4 aF; uniform mat4 uPM[${NM}]; uniform float uRoll[${NM}]; varying float vGl;`,
  vertexMain: `
    int fi = int(aF.x + 0.5);
    vGl = step(${RING}.0 - 0.5, aF.x);
    if (aF.y > 0.0) {
      float a = uRoll[fi] / aF.y, ca = cos(a), sa = sin(a);
      vec3 h = vec3(0.0, aF.z, aF.w), p = transformed - h, q = objectNormal;
      transformed = h + vec3(p.x, ca * p.y - sa * p.z, sa * p.y + ca * p.z);
      objectNormal = vec3(q.x, ca * q.y - sa * q.z, sa * q.y + ca * q.z);
    }
    transformed = (uPM[fi] * vec4(transformed, 1.0)).xyz;
    objectNormal = mat3(uPM[fi]) * objectNormal;`,
};
const FFRAG = { fragmentPars: 'varying float vGl;', fragmentMain: 'emissive = vColor * vGl * (0.35 + 0.9 * uNight);' };

// ---------------------------------------------------------------- the game
export async function init(ctx) {
  const G = ctx.games, T = ctx.traditions, A = ctx.avatar, R = ctx.wreck, { ui, look } = ctx, GT = look.GT;
  if (!G || !R) return;
  const P = G.path(ROUTE, 1e9), o = { x: 0, z: 0, dx: 0, dz: 0 }, white = look.lin('#F2F2F2');
  const groundAt = (x, z, y) => ctx.collide.groundAt(x, z, y ?? ctx.heightAt(x, z) + 1);
  const spot = (i) => { const [s, side] = CHEERS[i]; G.at(P, LEAD + s, o); return { x: o.x - o.dz * side * 4, z: o.z + o.dx * side * 4, cx: o.x - o.dz * side * 6.9, cz: o.z + o.dx * side * 6.9, side, dx: o.dx, dz: o.dz }; };
  G.at(P, LEAD, o);
  const START = new THREE.Vector3(o.x, groundAt(o.x, o.z), o.z), YAW = Math.atan2(o.dx, -o.dz);
  G.register({
    id: 'parade', title: "Ramblin' Wreck Parade", pin: 'Wreck Parade', x: START.x, z: START.z, range: 300, unit: 'pts', medals: { gold: 850, silver: 700, bronze: 500 },
    hint: 'In the Wreck on Fowler Street, south of 10th', when: () => A.mode === 'walk' || A.mode === 'wreck',
  });
  const reward = () => { R.prize = G.get('parade').medal > 0; };
  reward();

  const uni = { uPM: { value: Array.from({ length: NM }, () => new THREE.Matrix4()) }, uRoll: { value: new Float32Array(NM) } };
  const HID = new THREE.Matrix4().makeScale(0, 0, 0);
  let mesh = null, spots = null;
  const cars = [];   // by entry, kept for the next parade: their geometry is shared with the real cars, so it cannot be disposed
  const F = [], crowd = [];   // followers in order { e, s, v, roll, obj, push: [characters] }; spectators { c, spot, x, y, z, yaw, t, vy, h }
  const q = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), p3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const pr = { on: false, size: SIZES[0], t: 0, s: 0, spirit: 100, cheers: 0, done: [], halt: 0, broke: 0, who: -1, gap: GAP, after: 0, at: START };

  function build(n) {
    clearEntries();
    if (!mesh) {
      mesh = new THREE.Mesh(buildEntries(ctx), look.litMaterial({ vertexColors: true, side: THREE.DoubleSide, uniforms: uni, ...FVERT, ...FFRAG }));
      mesh.name = 'parade:entries'; mesh.frustumCulled = false;
      ctx.castShadow(mesh, look.depthMaterial({ side: THREE.DoubleSide, uniforms: uni, ...FVERT }));
      ctx.addLayer('parade', mesh);
      spots = CHEERS.map((_, i) => spot(i));
    }
    mesh.visible = true;
    uni.uPM.value.forEach((m) => m.copy(HID));
    for (let i = 0; i < n; i++) {
      const e = ENTRIES[i], f = { e, i, s: LEAD - GAP * (i + 1), v: 0, roll: 0, obj: e.veh ? (cars[i] ||= ctx.teamVehicles?.makeVisual(e.veh)) : null, push: [] };
      if (f.obj) { f.obj.rotation.order = 'YXZ'; f.obj.frustumCulled = false; ctx.scene.add(f.obj); ctx.castShadow(f.obj); f.spin = f.obj.material.uniforms.uA.value[ctx.teamVehicles.list.findIndex((d) => d.key === e.veh)]; }
      for (let k = 0; k < (e.push || 0) && ctx.characters; k++) { const c = ctx.characters.make(); ctx.scene.add(c.object); f.push.push(c); }
      F.push(f);
    }
    const fans = ctx.isTouch || ctx.quality.detail < 0.9 ? 3 : 5;
    if (ctx.characters) spots.forEach((sp, i) => {
      for (let k = 0; k < fans; k++) {
        const u = (k - (fans - 1) / 2) * 1.15 + Math.random() * 0.3, back = (k % 2) * 0.9, x = sp.cx + sp.dx * u - sp.dz * sp.side * back, z = sp.cz + sp.dz * u + sp.dx * sp.side * back, c = ctx.characters.make();
        c.object.rotation.y = -Math.atan2(sp.dz * sp.side, sp.dx * sp.side);   // faces the street
        ctx.scene.add(c.object);
        crowd.push({ c, i, x, y: groundAt(x, z), z, h: 0, vy: 0, t: Math.random() * 2 });
      }
    });
  }
  function clearEntries() {
    for (const f of F) { for (const c of f.push) c.dispose(); if (f.obj) { ctx.uncastShadow(f.obj); f.obj.removeFromParent(); } }
    for (const m of crowd) m.c.dispose();
    F.length = crowd.length = 0;
    if (mesh) mesh.visible = false;
    pr.after = 0;
  }

  // ---------------------------------------------------------------- start and end
  async function start() {
    if (A.mode !== 'walk' && A.mode !== 'wreck') return;
    if (ctx.party && !(await ctx.party.ask('parade'))) return;
    const n = await ui.choose('Lead the parade', SIZES.map((s, i) => ({ label: `${s.label} · gap ${NEAR}-${s.far} m${i ? ` · +${i * 50} points` : ''}`, value: i + 1 })));
    if (n) begin(n - 1);
  }
  async function begin(k) {
    const redo = () => {   // solo starts over; a party's clock goes on, so the Wreck only returns to the street
      if (!pr.on) return;
      if (!ctx.party?.playing) { begin(k); return; }
      G.at(P, pr.s, o); G.teleport(o.x, o.z, Math.atan2(o.dx, -o.dz));
    };
    if (!(await G.claim('Wreck Parade', stop, { reset: redo }))) return;
    const side = ctx.party?.playing ? Math.ceil((ctx.party.mine.members.length - 1) / 2) || 1 : 1;   // a party fits between the kerbs
    pr.at = START.clone().setX(G.spot(START.x, START.z, YAW, Math.min(2.4, 3.2 / side)).x);
    if (A.mode !== 'wreck') { R.park(pr.at, YAW); A.setMode('wreck'); }   // on foot: the Wreck is brought to the line
    Object.assign(pr, { on: true, size: SIZES[k], k, t: 0, s: LEAD, spirit: 100, cheers: 0, done: CHEERS.map(() => 0), halt: 0, broke: 0, who: -1, gap: GAP });
    build(pr.size.n);
    place(0, 1);
    G.teleport(pr.at.x, pr.at.z, YAW);
    rings();
    G.countdown(5.2, null, `Hold about 10 mph · ${ctx.isTouch ? 'HORN' : 'H'} in the gold rings`);
  }
  function rings() {   // the next cheer spot's ring, laid along the street's slope, and the finish arch
    const i = pr.done.findIndex((d) => !d), m = uni.uPM.value[RING];
    if (i < 0) m.copy(HID);
    else {
      const { x, z, dx, dz } = spots[i], a = groundAt(x + dx * CHEER_R, z + dz * CHEER_R), b = groundAt(x - dx * CHEER_R, z - dz * CHEER_R);
      m.compose(p3.set(x, (a + b) / 2 + 0.12, z), q.setFromEuler(eul.set(Math.atan2(a - b, 2 * CHEER_R), -Math.atan2(dx, -dz), 0)), one);
    }
    G.at(P, P.len, o);
    T?.setGates([[o.x, o.z, Math.atan2(o.dx, -o.dz), 6.5, white]]);
    ctx.markers.set('parade:next', i >= 0 ? { x: spots[i].x, z: spots[i].z, label: 'Cheer spot', color: GT.buzz, kind: 'pin' } : { x: o.x, z: o.z, label: 'Ferst Drive', color: GT.gold, kind: 'pin' });
  }
  function clear() {
    pr.on = false; pr.after = 15;
    T?.setGates([]); ctx.markers.delete('parade:next'); ui.panel('parade', null);
  }
  function stop() { clear(); clearEntries(); G.release(); }
  function end(won) {
    const k = pr.k, sp = Math.round(pr.spirit) * 5, ch = pr.cheers * 50, pace = pr.t >= PACE[0] && pr.t <= PACE[1], size = k * 50;
    clear();
    if (won) { G.sfx.fanfare(); G.sfx.cheer(); T?.confetti(A.pos.x, A.pos.y + 3, A.pos.z, 90); } else ctx.audio.tone({ type: 'triangle', f: 330, f1: 160, dur: 0.6, gain: 0.07, attack: 0.02 });
    G.finish({
      id: 'parade', title: won ? 'The parade made it' : 'The parade fell apart', value: won ? sp + ch + (pace ? 100 : 0) + size : null, retry: () => begin(k),
      next: won ? undefined : `Keep the first entry ${NEAR}-${pr.size.far} m behind you`,
      lines: won ? [{ k: 'Spirit', v: `${Math.round(pr.spirit)}% · ${sp}` }, { k: 'Cheer spots', v: `${pr.cheers} of ${CHEERS.length} · ${ch}` }, { k: `Pace (${G.fmt(PACE[0])}-${G.fmt(PACE[1])})`, v: `${G.fmt(pr.t)} · ${pace ? 100 : 0}`, hi: pace }, { k: pr.size.label, v: `${size}` }]
        : [{ k: 'Route done', v: `${Math.round(((pr.s - LEAD) / (P.len - LEAD)) * 100)}%` }, { k: 'Cheer spots', v: `${pr.cheers} of ${CHEERS.length}` }],
    });
    reward();
  }

  // ---------------------------------------------------------------- the parade itself
  function place(dt, snap) {   // followers along the route, their wheels, pushers and the hidden rest
    let lead = pr.s, lv = ctx.state === 'play' ? Math.max(0, R.speed) : 0;   // in a menu the Wreck stands
    for (const f of F) {
      const want = pr.halt > 0 ? 0 : clamp(lv + (lead - GAP - f.s) * 1.2, -1.5, V_MAX);
      f.v += clamp(want - f.v, -BRAKE * dt, PULL * dt);
      f.s += f.v * dt; f.roll -= f.v * dt;
      lead = f.s; lv = Math.max(0, f.v);
      G.at(P, f.s, o);
      const x = o.x, z = o.z, yaw = Math.atan2(o.dx, -o.dz), hl = f.e.hl * 0.6, y = groundAt(x, z), broken = pr.halt > 0 && pr.who === f.i;
      const pitch = Math.atan2(groundAt(x + o.dx * hl, z + o.dz * hl) - groundAt(x - o.dx * hl, z - o.dz * hl), 2 * hl), bob = f.v > 0.3 ? 0.012 * Math.sin(f.s * 3.1 + f.i) : 0;
      eul.set(pitch, -yaw, broken ? 0.14 : bob);
      p3.set(x, y + 0.05, z);
      if (f.obj) { f.obj.position.copy(p3); f.obj.rotation.copy(eul); f.spin.x = f.roll / 0.31; }
      else uni.uPM.value[f.i].compose(p3, q.setFromEuler(eul), one);
      uni.uRoll.value[f.i] = f.roll;
      f.push.forEach((c, k) => {
        const side = f.push.length > 1 ? (k ? 0.42 : -0.42) : 0, b = f.e.hl + 0.75 + (broken ? 0.5 : 0), cx = x - o.dx * b - o.dz * side, cz = z - o.dz * b + o.dx * side;
        c.object.position.set(cx, groundAt(cx, cz) + 0.05, cz); c.object.rotation.y = -yaw;
        c.update(dt, Math.abs(f.v), false);
        if (!snap && f.v > 0.5) c.lean = -0.16;   // leaning into it
      });
    }
  }
  function cheering(dt) {
    for (const m of crowd) {
      const far = Math.abs(m.z - A.pos.z) > 130;
      m.c.object.visible = !far;
      if (far) continue;
      m.t -= dt;
      const up = pr.done[m.i] > 0 && ctx.time - pr.done[m.i] < 5;
      if (m.h <= 0 && m.t <= 0) { m.vy = up ? 3.4 : 1.9; m.t = up ? 0.75 + Math.random() * 0.4 : 1.5 + Math.random() * 3; }
      m.vy -= 12 * dt; m.h = Math.max(0, m.h + m.vy * dt);
      m.c.object.position.set(m.x, m.y + m.h, m.z);
      m.c.update(dt, 0, m.h > 0.02);
    }
  }
  function roadClosed() {   // cars: none on the route, and those about to turn into it wait
    const L = ctx.npcs?.traffic?.list;
    if (!L) return;
    for (const c of L) {
      if (!c.on || c.z < -752 || c.z > -252) continue;
      const dx = c.x - 344.8, ax = Math.abs(dx);
      if (ax < 6.5) c.on = false; else if (ax < 15 && dx * Math.sin(c.yaw) < 0) c.v = 0;
    }
  }
  function honk() {
    const i = spots.findIndex((sp, j) => !pr.done[j] && Math.hypot(A.pos.x - sp.x, A.pos.z - sp.z) < CHEER_R);
    if (i < 0) return;
    pr.done[i] = ctx.time || 1e-3; pr.cheers++;
    pr.spirit = Math.min(100, pr.spirit + 10);
    G.sfx.cheer(); T?.confetti(spots[i].cx, groundAt(spots[i].cx, spots[i].cz) + 1.5, spots[i].cz, 30);
    ui.toast('The crowd loves it: +50', 1600);
    rings();
  }
  let hudT = 0, wasReady = false;
  function hud() {
    const g = pr.gap, ok = g >= NEAR && g <= pr.size.far, c = ok ? GT.buzz : '#FF6B5A', sp = Math.round(pr.spirit);
    ui.panel('parade', `<div class="rb-k">Wreck Parade · ${G.fmt(pr.t)}</div><b style="font-size:22px${ok ? '' : ';color:#FF9A8C'}">${g.toFixed(0)} m</b> ${pr.halt > 0 ? `STOP · ${Math.ceil(pr.halt)} s` : g > pr.size.far ? 'slow down' : g < NEAR ? 'move up' : 'good gap'}
<div style="position:relative;height:8px;margin:6px 0 2px;background:rgba(255,255,255,.18)"><i style="position:absolute;top:0;bottom:0;left:${(NEAR / 30) * 100}%;width:${((pr.size.far - NEAR) / 30) * 100}%;background:rgba(234,170,0,.45)"></i><i style="position:absolute;top:-3px;bottom:-3px;width:4px;left:${clamp(g / 30, 0, 0.98) * 100}%;background:#fff"></i></div>
<div style="margin-top:4px">Spirit ${sp} · Cheers ${pr.cheers}/${CHEERS.length}</div><div style="height:6px;background:rgba(255,255,255,.18)"><div style="height:100%;width:${sp}%;background:${c}"></div></div>`);
  }
  function along() {   // the Wreck's distance along the route
    let best = 1e9, s = pr.s;
    for (let i = 1; i < P.pts.length; i++) {
      const a = P.pts[i - 1], b = P.pts[i], l = P.L[i] - P.L[i - 1], ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, t = clamp((A.pos.x - a[0]) * ux + (A.pos.z - a[1]) * uz, 0, l), d = Math.hypot(A.pos.x - a[0] - ux * t, A.pos.z - a[1] - uz * t);
      if (d < best) { best = d; s = P.L[i - 1] + t; }
    }
    pr.off = best;
    return s;
  }

  G.party({ id: 'parade', title: 'Wreck Parade', unit: 'pts', options: SIZES.map((s, i) => ({ label: s.label, value: i })), start: ({ opts }) => begin(SIZES[opts] ? opts : 0) });
  ctx.interact.add({
    id: 'parade:start', pos: START, r: 6, get label() { return `Lead the parade · ${G.targets('parade')}`; },
    when: () => !ctx.activity && (A.mode === 'walk' || A.mode === 'wreck'), use: () => start(),
  });
  ctx.parade = { begin, state: () => ({ ...pr, len: P.len, lead: LEAD, f: F.map((f) => +f.s.toFixed(1)), spots }) };   // tests

  return {
    update(dt) {
      const ready = A.mode === 'wreck' && !ctx.activity && Math.hypot(A.pos.x - START.x, A.pos.z - START.z) < 6;   // on the line Q (touch: START) starts the parade
      if (ready !== wasReady) { wasReady = ready; ctx.emit('ui:buttons', { owner: 'parade:line', buttons: ready ? [{ action: 'interact', label: 'START' }] : [] }); }
      R.noExit = ready || pr.on;
      if (!pr.on) {
        if (pr.after > 0 && ctx.state === 'play') { place(dt); cheering(dt); if ((pr.after -= dt) <= 0) clearEntries(); }
        return;
      }
      if (!G.live) return;
      if (A.mode !== 'wreck') { stop(); ui.toast('The parade stopped: you left the Wreck.'); return; }
      roadClosed();
      if (G.counting > 0) {   // the Wreck holds; the view swings from the line-up behind to the street ahead
        R.park(pr.at, YAW);
        const k = clamp((G.counting - 1.2) / 1.6, 0, 1);
        A.camYaw = YAW + PI * 0.86 * k * k * (3 - 2 * k);
        place(dt); cheering(dt);
        return;
      }
      pr.t += dt;
      pr.s = along();
      // a contraption breaks down: everyone behind you stops until it is fixed
      if (pr.broke < pr.size.breaks.length && pr.s - LEAD > (P.len - LEAD) * pr.size.breaks[pr.broke]) {
        const c = F.filter((f) => f.e.push), f = c[pr.broke++ % c.length];
        pr.halt = HALT; pr.who = f.i;
        ui.banner('STOP!', `The ${f.e.name} lost a wheel. Wait for it.`, 2600); G.sfx.beep(330, 0.35);
      } else if (pr.halt > 0 && (pr.halt -= dt) <= 0) { pr.halt = 0; pr.who = -1; G.sfx.gate(); ui.toast('Fixed. Roll on.', 1600); }
      place(dt); cheering(dt);
      pr.gap = pr.s - F[0].s;
      if (ctx.input.pressed('horn')) honk();
      const ok = pr.gap >= NEAR && pr.gap <= pr.size.far && pr.off < 12;
      pr.spirit = clamp(pr.spirit + (ok ? GAIN : -LOSS) * dt, 0, 100);
      const i = pr.done.findIndex((d) => !d);   // a spot driven past without the klaxon is gone
      if (i >= 0 && pr.s > LEAD + CHEERS[i][0] + CHEER_R) { pr.done[i] = -1; rings(); }
      const far = Math.max(0, pr.s - LEAD) / (P.len - LEAD);
      G.progress(Math.round(pr.cheers * 50 + (pr.spirit * 5 + pr.k * 50) * far));   // spirit counts by the way done: standing at the start earns nothing
      if (pr.spirit <= 0) return end(false);
      if (pr.s >= P.len - 0.5) return end(true);
      if ((hudT -= dt) <= 0) { hudT = 0.1; hud(); }
    },
  };
}
