// Tech Square (2003) south of 5th St: the Georgia Tech Hotel and Conference Center, the Global Learning Center,
// Barnes & Noble at Georgia Tech, the 2003 Scheller College of Business building, the Economic Development Building
// and the Technology Square Parking Deck. Research: research/tech_square.md; contracts: AGENTS.md.
// The 2003 family: brick floors over storefront arcades with awnings, a cast-stone band, a light top floor under a
// white steel pergola, and glass corner lanterns with raked roofs at 5th & Spring (hotel and B&N). Also the GLC glass
// sail with its blade roof, the yellow Scheller courtyard with its atrium glass, the hotel motor court canopy and the
// stainless "Technology Square" sign on the 5th St lawn.
// One merged mesh with one facade material (bricks, windows, storefront interiors, lantern fins and the deck are
// painted per pixel), plus one small letter mesh. Each building sits on its OSM ring and its own pad; storefront glass
// follows the sidewalk grade (aG) while floor lines stay level.

export const meta = {
  key: 'tech_square',
  name: 'Tech Square',
  osmIds: ['r3321072', 'r3321073', 'w179047236', 'w42706834', 'w42706863', 'r3321074'],
  anchor: [760, -215],
  facts: [
    'Opened in 2003, when Georgia Tech crossed the Downtown Connector into Midtown',
    'Glass corner lanterns mark 5th & Spring',
    'The hotel has 8 floors and 252 rooms',
    'Barnes & Noble here is the Georgia Tech bookstore',
  ],
};

// Surface kinds (painted by the facade shader).
const BRICK = 1, GLASS = 2, PRECAST = 3, DECKK = 4, ROOF = 5, PAVE = 6, PLAIN = 7, AWN = 8;
// Brick buildings (index in aP.x): 0 hotel tower, 1 conference block, 2 GLC, 3 B&N / Scheller, 4 EDB, 5 Scheller east
// block. Heights above the pad (m): storefront head, top of the cast-stone band, floor height, light top floor, parapet.
const SF = [5.6, 5.6, 5.6, 5.6, 5.0, 5.6], F0 = [6.4, 6.4, 6.4, 6.4, 5.6, 6.4], FH = [3.4, 4.1, 3.8, 3.75, 3.8, 3.75];
const TP = [23.4, 14.6, 17.8, 17.65, 13.2, 17.65], HB = [30.6, 18.0, 22.0, 22.4, 18.0, 22.4];
const BAY = [3.0, 4.2, 3.4, 3.6, 3.6, 4.8], WW = [0.55, 0.78, 0.5, 0.5, 0.48, 0.8], BND = [0, 0, 1, 1, 0, 0];
const RIB = [0, 1, 1, 1, 1, 1];   // light top zone: 0 punched windows per floor, 1 one ribbon
const BRK_H = '#A0644F', BRK_C = '#9C6148', BRK_G = '#9C6148', BRK_B = '#945F43', BRK_E = '#956A52';   // research use values (orange-red family)
const YEL = '#D4B57C', PREC = '#D2CBC6', NAVY = '#1F2B45', GREEN = '#214A33', SLATE = '#2D3B4C';

// OSM rings (positive order: outward normal (dz, -dx)); the hotel is split into the tower L and the conference block.
const HOTEL = [755, -147, 705.4, -147, 705.8, -185, 735.7, -184.5, 736, -207.9, 705.9, -208.4, 706.1, -228.6, 765, -227.2, 765.1, -225.7, 775.2, -225.7, 774.2, -174.8, 755.5, -175.5];
const TOWER = [706.1, -228.6, 765, -227.2, 765.1, -225.7, 775.2, -225.7, 775.11, -221.2, 774.2, -174.8, 755.5, -175.5, 755.9, -207.6, 736, -207.92, 705.9, -208.4];
const CONF = [705.4, -147, 705.8, -185, 735.7, -184.5, 736, -207.9, 755.9, -207.6, 755.5, -175.5, 755, -147];
// OSM's NW corner juts ~15 m west of the Williams St face in a wedge (the blade roof traced from above). The real
// building has no such wing: in photos (c04; GLC info kit p.2) the sail's west glass runs flush into the brick Williams
// facade, so the ring is cut back to that facade line (x 664) and the corner is left to the footway.
const GLC = [670, -141.3, 670, -142.3, 674.3, -142.2, 672.8, -153, 666.1, -153, 666.1, -161.3, 663.3, -161.3, 663.87, -216, 664, -228.88, 676, -228.61, 699.1, -228.1, 698.8, -209.2, 696.4, -209.2, 695.8, -188.6, 706, -188.4, 705.3, -140.7];
// The glass sail above the 6 m soffit: a near-square glass box on the NW corner, about 12 x 12.6 m, flush with both faces.
const SAIL = [664, -228.88, 676, -228.61, 676, -216, 664, -216];
const SAIL_ROOF = [662.6, -230.3, 676.8, -229.5, 676.8, -215.4, 662.6, -215.4];
const BN = [835.7, -166.7, 833.7, -166.8, 833.6, -163.8, 831.1, -162.3, 831.6, -161.4, 827.3, -159.2, 824.4, -159.3, 820.9, -157.5, 821, -161.2, 817.8, -161.2, 817.7, -154.2, 806.9, -154.4, 806.9, -153.6, 802.3, -153.6, 803.5, -218.2, 805.3, -218.1, 805.4, -224.2, 814, -224.1, 814, -225.3, 833.8, -224.9, 833.6, -216.7, 836.5, -217.2, 836.4, -212.4, 835.5, -212.4, 835.5, -210.6, 836.4, -210.6, 836.19, -197.5];
const SCH = [878.2, -210.6, 878.3, -206.8, 880.9, -206.9, 880.8, -209.3, 881.7, -209.4, 883, -173, 912.3, -170.3, 911.8, -143.5, 807, -145.4, 807.5, -151.2, 806.4, -151.3, 806.4, -152.8, 802.3, -152.8, 802.3, -153.6, 806.9, -153.6, 806.9, -154.4, 817.7, -154.2, 817.8, -161.2, 821, -161.2, 820.9, -157.5, 824.4, -159.3, 827.3, -159.2, 831.6, -161.4, 831.1, -162.3, 833.6, -163.8, 833.7, -166.8, 837.4, -166.6, 837.4, -168, 870.6, -167.4, 872, -197.6, 840.9, -196.6, 840.9, -198.2, 841.4, -198.3, 840, -217.1, 840.6, -217.2, 840.4, -220.6, 841.3, -220.7, 841.1, -224.8, 879.4, -224.1, 879.2, -210.7];
const EDB = [759.3, -125.2, 759.4, -126.7, 770.2, -126.6, 770.3, -129.3, 773.8, -129.1, 772.5, -94.9, 773.1, -89.7, 772.6, -63.8, 769.9, -63.8, 769.8, -61.1, 758.2, -61.4, 758.3, -62.6, 753.3, -63.2, 754.8, -125.4];
const DECK = [685.5, -141.1, 705.3, -140.7, 705.4, -147, 752.1, -146.9, 752, -140.6, 755.1, -140.4, 753.3, -62.5, 746.3, -62.6, 746.3, -61.4, 698.3, -62.2, 691.5, -62.4, 691.5, -63.6, 684.5, -63.9];
const rect = (x0, x1, z0, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];   // z0 north of z1
const key = (ax, az, bx, bz) => [ax, az, bx, bz].map((x) => x.toFixed(1)).join();
const edgeSet = (r) => { const s = new Set(), n = r.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; s.add(key(r[i * 2], r[i * 2 + 1], r[j * 2], r[j * 2 + 1])); } return s; };

