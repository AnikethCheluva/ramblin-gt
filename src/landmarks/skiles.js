// The William Vernon Skiles Classroom Building (1957-59, A. Thomas Bradbury; landscape by Ed Daugherty), from the 2023
// Historic Structure Report (original 1956 elevations and plans), Wikimedia Commons photos and OSM r302115.
// - A flat-roofed ring of double-loaded wings round a courtyard. The main block (west, 8 bays of 7.16 m) has four
//   storeys G-L3; the east block sits in the hill and has three (L1-L3). Between them an open circulation spine,
//   7.2 m wide, covered by the roof, with galleries, bridges and brick fins at both ends. One level roof, no parapet.
// - North and south faces: aluminium ribbon windows over white glazed-tile spandrels, a tapered concrete sunshade at
//   every floor and the roof, brick fins at the ends. The north wing stands on white pilotis over a breezeway into
//   the court; the south face has four ribbon floors.
// - East and west faces and the court's north and south faces: orange-red brick with deep punched windows in a
//   checkerboard (shifted half a pitch every other floor) and full-height recessed stack-bond strips at every jamb.
//   The west ground floor is the 1962 storefront infill.
// - Court: paved lower court (concrete squares framed by dark brick bands), a raised lawn terrace on the east with a
//   hedge and a stair, the open loggia (galleries, white columns, black pipe rails, waffle soffits), stacked porches
//   on the west with the 1998 elevator tower, the ginkgo in the north-east corner.
// - North apron: paved plaza in front of the breezeway behind a brick planter wall, two stairs down to Skiles
//   Walkway, lanterns; landings at both ends of the spine at L1.
// One merged mesh, one material: brick coursing, tiles, mullions, sashes, paving and night light are painted in the
// fragment shader from a per-vertex surface kind. Built in a local frame (s east, t south) turned 0.55 degrees like
// the OSM outline, origin at its north-west corner.

export const meta = {
  key: 'skiles',
  name: 'Skiles Classroom Building',
  osmIds: ['r302115'],
  anchor: [100, 116],
  facts: [
    'Accepted November 1959; architect Thomas Bradbury',
    'Named in 1964 for math professor and dean W. V. Skiles',
    'Home of the School of Mathematics and LMC',
    'The courtyard ginkgo turns gold every fall',
  ],
};

// Surface kinds painted by the shader.
const K = { PLAIN: 0, BRICK: 1, RIB: 2, WIN: 3, WAFFLE: 4, PAVE: 5, LAWN: 6, ROOF: 7, TERR: 8, SIGN: 9, STORE: 10, LEAF: 11 };
// Local frame: s east, t south, origin at the outline's north-west corner, turned 0.55 degrees clockwise.
const ROT = Math.atan2(0.8, 84), CA = Math.cos(ROT), SA = Math.sin(ROT), OX = 57.9, OZ = 88.5;
// Plan (m): outer ring, court, spine, east block.
const SE = 84.05, TS = 55.7;               // east face, south face
const CW = 15.3, CE = 57.8, CN = 15.05, CS = 40.7;   // court: west, east (loggia line), north, south
const SPE = 65.0;                          // spine east side = east block west face
const PW = 13.3;                           // west porches: wall line (porch slabs reach the court line CW)
const BW = 41.0;                           // breezeway east wall and terrace retaining wall
// Levels: G at grade on the west, floors 3.7 m apart, one level roof and a 0.55 m fascia.
const G = 7.1, FF = 3.7, L = (f) => G + f * FF, RF = G + 4 * FF, FT = RF + 0.55, SOF = L(1) - 0.22;
const rect = (s0, s1, t0, t1) => [s0, t0, s1, t0, s1, t1, s0, t1];

const BRICK = '#B4704F', BRICK_CT = '#BF8164', BRICK_LOW = '#8F5440', WHITE = '#E8E6E0', SLAB_TOP = '#C9C8C3';
const SLAB_EDGE = '#A9A7A1', SLAB_SOF = '#D0D0CC', FASCIA = '#E2E1DC', BLACK = '#1E2124', CONC = '#B9B4A8';

