// G. Wayne Clough Undergraduate Learning Commons (CULC), Bohlin Cywinski Jackson, 2011. See research/culc_green.md
// ("Rebuild 2026-12-08" has the measurements this file follows).
// Read from Tech Green: a ~100 m orange-red brick bar over a dark glazed gallery, one flat parapet line with a cable
// railing, two projecting glass bays that rise just above the parapet and a third (bay C) flush with it. Behind the
// roof garden: a brick L5 storey, two V-roofed light pods, a big glass pavilion under a V roof cantilevered ~10 m west
// over bay C, and the tall light-grey metal upper volume with solar rows, the dominant band over the bar. North: the
// bar's end is glazed over the porch, and east of it one glass curtain wall rises to the L5 roof. South: the glass
// corner box, standing ~1 m over the parapet, with a louvre sunscreen springing from its top and cantilevering 5 m over
// the entrance plaza; a louvre pergola, the L5 glass room under a flat white roof on round columns, Kaldi's storefront
// stepping up the plaza with silver screens above. The ground slopes; the building does not step.
// Everything stands on something: posts on the deck, cantilevers on beams that run back over a support.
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

// Datums (world y, metres). Heights from the photo measurements (b01 at ~10 px/m, b07, aerial), +-1.5 m.
const XB = 64.2, XG = 66.4;              // brick bar west face (OSM line); gallery glass under the 2.2 m overhang
const ZN = -52.5, ZS = 44.5;             // bar north face; bar south end = north face of the glass corner box
const YB0 = 6.5, YB1 = 16.5, YR = 16.0;  // bar underside, parapet coping top, roof deck (one level everywhere)
const XL5 = 80, YL5 = 20.6;              // set-back L5 storey: west wall line and roof
const YUP = 27.5, YSE = 29.0;            // light-grey upper volume roof, taller south-east box roof (b01, c08, 12e7010)
const BX0 = 63.6, BX1 = 78.7, BZ = 51.4; // glass corner box: west face, east face, south face
const YBX = YB1 + 0.9;                   // its top stands ~0.9 m over the bar's parapet (b01, b02, c02)
const XE = 107.8;                        // east face of the roof-top volumes (set back from the east facade)
const POD = [25.0, 22.4, 24.4];          // light pods' V roof: north tip, valley, south tip
const PX0 = 62.5;                        // west tip of the pavilion's V roof