export async function build(ctx) {
  const { THREE, look } = ctx;
  const H = ctx.heightAt, TG = ctx.terrain;
  const F = (a) => new Float32Array(a);
  const stats = (r) => TG.ringStats(F(r));
  let pad = 0, yb = 0, seedN = 0;
  const Y = (h) => pad + h;
  const on = (r) => { const s = stats(r); pad = s.median; yb = s.min - 1.5; };
  const sd = () => (seedN = (seedN + 0.618034) % 1);

  // ------------------------------------------------------------------ vertex writer (one merged mesh)
  const B = { p: [], n: [], c: [], a: [], q: [], g: [], i: [], nv: 0 };
  let col = [255, 255, 255], kind = PLAIN, prm = [0, 0, 0, 0];
  const style = (k, hex, q = [0, 0, 0, 0]) => {
    kind = k; col = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16));
    prm = q.map((x) => Math.round(Math.max(0, Math.min(1, x)) * 255));
  };
  function vx(x, y, z, nx, ny, nz, u, v, L) {
    B.p.push(x, y, z); B.n.push(nx, ny, nz); B.c.push(col[0], col[1], col[2]);
    B.a.push(u, v, L, kind); B.q.push(prm[0], prm[1], prm[2], prm[3]); B.g.push(H(x, z) - pad);
    return B.nv++;
  }
  // Triangle wound so its geometric normal agrees with (nx, ny, nz).
  function tri(a, b, c, nx, ny, nz) {
    const P = B.p, ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, wx = P[c * 3] - ax, wy = P[c * 3 + 1] - ay, wz = P[c * 3 + 2] - az;
    const d = (uy * wz - uz * wy) * nx + (uz * wx - ux * wz) * ny + (ux * wy - uy * wx) * nz;
    if (d < 0) B.i.push(a, c, b); else B.i.push(a, b, c);
  }
  // Planar quad, corners in order, normal (Newell) oriented along `hint`.
  function quad(pts, hint) {
    let nx = 0, ny = 0, nz = 0;
    for (let k = 0; k < 4; k++) {
      const p = pts[k], q = pts[(k + 1) % 4];
      nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const v = pts.map((p) => vx(p[0], p[1], p[2], nx, ny, nz, p[0] + p[2], p[1] - pad, 0));
    tri(v[0], v[1], v[2], nx, ny, nz); tri(v[0], v[2], v[3], nx, ny, nz);
  }
  // Vertical wall a -> b (outward normal (dz, -dx)); bottoms ya0 / yb0, tops ya1 / yb1 (world y). u along the wall
  // from u0, v height above the pad, L the length the window pattern is fitted to.
  function wall(ax, az, bx, bz, ya0, yb0, ya1, yb1, u0 = 0, Lt = 0) {
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    if (len < 0.01) return;
    const nx = dz / len, nz = -dx / len, L = Lt || len;
    const a = vx(ax, ya0, az, nx, 0, nz, u0, ya0 - pad, L), b = vx(bx, yb0, bz, nx, 0, nz, u0 + len, yb0 - pad, L);
    const c = vx(bx, yb1, bz, nx, 0, nz, u0 + len, yb1 - pad, L), d = vx(ax, ya1, az, nx, 0, nz, u0, ya1 - pad, L);
    tri(a, b, c, nx, 0, nz); tri(a, c, d, nx, 0, nz);
  }
  // Level wall cut into pieces of at most 6 m so aG (the sidewalk grade) follows the street.
  function wallS(ax, az, bx, bz, y0, y1) {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / 6));
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n;
      wall(ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1, y0, y0, y1, y1, len * t0, len);
    }
  }
  // Polygon at height yf(x, z) (planar), normal nm.
  function spoly(r, yf, nm) {
    const pts = [];
    for (let i = 0; i < r.length; i += 2) pts.push(new THREE.Vector2(r[i], r[i + 1]));
    const base = B.nv;
    for (const p of pts) { const y = yf(p.x, p.y); vx(p.x, y, p.y, nm[0], nm[1], nm[2], p.x, y - pad, 0); }
    for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) tri(base + t[0], base + t[1], base + t[2], nm[0], nm[1], nm[2]);
  }
  const hpoly = (r, y, up = true) => spoly(r, () => y, [0, up ? 1 : -1, 0]);
  // Polygon at a non-planar height yf(x, z): one flat normal per triangle, facing up (or down).
  function spolyF(r, yf, up = true) {
    const pts = [];
    for (let i = 0; i < r.length; i += 2) pts.push(new THREE.Vector2(r[i], r[i + 1]));
    for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) {
      const P = t.map((k) => [pts[k].x, yf(pts[k].x, pts[k].y), pts[k].y]);
      const e = [1, 2].map((m) => [0, 1, 2].map((i) => P[m][i] - P[0][i]));
      let nx = e[0][1] * e[1][2] - e[0][2] * e[1][1], ny = e[0][2] * e[1][0] - e[0][0] * e[1][2], nz = e[0][0] * e[1][1] - e[0][1] * e[1][0];
      const l = Math.hypot(nx, ny, nz) * ((ny < 0) === up ? -1 : 1) || 1;
      nx /= l; ny /= l; nz /= l;
      const v = P.map((p) => vx(p[0], p[1], p[2], nx, ny, nz, p[0], p[1] - pad, 0));
      tri(v[0], v[1], v[2], nx, ny, nz);
    }
  }
  // Box centred on (cx, cz), half length hl along (tx, tz), half width hw across it.
  function obox(cx, cz, tx, tz, hl, hw, y0, y1, bottom = true) {
    const nx = tz, nz = -tx, P = (s, t, y) => [cx + tx * s + nx * t, y, cz + tz * s + nz * t];
    const c = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]];
    for (let k = 0; k < 4; k++) {
      const a = c[k], b = c[(k + 1) % 4], ms = (a[0] + b[0]) / 2, mt = (a[1] + b[1]) / 2;
      quad([P(a[0], a[1], y0), P(b[0], b[1], y0), P(b[0], b[1], y1), P(a[0], a[1], y1)], [tx * ms + nx * mt, 0, tz * ms + nz * mt]);
    }
    quad(c.map(([s, t]) => P(s, t, y1)), [0, 1, 0]);
    if (bottom) quad(c.map(([s, t]) => P(s, t, y0)), [0, -1, 0]);
  }
  function cyl(x, z, r, y0, y1, s = 8) {
    for (let k = 0; k < s; k++) {
      const a0 = (k / s) * Math.PI * 2, a1 = ((k + 1) / s) * Math.PI * 2, am = (a0 + a1) / 2;
      quad([[x + Math.cos(a0) * r, y0, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, y0, z + Math.sin(a1) * r],
        [x + Math.cos(a1) * r, y1, z + Math.sin(a1) * r], [x + Math.cos(a0) * r, y1, z + Math.sin(a0) * r]], [Math.cos(am), 0, Math.sin(am)]);
    }
  }
  // A long block on the terrain from a to b, half thickness t, height ha at a and hb at b (low walls, the lawn sign).
  function wedge(ax, az, bx, bz, ha, hb, t) {
    const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len, nx = tz * t, nz = -tx * t;
    const c = [[ax + nx, az + nz, ha], [bx + nx, bz + nz, hb], [bx - nx, bz - nz, hb], [ax - nx, az - nz, ha]];
    for (let k = 0; k < 4; k++) {
      const p = c[k], q = c[(k + 1) % 4], gp = H(p[0], p[1]), gq = H(q[0], q[1]);
      wall(p[0], p[1], q[0], q[1], gp - 0.3, gq - 0.3, gp + p[2], gq + q[2]);
    }
    quad(c.map((p) => [p[0], H(p[0], p[1]) + p[2], p[1]]), [0, 1, 0]);
  }
  // Brick paving on the terrain, cut on the terrain grid lines with the terrain's diagonal so it never sinks.
  function pave(x0, x1, z0, z1, lift, hex) {
    const lines = (a0, a1, o) => { const s = [a0]; for (let k = Math.floor((a0 - o) / TG.dx) + 1; o + k * TG.dx < a1 - 0.05; k++) if (o + k * TG.dx > a0 + 0.05) s.push(o + k * TG.dx); s.push(a1); return s; };
    const xs = lines(x0, x1, TG.x0), zs = lines(z0, z1, TG.z0);
    style(PAVE, hex);
    const base = B.nv;
    for (const z of zs) for (const x of xs) vx(x, H(x, z) + lift, z, 0, 1, 0, x, 0, 0);
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
      const a = base + j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1;
      tri(a, c, b, 0, 1, 0); tri(b, c, d, 0, 1, 0);
    }
  }
  // Navy / green fabric awnings over the storefront bays (the same bays the shader paints).
  function awnings(ax, az, bx, bz, b, hex) {
    const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len, nx = tz, nz = -tx;
    const nb = Math.max(1, Math.round(len / BAY[b])), bw = len / nb, yt = Y(SF[b] - 0.5), yf = Y(SF[b] - 1.3), o = 1.5;
    if (bw < 2.5) return;
    style(AWN, hex);
    const P = (s, out, y) => [ax + tx * s + nx * out, y, az + tz * s + nz * out];
    for (let k = 0; k < nb; k++) {
      if (k % 5 === 4) continue;
      const s0 = k * bw + 0.45, s1 = (k + 1) * bw - 0.45;
      quad([P(s0, 0.05, yt), P(s1, 0.05, yt), P(s1, o, yf), P(s0, o, yf)], [nx, 1, nz]);
      quad([P(s0, 0.05, yt - 0.12), P(s1, 0.05, yt - 0.12), P(s1, o, yf - 0.12), P(s0, o, yf - 0.12)], [-nx, -1, -nz]);   // 12 cm under the top: no z-fight
      quad([P(s0, o, yf), P(s1, o, yf), P(s1, o, yf - 0.32), P(s0, o, yf - 0.32)], [nx, 0, nz]);
      for (const [s, h] of [[s0, -1], [s1, 1]]) {
        const v = [P(s, 0.05, yt), P(s, o, yf), P(s, o, yf - 0.32)].map((p) => vx(p[0], p[1], p[2], tx * h, 0, tz * h, 0, 0, 0));
        tri(v[0], v[1], v[2], tx * h, 0, tz * h);
      }
    }
  }
  // White steel pergola over the light top floor: posts, outriggers reaching out over the street, two rails.
  function pergola(ax, az, bx, bz, y0, y1, out = 2.2) {
    const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len, nx = tz, nz = -tx;
    const n = Math.max(1, Math.round(len / 3.6));
    style(PLAIN, '#E8E8E3');
    for (let k = 0; k <= n; k++) {
      const s = 0.3 + ((len - 0.6) * k) / n, px = ax + tx * s, pz = az + tz * s;
      obox(px + nx * 0.3, pz + nz * 0.3, tx, tz, 0.1, 0.1, Y(y0), Y(y1), false);
      obox(px + nx * (out - 1) / 2, pz + nz * (out - 1) / 2, nx, nz, (out + 1) / 2, 0.08, Y(y1 - 0.38), Y(y1));
    }
    for (const o of [out - 0.1, out * 0.72, out * 0.44, out * 0.16]) obox(ax + (tx * len) / 2 + nx * o, az + (tz * len) / 2 + nz * o, tx, tz, len / 2, 0.07, Y(y1 - 0.3), Y(y1 - 0.12));
  }
  // Walls round a ring; spec(nx, nz, mx, mz, len, ax, az, bx, bz) styles each edge or skips it (null).
  function walls(r, top, spec) {
    const n = r.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.05) continue;
      const s = spec((bz - az) / len, -(bx - ax) / len, (ax + bx) / 2, (az + bz) / 2, len, ax, az, bx, bz);
      if (!s) continue;
      style(s.k, s.hex, s.q);
      wallS(ax, az, bx, bz, s.y0 ?? yb, s.y1 ?? top);
      if (s.awn && len > 4) awnings(ax, az, bx, bz, s.b, s.awn);
      if (s.perg && len > 4) pergola(ax, az, bx, bz, s.perg[0], s.perg[1]);
    }
  }
  const br = (b, store, hex, extra = {}) => ({ k: BRICK, b, hex, q: [b / 255, sd(), store, hex === YEL ? 1 : 0], ...extra });
  const plainS = (hex, y0) => () => ({ k: PLAIN, hex, q: [0, 0, 0, 0], y0 });
  const box = (r, y0, y1, hex) => { walls(r, y1, plainS(hex, y0)); hpoly(r, y1); };
  const glassS = (hex, pw, fh, tint) => style(GLASS, hex, [pw / 4, sd(), tint, fh / 8]);
  const pre = (win, top, fh) => style(PRECAST, PREC, [win, sd(), top / 50, fh / 8]);
  // Raked cap over a lantern: slab between y(x, z) - 0.6 and y(x, z) + 0.1 over the rectangle, 0.5 m overhang.
  function rakeCap(x0, x1, z0, z1, yf) {
    const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    style(PLAIN, '#E4E3DF');
    quad(c.map(([x, z]) => [x, yf(x, z) + 0.1, z]), [0, 1, 0]);
    quad(c.map(([x, z]) => [x, yf(x, z) - 0.6, z]), [0, -1, 0]);
    for (let k = 0; k < 4; k++) {
      const [ax, az] = c[k], [bx, bz] = c[(k + 1) % 4];
      wall(ax, az, bx, bz, yf(ax, az) - 0.6, yf(bx, bz) - 0.6, yf(ax, az) + 0.1, yf(bx, bz) + 0.1);
    }
  }
  const C = ctx.collide, cid = (s) => `tech_square:${s}`;
  const solid = (r, top, bottom, name, walkable = true) => C.addPolygon(F(r), { top, bottom, id: cid(name), walkable });
  const post = (x, z, r, top, bottom, name) => C.addCircle(x, z, r, { top, bottom, id: cid(name), walkable: false }, 8);
  const roofBoxes = (list) => list.forEach(([r, h], k) => { box(r, Y(HBk - 0.3), Y(HBk + h), '#A9A9A4'); solid(r, Y(HBk + h), Y(HBk - 1), `${bname}-roofbox${k}`); });
  let HBk = 0, bname = '';

  // ================================================================== Hotel and Conference Center (r3321072)
  on(HOTEL);
  const PH = pad, ybH = yb;
  walls(TOWER, Y(HB[0]), (nx, nz, mx, mz, len) => {
    if (mx > 765.5 && mz < -221.1) return null;                                        // lantern faces, below
    if (len < 2) return br(0, 1, PREC);
    if (nz < -0.9 || nx > 0.9) return br(0, 1, BRK_H, { awn: NAVY, perg: [TP[0], HB[0] + 2.4] });   // 5th St, Spring St
    if (mx > 736 && mx < 756 && mz > -208) return br(0, 0, BRK_H, { y0: Y(17.6) });    // above the conference block
    return br(0, nz > 0.9 && mx > 756 ? 1 : 0, BRK_H);
  });
  style(BRICK, PREC, [0, sd(), 1, 0]); wallS(775.2, -221.2, 775.11, -221.2, yb, Y(HB[0]));
  style(ROOF, '#8E8C86', [0, sd(), 0, 0]); hpoly(TOWER, Y(HB[0] - 0.05));
  // The corner lantern: glass facing 5th St rising to a raked cap, a precast frame and a glass slot on Spring St.
  const LX0 = 765.1, LX1 = 775.2, LZ0 = -225.7, LZ1 = -221.2, LZG = -222.7;
  const lr = (x) => Y(34.5 + (5.0 * (x - LX0)) / (LX1 - LX0));
  style(BRICK, PREC, [0, sd(), 1, 0]);
  wallS(LX0, LZ0, LX1, LZ0, yb, Y(6.5)); wallS(LX1, LZ0, LX1, LZ1, yb, Y(6.5));
  glassS('#4A5860', 1.45, 3.4, 0);
  wall(LX0, LZ0, LX1, LZ0, Y(6.5), Y(6.5), lr(LX0), lr(LX1));
  wall(LX0, LZ1, LX0, LZ0, Y(HB[0]), Y(HB[0]), lr(LX0), lr(LX0));
  wall(LX1, LZG, LX1, LZ1, Y(6.5), Y(6.5), lr(LX1), lr(LX1));
  wall(LX1, LZ0, LX1, LZG, Y(34), Y(34), lr(LX1), lr(LX1));
  pre(1, 33, 3.4); wall(LX1, LZ0, LX1, LZG, Y(6.5), Y(6.5), Y(34), Y(34));
  wall(LX1, LZ1, LX0, LZ1, Y(HB[0]), Y(HB[0]), lr(LX1), lr(LX0));
  rakeCap(LX0 - 0.05, LX1 + 0.05, LZ0 - 0.05, LZ1 + 0.05, (x) => lr(x));
  // Sign band over the two-storey entrance (white, a gold stripe) on 5th St.
  const kz = LZ0 - 1.1, k0 = 6.5, k1 = 7.5;
  style(PLAIN, '#E9E7E1'); hpoly(rect(LX0 + 0.2, LX1 - 0.2, kz, LZ0), Y(k1));
  style(PLAIN, '#DAD6CC', [0.3, 0, 0, 0]); hpoly(rect(LX0 + 0.2, LX1 - 0.2, kz, LZ0), Y(k0), false);
  style(PLAIN, '#EEECE6', [0.28, 0, 0, 0]);
  wall(LX0 + 0.2, kz, LX1 - 0.2, kz, Y(k0), Y(k0), Y(k1), Y(k1));
  wall(LX0 + 0.2, LZ0, LX0 + 0.2, kz, Y(k0), Y(k0), Y(k1), Y(k1));
  wall(LX1 - 0.2, kz, LX1 - 0.2, LZ0, Y(k0), Y(k0), Y(k1), Y(k1));
  style(PLAIN, '#C9A227', [0.15, 0, 0, 0]); wall(LX0 + 0.2, kz - 0.12, LX1 - 0.2, kz - 0.12, Y(k0 + 0.14), Y(k0 + 0.14), Y(k0 + 0.26), Y(k0 + 0.26));
  style(PLAIN, '#9FB2B8', [0.1, 0, 0, 0]); obox(770.15, LZ0 - 1.0, 1, 0, 2.6, 1.0, Y(4.0), Y(4.15));   // small glass canopy over the doors
  // Blade sign on Spring St.
  style(PLAIN, NAVY); obox(775.6, -200, 1, 0, 0.9, 0.15, Y(9), Y(16));
  style(PLAIN, '#B3A369', [0.1, 0, 0, 0]); obox(776.58, -200, 1, 0, 0.08, 0.17, Y(9), Y(16));   // gold edge past the blade's end (no shared faces)
  HBk = HB[0]; bname = 'hotel';
  roofBoxes([[rect(718, 732, -222, -214), 2.6], [rect(757, 764, -200, -186), 3.2]]);
  // Conference block (4 floors), its motor-court front with a flat canopy.
  walls(CONF, Y(HB[1]), (nx, nz, mx, mz) => {
    if (nx < -0.9 && mx < 707) return null;                                            // against the GLC
    if (mz < -190 && mx > 745) return null;                                            // against the tower
    if (nz > 0.9) return br(1, 0, BRK_C, { y0: Y(14.5) });                             // above the deck
    return br(1, nx > 0.9 ? 1 : 0, BRK_C);
  });
  style(ROOF, '#8E8C86', [0, sd(), 0, 0]); hpoly(CONF, Y(HB[1] - 0.05));
  HBk = HB[1]; roofBoxes([[rect(712, 728, -175, -158), 1.8]]);
  const gm = H(762, -160);
  style(PLAIN, '#E6E5E0', [0.12, 0, 0, 0]); obox(758.2, -161.5, 0, 1, 11.0, 2.7, gm + 4.5, gm + 4.9);
  style(PLAIN, '#E6E5E0');
  for (const z of [-171, -164.5, -158, -152]) { cyl(760.5, z, 0.16, H(760.5, z) - 0.3, gm + 4.5); post(760.5, z, 0.2, gm + 4.5, gm - 2, `fcanopy${z}`); }
  // Motor court: brick paving, the curved white truss canopy over the drive, three flagpoles.
  pave(755.6, 777.0, -175.4, -141.0, 0.09, '#9A6250');
  const ge = H(768, -151), eave = ge + 5.9, rise = 3.2, half = 6, Rr = (half * half + rise * rise) / (2 * rise), th = Math.asin(half / Rr);
  const arc = [];
  for (let k = 0; k <= 8; k++) { const a = -th + (2 * th * k) / 8; arc.push([768 + Rr * Math.sin(a), eave + rise - Rr * (1 - Math.cos(a)), Math.sin(a), Math.cos(a)]); }
  const cz0 = -165.5, cz1 = -136.5;
  for (let k = 0; k < 8; k++) {
    const [x0, y0, s0, c0] = arc[k], [x1, y1, s1, c1] = arc[k + 1], sm = (s0 + s1) / 2, cm = (c0 + c1) / 2;
    style(PLAIN, '#EDEDE8'); quad([[x0, y0, cz0], [x1, y1, cz0], [x1, y1, cz1], [x0, y0, cz1]], [sm, cm, 0]);
    style(PLAIN, '#D9D9D3', [0.3, 0, 0, 0]); quad([[x0, y0 - 0.1, cz0], [x1, y1 - 0.1, cz0], [x1, y1 - 0.1, cz1], [x0, y0 - 0.1, cz1]], [-sm, -cm, 0]);
    style(PLAIN, '#E6E6E1');
    for (let r = 0; r <= 8; r++) {
      const z = cz0 + 0.3 + ((cz1 - cz0 - 0.6) * r) / 8;
      const p0 = [x0, y0 - 0.1], p1 = [x1, y1 - 0.1], q0 = [x0 - s0 * 0.5, y0 - 0.1 - c0 * 0.5], q1 = [x1 - s1 * 0.5, y1 - 0.1 - c1 * 0.5];
      for (const dz of [-0.08, 0.08]) quad([[p0[0], p0[1], z + dz], [p1[0], p1[1], z + dz], [q1[0], q1[1], z + dz], [q0[0], q0[1], z + dz]], [0, 0, dz]);
      quad([[q0[0], q0[1], z - 0.08], [q1[0], q1[1], z - 0.08], [q1[0], q1[1], z + 0.08], [q0[0], q0[1], z + 0.08]], [-sm, -cm, 0]);
    }
  }
  style(PLAIN, '#E6E6E1');
  for (let r = 0; r <= 8; r++) {   // truss ties and struts under each arch
    const z = cz0 + 0.3 + ((cz1 - cz0 - 0.6) * r) / 8;
    obox(768, z, 1, 0, 6, 0.07, eave - 0.55, eave - 0.4);
    for (const [x, h] of [[764.6, 2.1], [771.4, 2.1], [768, 2.9]]) obox(x, z, 1, 0, 0.06, 0.06, eave - 0.45, eave + h);
  }
  for (const x of [762, 774]) {
    obox(x, (cz0 + cz1) / 2, 0, 1, (cz1 - cz0) / 2, 0.22, eave - 0.6, eave + 0.02);
    for (const z of [-162.5, -151, -139.5]) { cyl(x, z, 0.38, H(x, z) - 0.3, eave - 0.55, 10); post(x, z, 0.42, eave, H(x, z) - 2, `canopy${x}${z}`); }
  }
  // Precast service core between the deck and the conference block, with a glass strip on Spring St side.
  pre(1, 24, 3.4); walls(rect(743, 755.8, -151, -141.2), Y(24.5), (nx, nz, mx, mz) => (nz > 0.9 ? null : { k: PRECAST, hex: PREC, q: [nx > 0.9 ? 0 : 1, sd(), 0.48, 0.42], y0: Y(14) }));
  glassS('#4A5860', 1.2, 3.4, 0.5); wall(755.85, -151, 755.85, -149, Y(5), Y(5), Y(24.2), Y(24.2));
  style(ROOF, '#8E8C86', [0, sd(), 0, 0]); hpoly(rect(743, 755.8, -151, -141.2), Y(24.5));
  solid(rect(743, 755.8, -151, -141.2), Y(24.5), Y(12), 'core');
  style(PLAIN, '#D8D8D4');
  for (const z of [-174.0, -172.2, -170.4]) { cyl(776.2, z, 0.07, H(776.2, z) - 0.2, H(776.2, z) + 12, 6); post(776.2, z, 0.1, H(776.2, z) + 12, H(776.2, z) - 2, `flag${z}`); }
  solid(TOWER, Y(HB[0]), ybH - 2, 'hotel');
  solid(rect(LX0, LX1, LZ0, LZ1), lr(LX0), Y(HB[0] - 0.5), 'hotel-lantern', false);
  solid(CONF, Y(HB[1]), ybH - 2, 'conference');

  // ================================================================== Global Learning Center (r3321073)
  on(GLC);
  const ybG = yb;
  walls(GLC, Y(HB[2]), (nx, nz, mx, mz) => {
    if (mz < -222 && mx < 676) return br(2, nz < -0.9 ? 1 : 0, BRK_G, { y1: Y(6.0) });  // base under the sail
    if (nz < -0.9) return br(2, 1, BRK_G, { awn: SLATE });                             // 5th St
    if (nx > 0.9 && mz < -205) return br(2, 1, BRK_G);                                  // passage to the hotel
    if (nx > 0.9 && mx > 704) return br(2, 0, BRK_G, { y0: Y(17.5) });                 // above the conference block
    return br(2, 0, BRK_G);
  });
  style(ROOF, '#8E8C86', [0, sd(), 0, 0]); hpoly(GLC, Y(HB[2] - 0.05));
  HBk = HB[2]; bname = 'glc'; roofBoxes([[rect(678, 692, -200, -186), 2.4], [rect(668, 680, -175, -165), 2.0]]);
  // The sail: green-grey fritted glass over a white soffit at 6 m, squared off at its west face toward the bridge, under
  // a white blade roof that sweeps up toward the 5th & Williams corner.
  const sr = (x) => Y(22.6 + (5.0 * (676 - x)) / 12);
  glassS('#76805A', 1.5, 3.8, 1);
  // On 5th St the glass reaches down to the soffit only at the prow; further east it starts over a two-storey brick base.
  for (const [ax, az, bx, bz, y0] of [[664, -228.88, 670, -228.745, 6.2], [670, -228.745, 676, -228.61, 9.9], [664, -216, 664, -228.88, 6.2]]) wall(ax, az, bx, bz, Y(y0), Y(y0), sr(ax), sr(bx));
  style(BRICK, BRK_G, [2 / 255, sd(), 0, 0]); wall(670, -228.745, 676, -228.61, Y(6.0), Y(6.0), Y(9.9), Y(9.9), 6, 12);
  for (const [ax, az, bx, bz] of [[676, -228.61, 676, -216], [676, -216, 664, -216]]) wall(ax, az, bx, bz, Y(21.9), Y(21.9), sr(ax), sr(bx));
  style(PLAIN, '#ECEBE6');   // white band at the foot of the glass
  for (const [ax, az, bx, bz] of [[664, -228.88, 670.3, -228.74], [664, -216, 664, -228.88]]) {
    const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len;
    obox((ax + bx) / 2 + tz * 0.3, (az + bz) / 2 - tx * 0.3, tx, tz, len / 2 + 0.35, 0.36, Y(5.4), Y(6.5));
  }
  const kk = 5.0 / 12, nl = Math.hypot(kk, 1);
  style(PLAIN, '#E6E6E1');
  const blade = (x) => sr(x) + 0.4 + 1.6 * Math.max(0, Math.min(1, (670 - x) / 7.4)) ** 1.5;   // the blade sweeps up toward the corner
  spolyF(SAIL_ROOF, blade);
  style(PLAIN, '#5E5850'); spoly(SAIL_ROOF, (x) => sr(x) - 0.5, [-kk / nl, -1 / nl, 0]);
  style(PLAIN, '#E6E6E1');
  for (let i = 0, n = SAIL_ROOF.length / 2; i < n; i++) {
    const j = (i + 1) % n, ax = SAIL_ROOF[i * 2], az = SAIL_ROOF[i * 2 + 1], bx = SAIL_ROOF[j * 2], bz = SAIL_ROOF[j * 2 + 1];
    wall(ax, az, bx, bz, sr(ax) - 0.5, sr(bx) - 0.5, blade(ax), blade(bx));
  }
  glassS('#56646C', 1.4, 3.8, 0.5); wall(663.55, -194, 663.6, -204, Y(6.4), Y(6.4), Y(21.2), Y(21.2));   // glazed bay, west face
  solid(GLC, Y(HB[2]), ybG - 2, 'glc');
  solid(SAIL, sr(664), Y(HB[2] - 0.5), 'glc-sail', false);
  pave(650, 663.8, -229.4, -222.6, 0.12, '#9C6550');   // brick corner plaza where OSM's wedge was
  // The second-floor link to the hotel over the open courtyard passage from 5th St (not in OSM; "connected ... by a
  // bridge on the second floor", the GLC floor plans and the 2007 Tech Trolley photo): one glazed storey on a grey
  // metal band, a frameless glass canopy toward 5th St. It gets its own pad so the curtain-wall sill sits at Y(6.4);
  // the soffit is 5 m over the passage paving, and the collider spans only the bridge so the passage stays open.
  {
    const x0 = 698.9, x1 = 706.1, zN = -222.5, zS = -217, r = rect(x0, x1, zN, zS);
    pad = H(702.5, -219.75) - 0.5;
    const face = (y0, y1) => { wall(x0, zN, x1, zN, Y(y0), Y(y0), Y(y1), Y(y1)); wall(x1, zS, x0, zS, Y(y0), Y(y0), Y(y1), Y(y1)); };
    style(PLAIN, '#7B8494'); face(5.5, 6.4); face(9.9, 10.5);
    glassS('#4E5E66', 1.5, 3.5, 0.5); face(6.4, 9.9);
    style(PLAIN, '#8A9099', [0.25, 0, 0, 0]); hpoly(r, Y(5.5), false);   // soffit with downlights
    style(ROOF, '#8E8C86', [0, sd(), 0, 0]); hpoly(r, Y(10.5));
    style(PLAIN, '#9FB2B8', [0.1, 0, 0, 0]); obox(702.5, zN - 1.25, 1, 0, 2.9, 1.25, Y(4.4), Y(4.48));
    style(PLAIN, '#B9BDC2'); for (const x of [700, 702.5, 705]) obox(x, zN - 1.15, 0, 1, 1.15, 0.05, Y(4.48), Y(4.62));
    solid(r, Y(10.5), Y(5.5), 'glc-bridge');
  }

  // ================================================================== Barnes & Noble (w179047236) and Scheller (w42706834)
  {
    const sB = stats(BN), sS = stats(SCH);
    pad = (sB.median + sS.median) / 2; yb = Math.min(sB.min, sS.min) - 1.5;
  }
  const PB = pad, ybB = yb, onSch = edgeSet(SCH), onBN = edgeSet(BN), PERG = [TP[3], HB[3] + 2.0];
  walls(BN, Y(HB[3]), (nx, nz, mx, mz, len, ax, az, bx, bz) => {
    if (onSch.has(key(bx, bz, ax, az))) return null;                                  // against Scheller
    if (mx > 805 && mx < 813.9 && mz < -218) return null;                              // lantern faces, below
    if (nx < -0.9) return br(3, 1, BRK_B, { awn: GREEN, perg: PERG });                  // Spring St
    if (nz < -0.9 && mz < -224.5) return br(3, 1, BRK_B, { awn: GREEN, perg: PERG });   // 5th St
    if (mx > 835 && mz > -197.6) return br(3, 1, YEL);                                  // courtyard
    return br(3, mz < -196 ? 1 : 0, BRK_B);
  });
  walls(SCH, Y(HB[3]), (nx, nz, mx, mz, len, ax, az, bx, bz) => {
    if (onBN.has(key(bx, bz, ax, az))) return null;                                   // against B&N
    if (mx > 881 && mx < 884 && nx > 0.9) return null;                                 // atrium curtain wall, below
    if (mx > 870 && mx < 872.5 && mz > -198 && mz < -167 && nx < -0.9) return null;    // atrium glass on the courtyard
    if (nz < -0.9 && mz < -224) return br(3, 1, BRK_B, { awn: GREEN, perg: PERG });     // 5th St
    if (nx > 0.9 && mz < -205) return br(3, 1, BRK_B, { perg: PERG });                  // facing the lawn
    if (mx > 872 && mz > -174) return br(5, 0, BRK_B, { perg: nx > 0.9 ? PERG : null }); // east block
    if (mx > 836 && mx < 872 && mz > -198 && mz < -166) return br(3, 1, YEL);           // courtyard
    if (mx < 808 && nx < -0.9) return br(3, 1, BRK_B, { awn: GREEN });                 // Spring St
    return br(3, mz < -196 ? 1 : 0, BRK_B);
  });
  style(ROOF, '#8E8C86', [0, sd(), 0, 0]); hpoly(BN, Y(HB[3] - 0.05)); hpoly(SCH, Y(HB[3] - 0.05));
  HBk = HB[3]; bname = 'scheller';
  roofBoxes([[rect(812, 826, -200, -186), 2.2], [rect(850, 864, -160, -150), 2.6], [rect(888, 900, -165, -152), 2.2]]);
  // The passage from 5th St to the courtyard, bridged above the ground floor.
  style(BRICK, BRK_B, [3 / 255, sd(), 0, 0]); wallS(833.8, -224.95, 841.1, -224.85, Y(6.2), Y(HB[3]));
  style(BRICK, YEL, [3 / 255, sd(), 0, 1]); wallS(841.1, -198.2, 833.8, -198.2, Y(6.2), Y(HB[3]));
  style(PLAIN, '#D9D4C8', [0.3, 0, 0, 0]); hpoly(rect(833.8, 841.1, -224.9, -198.2), Y(6.2), false);
  style(ROOF, '#8E8C86', [0, sd(), 0, 0]); hpoly(rect(833.8, 841.1, -224.9, -198.2), Y(HB[3] - 0.05));
  pergola(833.8, -224.95, 841.1, -224.85, PERG[0], PERG[1]);
  // B&N corner lantern (mirrors the hotel's): glass toward 5th St over the sign band, a precast frame and a glass
  // slot toward Spring St, raked up toward Spring St.
  const BX0 = 805.35, BX1 = 814.0, BZ0 = -224.2, BZ1 = -218.1, BZG = -219.7;
  const brk = (x) => Y(27.0 + (3.5 * (BX1 - x)) / (BX1 - BX0));
  style(BRICK, PREC, [3 / 255, sd(), 1, 0]);
  wallS(BX0, BZ1, BX0, BZ0, yb, Y(6.4)); wallS(BX0, BZ0, BX1, BZ0, yb, Y(6.4));
  pre(1, 10.1, 3.75); wall(BX0, BZ0, BX1, BZ0, Y(6.4), Y(6.4), Y(10.1), Y(10.1));
  style(PLAIN, '#ECEBE6'); obox((BX0 + BX1) / 2, BZ0 - 0.3, 1, 0, (BX1 - BX0) / 2 + 0.3, 0.32, Y(9.85), Y(10.25));
  glassS('#4C5A62', 1.45, 3.75, 0);
  wall(BX0, BZ0, BX1, BZ0, Y(10.1), Y(10.1), brk(BX0), brk(BX1));
  wall(BX0, BZ1, BX0, BZG, Y(6.4), Y(6.4), brk(BX0), brk(BX0));
  wall(BX1, BZ0, BX1, BZ1, Y(HB[3]), Y(HB[3]), brk(BX1), brk(BX1));
  wall(BX0, BZG, BX0, BZ0, Y(25.4), Y(25.4), brk(BX0), brk(BX0));
  pre(1, 29, 3.75);
  wall(BX0, BZG, BX0, BZ0, Y(6.4), Y(6.4), Y(25.4), Y(25.4));
  wall(BX1, BZ1, BX0, BZ1, Y(HB[3]), Y(HB[3]), brk(BX1), brk(BX0));
  rakeCap(BX0 - 0.05, BX1 + 0.05, BZ0 - 0.05, BZ1 + 0.05, (x) => brk(x));
  // Scheller atrium: curtain wall toward the lawn under a deep white cantilever on slim columns; glass on the courtyard.
  const AT = 23.0;
  glassS('#1F3945', 1.6, 3.4, 0.5); wall(881.7, -209.4, 883, -173, Y(6), Y(6), Y(AT), Y(AT));
  style(BRICK, BRK_B, [5 / 255, sd(), 0, 0]); wallS(881.7, -209.4, 882.21, -195, yb, Y(6));
  style(BRICK, '#D8D8D2', [5 / 255, sd(), 1, 0]); wallS(882.21, -195, 883, -173, yb, Y(6));
  const ATR = [872, -209.4, 881.7, -209.4, 883, -173, 870.75, -173];
  walls(ATR, Y(AT), (nx) => (nx > 0.9 ? null : { k: PLAIN, hex: '#E4E4E0', q: [0, 0, 0, 0], y0: Y(HB[3] - 0.1) }));
  style(ROOF, '#8E8C86', [0, sd(), 0, 0]); hpoly(ATR, Y(AT - 0.05));
  style(BRICK, '#D8D8D2', [5 / 255, sd(), 1, 0]); wallS(870.6, -167.4, 872, -197.6, yb, Y(5.8));
  style(PLAIN, '#E4E4E0'); wallS(870.6, -167.4, 872, -197.6, Y(5.8), Y(6.8)); wallS(870.6, -167.4, 872, -197.6, Y(HB[3] - 1.3), Y(HB[3]));
  glassS('#1F3945', 1.6, 3.75, 0.5); wall(870.6, -167.4, 872, -197.6, Y(6.8), Y(6.8), Y(HB[3] - 1.3), Y(HB[3] - 1.3));
  {
    const tx = 1.3 / 36.42, tz = 36.4 / 36.42;
    style(PLAIN, '#DCE2E8', [0.08, 0, 0, 0]); obox(882.35 + tz * 1.5, -191.2 - tx * 1.5, tx, tz, 19.6, 2.1, Y(AT), Y(AT + 0.7));
    style(PLAIN, '#E9ECEE');
    for (let k = 0; k < 6; k++) {
      const s = -15 + k * 6, x = 882.35 + tx * s + tz * 3.0, z = -191.2 + tz * s - tx * 3.0;
      cyl(x, z, 0.2, H(x, z) - 0.3, Y(5.7)); post(x, z, 0.25, Y(5.7), H(x, z) - 2, `atrium-col${k}`);
    }
    // White band over the recessed ground floor, carried by the columns.
    style(PLAIN, '#E9ECEE', [0.05, 0, 0, 0]); obox(882.35 + tz * 1.6, -191.2 - tx * 1.6, tx, tz, 18.2, 1.75, Y(5.6), Y(6.4));
  }
  // Courtyard: red brick paving, a raised terrace with steps by the atrium glass; light cafe paving under the cantilever.
  pave(835.6, 872.0, -197.7, -167.4, 0.12, '#9C6550');   // up to the walls; the 0.12 lift clears the OSM footways
  pave(833.7, 841.4, -224.9, -197.7, 0.12, '#9C6550');   // the passage under the bridge to 5th St
  pave(883.2, 891.5, -211.0, -171.0, 0.12, '#BDB6A8');
  const gt = Math.max(H(864.2, -194.5), H(870.5, -194.5), H(864.2, -170), H(870.5, -170)), TT = gt + 0.85;
  const gb = Math.min(H(864.2, -194.5), H(864.2, -170), H(860.4, -182)) - 0.4;
  // Steps down to the paving at their foot: risers of at most 0.17 m on 0.45 m treads (the walk probe looks 0.4 m ahead).
  const g0 = H(860.4, -182) + 0.12, nS = Math.ceil((TT - g0) / 0.17) - 1, hS = (TT - g0) / (nS + 1);
  style(PLAIN, '#BDB6A8'); walls(rect(864.2, 870.5, -194.5, -170), TT, () => ({ k: PLAIN, hex: '#BDB6A8', q: [0, 0, 0, 0], y0: gb }));
  style(PAVE, '#A77060'); hpoly(rect(864.2, 870.5, -194.5, -170), TT);
  style(PLAIN, '#C4BDAF');
  for (let k = 1; k <= nS; k++) obox(864.425 - 0.45 * k, -182, 0, 1, 4, 0.225, gb, TT - hS * k);
  for (const [x, z] of [[888.6, -201], [889.2, -192.5], [888.4, -185], [889.4, -177.5]]) {
    const TT = H(x, z) + 0.12;   // on the cafe paving
    style(PLAIN, '#CFCFCB'); cyl(x, z, 0.04, TT, TT + 2.5, 6);
    style(PLAIN, '#EFEEEA', [0.05, 0, 0, 0]);
    for (let k = 0; k < 8; k++) {
      const a0 = (k / 8) * Math.PI * 2, a1 = ((k + 1) / 8) * Math.PI * 2;
      const rim = (a) => [x + Math.cos(a) * 1.4, TT + 2.2, z + Math.sin(a) * 1.4];
      const apex = [x, TT + 2.75, z], am = (a0 + a1) / 2;
      const v = [apex, rim(a0), rim(a1)].map((p) => vx(p[0], p[1], p[2], Math.cos(am) * 0.4, 1, Math.sin(am) * 0.4, 0, 0, 0));
      tri(v[0], v[1], v[2], 0, 1, 0);
      const w = [[x, TT + 2.65, z], rim(a0), rim(a1)].map((p) => vx(p[0], p[1] - 0.02, p[2], 0, -1, 0, 0, 0, 0));
      tri(w[0], w[1], w[2], 0, -1, 0);
    }
    post(x, z, 0.06, TT + 2.2, TT - 1, `umbrella${x}`);
  }
  solid(rect(864.2, 870.5, -194.5, -170), TT, gt - 2, 'terrace');
  // Four young trees in square stone planters on the paving.
  const ico = new THREE.IcosahedronGeometry(1, 1), ip = ico.attributes.position.array;
  [[843.5, -191], [843.5, -174], [856, -191.5], [856.5, -173.5]].forEach(([x, z], t) => {
    const g = H(x, z);
    style(PLAIN, '#BDB6A8'); obox(x, z, 1, 0, 0.9, 0.9, g - 0.3, g + 0.5);
    style(PLAIN, '#5A4B40'); cyl(x, z, 0.12, g + 0.5, g + 3.4, 6);
    style(PLAIN, ['#4F7A33', '#5E8236', '#4C6A35', '#567A38'][t]);
    for (const [ox, oy, oz, r] of [[0, 4.6, 0, 1.8], [0.6, 5.6, -0.4, 1.3], [-0.5, 5.1, 0.6, 1.2]]) {
      for (let k = 0; k < ip.length; k += 9) {
        const cx = (ip[k] + ip[k + 3] + ip[k + 6]) / 3, cy = (ip[k + 1] + ip[k + 4] + ip[k + 7]) / 3, cz = (ip[k + 2] + ip[k + 5] + ip[k + 8]) / 3, cl = Math.hypot(cx, cy, cz);
        const v = [0, 3, 6].map((o) => vx(x + ox + ip[k + o] * r, g + oy + ip[k + o + 1] * r * 0.85, z + oz + ip[k + o + 2] * r, cx / cl, cy / cl, cz / cl, 0, 0, 0));
        tri(v[0], v[1], v[2], cx, cy, cz);
      }
    }
    solid(rect(x - 0.9, x + 0.9, z - 0.9, z + 0.9), g + 0.5, g - 1, `planter${t}`, false);
    post(x, z, 0.2, g + 3.4, g, `tree${t}`);
  });
  ico.dispose();
  for (let k = 1; k <= nS; k++) solid(rect(864.2 - 0.45 * k, 864.65 - 0.45 * k, -186, -178), TT - hS * k, gb - 2, `step${k}`);
  solid(BN, Y(HB[3]), ybB - 2, 'bn');
  solid(SCH, Y(HB[3]), ybB - 2, 'scheller');
  solid(rect(833.8, 841.1, -224.9, -198.2), Y(HB[3]), Y(6.0), 'bridge');
  solid(rect(BX0, BX1, BZ0, BZ1), brk(BX1), Y(HB[3] - 0.5), 'bn-lantern', false);

  // ================================================================== Economic Development Building (w42706863)
  on(EDB);
  const ybE = yb;
  walls(EDB, Y(HB[4]), (nx, nz, mx) => (nx < -0.9 && mx < 755 ? br(4, 0, BRK_E, { y0: Y(13.9) }) : br(4, 1, BRK_E)));
  const ES = rect(753.3, 775.3, -130.6, -59.6);
  style(PLAIN, '#E4E2DC'); hpoly(ES, Y(18.45)); hpoly(ES, Y(HB[4]), false); walls(ES, Y(18.45), plainS('#E4E2DC', Y(HB[4])));
  // Three-storey glass bay wrapping the south-east corner, in a white frame.
  glassS('#1A2433', 1.4, 3.8, 0.5);
  wall(773.9, -69, 773.9, -62.8, Y(5.6), Y(5.6), Y(17.2), Y(17.2));
  wall(773.9, -62.8, 769.9, -62.8, Y(5.6), Y(5.6), Y(17.2), Y(17.2));
  wall(772.7, -69, 773.9, -69, Y(5.6), Y(5.6), Y(17.2), Y(17.2));
  style(PLAIN, '#ECEBE6');
  for (const [y0, y1] of [[5.15, 5.6], [9.1, 9.8], [12.9, 13.6], [17.2, 17.65]]) hpoly(rect(769.7, 774.1, -69.2, -62.6), Y(y1)), hpoly(rect(769.7, 774.1, -69.2, -62.6), Y(y0), false),
    walls(rect(769.7, 774.1, -69.2, -62.6), Y(y1), (nx, nz) => (nx < -0.9 ? null : { k: PLAIN, hex: '#ECEBE6', q: [0, 0, 0, 0], y0: Y(y0) }));
  obox(773.95, -62.85, 0, 1, 0.14, 0.14, Y(5.6), Y(17.2));
  HBk = 18.45; bname = 'edb'; roofBoxes([[rect(758, 768, -110, -95), 2.0]]);
  solid(EDB, Y(18.45), ybE - 2, 'edb');

  // ================================================================== Technology Square Parking Deck (r3321074)
  on(DECK);
  const ybD = yb;
  walls(DECK, Y(15.7), (nx, nz, mx, mz) => (mz < -140 && mx < 752 ? null : { k: DECKK, hex: '#BDBBB3', q: [0, sd(), 0, 0] }));
  style(ROOF, '#8F8D88', [0, sd(), 1, 0]); hpoly(DECK, Y(15.7));
  pre(0, 0, 3.4); walls(rect(686, 692, -140.5, -134.5), Y(19.2), () => ({ k: PRECAST, hex: PREC, q: [0, sd(), 0, 0.42], y0: Y(15.5) }));
  walls(rect(746.5, 752.5, -69, -63), Y(19.2), () => ({ k: PRECAST, hex: PREC, q: [0, sd(), 0, 0.42], y0: Y(15.5) }));
  style(ROOF, '#8E8C86'); hpoly(rect(686, 692, -140.5, -134.5), Y(19.2)); hpoly(rect(746.5, 752.5, -69, -63), Y(19.2));
  solid(DECK, Y(15.7), ybD - 2, 'deck');
  solid(rect(686, 692, -140.5, -134.5), Y(19.2), Y(15), 'deck-stair0');
  solid(rect(746.5, 752.5, -69, -63), Y(19.2), Y(15), 'deck-stair1');

  // ================================================================== street furniture
  // Gold wayfinding signs (2007 photo): one square gold post at the panel's edge, the 1.3 x 2.6 m gold panel (bottom
  // 2.4 m up, cream footer band) with navy text on one side of it, and a navy blade on two brackets on the other side,
  // in the same plane. Text: WAYTEXT below.
  for (const [x, z, tx, tz] of WAY) {
    const g = H(x, z), at = (d) => [x + tx * d, z + tz * d];
    style(PLAIN, '#E0A526'); obox(...at(0.75), tx, tz, 0.1, 0.1, g - 0.3, g + 5.0);
    style(PLAIN, '#F1E6C8'); obox(x, z, tx, tz, 0.65, 0.06, g + 2.4, g + 2.75);
    style(PLAIN, '#E8A92A'); obox(x, z, tx, tz, 0.65, 0.06, g + 2.75, g + 5.0);
    style(PLAIN, '#D9DCDD'); for (const y of [2.75, 4.05]) obox(...at(0.92), tx, tz, 0.07, 0.02, g + y, g + y + 0.12);
    style(PLAIN, '#2B3A5C'); obox(...at(1.34), tx, tz, 0.35, 0.035, g + 2.52, g + 4.35);
    // the post reaches the ground; the panel and blade start 2.4 m up, so people walk under them
    post(...at(0.75), 0.12, g + 5.0, g - 1, `pylon${x}`);
    solid(rect(x - 0.65 * tx - 0.1 * tz, x + 1.69 * tx + 0.1 * tz, z - 0.65 * tz - 0.1 * tx, z + 1.69 * tz + 0.1 * tx), g + 5.0, g + 2.3, `pylon${x}-panel`, false);
  }
  // The stainless "Technology Square" wedge on the 5th St lawn, low toward its ends.
  style(PLAIN, '#B6B5B2', [0.04, 0, 0, 0]);
  wedge(902.5, -227.5, 914.5, -227.5, 0.6, 1.4, 0.22); wedge(914.5, -227.5, 914.5, -219.5, 1.4, 0.6, 0.22);
  const GL = H(908.5, -227.7);
  solid(rect(902.5, 914.72, -227.72, -227.28), GL + 1.4, GL - 1, 'sign-5th', false);
  solid(rect(914.28, 914.72, -227.5, -219.5), GL + 1.4, GL - 1, 'sign-wp', false);

  // ------------------------------------------------------------------ meshes
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(B.c), 3, true));
  geo.setAttribute('aW', new THREE.Float32BufferAttribute(B.a, 4));
  geo.setAttribute('aP', new THREE.BufferAttribute(new Uint8Array(B.q), 4, true));
  geo.setAttribute('aG', new THREE.Float32BufferAttribute(B.g, 1));
  geo.setIndex(B.nv > 65535 ? new THREE.Uint32BufferAttribute(B.i, 1) : new THREE.Uint16BufferAttribute(B.i, 1));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, facadeMaterial(look));
  mesh.matrixAutoUpdate = false;
  mesh.name = 'tech_square:body';
  // Letters: [parts, centre, reading direction, glyph up, normal, max height, max width, glow, warm]
  const letters = signMesh(THREE, look, [
    [[['GEORGIA TECH  ', NAVY], ['Hotel and Conference Center', NAVY]], [770.15, PH + 7.05, kz - 0.12], [-1, 0, 0], [0, 1, 0], [0, 0, -1], 0.48, 9.2, 0, 0],
    [[['BARNES & NOBLE', '#2E2C2A']], [809.7, PB + 7.3, BZ0 - 0.12], [-1, 0, 0], [0, 1, 0], [0, 0, -1], 0.8, 8.0, 0.75, 1],
    [[['@ Georgia Tech', '#2E2C2A']], [809.7, PB + 6.68, BZ0 - 0.12], [-1, 0, 0], [0, 1, 0], [0, 0, -1], 0.45, 4.2, 0.6, 1],
    [[['800 Spring Street NW', '#3A3A3C']], [LX1 + 0.12, PH + 6.0, -224.2], [0, 0, -1], [0, 1, 0], [1, 0, 0], 0.3, 2.8, 0, 0],
    [[['GEORGIA TECH HOTEL', '#F1EEE6']], [775.6, PH + 12.5, -200.27], [0, 1, 0], [1, 0, 0], [0, 0, -1], 0.75, 6.4, 0.7, 0.3],
    [[['GEORGIA TECH HOTEL', '#F1EEE6']], [775.6, PH + 12.5, -199.73], [0, 1, 0], [-1, 0, 0], [0, 0, 1], 0.75, 6.4, 0.7, 0.3],
    [[['Tech', '#34383E'], ['nology', '#ECE9E1']], [913.9, GL + 0.95, -227.75], [-1, 0, 0], [0, 1, 0], [0, 0, -1], 0.36, 6, 0.2, 1, 1],
    [[['Square', '#34383E']], [913.9, GL + 0.55, -227.75], [-1, 0, 0], [0, 1, 0], [0, 0, -1], 0.36, 6, 0.2, 1, 1],
    ...WAYTEXT(H),
  ]);
  const group = new THREE.Group();
  group.name = 'landmark:tech_square';
  group.add(mesh, letters);
  ctx.castShadow(mesh);

  // Plazas and structures the street trees must keep clear of (the two 5th St forecourts keep both lanterns in view).
  for (const r of [rect(755.6, 777.6, -175.4, -135), rect(835.6, 872.2, -197.9, -167.2), rect(833.7, 841.4, -224.9, -197.7), rect(901, 916, -229.5, -218),
    rect(883, 891.5, -211.5, -170.5), rect(764.6, 775.6, -227.2, -225.6), rect(645, 677, -232, -228.5),
    rect(760, 777, -238.5, -227.2), rect(799, 814.5, -238.5, -224.2), rect(653.2, 654.8, -233.8, -231.4), rect(777, 779.4, -110.8, -109.2), rect(650, 664, -229.4, -222.6)]) ctx.treeless.push(F(r));
  return group;
}

