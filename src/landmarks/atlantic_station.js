// Atlantic Station: the Millennium Gate (OSM w269640189, building=triumphal_arch, h 26) at the west end of 17th St.
// A pale limestone triumphal arch in the Roman manner: one tall barrel-vaulted passage (coffered soffit) through the
// 15.4 x 11.6 m footprint, paired engaged columns on pedestals on both faces, entablature, and an attic storey with a
// raised inscription panel (abstract lettering, no copied text). The passage stays walkable: only the piers and the
// mass above the vault collide. One merged mesh, one material; coursing, coffers and lettering are painted in the shader.

export const meta = {
  key: 'atlantic_station',
  name: 'Millennium Gate',
  // the outline, plus its building relation and three building:parts (piers h 23, centre h 26) once the core reaches here
  osmIds: ['w269640189', 'r22407405', 'w1564296738', 'w1564296739', 'w1564296740'],
  anchor: [-221.6, -1820.8],
  facts: [
    'Roman-style triumphal arch, completed 2008',
    'About 25 m (82 ft) of pale stone over a single passage',
    'Houses a museum of Georgia history',
  ],
};

// Footprint from OSM: centre, width across the faces (W), depth along the passage (D), and the compass heading the
// east face looks toward (ENE, along 17th St and Atlantic Station's park).
const CX = -221.65, CZ = -1820.85, W = 15.4, D = 11.6, YAW = (62.3 * Math.PI) / 180;
const HW = W / 2, HD = D / 2;
const PW = 3.0;            // half width of the passage
const SPRING = 9.0;        // arch springing height; crown at SPRING + PW
const ENT = 15.0;          // top of the column capitals = bottom of the entablature
const ATT = 18.0;          // top of the cornice = bottom of the attic
const TOP = 26.0;
const K = { ASHLAR: 0, SMOOTH: 1, COFFER: 2, LETTERS: 3, BRONZE: 4, PAVE: 5 };
const STONE = '#E3DCCB', STONE2 = '#CFC6B1', TRIM = '#EAE4D6';

