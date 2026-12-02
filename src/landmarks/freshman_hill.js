// Freshman Hill: Bobby Dodd Way from Techwood Dr up to Cherry St, and the buildings that line it. See
// research/freshman_hill.md. The slope itself is the street (left to the ground pass and the Cake Race); this file
// builds what stands on it: Old Civil Engineering (three steep coped gables over a brick terrace with a pierced
// parapet), the Stephen C. Hall Building (lettered gable, stone entrance pavilion, patio with a stacked-stone wall),
// Daniel Lab (gable and Tudor portal), OIT Engineering, D. M. Smith (twin west gables, oriels, the "1923" dormer),
// the 1961 slab halls at the foot (Field, Hopkins, Hanson, Matheson, Perry: brick, concrete eyebrows, overhanging
// roof slabs, glazed ground floors), Glenn and Towers (1947, purple-grey slate) with their glass connector, and the
// Collegiate Gothic freshman halls to the south (Cloudman, Harris, Harrison, Howell, Brown, Smith). Plus the mapped
// stair flights, the low brick walls along the foot of the hill and the halls' name lettering.
// Two meshes, one material: walls, windows, brick, slate, glass and night glow are painted in the shader from a
// per-vertex kind; the second mesh is the cut-out lettering (canvas atlas, system font).

export const meta = {
  key: 'freshman_hill',
  name: 'Freshman Hill',
  osmIds: [
    'w42706678', 'w42706679', 'w179212361', 'w42706681', 'w42830677', 'w42706769', 'w42706770', 'w42706772',
    'r3249306', 'r3249307', 'w42706760', 'w42706762', 'w454804208', 'w42706752', 'w42706743', 'w42706759',
    'w42706750', 'w42706740', 'w42706741',
  ],
  anchor: [300, 82],
  keepNames: true,
  showName: true,
  facts: [
    'Bobby Dodd Way climbs 9 % between Fowler St and Cherry St',
    'Named for the freshman halls at its foot, like Glenn and Towers (1947)',
    "The Model A that became the Ramblin' Wreck was spotted outside Towers Hall",
    'D. M. Smith at the top opened in 1923 as the Carnegie Physics Building',
  ],
};

const PLAIN = 0, GOTH = 1, SLATE = 2, SLAB = 3, STONE = 4, GLASS = 5, GLYPH = 6, CONC = 7, SWALL = 9, PIERCE = 10;
const D2R = Math.PI / 180;
const SIGNS = ['STEPHEN C. HALL BUILDING', 'FIELD HALL', '711 TECHWOOD DR', 'GLENN HALL', 'MATHESON HALL', '1923', 'CLOUDMAN HALL', 'HARRIS'];

// Buildings. E eave and H top (m above the median ground under the outline), fh floor height, bay and wf window
// bay and width fraction, roof 'hip' (flat-topped hip at pitch p) or 'flat' (par parapet, ov slab overhang),
// v slate variegation. gab: cross gables [x, z near the wall, width, pitch, projection, window bay, coped].
const BRICK = '#9B4A35', BRICK2 = '#8F4431', SL = '#5F6266';
const BLD = [
  { id: 'w42706678', k: GOTH, E: 10.5, H: 15.5, fh: 3.6, bay: 3.0, wf: 0.5, roof: 'hip', p: 52, col: BRICK, rc: SL,
    gab: [[233.3, 64.2, 7.6, 56, 0.4, 2.6, 1], [246.4, 67.9, 9.0, 56, 0.6, 7.6, 1, -0.42], [260.0, 64.2, 8.0, 56, 0.4, 2.6, 1], [268.9, 49.0, 8.0, 56, 0.3, 2.6, 1]] },
  { id: 'w42706679', k: GOTH, E: 6.0, H: 11.5, fh: 4.6, bay: 3.4, wf: 0.56, roof: 'hip', p: 45, col: '#A0533A', rc: '#5E6468', v: 1,
    gab: [[303.5, 69.1, 9.0, 52, 0.6, 7.0, 1, 0.5], [289.6, 68.5, 4.6, 52, 1.4, 99, 1, 0, 4.4]] },
  { id: 'w179212361', k: GOTH, E: 12.4, H: 13, fh: 3.7, bay: 3.2, wf: 0.5, roof: 'flat', par: 0.9, col: '#94493A', rc: '#D9D8D3',
    gab: [[315.0, 96.8, 7.0, 55, 0.4, 3.4, 1]] },
  { id: 'w42706681', k: GOTH, E: 6.4, H: 9.5, fh: 3.2, bay: 2.8, wf: 0.42, roof: 'hip', p: 30, col: '#98503B', rc: '#55595E' },
  { id: 'w42830677', k: GOTH, E: 13.0, H: 17.5, fh: 3.4, bay: 3.0, wf: 0.5, roof: 'hip', p: 45, col: '#8E4A3A', rc: '#59616B',
    gab: [[186.7, 101.0, 9.0, 52, 0.35, 99, 1], [186.7, 123.2, 9.0, 52, 0.35, 99, 1]] },
  // 1961 East Campus slabs
  { id: 'w42706769', k: SLAB, E: 13.5, fh: 3.1, bay: 3.3, wf: 0.78, roof: 'flat', ov: 0.6, col: '#A9573E' },
  { id: 'w42706770', k: SLAB, E: 13.5, fh: 3.1, bay: 3.3, wf: 0.78, roof: 'flat', ov: 0.6, col: '#A55640' },
  { id: 'w42706772', k: SLAB, E: 13.5, fh: 3.1, bay: 3.3, wf: 0.78, roof: 'flat', ov: 0.6, col: '#A9573E' },
  { id: 'r3249306', k: SLAB, E: 13.5, fh: 3.1, bay: 3.3, wf: 0.78, roof: 'flat', ov: 1.4, col: '#B06A55' },
  { id: 'r3249307', k: SLAB, E: 13.5, fh: 3.1, bay: 3.3, wf: 0.78, roof: 'flat', ov: 1.4, col: '#AC6450' },
  // 1947 Glenn and Towers, 2015 connector
  { id: 'w42706760', k: GOTH, E: 13.0, H: 17, fh: 3.1, bay: 3.2, wf: 0.4, roof: 'hip', p: 40, col: '#9A4A36', rc: '#6F6A72', v: 1,
    gab: [[535.0, 96.0, 11.0, 48, 0.3, 3.2, 1], [513.0, 116.5, 7.2, 48, 0.3, 99, 1], [513.6, 154.3, 7.2, 48, 0.3, 99, 1]] },
  { id: 'w42706762', k: GOTH, E: 13.0, H: 17, fh: 3.1, bay: 3.2, wf: 0.4, roof: 'hip', p: 40, col: '#963F33', rc: '#6A666E', v: 1,
    gab: [[582.8, 96.6, 12.0, 48, 0.3, 3.2, 1], [602.1, 117.2, 7.2, 48, 0.3, 99, 1], [601.95, 155.0, 7.2, 48, 0.3, 99, 1]] },
  { id: 'w454804208', k: GLASS, E: 9.0, fh: 4.3, bay: 1.6, roof: 'flat', par: 0.8, col: '#B5C0C4' },
  // Collegiate Gothic halls south of the foot
  { id: 'w42706752', k: GOTH, E: 12.0, H: 15, fh: 3.2, bay: 3.0, wf: 0.42, roof: 'hip', p: 45, col: '#9C4B36', rc: '#5C6066',
    gab: [[513.4, 211.0, 7.0, 52, 0.4, 3.0, 1], [545.25, 212.3, 8.0, 52, 0.3, 3.0, 1]], tow: [513.6, 200.5, 5.6, 1.3, 4.0] },
  { id: 'w42706743', k: GOTH, E: 12.0, H: 15, fh: 3.2, bay: 3.0, wf: 0.42, roof: 'hip', p: 45, col: '#9C4B36', rc: '#5C6066',
    gab: [[527.0, 271.55, 8.0, 52, 0.3, 3.0, 1]], tow: [504.5, 284.0, 5.0, 1.2, 4.0] },
  { id: 'w42706759', k: GOTH, E: 10.0, H: 13, fh: 3.2, bay: 3.0, wf: 0.42, roof: 'hip', p: 45, col: '#8F4431', rc: '#5C6066',
    gab: [[568.6, 214.9, 7.6, 52, 0.3, 3.0, 1]] },
  { id: 'w42706750', k: GOTH, E: 10.0, H: 13, fh: 3.2, bay: 3.0, wf: 0.42, roof: 'hip', p: 45, col: '#6E3B32', rc: '#5C6066',
    gab: [[571.0, 280.5, 7.6, 52, 0.3, 3.0, 1]] },
  { id: 'w42706740', k: GOTH, E: 11.0, H: 14, fh: 3.0, bay: 3.0, wf: 0.42, roof: 'hip', p: 45, col: BRICK2, rc: '#5C6066' },
  { id: 'w42706741', k: GOTH, E: 14.0, H: 17, fh: 3.0, bay: 3.0, wf: 0.42, roof: 'hip', p: 42, col: '#7A3B2E', rc: '#5C6066' },
];
// Mapped stair flights on and by the hill (OSM highway=steps; the ground pass paints them flat).
const FLIGHTS = [
  [295.1, 68.8, 295.2, 71.6], [317.7, 96.7, 319.2, 92.3], [277.4, 49.8, 282.9, 48.4], [525.4, 74.6, 530.1, 74.6],
  [536.5, 74.6, 539.9, 74.6], [509.0, 96.6, 509.9, 106.0], [528.9, 26.9, 537.1, 27.2], [246.4, 75.8, 246.4, 69.2],
];

