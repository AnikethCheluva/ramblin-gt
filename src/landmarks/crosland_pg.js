// Crosland Tower (1968, renewed 2019) and the S. Price Gilbert Memorial Library (1953, renewed 2020), with the glass
// bridge between them, the passage and stair under it, and the south plaza. Research: research/crosland_pg.md.
// - Crosland: a 3 x 3 grid of 10.3 m bays with recessed joints and projecting arms (plus-shaped plan), the cross and
//   the NW bay one storey taller than the other corners, a brick penthouse. South: white louvre screens on white
//   posts that rise into "goalpost" terrace frames over the SW and SE roofs; green glass returns. North: curtain wall.
//   East and west: blind 1968 brick with one slit window per arm and a frieze of slots under the parapet. Glazed
//   ground storey in a cast-stone frame, "CROSLAND TOWER" over the plaza and Bobby Dodd Way doors.
// - Price Gilbert: the north glass box in a pale picture frame cantilevered over a recessed Grove storey; brick ends;
//   south: brick with six framed window bays, a long canopy with a railing and a thin overhanging roof slab.
// - Bridge: two glazed storeys over an open deck level, LED lines at night; under it a passage at plaza level and a
//   two-flight stair down to the Grove. Plaza: paving with brick bands draped on the ground, granite drum seats, black
//   lanterns, planting beds, and the grand stair down to the Skiles Walkway with terraced planters beside it. North
//   of Price Gilbert: a dark gravel bed out to the Grove walkway.
// Everything is one merged mesh with one material: brick coursing, louvres, mullions, spandrels, paving and the night
// light are painted in the fragment shader from a per-vertex surface kind. Built in a local frame (s east, t south)
// rotated 0.67 degrees to the OSM footprints, centred on Crosland.

export const meta = {
  key: 'crosland_pg',
  name: 'Crosland Tower and Price Gilbert Library',
  osmIds: ['r3178620', 'r3178630'],
  anchor: [178, 42],
  facts: [
    'Price Gilbert opened 1953; Crosland Tower added 1968',
    'Library Next renewal by BNIM with Praxis3, 2019-2020',
    'Named for Dorothy M. Crosland, library director 1953-71',
    'White sunshade louvres screen Crosland\'s south face',
  ],
};

// Surface kinds painted by the shader.
const K = { PLAIN: 0, BRICK: 1, LOUVRE: 2, CURTAIN: 3, GREEN: 4, JOINT: 5, BASE: 6, PGN: 7, PGS: 8, BRIDGE: 9, PAVE: 10, CONC: 11, SIGN: 12, ROOF: 13, BED: 14, VENT: 15 };
// Local frame: s east, t south, origin at Crosland's centre, turned 0.67 degrees like the footprints.
const ROT = (0.67 * Math.PI) / 180, CA = Math.cos(ROT), SA = Math.sin(ROT), OX = 200.4, OZ = 51.25;
// Crosland plan: band A is the full footprint, band B the cross plus the NW bay (one storey taller).
const RA = [-17.15, -17.15, -6.85, -17.15, -6.85, -16.45, -5.15, -16.45, -5.15, -19.65, 5.15, -19.65, 5.15, -16.45, 6.85, -16.45,
  6.85, -17.15, 17.15, -17.15, 17.15, -6.85, 16.45, -6.85, 16.45, -5.15, 19.65, -5.15, 19.65, 5.15, 16.45, 5.15, 16.45, 6.85,
  17.15, 6.85, 17.15, 17.15, 6.85, 17.15, 6.85, 16.45, 5.15, 16.45, 5.15, 19.65, -5.15, 19.65, -5.15, 16.45, -6.85, 16.45,
  -6.85, 17.15, -17.15, 17.15, -17.15, 6.85, -16.45, 6.85, -16.45, 5.15, -19.65, 5.15, -19.65, -5.15, -16.45, -5.15, -16.45, -6.85,
  -17.15, -6.85];
const RB = [-17.15, -17.15, -6.85, -17.15, -6.85, -16.45, -5.15, -16.45, -5.15, -19.65, 5.15, -19.65, 5.15, -5.15, 19.65, -5.15,
  19.65, 5.15, 5.15, 5.15, 5.15, 19.65, -5.15, 19.65, -5.15, 5.15, -19.65, 5.15, -19.65, -5.15, -16.45, -5.15, -16.45, -6.85,
  -17.15, -6.85];
const NE = [5.15, -16.45, 6.85, -16.45, 6.85, -17.15, 17.15, -17.15, 17.15, -6.85, 16.45, -6.85, 16.45, -5.15, 5.15, -5.15];
const SE = [16.45, 5.15, 16.45, 6.85, 17.15, 6.85, 17.15, 17.15, 6.85, 17.15, 6.85, 16.45, 5.15, 16.45, 5.15, 5.15];
const SW = [-5.15, 16.45, -6.85, 16.45, -6.85, 17.15, -17.15, 17.15, -17.15, 6.85, -16.45, 6.85, -16.45, 5.15, -5.15, 5.15];
// Heights above the plaza (level 1 of both buildings). Crosland floors 4.2 m.
const FL = 4.2, CR = 25.2, MR = 29.4, PAR = 0.9, PH = 36.2, FRAME = CR + 5.5;
const TOPC = CR + PAR, TOPM = MR + PAR;
// Price Gilbert: west, east, north, south faces; north frame bands; roof.
const PW = -84.3, PE = -29.75, PN = -33.6, PS = -1.45;
const SOF = -0.6, B1 = 0.4, M0 = 7.15, M1 = 7.75, T0 = 14.85, T1 = 16.0, PROOF = 15.75;
// The plaza drape (two rectangles) and the passage deck under the bridge.
const PLAZA = [-29.75, -16.0, -17.15, -16.0, -17.15, -6.85, -16.45, -6.85, -16.45, -5.15, -19.65, -5.15, -19.65, 5.15,
  -16.45, 5.15, -16.45, 6.85, -17.15, 6.85, -17.15, 26.5, -64.5, 26.5, -64.5, -1.45, -29.75, -1.45];
const PASS = [-29.75, -16.0, -17.15, -16.0, -17.15, -6.85, -16.45, -6.85, -16.45, -5.15, -19.65, -5.15, -19.65, -1.45, -29.75, -1.45];
const rect = (s0, s1, t0, t1) => [s0, t0, s1, t0, s1, t1, s0, t1];

const STONE = '#E2DACB', PGC = '#E6E1D7', WHITE = '#D3D8DC', BRICK_C = '#9A6650', BRICK_P = '#A06A54', COPE = '#DCD8CF';

