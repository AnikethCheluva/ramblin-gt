// Campus apartments: Georgia Tech's apartment-style halls, hand massed from research/campus_apts.md.
// North Avenue Apartments (NAN over Nav, NAE, NAS, NAW, the Recreation Center, the south deck and the teal pavilion),
// the Eighth Street U's, Woodruff, Nelson-Shell, Maulding, Zbar, Center Street, Crecine, the Graduate Living Center,
// Tenth and Home A-G and the Fourth Street houses. Every building follows its OSM ring: the walls are the ring's edges
// (so OSM's projecting pavilions, recessed stair slots and traced bays come for free), each edge topped by the roof of
// the hand-placed part it belongs to (hip, flat-topped hip, gable, flat), plus cross gables with cream copings, stacked
// white bays, glass corner bays, drums, turrets, towers and porches. Windows, brick coursing, cast-stone bases, belts,
// cornices, quoins, band courses and night lighting are painted in one shader from per-vertex attributes; small window
// grids fade to their average colour with distance so nothing shimmers. One material, one merged mesh per area.
// NAN's north wing starts inside Nav's pavilion (nav.js owns the ground storey and the lid); its walls stand on the OSM
// ring edges so Nav's flashing and brick band, 5 cm proud of those edges, read as the foot of this wall.

export const meta = {
  key: 'campus_apts',
  name: 'Campus apartments',
  keepNames: true,
  anchor: [548, 510],
  osmIds: [
    'r4041025', 'w43891014', 'w43890921', 'w43890968', 'w43891100', 'w43890894', 'w43890922',
    'w42822497', 'w42822878', 'w42822023', 'w178717766', 'w178717765', 'w269845786', 'w42872564', 'w42872533', 'w42825900',
    'w43330545', 'w43330596', 'w43330499', 'w42795626',
    'w42727160', 'w42726928', 'w42726877', 'w42727187', 'w42796148', 'w42795946', 'w42795190',
    'r3249305', 'w42706775',
  ],
  facts: [
    'North Avenue Apartments housed athletes in the 1996 Olympic Village',
    'NAA sleeps 1,991 students in four brick towers around one courtyard',
    'Woodruff (1984) is the flat-roofed outlier among the gabled halls',
  ],
};

const PLAIN = 0, WALL = 1, ROOF = 2, GLASS = 3;
const SHINGLE = 0, SLATE = 1, SEAM = 2, FLATR = 3;
const TAU = Math.PI * 2;
const Z4 = [0, 0, 0, 0];
// Wall style bits: material, window type, frame colour, band course, quoins, ground-storey openings, garden floors,
// dark brick base, cast-stone pilaster strips at every corner. Decoded in FRAG_MAIN.
const sty = ({ mt = 0, win = 1, fr = 0, band = 0, quoin = 0, bwin = 0, garden = 0, bdark = 0, pil = 0 } = {}) =>
  mt + 4 * win + 32 * fr + 128 * band + 1024 * quoin + 2048 * bwin + 8192 * garden + 16384 * bdark + 32768 * pil;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Rectangles: centre, unit long axis (u), half extents along u and v = (-uz, ux).
const rectAA = (x0, z0, x1, z1) => ({ cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, ux: 1, uz: 0, hu: Math.abs(x1 - x0) / 2, hv: Math.abs(z1 - z0) / 2 });
const rectL = (x0, z0, x1, z1, w) => { const l = Math.hypot(x1 - x0, z1 - z0); return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, ux: (x1 - x0) / l, uz: (z1 - z0) / l, hu: l / 2, hv: w / 2 }; };
const loc = (r, x, z) => { const dx = x - r.cx, dz = z - r.cz; return [dx * r.ux + dz * r.uz, -dx * r.uz + dz * r.ux]; };
const rc = (r, u, v) => [r.cx + u * r.ux - v * r.uz, r.cz + u * r.uz + v * r.ux];
const dIn = (r, x, z) => { const [u, v] = loc(r, x, z); return Math.min(r.hu - Math.abs(u), r.hv - Math.abs(v)); };
// Parts: rectangle, eave E and top R above the building's floor-0 level, roof type, options.
const P = (x0, z0, x1, z1, E, R, roof, o = {}) => ({ r: rectAA(x0, z0, x1, z1), E, R, roof, ...o });
const PL = (x0, z0, x1, z1, w, E, R, roof, o = {}) => ({ r: rectL(x0, z0, x1, z1, w), E, R, roof, ...o });

