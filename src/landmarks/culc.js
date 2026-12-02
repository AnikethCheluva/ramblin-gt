// G. Wayne Clough Undergraduate Learning Commons (CULC), Bohlin Cywinski Jackson, 2011. See research/culc_green.md.
// Read from Tech Green: a ~100 m orange-red brick bar floating over a dark glazed gallery, three projecting bays,
// a roof garden behind a cable railing, and behind it a set-back light metal volume with solar rows, two north-facing
// light pods and a big folded roof over a glass pavilion. South: the glass entrance box with its louvre canopy and
// name band, a ribbed silver wall, Kaldi's umbrellas.
// One merged mesh and ONE material: brick coursing, windows, mullions, panel seams and night light are painted in
// the fragment shader from a per-vertex kind (aK). Coplanar layers are offset a few cm at build time.

export const meta = {
  key: 'culc',
  name: 'Clough Commons (CULC)',
  osmIds: ['r3178622'],
  anchor: [86, 0],
  facts: [
    'Learning commons, opened August 2011',
    'Open around the clock: 2,100 seats, 41 classrooms',
    'LEED Platinum: roof garden and 347 solar panels',
    'Bohlin Cywinski Jackson, architects',
  ],
};

// Surface kinds painted by the shader.
const PLAIN = 0, BRICK = 1, GLASS = 2, METAL = 3, RIB = 4, ROOF = 5, SOLAR = 6, LEAF = 7, GARDEN = 8, SIGN = 9, GALLERY = 10;

// Datums (world y, metres). Heights from the research photo measurements (b01, c03, b07), +-2 m.
const XB = 64.2, XG = 66.4;            // brick bar west face (OSM line); gallery glass under the 2.2 m overhang
const ZN = -52.5;                      // north face
const YB0 = 6.2, YB1 = 16.2, YR = 15.4; // bar underside, parapet top, roof deck
const YBOX = 18.85;                    // south glass box top
const SIGN_R = [66.4, 77.1, 7.12, 7.52];

