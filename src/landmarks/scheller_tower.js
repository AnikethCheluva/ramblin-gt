// George Tower | Scheller Tower (Tech Square Phase III, 2026). Research: research/coda_phase3.md; contracts: AGENTS.md.
// Massing from photos p01-p05, e01-e04, a01-a05 (OSM maps only the site rectangle):
// - an L-shaped 3-storey podium with white fins, a charcoal brick plinth on the north and east, recessed storefronts,
//   and the pinched (inverted-V) canopy over the glazed Commons corner at 5th & Spring, LED line on its edge;
// - Scheller Tower (14 floors, south, shifted east): a white finned stack of three offset bands (3 + 3 + 4 floors)
//   cantilevered over a dark recessed L4, chamfered warm-grey metal soffit, "SCHELLER" letters and LED strip;
// - George Tower (18 floors, north-west): a crisp reflective glass prism on a 1.5 m grid, "GEORGE" on its
//   soffit band, a dark slot on the east face; the GT logos are replaced by plain white panels with a Tech Gold edge;
// - the green-glass lobby box of the shared core between the towers (with a wing facing Spring St), the dark core
//   above it, and the SE courtyard with gravel and a small bosque.
// One merged mesh with one facade material (fins are parallax-painted: fin sides, fin shadows and the glass behind
// are found per pixel, so the stack reads deep without thousands of triangles), plus one small sign mesh.

export const meta = {
  key: 'scheller_tower',
  name: 'George Tower | Scheller Tower',
  osmIds: ['w1355836113'],
  anchor: [857.7, -285.2],
  facts: [
    'Tech Square Phase III, opened 2026',
    'George Tower: 18 floors, home of ISyE',
    'Scheller Tower: 14 floors, Scheller College of Business',
    'Two towers on one shared core, LEED Platinum',
  ],
};

const SITE = 'w1355836113';
// Kinds of surface (painted by the facade shader).
const GEO = 0, FINS = 1, DARK = 2, STORE = 3, SOFF = 4, ROOF = 5, CORE = 6, PLAIN = 7, GROUND = 9, LEAF = 10, PANEL = 11;
// Heights above the pad (m). Podium L1-L3, recessed L4, tower floors 4.2 m from L5.
const SF = 5.8, CAN = 11.5, POD = 17.7, PAR = 18.8, SOF = 21.6, FAS = 23.0;
const SCH_ROOF = 64.3, GEO_ROOF = 81.1, CORE_TOP = 47.35;
// Plan (local metres, +x east, +z south). Podium outline (positive ring order: outward normals) and courtyard corner.
const PU = [801.6, -317.2, 913.6, -317.2, 913.6, -286.0, 876.0, -286.0, 876.0, -250.8, 801.6, -250.8];
const PB = [801.6, -317.2, 913.6, -317.2, 913.6, -287.2, 874.8, -287.2, 874.8, -252.0, 837.6, -252.0, 837.6, -254.3, 806.6, -255.8, 805.1, -286.8, 801.6, -286.8];
const rect = (x0, x1, z0, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];   // z0 north of z1
const SCH = [rect(818.5, 876.5, -270.0, -249.3), rect(817.9, 876.5, -270.0, -248.8), rect(818.8, 877.1, -270.0, -249.5)];
const SCH_Y = [[FAS, 34.75], [35.05, 47.35], [47.65, 65.6]];
const GEO_R = rect(801.6, 858.0, -297.5, -276.5);
// Green-glass lobby box: between the towers, with a wing west of Scheller facing Spring St.
const CORE_L = [811.0, -276.5, 854.0, -276.5, 854.0, -270.0, 817.6, -270.0, 817.6, -263.0, 811.0, -263.0];

