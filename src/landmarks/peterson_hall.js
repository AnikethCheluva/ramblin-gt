// Bud and Val Peterson Residence Hall (opened August 2026), 920 Curran St NW. research/peterson_hall.md.
// Not in OSM yet (only the construction landuse, already dropped by the lead), so the footprint is the research's
// rectangles measured on Esri z19 imagery: two 8-storey Z-shaped towers, each two offset 13 m bars, joined by a
// 1-storey dark glass entrance link with a roof terrace. Clad in a staggered light / mid / charcoal metal-panel
// checker with narrow recessed windows, weathering-steel (Corten) frames around full-height blue glass lounge
// stacks and on the bar ends, crowns rising above the parapet. The south-east bar sits on raked V-columns over a
// wood-soffit porch and a double-height glass multipurpose room. The site (lawn, gravel courtyard, herringbone brick
// walk, concrete aprons) is laid over the terrain where the construction dirt was.
// Three draw calls: the building (casts shadow), the grounds (same material) and the two lettered signs.
import { geoBuilder } from './crc.js';

export const meta = {
  key: 'peterson_hall',
  name: 'Peterson Residence Hall',
  osmIds: [],   // no OSM building yet; the construction landuse w1451249433 is dropped in core/data.js
  anchor: [-866.5, -597],
  facts: [
    'Opened August 2026 for first-year students',
    'About 860 beds in two eight-storey towers',
    'Clad in grey metal panels and weathering steel',
    'Home of Peterson Market, a 24/7 cashierless store',
  ],
};

// Surface kinds (aK.x); aK.yz = (s along the face, t = height above the pad) or world xz on the ground; aK.w = q.
const PANEL = 0, END = 1, CORTEN = 2, GLASS = 3, DGLASS = 4, ROOF = 5, PLAIN = 6, WOOD = 7, GROUND = 8, BULB = 9, LAMP = 10;

const H = 27.5, CROWN = 28.6, GF = 4.5, LIFT = 7.6, LINK_H = 5.0;
// Bars [x0, x1, z0, z1] (world metres, research table; NE snapped to share NW's north wall).
const NW = [-909.1, -866.4, -616.0, -602.4], NE = [-880.5, -835.3, -628.6, -616.0];
const SE = [-876.0, -830.9, -591.8, -579.5], SW = [-908.8, -864.9, -581.5, -568.9];
const LINK = [-876.0, -866.5, -602.4, -591.8];
const SITE = [-916, -816, -651, -555];