export async function build(ctx) {
  const { THREE } = ctx;
  const osm = ctx.world.buildings.find((b) => b.id === 'r3178622');
  const yLow = (osm ? osm.y0 : -1.6) - 0.6;   // every wall starts below the lowest grade: no gap on the downhill side
  const C = (hex) => ctx.look.lin(hex);
  const col = {
    brick: C('#B07446'), mortar: C('#CFC8BA'), glass: C('#3F5663'), glassLight: C('#8C9DA8'), alu: C('#A9B1B8'),
    aluLight: C('#C9D0D6'), beam: C('#7D868E'), metal: C('#AEB2B3'), metalDark: C('#A0A4A6'), concrete: C('#B8B6AE'), soffit: C('#9E9C95'),
    underside: C('#5A6066'), membrane: C('#DEDED8'), solar: C('#2B3646'), rail: C('#D9DDE0'), garden: C('#759249'),
    pavers: C('#C2BFB6'), spandrel: C('#B9C3C4'), signBand: C('#D3D8D8'), leaf: C('#4F7A33'), leafB: C('#5E8236'),
    leafFall: C('#8C8A3E'), shrub: C('#4C6A35'), bark: C('#5A4A3E'), umbrella: C('#2F7D4A'), pole: C('#2A2A28'),
    vent: C('#E4E4DF'), door: C('#2B353C'),
  };
  const G = geoBuilder();

  // ---------------------------------------------------------------- ground floor (gallery, porch, north, east, south)
  // West gallery: floor-to-bar glazing behind round concrete columns under the overhang.
  G.wall(XG, 43.0, XG, -41.8, yLow, YB0, col.glass, GALLERY);
  // Soffit under the bar overhang and over the NW porch.
  G.hrect(XB, XG, ZN, 43.0, YB0, false, col.soffit, PLAIN);
  G.hrect(XG, 76.45, ZN, -41.8, YB0, false, col.soffit, PLAIN);
  for (const z of [-34.5, -25.5, -16.5, -7.5, 1.5, 10.5, 19.5, 38.0]) G.cyl(XB + 1.05, z, 0.46, yLow, YB0, 10, col.concrete, PLAIN);
  // NW porch: the upper floors stand on round columns; the north entrance sits at the back (OSM footway 303454562).
  for (const [x, z] of [[XB + 0.75, ZN + 0.8], [XB + 0.75, -46.9], [70.6, ZN + 0.8]]) G.cyl(x, z, 0.5, yLow, YB0, 10, col.concrete, PLAIN);
  G.wall(XG, -41.8, 68.0, -41.8, yLow, YB0, col.glass, GLASS, 1.5, 3.1, 0);
  G.wall(74.1, -41.8, 76.35, -41.8, yLow, YB0, col.glass, GLASS, 1.5, 3.1, 0);
  G.box(68.0, 74.1, yLow, 4.1, -43.0, -41.8, col.glass, GLASS, col.alu, PLAIN, 1.52, 3.0, 2);   // entrance vestibule
  G.wall(76.45, -41.8, 76.45, ZN, yLow, YB0, col.glass, GLASS, 1.5, 3.1, 0);
  // North face east of the porch: full-height glazed curtain wall (c08).
  G.wall(76.45, ZN, 109.1, ZN - 0.1, yLow, YB1, col.glass, GLASS, 1.6, 4.1, 0);
  // East face (not photographed; SAH: narrow windows). Brick, service side.
  G.wall(109.1, -52.6, 107.9, 21.7, yLow, YB1, col.brick, BRICK, 2);
  // SE link wing to Price Gilbert (party wall at x 116).
  G.wall(107.9, 21.7, 116.4, 21.8, yLow, YB1, col.brick, BRICK, 2);
  G.wall(116.4, 21.8, 115.8, 47.4, yLow, YB1, col.brick, BRICK, 3);
  G.wall(115.8, 47.4, 107.7, 47.3, yLow, YB1, col.brick, BRICK, 2);
  G.wall(107.7, 47.3, 107.9, 48.8, yLow, YB1, col.brick, BRICK, 3);
  // South face east of the glass box: storefront (Kaldi's, doors at x 87-97) under a tall ribbed silver wall.
  G.wall(107.9, 48.8, 78.7, 48.4, yLow, 7.6, col.glass, GLASS, 1.8, 3.0, 2);
  G.wall(107.9, 48.85, 78.7, 48.45, 7.6, YB1 + 0.2, col.alu, RIB);
  G.box(78.7, 107.9, 7.45, 7.75, 48.4, 49.5, col.alu, PLAIN, col.alu, PLAIN);     // storefront canopy lip

  // ---------------------------------------------------------------- the brick bar
  G.wall(XB, 43.0, XB, ZN, YB0, YB1, col.brick, BRICK, 1);
  G.wall(XB, ZN, 76.45, ZN, YB0, YB1, col.brick, BRICK, 1);
  // Two layered light-grey sunshade blades over the lower ribbon window, on the west face and the north end.
  for (const [y, d] of [[8.95, 0.95], [9.75, 0.75]]) {
    for (const [z0, z1] of [[ZN - d, 23.4], [33.2, 43.0]]) G.box(XB - d, XB, y, y + 0.07, z0, z1, col.aluLight, PLAIN, col.aluLight, PLAIN);
    G.box(XB - d, 76.45, y, y + 0.07, ZN - d, ZN, col.aluLight, PLAIN, col.aluLight, PLAIN);
  }
  // Outrigger fins carrying the blades, every ~4.5 m.
  for (let z = -50; z < 43; z += 4.6) if (z < 23 || z > 33.6) G.box(XB - 0.95, XB, 8.75, 9.95, z, z + 0.08, col.alu, PLAIN, null);

  // Bays A and B (project ~3 m, span the upper storey: glazed west / north faces, silver screen to the south).
  for (const [z0, z1] of [[-26.4, -20.6], [-1.4, 3.8]]) {
    const y0 = 10.4, y1 = YB1 + 0.45;
    G.wall(61.0, z1, 61.0, z0, y0, y1, col.glassLight, GLASS, (z1 - z0) / 2, (y1 - y0) / 3, 1);
    G.wall(61.0, z0, XB, z0, y0, y1, col.glassLight, GLASS, 1.6, (y1 - y0) / 3, 1);
    G.wall(XB, z1, 61.0, z1, y0, y1, col.alu, RIB);
    G.hrect(61.0, XB, z0, z1, y0, false, col.alu, PLAIN);
    G.hrect(60.9, XB, z0 - 0.1, z1 + 0.1, y1, true, col.aluLight, PLAIN);
  }
  // Bay C: the widest glass bay, dropping a little below the bar (the roof pavilion sits behind it).
  {
    const z0 = 23.4, z1 = 33.2, y0 = YB0 - 0.6, y1 = YB1 + 0.6;
    G.wall(61.0, z1, 61.0, z0, y0, y1, col.glassLight, GLASS, (z1 - z0) / 4, (y1 - y0) / 4, 1);
    G.wall(61.0, z0, XG, z0, y0, y1, col.glassLight, GLASS, 1.6, (y1 - y0) / 4, 1);
    G.wall(XG, z1, 61.0, z1, y0, y1, col.alu, RIB);
    G.hrect(61.0, XG, z0, z1, y0, false, col.alu, PLAIN);
    G.hrect(60.9, XG, z0 - 0.1, z1 + 0.1, y1, true, col.aluLight, PLAIN);
  }

  // ---------------------------------------------------------------- south glass entrance box (b07)
  {
    const x0 = 63.6, x1 = 78.7, z0 = 43.0, zf = 51.4;
    G.wall(x0, zf, x0, z0, yLow, YBOX, col.glass, GLASS, 1.89, 2.45, 2);
    G.wall(x1, 48.4, x1, zf, yLow, YBOX, col.glass, GLASS, 1.89, 2.45, 2);
    G.wall(x1, zf, x0, zf, 8.7, 18.4, col.glass, GLASS, (x1 - x0) / 8, 2.45, 2);
    G.wall(x1, zf, x0, zf, 7.5, 8.7, col.spandrel, PLAIN);
    G.wall(x1, zf, x0, zf, 7.1, 7.5, col.spandrel, PLAIN);
    G.wall(SIGN_R[1], zf + 0.05, SIGN_R[0], zf + 0.05, SIGN_R[2], SIGN_R[3], col.signBand, SIGN);
    G.wall(x1, zf, x0, zf, 18.4, YBOX, col.alu, PLAIN);
    G.box(x0 - 0.12, x0 + 0.3, 7.1, YBOX, zf - 0.3, zf + 0.12, col.aluLight, PLAIN, null);
    G.box(x1 - 0.3, x1 + 0.12, 7.1, YBOX, zf - 0.3, zf + 0.12, col.aluLight, PLAIN, null);
    // Recessed entrance: five pairs of glass doors behind two round columns.
    G.wall(77.7, 49.2, 64.6, 49.2, yLow, 7.1, col.door, GLASS, 2.62, 7.1, 0);
    G.wall(x1, zf, 77.7, zf, yLow, 7.1, col.alu, PLAIN);
    G.wall(64.6, zf, x0, zf, yLow, 7.1, col.alu, PLAIN);
    G.wall(77.7, zf, 77.7, 49.2, yLow, 7.1, col.alu, PLAIN);
    G.wall(64.6, 49.2, 64.6, zf, yLow, 7.1, col.alu, PLAIN);
    G.hrect(64.6, 77.7, 49.2, zf, 7.1, false, col.soffit, PLAIN);
    for (const x of [65.85, 76.9]) G.cyl(x, zf - 0.55, 0.42, yLow, 7.1, 10, col.concrete, PLAIN);
    // Mid-height outrigger sunshade and the box roof.
    G.box(x0 - 0.2, x1 + 0.2, 11.55, 11.63, zf, zf + 0.95, col.aluLight, PLAIN, col.aluLight, PLAIN);
    G.box(x0 - 0.95, x0, 11.55, 11.63, z0 + 0.4, zf, col.aluLight, PLAIN, col.aluLight, PLAIN);
    G.hrect(x0, x1, z0, zf, YBOX, true, col.membrane, ROOF);
    G.wall(x0, z0, x1, z0, YR, YBOX, col.metal, METAL, 1.2);
    G.wall(x1, z0, x1, 48.4, YR, YBOX, col.metal, METAL, 1.2);
    // The big louvre canopy on eleven outriggers, about 1.6x the box width, cantilevering ~6 m over the plaza.
    louvre(G, 58.8, 83.6, 46.2, 57.8, 19.0, 19.9, 11, 0.46, col.beam, col.aluLight);
  }

  // ---------------------------------------------------------------- roof: deck, parapet, garden, railing
  const deck = [64.2, ZN, 109.1, -52.6, 107.9, 21.7, 116.4, 21.8, 115.8, 47.4, 107.7, 47.3, 107.9, 48.8, 78.7, 48.4, 78.7, 43.0, 64.2, 43.0];
  G.hpoly(deck, YR, col.membrane, ROOF);
  const inner = offsetRing(deck, 0.35);
  for (let i = 0, n = deck.length / 2; i < n; i++) {
    const j = (i + 1) % n;
    if (i === n - 2 || i === n - 3) continue;   // edges along the glass box: it rises above the deck there
    // inner parapet face (normal into the roof) and coping
    G.wall(inner[j * 2], inner[j * 2 + 1], inner[i * 2], inner[i * 2 + 1], YR, YB1, col.concrete, PLAIN);
    G.poly([[deck[i * 2], YB1 + 0.02, deck[i * 2 + 1]], [deck[j * 2], YB1 + 0.02, deck[j * 2 + 1]], [inner[j * 2], YB1 + 0.02, inner[j * 2 + 1]], [inner[i * 2], YB1 + 0.02, inner[i * 2 + 1]]], [0, 1, 0], col.aluLight, PLAIN);
  }
  // Roof garden on the bar (sedum, grasses, pavers) and the Class of 1960 Roof Terrace pavers at the south end.
  G.hrect(XB + 0.35, 79.5, ZN + 0.35, 33.0, YR + 0.04, true, col.garden, GARDEN, 0);
  G.hrect(XB + 0.35, 78.7, 33.0, 43.0 - 0.02, YR + 0.04, true, col.pavers, GARDEN, 1);
  // Cable railing on the parapet: white posts and a top rail, west face and north end.
  for (let z = ZN + 0.6; z < 43; z += 1.5) G.box(XB + 0.1, XB + 0.2, YB1, YB1 + 1.05, z, z + 0.1, col.rail, PLAIN, null);
  for (let x = XB + 1.6; x < 79; x += 1.5) G.box(x, x + 0.1, YB1, YB1 + 1.05, ZN + 0.1, ZN + 0.2, col.rail, PLAIN, null);
  G.box(XB + 0.08, XB + 0.22, YB1 + 1.0, YB1 + 1.1, ZN + 0.1, 43.0, col.rail, PLAIN, col.rail, PLAIN);
  G.box(XB + 0.2, 79.0, YB1 + 1.0, YB1 + 1.1, ZN + 0.08, ZN + 0.22, col.rail, PLAIN, col.rail, PLAIN);
  // Roof-garden trees in raised planters (green on 10 October; one turning early).
  const trees = [[69.5, -47], [70.5, -37.5], [69, -28], [70.5, -18], [69.5, -7.5], [70.5, 4.5], [69.5, 15.5], [70, 27.5], [76, -42], [76.5, -9]];
  trees.forEach(([x, z], i) => roofTree(G, x, z, i, i === 2 ? col.leafFall : i % 3 === 1 ? col.leafB : col.leaf, col));

  // ---------------------------------------------------------------- upper volumes, light pods, pavilion, solar
  // North penthouse, main upper volume (L5) and the taller box at the south-east: light grey metal panels.
  G.box(88, 108.4, YR, 23.6, -40, -24, col.metal, METAL, col.membrane, ROOF, 1.3);
  G.box(86, 108.6, YR, 27.4, -24, 20, col.metal, METAL, col.membrane, ROOF, 1.4);
  G.box(92, 108.0, YR, 27.0, 29, 44, col.metalDark, METAL, col.membrane, ROOF, 1.4);
  // L5 glass room at the south end under the higher canopy.
  G.wall(108.0, 46.0, 80.0, 46.0, YR, 20.4, col.glass, GLASS, 1.8, 2.5, 2);
  G.wall(80.0, 46.0, 80.0, 43.0, YR, 20.4, col.metal, METAL, 1.3);
  for (const x of [84.5, 93.5, 102.5]) G.cyl(x, 48.0, 0.32, YR, 20.4, 8, col.concrete, PLAIN);
  plate(G, [[79.0, 51.6], [107.5, 51.6], [107.5, 42.5], [79.0, 42.5]], [20.75, 20.75, 20.75, 20.75], 0.36, col.aluLight, col.underside);
  G.box(78.7, 107.9, YB1, YB1 + 0.12, 48.25, 48.95, col.aluLight, PLAIN, col.aluLight, PLAIN);   // screen coping
  // Solar rows on the upper volume (tilted south) and small white round vents (g08).
  for (let z = -22.6; z < 18.5; z += 2.7) {
    const lo = 27.65, hi = lo + 1.7 * Math.sin(0.38);
    plate(G, [[87.2, z + 1.58], [107.4, z + 1.58], [107.4, z], [87.2, z]], [lo, lo, hi, hi], 0.06, col.solar, col.underside, SOLAR);
    G.box(87.6, 87.7, 27.4, lo, z + 0.6, z + 0.7, col.alu, PLAIN, null);
    G.box(107.0, 107.1, 27.4, lo, z + 0.6, z + 0.7, col.alu, PLAIN, null);
  }
  for (const z of [-21, -12, -3, 6, 15]) G.cyl(86.9, z, 0.32, 27.3, 28.1, 8, col.vent, PLAIN, true);
  // Two north-facing light pods with butterfly roofs, in front of the upper volume (b01: z -24..-12 and 2..12).
  for (const zA of [-25.0, 0.6]) {
    const zf = zA + 5.5, zB = zA + 13.6, yA = 24.2, yF = 22.6, yB = 23.2;
    const yAt = (z) => (z < zf ? yA + ((yF - yA) * (z - zA)) / (zf - zA) : yF + ((yB - yF) * (z - zf)) / (zB - zf));
    const g0 = zA + 1.5, g1 = zB - 1.5, x0 = 79.6, x1 = 86.0;
    glassUnder(G, x0, x1, g0, zf, g1, YR, (z) => yAt(z) - 0.27, col.glass);
    plate(G, [[77.8, zf], [87.6, zf], [87.6, zA], [77.8, zA]], [yF, yF, yA, yA], 0.25, col.aluLight, col.underside);
    plate(G, [[77.8, zB], [87.6, zB], [87.6, zf], [77.8, zf]], [yB, yB, yF, yF], 0.25, col.aluLight, col.underside);
  }
  // Glass roof pavilion over bay C under the big upturned, folded roof planes (tip high to the north).
  {
    const zA = 16.8, zf = 23.0, zB = 40.6, yA = 26.7, yF = 24.6, yB = 23.0;
    const yAt = (z) => (z < zf ? yA + ((yF - yA) * (z - zA)) / (zf - zA) : yF + ((yB - yF) * (z - zf)) / (zB - zf));
    glassUnder(G, 74.0, 92.0, 21.0, zf, 38.5, YR, (z) => yAt(z) - 0.36, col.glass);
    plate(G, [[69.4, zf], [95.6, zf], [95.6, zA], [69.4, zA]], [yF, yF, yA, yA], 0.34, col.aluLight, col.underside);
    plate(G, [[69.4, zB], [95.6, zB], [95.6, zf], [69.4, zf]], [yB, yB, yF, yF], 0.34, col.aluLight, col.underside);
    for (const [x, z] of [[71.2, 39.0], [93.8, 39.0], [71.2, 18.6]]) G.cyl(x, z, 0.16, YR, yAt(z) - 0.3, 6, col.aluLight, PLAIN);
  }
  // Class of 1960 Roof Terrace (SW, b02): a flat steel roof cantilevered west past the bar face over a glass room.
  plate(G, [[59.8, 45.4], [74.5, 45.4], [74.5, 37.6], [59.8, 37.6]], [21.0, 21.0, 21.0, 21.0], 0.42, col.aluLight, col.underside);
  G.wall(66.2, 43.0, 66.2, 38.8, YR, 20.6, col.glass, GLASS, 1.6, 2.6, 2);
  G.wall(66.2, 38.8, 73.6, 38.8, YR, 20.6, col.glass, GLASS, 1.6, 2.6, 2);
  G.wall(73.6, 38.8, 73.6, 43.0, YR, 20.6, col.glass, GLASS, 1.6, 2.6, 2);
  for (const [x, z] of [[60.5, 44.7], [60.5, 38.3], [74.0, 38.3]]) G.cyl(x, z, 0.14, YR, 20.6, 8, col.aluLight, PLAIN);

  // ---------------------------------------------------------------- around the base
  // Planting strip in front of the gallery (c03: low shrubs behind the stone wall at x 50).
  for (let z = -40; z < 42; z += 3.1) {
    if (z > 21.5 && z < 35) continue;
    const h = 0.75 + 0.35 * hash(z, 3), x = 59.3 + 1.2 * (hash(z, 7) - 0.5);
    shrub(G, x, ctx.heightAt(x, z), z, 1.7 + 0.5 * hash(z, 5), h, col.shrub, i2(z));
  }
  // Paved forecourt under the louvre canopy (b07) and Kaldi's cafe terrace along the storefront (c02), following the
  // grade a few cm up. Three rectangles that do not overlap.
  const pave = (x0, x1, z0, z1, dz = 2.3) => {
    for (let x = x0; x < x1; x += 2) for (let z = z0; z < z1; z += dz) {
      const q = [[x, z], [x + 2, z], [x + 2, z + dz], [x, z + dz]].map(([a, b]) => [a, ctx.heightAt(a, b) + 0.06, b]);
      G.poly(q, [0, 1, 0], col.pavers, GARDEN, 1);
    }
  };
  pave(58, 84, 51.4, 63);
  pave(84, 108, 51.4, 57);
  pave(78, 108, 48.4, 49, 3.0);   // up to the storefront glass
  // Kaldi's Coffee outdoor seating on the south plaza: green umbrellas (c02, 2018).
  for (const [x, z] of [[82.2, 52.2], [86.6, 52.8], [91.0, 52.2]]) {
    const y = ctx.heightAt(x, z);
    G.cyl(x, z, 0.04, y - 0.2, y + 2.45, 4, col.pole, PLAIN);
    G.cone(x, z, y + 2.05, y + 2.65, 1.35, 8, col.umbrella);
  }

  // ---------------------------------------------------------------- mesh
  const signTex = makeSignTexture(THREE);
  const mat = ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: FRAG_PARS,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uSign: { value: signTex }, uSignR: { value: new THREE.Vector4(...SIGN_R) },
      uGlassLo: { value: ctx.look.linV('#26323A') }, uGlassHi: { value: ctx.look.linV('#6F8794') },
      uFrame: { value: ctx.look.linV('#A9B1B8') }, uFrameL: { value: ctx.look.linV('#D2D7DB') }, uMortar: { value: ctx.look.linV('#CFC8BA') },
    },
  });
  const mesh = new THREE.Mesh(G.build(THREE), mat);
  mesh.matrixAutoUpdate = false;
  mesh.name = 'culc';
  const group = new THREE.Group();
  group.add(mesh);
  ctx.castShadow(group);

  // ---------------------------------------------------------------- collision (ids 'culc:...')
  const c = ctx.collide, low = yLow - 2;
  const ground = [66.4, -41.8, 76.35, -41.8, 76.45, ZN, 109.1, -52.6, 107.9, 21.7, 116.4, 21.8, 115.8, 47.4, 107.7, 47.3, 107.9, 48.8,
    78.7, 48.4, 78.7, 51.4, 77.7, 51.4, 77.7, 49.2, 64.6, 49.2, 64.6, 51.4, 63.6, 51.4, 63.6, 43.0, XG, 43.0];
  c.addPolygon(new Float32Array(ground), { top: YR, bottom: low, id: 'culc:ground' });
  c.addBox(68.0 + 3.05, -42.4, 3.05, 0.6, 0, { top: 4.1, bottom: low, id: 'culc:vestibule' });
  // Bar overhang, bays and the porch roof: a body under 6.2 m walks beneath them.
  c.addPolygon(new Float32Array([XB, ZN, 76.45, ZN, 76.45, -41.8, XG, -41.8, XG, 23.4, XB, 23.4, XB, 3.8, 61.0, 3.8, 61.0, -1.4, XB, -1.4, XB, -20.6, 61.0, -20.6, 61.0, -26.4, XB, -26.4]), { top: YR, bottom: YB0, id: 'culc:bar' });
  c.addPolygon(new Float32Array([61.0, 23.4, XG, 23.4, XG, 43.0, XB, 43.0, XB, 33.2, 61.0, 33.2]), { top: YR, bottom: YB0 - 0.6, id: 'culc:bar' });
  c.addPolygon(new Float32Array([64.6, 49.2, 77.7, 49.2, 77.7, 51.4, 64.6, 51.4]), { top: YBOX, bottom: 7.1, id: 'culc:box' });
  c.addPolygon(new Float32Array([63.6, 43.0, 78.7, 43.0, 78.7, 51.4, 63.6, 51.4]), { top: YBOX, bottom: YR - 0.4, id: 'culc:box' });
  for (const z of [-34.5, -25.5, -16.5, -7.5, 1.5, 10.5, 19.5, 38.0]) c.addCircle(XB + 1.05, z, 0.46, { top: YB0, bottom: low, id: 'culc:col', walkable: false }, 8);
  for (const [x, z] of [[XB + 0.75, ZN + 0.8], [XB + 0.75, -46.9], [70.6, ZN + 0.8], [65.85, 50.85], [76.9, 50.85]]) c.addCircle(x, z, 0.5, { top: YB0, bottom: low, id: 'culc:col', walkable: false }, 8);
  c.addPolygon(new Float32Array([86, -24, 108.6, -24, 108.6, 20, 86, 20]), { top: 27.4, bottom: YR - 0.4, id: 'culc:upper' });
  c.addPolygon(new Float32Array([88, -40, 108.4, -40, 108.4, -24, 88, -24]), { top: 23.6, bottom: YR - 0.4, id: 'culc:upper' });
  c.addPolygon(new Float32Array([92, 29, 108, 29, 108, 44, 92, 44]), { top: 27.0, bottom: YR - 0.4, id: 'culc:upper' });
  c.addPolygon(new Float32Array([80, 43, 108, 43, 108, 46, 80, 46]), { top: 20.4, bottom: YR - 0.4, id: 'culc:upper' });
  c.addPolygon(new Float32Array([74, 21, 92, 21, 92, 38.5, 74, 38.5]), { top: 23.6, bottom: YR - 0.4, id: 'culc:pavilion' });
  c.addPolygon(new Float32Array([66.2, 38.8, 73.6, 38.8, 73.6, 43, 66.2, 43]), { top: 20.6, bottom: YR - 0.4, id: 'culc:terrace' });
  for (const zA of [-25.0, 0.6]) c.addPolygon(new Float32Array([79.6, zA + 1.5, 86, zA + 1.5, 86, zA + 12.1, 79.6, zA + 12.1]), { top: 22.9, bottom: YR - 0.4, id: 'culc:pod' });

  // Nothing grows through the NW porch, the paved forecourt and cafe terrace or the roof-terrace overhang (trees load
  // after us).
  ctx.treeless.push(
    new Float32Array([XB - 0.5, ZN - 1.2, 77, ZN - 1.2, 77, -41.5, XB - 0.5, -41.5]),
    new Float32Array([58, 43, 84, 43, 84, 64, 58, 64]),
    new Float32Array([78.7, 48.4, 108.5, 48.8, 108.5, 58.4, 78.7, 58.4]),
    new Float32Array([60.0, 33.0, XB, 33.0, XB, 47.0, 60.0, 47.0]),
    new Float32Array([XB - 1.2, -41.5, XG, -41.5, XG, 43, XB - 1.2, 43]),
  );
  return group;
}

