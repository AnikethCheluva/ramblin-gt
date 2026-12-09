// Peters Parking Deck: a low concrete deck (open L1 at grade, L2 open-air roof parking) with two raised court slabs
// (L3) on top: 4 tennis courts lined for 8 pickleball courts on the north slab, 2 full basketball courts on the south
// slab. Research: research/peters_deck.md. Smooth warm-grey spandrels on square columns, dark open storeys, black
// chain-link round the courts, a ramp from the Fowler sidewalk and a stair from Brittain up to the court level.
// Built in a local frame (s along 74 deg, roughly east; t along 164 deg, roughly south) centred on (350, -30).
// Two meshes: everything opaque (one material, lines and panels painted in the shader) and the see-through
// chain-link and nets (second material).

export const meta = {
  key: 'peters_deck',
  name: 'Peters Parking Deck',
  osmIds: ['w42706659', 'w1279366457'],
  anchor: [350, -30],
  facts: [
    'Rooftop courts: 4 tennis and 2 full basketball',
    'Eight pickleball courts were lined in for the 2024 reopening',
    'Yellow Jacket Roller Derby practises on the basketball slab',
    'Gated faculty and staff parking, zone E52',
  ],
};

const EX = 0.96126, EZ = -0.27564, AX = 0.27564, AZ = 0.96126, OX = 350, OZ = -30;
const L2 = -5.6, L3 = -2.6;                 // roof parking and court level (game y)
const B1 = -6.5, P2 = -4.5;                 // outer spandrel band: bottom, parapet top
const B3 = -3.6, P3 = -2.0, FT = 0.6;       // court slab band bottom, parapet top, fence top
const FLOOR = -8.6;
// Court slabs and courts (local s, t).
const TEN = [-18.0, 17.5, -83.6, -7.3], BBS = [-17.5, 18.3, 24.0, 82.0];
const TENC = [[-7.1, -61.7], [7.1, -61.7], [-7.1, -25.0], [7.1, -25.0]], DIV = -43.6;
const BBC = [[0.0, 37.1], [0.0, 71.1]];
const PK = 10.685;                          // pickleball court centres from the tennis centre (along t)
const rect = (s0, s1, t0, t1) => [s0, t0, s1, t0, s1, t1, s0, t1];
const K = { PLAIN: 0, SPAN: 1, DARK: 2, PARK: 3, SUR: 4, TEN: 5, BB: 6, LAMP: 7, PLANT: 8 };