export async function build(ctx) {
  const { THREE, look } = ctx;
  const site = ctx.world.buildings.find((b) => b.id === SITE);
  const ring = site ? site.ring : new Float32Array([801.4, -320.6, 914.4, -320, 914, -249.9, 801, -250.5]);
  const st = ctx.terrain.ringStats(ring);
  const pad = st.median, yb = st.min - 1.5;
  const Y = (h) => pad + h;

  // ------------------------------------------------------------------ vertex writer (one merged mesh)
  const B = { p: [], n: [], c: [], a: [], q: [], i: [], nv: 0 };
  let col = [255, 255, 255], kind = PLAIN, prm = [0, 0, 0, 0];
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
  // Planar quad, corners in order, normal (Newell) oriented along `hint`. uv: optional [u, v] per corner.
  function quad(pts, hint, uv, L = 0) {
    let nx = 0, ny = 0, nz = 0;
    for (let k = 0; k < 4; k++) {
      const p = pts[k], q = pts[(k + 1) % 4];
      nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const v = pts.map((p, k) => vx(p[0], p[1], p[2], nx, ny, nz, uv ? uv[k][0] : p[0], uv ? uv[k][1] : p[1] - pad, L));
    tri(v[0], v[1], v[2], nx, ny, nz); tri(v[0], v[2], v[3], nx, ny, nz);
  }
  // Vertical wall a -> b (ring order: outward normal (dz, -dx)); bottoms ya0 / yb0, tops ya1 / yb1 (world y).
  // u runs along the wall from u0, v is height above the pad, L the length the pattern is fitted to.
  function wall(ax, az, bx, bz, ya0, yb0, ya1, yb1, u0 = 0, Lt = 0) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 0.01) return;
    const nx = dz / len, nz = -dx / len, L = Lt || len;
    const a = vx(ax, ya0, az, nx, 0, nz, u0, ya0 - pad, L), b = vx(bx, yb0, bz, nx, 0, nz, u0 + len, yb0 - pad, L);
    const c = vx(bx, yb1, bz, nx, 0, nz, u0 + len, yb1 - pad, L), d = vx(ax, ya1, az, nx, 0, nz, u0, ya1 - pad, L);
    tri(a, b, c, nx, 0, nz); tri(a, c, d, nx, 0, nz);
  }
  const wallY = (ax, az, bx, bz, y0, y1, u0, Lt) => wall(ax, az, bx, bz, y0, y0, y1, y1, u0, Lt);
  // Walls round a ring; `q(i)` may restyle each edge; inward = parapet insides.
  function ringWalls(r, y0, y1, inward = false, q = null) {
    const n = r.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (q) q(i);
      if (inward) wallY(r[j * 2], r[j * 2 + 1], r[i * 2], r[i * 2 + 1], y0, y1);
      else wallY(r[i * 2], r[i * 2 + 1], r[j * 2], r[j * 2 + 1], y0, y1);
    }
  }
  function hpoly(r, y, up = true) {
    const pts = [];
    for (let i = 0; i < r.length; i += 2) pts.push(new THREE.Vector2(r[i], r[i + 1]));
    const ny = up ? 1 : -1, base = B.nv;
    for (const p of pts) vx(p.x, y, p.y, 0, ny, 0, p.x, y - pad, 0);
    for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) tri(base + t[0], base + t[1], base + t[2], 0, ny, 0);
  }
  // Horizontal band between two rings with the same vertex count (copings, ledges, overhang undersides).
  function capRing(o, i, y, up) {
    const n = o.length / 2;
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n;
      quad([[o[k * 2], y, o[k * 2 + 1]], [o[m * 2], y, o[m * 2 + 1]], [i[m * 2], y, i[m * 2 + 1]], [i[k * 2], y, i[k * 2 + 1]]], [0, up ? 1 : -1, 0]);
    }
  }
  // Sloped band from ring o at yo to ring i at yi (chamfered soffit edge), facing out and down.
  function chamfer(o, i, yo, yi) {
    const n = o.length / 2;
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n, dx = o[m * 2] - o[k * 2], dz = o[m * 2 + 1] - o[k * 2 + 1], l = Math.hypot(dx, dz) || 1;
      quad([[o[k * 2], yo, o[k * 2 + 1]], [o[m * 2], yo, o[m * 2 + 1]], [i[m * 2], yi, i[m * 2 + 1]], [i[k * 2], yi, i[k * 2 + 1]]], [dz / l, -1, -dx / l]);
    }
  }
  function box(r, y0, y1, top = true) { ringWalls(r, y0, y1); if (top) hpoly(r, y1, true); }
  const inset = (r, d) => rect(r[0] + d, r[2] - d, r[1] + d, r[5] - d);

  // ------------------------------------------------------------------ podium (L1-L3)
  // Upper walls: white fins over glass from the soffit line to the parapet; flush walls carry the charcoal brick plinth.
  const pod = (seed, baseH) => style(FINS, '#E2E6EA', [0.12, seed, 1, baseH / 20]);
  pod(0.11, SF); wallY(801.6, -317.2, 913.6, -317.2, yb, Y(PAR));                      // north, Biltmore Pl
  pod(0.23, SF); wallY(913.6, -317.2, 913.6, -286.0, yb, Y(PAR));                      // east, W Peachtree
  pod(0.37, 0); wallY(913.6, -286.0, 876.0, -286.0, Y(SF), Y(PAR));                    // courtyard, facing south
  pod(0.41, 0); wallY(876.0, -286.0, 876.0, -250.8, Y(SF), Y(PAR));                    // courtyard, facing east
  pod(0.53, 0); wallY(876.0, -250.8, 837.6, -250.8, Y(SF), Y(PAR), 0, 74.4);            // 5th St (The Porch)
  wall(837.6, -250.8, 801.6, -250.8, Y(SF), Y(CAN), Y(PAR), Y(PAR), 38.4, 74.4);         // canopy leg, 5th St
  pod(0.67, SF); wall(801.6, -250.8, 801.6, -286.8, Y(CAN), Y(SF), Y(PAR), Y(PAR), 0, 66.4); // canopy leg, Spring St
  wallY(801.6, -286.8, 801.6, -317.2, yb, Y(PAR), 36, 66.4);                            // Spring St, flush
  // L1 glass behind the recess: storefronts, and the tall Commons glass under the canopy.
  style(STORE, '#2E3B45', [0, 0.2, 0, 0]);
  wallY(913.6, -287.2, 874.8, -287.2, yb, Y(SF));
  wallY(874.8, -287.2, 874.8, -252.0, yb, Y(SF));
  wallY(874.8, -252.0, 837.6, -252.0, yb, Y(SF));
  style(STORE, '#2E3B45', [0, 0.7, 0, 1]);
  wall(837.6, -254.3, 806.6, -255.8, yb, yb, Y(SF), Y(CAN));
  wall(806.6, -255.8, 805.1, -286.8, yb, yb, Y(CAN), Y(SF));
  style(PLAIN, '#3E434D'); wallY(805.1, -286.8, 801.6, -286.8, yb, Y(SF)); wallY(837.6, -252.0, 837.6, -254.3, yb, Y(SF));   // end piers
  // Undersides: flat storefront soffits, and the two sloped legs of the pinched canopy (grey metal panels).
  style(SOFF, '#7E807C', [0.6, 0, 0, 0]);
  hpoly(rect(874.8, 913.6, -287.2, -286.0), Y(SF), false);
  hpoly(rect(874.8, 876.0, -286.0, -250.8), Y(SF), false);
  hpoly(rect(837.6, 874.8, -252.0, -250.8), Y(SF), false);
  quad([[801.6, Y(CAN), -250.8], [837.6, Y(SF), -250.8], [837.6, Y(SF), -254.3], [806.6, Y(CAN), -255.8]], [0, -1, 0]);
  quad([[801.6, Y(CAN), -250.8], [801.6, Y(SF), -286.8], [805.1, Y(SF), -286.8], [806.6, Y(CAN), -255.8]], [0, -1, 0]);
  // Canopy fascia with its LED line (cool white at night).
  style(PLAIN, '#BFC4C8');
  wall(837.6, -250.75, 801.55, -250.75, Y(SF), Y(CAN), Y(SF + 0.9), Y(CAN + 0.9));
  wall(801.55, -250.75, 801.55, -286.8, Y(CAN), Y(SF), Y(CAN + 0.9), Y(SF + 0.9));
  style(PLAIN, '#D8E4F2', [0.5, 0, 0, 0]);
  wall(837.6, -250.7, 801.5, -250.7, Y(SF), Y(CAN), Y(SF + 0.13), Y(CAN + 0.13));
  wall(801.5, -250.7, 801.5, -286.8, Y(CAN), Y(SF), Y(CAN + 0.13), Y(SF + 0.13));
  // Roof terrace (pavers and sedum beds), parapet insides, coping.
  const PUi = [801.9, -316.9, 913.3, -316.9, 913.3, -286.3, 875.7, -286.3, 875.7, -251.1, 801.9, -251.1];
  style(ROOF, '#B9B6AE', [0, 0.3, 1, 0]); hpoly(PUi, Y(POD));
  style(PLAIN, '#D3D6D8'); ringWalls(PUi, Y(POD), Y(PAR), true);
  style(PLAIN, '#E4E6E8'); capRing(PU, PUi, Y(PAR), true);
  style(PLAIN, '#AEB1B3'); box(rect(884, 896, -310, -300), Y(POD), Y(POD + 2.6)); box(rect(900, 908, -298, -291.5), Y(POD), Y(POD + 2.0));

  // ------------------------------------------------------------------ Scheller Tower
  style(DARK, '#26303E', [0, 0.5, 0, 0]); ringWalls(rect(821.5, 873.5, -270.0, -252.6), Y(POD), Y(SOF));   // recessed L4
  const schSeeds = [0.13, 0.29, 0.47, 0.61, 0.79, 0.83, 0.97, 0.07, 0.19, 0.31, 0.43, 0.59];
  SCH.forEach((r, b) => ringWalls(r, Y(SCH_Y[b][0]), Y(SCH_Y[b][1]), false, (i) => style(FINS, '#E2E6EA', [0.2, schSeeds[b * 4 + i], 0, 0])));
  style(SOFF, '#938A80', [0.22, 0, 0, 0]);
  const schSoff = inset(SCH[0], 0.9);
  chamfer(SCH[0], schSoff, Y(FAS), Y(SOF)); hpoly(schSoff, Y(SOF), false);
  // Reveals between the bands (dark recessed lines), with the ledges and undersides that close them.
  const rv = [inset(rect(818.8, 876.5, -270.0, -249.3), 0.35), inset(rect(818.8, 876.5, -270.0, -249.5), 0.35)];
  for (let k = 0; k < 2; k++) {
    style(PLAIN, '#3A4048'); ringWalls(rv[k], Y(SCH_Y[k][1]), Y(SCH_Y[k + 1][0]));
    style(PLAIN, '#C9CDD1'); capRing(SCH[k], rv[k], Y(SCH_Y[k][1]), true);
    style(SOFF, '#A9A49C'); capRing(SCH[k + 1], rv[k], Y(SCH_Y[k + 1][0]), false);
  }
  const schIn = inset(SCH[2], 0.35);
  style(ROOF, '#9A9A96', [0, 0.6, 0, 0]); hpoly(schIn, Y(SCH_ROOF));
  style(PLAIN, '#C9CDD1'); ringWalls(schIn, Y(SCH_ROOF), Y(65.6), true);
  style(PLAIN, '#DADDDF'); capRing(SCH[2], schIn, Y(65.6), true);
  style(PLAIN, '#D6D8D9');
  box(rect(823, 832, -268, -262), Y(SCH_ROOF), Y(SCH_ROOF + 2.5)); box(rect(834, 845, -267.5, -259.5), Y(SCH_ROOF), Y(SCH_ROOF + 2.9));
  box(rect(848, 856, -266.5, -259), Y(SCH_ROOF), Y(SCH_ROOF + 2.2)); box(rect(861, 869, -262, -255), Y(SCH_ROOF), Y(SCH_ROOF + 1.9));
  // LED strip on the soffit above the SCHELLER letters.
  style(PLAIN, '#E9EEF4', [0.45, 0, 0, 0]); box(rect(858.6, 872.0, -250.62, -250.32), Y(21.45), Y(SOF - 0.01), false);

  // ------------------------------------------------------------------ George Tower
  const geoL4 = rect(804.0, 855.5, -295.5, -278.5), geoF = rect(801.25, 858.35, -297.85, -276.15);
  style(DARK, '#26303E', [0, 0.8, 0, 0]); ringWalls(geoL4, Y(POD), Y(SOF));
  style(PLAIN, '#B3ACA0'); ringWalls(geoF, Y(SOF), Y(FAS)); capRing(geoF, GEO_R, Y(FAS), true);
  style(SOFF, '#938A80'); capRing(geoF, geoL4, Y(SOF), false);
  const geoSeeds = [0.21, 0.44, 0.66, 0.88];
  ringWalls(GEO_R, Y(FAS), Y(83.2), false, (i) => style(GEO, '#5A7389', [0, geoSeeds[i], i === 1 ? 0.46 : 0, 0.77]));
  const geoIn = inset(GEO_R, 0.3);
  style(ROOF, '#8F8E88', [0, 0.9, 0, 0]); hpoly(geoIn, Y(GEO_ROOF));
  style(DARK, '#1E2630'); ringWalls(geoIn, Y(GEO_ROOF), Y(83.2), true);
  style(PLAIN, '#9AA3AA'); capRing(GEO_R, geoIn, Y(83.2), true);
  style(PLAIN, '#8D9196'); box(rect(812, 846, -292, -282), Y(GEO_ROOF), Y(83.0));
  // Plain white panels with a thin Tech Gold edge where the real towers carry the GT logo (south face at the SW
  // corner, north face at the NW corner). No logo is drawn.
  for (const [zf, zb, s] of [[-276.25, -276.5, 1], [-297.75, -297.5, -1]]) {
    const x0 = 803.2, x1 = 808.7, y0 = Y(72.6), y1 = Y(79.6), H = y1 - y0;
    style(PANEL, '#F1F1EE', [0, 0, 0, H / 20]);
    const pts = s > 0 ? [[x1, y0, zf], [x0, y0, zf], [x0, y1, zf], [x1, y1, zf]] : [[x0, y0, zf], [x1, y0, zf], [x1, y1, zf], [x0, y1, zf]];
    quad(pts, [0, 0, s], [[0, 0], [5.5, 0], [5.5, H], [0, H]], 5.5);
    style(PLAIN, '#B3A369');
    for (const x of [x0, x1]) quad([[x, y0, zf], [x, y0, zb], [x, y1, zb], [x, y1, zf]], [x === x0 ? -1 : 1, 0, 0]);
    quad([[x0, y1, zf], [x1, y1, zf], [x1, y1, zb], [x0, y1, zb]], [0, 1, 0]);
    quad([[x0, y0, zf], [x1, y0, zf], [x1, y0, zb], [x0, y0, zb]], [0, -1, 0]);
  }

  // ------------------------------------------------------------------ shared core
  // Green-glass box between the towers (L4 to L10, lobby and stacked terraces), the core rising above it.
  style(CORE, '#4F5E58', [0, 0.35, 0, 0]);
  ringWalls(CORE_L, Y(POD), Y(CORE_TOP));
  style(ROOF, '#B9B4A8', [0, 0.45, 1, 0]); hpoly(CORE_L, Y(CORE_TOP));
  style(DARK, '#2A3440', [0, 0.15, 0, 0]); box(rect(821.0, 854.0, -276.5, -270.0), Y(CORE_TOP), Y(66.0), false);
  style(ROOF, '#8F8E88', [0, 0.75, 0, 0]); hpoly(rect(821.0, 854.0, -276.5, -270.0), Y(66.0));

  // ------------------------------------------------------------------ courtyard: gravel on the terrain, bosque
  const H = ctx.heightAt;
  style(GROUND, '#C8B89A', [0, 0.5, 0, 0]);
  const gx = [876.3], gz = [-285.8];
  for (let x = 880; x < 914; x += 5) gx.push(x);
  gx.push(914.2);
  for (let z = -285; z < -250.5; z += 5) gz.push(z);
  gz.push(-250.2);
  const gbase = B.nv;
  for (const z of gz) for (const x of gx) vx(x, H(x, z) + 0.06, z, 0, 1, 0, x, 0, 0);
  for (let j = 0; j < gz.length - 1; j++) for (let i = 0; i < gx.length - 1; i++) {
    const a = gbase + j * gx.length + i, b = a + 1, c = a + gx.length, d = c + 1;
    tri(a, c, b, 0, 1, 0); tri(b, c, d, 0, 1, 0);   // same diagonal as the terrain grid
  }
  // young, slender trees loosely spaced over the bistro seating (p02); crowns stay 2.5 m inside the courtyard
  const trees = [[884.5, -258.0], [893.0, -262.5], [902.5, -257.0], [887.0, -270.5], [897.5, -273.0], [906.0, -266.0], [890.5, -280.0]];
  const ico = new THREE.IcosahedronGeometry(1, 1);   // non-indexed, 80 faces
  const ip = ico.attributes.position.array;
  const jit = (a, b, c) => { const h = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return h - Math.floor(h); };
  trees.forEach(([x, z], t) => {
    const g = H(x, z);
    style(PLAIN, '#5A4B40');
    for (let k = 0; k < 6; k++) {
      const a0 = (k / 6) * Math.PI * 2, a1 = ((k + 1) / 6) * Math.PI * 2;
      quad([[x + Math.cos(a0) * 0.13, g - 0.3, z + Math.sin(a0) * 0.13], [x + Math.cos(a1) * 0.13, g - 0.3, z + Math.sin(a1) * 0.13],
        [x + Math.cos(a1) * 0.08, g + 4.4, z + Math.sin(a1) * 0.08], [x + Math.cos(a0) * 0.08, g + 4.4, z + Math.sin(a0) * 0.08]], [Math.cos(a0 + 0.52), 0, Math.sin(a0 + 0.52)]);
    }
    style(LEAF, ['#4F7A33', '#5E8236', '#4C6A35'][t % 3], [0, (t * 0.137) % 1, 0, 0]);
    // four lumpy blobs (radius jittered per vertex, the same for shared corners) make an irregular crown
    const blobs = [[0, 6.0, 0, 1.6], [0.9, 5.3, 0.4, 1.2], [-0.8, 5.5, -0.6, 1.25], [0.1, 4.9, 0.9, 1.05]];
    for (const [ox, oy, oz, sz] of blobs) {
      const P = (k) => { const r = sz * (0.82 + 0.36 * jit(ip[k] + t, ip[k + 1] + ox, ip[k + 2] + oz)); return [x + ox + ip[k] * r, g + oy + ip[k + 1] * r * 0.85, z + oz + ip[k + 2] * r]; };
      for (let k = 0; k < ip.length; k += 9) {
        const v = [P(k), P(k + 3), P(k + 6)];
        const e1 = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]], e2 = [v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]];
        let fx = e1[1] * e2[2] - e1[2] * e2[1], fy = e1[2] * e2[0] - e1[0] * e2[2], fz = e1[0] * e2[1] - e1[1] * e2[0];
        const cx = (ip[k] + ip[k + 3] + ip[k + 6]) / 3, cy = (ip[k + 1] + ip[k + 4] + ip[k + 7]) / 3, cz = (ip[k + 2] + ip[k + 5] + ip[k + 8]) / 3;
        if (fx * cx + fy * cy + fz * cz < 0) { fx = -fx; fy = -fy; fz = -fz; }
        const fl = Math.hypot(fx, fy, fz) || 1, cl = Math.hypot(cx, cy, cz) || 1;
        let nx = fx / fl + cx / cl, ny = fy / fl + cy / cl + 0.25, nz = fz / fl + cz / cl;
        const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
        const ids = v.map((p) => vx(p[0], p[1], p[2], nx, ny, nz, 0, 0, 0));
        tri(ids[0], ids[1], ids[2], cx, cy, cz);
      }
    }
  });
  ico.dispose();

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
  mesh.name = 'scheller_tower:body';

  const signs = signMesh(THREE, look, pad);
  const group = new THREE.Group();
  group.name = 'landmark:scheller_tower';
  group.add(mesh, signs);
  ctx.castShadow(mesh);

  // ------------------------------------------------------------------ collision (ids prefixed with the key)
  const C = ctx.collide, F = (a) => new Float32Array(a), id = (s) => `scheller_tower:${s}`;
  C.addPolygon(F(PB), { top: Y(POD), bottom: yb - 2, id: id('podium-base') });
  C.addPolygon(F(PU), { top: Y(POD), bottom: Y(SF - 0.2), id: id('podium') });
  C.addPolygon(F(rect(821.5, 873.5, -270.0, -252.6)), { top: Y(SOF), bottom: Y(POD - 0.2), id: id('scheller-l4'), walkable: false });
  C.addPolygon(F(rect(817.9, 877.1, -270.0, -248.8)), { top: Y(SCH_ROOF), bottom: Y(SOF - 0.1), id: id('scheller') });
  C.addPolygon(F(geoL4), { top: Y(SOF), bottom: Y(POD - 0.2), id: id('george-l4'), walkable: false });
  C.addPolygon(F(geoF), { top: Y(GEO_ROOF), bottom: Y(SOF - 0.1), id: id('george') });
  C.addPolygon(F(CORE_L), { top: Y(CORE_TOP), bottom: Y(POD - 0.2), id: id('core') });
  C.addPolygon(F(rect(821.0, 854.0, -276.5, -270.0)), { top: Y(66.0), bottom: Y(CORE_TOP - 0.2), id: id('core-up') });
  for (const [k, r, h] of [[0, rect(823, 832, -268, -262), 2.5], [1, rect(834, 845, -267.5, -259.5), 2.9], [2, rect(848, 856, -266.5, -259), 2.2], [3, rect(861, 869, -262, -255), 1.9]]) {
    C.addPolygon(F(r), { top: Y(SCH_ROOF + h), bottom: Y(SCH_ROOF - 0.5), id: id(`roofbox${k}`) });
  }
  C.addPolygon(F(rect(812, 846, -292, -282)), { top: Y(83.0), bottom: Y(GEO_ROOF - 0.5), id: id('penthouse') });
  // Roof parapets (rings with the roof cut out: they block at their inner face) and the podium-roof plant boxes.
  C.addPolygon(F(PU), { holes: [F(PUi)], top: Y(PAR), bottom: Y(POD - 0.2), id: id('podium-parapet'), walkable: false });
  C.addPolygon(F(SCH[2]), { holes: [F(schIn)], top: Y(65.6), bottom: Y(SCH_ROOF - 0.2), id: id('scheller-parapet'), walkable: false });
  C.addPolygon(F(GEO_R), { holes: [F(geoIn)], top: Y(83.2), bottom: Y(GEO_ROOF - 0.2), id: id('george-parapet'), walkable: false });
  C.addPolygon(F(rect(884, 896, -310, -300)), { top: Y(POD + 2.6), bottom: Y(POD - 0.5), id: id('podbox0') });
  C.addPolygon(F(rect(900, 908, -298, -291.5)), { top: Y(POD + 2.0), bottom: Y(POD - 0.5), id: id('podbox1') });
  trees.forEach(([x, z], t) => C.addCircle(x, z, 0.25, { top: H(x, z) + 4.2, bottom: H(x, z) - 1, id: id(`tree${t}`), walkable: false }, 8));
  // The Scheller cantilever reaches past the OSM site line over the 5th St sidewalk.
  ctx.treeless.push(F(rect(817.5, 877.5, -250.6, -248.5)));
  return group;
}