// ------------------------------------------------------------------ parts
// Louvre canopy: `n` outriggers running north-south, blades every `pitch` m running east-west, tilted like louvres.
function louvre(G, x0, x1, z0, z1, yN, yS, n, pitch, cBeam, cBlade) {
  const yAt = (z) => yN + ((yS - yN) * (z - z0)) / (z1 - z0);
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.3 + ((x1 - x0 - 0.6) * i) / (n - 1);
    plate(G, [[x - 0.09, z1], [x + 0.09, z1], [x + 0.09, z0], [x - 0.09, z0]], [yS, yS, yN, yN], 0.42, cBeam, cBeam);
  }
  for (let z = z0 + 0.25; z < z1 - 0.1; z += pitch) {
    const y = yAt(z) + 0.06, d = 0.2;
    plate(G, [[x0, z + d], [x1, z + d], [x1, z - d], [x0, z - d]], [y - 0.16, y - 0.16, y + 0.16, y + 0.16], 0.04, cBlade, cBlade);
  }
  plate(G, [[x0, z1 + 0.05], [x1, z1 + 0.05], [x1, z1 - 0.05], [x0, z1 - 0.05]], [yS + 0.15, yS + 0.15, yS + 0.15, yS + 0.15], 0.34, cBeam, cBeam);
}