export async function build(ctx) {
  const { THREE, look } = ctx;
  const wx = (s, t) => OX + s * EX + t * AX, wz = (s, t) => OZ + s * EZ + t * AZ;
  const hL = (s, t) => ctx.heightAt(wx(s, t), wz(s, t));
  const W = (r) => { const o = new Float32Array(r.length); for (let i = 0; i < r.length; i += 2) { o[i] = wx(r[i], r[i + 1]); o[i + 1] = wz(r[i], r[i + 1]); } return o; };
  const C = ctx.collide, id = (s) => `peters_deck:${s}`;
  const solid = (r, top, bottom, name, walkable = true) => C.addPolygon(W(r), { top, bottom, id: id(name), walkable });

  // ------------------------------------------------------------------ vertex writer (two buffers)
  const mk = () => ({ p: [], n: [], c: [], w: [], i: [], nv: 0 });
  const MAIN = mk(), NET = mk();
  let B = MAIN, col = [1, 1, 1], kind = 0;
  const style = (k, hex) => { kind = k; const c = look.lin(hex); col = [c.r, c.g, c.b]; };
  function vx(s, y, t, ns, ny, nt, u, v, x = 0) {
    B.p.push(wx(s, t), y, wz(s, t)); B.n.push(ns * EX + nt * AX, ny, ns * EZ + nt * AZ); B.c.push(col[0], col[1], col[2]);
    B.w.push(u, v, kind, x);
    return B.nv++;
  }
  function tri(a, b, c) {
    const P = B.p, N = B.n, ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx2 = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
    const d = (uy * vz - uz * vy) * N[a * 3] + (uz * vx2 - ux * vz) * N[a * 3 + 1] + (ux * vy - uy * vx2) * N[a * 3 + 2];
    if (d < 0) B.i.push(a, c, b); else B.i.push(a, b, c);
  }
  // Vertical wall a -> b (ring order: outward normal (dt, -ds)), world y bottoms / tops; u from u0, v = y - vb.
  function wall(as, at, bs, bt, y0a, y0b, y1a, y1b, u0 = 0, vb = 0, x = 0) {
    const ds = bs - as, dt = bt - at, len = Math.hypot(ds, dt);
    if (len < 0.01) return;
    const ns = dt / len, nt = -ds / len;
    const a = vx(as, y0a, at, ns, 0, nt, u0, y0a - vb, x), b = vx(bs, y0b, bt, ns, 0, nt, u0 + len, y0b - vb, x);
    const c = vx(bs, y1b, bt, ns, 0, nt, u0 + len, y1b - vb, x), d = vx(as, y1a, at, ns, 0, nt, u0, y1a - vb, x);
    tri(a, b, c); tri(a, c, d);
  }
  const wallY = (as, at, bs, bt, y0, y1, u0, vb, x) => wall(as, at, bs, bt, y0, y0, y1, y1, u0, vb, x);
  // Horizontal polygon (local ring); u, v = s, t (or world x, z when uvWorld).
  function hpoly(r, y, up = true, x = 0, uv = null) {
    const pts = [];
    for (let i = 0; i < r.length; i += 2) pts.push(new THREE.Vector2(r[i], r[i + 1]));
    const base = B.nv;
    for (const p of pts) vx(p.x, y, p.y, 0, up ? 1 : -1, 0, uv ? uv(p.x, p.y)[0] : p.x, uv ? uv(p.x, p.y)[1] : p.y, x);
    for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) tri(base + t[0], base + t[1], base + t[2]);
  }
  // Axis-aligned local box; faces N (-t) E (+s) S (+t) W (-s) T B.
  function box(s0, s1, t0, t1, y0, y1, f = 'NESWT') {
    if (f.includes('N')) wallY(s0, t0, s1, t0, y0, y1);
    if (f.includes('E')) wallY(s1, t0, s1, t1, y0, y1);
    if (f.includes('S')) wallY(s1, t1, s0, t1, y0, y1);
    if (f.includes('W')) wallY(s0, t1, s0, t0, y0, y1);
    if (f.includes('T')) hpoly(rect(s0, s1, t0, t1), y1, true);
    if (f.includes('B')) hpoly(rect(s0, s1, t0, t1), y0, false);
  }
  const post = (s, t, r, y0, y1, f = 'NESWT') => box(s - r, s + r, t - r, t + r, y0, y1, f);
  // Square beam between two local points [s, y, t] (goose-neck arms, rims, rails).
  function beam(a, b, w) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]);
    d[0] /= l; d[1] /= l; d[2] /= l;
    let cs = -d[2], ct = d[0], cl = Math.hypot(cs, ct);
    if (cl < 1e-4) { cs = 1; ct = 0; cl = 1; }
    cs /= cl; ct /= cl;
    let up = [-ct * d[1], ct * d[0] - cs * d[2], cs * d[1]];
    if (up[1] < 0) up = up.map((q) => -q);
    const P = (p, sc, su) => [p[0] + cs * sc * w * 0.5 + up[0] * su * w * 0.5, p[1] + up[1] * su * w * 0.5, p[2] + ct * sc * w * 0.5 + up[2] * su * w * 0.5];
    const q4 = (pts, nrm) => { const v = pts.map((p) => vx(p[0], p[1], p[2], nrm[0], nrm[1], nrm[2], 0, 0)); tri(v[0], v[1], v[2]); tri(v[0], v[2], v[3]); };
    q4([P(a, -1, 1), P(b, -1, 1), P(b, 1, 1), P(a, 1, 1)], up);
    q4([P(a, -1, -1), P(b, -1, -1), P(b, 1, -1), P(a, 1, -1)], up.map((q) => -q));
    q4([P(a, 1, -1), P(b, 1, -1), P(b, 1, 1), P(a, 1, 1)], [cs, 0, ct]);
    q4([P(a, -1, -1), P(b, -1, -1), P(b, -1, 1), P(a, -1, 1)], [-cs, 0, -ct]);
  }
  // Ring inset by d (mitred).
  function inset(r, d) {
    const n = r.length / 2, o = [];
    const inw = (i) => { const j = (i + 1) % n, ds = r[j * 2] - r[i * 2], dt = r[j * 2 + 1] - r[i * 2 + 1], l = Math.hypot(ds, dt); return [-dt / l, ds / l]; };
    for (let i = 0; i < n; i++) {
      const h = (i + n - 1) % n, [as, at] = inw(h), [bs, bt] = inw(i), det = as * bt - at * bs;
      if (Math.abs(det) < 1e-6) { o.push(r[i * 2] + bs * d, r[i * 2 + 1] + bt * d); continue; }
      o.push(r[i * 2] + (d * bt - at * d) / det, r[i * 2 + 1] + (as * d - d * bs) / det);
    }
    return o;
  }
  // Sub-ranges [a, b] of an edge of length len with `gaps` (pairs along the edge) left out.
  function keep(len, gaps) {
    let out = [[0, len]];
    for (const [g0, g1] of gaps) out = out.flatMap(([a, b]) => (g1 <= a || g0 >= b ? [[a, b]] : [[a, Math.max(a, g0)], [Math.min(b, g1), b]].filter(([p, q]) => q - p > 0.05)));
    return out;
  }
  const lerp2 = (r, i, j, f) => [r[i * 2] + (r[j * 2] - r[i * 2]) * f, r[i * 2 + 1] + (r[j * 2 + 1] - r[i * 2 + 1]) * f];

  // One level of the deck: spandrel band + parapet round `ring`, soffit, walking surface, columns and the dark
  // open storey behind them. gaps: {edgeIndex: [[a, b], ...]} where the parapet is left out (entrances, stairs).
  function level(ring, o) {
    const n = ring.length / 2, ir = inset(ring, 0.3), cr = inset(ring, 2.6);
    let u = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, len = Math.hypot(ring[j * 2] - ring[i * 2], ring[j * 2 + 1] - ring[i * 2 + 1]);
      for (const [a, b] of keep(len, (o.gaps && o.gaps[i]) || [])) {
        const [as, at] = lerp2(ring, i, j, a / len), [bs, bt] = lerp2(ring, i, j, b / len);
        const [ias, iat] = lerp2(ir, i, j, a / len), [ibs, ibt] = lerp2(ir, i, j, b / len);
        style(K.SPAN, o.band); wallY(as, at, bs, bt, o.bot, o.top, u + a, o.bot, o.top - o.bot);
        style(K.PLAIN, o.cope);
        const v = [vx(as, o.top, at, 0, 1, 0, 0, 0), vx(bs, o.top, bt, 0, 1, 0, 0, 0), vx(ibs, o.top, ibt, 0, 1, 0, 0, 0), vx(ias, o.top, iat, 0, 1, 0, 0, 0)];
        tri(v[0], v[1], v[2]); tri(v[0], v[2], v[3]);
        style(K.PLAIN, o.inner); wallY(ibs, ibt, ias, iat, o.floor - 0.02, o.top);
        // parapet collider (thin, not walkable)
        solid([as, at, bs, bt, ibs, ibt, ias, iat], o.top, o.floor + 0.05, `${o.name}-par${i}-${a | 0}`, false);
      }
      // the slab edge left where the parapet is open
      for (const [g0, g1] of (o.gaps && o.gaps[i]) || []) {
        const [as, at] = lerp2(ring, i, j, g0 / len), [bs, bt] = lerp2(ring, i, j, g1 / len);
        style(K.SPAN, o.band); wallY(as, at, bs, bt, o.bot, o.floor, u + g0, o.bot, o.top - o.bot);
      }
      // columns under the band, every ~7.6 m, set 0.5 m in from the face
      const nc = Math.max(1, Math.round(len / 7.6)), ds = (ring[j * 2] - ring[i * 2]) / len, dt = (ring[j * 2 + 1] - ring[i * 2 + 1]) / len;
      style(K.PLAIN, o.colHex);
      for (let k = 0; k < nc; k++) {
        const f = (k + 0.5) / nc, s = ring[i * 2] + ds * len * f - dt * 0.55, t = ring[i * 2 + 1] + dt * len * f + ds * 0.55;
        const g = o.colBase ? o.colBase(s, t) : o.under;
        if (g > o.bot - 0.6) continue;   // buried in the bank
        box(s - 0.3, s + 0.3, t - 0.3, t + 0.3, g, o.bot, 'NESW');
      }
      // dark open storey behind the columns
      style(K.DARK, '#2A2825');
      const cs0 = cr[i * 2], ct0 = cr[i * 2 + 1], cs1 = cr[j * 2], ct1 = cr[j * 2 + 1];
      wallY(cs0, ct0, cs1, ct1, o.under - 0.6, o.bot, u, o.under, o.bot - o.under);
      u += len;
    }
    style(K.DARK, '#4A4741'); hpoly(ring, o.bot, false, -1);
    style(o.surfKind, o.surf); hpoly(ir, o.floor, true);
  }

  // ------------------------------------------------------------------ the deck (L1 + L2)
  // OSM outline in the local frame, the small notch on the west side squared off (a bridge stands there).
  const src = ctx.world.buildings.find((b) => b.id === 'w42706659');
  const R0 = src ? Array.from(src.ring) : [359.2, -127.9, 381.8, -55, 364.2, -49.8, 376.1, -9.5, 393, 54.1, 358.8, 65.4, 351.5, 40.5, 349.2, 41.2, 345.6, 28.7, 347.9, 28.1, 306.2, -113.2];
  const ringW = [];
  for (let i = 0; i < R0.length; i += 2) {
    const x = R0[i], z = R0[i + 1];
    if ((Math.abs(x - 349.2) < 0.6 && Math.abs(z - 41.2) < 0.6) || (Math.abs(x - 345.6) < 0.6 && Math.abs(z - 28.7) < 0.6)) continue;
    ringW.push(x, z);
  }
  const RING = [];
  for (let i = 0; i < ringW.length; i += 2) { const x = ringW[i] - OX, z = ringW[i + 1] - OZ; RING.push(x * EX + z * EZ, x * AX + z * AZ); }
  // The Fowler car entrance into L2 (w43074850 / w43074883) crosses the west edge at t -72..-64.
  const nR = RING.length / 2;
  let west = 0;
  for (let i = 0; i < nR; i++) { const j = (i + 1) % nR; if (RING[i * 2 + 1] > 0 && RING[j * 2 + 1] < -80) west = i; }
  const wl = Math.hypot(RING[((west + 1) % nR) * 2] - RING[west * 2], RING[((west + 1) % nR) * 2 + 1] - RING[west * 2 + 1]);
  const tAt = (tt) => (RING[west * 2 + 1] - tt) / (RING[west * 2 + 1] - RING[((west + 1) % nR) * 2 + 1]) * wl;
  level(RING, {
    name: 'l2', bot: B1, floor: L2, top: P2, under: FLOOR, band: '#AFA89C', cope: '#BDB7AC', inner: '#A9A398', colHex: '#9C968B',
    surf: '#C6C7BE', surfKind: K.PARK, colBase: (s, t) => hL(s, t) - 0.3,
    gaps: { [west]: [[tAt(-64), tAt(-72)]] },
  });
  style(K.PLAIN, '#6E6A64'); hpoly(RING, FLOOR, true);   // L1 floor (covers the ground's pitch paint)
  // plinth from the floor down below grade
  for (let i = 0; i < nR; i++) {
    const j = (i + 1) % nR;
    wallY(RING[i * 2], RING[i * 2 + 1], RING[j * 2], RING[j * 2 + 1], FLOOR - 1.2, FLOOR);
  }
  solid(RING, L2, FLOOR - 2, 'deck');

  // ------------------------------------------------------------------ court slabs (L3)
  // rect(...) edge order: 0 north (-t), 1 east (+s), 2 south (+t), 3 west (-s); the west edge runs t1 -> t0.
  // Openings: the Fowler ramp (tennis west, t -14..-11), the Brittain stair (basketball east, t 68.6..70.4),
  // the bank bridge (basketball west, t 59.5..62.5).
  const TG = { 3: [[TEN[3] + 11, TEN[3] + 14]] }, BG = { 1: [[68.6 - BBS[2], 70.4 - BBS[2]]], 3: [[BBS[3] - 62.5, BBS[3] - 59.5]] };
  const slab = (r, name, gaps) => level(rect(...r), {
    name, bot: B3, floor: L3, top: P3, under: L2, band: '#ACA599', cope: '#BBB5AA', inner: '#8E978C', colHex: '#9A9489',
    surf: '#8E978C', surfKind: K.SUR, gaps,
  });
  slab(TEN, 'ten', TG); slab(BBS, 'bb', BG);
  solid(rect(...TEN), L3, L2 - 0.5, 'ten'); solid(rect(...BBS), L3, L2 - 0.5, 'bb');

  // Courts: quads a few cm over the slab, painted in the shader (u, v in court metres).
  // u runs along s and v along t for both kinds: tennis u across the court, basketball u along it.
  function court(cs, ct, hu, hv, k) {
    style(k, '#8E978C');
    const y = L3 + 0.025, base = B.nv;
    const cn = [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]];
    for (const [u, v] of cn) vx(cs + u, y, ct + v, 0, 1, 0, u, v);
    tri(base, base + 1, base + 2); tri(base, base + 2, base + 3);
  }
  // tennis: u across (s), v along (t), extended past the baselines for the pickleball lines
  for (const [s, t] of TENC) court(s, t, 6.9, 17.6, K.TEN);
  // basketball: u along the court (s), v across (t)
  for (const [s, t] of BBC) court(s, t, 15.6, 8.4, K.BB);

  // Tennis nets: green posts; the mesh goes in the net buffer.
  for (const [s, t] of TENC) {
    style(K.PLAIN, '#2F6B3A');
    post(s - 6.4, t, 0.05, L3, L3 + 1.07); post(s + 6.4, t, 0.05, L3, L3 + 1.07);
    B = NET; style(1, '#1E2226');
    netQuad(s - 6.4, s, t, L3 + 1.07, L3 + 0.914); netQuad(s, s + 6.4, t, L3 + 0.914, L3 + 1.07);
    B = MAIN;
  }
  function netQuad(s0, s1, t, y0top, y1top) {
    const a = vx(s0, L3 + 0.03, t, 0, 0, -1, s0, y0top - L3 - 0.03), b = vx(s1, L3 + 0.03, t, 0, 0, -1, s1, y1top - L3 - 0.03);
    const c = vx(s1, y1top, t, 0, 0, -1, s1, 0), d = vx(s0, y0top, t, 0, 0, -1, s0, 0);
    tri(a, b, c); tri(a, c, d);
  }
  // Portable pickleball nets (black frame on wheeled feet), on the pickleball centre lines.
  for (const [s, t] of TENC) for (const sg of [-1, 1]) {
    const tn = t + sg * PK, y = L3;
    style(K.PLAIN, '#1B1D20');
    for (const e of [-1, 1]) {
      post(s + e * 3.45, tn, 0.035, y, y + 0.91, 'NESWT');
      beam([s + e * 3.45, y + 0.04, tn - 0.6], [s + e * 3.45, y + 0.04, tn + 0.6], 0.06);
    }
    beam([s - 3.45, y + 0.06, tn], [s + 3.45, y + 0.06, tn], 0.04);
    B = NET; style(2, '#16181B');
    netQuad(s - 3.42, s, tn, y + 0.91, y + 0.86); netQuad(s, s + 3.42, tn, y + 0.86, y + 0.91);
    B = MAIN;
  }

  // Basketball goals: goose-neck posts beyond each baseline, rectangular boards, orange rims.
  for (const [cs, ct] of BBC) for (const sg of [-1, 1]) {
    const y = L3, ps = cs + sg * 15.0, bs = cs + sg * 12.8;
    style(K.PLAIN, '#2A2D31');
    post(ps, ct, 0.09, y - 0.02, y + 3.25);
    beam([ps, y + 3.2, ct], [cs + sg * 13.9, y + 3.75, ct], 0.12);
    beam([cs + sg * 13.9, y + 3.75, ct], [bs + sg * 0.06, y + 3.45, ct], 0.12);
    style(K.PLAIN, '#DADBD6');
    box(Math.min(bs, bs + sg * 0.05), Math.max(bs, bs + sg * 0.05), ct - 0.9, ct + 0.9, y + 2.9, y + 3.95, 'NESWTB');
    style(K.PLAIN, '#C9541F');
    const rc = cs + sg * 12.425, N = 10;
    for (let k = 0; k < N; k++) {
      const a0 = (k / N) * Math.PI * 2, a1 = ((k + 1) / N) * Math.PI * 2;
      beam([rc + Math.cos(a0) * 0.23, y + 3.05, ct + Math.sin(a0) * 0.23], [rc + Math.cos(a1) * 0.23, y + 3.05, ct + Math.sin(a1) * 0.23], 0.025);
    }
  }

  // ------------------------------------------------------------------ fences (3 m black chain-link)
  function fenceRect(r, gaps, name) {
    const ring = inset(rect(...r), 0.15), n = 4;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, len = Math.hypot(ring[j * 2] - ring[i * 2], ring[j * 2 + 1] - ring[i * 2 + 1]);
      for (const [a, b] of keep(len, gaps[i] || [])) {
        const [as, at] = lerp2(ring, i, j, a / len), [bs, bt] = lerp2(ring, i, j, b / len);
        fenceRun(as, at, bs, bt, P3, `${name}${i}-${a | 0}`);
      }
    }
  }
  function fenceRun(as, at, bs, bt, y0, name) {
    const len = Math.hypot(bs - as, bt - at), np = Math.max(1, Math.round(len / 3));
    B = NET; style(0, '#202323'); wallY(as, at, bs, bt, y0, FT, 0, y0);
    B = MAIN; style(K.PLAIN, '#232627');
    for (let k = 0; k <= np; k++) { const f = k / np; post(as + (bs - as) * f, at + (bt - at) * f, 0.045, y0, FT + 0.03, 'NESWT'); }
    beam([as, FT - 0.02, at], [bs, FT - 0.02, bt], 0.05);
    const ds = (bs - as) / len, dt = (bt - at) / len;
    solid([as + dt * 0.08, at - ds * 0.08, bs + dt * 0.08, bt - ds * 0.08, bs - dt * 0.08, bt + ds * 0.08, as - dt * 0.08, at + ds * 0.08], FT, L3 - 0.3, `fence-${name}`, false);
  }
  fenceRect(TEN, TG, 'ten');
  fenceRect(BBS, BG, 'bb');
  fenceRun(TEN[0] + 2.2, DIV, TEN[1] - 0.15, DIV, L3, 'div');   // the E-W fence between the two pairs, gate at the west end

  // ------------------------------------------------------------------ L2 open parking: stalls and cars
  const CARS = ['#D9DAD6', '#2B2E33', '#8A8F96', '#5B6670', '#7A1F24', '#25385E', '#B9BBB8', '#3E4A3C', '#9B8E7A', '#C9CBC8', '#1F2227'];
  let seed = 12345;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // A row of stalls: `alongS` rows run along s (cars point along t); depth range [d0, d1] across the row.
  function row(r0, r1, d0, d1, alongS, fill = 0.68) {
    const n = Math.floor((r1 - r0) / 2.7);
    style(K.PLAIN, '#E1E0D8');
    for (let k = 0; k <= n; k++) {
      const r = r0 + k * 2.7;
      if (alongS) box(r - 0.06, r + 0.06, d0 + 0.3, d1, L2, L2 + 0.015, 'T'); else box(d0 + 0.3, d1, r - 0.06, r + 0.06, L2, L2 + 0.015, 'T');
    }
    for (let k = 0; k < n; k++) {
      if (rnd() > fill) { rnd(); continue; }
      const c = r0 + k * 2.7 + 1.35 + (rnd() - 0.5) * 0.3, m = (d0 + d1) / 2 + (rnd() - 0.5) * 0.4;
      const hex = CARS[Math.floor(rnd() * CARS.length)];
      const [s, t] = alongS ? [c, m] : [m, c];
      const hw = alongS ? 0.9 : 2.25, hd = alongS ? 2.25 : 0.9;
      style(K.PLAIN, '#1A1B1D'); box(s - hw + 0.15, s + hw - 0.15, t - hd + 0.15, t + hd - 0.15, L2, L2 + 0.32, 'NESW');
      style(K.PLAIN, hex); box(s - hw, s + hw, t - hd, t + hd, L2 + 0.3, L2 + 0.85);
      const cw = alongS ? 0.78 : 1.05, cd = alongS ? 1.05 : 0.78;
      style(K.PLAIN, '#3A434C'); box(s - cw, s + cw, t - cd, t + cd, L2 + 0.85, L2 + 1.32, 'NESW');
      style(K.PLAIN, hex); box(s - cw, s + cw, t - cd, t + cd, L2 + 1.32, L2 + 1.40);
    }
  }
  row(TEN[0] + 1, TEN[1] - 0.5, -88.9, -83.8, true);            // north strip, along the tennis slab
  row(-88.8, -55.0, 19.5, 24.6, false); row(-33.0, -17.5, 19.5, 24.6, false);   // east strip, west row (planter between)
  row(-88.5, -18.0, 30.6, 35.7, false);                          // east strip, east row
  row(-17.2, 18.0, -7.1, -2.0, true); row(-17.2, 18.0, 3.5, 8.6, true); row(-17.2, 18.0, 9.2, 14.3, true); row(-17.2, 17.0, 18.9, 23.8, true);
  row(-16.6, 17.0, 87.3, 92.2, true);                            // south strip, facing Bobby Dodd Way
  // planted strip along the tennis slab's east wall
  style(K.PLANT, '#5E6B3A'); box(17.55, 19.3, -52.6, -34.6, L2, L2 + 0.45);
  style(K.PLAIN, '#A9A398'); box(19.3, 19.45, -52.6, -34.6, L2, L2 + 0.5, 'NEST');
  // Fowler entrance gate arms (PARCS, 2025)
  for (const t of [-66.2, -69.9]) {
    style(K.PLAIN, '#3A3D40'); box(-17.2, -16.8, t - 0.2, t + 0.2, L2, L2 + 1.1);
    style(K.PLAIN, '#D8D6CF'); beam([-17.0, L2 + 1.0, t], [-17.0, L2 + 1.0, t + (t > -68 ? 2.6 : -2.6)], 0.07);
  }
  // Pole lights over the open parking (one seen in the middle lot; the others inferred)
  for (const [s, t] of [[1.5, 8.9], [27.6, -38.0], [27.6, -72.0], [0.0, 87.0]]) {
    style(K.PLAIN, '#5C5F61'); post(s, t, 0.1, L2, L2 + 9.0);
    beam([s, L2 + 8.9, t], [s, L2 + 8.9, t - 1.2], 0.1);
    style(K.LAMP, '#4A4D50'); box(s - 0.25, s + 0.25, t - 1.75, t - 0.95, L2 + 8.75, L2 + 8.95, 'NESWTB');
    solid(rect(s - 0.15, s + 0.15, t - 0.15, t + 0.15), L2 + 9, L2 - 0.1, `pole${s | 0}_${t | 0}`, false);
  }

  // ------------------------------------------------------------------ 4th St entrance: yellow clearance frame
  {
    const t = -93.3, g0 = hL(0.6, t), g1 = hL(7.0, t);
    style(K.PLAIN, '#E2B52A');
    post(0.6, t, 0.08, g0 - 0.3, -6.3); post(7.0, t, 0.08, g1 - 0.3, -6.3);
    beam([0.5, -6.35, t], [7.1, -6.35, t], 0.17);
  }

  // ------------------------------------------------------------------ ramps and stairs to the courts
  // Ramp / bridge along s at t[t0, t1] from s0 (on the bank) to s1 (the slab edge), deck from y0 to y1.
  function bridge(s0, s1, t0, t1, y0, y1, name) {
    const n = Math.max(2, Math.ceil(Math.abs(s1 - s0) / 1.5)), dir = Math.sign(s1 - s0);
    style(K.PARK, '#BDBCB3');
    const top = [];
    for (let k = 0; k <= n; k++) top.push(y0 + ((y1 - y0) * k) / n);
    for (let k = 0; k < n; k++) {
      const a = s0 + ((s1 - s0) * k) / n, b = s0 + ((s1 - s0) * (k + 1)) / n, sa = Math.min(a, b), sb = Math.max(a, b);
      const ya = top[k], yb = top[k + 1];
      const yl = dir > 0 ? ya : yb, yr = dir > 0 ? yb : ya;
      const v = [vx(sa, yl, t0, 0, 1, 0, sa, t0), vx(sb, yr, t0, 0, 1, 0, sb, t0), vx(sb, yr, t1, 0, 1, 0, sb, t1), vx(sa, yl, t1, 0, 1, 0, sa, t1)];
      tri(v[0], v[1], v[2]); tri(v[0], v[2], v[3]);
      style(K.PLAIN, '#ABA79E');
      wall(sa, t0, sb, t0, yl - 0.45, yr - 0.45, yl, yr); wall(sb, t1, sa, t1, yr - 0.45, yl - 0.45, yr, yl);
      hpoly(rect(sa, sb, t0, t1), Math.min(yl, yr) - 0.45, false);
      style(K.PARK, '#BDBCB3');
      solid(rect(sa, sb, t0, t1), Math.max(ya, yb), Math.min(ya, yb) - 1.2, `${name}${k}`);
    }
    // railings and two supports
    style(K.PLAIN, '#2A2D30');
    for (const t of [t0 + 0.05, t1 - 0.05]) {
      beam([s0, y0 + 1.05, t], [s1, y1 + 1.05, t], 0.05);
      for (let k = 0; k <= n; k += 2) { const s = s0 + ((s1 - s0) * k) / n, y = y0 + ((y1 - y0) * k) / n; post(s, t, 0.03, y, y + 1.05, 'NESW'); }
      solid([s0, t - 0.06, s1, t - 0.06, s1, t + 0.06, s0, t + 0.06], Math.max(y0, y1) + 1.05, Math.min(y0, y1) - 0.3, `${name}-rail${t | 0}`, false);
    }
    style(K.PLAIN, '#A49E93');
    for (const f of [0.35, 0.75]) {
      const s = s0 + (s1 - s0) * f, y = y0 + (y1 - y0) * f, g = Math.min(hL(s, (t0 + t1) / 2), y) - 0.3;
      if (y - 0.45 - g > 0.3) box(s - 0.25, s + 0.25, (t0 + t1) / 2 - 0.6, (t0 + t1) / 2 + 0.6, g, y - 0.45, 'NESW');
    }
    ctx.treeless.push(W(rect(Math.min(s0, s1) - 1, Math.max(s0, s1), t0 - 1, t1 + 1)));
  }
  bridge(-32.0, TEN[0], -14.0, -11.0, hL(-32, -12.5) + 0.05, L3, 'ramp');          // from the Fowler sidewalk
  bridge(-31.2, BBS[0], 59.5, 62.5, Math.max(hL(-31.2, 61) + 0.05, L3 - 0.6), L3, 'bank');   // from the bank, the notch

  // Brittain stair (OSM steps w1279366457): up from the sidewalk to a landing, then north along the wall to L3.
  // Flights of boxes standing on the ground; every tread is a walkable collider.
  function flight(s0, s1, t0, t1, y0, y1, axis, name) {
    // axis 's': climbs from s0 to s1 (t0..t1 the width); 't': climbs from t0 to t1 (s0..s1 the width)
    const n = Math.max(2, Math.ceil((y1 - y0) / 0.175));
    for (let k = 0; k < n; k++) {
      const f0 = k / n, f1 = (k + 1) / n, y = y0 + ((y1 - y0) * (k + 1)) / n;
      let r;
      if (axis === 's') { const a = s0 + (s1 - s0) * f0, b = s0 + (s1 - s0) * f1; r = [Math.min(a, b), Math.max(a, b), t0, t1]; } else { const a = t0 + (t1 - t0) * f0, b = t0 + (t1 - t0) * f1; r = [s0, s1, Math.min(a, b), Math.max(a, b)]; }
      const g = Math.min(hL((r[0] + r[1]) / 2, (r[2] + r[3]) / 2), y) - 0.3;
      style(K.PLAIN, k % 2 ? '#B4AEA3' : '#BAB4A9');
      box(r[0], r[1], r[2], r[3], g, y);
      solid(rect(...r), y, g - 0.5, `${name}${k}`);
    }
  }
  {
    const yS = hL(27.0, 76.6), yM = yS + (L3 - yS) * 0.5;
    flight(27.0, 20.6, 75.7, 77.5, yS, yM, 's', 'stA');
    style(K.PLAIN, '#B4AEA3'); box(18.3, 20.6, 75.7, 77.5, hL(19.5, 76.6) - 0.3, yM);
    solid(rect(18.3, 20.6, 75.7, 77.5), yM, yM - 3, 'stL');
    flight(18.5, 20.4, 75.7, 70.4, yM, L3, 't', 'stB');
    style(K.PLAIN, '#B4AEA3'); box(18.3, 20.4, 68.6, 70.4, hL(19.3, 69.5) - 0.3, L3);
    solid(rect(18.3, 20.4, 68.6, 70.4), L3, L3 - 3, 'stT');
    // handrails
    style(K.PLAIN, '#2A2D30');
    beam([27.0, yS + 0.95, 77.45], [20.6, yM + 0.95, 77.45], 0.05);
    beam([20.4, yM + 0.95, 75.7], [20.4, L3 + 0.95, 70.4], 0.05);
    beam([20.4, L3 + 0.95, 70.4], [20.4, L3 + 0.95, 68.6], 0.05);
    solid(rect(20.35, 20.5, 68.6, 75.6), L3 + 1.0, yS - 0.5, 'st-rail', false);
    ctx.treeless.push(W(rect(18, 28, 68, 78.5)));
  }

  ctx.treeless.push(W(RING));

  // ------------------------------------------------------------------ the wooded bank (s01b, s03, s05)
  // Large oaks and maples between Fowler's east sidewalk and the deck's west face, and a band along Bobby Dodd Way.
  // Listed in ctx.anchors.landmarkTrees ([x, z, species 0 oak / 3 pine, scale] groups) for the trees module to plant;
  // it needs the one-line trees.js change in the report to read them.
  {
    const ptsX = (pl, z) => { for (let i = 0; i + 3 < pl.length; i += 2) { const z0 = pl[i + 1], z1 = pl[i + 3]; if ((z - z0) * (z - z1) <= 0) return pl[i] + ((pl[i + 2] - pl[i]) * (z - z0)) / (z1 - z0); } return NaN; };
    const walk = [304.6, -72.3, 322.7, -6, 339.9, 65.9];                 // Fowler east sidewalk (w560944335)
    const face = [306.2, -113.2, 347.9, 28.1, 351.5, 40.5, 358.8, 65.4];   // deck west face
    const hsh = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
    const tr = [];
    const keepOut = (x, z) => {
      const a = x - OX, b = z - OZ, s = a * EX + b * EZ, t = a * AX + b * AZ;
      return (t > -17 && t < -8 && s < TEN[0] + 1) || (t > 56 && t < 66 && s < BBS[0] + 1);   // ramp, bank bridge
    };
    for (let z0 = -79; z0 <= 63; z0 += 6) {
      const xw = ptsX(walk, z0) + 3.2, xd = ptsX(face, z0) - 2.0, gap = xd - xw;
      if (!(gap > 3)) continue;
      const rows = gap > 16 ? [0.12, 0.5, 0.88] : gap > 9 ? [0.22, 0.78] : [0.5];
      for (const f of rows) {
        const z = z0 + (hsh(z0, f) - 0.5) * 2.5 + (f === 0.5 && rows.length > 1 ? 3 : 0), x = xw + gap * (f + (hsh(f, z0) - 0.5) * 0.15);
        if (keepOut(x, z)) continue;
        tr.push(x, z, hsh(x, z) < 0.12 ? 3 : 0, 0.95 + 0.2 * hsh(z, x));
      }
    }
    // Bobby Dodd Way: between the south face (358.8,65.4)->(393,54.1) and the BDW north sidewalk (z 76.5)
    for (let x0 = 352; x0 <= 398; x0 += 7) {
      const zf = 65.4 + ((54.1 - 65.4) * (x0 - 358.8)) / (393 - 358.8), z = (Math.min(zf, 65.4) + 74.5) / 2 + (hsh(x0, 7) - 0.5) * 2;
      tr.push(x0 + (hsh(7, x0) - 0.5) * 2.5, z, 0, 0.95 + 0.2 * hsh(z, x0));
    }
    const prev = ctx.anchors.landmarkTrees;
    ctx.anchors.landmarkTrees = prev ? Float32Array.from([...prev, ...tr]) : new Float32Array(tr);
  }

  // ------------------------------------------------------------------ Brittain verge: leaf litter on red clay (c03, s01b)
  // Up to 8 m out from the two long east faces, kept 0.25 m clear of every road and path ribbon. Not treeless: the
  // verge's street trees stand in the litter (c03).
  {
    const toL = (x, z) => { const a = x - OX, b = z - OZ; return [a * EX + b * EZ, a * AX + b * AZ]; };
    const segs = [];
    for (const r of ctx.world.roads) {
      if (r.tunnel || r.id === 'w1279366457') continue;
      const p = r.pts;
      for (let i = 0; i + 3 < p.length; i += 2) if (Math.max(p[i], p[i + 2]) > 350 && Math.min(p[i + 1], p[i + 3]) < 90 && Math.max(p[i + 1], p[i + 3]) > -150) segs.push([p[i], p[i + 1], p[i + 2], p[i + 3], r.width / 2]);
    }
    const clear = (x, z) => {
      let m = Infinity;
      for (const [ax, az, bx, bz, hw] of segs) {
        const dx = bx - ax, dz = bz - az, f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        m = Math.min(m, Math.hypot(x - ax - dx * f, z - az - dz * f) - hw);
      }
      return m;
    };
    style(K.PLAIN, '#6E5440');
    for (const [ax, az, bx, bz] of [[359.2, -127.9, 381.8, -55], [376.1, -9.5, 393, 54.1]]) {
      const L = Math.hypot(bx - ax, bz - az), nx = (bz - az) / L, nz = -(bx - ax) / L, n = Math.ceil(L / 3);
      const ws = [];
      for (let k = 0; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n;
        let w = 8;
        while (w > 0 && [w, w * 0.5, 0.3].some((d) => clear(x + nx * d, z + nz * d) < 0.25)) w -= 0.25;
        ws.push([x, z, w]);
      }
      for (let k = 0; k < n; k++) {
        const [x0, z0, w0] = ws[k], [x1, z1, w1] = ws[k + 1];
        if (w0 < 0.5 || w1 < 0.5) continue;
        const v = [];
        for (const [x, z, w] of [[x0, z0, w0], [x1, z1, w1]]) for (const f of [0, 0.5, 1]) {
          const px = x + nx * w * f, pz = z + nz * w * f, [s, t] = toL(px, pz);
          v.push(vx(s, ctx.heightAt(px, pz) + 0.05, t, 0, 1, 0, 0, 0));
        }
        for (let q = 0; q < 2; q++) { tri(v[q], v[q + 3], v[q + 4]); tri(v[q], v[q + 4], v[q + 1]); }
      }
    }
  }

  // ------------------------------------------------------------------ meshes
  const group = new THREE.Group();
  group.name = 'landmark:peters_deck';
  const geo = (b) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
    g.setAttribute('aW', new THREE.Float32BufferAttribute(b.w, 4));
    g.setIndex(b.i);
    g.computeBoundingSphere();
    return g;
  };
  const main = new THREE.Mesh(geo(MAIN), mainMaterial(look));
  main.name = 'peters_deck:main';
  const nets = new THREE.Mesh(geo(NET), netMaterial(THREE, look));
  nets.name = 'peters_deck:nets';
  nets.renderOrder = 2;
  group.add(main, nets);
  ctx.castShadow(main);
  return group;
}

