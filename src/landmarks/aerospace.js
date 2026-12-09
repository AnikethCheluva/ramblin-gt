// Montgomery Knight Building (OSM w42831079), the main building of the Daniel Guggenheim School of Aerospace
// Engineering: 1968 "SST2" of the Space Science and Technology Center, brick Brutalism by John W. Cherry.
// Built from the OSM footprint and the photos in the research notes (Commons "Montgomery_Knight_Building.jpg",
// "...front_entrance.jpg"):
// - a 4-storey north block on Ferst Dr: blank orange-red brick, one tall cream-framed window strip over a thick
//   cast-concrete canopy on two cream posts, and a dark glass storefront;
// - the long main bar behind it: a brick base with a concrete ledge, then three floors of sawtooth bays (a narrow
//   window strip and a broad cream precast face each, under its own dark metal cap), held between brick end walls;
// - the low west wing, the connectors to ESM and Guggenheim, and a brick plant yard with a steel vehicle gate.
// Out front, on a new paved forecourt west of the entrance, four Yellow Jacket Space Program liquid rockets stand on
// white lattice launch rails, at real size and in their real liveries, each with a plaque. The rockets module flies
// them (see ctx.anchors.yjspRockets at the end of build).
// Two draw calls: the building and the display (casts shadow), and the forecourt paving. Same material.

export const meta = {
  key: 'aerospace',
  name: 'Montgomery Knight Building',
  osmIds: ['w42831079'],
  anchor: [119.5, 303],
  facts: [
    'Main building of the Guggenheim School of Aerospace Engineering',
    'Built 1968 for the NASA-funded Space Science and Technology Center',
    'Wind tunnel, structures lab and machine shop inside',
    'Out front: Yellow Jacket Space Program liquid rockets',
  ],
};

// ------------------------------------------------------------------ the rockets on display
// Sizes and flights from the team's pages (yjsp-gt.squarespace.com/darcy, /kerolox) and the GT news story on
// GoldiLOX. h0/h1 in livery layers are fractions of the length from the aft end; `sl` slants a band edge around the
// body (Felicette's diagonal cuts). Labels: plain lettering. mode 0 = upright letters (one row, or a stacked
// column), mode 1 = sideways, reading top to bottom; y = centre height (fraction of length), w = width across (m).
const ROCKETS = [
  { id: 'goldilox', name: 'GoldiLOX', x: 115.55, len: 5.49, diam: 0.203, nose: 0.95, massKg: null, propellant: 'kerolox',
    thrustN: 4000, burnS: null, apogeeM: 1500, flew: '6 Jan 2023, Mojave Desert',
    plaque: ['Subscale KeroLOX rocket, first flight', '6 Jan 2023, Mojave Desert', '5.5 m tall, 203 mm wide', 'YJ-1S engine: 900 lbf, LOX / kerosene', 'Apogee about 1.5 km (5,000 ft)'],
    fin: [0.52, 0.2, 0.21, 0.26], finCol: '#8E9399', base: '#D6D8DA',
    layers: [[0.2, 0.38, '#1A2238'], [0.38, 0.47, '#EDEDEA'], [0.47, 0.565, '#1A2238'], [0.565, 0.665, '#EDEDEA'], [0.665, 1, '#1A2238'],
      [0.827, 1, '#3B3E44'], [0.839, 0.846, '#EDEDEA'], [0.853, 0.86, '#EDEDEA']],
    labels: [['PROGRAM', 1, 0.29, 0.13, '#E3D49A'], ['SPACE', 1, 0.425, 0.12, '#1A2238'], ['JACKET', 1, 0.5175, 0.12, '#D6E6F5'],
      ['YELLOW', 1, 0.615, 0.12, '#1A2238'], ['YJSP', 0, 0.78, 0.19, '#EDEDEA']] },
  { id: 'darcy2', name: 'Darcy II', x: 112.95, len: 3.5, diam: 0.102, nose: 0.6, massKg: 25.6, propellant: 'n2o_ipa',
    thrustN: 2000, burnS: 12, apogeeM: 9200, flew: '16 Dec 2023, Mojave Desert',
    plaque: ['Record flight 16 Dec 2023', '3.5 m tall, 102 mm wide, 25.6 kg', '450 lbf for 12 s: nitrous oxide / IPA', 'Apogee 9.2 km (30,187 ft): a collegiate', 'liquid-rocket record at the time'],
    fin: [0.3, 0.1, 0.12, 0.15], finCol: '#8E9399', base: '#F2F2EE',
    layers: [[0, 0.12, '#151515'], [0.829, 1, '#A9ADB2']],
    labels: [['DARCY II', 0, 0.62, 0.075, '#151515'], ['YJSP', 1, 0.42, 0.07, '#151515']] },
  { id: 'vespula', name: 'Vespula', x: 110.35, len: 7.0, diam: 0.254, nose: 1.15, massKg: null, propellant: 'kerolox',
    thrustN: 11100, burnS: null, apogeeM: 17250, flew: '11 Apr 2026', carbon: true,
    plaque: ['KeroLOX rocket, flew 11 Apr 2026', '7.0 m tall, 254 mm wide', 'Prometheus engine: 2,500 lbf, LOX / kerosene', 'Apogee 17.25 km (56,590 ft ASL): a', 'collegiate liquid-rocket record at the time'],
    fin: [0.62, 0.22, 0.28, 0.3], finCol: '#1C1D20', base: '#1E1F22',
    layers: [[0.06, 0.1, '#9CA3AA'], [0.37, 0.42, '#9CA3AA'], [0.6, 0.64, '#9CA3AA'], [0.826, 0.836, '#2FAE4A'], [0.836, 1, '#17181A']],
    labels: [['YJSP', 1, 0.72, 0.18, '#F2F2EE']] },
  { id: 'felicette', name: 'Felicette', x: 107.75, len: 6.1, diam: 0.203, nose: 1.3, massKg: 177, propellant: 'n2o_ipa',
    thrustN: 8000, burnS: 23, apogeeM: 14400, flew: '15 May 2026, Black Rock Desert',
    plaque: ['Flew 15 May 2026, Black Rock Desert', '6.1 m tall, 203 mm wide, 177 kg', '1,800 lbf for 23 s: nitrous oxide / IPA', 'Apogee 14.4 km (47,366 ft)', 'above the playa (AGL)'],
    fin: [0.6, 0.22, 0.25, 0.3], finCol: '#1C1C1E', base: '#F4F4F1',
    layers: [[0.64, 0.75, '#E2B33C', 0.045], [0, 0.17, '#1C1C1E', 0.03], [0.787, 1, '#1C1C1E']],
    labels: [['YJSP', 0, 0.6, 0.17, '#1C1C1E'], ['FELICETTE', 0, 0.47, 0.15, '#1C1C1E']] },
];
const ZR = 262.75;   // rocket axes stand on this line, facing Ferst Dr (north)
// The rockets stand east of x 107 so the plant yard's vehicle gate (x 103.5-106.7) keeps a clear way to the street.

