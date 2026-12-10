// Frat Row, the Greek sector between Fowler, Techwood, Bobby Dodd Way and 6th St. See research/frat_row.md.
// The 19 photographed houses are hand-modelled on their OSM pads (walls, roofs, porticos, porches, stairs, garden walls,
// flags, lamps). All 39 houses carry their chapter's Greek letters: the 20 without a photo keep the procedural frat
// archetype and get letters, porch furniture, porch lights and the odd hung flag at the porch ctx.buildings.frontOf
// reports. Street dressing: parked cars, and 740 Techwood, the new Baptist Collegiate Ministry building (opening Fall 2027), shown as it will look completed.
// Two meshes: one opaque merged mesh (windows, brick, stucco, siding, half-timbering, slate, standing seam, glass, stone
// and the flag are painted in the shader from per-vertex kinds) and one cut-out mesh for letters (canvas glyph atlas,
// system fonts) and railings (balusters, Chinese Chippendale, chains, iron pickets).

export const meta = {
  key: 'frat_row',
  name: 'Frat Row (Greek Sector)',
  osmIds: [
    'w42706799', 'w42706611', 'w42706636', 'w42706669', 'w42706815', 'w42725945', 'r302113', 'w42726152', 'w42726143',
    'w42706786', 'w42830320', 'w42706609', 'w42830080', 'w42706784', 'w42725913', 'w42706780', 'w977375254', 'w42830212',
    'w42706814',
  ],
  anchor: [360, -150],
  keepNames: true,
  facts: [
    "Greek houses for Tech's 55 fraternity and sorority chapters",
    'Alpha Tau Omega, chartered 18 Sep 1888, was the first fraternity at Tech',
    "Chi Phi's 1929 house is on the National Register of Historic Places",
    "Sigma Chi's round brick rotunda marks the corner of 4th and Techwood",
  ],
};

const PLAIN = 0, WALL = 1, ROOF = 2, GLASS = 3, FLAG = 4, STONE = 5, GLYPH = 0, RAIL = 1;
const TAU = Math.PI * 2;
// Wall style: mt material (0 brick, 1 render, 2 siding, 3 half-timber), fr frame colour, sh shutters, ar arched ground
// floor heads, li stone lintels and keystones, wc window type (0 narrow, 1 wide, 2 paired, 3 ribbon), bd string courses,
// md modern sash (2x2 panes, no sill).
const sty = (mt, fr = 0, sh = 0, ar = 0, li = 0, wc = 0, bd = 0, md = 0) => mt + 4 * fr + 32 * sh + 256 * ar + 512 * li + 1024 * wc + 4096 * bd + 16384 * md;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const GREEK = 'ΑΒΓΔΕΖΘΚΛΜΝΞΠΣΤΥΦΧΨΩ', LATIN = 'ACDEGHIKLMPST';
// The 20 houses without a photo: OSM id, letters, bearing of a second lettered wall (the research front when the porch
// faces another street), sorority (rocking chairs instead of a couch).
const PROC = [
  ['w42830020', 'ΔΤΔ'], ['w42725899', 'ΔΥ', 0], ['w42725860', 'ΚΑ'], ['w42706787', 'ΛΧΑ'], ['w42706665', 'ΦΔΘ'],
  ['w42706781', 'ΦΚΣ'], ['w42706610', 'ΦΚΘ'], ['w60980695', 'ΦΣΚ'], ['w42726125', 'ΨΥ'], ['w42706662', 'ΣΝ'],
  ['w42726021', 'ΤΚΕ', 180], ['w42726049', 'ΘΧ'], ['w42726048', 'ΖΒΤ'], ['w42706816', 'ΑΧΩ', null, 1],
  ['w42706808', 'ΑΔΠ', null, 1], ['w42725969', 'ΑΓΔ', null, 1], ['w951519945', 'ΑΦ', null, 1], ['w42726110', 'ΑΞΔ', null, 1],
  ['w42725968', 'ΖΤΑ', 180, 1], ['w42725972', 'ΑΣΦ', 180],
];
// Parked cars: road segment (x0, z0) -> (x1, z1), [distance along, side (+1 right of travel)]. Each spot snaps to the
// nearest baked road and parks at its kerb (width / 2 - 1.15) only on a side with a mapped parking lane.
const CARS = [
  [495, -101, 494, -131, [[6, -1], [14, 1], [23, -1]]],
  [494, -131, 487, -198, [[12, 1], [30, -1], [46, 1]]],
  [495, 73, 496, -37, [[30, -1], [46, 1]]],
  [341, -140, 341, -201, [[20, -1], [38, 1]]],
  [313, -10, 294, -81, [[18, -1], [40, -1]]],
  [391, -45, 391, -14, [[10, 1], [22, 1]]],
];
// Baked parking:* bits (1 left, 2 right of the way's direction) until src/core/data.js passes road.park through.
const PK = { w245700194: 3, w310449474: 3, w9243347: 3, w179233468: 2, w240798123: 2 };
const CAR_COL = ['#8E1F24', '#2F3F5C', '#C9C8C3', '#1F2124', '#6B6E72', '#E3E1DB', '#3E5B3A', '#7B6A55', '#1D3557', '#A8A9AD'];
const COUCH_COL = ['#7A2E2A', '#4C5A6B', '#5E4B3A', '#3F5A45', '#8A7A5C'];
// BCM lot at 740 Techwood (OSM way 42706818, landuse=construction; the old BCM building was demolished September 2025).
// The new Baptist Collegiate Ministry building, opening Fall 2027, is built on it in run('bcm').
const BCM = [[473.5, -54.3], [487.9, -44.9], [487.2, 7.2], [451, 6.7], [451.7, -30.2]];