// ---------------------------------------------------------------------- materials
const SHARED = /* glsl */ `
varying vec4 vW;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float lines(float x, float p, float hw, float aa) { return thin(abs(fract(x / p + 0.5) - 0.5) * p, hw, aa); }`;

function mainMaterial(look) {
  const u = (hex) => ({ value: look.linV(hex) });
  return look.litMaterial({
    vertexColors: true,
    uniforms: { uBlue: u('#3F6EA8'), uBlue2: u('#355F96'), uLine: u('#EDEDE7'), uYel: u('#E8C531'), uCool: u('#C9D6EA'), uOil: u('#8F8F88'), uLeaf: u('#3F5A2E') },
    vertexPars: 'attribute vec4 aW; varying vec4 vW;',
    vertexMain: 'vW = aW;',
    fragmentPars: `${SHARED}
uniform vec3 uBlue, uBlue2, uLine, uYel, uCool, uOil, uLeaf;`,
    fragmentMain: /* glsl */ `
int kind = int(vW.z + 0.5);
float u = vW.x, v = vW.y;
float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4), aa = max(au, av);
vec2 p = vWorld.xz;
if (kind == 1) {
  // precast spandrel: panel joints every 9.1 m, two shallow reveals, soft weathering, grime at the bottom
  float H = vW.w;
  vec3 c = vColor * (0.93 + 0.1 * vnoise(vec2(u * 0.7, v * 0.12)) + 0.05 * fbm3(vec2(u * 0.08, v * 0.5)));
  c *= 1.0 - 0.32 * lines(u, 9.1, 0.012, au);
  float rv = max(thin(abs(v - H * 0.36), 0.018, av), thin(abs(v - H * 0.7), 0.018, av));
  c *= 1.0 - 0.28 * rv;
  c *= mix(0.82, 1.0, smoothstep(0.0, 0.5, v));
  albedo = c;
} else if (kind == 2) {
  // the open storeys: dark, a little bounce light near the floor; cool LED strips under the soffit at night
  if (vW.w < 0.0) {
    albedo = vColor * (0.85 + 0.15 * vnoise(p * 0.3));
    vec2 g = abs(fract(p / 7.5) - 0.5) * 7.5;
    float spot = 1.0 - smoothstep(0.25, 0.7, length(g));
    emissive += uCool * uNight * (0.01 + 0.5 * spot);
  } else {
    float H = max(vW.w, 0.5), f = clamp(v / H, 0.0, 1.0);
    albedo = vColor * mix(1.05, 0.45, f);
    float fx = lines(u, 7.6, 0.8, au) * smoothstep(H - 0.7, H - 0.1, v);
    emissive += uCool * uNight * (0.012 + 0.03 * smoothstep(0.2, 1.0, f) + 0.35 * fx);
  }
} else if (kind == 3) {
  // roof-parking concrete: pour joints, tyre and oil darkening
  vec3 c = vColor * (0.9 + 0.12 * fbm3(p * 0.15) + 0.04 * vnoise(p * 2.0));
  c *= 1.0 - 0.18 * max(lines(u, 9.1, 0.02, au), lines(v, 9.1, 0.02, av));
  c = mix(c, uOil, 0.25 * smoothstep(0.55, 0.75, fbm3(p * 0.35 + 7.0)));
  albedo = c;
} else if (kind == 4) {
  // grey-green acrylic run-off
  albedo = vColor * (0.93 + 0.08 * fbm3(p * 0.2) + 0.03 * vnoise(p * 3.0));
} else if (kind == 5) {
  // tennis court with the pickleball overlay (u across, v along; centre at 0)
  float U = abs(u), V = abs(v);
  float blue = inside(U, -1.0, 6.4, au) * inside(V, -1.0, 13.9, av);
  vec3 c = mix(vColor * (0.93 + 0.08 * fbm3(p * 0.2)), uBlue * (0.95 + 0.06 * fbm3(p * 0.3)), blue);
  float w = 0.0;
  w = max(w, thin(abs(U - 5.485), 0.04, au) * step(V, 11.93));
  w = max(w, thin(abs(U - 4.115), 0.04, au) * step(V, 11.93));
  w = max(w, thin(abs(V - 11.885), 0.05, av) * step(U, 5.53));
  w = max(w, thin(abs(V - 6.40), 0.04, av) * step(U, 4.15));
  w = max(w, thin(U, 0.04, au) * step(V, 6.42));
  w = max(w, thin(U, 0.04, au) * step(11.7, V) * step(V, 11.9));
  float pv = abs(V - 10.685), y = 0.0;
  y = max(y, thin(abs(U - 3.05), 0.03, au) * step(pv, 6.73));
  y = max(y, thin(abs(pv - 6.705), 0.03, av) * step(U, 3.08));
  y = max(y, thin(abs(pv - 2.13), 0.03, av) * step(U, 3.08));
  y = max(y, thin(U, 0.03, au) * step(2.13, pv) * step(pv, 6.72));
  c = mix(c, uLine, w);
  c = mix(c, uYel, y);
  albedo = c;
} else if (kind == 6) {
  // full basketball court (u along the court, v across)
  float U = abs(u), V = abs(v);
  float blue = inside(U, -1.0, 14.0, au) * inside(V, -1.0, 7.5, av);
  vec3 c = mix(vColor * (0.93 + 0.08 * fbm3(p * 0.2)), uBlue2 * (0.95 + 0.06 * fbm3(p * 0.3)), blue);
  float w = 0.0;
  w = max(w, thin(abs(U - 14.0), 0.045, au) * step(V, 7.55));
  w = max(w, thin(abs(V - 7.5), 0.045, av) * step(U, 14.05));
  w = max(w, thin(U, 0.04, au) * step(V, 7.5));
  w = max(w, thin(abs(length(vec2(u, v)) - 1.8), 0.04, aa));
  float bx = U - 12.425;
  w = max(w, thin(abs(length(vec2(bx, v)) - 6.75), 0.04, aa) * step(V, 6.6) * step(bx, 0.0));
  w = max(w, thin(abs(V - 6.6), 0.04, av) * step(11.0, U) * step(U, 14.0));
  w = max(w, thin(abs(V - 2.45), 0.04, av) * step(8.2, U) * step(U, 14.0));
  w = max(w, thin(abs(U - 8.2), 0.04, au) * step(V, 2.45));
  w = max(w, thin(abs(length(vec2(U - 8.2, v)) - 1.8), 0.04, aa) * step(U, 8.2));
  albedo = mix(c, uLine, w);
} else if (kind == 7) {
  // pole light head: the lens glows cool white at night
  albedo = vColor;
  emissive += uCool * uNight * 2.2 * step(n.y, -0.5);
} else if (kind == 8) {
  // planted strip: low shrubs on mulch
  float sh = smoothstep(0.42, 0.55, fbm3(p * 0.9));
  albedo = mix(vColor * 0.8, uLeaf * (0.7 + 0.5 * vnoise(p * 4.0)), sh);
} else {
  albedo = vColor * (0.95 + 0.08 * vnoise(p * 0.7 + vWorld.y * 0.5));
}
`,
  });
}