// Surface kinds (aK.x); aK.yz = (s along the face, t = height above the floor) unless noted, aK.w = q.
const BRICK = 0, GLZ = 1, FINWALL = 2, FIN = 3, ROOF = 4, GLASS = 5, PLAIN = 6, STRIP = 7, LOUVER = 8, MECH = 9,
  ROCKET = 10, RFIN = 11, LAMP = 12, DECAL = 13, PAVE = 14;
// Brick features (q): 1 punched windows on every floor, 2 clerestory band, 3 one small window, 4 door.

// Main bar: sawtooth bays every 2 m on its long sides, between the base ledge and the roof.
const ZF = 276.0, LEDGE = 4.65, EAVE = 14.5, TOP = 15.2, FB_TOP = 12.6, FLOOR_H = 3.3;
// Sawtooth bays on the fin wall: depth out of the wall, and where the apex sits along the 2 m bay (glass face length).
const BAY_D = 0.9, BAY_A = 0.6, BAY_GL = Math.hypot(BAY_D, BAY_A);

export async function build(ctx) {
  const { THREE } = ctx;
  const L = (h) => { const c = ctx.look.lin(h); return [c.r, c.g, c.b]; };
  const W = [1, 1, 1];
  const col = {
    conc: L('#B8B0A3'), cream: L('#DAD6CE'), fin: L('#C8C2B6'), roof: L('#8F8E88'), mech: L('#9EA2A3'),
    steel: L('#3A3C40'), rail: L('#E4E4E0'), lamp: L('#F4E3B8'), navy: L('#0F2740'), sign: L('#5C6166'), dark: L('#26282C'),
    yellow: L('#E2B21E'),
  };
  // ground floor = the entrance landing, 4 cm above the forecourt paving (6 cm over the ground) at its highest corner
  let hMax = -Infinity;
  for (let i = 0; i <= 12; i++) for (let j = 0; j <= 3; j++) hMax = Math.max(hMax, ctx.heightAt(117.85 + 0.4 * i, 263.6 + 0.3 * j));
  const P = hMax + 0.1;
  const gy = (x, z) => ctx.heightAt(x, z) - P;            // local ground height
  const ringOf = (r) => new Float32Array([r[0], r[2], r[1], r[2], r[1], r[3], r[0], r[3]]);
  const LOW = ctx.terrain.ringStats(ringOf([97, 134, 260, 343])).min - P - 0.6;   // walls run below the lowest grade

  const G = builder();
  const brick = (q = 0) => ({ k: BRICK, c: W, q });
  const plain = (c) => ({ k: PLAIN, c });
  const roofTop = { k: ROOF, c: col.roof };

  // ---------------------------------------------------------------- north block on Ferst Dr
  const FB = [111.9, 127.7, 267.15, 274.5];
  G.box(FB, LOW, FB_TOP, brick(), roofTop, 's');
  for (const r of [[111.8, 127.8, 267.05, 267.4], [111.8, 112.15, 267.4, 274.5], [127.45, 127.8, 267.4, 274.5]])
    G.box(r, FB_TOP, FB_TOP + 0.35, plain(col.conc), plain(col.conc), '', plain(col.conc));   // parapet coping
  G.box([114, 116.6, 269.2, 271.6], FB_TOP, FB_TOP + 1.3, { k: MECH, c: col.mech }, plain(col.mech));   // rooftop unit
  // window strip over the canopy: cream frame 4 cm proud of the brick
  G.box([118.3, 121.7, 267.11, 267.15], 4.4, 11.6, { ...plain(col.cream), n: { k: STRIP } }, plain(col.cream), 's');
  // entrance: glass vestibule, cream posts, the thick concrete canopy with lights in its soffit, a landing
  G.box([117.85, 122.65, 264.5, 267.15], LOW, 3.55, { k: GLASS, c: W, n: { q: 1 } }, null, 's');
  for (const x of [117.45, 122.65]) G.box([x, x + 0.4, 264.35, 264.75], LOW, 3.55, plain(col.cream));
  G.box([116.4, 124.1, 262.6, 267.15], 3.55, 4.4, plain(col.conc), plain(col.conc), 's', plain(col.conc));
  G.box([118.2, 122.3, 263.3, 263.5], 3.5, 3.55, { k: LAMP, c: col.lamp }, null, '', { k: LAMP, c: col.lamp });
  G.box([117.85, 122.65, 263.6, 264.5], LOW, 0, plain(col.conc), plain(col.conc), 's');

  // ---------------------------------------------------------------- main bar
  const MB = [111.5, 127.7, 274.5, 339.5];
  G.box(MB, LOW, 4.3, { ...brick(), s: { q: 4 } }, null);                             // brick base (door on the south end)
  G.box([111.4, 127.8, 274.5, 339.6], 4.3, LEDGE, plain(col.conc), plain(col.conc), '', plain(col.conc));   // concrete ledge
  G.box([112.5, 126.7, 275.2, 338.8], LEDGE, TOP, { k: FINWALL, c: W }, roofTop, 'ns');      // window wall and the roof
  G.box([111.5, 127.7, 274.5, 275.2], LEDGE, TOP, { ...brick(), n: { q: 3 } }, null);        // brick end walls
  G.box([111.5, 127.7, 338.8, 339.5], LEDGE, TOP, brick(), null);
  for (const z of [274.5, 338.8]) G.box([111.45, 127.75, z - 0.05, z + 0.75], TOP, TOP + 0.25, plain(col.conc), plain(col.conc), '', plain(col.conc));
  G.box([115.5, 123.5, 296, 312], TOP, TOP + 2.6, { k: MECH, c: col.mech }, plain(col.mech));   // penthouse
  G.box([116.5, 119, 322, 325], TOP, TOP + 1.2, { k: MECH, c: col.mech }, plain(col.mech));
  // connectors: to ESM (it runs into ESM's wall) and to Guggenheim (into its west wall)
  const E1 = [126.7, 133.9, 297.2, 303.5], E2 = [126.7, 130.4, 331.1, 342.6];
  G.box(E1, LOW, TOP - 0.05, brick(1), roofTop, 'w');
  G.box(E2, LOW, TOP - 0.05, brick(1), roofTop);
  // west wing: one tall storey (labs), clerestory band, roof at the ledge
  const WW = [97.05, 111.5, 302.9, 313.8];
  G.box(WW, LOW, 4.3, brick(2), null, 'e');
  G.box([96.95, 111.4, 302.8, 313.9], 4.3, LEDGE, plain(col.conc), roofTop, 'e', plain(col.conc));
  // sawtooth bays: every 2 m bay of the window wall stands out as a shallow prism from the ledge to the roof, a narrow
  // glazed face toward the north and a broad cream precast face toward the south, each bay under its own dark metal
  // cap, so the roofline is serrated (Commons "Montgomery_Knight_Building.jpg"). West side all along, east side
  // between the two connectors.
  const CAP = TOP - 0.3;
  const bay = (xw, side, z0) => {
    const xa = xw + side * BAY_D, za = z0 + BAY_A, z1 = z0 + 2;
    // wall() faces outward to the left of its direction of travel (seen from above), so the order flips per side
    const face = (ax, az, bx, bz, y0, y1, c, k) => (side < 0 ? G.wall(ax, az, bx, bz, y0, y1, c, k) : G.wall(bx, bz, ax, az, y0, y1, c, k));
    face(xa, za, xw, z0, LEDGE, CAP, W, GLZ);
    face(xw, z1, xa, za, LEDGE, CAP, col.fin, FIN);
    face(xa, za, xw, z0, CAP, TOP, col.steel, PLAIN);
    face(xw, z1, xa, za, CAP, TOP, col.steel, PLAIN);
    const t = [G.v([xw, TOP, z0], [0, 1, 0], col.steel, PLAIN, 0, 0, 0), G.v([xa, TOP, za], [0, 1, 0], col.steel, PLAIN, 0, 0, 0), G.v([xw, TOP, z1], [0, 1, 0], col.steel, PLAIN, 0, 0, 0)];
    G.tri(t[0], t[1], t[2], [0, 1, 0]);
  };
  for (let i = 0; i < 31; i++) bay(112.5, -1, ZF + 2 * i);
  for (let z = 304; z <= 328; z += 2) bay(126.7, 1, z);
  // south door landing
  G.box([114.6, 116.8, 339.5, 340.9], LOW, 0, plain(col.conc), plain(col.conc), 'n');

  // ---------------------------------------------------------------- plant yard west of the entrance
  // Brick bays between cream pilasters under a thick cream coping; the west bay is a dark steel vehicle gate down to
  // the paving, with a yellow notice on it (Commons "Montgomery_Knight_Building.jpg").
  const YD = [103.0, 111.9, 265.0, 270.5];
  const yTop = ctx.terrain.ringStats(ringOf(YD)).max - P + 3.3;
  G.box(YD, LOW, yTop, brick(), null);
  G.box([102.9, 111.9, 264.8, 270.6], yTop, yTop + 0.55, plain(col.cream), plain(col.cream), '', plain(col.cream));
  for (const x of [103.0, 106.7, 109.05, 111.4]) G.box([x, x + 0.5, 264.85, 265.0], LOW, yTop, plain(col.cream), null, 's');
  G.box([103.5, 106.7, 264.95, 265.0], LOW, yTop - 0.35, { k: LOUVER, c: W, q: 1 }, plain(col.steel), 's');
  { const g = gy(105.1, 264.9);
    G.box([104.85, 105.35, 264.93, 264.95], g + 1.35, g + 1.7, plain(col.yellow), plain(col.yellow), 's', plain(col.yellow)); }
  // YELLOW JACKET SPACE PROGRAM sign on the north block's blank brick, above the rocket towers (atlas region SIGN)
  // (north-facing pictures run from east to west: the viewer's left is +x)
  const sg0 = 8.7, sg1 = 9.27;
  G.box([112.3, 116.3, 267.05, 267.15], sg0, sg1, plain(col.navy), plain(col.navy), 's', plain(col.navy));
  decal(G, [116.3, sg0, 267.03], [112.3, sg1, 267.03], [0, 0, -1], SIGN, 0.8);

  // ---------------------------------------------------------------- the rockets on their launch rails
  const anchors = [];
  ROCKETS.forEach((R, i) => {
    const r = R.diam / 2, x = R.x;
    const tz0 = ZR + Math.max(r + 0.06, (r + R.fin[2]) * Math.SQRT1_2 + 0.06), h = R.len + 0.45;   // rail clears the fins
    const pad = [x - 0.75, x + 0.75, ZR - 0.8, tz0 + 0.55];
    const st = ctx.terrain.ringStats(ringOf(pad)), padTop = st.max - P + 0.12;
    G.box(pad, st.min - P - 0.3, padTop, plain(col.conc), plain(col.conc));
    G.box([x - 0.25, x + 0.25, ZR - 0.25, ZR + 0.25], padTop, padTop + 0.04, plain(col.steel), plain(col.steel));
    const y0 = padTop + 0.04;
    rocketGeo(G, R, i, x, y0, ZR);
    // lattice launch rail behind the rocket, its rail and two rail buttons
    lattice(G, x - 0.2, x + 0.2, tz0, tz0 + 0.4, padTop, padTop + h, col.rail);
    G.beam([x, padTop, tz0 - 0.025], [x, padTop + h, tz0 - 0.025], 0.025, col.steel, PLAIN);
    const btn = { k: RFIN, c: col.steel, q: i };   // the rail buttons belong to the rocket and hide with it
    for (const f of [0.3, 0.7]) G.box([x - 0.02, x + 0.02, ZR + r - 0.01, tz0 - 0.045], y0 + R.len * f, y0 + R.len * f + 0.05, btn, btn, '', btn);
    // uplights and the plaque lectern at the front of the pad
    for (const dx of [-0.5, 0.5]) G.box([x + dx - 0.07, x + dx + 0.07, ZR - 0.6, ZR - 0.46], padTop, padTop + 0.1, plain(col.steel), { k: LAMP, c: col.lamp });
    const lz = ZR - 0.62;
    for (const dx of [-0.32, 0.32]) G.box([x + dx - 0.03, x + dx + 0.03, lz, lz + 0.06], padTop, padTop + 0.6, plain(col.steel));
    G.box([x - 0.42, x + 0.42, lz - 0.02, lz + 0.03], padTop + 0.55, padTop + 0.98, plain(col.steel), plain(col.steel), '', plain(col.steel));
    decal(G, [x + 0.4, padTop + 0.57, lz - 0.04], [x - 0.4, padTop + 0.945, lz - 0.04], [0, 0, -1], PLAQUE(i), 0.6);
    anchors.push({ R, i, y: P + y0, padTop: P + padTop, lz, tz0, pad });
  });

  // grey GT wayfinding monolith by the door
  { const x0 = 116.75, x1 = 117.45, z0 = 262.3, z1 = 262.55, g = Math.min(gy(x0, z0), gy(x1, z1));
    G.box([x0, x1, z0, z1], g - 0.3, g + 1.75, plain(col.sign), plain(col.sign));
    decal(G, [x1 - 0.03, g + 0.95, z0 - 0.02], [x0 + 0.03, g + 1.68, z0 - 0.02], [0, 0, -1], MONO, 0.3); }

  // ---------------------------------------------------------------- forecourt paving, laid over the terrain
  const Gp = builder();
  { const X0 = 103.0, X1 = 124.5, Z0 = 260.5, Z1 = 267.1, NX = 22, NZ = 7, base = [];
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      const x = X0 + ((X1 - X0) * i) / NX, z = Z0 + ((Z1 - Z0) * j) / NZ;
      const edge = i === 0 || i === NX || j === 0 || j === NZ;   // the outer row eases down to the ground: no open lip
      base.push(Gp.v([x, gy(x, z) + (edge ? 0.02 : 0.06), z], [0, 1, 0], W, PAVE, x, z, 0));
    }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
      Gp.tri(base[a], base[b], base[d], [0, 1, 0]); Gp.tri(base[a], base[d], base[c], [0, 1, 0]);
    } }

  // ---------------------------------------------------------------- meshes
  const atlas = makeAtlas(THREE);
  const shown = { value: new THREE.Vector4(1, 1, 1, 1) };
  const mat = makeMaterial(ctx, atlas, shown, 1);
  const group = new THREE.Group();
  const add = (geo, m, name) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.y = P; mesh.updateMatrix(); mesh.matrixAutoUpdate = false; mesh.name = name;
    group.add(mesh);
    return mesh;
  };
  ctx.castShadow(add(G.build(THREE), mat, 'aerospace'), ctx.look.depthMaterial({ ...SHOW_VERTEX, uniforms: { uShown: shown } }));
  add(Gp.build(THREE), mat, 'aerospace:paving');

  // ---------------------------------------------------------------- collision, treeless ground
  const c = ctx.collide, B = P - 3;
  c.addPolygon(ringOf(FB), { top: P + FB_TOP, bottom: B, id: 'aerospace:north' });   // roofs walkable at the membrane
  c.addPolygon(ringOf(MB), { top: P + TOP, bottom: B, id: 'aerospace:bar' });
  c.addPolygon(ringOf([114, 116.6, 269.2, 271.6]), { top: P + FB_TOP + 1.3, bottom: P + FB_TOP, id: 'aerospace:unit' });
  c.addPolygon(ringOf([116.5, 119, 322, 325]), { top: P + TOP + 1.2, bottom: P + TOP, id: 'aerospace:penthouse2' });
  c.addPolygon(ringOf(E1), { top: P + TOP, bottom: B, id: 'aerospace:esm_link' });
  c.addPolygon(ringOf(E2), { top: P + TOP, bottom: B, id: 'aerospace:gug_link' });
  c.addPolygon(ringOf(WW), { top: P + LEDGE, bottom: B, id: 'aerospace:wing' });
  c.addPolygon(ringOf([115.5, 123.5, 296, 312]), { top: P + TOP + 2.6, bottom: P + TOP, id: 'aerospace:penthouse' });
  c.addPolygon(ringOf([117.85, 122.65, 264.5, 267.15]), { top: P + 3.55, bottom: B, id: 'aerospace:vestibule' });
  c.addBox(120.25, 264.875, 3.85, 2.275, 0, { top: P + 4.4, bottom: P + 3.55, id: 'aerospace:canopy' });
  for (const x of [117.65, 122.85]) c.addBox(x, 264.55, 0.2, 0.2, 0, { top: P + 3.55, bottom: B, id: 'aerospace:post', walkable: false });
  c.addPolygon(ringOf([102.9, 111.9, 264.8, 270.6]), { top: P + yTop + 0.55, bottom: B, id: 'aerospace:yard' });
  c.addPolygon(ringOf([112.3, 116.3, 267.03, 267.15]), { top: P + sg1, bottom: P + sg0, id: 'aerospace:sign', walkable: false });
  c.addBox(117.1, 262.425, 0.35, 0.125, 0, { top: P + 1.8, bottom: B, id: 'aerospace:monolith', walkable: false });
  // the rocket with its tower, or (while the rocket is out) the tower alone
  const rocketCollider = (a, full) => {
    const r = a.R.diam / 2, id = `aerospace:rocket_${a.R.id}`;
    const zf = full ? ZR - (r + a.R.fin[2]) * 0.75 : a.tz0, zb = a.tz0 + 0.42;
    c.remove(id);
    c.addBox(a.R.x, (zf + zb) / 2, full ? Math.max(0.3, (r + a.R.fin[2]) * 0.75) : 0.22, (zb - zf) / 2, 0, { top: a.y + a.R.len + 0.4, bottom: a.padTop - 0.2, id, walkable: false });
  };
  for (const a of anchors) {
    rocketCollider(a, true);
    c.addPolygon(ringOf(a.pad), { top: a.padTop, bottom: B, id: `aerospace:pad_${a.R.id}` });
    c.addBox(a.R.x, a.lz + 0.005, 0.42, 0.05, 0, { top: a.padTop + 0.98, bottom: a.padTop - 0.2, id: `aerospace:plaque_${a.R.id}`, walkable: false });
  }
  ctx.treeless.push(
    new Float32Array([117.7, 264.5, 122.8, 264.5, 122.8, 267.2, 127.7, 267.5, 127.7, 297.2, 133.9, 297.2, 133.9, 303.5, 127.7, 303.5,
      127.7, 331.1, 130.4, 331.1, 130.4, 342.6, 126.7, 342.6, 126.7, 341, 111.5, 341, 111.5, 313.9, 96.9, 313.9, 96.9, 302.8, 111.5, 302.8,
      111.5, 274.5, 111.9, 274.5, 111.9, 267.15, 117.7, 267.15]),
    ringOf([102.3, 124.6, 260.4, 270.7]));

  // ---------------------------------------------------------------- anchors for the rockets module
  // ctx.anchors.yjspRockets: one entry per display rocket, east to west (oldest first):
  //   { id ('goldilox' | 'darcy2' | 'vespula' | 'felicette'), name,
  //     x, y, z     world position of the centre of the rocket's aft end, standing on its stand,
  //     yaw         compass heading its lettering faces (0 = north, toward Ferst Dr); the rocket stands upright,
  //     length, diameter (m), massKg (null if unpublished), propellant ('kerolox' | 'n2o_ipa'),
  //     thrustN (average or peak engine thrust), burnS (null if unpublished), flew (text),
