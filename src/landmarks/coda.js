// CODA at Tech Square (Portman Architects, 2019) with the 1926 Crum & Forster Building and the DataBank block,
// plus the Coda linear plaza between them. Plan from the OSM outlines ((c) OpenStreetMap contributors, ODbL),
// everything else from research/coda_phase3.md and its photos.
// One merged mesh, one material: curtain wall, drum glass, brick, metal, paving and night lights are painted in
// the fragment shader per surface kind (aK.x). Unofficial: tenant marks are blank sign boxes and the drum sign
// reads TECH SQUARE in a plain sans-serif (not the school wordmark).

export const meta = {
  key: 'coda',
  name: 'CODA',
  osmIds: ['w714119667', 'w791413998', 'w42792936'],
  anchor: [866, -92],
  facts: [
    'CODA: 21 floors, 118.9 m, opened May 2019',
    'Glass core lifted on a white "martini glass" column',
    'Crum & Forster Building (1926) kept at its foot',
    'Linear plaza runs from Spring St to W Peachtree',
  ],
};

// surface kinds
const PLAIN = 0, CURTAIN = 1, DRUM = 2, STORE = 3, BRICK = 4, RIB = 5, PANEL = 6, PAVE = 7, TILE = 8, LED = 9,
  STEP = 10, GLOW = 11, ROOF = 12, LOUVRE = 13;