export async function build(ctx) {
  const { THREE, look } = ctx;
  const wx = (s, t) => OX + s * CA - t * SA, wz = (s, t) => OZ + s * SA + t * CA;
  const hL = (s, t) => ctx.heightAt(wx(s, t), wz(s, t));
  const W = (r) => { const o = new Float32Array(r.length); for (let i = 0; i < r.length; i += 2) { o[i] = wx(r[i], r[i + 1]); o[i + 1] = wz(r[i], r[i + 1]); } return o; };
  const span = (s0, s1, t0, t1, f, h = hL) => { let m = f === Math.max ? -Infinity : Infinity; for (let s = s0; s <= s1 + 1e-6; s += 2.5) for (let t = t0; t <= t1 + 1e-6; t += 2.5) m = f(m, h(s, t)); return m; };

  // Plaza level: the passage deck sits just over the highest ground in it; both buildings' level 1 is here.
  const LP = Math.min(14.2, Math.max(12.8, Math.max(span(-29.5, -17.5, -15.5, -1.5, Math.max), span(-29.5, -20, -1.5, 3, Math.max)) + 0.12));
  const Y = (h) => LP + h;
  // Paving height: draped on the ground, except a 1:12 ramp that meets the passage deck (LP) across the passage mouth.
  const pz = (s, t, lift) => Math.max(hL(s, t) + lift, s > -30 && t > -1.5 && t < 12 ? LP - 0.08 * Math.max(0, t + 1.45) : -Infinity);
  const YBc = span(-19.6, 19.6, -19.6, 19.6, Math.min) - 1.2;   // wall bottoms below grade
  const YBp = span(PW, PE, PN, PS, Math.min) - 1.2;

  // ------------------------------------------------------------------ vertex writer (one merged mesh)
  const B = { p: [], n: [], c: [], a: [], q: [], i: [], nv: 0 };
  let col = [255, 255, 255], kind = K.PLAIN, prm = [0, 0, 0, 0];
  const style = (k, hex, q = [0, 0, 0, 0]) => {
    kind = k; col = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16));
    prm = q.map((x) => Math.round(Math.max(0, Math.min(1, x)) * 255));
  };
  // Vertex at local (s, y, t) with a local normal; u, v, L feed the shader (along-wall metres, height above the plaza,
  // pattern length).
  function vx(s, y, t, ns, ny, nt, u, v, L) {
    B.p.push(wx(s, t), y, wz(s, t)); B.n.push(ns * CA - nt * SA, ny, ns * SA + nt * CA); B.c.push(col[0], col[1], col[2]);
    B.a.push(u, v, L, kind); B.q.push(prm[0], prm[1], prm[2], prm[3]);
    return B.nv++;
  }
  // Triangle wound so its face normal agrees with the first vertex's normal.
  function tri(a, b, c) {
    const P = B.p, N = B.n, ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, wx2 = P[c * 3] - ax, wy = P[c * 3 + 1] - ay, wz2 = P[c * 3 + 2] - az;
    const d = (uy * wz2 - uz * wy) * N[a * 3] + (uz * wx2 - ux * wz2) * N[a * 3 + 1] + (ux * wy - uy * wx2) * N[a * 3 + 2];
    if (d < 0) B.i.push(a, c, b); else B.i.push(a, b, c);
  }
  // Planar quad (local corners [s, y, t] in order), normal (Newell) turned toward `hint`. uv: optional [u, v] per corner.
  function quad(pts, hint, uv, L = 0) {
    let nx = 0, ny = 0, nz = 0;
    for (let k = 0; k < 4; k++) {
      const p = pts[k], q = pts[(k + 1) % 4];
      nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const v = pts.map((p, k) => vx(p[0], p[1], p[2], nx, ny, nz, uv ? uv[k][0] : p[0], uv ? uv[k][1] : p[1] - LP, L));
    tri(v[0], v[1], v[2]); tri(v[0], v[2], v[3]);
  }
  // Vertical wall a -> b (ring order: outward normal (dt, -ds)); bottoms ya0 / yb0, tops ya1 / yb1 (world y).
  function wall(as, at, bs, bt, ya0, yb0, ya1, yb1, u0 = 0, Lt = 0) {
    const ds = bs - as, dt = bt - at, len = Math.hypot(ds, dt);
    if (len < 0.01) return;
    const ns = dt / len, nt = -ds / len, L = Lt || len;
    const a = vx(as, ya0, at, ns, 0, nt, u0, ya0 - LP, L), b = vx(bs, yb0, bt, ns, 0, nt, u0 + len, yb0 - LP, L);
    const c = vx(bs, yb1, bt, ns, 0, nt, u0 + len, yb1 - LP, L), d = vx(as, ya1, at, ns, 0, nt, u0, ya1 - LP, L);
    tri(a, b, c); tri(a, c, d);
  }
  const wallY = (as, at, bs, bt, y0, y1, u0, Lt) => wall(as, at, bs, bt, y0, y0, y1, y1, u0, Lt);
  // Horizontal polygon (flat local ring); u, v = s, t.
  function hpoly(r, y, up = true) {
    const pts = [];
    for (let i = 0; i < r.length; i += 2) pts.push(new THREE.Vector2(r[i], r[i + 1]));
    const ny = up ? 1 : -1, base = B.nv;
    for (const p of pts) vx(p.x, y, p.y, 0, ny, 0, p.x, p.y, 0);
    for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) tri(base + t[0], base + t[1], base + t[2]);
  }
  const hq = (s0, s1, t0, t1, y, up = true) => hpoly(rect(s0, s1, t0, t1), y, up);
  // Axis-aligned box; faces chosen by letters: N (-t), E (+s), S (+t), W (-s), T (top), B (bottom).
  function blk(s0, s1, t0, t1, y0, y1, f = 'NESWT') {
    if (f.includes('N')) wallY(s0, t0, s1, t0, y0, y1);
    if (f.includes('E')) wallY(s1, t0, s1, t1, y0, y1);
    if (f.includes('S')) wallY(s1, t1, s0, t1, y0, y1);
    if (f.includes('W')) wallY(s0, t1, s0, t0, y0, y1);
    if (f.includes('T')) hq(s0, s1, t0, t1, y1, true);
    if (f.includes('B')) hq(s0, s1, t0, t1, y0, false);
  }
  // Box along a segment a -> b (local [s, y, t]): width w across (horizontal), height h.
  function beam(a, b, w, h) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]);
    d[0] /= l; d[1] /= l; d[2] /= l;
    let cs = -d[2], ct = d[0], cl = Math.hypot(cs, ct);
    if (cl < 1e-4) { cs = 1; ct = 0; cl = 1; }
    cs /= cl; ct /= cl;
    let up = [-ct * d[1], ct * d[0] - cs * d[2], cs * d[1]];
    if (up[1] < 0) up = up.map((x) => -x);
    const P = (p, sc, su) => [p[0] + cs * sc * w * 0.5 + up[0] * su * h * 0.5, p[1] + up[1] * su * h * 0.5, p[2] + ct * sc * w * 0.5 + up[2] * su * h * 0.5];
    quad([P(a, -1, 1), P(b, -1, 1), P(b, 1, 1), P(a, 1, 1)], up);
    quad([P(a, -1, -1), P(b, -1, -1), P(b, 1, -1), P(a, 1, -1)], up.map((x) => -x));
    quad([P(a, 1, -1), P(b, 1, -1), P(b, 1, 1), P(a, 1, 1)], [cs, 0, ct]);
    quad([P(a, -1, -1), P(b, -1, -1), P(b, -1, 1), P(a, -1, 1)], [-cs, 0, -ct]);
  }
  // Upright cylinder (flat facets), optional top cap.
  function cyl(s, t, r, y0, y1, sides, top = true) {
    const ring = [];
    for (let k = 0; k < sides; k++) { const a = (k / sides) * Math.PI * 2; ring.push(s + Math.cos(a) * r, t + Math.sin(a) * r); }
    for (let k = 0; k < sides; k++) { const j = (k + 1) % sides; wallY(ring[k * 2], ring[k * 2 + 1], ring[j * 2], ring[j * 2 + 1], y0, y1); }
    if (top) hpoly(ring, y1, true);
  }
  // Ring inset by a distance per edge (0 keeps the edge), for parapets.
  function inset(r, d) {
    const n = r.length / 2, o = [];
    const inw = (i) => { const j = (i + 1) % n, ds = r[j * 2] - r[i * 2], dt = r[j * 2 + 1] - r[i * 2 + 1], l = Math.hypot(ds, dt); return [-dt / l, ds / l]; };
    for (let i = 0; i < n; i++) {
      const h = (i + n - 1) % n, [as, at] = inw(h), [bs, bt] = inw(i), det = as * bt - at * bs;
      if (Math.abs(det) < 1e-6) { o.push(r[i * 2] + bs * d[i], r[i * 2 + 1] + bt * d[i]); continue; }
      o.push(r[i * 2] + (d[h] * bt - at * d[i]) / det, r[i * 2 + 1] + (as * d[i] - d[h] * bs) / det);
    }
    return o;
  }
  // Flat roof inside a parapet: membrane on the inset ring, inner parapet faces and copings on the edges not skipped.
  function roofPar(r, yRoof, yTop, skip, roofHex, innerHex, copeHex) {
    const n = r.length / 2, ir = inset(r, Array.from({ length: n }, (_, i) => (skip.includes(i) ? 0 : 0.3)));
    style(K.ROOF, roofHex, [0, 0.4, 0, 0]); hpoly(ir, yRoof);
    for (let i = 0; i < n; i++) {
      if (skip.includes(i)) continue;
      const j = (i + 1) % n;
      style(K.PLAIN, innerHex); wallY(ir[j * 2], ir[j * 2 + 1], ir[i * 2], ir[i * 2 + 1], yRoof, yTop);
      style(K.PLAIN, copeHex);
      quad([[r[i * 2], yTop, r[i * 2 + 1]], [r[j * 2], yTop, r[j * 2 + 1]], [ir[j * 2], yTop, ir[j * 2 + 1]], [ir[i * 2], yTop, ir[i * 2 + 1]]], [0, 1, 0]);
    }
  }
  // Paving or gravel draped on the ground (vertices every ~2.5 m, lifted clear of the ground's path decals).
  // `walk` adds flat walkable tops 3 cm under the lowest point of each piece: pieces flat within 3 cm (each top then
  // stands >= 6 cm over the ground under it, so player.js steps onto it and NPCs, which climb 10 cm, are not
  // walled), and strips varying 5 cm at most where the paving stands clear of the ground (the ramp). Bumpy ground
  // is left to walk on, as before.
  let nPave = 0;
  function drape(s0, s1, t0, t1, lift, walk = false) {
    const ns = Math.max(1, Math.ceil((s1 - s0) / 2.5)), nt = Math.max(1, Math.ceil((t1 - t0) / 2.5)), base = B.nv, H = [];
    for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) {
      const s = s0 + ((s1 - s0) * i) / ns, t = t0 + ((t1 - t0) * j) / nt;
      H.push(pz(s, t, lift));
      vx(s, H[H.length - 1], t, 0, 1, 0, s, t, 0);
    }
    for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) {
      const a = base + j * (ns + 1) + i, b = a + 1, c = a + ns + 1, d = c + 1;
      tri(a, c, b); tri(b, c, d);
    }
    if (!walk) return;
    // Height of the drawn surface at cell coordinates (x, y): the two triangles of cell (floor x, floor y).
    const at = (x, y) => {
      const i = Math.min(ns - 1, Math.floor(x)), j = Math.min(nt - 1, Math.floor(y)), fs = x - i, ft = y - j, k = j * (ns + 1) + i;
      const a = H[k], b = H[k + 1], c = H[k + ns + 1], d = H[k + ns + 2];
      return fs + ft <= 1 ? a + fs * (b - a) + ft * (c - a) : d + (1 - fs) * (c - d) + (1 - ft) * (b - d);
    };
    const S = (x) => s0 + ((s1 - s0) * x) / ns, T = (y) => t0 + ((t1 - t0) * y) / nt, cs = (s1 - s0) / ns, ct = (t1 - t0) / nt;
    // Halve a piece across its slope until it is flat (ramp: 5 cm); a bumpy piece under 1.2 m (ramp: 0.3 m) is
    // dropped. The plaza and apron get ~680 colliders covering ~70 % of the paving.
    const piece = (x0, x1, y0, y1) => {
      let lo = Infinity, hi = -Infinity, up = false;
      for (let p = 0; p <= 4; p++) for (let q = 0; q <= 4; q++) {
        const x = x0 + ((x1 - x0) * p) / 4, y = y0 + ((y1 - y0) * q) / 4, h = at(x, y);
        lo = Math.min(lo, h); hi = Math.max(hi, h); up = up || h > hL(S(x), T(y)) + lift + 0.03;
      }
      const ws = (x1 - x0) * cs, wt = (y1 - y0) * ct, min = up ? 0.3 : 1.2, small = ws < min && wt < min;
      if (hi - lo <= (up ? 0.05 : 0.03) || (up && small)) { solid(rect(S(x0), S(x1), T(y0), T(y1)), lo - 0.03, lo - 1, `pave${nPave++}`); return; }
      if (small) return;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      if (wt < min || (ws >= min && Math.abs(at(x1, cy) - at(x0, cy)) > Math.abs(at(cx, y1) - at(cx, y0)))) { piece(x0, cx, y0, y1); piece(cx, x1, y0, y1); } else { piece(x0, x1, y0, cy); piece(x0, x1, cy, y1); }
    };
    piece(0, ns, 0, nt);
  }
  // Curb face along a drape edge a -> b (outward normal (dt, -ds)), same vertex spacing as drape().
  function skirt(as, at, bs, bt, lift, n = Math.max(1, Math.ceil(Math.hypot(bs - as, bt - at) / 2.5))) {
    for (let k = 0; k < n; k++) {
      const s0 = as + ((bs - as) * k) / n, t0 = at + ((bt - at) * k) / n, s1 = as + ((bs - as) * (k + 1)) / n, t1 = at + ((bt - at) * (k + 1)) / n;
      const h0 = hL(s0, t0), h1 = hL(s1, t1);
      wall(s0, t0, s1, t1, h0 - 0.25, h1 - 0.25, h0 + lift, h1 + lift);
    }
  }
  // Panel with lettering from the sign texture (row 0 CROSLAND TOWER, row 1 PRICE GILBERT LIBRARY), facing n.
  function sign(cs, ct, ns, nt, w, y0, y1, row, hex) {
    const es = nt * 0.5 * w, et = -ns * 0.5 * w;   // the viewer's right
    style(K.SIGN, hex);
    quad([[cs - es, y0, ct - et], [cs + es, y0, ct + et], [cs + es, y1, ct + et], [cs - es, y1, ct - et]], [ns, 0, nt], [[0, 0], [1, 0], [1, 1], [0, 1]], row);
  }
  // Black campus lantern on a post.
  function lamp(s, t, y) {
    style(K.PLAIN, '#1E2124');
    cyl(s, t, 0.11, y, y + 0.5, 8, false);
    cyl(s, t, 0.065, y + 0.5, y + 3.75, 8, false);
    cyl(s, t, 0.13, y + 3.75, y + 3.85, 8, false);
    style(K.PLAIN, '#D9CFBD', [1, 0, 0, 0]);
    cyl(s, t, 0.2, y + 3.85, y + 4.3, 8, false);
    style(K.PLAIN, '#1E2124');
    cyl(s, t, 0.25, y + 4.3, y + 4.42, 8, true);
  }

  const C = ctx.collide, id = (s) => `crosland_pg:${s}`;
  const solid = (r, top, bottom, name, walkable = true) => C.addPolygon(W(r), { top, bottom, id: id(name), walkable });

  // ------------------------------------------------------------------ Crosland Tower
  const cur = (sd) => [K.CURTAIN, '#3E4F5C', [0, sd, 0, 0]];
  const lou = (sd) => [K.LOUVRE, WHITE, [0, sd, 0, 0]];
  const grn = (sd) => [K.GREEN, '#29434A', [0, sd, 0, 0]];
  const jnt = (strip, sd) => [K.JOINT, '#4B5058', [strip, sd, 0, 0]];
  const brk = (sd, slit = -1, top = TOPM) => [K.BRICK, BRICK_C, [slit >= 0 ? 1 : 0, sd, Math.max(0, slit), top / 40]];
  // Per edge of RA: [wall top, upper surface, glazed base top (or none), entrance door position along the edge].
  const FACES = [
    [TOPM, cur(0.05), FL], [TOPM, jnt(0, 0.1)], [TOPM, jnt(1, 0.15)], [TOPM, cur(0.2), FL], [TOPM, cur(0.25), FL],
    [TOPM, cur(0.3), FL], [TOPC, jnt(1, 0.35)], [TOPC, jnt(0, 0.4)], [TOPC, cur(0.45), FL], [TOPC, brk(0.5, -1, TOPC), 0],
    [TOPC, jnt(0, 0.55)], [TOPC, jnt(1, 0.6)], [TOPM, brk(0.65)], [TOPM, brk(0.7, 8.8 / 10.3)], [TOPM, brk(0.75)],
    [TOPC, jnt(1, 0.8)], [TOPC, jnt(0, 0.85)], [TOPC, brk(0.9, -1, TOPC), 0.2, 6.65], [TOPC, lou(0.95), FL],
    [TOPC, grn(0.02)], [TOPC, grn(0.07)], [TOPM, grn(0.12)], [TOPM, lou(0.17), FL], [TOPM, grn(0.22)], [TOPC, grn(0.27)],
    [TOPC, grn(0.32)], [TOPC, lou(0.37), FL], [TOPC, brk(0.42, -1, TOPC), 3.6, 7.65], [TOPC, jnt(0, 0.47)], [TOPC, jnt(1, 0.52)],
    [TOPM, brk(0.57)], [TOPM, brk(0.62, 1.5 / 10.3)], [TOPM, brk(0.67)], [TOPM, jnt(1, 0.72)], [TOPM, jnt(0, 0.77)],
    [CR, brk(0.82, -1, CR), FL],
  ];
  const edge = (i) => {
    const n = RA.length / 2, j = (i + 1) % n, as = RA[i * 2], at = RA[i * 2 + 1], bs = RA[j * 2], bt = RA[j * 2 + 1];
    const len = Math.hypot(bs - as, bt - at), es = (bs - as) / len, et = (bt - at) / len;
    return { as, at, bs, bt, len, es, et, ns: et, nt: -es };
  };
  FACES.forEach(([top, st, baseTop, doorU], i) => {
    const { as, at, bs, bt, len, es, et, ns, nt } = edge(i);
    if (baseTop === undefined) { style(...st); wallY(as, at, bs, bt, YBc, Y(top)); return; }
    // Upper facade, then the glazed base: cast-stone fascia and end piers, glass recessed 0.4 m.
    const yT = Y(baseTop), yF = Y(baseTop - 0.8), r = 0.4, P = Math.min(0.7, len * 0.2);
    style(...st); wallY(as, at, bs, bt, yT, Y(top), 0, len);
    style(K.PLAIN, STONE);
    wallY(as, at, bs, bt, yF, yT);
    quad([[as, yF, at], [bs, yF, bt], [bs - ns * r, yF, bt - nt * r], [as - ns * r, yF, at - nt * r]], [0, -1, 0]);
    const ps = as + es * P, pt = at + et * P, qs = bs - es * P, qt = bt - et * P;
    wallY(as, at, ps, pt, YBc, yF); wallY(qs, qt, bs, bt, YBc, yF);
    wallY(ps, pt, ps - ns * r, pt - nt * r, YBc, yF); wallY(qs - ns * r, qt - nt * r, qs, qt, YBc, yF);
    const gl = len - 2 * P;
    const dfl = doorU ? Math.min(0, hL(as + es * doorU + ns * 2, at + et * doorU + nt * 2) + 0.12 - LP) : 0;
    style(K.BASE, '#2E3A44', [0, i / 36, doorU ? (doorU - P) / gl : 0, -dfl / 8]);
    wallY(ps - ns * r, pt - nt * r, qs - ns * r, qt - nt * r, YBc, yF, 0, gl);
  });
  // Upper walls of the cross over the lower corner roofs, and the NW bay's glass top storey.
  for (const [a, b, c, d, st] of [[5.15, -16.45, 5.15, -5.15, cur(0.11)], [5.15, -5.15, 16.45, -5.15, brk(0.21)],
    [16.45, 5.15, 5.15, 5.15, brk(0.31)], [5.15, 5.15, 5.15, 16.45, grn(0.41)], [-5.15, 16.45, -5.15, 5.15, grn(0.51)],
    [-5.15, 5.15, -16.45, 5.15, brk(0.61)]]) { style(...st); wallY(a, b, c, d, Y(CR) - 0.1, Y(TOPM)); }
  style(...cur(0.87)); wallY(-17.15, -6.85, -17.15, -17.15, Y(CR), Y(TOPM));
  // Roofs: the cross (main roof), the three lower corners, the brick penthouse with its louvre vent.
  roofPar(RB, Y(MR), Y(TOPM), [], '#D0CEC7', '#BDB7AD', COPE);
  for (const r of [NE, SE, SW]) roofPar(r, Y(CR), Y(TOPC), [6, 7], '#D0CEC7', '#BDB7AD', COPE);
  style(K.BRICK, BRICK_C, [0, 0.93, 0, 0]); blk(-8.2, 8.2, -8.2, 8.2, Y(MR) - 0.1, Y(PH), 'NESW');
  style(K.PLAIN, COPE); blk(-8.3, 8.3, -8.3, 8.3, Y(PH), Y(PH + 0.15), 'NESWT');
  style(K.VENT, '#8E9499'); quad([[-2.6, Y(MR + 1.2), 8.23], [-6.6, Y(MR + 1.2), 8.23], [-6.6, Y(MR + 5.0), 8.23], [-2.6, Y(MR + 5.0), 8.23]], [0, 0, 1]);
  style(K.PLAIN, '#A7A9A8'); blk(2.4, 5.6, -6.2, -3.4, Y(PH + 0.15), Y(PH + 1.4), 'NESWT');
  // White louvre posts on the south faces; over the SW and SE roofs they rise into the terrace "goalpost" frames.
  style(K.PLAIN, WHITE);
  for (const [fi, yTop, frame] of [[18, Y(FRAME), true], [22, Y(TOPM + 0.8), false], [26, Y(FRAME), true]]) {
    const { as, at, len, es, et, ns, nt } = edge(fi);
    const at_ = (u, o) => [as + es * u + ns * o, at + et * u + nt * o];
    const mids = [];
    for (let k = 0; k <= 4; k++) {
      const uc = Math.min(len - 0.15, Math.max(0.15, (k * len) / 4)), [p0s, p0t] = at_(uc - 0.15, 0), [p1s, p1t] = at_(uc + 0.15, 0);
      const [q0s, q0t] = at_(uc - 0.15, 0.4), [q1s, q1t] = at_(uc + 0.15, 0.4);
      wallY(q0s, q0t, q1s, q1t, Y(FL), yTop); wallY(p0s, p0t, q0s, q0t, Y(FL), yTop); wallY(q1s, q1t, p1s, p1t, Y(FL), yTop);
      wallY(p1s, p1t, p0s, p0t, Y(TOPC) - 0.05, yTop);
      quad([[p0s, yTop, p0t], [p1s, yTop, p1t], [q1s, yTop, q1t], [q0s, yTop, q0t]], [0, 1, 0]);
      mids.push(at_(uc, 0.2));
    }
    if (!frame) continue;
    const [a0s, a0t] = at_(0, 0.2), [a1s, a1t] = at_(len, 0.2), back = 6.5, yb = Y(CR + 1.95);
    beam([a0s, yTop - 0.2, a0t], [a1s, yTop - 0.2, a1t], 0.4, 0.4);
    beam([a0s - ns * back, yb, a0t - nt * back], [a1s - ns * back, yb, a1t - nt * back], 0.25, 0.3);
    for (const [ms, mt] of mids) {
      beam([ms, yTop - 0.3, mt], [ms - ns * back, yb, mt - nt * back], 0.22, 0.3);
      blk(ms - ns * back - 0.12, ms - ns * back + 0.12, mt - nt * back - 0.12, mt - nt * back + 0.12, Y(CR), yb, 'NESW');
    }
  }
  // "CROSLAND TOWER" over the plaza doors (SW bay, west face) and the Bobby Dodd Way doors (SE bay, east face).
  sign(-17.18, 9.5, -1, 0, 5.6, Y(2.88), Y(3.56), 0, STONE);
  style(K.PLAIN, STONE); blk(17.15, 18.15, 10.6, 16.4, Y(-0.65), Y(0.25), 'NESTB');   // canopy band over the doors
  sign(18.18, 13.5, 1, 0, 5.6, Y(-0.55), Y(0.15), 0, STONE);

  // ------------------------------------------------------------------ Price Gilbert
  style(K.BRICK, BRICK_P, [0, 0.13, 0, 0]);
  wallY(PW, PS, PW, PN, YBp, Y(T1));
  wallY(PE, PN, PE, PS, YBp, Y(T1));
  // Grove storey: brick end piers, glass recessed 2.5 m under the cantilevered frame, the entrance at the east end.
  wallY(PW, PN, PW + 0.6, PN, YBp, Y(SOF)); wallY(PE - 0.6, PN, PE, PN, YBp, Y(SOF));
  wallY(PW + 0.6, PN, PW + 0.6, PN + 2.5, YBp, Y(SOF)); wallY(PE - 0.6, PN + 2.5, PE - 0.6, PN, YBp, Y(SOF));
  const pgDoorS = -33.85, pgFloor = Math.min(-2.0, hL(pgDoorS, PN + 1) - LP), pgGl = PE - PW - 1.2;
  style(K.BASE, '#2E3A44', [1, 0.21, (pgDoorS - PW - 0.6) / pgGl, -pgFloor / 8]);
  wallY(PW + 0.6, PN + 2.5, PE - 0.6, PN + 2.5, YBp, Y(SOF), 0, pgGl);
  style(K.PLAIN, '#EEEBE4'); hq(PW + 0.6, PE - 0.6, PN, PN + 2.5, Y(SOF), false);
  sign(pgDoorS, PN + 2.46, 0, -1, 6.2, Y(pgFloor + 2.5), Y(Math.min(SOF - 0.08, pgFloor + 3.25)), 1, PGC);
  // The pale picture frame: bottom, middle and top bands and end jambs, the glass box set 0.25 m behind.
  style(K.PLAIN, PGC);
  wallY(PW, PN, PE, PN, Y(SOF), Y(B1));
  wallY(PW, PN, PW + 0.7, PN, Y(B1), Y(T0)); wallY(PE - 0.7, PN, PE, PN, Y(B1), Y(T0));
  wallY(PW + 0.7, PN, PE - 0.7, PN, Y(M0), Y(M1));
  wallY(PW, PN, PE, PN, Y(T0), Y(T1));
  hq(PW + 0.7, PE - 0.7, PN, PN + 0.25, Y(B1)); hq(PW + 0.7, PE - 0.7, PN, PN + 0.25, Y(M0), false);
  hq(PW + 0.7, PE - 0.7, PN, PN + 0.25, Y(M1)); hq(PW + 0.7, PE - 0.7, PN, PN + 0.25, Y(T0), false);
  wallY(PW + 0.7, PN, PW + 0.7, PN + 0.25, Y(B1), Y(T0)); wallY(PE - 0.7, PN + 0.25, PE - 0.7, PN, Y(B1), Y(T0));
  style(K.PGN, '#3E4F5C', [0, 0.3, 0, 0]);
  wallY(PW + 0.7, PN + 0.25, PE - 0.7, PN + 0.25, Y(B1), Y(T0), 0, PE - PW - 1.4);
  // South: from the east end brick 4.02 m, window bay 4.4 m (pale fins, two rows of windows), six bays.
  const fins = [];
  for (let k = 0; k < 13; k++) {
    const u0 = Math.floor(k / 2) * 8.42 + (k % 2 ? 4.02 : 0), s0 = PE - u0, s1 = s0 - (k % 2 ? 4.4 : 4.02);
    style(K.BRICK, BRICK_P, [0, 0.4 + k * 0.02, 0, 0]);
    if (k % 2 === 0) { wallY(s0, PS, s1, PS, YBp, Y(15.1)); continue; }
    const bay = (k - 1) / 2;
    // Over the plaza the lower glass and the doors run down to the paving (3 cm under its lowest point at the bay).
    const g = s1 > -64.5 ? Math.min(0, Math.min(pz(s0, PS, 0.12), pz(s1, PS, 0.12), pz((s0 + s1) / 2, PS, 0.12)) - 0.03 - LP) : 0;
    wallY(s0, PS, s1, PS, YBp, Y(g)); wallY(s0, PS, s1, PS, Y(7.1), Y(7.9));
    style(K.PGS, '#5A6168', [bay === 0 ? 1 : 0, 0.13 * bay + 0.05, 0, 0]);
    wallY(s0 - 0.3, PS, s1 + 0.3, PS, Y(g), Y(7.1), 0, 3.8); wallY(s0 - 0.3, PS, s1 + 0.3, PS, Y(7.9), Y(15.1), 0, 3.8);
    style(K.PLAIN, '#D8D9D8');
    for (const [a, b] of [[s0 - 0.3, s0], [s1, s1 + 0.3]]) { blk(a, b, PS, PS + 0.25, YBp, Y(15.1), 'ESW'); fins.push([a, b]); }
    if (bay === 0) sign((s0 + s1) / 2, PS + 0.05, 0, 1, 3.7, Y(3.5), Y(4.12), 1, PGC);
  }
  // The canopy with its railing, the overhanging roof slab, the roof and the penthouse.
  style(K.PLAIN, PGC); blk(PW, PE, PS, PS + 1.8, Y(7.1), Y(7.9), 'ESWT');
  style(K.PLAIN, '#D2CEC5'); hq(PW, PE, PS, PS + 1.8, Y(7.1), false);
  style(K.PLAIN, '#A9AEB1');
  beam([PW + 0.1, Y(8.95), PS + 1.7], [PE - 0.1, Y(8.95), PS + 1.7], 0.06, 0.06);
  for (let s = PW + 0.1; s <= PE - 0.05; s += (PE - PW - 0.2) / 15) blk(s - 0.025, s + 0.025, PS + 1.675, PS + 1.725, Y(7.9), Y(8.92), 'NESW');
  style(K.PLAIN, PGC); blk(PW - 0.5, PE + 0.5, PS, PS + 1.5, Y(15.1), Y(15.8), 'ESW');
  style(K.PLAIN, '#EEEBE4'); hq(PW - 0.5, PE + 0.5, PS, PS + 1.5, Y(15.1), false);
  style(K.ROOF, '#DAD7CF', [0, 0.7, 0, 0]); hq(PW - 0.5, PE + 0.5, PS, PS + 1.5, Y(15.8));
  roofPar(rect(PW, PE, PN, PS), Y(PROOF), Y(T1), [2], '#DAD7CF', '#C9C2B6', PGC);
  style(K.BRICK, BRICK_P, [0, 0.8, 0, 0]); blk(-70.3, -42.3, -26, -9, Y(PROOF) - 0.1, Y(20.5), 'NESW');
  style(K.ROOF, '#C9C6BE', [0, 0.55, 0, 0]); hq(-70.3, -42.3, -26, -9, Y(20.5));
  style(K.VENT, '#8E9499');
  quad([[-48.5, Y(16.6), -8.97], [-64.1, Y(16.6), -8.97], [-64.1, Y(19.6), -8.97], [-48.5, Y(19.6), -8.97]], [0, 0, 1]);
  quad([[-64.1, Y(16.6), -26.03], [-48.5, Y(16.6), -26.03], [-48.5, Y(19.6), -26.03], [-64.1, Y(19.6), -26.03]], [0, 0, -1]);

  // ------------------------------------------------------------------ the glass bridge
  // Levels above the plaza: deck slab, open walkway with railings, then the two glazed storeys.
  const b0 = -30.0, b1 = -16.4, bn = -14.6, bs = -5.3, BD0 = 3.5, BD1 = 4.0, BG0 = 6.3, BG1 = 6.8, BG2 = 13.1, BG3 = 13.6;
  style(K.PLAIN, '#4A4E52'); blk(b0, b1, bn, bs, Y(BD0), Y(BD1), 'NSB');
  style(K.CONC, '#7D8083'); hq(b0, b1, bn, bs, Y(BD1));
  style(K.PLAIN, '#2C2F33');
  for (const t of [bn + 0.08, bs - 0.08]) {
    beam([b0, Y(BD1 + 1.1), t], [b1, Y(BD1 + 1.1), t], 0.06, 0.06); beam([b0, Y(BD1 + 0.55), t], [b1, Y(BD1 + 0.55), t], 0.04, 0.04);
    for (let s = -29.6; s <= -17.0; s += 1.575) blk(s - 0.03, s + 0.03, t - 0.03, t + 0.03, Y(BD1), Y(BD1 + 1.07), 'NESW');
    for (const s of [-29.55, -23.45, -17.35]) blk(s - 0.12, s + 0.12, t - 0.12, t + 0.12, Y(BD1), Y(BG0), 'NESW');
  }
  blk(b0, b1, bn, bs, Y(BG0), Y(BG1), 'NSB');
  hq(b0, b1, bn, bn + 0.12, Y(BG1)); hq(b0, b1, bs - 0.12, bs, Y(BG1));
  blk(b0, b1, bn, bs, Y(BG2), Y(BG3), 'NS');
  hq(b0, b1, bn, bn + 0.12, Y(BG2), false); hq(b0, b1, bs - 0.12, bs, Y(BG2), false);
  style(K.ROOF, '#5B5F62', [0, 0.2, 0, 0]); hq(b0, b1, bn, bs, Y(BG3));
  style(K.BRIDGE, '#44566F', [0, 0.5, 0, 0]);
  wallY(b0, bn + 0.12, b1, bn + 0.12, Y(BG1), Y(BG2), 0, b1 - b0);
  wallY(b1, bs - 0.12, b0, bs - 0.12, Y(BG1), Y(BG2), 0, b1 - b0);

  // ------------------------------------------------------------------ passage and stair down to the Grove
  style(K.PAVE, '#C7C3BA'); hpoly(PASS, LP);
  style(K.CONC, '#B8B3A9');
  wallY(-29.75, -16.0, -17.15, -16.0, YBc, LP);
  for (let s = -29.75; s < -19.66; s += 2.5) {
    const s1 = Math.min(-19.65, s + 2.5), h0 = pz(s1, -1.45, 0.12), h1 = pz(s, -1.45, 0.12);
    wall(s1, -1.45, s, -1.45, Math.min(h0, LP) - 0.1, Math.min(h1, LP) - 0.1, LP, LP);
  }
  const yBot = Math.max(hL(-28.5, -26.6), hL(-25.7, -26.6), hL(-22.5, -26.6)) + 0.04;
  const R = (LP - yBot) / 24, rs = [-16.0];
  for (let i = 1; i <= 23; i++) rs.push(rs[i - 1] - (i === 12 ? 2.2 : 0.36));
  style(K.CONC, '#BDB8AE');
  for (let i = 1; i <= 23; i++) {
    const y = LP - i * R;
    blk(-29.75, -21.6, rs[i], rs[i - 1], yBot - 0.6, y, 'NT');
    solid(rect(-29.75, -21.6, rs[i], rs[i - 1]), y, yBot - 1.5, `step${i}`);
  }
  // Nosing line: top, end of flight 1, the landing, the foot. Cheek wall on the east side, handrails.
  const A = [-16.0, LP], Bp = [rs[11], LP - 11 * R], B2 = [rs[11], LP - 12 * R], Cp = [rs[12], LP - 12 * R], D = [rs[23], LP - 23 * R];
  style(K.CONC, '#B8B3A9');
  for (const [p, q] of [[A, Bp], [B2, Cp], [Cp, D]]) {
    wall(-21.35, q[0], -21.35, p[0], yBot - 1, yBot - 1, q[1] + 0.15, p[1] + 0.15);
    wall(-21.6, p[0], -21.6, q[0], yBot - 1, yBot - 1, p[1] + 0.15, q[1] + 0.15);
    quad([[-21.6, p[1] + 0.15, p[0]], [-21.35, p[1] + 0.15, p[0]], [-21.35, q[1] + 0.15, q[0]], [-21.6, q[1] + 0.15, q[0]]], [0, 1, 0]);
  }
  wallY(-21.6, D[0], -21.35, D[0], yBot - 1, D[1] + 0.15);
  style(K.PLAIN, '#2E3236');
  for (const s of [-29.62, -25.7, -21.475]) {
    for (const [p, q] of [[A, Bp], [B2, Cp], [Cp, D]]) beam([s, p[1] + 0.9, p[0]], [s, q[1] + 0.9, q[0]], 0.05, 0.05);
    if (s < -29) continue;
    const base = s > -22 ? 0.15 : 0;
    for (const [t, y] of [A, [(A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2], Bp, Cp, [(Cp[0] + D[0]) / 2, (Cp[1] + D[1]) / 2], D]) {
      blk(s - 0.03, s + 0.03, t - 0.03, t + 0.03, y + base - 0.02, y + 0.88, 'NESW');
    }
  }
  // Railing on the retaining wall between the stair and Crosland.
  beam([-21.35, LP + 1.05, -16.05], [-17.2, LP + 1.05, -16.05], 0.05, 0.05);
  beam([-21.35, LP + 0.55, -16.05], [-17.2, LP + 0.55, -16.05], 0.035, 0.035);
  for (let s = -21.3; s <= -17.2; s += 1.36) blk(s - 0.03, s + 0.03, -16.08, -16.02, LP, LP + 1.03, 'NESW');
  lamp(-20.2, -27.4, hL(-20.2, -27.4) + 0.1);
  lamp(-18.3, -15.2, LP);
  // Mulch and shrubs on the low terrace between the stair and Crosland's north-west corner.
  style(K.BED, '#5E4A34', [0.6, 0.7, 0, 0]);
  drape(-21.3, -17.4, -28.5, -16.2, 0.1);
  style(K.CONC, '#8F8C86');
  skirt(-21.3, -28.5, -17.4, -28.5, 0.1);

  // ------------------------------------------------------------------ the plaza
  style(K.PAVE, '#C7C3BA');
  // Main field, the strip by the SW bay, and the paved apron south of the plaza west of Cherry St (A2, vertices
  // aligned with the main field's so the edges meet).
  const A2E = -64.5 + (44.85 / 18) * 13, A3W = -64.5 + (44.85 / 18) * 3;
  drape(-64.5, -19.65, -1.45, 26.5, 0.12, true);
  drape(-19.65, -17.15, 5.15, 17.15, 0.12, true);
  drape(-19.65, -17.15, 17.15, 26.5, 0.12, true);
  drape(-64.5, A2E, 26.5, 31.0, 0.12, true);
  drape(A3W, A2E, 31.0, 43.0, 0.12);   // steep (OSM has steps across it): walked on the ground
  style(K.CONC, '#B9B5AC');
  skirt(-64.5, 26.5, -64.5, -1.45, 0.12);
  skirt(-64.5, 31.0, -64.5, 26.5, 0.12);
  skirt(A3W, 31.0, -64.5, 31.0, 0.12, 3);
  skirt(A3W, 43.0, A3W, 31.0, 0.12);
  skirt(A2E, 43.0, A3W, 43.0, 0.12);
  skirt(A2E, 26.5, A2E, 43.0, 0.12);
  skirt(-19.65, 26.5, A2E, 26.5, 0.12, 5);
  skirt(-17.15, 26.5, -19.65, 26.5, 0.12);
  skirt(-17.15, 17.15, -17.15, 26.5, 0.12);
  // Planting beds along Crosland's west face.
  for (const [s0, s1, t0, t1, d] of [[-19.4, -17.15, 12.4, 16.9, 0.7], [-21.9, -19.65, -1.0, 4.6, 0.55]]) {
    const g = span(s0, s1, t0, t1, Math.max, (s, t) => pz(s, t, 0.12));
    style(K.CONC, '#BAB5AB'); blk(s0, s1, t0, t1, g - 0.6, g + 0.4, 'NSW');
    style(K.BED, '#5E4A34', [d, 0.5, 0, 0]); hq(s0 + 0.15, s1, t0 + 0.15, t1 - 0.15, g + 0.36);
    style(K.CONC, '#BAB5AB');
    hq(s0, s1, t0, t0 + 0.15, g + 0.4); hq(s0, s1, t1 - 0.15, t1, g + 0.4); hq(s0, s0 + 0.15, t0 + 0.15, t1 - 0.15, g + 0.4);
    solid(rect(s0, s1, t0, t1), g + 0.4, g - 1, `bed${t0}`);
  }
  // Granite drum seats and lanterns.
  const DRUMS = [[-26.8, 8.2], [-29.4, 11.4], [-25.9, 14.2], [-31.3, 15.6], [-28.1, 18.6], [-33.9, 9.6], [-36.2, 13.1], [-24.4, 21.4], [-38.6, 17.2]];
  style(K.CONC, '#A4A39E');
  DRUMS.forEach(([s, t], k) => {
    const g = pz(s, t, 0.1);
    cyl(s, t, 0.5, g - 0.2, g + 0.45, 12, true);
    C.addCircle(wx(s, t), wz(s, t), 0.5, { top: g + 0.45, bottom: g - 1, id: id(`seat${k}`) }, 12);
  });
  const LAMPS = [[-21.6, 24.8], [-36.0, 24.8], [-50.5, 24.8], [-63.2, 24.8], [-41.0, 2.4], [-59.0, 2.4], [-22.6, 0.4]];
  for (const [s, t] of LAMPS) {
    const g = pz(s, t, 0.12);
    lamp(s, t, g);
    C.addCircle(wx(s, t), wz(s, t), 0.13, { top: g + 4.4, bottom: g - 1, id: id(`lamp${s}`), walkable: false }, 8);
  }
  for (const [s, t] of [[-20.2, -27.4]]) C.addCircle(wx(s, t), wz(s, t), 0.13, { top: hL(s, t) + 4.4, bottom: hL(s, t) - 1, id: id('lampstair'), walkable: false }, 8);

  // ------------------------------------------------------------------ the grand stair west to the Skiles Walkway
  const G0 = 17.0, G1 = 29.0;
  const gHi = (s) => Math.max(hL(s, G0 + 0.3), hL(s, (G0 + G1) / 2), hL(s, G1 - 0.3));
  const gLo = (s) => Math.min(hL(s, G0 + 0.3), hL(s, (G0 + G1) / 2), hL(s, G1 - 0.3));
  const runs = [];
  let gy = Math.max(gHi(-64.5), gHi(-64.9)) + 0.12, gs = -64.5, flat = 0;
  for (let k = 0; k < 90 && gs > -95; k++) {
    const s1 = gs - 0.42, want = Math.max(gHi(s1), gHi(gs)) + 0.12;
    const y = gy - 0.15 >= want ? gy - 0.15 : Math.max(gy, want);
    flat = y === gy ? flat + 1 : 0;
    if (gs < -82 && flat > 3) break;
    if (runs.length && runs[runs.length - 1][2] === y) runs[runs.length - 1][0] = s1; else runs.push([s1, gs, y]);
    gy = y; gs = s1;
  }
  // Bottom treads: keep stepping down until the walkway's centre line is within 0.3 m (the cross slope buries their high ends).
  for (let k = 0; k < 12 && gy - hL(gs - 0.42, (G0 + G1) / 2) > 0.3; k++) { runs.push([gs - 0.42, gs, gy - 0.15]); gy -= 0.15; gs -= 0.42; }
  runs.forEach(([s0, s1, y], k) => {
    const lo = Math.min(gLo(s0), gLo(s1)) - 0.6, nextY = k + 1 < runs.length ? runs[k + 1][2] : lo;
    style(K.CONC, '#C2BDB3'); blk(s0, s1, G0, G1, lo, y, 'WT');
    solid(rect(s0, s1, G0, G1), y, lo - 1, `gstair${k}`);
    style(K.CONC, '#B3AEA4');
    blk(s0, s1, G0 - 0.3, G0, lo, y + 0.5, 'NST'); blk(s0, s1, G1, G1 + 0.3, lo, y + 0.5, 'NST');
    wallY(s0, G0, s0, G0 - 0.3, Math.max(nextY + 0.5, lo), y + 0.5); wallY(s0, G1 + 0.3, s0, G1, Math.max(nextY + 0.5, lo), y + 0.5);
    // Central steel handrail, a post every 4th run (drawn only: the OSM steps line is 0.65 m south of it).
    style(K.PLAIN, '#2E3236');
    if (k + 1 < runs.length) beam([s1, y + 0.9, 23.0], [runs[k + 1][1], runs[k + 1][2] + 0.9, 23.0], 0.05, 0.05);
    if (k % 4 === 0) blk(s1 - 0.03, s1 + 0.03, 22.97, 23.03, y, y + 0.9, 'NESW');
  });
  const gEnd = runs.length ? runs[runs.length - 1][0] : -64.5;
  // Terraced planters between the stair and Price Gilbert: level beds behind concrete retaining walls, shrubs on top.
  // Edges 3 cm off the stair cheek (t 16.7) and the plaza skirt (s -64.5) so no faces are coplanar.
  const TR = [-79.0, -75.4, -71.8, -68.2, -64.47];
  for (let k = 0; k < 4; k++) {
    const s0 = TR[k], s1 = TR[k + 1], g = span(s0, s1, -0.9, 16.67, Math.max) + 0.45, lo = span(s0, s1, -0.9, 16.67, Math.min) - 0.4;
    style(K.CONC, '#BAB5AB'); blk(s0, s1, -0.9, 16.67, lo, g, k === 3 ? 'NESW' : 'NSW');
    style(K.BED, '#5E4A34', [0.8, 0.45 + k * 0.07, 0, 0]); hq(s0, s1, -0.9, 16.67, g);
    style(K.BED, '#3F5A2E', [1, 0.6 + k * 0.05, 0, 0]); blk(s0 + 0.5, s1 - 0.5, -0.4, 16.17, g, g + 0.9, 'NESWT');   // shrubs
    solid(rect(s0, s1, -0.9, 16.67), g, lo - 1, `terrace${k}`);
  }

  // ------------------------------------------------------------------ the gravel bed along Price Gilbert's north face
  // It reaches north to about t -46 and east to the Grove walkway; a paved strip runs under the cantilever.
  const GV = -46.0;
  style(K.BED, '#4A4D52', [0, 0.3, 0, 0]);
  drape(PW + 0.6, PE - 0.6, GV, PN - 1.6, 0.1);
  style(K.CONC, '#C4C0B7');
  drape(PW + 0.6, PE - 0.6, PN - 1.6, PN + 2.5, 0.12);
  style(K.CONC, '#8F8C86');
  skirt(PW + 0.6, PN, PW + 0.6, GV, 0.12);
  skirt(PW + 0.6, GV, PE - 0.6, GV, 0.1);
  skirt(PE - 0.6, GV, PE - 0.6, PN, 0.12);

  // ------------------------------------------------------------------ mesh
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(B.c), 3, true));
  geo.setAttribute('aW', new THREE.Float32BufferAttribute(B.a, 4));
  geo.setAttribute('aP', new THREE.BufferAttribute(new Uint8Array(B.q), 4, true));
  geo.setIndex(B.nv > 65535 ? new THREE.Uint32BufferAttribute(B.i, 1) : new THREE.Uint16BufferAttribute(B.i, 1));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, facadeMaterial(THREE, look));
  mesh.matrixAutoUpdate = false;
  mesh.name = 'crosland_pg:body';
  ctx.castShadow(mesh);
  const group = new THREE.Group();
  group.name = 'landmark:crosland_pg';
  group.add(mesh);

  // ------------------------------------------------------------------ collision (ids prefixed with the key)
  solid(RA, Y(CR), YBc - 2, 'crosland');
  solid(RB, Y(MR), Y(CR) - 0.2, 'crosland-cross');
  solid(rect(-8.2, 8.2, -8.2, 8.2), Y(PH), Y(MR) - 0.2, 'crosland-penthouse');
  solid(rect(PW, PE, PN + 2.5, PS), Y(PROOF), YBp - 2, 'pg');
  solid(rect(PW, PW + 0.6, PN, PN + 2.5), Y(SOF), YBp - 2, 'pg-pier-w');
  solid(rect(PE - 0.6, PE, PN, PN + 2.5), Y(SOF), YBp - 2, 'pg-pier-e');
  solid(rect(PW, PE, PN, PN + 2.5), Y(PROOF), Y(SOF), 'pg-frame');
  solid(rect(PW, PE, PS, PS + 1.8), Y(7.9), Y(7.1), 'pg-canopy');
  solid(rect(PW - 0.5, PE + 0.5, PS, PS + 1.5), Y(15.8), Y(15.1), 'pg-slab');
  solid(rect(-70.3, -42.3, -26, -9), Y(20.5), Y(PROOF) - 0.2, 'pg-penthouse');
  fins.forEach(([a, b], k) => solid(rect(a, b, PS, PS + 0.25), Y(15.1), YBp - 1, `pg-fin${k}`, false));
  solid(rect(-29.75, -17.15, bn, bs), Y(BG3), Y(BD0), 'bridge');
  solid(PASS, LP, LP - 3, 'passage');
  solid(rect(-21.6, -21.35, rs[23], -16.0), LP + 1.0, yBot - 1.5, 'stair-cheek', false);
  solid(rect(-21.35, -17.15, -16.1, -15.95), LP + 1.05, LP - 0.3, 'passage-rail', false);

  // Trees keep off the plaza, the passage and stair, the grand stair and the gravel bed.
  ctx.treeless.push(W(PLAZA), W(rect(-64.5, A2E, 26.5, 31.0)), W(rect(A3W, A2E, 31.0, 43.0)), W(rect(-29.75, -17.15, -28.5, -16.0)), W(rect(gEnd - 1, -64.5, G0 - 0.6, G1 + 0.6)), W(rect(-79.0, -64.47, -0.9, 16.67)),
    W(rect(PW + 0.6, PE - 0.6, GV, PN)));
  return group;
}