// ---------------------------------------------------------------------- the facade material
function facadeMaterial(look) {
  const u = (hex) => ({ value: look.linV(hex) });
  const arr = (a) => `float[${a.length}](${a.map((x) => x.toFixed(3)).join(', ')})`;
  return look.litMaterial({
    vertexColors: true,
    uniforms: {
      uCream: u('#D9CFBA'), uPanel: u('#D3CDC0'), uGlass: u('#2F3A44'), uMull: u('#2B2D30'), uFascia: u('#3B3B3D'),
      uGran: u('#6C6761'), uFin: u('#E2E3E0'), uSlab: u('#B8B5AE'),
    },
    vertexPars: /* glsl */ `
attribute vec4 aW; attribute vec4 aP; attribute float aG;
varying vec4 vW; varying vec4 vP; varying float vG;`,
    vertexMain: /* glsl */ `
vColor = pow(vColor, vec3(2.2));
vW = aW; vP = aP; vG = aG;`,
    fragmentPars: /* glsl */ `
varying vec4 vW; varying vec4 vP; varying float vG;
uniform vec3 uCream, uPanel, uGlass, uMull, uFascia, uGran, uFin, uSlab;
const float SFA[6] = ${arr(SF)};
const float F0A[6] = ${arr(F0)};
const float FHA[6] = ${arr(FH)};
const float TPA[6] = ${arr(TP)};
const float HBA[6] = ${arr(HB)};
const float BAYA[6] = ${arr(BAY)};
const float WWA[6] = ${arr(WW)};
const float BNDA[6] = ${arr(BND)};
const float RIBA[6] = ${arr(RIB)};
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
// What glass mirrors: street and buildings when the reflected ray points down, a muted sky when it points up.
vec3 skyRefl(vec3 R, vec3 nn, float tilt) {
  vec3 rf = reflect(R, nn);
  float y = rf.y + tilt;
  vec3 s = mix(uHorizon, uSkyMid, clamp(y * 1.6 + 0.15, 0.0, 1.0));
  s = mix(vec3(0.09, 0.095, 0.1) + uHorizon * 0.18, s, smoothstep(-0.02, 0.22, y));
  return mix(s, vec3(luma(s)), 0.35);
}
// A room of height hs and depth dd behind the pane (interior mapping). lamp: how much lit ceiling is seen.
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
    return vec3(0.13, 0.1, 0.085) * (0.85 + 0.3 * hash2(floor(vec2(x, z) * 0.8) + seed));
  }
  float x = u + dd * a, y = fy + s * dd;
  float k = hash2(vec2(floor(x / 1.8), seed + 5.0));
  vec3 w = vec3(0.22, 0.19, 0.16) * (0.7 + 0.6 * k);
  w = mix(w, vec3(0.1, 0.09, 0.08), step(y, 1.9) * step(0.55, k));
  lamp = 0.25;
  return w;
}`,
    fragmentMain: /* glsl */ `
int kind = int(vW.w + 0.5);
float u = vW.x, v = vW.y, L = max(vW.z, 0.05);
float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4);
vec3 n0 = n;
vec3 R = normalize(vWorld - uCamPos);
vec3 T = vec3(-n0.z, 0.0, n0.x);
float rN = max(-dot(R, n0), 0.04);
float rT = dot(R, T);
float fres = 0.2 + 0.55 * pow(1.0 - rN, 3.0);
float seed = vP.y * 255.0;
vec3 wc = vec3(1.0, 0.62, 0.32);
float glow = 0.0, lamp = 0.25;

if (kind == 1) {
  // ---- the 2003 brick family: storefronts, cast-stone band, brick floors with punched windows, light top floor
  int b = int(vP.x * 255.0 + 0.5);
  float SF = SFA[b], F0 = F0A[b], FH = FHA[b], TP = TPA[b], HB = HBA[b];
  float nb = max(1.0, floor(L / BAYA[b] + 0.5)), bw = L / nb;
  float bi = floor(u / bw), fx = u - (bi + 0.5) * bw;
  vec3 brick = vColor * (0.88 + 0.2 * vnoise(vec2(u * 0.37, v * 0.29) + seed));
  float bk = clamp(0.05 / max(au, av) - 0.5, 0.0, 1.0);
  vec2 bc = vec2(u / 0.4 + 0.5 * floor(v / 0.2), v / 0.2);
  brick *= mix(1.0, 0.9 + 0.2 * hash2(floor(bc) + seed), bk);
  brick *= 1.0 - 0.12 * thin((0.5 - abs(fract(bc.y) - 0.5)) * 0.2, 0.006, av);
  if (vP.w > 0.5) {   // smooth yellow panels round the courtyard
    brick = vColor * (0.95 + 0.06 * vnoise(vec2(u, v) * 0.3 + seed));
    brick *= 1.0 - 0.1 * max(thin((0.5 - abs(fract(v / 1.25) - 0.5)) * 1.25, 0.012, av), thin((0.5 - abs(fract(u / 2.4) - 0.5)) * 2.4, 0.012, au));
  }
  vec3 cream = uCream * (0.94 + 0.08 * vnoise(vec2(u, v) * 0.8 + seed));
  vec3 c = brick, avgC = brick, gl = vec3(0.0);
  float win = 0.0, avgW = 0.0, share = 0.42, cellH = FH, farG = 0.0, nearG = 0.0;
  vec2 cell = vec2(bi + seed * 7.0, 0.0);
  bool shop = false;
  if (v < F0 && vP.z > 0.5) {
    // storefront bays between brick piers: granite base following the sidewalk, lit rooms, a dark sign band
    float sb = max(vG + (b == 4 ? 0.75 : 0.3), SF - 7.0), st = SF - (b == 4 ? 0.9 : 0.55), gw = 0.5 * bw - (b == 4 ? 0.62 : 0.32);
    float zone = inside(v, sb, st, av);
    win = inside(abs(fx), -1.0, gw, au) * zone;
    float np = max(1.0, floor(2.0 * gw / 1.6 + 0.5)), pw = 2.0 * gw / np;
    float mul = max(thin((0.5 - abs(fract((fx + gw) / pw) - 0.5)) * pw, 0.04, au), thin(abs(v - sb - 2.9), 0.035, av) * step(3.6, st - sb));
    vec3 rm = room(fx + gw, v - sb, max(st - sb, 2.5), 7.0, R, T, rN, bi + seed, lamp);
    gl = mix(mix(rm * vec3(1.0, 0.93, 0.85), skyRefl(R, n0, 0.0) * 0.7, fres * 0.75), uMull, mul);
    c = mix(brick, uFascia, inside(v, st, SF, av));
    c = mix(c, uGran * (0.9 + 0.15 * vnoise(vec2(u, v) * 1.5)), 1.0 - step(sb, v));
    c = mix(c, cream, inside(v, SF, F0 + 0.02, av));
    shop = true; cellH = max(st - sb, 2.0);
    avgC = mix(c, vec3(0.1, 0.1, 0.11), 0.6 * zone);
    nearG = win * (1.0 - mul) * (0.45 + 0.55 * lamp);
    farG = 0.55 * zone;
  } else if (v < F0) {
    float ww = 0.5 * WWA[b] * bw;
    win = inside(abs(fx), -1.0, ww, au) * inside(v, max(1.0, vG + 0.9), SF - 0.9, av);
    c = mix(brick, uGran * 0.95, 1.0 - step(vG + 0.45, v));
    c = mix(c, cream, inside(v, SF, F0 + 0.02, av));
    cell.y = 1.0;
    avgW = 2.0 * ww / bw * 0.55;
  } else if (v < TP) {
    float fi = floor((v - F0) / FH), fy = v - F0 - fi * FH;
    float ww = 0.5 * WWA[b] * bw, sill = b == 5 ? 0.45 : 0.85, head = FH - (b == 5 ? 0.4 : 0.7);
    win = inside(abs(fx), -1.0, ww, au) * inside(fy, sill, head, av);
    if (b == 5) { float p5 = 2.0 * ww / 3.0; win *= 1.0 - thin((0.5 - abs(fract((fx + ww) / p5) - 0.5)) * p5, 0.05, au); }
    float tr = inside(abs(fx), -1.0, ww + 0.12, au) * max(inside(fy, sill - 0.16, sill, av), inside(fy, head, head + 0.26, av));
    float fl = thin(min(fy, FH - fy), 0.09, av);
    float bands = BNDA[b] * max(thin(abs(fy - sill + 0.08), 0.07, av), thin(abs(fy - head - 0.13), 0.07, av));
    c = mix(brick, cream, clamp(max(max(tr, fl), bands), 0.0, 1.0));
    if (b == 5) c = mix(c, uPanel * 0.9, inside(abs(fx), -1.0, ww + 0.05, au));   // light spandrels in the glazed bays
    cell.y = fi + 2.0;
    avgW = 2.0 * ww / bw * (head - sill) / FH;
    avgC = mix(brick, cream, 0.12 + 0.12 * BNDA[b]);
  } else {
    // light top floors: cream panels with one ribbon window, or punched windows on each floor
    float ty = v - TP, th = HB - TP;
    c = vP.w > 0.5 ? brick : uPanel * (0.95 + 0.06 * vnoise(vec2(u, v) * 0.6 + seed));
    c *= 1.0 - 0.1 * thin((0.5 - abs(fract(u / 1.5) - 0.5)) * 1.5, 0.01, au);
    if (RIBA[b] > 0.5 && vP.w < 0.5) {
      float rw = 0.5 * bw - 0.3, rt = min(th - 0.9, 3.0);
      win = inside(abs(fx), -1.0, rw, au) * inside(ty, 0.8, rt, av);
      float np = max(1.0, floor(2.0 * rw / 1.25 + 0.5)), pw = 2.0 * rw / np;
      win *= 1.0 - thin((0.5 - abs(fract((fx + rw) / pw) - 0.5)) * pw, 0.035, au);
      cell.y = 40.0; cellH = th;
      avgW = 2.0 * rw / bw * (rt - 0.8) / th;
    } else {
      float fi = floor(ty / FH), fy = ty - fi * FH, ww = 0.5 * WWA[b] * bw;
      win = inside(abs(fx), -1.0, ww, au) * inside(fy, 0.8, FH - 0.6, av) * step(ty, th - 0.9);
      cell.y = 40.0 + fi;
      avgW = 2.0 * ww / bw * (FH - 1.4) / FH;
    }
    share = 0.35; avgC = vP.w > 0.5 ? brick : uPanel;
  }
  // coping and its shadow line
  c = mix(c, uCream * 1.04, inside(v, HB - 0.4, 1e4, av));
  c *= 1.0 - 0.3 * inside(v, HB - 0.55, HB - 0.4, av);
  if (!shop) {
    float hc = hash2(cell);
    gl = mix(uGlass * (0.78 + 0.3 * hc), skyRefl(R, n0, (hash2(cell + 3.0) - 0.5) * 0.3) * 0.72, fres);
    gl *= 1.0 - 0.3 * smoothstep(0.75, 1.0, fract(v / FH));
    nearG = win * step(hash2b(cell * 1.37 + 11.0), share) * (0.3 + 0.45 * hash2(cell + 23.0));
    farG = share * 0.3 * avgW;
  }
  albedo = mix(c, gl, win);
  float fine = smoothstep(1.6, 4.5, min(bw / au, cellH / av));
  albedo = mix(mix(avgC, uGlass * 0.9, avgW), albedo, fine);
  glow = mix(farG, nearG, fine);
  wc = mix(vec3(1.0, 0.55, 0.25), vec3(1.0, 0.78, 0.5), hash2(cell + 7.0));
  shadeK *= mix(0.78, 1.0, smoothstep(vG - 0.5, vG + 2.5, v));
} else if (kind == 2) {
  // ---- lantern, sail and atrium glass: white fins in front (parallax), floor slabs and lit rooms behind
  float pw0 = max(vP.x * 4.0, 0.5), FHg = max(vP.w * 8.0, 2.5), tint = vP.z;
  float nb = max(1.0, floor(L / pw0 + 0.5)), pw = L / nb;
  float ci = floor(u / pw), fu = u - ci * pw;
  if (tint < 0.25 || tint > 0.75) {
    // lanterns and the GLC sail: glass on thin mullions, a sunshade blade at every floor (bright edge, its underside seen
    // from below), slab edges and lit rooms behind
    float fl = floor((v - 6.4) / FHg), fy = v - 6.4 - fl * FHg;
    float mul = thin(min(fu, pw - fu), 0.03, au);
    float under = inside(fy, FHg - min(0.6 * max(R.y, 0.0) / rN, 1.2), FHg + 1.0, av);
    float edge = inside(fy, -0.01, 0.09, av);
    float hv = hash2(vec2(ci, fl) + seed);
    vec3 rm = room(fu, fy, FHg, 7.0, R, T, rN, ci + fl * 13.0 + seed, lamp);
    vec3 refl = skyRefl(R, n0, (hv - 0.5) * 0.3);
    vec3 g = mix(vColor * (0.8 + 0.3 * hv) + rm * 0.22, refl * mix(vec3(0.86, 0.95, 1.0), vec3(0.78, 0.88, 0.64), step(0.75, tint)), mix(0.35 + 0.5 * fres, 0.22 + 0.4 * fres, step(0.75, tint)));
    g = mix(g, uSlab * 0.55, inside(fy, 0.09, 0.7, av) * 0.6);
    g = mix(g, uFin * 0.82, mul);
    g = mix(g, uFin * 0.6, under);
    g = mix(g, uFin, edge);
    float fine = smoothstep(1.4, 3.5, min(pw / au, FHg / av));
    albedo = mix(mix(vColor * 0.9 + refl * mix(0.45, 0.3, step(0.75, tint)), uFin * 0.8, 0.12), g, fine);
    glow = 0.5 * mix(0.8, (1.0 - mul) * (1.0 - under) * (0.6 + 0.4 * lamp), fine);
    wc = tint > 0.75 ? vec3(0.95, 0.84, 0.66) : vec3(1.0, 0.78, 0.52);
  } else {
    // curtain wall: white mullions and transoms on the pane grid, a spandrel band at each floor
    float fl = floor((v - 6.4) / FHg), fy = v - 6.4 - fl * FHg;
    float mul = max(thin(min(fu, pw - fu), 0.025, au), max(thin(min(fy, FHg - fy), 0.08, av), thin(abs(fy - FHg * 0.62), 0.04, av)));
    float spand = inside(fy, -0.1, 0.75, av);
    float hv = hash2(vec2(ci, fl) + seed);
    vec3 rm = room(fu, fy, FHg, 9.0, R, T, rN, ci + fl * 13.0 + seed, lamp);
    vec3 refl = skyRefl(R, n0, (hv - 0.5) * 0.25) * vec3(0.84, 0.95, 0.95);
    vec3 g = mix(vColor * (0.85 + 0.25 * hv) + rm * 0.18, refl, 0.05 + 0.25 * fres);
    g = mix(g, vColor * 0.55 + refl * 0.25, spand * 0.7);
    g = mix(g, uFin * 0.9, mul);
    float fine = smoothstep(1.4, 3.5, min(pw / au, FHg / av));
    albedo = mix(vColor * 0.85 + refl * 0.15 + uFin * 0.06, g, fine);
    glow = mix(0.5, (1.0 - mul) * (1.0 - spand) * (0.55 + 0.45 * lamp), fine) * 0.75;
    wc = vec3(1.0, 0.85, 0.62);
  }
} else if (kind == 3) {
  // ---- precast panels, optionally with narrow vertical windows
  float FHp = max(vP.w * 8.0, 2.5);
  vec3 c = vColor * (0.94 + 0.08 * vnoise(vec2(u, v) * 0.5 + seed));
  float jv = thin((0.5 - abs(fract(u / 1.5) - 0.5)) * 1.5, 0.01, au);
  float jh = thin((0.5 - abs(fract((v - 6.4) / (FHp * 0.5)) - 0.5)) * FHp * 0.5, 0.01, av);
  c *= 1.0 - 0.12 * max(jv, jh);
  if (vP.x > 0.5) {
    float nb = max(1.0, floor(L / 3.0 + 0.5)), bw = L / nb;
    float bi = floor(u / bw), fx = u - (bi + 0.5) * bw;
    float fi = floor((v - 6.4) / FHp), fy = v - 6.4 - fi * FHp;
    float zone = inside(v, 8.0, vP.z * 50.0, av);
    float win = inside(abs(fx), -1.0, 0.3, au) * inside(fy, 0.7, FHp - 0.5, av) * zone;
    vec2 cell = vec2(bi + seed, fi);
    vec3 gl = mix(uGlass * (0.8 + 0.3 * hash2(cell)), skyRefl(R, n0, 0.0) * 0.7, fres);
    float fine = smoothstep(1.6, 4.5, min(bw / au, FHp / av));
    c = mix(mix(c, uGlass, 0.1 * zone), mix(c, gl, win), fine);
    glow = mix(0.06 * zone, win * step(hash2b(cell * 1.37 + 5.0), 0.5) * 0.6, fine);
  }
  albedo = c;
} else if (kind == 4) {
  // ---- parking deck: precast spandrels, dark open floors, louvres in some bays, columns at each bay
  float nb = max(1.0, floor(L / 8.6 + 0.5)), bw = L / nb;
  float bi = floor(u / bw), fx = u - (bi + 0.5) * bw;
  float lv = floor(v / 3.1), fy = v - lv * 3.1;
  float open = inside(fy, 1.15, 3.0, av) * inside(abs(fx), -1.0, 0.5 * bw - 0.35, au) * inside(v, 0.0, 14.5, av);
  float louv = step(0.2, hash2(vec2(bi, lv) + seed)) * (0.6 + 0.4 * thin(0.5 - abs(fract(fy / 0.28) - 0.5), 0.12, av / 0.28));
  vec3 conc = vColor * (0.92 + 0.1 * vnoise(vec2(u * 0.3, v * 0.5) + seed));
  vec3 dark = vec3(0.035, 0.037, 0.04) + vColor * 0.06 * smoothstep(3.0, 1.15, fy);
  vec3 c = mix(conc, mix(dark, conc * 0.75, louv * 0.7), open);
  float fine = smoothstep(1.6, 4.5, min(bw / au, 3.1 / av));
  albedo = mix(mix(conc, dark, 0.4), c, fine);
  glow = open * (1.0 - louv * 0.6) * mix(0.5, 0.6 + 0.4 * hash2(vec2(bi, lv)), fine) * 0.22;
  wc = vec3(1.0, 0.85, 0.6);
} else if (kind == 5) {
  // ---- roofs; the deck top gets its stall lines
  vec2 p = vWorld.xz;
  albedo = vColor * (0.86 + 0.2 * fbm3(p * 0.11 + seed));
  if (vP.z > 0.5) {
    float ax = max(fwidth(p.x), 1e-4);
    float stall = step(3.2, abs(fract(p.y / 16.5) - 0.5) * 16.5);
    albedo = mix(albedo, vec3(0.78, 0.77, 0.72), thin((0.5 - abs(fract(p.x / 2.7) - 0.5)) * 2.7, 0.05, ax) * stall);
  }
} else if (kind == 6) {
  // ---- red brick pavers (running bond)
  vec2 p = vWorld.xz;
  vec2 q = vec2(p.x / 0.2 + 0.5 * floor(p.y / 0.1), p.y / 0.1);
  float ax = max(fwidth(q.x), 1e-4), az = max(fwidth(q.y), 1e-4);
  float bk = clamp(0.6 / max(ax, az) - 0.5, 0.0, 1.0);
  float j = max(thin(0.5 - abs(fract(q.x) - 0.5), 0.04, ax), thin(0.5 - abs(fract(q.y) - 0.5), 0.06, az));
  albedo = vColor * (0.86 + 0.2 * fbm3(p * 0.3)) * mix(1.0, 0.88 + 0.24 * hash2(floor(q)), bk) * (1.0 - 0.3 * j);
} else if (kind == 7) {
  // ---- painted steel, stone, stainless; vP.x makes it a light (sign bands, canopy undersides)
  albedo = vColor * (0.95 + 0.08 * vnoise(vWorld.xz * 0.5 + vWorld.y * 0.3));
  emissive += mix(vColor, vec3(1.0, 0.8, 0.55), 0.6) * vP.x * 1.3 * uNight;
} else {
  // ---- awning fabric, warm light from the shops on its underside
  albedo = vColor * (0.9 + 0.1 * vnoise(vWorld.xz * 1.5 + vWorld.y * 2.0));
  if (n0.y < -0.2) emissive += vec3(1.0, 0.68, 0.4) * 0.12 * uNight;
}
emissive += wc * glow * uNight;
`,
  });
}

