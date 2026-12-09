// D. M. Smith Building (1923, built as the Carnegie Physics Building), Cherry St at Bobby Dodd Way.
// Georgia Tech's first Collegiate Gothic building: a U of three brick wings (north, west, south) with steep slate
// roofs, the court between them filled by a low lecture hall with a flat roof. Limestone base course, water table,
// belt course, long-and-short quoins on every corner and pavilion edge, stone-framed paired windows set in real
// openings, coped gables with kneelers, finials and cartouches, two-tier bays and oriels on corbels. Two porticoed
// fronts, mirror images of each other: west (Cherry St; big canted bay at the north end) and south (big canted bay
// at the east end, with the 2025 ramp). The north face (Bobby Dodd Way) is plain: a coped gable with a box oriel at
// the west end, a hooded door at grade and the "1923" wall dormer near the east end. Basement windows only where the
// ground leaves them clear; the foundation runs below the lowest ground along every wall. Checked against photos
// from Cherry St, Crosland Tower and the north-west corner (1923-2026).
// One mesh, one material: brick, stone, slate, glass and night glow are painted in the shader from a per-vertex kind.

export const meta = {
  key: 'dm_smith',
  name: 'D. M. Smith Building',
  osmIds: ['w42830677'],
  anchor: [202, 112],
  facts: [
    'Opened in 1923 as the Carnegie Physics Building',
    "Georgia Tech's first Collegiate Gothic building: brick over a concrete frame",
    'A $26M renovation kept the exterior and reopened it in January 2026',
  ],
};

const BRICK = 0, STONE = 1, SLATE = 2, GLASS = 3, DARK = 4, WOOD = 5, CONC = 6, MEMB = 7, LAMP = 8;
const D2R = Math.PI / 180;

// Plan, world metres (+x east, +z south), squared off from OSM way 42830677.
const XW = 186.7;              // west (Cherry St) wall
const XS = 188.2;              // the two corner strips of the west front, set back 1.5 m
const NS0 = 98.0, NS1 = 126.0; // the west wall runs between the strips
const ZN = 94.9, ZS = 129.3;   // north (Bobby Dodd Way) and south walls
const XE = 217.6;              // east gable ends of the north and south wings
const XR = 215.05;             // east wall of the low lecture hall between them
const D = 8.2, HD = D / 2;     // wing depth
const PITCH = 42, TN = Math.tan(PITCH * D2R);