export async function build(ctx) {
  const { THREE } = ctx;
  const H = ctx.heightAt;
  const osm = ctx.world.buildings.find((b) => b.id === 'r3178622');
  const yLow = (osm ? osm.y0 : -1.6) - 0.6;   // every wall starts below the lowest grade: no gap on the downhill side
  const C = (hex) => ctx.look.lin(hex);
  const col = {
    brick: C('#B07446'), glass: C('#3F5663'), glassLight: C('#8C9DA8'), alu: C('#A9B1B8'),
    aluLight: C('#C9D0D6'), white: C('#E2E5E6'), beam: C('#7D868E'), metal: C('#B9B7B0'), metalDark: C('#AEACA5'),
    concrete: C('#B8B6AE'), soffit: C('#9E9C95'), soffitL: C('#C4C8CA'), underside: C('#5A6066'), membrane: C('#DEDED8'),
    solar: C('#2B3646'), rail: C('#D9DDE0'), garden: C('#759249'), pavers: C('#C2BFB6'), spandrel: C('#B9C3C4'),
    signBand: C('#D3D8D8'), bedEdge: C('#55595C'), leaf: C('#4F7A33'), leafB: C('#5E8236'), leafFall: C('#8C8A3E'),
    shrub: C('#4C6A35'), grassTan: C('#B3A36C'), grassGreen: C('#64803C'), bark: C('#5A4A3E'), umbrella: C('#2F7D4A'),
    pole: C('#2A2A28'), vent: C('#E4E4DF'), door: C('#2B353C'),
  };
  const G = geoBuilder();
  // Thin parts get a bottom face so nothing reads hollow from below.
  const slab = (x0, x1, y0, y1, z0, z1, c, k = PLAIN) => G.box(x0, x1, y0, y1, z0, z1, c, k, c, PLAIN, 0, 0, 0, c);
  const yPl = H(71.2, 52.4), YE = yPl + 4.3;            // entrance soffit: 4.3 m clear over the south plaza (b07)
  const SIGN_R = [66.4, 77.1, YE + 0.35, YE + 0.75];    // name band on the spandrel above the doors

  // ---------------------------------------------------------------- ground floor (gallery, porch, north, east)
  // West gallery: floor-to-bar glazing; round concrete columns stand in the glass line under the 2.2 m overhang.
  // The double-height gallery paint (mezzanine line, louvre band) only where the grade is low enough for it; on the
  // higher south end the same glass is a plain single-storey wall.
  let zg = ZS;
  while (zg > -41.8 && H(XG, zg) > 2.0) zg -= 0.5;
  G.wall(XG, ZS, XG, zg, yLow, YB0, col.glass, GLASS, 1.5, 3.1, 0);
  G.wall(XG, zg, XG, -41.8, yLow, YB0, col.glass, GALLERY);
  G.hrect(XB, XG, ZN, ZS, YB0, false, col.soffit, PLAIN, 1);
  G.hrect(XG, 76.45, ZN, -41.8, YB0, false, col.soffit, PLAIN, 1);
  for (const z of [-34.5, -25.5, -16.5, -7.5, 1.5, 10.5, 19.5, 28.5, 37.5]) G.cyl(XG + 0.22, z, 0.48, yLow, YB0, 10, col.concrete, PLAIN);
  // NW porch: the bar cantilevers over it on three round columns (c08); the north entrance sits at the back.
  const porchCols = [[XB + 0.8, -51.0], [XB + 0.8, -44.0], [75.8, -51.8]];
  for (const [x, z] of porchCols) G.cyl(x, z, 0.5, yLow, YB0, 10, col.concrete, PLAIN);
  G.wall(XG, -41.8, 68.0, -41.8, yLow, YB0, col.glass, GLASS, 1.5, 3.1, 0);
  G.wall(74.1, -41.8, 76.35, -41.8, yLow, YB0, col.glass, GLASS, 1.5, 3.1, 0);
  G.box(68.0, 74.1, yLow, 4.1, -43.0, -41.8, col.glass, GLASS, col.alu, PLAIN, 1.52, 3.0, 2);   // entrance vestibule
  G.wall(68.0, -41.8, 74.1, -41.8, 4.1, YB0, col.glass, GLASS, 1.5, 3.1, 0);                     // glass over it
  G.wall(76.45, -41.8, 76.45, ZN, yLow, YB0, col.glass, GLASS, 1.5, 3.1, 0);
  // North face east of the porch: one glazed curtain wall; east of the L5 line it rises to the L5 roof (c08).
  const zN5 = ZN - (0.1 * (XL5 - 76.45)) / (109.1 - 76.45);
  G.wall(76.45, ZN, XL5, zN5, yLow, YB1, col.glass, GLASS, 1.6, 4.1, 0);
  G.wall(XL5, zN5, 109.1, ZN - 0.1, yLow, YL5, col.glass, GLASS, 1.6, 4.1, 0);
  // East face (narrow windows, SAH) and the SE link wing to Price Gilbert (party wall at x 116).
  G.wall(109.1, -52.6, 107.9, 21.7, yLow, YB1, col.brick, BRICK, 2);
  G.wall(107.9, 21.7, 116.4, 21.8, yLow, YB1, col.brick, BRICK, 2);
  G.wall(116.4, 21.8, 115.8, 47.4, yLow, YB1, col.brick, BRICK, 3);
  G.wall(115.8, 47.4, 107.7, 47.3, yLow, YB1, col.brick, BRICK, 2);
  G.wall(107.7, 47.3, 107.9, 48.8, yLow, YB1, col.brick, BRICK, 3);

  // ---------------------------------------------------------------- south face east of the box
  // The plaza climbs ~4.5 m eastward, so Kaldi's storefront steps up with it in seven bays (head 4 m over the local
  // grade) under a canopy lip; brick with narrow windows above; four silver screens stand 0.6 m off the wall on
  // brackets (b07, c05).
  const zS = (x) => 48.4 + (0.4 * (x - BX1)) / (107.9 - BX1);
  const NS = 7, sw = (107.9 - BX1) / NS, heads = [];
  for (let i = 0; i < NS; i++) {
    const xa = BX1 + i * sw, xb = xa + sw, xm = (xa + xb) / 2;
    const g = Math.max(H(xa + 0.3, zS(xa) + 0.8), H(xm, zS(xm) + 0.8), H(xb - 0.3, zS(xb) + 0.8));
    const head = Math.ceil((g + 4.0) * 10) / 10;
    heads.push(head);
    G.wall(xb, zS(xb), xa, zS(xa), yLow, head, col.glass, GLASS, 1.8, 30, 2);
    G.wall(xb, zS(xb), xa, zS(xa), head, YB1, col.brick, BRICK, 2);
    slab(xa, xb, head, head + 0.25, zS(xa) - 0.03, zS(xa) + 1.1, col.alu);
  }
  const headOver = (xa, xb) => Math.max(...heads.filter((_, i) => BX1 + (i + 1) * sw > xa && BX1 + i * sw < xb));
  for (const [xa, xb] of [[79.4, 84.9], [86.9, 92.4], [94.4, 99.9], [101.9, 107.4]]) {
    const zw = zS((xa + xb) / 2), y0 = headOver(xa, xb) + 0.8, y1 = YB1 - 0.15;
    G.box(xa, xb, y0, y1, zw + 0.6, zw + 0.68, col.alu, RIB, col.aluLight, PLAIN, 0, 0, 0, col.alu);
    slab(xa + 0.1, xb - 0.1, y1 - 0.12, y1, zw - 0.05, zw + 0.6, col.aluLight);
    slab(xa + 0.1, xb - 0.1, y0, y0 + 0.12, zw - 0.05, zw + 0.6, col.aluLight);
  }

  // ---------------------------------------------------------------- the brick bar
  G.wall(XB, ZS, XB, ZN, YB0, YB1, col.brick, BRICK, 1);
  // North end over the porch: a three-tier glass grid in light frames, a narrow brick return at the west corner (c08).
  G.wall(XB, ZN, XB + 1.5, ZN, YB0, YB1, col.brick, BRICK, 0);
  G.wall(XB + 1.5, ZN, 76.45, ZN, YB0, YB1, col.glassLight, GLASS, 1.6, 3.3, 1);
  // Light-grey sunshade blades on outriggers: two layered blades over the lower window row, one over the upper row.
  const lowerZ = [[ZN, 23.4], [33.2, ZS]], upperZ = [[ZN, -26.4], [-20.6, -1.4], [3.8, 23.4], [33.2, ZS]];
  for (const [y, d] of [[9.2, 0.95], [10.0, 0.75]]) {
    for (const [z0, z1] of lowerZ) slab(XB - d, XB, y, y + 0.07, z0, z1, col.aluLight);
  }
  for (const [z0, z1] of upperZ) slab(XB - 0.8, XB, 14.4, 14.47, z0, z1, col.aluLight);
  for (let z = -50; z < ZS - 0.5; z += 4.6) {
    if (z > 23 && z < 33.6) continue;
    slab(XB - 0.95, XB, 9.0, 10.1, z, z + 0.08, col.alu);
    if (!upperZ.some(([a, b]) => z > a && z < b - 0.1)) continue;
    slab(XB - 0.8, XB, 14.2, 14.47, z, z + 0.08, col.alu);
  }
  // Bays A and B: glass boxes projecting 3 m, from the top of the lower window row to 0.4 m above the coping, white
  // caps; silver screen on the south side (b01, g08, aerial).
  for (const [z0, z1] of [[-26.4, -20.6], [-1.4, 3.8]]) {
    const y0 = 10.5, y1 = YB1 + 0.4;
    G.wall(61.0, z1, 61.0, z0, y0, y1, col.glassLight, GLASS, (z1 - z0) / 2, (y1 - y0) / 3, 1);
    G.wall(61.0, z0, XB, z0, y0, y1, col.glassLight, GLASS, 1.6, (y1 - y0) / 3, 1);
    G.wall(XB, z1, 61.0, z1, y0, y1, col.alu, RIB);
    G.wall(XB, z0, XB, z1, YB1, y1, col.alu, PLAIN);            // back face above the coping
    G.hrect(61.0, XB, z0, z1, y0, false, col.alu, PLAIN);
    slab(60.9, XB, y1, y1 + 0.15, z0 - 0.1, z1 + 0.1, col.white);
  }
  // Bay C: glazed from the bar underside to the coping, four rows of glass with blades, flush white cap (b01).
  {
    const z0 = 23.4, z1 = 33.2, y1 = YB1 - 0.3;
    G.wall(61.0, z1, 61.0, z0, YB0, y1, col.glassLight, GLASS, (z1 - z0) / 5, (y1 - YB0) / 4, 1);
    G.wall(61.0, z0, XB, z0, YB0, y1, col.glassLight, GLASS, 1.6, (y1 - YB0) / 4, 1);
    G.wall(XB, z1, 61.0, z1, YB0, y1, col.alu, RIB);
    G.hrect(61.0, XB, z0, z1, YB0, false, col.soffit, PLAIN, 1);
    slab(60.9, XB, y1, YB1, z0 - 0.1, z1 + 0.1, col.white);
    for (const y of [8.85, 11.3, 13.75]) slab(60.15, 61.0, y, y + 0.07, z0, z1, col.aluLight);
  }

  // ---------------------------------------------------------------- glass corner box (b07, b02, c04)
  {
    // North return where the box steps 0.6 m west of the bar (closes the junction under and above the overhang).
    G.wall(BX0, ZS, XG, ZS, yLow, YB0, col.glass, GLASS, 1.4, 3.1, 0);
    G.wall(BX0, ZS, XB, ZS, YB0, YBX, col.alu, PLAIN);
    // West and east faces: glass from grade to the coping band; the box rises 0.9 m over the bar's parapet, so its
    // top edge is a glass upstand round the box-top terrace.
    const YG1 = YBX - 0.35;
    G.wall(BX0, BZ, BX0, ZS, yLow, YG1, col.glass, GLASS, 1.89, 2.2, 2);
    G.wall(BX0, BZ, BX0, ZS, YG1, YBX, col.alu, PLAIN);
    G.wall(BX1, 48.4, BX1, BZ, yLow, YG1, col.glass, GLASS, 1.89, 2.2, 2);
    G.wall(BX1, 48.4, BX1, BZ, YG1, YBX, col.alu, PLAIN);
    // South face: six rows of glass in eight 1.9 m bays over a light spandrel with the name band.
    const yG = YE + 1.1, st = (YG1 - yG) / 6;
    G.wall(BX1, BZ, BX0, BZ, yG, YG1, col.glass, GLASS, (BX1 - BX0) / 8, st, 2);
    G.wall(BX1, BZ, BX0, BZ, YE, yG, col.spandrel, PLAIN);
    G.wall(BX1, BZ, BX0, BZ, YG1, YBX, col.alu, PLAIN);
    G.box(SIGN_R[0], SIGN_R[1], SIGN_R[2], SIGN_R[3], BZ - 0.02, BZ + 0.04, col.signBand, SIGN, col.signBand, PLAIN, 0, 0, 0, col.signBand);
    slab(BX0 - 0.12, BX0 + 0.3, YE, YBX + 0.03, BZ - 0.3, BZ + 0.12, col.aluLight);
    slab(BX1 - 0.3, BX1 + 0.12, YE, YBX + 0.03, BZ - 0.3, BZ + 0.12, col.aluLight);
    // Recessed entrance: five pairs of glass doors behind two round columns.
    G.wall(77.7, 49.2, 64.6, 49.2, yLow, YE, col.door, GLASS, 2.62, 30, 0);
    G.wall(BX1, BZ, 77.7, BZ, yLow, YE, col.alu, PLAIN);
    G.wall(64.6, BZ, BX0, BZ, yLow, YE, col.alu, PLAIN);
    G.wall(77.7, BZ, 77.7, 49.2, yLow, YE, col.alu, PLAIN);
    G.wall(64.6, 49.2, 64.6, BZ, yLow, YE, col.alu, PLAIN);
    G.hrect(64.6, 77.7, 49.2, BZ, YE, false, col.soffit, PLAIN, 1);
    for (const x of [65.85, 76.9]) G.cyl(x, BZ - 0.55, 0.42, yLow, YE, 10, col.concrete, PLAIN);
    // Outrigger sunshades on small fins: one shelf wrapping the south face two rows up, two levels on the west face.
    {
      const y = yG + 2 * st;
      slab(BX0 - 0.2, BX1 + 0.2, y, y + 0.08, BZ + 0.12, BZ + 1.0, col.aluLight);
      for (let x = BX0 + 0.9; x < BX1; x += 1.89) slab(x, x + 0.06, y - 0.28, y, BZ, BZ + 1.0, col.alu);
    }
    for (const y of [yG + 2 * st, yG + 4 * st]) {
      slab(BX0 - 1.0, BX0, y, y + 0.08, ZS + 0.4, BZ - 0.3, col.aluLight);
      for (let z = ZS + 1.2; z < BZ - 0.5; z += 1.89) slab(BX0 - 1.0, BX0, y - 0.28, y, z, z + 0.06, col.alu);
    }
    // Louvre sunscreen springing from the top of the box: eleven outriggers on two cross beams, the south one on short
    // stubs on the box's south upstand, the north one on posts on the box-top terrace (2.1 m clear under it). It
    // cantilevers 5 m south over the entrance plaza and a little past the box to the west and east (b07, c02, aerial).
    const x0 = 60.6, x1 = 80.5, z0 = 48.9, z1 = 56.4, yN = 18.6, yS = 18.3, d = 0.42;
    const yAt = (z) => yN + ((yS - yN) * (z - z0)) / (z1 - z0);
    for (const [zb, yb] of [[49.3, YR], [BZ - 0.18, YBX]]) {
      const yt = yAt(zb) - d + 0.02;
      slab(x0, x1, yt - 0.3, yt, zb - 0.12, zb + 0.12, col.beam);
      for (const x of [64.4, 71.2, 78.0]) G.cyl(x, zb, 0.13, yb, yt - 0.3, 8, col.beam, PLAIN);
    }
    for (let i = 0; i < 11; i++) {
      const x = x0 + 0.3 + ((x1 - x0 - 0.6) * i) / 10;
      plate(G, [[x - 0.09, z1], [x + 0.09, z1], [x + 0.09, z0], [x - 0.09, z0]], [yS, yS, yN, yN], d, col.beam, col.beam);
    }
    for (let z = z0 + 0.25; z < z1 - 0.1; z += 0.46) {
      const y = yAt(z) + 0.06, w = 0.13;
      plate(G, [[x0, z + w], [x1, z + w], [x1, z - w], [x0, z - w]], [y - 0.16, y - 0.16, y + 0.16, y + 0.16], 0.04, col.aluLight, col.aluLight);
    }
    plate(G, [[x0, z1 + 0.05], [x1, z1 + 0.05], [x1, z1 - 0.05], [x0, z1 - 0.05]], [yS + 0.15, yS + 0.15, yS + 0.15, yS + 0.15], 0.34, col.beam, col.beam);
  }

  // ---------------------------------------------------------------- roof: deck, parapet, railing
  const deck = [XB, ZN, 109.1, -52.6, 107.9, 21.7, 116.4, 21.8, 115.8, 47.4, 107.7, 47.3, 107.9, 48.8, BX1, 48.4, BX1, BZ, BX0, BZ, BX0, ZS, XB, ZS];
  const nD = deck.length / 2;
  G.hpoly(deck, YR, col.membrane, ROOF);
  const inner = offsetRing(deck, 0.35), mid = offsetRing(deck, 0.18);
  // Edges 7-10 are the glass box's upstand (top YBX): no railing there, the 1.4 m glass parapet is the guard.
  const tall = (i) => i >= 7 && i <= 10;
  for (let i = 0; i < nD; i++) {
    const j = (i + 1) % nD, yt = tall(i) ? YBX : YB1;
    G.wall(inner[j * 2], inner[j * 2 + 1], inner[i * 2], inner[i * 2 + 1], YR, yt, col.concrete, PLAIN);
    G.poly([[deck[i * 2], yt, deck[i * 2 + 1]], [deck[j * 2], yt, deck[j * 2 + 1]], [inner[j * 2], yt, inner[j * 2 + 1]], [inner[i * 2], yt, inner[i * 2 + 1]]], [0, 1, 0], col.aluLight, PLAIN);
    // Cable railing (c11) on every open edge of the deck; edge 0 stops at the L5 glass, edges 1 and 3 run inside L5,
    // behind the upper volume or into Price Gilbert.
    if (i === 0) rail(G, mid[0], mid[1], XL5, mid[1], col.rail);
    else if (i !== 1 && i !== 3 && !tall(i)) rail(G, mid[i * 2], mid[i * 2 + 1], mid[j * 2], mid[j * 2 + 1], col.rail);
  }
  // End faces where the box's upstand steps down to the bar's parapet (vertex 7: low edge 6; vertex 11: low edge 11).
  for (const [v, e] of [[7, 6], [11, 11]]) {
    const f = (e + 1) % nD, hx = (deck[e * 2] + deck[f * 2]) / 2 - deck[v * 2], hz = (deck[e * 2 + 1] + deck[f * 2 + 1]) / 2 - deck[v * 2 + 1];
    G.poly([[deck[v * 2], YB1, deck[v * 2 + 1]], [inner[v * 2], YB1, inner[v * 2 + 1]], [inner[v * 2], YBX, inner[v * 2 + 1]], [deck[v * 2], YBX, deck[v * 2 + 1]]], [hx, 0, hz], col.concrete, PLAIN);
  }

  // ---------------------------------------------------------------- roof garden and terraces (aerial, b06, c16)
  // Sedum and gravel base over the bar's roof strip, a 2 m paver path, raised beds with dark edges, small trees,
  // fountain grasses; paved terraces at the south end and on the box top with bistro tables and planters.
  const GX0 = XB + 0.35, GZ0 = ZN + 0.35;
  G.hrect(GX0, XL5, GZ0, 33.2, YR + 0.03, true, col.garden, GARDEN, 0);
  G.hrect(70.6, 72.6, GZ0, 33.2, YR + 0.06, true, col.pavers, GARDEN, 1);
  G.hrect(GX0, XL5, 33.2, 45.0, YR + 0.03, true, col.pavers, GARDEN, 1);
  G.hrect(BX0 + 0.35, BX1 - 0.35, 45.0, BZ - 0.35, YR + 0.03, true, col.pavers, GARDEN, 1);
  G.hrect(BX1 - 0.35, XE, 45.0, 48.05, YR + 0.03, true, col.pavers, GARDEN, 1);
  const bed = (x0, x1, z0, z1, h = 0.45) => G.box(x0, x1, YR, YR + h, z0, z1, col.bedEdge, PLAIN, col.garden, GARDEN, 0, 0, 0, null, 2);
  const segs = [[-51.4, -42.6], [-40.6, -31.8], [-29.8, -21.0], [-19.0, -10.2], [-8.2, 0.6], [2.6, 11.4], [13.4, 22.2], [24.2, 32.6]];
  const trees = [];
  let seed = 0;
  segs.forEach(([z0, z1], k) => {
    bed(65.3, 69.9, z0, z1);
    const east = z1 < 12 || z0 > 34;
    if (east) bed(73.6, 79.3, z0, z1);
    // west beds: trees outside the pavilion's cantilever, grasses elsewhere; east beds: grasses between the pods
    if (k <= 4) trees.push([67.6, (z0 + z1) / 2 + (k % 2 ? 1.2 : -1.2)]);
    else for (const f of [0.25, 0.7]) grass(G, 67.6 + (f - 0.5) * 2, YR + 0.45, z0 + (z1 - z0) * f, seed++, col);
    if (east) {
      if (k <= 1) trees.push([76.4, (z0 + z1) / 2]);
      else for (const f of [0.3, 0.75]) grass(G, 76.4 + (f - 0.5), YR + 0.45, z0 + (z1 - z0) * f, seed++, col);
    }
  });
  // South-west terrace: a tree bed by the parapet, the grass bed under the pergola, bistro tables, box-top planters.
  bed(65.2, 68.6, 36.0, 40.0, 0.6);
  trees.push([66.9, 38.0]);
  bed(72.8, 79.4, 35.8, 42.6);
  for (const [x, z] of [[74.3, 37.4], [77.6, 37.2], [75.8, 40.9], [78.4, 41.2]]) grass(G, x, YR + 0.45, z, seed++, col);
  bed(66.2, 68.8, 47.0, 48.2);
  bed(74.0, 76.6, 48.9, 50.1);
  grass(G, 67.5, YR + 0.45, 47.6, seed++, col);
  grass(G, 75.3, YR + 0.45, 49.5, seed++, col);
  for (const [x, z] of [[69.6, 36.4], [69.9, 41.6], [69.0, 47.9], [72.6, 48.9], [70.8, 44.3]]) {
    G.cyl(x, z, 0.05, YR, YR + 0.72, 5, col.alu, PLAIN);
    G.cyl(x, z, 0.36, YR + 0.72, YR + 0.76, 8, col.alu, PLAIN, true);
  }
  trees.forEach(([x, z], i) => roofTree(G, x, z, i, i === 2 ? col.leafFall : i % 3 === 1 ? col.leafB : col.leaf, col, YR + 0.45));

  // ---------------------------------------------------------------- L5, pods, pavilion, pergola, upper volumes
  // L5: brick storey with punched windows set back behind the garden; flat white membrane roof. At the north end it
  // runs out to the north curtain wall and the east facade, closed toward the roof strip behind the upper volume.
  const xE5 = 109.1 - (1.2 * 7.6) / 74.3;   // east facade line at z -45
  G.wall(XL5, 45.0, XL5, zN5, YR, YL5, col.brick, BRICK, 2);
  G.wall(109.1, -52.6, xE5, -45.0, YB1, YL5, col.metal, METAL, 1.5);
  G.wall(xE5, -45.0, XE, -45.0, YR, YL5, col.metal, METAL, 1.5);
  G.poly([[XL5, YL5, zN5], [109.1, YL5, -52.6], [xE5, YL5, -45.0], [XL5, YL5, -45.0]], [0, 1, 0], col.membrane, ROOF);
  G.hrect(XL5, 85.0, -45.0, 10.0, YL5, true, col.membrane, ROOF);
  G.hrect(XL5, 88.0, 10.0, 42.0, YL5, true, col.membrane, ROOF);
  // South end of L5: a glass room behind the screens; five round columns carry a flat white roof that cantilevers
  // 3 m past the screens (b07, b02, aerial).
  G.wall(XE, 45.0, XL5, 45.0, YR, YL5, col.glass, GLASS, 1.8, 30, 2);
  G.wall(XE, 42.0, XE, 45.0, YR, YL5, col.metal, METAL, 1.5);
  for (const x of [81.0, 87.5, 94.0, 100.5, 106.6]) G.cyl(x, 47.5, 0.25, YR, YL5, 10, col.white, PLAIN);
  plate(G, [[79.0, 51.6], [XE + 0.1, 51.6], [XE + 0.1, 42.0], [79.0, 42.0]], [21.0, 21.0, 21.0, 21.0], 0.4, col.white, col.soffitL, 0, 1);
  // Light-grey metal upper volume (seams every 1.5 m), the louvred penthouse at its north end, the taller SE box.
  G.box(85.0, XE, YR, YUP, -45.0, 10.0, col.metal, METAL, col.membrane, ROOF, 1.5);
  G.box(89.0, 99.0, YUP, YUP + 2.1, -44.4, -38.4, col.metal, METAL, col.membrane, ROOF, 0.3);
  G.box(88.0, XE, YR, YSE, 10.0, 42.0, col.metalDark, METAL, col.membrane, ROOF, 1.5);
  // Two north light pods on the L5 line (tips about y 25 in b01): glass west fronts under V roofs whose ends turn up; the roofs bear on the
  // upper volume's west wall and the glass.
  for (const [zA, zB] of [[-24.0, -12.0], [-4.0, 8.0]]) {
    const zf = zA + 4.5, yA = POD[0], yF = POD[1], yB = POD[2], t = 0.25;
    const yAt = (z) => (z < zf ? yA + ((yF - yA) * (z - zA)) / (zf - zA) : yF + ((yB - yF) * (z - zf)) / (zB - zf));
    glassUnder(G, 79.6, 84.9, zA + 0.8, zf, zB - 0.8, YR, (z) => yAt(z) - t + 0.02, col.glass);
    plate(G, [[78.2, zf], [85.0, zf], [85.0, zA], [78.2, zA]], [yF, yF, yA, yA], t, col.aluLight, col.soffitL);
    plate(G, [[78.2, zB], [85.0, zB], [85.0, zf], [78.2, zf]], [yB, yB, yF, yF], t, col.aluLight, col.soffitL);
  }
  // Glass pavilion behind bay C under a big V roof: square steel columns in the west glass, a valley beam, steel
  // outrigger beams on top; the roof cantilevers ~10 m west over the garden to about the bar's west face (b02, c02,
  // b06), dark grey underneath, and bears on the SE box to the east.
  {
    const zA = 12.0, zf = 29.0, zB = 34.0, yA = 25.0, yF = 22.0, yB = 23.6, t = 0.34;
    const yAt = (z) => (z < zf ? yA + ((yF - yA) * (z - zA)) / (zf - zA) : yF + ((yB - yF) * (z - zf)) / (zB - zf));
    glassUnder(G, 73.0, 87.9, 13.0, zf, 33.0, YR, (z) => yAt(z) - t + 0.02, col.glass);
    plate(G, [[PX0, zf], [88.0, zf], [88.0, zA], [PX0, zA]], [yF, yF, yA, yA], t, col.aluLight, col.underside, 0, 1);
    plate(G, [[PX0, zB], [88.0, zB], [88.0, zf], [PX0, zf]], [yB, yB, yF, yF], t, col.aluLight, col.underside, 0, 1);
    for (const z of [13.2, 18.2, 23.2, 28.2, 32.8]) G.box(72.85, 73.15, YR, yAt(z) - t + 0.06, z - 0.15, z + 0.15, col.beam, PLAIN, null);
    slab(PX0, 87.9, yF - t - 0.35, yF - t + 0.05, zf - 0.15, zf + 0.15, col.beam);
    for (const x of [PX0 + 0.6, 67.8, 72.5, 77.0, 81.5, 86.0]) {
      plate(G, [[x - 0.1, zf], [x + 0.1, zf], [x + 0.1, zA], [x - 0.1, zA]], [yF + 0.3, yF + 0.3, yA + 0.3, yA + 0.3], 0.3, col.beam, col.beam);
      plate(G, [[x - 0.1, zB], [x + 0.1, zB], [x + 0.1, zf], [x - 0.1, zf]], [yB + 0.3, yB + 0.3, yF + 0.3, yF + 0.3], 0.3, col.beam, col.beam);
    }
  }
  // Louvre pergola over the grass bed south of the pavilion: sloping steel beams on round posts at the west, bearing
  // on the L5 wall at the east; horizontal blades on top (b06, aerial).
  {
    const xw = 72.0, yE = 20.3, yW = 19.6, yAt = (x) => yW + ((yE - yW) * (x - xw)) / (XL5 - xw);
    for (const z of [35.4, 39.2, 43.0]) {
      plate(G, [[xw, z + 0.1], [XL5, z + 0.1], [XL5, z - 0.1], [xw, z - 0.1]], [yW, yE, yE, yW], 0.3, col.beam, col.beam);
      G.cyl(xw + 0.4, z, 0.12, YR, yAt(xw + 0.4) - 0.28, 8, col.beam, PLAIN);
    }
    for (let x = xw + 0.25; x < XL5 - 0.15; x += 0.45) {
      const y = yAt(x) + 0.1;
      plate(G, [[x - 0.17, 43.4], [x + 0.17, 43.4], [x + 0.17, 35.0], [x - 0.17, 35.0]], [y + 0.07, y - 0.07, y - 0.07, y + 0.07], 0.04, col.aluLight, col.aluLight);
    }
  }
  // Solar: PV rows tilted ~12 deg south on low racks with walkways (aerial, c10), white round vents, and seven steep
  // solar hot-water collector racks on the SE box.
  for (let z = -37.5; z < 8.4; z += 2.6) {
    const lo = YUP + 0.3, hi = lo + 0.34;
    plate(G, [[86.0, z + 1.6], [XE - 0.6, z + 1.6], [XE - 0.6, z], [86.0, z]], [lo, lo, hi, hi], 0.06, col.solar, col.underside, SOLAR);
    for (const x of [86.5, 96.6, XE - 1.1]) G.box(x, x + 0.1, YUP, lo + 0.12, z + 0.7, z + 0.8, col.alu, PLAIN, null);
  }
  for (const z of [-30, -18, -6, 4]) G.cyl(85.6, z, 0.28, YUP, YUP + 0.7, 8, col.vent, PLAIN, true);
  for (let i = 0; i < 7; i++) {
    const x0 = 89.0 + i * 2.65, x1 = x0 + 2.2, z0 = 35.0, z1 = 36.6, lo = YSE + 0.3, hi = lo + 1.6;
    plate(G, [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], [lo, lo, hi, hi], 0.1, col.solar, col.underside, SOLAR);
    for (const x of [x0 + 0.1, x1 - 0.18]) {
      G.box(x, x + 0.08, YSE, hi - 0.05, z0 + 0.05, z0 + 0.13, col.alu, PLAIN, null);
      G.box(x, x + 0.08, YSE, lo, z1 - 0.15, z1 - 0.07, col.alu, PLAIN, null);
    }
  }
  for (const [x, z] of [[92, 20], [100, 24], [104, 15]]) G.cyl(x, z, 0.3, YSE, YSE + 0.6, 8, col.vent, PLAIN, true);

  // ---------------------------------------------------------------- around the base
  // Planting strip in front of the gallery (c03: low shrubs behind the stone wall at x 50).
  for (let z = -40; z < 42; z += 3.1) {
    const h = 0.75 + 0.35 * hash(z, 3), x = 59.3 + 1.2 * (hash(z, 7) - 0.5);
    shrub(G, x, H(x, z), z, 1.7 + 0.5 * hash(z, 5), h, col.shrub, i2(z));
  }
  // Paving (b07, c02, c08): the terrain's own 5 m triangles clipped to each rectangle and lifted 0.2 m (the ground's
  // footway ribbons rise up to 0.14 m over the terrain on this slope), with a curb down into the ground on every
  // clipped edge. The terrain is planar per triangle, so clipped corners still sit exactly on it.
  const T = ctx.terrain, dx = T.dx, LIFT = 0.2;
  const P = (x, z, d = LIFT) => [x, H(x, z) + d, z];
  const pave = (x0, z0, x1, z1) => {
    // Walkable tops so feet stand on the paving, not 0.2 m under it: in each 5 m grid square, cells small enough that
    // neighbouring tops differ by about 0.1 m (steep squares get up to 5 x 5), each at the paving height at its centre.
    for (let i = Math.floor((x0 - T.x0) / dx); i < Math.ceil((x1 - T.x0) / dx); i++) {
      for (let j = Math.floor((z0 - T.z0) / dx); j < Math.ceil((z1 - T.z0) / dx); j++) {
        const xa = Math.max(x0, T.x0 + i * dx), xb = Math.min(x1, T.x0 + (i + 1) * dx), za = Math.max(z0, T.z0 + j * dx), zb = Math.min(z1, T.z0 + (j + 1) * dx);
        if (xb - xa < 0.05 || zb - za < 0.05) continue;
        const hs = [H(xa, za), H(xb, za), H(xa, zb), H(xb, zb)], n = Math.min(5, Math.max(1, Math.ceil((Math.max(...hs) - Math.min(...hs)) / 0.1)));
        for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
          const cx0 = xa + ((xb - xa) * a) / n, cx1 = xa + ((xb - xa) * (a + 1)) / n, cz0 = za + ((zb - za) * b) / n, cz1 = za + ((zb - za) * (b + 1)) / n;
          const y = H((cx0 + cx1) / 2, (cz0 + cz1) / 2);
          ctx.collide.addPolygon(new Float32Array([cx0, cz0, cx1, cz0, cx1, cz1, cx0, cz1]), { top: y + LIFT, bottom: y - 0.5, id: 'culc:pave' });
        }
      }
    }
    const cut = (pg, ax, v, s) => {   // keep the part of polygon pg with s * (p[ax] - v) >= 0
      const out = [];
      for (let k = 0; k < pg.length; k++) {
        const p = pg[k], q = pg[(k + 1) % pg.length], dp = s * (p[ax] - v), dq = s * (q[ax] - v);
        if (dp >= 0) out.push(p);
        if (dp * dq < 0) {
          const t = dp / (dp - dq), r = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
          r[ax] = v;
          out.push(r);
        }
      }
      return out;
    };
    const edges = [[0, x0, [-1, 0, 0]], [0, x1, [1, 0, 0]], [1, z0, [0, 0, -1]], [1, z1, [0, 0, 1]]];
    for (let i = Math.floor((x0 - T.x0) / dx); i < Math.ceil((x1 - T.x0) / dx); i++) {
      for (let j = Math.floor((z0 - T.z0) / dx); j < Math.ceil((z1 - T.z0) / dx); j++) {
        const xa = T.x0 + i * dx, za = T.z0 + j * dx;
        for (const tri of [[[xa, za], [xa, za + dx], [xa + dx, za]], [[xa + dx, za], [xa, za + dx], [xa + dx, za + dx]]]) {
          let pg = cut(cut(cut(cut(tri, 0, x0, 1), 0, x1, -1), 1, z0, 1), 1, z1, -1);
          if (pg.length < 3) continue;
          let ar = 0;
          for (let k = 0; k < pg.length; k++) { const q = pg[(k + 1) % pg.length]; ar += pg[k][0] * q[1] - q[0] * pg[k][1]; }
          if (Math.abs(ar) < 1e-4) continue;
          G.poly(pg.map(([x, z]) => P(x, z)), [0, 1, 0], col.pavers, GARDEN, 1);
          for (let k = 0; k < pg.length; k++) {
            const a = pg[k], b = pg[(k + 1) % pg.length];
            for (const [ax, v, nrm] of edges) {
              if (Math.abs(a[ax] - v) < 1e-6 && Math.abs(b[ax] - v) < 1e-6) G.poly([P(a[0], a[1], -0.1), P(b[0], b[1], -0.1), P(b[0], b[1]), P(a[0], a[1])], nrm, col.pavers, PLAIN);
            }
          }
        }
      }
    }
  };
  // South plaza, round the mapped lawn in front of Kaldi's (OSM w1453230959, x 77.7-88.1, z 56.7-68.8).
  pave(55, 45, 110, 56.7);
  pave(55, 56.7, 77.7, 65);
  pave(88.1, 56.7, 110, 60);
  // NW porch floor with a short apron, and the colonnade under the bar's overhang.
  pave(XB - 0.3, ZN - 1.5, 77.0, -41.8);
  pave(XB - 0.3, -41.8, XG, ZS);
  // Kaldi's Coffee outdoor seating on the south plaza: green umbrellas (c02, 2018).
  for (const [x, z] of [[82.2, 52.6], [86.6, 53.4], [91.0, 52.6]]) {
    const y = H(x, z) + LIFT;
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
  // Tops match what you see: the deck at YR, the railing ring, L5 and plate roofs; V roofs in 1 m strips that follow
  // the slope (within 0.4 m).
  const c = ctx.collide, low = yLow - 2, F = (a) => new Float32Array(a);
  c.addPolygon(F([XG, -41.8, 76.35, -41.8, 76.45, ZN, 109.1, -52.6, 107.9, 21.7, 116.4, 21.8, 115.8, 47.4, 107.7, 47.3, 107.9, 48.8,
    BX1, 48.4, BX1, BZ, 77.7, BZ, 77.7, 49.2, 64.6, 49.2, 64.6, BZ, BX0, BZ, BX0, ZS, XG, ZS]), { top: YR, bottom: low, id: 'culc:ground' });
  c.addBox(68.0 + 3.05, -42.4, 3.05, 0.6, 0, { top: 4.1, bottom: low, id: 'culc:vestibule' });
  // Bar overhang and porch roof: a body under YB0 walks beneath them. Bays, recess soffit.
  c.addPolygon(F([XB, ZN, 76.45, ZN, 76.45, -41.8, XG, -41.8, XG, ZS, XB, ZS]), { top: YR, bottom: YB0, id: 'culc:bar' });
  for (const [z0, z1] of [[-26.4, -20.6], [-1.4, 3.8]]) c.addPolygon(F([60.9, z0, XB, z0, XB, z1, 60.9, z1]), { top: YB1 + 0.55, bottom: 10.5, id: 'culc:bay' });
  c.addPolygon(F([60.9, 23.4, XB, 23.4, XB, 33.2, 60.9, 33.2]), { top: YB1, bottom: YB0, id: 'culc:bay' });
  c.addPolygon(F([64.6, 49.2, 77.7, 49.2, 77.7, BZ, 64.6, BZ]), { top: YR, bottom: YE, id: 'culc:box' });
  const ring = (r) => { const o = new Float32Array(r.length); for (let i = 0; i < r.length; i += 2) { o[i] = r[r.length - 2 - i]; o[i + 1] = r[r.length - 1 - i]; } return o; };
  c.addPolygon(F(deck), { holes: [ring(inner)], top: YB1 + 1.07, bottom: YR - 0.2, id: 'culc:parapet', walkable: false });
  for (const [x, z] of [...porchCols, [65.85, BZ - 0.55], [76.9, BZ - 0.55]]) c.addCircle(x, z, 0.5, { top: YB0, bottom: low, id: 'culc:col', walkable: false }, 8);
  for (const z of [-34.5, -25.5, -16.5, -7.5, 1.5, 10.5, 19.5, 28.5, 37.5]) c.addCircle(XG + 0.22, z, 0.48, { top: YB0, bottom: low, id: 'culc:col', walkable: false }, 8);
  // Roof-top volumes.
  c.addPolygon(F([XL5, zN5, 109.1, -52.6, xE5, -45, XL5, -45]), { top: YL5, bottom: YR - 0.4, id: 'culc:l5' });
  c.addPolygon(F([XL5, -45, 85, -45, 85, 10, 88, 10, 88, 42, XE, 42, XE, 45, XL5, 45]), { top: YL5, bottom: YR - 0.4, id: 'culc:l5' });
  c.addPolygon(F([79, 42, XE + 0.1, 42, XE + 0.1, 51.6, 79, 51.6]), { top: 21.0, bottom: YL5, id: 'culc:l5roof' });
  c.addPolygon(F([85, -45, XE, -45, XE, 10, 85, 10]), { top: YUP, bottom: YR - 0.4, id: 'culc:upper' });
  c.addPolygon(F([89, -44.4, 99, -44.4, 99, -38.4, 89, -38.4]), { top: YUP + 2.1, bottom: YUP - 0.1, id: 'culc:upper' });
  c.addPolygon(F([88, 10, XE, 10, XE, 42, 88, 42]), { top: YSE, bottom: YR - 0.4, id: 'culc:upper' });
  // V roof over glass (x xg0-xg1, full height) with an overhang to x0 (roof thickness t only).
  const vRoof = (xg0, xg1, x0, zA, zf, zB, yA, yF, yB, t, id) => {
    const yAt = (z) => (z < zf ? yA + ((yF - yA) * (z - zA)) / (zf - zA) : yF + ((yB - yF) * (z - zf)) / (zB - zf));
    for (let z = zA; z < zB - 1e-3; z += 1) {
      const z2 = Math.min(z + 1, zB), top = Math.max(yAt(z), yAt(z2));
      c.addPolygon(F([xg0, z, xg1, z, xg1, z2, xg0, z2]), { top, bottom: YR - 0.4, id });
      c.addPolygon(F([x0, z, xg0, z, xg0, z2, x0, z2]), { top, bottom: Math.min(yAt(z), yAt(z2)) - t - 0.2, id });
    }
  };
  for (const zA of [-24.0, -4.0]) vRoof(79.6, 85, 78.2, zA, zA + 4.5, zA + 12, POD[0], POD[1], POD[2], 0.25, 'culc:pod');
  vRoof(73, 88, PX0, 12, 29, 34, 25.0, 22.0, 23.6, 0.34, 'culc:pavilion');
  for (const [xa, xb] of [[72, 76], [76, XL5]]) c.addPolygon(F([xa, 35, xb, 35, xb, 43.4, xa, 43.4]), { top: 19.77 + (0.7 * (xb - 72)) / 8, bottom: 19.3, id: 'culc:pergola' });
  // Sunscreen: its underside is 2.1 m over the box-top terrace, so you walk beneath it.
  c.addPolygon(F([60.6, 48.9, 80.5, 48.9, 80.5, 56.4, 60.6, 56.4]), { top: 18.6, bottom: 17.85, id: 'culc:canopy' });
  for (const [x, z] of [[72.4, 35.4], [72.4, 39.2], [72.4, 43.0], [64.4, 49.3], [71.2, 49.3], [78.0, 49.3],
    [81.0, 47.5], [87.5, 47.5], [94.0, 47.5], [100.5, 47.5], [106.6, 47.5]]) c.addCircle(x, z, 0.25, { top: 21, bottom: YR - 0.2, id: 'culc:post', walkable: false }, 6);
  // PV rows on the upper volume stand 0.3-0.64 m proud of its roof.
  for (let z = -37.5; z < 8.4; z += 2.6) c.addPolygon(F([86, z, XE - 0.6, z, XE - 0.6, z + 1.6, 86, z + 1.6]), { top: YUP + 0.64, bottom: YUP - 0.1, id: 'culc:pv', walkable: false });
  for (const [x, z] of trees) c.addCircle(x, z, 0.3, { top: YR + 3, bottom: YR, id: 'culc:tree', walkable: false }, 6);

  // Nothing grows through the NW porch, the paved plaza, the canopy overhang or the gallery strip (trees load after us).
  ctx.treeless.push(
    F([XB - 0.5, ZN - 1.7, 77.2, ZN - 1.7, 77.2, -41.5, XB - 0.5, -41.5]),
    F([55, 45, 85, 45, 85, 65, 55, 65]),
    F([78.7, 48.4, 110, 48.8, 110, 60, 78.7, 60]),
    F([60.0, 33.0, XB, 33.0, XB, 57.0, 60.0, 57.0]),
    F([XB - 1.2, -41.5, XG, -41.5, XG, ZS, XB - 1.2, ZS]),
  );
  return group;
}