export async function build(ctx) {
  const { THREE } = ctx;
  const L = ctx.look, C = (h) => L.lin(h), hAt = ctx.heightAt, col = ctx.collide, id = (s) => 'freshman_hill:' + s;
  const byId = new Map();
  for (const b of ctx.world.buildings) byId.set(b.id, b);
  const B = builder(), G = builder();
  const c = {
    stone: C('#D3C6A6'), conc: C('#BDB7AA'), concD: C('#A8A396'), flat: C('#9A9993'), copper: C('#6E5A3E'),
    dark: C('#2A2B2E'), door: C('#2B2622'), letter: C('#E8E4D8'), metal: C('#C9C6BE'), flag: C('#8F8A80'),
    brick: C(BRICK), brickT: C('#9C5B45'),
  };
  const run = (name, fn) => { try { fn(); } catch (e) { ctx.report(`freshman_hill ${name}`, e); } };

  // ---------------------------------------------------------------- wall helpers
  // An edge frame: origin on the wall line, t along it (counter-clockwise), n outward. P(a, y, b) -> world point.
  function frameOf(pts, x, z) {
    let best = null, bd = 1e9;
    for (let i = 0; i < pts.length; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % pts.length], dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz);
      const s = Math.max(0, Math.min(l, ((x - x0) * dx + (z - z0) * dz) / l)), px = x0 + (dx / l) * s, pz = z0 + (dz / l) * s;
      const d = Math.hypot(x - px, z - pz);
      if (d < bd) { bd = d; best = { ox: px, oz: pz, tx: dx / l, tz: dz / l, nx: dz / l, nz: -dx / l, s, l }; }
    }
    best.P = (a, y, b) => [best.ox + best.tx * a + best.nx * b, y, best.oz + best.tz * a + best.nz * b];
    return best;
  }
  // Quad in the frame's plane b, a0..a1, y0..y1; u runs from a0 (u0 there).
  function fq(F, a0, a1, b, y0, y1, cc, k, u0, Lw, yb, yt) {
    B.face([F.P(a0, y0, b), F.P(a1, y0, b), F.P(a1, y1, b), F.P(a0, y1, b)], [F.nx, 0, F.nz], cc, k,
      [[u0, Lw, yb, yt], [u0 + a1 - a0, Lw, yb, yt], [u0 + a1 - a0, Lw, yb, yt], [u0, Lw, yb, yt]]);
  }
  // yr = [yb, yt]: wall uvs for the windowed/brick kinds (without them GOTH paints its bands at y 0).
  function fbox(F, a0, a1, b0, b1, y0, y1, cc, k, top = true, yr) {
    const U = (n) => yr && [[0, n, yr[0], yr[1]], [n, n, yr[0], yr[1]], [n, n, yr[0], yr[1]], [0, n, yr[0], yr[1]]];
    const Q = (p, h, us) => B.face(p, h, cc, k, us);
    Q([F.P(a0, y0, b1), F.P(a1, y0, b1), F.P(a1, y1, b1), F.P(a0, y1, b1)], [F.nx, 0, F.nz], U(a1 - a0));
    Q([F.P(a0, y0, b0), F.P(a1, y0, b0), F.P(a1, y1, b0), F.P(a0, y1, b0)], [-F.nx, 0, -F.nz], U(a1 - a0));
    Q([F.P(a0, y0, b0), F.P(a0, y0, b1), F.P(a0, y1, b1), F.P(a0, y1, b0)], [-F.tx, 0, -F.tz], U(b1 - b0));
    Q([F.P(a1, y0, b0), F.P(a1, y0, b1), F.P(a1, y1, b1), F.P(a1, y1, b0)], [F.tx, 0, F.tz], U(b1 - b0));
    if (top) Q([F.P(a0, y1, b0), F.P(a1, y1, b0), F.P(a1, y1, b1), F.P(a0, y1, b1)], [0, 1, 0]);
  }
  const roofK = (v) => [SLATE, v || 0, 0, 0];

  // A cross gable on the wall nearest (x, z): a bay of width w projecting pj, its front rising to a coped peak, a
  // slate roof running back into the main roof.
  function gable(pts, g, S) {
    const [x, z, w, pitch, pj, gbay, coped, gwf, ge] = g, F = frameOf(pts, x, z), hw = w / 2, tn = Math.tan(pitch * D2R);
    const E = ge ? S.pad + ge : S.E, Pk = E + hw * tn, yb = S.yb, bot = S.bot, kW = [S.k === GOTH ? GOTH : S.k, S.fh, gbay, gwf || (gbay > 50 ? 0.5 : Math.min(0.62, 0.5 + 1.2 / gbay))];
    const cp = coped ? 0.32 : 0, o = coped ? 0.05 : 0.35, D = Math.max(w * 0.9, 4);
    // front pentagon and the bay's sides
    B.face([F.P(-hw, bot, pj), F.P(hw, bot, pj), F.P(hw, E + cp, pj), F.P(0, Pk + cp, pj), F.P(-hw, E + cp, pj)], [F.nx, 0, F.nz], S.cc, kW,
      [[0, w, yb, E], [w, w, yb, E], [w, w, yb, E], [hw, w, yb, E], [0, w, yb, E]]);
    if (pj > 0.05) for (const s of [-1, 1]) {
      B.face([F.P(s * hw, bot, 0), F.P(s * hw, bot, pj), F.P(s * hw, E, pj), F.P(s * hw, E, 0)], [F.tx * s, 0, F.tz * s], S.cc, [GOTH, S.fh, 99, 0.5],
        [[0, 1, yb, E], [pj, 1, yb, E], [pj, 1, yb, E], [0, 1, yb, E]]);
    }
    // roof slopes and the hidden back gable
    const eo = E - o * tn, bf = pj + (coped ? -0.05 : 0.3);
    for (const s of [-1, 1]) B.face([F.P(s * (hw + o), eo, bf), F.P(0, Pk, bf), F.P(0, Pk, -D), F.P(s * (hw + o), eo, -D)], [F.nx * 0.2 + F.tx * s, 1, F.nz * 0.2 + F.tz * s], S.rc, roofK(S.v));
    B.face([F.P(-hw, E, -D), F.P(hw, E, -D), F.P(0, Pk, -D)], [-F.nx, 0, -F.nz], S.cc, [GOTH, S.fh, 99, 0.5], [[0, w, yb, E], [w, w, yb, E], [hw, w, yb, E]]);
    if (coped) {   // stone coping over both rakes, a kneeler block at each foot and a small finial
      for (const s of [-1, 1]) {
        const a0 = s * (hw + 0.12), y0 = E + cp - 0.12 * tn * 0;
        B.face([F.P(a0, y0 + 0.02, pj + 0.06), F.P(0, Pk + cp + 0.02, pj + 0.06), F.P(0, Pk + cp + 0.02, pj - 0.5), F.P(a0, y0 + 0.02, pj - 0.5)], [0, 1, 0], c.stone, [STONE, 0.08, 0, 0]);
        B.face([F.P(a0, y0 - 0.3, pj + 0.06), F.P(0, Pk + cp - 0.3, pj + 0.06), F.P(0, Pk + cp + 0.02, pj + 0.06), F.P(a0, y0 + 0.02, pj + 0.06)], [F.nx, 0, F.nz], c.stone, [STONE, 0.08, 0, 0]);
        fbox(F, Math.min(s * (hw + 0.15), s * (hw - 0.45)), Math.max(s * (hw + 0.15), s * (hw - 0.45)), pj - 0.5, pj + 0.08, E - 0.5, E + cp + 0.25, c.stone, [STONE, 0.08, 0, 0]);
      }
      fbox(F, -0.2, 0.2, pj - 0.45, pj + 0.05, Pk + cp, Pk + cp + 0.6, c.stone, [STONE, 0.08, 0, 0]);
    }
    if (pj > 0.3) col.addBox(...center(F, 0, pj / 2), hw, pj / 2, Math.atan2(F.tz, F.tx), { top: E, bottom: bot - 1, id: id('bay') });
    return F;
  }
  const center = (F, a, b) => { const p = F.P(a, 0, b); return [p[0], p[2]]; };

  // ---------------------------------------------------------------- one building
  function building(S) {
    const b = byId.get(S.id);
    if (!b) return null;
    const pts = simplify(ringPts(b.ring));
    const st = ctx.terrain.ringStats(b.ring), pad = st.median;
    S.pad = pad; S.bot = st.min - 1.2; S.yb = pad + 0.3; S.E = pad + S.E; S.cc = C(S.col); S.rc = C(S.rc || '#8F8E88');
    if (S.H !== undefined) S.H = pad + S.H;
    const flat = S.roof === 'flat', yt = flat ? S.E + (S.par || 0) : S.E;
    // 1961 slabs: in the frame of the longest edge, the box of the long (>= 15 m) edges is the slab body. Short
    // edges sticking out of it are the concrete stair towers; edges across the long axis are the blank end walls.
    const ed = pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return [p, q, Math.hypot(q[0] - p[0], q[1] - p[1])]; });
    const lo = ed.reduce((m, e) => (e[2] > m[2] ? e : m)), ax = (lo[1][0] - lo[0][0]) / lo[2], az = (lo[1][1] - lo[0][1]) / lo[2];
    const pr = (x, z) => [x * ax + z * az, z * ax - x * az], bx = [1e9, 1e9, -1e9, -1e9];
    for (const [p, q, l] of ed) if (l >= 15) for (const [x, z] of [p, q]) { const [s1, s2] = pr(x, z); bx[0] = Math.min(bx[0], s1); bx[1] = Math.min(bx[1], s2); bx[2] = Math.max(bx[2], s1); bx[3] = Math.max(bx[3], s2); }
    // walls, u running along each edge
    for (let i = 0; i < pts.length; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % pts.length], l = Math.hypot(x1 - x0, z1 - z0);
      const [m1, m2] = pr((x0 + x1) / 2, (z0 + z1) / 2);
      const tow = S.k === SLAB && l < 7 && (m1 < bx[0] - 0.3 || m1 > bx[2] + 0.3 || m2 < bx[1] - 0.3 || m2 > bx[3] + 0.3);
      const blank = S.k === SLAB && !tow && l < 15 && Math.abs(((x1 - x0) * ax + (z1 - z0) * az) / l) < 0.3;   // blank brick, no bands
      let k = blank ? [GOTH, 3, 99, 0.5] : [S.k, S.fh, S.bay, S.wf || 0.5], cc = S.cc;
      const yb = blank ? -99 : S.yb, yr = blank ? 99 : yt;
      if (tow) { k = [CONC, 0.05, 0, 0]; cc = c.conc; }   // the cantilevered stair towers
      if (S.k === GLASS) k = [GLASS, S.bay, S.fh, 0];
      B.face([[x0, S.bot, z0], [x1, S.bot, z1], [x1, yt, z1], [x0, yt, z0]], [z1 - z0, 0, x0 - x1], cc, k,
        [[0, l, yb, yr], [l, l, yb, yr], [l, l, yb, yr], [0, l, yb, yr]]);
      // a base 0.03 m proud of the wall: board-formed concrete under the slabs' blank end walls (d01, d02),
      // brick under the connector's glass
      const base = S.k === GLASS ? [S.yb + 1.0, C('#9A4A36'), [GOTH, 3, 99, 0.5]] : blank ? [S.yb + 2.4, c.conc, [CONC, 0.04, 0, 0]] : null;
      if (base) {
        const ox = (z1 - z0) / l * 0.03, oz = (x0 - x1) / l * 0.03;
        B.face([[x0 + ox, S.bot, z0 + oz], [x1 + ox, S.bot, z1 + oz], [x1 + ox, base[0], z1 + oz], [x0 + ox, base[0], z0 + oz]], [z1 - z0, 0, x0 - x1], base[1], base[2],
          [[0, l, -99, 99], [l, l, -99, 99], [l, l, -99, 99], [0, l, -99, 99]]);
      }
    }
    if (flat) {
      const ov = S.ov || 0;
      const outer = ov > 0 ? inset(pts, -ov) || pts : pts;
      if (ov > 0) {   // overhanging concrete roof slab: soffit, fascia, top
        cap(outer, S.E - 0.45, -1, c.conc, [PLAIN, 0.05, 0, 0]);
        for (let i = 0; i < outer.length; i++) {
          const [x0, z0] = outer[i], [x1, z1] = outer[(i + 1) % outer.length];
          B.face([[x0, S.E - 0.45, z0], [x1, S.E - 0.45, z1], [x1, S.E + 0.05, z1], [x0, S.E + 0.05, z0]], [z1 - z0, 0, x0 - x1], c.conc, [CONC, 0.05, 0, 0]);
        }
        cap(outer, S.E + 0.05, 1, c.flat, [PLAIN, 0.08, 0, 0]);
      } else cap(pts, S.E, 1, S.rc, [PLAIN, 0.06, 0, 0]);
      if (S.par) {   // stone coping on the parapet
        for (let i = 0; i < pts.length; i++) {
          const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % pts.length], l = Math.hypot(x1 - x0, z1 - z0), nx = (z1 - z0) / l, nz = (x0 - x1) / l;
          B.face([[x0 + nx * 0.08, yt, z0 + nz * 0.08], [x1 + nx * 0.08, yt, z1 + nz * 0.08], [x1 - nx * 0.35, yt, z1 - nz * 0.35], [x0 - nx * 0.35, yt, z0 - nz * 0.35]], [0, 1, 0], c.stone, [STONE, 0.06, 0, 0]);
        }
      }
    } else hipRoof(pts, S);
    for (const g of S.gab || []) run('gable ' + S.id, () => gable(pts, g, S));
    if (S.tow) run('tower ' + S.id, () => tower(pts, S));
    if (S.k === SLAB) run('eyebrows ' + S.id, () => eyebrows(pts, S));
    col.addPolygon(b.ring, { holes: b.holes, top: flat ? yt : S.E, bottom: S.bot - 1, id: id(S.id) });
    S.pts = pts;
    return S;
  }

  // Flat-topped hip at pitch p, inset as far as the outline allows (Glenn's real roof is exactly this).
  function hipRoof(pts, S) {
    const tn = Math.tan(S.p * D2R), dmax = (S.H - S.E) / tn;
    let d = dmax, inner = null;
    while (d > 0.4) { inner = inset(pts, d); if (inner) break; d *= 0.85; }
    const ov = 0.35, outer = inset(pts, -ov) || pts, ye = S.E - ov * tn;
    if (!inner) { cap(pts, S.E, 1, S.rc, roofK(S.v)); return; }
    const top = S.E + d * tn;
    for (let i = 0; i < pts.length; i++) {
      const j = (i + 1) % pts.length, [x0, z0] = outer[i], [x1, z1] = outer[j], [u0, w0] = inner[i], [u1, w1] = inner[j];
      B.face([[x0, ye, z0], [x1, ye, z1], [u1, top, w1], [u0, top, w0]], [z1 - z0, 1, x0 - x1], S.rc, roofK(S.v));
      B.face([[x0, ye - 0.22, z0], [x1, ye - 0.22, z1], [x1, ye, z1], [x0, ye, z0]], [z1 - z0, 0, x0 - x1], c.copper, [PLAIN, 0.05, 0, 0]);
    }
    cap(inner, top, 1, S.v ? C('#8C8A88') : S.rc, [PLAIN, 0.06, 0, 0]);
  }
  function cap(pts, y, up, cc, k) {
    const T = THREE.ShapeUtils.triangulateShape(pts.map(([x, z]) => new THREE.Vector2(x, z)), []);
    for (const t of T) B.face(t.map((i) => [pts[i][0], y, pts[i][1]]), [0, up, 0], cc, k);
  }
  // Crenellated entrance tower on the wall nearest (x, z): [x, z, width, projection, rise over the eave].
  function tower(pts, S) {
    const [x, z, w, pj, rise] = S.tow, F = frameOf(pts, x, z), hw = w / 2, yT = S.E + rise;
    const K = [GOTH, S.fh, w - 1.6, 0.42];
    fq(F, -hw, hw, pj, S.bot, yT, S.cc, K, 0, w, S.yb, yT - 0.3);
    for (const s of [-1, 1]) {
      const p = [F.P(s * hw, S.bot, -0.3), F.P(s * hw, S.bot, pj), F.P(s * hw, yT, pj), F.P(s * hw, yT, -0.3)];
      B.face(p, [F.tx * s, 0, F.tz * s], S.cc, [GOTH, S.fh, 99, 0.5], [[0, 1, S.yb, yT], [pj, 1, S.yb, yT], [pj, 1, S.yb, yT], [0, 1, S.yb, yT]]);
    }
    const back = -Math.max(3.5, w * 0.7);
    fq({ ...F, P: F.P, nx: -F.nx, nz: -F.nz }, -hw, hw, back, S.E - 1, yT, S.cc, [GOTH, S.fh, 99, 0.5], 0, w, S.yb, yT);
    for (const s of [-1, 1]) B.face([F.P(s * hw, S.E - 1, back), F.P(s * hw, S.E - 1, -0.3), F.P(s * hw, yT, -0.3), F.P(s * hw, yT, back)], [F.tx * s, 0, F.tz * s], S.cc, [GOTH, S.fh, 99, 0.5],
      [[0, 1, S.yb, yT], [1, 1, S.yb, yT], [1, 1, S.yb, yT], [0, 1, S.yb, yT]]);
    B.face([F.P(-hw, yT - 0.1, back), F.P(hw, yT - 0.1, back), F.P(hw, yT - 0.1, pj), F.P(-hw, yT - 0.1, pj)], [0, 1, 0], c.flat, [PLAIN, 0.05, 0, 0]);
    // merlons: three on the front, two on each side
    const KS = [STONE, 0.08, 0, 0];
    fbox(F, -hw - 0.1, hw + 0.1, back - 0.1, pj + 0.1, yT - 0.25, yT, c.stone, KS);
    for (const a of [-hw + 0.45, 0, hw - 0.45]) fbox(F, a - 0.45, a + 0.45, pj - 0.4, pj + 0.1, yT, yT + 0.8, S.cc, [GOTH, S.fh, 99, 0.5], true, [-99, 99]);
    for (const s of [-1, 1]) for (const bb of [back + 0.5, (back + pj) / 2]) fbox(F, s * hw - 0.4, s * hw + 0.1, bb - 0.45, bb + 0.45, yT, yT + 0.8, S.cc, [GOTH, S.fh, 99, 0.5], true, [-99, 99]);
    col.addBox(...center(F, 0, (pj + back) / 2), hw, (pj - back) / 2, Math.atan2(F.tz, F.tx), { top: yT, bottom: S.bot - 1, id: id('tower') });
  }
  // 1961 slabs: a thin concrete eyebrow slab over the windows of every floor on the long walls.
  function eyebrows(pts, S) {
    for (let i = 0; i < pts.length; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % pts.length], l = Math.hypot(x1 - x0, z1 - z0);
      if (l < 15) continue;
      const F = { ox: x0, oz: z0, tx: (x1 - x0) / l, tz: (z1 - z0) / l, nx: (z1 - z0) / l, nz: (x0 - x1) / l };
      F.P = (a, y, b) => [F.ox + F.tx * a + F.nx * b, y, F.oz + F.tz * a + F.nz * b];
      // Hopkins' BDW face (p02) and Matheson's south face (d03; it runs east-west, so its Techwood end is short):
      // deep cantilevered slabs with dark rails
      const deep = (S.id === 'w42706770' || S.id === 'r3249306') && F.nz > 0.7;
      for (let f = 1; f <= 4; f++) {
        const y = S.yb + f * S.fh - 0.45;
        if (y > S.E - 0.8) break;
        if (!deep) { fbox(F, 0.3, l - 0.3, 0, 0.45, y - 0.16, y, c.conc, [CONC, 0.04, 0, 0]); continue; }
        fbox(F, 0.3, l - 0.3, 0, 1.4, y - 0.25, y, c.conc, [CONC, 0.04, 0, 0]);
        B.face([F.P(0.3, y, 1.4), F.P(l - 0.3, y, 1.4), F.P(l - 0.3, y + 0.95, 1.4), F.P(0.3, y + 0.95, 1.4)], [F.nx, 0, F.nz], C('#55585B'), [PLAIN, 0.05, 0, 0]);
      }
    }
  }

  // ---------------------------------------------------------------- buildings
  const S = {};
  for (const cfg of BLD) run(cfg.id, () => { const r = building({ ...cfg }); if (r) S[cfg.id] = r; });

  // ---------------------------------------------------------------- details
  const KS = [STONE, 0.08, 0, 0], KD = [PLAIN, 0.03, 0, 0];
  // Hall Building: stone doorcase on the entrance pavilion; patio with a stacked-stone wall at the east end.
  run('hall', () => {
    const H = S.w42706679;
    if (!H) return;
    const F = frameOf(H.pts, 289.6, 68.5), y0 = hAt(289.6, 71) + 0.15;
    fbox(F, -1.05, 1.05, 1.4, 1.6, y0 - 0.5, y0 + 3.1, c.stone, KS);
    fq(F, -0.6, 0.6, 1.62, y0, y0 + 2.3, c.door, KD, 0, 1, 0, 0);
    const P = [[317.6, 57.5], [322.8, 57.5], [325.5, 70.5], [317.4, 70.5]], yp = P.reduce((s2, [x, z]) => s2 + hAt(x, z), 0) / 4 + 0.15;
    flatPoly(P, yp, c.flag, [PLAIN, 0.1, 0, 0]);
    sideWalls(P, yp, C('#8A8378'), [PLAIN, 0.15, 0, 0]);
    const W = frameOf(P, 321.45, 70.5);   // seat wall on the BDW side (the patio stops at the Fowler St sidewalk)
    fbox(W, -4.0, 4.0, -0.45, 0.0, yp - 0.2, yp + 0.55, C('#8A8378'), [PLAIN, 0.15, 0, 0]);
    col.addPolygon(new Float32Array(P.flat()), { top: yp, bottom: yp - 4, id: id('hall_patio') });
    ctx.treeless.push(new Float32Array(P.flat()));
    sign(F && frameOf(H.pts, 303.5, 69.1), 0, H.E - 1.15, 0.66, 0, 0.42, c.letter);
  });
  // Old CE: brick terrace with a pierced parapet west of the south gable (h02, h03).
  run('oldce', () => {
    const O = S.w42706678;
    if (!O) return;
    const P = [[230.0, 64.0], [244.6, 64.0], [244.6, 72.6], [230.0, 72.6]];
    const yt = Math.max(...P.map(([x, z]) => hAt(x, z))) + 0.9;
    flatPoly(P, yt, C('#B9B2A2'), [PLAIN, 0.08, 0, 0]);
    for (let i = 1; i < 4; i++) {
      const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % 4], l = Math.hypot(x1 - x0, z1 - z0);
      const yb = Math.min(hAt(x0, z0), hAt(x1, z1)) - 0.5;
      B.face([[x0, yb, z0], [x1, yb, z1], [x1, yt + 1.0, z1], [x0, yt + 1.0, z0]], [z1 - z0, 0, x0 - x1], c.brick, [PIERCE, 0, 0, 0],
        [[0, l, yt, yt + 1.0], [l, l, yt, yt + 1.0], [l, l, yt, yt + 1.0], [0, l, yt, yt + 1.0]]);
      B.face([[x0, yt + 1.0, z0], [x1, yt + 1.0, z1], [x1 + (z1 - z0) / l * -0.35, yt + 1.0, z1 - (x0 - x1) / l * 0.35], [x0 + (z1 - z0) / l * -0.35, yt + 1.0, z0 - (x0 - x1) / l * 0.35]], [0, 1, 0], c.stone, KS);
    }
    col.addPolygon(new Float32Array(P.flat()), { top: yt, bottom: yt - 6, id: id('oldce_terrace') });
    col.addBox(237.3, 72.45, 7.3, 0.18, 0, { top: yt + 1.0, bottom: yt - 6, id: id('oldce_parapet') });
    ctx.treeless.push(new Float32Array([229.5, 63.5, 249.5, 63.5, 249.5, 76.5, 229.5, 76.5]));
  });
  // Daniel: Tudor-arched stone portal under the BDW gable.
  run('daniel', () => {
    const D = S.w179212361;
    if (!D) return;
    const F = frameOf(D.pts, 308.0, 96.8), y0 = hAt(308, 95.5) + 0.1;
    fbox(F, -1.6, 1.6, 0, 0.45, y0 - 0.4, y0 + 3.9, c.stone, KS);
    fq(F, -0.9, 0.9, 0.47, y0, y0 + 2.7, c.door, KD, 0, 1, 0, 0);
    B.face([F.P(-0.9, y0 + 2.7, 0.47), F.P(0.9, y0 + 2.7, 0.47), F.P(0, y0 + 3.4, 0.47)], [F.nx, 0, F.nz], c.door, KD);   // pointed head
  });
  // D. M. Smith: two stone oriels and the "1923" dormer on the BDW front, the round brick chimney.
  run('dmsmith', () => {
    const M = S.w42830677;
    if (!M) return;
    for (const x of [194.0, 211.0]) {
      const F = frameOf(M.pts, x, 94.8), y0 = M.yb + M.fh * 1.1, y1 = M.yb + M.fh * 3.0;
      fq(F, -1.6, 1.6, 0.75, y0, y1, c.stone, [SWALL, M.fh, 3.0, 0.86], 0, 3.2, M.yb, y1);
      for (const s of [-1, 1]) B.face([F.P(s * 1.6, y0, 0), F.P(s * 1.6, y0, 0.75), F.P(s * 1.6, y1, 0.75), F.P(s * 1.6, y1, 0)], [F.tx * s, 0, F.tz * s], c.stone, [SWALL, M.fh, 3.0, 0.8],
        [[0, 0.75, M.yb, y1], [0.75, 0.75, M.yb, y1], [0.75, 0.75, M.yb, y1], [0, 0.75, M.yb, y1]]);
      fbox(F, -1.75, 1.75, -0.05, 0.9, y1, y1 + 0.3, c.stone, KS);
      B.face([F.P(-1.6, y0, 0.75), F.P(1.6, y0, 0.75), F.P(1.0, y0 - 1.0, 0), F.P(-1.0, y0 - 1.0, 0)], [F.nx, -1, F.nz], c.stone, KS);
    }
    for (const zo of [101.0, 123.2]) {
      const F = frameOf(M.pts, 186.7, zo), y0 = M.yb + M.fh * 0.95, y1 = M.yb + M.fh * 3.1, b0 = 0.35;
      fq(F, -1.7, 1.7, b0 + 0.85, y0, y1, c.stone, [SWALL, M.fh, 3.1, 0.88], 0, 3.4, M.yb, y1);
      for (const s of [-1, 1]) B.face([F.P(s * 1.7, y0, b0), F.P(s * 1.7, y0, b0 + 0.85), F.P(s * 1.7, y1, b0 + 0.85), F.P(s * 1.7, y1, b0)], [F.tx * s, 0, F.tz * s], c.stone, [SWALL, M.fh, 3.0, 0.8],
        [[0, 0.85, M.yb, y1], [0.85, 0.85, M.yb, y1], [0.85, 0.85, M.yb, y1], [0, 0.85, M.yb, y1]]);
      fbox(F, -1.85, 1.85, b0, b0 + 1.0, y1, y1 + 0.35, c.stone, KS);
      B.face([F.P(-1.7, y0, b0 + 0.85), F.P(1.7, y0, b0 + 0.85), F.P(1.1, y0 - 1.1, b0), F.P(-1.1, y0 - 1.1, b0)], [F.nx, -1, F.nz], c.stone, KS);
    }
    const Fp = frameOf(M.pts, 186.7, 112.0), yp = hAt(184.5, 112.0) + 0.2;
    fbox(Fp, -1.9, 1.9, 0, 0.7, yp - 0.4, yp + 4.4, c.stone, KS);
    fbox(Fp, -2.2, 2.2, -0.1, 0.9, yp + 4.4, yp + 4.75, c.stone, KS);
    B.face([Fp.P(-2.2, yp + 4.75, 0.9), Fp.P(2.2, yp + 4.75, 0.9), Fp.P(0, yp + 5.7, 0.9)], [Fp.nx, 0, Fp.nz], c.stone, KS);
    fq(Fp, -1.0, 1.0, 0.72, yp, yp + 3.0, c.door, KD, 0, 1, 0, 0);
    const g = gable(M.pts, [202.5, 94.8, 3.6, 50, 0.08, 99, 1], { ...M, bot: M.E - 2.2 });
    sign(g, 0, M.E + 0.7, 0.14, 5, 0.5, c.stone);
    const ch = [205.5, 117.0];
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, b2 = ((i + 1) / n) * Math.PI * 2, r = 0.75;
      B.face([[ch[0] + Math.cos(a) * r, M.E, ch[1] + Math.sin(a) * r], [ch[0] + Math.cos(b2) * r, M.E, ch[1] + Math.sin(b2) * r],
        [ch[0] + Math.cos(b2) * r, M.H + 2.0, ch[1] + Math.sin(b2) * r], [ch[0] + Math.cos(a) * r, M.H + 2.0, ch[1] + Math.sin(a) * r]],
      [Math.cos((a + b2) / 2), 0, Math.sin((a + b2) / 2)], c.brick, [GOTH, 3, 99, 0.5], [[i * 0.6, 5, 0, M.H + 2], [i * 0.6 + 0.6, 5, 0, M.H + 2], [i * 0.6 + 0.6, 5, 0, M.H + 2], [i * 0.6, 5, 0, M.H + 2]]);
    }
  });
  // Low brick walls at the foot (p02, h16), the halls' lettering.
  run('foot', () => {
    for (const [x0, x1] of [[519.5, 525.0], [530.5, 536.1], [540.3, 580.5]]) {
      const z = 73.4, yb = Math.min(hAt(x0, z + 1), hAt(x1, z + 1)) - 0.3, yt = Math.max(hAt(x0, z - 0.5), hAt(x1, z - 0.5)) + 0.45;
      const F = { P: (a, y, b) => [a, y, z + b], nx: 0, nz: 1, tx: 1, tz: 0 };
      fbox(F, x0, x1, -0.3, 0, yb, yt, c.brick, [GOTH, 3, 99, 0.5], true, [-99, 99]);
      B.face([F.P(x0, yt + 0.01, -0.35), F.P(x1, yt + 0.01, -0.35), F.P(x1, yt + 0.01, 0.05), F.P(x0, yt + 0.01, 0.05)], [0, 1, 0], c.conc, [CONC, 0.04, 0, 0]);
      col.addBox((x0 + x1) / 2, z - 0.15, (x1 - x0) / 2, 0.15, 0, { top: yt, bottom: yb - 1, id: id('foot_wall') });
    }
    const Fd = S.w42706769;
    if (Fd) {
      const F = frameOf(Fd.pts, 525.7, 70.2);
      sign(F, -3.0, Fd.E - 3.6, 0.04, 1, 0.42, c.letter);   // east half of the end wall (d02); t runs west here
      sign(F, -3.0, Fd.E - 4.15, 0.04, 2, 0.36, c.letter);
    }
    const Gl = S.w42706760;
    if (Gl) sign(frameOf(Gl.pts, 540.8, 128), 0, Gl.yb + 3.4, 0.04, 3, 0.4, c.metal);
    const Ma = S.r3249306;
    if (Ma) sign(frameOf(Ma.pts, 512.2, 18.9), 0, Ma.E - 4.0, 0.04, 4, 0.34, c.letter);   // brick end wall south of the stair tower (d03)
    const Cl = S.w42706752;
    if (Cl) sign(frameOf(Cl.pts, 513.5, 206), 0, Cl.yb + 3.6, 0.04, 6, 0.3, c.letter);
    const Ha = S.w42706743;
    if (Ha) sign(frameOf(Ha.pts, 504.5, 284.0), 0, Ha.E + 1.6, 1.25, 7, 0.45, c.stone);
  });
  // Stair flights with brick cheeks.
  run('flights', () => {
    for (const f of FLIGHTS) flight(...f, 2.4);
  });

  function flatPoly(P, y, cc, k) { cap(P, y, 1, cc, k); }
  function sideWalls(P, y, cc, k) {
    for (let i = 0; i < P.length; i++) {
      const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % P.length];
      const yb = Math.min(hAt(x0, z0), hAt(x1, z1)) - 0.4;
      B.face([[x0, yb, z0], [x1, yb, z1], [x1, y, z1], [x0, y, z0]], [z1 - z0, 0, x0 - x1], cc, k);
    }
  }
  function flight(xa, za, xb, zb, w) {
    let [x0, z0, x1, z1] = [xa, za, xb, zb];
    if (hAt(x0, z0) > hAt(x1, z1)) [x0, z0, x1, z1] = [x1, z1, x0, z0];
    const y0 = hAt(x0, z0), y1 = hAt(x1, z1) + 0.05, l = Math.hypot(x1 - x0, z1 - z0), dy = y1 - y0;
    if (dy < 0.2) return;
    const n = Math.max(2, Math.round(dy / 0.16)), r = dy / n, run2 = l / n;
    const F = { tx: (z1 - z0) / l * -1, tz: (x1 - x0) / l, nx: (x1 - x0) / l, nz: (z1 - z0) / l, ox: x0, oz: z0 };
    F.tx = -F.nz; F.tz = F.nx;
    F.P = (a, y, b) => [F.ox + F.tx * a + F.nx * b, y, F.oz + F.tz * a + F.nz * b];
    const hw = w / 2, bot = Math.min(y0, y1) - 0.6;
    for (let i = 0; i < n; i++) fbox(F, -hw, hw, i * run2, (i + 1) * run2 + 0.02, bot, y0 + (i + 1) * r, c.conc, [CONC, 0.03, 0, 0]);
    for (const s of [-1, 1]) {
      const a0 = s > 0 ? hw : -hw - 0.3, a1 = s > 0 ? hw + 0.3 : -hw;
      for (const a of [a0, a1]) B.face([F.P(a, bot, 0), F.P(a, bot, l), F.P(a, y1 + 0.75, l), F.P(a, y0 + 0.75, 0)], [F.tx * Math.sign(a), 0, F.tz * Math.sign(a)], c.brick, [GOTH, 3, 99, 0.5],
        [[0, l, 0, 99], [l, l, 0, 99], [l, l, 0, 99], [0, l, 0, 99]]);
      B.face([F.P(a0, y0 + 0.75, 0), F.P(a1, y0 + 0.75, 0), F.P(a1, y1 + 0.75, l), F.P(a0, y1 + 0.75, l)], [0, 1, 0], c.stone, KS);
    }
    ctx.treeless.push(new Float32Array([F.P(-hw - 0.5, 0, -0.5), F.P(hw + 0.5, 0, -0.5), F.P(hw + 0.5, 0, l + 0.5), F.P(-hw - 0.5, 0, l + 0.5)].flatMap((p) => [p[0], p[2]])));
  }
  // Lettering: atlas row `row`, centred at a along the frame (u runs along -t: a viewer outside has -t on the right), letters h tall, b out from the wall.
  function sign(F, a, y, b, row, h, cc) {
    const wr = atlas.w[row] * h;
    const v0 = 1 - (row + 1) / SIGNS.length, v1 = 1 - row / SIGNS.length, u1 = atlas.w[row] / atlas.ratio;
    G.face([F.P(a - wr / 2, y, b), F.P(a + wr / 2, y, b), F.P(a + wr / 2, y + h, b), F.P(a - wr / 2, y + h, b)], [F.nx, 0, F.nz], cc, [GLYPH, 0, 0, 0],
      [[u1, v0, 0, 0], [0, v0, 0, 0], [0, v1, 0, 0], [u1, v1, 0, 0]]);
  }

  // ---------------------------------------------------------------- meshes
  const lv = (h) => ({ value: L.linV(h) });
  const tex = atlas.cv ? new THREE.CanvasTexture(atlas.cv) : null;
  if (tex) { tex.anisotropy = 4; tex.needsUpdate = true; }
  const mat = L.litMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    vertexPars: 'attribute vec4 aK; attribute vec4 aU; varying vec4 vK; varying vec4 vU;',
    vertexMain: 'vK = aK; vU = aU;',
    fragmentPars: FRAG_PARS,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uAtlas: { value: tex }, uMortar: lv('#CFC4B0'), uHeader: lv('#6B4038'), uStone: lv('#D3C6A6'), uGlass: lv('#33414B'),
      uFrame: lv('#E6E2D6'), uConc: lv('#BDB7AA'), uAlu: lv('#9EA2A3'), uCurt: lv('#CFC6B0'),
    },
  });
  const group = new THREE.Group();
  group.name = 'landmark:freshman_hill';
  const mesh = new THREE.Mesh(B.build(THREE), mat);
  mesh.name = 'freshman_hill';
  mesh.matrixAutoUpdate = false;
  group.add(mesh);
  ctx.castShadow(mesh);
  if (G.count()) {
    const gm = new THREE.Mesh(G.build(THREE), mat);
    gm.name = 'freshman_hill_letters';
    gm.matrixAutoUpdate = false;
    group.add(gm);
  }
  return group;
}