export async function build(ctx) {
  const { THREE } = ctx;
  const L = ctx.look, C = (h) => L.lin(h), hAt = ctx.heightAt, col = ctx.collide;
  const byId = new Map();
  for (const b of ctx.world.buildings) byId.set(b.id, b);
  const regions = new Map();
  let G = null;
  const use = (name) => { if (!regions.has(name)) regions.set(name, builder()); G = regions.get(name); };
  const run = (name, fn) => { try { fn(); } catch (e) { ctx.report(`campus_apts ${name}`, e); } };
  const ID = (id) => `campus_apts:${id}`;

  // ---------------------------------------------------------------- material specs
  const plain = (c, mot = 0.04, glow = 0, own = 0) => ({ c, k: [PLAIN, mot, own, glow], w: Z4, b: Z4, t: c });
  const roofM = (c, st) => ({ c, k: [ROOF, st, 0, 0], w: Z4, b: Z4, t: c });
  const glassM = (frame, ms, fh, y0, lit = 0.5, spd = 0, spdC = frame, tint = 0) => ({ c: frame, k: [GLASS, 0, 0, 0], w: [ms, fh, y0, lit], b: [spd, tint, 0, 0], t: spdC });
  const WHITE = C('#EEEEEA'), TEAL = C('#52A99B'), BUFF = C('#D6C6A8');
  const RF = roofM(C('#8E8E8A'), FLATR);

  const F = (pts, h, m, us, Lw) => G.face(pts, h, m, us, Lw);
  // Vertical quad p0 -> p1; its right-hand normal (dz, -dx) is the outside.
  function vwall(x0, z0, x1, z1, yb0, yb1, yt0, yt1, m, u0 = 0, Lw = null) {
    const l = Math.hypot(x1 - x0, z1 - z0);
    if (l < 0.02 || (yt0 - yb0 < 0.02 && yt1 - yb1 < 0.02)) return;
    F([[x0, yb0, z0], [x1, yb1, z1], [x1, yt1, z1], [x0, yt0, z0]], [z1 - z0, 0, x0 - x1], m, [u0, u0 + l, u0 + l, u0], Lw ?? l);
  }
  function prism(pts, y0, y1, mS, mT = null, mB = null) {
    let A = 0;
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; }
    const R = A > 0 ? pts : pts.slice().reverse();
    for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length]; vwall(p[0], p[1], q[0], q[1], y0, y0, y1, y1, mS); }
    if (mT) F(R.map((p) => [p[0], y1, p[1]]), [0, 1, 0], mT);
    if (mB) F(R.map((p) => [p[0], y0, p[1]]), [0, -1, 0], mB);
  }
  const boxP = (x0, z0, x1, z1, y0, y1, mS, mT = mS, mB = null) => prism([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, mS, mT, mB);
  function cyl(x, z, r, y0, y1, n, mS, mT = null, a0 = 0, a1 = TAU) {
    const pts = [];
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([x + Math.cos(a) * r, z + Math.sin(a) * r]); }
    const seg = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]);
    for (let i = 0; i < n; i++) vwall(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], y0, y0, y1, y1, mS, i * seg, n * seg);
    if (mT) F(Math.abs(a1 - a0 - TAU) < 1e-6 ? pts.slice(0, n).map((p) => [p[0], y1, p[1]]) : [[x, y1, z], ...pts.map((p) => [p[0], y1, p[1]])], [0, 1, 0], mT);
  }
  function cone(x, z, r, y0, y1, n, m) {
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n, b = (TAU * (i + 1)) / n, c = (a + b) / 2;
      F([[x + Math.cos(a) * r, y0, z + Math.sin(a) * r], [x + Math.cos(b) * r, y0, z + Math.sin(b) * r], [x, y1, z]], [Math.cos(c), r / Math.max(y1 - y0, 0.1), Math.sin(c)], m);
    }
  }
  const clear = (pts) => ctx.treeless.push(new Float32Array(pts.flat()));

  // ---------------------------------------------------------------- wall specs
  function wspec(bd, o) {
    const cornH = o.corn ?? bd.corn ?? 1.0, yC = o.top - cornH, belt = o.belt ?? bd.belt ?? 0;
    const base = o.base !== undefined ? o.base : bd.base;
    return {
      c: o.col || bd.col, k: [WALL, 0, 0, o.sty ?? bd.sty], w: [bd.Y, bd.fh, yC, o.pitch ?? bd.pitch],
      b: [base == null ? -1e4 : bd.Y + base, belt > 0 ? yC - belt : 0, o.top, o.f0 ?? bd.f0], t: o.trim || bd.trim,
    };
  }
  const topOf = (bd, pt) => bd.Y + pt.E + (pt.roof === 'flat' ? pt.pp : pt.par || 0);
  const partSpec = (bd, pt) => wspec(bd, { ...pt, top: topOf(bd, pt) });
  function specFor(bd, pt, x, z) {
    for (const zn of bd.zones || []) {
      if (x < zn[0] || x > zn[2] || z < zn[1] || z > zn[3]) continue;
      const o = zn[4];
      if (o.glass) return glassM(o.frame || C('#8E9599'), 1.5, bd.fh, bd.Y + bd.f0, 0.55, 0.0, WHITE);
      return wspec(bd, { ...pt, top: topOf(bd, pt), ...o });
    }
    return partSpec(bd, pt);
  }

  // ---------------------------------------------------------------- parts and roofs
  function roofTop(bd, pt, x, z) {
    if (pt.roof === 'flat') return bd.Y + pt.E + pt.pp;
    if (pt.roof === 'none') return bd.Y + pt.E;
    const [lu, lv] = loc(pt.r, x, z);
    if (pt.roof === 'gable') return bd.Y + pt.E + pt.s * clamp(pt.ax === 'u' ? pt.r.hv - Math.abs(lv) : pt.r.hu - Math.abs(lu), 0, 1e9);
    return bd.Y + pt.E + Math.min(pt.s * Math.max(dIn(pt.r, x, z), 0), pt.R - pt.E);
  }
  function pick(bd, x, z) {
    let best = null, bp = -1e9, bt = -1e9, near = null, nd = 1e9;
    for (const pt of bd.parts) {
      const d = dIn(pt.r, x, z);
      if (d > -0.35) {
        const pr = pt.pri || 0, t = roofTop(bd, pt, x, z);
        if (pr > bp || (pr === bp && t > bt)) { best = pt; bp = pr; bt = t; }
      } else if (-d < nd) { nd = -d; near = pt; }
    }
    return best || near;
  }
  function splitT(pt, x0, z0, x1, z1, ts) {
    const [u0, v0] = loc(pt.r, x0, z0), [u1, v1] = loc(pt.r, x1, z1);
    const cuts = [[u0, u1, pt.r.hu], [u0, u1, -pt.r.hu], [v0, v1, pt.r.hv], [v0, v1, -pt.r.hv]];
    if (pt.roof === 'gable') cuts.push(pt.ax === 'u' ? [v0, v1, 0] : [u0, u1, 0]);
    for (const [a, b, c] of cuts) {
      if (Math.abs(b - a) < 1e-6) continue;
      const t = (c - a) / (b - a);
      if (t > 0.005 && t < 0.995) ts.push(t);
    }
  }
  // Ring walls: every edge split where it crosses a part boundary or a gable ridge, each piece topped by its part's roof.
  function ringWalls(bd) {
    const r = bd.ring, n = r.length / 2;
    let A = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += r[2 * i] * r[2 * j + 1] - r[2 * j] * r[2 * i + 1]; }
    for (let k0 = 0; k0 < n; k0++) {
      const i = A > 0 ? k0 : n - 1 - k0, j = A > 0 ? (i + 1) % n : (i - 1 + n) % n;
      const x0 = r[2 * i], z0 = r[2 * i + 1], x1 = r[2 * j], z1 = r[2 * j + 1], len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 0.05) continue;
      const ts = [0, 1];
      for (const pt of bd.parts) splitT(pt, x0, z0, x1, z1, ts);
      for (const zn of bd.zones || []) splitT({ r: rectAA(zn[0], zn[1], zn[2], zn[3]) }, x0, z0, x1, z1, ts);
      ts.sort((a, b) => a - b);
      for (let k = 0; k < ts.length - 1; k++) {
        const t0 = ts[k], t1 = ts[k + 1];
        if ((t1 - t0) * len < 0.05) continue;
        const ax = x0 + (x1 - x0) * t0, az = z0 + (z1 - z0) * t0, bx = x0 + (x1 - x0) * t1, bz = z0 + (z1 - z0) * t1;
        const mx = (ax + bx) / 2, mz = (az + bz) / 2, pt = pick(bd, mx, mz);
        if ((bd.zones || []).some((zn) => zn[4].skip && mx > zn[0] && mx < zn[2] && mz > zn[1] && mz < zn[3])) continue;
        const m = specFor(bd, pt, mx, mz), par = pt.par ? bd.Y + pt.E + pt.par : -1e9;
        vwall(ax, az, bx, bz, bd.yb, bd.yb, Math.max(par, roofTop(bd, pt, ax, az)), Math.max(par, roofTop(bd, pt, bx, bz)), m, t0 * len, len);
        // Stair slot (a recess 2.5-7 m wide deep inside a part): one continuous glazed strip up the middle.
        if (bd.slots && dIn(pt.r, mx, mz) > 1.3 && len >= 2.5 && len <= 7) {
          const pl = (t1 - t0) * len, ux = (bx - ax) / pl, uz = (bz - az) / pl, ox = uz * 0.05, oz = -ux * 0.05;
          const y0 = bd.Y + (pt.f0 ?? bd.f0), y1 = bd.Y + pt.E - (pt.corn ?? bd.corn) - 0.4;
          vwall(mx - ux * 0.75 + ox, mz - uz * 0.75 + oz, mx + ux * 0.75 + ox, mz + uz * 0.75 + oz, y0, y0, y1, y1, glassM(C('#C9CDCF'), 0.75, bd.fh, y0, 0.45, 0.12, C('#C9CDCF'), 0.8));
        }
      }
    }
  }
  // Where a taller part rises over a lower one, its own side wall shows above the lower roof.
  function partyWalls(bd) {
    for (const p of bd.parts) {
      if (p.roof === 'none') continue;
      const r = p.r, cs = [[-r.hu, -r.hv], [r.hu, -r.hv], [r.hu, r.hv], [-r.hu, r.hv]].map(([u, v]) => rc(r, u, v));
      for (let i = 0; i < 4; i++) {
        const [xa, za] = cs[i], [xb, zb] = cs[(i + 1) % 4], len = Math.hypot(xb - xa, zb - za);
        for (const q of bd.parts) {
          if (q === p) continue;
          const qt = q.E + (q.roof === 'flat' ? q.pp : 0);
          if (qt > p.E - 0.3) continue;
          const [ua, va] = loc(q.r, xa, za), [ub, vb] = loc(q.r, xb, zb);
          let t0 = 0, t1 = 1;
          for (const [a, b, h] of [[ua, ub, q.r.hu + 0.25], [va, vb, q.r.hv + 0.25]]) {
            if (Math.abs(b - a) < 1e-9) { if (Math.abs(a) > h) t1 = -1; continue; }
            let s0 = (-h - a) / (b - a), s1 = (h - a) / (b - a);
            if (s0 > s1) [s0, s1] = [s1, s0];
            t0 = Math.max(t0, s0); t1 = Math.min(t1, s1);
          }
          if ((t1 - t0) * len < 0.4) continue;
          const ts = [t0, t1];
          splitT(p, xa, za, xb, zb, ts);
          const tt = ts.filter((t) => t >= t0 && t <= t1).sort((a, b) => a - b), yB = bd.Y + qt - 0.5;
          for (let k = 0; k < tt.length - 1; k++) {
            const ax = xa + (xb - xa) * tt[k], az = za + (zb - za) * tt[k], bx = xa + (xb - xa) * tt[k + 1], bz = za + (zb - za) * tt[k + 1];
            vwall(ax, az, bx, bz, yB, yB, roofTop(bd, p, ax, az), roofTop(bd, p, bx, bz), partSpec(bd, p), tt[k] * len, len);
          }
        }
      }
    }
  }
  const lp = (r) => (u, y, v) => { const q = rc(r, u, v); return [q[0], y, q[1]]; };
  const ln = (r) => (a, y, b) => [a * r.ux - b * r.uz, y, a * r.uz + b * r.ux];
  function eaves(bd, r, A, B, Ee, fz, sides = [0, 1, 2, 3]) {
    const Pp = lp(r), Nh = ln(r), mF = plain(bd.fasc || bd.trim, 0.03), mS = plain((bd.fasc || bd.trim).clone().multiplyScalar(0.8), 0.03), y0 = Ee - fz;
    const C4 = [[-A, -B], [A, -B], [A, B], [-A, B]], W4 = [[-r.hu, -r.hv], [r.hu, -r.hv], [r.hu, r.hv], [-r.hu, r.hv]];
    for (const i of sides) {
      const a = C4[i], b = C4[(i + 1) % 4], wa = W4[i], wb = W4[(i + 1) % 4], nh = Nh((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2);
      F([Pp(a[0], y0, a[1]), Pp(b[0], y0, b[1]), Pp(b[0], Ee, b[1]), Pp(a[0], Ee, a[1])], nh, mF);
      F([Pp(wa[0], y0, wa[1]), Pp(wb[0], y0, wb[1]), Pp(b[0], y0, b[1]), Pp(a[0], y0, a[1])], [0, -1, 0], mS);
    }
  }
  function hipRoof(bd, pt) {
    const r = pt.r, s = pt.s, o = pt.o ?? bd.o ?? 0.45, E = bd.Y + pt.E, d = (pt.R - pt.E) / s;
    let iu = r.hu - d, iv = r.hv - d, Rt = bd.Y + pt.R;
    if (iu < 0.05 || iv < 0.05) { const m = Math.min(r.hu, r.hv); iu = r.hu - m; iv = r.hv - m; Rt = E + s * m; }
    const A = r.hu + o, B = r.hv + o, Ee = E - o * s, Pp = lp(r), Nh = ln(r), rm = pt.rm || bd.rm;
    F([Pp(-A, Ee, B), Pp(A, Ee, B), Pp(iu, Rt, iv), Pp(-iu, Rt, iv)], Nh(0, 1, 1), rm);
    F([Pp(-A, Ee, -B), Pp(A, Ee, -B), Pp(iu, Rt, -iv), Pp(-iu, Rt, -iv)], Nh(0, 1, -1), rm);
    F([Pp(A, Ee, -B), Pp(A, Ee, B), Pp(iu, Rt, iv), Pp(iu, Rt, -iv)], Nh(1, 1, 0), rm);
    F([Pp(-A, Ee, -B), Pp(-A, Ee, B), Pp(-iu, Rt, iv), Pp(-iu, Rt, -iv)], Nh(-1, 1, 0), rm);
    if (iu > 0.05 && iv > 0.05) F([Pp(-iu, Rt, -iv), Pp(iu, Rt, -iv), Pp(iu, Rt, iv), Pp(-iu, Rt, iv)], [0, 1, 0], pt.rf || bd.rf || RF);
    if (o > 0) eaves(bd, r, A, B, Ee, 0.3);
  }
  function gableRoof(bd, pt) {
    const r = pt.r, s = pt.s, o = pt.o ?? bd.o ?? 0.45, oe = 0.35, E = bd.Y + pt.E, au = pt.ax === 'u';
    const hs = au ? r.hu : r.hv, ht = au ? r.hv : r.hu, Rt = E + s * ht, Ee = E - o * s, fz = 0.26;
    const Pp = lp(r), Nh = ln(r), rm = pt.rm || bd.rm, mF = plain(bd.fasc || bd.trim, 0.03);
    const M = (a, y, b) => (au ? Pp(a, y, b) : Pp(b, y, a)), Mn = (a, y, b) => (au ? Nh(a, y, b) : Nh(b, y, a));
    for (const sg of [-1, 1]) {
      const bt = sg * (ht + o);
      F([M(-hs - oe, Ee, bt), M(hs + oe, Ee, bt), M(hs + oe, Rt, 0), M(-hs - oe, Rt, 0)], Mn(0, 1, sg), rm);
      F([M(-hs - oe, Ee - fz, bt), M(hs + oe, Ee - fz, bt), M(hs + oe, Ee, bt), M(-hs - oe, Ee, bt)], Mn(0, 0, sg), mF);
      F([M(-hs, Ee - fz, sg * ht), M(hs, Ee - fz, sg * ht), M(hs + oe, Ee - fz, bt), M(-hs - oe, Ee - fz, bt)], [0, -1, 0], mF);
      for (const e of [-1, 1]) F([M(e * (hs + oe), Ee - fz, bt), M(e * (hs + oe), Ee, bt), M(e * (hs + oe), Rt, 0), M(e * (hs + oe), Rt - fz, 0)], Mn(e, 0, 0), mF);
    }
    // Ornament at each free gable end (one not buried in another part).
    if (bd.endOrn) for (const e of [-1, 1]) {
      const [ex, ez] = au ? rc(r, e * hs, 0) : rc(r, 0, e * hs), dir = au ? [e * r.ux, e * r.uz] : [-e * r.uz, e * r.ux];
      if (bd.parts.some((q) => q !== pt && dIn(q.r, ex + dir[0] * 0.6, ez + dir[1] * 0.6) > 0)) continue;
      const b0 = rayRing(bd, ex - dir[0] * 3, ez - dir[1] * 3, dir[0], dir[1]) - 3;
      const tx = -dir[1], tz = dir[0];
      const Q = (a, y, b) => [ex + tx * a + dir[0] * (b + b0), y, ez + tz * a + dir[1] * (b + b0)];
      ornament(bd, Q, bd.endOrn, E, Rt, ht, 0.06, dir[0], dir[1]);
    }
  }
  // Farthest crossing of the ring along a ray (distance), or 3 when none.
  function rayRing(bd, x, z, dx, dz) {
    const r = bd.ring, n = r.length / 2;
    let best = 3;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = r[2 * i], az = r[2 * i + 1], ex = r[2 * j] - ax, ez = r[2 * j + 1] - az;
      const den = dx * ez - dz * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((ax - x) * ez - (az - z) * ex) / den, s = ((ax - x) * dz - (az - z) * dx) / den;
      if (s >= 0 && s <= 1 && t > 0 && t < 12) best = Math.max(best, t);
    }
    return best;
  }
  function flatTop(bd, pt) {
    const y = bd.Y + pt.E, m = pt.rf || bd.rf || RF;
    if (pt.mode !== 'ring') { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => rc(pt.r, a * pt.r.hu, b * pt.r.hv)); F(q.map((p) => [p[0], y, p[1]]), [0, 1, 0], m); return; }
    const r = bd.ring, pts = [];
    for (let i = 0; i < r.length; i += 2) pts.push(new THREE.Vector2(r[i], r[i + 1]));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts, [])) F([[pts[a].x, y, pts[a].y], [pts[b].x, y, pts[b].y], [pts[c].x, y, pts[c].y]], [0, 1, 0], m);
  }

  // ---------------------------------------------------------------- features
  // Cross gable on the pavilion face x0,z0 -> x1,z1: gable wall, two slopes running back into the main roof (their
  // valley lies on the main roof plane), cream parapet copings or white rakes, an ornament and a stack of bays below.
  function xgable(bd, x0, z0, x1, z1, orn, o = {}) {
    const w = Math.hypot(x1 - x0, z1 - z0);
    if (w < 1) return;
    const tx = (x1 - x0) / w, tz = (z1 - z0) / w, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const pt = o.pt != null ? bd.parts[o.pt] : pick(bd, mx, mz);
    let nx = tz, nz = -tx;
    if ((mx - pt.r.cx) * nx + (mz - pt.r.cz) * nz < 0) { nx = -nx; nz = -nz; }
    const r = pt.r, e = Math.abs(nx * r.ux + nz * r.uz) * r.hu + Math.abs(-nx * r.uz + nz * r.ux) * r.hv;
    const bf = (mx - r.cx) * nx + (mz - r.cz) * nz - e, s = pt.s, E = bd.Y + pt.E, hw = w / 2;
    const Pk = Math.min(bd.Y + (o.pk ?? pt.E + hw * (o.p ?? bd.gp ?? 1.4)), bd.Y + pt.R - 0.25);
    if (Pk < E + 1) return;
    const p = (Pk - E) / hw, og = o.og ?? 0.3, Ee = E - og * p, dm = (Pk - E) / s, bw = bf + 0.03;
    const Q = (a, y, b) => [mx + tx * a + nx * (b - bf), y, mz + tz * a + nz * (b - bf)];
    F([Q(-hw, E - 0.4, bw), Q(hw, E - 0.4, bw), Q(hw, E, bw), Q(0, Pk, bw), Q(-hw, E, bw)], [nx, 0, nz], specFor(bd, pt, mx, mz), [0, w, w, hw, 0], w);
    const rm = pt.rm || bd.rm, mT = plain(bd.cope || bd.trim, 0.03);
    for (const sg of [-1, 1]) {
      const hn = [sg * tx * p, 1, sg * tz * p], ae = sg * (hw + og);
      F([Q(ae, Ee, bf + og), Q(0, Pk, bf + og), Q(0, Pk, -dm), Q(ae, Ee, Math.min(0, bf))], hn, rm);
      if ((o.cope ?? bd.copeStyle) === 'rake') {
        F([Q(ae, Ee - 0.26, bf + og + 0.02), Q(0, Pk - 0.26, bf + og + 0.02), Q(0, Pk, bf + og + 0.02), Q(ae, Ee, bf + og + 0.02)], [nx, 0, nz], mT);
      } else {
        const bc = bf + 0.08;
        F([Q(ae, Ee - 0.14, bc), Q(0, Pk - 0.14, bc), Q(0, Pk + 0.32, bc), Q(ae, Ee + 0.32, bc)], [nx, 0, nz], mT);
        F([Q(ae, Ee + 0.32, bc), Q(0, Pk + 0.32, bc), Q(0, Pk + 0.32, bc - 0.55), Q(ae, Ee + 0.32, bc - 0.55)], hn, mT);
      }
    }
    if (orn) ornament(bd, Q, orn, E, Pk, hw, bw + 0.04, nx, nz);
    const by = o.bay !== undefined ? o.bay : bd.gbay;
    if (by) {
      const f = Q(0, 0, bf), y0 = bd.Y + (by === true ? pt.f0 ?? bd.f0 : by[0]), y1 = by === true ? bd.Y + pt.E - (pt.corn ?? bd.corn) - 0.15 : bd.Y + by[1];
      bay(bd, f[0], f[2], nx, nz, y0, y1, o.bayO || bd.bayO || {});
    }
  }
  function ornament(bd, Q, kind, E, Pk, hw, b, nx, nz) {
    if (kind.includes('+')) { for (const k of kind.split('+')) ornament(bd, Q, k, E, Pk, hw, b, nx, nz); return; }
    const H = Pk - E, nh = [nx, 0, nz], mT = plain(bd.cope || bd.trim, 0.03);
    const disc = (cy, rad, m, bb, n = 12) => F(Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return Q(Math.cos(a) * rad, cy + Math.sin(a) * rad, bb); }), nh, m);
    const arch = (hx, yb, yt, bb, m) => {
      const pts = [Q(-hx, yb, bb), Q(hx, yb, bb)];
      for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI; pts.push(Q(Math.cos(a) * hx, yt - hx + Math.sin(a) * hx, bb)); }
      F(pts, nh, m);
    };
    const gl = glassM(bd.bayFrame || WHITE, 0.62, 0, E, 0.5);
    if (kind === 'arch') {
      const y0 = E + 0.55, y1 = Math.min(Pk - 1.3, E + 3.4);
      if (y1 - y0 < 1.5) return;
      arch(0.8, y0 - 0.14, y1 + 0.18, b, mT);
      arch(0.62, y0, y1, b + 0.03, gl);
    } else if (kind === 'ocu') {
      const cy = E + H * 0.45, rad = Math.min(0.95, H * 0.2);
      disc(cy, rad, mT, b);
      disc(cy, rad * 0.66, glassM(bd.bayFrame || WHITE, 0, 0, E, 0.4), b + 0.03, 10);
    } else if (kind === 'plq') {
      disc(E + H * 0.42, Math.min(0.75, H * 0.17), mT, b);
    } else if (kind === 'lou') {
      const mL = plain(C('#3B3F44'), 0.03, 0, -1);
      for (const [a, h] of [[-0.55, 0.75], [0, 1], [0.55, 0.75]]) {
        const y1 = Pk - 1.0 - (1 - h) * 0.8, y0 = y1 - Math.min(2.1, H * 0.34) * h;
        F([Q(a - 0.14, y0 - 0.1, b), Q(a + 0.14, y0 - 0.1, b), Q(a + 0.14, y1 + 0.1, b), Q(a - 0.14, y1 + 0.1, b)], nh, mT);
        F([Q(a - 0.1, y0, b + 0.02), Q(a + 0.1, y0, b + 0.02), Q(a + 0.1, y1, b + 0.02), Q(a - 0.1, y1, b + 0.02)], nh, mL);
      }
    } else if (kind === 'fan') {
      const rad = Math.min(1.4, hw * 0.45), y0 = E + 0.3, fan = (rr, bb, m) => F(Array.from({ length: 8 }, (_, i) => { const a = (i / 7) * Math.PI; return Q(Math.cos(a) * rr, y0 + Math.sin(a) * rr, bb); }), nh, m);
      fan(rad + 0.2, b, mT);
      fan(rad, b + 0.03, glassM(bd.bayFrame || WHITE, 0.45, 0, E, 0.5));
    } else if (kind === 'vent') {
      F([Q(-0.9, Pk - 1.75, b), Q(0.9, Pk - 1.75, b), Q(0, Pk - 0.6, b)], nh, plain(bd.trim, 0.03, 0, -1));
    } else if (kind === 'ball') {
      const c = Q(0, Pk + 0.25, b - 0.3);
      boxP(c[0] - 0.09, c[2] - 0.09, c[0] + 0.09, c[2] + 0.09, Pk + 0.1, Pk + 0.5, mT);
      boxP(c[0] - 0.25, c[2] - 0.25, c[0] + 0.25, c[2] + 0.25, Pk + 0.5, Pk + 1.0, mT);
    }
  }
  // Stack of canted bays on a wall at (x, z) facing (nx, nz).
  function bay(bd, x, z, nx, nz, y0, y1, o = {}) {
    if (y1 - y0 < 2) return;
    const w = o.w ?? bd.bayW ?? 2.6, dp = o.dp ?? 0.75, tx = -nz, tz = nx;
    const p = (a, b) => [x + tx * a + nx * b, z + tz * a + nz * b];
    const q = o.flat ? [p(-w / 2, 0), p(-w / 2, dp), p(w / 2, dp), p(w / 2, 0)] : [p(-w / 2 - dp, 0), p(-w / 2, dp), p(w / 2, dp), p(w / 2 + dp, 0)];
    const g = glassM(o.frame || bd.bayFrame || WHITE, o.ms ?? 0, bd.fh, bd.Y + (bd.f0 ?? 4), 0.5, o.spd ?? 0.8, o.panel || bd.bayPanel || WHITE);
    for (let i = 0; i < 3; i++) vwall(q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], y0, y0, y1, y1, g);
    const cap = plain(o.cap || bd.bayCap || bd.trim, 0.03);
    prism(q, y1, y1 + 0.35, cap, cap);
    F(q.map((c) => [c[0], y0, c[1]]), [0, -1, 0], cap);
  }
  function cornerBay(bd, cx, cz, r, a0, a1, n, y0, y1, f0) {
    const pts = [];
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); }
    const g = glassM(bd.bayFrame || WHITE, 1.05, bd.fh, f0, 0.55, 0.45, bd.trim);
    for (let i = 0; i < n; i++) vwall(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], y0, y0, y1, y1, g);
    const cap = plain(bd.trim, 0.03);
    prism([[cx, cz], ...pts], y1, y1 + 0.7, cap, cap);
  }
  function tower(bd, x0, z0, x1, z1, y0, y1, o = {}) {
    prism([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, wspec(bd, { top: y1, corn: o.corn ?? 0.7, base: null, belt: 0, sty: o.sty ?? sty({ win: 0 }), pitch: o.pitch, col: o.col }));
    const e = 0.18, cap = plain(o.cap || bd.trim, 0.03);
    prism([[x0 - e, z0 - e], [x1 + e, z0 - e], [x1 + e, z1 + e], [x0 - e, z1 + e]], y1 - (o.ch ?? 0.6), y1 + 0.05, cap, RF, cap);
    if (o.coll !== false) col.addBox((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, 0, { top: y1, bottom: y0, id: ID(bd.id) });
  }
  function drum(bd, x, z, r, y0, y1, n, o = {}) {
    const a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, La = n * 2 * r * Math.sin((a1 - a0) / (2 * n));
    const m = wspec(bd, { top: y1, corn: o.corn ?? 0.9, base: o.base ?? null, belt: 0, sty: o.sty ?? sty({ win: 6 }), pitch: (La - 0.81) / (o.k ?? n), col: o.col, trim: o.trim });
    cyl(x, z, r, y0, y1, n, m, o.top === false ? null : o.top || RF, a0, a1);
    col.addCircle(x, z, r, { top: y1, bottom: y0, id: ID(bd.id) }, 12);
  }
  // Ring of columns with an entablature and a flat roof (porches, colonnades).
  function colonnade(bd, cx, cz, r, a0, a1, n, y0, y1, cc, o = {}) {
    const mC = plain(cc, 0.05), mS = o.stone ? wspec(bd, { top: y1 + 1.0, corn: 1.0, base: null, belt: 0, sty: sty({ mt: 3, win: 0 }), col: cc, trim: cc }) : mC;
    for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / (n - 1); cyl(cx + Math.cos(a) * r, cz + Math.sin(a) * r, 0.3, y0 - 0.4, y1, 6, mC); }
    const m = 10, pts = [];
    for (let i = 0; i <= m; i++) { const a = a0 + ((a1 - a0) * i) / m; pts.push([cx + Math.cos(a) * (r + 0.45), cz + Math.sin(a) * (r + 0.45)]); }
    for (let i = 0; i < m; i++) vwall(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], y1, y1, y1 + 1.0, y1 + 1.0, mS);
    F([[cx, y1 + 1.0, cz], ...pts.map((p) => [p[0], y1 + 1.0, p[1]])], [0, 1, 0], o.roof || RF);
    F([[cx, y1, cz], ...pts.map((p) => [p[0], y1, p[1]])], [0, -1, 0], mC);
    if (o.platform) F([[cx, y0 + 0.45, cz], ...pts.map((p) => [p[0], y0 + 0.45, p[1]])], [0, 1, 0], plain(cc.clone().multiplyScalar(0.85), 0.06));
    clear([[cx, cz], ...pts]);
  }
  // Two-storey half-round porch of banded cream piers with a glazed third storey (Nelson-Shell entrances).
  function rotunda(bd, cx, cz, r, a0, y0) {
    const a1 = a0 + Math.PI, cc = bd.trim, id = ID(bd.id);
    const mP = wspec(bd, { top: y0 + 8.4, corn: 1.0, base: null, belt: 0, sty: sty({ mt: 3, win: 0 }), col: cc, trim: cc });
    for (let i = 0; i < 6; i++) {
      const a = a0 + 0.1 + ((a1 - a0 - 0.2) * i) / 5, px = cx + Math.cos(a) * r, pz = cz + Math.sin(a) * r;
      boxP(px - 0.38, pz - 0.38, px + 0.38, pz + 0.38, y0 - 0.6, y0 + 7.4, mP);
      col.addCircle(px, pz, 0.45, { top: y0 + 7.4, bottom: y0 - 1, id }, 6);
    }
    const ring = (rr, yA, yB, m) => cyl(cx, cz, rr, yA, yB, 10, m, null, a0, a1);
    const half = (rr, y, m, ny) => { const pts = []; for (let i = 0; i <= 10; i++) { const a = a0 + (Math.PI * i) / 10; pts.push([cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr]); } F([[cx, y, cz], ...pts], [0, ny, 0], m); return pts; };
    ring(r + 0.42, y0 + 3.5, y0 + 4.3, mP);
    ring(r + 0.42, y0 + 7.4, y0 + 8.4, mP);
    ring(r - 1.6, y0, y0 + 7.4, glassM(C('#3A3D40'), 1.4, 3.7, y0, 0.6));
    ring(r - 0.6, y0 + 8.4, y0 + 11.0, glassM(WHITE, 1.1, 2.6, y0 + 8.4, 0.6, 0.3, cc));
    ring(r + 0.3, y0 + 9.3, y0 + 9.42, plain(C('#3A3D40'), 0.02));
    half(r + 0.42, y0 + 8.4, plain(cc.clone().multiplyScalar(0.9), 0.04), 1);
    half(r + 0.42, y0 + 7.4, plain(cc, 0.04), -1);
    half(r - 0.3, y0 + 11.0, plain(cc, 0.03), 1);
    half(r - 0.3, y0 + 10.7, plain(cc, 0.03), -1);
    ring(r - 0.3, y0 + 10.7, y0 + 11.0, plain(cc, 0.03));
    const pts = half(r + 0.6, y0 + 0.05, plain(cc.clone().multiplyScalar(0.82), 0.06), 1);
    clear(pts.map((p) => [p[0], p[2]]));
  }
  // Curved sheet canopy over an entrance on the wall at (x, z) facing (nx, nz).
  function canopy(x, z, nx, nz, w, dp, y, cc, posts = true) {
    const tx = -nz, tz = nx, prof = [[0, 0.8], [dp * 0.45, 0.66], [dp * 0.8, 0.36], [dp, 0]];
    const m = plain(cc, 0.03, 0.15, 1);
    for (let i = 0; i < 3; i++) {
      const [b0, h0] = prof[i], [b1, h1] = prof[i + 1];
      F([[x - tx * w / 2 + nx * b0, y + h0, z - tz * w / 2 + nz * b0], [x + tx * w / 2 + nx * b0, y + h0, z + tz * w / 2 + nz * b0], [x + tx * w / 2 + nx * b1, y + h1, z + tz * w / 2 + nz * b1], [x - tx * w / 2 + nx * b1, y + h1, z - tz * w / 2 + nz * b1]], [nx, 1, nz], m);
    }
    if (posts) for (const sg of [-1, 1]) cyl(x + tx * sg * (w / 2 - 0.2) + nx * (dp - 0.2), z + tz * sg * (w / 2 - 0.2) + nz * (dp - 0.2), 0.1, y - 3.5, y, 6, plain(C('#3A3D40'), 0.02));
    clear([[x - tx * w / 2, z - tz * w / 2], [x + tx * w / 2, z + tz * w / 2], [x + tx * w / 2 + nx * dp, z + tz * w / 2 + nz * dp], [x - tx * w / 2 + nx * dp, z - tz * w / 2 + nz * dp]]);
  }

  // ---------------------------------------------------------------- one building
  function make(bd) {
    const b = byId.get(bd.id);
    if (!b) { ctx.report('campus_apts', new Error(`missing ${bd.id}`)); return; }
    use(bd.region);
    const st = ctx.terrain.ringStats(b.ring);
    bd.b = b; bd.ring = b.ring;
    bd.Y = bd.Y ?? (bd.Yd != null ? st.min + bd.Yd : st.median);
    bd.yb = st.min - 1.2;
    if (bd.custom) { bd.custom(bd); return; }
    if (bd.flat) {
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
      for (let i = 0; i < b.ring.length; i += 2) { x0 = Math.min(x0, b.ring[i]); x1 = Math.max(x1, b.ring[i]); z0 = Math.min(z0, b.ring[i + 1]); z1 = Math.max(z1, b.ring[i + 1]); }
      bd.parts = [P(x0, z0, x1, z1, bd.flat.E, bd.flat.E, 'flat', { pp: bd.flat.pp, mode: 'ring' })];
    }
    for (const pt of bd.parts) {
      const r = pt.r;
      if (pt.roof === 'flat') pt.pp = pt.pp ?? 0.8;
      else if (pt.roof === 'gable') { pt.ax = pt.ax || (r.hu >= r.hv ? 'u' : 'v'); pt.s = (pt.R - pt.E) / (pt.ax === 'u' ? r.hv : r.hu); }
      else if (pt.roof === 'hipf') pt.s = pt.s ?? 1.0;
      else pt.s = pt.s ?? (pt.R - pt.E) / Math.max(Math.min(r.hu, r.hv), 0.5);
    }
    ringWalls(bd);
    for (const [x0, z0, x1, z1] of bd.chords || []) {
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, pt = pick(bd, mx, mz);
      vwall(x0, z0, x1, z1, bd.yb, bd.yb, roofTop(bd, pt, x0, z0), roofTop(bd, pt, x1, z1), specFor(bd, pt, mx, mz));
    }
    partyWalls(bd);
    for (const pt of bd.parts) {
      if (pt.roof === 'flat') flatTop(bd, pt);
      else if (pt.roof === 'gable') gableRoof(bd, pt);
      else if (pt.roof !== 'none') hipRoof(bd, pt);
    }
    for (const g of bd.gables || []) xgable(bd, g[0], g[1], g[2], g[3], g[4], g[5]);
    for (const [x, z, nx, nz, o = {}] of bd.bays || []) bay(bd, x, z, nx, nz, bd.Y + (o.y0 ?? bd.f0), o.y1 != null ? bd.Y + o.y1 : bd.Y + bd.parts[0].E - bd.corn - 0.15, o);
    if (bd.fx) bd.fx(bd);
    // Collision: footprint up to the lowest eave, each taller part as a box, pitched roofs as 0.45 m terraces.
    const id = ID(bd.id), minTop = Math.min(...bd.parts.map((pt) => bd.Y + pt.E));
    col.addPolygon(b.ring, { holes: b.holes, top: minTop, bottom: bd.yb - 2, id });
    for (const pt of bd.parts) {
      const r = pt.r, yaw = Math.atan2(-r.uz, r.ux), top = bd.Y + pt.E;
      if (top > minTop + 0.2) col.addBox(r.cx, r.cz, r.hu, r.hv, yaw, { top, bottom: minTop - 0.5, id });
      if (pt.roof === 'flat' || pt.roof === 'none' || pt.R <= pt.E + 0.3) continue;
      const rh = pt.R - pt.E, N = Math.min(14, Math.max(2, Math.ceil(rh / 0.45)));
      for (let k = 1; k <= N; k++) {
        const inset = (rh * (k - 0.5)) / N / pt.s;
        let hu = r.hu - inset, hv = r.hv - inset;
        if (pt.roof === 'gable') { if (pt.ax === 'u') hu = r.hu; else hv = r.hv; }
        if (hu < 0.25 || hv < 0.25) break;
        col.addBox(r.cx, r.cz, hu, hv, yaw, { top: top + (rh * k) / N, bottom: top - 0.3, id });
      }
    }
  }

  // ================================================================ the buildings
  const naa = {
    region: 'naa', col: C('#A04F3A'), trim: C('#D6C7B1'), rm: roofM(C('#62676D'), SHINGLE), fh: 2.95, f0: 4.0, base: 4.0,
    pitch: 2.6, corn: 1.2, o: 0.45, slots: true, sty: sty({ win: 2, bwin: 2, pil: 1 }), gp: 1.5, gbay: true,
  };
  const BLD = [];
  // NAA North: the north wing stands on Nav (six storeys over its lid, two street gables), the NE flat block, the
  // 10-storey slab along the Connector with its square tower, and the stub into the courtyard.
  BLD.push({
    ...naa, id: 'r4041025', Y: 9.8,
    parts: [
      P(533.6, 396.0, 581.0, 413.6, 25.1, 30.0, 'hip', { f0: 6.2, base: 6.2, belt: 6.2 }),
      P(580.4, 398.8, 599.4, 414.0, 27.6, 27.6, 'flat', { f0: 6.2, base: 6.2, pp: 0.9, corn: 1.6, pri: 1 }),
      P(580.4, 414.0, 599.4, 496.3, 32.0, 37.0, 'hipf', { s: 1.0, belt: 3.25 }),
      P(559.1, 450.0, 583.0, 469.0, 25.9, 31.0, 'hip', { belt: 3.25 }),
    ],
    gables: [
      [553.7, 396.1, 562.7, 396.1, 'arch'], [567.2, 396.1, 575.9, 396.2, 'arch'], [551.5, 413.6, 560.5, 413.6, 'arch'],
      [581.0, 428.0, 581.0, 435.8, 'arch'], [580.75, 441.3, 580.75, 450.1, 'arch'], [580.4, 468.4, 580.4, 476.8, 'arch'],
      [580.4, 485.0, 580.4, 493.8, 'arch'], [598.3, 427.5, 598.3, 436.5, 'arch'], [598.2, 454.2, 598.2, 464.2, 'arch'],
      [598.3, 468.3, 598.3, 477.2, 'arch'],
      [565.6, 451.0, 573.6, 451.3, 'arch', { pt: 3 }], [564.0, 468.6, 572.0, 468.8, 'arch', { pt: 3 }], [559.3, 456.0, 559.3, 464.0, 'arch', { pt: 3 }],
    ],
    fx(bd) {
      const Y = bd.Y, eW = Y + 25.1;
      cornerBay(bd, 536.9, 400.0, 3.2, Math.PI, 1.5 * Math.PI, 3, 16.1, eW - 0.3, 16.0);
      tower(bd, 541.5, 400.6, 546.0, 405.1, eW - 1, Y + 31.5, { coll: false });
      tower(bd, 562.0, 400.6, 566.5, 405.1, eW - 1, Y + 31.5, { coll: false });
      tower(bd, 575.5, 449.8, 584.5, 458.8, Y + 24.0, Y + 36.6, { sty: sty({ win: 2, pil: 1 }), corn: 1.1, pitch: 3.0 });
      bay(bd, 590.5, 398.9, 0, -1, 16.2, Y + 26.0, { w: 3.4, dp: 0.45, ms: 1.1 });
      colonnade(bd, 559.1, 459.8, 7.0, 0.5 * Math.PI, 1.5 * Math.PI, 7, Y, Y + 4.4, BUFF, { platform: true });
      // Teal tent canopy north of the stub (z20 satellite, nb03_front).
      const gy = hAt(555.5, 435.5), cr = rectAA(550, 431, 561, 440);
      for (const [px, pz] of [[550.6, 431.6], [560.4, 431.6], [560.4, 439.4], [550.6, 439.4]]) cyl(px, pz, 0.14, gy - 0.3, gy + 3.3, 6, plain(WHITE, 0.02));
      hipRoof({ ...bd, Y: gy, rm: roofM(TEAL, SEAM), fasc: WHITE }, { r: cr, E: 3.3, R: 5.8, s: 2.5 / 4.5 });
      clear([[550, 431], [561, 431], [561, 440], [550, 440]]);
    },
  });
  BLD.push({
    ...naa, id: 'w43891014', Y: 3.5,
    parts: [P(581.7, 520.5, 600.2, 624.2, 41.0, 47.0, 'hipf', { s: 1.0, belt: 3.25 })],
    gables: [
      [581.8, 541.0, 581.8, 550.1, 'arch'], [581.9, 568.1, 581.9, 577.4, 'arch'], [582.0, 595.4, 582.0, 604.5, 'arch'],
      [599.6, 545.0, 599.7, 554.0, 'arch'], [599.8, 590.0, 599.9, 599.0, 'arch'],
      [586.5, 520.5, 594.5, 520.5, 'arch'], [588.4, 624.2, 595.8, 624.2, 'arch'],
    ],
    bays: [[581.85, 559.1, -1, 0], [581.95, 586.3, -1, 0], [582.3, 614.0, -1, 0], [599.7, 532.0, 1, 0], [599.8, 572.0, 1, 0], [599.95, 610.0, 1, 0]],
    fx(bd) {
      const y = bd.Y + 47.0, m = plain(C('#8A8D90'), 0.05);
      for (const [z0, z1] of [[540, 548], [566, 574], [595, 601]]) boxP(589.0, z0, 593.0, z1, y - 0.3, y + 2.2, m);
    },
  });
  BLD.push({
    ...naa, id: 'w43890921', Y: 5.9, col: BUFF, trim: C('#C9B89A'), rm: roofM(TEAL, SEAM), fasc: WHITE, sty: sty({ mt: 1, win: 2, bwin: 2 }),
    f0: 4.5, base: null, belt: 0, corn: 0.6, pitch: 4.5, slots: false, gbay: false,
    parts: [P(565.0, 496.5, 602.7, 521.5, 9.0, 14.0, 'gable', { ax: 'u' })],
    fx(bd) {
      // Curved teal eyebrow canopy over the courtyard entry.
      const y = bd.Y + 4.4, n = 8, pts = [];
      for (let i = 0; i <= n; i++) { const t = i / n; pts.push([565.0 - 3.0 * Math.sin(Math.PI * t), 502.0 + 14.0 * t]); }
      const m = plain(TEAL, 0.03);
      F([[565.2, y, 509.0], ...pts.map((p) => [p[0], y, p[1]])], [0, 1, 0], m);
      for (let i = 0; i < n; i++) vwall(pts[i + 1][0], pts[i + 1][1], pts[i][0], pts[i][1], y - 0.35, y - 0.35, y, y, m);
      clear([[565.2, 502], ...pts, [565.2, 516]]);
    },
  });
  BLD.push({
    ...naa, id: 'w43890968', Y: 0.6,
    parts: [
      P(500.7, 529.6, 519.1, 617.5, 26.0, 31.0, 'hipf', { s: 0.95, belt: 3.25 }),
      P(518.5, 602.2, 569.8, 620.0, 26.0, 31.0, 'hipf', { s: 0.95, belt: 3.25 }),
      P(501.4, 617.5, 515.7, 625.8, 20.0, 20.0, 'flat', { pp: 1.0, corn: 1.6, pri: 1 }),
      // Brick tower behind the SW pavilion: steep N-S gable one floor over the eave (nb_naa_birdseye).
      P(503.0, 604.0, 517.0, 617.5, 30.0, 37.0, 'gable', { ax: 'v', pri: 1 }),
    ],
    gables: [
      [500.9, 532.7, 500.9, 541.9, 'arch'], [501.5, 563.0, 501.5, 572.1, 'arch'], [500.75, 603.9, 500.7, 613.0, 'arch'],
      [518.6, 549.4, 518.6, 558.5, 'arch'], [518.3, 567.5, 518.3, 576.5, 'lou'],
      [527.2, 602.2, 536.0, 602.5, 'arch'], [540.8, 602.3, 550.0, 602.3, 'arch'], [540.8, 620.0, 550.0, 620.0, 'arch'], [569.5, 607.0, 569.6, 615.5, 'arch'],
      [504.0, 617.5, 516.0, 617.5, 'arch', { pk: 37.0, bay: false }],
    ],
  });
  BLD.push({
    id: 'w43891100', region: 'naa', Y: 0.3, col: C('#B9B4A8'), trim: C('#C8C2B4'), fh: 3.5, f0: 3.5, base: null, pitch: 7.5, corn: 1.0,
    sty: sty({ mt: 2, win: 7 }), rf: roofM(C('#A8A49C'), FLATR), flat: { E: 3.5, pp: 1.0 },
  });
  BLD.push({
    ...naa, id: 'w43890894', Y: 7.5, corn: 1.0, belt: 3.0, sty: sty({ win: 2, bwin: 2, garden: 1, pil: 1 }), gbay: [4.0 + 2.95, 4.0 + 3 * 2.95],
    parts: [P(498.8, 412.8, 518.1, 488.9, 16.8, 22.5, 'hip')],
    gables: [
      [503.5, 413.2, 511.5, 412.9, 'lou'], [499.9, 432.5, 499.9, 441.7, 'arch'], [499.9, 446.2, 499.9, 455.3, 'arch'],
      [500.5, 469.0, 500.5, 476.4, 'arch'], [517.6, 432.6, 517.6, 441.7, 'lou'], [517.3, 458.0, 517.3, 466.0, 'lou'],
    ],
    zones: [[498.5, 462.9, 499.95, 465.9, { glass: true, frame: WHITE }], [498.5, 479.5, 499.95, 482.5, { glass: true, frame: WHITE }]],
    fx(bd) {
      const Y = bd.Y;
      cornerBay(bd, 501.9, 415.9, 3.0, Math.PI, 1.5 * Math.PI, 3, Y + 0.6, Y + 16.5, Y + 4.0);
      tower(bd, 506.5, 447.5, 511.5, 452.5, Y + 15.6, Y + 24.0);
      boxP(508.6, 449.6, 509.4, 450.4, Y + 24.0, Y + 26.4, plain(C('#3A3D40'), 0.03));
    },
  });
  BLD.push({
    id: 'w43890922', region: 'naa', custom(bd) {
      const r = rectL(523.1, 489.6, 529.3, 493.1, 7.1), gy = hAt(r.cx, r.cz), mB = wspec({ ...naa, Y: gy, fh: 3, f0: 3 }, { top: gy + 3.6, corn: 0.4, base: null, belt: 0, sty: sty({ win: 0 }) });
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const [x, z] = rc(r, a * (r.hu - 0.45), b * (r.hv - 0.45));
        prism([rc(r, a * (r.hu - 0.45) - 0.35, b * (r.hv - 0.45) - 0.35), rc(r, a * (r.hu - 0.45) + 0.35, b * (r.hv - 0.45) - 0.35), rc(r, a * (r.hu - 0.45) + 0.35, b * (r.hv - 0.45) + 0.35), rc(r, a * (r.hu - 0.45) - 0.35, b * (r.hv - 0.45) + 0.35)], gy - 1.5, gy + 3.6, mB);
        col.addCircle(x, z, 0.45, { top: gy + 3.6, bottom: gy - 2, id: ID(bd.id), walkable: false }, 6);
      }
      hipRoof({ Y: gy, rm: roofM(TEAL, SEAM), trim: WHITE, o: 0.6 }, { r, E: 3.6, R: 7.6, s: 4.0 / 3.55 });
    },
  });

  // ---------------------------------------------------------------- Eighth Street (slate-look hips, dark bands)
  const esa = {
    region: 'west', col: C('#A65A42'), trim: C('#D3C7B4'), rm: roofM(C('#6E6A63'), SLATE), fh: 3.1, f0: 3.3, base: null,
    pitch: 2.4, corn: 0.8, sty: sty({ win: 2, band: 1, garden: 1 }), gp: 1.6, Yd: 3.0, gbay: [0.4, 12.4],
    bayO: { flat: true, dp: 0.3, w: 3.2, ms: 1.05, frame: C('#D3C7B4'), panel: C('#D3C7B4'), spd: 0.9 },
  };
  const H8 = (o = {}) => ({ s: 1.15, ...o });
  BLD.push({
    ...esa, id: 'w42822497',
    parts: [P(-699.0, -641.5, -646.0, -627.0, 13.5, 19.5, 'hipf', H8()), P(-662.0, -634.25, -646.0, -574.5, 13.5, 19.5, 'hipf', H8()), P(-699.0, -634.25, -683.5, -604.0, 13.5, 19.5, 'hipf', H8())],
    gables: [
      [-697.0, -641.3, -690.0, -641.3, 'lou'], [-655.0, -641.3, -647.0, -641.3, 'lou'], [-646.3, -611.5, -646.3, -603.5, 'lou'],
      [-646.3, -592.0, -646.3, -584.0, 'lou'], [-661.0, -574.6, -648.0, -574.6, 'lou'], [-661.6, -598.0, -661.6, -588.0, 'ocu'], [-683.6, -622.0, -683.6, -612.0, 'ocu'],
    ],
  });
  BLD.push({
    ...esa, id: 'w42822878',
    parts: [P(-750.0, -578.5, -683.5, -563.8, 13.5, 19.5, 'hipf', H8()), P(-699.0, -589.0, -683.5, -571.15, 13.5, 19.5, 'hipf', H8()), P(-751.0, -601.2, -735.5, -571.15, 13.5, 19.5, 'hipf', H8()), P(-760.5, -601.2, -743.0, -586.0, 13.5, 19.5, 'hipf', H8())],
    gables: [[-749.0, -563.9, -741.0, -563.9, 'lou'], [-725.0, -563.6, -717.0, -563.6, 'lou'], [-692.0, -564.2, -684.5, -564.2, 'lou'], [-725.0, -578.7, -713.0, -578.7, 'ocu'], [-759.8, -600.0, -759.8, -592.0, 'lou']],
  });
  BLD.push({
    ...esa, id: 'w42822023',
    parts: [P(-799.6, -641.6, -731.5, -627.0, 13.5, 19.5, 'hipf', H8()), P(-745.0, -634.3, -722.3, -616.0, 13.5, 19.5, 'hipf', H8()), P(-799.6, -634.3, -784.0, -583.0, 13.5, 19.5, 'hipf', H8()), P(-799.6, -583.0, -784.0, -574.8, 14.5, 20.5, 'hipf', H8({ pri: 1 }))],
    gables: [
      [-781.0, -627.0, -773.0, -627.0, 'plq', { pk: 18.0, bay: false }], [-769.0, -627.0, -761.0, -627.0, 'plq', { pk: 19.0, bay: false }], [-757.0, -627.0, -749.0, -627.0, 'plq', { pk: 18.0, bay: false }],
      [-798.6, -615.0, -798.6, -607.0, 'lou'], [-798.6, -600.0, -798.6, -592.0, 'lou'], [-797.0, -574.6, -787.0, -574.6, 'ocu'], [-799.3, -582.5, -799.3, -576.0, 'lou'],
      [-781.0, -640.8, -773.0, -640.8, 'lou'], [-760.0, -640.8, -752.0, -640.8, 'lou'],
    ],
  });
  // ---------------------------------------------------------------- Woodruff (1984): flat, ribbon windows, dark stairs
  const wdf = { region: 'west', col: C('#A3533A'), trim: C('#B9B4A8'), fh: 3.1, f0: 3.6, base: 0.9, pitch: 4.4, corn: 0.3, sty: sty({ win: 3, fr: 1 }), rf: roofM(C('#8E8C88'), FLATR), flat: { E: 17.0, pp: 0.8 } };
  const stairT = (bd, x0, z0, x1, z1) => {
    const y1 = bd.Y + 16.6;
    prism([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], bd.yb, y1, glassM(C('#3A332C'), 1.2, bd.fh, bd.Y + bd.f0, 0.7, 0, C('#3A332C'), 0.55));
    boxP(x0 - 0.15, z0 - 0.15, x1 + 0.15, z1 + 0.15, y1, bd.Y + 17.8, wspec(bd, { top: bd.Y + 17.8, corn: 0.3, base: null, belt: 0, sty: sty({ win: 0 }) }), RF);
    col.addBox((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, 0, { top: bd.Y + 17.8, bottom: bd.yb, id: ID(bd.id) });
  };
  BLD.push({ ...wdf, id: 'w178717766', fx(bd) { stairT(bd, -860.5, -514.2, -855.5, -509.8); stairT(bd, -832.2, -520.5, -827.6, -515.5); } });
  // Covered link along Curran St (w269845786, a 3.4 x 57 m strip, identity inferred from h_wdn_1): curved silver roof on
  // a concrete edge beam and round columns, tied back to the facades. It also covers the North entrance.
  BLD.push({
    id: 'w269845786', region: 'west', custom(bd) {
      const x0 = -827.5, x1 = -822.9, za = -519.8, zb = -463.1, y = bd.Y + 4.2, con = plain(C('#B9B4A8'), 0.05), id = ID(bd.id);
      const face = (z) => (z < -505 ? -828.8 : z < -498.6 ? -832.2 : z < -485.3 ? null : z < -478.9 ? -832.1 : z < -469.2 ? -828.8 : -832.2);
      canopy(x0, (za + zb) / 2, 1, 0, zb - za, x1 - x0, y, C('#C4C8CA'), false);
      boxP(x1 - 0.5, za, x1, zb, y - 0.7, y, con);
      for (let i = 0; i < 9; i++) {
        const z = za + 0.3 + ((zb - za - 0.6) * i) / 8, fz = face(z);
        cyl(x1 - 0.25, z, 0.26, bd.yb, y - 0.7, 8, con);
        col.addCircle(x1 - 0.25, z, 0.3, { top: y, bottom: bd.yb, id, walkable: false }, 6);
        if (fz != null) boxP(fz, z - 0.2, x1 - 0.5, z + 0.2, y - 0.5, y, con);
      }
    },
  });
  BLD.push({ ...wdf, id: 'w178717765', fx(bd) { stairT(bd, -860.5, -473.2, -855.5, -468.8); stairT(bd, -832.2, -476.5, -827.6, -471.5); canopy(-823.9, -457.0, 1, 0, 5.0, 3.2, bd.Y + 3.4, C('#C4C8CA')); } });
  // ---------------------------------------------------------------- Nelson-Shell (gabled C, two banded cream porches)
  const CREAM_N = C('#E0D0BB');
  BLD.push({
    id: 'w42872564', region: 'west', Y: 15.4, col: C('#9E5440'), trim: CREAM_N, rm: roofM(C('#6A655E'), SLATE), fh: 3.1, f0: 3.3, base: null,
    pitch: 2.6, corn: 0.8, sty: sty({ win: 2, band: 1, garden: 1, quoin: 1 }), gp: 1.5, endOrn: 'plq', gbay: [0.4, 12.5],
    bayO: { dp: 0.6, w: 2.6, ms: 0, frame: CREAM_N, panel: CREAM_N, spd: 1.1 },
    parts: [
      P(-793.05, -428.5, -694.8, -412.9, 13.5, 19.5, 'gable', { ax: 'u' }), P(-802.1, -429.5, -785.1, -338.5, 13.5, 19.5, 'gable', { ax: 'v' }),
      P(-793.05, -355.0, -742.0, -338.0, 13.5, 19.5, 'gable', { ax: 'u' }), P(-712.2, -420.25, -694.8, -387.0, 13.5, 19.5, 'gable', { ax: 'v' }),
      P(-755.0, -432.0, -747.0, -426.0, 7.0, 9.5, 'hip', { pri: 1, col: CREAM_N, sty: sty({ mt: 3, win: 2 }) }),
    ],
    gables: [
      [-778.0, -427.3, -770.0, -427.3, 'plq'], [-733.0, -426.2, -725.0, -426.2, 'plq'], [-714.0, -425.3, -706.0, -425.3, 'plq'],
      [-768.0, -413.0, -760.0, -413.0, 'plq'], [-784.2, -372.0, -784.2, -364.0, 'plq'], [-770.0, -354.2, -762.0, -354.2, 'plq'], [-799.0, -400.0, -799.0, -392.0, 'plq'],
      [-756.0, -413.0, -744.0, -413.0, 'ball', { pk: 19.0, bay: false }], [-785.2, -390.5, -785.2, -378.5, 'ball', { pk: 19.0, bay: false }],
    ],
    zones: [[-755.4, -413.0, -744.7, -407.6, { skip: true }], [-785.0, -389.6, -778.5, -379.5, { skip: true }]],
    chords: [[-744.9, -412.8, -755.2, -413.1], [-785.1, -389.7, -785.5, -379.4]],
    fx(bd) {
      rotunda(bd, -750.0, -412.9, 4.9, 0, hAt(-750, -408) + 0.4);
      rotunda(bd, -785.3, -384.5, 5.2, -0.5 * Math.PI, hAt(-780, -384.5) + 0.4);
    },
  });
  // ---------------------------------------------------------------- Maulding (dark base, quoins, striped vent tower)
  const STK = { bay: [3.3, 12.4], bayO: { flat: true, dp: 0.35, w: 3.4, ms: 1.1, frame: C('#E3D9C7'), panel: C('#E3D9C7'), spd: 0.9 } };
  const mz = { region: 'west', col: C('#A65640'), trim: C('#E3D9C7'), rm: roofM(C('#5A5C60'), SHINGLE), fh: 3.1, base: 0.9, corn: 0.8, gp: 1.5 };
  BLD.push({
    ...mz, id: 'w42872533', Y: 19.6, f0: 3.3, base: 3.3, pitch: 2.6, sty: sty({ win: 2, band: 6, quoin: 1, garden: 1, bdark: 1 }), endOrn: 'ball',
    parts: [P(-787.8, -299.4, -769.4, -213.8, 13.4, 18.4, 'gable', { ax: 'v' }), P(-778.6, -299.4, -743.7, -283.2, 13.4, 18.4, 'gable', { ax: 'u' }), P(-778.6, -229.9, -731.4, -213.8, 13.4, 18.4, 'gable', { ax: 'u' })],
    gables: [[-787.0, -282.0, -787.0, -274.0, 'lou+ball', STK], [-787.0, -244.0, -787.0, -236.0, 'lou+ball', STK], [-765.0, -283.4, -757.0, -283.4, 'plq', STK], [-760.0, -230.0, -752.0, -230.0, 'plq', STK]],
    fx(bd) { tower(bd, -788.0, -260.5, -783.0, -253.5, bd.Y - 1, bd.Y + 23.4, { sty: sty({ win: 0, band: 7, quoin: 1 }), corn: 1.2 }); },
  });
  BLD.push({
    ...mz, id: 'w42825900', Y: 12.8, f0: 3.4, base: 3.4, pitch: 2.8, sty: sty({ win: 2, band: 6, quoin: 1, bdark: 1 }),
    parts: [P(-724.8, -335.9, -657.5, -318.7, 13.5, 19.0, 'gable', { ax: 'u' }), P(-725.8, -327.3, -710.2, -294.7, 13.5, 19.0, 'gable', { ax: 'v' }), P(-674.3, -327.3, -658.3, -293.9, 13.5, 19.0, 'gable', { ax: 'v' })],
    gables: [[-695.0, -335.2, -685.0, -335.2, 'ocu+ball', { pk: 19.0, bay: [0.2, 12.6], bayO: { ...STK.bayO, w: 4.6, dp: 0.6 } }], [-712.0, -318.8, -704.0, -318.8, 'plq'], [-680.0, -318.8, -672.0, -318.8, 'plq']],
  });
  // ---------------------------------------------------------------- Center Street (turrets, buff bands) and Crecine
  const BUFF_CS = C('#CDB592');
  const cs = { region: 'hemp', col: C('#7E3A35'), trim: BUFF_CS, rm: roofM(C('#5A5D62'), SHINGLE), fh: 3.1, f0: 3.5, base: null, pitch: 3.0, corn: 2.6, sty: sty({ win: 2, band: 2 }), gp: 1.4, o: -0.3 };
  // Half-round brick turret with a buff attic band and a flat top, standing on the wall line (a0: start angle).
  const turret = (bd, x, z, a0, E, r = 2.3) => drum(bd, x, z, r, bd.yb, bd.Y + E + 1.4, 8, {
    a0, a1: a0 + Math.PI, k: 1, corn: 3.1, sty: sty({ win: 1, band: 2, garden: bd.sty >= 8192 ? 1 : 0 }), top: plain(BUFF_CS, 0.04),
  });
  BLD.push({
    ...cs, id: 'w43330545', Y: 2.3, parts: [P(-503.5, -632.6, -430.5, -618.6, 17.0, 20.5, 'hip', { par: 0.9 })],
    fx(bd) {
      for (const x of [-491, -476, -461.5, -441.5]) turret(bd, x, -632.6, Math.PI, 17.0);
      for (const x of [-491.5, -476.5, -461.5, -442.5]) turret(bd, x, -618.6, 0, 17.0);
      const y1 = bd.Y + 20.6;
      tower(bd, -456.0, -621.5, -448.0, -614.0, bd.yb, y1, { sty: bd.sty, corn: 4.4, pitch: 3.0, cap: BUFF_CS });
      const m = plain(BUFF_CS, 0.04);
      boxP(-456.2, -621.7, -455.2, -614.0, y1, y1 + 3.2, m, m);
      boxP(-448.8, -621.7, -447.8, -614.0, y1, y1 + 3.2, m, m);
      boxP(-456.2, -621.7, -447.8, -620.7, y1, y1 + 3.2, m, m);
      boxP(-456.2, -614.9, -447.8, -614.0, y1 + 2.4, y1 + 3.2, m, m);
    },
  });
  BLD.push({
    ...cs, id: 'w43330596', Y: -1.8, f0: 3.3, sty: sty({ win: 2, band: 2, garden: 1 }),
    parts: [P(-457.5, -576.5, -356.0, -561.5, 13.5, 17.0, 'hip', { par: 0.9 })],
    fx(bd) {
      for (const x of [-447, -432.5, -412, -396, -381, -366.5]) turret(bd, x, -576.5, Math.PI, 13.5);
      for (const x of [-446, -431, -411, -396, -381, -366]) turret(bd, x, -561.5, 0, 13.5);
      turret(bd, -457.5, -569.0, 0.5 * Math.PI, 13.5, 1.6);
      drum(bd, -357.5, -568.6, 4.2, bd.yb, bd.Y + 15.0, 10, { a0: -0.5 * Math.PI, a1: 0.5 * Math.PI, k: 3, corn: 3.1, sty: sty({ win: 1, band: 2, garden: 1 }), top: plain(BUFF_CS, 0.04) });
    },
  });
  BLD.push({
    id: 'w43330499', region: 'hemp', Y: 1.1, col: C('#B35D41'), trim: C('#D8CBB5'), rm: roofM(C('#A9B8B2'), SEAM), fasc: C('#A9B8B2'), fh: 3.1, f0: 3.5, base: null,
    pitch: 3.3, corn: 1.0, sty: sty({ win: 1 }), gp: 1.2,
    parts: [P(-619.6, -582.4, -541.0, -564.0, 17.0, 20.5, 'hip'), PL(-572.5, -633.1, -536.3, -585.2, 17.5, 17.0, 20.5, 'hip')],
    fx(bd) {
      const Y = bd.Y;
      drum(bd, -540.0, -578.0, 6.0, bd.yb, Y + 18.2, 18, { corn: 1.0, k: 9 });
      drum(bd, -540.0, -578.0, 3.6, Y + 18.0, Y + 21.4, 12, { corn: 0.5, sty: sty({ win: 2 }), k: 7, top: false });
      const sau = roofM(C('#A9B8B2'), SEAM);
      cone(-540.0, -578.0, 4.8, Y + 21.3, Y + 22.3, 14, sau);
      cyl(-540.0, -578.0, 4.8, Y + 21.1, Y + 21.3, 14, plain(C('#B7C4BE'), 0.02));
      boxP(-540.1, -578.1, -539.9, -577.9, Y + 22.2, Y + 27.5, plain(C('#3A3D40'), 0.02));
    },
  });
  // ---------------------------------------------------------------- Graduate Living Center (front gables, drum)
  BLD.push({
    id: 'w42795626', region: 'north', Y: -8.6, col: C('#B37148'), trim: C('#E2D8C4'), rm: roofM(C('#4E5258'), SHINGLE), fh: 3.05, f0: 3.5, base: null,
    pitch: 3.2, corn: 1.25, sty: sty({ win: 1, fr: 2, bwin: 2 }), gp: 1.6, gbay: true, bayFrame: C('#4A3A30'), bayPanel: C('#D8C4A4'), bayCap: C('#E2D8C4'), bayW: 2.8,
    parts: [P(23.7, -792.3, 95.0, -778.4, 20.0, 25.5, 'hip'), P(80.4, -850.0, 95.0, -778.4, 20.0, 25.5, 'hip')],
    gables: [
      ...[[25, 35], [41, 51], [54, 64], [67, 77], [81, 90]].map(([a, b]) => [a, -775.0, b, -775.0, 'ocu', { pk: 25.0 }]),
      [25.0, -795.0, 35.0, -795.0, 'ocu', { pk: 25.0 }],
      ...[[-792, -783], [-806, -796], [-819, -809], [-832, -822]].map(([a, b]) => [98.0, a, 98.0, b, 'ocu', { pk: 25.0 }]),
      [95.0, -848.0, 95.0, -838.0, 'ocu', { pk: 25.0 }],
    ],
    fx(bd) {
      const Y = bd.Y;
      drum(bd, 92.5, -780.5, 5.2, bd.yb, Y + 23.0, 16, { col: C('#D9B98F'), sty: sty({ win: 6, band: 4, fr: 2 }), corn: 1.6, k: 14 });
      cyl(92.5, -780.5, 5.45, Y + 20.4, Y + 21.1, 16, plain(C('#E2D8C4'), 0.03), plain(C('#E2D8C4'), 0.03));
    },
  });
  // ---------------------------------------------------------------- Tenth and Home (2005, flat roofs, flying canopies)
  const th = { region: 'north', col: C('#8A4034'), trim: C('#C9C0AE'), fh: 3.05, f0: 3.6, base: null, pitch: 3.0, corn: 1.2, sty: sty({ win: 4, fr: 3, band: 3 }), rf: roofM(C('#8E8C88'), FLATR) };
  const flyer = (bd, x0, z0, x1, z1, y) => {
    const m = plain(C('#E8EAEA'), 0.02);
    boxP(x0, z0, x1, z1, y, y + 0.3, m, m, m);
    for (const [px, pz] of [[x0 + 0.5, z0 + 0.5], [x1 - 0.5, z0 + 0.5], [x1 - 0.5, z1 - 0.5], [x0 + 0.5, z1 - 0.5]]) cyl(px, pz, 0.08, y - 1.6, y, 6, plain(C('#C9CCCF'), 0.02));
  };
  BLD.push({
    ...th, id: 'w42727160', Y: -10.9, flat: { E: 22.4, pp: 0.8 },
    zones: [[121.5, -787.0, 126.0, -774.0, { glass: true }], [236.5, -788.0, 241.0, -774.0, { glass: true }]],
    fx(bd) { flyer(bd, 120.7, -788.0, 126.8, -773.2, bd.Y + 23.6); flyer(bd, 235.7, -789.0, 241.8, -773.2, bd.Y + 23.6); },
  });
  BLD.push({ ...th, id: 'w42726928', Y: -12.3, flat: { E: 22.4, pp: 0.8 } });
  BLD.push({ ...th, id: 'w42726877', Y: -15.2, flat: { E: 19.35, pp: 0.8 } });
  BLD.push({ ...th, id: 'w42727187', Y: -12.6, flat: { E: 13.15, pp: 0.8 }, zones: [[163.0, -872.0, 171.0, -862.0, { glass: true }]], fx(bd) { flyer(bd, 161.5, -873.5, 172.5, -860.5, bd.Y + 14.9); } });
  BLD.push({ ...th, id: 'w42796148', Y: -8.3, flat: { E: 13.15, pp: 0.8 } });
  BLD.push({ ...th, id: 'w42795946', Y: -5.3, flat: { E: 13.15, pp: 0.8 } });
  BLD.push({ ...th, id: 'w42795190', Y: -4.4, flat: { E: 13.15, pp: 0.8 } });
  // ---------------------------------------------------------------- Fourth Street houses (front gables, louvered vents)
  const fs = { region: 'fourth', col: C('#A85A41'), trim: C('#F2F2EE'), rm: roofM(C('#7E7E7C'), SHINGLE), fh: 3.0, f0: 3.2, base: null, pitch: 2.6, corn: 0.5, sty: sty({ win: 2, band: 5 }), o: 0.4, endOrn: 'vent' };
  BLD.push({ ...fs, id: 'r3249305', Y: -0.2, parts: [P(512.4, -80.9, 521.0, -63.0, 9.8, 14.0, 'gable', { ax: 'v' }), P(541.0, -80.9, 549.8, -63.0, 9.8, 14.0, 'gable', { ax: 'v' }), P(516.7, -73.5, 545.4, -64.0, 9.8, 12.8, 'gable', { ax: 'u' })] });
  BLD.push({ ...fs, id: 'w42706775', Y: -0.3, parts: [P(512.3, -30.1, 521.0, -11.8, 9.8, 14.0, 'gable', { ax: 'v' }), P(541.0, -29.5, 550.8, -11.5, 9.8, 14.0, 'gable', { ax: 'v' }), P(516.65, -28.0, 545.9, -19.0, 9.8, 12.8, 'gable', { ax: 'u' })] });

  for (const bd of BLD) run(bd.id, () => make(bd));

  // ---------------------------------------------------------------- material and meshes
  const lv = (h) => L.linV(h);
  const mat = L.litMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    vertexPars: 'attribute vec4 aK; attribute vec4 aW; attribute vec4 aB; attribute vec3 aT; varying vec4 vK; varying vec4 vW; varying vec4 vB; varying vec3 vT;',
    vertexMain: 'vK = aK; vW = aW; vB = aB; vT = aT;',
    fragmentPars: FRAG_PARS,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uMortar: { value: lv('#C9C0B0') }, uGlass: { value: lv('#3E4F5C') }, uWarm: { value: new THREE.Vector3(1.0, 0.7, 0.4) }, uVoid: { value: lv('#2B2D30') },
      uFr0: { value: lv('#EEEEEA') }, uFr1: { value: lv('#3A332C') }, uFr2: { value: lv('#4A3A30') }, uFr3: { value: lv('#8E9599') },
      uBd1: { value: lv('#4A3F45') }, uBd2: { value: lv('#C9AE8A') }, uBd3: { value: lv('#C9C0AE') }, uBd4: { value: lv('#A65E3C') },
      uBd5: { value: lv('#5E3A30') }, uBd6: { value: lv('#8A8580') }, uBd7: { value: lv('#E3D9C7') },
    },
  });
  const group = new THREE.Group();
  group.name = 'campus_apts';
  for (const [name, B] of regions) {
    const g = B.build(THREE);
    if (!g) continue;
    const mesh = new THREE.Mesh(g, mat);
    mesh.name = `campus_apts:${name}`;
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
  }
  ctx.castShadow(group, L.depthMaterial({ side: THREE.DoubleSide }));
  return group;
}

