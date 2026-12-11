// Square on Fifth (SQ5): the 25-storey student tower at 848 Spring St NW, on the north edge of Tech Square (2015).
// Research: research/sq5.md; contracts: AGENTS.md.
// Massing over the OSM footprint w536884432 (its five south facets replaced by one arc through them), from p02-p08,
// c01 and c02:
// - a brick podium under a white cornice slab at level 3 that follows the curve: storefronts on Spring St, a glazed
//   SE corner, dark-framed windows on the north, The Garage's glass doors on the alley, and the stair with brick
//   cheek walls down the south side;
// - the shaft (22 floors of 3.2 m): orange-red brick bookends with white-panelled punched windows and recessed balcony
//   strips round the north pier zone (four tall concrete piers, stacked balconies); on the curved south face a west
//   bay of balconies, a concrete frame of three piers with deep balconies and the big glass prism round the SE
//   corner; on Spring St the prism, a balcony stack split by one fin, and the NE brick; the all-brick west face;
// - the crown: roof terraces (pergolas, pool deck, planters, glass rails), the two-storey glass sky lounge with brick
//   ends and light panels, and the thin flat canopy on the piers (open trellis outside the lounge), caps through it.
// One merged mesh with one material: bricks, windows, mullions, rails, pavers and night lights are painted per pixel.

export const meta = {
  key: 'sq5',
  name: 'Square on Fifth (SQ5)',
  osmIds: ['w536884432', 'w1268388998'],   // the tower; the south steps (built here)
  anchor: [750, -371],
  minor: true,   // an apartment tower: modelled, but not highlighted as a landmark
  facts: [
    '25 storeys, 628 student beds; opened August 2015',
    'Designed by The Preston Partnership, built by JE Dunn',
    'Its flat canopy floats on tall piers about 92 m up',
    'Privately run housing for Georgia Tech students',
  ],
};

const ID = 'w536884432';
const RING = [720.1, -383.0, 779.8, -382.2, 779.9, -361.6, 771.1, -359.5, 760.8, -358.1, 750.3, -358.1, 739.7, -359.0, 719.6, -362.5];
// Kinds of surface (painted by the facade shader).
const BRICK = 0, GLASS = 1, DOOR = 2, CONC = 3, SLAB = 4, RAIL = 5, CANOPY = 6, DECK = 7, POOL = 8, PLAIN = 9, SLATS = 10, STORE = 11;
// World heights: podium top (cornice underside), first residential floor line (cornice top), floor pitch, main roof,
// canopy soffit and top, pier shaft tops and caps (p03 photogrammetry, research "Heights").
const Y_POD = 16.7, Y_F0 = 17.5, FH = 3.2, Y_ROOF = 88.0, Y_CS = 96.8, Y_CT = 97.7, Y_PT = 98.3, Y_CAP = 98.6;
// The curved south face: one arc within 0.4 m of OSM v2..v7.
const CX = 751.44, CZ = -475.36, RA = 117.27;
const PIERS = [737.8, 744.4, 751.2, 758.2];            // the four north piers (p03)
const SPIERS = [742.5, 751.8, 761.0];                  // the three south piers, offset from the north ones (p05, p07, c01; p03 caps)
const FINS = [762.0];   // the fin closing the frame's east end (c02, p07: no other fins between the piers)
const BR = '#B05A38', WHITE = '#E6E3DA', CON = '#BDB8AC';
const rect = (x0, x1, z0, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];
const tOf = (x, o = 0) => Math.asin((x - CX) / (RA + o));                       // arc angle at x (o: offset out)
const AP = (t, o = 0) => [CX + (RA + o) * Math.sin(t), CZ + (RA + o) * Math.cos(t)];
const zArc = (x, o = 0) => CZ + Math.sqrt((RA + o) ** 2 - (x - CX) ** 2);