export async function build(ctx) {
  const { THREE, look } = ctx;
  const fine = (ctx.quality?.detail ?? 1) >= 0.7;
  const wx = (s, t) => OX + s * CA - t * SA, wz = (s, t) => OZ + s * SA + t * CA;
  const hL = (s, t) => ctx.heightAt(wx(s, t), wz(s, t));
  const W = (r) => { const o = new Float32Array(r.length); for (let i = 0; i < r.length; i += 2) { o[i] = wx(r[i], r[i + 1]); o[i + 1] = wz(r[i], r[i + 1]); } return o; };
  const span = (s0, s1, t0, t1, f) => { let m = f === Math.max ? -Infinity : Infinity; for (let s = s0; s <= s1 + 1e-6; s += Math.max(0.5, (s1 - s0) / 12)) for (let t = t0; t <= t1 + 1e-6; t += Math.max(0.5, (t1 - t0) / 12)) m = f(m, hL(s, t)); return m; };
  const YB = span(-2, SE + 2, -2, TS + 2, Math.min) - 1.5;   // wall bottoms below grade
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ------------------------------------------------------------------ vertex writer (one merged mesh)
  const B = { p: [], n: [], c: [], a: [], q: [], i: [], nv: 0 };
  let col = [255, 255, 255], kind = K.PLAIN, zP = 0, prm = [0, 0, 0, 0];
  const style = (k, hex, z = 0, q = [0, 0, 0, 0]) => {
    kind = k; zP = z; col = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16));
    prm = q.map((x) => Math.round(Math.max(0, Math.min(1, x)) * 255));
  };
  // Vertex at local (s, y, t) with a local normal; u, v feed the shader (along-surface metres, height above G).
  function vx(s, y, t, ns, ny, nt, u, v) {
    B.p.push(wx(s, t), y, wz(s, t)); B.n.push(ns * CA - nt * SA, ny, ns * SA + nt * CA); B.c.push(col[0], col[1], col[2]);
    B.a.push(u, v, zP, kind); B.q.push(prm[0], prm[1], prm[2], prm[3]);
    return B.nv++;
  }
  // Triangle wound so its face normal agrees with the first vertex's normal.
  function tri(a, b, c) {
    const P = B.p, N = B.n, ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx2 = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
    const d = (uy * vz - uz * vy) * N[a * 3] + (uz * vx2 - ux * vz) * N[a * 3 + 1] + (ux * vy - uy * vx2) * N[a * 3 + 2];
    if (d < 0) B.i.push(a, c, b); else B.i.push(a, b, c);
  }
  // Planar quad (local corners [s, y, t] in order), normal (Newell) turned toward `hint`. uv: optional [u, v] per corner.
  function quad(pts, hint, uv) {
    let nx = 0, ny = 0, nz = 0;
    for (let k = 0; k < 4; k++) {
      const p = pts[k], q = pts[(k + 1) % 4];
      nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const v = pts.map((p, k) => vx(p[0], p[1], p[2], nx, ny, nz, uv ? uv[k][0] : p[0] + p[2], uv ? uv[k][1] : p[1] - G));
    tri(v[0], v[1], v[2]); tri(v[0], v[2], v[3]);
  }
  // Vertical wall a -> b (outward normal (dt, -ds)), world y0..y1; u runs from u0 along the wall.
  function wallY(as, at, bs, bt, y0, y1, u0 = 0) {
    const ds = bs - as, dt = bt - at, len = Math.hypot(ds, dt);
    if (len < 0.01 || y1 <= y0) return;
    const ns = dt / len, nt = -ds / len;
    const a = vx(as, y0, at, ns, 0, nt, u0, y0 - G), b = vx(bs, y0, bt, ns, 0, nt, u0 + len, y0 - G);
    const c = vx(bs, y1, bt, ns, 0, nt, u0 + len, y1 - G), d = vx(as, y1, at, ns, 0, nt, u0, y1 - G);
    tri(a, b, c); tri(a, c, d);
  }
  // Horizontal polygon (flat local ring, optional holes); u, v = s, t.
  function hpoly(r, y, up = true, holes = []) {
    const V = (q) => { const o = []; for (let i = 0; i < q.length; i += 2) o.push(new THREE.Vector2(q[i], q[i + 1])); return o; };
    const pts = V(r), hs = holes.map(V), ny = up ? 1 : -1, base = B.nv;
    for (const p of [pts, ...hs].flat()) vx(p.x, y, p.y, 0, ny, 0, p.x, p.y);
    for (const t of THREE.ShapeUtils.triangulateShape(pts, hs)) tri(base + t[0], base + t[1], base + t[2]);
  }
  const hq = (s0, s1, t0, t1, y, up = true) => hpoly(rect(s0, s1, t0, t1), y, up);
  // Axis-aligned box; faces by letter: N (-t), E (+s), S (+t), W (-s), T (top), B (bottom).
  function blk(s0, s1, t0, t1, y0, y1, f = 'NESWT') {
    if (f.includes('N')) wallY(s0, t0, s1, t0, y0, y1);
    if (f.includes('E')) wallY(s1, t0, s1, t1, y0, y1);
    if (f.includes('S')) wallY(s1, t1, s0, t1, y0, y1);
    if (f.includes('W')) wallY(s0, t1, s0, t0, y0, y1);
    if (f.includes('T')) hq(s0, s1, t0, t1, y1, true);
    if (f.includes('B')) hq(s0, s1, t0, t1, y0, false);
  }
  // Upright cylinder (flat facets), optional top cap.
  function cyl(s, t, r, y0, y1, sides, top = false) {
    const ring = [];
    for (let k = 0; k < sides; k++) { const a = (k / sides) * Math.PI * 2; ring.push(s + Math.cos(a) * r, t + Math.sin(a) * r); }
    for (let k = 0; k < sides; k++) { const j = (k + 1) % sides; wallY(ring[k * 2], ring[k * 2 + 1], ring[j * 2], ring[j * 2 + 1], y0, y1); }
    if (top) hpoly(ring, y1, true);
  }
  // Paving draped on the ground (vertices every ~2.5 m): y = max(floor, ground + lift).
  function drape(s0, s1, t0, t1, floor, lift = 0.05) {
    const ns = Math.max(1, Math.ceil((s1 - s0) / 2.5)), nt = Math.max(1, Math.ceil((t1 - t0) / 2.5)), base = B.nv;
    for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) {
      const s = s0 + ((s1 - s0) * i) / ns, t = t0 + ((t1 - t0) * j) / nt;
      vx(s, Math.max(floor, hL(s, t) + lift), t, 0, 1, 0, s, t);
    }
    for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) {
      const a = base + j * (ns + 1) + i, b = a + 1, c = a + ns + 1, d = c + 1;
      tri(a, c, b); tri(b, c, d);
    }
  }

  // ------------------------------------------------------------------ facade builders
  // Frame of a wall a -> b: unit direction e, outward normal n; P(u, y, depth) is a local point (depth > 0 = inward).
  const frame = (a, b) => {
    const ds = b[0] - a[0], dt = b[1] - a[1], len = Math.hypot(ds, dt), es = ds / len, et = dt / len, ns = et, nt = -es;
    return { len, es, et, ns, nt, P: (u, y, d) => [a[0] + es * u - ns * d, y, a[1] + et * u - nt * d] };
  };
  // Brick face with deep punched windows. o: { P (pitch), n (windows per floor), floors, shift (checkerboard),
  // hex, ww, wh, sill, skip(u, f) }. The window columns are every half pitch (checkerboard) or every pitch; the
  // shader draws the recessed stack-bond strips at every jamb inside the window zone, plain brick outside it.
  function brickFace(a, b, y0, y1, o = {}) {
    const F = frame(a, b), { len, P } = F, hint = [F.ns, 0, F.nt], hex = o.hex || BRICK;
    const ww = o.ww || 1.2, wh = o.wh || 1.75, sill = o.sill ?? 0.95, D = 0.3;
    const wins = [];
    let h = 0, uc = 0, zA = -1, zB = -1;
    if (o.P) {
      const shift = o.shift !== false, ncol = shift ? o.n * 2 : o.n;
      h = shift ? o.P / 2 : o.P;
      const spanW = (ncol - 1) * h + ww, uA = (len - spanW) / 2;
      uc = uA + ww / 2; zA = uA - 0.35; zB = uA + spanW + 0.35;
      for (const f of o.floors) for (let k = 0; k < ncol; k++) {
        if (shift && (k + f) % 2) continue;
        const c = uc + k * h, wy = L(f) + sill;
        if (o.skip && o.skip(c, f)) continue;
        if (wy < y0 || wy + wh > y1) continue;
        wins.push({ u0: c - ww / 2, u1: c + ww / 2, y0: wy, y1: wy + wh });
      }
    }
    // Wall: horizontal bands between window edges; in each band, runs of wall between the windows covering it.
    const ys = [...new Set([y0, y1, ...wins.flatMap((w) => [w.y0, w.y1])])].sort((p, q) => p - q);
    for (let j = 0; j + 1 < ys.length; j++) {
      const ya = ys[j], yb = ys[j + 1], cov = wins.filter((w) => w.y0 <= ya + 1e-6 && w.y1 >= yb - 1e-6);
      const us = [...new Set([0, len, ...(h ? [zA, zB] : []), ...cov.flatMap((w) => [w.u0, w.u1])])].filter((u) => u >= 0 && u <= len).sort((p, q) => p - q);
      let run = null;
      const flush = () => { if (!run) return; style(K.BRICK, hex, run.z); quad([P(run.u0, ya, 0), P(run.u1, ya, 0), P(run.u1, yb, 0), P(run.u0, yb, 0)], hint, [[run.u0 - uc, ya - G], [run.u1 - uc, ya - G], [run.u1 - uc, yb - G], [run.u0 - uc, yb - G]]); run = null; };
      for (let i = 0; i + 1 < us.length; i++) {
        const m = (us[i] + us[i + 1]) / 2;
        if (cov.some((w) => m > w.u0 && m < w.u1)) { flush(); continue; }
        const z = h && m > zA && m < zB ? h : 0;
        if (run && run.z === z) run.u1 = us[i + 1]; else { flush(); run = { u0: us[i], u1: us[i + 1], z }; }
      }
      flush();
    }
    // Recesses: sash at the back, brick jambs, precast sill (with a lip), steel lintel.
    for (const w of wins) {
      style(K.WIN, '#FFFFFF', 0, [rnd(), rnd(), 0, 0]);
      quad([P(w.u0, w.y0, D), P(w.u1, w.y0, D), P(w.u1, w.y1, D), P(w.u0, w.y1, D)], hint, [[0, 0], [ww, 0], [ww, wh], [0, wh]]);
      style(K.PLAIN, '#93583F');
      quad([P(w.u0, w.y0, 0), P(w.u0, w.y0, D), P(w.u0, w.y1, D), P(w.u0, w.y1, 0)], [F.es, 0, F.et]);
      quad([P(w.u1, w.y0, 0), P(w.u1, w.y0, D), P(w.u1, w.y1, D), P(w.u1, w.y1, 0)], [-F.es, 0, -F.et]);
      style(K.PLAIN, '#4A4642');
      quad([P(w.u0, w.y1, 0), P(w.u1, w.y1, 0), P(w.u1, w.y1, D), P(w.u0, w.y1, D)], [0, -1, 0]);
      style(K.PLAIN, '#D2CDC2');
      quad([P(w.u0, w.y0, -0.05), P(w.u1, w.y0, -0.05), P(w.u1, w.y0, D), P(w.u0, w.y0, D)], [0, 1, 0]);
      quad([P(w.u0 - 0.08, w.y0 - 0.09, -0.05), P(w.u1 + 0.08, w.y0 - 0.09, -0.05), P(w.u1 + 0.08, w.y0, -0.05), P(w.u0 - 0.08, w.y0, -0.05)], hint);
    }
  }
  // Ribbon face (tile spandrels and aluminium ribbon windows, painted), u along the wall from a.
  function ribbonFace(a, b, y0, y1) {
    const F = frame(a, b);
    style(K.RIB, '#FFFFFF');
    quad([F.P(0, y0, 0), F.P(F.len, y0, 0), F.P(F.len, y1, 0), F.P(0, y1, 0)], [F.ns, 0, F.nt], [[0, y0 - G], [F.len, y0 - G], [F.len, y1 - G], [0, y1 - G]]);
  }
  // Slab edge projecting `proj` from wall a -> b: flat top at yTop, front face hEdge tall, soffit from yTop - hWall at
  // the wall to the front face's bottom. Used for the tapered sunshades and the roof fascia.
  function slab(a, b, proj, yTop, hEdge, hWall, front = SLAB_EDGE, ends = false) {
    const F = frame(a, b), { P, len } = F, d = -proj;
    style(K.PLAIN, SLAB_TOP); quad([P(0, yTop, 0), P(len, yTop, 0), P(len, yTop, d), P(0, yTop, d)], [0, 1, 0]);
    style(K.PLAIN, front); quad([P(0, yTop - hEdge, d), P(len, yTop - hEdge, d), P(len, yTop, d), P(0, yTop, d)], [F.ns, 0, F.nt]);
    style(K.PLAIN, SLAB_SOF); quad([P(0, yTop - hWall, 0), P(len, yTop - hWall, 0), P(len, yTop - hEdge, d), P(0, yTop - hEdge, d)], [0, -1, 0]);
    if (ends) for (const [u, sg] of [[0, -1], [len, 1]]) {
      const p = [P(u, yTop - hWall, 0), P(u, yTop - hEdge, d), P(u, yTop, d), P(u, yTop, 0)];
      quad(p, [F.es * sg, 0, F.et * sg]);
    }
  }
  const sunshades = (a, b, levels) => levels.forEach((y) => slab(a, b, 1.07, y, 0.08, 0.22));
  const roofEdge = (a, b, proj) => slab(a, b, proj, FT, 0.55, 0.55, FASCIA);
  // Black pipe rail from a to b (local [s, t]) at floor y: top and mid rails, posts every 2.4 m.
  function rail(a, b, y, hex = BLACK) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), es = (b[0] - a[0]) / len, et = (b[1] - a[1]) / len, ns = et * 0.025, nt = -es * 0.025;
    style(K.PLAIN, hex);
    for (const h of [1.0, 0.5]) {
      const s0 = a[0], t0 = a[1], s1 = b[0], t1 = b[1];
      quad([[s0 - ns, y + h + 0.05, t0 - nt], [s1 - ns, y + h + 0.05, t1 - nt], [s1 + ns, y + h + 0.05, t1 + nt], [s0 + ns, y + h + 0.05, t0 + nt]], [0, 1, 0]);
      quad([[s0 + ns, y + h, t0 + nt], [s1 + ns, y + h, t1 + nt], [s1 + ns, y + h + 0.05, t1 + nt], [s0 + ns, y + h + 0.05, t0 + nt]], [et, 0, -es]);
      quad([[s0 - ns, y + h, t0 - nt], [s1 - ns, y + h, t1 - nt], [s1 - ns, y + h + 0.05, t1 - nt], [s0 - ns, y + h + 0.05, t0 - nt]], [-et, 0, es]);
    }
    // Every rail is axis-aligned, so a thin box stops the player; its bottom sits just above the floor.
    solid(rect(Math.min(a[0], b[0]) - 0.06, Math.max(a[0], b[0]) + 0.06, Math.min(a[1], b[1]) - 0.06, Math.max(a[1], b[1]) + 0.06),
      y + 1.05, y + 0.05, `rail${a[0].toFixed(1)}_${a[1].toFixed(1)}_${y.toFixed(1)}`, false);
    if (!fine) return;
    const n = Math.max(1, Math.round(len / 2.4));
    for (let k = 0; k <= n; k++) {
      const s = a[0] + es * (len * k) / n, t = a[1] + et * (len * k) / n;
      blk(s - 0.025, s + 0.025, t - 0.025, t + 0.025, y, y + 1.05, 'NESW');
    }
  }
  // Cable rail: the same frame in galvanised grey.
  const cableRail = (a, b, y) => rail(a, b, y, '#8E9296');
  // Black campus lantern on a post (about 4 m).
  function lamp(s, t, y) {
    style(K.PLAIN, BLACK);
    cyl(s, t, 0.1, y, y + 0.5, 6);
    cyl(s, t, 0.06, y + 0.5, y + 3.4, 6);
    style(K.PLAIN, '#D9CFBD', 0, [1, 0, 0, 0]);
    cyl(s, t, 0.19, y + 3.4, y + 3.85, 6);
    style(K.PLAIN, BLACK);
    cyl(s, t, 0.25, y + 3.85, y + 3.97, 6, true);
  }

  const C = ctx.collide, id = (s) => `skiles:${s}`;
  const solid = (r, top, bottom, name, walkable = true) => C.addPolygon(W(r), { top, bottom, id: id(name), walkable });
  const post = (s, t, r, top, bottom, name) => C.addCircle(wx(s, t), wz(s, t), r, { top, bottom, id: id(name), walkable: false }, 8);

  // ------------------------------------------------------------------ main block (west, G-L3)
  // North face: three ribbon floors on pilotis; brick fins at both ends.
  ribbonFace([0, 0], [CE, 0], SOF, RF);
  sunshades([0, 0], [CE, 0], [L(1), L(2), L(3)]);
  // Ground storey under the north ribbons: the west wing end (brick), the breezeway (open), the brick room east.
  style(K.BRICK, BRICK); wallY(0, 0, CW, 0, YB, SOF);
  wallY(BW, 0, CE, 0, YB, SOF);
  style(K.PLAIN, '#6E6C68'); { const P = frame([BW, 0], [CE, 0]).P; quad([P(9.0, G + 1.0, -0.03), P(10.6, G + 1.0, -0.03), P(10.6, G + 1.8, -0.03), P(9.0, G + 1.8, -0.03)], [0, 0, -1]); }   // louvre
  // South face: four ribbon floors, G to L3.
  style(K.PLAIN, CONC); wallY(CE, TS, 0, TS, YB, G - 0.2);
  ribbonFace([CE, TS], [0, TS], G - 0.2, RF);
  sunshades([CE, TS], [0, TS], [L(1), L(2), L(3)]);
  // West face: brick checkerboard over the 1962 storefront.
  style(K.PLAIN, CONC); wallY(0, TS, 0, 0, YB, G);
  style(K.STORE, '#FFFFFF'); wallY(0, TS, 0, 0, G, SOF);
  brickFace([0, TS], [0, 0], SOF, RF, { P: 3.45, n: 12, floors: [1, 2, 3] });
  // Court faces: north wing (on pilotis), south wing (four floors; its east end is behind the terrace).
  brickFace([CE, CN], [CW, CN], SOF, RF, { P: 3.45, n: 12, floors: [1, 2, 3], hex: BRICK_CT });
  brickFace([CW, CS], [CE, CS], YB + 1, RF, { P: 3.45, n: 12, floors: [0, 1, 2, 3], hex: BRICK_CT, skip: (u, f) => f === 0 && CW + u > BW - 1.5 });
  // Wing ends facing the spine (L1 up; below them the spine floor and the brick room).
  style(K.BRICK, BRICK_CT); wallY(CE, 0, CE, CN, L(1), RF); wallY(CE, CS, CE, TS, L(1), RF);
  // Fins at the ends of the ribbon faces.
  style(K.BRICK, BRICK);
  for (const [s0, s1] of [[0, 0.6], [CE - 0.6, CE], [SPE, SPE + 0.6], [SE - 0.6, SE]]) {
    // 3 cm over the roof fascia so the two tops do not z-fight. The north fins reach down into the light well.
    blk(s0, s1, -1.12, 0, YB, FT + 0.03, 'NEWT');
    blk(s0, s1, TS, TS + 1.12, s0 < CE ? YB : L(1) - 0.6, FT + 0.03, 'SEWT');
  }

  // ------------------------------------------------------------------ breezeway under the north wing
  // A flat cream soffit with round downlights (x = 1 tells the shader to skip the coffers).
  style(K.WAFFLE, '#E6E1D3', 0, [1, 0, 0, 0]); hq(CW, BW, 0, CN, SOF, false);
  style(K.BRICK, BRICK_CT); wallY(CW, 0, CW, CN, YB + 1, SOF); wallY(BW, CN, BW, 0, YB + 1, SOF);
  wallY(CE, CN, BW, CN, YB + 1, SOF);   // the brick room's court wall, under the north wing
  style(K.PLAIN, WHITE);
  const PIL = [];
  for (const s of [21.48, 28.64, 35.8]) for (const t of [1.6, 8.0, CN - 0.35]) PIL.push([s, t, G, SOF]);
  // West porches: white columns full height; loggia: columns from the terrace to the roof.
  for (const t of [15.7, 27.9, 34.3, 40.3]) PIL.push([CW - 0.3, t, G, RF]);
  for (const t of [15.5, 21.9, 28.3, 34.7, 40.3]) PIL.push([CE + 0.3, t, L(1), RF]);
  PIL.forEach(([s, t, y0, y1], k) => { cyl(s, t, 0.2, y0, y1, 10); post(s, t, 0.2, y1, y0 - 0.5, `col${k}`); });

  // ------------------------------------------------------------------ west porches and the elevator tower
  style(K.STORE, '#FFFFFF'); wallY(PW, CN, PW, CS, G, L(1) - 0.3);
  style(K.BRICK, BRICK_CT); wallY(CW, CN, PW, CN, G, RF); wallY(PW, CS, CW, CS, G, RF);   // porch end walls
  brickFace([PW, CN], [PW, CS], L(1) - 0.3, RF, { P: 3.2, n: 8, floors: [1, 2, 3], shift: false, hex: BRICK_CT, wh: 2.1, sill: 0.4 });
  for (const f of [1, 2, 3]) {
    const y = L(f);
    style(K.TERR, '#D9D4CA'); hq(PW, CW, CN, CS, y);
    style(K.WAFFLE, WHITE); hq(PW, CW, CN, CS, y - 0.3, false);
    style(K.PLAIN, WHITE); wallY(CW, CN, CW, CS, y - 0.3, y);
    rail([CW - 0.1, CN], [CW - 0.1, 20.6], y); rail([CW - 0.1, 23.0], [CW - 0.1, CS], y);
    solid(rect(PW, CW, CN, CS), y, y - 0.3, `porch${f}`);
  }
  style(K.WAFFLE, WHITE); hq(PW, CW, CN, CS, RF, false);
  // Elevator tower (1998): brick corners, buff panels, a white cap about 1 m over the roof.
  style(K.BRICK, BRICK_CT); blk(CW, 16.6, 20.75, 22.85, G, RF, 'NS');
  blk(16.6, 19.7, 20.2, 23.6, G, RF + 1.0, 'NESW');
  style(K.PLAIN, '#D8CCB4');
  wallY(17.15, 20.17, 19.15, 20.17, G + 0.4, RF + 0.6); wallY(19.73, 20.75, 19.73, 23.05, G + 0.4, RF + 0.6); wallY(19.15, 23.63, 17.15, 23.63, G + 0.4, RF + 0.6);
  style(K.PLAIN, WHITE); blk(16.5, 19.8, 20.1, 23.7, RF + 1.0, RF + 1.4, 'NESWTB');
  for (const f of [1, 2, 3]) blk(16.55, 19.75, 20.15, 23.65, L(f) - 0.25, L(f) + 0.05, 'NESW');
  solid(rect(CW, 19.7, 20.2, 23.6), RF + 1.4, YB, 'tower');

  // ------------------------------------------------------------------ spine (open slot between the blocks)
  // Floor at L1 (the plinth below it is earth and brick), galleries on the west side at L2 and L3 with two bridges
  // across, the tall brick wall of the east block opposite, the roof over all of it.
  style(K.BRICK, BRICK); wallY(CE, 0, SPE, 0, YB, L(1)); wallY(SPE, TS, CE, TS, YB, L(1));
  // The spine floor; near its ends the ground (which reaches L1 there) rises over it, so the floor follows it up.
  style(K.TERR, '#D9D4CA'); hq(CE, SPE, CN, CS, L(1)); drape(CE, SPE, 0, CN, L(1), 0.05); drape(CE, SPE, CS, TS, L(1), 0.05);
  style(K.BRICK, BRICK_CT); wallY(SPE, TS, SPE, 0, L(1), RF);
  const BR = [[6.0, 9.0], [46.5, 49.5]];
  for (const f of [2, 3]) {
    const y = L(f);
    style(K.TERR, '#D9D4CA'); hq(CE, 61, 0, TS, y);
    style(K.WAFFLE, WHITE); hq(CE, 61, 0, TS, y - 0.3, false);
    style(K.PLAIN, WHITE); wallY(CE, CS, CE, CN, y - 0.3, y); wallY(61, 0, 61, TS, y - 0.3, y); wallY(CE, 0, 61, 0, y - 0.3, y); wallY(61, TS, CE, TS, y - 0.3, y);
    for (const [t0, t1] of BR) {
      style(K.TERR, '#D9D4CA'); hq(61, SPE, t0, t1, y);
      style(K.WAFFLE, WHITE); hq(61, SPE, t0, t1, y - 0.3, false);
      style(K.PLAIN, WHITE); wallY(61, t0, SPE, t0, y - 0.3, y); wallY(SPE, t1, 61, t1, y - 0.3, y);
      rail([61, t0 + 0.05], [SPE, t0 + 0.05], y); rail([61, t1 - 0.05], [SPE, t1 - 0.05], y);
      solid(rect(61, SPE, t0, t1), y, y - 0.3, `bridge${f}${t0}`);
    }
    rail([CE + 0.1, CN], [CE + 0.1, CS], y);
    // Slot-side rail, open at the bridges and at this floor's stair landing; end rails close the gallery's ends.
    const land = f === 2 ? [22.5, 24] : [30, 31.5];
    for (const [a, b] of [[0, BR[0][0]], [BR[0][1], BR[1][0]], [BR[1][1], TS]].flatMap(([a, b]) => (a < land[0] && b > land[1] ? [[a, land[0]], [land[1], b]] : [[a, b]]))) rail([60.9, a], [60.9, b], y);
    rail([CE, 0.05], [61, 0.05], y); rail([CE, TS - 0.05], [61, TS - 0.05], y);
    solid(rect(CE, 61, 0, TS), y, y - 0.3, `gallery${f}`);
  }
  // Open double stair in the slot: L1 up to an L2 landing (north), then on up to an L3 landing (south); the landings
  // join the west galleries.
  for (const [f, s0, s1, tA, tB] of [[1, 61.1, 62.9, 30.0, 24.0], [2, 63.1, 64.9, 24.0, 30.0]]) {
    const n = 21, rise = FF / n, dir = Math.sign(tB - tA), run = Math.abs(tB - tA) / n;
    for (let k = 0; k < n - 1; k++) {
      const y = L(f) + rise * (k + 1), ta = tA + dir * run * k, tb = ta + dir * run, t0 = Math.min(ta, tb), t1 = Math.max(ta, tb);
      style(K.TERR, '#A9A49A'); blk(s0, s1, t0, t1, y - rise, y, dir < 0 ? 'S' : 'N');
      style(K.TERR, '#D3CEC4'); blk(s0, s1, t0, t1, y - rise, y, 'TB');
      solid(rect(s0, s1, t0, t1), y, y - 0.25, `sp${f}-${k}`);
    }
    // Steel stringers under the tread nosings on both sides of the flight.
    style(K.PLAIN, '#5A5D60');
    for (const s of [s0 - 0.02, s1 + 0.02]) quad([[s, L(f) - 0.25, tA], [s, L(f + 1) - 0.25, tB], [s, L(f + 1), tB], [s, L(f), tA]], [s < s1 ? -1 : 1, 0, 0]);
    const yl = L(f + 1), l0 = dir < 0 ? tB - 1.5 : tB, l1 = dir < 0 ? tB : tB + 1.5;
    style(K.TERR, '#D9D4CA'); hq(61, SPE, l0, l1, yl);
    style(K.WAFFLE, WHITE); hq(61, SPE, l0, l1, yl - 0.3, false);
    style(K.PLAIN, WHITE); wallY(61, l0, SPE, l0, yl - 0.3, yl); wallY(SPE, l1, 61, l1, yl - 0.3, yl);
    solid(rect(61, SPE, l0, l1), yl, yl - 0.3, `splanding${f}`);
    // Rails on the landing's open edge (over the stairwell); the flight arriving from the north leaves its own gap.
    if (dir < 0) rail([61, l0 + 0.05], [SPE, l0 + 0.05], yl);
    else { rail([61, l0 + 0.05], [s0 - 0.1, l0 + 0.05], yl); rail([SPE, l1 - 0.05], [61, l1 - 0.05], yl); }
  }
  style(K.WAFFLE, WHITE); hq(CE, SPE, 0, TS, RF, false);
  // Loggia sign hung under the L2 gallery, facing the court.
  style(K.PLAIN, '#3A3D40'); blk(CE - 0.06, CE + 0.02, 25.0, 30.5, L(2) - 0.78, L(2) - 0.3, 'NSB');
  style(K.SIGN, '#FFFFFF');
  quad([[CE - 0.07, L(2) - 0.75, 25.05], [CE - 0.07, L(2) - 0.75, 30.45], [CE - 0.07, L(2) - 0.33, 30.45], [CE - 0.07, L(2) - 0.33, 25.05]], [-1, 0, 0],
    [[0.3, 0.891], [1, 0.891], [1, 1], [0.3, 1]]);

  // ------------------------------------------------------------------ east block (L1-L3, set in the hill)
  // The ground here is higher than the real light wells, so the north and south ribbons start on a concrete plinth
  // just above the local grade (and lose the L1 sunshade where it would be buried).
  const eN = Math.max(SOF, span(SPE, SE, -1.2, 0, Math.max) + 0.15), eS = Math.max(SOF, span(SPE, SE, TS, TS + 1.2, Math.max) + 0.15);
  style(K.PLAIN, CONC);
  wallY(SPE, 0, SE, 0, YB, eN); wallY(SE, 0, SE, TS, YB, SOF); wallY(SE, TS, SPE, TS, YB, eS);
  ribbonFace([SPE, 0], [SE, 0], eN, RF);
  sunshades([SPE, 0], [SE, 0], [L(1), L(2), L(3)].filter((y) => y > eN));
  ribbonFace([SE, TS], [SPE, TS], eS, RF);
  sunshades([SE, TS], [SPE, TS], [L(1), L(2), L(3)].filter((y) => y > eS));
  brickFace([SE, 0], [SE, TS], SOF, RF, { P: 2.9, n: 12, floors: [1, 2, 3] });

  // ------------------------------------------------------------------ roof
  style(K.ROOF, '#9C9389'); hpoly(rect(0, SE, 0, TS), FT, true, [[CW, CN, CW, CS, CE, CS, CE, CN]]);
  roofEdge([0, 0], [SE, 0], 1.07);
  roofEdge([SE, TS], [0, TS], 1.07);
  roofEdge([0, TS], [0, 0], 0.25);
  roofEdge([SE, 0], [SE, TS], 0.25);
  roofEdge([CE, CN], [CW, CN], 0.2);
  roofEdge([CW, CS], [CE, CS], 0.2);
  style(K.PLAIN, FASCIA); wallY(CW, CN, CW, CS, RF, FT); wallY(CE, CS, CE, CN, RF, FT);
  // Brick chiller penthouse on the east block, mushroom vents, two condensers.
  // Penthouse: a solid brick upper band over a recessed dark louvre storey, and a brick roof-access hut on the west.
  style(K.BRICK, BRICK); blk(70.0, 78.5, 24.85, 30.85, FT + 2.0, FT + 4.0, 'NESWB');
  style(K.ROOF, '#8C857C'); hq(70.0, 78.5, 24.85, 30.85, FT + 4.0);
  style(K.PLAIN, '#3E3E3C'); blk(70.5, 78.0, 25.35, 30.35, FT - 0.05, FT + 2.0, 'NESW');
  style(K.BRICK, BRICK); blk(67.6, 69.95, 26.6, 29.1, FT - 0.05, FT + 2.6, 'NESWT');
  style(K.PLAIN, '#4A4642'); wallY(67.57, 28.4, 67.57, 27.3, FT, FT + 2.1);   // door
  solid(rect(70.0, 78.5, 24.85, 30.85), FT + 4.0, FT - 0.2, 'penthouse'); solid(rect(67.6, 69.95, 26.6, 29.1), FT + 2.6, FT - 0.2, 'roof-hut');
  if (fine) {
    for (const [s, t] of [[7, 6], [30, 7], [50, 48], [8, 45], [76, 8], [78, 47]]) {
      style(K.PLAIN, '#B5B3AE'); cyl(s, t, 0.3, FT, FT + 0.55, 8); style(K.PLAIN, '#C8C6C0'); cyl(s, t, 0.5, FT + 0.55, FT + 0.8, 8, true);
    }
    style(K.PLAIN, '#C9C7C1'); blk(36, 37.8, 5, 6.2, FT, FT + 1.1); blk(74, 75.8, 40, 41.2, FT, FT + 1.1);
  }

  // ------------------------------------------------------------------ courtyard
  // Lower court (and the porch floors) at G, the breezeway floor, the north plaza: paving draped where the ground rises.
  style(K.PAVE, '#8F8B83'); drape(PW, BW, CN, CS, G + 0.02, 0.06);
  style(K.TERR, '#D9D4CA'); drape(CW, BW, 0, CN, G + 0.02, 0.06);
  solid(rect(CW, BW, 0, CN), G + 0.02, G - 4, 'breezeway'); solid(rect(PW, BW, CN, CS), G + 0.02, G - 4, 'court');
  // Raised terrace on the east (the ground rises toward the east block): a planted step behind a low brick wall, then
  // the lawn at L1 behind a second wall with a clipped hedge, paving along the loggia and at the stair head.
  const BT = 46.0, T1 = G + 1.8;
  style(K.BRICK, BRICK_LOW); wallY(BW, 35.1, BW, CN, YB + 1, T1 + 0.3); wallY(BT, 35.1, BT, CN, T1 - 0.5, L(1));
  style(K.PLAIN, '#C9C3B8'); hq(BW, BW + 0.3, CN, 35.1, T1 + 0.3);
  style(K.BRICK, BRICK_LOW); wallY(BW + 0.3, CN, BW + 0.3, 35.1, T1, T1 + 0.3);
  style(K.LAWN, '#5E8A3E'); hq(BW + 0.3, BT, CN, 35.1, T1);
  style(K.LEAF, '#3F5A2E');
  for (const [t0, t1] of [[16.0, 21.5], [23.0, 27.0], [28.5, 34.4]]) blk(BW + 0.8, BT - 0.4, t0, t1, T1, T1 + 1.1);
  blk(BT + 0.1, BT + 1.0, CN + 0.6, 34.4, L(1), L(1) + 0.9);
  style(K.LAWN, '#6B9A45'); hq(BT + 1.0, CE - 2.5, CN, 34.9, L(1));
  style(K.PAVE, '#BEB8AC'); hq(BT, CE, 34.9, CS, L(1)); hq(CE - 2.5, CE, CN, 34.9, L(1)); hq(BT, BT + 1.0, CN, 34.9, L(1));
  solid(rect(BW, BT, CN, 35.1), T1, YB, 'bed');
  solid(rect(BW, BW + 0.3, CN, 35.1), T1 + 0.3, YB, 'bed-wall');
  solid(rect(BT, SPE, CN, CS), L(1), YB, 'terrace');
  solid(rect(CE, SPE, 0, TS), L(1), YB, 'spine-floor');
  solid(rect(BT + 0.1, BT + 1.0, CN + 0.6, 34.4), L(1) + 0.9, L(1), 'hedge');
  // Stair from the terrace down to the lower court (west), brick cheek on the north.
  {
    const t0 = 35.4, t1 = 40.4, rise = 0.175, run = 0.3, floor = (s) => Math.max(G + 0.02, span(s - run, s, t0, t1, Math.max) + 0.06);
    let y = L(1), s = BT, k = 0;
    while (y - rise > floor(s) + 0.04 && k < 30) {
      y -= rise;
      const s1 = s, s0 = s - run;
      style(K.TERR, '#A9A49A'); blk(s0, s1, t0, t1, G - 0.5, y, 'W');
      style(K.TERR, '#D3CEC4'); blk(s0, s1, t0, t1, G - 0.5, y, 'T');
      solid(rect(s0, s1, t0, t1), y, G - 1, `cstair${k}`);
      style(K.BRICK, BRICK_LOW); blk(s0, s1, t0 - 0.3, t0, G - 0.5, y + 0.6, 'NWT');
      s = s0; k++;
    }
    style(K.BRICK, BRICK_LOW); blk(BT, BT + 0.05, t0 - 0.3, t1, L(1), L(1) + 0.6, 'NT');
    // Close the terrace edge behind the stair (the top riser and the slot along the south wing).
    style(K.TERR, '#A9A49A'); wallY(BT, CS, BT, t0 - 0.3, G - 0.5, L(1));
    solid(rect(s, BT, t0 - 0.3, t0), L(1) + 0.6, G - 1, 'cstair-cheek', false);
  }
  // Benches.
  style(K.PLAIN, '#B7B1A6');
  for (const [s, t] of [[27.5, 29.0], [31.0, 38.8]]) { blk(s - 0.9, s + 0.9, t - 0.25, t + 0.25, G, G + 0.45); solid(rect(s - 0.9, s + 0.9, t - 0.25, t + 0.25), G + 0.45, G - 0.5, `bench${s}`); }

  // ------------------------------------------------------------------ north plaza, stairs to the walkway, landings
  // The plaza runs at G from the west end to the breezeway's east wall and out to Skiles Walkway. Its north edge is a
  // brick retaining wall standing on the walkway paving (PF) with a shrub planter behind it and a cable rail along the
  // plaza (NP). The west part of that wall is the M3 mural (sculptures.js, world x 60.8..73.2 at z 78.3, local s MUR),
  // whose own planter ends at NP, so the planter here skips it. Two stairs are cut back into the plaza between cheeks.
  const PF = -10.2, NP = -7.8, MUR = [2.7, 15.3];
  // Parts of [a, b] left after taking out the `cut` intervals.
  const free = (a, b, cut) => {
    const out = [];
    let s = a;
    for (const [c0, c1] of [...cut].sort((p, q) => p[0] - q[0])) { if (c0 > s) out.push([s, Math.min(c0, b)]); s = Math.max(s, c1); }
    if (b > s) out.push([s, b]);
    return out.filter(([p, q]) => q - p > 0.05);
  };
  const stairs = [[15.6, 18.6], [37.8, 40.8]].map(([g0, g1]) => {
    const wk = span(g0, g1, PF - 0.6, PF, Math.min),   // lowest walkway point, so no first step is too tall
      n = Math.max(2, Math.round((G + 0.02 - wk) / 0.16));
    return { g0, g1, n, rise: (G + 0.02 - wk) / n, top: PF + (n - 1) * 0.3 };
  });
  const cuts = stairs.map((q) => [q.g0 - 0.3, q.g1 + 0.3]);
  // Plaza paving (and its collider) over [a, b] from t0 to the building.
  const plaza = (a, b, t0) => {
    style(K.PAVE, '#C4BEB2'); drape(a, b, t0, 0, G + 0.02, 0.06);
    solid(rect(a, b, t0, 0), G + 0.02, G - 4, `plaza${a.toFixed(1)}`);
  };
  for (const [a, b] of free(0, BW, cuts)) plaza(a, b, NP);
  stairs.forEach((q, i) => plaza(cuts[i][0], Math.min(cuts[i][1], BW), q.top));
  style(K.BRICK, BRICK_LOW);
  wallY(0, NP, MUR[1], NP, YB + 2, G + 0.02);                                  // behind the mural's planter
  wallY(0, 0, 0, NP, YB + 2, G + 0.02); wallY(BW, PF, BW, 0, YB + 2, G + 0.02);   // west and east plaza edges
  for (const [a, b] of free(0, BW, [MUR, ...cuts])) {
    // Retaining wall on the walkway, shrubs behind it, a low curb on the plaza side.
    const lo = span(a, b, PF - 0.3, NP, Math.min) - 0.3;
    style(K.BRICK, BRICK_LOW); blk(a, b, PF, PF + 0.3, lo, G + 0.45, 'NEWT'); wallY(b, NP, a, NP, G, G + 0.4);
    style(K.LEAF, '#4A6634'); blk(a + 0.05, b - 0.05, PF + 0.35, NP - 0.05, G + 0.2, G + 0.85, 'NESWT');
    solid(rect(a, b, PF, NP), G + 0.85, lo - 1, `nplanter${a.toFixed(1)}`);
  }
  for (const [a, b] of free(0, BW, cuts)) cableRail([a, NP + 0.1], [b, NP + 0.1], G + 0.02);
  for (const { g0, g1, n, rise, top } of stairs) {
    // Treads from the plaza edge down to the walkway, between brick cheeks.
    for (let k = 0; k < n - 1; k++) {
      const t1 = top - k * 0.3, t0 = t1 - 0.3, y = G + 0.02 - rise * (k + 1), lo = span(g0, g1, t0, t1, Math.min) - 0.3;
      style(K.TERR, '#C9C4BA'); blk(g0, g1, t0, t1, lo, y, 'NT');
      solid(rect(g0, g1, t0, t1), y, lo - 1, `nstair${g0}-${k}`);
    }
    const lo = span(g0 - 0.3, g1 + 0.3, PF, top, Math.min) - 0.3;
    style(K.BRICK, BRICK_LOW); blk(g0 - 0.3, g0, PF, top, lo, G + 0.45, 'NEWT'); blk(g1, g1 + 0.3, PF, top, lo, G + 0.45, 'NEWT');
    solid(rect(g0 - 0.3, g0, PF, top), G + 0.45, lo - 1, `ncheek${g0}`, false); solid(rect(g1, g1 + 0.3, PF, top), G + 0.45, lo - 1, `ncheek${g1}`, false);
    ctx.treeless.push(W(rect(g0 - 0.5, g1 + 0.5, PF - 1.5, top)));
  }
  // Bike racks (inverted U hoops) on the west part of the plaza.
  if (fine) {
    style(K.PLAIN, '#6B6E71');
    for (let k = 0; k < 6; k++) {
      const s = 3.0 + k * 1.0;
      blk(s - 0.03, s + 0.03, -6.6, -6.55, G, G + 0.85, 'NESW'); blk(s - 0.03, s + 0.03, -5.85, -5.8, G, G + 0.85, 'NESW');
      blk(s - 0.03, s + 0.03, -6.6, -5.8, G + 0.85, G + 0.9, 'NESWT');
    }
    solid(rect(2.9, 8.1, -6.6, -5.8), G + 0.9, G, 'bikes', false);
  }
  // Brick planter with shrubs on the plaza; lanterns along its edge. (The building ID monument beside it is part of
  // the campus sign system: gt_signs.js / _signs.js.)
  style(K.BRICK, BRICK_LOW); blk(23.5, 31.5, -4.3, -2.6, G, G + 0.6, 'NESW');
  style(K.LEAF, '#4A6634'); blk(23.7, 31.3, -4.1, -2.8, G + 0.6, G + 1.1);
  solid(rect(23.5, 31.5, -4.3, -2.6), G + 0.6, G - 1, 'planter');
  for (const [s, t, y] of [[20.5, -4.0, G + 0.02], [33.0, -4.0, G + 0.02], [63.0, -4.4, Math.max(L(1), hL(63, -4.4) + 0.05)]]) { lamp(s, t, y); post(s, t, 0.12, y + 4, y - 1, `lamp${s}`); }
  // Spine landings at L1 (paving follows the ground where it is higher). The north one is a deck over the sunken
  // entrance plaza (ground lowered to about 9.2 in data.js): cable rails on its open edges, the granite stair below.
  style(K.PAVE, '#C4BEB2'); drape(CE, SPE, -5, 0, L(1), 0.05); drape(CE, SPE, TS, TS + 3, L(1), 0.05);
  style(K.BRICK, BRICK_LOW); wallY(CE, -5, SPE, -5, YB + 2, L(1)); wallY(CE, 0, CE, -5, YB + 2, L(1)); wallY(SPE, -5, SPE, 0, YB + 2, L(1));
  wallY(CE, TS + 3, CE, TS, YB + 2, L(1)); wallY(SPE, TS, SPE, TS + 3, YB + 2, L(1)); wallY(SPE, TS + 3, CE, TS + 3, YB + 2, L(1));
  solid(rect(CE, SPE, -5, 0), L(1), YB, 'landing-n'); solid(rect(CE, SPE, TS, TS + 3), L(1), YB, 'landing-s');
  ctx.treeless.push(W(rect(CE - 0.5, SPE + 0.5, TS, TS + 4)));
  {
    // North spine stair: 12 granite risers, 4 m wide, from the plaza up to the deck, between sloped brick cheeks.
    const S0 = 59.4, S1 = 63.4, YP = 9.2, n = 12, rise = (L(1) - YP) / n, run = 0.3, tF = -5 - (n - 1) * run;
    for (let k = 1; k < n; k++) {
      const t1 = -5 - (k - 1) * run, t0 = t1 - run, y = L(1) - rise * k;
      style(K.TERR, '#A7A39C'); blk(S0, S1, t0, t1, YP - 0.3, y, 'NT');
      solid(rect(S0, S1, t0, t1), y, YP - 1, `nsp-${k}`);
    }
    style(K.BRICK, BRICK_LOW);
    for (const [a, b] of [[S0 - 0.3, S0], [S1, S1 + 0.3]]) {
      // Cheek: top falls with the nosings, 0.45 m over them; the box collider steps with the treads.
      const yT = L(1) + 0.45, yF = YP + rise + 0.45, yb = YP - 0.3;
      quad([[a, yT, -5], [b, yT, -5], [b, yF, tF], [a, yF, tF]], [0, 1, 0]);
      for (const sx of [a, b]) quad([[sx, yb, -5], [sx, yb, tF], [sx, yF, tF], [sx, yT, -5]], [sx === a ? -1 : 1, 0, 0]);
      quad([[a, yb, tF], [b, yb, tF], [b, yF, tF], [a, yF, tF]], [0, 0, -1]);
      for (let k = 1; k < n; k++) solid(rect(a, b, -5 - k * run, -5 - (k - 1) * run), L(1) + 0.45 - rise * (k - 1), yb - 1, `nspc${a}-${k}`, false);
    }
    cableRail([CE + 0.05, -0.2], [CE + 0.05, -4.95], L(1)); cableRail([CE + 0.05, -4.95], [S0 - 0.35, -4.95], L(1));
    cableRail([S1 + 0.35, -4.95], [SPE - 0.05, -4.95], L(1)); cableRail([SPE - 0.05, -4.95], [SPE - 0.05, -0.2], L(1));
    // Light well in front of the east block and the bank that holds Skiles Walkway up over it: a brick retaining wall
    // on the well floor (t -9) whose top follows the walkway's south edge (t about -14), a lawn top and a hedge along
    // the edge. The east bank, on the line of the east face (x 142-150), holds up the higher ground east of the
    // building and covers the slope where the lowered grid meets it.
    const bank = (a, b, t0, t1, along, name) => {
      // along: true = wall face on t1 runs along s (a..b); false = wall face on s = a runs along t (t0..t1).
      const N = Math.ceil((along ? b - a : t1 - t0) / 1.0), top = [];
      for (let i = 0; i <= N; i++) {
        const u = (along ? a : t0) + ((along ? b - a : t1 - t0) * i) / N;
        top.push(along ? span(u, u, t0, t1, Math.max) + 0.05 : span(a, b, u, u, Math.max) + 0.05);
      }
      for (let i = 0; i < N; i++) {
        const u0 = (along ? a : t0) + ((along ? b - a : t1 - t0) * i) / N, u1 = (along ? a : t0) + ((along ? b - a : t1 - t0) * (i + 1)) / N, y0 = top[i], y1 = top[i + 1];
        const P = (u, v, y) => (along ? [u, y, v] : [v, y, u]);
        const f0 = along ? t1 : a, f1 = along ? t0 : b;   // wall face, back edge
        style(K.BRICK, BRICK_LOW); quad([P(u0, f0, YB + 2), P(u1, f0, YB + 2), P(u1, f0, y1), P(u0, f0, y0)], along ? [0, 0, 1] : [-1, 0, 0]);
        style(K.PLAIN, '#C9C3B8'); quad([P(u0, f0, y0), P(u1, f0, y1), P(u1, f0 + (along ? -0.35 : 0.35), y1), P(u0, f0 + (along ? -0.35 : 0.35), y0)], [0, 1, 0]);
        style(K.LAWN, '#5E8A3E'); quad([P(u0, f0 + (along ? -0.35 : 0.35), y0), P(u1, f0 + (along ? -0.35 : 0.35), y1), P(u1, f1, y1), P(u0, f1, y0)], [0, 1, 0]);
        const r = along ? rect(u0, u1, t0, t1) : rect(a, b, u0, u1);
        solid(r, Math.max(y0, y1), YB, `${name}${i}`);
        {
          // Clipped hedge on the edge: the guard over the well. Built at every quality, since it is the only guard.
          const h0 = Math.min(y0, y1), lo = f0 + (along ? -1.2 : 0.4), hi = f0 + (along ? -0.4 : 1.2);
          style(K.LEAF, '#4A6634');
          if (along) blk(u0, u1, lo, hi, h0, h0 + 0.9, 'NSTEW'); else blk(lo, hi, u0, u1, h0, h0 + 0.9, 'EWTNS');
          solid(along ? rect(u0, u1, lo, hi) : rect(lo, hi, u0, u1), h0 + 0.9, h0, `${name}h${i}`, false);
        }
      }
      // West end of the north bank, above the plaza's slope.
      if (along) { style(K.BRICK, BRICK_LOW); quad([[a, YB + 2, t0], [a, YB + 2, t1], [a, top[0], t1], [a, top[0], t0]], [-1, 0, 0]); }
      ctx.treeless.push(W(rect(a, b, t0, t1)));
    };
    const tN = -14.1, tW = -9.0;
    bank(SPE, SE, tN, tW, true, 'nbank');
    bank(SE, 92.1, tN, 1.0, false, 'ebank');
    ctx.treeless.push(W(rect(55, 92.1, tN, 0)));
  }

  // ------------------------------------------------------------------ collision for the masses (ids prefixed with the key)
  solid(rect(0, PW, 0, TS), FT, YB, 'west');
  solid(rect(PW, CW, 0, CN), FT, YB, 'nw');
  solid(rect(PW, CE, CS, TS), FT, YB, 'south');
  solid(rect(CW, CE, 0, CN), FT, SOF, 'north');
  solid(rect(BW, CE, 0, CN), SOF, YB, 'room');
  solid(rect(SPE, SE, 0, TS), FT, YB, 'east');
  solid(rect(CE, SPE, 0, TS), FT, RF, 'spine-roof');
  solid(rect(SPE - 0.05, SPE, 0, TS), RF, L(1), 'spine-wall', false);
  for (const [s0, s1] of [[0, 0.6], [CE - 0.6, CE], [SPE, SPE + 0.6], [SE - 0.6, SE]]) {
    solid(rect(s0, s1, -1.12, 0), FT, YB, `fin-n${s0}`, false); solid(rect(s0, s1, TS, TS + 1.12), FT, YB, `fin-s${s0}`, false);
  }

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
  mesh.name = 'skiles:body';
  ctx.castShadow(mesh);
  const group = new THREE.Group();
  group.name = 'landmark:skiles';
  group.add(mesh);

  // ------------------------------------------------------------------ trees and clear ground
  // [x, z, species (0 oak, 1 magnolia, 2 crepe myrtle, 3 pine), scale]: the ginkgo (as an upright oak) in the court's
  // north-east corner, a bare deciduous tree and two big evergreen masses in the lower court, crepe myrtles by the plaza.
  const TR = [[54.0, 18.6, 0, 0.8], [28.5, 20.0, 0, 0.7], [22.0, 28.0, 1, 1.0], [35.5, 36.5, 1, 0.95],
    [51.5, 31.5, 2, 0.8], [-4.0, -4.0, 2, 0.9], [45.5, -3.0, 2, 0.9]];
  const trees = [];
  for (const [s, t, sp, sc] of TR) trees.push(wx(s, t), wz(s, t), sp, sc);
  const prevT = ctx.anchors.landmarkTrees;
  ctx.anchors.landmarkTrees = prevT ? Float32Array.from([...prevT, ...trees]) : new Float32Array(trees);
  ctx.treeless.push(W(rect(-1.5, SE + 1.5, -1.5, TS + 1.5)), W(rect(-0.5, BW + 0.5, PF - 0.5, 0)), W(rect(CE - 0.5, SPE + 0.5, -5.5, 0)));
  return group;
}