// Thin slab: top corners [x, z] (counter-clockwise seen from above is not required), their heights, thickness.
function plate(G, xz, ys, t, cTop, cBot, kTop = 0) {
  const T = xz.map(([x, z], i) => [x, ys[i], z]), B = xz.map(([x, z], i) => [x, ys[i] - t, z]);
  G.poly(T, [0, 1, 0], cTop, kTop);
  G.poly(B, [0, -1, 0], cBot, 0);
  const cx = xz.reduce((s, p) => s + p[0], 0) / 4, cz = xz.reduce((s, p) => s + p[1], 0) / 4;
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, mx = (xz[i][0] + xz[j][0]) / 2 - cx, mz = (xz[i][1] + xz[j][1]) / 2 - cz;
    G.poly([T[i], T[j], B[j], B[i]], [mx, 0, mz], cTop, 0);
  }
}

// Glass box whose top follows a folded roof (yTop(z)); fold at zf.
function glassUnder(G, x0, x1, z0, zf, z1, y0, yTop, c) {
  const a = yTop(z0), f = yTop(zf), b = yTop(z1);
  G.poly([[x0, y0, z0], [x0, y0, z1], [x0, b, z1], [x0, f, zf], [x0, a, z0]], [-1, 0, 0], c, GLASS, 1.8, 2.2, 2);
  G.poly([[x1, y0, z1], [x1, y0, z0], [x1, a, z0], [x1, f, zf], [x1, b, z1]], [1, 0, 0], c, GLASS, 1.8, 2.2, 2);
  G.wall(x0, z0, x1, z0, y0, a, c, GLASS, 1.8, 2.2, 2);
  G.wall(x1, z1, x0, z1, y0, b, c, GLASS, 1.8, 2.2, 2);
}