// The lettering atlas: one row per sign, white on transparent. w[row] = text width / row height.
const atlas = (() => {
  const W = 1024, RH = 64, cv = typeof document !== 'undefined' ? document.createElement('canvas') : null, w = [];
  if (!cv) return { cv: null, w: SIGNS.map(() => 1), ratio: W / RH };
  cv.width = W; cv.height = RH * SIGNS.length;
  const g = cv.getContext('2d');
  g.fillStyle = '#fff';
  g.textBaseline = 'middle';
  SIGNS.forEach((s, i) => {
    g.font = `600 ${RH * 0.78}px "Helvetica Neue", Arial, sans-serif`;
    const tw = Math.min(W - 4, g.measureText(s).width);
    g.fillText(s, 2, i * RH + RH * 0.53, W - 4);
    w.push((tw + 4) / RH);
  });
  return { cv, w, ratio: W / RH };
})();

// ------------------------------------------------------------------ geometry
function ringPts(r) {
  const p = [];
  for (let i = 0; i < r.length; i += 2) p.push([r[i], r[i + 1]]);
  return p;
}
// Drop near-collinear corners and the corners of edges under 0.9 m, so walls and the roof inset stay clean.
function simplify(p) {
  let pts = p.slice(), changed = true;
  while (changed && pts.length > 4) {
    changed = false;
    for (let i = 0; i < pts.length && pts.length > 4; i++) {
      const a = pts[(i + pts.length - 1) % pts.length], b = pts[i], cc = pts[(i + 1) % pts.length];
      const l0 = Math.hypot(b[0] - a[0], b[1] - a[1]), l1 = Math.hypot(cc[0] - b[0], cc[1] - b[1]);
      const cr = ((b[0] - a[0]) * (cc[1] - b[1]) - (b[1] - a[1]) * (cc[0] - b[0])) / (l0 * l1 || 1);
      if (l0 < 0.9 || l1 < 0.9 || Math.abs(cr) < 0.12) { pts.splice(i, 1); changed = true; i--; }
    }
  }
  return pts;
}
// Mitred inward offset by d (negative: outward). Null when an edge flips or edges cross.
function inset(p, d) {
  const n = p.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = p[(i + n - 1) % n], b = p[i], cc = p[(i + 1) % n];
    const l0 = Math.hypot(b[0] - a[0], b[1] - a[1]), l1 = Math.hypot(cc[0] - b[0], cc[1] - b[1]);
    const n0 = [-(b[1] - a[1]) / l0, (b[0] - a[0]) / l0], n1 = [-(cc[1] - b[1]) / l1, (cc[0] - b[0]) / l1];   // inward normals
    let mx = n0[0] + n1[0], mz = n0[1] + n1[1];
    const ml = Math.hypot(mx, mz) || 1;
    mx /= ml; mz /= ml;
    const k = d / Math.max(0.35, mx * n0[0] + mz * n0[1]);
    out.push([b[0] + mx * k, b[1] + mz * k]);
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const dx = p[j][0] - p[i][0], dz = p[j][1] - p[i][1], ex = out[j][0] - out[i][0], ez = out[j][1] - out[i][1];
    if (dx * ex + dz * ez <= 0.05 * (dx * dx + dz * dz)) return null;
  }
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    if (cross(out[i], out[(i + 1) % n], out[j], out[(j + 1) % n])) return null;
  }
  return out;
}
function cross(a, b, c, d) {
  const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}