export async function build(ctx) {
  const { THREE } = ctx;
  const L = (h) => { const c = ctx.look.lin(h); return [c.r, c.g, c.b]; };
  const col = {
    w: [1, 1, 1], roof: L('#C9C9C4'), mech: L('#B4B6B4'), steel: L('#3A3A38'), wood: L('#B9834F'), conc: L('#CDC6BC'),
    bronze: L('#3B3530'), sign: L('#F2F2F0'), tan: L('#C8B08A'), trunk: L('#5E4E3E'), bulb: L('#F4E3B8'),
    leaf: [L('#9AA24A'), L('#C9A83A'), L('#7E9A45'), L('#B9B04A')], brick: L('#B98A70'),
  };
  const ringAt = (r) => new Float32Array([r[0], r[2], r[1], r[2], r[1], r[3], r[0], r[3]]);
  const P = ctx.terrain.ringStats(ringAt([-909, -831, -628, -569])).median;   // one floor level for both towers
  const gy = (x, z) => ctx.heightAt(x, z) - P;                              // local ground height
  const low = (r) => ctx.terrain.ringStats(ringAt(r)).min - P - 0.5;       // plinth below the lowest grade

  const G = geoBuilder();   // building
  const wall = (x0, z0, x1, z1, y0, y1, k, q = 0, c = col.w) => {
    const l = Math.hypot(x1 - x0, z1 - z0), nx = (z1 - z0) / l, nz = -(x1 - x0) / l;
    G.quad([[x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]], c, k, [[0, y0], [l, y0], [l, y1], [0, y1]], q, [nx, 0, nz]);
  };
  // Box with separate kinds on the long (north/south) and end (west/east) faces; edges run like a positive-area
  // ring so the normal (dz, -dx) points out.
  const box = (r, y0, y1, kL, kE, top = ROOF, qN = 0, qS = 0, qW = 0, qE = 0, c = col.w, ct = col.roof) => {
    const [x0, x1, z0, z1] = r;
    wall(x0, z0, x1, z0, y0, y1, kL, qN, c);   // north (normal -z)
    wall(x1, z1, x0, z1, y0, y1, kL, qS, c);   // south (+z)
    wall(x0, z1, x0, z0, y0, y1, kE, qW, c);   // west (-x)
    wall(x1, z0, x1, z1, y0, y1, kE, qE, c);   // east (+x)
    if (top !== null) G.quad([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], top === ROOF ? ct : c, top, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0, [0, 1, 0]);
  };

  // ---------------------------------------------------------------- the four bars
  // q on a long face: 1 = glazed ground floor (courtyard side). q on an end face: s of its window column.
  box(NW, low(NW), H, PANEL, END, ROOF, 0, 1, 8.6, 0);
  box(NE, low(NE), H, PANEL, END, ROOF, 0, 0, 0, 5.0);
  box(SW, low(SW), H, PANEL, END, ROOF, 1, 0, 7.6, 0);
  // South-east bar: body lifted over the porch, wood soffit underneath
  box(SE, LIFT, H, PANEL, END, ROOF, 0, 0, 0, 5.0);
  G.quad([[SE[0], LIFT, SE[2]], [SE[0], LIFT, SE[3]], [SE[1], LIFT, SE[3]], [SE[1], LIFT, SE[2]]], col.wood, WOOD, [[SE[0], SE[2]], [SE[0], SE[3]], [SE[1], SE[3]], [SE[1], SE[2]]], 0, [0, -1, 0]);
  const SE_END = [-840, SE[1] - 1.5, SE[2] + 1.2, SE[3] - 1.2], MPR = [-866, -840, -585.0, -580.6], PORCH_W = [-876, -866, -585.5, -581.5];
  box(SE_END, low(SE), LIFT, END, END, null, 0, 0, 0, 0);       // recessed charcoal east end under the lifted corner
  box(MPR, low(SE), LIFT, GLASS, GLASS, null);                  // double-height multipurpose room
  box([-852, -840, -585.2, -584.8], low(SE), LIFT, END, END, null);   // brick / charcoal porch back, east part
  box(PORCH_W, low(SE), LIFT, END, END, null);                  // porch back wall toward the link
  // raked V-columns along both long faces and under the lifted east corner
  for (const [x, z] of [[-869, -580.0], [-859, -580.0], [-850, -580.0], [-872, -591.3], [-862, -591.3], [-852, -591.3], [-834.5, -580.0], [-834.5, -591.3]]) {
    const g = gy(x, z) - 0.3;
    G.beam([x, g, z], [x - 2.2, LIFT, z], 0.26, col.steel, PLAIN);
    G.beam([x, g, z], [x + 2.2, LIFT, z], 0.26, col.steel, PLAIN);
  }

  // ---------------------------------------------------------------- Corten frames, glass lounge stacks, crowns
  // stack(xFace, dir (+1 faces east, -1 west), [zInnerCorten0, zInnerCorten1], [zGlass0, zGlass1], [zOuter0, zOuter1])
  const stack = (xf, dir, zc, zg, zo) => {
    const out = (d) => (dir > 0 ? [xf, xf + d] : [xf - d, xf]);
    const [cx0, cx1] = out(1.4), [gx0, gx1] = out(0.7), [ox0, ox1] = out(1.4);
    box([cx0, cx1, Math.min(...zc), Math.max(...zc)], 1.0, CROWN, CORTEN, CORTEN, CORTEN);
    box([ox0, ox1, Math.min(...zo), Math.max(...zo)], 1.0, CROWN, CORTEN, CORTEN, CORTEN);
    box([cx0, cx1, Math.min(...zg), Math.max(...zg)], H - 1.1, CROWN, CORTEN, CORTEN, CORTEN);           // top band
    box([gx0, gx1, Math.min(...zg), Math.max(...zg)], -1.0, H - 1.1, GLASS, GLASS, ROOF);                  // lounge stack
    // charcoal base under the Corten, and the crown lip folding back over the roof
    for (const zz of [zc, zo]) box([cx0 + (dir > 0 ? 0 : 0.4), cx1 - (dir > 0 ? 0.4 : 0), Math.min(...zz), Math.max(...zz)], -1.0, 1.0, END, END, null);
    const zs = [...zc, ...zo];
    const lip = dir > 0 ? [xf - 3.0, xf + 1.4] : [xf - 1.4, xf + 3.0];
    box([lip[0], lip[1], Math.min(...zs), Math.max(...zs)], H - 0.2, CROWN, CORTEN, CORTEN, CORTEN);
  };
  stack(NW[1], 1, [-616.0, -612.5], [-612.5, -603.6], [-603.6, -602.4]);    // north tower, courtyard face
  stack(SW[1], 1, [-579.5, -576.0], [-576.0, -570.1], [-570.1, -568.9]);    // south tower, toward Curran
  stack(NE[0], -1, [-619.5, -616.0], [-627.4, -619.5], [-628.6, -627.4]);   // north tower, west face
  stack(SE[0], -1, [-585.0, -581.5], [-590.6, -585.0], [-591.8, -590.6]);   // south tower, west face (over the link)
  // Outer bar ends: a Corten pilaster at the north corner with a crown, and a narrow glass stair slot beside it
  const endFrame = (xf, dir, z0, y0) => {
    const px = dir > 0 ? [xf, xf + 0.6] : [xf - 0.6, xf];
    box([px[0], px[1], z0 + 1.3, z0 + 4.3], y0, CROWN, CORTEN, CORTEN, CORTEN);
    const lx = dir > 0 ? [xf - 2.5, xf + 0.6] : [xf - 0.6, xf + 2.5];
    box([lx[0], lx[1], z0, z0 + 4.3], H - 0.2, CROWN, CORTEN, CORTEN, CORTEN);
    const xs = xf + dir * 0.05, za = z0, zb = z0 + 1.3;   // glass stair slot at the corner, outside the Corten
    if (dir > 0) wall(xs, za, xs, zb, y0, H - 0.6, GLASS); else wall(xs, zb, xs, za, y0, H - 0.6, GLASS);
  };
  endFrame(NW[0], -1, NW[2], low(NW));
  endFrame(SW[0], -1, SW[2], low(SW));
  endFrame(NE[1], 1, NE[2], low(NE));
  endFrame(SE[1], 1, SE[2], LIFT - 0.3);   // lifted corner: Corten stops at the soffit
  // rooftop plant
  for (const [x0, x1, z0, z1] of [[-900, -893, -611, -607], [-882, -876, -610, -607.5], [-866, -858, -625, -621], [-850, -845, -624, -620],
    [-900, -892, -577, -573], [-884, -879, -576, -572.5], [-862, -855, -588, -584], [-846, -840, -587, -583.5]]) box([x0, x1, z0, z1], H - 0.1, H + 1.5, PLAIN, PLAIN, PLAIN, 0, 0, 0, 0, col.mech);

  // ---------------------------------------------------------------- entrance link and roof terrace
  box(LINK, low(LINK), LINK_H, DGLASS, DGLASS, PLAIN, 0, 0, 0, 0, col.w);
  G.quad([[LINK[0], LINK_H + 0.03, LINK[2]], [LINK[1], LINK_H + 0.03, LINK[2]], [LINK[1], LINK_H + 0.03, LINK[3]], [LINK[0], LINK_H + 0.03, LINK[3]]], col.conc, PLAIN, null, 0, [0, 1, 0]);
  box([LINK[1] - 0.05, LINK[1] + 0.12, LINK[2] - 0.05, LINK[3] + 0.05], LINK_H - 0.9, LINK_H + 0.1, PLAIN, PLAIN, PLAIN, 0, 0, 0, 0, col.steel);   // fascia band
  for (const x of [LINK[0] + 0.2, LINK[1] - 0.2]) {
    for (let z = LINK[2] + 0.6; z <= LINK[3] - 0.5; z += 1.9) G.beam([x, LINK_H, z], [x, LINK_H + 1.15, z], 0.04, col.steel, PLAIN);
    G.beam([x, LINK_H + 1.12, LINK[2]], [x, LINK_H + 1.12, LINK[3]], 0.03, col.steel, PLAIN);
  }
  // flat canopy over the south tower's east door
  box([-864.9, -861.5, -569.5, -566.5], 3.6, 3.85, PLAIN, PLAIN, PLAIN, 0, 0, 0, 0, col.steel);

  // ---------------------------------------------------------------- courtyard furniture: festoon lights, hammocks, lamps, trees
  const festoonPoles = [[-855, -601.6], [-855, -592.6], [-836, -601.6], [-836, -592.6], [-821, -597.1]];
  const top = (x, z) => [x, gy(x, z) + 6.0, z];
  for (const [x, z] of festoonPoles) G.cyl(x, z, gy(x, z) - 0.3, gy(x, z) + 6.1, 0.07, 0.06, 6, col.steel, PLAIN);
  const strings = [[[-866.5, LINK_H + 1.2, -600.5], top(-855, -592.6)], [[-866.5, LINK_H + 1.2, -593.5], top(-855, -601.6)],
    [top(-855, -601.6), top(-836, -592.6)], [top(-855, -592.6), top(-836, -601.6)], [top(-836, -601.6), top(-821, -597.1)], [top(-836, -592.6), top(-821, -597.1)],
    [top(-855, -601.6), top(-855, -592.6)], [top(-836, -601.6), top(-836, -592.6)]];
  for (const [a, b] of strings) {
    const n = 6, len = Math.hypot(b[0] - a[0], b[2] - a[2]), pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.004 * len * len * t * (1 - t), a[2] + (b[2] - a[2]) * t]); }
    for (let i = 0; i < n; i++) G.beam(pts[i], pts[i + 1], 0.012, col.steel, PLAIN);
    const nb = Math.floor(len / 1.4);
    for (let i = 1; i < nb; i++) {
      const t = i / nb, f = t * n, j = Math.min(n - 1, Math.floor(f)), u = f - j, p = pts[j], o = pts[j + 1];
      const x = p[0] + (o[0] - p[0]) * u, y = p[1] + (o[1] - p[1]) * u - 0.12, z = p[2] + (o[2] - p[2]) * u;
      G.box(x - 0.06, x + 0.06, y - 0.08, y + 0.08, z - 0.06, z + 0.06, col.bulb, BULB, col.bulb, BULB);
    }
  }
  for (const [ax, az, bx, bz] of [[-848, -601.2, -843.5, -601.2], [-850, -565.5, -845.5, -566.5], [-828, -569.5, -823.5, -570.5]]) {
    const ga = gy(ax, az), gb = gy(bx, bz);
    G.cyl(ax, az, ga - 0.3, ga + 2.2, 0.06, 0.06, 6, col.steel, PLAIN);
    G.cyl(bx, bz, gb - 0.3, gb + 2.2, 0.06, 0.06, 6, col.steel, PLAIN);
    const hp = [];
    for (let i = 0; i <= 4; i++) { const t = i / 4; hp.push([ax + (bx - ax) * t, ga + (gb - ga) * t + 1.5 - 0.8 * Math.sin(Math.PI * t), az + (bz - az) * t]); }
    for (let i = 0; i < 4; i++) {
      const p = hp[i], o = hp[i + 1];
      G.quad([[p[0], p[1], p[2] - 0.35], [o[0], o[1], o[2] - 0.35], [o[0], o[1], o[2] + 0.35], [p[0], p[1], p[2] + 0.35]], col.tan, PLAIN, null, 0, [0, 1, 0]);
      G.quad([[p[0], p[1] - 0.02, p[2] + 0.35], [o[0], o[1] - 0.02, o[2] + 0.35], [o[0], o[1] - 0.02, o[2] - 0.35], [p[0], p[1] - 0.02, p[2] - 0.35]], col.tan, PLAIN, null, 0, [0, -1, 0]);
    }
  }
  const lamps = [[-861, -600.5], [-845, -593.2], [-829, -600.5], [-818.5, -585], [-818.5, -612], [-818.5, -638], [-860, -557.5], [-835, -557.5], [-890, -557.5], [-912, -600], [-912, -630]];
  for (const [x, z] of lamps) {
    const g = gy(x, z);
    G.cyl(x, z, g - 0.3, g + 4.2, 0.08, 0.06, 6, col.bronze, PLAIN);
    G.box(x - 0.2, x + 0.2, g + 4.2, g + 4.65, z - 0.2, z + 0.2, col.bronze, LAMP, col.bronze, PLAIN);
  }
  // planter wall with a brick bench top in front of the porch (C front photo)
  { const g = Math.min(gy(-862, -575), gy(-838, -575)); box([-862, -838, -575.6, -574.6], g - 0.4, g + 0.55, PLAIN, PLAIN, PLAIN, 0, 0, 0, 0, col.conc, col.conc);
    box([-860, -846, -575.7, -574.5], g + 0.55, g + 0.68, PLAIN, PLAIN, PLAIN, 0, 0, 0, 0, col.brick, col.brick); }
  // young trees (newly planted; the mature oaks along Curran are the trees module's)
  const trees = [[-850, -593.4], [-829, -601.4], [-828, -592.8], [-842, -601.4], [-832, -571], [-823, -612], [-823, -628], [-823, -644],
    [-862, -641], [-845, -641], [-896, -560], [-876, -560]];
  trees.forEach(([x, z], i) => {
    const g = gy(x, z), h = 4.8 + (i % 3) * 0.7, r = 0.95 + (i % 2) * 0.3, c = col.leaf[i % 4];
    G.cyl(x, z, g - 0.2, g + h * 0.55, 0.11, 0.08, 5, col.trunk, PLAIN);
    G.cone(x, z, g + h * 0.45, g + h * 0.33, r * 0.55, 7, c, PLAIN);   // underside of the lowest blob
    [[0, 0], [0.35, -0.25], [-0.3, 0.3]].forEach(([dx, dz], b) => {    // three offset leafy blobs
      const y0 = g + h * 0.45 + b * 0.5, y1 = y0 + h * 0.28;
      G.cyl(x + dx, z + dz, y0, y1, r * 0.55, r * 0.85, 7, c, PLAIN);
      G.cone(x + dx, z + dz, y1, y1 + h * 0.14, r * 0.85, 7, c, PLAIN);
    });
  });

  // ---------------------------------------------------------------- grounds: one terrain-hugging sheet painted by area
  const Gg = geoBuilder();
  const NX = 40, NZ = 40, rows = [];
  for (let j = 0; j <= NZ; j++) {
    const z = SITE[2] + ((SITE[3] - SITE[2]) * j) / NZ, row = [];
    for (let i = 0; i <= NX; i++) { const x = SITE[0] + ((SITE[1] - SITE[0]) * i) / NX; row.push([x, gy(x, z) + 0.07, z]); }
    rows.push(row);
  }
  Gg.surface(rows, [0, 1, 0], col.w, GROUND, 0);

  // ---------------------------------------------------------------- signs (canvas lettering, plain text only)
  const S = geoBuilder();
  // entrance fascia over the main doors (link east face), 3.6 x 0.9 m: canvas u 0..1, v 0.75..1
  { const x = LINK[1] + 0.14, y0 = 3.75, y1 = 4.65, za = -599.0, zb = -595.4;
    S.quad([[x, y0, zb], [x, y0, za], [x, y1, za], [x, y1, zb]], col.w, 0, [[0, 0.75], [1, 0.75], [1, 1], [0, 1]], 1, [1, 0, 0]); }
  // monument sign on the lawn by Curran St, just south of the brick walk, facing east: 1.0 x 2.2 m slab,
  // canvas u 0..0.344, v 0..0.75 (sign photo / DSC00900: the SE bar's lifted corner on the left, the NE bar behind)
  const MX = -822, MZ = -586;
  { const g = gy(MX, MZ);
    G.box(MX - 0.3, MX + 0.3, g - 0.4, g + 0.15, MZ - 0.55, MZ + 0.55, col.conc, PLAIN, col.conc, PLAIN);
    G.box(MX - 0.18, MX + 0.18, g + 0.15, g + 2.35, MZ - 0.5, MZ + 0.5, col.sign, PLAIN, col.sign, PLAIN);
    const x = MX + 0.2;
    S.quad([[x, g + 0.15, MZ + 0.5], [x, g + 0.15, MZ - 0.5], [x, g + 2.35, MZ - 0.5], [x, g + 2.35, MZ + 0.5]], col.w, 0, [[0, 0], [0.344, 0], [0.344, 0.75], [0, 0.75]], 0, [1, 0, 0]); }

  // ---------------------------------------------------------------- meshes
  const mat = facadeMaterial(ctx, THREE);
  const group = new THREE.Group();
  const add = (geo, m, name) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.y = P;
    mesh.updateMatrix(); mesh.matrixAutoUpdate = false; mesh.name = name;
    group.add(mesh);
    return mesh;
  };
  ctx.castShadow(add(G.build(THREE), mat, 'peterson_hall'));
  add(Gg.build(THREE), mat, 'peterson_hall:grounds');
  add(S.build(THREE), signMaterial(ctx, THREE), 'peterson_hall:signs');

  // ---------------------------------------------------------------- collision and treeless ground
  const c = ctx.collide, R = (r) => ringAt(r);
  for (const [i, r] of [NW, NE, SW].entries()) c.addPolygon(R(r), { top: P + H, bottom: P - 3, id: `peterson_hall:bar${i}` });
  c.addPolygon(R(SE), { top: P + H, bottom: P + LIFT, id: 'peterson_hall:bar_se' });
  c.addPolygon(R(SE_END), { top: P + LIFT, bottom: P - 3, id: 'peterson_hall:se_end' });
  c.addPolygon(R(MPR), { top: P + LIFT, bottom: P - 3, id: 'peterson_hall:mpr' });
  c.addPolygon(R(PORCH_W), { top: P + LIFT, bottom: P - 3, id: 'peterson_hall:porch_wall' });
  c.addPolygon(R(LINK), { top: P + LINK_H, bottom: P - 3, id: 'peterson_hall:link' });
  for (const [x0, x1, z0, z1] of [[-866.4, -865, -616, -602.4], [-864.9, -863.5, -579.5, -568.9], [-881.9, -880.5, -628.6, -616], [-877.4, -876, -591.8, -581.5]])
    c.addPolygon(R([x0, x1, z0, z1]), { top: P + CROWN, bottom: P - 3, id: 'peterson_hall:stack' });
  c.addBox(MX, MZ, 0.3, 0.55, 0, { top: P + gy(MX, MZ) + 2.35, bottom: P + gy(MX, MZ) - 1, id: 'peterson_hall:sign', walkable: false });
  ctx.treeless.push(R(SITE));
  return group;
}

