// Hartsfield-Jackson from assets/airport/airport.bin.gz (tools/airport.py): everything the airport area draws, in three meshes on
// camera layer 6, all in world metres under one root.
// - ground: the 50 m grid of the bake (makeTerrain, so the mesh is exactly the heightAt that feet and wheels read) and a flat ring of
//   far ground round it. Pavement is a mask painted once on a canvas (concrete red, asphalt green); runway paint is worked out in the
//   shader from the five runways (threshold bars, designators from a small glyph atlas, touchdown zone and aiming point, centre line,
//   edges, the displaced threshold of 27R with its arrows, stopway chevrons) and so are the lights at night (runway edge and centre
//   lines, green thresholds, blue taxiway and apron edges, touchdown zones, the approach lights with their flashers beyond the
//   thresholds, PAPIs that turn red and white with the eye's angle, the ramps' warm floodlight).
// - lines: yellow taxiway centre lines and hold-short bars, lane lines, the stands' lead-ins, stop bars and red nose boxes, the
//   service lanes, as thin ribbons a few centimetres over the ground.
// - signs: the faces of the holding and taxiway signs, their plain text from an atlas canvas (the panels are in the buildings).
// - buildings: every outline extruded (its kind picks the facade in the shader: glazing bands, curtain walls, open deck floors,
//   ribbed metal, the diagrid of the curb canopies' vaults), the hubs' clerestories, the tower, jet bridges, the MARTA viaduct and station front, the
//   SkyTrain guideway, the flying club hangar. No names or signs anywhere.
// - scenery.js: the woods and towns round the fence (a land canvas the ground shader reads), trees, the buildings outside as boxes,
//   the downtown skyline; three instanced meshes.
// The whole airport is one merged mesh per kind of surface, so the far picture is the near one: about 0.37 M triangles in 7 calls.
import * as THREE from 'three';
import { makeTerrain } from '../core/terrain.js';
import { CAR_TYPES, nearCar, pickCarType } from '../core/cars.js';
import { land as sceneryLand, build as buildScenery } from './scenery.js';

export const LAYER = 6, RECT = [-5000, 12950, -500, 17450];
const GLYPHS = '0123456789LR';
// facade colours by kind (tools/airport.py): plain, concourse, Concourse E, glass hall, hangar, deck, cargo, house, tower, canopy,
// club hangar, concrete, jet bridge, rail, road deck (asphalt on top), vehicle (keeps its colours), lamp (lit at night), the beacon, precast (the Domestic Terminal; its kind carries its height: 18 + h / 100), storage tank
const WALL = ['#BDB6A8', '#CFC8BC', '#D6D2C8', '#AEB4B8', '#C9CDD0', '#B8B2A6', '#C4C0B6', '#B9A48C', '#D9D6CF', '#EEEEE9', '#D8DADC', '#BDB7AC', '#CDD0D3', '#4A4744', '#BDB7AC', '#FFFFFF', '#FFE2B0', '#F4F4F0', '#D3CCBF', '#E6E4DC'];
// Parked cars, painted (a car park holds thousands: as meshes they would cost more triangles than the whole airport). carPaint: a
// body colour by a hash; lotCars: stalls of 2.7 x 5.4 m in pairs of rows along x with 7.2 m aisles, six in ten taken, seen from above.
const CARS_GLSL = (v3) => `
vec3 carPaint(float h) {
  h = fract(h * 7.31);
  return h < 0.24 ? ${v3('#E4E4E0')} : h < 0.44 ? ${v3('#A9ADB1')} : h < 0.6 ? ${v3('#202224')} : h < 0.74 ? ${v3('#5D6166')} : h < 0.84 ? ${v3('#2B3C5A')} : h < 0.92 ? ${v3('#8E2424')} : ${v3('#6A6E5A')};
}
vec3 lotCars(vec3 c, vec2 xz, vec2 fw) {
  float zz = mod(xz.y, 18.0), cx = fract(xz.x / 2.7), fx = fw.x / 2.7;
  float rowA = step(zz, 5.4), rowB = step(12.6, zz), st = rowA + rowB, u = rowA > 0.5 ? zz : 18.0 - zz;
  float h = hash2(vec2(floor(xz.x / 2.7), floor(xz.y / 9.0)));
  float body = step(h, 0.6) * st * bx(cx, 0.17, 0.83, fx) * bx(u, 0.5, 5.0, fw.y);
  float glass = bx(u, 1.5, 3.5, fw.y) * bx(cx, 0.25, 0.75, fx);
  c = mix(c, ${v3('#D8D8D0')}, 0.4 * st * (1.0 - smoothstep(0.0, 0.02 + fx, min(cx, 1.0 - cx))));
  return mix(c, mix(carPaint(h), ${v3('#22272C')}, glass), body);
}`;

