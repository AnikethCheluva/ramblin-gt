// New skyline towers finished since the map data was drawn. Research: research/new_towers.md; contracts: AGENTS.md.
// - Stella at Star Metals (2025, West Midtown): copper grid slab on 11th St, rounded terraced SW wing, dark louvred
//   parking base, pool deck, dark bronze crown with a glazed sky-lounge notch.
// - The Juniper / The Reserve at Juniper (2024, Midtown): two brown-and-teal towers with notched corners and tan
//   penthouses on the procedural 8-level podium w1300600863 (kept).
// - Signia by Hilton (2024, GWCC): 88 x 22 m blue mirror slab, silver pinstripes, inset panel, glass crown with the
//   script sign on the south face, glass podium and pool deck with a white canopy.
// - Cosm (2026, Centennial Yards): dark ribbed two-tier box, rounded wood-soffit canopy with red LED lines, red sign.
// - Ascent Peachtree (2022, Downtown): a light grey slab with a charcoal bay on the parking deck w270470181 (36 m, FIX).
// - The Legacy at Centennial (2025, Downtown): white grid with brown bays over a brown brick base.
// One merged mesh with one facade material (window grids painted in the shader) + one cut-out sign mesh.
// None of the OSM ways of these buildings is in world.json (osmIds: the Juniper's, should a bake add them), so nothing
// is suppressed; footprints come from the research bboxes (OSM ids listed there) and the aerials.

const D = Math.PI / 180;
// Juniper podium axis: 4.3 deg east of north (from the w1300600863 ring).
const JH = 4.3 * D;
// Cosm: rotated box on the Centennial Yards deck.
const CH = 30 * D, CX = 84, CZ = 2070;

const rect = (x0, x1, z0, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];
// Rounded rectangle (ring order NE, SE, SW, NW corners), radii per corner, seg segments per arc.
function rrect(x0, x1, z0, z1, r, seg = 4) {
  const C = [[x1, z0], [x1, z1], [x0, z1], [x0, z0]], sx = [-1, -1, 1, 1], sz = [1, -1, -1, 1], out = [];
  for (let k = 0; k < 4; k++) {
    const rk = Array.isArray(r) ? r[k] : r, cx = C[k][0] + sx[k] * rk, cz = C[k][1] + sz[k] * rk;
    const n = rk > 0 ? seg : 0;
    for (let i = 0; i <= n; i++) {
      const t = (k + i / Math.max(n, 1)) * Math.PI / 2;
      out.push(cx + rk * Math.sin(t), cz - rk * Math.cos(t));
      if (!n) break;
    }
  }
  return out;
}
// Local ring (x east, z south about 0) turned to compass heading h and moved to (cx, cz).
const place = (r, cx, cz, h) => {
  const c = Math.cos(h), s = Math.sin(h), o = [];
  for (let i = 0; i < r.length; i += 2) o.push(cx + r[i] * c - r[i + 1] * s, cz + r[i] * s + r[i + 1] * c);
  return o;
};
// Square with notched corners (balcony recesses), local.
function notched(w, d, n) {
  const a = w / 2, b = d / 2;
  return [-a + n, -b, a - n, -b, a - n, -b + n, a, -b + n, a, b - n, a - n, b - n, a - n, b, -a + n, b, -a + n, b - n, -a, b - n, -a, -b + n, -a + n, -b + n];
}

// Footprints (local metres).
const ST_SLAB = rrect(-1124, -1040, -917, -897, [7, 3, 0, 3]);
const ST_SITE = [-1125, -918, -1038, -918, -1038, -862, -1125, -862];
const JN_N = place(notched(31, 36.6, 2.6), 1420, -1036.5, JH);
const JN_S = place(notched(37.3, 37.3, 2.8), 1417, -955, JH);
const SG_T = rect(-367, -279, 1774, 1796);
const CO_LOW = place(rect(-25, 25, -24, 24), CX, CZ, CH);
// slabs with their long faces split at the bays (local x): walls 1.. of the first long face, then the far end, then back
const bays = (xs, hd) => [...xs.flatMap((x) => [x, -hd]), ...[...xs].reverse().flatMap((x) => [x, hd])];
const AS_T = place(bays([-47, -10, -4, 47], 10), 1127.5, 1695, 0.96 * D);
const LG_T = place(bays([-21, -13, -5, 5, 13, 21], 14.5), 620.4, 1843.2, 50 * D);   // its long side 3.5 m behind the kerb of Luckie Street

export const meta = {
  key: 'new_towers',
  name: 'New Midtown towers',
  osmIds: ['w1436985550', 'w1436985551'],
  anchor: [1419, -996],
  keepNames: true,
  facts: [
    'Skyline built 2024-2026',
    'The Juniper 122 m and The Reserve 116 m (2024)',
    'Signia by Hilton, 131 m, 976 rooms (2024)',
    'Stella at Star Metals (2025), Cosm dome (2026)',
  ],
  names: [
    { name: 'Stella at Star Metals', sub: '22-storey apartments, 2025', ring: ST_SITE },
    { name: 'The Juniper', sub: '36 floors, 122 m, 2024', ring: JN_N },
    { name: 'The Reserve at Juniper', sub: '33 floors, 116 m, 2024', ring: JN_S },
    { name: 'Signia by Hilton Atlanta', sub: 'GWCC hotel, 131 m, 2024', ring: SG_T },
    { name: 'Cosm Atlanta', sub: 'Shared Reality dome, 2026', ring: rect(4, 52, 2073, 2135) },
    { name: 'The Legacy at Centennial', sub: 'Apartments, 109 m, 2025', ring: LG_T },
  ],
};