// ---------------------------------------------------------------------- lettering for the entrance signs
// Dark capitals (generic system sans) on a transparent strip; the shader puts them on the panel colour.
function signTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.textBaseline = 'middle';
  const font = (f) => `600 ${f}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  ['CROSLAND TOWER', 'PRICE GILBERT LIBRARY'].forEach((word, row) => {
    const sp = 0.2;
    const width = (f) => { g.font = font(f); let w = 0; for (const ch of word) w += g.measureText(ch).width; return w + sp * f * (word.length - 1); };
    const f = Math.min(74, (100 * 960) / width(100));
    let x = 512 - width(f) / 2;
    g.font = font(f);
    for (const ch of word) { g.fillText(ch, x, row * 128 + 66); x += g.measureText(ch).width + sp * f; }
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------------- the material
function facadeMaterial(THREE, look) {
  const u = (hex) => ({ value: look.linV(hex) });
  return look.litMaterial({
    vertexColors: true,
    uniforms: {
      uSign: { value: signTexture(THREE) },
      uMortar: u('#CFC9BE'), uWhite: u(WHITE), uLGlass: u('#2E3A44'), uCurG: u('#3E4F5C'), uSpand: u('#2F3B47'),
      uMull: u('#3A3F44'), uGreen: u('#29434A'), uPGSG: u('#5A6168'), uBrG: u('#44566F'), uBrF: u('#2A2C2E'),
      uBand: u('#9C5B45'), uInk: u('#2B2D2F'), uLeaf: u('#3F5A2E'), uWood: u('#8A6440'), uSlit: u('#4F5B57'),
    },
    vertexPars: /* glsl */ `