export async function build(ctx) {
  const { THREE } = ctx;
  const L = ctx.look, C = (h) => L.lin(h), col = ctx.collide, hAt = ctx.heightAt;
  const byId = new Map();
  for (const b of ctx.world.buildings) byId.set(b.id, b);
  const B = builder(false), X = builder(true);
  const A = glyphAtlas(THREE);
  const c = {
    trim: C('#ECEAE3'), cast: C('#D8CCAE'), stone2: C('#C9C4B8'), granite: C('#A9A59C'),
    conc: C('#BDBAB2'), brickD: C('#8E4A3A'), brickR: C('#9A4636'), iron: C('#1B1C1E'), dark: C('#1E2022'),
    navy: C('#1F2A44'), gold: C('#C9A24A'), goldL: C('#D9B862'), oak: C('#A9733F'), lamp: C('#F2E2B8'),
    hedge: C('#40552F'), pole: C('#C9CCCF'), fence: C('#2E4A3A'), clay: C('#9A5B3C'), deck: C('#8C7A66'),
  };
  const KP = (m = 0.04, gt = 0, gs = 0) => [PLAIN, m, gt, gs];
  const KR = (s) => [ROOF, s, 0, 0];
  const KW = (s) => [WALL, 0, 0, s];
  const KS = (s = 0) => [STONE, 0, 0, s];
  const KG = [GLASS, 0, 0, 0];
  const run = (name, fn) => { try { fn(); } catch (e) { ctx.report(`frat_row ${name}`, e); } };

  // ---------------------------------------------------------------- frames: a = along the front (viewer's right),
  // b = out of the front, h = height above the floor level Y. World point = O + t a + n b.
  function frame(ox, oz, nx, nz, Y, yb) {
    const tx = nz, tz = -nx;
    return {
      ox, oz, nx, nz, tx, tz, Y, yb, yaw: Math.atan2(nx, nz),
      x: (a, b) => ox + tx * a + nx * b,
      z: (a, b) => oz + tz * a + nz * b,
      p: (a, h, b) => [ox + tx * a + nx * b, Y + h, oz + tz * a + nz * b],
      v: (a, h, b) => [tx * a + nx * b, h, tz * a + nz * b],
      g: (a, b) => hAt(ox + tx * a + nx * b, oz + tz * a + nz * b) - Y,
    };
  }
  const WF = frame(0, 0, 0, 1, 0, 0);   // world frame: a = x, b = z, h = y
  function turn(F, a, b, da, db) {
    const wx = F.tx * da + F.nx * db, wz = F.tz * da + F.nz * db, l = Math.hypot(wx, wz);
    return frame(F.x(a, b), F.z(a, b), wx / l, wz / l, F.Y, F.yb);
  }
  // A house frame on the midpoint of OSM ring edge fe; floor level raised `raise` over the ground 1 m out front.
  function H(id, fe, raise) {
    const b = byId.get(id);
    if (!b) return null;
    const r = b.ring, n = r.length / 2, i = ((fe % n) + n) % n, j = (i + 1) % n;
    const x0 = r[2 * i], z0 = r[2 * i + 1], x1 = r[2 * j], z1 = r[2 * j + 1], l = Math.hypot(x1 - x0, z1 - z0);
    const nx = (z1 - z0) / l, nz = (x0 - x1) / l, ox = (x0 + x1) / 2, oz = (z0 + z1) / 2;
    const st = ctx.terrain.ringStats(r);
    const F = frame(ox, oz, nx, nz, Math.max(hAt(ox + nx, oz + nz) + raise, st.median + 0.25), st.min - 0.8);
    F.b = b;
    F.id = id;
    F.lo = F.yb - F.Y;
    return F;
  }

  // ---------------------------------------------------------------- geometry in a frame
  const q = (F, pts, h, cc, k, w) => B.face(pts.map((p) => F.p(p[0], p[1], p[2])), F.v(h[0], h[1], h[2]), cc, k, w);
  const qc = (F, pts, h, cc, k, w, uv) => X.face(pts.map((p) => F.p(p[0], p[1], p[2])), F.v(h[0], h[1], h[2]), cc, k, w, uv);
  function box(F, a0, a1, h0, h1, b0, b1, cc, k, w = null, top = true, bot = false) {
    if (a0 > a1) [a0, a1] = [a1, a0];
    if (b0 > b1) [b0, b1] = [b1, b0];
    q(F, [[a0, h0, b0], [a0, h0, b1], [a0, h1, b1], [a0, h1, b0]], [-1, 0, 0], cc, k, w);
    q(F, [[a1, h0, b0], [a1, h0, b1], [a1, h1, b1], [a1, h1, b0]], [1, 0, 0], cc, k, w);
    q(F, [[a0, h0, b0], [a1, h0, b0], [a1, h1, b0], [a0, h1, b0]], [0, 0, -1], cc, k, w);
    q(F, [[a0, h0, b1], [a1, h0, b1], [a1, h1, b1], [a0, h1, b1]], [0, 0, 1], cc, k, w);
    if (top) q(F, [[a0, h1, b0], [a1, h1, b0], [a1, h1, b1], [a0, h1, b1]], [0, 1, 0], cc, k, w);
    if (bot) q(F, [[a0, h0, b0], [a1, h0, b0], [a1, h0, b1], [a0, h0, b1]], [0, -1, 0], cc, k, w);
  }
  // Walls of a block from below grade (or h0) to h1. m: 1 front (+b), 2 back (-b), 4 left (-a), 8 right (+a).
  function walls(F, a0, a1, b0, b1, h1, cc, k, w, m = 15, h0 = F.lo) {
    if (m & 1) q(F, [[a0, h0, b1], [a1, h0, b1], [a1, h1, b1], [a0, h1, b1]], [0, 0, 1], cc, k, w);
    if (m & 2) q(F, [[a0, h0, b0], [a1, h0, b0], [a1, h1, b0], [a0, h1, b0]], [0, 0, -1], cc, k, w);
    if (m & 4) q(F, [[a0, h0, b0], [a0, h0, b1], [a0, h1, b1], [a0, h1, b0]], [-1, 0, 0], cc, k, w);
    if (m & 8) q(F, [[a1, h0, b0], [a1, h0, b1], [a1, h1, b1], [a1, h1, b0]], [1, 0, 0], cc, k, w);
  }
  const wallq = (F, a0, a1, bb, h0, h1, cc, k, w) => q(F, [[a0, h0, bb], [a1, h0, bb], [a1, h1, bb], [a0, h1, bb]], [0, 0, 1], cc, k, w);
  // Gable roof. ax 0: ridge along a (gable ends at a0 / a1); ax 1: ridge along b (ends at b0 / b1). ends: 1 low end,
  // 2 high end get a gable wall (ec, ek, ew) and rake boards (tc). Eave E, ridge R, overhang o.
  function gable(F, a0, a1, b0, b1, E, R, ax, o, rc, rk, ends, ec, ek, ew, tc = c.trim) {
    const M = ax ? (s, y, t) => [s, y, t] : (s, y, t) => [t, y, s];
    const [s0, s1, t0, t1] = ax ? [a0, a1, b0, b1] : [b0, b1, a0, a1];
    const sm = (s0 + s1) / 2, p = (R - E) / ((s1 - s0) / 2), Ee = E - o * p, oe = o * 0.8;
    for (const sg of [-1, 1]) {
      const se = sg < 0 ? s0 - o : s1 + o;
      q(F, [M(se, Ee, t0 - oe), M(se, Ee, t1 + oe), M(sm, R, t1 + oe), M(sm, R, t0 - oe)], M(sg, 1, 0), rc, rk);
      q(F, [M(se, Ee - 0.22, t0 - oe), M(se, Ee - 0.22, t1 + oe), M(se, Ee, t1 + oe), M(se, Ee, t0 - oe)], M(sg, 0, 0), tc, KP(0.02));
    }
    for (const [bit, t, sg] of [[1, t0, -1], [2, t1, 1]]) {
      if (!(ends & bit)) continue;
      q(F, [M(s0, E, t), M(s1, E, t), M(sm, R, t)], M(0, 0, sg), ec, ek, ew);
      const tr = t + sg * oe;
      for (const se of [s0 - o, s1 + o]) q(F, [M(se, Ee - 0.26, tr), M(se, Ee, tr), M(sm, R, tr), M(sm, R - 0.26, tr)], M(0, 0, sg), tc, KP(0.02));
    }
  }
  // Hip roof (ridge along the longer side), overhang o, optional soffit colour so.
  function hip(F, a0, a1, b0, b1, E, R, o, rc, rk, so) {
    const A0 = a0 - o, A1 = a1 + o, B0 = b0 - o, B1 = b1 + o, la = a1 - a0 >= b1 - b0;
    const hs = Math.min(a1 - a0, b1 - b0) / 2, p = (R - E) / hs, Ee = E - o * p, Hs = hs + o, am = (a0 + a1) / 2, bm = (b0 + b1) / 2;
    if (la) {
      const r0 = [A0 + Hs, R, bm], r1 = [A1 - Hs, R, bm];
      q(F, [[A0, Ee, B1], [A1, Ee, B1], r1, r0], [0, 1, 1], rc, rk);
      q(F, [[A0, Ee, B0], [A1, Ee, B0], r1, r0], [0, 1, -1], rc, rk);
      q(F, [[A0, Ee, B0], [A0, Ee, B1], r0], [-1, 1, 0], rc, rk);
      q(F, [[A1, Ee, B0], [A1, Ee, B1], r1], [1, 1, 0], rc, rk);
    } else {
      const r0 = [am, R, B0 + Hs], r1 = [am, R, B1 - Hs];
      q(F, [[A0, Ee, B0], [A0, Ee, B1], r1, r0], [-1, 1, 0], rc, rk);
      q(F, [[A1, Ee, B0], [A1, Ee, B1], r1, r0], [1, 1, 0], rc, rk);
      q(F, [[A0, Ee, B0], [A1, Ee, B0], r0], [0, 1, -1], rc, rk);
      q(F, [[A0, Ee, B1], [A1, Ee, B1], r1], [0, 1, 1], rc, rk);
    }
    const f = Ee - 0.22;
    q(F, [[A0, f, B1], [A1, f, B1], [A1, Ee, B1], [A0, Ee, B1]], [0, 0, 1], c.trim, KP(0.02));
    q(F, [[A0, f, B0], [A1, f, B0], [A1, Ee, B0], [A0, Ee, B0]], [0, 0, -1], c.trim, KP(0.02));
    q(F, [[A0, f, B0], [A0, f, B1], [A0, Ee, B1], [A0, Ee, B0]], [-1, 0, 0], c.trim, KP(0.02));
    q(F, [[A1, f, B0], [A1, f, B1], [A1, Ee, B1], [A1, Ee, B0]], [1, 0, 0], c.trim, KP(0.02));
    if (so) {
      q(F, [[a0, f, b1], [a1, f, b1], [A1, f, B1], [A0, f, B1]], [0, -1, 0], so, KP(0.02));
      q(F, [[a0, f, b0], [a1, f, b0], [A1, f, B0], [A0, f, B0]], [0, -1, 0], so, KP(0.02));
      q(F, [[a0, f, b0], [a0, f, b1], [A0, f, B1], [A0, f, B0]], [0, -1, 0], so, KP(0.02));
      q(F, [[a1, f, b0], [a1, f, b1], [A1, f, B1], [A1, f, B0]], [0, -1, 0], so, KP(0.02));
    }
  }
  // Flat roof with a fascia band fh tall, overhang o.
  function flat(F, a0, a1, b0, b1, h, rc, fc, fh = 0.4, o = 0.15) {
    const A0 = a0 - o, A1 = a1 + o, B0 = b0 - o, B1 = b1 + o;
    q(F, [[A0, h, B0], [A1, h, B0], [A1, h, B1], [A0, h, B1]], [0, 1, 0], rc, KR(3));
    box(F, A0, A1, h - fh, h + 0.06, B0, B1, fc, KP(0.02), null, false, true);
  }
  function dormer(F, a, bf, w, h0, h1, rc, rk, wc) {
    const hw = w / 2, ap = h1 + hw * 0.9, k = KP(0.03);
    q(F, [[a - hw, h0, bf], [a + hw, h0, bf], [a + hw, h1, bf], [a, ap, bf], [a - hw, h1, bf]], [0, 0, 1], wc, k);
    for (const s of [-1, 1]) q(F, [[a + s * hw, h0, bf], [a + s * hw, h1, bf], [a + s * hw, h1, bf - 3], [a + s * hw, h0, bf - 3]], [s, 0, 0], wc, k);
    for (const s of [-1, 1]) q(F, [[a + s * (hw + 0.15), h1 - 0.14, bf + 0.2], [a, ap + 0.03, bf + 0.2], [a, ap + 0.03, bf - 3], [a + s * (hw + 0.15), h1 - 0.14, bf - 3]], [s, 1, 0], rc, rk);
    win(F, a, bf + 0.03, h0 + 0.22, h1 - 0.12, hw - 0.22, false, c.trim, ((hw - 0.22) * 2) / 3);
  }
  function chimney(F, a, b, h0, h1, cc) {
    box(F, a - 0.45, a + 0.45, h0, h1, b - 0.6, b + 0.6, cc, KW(sty(0)), [F.Y, 3, 0, 1], false);
    box(F, a - 0.55, a + 0.55, h1, h1 + 0.22, b - 0.7, b + 0.7, c.cast, KP(0.03), null, true, true);
  }
  const archP = (a, hw, h0, h1, b, arch) => {
    const p = [[a - hw, h0, b], [a + hw, h0, b]];
    if (arch) {
      const hc = h1 - hw;
      for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI; p.push([a + hw * Math.cos(t), hc + hw * Math.sin(t), b]); }
    } else p.push([a + hw, h1, b], [a - hw, h1, b]);
    return p;
  };
  // Glass panel (frame colour fc, mullions every ms, lit fraction at night).
  const win = (F, a, b, h0, h1, hw, arch, fc, ms = 0, lit = 0.5) => q(F, archP(a, hw, h0, h1, b, arch), [0, 0, 1], fc, KG, [ms, 0, F.Y + h0, lit]);
  function disc(F, a, h, b, r, cc, k, w = null, ry = r, n = 12) {
    const p = [];
    for (let i = 0; i < n; i++) { const t = (i / n) * TAU; p.push([a + r * Math.cos(t), h + ry * Math.sin(t), b]); }
    q(F, p, [0, 0, 1], cc, k, w);
  }
  function oculus(F, a, h, b, r, ry = r) {
    disc(F, a, h, b, r + 0.12, c.trim, KP(0.02), null, ry + 0.12);
    disc(F, a, h, b + 0.02, r, c.trim, KG, [r * 0.7, 0, F.Y + h - ry, 0.4], ry);
  }
  function door(F, a, b, w, h, cc, o = {}) {
    const hw = w / 2, top = h + (o.fan ? hw + 0.08 : 0);
    if (o.sur) {
      const s = o.sw ?? 0.24;
      q(F, archP(a, hw + s, -0.05, top + s, b + 0.04, o.arch || o.fan), [0, 0, 1], o.sur, o.stone ? KS(0) : KP(0.03));
    }
    q(F, archP(a, hw, 0, h, b + 0.08, o.arch), [0, 0, 1], cc, KP(0.05));
    if (o.fan) win(F, a, b + 0.07, h + 0.06, h + 0.06 + hw, hw, true, c.trim, 0, 0.8);
    if (o.lamp !== false) for (const s of [-1, 1]) box(F, a + s * (hw + 0.5) - 0.1, a + s * (hw + 0.5) + 0.1, h - 0.75, h - 0.35, b + 0.05, b + 0.24, c.lamp, KP(0, 0, 1.6));
  }
  function column(F, a, b, r, h0, h1, cc, sq = false) {
    box(F, a - r * 1.3, a + r * 1.3, h0, h0 + 0.28, b - r * 1.3, b + r * 1.3, cc, KP(0.03));
    if (sq) box(F, a - r, a + r, h0 + 0.28, h1 - 0.3, b - r, b + r, cc, KP(0.03), null, false);
    else cyl(F, a, b, r, h0 + 0.28, h1 - 0.3, 10, cc, KP(0.03));
    box(F, a - r * 1.4, a + r * 1.4, h1 - 0.3, h1, b - r * 1.4, b + r * 1.4, cc, KP(0.03), null, false, true);
    col.addCircle(F.x(a, b), F.z(a, b), r + 0.04, { top: F.Y + h1, bottom: F.Y + h0 - 1, id: 'frat_row:column', walkable: false }, 8);
  }
  // Prism (or arc of one) around (a, b): angle t measured from +a toward +b.
  function cyl(F, a, b, r, h0, h1, n, cc, k, w = null, top = false, t0 = 0, t1 = TAU) {
    const P = (t) => [a + Math.cos(t) * r, b + Math.sin(t) * r];
    for (let i = 0; i < n; i++) {
      const ta = t0 + ((t1 - t0) * i) / n, tb = t0 + ((t1 - t0) * (i + 1)) / n, tm = (ta + tb) / 2, p0 = P(ta), p1 = P(tb);
      q(F, [[p0[0], h0, p0[1]], [p1[0], h0, p1[1]], [p1[0], h1, p1[1]], [p0[0], h1, p0[1]]], [Math.cos(tm), 0, Math.sin(tm)], cc, k, w);
    }
    if (top) {
      const p = [];
      for (let i = 0; i <= n; i++) { if (i === n && t1 - t0 >= TAU - 1e-6) break; const pp = P(t0 + ((t1 - t0) * i) / n); p.push([pp[0], h1, pp[1]]); }
      q(F, p, [0, 1, 0], cc, k, w);
    }
  }
  function cone(F, a, b, r, h0, h1, n, cc, k, th = 0) {
    for (let i = 0; i < n; i++) {
      const ta = th + (i / n) * TAU, tb = th + ((i + 1) / n) * TAU, tm = (ta + tb) / 2;
      q(F, [[a + Math.cos(ta) * r, h0, b + Math.sin(ta) * r], [a + Math.cos(tb) * r, h0, b + Math.sin(tb) * r], [a, h1, b]], [Math.cos(tm), 0.6, Math.sin(tm)], cc, k);
    }
  }
  // Ring-shaped ceiling (soffit) between radii r0 and r1, facing down.
  function annulus(F, a, b, r0, r1, h, n, cc) {
    for (let i = 0; i < n; i++) {
      const ta = (i / n) * TAU, tb = ((i + 1) / n) * TAU, P = (t, r) => [a + Math.cos(t) * r, h, b + Math.sin(t) * r];
      q(F, [P(ta, r0), P(tb, r0), P(tb, r1), P(ta, r1)], [0, -1, 0], cc, KP(0.02));
    }
  }
  function beam(F, p0, p1, wd, cc) {
    const A0 = F.p(p0[0], p0[1], p0[2]), A1 = F.p(p1[0], p1[1], p1[2]);
    const dx = A1[0] - A0[0], dz = A1[2] - A0[2], l = Math.hypot(dx, dz) || 1, sx = (-dz / l) * (wd / 2), sz = (dx / l) * (wd / 2), h = wd / 2;
    const P = (pt, s, v) => [pt[0] + sx * s, pt[1] + h * v, pt[2] + sz * s];
    B.face([P(A0, -1, 1), P(A0, 1, 1), P(A1, 1, 1), P(A1, -1, 1)], [0, 1, 0], cc, KP(0.02));
    B.face([P(A0, -1, -1), P(A0, 1, -1), P(A1, 1, -1), P(A1, -1, -1)], [0, -1, 0], cc, KP(0.02));
    B.face([P(A0, 1, -1), P(A0, 1, 1), P(A1, 1, 1), P(A1, 1, -1)], [sx, 0, sz], cc, KP(0.02));
    B.face([P(A0, -1, -1), P(A0, -1, 1), P(A1, -1, 1), P(A1, -1, -1)], [-sx, 0, -sz], cc, KP(0.02));
  }
  // Cut-out railing panel between two points; pattern 0 balusters, 1 Chinese Chippendale, 2 posts and chain, 3 pickets.
  const rail = (F, a0, b0, a1, b1, h0, h1, cc, pat = 0, sp = 0.13) =>
    qc(F, [[a0, h0, b0], [a1, h0, b1], [a1, h1, b1], [a0, h1, b0]], [b1 - b0, 0, a0 - a1], cc, [RAIL, 0, 0, pat], [F.Y + h0, F.Y + h1, sp, 0]);
  function cbox(F, a0, a1, b0, b1, top, bot, id, walkable = true) {
    col.addBox(F.x((a0 + a1) / 2, (b0 + b1) / 2), F.z((a0 + a1) / 2, (b0 + b1) / 2), Math.abs(a1 - a0) / 2, Math.abs(b1 - b0) / 2, F.yaw,
      { top: F.Y + top, bottom: F.Y + bot, id: 'frat_row:' + id, walkable });
  }
  function cpoly(F, pts, top, id) {
    const r = [];
    for (const [a, b] of pts) r.push(F.x(a, b), F.z(a, b));
    const n = r.length / 2;
    let ar = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; ar += r[2 * i] * r[2 * j + 1] - r[2 * j] * r[2 * i + 1]; }
    const out = [];
    for (let i = 0; i < n; i++) { const k = ar < 0 ? n - 1 - i : i; out.push(r[2 * k], r[2 * k + 1]); }
    col.addPolygon(new Float32Array(out), { top: F.Y + top, bottom: F.yb - 2, id: 'frat_row:' + id });
  }
  function ringCol(F, top, drop = []) {
    const r = F.b.ring, out = [];
    for (let i = 0; i < r.length / 2; i++) if (!drop.includes(i)) out.push(r[2 * i], r[2 * i + 1]);
    col.addPolygon(new Float32Array(out), { top: F.Y + top, bottom: F.yb - 2, id: 'frat_row:' + F.id });
  }
  const clear = (F, a0, a1, b0, b1) => ctx.treeless.push(new Float32Array([F.x(a0, b0), F.z(a0, b0), F.x(a1, b0), F.z(a1, b0), F.x(a1, b1), F.z(a1, b1), F.x(a0, b1), F.z(a0, b1)]));
  // Steps from (a, b) at floor height hTop down along (da, db) until they meet the ground; one walkable box per tread.
  function flight(F, a, b, da, db, w, hTop, cc, rails = false) {
    const rise = 0.17, rn = 0.3, ha = (Math.abs(da) * rn) / 2 + (Math.abs(db) * w) / 2, hb = (Math.abs(db) * rn) / 2 + (Math.abs(da) * w) / 2;
    let end = null;
    for (let j = 1; j < 40; j++) {
      const s = (j - 0.5) * rn, ca = a + da * s, cb = b + db * s, yt = hTop - j * rise;
      if (yt < F.g(ca, cb) + 0.05) break;
      const gs = [F.g(ca - ha, cb - hb), F.g(ca + ha, cb + hb), F.g(ca - ha, cb + hb), F.g(ca + ha, cb - hb)];
      box(F, ca - ha, ca + ha, Math.min(...gs) - 0.4, yt, cb - hb, cb + hb, cc, KP(-0.04));
      // A tread that barely clears the slope gets no collider: the player lifts onto ledges > 5 cm above the ground
      // ahead, but resolve() blocks anything > 5 cm above the feet, so a 1-7 cm ledge would trap a walker.
      if (yt >= Math.max(...gs) + 0.07) cbox(F, ca - ha, ca + ha, cb - hb, cb + hb, yt, yt - 3, 'steps');
      end = [ca + (da * rn) / 2, yt, cb + (db * rn) / 2];
    }
    if (rails && end) {
      for (const s of [-1, 1]) {
        const oa = Math.abs(db) * s * (w / 2 - 0.06), ob = Math.abs(da) * s * (w / 2 - 0.06);
        beam(F, [a + oa, hTop + 0.92, b + ob], [end[0] + oa, end[1] + 0.92, end[2] + ob], 0.05, c.iron);
        for (const p of [[a + oa, hTop, b + ob], [end[0] + oa, end[1], end[2] + ob]]) box(F, p[0] - 0.03, p[0] + 0.03, p[1], p[1] + 0.94, p[2] - 0.03, p[2] + 0.03, c.iron, KP(0.02), null, false);
      }
    }
    return end;
  }
  // Straight wall along a or b, stepped every <= 3 m to follow the ground; hh above the higher end. Optional cap / rail.
  function gwall(F, a0, b0, a1, b1, hh, th, cc, k, cap, railC, id = 'wall') {
    const len = Math.hypot(a1 - a0, b1 - b0), n = Math.max(1, Math.ceil(len / 3)), alA = Math.abs(b1 - b0) < 1e-6;
    for (let i = 0; i < n; i++) {
      const sa0 = a0 + ((a1 - a0) * i) / n, sa1 = a0 + ((a1 - a0) * (i + 1)) / n, sb0 = b0 + ((b1 - b0) * i) / n, sb1 = b0 + ((b1 - b0) * (i + 1)) / n;
      const g0 = F.g(sa0, sb0), g1 = F.g(sa1, sb1), top = Math.max(g0, g1) + hh, bot = Math.min(g0, g1) - 0.4;
      const ea = alA ? 0 : th / 2, eb = alA ? th / 2 : 0;
      const A0 = Math.min(sa0, sa1) - ea, A1 = Math.max(sa0, sa1) + ea, B0 = Math.min(sb0, sb1) - eb, B1 = Math.max(sb0, sb1) + eb;
      box(F, A0, A1, bot, top, B0, B1, cc, k);
      let t2 = top;
      if (cap) { box(F, A0 - (alA ? 0 : 0.05), A1 + (alA ? 0 : 0.05), top, top + 0.1, B0 - (alA ? 0.05 : 0), B1 + (alA ? 0.05 : 0), cap, KP(0.03)); t2 += 0.1; }
      if (railC) rail(F, sa0, sb0, sa1, sb1, t2, t2 + 0.7, railC, 3, 0.12);
      cbox(F, A0, A1, B0, B1, t2, bot - 2, id);
    }
  }
  const hedge = (F, a0, b0, a1, b1, hh, th) => gwall(F, a0, b0, a1, b1, hh, th, c.hedge, KP(0.35), null, null, 'hedge');
  function chain(F, a0, b0, a1, b1, hh) {
    const len = Math.hypot(a1 - a0, b1 - b0), n = Math.max(1, Math.ceil(len / 7.2));
    for (let i = 0; i < n; i++) {
      const sa0 = a0 + ((a1 - a0) * i) / n, sa1 = a0 + ((a1 - a0) * (i + 1)) / n, sb0 = b0 + ((b1 - b0) * i) / n, sb1 = b0 + ((b1 - b0) * (i + 1)) / n;
      const g0 = F.g(sa0, sb0), g1 = F.g(sa1, sb1);
      rail(F, sa0, sb0, sa1, sb1, Math.min(g0, g1) - 0.05, Math.max(g0, g1) + hh, c.iron, 2, 2.4);
    }
  }
  function lamp(F, a, b, hp = 3.6) {
    const g = F.g(a, b);
    box(F, a - 0.16, a + 0.16, g - 0.3, g + 0.35, b - 0.16, b + 0.16, c.iron, KP(0.03));
    box(F, a - 0.06, a + 0.06, g + 0.35, g + hp, b - 0.06, b + 0.06, c.iron, KP(0.03), null, false);
    box(F, a - 0.2, a + 0.2, g + hp, g + hp + 0.06, b - 0.2, b + 0.2, c.iron, KP(0.03), null, true, true);
    box(F, a - 0.15, a + 0.15, g + hp + 0.06, g + hp + 0.56, b - 0.15, b + 0.15, c.lamp, KP(0, 0, 2.0), null, false);
    cone(F, a, b, 0.28, g + hp + 0.56, g + hp + 0.82, 4, c.iron, KP(0.03), Math.PI / 4);
    col.addCircle(F.x(a, b), F.z(a, b), 0.18, { top: F.Y + g + hp, bottom: F.Y + g - 1, id: 'frat_row:lamp', walkable: false }, 6);
  }
  // US flag: hoist at a, flying toward +a in the plane b.
  function flag(F, a, b, h0, h1, len) {
    B.face([F.p(a, h0, b), F.p(a + len, h0, b), F.p(a + len, h1, b), F.p(a, h1, b)], F.v(0, 0, 1), c.trim, [FLAG, 0, 0, 0], null, null,
      [[FLAG, 0, 0, 0], [FLAG, 1, 0, 0], [FLAG, 1, 1, 0], [FLAG, 0, 1, 0]]);
  }
  // Flag hung vertically (union top left as seen from +b), top at htop.
  function vflag(F, a, b, htop, wv, hv) {
    B.face([F.p(a - wv / 2, htop - hv, b), F.p(a + wv / 2, htop - hv, b), F.p(a + wv / 2, htop, b), F.p(a - wv / 2, htop, b)], F.v(0, 0, 1), c.trim, [FLAG, 0, 0, 0], null, null,
      [[FLAG, 1, 1, 0], [FLAG, 1, 0, 0], [FLAG, 0, 0, 0], [FLAG, 0, 1, 0]]);
  }
  function flagpole(F, a, b, hp) {
    const g = F.g(a, b), top = g + hp;
    cyl(F, a, b, 0.06, g - 0.2, top, 6, c.pole, KP(0.02));
    box(F, a - 0.09, a + 0.09, top, top + 0.16, b - 0.09, b + 0.09, c.gold, KP(0.02));
    flag(F, a + 0.07, b, top - 1.15, top - 0.12, 1.85);
    col.addCircle(F.x(a, b), F.z(a, b), 0.1, { top: F.Y + top, bottom: F.Y + g - 1, id: 'frat_row:flagpole', walkable: false }, 6);
  }
  function couch(F, a, b, h, cc) {
    box(F, a - 0.95, a + 0.95, h, h + 0.44, b, b + 0.85, cc, KP(0.12));
    box(F, a - 0.95, a + 0.95, h + 0.44, h + 0.88, b, b + 0.24, cc, KP(0.12));
    for (const s of [-1, 1]) box(F, a + s * 0.95 - 0.12, a + s * 0.95 + 0.12, h + 0.44, h + 0.64, b, b + 0.85, cc, KP(0.12));
  }
  function rocker(F, a, b, h, cc) {
    box(F, a - 0.24, a + 0.24, h, h + 0.36, b + 0.06, b + 0.5, cc, KP(0.04));
    box(F, a - 0.28, a + 0.28, h + 0.36, h + 0.46, b, b + 0.56, cc, KP(0.04));
    box(F, a - 0.28, a + 0.28, h + 0.46, h + 1.06, b, b + 0.07, cc, KP(0.04));
  }
  function picnic(F, a, b, h) {
    const w = C('#7C6248');
    box(F, a - 0.9, a + 0.9, h + 0.7, h + 0.77, b - 0.38, b + 0.38, w, KP(0.1), null, true, true);
    box(F, a - 0.7, a + 0.7, h, h + 0.7, b - 0.05, b + 0.05, w, KP(0.1), null, false);
    for (const s of [-1, 1]) box(F, a - 0.9, a + 0.9, h + 0.4, h + 0.46, b + s * 0.66 - 0.13, b + s * 0.66 + 0.13, w, KP(0.1), null, true, true);
  }
  const textW = (text, size, sans) => {
    let w = 0;
    [...text].forEach((ch, i) => { const g = A.map.get((sans ? 'n' : 's') + ch) || A.map.get('s' + ch); w += (g ? g.adv : 0.45) * size + (i ? 0.12 * size : 0); });
    return w;
  };
  // Letters centred at (a, h) on the plane b (facing +b), reading toward +a; o.vertical stacks them downward.
  function word(F, text, a, h, b, size, cc, o = {}) {
    const set = o.sans ? 'n' : 's', tr = o.track ?? 0.12, dep = o.depth ?? 0.04, glow = o.glow ?? 0.12;
    const gs = [...text].map((ch) => (ch === ' ' ? null : A.map.get(set + ch) || A.map.get('s' + ch) || null));
    const adv = (g) => (g ? g.adv : 0.45) * size;
    let W = 0;
    gs.forEach((g, i) => { W += adv(g) + (i ? tr * size : 0); });
    const pitch = size * 1.3, dk = cc.clone().multiplyScalar(0.35);
    let x = a - W / 2;
    gs.forEach((g, i) => {
      let ca = a, ch = h;
      if (o.vertical) ch = h + ((gs.length - 1) / 2 - i) * pitch;
      else { ca = x + adv(g) / 2; x += adv(g) + tr * size; }
      if (!g) return;
      const S = (g.k * size) / 2, cx = g.i % 8, cy = Math.floor(g.i / 8);
      const uv = [[cx / 8, 1 - (cy + 1) / 8], [(cx + 1) / 8, 1 - (cy + 1) / 8], [(cx + 1) / 8, 1 - cy / 8], [cx / 8, 1 - cy / 8]];
      if (dep > 0.015) {
        const sa = 0.03 * size, sh = -0.04 * size, sb = b + dep * 0.4;
        qc(F, [[ca - S + sa, ch - S + sh, sb], [ca + S + sa, ch - S + sh, sb], [ca + S + sa, ch + S + sh, sb], [ca - S + sa, ch + S + sh, sb]], [0, 0, 1], dk, [GLYPH, 0, 0, 0], null, uv);
      }
      qc(F, [[ca - S, ch - S, b + dep], [ca + S, ch - S, b + dep], [ca + S, ch + S, b + dep], [ca - S, ch + S, b + dep]], [0, 0, 1], cc, [GLYPH, glow, 0, 0], null, uv);
    });
  }

  // ================================================================ the 19 photographed houses
  // ---------------------------------------------------------------- Chi Phi, 720 Fowler (1929, National Register)
  run('chi phi', () => {
    const F = H('w42706669', 4, 1.2);
    if (!F) return;
    const br = C('#9A4838'), sl = C('#5F6468'), k = KW(sty(0, 0, 0, 0, 1, 2)), w = [F.Y, 3.15, 2, 2.9], kr = KR(1);
    walls(F, -9.9, 9.9, -9.0, 0, 6.3, br, k, w);
    gable(F, -9.9, 9.9, -9.0, 0, 6.3, 11.3, 0, 0.35, sl, kr, 3, br, k, w);
    walls(F, 9.9, 14.3, -7.7, -1.1, 4.2, br, KW(sty(0, 0, 0, 1, 1, 1)), [F.Y, 3.4, 1, 2.2], 1 | 2 | 8);
    hip(F, 9.9, 14.3, -7.7, -1.1, 4.2, 6.2, 0.3, sl, kr);
    walls(F, -6.0, 10.1, -13.3, -9.0, 6.0, br, k, w, 2 | 4 | 8);
    hip(F, -6.0, 10.1, -13.3, -9.0, 6.0, 7.8, 0.3, sl, kr);
    walls(F, -8.5, 3.3, -21.9, -13.3, 6.0, br, k, w, 2 | 4 | 8);
    gable(F, -8.5, 3.3, -21.9, -12.6, 6.0, 9.6, 1, 0.3, sl, kr, 1, br, k, w);
    // off-centre front gable: gold letters either side of a slit window, arched oak door in a stone surround
    walls(F, -5.4, -0.2, -0.4, 0.5, 6.3, br, k, w, 1 | 4 | 8);
    gable(F, -5.4, -0.2, -4.6, 0.5, 6.3, 10.3, 1, 0.25, sl, kr, 2, br, k, w);
    win(F, -2.8, 0.53, 6.75, 8.75, 0.11, false, c.cast);
    word(F, 'Χ', -3.75, 7.55, 0.5, 0.8, c.gold);
    word(F, 'Φ', -1.85, 7.55, 0.5, 0.8, c.gold);
    door(F, -2.8, 0.5, 1.15, 2.55, c.oak, { arch: true, sur: c.cast, sw: 0.32 });
    for (const a of [-7.2, 2.7, 6.0]) dormer(F, a, -0.8, 1.7, 7.15, 8.45, sl, kr, c.trim);
    chimney(F, -9.1, -4.5, 6.0, 12.6, br);
    chimney(F, 7.9, -4.5, 6.0, 12.6, br);
    // stoop, the long stair down the lawn, stone wall and hedges by the sidewalk
    box(F, -4.4, -1.2, F.g(-2.8, 1.4) - 0.5, 0, 0.5, 2.2, c.conc, KP(-0.05));
    cbox(F, -4.4, -1.2, 0.5, 2.2, 0, -3, 'chiphi');
    flight(F, -2.8, 2.2, 0, 1, 2.0, 0, c.conc, true);
    gwall(F, -11.5, 12.4, -4.1, 12.4, 0.6, 0.45, c.granite, KS(1));
    gwall(F, -1.5, 12.4, 11.5, 12.4, 0.6, 0.45, c.granite, KS(1));
    hedge(F, -11.0, 11.4, -4.6, 11.4, 0.9, 0.9);
    hedge(F, -1.0, 11.4, 11.0, 11.4, 0.9, 0.9);
    ringCol(F, 6.3);
    cbox(F, -5.4, -0.2, -0.4, 0.5, 6.3, F.lo - 2, 'chiphi');
    clear(F, -10, 10, 0, 13);
  });

  // ---------------------------------------------------------------- Alpha Tau Omega, 205 4th St (Tudor, four gables)
  run('ato', () => {
    const F = H('w42706611', 1, 0.6);
    if (!F) return;
    const br = C('#8E4A3B'), sl = C('#6B6862'), k = KW(sty(0, 1, 0, 0, 1, 1)), w = [F.Y, 3.1, 2, 2.6], kr = KR(1);
    walls(F, -10.5, 10.5, -12.7, 0, 6.0, br, k, w, 1 | 2 | 8);
    gable(F, -10.5, 10.5, -12.7, 0, 6.0, 12.3, 0, 0.35, sl, kr, 2, br, k, w);
    walls(F, -17.0, -10.5, -11.1, 4.9, 6.0, br, k, w);
    gable(F, -17.0, -10.5, -11.1, 4.9, 6.0, 11.6, 1, 0.35, sl, kr, 3, br, k, w);
    walls(F, -9.6, -6.4, -0.2, 0.4, 6.0, br, k, w, 1 | 4 | 8);
    gable(F, -9.6, -6.4, -5.0, 0.4, 6.0, 9.5, 1, 0.25, sl, kr, 2, br, k, w);
    walls(F, -3.5, 1.5, -0.2, 0.4, 6.0, br, k, w, 1 | 4 | 8);
    gable(F, -3.5, 1.5, -6.0, 0.4, 6.0, 10.6, 1, 0.3, sl, kr, 2, br, k, w);
    walls(F, 4.6, 10.5, -0.5, 0.7, 6.0, br, k, w, 1 | 4 | 8);
    gable(F, 4.6, 10.5, -6.3, 0.7, 6.0, 11.7, 1, 0.35, sl, kr, 2, br, k, w);
    win(F, -13.75, 4.93, 7.0, 8.9, 0.42, true, c.cast, 0.28);
    win(F, 7.55, 0.73, 7.0, 9.2, 0.48, true, c.cast, 0.32);
    word(F, 'ΑΤΩ', -1.0, 7.5, 0.43, 0.72, C('#2A2522'));
    for (const a of [-5.0, 3.05]) dormer(F, a, -1.1, 1.3, 7.05, 8.2, sl, kr, br);
    door(F, -5.0, 0, 1.2, 2.6, c.oak, { arch: true, sur: c.cast, sw: 0.38 });
    flight(F, -5.0, 0, 0, 1, 1.8, 0, c.conc);
    // green steel fire stair at the east end
    const gr = C('#2F4A3A'), kg = KP(0.03);
    for (const [pa, pb] of [[10.8, -8.8], [13.6, -8.8], [10.8, -3.2], [13.6, -3.2]]) box(F, pa - 0.07, pa + 0.07, F.g(pa, pb) - 0.3, 9.9, pb - 0.07, pb + 0.07, gr, kg);
    for (const lv of [3.1, 6.2, 9.3]) {
      box(F, 10.7, 13.7, lv - 0.12, lv, -8.9, -3.1, gr, kg, null, true, true);
      rail(F, 13.7, -8.9, 13.7, -3.1, lv, lv + 1.0, gr, 0, 0.12);
      rail(F, 10.7, -3.1, 13.7, -3.1, lv, lv + 1.0, gr, 0, 0.12);
      rail(F, 10.7, -8.9, 13.7, -8.9, lv, lv + 1.0, gr, 0, 0.12);
      beam(F, [12.2, lv - 3.0, -8.5], [12.2, lv, -3.5], 0.3, gr);
    }
    cbox(F, 10.6, 13.8, -9.0, -3.0, 9.9, -3, 'ato', false);
    flagpole(F, -7.6, 5.5, 8.5);
    hedge(F, 4.8, 1.7, 10.4, 1.7, 1.1, 1.0);
    chain(F, -20, 28.6, -6.6, 28.6, 0.75);
    chain(F, -3.4, 28.6, 14, 28.6, 0.75);
    ringCol(F, 6.0);
    clear(F, -17, 14, 0, 6);
  });

  // ---------------------------------------------------------------- Beta Theta Pi, 764 Fowler (Georgian, giant portico)
  run('beta', () => {
    const F = H('w42706636', 2, 1.0);
    if (!F) return;
    const br = C('#9A4B3B'), rf = C('#6A6D70'), k = KW(sty(0, 0, 1, 0, 1, 1)), w = [F.Y, 3.2, 2, 2.7], kr = KR(0);
    walls(F, -6.8, 6.8, -14.5, -3.0, 7.0, br, k, w, 1 | 2);
    gable(F, -6.8, 6.8, -14.5, -3.0, 7.0, 12.4, 0, 0.3, rf, kr, 3, br, k, w);
    for (const sg of [-1, 1]) {
      const a0 = sg < 0 ? -11.5 : 6.8, a1 = sg < 0 ? -6.8 : 11.5;
      walls(F, a0, a1, -14.5, 0, 6.6, br, k, [F.Y, 3.2, 2, 2.2]);
      gable(F, a0, a1, -14.5, 0, 6.6, 9.4, 1, 0.3, rf, kr, 3, br, k, w);
      win(F, sg * 9.15, 0.03, 7.0, 8.55, 0.42, true, c.trim);
    }
    walls(F, 11.5, 18.9, -13.0, -2.1, 6.0, br, k, w, 1 | 2 | 8);
    hip(F, 11.5, 18.9, -13.0, -2.1, 6.0, 8.4, 0.3, rf, kr);
    walls(F, -18.6, -11.5, -18.3, -2.3, 6.0, br, k, w, 1 | 2 | 4);
    hip(F, -18.6, -11.5, -18.3, -2.3, 6.0, 8.6, 0.3, rf, kr);
    // two-storey portico: two big square columns, slender round ones at the ends, flat entablature with a deep cornice;
    // three lettered dormers standing clear of the cornice
    box(F, -6.8, 6.8, F.g(0, 0) - 0.5, 0, -3.0, 0.3, c.brickD, KP(0.05));
    cbox(F, -6.8, 6.8, -3.0, 0.3, 0, -3, 'beta');
    for (const a of [-2.3, 2.3]) column(F, a, -0.4, 0.38, 0, 6.2, c.trim, true);
    for (const a of [-6.45, 6.45]) column(F, a, -0.4, 0.2, 0, 6.2, c.trim);
    box(F, -6.8, 6.8, 6.2, 7.0, -3.0, 0.2, c.trim, KP(0.02), null, false, true);
    box(F, -7.05, 7.05, 7.0, 7.35, -3.0, 0.5, c.trim, KP(0.02), null, true, true);
    for (const [a, ch] of [[-3.4, 'Β'], [0, 'Θ'], [3.4, 'Π']]) {
      dormer(F, a, -3.4, 1.6, 7.3, 9.3, rf, kr, c.trim);
      word(F, ch, a, 9.6, -3.4, 0.4, C('#2C3140'), { depth: 0.03 });
    }
    door(F, 0, -3.0, 1.3, 2.6, C('#2E3B4E'), { fan: true, sur: c.trim });
    word(F, 'ΒΘΠ', 0, 3.75, -2.98, 0.6, c.trim);
    flight(F, 0, 0.3, 0, 1, 3.4, 0, c.brickD, true);
    couch(F, -4.3, -2.6, 0, C('#A3262A'));
    flagpole(F, 8.5, 9.0, 8.5);
    gwall(F, -18, 12.6, -2.0, 12.6, 0.7, 0.5, c.granite, KS(1));
    gwall(F, 2.0, 12.6, 18, 12.6, 0.7, 0.5, c.granite, KS(1));
    cpoly(F, [[18.9, -2.1], [11.5, -2.1], [11.5, 0], [6.8, 0], [6.8, -3.0], [-6.8, -3.0], [-6.8, 0], [-11.5, 0], [-11.5, -2.3], [-18.6, -2.3],
      [-18.4, -18.3], [-11.2, -18.2], [-11.2, -19.9], [-8.8, -20.0], [-8.2, -14.7], [-3.0, -14.7], [-3.0, -13.5], [3.5, -13.6], [3.5, -14.5],
      [10.6, -14.5], [10.7, -12.8], [18.9, -13.0]], 7.0, 'beta');
    clear(F, -12, 12, -3, 12);
  });

  // ---------------------------------------------------------------- Pi Kappa Alpha, 260 Ferst (fluted Ionic portico)
  run('pike', () => {
    const F = H('w42830320', 14, 0.9);
    if (!F) return;
    const br = C('#A04F3C'), rf = C('#3D4045'), k = KW(sty(0, 0, 0, 0, 1, 1)), w = [F.Y, 3.4, 2, 2.8], kr = KR(0);
    walls(F, -9.2, 9.2, -25.5, -3.6, 7.0, br, k, w, 1 | 2);
    walls(F, -14.1, -9.2, -25.5, -4.6, 7.0, br, k, w);
    walls(F, 9.2, 14.2, -25.5, -4.6, 7.0, br, k, w);
    hip(F, -14.1, 14.2, -25.5, -3.6, 7.0, 10.0, 0.45, rf, kr);
    // behind the columns: white centre bay (fanlit door, window above), brick side bays (French door, window above);
    // round windows in the brick beside the outer columns
    wallq(F, -1.55, 1.55, -3.57, F.lo, 3.4, c.trim, KW(sty(1, 0, 0, 0, 0, 1)), [F.Y, 3.4, 0, 3.1]);
    wallq(F, -1.55, 1.55, -3.57, 3.4, 6.2, c.trim, KW(sty(1, 0, 0, 0, 0, 1)), [F.Y, 3.4, 2, 3.1]);
    for (const [a0, a1] of [[-5.1, -1.55], [1.55, 5.1]]) { wallq(F, a0, a1, -3.57, F.lo, 3.4, br, KW(sty(0)), [F.Y, 3.4, 0, 3.1]); wallq(F, a0, a1, -3.57, 3.4, 6.2, br, k, [F.Y, 3.4, 2, 3.1]); }
    door(F, 0, -3.57, 1.1, 2.5, C('#2B2D30'), { fan: true, sur: c.trim, sw: 0.18 });
    for (const a of [-3.33, 3.33]) { win(F, a, -3.54, 0.0, 2.6, 0.5, false, c.trim, 0.33, 0.6); win(F, a, -3.54, 2.75, 3.15, 0.5, false, c.trim, 0.33, 0.6); }
    for (const a of [-5.95, 5.95]) oculus(F, a, 1.9, -3.57, 0.34);
    box(F, -5.6, 5.6, F.g(0, 0) - 0.5, 0, -3.6, 0.45, c.brickR, KP(0.05));
    cbox(F, -5.6, 5.6, -3.6, 0.45, 0, -3, 'pike');
    for (const a of [-4.55, -1.55, 1.55, 4.55]) column(F, a, -0.4, 0.36, 0, 6.2, c.trim);
    box(F, -5.35, 5.35, 6.2, 7.2, -3.6, 0.05, c.trim, KP(0.02), null, false, true);
    gable(F, -5.35, 5.35, -6.0, 0.05, 7.2, 9.2, 1, 0.3, rf, kr, 2, c.trim, KP(0.02), null);
    oculus(F, 0, 8.05, 0.08, 0.36);
    word(F, 'ΠΚΑ', 0, 6.7, 0.07, 0.62, c.navy);
    flight(F, 0, 0.45, 0, 1, 4.6, 0, c.brickR, true);
    for (const a of [-3.0, 3.0]) rocker(F, a, -2.2, 0, c.trim);
    ringCol(F, 7.0, [14, 15]);
    clear(F, -6, 6, -3.6, 8);
  });

  // ---------------------------------------------------------------- Pi Kappa Phi, 220 Ferst (stucco Ionic temple)
  run('pi kapp', () => {
    const F = H('w42706609', 24, 1.4);
    if (!F) return;
    const st = C('#E6DFD2'), rf = C('#3B3E44'), k = KW(sty(1, 0, 0, 1, 1, 1, 1)), w = [F.Y, 3.6, 2, 2.8], kr = KR(0);
    walls(F, -8.8, 8.8, -15.5, -2.8, 7.6, st, k, w, 1 | 2);
    walls(F, -12.2, -8.8, -15.5, -3.5, 7.6, st, k, w, 1 | 2 | 4);
    walls(F, 8.8, 12.2, -15.5, -3.5, 7.6, st, k, w, 1 | 2 | 8);
    hip(F, -12.2, 12.2, -15.5, -2.8, 7.6, 10.7, 0.5, rf, kr);
    walls(F, -14.8, -12.2, -15.6, -7.4, 6.4, st, k, w, 1 | 2 | 4);
    hip(F, -14.8, -12.2, -15.6, -7.4, 6.4, 7.5, 0.3, rf, kr);
    walls(F, 12.2, 14.8, -15.4, -7.4, 6.4, st, k, w, 1 | 2 | 8);
    hip(F, 12.2, 14.8, -15.4, -7.4, 6.4, 7.5, 0.3, rf, kr);
    walls(F, -11.4, -4.3, -26.3, -15.5, 6.4, st, k, w, 2 | 4 | 8);
    hip(F, -11.4, -4.3, -26.3, -15.5, 6.4, 8.6, 0.3, rf, kr);
    // tetrastyle portico, oval window in the pediment, double stair running out to the sides
    box(F, -4.4, 4.4, F.g(0, 0) - 0.5, 0, -2.8, 0.3, c.stone2, KS(0));
    box(F, -2.0, 2.0, F.g(0, 1) - 0.5, 0, 0.3, 1.9, c.stone2, KS(0));
    cbox(F, -4.4, 4.4, -2.8, 0.3, 0, -3, 'pikapp');
    cbox(F, -2.0, 2.0, 0.3, 1.9, 0, -3, 'pikapp');
    for (const a of [-3.7, -1.25, 1.25, 3.7]) column(F, a, -0.4, 0.34, 0, 6.4, c.trim);
    box(F, -4.45, 4.45, 6.4, 7.4, -2.8, 0.05, c.trim, KP(0.02), null, false, true);
    gable(F, -4.45, 4.45, -5.0, 0.05, 7.4, 9.1, 1, 0.3, rf, kr, 2, c.trim, KP(0.02), null);
    oculus(F, 0, 8.0, 0.07, 0.5, 0.3);
    word(F, 'ΠΚΦ', 0, 6.9, 0.07, 0.58, c.navy);
    door(F, 0, -2.8, 1.3, 2.8, C('#3A2A22'), { fan: true, sur: c.trim });
    flight(F, 2.0, 1.1, 1, 0, 1.5, 0, c.stone2, true);
    flight(F, -2.0, 1.1, -1, 0, 1.5, 0, c.stone2, true);
    rail(F, -2.0, 1.88, 2.0, 1.88, 0, 0.95, c.iron, 3, 0.12);
    lamp(F, 0, 7.0);
    ringCol(F, 7.6, [24, 25]);
    clear(F, -7, 7, -2.8, 8);
  });

  // ---------------------------------------------------------------- Phi Mu, 240 Ferst (Georgian, Tuscan portico, balcony)
  run('phi mu', () => {
    const F = H('w42830212', 2, 0.7);
    if (!F) return;
    const br = C('#A2533F'), rf = C('#3E4146'), k = KW(sty(0, 0, 5, 0, 1, 1)), w = [F.Y, 3.25, 3, 2.7], kr = KR(0);
    walls(F, -5.3, 5.3, -13.1, 0, 9.9, br, k, w, 1 | 4 | 8);
    // recessed front behind the right portico bay: one ground-floor window under the oculus, then a column of windows
    wallq(F, 5.3, 9.0, -1.1, F.lo, 9.9, br, k, [F.Y, 3.25, 1, 2.7]);
    wallq(F, 9.0, 12.4, -1.1, F.lo, 9.9, br, k, w);
    walls(F, -5.3, 12.4, -13.1, -1.1, 9.9, br, k, w, 2);
    walls(F, 12.4, 23.2, -28.0, 0.1, 9.9, br, k, w);
    hip(F, -5.3, 23.2, -13.1, 0.1, 9.9, 12.9, 0.45, rf, kr, c.trim);
    hip(F, 12.4, 23.2, -28.0, -13.1, 9.9, 12.6, 0.45, rf, kr, c.trim);
    walls(F, -7.2, -5.3, -4.4, -1.6, 3.3, br, k, [F.Y, 3.25, 1, 2], 1 | 2 | 4);
    flat(F, -7.2, -5.3, -4.4, -1.6, 3.3, rf, c.trim, 0.3, 0.1);
    box(F, 0, 9.0, F.g(4.5, 1) - 0.5, 0, -1.1, 3.0, c.conc, KP(-0.05));
    cbox(F, 0, 9.0, -1.1, 3.0, 0, -3, 'phimu');
    for (const a of [0.5, 3.2, 5.8, 8.5]) column(F, a, 2.6, 0.32, 0, 6.4, c.trim);
    box(F, 0, 9.0, 6.4, 7.2, -1.1, 3.0, c.trim, KP(0.02), null, true, true);
    rail(F, 0.05, 2.95, 8.95, 2.95, 7.2, 8.15, c.iron, 3, 0.11);
    rail(F, 0.05, -1.0, 0.05, 2.95, 7.2, 8.15, c.iron, 3, 0.11);
    rail(F, 8.95, -1.0, 8.95, 2.95, 7.2, 8.15, c.iron, 3, 0.11);
    word(F, 'ΦΜ', 4.5, 6.8, 3.0, 0.55, c.navy);
    // door in the centre bay on the b 0 face (its corner is at a 5.3, so no lamps, which would hang past it)
    door(F, 4.35, 0, 1.3, 2.6, C('#2B2D30'), { fan: true, sur: c.trim, sw: 0.18, lamp: false });
    oculus(F, 7.15, 4.9, -1.07, 0.45);
    flight(F, 4.5, 3.0, 0, 1, 3.6, 0, c.conc);
    for (const a of [2.3, 6.7]) { const g = F.g(a, 3.7); box(F, a - 0.25, a + 0.25, g, g + 0.95, 3.3, 4.2, C('#CFCBC2'), KP(0.06)); }
    lamp(F, 1.2, 5.5);
    ringCol(F, 9.9);
    clear(F, -1, 10, 0, 7);
  });

  // ---------------------------------------------------------------- Sigma Phi Epsilon, 190 5th St (faces Fowler)
  run('sigep', () => {
    const F = H('w42725913', 6, 0.9);
    if (!F) return;
    const br = C('#B5563E'), rf = C('#4A4D52'), k = KW(sty(0, 0, 0, 0, 1, 1)), w = [F.Y, 3.2, 2, 2.6], kr = KR(0);
    walls(F, -13.5, -3.2, -22.1, 0, 6.4, br, k, w, 2 | 4 | 8);
    wallq(F, -13.5, -3.2, 0, F.lo, 3.2, br, k, w);
    wallq(F, -13.5, -11.0, 0, 3.2, 6.4, br, k, w);
    wallq(F, -11.0, -7.0, 0, 3.2, 6.4, br, k, [F.Y, 3.2, 1, 2.6]);
    wallq(F, -7.0, -3.2, 0, 3.2, 6.4, br, k, w);
    hip(F, -13.5, -3.2, -22.1, 0, 6.4, 9.8, 0.4, rf, kr);
    word(F, 'ΣΦΕ', -9.0, 4.75, 0.03, 1.1, c.trim);
    door(F, -9.0, 0, 1.1, 2.4, C('#C0303A'), { sur: c.trim, fan: true });
    dormer(F, -8.35, -1.5, 1.8, 7.35, 8.5, rf, kr, c.trim);
    // one-storey south wing behind a deep porch: square white columns on brick piers, white balustrade
    walls(F, -3.2, 13.5, -19.7, -3.2, 3.4, br, k, [F.Y, 3.4, 1, 2.6], 1 | 2 | 8);
    hip(F, -3.2, 13.5, -19.7, 0, 3.4, 7.5, 0.4, rf, kr);
    box(F, -3.2, 13.5, F.g(5, 0) - 0.5, 0, -3.2, 0.3, br, KP(0.05));
    cbox(F, -3.2, 13.5, -3.2, 0.3, 0, -3, 'sigep');
    const cols = [-2.8, 0.6, 4.0, 7.4, 10.8, 13.1];
    for (const a of cols) {
      box(F, a - 0.3, a + 0.3, 0, 1.0, -0.65, -0.05, br, KP(0.05));
      box(F, a - 0.17, a + 0.17, 1.0, 3.4, -0.52, -0.18, c.trim, KP(0.02), null, false);
      col.addCircle(F.x(a, -0.35), F.z(a, -0.35), 0.32, { top: F.Y + 3.4, bottom: F.Y - 1, id: 'frat_row:column', walkable: false }, 6);
    }
    for (let i = 0; i < cols.length - 1; i++) if (i !== 1 && i !== 3) rail(F, cols[i] + 0.3, -0.35, cols[i + 1] - 0.3, -0.35, 0.0, 0.95, c.trim, 0, 0.14);
    for (const a of [2.3, 9.1]) flight(F, a, 0.3, 0, 1, 1.9, 0, br, true);
    q(F, [[5.1, 1.5, -0.3], [6.3, 1.5, -0.3], [6.3, 3.2, -0.3], [5.1, 3.2, -0.3]], [0, 0, 1], C('#7A2340'), KP(0.05));
    gwall(F, -13.5, 9.5, 1.4, 9.5, 0.55, 0.35, br, KP(0.05), c.cast);
    gwall(F, 3.2, 9.5, 8.2, 9.5, 0.55, 0.35, br, KP(0.05), c.cast);
    gwall(F, 10.0, 9.5, 13.5, 9.5, 0.55, 0.35, br, KP(0.05), c.cast);
    cpoly(F, [[-13.5, 0], [-13.4, -22.1], [-3.2, -22.05], [-3.2, 0]], 6.4, 'sigep');
    cpoly(F, [[-3.2, -22.05], [-1.8, -22.0], [-1.8, -19.7], [10.8, -19.7], [10.8, -11.1], [13.5, -11.0], [13.5, -3.2], [-3.2, -3.2]], 3.4, 'sigep');
    clear(F, -13.5, 13.5, 0, 9);
  });

  // ---------------------------------------------------------------- Kappa Sigma, 182 6th St (Collegiate Tudor)
  run('kappa sigma', () => {
    const F = H('w42726152', 0, 0.9);
    if (!F) return;
    const br = C('#9C5040'), rf = C('#4E5257'), k = KW(sty(0, 1, 0, 0, 1, 1, 1)), w = [F.Y, 3.3, 3, 2.7], kr = KR(0);
    walls(F, -19.7, 19.7, -16.0, 0, 10.2, br, k, w);
    gable(F, -19.7, 19.7, -16.0, 0, 10.2, 16.0, 0, 0.4, rf, kr, 3, br, k, w);
    walls(F, 1.4, 19.7, -19.5, -16.0, 10.2, br, k, w, 2 | 4 | 8);
    flat(F, 1.4, 19.7, -19.5, -16.0, 10.2, rf, c.trim, 0.3, 0.1);
    walls(F, 19.7, 22.6, -14.4, -5.1, 6.6, br, k, w, 1 | 2 | 8);
    hip(F, 19.7, 22.6, -14.4, -5.1, 6.6, 8.0, 0.3, rf, kr);
    for (const [a0, a1] of [[13.5, 19.7], [-19.7, -13.5]]) {
      walls(F, a0, a1, -0.3, 0.45, 10.2, br, k, w, 1 | 4 | 8);
      gable(F, a0, a1, -8.0, 0.45, 10.2, 14.8, 1, 0.35, rf, kr, 2, br, k, w);
      const am = (a0 + a1) / 2;
      box(F, am - 1.0, am + 1.0, 6.6, 6.8, 0.45, 1.25, c.trim, KP(0.02), null, true, true);
      rail(F, am - 1.0, 1.25, am + 1.0, 1.25, 6.8, 7.75, c.trim, 0, 0.13);
    }
    disc(F, 16.6, 12.3, 0.48, 0.75, c.cast, KP(0.04));
    word(F, 'ΚΣ', -11.0, 8.15, 0.03, 0.95, C('#2A2A2E'));
    // three-arch cast-stone arcade with a balcony on top
    box(F, 3.0, 11.0, F.g(7, 2) - 0.5, 3.7, 0, 2.5, c.cast, KS(0));
    for (const a of [4.35, 7.0, 9.65]) q(F, archP(a, 0.95, 0, 2.95, 2.52, true), [0, 0, 1], C('#3B3631'), KP(0.03));
    rail(F, 3.0, 2.46, 11.0, 2.46, 3.7, 4.7, c.iron, 3, 0.12);
    rail(F, 3.02, 0, 3.02, 2.46, 3.7, 4.7, c.iron, 3, 0.12);
    rail(F, 10.98, 0, 10.98, 2.46, 3.7, 4.7, c.iron, 3, 0.12);
    cbox(F, 3.0, 11.0, 0, 2.5, 3.7, F.lo - 2, 'kappasig');
    flight(F, 7.0, 2.5, 0, 1, 4.6, 0, c.stone2, true);
    // monument wall reading KAPPA SIGMA, white boulder, lamp, flag
    const gm = F.g(1.2, 6.8);
    box(F, -0.4, 2.8, gm - 0.4, gm + 1.0, 6.6, 7.0, br, KP(0.05));
    wallq(F, -0.1, 2.5, 7.02, gm + 0.3, gm + 0.85, c.cast, KS(0), null);
    word(F, 'KAPPA SIGMA', 1.2, gm + 0.575, 7.03, 0.2, C('#2A2A2E'), { depth: 0.01, track: 0.1 });
    cbox(F, -0.4, 2.8, 6.6, 7.0, gm + 1.0, gm - 2, 'kappasig');
    cone(F, -1.5, 7.5, 0.65, F.g(-1.5, 7.5) - 0.1, F.g(-1.5, 7.5) + 0.7, 6, C('#E4E0D6'), KP(0.08));
    lamp(F, -3.0, 6.0);
    flagpole(F, -8.0, 8.0, 9.0);
    ringCol(F, 10.2);
    clear(F, -10, 12, 0, 9);
  });

  // ---------------------------------------------------------------- Phi Gamma Delta (FIJI), 841 Fowler
  run('fiji', () => {
    const F = H('w42726143', 7, 0.6);
    if (!F) return;
    const br = C('#A2533E'), su = C('#D3BE9E'), rf = C('#6E6A66'), kr = KR(0), w = [F.Y, 3.6, 2, 2.8], w2 = [F.Y, 3.3, 2, 2.8];
    const kb = KW(sty(0, 0, 0, 0, 1, 1)), ks = KW(sty(1, 0, 0, 0, 0, 1));
    // two storeys: brick ground floor, stucco above, deep hipped roofs with white soffits
    walls(F, -14.3, 4.6, -26.7, 0, 3.6, br, kb, w);
    walls(F, -14.3, 4.6, -26.7, 0, 7.4, su, ks, w, 15, 3.6);
    walls(F, 4.6, 14.4, -27.2, 0, 3.3, br, kb, w2, 1 | 2 | 8);
    walls(F, 4.6, 14.4, -27.2, 0, 6.6, su, ks, w2, 1 | 2 | 8, 3.3);
    box(F, -14.4, 4.7, 3.45, 3.75, -26.8, 0.1, c.cast, KP(0.02), null, false, true);
    box(F, 4.5, 14.5, 3.15, 3.45, -27.3, 0.1, c.cast, KP(0.02), null, false, true);
    hip(F, -14.3, 4.6, -26.7, 0, 7.4, 11.6, 1.0, rf, kr, c.trim);
    hip(F, 4.6, 14.4, -27.2, 0, 6.6, 9.6, 0.6, rf, kr, c.trim);
    // white two-storey column bay: the letters on the balcony fascia, flat roof at the eave
    for (const a of [-4.5, -1.1]) column(F, a, 3.65, 0.26, 0, 7.0, c.trim);
    box(F, -4.85, -0.75, 3.1, 3.75, 0, 4.0, c.trim, KP(0.02), null, true, true);
    word(F, 'ΦΓΔ', -2.8, 3.42, 4.0, 0.45, C('#2A2A2E'));
    rail(F, -4.85, 3.98, -0.75, 3.98, 3.75, 4.7, c.trim, 0, 0.13);
    rail(F, -4.83, 0, -4.83, 3.98, 3.75, 4.7, c.trim, 0, 0.13);
    rail(F, -0.77, 0, -0.77, 3.98, 3.75, 4.7, c.trim, 0, 0.13);
    box(F, -4.95, -0.65, 7.0, 7.7, 0, 4.1, c.trim, KP(0.02), null, true, true);
    door(F, -2.8, 0, 1.4, 2.6, C('#2B2D30'), { fan: true, sur: c.trim });
    box(F, -4.95, -0.65, F.g(-2.8, 2) - 0.5, 0, 0, 4.1, c.conc, KP(-0.05));
    cbox(F, -4.95, -0.65, 0, 4.1, 0, -3, 'fiji');
    flight(F, -2.8, 4.1, 0, 1, 1.8, 0, c.conc);
    // round stucco tower between the two blocks: three tiers of windows, a glazed ring above the eaves
    const tw = C('#E6DCC8');
    cyl(F, 3.2, -0.5, 2.6, F.lo, 10.2, 14, tw, KW(sty(1, 0, 0, 0, 0, 0, 2)), [F.Y, 3.6, 2, 1.15]);
    cyl(F, 3.2, -0.5, 2.63, 8.6, 9.8, 14, c.trim, KG, [0.6, 0, F.Y + 8.6, 0.6]);
    for (const i of [1, 3, 5]) {
      const t = ((i + 0.5) / 14) * TAU, ap = 2.6 * Math.cos(Math.PI / 14), Ft = turn(F, 3.2 + ap * Math.cos(t), -0.5 + ap * Math.sin(t), Math.cos(t), Math.sin(t));
      for (let f = 0; f < 2; f++) win(Ft, 0, 0.03, 0.9 + f * 3.6, 2.8 + f * 3.6, 0.38, false, c.trim, 0.25);
    }
    cyl(F, 3.2, -0.5, 2.85, 10.2, 10.5, 14, c.trim, KP(0.02), null, true);
    cone(F, 3.2, -0.5, 2.9, 10.5, 11.5, 14, rf, kr);
    col.addCircle(F.x(3.2, -0.5), F.z(3.2, -0.5), 2.6, { top: F.Y + 10.2, bottom: F.yb - 2, id: 'frat_row:fiji' }, 12);
    // terrace with dark rails in front of the south wing
    box(F, 5.8, 14.3, F.g(10, 2) - 0.5, 0, 0, 3.5, br, KP(0.05));
    rail(F, 5.8, 3.48, 14.3, 3.48, 0, 1.0, c.iron, 3, 0.12);
    cbox(F, 5.8, 14.3, 0, 3.5, 0, -3, 'fiji');
    // raised lawn behind a granite wall on Fowler, steps at the north end
    gwall(F, -14.3, 15.0, -12.6, 15.0, 0.9, 0.5, c.granite, KS(0));
    gwall(F, -10.8, 15.0, 14.3, 15.0, 0.9, 0.5, c.granite, KS(0));
    lamp(F, -8.0, 13.6);
    ringCol(F, 7.4);
    clear(F, -14.3, 14.3, 0, 14.5);
  });

  // ---------------------------------------------------------------- Delta Chi, 176 5th St (Colonial Revival)
  run('delta chi', () => {
    const F = H('w42725945', 1, 1.0);
    if (!F) return;
    const br = C('#A3513E'), rf = C('#4B5157'), k = KW(sty(0, 0, 0, 0, 1, 1)), w = [F.Y, 3.2, 2, 2.7], kr = KR(0);
    walls(F, -6.6, 6.6, -18.8, 0, 6.5, br, k, w, 1 | 2);
    gable(F, -6.6, 6.6, -18.8, 0, 6.5, 11.5, 0, 0.35, rf, kr, 0, br, k, w);
    walls(F, 6.6, 13.5, -30.4, 1.5, 6.5, br, k, w);
    gable(F, 6.6, 13.5, -30.4, 1.5, 6.5, 11.5, 1, 0.35, rf, kr, 3, br, k, w);
    walls(F, -13.4, -6.6, -20.3, 1.3, 6.5, br, k, w);
    gable(F, -13.4, -6.6, -20.3, 1.3, 6.5, 11.3, 1, 0.35, rf, kr, 3, br, k, w);
    word(F, 'ΔΧ', 10.05, 9.25, 1.5, 0.85, c.trim);
    // one-storey side porches: brick piers, Chinese Chippendale rails, flat roofs
    for (const [a0, a1, b0, out] of [[6.6, 13.3, 1.5, 13.2], [-13.2, -6.6, 1.3, -13.1]]) {
      const b1 = b0 + 3.4;
      box(F, a0, a1, F.g((a0 + a1) / 2, b1) - 0.5, 0, b0, b1, br, KP(0.05));
      for (const a of [a0 + 0.3, a1 - 0.3]) box(F, a - 0.3, a + 0.3, 0, 3.2, b1 - 0.6, b1, br, KP(0.05), null, false);
      box(F, a0 - 0.1, a1 + 0.1, 3.2, 3.55, b0, b1 + 0.1, c.trim, KP(0.02), null, true, true);
      rail(F, a0 + 0.6, b1 - 0.3, a1 - 0.6, b1 - 0.3, 0, 0.95, c.trim, 1);
      rail(F, out, b0, out, b1 - 0.6, 0, 0.95, c.trim, 1);
      cbox(F, a0, a1, b0, b1, 0, -3, 'deltachi');
      box(F, (a0 + a1) / 2 - 0.5, (a0 + a1) / 2 + 0.5, 2.95, 3.05, (b0 + b1) / 2 - 0.08, (b0 + b1) / 2 + 0.08, c.dark, KP(0.02));
    }
    // central two-storey portico with DELTA CHI on the frieze
    box(F, -2.5, 2.5, F.g(0, 1.3) - 0.5, 0, 0, 2.7, c.brickD, KP(0.05));
    cbox(F, -2.5, 2.5, 0, 2.7, 0, -3, 'deltachi');
    for (const a of [-1.9, -0.65, 0.65, 1.9]) column(F, a, 2.3, 0.27, 0, 5.8, c.trim);
    box(F, -2.4, 2.4, 5.8, 6.6, 0, 2.65, c.trim, KP(0.02), null, false, true);
    gable(F, -2.4, 2.4, -1.0, 2.65, 6.6, 7.9, 1, 0.2, rf, kr, 2, c.trim, KP(0.02), null);
    word(F, 'DELTA CHI', 0, 6.2, 2.65, 0.3, c.navy, { depth: 0.02, track: 0.1 });
    door(F, 0, 0, 1.2, 2.6, C('#2B2D30'), { fan: true, sur: c.trim });
    flight(F, 0, 2.7, 0, 1, 2.6, 0, c.brickD, true);
    ringCol(F, 6.5);
    clear(F, -13.5, 13.5, 0, 6);
  });

  // ---------------------------------------------------------------- Sigma Alpha Epsilon, 221 4th St (white temple front)
  run('sae', () => {
    const F = H('w42830080', 0, 0.7);
    if (!F) return;
    const wh = C('#F1EFEA'), br = C('#8C4A3E'), rf = C('#4A4D52'), w = [F.Y, 3.3, 2, 2.6], kr = KR(0);
    walls(F, -5.3, 5.3, -24.3, -2.6, 6.8, wh, KW(sty(1, 0, 0, 0, 0, 1)), w);
    gable(F, -5.35, 5.35, -24.3, 0.35, 6.8, 10.0, 1, 0.3, rf, kr, 3, wh, KP(0.02), null);
    box(F, -5.35, 5.35, 6.62, 6.74, 0.35, 0.47, wh, KP(0.04), null, true, true);
    const kb = KW(sty(0, 0, 2, 0, 1, 1));
    walls(F, -11.3, -5.3, -14.0, -3.3, 6.0, br, kb, w, 1 | 2 | 4);
    hip(F, -11.3, -5.3, -14.0, -3.3, 6.0, 8.2, 0.35, rf, kr);
    walls(F, 5.3, 10.8, -13.5, -1.7, 6.0, br, kb, w, 1 | 2 | 8);
    hip(F, 5.3, 10.8, -13.5, -1.7, 6.0, 8.2, 0.35, rf, kr);
    box(F, -5.6, 5.6, F.g(0, 0) - 0.5, 0, -2.6, 0.6, c.brickD, KP(0.05));
    cbox(F, -5.6, 5.6, -2.6, 0.6, 0, -3, 'sae');
    for (const a of [-4.65, -1.55, 1.55, 4.65]) column(F, a, -0.35, 0.33, 0, 5.9, wh);
    box(F, -5.35, 5.35, 5.9, 6.8, -2.6, 0.35, wh, KP(0.02), null, false, true);
    word(F, 'ΣΑΕ', 0, 6.33, 0.35, 0.52, c.navy);
    door(F, 0, -2.6, 1.3, 2.7, C('#2B2D30'), { fan: true, sur: wh });
    box(F, -0.03, 0.03, 4.9, 5.9, -1.3, -1.24, c.iron, KP(0.02));
    box(F, -0.2, 0.2, 4.3, 4.9, -1.47, -1.07, c.lamp, KP(0, 0, 1.8));
    vflag(F, -3.1, -0.3, 5.75, 0.95, 1.55);
    q(F, [[2.65, 4.1, -0.3], [3.55, 4.1, -0.3], [3.55, 5.75, -0.3], [2.65, 5.75, -0.3]], [0, 0, 1], C('#4B2A6B'), KP(0.05));
    for (const a of [-3.6, 3.6]) rocker(F, a, -2.0, 0, wh);
    flight(F, 0, 0.6, 0, 1, 3.4, 0, c.brickD, true);
    chain(F, -12, 12.5, -1.3, 12.5, 0.7);
    chain(F, 1.3, 12.5, 12, 12.5, 0.7);
    cpoly(F, [[5.3, -2.6], [-5.3, -2.6], [-5.3, -3.2], [-11.3, -3.3], [-10.8, -14.0], [-6.1, -13.8], [-5.6, -24.5], [6.4, -24.0], [5.9, -13.6],
      [10.8, -13.4], [10.2, -1.6], [5.3, -1.8]], 6.8, 'sae');
    clear(F, -6, 6, -2.6, 11);
  });

  // ---------------------------------------------------------------- Phi Kappa Tau, 175 4th St (Collegiate Tudor)
  run('pkt', () => {
    const F = H('w42706786', 5, 0.8);
    if (!F) return;
    const br = C('#BF907A'), rf = C('#6C6670'), k = KW(sty(0, 1, 0, 0, 1, 1, 1)), w = [F.Y, 3.3, 2, 2.6], kr = KR(1);
    walls(F, -10.6, 10.6, -10.0, 0, 6.6, br, k, w, 1 | 4 | 8);
    gable(F, -10.6, 10.6, -10.0, 0, 6.6, 14.2, 0, 0.35, rf, kr, 3, br, k, w);
    walls(F, -12.0, 5.0, -30.0, -10.0, 6.6, br, k, w, 2 | 4 | 8);
    gable(F, -12.0, 5.0, -30.0, -8.5, 6.6, 12.6, 1, 0.35, rf, kr, 1, br, k, w);
    walls(F, 5.0, 9.0, -19.5, -10.0, 6.6, br, k, w, 2 | 8);
    hip(F, 5.0, 9.0, -19.5, -10.0, 6.6, 8.2, 0.3, rf, kr);
    // steep stone-coped cross gable, tall exterior chimney, glazed oriel
    walls(F, -4.0, 2.0, -0.3, 0.45, 6.6, br, k, w, 1 | 4 | 8);
    gable(F, -4.0, 2.0, -6.0, 0.45, 6.6, 13.3, 1, 0.12, rf, kr, 2, br, k, w, c.cast);
    for (const a of [-8.5, 6.5]) dormer(F, a, -0.8, 1.6, 7.8, 9.15, rf, kr, c.trim);
    box(F, -6.25, -4.75, F.lo, 15.4, 0, 0.9, br, KW(sty(0)), [F.Y, 3, 0, 1], false);
    box(F, -6.4, -4.6, 15.4, 16.0, -0.1, 1.05, C('#B0703F'), KP(0.06), null, true, true);
    box(F, -2.75, 0.75, 0.0, 1.0, 0.45, 1.45, c.cast, KS(0), null, false, true);
    wallq(F, -2.75, 0.75, 1.45, 1.0, 6.4, c.trim, KG, [0.7, 2.7, F.Y + 1.0, 0.5]);
    for (const a of [-2.75, 0.75]) q(F, [[a, 1.0, 0.45], [a, 1.0, 1.45], [a, 6.4, 1.45], [a, 6.4, 0.45]], [a < -1 ? -1 : 1, 0, 0], c.trim, KG, [0.5, 2.7, F.Y + 1.0, 0.5]);
    box(F, -2.9, 0.9, 6.4, 6.75, 0.4, 1.6, c.cast, KP(0.03), null, true, true);
    // brick entry block: cast-stone arch surround, ΦΚΤ carved on a cast-stone panel, brick parapet with a stone coping
    box(F, 4.5, 10.6, F.lo, 3.6, 0, 2.5, br, KW(sty(0)), [F.Y, 3, 0, 1]);
    q(F, archP(7.55, 1.15, 0, 2.95, 2.52, true), [0, 0, 1], c.cast, KP(0.03));
    q(F, archP(7.55, 0.8, 0, 2.6, 2.54, true), [0, 0, 1], C('#3B3631'), KP(0.03));
    wallq(F, 6.25, 8.85, 2.52, 3.0, 3.45, c.cast, KS(0), null);
    word(F, 'ΦΚΤ', 7.55, 3.22, 2.53, 0.36, C('#4A4038'), { depth: 0.015, glow: 0 });
    box(F, 4.5, 10.6, 3.6, 4.5, 2.2, 2.5, br, KP(0.05));
    box(F, 4.45, 10.65, 4.5, 4.62, 2.15, 2.55, c.cast, KP(0.03), null, true, true);
    cbox(F, 4.5, 10.6, 0, 2.5, 3.6, F.lo - 2, 'pkt');
    flight(F, 7.55, 2.5, 0, 1, 2.2, 0, c.granite, true);
    gwall(F, -11.0, 7.5, 6.3, 7.5, 1.0, 0.6, c.granite, KS(1));
    gwall(F, 8.8, 7.5, 12.0, 7.5, 1.0, 0.6, c.granite, KS(1));
    ringCol(F, 6.6);
    clear(F, -11, 11, 0, 9);
  });

  // ---------------------------------------------------------------- Alpha Epsilon Pi, 714 Techwood (2018)
  run('aepi', () => {
    const F = H('w42706799', 4, 0.3);
    if (!F) return;
    const bf = C('#E2CE9C'), fa = C('#4A3E34'), rfl = C('#7E8184'), k = KW(sty(0, 2, 0, 0, 0, 1)), w = [F.Y, 3.4, 3, 2.5];
    walls(F, -8.9, 8.9, -20.2, 0, 10.5, bf, k, w, 1 | 2 | 4);
    flat(F, -8.9, 8.9, -20.2, 0, 10.5, rfl, fa, 0.9, 0.35);
    walls(F, 8.9, 20.2, -17.5, -3.6, 10.5, bf, k, w, 1 | 2 | 8);
    flat(F, 8.9, 20.2, -17.5, -3.6, 10.5, rfl, fa, 0.9, 0.35);
    q(F, [[-8.93, 3.4, -17.5], [-8.93, 3.4, -5.0], [-8.93, 10.1, -5.0], [-8.93, 10.1, -17.5]], [-1, 0, 0], C('#CDB58C'), KW(sty(1, 2, 0, 0, 0, 1)), w);
    // glazed black-framed corner bay with sunshades at each floor
    const gl = [1.3, 3.4, F.Y, 0.55], dk = c.dark;
    q(F, [[-9.2, 0.15, 0.3], [-4.5, 0.15, 0.3], [-4.5, 12.4, 0.3], [-9.2, 12.4, 0.3]], [0, 0, 1], dk, KG, gl);
    q(F, [[-9.2, 0.15, -4.5], [-9.2, 0.15, 0.3], [-9.2, 12.4, 0.3], [-9.2, 12.4, -4.5]], [-1, 0, 0], dk, KG, gl);
    q(F, [[-4.5, 0.15, 0], [-4.5, 0.15, 0.3], [-4.5, 12.4, 0.3], [-4.5, 12.4, 0]], [1, 0, 0], dk, KP(0.02));
    q(F, [[-9.2, 10.5, -4.5], [-8.9, 10.5, -4.5], [-8.9, 12.4, -4.5], [-9.2, 12.4, -4.5]], [0, 0, -1], dk, KP(0.02));
    q(F, [[-8.9, 10.5, -4.5], [-8.9, 10.5, 0], [-8.9, 12.4, 0], [-8.9, 12.4, -4.5]], [1, 0, 0], dk, KP(0.02));
    box(F, -9.35, -4.35, 12.4, 12.7, -4.65, 0.45, dk, KP(0.02), null, true, true);
    for (const h of [3.4, 6.8, 10.2]) {
      box(F, -9.6, -4.3, h - 0.1, h + 0.02, 0.3, 1.0, dk, KP(0.02), null, true, true);
      box(F, -9.9, -9.2, h - 0.1, h + 0.02, -4.5, 1.0, dk, KP(0.02), null, true, true);
    }
    // buff pier with the vertical letters, balcony further north
    box(F, -3.5, -2.3, F.lo, 10.3, 0, 0.45, bf, KW(sty(0)), [F.Y, 3.4, 0, 1]);   // 0.1 proud of the fascia
    word(F, 'ΑΕΠ', -2.9, 6.3, 0.45, 1.05, c.trim, { sans: true, vertical: true });
    box(F, 3.4, 7.6, 3.2, 3.4, 0, 1.3, c.conc, KP(-0.05), null, true, true);
    rail(F, 3.4, 1.28, 7.6, 1.28, 3.4, 4.4, c.iron, 3, 0.11);
    flight(F, -6.85, 0.3, 0, 1, 2.4, 0.15, c.conc);
    ringCol(F, 10.5);
    clear(F, -9.5, 9, 0, 4);
  });

  // ---------------------------------------------------------------- Kappa Alpha Theta, 129 5th St (2019)
  run('theta', () => {
    const F = H('w977375254', 8, 0.5);
    if (!F) return;
    const br = C('#A98A6E'), rf = C('#4A4D52'), k = KW(sty(0, 1, 4, 0, 1, 1)), w = [F.Y, 3.3, 3, 2.7], kr = KR(0), mt = C('#2B2B2B');
    walls(F, -5.0, 9.4, -34.7, -3.0, 10.2, br, k, w, 2 | 4 | 8 | 1);
    walls(F, -5.0, 3.4, -3.0, 0, 10.2, br, k, w, 1 | 4 | 8);
    hip(F, -5.0, 9.4, -34.7, -3.0, 10.2, 16.0, 0.85, rf, kr, C('#E8E2D6'));
    hip(F, -5.0, 3.4, -9.0, 0, 10.2, 13.8, 0.85, rf, kr, C('#E8E2D6'));
    walls(F, 9.4, 13.4, -30.5, -19.4, 10.2, br, k, w, 1 | 2 | 8);
    hip(F, 9.4, 13.4, -30.5, -19.4, 10.2, 12.0, 0.6, rf, kr);
    // ground-floor round-arch arcade along the east side and across the south, terrace with dark rails on top
    const kn = KW(sty(0)), wn = [F.Y, 3.3, 0, 1], dkA = C('#3A2E28');
    box(F, 9.4, 13.3, F.lo, 3.8, -19.4, 0.3, br, kn, wn);
    box(F, 3.4, 9.4, F.lo, 3.8, -3.0, 0.3, br, kn, wn);
    const Fe = turn(F, 13.3, -8, 1, 0);
    for (const bc of [-17.4, -14.2, -11.0, -7.8, -4.6, -1.4]) q(Fe, archP(-8 - bc, 1.0, 0, 2.9, 0.03, true), [0, 0, 1], dkA, KP(0.03));
    for (const a of [5.1, 8.1, 11.3]) q(F, archP(a, 1.0, 0, 2.9, 0.33, true), [0, 0, 1], dkA, KP(0.03));
    rail(F, 3.4, 0.27, 13.3, 0.27, 3.8, 4.8, c.iron, 3, 0.12);
    rail(F, 13.27, -19.4, 13.27, 0.3, 3.8, 4.8, c.iron, 3, 0.12);
    cbox(F, 9.4, 13.3, -19.4, 0.3, 3.8, F.lo - 2, 'theta');
    cbox(F, 3.4, 9.4, -3.0, 0.3, 3.8, F.lo - 2, 'theta');
    // dark glazed corner bay carrying the vertical letters
    const gl = [0.9, 3.3, F.Y, 0.5];
    q(F, [[-5.6, 0.1, 0.35], [-3.0, 0.1, 0.35], [-3.0, 10.4, 0.35], [-5.6, 10.4, 0.35]], [0, 0, 1], mt, KG, gl);
    q(F, [[-5.6, 0.1, -2.4], [-5.6, 0.1, 0.35], [-5.6, 10.4, 0.35], [-5.6, 10.4, -2.4]], [-1, 0, 0], mt, KG, gl);
    q(F, [[-5.6, 0.1, -2.4], [-5.0, 0.1, -2.4], [-5.0, 10.4, -2.4], [-5.6, 10.4, -2.4]], [0, 0, -1], mt, KP(0.02));
    box(F, -5.75, -2.85, 10.4, 10.7, -2.5, 0.5, mt, KP(0.02), null, true, true);
    box(F, -4.75, -3.85, 1.4, 9.7, 0.35, 0.45, mt, KP(0.02));
    word(F, 'ΚΑΘ', -4.3, 6.2, 0.45, 0.72, c.trim, { sans: true, vertical: true });
    box(F, -2.6, 2.6, 3.0, 3.12, 0, 1.3, C('#4A4440'), KP(0.02), null, true, true);
    door(F, 0, 0, 1.6, 2.6, C('#2B2D30'), {});
    flight(F, 0, 0, 0, 1, 2.6, 0, c.conc, true);
    lamp(F, 2.6, 5.0);
    ringCol(F, 10.2);
    clear(F, -6, 14, 0, 6);
  });

  // ---------------------------------------------------------------- Chi Psi, 150 4th St
  run('chi psi', () => {
    const F = H('w42706815', 6, 0.5);
    if (!F) return;
    const br = C('#A04A3A'), rf = C('#3C3F45'), k = KW(sty(0, 0, 0, 0, 1, 1, 2)), w = [F.Y, 3.2, 2, 2.7], kr = KR(0);
    walls(F, -9.6, 22.8, -12.6, 0, 6.4, br, k, w);
    gable(F, -9.6, 22.8, -12.6, 0, 6.4, 10.2, 0, 0.35, rf, kr, 3, br, k, w);
    walls(F, 5.3, 15.2, -6.0, 1.5, 6.4, br, k, w, 1 | 4 | 8);
    gable(F, 5.3, 15.2, -6.3, 1.5, 6.4, 10.2, 1, 0.35, rf, kr, 2, br, k, w);
    oculus(F, 10.25, 8.0, 1.53, 0.5);
    word(F, 'Χ', 8.85, 8.0, 1.5, 0.85, c.trim);
    word(F, 'Ψ', 11.65, 8.0, 1.5, 0.85, c.trim);
    // white panel with three windows over the half-round glazed sunroom
    wallq(F, 7.9, 12.6, 1.53, 3.4, 6.0, c.trim, KP(0.02), null);
    win(F, 8.7, 1.56, 3.95, 5.45, 0.55, false, c.trim, 0.37);
    win(F, 10.25, 1.56, 3.95, 5.45, 0.7, false, c.trim, 0.47);
    win(F, 11.8, 1.56, 3.95, 5.45, 0.55, false, c.trim, 0.37);
    // seven white-framed facets (photo): kick panels, transom bar, dark glass doors in the second facets, tall parapet
    cyl(F, 10.25, 1.5, 2.62, F.lo, 0.0, 7, br, KW(sty(0)), [F.Y, 3, 0, 1], false, 0, Math.PI);
    cyl(F, 10.25, 1.5, 2.6, 0.0, 2.5, 7, c.trim, KG, [0.62, 0, F.Y, 0.6], false, 0, Math.PI);
    cyl(F, 10.25, 1.5, 2.62, 0.0, 0.55, 7, c.trim, KP(0.02), null, false, 0, Math.PI);
    cyl(F, 10.25, 1.5, 2.62, 1.85, 2.0, 7, c.trim, KP(0.02), null, false, 0, Math.PI);
    cyl(F, 10.25, 1.5, 2.66, 2.5, 3.7, 7, c.trim, KP(0.02), null, true, 0, Math.PI);
    for (const i of [1, 5]) {
      const t = ((i + 0.5) / 7) * Math.PI, d = 2.6 * Math.cos(Math.PI / 14) + 0.045;
      q(turn(F, 10.25 + d * Math.cos(t), 1.5 + d * Math.sin(t), Math.cos(t), Math.sin(t)), [[-0.42, 0.02, 0], [0.42, 0.02, 0], [0.42, 1.85, 0], [-0.42, 1.85, 0]], [0, 0, 1], c.dark, KP(0.03));
    }
    col.addCircle(F.x(10.25, 1.5), F.z(10.25, 1.5), 2.7, { top: F.Y + 3.7, bottom: F.yb - 2, id: 'frat_row:chipsi' }, 8);
    // arched cast-stone entry, patio tables
    box(F, 15.2, 18.3, F.lo, 3.6, 0, 1.1, c.cast, KS(0));
    door(F, 16.75, 1.1, 1.1, 2.4, c.oak, { arch: true });
    cbox(F, 15.2, 18.3, 0, 1.1, 3.6, F.lo - 2, 'chipsi');
    for (const a of [-5.5, -1.0]) picnic(F, a, 4.0, F.g(a, 4.0));
    ringCol(F, 6.4);
    clear(F, -9.6, 19, 0, 8);
  });

  // ---------------------------------------------------------------- Delta Sigma Phi, 165 4th St (mid-century box)
  run('delta sig', () => {
    const F = H('r302113', 3, 0.5);
    if (!F) return;
    const cr = C('#EDE3C8'), pr = C('#7A3A2E'), rw = C('#8A4E3E'), lo = F.lo;
    walls(F, -11.3, 11.3, -22.6, 0, 6.6, cr, KW(sty(1, 4, 0, 0, 0, 3)), [F.Y + 3.3, 3.3, 1, 2.3], 15, 3.3);
    // ground floor: cream west end with windows, brick entry recess, open carport to the east
    const kL = KW(sty(0, 4, 0, 0, 0, 1)), wL = [F.Y, 3.3, 1, 2.6];
    walls(F, -11.3, 11.3, -22.6, -1.2, 3.3, rw, kL, wL, 2);
    q(F, [[-11.3, lo, -22.6], [-11.3, lo, 0], [-11.3, 3.3, 0], [-11.3, 3.3, -22.6]], [-1, 0, 0], cr, KW(sty(1, 4, 0, 0, 0, 1)), wL);
    wallq(F, -11.3, -5.2, 0, lo, 3.3, cr, KW(sty(1, 4, 0, 0, 0, 1)), wL);
    q(F, [[-5.2, lo, -1.2], [-5.2, lo, 0], [-5.2, 3.3, 0], [-5.2, 3.3, -1.2]], [1, 0, 0], rw, KP(0.05));
    q(F, [[11.3, lo, -22.6], [11.3, lo, -6.5], [11.3, 3.3, -6.5], [11.3, 3.3, -22.6]], [1, 0, 0], rw, kL, wL);
    wallq(F, -5.2, 3.0, -1.2, lo, 3.3, rw, kL, wL);
    wallq(F, 3.0, 11.3, -6.5, lo, 3.3, C('#4A3A33'), KP(0.05), null);
    q(F, [[3.0, lo, -6.5], [3.0, lo, -1.2], [3.0, 3.3, -1.2], [3.0, 3.3, -6.5]], [1, 0, 0], rw, KP(0.05));
    q(F, [[-5.2, 3.3, -1.2], [11.3, 3.3, -1.2], [11.3, 3.3, 0], [-5.2, 3.3, 0]], [0, -1, 0], c.trim, KP(0.02));
    q(F, [[3.0, 3.3, -6.5], [11.3, 3.3, -6.5], [11.3, 3.3, -1.2], [3.0, 3.3, -1.2]], [0, -1, 0], c.trim, KP(0.02));
    for (const a of [-4.9, -0.2, 3.3, 7.3, 11.0]) box(F, a - 0.28, a + 0.28, lo, 3.3, -0.55, 0, pr, KP(0.05), null, false);
    flat(F, -11.3, 11.3, -22.6, 0, 6.6, C('#7E8184'), c.trim, 0.35, 0.12);
    word(F, 'ΔΣΦ', -2.2, 4.15, 0.0, 0.9, C('#B08A55'), { depth: 0.04 });
    door(F, -2.2, -1.2, 1.7, 2.5, C('#5A2E24'), {});
    for (const a of [-3.45, -0.95]) win(F, a, -1.17, 0.1, 2.5, 0.25, false, C('#5B3A2A'), 0, 0.7);
    flight(F, -2.2, 0, 0, 1, 2.0, 0, c.conc);
    flagpole(F, -9.0, 7.5, 8.0);
    gwall(F, -11.3, 10.0, -3.4, 10.0, 0.45, 0.4, C('#4E4034'), KP(0.1));
    gwall(F, -1.0, 10.0, 11.3, 10.0, 0.45, 0.4, C('#4E4034'), KP(0.1));
    ringCol(F, 6.6);
    clear(F, -11.3, 11.3, 0, 9);
  });

  // ---------------------------------------------------------------- Alpha Delta Chi, 162 4th St (grey Cape Cod)
  run('adchi', () => {
    const F = H('w42706814', 4, 0.6);
    if (!F) return;
    const gs = C('#CACACE'), rf = C('#3A3E48'), k = KW(sty(2, 0, 3, 0, 0, 0)), w = [F.Y, 3.0, 1, 2.6], kr = KR(0), red = C('#B5262E');
    walls(F, -4.8, 4.9, -17.8, -1.8, 3.2, gs, k, w);
    gable(F, -4.8, 4.9, -17.8, -1.8, 3.2, 7.0, 0, 0.3, rf, kr, 3, gs, k, w);
    box(F, -4.86, 4.96, F.lo, 0, -17.86, -1.74, C('#8A4A3A'), KP(0.05), null, false);
    for (const [aa, s] of [[-4.8, -1], [4.9, 1]]) {
      const Fg = turn(F, aa, -9.8, s, 0);
      for (const x of [-2.2, 2.2]) win(Fg, x, 0.03, 3.8, 5.1, 0.4, false, c.trim, 0.27);
    }
    box(F, 1.6, 2.4, 5.0, 8.2, -8.8, -7.6, c.trim, KP(0.03));
    // full-width porch deck, white rail, gabled portico with the red letters
    box(F, -4.8, 4.9, F.g(0, -0.8) - 0.5, 0, -1.8, 0.25, C('#8A4A3A'), KP(0.05), null, false);
    q(F, [[-4.8, 0, -1.8], [4.9, 0, -1.8], [4.9, 0, 0.25], [-4.8, 0, 0.25]], [0, 1, 0], c.deck, KP(0.06));
    cbox(F, -4.8, 4.9, -1.8, 0.25, 0, -3, 'adchi');
    rail(F, -4.8, 0.2, -1.45, 0.2, 0, 0.9, c.trim, 0, 0.12);
    rail(F, 1.45, 0.2, 4.9, 0.2, 0, 0.9, c.trim, 0, 0.12);
    rail(F, -4.78, -1.8, -4.78, 0.2, 0, 0.9, c.trim, 0, 0.12);
    rail(F, 4.88, -1.8, 4.88, 0.2, 0, 0.9, c.trim, 0, 0.12);
    for (const a of [-1.15, 1.15]) column(F, a, 0.0, 0.13, 0, 2.8, c.trim, true);
    gable(F, -1.4, 1.4, -1.8, 0.3, 2.8, 3.95, 1, 0.15, rf, kr, 2, c.trim, KP(0.02), null);
    word(F, 'ΑΔΧ', 0, 3.2, 0.3, 0.36, red, { depth: 0.02 });
    door(F, 0, -1.8, 1.0, 2.2, red, {});
    for (const a of [-3.4, -2.5, 2.7]) rocker(F, a, -1.3, 0, c.trim);
    flight(F, 0, 0.25, 0, 1, 1.6, 0, C('#9A9790'));
    cbox(F, -4.8, 4.9, -17.8, -1.8, 3.2, F.lo - 2, 'adchi');   // the house only: the porch cbox above stays walkable
    clear(F, -5, 5, -1.8, 5);
  });

  // ---------------------------------------------------------------- Theta Xi, 777 Techwood (Tudor, half-timbered gables)
  run('theta xi', () => {
    const F = H('w42706780', 2, 0.9);
    if (!F) return;
    const br = C('#8A4A3A'), inf = C('#E6DDC6'), rf = C('#4A4D52'), k = KW(sty(0, 0, 0, 0, 1, 1)), w = [F.Y, 3.1, 2, 2.6], kr = KR(0);
    const kt = KW(sty(3, 4, 0, 0, 0, 1));
    walls(F, -19.6, -8.7, -29.9, -0.7, 6.0, br, k, w);
    gable(F, -19.6, -8.7, -29.9, -0.7, 6.0, 11.4, 1, 0.35, rf, kr, 3, inf, kt, w);
    walls(F, -16.0, -8.7, -4.0, 1.9, 3.1, br, k, w, 1 | 4 | 8);
    walls(F, -16.0, -8.7, -4.0, 1.9, 6.0, inf, kt, w, 1 | 4 | 8, 3.1);
    box(F, -16.1, -8.6, 2.95, 3.2, -4.0, 2.05, C('#3A2B22'), KP(0.03), null, false, true);
    gable(F, -16.0, -8.7, -6.0, 1.9, 6.0, 10.9, 1, 0.45, rf, kr, 2, inf, kt, w);
    walls(F, -3.9, 3.9, -20.8, 0, 6.0, br, k, w);
    gable(F, -3.9, 3.9, -20.8, 0, 6.0, 10.2, 1, 0.35, rf, kr, 3, inf, kt, w);
    walls(F, -7.5, -3.9, -27.0, -3.0, 4.6, br, k, [F.Y, 3.1, 1, 2.4]);
    gable(F, -7.5, -3.9, -27.0, -3.0, 4.6, 6.6, 1, 0.3, rf, kr, 3, br, k, w);
    door(F, -5.7, -3.0, 1.2, 2.6, c.oak, { arch: true, sur: c.cast, sw: 0.4, stone: true });
    flight(F, -5.7, -3.0, 0, 1, 1.8, 0, c.conc);
    word(F, 'ΘΞ', 0, 7.5, 0.0, 0.85, C('#3A2B22'));
    // hipped one-storey porch on the south side
    box(F, 3.9, 7.5, F.g(5.7, -4) - 0.5, 0, -8.0, 0.0, c.conc, KP(-0.05));
    for (const bb of [-7.6, -0.4]) column(F, 7.15, bb, 0.16, 0, 2.9, c.trim, true);
    hip(F, 3.9, 7.5, -8.0, 0.0, 2.9, 4.2, 0.3, rf, kr);
    cbox(F, 3.9, 7.5, -8.0, 0, 0, -3, 'thetaxi');
    // brick front wall with a cast-stone cap and black railing
    gwall(F, -19.6, 12.6, -6.6, 12.6, 0.7, 0.4, br, KP(0.05), c.cast, c.iron);
    gwall(F, -4.8, 12.6, 7.5, 12.6, 0.7, 0.4, br, KP(0.05), c.cast, c.iron);
    ringCol(F, 6.0);
    clear(F, -20, 8, 0, 12);
  });

  // ---------------------------------------------------------------- Sigma Chi, 770 Techwood (rotunda at 4th / Techwood)
  run('sigma chi', () => {
    const F = H('w42706784', 15, 0.6);
    if (!F) return;
    const br = C('#B06A50'), mr = C('#A8ADB0'), k = KW(sty(0, 0, 0, 0, 1, 1)), w = [F.Y, 3.4, 3, 2.7], kr = KR(2), lo = F.lo;
    walls(F, -11.15, 11.1, -16.5, 0, 10.4, br, k, w);
    hip(F, -11.15, 11.1, -16.5, 0, 10.4, 13.4, 0.5, mr, kr, c.trim);
    // south-west projection with stacked recessed balconies between brick piers
    walls(F, 11.1, 12.9, -16.7, -6.5, 10.4, br, KW(sty(0)), [F.Y, 3.4, 0, 1], 1 | 2 | 8);
    box(F, 11.0, 13.2, 10.2, 10.85, -16.9, -6.3, c.trim, KP(0.02), null, true, true);
    const Fs = turn(F, 12.9, -11.6, 1, 0);
    for (const x of [-3.2, 0, 3.2]) {
      for (let f = 0; f < 3; f++) {
        wallq(Fs, x - 1.25, x + 1.25, 0.03, f * 3.4 + 0.15, f * 3.4 + 2.9, C('#5E4E44'), KP(0.04), null);
        win(Fs, x, 0.05, f * 3.4 + 0.2, f * 3.4 + 2.5, 0.55, false, c.trim, 0.37, 0.5);
        if (f > 0) rail(Fs, x - 1.25, 0.1, x + 1.25, 0.1, f * 3.4 + 0.15, f * 3.4 + 1.1, c.trim, 0, 0.13);
      }
    }
    // the rotunda: recessed lower drum behind eight white columns, upper drum, cornice, faceted standing-seam cone
    const ra = 5.0, rb = -22.0;
    cyl(F, ra, rb, 4.9, lo, 6.9, 16, br, KW(sty(0, 0, 0, 0, 0, 1)), [F.Y, 3.4, 2, 2.6]);
    cyl(F, ra, rb, 6.3, 6.9, 10.6, 16, br, KW(sty(0, 0, 0, 0, 1, 1)), [F.Y, 3.4, 3, 2.3]);
    cyl(F, ra, rb, 6.45, 6.5, 7.15, 16, c.trim, KP(0.02));
    annulus(F, ra, rb, 4.9, 6.45, 6.5, 16, c.trim);
    cyl(F, ra, rb, 6.7, 10.55, 10.95, 16, c.trim, KP(0.02));
    annulus(F, ra, rb, 6.3, 6.7, 10.55, 16, c.trim);
    cone(F, ra, rb, 6.95, 10.95, 15.0, 10, mr, kr);
    for (let i = 0; i < 10; i++) { const t = (i / 10) * TAU; beam(F, [ra + 6.95 * Math.cos(t), 10.98, rb + 6.95 * Math.sin(t)], [ra, 15.02, rb], 0.12, c.trim); }
    for (let i = 0; i < 8; i++) {
      const t = ((194 + (157 * i) / 7) * Math.PI) / 180;
      column(F, ra + 5.85 * Math.cos(t), rb + 5.85 * Math.sin(t), 0.36, 0, 6.5, c.trim);
    }
    const Fr = turn(F, ra, rb - 4.9, 0, -1);
    door(Fr, 0, 0, 1.15, 2.5, C('#2B2D30'), { sur: c.trim });
    oculus(Fr, 0, 4.6, 0.02, 0.5);
    const tl = (300 * Math.PI) / 180, Fl = turn(F, ra + 6.3 * Math.cos(tl), rb + 6.3 * Math.sin(tl), Math.cos(tl), Math.sin(tl));
    word(Fl, 'ΣΧ', 0, 8.3, 0.02, 0.75, C('#2A2A2E'));
    for (const t of [250, 262, 290]) {
      const tr = (t * Math.PI) / 180, Fa = turn(F, ra + 7.6 * Math.cos(tr), rb + 7.6 * Math.sin(tr), Math.cos(tr), Math.sin(tr));
      rocker(Fa, 0, -0.3, Fa.g(0, 0), C('#9A7B55'));
    }
    ringCol(F, 10.4);
  });

  // ================================================================ the 20 houses without a photo
  const fronts = ctx.buildings && ctx.buildings.frontOf;
  PROC.forEach(([id, text, bear, sor], i) => run('house ' + id, () => {
    const b = byId.get(id);
    if (!b) return;
    const f = fronts ? fronts(id) : null;
    if (f) {
      const Fp = frame(f.x, f.z, f.nx, f.nz, 0, 0), wb = f.width / 2, ye = f.y + 0.7, hp = (wb + 0.2) * 0.42, fy = b.pad + 0.65;
      if (hp >= 1.25) word(Fp, text, 0, ye + 0.38 * hp, 3.3, clamp(0.36 * hp, 0.4, 1.0), c.navy, { depth: 0.03 });
      else word(Fp, text, 0, f.y + 0.35, 3.3, 0.48, c.navy, { depth: 0.03 });
      box(Fp, -0.12, 0.12, fy + 2.3, fy + 2.62, 0.02, 0.2, c.lamp, KP(0, 0, 1.6));
      if (sor) for (const s of [-0.4, 0.4]) rocker(Fp, -wb * 0.55 + s, 0.45, fy, c.trim);
      else couch(Fp, -wb * 0.5, 0.3, fy, C(COUCH_COL[i % COUCH_COL.length]));
      const nc = wb > 4.6 ? 6 : 4, cw = 0.27, sp = (2 * wb - 2 * cw - 0.3) / (nc - 1);
      if (i % 2 === 0 && sp - 2 * cw > 1.05) vflag(Fp, -wb + cw + 0.15 + sp * (nc - 1.5), 2.83, f.y - 0.05, 0.85, Math.min(1.45, f.y - fy - 0.6));
    }
    if (bear != null) {
      const bx = Math.sin((bear * Math.PI) / 180), bz = -Math.cos((bear * Math.PI) / 180), r = b.ring, n = r.length / 2;
      let best = -1, bs = 0;
      for (let e = 0; e < n; e++) {
        const j = (e + 1) % n, ex = r[2 * j] - r[2 * e], ez = r[2 * j + 1] - r[2 * e + 1], len = Math.hypot(ex, ez);
        if (len < 4) continue;
        const d = (ez * bx - ex * bz) / len;
        if (d > 0.8 && d * Math.min(len, 20) > bs) { bs = d * Math.min(len, 20); best = e; }
      }
      if (best >= 0) {
        const j = (best + 1) % n, x0 = r[2 * best], z0 = r[2 * best + 1], x1 = r[2 * j], z1 = r[2 * j + 1], len = Math.hypot(x1 - x0, z1 - z0);
        const Fw = frame((x0 + x1) / 2, (z0 + z1) / 2, (z1 - z0) / len, (x0 - x1) / len, 0, 0);
        const y = b.pad + Math.min(Math.max(0.5 * b.h, 2.3), 4.4), sz = 0.7, wd = textW(text, sz) + 0.6;
        box(Fw, -wd / 2, wd / 2, y - 0.55, y + 0.55, 0.0, 0.07, c.navy, KP(0.02), null, true, true);
        word(Fw, text, 0, y, 0.07, sz, c.goldL, { depth: 0.02, glow: 0.25 });
      }
    }
  }));

  // ================================================================ street dressing
  run('cars', () => {
    let ci = 0;
    const streets = ctx.world.roads.filter((r) => !r.tunnel && /^(residential|tertiary|secondary|primary|unclassified)$/.test(r.kind));
    const kerb = (px, pz) => {   // nearest street segment: [road, foot x, z, unit dir x, z]
      let best = null, bd = Infinity;
      for (const r of streets) for (let p = r.pts, i = 0; i + 3 < p.length; i += 2) {
        const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, L = Math.hypot(dx, dz) || 1;
        const u = clamp(((px - ax) * dx + (pz - az) * dz) / (L * L), 0, 1), d = Math.hypot(px - ax - u * dx, pz - az - u * dz);
        if (d < bd) { bd = d; best = [r, ax + u * dx, az + u * dz, dx / L, dz / L]; }
      }
      return bd < 4 ? best : null;
    };
    for (const [x0, z0, x1, z1, spots] of CARS) {
      const l = Math.hypot(x1 - x0, z1 - z0), fx0 = (x1 - x0) / l, fz0 = (z1 - z0) / l;
      for (const [t, s0] of spots) {
        const k = kerb(x0 + fx0 * t, z0 + fz0 * t);
        if (!k) continue;
        const [r, cx, cz, fx, fz] = k, pk = (r.park ?? PK[r.id]) || 0;
        let side = Math.sign(fx * fx0 + fz * fz0) * s0;   // the table's side in the road's own direction
        if (!(pk & (side > 0 ? 2 : 1))) side = -side;     // parking only on the other side: park there
        if (!(pk & (side > 0 ? 2 : 1))) continue;          // no parking lane on this road: no car
        const off = r.width / 2 - 1.15, x = cx - fz * side * off, z = cz + fx * side * off;
        const hx = side > 0 ? fx : -fx, hz = side > 0 ? fz : -fz, Fc = frame(x, z, -hz, hx, hAt(x, z), 0);
        const cc = C(CAR_COL[ci++ % CAR_COL.length]), gl = C('#2A3138'), tyre = C('#1C1C1E');
        box(Fc, -2.25, 2.25, 0.32, 0.95, -0.88, 0.88, cc, KP(0.03));
        for (const s of [-1, 1]) q(Fc, [[-1.45, 0.95, s * 0.8], [1.15, 0.95, s * 0.8], [0.55, 1.45, s * 0.7], [-1.0, 1.45, s * 0.7]], [0, 0, s], gl, KP(0.02));
        q(Fc, [[1.15, 0.95, -0.8], [1.15, 0.95, 0.8], [0.55, 1.45, 0.7], [0.55, 1.45, -0.7]], [1, 0.8, 0], gl, KP(0.02));
        q(Fc, [[-1.45, 0.95, -0.8], [-1.45, 0.95, 0.8], [-1.0, 1.45, 0.7], [-1.0, 1.45, -0.7]], [-1, 0.8, 0], gl, KP(0.02));
        q(Fc, [[-1.0, 1.45, -0.7], [0.55, 1.45, -0.7], [0.55, 1.45, 0.7], [-1.0, 1.45, 0.7]], [0, 1, 0], cc, KP(0.03));
        for (const a of [-1.45, 1.45]) for (const s of [-1, 1]) box(Fc, a - 0.32, a + 0.32, 0, 0.62, s * 0.8 - 0.12, s * 0.8 + 0.12, tyre, KP(0.02));
        col.addBox(x, z, 2.25, 0.9, Fc.yaw, { top: Fc.Y + 1.45, bottom: Fc.Y - 0.5, id: 'frat_row:car' });
      }
    }
  });
  // 740 Techwood, the new Baptist Collegiate Ministry (BCM) building, opening Fall 2027, shown as it will look when
  // finished (the developer's renderings, research/bcm.md): a five-storey bar along Techwood with a brick storefront
  // ground floor, light-grey panel floors 2-4, a dark board-and-batten top storey and a thin grey coping; a red-brick
  // corner tower at Techwood x Fourth with big 2x2 windows, a grey top storey and a deep flat cornice; lawn, shrubs, an
  // entrance plaza and a back courtyard with a fire pit. Footprint inferred: no site plan is published.
  run('bcm', () => {
    const unit = (x, z) => { const l = Math.hypot(x, z); return [x / l, z / l]; };
    const lineX = (p, d, x) => [x, p[1] + ((x - p[0]) / d[0]) * d[1]];
    const meet = (p, d, r, e) => { const s = ((r[0] - p[0]) * e[1] - (r[1] - p[1]) * e[0]) / (d[0] * e[1] - d[1] * e[0]); return [p[0] + d[0] * s, p[1] + d[1] * s]; };
    const add = (p, v, s) => [p[0] + v[0] * s, p[1] + v[1] * s];
    const inC = (poly, x, z) => {   // inside a convex ring of either winding
      let pos = 0, neg = 0;
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i], r = poly[(i + 1) % poly.length], s = (r[0] - p[0]) * (z - p[1]) - (r[1] - p[1]) * (x - p[0]);
        if (s > 0) pos++; else if (s < 0) neg++;
      }
      return !pos || !neg;
    };
    // lot edge A faces the Techwood x Fourth intersection, edge Bd runs along Fourth St; d = direction, n = outward normal
    const dA = unit(BCM[1][0] - BCM[0][0], BCM[1][1] - BCM[0][1]), nA = [dA[1], -dA[0]];
    const dB = unit(BCM[0][0] - BCM[4][0], BCM[0][1] - BCM[4][1]), nB = [dB[1], -dB[0]];
    const XF = 484.8, XB = 464.6, ZS = 3.2, TZ = -38.4;   // Techwood facade, back wall, south wall, tower's south side
    const pA = add(BCM[0], nA, -3.2), pB = add(BCM[4], nB, -2.5), pT = add(BCM[0], nA, -2.2);
    const c2 = meet(pA, dA, pB, dB), M = [[XF, ZS], lineX(pA, dA, XF), c2, lineX(pB, dB, XB), [XB, ZS]];
    const tc = lineX(pT, dA, XF + 1), tA = add(tc, dA, -9.5), T = [[XF + 1, TZ], tc, tA, add(tA, nA, -7), [478, TZ]];
    const sb = add(tA, nA, -1);   // where the side bay meets the tower on edge A
    const Y = hAt(XF + 1.5, -20) + 0.15, yb = ctx.terrain.ringStats(new Float32Array(BCM.flat())).min - 0.8, lo = yb - Y;
    const cen = [474, -22];
    const cBr = C('#9C4A36'), cPan = C('#C9C5BB'), cPan2 = C('#A9A8A2'), cDk = C('#3E4147'), cTw = C('#AEADA7'), cCope = C('#C8C7C1');
    const cRoof = C('#B4B3AD'), cFr = C('#2C2E32'), cCast = C('#D2CBBD'), cCan = C('#34363B'), cLawn = C('#6B9A45'), cPave = C('#C3BDAF'), cRev = C('#9A978F');
    const kBr = KW(sty(0)), wBr = [Y, 4, 0, 3], kBrW = KW(sty(0, 2, 0, 0, 0, 1)), kPan = KW(sty(1, 0, 0, 0, 0, 1, 0, 1)), kFlat = KW(sty(1)), bay = 3.4;
    // a facade frame on p0 -> p1: a in [-L/2, L/2], b outward, h above the floor level Y
    const fac = (p0, p1) => {
      const ex = p1[0] - p0[0], ez = p1[1] - p0[1], l = Math.hypot(ex, ez), mx = (p0[0] + p1[0]) / 2, mz = (p0[1] + p1[1]) / 2;
      let nx = ez / l, nz = -ex / l;
      if (nx * (cen[0] - mx) + nz * (cen[1] - mz) > 0) { nx = -nx; nz = -nz; }
      const F = frame(mx, mz, nx, nz, Y, yb);
      F.L = l;
      return F;
    };
    // bar facade: brick ground floor (storefront piers or punched windows), soldier course, panel floors 2-4, dark top storey
    // walk: garden-level row under the ground-floor row where the grade drops ~3.2 m (back and south walls);
    // street: vertical battens on the dark top storey, clear of the painted windows (same bay maths as the shader)
    function barFace(F, a0, a1, storeN, pc, walk = false, street = false) {
      wallq(F, a0, a1, 0, lo, 4.0, cBr, storeN ? kBr : kBrW, storeN ? wBr : walk ? [Y - 3.15, 3.15, 2, bay] : [Y, 4.0, 1, bay]);
      if (street) {
        const L = a1 - a0, nb = Math.max(1, Math.floor((L - 0.6) / bay)), off = 0.5 * (L - nb * bay), cBt = C('#2F3237');
        for (let a = a0 + 0.3; a < a1 - 0.1; a += 0.6) {
          const k = Math.min(nb - 1, Math.max(0, Math.floor((a - a0 - off) / bay)));
          if (Math.abs(a - (a0 + off + (k + 0.5) * bay)) < 0.75) continue;
          box(F, a - 0.03, a + 0.03, 13.5, 16.95, 0, 0.04, cBt, KP(0.03), null, false);
        }
      }
      wallq(F, a0, a1, 0, 4.0, 13.45, pc, kPan, [Y + 4.0, 3.15, 3, bay]);
      wallq(F, a0, a1, 0, 13.45, 17.0, cDk, kPan, [Y + 13.45, 3.15, 1, bay]);
      box(F, a0, a1, 3.78, 4.12, 0, 0.32, cCast, KP(0.03), null, true, true);
      for (const h of [7.15, 10.3]) box(F, a0, a1, h - 0.035, h + 0.035, 0, 0.03, cRev, KP(0.02), null, true, true);   // panel joints
      if (storeN) store(F, a0, a1, storeN);
    }
    // storefront: brick piers 0.22 m proud, dark frames, tall glass with mullions, lit warm at night
    function store(F, a0, a1, n) {
      const pw = 0.8, gw = (a1 - a0 - (n + 1) * pw) / n;
      for (let i = 0; i <= n; i++) { const pa = a0 + i * (pw + gw); box(F, pa, pa + pw, lo, 3.82, 0, 0.22, cBr, kBr, wBr, false); }
      for (let i = 0; i < n; i++) {
        const ga = a0 + pw + i * (pw + gw);
        q(F, [[ga, lo, 0.03], [ga + gw, lo, 0.03], [ga + gw, 3.72, 0.03], [ga, 3.72, 0.03]], [0, 0, 1], cFr, KP(0.02));
        win(F, ga + gw / 2, 0.05, 0.1, 2.75, gw / 2 - 0.08, false, cFr, 1.3, 0.7);
        win(F, ga + gw / 2, 0.05, 2.85, 3.62, gw / 2 - 0.08, false, cFr, 1.3, 0.7);
      }
    }
    // tower window: 2x2 panes in a dark frame; cast-stone head and sill in the brick floors
    function twin(F, a, h0, brick) {
      const W = 2.2, H = 1.9, hm = h0 + H * 0.55;
      q(F, [[a - W / 2 - 0.1, h0 - 0.1, 0.03], [a + W / 2 + 0.1, h0 - 0.1, 0.03], [a + W / 2 + 0.1, h0 + H + 0.1, 0.03], [a - W / 2 - 0.1, h0 + H + 0.1, 0.03]], [0, 0, 1], cFr, KP(0.02));
      win(F, a, 0.05, h0, hm - 0.04, W / 2, false, cFr, W / 2, 0.5);
      win(F, a, 0.05, hm + 0.04, h0 + H, W / 2, false, cFr, W / 2, 0.5);
      if (!brick) return;
      box(F, a - W / 2 - 0.25, a + W / 2 + 0.25, h0 + H + 0.1, h0 + H + 0.36, 0, 0.09, cCast, KP(0.03), null, true, true);
      box(F, a - W / 2 - 0.15, a + W / 2 + 0.15, h0 - 0.26, h0 - 0.1, 0, 0.12, cCast, KP(0.03), null, true, false);
    }
    // flat slab over a convex ring, offset outward by off with mitred corners: roof + coping, tower roof + cornice
    function slab(poly, h0, h1, off, kTop) {
      const n = poly.length, L2 = [];
      for (let i = 0; i < n; i++) {
        const p = poly[i], r = poly[(i + 1) % n], F = fac(p, r);
        L2.push([[p[0] + F.nx * off, p[1] + F.nz * off], unit(r[0] - p[0], r[1] - p[1]), [F.nx, F.nz]]);
      }
      const o = L2.map((l, i) => { const k = L2[(i + n - 1) % n]; return meet(k[0], k[1], l[0], l[1]); });
      q(WF, o.map((p) => [p[0], Y + h1, p[1]]), [0, 1, 0], cRoof, kTop);
      q(WF, o.map((p) => [p[0], Y + h0, p[1]]), [0, -1, 0], cCope, KP(0.02));
      for (let i = 0; i < n; i++) {
        const p = o[i], r = o[(i + 1) % n];
        q(WF, [[p[0], Y + h0, p[1]], [r[0], Y + h0, r[1]], [r[0], Y + h1, r[1]], [p[0], Y + h1, p[1]]], [L2[i][2][0], 0, L2[i][2][1]], cCope, KP(0.02));
      }
    }

    // ---- the bar: Techwood (storefronts and two door canopies), side bay on edge A, Fourth St, back and south walls
    const Ft = fac([XF, ZS], [XF, TZ]);
    barFace(Ft, -Ft.L / 2, Ft.L / 2, 7, cPan, false, true);
    for (const i of [1, 5]) {
      const a = -Ft.L / 2 + 0.8 + (i + 0.5) * ((Ft.L - 6.4) / 7 + 0.8) - 0.4;
      box(Ft, a - 1.5, a + 1.5, 3.4, 3.58, 0, 1.3, cCan, KP(0.03), null, true, true);
      box(Ft, a - 0.15, a + 0.15, 3.34, 3.4, 0.55, 0.75, c.lamp, KP(0, 0, 1.6));
    }
    const Fs = fac(sb, c2);
    barFace(Fs, -Fs.L / 2, Fs.L / 2, 1, cPan2, false, true);
    slab([sb, c2, add(c2, nA, -4), add(sb, nA, -4)], 17.4, 18.1, 0.8, KR(3));   // the side bay's own cornice
    for (const [p0, p1, w] of [[c2, M[3], 0], [M[3], M[4], 1], [M[4], M[0], 1]]) { const F = fac(p0, p1); barFace(F, -F.L / 2, F.L / 2, 0, cPan, !!w, !w); }
    slab(M, 17.0, 17.5, 0.55, KR(3));

    // ---- the corner tower: brick floors 1-4 with storefront base and canopy, grey top storey, dark band, deep cornice
    for (let i = 0; i < T.length; i++) {
      const F = fac(T[i], T[(i + 1) % T.length]), a0 = -F.L / 2, a1 = F.L / 2, inner = i === 3;
      if (!inner) {
        wallq(F, a0, a1, 0, lo, 13.45, cBr, kBr, wBr);
        box(F, a0, a1, 13.32, 13.58, 0, 0.12, cCast, KP(0.03), null, true, true);
      }
      wallq(F, a0, a1, 0, inner ? 16.9 : 13.45, 18.2, cTw, kFlat, [Y, 3.15, 0, 3]);
      wallq(F, a0, a1, 0, 18.2, 18.7, cDk, kFlat, [Y, 3.15, 0, 3]);
      if (i > 1) continue;
      const as = i === 0 ? [0] : [-2.35, 2.35];
      // fibre-cement panel reveals on the grey top storey, clear of the windows
      for (let a = a0 + 1.2; a < a1 - 0.2; a += 1.2) if (as.every((w) => Math.abs(a - w) > 1.25)) box(F, a - 0.02, a + 0.02, 13.6, 18.15, 0, 0.02, cRev, KP(0.02), null, false);
      box(F, a0, a1, 16.43, 16.47, 0, 0.02, cRev, KP(0.02), null, false);
      for (let f = 0; f < 4; f++) for (const a of as) twin(F, a, 4.0 + f * 3.15 + 0.75, f < 3);
      store(F, a0, a1, i === 0 ? 1 : 3);
      box(F, a0 - (i ? 1.6 : 0), a1, 3.72, 3.98, 0, 1.6, cCan, KP(0.03), null, true, true);
      for (const a of as) box(F, a - 0.15, a + 0.15, 3.66, 3.72, 0.75, 0.95, c.lamp, KP(0, 0, 1.6));
    }
    slab(T, 18.7, 19.5, 1.0, KR(3));

    // ---- grounds: lawn over the lot, paved entrance plaza along edge A, paved back courtyard with a fire pit, shrubs
    // lawn and paving: 2.5 m triangles inside the terrain's own triangles (so they sit flat on it), clipped to the lot
    // (pushed 0.8 m past its south, west and Fourth St edges to cover the old site's clay)
    const lotL = BCM.map((p, i) => { const r = BCM[(i + 1) % BCM.length], d = unit(r[0] - p[0], r[1] - p[1]), o = [0, 0, 0.8, 0.8, 0.8][i]; return [[p[0] + d[1] * o, p[1] - d[0] * o], d]; });
    const lotR = lotL.map((l, i) => { const k = lotL[(i + lotL.length - 1) % lotL.length]; return meet(k[0], k[1], l[0], l[1]); });
    function clipTo(pts, ring) {
      for (let i = 0; i < ring.length && pts.length; i++) {
        const p = ring[i], r = ring[(i + 1) % ring.length], ex = r[0] - p[0], ez = r[1] - p[1], out = [];
        const sd = (v) => ex * (v[1] - p[1]) - ez * (v[0] - p[0]);
        for (let j = 0; j < pts.length; j++) {
          const u = pts[j], v = pts[(j + 1) % pts.length], su = sd(u), sv = sd(v);
          if (su >= 0) out.push(u);
          if ((su >= 0) !== (sv >= 0)) { const t = su / (su - sv); out.push([u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]); }
        }
        pts = out;
      }
      return pts;
    }
    // paved: entrance plaza between the tower and Fourth St, back courtyard, walks to the two Techwood doors (positive rings)
    const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    const pz = add(BCM[0], nA, -3.6);
    const paveR = [[add(BCM[0], dA, -5), add(BCM[0], dA, 25), add(pz, dA, 25), add(pz, dA, -5)], rect(450, -24, XB, 1), rect(XF, -7.5, 488, -4.3), rect(XF, -30.9, 488, -27.7)];
    const tr = ctx.terrain, gs = tr.dx / 2, gx0 = tr.x0 + Math.floor((448 - tr.x0) / tr.dx) * tr.dx, gz0 = tr.z0 + Math.floor((-57 - tr.z0) / tr.dx) * tr.dx;
    for (let x = gx0; x < 490; x += gs) for (let z = gz0; z < 10; z += gs) {
      for (const tri of [[[x, z], [x + gs, z], [x, z + gs]], [[x + gs, z], [x + gs, z + gs], [x, z + gs]]]) {
        if (tri.every((p) => inC(M, p[0], p[1]) || inC(T, p[0], p[1]))) continue;
        const pts = clipTo(tri, lotR);
        if (pts.length < 3) continue;
        q(WF, pts.map((p) => [p[0], hAt(p[0], p[1]) + 0.05, p[1]]), [0, 1, 0], cLawn, KP(0.12));
        for (const pv of paveR) {
          const pp = clipTo(pts, pv);
          if (pp.length >= 3) q(WF, pp.map((p) => [p[0], hAt(p[0], p[1]) + 0.09, p[1]]), [0, 1, 0], cPave, KP(0.04));
        }
      }
    }
    const fx = 457.5, fz = -11.5, fg = hAt(fx, fz);
    cyl(WF, fx, fz, 0.95, fg - 0.2, fg + 0.45, 10, c.granite, KS(0), null, true);
    q(WF, Array.from({ length: 10 }, (_, i) => [fx + 0.7 * Math.cos((i / 10) * TAU), fg + 0.47, fz + 0.7 * Math.sin((i / 10) * TAU)]), [0, 1, 0], c.dark, KP(0.1));
    col.addCircle(fx, fz, 0.95, { top: fg + 0.45, bottom: fg - 1, id: 'bcm:firepit', walkable: true }, 10);
    for (const s of [-1, 1]) { const g = hAt(fx, fz + s * 2.6); box(WF, fx - 1.2, fx + 1.2, g - 0.2, g + 0.45, fz + s * 2.6 - 0.25, fz + s * 2.6 + 0.25, C('#7C6248'), KP(0.1)); }
    for (const [z0, z1] of [[-37, -31.5], [-27, -8.5], [-3.5, 2.5]]) { const g = hAt(XF + 1, (z0 + z1) / 2); box(WF, XF + 0.7, XF + 1.4, g - 0.3, g + 0.5, z0, z1, c.hedge, KP(0.35)); }

    // ---- collision: walls block, the roofs are walkable
    const ring = (poly) => {
      let ar = 0;
      for (let i = 0; i < poly.length; i++) { const p = poly[i], r = poly[(i + 1) % poly.length]; ar += p[0] * r[1] - r[0] * p[1]; }
      return new Float32Array((ar < 0 ? [...poly].reverse() : poly).flat());
    };
    col.addPolygon(ring(M), { top: Y + 17.5, bottom: yb - 2, id: 'bcm:bar' });
    col.addPolygon(ring(T), { top: Y + 19.5, bottom: yb - 2, id: 'bcm:tower' });
    // no trees inside the walls (plus 2 m) or on the paving; the lawn and the Techwood strip stay open to the trees module
    const grow = (poly, d) => {
      const r = ring(poly), n = r.length / 2, Ls = [];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, e = unit(r[2 * j] - r[2 * i], r[2 * j + 1] - r[2 * i + 1]);
        Ls.push([[r[2 * i] + e[1] * d, r[2 * i + 1] - e[0] * d], e]);
      }
      return new Float32Array(Ls.flatMap((l, i) => meet(Ls[(i + n - 1) % n][0], Ls[(i + n - 1) % n][1], l[0], l[1])));
    };
    ctx.treeless.push(grow(M, 2), grow(T, 2), ...paveR.map(ring));
    // No Techwood street oaks: the baked carriageway (parking both sides) reaches x 489.3, leaving a 2 m walk to the facade.
  });

  // ================================================================ meshes
  const mat = L.litMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    vertexPars: 'attribute vec4 aK; attribute vec4 aW; varying vec4 vK; varying vec4 vW;',
    vertexMain: 'vK = aK; vW = aW;',
    fragmentPars: FRAG_PARS,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uMortar: { value: L.linV('#C9C0B0') }, uStoneC: { value: L.linV('#D8CCAE') }, uGlassC: { value: L.linV('#3E4F5C') },
      uTimb: { value: L.linV('#3A2B22') }, uWarm: { value: new THREE.Vector3(1.0, 0.72, 0.42) },
      uF0: { value: L.linV('#EEEDE7') }, uF1: { value: L.linV('#D8CCAE') }, uF2: { value: L.linV('#1E2022') },
      uF3: { value: L.linV('#3E4A36') }, uF4: { value: L.linV('#5B3A2A') }, uF5: { value: L.linV('#4A4440') },
      uS1: { value: L.linV('#4F6E86') }, uS2: { value: L.linV('#23262A') }, uS3: { value: L.linV('#B5262E') },
      uS4: { value: L.linV('#3E4A36') }, uS5: { value: L.linV('#2E3236') },
      uFRed: { value: L.linV('#B22234') }, uFWhite: { value: L.linV('#EDEBE6') }, uFBlue: { value: L.linV('#3C3B6E') },
    },
  });
  const matX = L.litMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    vertexPars: 'attribute vec4 aK; attribute vec4 aW; attribute vec2 aT; varying vec4 vK; varying vec4 vW; varying vec2 vT;',
    vertexMain: 'vK = aK; vW = aW; vT = aT;',
    fragmentPars: XFRAG_PARS,
    fragmentMain: XFRAG_MAIN,
    uniforms: { uAtlas: { value: A.tex } },
  });
  const group = new THREE.Group();
  group.name = 'frat_row';
  const mesh = new THREE.Mesh(B.build(THREE), mat);
  mesh.name = 'frat_row';
  mesh.matrixAutoUpdate = false;
  group.add(mesh);
  const meshX = new THREE.Mesh(X.build(THREE), matX);
  meshX.name = 'frat_row:cut';
  meshX.matrixAutoUpdate = false;
  group.add(meshX);
  ctx.castShadow(mesh, L.depthMaterial({ side: THREE.DoubleSide }));
  return group;
}