export async function build(ctx) {
  const { THREE, look } = ctx;
  const H = ctx.heightAt;
  const F = (a) => new Float32Array(a);
  const bld = ctx.world.buildings.find((o) => o.id === ID);
  const r0 = bld && bld.ring.length === 16 ? bld.ring : F(RING);
  const NW = [r0[0], r0[1]], NE = [r0[2], r0[3]], SE = [r0[4], r0[5]], SW = [r0[14], r0[15]];
  const YB = ctx.terrain.ringStats(r0).min - 1.2;      // wall bottoms (the grade falls 3 m from Spring St to the NW)
  const zN = (x) => NW[1] + ((NE[1] - NW[1]) * (x - NW[0])) / (NE[0] - NW[0]);
  const xE = (z) => NE[0] + ((SE[0] - NE[0]) * (z - NE[1])) / (SE[1] - NE[1]);
  const xW = (z) => SW[0] + ((NW[0] - SW[0]) * (z - SW[1])) / (NW[1] - SW[1]);
  const T_E = tOf(SE[0]), T_W = tOf(SW[0]);
  // Points on the north, east and west faces, o metres outward.
  const PN = (x, o = 0) => [x, zN(x) - o], PE = (z, o = 0) => [xE(z) + o, z], PW = (z, o = 0) => [xW(z) - o, z];

  // ------------------------------------------------------------------ vertex writer (one merged mesh)
  const B = { p: [], n: [], c: [], a: [], q: [], i: [], nv: 0 };
  let col = [255, 255, 255], kind = PLAIN, prm = [0, 0, 0, 0];
  const style = (k, hex, q = [0, 0, 0, 0]) => { kind = k; col = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16)); prm = q; };
  function vx(x, y, z, nx, ny, nz, u, v, L) {
    B.p.push(x, y, z); B.n.push(nx, ny, nz); B.c.push(col[0], col[1], col[2]);
    B.a.push(u, v, L, kind); B.q.push(prm[0], prm[1], prm[2], prm[3]);
    return B.nv++;
  }
  // Triangle wound so its geometric normal agrees with (nx, ny, nz).
  function tri(a, b, c, nx, ny, nz) {
    const P = B.p, ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, wx = P[c * 3] - ax, wy = P[c * 3 + 1] - ay, wz = P[c * 3 + 2] - az;
    const d = (uy * wz - uz * wy) * nx + (uz * wx - ux * wz) * ny + (ux * wy - uy * wx) * nz;
    if (d < 0) B.i.push(a, c, b); else B.i.push(a, b, c);
  }
  // Planar quad, corners in order, flat normal (Newell) oriented along `hint`; u, v default to (x + z, y).
  function quad(pts, hint, uv = null, L = 0) {
    let nx = 0, ny = 0, nz = 0;
    for (let k = 0; k < 4; k++) {
      const p = pts[k], q = pts[(k + 1) % 4];
      nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const v = pts.map((p, k) => vx(p[0], p[1], p[2], nx, ny, nz, uv ? uv[k][0] : p[0] + p[2], uv ? uv[k][1] : p[1], L));
    tri(v[0], v[1], v[2], nx, ny, nz); tri(v[0], v[2], v[3], nx, ny, nz);
  }
  // Vertical wall a -> b (ring order: outward normal (dz, -dx)) from y0 to y1; u runs u0 -> u1, v is the world y.
  function wall(ax, az, bx, bz, y0, y1, u0 = 0, u1 = null) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 0.005) return;
    if (u1 === null) u1 = u0 + len;
    const nx = dz / len, nz = -dx / len, L = Math.abs(u1 - u0);
    const a = vx(ax, y0, az, nx, 0, nz, u0, y0, L), b = vx(bx, y0, bz, nx, 0, nz, u1, y0, L);
    const c = vx(bx, y1, bz, nx, 0, nz, u1, y1, L), d = vx(ax, y1, az, nx, 0, nz, u0, y1, L);
    tri(a, b, c, nx, 0, nz); tri(a, c, d, nx, 0, nz);
  }
  const wallP = (a, b, y0, y1, u0 = 0, u1 = null) => wall(a[0], a[1], b[0], b[1], y0, y1, u0, u1);
  // Wall along the arc at offset o from angle ta to tb, smooth radial normals (outward when ta > tb: east to west);
  // u is the arc length at that offset from the west end.
  function arcWall(ta, tb, o, y0, y1, step = 2.0) {
    const n = Math.max(1, Math.ceil((Math.abs(ta - tb) * (RA + o)) / step)), s = ta > tb ? 1 : -1, L = Math.abs(ta - tb) * (RA + o);
    for (let k = 0; k < n; k++) {
      const t0 = ta + ((tb - ta) * k) / n, t1 = ta + ((tb - ta) * (k + 1)) / n;
      const [x0, z0] = AP(t0, o), [x1, z1] = AP(t1, o), u0 = (RA + o) * (t0 - T_W), u1 = (RA + o) * (t1 - T_W);
      const n0x = Math.sin(t0) * s, n0z = Math.cos(t0) * s, n1x = Math.sin(t1) * s, n1z = Math.cos(t1) * s;
      const a = vx(x0, y0, z0, n0x, 0, n0z, u0, y0, L), b = vx(x1, y0, z1, n1x, 0, n1z, u1, y0, L);
      const c = vx(x1, y1, z1, n1x, 0, n1z, u1, y1, L), d = vx(x0, y1, z0, n0x, 0, n0z, u0, y1, L);
      tri(a, b, c, n0x + n1x, 0, n0z + n1z); tri(a, c, d, n0x + n1x, 0, n0z + n1z);
    }
  }
  function arcPts(ta, tb, o, step = 2.0) {
    const n = Math.max(1, Math.ceil((Math.abs(ta - tb) * (RA + o)) / step)), out = [];
    for (let k = 0; k <= n; k++) out.push(...AP(ta + ((tb - ta) * k) / n, o));
    return out;
  }
  function ringWalls(r, y0, y1) {
    const n = r.length / 2;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; wall(r[i * 2], r[i * 2 + 1], r[j * 2], r[j * 2 + 1], y0, y1); }
  }
  // Horizontal polygon (u, v = world x, z).
  function hpoly(r, y, up = true) {
    const pts = [];
    for (let i = 0; i < r.length; i += 2) pts.push(new THREE.Vector2(r[i], r[i + 1]));
    const ny = up ? 1 : -1, base = B.nv;
    for (const p of pts) vx(p.x, y, p.y, 0, ny, 0, p.x, p.y, 0);
    for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) tri(base + t[0], base + t[1], base + t[2], 0, ny, 0);
  }
  const area = (r) => { let s = 0; for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; s += r[i] * r[j + 1] - r[j] * r[i + 1]; } return s; };
  const rev = (r) => { const o = []; for (let i = r.length - 2; i >= 0; i -= 2) o.push(r[i], r[i + 1]); return o; };
  const pos = (r) => (area(r) >= 0 ? r : rev(r));
  function boxR(r, y0, y1, top = true, bottom = false) { ringWalls(r, y0, y1); if (top) hpoly(r, y1, true); if (bottom) hpoly(r, y0, false); }
  // Ring moved inward by d (bisector offset; negative d moves it out).
  function inset(r, d) {
    const n = r.length / 2, o = [];
    for (let i = 0; i < n; i++) {
      const p = (i + n - 1) % n, q = (i + 1) % n;
      const e1x = r[i * 2] - r[p * 2], e1z = r[i * 2 + 1] - r[p * 2 + 1], e2x = r[q * 2] - r[i * 2], e2z = r[q * 2 + 1] - r[i * 2 + 1];
      const l1 = Math.hypot(e1x, e1z) || 1, l2 = Math.hypot(e2x, e2z) || 1;
      const n1x = -e1z / l1, n1z = e1x / l1, n2x = -e2z / l2, n2z = e2x / l2, k = d / (1 + n1x * n2x + n1z * n2z);
      o.push(r[i * 2] + (n1x + n2x) * k, r[i * 2 + 1] + (n1z + n2z) * k);
    }
    return o;
  }
  // Box across the arc at angle t: half width hw along it, from offset o0 to o1.
  function radial(t, hw, o0, o1) {
    const tx = Math.cos(t), tz = -Math.sin(t), [ax, az] = AP(t, o0), [bx, bz] = AP(t, o1);
    return pos([ax - tx * hw, az - tz * hw, ax + tx * hw, az + tz * hw, bx + tx * hw, bz + tz * hw, bx - tx * hw, bz - tz * hw]);
  }
  // A framed opening laid 3 cm over a wall (a -> b in ring order): local u, v in metres, the pane height in aP.z.
  function pane(a, b, y0, y1, mode, seed) {
    style(STORE, '#2A4E48', [mode, seed, y1 - y0, 0]);
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), nx = dz / len, nz = -dx / len;
    const i0 = vx(a[0], y0, a[1], nx, 0, nz, 0, 0, len), i1 = vx(b[0], y0, b[1], nx, 0, nz, len, 0, len);
    const i2 = vx(b[0], y1, b[1], nx, 0, nz, len, y1 - y0, len), i3 = vx(a[0], y1, a[1], nx, 0, nz, 0, y1 - y0, len);
    tri(i0, i1, i2, nx, 0, nz); tri(i0, i2, i3, nx, 0, nz);
  }
  // Low-poly crown (eight faces) for planter trees and topiary.
  function blob(x, y, z, rx, ry) {
    const P = [[x + rx, y, z], [x, y, z + rx], [x - rx, y, z], [x, y, z - rx]], T = [x, y + ry, z], D = [x, y - ry * 0.7, z];
    for (let k = 0; k < 4; k++) {
      const a = P[k], b = P[(k + 1) % 4];
      for (const c of [T, D]) {
        const mx = (a[0] + b[0] + c[0]) / 3 - x, my = (a[1] + b[1] + c[1]) / 3 - y, mz = (a[2] + b[2] + c[2]) / 3 - z;
        tri(vx(...a, mx, my, mz, 0, 0, 0), vx(...b, mx, my, mz, 0, 0, 0), vx(...c, mx, my, mz, 0, 0, 0), mx, my, mz);
      }
    }
  }
  const FOOT = [...NW, ...NE, ...arcPts(T_E, T_W, 0)];

  // ------------------------------------------------------------------ podium: brick to the cornice
  style(BRICK, BR, [0, 0.13, 1, 0]);
  const yP = Y_POD + 0.06;
  wallP(PN(NW[0]), PN(NE[0]), YB, yP, NW[0], NE[0]);
  wallP(PE(NE[1]), PE(SE[1]), YB, yP, NE[1], SE[1]);
  arcWall(T_E, T_W, 0, YB, yP);
  wallP(PW(SW[1]), PW(NW[1]), YB, yP, SW[1], NW[1]);
  const ov = 0.03, gmin = (a, b) => Math.min(H(a[0], a[1]), H(b[0], b[1]));
  // Spring St: four two-storey storefronts between 0.7 m brick piers (p08, the tenants Moge Tee and Tiff's Treats)
  for (let i = 0; i < 4; i++) { const z0 = -382.0 + 0.7 + i * 3.325; pane(PE(z0, ov), PE(z0 + 2.625, ov), 8.2, 16.0, 0, 0.1 + i * 0.2); }
  // the glazed SE corner: no piers, from x 770 on the south round to z -368 on Spring St (p08)
  {
    const t1 = tOf(770.0), n = 5;
    for (let k = 0; k < n; k++) {
      const a = AP(T_E + ((t1 - T_E) * k) / n, ov), b = AP(T_E + ((t1 - T_E) * (k + 1)) / n, ov);
      pane(a, b, gmin(a, b) - 0.2, 16.6, 3, 0.3 + k * 0.1);
    }
    const a = PE(-368.0, ov), b = PE(SE[1], ov);
    pane(a, b, gmin(a, b) - 0.2, 16.6, 3, 0.9);
  }
  // south (the plaza side): two-storey storefront bays between brick piers, west of the glazed corner (c02)
  for (let s = 3.0; s < 47.5; s += 3.4) {
    const ta = T_W + (s + 2.7) / RA, tb = T_W + s / RA, a = AP(ta, ov), b = AP(tb, ov);
    pane(a, b, gmin(a, b) + 0.25, 15.8, 0, 0.05 + s * 0.013);
  }
  // north: a row of large dark-framed windows in the upper podium storey over a cast-stone sill (p03 base)
  for (let i = 0; i < 13; i++) { const xc = 724.0 + i * 4.5; pane(PN(xc - 1.5, ov), PN(xc + 1.5, ov), 11.65, 14.2, 1, 0.2 + i * 0.05); }
  // west (the alley): The Garage's five glass overhead doors
  for (let i = 0; i < 5; i++) {
    const zc = -379.5 + i * 3.5, a = PW(zc + 1.5, ov), b = PW(zc - 1.5, ov), g = gmin(a, b) - 0.05;
    pane(a, b, g, g + 3.6, 2, 0.4 + i * 0.1);
  }
  // the cornice slab at level 3, 1.5 m out, following the curve (p03, p08, c02)
  const COR = inset(FOOT, -1.5);
  style(PLAIN, '#E4E2DA'); ringWalls(COR, Y_POD, Y_F0); hpoly(COR, Y_F0, true);
  style(PLAIN, '#D3D0C8'); hpoly(COR, Y_POD, false);

  // ------------------------------------------------------------------ the shaft
  const y0 = Y_F0 - 0.02, y1 = Y_ROOF;
  // north face, west to east: brick bays (punched-window columns painted from aP.x) round recessed balcony strips;
  // the pier zone's glass is flush with the brick, the piers stand 1.1 m proud.
  style(BRICK, BR, [1, 0.21, 0, 0]);
  wallP(PN(NW[0]), PN(724.3), y0, y1, NW[0], 724.3);
  wallP(PN(730.8), PN(735.8), y0, y1, 730.8, 735.8);
  style(BRICK, BR, [2, 0.33, 0, 0]);
  wallP(PN(758.8), PN(764.2), y0, y1, 758.8, 764.2);
  wallP(PN(772.4), PN(NE[0]), y0, y1, 772.4, NE[0]);
  style(BRICK, BR, [0, 0.45, 0, 0]);
  for (const [xa, xb] of [[724.3, 730.8], [764.2, 772.4]]) {
    wallP(PN(xa, 0), PN(xa, -0.6), y0, y1);
    wallP(PN(xb, -0.6), PN(xb, 0), y0, y1);
  }
  style(DOOR, '#3E7A6E', [0, 0.17, 0, 0]);
  wallP(PN(724.3, -0.6), PN(730.8, -0.6), y0, y1, 724.3, 730.8);
  wallP(PN(764.2, -0.6), PN(772.4, -0.6), y0, y1, 764.2, 772.4);
  style(DOOR, '#3E7A6E', [0, 0.29, 0, 0]);
  wallP(PN(735.8), PN(758.8), y0, y1, 735.8, 758.8);
  // east face (Spring St), north to south: NE brick, a recessed balcony stack split by one concrete fin, the prism's
  // east side (c01 crop)
  style(BRICK, BR, [3, 0.57, 0, 0]);
  wallP(PE(NE[1]), PE(-375.8), y0, y1, NE[1], -375.8);
  style(BRICK, BR, [0, 0.45, 0, 0]);
  wallP(PE(-375.8), PE(-375.8, -1.4), y0, y1);
  style(DOOR, '#3E7A6E', [0, 0.41, 0.6, 0]);
  wallP(PE(-375.8, -1.4), PE(-367.0, -1.4), y0, y1, -375.8, -367.0);
  style(CONC, CON, [0, 0.5, 0, 0]);
  wallP(PE(-367.0, -1.4), PE(-367.0, 0), y0, y1);
  style(GLASS, '#3E7A6E', [0, 0.63, 0, 0]);
  wallP(PE(-367.0), PE(SE[1]), y0, y1, -367.0, SE[1]);
  // south face, east to west: the SE glass prism, the concrete frame's recessed glass, the west bay's recessed glass
  // behind its own balconies (p07, c02 crop)
  const tP = tOf(762.0), tF = tOf(730.7), tG = tOf(729.5);
  style(GLASS, '#3E7A6E', [0, 0.63, 0, 0]); arcWall(T_E, tP, 0, y0, y1);
  style(DOOR, '#3E7A6E', [0, 0.77, 0.85, 0]); arcWall(tP, tF, -1.6, y0, y1);
  style(DOOR, '#3E7A6E', [0, 0.85, 0.85, 0]); arcWall(tG, T_W, -1.2, y0, y1);
  style(BRICK, BR, [0, 0.45, 0, 0]); wallP(AP(T_W, -1.2), AP(T_W, 0), y0, y1);
  // west face: all brick, two columns of paired windows (c02)
  style(BRICK, BR, [4, 0.93, 0, 0]);
  wallP(PW(SW[1]), PW(NW[1]), y0, y1, SW[1], NW[1]);

  // ------------------------------------------------------------------ fins and piers
  style(CONC, CON, [0, 0.2, 0, 0]);
  for (const x of FINS) boxR(radial(tOf(x), 0.25, -1.6, 0.05), y0, Y_ROOF, false);
  boxR(radial(tOf(730.1), 0.6, -1.6, 0.3), y0, 89.0);                                    // the wide fin by the west bay
  boxR(pos(rect(xE(-372.6) - 1.4, xE(-372.6) + 0.4, -372.6, -371.6)), y0, 90.0);          // Spring St fin, 2 m over the roof
  style(CONC, CON, [1, 0.4, 0, 0]);   // the piers: banded concrete, through the canopy
  for (const x of PIERS) boxR(pos(rect(x - 0.6, x + 0.6, zN(x) - 1.1, zN(x) + 0.1)), y0, Y_PT, false);
  for (const x of SPIERS) {
    const t = tOf(x);
    boxR(radial(t, 0.6, -0.1, 1.1), y0, Y_PT, false);
    boxR(radial(t, 0.6, -1.6, -0.1), y0, Y_ROOF, false);
  }
  style(PLAIN, '#A9A497');            // pier caps, unlit at night
  for (const x of PIERS) boxR(pos(rect(x - 0.7, x + 0.7, zN(x) - 1.2, zN(x) + 0.2)), Y_PT, Y_CAP);
  for (const x of SPIERS) boxR(radial(tOf(x), 0.7, -0.2, 1.2), Y_PT, Y_CAP);

  // ------------------------------------------------------------------ balconies (white slab edge, board-formed
  // soffit, aluminium picket rail): front edge a -> b in ring order, back edge c -> d at the glass, slab top y.
  function balcony(a, b, c, d, y, u0, u1, rail = true, top = true) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), on = [dz / l, 0, -dx / l];
    style(SLAB, WHITE);
    if (top) quad([[a[0], y, a[1]], [b[0], y, b[1]], [d[0], y, d[1]], [c[0], y, c[1]]], [0, 1, 0]);
    quad([[a[0], y - 0.2, a[1]], [b[0], y - 0.2, b[1]], [b[0], y, b[1]], [a[0], y, a[1]]], on);
    style(SLAB, '#96928A');   // board-formed soffit (#B3AFA7 in research, darkened for its shade, p05, p07, p08)
    quad([[a[0], y - 0.2, a[1]], [b[0], y - 0.2, b[1]], [d[0], y - 0.2, d[1]], [c[0], y - 0.2, c[1]]], [0, -1, 0]);
    if (rail) { style(RAIL, '#B9BCBC', [0, 0.37, 0, 0]); wall(a[0], a[1], b[0], b[1], y, y + 1.07, u0, u1); }
  }
  const NB = [[738.4, 743.8], [751.8, 757.6]];   // pier-zone bays C and A (bay B and the west slot are glass only, p03)
  // in the brick-bay recesses only the middle has balconies; glass both sides (p03 crops)
  const SB = [[725.0, 728.6], [766.8, 771.2]];
  // ~2 m chords along the arc from angle ta to tb, with the recess depth behind them
  const chords = (ta, tb, d, out = []) => {
    const n = Math.ceil(((ta - tb) * RA) / 2.0);
    for (let k = 0; k < n; k++) out.push([ta + ((tb - ta) * k) / n, ta + ((tb - ta) * (k + 1)) / n, d]);
    return out;
  };
  const frame = chords(tG, T_W, -1.2, chords(tP, tF, -1.6));
  for (let k = 1; k <= 22; k++) {
    const y = k < 22 ? Y_F0 + FH * k : Y_ROOF - 0.02, last = k === 22;
    for (const [xa, xb] of NB) balcony(PN(xa, 1.0), PN(xb, 1.0), PN(xa, 0), PN(xb, 0), y, xa, xb, !last);
    for (const [xa, xb] of SB) balcony(PN(xa), PN(xb), PN(xa, -0.6), PN(xb, -0.6), y, xa, xb, !last, !last);
    for (const [za, zb] of [[-375.8, -372.6], [-371.6, -367.0]]) balcony(PE(za), PE(zb), PE(za, -1.4), PE(zb, -1.4), y, za, zb, !last, !last);
    for (const [ta, tb, d] of frame) balcony(AP(ta), AP(tb), AP(ta, d), AP(tb, d), y, RA * (ta - T_W), RA * (tb - T_W), !last, !last);
  }

  // ------------------------------------------------------------------ main roof (y 88): decks, rails, planters
  style(DECK, '#D9C7AD'); hpoly(FOOT, Y_ROOF, true);
  const RL = inset(FOOT, 0.12);
  style(RAIL, '#D6DCDA', [1, 0.6, 0, 0]); ringWalls(RL, Y_ROOF, Y_ROOF + 1.1); ringWalls(rev(inset(FOOT, 0.16)), Y_ROOF, Y_ROOF + 1.1);
  // the east pool deck: a chamfered turquoise pool with a light coping (o_hero_poster, satellite)
  {
    const c = 0.6, PR = [773 + c, -376, 777 - c, -376, 777, -376 + c, 777, -368.5 - c, 777 - c, -368.5, 773 + c, -368.5, 773, -368.5 - c, 773, -376 + c];
    style(PLAIN, '#E9E4DA'); hpoly(inset(PR, -0.35), Y_ROOF + 0.03, true);
    style(POOL, '#3FC4D0'); hpoly(PR, Y_ROOF + 0.05, true);
  }
  // the west terrace's two pergola boxes: black steel frames, cedar slats (o_hires001)
  for (const [xa, xb] of [[722, 726], [729, 733]]) {
    const r = rect(xa, xb, -370, -367);
    style(SLATS, '#B7834E'); ringWalls(r, Y_ROOF, Y_ROOF + 2.8);
    style(SLATS, '#B7834E', [1, 0, 0, 0]); hpoly(r, Y_ROOF + 2.8, true);
  }
  // small trees in planters along the north edge of both brick bays; round topiary along the rail over the SE prism (p05)
  for (const x of [721.9, 724.7, 727.5, 730.3, 733.1, 761.2, 764.5, 767.8, 771.1, 774.4, 777.7]) {
    const z = zN(x) + 0.95;
    style(PLAIN, '#8E8A84'); boxR(pos(rect(x - 0.4, x + 0.4, z - 0.4, z + 0.4)), Y_ROOF, Y_ROOF + 0.55);
    style(PLAIN, '#557F3A', [1, 0, 0, 0]); blob(x, Y_ROOF + 1.75, z, 0.75, 1.1);
  }
  for (let i = 0; i < 6; i++) {
    const x = 764.5 + i * 2.8, z = zArc(x) - 0.75;
    style(PLAIN, '#3A3734'); boxR(pos(rect(x - 0.28, x + 0.28, z - 0.28, z + 0.28)), Y_ROOF, Y_ROOF + 0.5);
    style(PLAIN, '#4F8A3A', [1, 0, 0, 0]); blob(x, Y_ROOF + 0.95, z, 0.42, 0.45);
  }

  // ------------------------------------------------------------------ the sky lounge: glass between brick ends on the
  // south, a brick SE block and light panels on the east and west (p05, c01, c02)
  style(GLASS, '#6EA89C', [1, 0.3, 0, 0]);
  wall(734, -380.5, 772, -380.5, Y_ROOF, Y_CS, 734, 772);
  wall(760, -364.0, 741.8, -364.0, Y_ROOF, Y_CS, 760, 741.8);
  wall(734, -372.0, 734, -380.5, Y_ROOF, Y_CS, -372.0, -380.5);
  wall(772, -380.5, 772, -376.4, Y_ROOF, Y_CS, -380.5, -376.4);
  style(PLAIN, '#CFCBC2');
  wall(734, -364.0, 734, -372.0, Y_ROOF, Y_CS);
  wall(772, -376.4, 772, -371.6, Y_ROOF, Y_CS);
  style(BRICK, BR, [0, 0.8, 1, 0]);
  wall(772, -371.6, 772, -364.0, Y_ROOF, Y_CS, -371.6, -364.0);
  wall(772, -364.0, 760, -364.0, Y_ROOF, Y_CS, 772, 760);
  wall(741.8, -364.0, 734, -364.0, Y_ROOF, Y_CS, 741.8, 734);

  // ------------------------------------------------------------------ the canopy: a 0.9 m flat plate on the piers,
  // 2 m out over the north and south faces, solid over the lounge (downlit soffit), an open trellis of 0.4 m beams
  // every 2 m elsewhere inside a continuous fascia, the beams square to the nearest edge (p03, p05, o_gal25).
  const CAN = [729.0, -385.0, 775.7, -385.0, ...arcPts(tOf(775.7, 2.0), tOf(729.0, 2.0), 2.0)];
  const CI = inset(CAN, 0.4);
  style(CANOPY, '#BEB9AD'); ringWalls(CAN, Y_CS, Y_CT); ringWalls(rev(CI), Y_CS, Y_CT);
  {
    const n = CAN.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, A = [CAN[i * 2], CAN[i * 2 + 1]], Bq = [CAN[j * 2], CAN[j * 2 + 1]], Cq = [CI[j * 2], CI[j * 2 + 1]], D = [CI[i * 2], CI[i * 2 + 1]];
      style(CANOPY, '#D3CEC2'); quad([A, Bq, Cq, D].map((p) => [p[0], Y_CT, p[1]]), [0, 1, 0]);
      style(CANOPY, '#A7A296', [0, 0, 1, 0]); quad([A, Bq, Cq, D].map((p) => [p[0], Y_CS, p[1]]), [0, -1, 0]);
    }
  }
  const LR = rect(734, 772, -380.5, -364.0);
  style(CANOPY, '#D3CEC2', [0, 1, 0, 0]); hpoly(LR, Y_CT, true);
  style(CANOPY, '#A7A296', [1, 0, 0, 0]); hpoly(LR, Y_CS, false);
  style(CANOPY, '#BEB9AD'); ringWalls(LR, Y_CS, Y_CT);
  const beam = (x0, x1, z0, z1) => {
    style(CANOPY, '#BEB9AD');
    if (x1 - x0 < z1 - z0) { wall(x0, z1, x0, z0, Y_CS, Y_CT); wall(x1, z0, x1, z1, Y_CS, Y_CT); }
    else { wall(x0, z0, x1, z0, Y_CS, Y_CT); wall(x1, z1, x0, z1, Y_CS, Y_CT); }
    const r = rect(x0, x1, z0, z1);
    style(CANOPY, '#D3CEC2'); hpoly(r, Y_CT, true);
    style(CANOPY, '#A7A296'); hpoly(r, Y_CS, false);
  };
  // north-south beams over the north and south strips; east-west ones over the end overhangs (p05 from below)
  for (let x = 736.0; x < 771.0; x += 2.0) { beam(x - 0.2, x + 0.2, -384.6, -380.5); beam(x - 0.2, x + 0.2, -364.0, zArc(x, 2.0) - 0.4); }
  for (let z = -383.0; z < -360.0; z += 2.0) {
    const inL = z > -380.5 && z < -364.0;
    beam(729.4, inL ? 734.0 : 735.8, z - 0.2, z + 0.2);
    beam(inL ? 772.0 : 770.2, 775.3, z - 0.2, z + 0.2);
  }
  // antenna mast with a small dish (c02)
  style(PLAIN, '#8C8E8F');
  for (let k = 0; k < 6; k++) {
    const a0 = (k / 6) * Math.PI * 2, a1 = ((k + 1) / 6) * Math.PI * 2, am = (a0 + a1) / 2, r = 0.125;
    quad([[757 + Math.cos(a0) * r, Y_CT, -371 + Math.sin(a0) * r], [757 + Math.cos(a1) * r, Y_CT, -371 + Math.sin(a1) * r],
      [757 + Math.cos(a1) * r, 103.0, -371 + Math.sin(a1) * r], [757 + Math.cos(a0) * r, 103.0, -371 + Math.sin(a0) * r]], [Math.cos(am), 0, Math.sin(am)]);
  }
  {
    const cx = 756.75, cz = -370.75, dxn = -0.707, dzn = 0.707, c = vx(cx, 101, cz, dxn, 0, dzn, 0, 0, 0);
    const ring = [];
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ring.push(vx(cx + 0.707 * Math.cos(a) * 0.4, 101 + Math.sin(a) * 0.4, cz + 0.707 * Math.cos(a) * 0.4, dxn, 0, dzn, 0, 0, 0)); }
    for (let k = 0; k < 8; k++) { tri(c, ring[k], ring[(k + 1) % 8], dxn, 0, dzn); tri(c, ring[(k + 1) % 8], ring[k], -dxn, 0, -dzn); }
  }

  // ------------------------------------------------------------------ the south stair (OSM steps w1268388998):
  // ten treads on the terrain from Spring St down to the plaza, between brick cheek walls with white coping (p08)
  const xs0 = 778.7, xs1 = 765.9, zs0 = -357.75, zs1 = -355.15, dT = (xs0 - xs1) / 10;
  let ytE = 0, ytW = 0, ylo = Infinity;
  style(PLAIN, '#BDB7AC');
  for (let i = 0; i < 10; i++) {
    const xa = xs0 - i * dT, xb = xa - dT;
    const hs = [H(xa, zs0), H(xa, zs1), H(xb, zs0), H(xb, zs1)];
    const yt = Math.max(...hs) + 0.03, yl = Math.min(...hs) - 0.35;
    if (i === 0) ytE = yt;
    ytW = yt; ylo = Math.min(ylo, yl);
    quad([[xb, yt, zs0], [xa, yt, zs0], [xa, yt, zs1], [xb, yt, zs1]], [0, 1, 0]);
    quad([[xb, yl, zs0], [xb, yl, zs1], [xb, yt, zs1], [xb, yt, zs0]], [-1, 0, 0]);
  }
  for (const [za, zb] of [[zs0 - 0.3, zs0], [zs1, zs1 + 0.3]]) {
    const ye = ytE + 1.0, yw = ytW + 1.0;
    style(BRICK, BR, [0, 0.66, 1, 0]);
    quad([[xs1, ylo, za], [xs0, ylo, za], [xs0, ye, za], [xs1, yw, za]], [0, 0, -1]);
    quad([[xs1, ylo, zb], [xs0, ylo, zb], [xs0, ye, zb], [xs1, yw, zb]], [0, 0, 1]);
    quad([[xs1, ylo, za], [xs1, ylo, zb], [xs1, yw, zb], [xs1, yw, za]], [-1, 0, 0]);
    quad([[xs0, ylo, za], [xs0, ylo, zb], [xs0, ye, zb], [xs0, ye, za]], [1, 0, 0]);
    style(PLAIN, WHITE);
    quad([[xs1, yw, za - 0.03], [xs0, ye, za - 0.03], [xs0, ye, zb + 0.03], [xs1, yw, zb + 0.03]], [0, 1, 0]);
  }

  // ------------------------------------------------------------------ mesh
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(B.c), 3, true));
  geo.setAttribute('aW', new THREE.Float32BufferAttribute(B.a, 4));
  geo.setAttribute('aP', new THREE.Float32BufferAttribute(B.q, 4));
  geo.setIndex(B.nv > 65535 ? new THREE.Uint32BufferAttribute(B.i, 1) : new THREE.Uint16BufferAttribute(B.i, 1));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, facadeMaterial(look));
  mesh.matrixAutoUpdate = false;
  mesh.name = 'sq5:body';
  const group = new THREE.Group();
  group.name = 'landmark:sq5';
  group.add(mesh);
  ctx.castShadow(group);

  // ------------------------------------------------------------------ collision (ids prefixed with the key)
  const C = ctx.collide;
  C.addPolygon(F(FOOT), { top: Y_ROOF, bottom: YB, id: 'sq5:tower' });
  C.addPolygon(F(LR), { top: Y_CS, bottom: Y_ROOF, id: 'sq5:lounge' });
  C.addPolygon(F(CAN), { top: Y_CT, bottom: Y_CS, id: 'sq5:canopy' });
  PIERS.forEach((x, i) => C.addBox(x, zN(x) - 0.5, 0.6, 0.6, 0, { top: Y_CAP, bottom: Y_F0, id: `sq5:pier${i}` }));
  SPIERS.forEach((x, i) => {
    const t = tOf(x), [px, pz] = AP(t, 0.5);
    C.addBox(px, pz, 0.6, 0.6, t, { top: Y_CAP, bottom: Y_F0, id: `sq5:pier${i + 4}` });
  });
  [[722, 726], [729, 733]].forEach(([xa, xb], i) => C.addPolygon(F(rect(xa, xb, -370, -367)), { top: Y_ROOF + 2.8, bottom: Y_ROOF, id: `sq5:pergola${i}` }));
  [[zs0 - 0.3, zs0], [zs1, zs1 + 0.3]].forEach(([za, zb], i) => C.addPolygon(F(rect(xs1, xs0, za, zb)), { top: ytE + 1.0, bottom: ylo, id: `sq5:cheek${i}`, walkable: false }));

  // ------------------------------------------------------------------ no trees or furniture on the stair or under the cornice
  ctx.treeless.push(F([764, -358.5, 781, -358.5, 781, -353.5, 764, -353.5]));
  ctx.treeless.push(F(inset(FOOT, -2.0)));
  return group;
}