// ---------------------------------------------------------------------- wayfinding signs
// [x, z, tx, tz]: pole position and the direction the gold panel spans (its faces look along (tz, -tx) and back)
const WAY = [[768, -230.8, 0, 1], [800.2, -228, 1, 0], [684, -231, 0, 1], [778.2, -110, 1, 0]];
// Plain navy destination lines on both faces of each panel, white on both faces of each blade.
function WAYTEXT(H) {
  const out = [], NV = '#1F2D4E';
  const lines = [['Technology Square', 0.36, 4.62], ['Georgia Tech Hotel', 0.27, 4.15], ['and Conference Center', 0.27, 3.9], ['Parking', 0.27, 3.4]];
  for (const [x, z, tx, tz] of WAY) {
    const g = H(x, z);
    for (const s of [1, -1]) {
      const nx = tz * s, nz = -tx * s, rd = [nz, 0, -nx], off = 0.08;   // reading direction: the viewer's right
      for (const [txt, h, y] of lines) out.push([[[txt, NV]], [x + nx * off, g + y, z + nz * off], rd, [0, 1, 0], [nx, 0, nz], h, 1.2, 0, 0]);
      const bx = x + tx * 1.34 + nx * 0.06, bz = z + tz * 1.34 + nz * 0.06;   // the blade, same plane as the panel
      for (const [txt, y] of [['Technology Square', 4.1], ['Georgia Tech Hotel', 3.75], ['Management', 3.4], ['Global Learning Center', 3.05]])
        out.push([[[txt, '#F4F1E8']], [bx, g + y, bz], rd, [0, 1, 0], [nx, 0, nz], 0.14, 0.6, 0, 0]);
    }
  }
  return out;
}