//     apogeeM     real flight apogee as the team publishes it (Vespula above sea level, Felicette above ground),
  //     plaque: { x, y, z }   in front of its plaque, where a player stands to read it or take the rocket,
  //     setShown(on)          hide (false) or show the display copy, e.g. while the player has it out,
  //     model()               a new THREE.Mesh of this rocket in its livery, aft-end centre at the origin, nose up
  //                           (+y), lettering toward -z; add it to the scene yourself, dispose its geometry after. }
  ctx.anchors.yjspRockets = anchors.map((an) => { const { R, i, y, lz } = an; return {
    id: R.id, name: R.name, x: R.x, y, z: ZR, yaw: 0, length: R.len, diameter: R.diam, massKg: R.massKg,
    propellant: R.propellant, thrustN: R.thrustN, burnS: R.burnS, apogeeM: R.apogeeM, flew: R.flew,
    plaque: { x: R.x, y: ctx.heightAt(R.x, lz - 0.9), z: lz - 0.9 },
    setShown(on) { shown.value.setComponent(i, on ? 1 : 0); rocketCollider(an, on); },
    model() {
      const g = builder();
      rocketGeo(g, R, i, 0, 0, 0);
      const m = new THREE.Mesh(g.build(THREE), makeMaterial(ctx, atlas, { value: new THREE.Vector4(1, 1, 1, 1) }, 0));
      m.name = `yjsp:${R.id}`;
      return m;
    },
  }; });
  return group;
}