// Surface kinds (painted by the shader).
const PLAIN = 0, STELLA = 1, JUN = 2, SIG = 3, LOUV = 4, STORE = 5, RIB = 6, ROOF = 7, GREEN = 8, LED = 9, CROWN = 10;

export async function build(ctx) {
  const { THREE, look } = ctx;
  const P = [], N = [], C = [], A = [], I = [];
  let nv = 0, col = [1, 1, 1], kind = PLAIN, seed = 0, pad = 0;
  const style = (k, hex, s = seed) => { kind = k; seed = s; col = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16) / 255); };
  const vx = (x, y, z, nx, ny, nz, u, v) => { P.push(x, y, z); N.push(nx, ny, nz); C.push(...col); A.push(u, v, kind, seed); return nv++; };
  // vertical wall a -> b, outward normal (dz, -dx)
  function wall(ax, az, bx, bz, y0, y1, u0 = 0) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 0.01) return u0;
    const nx = dz / len, nz = -dx / len;
    const a = vx(ax, y0, az, nx, 0, nz, u0, y0 - pad), b = vx(bx, y0, bz, nx, 0, nz, u0 + len, y0 - pad);
    const c = vx(bx, y1, bz, nx, 0, nz, u0 + len, y1 - pad), d = vx(ax, y1, az, nx, 0, nz, u0, y1 - pad);
    I.push(a, c, b, a, d, c);   // (c - a) x (b - a) points out
    return u0 + len;
  }
  function walls(r, y0, y1, inward = false, each = null) {
    const n = r.length / 2;
    let u = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      if (each) each(i, r);
      u = inward ? wall(r[j * 2], r[j * 2 + 1], r[i * 2], r[i * 2 + 1], y0, y1, u) : wall(r[i * 2], r[i * 2 + 1], r[j * 2], r[j * 2 + 1], y0, y1, u);
    }
  }
  function cap(r, y, up = true) {
    const pts = [];
    for (let i = 0; i < r.length; i += 2) pts.push(new THREE.Vector2(r[i], r[i + 1]));
    const base = nv, ny = up ? 1 : -1;
    for (const p of pts) vx(p.x, y, p.y, 0, ny, 0, p.x, p.y);
    for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) htri(base + t[0], base + t[1], base + t[2], up);
  }
  // horizontal triangle wound to face up or down
  function htri(a, b, c, up) {
    const ux = P[b * 3] - P[a * 3], uz = P[b * 3 + 2] - P[a * 3 + 2], wx = P[c * 3] - P[a * 3], wz = P[c * 3 + 2] - P[a * 3 + 2];
    if ((uz * wx - ux * wz > 0) === up) I.push(a, b, c); else I.push(a, c, b);
  }
  // horizontal band between two rings with the same vertex count
  function band(o, i, y, up) {
    const n = o.length / 2;
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n, b = nv;
      for (const [r, q] of [[o, k], [o, m], [i, m], [i, k]]) vx(r[q * 2], y, r[q * 2 + 1], 0, up ? 1 : -1, 0, r[q * 2], r[q * 2 + 1]);
      htri(b, b + 1, b + 2, up); htri(b, b + 2, b + 3, up);
    }
  }
  const box = (r, y0, y1, top = true) => { walls(r, y0, y1); if (top) cap(r, y1); };
  // Outward / inward offset of a convex-ish ring by d (miter).
  function offset(r, d) {
    const n = r.length / 2, o = [];
    for (let i = 0; i < n; i++) {
      const p = (i + n - 1) % n, q = (i + 1) % n;
      let ax = r[i * 2] - r[p * 2], az = r[i * 2 + 1] - r[p * 2 + 1], bx = r[q * 2] - r[i * 2], bz = r[q * 2 + 1] - r[i * 2 + 1];
      const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1;
      ax /= la; az /= la; bx /= lb; bz /= lb;
      let nx = az + bz, nz = -ax - bx;
      const l = Math.hypot(nx, nz) || 1, cosh = (nx / l) * az + (nz / l) * -ax;
      nx /= l; nz /= l;
      const k = d / Math.max(0.35, cosh);
      o.push(r[i * 2] + nx * k, r[i * 2 + 1] + nz * k);
    }
    return o;
  }
  const seat = (r) => { const s = ctx.terrain.ringStats(new Float32Array(r)); pad = s.median; return s.min - 2.5; };
  const Y = (h) => pad + h;
  const C2 = ctx.collide, poly = (r, top, bottom, id) => C2.addPolygon(new Float32Array(r), { top, bottom, id: `new_towers:${id}` });
  const treeless = (r) => ctx.treeless && ctx.treeless.push(new Float32Array(r));

  // ================================================================ Stella at Star Metals
  {
    const yb = seat(ST_SITE);
    const ROOFH = 70, CROWNH = 71.6, BASEH = 16.2;
    // slab: dark louvred parking base on the street faces, copper grid above, storefront corner on the west
    walls(ST_SLAB, yb, Y(BASEH), false, (i) => style(LOUV, '#4E4038', 0.11 + i * 0.07));
    walls(ST_SLAB, Y(BASEH), Y(ROOFH - 6.4), false, () => style(STELLA, '#C9783F', 0.31));
    // top: the glazed double-height sky-lounge notch at the west end, the rest continues the grid
    const slabTop = rrect(-1110, -1040, -917, -897, [7, 3, 0, 0]);
    walls(slabTop, Y(ROOFH - 6.4), Y(ROOFH), false, () => style(STELLA, '#C9783F', 0.31));
    const notch = rect(-1124, -1110, -916, -898);
    style(STORE, '#2E4650', 0.53); walls(notch, Y(ROOFH - 6.4), Y(ROOFH - 0.5));
    style(PLAIN, '#5A4535'); box(rect(-1124.3, -1109.9, -917.2, -896.8), Y(ROOFH - 0.5), Y(CROWNH));
    cap(rect(-1124, -1110, -917, -897), Y(ROOFH - 6.4), false);
    // crown band and roof
    style(PLAIN, '#5A4535'); walls(offset(slabTop, 0.12), Y(ROOFH - 1.0), Y(CROWNH));
    style(ROOF, '#8E8A82'); cap(slabTop, Y(CROWNH - 0.9));
    style(PLAIN, '#5A4535'); box(rect(-1092, -1066, -912, -902), Y(CROWNH - 0.9), Y(74));   // rooftop lounge / plant
    style(PLAIN, '#4A3B30'); box(rect(-1060, -1050, -911, -903), Y(CROWNH - 0.9), Y(73.2));
    // south-west wing: rounded tiers stepping back to the south, planted terraces
    const tiers = [[-865, 22.6], [-870, 35.4], [-876, 48.2], [-884, 60.8]];
    let y0 = yb;
    tiers.forEach(([z1, h], k) => {
      const r = rrect(-1125, -1099, -897.2, z1, [0, 7, 7, 0]);
      style(k === 0 ? LOUV : STELLA, k === 0 ? '#4E4038' : '#C9783F', 0.6 + k * 0.07);
      walls(r, y0, Y(h));
      style(GREEN, '#6F8F3E', k * 0.13); cap(r, Y(h));
      y0 = Y(h);
    });
    // podium with the pool deck (east of the wing, south of the slab)
    const pod = rect(-1099, -1042, -897.2, -872);
    walls(pod, yb, Y(BASEH - 0.8), false, () => style(LOUV, '#4E4038', 0.83));
    style(ROOF, '#C9C1B2', 0.2); cap(pod, Y(BASEH - 0.8));
    style(LED, '#3F8FA0', 0.5); box(rect(-1080, -1060, -890, -880), Y(BASEH - 0.8), Y(BASEH - 0.7));   // pool
    style(GREEN, '#5E7F3A', 0.7); box(rect(-1097, -1084, -893, -874), Y(BASEH - 0.8), Y(BASEH + 0.4));
    style(PLAIN, '#9A5434'); walls(pod, Y(BASEH - 0.8), Y(BASEH + 0.3));
    poly(ST_SLAB, Y(CROWNH), yb, 'stella-slab');
    poly(rect(-1125, -1099, -897.2, -865), Y(22.6), yb, 'stella-wing');
    poly(pod, Y(BASEH - 0.8), yb, 'stella-podium');
    treeless(ST_SITE);
  }

  // ================================================================ The Juniper and The Reserve at Juniper
  {
    const podium = ctx.world.buildings.find((b) => b.id === 'w1300600863');
    const base = podium ? podium.top : 36.2;
    // podium faces under each tower where the brown frame runs to grade with louvred garage floors:
    // [ax, az, bx, bz] edges of w1300600863 (ring order, outward normal), clipped to x >= xmin (west strip stays cream)
    const PE = [
      [[1406.1, -1056.5, 1437.3, -1054.2, 1408], [1437.3, -1054.2, 1431.2, -972.9, 0, -1018]],
      [[1434.2, -934.7, 1397.1, -937.5, 1404], [1437.0, -972.4, 1434.2, -934.7, 0]],
    ];
    const T = [[JN_N, 121.9, 0.17, 'juniper-n', [[0, -2, 15, 10, 5.2], [-4, 6, 9, 7, 2.8]]], [JN_S, 115.8, 0.59, 'juniper-s', [[2, 1, 16, 12, 5.0]]]];
    for (const [ti, [ring, h, s, id, pens]] of T.entries()) {
      seat(ring);
      if (!podium) pad = 4.68;
      for (const [ax0, az0, bx0, bz0, xmin, zmax] of PE[ti]) {
        let ax = ax0, az = az0, bx = bx0, bz = bz0;
        const at = (t) => [ax0 + (bx0 - ax0) * t, az0 + (bz0 - az0) * t];
        if (xmin) { const t = (xmin - ax0) / (bx0 - ax0); if (ax0 < bx0) [ax, az] = at(t); else [bx, bz] = at(t); }
        if (zmax) [bx, bz] = at((zmax - az0) / (bz0 - az0));
        const l = Math.hypot(bx - ax, bz - az), ox = (bz - az) / l * 0.15, oz = -(bx - ax) / l * 0.15;
        style(LOUV, '#5E4636', s); wall(ax + ox, az + oz, bx + ox, bz + oz, pad - 1, base - 0.4);
        style(PLAIN, '#6E4532'); wall(ax + ox * 1.6, az + oz * 1.6, bx + ox * 1.6, bz + oz * 1.6, base - 1.0, base + 0.3);
      }
      const r = offset(ring, 0.12);
      style(JUN, '#74483A', s); walls(r, base - 0.4, Y(h));
      style(PLAIN, '#6E4532'); walls(offset(r, 0.15), Y(h - 1.3), Y(h + 1.1));
      style(PLAIN, '#5E3A2B'); walls(r, Y(h - 0.1), Y(h + 1.1), true);
      style(ROOF, '#8F8E88', s); cap(r, Y(h - 0.1));
      // tan mechanical penthouses (local offsets in the tower frame)
      let cx = 0, cz = 0;
      for (let i = 0; i < ring.length; i += 2) { cx += ring[i]; cz += ring[i + 1]; }
      cx /= ring.length / 2; cz /= ring.length / 2;
      style(PLAIN, '#8C7058');
      for (const [ox, oz, w, d, ph] of pens) box(place(rect(ox - w / 2, ox + w / 2, oz - d / 2, oz + d / 2), cx, cz, JH), Y(h - 0.1), Y(h + ph));
      poly(r, Y(h), base, id);
    }
  }

  const far0 = [I.length];   // Signia and Cosm as seen from the campus: src/downtown/ has its own for near by
  // ================================================================ Signia by Hilton
  {
    const yb = seat([-367, 1697, -248, 1697, -248, 1822, -367, 1822]);
    const ROOFH = 131, TOP = 138, PODH = 20.5;
    // tower: long faces split round a 0.5 m inset panel (x -350..-300) between the podium and the crown
    const x0 = -367, x1 = -279, z0 = 1774, z1 = 1796, p0 = -350, p1 = -300, ins = 0.5, c0 = ROOFH - 8.5;
    style(SIG, '#2F4C6C', 0.21);
    let u = wall(x0, z0, p0, z0, yb, Y(TOP));
    wall(p0, z0, p1, z0, Y(c0), Y(TOP), u); wall(p0, z0, p1, z0, yb, Y(PODH), u);
    wall(p1, z0, x1, z0, yb, Y(TOP), u + (p1 - p0));
    wall(x1, z0, x1, z1, yb, Y(TOP), 0);
    u = wall(x1, z1, p1, z1, yb, Y(TOP));
    wall(p1, z1, p0, z1, Y(c0), Y(TOP), u); wall(p1, z1, p0, z1, yb, Y(PODH), u);
    wall(p0, z1, x0, z1, yb, Y(TOP), u + (p1 - p0));
    wall(x0, z1, x0, z0, yb, Y(TOP), 0);
    style(SIG, '#2A4565', 0.47);
    wall(p0, z0 + ins, p1, z0 + ins, Y(PODH), Y(c0), 0); wall(p1, z1 - ins, p0, z1 - ins, Y(PODH), Y(c0), 0);
    style(PLAIN, '#9FB4C6');
    for (const [a, b] of [[p0, z0], [p1, z1]]) {   // returns of the inset
      const s = a === p0 ? 1 : -1;
      wall(a, b + s * ins, a, b, Y(PODH), Y(c0)); wall(a === p0 ? p1 : p0, b, a === p0 ? p1 : p0, b + s * ins, Y(PODH), Y(c0));
    }
    cap([p0, z0, p1, z0, p1, z0 + ins, p0, z0 + ins], Y(c0), false);
    cap([p0, z1 - ins, p1, z1 - ins, p1, z1, p0, z1], Y(c0), false);
    // roof behind the glass crown screen
    const inr = rect(x0 + 0.4, x1 - 0.4, z0 + 0.4, z1 - 0.4);
    style(CROWN, '#5F7F9C', 0.3); walls(inr, Y(ROOFH), Y(TOP), true);
    style(PLAIN, '#C9D2D8'); cap([x0, z0, x1, z0, x1, z0 + 0.4, x0, z0 + 0.4], Y(TOP)); cap([x0, z1 - 0.4, x1, z1 - 0.4, x1, z1, x0, z1], Y(TOP));
    cap([x0, z0 + 0.4, x0 + 0.4, z0 + 0.4, x0 + 0.4, z1 - 0.4, x0, z1 - 0.4], Y(TOP)); cap([x1 - 0.4, z0 + 0.4, x1, z0 + 0.4, x1, z1 - 0.4, x1 - 0.4, z1 - 0.4], Y(TOP));
    style(ROOF, '#8F8E88'); cap(inr, Y(ROOFH));
    style(PLAIN, '#B8BEC2'); box(rect(-350, -300, 1779, 1791), Y(ROOFH), Y(ROOFH + 4.5));
    // podium: glass boxes north (main + spa wing), connector, south pool wing with a white canopy
    const podN = rect(-341, -248, 1697, 1774), spa = rect(-367, -341, 1697, 1774), con = rect(-248, -204, 1743, 1771), podS = rect(-334, -269, 1796, 1822);
    style(STORE, '#7F9DB0', 0.13); walls(podN, yb, Y(PODH)); walls(spa, yb, Y(PODH - 4));
    style(STORE, '#7F9DB0', 0.71); walls(con, yb, Y(12)); walls(podS, yb, Y(PODH - 4));
    style(PLAIN, '#E1E4E5');
    walls(offset(podN, 0.15), Y(PODH - 0.9), Y(PODH + 0.6)); walls(offset(spa, 0.15), Y(PODH - 4.9), Y(PODH - 3.4));
    walls(offset(podS, 0.15), Y(PODH - 4.9), Y(PODH - 3.4)); walls(offset(con, 0.15), Y(11.1), Y(12.4));
    style(ROOF, '#C8CBCC', 0.4); cap(podN, Y(PODH + 0.3)); cap(spa, Y(PODH - 3.6)); cap(con, Y(12.1));
    style(ROOF, '#D5D7D6', 0.8); cap(podS, Y(PODH - 3.6));
    style(LED, '#4C9FC0', 0.5); box(rect(-326, -306, 1803, 1812), Y(PODH - 3.6), Y(PODH - 3.5));
    style(PLAIN, '#E1E4E5');
    const cn = rect(-334, -282, 1797, 1806);
    box(cn, Y(PODH + 2.6), Y(PODH + 3.2), false); cap(cn, Y(PODH + 3.2)); cap(cn, Y(PODH + 2.6), false);
    for (const x of [-332, -308, -284]) box(rect(x - 0.3, x + 0.3, 1805.2, 1805.8), Y(PODH - 3.6), Y(PODH + 2.6), false);
    style(GREEN, '#5E7F3A', 0.3); wall(-367.2, 1697, -367.2, 1774 - 50, yb, Y(9));   // green wall at the west entry
    poly(SG_T, Y(TOP), yb, 'signia-tower');
    poly(podN, Y(PODH + 0.3), yb, 'signia-podium'); poly(spa, Y(PODH - 3.6), yb, 'signia-spa');
    poly(podS, Y(PODH - 3.6), yb, 'signia-pool'); poly(con, Y(12.1), yb, 'signia-link');
    for (const r of [SG_T, podN, spa, podS, con]) treeless(offset(r, 3));
    treeless(rect(-400, -190, 1680, 1840));   // hotel plaza and forecourt (GWCC paving, not woods)
  }

  // ================================================================ Cosm
  let cosmSign = null;
  {
    const yb = seat(CO_LOW);
    const LOW = 14, TOP = 25;
    const upper = place(rect(-16, 16, -12, 19), CX, CZ, CH);
    const canopy = place(rrect(-30, 30, -29, 27, [10, 6, 6, 10], 5), CX, CZ, CH);
    // the Centennial Yards deck: a brick plaza round the building, its concrete edge going below grade
    const deck = offset(CO_LOW, 14);
    // level 0.12 m over the highest ground under it: at pad + 0.12 the ground rose through it in patches
    const DK = Math.max(0.12, ctx.terrain.ringStats(new Float32Array(deck)).max - pad + 0.12);
    style(PLAIN, '#9A968C'); walls(deck, yb, Y(DK));
    style(ROOF, '#9C5B45', 0.15); cap(deck, Y(DK));
    style(STORE, '#2A3640', 0.37); walls(CO_LOW, yb, Y(5.2));
    style(RIB, '#3A3E43', 0.2); walls(CO_LOW, Y(5.2), Y(LOW));
    style(ROOF, '#B9B5AC', 0.6); cap(CO_LOW, Y(LOW));
    // canopy: wood soffit below, dark top, fascia with a red LED line
    const cIn = canopy;
    style(PLAIN, '#B98556'); cap(cIn, Y(LOW + 0.2), false);
    style(PLAIN, '#3A3F45'); walls(cIn, Y(LOW + 0.2), Y(LOW + 1.0));
    style(LED, '#C2342C', 0.9); walls(offset(cIn, 0.06), Y(LOW + 0.3), Y(LOW + 0.5));
    for (const d of [1.6, 3.4]) band(offset(cIn, -d), offset(cIn, -d - 0.22), Y(LOW + 0.17), false);   // soffit LED lines
    style(ROOF, '#4E5965', 0.9);
    // canopy ring top (between the canopy edge and the upper box): fan it as a cap with the upper box as a hole
    {
      const pts = [], hole = [];
      for (let i = 0; i < cIn.length; i += 2) pts.push(new THREE.Vector2(cIn[i], cIn[i + 1]));
      for (let i = 0; i < upper.length; i += 2) hole.push(new THREE.Vector2(upper[i], upper[i + 1]));
      hole.reverse();
      const b0 = nv, y = Y(LOW + 1.0);
      for (const p of [...pts, ...hole]) vx(p.x, y, p.y, 0, 1, 0, p.x, p.y);
      for (const t of THREE.ShapeUtils.triangulateShape(pts, [hole])) htri(b0 + t[0], b0 + t[1], b0 + t[2], true);
    }
    style(RIB, '#4E5965', 0.55); walls(upper, Y(LOW + 1.0), Y(TOP));
    style(PLAIN, '#3A3F45'); walls(offset(upper, 0.12), Y(TOP - 0.8), Y(TOP + 0.4));
    style(ROOF, '#DCDCD6', 0.95); cap(upper, Y(TOP + 0.2));
    // the sign goes on the lower wall facing most nearly north (toward State Farm Arena)
    let best = 0, bn = 1;
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, dx = CO_LOW[j * 2] - CO_LOW[i * 2], dz = CO_LOW[j * 2 + 1] - CO_LOW[i * 2 + 1];
      const nz = -dx / Math.hypot(dx, dz);
      if (nz < bn) { bn = nz; best = i; }
    }
    const j = (best + 1) % 4;
    cosmSign = { ax: CO_LOW[best * 2], az: CO_LOW[best * 2 + 1], bx: CO_LOW[j * 2], bz: CO_LOW[j * 2 + 1], y: Y(9.6) };
    poly(CO_LOW, Y(LOW), yb, 'cosm-low');
    poly(deck, Y(DK), yb - 1, 'cosm-deck');
    poly(upper, Y(TOP + 0.2), Y(LOW), 'cosm-dome');
    treeless(offset(CO_LOW, 14));
  }
  far0.push(I.length);

  // ================================================================ Ascent Peachtree and The Legacy at Centennial
  {
    const deck = ctx.world.buildings.find((b) => b.id === 'w270470181');
    const yb = seat(AS_T), y0 = deck ? deck.top - 0.4 : yb;
    if (deck) pad = deck.pad;
    walls(AS_T, y0, Y(99), false, (i) => style(JUN, i === 1 || i === 5 ? '#4A515A' : '#D6DCDC', 0.35));
    style(ROOF, '#C9CBCA', 0.3); cap(AS_T, Y(98.4));
    style(PLAIN, '#B9BEBE'); box(place(rect(-22, -12, -5, 5), 1127.5, 1695, 0.96 * D), Y(98.4), Y(103));
    poly(AS_T, Y(99), y0, 'ascent');
  }
  {
    const yb = seat(LG_T);
    walls(LG_T, yb, Y(24), false, () => style(JUN, '#8A6558', 0.77));
    walls(LG_T, Y(24), Y(109), false, (i) => style(JUN, [1, 3, 7, 9].includes(i) ? '#94746A' : '#E6E4DE', 0.83));
    style(ROOF, '#C9C7C0', 0.6); cap(LG_T, Y(108.4));
    style(PLAIN, '#CFCDC7'); box(place(rect(-9, 9, -6, 6), 620.4, 1843.2, 50 * D), Y(108.4), Y(113));
    poly(LG_T, Y(109), yb, 'legacy');
    treeless(offset(LG_T, 3));
  }

  // ------------------------------------------------------------------ main mesh
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setAttribute('aW', new THREE.Float32BufferAttribute(A, 4));
  const [f0, f1] = far0, part = (J) => {   // a geometry of the vertices the triangles J use
    const at = new Map(), idx = J.map((i) => { let k = at.get(i); if (k === undefined) at.set(i, (k = at.size)); return k; }), g = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(geo.attributes)) { const n = a.itemSize, o = new Float32Array(at.size * n); for (const [i, k] of at) for (let c = 0; c < n; c++) o[k * n + c] = a.array[i * n + c]; g.setAttribute(name, new THREE.BufferAttribute(o, n)); }
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  };
  const mat = facadeMaterial(ctx), mesh = new THREE.Mesh(part(I.slice(0, f0).concat(I.slice(f1))), mat), dt = new THREE.Mesh(part(I.slice(f0, f1)), mat), farGroup = new THREE.Group();
  farGroup.name = 'landmark:signia_cosm'; dt.name = 'new_towers:downtown'; dt.matrixAutoUpdate = false;
  farGroup.add(dt); ctx.castShadow(dt);
  mesh.name = 'new_towers';
  mesh.matrixAutoUpdate = false;
  const group = new THREE.Group();
  group.add(mesh);
  ctx.castShadow(mesh);

  // ------------------------------------------------------------------ signs (plain lettering, one cut-out atlas)
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 512;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
  g.font = 'italic bold 168px Georgia, "Times New Roman", serif';
  g.fillText('Signia', 200, 150);
  g.font = 'italic bold 62px Georgia, "Times New Roman", serif'; g.fillText('by', 410, 236);   // 410..492, under the 'g'
  g.font = 'bold 112px Georgia, "Times New Roman", serif'; g.fillText('Hilton', 500, 246);   // 500..873, top ~161
  g.font = 'bold 190px Helvetica, Arial, sans-serif'; g.fillText('Cosm', 270, 450);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace; tex.format = THREE.RedFormat;
  tex.anisotropy = 4;
  const SP = [], SC = [], ST = [], SI = [];
  let sn = 0;
  // quad on a wall a -> b (outward normal (dz, -dx)), from t0 to t1 along it, y0..y1, atlas v0 (bottom)..v1 (top; the canvas is flipped), 0.25 m proud
  function sign(ax, az, bx, bz, t0, t1, y0, y1, v0, v1, hex) {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz), nx = dz / l, nz = -dx / l, o = 0.25;
    const c = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);
    const pt = (t, y) => [ax + dx * t + nx * o, y, az + dz * t + nz * o];
    for (const [p, uv] of [[pt(t0, y0), [0, v0]], [pt(t1, y0), [1, v0]], [pt(t1, y1), [1, v1]], [pt(t0, y1), [0, v1]]]) { SP.push(...p); SC.push(...c); ST.push(...uv); }
    SI.push(sn, sn + 1, sn + 2, sn, sn + 2, sn + 3);
    sn += 4;
  }
  // Signia: south face, centred two-thirds of the way east, inside the crown band (read from the south, west at left)
  {
    seat([-367, 1697, -248, 1697, -248, 1822, -367, 1822]);
    const cx = -309, w = 30;
    const tc = (-279 - cx) / 88;   // wall runs east -> west; text left (atlas u 0) sits at the west end
    sign(-279, 1796, -367, 1796, tc + w / 2 / 88, tc - w / 2 / 88, Y(122.5), Y(137.5), 0.5, 1, '#E9EBEA');
  }
  if (cosmSign) {
    // facing the wall, end a is on the viewer's right, so the text runs from t0 (near b) to t1
    const s = cosmSign, l = Math.hypot(s.bx - s.ax, s.bz - s.az), w = 13;
    sign(s.ax, s.az, s.bx, s.bz, 0.5 + w / 2 / l, 0.5 - w / 2 / l, s.y, s.y + 3.25, 0, 0.5, '#D2352C');
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3));
  sg.setAttribute('color', new THREE.Float32BufferAttribute(SC, 3));
  sg.setAttribute('aT', new THREE.Float32BufferAttribute(ST, 2));
  sg.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(SP.length), 3));
  sg.setIndex(SI);
  // normals: each sign faces out of its wall
  {
    const n = sg.attributes.normal;
    for (let q = 0; q < sn; q += 4) {
      const p = sg.attributes.position, ax = p.getX(q), az = p.getZ(q), bx = p.getX(q + 1), bz = p.getZ(q + 1), l = Math.hypot(bx - ax, bz - az) || 1;
      for (let k = 0; k < 4; k++) n.setXYZ(q + k, (bz - az) / l, 0, -(bx - ax) / l);
    }
  }
  sg.computeBoundingSphere();
  const signs = new THREE.Mesh(sg, look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec2 aT; varying vec2 vT;',
    vertexMain: 'vT = aT; vColor = pow(vColor, vec3(2.2));',
    fragmentPars: 'uniform sampler2D uSign; varying vec2 vT;',
    fragmentMain: /* glsl */ `
float a = texture(uSign, vT).r;
if (a < 0.45) discard;
emissive += vColor * 0.95 * uNight;`,
    uniforms: { uSign: { value: tex } },
    side: THREE.DoubleSide,
  }));
  signs.name = 'new_towers:signs';
  signs.matrixAutoUpdate = false;
  farGroup.add(signs);
  ctx.scene.add(farGroup);
  ctx.landmarks.set('signia_cosm', { meta: { key: 'signia_cosm', far: true, keepNames: true }, group: farGroup, update: null, colliders: ['tower', 'podium', 'spa', 'pool', 'link'].map((k) => `new_towers:signia-${k}`).concat(['low', 'deck', 'dome'].map((k) => `new_towers:cosm-${k}`)) });
  return group;
}