// ------------------------------------------------------------------ glyph atlas: 8 x 8 cells of 128 px, white on black
function glyphAtlas(THREE) {
  const S = 1024, cell = 128, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, S, S);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const map = new Map(), fonts = { s: '700 92px "Times New Roman", Times, Georgia, serif', n: '700 92px "Helvetica Neue", Helvetica, Arial, sans-serif' };
  let i = 0;
  for (const [set, chars] of [['s', GREEK + LATIN], ['n', GREEK]]) {
    g.font = fonts[set];
    const cap = g.measureText('H').actualBoundingBoxAscent || 66;
    for (const ch of chars) {
      if (i >= 64) break;
      g.fillText(ch, (i % 8) * cell + cell / 2, Math.floor(i / 8) * cell + cell / 2 + cap / 2);
      map.set(set + ch, { i, adv: g.measureText(ch).width / cap, k: cell / cap });
      i++;
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.format = THREE.RedFormat;   // the shader reads one channel: a quarter of the memory
  tex.anisotropy = 4;
  return { map, tex };
}

// ------------------------------------------------------------------ merged geometry builder
// face(pts, hint, colour, k = [kind, a, b, c], w = vec4, uv, kv): convex planar polygon (fan). Kinds with a u along the
// face (walls, glass, stone; railings in the cut-out mesh) get k[1] = u from the face's left edge and k[2] = its width.
function builder(cut) {
  const P = [], N = [], Cl = [], K = [], W = [], T = [], I = [];
  let nv = 0;
  const auto = (k0) => (cut ? k0 === RAIL : k0 === WALL || k0 === GLASS || k0 === STONE);
  return {
    face(pts, h, cc, k, w, uv, kv) {
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
      }
      const len = Math.hypot(nx, ny, nz);
      if (len < 1e-9) return;
      const flip = nx * h[0] + ny * h[1] + nz * h[2] < 0, s = (flip ? -1 : 1) / len;
      nx *= s; ny *= s; nz *= s;
      let us = null, Lw = 0;
      if (!kv && auto(k[0])) {
        let tx = nz, tz = -nx;
        const tl = Math.hypot(tx, tz);
        if (tl < 0.3) { tx = 1; tz = 0; } else { tx /= tl; tz /= tl; }
        us = pts.map((p) => p[0] * tx + p[2] * tz);
        const m = Math.min(...us);
        us = us.map((u) => u - m);
        Lw = Math.max(...us);
      }
      const b = nv;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        P.push(p[0], p[1], p[2]); N.push(nx, ny, nz); Cl.push(cc.r, cc.g, cc.b);
        if (kv) K.push(kv[i][0], kv[i][1], kv[i][2], kv[i][3]);
        else if (us) K.push(k[0], us[i], Lw, k[3]);
        else K.push(k[0], k[1], k[2], k[3]);
        if (w) W.push(w[0], w[1], w[2], w[3]); else W.push(0, 0, 0, 0);
        if (cut) T.push(uv ? uv[i][0] : 0, uv ? uv[i][1] : 0);
        nv++;
      }
      for (let i = 1; i < pts.length - 1; i++) if (flip) I.push(b, b + i + 1, b + i); else I.push(b, b + i, b + i + 1);
    },
    build(THREE) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3));
      g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4));
      g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 4));
      if (cut) g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 2));
      g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
      g.computeBoundingSphere();
      return g;
    },
  };
}

