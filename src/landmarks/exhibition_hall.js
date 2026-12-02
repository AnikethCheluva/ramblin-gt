// Exhibition Hall and the Campus Center Phase I plaza (2020): the silver two-storey hall with its NW fin screen and
// big mono-pitch porch, the two low Pavilions (Paper & Clay, BuzzCard Center) and the small café that now holds
// Dunkin' and Jimmy John's, strung along the brick-banded Experiential Path. Research: research/exhibition_hall.md.
// OSM heights are corrected (hall 9 -> 12.5 m; Pavilions and café 11-13 -> about 5 m, monitors about 7 m).
// One merged mesh, one material: glazing, ribbed metal, brick, paving, soffit lights and the plain-lettered shop
// signs (canvas masks) are painted per pixel.

export const meta = {
  key: 'exhibition_hall',
  name: 'Exhibition Hall',
  osmIds: ['w837935643', 'w974793133', 'w974793134', 'w974793135', 'w1258405684'],
  anchor: [-330, -34],                 // the Experiential Path between the Pavilions and the café
  keepNames: true,
  facts: [
    'Opened in 2020 as Phase I of the Campus Center, on a former parking lot',
    'Tall aluminium fins screen its north-west corner',
    "The café on the plaza serves Dunkin' and Jimmy John's",
    'The Experiential Path plaza was landscaped by OLIN',
  ],
};

const PLAIN = 0, PAVE = 1, RIB = 2, GLAZE = 3, SIGN = 4, SOFFIT = 5, BRICK = 6, LAMP = 7, PANEL = 8, FIN = 9;
// Sign rows on one canvas: plain lettering only (no logos).
const SIGNS = [
  { text: 'EXHIBITION HALL', bg: '#3A3B42', fg: '#E9EAE6' },
  { text: "DUNKIN'", bg: '#F3EEE6', fg: '#E66F1E' },
  { text: "JIMMY JOHN'S", bg: '#C3262D', fg: '#F7F4EF' },
];