// ------------------------------------------------------------------ parts
// Cable railing along a parapet edge (c11): silver posts every ~1.2 m on the coping, three cables, a wide flat top
// rail, 1.07 m tall.
function rail(G, ax, az, bx, bz, c) {
  const L = Math.hypot(bx - ax, bz - az);
  if (L < 0.2) return;
  const ux = (bx - ax) / L, uz = (bz - az) / L;
  const band = (w, y, t) => plate(G, [[ax - uz * w, az + ux * w], [bx - uz * w, bz + ux * w], [bx + uz * w, bz - ux * w], [ax + uz * w, az - ux * w]], [y, y, y, y], t, c, c);
  band(0.06, YB1 + 1.07, 0.05);
  for (const h of [0.3, 0.55, 0.8]) band(0.01, YB1 + h, 0.015);
  const n = Math.max(1, Math.round(L / 1.2));
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
    G.box(x - 0.03, x + 0.03, YB1, YB1 + 1.02, z - 0.03, z + 0.03, c, PLAIN, null);
  }
}

// Thin slab: top corners [x, z] (counter-clockwise seen from above is not required), their heights, thickness.
// botLit = 1 paints night downlights on the underside.
function plate(G, xz, ys, t, cTop, cBot, kTop = 0, botLit = 0) {
  const T = xz.map(([x, z], i) => [x, ys[i], z]), B = xz.map(([x, z], i) => [x, ys[i] - t, z]);
  G.poly(T, [0, 1, 0], cTop, kTop);
  G.poly(B, [0, -1, 0], cBot, 0, botLit);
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

// Roof-garden tree standing in a raised bed whose top is y: trunk and a round crown of seven lumps (small trees,
// about 5-6 m wide), shaded as one soft mass (normals from the crown centre).
function roofTree(G, x, z, i, leaf, col, y) {
  const s = 0.8 + 0.2 * hash(i, 1);
  const R = 3.0 * s, cy = y + 1.7 * s + R * 0.75, C = [x, cy, z];
  G.cyl(x, z, 0.16, y - 0.1, cy, 6, col.bark, PLAIN);
  G.blob(x, cy + 0.25 * R, z, R * 0.6, R * 0.7, R * 0.6, leaf, i, false, C);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + hash(i, k) * 0.8, rr = R * (0.42 + 0.1 * hash(k, i)), r = R * (0.42 + 0.1 * hash(i + 3, k));
    G.blob(x + Math.cos(a) * rr, cy + R * (0.55 * hash(k + 9, i) - 0.3), z + Math.sin(a) * rr, r, r, r, leaf, i * 7 + k, false, C);
  }
}