// ------------------------------------------------------------------ shaders
// vK.x kind. PLAIN: y mottling (< 0 speckle), z glow tint (0 warm lamp, 1 own colour), w night glow. WALL: y u, z face
// width, w style (sty); vW = floor-level y, floor height, window floors, bay. ROOF: y 0 shingle, 1 slate, 2 standing seam,
// 3 flat. GLASS: y u, z width, frame colour = vertex colour; vW = mullion spacing, floor height, base y, lit fraction.
// FLAG: y, z = u (hoist to fly), v (bottom to top). STONE: y u, z width, w 0 ashlar / 1 rubble.
const COMMON = /* glsl */ `
varying vec4 vK;
varying vec4 vW;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float gridD(float x, float s) { float f = fract(x / s); return min(f, 1.0 - f) * s; }
`;

const FRAG_PARS = /* glsl */ `${COMMON}
uniform vec3 uMortar, uStoneC, uGlassC, uTimb, uWarm;
uniform vec3 uF0, uF1, uF2, uF3, uF4, uF5, uS1, uS2, uS3, uS4, uS5, uFRed, uFWhite, uFBlue;
float winD(float x, float y, float hw, float y0, float y1, float arch) {
  if (arch > 0.5) return max(length(vec2(x, max(y - (y1 - hw), 0.0))) - hw, y0 - y);
  return max(abs(x) - hw, max(y0 - y, y - y1));
}
vec3 brick(vec2 q, vec3 base, float au, float ay) {
  float c = q.y / 0.0677, row = floor(c);
  float bu = q.x / 0.203 + 0.5 * mod(row, 2.0);
  float fineB = clamp(0.3 / max(fwidth(c), 1e-4) - 0.2, 0.0, 1.0);
  vec3 br = base * (0.92 + 0.14 * vnoise(q * 0.35));
  vec3 brD = br * (0.82 + 0.34 * hash2(vec2(floor(bu), row)));
  float joint = max(thin(gridD(c, 1.0) * 0.0677, 0.006, ay), thin(gridD(bu, 1.0) * 0.203, 0.006, au));
  return mix(mix(br, uMortar, 0.07), mix(brD, uMortar, joint), fineB);
}
vec3 palF(float i) { return i < 0.5 ? uF0 : i < 1.5 ? uF1 : i < 2.5 ? uF2 : i < 3.5 ? uF3 : i < 4.5 ? uF4 : uF5; }
vec3 palS(float i) { return i < 1.5 ? uS1 : i < 2.5 ? uS2 : i < 3.5 ? uS3 : i < 4.5 ? uS4 : uS5; }
`;

