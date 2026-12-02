// Technology Square Research Building and Centergy One: the Centergy block north of 5th St in Tech Square.
// Research: research/tech_square.md (TSRB, Centergy, shared materials); contracts: AGENTS.md.
// Massing from photos c03, s01 and s03 (TSRB), c09, c12, s03 and s08 (Centergy) over the OSM footprints:
// - TSRB: a brick block (shop floor and three office floors) with a grey panel top floor along 5th St, a glass bay on
//   Williams St at the 5th St corner, a glass bay and grey panels on the north part of the Williams St face, the green
//   glass wing over a recessed arcade on the plaza, the white stone frame at the plaza corner with a set-back grey top
//   floor behind it, a two-storey dark glass penthouse and a grey plant box on the roof, and the white covered walkway
//   north through the passage toward the bridge to the deck;
// - Centergy One: the tower (tan brick piers banded in cast stone with one wide window per floor, either side of a
//   recessed teal-glass slot; glazed lobby under a canopy; set-back glass top floor) under four white parasol roofs,
//   one over each corner pier (the far ones read lower in the photos); the 12-storey green glass slab; the 5-storey
//   tan brick low wing on 5th St (a shop floor and four office floors, c09 and s08) with green awnings and a glass
//   corner;
// - the plaza: buff pavers with the red-paver axis from 5th St to the tower door, curbed beds, trees and black lamps.
// One merged mesh with one material: windows, mullions, bricks, lattices and pavers are painted per pixel.

export const meta = {
  key: 'tsrb_centergy',
  name: 'TSRB and Centergy One',
  osmIds: ['w42706824', 'w42706826', 'w792229254', 'w792229255'],
  anchor: [714.0, -298.0],
  facts: [
    'TSRB (2003): GVU Center and the School of Interactive Computing',
    'Centergy One: 520,000 sq ft, ATDC is the major tenant',
    "White parasol roofs float over the tower's brick piers",
    'ULI Atlanta Development of the Year 2004',
  ],
};

const IDS = ['w42706824', 'w42706826', 'w792229254', 'w792229255'];
// Kinds of surface (painted by the facade shader).
const TB = 0, TG = 1, CP = 2, CG = 3, LB = 4, WS = 5, ROOF = 6, PLAIN = 7, PAVE = 8, LEAF = 9, STORE = 10, GREYP = 11;
// TSRB's own brick, darker and browner than the GT blocks across 5th St (research, TSRB "Materials and colours"); the
// trims are the shared 2003 family's (research, "Shared materials").
const BRICK = ['#6C4939', '#86503E', '#925C4C'], STONE = '#DAD4CB', STEEL = '#F0F2F1', SOFFIT = '#A0A2A6', ALU = '#B9BDBF';
// TSRB heights above its pad (m): shop floor, office floors, brick parapet, grey top floor and screen, frame, the
// set-back top floor over the glass wing, the grey plant box and the dark glass penthouse.
const T_GF = 5.0, T_L5 = 17.9, T_PAR = 19.3, T_TOP = 24.0, T_FRAME = 24.4, T_TF = 22.6, T_PB = 27.0, T_PH = 28.2;
// Centergy heights above its pad: two-storey lobby, floor pitch (the c09 band pitch), eleven office floors, pier tops,
// top-floor parapet (the glass top floor stands above the parasol decks), parasol decks; slab parapet (its coping
// starts on the tower's tenth office floor line, c09); low wing: shop floor and four 3.6 m floors (c09, s08), cornice.
// Measured on c09 against the tower's OSM width (27.1 m), anchored at the entrance canopy. The facade shader paints its
// floor grids from these.
const C_LOB = 7.8, C_FH = 3.78, C_L14 = C_LOB + 11 * C_FH, C_PT = 51.0, C_PAR = 55.4, C_PS = 52.9;
const S_PAR = C_LOB + 10 * C_FH + 0.6;
const L_TOP = 19.4, L_COR = 20.4;
const rect = (x0, x1, z0, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];   // z0 north of z1; positive ring order
// TSRB outline (OSM w42706824 with the sub-metre jogs of the NE vestibule dropped).
const TS = [687.0, -341.4, 687.2, -295.4, 693.3, -295.4, 693.3, -287.2, 697.8, -287.2, 697.8, -258.7, 687.7, -258.7,
  687.7, -259.2, 650.7, -259.2, 650.7, -313.0, 640.8, -313.0, 640.8, -341.3];
// Collision outline: the same, less the arcade under the glass wing.
const TSC = [687.0, -341.4, 687.2, -295.4, 693.3, -295.4, 693.3, -287.2, 693.0, -287.2, 693.0, -258.7, 687.7, -258.7,
  687.7, -259.2, 650.7, -259.2, 650.7, -313.0, 640.8, -313.0, 640.8, -341.3];
// TSRB rooftop: the set-back top floor behind the frame, the dark glass penthouse (round NE corner) and the plant box.
const TF = rect(687.7, 695.3, -271.0, -260.6);
const PH = [680.0, -285.5, 692.3, -285.5, 693.8, -285.1, 694.9, -284.0, 695.3, -282.5, 695.3, -271.0, 680.0, -271.0];
const PB = rect(666.0, 680.0, -285.5, -269.0);
const TW = [705.9, -340.9, 733.0, -340.9, 733.0, -303.0, 723.4, -303.0, 723.4, -304.0, 716.2, -304.0, 716.2, -303.0, 705.9, -303.0];
const L14 = rect(706.7, 732.0, -339.9, -304.0);                      // tower top floor, set back behind the piers
const SL = rect(733.0, 779.4, -340.6, -302.7);                       // glass slab
const LW = rect(741.1, 778.9, -302.7, -257.9);                       // low wing
// Plaza paving outline (the notched beds w42790769 and w42790763 traced into it) and the beds inside it (OSM grass
// w42790773 with its bench notches squared, w42790765, w42790770).
const PAVE_OUT = [697.9, -253.4, 741.0, -252.8, 741.0, -295.3, 738.6, -295.4, 738.7, -292.0, 725.3, -291.9, 724.6, -302.8,
  723.4, -303.2, 723.4, -304.1, 716.2, -304.1, 716.2, -303.2, 711.4, -303.2, 711.4, -296.6, 698.1, -296.4, 697.9, -303.3,
  693.0, -303.3, 693.0, -258.9, 697.9, -258.9];
const BED_W = [698.2, -257.0, 715.0, -257.4, 715.0, -261.2, 713.3, -261.2, 713.3, -264.4, 715.0, -264.4, 715.0, -265.7,
  713.3, -265.7, 713.3, -268.9, 715.0, -268.9, 715.0, -270.3, 713.3, -270.3, 713.3, -273.5, 715.0, -273.5, 715.0, -274.9,
  713.3, -274.9, 713.3, -278.1, 715.0, -278.1, 715.0, -279.4, 713.3, -279.4, 713.3, -282.6, 715.0, -282.6, 715.0, -286.0,
  699.2, -286.0, 699.4, -276.7, 701.7, -276.7, 701.7, -261.9, 698.2, -261.8];
const BED_E1 = [728.2, -257.1, 735.9, -257.5, 735.9, -270.6, 727.1, -270.5];
const BED_E2 = [735.9, -284.4, 735.7, -277.3, 726.1, -277.5, 725.5, -286.5, 738.3, -286.8, 738.6, -284.4];
const BED_NE = [741.0, -302.6, 741.0, -295.3, 738.6, -295.4, 738.7, -292.0, 725.3, -291.9, 724.6, -302.8];
const BED_NW = [711.4, -303.0, 711.4, -296.6, 698.1, -296.4, 697.8, -307.2, 706.0, -306.8, 706.0, -303.0];
const TREES = [[710.6, -260.2], [710.4, -265.6], [710.2, -271.0], [710.0, -276.4], [709.6, -281.8], [705.0, -268.5],
  [705.2, -281.0], [731.4, -260.6], [731.6, -267.2], [730.6, -282.0], [729.6, -297.3], [736.4, -298.6], [702.4, -299.6],
  [708.4, -299.2]];
const axisX = (z) => 721.2 + (z + 252.5) * 0.05339;                  // plaza axis footway, 5th St to the tower door
const LAMPS = [-259.0, -266.5, -274.0, -281.5, -295.5, -300.8].map((z) => [axisX(z) + 4.5, z]);