// ------------------------------------------------------------------ geometry
function builder() {
  const P = [], N = [], C = [], K = [], I = [];
  let nv = 0;
  const v = (p, n, c, k, s, t, q) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(c[0], c[1], c[2]); K.push(k, s, t, q); return nv++; };
  // Triangle wound so that its front faces along n.
  const tri = (a, b, c, n) => {
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, wx = P[c * 3] - ax, wy = P[c * 3 + 1] - ay, wz = P[c * 3 + 2] - az;
    if ((uy * wz - uz * wy) * n[0] + (uz * wx - ux * wz) * n[1] + (ux * wy - uy * wx) * n[2] < 0) I.push(a, c, b); else I.push(a, b, c);
  };
  const G = {
    v, tri,
    quad(pts, n, c, k, st, q = 0) {
      const id = pts.map((p, j) => v(p, n, c, k, st[j][0], st[j][1], q));
      tri(id[0], id[1], id[2], n); tri(id[0], id[2], id[3], n);
    },
    // Vertical wall from (x0, z0) to (x1, z1), outward normal (dz, -dx); s runs from the first corner, t = y.
    wall(x0, z0, x1, z1, y0, y1, c, k, q = 0) {
      const l = Math.hypot(x1 - x0, z1 - z0), n = [(z1 - z0) / l, 0, -(x1 - x0) / l];
      G.quad([[x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]], n, c, k, [[0, y0], [l, y0], [l, y1], [0, y1]], q);
    },
    // Axis-aligned box r = [x0, x1, z0, z1]. side = { k, c, q } with optional per-face overrides n / e / s / w;
    // top / bot = { k, c } or null; skip = faces left out ('nesw', hidden against a neighbour).
    // s on the faces: north from the west corner, east from the north, south from the east, west from the south.
    box(r, y0, y1, side, top = null, skip = '', bot = null) {
      const [x0, x1, z0, z1] = r;
      const face = (d, ax, az, bx, bz) => {
        if (skip.includes(d)) return;
        const o = { ...side, ...(side[d] || {}) };
        G.wall(ax, az, bx, bz, y0, y1, o.c, o.k, o.q || 0);
      };
      face('n', x0, z0, x1, z0); face('e', x1, z0, x1, z1); face('s', x1, z1, x0, z1); face('w', x0, z1, x0, z0);
      const flat = (y, f, ny) => G.quad([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, ny, 0], f.c, f.k, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], f.q || 0);
      if (top) flat(y1, top, 1);
      if (bot) flat(y0, bot, -1);
    },
    // Square-section member from a to b (half width r), four sides.
    beam(a, b, r, c, k) {
      const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      const e1 = norm([d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]);
      const e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]];
      const off = (p, x, y) => [p[0] + (e1[0] * x + e2[0] * y) * r, p[1] + (e1[1] * x + e2[1] * y) * r, p[2] + (e1[2] * x + e2[2] * y) * r];
      const sq = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
      for (let i = 0; i < 4; i++) {
        const [x0, y0] = sq[i], [x1, y1] = sq[(i + 1) % 4];
        const n = norm([e1[0] * (x0 + x1) + e2[0] * (y0 + y1), e1[1] * (x0 + x1) + e2[1] * (y0 + y1), e1[2] * (x0 + x1) + e2[2] * (y0 + y1)]);
        G.quad([off(a, x0, y0), off(a, x1, y1), off(b, x1, y1), off(b, x0, y0)], n, c, k, [[0, 0], [0, 0], [0, 0], [0, 0]]);
      }
    },
    build(THREE) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4));
      g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
      g.computeBoundingSphere();
      return g;
    },
    get tris() { return I.length / 3; },
  };
  return G;
}
function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