// ------------------------------------------------------------------ merged geometry builder
// face(pts, hint, spec, us, L): convex planar polygon (fan), wound to agree with the hint normal. WALL and GLASS faces
// get a u along the face (explicit per vertex, or measured from the face's left edge) and the face width L.
function builder() {
  const Pp = [], N = [], Cl = [], K = [], W = [], Bb = [], T = [], I = [];
  let nv = 0;
  const same = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1e-4;
  return {
    face(pts, h, m, us, Lw) {
      const idx = [];
      for (let i = 0; i < pts.length; i++) if (!idx.length || !same(pts[idx[idx.length - 1]], pts[i])) idx.push(i);
      if (idx.length > 2 && same(pts[idx[0]], pts[idx[idx.length - 1]])) idx.pop();
      if (idx.length < 3) return;
      let nx = 0, ny = 0, nz = 0;
      for (let j = 0; j < idx.length; j++) {
        const p = pts[idx[j]], q = pts[idx[(j + 1) % idx.length]];
        nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
      }
      const len = Math.hypot(nx, ny, nz);
      if (len < 1e-8) return;
      const flip = nx * h[0] + ny * h[1] + nz * h[2] < 0, s = (flip ? -1 : 1) / len;
      nx *= s; ny *= s; nz *= s;
      const k = m.k, kind = k[0];
      let uu = null, Lf = 0;
      if (kind !== WALL && kind !== GLASS) { /* plain and roof faces keep their own parameters */ }
      else if (us) { uu = idx.map((i) => us[i]); Lf = Lw; }
      else {
        let tx = nz, tz = -nx;
        const tl = Math.hypot(tx, tz);
        if (tl < 0.3) { tx = 1; tz = 0; } else { tx /= tl; tz /= tl; }
        uu = idx.map((i) => pts[i][0] * tx + pts[i][2] * tz);
        const mn = Math.min(...uu);
        uu = uu.map((v) => v - mn);
        Lf = Math.max(...uu);
      }
      const b = nv, c = m.c, t = m.t || c, w = m.w, bb = m.b;
      for (let j = 0; j < idx.length; j++) {
        const p = pts[idx[j]];
        Pp.push(p[0], p[1], p[2]); N.push(nx, ny, nz); Cl.push(c.r, c.g, c.b); T.push(t.r, t.g, t.b);
        K.push(kind, uu ? uu[j] : k[1], uu ? Lf : k[2], k[3]);
        W.push(w[0], w[1], w[2], w[3]); Bb.push(bb[0], bb[1], bb[2], bb[3]);
        nv++;
      }
      for (let j = 1; j < idx.length - 1; j++) if (flip) I.push(b, b + j + 1, b + j); else I.push(b, b + j, b + j + 1);
    },
    build(THREE) {
      if (!nv) return null;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3));
      g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4));
      g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 4));
      g.setAttribute('aB', new THREE.Float32BufferAttribute(Bb, 4));
      g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 3));
      g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
      g.computeBoundingSphere();
      return g;
    },
  };
}