export async function build(ctx) {
  const { THREE, look } = ctx;
  const H = ctx.heightAt;
  const F = (a) => new Float32Array(a);
  const ring = (k, fb) => { const b = ctx.world.buildings.find((o) => o.id === IDS[k]); return b ? b.ring : F(fb); };
  const stT = ctx.terrain.ringStats(ring(0, TS));
  const stC = [ring(1, TW), ring(2, SL), ring(3, LW)].map((r) => ctx.terrain.ringStats(r));
  // Pads: TSRB's shop floor is level with 5th St at the plaza corner; Centergy's three parts share one floor level
  // with the plaza at the tower door (the ground falls about 5 m to 6th St behind them).
  const padT = H(689, -257.5), padC = H(725, -301.5);
  const ybT = stT.min - 1.2, ybC = Math.min(...stC.map((s) => s.min)) - 1.2;
  const yT = (h) => padT + h, yC = (h) => padC + h;

  // ------------------------------------------------------------------ vertex writer (one merged mesh)
  const B = { p: [], n: [], c: [], a: [], q: [], i: [], nv: 0 };
  let col = [255, 255, 255], kind = PLAIN, prm = [0, 0, 0, 0], P0 = padT;
  const style = (k, hex, q = [0, 0, 0, 0]) => {
    kind = k; col = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16));
    prm = q.map((x) => Math.round(Math.max(0, Math.min(1, x)) * 255));
  };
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
  // Planar quad, corners in order, normal (Newell) oriented along `hint`.
  function quad(pts, hint, L = 0) {
    let nx = 0, ny = 0, nz = 0;
    for (let k = 0; k < 4; k++) {
      const p = pts[k], q = pts[(k + 1) % 4];
      nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const v = pts.map((p) => vx(p[0], p[1], p[2], nx, ny, nz, p[0] + p[2], p[1] - P0, L));
    tri(v[0], v[1], v[2], nx, ny, nz); tri(v[0], v[2], v[3], nx, ny, nz);
  }
  // Vertical wall a -> b (ring order: outward normal (dz, -dx)) from y0 to y1 (world). u runs along the wall,
  // v is the height above the current pad, L the length the pattern is fitted to.
  function wallY(ax, az, bx, bz, y0, y1) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 0.01) return;
    const nx = dz / len, nz = -dx / len;
    const a = vx(ax, y0, az, nx, 0, nz, 0, y0 - P0, len), b = vx(bx, y0, bz, nx, 0, nz, len, y0 - P0, len);
    const c = vx(bx, y1, bz, nx, 0, nz, len, y1 - P0, len), d = vx(ax, y1, az, nx, 0, nz, 0, y1 - P0, len);
    tri(a, b, c, nx, 0, nz); tri(a, c, d, nx, 0, nz);
  }
  function ringWalls(r, y0, y1, q = null) {
    const n = r.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (q) q(i);
      wallY(r[i * 2], r[i * 2 + 1], r[j * 2], r[j * 2 + 1], y0, y1);
    }
  }
  function hpoly(r, y, up = true) {
    const pts = [];
    for (let i = 0; i < r.length; i += 2) pts.push(new THREE.Vector2(r[i], r[i + 1]));
    const ny = up ? 1 : -1, base = B.nv;
    for (const p of pts) vx(p.x, y, p.y, 0, ny, 0, p.x, y - P0, 0);
    for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) tri(base + t[0], base + t[1], base + t[2], 0, ny, 0);
  }
  function box(r, y0, y1, top = true) { ringWalls(r, y0, y1); if (top) hpoly(r, y1, true); }
  // Ring moved inward by d (bisector offset; fine for the small insets used here).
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
  // Prism or frustum of `s` sides round (x, z), radii r0 (bottom) and r1 (top).
  function prism(x, z, r0, r1, y0, y1, s = 6, cap = false) {
    for (let k = 0; k < s; k++) {
      const a0 = (k / s) * Math.PI * 2, a1 = ((k + 1) / s) * Math.PI * 2, am = (a0 + a1) / 2;
      quad([[x + Math.cos(a0) * r0, y0, z + Math.sin(a0) * r0], [x + Math.cos(a1) * r0, y0, z + Math.sin(a1) * r0],
        [x + Math.cos(a1) * r1, y1, z + Math.sin(a1) * r1], [x + Math.cos(a0) * r1, y1, z + Math.sin(a0) * r1]], [Math.cos(am), 0, Math.sin(am)]);
    }
    if (cap) {
      const c = vx(x, y1, z, 0, 1, 0, x, y1 - P0, 0);
      for (let k = 0; k < s; k++) {
        const a0 = (k / s) * Math.PI * 2, a1 = ((k + 1) / s) * Math.PI * 2;
        tri(c, vx(x + Math.cos(a0) * r1, y1, z + Math.sin(a0) * r1, 0, 1, 0, x, y1 - P0, 0), vx(x + Math.cos(a1) * r1, y1, z + Math.sin(a1) * r1, 0, 1, 0, x, y1 - P0, 0), 0, 1, 0);
      }
    }
  }
  // White steel parasol roof: deck (lattice underside), a sloped visor from the deck's outer edge down and in to the
  // posts at one end (side -1: west, +1: east), and square posts [x, z] standing on yPost.
  function parasol(x0, x1, z0, z1, y, side, xIn, drop, posts, yPost) {
    const r = rect(x0, x1, z0, z1), t = 0.42;
    style(WS, '#DFE8E5'); ringWalls(r, y, y + t); hpoly(r, y + t, true);
    style(WS, '#B3BDBF', [1, 0, 0, 0]); hpoly(r, y, false);
    const xo = side < 0 ? x0 : x1, yl = y - drop, run = Math.abs(xIn - xo);
    quad([[xo, y, z0], [xo, y, z1], [xIn, yl, z1], [xIn, yl, z0]], [side * drop, -run, 0]);
    style(WS, '#DFE8E5');
    quad([[xo - side * 0.1, y + 0.08, z0], [xo - side * 0.1, y + 0.08, z1], [xIn - side * 0.1, yl + 0.08, z1], [xIn - side * 0.1, yl + 0.08, z0]], [-side * drop, run, 0]);
    for (const zz of [z0, z1]) quad([[xo, y, zz], [xIn, yl, zz], [xIn - side * 0.1, yl + 0.08, zz], [xo - side * 0.1, y + 0.08, zz]], [0, 0, zz === z0 ? -1 : 1]);
    for (const [px, pz] of posts) box(rect(px - 0.14, px + 0.14, pz - 0.14, pz + 0.14), yPost, y, false);
  }

  // ------------------------------------------------------------------ TSRB
  P0 = padT;
  const tb = (shops, seed) => style(TB, BRICK[1], [shops, seed, 0, 0]);
  const tg = (seed, top) => style(TG, '#3E554F', [0, seed, 0, top / 32]);
  tg(0.11, T_PAR); wallY(687.0, -341.4, 687.0, -332.0, ybT, yT(T_PAR));            // east face: glass bay at the north end
  tb(0, 0.21); wallY(687.0, -332.0, 687.2, -295.4, ybT, yT(T_PAR));                // east face over the walkway passage
  tb(0, 0.27); wallY(687.2, -295.4, 693.3, -295.4, ybT, yT(T_PAR));                // NE vestibule
  tg(0.33, T_PAR); wallY(693.3, -295.4, 693.3, -287.2, ybT, yT(T_PAR));
  tb(0, 0.3); wallY(693.3, -287.2, 693.0, -287.2, ybT, yT(T_GF));
  tg(0.39, T_PAR); wallY(693.3, -287.2, 697.8, -287.2, yT(T_GF), yT(T_PAR));       // glass wing over the arcade
  tg(0.45, T_PAR); wallY(697.8, -287.2, 697.8, -258.7, yT(T_GF), yT(T_PAR));
  tg(0.52, T_PAR); wallY(696.2, -258.7, 687.7, -258.7, yT(T_GF), yT(T_PAR));        // glass bay inside the white frame
  style(STORE, '#2E3B45', [0, 0.31, 0, 0]); wallY(693.0, -258.7, 687.7, -258.7, ybT, yT(T_GF));
  style(STORE, '#2E3B45', [0, 0.47, 0, 0]); wallY(693.0, -287.2, 693.0, -258.7, ybT, yT(T_GF));   // arcade shop fronts
  tb(1, 0.57); wallY(687.7, -259.2, 650.7, -259.2, ybT, yT(T_L5));                 // 5th St: shops, three office floors
  style(GREYP, '#8D949B', [0, 0.61, T_TOP / 32, 0]); wallY(687.7, -259.2, 650.7, -259.2, yT(T_L5), yT(T_TOP));
  // glass bay on Williams at the corner: bright silver mullions (vP.x = 1, s01) and a white canopy over the shop door
  style(TG, '#3E554F', [1, 0.71, 0, T_TOP / 32]); wallY(650.7, -259.2, 650.7, -267.8, ybT, yT(T_TOP));
  style(WS, '#E8ECEC'); box(rect(649.1, 650.68, -267.4, -259.6), yT(3.6), yT(3.9)); hpoly(rect(649.1, 650.68, -267.4, -259.6), yT(3.6), false);
  tb(0, 0.76); wallY(650.7, -267.8, 650.7, -289.0, ybT, yT(T_PAR));                 // Williams St: brick, a glass bay,
  tg(0.79, T_PAR); wallY(650.7, -289.0, 650.7, -296.0, ybT, yT(T_PAR));              // then grey panels to the step (s03)
  style(TB, '#C2C6C7', [0, 0.8, 1, 0]); wallY(650.7, -296.0, 650.7, -313.0, ybT, yT(T_PAR));
  wallY(650.7, -313.0, 640.8, -313.0, ybT, yT(T_PAR));
  tb(0, 0.86); wallY(640.8, -313.0, 640.8, -341.3, ybT, yT(T_PAR));
  tb(0, 0.92); wallY(640.8, -341.3, 687.0, -341.4, ybT, yT(T_PAR));                 // 6th St
  // top floor strip along 5th St (the Williams St glass bay closes its west end)
  style(GREYP, '#8D949B', [0, 0.19, T_TOP / 32, 0]); wallY(650.7, -267.8, 687.7, -267.8, yT(T_L5), yT(T_TOP));
  wallY(687.7, -267.8, 687.7, -259.2, yT(T_L5), yT(T_TOP));
  style(ROOF, '#B5B2AA', [0, 0.2, 0, 0]); hpoly(rect(650.7, 687.7, -267.8, -259.2), yT(T_TOP - 0.25));
  // main roof inside the parapet, parapet insides and coping
  const TSi = inset(TS, 0.3);
  style(ROOF, '#B5B2AA', [0, 0.5, 0, 0]); hpoly(TSi, yT(T_L5 + 0.3));
  const rev = [];
  for (let i = TSi.length - 2; i >= 0; i -= 2) rev.push(TSi[i], TSi[i + 1]);
  style(PLAIN, '#B9B3AA'); ringWalls(rev, yT(T_L5 + 0.3), yT(T_PAR));
  style(PLAIN, '#E2DDD4');
  for (let i = 0; i < TS.length / 2; i++) {
    const j = (i + 1) % (TS.length / 2);
    quad([[TS[i * 2], yT(T_PAR), TS[i * 2 + 1]], [TS[j * 2], yT(T_PAR), TS[j * 2 + 1]], [TSi[j * 2], yT(T_PAR), TSi[j * 2 + 1]], [TSi[i * 2], yT(T_PAR), TSi[i * 2 + 1]]], [0, 1, 0]);
  }
  // the white stone frame at the plaza corner: two piers and a lintel round the glass bay, the top-floor room behind
  style(WS, '#F2EDE4');
  box(rect(696.2, 698.0, -260.3, -258.5), ybT, yT(22.8), false);
  box(rect(687.4, 689.0, -260.0, -258.5), ybT, yT(22.8), false);
  box(rect(687.4, 698.0, -260.6, -258.5), yT(22.8), yT(T_FRAME));
  hpoly(rect(687.4, 698.0, -260.6, -258.5), yT(22.8), false);
  style(GREYP, '#C2C6C7', [0, 0.35, T_TF / 32, 0]); ringWalls(TF, yT(T_L5), yT(T_TF));
  style(ROOF, '#B5B2AA', [0, 0.6, 0, 0]); hpoly(TF, yT(T_TF));
  // arcade under the glass wing: white square columns and the ceiling
  style(WS, '#F2EDE4');
  for (const z of [-268.2, -277.7, -286.7]) box(rect(696.95, 697.8, z - 0.45, z + 0.45), ybT, yT(T_GF), false);
  style(WS, SOFFIT); hpoly([693.0, -287.2, 697.8, -287.2, 697.8, -260.3, 696.2, -260.3, 696.2, -258.7, 693.0, -258.7], yT(T_GF), false);
  // dark sloped metal canopies over the 5th St shops
  style(PLAIN, '#2F3336');
  for (const [x0, x1] of [[651.6, 659.6], [661.0, 669.6], [670.4, 678.8], [679.6, 687.0]]) {
    const ya = yT(4.2), yb = yT(3.8), z0 = -259.2, z1 = -257.6;
    quad([[x0, ya, z0], [x1, ya, z0], [x1, yb, z1], [x0, yb, z1]], [0, 1, 0.25]);
    quad([[x0, ya - 0.12, z0], [x1, ya - 0.12, z0], [x1, yb - 0.12, z1], [x0, yb - 0.12, z1]], [0, -1, -0.25]);
    quad([[x0, yb - 0.12, z1], [x1, yb - 0.12, z1], [x1, yb, z1], [x0, yb, z1]], [0, 0, 1]);
  }
  // rooftop: the two-storey dark glass penthouse (its NE corner rounded) and the grey panel plant box beside it
  ringWalls(PH, yT(T_L5), yT(T_PH), (i) => tg([0.13, 0.2, 0.27, 0.34, 0.41, 0.59, 0.83][i], 28.8));
  style(ROOF, '#B5B2AA', [0, 0.7, 0, 0]); hpoly(PH, yT(T_PH - 0.3));
  style(GREYP, '#C2C6C7', [1, 0.44, T_PB / 32, 0]); ringWalls(PB, yT(T_L5), yT(T_PB));
  style(ROOF, '#B5B2AA', [0, 0.8, 0, 0]); hpoly(PB, yT(T_PB));

  // the covered walkway north through the passage (white steel shed roof on slender posts)
  const yw = padC + 3.6, wx0 = 693.4, wx1 = 697.5, wz0 = -330.0, wz1 = -287.25;
  style(WS, STEEL);
  quad([[wx0, yw + 0.24, wz0], [wx1, yw + 0.06, wz0], [wx1, yw + 0.06, wz1], [wx0, yw + 0.24, wz1]], [0.05, 1, 0]);
  quad([[wx1, yw - 0.12, wz0], [wx1, yw + 0.06, wz0], [wx1, yw + 0.06, wz1], [wx1, yw - 0.12, wz1]], [1, 0, 0]);
  quad([[wx0, yw, wz0], [wx0, yw + 0.24, wz0], [wx0, yw + 0.24, wz1], [wx0, yw, wz1]], [-1, 0, 0]);
  quad([[wx0, yw, wz0], [wx1, yw - 0.12, wz0], [wx1, yw + 0.06, wz0], [wx0, yw + 0.24, wz0]], [0, 0, -1]);
  style(WS, SOFFIT, [0.5, 0, 0, 0]);
  quad([[wx0, yw, wz0], [wx1, yw - 0.12, wz0], [wx1, yw - 0.12, wz1], [wx0, yw, wz1]], [0, -1, 0]);
  const WPOST = [];
  for (const z of [-289.6, -296.9, -304.2, -311.5, -318.8, -326.1, -329.5]) for (const x of [693.75, 697.15]) WPOST.push([x, z]);
  style(WS, STEEL);
  for (const [x, z] of WPOST) prism(x, z, 0.1, 0.1, H(x, z) - 0.3, yw - 0.05, 6);

  // ------------------------------------------------------------------ Centergy One tower
  P0 = padC;
  const cp = (wf, seed) => style(CP, '#B38A73', [wf, seed, 0, 0]);
  const cg = (pal, seed, top) => style(CG, pal > 0.75 ? '#1B4C57' : pal > 0.25 ? '#1F5045' : '#1E6263', [pal, seed, top / 64, 0]);
  // south face: pier, recessed teal slot, pier
  cp(0.66, 0.12); wallY(733.0, -303.0, 723.4, -303.0, ybC, yC(C_PT));
  cp(0, 0.18); wallY(723.4, -303.0, 723.4, -304.0, ybC, yC(C_PT));
  cg(0, 0.24, C_PAR); wallY(723.4, -304.0, 716.2, -304.0, ybC, yC(C_L14));
  cp(0, 0.29); wallY(716.2, -304.0, 716.2, -303.0, ybC, yC(C_PT));
  cp(0.66, 0.35); wallY(716.2, -303.0, 705.9, -303.0, ybC, yC(C_PT));
  // west face
  cp(0.66, 0.41); wallY(705.9, -303.0, 705.9, -313.6, ybC, yC(C_PT));
  cp(0, 0.47); wallY(705.9, -313.6, 706.7, -313.6, ybC, yC(C_PT));
  cg(0, 0.53, C_PAR); wallY(706.7, -313.6, 706.7, -330.3, ybC, yC(C_L14));
  cp(0, 0.58); wallY(706.7, -330.3, 705.9, -330.3, ybC, yC(C_PT));
  cp(0.66, 0.64); wallY(705.9, -330.3, 705.9, -340.9, ybC, yC(C_PT));
  // north face
  cp(0.66, 0.69); wallY(705.9, -340.9, 716.2, -340.9, ybC, yC(C_PT));
  cp(0, 0.73); wallY(716.2, -340.9, 716.2, -339.9, ybC, yC(C_PT));
  cg(0, 0.79, C_PAR); wallY(716.2, -339.9, 723.4, -339.9, ybC, yC(C_L14));
  cp(0, 0.84); wallY(723.4, -339.9, 723.4, -340.9, ybC, yC(C_PT));
  cp(0.66, 0.9); wallY(723.4, -340.9, 733.0, -340.9, ybC, yC(C_PT));
  // east face, above the slab
  cp(0.66, 0.95); wallY(733.0, -340.9, 733.0, -330.3, yC(S_PAR - 3.0), yC(C_PT));
  cg(0, 0.07, C_PAR); wallY(733.0, -330.3, 733.0, -313.6, yC(S_PAR - 3.0), yC(C_L14));
  cp(0.66, 0.03); wallY(733.0, -313.6, 733.0, -303.0, yC(S_PAR - 3.0), yC(C_PT));
  // pier tops (cast-stone coping) round the set-back glass top floor
  style(WS, '#E6E1D6');
  for (const r of [rect(705.9, 706.7, -313.6, -303.0), rect(705.9, 706.7, -340.9, -330.3), rect(732.0, 733.0, -340.9, -303.0),
    rect(706.7, 716.2, -340.9, -339.9), rect(723.4, 732.0, -340.9, -339.9), rect(706.7, 716.2, -304.0, -303.0), rect(723.4, 732.0, -304.0, -303.0)]) hpoly(r, yC(C_PT));
  ringWalls(L14, yC(C_L14), yC(C_PAR), (i) => cg(0, [0.15, 0.43, 0.67, 0.91][i], C_PAR - 0.8));
  style(ROOF, '#9A9893', [0, 0.4, 0, 0]); hpoly(L14, yC(C_PAR - 0.35));
  // entrance canopy over the slot, at the top of the two-storey lobby
  style(WS, '#E6E9E8');
  box(rect(713.8, 725.8, -304.0, -300.2), yC(C_LOB - 0.8), yC(C_LOB - 0.45));
  style(WS, SOFFIT); hpoly(rect(713.8, 725.8, -304.0, -300.2), yC(C_LOB - 0.8), false);
  // the parasols: one over each corner pier, the visor on the outer (west or east) side; the further ones read lower
  // from the plaza (c09) and the bridge (s03)
  for (const [z0, z1, pz0, pz1] of [[-318.0, -301.2, -303.4, -313.2], [-342.7, -325.9, -340.5, -330.7]]) {
    parasol(702.5, 716.2, z0, z1, yC(C_PS), -1, 705.9, 5.4, [[706.3, pz0], [715.8, pz0], [706.3, pz1], [715.8, pz1]], yC(C_PT));
    parasol(723.4, 735.6, z0, z1, yC(C_PS), 1, 733.0, 5.4, [[723.8, pz0], [732.6, pz0], [723.8, pz1], [732.6, pz1]], yC(C_PT));
  }

  // ------------------------------------------------------------------ glass slab
  cg(1, 0.21, S_PAR - 0.6); wallY(779.4, -302.7, 741.1, -302.7, yC(L_COR - 0.8), yC(S_PAR));
  cg(1, 0.29, S_PAR - 0.6); wallY(741.1, -302.7, 733.0, -302.7, ybC, yC(S_PAR));
  cg(1, 0.37, S_PAR - 0.6); wallY(779.4, -340.6, 779.4, -302.7, ybC, yC(S_PAR));
  cg(1, 0.45, S_PAR - 0.6); wallY(733.0, -340.6, 779.4, -340.6, ybC, yC(S_PAR));
  style(ROOF, '#8F8E88', [0, 0.7, 0, 0]); hpoly(SL, yC(S_PAR - 0.4));
  style(PLAIN, '#B9B6AE'); box(rect(746.0, 768.0, -334.0, -316.0), yC(S_PAR - 0.4), yC(S_PAR + 3.6));
  style(PLAIN, '#8A5E4A'); box(rect(735.8, 737.8, -306.6, -304.6), yC(S_PAR - 0.4), yC(S_PAR + 3.8));

  // ------------------------------------------------------------------ low wing
  const lb = (seed) => style(LB, '#A88465', [1, seed, 0, 0]);
  lb(0.17); wallY(778.9, -257.9, 748.6, -257.9, ybC, yC(L_COR));                  // 5th St
  cg(0.5, 0.23, L_TOP); wallY(748.6, -257.9, 741.1, -257.9, ybC, yC(L_COR));        // glass corner
  cg(0.5, 0.31, L_TOP); wallY(741.1, -257.9, 741.1, -265.4, ybC, yC(L_COR));
  lb(0.39); wallY(741.1, -265.4, 741.1, -302.7, ybC, yC(L_COR));                    // plaza
  lb(0.47); wallY(778.9, -302.7, 778.9, -257.9, ybC, yC(L_COR));                    // Spring St
  style(ROOF, '#A9A69E', [0, 0.2, 0, 0]); hpoly(LW, yC(L_COR - 0.35));
  // projecting cornice cap on the brick faces; thin roof slab over the glass corner
  style(WS, '#E6E1D6');
  for (const [ax, az, bx, bz, ox, oz] of [[748.6, -257.9, 779.35, -257.9, 0, 1], [778.9, -257.45, 778.9, -302.7, 1, 0], [741.1, -265.4, 741.1, -302.7, -1, 0]]) {
    const cx = ox * 0.45, cz = oz * 0.45, y0 = yC(L_COR - 0.3), y1 = yC(L_COR + 0.05);
    quad([[ax, y1, az], [bx, y1, bz], [bx + cx, y1, bz + cz], [ax + cx, y1, az + cz]], [0, 1, 0]);
    quad([[ax + cx, y0, az + cz], [bx + cx, y0, bz + cz], [bx + cx, y1, bz + cz], [ax + cx, y1, az + cz]], [ox, 0, oz]);
    quad([[ax, y0, az], [bx, y0, bz], [bx + cx, y0, bz + cz], [ax + cx, y0, az + cz]], [0, -1, 0]);
  }
  style(WS, '#DADDDC'); box(rect(739.9, 749.8, -266.6, -256.7), yC(L_COR + 0.05), yC(L_COR + 0.45));
  style(WS, SOFFIT); hpoly(rect(739.9, 749.8, -266.6, -256.7), yC(L_COR + 0.05), false);
  // green awnings over the shops, on the plaza and 5th St faces (bays match the shader's 3 m shop bays)
  style(PLAIN, '#214A33');
  const awning = (ax, az, bx, bz, i, nb) => {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, nx = uz, nz = -ux, bw = L / nb;
    const s0 = i * bw + 0.25, s1 = (i + 1) * bw - 0.25, ya = yC(3.6), yb = yC(2.95), d = 1.3;
    const P = (s, o, y) => [ax + ux * s + nx * o, y, az + uz * s + nz * o];
    quad([P(s0, 0, ya), P(s1, 0, ya), P(s1, d, yb), P(s0, d, yb)], [nx * 0.4, 1, nz * 0.4]);
    quad([P(s0, d, yb - 0.3), P(s1, d, yb - 0.3), P(s1, d, yb), P(s0, d, yb)], [nx, 0, nz]);
    quad([P(s0, 0, ya - 0.06), P(s1, 0, ya - 0.06), P(s1, d, yb - 0.3), P(s0, d, yb - 0.3)], [-nx * 0.4, -1, -nz * 0.4]);
    for (const s of [s0, s1]) quad([P(s, 0, ya), P(s, d, yb), P(s, d, yb - 0.3), P(s, 0, ya - 0.06)], [ux * (s === s0 ? -1 : 1), 0, uz * (s === s0 ? -1 : 1)]);
  };
  for (let i = 0; i < 12; i++) if (i !== 7) awning(741.1, -265.4, 741.1, -302.7, i, 12);
  for (let i = 3; i < 10; i++) awning(778.9, -257.9, 748.6, -257.9, i, 10);

  // ------------------------------------------------------------------ plaza: pavers on the terrain, curbs, trees, lamps
  // Paving: the outline less the beds, triangulated, split until no edge exceeds 2.8 m, draped on the terrain.
  {
    const V2 = (r) => { const a = []; for (let i = 0; i < r.length; i += 2) a.push(new THREE.Vector2(r[i], r[i + 1])); return a; };
    const o = V2(PAVE_OUT), hs = [BED_W, BED_E1, BED_E2].map(V2), all = o.concat(...hs);
    style(PAVE, '#A79C90');
    const put = (p) => vx(p[0], H(p[0], p[1]) + 0.09, p[1], 0, 1, 0, p[0], p[1], 0);
    const emit = (a, b, c, d) => {
      const e = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(c[0] - a[0], c[1] - a[1]));
      if (e > 2.8 && d < 7) {
        const ab = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], bc = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], ca = [(c[0] + a[0]) / 2, (c[1] + a[1]) / 2];
        emit(a, ab, ca, d + 1); emit(ab, b, bc, d + 1); emit(ca, bc, c, d + 1); emit(ab, bc, ca, d + 1);
        return;
      }
      tri(put(a), put(b), put(c), 0, 1, 0);
    };
    for (const t of THREE.ShapeUtils.triangulateShape(o, hs)) emit(...t.map((k) => [all[k].x, all[k].y]), 0);
  }
  // Granite curbs round the beds (on the bed side of the line, following the terrain).
  style(PLAIN, '#8F8A82');
  for (const r of [BED_W, BED_E1, BED_E2, BED_NE, BED_NW]) {
    let s = 0;
    const p = [];
    for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; s += r[i] * r[j + 1] - r[j] * r[i + 1]; p.push([r[i], r[i + 1]]); }
    if (s < 0) p.reverse();
    for (let i = 0; i < p.length; i++) {
      const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], len = Math.hypot(bx - ax, bz - az);
      if (len < 0.05) continue;
      const nx = (bz - az) / len, nz = -(bx - ax) / len, k = Math.ceil(len / 2.5);
      for (let q = 0; q < k; q++) {
        const x0 = ax + (bx - ax) * (q / k), z0 = az + (bz - az) * (q / k), x1 = ax + (bx - ax) * ((q + 1) / k), z1 = az + (bz - az) * ((q + 1) / k);
        const h0 = H(x0, z0), h1 = H(x1, z1), w = 0.16;
        quad([[x0, h0 + 0.2, z0], [x1, h1 + 0.2, z1], [x1 - nx * w, h1 + 0.2, z1 - nz * w], [x0 - nx * w, h0 + 0.2, z0 - nz * w]], [0, 1, 0]);
        quad([[x0, h0 - 0.1, z0], [x1, h1 - 0.1, z1], [x1, h1 + 0.2, z1], [x0, h0 + 0.2, z0]], [nx, 0, nz]);
        quad([[x0 - nx * w, h0 - 0.1, z0 - nz * w], [x1 - nx * w, h1 - 0.1, z1 - nz * w], [x1 - nx * w, h1 + 0.2, z1 - nz * w], [x0 - nx * w, h0 + 0.2, z0 - nz * w]], [-nx, 0, -nz]);
      }
    }
  }
  // Trees in the beds: vase-shaped street trees (c09, c12) that branch low and widen upward, four jittered blobs each,
  // leafy for October. The crowns by the tower are drawn in so they clear its walls.
  const ico = new THREE.IcosahedronGeometry(1, 1), ip = ico.attributes.position.array;
  const jit = (a, b, c) => { const h = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return h - Math.floor(h); };
  const LEAVES = ['#4F7A33', '#39582D', '#5E8236', '#4C6A35'];
  TREES.forEach(([x, z], t) => {
    const g = H(x, z), sc = 0.86 + 0.26 * jit(x, z, 3);
    style(PLAIN, '#4E4339');
    prism(x, z, 0.22 * sc, 0.13 * sc, g - 0.3, g + 6.0 * sc, 6);
    style(LEAF, LEAVES[t % 4], [0, (t * 0.137) % 1, 0, 0]);
    const blobs = [[0, 10.4, 0, 3.2], [2.3, 8.4, 0.7, 2.6], [-2.1, 8.7, -1.0, 2.7], [0.3, 5.4, 0.6, 2.0]];
    const nar = z < -290 ? 0.7 : 1;
    const rot = jit(z, x, 7) * Math.PI * 2, cr = Math.cos(rot), sr = Math.sin(rot);
    for (const [bx0, oy, bz0, sz0] of blobs) {
      const ox = (bx0 * cr - bz0 * sr) * sc * nar, oz = (bx0 * sr + bz0 * cr) * sc * nar, sz = sz0 * sc * nar;
      const P = (k) => { const r = sz * (0.82 + 0.36 * jit(ip[k] + t, ip[k + 1] + ox, ip[k + 2] + oz)); return [x + ox + ip[k] * r, g + oy * sc + ip[k + 1] * r * 0.85, z + oz + ip[k + 2] * r]; };
      for (let k = 0; k < ip.length; k += 9) {
        const v = [P(k), P(k + 3), P(k + 6)];
        const cx = (ip[k] + ip[k + 3] + ip[k + 6]) / 3, cy = (ip[k + 1] + ip[k + 4] + ip[k + 7]) / 3, cz = (ip[k + 2] + ip[k + 5] + ip[k + 8]) / 3;
        const cl = Math.hypot(cx, cy, cz) || 1;
        let nx = cx / cl, ny = cy / cl + 0.25, nz = cz / cl;
        const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        const ids = v.map((p) => vx(p[0], p[1], p[2], nx, ny, nz, 0, 0, 0));
        tri(ids[0], ids[1], ids[2], cx, cy, cz);
      }
    }
  });
  ico.dispose();
  // Black lamp posts with warm globes along the east edge of the axis.
  const glb = new THREE.IcosahedronGeometry(1, 0), gp = glb.attributes.position.array;
  for (const [x, z] of LAMPS) {
    const g = H(x, z);
    style(PLAIN, '#1E1F20');
    prism(x, z, 0.16, 0.11, g - 0.1, g + 0.6, 6);
    prism(x, z, 0.065, 0.055, g + 0.6, g + 3.95, 6);
    prism(x, z, 0.06, 0.13, g + 3.95, g + 4.05, 6);
    prism(x, z, 0.13, 0.02, g + 4.45, g + 4.62, 6);
    style(PLAIN, '#EFE8D6', [1, 0, 0, 0]);
    for (let k = 0; k < gp.length; k += 9) {
      const ids = [0, 3, 6].map((o) => vx(x + gp[k + o] * 0.24, g + 4.25 + gp[k + o + 1] * 0.24, z + gp[k + o + 2] * 0.24, gp[k + o], gp[k + o + 1], gp[k + o + 2], 0, 0, 0));
      tri(ids[0], ids[1], ids[2], gp[k] + gp[k + 3] + gp[k + 6], gp[k + 1] + gp[k + 4] + gp[k + 7], gp[k + 2] + gp[k + 5] + gp[k + 8]);
    }
  }
  glb.dispose();

  // ------------------------------------------------------------------ mesh
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(B.c), 3, true));
  geo.setAttribute('aW', new THREE.Float32BufferAttribute(B.a, 4));
  geo.setAttribute('aP', new THREE.BufferAttribute(new Uint8Array(B.q), 4, true));
  geo.setIndex(B.nv > 65535 ? new THREE.Uint32BufferAttribute(B.i, 1) : new THREE.Uint16BufferAttribute(B.i, 1));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, facadeMaterial(look));
  mesh.matrixAutoUpdate = false;
  mesh.name = 'tsrb_centergy:body';
  const group = new THREE.Group();
  group.name = 'landmark:tsrb_centergy';
  group.add(mesh);
  ctx.castShadow(mesh);

  // ------------------------------------------------------------------ collision (ids prefixed with the key)
  const C = ctx.collide, id = (s) => `tsrb_centergy:${s}`;
  C.addPolygon(F(TSC), { top: yT(T_L5 + 0.3), bottom: ybT - 2, id: id('tsrb') });
  C.addPolygon(F([693.0, -287.2, 697.8, -287.2, 697.8, -260.3, 696.2, -260.3, 696.2, -258.7, 693.0, -258.7]), { top: yT(T_L5 + 0.3), bottom: yT(T_GF - 0.35), id: id('tsrb-wing') });
  C.addPolygon(F(rect(650.7, 687.7, -267.8, -259.2)), { top: yT(T_TOP - 0.25), bottom: yT(T_L5 - 0.4), id: id('tsrb-top') });
  C.addPolygon(F(PH), { top: yT(T_PH - 0.3), bottom: yT(T_L5 - 0.4), id: id('tsrb-penthouse') });
  C.addPolygon(F(PB), { top: yT(T_PB), bottom: yT(T_L5 - 0.4), id: id('tsrb-plant') });
  C.addPolygon(F(TF), { top: yT(T_TF), bottom: yT(T_L5 - 0.4), id: id('tsrb-top-floor') });
  C.addPolygon(F(rect(696.2, 698.0, -260.3, -258.5)), { top: yT(T_FRAME), bottom: ybT - 2, id: id('tsrb-pier') });
  C.addPolygon(F(rect(687.4, 689.0, -260.0, -258.5)), { top: yT(T_FRAME), bottom: ybT - 2, id: id('tsrb-pier-w') });
  C.addPolygon(F(rect(687.4, 698.0, -260.6, -258.5)), { top: yT(T_FRAME), bottom: yT(22.6), id: id('tsrb-lintel') });
  [-268.2, -277.7, -286.7].forEach((z, k) => C.addPolygon(F(rect(696.95, 697.8, z - 0.45, z + 0.45)), { top: yT(T_GF), bottom: ybT - 2, id: id(`tsrb-column${k}`), walkable: false }));
  C.addPolygon(F(rect(wx0, wx1, wz0, wz1)), { top: yw + 0.24, bottom: yw - 0.15, id: id('walkway-roof') });
  WPOST.forEach(([x, z], k) => C.addCircle(x, z, 0.12, { top: yw, bottom: H(x, z) - 1, id: id(`walkway-post${k}`), walkable: false }, 6));
  C.addPolygon(F(TW), { top: yC(C_PAR - 0.35), bottom: ybC - 2, id: id('tower') });
  C.addPolygon(F(rect(713.8, 725.8, -303.0, -300.2)), { top: yC(C_LOB - 0.45), bottom: yC(C_LOB - 0.9), id: id('tower-canopy') });
  C.addPolygon(F(SL), { top: yC(S_PAR - 0.4), bottom: ybC - 2, id: id('slab') });
  C.addPolygon(F(LW), { top: yC(L_COR - 0.35), bottom: ybC - 2, id: id('wing') });
  TREES.forEach(([x, z], k) => C.addCircle(x, z, 0.25, { top: H(x, z) + 4, bottom: H(x, z) - 1, id: id(`tree${k}`), walkable: false }, 8));
  LAMPS.forEach(([x, z], k) => C.addCircle(x, z, 0.15, { top: H(x, z) + 4.6, bottom: H(x, z) - 1, id: id(`lamp${k}`), walkable: false }, 6));

  // ------------------------------------------------------------------ no generated trees, tufts or furniture here
  ctx.treeless.push(F([697.9, -253.4, 741.0, -252.8, 741.0, -302.6, 705.6, -303.3, 693.0, -303.3, 693.0, -258.9, 697.9, -258.9]));
  ctx.treeless.push(F(rect(692.6, 698.4, -331.0, -287.2)));   // the covered walkway
  return group;
}