// Roof-garden tree: planter, trunk, a round crown of seven lumps resting on the railing (c03: about 6.5 m wide and
// tall), shaded as one soft mass (normals from the crown centre).
function roofTree(G, x, z, i, leaf, col) {
  const s = 1.0 + 0.2 * hash(i, 1), y = YR + 0.04;
  G.box(x - 1.3, x + 1.3, y - 0.02, y + 0.45, z - 1.3, z + 1.3, col.concrete, PLAIN, col.shrub, LEAF);
  const R = 3.2 * s, cy = y + 2.0 * s + R * 0.75, C = [x, cy, z];
  G.cyl(x, z, 0.2, y + 0.4, cy, 6, col.bark, PLAIN);
  G.blob(x, cy + 0.25 * R, z, R * 0.6, R * 0.7, R * 0.6, leaf, i, false, C);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + hash(i, k) * 0.8, rr = R * (0.42 + 0.1 * hash(k, i)), r = R * (0.42 + 0.1 * hash(i + 3, k));
    G.blob(x + Math.cos(a) * rr, cy + R * (0.55 * hash(k + 9, i) - 0.3), z + Math.sin(a) * rr, r, r, r, leaf, i * 7 + k, false, C);
  }
}

function shrub(G, x, y, z, r, h, c, seed) {
  G.blob(x, y + h * 0.35, z, r, h, r * 1.25, c, seed, true);
}