// ------------------------------------------------------------------ facade material
function facadeMaterial(ctx) {
  return ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aW; varying vec4 vW;',
    vertexMain: 'vW = aW; vColor = pow(vColor, vec3(2.2));',
    fragmentPars: /* glsl */ `
varying vec4 vW;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
vec3 sky(float v) { return mix(uHorizon, uSkyMid, clamp(v / 160.0, 0.0, 1.0)); }`,
    fragmentMain: /* glsl */ `
float u = vW.x, v = vW.y, seed = vW.w;
int k = int(vW.z + 0.5);
float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4);
float winM = 0.0, avgW = 0.0, litShare = 0.45, glow = 1.0;
vec2 cell = vec2(0.0);
vec3 wallC = vColor;
if (k == 1 || k == 2) {
  // ---- Stella (copper frames, deep bays) / Juniper (brown panel, teal window pairs)
  bool st = k == 1;
  float bw = st ? 3.1 : 3.25, fh = st ? 3.2 : 3.15;
  float bi = floor(u / bw), fi = floor(v / fh);
  float fx = u - bi * bw, fy = v - fi * fh;
  cell = vec2(bi + floor(seed * 211.0), fi);
  float h = hash2(cell);
  vec3 glass = st ? vec3(0.045, 0.10, 0.10) : vec3(0.04, 0.15, 0.145);
  glass = glass * (0.8 + 0.45 * h) + sky(v) * 0.12 * (0.6 + 0.6 * fy / fh);
  float fr = 0.42;
  float win = inside(fx, fr, bw - fr, au) * inside(fy, st ? 0.42 : 0.85, fh - (st ? 0.3 : 0.35), av);
  float mid = thin(abs(fx - 0.5 * bw), st ? 0.05 : 0.04, au);
  float colH = hash2(vec2(bi + floor(seed * 211.0), 3.0));
  if (!st && colH < 0.08) win *= 0.0;                              // a few solid panel columns
  float bal = (!st && colH > 0.93 && hash2(cell + 9.0) < 0.5) ? 1.0 : 0.0;   // balcony columns (dark recess, rail)
  vec3 frame = wallC * (0.9 + 0.12 * vnoise(vec2(u * 0.4, v * 0.3) + seed * 50.0));
  // inner shadow along the top and left of the bay: the frame is deep
  float sh = st ? 1.0 - 0.45 * inside(fy, fh - 0.3 - 0.35, fh, av) - 0.25 * inside(fx, 0.0, fr + 0.3, au) : 1.0;
  vec3 c = mix(frame, mix(glass, vec3(0.02), bal * 0.35) * sh, win * (1.0 - mid));
  float fine = smoothstep(1.4, 4.0, min(bw / au, fh / av));
  avgW = st ? 0.55 : 0.36;
  albedo = mix(mix(frame, glass, avgW), c, fine);
  winM = win * (1.0 - mid);
  litShare = st ? 0.5 : 0.45;
} else if (k == 3 || k == 10) {
  // ---- Signia: reflective blue glass, silver pinstripes every 1.5 m, faint floor lines; crown band near the top
  float fh = 3.4, bw = 1.5;
  float bi = floor(u / bw), fi = floor(v / fh), fy = v - fi * fh;
  cell = vec2(floor(u / 4.5) + floor(seed * 97.0), fi);
  float refl = 0.7 + 0.45 * vnoise(vec2(u * 0.08 + seed * 30.0, v * 0.015)) + 0.15 * hash2(vec2(bi, floor(v / 40.0)));
  vec3 glass = wallC * refl * mix(0.8, 1.15, clamp(v / 140.0, 0.0, 1.0)) + sky(v) * 0.035;
  float crown = k == 10 ? 1.0 : inside(v, 122.6, 1e5, av);
  glass = mix(glass, wallC * 1.08 + sky(v) * 0.2, crown * 0.6);
  float pin = thin(abs(fract(u / bw + 0.5) - 0.5) * bw, 0.05, au);
  float fl = thin(abs(fy - 0.1), 0.05, av) * 0.18;
  float cl = thin(abs(v - 122.6), 0.14, av) * 0.7;
  vec3 fin = vec3(0.62, 0.66, 0.70);
  albedo = mix(glass, fin, max(max(pin, fl), cl));
  float fine = smoothstep(1.0, 3.5, bw / au);
  albedo = mix(mix(glass, fin, 0.08), albedo, fine);
  float room = inside(fy, 0.45, 3.05, av) * inside(fract(u / 4.5) * 4.5, 0.2, 4.3, au);
  winM = room * (1.0 - pin) * (1.0 - crown) * step(21.0, v);
  avgW = 0.75 * (1.0 - crown) * step(21.0, v);
  litShare = 0.34; glow = 0.6;
} else if (k == 4) {
  // ---- louvred parking screen: dark vertical blades, a lighter slab edge each 3.2 m
  float fy = fract(v / 3.2) * 3.2;
  float blade = 0.82 + 0.25 * smoothstep(0.3, 0.7, abs(fract(u / 0.32) - 0.5) * 2.0) * min(1.0, 0.03 / au);
  albedo = wallC * blade;
  albedo = mix(albedo, wallC * 1.6, thin(abs(fy - 0.15), 0.18, av));
  emissive += vec3(1.0, 0.8, 0.5) * 0.03 * uNight;
} else if (k == 5) {
  // ---- storefront / podium glass: mullions every 1.6 m, floor slabs every 4.5 m, warm at night
  float fh = 4.5, fy = fract(v / fh) * fh;
  float mull = thin(abs(fract(u / 1.6 + 0.5) - 0.5) * 1.6, 0.05, au);
  float slab = inside(fy, -0.1, 0.55, av);
  cell = vec2(floor(u / 6.4) + floor(seed * 77.0), floor(v / fh));
  vec3 glass = wallC * (0.8 + 0.3 * hash2(cell)) + sky(v) * 0.1;
  albedo = mix(glass, vec3(0.75, 0.77, 0.78) * 0.7, max(mull, slab));
  winM = (1.0 - mull) * (1.0 - slab);
  avgW = 0.8; litShare = 0.45;
  winM *= 0.3; glow = 0.55;
  if (abs(seed - 0.37) < 0.01) { litShare = 0.25; emissive += vec3(0.5, 0.05, 0.05) * 0.025 * uNight; }   // Cosm: fewer lit bays, red cast from the LEDs
} else if (k == 6) {
  // ---- ribbed metal panel
  float r = smoothstep(0.2, 0.8, abs(fract(u / 0.45) - 0.5) * 2.0);
  albedo = wallC * (0.82 + 0.28 * mix(0.5, r, min(1.0, 0.04 / au)));
} else if (k == 7) {
  albedo = wallC * (0.88 + 0.18 * fbm3(vWorld.xz * 0.15 + seed * 40.0));
} else if (k == 8) {
  albedo = wallC * (0.7 + 0.5 * fbm3(vWorld.xz * 0.5 + seed * 20.0));
} else if (k == 9) {
  albedo = wallC;
  emissive += wallC * 1.3 * uNight;
} else {
  albedo = wallC * (0.93 + 0.12 * vnoise(vWorld.xz * 0.3 + vWorld.y * 0.2));
}
// night: a share of windows lit warm; far away a dim average
if (avgW > 0.0) {
  float lit = step(hash2b(cell * 1.37 + 11.0), litShare);
  float hw = hash2(cell + 7.0);
  vec3 wc = mix(vec3(1.0, 0.55, 0.24), vec3(1.0, 0.76, 0.47), hw) * (0.4 + 0.4 * hash2(cell + 23.0));
  float fineN = smoothstep(1.2, 3.5, min(3.0 / au, 3.2 / av));
  emissive += wc * glow * mix(litShare * 0.45 * avgW, lit * winM, fineN) * uNight;
}`,
  });
}