export async function build(ctx) {
  const { THREE } = ctx;
  const L = ctx.look, C = (h) => L.lin(h), hAt = ctx.heightAt, col = ctx.collide, id = (s) => 'dm_smith:' + s;
  const detail = (ctx.quality && ctx.quality.detail) || 1;
  const B = builder();
  const c = {
    brick: C('#8A4E3C'), brick2: C('#83493A'), stone: C('#CFC7B6'), slate: C('#5F6368'), dark: C('#2C2926'),
    wood: C('#3B2A1E'), conc: C('#B9B4A8'), block: C('#9E9C96'), mulch: C('#4A3426'), memb: C('#8F8E88'),
    lamp: C('#F3E6C4'), hvac: C('#A3A6A6'), glass: C('#2E3B45'),
  };

  // ---------------------------------------------------------------- levels
  // Everything is set from the ground along the west front (about 14.1 here): the basement is a daylight basement
  // there, the ground falls 2-5 m to the north-east and east walls, which show the foundation.
  const gw = [];
  for (let z = NS0; z <= NS1; z += 1) gw.push(hAt(XW - 0.6, z));
  gw.sort((a, b) => a - b);
  const G = gw[gw.length >> 1];
  const BS = G + 0.35, F1 = G + 1.6, E = G + 13.6, YC = G + 8.7, YP = G + 9.6, BELT = G + 9.9;
  // b: the north face's lower row, nearly full height because the ground falls toward Bobby Dodd Way.
  const ROW = { B: [G + 0.35, G + 1.45], b: [G - 0.3, G + 1.3], 1: [G + 2.4, G + 4.5], 2: [G + 6.3, G + 8.4], 3: [G + 10.2, G + 12.3] };
  const RIDGE = E + HD * TN;

  // Main roof: three gabled wings, hipped where they meet the west front, coped gable ends on the east.
  function roofY(x, z) {
    const xl = x - XW, zn = z - ZN, zs = ZS - z;
    let r = -Infinity;
    if (xl <= D + 1e-6) r = Math.max(r, Math.min(xl, D - xl, zn, zs));
    if (zn <= D + 1e-6) r = Math.max(r, Math.min(zn, D - zn, xl));
    if (zs <= D + 1e-6) r = Math.max(r, Math.min(zs, D - zs, xl));
    return E + TN * Math.max(0, r);
  }

  // Seeded random for which windows are lit.
  let seed = 9231;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  // ---------------------------------------------------------------- frames
  // A wall frame: a runs along the wall (t), b out of it (n), y up. P(a, y, b) -> world point.
  function frame(ox, oz, tx, tz, nx, nz, len) {
    return {
      ox, oz, tx, tz, nx, nz, L: len,
      P: (a, y, b) => [ox + tx * a + nx * b, y, oz + tz * a + nz * b],
      n: [nx, 0, nz], t: [tx, 0, tz],
      sub(a0, a1) { return frame(ox + tx * a0, oz + tz * a0, tx, tz, nx, nz, a1 - a0); },
    };
  }
  const fZ = (X, z0, z1, nx) => frame(X, z0, 0, 1, nx, 0, z1 - z0);   // wall at x = X, running south
  const fX = (Z, x0, x1, nz) => frame(x0, Z, 1, 0, 0, nz, x1 - x0);   // wall at z = Z, running east
  const neg = (v) => [-v[0], -v[1], -v[2]];
  const UP = [0, 1, 0], DOWN = [0, -1, 0];
  // Lowest ground along a wall (and a little out from it), minus a footing.
  function footing(F, out = 1.5) {
    let m = Infinity;
    for (let a = 0; a <= F.L + 1e-6; a += 0.5) for (const b of [0.2, out]) { const p = F.P(Math.min(a, F.L), 0, b); m = Math.min(m, hAt(p[0], p[2])); }
    return m - 0.6;
  }
  function groundMax(F, a0, a1, b) {
    let m = -Infinity;
    for (let a = a0; a <= a1 + 1e-6; a += 0.3) { const p = F.P(Math.min(a, a1), 0, b); m = Math.max(m, hAt(p[0], p[2])); }
    return m;
  }
  function groundMin(F, a0, a1, b0, b1) {
    let m = Infinity;
    for (let a = a0; a <= a1 + 1e-6; a += 0.4) for (let b = b0; b <= b1 + 1e-6; b += 0.4) {
      const p = F.P(Math.min(a, a1), 0, Math.min(b, b1)); m = Math.min(m, hAt(p[0], p[2]));
    }
    return m;
  }

  // ---------------------------------------------------------------- primitives
  // Axis box in a frame: a0..a1, b0..b1, y0..y1. skip: set of faces to leave out ('bot', 'top', 'back', ...).
  function box(F, a0, a1, b0, b1, y0, y1, cc, k, skip = '') {
    const Q = (p, h) => B.face(p, h, cc, k);
    if (!skip.includes('front')) Q([F.P(a0, y0, b1), F.P(a1, y0, b1), F.P(a1, y1, b1), F.P(a0, y1, b1)], F.n);
    if (!skip.includes('back')) Q([F.P(a0, y0, b0), F.P(a1, y0, b0), F.P(a1, y1, b0), F.P(a0, y1, b0)], neg(F.n));
    if (!skip.includes('left')) Q([F.P(a0, y0, b0), F.P(a0, y0, b1), F.P(a0, y1, b1), F.P(a0, y1, b0)], neg(F.t));
    if (!skip.includes('right')) Q([F.P(a1, y0, b0), F.P(a1, y0, b1), F.P(a1, y1, b1), F.P(a1, y1, b0)], F.t);
    if (!skip.includes('top')) Q([F.P(a0, y1, b0), F.P(a1, y1, b0), F.P(a1, y1, b1), F.P(a0, y1, b1)], UP);
    if (!skip.includes('bot')) Q([F.P(a0, y0, b0), F.P(a1, y0, b0), F.P(a1, y0, b1), F.P(a0, y0, b1)], DOWN);
  }
  // A small obelisk finial standing on y0.
  function finial(F, a, b, y0, s = 0.24, hb = 0.35, hp = 0.6) {
    if (detail < 0.6) return;
    box(F, a - s / 2, a + s / 2, b - s / 2, b + s / 2, y0 - 0.05, y0 + hb, c.stone, [STONE, 0, 0, 0], 'bot');
    const T = F.P(a, y0 + hb + hp, b), q = s / 2 - 0.02, y = y0 + hb;
    const P = [F.P(a - q, y, b - q), F.P(a + q, y, b - q), F.P(a + q, y, b + q), F.P(a - q, y, b + q)];
    for (let i = 0; i < 4; i++) {
      const p0 = P[i], p1 = P[(i + 1) % 4], m = [(p0[0] + p1[0]) / 2 - T[0], 0, (p0[2] + p1[2]) / 2 - T[2]];
      B.face([p0, p1, T], [m[0], 0.3, m[2]], c.stone, [STONE, 0, 0, 0]);
    }
  }
  // Oval stone cartouche, proud of the wall by 0.07 m.
  function cartouche(F, a, y, rx = 0.32, ry = 0.42) {
    if (detail < 0.6) return;
    const N = 8, pts = [], back = [];
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2;
      pts.push(F.P(a + Math.cos(t) * rx, y + Math.sin(t) * ry, 0.08));
      back.push(F.P(a + Math.cos(t) * rx, y + Math.sin(t) * ry, -0.02));
    }
    B.face(pts, F.n, c.stone, [STONE, 0, 0, 0]);
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, t = ((i + 0.5) / N) * Math.PI * 2;
      B.face([back[i], back[j], pts[j], pts[i]], [F.tx * Math.cos(t), Math.sin(t), F.tz * Math.cos(t)], c.stone, [STONE, 0, 0, 0]);
    }
  }

  // ---------------------------------------------------------------- walls with real openings
  // A flat wall a 0..L, y0..y1 with rectangular openings cut through it. Each opening gets a stone surround
  // (s on the sides and head, sb under the sill), stone reveals dp deep and glass (or a door) at the back.
  // o: kind/col of the wall, q quoin flags (1 at a = 0, 2 at a = L), qt top of the quoins.
  function wall(F, y0, y1, ops, o = {}) {
    const Lw = F.L, kind = o.kind ?? BRICK, wc = o.col || c.brick, q = o.q || 0, qt = o.qt ?? E + 0.5;
    const xs = [0, Lw], ys = [y0, y1];
    for (const p of ops) {
      xs.push(p.a0, p.a1); ys.push(p.y0, p.y1);
      if (p.s) { xs.push(p.a0 - p.s, p.a1 + p.s); ys.push(p.y0 - p.sb, p.y1 + p.s); }
    }
    const uniq = (v, lo, hi) => {
      const s = v.filter((x) => x >= lo - 1e-6 && x <= hi + 1e-6).map((x) => Math.min(hi, Math.max(lo, x))).sort((a, b) => a - b);
      return s.filter((x, i) => i === 0 || x - s[i - 1] > 1e-4);
    };
    const X = uniq(xs, 0, Lw), Y = uniq(ys, y0, y1);
    const cls = (a, y) => {
      for (const p of ops) if (a > p.a0 && a < p.a1 && y > p.y0 && y < p.y1) return -1;
      for (const p of ops) if (p.s && a > p.a0 - p.s && a < p.a1 + p.s && y > p.y0 - p.sb && y < p.y1 + p.s) return 1;
      return 0;
    };
    for (let j = 0; j < Y.length - 1; j++) {
      const ya = Y[j], yb = Y[j + 1], ym = (ya + yb) / 2;
      let i = 0;
      while (i < X.length - 1) {
        const k0 = cls((X[i] + X[i + 1]) / 2, ym);
        let i1 = i + 1;
        while (i1 < X.length - 1 && cls((X[i1] + X[i1 + 1]) / 2, ym) === k0) i1++;
        if (k0 >= 0) {
          const a0 = X[i], a1 = X[i1], K = k0 ? [STONE, 0, 0, 0] : [kind, 0, 0, 0], cc = k0 ? c.stone : wc;
          B.face([F.P(a0, ya, 0), F.P(a1, ya, 0), F.P(a1, yb, 0), F.P(a0, yb, 0)], F.n, cc, K,
            [[a0, Lw, q, qt], [a1, Lw, q, qt], [a1, Lw, q, qt], [a0, Lw, q, qt]]);
        }
        i = i1;
      }
    }
    for (const p of ops) opening(F, p);
  }
  function opening(F, p) {
    const { a0, a1, y0, y1 } = p, dp = p.dp ?? 0.22, w = a1 - a0, h = y1 - y0;
    if (p.hole) return;
    const S = [STONE, 0, 0, 0];
    B.face([F.P(a0, y0, 0), F.P(a0, y0, -dp), F.P(a0, y1, -dp), F.P(a0, y1, 0)], F.t, c.stone, S);
    B.face([F.P(a1, y0, 0), F.P(a1, y0, -dp), F.P(a1, y1, -dp), F.P(a1, y1, 0)], neg(F.t), c.stone, S);
    B.face([F.P(a0, y1, 0), F.P(a1, y1, 0), F.P(a1, y1, -dp), F.P(a0, y1, -dp)], DOWN, c.stone, S);
    B.face([F.P(a0, y0, 0), F.P(a1, y0, 0), F.P(a1, y0, -dp), F.P(a0, y0, -dp)], UP, c.stone, S);
    const g = p.glass || {}, K = p.door ? [WOOD, 0, 0, 0] : [GLASS, g.leaves || 2, g.lites || 35, g.lit || 0];
    B.face([F.P(a0, y0, -dp), F.P(a1, y0, -dp), F.P(a1, y1, -dp), F.P(a0, y1, -dp)], F.n, p.door ? c.wood : c.glass, K,
      [[0, w, 0, h], [w, w, 0, h], [w, w, h, h], [0, w, h, h]]);
    // projecting stone sill
    if (p.sill && detail > 0.5) box(F, a0 - 0.1, a1 + 0.1, -0.02, 0.07, y0 - 0.1, y0, c.stone, S, 'back');
  }
  // Openings from a column list: [centre (world coordinate along the wall), rows ('B123'), width, leaves].
  function windows(F, start, cols) {
    const ops = [];
    for (const [cw, rows, w0 = 1.7, leaves = 2] of cols) {
      for (const r of rows) {
        const w = r === 'B' ? Math.min(w0, 1.6) : w0, a0 = cw - start - w / 2, a1 = a0 + w, [y0, y1] = ROW[r];
        // A basement window only where the ground leaves its sill clear (no buried glass).
        if ((r === 'B' || r === 'b') && groundMax(F, a0 - 0.1, a1 + 0.1, 0.35) > y0 - 0.3) continue;
        const lit = rnd() < (r === 'B' ? 0.15 : 0.55) ? 0.45 + 0.4 * rnd() : 0;
        ops.push({ a0, a1, y0, y1, s: 0.18, sb: 0.16, dp: r === 'B' ? 0.16 : 0.22, sill: r !== 'B',
          glass: { leaves, lites: r === 'B' ? 33 : leaves === 1 ? 25 : 35, lit } });
      }
    }
    return ops;
  }
  // A facade: segments [w0, w1, quoin flags] (world coordinates along the wall), shared openings, extra openings.
  function facade(F, start, y0, y1, segs, cols, extra = [], o = {}) {
    const ops = windows(F, start, cols).concat(extra);
    for (const [w0, w1, q] of segs) {
      const a0 = w0 - start, a1 = w1 - start, S = F.sub(a0, a1);
      const mine = ops.filter((p) => (p.a0 + p.a1) / 2 > a0 && (p.a0 + p.a1) / 2 < a1)
        .map((p) => ({ ...p, a0: p.a0 - a0, a1: p.a1 - a0 }));
      wall(S, y0, y1, mine, { ...o, q });
    }
  }
  // A plain wall whose top follows a profile (the set-back corner strips under the roof slope). top(a) is concave.
  function profileWall(F, y0, top, ops, q) {
    const pts = [];
    for (let a = 0; a <= F.L + 1e-6; a += 0.25) pts.push([Math.min(a, F.L), top(Math.min(a, F.L))]);
    let ymin = Infinity;
    for (const p of pts) ymin = Math.min(ymin, p[1]);
    wall(F, y0, ymin, ops, { q, qt: ymin + 2 });
    const poly = [F.P(0, ymin, 0), F.P(F.L, ymin, 0)], U = [[0, F.L, q, ymin + 2], [F.L, F.L, q, ymin + 2]];
    for (let i = pts.length - 1; i >= 0; i--) { poly.push(F.P(pts[i][0], pts[i][1], 0)); U.push([pts[i][0], F.L, q, ymin + 2]); }
    if (pts.some((p) => p[1] > ymin + 1e-3)) B.face(poly, F.n, c.brick, [BRICK, 0, 0, 0], U);
  }

  // Limestone base course at grade: a band 5 cm proud of the wall that follows the ground (1 m steps) from
  // 0.4 m below it to 0.28 m above it, so every wall meets the ground on stone whatever the slope.
  function plinth(F) {
    const S = [STONE, 0, 0, 0], bo = 0.05, pts = [];
    for (let a = 0; a < F.L - 0.2; a += 1) pts.push(a === 0 ? -bo : a);
    pts.push(F.L + bo);
    const g = pts.map((a) => { const p = F.P(a, 0, bo); return hAt(p[0], p[2]); });
    for (let i = 0; i < pts.length - 1; i++) {
      const a0 = pts[i], a1 = pts[i + 1], g0 = g[i], g1 = g[i + 1];
      B.face([F.P(a0, g0 - 0.4, bo), F.P(a1, g1 - 0.4, bo), F.P(a1, g1 + 0.28, bo), F.P(a0, g0 + 0.28, bo)], F.n, c.stone, S);
      B.face([F.P(a0, g0 + 0.28, 0), F.P(a1, g1 + 0.28, 0), F.P(a1, g1 + 0.28, bo), F.P(a0, g0 + 0.28, bo)], UP, c.stone, S);
    }
  }

  // ---------------------------------------------------------------- gables
  // A coped gable on the wall segment a0..a1 of F: brick gable wall rising cp above its roof, stone coping, kneelers
  // with finials, an apex finial and a cartouche. cross: a gabled roof running back dep into the main roof (where it
  // is buried) for the pavilions; the wing-end gables on the east use the main roof itself.
  function gable(F, a0, a1, pitch, q, cross, dep = HD, cart = true) {
    const hw = (a1 - a0) / 2, am = (a0 + a1) / 2, tn = Math.tan(pitch * D2R), Pk = E + hw * tn, cp = 0.32, ch = 0.22;
    const U = (a) => [a - a0, a1 - a0, q, E + cp + 0.4];
    B.face([F.P(a0, E, 0), F.P(a1, E, 0), F.P(a1, E + cp, 0), F.P(am, Pk + cp, 0), F.P(a0, E + cp, 0)], F.n, c.brick, [BRICK, 0, 0, 0],
      [U(a0), U(a1), U(a1), U(am), U(a0)]);
    if (cross) {
      for (const s of [a0, a1]) {
        B.face([F.P(s, E, 0), F.P(am, Pk, 0), F.P(am, Pk, -dep), F.P(s, E, -dep)], [F.t[0] * Math.sign(s - am), 1.2, F.t[2] * Math.sign(s - am)], c.slate, [SLATE, 0, 0, 0]);
      }
      B.face([F.P(a0, E, -dep), F.P(a1, E, -dep), F.P(am, Pk, -dep)], neg(F.n), c.brick, [BRICK, 0, 0, 0], [U(a0), U(a1), U(am)]);
    }
    // coping along both rakes, over the wall top and down the back to the roof
    const S = [STONE, 0, 0, 0], bf = 0.08, bb = -0.42;
    for (const s of [a0 - 0.08, a1 + 0.08]) {
      const sy = E + cp, tyE = E + cp + ch, tyP = Pk + cp + ch;
      B.face([F.P(s, tyE, bf), F.P(am, tyP, bf), F.P(am, tyP, bb), F.P(s, tyE, bb)], [0, 1, 0], c.stone, S);
      B.face([F.P(s, sy, bf), F.P(am, Pk + cp, bf), F.P(am, tyP, bf), F.P(s, tyE, bf)], F.n, c.stone, S);
      B.face([F.P(s, E - 0.05, bb), F.P(am, Pk - 0.05, bb), F.P(am, tyP, bb), F.P(s, tyE, bb)], neg(F.n), c.stone, S);
      // the 8 cm soffit under the front lip
      B.face([F.P(s, sy, 0), F.P(am, Pk + cp, 0), F.P(am, Pk + cp, bf), F.P(s, sy, bf)], DOWN, c.stone, S);
    }
    // kneelers and finials
    for (const [k0, k1] of [[a0 - 0.16, a0 + 0.5], [a1 - 0.5, a1 + 0.16]]) {
      box(F, k0, k1, -0.48, 0.12, E - 0.45, E + cp + 0.42, c.stone, S);
      finial(F, (k0 + k1) / 2, -0.18, E + cp + 0.42);
    }
    finial(F, am, -0.17, Pk + cp + ch - 0.05, 0.28, 0.4, 0.7);
    if (cart) cartouche(F, am, E + (Pk - E) * 0.42, Math.min(0.34, hw * 0.16), Math.min(0.45, hw * 0.21));
  }

  // ---------------------------------------------------------------- bays and oriels
  // Stone bay on F centred at a: front width wf, projection p, canted (45 deg sides) or square, from y0 to y1,
  // window tiers (ROW keys) with nf front lights and ns lights on each canted side, a corbel ch tall underneath.
  function bay(F, a, o) {
    const { wf, p, cant, y0, y1, ch, tiers, nf, ns = 0 } = o, wb = cant ? wf + 2 * p : wf;
    const BL = [a - wb / 2, 0], FL = [a - wf / 2, p], FR = [a + wf / 2, p], BR = [a + wb / 2, 0];
    const sideF = (A, Bp) => {
      const da = Bp[0] - A[0], db = Bp[1] - A[1], l = Math.hypot(da, db), ta = da / l, tb = db / l;
      let na = tb, nb = -ta;
      if (na * ((A[0] + Bp[0]) / 2 - a) + nb * ((A[1] + Bp[1]) / 2 - p * 0.4) < 0) { na = -na; nb = -nb; }
      const o3 = F.P(A[0], 0, A[1]);
      return frame(o3[0], o3[2], F.tx * ta + F.nx * tb, F.tz * ta + F.nz * tb, F.tx * na + F.nx * nb, F.tz * na + F.nz * nb, l);
    };
    const lights = (Ff, n) => {
      const ops = [], m = 0.16, lw = (Ff.L - m * (n + 1)) / n;
      if (n < 1 || lw < 0.3) return ops;
      for (const r of tiers) for (let i = 0; i < n; i++) {
        const a0 = m + i * (lw + m), lit = rnd() < 0.55 ? 0.5 + 0.35 * rnd() : 0;
        ops.push({ a0, a1: a0 + lw, y0: ROW[r][0], y1: ROW[r][1], dp: 0.12, glass: { leaves: 1, lites: 34, lit } });
      }
      return ops;
    };
    const sides = [[BL, FL], [FL, FR], [FR, BR]];
    sides.forEach(([A, Bp], i) => {
      const Ff = sideF(A, Bp);
      wall(Ff, y0, y1, lights(Ff, i === 1 ? nf : cant ? ns : 0), { kind: STONE, col: c.stone });
    });
    // cap slab with a small overhang
    const S = [STONE, 0, 0, 0], ov = 0.09, yt = y1 + 0.24;
    const cap = [[BL[0] - ov, 0], [FL[0] - ov, FL[1] + ov], [FR[0] + ov, FR[1] + ov], [BR[0] + ov, 0]];
    const out = [BL, FL, FR, BR];
    B.face(cap.map(([aa, bb]) => F.P(aa, yt, bb)), UP, c.stone, S);
    for (let i = 0; i < 3; i++) {
      const p0 = cap[i], p1 = cap[i + 1], q0 = out[i], q1 = out[i + 1];
      const hn = sideF(q0, q1).n;
      B.face([F.P(p0[0], y1, p0[1]), F.P(p1[0], y1, p1[1]), F.P(p1[0], yt, p1[1]), F.P(p0[0], yt, p0[1])], hn, c.stone, S);
      B.face([F.P(q0[0], y1, q0[1]), F.P(q1[0], y1, q1[1]), F.P(p1[0], y1, p1[1]), F.P(p0[0], y1, p0[1])], DOWN, c.stone, S);
    }
    // corbel: from the bay's floor down to a line on the wall
    const yc = y0 - ch, wl = [a - wf * 0.32, 0], wr = [a + wf * 0.32, 0];
    const P3 = (q, y) => F.P(q[0], y, q[1]);
    B.face([P3(FL, y0), P3(FR, y0), P3(wr, yc), P3(wl, yc)], [F.nx, -1, F.nz], c.stone, S);
    B.face([P3(BL, y0), P3(FL, y0), P3(wl, yc)], [-F.tx + F.nx, -1, -F.tz + F.nz], c.stone, S);
    B.face([P3(FR, y0), P3(BR, y0), P3(wr, yc)], [F.tx + F.nx, -1, F.tz + F.nz], c.stone, S);
  }

  // ---------------------------------------------------------------- entrances
  // Arched stone portico on F centred at a: block w wide projecting p, arch aw wide with its crown ah above the
  // sill, door set dd behind the wall face; optional Ionic columns, entablature and pediment. Steps and landing
  // come from stair(). Returns the top of the portico.
  function portico(F, a, sill, o) {
    const { w, p, aw, ah, cols, ped } = o, r = aw / 2, spring = sill + ah - r, top = sill + ah + 0.45, dd = 0.3;
    const S = [STONE, 0, 0, 0], N = 10;
    // front face: a U round the arch
    const arc = [];
    for (let i = 0; i <= N; i++) { const t = Math.PI - (i / N) * Math.PI; arc.push([a + Math.cos(t) * r, spring + Math.sin(t) * r]); }
    const contour = [[a - w / 2, sill], [a - r, sill], ...arc, [a + r, sill], [a + w / 2, sill], [a + w / 2, top], [a - w / 2, top]];
    const v2 = contour.map(([x, y]) => new THREE.Vector2(x, y));
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(v2, [])) {
      B.face([F.P(contour[i][0], contour[i][1], p), F.P(contour[j][0], contour[j][1], p), F.P(contour[k][0], contour[k][1], p)], F.n, c.stone, S);
    }
    // the arch's reveal, from the front face back to the door
    const path = [[a - r, sill], ...arc, [a + r, sill]];
    for (let i = 0; i < path.length - 1; i++) {
      const [x0, y0] = path[i], [x1, y1] = path[i + 1], ym = (y0 + y1) / 2, mx = a - (x0 + x1) / 2, my = ym > spring ? spring - ym : 0;
      B.face([F.P(x0, y0, p), F.P(x1, y1, p), F.P(x1, y1, -dd), F.P(x0, y0, -dd)], [F.tx * mx, my, F.tz * mx], c.stone, S);
    }
    // door and fanlight
    B.face([F.P(a - r, sill, -dd), F.P(a + r, sill, -dd), F.P(a + r, spring, -dd), F.P(a - r, spring, -dd)], F.n, c.wood, [WOOD, 0, 0, 0]);
    const fan = arc.map(([x, y]) => F.P(x, y, -dd)), FU = arc.map(([x, y]) => [x - (a - r), aw, y - spring, r]);
    B.face(fan, F.n, c.glass, [GLASS, 1, 42, 0.9], FU);
    // block sides and top
    B.face([F.P(a - w / 2, sill, 0), F.P(a - w / 2, sill, p), F.P(a - w / 2, top, p), F.P(a - w / 2, top, 0)], neg(F.t), c.stone, S);
    B.face([F.P(a + w / 2, sill, 0), F.P(a + w / 2, sill, p), F.P(a + w / 2, top, p), F.P(a + w / 2, top, 0)], F.t, c.stone, S);
    // lantern hanging in the arch
    const lc = sill + ah - 0.02, lb = p * 0.45;
    box(F, a - 0.025, a + 0.025, lb - 0.025, lb + 0.025, lc - 0.4, lc, c.dark, [DARK, 0, 0, 0], 'bot');
    box(F, a - 0.15, a + 0.15, lb - 0.15, lb + 0.15, lc - 0.85, lc - 0.4, c.lamp, [LAMP, 0, 0, 0]);
    // entablature, pediment, columns
    const eh = cols ? 0.55 : 0.3, ef = cols ? p + 0.62 : p + 0.12, ew = w / 2 + 0.12;
    box(F, a - ew, a + ew, 0, ef, top, top + eh, c.stone, S, 'back top');
    if (ped) {
      const yb = top + eh, ap = yb + ped;
      B.face([F.P(a - ew, yb, ef), F.P(a + ew, yb, ef), F.P(a, ap, ef)], F.n, c.stone, S);
      B.face([F.P(a - ew, yb, ef), F.P(a, ap, ef), F.P(a, ap, 0), F.P(a - ew, yb, 0)], [-F.tx, 1.5, -F.tz], c.stone, S);
      B.face([F.P(a + ew, yb, ef), F.P(a, ap, ef), F.P(a, ap, 0), F.P(a + ew, yb, 0)], [F.tx, 1.5, F.tz], c.stone, S);
      cartouche(frame(F.ox + F.nx * ef, F.oz + F.nz * ef, F.tx, F.tz, F.nx, F.nz, F.L), a, yb + ped * 0.42, 0.22, 0.28);
    } else {
      B.face([F.P(a - ew, top + eh, 0), F.P(a + ew, top + eh, 0), F.P(a + ew, top + eh, ef), F.P(a - ew, top + eh, ef)], UP, c.stone, S);
    }
    if (cols) {
      for (const s of [-1, 1]) {
        const ca = a + s * (w / 2 - 0.36), cb = p + 0.33, rr = 0.19, n = 8;
        box(F, ca - 0.27, ca + 0.27, cb - 0.27, cb + 0.27, sill - 0.02, sill + 0.28, c.stone, S, 'bot');
        box(F, ca - 0.27, ca + 0.27, cb - 0.27, cb + 0.27, top - 0.24, top, c.stone, S, 'top');
        for (let i = 0; i < n; i++) {
          const t0 = (i / n) * Math.PI * 2, t1 = ((i + 1) / n) * Math.PI * 2, tm = (t0 + t1) / 2;
          const q = (t, y) => F.P(ca + Math.cos(t) * rr, y, cb + Math.sin(t) * rr);
          B.face([q(t0, sill + 0.28), q(t1, sill + 0.28), q(t1, top - 0.24), q(t0, top - 0.24)],
            [F.tx * Math.cos(tm) + F.nx * Math.sin(tm), 0, F.tz * Math.cos(tm) + F.nz * Math.sin(tm)], c.stone, S);
        }
      }
    }
    return top + eh + (ped || 0);
  }
  // Landing (b0..bs at the sill) and n steps running out to the ground, as one closed staircase solid.
  // cheek: stone cheek walls on both sides. Adds colliders.
  function stair(F, a, sw, b0, bs, sill, n, tr, cheek, tag) {
    // Add risers until none is taller than 0.18 m (the ground keeps falling as the stair grows outward).
    for (let i = 0; i < 4 && n; i++) n = Math.max(n, Math.ceil((sill - groundAtFoot(F, a, bs + n * tr)) / 0.18));
    const h = n ? (sill - groundAtFoot(F, a, bs + n * tr)) / n : 0, hw = sw / 2;
    const tops = [sill];
    for (let i = 1; i < n; i++) tops.push(sill - i * h);
    const bnd = [b0, bs];
    for (let i = 1; i < n; i++) bnd.push(bs + i * tr);
    const bEnd = n ? bs + (n - 1) * tr + tr : bs;
    const yB = groundMin(F, a - hw - (cheek ? 0.35 : 0), a + hw + (cheek ? 0.35 : 0), b0, bEnd + 0.3) - 0.35;
    const K = [CONC, 0, 0, 0];
    for (let j = 0; j < tops.length; j++) {
      const bA = bnd[j], bZ = j + 1 < bnd.length ? bnd[j + 1] : bEnd, y = tops[j], yN = j + 1 < tops.length ? tops[j + 1] : yB;
      B.face([F.P(a - hw, y, bA), F.P(a + hw, y, bA), F.P(a + hw, y, bZ), F.P(a - hw, y, bZ)], UP, c.conc, K);
      B.face([F.P(a - hw, yN, bZ), F.P(a + hw, yN, bZ), F.P(a + hw, y, bZ), F.P(a - hw, y, bZ)], F.n, c.conc, K);
      if (!cheek) for (const s of [-1, 1]) {
        B.face([F.P(a + s * hw, yB, bA), F.P(a + s * hw, yB, bZ), F.P(a + s * hw, y, bZ), F.P(a + s * hw, y, bA)], [F.tx * s, 0, F.tz * s], c.conc, K);
      }
      const p0 = F.P(a, 0, (bA + bZ) / 2);
      col.addBox(p0[0], p0[2], Math.abs(F.tx) > 0.5 ? hw : (bZ - bA) / 2, Math.abs(F.tx) > 0.5 ? (bZ - bA) / 2 : hw, 0, { top: y, bottom: yB, id: id(tag) });
    }
    if (cheek) {
      const S = [STONE, 0, 0, 0], gE = sill - n * h;
      for (const s of [-1, 1]) {
        const i0 = a + s * hw, i1 = a + s * (hw + 0.32), tS = sill + 0.85, tE = gE + 0.5;
        for (const [ai, hn] of [[i0, [-F.tx * s, 0, -F.tz * s]], [i1, [F.tx * s, 0, F.tz * s]]]) {
          B.face([F.P(ai, yB, b0), F.P(ai, yB, bEnd), F.P(ai, tE, bEnd), F.P(ai, tS, bs), F.P(ai, tS, b0)], hn, c.stone, S);
        }
        B.face([F.P(i0, tS, b0), F.P(i1, tS, b0), F.P(i1, tS, bs), F.P(i0, tS, bs)], UP, c.stone, S);
        B.face([F.P(i0, tS, bs), F.P(i1, tS, bs), F.P(i1, tE, bEnd), F.P(i0, tE, bEnd)], [F.nx, 3, F.nz], c.stone, S);
        B.face([F.P(i0, yB, bEnd), F.P(i1, yB, bEnd), F.P(i1, tE, bEnd), F.P(i0, tE, bEnd)], F.n, c.stone, S);
        const pc = F.P((i0 + i1) / 2, 0, (b0 + bEnd) / 2);
        col.addBox(pc[0], pc[2], Math.abs(F.tx) > 0.5 ? 0.16 : (bEnd - b0) / 2, Math.abs(F.tx) > 0.5 ? (bEnd - b0) / 2 : 0.16, 0, { top: tS, bottom: yB, id: id(tag) });
      }
    }
    return bEnd;
  }
  function groundAtFoot(F, a, b) { const p = F.P(a, 0, b + 0.2); return hAt(p[0], p[2]); }
  // Sill height for a door with n risers of about 0.165 m down to the ground in front of its steps.
  function doorSill(F, a, bs, n, tr) {
    let s = groundAtFoot(F, a, bs + n * tr) + n * 0.165;
    const gw0 = groundMax(F, a - 1, a + 1, 0.3);
    return Math.max(s, gw0 + 0.34);
  }

  const run = (name, fn) => { try { fn(); } catch (e) { ctx.report(`dm_smith ${name}`, e); } };

  // ---------------------------------------------------------------- west front (Cherry St)
  // N to S: set-back strip, a narrow end bay, big gabled pavilion (two-tier canted bay on a corbel), 2 bays, arched
  // Ionic portico (door at grade, one low step), 2 bays, small gabled pavilion (narrow two-tier oriel), set-back strip.
  const WP = 113.6;   // portico centre
  const bEnds = {};   // how far each stair runs out from its wall, for the tree-free areas
  run('west', () => {
    const F = fZ(XW, NS0, NS1, -1), y0 = footing(F);
    const tr = 0.32, pW = 0.7, ld = 0.6, n = 1;
    const sill = doorSill(F, WP - NS0, pW + ld, n, tr);
    const arch = { a0: WP - NS0 - 1.0, a1: WP - NS0 + 1.0, y0: sill, y1: sill + 3.3, hole: true };
    facade(F, NS0, y0, E, [[NS0, 99.6, 1], [99.6, 106.0, 3], [106.0, 122.0, 0], [122.0, NS1, 3]],
      [[98.75, '123', 0.7, 1], [102.8, 'B1'], [107.6, 'B123'], [110.4, 'B123'], [WP, '23', 1.4], [116.8, 'B123'],
        [119.6, 'B123'], [124.0, 'B1', 1.4]], [arch]);
    plinth(F);
    gable(F, 99.6 - NS0, 106.0 - NS0, 48, 3, true);
    gable(F, 122.0 - NS0, NS1 - NS0, 57, 3, true);
    bay(F, 102.8 - NS0, { wf: 2.6, p: 0.8, cant: true, y0: ROW[2][0] - 0.45, y1: ROW[3][1] + 0.45, ch: 1.0, tiers: '23', nf: 3, ns: 1 });
    bay(F, 124.0 - NS0, { wf: 1.7, p: 0.5, cant: true, y0: ROW[2][0] - 0.5, y1: ROW[3][1] + 0.45, ch: 0.8, tiers: '23', nf: 3 });
    portico(F, WP - NS0, sill, { w: 4.0, p: pW, aw: 2.0, ah: 3.3, cols: true, ped: 0.85 });
    bEnds.w = stair(F, WP - NS0, 4.2, -0.3, pW + ld, sill, n, tr, false, 'wsteps');
    const pc = F.P(WP - NS0, 0, pW / 2 + 0.3);
    col.addBox(pc[0], pc[2], pW / 2 + 0.3, 2.15, 0, { top: sill + 5.3, bottom: sill - 1, id: id('wportico') });
    // set-back corner strips and their returns, their tops under the roof slope
    for (const [z0, z1, zr, ns] of [[ZN, NS0, NS0, -1], [NS1, ZS, NS1, 1]]) {
      const Fs = fZ(XS, z0, z1, -1), ys = footing(Fs);
      const cz = (z0 + z1) / 2;
      const ops = windows(Fs, z0, [[cz, 'B123', 0.75, 1]]);
      profileWall(Fs, ys, (a) => roofY(XS, z0 + a), ops, ns < 0 ? 1 : 2);
      const Fr = fX(zr, XW, XS, ns);
      profileWall(Fr, footing(Fr), (a) => roofY(XW + a, zr), [], 1);
      plinth(Fs); plinth(Fr);
    }
  });

  // ---------------------------------------------------------------- south front (the 2025 entrance)
  // The west front's mirror image. W to E: corner bay, small pavilion (narrow oriel), 2 bays, arched Ionic portico
  // with 4 steps and a ramp running east along the wall, 2 bays, big pavilion (canted bay), a narrow corner bay.
  const NP = 201.1;
  const RA0 = NP + 2.1, RA1 = NP + 10.5;   // the ramp, from the portico landing east
  let rampY = null;                        // deck height along the ramp (world x), set below
  run('south', () => {
    const F = fX(ZS, XS, XE, 1), y0 = footing(F);
    const tr = 0.32, pW = 0.7, ld = 1.4, n = 4;
    const sill = doorSill(F, NP - XS, pW + ld, n, tr);
    const arch = { a0: NP - XS - 1.0, a1: NP - XS + 1.0, y0: sill, y1: sill + 3.3, hole: true };
    // No basement lights behind the ramp.
    facade(F, XS, y0, E, [[XS, 190.2, 1], [190.2, 193.8, 3], [193.8, 208.4, 0], [208.4, 215.2, 3], [215.2, XE, 2]],
      [[189.25, 'B123', 0.7, 1], [192.0, 'B1', 1.4], [195.3, 'B123'], [198.0, 'B123'], [NP, '23', 1.4], [204.2, '123'],
        [206.9, '123'], [211.8, '1'], [216.35, 'B123', 0.7, 1]], [arch]);
    plinth(F);
    gable(F, 190.2 - XS, 193.8 - XS, 57, 3, true);
    gable(F, 208.4 - XS, 215.2 - XS, 46, 3, true);
    bay(F, 192.0 - XS, { wf: 1.6, p: 0.5, cant: true, y0: ROW[2][0] - 0.5, y1: ROW[3][1] + 0.45, ch: 0.8, tiers: '23', nf: 3 });
    bay(F, 211.8 - XS, { wf: 2.6, p: 0.8, cant: true, y0: ROW[2][0] - 0.45, y1: ROW[3][1] + 0.45, ch: 1.0, tiers: '23', nf: 3, ns: 1 });
    portico(F, NP - XS, sill, { w: 3.9, p: pW, aw: 2.0, ah: 3.3, cols: true, ped: 0.85 });
    bEnds.s = stair(F, NP - XS, 4.2, -0.3, pW + ld, sill, n, tr, false, 'ssteps');
    const pc = F.P(NP - XS, 0, pW / 2 + 0.3);
    col.addBox(pc[0], pc[2], 2.05, pW / 2 + 0.3, 0, { top: sill + 5.3, bottom: sill - 1, id: id('sportico') });

    // Ramp: a 1.85 m concrete deck against the wall falling from the landing to the ground at its east end
    // (about 1:12), with a 0.3 m granite wall on its outer side. Built and collided in 1 m slices.
    const gEnd = hAt(RA1, ZS + 1.0), yEnd = Math.min(sill - 0.05, gEnd + 0.03);
    rampY = (x) => sill + (yEnd - sill) * Math.min(1, Math.max(0, (x - RA0) / (RA1 - RA0)));
    const yB = groundMin(F, RA0 - XS, RA1 - XS, 0, 2.4) - 0.35, K = [CONC, 0, 0, 0], S = [STONE, 0, 0, 0];
    // A prism with a sloped top from t0 (at a0) to t1 (at a1); sides: draw its long sides; ends: which end caps.
    const slab = (a0, a1, b0, b1, t0, t1, cc, k, sides, ends) => {
      B.face([F.P(a0, t0, b0), F.P(a1, t1, b0), F.P(a1, t1, b1), F.P(a0, t0, b1)], UP, cc, k);
      if (sides) for (const b of [b0, b1]) B.face([F.P(a0, yB, b), F.P(a1, yB, b), F.P(a1, t1, b), F.P(a0, t0, b)], b === b0 ? neg(F.n) : F.n, cc, k);
      if (ends.includes(0)) B.face([F.P(a0, yB, b0), F.P(a0, yB, b1), F.P(a0, t0, b1), F.P(a0, t0, b0)], neg(F.t), cc, k);
      if (ends.includes(1)) B.face([F.P(a1, yB, b0), F.P(a1, yB, b1), F.P(a1, t1, b1), F.P(a1, t1, b0)], F.t, cc, k);
    };
    const r0 = RA0 - XS, r1 = RA1 - XS;
    slab(r0, r1, 0.06, 1.9, sill, yEnd, c.conc, K, false, [1]);   // its sides are the wall and the granite wall
    slab(r0, r1, 1.9, 2.2, sill + 0.5, yEnd + 0.5, c.stone, S, true, [0, 1]);
    for (let x = RA0; x < RA1 - 1e-6; x += 1) {
      const x1 = Math.min(RA1, x + 1), top = rampY(x);
      col.addBox((x + x1) / 2, ZS + 0.98, (x1 - x) / 2, 0.92, 0, { top, bottom: yB, id: id('ramp') });
      col.addBox((x + x1) / 2, ZS + 2.05, (x1 - x) / 2, 0.15, 0, { top: top + 0.5, bottom: yB, id: id('ramp') });
    }
  });

  // ---------------------------------------------------------------- north face (Bobby Dodd Way)
  // Plain. W to E: coped gable with a box oriel at floor 3, a hooded door at grade, 4 bays, the "1923" wall dormer
  // (box oriel, date stone in its gable), an end bay. Quoins only at the two outer corners. The ground falls toward
  // the street, so the lowest row is nearly full-height windows.
  const SD = 195.6;
  run('north', () => {
    const F = fX(ZN, XS, XE, -1), y0 = footing(F);
    const tr = 0.3, pW = 0.25, ld = 1.2, n = 1;
    const sill = doorSill(F, SD - XS, pW + ld, n, tr);
    const arch = { a0: SD - XS - 0.8, a1: SD - XS + 0.8, y0: sill, y1: sill + 3.0, hole: true };
    facade(F, XS, y0, E, [[XS, 194.3, 1], [194.3, XE, 2]],
      [[191.25, 'b12', 1.4], [SD, '23', 1.4], [197.4, 'b123'], [200.3, 'b123'], [203.4, 'b123'], [206.6, 'b123'],
        [210.0, 'b12', 1.4], [213.6, 'b123']], [arch]);
    plinth(F);
    // 50 degrees keeps this wide gable's ridge under the main ridge
    gable(F, 0, 194.3 - XS, 50, 1, true);
    gable(F, 208.0 - XS, 212.0 - XS, 55, 0, true, HD, false);
    // a plain stone date tablet in the dormer gable in place of the cartouche (no lettering)
    box(F, 210.0 - XS - 0.6, 210.0 - XS + 0.6, -0.02, 0.06, E + 0.88, E + 1.33, c.stone, [STONE, 0, 0, 0], 'back');
    bay(F, 191.25 - XS, { wf: 2.3, p: 0.45, cant: false, y0: ROW[3][0] - 0.45, y1: ROW[3][1] + 0.4, ch: 0.6, tiers: '3', nf: 3 });
    bay(F, 210.0 - XS, { wf: 2.0, p: 0.45, cant: false, y0: ROW[3][0] - 0.45, y1: ROW[3][1] + 0.4, ch: 0.6, tiers: '3', nf: 2 });
    portico(F, SD - XS, sill, { w: 2.5, p: pW, aw: 1.6, ah: 3.0, cols: false, ped: 0.6 });
    bEnds.n = stair(F, SD - XS, 1.9, -0.3, pW + ld, sill, n, tr, false, 'nsteps');
    const pc = F.P(SD - XS, 0, 0.19);
    col.addBox(pc[0], pc[2], 1.37, 0.19, 0, { top: sill + 4.1, bottom: sill - 1, id: id('nhood') });
  });

  // ---------------------------------------------------------------- east side (the service alley)
  // The two wing ends are coped gables (box oriel at floor 3, a paired window at floor 2); between them the
  // lecture hall's wall (floor-1 windows, one single and three paired, basement lights) with a stone-coped parapet;
  // the court walls above it.
  run('east', () => {
    for (const [z0, z1] of [[ZN, ZN + D], [ZS - D, ZS]]) {
      const F = fZ(XE, z0, z1, 1), y0 = footing(F, 2.5), cz = (z0 + z1) / 2;
      facade(F, z0, y0, E, [[z0, z1, 3]], [[cz, 'B2']]);
      plinth(F);
      gable(F, 0, D, PITCH, 3, false);
      bay(F, cz - z0, { wf: 2.4, p: 0.5, cant: false, y0: ROW[3][0] - 0.45, y1: ROW[3][1] + 0.4, ch: 0.7, tiers: '3', nf: 3 });
    }
    // recess returns, full height
    const Fa = fX(ZN + D, XR, XE, 1), Fb = fX(ZS - D, XR, XE, -1);
    wall(Fa, footing(Fa), E, [], { q: 2 });
    wall(Fb, footing(Fb), E, [], { q: 2 });
    plinth(Fa); plinth(Fb);
    // lecture hall east wall and parapet
    const Fc = fZ(XR, ZN + D, ZS - D, 1);
    facade(Fc, ZN + D, footing(Fc, 2.5), YP, [[ZN + D, ZS - D, 0]], [[105.1, 'B'], [109.5, 'B1'], [113.2, 'B1'], [116.9, 'B1'], [119.9, 'B1', 0.9, 1]]);
    plinth(Fc);
    const Fi = fZ(XR - 0.3, ZN + D, ZS - D, -1);
    B.face([Fi.P(0, YC, 0), Fi.P(Fi.L, YC, 0), Fi.P(Fi.L, YP, 0), Fi.P(0, YP, 0)], Fi.n, c.brick, [BRICK, 0, 0, 0],
      [[0, Fi.L, 0, 0], [Fi.L, Fi.L, 0, 0], [Fi.L, Fi.L, 0, 0], [0, Fi.L, 0, 0]]);
    box(Fc, 0, Fc.L, -0.36, 0.06, YP, YP + 0.14, c.stone, [STONE, 0, 0, 0], 'left right');
  });

  // ---------------------------------------------------------------- the court: flat roof, court walls, HVAC
  run('court', () => {
    const x0 = XW + D, x1 = XR - 0.3, z0 = ZN + D, z1 = ZS - D;
    B.face([[x0, YC, z0], [x1, YC, z0], [x1, YC, z1], [x0, YC, z1]], UP, c.memb, [MEMB, 0, 0, 0]);
    const yb = YC - 0.2;
    facade(fX(z0, x0, XR, 1), x0, yb, E, [[x0, XR, 0]], [198.4, 202.0, 205.6, 209.2, 212.6].map((x) => [x, '3', 1.4]));
    facade(fX(z1, x0, XR, -1), x0, yb, E, [[x0, XR, 0]], [198.4, 202.0, 205.6, 209.2, 212.6].map((x) => [x, '3', 1.4]));
    facade(fZ(x0, z0, z1, 1), z0, yb, E, [[z0, z1, 0]], [105.6, 109.6, 113.6, 117.6].map((z) => [z, '3', 1.4]));
    if (detail > 0.5) {
      const Fh = fX(110.6, 204.5, 208.5, -1);
      box(Fh, 0, 4.0, 0, 2.5, YC, YC + 1.7, c.hvac, [DARK, 0, 0, 0], 'bot');
      box(Fh, 0.4, 1.6, 0.4, 1.6, YC + 1.7, YC + 1.9, c.dark, [DARK, 0, 0, 0], 'bot');
    }
  });

  // ---------------------------------------------------------------- main roof
  run('roof', () => {
    const k = [SLATE, 0, 0, 0], h = HD, s = XS - XW;
    const faces = [
      [[[XS, ZN], [XE, ZN], [XE, ZN + h], [XW + h, ZN + h], [XS, ZN + s]], [0, 1, -1]],
      [[[XW + h, ZN + h], [XE, ZN + h], [XE, ZN + D], [XW + D, ZN + D]], [0, 1, 1]],
      [[[XS, ZS], [XE, ZS], [XE, ZS - h], [XW + h, ZS - h], [XS, ZS - s]], [0, 1, 1]],
      [[[XW + h, ZS - h], [XE, ZS - h], [XE, ZS - D], [XW + D, ZS - D]], [0, 1, -1]],
      [[[XW + h, ZN + h], [XW + D, ZN + D], [XW + D, ZS - D], [XW + h, ZS - h]], [1, 1, 0]],
    ];
    for (const [pl, hn] of faces) B.face(pl.map(([x, z]) => [x, roofY(x, z), z]), hn, c.slate, k);
    // west slope: notched round the set-back strips, so triangulated
    const W1 = [[XW, NS0], [XS, NS0], [XS, ZN + s], [XW + h, ZN + h], [XW + h, ZS - h], [XS, ZS - s], [XS, NS1], [XW, NS1]];
    for (const [i, j, l] of THREE.ShapeUtils.triangulateShape(W1.map(([x, z]) => new THREE.Vector2(x, z)), [])) {
      B.face([W1[i], W1[j], W1[l]].map(([x, z]) => [x, roofY(x, z), z]), [-1, 1, 0], c.slate, k);
    }
    // ridge caps
    const rc = [DARK, 0, 0, 0];
    const ridge = (x0, z0, x1, z1) => {
      const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), px = -dz / l * 0.09, pz = dx / l * 0.09;
      B.face([[x0 - px, RIDGE + 0.02, z0 - pz], [x1 - px, RIDGE + 0.02, z1 - pz], [x1, RIDGE + 0.09, z1], [x0, RIDGE + 0.09, z0]], [-px, 1, -pz], c.slate, rc);
      B.face([[x0 + px, RIDGE + 0.02, z0 + pz], [x1 + px, RIDGE + 0.02, z1 + pz], [x1, RIDGE + 0.09, z1], [x0, RIDGE + 0.09, z0]], [px, 1, pz], c.slate, rc);
    };
    ridge(XW + h, ZN + h, XE, ZN + h);
    ridge(XW + h, ZS - h, XE, ZS - h);
    ridge(XW + h, ZN + h, XW + h, ZS - h);
    // gutters on the long eaves, and downspouts
    const gut = (F, a0, a1) => box(F, a0, a1, 0, 0.16, E - 0.2, E - 0.02, c.dark, [DARK, 0, 0, 0], 'back');
    gut(fZ(XW, NS0, NS1, -1), 106.0 - NS0 + 0.2, 122.0 - NS0 - 0.2);
    gut(fX(ZS, XS, XE, 1), 193.8 - XS + 0.2, 208.4 - XS - 0.2);
    gut(fX(ZN, XS, XE, -1), 194.3 - XS + 0.2, 208.0 - XS - 0.2);
    gut(fX(ZN, XS, XE, -1), 212.0 - XS + 0.2, XE - XS - 0.55);
    // a downspout ends at the ground, or on the ramp deck where it crosses the ramp
    const spout = (F, a, yb) => box(F, a - 0.06, a + 0.06, 0, 0.13, yb ?? footing(F.sub(a - 0.5, a + 0.5)) + 0.3, E - 0.2, c.dark, [DARK, 0, 0, 0], 'back bot');
    spout(fZ(XW, NS0, NS1, -1), 106.4 - NS0);
    spout(fZ(XW, NS0, NS1, -1), 121.25 - NS0);
    spout(fX(ZS, XS, XE, 1), 196.65 - XS);
    spout(fX(ZS, XS, XE, 1), 208.0 - XS, rampY ? rampY(208.0) : undefined);
    spout(fX(ZN, XS, XE, -1), 207.72 - XS);
    spout(fX(ZN, XS, XE, -1), 212.4 - XS);
  });

  // ---------------------------------------------------------------- site: planting beds, lamps, monument sign
  const treeless = [];
  const rect = (x0, z0, x1, z1) => new Float32Array([x0, z0, x1, z0, x1, z1, x0, z1]);
  run('site', () => {
    // 2025 mulched beds in low grey block walls along the west front, clear of the portico steps
    for (const [z0, z1] of [[99.4, 110.7], [116.4, 124.4]]) {
      const x0 = XW - 3.1, x1 = XW - 0.9, F = fX(z0, x0, x1, -1);
      const gmin = groundMin(F, 0, F.L, -(z1 - z0), 0), gmax = Math.max(groundMax(F, 0, F.L, 0), groundMax(F, 0, F.L, -(z1 - z0)));
      const yt = gmax + 0.38;
      box(fX(z1, x0, x1, 1), 0, x1 - x0, 0, z1 - z0, gmin - 0.3, yt, c.block, [CONC, 1, 0, 0], 'top bot');
      B.face([[x0 + 0.15, yt - 0.06, z0 + 0.15], [x1 - 0.15, yt - 0.06, z0 + 0.15], [x1 - 0.15, yt - 0.06, z1 - 0.15], [x0 + 0.15, yt - 0.06, z1 - 0.15]], UP, c.mulch, [CONC, 0, 0, 0]);
      for (const [a0, a1, b0, b1] of [[x0, x1, z0, z0 + 0.15], [x0, x1, z1 - 0.15, z1], [x0, x0 + 0.15, z0, z1], [x1 - 0.15, x1, z0, z1]]) {
        B.face([[a0, yt, b0], [a1, yt, b0], [a1, yt, b1], [a0, yt, b1]], UP, c.block, [CONC, 1, 0, 0]);
      }
      // inner faces of the rim down to the mulch
      for (const [p0, p1, hn] of [[[x0 + 0.15, z0 + 0.15], [x1 - 0.15, z0 + 0.15], [0, 0, 1]], [[x0 + 0.15, z1 - 0.15], [x1 - 0.15, z1 - 0.15], [0, 0, -1]],
        [[x0 + 0.15, z0 + 0.15], [x0 + 0.15, z1 - 0.15], [1, 0, 0]], [[x1 - 0.15, z0 + 0.15], [x1 - 0.15, z1 - 0.15], [-1, 0, 0]]]) {
        B.face([[p0[0], yt - 0.06, p0[1]], [p1[0], yt - 0.06, p1[1]], [p1[0], yt, p1[1]], [p0[0], yt, p0[1]]], hn, c.block, [CONC, 1, 0, 0]);
      }
      col.addBox((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, { top: yt, bottom: gmin - 0.3, id: id('beds') });
      treeless.push(rect(x0 - 0.3, z0 - 0.3, x1 + 0.3, z1 + 0.3));
    }
    // black acorn lamp posts
    // two by the west pavilions, two flanking the south stair and ramp
    const lamps = [[183.3, 101.5], [183.3, 122.5], [197.4, 132.1], [204.6, 132.1]];
    if (detail > 0.5) for (const [x, z] of lamps) {
      const g = hAt(x, z), F = fX(z, x, x, -1);
      box(F, -0.16, 0.16, -0.16, 0.16, g - 0.3, g + 0.45, c.dark, [DARK, 0, 0, 0], 'bot');
      box(F, -0.055, 0.055, -0.055, 0.055, g + 0.45, g + 3.5, c.dark, [DARK, 0, 0, 0], 'bot top');
      box(F, -0.15, 0.15, -0.15, 0.15, g + 3.5, g + 3.95, c.lamp, [LAMP, 0, 0, 0], 'bot');
      box(F, -0.11, 0.11, -0.11, 0.11, g + 3.95, g + 4.08, c.dark, [DARK, 0, 0, 0], 'bot');
      col.addCircle(x, z, 0.18, { top: g + 4.1, bottom: g - 0.3, id: id('lamps') }, 6);
    }
    // monument sign near the south-west corner (plain stone, no lettering or logo)
    {
      const x = 181.6, z = 126.6, g0 = Math.min(hAt(x - 0.8, z), hAt(x + 0.8, z)), g1 = Math.max(hAt(x - 0.8, z), hAt(x + 0.8, z));
      const F = fX(z, x - 0.8, x + 0.8, -1);
      box(F, 0, 1.6, -0.15, 0.15, g0 - 0.3, g1 + 1.1, c.stone, [STONE, 0, 0, 0], 'bot');
      box(F, 0.12, 1.48, 0.15, 0.17, g1 + 0.35, g1 + 0.95, c.dark, [DARK, 0, 0, 0], 'bot back');
      col.addBox(x, z, 0.8, 0.15, 0, { top: g1 + 1.1, bottom: g0 - 0.3, id: id('sign') });
    }
  });

  // Porch and stair areas stay clear of trees and grass tufts.
  treeless.push(rect(XW - (bEnds.w ?? 2) - 0.5, WP - 2.6, XW, WP + 2.6));
  treeless.push(rect(NP - 2.6, ZS, NP + 2.6, ZS + (bEnds.s ?? 4) + 0.5));
  treeless.push(rect(RA0, ZS, RA1 + 0.4, ZS + 2.6));
  treeless.push(rect(SD - 1.6, ZN - (bEnds.n ?? 2) - 0.5, SD + 1.6, ZN));
  if (ctx.treeless) for (const r of treeless) ctx.treeless.push(r);

  // Young trees from the 2025 planting: two along Cherry St, two in the mulch along the north face.
  const trees = [181.0, 101.6, 2, 0.8, 181.0, 119.6, 2, 0.8, 192.0, 90.6, 2, 0.8, 209.0, 90.6, 2, 0.8];
  const prevT = ctx.anchors.landmarkTrees;
  ctx.anchors.landmarkTrees = prevT ? Float32Array.from([...prevT, ...trees]) : new Float32Array(trees);

  // ---------------------------------------------------------------- colliders
  // The whole footprint up to the court roof (walkable), and the wing roofs above it.
  const ccw = (pts) => {
    let s = 0;
    for (let i = 0; i < pts.length; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % pts.length]; s += x0 * z1 - x1 * z0; }
    return new Float32Array((s < 0 ? pts.slice().reverse() : pts).flat());
  };
  const foot = [[XS, ZN], [XE, ZN], [XE, ZN + D], [XR, ZN + D], [XR, ZS - D], [XE, ZS - D], [XE, ZS], [XS, ZS], [XS, NS1], [XW, NS1], [XW, NS0], [XS, NS0]];
  let yLow = Infinity;
  for (const [x, z] of foot) yLow = Math.min(yLow, hAt(x, z));
  col.addPolygon(ccw(foot), { top: YC, bottom: yLow - 2, id: id('body') });
  // Wing roofs as four nested steps, so a perching Buzz sits on the slates rather than on a flat lid.
  const q4 = HD / 4;
  for (let i = 0; i < 4; i++) {
    const d = i * q4, x0 = Math.max(XS, XW + d), o = { top: E + TN * (d + q4 / 2), bottom: YC, id: id('roof') };
    col.addBox((x0 + XE) / 2, ZN + HD, (XE - x0) / 2, HD - d, 0, o);   // north wing
    col.addBox((x0 + XE) / 2, ZS - HD, (XE - x0) / 2, HD - d, 0, o);   // south wing
    col.addBox(XW + HD, (NS0 + NS1) / 2, HD - d, (NS1 - NS0) / 2, 0, o);   // west wing
  }
  col.addBox(XR - 0.15, (ZN + ZS) / 2, 0.2, (ZS - ZN - 2 * D) / 2, 0, { top: YP + 0.14, bottom: YC, id: id('parapet') });

  // ---------------------------------------------------------------- mesh
  const lv = (h) => ({ value: L.linV(h) });
  const mat = L.litMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    vertexPars: 'attribute vec4 aK; attribute vec4 aU; varying vec4 vK; varying vec4 vU;',
    vertexMain: 'vK = aK; vU = aU;',
    fragmentPars: FRAG_PARS,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uMortar: lv('#B8B2A8'), uHeader: lv('#5A3226'), uStone: lv('#CFC7B6'), uGlass: lv('#2E3B45'), uFrame: lv('#2C2926'),
      uConcF: lv('#A9A498'), uLv: { value: new THREE.Vector4(BS, F1, BELT, 0) },
    },
  });
  const group = new THREE.Group();
  group.name = 'landmark:dm_smith';
  const mesh = new THREE.Mesh(B.build(THREE), mat);
  mesh.name = 'dm_smith';
  mesh.matrixAutoUpdate = false;
  group.add(mesh);
  ctx.castShadow(mesh);
  return group;
}