// ------------------------------------------------------------------ geometry builder (flat normals, indexed quads)
export function geoBuilder() {
  const P = [], N = [], Cc = [], A = [], I = [];
  let nv = 0;
  const v = (p, n, c, k) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); Cc.push(c.r, c.g, c.b); A.push(k[0], k[1], k[2], k[3]); return nv++; };
  const G = {
    // Convex-ish planar polygon (fan from vertex 0), normal from Newell, oriented along hint.
    poly(pts, hint, c, kind, a = 0, b = 0, d = 0) {
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
      }
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      const flip = nx * hint[0] + ny * hint[1] + nz * hint[2] < 0;
      if (flip) { nx = -nx; ny = -ny; nz = -nz; }
      const k = [kind, a, b, d], n = [nx, ny, nz], base = nv;
      for (const p of pts) v(p, n, c, k);
      for (let i = 1; i < pts.length - 1; i++) {
        if (flip) I.push(base, base + i + 1, base + i); else I.push(base, base + i, base + i + 1);
      }
    },
    // Vertical wall from (ax, az) to (bx, bz); outward normal = (dz, -dx).
    wall(ax, az, bx, bz, y0, y1, c, kind, a = 0, b = 0, d = 0) {
      const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
      G.poly([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [dz / l, 0, -dx / l], c, kind, a, b, d);
    },
    hrect(x0, x1, z0, z1, y, up, c, kind, a = 0, b = 0, d = 0) {
      G.poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, up ? 1 : -1, 0], c, kind, a, b, d);
    },
    hpoly(ring, y, c, kind) {   // horizontal polygon facing up (earcut)
      const pts = [];
      for (let i = 0; i < ring.length; i += 2) pts.push({ x: ring[i], y: ring[i + 1] });
      const tris = earcut2(pts), base = nv, k = [kind, 0, 0, 0];
      for (const p of pts) v([p.x, y, p.y], [0, 1, 0], c, k);
      for (const [a, b, d] of tris) {
        const ax = pts[a].x, az = pts[a].y, cr = (pts[b].x - ax) * (pts[d].y - az) - (pts[b].y - az) * (pts[d].x - ax);
        if (cr < 0) I.push(base + a, base + b, base + d); else I.push(base + a, base + d, base + b);
      }
    },
    // Axis-aligned box. Side kind params (a, b, d) apply to the four walls; cTop null = no top.
    box(x0, x1, y0, y1, z0, z1, cs, ks, ct, kt = 0, a = 0, b = 0, d = 0) {
      G.wall(x0, z1, x0, z0, y0, y1, cs, ks, a, b, d);
      G.wall(x1, z0, x1, z1, y0, y1, cs, ks, a, b, d);
      G.wall(x0, z0, x1, z0, y0, y1, cs, ks, a, b, d);
      G.wall(x1, z1, x0, z1, y0, y1, cs, ks, a, b, d);
      if (ct) G.hrect(x0, x1, z0, z1, y1, true, ct, kt);
    },
    cyl(x, z, r, y0, y1, sides, c, kind, cap = false) {
      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2, am = (a0 + a1) / 2;
        const p0 = [x + Math.cos(a0) * r, z + Math.sin(a0) * r], p1 = [x + Math.cos(a1) * r, z + Math.sin(a1) * r];
        G.poly([[p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y1, p1[1]], [p0[0], y1, p0[1]]], [Math.cos(am), 0, Math.sin(am)], c, kind);
      }
      if (cap) {
        const pts = [];
        for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2; pts.push([x + Math.cos(a) * r, y1, z + Math.sin(a) * r]); }
        G.poly(pts, [0, 1, 0], c, kind);
      }
    },
    cone(x, z, y0, y1, r, sides, c) {   // umbrella: shallow cone, both faces
      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2;
        const p0 = [x + Math.cos(a0) * r, y0, z + Math.sin(a0) * r], p1 = [x + Math.cos(a1) * r, y0, z + Math.sin(a1) * r], t = [x, y1, z];
        G.poly([p0, p1, t], [0, 1, 0], c, PLAIN);
        G.poly([p0, p1, t], [0, -1, 0], c, PLAIN);
      }
    },
    // Lumpy ellipsoid (lat-long 4 x 7), smooth normals. half = only the upper part (shrubs). C = crown centre: the
    // normals lean toward the direction from it, so a cluster of lumps shades as one soft crown.
    blob(cx, cy, cz, rx, ry, rz, c, seed, half = false, C = null) {
      const R = 4, S = 7, base = nv, k = [LEAF, 0, 0, 0];
      const t1 = half ? Math.PI * 0.62 : Math.PI;
      for (let i = 0; i <= R; i++) for (let j = 0; j < S; j++) {
        const th = (t1 * i) / R, ph = ((j + (i % 2) * 0.5) / S) * Math.PI * 2;
        const w = i === 0 || i === R ? 1 : 0.86 + 0.28 * hash(seed * 31 + i, j);
        const d = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
        const p = [cx + d[0] * rx * w, cy + d[1] * ry * w, cz + d[2] * rz * w];
        let nn = d;
        if (C) {
          const e = [p[0] - C[0], p[1] - C[1], p[2] - C[2]], el = Math.hypot(...e) || 1;
          nn = [d[0] * 0.35 + (e[0] / el) * 0.65, d[1] * 0.35 + (e[1] / el) * 0.65, d[2] * 0.35 + (e[2] / el) * 0.65];
          const nl = Math.hypot(...nn) || 1;
          nn = [nn[0] / nl, nn[1] / nl, nn[2] / nl];
        }
        v(p, nn, c, k);
      }
      for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) {
        const a = base + i * S + j, b = base + (i + 1) * S + j, cc = base + i * S + ((j + 1) % S), dd = base + (i + 1) * S + ((j + 1) % S);
        I.push(a, cc, b, cc, dd, b);
      }
    },
    build(THREE) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
      g.setAttribute('aK', new THREE.Float32BufferAttribute(A, 4));
      g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
      g.computeBoundingSphere();
      return g;
    },
    get tris() { return I.length / 3; },
  };
  return G;
}

// Ear clipping for simple polygons ({x, y} points, any winding) -> [[a, b, c], ...].
function earcut2(pts) {
  const n = pts.length, idx = [...Array(n).keys()], out = [];
  let area = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += pts[i].x * pts[j].y - pts[j].x * pts[i].y; }
  const s = area > 0 ? 1 : -1;
  const cross = (a, b, c) => ((pts[b].x - pts[a].x) * (pts[c].y - pts[a].y) - (pts[b].y - pts[a].y) * (pts[c].x - pts[a].x)) * s;
  const inTri = (p, a, b, c) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  let guard = 0;
  while (idx.length > 3 && guard++ < 1000) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length];
      if (cross(a, b, c) <= 1e-9) continue;
      if (idx.some((p) => p !== a && p !== b && p !== c && inTri(p, a, b, c))) continue;
      out.push([a, b, c]); idx.splice(i, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
  return out;
}