export async function build(ctx) {
  const { THREE, look } = ctx;
  const H = ctx.heightAt;
  const get = (id) => ctx.world.buildings.find((b) => b.id === id);
  const hall = get('w837935643'), pavW = get('w974793133'), pavE = get('w974793134');
  if (!hall || !pavW || !pavE) return null;

  // ------------------------------------------------------------------ vertex writer
  const B = { p: [], n: [], c: [], k: [], i: [], nv: 0 };
  let col = [0, 0, 0], kind = PLAIN, W = 0;
  const style = (k, hex, w = 0) => { kind = k; W = w; col = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16)); };
  function vx(x, y, z, nx, ny, nz, a, b) {
    B.p.push(x, y, z); B.n.push(nx, ny, nz); B.c.push(col[0], col[1], col[2]); B.k.push(kind, a, b, W);
    return B.nv++;
  }
  const P3 = (v) => [B.p[v * 3], B.p[v * 3 + 1], B.p[v * 3 + 2]];
  function tri(v0, v1, v2, nx, ny, nz) {
    const a = P3(v0), b = P3(v1), c = P3(v2);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    const d = (uy * wz - uz * wy) * nx + (uz * wx - ux * wz) * ny + (ux * wy - uy * wx) * nz;
    if (d < 0) B.i.push(v0, v2, v1); else B.i.push(v0, v1, v2);
  }
  const quad = (v, nx, ny, nz) => { tri(v[0], v[1], v[2], nx, ny, nz); tri(v[0], v[2], v[3], nx, ny, nz); };
  const area = (pts) => { let s = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; };
  const ccw = (pts) => (area(pts) < 0 ? pts.slice().reverse() : pts);
  const ringPts = (r) => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([r[i], r[i + 1]]); return ccw(o); };
  const F = (pts) => new Float32Array(pts.flat());

  // Vertical wall a -> b (outward normal (dz, -dx)), from yb (number or [ya, yb]) to y1. Shader coords: u along, y - ref.
  function wall(ax, az, bx, bz, y0, y1, ref, u0 = 0) {
    const l = Math.hypot(bx - ax, bz - az); if (l < 1e-3) return;
    const nx = (bz - az) / l, nz = -(bx - ax) / l;
    const ya = Array.isArray(y0) ? y0[0] : y0, yb = Array.isArray(y0) ? y0[1] : y0;
    quad([vx(ax, ya, az, nx, 0, nz, u0, ya - ref), vx(bx, yb, bz, nx, 0, nz, u0 + l, yb - ref),
      vx(bx, y1, bz, nx, 0, nz, u0 + l, y1 - ref), vx(ax, y1, az, nx, 0, nz, u0, y1 - ref)], nx, 0, nz);
  }
  // Wall in horizontal bands: [[y0rel, y1rel, kind, hex, w], ...]; the first band reaches down to yBot (absolute).
  function bands(ax, az, bx, bz, ref, yBot, list, u0 = 0) {
    list.forEach(([y0, y1, k, hex, w], j) => { style(k, hex, w || 0); wall(ax, az, bx, bz, j === 0 ? Math.min(yBot, ref + y0) : ref + y0, ref + y1, ref, u0); });
  }
  // Flat polygon at y (up = 1 faces up, -1 faces down). Shader coords: world x, z.
  function flat(pts, y, up = 1) {
    const c = pts.map((p) => new THREE.Vector2(p[0], p[1]));
    const ids = pts.map((p) => vx(p[0], y, p[1], 0, up, 0, p[0], p[1]));
    for (const f of THREE.ShapeUtils.triangulateShape(c, [])) tri(ids[f[0]], ids[f[1]], ids[f[2]], 0, up, 0);
  }
  // Prism: walls (one style), top, optional bottom. yb may be 'ground' (each wall goes to terrain - 0.4).
  function prism(pts, y0, y1, { top = true, bottom = false, ref = 0, wallK, topK, botK } = {}) {
    pts = ccw(pts);
    if (wallK) style(...wallK);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const yb = y0 === 'ground' ? [H(p[0], p[1]) - 0.4, H(q[0], q[1]) - 0.4] : y0;
      wall(p[0], p[1], q[0], q[1], yb, y1, ref);
    }
    if (top) { if (topK) style(...topK); flat(pts, y1, 1); }
    if (bottom) { if (botK) style(...botK); flat(pts, y0, -1); }
  }
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  // Oriented box from centre, half sizes and a tangent (tx, tz).
  const obox = (cx, cz, hw, hd, tx, tz) => [[cx - tx * hw + tz * hd, cz - tz * hw - tx * hd], [cx + tx * hw + tz * hd, cz + tz * hw - tx * hd],
    [cx + tx * hw - tz * hd, cz + tz * hw + tx * hd], [cx - tx * hw - tz * hd, cz - tz * hw + tx * hd]];
  // Paving draped on the terrain: bilinear patch over 4 corners, `off` above the ground. Shader coords world x, z.
  function drape(c, off, step = 2.5) {
    const L = (i, j) => Math.hypot(c[j][0] - c[i][0], c[j][1] - c[i][1]);
    const nu = Math.max(1, Math.ceil(Math.max(L(0, 1), L(3, 2)) / step)), nv = Math.max(1, Math.ceil(Math.max(L(0, 3), L(1, 2)) / step));
    const ids = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const s = i / nu, t = j / nv;
      const x = (1 - t) * ((1 - s) * c[0][0] + s * c[1][0]) + t * ((1 - s) * c[3][0] + s * c[2][0]);
      const z = (1 - t) * ((1 - s) * c[0][1] + s * c[1][1]) + t * ((1 - s) * c[3][1] + s * c[2][1]);
      ids.push(vx(x, H(x, z) + off, z, 0, 1, 0, x, z));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      quad([ids[a], ids[a + 1], ids[a + nu + 2], ids[a + nu + 1]], 0, 1, 0);
    }
  }
  // Upright n-gon cylinder.
  function cyl(x, z, r, y0, y1, n, cap = true) {
    const pts = [];
    for (let k = 0; k < n; k++) { const t = ((k + 0.5) / n) * Math.PI * 2; pts.push([x + Math.cos(t) * r, z + Math.sin(t) * r]); }
    prism(pts, y0, y1, { top: cap });
  }
  // Sign board facing (nx, nz), centred at (cx, cz), bottom y0, height h; returns its width.
  const signAspect = [];
  function signBoard(row, cx, cz, nx, nz, y0, h, maxW = 99) {
    const w = Math.min(h * signAspect[row], maxW), hh = w / signAspect[row];
    const rx = nz, rz = -nx;                     // viewer's right when facing the board
    const x0 = cx - rx * w / 2 + nx * 0.06, z0 = cz - rz * w / 2 + nz * 0.06, x1 = cx + rx * w / 2 + nx * 0.06, z1 = cz + rz * w / 2 + nz * 0.06;
    const yb = y0 + (h - hh) / 2;
    style(SIGN, SIGNS[row].bg, row);
    quad([vx(x0, yb, z0, nx, 0, nz, 0, 0), vx(x1, yb, z1, nx, 0, nz, 1, 0), vx(x1, yb + hh, z1, nx, 0, nz, 1, 1), vx(x0, yb + hh, z0, nx, 0, nz, 0, 1)], nx, 0, nz);
    style(PLAIN, SIGNS[row].bg);
    const back = [[x0 - nx * 0.06, z0 - nz * 0.06], [x1 - nx * 0.06, z1 - nz * 0.06], [x1 - nx * 0.01, z1 - nz * 0.01], [x0 - nx * 0.01, z0 - nz * 0.01]];
    prism(back, yb, yb + hh, { top: true, bottom: true });
    return w;
  }

  // ------------------------------------------------------------------ sign canvas
  const signTex = makeSigns(THREE, signAspect);

  const treeless = [];
  const C = ctx.collide;
  const SLATE = '#4A5260', CHAR = '#3E3F46', SILVER = '#B4BBC2', STEEL = '#C8CBCD', SOFF = '#C9C6BC', BRK = '#9A4B36';

  // ================================================================== EXHIBITION HALL
  const hr = ringPts(hall.ring);
  const FL = H(-372, -17) + 0.1;               // floor at the NE entry plaza
  const TOP = FL + 12.5;
  const yBot = hall.y0 - 0.6;
  // Face recipes (heights above FL).
  const GLASSY = [[0, 0.3, PLAIN, CHAR], [0.3, 4.6, GLAZE, '#3E4F5C', 0], [4.6, 5.8, PANEL, CHAR], [5.8, 11.0, GLAZE, '#3E4F5C', 1], [11.0, 12.5, PANEL, CHAR]];
  const EAST = [[0, 0.3, PLAIN, CHAR], [0.3, 4.6, GLAZE, '#3E4F5C', 0], [4.6, 5.8, PANEL, CHAR], [5.8, 11.0, RIB, SILVER], [11.0, 12.5, PANEL, CHAR]];
  const BACK = [[0, 0.3, PLAIN, CHAR], [0.3, 4.6, RIB, SILVER, 1], [4.6, 5.8, PANEL, CHAR], [5.8, 11.0, RIB, SILVER, 1], [11.0, 12.5, PANEL, CHAR]];   // w 1: slot windows
  const X_FIN = -412, Z_FW = -1.0;   // the fin screen covers the north face west of X_FIN and the west face north of Z_FW
  for (let i = 0; i < hr.length; i++) {
    const p = hr[i], q = hr[(i + 1) % hr.length];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l;
    if (nz < -0.7) bands(p[0], p[1], q[0], q[1], FL, yBot, GLASSY);   // the north face and the entry notch (glass)
    else if (nx < -0.7 && Math.min(p[1], q[1]) < Z_FW) {   // west face: glass behind the fins, north of Z_FW
      if (Math.max(p[1], q[1]) > Z_FW) {
        const t = (Z_FW - p[1]) / (q[1] - p[1]), m = [p[0] + t * (q[0] - p[0]), Z_FW], d = Math.hypot(m[0] - p[0], m[1] - p[1]);
        const pN = p[1] < q[1];
        bands(p[0], p[1], m[0], m[1], FL, yBot, pN ? GLASSY : BACK);
        bands(m[0], m[1], q[0], q[1], FL, yBot, pN ? BACK : GLASSY, d);
      } else bands(p[0], p[1], q[0], q[1], FL, yBot, GLASSY);
    } else if (nx > 0.7 && Math.max(p[1], q[1]) < -11) bands(p[0], p[1], q[0], q[1], FL, yBot, GLASSY);   // the entry notch
    else if (nx > 0.7) bands(p[0], p[1], q[0], q[1], FL, yBot, EAST);
    else bands(p[0], p[1], q[0], q[1], FL, yBot, BACK);
  }
  style(PLAIN, '#D8D8D3');
  flat(hr, TOP, 1);
  // rooftop units (satellite)
  style(PLAIN, '#9EA3A6');
  prism(rect(-385, -10, -379, 2), TOP, TOP + 1.6);
  prism(rect(-424, 11, -414, 17), TOP, TOP + 1.2);
  prism(rect(-397, 13, -393, 17), TOP, TOP + 2.0);
  C.addPolygon(F(hr), { top: TOP, bottom: yBot, id: 'exhibition_hall:hall' });

  // ---- porch: fin box (NW) and mono-pitch porch (N and NE entry)
  const PN = -26.4, PW = -444.6, PE = -360.0;   // porch outer lines; the west fins end at Z_FW
  const FB0 = FL + 12.75, FB1 = FL + 13.15;                  // fin box roof underside / top
  const finRoof = [rect(PW, PN, X_FIN, -20.0), rect(PW, -20.0, -438.4, Z_FW)];
  for (const r of finRoof) prism(r, FB0, FB1, { bottom: true, wallK: [PLAIN, '#8F969D'], topK: [PLAIN, '#5A5D63'], botK: [SOFFIT, SOFF] });
  for (const r of finRoof) C.addPolygon(F(r), { top: FB1, bottom: FB0, id: 'exhibition_hall:finroof' });
  // mono-pitch porch, high at the wall, low at the outer edge
  const yP = (z) => FL + 11.5 + (z - PN) * (1.9 / 13.7);
  const slope = 1.9 / 13.7, sn = Math.hypot(1, slope);
  const porchA = [X_FIN, PN, -382.7, -20.1], porchB = [-382.7, PN, PE, -12.8];
  for (const [x0, z0, x1, z1] of [porchA, porchB]) {
    const T = 0.45;
    style(PLAIN, '#55585F');                    // roof membrane (dark from above, hg_render_aerial)
    quad([vx(x0, yP(z0) + T, z0, 0, 1 / sn, -slope / sn, x0, z0), vx(x1, yP(z0) + T, z0, 0, 1 / sn, -slope / sn, x1, z0),
      vx(x1, yP(z1) + T, z1, 0, 1 / sn, -slope / sn, x1, z1), vx(x0, yP(z1) + T, z1, 0, 1 / sn, -slope / sn, x0, z1)], 0, 1 / sn, -slope / sn);
    style(SOFFIT, SOFF);
    quad([vx(x0, yP(z0), z0, 0, -1, 0, x0, z0), vx(x1, yP(z0), z0, 0, -1, 0, x1, z0),
      vx(x1, yP(z1), z1, 0, -1, 0, x1, z1), vx(x0, yP(z1), z1, 0, -1, 0, x0, z1)], 0, -1, 0);
    style(PLAIN, STEEL);                        // fascia
    wall(x0, z0, x1, z0, yP(z0) - 0.25, yP(z0) + T, 0);
    C.addPolygon(F(rect(x0, z0, x1, z1)), { top: yP((z0 + z1) / 2) + T, bottom: yP(z0), id: 'exhibition_hall:porch' });
  }
  // sloped end fascias: east end (faces east), the notch step and the west end against the fin box (face west)
  style(PLAIN, STEEL);
  const endFace = (x, za, zb, nx) => quad([vx(x, yP(za) - 0.2, za, nx, 0, 0, za, 0), vx(x, yP(zb) - 0.2, zb, nx, 0, 0, zb, 0),
    vx(x, yP(zb) + 0.45, zb, nx, 0, 0, zb, 1), vx(x, yP(za) + 0.45, za, nx, 0, 0, za, 1)], nx, 0, 0);
  endFace(PE, PN, -12.8, 1);
  endFace(-382.7, -20.1, -12.8, -1);
  endFace(X_FIN, PN, -20.1, -1);
  // the notch wall continues up to the porch soffit (the roof rises above the hall there)
  style(PANEL, CHAR);
  wall(-382.7, -12.72, -360.4, -12.72, TOP - 0.05, yP(-12.8) + 0.05, FL);

  // columns: porch outer edge and the west fin line
  style(PLAIN, STEEL);
  const colAt = (x, z, yTop) => { prism(rect(x - 0.18, z - 0.18, x + 0.18, z + 0.18), 'ground', yTop, { top: false }); C.addCircle(x, z, 0.26, { top: yTop, bottom: H(x, z) - 1, id: 'exhibition_hall:col' }, 6); };
  for (let x = PW + 0.3; x <= PE - 0.2; x += (PE - PW - 0.5) / 10) colAt(x, PN + 0.3, x < X_FIN ? FB0 : yP(PN + 0.3));
  for (let z = PN + 0.3 + 8.4; z <= Z_FW; z += 8.4) colAt(PW + 0.3, z, FB0);
  colAt(PW + 0.3, Z_FW - 0.3, FB0);

  // fin screen: thin aluminium blades from a steel beam at ~5 m to staggered pointed tops above the roof
  const FIN0 = FL + 4.9, STAG = [0.0, 0.55, 0.25, 0.8, 0.4];
  style(PLAIN, STEEL);
  prism(rect(PW - 0.1, PN - 0.1, X_FIN, PN + 0.35), FIN0 - 0.5, FIN0);
  prism(rect(PW - 0.1, PN, PW + 0.35, Z_FW), FIN0 - 0.5, FIN0);
  function fin(x, z, tx, tz, nx, nz, k) {
    const yt = FL + 13.4 + STAG[k % STAG.length] * 1.1, d = 0.65, t = 0.05;
    // outer edge (along n) high, inner edge lower: a pointed, raked top
    const pts = ccw([[x - tx * t, z - tz * t, yt], [x + tx * t, z + tz * t, yt], [x + tx * t - nx * d, z + tz * t - nz * d, yt - 0.6], [x - tx * t - nx * d, z - tz * t - nz * d, yt - 0.6]]);
    style(FIN, '#C9CED3');
    const yTop = pts.map((p) => p[2]);
    for (let i = 0; i < 4; i++) {
      const p = pts[i], q = pts[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const ex = (q[1] - p[1]) / l, ez = -(q[0] - p[0]) / l;
      quad([vx(p[0], FIN0, p[1], ex, 0, ez, 0, FIN0 - FL), vx(q[0], FIN0, q[1], ex, 0, ez, 0, FIN0 - FL),
        vx(q[0], yTop[(i + 1) % 4], q[1], ex, 0, ez, 0, yTop[(i + 1) % 4] - FL), vx(p[0], yTop[i], p[1], ex, 0, ez, 0, yTop[i] - FL)], ex, 0, ez);
    }
    const tv = pts.map((p, i) => vx(p[0], yTop[i], p[1], -nx * 0.7, 0.7, -nz * 0.7, 0, yTop[i] - FL));
    quad(tv, -nx * 0.7, 0.7, -nz * 0.7);
  }
  let k = 0;
  for (let x = PW + 0.5; x < X_FIN - 0.3; x += 1.15) fin(x, PN - 0.05, 1, 0, 0, -1, k++);
  for (let z = PN + 0.9; z < Z_FW - 0.2; z += 1.15) fin(PW - 0.05, z, 0, -1, -1, 0, k++);

  // NE entry: cantilevered balcony with the "EXHIBITION HALL" fascia, its stair and the pylon
  const BAL = FL + 5.6, BZ = -21.6;
  prism(rect(-381.5, BZ, -363.2, -12.75), BAL - 0.7, BAL, { bottom: true, wallK: [PLAIN, '#D3D5D6'], topK: [PAVE, '#B9B7B0', 0], botK: [SOFFIT, SOFF] });
  C.addPolygon(F(rect(-381.5, BZ, -363.2, -12.75)), { top: BAL, bottom: BAL - 0.7, id: 'exhibition_hall:balcony' });
  style(PLAIN, SIGNS[0].bg);                    // the dark sign band on the fascia (gil_06)
  prism(rect(-376.3, BZ - 0.04, -368.3, BZ), BAL - 0.69, BAL - 0.01, { top: false });
  signBoard(0, -372.3, BZ - 0.01, 0, -1, BAL - 0.69, 0.68, 9);
  style(PLAIN, '#B9BDC0');                     // cable rail: top rail and posts
  prism(rect(-381.5, BZ, -363.2, BZ + 0.06), BAL + 1.02, BAL + 1.08);
  prism(rect(-381.5, BZ, -381.44, -12.75), BAL + 1.02, BAL + 1.08);
  for (let x = -381.4; x <= -363.2; x += 2.29) prism(rect(x, BZ, x + 0.06, BZ + 0.06), BAL, BAL + 1.02, { top: false });
  C.addPolygon(F(rect(-381.5, BZ - 0.05, -363.2, BZ + 0.1)), { top: BAL + 1.08, bottom: BAL, id: 'exhibition_hall:rail', walkable: false });
  // stair: top landing beside the balcony, flights down to the north
  const SX0 = -363.1, SX1 = -361.1, NST = 18, RISE = (BAL - FL) / NST, RUN = 0.3, SZ0 = -13.5;
  style(PAVE, '#C3C5C4', 0);
  prism(rect(SX0, -12.75 - 0.0, SX1, SZ0), BAL - 0.3, BAL, { wallK: [PLAIN, STEEL], topK: [PAVE, '#C3C5C4', 0] });
  C.addPolygon(F(rect(SX0, SZ0, SX1, -12.75)), { top: BAL, bottom: BAL - 0.4, id: 'exhibition_hall:landing' });
  for (let s = 0; s < NST - 1; s++) {
    const y = BAL - (s + 1) * RISE, z1 = SZ0 - s * RUN, z0 = z1 - RUN;
    prism(rect(SX0, z0, SX1, z1), y - 0.25, y, { wallK: [PLAIN, STEEL], topK: [PAVE, '#C3C5C4', 0] });
    C.addPolygon(F(rect(SX0, z0, SX1, z1)), { top: y, bottom: Math.min(y - 0.3, FL), id: 'exhibition_hall:step' });
  }
  style(PLAIN, '#B9BDC0');                     // stair stringer rail (both sides)
  for (const x of [SX0 - 0.05, SX1]) {
    const zt = SZ0, zb = SZ0 - (NST - 1) * RUN;
    quad([vx(x, BAL + 1.0, zt, 1, 0, 0, 0, 0), vx(x, FL + RISE + 1.0, zb, 1, 0, 0, 0, 0), vx(x, FL + RISE + 0.9, zb, 1, 0, 0, 0, 0), vx(x, BAL + 0.9, zt, 1, 0, 0, 0, 0)], x > SX0 ? 1 : -1, 0, 0);
  }
  // pylon by the entry plaza (plain post; the real one carries a mark we leave out)
  {
    const px = -355.5, pz = -29.5, g = H(px, pz);
    style(PLAIN, '#E2E3DF'); prism(rect(px - 0.45, pz - 0.18, px + 0.45, pz + 0.18), g - 0.3, g + 1.9);
    style(PLAIN, '#34363C'); prism(rect(px - 0.45, pz - 0.18, px + 0.45, pz + 0.18), g + 1.9, g + 2.35);
    C.addBox(px, pz, 0.45, 0.18, 0, { top: g + 2.35, bottom: g - 1, id: 'exhibition_hall:pylon' });
  }
  // three rainwater cisterns on the south side (satellite)
  for (const x of [-414, -406, -398]) {
    style(RIB, '#A9AFB4'); cyl(x, 37.5, 1.7, H(x, 37.5) - 0.4, H(x, 37.5) + 6.2, 14, false);
    style(PLAIN, '#7F868C'); cyl(x, 37.5, 1.72, H(x, 37.5) + 6.2, H(x, 37.5) + 6.5, 14);
    C.addCircle(x, 37.5, 1.8, { top: H(x, 37.5) + 6.5, bottom: H(x, 37.5) - 1, id: 'exhibition_hall:cistern' }, 10); }

  // paving around the hall: concrete under the porch, brick at the NE entry
  style(PAVE, '#C4C0B6', 0);
  drape(rect(PW - 0.6, PN - 0.6, -383, -19.9), 0.17);
  drape(rect(PW - 0.6, -19.9, -438.4, Z_FW + 0.5), 0.17);
  style(PAVE, '#9C5440', 2);
  drape(rect(-383, -31.5, -353, -12.8), 0.2);
  treeless.push(F(rect(PW - 1.5, PN - 1.5, PE + 1, Z_FW + 1)), F(rect(-384, -32.5, -350, -12)), F(rect(-417, 34, -395, 41)));

  // ================================================================== THE PAVILIONS
  // Offset a convex CCW polygon outward by d (negative = inward).
  const offset = (pts, d) => pts.map((p, i) => {
    const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length];
    const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const n1 = [(p[1] - a[1]) / l1, -(p[0] - a[0]) / l1], n2 = [(b[1] - p[1]) / l2, -(b[0] - p[0]) / l2];
    const k2 = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [p[0] + (n1[0] + n2[0]) * k2, p[1] + (n1[1] + n2[1]) * k2];
  });
  const PAV_GLASS = [[0, 0.2, PLAIN, '#33363C'], [0.2, 3.4, GLAZE, '#3E4F5C', 4], [3.4, 4.8, PANEL, SLATE]];
  for (const [b, tag] of [[pavW, 'pavw'], [pavE, 'pave']]) {
    const r = ringPts(b.ring);
    let ni = 0, best = 1;
    r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nz = -(q[0] - p[0]) / l; if (nz < best) { best = nz; ni = i; } });
    const A = r[ni], Bq = r[(ni + 1) % r.length], len = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]);
    const tx = (Bq[0] - A[0]) / len, tz = (Bq[1] - A[1]) / len, nx = tz, nz = -tx;
    const FLp = H((A[0] + Bq[0]) / 2 + nx * 2, (A[1] + Bq[1]) / 2 + nz * 2) + 0.12;
    const yb = b.y0 - 0.6;
    r.forEach((p, i) => {
      const q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const ex = (q[1] - p[1]) / l, ez = -(q[0] - p[0]) / l;
      if (i === ni) bands(p[0], p[1], q[0], q[1], FLp, yb, PAV_GLASS);
      else if (Math.abs(ex * nx + ez * nz) < 0.5) {        // ends: glass at the path half, brick at the back half
        const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        const pFront = (p[0] - m[0]) * nx + (p[1] - m[1]) * nz > 0;
        const [f0, f1, b0, b1] = pFront ? [p, m, m, q] : [m, q, p, m];
        bands(f0[0], f0[1], f1[0], f1[1], FLp, yb, PAV_GLASS, pFront ? 0 : l / 2);
        bands(b0[0], b0[1], b1[0], b1[1], FLp, yb, [[0, 4.8, BRICK, BRK]], pFront ? l / 2 : 0);
      } else bands(p[0], p[1], q[0], q[1], FLp, yb, [[0, 0.6, BRICK, BRK], [0.6, 4.8, PANEL, SLATE]]);
    });
    // roof slab with a thin overhang; ribbed clerestory monitor along the middle
    prism(offset(r, 0.5), FLp + 4.8, FLp + 5.2, { bottom: true, wallK: [PLAIN, '#D0D2D2'], topK: [PLAIN, '#C9CBCA'], botK: [PLAIN, '#BDBAB2'] });
    const mon = offset(r, -3.6);
    mon.forEach((p, i) => {
      const q = mon[(i + 1) % mon.length];
      bands(p[0], p[1], q[0], q[1], FLp, FLp + 5.2, i === ni ? [[5.2, 6.25, GLAZE, '#3E4F5C', 5], [6.25, 6.9, RIB, SILVER]] : [[5.2, 6.9, RIB, SILVER]]);
    });
    style(PLAIN, '#C9CBCA'); flat(mon, FLp + 6.9, 1);
    C.addPolygon(F(r), { top: FLp + 5.2, bottom: yb, id: `exhibition_hall:${tag}` });
    C.addPolygon(F(mon), { top: FLp + 6.9, bottom: FLp + 5, id: `exhibition_hall:${tag}mon` });
    // flat canopy on slender columns toward the path
    const D = 5.2, ext = 0.8;
    const can = [[A[0] - tx * ext, A[1] - tz * ext], [Bq[0] + tx * ext, Bq[1] + tz * ext], [Bq[0] + tx * ext + nx * D, Bq[1] + tz * ext + nz * D], [A[0] - tx * ext + nx * D, A[1] - tz * ext + nz * D]];
    prism(can, FLp + 3.75, FLp + 4.15, { bottom: true, wallK: [PLAIN, STEEL], topK: [PLAIN, '#B9BCBD'], botK: [SOFFIT, SOFF] });
    C.addPolygon(F(can), { top: FLp + 4.15, bottom: FLp + 3.75, id: `exhibition_hall:${tag}can` });
    style(PLAIN, STEEL);
    const ncol = Math.round(len / 6);
    for (let c = 0; c <= ncol; c++) {
      const s = -ext + 0.3 + ((len + 2 * ext - 0.6) * c) / ncol, x = A[0] + tx * s + nx * (D - 0.3), z = A[1] + tz * s + nz * (D - 0.3);
      prism(obox(x, z, 0.11, 0.11, tx, tz), 'ground', FLp + 3.75, { top: false });
      C.addCircle(x, z, 0.2, { top: FLp + 3.75, bottom: H(x, z) - 1, id: `exhibition_hall:${tag}col` }, 6);
    }
    style(PAVE, '#C4C0B6', 0);
    drape([can[0], can[1], [can[2][0] + nx * 0.6, can[2][1] + nz * 0.6], [can[3][0] + nx * 0.6, can[3][1] + nz * 0.6]], 0.17);
    treeless.push(F(offset(r, 1.2)), F(offset(can, 1.0)));
  }

  // ================================================================== THE CAFÉ: Dunkin' + Jimmy John's
  // Local frame: u along the café's long axis (about east), v across it (about south, toward the path).
  const UX = 0.9864, UZ = 0.1652, VX = -UZ, VZ = UX, CO = [-299.5, -47.0];
  const Pc = (u, v) => [CO[0] + UX * u + VX * v, CO[1] + UZ * u + VZ * v];
  const crect = (u0, v0, u1, v1) => [Pc(u0, v0), Pc(u1, v0), Pc(u1, v1), Pc(u0, v1)];
  const foot = [Pc(12.5, -8.3), Pc(12.5, 3.4), Pc(8.0, 3.4), Pc(8.0, 8.2), Pc(-12.5, 8.2), Pc(-12.5, -4.7), Pc(-7.7, -4.7), Pc(-7.7, -8.3)];
  const gs = foot.map((p) => H(p[0], p[1])).sort((a, b) => a - b);
  let southMax = -Infinity;
  for (let u = -12.5; u <= 8; u += 2.5) southMax = Math.max(southMax, H(...Pc(u, 8.6)));
  const FLc = Math.max((gs[3] + gs[4]) / 2 + 0.12, southMax - 0.05);   // median grade, but never below the path side
  const gMin = gs[0];
  // floor slab (porch deck): a thin dark lip, then a grass bank (1:2.5) down to the grade where the ground falls away
  {
    const fp = ccw(foot), n = fp.length;
    style(PLAIN, '#6F6A5E');
    prism(fp, 'ground', FLc, { top: false });
    style(PLAIN, '#5F8A3E');
    const out = fp.map((p, i) => {
      const a = fp[(i + n - 1) % n], b = fp[(i + 1) % n];
      const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const n1 = [(p[1] - a[1]) / l1, -(p[0] - a[0]) / l1], n2 = [(b[1] - p[1]) / l2, -(b[0] - p[0]) / l2];
      const d = Math.max(0, FLc - 0.1 - H(p[0], p[1])) * 2.5, k2 = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
      const x = p[0] + (n1[0] + n2[0]) * k2, z = p[1] + (n1[1] + n2[1]) * k2;
      return [x, z, Math.min(FLc - 0.1, H(x, z) - 0.05)];
    });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, p = fp[i], q = fp[j], ex = (q[1] - p[1]), ez = -(q[0] - p[0]), el = Math.hypot(ex, ez);
      quad([vx(p[0], FLc - 0.1, p[1], ex / el, 0.5, ez / el, p[0], p[1]), vx(q[0], FLc - 0.1, q[1], ex / el, 0.5, ez / el, q[0], q[1]),
        vx(out[j][0], out[j][2], out[j][1], ex / el, 0.5, ez / el, out[j][0], out[j][1]), vx(out[i][0], out[i][2], out[i][1], ex / el, 0.5, ez / el, out[i][0], out[i][1])], ex / el, 1, ez / el);
    }
  }
  style(PAVE, '#C4C0B6', 0); flat(ccw(foot), FLc, 1);
  C.addPolygon(F(ccw(foot)), { top: FLc, bottom: gMin - 1, id: 'exhibition_hall:cafedeck' });
  // the enclosed café: black storefront walls (Dunkin' west, Jimmy John's east), brick base at the back
  const DK = [[0, 0.15, PLAIN, '#26272B'], [0.15, 3.0, GLAZE, '#4C5D6B', 2], [3.0, 4.8, PANEL, '#2E3035']];
  const JJ = [[0, 0.15, PLAIN, '#26272B'], [0.15, 3.0, GLAZE, '#4C5D6B', 3], [3.0, 4.8, PANEL, '#3A3C43']];
  const BACKC = [[0, 1.1, BRICK, BRK], [1.1, 4.8, PANEL, '#3E4049']];
  const cw = (u0, v0, u1, v1, list) => { const a = Pc(u0, v0), b = Pc(u1, v1); bands(a[0], a[1], b[0], b[1], FLc, FLc - 0.2, list); };
  cw(12.5, 3.4, 1.5, 3.4, JJ);                 // south storefront (faces the path), east part
  cw(1.5, 3.4, -7.7, 3.4, DK);                 // south storefront, west part
  cw(-7.7, 3.4, -7.7, -8.3, DK);               // west storefront
  cw(-7.7, -8.3, 12.5, -8.3, BACKC);           // north (IC Lawn)
  cw(12.5, -8.3, 12.5, 3.4, [[0, 1.1, BRICK, BRK], [1.1, 3.0, GLAZE, '#4C5D6B', 3], [3.0, 4.8, PANEL, '#3A3C43']]);   // east
  prism(crect(-8.0, -8.6, 12.8, 3.7), FLc + 4.8, FLc + 5.15, { bottom: true, wallK: [PLAIN, '#D0D2D2'], topK: [PLAIN, '#CDCFCD'], botK: [PLAIN, '#BDBAB2'] });
  // clerestory monitor (silver, glass toward the path) and the brick block at the NE corner
  const mc = crect(-4.5, -5.8, 9.0, -0.4);
  mc.forEach((p, i) => { const q = mc[(i + 1) % 4]; bands(p[0], p[1], q[0], q[1], FLc, FLc + 5.15, i === 2 ? [[5.15, 6.2, GLAZE, '#3E4F5C', 5], [6.2, 7.0, RIB, SILVER]] : [[5.15, 7.0, RIB, SILVER]]); });
  style(PLAIN, '#CDCFCD'); flat(ccw(mc), FLc + 7.0, 1);
  prism(crect(9.4, -8.0, 12.2, -4.6), FLc + 5.15, FLc + 6.4, { wallK: [BRICK, BRK], topK: [PLAIN, '#7D7A76'] });
  C.addPolygon(F(ccw(crect(-8.0, -8.6, 12.8, 3.7))), { top: FLc + 5.15, bottom: FLc - 0.5, id: 'exhibition_hall:cafe' });
  C.addPolygon(F(ccw(mc)), { top: FLc + 7.0, bottom: FLc + 5, id: 'exhibition_hall:cafemon' });
  // the broad flat canopy wrapping the south and west, deep fascia carrying the shop names
  const CY0 = FLc + 3.7, CY1 = FLc + 4.45;
  const canS = crect(-12.5, 3.7, 8.0, 8.2), canW = crect(-12.5, -4.7, -8.0, 3.7);
  for (const r of [canS, canW]) {
    prism(r, CY0, CY1, { bottom: true, wallK: [PLAIN, STEEL], topK: [PLAIN, '#BFC1C0'], botK: [SOFFIT, SOFF] });
    C.addPolygon(F(ccw(r)), { top: CY1, bottom: CY0, id: 'exhibition_hall:cafecan' });
  }
  // shop signs: plain lettering on the fascia (south: Dunkin' west half, Jimmy John's east half), the west end and
  // the east and north walls
  {
    const s1 = Pc(-5.4, 8.2), s2 = Pc(4.6, 8.2), sw = Pc(-12.5, 1.0), se = Pc(12.5, -2.5), sn1 = Pc(-2.5, -8.3), sn2 = Pc(7.0, -8.3);
    signBoard(1, s1[0], s1[1], VX, VZ, CY0 - 0.15, 1.05, 4.6);
    signBoard(2, s2[0], s2[1], VX, VZ, CY0 - 0.15, 1.05, 6.6);
    signBoard(1, sw[0], sw[1], -UX, -UZ, CY0 - 0.15, 1.05, 6);
    signBoard(2, se[0], se[1], UX, UZ, FLc + 3.25, 0.9, 7);
    signBoard(1, sn1[0], sn1[1], -VX, -VZ, FLc + 3.4, 0.9, 6);
    signBoard(2, sn2[0], sn2[1], -VX, -VZ, FLc + 3.4, 0.9, 7);
  }
  // canopy columns (light grey) with rain chains implied; tables and yellow / grey chairs on the porch
  style(PLAIN, STEEL);
  const ccol = [[-12.2, 7.9], [-7.4, 7.9], [-2.6, 7.9], [2.2, 7.9], [7.7, 7.9], [-12.2, -4.4], [-12.2, 1.6]];
  for (const [u, v] of ccol) {
    const [x, z] = Pc(u, v);
    prism(obox(x, z, 0.12, 0.12, UX, UZ), FLc, CY0, { top: false });
    C.addCircle(x, z, 0.2, { top: CY0, bottom: FLc - 1, id: 'exhibition_hall:cafecol' }, 6);
  }
  const tables = [[-10.3, -2.4], [-10.3, 1.2], [-10.3, 5.4], [-6.2, 5.9], [-2.4, 5.6], [1.4, 5.9], [5.2, 5.6]];
  tables.forEach(([u, v], ti) => {
    const [x, z] = Pc(u, v);
    style(PLAIN, '#2E2D30');
    cyl(x, z, 0.05, FLc, FLc + 0.72, 4, false);
    cyl(x, z, 0.32, FLc, FLc + 0.03, 6);
    cyl(x, z, 0.5, FLc + 0.71, FLc + 0.75, 10);
    for (let c = 0; c < 3; c++) {
      const t = (c / 3) * Math.PI * 2 + ti, cx = x + Math.cos(t) * 0.82, cz = z + Math.sin(t) * 0.82;
      const tx = -Math.sin(t), tz = Math.cos(t);            // tangent; the back is on the far side from the table
      style(PLAIN, (c + ti) % 3 === 0 ? '#8C8F93' : '#D9A72E');
      prism(obox(cx, cz, 0.22, 0.22, tx, tz), FLc + 0.42, FLc + 0.47);
      prism(obox(cx + Math.cos(t) * 0.2, cz + Math.sin(t) * 0.2, 0.22, 0.03, tx, tz), FLc + 0.47, FLc + 0.88);
      style(PLAIN, '#3A3A3D');
      cyl(cx, cz, 0.03, FLc, FLc + 0.42, 3, false);
    }
    C.addCircle(x, z, 1.05, { top: FLc + 0.88, bottom: FLc - 0.5, id: 'exhibition_hall:table', walkable: false }, 8);
  });
  treeless.push(F(ccw(foot.map(([x, z]) => [x, z]))), F(ccw(crect(-14, -6, 14, 10))));

  // ================================================================== THE EXPERIENTIAL PATH
  // Concrete promenade with red brick bands and edges, between the hall and the café, past the Pavilions.
  const PATH = [[-446, -34.5], [-420, -32], [-400, -31.5], [-381, -31.5], [-362, -34.5], [-349, -35.8], [-333, -37], [-322, -36.2], [-306, -35.2], [-292, -33.4], [-276, -29.5], [-262, -23]];
  const HW = 3.0;
  // stations every ~2 m with mitred offsets
  const st = [];
  for (let i = 0; i + 1 < PATH.length; i++) {
    const [ax, az] = PATH[i], [bx, bz] = PATH[i + 1], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / 2));
    for (let j = 0; j < n || (i === PATH.length - 2 && j === n); j++) st.push([ax + ((bx - ax) * j) / n, az + ((bz - az) * j) / n]);
  }
  let arc = 0;
  const rows = st.map((p, i) => {
    const a = st[Math.max(0, i - 1)], b = st[Math.min(st.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l;
    if (i > 0) arc += Math.hypot(p[0] - st[i - 1][0], p[1] - st[i - 1][1]);
    return { p, nx, nz, arc };
  });
  style(PAVE, '#C8C2B4', 1);
  const ids = rows.map(({ p, nx, nz, arc: s }) => [-HW, 0, HW].map((t) => { const x = p[0] + nx * t, z = p[1] + nz * t; return vx(x, H(x, z) + 0.13, z, 0, 1, 0, s, t); }));
  for (let i = 0; i + 1 < ids.length; i++) for (let j = 0; j < 2; j++) quad([ids[i][j], ids[i + 1][j], ids[i + 1][j + 1], ids[i][j + 1]], 0, 1, 0);
  const left = rows.map(({ p, nx, nz }) => [p[0] - nx * (HW + 1.6), p[1] - nz * (HW + 1.6)]);
  const right = rows.map(({ p, nx, nz }) => [p[0] + nx * (HW + 1.6), p[1] + nz * (HW + 1.6)]);
  treeless.push(F([...left, ...right.reverse()]));
  // GT lantern lamp posts along the path, alternating sides
  rows.forEach(({ p, nx, nz, arc: s }, i) => {
    if (i % 10 !== 5) return;
    const side = Math.floor(i / 10) % 2 ? 1 : -1, x = p[0] + nx * (HW + 0.6) * side, z = p[1] + nz * (HW + 0.6) * side, g = H(x, z);
    const cu = (x - CO[0]) * UX + (z - CO[1]) * UZ, cv = (x - CO[0]) * VX + (z - CO[1]) * VZ;
    if (cu > -13 && cu < 13 && cv > -9 && cv < 8.7) return;   // would stand on the café deck
    style(PLAIN, '#1E1F22');
    cyl(x, z, 0.16, g - 0.2, g + 0.5, 6);
    cyl(x, z, 0.07, g + 0.5, g + 3.6, 5, false);
    cyl(x, z, 0.2, g + 3.55, g + 3.65, 6);
    style(LAMP, '#E9D9A8');
    cyl(x, z, 0.17, g + 3.65, g + 4.15, 6, false);
    style(PLAIN, '#1E1F22');
    cyl(x, z, 0.24, g + 4.15, g + 4.3, 6);
    cyl(x, z, 0.05, g + 4.3, g + 4.55, 4);
    C.addCircle(x, z, 0.2, { top: g + 4.5, bottom: g - 1, id: 'exhibition_hall:lamp' }, 6);
    void s;
  });

  // ------------------------------------------------------------------ mesh
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(B.c), 3, true));
  geo.setAttribute('aK', new THREE.Float32BufferAttribute(B.k, 4));
  geo.setIndex(B.nv > 65535 ? new THREE.Uint32BufferAttribute(B.i, 1) : new THREE.Uint16BufferAttribute(B.i, 1));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, material(look, signTex));
  mesh.matrixAutoUpdate = false;
  mesh.name = 'exhibition_hall:all';
  const group = new THREE.Group();
  group.name = 'landmark:exhibition_hall';
  group.add(mesh);
  ctx.castShadow(mesh);
  for (const r of treeless) ctx.treeless.push(r);
  return group;
}