export async function build(ctx) {
  const { THREE, world, collide, look } = ctx;
  const H = ctx.heightAt;
  const get = (id) => world.buildings.find((b) => b.id === id);
  const cb = get('w714119667'), dc = get('w791413998'), cf = get('w42792936');
  if (!cb || !dc || !cf) throw new Error('OSM outlines missing');

  // ------------------------------------------------------------------ geometry writer
  const P = [], N = [], C = [], A = [], Q = [], I = [];
  let nv = 0;
  const col = (h) => { const c = look.lin(h); return [c.r, c.g, c.b]; };
  function vert(x, y, z, nx, ny, nz, c, k, u, v, p = 0, m = 1, q = 0) {
    P.push(x, y, z); N.push(nx, ny, nz); C.push(c[0], c[1], c[2]); A.push(k, u, v, p); Q.push(m, q);
    return nv++;
  }
  // Triangle wound so its geometric normal agrees with (nx, ny, nz).
  function tri(a, b, c, nx, ny, nz) {
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az;
    const vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
    if ((uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz < 0) I.push(a, c, b); else I.push(a, b, c);
  }
  const quad = (a, b, c, d, nx, ny, nz) => { tri(a, b, c, nx, ny, nz); tri(a, c, d, nx, ny, nz); };
  // Vertical wall a -> b, normal (dz, -dx) (outward for positive-area rings). u = metres along, v = y - vb.
  // o.m: target module; the wall gets a whole number of modules (aQ.x) so mullions land on its corners.
  function wall(ax, az, bx, bz, y0, y1, c, k, o = {}) {
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.02 || y1 - y0 < 0.01) return;
    let nx = (bz - az) / len, nz = -(bx - ax) / len;
    if (o.flip) { nx = -nx; nz = -nz; }
    const vb = o.vb || 0, p = o.p || 0, q = o.q || 0, u0 = o.u0 || 0;
    const m = o.m ? len / Math.max(1, Math.round(len / o.m)) : 1;
    const a = vert(ax, y0, az, nx, 0, nz, c, k, u0, y0 - vb, p, m, q);
    const b = vert(bx, y0, bz, nx, 0, nz, c, k, u0 + len, y0 - vb, p, m, q);
    const d = vert(bx, y1, bz, nx, 0, nz, c, k, u0 + len, y1 - vb, p, m, q);
    const e = vert(ax, y1, az, nx, 0, nz, c, k, u0, y1 - vb, p, m, q);
    quad(a, b, d, e, nx, 0, nz);
  }
  // Walls along a ring. opt: options object, or fn(ax, az, bx, bz, nx, nz) -> options | null (skip that edge).
  function ringWalls(ring, y0, y1, c, k, opt) {
    const r = ccw(ring), n = r.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1];
      const len = Math.hypot(bx - ax, bz - az) || 1;
      const o = typeof opt === 'function' ? opt(ax, az, bx, bz, (bz - az) / len, -(bx - ax) / len) : opt || {};
      if (o) wall(ax, az, bx, bz, o.y0 ?? y0, o.y1 ?? y1, o.c || c, o.k ?? k, o);
    }
  }
  // Horizontal polygon (earcut), facing up or down.
  function flat(ring, y, up, c, k, o = {}, holes = null) {
    const pts = [], hs = [];
    for (let i = 0; i < ring.length; i += 2) pts.push(new THREE.Vector2(ring[i], ring[i + 1]));
    for (const h of holes || []) { const a = []; for (let i = 0; i < h.length; i += 2) a.push(new THREE.Vector2(h[i], h[i + 1])); hs.push(a); }
    const f = THREE.ShapeUtils.triangulateShape(pts, hs);
    const base = nv, ny = up ? 1 : -1;
    for (const q of pts.concat(...hs)) vert(q.x, y, q.y, 0, ny, 0, c, k, q.x, q.y, o.p || 0, 1, o.q || 0);
    for (const t of f) tri(base + t[0], base + t[1], base + t[2], 0, ny, 0);
  }
  // Axis-aligned box; faces from 'nsewtb' (n = -z, s = +z, e = +x, w = -x, t = top, b = bottom).
  function box(x0, x1, z0, z1, y0, y1, c, k, o = {}, faces = 'nsewt') {
    if (faces.includes('n')) wall(x0, z0, x1, z0, y0, y1, c, k, o);
    if (faces.includes('s')) wall(x1, z1, x0, z1, y0, y1, c, k, o);
    if (faces.includes('e')) wall(x1, z0, x1, z1, y0, y1, c, k, o);
    if (faces.includes('w')) wall(x0, z1, x0, z0, y0, y1, c, k, o);
    if (faces.includes('t')) flat([x0, z0, x1, z0, x1, z1, x0, z1], y1, true, o.tc || c, o.tk ?? k, o);
    if (faces.includes('b')) flat([x0, z0, x1, z0, x1, z1, x0, z1], y0, false, c, k, o);
  }
  // Planar polygon from [x, y, z] points, normal oriented along `hint`.
  function poly(pts, hint, c, k, o = {}) {
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const base = nv;
    for (const p of pts) vert(p[0], p[1], p[2], nx, ny, nz, c, k, p[0] + p[2], p[1] - (o.vb || 0), o.p || 0, 1, o.q || 0);
    for (let i = 1; i < pts.length - 1; i++) tri(base, base + i, base + i + 1, nx, ny, nz);
  }
  // Cylinder wall, smooth normals; u = arc length r * angle.
  function cyl(cx, cz, r, y0, y1, seg, a0, a1, c, k, o = {}) {
    for (let i = 0; i < seg; i++) {
      const t0 = a0 + ((a1 - a0) * i) / seg, t1 = a0 + ((a1 - a0) * (i + 1)) / seg, tm = (t0 + t1) / 2;
      const c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
      const a = vert(cx + r * c0, y0, cz + r * s0, c0, 0, s0, c, k, r * t0, y0, o.p || 0, o.m || 1);
      const b = vert(cx + r * c1, y0, cz + r * s1, c1, 0, s1, c, k, r * t1, y0, o.p || 0, o.m || 1);
      const d = vert(cx + r * c1, y1, cz + r * s1, c1, 0, s1, c, k, r * t1, y1, o.p || 0, o.m || 1);
      const e = vert(cx + r * c0, y1, cz + r * s0, c0, 0, s0, c, k, r * t0, y1, o.p || 0, o.m || 1);
      quad(a, b, d, e, Math.cos(tm), 0, Math.sin(tm));
    }
  }
  // Surface of revolution about a vertical axis; prof = [[r, y], ...] from bottom to top. Smooth normals.
  function lathe(cx, cz, prof, seg, c, k, o = {}) {
    const nr = prof.map((_, j) => {
      const a = prof[Math.max(0, j - 1)], b = prof[Math.min(prof.length - 1, j + 1)];
      const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1;
      return [dy / l, -dr / l];
    });
    for (let i = 0; i < seg; i++) {
      const t0 = (i / seg) * Math.PI * 2, t1 = ((i + 1) / seg) * Math.PI * 2, tm = (t0 + t1) / 2;
      for (let j = 0; j < prof.length - 1; j++) {
        const ids = [[t0, j], [t1, j], [t1, j + 1], [t0, j + 1]].map(([t, jj]) => {
          const [r, y] = prof[jj], [a, b] = nr[jj];
          return vert(cx + r * Math.cos(t), y, cz + r * Math.sin(t), a * Math.cos(t), b, a * Math.sin(t), c, k, r * t, y, o.p || 0, 1, o.q || 0);
        });
        const fa = (nr[j][0] + nr[j + 1][0]) / 2, fb = (nr[j][1] + nr[j + 1][1]) / 2;
        quad(ids[0], ids[1], ids[2], ids[3], fa * Math.cos(tm), fb, fa * Math.sin(tm));
      }
    }
  }

  // ------------------------------------------------------------------ palette (sRGB, from the research)
  const WHITE = col('#EEF0F1'), GLASS = col('#2F5A80'), DRUMG = col('#5D7486'), CONC = col('#BCB9B2');
  const BRICKC = col('#8E5846'), STONE = col('#D9D0C0'), TILEC = col('#87513F'), FASCIA = col('#5E6A60');
  const DBW = col('#ECEFF3'), SILVER = col('#959AA2'), DARKRIB = col('#4B4B51'), MEMB = col('#8F8E88');
  const PLANT = col('#B4B2AC'), TIMBER = col('#8C5E40'), HEDGE = col('#4A6E34'), ORANGE = col('#EE8A2C');
  const YELLOW = col('#F4CD2E'), BLACK = col('#1B1C1F'), SIGNW = col('#C9CDD2'), GLOBE = col('#F3EBDD');
  const RAIL = col('#A9BDC2'), DOOR = col('#2A2F33'), STOREG = col('#2B3B49');

  // ------------------------------------------------------------------ CODA frame (OSM corners)
  const near = (r, x, z) => {
    let b = 0, bd = Infinity;
    for (let i = 0; i < r.length; i += 2) { const d = (r[i] - x) ** 2 + (r[i + 1] - z) ** 2; if (d < bd) { bd = d; b = i; } }
    return [r[b], r[b + 1]];
  };
  const R = cb.ring;
  const SE = near(R, 910, -60), SW = near(R, 803, -62), NWs = near(R, 803, -83), NE = near(R, 910, -126), NWe = near(R, 889, -127);
  const xW = SW[0], xE = SE[0], zIn = NWs[1], xIn = NWe[0];
  const zs = (x) => SW[1] + ((x - SW[0]) * (SE[1] - SW[1])) / (SE[0] - SW[0]);   // the 4th St face
  const DBs = near(dc.ring, 889, -102.6), DBw = near(dc.ring, 828, -103.1);
  const zDB = (x) => DBw[1] + ((Math.min(x, DBs[0]) - DBw[0]) * (DBs[1] - DBw[1])) / (DBs[0] - DBw[0]);   // DataBank plaza face
  const zDC = DBs[1];                                     // east wing's lobby face on the plaza
  const GL = cb.pad + 0.2, TOP = cb.top, ROOF = TOP - 1.1, FH = (ROOF - GL) / 21;
  const Lf = (n) => GL + (n - 1) * FH;                    // floor n level (1-based)
  const L5 = Lf(5), L15 = Lf(15), L18 = Lf(18);
  const BASE = Math.min(cb.y0, dc.y0, cf.y0) - 1.5;       // every wall starts below grade
  const WX = 836;                                         // east end of the stacked boxes at the Spring St end
  const zPB = zIn + 2.5;                                  // plaza-side base face, under the tower overhang
  const DCx = xIn - 7.0, DCz = zIn - 6.9, DR = 7.2;       // the drum ("collaboration core")
  const DTOP = ROOF - 3.0;

  // ------------------------------------------------------------------ plaza deck heights (rises gently east)
  const DX0 = 806, DX1 = xE + 3.8;
  const zN = (x) => (x < DBw[0] ? -103.95 : zDB(x) - 0.15), zS = zPB + 0.15;
  const tmax = (x0, x1, z0, z1) => {
    let m = -1e9;
    for (let x = x0; x <= x1 + 1e-6; x += 1) for (let z = z0; z <= z1 + 1e-6; z += 1) m = Math.max(m, H(x, z));
    return m;
  };
  const xsD = [];
  for (let x = DX0; x < DX1 - 0.5; x += 4) xsD.push(x);
  xsD.push(DBw[0]); xsD.push(DX1);
  xsD.sort((a, b) => a - b);
  const dY = [];
  for (const x of xsD) {
    const lin = 12.85 + 0.9 * Math.min(1, Math.max(0, (x - DX0) / (905 - DX0)));
    dY.push(Math.max(lin, tmax(x - 2, x + 2, -104, zS) + 0.08, dY.length ? dY[dY.length - 1] : -1e9));
  }
  const deckAt = (x) => {
    if (x <= xsD[0]) return dY[0];
    for (let i = 1; i < xsD.length; i++) if (x <= xsD[i]) return dY[i - 1] + ((dY[i] - dY[i - 1]) * (x - xsD[i - 1])) / Math.max(xsD[i] - xsD[i - 1], 1e-6);
    return dY[dY.length - 1];
  };

  // ------------------------------------------------------------------ CODA: base (L1-L4, white frame + glass)
  const rBaseS = [xW, zs(xW), xE, zs(xE), xE, zPB, xW, zPB];
  const rBaseE = [xIn, zDC, xE, zDC, NE[0], NE[1], NWe[0], NWe[1]];
  const L3 = Lf(3), PR = 2.6;                             // NE portal: L1-L2 glass set back under the white frame
  const rBaseE1 = [xIn, zDC, xE, zDC, NE[0], NE[1] + PR, NWe[0], NWe[1] + PR];
  ringWalls(rBaseS, BASE, L5, WHITE, STORE, (ax, az, bx, bz, nx, nz) => ({ m: 3.2, p: nx < -0.7 || nz < -0.7 ? 1 : 0.6 }));
  ringWalls(rBaseE1, BASE, L3, WHITE, STORE, (ax, az, bx, bz, nx) => (nx < -0.7 ? null : { m: 3.2, p: nx > 0.7 ? 0.6 : 0.9 }));
  ringWalls(rBaseE, L3, L5, WHITE, STORE, (ax, az, bx, bz, nx) => (nx < -0.7 ? null : { m: 3.2, p: nx > 0.7 ? 0.6 : 0.4 }));
  flat([NWe[0], NWe[1], NE[0], NE[1], NE[0], NE[1] + PR, NWe[0], NWe[1] + PR], L3, false, WHITE, PLAIN);

  // ------------------------------------------------------------------ CODA: tower (L5-L21) as three stacked outlines
  // A: L5-L14, the west end projects (middle box). B: L15-L17, the clear atrium band, recessed at the west end.
  // C: L18-L21, the top box cantilevers over Spring St. The east wing carries its own clear band at L10-L12.
  const eastPts = [xE, SE[1], xE, zIn, NE[0], NE[1], NWe[0], NWe[1], xIn, zIn];
  const rA = [xW - 1.5, zs(xW - 1.5), WX, zs(WX), ...eastPts, WX, zIn, WX, zIn - 1.5, xW - 1.5, zIn - 1.5];
  const rB = [xW + 1.5, zs(xW + 1.5), ...eastPts, WX, zIn, WX, zIn + 1.5, xW + 1.5, zIn + 1.5];
  const rC = [xW - 3.8, zs(xW - 3.8), ...eastPts, WX, zIn, WX, zIn - 1.5, xW - 3.8, zIn - 1.5];
  const band = (ax, az, bx, bz) => ({ m: 1.6, p: Math.min(ax, bx) > xIn - 0.5 && (az + bz) / 2 < zIn - 0.5 ? 9 : 14 });
  // the projecting middle box at the Spring St end shows white slab edges (q = 1)
  ringWalls(rA, L5, L15, GLASS, CURTAIN, (ax, az, bx, bz) => ({ ...band(ax, az, bx, bz), q: Math.max(ax, bx) <= WX + 0.01 ? 1 : 0 }));
  ringWalls(rB, L15, L18, GLASS, CURTAIN, band);
  ringWalls(rC, L18, TOP, GLASS, CURTAIN, band);
  // soffits (white, facing down) and the setback ledge
  for (const r of [
    [xW - 1.5, zs(xW - 1.5), xW, zs(xW), xW, zIn - 1.5, xW - 1.5, zIn - 1.5],
    [xW, zPB, WX, zPB, WX, zIn - 1.5, xW, zIn - 1.5],
    [WX, zPB, xIn, zPB, xIn, zIn, WX, zIn],
    [xIn, zPB, xE, zPB, xE, zDC, xIn, zDC],
  ]) flat(r, L5, false, WHITE, PLAIN);
  flat([xW - 3.8, zs(xW - 3.8), xW + 1.5, zs(xW + 1.5), xW + 1.5, zIn - 1.5, xW - 3.8, zIn - 1.5], L18, false, WHITE, PLAIN);
  flat([xW + 1.5, zIn + 1.5, WX, zIn + 1.5, WX, zIn - 1.5, xW + 1.5, zIn - 1.5], L18, false, WHITE, PLAIN);
  flat([xW - 1.5, zs(xW - 1.5), xW + 1.5, zs(xW + 1.5), xW + 1.5, zIn - 1.5, xW - 1.5, zIn - 1.5], L15, true, MEMB, ROOF);
  flat([xW + 1.5, zIn + 1.5, WX, zIn + 1.5, WX, zIn - 1.5, xW + 1.5, zIn - 1.5], L15, true, MEMB, ROOF);
  // roof and parapet
  const rCin = offsetRing(ccw(rC), 0.4);
  flat(rCin, ROOF, true, MEMB, ROOF);
  ringWalls(rCin, ROOF, TOP, GLASS, PLAIN, { flip: true, c: col('#8C9399') });
  flat(ccw(rC), TOP, true, col('#B9BFC4'), PLAIN, {}, [rCin]);
  // the clear band also shows on the 4th St and Spring St faces of B: nothing extra needed (p = 14 there)

  // ------------------------------------------------------------------ the drum on its martini-glass column
  const drumM = (Math.PI * 2 * DR) / 30;
  cyl(DCx, DCz, DR, L5, DTOP, 21, Math.PI / 2, Math.PI * 2, DRUMG, DRUM, { m: drumM });
  const disc = [];
  for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; disc.push(DCx + DR * Math.cos(t), DCz + DR * Math.sin(t)); }
  flat(disc, DTOP, true, MEMB, ROOF);
  // white fin where the drum meets the south wing; it stops under the sign band (c11), low enough that its
  // proud top clears the letters seen from the Spring St steps
  box(DCx - DR - 0.1, DCx - 5.8, DCz + 3.6, zIn + 0.1, L5, DTOP - 10, WHITE, PLAIN, {}, 'nsewt');
  // the "martini glass": a slim white stem flaring like a trumpet bell into a rim under the drum
  // c05: straight stem to ~58 % of the height, then the bell (profile fitted to the photo's silhouette)
  const yb = deckAt(DCx) - 0.4, yR0 = L5 - 0.95, cH = yR0 - yb, RIM = 7.75, prof = [[1.05, yb], [1.05, yb + cH * 0.58]];
  for (let i = 1; i <= 12; i++) {
    const t = i / 12, f = 0.5 * (Math.pow(t, 1.5) + t * t * (3 - 2 * t));
    prof.push([1.05 + (RIM - 0.12 - 1.05) * f, yb + cH * (0.58 + 0.42 * t)]);
  }
  lathe(DCx, DCz, prof, 24, WHITE, PLAIN);
  cyl(DCx, DCz, RIM, yR0, L5 + 0.05, 24, 0, Math.PI * 2, WHITE, PLAIN, { p: 1 });
  const circ = (r, n = 24) => { const o = []; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; o.push(DCx + r * Math.cos(t), DCz + r * Math.sin(t)); } return o; };
  flat(circ(RIM), yR0, false, WHITE, PLAIN, {}, [circ(RIM - 0.12)]);
  flat(circ(RIM), L5 + 0.05, true, WHITE, PLAIN, {}, [circ(DR - 0.02, 28)]);

  // ------------------------------------------------------------------ street-level details of CODA
  box(xW - 1.4, xW, -79.2, -78.9, GL + 4.5, GL + 13, SIGNW, GLOW, { p: 0.55 });          // blade sign (blank)
  box(897, 905, NE[1] + PR - 0.22, NE[1] + PR, GL + 3.3, GL + 4.3, SIGNW, GLOW, { p: 0.55 }, 'nsewtb'); // bank sign (blank)
  box(xIn - 0.4, xIn, -121.5, -112.5, ROOF - 4.6, ROOF - 1.3, SIGNW, GLOW, { p: 0.55 }, 'nsewtb'); // roof tenant sign (blank)
  wall(871.5, zs(871.5) + 0.06, 864.5, zs(864.5) + 0.06, BASE, GL + 4.6, DOOR, PLAIN);    // parking entrance, 4th St
  // L3 balcony with a glass railing along the plaza face
  const yBal = Lf(3);
  box(808, 872, zPB - 1.6, zPB, yBal - 0.35, yBal, WHITE, PLAIN, {}, 'nsewtb');
  box(808, 872, zPB - 1.62, zPB - 1.5, yBal, yBal + 1.1, RAIL, PLAIN, {}, 'nsewt');

  // ------------------------------------------------------------------ DataBank block (white wall, ribbed crown)
  const dr = ccw(dc.ring), dp = dc.pad, yW = dp + 22.4, yRf = dc.top, yCr = dp + 30.5;
  const notCoda = (ax, bx) => Math.min(ax, bx) < xIn - 1;
  ringWalls(dr, yW - 0.6, yW, col('#54575D'), PLAIN, (ax, az, bx, bz) => (notCoda(ax, bx) ? {} : null));   // reveal
  ringWalls(dr, BASE, yW - 0.6, DBW, PANEL, (ax, az, bx, bz, nx, nz) => {
    if (!notCoda(ax, bx)) return null;
    if (nz > 0.7) {                                       // plaza face: dark ribbed metal below, white above
      wall(ax, az, bx, bz, BASE, 25.6, DARKRIB, RIB, { p: 1 });
      return { y0: 25.6 };
    }
    return {};
  });
  const drOut = offsetRing(dr, -0.22), drIn = offsetRing(dr, 0.3);
  ringWalls(drOut, yW, yCr, SILVER, RIB, (ax, az, bx, bz) => (notCoda(ax, bx) ? { p: 0 } : null));
  ringWalls(drIn, yRf, yCr, SILVER, PLAIN, (ax, az, bx, bz) => (notCoda(ax, bx) ? { flip: true, c: col('#8E929A') } : null));
  flat(drOut, yCr, true, col('#9EA2AA'), PLAIN, {}, [drIn]);
  flat(drOut, yW, false, SILVER, PLAIN, {}, [dr]);
  flat(drIn, yRf, true, MEMB, ROOF);
  box(830.6, 836.4, -124.6, -113, yRf - 0.2, yRf + 9.2, DBW, PANEL, { tc: col('#C9CCD0'), tk: PLAIN });   // stair and lift penthouse
  for (const [x0, x1, z0, z1, h] of [[839, 849, -121, -110, 5.4], [852, 862, -121, -110, 6.4], [865, 875, -121, -110, 5.4], [878, 885, -120, -111, 4.0], [840, 858, -108.5, -105.5, 3.0]])
    box(x0, x1, z0, z1, yRf - 0.2, yRf + h, PLANT, LOUVRE, { tc: col('#9A9993'), tk: ROOF });
  box(DBw[0] - 0.55, DBw[0] - 0.25, -118, -111.5, dp + 24.6, dp + 28.4, col('#E8622A'), GLOW, { p: 0.35 }, 'nsewtb');   // orange mark (blank, c04, c13)
  // LED video screen on the plaza wall
  const zScr = zDB(843.5) + 0.2;
  box(836.2, 850.8, zDB(843.5) - 0.1, zScr, 16.1, 23.9, BLACK, PLAIN, {}, 'sewtb');
  {
    const z = zScr + 0.05, y0 = 16.5, y1 = 23.5, x0 = 836.6, x1 = 850.4;
    const a = vert(x1, y0, z, 0, 0, 1, BLACK, LED, 0, 0), b = vert(x0, y0, z, 0, 0, 1, BLACK, LED, 1, 0);
    const c = vert(x0, y1, z, 0, 0, 1, BLACK, LED, 1, 1), d = vert(x1, y1, z, 0, 0, 1, BLACK, LED, 0, 1);
    quad(a, b, c, d, 0, 0, 1);
  }

  // ------------------------------------------------------------------ Crum & Forster: brick, 3-arch loggia, hipped tile roof
  const cp = cf.pad, cfR = cf.ring;
  const cSW = near(cfR, 804.7, -103.8), cNW = near(cfR, 805.2, -127.9);
  const xf = (z) => cSW[0] + ((z - cSW[1]) * (cNW[0] - cSW[0])) / (cNW[1] - cSW[1]);   // Spring St face
  const yF = cp + 0.9, yS = cp + 6.6, yT = cp + 9.0, EAVE = cp + 13.0;
  const zL0 = cSW[1] - 5.7, zL1 = zL0 - 13.2, xa = xf((zL0 + zL1) / 2), LD = 3.0;    // loggia: 3 bays of 4.4 m, 3 m deep (c14)
  const BR = { vb: cp, m: 3.0, p: 1 };
  // lower storey ring with the loggia notch (OSM ring, west edge replaced)
  const low = [];
  for (let i = 0; i < cfR.length; i += 2) {
    low.push(cfR[i], cfR[i + 1]);
    if (cfR[i] === cSW[0] && cfR[i + 1] === cSW[1]) low.push(xf(zL0), zL0, xf(zL0) + LD, zL0, xf(zL1) + LD, zL1, xf(zL1), zL1);
  }
  if (area(low) < 0 === area(cfR) < 0 && low.length !== cfR.length + 8) throw new Error('C&F ring order');
  // window bays (c07, c14): one beside the loggia on each side, three on the north face, nine small third-floor windows
  ringWalls(low, BASE, yT, BRICKC, BRICK, (ax, az, bx, bz, nx, nz) => {
    const inNotch = Math.max(ax, bx) > xa + 0.5 && Math.min(az, bz) > zL1 - 0.01 && Math.max(az, bz) < zL0 + 0.01;
    return inNotch ? { ...BR, p: 0, c: col('#E3DBCB'), k: PLAIN } : { ...BR, m: nx < -0.9 ? 5.5 : nz < -0.9 ? 4.5 : 3.0 };   // cream stucco inside the loggia
  });
  // upper storeys: full outline; the rear bump stops under the cornice
  const xBack = 818.55, EB = EAVE - 0.8;
  ringWalls(cfR, yT, EAVE, BRICKC, BRICK, (ax, az, bx, bz, nx, nz) => {
    const o = { ...BR, m: nx < -0.9 ? 2.7 : nz < -0.9 ? 4.5 : 3.0 };
    return Math.max(ax, bx) > xBack + 0.3 ? { ...o, y1: EB } : o;
  });
  const bump = [];
  for (let i = 0; i < cfR.length; i += 2) if (cfR[i] > xBack - 0.2) bump.push(cfR[i], cfR[i + 1]);
  if (bump.length >= 6) {
    const bz = bump.filter((_, i) => i % 2), bz0 = Math.min(...bz), bz1 = Math.max(...bz);
    flat([xBack, bz0, 820.6, bz0, 820.6, bz1, xBack, bz1], EB, true, MEMB, ROOF);
    wall(xBack, bz1, xBack, bz0, EB, EAVE, BRICKC, BRICK, { ...BR, p: 0 });
  }
  // loggia: plinth front, floor, ceiling, door
  wall(xa, zL1, xa, zL0, BASE, yF, STONE, PLAIN);
  flat([xa, zL0, xa + LD, zL0, xa + LD, zL1, xa, zL1], yF, true, STONE, PAVE, { p: 1 });
  flat([xa, zL0, xa + LD, zL0, xa + LD, zL1, xa, zL1], yT, false, STONE, PLAIN);
  box(xa + LD - 0.06, xa + LD, (zL0 + zL1) / 2 - 0.85, (zL0 + zL1) / 2 + 0.85, yF, yF + 3.9, DOOR, PLAIN, {}, 'w');
  // arcade front: one concave outline (responds, three round arches, imposts), extruded 0.6 m; brick spandrels
  // with cream archivolts, slim cream columns (c07, c14)
  {
    const bay = (zL0 - zL1) / 3, cw = 0.45, ra = (bay - 2 * cw) / 2, W = zL0 - zL1;
    const S = [[0, yF], [cw, yF], [cw, yS]];
    for (let a = 0; a < 3; a++) {
      const c = a * bay + bay / 2;
      for (let i = 0; i <= 8; i++) { const t = Math.PI - (i / 8) * Math.PI; S.push([c + ra * Math.cos(t), yS + ra * Math.sin(t)]); }
      if (a < 2) S.push([(a + 1) * bay + cw, yS]);
    }
    S.push([W - cw, yF], [W, yF], [W, yT], [0, yT]);
    const pts2 = S.map(([s, y]) => new THREE.Vector2(s, y));
    const tris = THREE.ShapeUtils.triangulateShape(pts2, []);
    for (const [x, nx] of [[xa - 0.02, -1], [xa + 0.58, 1]]) {
      const base = nv;
      for (const [s, y] of S) vert(x, y, zL0 - s, nx, 0, 0, BRICKC, BRICK, s, y - cp, 0, 3.0);
      for (const t of tris) tri(base + t[0], base + t[1], base + t[2], nx, 0, 0);
    }
    for (let a = 0; a < 3; a++) {                      // archivolts: 0.35 m cream bands, 6 cm proud of the brick
      const c = a * bay + bay / 2, P = (r, t) => [xa - 0.08, yS + r * Math.sin(t), zL0 - c - r * Math.cos(t)];
      for (let i = 0; i < 8; i++) {
        const t0 = Math.PI * (1 - i / 8), t1 = Math.PI * (1 - (i + 1) / 8);
        poly([P(ra, t0), P(ra + 0.35, t0), P(ra + 0.35, t1), P(ra, t1)], [-1, 0, 0], STONE, PLAIN);
      }
    }
    for (let i = 1; i < S.length - 4; i++) {           // intrados: edges facing into the openings
      const [s0, y0] = S[i], [s1, y1] = S[i + 1];
      const l = Math.hypot(s1 - s0, y1 - y0);
      if (l < 1e-4) continue;
      const ns = (y1 - y0) / l, ny = -(s1 - s0) / l;
      const a = vert(xa - 0.02, y0, zL0 - s0, 0, ny, -ns, STONE, PLAIN, 0, 0), b = vert(xa - 0.02, y1, zL0 - s1, 0, ny, -ns, STONE, PLAIN, 0, 0);
      const c = vert(xa + 0.58, y1, zL0 - s1, 0, ny, -ns, STONE, PLAIN, 0, 0), d = vert(xa + 0.58, y0, zL0 - s0, 0, ny, -ns, STONE, PLAIN, 0, 0);
      quad(a, b, c, d, 0, ny, -ns);
    }
    for (const a of [1, 2]) {                          // two free columns with capitals and bases
      const z = zL0 - a * bay;
      cyl(xa + 0.28, z, 0.3, yF, yS - 0.45, 10, 0, Math.PI * 2, STONE, PLAIN);
      box(xa - 0.06, xa + 0.62, z - cw, z + cw, yS - 0.45, yS, STONE, PLAIN, {}, 'nsewb');
      box(xa - 0.04, xa + 0.6, z - 0.38, z + 0.38, yF, yF + 0.3, STONE, PLAIN);
    }
  }
  // cornice and the hipped tile roof with deep eaves
  const cx0 = (cSW[0] + cNW[0]) / 2, cx1 = xBack, cz0 = cNW[1] + 0.05, cz1 = cSW[1] + 0.15;
  box(cx0 - 0.45, cx1 + 0.45, cz0 - 0.45, cz1 + 0.45, EAVE - 0.75, EAVE - 0.28, STONE, PLAIN, {}, 'nsewb');
  const ov = 0.9, ex0 = cx0 - ov, ex1 = cx1 + ov, ez0 = cz0 - ov, ez1 = cz1 + ov;
  const hw = (ex1 - ex0) / 2, rise = hw * Math.tan((22 * Math.PI) / 180), yR = EAVE + rise, rxc = (ex0 + ex1) / 2;
  box(ex0, ex1, ez0, ez1, EAVE - 0.28, EAVE, FASCIA, PLAIN, {}, 'nsewb');
  poly([[ex0, EAVE, ez0], [ex0, EAVE, ez1], [rxc, yR, ez1 - hw], [rxc, yR, ez0 + hw]], [-1, 1, 0], TILEC, TILE);
  poly([[ex1, EAVE, ez1], [ex1, EAVE, ez0], [rxc, yR, ez0 + hw], [rxc, yR, ez1 - hw]], [1, 1, 0], TILEC, TILE);
  poly([[ex0, EAVE, ez0], [rxc, yR, ez0 + hw], [ex1, EAVE, ez0]], [0, 1, -1], TILEC, TILE);
  poly([[ex1, EAVE, ez1], [rxc, yR, ez1 - hw], [ex0, EAVE, ez1]], [0, 1, 1], TILEC, TILE);
  box(812.2, 813.5, -108.9, -108.0, yR - 1.8, yR + 1.3, BRICKC, BRICK, { vb: cp, p: 0, m: 3 });   // chimney
  box(812.05, 813.65, -109.05, -107.85, yR + 1.3, yR + 1.45, STONE, PLAIN);
  // steps up to the loggia: 7 risers as in c07, from the lowest sidewalk along them; low treads die into the slope.
  // Treads are 0.47 m, deeper than the walker's 0.4 m step lookahead, so it never sees two risers at once.
  {
    const z0 = zL1 + 0.4, z1 = zL0 - 0.4;
    let s0 = 1e9;
    for (let z = z0; z <= z1 + 1e-6; z += 0.5) s0 = Math.min(s0, H(xa - 3.0, z));
    s0 += 0.03;
    const n = 7, rr = (yF - s0) / n, d = 2.8 / (n - 1);
    for (let i = 0; i < n - 1; i++) {
      const x0 = xa - 2.8 + i * d, y = s0 + (i + 1) * rr;
      box(x0, xa + 0.1, z0, z1, BASE, y, CONC, PAVE, { p: 1 }, 'nswt');
      wall(x0, z1, x0, z0, y - rr, y, CONC, PLAIN);
      treadCollider(x0, xa, z0, z1, y, `coda:cf-step${i}`, Math.min(xa, x0 + d + 0.45));
    }
    skin(xa - 2.8, xa, z0, z1);
  }

  // ------------------------------------------------------------------ the plaza: steps from Spring St, deck, furniture
  {
    // Start from the LOWEST sidewalk so no riser tops ~0.25 m (a walker only climbs ~0.3 m); the bottom treads
    // sink under the higher north-end sidewalk. The landing is lifted clear of the terrain under it.
    const fx = 796.8, z0 = zN(DX0), z1 = zS;
    let s0 = 1e9;
    for (let z = z0; z <= z1; z += 1) s0 = Math.min(s0, H(fx, z));
    s0 += 0.03;
    const top = dY[0], n = Math.max(2, Math.ceil((top - s0) / 0.17));
    const n1 = Math.ceil(n / 2), tread = 0.72, landing = DX0 - fx - (n - 2) * tread, lx0 = fx + (n1 - 1) * tread;
    let lm = -1e9;
    for (let z = z0; z < z1 + 0.25; z += 0.25) lm = Math.max(lm, hRow(lx0, lx0 + landing, Math.min(z, z1)));
    const Ly = Math.max(s0 + (n1 * (top - s0)) / n, lm + 0.08);
    let x = fx, yPrev = s0;
    for (let i = 0; i < n - 1; i++) {                   // n - 1 treads, the last riser climbs onto the deck
      const w = i === n1 - 1 ? landing : tread;
      const yy = i < n1 ? s0 + ((i + 1) * (Ly - s0)) / n1 : Ly + ((i + 1 - n1) * (top - Ly)) / (n - n1);
      box(x, x + w, z0, z1, BASE, yy, CONC, PAVE, { p: 1 }, 'nst');
      riser(x, z0, z1, yPrev, yy);
      treadCollider(x, x + w, z0, z1, yy, `coda:step${i}`);
      x += w; yPrev = yy;
    }
    riser(DX0, z0, z1, yPrev, dY[0]);
    skin(fx, lx0, z0, z1);                              // the paved slope the lower treads die into (c11)
  }
  // Paving laid on the terrain, hidden wherever a tread is higher.
  function skin(x0, x1, z0, z1) {
    const ni = Math.max(1, Math.ceil((x1 - x0) / 0.6)), nj = Math.max(1, Math.ceil(z1 - z0)), ids = [];
    for (let j = 0; j <= nj; j++) for (let i = 0; i <= ni; i++) {
      const xx = x0 + ((x1 - x0) * i) / ni, zz = z0 + ((z1 - z0) * j) / nj;
      ids.push(vert(xx, H(xx, zz) + 0.03, zz, 0, 1, 0, CONC, PAVE, 0, 0, 1));
    }
    for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const a = ids[j * (ni + 1) + i]; quad(a, a + 1, a + ni + 2, a + ni + 1, 0, 1, 0); }
  }
  function riser(x, z0, z1, y0, y1) {
    const a = vert(x, y0, z1, -1, 0, 0, CONC, STEP, 0, 0), b = vert(x, y0, z0, -1, 0, 0, CONC, STEP, z1 - z0, 0);
    const c = vert(x, y1, z0, -1, 0, 0, CONC, STEP, z1 - z0, 1), d = vert(x, y1, z1, -1, 0, 0, CONC, STEP, 0, 1);
    quad(a, b, c, d, -1, 0, 0);
  }
  // Collider of a level tread, only where it stands >= 7 cm clear of the terrain under it. A tread that barely
  // peeks out of a sloping sidewalk would trap a walker (player.js lifts onto a ledge only when it is > 5 cm
  // above the ground ahead, but resolve() blocks anything > 5 cm above the feet); there the walker keeps to the
  // sidewalk, at most 7 cm under the drawn tread. hx1: end of the strip whose terrain counts (default x1).
  function treadCollider(x0, x1, z0, z1, y, id, hx1 = x1) {
    const nz = Math.ceil((z1 - z0) / 0.25);
    let za = null, zp = z0, k = 0;
    for (let j = 0; j <= nz; j++) {
      const z = z0 + ((z1 - z0) * j) / nz;
      const ok = y >= hRow(x0, hx1, z) + 0.07;
      if (ok && za === null) za = z;
      if (za !== null && (!ok || j === nz)) {
        const zb = ok ? z : zp;
        if (zb > za) collide.addBox((x0 + x1) / 2, (za + zb) / 2, (x1 - x0) / 2, (zb - za) / 2, 0, { top: y, bottom: BASE, id: `${id}-${k++}` });
        za = null;
      }
      zp = z;
    }
  }
  function hRow(x0, x1, z) {                            // highest terrain along x0..x1 at z
    let h = H(x1, z);
    for (let xx = x0; xx < x1; xx += 0.2) h = Math.max(h, H(xx, z));
    return h;
  }
  // deck: a gently sloped surface in strips (collision strips step <= a few cm)
  for (let i = 0; i < xsD.length - 1; i++) {
    const x0 = xsD[i], x1 = xsD[i + 1];
    if (x1 - x0 < 0.05) continue;
    const zn0 = zN(x0 + 1e-3), zn1 = zN(x1 - 1e-3);
    const a = vert(x0, dY[i], zS, 0, 1, 0, CONC, PAVE, 0, 0), b = vert(x1, dY[i + 1], zS, 0, 1, 0, CONC, PAVE, 0, 0);
    const c = vert(x1, dY[i + 1], zn1, 0, 1, 0, CONC, PAVE, 0, 0), d = vert(x0, dY[i], zn0, 0, 1, 0, CONC, PAVE, 0, 0);
    quad(a, b, c, d, 0, 1, 0);
    collide.addPolygon(new Float32Array([x0, zS, x1, zS, x1, zn1, x0, zn0]), { top: Math.max(dY[i], dY[i + 1]), bottom: BASE, id: `coda:deck${i}` });
  }
  {
    const yE = dY[dY.length - 1];
    wall(DX1, zS, DX1, zN(DX1), BASE, yE, CONC, PLAIN);                                   // curb at W Peachtree
    let sw = 1e9;                                                                         // and two treads down to the sidewalk
    for (let z = zN(DX1); z <= zS; z += 1) sw = Math.min(sw, H(DX1 + 1.0, z));
    const st = (yE - sw) / 3;
    for (const s of [1, 2]) {
      const x0 = DX1 + (s - 1) * 0.4, x1 = x0 + 0.4, y = yE - s * st;
      box(x0, x1, zN(DX1), zS, BASE, y, CONC, PAVE, { p: 1 }, 'nset');
      treadCollider(x0, x1, zN(DX1), zS, y, `coda:wp-step${s}`);
    }
    wall(xE, zS, DX1, zS, BASE, yE, CONC, PLAIN, { flip: true });
    wall(DX1, zN(DX1), xE, zN(DX1), BASE, yE, CONC, PLAIN, { flip: true });
    const gy = deckAt(824) + 1.0;                                                         // guard wall at the service gap
    box(818.4, DBw[0] + 0.1, -104.35, -103.75, BASE, gy, CONC, PLAIN);
    collide.addBox((818.4 + DBw[0]) / 2, -104.05, (DBw[0] - 818.3) / 2, 0.3, 0, { top: gy, bottom: BASE, id: 'coda:guard' });
  }
  // planter with hedge and the long timber bench along the DataBank wall
  {
    const x0 = 838.5, x1 = 886, zw = zDB(x0) - 0.05, zf = zDB(x1) + 1.3, yp = deckAt(x1) + 0.5;
    box(x0, x1, zw, zf, BASE, yp, TIMBER, PAVE, { p: 2, tc: HEDGE, tk: PLAIN }, 'sewt');
    box(x0 + 0.2, x1 - 0.2, zw + 0.1, zf - 0.2, yp, yp + 0.6, HEDGE, PLAIN, {}, 'sewt');
    collide.addBox((x0 + x1) / 2, (zw + zf) / 2, (x1 - x0) / 2, (zf - zw) / 2, 0, { top: yp + 0.6, bottom: BASE, id: 'coda:planter' });
    for (let s = 0; s < 4; s++) {
      const b0 = x0 + s * ((x1 - x0) / 4) + 0.3, b1 = x0 + (s + 1) * ((x1 - x0) / 4) - 0.3, yy = deckAt((b0 + b1) / 2) + 0.45;
      box(b0, b1, zf, zf + 0.7, deckAt(b0) - 0.1, yy, TIMBER, PAVE, { p: 2 }, 'sewt');
      // not walkable: the 0.45 m seat would otherwise trigger the walker's step-up and make it jitter; it just blocks
      collide.addBox((b0 + b1) / 2, zf + 0.35, (b1 - b0) / 2, 0.35, 0, { top: yy, bottom: BASE, id: `coda:bench${s}`, walkable: false });
    }
  }
  // timber-edged planter with hedge and two slim young trees along the tower base, at the top of the steps (c11, c13)
  {
    const py = deckAt(814) + 0.5;
    box(808, 820, -82.3, -80.4, BASE, py, TIMBER, PAVE, { p: 2, tc: HEDGE, tk: PLAIN }, 'nsewt');
    box(808.2, 819.8, -82.1, -80.5, py, py + 0.5, HEDGE, PLAIN, {}, 'nsewt');
    collide.addBox(814, -81.35, 6, 0.95, 0, { top: py + 0.6, bottom: BASE, id: 'coda:planter-w' });
    for (const tx of [811, 817]) {
      cyl(tx, -81.6, 0.12, py, py + 3.0, 6, 0, Math.PI * 2, col('#5B4636'), PLAIN);   // canopy stays clear of the base glass
      lathe(tx, -81.6, [[0.001, py + 2.5], [1.0, py + 3.1], [1.15, py + 4.1], [0.9, py + 5.1], [0.001, py + 5.5]], 6, col('#5E8A3C'), PLAIN);
    }
  }
  // cafe tables with yellow chairs (south half), clear of the column
  for (const [tx, tz] of [[846, -84.6], [852, -88.2], [858, -84.4], [864, -87.8], [870, -84.6], [850, -92.6], [860, -92.8]]) {
    const y = deckAt(tx);
    box(tx - 0.45, tx + 0.45, tz - 0.45, tz + 0.45, y + 0.72, y + 0.77, WHITE, PLAIN, {}, 'nsewtb');
    box(tx - 0.06, tx + 0.06, tz - 0.06, tz + 0.06, y, y + 0.72, WHITE, PLAIN, {}, 'nsew');
    for (const [dx, dz] of [[0.85, 0], [-0.85, 0], [0, 0.85], [0, -0.85]]) {
      const cx = tx + dx, cz = tz + dz, ox = Math.sign(dx) * 0.2, oz = Math.sign(dz) * 0.2;
      box(cx - 0.22, cx + 0.22, cz - 0.22, cz + 0.22, y + 0.42, y + 0.47, YELLOW, PLAIN, {}, 'nsewtb');   // seat
      box(cx + ox - (dx ? 0.03 : 0.22), cx + ox + (dx ? 0.03 : 0.22), cz + oz - (dz ? 0.03 : 0.22), cz + oz + (dz ? 0.03 : 0.22), y + 0.5, y + 0.86, YELLOW, PLAIN, {}, 'nsewtb');
      for (const sg of [-1, 1]) {                       // sled legs at the sides
        const lx = dx ? cx : cx + sg * 0.2, lz = dx ? cz + sg * 0.2 : cz;
        box(lx - (dx ? 0.2 : 0.02), lx + (dx ? 0.2 : 0.02), lz - (dx ? 0.02 : 0.2), lz + (dx ? 0.02 : 0.2), y, y + 0.42, YELLOW, PLAIN, {}, 'nsew');
      }
    }
  }
  // hanging glass globe lights
  for (const [gx, gz, gh] of [[828, -92, 11], [838, -96, 12.5], [847, -90, 10.5], [856, -97, 12], [864, -91, 11.5], [872, -97.5, 10], [897, -86, 13], [903, -96, 12]]) {
    const y = deckAt(gx) + gh, pr = [];
    for (let i = 0; i <= 4; i++) { const t = -Math.PI / 2 + (i / 4) * Math.PI; pr.push([Math.max(0.001, 0.36 * Math.cos(t)), y + 0.36 * Math.sin(t)]); }
    lathe(gx, gz, pr, 6, GLOBE, GLOW, { p: 1.3, q: 0.08 });
  }
  // the orange lowercase "coda" letters at the W Peachtree mouth, reading east (generic rounded sans)
  {
    const LX = xE - 4.2, LZ = -92.4, LY = deckAt(xE - 4) - 0.05, th = 0.4, R0 = 0.78, r0 = 0.43;
    const Wp = (s, t, d) => [LX + d, LY + t, LZ - s];
    const stroke = (sc, tc, a0, a1, seg) => {
      for (let i = 0; i < seg; i++) {
        const t0 = a0 + ((a1 - a0) * i) / seg, t1 = a0 + ((a1 - a0) * (i + 1)) / seg, tm = (t0 + t1) / 2;
        const o0 = [sc + R0 * Math.cos(t0), tc + R0 * Math.sin(t0)], o1 = [sc + R0 * Math.cos(t1), tc + R0 * Math.sin(t1)];
        const i0 = [sc + r0 * Math.cos(t0), tc + r0 * Math.sin(t0)], i1 = [sc + r0 * Math.cos(t1), tc + r0 * Math.sin(t1)];
        for (const [d, hx] of [[th, 1], [0, -1]]) poly([Wp(...o0, d), Wp(...o1, d), Wp(...i1, d), Wp(...i0, d)], [hx, 0, 0], ORANGE, PLAIN);
        poly([Wp(...o0, 0), Wp(...o1, 0), Wp(...o1, th), Wp(...o0, th)], [0, Math.sin(tm), -Math.cos(tm)], ORANGE, PLAIN);
        poly([Wp(...i0, 0), Wp(...i1, 0), Wp(...i1, th), Wp(...i0, th)], [0, -Math.sin(tm), Math.cos(tm)], ORANGE, PLAIN);
      }
      if (a1 - a0 < Math.PI * 1.99) for (const [t, sg] of [[a0, -1], [a1, 1]]) {
        const o = [sc + R0 * Math.cos(t), tc + R0 * Math.sin(t)], ii = [sc + r0 * Math.cos(t), tc + r0 * Math.sin(t)];
        poly([Wp(...o, 0), Wp(...ii, 0), Wp(...ii, th), Wp(...o, th)], [0, sg * Math.cos(t), sg * Math.sin(t)], ORANGE, PLAIN);
      }
    };
    const stem = (s0, s1, t1) => box(LX, LX + th, LZ - s1, LZ - s0, LY, LY + t1, ORANGE, PLAIN);
    stroke(0.78, 0.78, 0.75, Math.PI * 2 - 0.75, 14);                   // c
    stroke(2.5, 0.78, 0, Math.PI * 2, 16);                              // o
    stroke(4.22, 0.78, 0, Math.PI * 2, 16); stem(4.62, 5.0, 2.15);      // d
    stroke(5.94, 0.78, 0, Math.PI * 2, 16); stem(6.34, 6.72, 1.56);     // a
    collide.addBox(LX + th / 2, LZ - 3.36, th / 2 + 0.05, 3.4, 0, { top: LY + 2.15, bottom: BASE, id: 'coda:letters' });
  }

  // ------------------------------------------------------------------ the sign texture (plain sans-serif)
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 288;
  const g2 = cv.getContext('2d');
  g2.fillStyle = '#000'; g2.fillRect(0, 0, 512, 288);
  g2.fillStyle = '#fff'; g2.font = 'bold 122px Helvetica, Arial, sans-serif'; g2.textBaseline = 'alphabetic';
  const tw = Math.max(g2.measureText('TECH').width, g2.measureText('SQUARE').width);
  g2.setTransform(Math.min(1.25, 488 / tw), 0, 0, 1, 12, 0);
  g2.fillText('TECH', 0, 124); g2.fillText('SQUARE', 0, 266);
  const signTex = new THREE.CanvasTexture(cv);
  signTex.colorSpace = THREE.NoColorSpace;
  signTex.minFilter = THREE.LinearMipmapLinearFilter;
  signTex.anisotropy = 4;

  // ------------------------------------------------------------------ mesh
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setAttribute('aK', new THREE.Float32BufferAttribute(A, 4));
  geo.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 2));
  geo.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
  geo.computeBoundingSphere();
  const sa = DR * (Math.PI - 0.72), sb = DR * (Math.PI + 0.72);
  const mat = codaMaterial(ctx, signTex, new THREE.Vector4(sa, sb, DTOP - 6.6, DTOP - 0.9), new THREE.Vector4(GL, FH, L5, 0));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.matrixAutoUpdate = false;
  mesh.name = 'coda';
  const group = new THREE.Group();
  group.add(mesh);
  ctx.castShadow(group);

  // ------------------------------------------------------------------ collision (ids 'coda:...'), treeless ground
  const poly32 = (r) => new Float32Array(r);
  collide.addPolygon(poly32(rBaseS), { top: L5, bottom: BASE, id: 'coda:base-s' });
  collide.addPolygon(poly32(rBaseE1), { top: L3, bottom: BASE, id: 'coda:base-e' });
  collide.addPolygon(poly32(rBaseE), { top: L5, bottom: L3, id: 'coda:base-e-up' });
  collide.addPolygon(poly32(rA), { top: L15, bottom: L5, id: 'coda:tower-a' });
  collide.addPolygon(poly32(rB), { top: L18, bottom: L15, id: 'coda:tower-b' });
  collide.addPolygon(poly32(rC), { top: ROOF, bottom: L18, id: 'coda:tower-c' });
  collide.addCircle(DCx, DCz, DR, { top: DTOP, bottom: L5 - 3, id: 'coda:drum' });
  collide.addCircle(DCx, DCz, 1.15, { top: L5 - 3, bottom: BASE, id: 'coda:column' });
  collide.addPolygon(poly32(dr), { top: yRf, bottom: BASE, id: 'coda:databank' });
  collide.addPolygon(poly32(drOut), { holes: [poly32(drIn)], top: yCr, bottom: yW, id: 'coda:databank-crown' });
  collide.addPolygon(poly32(low), { top: yT, bottom: BASE, id: 'coda:cf-low' });
  collide.addPolygon(poly32(cfR), { top: (EAVE + yR) / 2, bottom: yT - 0.05, id: 'coda:cf-up' });
  collide.addBox(xa + LD / 2, (zL0 + zL1) / 2, LD / 2, (zL0 - zL1) / 2, 0, { top: yF, bottom: BASE, id: 'coda:cf-loggia' });
  for (const a of [1, 2]) collide.addCircle(xa + 0.28, zL0 - (a * (zL0 - zL1)) / 3, 0.36, { top: yS, bottom: BASE, id: `coda:cf-col${a}` });
  ctx.treeless.push(poly32([797.7, -59.6, 915.4, -59.6, 915.4, -129.2, 797.7, -129.2]));

  return group;
}