// ------------------------------------------------------------------ materials
function rectsGLSL(name, rects) {
  return rects.map((r) => `${name} = max(${name}, inR(p, vec4(${r.map((v) => v.toFixed(1)).join(', ')}), ap));`).join('\n');
}

function facadeMaterial(ctx, THREE) {
  const lv = ctx.look.linV;
  const grow = (r, d) => [r[0] - d, r[2] - d, r[1] + d, r[3] + d];   // -> (x0, z0, x1, z1)
  const conc = [grow(NW, 2.5), grow(NE, 2.5), grow(SE, 2.5), grow(SW, 2.5), grow(LINK, 1),
    [-870, -602.4, -856, -591.8], [-819.5, -651, -815, -555], [-916, -558.5, -815, -555], [-916, -602, -900, -581.5], [-906, -651, -902, -616]];
  const gravel = [[-856, -602.4, -819.5, -591.8]];
  return ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: /* glsl */ `
varying vec4 vK;
uniform vec3 uLight, uMid, uDark, uChar, uStrip, uWinA, uWinB, uCorA, uCorB, uCorC, uGlA, uGlB, uDGl, uBrick, uWarm,
  uLawn, uMulch, uGravel, uConc, uPaver;
float bx1(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float inR(vec2 p, vec4 r, float aa) { return bx1(p.x, r.x, r.z, aa) * bx1(p.y, r.y, r.w, aa); }
float line1(float d, float w, float aa) { return 1.0 - smoothstep(w, w + aa, d); }
vec3 brickC(float s, float t, float aa) {
  float row = floor(t / 0.2), bs = s / 0.4 + 0.5 * mod(row, 2.0);
  vec3 c = uBrick * (0.86 + 0.24 * hash2(vec2(floor(bs), row)));
  float j = max(line1(abs(fract(t / 0.2) - 0.5) * 0.2 - 0.09, 0.0, aa), line1((0.5 - abs(fract(bs) - 0.5)) * 0.4, 0.012, aa));
  return mix(c, uBrick * 1.25, j * (1.0 - smoothstep(0.02, 0.06, aa)));
}`,
    fragmentMain: /* glsl */ `
{
  float k = vK.x, s = vK.y, t = vK.z, q = vK.w;
  float as = max(fwidth(s), 1e-4), at = max(fwidth(t), 1e-4), aa = max(as, at);
  float fine = 1.0 - smoothstep(0.08, 0.4, at);   // vertical footprint only: long faces stay patterned at grazing angles
  if (k < 1.5) {
    // ----- metal-panel facades: long faces (k 0) staggered light / mid / charcoal checker, ends (k 1) charcoal
    if (t < ${GF.toFixed(1)}) {
      vec3 b = brickC(s, t, aa);
      if (k < 0.5 && q > 0.5) {
        // glazed ground floor toward the courtyard (kitchen, lounges), dark piers every 7 m
        float pier = 1.0 - bx1(fract(s / 7.0) * 7.0, 0.8, 7.0, as);
        vec3 g = mix(uDGl, uGlA * 0.6, 0.25 + 0.3 * smoothstep(0.5, 4.0, t)) * (1.0 - 0.6 * line1(abs(fract(s / 1.4) - 0.5) * 1.4, 0.03, as));
        float gl = bx1(t, 0.15, 4.0, at) * (1.0 - pier);
        albedo = mix(b, g, gl);
        emissive += uWarm * 0.45 * gl * uNight;
      } else albedo = b;
    } else {
      float tt = t - ${GF.toFixed(1)};
      vec3 avgC;
      if (k < 0.5) {
        float cw = 3.5 / 3.0, ci = floor(s / cw), cx = s - ci * cw;
        float off = hash2(vec2(ci, 5.0)) * 3.1;
        float row = floor((tt + off) / 3.1), ry = tt + off - row * 3.1;
        // regular rhythm: the window column of each bay is charcoal, light and mid panels alternate in a staggered checker
        float bc = mod(ci, 3.0);
        vec3 pc = bc < 0.5 ? uDark : (mod(row + bc + floor(ci / 3.0), 2.0) < 0.5 ? uLight : uMid);
        pc *= 0.95 + 0.08 * vnoise(vec2(s * 1.7, t * 0.4));
        float jn = max(line1(min(cx, cw - cx), 0.015, as), line1(min(ry, 3.1 - ry), 0.015, at));
        pc = mix(pc, uStrip, jn * 0.8);
        // window: one per 3.5 m bay, in the first panel column, staggered half a floor every other bay
        float bay = floor(s / 3.5), bxp = s - bay * 3.5;
        float wo = mod(bay, 2.0) * 1.3, wf = floor((tt + wo) / 3.1), wy = tt + wo - wf * 3.1;
        float sur = bx1(bxp, 0.08, 1.1, as) * bx1(wy, 0.45, 2.45, at);
        float win = bx1(bxp, 0.2, 0.98, as) * bx1(wy, 0.6, 2.25, at);
        vec3 gl = mix(uWinA, uWinB, hash2(vec2(bay, wf) + 9.0)) * (0.8 + 0.35 * smoothstep(0.8, 2.2, wy));
        vec3 c = mix(pc, uStrip, sur);
        c = mix(c, gl, win);
        avgC = mix(0.3 * uLight + 0.4 * uMid + 0.3 * uDark, uStrip, 0.35) * 0.82;
        albedo = mix(avgC, c, fine);
        float lit = step(hash2b(vec2(bay, wf) + 4.0), 0.55);
        emissive += uWarm * 0.55 * mix(0.12, win * lit * (0.6 + 0.5 * hash2(vec2(bay, wf) + 1.0)), fine) * uNight;
        shadeK *= 1.0 - 0.25 * (sur - win) * fine;
      } else {
        float ci = floor(s / 2.4), row = floor(tt / 3.1);
        vec3 pc = mix(uChar, uDark, hash2(vec2(ci, row) + 31.0)) * (0.95 + 0.08 * vnoise(vec2(s, t) * 0.8));
        float jn = max(line1(min(fract(s / 2.4), 1.0 - fract(s / 2.4)) * 2.4, 0.015, as), line1(min(fract(tt / 3.1), 1.0 - fract(tt / 3.1)) * 3.1, 0.015, at));
        pc = mix(pc, uStrip, jn * 0.8);
        float wy = tt - row * 3.1;
        float win = q > 0.5 ? bx1(s, q - 0.45, q + 0.45, as) * bx1(wy, 0.6, 2.25, at) : 0.0;
        albedo = mix(uChar, mix(pc, mix(uWinA, uWinB, 0.4), win), fine);
        emissive += uWarm * 0.5 * win * step(hash2b(vec2(q, row)), 0.6) * uNight * fine;
      }
      // coping at the parapet
      albedo = mix(albedo, uMid * 0.8, bx1(t, ${(H - 0.25).toFixed(2)}, 99.0, at));
    }
  } else if (k < 2.5) {
    // ----- weathering steel: large plates, mottled rust, darker streaks
    // tall 1.2 x 3.1 m plates, running bond: every other column offset half a plate
    float pi = floor(s / 1.2), to = t + mod(pi, 2.0) * 1.55, pj = floor(to / 3.1);
    float h = hash2(vec2(pi, pj) + 17.0);
    vec3 c = mix(uCorA, uCorB, 0.35 + 0.4 * h);
    c *= 0.85 + 0.25 * vnoise(vec2(s, t) * 1.3) - 0.12 * vnoise(vec2(s * 4.0, t * 0.25));
    float fs = fract(s / 1.2) * 1.2, ft = fract(to / 3.1) * 3.1;
    float jn = max(line1(min(fs, 1.2 - fs), 0.01, as), line1(min(ft, 3.1 - ft), 0.01, at));
    albedo = mix(mix(uCorA, uCorB, 0.5), mix(c, uCorC, jn * 0.45), fine);
  } else if (k < 3.5) {
    // ----- curtain wall: blue reflective glass, black mullions every 1.5 m, slab band each floor
    float fy = fract((t - ${GF.toFixed(1)}) / 3.1) * 3.1;
    float mul = max(line1(min(fract(s / 1.5), 1.0 - fract(s / 1.5)) * 1.5, 0.035, as), line1(min(fy, 3.1 - fy), 0.08, at));
    vec3 g = mix(uGlA, uGlB, clamp(0.25 + t / 40.0 + 0.35 * vnoise(vec2(s * 0.2, t * 0.05)), 0.0, 1.0));
    float avgM = 0.08;
    albedo = mix(mix(g, uStrip, avgM), mix(g, uStrip, mul), fine);
    emissive += uWarm * 0.6 * (1.0 - mul * fine) * (0.7 + 0.3 * hash2(vec2(floor(s / 1.5), floor(fy / 3.1 + t / 3.1)))) * uNight;
  } else if (k < 4.5) {
    // ----- entrance link: near-black glass with dark mullions
    float mul = line1(min(fract(s / 1.5), 1.0 - fract(s / 1.5)) * 1.5, 0.03, as);
    vec3 g = mix(uDGl * 1.4, uGlA * 0.8, 0.3 + 0.35 * smoothstep(0.5, 4.0, t) + 0.15 * vnoise(vec2(s * 0.3, t)));
    float door = bx1(abs(s - 5.3), -1.0, 1.0, as) * bx1(t, 0.0, 2.5, at);   // double doors mid-face
    g = mix(g, uDGl * 0.5, line1(min(abs(abs(s - 5.3) - 1.0), abs(t - 2.5)), 0.05, aa) * door + line1(abs(s - 5.3), 0.03, as) * door);
    albedo = mix(g, uDGl * 0.45, mul * fine);
    albedo += uWarm * 0.06 * bx1(t, 0.1, 3.5, at) * (1.0 - mul * fine);   // lit lobby seen through clear glass
    emissive += uWarm * 0.55 * bx1(t, 0.1, 3.5, at) * (1.0 - mul * fine) * uNight;
  } else if (k < 5.5) {
    // ----- roof membrane
    albedo = vColor * (0.9 + 0.12 * vnoise(vec2(s, t) * 0.4)) * (1.0 - 0.15 * step(0.8, vnoise(vec2(s, t) * 0.13)));
  } else if (k < 6.5) {
    albedo = vColor;
  } else if (k < 7.5) {
    // ----- wood soffit slats
    albedo = vColor * (0.88 + 0.16 * hash2(vec2(floor(t / 0.15), floor(s / 3.0)))) * (1.0 - 0.3 * line1(abs(fract(t / 0.15) - 0.5) * 0.15, 0.012, at) * fine);
    emissive += vColor * 0.18 * uNight;
  } else if (k < 8.5) {
    // ----- grounds: lawn and mulch, gravel courtyard, concrete aprons and walks, herringbone brick walk
    vec2 p = vWorld.xz;
    float ap = max(max(fwidth(p.x), fwidth(p.y)), 1e-3);
    float fg = 1.0 - smoothstep(0.03, 0.15, ap);
    float mw = p.y > -592.0 ? 0.75 * smoothstep(0.3, 0.7, vnoise(p * 0.4)) + 0.25 : 0.6 * smoothstep(0.45, 0.85, vnoise(p * 0.4));   // mulched native-grass beds south of the courtyard
    vec3 c = mix(uLawn, uMulch, mw) * (0.88 + 0.18 * vnoise(p * 2.3));
    float gv = 0.0, cc = 0.0, bw = 0.0;
    ${rectsGLSL('gv', gravel)}
    ${rectsGLSL('cc', conc)}
    bw = inR(p, vec4(-866.0, -599.6, -815.0, -594.6), ap);
    c = mix(c, uGravel * (0.85 + 0.3 * vnoise(p * 6.0)), gv);
    vec3 cn = uConc * (0.94 + 0.08 * vnoise(p * 0.9));
    cn *= 1.0 - 0.18 * fg * max(line1(abs(fract(p.x / 1.5) - 0.5) * 1.5 - 0.735, 0.0, ap), line1(abs(fract(p.y / 1.5) - 0.5) * 1.5 - 0.735, 0.0, ap));
    c = mix(c, cn, cc);
    // herringbone: 0.2 x 0.1 pavers at 45 degrees
    vec2 h = vec2(p.x + p.y, p.x - p.y) * 0.7071 / 0.1;
    float blk = mod(floor(h.x / 2.0) + floor(h.y / 2.0), 2.0);
    vec2 hc = blk > 0.5 ? vec2(floor(h.x / 2.0), floor(h.y)) : vec2(floor(h.x), floor(h.y / 2.0));
    vec3 pv = uPaver * (0.78 + 0.35 * hash2(hc + 3.0));
    vec2 fh = blk > 0.5 ? vec2(fract(h.x / 2.0) * 2.0, fract(h.y)) : vec2(fract(h.x), fract(h.y / 2.0) * 2.0);
    float jt = line1(min(min(fh.x, 2.0 - fh.x), min(fh.y, 1.0 - fh.y)), 0.06, ap * 10.0);
    pv = mix(uPaver * 0.95, mix(pv, uConc * 0.8, jt * 0.6), fg);
    c = mix(c, pv, bw);
    albedo = c;
  } else if (k < 9.5) {
    albedo = vColor;
    emissive += uWarm * 1.6 * uNight;
  } else {
    albedo = vColor;
    emissive += uWarm * 1.3 * step(n.y, -0.5) * uNight + uWarm * 0.25 * uNight;
  }
}`,
    uniforms: {
      uLight: { value: lv('#B4B7BC') }, uMid: { value: lv('#8B8F96') }, uDark: { value: lv('#55595F') }, uChar: { value: lv('#46494F') },
      uStrip: { value: lv('#26282C') }, uWinA: { value: lv('#5B7F86') }, uWinB: { value: lv('#8FB0A8') },
      uCorA: { value: lv('#74472F') }, uCorB: { value: lv('#5E3A28') }, uCorC: { value: lv('#3F271E') },
      uGlA: { value: lv('#3E6F9F') }, uGlB: { value: lv('#5A87B3') }, uDGl: { value: lv('#262D33') }, uBrick: { value: lv('#4F4B4A') },
      uWarm: { value: lv('#FFC27A') }, uLawn: { value: lv('#7D8B4A') }, uMulch: { value: lv('#7A6248') }, uGravel: { value: lv('#5F5D5A') },
      uConc: { value: lv('#CDC6BC') }, uPaver: { value: lv('#A06E5C') },
    },
  });
}