export async function build(ctx) {
  const { THREE, look } = ctx;
  const P = [], N = [], C = [], A = [];
  let col = look.linV(STONE), kind = 0;
  const S = (k, hex) => { kind = k; col = look.linV(hex); };
  const tri = (a, b, c, n, uv) => {
    [a, b, c].forEach((p, i) => { P.push(...p); N.push(...n); C.push(col.x, col.y, col.z); A.push(kind, uv ? uv[i][0] : 0, uv ? uv[i][1] : 0); });
  };
  const quad = (a, b, c, d, n, uv) => { tri(a, b, c, n, uv && [uv[0], uv[1], uv[2]]); tri(a, c, d, n, uv && [uv[0], uv[2], uv[3]]); };
  // axis box; skip: set of faces to leave out ('b' bottom, 't' top, 'x0', 'x1', 'z0', 'z1')
  const box = (x0, x1, y0, y1, z0, z1, skip = 'b') => {
    const has = (f) => !skip.split(' ').includes(f);
    if (has('z0')) quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
    if (has('z1')) quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
    if (has('x0')) quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
    if (has('x1')) quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
    if (has('t')) quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
    if (has('b')) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
  };
  // vertical cylinder (column shaft), centre (x, z), radius r
  const cyl = (x, z, r, y0, y1, seg = 14) => {
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2, b = ((i + 1) / seg) * Math.PI * 2, m = (a + b) / 2;
      const pa = [x + r * Math.cos(a), z + r * Math.sin(a)], pb = [x + r * Math.cos(b), z + r * Math.sin(b)];
      quad([pb[0], y0, pb[1]], [pa[0], y0, pa[1]], [pa[0], y1, pa[1]], [pb[0], y1, pb[1]], [Math.cos(m), 0, Math.sin(m)]);
    }
  };

  // Ground: the gate stands on a level paved apron at the highest ground under it (+5 cm), no wider than the gate plus
  // its pedestal caps (HD + 1.1) so the OSM ring footway in front of each face stays clear; where the ground falls
  // away its sides show as a stone plinth.
  const loc = (lx, lz) => {   // local (x across, z along the passage, -z = ENE face) -> world x, z
    const t = -YAW, c = Math.cos(t), s = Math.sin(t);
    return [CX + lx * c + lz * s, CZ - lx * s + lz * c];
  };
  const AX = HW + 0.6, AZ = HD + 1.3;
  let gMax = -1e9, gMin = 1e9;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {   // level with the highest ground under the arch
    const h = ctx.heightAt(...loc((i / 2) * HW, (j / 2) * HD));
    gMax = Math.max(gMax, h); gMin = Math.min(gMin, h);
  }
  for (const [lx, lz] of [[-AX, -AZ], [AX, -AZ], [AX, AZ], [-AX, AZ]]) gMin = Math.min(gMin, ctx.heightAt(...loc(lx, lz)));
  const y0 = gMax + 0.05;   // local y is relative to the apron top

  // paved apron (flagstones in the shader)
  S(K.ASHLAR, STONE2);
  box(-AX, AX, gMin - y0 - 0.4, 0, -AZ, AZ, 'b t');
  S(K.PAVE, '#CBC3B2');
  box(-AX, AX, gMin - y0 - 0.4, 0, -AZ, AZ, 'b z0 z1 x0 x1');

  // plinth under each pier, piers, impost band at the springing
  const piers = [[-HW, -PW], [PW, HW]];
  for (const [x0, x1] of piers) {
    S(K.ASHLAR, STONE2);
    box(x0 - (x0 < 0 ? 0.25 : 0), x1 + (x1 > 0 ? 0.25 : 0), 0, 0.6, -HD - 0.25, HD + 0.25, 'b');
    S(K.ASHLAR, STONE);
    box(x0, x1, 0.6, ATT - 3.0, -HD, HD, 'b t');
    S(K.SMOOTH, TRIM);
    box(x0 - (x0 < 0 ? 0.12 : 0), x1 + (x1 > 0 ? 0.12 : 0), SPRING - 0.45, SPRING, -HD - 0.12, HD + 0.12, 'b');
  }
  // the infill over the passage on each face: rectangle x -PW..PW, y SPRING..ATT-3 minus the semicircle, as quads
  // between the arch and the rectangle edge (corner angles sampled so no sliver is missed)
  const yTop = ATT - 3.0, ang = [];
  for (let i = 0; i <= 16; i++) ang.push((i / 16) * Math.PI);
  const ac = Math.atan2(yTop - SPRING, PW);
  ang.push(ac, Math.PI - ac); ang.sort((a, b) => a - b);
  const edge = (t) => {      // where the ray from the arch centre at angle t meets the rectangle
    const c = Math.cos(t), s = Math.sin(t);
    const k = Math.min(Math.abs(c) > 1e-6 ? PW / Math.abs(c) : 1e9, s > 1e-6 ? (yTop - SPRING) / s : 1e9);
    return [c * k, SPRING + s * k];
  };
  S(K.ASHLAR, STONE);
  for (const [z, sg] of [[-HD, -1], [HD, 1]]) {
    for (let i = 0; i + 1 < ang.length; i++) {
      const a = ang[i], b = ang[i + 1];
      if (b - a < 1e-5) continue;
      const pa = [PW * Math.cos(a), SPRING + PW * Math.sin(a)], pb = [PW * Math.cos(b), SPRING + PW * Math.sin(b)];
      const ea = edge(a), eb = edge(b);
      const v = [[pa[0], pa[1], z], [pb[0], pb[1], z], [eb[0], eb[1], z], [ea[0], ea[1], z]];
      if (sg < 0) quad(v[0], v[1], v[2], v[3], [0, 0, -1]); else quad(v[3], v[2], v[1], v[0], [0, 0, 1]);
    }
  }
  // coffered barrel vault (inward normals); uv = arc length, depth
  S(K.COFFER, STONE2);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI, b = ((i + 1) / 16) * Math.PI, m = (a + b) / 2;
    const pa = [PW * Math.cos(a), SPRING + PW * Math.sin(a)], pb = [PW * Math.cos(b), SPRING + PW * Math.sin(b)];
    quad([pa[0], pa[1], HD], [pb[0], pb[1], HD], [pb[0], pb[1], -HD], [pa[0], pa[1], -HD], [-Math.cos(m), -Math.sin(m), 0],
      [[PW * a, HD], [PW * b, HD], [PW * b, -HD], [PW * a, -HD]]);
  }
  // archivolt (moulded band round the arch on each face) and keystone
  S(K.SMOOTH, TRIM);
  for (const [z, sg] of [[-HD, -1], [HD, 1]]) {
    const zo = z + sg * 0.1;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI, b = ((i + 1) / 16) * Math.PI;
      const r0 = PW, r1 = PW + 0.55;
      const p = (r, t) => [r * Math.cos(t), SPRING + r * Math.sin(t)];
      const [a0, a1, b0, b1] = [p(r0, a), p(r1, a), p(r0, b), p(r1, b)];
      const f = [[a0[0], a0[1], zo], [b0[0], b0[1], zo], [b1[0], b1[1], zo], [a1[0], a1[1], zo]];
      if (sg < 0) quad(f[0], f[1], f[2], f[3], [0, 0, -1]); else quad(f[3], f[2], f[1], f[0], [0, 0, 1]);
      const m = (a + b) / 2;   // outer rim of the band
      const rim = [[a1[0], a1[1], z], [b1[0], b1[1], z], [b1[0], b1[1], zo], [a1[0], a1[1], zo]];
      if (sg < 0) rim.reverse();
      quad(...rim, [Math.cos(m), Math.sin(m), 0]);
    }
    box(-0.5, 0.5, SPRING + PW - 0.4, SPRING + PW + 1.1, sg < 0 ? z - 0.22 : z, sg < 0 ? z : z + 0.22, 'b');
  }
  // paired engaged columns on pedestals, two per pier on each face
  for (const [z, sg] of [[-HD, -1], [HD, 1]]) {
    for (const x of [-HW + 0.95, -PW - 0.95, PW + 0.95, HW - 0.95]) {
      const zc = z + sg * 0.3;
      S(K.ASHLAR, STONE2);
      box(x - 0.8, x + 0.8, 0, 3.4, sg < 0 ? z - 1.0 : z, sg < 0 ? z : z + 1.0, 'b');       // pedestal
      S(K.SMOOTH, TRIM);
      box(x - 0.9, x + 0.9, 3.4, 3.7, sg < 0 ? z - 1.1 : z, sg < 0 ? z : z + 1.1, 'b');       // pedestal cap
      box(x - 0.72, x + 0.72, 3.7, 4.1, zc - 0.72, zc + 0.72, 'b');                             // column base
      S(K.SMOOTH, STONE);
      cyl(x, zc, 0.58, 4.1, ENT - 0.7);
      S(K.SMOOTH, TRIM);
      box(x - 0.78, x + 0.78, ENT - 0.7, ENT, zc - 0.78, zc + 0.78, 'b');                       // capital
    }
  }
  // entablature (architrave, frieze, projecting cornice), then the attic with its inscription panels and cap
  S(K.SMOOTH, TRIM);
  box(-HW - 0.05, HW + 0.05, ENT, ENT + 1.0, -HD - 1.15, HD + 1.15, 'b');
  S(K.ASHLAR, STONE);
  box(-HW, HW, ENT + 1.0, ATT - 0.7, -HD - 1.0, HD + 1.0, 'b');
  S(K.SMOOTH, TRIM);
  box(-HW - 0.35, HW + 0.35, ATT - 0.7, ATT, -HD - 1.45, HD + 1.45, '');
  S(K.ASHLAR, STONE);
  box(-HW + 0.3, HW - 0.3, ATT, TOP - 1.4, -HD - 0.4, HD + 0.4, 'b');
  S(K.SMOOTH, TRIM);
  box(-HW + 0.1, HW - 0.1, ATT, ATT + 0.5, -HD - 0.6, HD + 0.6, 'b');                         // attic base moulding
  box(-HW + 0.05, HW - 0.05, TOP - 1.4, TOP - 0.7, -HD - 0.7, HD + 0.7, 'b');                  // attic cornice
  S(K.ASHLAR, STONE2);
  box(-5.6, 5.6, TOP - 0.7, TOP, -HD - 0.1, HD + 0.1, 'b');                                   // raised centre block (OSM part h 26, piers 23-25)
  for (const [z, sg] of [[-HD - 0.4, -1], [HD + 0.4, 1]]) {
    S(K.SMOOTH, TRIM);
    box(-5.2, 5.2, ATT + 1.1, TOP - 2.1, sg < 0 ? z - 0.12 : z, sg < 0 ? z : z + 0.12, 'b');    // panel frame
    S(K.LETTERS, STONE);
    const zf = z + sg * 0.16, x0 = -4.9, x1 = 4.9, ya = ATT + 1.4, yb = TOP - 2.4;
    const f = [[x0, ya, zf], [x1, ya, zf], [x1, yb, zf], [x0, yb, zf]];
    // uv: x along the line as read from the front, y up from the panel bottom
    const u = sg < 0 ? [[x1 - x0, 0], [0, 0], [0, yb - ya], [x1 - x0, yb - ya]] : [[0, 0], [x1 - x0, 0], [x1 - x0, yb - ya], [0, yb - ya]];
    if (sg < 0) quad(f[1], f[0], f[3], f[2], [0, 0, -1], [u[1], u[0], u[3], u[2]]); else quad(f[0], f[1], f[2], f[3], [0, 0, 1], u);
  }
  // bronze museum doors in both passage walls
  S(K.BRONZE, '#5A4A32');
  for (const sg of [-1, 1]) {
    const x = sg * (PW - 0.04);
    quad(...(sg < 0 ? [[x, 0.6, 1.1], [x, 0.6, -1.1], [x, 4.2, -1.1], [x, 4.2, 1.1]] : [[x, 0.6, -1.1], [x, 0.6, 1.1], [x, 4.2, 1.1], [x, 4.2, -1.1]]), [-sg, 0, 0]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setAttribute('aK', new THREE.Float32BufferAttribute(A, 3));
  geo.computeBoundingSphere();
  const mat = look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec3 aK; varying vec3 vK; varying vec3 vL; varying vec3 vLN;',
    vertexMain: 'vK = aK; vL = position; vLN = normal;',
    fragmentPars: /* glsl */ `
varying vec3 vK; varying vec3 vL; varying vec3 vLN;
float joint(float x, float p, float hw) { float d = abs(fract(x / p + 0.5) - 0.5) * p; float aa = max(fwidth(x), 1e-4); return 1.0 - smoothstep(hw - aa, hw + aa, d); }`,
    fragmentMain: /* glsl */ `
int k = int(vK.x + 0.5);
float tone = 0.94 + 0.1 * vnoise(vL.xy * 1.7 + vL.z * 0.9);
albedo = vColor * tone;
if (k == 0) {                       // ashlar: 0.75 m courses, blocks 1.5 m long, staggered every other course
  float along = abs(vLN.x) > 0.5 ? vL.z : vL.x;
  float course = floor(vL.y / 0.75);
  float j = max(joint(vL.y, 0.75, 0.012), abs(vLN.y) > 0.5 ? 0.0 : joint(along + mod(course, 2.0) * 0.75, 1.5, 0.012));
  albedo *= (0.96 + 0.08 * hash2(vec2(course, floor((along + mod(course, 2.0) * 0.75) / 1.5)))) * (1.0 - 0.28 * j);
} else if (k == 2) {                // coffers: sunk square panels with a rosette, framed by ribs
  vec2 c = fract(vK.yz / 1.18) - 0.5;
  float sunk = step(max(abs(c.x), abs(c.y)), 0.36);
  float ros = 1.0 - smoothstep(0.08, 0.12, length(c));
  albedo *= mix(1.0, 0.72 + 0.1 * smoothstep(0.36, 0.22, max(abs(c.x), abs(c.y))), sunk);
  albedo = mix(albedo, vColor * 1.06, ros * sunk);
  shadeK *= mix(1.0, 0.8, sunk);
} else if (k == 3) {                // inscription panel: three lines of incised capitals (abstract, unreadable)
  vec2 q = vK.yz;
  float line = floor((q.y - 0.45) / 1.2);
  float inLine = step(0.0, line) * step(line, 2.0) * step(0.15, fract((q.y - 0.45) / 1.2)) * step(fract((q.y - 0.45) / 1.2), 0.72);
  float hl = 4.9 - (line == 1.0 ? 0.8 : line == 2.0 ? 2.2 : 0.3);
  inLine *= step(abs((floor(q.x / 0.62) + 0.5) * 0.62 - 4.9), hl);   // whole glyph cells only
  vec2 cell = vec2(floor(q.x / 0.62), line);
  float gl = fract(q.x / 0.62);
  float h = hash2(cell + 13.0);
  float lw = 0.7 + 0.25 * h;           // letter width within its cell; every 5-7th cell is a word space
  float space = step(0.86, hash2(cell + 41.0));
  float yv = fract((q.y - 0.45) / 1.2);
  // one of five block-capital shapes (H, E, O, V, T) in the letter box
  float lx = (gl - 0.1) / (lw * 0.75), ly = (yv - 0.15) / 0.57, sw = 0.16;
  float box = step(0.0, lx) * step(lx, 1.0) * step(0.0, ly) * step(ly, 1.0);
  float f = floor(h * 5.0), stroke;
  if (f < 1.0) stroke = max(max(step(lx, sw), step(1.0 - sw, lx)), step(abs(ly - 0.5), sw * 0.5));
  else if (f < 2.0) stroke = max(max(step(lx, sw), step(abs(ly - 0.5), sw * 0.5) * step(lx, 0.75)), max(step(ly, sw), step(1.0 - sw, ly)));
  else if (f < 3.0) stroke = step(abs(length(vec2(lx - 0.5, ly - 0.5)) - 0.4), sw * 0.55);
  else if (f < 4.0) stroke = max(step(abs(lx - 0.5 + 0.5 * ly), sw * 0.6), step(abs(lx - 0.5 - 0.5 * ly), sw * 0.6));
  else stroke = max(step(1.0 - sw, ly), step(abs(lx - 0.5), sw * 0.5));
  stroke *= box;
  albedo *= 1.0 - 0.45 * inLine * stroke * (1.0 - space);
} else if (k == 4) {
  albedo = vColor * (0.85 + 0.2 * vnoise(vL.yz * vec2(1.0, 12.0)));
  emissive += vec3(1.0, 0.72, 0.4) * 0.05 * uNight;
} else if (k == 5) {                // flagstones on a 1.2 m grid
  float j = max(joint(vL.x, 1.2, 0.015), joint(vL.z + 0.6 * mod(floor(vL.x / 1.2), 2.0), 1.2, 0.015));
  albedo *= (0.95 + 0.08 * hash2(floor(vL.xz / 1.2) + 7.0)) * (1.0 - 0.22 * j * step(0.5, vLN.y));
}
// floodlit from the ground at night: warm wash, strongest on the lower storey and the inscription
emissive += vColor * vec3(1.0, 0.86, 0.66) * uNight * (0.16 * (1.0 - smoothstep(0.0, 26.0, vL.y)) + 0.1 * step(2.5, vK.x) * step(vK.x, 3.5));`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'millennium_gate';
  mesh.position.set(CX, y0, CZ);
  mesh.rotation.y = -YAW;
  mesh.updateMatrix();
  mesh.matrixAutoUpdate = false;
  const group = new THREE.Group();
  group.add(mesh);
  ctx.castShadow(group);

  // Collision: the apron (walkable), the two piers with their columns, and the mass above the vault, each up to the
  // main cornice; then the stepped roof as modelled: attic to its cornice, raised centre block to TOP. The passage
  // between the piers stays open from the paving up to the crown.
  const cl = ctx.collide, t = -YAW, ID = 'atlantic_station:';
  cl.addBox(CX, CZ, AX, AZ, t, { top: y0, bottom: gMin - 1, id: ID + 'apron' });
  for (const [x0, x1] of piers) {
    const [px, pz] = loc((x0 + x1) / 2, 0);
    cl.addBox(px, pz, (x1 - x0) / 2 + 0.25, HD + 1.0, t, { top: y0 + ATT, bottom: y0 - 0.5, id: ID + 'pier', walkable: true });
  }
  cl.addBox(CX, CZ, PW, HD + 1.0, t, { top: y0 + ATT, bottom: y0 + SPRING + PW, id: ID + 'vault', walkable: true });
  cl.addBox(CX, CZ, HW - 0.05, HD + 0.7, t, { top: y0 + TOP - 0.7, bottom: y0 + ATT - 0.1, id: ID + 'attic', walkable: true });
  cl.addBox(CX, CZ, 5.6, HD + 0.1, t, { top: y0 + TOP, bottom: y0 + TOP - 0.8, id: ID + 'attic', walkable: true });
  const ring = new Float32Array(8);
  [[-AX, -AZ], [AX, -AZ], [AX, AZ], [-AX, AZ]].forEach(([lx, lz], i) => { const [x, z] = loc(lx, lz); ring[i * 2] = x; ring[i * 2 + 1] = z; });
  ctx.treeless.push(ring);
  return group;
}