attribute vec4 aW; attribute vec4 aP;
varying vec4 vW; varying vec4 vP;`,
    vertexMain: /* glsl */ `
vColor = pow(vColor, vec3(2.2));
vW = aW; vP = aP;`,
    fragmentPars: /* glsl */ `
varying vec4 vW; varying vec4 vP;
uniform sampler2D uSign;
uniform vec3 uMortar, uWhite, uLGlass, uCurG, uSpand, uMull, uGreen, uPGSG, uBrG, uBrF, uBand, uInk, uLeaf, uWood, uSlit;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float lines(float x, float p, float hw, float aa) { return thin(abs(fract(x / p + 0.5) - 0.5) * p, hw, aa); }
vec3 skyRefl(vec3 R, vec3 nn) {
  vec3 rf = reflect(R, nn);
  return mix(uHorizon, uSkyMid, clamp(rf.y * 1.6 + 0.15, 0.0, 1.0));
}`,
    fragmentMain: /* glsl */ `
int kind = int(vW.w + 0.5);
float u = vW.x, v = vW.y, L = max(vW.z, 0.05);
float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4);
vec3 n0 = n;
vec3 R = normalize(vWorld - uCamPos);
float rN = max(-dot(R, n0), 0.04);
float fres = 0.18 + 0.6 * pow(1.0 - rN, 4.0);
vec3 refl = skyRefl(R, n0);
vec3 wc = vec3(1.0, 0.89, 0.74);                 // interior light, neutral warm (about 4000 K)
float glow = 0.0;
float seed = floor(vP.y * 255.0 + 0.5);