// Miter offset of a ring, d > 0 into the solid for a positive-area ring.
function offsetRing(r, d) {
  const n = r.length / 2, out = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const p = (i + n - 1) % n, q = (i + 1) % n, x = r[i * 2], z = r[i * 2 + 1];
    let e0x = x - r[p * 2], e0z = z - r[p * 2 + 1], e1x = r[q * 2] - x, e1z = r[q * 2 + 1] - z;
    const l0 = Math.hypot(e0x, e0z) || 1, l1 = Math.hypot(e1x, e1z) || 1;
    e0x /= l0; e0z /= l0; e1x /= l1; e1z /= l1;
    let mx = -e0z - e1z, mz = e0x + e1x;
    const ml = Math.hypot(mx, mz);
    if (ml < 1e-6) { mx = -e0z; mz = e0x; } else { mx /= ml; mz /= ml; }
    const c = Math.max(mx * -e0z + mz * e0x, 0.34);
    out[i * 2] = x + (mx * d) / c; out[i * 2 + 1] = z + (mz * d) / c;
  }
  return out;
}

export function hash(a, b) {
  let h = Math.imul(Math.round(a * 97) | 0, 0x27d4eb2d) ^ Math.imul(Math.round(b * 131) | 0, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const i2 = (z) => Math.round(z * 10);

// The south name band: dark capitals on light metal (b07, c04). A mask texture sampled by the SIGN kind.
function makeSignTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 2048; cv.height = 80;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '600 50px "Helvetica Neue", Helvetica, Arial, sans-serif';
  const text = 'G. WAYNE CLOUGH UNDERGRADUATE LEARNING COMMONS';
  const w = g.measureText(text).width, sc = Math.min(1, 1960 / w);
  g.setTransform(sc, 0, 0, 1, cv.width / 2, cv.height / 2 + 2);
  g.fillText(text, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 4;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// ------------------------------------------------------------------ shader
const FRAG_PARS = /* glsl */ `
varying vec4 vK;
uniform sampler2D uSign;
uniform vec4 uSignR;
uniform vec3 uGlassLo, uGlassHi, uFrame, uFrameL, uMortar;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
// distance to the nearest grid line of spacing s
float gridD(float x, float s) { float f = fract(x / s); return min(f, 1.0 - f) * s; }
vec3 glassTone(float t, float h) { return mix(uGlassLo, uGlassHi, 0.18 + 0.5 * t * t) * (0.88 + 0.24 * h) + uHorizon * 0.05; }
`;

const FRAG_MAIN = /* glsl */ `
float kind = floor(vK.x + 0.5);
vec3 P = vWorld;
float u = abs(n.x) > abs(n.z) ? P.z : P.x;
float au = max(fwidth(u), 1e-4), ay = max(fwidth(P.y), 1e-4);
vec3 base = vColor;
float glow = 0.0;                         // night light share on this pixel
vec3 glowC = vec3(1.0, 0.6, 0.32);       // warm interiors, as buildings.js
if (kind < 0.5) {
  albedo = base * (0.95 + 0.09 * vnoise(P.xz * 0.6 + P.y * 0.45));
} else if (kind < 1.5) {
  // ---------------- brick: light mortar, per-brick tint, faded to the average when courses are sub-pixel
  float c = P.y / 0.0677, row = floor(c);
  float bu = u / 0.203 + 0.5 * mod(row, 2.0);
  float fineB = clamp(0.3 / max(fwidth(c), 1e-4) - 0.2, 0.0, 1.0);
  vec3 br = base * mix(0.9, 1.07, smoothstep(5.0, 17.0, P.y)) * (0.93 + 0.12 * vnoise(vec2(u, P.y) * 0.35));
  vec3 brD = br * (0.88 + 0.22 * hash2(vec2(floor(bu), row)));
  float joint = max(thin(gridD(c, 1.0) * 0.0677, 0.006, ay), thin(gridD(bu, 1.0) * 0.203, 0.006, au));
  brD = mix(brD, uMortar, joint);
  albedo = mix(mix(br, uMortar, 0.05), brD, fineB);
  float mode = floor(vK.y + 0.5);
  float win = 0.0, frame = 0.0, wy = 0.0, dark = 1.0;
  vec2 cell = vec2(0.0);
  if (mode == 1.0) {
    // bar: continuous lower ribbon window under the blades; the upper row is a near-continuous ribbon of 2.24 m panes
    // between thin light mullions on a 2.4 m pitch (c03, b01)
    float rb = inside(P.y, 8.5, 10.25, ay);
    float mr = thin(gridD(u, 1.5), 0.035, au);
    float px = (fract(u / 2.4) - 0.5) * 2.4;
    float pw = inside(P.y, 12.65, 14.0, ay) * inside(abs(px), -1.0, 1.12, au);
    float pf = inside(P.y, 12.55, 14.1, ay) * inside(abs(px), -1.0, 1.2, au);
    win = max(rb * (1.0 - mr), pw);
    frame = max(rb * mr, pf - pw);
    dark = mix(1.0, 0.5, rb);
    wy = rb > 0.5 ? (P.y - 8.5) / 1.75 : (P.y - 12.65) / 1.35;
    cell = rb > 0.5 ? vec2(floor(u / 3.0), 1.0) : vec2(floor(u / 2.4), 2.0);
    shadeK *= 1.0 - 0.25 * inside(P.y, 10.25, 10.45, ay);       // blade shadow line under the window head
  } else if (mode == 2.0) {
    // narrow vertical windows, 4.2 m floors
    float fy = P.y - floor((P.y + 0.8) / 4.2) * 4.2 + 0.8;
    float px = (fract(u / 2.9) - 0.5) * 2.9;
    float ok = step(0.5, P.y);
    win = ok * inside(fy, 1.0, 3.5, ay) * inside(abs(px), -1.0, 0.36, au);
    frame = ok * inside(fy, 0.92, 3.58, ay) * inside(abs(px), -1.0, 0.44, au) - win;
    wy = (fy - 1.0) / 2.5;
    cell = vec2(floor(u / 2.9), floor((P.y + 0.8) / 4.2));
  }
  vec3 g = glassTone(clamp(wy, 0.0, 1.0), hash2(cell + 3.0)) * dark;
  albedo = mix(albedo, uFrame, clamp(frame, 0.0, 1.0));
  albedo = mix(albedo, g, win);
  glow = win * step(hash2b(cell * 1.37 + 11.0), 0.55) * (0.22 + 0.3 * hash2(cell + 23.0));
} else if (kind < 2.5 || kind > 9.5) {
  // ---------------- glass curtain walls (mullion spacing vK.y, transom spacing vK.z, frame style vK.w) and the gallery
  bool gal = kind > 9.5;
  float ms = gal ? 1.5 : max(vK.y, 0.3), ts = gal ? 12.0 : max(vK.z, 0.3);
  float st = floor(vK.w + 0.5);
  float hwm = gal ? 0.035 : st == 1.0 ? 0.085 : 0.045;
  float mul = thin(gridD(u, ms), hwm, au);
  float tr = thin(gridD(P.y, ts), hwm * 0.9, ay);
  float fy = fract(P.y / ts);
  vec2 cell = vec2(floor(u / ms), floor(P.y / ts));
  float h = hash2(cell + 5.0);
  vec3 g = glassTone(fy, h);
  if (st == 1.0) g = mix(g, vec3(0.36, 0.42, 0.47), 0.5);              // light reflective panes on the bays
  if (st == 0.0) g *= 0.85;
  vec3 fr = st == 1.0 ? uFrameL : st == 0.0 ? uFrame * 0.55 : uFrame;
  if (gal) {
    // double-height gallery: dark interior, a mezzanine slab line, an exterior louvre band across the upper panes
    g = mix(uGlassLo * 0.6, uGlassHi * 0.55, smoothstep(-1.0, 6.0, P.y)) * (0.9 + 0.2 * hash2(vec2(floor(u / 1.5), 7.0))) + uHorizon * 0.04;
    float slab = inside(P.y, 3.15, 3.55, ay);
    g = mix(g, uFrame * 0.42, slab);
    float lv = inside(P.y, 4.55, 5.9, ay) * thin(gridD(P.y - 4.55, 0.27), 0.03, ay);
    tr = max(tr, lv);
    fr = uFrameL;
  }
  albedo = mix(g, fr, max(mul, tr));
  // night: the 24-hour gallery is one long lit strip with rows of ceiling lights; the glass rooms mostly lit, room by
  // room (three panes wide, one 4.2 m floor high), not pane by pane
  vec2 room = vec2(floor(u / (ms * 3.0)), floor((P.y + 0.6) / 4.2));
  float lit = gal ? 1.0 : step(hash2b(room * 1.37 + 11.0), st == 2.0 ? 0.85 : st == 1.0 ? 0.8 : 0.6);
  float bay = hash2(vec2(floor(u / 1.5), 3.0));
  float lv = gal ? (0.17 + 0.16 * thin(gridD(P.y - 0.6, 4.0), 0.22, ay) + 0.08 * smoothstep(1.0, 3.0, fract(P.y / 3.4) * 3.4)) * (0.7 + 0.45 * bay)
                 : (0.15 + 0.24 * hash2(room + 23.0)) * (st == 0.0 ? 0.7 : st == 1.0 ? 0.65 : 1.0);
  glow = (1.0 - max(mul, tr)) * lit * lv;
  if (gal) glowC = vec3(1.0, 0.68, 0.4);
} else if (kind < 3.5) {
  // ---------------- metal panels: horizontal seams every vK.y, vertical joints every 3 m
  float sp = max(vK.y, 0.3);
  vec2 cell = vec2(floor(u / 3.0), floor(P.y / sp));
  albedo = base * (0.94 + 0.08 * hash2(cell + 9.0)) * mix(0.93, 1.04, smoothstep(15.0, 26.0, P.y));
  albedo *= 1.0 - 0.22 * thin(gridD(P.y, sp), 0.03, ay) - 0.1 * thin(gridD(u, 3.0), 0.02, au);
} else if (kind < 4.5) {
  // ---------------- vertical ribbed / perforated silver screen
  float f = fract(u / 0.45);
  float rib = smoothstep(0.0, 0.15, f) * (1.0 - smoothstep(0.45, 0.6, f));
  float k = clamp(0.12 / au - 0.3, 0.0, 1.0);
  albedo = base * mix(0.96, 0.84 + 0.2 * rib, k) * (0.96 + 0.06 * vnoise(vec2(u * 0.2, P.y * 0.3)));
} else if (kind < 5.5) {
  // ---------------- roof membrane
  albedo = base * (0.88 + 0.16 * fbm3(P.xz * 0.13));
  albedo *= 1.0 - 0.06 * thin(gridD(P.x, 1.83), 0.03, max(fwidth(P.x), 1e-4));
} else if (kind < 6.5) {
  // ---------------- solar panels: dark cells, light grid, sky sheen on the face
  float gx = thin(gridD(P.x, 1.0), 0.025, max(fwidth(P.x), 1e-4)), gz = thin(gridD(P.z + P.y, 0.8), 0.02, max(fwidth(P.z), 1e-4));
  albedo = mix(base, uFrame * 0.6, max(gx, gz) * 0.6) + uHorizon * 0.08 * smoothstep(0.3, 0.9, n.y);
} else if (kind < 7.5) {
  // ---------------- foliage: leaf dabs, darker toward the heart, lighter where the crown faces the sky
  float d = fbm3(P.xz * 1.3 + P.y * 0.9);
  float dab = vnoise(P.xz * 2.4 + vec2(P.y * 1.9, -P.y * 1.3));
  albedo = base * (0.62 + 0.55 * d) * (0.72 + 0.36 * smoothstep(-0.5, 0.9, n.y)) * (0.72 + 0.46 * smoothstep(0.3, 0.7, dab));
  shadeK *= 0.85 + 0.15 * d;
} else if (kind < 8.5) {
  // ---------------- roof garden: sedum and grass patches between grey pavers (vK.y = 1: pavers only)
  vec2 q = P.xz;
  float jx = thin(gridD(q.x, 0.6), 0.012, max(fwidth(q.x), 1e-4)), jz = thin(gridD(q.y, 0.6), 0.012, max(fwidth(q.y), 1e-4));
  vec3 pav = vec3(0.49, 0.48, 0.45) * (0.92 + 0.12 * hash2(floor(q / 0.6))) * (1.0 - 0.25 * max(jx, jz));
  float plant = vK.y > 0.5 ? 0.0 : smoothstep(0.44, 0.5, fbm3(q * 0.16 + 3.0) + 0.1 * step(68.0, -q.x + 136.0));
  float m = fbm3(q * 0.9);
  vec3 sed = mix(base * 0.75, base * 1.35, m);
  sed = mix(sed, vec3(0.55, 0.42, 0.2), smoothstep(0.62, 0.7, fbm3(q * 0.35 + 9.0)));   // tan fountain grasses
  albedo = mix(pav, sed, plant);
} else {
  // ---------------- name band (kind 9)
  vec2 st2 = vec2((P.x - uSignR.x) / (uSignR.y - uSignR.x), (P.y - uSignR.z) / (uSignR.w - uSignR.z));
  float m = texture2D(uSign, vec2(st2.x, st2.y)).r;
  albedo = mix(base, vec3(0.042, 0.045, 0.05), m);
  glow = 0.1 * (1.0 - m);
  glowC = vec3(1.0, 0.72, 0.46);
}
emissive += glowC * glow * uNight;
`;