function builder() {
  const P = [], N = [], Cl = [], K = [], U = [], I = [];
  let nv = 0;
  const Z = [0, 0, 0, 0];
  const B = {
    // Convex planar polygon (fan). h: rough outward direction. k: [kind, a, b, c]. us: one vec4 or one per vertex.
    face(pts, h, cc, k, us) {
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
      }
      const flip = nx * h[0] + ny * h[1] + nz * h[2] < 0, s = (flip ? -1 : 1) / (Math.hypot(nx, ny, nz) || 1), b = nv;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], u = us ? (Array.isArray(us[0]) ? us[i] : us) : Z;
        P.push(p[0], p[1], p[2]); N.push(nx * s, ny * s, nz * s); Cl.push(cc.r, cc.g, cc.b); K.push(k[0], k[1], k[2], k[3]);
        U.push(u[0], u[1], u[2], u[3]);
        nv++;
      }
      for (let i = 1; i < pts.length - 1; i++) if (flip) I.push(b, b + i + 1, b + i); else I.push(b, b + i, b + i + 1);
    },
    count: () => nv,
    build(THREE) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3));
      g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4));
      g.setAttribute('aU', new THREE.Float32BufferAttribute(U, 4));
      g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
      g.computeBoundingSphere();
      return g;
    },
  };
  return B;
}