// ---------------------------------------------------------------------- sign masks (R = letter face)
function makeSigns(THREE, aspect) {
  const RH = 128, WD = 1024, cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.width = WD; cv.height = RH * SIGNS.length;
  g.fillStyle = '#000'; g.fillRect(0, 0, WD, cv.height);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f00';
  SIGNS.forEach((s, r) => {
    const font = (px) => `700 ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
    let fs = 88;
    g.font = font(fs);
    let tw = g.measureText(s.text).width;
    if (tw > WD - 130) { fs = Math.floor((fs * (WD - 130)) / tw); g.font = font(fs); tw = g.measureText(s.text).width; }
    const w = tw + 90;
    // the text is drawn stretched to fill the board's full width so one texture row maps to the board
    g.save();
    g.translate(WD / 2, r * RH + RH / 2 + 4);
    g.scale(WD / w, 1);
    g.fillText(s.text, 0, 0);
    g.restore();
    aspect[r] = (w / RH);
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------------- the material
function material(look, signTex) {
  const f = (x) => x.toFixed(4);
  const v3 = (hex) => { const c = look.linV(hex); return `vec3(${f(c.x)}, ${f(c.y)}, ${f(c.z)})`; };
  const N = SIGNS.length;
  return look.litMaterial({
    vertexColors: true,
    uniforms: { uSign: { value: signTex } },
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vColor = pow(vColor, vec3(2.2)); vK = aK;',
    fragmentPars: /* glsl */ `
uniform sampler2D uSign;
varying vec4 vK;
const vec3 SBG[${N}] = vec3[${N}](${SIGNS.map((s) => v3(s.bg)).join(', ')});
const vec3 SFG[${N}] = vec3[${N}](${SIGNS.map((s) => v3(s.fg)).join(', ')});
const vec3 WARM = vec3(1.0, 0.7, 0.42);
const vec3 MORT = ${v3('#B9B0A2')};
const vec3 BRICKP = ${v3('#9C5B45')};
const vec3 FRAME_L = ${v3('#C0C4C7')};
const vec3 FRAME_D = ${v3('#26272B')};
const vec3 BRACE = ${v3('#4A4F55')};
const vec3 ORANGE = ${v3('#E66F1E')};
const vec3 PINK = ${v3('#D9468F')};
const vec3 RED = ${v3('#C3262D')};
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float grid(float x, float p, float hw, float aa) { return thin(abs(fract(x / p + 0.5) - 0.5) * p, hw, aa); }`,
    fragmentMain: /* glsl */ `
int kd = int(vK.x + 0.5);
float a = vK.y, b = vK.z, w = vK.w;
float row = floor(w + 0.5);
vec3 sg = texture(uSign, vec2(clamp(a, 0.0, 1.0), 1.0 - (row + 1.0 - clamp(b, 0.0, 1.0)) / ${f(N)})).rgb;
float aa = max(fwidth(a), 1e-4), ab = max(fwidth(b), 1e-4);
vec3 base = vColor;
if (kd == ${PLAIN}) {
  albedo = base * (0.94 + 0.1 * vnoise(vWorld.xz * 0.7 + vWorld.y * 0.5));
} else if (kd == ${PAVE}) {
  float nz = 0.92 + 0.12 * fbm3(vWorld.xz * 0.45);
  if (w < 0.5) {                      // concrete slabs, 1.5 m joints
    float j = max(grid(a, 1.5, 0.012, aa), grid(b, 1.5, 0.012, ab));
    albedo = base * nz * (1.0 - 0.16 * j);
  } else if (w < 1.5) {               // path: a = arc length, b = across; brick bands every 7.5 m and brick edges
    float band = inside(fract(a / 7.5) * 7.5, 0.0, 0.5, aa);
    float edge = step(${f(3.0 - 0.42)}, abs(b));
    float j = max(grid(a, 1.875, 0.012, aa), thin(abs(b), 0.012, ab));
    vec3 c = base * nz * (1.0 - 0.15 * j);
    vec3 br = BRICKP * (0.9 + 0.18 * hash2(floor(vec2(a / 0.22, b / 0.1))));
    albedo = mix(c, br, max(band, edge));
  } else {                            // brick basket-weave (reads as herringbone at range)
    vec2 q = vWorld.xz / 0.4, blk = floor(q), fq = fract(q);
    float alt = mod(blk.x + blk.y, 2.0);
    vec2 l = alt > 0.5 ? fq.yx : fq;
    float bi = floor(l.y * 2.0);
    float faw = max(fwidth(q.x), 1e-4) * 0.4;
    float mort = max(max(thin(min(fq.x, 1.0 - fq.x) * 0.4, 0.008, faw), thin(min(fq.y, 1.0 - fq.y) * 0.4, 0.008, faw)), thin(abs(l.y - 0.5) * 0.4, 0.008, faw));
    vec3 c = base * (0.86 + 0.26 * hash2(blk * 2.0 + bi + alt * 17.0)) * nz;
    albedo = mix(c, MORT, mort * 0.6);
  }
} else if (kd == ${RIB}) {
  // silver vertical ribbed metal: ribs every 0.42 m, faint panel joints every 3 m
  float s = abs(fract(a / 0.42) - 0.5) * 2.0;
  float rib = mix(0.84 + 0.22 * smoothstep(0.25, 0.75, s), 0.95, clamp(aa / 0.3, 0.0, 1.0));
  float j = grid(b, 3.05, 0.012, ab);
  albedo = base * rib * (1.0 - 0.12 * j) * (0.96 + 0.06 * vnoise(vec2(a * 0.2, b * 0.2)));
  if (w > 0.5) {                      // tall slot windows on the back walls, 0.9 m wide every 12 m
    float slot = inside(fract(a / 12.0 + 0.5) * 12.0, 5.55, 6.45, aa) * max(inside(b, 1.0, 4.4, ab), inside(b, 6.0, 10.5, ab));
    albedo = mix(albedo, ${v3('#3E4F5C')} * 0.8 + uHorizon * 0.05, slot);
    emissive += vec3(0.95, 0.9, 0.8) * slot * 0.3 * uNight;
  }
} else if (kd == ${GLAZE}) {
  // storefront / curtain wall: a along the wall, b height above the floor
  int t = int(w + 0.5);
  vec4 g4 = t == 0 ? vec4(0.3, 4.6, 1.6, 3.2) : t == 1 ? vec4(5.8, 11.0, 2.0, 8.4) : t == 4 ? vec4(0.2, 3.4, 1.8, 2.6)
          : t == 5 ? vec4(5.2, 6.25, 1.5, 9.0) : vec4(0.15, 3.0, 1.5, 2.4);
  float fx = (fract(a / g4.z) - 0.5) * g4.z;
  float mull = thin(g4.z * 0.5 - abs(fx), 0.04, aa);
  float rails = max(inside(b, g4.x - 0.05, g4.x + 0.07, ab), inside(b, g4.y - 0.1, g4.y + 0.05, ab));
  float trans = thin(abs(b - g4.w), 0.035, ab);
  float frame = clamp(max(max(mull, rails), trans), 0.0, 1.0);
  float wy = clamp((b - g4.x) / max(g4.y - g4.x, 0.1), 0.0, 1.0);
  vec3 g = base * (0.5 + 0.4 * wy) + uHorizon * (0.02 + 0.07 * wy);
  if (t == 2 || t == 3) g += uHorizon * 0.12 * wy;   // café storefront: reflective glass
  float bay = floor(a / g4.z);
  g = mix(g, WARM * 0.22, 0.08 + 0.08 * hash2(vec2(bay, w)));
  // the hall's diagonal steel braces behind the upper glass
  float brace = 0.0;
  if (t == 1) {
    float m = fract(a / 6.0) * 6.0, h = (b - 5.8) / 5.2 * 6.0;
    brace = max(thin(abs(m - h) * 0.65, 0.07, aa), thin(abs(m - (6.0 - h)) * 0.65, 0.07, aa));
    g = mix(g, BRACE, brace);
  }
  // shop window graphics: Dunkin' orange and pink bands, Jimmy John's red band
  float stripe = inside(b, 2.45, 2.72, ab);
  if (t == 2) g = mix(g, mix(ORANGE, PINK, step(2.6, b)), stripe * 0.9);
  if (t == 3) g = mix(g, RED, stripe * 0.9);
  albedo = mix(g, FRAME_L, frame);
  float lit = t <= 1 ? 1.0 : step(0.25, hash2(vec2(bay, w + 3.0)));
  vec3 inner = t <= 1 ? vec3(0.95, 0.9, 0.8) : WARM;
  float glow = t <= 1 ? 0.30 + 0.06 * hash2(vec2(bay, 9.0)) : 0.38 + 0.25 * hash2(vec2(bay, 9.0));
  emissive += inner * (1.0 - frame) * glow * lit * (0.04 + 0.96 * uNight) * (1.0 - brace);
  if (t == 2 || t == 3) emissive += (t == 2 ? ORANGE : RED) * stripe * 0.6 * uNight;
} else if (kd == ${SIGN}) {
  vec3 bg = SBG[int(row)], fg = SFG[int(row)];
  albedo = mix(bg, fg, sg.r);
  emissive += (fg * sg.r * 0.9 + bg * (1.0 - sg.r) * (row > 0.5 ? 0.25 : 0.0)) * uNight;
} else if (kd == ${SOFFIT}) {
  // ribbed metal deck underside, round downlights every 3 m
  float rb = grid(vWorld.x + vWorld.z * 0.1, 0.3, 0.02, max(fwidth(vWorld.x), 1e-4));
  vec2 cc = (fract(vWorld.xz / 3.0) - 0.5) * 3.0;
  float r = length(cc);
  float disc = 1.0 - smoothstep(0.1, 0.13, r);
  albedo = base * (1.0 - 0.12 * rb);
  albedo = mix(albedo, vec3(0.5), disc);
  emissive += vec3(1.0, 0.85, 0.62) * (disc * 1.3 + 0.12 * exp(-r * 2.0)) * uNight;
} else if (kd == ${BRICK}) {
  float course = floor(b / 0.2);
  float u = a / 0.4 + 0.5 * mod(course, 2.0);
  float mort = max(grid(b, 0.2, 0.012, ab), grid(u * 0.4, 0.4, 0.012, aa));
  vec3 c = base * (0.86 + 0.26 * hash2(vec2(floor(u), course)));
  albedo = mix(c, MORT, mort * 0.55 * (1.0 - clamp(aa * 6.0, 0.0, 1.0)));
} else if (kd == ${LAMP}) {
  albedo = base;
  emissive += WARM * (0.08 + 1.6 * uNight);
} else if (kd == ${PANEL}) {
  float j = max(grid(a, 1.2, 0.012, aa), grid(b, 1.5, 0.012, ab));
  albedo = base * (0.95 + 0.08 * vnoise(vec2(a, b) * 0.5)) * (1.0 - 0.25 * j);
} else {
  // aluminium fins: a touch brighter toward the tops
  albedo = base * (0.88 + 0.14 * clamp(b / 14.0, 0.0, 1.0));
}
`,
  });
}