// Plain lettering of the real sign text on a small canvas: the entrance fascia (top quarter) and the monument face.
function signMaterial(ctx, THREE) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 512;
  const g = cv.getContext('2d');
  g.fillStyle = '#F2F2F0'; g.fillRect(0, 0, 512, 512);
  // fascia: white panel with dark caps, two lines
  g.fillStyle = '#2A2C30'; g.fillRect(0, 0, 512, 10); g.fillRect(0, 118, 512, 10);
  g.fillStyle = '#1E2024'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 40px Helvetica, Arial, sans-serif';
  g.fillText('BUD AND VAL PETERSON', 256, 44, 490);
  g.fillText('RESIDENCE HALL', 256, 88, 490);
  // monument: x 0..176, y 128..512 (1.0 x 2.2 m)
  g.textAlign = 'left';
  g.fillStyle = '#003057'; g.font = 'bold 24px Helvetica, Arial, sans-serif'; g.fillText('Georgia Tech', 14, 168, 150);
  g.fillStyle = '#B3A369'; g.fillRect(14, 186, 148, 3);
  g.fillStyle = '#2A2C30'; g.font = 'bold 17px Helvetica, Arial, sans-serif';
  g.fillText('Bud and Val', 14, 216, 150); g.fillText('Peterson', 14, 238, 150); g.fillText('Residence Hall', 14, 260, 150);
  g.fillStyle = '#E5713A'; g.beginPath(); g.arc(160, 238, 13, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#F2F2F0'; g.font = 'bold 11px Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('225', 160, 239);
  g.textAlign = 'left'; g.fillStyle = '#3A3C40'; g.font = '14px Helvetica, Arial, sans-serif'; g.fillText('920 Curran Street, NW', 14, 300, 150);
  g.fillStyle = '#D8D8D4'; g.fillRect(8, 330, 160, 2);
  g.fillStyle = '#3A3C40'; g.font = 'bold 13px Helvetica, Arial, sans-serif'; g.fillText('Scan for Info', 14, 356, 150);
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  return ctx.look.litMaterial({
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: 'varying vec4 vK; uniform sampler2D uSign;',
    fragmentMain: 'albedo = pow(texture(uSign, vK.yz).rgb, vec3(2.2)); emissive += albedo * 0.35 * vK.w * uNight;',
    uniforms: { uSign: { value: tex } },
  });
}