// ---------------------------------------------------------------------- the facade material
function facadeMaterial(look) {
  const u = (hex) => ({ value: look.linV(hex) });
  return look.litMaterial({
    vertexColors: true,
    uniforms: {
      uFinW: u('#E6E9EC'), uSchG: u('#34495A'), uPodG: u('#304352'), uGeoG: u('#526C68'), uGeoS: u('#0C1B24'),
      uDarkG: u('#26303E'), uBrick: u('#3E434D'), uMull: u('#C3C9CE'), uGold: u('#B3A369'),
    },
    vertexPars: /* glsl */ `
attribute vec4 aW; attribute vec4 aP;
varying vec4 vW; varying vec4 vP;`,
    vertexMain: /* glsl */ `
vColor = pow(vColor, vec3(2.2));
vW = aW; vP = aP;`,
    fragmentPars: /* glsl */ `
varying vec4 vW; varying vec4 vP;
uniform vec3 uFinW, uSchG, uPodG, uGeoG, uGeoS, uDarkG, uBrick, uMull, uGold;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
// What glass mirrors: the street and the buildings across it when the reflected ray points down or level, the sky
// (muted, never full sky-blue) when it points up. tilt: per-panel wobble.
vec3 skyRefl(vec3 R, vec3 nn, float tilt) {
  vec3 rf = reflect(R, nn);
  float y = rf.y + tilt;
  vec3 s = mix(uHorizon, uSkyMid, clamp(y * 1.6 + 0.15, 0.0, 1.0));
  s = mix(vec3(0.09, 0.095, 0.1) + uHorizon * 0.18, s, smoothstep(-0.02, 0.22, y));
  return mix(s, vec3(luma(s)), 0.35);
}
// What is seen through shop glass: a room of height hs and depth dd behind the pane (interior mapping).
// Returns albedo; lamp gets how much lit ceiling is seen.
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
  w = mix(w, vec3(0.1, 0.09, 0.08), step(y, 1.9) * step(0.55, k));   // furniture and people
  lamp = 0.25;
  return w;
}`,
    fragmentMain: /* glsl */ `
int kind = int(vW.w + 0.5);
float u = vW.x, v = vW.y, L = max(vW.z, 0.05);
float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4);
vec3 n0 = n;
vec3 R = normalize(vWorld - uCamPos);
vec3 T = vec3(-n0.z, 0.0, n0.x);                 // along the wall, the way u grows
float rN = max(-dot(R, n0), 0.04);
float rT = dot(R, T);
float fres = 0.2 + 0.55 * pow(1.0 - rN, 3.0);
vec3 wc = vec3(1.0, 0.7, 0.42);                  // warm interior light
float glow = 0.0;

if (kind == 1) {
  // ---- white fins / panels over glass. The wall is the fins' front plane; the glass sits d behind it. Per pixel:
  // fin front, the side of a fin, or the glass between, with the fins' own sun shadows. Far away: the average.
  float pod = vP.z;
  float baseH = vP.w * 20.0;
  if (pod > 0.5 && v < baseH) {
    // charcoal brick plinth with big shop windows
    vec3 b = uBrick * (0.86 + 0.22 * vnoise(vec2(u * 1.7, v * 4.3))) * (0.92 + 0.16 * hash2(floor(vec2(u / 0.6, v / 0.2))));
    b *= 1.0 - 0.14 * thin(abs(fract(v / 0.2) - 0.5) * 0.2, 0.012, av);
    float nb = max(1.0, floor(L / 9.0 + 0.5)), bw = L / nb;
    float bi = floor(u / bw), bx = u - bi * bw - 0.5 * bw;
    float win = inside(abs(bx), -1.0, bw * 0.34, au) * inside(v, 0.6, baseH - 0.9, av) * step(0.3, hash2(vec2(bi + 7.0, floor(vP.y * 97.0))));
    float lamp;
    vec3 rm = room(bx, v - 0.6, baseH - 1.5, 7.0, R, T, rN, bi, lamp);
    vec3 wg = mix(rm * 0.4, skyRefl(R, n0, 0.0) * 0.55, fres);
    albedo = mix(b, wg, win);
    albedo = mix(albedo, uMull * 0.62, inside(v, baseH - 0.4, baseH + 0.2, av));
    glow = win * (0.35 + 0.6 * lamp);
  } else {
    float d = vP.x;
    float P0 = pod > 0.5 ? 2.2 : 1.5;
    float nb = max(1.0, floor(L / P0 + 0.5)), P = L / nb;
    float mi = floor(u / P), fu = u - mi * P;
    float h = hash2(vec2(mi + floor(vP.y * 173.0), 19.0));
    float gsh = pod > 0.5 ? 0.2 + 0.32 * floor(h * 2.999) / 2.0 : 0.3 + 0.26 * floor(h * 2.999) / 2.0;
    float g0 = P * (1.0 - gsh), g1 = P;
    float gap = inside(fu, g0, g1, au);
    float ug = fu + d * rT / rN;
    float vg = v + d * R.y / rN;
    float hitG = inside(ug, g0, g1, au);
    float glassM = gap * hitG, sideM = gap * (1.0 - hitG);
    float sideS = ug < 0.5 * (g0 + g1) ? 1.0 : -1.0;   // +1: the side of the fin on the left, facing +T
    vec3 S = uSunDir;
    float sN = dot(S, n0), sT = dot(S, T);
    float shG = 0.0, sideLit = 0.0;
    if (sN > 0.02) {
      shG = 1.0 - inside(ug + d * sT / sN, g0, g1, au * 2.0);
      float zh = sideS > 0.0 ? (fu - g0) * rN / max(-rT, 1e-3) : (g1 - fu) * rN / max(rT, 1e-3);
      sideLit = step(0.0, sideS * sT) * step(zh * abs(sT), (g1 - g0) * sN);
    }
    // glass: floor spandrels and a transom; the view ray's drop gives them parallax
    float F0 = pod > 0.5 ? 5.8 : 22.3, FH = pod > 0.5 ? 5.95 : 4.2;
    float fl = floor((vg - F0) / FH), fy = (vg - F0) - fl * FH;
    float sp = inside(fy, -0.1, pod > 0.5 ? 0.9 : 0.55, av);
    float tr = thin(abs(fy - FH * 0.74), 0.03, av);
    vec3 gb = pod > 0.5 ? uPodG : uSchG;
    float hv = hash2(vec2(mi, fl) + 3.0);
    vec3 gl = gb * (0.75 + 0.35 * clamp(fy / FH, 0.0, 1.0)) * (0.88 + 0.24 * hv);
    gl = mix(gl, skyRefl(R, n0, (hv - 0.5) * 0.3) * 0.75, fres);
    gl = mix(gl, uFinW * 0.7, max(sp, tr * 0.5));
    vec3 finC = uFinW * (0.95 + 0.06 * hash2(vec2(mi, 5.0 + floor(vP.y * 31.0))));
    if (pod > 0.5) finC *= 1.0 - 0.1 * thin(abs(fract((v - 5.8) / 2.975) - 0.5) * 2.975, 0.012, av);   // panel joints
    albedo = mix(finC, gl, glassM);
    if (sideM > 0.5) n = (sideLit > 0.5 || sideS * sT <= 0.0) ? sideS * T : -sideS * T;
    else if (glassM > 0.5 && shG > 0.5) n = -n0;
    float litC = step(hash2b(vec2(floor(mi * 0.5) + floor(vP.y * 89.0), fl + 7.0)), pod > 0.5 ? 0.7 : 0.45);
    glow = glassM * (1.0 - sp) * litC * (0.45 + 0.4 * hv);
    // far away: glass, fin fronts and fin sides by the share each covers; sides turned from the sun read darker
    float fine = smoothstep(1.2, 3.2, P / au);
    float sideV = min(d * abs(rT) / rN / P, gsh), glassV = gsh - sideV;
    float sideK = mix(0.62, 1.0, step(0.0, -rT * sT) * step(0.02, sN));
    vec3 glAvg = mix(gb * 0.95, skyRefl(R, n0, 0.0) * 0.75, fres) * 0.85 + uFinW * 0.1;
    vec3 far = glAvg * glassV + uFinW * (0.97 * (1.0 - gsh) + 0.97 * sideK * sideV);
    albedo = mix(far, albedo, fine);
    glow = mix(glassV * (pod > 0.5 ? 0.7 : 0.45) * 0.55, glow, fine);
    if (fine < 0.5) n = n0;
  }
} else if (kind == 0) {
  // ---- George: reflective glass on a 1.5 m x half-floor grid; each pane catches the sky a little differently.
  // Teal-grey spandrels and near-black vision panes in a staggered checkerboard (the "pixel" pattern). A dark slot.
  float nb = max(1.0, floor(L / 1.5 + 0.5)), pw = L / nb;
  float ci = floor(u / pw), fu = u - ci * pw;
  float vv = max(v - 23.0, 0.0);
  float ri = floor(vv / 2.1), fv = vv - ri * 2.1, fl = floor(vv / 4.2);
  float h1 = hash2(vec2(ci + floor(vP.y * 211.0), ri + 41.0)), h2 = hash2(vec2(ci, ri) + 9.0);
  float spd = step(0.5, fract((ci + ri) * 0.5));                       // 1 = vision pane
  float k = 0.9 + 0.2 * clamp(v / 85.0, 0.0, 1.0);
  float sunB = 0.6 + 0.7 * max(dot(n0, uSunDir), 0.0);                // spandrel backing in sun reads lighter
  vec3 base = mix(uGeoG * sunB, uGeoS, spd) * k * (0.9 + 0.2 * h2);
  float cloud = 0.72 + 0.56 * fbm3(vec2(u, v) * 0.045 + vP.y * 30.0);   // clouds in the glass
  float g0 = 0.2 + 0.55 * pow(1.0 - rN, 2.0);                          // reflective glass
  const float VR = 0.5;                                                // vision panes reflect less
  const vec3 GT = vec3(0.68, 0.86, 0.78);                               // teal cast of the coating
  float gr = g0 * mix(1.0, VR, spd);
  vec3 sr = skyRefl(R, n0, (h1 - 0.5) * 0.35);
  sr = mix(sr, vec3(luma(sr)), 0.4) * GT;
  vec3 c = mix(base, sr * cloud, gr);
  float mul = max(thin(min(fu, pw - fu), 0.03, au), thin(min(fv, 2.1 - fv), 0.025, av) * 0.8);
  c = mix(c, uMull * 0.62, mul);
  float slot = vP.z > 0.01 ? inside(u, vP.z * L - 0.45, vP.z * L + 0.45, au) * inside(v, 23.0, vP.w * 100.0, av) : 0.0;
  c = mix(c, vec3(0.022, 0.028, 0.034), slot);
  float fine = smoothstep(1.6, 4.5, min(pw / au, 2.1 / av));
  // far away: the checkerboard's average (spandrel and vision halves, each with its own reflectance)
  vec3 sr0 = skyRefl(R, n0, 0.0);
  sr0 = mix(sr0, vec3(luma(sr0)), 0.4) * GT;
  vec3 avg = (0.5 * (1.0 - g0) * uGeoG * sunB + 0.5 * (1.0 - VR * g0) * uGeoS) * k + 0.5 * (1.0 + VR) * g0 * sr0;
  avg = avg * 0.97 + uMull * 0.03;
  albedo = mix(avg, c, fine) * 1.05;
  n = vec3(0.0, -1.0, 0.0);   // mirror glass: lit by what it reflects, not by the sun (no orange cast at dusk)
  float lit = step(hash2b(vec2(ci + floor(vP.y * 61.0), fl * 3.0 + 1.0)), 0.36) * spd;
  float hw = hash2(vec2(ci, fl) + 13.0);
  wc = mix(vec3(1.0, 0.72, 0.44), vec3(0.72, 0.78, 0.88), step(0.72, hw));
  glow = mix(0.36 * 0.5 * 0.55, lit * (1.0 - mul) * (1.0 - slot) * (0.4 + 0.4 * hw), fine);
} else if (kind == 2 || kind == 6) {
  // ---- dark recessed glass (L4, the core above the lobby box) and the green shared-core glass with its interior
  bool green = kind == 6;
  float pwN = green ? 1.5 : 1.6;
  float nb = max(1.0, floor(L / pwN + 0.5)), pw = L / nb;
  float ci = floor(u / pw), fu = u - ci * pw;
  float FH = green ? 4.2 : 3.9;
  float fl = floor((v - 17.7) / FH), fy = (v - 17.7) - fl * FH;
  float hc = hash2(vec2(ci, 17.0 + floor(vP.y * 40.0)));
  float lamp;
  vec3 rm = room(fu + ci * pw, fy, FH, green ? 6.0 : 9.0, R, T, rN, ci, lamp);
  vec3 c = mix(vColor * (0.75 + 0.35 * hc), rm * vColor * 1.8, green ? 0.35 : 0.3);
  // green glass: the sky it mirrors comes back grey-green
  vec3 gT = green ? vec3(0.78, 0.86, 0.62) : vec3(0.7);
  float gD = green ? 0.6 : 0.0;
  vec3 sr = skyRefl(R, n0, (hc - 0.5) * 0.3);
  c = mix(c, mix(sr, vec3(luma(sr)), gD) * gT, fres * (green ? 0.85 : 0.6));
  float mul = max(thin(min(fu, pw - fu), green ? 0.1 : 0.04, au), thin(min(fy, FH - fy), 0.05, av));
  c = mix(c, green ? vec3(0.3, 0.34, 0.27) : uMull * 0.4, mul);
  float fine = smoothstep(1.6, 4.5, min(pw / au, FH / av));
  vec3 sr0 = skyRefl(R, n0, 0.0);
  albedo = mix(vColor * 0.9 + mix(sr0, vec3(luma(sr0)), gD) * (green ? gT : vec3(1.0)) * fres * 0.5, c, fine) * 1.4 * (1.0 + 0.25 * max(dot(n0, uSunDir), 0.0));
  n = vec3(0.0, -1.0, 0.0);
  float lit = step(hash2b(vec2(ci * 0.5 + floor(vP.y * 51.0), fl + 3.0)), green ? 0.55 : 0.4);
  glow = (1.0 - mul) * lit * (0.12 + 0.7 * lamp * lamp) * fine + (1.0 - fine) * (green ? 0.18 : 0.1);
} else if (kind == 3) {
  // ---- storefronts and the Commons: dark bronze mullions and transoms over a lit room behind the glass
  float nb = max(1.0, floor(L / 1.5 + 0.5)), pw = L / nb;
  float ci = floor(u / pw), fu = u - ci * pw;
  float tall = vP.w;
  float mul = max(thin(min(fu, pw - fu), 0.11, au), max(thin(abs(v - 3.0), 0.1, av), thin(abs(v - 7.2), 0.1, av) * tall));
  float lamp;
  vec3 rm = room(u, max(v, 0.05), tall > 0.5 ? 11.0 : 5.6, tall > 0.5 ? 12.0 : 8.0, R, T, rN, floor(vP.y * 9.0), lamp);
  // glass under a soffit: a dim room behind it and a weak reflection
  vec3 c = mix(rm * vec3(0.8, 0.95, 0.85) * (tall > 0.5 ? 0.32 : 0.22), skyRefl(R, n0, 0.0) * (tall > 0.5 ? 0.45 : 0.3), fres * 0.6);
  c = mix(c, vec3(0.03, 0.028, 0.026), mul);
  c = mix(c, uBrick * 0.8, 1.0 - step(-0.2, v));
  float fine = smoothstep(1.6, 4.5, pw / au);
  albedo = mix(vec3(0.05, 0.055, 0.052), c, fine);
  // ceiling fittings read as bright dots by day (faded out before they get sub-pixel)
  emissive += vec3(1.0, 0.93, 0.8) * smoothstep(0.85, 0.95, lamp) * 0.35 * smoothstep(8.0, 16.0, pw / au) * (1.0 - mul);
  n = vec3(0.0, -1.0, 0.0);   // clear glass: no sunlit diffuse face, no cast shadows drawn on it
  glow = (1.0 - mul) * step(-0.2, v) * (0.25 + 0.75 * lamp * lamp);
  if (tall > 0.5) wc = vec3(1.0, 0.86, 0.66);
} else if (kind == 4) {
  // ---- metal soffit panels (warm grey; tan in low sun)
  vec2 p = vWorld.xz + vWorld.y * 0.7;
  float ax = max(fwidth(p.x), 1e-4), az = max(fwidth(p.y), 1e-4);
  float j = max(thin(abs(fract(p.x / 1.2 + 0.5) - 0.5) * 1.2, 0.02, ax), thin(abs(fract(p.y / 2.4 + 0.5) - 0.5) * 2.4, 0.02, az));
  albedo = vColor * (0.93 + 0.12 * vnoise(p * 0.35)) * (1.0 - 0.25 * j);
  shadeK *= 1.0 + 0.1 * max(-n0.y, 0.0);        // light bounced up from the street
  emissive += vColor * vP.x * 0.5 * uNight;      // soffit uplights at night
} else if (kind == 5) {
  // ---- roofs: membrane; on terraces pavers with sedum beds
  vec2 p = vWorld.xz;
  albedo = vColor * (0.86 + 0.2 * fbm3(p * 0.11 + vP.y * 50.0));
  if (vP.z > 0.5) {
    float ax = max(fwidth(p.x), 1e-4), az = max(fwidth(p.y), 1e-4);
    albedo *= 1.0 - 0.14 * max(thin(abs(fract(p.x / 1.2 + 0.5) - 0.5) * 1.2, 0.015, ax), thin(abs(fract(p.y / 1.2 + 0.5) - 0.5) * 1.2, 0.015, az));
    float bed = smoothstep(0.5, 0.54, fbm3(p * 0.06 + 3.0));
    albedo = mix(albedo, vec3(0.13, 0.21, 0.06) * (0.75 + 0.5 * vnoise(p * 1.7)), bed);
  }
} else if (kind == 9) {
  // ---- courtyard gravel with a paver edging
  vec2 p = vWorld.xz;
  albedo = vColor * (0.84 + 0.22 * fbm3(p * 0.7)) * (0.92 + 0.16 * hash2(floor(p * 5.0)));
  float e = min(min(p.x - 876.3, 914.2 - p.x), min(p.y + 285.8, -250.2 - p.y));
  albedo = mix(albedo, vec3(0.42, 0.4, 0.37), 1.0 - step(1.2, e));
} else if (kind == 10) {
  // ---- courtyard tree crowns: leaf dabs in world space, darker underneath
  albedo = vColor * (0.72 + 0.4 * vnoise(vWorld.xz * 1.3 + vWorld.y * 0.9)) * (0.82 + 0.22 * n0.y);
  shadeK *= 0.82 + 0.18 * clamp(n0.y + 0.5, 0.0, 1.0);
} else if (kind == 11) {
  // ---- plain white panel with a thin Tech Gold edge (stands in for the logo; no logo is drawn)
  float e = min(min(u, L - u), min(v, vP.w * 20.0 - v));
  float gold = 1.0 - inside(e, 0.24, 1e6, max(au, av));
  albedo = mix(vColor, uGold, gold);
  emissive += mix(vec3(0.5, 0.5, 0.47), uGold * 1.4, gold) * 0.22 * uNight;
} else {
  // ---- plain painted metal and stone; vP.x makes it a light (LED lines, sign strips)
  albedo = vColor * (0.95 + 0.08 * vnoise(vWorld.xz * 0.5 + vWorld.y * 0.3));
  emissive += vColor * vP.x * 1.4 * uNight;
}
emissive += wc * glow * uNight;
`,
  });
}