// ---------------------------------------------------------------------- lettering for the signs
// The loggia sign along the top right (v 0.891..1).
function signTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 512;
  const g = cv.getContext('2d');
  const font = (w, px) => `${w} ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  g.textBaseline = 'middle';
  g.fillStyle = '#3A3D40'; g.fillRect(300, 0, 724, 56);
  g.fillStyle = '#F2F2F0'; g.font = font(500, 30); g.fillText('School of Literature, Media, and Communication', 316, 29, 700);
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
      uMortar: u('#D6CFC3'), uTile: u('#DCDCD6'), uGlass: u('#3B5C7E'), uAlu: u('#B8BCBF'), uBand: u('#5E4237'),
      uBlind: u('#E4E1D8'), uSlab: u('#A9A7A1'), uWhite: u('#E8E6E0'),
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
uniform vec3 uMortar, uTile, uGlass, uAlu, uBand, uBlind, uSlab, uWhite;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float lines(float x, float p, float hw, float aa) { return thin(abs(fract(x / p + 0.5) - 0.5) * p, hw, aa); }`,
    fragmentMain: /* glsl */ `
int kind = int(vW.w + 0.5);
float u = vW.x, v = vW.y, Z = vW.z;
float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4);
vec3 R = normalize(vWorld - uCamPos);
float rN = max(-dot(R, n), 0.04);
float fres = 0.2 + 0.6 * pow(1.0 - rN, 4.0);
vec3 refl = mix(uHorizon, uSkyMid, clamp(reflect(R, n).y * 1.6 + 0.15, 0.0, 1.0));
vec3 wc = vec3(1.0, 0.86, 0.66);   // interior light, warm white
float glow = 0.0;

if (kind == 1) {
  // ---- brick: running bond; inside each window column stack bond, framed by recessed half-brick strips (Z = column spacing)
  vec3 c = vColor * (0.92 + 0.14 * fbm3(vec2(u * 0.3, v * 0.2) + vWorld.xz * 0.05));
  float d = Z > 0.0 ? abs(fract(u / Z + 0.5) - 0.5) * Z : 9.0;
  float stack = step(d, 0.6);
  float cy = v / 0.0677, row = floor(cy);
  float cx = u / 0.2032 + 0.5 * mod(row, 2.0) * (1.0 - stack);
  vec3 bc = c * (0.84 + 0.3 * hash2(vec2(floor(cx), row)));
  float mort = max(thin(abs(fract(cy + 0.5) - 0.5) * 0.0677, 0.005, av), thin(abs(fract(cx + 0.5) - 0.5) * 0.2032, 0.005, au));
  bc = mix(bc, uMortar, mort * 0.75);
  c = mix(mix(c, uMortar, 0.1), bc, smoothstep(0.6, 2.0, 0.0677 / av));
  float strip = Z > 0.0 ? inside(d, 0.6, 0.7, au) : 0.0;
  c *= 1.0 - 0.4 * strip;
  albedo = c;
} else if (kind == 2) {
  // ---- ribbon facade: per floor a glazed-tile spandrel (with a louvre grille per 7.16 m bay), then the aluminium
  // ribbon window (mullions every 1.43 m, hopper strip at the bottom), then the sunshade slab (modelled)
  float fv = mod(v, 3.7), fl = floor(v / 3.7);
  float spd = 1.0 - step(1.08, fv);
  float hid = step(3.45, fv);
  vec3 tile = uTile * (0.94 + 0.08 * hash2(floor(vec2(u / 0.3, v / 0.13)) + 9.0));
  tile = mix(tile, uTile * 0.74, max(lines(u, 0.3, 0.006, au), lines(v, 0.13, 0.006, av)) * 0.6);
  float lv = inside(fv, 0.35, 0.6, av) * inside(abs(fract(u / 7.16) - 0.5) * 7.16, -1.0, 0.4, au);
  tile = mix(tile, vec3(0.16) * (1.0 + 0.8 * lines(fv, 0.06, 0.012, av)), lv);
  tile *= 1.0 - 0.25 * smoothstep(0.5, 0.0, fv);   // weathering under the slab drip
  float ci = floor(u / 1.43);
  vec3 gl = uGlass * (0.82 + 0.3 * hash2(vec2(ci, fl) + 5.0));
  gl = mix(gl, refl * 0.8, fres * 0.75);
  float mul = max(lines(u, 1.43, 0.035, au), max(thin(abs(fv - 1.58), 0.03, av), thin(abs(fv - 1.11), 0.035, av)));
  float on = step(0.45, hash2(vec2(floor(u / 2.86), fl) + 11.0));   // about 55% of rooms (two mullion bays each) lit
  gl *= mix(1.0, 0.75, (1.0 - on) * uNight);
  gl = mix(gl, uAlu, mul);
  vec3 c = mix(gl, tile, spd);
  albedo = mix(c, uSlab * 0.55, hid);
  wc = vec3(1.0, 0.92, 0.8);
  glow = (1.0 - spd) * (1.0 - hid) * (1.0 - mul) * (0.2 + 0.35 * smoothstep(2.2, 3.4, fv)) * (0.85 + 0.3 * hash2(vec2(floor(u / 7.16), fl) + 3.0)) * mix(0.06, 1.0, on);
} else if (kind == 3) {
  // ---- aluminium double-hung sash in a punched opening (u, v in the opening, 1.2 x 1.75 m); blinds, lit at random
  float fr = max(max(thin(min(u, 1.2 - u), 0.05, au), thin(min(v, 1.75 - v), 0.06, av)), thin(abs(v - 0.9), 0.035, av));
  float bl = step(1.75 - (0.25 + 0.9 * vP.y), v) * step(0.35, vP.y);
  vec3 inner = mix(vec3(0.05, 0.055, 0.06), uBlind * 0.8, bl);
  vec3 gl = mix(inner, refl * 0.7, fres * 0.55);
  albedo = mix(gl, uAlu, fr);
  float lit = step(vP.x, 0.32);
  glow = lit * (1.0 - fr) * (0.55 + 0.35 * bl);
} else if (kind == 4) {
  // ---- white waffle slab (or a flat soffit): 0.6 m coffers, round downlights on a 3.58 m grid that glow at night
  vec2 p = vWorld.xz;
  float aa = max(fwidth(p.x), 1e-4);
  float rib = max(step(0.5, vP.x), max(lines(p.x, 0.6, 0.06, aa), lines(p.y, 0.6, 0.06, aa)));   // x > 0.5: flat soffit
  vec3 c = vColor * mix(0.74, 1.0, rib);
  vec2 q = abs(fract(p / 3.58 + 0.5) - 0.5) * 3.58;
  float lp = 1.0 - smoothstep(0.13, 0.19, length(q));
  albedo = mix(c, vec3(0.95, 0.92, 0.82), lp);
  emissive += vec3(1.0, 0.85, 0.62) * lp * 2.2 * uNight;
  wc = vec3(1.0, 0.85, 0.62);
  glow = 0.05 * (1.0 - lp);   // the lit ceiling around the lamps
} else if (kind == 5) {
  // ---- paving: concrete squares framed by dark red brick bands on a 3.58 m grid (u, v = local s, t)
  vec2 p = vec2(u, v), q = abs(fract(p / 3.58 + 0.5) - 0.5) * 3.58;
  float aa = max(au, av);
  float bd = max(inside(q.x, -1.0, 0.15, aa), inside(q.y, -1.0, 0.15, aa));
  vec3 c = vColor * (0.88 + 0.14 * hash2(floor(p / 3.58) + 40.0)) * (0.86 + 0.18 * fbm3(p * 0.25));
  vec3 br = uBand * (0.85 + 0.3 * hash2(floor(p / vec2(0.2, 0.1)) + 77.0));
  albedo = mix(c, br, bd);
} else if (kind == 6) {
  // ---- lawn
  vec2 p = vWorld.xz;
  albedo = vColor * (0.78 + 0.35 * fbm3(p * 0.35)) * (0.9 + 0.15 * vnoise(p * 3.0));
} else if (kind == 7) {
  // ---- gravel-surfaced roof
  vec2 p = vWorld.xz;
  albedo = vColor * (0.9 + 0.16 * vnoise(p * 9.0)) * (0.85 + 0.22 * fbm3(p * 0.12));
} else if (kind == 8) {
  // ---- terrazzo and concrete floors, treads: speckles and joints every 1.8 m
  vec2 p = vWorld.xz;
  float aa = max(fwidth(p.x), 1e-4);
  albedo = vColor * (0.93 + 0.1 * hash2(floor(p * 24.0))) * (1.0 - 0.12 * max(lines(p.x, 1.8, 0.01, aa), lines(p.y, 1.8, 0.01, aa)));
} else if (kind == 9) {
  // ---- sign lettering from the canvas
  albedo = pow(texture(uSign, vec2(u, v)).rgb, vec3(2.2));
} else if (kind == 10) {
  // ---- storefront glazing between white pilotis: mullions every 1.5 m, a transom, lit at night
  float d = abs(fract(u / 7.16 + 0.5) - 0.5) * 7.16;
  float colm = inside(d, -1.0, 0.22, au);
  float mul = max(lines(u, 1.5, 0.03, au), thin(abs(v - 2.4), 0.04, av));
  vec3 gl = mix(vec3(0.07, 0.08, 0.085), refl * 0.7, fres * 0.6);
  albedo = mix(mix(gl, uAlu * 0.7, mul), uWhite, colm);
  glow = (1.0 - mul) * (1.0 - colm) * 0.5;
} else if (kind == 11) {
  // ---- clipped hedge and shrubs
  vec2 p = vWorld.xz + vWorld.y;
  albedo = vColor * (0.65 + 0.55 * fbm3(p * 1.7)) * (0.85 + 0.2 * vnoise(p * 6.0));
  shadeK *= 0.85;
} else {
  // ---- painted metal, stone and concrete; x lights it (lanterns)
  albedo = vColor * (0.94 + 0.1 * vnoise(vWorld.xz * 0.7 + vWorld.y * 0.5));
  emissive += vec3(1.0, 0.74, 0.42) * vP.x * 1.6 * uNight;
}
emissive += wc * glow * uNight;
`,
  });
}