function builder() {
  const P = [], N = [], Cl = [], K = [], U = [], I = [];
  let nv = 0;
  const Z = [0, 0, 0, 0];
  return {
    // Convex planar polygon (fan). h: rough outward direction. k: [kind, a, b, c]. us: one vec4 per vertex or none.
    face(pts, h, cc, k, us) {
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
      }
      const flip = nx * h[0] + ny * h[1] + nz * h[2] < 0, s = (flip ? -1 : 1) / (Math.hypot(nx, ny, nz) || 1), b = nv;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], u = us ? us[i] : Z;
        P.push(p[0], p[1], p[2]); N.push(nx * s, ny * s, nz * s); Cl.push(cc.r, cc.g, cc.b); K.push(k[0], k[1], k[2], k[3]);
        U.push(u[0], u[1], u[2], u[3]);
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
      g.setAttribute('aU', new THREE.Float32BufferAttribute(U, 4));
      g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
      g.computeBoundingSphere();
      return g;
    },
  };
}

// ------------------------------------------------------------------ shader
const FRAG_PARS = /* glsl */ `
varying vec4 vK;
varying vec4 vU;
uniform vec3 uMortar, uHeader, uStone, uGlass, uFrame, uConcF;
uniform vec4 uLv;   // basement sill, floor 1 (water table), belt course
const vec3 WARM = vec3(1.0, 0.72, 0.42);
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float gridD(float x, float s) { float f = fract(x / s); return min(f, 1.0 - f) * s; }
// Flemish bond: each course alternates a stretcher and a darker header; fades to its average with distance.
vec3 brick(vec2 q, vec3 base, float au, float ay) {
  float c = q.y / 0.0677, row = floor(c);
  float x = q.x / 0.305 + 0.5 * mod(row, 2.0), cell = floor(x), f = fract(x);
  float hd = step(0.66, f);
  float fineB = clamp(0.3 / max(fwidth(c), 1e-4) - 0.2, 0.0, 1.0);
  float h = hash2(vec2(cell * 2.0 + hd, row));
  vec3 br = base * (0.86 + 0.26 * h) * (0.94 + 0.12 * vnoise(q * 0.35));
  br = mix(br, uHeader * (0.85 + 0.3 * h), hd * 0.7);
  float jy = thin(gridD(c, 1.0) * 0.0677, 0.005, ay);
  float jx = max(thin(min(f, 1.0 - f) * 0.305, 0.005, au), thin(abs(f - 0.66) * 0.305, 0.005, au));
  vec3 avg = mix(mix(base, uHeader, 0.22), uMortar, 0.14);
  return mix(avg, mix(br, uMortar, max(jx, jy)), fineB);
}
`;