// ------------------------------------------------------------------ shader
const FRAG_PARS = /* glsl */ `
varying vec4 vK;
varying vec4 vU;
uniform sampler2D uAtlas;
uniform vec3 uMortar, uHeader, uStone, uGlass, uFrame, uConc, uAlu, uCurt;
const vec3 WARM = vec3(1.0, 0.72, 0.42);
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float gridD(float x, float s) { float f = fract(x / s); return min(f, 1.0 - f) * s; }
float cover(float d, float aa) { return clamp(0.5 - d / aa, 0.0, 1.0); }
// Running-bond red brick with darker headers; fades to its average with distance.
vec3 brick(vec2 q, vec3 base, float au, float ay) {
  float c = q.y / 0.0677, row = floor(c);
  float bu = q.x / 0.203 + 0.5 * mod(row, 2.0);
  float fineB = clamp(0.3 / max(fwidth(c), 1e-4) - 0.2, 0.0, 1.0);
  vec3 br = base * (0.9 + 0.16 * vnoise(q * 0.35));
  float hb = hash2(vec2(floor(bu), row));
  vec3 brD = mix(br * (0.84 + 0.3 * fract(hb * 13.1)), uHeader * (0.85 + 0.3 * fract(hb * 7.3)), step(0.72, hb));
  float joint = max(thin(gridD(c, 1.0) * 0.0677, 0.006, ay), thin(gridD(bu, 1.0) * 0.203, 0.006, au));
  return mix(mix(mix(br, uHeader, 0.25), uMortar, 0.18), mix(brD, uMortar, joint), fineB);
}
`;