// Fountain-grass mound on a bed (b06): tan plumes or green, about 1.3 m across.
function grass(G, x, y, z, seed, col) {
  const r = 0.5 + 0.2 * hash(seed, 2), h = 0.75 + 0.25 * hash(seed, 4);
  G.blob(x, y + h * 0.3, z, r, h, r * 1.15, hash(seed, 6) < 0.3 ? col.grassTan : col.grassGreen, seed + 50, true);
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
    // Axis-aligned box. Side kind params (a, b, d) apply to the four walls; cTop null = no top; cBot = bottom face
    // colour (none by default); ta = the top's first kind param.
    box(x0, x1, y0, y1, z0, z1, cs, ks, ct, kt = 0, a = 0, b = 0, d = 0, cb = null, ta = 0) {
      G.wall(x0, z1, x0, z0, y0, y1, cs, ks, a, b, d);
      G.wall(x1, z0, x1, z1, y0, y1, cs, ks, a, b, d);
      G.wall(x0, z0, x1, z0, y0, y1, cs, ks, a, b, d);
      G.wall(x1, z1, x0, z1, y0, y1, cs, ks, a, b, d);
      if (ct) G.hrect(x0, x1, z0, z1, y1, true, ct, kt, ta);
      if (cb) G.hrect(x0, x1, z0, z1, y0, false, cb, PLAIN);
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
  if (vK.y > 0.5) {
    // lit soffit: round downlights on a 3 m grid, a soft wash between them
    vec2 f = fract(P.xz / 3.0) - 0.5;
    glow = 0.05 + 0.45 * (1.0 - smoothstep(0.07, 0.15, length(f)));
    glowC = vec3(1.0, 0.8, 0.58);
  }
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
  albedo *= 1.0 - 0.06 * thin(gridD(P.y - 0.2, 1.354), 0.015, ay);   // faint horizontal joints scoring the brick (b01)
  float mode = floor(vK.y + 0.5);
  float win = 0.0, frame = 0.0, wy = 0.0, dark = 1.0;
  vec2 cell = vec2(0.0);
  if (mode == 1.0) {
    // bar: continuous lower ribbon window under the blades; the upper row is a near-continuous ribbon of 2.24 m panes
    // between thin light mullions on a 2.4 m pitch (c03, b01)
    float rb = inside(P.y, 8.6, 10.45, ay);
    float mr = thin(gridD(u, 1.5), 0.035, au);
    float px = (fract(u / 2.4) - 0.5) * 2.4;
    float pw = inside(P.y, 12.75, 14.25, ay) * inside(abs(px), -1.0, 1.12, au);
    float pf = inside(P.y, 12.65, 14.35, ay) * inside(abs(px), -1.0, 1.2, au);
    win = max(rb * (1.0 - mr), pw);
    frame = max(rb * mr, pf - pw);
    dark = mix(1.0, 0.5, rb);
    wy = rb > 0.5 ? (P.y - 8.6) / 1.85 : (P.y - 12.75) / 1.5;
    cell = rb > 0.5 ? vec2(floor(u / 3.0), 1.0) : vec2(floor(u / 2.4), 2.0);
    shadeK *= 1.0 - 0.25 * inside(P.y, 10.45, 10.65, ay);       // blade shadow line under the window head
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
    float slab = inside(P.y, 3.45, 3.85, ay);
    g = mix(g, uFrame * 0.42, slab);
    float lv = inside(P.y, 4.85, 6.2, ay) * thin(gridD(P.y - 4.85, 0.27), 0.03, ay);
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
  float plant = vK.y > 1.5 ? 1.0 : vK.y > 0.5 ? 0.0 : smoothstep(0.44, 0.5, fbm3(q * 0.16 + 3.0) + 0.1 * step(68.0, -q.x + 136.0));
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