// ------------------------------------------------------------------ shaders
// vK.x kind. PLAIN: y mottling, z glow mix (0 warm, 1 own colour; -1 louvre stripes), w night glow.
// WALL: y u, z face width, w style bits; vW = floor-0 y, floor height, cornice bottom y (no windows above), bay pitch;
// vB = base-zone top y, belt y (0 none), cornice top y, ground-storey height; vT = trim (cast stone) colour.
// ROOF: y 0 shingle, 1 slate, 2 standing seam, 3 flat. GLASS: y u, z width, colour = frame; vW = mullion spacing,
// floor height, floor-0 y, lit fraction; vB.x spandrel height, vB.y glass tint; vT spandrel colour.
const COMMON = /* glsl */ `
varying vec4 vK;
varying vec4 vW;
varying vec4 vB;
varying vec3 vT;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float gridD(float x, float s) { float f = fract(x / s); return min(f, 1.0 - f) * s; }
`;

const FRAG_PARS = /* glsl */ `${COMMON}
uniform vec3 uMortar, uGlass, uWarm, uVoid, uFr0, uFr1, uFr2, uFr3, uBd1, uBd2, uBd3, uBd4, uBd5, uBd6, uBd7;
vec3 frameC(float i) { return i < 0.5 ? uFr0 : i < 1.5 ? uFr1 : i < 2.5 ? uFr2 : uFr3; }
vec3 bandC(float i) { return i < 1.5 ? uBd1 : i < 2.5 ? uBd2 : i < 3.5 ? uBd3 : i < 4.5 ? uBd4 : i < 5.5 ? uBd5 : i < 6.5 ? uBd6 : uBd7; }
vec3 brick(vec2 q, vec3 base, float au, float ay) {
  float c = q.y / 0.0677, row = floor(c);
  float bu = q.x / 0.203 + 0.5 * mod(row, 2.0);
  float fineB = clamp(0.3 / max(fwidth(c), 1e-4) - 0.2, 0.0, 1.0);
  vec3 br = base * (0.92 + 0.14 * vnoise(q * 0.35));
  vec3 brD = br * (0.82 + 0.34 * hash2(vec2(floor(bu), row)));
  float joint = max(thin(gridD(c, 1.0) * 0.0677, 0.006, ay), thin(gridD(bu, 1.0) * 0.203, 0.006, au));
  return mix(mix(br, uMortar, 0.07), mix(brD, uMortar, joint), fineB);
}
`;