// ------------------------------------------------------------------ the material
function codaMaterial(ctx, signTex, signBox, geoU) {
  const g3 = (h) => { const c = ctx.look.lin(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
  return ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aK; attribute vec2 aQ; varying vec4 vK; varying vec2 vQ;',
    vertexMain: 'vK = aK; vQ = aQ;',
    uniforms: { uSign: { value: signTex }, uSignBox: { value: signBox }, uGeo: { value: geoU } },
    fragmentPars: /* glsl */ `
varying vec4 vK; varying vec2 vQ;
uniform sampler2D uSign;
uniform vec4 uSignBox;   // drum sign: u0, u1 (arc length), y0, y1
uniform vec4 uGeo;       // ground-floor level, floor height, drum base
const vec3 GLASS_LO = ${g3('#1E3248')}; const vec3 GLASS_HI = ${g3('#44709A')};
const vec3 BAND_C = ${g3('#A2C7C3')}; const vec3 MULL_C = ${g3('#C3C9CE')}; const vec3 WHITE_C = ${g3('#EEF0F1')};
const vec3 STORE_C = ${g3('#2B3B49')}; const vec3 SIGN_C = ${g3('#F2F2EE')}; const vec3 STONE_C = ${g3('#D9D0C0')};
const vec3 MORTAR_C = ${g3('#B9AFA2')}; const vec3 SASH_C = ${g3('#F1EFE8')}; const vec3 GLASSW_C = ${g3('#2E3A42')};
const vec3 PAVE_L = ${g3('#DCD5CC')}; const vec3 PAVE_M = ${g3('#C4BCB2')}; const vec3 PAVE_D = ${g3('#6A6D6E')};
const vec3 DECK_C = ${g3('#4E4E52')}; const vec3 NAVY_C = ${g3('#003057')}; const vec3 GOLD_C = ${g3('#B3A369')};
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
vec3 skyRefl(vec3 V, vec3 n) {
  vec3 R = reflect(V, n);
  float s = clamp(R.y * 1.3 + 0.1, 0.0, 1.0);
  return mix(horizonColor(R), mix(uSkyMid, uSkyTop, s), s);
}`,
    fragmentMain: /* glsl */ `
int k = int(vK.x + 0.5);
float u = vK.y, v = vK.z, p = vK.w, m = max(vQ.x, 0.05);
float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4), ay = max(fwidth(vWorld.y), 1e-4);
vec2 axz = max(fwidth(vWorld.xz), vec2(1e-4));
vec3 V = normalize(vWorld - uCamPos);
float FH = uGeo.y;
float fl = (vWorld.y - uGeo.x) / FH, fi = floor(fl), fy = (fl - fi) * FH;
float signLod = log2(max(max(au * 512.0 / (uSignBox.y - uSignBox.x), ay * 288.0 / (uSignBox.w - uSignBox.z)), 1e-4));
vec3 base = vColor;
if (k == 0) {
  albedo = base * (0.95 + 0.08 * vnoise(vWorld.xz * 0.5 + vWorld.y * 0.3));
  if (p > 0.5) {                                     // ring of downlights on the column rim
    float spot = thin(abs(fract(u / 1.3 + 0.5) - 0.5) * 1.3, 0.09, au) * inside(vWorld.y, uGeo.z - 0.85, uGeo.z - 0.62, ay);
    albedo *= 1.0 - 0.45 * spot;
    emissive += vec3(1.0, 0.9, 0.72) * spot * 0.9 * uNight;
  }
} else if (k <= 3) {
  // ---------------- glass family: curtain wall (1), drum (2), white-framed base (3)
  float bu = u / m, bi = floor(bu);
  float dm = abs(fract(bu + 0.5) - 0.5) * m;
  float fine = smoothstep(1.3, 4.0, m / au);
  float fineF = smoothstep(1.3, 4.0, FH / av);
  vec3 sky = skyRefl(V, n);
  float fres = 0.12 + 0.88 * pow(1.0 - abs(dot(V, n)), 4.0);
  float cloud = vnoise(vec2(u * 0.03 + vWorld.y * 0.007 + p * 3.1, vWorld.y * 0.03));
  if (k == 1) {
    bool band = fi > p - 0.5 && fi < p + 2.5;
    float wid = floor(n.x * 4.0 + 0.5) * 57.0 + floor(n.z * 4.0 + 0.5) * 113.0 + p * 13.0;
    vec3 g = mix(GLASS_LO, GLASS_HI, smoothstep(uGeo.x, uGeo.x + 118.0, vWorld.y)) * (0.88 + 0.24 * cloud);
    g *= 0.92 + 0.16 * hash2(vec2(bi, fi) + wid) * fine;
    g = mix(g, sky * 0.72, fres * 0.6);
    // c01: bright silver pinstripes dominate; each floor shows only a thin dark slab line and, 0.2 floor lower,
    // the fainter lower edge of the spandrel strip under the slab
    float dsl = min(fy, FH - fy), ds2 = abs(fy - 0.8 * FH);
    float spr = inside(fy, 0.8 * FH, FH + 1.0, av), sp = spr * fineF;   // spandrel strip under each slab
    if (band) g = mix(mix(BAND_C * (0.9 + 0.12 * cloud), sky * 0.8, fres * 0.4), BAND_C * 0.7, sp);
    else g = mix(g, g * 0.94 + 0.004, sp);
    float mull = mix(0.15 / m, thin(dm, 0.075, au), fine);
    float flr = mix(0.24 / FH, thin(dsl, 0.12, av), fineF) * 0.75 + mix(0.12 / FH, thin(ds2, 0.06, av), fineF) * 0.4;
    vec3 lineC = g * 0.35;
    if (vQ.y > 0.5) {                                          // middle box: pale slab edges (c13), lighter glass
      flr = mix(0.24 / FH, thin(dsl, 0.12, av), fineF) * 0.5;
      lineC = mix(MULL_C, WHITE_C, 0.5);
      g = mix(g, BAND_C * 0.7, 0.18);
    }
    albedo = mix(mix(g, MULL_C, mull), lineC, flr);
    // night: scattered lit offices (cool and warm), whole lit floors here and there; the atrium lounges warm
    vec2 cell = vec2(floor(u / m) + wid, fi);
    float floorOn = step(hash2(vec2(fi * 1.7 + 3.0, wid * 0.37 + 5.0)), 0.35);
    float on = band ? step(hash2b(cell), 0.7) : step(hash2b(cell), mix(0.05, 0.65, floorOn));
    vec3 wc = band ? vec3(1.0, 0.78, 0.52) : mix(vec3(0.62, 0.74, 1.0), vec3(1.0, 0.8, 0.55), step(0.55, hash2(cell + 5.0)));
    float glow = on * (1.0 - thin(dm, 0.075, au)) * (1.0 - spr) * (0.13 + 0.15 * hash2(cell + 9.0));
    float fineC = smoothstep(1.3, 4.0, min(m / au, FH / av));
    emissive += wc * mix(band ? 0.12 : 0.045, glow, fineC) * uNight;
  } else if (k == 2) {
    vec3 g = vColor * (0.84 + 0.18 * cloud + 0.14 * smoothstep(uGeo.z, uGeo.z + 90.0, vWorld.y));
    g = mix(g, sky * 0.8, fres * 0.5);
    float t3 = mod(fi, 3.0) * FH + fy;
    float slab = inside(t3, -0.2, 1.15, av) * fineF;
    g = mix(g, g * 0.5, slab);
    float mull = thin(dm, 0.05, au);
    float tr = thin(min(fy, FH - fy), 0.035, av) * 0.5;
    albedo = mix(mix(g, MULL_C, 0.07), mix(g, MULL_C, max(mull, tr)), fine);
    float gl = (1.0 - slab * 0.85) * (1.0 - max(mull * fine, tr) * 0.75) * (0.5 + 0.35 * vnoise(vec2(u * 0.22, vWorld.y * 0.09)));
    emissive += vec3(1.0, 0.84, 0.64) * gl * 0.5 * uNight;
    emissive += vec3(1.0, 0.8, 0.55) * 0.32 * (1.0 - smoothstep(0.0, 10.0, vWorld.y - uGeo.z)) * uNight;   // rim uplights
    vec2 st = vec2((uSignBox.y - u) / (uSignBox.y - uSignBox.x), (vWorld.y - uSignBox.z) / (uSignBox.w - uSignBox.z));
    float a = textureLod(uSign, clamp(st, 0.0, 1.0), signLod).r * step(0.0, st.x) * step(st.x, 1.0) * step(0.0, st.y) * step(st.y, 1.0);
    albedo = mix(albedo, SIGN_C, a);
    emissive = mix(emissive, vec3(1.0, 0.94, 0.84) * 0.95 * uNight, a);
  } else {
    float gf = 1.0 - step(0.5, fi);
    float bandW = gf > 0.5 ? 1.0 - inside(fy, -1.0, FH - 1.0, av) : 1.0 - inside(fy, 0.9, FH + 1.0, av);
    float frame = max(bandW, thin(dm, 0.14, au) * fine + 0.09 * (1.0 - fine));
    vec3 g = mix(STORE_C * (0.9 + 0.15 * cloud), sky * 0.55, fres * 0.45) + vec3(0.03, 0.022, 0.014) * gf * p;
    albedo = mix(g, WHITE_C * (0.96 + 0.06 * cloud), frame);
    float on = gf > 0.5 ? 1.0 : step(hash2b(vec2(bi, fi) + 41.0), 0.4);
    vec3 wc = gf > 0.5 ? vec3(1.0, 0.74, 0.44) : vec3(1.0, 0.88, 0.7);
    float lit = (0.6 + 0.55 * smoothstep(0.5, FH - 1.0, fy)) * (0.8 + 0.4 * hash2(vec2(bi, fi) + 7.0));   // ceiling lights, bay to bay
    emissive += wc * (1.0 - frame) * on * lit * (gf > 0.5 ? 0.15 + 0.17 * p : 0.05 + 0.07 * p) * uNight;
    emissive += vec3(0.9, 0.92, 0.95) * frame * 0.035 * uNight;   // frames catch the uplights
  }
} else if (k == 4) {
  // ---------------- brick (Crum & Forster): running bond, stone courses, 6-over-6 sash windows, pediment hoods
  float bx = u / m, bi = floor(bx), fx = (bx - bi - 0.5) * m, ax = abs(fx);
  float cy = v / 0.076, row = floor(cy), cxb = u / 0.215 + 0.5 * mod(row, 2.0);
  float bfine = smoothstep(1.0, 3.0, 0.076 / av);
  float mort = max(thin(abs(fract(cy + 0.5) - 0.5) * 0.076, 0.007, av), thin(abs(fract(cxb + 0.5) - 0.5) * 0.215, 0.007, au));
  vec3 br = base * (0.96 + 0.08 * vnoise(vWorld.xz * 0.35 + v * 0.25));
  vec3 bc = br * (0.86 + 0.24 * hash2(vec2(floor(cxb), row) + 5.0));
  albedo = mix(br, mix(bc, MORTAR_C, mort * 0.7), bfine * 0.85);
  float stone = max(max(1.0 - inside(v, 1.0, 1e5, av), inside(v, 8.95, 9.5, av)), inside(v, 12.2, 1e5, av));
  float wOn = step(0.5, p);
  float w1 = inside(ax, -1.0, 0.68, au) * inside(v, 1.75, 4.55, av);
  float w2 = inside(ax, -1.0, 0.6, au) * inside(v, 5.85, 8.15, av);
  float w3 = inside(ax, -1.0, 0.52, au) * inside(v, 9.95, 11.45, av);
  float win = max(w1, max(w2, w3)) * wOn;
  float sur = inside(ax, -1.0, 0.9, au) * inside(v, 1.55, 4.75, av);
  float ped = inside(ax, -1.0, 1.05, au) * inside(v, 4.75, 5.5 - ax * 0.62, av);
  float sl2 = inside(ax, -1.0, 0.72, au) * inside(v, 5.68, 5.85, av);
  stone = max(stone, max(max(sur, ped), sl2) * wOn);
  albedo = mix(albedo, STONE_C * (0.95 + 0.07 * vnoise(vec2(u, v) * 0.9)), stone);
  albedo *= 1.0 - 0.35 * inside(v, 4.62, 4.75, av) * inside(ax, -1.0, 0.95, au) * wOn;
  float sill = v < 5.0 ? 1.75 : v < 9.0 ? 5.85 : 9.95, head = v < 5.0 ? 4.55 : v < 9.0 ? 8.15 : 11.45, ww = v < 5.0 ? 0.68 : v < 9.0 ? 0.6 : 0.52;
  float pane = inside(ax, -1.0, ww - 0.07, au) * inside(v, sill + 0.07, head - 0.07, av);
  float hy = (v - sill) / (head - sill);
  float bars = max(thin(abs(ax - ww / 3.0), 0.022, au), thin(abs(fract(hy * 4.0 + 0.5) - 0.5) * (head - sill) / 4.0, 0.022, av));
  vec3 gw = GLASSW_C * (0.8 + 0.4 * hash2(vec2(bi, floor(v / 4.0)) + 3.0)) + skyRefl(V, n) * 0.1;
  albedo = mix(albedo, mix(SASH_C, gw, pane * (1.0 - bars)), win);
  float on = step(hash2b(vec2(bi + floor(vWorld.x + vWorld.z), floor(v / 4.0))), 0.4);
  emissive += vec3(1.0, 0.72, 0.42) * 0.42 * on * pane * (1.0 - bars) * win * uNight;
  shadeK *= mix(0.8, 1.0, smoothstep(0.0, 2.0, v));
} else if (k == 5) {
  // ---------------- ribbed metal: silver crown screen (p 0), charcoal plaza wall (p 1)
  float rp = p > 0.5 ? 0.17 : 0.3;
  float rf = clamp(rp / (ay * 3.0) - 0.3, 0.0, 1.0);
  float rib = smoothstep(0.15, 0.45, abs(fract(vWorld.y / rp) - 0.5));
  albedo = base * mix(0.9, 0.72 + 0.42 * rib, rf) * (0.96 + 0.06 * vnoise(vec2(u * 0.2, vWorld.y * 0.2)));
  albedo *= 1.0 - 0.12 * thin(abs(fract(u / 4.5 + 0.5) - 0.5) * 4.5, 0.02, au);
  if (p > 0.5) emissive += vec3(1.0, 0.86, 0.64) * 0.5 * inside(vWorld.y, 24.9, 25.15, ay) * uNight;   // linear light
} else if (k == 6) {
  // ---------------- smooth white metal panels with joints
  float jx = thin(abs(fract(u / 3.0 + 0.5) - 0.5) * 3.0, 0.016, au);
  float jy = thin(abs(fract(vWorld.y / 1.6 + 0.5) - 0.5) * 1.6, 0.016, ay);
  albedo = base * (0.96 + 0.05 * vnoise(vec2(u, vWorld.y) * 0.25)) * (1.0 - 0.14 * max(jx, jy));
  emissive += vec3(0.78, 0.84, 0.95) * 0.035 * (1.0 - 0.6 * smoothstep(0.0, 25.0, vWorld.y - uGeo.x)) * uNight;   // wall washers
} else if (k == 7) {
  // ---------------- paving: plaza pavers in bands + decking (0), concrete (1), timber (2)
  vec2 w = vWorld.xz;
  if (p < 0.5) {
    float hb = hash2(vec2(floor(w.x / 1.5), 11.0));
    vec3 pc = hb < 0.5 ? PAVE_L : hb < 0.86 ? PAVE_M : PAVE_D;
    float jx = thin(abs(fract(w.x / 0.75 + 0.5) - 0.5) * 0.75, 0.008, axz.x);
    float jz = thin(abs(fract(w.y / 0.5 + 0.5 * mod(floor(w.x / 0.75), 2.0) + 0.5) - 0.5) * 0.5, 0.008, axz.y);
    albedo = pc * (0.94 + 0.1 * vnoise(w * 0.9)) * (1.0 - 0.16 * max(jx, jz));
    float dk = inside(w.x, 838.0, 851.0, axz.x);
    float boards = thin(abs(fract(w.x / 0.16 + 0.5) - 0.5) * 0.16, 0.006, axz.x);
    albedo = mix(albedo, DECK_C * (0.92 + 0.1 * vnoise(vec2(w.x * 4.0, w.y * 0.3))) * (1.0 - 0.25 * boards), dk);
  } else if (p < 1.5) {
    albedo = base * (0.92 + 0.12 * vnoise(w * 0.6 + vWorld.y));
  } else {
    albedo = base * (0.84 + 0.26 * vnoise(vec2((w.x + w.y) * 0.25, vWorld.y * 9.0)));
  }
} else if (k == 8) {
  // ---------------- terracotta tile courses
  float rf = min(1.0, 0.25 / max(ay / 0.12, 1e-4));
  float rowT = smoothstep(0.0, 0.3, fract(vWorld.y / 0.12));
  albedo = base * (0.8 + 0.2 * mix(0.7, rowT, rf)) * (0.88 + 0.22 * vnoise(vWorld.xz * 0.7));
} else if (k == 9) {
  // ---------------- LED video screen: navy and gold motion graphics (abstract), pixel grid up close
  vec2 s = vec2(u, v);
  float t = uTime;
  vec3 c = NAVY_C * 0.6;
  float pic = inside(s.x, 0.03, 0.7, au) * inside(s.y, 0.16, 0.95, av);
  float sw = fract(s.x * 0.8 - s.y * 0.35 - t * 0.04);
  vec3 pcol = mix(NAVY_C * 1.6, GOLD_C, smoothstep(0.55, 0.95, sw) * 0.75) + 0.07 * vnoise(s * vec2(9.0, 5.0) + t * 0.3);
  c = mix(c, pcol, pic);
  float rw = floor(s.y * 8.0);
  float bar = inside(s.x, 0.74, 0.74 + 0.22 * hash2(vec2(rw, floor(t * 0.25))), au) * inside(fract(s.y * 8.0), 0.25, 0.75, av * 8.0) * inside(s.y, 0.16, 0.95, av);
  c = mix(c, vec3(0.7, 0.72, 0.75), bar * 0.8);
  c = mix(c, GOLD_C * 1.2, inside(s.y, 0.03, 0.12, av) * step(0.45, fract(s.x * 7.0 + t * 0.2)));
  float px = max(thin(abs(fract(s.x * 140.0) - 0.5), 0.1, au * 140.0), thin(abs(fract(s.y * 70.0) - 0.5), 0.1, av * 70.0));
  c *= 1.0 - 0.3 * px;
  albedo = c * 0.3;
  emissive += c * mix(0.75, 0.6, uNight);
} else if (k == 10) {
  // ---------------- step risers: LED strip under each nosing
  albedo = base * (0.94 + 0.08 * vnoise(vWorld.xz * 0.8 + vWorld.y)) * (1.0 - 0.4 * inside(v, 0.62, 1.2, av));
  emissive += vec3(1.0, 0.88, 0.7) * inside(v, 0.7, 0.9, av) * 0.85 * uNight;
} else if (k == 11) {
  // ---------------- self-lit: globes, blank sign boxes
  albedo = base;
  emissive += base * (p * uNight + vQ.y);
} else if (k == 12) {
  albedo = base * (0.86 + 0.2 * fbm3(vWorld.xz * 0.11));
} else {
  float lc = vWorld.y / 0.2;
  albedo = base * (0.86 + 0.14 * mix(0.5, smoothstep(0.0, 0.45, fract(lc)), min(1.0, 0.2 / (ay * 3.0))));
}
`,
  });
}