// ---------------------------------------------------------------------- letters
// Plain sans letters from a canvas texture, cut out with an alpha test; some lit at night. No logos.
function signMesh(THREE, look, items) {
  const cv = document.createElement('canvas');
  cv.width = 2048; cv.height = 2048;
  const g = cv.getContext('2d');
  g.textBaseline = 'middle';
  g.font = '600 84px "Helvetica Neue", Helvetica, Arial, sans-serif';
  const P = [], N = [], UV = [], GL = [], I = [];
  const rows = new Map();   // the same text shares one atlas row
  items.forEach(([parts, c0, t, up, nrm, hmax, wmax, glow, warm, start]) => {
    const key = JSON.stringify(parts);
    if (!rows.has(key)) {
      const r = rows.size;
      let x = 16;
      for (const [s, fill] of parts) { g.fillStyle = fill; g.fillText(s, x, r * 128 + 64); x += g.measureText(s).width; }
      rows.set(key, [r, x]);
    }
    const [r, x] = rows.get(key);
    const aspect = (x + 16) / 128;
    let h = hmax, w = h * aspect;
    if (w > wmax) { w = wmax; h = w / aspect; }
    const c = start ? c0.map((x, i) => x + (t[i] * w) / 2) : c0;   // start: c0 is where the text begins
    const u1 = Math.min(1, (x + 16) / 2048), v0 = 1 - ((r + 1) * 128) / 2048, v1 = 1 - (r * 128) / 2048, b = P.length / 3;
    for (const [s, q, uu, vv] of [[-1, -1, 0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, 0, v1]]) {
      P.push(c[0] + t[0] * s * w / 2 + up[0] * q * h / 2, c[1] + t[1] * s * w / 2 + up[1] * q * h / 2, c[2] + t[2] * s * w / 2 + up[2] * q * h / 2);
      N.push(nrm[0], nrm[1], nrm[2]); UV.push(uu, vv); GL.push(glow, warm);
    }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('aUv', new THREE.Float32BufferAttribute(UV, 2));
  geo.setAttribute('aGl', new THREE.Float32BufferAttribute(GL, 2));
  geo.setIndex(I);
  geo.computeBoundingSphere();
  const mat = look.litMaterial({
    uniforms: { uSign: { value: tex } },
    vertexPars: 'attribute vec2 aUv; attribute vec2 aGl; varying vec2 vSignUv; varying vec2 vGl;',
    vertexMain: 'vSignUv = aUv; vGl = aGl;',
    fragmentPars: 'uniform sampler2D uSign; varying vec2 vSignUv; varying vec2 vGl;',
    fragmentMain: /* glsl */ `
vec4 tx = texture(uSign, vSignUv);
if (tx.a < 0.5) discard;
albedo = pow(tx.rgb, vec3(2.2));
emissive += mix(albedo, vec3(1.0, 0.84, 0.6), vGl.y) * vGl.x * uNight;`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.matrixAutoUpdate = false;
  m.name = 'tech_square:letters';
  m.userData.size = 3.5;   // the longest shop sign is 7 m: not drawn from afar (main.js skipSmall)
  return m;
}