// ---------------------------------------------------------------------- the facade material
function facadeMaterial(look) {
  const u = (hex) => ({ value: look.linV(hex) });
  const g = (x) => x.toFixed(2);   // a height constant as a GLSL float literal
  return look.litMaterial({
    vertexColors: true,
    uniforms: {
      uTB0: u(BRICK[0]), uTB1: u(BRICK[1]), uTB2: u(BRICK[2]), uStone: u(STONE), uWhite: u(STEEL), uSoffit: u(SOFFIT),
      uAlu: u(ALU), uBand: u('#E6E1D6'), uPaveR: u('#8E6A58'),
    },
    vertexPars: /* glsl */ `
attribute vec4 aW; attribute vec4 aP;
varying vec4 vW; varying vec4 vP;`,
    vertexMain: /* glsl */ `
vColor = pow(vColor, vec3(2.2));
vW = aW; vP = aP;`,
    // plaza pavers lean toward the camera a little so footway ribbons under them never show through
    vertexWorld: 'if (aW.w > 7.5 && aW.w < 8.5) wp.xyz = mix(wp.xyz, uCamPos, 0.0007);',
    fragmentPars: /* glsl */ `
varying vec4 vW; varying vec4 vP;
uniform vec3 uTB0, uTB1, uTB2, uStone, uWhite, uSoffit, uAlu, uBand, uPaveR;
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
// What is seen through shop glass: a room of height hs and depth dd behind the pane (interior mapping).
vec3 room(float u, float fy, float hs, float dd, vec3 R, vec3 T, float rN, float seed, out float lamp) {
  float s = R.y / rN, a = dot(R, T) / rN;
  float tc = s > 0.0 ? (hs - fy) / s : fy / max(-s, 1e-4);
  lamp = 0.0;
  if (tc < dd) {
    float x = u + tc * a, z = tc;
    if (s > 0.0) {
      float lgt = thin(abs(fract(x / 2.4) - 0.5), 0.12, 0.05) * thin(abs(fract(z / 2.4) - 0.5), 0.12, 0.05);
      lamp = 0.4 + 0.6 * lgt;
      return mix(vec3(0.24, 0.23, 0.21), vec3(0.95, 0.88, 0.74), lgt);
    }
    return vec3(0.12, 0.1, 0.09) * (0.85 + 0.3 * hash2(floor(vec2(x, z) * 0.8) + seed));
  }
  float x = u + dd * a, y = fy + s * dd;
  float k = hash2(vec2(floor(x / 1.8), seed + 5.0));
  vec3 w = vec3(0.2, 0.18, 0.16) * (0.7 + 0.6 * k);
  w = mix(w, vec3(0.1, 0.09, 0.08), step(y, 1.9) * step(0.55, k));
  lamp = 0.25;
  return w;
}
// Running-bond modular brick (0.2 x 0.067 m): each brick a shade between dk and lt round the main colour c, mortar
// joints; averaged to c where the courses get smaller than a couple of pixels.
vec3 brickC(vec3 dk, vec3 c, vec3 lt, float u, float v, float au, float av, float seed) {
  float row = floor(v / 0.0667);
  float uu = u + 0.1 * mod(row, 2.0);
  vec2 cell = vec2(floor(uu / 0.2), row) + seed;
  float t = 0.5 * (hash2(cell) + hash2b(cell));
  vec3 b = t < 0.5 ? mix(dk, c, t * 2.0) : mix(c, lt, t * 2.0 - 1.0);
  float j = max(thin(abs(fract(v / 0.0667 + 0.5) - 0.5) * 0.0667, 0.005, av), thin(abs(fract(uu / 0.2 + 0.5) - 0.5) * 0.2, 0.005, au));
  b = mix(b, c * 0.5 + vec3(0.07, 0.065, 0.06), j * 0.7);
  b = mix(c, b, smoothstep(1.0, 2.6, 0.0667 / av));
  return b * (0.93 + 0.14 * vnoise(vec2(u * 0.21, v * 0.37) + seed));
}
// Office window glass: a dark interior tint with the sky and the street in reflection.
vec3 winGlass(vec3 tint, vec3 R, vec3 nn, float h, float fres) {
  return mix(tint * (0.6 + 0.5 * h), skyRefl(R, nn, (h - 0.5) * 0.3) * 0.85, fres);
}`,
    fragmentMain: /* glsl */ `
int kind = int(vW.w + 0.5);
float u = vW.x, v = vW.y, L = max(vW.z, 0.05);
float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4);
vec3 n0 = n;
vec3 R = normalize(vWorld - uCamPos);
vec3 T = vec3(-n0.z, 0.0, n0.x);                 // along the wall, the way u grows
float rN = max(-dot(R, n0), 0.04);
float fres = 0.2 + 0.55 * pow(1.0 - rN, 3.0);
vec3 wc = vec3(1.0, 0.7, 0.42);                  // warm interior light
float glow = 0.0;
bool wallAO = true;

if (kind == 0) {
  // ---- TSRB brick: shop floor (5 m) and three office floors (4.3 m), parapet. Paired windows with cast-stone sills
  // under a darker soldier course; on 5th St (vP.x) the shop floor is glass between brick piers under a soldier band.
  float nb = max(1.0, floor(L / 3.45 + 0.5)), bw = L / nb;
  float bi = floor(u / bw), bx = u - (bi + 0.5) * bw;
  float shops = step(0.5, vP.x), gf = 1.0 - step(5.0, v);
  float fl = gf > 0.5 ? -1.0 : floor((v - 5.0) / 4.3);
  float fy = gf > 0.5 ? v : (v - 5.0) - fl * 4.3;
  float wy0 = gf > 0.5 ? 1.2 : 0.95, wy1 = gf > 0.5 ? 3.9 : 3.35;
  float rows = step(v, 17.9) * (1.0 - shops * gf);
  float win = inside(abs(bx), -1.0, 0.82, au) * inside(fy, wy0, wy1, av) * rows;
  float sill = inside(abs(bx), -1.0, 0.98, au) * inside(fy, wy0 - 0.24, wy0 + 0.01, av) * rows;
  float lint = inside(abs(bx), -1.0, 0.98, au) * inside(fy, wy1 - 0.01, wy1 + 0.24, av) * rows;
  vec3 c = brickC(uTB0, vColor, uTB2, u, v, au, av, vP.y * 50.0);
  if (vP.z > 0.5) {   // light grey metal panels instead of brick (the NW part of the Williams St face)
    float jp = max(thin(abs(fract(u / 1.15 + 0.5) - 0.5) * 1.15, 0.012, au), thin(abs(fract(v / 1.075 + 0.5) - 0.5) * 1.075, 0.012, av));
    c = vColor * (0.94 + 0.08 * hash2(vec2(floor(u / 1.15), floor(v / 1.075)) + 4.0)) * (1.0 - 0.22 * jp);
  }
  float h = hash2(vec2(bi + floor(vP.y * 97.0), fl + 11.0));
  vec3 gl = winGlass(vec3(0.07, 0.085, 0.085), R, n0, h, fres);
  gl = mix(gl, uAlu * 0.5, max(thin(abs(bx), 0.04, au), thin(abs(fy - wy1 + 0.55), 0.03, av)));
  vec3 pat = mix(c, c * 0.8, lint);
  pat = mix(pat, uStone, sill);
  pat = mix(pat, gl, win);
  float sf = shops * gf * inside(abs(bx), -1.0, 0.5 * bw - 0.45, au) * inside(v, 0.25, 3.85, av);
  float lamp = 0.0;
  vec3 rm = room(bx + 0.5 * bw, v - 0.25, 3.6, 7.0, R, T, rN, bi + vP.y * 13.0, lamp);
  vec3 sg = mix(rm * 0.6, skyRefl(R, n0, 0.0) * 0.7, fres);
  sg = mix(sg, vec3(0.05, 0.05, 0.055), max(thin(abs(fract(bx / 1.55 + 0.5) - 0.5) * 1.55, 0.04, au), thin(abs(v - 3.05), 0.04, av)));
  pat = mix(pat, sg, sf);
  pat = mix(pat, c * 0.76, shops * inside(v, 4.35, 5.0, av));
  float fine = smoothstep(1.6, 4.5, min(bw / au, 4.3 / av));
  float share = rows * 0.26 + shops * gf * 0.6;
  vec3 glA = mix(vec3(0.08), skyRefl(R, n0, 0.0) * 0.8, fres);
  albedo = mix(mix(vColor * 0.97, glA, share), pat, fine);
  albedo = mix(albedo, uStone, inside(v, 17.55, 17.9, av));       // cast-stone band at the top of the brick
  albedo = mix(albedo, uStone * 1.04, inside(v, 18.95, 40.0, av)); // coping
  albedo = mix(albedo, uStone * 0.62, 1.0 - step(0.5, v));          // granite base course
  float lit = step(hash2b(vec2(floor(bi * 0.5) + floor(vP.y * 61.0), fl + 3.0)), 0.4);
  glow = mix(share * 0.3, win * lit * (0.5 + 0.5 * h) + sf * (0.2 + 0.8 * lamp * lamp), fine);
} else if (kind == 1) {
  // ---- TSRB green curtain wall: light grey column covers on a ~9.3 m grid, grey mullions every sixth of a bay, a
  // light grey band at each floor over a row of opaque spandrel glass, a transom, shop glass at street level, a top band.
  float nM = max(1.0, floor(L / 9.3 + 0.5)), pM = L / nM, pw = pM / 6.0;
  float mi = floor(u / pw), fu = u - mi * pw;
  float gf = 1.0 - step(5.0, v);
  float F0 = v < 17.9 ? 5.0 : 17.9, FH = 4.3;
  float fl = gf > 0.5 ? -1.0 : floor((v - F0) / FH);
  float fy = gf > 0.5 ? v : (v - F0) - fl * FH;
  float cm = mod(u, pM);
  float colm = thin(min(cm, pM - cm), 0.22, au);
  float spd = inside(fy, -0.05, 0.42, av) * (1.0 - gf);
  float sgl = inside(fy, 0.42, 1.25, av) * (1.0 - gf);
  float mul = max(thin(min(fu, pw - fu), 0.05, au), max(thin(abs(fy - 1.25), 0.04, av), thin(abs(fy - 3.65), 0.035, av)) * (1.0 - gf));
  float band = inside(v, vP.w * 32.0 - 1.1, 99.0, av);
  float h = hash2(vec2(mi + floor(vP.y * 131.0), fl + 5.0));
  vec3 lg = uAlu * 0.95;
  vec3 rt = vec3(0.42, 0.6, 0.52);
  vec3 gl = mix(vColor * (0.55 + 0.35 * h) * (0.85 + 0.25 * clamp(fy / FH, 0.0, 1.0)), skyRefl(R, n0, (h - 0.5) * 0.3) * rt, fres);
  gl = mix(gl, vColor * 0.5 + skyRefl(R, n0, 0.0) * rt * 0.12, sgl);
  float lamp = 0.0;
  if (gf > 0.5) { vec3 rm = room(u, v, 4.6, 8.0, R, T, rN, mi, lamp); gl = mix(rm * 0.65, skyRefl(R, n0, 0.0) * 0.75, fres); }
  float wht = max(max(spd, colm), band);
  vec3 pat = mix(gl, uAlu * (vP.x > 0.5 ? 1.05 : 0.62), mul);   // vP.x 1: the Williams St corner bay's silver grid
  pat = mix(pat, lg, wht);
  float glassM = (1.0 - wht) * (1.0 - mul) * (1.0 - sgl);
  float fine = smoothstep(1.6, 4.5, min(pw / au, FH / av));
  vec3 glA = mix(vColor * 0.62, skyRefl(R, n0, 0.0) * rt, fres);
  albedo = mix(mix(glA, lg, 0.2 + 0.8 * band), pat, fine);
  float lit = step(hash2b(vec2(floor(mi / 3.0) + floor(vP.y * 89.0), fl + 7.0)), gf > 0.5 ? 0.85 : 0.45);
  glow = mix(0.07, glassM * (gf > 0.5 ? 0.15 + 0.85 * lamp * lamp : lit * (0.45 + 0.4 * h)), fine) * (1.0 - band);
} else if (kind == 2) {
  // ---- Centergy tan brick piers: a cast-stone band at each floor line, one wide four-pane window per floor (vP.x of
  // the pier width) in a light frame, down to the paving (only the slot holds the glazed lobby), a darker brick band
  // at the top.
  vec3 c = brickC(vColor * 0.76, vColor, vColor * 1.17, u, v, au, av, vP.y * 40.0);
  float fl = floor((v - ${g(C_LOB)}) / ${g(C_FH)}), fy = (v - ${g(C_LOB)}) - fl * ${g(C_FH)};
  float office = step(0.6, v) * step(v, ${g(C_L14)});
  float ww = vP.x * L * 0.5, cx = u - 0.5 * L;
  float win = inside(abs(cx), -1.0, ww, au) * inside(fy, 0.85, 3.15, av) * office;
  float inner = inside(abs(cx), -1.0, ww - 0.13, au) * inside(fy, 0.98, 3.02, av);
  float pq = max(2.0 * ww / 4.0, 0.1);
  float mul = win * max(1.0 - inner, thin(abs(fract((cx + ww) / pq + 0.5) - 0.5) * pq, 0.045, au));
  float band = inside(fy, 0.0, 0.5, av) * step(0.6, v) * step(v, ${g(C_L14 + 0.5)});
  float h = hash2(vec2(floor(vP.y * 71.0), fl + 3.0));
  vec3 gl = mix(vec3(0.03, 0.1, 0.11) * (0.7 + 0.6 * h), skyRefl(R, n0, (h - 0.5) * 0.3) * vec3(0.75, 0.95, 0.95), fres);
  vec3 pat = mix(c, uBand, band);
  pat = mix(pat, mix(gl, uWhite * 0.8, mul), win);
  float topB = inside(v, ${g(C_L14)}, 80.0, av);
  pat = mix(pat, c * 0.72, topB);
  float fine = smoothstep(1.6, 4.5, min(max(2.0 * ww, 1.0) / au, ${g(C_FH)} / av));
  float share = office * vP.x * 0.52;
  vec3 far = mix(mix(vColor, uBand, 0.11 * office), gl * 0.9 + uWhite * 0.1, share);
  far = mix(far, vColor * 0.72, topB);
  albedo = mix(far, pat, fine);
  albedo = mix(albedo, uStone * 0.62, 1.0 - step(0.3, v));
  float lit = step(hash2b(vec2(floor(vP.y * 37.0), fl + 1.0)), 0.5);
  glow = mix(share * 0.25, win * (1.0 - mul) * lit * (0.5 + 0.4 * h), fine);
} else if (kind == 3) {
  // ---- Centergy glass. vP.x: 0 slot and top floor (teal, floors from the lobby top), 0.5 low-wing corner (3.6 m
  // floors), 1 slab (blue-teal, light spandrel bands, a stronger mullion every third pane; its floor lines meet the
  // tower's bands). vP.z: where the top band starts.
  float pal = vP.x;
  bool slab = pal > 0.75, wing = pal > 0.25 && pal < 0.75;
  float F0 = pal < 0.25 ? ${g(C_LOB)} : (slab ? ${g(C_LOB - C_FH)} : 5.0), FH = wing ? 3.6 : ${g(C_FH)};
  float nb = max(1.0, floor(L / 1.5 + 0.5)), pw = L / nb;
  float mi = floor(u / pw), fu = u - mi * pw;
  float gf = 1.0 - step(F0, v);
  float fl = gf > 0.5 ? -1.0 : floor((v - F0) / FH);
  float fy = gf > 0.5 ? v : (v - F0) - fl * FH;
  float sb = slab ? 1.45 : 0.45;
  float spd = inside(fy, -0.03, sb, av) * (1.0 - gf);
  float mul = max(thin(min(fu, pw - fu), 0.035, au), thin(abs(fy - sb - 0.62 * (FH - sb)), 0.03, av) * (1.0 - gf));
  float m3 = slab ? thin(min(mod(u, 3.0 * pw), 3.0 * pw - mod(u, 3.0 * pw)), 0.09, au) : 0.0;
  float h = hash2(vec2(mi + floor(vP.y * 113.0), fl + 9.0));
  float cloud = 0.9 + 0.2 * fbm3(vec2(u, v) * 0.05 + vP.y * 20.0);
  vec3 rt = slab ? vec3(0.42, 0.8, 0.95) : vec3(0.5, 0.85, 0.72);
  float gr = slab ? 0.12 + 0.35 * pow(1.0 - rN, 2.0) : 0.22 + 0.45 * pow(1.0 - rN, 2.0);
  vec3 refl = skyRefl(R, n0, (h - 0.5) * (slab ? 0.08 : 0.3)) * cloud * rt;
  vec3 gl = mix(vColor * (slab ? 0.9 + 0.1 * h : 0.78 + 0.25 * h) * (0.85 + 0.3 * clamp((fy - sb) / (FH - sb), 0.0, 1.0)), refl, gr);
  vec3 spc = slab ? mix(vColor * 2.2 + vec3(0.06), refl * 0.7, 0.35) : uBand * 0.75;
  float lamp = 0.0;
  if (gf > 0.5) { vec3 rm = room(u, v - 0.2, F0 - 0.6, 10.0, R, T, rN, mi, lamp); gl = mix(rm * 0.7, skyRefl(R, n0, 0.0) * 0.75, fres); }
  float fln = slab ? inside(fy, -0.03, 0.3, av) * (1.0 - gf) : 0.0;   // the slab's light floor line
  vec3 pat = mix(gl, spc, spd);
  pat = mix(pat, uAlu * 0.55, max(mul, m3));
  pat = mix(pat, uAlu * 0.95, fln);
  float tb = inside(v, vP.z * 64.0, 99.0, av);
  vec3 tbc = slab ? uAlu * 0.9 : uBand * 0.78;
  pat = mix(pat, tbc, tb);
  float fine = smoothstep(1.6, 4.5, min(pw / au, FH / av));
  vec3 far = mix(mix(vColor * 0.85, skyRefl(R, n0, 0.0) * cloud * rt, gr), spc, (sb / FH) * (1.0 - gf));
  if (slab) far = mix(far, uAlu * 0.95, (0.33 / FH) * (1.0 - gf));
  albedo = mix(mix(far, tbc, tb), pat, fine) * (slab ? 0.8 : wing ? 1.3 : 1.0) * (1.0 + 0.2 * max(dot(n0, uSunDir), 0.0));
  if (v < -0.3) {
    // plinth where the ground falls away to 6th St: concrete with dark service openings
    float od = inside(fract(u / 9.0), 0.25, 0.75, au / 9.0) * inside(v, -4.6, -1.0, av);
    albedo = mix(vec3(0.33, 0.32, 0.3) * (0.9 + 0.2 * vnoise(vec2(u, v) * 0.7)), vec3(0.04), od);
  } else {
    n = vec3(0.0, -1.0, 0.0);   // mirror glass: lit by what it reflects, not by the sun
  }
  float lit = step(hash2b(vec2(floor(mi / 2.0) + floor(vP.y * 61.0), fl + 1.0)), 0.42);
  float hw = hash2(vec2(mi, fl) + 13.0);
  wc = mix(vec3(1.0, 0.72, 0.44), vec3(0.75, 0.8, 0.88), step(0.7, hw));
  glow = mix(0.2 * (1.0 - sb / FH), (1.0 - spd) * (1.0 - mul) * (gf > 0.5 ? 0.2 + 0.8 * lamp * lamp : lit * (0.4 + 0.4 * hw)), fine) * (1.0 - tb) * step(-0.3, v);
} else if (kind == 4) {
  // ---- Centergy low wing: tan brick, continuous cream sill and head bands, one window per ~3 m bay, shop fronts
  // under the awnings, a thick cream cornice.
  float nb = max(1.0, floor(L / 3.0 + 0.5)), bw = L / nb;
  float bi = floor(u / bw), bx = u - (bi + 0.5) * bw;
  float up = step(5.0, v) * step(v, ${g(L_TOP - 0.4)});
  float fl = floor((v - 5.0) / 3.6), fy = (v - 5.0) - fl * 3.6;
  vec3 c = brickC(vColor * 0.78, vColor, vColor * 1.22, u, v, au, av, vP.y * 30.0);
  float win = inside(abs(bx), -1.0, 0.7, au) * inside(fy, 0.8, 2.8, av) * up;
  float mul = max(thin(abs(bx), 0.035, au), thin(abs(fy - 2.1), 0.03, av)) * win;
  float bands = max(inside(fy, 0.55, 0.8, av), inside(fy, 2.95, 3.1, av)) * up;
  float h = hash2(vec2(bi + floor(vP.y * 83.0), fl + 2.0));
  vec3 gl = winGlass(vec3(0.05, 0.09, 0.08), R, n0, h, fres);
  vec3 pat = mix(c, uBand, bands);
  pat = mix(pat, mix(gl, uWhite * 0.78, mul), win);
  float shopZ = step(0.5, vP.x) * (1.0 - step(5.0, v));
  float shop = shopZ * inside(abs(bx), -1.0, 0.5 * bw - 0.3, au) * inside(v, 0.2, 3.45, av);
  float lamp = 0.0;
  vec3 rm = room(bx + 0.5 * bw, v - 0.2, 3.6, 7.0, R, T, rN, bi + vP.y * 7.0, lamp);
  vec3 sg = mix(rm * 0.65, skyRefl(R, n0, 0.0) * 0.7, fres);
  sg = mix(sg, vec3(0.06), max(thin(abs(bx), 0.04, au), thin(abs(v - 2.7), 0.04, av)));
  pat = mix(pat, sg, shop);
  pat = mix(pat, uBand, inside(v, 4.55, 5.0, av));
  float fine = smoothstep(1.6, 4.5, min(bw / au, 3.6 / av));
  float share = up * 0.25 + shopZ * 0.6;
  vec3 far = mix(mix(vColor, uBand, 0.12 * up), vec3(0.08) + skyRefl(R, n0, 0.0) * fres * 0.6, share);
  albedo = mix(far, pat, fine);
  albedo = mix(albedo, uBand * 0.95, inside(v, ${g(L_TOP - 0.25)}, 30.0, av));   // cornice
  albedo = mix(albedo, albedo * 0.55, inside(v, ${g(L_TOP - 0.4)}, ${g(L_TOP - 0.25)}, av));
  albedo = mix(albedo, uStone * 0.62, 1.0 - step(0.3, v));
  float lit = step(hash2b(vec2(floor(bi * 0.5) + floor(vP.y * 53.0), fl + 5.0)), 0.4);
  glow = mix(share * 0.3, win * (1.0 - mul) * lit * (0.5 + 0.4 * h) + shop * (0.2 + 0.8 * lamp * lamp), fine);
} else if (kind == 5) {
  // ---- white steel and stone; vP.x: a lattice of slats on the underside, the sky between them where it is 1 (the
  // parasols' open louvres), the shaded roof where it is 0.5 (walkway)
  albedo = vColor * (0.95 + 0.07 * vnoise(vWorld.xz * 0.4 + vWorld.y * 0.3));
  if (vP.x > 0.25) {
    vec2 p = vWorld.xz;
    float ax = max(fwidth(p.x), 1e-4), az = max(fwidth(p.y), 1e-4);
    float s = max(thin(abs(fract(p.x / 0.9 + 0.5) - 0.5) * 0.9, 0.1, ax), thin(abs(fract(p.y / 0.9 + 0.5) - 0.5) * 0.9, 0.1, az));
    vec3 gap = vP.x > 0.75 ? mix(uHorizon, uSkyMid, 0.55) * 1.3 : uSoffit * 0.42;
    albedo = mix(mix(gap, albedo, 0.42), mix(gap, albedo, s), smoothstep(1.5, 4.0, 0.9 / max(ax, az)));
    shadeK *= 1.0 + 0.12 * max(-n0.y, 0.0);
  }
} else if (kind == 6) {
  // ---- roofs: membrane
  albedo = vColor * (0.84 + 0.24 * fbm3(vWorld.xz * 0.13 + vP.y * 40.0));
} else if (kind == 8) {
  // ---- plaza pavers (u, v = world x, z before the camera lean): buff 0.6 x 0.3 m running bond; the axis from 5th St
  // to the tower door in red pavers, with buff edge strips and buff bands across it every 7 m.
  float d = abs(u - (721.2 + (v + 252.5) * 0.05339));
  float axis = 1.0 - smoothstep(4.75 - au, 4.75 + au, d);
  float edge = inside(d, 4.15, 4.75, au);
  float crossB = inside(mod(v + 300.0, 7.0), 0.0, 1.1, av);
  float red = axis * (1.0 - edge) * (1.0 - crossB);
  float row = floor(v / 0.3);
  float bu = u + 0.3 * mod(row, 2.0);
  float hb = hash2(vec2(floor(bu / 0.6), row) + 3.0);
  float jb = max(thin(abs(fract(v / 0.3 + 0.5) - 0.5) * 0.3, 0.006, av), thin(abs(fract(bu / 0.6 + 0.5) - 0.5) * 0.6, 0.006, au));
  vec3 buff = vColor * (0.88 + 0.22 * hb) * (1.0 - 0.3 * jb);
  float rr = floor(u / 0.1);
  float rv = v + 0.1 * mod(rr, 2.0);
  float hr = hash2(vec2(rr, floor(rv / 0.2)) + 7.0);
  float jr = max(thin(abs(fract(u / 0.1 + 0.5) - 0.5) * 0.1, 0.004, au), thin(abs(fract(rv / 0.2 + 0.5) - 0.5) * 0.2, 0.004, av));
  vec3 redc = uPaveR * (0.82 + 0.3 * hr) * (1.0 - 0.3 * jr);
  buff = mix(vColor * 0.98, buff, smoothstep(1.2, 3.0, 0.3 / max(au, av)));
  redc = mix(uPaveR * 0.97, redc, smoothstep(1.2, 3.0, 0.1 / max(au, av)));
  albedo = mix(buff, redc, red) * (0.9 + 0.18 * fbm3(vec2(u, v) * 0.21));
  wallAO = false;
} else if (kind == 9) {
  // ---- tree crowns: leaf dabs in world space, darker underneath
  albedo = vColor * (0.72 + 0.4 * vnoise(vWorld.xz * 1.3 + vWorld.y * 0.9)) * (0.82 + 0.22 * n0.y);
  shadeK *= 0.82 + 0.18 * clamp(n0.y + 0.5, 0.0, 1.0);
  wallAO = false;
} else if (kind == 10) {
  // ---- shop glass: mullions every 1.5 m and a transom over a lit room
  float nb = max(1.0, floor(L / 1.5 + 0.5)), pw = L / nb;
  float ci = floor(u / pw), fu = u - ci * pw;
  float mul = max(thin(min(fu, pw - fu), 0.05, au), thin(abs(v - 3.1), 0.05, av));
  float lamp = 0.0;
  vec3 rm = room(u, max(v, 0.05), 4.6, 8.0, R, T, rN, floor(vP.y * 9.0), lamp);
  vec3 c = mix(rm * vec3(0.85, 0.95, 0.9), skyRefl(R, n0, 0.0) * 0.75, fres * 0.6);
  c = mix(c, uAlu * 0.45, mul);
  albedo = mix(vec3(0.12, 0.13, 0.125), c, smoothstep(1.6, 4.5, pw / au));
  n = vec3(0.0, -1.0, 0.0);
  glow = (1.0 - mul) * step(0.0, v) * (0.15 + 0.85 * lamp * lamp);
} else if (kind == 11) {
  // ---- TSRB grey panel top floor: ribbon windows (none where vP.x is set), then the panel screen; coping at vP.z
  float nb = max(1.0, floor(L / 1.72 + 0.5)), pw = L / nb;
  float mi = floor(u / pw), fu = u - mi * pw;
  float fy = v - 17.9;
  float win = inside(fy, 0.75, 3.15, av) * (1.0 - step(0.5, vP.x));
  float mul = thin(min(fu, pw - fu), 0.05, au);
  float jt = max(thin(min(fu, pw - fu), 0.015, au), thin(abs(fract(fy / 1.05 + 0.5) - 0.5) * 1.05, 0.012, av));
  vec3 pan = vColor * (0.92 + 0.12 * hash2(vec2(mi, floor(fy / 1.05)) + vP.y * 9.0)) * (1.0 - 0.25 * jt);
  float h = hash2(vec2(mi + floor(vP.y * 53.0), 7.0));
  vec3 gl = mix(winGlass(vec3(0.06, 0.075, 0.08), R, n0, h, fres), uAlu * 0.55, mul);
  float fine = smoothstep(1.6, 4.5, pw / au);
  albedo = mix(mix(vColor * 0.95, vec3(0.1) + skyRefl(R, n0, 0.0) * fres * 0.5, win * 0.9), mix(pan, gl, win), fine);
  albedo = mix(albedo, uStone, inside(v, vP.z * 32.0 - 0.25, 99.0, av));
  float lit = step(hash2b(vec2(floor(mi / 3.0) + floor(vP.y * 41.0), 2.0)), 0.45);
  glow = mix(win * 0.2, win * (1.0 - mul) * lit * (0.5 + 0.4 * h), fine);
} else {
  // ---- plain paint, metal and bark; vP.x lights it (lamp globes, warm like the campus lamps)
  albedo = vColor * (0.95 + 0.08 * vnoise(vWorld.xz * 0.5 + vWorld.y * 0.3));
  if (vP.x > 0.01) { albedo *= 1.0 - 0.5 * uNight; emissive += vec3(1.0, 0.74, 0.42) * 2.4 * vP.x * uNight; }
}
if (wallAO && abs(n0.y) < 0.5) shadeK *= mix(0.74, 1.0, smoothstep(-0.6, 2.4, v));
emissive += wc * glow * uNight;
`,
  });
}