// ------------------------------------------------------------------ ring helpers
function area(r) {
  let a = 0;
  const n = r.length / 2;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += r[i * 2] * r[j * 2 + 1] - r[j * 2] * r[i * 2 + 1]; }
  return a / 2;
}
function ccw(r) {
  if (area(r) >= 0) return Array.from(r);
  const o = [];
  for (let i = r.length - 2; i >= 0; i -= 2) o.push(r[i], r[i + 1]);
  return o;
}
// Miter offset of a positive-area ring: d > 0 moves inwards, d < 0 outwards.
function offsetRing(r, d) {
  const n = r.length / 2, out = [];
  for (let i = 0; i < n; i++) {
    const p = (i + n - 1) % n, q = (i + 1) % n, x = r[i * 2], z = r[i * 2 + 1];
    let e0x = x - r[p * 2], e0z = z - r[p * 2 + 1], e1x = r[q * 2] - x, e1z = r[q * 2 + 1] - z;
    const l0 = Math.hypot(e0x, e0z) || 1, l1 = Math.hypot(e1x, e1z) || 1;
    e0x /= l0; e0z /= l0; e1x /= l1; e1z /= l1;
    let mx = -e0z - e1z, mz = e0x + e1x;
    const ml = Math.hypot(mx, mz);
    if (ml < 1e-6) { mx = -e0z; mz = e0x; } else { mx /= ml; mz /= ml; }
    const c = Math.max(mx * -e0z + mz * e0x, 0.34);
    out.push(x + (mx * d) / c, z + (mz * d) / c);
  }
  return out;
}