const FRAG_MAIN = /* glsl */ `
float kind = floor(vK.x + 0.5);
float y = vWorld.y;
float ay = max(fwidth(y), 1e-4);
vec3 base = vColor;
// along-the-face coordinate for world-mapped patterns (stone joints, boards)
vec2 fq = abs(n.y) > 0.7 ? vWorld.xz : vec2(dot(vWorld.xz, vec2(-n.z, n.x)), y);
float fau = max(fwidth(fq.x), 1e-4), fav = max(fwidth(fq.y), 1e-4);
vec3 stn = uStone * (0.93 + 0.12 * vnoise(vec2(vWorld.x + vWorld.z, y) * 2.3));
float sRow = floor(fq.y / 0.35);
float sJoint = max(thin(gridD(fq.x + 0.45 * mod(sRow, 2.0), 0.9), 0.008, fau), thin(gridD(fq.y, 0.35), 0.008, fav));
vec3 stoneC = stn * (1.0 - 0.16 * sJoint);
if (kind < 0.5) {
  float u = vU.x, au = max(fwidth(u), 1e-4);
  albedo = brick(vec2(u, y), base, au, ay);
  // long-and-short quoins at the flagged ends of the wall
  float qc = floor((y - uLv.x) / 0.35);
  float qw = mod(qc, 2.0) < 0.5 ? 0.62 : 0.32;
  float q = 0.0;
  if (mod(vU.z, 2.0) > 0.5) q = max(q, inside(u, -1.0, qw, au));
  if (vU.z > 1.5) q = max(q, inside(u, vU.y - qw, vU.y + 1.0, au));
  q *= inside(y, -100.0, vU.w, ay);
  albedo = mix(albedo, stn * (1.0 - 0.2 * thin(gridD(y - uLv.x, 0.35), 0.01, ay)), q);
  // water table and belt course (the base course is geometry that follows the ground)
  albedo = mix(albedo, stoneC, inside(y, uLv.y - 0.15, uLv.y + 0.12, ay));
  albedo = mix(albedo, stoneC, inside(y, uLv.z, uLv.z + 0.22, ay));
} else if (kind == 1.0) {
  albedo = stoneC;
} else if (kind == 2.0) {
  float s = abs(n.x) > abs(n.z) ? vWorld.z : vWorld.x;
  float row = floor(y / 0.17), tile = floor(s / 0.33 + 0.5 * mod(row, 2.0));
  float h = hash2(vec2(tile, row));
  vec3 cs = base * (0.84 + 0.3 * h);
  float line = thin(gridD(y, 0.17), 0.012, ay);
  albedo = mix(cs, cs * 0.7, line);
} else if (kind == 3.0) {
  // window: bronze frame, leaves, 3 x 5 lites per leaf (from vK.z = cols * 10 + rows), warm at night if lit
  float s = vU.x, w = vU.y, v = vU.z, hh = vU.w;
  float as_ = max(fwidth(s), 1e-4), av = max(fwidth(v), 1e-4);
  float lv = max(vK.y, 1.0), lc = floor(vK.z / 10.0), lr = mod(vK.z, 10.0);
  float lw = w / lv, ls = mod(s, lw);
  float fr = 1.0 - inside(s, 0.07, w - 0.07, as_) * inside(v, 0.07, hh - 0.07, av);
  fr = max(fr, thin(gridD(s, lw), 0.045, as_) * step(1.5, lv));
  float mun = max(thin(gridD(ls, lw / lc), 0.014, as_), thin(gridD(v, hh / lr), 0.014, av));
  vec3 g = uGlass * (0.8 + 0.35 * hash2(vec2(floor(vWorld.x + vWorld.z), floor(y / 2.0)))) + uHorizon * (0.06 + 0.1 * clamp(v / hh, 0.0, 1.0));
  albedo = mix(g, uFrame, max(fr, mun * 0.85));
  emissive += WARM * vK.w * (1.0 - max(fr, mun * 0.7)) * uNight;
} else if (kind == 4.0) {
  albedo = base;
} else if (kind == 5.0) {
  albedo = base * (0.9 + 0.14 * step(0.5, fract(fq.x * 6.0)));
} else if (kind == 6.0) {
  albedo = base * (0.92 + 0.12 * vnoise(vWorld.xz * 1.7 + y));
  if (vK.y > 0.5) albedo *= 1.0 - 0.18 * max(thin(gridD(y, 0.2), 0.008, ay), thin(gridD(fq.x + 0.2 * mod(floor(y / 0.2), 2.0), 0.4), 0.008, fau));
} else if (kind == 7.0) {
  albedo = base * (0.95 + 0.08 * vnoise(vWorld.xz * 0.6));
} else {
  albedo = base;
  emissive += vec3(1.0, 0.8, 0.55) * 1.8 * uNight;
}
`;