// Flat picture from the atlas on a vertical face: a = lower-left corner, b = upper-right (as seen from the front).
function decal(G, a, b, n, rect, glow) {
  const [u0, v0, u1, v1] = rect;
  G.quad([[a[0], a[1], a[2]], [b[0], a[1], b[2]], [b[0], b[1], b[2]], [a[0], b[1], a[2]]], n, [1, 1, 1], DECAL, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], glow);
}

// A rocket standing on its aft end at (ox, oy, oz): body tube, tangent-ogive nose, aft closure, four clipped-delta
// fins at 45 degrees to the front. s = angle around the axis from the front (north, -z), t = height above the aft end.
function rocketGeo(G, R, i, ox, oy, oz) {
  const r = R.diam / 2, nl = R.nose, SIDES = 18, W = [1, 1, 1];
  const rho = (r * r + nl * nl) / (2 * r);
  const prof = [[0, r, 0], [R.len - nl, r, 0]];
  for (let j = 1; j <= 9; j++) {
    const x = nl * (1 - j / 9);                       // distance from the tip
    const d = nl - x, rad = Math.max(0, Math.sqrt(rho * rho - d * d) + r - rho);
    prof.push([R.len - x, rad, d / Math.sqrt(rho * rho - d * d)]);
  }
  const rings = prof.map(([y, rad, ny]) => {
    const ids = [], l = Math.hypot(1, ny);
    for (let j = 0; j <= SIDES; j++) {
      const a = -Math.PI + (2 * Math.PI * j) / SIDES, sx = Math.sin(a), sz = -Math.cos(a);
      ids.push(G.v([ox + sx * rad, oy + y, oz + sz * rad], [sx / l, ny / l, sz / l], W, ROCKET, a, y, i));
    }
    return ids;
  });
  for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < SIDES; j++) {
    const a = -Math.PI + (2 * Math.PI * (j + 0.5)) / SIDES, n = [Math.sin(a), 0.2, -Math.cos(a)];
    const p = rings[k], q = rings[k + 1];
    G.tri(p[j], p[j + 1], q[j + 1], n); G.tri(p[j], q[j + 1], q[j], n);
  }
  // aft closure (the engine exit sits inside it)
  const dk = [0.16, 0.16, 0.17], cId = G.v([ox, oy, oz], [0, -1, 0], dk, RFIN, 0, 0, i), ring = [];
  for (let j = 0; j < SIDES; j++) { const a = (2 * Math.PI * j) / SIDES; ring.push(G.v([ox + Math.sin(a) * r, oy, oz - Math.cos(a) * r], [0, -1, 0], dk, RFIN, 0, 0, i)); }
  for (let j = 0; j < SIDES; j++) G.tri(cId, ring[j], ring[(j + 1) % SIDES], [0, -1, 0]);
  // fins: root along the body (embedded 1 cm), leading edge swept back, tip chord parallel to the body
  const [root, tip, span, sweep] = R.fin, th = Math.max(0.004, R.diam * 0.03), fc = linHex(R.finCol);
  for (let f = 0; f < 4; f++) {
    const ph = Math.PI / 4 + (f * Math.PI) / 2, d = [Math.sin(ph), -Math.cos(ph)], e = [Math.cos(ph), Math.sin(ph)];
    const pt = (rr, y, sd) => [ox + d[0] * rr + e[0] * sd * th, oy + y, oz + d[1] * rr + e[1] * sd * th];
    const out = [[r - 0.01, 0.02], [r - 0.01, root], [r + span, root - sweep], [r + span, root - sweep - tip]];
    for (const sd of [1, -1]) G.quad(out.map(([rr, y]) => pt(rr, y, sd)), [e[0] * sd, 0, e[1] * sd], fc, RFIN, [[0, 0], [0, 0], [0, 0], [0, 0]], i);
    for (let k = 1; k < 4; k++) {   // leading edge, tip, trailing edge
      const [ra, ya] = out[k], [rb, yb] = out[(k + 1) % 4];
      const nx = -(yb - ya), ny = rb - ra, l = Math.hypot(nx, ny);   // outward: the outline runs clockwise
      G.quad([pt(ra, ya, 1), pt(rb, yb, 1), pt(rb, yb, -1), pt(ra, ya, -1)], [d[0] * nx / l, ny / l, d[1] * nx / l], fc, RFIN, [[0, 0], [0, 0], [0, 0], [0, 0]], i);
    }
  }
}