const FRAG_MAIN = /* glsl */ `
float kind = floor(vK.x + 0.5);
vec3 P = vWorld;
float ay = max(fwidth(P.y), 1e-4);
vec3 base = vColor;
if (kind < 0.5) {
  float m = vK.y >= 0.0 ? vnoise(P.xz * 3.1 + P.y * 2.3) : hash2(floor(P.xz * 24.0 + P.y * 11.0));
  albedo = base * (1.0 + abs(vK.y) * (2.0 * m - 1.0));
  if (vK.w > 0.0) {
    float own = clamp(vK.z, 0.0, 1.0);
    albedo *= 1.0 - 0.5 * uNight * (1.0 - own);
    emissive += mix(uWarm, base, own) * vK.w * uNight;
  }
} else if (kind < 1.5) {
  // ---------------- walls: brick / render / siding / half-timber, plinth, string courses, painted windows
  float u = vK.y, L = vK.z, s = floor(vK.w + 0.5);
  float mt = mod(s, 4.0), fr = mod(floor(s / 4.0), 8.0), sh = mod(floor(s / 32.0), 8.0);
  float ar = mod(floor(s / 256.0), 2.0), li = mod(floor(s / 512.0), 2.0), wc = mod(floor(s / 1024.0), 4.0), bd = mod(floor(s / 4096.0), 4.0), md = floor(s / 16384.0);
  float y = P.y - vW.x, fh = max(vW.y, 1.0), nf = vW.z, bay = max(vW.w, 0.8);
  float au = max(fwidth(u), 1e-4);
  vec2 q = vec2(u, P.y);
  if (mt < 0.5) albedo = brick(q, base, au, ay);
  else if (mt < 1.5) albedo = base * (0.95 + 0.1 * fbm3(q * 1.3));
  else if (mt < 2.5) albedo = base * (0.96 + 0.06 * vnoise(q * 2.0)) * (1.0 - 0.28 * thin(gridD(P.y, 0.2), 0.014, ay));
  else {
    float cu = floor(u / 0.9), fu = fract(u / 0.9), fv = fract(y / 1.4);
    float tb = max(thin(gridD(u, 0.9), 0.07, au), thin(gridD(y, 1.4), 0.08, ay));
    tb = max(tb, thin(abs(fu - fv) * 0.9, 0.06, au) * step(mod(cu, 3.0), 0.5));
    albedo = mix(base * (0.95 + 0.08 * vnoise(q * 1.7)), uTimb, tb);
  }
  float pl = 1.0 - inside(y, 0.0, 1e5, ay);
  vec3 plc = mt < 0.5 ? albedo * 0.8 : mix(base * 0.78, uStoneC * 0.8, 0.5) * (1.0 - 0.3 * thin(gridD(y, 0.45), 0.02, ay));
  albedo = mix(albedo, plc, pl);
  if (bd > 0.5) {
    vec3 bc = bd < 1.5 ? uStoneC : uF0;
    float fy = y - fh * floor(y / fh + 0.5);
    float band = inside(fy, -0.16, 0.1, ay) * step(0.5, y) * step(y, nf * fh + 0.3);
    band = max(band, inside(y, -0.12, 0.14, ay));
    albedo = mix(albedo, bc, band);
  }
  float fl = floor(y / fh);
  if (fl >= 0.0 && fl < nf && L > 1.2) {
    float yy = y - fl * fh;
    float nb = max(1.0, floor((L - 0.6) / bay));
    float off = 0.5 * (L - nb * bay);
    float cell = floor((u - off) / bay);
    float x = u - off - (cell + 0.5) * bay;
    float ok = step(0.0, cell) * step(cell, nb - 1.0);
    float hw = wc < 0.5 ? 0.42 : 0.58;
    float y0 = min(0.88, fh * 0.3), y1 = fh - 0.5;
    if (wc > 1.5 && wc < 2.5) { x = abs(x) - 0.44; hw = 0.38; }
    if (wc > 2.5) { hw = 0.5 * bay - 0.07; y0 = fh * 0.6; y1 = fh - 0.3; }
    float arch = ar * (1.0 - step(0.5, fl));
    if (ok > 0.5) {
      float d = winD(x, yy, hw, y0, y1, arch);
      float top = y1 - arch * hw;
      float frameM = clamp(0.5 - d / au, 0.0, 1.0);
      float glassM = clamp(0.5 - (d + 0.075) / au, 0.0, 1.0);
      if (md > 0.5) {
        glassM *= 1.0 - thin(abs(x), 0.03, au);
        glassM *= 1.0 - thin(abs(yy - 0.5 * (y0 + top)), 0.035, ay);
      } else if (wc < 2.5) {
        glassM *= 1.0 - 0.85 * thin(gridD(x + hw, 2.0 * hw / 3.0), 0.018, au);
        glassM *= 1.0 - 0.85 * thin(gridD(yy - y0, (top - y0) / 4.0), 0.018, ay);
        glassM *= 1.0 - thin(abs(yy - 0.5 * (y0 + top)), 0.035, ay);
      } else glassM *= 1.0 - thin(gridD(x + hw, 1.2), 0.03, au);
      float sill = (1.0 - md) * inside(yy, y0 - 0.12, y0, ay) * inside(abs(x), -1.0, hw + 0.1, au);
      float lint = li * (1.0 - arch) * inside(yy, y1, y1 + 0.26, ay) * inside(abs(x), -1.0, hw + 0.16, au);
      float key = li * (1.0 - arch) * inside(yy, y1 - 0.04, y1 + 0.32, ay) * inside(abs(x), -1.0, 0.11 + (yy - y1) * 0.2, au);
      albedo = mix(albedo, uStoneC, max(sill, lint));
      albedo = mix(albedo, uStoneC * 1.04, key);
      if (arch > 0.5) albedo = mix(albedo, uStoneC * 0.96, li * step(top, yy) * inside(d, 0.0, 0.2, au));
      if (sh > 0.5) {
        float xs = abs(x) - hw - 0.08;
        float shM = inside(xs, 0.0, hw * 0.8, au) * inside(yy, y0, y1 - arch * hw, ay);
        albedo = mix(albedo, palS(sh) * (1.0 - 0.25 * thin(gridD(yy, 0.09), 0.012, ay)), shM);
      }
      vec2 id = vec2(cell + floor(L * 13.7), fl + 17.0 * floor(n.x * 3.0 + n.z * 7.0 + vW.x * 0.37 + 40.0));
      vec3 g = uGlassC * (0.78 + 0.35 * clamp((yy - y0) / max(y1 - y0, 0.1), 0.0, 1.0)) * (0.85 + 0.3 * hash2(id + 3.0)) + uHorizon * 0.06;
      albedo = mix(albedo, palF(fr), frameM);
      albedo = mix(albedo, g, glassM);
      emissive += uWarm * (0.45 + 0.4 * hash2(id + 23.0)) * step(hash2b(id), 0.5) * glassM * uNight;
    }
  }
} else if (kind < 2.5) {
  // ---------------- roofs: shingle / variegated slate courses by height, standing seams down the slope, flat
  float st = floor(vK.y + 0.5);
  float hl = length(n.xz);
  vec2 dh = n.xz / max(hl, 1e-3);
  float u = P.x * dh.y - P.z * dh.x;
  if (st > 2.5 || hl < 0.12) albedo = base * (0.88 + 0.22 * fbm3(P.xz * 0.6));
  else if (st > 1.5) {
    float au = max(fwidth(u), 1e-4);
    albedo = base * (0.94 + 0.08 * vnoise(P.xz * 0.7)) * (1.0 - 0.32 * thin(gridD(u, 0.45), 0.025, au));
  } else {
    float cs = st > 0.5 ? 0.17 : 0.2, tw = st > 0.5 ? 0.3 : 0.34;
    float cc = P.y / cs, r = floor(cc);
    float uu = u / tw + 0.5 * mod(r, 2.0);
    float fineR = clamp(0.25 / max(fwidth(cc), 1e-4) - 0.2, 0.0, 1.0);
    vec2 tid = vec2(floor(uu), r);
    vec3 tile = base * (0.8 + 0.34 * hash2(tid));
    if (st > 0.5) tile *= mix(vec3(1.0), vec3(0.9, 0.86, 1.08), step(0.62, hash2b(tid)));
    tile *= 1.0 - 0.32 * thin(gridD(cc, 1.0) * cs, 0.012, ay);
    albedo = mix(base * (0.93 + 0.12 * vnoise(P.xz * 0.5)), tile, fineR);
  }
} else if (kind < 3.5) {
  // ---------------- glass: frame bars, mullions, spandrels, warm lit panes at night
  float u = vK.y, L = vK.z;
  float au = max(fwidth(u), 1e-4);
  float ms = vW.x, fh = vW.y, yy = P.y - vW.z;
  float bar = thin(min(u, L - u), 0.07, au);
  if (ms > 0.0) bar = max(bar, thin(gridD(u, ms), 0.035, au));
  float spd = 0.0, fi = 0.0;
  if (fh > 0.0) { bar = max(bar, thin(gridD(yy, fh), 0.05, ay)); spd = inside(mod(yy, fh), -1.0, 0.5, ay) * step(0.6, yy); fi = floor(yy / fh); }
  vec2 id = vec2(floor(u / max(ms, 0.6)), fi) + floor(L * 7.0 + vW.z);
  float gv = fh > 0.0 ? fract(yy / fh) : clamp(yy / 3.0, 0.0, 1.0);
  vec3 g = uGlassC * (0.72 + 0.32 * hash2(id)) * (0.9 + 0.2 * gv) + uHorizon * 0.1 * (0.6 + 0.4 * abs(n.y));
  albedo = mix(g, base * 0.6, spd);
  albedo = mix(albedo, base, bar);
  emissive += uWarm * (0.45 + 0.3 * hash2(id + 9.0)) * step(hash2b(id + 5.0), vW.w) * (1.0 - bar) * (1.0 - spd) * uNight;
} else if (kind < 4.5) {
  // ---------------- US flag
  float fu = vK.y, fv = vK.z;
  vec3 fc = mod(floor(fv * 13.0), 2.0) < 0.5 ? uFRed : uFWhite;
  if (fu < 0.4 && fv > 6.0 / 13.0) {
    vec2 qq = vec2(fu / 0.4 * 6.0, (fv - 6.0 / 13.0) / (7.0 / 13.0) * 5.0);
    fc = mix(uFBlue, uFWhite, 0.85 * (1.0 - step(0.25, length(fract(qq) - 0.5))));
  }
  albedo = fc * (0.86 + 0.22 * vnoise(vec2(fu * 4.0 - uTime * 0.6, fv * 2.0)));
} else {
  // ---------------- stone: ashlar courses or rubble
  float u = vK.y, st = floor(vK.w + 0.5);
  float au = max(fwidth(u), 1e-4);
  float ch = st > 0.5 ? 0.3 : 0.45, cw = st > 0.5 ? 0.5 : 0.9;
  float r = floor(P.y / ch);
  float cu = u / cw + 0.5 * mod(r, 2.0) + (st > 0.5 ? 0.37 * hash2(vec2(r, 7.0)) : 0.0);
  vec2 cid = vec2(floor(cu), r);
  vec3 sc = base * (0.84 + 0.3 * hash2(cid));
  if (st > 0.5) sc *= 0.82 + 0.36 * hash2b(cid);
  float joint = max(thin(gridD(P.y, ch), 0.014, ay), thin(gridD(cu, 1.0) * cw, 0.014, au));
  albedo = mix(sc, sc * 0.62, joint);
}
`;