// ---------------------------------------------------------------------- the GEORGE and SCHELLER letters
// White letters from a canvas texture (generic sans, no brand typeface), cut out with an alpha test, lit at night.
function signMesh(THREE, look, pad) {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '700 118px "Helvetica Neue", Helvetica, Arial, sans-serif';
  if ('letterSpacing' in g) g.letterSpacing = '10px';
  const words = [['SCHELLER', 64], ['GEORGE', 192]];
  const span = words.map(([w, y]) => { g.fillText(w, 512, y); return Math.min(1000, g.measureText(w).width + 12) / 1024; });
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  const P = [], N = [], UV = [], I = [];
  // [word, x0, x1, z, y0, y1 (above the pad)]: SCHELLER hangs under the Scheller soffit near its east end, facing
  // 5th St; GEORGE sits on George's soffit band at the west end of its south face.
  [[0, 859.7, 870.9, -250.45, 19.75, 21.45], [1, 803.9, 809.5, -276.1, 21.75, 22.85]].forEach(([w, x0, x1, z, y0, y1]) => {
    const b = P.length / 3, s = span[w] / 2, v0 = 1 - (w * 128 + 128) / 256, v1 = 1 - (w * 128) / 256;
    P.push(x0, pad + y0, z, x1, pad + y0, z, x1, pad + y1, z, x0, pad + y1, z);
    N.push(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1);
    UV.push(0.5 - s, v0 + 0.06, 0.5 + s, v0 + 0.06, 0.5 + s, v1 - 0.06, 0.5 - s, v1 - 0.06);
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('aUv', new THREE.Float32BufferAttribute(UV, 2));
  geo.setIndex(I);
  geo.computeBoundingSphere();
  const mat = look.litMaterial({
    uniforms: { uSign: { value: tex } },
    vertexPars: 'attribute vec2 aUv; varying vec2 vSignUv;',
    vertexMain: 'vSignUv = aUv;',
    fragmentPars: 'uniform sampler2D uSign; varying vec2 vSignUv;',
    fragmentMain: /* glsl */ `
if (texture(uSign, vSignUv).a < 0.5) discard;
albedo = vec3(0.86, 0.86, 0.84);
emissive += vec3(0.95, 0.92, 0.85) * 0.6 * uNight;`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.matrixAutoUpdate = false;
  m.name = 'scheller_tower:signs';
  return m;
}