const FRAG_MAIN = /* glsl */ `
float kind = floor(vK.x + 0.5);
float y = vWorld.y;
float u = vU.x;
float ay = max(fwidth(y), 1e-4);
float au = max(fwidth(u), 1e-4);
float aa = max(au, ay);
vec3 base = vColor;
vec3 stn = uStone * (0.92 + 0.13 * vnoise(vec2(vWorld.x + vWorld.z, y) * 2.3));
if (kind == 6.0) {
  if (texture2D(uAtlas, vU.xy).a < 0.5) discard;
  albedo = base;
  emissive += base * 0.18 * uNight;
} else if (kind == 0.0 || kind == 4.0 || kind == 7.0) {
  float m = vnoise(vWorld.xz * 2.1 + y * 1.7);
  albedo = (kind == 4.0 ? stn : base) * (1.0 + vK.y * (2.0 * m - 1.0));
  if (kind == 7.0) albedo *= 0.94 + 0.06 * step(0.5, fract(y / 0.2));
} else if (kind == 2.0) {
  float s = abs(n.x) > abs(n.z) ? vWorld.z : vWorld.x;
  float row = floor(y / 0.17), tile = floor(s / 0.33 + 0.5 * mod(row, 2.0));
  float h = hash2(vec2(tile, row));
  vec3 c = base * (0.84 + 0.3 * h);
  c = mix(c, c * mix(vec3(1.12, 0.92, 1.12), vec3(0.95, 1.08, 0.98), step(0.5, fract(h * 5.7))), vK.y * step(0.55, fract(h * 3.1)));
  float line = thin(gridD(y, 0.17), 0.012, ay);
  albedo = mix(c, c * 0.72, line);
} else if (kind == 5.0) {
  float yb = vU.z, fy = mod(y - yb, vK.z);
  float mull = max(thin(gridD(u, vK.y), 0.05, au), thin(abs(fy - 0.0), 0.12, ay));
  vec3 g = mix(uGlass * 1.2, base, 0.3) + uHorizon * 0.12;   // vColor lightens the tint
  albedo = mix(g, uAlu, mull);
  float lit = step(0.3, hash2(vec2(floor(u / vK.y), floor((y - yb) / vK.z))));
  emissive += WARM * 0.5 * (1.0 - mull) * lit * uNight;
  if (y > vU.w - 0.6) albedo = uAlu;
} else {
  // walls with windows: 1 gothic brick, 3 1961 slab brick, 9 stone with windows, 10 pierced brick parapet
  float fh = vK.y, bay = vK.z, wf = abs(vK.w), col = step(vK.w, 0.0), Lw = vU.y, yb = vU.z, yt = vU.w;
  albedo = kind == 9.0 ? stn : brick(vec2(u, y), base, au, ay);
  if (kind == 10.0) {
    float hole = inside(y, yt - 0.62, yt - 0.18, ay) * inside(gridD(u, 0.5), 0.0, 0.11, au);
    albedo = mix(albedo, vec3(0.03), hole);
    albedo = mix(albedo, stn, inside(y, yt - 0.12, yt + 1.0, ay));
  } else {
    float fl = floor((y - yb) / fh), fy = y - yb - fl * fh;
    float nb = floor((Lw - 0.3) / bay), st = 0.5 * (Lw - nb * bay);
    float x = u - st, bi = floor(x / bay), bx = x - (bi + 0.5) * bay, hw = 0.5 * bay * wf;
    float valid = step(0.0, bi) * step(bi, nb - 1.0) * step(y, yt - 0.45) * step(-3.0, fl);
    float lit = step(0.38, hash2(vec2(bi + 13.0 * Lw, fl + 7.0 * yb)));
    if (kind == 3.0) {
      // 1961 slab: paired strip windows, concrete floor bands, glazed ground floor between columns
      float sill = 0.95, head = fh - 0.5;
      if (fl < 0.5) {
        albedo = uConc * (0.9 + 0.12 * vnoise(vec2(u, y) * 1.7)) * (0.95 + 0.05 * step(0.5, fract(y / 0.25)));
        float gm = valid * inside(fy, 0.25, fh - 0.35, ay) * inside(abs(bx), -1.0, 0.5 * bay - 0.18, au);
        albedo = mix(albedo, uGlass * 0.75 + uHorizon * 0.05, gm);
        emissive += WARM * 0.5 * gm * uNight;
      } else {
        float d = max(abs(bx) - hw, max(sill - fy, fy - head)), m = cover(d, aa) * valid;
        float bar = max(thin(abs(bx), 0.04, au), thin(gridD(bx + hw, hw * 0.5), 0.025, au));
        float curt = step(fy, head - 0.35 * hash2(vec2(bi, fl + 3.0)));
        vec3 g = mix(uCurt * 0.8, uGlass + uHorizon * 0.06, curt);
        albedo = mix(albedo, mix(g, uAlu, bar), m);
        albedo = mix(albedo, uConc, (1.0 - m) * inside(fy, -0.2, 0.22, ay));
        emissive += WARM * 0.55 * m * lit * (1.0 - bar) * uNight;
      }
      albedo = mix(albedo, uConc, inside(y, yt - 0.55, yt + 1.0, ay));
    } else {
      // gothic: stone base, belt course over the ground floor, stone-framed divided-light windows, stone cornice
      float sill = 0.85, head = fh - 0.65;
      float d = max(abs(bx) - hw, max(sill - fy, fy - head)), m = cover(d, aa) * valid;
      if (kind != 9.0) albedo = mix(albedo, stn, cover(d - 0.15, aa) * valid * (1.0 - m));
      albedo = mix(albedo, stn * 0.97, col * valid * inside(abs(bx), -1.0, hw + 0.15, au) * inside(y, yb + fh * 0.9, yt - 0.6, ay) * (1.0 - m));
      float nl = max(1.0, floor(2.0 * hw / 0.85 + 0.5)), lw = 2.0 * hw / nl, lx = bx + hw;
      float mull = thin(gridD(lx, lw), 0.06, au) * inside(lx, 0.1, 2.0 * hw - 0.1, au);
      float tr = thin(abs(fy - head + 0.55), 0.045, ay) * step(1.2, hw);
      float mun = max(thin(gridD(lx, lw * 0.5), 0.016, au), thin(gridD(fy - sill, 0.42), 0.016, ay));
      vec3 g = uGlass * (0.85 + 0.3 * hash2(vec2(bi, fl))) + uHorizon * 0.06;
      g = mix(g, uFrame, mun * 0.85);
      g = mix(g, stn, max(mull, tr));
      albedo = mix(albedo, g, m);
      emissive += WARM * 0.5 * m * lit * (1.0 - max(mull, tr)) * (1.0 - 0.6 * mun) * uNight;
      if (kind != 9.0) {
        albedo = mix(albedo, stn, inside(y, yb - 0.5, yb + 0.45, ay));
        albedo = mix(albedo, stn, inside(y, yb + fh - 0.12, yb + fh + 0.1, ay) * (1.0 - m) * step(fh * 1.8, yt - yb));
        albedo = mix(albedo, stn, inside(y, yt - 0.32, yt + 0.02, ay));
        // gable apex: a small stone-framed attic window
        float gw = cover(max(abs(u - 0.5 * Lw) - 0.32, max(yt + 1.3 - y, y - yt - 2.4)), aa) * step(bay, 50.0) * step(3.0, Lw);
        albedo = mix(albedo, stn, cover(max(abs(u - 0.5 * Lw) - 0.5, max(yt + 1.1 - y, y - yt - 2.6)), aa) * step(bay, 50.0) * step(3.0, Lw) * step(yt, y));
        albedo = mix(albedo, uGlass, gw * step(yt, y));
      }
    }
  }
}
`;