const FRAG_MAIN = /* glsl */ `
float kind = floor(vK.x + 0.5);
vec3 P = vWorld;
float ay = max(fwidth(P.y), 1e-4);
vec3 base = vColor;
if (kind < 0.5) {
  float m = vnoise(P.xz * 2.1 + P.y * 1.7);
  albedo = base * (1.0 + vK.y * (2.0 * m - 1.0));
  if (vK.z < -0.5) albedo *= 1.0 - 0.55 * thin(gridD(P.y, 0.14), 0.035, ay);
  if (vK.w > 0.0) emissive += mix(uWarm, base, clamp(vK.z, 0.0, 1.0)) * vK.w * uNight;
} else if (kind < 1.5) {
  // ---------------- walls: brick / block / render / cast stone, base, bands, belt, cornice, quoins, windows
  float s = floor(vK.w + 0.5);
  float mt = mod(s, 4.0), win = mod(floor(s / 4.0), 8.0), fr = mod(floor(s / 32.0), 4.0), bd = mod(floor(s / 128.0), 8.0);
  float quo = mod(floor(s / 1024.0), 2.0), bw = mod(floor(s / 2048.0), 4.0), gard = mod(floor(s / 8192.0), 2.0), bdk = mod(floor(s / 16384.0), 2.0), pil = floor(s / 32768.0);
  float u = vK.y, Lw = vK.z, au = max(fwidth(u), 1e-4), aa = max(au, ay);
  float fh = vW.y, pitch = max(vW.w, 1.0), f0 = vB.w;
  float y = P.y - vW.x;
  vec2 q = vec2(u, P.y);
  vec3 tr = vT;
  vec3 wc;
  if (mt < 0.5) wc = brick(q, base, au, ay);
  else if (mt < 1.5) {
    float r = floor(P.y / 0.2), cu = u / 0.4 + 0.5 * mod(r, 2.0);
    wc = base * (0.9 + 0.18 * hash2(vec2(floor(cu), r))) * (1.0 - 0.22 * max(thin(gridD(P.y, 0.2), 0.008, ay), thin(gridD(cu, 1.0) * 0.4, 0.008, au)));
  } else if (mt < 2.5) wc = base * (0.93 + 0.12 * fbm3(q * 0.9));
  else wc = base * (0.95 + 0.08 * vnoise(q * 0.9)) * (1.0 - 0.3 * thin(gridD(y, 0.6), 0.012, ay));
  float yl = y - f0 - fh * floor((y - f0) / fh);
  if (bd > 0.5 && P.y > vB.x && P.y < vW.z) {
    float m = 0.0;
    if (bd < 1.5) m = inside(mod(P.y, 0.95), 0.0, 0.075, ay);
    else if (bd < 2.5) m = max(inside(yl, 0.74, 0.86, ay), inside(yl, fh - 0.5, fh - 0.38, ay));
    else if (bd < 3.5) m = max(inside(yl, 0.7, 0.82, ay), inside(yl, fh - 0.4, fh - 0.3, ay));
    else if (bd < 4.5) m = max(thin(gridD(u + P.y, 1.7), 0.1, aa), thin(gridD(u - P.y, 1.7), 0.1, aa));
    else if (bd < 5.5) m = inside(yl, -0.02, 0.28, ay);
    else if (bd < 6.5) m = inside(yl, -0.02, 0.12, ay);
    else m = inside(mod(u + 0.12, 0.5), 0.0, 0.2, au) * inside(P.y, vW.z - 5.0, vW.z - 0.5, ay) * inside(u, 0.5, Lw - 0.5, au);
    wc = mix(wc, bandC(bd) * (0.94 + 0.1 * vnoise(q * 1.7)), m);
  }
  vec3 stn = tr * (0.93 + 0.1 * vnoise(q * 1.1)) * (1.0 - 0.25 * thin(gridD(y, 0.6), 0.012, ay));
  if (P.y < vB.x) wc = bdk > 0.5 ? brick(q, base * 0.68, au, ay) : stn;
  float belt = vB.y > 0.0 ? inside(P.y, vB.y - 0.32, vB.y + 0.12, ay) : 0.0;
  float corn = inside(P.y, vW.z, vB.z, ay);
  float qm = 0.0;
  if (quo > 0.5 && P.y > vB.x) {
    float e = min(u, Lw - u), k = floor(P.y / 0.62);
    qm = inside(e, -1.0, mod(k, 2.0) < 0.5 ? 0.7 : 0.4, au) * (1.0 - thin(gridD(P.y, 0.62), 0.015, ay)) * step(4.0, Lw);
  }
  if (pil > 0.5 && P.y > vB.x) qm = max(qm, inside(min(u, Lw - u), -1.0, 0.3, au) * step(3.0, Lw));
  wc = mix(wc, stn, max(max(belt, corn), qm));
  wc *= 1.0 - 0.3 * inside(P.y, vW.z - 0.16, vW.z, ay);
  albedo = wc;
  float fl, yy, fhh;
  if (y < f0) {
    if (y < 0.0) { fl = floor(y / fh); yy = y - fl * fh; fhh = fh; }
    else { fl = 0.0; yy = y; fhh = f0; }
  } else { fl = 1.0 + floor((y - f0) / fh); yy = y - f0 - (fl - 1.0) * fh; fhh = fh; }
  float wt = (abs(fl) < 0.5 && bw > 0.5) ? 8.0 + bw : win;
  float ftop = P.y - yy + fhh;
  float okF = step(ftop, vW.z + 0.06) * step(0.5, wt) * step(wt, 10.5) * (fl < -0.5 ? gard : 1.0);
  float nb = max(1.0, floor((Lw - 0.8) / pitch));
  float off = 0.5 * (Lw - nb * pitch);
  float cell = floor((u - off) / pitch);
  float x = u - off - (cell + 0.5) * pitch;
  float okC = step(0.0, cell) * step(cell, nb - 1.0) * step(1.7, Lw);
  if (okF * okC > 0.5) {
    float hw = 0.55, y0 = 0.9, y1 = fhh - 0.55, xx = x, cov = 0.2, arch = 0.0;
    if (wt < 1.5) { xx = abs(x) - 0.56; hw = 0.4; cov = 0.3; }
    else if (wt < 2.5) { hw = 0.52; cov = 0.18; }
    else if (wt < 3.5) { hw = min(1.45, 0.5 * pitch - 0.45); y0 = 1.0; y1 = fhh - 0.8; cov = 0.3; }
    else if (wt < 4.5) { hw = 0.6; y0 = 0.4; y1 = fhh - 0.45; cov = 0.3; }
    else if (wt < 5.5) { xx = x - clamp(floor(x / 0.92 + 0.5), -1.0, 1.0) * 0.92; hw = 0.36; cov = 0.36; }
    else if (wt < 6.5) { hw = min(0.95, 0.5 * pitch - 0.45); cov = 0.3; }
    else if (wt < 7.5) { hw = 0.5 * pitch - 0.3; y0 = 0.1; y1 = fhh - 0.5; cov = 0.6; }
    else if (wt < 9.5) { hw = 0.72; y0 = 0.3; y1 = fhh - 0.5; arch = 1.0; cov = 0.32; }
    else { hw = 0.5 * pitch - 0.35; y0 = 0.15; y1 = fhh - 0.45; cov = 0.55; }
    float d = arch > 0.5 ? max(length(vec2(xx, max(yy - (y1 - hw), 0.0))) - hw, y0 - yy) : max(abs(xx) - hw, max(y0 - yy, yy - y1));
    float frameM = clamp(0.5 - d / aa, 0.0, 1.0);
    float glassM = clamp(0.5 - (d + 0.07) / aa, 0.0, 1.0);
    float vd = step(6.5, wt) * step(wt, 7.5);
    if (wt > 2.5 && wt < 3.5) glassM *= 1.0 - thin(gridD(x + hw, 0.6667 * hw), 0.03, au);
    else if (vd < 0.5) glassM *= 1.0 - 0.9 * thin(abs(yy - mix(y0, y1, 0.62)), 0.03, ay);
    float ss = (fr < 0.5 || fr > 2.5) && mt < 0.5 ? 1.0 : 0.0;
    float sill = ss * inside(yy, y0 - 0.14, y0, ay) * inside(abs(xx), -1.0, hw + 0.1, au);
    float head = ss * (1.0 - arch) * inside(yy, y1, y1 + 0.22, ay) * inside(abs(xx), -1.0, hw + 0.12, au);
    vec2 id = vec2(cell + floor(Lw * 7.3) + floor(vW.x * 3.1), fl + 31.0 * floor(n.x * 2.0 + n.z * 5.0 + 8.0));
    vec3 gc = mix(uGlass * (0.8 + 0.35 * clamp((yy - y0) / max(y1 - y0, 0.1), 0.0, 1.0)) * (0.82 + 0.36 * hash2(id + 3.0)) + uHorizon * 0.07, uVoid * (0.8 + 0.3 * hash2(id)), vd);
    float fine = smoothstep(4.0, 11.0, min(pitch / au, fhh / ay));
    vec3 det = mix(mix(albedo, stn, max(sill, head)), frameC(fr), frameM * (1.0 - vd));
    det = mix(det, gc, glassM);
    vec3 avg = mix(albedo, mix(uGlass * 0.95 + uHorizon * 0.07, uVoid, vd), cov * 0.85);
    albedo = mix(avg, det, fine);
    float lit = step(hash2b(id), 0.5) * (1.0 - 0.7 * vd);
    emissive += uWarm * (0.45 + 0.4 * hash2(id + 23.0)) * uNight * mix(cov * 0.45 * (1.0 - 0.7 * vd), lit * glassM, fine);
  }
} else if (kind < 2.5) {
  // ---------------- roofs: shingle / slate courses by height, standing seams down the slope, flat
  float st = floor(vK.y + 0.5);
  float hl = length(n.xz);
  vec2 dh = n.xz / max(hl, 1e-3);
  float uu = P.x * dh.y - P.z * dh.x;
  if (st > 2.5 || hl < 0.1) albedo = base * (0.86 + 0.24 * fbm3(P.xz * 0.45));
  else if (st > 1.5) {
    float au = max(fwidth(uu), 1e-4);
    albedo = base * (0.94 + 0.08 * vnoise(P.xz * 0.7)) * (1.0 - 0.28 * thin(gridD(uu, 0.5), 0.022, au));
  } else {
    float cs = st > 0.5 ? 0.19 : 0.21, tw = st > 0.5 ? 0.32 : 0.36;
    float cc = P.y / cs, r = floor(cc);
    float u2 = uu / tw + 0.5 * mod(r, 2.0);
    float fineR = clamp(0.25 / max(fwidth(cc), 1e-4) - 0.2, 0.0, 1.0);
    vec2 tid = vec2(floor(u2), r);
    vec3 tile = base * (0.84 + 0.3 * hash2(tid));
    if (st > 0.5) tile *= mix(vec3(1.0), vec3(1.08, 0.94, 0.86), step(0.72, hash2b(tid)));
    tile *= 1.0 - 0.3 * thin(gridD(cc, 1.0) * cs, 0.012, ay);
    albedo = mix(base * (0.94 + 0.12 * vnoise(P.xz * 0.4)), tile, fineR);
  }
} else {
  // ---------------- glass: frame bars, mullions, floor lines, spandrels, warm lit panes at night
  float u = vK.y, Lw = vK.z, au = max(fwidth(u), 1e-4);
  float ms = vW.x, fh = vW.y, yy = P.y - vW.z;
  float bar = thin(min(u, Lw - u), 0.08, au);
  if (ms > 0.0) bar = max(bar, thin(gridD(u, ms), 0.035, au));
  float spd = 0.0, fi = 0.0;
  if (fh > 0.0) {
    float fy = yy - fh * floor(yy / fh);
    bar = max(bar, thin(gridD(yy, fh), 0.05, ay));
    spd = vB.x > 0.0 ? inside(fy, -1.0, vB.x, ay) : 0.0;
    fi = floor(yy / fh);
  }
  vec2 id = vec2(floor(u / max(ms, 0.7)), fi) + floor(Lw * 7.0 + vW.z * 1.3);
  float gk = vB.y > 0.0 ? vB.y : 1.0;
  vec3 g = uGlass * gk * (0.72 + 0.32 * hash2(id)) * (0.88 + 0.24 * (fh > 0.0 ? fract(yy / fh) : 0.5)) + uHorizon * 0.12 * (0.6 + 0.4 * abs(n.y));
  float fine = smoothstep(3.0, 8.0, min(max(ms, 1.2) / au, max(fh, 1.5) / ay));
  vec3 det = mix(mix(g, vT, spd), base, bar);
  vec3 avg = mix(g, mix(base, vT, 0.5), 0.35);
  albedo = mix(avg, det, fine);
  emissive += uWarm * (0.42 + 0.3 * hash2(id + 9.0)) * mix(0.5 * vW.w, step(hash2b(id + 5.0), vW.w) * (1.0 - bar) * (1.0 - spd), fine) * uNight;
}
`;