// White lattice launch tower: four corner posts, a ring every 0.5 m, alternating diagonals on every side.
function lattice(G, x0, x1, z0, z1, y0, y1, c) {
  const corners = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  for (const [x, z] of corners) G.beam([x, y0, z], [x, y1, z], 0.022, c, PLAIN);
  const n = Math.round((y1 - y0) / 0.5);
  for (let j = 1; j <= n; j++) {
    const ya = y0 + ((y1 - y0) * (j - 1)) / n, yb = y0 + ((y1 - y0) * j) / n;
    for (let s = 0; s < 4; s++) {
      const [ax, az] = corners[s], [bx, bz] = corners[(s + 1) % 4];
      G.beam([ax, yb, az], [bx, yb, bz], 0.012, c, PLAIN);
      if (j % 2) G.beam([ax, ya, az], [bx, yb, bz], 0.009, c, PLAIN); else G.beam([bx, ya, bz], [ax, yb, az], 0.009, c, PLAIN);
    }
  }
}

// sRGB hex -> linear rgb (vertex colours built before any material exists)
function linHex(h) {
  const n = parseInt(h.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
}

// ------------------------------------------------------------------ lettering atlas (plain text, no logos)
// 1024 x 1024 canvas. Rocket labels are white-on-transparent masks (the shader colours them); plaques and signs are
// painted in full colour. Regions are [u0, v0, u1, v1] in texture space (v up).
const AW = 1024;
const pxRect = (x0, y0, x1, y1) => [x0 / AW, 1 - y1 / AW, x1 / AW, 1 - y0 / AW];
const PLAQUE = (i) => pxRect(256 + (i % 2) * 384, 480 + Math.floor(i / 2) * 180, 256 + (i % 2) * 384 + 384, 480 + Math.floor(i / 2) * 180 + 180);
const SIGN = pxRect(256, 860, 1024, 970);
const MONO = pxRect(640, 0, 1024, 400);
const LABEL = new Map();   // text|mode -> pixel rect [x0, y0, x1, y1]

function makeAtlas(THREE) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = AW;
  const g = cv.getContext('2d');
  const FONT = 'Helvetica, Arial, sans-serif';
  g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#FFFFFF';
  // rows: one-line labels (used sideways or upright)
  let row = 0;
  for (const R of ROCKETS) for (const [text, mode] of R.labels) {
    const key = `${text}|${mode}`;
    if (LABEL.has(key)) continue;
    const stacked = mode === 0 && text.length > 4;
    if (stacked) continue;
    g.font = `bold 60px ${FONT}`;
    const w = Math.ceil(g.measureText(text).width) + 12, y = row * 80;
    g.fillText(text, 6 + w / 2, y + 41);
    LABEL.set(key, [6, y + 14, 6 + w, y + 66]);
    row++;
  }
  // stacked columns (upright letters one under another) from y 480
  let colN = 0;
  for (const R of ROCKETS) for (const [text, mode] of R.labels) {
    if (!(mode === 0 && text.length > 4)) continue;
    const x = colN * 80, step = 58;
    g.font = `bold 54px ${FONT}`;
    [...text].forEach((ch, j) => { if (ch !== ' ') g.fillText(ch, x + 40, 484 + step * j + step / 2 + 2); });
    LABEL.set(`${text}|${mode}`, [x + 10, 484, x + 70, 484 + step * text.length]);
    colN++;
  }
  // plaques: navy, gold rule, white text
  ROCKETS.forEach((R, i) => {
    const x = 256 + (i % 2) * 384, y = 480 + Math.floor(i / 2) * 180;
    g.fillStyle = '#0F2740'; g.fillRect(x, y, 384, 180);
    g.fillStyle = '#B3A369'; g.fillRect(x + 6, y + 6, 372, 2); g.fillRect(x + 6, y + 172, 372, 2); g.fillRect(x + 16, y + 54, 160, 3);
    g.textAlign = 'left'; g.fillStyle = '#FFFFFF';
    g.font = `bold 34px ${FONT}`; g.fillText(R.name, x + 16, y + 32, 352);
    g.font = `15px ${FONT}`; g.globalAlpha = 0.8; g.fillText('Yellow Jacket Space Program', x + 190, y + 34, 180); g.globalAlpha = 1;
    g.font = `17px ${FONT}`;
    R.plaque.forEach((line, j) => g.fillText(line, x + 16, y + 76 + j * 21, 352));
  });
  // the display's sign: plain lettering
  g.fillStyle = '#0F2740'; g.fillRect(256, 860, 768, 110);
  g.fillStyle = '#B3A369'; g.fillRect(266, 870, 748, 2); g.fillRect(266, 958, 748, 2);
  g.textAlign = 'center'; g.fillStyle = '#FFFFFF'; g.font = `bold 52px ${FONT}`; g.fillText('YELLOW JACKET SPACE PROGRAM', 640, 905, 730);
  g.font = `20px ${FONT}`; g.fillStyle = '#EAAA00'; g.fillText('Student liquid rockets  ·  Georgia Tech Aerospace Engineering', 640, 940, 730);
  // wayfinding monolith face
  g.fillStyle = '#5C6166'; g.fillRect(640, 0, 384, 400);
  g.fillStyle = '#B3A369'; g.fillRect(670, 40, 120, 6);
  g.textAlign = 'left'; g.fillStyle = '#FFFFFF'; g.font = `bold 44px ${FONT}`;
  ['Montgomery', 'Knight', 'Building'].forEach((t, j) => g.fillText(t, 670, 100 + j * 54, 330));
  g.font = `26px ${FONT}`; g.globalAlpha = 0.85;
  ['Aerospace Engineering', '270 Ferst Drive'].forEach((t, j) => g.fillText(t, 670, 290 + j * 36, 330)); g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  return tex;
}

// ------------------------------------------------------------------ material
// Display rockets can be hidden one by one (uShown, 1 per rocket) without splitting the merged mesh.
const SHOW_VERTEX = {
  vertexPars: 'attribute vec4 aK; varying vec4 vK; uniform vec4 uShown;',
  vertexMain: `vK = aK;
  if (aK.x > ${(ROCKET - 0.5).toFixed(1)} && aK.x < ${(RFIN + 0.5).toFixed(1)}) {
    float sh = aK.w < 0.5 ? uShown.x : aK.w < 1.5 ? uShown.y : aK.w < 2.5 ? uShown.z : uShown.w;
    transformed *= sh;
  }`,
};