function netMaterial(THREE, look) {
  return look.litMaterial({
    vertexColors: true,
    side: THREE.DoubleSide, transparent: true, depthWrite: false,
    uniforms: { uBand: { value: look.linV('#E4E4DE') } },
    vertexPars: 'attribute vec4 aW; varying vec4 vW;',
    vertexMain: 'vW = aW;',
    fragmentPars: `${SHARED}
uniform vec3 uBand;`,
    fragmentMain: /* glsl */ `
int kind = int(vW.z + 0.5);
float u = vW.x, v = vW.y;
float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4);
albedo = vColor;
if (kind == 0) {
  // chain-link: 5 cm diamonds; far away it averages to a dark see-through screen
  float a = u + v, b = u - v, P = 0.07;
  float wire = max(lines(a, P, 0.004, au + av), lines(b, P, 0.004, au + av));
  float fine = smoothstep(0.6, 2.5, P / (au + av));
  alpha = mix(0.2, max(wire, 0.05), fine);
  float rail = thin(abs(v - 0.02), 0.03, av);
  alpha = max(alpha, rail);
} else {
  // nets: dark mesh, a white band along the top (v = depth below the top edge)
  float P = kind == 1 ? 0.045 : 0.04;
  float m = max(lines(u, P, 0.004, au), lines(v, P, 0.004, av));
  float fine = smoothstep(0.6, 2.5, P / max(au, av));
  alpha = mix(0.5, max(m, 0.12), fine);
  float band = 1.0 - smoothstep(0.065, 0.075, v);
  albedo = mix(albedo, uBand, band);
  alpha = max(alpha, band);
}
`,
  });
}
