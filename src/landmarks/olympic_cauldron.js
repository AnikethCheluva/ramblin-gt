// Anderson's Olympic Torch Tower ("Centennial Tower", 70-76 3rd St NW), the privately built 1996 torch on the east rim
// of the Downtown Connector behind the Varsity. Not the official Olympic cauldron: Taz Anderson built it without ACOG.
// Heights from the 2023 tower elevation drawing (street EL 951'-0"): base roof +16'-0", maintenance platform
// +66'-1", observation deck +90'-3", bowl about 12 ft deep, flame tip +123'-6" (37.6 m); base 48'-0" across, bowl
// 31'-10" across the rim and about 23 ft at the deck, bands about 18 ft, flame dish 18'-10". Look from photos 2006-2023 (white since about 2016; red with a black sign band before).
// Bottom to top: round split-face block base with a door and navy awning, white fluted drum, square steel lattice with
// a switchback stair inside, three white bands with open cages between, the open ribbed bowl (observation deck) with a
// ring of globe lights on its rim, and the gold sheet-metal flame. Night: globes lit, flame gold and flickering
// (1996: "external lights and fiber optic cabling"), floods on the base parapet wash the drum and lattice.
// One merged mesh, one material; a per-vertex kind picks the shader treatment.

export const meta = {
  key: 'olympic_cauldron',
  name: "Anderson's Olympic Torch Tower",
  osmIds: ['w234942615', 'w1344397467'],
  anchor: [702.3, 107.6],
  facts: [
    'Built privately by Taz Anderson for the 1996 Olympics',
    '37.6 m (123 ft) tall; 156 steps to the bowl deck',
    'Never approved by the Olympic organisers (ACOG)',
    'Officially Centennial Tower; closed to visitors for years',
  ],
};

const CX = 702.3, CZ = 107.6;      // centre of the OSM outline (the base drum is concentric with the tower part)
// Kinds (aK): 0 plain, 1 lamp, 2 gold flame, 3 fluted drum, 4 white steel, 5 block base, 6 door glass, 7 bowl ribs
const K = { PLAIN: 0, LAMP: 1, FLAME: 2, DRUM: 3, STEEL: 4, BLOCK: 5, GLASS: 6, RIB: 7 };