if (kind == 1) {
  // ---- brick: modular courses in running bond, per-brick tone, fading to the average far away
  vec3 c = vColor * (0.9 + 0.16 * fbm3(vec2(u * 0.35 + seed * 7.0, v * 0.22)));
  float cy = v / 0.0677, row = floor(cy);
  float cx = u / 0.2032 + 0.5 * mod(row, 2.0);
  vec3 bc = c * (0.84 + 0.3 * hash2(vec2(floor(cx), row + seed * 13.0)));
  float mort = max(thin(abs(fract(cy + 0.5) - 0.5) * 0.0677, 0.006, av), thin(abs(fract(cx + 0.5) - 0.5) * 0.2032, 0.006, au));
  bc = mix(bc, uMortar, mort * 0.8);
  c = mix(mix(c, uMortar, 0.1), bc, smoothstep(0.6, 2.0, 0.0677 / av));
  if (vP.x > 0.5) {
    // arm faces: a full-height slit window with grey-green spandrels, and recessed slots under the parapet
    float top = vP.w * 40.0, uc = vP.z * L;
    float slit = inside(u, uc - 0.5, uc + 0.5, au) * inside(v, -3.9, 25.0, av);
    float fl = floor(v / 4.2), fy = v - fl * 4.2;
    float spd = clamp(inside(fy, -0.1, 0.9, av) + inside(fy, 3.7, 4.3, av), 0.0, 1.0);
    vec3 g = mix(uCurG * 0.75, refl * 0.6, fres * 0.6);
    g = mix(g, uSlit * 0.8, spd);
    g = mix(g, uMull, thin(abs(abs(u - uc) - 0.47), 0.04, au));
    c = mix(c, g, slit);
    glow += slit * (1.0 - spd) * step(hash2b(vec2(fl, seed)), 0.8) * 0.8;
    float pp = L / 15.0, fu = u - floor(u / pp) * pp;
    float slot = inside(fu, 0.5 * pp - 0.15, 0.5 * pp + 0.15, au) * inside(v, top - 3.4, top - 1.2, av);
    c = mix(c, c * mix(0.42, 0.26, inside(v, top - 1.5, top - 1.2, av)), slot);
  }
  albedo = c;
} else if (kind == 2) {
  // ---- white louvre screen: horizontal blades over dark glass; more blade and more underside when seen from below
  float tanA = R.y / rN;
  float bf = clamp(0.45 + 0.42 * abs(tanA), 0.45, 0.86);
  float P = 0.36, fy = fract(v / P);
  float blade = inside(fy, 1.0 - bf, 1.0, av / P);
  float und = tanA > 0.0 ? 1.0 - smoothstep(0.0, 0.55, (fy - (1.0 - bf)) / bf) : 0.0;
  vec3 bc = uWhite * (1.0 - 0.24 * und);
  float fl = floor(v / 4.2), fv = v - fl * 4.2;
  vec3 gl = mix(uLGlass, refl * 0.5, fres * 0.4);
  gl = mix(gl, gl * 1.7 + 0.02, smoothstep(3.4, 4.0, fv) * 0.5);
  vec3 c = mix(gl, bc, blade);
  float rail = inside(fv, 0.0, 0.14, av);
  c = mix(c, uWhite * 0.95, rail);
  float fine = smoothstep(1.0, 3.0, P / av);
  albedo = mix(mix(gl, uWhite * (tanA > 0.0 ? 0.86 : 1.0), bf), c, fine);
  float lit = step(hash2b(vec2(floor(u / 2.575) + seed * 5.0, fl + 3.0)), 0.95);
  float vis = mix(0.21, inside(fv, 3.05, 3.95, av), fine);
  glow = (1.0 - rail) * (lit * mix(0.2, (1.0 - blade) * 0.3 + blade * 0.08, fine) + 0.7 * vis * step(hash2b(vec2(floor(u / 2.575) + seed, fl + 8.0)), 0.95));
} else if (kind == 3) {
  // ---- curtain wall: 1.5 m mullions, dark spandrel at every floor, lit ceilings and linear fixtures at night
  float nb = max(1.0, floor(L / 1.47 + 0.5)), pw = L / nb;
  float ci = floor(u / pw), fu = u - ci * pw;
  float fl = floor(v / 4.2), fv = v - fl * 4.2;
  float spd = inside(fv, -0.2, 0.75, av);
  float hv = hash2(vec2(ci + seed * 3.0, fl));
  vec3 inner = mix(vec3(0.05, 0.055, 0.06), vec3(0.22, 0.21, 0.19), smoothstep(3.0, 3.9, fv));
  vec3 gl = mix(uCurG * (0.85 + 0.25 * hv), inner, 0.35);
  gl = mix(gl, refl * 0.7, fres * 0.6);
  vec3 c = mix(gl, mix(uSpand, refl * 0.5, fres * 0.3), spd);
  float mul = max(thin(min(fu, pw - fu), 0.04, au), thin(abs(fv - 0.75), 0.03, av));
  c = mix(c, uMull, mul);
  float fine = smoothstep(1.0, 3.0, min(pw / au, 0.95 / av));
  albedo = mix(mix(mix(uCurG * 0.92, refl * 0.7, fres * 0.6), uSpand, 0.22), c, fine);
  float lit = step(hash2b(vec2(floor(ci / 4.0) + seed * 7.0, fl + 1.0)), 0.94);
  float fx = thin(abs(fv - 3.85), 0.05, av);
  float cl = smoothstep(2.6, 3.7, fv);   // the lit ceiling band at the top of each floor
  glow = mix(0.3, lit * (1.0 - spd) * (1.0 - mul) * (0.15 + 0.7 * cl) * (0.8 + 0.3 * hv) + fx * lit * 1.2, fine);
} else if (kind == 4) {
  // ---- dark green glass (south arm returns and joints)
  float nb = max(1.0, floor(L / 1.5 + 0.5)), pw = L / nb;
  float ci = floor(u / pw), fu = u - ci * pw;
  float fl = floor(v / 4.2), fv = v - fl * 4.2;
  vec3 c = uGreen * (0.85 + 0.3 * hash2(vec2(ci + seed * 3.0, fl + 9.0)));
  c = mix(c, refl * 0.6, fres * 0.55);
  float mul = max(thin(min(fu, pw - fu), 0.035, au), thin(min(fv, 4.2 - fv), 0.05, av));
  float sl = inside(fv, 0.0, 0.6, av);
  c = mix(mix(c, c * 0.6, sl), uMull * 0.8, mul);
  float fine = smoothstep(1.0, 3.0, min(pw / au, 4.2 / av));
  albedo = mix(mix(uGreen, refl * 0.6, fres * 0.55), c, fine);
  float lit = step(hash2b(vec2(ci + seed * 7.0, fl + 5.0)), 0.25);
  glow = mix(0.16, lit * (1.0 - mul) * (1.0 - sl) * (0.1 + 0.5 * smoothstep(2.6, 3.7, fv)), fine);   // lit ceiling band
} else if (kind == 5) {
  // ---- joints: grey metal panels, a thin glass strip in the wider slots
  vec3 c = vColor * (0.92 + 0.12 * vnoise(vec2(u * 2.0, v * 0.5)));
  c *= 1.0 - 0.3 * lines(v, 1.4, 0.012, av);
  float strip = vP.x > 0.5 ? inside(u, 0.5 * L - 0.2, 0.5 * L + 0.2, au) : 0.0;
  c = mix(c, mix(vec3(0.05, 0.06, 0.07), refl * 0.5, fres * 0.5), strip);
  albedo = c;
  glow = strip * 0.5 * step(hash2b(vec2(floor(v / 4.2), seed)), 0.7);
} else if (kind == 6) {
  // ---- ground-storey glazing: 1.6 m mullions, transoms, lit ceilings, entrance doors; x = Price Gilbert (amber)
  float pg = vP.x;
  float nb = max(1.0, floor(L / 1.6 + 0.5)), pw = L / nb;
  float ci = floor(u / pw), fu = u - ci * pw;
  float fl = floor(v / 4.2), fv = v - fl * 4.2;
  vec3 inner = mix(vec3(0.04, 0.042, 0.045), mix(vec3(0.24, 0.22, 0.2), uWood * 0.6, pg), smoothstep(3.2, 3.9, fv));
  vec3 c = mix(vColor * 0.8, inner, 0.5);
  c = mix(c, refl * 0.6, fres * 0.55);
  float mul = max(thin(min(fu, pw - fu), 0.045, au), max(thin(abs(fv - 2.8), 0.04, av), thin(min(fv, 4.2 - fv), 0.07, av)));
  float dc = vP.z * L, dfl = -vP.w * 8.0;
  float door = vP.z > 0.0 ? inside(u, dc - 1.8, dc + 1.8, au) * inside(v, dfl, dfl + 2.4, av) : 0.0;
  float dl = door * max(lines(u - dc, 0.9, 0.03, au), thin(abs(v - dfl - 1.05), 0.025, av));
  mul = max(mul * (1.0 - door), max(dl, door * thin(abs(v - dfl - 2.4), 0.05, av)));
  c = mix(c, uMull * 0.7, mul);
  float fine = smoothstep(1.0, 3.0, pw / au);
  albedo = mix(mix(vColor * 0.75, refl * 0.6, fres * 0.55), c, fine);
  wc = mix(wc, vec3(1.0, 0.68, 0.36), pg);
  glow = mix(0.62, (1.0 - mul) * (0.52 + 0.25 * hash2(vec2(ci, fl + seed))) + 0.35 * smoothstep(3.2, 3.9, fv), fine);
} else if (kind == 7) {
  // ---- Price Gilbert north glass: 2.1 m panes in pairs, two tiers, mezzanine at 42 %, wood ceilings, amber at night
  float nb = max(1.0, floor(L / 2.1 + 0.5)), pw = L / nb;
  float ci = floor(u / pw), fu = u - ci * pw;
  float tier = step(7.45, v);
  float t0 = mix(0.4, 7.75, tier), t1 = mix(7.15, 14.85, tier), th = t1 - t0;
  float fv = (v - t0) / th;
  float mez = inside(fv, 0.4, 0.46, av / th);
  float ceil1 = smoothstep(0.28, 0.4, fv) * (1.0 - step(0.4, fv));
  float ceil2 = smoothstep(0.84, 0.98, fv);
  vec3 inner = mix(vec3(0.12, 0.11, 0.1), uWood * 0.7, max(ceil1, ceil2));
  inner *= 0.85 + 0.3 * hash2(vec2(floor(ci / 2.0) + 21.0, tier * 2.0 + step(0.43, fv)));
  vec3 c = mix(uCurG * 0.8, inner, 0.62);
  c = mix(c, refl * 0.65, fres * 0.55);
  c = mix(c, vec3(0.07, 0.07, 0.075), mez);
  float mi = fu < 0.5 * pw ? ci : ci + 1.0;
  float mul = max(thin(min(fu, pw - fu), mod(mi, 2.0) < 0.5 ? 0.08 : 0.035, au), thin(abs(v - mix(t0, t1, 0.43)), 0.04, av));
  c = mix(c, uMull, mul);
  float fine = smoothstep(1.0, 3.0, pw / au);
  albedo = mix(mix(mix(uCurG * 0.8, vec3(0.15, 0.13, 0.11), 0.6), refl * 0.65, fres * 0.55), c, fine);
  wc = vec3(1.0, 0.76, 0.48);
  float lit = step(hash2b(vec2(floor(ci / 2.0) + 3.0, tier + 2.0 * step(0.43, fv))), 0.95);
  glow = mix(0.35, lit * (1.0 - mul) * (1.0 - mez) * (0.12 + 0.85 * max(ceil1, ceil2)), fine);
} else if (kind == 8) {
  // ---- Price Gilbert south windows: two panes, transoms, a lit interior; doors in the entrance bay (x)
  float pw = 0.5 * L, ci = step(pw, u), fu = u - ci * pw;
  float upper = step(7.5, v);
  float fv = v - mix(0.0, 7.9, upper), wh = mix(7.1, 7.2, upper);
  vec3 inner = mix(vec3(0.15, 0.14, 0.12), uWood * 0.55, smoothstep(wh - 1.1, wh - 0.3, fv));
  inner *= 0.8 + 0.4 * hash2(vec2(ci + seed * 5.0, floor(fv / 2.3) + upper * 7.0));
  vec3 c = mix(uPGSG, inner, 0.55);
  c = mix(c, refl * 0.75, 0.2 + fres * 0.5);
  float tr = upper > 0.5 ? max(thin(abs(fv - 2.0), 0.04, av), thin(abs(fv - 4.4), 0.05, av))
           : max(thin(abs(fv - (vP.x > 0.5 ? 2.6 : 3.9)), 0.045, av), max(thin(abs(fv - 6.3), 0.04, av), vP.x > 0.5 ? thin(abs(fv - 3.42), 0.04, av) : 0.0));
  float mul = max(thin(min(fu, pw - fu), 0.05, au), tr);
  float door = vP.x > 0.5 ? (1.0 - upper) * step(fv, 2.6) : 0.0;
  float dl = door * max(lines(u, 0.95, 0.03, au), thin(abs(fv - 1.05), 0.025, av));
  c = mix(c, uMull, max(mul, dl));
  float fine = smoothstep(1.0, 3.0, pw / au);
  albedo = mix(mix(mix(uPGSG, vec3(0.13, 0.12, 0.1), 0.5), refl * 0.6, fres * 0.5), c, fine);
  wc = vec3(1.0, 0.68, 0.36);
  glow = (1.0 - mul) * step(hash2b(vec2(seed, upper + 4.0)), 0.85) * 0.75;
} else if (kind == 9) {
  // ---- bridge glass: 1.25 m mullions, the floor band between the storeys, vertical LED lines at night
  float nb = max(1.0, floor(L / 1.25 + 0.5)), pw = L / nb;
  float ci = floor(u / pw), fu = u - ci * pw;
  float band = inside(v, 9.95, 10.15, av);
  // Glazed on both sides: the sky shows through, darker toward the floor slabs.
  float slab = smoothstep(9.3, 9.9, v) * (1.0 - step(9.95, v)) + smoothstep(12.45, 13.05, v);
  vec3 thru = mix(uBrG, uHorizon * 0.9, 0.5);
  vec3 c = mix(thru, vec3(0.06, 0.06, 0.065), 0.22 + 0.45 * slab);
  c = mix(c, refl * 0.7, fres * 0.5);
  float mul = max(thin(min(fu, pw - fu), 0.05, au), max(thin(abs(v - 8.9), 0.03, av), thin(abs(v - 12.1), 0.03, av)));
  c = mix(c, uBrF, max(mul, band));
  float led = lines(u - 0.5 * pw, 2.0 * pw, 0.03, au) * (1.0 - band);
  float fine = smoothstep(1.0, 3.0, pw / au);
  albedo = mix(mix(mix(thru, vec3(0.06, 0.06, 0.065), 0.35), refl * 0.7, fres * 0.5), c, fine);
  wc = vec3(1.0, 0.9, 0.74);
  float cb = inside(v, 8.6, 9.3, av) + inside(v, 11.8, 12.45, av);   // lit ceilings of the two storeys
  glow = mix(0.4, (1.0 - mul) * (1.0 - band) * (0.2 + 0.7 * cb) + led * 1.5, fine);
} else if (kind == 10) {
  // ---- plaza paving: 1.8 m concrete panels, brick bands on a 12 m grid (u, v = local s, t)
  float aa = max(au, av);
  vec3 c = vColor * (0.9 + 0.12 * hash2(floor(vec2(u, v) / 1.8) + 40.0)) * (0.88 + 0.16 * fbm3(vec2(u, v) * 0.15));
  c *= 1.0 - 0.35 * max(lines(u, 1.8, 0.008, au), lines(v, 1.8, 0.008, av));
  vec2 bq = abs(fract((vec2(u, v) - vec2(-23.0, 2.0)) / 12.0 + 0.5) - 0.5) * 12.0;
  float bS = inside(bq.x, -1.0, 0.275, au), bT = inside(bq.y, -1.0, 0.275, av);
  vec2 bp = bS > bT ? vec2(v, u) : vec2(u, v);
  float br = floor(bp.y / 0.1), bx = bp.x / 0.2 + 0.5 * mod(br, 2.0);
  vec3 bc = uBand * (0.85 + 0.3 * hash2(vec2(floor(bx), br) + 77.0));
  bc = mix(bc, uMortar * 0.8, 0.7 * max(lines(bp.x, 0.2, 0.006, aa), lines(bp.y, 0.1, 0.006, aa)));
  bc = mix(uBand * 0.95, bc, smoothstep(0.5, 1.5, 0.1 / aa));
  albedo = mix(c, bc, max(bS, bT));
} else if (kind == 11) {
  // ---- concrete and granite
  albedo = vColor * (0.88 + 0.16 * fbm3(vWorld.xz * 0.6 + vWorld.y * 0.8));
} else if (kind == 12) {
  // ---- sign panel: lettering from the canvas strip (row in vW.z)
  vec2 st = vec2(u, (1.0 - vW.z) * 0.5 + v * 0.5);
  float a = textureLod(uSign, st, log2(max(max(au * 1024.0, av * 128.0), 1.0))).a;
  albedo = mix(vColor * (0.95 + 0.05 * vnoise(vWorld.xz * 3.0)), uInk, smoothstep(0.25, 0.75, a));
} else if (kind == 13) {
  // ---- roof membrane with seams and stains
  vec2 p = vWorld.xz;
  albedo = vColor * (0.86 + 0.2 * fbm3(p * 0.09 + seed)) * (1.0 - 0.08 * lines(p.x, 3.0, 0.03, max(fwidth(p.x), 1e-4)));
} else if (kind == 14) {
  // ---- gravel (x = 0) or mulch with shrubs (x = shrub cover)
  vec2 p = vWorld.xz;
  vec3 c = vColor * (0.8 + 0.35 * hash2(floor(p * 6.0))) * (0.85 + 0.25 * fbm3(p * 0.8));
  float sh = vP.x > 0.0 ? smoothstep(0.5, 0.56, fbm3(p * 0.9 + 11.0) + 0.3 * vP.x - 0.12) : 0.0;
  albedo = mix(c, uLeaf * (0.7 + 0.5 * vnoise(p * 4.0)) * (0.8 + 0.3 * fbm3(p * 2.0)), sh);
  shadeK *= mix(1.0, 0.85, sh);
} else if (kind == 15) {
  // ---- grey louvre vent
  albedo = vColor * (0.95 - 0.35 * lines(v, 0.12, 0.02, av));
} else {
  // ---- painted metal, stone and concrete; x lights it (lanterns)
  albedo = vColor * (0.94 + 0.1 * vnoise(vWorld.xz * 0.7 + vWorld.y * 0.5));
  emissive += vec3(1.0, 0.74, 0.42) * vP.x * 1.6 * uNight;
}
emissive += wc * glow * uNight;
`,
  });
}