// ---------------------------------------------------------------------- the facade material
function facadeMaterial(look) {
  const u = (hex) => ({ value: look.linV(hex) });
  return look.litMaterial({
    vertexColors: true,
    uniforms: {
      uB0: u('#9A4A2E'), uB2: u('#C9764B'), uStone: u('#E6E3DA'), uMull: u('#E2E4E2'), uG: u('#3E7A6E'), uGHi: u('#6EA89C'),
      uGDk: u('#2A4E48'), uConcB: u('#CBC7BC'), uPick: u('#B9BCBC'), uFrost: u('#D6DCDA'), uFrame: u('#3C3B38'),
      uGarage: u('#9FB4B0'), uTurf: u('#5E9A45'), uSteel: u('#3A3734'), uPoolHi: u('#6AD3DC'), uPanel: u('#BDB8AC'),
      uWarm: u('#F2B65E'), uWarm2: u('#FFD58A'), uLoungeLit: u('#FFE4B5'), uWash: u('#E9C9A0'), uSpot: u('#FFF2DC'),
    },
    vertexPars: /* glsl */ `
attribute vec4 aW; attribute vec4 aP;
varying vec4 vW; varying vec4 vP;`,
    vertexMain: /* glsl */ `
vColor = pow(vColor, vec3(2.2));
vW = aW; vP = aP;`,
    fragmentPars: /* glsl */ `
varying vec4 vW; varying vec4 vP;
uniform vec3 uB0, uB2, uStone, uMull, uG, uGHi, uGDk, uConcB, uPick, uFrost, uFrame, uGarage, uTurf, uSteel, uPoolHi, uPanel;
uniform vec3 uWarm, uWarm2, uLoungeLit, uWash, uSpot;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
// What glass mirrors: the street when the reflected ray points down or level, the muted sky when it points up.
vec3 skyRefl(vec3 R, vec3 nn, float tilt) {
  vec3 rf = reflect(R, nn);
  float y = rf.y + tilt;
  vec3 s = mix(uHorizon, uSkyMid, clamp(y * 1.6 + 0.15, 0.0, 1.0));
  s = mix(vec3(0.09, 0.095, 0.1) + uHorizon * 0.18, s, smoothstep(-0.02, 0.22, y));
  return mix(s, vec3(luma(s)), 0.35);
}
// Teal-green glass: darker low down, sky-reflecting higher up (research: c01, c02, p08).
vec3 green(vec3 R, vec3 nn, float h, float fres, float up) {
  vec3 tint = mix(uG, uGHi, up) * (0.82 + 0.3 * h);
  return mix(tint, skyRefl(R, nn, (h - 0.5) * 0.25) * vec3(0.8, 1.0, 0.95), fres * 0.75);
}
// Running-bond modular brick (0.2 x 0.067 m), averaged to the main colour where courses get smaller than a pixel or two.
vec3 brickC(vec3 dk, vec3 c, vec3 lt, float u, float v, float au, float av, float seed) {
  float row = floor(v / 0.0667);
  float uu = u + 0.1 * mod(row, 2.0);
  vec2 cell = vec2(floor(uu / 0.2), row) + seed;
  float t = 0.5 * (hash2(cell) + hash2b(cell));
  vec3 b = t < 0.5 ? mix(dk, c, t * 2.0) : mix(c, lt, t * 2.0 - 1.0);
  float j = max(thin(abs(fract(v / 0.0667 + 0.5) - 0.5) * 0.0667, 0.005, av), thin(abs(fract(uu / 0.2 + 0.5) - 0.5) * 0.2, 0.005, au));
  b = mix(b, c * 0.55 + vec3(0.07, 0.065, 0.06), j * 0.7);
  b = mix(c, b, smoothstep(1.0, 2.6, 0.0667 / av));
  return b * (0.93 + 0.14 * vnoise(vec2(u * 0.21, v * 0.37) + seed));
}`,
    fragmentMain: /* glsl */ `
int kind = int(vW.w + 0.5);
float u = vW.x, v = vW.y, L = max(vW.z, 0.05), y = vWorld.y;
float au = max(fwidth(u), 1e-4), av = max(fwidth(y), 1e-4);
vec3 n0 = n;
vec3 R = normalize(vWorld - uCamPos);
float rN = max(-dot(R, n0), 0.04);
float fres = 0.18 + 0.6 * pow(1.0 - rN, 3.0);
float fl = floor((y - 17.5) / 3.2), fy = y - 17.5 - fl * 3.2;   // residential floors: index, height in floor
vec3 glow = vec3(0.0);

if (kind == 0) {
  // ---- brick: cast-stone band at every third floor line; white-panelled punched-window columns at the u (metres
  // along the face) listed per face in vP.x (1, 2: north bays; 3: Spring St; 4: west, paired windows)
  vec3 c = brickC(uB0, vColor, uB2, u, y, au, av, vP.y * 50.0);
  float tower = step(17.4, y) * step(y, 88.05) * (1.0 - step(0.5, vP.z));
  float fb = abs(mod(y - 17.5 + 4.8, 9.6) - 4.8);
  c = mix(c, uStone * 0.9, tower * (1.0 - smoothstep(0.125 - av, 0.125 + av, fb)));
  vec2 cc = vec2(1e5); float hw = 0.8, pr = 0.0;
  int fi = int(vP.x + 0.5);
  if (fi == 1) cc = vec2(721.7, 732.6);
  else if (fi == 2) cc = vec2(762.3, 774.3);
  else if (fi == 3) cc = vec2(-380.2, -377.4);
  else if (fi == 4) { cc = vec2(-378.6, -367.6); hw = 1.7; pr = 1.0; }
  float du = min(abs(u - cc.x), abs(u - cc.y));
  float colm = inside(du, -1.0, hw, au) * tower;
  float pan = inside(fy, 0.1, 0.95, av);
  float win = inside(fy, 0.95, 3.05, av);
  float gin = inside(du, -1.0, hw - 0.1, au) * inside(fy, 1.05, 2.95, av) * (1.0 - pr * (1.0 - smoothstep(0.1 - au, 0.1 + au, du)));
  vec2 cell = vec2(floor((u + 400.0) / 1.5) + vP.y * 97.0, fl);
  float h = hash2(cell);
  vec3 pat = mix(c, uStone, pan * colm);
  pat = mix(pat, uMull, win * colm);
  pat = mix(pat, green(R, n0, h, fres, 0.25) * 1.1, gin * colm);
  albedo = pat;
  glow = mix(uWarm, uWarm2, h * h) * gin * colm * step(0.15, hash2b(cell));
} else if (kind == 1) {
  // ---- flush window wall: 1.5 m x one floor silver grid (vP.x 0); the sky lounge (vP.x 1): two storeys, a grey
  // panel band at 92.0-92.6, a transom, lit warm all over at night
  float lounge = step(0.5, vP.x);
  float mi = floor(u / 1.5), fu = u - mi * 1.5;
  float mul = max(thin(min(fu, 1.5 - fu), 0.045, au), lounge > 0.5 ? thin(abs(y - 90.3), 0.04, av) : thin(min(fy, 3.2 - fy), 0.11, av));
  float band = lounge * inside(y, 92.0, 92.6, av);
  vec2 cell = vec2(mi + vP.y * 131.0, lounge > 0.5 ? floor((y - 88.0) / 4.4) : fl);
  float h = hash2(cell);
  float up = lounge > 0.5 ? 0.45 : clamp((y - 30.0) / 55.0, 0.0, 1.0) * 0.65 + 0.12;
  vec3 gl = mix(green(R, n0, h, fres, up), uMull, mul);
  // the lounge's top 1.4 m under the canopy: dark grey louvres (p03 crown)
  float lv = lounge * step(95.4, y);
  band = max(band, lv);
  vec3 pnl = mix(uPanel, uSteel * (1.1 + 0.5 * thin(abs(fract(u / 0.3 + 0.5) - 0.5) * 0.3, 0.04, au)), lv);
  albedo = mix(gl, pnl, band) * 1.3;
  n = vec3(0.0, -1.0, 0.0);   // mirror glass: lit by what it reflects, not by the sun
  vec3 wc = lounge > 0.5 ? uLoungeLit : mix(uWarm, uWarm2, h * h) * 0.75;
  glow = wc * (1.0 - mul) * (1.0 - band) * mix(step(0.15, hash2b(cell)) * 0.85, 0.75, lounge);
} else if (kind == 2) {
  // ---- recessed balcony glass: floor-to-ceiling sliding doors (white frames every 1.5 m, a transom), the white
  // slab edge at each floor line (shows where there is no balcony), shaded under the slab above; at night 70% of
  // the rooms lit amber, the rest dim (p04)
  float mi = floor(u / 1.5), fu = u - mi * 1.5;
  float mul = max(thin(min(fu, 1.5 - fu), 0.05, au), thin(abs(fy - 2.5), 0.04, av));
  float edge = inside(fy, -0.05, 0.24, av);
  vec2 cell = vec2(mi + vP.y * 89.0, fl);
  float h = hash2(cell);
  // vP.z: how far the tint moves from the dark north glass to the brighter green of the south and east (c01, c02)
  vec3 tint = mix(uGDk * (0.7 + 0.4 * h), mix(uG, uGHi, 0.3) * (0.75 + 0.35 * h), vP.z);
  vec3 gl = mix(tint, skyRefl(R, n0, 0.0) * 0.5, fres * 0.4);
  gl = mix(gl, vec3(0.32, 0.3, 0.27), step(0.74, hash2b(cell + 7.0)) * 0.4);   // a few drawn curtains
  albedo = mix(mix(gl, uMull, mul), uStone, edge) * 1.1;
  n = vec3(0.0, -1.0, 0.0);
  shadeK *= mix(0.62, 1.0, smoothstep(3.1, 1.8, fy));
  glow = mix(uWarm, uWarm2, h * h) * (1.0 - mul) * (1.0 - edge) * mix(0.06, 0.55 + 0.45 * h, step(0.3, hash2b(cell)));
} else if (kind == 3) {
  // ---- architectural concrete; vP.x: the piers' thin cast-stone banding every 0.6 m
  float band = vP.x * thin(abs(fract(y / 0.6 + 0.5) - 0.5) * 0.6, 0.035, av);
  albedo = mix(vColor, uConcB * 1.04, band) * (0.94 + 0.1 * vnoise(vec2(u * 0.7, y * 0.35) + vP.y * 30.0));
} else if (kind == 4) {
  // ---- balcony slabs: white edge and top, board-formed soffit warmed by the doors at night
  albedo = vColor * (0.95 + 0.08 * vnoise(vWorld.xz * 0.6 + y));
  if (n0.y < -0.5) { albedo *= 0.94 + 0.1 * step(0.5, fract(u / 0.3)); glow = uWarm * 0.12; }
} else if (kind == 5) {
  // ---- rails. vP.x 0: aluminium pickets at 0.12 m (some panels frosted glass) over the dark doors, lit through
  // at night; 1: the roof's glass rail, a pale translucent band with dark bronze posts every 1.5 m
  float rh = vP.x > 0.5 ? y - 88.0 : fy;
  float bar = max(inside(rh, 0.99, 1.1, av), inside(rh, -0.1, 0.05, av));
  if (vP.x > 0.5) {
    float post = thin(abs(fract(u / 1.5 + 0.5) - 0.5) * 1.5, 0.035, au);
    vec3 g = mix(skyRefl(R, n0, 0.1), vColor, 0.55);
    albedo = mix(mix(g, uSteel, post), vColor * 0.92, bar);
  } else {
    float pk = thin(abs(fract(u / 0.12 + 0.5) - 0.5) * 0.12, 0.032, au);
    float frost = step(0.7, hash2(vec2(floor(u / 1.55) + vP.y * 61.0, fl + 3.0)));
    vec3 behind = mix(uGDk * 0.8, vec3(0.3, 0.3, 0.29), 0.25);
    vec3 r = mix(mix(behind, uPick, pk), uFrost * 0.95, frost * 0.85);
    albedo = mix(r, uPick * 1.05, bar);
    glow = uWarm * (1.0 - pk) * (1.0 - frost * 0.7) * (1.0 - bar) * 0.12;
  }
} else if (kind == 6) {
  // ---- canopy: fascia, top (condenser arrays painted on the solid part, vP.y), soffit (warm wash and downlights
  // on a 3 m grid over the lounge, vP.x)
  albedo = vColor * (0.93 + 0.12 * fbm3(vWorld.xz * 0.15 + y * 0.2));
  if (vP.x > 0.5) {
    vec2 g = (fract(vWorld.xz / 3.0) - 0.5) * 3.0;
    float spot = 1.0 - smoothstep(0.15, 0.2, length(g));
    glow = uWash * 0.25 + uSpot * spot * 2.2;
  }
  if (vP.z > 0.5) {
    // the soffit strip inside the fascia: a downlight every 4 m along the edge (p04)
    float d = (fract(u / 4.0) - 0.5) * 4.0;
    glow = uWash * 0.15 + uSpot * (1.0 - smoothstep(0.12, 0.18, abs(d))) * 2.0;
  }
  if (vP.y > 0.5) {
    vec2 p = vWorld.xz;
    float ax = max(fwidth(p.x), 1e-4), az = max(fwidth(p.y), 1e-4);
    float zone = inside(p.x, 741.0, 766.0, ax) * inside(p.y, -378.5, -366.5, az);
    float grid = max(thin(abs(fract(p.x / 1.25 + 0.5) - 0.5) * 1.25, 0.06, ax), thin(abs(fract(p.y / 1.5 + 0.5) - 0.5) * 1.5, 0.06, az));
    float fan = 1.0 - smoothstep(0.38, 0.45, length((fract(p / vec2(1.25, 1.5)) - 0.5) * vec2(1.25, 1.5)));
    albedo = mix(albedo, mix(vec3(0.2, 0.21, 0.22), vec3(0.42, 0.43, 0.44), max(grid, fan * 0.4)), zone);
  }
} else if (kind == 7) {
  // ---- roof decks (u, v = world x, z): 0.6 m porcelain pavers; turf on the west terrace and in strips on the east
  vec2 p = vec2(u, v);
  float ax = max(fwidth(p.x), 1e-4), az = max(fwidth(p.y), 1e-4);
  float j = max(thin(abs(fract(p.x / 0.6 + 0.5) - 0.5) * 0.6, 0.006, ax), thin(abs(fract(p.y / 0.6 + 0.5) - 0.5) * 0.6, 0.006, az));
  vec3 pav = vColor * (0.92 + 0.12 * hash2(floor(p / 0.6))) * (1.0 - 0.25 * j);
  pav = mix(vColor * 0.97, pav, smoothstep(1.2, 3.0, 0.6 / max(ax, az)));
  float turf = inside(p.x, 721.5, 734.5, ax) * inside(p.y, -380.6, -371.5, az);
  turf = max(turf, step(759.5, p.x) * step(p.x, 772.0) * inside(fract((p.x - 759.5) / 4.2), 0.0, 0.3, ax / 4.2) * inside(p.y, -381.0, -361.0, az));
  turf = max(turf, inside(p.x, 772.6, 778.6, ax) * inside(p.y, -381.6, -377.0, az));
  albedo = mix(pav, uTurf * (0.85 + 0.25 * vnoise(p * 2.7)), turf);
} else if (kind == 8) {
  // ---- pool water (lit from below at night)
  float w = 0.6 * vnoise(vWorld.xz * 1.7 + uTime * 0.3) + 0.4 * vnoise(vWorld.xz * 3.1 - uTime * 0.25);
  albedo = mix(vColor, uPoolHi, smoothstep(0.45, 0.8, w));
  glow = vColor * 0.35;
} else if (kind == 10) {
  // ---- pergola boxes: cedar slats 0.15 m apart in black steel frames (u along each side; the top runs east-west)
  float top = step(0.5, vP.x);
  float s = top > 0.5 ? vWorld.z : y;
  float aS = max(fwidth(s), 1e-4);
  float gap = thin(abs(fract(s / 0.15 + 0.5) - 0.5) * 0.15, 0.025, aS);
  vec3 c = mix(vColor * (0.9 + 0.2 * hash2(vec2(floor(s / 0.15), 3.0))), vec3(0.05, 0.045, 0.04), gap);
  float fr = top > 0.5 ? 0.0 : max(1.0 - inside(u, 0.08, L - 0.08, au), 1.0 - inside(y, 88.08, 90.72, av));
  albedo = mix(c, uSteel, fr);
} else if (kind == 11) {
  // ---- framed openings over the podium brick (local u, v; pane height in vP.z). vP.x 0: two-storey storefront;
  // 1: north window over a cast-stone sill; 2: glass overhead garage door; 3: the glazed SE corner
  int md = int(vP.x + 0.5);
  float hq = vP.z, avv = max(fwidth(v), 1e-4);
  float fw = md == 2 ? 0.1 : 0.12, sill = md == 1 ? 0.15 : 0.0;
  float inner = inside(u, fw, L - fw, au) * inside(v, fw + sill, hq - fw, avv);
  float pw = md == 2 ? 0.6 : (md == 1 ? L / 3.0 : (md == 3 ? 1.5 : L / 2.0));
  float mu = thin(abs(fract(u / pw + 0.5) - 0.5) * pw, md == 2 ? 0.025 : 0.045, au);
  float tr = md == 2 ? thin(abs(fract(v / 0.6 + 0.5) - 0.5) * 0.6, 0.025, avv) : (md == 1 ? 0.0 : thin(abs(v - hq * 0.5), 0.07, avv));
  float h = hash2(vec2(floor(u / pw) + vP.y * 37.0, floor(v / 2.0)));
  vec3 tint = md == 2 ? uGarage * 0.75 : uGDk * (0.8 + 0.3 * h);
  vec3 gl = mix(tint, skyRefl(R, n0, 0.0) * 0.75, fres * 0.8);
  float open = inner * (1.0 - max(mu, tr));
  albedo = mix(uFrame, gl, open);
  if (md == 1) albedo = mix(albedo, uStone, 1.0 - step(sill, v));
  glow = uWarm * open * (md == 2 ? 0.5 : 0.85);
} else {
  // ---- plain paint, metal, coping; vP.x: leaves
  albedo = vColor * (0.94 + 0.1 * vnoise(vWorld.xz * 0.5 + y * 0.3));
  if (vP.x > 0.5) {
    albedo = vColor * (0.72 + 0.45 * vnoise(vWorld.xz * 2.3 + y * 1.7)) * (0.8 + 0.25 * n0.y);
    shadeK *= 0.85 + 0.15 * clamp(n0.y + 0.5, 0.0, 1.0);
  }
}
emissive += glow * uNight;
`,
  });
}