function makeMaterial(ctx, atlas, shown, glow) {
  const lv = ctx.look.linV;
  const v3 = (h) => { const c = ctx.look.lin(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
  const f = (x) => x.toFixed(4);
  // Rocket liveries, generated per rocket from ROCKETS.
  const livery = ROCKETS.map((R, i) => {
    const r = R.diam / 2;
    const layers = R.layers.map(([h0, h1, hex, sl = 0]) =>
      `c = mix(c, ${v3(hex)}, band(h + ${f(sl)} * sin(a), ${f(h0)}, ${f(h1)}, ah));`).join('\n      ');
    const labels = R.labels.map(([text, mode, yc, w, hex]) => {
      const [X0, Y0, X1, Y1] = LABEL.get(`${text}|${mode}`);
      const along = mode === 1 ? w * (X1 - X0) / (Y1 - Y0) : w * (Y1 - Y0) / (X1 - X0);
      const y0 = yc * R.len - along / 2, y1 = yc * R.len + along / 2, hw = w / 2;
      const lc = mode === 1
        ? `vec2((${f(y1)} - t) / ${f(y1 - y0)}, (um + ${f(hw)}) / ${f(w)})`
        : `vec2((${f(hw)} - um) / ${f(w)}, (${f(y1)} - t) / ${f(y1 - y0)})`;
      return `{ vec2 lc = ${lc};
        vec2 uv = vec2((${f(X0)} + lc.x * ${f(X1 - X0)}) / 1024.0, 1.0 - (${f(Y0)} + lc.y * ${f(Y1 - Y0)}) / 1024.0);
        float m = texture(uAtlas, uv).a * step(0.0, lc.x) * step(lc.x, 1.0) * step(0.0, lc.y) * step(lc.y, 1.0);
        c = mix(c, ${v3(hex)}, m); }`;
    }).join('\n      ');
    return `${i ? 'else ' : ''}if (q < ${i}.5) {
      float h = t / ${f(R.len)}, ah = max(fwidth(h), 1e-4), um = a * ${f(r)};
      vec3 c = ${v3(R.base)};
      ${R.carbon ? 'c *= 0.9 + 0.16 * step(0.5, fract(floor(t / 0.012) * 0.5 + floor(a * ' + f(r) + ' / 0.012) * 0.5)) * fine;' : ''}
      ${layers}
      ${labels}
      albedo = c;
    }`;
  }).join('\n    ');

  return ctx.look.litMaterial({
    vertexColors: true,
    ...SHOW_VERTEX,
    fragmentPars: /* glsl */ `
varying vec4 vK;
uniform sampler2D uAtlas;
uniform float uGlow;
uniform vec3 uBrick, uMortar, uConc, uGlass, uSky, uSpand, uWarm, uCream, uLouver, uPave, uDoor;
float bx1(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float line1(float d, float w, float aa) { return 1.0 - smoothstep(w, w + aa, d); }
float band(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
vec3 brickC(float s, float t, float as, float at) {
  float row = floor(t / 0.0677), bs = s / 0.2032 + 0.5 * mod(row, 2.0);
  vec3 c = uBrick * (0.84 + 0.26 * hash2(vec2(floor(bs), row)) + 0.06 * vnoise(vec2(s, t) * 0.7));
  float d = min(abs(fract(t / 0.0677 + 0.5) - 0.5) * 0.0677, abs(fract(bs + 0.5) - 0.5) * 0.2032);
  float j = line1(d, 0.005, max(as, at));
  float fineB = 1.0 - smoothstep(0.012, 0.04, max(as, at));
  return mix(mix(uBrick * 0.97, uMortar, 0.12), mix(c, uMortar, j), fineB);
}
// window glass with a light frame; returns the glass amount, colours c
float punched(inout vec3 c, float s, float t, vec2 r0, vec2 r1, float as, float at) {
  float fr = bx1(s, r0.x, r1.x, as) * bx1(t, r0.y, r1.y, at);
  float gl = bx1(s, r0.x + 0.06, r1.x - 0.06, as) * bx1(t, r0.y + 0.08, r1.y - 0.06, at);
  vec3 g = mix(uGlass, uSky, 0.12 + 0.3 * smoothstep(r0.y, r1.y, t));
  c = mix(mix(c, uCream, fr), g, gl);
  return gl;
}`,
    fragmentMain: /* glsl */ `
{
  float k = vK.x, s = vK.y, t = vK.z, q = vK.w;
  float as = max(fwidth(s), 1e-4), at = max(fwidth(t), 1e-4);
  float fine = 1.0 - smoothstep(0.05, 0.3, max(as, at));
  if (k < 0.5) {
    // ----- orange-red brick; concrete plinth below the ground floor; windows / doors by q
    vec3 c = brickC(s, t, as, at);
    c = mix(c, uConc * (0.9 + 0.12 * vnoise(vec2(s, t) * 0.9)), 1.0 - bx1(t, 0.15, 999.0, at));
    float gl = 0.0; vec2 cell = vec2(0.0);
    if (q > 0.5 && q < 1.5) {
      float fl = floor((t - ${LEDGE.toFixed(2)}) / ${FLOOR_H.toFixed(1)}), ft = t - ${LEDGE.toFixed(2)} - fl * ${FLOOR_H.toFixed(1)};
      float ci = floor(s / 3.0), cs = s - ci * 3.0;
      gl = t > ${LEDGE.toFixed(2)} ? punched(c, cs, ft, vec2(0.9, 0.85), vec2(2.1, 2.8), as, at) * step(t, ${(EAVE - 0.2).toFixed(2)})
                 : punched(c, cs, t, vec2(0.9, 1.0), vec2(2.1, 3.4), as, at);
      cell = vec2(ci, fl);
    } else if (q < 2.5 && q > 1.5) {
      float ci = floor(s / 2.5);
      gl = punched(c, s - ci * 2.5, t, vec2(0.25, 2.7), vec2(2.25, 3.75), as, at);
      cell = vec2(ci, 7.0);
    } else if (q < 3.5 && q > 2.5) {
      gl = punched(c, s, t, vec2(5.4, 13.35), vec2(6.2, 14.15), as, at);
    } else if (q > 3.5) {
      float dr = bx1(s, 11.1, 12.9, as) * bx1(t, -0.1, 2.6, at);
      vec3 d = mix(uDoor, uGlass, bx1(abs(s - 12.0), 0.08, 0.8, as) * bx1(t, 0.1, 2.45, at));
      c = mix(c, d, dr);
      gl = dr * 0.6;
    }
    albedo = c;
    float lit = step(hash2b(cell + vec2(q * 13.0, 5.0)), 0.55);
    emissive += uWarm * 0.55 * gl * lit * uNight;
  } else if (k < 1.5) {
    // ----- glazed face of a sawtooth bay: one tall window per floor, dark spandrels at the slabs and up to the cap
    float fl = floor((t - ${LEDGE.toFixed(2)}) / ${FLOOR_H.toFixed(1)}), ft = t - ${LEDGE.toFixed(2)} - fl * ${FLOOR_H.toFixed(1)};
    float gl = bx1(s, 0.07, ${(BAY_GL - 0.07).toFixed(3)}, as) * bx1(ft, 0.6, 3.1, at) * step(t, ${(EAVE - 0.1).toFixed(2)});
    vec3 g = mix(uGlass, uSky, 0.12 + 0.3 * smoothstep(0.6, 3.1, ft) + 0.08 * vnoise(vec2(vWorld.z * 0.3, t * 0.2)));
    albedo = mix(uSpand, g, gl);
    float lit = step(hash2(vec2(floor((vWorld.z - ${ZF.toFixed(1)}) / 2.0) + step(0.0, n.x) * 61.0, fl) + 3.0), 0.5);
    emissive += uWarm * 0.6 * gl * lit * uNight;
  } else if (k < 2.5) {
    // ----- window wall between the fins: dark glass slots and spandrels, bays locked to the fin grid
    float zz = vWorld.z, az = max(fwidth(zz), 1e-4);
    float bf = mod(zz - ${ZF.toFixed(1)}, 2.0), bay = floor((zz - ${ZF.toFixed(1)}) / 2.0);
    float fl = floor((t - ${LEDGE.toFixed(2)}) / ${FLOOR_H.toFixed(1)}), ft = t - ${LEDGE.toFixed(2)} - fl * ${FLOOR_H.toFixed(1)};
    float gl = bx1(bf, 0.3, 1.7, az) * bx1(ft, 0.7, 3.05, at) * step(t, ${(EAVE - 0.1).toFixed(2)});
    float mull = line1(abs(bf - 1.0), 0.025, az) * fine;
    vec3 g = mix(uGlass, uSky, 0.1 + 0.3 * smoothstep(0.7, 3.0, ft) + 0.1 * vnoise(vec2(zz * 0.3, t * 0.2)));
    albedo = mix(uSpand, g, gl * (1.0 - mull));
    float lit = step(hash2(vec2(bay + step(0.0, n.x) * 61.0, fl) + 3.0), 0.5);
    emissive += uWarm * 0.6 * gl * (1.0 - mull) * lit * uNight;
  } else if (k < 3.5) {
    // ----- precast fins: board-formed concrete
    albedo = vColor * (0.92 + 0.1 * vnoise(vec2(s * 3.0, t * 0.3)) - 0.04 * line1(abs(fract(t / 1.65) - 0.5) * 1.65 - 0.8, 0.0, at) * fine);
  } else if (k < 4.5) {
    // ----- roof membrane (s, t = world x, z)
    albedo = vColor * (0.9 + 0.12 * vnoise(vec2(s, t) * 0.4)) * (1.0 - 0.12 * step(0.8, vnoise(vec2(s, t) * 0.13)));
  } else if (k < 5.5) {
    // ----- entrance storefront: dark aluminium frame, transom, double doors on the front (q 1), lit lobby
    float fs = mod(s, 1.2);
    float mul = max(line1(min(fs, 1.2 - fs), 0.04, as), max(line1(abs(t - 2.45), 0.05, at), 1.0 - bx1(t, 0.05, 3.45, at)));
    if (q > 0.5) {
      float dr = bx1(abs(s - 2.4), -1.0, 0.9, as) * bx1(t, 0.0, 2.45, at);
      mul = mix(mul, max(line1(abs(abs(s - 2.4) - 0.9), 0.05, as), max(line1(abs(s - 2.4), 0.03, as), line1(abs(t - 1.05), 0.03, at))), dr);
    }
    vec3 g = mix(uGlass, uSky, 0.15 + 0.2 * smoothstep(0.5, 3.4, t));
    float lobby = bx1(t, 0.05, 2.4, at);
    g += uWarm * 0.05 * lobby;
    albedo = mix(g, uDoor, mul);
    emissive += uWarm * (0.35 + 0.35 * lobby) * (1.0 - mul) * uNight;
  } else if (k < 6.5) {
    albedo = vColor * (0.94 + 0.1 * vnoise(vWorld.xz * 0.7 + vWorld.y * 0.3));
  } else if (k < 7.5) {
    // ----- tall window strip over the canopy (stair hall): cream frame, two big windows, dark panel at the foot
    float frame = 1.0 - bx1(s, 0.22, 3.18, as) * bx1(t, 4.4, 11.38, at);
    frame = max(frame, max(bx1(t, 8.25, 8.6, at), bx1(t, 5.15, 5.3, at)));
    float panel = bx1(t, 4.4, 5.15, at);
    float mul = max(line1(abs(t - 6.8), 0.03, at), line1(abs(t - 9.95), 0.03, at)) * fine;
    vec3 g = mix(uGlass, uSky, 0.15 + 0.25 * smoothstep(5.3, 11.4, t));
    vec3 c = mix(mix(g, uDoor, mul), uSpand * 0.8, panel);
    albedo = mix(c, uCream, frame);
    emissive += uWarm * 0.6 * (1.0 - frame) * (1.0 - panel) * (1.0 - mul) * uNight;
  } else if (k < 8.5) {
    // ----- plant louver: horizontal blades
    float b = q > 0.5 ? fract(s / 0.14) : fract(t / 0.11);   // q 1: the yard gate's vertical slats
    albedo = uLouver * mix(0.95, 0.6 + 0.6 * smoothstep(0.2, 0.7, b), fine);
  } else if (k < 9.5) {
    // ----- rooftop plant: ribbed metal
    albedo = vColor * (0.9 + 0.1 * line1(abs(fract(s / 0.3) - 0.5) * 0.3, 0.03, as) * fine) * (0.95 + 0.06 * vnoise(vWorld.xz));
  } else if (k < 10.5) {
    // ----- rocket airframes: livery bands and plain lettering per rocket (q)
    float a = s;
    ${livery}
    emissive += albedo * uWarm * 0.55 * exp(-t * 0.3) * uNight * uGlow;   // uplit at night
  } else if (k < 11.5) {
    albedo = vColor;
    emissive += albedo * uWarm * 0.55 * exp(-t * 0.3) * uNight * uGlow;
  } else if (k < 12.5) {
    albedo = vColor;
    emissive += uWarm * (0.15 + 1.4 * uNight);
  } else if (k < 13.5) {
    // ----- printed plaques and signs
    albedo = pow(texture(uAtlas, vec2(s, t)).rgb, vec3(2.2));
    emissive += albedo * q * 0.5 * uNight;
  } else {
    // ----- forecourt paving: 1.5 m concrete pavers (world x, z)
    vec2 p = vWorld.xz;
    float ap = max(max(fwidth(p.x), fwidth(p.y)), 1e-3), fp = 1.0 - smoothstep(0.03, 0.15, ap);
    vec2 d = abs(fract(p / 1.5 + 0.5) - 0.5) * 1.5;
    float j = line1(min(d.x, d.y), 0.008, ap);
    albedo = uPave * (0.92 + 0.1 * vnoise(p * 1.3) + 0.04 * hash2(floor(p / 1.5) + 11.0)) * (1.0 - 0.22 * j * fp);
  }
}`,
    uniforms: {
      uAtlas: { value: atlas }, uShown: shown, uGlow: { value: glow },
      uBrick: { value: lv('#A65F45') }, uMortar: { value: lv('#B9B1A4') }, uConc: { value: lv('#B8B0A3') },
      uGlass: { value: lv('#2F3A40') }, uSky: { value: lv('#7F97A8') }, uSpand: { value: lv('#45484D') },
      uWarm: { value: lv('#FFC27A') }, uCream: { value: lv('#DAD6CE') }, uLouver: { value: lv('#2A2A30') },
      uPave: { value: lv('#C8C2B4') }, uDoor: { value: lv('#2B2D31') },
    },
  });
}