export async function buildAirport(ctx, D, due, rest) {
  const { look } = ctx, v3 = (hex) => { const c = look.linV(hex); return `vec3(${c.x.toFixed(4)}, ${c.y.toFixed(4)}, ${c.z.toFixed(4)})`; };
  const G = D.ground, T = makeTerrain({ x0: G.x0, z0: G.z0, dx: G.dx, nx: G.nx, nz: G.nz }, Float32Array.from(G.h)), hAt = T.heightAt;
  const root = new THREE.Group(), textures = [], colliders = [], tris = {};
  root.name = 'airport';

  // ---------------------------------------------------------------- pavement mask (red concrete, green asphalt)
  const S = ctx.lean ? 1024 : 2048, W = RECT[2] - RECT[0], k = S / W;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  g.setTransform(k, 0, 0, k, -RECT[0] * k, -RECT[1] * k);
  g.lineCap = g.lineJoin = 'round';
  const line = (p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); };
  const ring = (r) => { line(r); g.closePath(); g.fill(); };
  const ASPH = '#00ff00', CONC = '#ff0000';
  g.fillStyle = CONC;
  for (const r of D.walks) ring(r);   // the curbs' walks and islands, under their roadways
  g.strokeStyle = g.fillStyle = ASPH;
  for (const [w, p] of D.roads) { g.lineWidth = w; line(p); g.stroke(); }
  g.fillStyle = '#00ffff';   // blue: a car park (its stalls and cars are painted in the shader)
  for (const r of D.lots) ring(r);
  g.fillStyle = ASPH;
  for (const [, w, p] of D.taxi) { g.lineWidth = w + 15; line(p); g.stroke(); }   // shoulders
  for (const r of D.runways) g.fillRect(r.s0, r.z - r.w / 2 - 7.5, r.s1 - r.s0, r.w + 15);
  if (due()) await rest();
  g.strokeStyle = g.fillStyle = CONC;
  for (const r of D.aprons) ring(r);
  for (const [, w, p] of D.taxi) { g.lineWidth = w; line(p); g.stroke(); }
  for (const r of D.runways) g.fillRect(r.s0, r.z - r.w / 2, r.s1 - r.s0, r.w);
  { const [x0, z0, x1, z1] = D.club.rect; g.fillRect(x0 - 8, z0 - 4, x1 - x0 + 16, z1 - z0 + 40); }   // the club's hangar and its apron
  g.fillRect(D.door[0] - 30, D.door[1] - 40, 31, 80);   // the plaza before the station door
  // Warm floodlight on the ramps, about 120 m round the concourses: blue up to 0.45 ('lighten' keeps a car park's 1 and leaves red
  // and green alone). Softened by drawing it at 70 m a pixel and scaling it up twice with smoothing, which every browser does
  // alike (Safari before 18 has no canvas filter).
  {
    const n = S / 32, fc = document.createElement('canvas'), f = fc.getContext('2d'), mc = document.createElement('canvas'), m = mc.getContext('2d');
    fc.width = fc.height = n; mc.width = mc.height = S / 8;
    f.fillStyle = '#000'; f.fillRect(0, 0, n, n);
    f.setTransform(n / W, 0, 0, n / W, -RECT[0] * n / W, -RECT[1] * n / W);
    f.lineJoin = 'round'; f.strokeStyle = f.fillStyle = 'rgb(0,0,115)'; f.lineWidth = 170;
    f.beginPath();
    for (const b of D.buildings) if (b.k === 1 || b.k === 2) { const r = b.r; f.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) f.lineTo(r[i], r[i + 1]); f.closePath(); }
    f.fill(); f.stroke();
    m.imageSmoothingQuality = g.imageSmoothingQuality = 'high';
    m.drawImage(fc, 0, 0, S / 8, S / 8);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighten';
    g.drawImage(mc, 0, 0, S, S);
    g.globalCompositeOperation = 'source-over'; g.setTransform(k, 0, 0, k, -RECT[0] * k, -RECT[1] * k);
  }
  const mask = new THREE.CanvasTexture(cv);
  mask.flipY = false; mask.anisotropy = Math.min(8, ctx.renderer.capabilities.getMaxAnisotropy());
  textures.push(mask);
  if (due()) await rest();

  // runway designators: 12 glyphs side by side, 1:3, white on black
  const gc = document.createElement('canvas'), GW = 48, GH = 144;
  gc.width = GW * 12; gc.height = GH;
  const gg = gc.getContext('2d');
  gg.fillStyle = '#000'; gg.fillRect(0, 0, gc.width, GH); gg.fillStyle = '#fff'; gg.textBaseline = 'alphabetic'; gg.textAlign = 'center';
  gg.font = 'bold 190px Arial, Helvetica, sans-serif';
  [...GLYPHS].forEach((ch, i) => { const w = gg.measureText(ch).width; gg.save(); gg.translate(GW * (i + 0.5), GH * 0.985); gg.scale((GW * 0.9) / w, 1); gg.fillText(ch, 0, 0); gg.restore(); });
  const glyph = new THREE.CanvasTexture(gc);
  textures.push(glyph);
  const LD = await sceneryLand(ctx, D.scenery, due, rest);   // woods, towns and main roads round the fence
  textures.push(LD.tex);

  // ---------------------------------------------------------------- ground
  const grid = T.gridGeometry(0, 0, G.nx - 1, G.nz - 1, 1);
  const bx0 = G.x0, bz0 = G.z0, bx1 = T.xMax, bz1 = T.zMax, cx = (bx0 + bx1) / 2, cz = (bz0 + bz1) / 2, R = 16000, fy = G.far - 0.05;
  const far = new THREE.BufferGeometry();
  far.setAttribute('position', new THREE.Float32BufferAttribute([bx0, fy, bz0, bx1, fy, bz0, bx1, fy, bz1, bx0, fy, bz1, cx - R, fy, cz - R, cx + R, fy, cz - R, cx + R, fy, cz + R, cx - R, fy, cz + R], 3));
  far.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(24).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  far.setIndex([4, 0, 5, 5, 0, 1, 5, 1, 6, 6, 1, 2, 6, 2, 7, 7, 2, 3, 7, 3, 4, 4, 3, 0]);
  const ground = new THREE.Mesh(ctx.utils.mergeGeometries([grid, far]), groundMaterial());
  ground.name = 'airport:ground'; ground.userData.late = true;
  grid.dispose(); far.dispose();
  root.add(ground);
  if (due()) await rest();

  function groundMaterial() {
    const rw = D.runways, V4 = (f) => rw.map(f), dg = (ref) => {   // designator: [tens, ones, letter] glyph numbers, -1 none
      const m = /^(\d+)([LR]?)$/.exec(ref), n = +m[1];
      return new THREE.Vector3(n >= 10 ? Math.floor(n / 10) : -1, n % 10, m[2] ? GLYPHS.indexOf(m[2]) : -1);
    };
    return look.litMaterial({
      uniforms: {
        uMask: { value: mask }, uGlyph: { value: glyph }, uLand: { value: LD.tex }, uLB: { value: LD.box }, uMR: { value: new THREE.Vector4(RECT[0], RECT[1], 1 / W, 1 / (RECT[3] - RECT[1])) },
        uRa: { value: V4((r) => new THREE.Vector4(r.x0, r.x1, r.z, r.w / 2)) }, uRb: { value: V4((r) => new THREE.Vector4(r.t0, r.t1, r.s0, r.s1)) },
        uDw: { value: rw.map((r) => dg(r.ref.split('/')[0])) }, uDe: { value: rw.map((r) => dg(r.ref.split('/')[1])) }, uTd: { value: rw.map((r) => r.tdz || 0) },
        uAl: { value: D.als.map(([x, z, o, t]) => new THREE.Vector4(x, z, o, t)) }, uPp: { value: D.papi.map(([x, z, s, y]) => new THREE.Vector4(x, z, s, y)) },
      },
      fragmentPars: `uniform sampler2D uMask; uniform sampler2D uGlyph; uniform sampler2D uLand; uniform vec4 uLB; uniform vec4 uMR; uniform vec4 uRa[${rw.length}]; uniform vec4 uRb[${rw.length}]; uniform vec3 uDw[${rw.length}]; uniform vec3 uDe[${rw.length}]; uniform float uTd[${rw.length}]; uniform vec4 uAl[${D.als.length}]; uniform vec4 uPp[${D.papi.length}];
float bx(float x, float a, float b, float w) { return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }
float gly(float i, vec2 p) { return i < 0.0 || p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 ? 0.0 : texture(uGlyph, vec2((i + p.x) / 12.0, p.y)).r; }
float lampAt(vec2 d, vec2 r) { return 1.0 - smoothstep(0.4, 1.0, length(d / r)); }   // a light d metres off (x, z), r its size each way
float bars(float a, float n, float fs) { float k = (a - 11.0) / 3.35; return step(0.0, k) * step(k, n - 0.45) * bx(fract(k), 0.0, 0.546, fs / 3.35); }
${CARS_GLSL(v3)}
// one runway end: u metres from its landing threshold along the landing, s metres to the pilot's right, hw half width, d designator
float endPaint(float u, float s, float hw, vec3 d, float fu, float fs) {
  float a = abs(s), q = (hw - 3.25) / 15.0, kb = (a - 1.75) / q;
  float p = bx(u, 6.1, 51.8, fu) * step(0.0, kb) * step(kb, 15.0) * bx(fract(kb * 0.5), 0.0, 0.5, fs * 0.5 / q);   // threshold bars, 8 a side
  float un = d.z >= 0.0 ? 88.4 : 64.0;
  float t = gly(d.z, vec2((s + 3.05) / 6.1, (u - 64.0) / 18.3));
  t = max(t, d.x >= 0.0 ? max(gly(d.x, vec2((s + 6.7) / 6.1, (u - un) / 18.3)), gly(d.y, vec2((s - 0.6) / 6.1, (u - un) / 18.3))) : gly(d.y, vec2((s + 3.05) / 6.1, (u - un) / 18.3)));
  p = max(p, smoothstep(0.35, 0.65, t));
  p = max(p, bx(u, 152.4, 175.3, fu) * bars(a, 3.0, fs) + (bx(u, 457.2, 480.1, fu) + bx(u, 609.6, 632.5, fu)) * bars(a, 2.0, fs)
    + (bx(u, 762.0, 784.9, fu) + bx(u, 914.4, 937.3, fu)) * bars(a, 1.0, fs));   // touchdown zone
  p = max(p, bx(u, 310.9, 356.6, fu) * bx(a, 11.0, 20.1, fs));   // aiming point
  return p;
}`,
      fragmentMain: `{   // (a block: its names stay out of the template's)
  vec3 mb = texture(uMask, (vWorld.xz - uMR.xy) * uMR.zw).rgb;
  vec2 m = mb.rg;
  vec2 rmax = uMR.xy + 1.0 / uMR.zw;
  float out_ = max(max(uMR.x - vWorld.x, vWorld.x - rmax.x), max(uMR.y - vWorld.z, vWorld.z - rmax.y));
  m *= 1.0 - step(0.0, out_);
  float conc = smoothstep(0.3, 0.7, m.r), asph = smoothstep(0.3, 0.7, m.g) * (1.0 - conc);
  vec2 xz = vWorld.xz;
  float f = fbm3(xz * 0.013), f2 = vnoise(xz * 0.21);
  vec3 col = mix(${v3('#5E7438')}, ${v3('#83904F')}, f) * (0.9 + 0.2 * f2);
  // past the fence: woods and towns from the land canvas (scenery.js), the main roads, and beyond its edge an even far-off olive
  vec2 luv = (xz - uLB.xy) * uLB.zw;
  float outL = max(max(-luv.x, luv.x - 1.0) / uLB.z, max(-luv.y, luv.y - 1.0) / uLB.w);
  vec3 ld = texture(uLand, clamp(luv, 0.0, 1.0)).rgb * (1.0 - step(0.0, outL));
  float blk = hash2(floor(xz / 45.0));
  col = mix(col, mix(${v3('#8C8A7E')}, ${v3('#6E6A62')}, blk) * (0.9 + 0.2 * f2), ld.g * (0.45 + 0.25 * blk));
  col = mix(col, mix(${v3('#2F4526')}, ${v3('#4A6439')}, f) * (0.85 + 0.3 * f2), ld.r);
  col = mix(col, ${v3('#58595B')}, ld.b);
  col = mix(col, ${v3('#43483A')}, smoothstep(0.0, 1500.0, outL));
  vec3 asphalt = ${v3('#3C3E40')} * (0.9 + 0.2 * f);
  vec2 slab = floor(xz / 7.6), sf = abs(fract(xz / 7.6) - 0.5), fw = fwidth(xz) / 7.6;
  float joint = max(1.0 - smoothstep(0.0, 0.012 + fw.x, 0.5 - sf.x), 1.0 - smoothstep(0.0, 0.012 + fw.y, 0.5 - sf.y));
  vec3 concrete = ${v3('#B3AFA5')} * (0.93 + 0.1 * hash2(slab) + 0.05 * f) * (1.0 - 0.14 * joint);
  col = mix(col, asphalt, asph);
  col = mix(col, concrete, conc);
  // runway paint
  float white = 0.0, yellow = 0.0, fu = max(fwidth(xz.x), 0.02) * 0.7, fs = max(fwidth(xz.y), 0.02) * 0.7;
  vec3 lamp = vec3(0.0);   // the airfield's lights at night (emissive: past the fog)
  vec2 lr = max(vec2(0.35), 2.2 * vec2(fu, fs));   // (a light stays about three pixels wide far off)
  float nearRw = 0.0;
  for (int i = 0; i < ${rw.length}; i++) {
    vec4 a = uRa[i], b = uRb[i];
    float v = xz.y - a.z, hw = a.w;
    if (abs(v) > hw + 3.0 || xz.x < b.z - 1.0 || xz.x > b.w + 1.0) continue;
    float x = xz.x, av = abs(v);
    nearRw = 1.0;
    if (x < a.x || x > a.y) {   // a stopway: yellow chevrons pointing at the runway
      float dd = x < a.x ? a.x - x : x - a.y;
      yellow = max(yellow, bx(fract((dd - av) / 30.5), 0.0, 0.03, (fu + fs) / 30.5) * step(av, hw - 0.5));
      continue;
    }
    float uw = x - b.x, ue = b.y - x;
    // The lights as seen from the eye's side (they shine one way each): rem is the runway left ahead of somebody there.
    // Edge lights every 61 m, yellow over the last 600 m; centre-line lights every 15 m, red over the last 300 m and red and white
    // over the 600 m before; the thresholds green from outside, red from the runway.
    bool west = uCamPos.x < x;
    float rem = west ? a.y - x : x - a.x, ci = floor((x - a.x) / 15.2 + 0.5), red = rem < 305.0 ? 1.0 : rem < 914.0 ? mod(ci, 2.0) : 0.0;
    float le = lampAt(vec2((fract((x - a.x) / 61.0 + 0.5) - 0.5) * 61.0, av - hw - 0.6), lr), lc = lampAt(vec2(x - a.x - ci * 15.2, v), lr);
    float lt = step(av, hw) * lampAt(vec2(min(abs(uw - 0.5), abs(ue - 0.5)), (fract(v / 3.0 + 0.5) - 0.5) * 3.0), lr);
    float go = (abs(uw - 0.5) < abs(ue - 0.5)) == west ? 1.0 : 0.0;
    lamp += mix(${v3('#FFF1D6')}, ${v3('#FFC43A')}, step(rem, 610.0)) * le + mix(${v3('#FFF1D6')}, ${v3('#FF2A1A')}, red) * lc + mix(${v3('#FF2A1A')}, ${v3('#3DFF6E')}, go) * lt;
    if (uTd[i] > 0.5) {   // touchdown-zone lights: rows of three either side, every 100 ft over the first 3,000 ft, toward the landing
      float u = west ? uw : ue, kz = floor(u / 30.5 + 0.5);
      lamp += ${v3('#FFF6E8')} * step(0.5, kz) * step(kz, 30.0) * step(4.8, av) * step(av, 9.2) * lampAt(vec2(u - kz * 30.5, (fract((av - 5.5) / 1.5 + 0.5) - 0.5) * 1.5), lr);
    }
    float p = endPaint(uw, v, hw, uDw[i], fu, fs);
    p = max(p, endPaint(ue, -v, hw, uDe[i], fu, fs));
    p = max(p, bx(av, hw - 1.2, hw - 0.3, fs));   // edges
    p = max(p, bx(av, -1.0, 0.45, fs) * bx(fract(uw / 61.0), 0.0, 0.6, fu / 61.0) * step(112.0, uw) * step(112.0, ue));   // centre line
    // a displaced threshold: the bar, a row of arrowheads before it, and arrows on the centre line before those, all pointing at it
    float dd = -min(ue, uw), ah = fract((dd - 22.0) / 36.6) * 36.6, ac = (fract(v / 9.0 + 0.5) - 0.5) * 9.0;
    p = max(p, (bx(ue, -3.0, 0.0, fu) + bx(uw, -3.0, 0.0, fu)) * step(av, hw - 0.3));
    p = max(p, step(0.0, dd) * bx(dd, 4.5, 12.0, fu) * step(av, hw - 3.0) * (1.0 - smoothstep(-fs, fs, abs(ac) - (dd - 4.5) * 0.3)));
    p = max(p, step(22.0, dd) * (bx(ah, 0.0, 7.5, fu) * (1.0 - smoothstep(-fs, fs, av - ah * 0.3)) + bx(ah, 7.5, 24.0, fu) * bx(av, -1.0, 0.45, fs)));
    white = max(white, p);
  }
  // Beyond the thresholds, the approach lights (AirNav): white barrettes of five on the centre line, a crossbar at 1,000 ft (and
  // at 500 ft on ALSF-2), red side barrettes over ALSF-2's inner 900 ft, and flashers running toward the runway twice a second
  // (ALSF-2 from 1,000 ft out; MALSR's RAIL from 1,600 ft).
  for (int i = 0; i < ${D.als.length}; i++) {
    vec4 al = uAl[i];
    float d = (xz.x - al.x) * al.z, s = xz.y - al.y, as_ = abs(s), len = al.w < 1.5 ? 426.7 : 731.5;
    if (d < 10.0 || d > len + 20.0 || as_ > 25.0) continue;
    bool full = al.w > 2.5;
    float sp = full ? 30.5 : 61.0, ks = floor(d / sp + 0.5), dd = d - ks * sp, at = ks * sp;
    float on = step(0.5, ks) * step(at, (full ? 731.5 : 426.7) + 1.0);
    float l = on * step(as_, 2.2) * lampAt(vec2(dd, (fract(s / 1.05 + 0.5) - 0.5) * 1.05), lr);
    float cb = abs(at - 305.0) < 1.0 ? step(3.5, as_) * step(as_, 15.5) : full && abs(at - 152.5) < 1.0 ? step(3.5, as_) * step(as_, 9.5) : 0.0;
    l += on * cb * lampAt(vec2(dd, (fract(s / 1.5 + 0.5) - 0.5) * 1.5), lr);
    float rs = full ? on * step(at, 275.0) * step(4.8, as_) * step(as_, 9.2) * lampAt(vec2(dd, (fract((as_ - 5.5) / 1.5 + 0.5) - 0.5) * 1.5), lr) : 0.0;
    float fl = 0.0;
    if ((full && d > 290.0) || (!full && al.w > 1.5 && d > 470.0)) {
      float kf = floor(d / sp + 0.5), idx = (len - kf * sp) / (sp * (full ? 15.0 : 5.0));
      fl = (1.0 - smoothstep(0.0, 0.07, abs(fract(uTime * 2.0) - idx))) * step(kf * sp, len + 1.0) * lampAt(vec2(d - kf * sp, s), lr * 1.8);
    }
    lamp += ${v3('#FFF1D6')} * l + ${v3('#FF2A1A')} * rs + vec3(2.2, 2.3, 2.6) * fl;
  }
  // PAPI: four boxes in a row off the runway's edge; each shows white above its angle and red below (3.5, 3.17, 2.83 and 2.5 deg
  // from the runway out), so a 3 deg path shows two of each. Lit by day too.
  vec3 papi = vec3(0.0);
  for (int i = 0; i < ${D.papi.length}; i++) {
    vec4 pp = uPp[i];
    vec2 o = xz - pp.xy;
    float a = o.y * pp.z;
    if (abs(o.x) > 5.0 || a < -5.0 || a > 33.0) continue;
    float j = clamp(floor(a / 9.0 + 0.5), 0.0, 3.0);
    vec2 bp = pp.xy + vec2(0.0, pp.z * 9.0 * j);
    float ang = degrees(atan(uCamPos.y - pp.w - 1.0, length(uCamPos.xz - bp)));
    papi += mix(${v3('#FF2A1A')}, ${v3('#FFF6E8')}, step(3.5 - j / 3.0, ang)) * lampAt(xz - bp, lr * 1.5);
  }
  col = mix(col, lotCars(col, xz, vec2(fu, fs) / 0.7), smoothstep(0.75, 0.95, mb.b) * asph);   // car parks
  col = mix(col, ${v3('#EDEDE6')}, white * conc);
  col = mix(col, ${v3('#E2B33A')}, yellow * conc);
  albedo = col;
  // blue edge lights round the taxiways and aprons: where the concrete's edge crosses a 30 m grid, off the runways
  vec2 gq = abs(fract(xz / 30.0 + 0.5) - 0.5) * 30.0;
  lamp += ${v3('#3D63FF')} * smoothstep(0.2, 0.45, m.r) * (1.0 - smoothstep(0.55, 0.8, m.r)) * (1.0 - nearRw) * (1.0 - smoothstep(0.4, 1.0, min(gq.x / lr.x, gq.y / lr.y)));
  float flood = smoothstep(0.05, 0.4, mb.b) * (1.0 - smoothstep(0.7, 0.9, mb.b)) * max(conc, asph);   // the ramps' floodlight
  emissive = lamp * 1.6 * uNight + papi * 1.6 * max(uNight, 0.7) + albedo * ${v3('#FFC98A')} * flood * 0.6 * uNight;
  }`,
    });
  }

  // ---------------------------------------------------------------- lines (taxiway centre lines, hold-short bars, lane lines)
  {
    const P = [], C = [], F = [], yel = look.linV('#E9B528'), wht = look.linV('#E8E8E2');
    let col = yel, onDeck = 0;
    // a ribbon from a to b, hw half wide, 6 cm over the ground (or over the deck at ya, yb)
    const quad = (ax, az, bx, bz, hw, ya = hAt(ax, az), yb = hAt(bx, bz)) => {
      const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = (-dz / l) * hw, nz = (dx / l) * hw;
      ya += 0.06; yb += 0.06;
      P.push(ax - nx, ya, az - nz, bx + nx, yb, bz + nz, bx - nx, yb, bz - nz, ax - nx, ya, az - nz, ax + nx, ya, az + nz, bx + nx, yb, bz + nz);
      for (let i = 0; i < 6; i++) { C.push(col.x, col.y, col.z); F.push(onDeck); }
    };
    const strip = (p, hw) => {
      for (let i = 0; i + 3 < p.length; i += 2) {
        const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 10));
        for (let j = 0; j < n; j++) quad(ax + (dx * j) / n, az + (dz * j) / n, ax + (dx * (j + 1)) / n, az + (dz * (j + 1)) / n, hw);
      }
    };
    for (const [, , p] of D.taxi) strip(p, 0.23);
    for (const [x, z, a] of D.holds) {   // two solid bars on the taxiway side, two dashed toward the runway
      const ux = Math.cos(a), uz = Math.sin(a), rz = D.runways.reduce((b, r) => (Math.abs(r.z - z) < Math.abs(b - z) ? r.z : b), 1e9);
      const toward = Math.sign(uz * (rz - z)) || 1, px = -uz, pz = ux;
      [-1.05, -0.35, 0.35, 1.05].forEach((o, i) => {
        const ox = x + ux * o * toward, oz = z + uz * o * toward, dashed = i >= 2;
        for (let s = -11.5; s < 11.5; s += dashed ? 1.83 : 23) {
          const e = Math.min(11.5, s + (dashed ? 0.92 : 23));
          quad(ox + px * s, oz + pz * s, ox + px * e, oz + pz * e, 0.15);
        }
      });
    }
    // ramp paint (the bake): each stand's yellow lead-in, a white stop bar per class, the red box round the nose; the concourses'
    // white service lanes
    const red = look.linV('#C8322A');
    for (const [c, hw, p] of D.paint) { col = c === 0 ? yel : c === 1 ? wht : red; strip(p, hw); }
    col = yel;
    // Lane lines, white: on the roads inside the fence with two lanes or more (solid edges, dashed 3 m in 12 between the lanes) and on
    // every deck (solid edges, and a dashed middle on one 8 m or wider). Pieces of at most 20 m, so they follow the ground.
    col = wht;
    const lanes = (p, w, n, ys) => {
      const offs = [[w / 2 - 0.6, 0], [0.6 - w / 2, 0]];
      for (let k = 1; k < n; k++) offs.push([-w / 2 + 0.6 + ((w - 1.2) * k) / n, 1]);
      for (let i = 0; i + 3 < p.length; i += 2) {
        const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, l = Math.hypot(dx, dz);
        if (l < 0.5) continue;
        const nx = -dz / l, nz = dx / l, ya = ys?.[i / 2], yb = ys?.[i / 2 + 1];
        for (const [o, dash] of offs) {
          const step = dash ? 12 : l / Math.ceil(l / 20);
          for (let s = 0; s < l - 0.01; s += step) {
            const e = Math.min(l, s + (dash ? 3 : step)), y0 = ys ? ya + ((yb - ya) * s) / l : undefined, y1 = ys ? ya + ((yb - ya) * e) / l : undefined;
            quad(ax + (dx * s) / l + nx * o, az + (dz * s) / l + nz * o, ax + (dx * e) / l + nx * o, az + (dz * e) / l + nz * o, 0.08, y0, y1);
          }
        }
      }
    };
    const inR = (p) => { for (let i = 0; i < p.length; i += 2) if (p[i] > RECT[0] && p[i] < RECT[2] && p[i + 1] > RECT[1] && p[i + 1] < RECT[3]) return true; return false; };
    for (const [w, p, n] of D.roads) if (n >= 2 && inR(p)) lanes(p, w, n);
    onDeck = 1;
    for (const [w, , p] of D.decks) {
      const xz = [], ys = [];
      for (let i = 0; i < p.length; i += 3) { xz.push(p[i], p[i + 1]); ys.push(p[i + 2]); }
      lanes(xz, w, w >= 8 ? 2 : 1, ys);
    }
    onDeck = 0;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    geo.setAttribute('aF', new THREE.Float32BufferAttribute(F, 1));
    // Far off a line would only flicker: it fades into what it lies on (the pavement mask; a deck is asphalt).
    const lines = new THREE.Mesh(geo, look.litMaterial({
      vertexColors: true, polygonOffset: [-2, -6],
      uniforms: { uMask: { value: mask }, uMR: { value: new THREE.Vector4(RECT[0], RECT[1], 1 / W, 1 / (RECT[3] - RECT[1])) } },
      vertexPars: 'attribute float aF; varying float vF;', vertexMain: 'vF = aF;',
      fragmentPars: 'uniform sampler2D uMask; uniform vec4 uMR; varying float vF;',
      fragmentMain: `{
  float conc = smoothstep(0.3, 0.7, texture(uMask, (vWorld.xz - uMR.xy) * uMR.zw).r) * (1.0 - vF);
  albedo = mix(vColor, mix(${v3('#3C3E40')}, ${v3('#B3AFA5')}, conc), smoothstep(250.0, 900.0, distance(vWorld, uCamPos)));
  }`,
    }));
    lines.name = 'airport:lines';
    root.add(lines);
  }
  if (due()) await rest();

  // ---------------------------------------------------------------- signs: a panel on two legs (in the buildings), its two faces
  // here with their text from an atlas: runway holding signs white on red, taxiway location signs yellow on black, lit at night
  {
    const texts = [...new Set(D.signs.map((s) => s[3] + s[4]))], CW = 256, CH = 64, cols = 4, rows = Math.ceil(texts.length / cols);
    const sc = document.createElement('canvas');
    sc.width = CW * cols; sc.height = CH * Math.max(1, rows);
    const sg = sc.getContext('2d');
    sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.font = 'bold 46px Arial, Helvetica, sans-serif';
    texts.forEach((t, i) => {
      const x = (i % cols) * CW, y = Math.floor(i / cols) * CH, hold = t[0] === '0', s = t.slice(1);
      sg.fillStyle = hold ? '#B0201A' : '#141414'; sg.fillRect(x, y, CW, CH);
      if (!hold) { const tw = Math.min(CW - 60, sg.measureText(s).width + 22); sg.strokeStyle = '#F2C230'; sg.lineWidth = 4; sg.strokeRect(x + (CW - tw) / 2, y + 6, tw, CH - 12); }
      sg.fillStyle = hold ? '#FFFFFF' : '#F2C230';
      sg.fillText(s, x + CW / 2, y + CH / 2 + 2, CW - 70);
    });
    const tex = new THREE.CanvasTexture(sc);
    tex.anisotropy = 4;
    textures.push(tex);
    const SP = [], SU = [];
    for (const [x, z, yaw, kind, text] of D.signs) {
      const i = texts.indexOf(kind + text), u0 = (i % cols) / cols, v0 = Math.floor(i / cols) / rows, du = 1 / cols, dv = 1 / rows;
      const w = 1.0 + 0.55 * text.length, fx = Math.sin(yaw), fz = -Math.cos(yaw), ax = -fz, az = fx, y0 = hAt(x, z) + 0.5, y1 = y0 + 1.0;
      for (const side of [1, -1]) {   // front (facing yaw), and the back with the same text
        const ox = x + fx * 0.16 * side, oz = z + fz * 0.16 * side, sx = ax * side * w / 2, sz = az * side * w / 2;
        // seen from the front, left to right is -a to +a (a: the face's right turned)
        const L = [ox + sx, oz + sz], R = [ox - sx, oz - sz];
        SP.push(L[0], y0, L[1], R[0], y0, R[1], R[0], y1, R[1], L[0], y0, L[1], R[0], y1, R[1], L[0], y1, L[1]);
        const hc = Math.min(0.38, w / 8), ua = u0 + du * (0.5 - hc), ub = u0 + du * (0.5 + hc), vt = 1 - v0, vb = 1 - v0 - dv;
        SU.push(ua, vb, ub, vb, ub, vt, ua, vb, ub, vt, ua, vt);
      }
    }
    const sgeo = new THREE.BufferGeometry();
    sgeo.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3));
    sgeo.setAttribute('aUv', new THREE.Float32BufferAttribute(SU, 2));
    sgeo.computeVertexNormals();
    const signs = new THREE.Mesh(sgeo, look.litMaterial({
      uniforms: { uSign: { value: tex } },
      vertexPars: 'attribute vec2 aUv; varying vec2 vSu;', vertexMain: 'vSu = aUv;',
      fragmentPars: 'uniform sampler2D uSign; varying vec2 vSu;',
      fragmentMain: 'albedo = texture(uSign, vSu).rgb; emissive = albedo * 0.9 * uNight;',
    }));
    signs.name = 'airport:signs';
    root.add(signs);
  }
  if (due()) await rest();

  // ---------------------------------------------------------------- buildings and structures
  const P = [], N = [], C = [], B = [], lin = WALL.map((h) => look.linV(h));
  const beacon = new THREE.Vector3();
  const tri = (ax, ay, az, bx, by, bz, cx2, cy, cz2, kind, col, base) => {
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx2 - ax, vy = cy - ay, vz = cz2 - az;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    P.push(ax, ay, az, bx, by, bz, cx2, cy, cz2);
    for (let i = 0; i < 3; i++) { N.push(nx, ny, nz); C.push(col.x, col.y, col.z); B.push(kind, base); }
  };
  // a vertical quad from (a) to (b) between y0 and y1, facing to the right of a -> b seen from above (outward on a positive ring)
  const wall = (ax, az, bx, bz, ya0, ya1, yb0, yb1, kind, col, base) => {
    tri(ax, ya0, az, bx, yb1, bz, bx, yb0, bz, kind, col, base);
    tri(ax, ya0, az, ax, ya1, az, bx, yb1, bz, kind, col, base);
  };
  const flat = (r, y, up, kind, col, base) => {   // a ring's polygon at y, facing up or down
    const pts = []; for (let i = 0; i < r.length; i += 2) pts.push(new THREE.Vector2(r[i], r[i + 1]));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts, [])) {
      const A = pts[a], Bp = pts[b], Cp = pts[c], ny = (Bp.y - A.y) * (Cp.x - A.x) - (Bp.x - A.x) * (Cp.y - A.y);
      const [p, q] = (ny > 0) === up ? [Bp, Cp] : [Cp, Bp];
      tri(A.x, y, A.y, p.x, y, p.y, q.x, y, q.y, kind, col, base);
    }
  };
  const prism = (r, y0, y1, kind, col, base = y0, under = false) => {
    const n = r.length / 2;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; wall(r[2 * i], r[2 * i + 1], r[2 * j], r[2 * j + 1], y0, y1, y0, y1, kind, col, base); }
    flat(r, y1, true, kind, col, base);
    if (under) flat(r, y0, false, kind, col, base);
  };
  // a beam along a -> b (heights ya, yb at its top), w wide, d deep, closed at both ends
  const beam = (ax, ay, az, bx, by, bz, w, d, kind, col, base = -1e4) => {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, px = (dz / l) * w / 2, pz = (-dx / l) * w / 2;
    const r = [ax + px, az + pz, bx + px, bz + pz, bx - px, bz - pz, ax - px, az - pz];   // a, b on the right, then back on the left
    const ys = [ay, by, by, ay];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; wall(r[2 * i], r[2 * i + 1], r[2 * j], r[2 * j + 1], ys[i] - d, ys[i], ys[j] - d, ys[j], kind, col, base); }
    tri(r[0], ys[0], r[1], r[6], ys[3], r[7], r[2], ys[1], r[3], kind, col, base); tri(r[2], ys[1], r[3], r[6], ys[3], r[7], r[4], ys[2], r[5], kind, col, base);
    tri(r[0], ys[0] - d, r[1], r[2], ys[1] - d, r[3], r[6], ys[3] - d, r[7], kind, col, base); tri(r[2], ys[1] - d, r[3], r[4], ys[2] - d, r[5], r[6], ys[3] - d, r[7], kind, col, base);
  };
  const post = (x, z, y0, y1, w, kind, col) => beam(x - w / 2, y1, z, x + w / 2, y1, z, w, y1 - y0, kind, col, y0);
  const cyl = (x, z, y0, y1, r0, r1, n, kind, col, base = y0) => {
    const g2 = new THREE.CylinderGeometry(r1, r0, y1 - y0, n, 1, false).toNonIndexed(), p = g2.attributes.position.array, q = g2.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) { P.push(p[i] + x, p[i + 1] + (y0 + y1) / 2, p[i + 2] + z); N.push(q[i], q[i + 1], q[i + 2]); C.push(col.x, col.y, col.z); B.push(kind, base); }
    g2.dispose();
  };
  // a quad A B C D ([x, y, z] corners in order) turned to face o
  const face = (A, Bq, Cq, Dq, o, kind, col, base) => {
    const u = [Bq[0] - A[0], Bq[1] - A[1], Bq[2] - A[2]], v = [Cq[0] - A[0], Cq[1] - A[1], Cq[2] - A[2]];
    if ((u[1] * v[2] - u[2] * v[1]) * o[0] + (u[2] * v[0] - u[0] * v[2]) * o[1] + (u[0] * v[1] - u[1] * v[0]) * o[2] < 0) [Bq, Dq] = [Dq, Bq];
    tri(...A, ...Bq, ...Cq, kind, col, base); tri(...A, ...Cq, ...Dq, kind, col, base);
  };
  // a 0.5 m shell over a four-cornered ring, arched across its short way from y0 at the eaves to y1 at the crown, in 12 facets
  const vault = (r, y0, y1, col, kind = 9) => {
    const o = Math.hypot(r[2] - r[0], r[3] - r[1]) < Math.hypot(r[4] - r[2], r[5] - r[3]) ? 0 : 2, c = [0, 1, 2, 3].map((i) => [r[(o + 2 * i) % 8], r[(o + 2 * i + 1) % 8]]);
    const pt = (t, u, dy) => { const w = [(1 - t) * (1 - u), t * (1 - u), t * u, (1 - t) * u]; let x = 0, z = 0; w.forEach((k, i) => { x += k * c[i][0]; z += k * c[i][1]; }); return [x, y0 + (y1 - y0) * Math.sin(Math.PI * t) + dy, z]; };
    const al = [c[3][0] - c[0][0], 0, c[3][1] - c[0][1]], ac = [c[1][0] - c[0][0], 0, c[1][1] - c[0][1]], neg = (a) => a.map((x) => -x);
    for (let i = 0; i < 12; i++) {
      const t0 = i / 12, t1 = (i + 1) / 12;
      face(pt(t0, 0, 0), pt(t1, 0, 0), pt(t1, 1, 0), pt(t0, 1, 0), [0, 1, 0], kind, col, y0);
      face(pt(t0, 0, -0.5), pt(t1, 0, -0.5), pt(t1, 1, -0.5), pt(t0, 1, -0.5), [0, -1, 0], kind, col, y0);
      face(pt(t0, 0, -0.5), pt(t1, 0, -0.5), pt(t1, 0, 0), pt(t0, 0, 0), neg(al), kind, col, y0);   // the arched ends
      face(pt(t0, 1, -0.5), pt(t1, 1, -0.5), pt(t1, 1, 0), pt(t0, 1, 0), al, kind, col, y0);
    }
    for (const t of [0, 1]) face(pt(t, 0, -0.5), pt(t, 1, -0.5), pt(t, 1, 0), pt(t, 0, 0), t ? ac : neg(ac), kind, col, y0);   // the eaves
  };
  const signed = (r) => { let a = 0; for (let i = 0, n = r.length / 2; i < n; i++) { const j = (i + 1) % n; a += r[2 * i] * r[2 * j + 1] - r[2 * j] * r[2 * i + 1]; } return a / 2; };

  D.buildings.forEach((b, i) => {
    const r = b.r, kind = b.k, base = Math.round(i * 2654435761 % 1000) / 1000, col = lin[kind].clone().multiplyScalar(kind === 7 || kind === 0 || kind === 6 ? 0.88 + 0.2 * base : 1);
    if (kind === 8) {   // the tower: round shaft, the glazed cab, its roof and mast
      let x = 0, z = 0; for (let j = 0; j < r.length; j += 2) { x += r[j]; z += r[j + 1]; } x /= r.length / 2; z /= r.length / 2;
      const top = b.y1, y0 = b.y0;
      cyl(x, z, y0, top - 16, 6.75, 6.2, 20, 8, col, y0);
      cyl(x, z, top - 16, top - 13, 6.2, 10.5, 20, 8, col, y0);
      cyl(x, z, top - 13, top - 6.5, 10.5, 11.2, 20, 3, lin[3], top - 16);
      cyl(x, z, top - 6.5, top - 4.5, 12.2, 12.2, 20, 8, col, y0);
      cyl(x, z, top - 4.5, top, 0.25, 0.15, 6, 13, lin[13], y0);
      cyl(x, z, top, top + 1.4, 0.55, 0.55, 8, 17, lin[17], top);   // the beacon: white and green, turning (uBeacon)
      beacon.set(x, top + 0.7, z);
      const bq = [x - 21, z - 13, x + 21, z - 13, x + 21, z + 13, x - 21, z + 13];   // the base building, three storeys
      prism(bq, y0, y0 + 11.5, 1, lin[1], y0 - 4.5);
      colliders.push(['poly', bq, { top: y0 + 11.5, bottom: y0 }]);
      colliders.push(['circle', x, z, 6.9, { top: top - 4.5, bottom: y0 }]);
      return;
    }
    if (kind === 9) {   // a canopy on posts along its long sides; the two curb canopies a light vault across their width, crown at y1
      const curb = r.length === 8 && b.y1 - b.y0 > 2;
      if (curb) vault(r, b.y0, b.y1, col); else prism(r, b.y0, b.y1 - 0.4, 9, col, b.y0, true);
      const n = r.length / 2;
      // A curb canopy stands on one row of piers 14 m apart on its outer edge, the one away from the terminal (AISC), and is
      // cantilevered over the lanes; the small roofs keep posts along both long sides.
      let outer = -1;
      if (curb) for (let j = 0, far = -1; j < n; j++) { const d = Math.abs((r[2 * j + 1] + r[2 * ((j + 1) % n) + 1]) / 2 - D.door[1]); if (d > far) { far = d; outer = j; } }
      for (let j = 0; j < n; j++) {
        const k2 = (j + 1) % n, ax = r[2 * j], az = r[2 * j + 1], ex = r[2 * k2] - ax, ez = r[2 * k2 + 1] - az, l = Math.hypot(ex, ez);
        if (l < 60 || (curb && j !== outer)) continue;
        const gap = curb ? 14 : 26;
        for (let s = curb ? 7 : 12; s < l - 6; s += gap) { const x = ax + (ex * s) / l, z = az + (ez * s) / l; post(x, z, hAt(x, z) - 0.3, b.y0, curb ? 1.4 : 0.9, 11, lin[11]); }
      }
      return;
    }
    if (kind === 19) {   // a storage tank: on a grassed berm, a cone cap
      const [x, z, rr] = b.tank, yb = b.y1 - 13;
      cyl(x, z, b.y0, yb, rr + 7, rr + 5, 24, 15, look.linV('#6F7F48'), b.y0);
      cyl(x, z, yb - 0.2, b.y1, rr, rr, 24, 19, col, yb);
      cyl(x, z, b.y1, b.y1 + rr * 0.12, rr, 0.5, 24, 19, col, yb);
      colliders.push(['circle', x, z, rr + 5, { top: yb, bottom: b.y0 }], ['circle', x, z, rr, { top: b.y1 + rr * 0.12, bottom: b.y0 }]);
      return;
    }
    if (kind === 10) {   // the flying club hangar: steel box, a low gable along x, the sliding doors and a door at the club's door
      prism(r, b.y0, b.y1, 10, col, b.y0 + 0.4);
      const [x0, z0, x1, z1] = D.club.rect, zm = (z0 + z1) / 2, ridge = b.y1 + 3;
      tri(x0, b.y1, z0, x1, ridge, zm, x1, b.y1, z0, 10, lin[4], b.y1); tri(x0, b.y1, z0, x0, ridge, zm, x1, ridge, zm, 10, lin[4], b.y1);
      tri(x0, b.y1, z1, x1, b.y1, z1, x1, ridge, zm, 10, lin[4], b.y1); tri(x0, b.y1, z1, x1, ridge, zm, x0, ridge, zm, 10, lin[4], b.y1);
      tri(x0, b.y1, z0, x0, b.y1, z1, x0, ridge, zm, 10, col, b.y0 + 0.4); tri(x1, b.y1, z0, x1, ridge, zm, x1, b.y1, z1, 10, col, b.y0 + 0.4);
      const [dx, dz, dy] = D.club.door;
      beam(dx - 0.7, dy + 2.3, z1 + 0.06, dx + 0.7, dy + 2.3, z1 + 0.06, 0.12, 2.3, 13, lin[13]);   // the person door, dark
      colliders.push(['poly', r, { top: ridge, bottom: b.y0 }]);
      return;
    }
    if (signed(r) <= 0) return;
    if (kind === 18) {   // precast: the shader needs the height for the clerestory under the roof line
      prism(r, b.y0, b.y1, 18 + (b.y1 - b.y0) / 100, col, b.y0);
      colliders.push(['poly', r, { top: b.y1, bottom: b.y0 }]);
      return;
    }
    prism(r, b.y0, b.y1, kind, col, kind === 1 || kind === 2 || kind === 3 || kind === 5 ? b.y0 + 0.4 : b.y0);
    if (b.hub) {   // the hub: 3 m more with a clerestory
      const [x0, z0, x1, z1, top] = b.hub;
      prism([x0, z0, x1, z0, x1, z1, x0, z1], b.y1 - 0.2, top, 1, col, b.y0 + 0.4);
    }
    if (b.vault) vault(b.vault.slice(0, 8), b.y1 - 0.6, b.y1 + b.vault[8], lin[0], 0);   // a cambered roof across its short way
    colliders.push(['poly', r, { top: b.y1, bottom: b.y0 }]);
  });
  if (due()) await rest();

  // jet bridges: a 3 m tube at the gate level from the concourse wall, a cab at the end, a drive column under the last leg
  for (const [, , , p] of D.gates) {
    if (p.length < 4) continue;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i], az = p[i + 1], bx2 = p[i + 2], bz2 = p[i + 3], ya = hAt(ax, az) + 6.4, yb = hAt(bx2, bz2) + 6.2;
      beam(ax, ya, az, bx2, yb, bz2, 3, 2.8, 12, lin[12]);
      if (i + 4 >= p.length) {
        const l = Math.hypot(bx2 - ax, bz2 - az) || 1, ex = (bx2 - ax) / l, ez = (bz2 - az) / l;
        beam(bx2 - ex * 2, yb + 0.2, bz2 - ez * 2, bx2 + ex * 0.6, yb + 0.2, bz2 + ez * 0.6, 4.2, 3.2, 12, lin[12]);
        const cx3 = ax + (bx2 - ax) * 0.68, cz3 = az + (bz2 - az) * 0.68;
        post(cx3, cz3, hAt(cx3, cz3), ya + (yb - ya) * 0.68 - 2.8, 1.0, 13, lin[13]);
      }
    }
    post(p[0], p[1], hAt(p[0], p[1]), hAt(p[0], p[1]) + 6.6, 2.4, 11, lin[11]);   // the rotunda by the wall
  }
  if (due()) await rest();

  // ---------------------------------------------------------------- curbs: raised roads, kerbs, footbridges, cars at the kerb
  // Decks: the bake gives each point its top. Pieces of at most 30 m (6 m on a ramp, so that each collider is a step a person
  // climbs) on piers, with parapets; the top is asphalt (kind 14) and walkable.
  for (const [w, , p] of D.decks) {
    for (let i = 0; i + 5 < p.length; i += 3) {
      const ax0 = p[i], az0 = p[i + 1], ya0 = p[i + 2], bx0 = p[i + 3], bz0 = p[i + 4], yb0 = p[i + 5], l = Math.hypot(bx0 - ax0, bz0 - az0);
      if (l < 0.5) continue;
      const n = Math.max(1, Math.ceil(l / (Math.abs(yb0 - ya0) / l > 0.01 ? 6 : 30))), dx = (bx0 - ax0) / l, dz = (bz0 - az0) / l, nx = dz, nz = -dx;
      for (let j = 0; j < n; j++) {
        const t0 = j / n, t1 = (j + 1) / n, ax = ax0 + (bx0 - ax0) * t0, az = az0 + (bz0 - az0) * t0, bx2 = ax0 + (bx0 - ax0) * t1, bz2 = az0 + (bz0 - az0) * t1;
        const ya = ya0 + (yb0 - ya0) * t0, yb = ya0 + (yb0 - ya0) * t1, g0 = hAt(ax, az);
        beam(ax, ya, az, bx2, yb, bz2, w, 1.2, 14, lin[14]);
        for (const s of [-1, 1]) beam(ax + nx * s * (w / 2 + 0.2), ya + 1.0, az + nz * s * (w / 2 + 0.2), bx2 + nx * s * (w / 2 + 0.2), yb + 1.0, bz2 + nz * s * (w / 2 + 0.2), 0.4, 1.1, 11, lin[11]);
        if (ya - 1.2 > g0 + 1.5 && (n < 3 || j % 5 === 0)) { post(ax, az, g0 - 0.3, ya - 1.2, 1.6, 11, lin[11]); colliders.push(['box', ax, az, 0.8, 0.8, { top: ya - 1.2, bottom: g0 - 1 }]); }
        const hw = w / 2 + 0.4;
        colliders.push(['poly', [ax - nx * hw, az - nz * hw, bx2 - nx * hw, bz2 - nz * hw, bx2 + nx * hw, bz2 + nz * hw, ax + nx * hw, az + nz * hw], { top: Math.max(ya, yb), bottom: Math.min(ya, yb) - 1.2 }]);
      }
    }
  }
  // kerbs: 15 cm along the curbs' roadways, in pieces that follow the ground
  for (const [x0, z0, x1, z1] of D.kerbs) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 20));
    for (let j = 0; j < n; j++) {
      const ax = x0 + ((x1 - x0) * j) / n, az = z0 + ((z1 - z0) * j) / n, bx2 = x0 + ((x1 - x0) * (j + 1)) / n, bz2 = z0 + ((z1 - z0) * (j + 1)) / n;
      beam(ax, hAt(ax, az) + 0.15, az, bx2, hAt(bx2, bz2) + 0.15, bz2, 0.3, 0.45, 11, lin[11]);
    }
  }
  // footbridges: a slab and a glazed tube (kind 3: glass from 0.1 m over the floor) from the terminal to its deck
  for (const [x, z0, z1, y] of D.foot) {
    beam(x, y, z0, x, y, z1, 5.6, 0.9, 11, lin[11]);
    beam(x, y + 3.7, z0 + 0.5, x, y + 3.7, z1 - 0.5, 5.0, 3.7, 3, lin[3], y - 2.5);
  }
  // Cars stopped at the kerbs (nearCar bodies of cars.js baked in, kind 15): about two in three places taken along the kerb lane of
  // each Domestic roadway, and along the International Terminal's departures deck.
  {
    let seed = 20261214;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
    const bodies = CAR_TYPES.map(nearCar), paint = ['#E4E4E0', '#A9ADB1', '#202224', '#5D6166', '#2B3C5A', '#8E2424', '#6A6E5A'].map((h) => look.linV(h));
    const car = (x, y, z, yaw) => {
      const m = bodies[pickCarType(rnd())], tint = paint[Math.floor(rnd() * paint.length)], c = Math.cos(yaw), s = Math.sin(yaw);
      for (const v of m.I) {   // model faces -z: turned to the compass yaw
        const px = m.P[v * 3], py = m.P[v * 3 + 1], pz = m.P[v * 3 + 2], nx = m.N[v * 3], nz = m.N[v * 3 + 2], k = m.K[v * 4];
        P.push(x + px * c - pz * s, y + py, z + px * s + pz * c);
        N.push(nx * c - nz * s, m.N[v * 3 + 1], nx * s + nz * c);
        C.push(m.C[v * 3] * (k ? tint.x : 1), m.C[v * 3 + 1] * (k ? tint.y : 1), m.C[v * 3 + 2] * (k ? tint.z : 1));
        B.push(15, y);
      }
    };
    const row = (ax, az, ay, bx2, bz2, by, yaw) => {   // cars along a -> b, 6.5 to 9 m apart, two in three there
      const l = Math.hypot(bx2 - ax, bz2 - az);
      for (let s = 4 + rnd() * 6; s < l - 3; s += 6.5 + rnd() * 2.5) {
        if (rnd() > 0.66) continue;
        const t = s / l, x = ax + (bx2 - ax) * t, z = az + (bz2 - az) * t;
        car(x, ay === undefined ? hAt(x, z) : ay + (by - ay) * t, z, yaw);
      }
    };
    for (const [x0, x1, zc, rw, side] of D.curbs) {
      const z = zc + side * (rw / 2 - 1.9), yaw = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      row(x0 + 40, z, undefined, x1 - 40, z, undefined, yaw);
    }
    for (const [w, layer, p] of D.decks) {   // the International Terminal's curb: the deck in front of it
      if (layer !== 1 || w < 5) continue;
      for (let i = 0; i + 5 < p.length; i += 3) {
        const ax = p[i], az = p[i + 1], bx2 = p[i + 3], bz2 = p[i + 4], l = Math.hypot(bx2 - ax, bz2 - az);
        if (l < 8 || Math.min(ax, bx2) < -2040 || Math.max(ax, bx2) > -1850 || Math.min(az, bz2) < 14785 || Math.max(az, bz2) > 14815) continue;
        let nx = (bz2 - az) / l, nz = -(bx2 - ax) / l;
        if (nz < 0) { nx = -nx; nz = -nz; }   // the side towards the terminal (+z)
        const o = w / 2 - 1.9;
        row(ax + nx * o, az + nz * o, p[i + 2], bx2 + nx * o, bz2 + nz * o, p[i + 5], Math.atan2(bx2 - ax, -(bz2 - az)));
      }
    }
  }
  if (due()) await rest();

  // ---------------------------------------------------------------- the field's lights by day: approach-light stanchions with
  // their bars, PAPI boxes, the ramp's light masts (their heads kind 16, lit at night)
  for (const [t, z, o, type, len] of D.als) {
    const sp = type === 3 ? 30.5 : 61, rr = D.runways.find((q) => Math.abs(q.z - z) < 1);
    for (let d = sp; d <= len + 1; d += sp) {
      const x = t + o * d, g0 = hAt(x, z), cross = Math.abs(d - 305) < 1 ? 15.5 : type === 3 && Math.abs(d - 152.5) < 1 ? 9.5 : type === 3 || d < 430 ? 2.2 : 0.3;
      if (x > rr.s0 - 5 && x < rr.s1 + 5) continue;   // on a stopway the lights are flush
      post(x, z, g0 - 0.2, g0 + 0.9, 0.2, 13, lin[13]);
      beam(x, g0 + 1.1, z - cross, x, g0 + 1.1, z + cross, 0.25, 0.2, 13, lin[13]);
    }
  }
  for (const [x, z, s, y] of D.papi) for (let j = 0; j < 4; j++) beam(x - 0.8, y + 1.0, z + s * 9 * j, x + 0.8, y + 1.0, z + s * 9 * j, 1.2, 0.8, 13, lin[13]);
  for (const [x, z, y] of D.masts) {
    post(x, z, y - 0.3, y + 25, 0.7, 11, lin[11]);
    beam(x - 2.2, y + 26, z, x + 2.2, y + 26, z, 1.6, 1.0, 16, lin[16]);
    colliders.push(['circle', x, z, 0.5, { top: y + 25, bottom: y - 1 }]);
  }
  if (due()) await rest();

  for (const [x, z, yaw, , text] of D.signs) {   // the signs' panels and legs (their faces: airport:signs)
    const w = 1.0 + 0.55 * text.length, fx = Math.sin(yaw), fz = -Math.cos(yaw), ax = -fz, az = fx, g0 = hAt(x, z);
    beam(x - ax * (w / 2 + 0.05), g0 + 1.55, z - az * (w / 2 + 0.05), x + ax * (w / 2 + 0.05), g0 + 1.55, z + az * (w / 2 + 0.05), 0.3, 1.1, 13, lin[13]);
    for (const s of [-1, 1]) post(x + ax * s * w * 0.3, z + az * s * w * 0.3, g0 - 0.1, g0 + 0.45, 0.12, 13, lin[13]);
  }
  // MARTA: deck, parapets and rails on piers; the station front with its door; SkyTrain guideway on columns
  const seg = (p, f) => { for (let i = 0; i + 5 < p.length; i += 3) { const n = Math.max(1, Math.ceil(Math.hypot(p[i + 3] - p[i], p[i + 4] - p[i + 1]) / 30)); for (let j = 0; j < n; j++) { const t0 = j / n, t1 = (j + 1) / n, L = (a, t) => p[i + a] + (p[i + 3 + a] - p[i + a]) * t; f(L(0, t0), L(2, t0), L(1, t0), L(0, t1), L(2, t1), L(1, t1)); } } };
  for (const p of D.marta) {
    seg(p, (ax, ay, az, bx2, by, bz2) => {
      beam(ax, ay - 0.35, az, bx2, by - 0.35, bz2, 5.4, 1.5, 11, lin[11]);
      const dx = bx2 - ax, dz = bz2 - az, l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l;
      for (const s of [-2.55, 2.55]) beam(ax + nx * s, ay + 0.75, az + nz * s, bx2 + nx * s, by + 0.75, bz2 + nz * s, 0.3, 1.1, 11, lin[11]);
      for (const s of [-0.72, 0.72]) beam(ax + nx * s, ay, az + nz * s, bx2 + nx * s, by, bz2 + nz * s, 0.12, 0.3, 13, lin[13]);
      const g0 = hAt(ax, az);
      if (ay - 1.85 > g0 + 2) { post(ax, az, g0 - 0.3, ay - 1.85, 2.2, 11, lin[11]); colliders.push(['box', ax, az, 1.1, 1.1, { top: ay - 1.85, bottom: g0 - 1 }]); }
    });
  }
  // The station is in the west end of the Domestic Terminal (its face at x -4533.6): the street door is a portal on that face.
  const [, doorZ, doorY] = D.door, fx = -4533.6;
  for (const s of [-3.6, 3.6]) beam(fx - 0.6, doorY + 4.2, doorZ + s - 0.35, fx - 0.6, doorY + 4.2, doorZ + s + 0.35, 1.4, 4.4, 11, lin[11]);   // jambs
  beam(fx - 0.6, doorY + 5.0, doorZ - 3.95, fx - 0.6, doorY + 5.0, doorZ + 3.95, 1.4, 0.8, 11, lin[11]);   // lintel
  beam(fx - 0.05, doorY + 3.3, doorZ - 3.25, fx - 0.05, doorY + 3.3, doorZ + 3.25, 0.3, 3.4, 13, lin[13]);   // the glass doors, dark
  for (const s of [-1.6, 0, 1.6]) beam(fx - 0.25, doorY + 3.3, doorZ + s - 0.05, fx - 0.25, doorY + 3.3, doorZ + s + 0.05, 0.12, 3.3, 12, lin[12]);   // their frames
  beam(fx - 5.0, doorY + 5.6, doorZ - 7, fx - 5.0, doorY + 5.6, doorZ + 7, 9.8, 0.5, 11, lin[11]);   // the canopy
  for (const s of [-6.2, 6.2]) post(fx - 9.2, doorZ + s, doorY - 0.2, doorY + 5.1, 0.4, 13, lin[13]);
  colliders.push(...[-3.6, 3.6].map((s) => ['box', fx - 0.6, doorZ + s, 0.7, 0.35, { top: doorY + 4.2, bottom: doorY - 1 }]));
  for (const p of D.sky) {
    seg(p, (ax, ay, az, bx2, by, bz2) => {
      beam(ax, ay, az, bx2, by, bz2, 3.2, 1.6, 11, lin[11]);
      const g0 = hAt(ax, az);
      if (ay - 1.6 > g0 + 2) post(ax, az, g0 - 0.3, ay - 1.6, 1.4, 11, lin[11]);
    });
  }
  for (const [x, z] of D.socks) {   // windsocks: a mast and an orange sock
    const y = hAt(x, z);
    post(x, z, y, y + 6, 0.12, 13, lin[13]);
    beam(x + 0.1, y + 5.7, z, x + 3.2, y + 5.5, z, 0.8, 0.8, 0, look.linV('#E8742A'));
  }
  if (due()) await rest();

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setAttribute('aB', new THREE.Float32BufferAttribute(B, 2));
  P.length = N.length = C.length = B.length = 0;   // (copied: the maps' closure would keep these alive)
  const bmat = look.litMaterial({
    vertexColors: true,
    uniforms: { uBeacon: { value: beacon } },
    vertexPars: 'attribute vec2 aB; varying vec2 vB;',
    vertexMain: 'vB = aB;',
    fragmentPars: `varying vec2 vB; uniform vec3 uBeacon;
float bx(float x, float a, float b, float w) { return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }
${CARS_GLSL(v3)}`,
    fragmentMain: `{
  float k = vB.x, h = vWorld.y - vB.y, fh = max(fwidth(h), 0.01);
  vec3 c = vColor, glass = ${v3('#3A3F44')};
  float g = 0.0;
  vec2 xz = vWorld.xz;
  bool roof = n.y > 0.6, under = n.y < -0.6;
  float along = abs(n.x) > abs(n.z) ? xz.y : xz.x;   // across the facade
  if (roof) {
    c = abs(k - 9.0) < 0.5 || abs(k - 15.0) < 0.5 ? c : abs(k - 5.0) < 0.5 ? lotCars(${v3('#55585A')}, xz, fwidth(xz)) : abs(k - 14.0) < 0.5 ? ${v3('#3C3E40')} : abs(k - 7.0) < 0.5 ? ${v3('#6B5F55')} : ${v3('#D4D4CE')} * (0.9 + 0.12 * vnoise(xz * 0.3));
  } else if (!under) {
    if (abs(k - 1.0) < 0.5) {
      g = bx(h, 5.0, 9.5, fh) + bx(h, 14.3, 16.6, fh);
      c = mix(c, ${v3('#77746E')}, bx(h, -0.4, 3.6, fh) * bx(fract(along / 14.0), 0.15, 0.42, fwidth(along) / 14.0));   // ramp-level doors
    }
    else if (abs(k - 2.0) < 0.5) { g = bx(h, 5.0, 15.5, fh); glass = ${v3('#3E5A5E')}; }
    else if (abs(k - 3.0) < 0.5) { g = step(2.6, h) * (1.0 - bx(fract(along / 1.6), 0.0, 0.06, fwidth(along) / 1.6)) * (1.0 - bx(fract(h / 3.6), 0.0, 0.05, fh / 3.6)); glass = ${v3('#4F5D68')}; }
    else if (abs(k - 5.0) < 0.5) {   // a deck's open floors, six bays in ten with a car in them
      float fb = fract(h / 3.2), band = bx(fb, 0.38, 0.86, fh / 3.2), hh = hash2(vec2(floor(along / 2.7), floor(h / 3.2)) + 17.0);
      c *= 1.0 - 0.8 * band;
      c = mix(c, carPaint(hh), step(hh, 0.6) * bx(fract(along / 2.7), 0.12, 0.88, fwidth(along) / 2.7) * bx(fb, 0.42, 0.6, fh / 3.2));
    }
    else if (abs(k - 4.0) < 0.5 || abs(k - 10.0) < 0.5) {
      c *= 0.9 + 0.1 * smoothstep(0.2, 0.5, abs(fract(along / 0.9) - 0.5));   // ribbed metal
      if (abs(k - 4.0) < 0.5 && abs(n.z) > 0.7) {   // the hangar doors: leaves 9 m wide under a header
        float fa = fwidth(along);
        c *= 1.0 - 0.1 * step(h, 16.0) - 0.4 * bx(fract(along / 9.0), 0.0, 0.015, fa / 9.0) * step(h, 16.0) - 0.25 * bx(h, 16.0, 17.2, fh);
      }
      if (abs(k - 10.0) < 0.5 && n.z > 0.6) c *= 1.0 - 0.45 * bx(fract((xz.x + 3011.0) / 8.0), 0.0, 0.03, fwidth(xz.x) / 8.0) * step(h, 8.0);   // the sliding doors' seams
    }
    else if (abs(k - 6.0) < 0.5) {   // cargo: dock doors every 4.6 m over a bumper line
      float fa = fwidth(along);
      c *= 1.0 - 0.12 * step(h, 1.2);
      c = mix(c, ${v3('#4E4D4A')}, bx(h, 1.3, 4.3, fh) * bx(fract(along / 4.6), 0.18, 0.82, fa / 4.6));
    }
    else if (abs(k - 18.2) < 0.25) {   // precast panels: joints, spandrel bands, storefronts at the curb, a clerestory under the roof
      float th = (k - 18.0) * 100.0, fa = fwidth(along);
      c *= 1.0 - 0.16 * bx(fract(along / 3.0), 0.0, 0.025, fa / 3.0) - 0.1 * bx(fract(h / 4.6), 0.0, 0.14, fh / 4.6);
      g = bx(h, 0.5, 4.3, fh) * (1.0 - bx(fract(along / 6.0), 0.0, 0.06, fa / 6.0));
      g = max(g, bx(h, th - 3.8, th - 1.2, fh) * (1.0 - bx(fract(along / 1.5), 0.0, 0.1, fa / 1.5)));
      glass = ${v3('#33404A')};
    }
  }
  if (abs(k - 9.0) < 0.5) {   // the canopies' diagrid: white cushions between dark steel
    float d1 = abs(fract((xz.x + xz.y) / 9.0) - 0.5), d2 = abs(fract((xz.x - xz.y) / 9.0) - 0.5), w = fwidth(xz.x) / 9.0 + 0.02;
    c = mix(c, ${v3('#5E6266')}, 1.0 - smoothstep(0.0, w, min(d1, d2)) * 0.85 - 0.15);
  }
  g = clamp(g, 0.0, 1.0);
  albedo = mix(c, glass, g);
  emissive = albedo * g * ${v3('#FFD9A0')} * 0.8 * uNight * (0.5 + 0.8 * hash2(floor(xz / 4.0) + floor(h / 3.6)));
  if (abs(k - 16.0) < 0.5) emissive = ${v3('#FFD9A0')} * 2.5 * uNight * step(n.y, -0.6);   // a mast's lamps, under its head
  if (abs(k - 9.0) < 0.5 && under) emissive = c * ${v3('#FFE7C4')} * 0.7 * uNight;   // the canopies lit from below
  if (abs(k - 17.0) < 0.5) {   // the beacon turns six times a minute: a white and a green beam
    vec2 e = uCamPos.xz - uBeacon.xz;
    float a = atan(e.y, e.x) - uTime * 0.628, cw = cos(a);
    emissive = (vec3(3.0) * pow(max(cw, 0.0), 24.0) + vec3(0.3, 3.0, 0.8) * pow(max(-cw, 0.0), 24.0)) * (0.15 + uNight) + albedo * 0.2 * uNight;
  }
  }`,
  });
  const blds = new THREE.Mesh(geo, bmat);
  blds.name = 'airport:buildings';
  root.add(blds);
  if (due()) await rest();
  for (const m of await buildScenery(ctx, D.scenery, hAt, due, rest)) root.add(m);   // trees, the buildings outside, the skyline

  for (const t of textures) { ctx.renderer.initTexture(t); t.image.width = t.image.height = 1; if (due()) await rest(); }   // on the card: the canvases go
  root.traverse((o) => {
    o.layers.set(LAYER);
    if (o.isMesh) { o.matrixAutoUpdate = false; tris[o.name] = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }
  });
  root.updateMatrixWorld(true);

  // ---------------------------------------------------------------- both maps while there (ui.js calls ctx.mapOverlay)
  const paths = { pave: new Path2D(), taxi: new Path2D(), rw: new Path2D(), bld: new Path2D() };
  const addLine = (P2, p) => { P2.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) P2.lineTo(p[i], p[i + 1]); };
  for (const r of D.aprons) { addLine(paths.pave, r); paths.pave.closePath(); }
  for (const [, , p] of D.taxi) addLine(paths.taxi, p);
  for (const r of D.runways) paths.rw.rect(r.s0, r.z - r.w / 2, r.s1 - r.s0, r.w);
  for (const b of D.buildings) if (b.k !== 7) { addLine(paths.bld, b.r); paths.bld.closePath(); }
  const overlay = (gm, kk, x0, z0, hdg) => {   // kk metres to pixels; (x0, z0) the minimap's middle (hdg its heading) or the full map's corner
    gm.save();
    if (hdg == null) gm.transform(kk, 0, 0, kk, -kk * x0, -kk * z0);
    else {
      const c = gm.canvas.width / 2, co = Math.cos(-hdg), si = Math.sin(-hdg);
      gm.setTransform(kk * co, kk * si, -kk * si, kk * co, c - kk * (co * x0 - si * z0), c - kk * (si * x0 + co * z0));
    }
    gm.globalCompositeOperation = 'lighter';   // adds light to the navy: markers and the arrow stay readable over it
    gm.fillStyle = 'rgba(70,78,88,0.9)'; gm.fill(paths.pave);
    gm.strokeStyle = 'rgba(70,78,88,0.9)'; gm.lineWidth = 23; gm.lineCap = gm.lineJoin = 'round'; gm.stroke(paths.taxi);
    gm.fillStyle = 'rgba(120,128,138,1)'; gm.fill(paths.rw);
    gm.fillStyle = 'rgba(110,98,70,1)'; gm.fill(paths.bld);
    gm.restore();
  };

  // The card keeps what it draws: the ground's, the lines' and the signs' arrays go once uploaded (the buildings' stay, for the
  // shadow casters), and the bake's bulk goes (the closure kept for the maps would otherwise keep all of D).
  for (const n of ['airport:ground', 'airport:lines', 'airport:signs']) {
    const g = root.getObjectByName(n).geometry;
    g.computeBoundingSphere();
    for (const a of [...Object.values(g.attributes), g.index]) a?.onUpload(function () { this.array = null; });
  }
  for (const k of ['scenery', 'paint', 'signs', 'taxi', 'buildings', 'roads', 'decks', 'lots', 'aprons', 'gates', 'ground', 'holds', 'marta', 'sky', 'kerbs', 'walks']) D[k] = null;
  return { root, heightAt: hAt, colliders, textures, overlay, tris };
}