export async function build(ctx) {
  const { THREE, look } = ctx;
  const parts = [];
  const up = new THREE.Vector3(0, 1, 0);

  // Ground: the lowest and median terrain under the base disc decide where the block wall starts and the floor sits.
  const R = 7.4;   // base radius (48 ft across on the drawing; OSM outline about 15.8 m including the coping)
  const hs = [];
  for (let r = 0; r <= R + 0.01; r += R / 3) for (let a = 0; a < 24; a++) {
    hs.push(ctx.heightAt(CX + Math.cos((a / 24) * Math.PI * 2) * r, CZ + Math.sin((a / 24) * Math.PI * 2) * r));
  }
  hs.sort((a, b) => a - b);
  const P = hs[hs.length >> 1];          // floor level: everything below is in metres above it
  const YB = hs[0] - P - 0.5;            // wall footing, half a metre below the lowest ground

  const add = (geo, hex, kind) => {
    geo.deleteAttribute('uv');
    if (!geo.index) throw new Error('olympic_cauldron: unindexed part');
    const n = geo.attributes.position.count, c = look.linV(hex);
    const col = new Float32Array(n * 3), k = new Float32Array(n).fill(kind);
    for (let i = 0; i < n; i++) { col[i * 3] = c.x; col[i * 3 + 1] = c.y; col[i * 3 + 2] = c.z; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aK', new THREE.BufferAttribute(k, 1));
    parts.push(geo);
    return geo;
  };
  const at = (geo, x, y, z) => geo.translate(x, y, z);
  // closed solid of revolution from an (r, y) outline listed counter-clockwise (outside going up). Each outline edge
  // is its own strip so profile corners stay sharp; the strips share positions, so the solid has no cracks.
  const ring = (pts, seg, hex, kind) => {
    const pos = [], nor = [], idx = [];
    for (let e = 0; e + 1 < pts.length; e++) {
      const [r0, y0] = pts[e], [r1, y1] = pts[e + 1];
      let nr = y1 - y0, ny = r0 - r1;
      const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
      const b = pos.length / 3;
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        pos.push(r0 * c, y0, r0 * s, r1 * c, y1, r1 * s);
        nor.push(nr * c, ny, nr * s, nr * c, ny, nr * s);
      }
      for (let i = 0; i < seg; i++) { const v = b + i * 2; idx.push(v, v + 1, v + 3, v, v + 3, v + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return add(g, hex, kind);
  };
  // annulus band: solid ring between radii ri..ro and heights y0..y1
  const band = (ri, ro, y0, y1, seg, hex, kind) => ring([[ri, y1], [ri, y0], [ro, y0], [ro, y1], [ri, y1]], seg, hex, kind);
  // square steel member between two points, lengthened by half its width at each end so joints close
  const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion();
  const member = (a, b, w, hex, kind, d = w) => {
    A.set(...a); B.set(...b); D.subVectors(B, A); const L = D.length(); D.normalize();
    const g = new THREE.BoxGeometry(w, L + w, d);
    Q.setFromUnitVectors(up, D);
    g.applyQuaternion(Q);
    return add(at(g, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2), hex, kind);
  };
  const box = (x0, x1, y0, y1, z0, z1, hex, kind) =>
    add(at(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hex, kind);

  const WHITE = '#EDEBE4', TRIM = '#F4F2EC', BLOCK = '#B89A88', COPING = '#D9D6CE', ROOF = '#8D8A84';
  const GOLD = '#C29A3E', DECK = '#A7A49C', STAIR = '#DAD7CE', GLOBE = '#F2F0EA', DARK = '#3A3632';

  // ---- Base: split-face block drum with a metal coping, a flat roof inside a parapet
  const H0 = 4.88;   // roof / top of wall (+16'-0")
  ring([[0, YB], [R, YB], [R, H0 - 0.15], [R - 0.3, H0 - 0.15], [R - 0.3, H0 - 0.55], [0, H0 - 0.55]], 48, BLOCK, K.BLOCK);
  band(R - 0.34, R + 0.06, H0 - 0.16, H0, 48, COPING, K.PLAIN);              // coping sits on the wall top
  add(at(new THREE.CylinderGeometry(R - 0.29, R - 0.29, 0.1, 48), 0, H0 - 0.5, 0), ROOF, K.PLAIN);   // roof membrane on the deck
  // east door (faces the service alley): storefront set into the wall, navy awning over it
  const DX = R - 0.12;
  box(DX - 0.1, R + 0.06, 0, 2.5, -1.25, 1.25, DARK, K.PLAIN);              // bronze frame
  box(DX, R + 0.09, 0.08, 2.4, -1.15, -0.03, '#4D5A63', K.GLASS);            // two glass leaves
  box(DX, R + 0.09, 0.08, 2.4, 0.03, 1.15, '#4D5A63', K.GLASS);
  {
    // straight sloped awning 6.3 m wide just under the coping (elevation drawing, 2017 photo). Its inner edge meets the
    // curved wall at the two ends (x 6.70 at z +-3.15); in the middle that edge is buried in the block.
    const g = new THREE.BoxGeometry(1.78, 0.12, 6.3);
    g.rotateZ(-0.32);
    add(at(g, 7.55, 4.07, 0), '#26355A', K.PLAIN);
    box(8.36, 8.42, 3.5, 3.84, -3.15, 3.15, '#26355A', K.PLAIN);              // front valance hanging from the lip
    for (const s of [-1, 1]) member([Math.sqrt(R * R - 2.6 * 2.6) - 0.05, 3.2, s * 2.6], [8.25, 3.74, s * 2.6], 0.05, DARK, K.PLAIN);   // struts under it
  }
  // floodlights on the parapet aimed at the drum, and bare flagpoles on the roof
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) / 4) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    box(c * (R - 0.15) - 0.2, c * (R - 0.15) + 0.2, H0, H0 + 0.32, s * (R - 0.15) - 0.2, s * (R - 0.15) + 0.2, DARK, K.PLAIN);
    box(c * (R - 0.15) - 0.15, c * (R - 0.15) + 0.15, H0 + 0.32, H0 + 0.36, s * (R - 0.15) - 0.15, s * (R - 0.15) + 0.15, '#FFF2D6', K.LAMP);
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.25) / 8) * Math.PI * 2, x = Math.cos(a) * 6.4, z = Math.sin(a) * 6.4;
    add(at(new THREE.CylinderGeometry(0.035, 0.05, 6.2, 6), x, H0 - 0.45 + 3.1, z), '#C9C9C4', K.PLAIN);
    add(at(new THREE.SphereGeometry(0.08, 6, 4), x, H0 - 0.45 + 6.22, z), GOLD, K.PLAIN);
  }

  // ---- Fluted white drum on the roof (OSM tower part, about 6 m across)
  const HD = 11.0;
  ring([[0, H0 - 0.5], [2.9, H0 - 0.5], [2.9, HD - 0.3], [3.0, HD - 0.3], [3.0, HD], [0, HD]], 48, WHITE, K.DRUM);

  // ---- Square lattice with a switchback stair; the core runs on up through the bands to carry the flame
  const LV = [HD, 14.33, 17.67, 21.0, 24.8, 27.5, 29.7, 31.9];   // strut levels (stair landings on the first six)
  const hwAt = (y) => (y >= 21 ? 1.85 : 1.95 - ((y - HD) / (21 - HD)) * 0.1);
  const SW = 0.26, BW = 0.14;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    member([sx * hwAt(HD), HD - 0.3, sz * hwAt(HD)], [sx * hwAt(21), 21, sz * hwAt(21)], SW, WHITE, K.STEEL);
    member([sx * 1.85, 21, sz * 1.85], [sx * 1.85, 31.9, sz * 1.85], SW, WHITE, K.STEEL);
  }
  for (let i = 0; i < LV.length; i++) {
    const y = LV[i], h = hwAt(y);
    for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) {
      member([ax * h, y, az * h], [bx * h, y, bz * h], 0.2, WHITE, K.STEEL);
      if (i + 1 < LV.length) {   // X brace on this face up to the next level
        const y2 = LV[i + 1], h2 = hwAt(y2);
        member([ax * h, y, az * h], [bx * h2, y2, bz * h2], BW, WHITE, K.STEEL);
        member([bx * h, y, bz * h], [ax * h2, y2, az * h2], BW, WHITE, K.STEEL);
      }
    }
  }
  for (let i = 0; i < 5; i++) {   // two flights per level, turning on a mid landing at the X-brace crossing
    const y0 = LV[i], y1 = LV[i + 1], ym = (y0 + y1) / 2;
    member([-1.3, y0 + 0.08, -0.5], [1.3, ym + 0.08, -0.5], 0.15, STAIR, K.STEEL, 0.9);
    member([1.3, ym + 0.08, 0.5], [-1.3, y1 + 0.08, 0.5], 0.15, STAIR, K.STEEL, 0.9);
    box(1.25, hwAt(ym) + 0.1, ym, ym + 0.14, -1.0, 1.0, STAIR, K.STEEL);
    box(-hwAt(y1) - 0.1, -1.25, y1, y1 + 0.14, -1.0, 1.0, STAIR, K.STEEL);
  }
  box(-hwAt(HD), -1.25, HD, HD + 0.14, -1.0, 1.0, STAIR, K.STEEL);   // bottom landing on the drum top

  // ---- Bands and open cages (maintenance platform +66'-1" up to the observation deck +90'-3")
  // bands about 18 ft across (drawing); at 2.82 they still wrap the lattice leg corners (1.85 * sqrt 2 + 0.18)
  const RBD = 2.82;
  ring([[1.95, 20.3], [1.95, 19.95], [2.1, 19.6], [RBD, 20.3], [1.95, 20.3]], 48, WHITE, K.STEEL);   // flared skirt under band A
  band(1.95, RBD, 20.3, 21.0, 48, TRIM, K.STEEL);
  band(1.95, RBD, 23.6, 24.8, 48, TRIM, K.STEEL);
  band(1.95, RBD, 26.4, 27.5, 48, TRIM, K.STEEL);
  for (const [y0, y1] of [[21.0, 23.6], [24.8, 26.4]]) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, r = 2.7;
      member([Math.cos(a) * r, y0 - 0.05, Math.sin(a) * r], [Math.cos(a) * r, y1 + 0.05, Math.sin(a) * r], 0.12, WHITE, K.STEEL);
    }
    add(new THREE.TorusGeometry(2.7, 0.05, 5, 48).rotateX(Math.PI / 2).translate(0, y0 + 1.05, 0), WHITE, K.STEEL);   // guard rail
  }

  // ---- The bowl: observation deck floor, open ribs flaring from the deck edge to the rim, rings, globe lights on the rim
  const RB0 = 3.45, RB1 = 4.7, YB0 = 27.45, YB1 = 31.45;
  band(2.0, RB0 + 0.06, YB0 - 0.15, YB0 + 0.1, 64, DECK, K.PLAIN);   // deck plate: covers band C's top, carries the rib feet
  for (let i = 0; i < 24; i++) {                                     // deck guard rail just inside the rib feet
    const a = ((i + 0.5) / 24) * Math.PI * 2, r = RB0 - 0.12;
    add(at(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 5), Math.cos(a) * r, YB0 + 0.6, Math.sin(a) * r), WHITE, K.STEEL);
  }
  add(new THREE.TorusGeometry(RB0 - 0.12, 0.04, 4, 48).rotateX(Math.PI / 2).translate(0, YB0 + 1.15, 0), WHITE, K.STEEL);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const g = new THREE.BoxGeometry(0.2, Math.hypot(RB1 - RB0, YB1 - YB0) + 0.1, 0.1);
    g.rotateZ(-Math.atan2(RB1 - RB0, YB1 - YB0)).rotateY(-a);   // lean outward, then turn to its bearing
    add(at(g, c * (RB0 + RB1) / 2, (YB0 + YB1) / 2, s * (RB0 + RB1) / 2), WHITE, K.RIB);
  }
  add(new THREE.TorusGeometry(RB0 + 0.02, 0.09, 6, 64).rotateX(Math.PI / 2).translate(0, YB0 + 0.08, 0), WHITE, K.STEEL);
  add(new THREE.TorusGeometry(RB0 + (RB1 - RB0) * 0.5, 0.07, 6, 64).rotateX(Math.PI / 2).translate(0, (YB0 + YB1) / 2, 0), WHITE, K.RIB);
  band(RB1 - 0.18, RB1 + 0.12, YB1 - 0.2, YB1 + 0.15, 64, TRIM, K.STEEL);   // rim band over the rib tops
  const YR = YB1 + 0.15;
  for (let i = 0; i < 32; i++) {
    const a = ((i + 0.5) / 32) * Math.PI * 2, x = Math.cos(a) * RB1, z = Math.sin(a) * RB1;
    add(at(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 5), x, YR + 0.23, z), WHITE, K.STEEL);
    add(at(new THREE.SphereGeometry(0.17, 8, 6), x, YR + 0.62, z), GLOBE, K.LAMP);
  }
  add(new THREE.TorusGeometry(RB1, 0.035, 4, 64).rotateX(Math.PI / 2).translate(0, YR + 0.36, 0), WHITE, K.STEEL);   // rim rail

  // ---- The flame: gold sheet metal tongues on a plate atop the lattice core, wide face to the Connector (north-south)
  // flame dish 18'-10" across (drawing) resting on the lattice top, a low cone with a flat top
  ring([[0, 31.7], [2.85, 31.7], [2.85, 31.95], [1.9, 32.25], [0, 32.25]], 48, DECK, K.PLAIN);
  const flame = [];
  flame.push(add(new THREE.SphereGeometry(1, 16, 8).scale(1.5, 1.4, 2.3).translate(0, 33.1, 0), GOLD, K.FLAME));
  // Billowing tongues (photos 2006 and 2010): one bulky mass about 5.5 m wide seen from the Connector, 3 m deep, every
  // lobe swept the same way with an S-curve, the tallest just off centre. Each is a lathe teardrop, flattened in x,
  // bent along its height; the lower part of each is buried in the bulb so they read as one body.
  const TONGUES = [   // [x, z, height, width, lean x, lean z]
    [0.1, -0.3, 5.45, 1.35, 0.1, 0.9],
    [-0.1, 0.9, 4.6, 1.25, -0.1, 1.1],
    [0.0, -1.4, 4.2, 1.1, 0.0, 0.7],
    [0.0, 1.75, 3.2, 0.9, 0.1, 1.2],
    [0.6, 0.2, 4.0, 1.0, 0.4, 0.6],
    [-0.6, -0.2, 4.3, 1.0, -0.4, 0.7],
    [0.4, -1.9, 2.8, 0.8, 0.2, 0.5],
  ];
  for (const [tx, tz, h, w, lx, lz] of TONGUES) {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;   // widest at 40 % of the height, pointed tip
      pts.push(new THREE.Vector2(w * Math.pow(Math.max(Math.sin(Math.PI * Math.pow(t, 0.75)), 0), 0.9), t * h));
    }
    const g = new THREE.LatheGeometry(pts, 12), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / h, bend = t * t, wig = Math.sin(t * Math.PI * 1.6) * 0.25;
      p.setXYZ(i, p.getX(i) * 0.65 + lx * bend + tx, p.getY(i) + 32.15, p.getZ(i) + lz * bend + wig + tz);
    }
    g.computeVertexNormals();
    flame.push(add(g, GOLD, K.FLAME));
  }
  const fb = new THREE.Box3(), tb = new THREE.Box3();   // flame footprint for its collider
  for (const g of flame) { g.computeBoundingBox(); fb.union(tb.copy(g.boundingBox)); }

  // ---- Merge into one mesh
  const geo = ctx.utils.mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  geo.computeBoundingSphere();
  const mat = look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute float aK; varying float vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: 'varying float vK; uniform vec3 uC;',
    fragmentMain: /* glsl */ `
      int k = int(vK + 0.5);
      vec3 lp = vWorld - uC;
      float ang = atan(lp.z, lp.x);
      albedo = vColor;
      if (k == 1) {                                   // globe lamps and flood lenses
        emissive += vec3(1.0, 0.9, 0.72) * 2.4 * uNight;
      } else if (k == 2) {                            // gold sheet metal flame: hammered, bright rims, lit and flickering at night
        vec3 V = normalize(vWorld - uCamPos);
        float fr = pow(1.0 - abs(dot(V, n)), 2.0);
        albedo = vColor * (0.78 + 0.3 * vnoise(lp.xy * 2.3 + lp.z * 1.7)) * (0.85 + 0.45 * fr);
        float t = clamp((lp.y - 31.8) / 5.8, 0.0, 1.0);
        float fl = vnoise(vec2(lp.y * 1.3 - uTime * 2.6, ang * 1.5 + uTime * 0.7));
        vec3 hot = mix(vec3(1.0, 0.72, 0.28), vec3(1.0, 0.45, 0.12), t);
        emissive += hot * (0.5 + 0.4 * fl) * (1.1 - 0.4 * t) * uNight;
      } else if (k == 3) {                            // fluted drum: 72 flutes, floodlit from the parapet at night
        float f = abs(fract(ang * 72.0 / 6.28318) - 0.5) * 2.0;
        albedo *= 0.9 + 0.1 * smoothstep(0.2, 0.8, f);
        emissive += vColor * uNight * 0.4 * smoothstep(12.0, 5.0, lp.y) * step(2.85, length(lp.xz));
      } else if (k == 4 || k == 7) {                  // white steel: weathered streaks; floods fade up the lattice, flame glow in the bowl
        albedo *= 0.93 + 0.07 * vnoise(vec2(ang * 6.0, lp.y * 0.4));
        emissive += vColor * uNight * 0.22 * smoothstep(22.0, 11.0, lp.y);
        if (k == 7) emissive += vec3(1.0, 0.68, 0.32) * uNight * 0.3 * smoothstep(28.0, 31.5, lp.y);
      } else if (k == 5) {                            // split-face block: 20 cm courses, 40 cm units in running bond
        float rr = length(lp.xz);
        float c = floor(lp.y / 0.2);
        float u = ang * rr / 0.4 + 0.5 * mod(c, 2.0);
        vec2 cell = vec2(floor(u), c);
        albedo *= 0.86 + 0.2 * hash2(cell) + 0.08 * vnoise(lp.xy * 9.0 + lp.z * 7.0);
        float ay = max(fwidth(lp.y), 1e-4), au = max(fwidth(u), 1e-4);
        float joint = max(1.0 - smoothstep(0.0, ay * 1.5, min(fract(lp.y / 0.2), 1.0 - fract(lp.y / 0.2)) * 0.2 - 0.006),
                          1.0 - smoothstep(0.0, au * 1.5, min(fract(u), 1.0 - fract(u)) - 0.015));
        albedo = mix(albedo, vec3(0.42, 0.36, 0.31), joint * 0.6 * step(n.y, 0.5));
        float door = smoothstep(4.0, 1.0, length(vec2(lp.z, lp.y - 2.4))) * step(0.0, lp.x);
        emissive += vec3(1.0, 0.82, 0.55) * 0.25 * door * uNight;     // the awning light pool
      } else if (k == 6) {                            // storefront glass: sky sheen by day, warm lobby at night
        albedo = vColor * (0.9 + 0.2 * smoothstep(0.0, 2.4, lp.y - 0.0));
        emissive += vec3(1.0, 0.85, 0.6) * 0.55 * uNight;
      }`,
    uniforms: { uC: { value: new THREE.Vector3(CX, P, CZ) } },
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'olympic_cauldron';
  mesh.position.set(CX, P, CZ);
  mesh.updateMatrix();
  mesh.matrixAutoUpdate = false;
  const group = new THREE.Group();
  group.add(mesh);
  ctx.castShadow(group);

  // ---- Colliders: walkable base roof, the drum / lattice column, the bowl (rim walkable), the flame
  const c = ctx.collide;
  // Base roof membrane inside a 0.45 m parapet; the tower column; the observation deck (walkable, bounded by its rail);
  // the open bowl from the rail out to the rim (a wall, not a floor); the lattice above the deck; the flame dish
  // (walkable) and the flame itself.
  const circ = (r, n) => {
    const a = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; a[i * 2] = CX + Math.cos(t) * r; a[i * 2 + 1] = CZ + Math.sin(t) * r; }
    return a;
  };
  c.addCircle(CX, CZ, R - 0.3, { top: P + H0 - 0.45, bottom: P + YB, id: 'olympic_cauldron:base' }, 24);
  c.addPolygon(circ(R + 0.06, 24), { holes: [circ(R - 0.34, 24)], top: P + H0, bottom: P + YB, id: 'olympic_cauldron:parapet' });
  c.addCircle(CX, CZ, 3.0, { top: P + YB0, bottom: P + H0 - 0.5, id: 'olympic_cauldron:tower', walkable: false }, 12);
  c.addCircle(CX, CZ, RB0 + 0.05, { top: P + YB0 + 0.1, bottom: P + 26.4, id: 'olympic_cauldron:deck' }, 24);
  c.addPolygon(circ(RB1 + 0.15, 32), { holes: [circ(RB0 - 0.15, 32)], top: P + YR + 0.85, bottom: P + YB0 + 0.1,
    id: 'olympic_cauldron:bowl', walkable: false });
  c.addBox(CX, CZ, 1.98, 1.98, 0, { top: P + 31.7, bottom: P + YB0 + 0.1, id: 'olympic_cauldron:core', walkable: false });
  c.addCircle(CX, CZ, 2.87, { top: P + 32.25, bottom: P + 31.7, id: 'olympic_cauldron:dish' }, 20);
  c.addBox(CX + (fb.min.x + fb.max.x) / 2, CZ + (fb.min.z + fb.max.z) / 2, (fb.max.x - fb.min.x) / 2, (fb.max.z - fb.min.z) / 2, 0,
    { top: P + fb.max.y, bottom: P + 32.25, id: 'olympic_cauldron:flame', walkable: false });
  const tl = new Float32Array(32);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; tl[i * 2] = CX + Math.cos(a) * (R + 0.8); tl[i * 2 + 1] = CZ + Math.sin(a) * (R + 0.8); }
  ctx.treeless.push(tl);
  return group;
}