// Cut-out mesh: glyphs (atlas alpha test, faint own-colour glow at night) and railing patterns (vW = bottom y, top y,
// spacing).
const XFRAG_PARS = /* glsl */ `${COMMON}
varying vec2 vT;
uniform sampler2D uAtlas;
`;

const XFRAG_MAIN = /* glsl */ `
float kind = floor(vK.x + 0.5);
vec3 P = vWorld;
float ay = max(fwidth(P.y), 1e-4);
if (kind < 0.5) {
  if (texture(uAtlas, vT).r < 0.5) discard;
  emissive += vColor * vK.y * uNight;
} else {
  float u = vK.y, pat = floor(vK.w + 0.5), yb = vW.x, yt = vW.y, sp = max(vW.z, 0.05);
  float au = max(fwidth(u), 1e-4);
  float m = max(inside(P.y, yt - 0.06, yt + 1.0, ay), inside(P.y, yb - 1.0, yb + 0.05, ay));
  if (pat < 0.5) m = max(m, thin(gridD(u, sp), 0.024, au));
  else if (pat < 1.5) {
    float qy = P.y - yb;
    m = max(m, max(thin(gridD(u + qy, 0.7), 0.028, au), thin(gridD(u - qy, 0.7), 0.028, au)));
    m = max(m, thin(gridD(u, 2.1), 0.06, au));
  } else if (pat < 2.5) {
    float f = fract(u / sp);
    m = thin(gridD(u, sp), 0.045, au);
    m = max(m, thin(abs(P.y - (yt - 0.1 - 0.64 * f * (1.0 - f))), 0.014, ay));
  } else {
    m = max(m, thin(gridD(u, sp), 0.014, au));
    m = max(m, inside(P.y, yt - 0.2, yt - 0.16, ay));
  }
  if (m < 0.5) discard;
}
`;
