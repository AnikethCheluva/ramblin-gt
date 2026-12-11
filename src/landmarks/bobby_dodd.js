// Bobby Dodd Stadium at Hyundai Field (1913), as of December 2026. Research: research/athletics.md; contracts: AGENTS.md.
// A sunken bowl of four open stands around the field (y -4.72, level with Bobby Dodd Way, ~9 m below North Avenue):
// - west: the tall press-box side dug into the Hill. Lower bowl of gold seats with white portals, two glass suite
//   bands with blue LED ribbons, the 1968 upper deck to a rim ~45 m above the field, three white lattice light frames;
// - north: the 2003 stands. A lower bowl, and an upper deck carried free over the plaza on exposed navy steel (raking
//   girders, V-columns, X-bracing), cream stepped underside with downlights, brick stair towers, the glass football
//   entrance;
// - east: lower bowl (gold chairbacks between the 25s), dark-glass club band under the Ring of Honor fascia, the 1962
//   upper deck with white vomitory boxes and lattice frames, its white steel, walkway and brick base on Techwood, and
//   the banded ramp with the arched gate in the south-east corner;
// - south: aluminium bleachers in front of the Wardlaw Center, its back-lit band, and the 2009 videoboard (a generic
//   navy and gold pattern, plain GT text, no sponsor marks), and Wardlaw's curved brick front and stair on North Ave;
// - the Fanning Center (2026) in the north-east corner: brick and cast stone with tall recessed windows, the glass
//   lantern with GEORGIA TECH under a deep timber-soffit roof.
// - the north-west corner on the Freshman Hill side: Gate 4 with the white hairpin ramp to the 200 level and Gate 5
//   in the brick-pier and iron fence line from the north wing to the west stands (both open, walk-through).
// The field (lines procedural, end-zone letters and numbers from a small canvas) is its own mesh and material; the
// rest is one merged mesh with one material whose surface kinds are painted in the fragment shader. No logos.
// The DEM blurs the bowl banks: the floor mesh follows the terrain grid at max(field, ground + 7 cm), the west field
// wall moves east until the bank in front of it is gone (x ~386 instead of the real ~380), and every stand's front
// rows are lifted to clear the ground.

export const meta = {
  key: 'bobby_dodd',
  name: 'Bobby Dodd Stadium',
  osmIds: ['w42706712', 'w245699027', 'w42706714'],
  anchor: [414, 239],
  facts: [
    'Opened 1913: the oldest on-campus stadium in major college football',
    'Capacity 51,913; record crowd 60,316 against Georgia in 1973',
    'The field sits about 9 m below North Avenue',
    'Named for coach Bobby Dodd in 1988; the field was Grant Field until it became Hyundai Field in 2023',
  ],
};

// Surface kinds painted by the shader.
const PLAIN = 0, BRICK = 1, GLASS = 2, TREAD = 3, RISER = 4, CONC = 5, UNDER = 6, SCREEN = 7, SIGN = 8, FLOOD = 9,
  LED = 10, STONE = 11, RAIL = 12, ROH = 13, LAMP = 14, MESH = 15;
const UP = [0, 1, 0], DOWN = [0, -1, 0];
const T01 = [[0, 0], [0, 0], [1, 0], [1, 0]];      // quad uv: x = 0 on the first edge, 1 on the opposite one
// Datums (world y, metres) and the field frame.
const FY = -4.72;                                   // field surface (the DEM floor is -4.8 .. -5.0)
const FX = 413.95, FZ = 238.85;                     // field centre (OSM pitch)
const XE = 448.0, ZN = 180.0, ZS = 297.6;           // east, north and south field walls (OSM stand fronts)
const NU_F = 158.0, NU_B = 114.8, NU_E = 436.8;     // north upper deck: front, rim, east end
const WROOF = 15.4;                                 // Wardlaw parapet
const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const SLAB = 'Rockwell, "Roboto Slab", "Clarendon", Georgia, serif';
const SERIF = '"Times New Roman", Times, Georgia, serif';   // lining figures (Georgia's old-style 5 drops)

// West end of the north stand: the diagonal wing whose back face looks south-west (OSM corners).
const xwN = (z) => (z >= 134.7 ? 369.6 + (z - 173) * (38.1 / 38.3) : z >= 124.6 ? 331.5 + (134.7 - z) * (10.3 / 10.1) : 341.8 + (124.6 - z) * (26 / 10.7));

export async function build(ctx) {
  const { THREE } = ctx;
  const H = ctx.heightAt;
  const C = (hex) => ctx.look.lin(hex);
  const col = {
    alu: C('#C9CCCC'), gold: C('#BFA96B'), conc: C('#B8B6AF'), concL: C('#CDCBC4'), concD: C('#9C9B95'),
    fwall: C('#966657'), brick: C('#A0533A'), brickD: C('#8E4632'), stone: C('#D2CFC3'), stoneL: C('#E4E1D8'),
    white: C('#E4E6E6'), whiteW: C('#ECECE8'), navy: C('#2F3D55'), under: C('#C9CBCB'), cream: C('#D4C9AE'), glass: C('#2A3340'),
    frame: C('#1C1F24'), fbrick: C('#82443A'), fstone: C('#D9CDB4'), fframe: C('#2B2E30'), soffit: C('#C08A55'),
    post: C('#D9B83A'), block: C('#C9C2B0'), dark: C('#24272B'), roof: C('#B9B9B4'), cap: C('#3A3F47'),
    bronze: C('#4A4036'), signNavy: C('#0E2747'), lamp: C('#F2D9A8'), precast: C('#D6D6D0'), alley: C('#8D8C87'),
    gateBr: C('#4B3A2C'), gateHdr: C('#5A4332'), leaf: C('#2E3033'), iron: C('#1F2022'), signGold: C('#D9C48E'),
  };
  const G = geoBuilder();
  const CL = [];                                    // colliders, registered at the end
  const addC = (ring, top, bottom, id, walkable = true) => CL.push([ring, { top, bottom, id: 'bobby_dodd:' + id, walkable }]);
  const rect = (x0, z0, x1, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];
  const hStat = (x0, z0, x1, z1, step = 1.5) => {
    let lo = Infinity, hi = -Infinity;
    const nx = Math.max(1, Math.ceil(Math.abs(x1 - x0) / step)), nz = Math.max(1, Math.ceil(Math.abs(z1 - z0) / step));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      const h = H(x0 + ((x1 - x0) * i) / nx, z0 + ((z1 - z0) * j) / nz);
      if (h < lo) lo = h; if (h > hi) hi = h;
    }
    return { lo, hi };
  };
  const low = (x0, z0, x1, z1) => hStat(x0, z0, x1, z1).lo - 0.8;
  const boxC = (x0, x1, y0, y1, z0, z1, c, k, id, walkable = true, a = 0, b = 0, d = 0) => {
    G.box(x0, x1, y0, y1, z0, z1, c, k, c, k === BRICK || k === STONE ? CONC : k, a, b, d);
    if (id) addC(rect(x0, z0, x1, z1), y1, y0 - 1, id, walkable);
  };

  // ---------------------------------------------------------------- the west field wall
  // The DEM's bank stands above the field west of x ~386: scan east from the OSM front until it is gone.
  let XW = 377.8;
  for (; XW < 392; XW += 0.25) {
    let m = -Infinity;
    for (let z = 183; z <= 295; z += 2) m = Math.max(m, H(XW + 0.3, z));
    if (m <= FY + 0.45) break;
  }

  // ---------------------------------------------------------------- stands
  // A straight stand: s runs back from the field, u along the rows, at(s, u) -> [x, z]. Row k is the tread
  // s in [S[k], S[k+1]] at height Y[k]; row 0 is the front walkway. Seats, aisles and nosings are painted.
  function rows(walk, d, n, y0, top) {
    const S = [0, walk], Y = [y0];
    for (let k = 1; k <= n; k++) { S.push(walk + k * d); Y.push(y0 + ((top - y0) * k) / n); }
    return { S, Y };
  }
  // Lowest first-row height that clears the ground by `clr` under every row, with the top row fixed.
  function fitY0(at, walk, d, n, y0, top, u0, u1, clr = 0.3) {
    const { S } = rows(walk, d, n, y0, top);
    let best = y0;
    for (let k = 0; k < n; k++) {
      let m = -Infinity;
      for (let u = u0; u <= u1 + 0.01; u += 1.5) for (const s of [S[k], (S[k] + S[k + 1]) / 2, S[k + 1]]) { const p = at(s, u); m = Math.max(m, H(p[0], p[1])); }
      const f = k / n;
      best = Math.max(best, (m + clr - top * f) / (1 - f));
    }
    return best;
  }
  function stand(o) {
    const { S, Y, at, axis } = o, n = Y.length, id = o.id;
    const ua = typeof o.u0 === 'function' ? o.u0 : () => o.u0, ub = typeof o.u1 === 'function' ? o.u1 : () => o.u1;
    const tf = o.sgn < 0 ? 1 : -1;
    const nf = axis === 1 ? [tf, 0, 0] : [0, 0, tf];   // toward the field
    const nb = [-nf[0], 0, -nf[2]];
    const nu = axis === 1 ? [0, 0, 1] : [1, 0, 0], nuN = [-nu[0], 0, -nu[2]];
    const P3 = (s, u, y) => { const p = at(s, u); return [p[0], y, p[1]]; };
    const U = (v, s) => (v === -Infinity ? ua(s) : v === Infinity ? ub(s) : v);
    const seatC = [col.alu, col.gold, col.conc];
    const capC = o.capC || col.conc;
    const spans = (k) => {
      let segs = (o.zones || [[-Infinity, Infinity, 0]]).map(([a, b, st]) => [a, b, k === 0 ? 2 : st]);
      for (const p of o.pits || []) {
        if (k < p.k0 || k >= p.k1) continue;
        const pa = p.u - p.w / 2, pb = p.u + p.w / 2, out = [];
        for (const [a, b, st] of segs) {
          if (b <= pa || a >= pb) { out.push([a, b, st]); continue; }
          if (a < pa) out.push([a, pa, st]);
          if (b > pb) out.push([pb, b, st]);
        }
        segs = out;
      }
      return segs;
    };
    // Colliders: each row is cut into m strips that make an even, finer staircase (the player steps up at most
    // ~0.3 m within its 0.4 m look-ahead), so the stands can be walked up.
    let m = 1;
    for (let k = 1; k < n; k++) { const r = Y[k] - Y[k - 1], d = S[k + 1] - S[k]; while (m < 6 && Math.ceil(0.4 / (d / m)) * (r / m) > 0.3) m++; }
    for (let k = 0; k < n; k++) {
      const sa = S[k], sb = S[k + 1], y = Y[k], yp = k ? Y[k - 1] : o.yFront ?? y;
      const rP = k ? y - Y[k - 1] : 0, rN = k < n - 1 ? Y[k + 1] - y : 0;
      for (const [a, b, st] of spans(k)) {
        const fa = U(a, sa), fb = U(b, sa), ba = U(a, sb), bb = U(b, sb);
        if (fb - fa < 0.05 && bb - ba < 0.05) continue;
        G.poly([P3(sa, fa, y), P3(sa, fb, y), P3(sb, bb, y), P3(sb, ba, y)], UP, seatC[st], TREAD, st, axis, o.aisle, T01);
        if (y - yp > 0.01) G.poly([P3(sa, fa, yp), P3(sa, fb, yp), P3(sa, fb, y), P3(sa, fa, y)], nf, seatC[st], RISER, st, axis, o.aisle, T01);
        for (let j = 0; j < m; j++) {
          const s0 = sa + ((sb - sa) * j) / m, s1 = sa + ((sb - sa) * (j + 1)) / m, f = (j - (m - 1) / 2) / m, h = y + f * (f < 0 ? rP : rN);
          addC([...at(s0, U(a, s0)), ...at(s0, U(b, s0)), ...at(s1, U(b, s1)), ...at(s1, U(a, s1))], h, o.colBot ? o.colBot(s0, h) : FY - 2, id);
        }
      }
      // end caps, row by row (they follow a sloped end and a sloped underside)
      const cb = o.capBot;
      if (o.caps?.[0]) G.poly([P3(sa, ua(sa), cb(sa)), P3(sb, ua(sb), cb(sb)), P3(sb, ua(sb), y), P3(sa, ua(sa), y)], nuN, capC, CONC, 1.2, 3.0);
      if (o.caps?.[1]) G.poly([P3(sa, ub(sa), cb(sa)), P3(sb, ub(sb), cb(sb)), P3(sb, ub(sb), y), P3(sa, ub(sa), y)], nu, capC, CONC, 1.2, 3.0);
      // stepped precast underside of a deck
      if (o.under) {
        const yu = o.under;
        G.poly([P3(sa, ua(sa), yu(sa)), P3(sa, ub(sa), yu(sa)), P3(sb, ub(sb), yu(sb)), P3(sb, ua(sb), yu(sb))], DOWN, o.underC || col.under, UNDER, axis === 0 ? 0 : 1, S[2] - S[1], o.phase);
      }
    }
    // back wall and the rim parapet
    if (o.back) {
      const s = S[n], a = ua(s), b = ub(s), bk = o.back, top = bk.top, ylast = Y[n - 1];
      G.poly([P3(s, a, bk.y0), P3(s, b, bk.y0), P3(s, b, top), P3(s, a, top)], nb, bk.c, bk.k, bk.a || 0, bk.b || 0, bk.d || 0, T01);
      if (top > ylast + 0.05) {
        const s2 = s - 0.25;
        G.poly([P3(s2, a, ylast), P3(s2, b, ylast), P3(s2, b, top), P3(s2, a, top)], nf, bk.pc || col.whiteW, PLAIN);
        G.poly([P3(s2, a, top), P3(s2, b, top), P3(s, b, top), P3(s, a, top)], UP, bk.pc || col.whiteW, PLAIN);
        addC([...at(s2, a), ...at(s2, b), ...at(s, b), ...at(s, a)], top, ylast - 0.5, id + 'rim', false);
      }
    }
    // white portals: the rows are cut over a vomitory, its walls white, a dark tunnel mouth at the back
    for (const p of o.pits || []) {
      const pa = p.u - p.w / 2, pb = p.u + p.w / 2, yf = Y[p.k0 - 1], s0 = S[p.k0], s1 = S[p.k1];
      G.poly([P3(s0, pa, yf), P3(s0, pb, yf), P3(s1, pb, yf), P3(s1, pa, yf)], UP, col.concL, CONC, 0.6, 1.2);
      addC([...at(s0, pa), ...at(s0, pb), ...at(s1, pb), ...at(s1, pa)], yf, FY - 2, id + 'pit');
      for (let k = p.k0; k < p.k1; k++) {
        const ya = Y[k] + 0.25;
        G.poly([P3(S[k], pa, yf), P3(S[k + 1], pa, yf), P3(S[k + 1], pa, ya), P3(S[k], pa, ya)], nu, col.whiteW, PLAIN);
        G.poly([P3(S[k], pb, yf), P3(S[k + 1], pb, yf), P3(S[k + 1], pb, ya), P3(S[k], pb, ya)], nuN, col.whiteW, PLAIN);
        G.poly([P3(S[k], pa - 0.2, ya), P3(S[k + 1], pa - 0.2, ya), P3(S[k + 1], pa, ya), P3(S[k], pa, ya)], UP, col.whiteW, PLAIN);
        G.poly([P3(S[k], pb, ya), P3(S[k + 1], pb, ya), P3(S[k + 1], pb + 0.2, ya), P3(S[k], pb + 0.2, ya)], UP, col.whiteW, PLAIN);
      }
      const ym = Y[p.k1 - 1], yo = Math.min(yf + 2.3, ym - 0.25);
      G.poly([P3(s1, pa, yo), P3(s1, pb, yo), P3(s1, pb, ym), P3(s1, pa, ym)], nf, col.whiteW, PLAIN);
      G.poly([P3(s1, pa, yf), P3(s1, pb, yf), P3(s1, pb, yo), P3(s1, pa, yo)], nf, col.dark, PLAIN);
    }
    // white vomitory boxes on an upper deck: the stair comes up from the concourse below
    for (const bx of o.boxes || []) {
      const s0 = S[bx.k0], s1 = S[bx.k1], top = Y[bx.k1 - 1] + 1.1, yb = Y[bx.k0] - 0.35;
      const a = bx.u - bx.w / 2, b = bx.u + bx.w / 2, yo = Math.min(Y[bx.k0] + 2.15, top - 0.3);
      G.poly([P3(s0, a, Y[bx.k0]), P3(s0, b, Y[bx.k0]), P3(s0, b, top), P3(s0, a, top)], nf, col.whiteW, PLAIN);   // from the tread up: the row's own riser is below it
      G.poly([P3(s0 - 0.03, a + 0.3, Y[bx.k0]), P3(s0 - 0.03, b - 0.3, Y[bx.k0]), P3(s0 - 0.03, b - 0.3, yo), P3(s0 - 0.03, a + 0.3, yo)], nf, col.dark, PLAIN);
      G.poly([P3(s1, a, yb), P3(s1, b, yb), P3(s1, b, top), P3(s1, a, top)], nb, col.whiteW, PLAIN);
      G.poly([P3(s0, a, yb), P3(s1, a, yb), P3(s1, a, top), P3(s0, a, top)], nuN, col.white, PLAIN);
      G.poly([P3(s0, b, yb), P3(s1, b, yb), P3(s1, b, top), P3(s0, b, top)], nu, col.white, PLAIN);
      G.poly([P3(s0, a, top), P3(s0, b, top), P3(s1, b, top), P3(s1, a, top)], UP, col.whiteW, PLAIN);
      addC([...at(s0, a), ...at(s0, b), ...at(s1, b), ...at(s1, a)], top, yb - 0.5, id + 'vom', false);
    }
  }
  // Field wall: a brick face from under the floor to a parapet 0.9 m over the front walkway, with a short stair
  // from the field through each gap.
  function fieldWall(o, gaps) {
    const { at, Y } = o, y0 = Y[0], top = y0 + 0.9, bot = FY - 0.8;
    const tf = o.sgn < 0 ? 1 : -1, nf = o.axis === 1 ? [tf, 0, 0] : [0, 0, tf], nb = [-nf[0], 0, -nf[2]];
    const nu = o.axis === 1 ? [0, 0, 1] : [1, 0, 0], nuN = [-nu[0], 0, -nu[2]];
    const P3 = (s, u, y) => { const p = at(s, u); return [p[0], y, p[1]]; };
    let segs = [[o.u0, o.u1]];
    for (const g of gaps) {
      const out = [];
      for (const [a, b] of segs) {
        if (b <= g - 0.9 || a >= g + 0.9) { out.push([a, b]); continue; }
        if (a < g - 0.9) out.push([a, g - 0.9]);
        if (b > g + 0.9) out.push([g + 0.9, b]);
      }
      segs = out;
    }
    for (const [a, b] of segs) {
      G.poly([P3(0, a, bot), P3(0, b, bot), P3(0, b, top), P3(0, a, top)], nf, col.fwall, BRICK, 0, 0, 0, T01);
      G.poly([P3(0, a, top), P3(0, b, top), P3(0.25, b, top), P3(0.25, a, top)], UP, col.concD, PLAIN);
      G.poly([P3(0.25, a, y0), P3(0.25, b, y0), P3(0.25, b, top), P3(0.25, a, top)], nb, col.conc, CONC, 3, 3);
      G.poly([P3(0, a, y0), P3(0.25, a, y0), P3(0.25, a, top), P3(0, a, top)], nuN, col.conc, PLAIN);
      G.poly([P3(0, b, y0), P3(0.25, b, y0), P3(0.25, b, top), P3(0, b, top)], nu, col.conc, PLAIN);
      addC([...at(0, a), ...at(0, b), ...at(0.25, b), ...at(0.25, a)], top, y0 - 0.5, o.id + 'wall', false);
    }
    for (const g of gaps) {
      const a = g - 0.9, b = g + 0.9;
      G.poly([P3(0, a, bot), P3(0, b, bot), P3(0, b, y0), P3(0, a, y0)], nf, col.fwall, BRICK, 0, 0, 0, T01);
      // the stair runs along the wall's field face and lands in front of the gap; rises stay walkable (<= 0.3 m)
      // it starts from the ground along its centre line (the DEM stands a little above the field near some walls)
      const c0 = at(-0.65, a - 3), c1 = at(-0.65, b), yb = Math.max(FY, hStat(c0[0], c0[1], c1[0], c1[1], 0.5).hi);
      const m = Math.max(2, Math.ceil((y0 - yb) / 0.27)), rise = (y0 - yb) / m, s0 = -1.3, s1 = 0;
      let yp = FY - 0.1;
      for (let i = 1; i < m; i++) {
        const yt = yb + i * rise, u0 = i < m - 1 ? a - (m - 1 - i) * 0.45 : a, u1 = i < m - 1 ? u0 + 0.45 : b;
        G.poly([P3(s0, u0, yt), P3(s0, u1, yt), P3(s1, u1, yt), P3(s1, u0, yt)], UP, col.concL, CONC, 0.4, 3);
        G.poly([P3(s0, u0, FY - 0.1), P3(s0, u1, FY - 0.1), P3(s0, u1, yt), P3(s0, u0, yt)], nf, col.conc, PLAIN);
        G.poly([P3(s0, u0, yp), P3(s1, u0, yp), P3(s1, u0, yt), P3(s0, u0, yt)], nuN, col.conc, PLAIN);
        addC([...at(s0, u0), ...at(s0, u1), ...at(s1, u1), ...at(s1, u0)], yt, FY - 1, o.id + 'stair');
        yp = yt;
      }
      G.poly([P3(s0, b, FY - 0.1), P3(s1, b, FY - 0.1), P3(s1, b, yp), P3(s0, b, yp)], nu, col.conc, PLAIN);
    }
  }
  const capLow = (at, s1, u) => { const p0 = at(0, u), p1 = at(s1, u); return hStat(p0[0], p0[1], p1[0], p1[1]).lo - 0.8; };

  // ---- west: lower bowl from the field wall to the cross-aisle at x 353.2 (gold chairbacks, white portals)
  const WL = { axis: 1, sgn: -1, at: (s, u) => [XW - s, u], u0: 176.0, u1: 301.5, aisle: 10.8, id: 'west' };
  {
    const n = Math.max(30, Math.round((XW - 1.4 - 353.2) / 0.77)), d = (XW - 1.4 - 353.2) / n;
    const y0 = fitY0(WL.at, 1.4, d, n, -3.9, 12.4, WL.u0, WL.u1);
    Object.assign(WL, rows(1.4, d, n, y0, 12.4));
    const kp = Math.round(n * 0.33);
    WL.zones = [[-Infinity, Infinity, 1]];
    WL.pits = [192, 214, 236, 258, 280].map((u) => ({ u, w: 2.6, k0: kp, k1: kp + 7 }));
    WL.caps = [true, true];
    const c0 = capLow(WL.at, WL.S[n + 1], WL.u0), c1 = capLow(WL.at, WL.S[n + 1], WL.u1);
    WL.capBot = () => Math.min(c0, c1);
    stand(WL);
    fieldWall(WL, [212.5, 265.2]);
  }
  // ---- west: cross-aisle, the two suite and press bands with their LED ribbons, the 1968 upper deck
  const wLow = low(323, 172, 354, 309);
  boxC(351.0, 353.2, wLow, 12.4, 173.0, 308.0, col.conc, CONC, 'westAisle');
  {
    const z0 = 174.0, z1 = 305.0, wall = (x, y0, y1, c, k, a = 0, b = 0, d = 0) => G.wall(x, z0, x, z1, y0, y1, c, k, a, b, d);
    wall(351.5, 12.4, 13.1, col.white, LED);
    wall(351.5, 13.1, 17.1, col.glass, GLASS, 1.55, 4.0, 0);
    wall(351.5, 17.1, 17.6, col.whiteW, PLAIN);
    G.hrect(351.0, 351.5, z0, z1, 17.6, true, col.whiteW, PLAIN);
    wall(351.0, 17.6, 18.3, col.white, LED);
    wall(351.0, 18.3, 22.3, col.glass, GLASS, 1.55, 4.0, 3);
    wall(351.0, 22.3, 25.6, col.whiteW, STONE);
    G.hrect(350.75, 351.0, z0, z1, 25.6, true, col.whiteW, PLAIN);
    G.wall(350.75, z1, 350.75, z0, 24.6, 25.6, col.whiteW, PLAIN);
    G.wall(351.0, z0, 351.5, z0, 12.4, 17.6, col.whiteW, PLAIN);
    G.wall(351.5, z1, 351.0, z1, 12.4, 17.6, col.whiteW, PLAIN);
    addC(rect(350.75, z0, 351.0, z1), 25.6, 24.0, 'westRail', false);
  }
  const WU = { axis: 1, sgn: -1, at: (s, u) => [351.0 - s, u], u0: 173.0, u1: 308.0, aisle: 12.0, id: 'westUpper' };
  {
    Object.assign(WU, rows(1.2, 0.775, 32, 24.6, 40.0));
    WU.boxes = [190, 212, 234, 256, 278, 296].map((u) => ({ u, w: 3.0, k0: 9, k1: 13 }));
    WU.caps = [true, true];
    WU.capBot = () => wLow;
    WU.capC = col.precast;
    WU.back = { y0: wLow, top: 41.1, c: col.precast, k: CONC, a: 3.0, b: 9.0 };
    stand(WU);
    // White steel back: columns and girts on the Hill side.
    for (let z = 176; z <= 306; z += 9.0) G.box(323.9, 325.0, wLow, 40.6, z - 0.35, z + 0.35, col.whiteW, PLAIN, null);
    for (const y of [24.2, 32.4]) G.box(324.6, 325.0, y, y + 0.6, 173.0, 308.0, col.whiteW, PLAIN, null);
  }

  // ---- north: lower bowl to the concourse block at y 7.2
  const NL = { axis: 0, sgn: -1, at: (s, u) => [u, ZN - s], u0: 383.5, u1: 440.3, aisle: 10.8, id: 'north' };
  {
    const y0 = fitY0(NL.at, 1.2, 0.7, 25, -3.9, 7.2, NL.u0, NL.u1);
    Object.assign(NL, rows(1.2, 0.7, 25, y0, 7.2));
    NL.pits = [398.5, 429.5].map((u) => ({ u, w: 2.6, k0: 8, k1: 14 }));
    NL.caps = [true, true];
    const c0 = Math.min(capLow(NL.at, 18.7, NL.u0), capLow(NL.at, 18.7, NL.u1));
    NL.capBot = () => c0;
    stand(NL);
    fieldWall(NL, [400.6, 427.4]);
  }
  // ---- north: the football building under the deck (its roof is the concourse) and the plaza front
  const ZB = 124.0, ZBS = ZN - 18.7;
  {
    const ring = [xwN(ZBS), ZBS, 440.3, ZBS, 440.3, ZB, xwN(ZB), ZB, 341.8, 124.6, 331.5, 134.7];
    const bl = low(330, 123, 441, 162);
    G.hpoly(ring, 7.2, col.concL, CONC);
    addC(ring, 7.2, bl - 1, 'northBlock');
    const n = ring.length / 2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = ring[i * 2], az = ring[i * 2 + 1], bx = ring[j * 2], bz = ring[j * 2 + 1];
      if (az === ZB && bz === ZB) continue;    // the plaza front is built below
      // ring order here is clockwise seen from above: wall(b, a) faces out
      G.wall(bx, bz, ax, az, bl, 7.2, col.precast, CONC, 3.6, 2.4);
    }
    const xb0 = xwN(ZB);
    // plaza front (faces north): grey precast, the glass football entrance with its navy name panel, precast
    G.wall(xb0, ZB, 384.0, ZB, bl, 7.2, col.precast, CONC, 3.6, 2.4);
    G.wall(384.0, ZB, 404.0, ZB, bl, 7.2, col.glass, GLASS, 1.5, 3.6, 2);
    G.wall(404.0, ZB, 440.3, ZB, bl, 7.2, col.precast, CONC, 3.6, 2.4);
    G.box(385.5, 402.5, 4.2, 6.2, ZB - 0.25, ZB, col.signNavy, PLAIN, col.signNavy, PLAIN);
    G.sign([402.3, ZB - 0.27], [385.7, ZB - 0.27], 4.3, 6.1, atlasUV('football'), col.signNavy, 0, 0.7, 0.0);
    // concourse balconies on the plaza side, with railings
    G.box(352.0, 436.0, 6.6, 7.2, 120.0, ZB, col.navy, PLAIN, col.concL, CONC);
    G.hrect(352.0, 436.0, 120.0, ZB, 6.6, false, col.navy, PLAIN);
    G.wall(352.0, 120.0, 436.0, 120.0, 7.2, 8.3, col.navy, RAIL);
    addC(rect(352.0, 120.0, 436.0, ZB), 7.2, 6.8, 'northBalcony');
    addC(rect(352.0, 119.9, 436.0, 120.1), 8.3, 7.2, 'northRail', false);
  }
  // ---- north: the free-standing upper deck
  const NUd = 0.853, NUn = 49;
  const NU_Y0 = 11.0, yNU = (s) => NU_Y0 + ((37.0 - NU_Y0) * Math.max(0, s - 1.4)) / (NUd * NUn);
  const uNU = (s) => yNU(s) - 1.2;
  const NUp = { axis: 0, sgn: -1, at: (s, u) => [u, NU_F - s], u0: (s) => xwN(NU_F - s), u1: NU_E, aisle: 12.0, id: 'northUpper' };
  {
    Object.assign(NUp, rows(1.4, NUd, NUn, NU_Y0, 37.0));
    NUp.boxes = [366, 388, 410, 430].map((u) => ({ u, w: 3.0, k0: 6, k1: 10 }));
    NUp.caps = [true, true];
    NUp.capBot = (s) => uNU(s) - 0.8;   // the white end fascia hangs below the underside as an edge beam (D05)
    NUp.capC = col.white;
    NUp.under = uNU;
    NUp.phase = NU_F - 1.4;
    NUp.colBot = (s) => uNU(s) - 0.2;
    NUp.back = { y0: uNU(43.2) - 0.4, top: 38.1, c: col.navy, k: PLAIN, pc: col.navy };
    NUp.underC = col.cream;
    stand(NUp);
    // front fascia and parapet over the concourse
    const xf = xwN(NU_F);
    G.wall(NU_E, NU_F, xf, NU_F, 9.8, 12.0, col.whiteW, STONE);
    G.wall(NU_E, NU_F, xf, NU_F, 9.4, 9.8, col.white, LED);
    G.hrect(xf, NU_E, NU_F - 0.25, NU_F, 12.0, true, col.whiteW, PLAIN);
    G.wall(xf, NU_F - 0.25, NU_E, NU_F - 0.25, NU_Y0, 12.0, col.whiteW, PLAIN);
    G.hrect(xf, NU_E, NU_F - 1.4, NU_F + 0.02, 9.4, false, col.cream, PLAIN);
    addC(rect(xf, NU_F - 0.25, NU_E, NU_F), 12.0, 10.5, 'northParapet', false);
  }
  // ---- north: navy steel. Raking girders under the deck, V-columns from the plaza, verticals from the block,
  // X-bracing between the girders.
  {
    const bents = [];
    for (let x = 346; x <= 435; x += 11) {
      let zA = null, zB = null;
      for (let z = NU_B; z <= NU_F; z += 0.25) if (xwN(z) <= x - 0.6) { if (zA === null) zA = z; zB = z; }
      if (zA === null) continue;
      bents.push({ x, zA, zB });
      const gy = (z) => yNU(NU_F - z) - 1.2 - 0.6;
      G.beam([x, gy(zB), zB], [x, gy(zA), zA], 0.7, 1.4, col.navy, PLAIN);
      const zb = 121.0, base = [x, H(x, zb) - 0.4, zb];
      if (zA < 117.5) G.beam(base, [x, gy(116.5) - 0.6, 116.5], 0.9, 0.9, col.navy, PLAIN);
      if (zA < 133 && zB > 135) G.beam(base, [x, gy(134.0) - 0.6, 134.0], 0.9, 0.9, col.navy, PLAIN);
      if (zA < 117.5 || (zA < 133 && zB > 135)) addC(rect(x - 0.5, zb - 0.5, x + 0.5, zb + 0.5), H(x, zb) + 3.5, H(x, zb) - 1, 'northSteel', false);
      if (zB > 151) G.beam([x, 7.2, 150.0], [x, gy(150.0) - 0.6, 150.0], 0.7, 0.7, col.navy, PLAIN);
    }
    for (let i = 0; i + 1 < bents.length; i++) {
      const a = bents[i], b = bents[i + 1], z0 = Math.max(a.zA, b.zA, 118), z1 = Math.min(a.zB, b.zB, 146);
      if (z1 - z0 < 6) continue;
      const y = (z) => yNU(NU_F - z) - 1.2 - 1.15;
      G.beam([a.x, y(z0), z0], [b.x, y(z1), z1], 0.35, 0.35, col.navy, PLAIN);
      G.beam([a.x, y(z1), z1], [b.x, y(z0), z0], 0.35, 0.35, col.navy, PLAIN);
    }
    // transverse girders across the underside
    for (const z of [118.0, 126.0, 134.0, 142.0, 150.0]) {
      const y = yNU(NU_F - z) - 1.2 - 0.75;
      G.beam([xwN(z) + 0.6, y, z], [NU_E - 0.4, y, z], 0.45, 0.9, col.navy, PLAIN);
    }
  }
  // ---- north: brick stair towers with dark louvred caps
  for (const x0 of [356.5, 420.5]) {
    const z0 = 115.5, z1 = 123.6, yb = low(x0, z0, x0 + 7.5, z1);
    G.box(x0, x0 + 7.5, yb, 20.0, z0, z1, col.brick, BRICK, null);
    G.box(x0 - 0.1, x0 + 7.6, 20.0, 24.4, z0 - 0.1, z1 + 0.1, col.cap, CONC, col.cap, PLAIN, 0.16, 7.6);
    addC(rect(x0, z0, x0 + 7.5, z1), 24.4, yb - 1, 'northTower');
  }

  // ---- north-west corner, the Freshman Hill side: Gate 4 with its ramp to the 200 level, and Gate 5.
  // Positions from the 2026 stadium map (Gate 4 at the north end of the west stands next to the ramp, Gate 5 at the
  // tip of the north stands) and an aerial (the white hairpin ramp at x 338-345, z 152-173, a fence line ~4 m east
  // of it from the north wing to the west stands). The look follows the Knoll (Gate 2) and Reeder (Gate 3) gates on
  // the west side: dark-brown steel posts and header with the name in cream serif capitals, gold "GATE n" and
  // "NO RE-ENTRY" boards on top, folding expanded-metal leaves; the fixed runs are black iron pickets between brick
  // piers with cast-stone caps, as at the Anclien Gate (Gate 10). Both gates stand open, leaves folded back against
  // the posts. The real headers carry donor names that could not be confirmed, so they read "GATE 4" / "GATE 5".
  {
    const lo = (x0, z0, x1, z1) => hStat(x0, z0, x1, z1, 0.3).lo - 0.3;
    const hi = (x0, z0, x1, z1) => hStat(x0, z0, x1, z1, 0.3).hi;
    // one expanded-metal leaf, 5 cm thick, centred on the segment a-b
    const leaf = (ax, az, bx, bz, y0, y1) => {
      const L = Math.hypot(bx - ax, bz - az), nx = ((bz - az) / L) * 0.025, nz = (-(bx - ax) / L) * 0.025;
      const p = (x, z, s, y) => [x + nx * s, y, z + nz * s];
      G.poly([p(ax, az, 1, y0), p(bx, bz, 1, y0), p(bx, bz, 1, y1), p(ax, az, 1, y1)], [nx, 0, nz], col.leaf, MESH, L, y1 - y0, 0, [[0, 0], [1, 0], [1, 1], [0, 1]]);
      G.poly([p(bx, bz, -1, y0), p(ax, az, -1, y0), p(ax, az, -1, y1), p(bx, bz, -1, y1)], [-nx, 0, -nz], col.leaf, MESH, L, y1 - y0, 0, [[1, 0], [0, 0], [0, 1], [1, 1]]);
      G.poly([p(ax, az, 1, y1), p(bx, bz, 1, y1), p(bx, bz, -1, y1), p(ax, az, -1, y1)], UP, col.leaf, PLAIN);
      G.poly([p(ax, az, 1, y0), p(bx, bz, 1, y0), p(bx, bz, -1, y0), p(ax, az, -1, y0)], DOWN, col.leaf, PLAIN);
      G.poly([p(bx, bz, 1, y0), p(bx, bz, -1, y0), p(bx, bz, -1, y1), p(bx, bz, 1, y1)], [bx - ax, 0, bz - az], col.leaf, PLAIN);
    };
    // A gate portal across a north-south line at x = xl, public side to the west. pa / pb: the posts' [z0, z1];
    // ys: the threshold. The leaves are hinged at the posts' inner east corners and folded back to the east, in
    // stacks against both posts, or all against the south post (southOnly) where the north side must stay clear.
    const portal = (xl, pa, pb, ys, num, southOnly = false) => {
      const yH0 = ys + 2.95, yH1 = ys + 3.55, za = pa[0], zb = pb[1];
      for (const [z0, z1] of [pa, pb]) {
        G.box(xl - 0.15, xl + 0.15, lo(xl - 0.15, z0, xl + 0.15, z1), yH0, z0, z1, col.gateBr, PLAIN, null);
        addC(rect(xl - 0.15, z0, xl + 0.15, z1), yH1, ys - 1, 'gatePost', false);
      }
      G.box(xl - 0.2, xl + 0.2, yH0, yH1, za, zb, col.gateBr, PLAIN, col.gateBr, PLAIN);
      G.hrect(xl - 0.2, xl + 0.2, za, zb, yH0, false, col.gateBr, PLAIN);
      addC(rect(xl - 0.2, za, xl + 0.2, zb), yH1, yH0, 'gateHeader', false);
      G.sign([xl - 0.23, za + 0.15], [xl - 0.23, zb - 0.15], yH0 + 0.08, yH1 - 0.08, atlasUV('hdr' + num), col.gateHdr, 1, 0.3, 0);
      // light strips under the header (the gates are lit at night)
      for (const x of [xl - 0.12, xl + 0.06]) {
        G.box(x, x + 0.06, yH0 - 0.05, yH0, pa[1] + 0.2, pb[0] - 0.2, col.gateBr, PLAIN, null);
        G.hrect(x, x + 0.06, pa[1] + 0.2, pb[0] - 0.2, yH0 - 0.05, false, col.lamp, LAMP);
      }
      // gold boards standing on the header
      const L = zb - za;
      [['gate', 'n' + num], ['no', 'reentry'], ['gate', 'n' + num]].forEach(([t, b], i) => {
        const zc = za + L * (0.2 + 0.3 * i), y = yH1;
        G.box(xl - 0.02, xl + 0.02, y, y + 0.62, zc - 0.3, zc + 0.3, col.signGold, PLAIN, col.signGold, PLAIN);
        const tx = xl - 0.04, two = t === 'no';
        G.sign([tx, zc - 0.26], [tx, zc + 0.26], y + (two ? 0.4 : 0.44), y + (two ? 0.55 : 0.57), atlasUV(t), col.signGold, 2, 0, 0);
        G.sign([tx, zc - (two ? 0.28 : 0.2)], [tx, zc + (two ? 0.28 : 0.2)], y + (two ? 0.2 : 0.08), y + (two ? 0.33 : 0.41), atlasUV(b), col.signGold, 2, 0, 0);
      });
      // leaves: bi-fold pairs, folded back against the posts
      const open = pb[0] - pa[1], n = Math.max(1, Math.round(open / 2)), w = open / (2 * n), yl0 = ys + 0.04, yl1 = ys + 2.45;
      const nN = southOnly ? 0 : n, nS = southOnly ? 2 * n : n;
      for (let i = 0; i < nN; i++) { const z = pa[1] + 0.025 + i * 0.05; leaf(xl + 0.15, z, xl + 0.15 + w, z, yl0, yl1); }
      for (let i = 0; i < nS; i++) { const z = pb[0] - 0.025 - i * 0.05; leaf(xl + 0.15, z, xl + 0.15 + w, z, yl0, yl1); }
      if (nN) addC(rect(xl + 0.15, pa[1], xl + 0.15 + w, pa[1] + 0.05 * nN), yl1, ys - 1, 'gateLeaf', false);
      addC(rect(xl + 0.15, pb[0] - 0.05 * nS, xl + 0.15 + w, pb[0]), yl1, ys - 1, 'gateLeaf', false);
    };

    // -- Gate 5: the fence line from the north wing's diagonal face to the end wall of the west stands
    const XG = 348.6, zF = 173.0 + ((XG - 369.6) * 38.3) / 38.1;   // where the line meets the diagonal face
    const P5a = [160.3, 160.6], P5b = [166.7, 167.0];
    const ys5 = hi(XG - 0.15, P5a[1], XG + 0.15, P5b[0]) + 0.04;
    // a level concrete landing through the opening (the leaves swing over it)
    const xP = XG + 2.3, zS = P5b[0];
    G.box(XG - 0.15, xP, lo(XG - 0.15, P5a[1], xP, zS), ys5, P5a[1], zS, col.conc, CONC, col.concL, CONC, 0.4, 1.5);
    addC(rect(XG - 0.15, P5a[1], xP, zS), ys5, ys5 - 2, 'gate5Landing');
    // A guard rail (top and middle rail, posts) along a run of nosings [x, y] at z = zr, wherever a flank stands
    // well above the ground beside it.
    const guard = (pts, zr) => {
      for (let k = 0; k + 1 < pts.length; k++) {
        const [xa, ya] = pts[k], [xb, yb2] = pts[k + 1];
        for (const h of [0.5, 1.0]) G.beam([xa, ya + h, zr], [xb, yb2 + h, zr], 0.05, 0.05, col.iron, PLAIN);
        addC(rect(xa, zr - 0.04, xb, zr + 0.04), Math.max(ya, yb2) + 1.03, Math.min(ya, yb2) - 0.5, 'gate5Rail', false);
      }
      pts.forEach(([x, y], k) => { if (k % 3 === 0 || k === pts.length - 1) G.beam([x, y, zr], [x, y + 1.03, zr], 0.05, 0.05, col.iron, PLAIN); });
    };
    // Inside, the court falls about 6 m to the field-level corner of the north end zone, and it falls across the
    // flight too (high against the north wing, low by the west stands). The flight runs down until it meets grade,
    // with a landing after 15 risers. Where the bank stands above a tread on the north side, the tread is cut back and
    // a stepped cheek wall holds the bank, so the treads narrow as the flight descends. The flanks are solid concrete
    // down to the ground, with guard rails where they stand well above it.
    const wingZ = (x) => 173.0 + ((x - 369.6) * 38.3) / 38.1;   // the north wing's diagonal face
    // (the rails start clear of the folded leaves, which guard the first metre themselves)
    const xR = XG + 1.3, railS = [[xR, ys5], [xP, ys5]], railsN = [[]];
    if (ys5 - H(xP, P5a[1] - 0.1) > 0.4) railsN[0].push([xR, ys5], [xP, ys5]);
    let zPrev = P5a[1];                                            // the cut line only ever moves south
    for (let i = 1, x = xP; i <= 40; i++) {
      const top = ys5 - i * 0.2, x1 = x + (i === 15 ? 1.4 : 0.32);
      let zn = Math.max(zPrev, wingZ(x1) + 0.3);
      while (zn < zS - 1.2 && hStat(x, zn, x1, zn, 0.1).hi > top - 0.03) zn += 0.1;
      const g = hStat(x, zn, x1, zS, 0.25);
      if (g.lo >= top - 0.15) break;                              // this tread would sit on the ground: grade reached
      G.box(x, x1, g.lo - 0.3, top, zn, zS, col.conc, CONC, col.concL, CONC, 0.4, 1.5);
      addC(rect(x, zn, x1, zS), top, g.lo - 0.3, 'gate5Step');
      // cheek wall against the bank: 0.6 m above the tread, wide enough to cover the bank cut back since the last tread
      const zc = Math.min(zPrev, zn - 0.25), ch = hStat(x, zc, x1, zn, 0.1);
      if (ch.hi > top - 0.3) {
        const ct = Math.max(top + 0.6, ch.hi + 0.15);
        G.box(x, x1, ch.lo - 0.3, ct, zc, zn, col.conc, CONC, col.precast, CONC, 0.4, 1.5);
        addC(rect(x, zc, x1, zn), ct, ch.lo - 0.3, 'gate5Cheek', false);
      }
      zPrev = zn;
      // the rails follow the nosings (the treads' east edges); on the long landing, level from the pitch line on
      const nose = x1 - x > 0.5 ? [[x + 0.32, top], [x1, top]] : [[x1, top]];
      const runN = railsN[railsN.length - 1];
      if (ch.hi <= top - 0.3 && top - ch.lo > 0.4) runN.push(...nose); else if (runN.length) railsN.push([]);
      railS.push(...nose);
      x = x1;
    }
    guard(railS, zS - 0.05);
    for (const r of railsN) if (r.length > 2) guard(r, P5a[1] + 0.05);
    // the public approach: the ground falls about 1.5 m across the 3.9 m between the ramp and the fence, so a paved
    // flight comes down it to the landing (its treads sit on the bank)
    for (let i = 1, x = XG - 0.15; i <= 10 && x - 0.44 > 344.95; i++, x -= 0.44) {
      const top = ys5 + i * 0.21, g = hStat(x - 0.44, P5a[1], x, zS, 0.3);
      if (g.lo >= top - 0.05) break;
      G.box(x - 0.44, x, g.lo - 0.3, top, P5a[1], zS, col.conc, CONC, col.concL, CONC, 0.4, 1.5);
      addC(rect(x - 0.44, P5a[1], x, zS), top, g.lo - 0.3, 'gate5Approach');
    }
    portal(XG, P5a, P5b, ys5, 5);
    // brick piers and iron fence panels on a brick kerb; the end piers bury into the wing face and the stand wall
    const piers = [[zF - 0.3, zF + 0.3], [155.9, 156.5], [159.7, 160.3], [167.0, 167.6], [169.7, 170.3], [172.45, 173.1]];
    const panels = [[0, 1], [1, 2], [3, 4], [4, 5]];
    const ptop = panels.map(([a, b]) => {
      const z0 = piers[a][1], z1 = piers[b][0], yk = hi(XG - 0.15, z0, XG + 0.15, z1) + 0.35;
      G.box(XG - 0.15, XG + 0.15, lo(XG - 0.15, z0, XG + 0.15, z1), yk, z0, z1, col.brick, BRICK, null);
      G.box(XG - 0.18, XG + 0.18, yk, yk + 0.06, z0, z1, col.stone, STONE, col.stone, STONE);
      // iron pickets (real bars, so the fence reads see-through) through a bottom and a top rail; a little heavier
      // and wider spaced than real ones so they hold together at a distance instead of shimmering
      for (const y of [yk + 0.2, yk + 1.82]) G.box(XG - 0.025, XG + 0.025, y, y + 0.06, z0, z1, col.iron, PLAIN, col.iron, PLAIN);
      const nb = Math.round((z1 - z0) / 0.15);
      for (let k = 1; k < nb; k++) { const z = z0 + ((z1 - z0) * k) / nb; G.box(XG - 0.018, XG + 0.018, yk + 0.06, yk + 1.96, z - 0.018, z + 0.018, col.iron, PLAIN, col.iron, PLAIN); }
      addC(rect(XG - 0.18, z0, XG + 0.18, z1), yk + 1.96, yk - 2, 'gateFence', false);
      return yk + 1.96;
    });
    piers.forEach(([z0, z1], i) => {
      const yt = Math.max(...panels.map(([a, b], j) => (a === i || b === i ? ptop[j] : -Infinity)), ys5 + 2.2) + 0.3;
      G.box(XG - 0.3, XG + 0.3, lo(XG - 0.3, z0, XG + 0.3, z1), yt, z0, z1, col.brick, BRICK, null);
      G.box(XG - 0.36, XG + 0.36, yt, yt + 0.14, z0 - 0.06, z1 + 0.06, col.stone, STONE, col.stone, STONE);
      addC(rect(XG - 0.36, z0 - 0.06, XG + 0.36, z1 + 0.06), yt + 0.14, yt - 4, 'gatePier', false);
    });

    // -- Gate 4 and the white hairpin ramp: in at the bottom landing (west lane), north to the turnaround, back
    // south up the east lane to the doors in the west stands' end wall. 1:12 runs, 1.07 m parapets.
    const xw0 = 338.1, xw1 = 338.4, xd0 = 341.2, xd1 = 341.6, xe0 = 344.4, xe1 = 344.7, zW = 173.0, zL = 169.4, zN = 155.5;
    const RISE = 1.15, PAR = 1.07, cx = (xw0 + xe1) / 2, R0 = cx - xw1, R1 = cx - xw0;
    const y0 = hi(xw1, zL, xd0, zW) + 0.06, yN = y0 + RISE, yT = y0 + 2 * RISE, yb = low(337, 151, 346, 173);
    const yW = (z) => y0 + (RISE * (zL - z)) / (zL - zN), yE = (z) => yN + (RISE * (z - zN)) / (zL - zN);
    const wc = col.precast, sc = col.concL;
    // decks
    G.poly([[xw1, y0, zL], [xd0, y0, zL], [xd0, yN, zN], [xw1, yN, zN]], UP, sc, CONC, 1.2, 1.4);
    G.hrect(xw1, xd0, zL, zW, y0, true, sc, CONC, 1.2, 1.4);
    G.poly([[xd1, yN, zN], [xe0, yN, zN], [xe0, yT, zL], [xd1, yT, zL]], UP, sc, CONC, 1.2, 1.4);
    G.hrect(xd1, xe0, zL, zW, yT, true, sc, CONC, 1.2, 1.4);
    const SEG = 8, arc = (r, i) => { const a = Math.PI + (i / SEG) * Math.PI; return [cx + Math.cos(a) * r, zN + Math.sin(a) * r]; };
    const disc = [];
    for (let i = 0; i <= SEG; i++) { const [x, z] = arc(R0, i); disc.push([x, yN, z]); }
    G.poly(disc, UP, sc, CONC, 1.2, 1.4);
    // a parapet wall along z with its top following top(z); faces: out (to -x if sgn < 0), in from deck(z)
    const par = (xa, xb, za, zb, top, deck, sgn) => {
      const xo = sgn < 0 ? xa : xb, xi = sgn < 0 ? xb : xa;
      G.poly([[xo, yb, za], [xo, yb, zb], [xo, top(zb), zb], [xo, top(za), za]], [sgn, 0, 0], wc, CONC, 1.2, 2.4);
      G.poly([[xi, deck(za), za], [xi, deck(zb), zb], [xi, top(zb), zb], [xi, top(za), za]], [-sgn, 0, 0], wc, CONC, 1.2, 2.4);
      G.poly([[xa, top(za), za], [xb, top(za), za], [xb, top(zb), zb], [xa, top(zb), zb]], UP, col.whiteW, PLAIN);
      for (let z = za; z < zb - 0.01; z += 1.0) {
        const z1 = Math.min(zb, z + 1.0);
        addC(rect(xa, z, xb, z1), Math.max(top(z), top(z1)), yb, 'rampWall', false);
      }
    };
    par(xw0, xw1, zN, zL, (z) => yW(z) + PAR, yW, -1);
    par(xe0, xe1, zN, zL, (z) => yE(z) + PAR, yE, 1);
    par(xe0, xe1, zL, zW + 0.05, () => yT + PAR, () => yT, 1);
    // the divider between the lanes: its top follows the higher (east) lane
    const dTop = (z) => (z <= zL ? yE(z) : yT) + PAR;
    for (const [za, zb, dw] of [[zN, zL, yW], [zL, zW + 0.05, () => y0]]) {
      G.poly([[xd0, dw(za), za], [xd0, dw(zb), zb], [xd0, dTop(zb), zb], [xd0, dTop(za), za]], [-1, 0, 0], wc, CONC, 1.2, 2.4);
      G.poly([[xd1, dTop(za) - PAR, za], [xd1, dTop(zb) - PAR, zb], [xd1, dTop(zb), zb], [xd1, dTop(za), za]], [1, 0, 0], wc, CONC, 1.2, 2.4);
      G.poly([[xd0, dTop(za), za], [xd1, dTop(za), za], [xd1, dTop(zb), zb], [xd0, dTop(zb), zb]], UP, col.whiteW, PLAIN);
      for (let z = za; z < zb - 0.01; z += 1.0) addC(rect(xd0, z, xd1, Math.min(zb, z + 1.0)), dTop(Math.min(zb, z + 1.0)), yb, 'rampWall', false);
    }
    G.poly([[xd0, yN, zN], [xd1, yN, zN], [xd1, yN + PAR, zN], [xd0, yN + PAR, zN]], [0, 0, -1], wc, CONC, 1.2, 2.4);
    // the rounded north end
    for (let i = 0; i < SEG; i++) {
      const [ax, az] = arc(R1, i), [bx, bz] = arc(R1, i + 1), [cx0, cz0] = arc(R0, i), [dx, dz] = arc(R0, i + 1);
      const am = Math.PI + ((i + 0.5) / SEG) * Math.PI, no = [Math.cos(am), 0, Math.sin(am)], ni = [-no[0], 0, -no[2]];
      G.poly([[ax, yb, az], [bx, yb, bz], [bx, yN + PAR, bz], [ax, yN + PAR, az]], no, wc, CONC, 1.2, 2.4);
      G.poly([[cx0, yN, cz0], [dx, yN, dz], [dx, yN + PAR, dz], [cx0, yN + PAR, cz0]], ni, wc, CONC, 1.2, 2.4);
      G.poly([[ax, yN + PAR, az], [bx, yN + PAR, bz], [dx, yN + PAR, dz], [cx0, yN + PAR, cz0]], UP, col.whiteW, PLAIN);
      addC([ax, az, bx, bz, dx, dz, cx0, cz0], yN + PAR, yb, 'rampWall', false);
    }
    // the bottom landing's open west edge, under Gate 4
    G.poly([[xw1, yb, zW], [xw1, yb, zL], [xw1, y0, zL], [xw1, y0, zW]], [-1, 0, 0], wc, CONC, 1.2, 2.4);
    // walkable colliders: lanes in 1 m strips, the landings and the turnaround
    for (let z = zN; z < zL - 0.01; z += 1.0) {
      const z1 = Math.min(zL, z + 1.0);
      addC(rect(xw1, z, xd0, z1), yW((z + z1) / 2), yb, 'ramp');
      addC(rect(xd1, z, xe0, z1), yE((z + z1) / 2), yb, 'ramp');
    }
    addC(rect(xw1, zL, xd0, zW), y0, yb, 'ramp');
    addC(rect(xd1, zL, xe0, zW), yT, yb, 'ramp');
    addC(disc.flatMap((p) => [p[0], p[2]]), yN, yb, 'ramp');
    // the top doors in the end wall: black double doors in a dark-brown steel frame
    G.poly([[341.95, yT, zW - 0.03], [344.05, yT, zW - 0.03], [344.05, yT + 2.4, zW - 0.03], [341.95, yT + 2.4, zW - 0.03]], [0, 0, -1], col.dark, PLAIN);
    G.box(341.83, 341.95, yT, yT + 2.52, zW - 0.1, zW, col.gateBr, PLAIN, null);
    G.box(344.05, 344.17, yT, yT + 2.52, zW - 0.1, zW, col.gateBr, PLAIN, null);
    G.box(341.83, 344.17, yT + 2.4, yT + 2.52, zW - 0.1, zW, col.gateBr, PLAIN, col.gateBr, PLAIN);
    G.box(342.6, 343.4, yT + 2.62, yT + 2.72, zW - 0.12, zW, col.gateBr, PLAIN, null);
    G.hrect(342.6, 343.4, zW - 0.12, zW, yT + 2.62, false, col.lamp, LAMP);
    // The walk outside Gate 4 lies 0.2-0.5 m below the landing, so a 1:20 concrete apron brings it up flush. Its west
    // end runs into the foot of the hill, where the rising ground covers it.
    {
      const xa = 333.0, za = zL + 0.3, zb = zW - 0.45, ya = y0 - (xw1 - xa) / 20;
      G.poly([[xa, ya, za], [xa, ya, zb], [xw1, y0, zb], [xw1, y0, za]], UP, sc, CONC, 1.2, 1.4);
      G.poly([[xa, yb, za], [xw1, yb, za], [xw1, y0, za], [xa, ya, za]], [0, 0, -1], wc, CONC, 1.2, 2.4);
      G.poly([[xa, yb, zb], [xw1, yb, zb], [xw1, y0, zb], [xa, ya, zb]], [0, 0, 1], wc, CONC, 1.2, 2.4);
      for (let x = xa; x < xw1 - 0.01; x += 0.5) {
        const x1 = Math.min(xw1, x + 0.5);
        addC(rect(x, za, x1, zb), ya + (x1 - xa) / 20, yb, 'gate4Apron');
      }
    }
    // Gate 4 across the landing's open west edge
    portal((xw0 + xw1) / 2, [zL, zL + 0.3], [zW - 0.45, zW + 0.05], y0, 4, true);
  }

  // ---- east: lower bowl (gold chairbacks between the 25-yard lines) with field-level tunnels
  const EL = { axis: 1, sgn: 1, at: (s, u) => [XE + s, u], u0: 181.0, u1: 301.6, aisle: 10.8, id: 'east' };
  {
    const y0 = fitY0(EL.at, 1.0, 0.7, 23, -3.9, 5.7, EL.u0, EL.u1);
    Object.assign(EL, rows(1.0, 0.7, 23, y0, 5.7));
    EL.zones = [[-Infinity, FZ - 32.0, 0], [FZ - 32.0, FZ + 32.0, 1], [FZ + 32.0, Infinity, 0]];
    EL.pits = [FZ - 24.0, FZ, FZ + 24.0].map((u) => ({ u, w: 2.4, k0: 1, k1: 8 }));
    EL.caps = [true, true];
    const c0 = Math.min(capLow(EL.at, 17.1, EL.u0), capLow(EL.at, 17.1, EL.u1));
    EL.capBot = () => c0;
    stand(EL);
    fieldWall(EL, [212.5, 265.2]);
  }
  // ---- east: club band, Ring of Honor fascia, concourse mass on Techwood, walkway, the 1962 upper deck
  const eLow = low(464, 168, 489, 303);
  {
    const z0 = 181.0, z1 = 301.6;
    boxC(465.1, 466.1, eLow, 5.7, z0, z1, col.conc, CONC, 'eastAisle');
    const wall = (x, y0, y1, c, k, a = 0, b = 0, d = 0) => G.wall(x, z1, x, z0, y0, y1, c, k, a, b, d);
    wall(466.1, 5.7, 6.1, col.whiteW, PLAIN);
    wall(466.1, 6.1, 9.9, col.glass, GLASS, 1.6, 1.9, 3);
    wall(466.1, 9.9, 10.3, col.whiteW, PLAIN);
    wall(466.1, 10.3, 11.8, col.signNavy, ROH);
    wall(466.1, 11.8, 13.2, col.whiteW, STONE);
    G.wall(466.35, z0, 466.35, z1, 8.5, 11.4, col.concD, CONC, 3, 3);   // the club's back, seen from the concourse
    G.hrect(466.1, 466.35, z0, z1, 13.2, true, col.whiteW, PLAIN);
    G.wall(466.35, z0, 466.35, z1, 12.2, 13.2, col.whiteW, PLAIN);
    addC(rect(466.1, z0, 466.35, z1), 13.2, 12.0, 'eastParapet', false);
    // concourse mass and its west face (the NE corner) under the deck
    const zm0 = 169.2;
    // the box stops behind the window recesses of the Techwood wall (x 484.25 .. 484.6); the slot is closed on top
    // and at both ends
    G.box(466.5, 484.2, eLow, 8.5, zm0, z1, col.brick, BRICK, col.concL, CONC);
    G.hrect(484.2, 484.6, zm0, z1, 8.5, true, col.concL, CONC);
    G.wall(484.2, zm0, 484.6, zm0, eLow, 8.5, col.brick, BRICK);
    G.wall(484.6, z1, 484.2, z1, eLow, 8.5, col.brick, BRICK);
    G.wall(466.1, z0, 466.1, zm0, eLow, 11.2, col.brick, BRICK);
    addC(rect(466.1, zm0, 484.6, z1), 8.5, eLow - 1, 'eastConcourse');
    // cantilevered walkway with its white cage over Techwood
    G.box(484.6, 488.2, 8.1, 8.5, zm0, z1, col.whiteW, PLAIN, col.concL, CONC);
    G.hrect(484.6, 488.2, zm0, z1, 8.1, false, col.white, PLAIN);
    G.wall(488.2, zm0, 488.2, z1, 8.5, 11.3, col.white, RAIL);
    G.wall(488.0, z1, 488.0, zm0, 8.5, 11.3, col.white, RAIL);
    G.box(484.6, 488.3, 11.3, 11.45, zm0, z1, col.whiteW, PLAIN, col.whiteW, PLAIN);
    for (let z = zm0 + 0.2; z < z1; z += 3.0) G.box(487.95, 488.25, 8.5, 11.3, z, z + 0.15, col.whiteW, PLAIN, null);
    addC(rect(484.6, zm0, 488.2, z1), 8.5, 8.1, 'eastWalkway');
    addC(rect(488.0, zm0, 488.3, z1), 11.3, 8.5, 'eastCage', false);
  }
  const EU = { axis: 1, sgn: 1, at: (s, u) => [466.1 + s, u], u0: 169.2, u1: 301.6, aisle: 12.0, id: 'eastUpper' };
  {
    Object.assign(EU, rows(0.9, 0.607, 29, 12.2, 23.0));
    const yE = (s) => 12.2 + (10.8 * Math.max(0, s - 0.9)) / (0.607 * 29) - 1.0;
    EU.boxes = [180, 202, 224, 246, 268, 290].map((u) => ({ u, w: 3.0, k0: 10, k1: 14 }));
    EU.caps = [true, true];
    EU.capBot = yE;
    EU.capC = col.white;
    EU.under = yE;
    EU.phase = 466.1 + 0.9;
    EU.colBot = (s) => yE(s) - 0.2;
    EU.back = { y0: yE(18.5), top: 24.1, c: col.whiteW, k: PLAIN };
    stand(EU);
    // white steel under the deck: rakers, columns from the walkway level and braces
    for (let z = 172.0; z <= 300; z += 8.0) {
      G.beam([466.4, yE(0.3) - 0.35, z], [484.4, yE(18.3) - 0.35, z], 0.35, 0.7, col.whiteW, PLAIN);
      G.beam([476.0, 8.5, z], [476.0, yE(9.9) - 0.6, z], 0.4, 0.4, col.whiteW, PLAIN);
      G.beam([484.0, 8.5, z], [484.0, yE(17.9) - 0.6, z], 0.4, 0.4, col.whiteW, PLAIN);
      G.beam([476.0, 9.2, z], [484.0, yE(17.9) - 1.4, z], 0.25, 0.25, col.whiteW, PLAIN);
      addC(rect(475.7, z - 0.25, 476.3, z + 0.25), yE(9.9), 8.4, 'eastSteel', false);
    }
  }
  // ---- east: brick base on Techwood with white pilasters and tall recessed windows
  {
    const z0 = 169.2, z1 = 301.6, bay = (z1 - z0) / 18, wins = [];
    for (let i = 0; i < 18; i++) {
      const zc = z0 + (i + 0.5) * bay, g = H(487, zc);
      if (i % 6 === 2) continue;   // service bays stay solid
      wins.push({ t0: zc - z0 - 1.25, t1: zc - z0 + 1.25, y0: Math.max(g + 1.0, eLow + 1), y1: 7.2 });
    }
    punch(G, [484.6, z0], [484.6, z1], [1, 0], eLow, 8.1, wins, { wc: col.brick, wk: BRICK, depth: 0.35, rc: col.concL, rk: PLAIN, gc: col.glass, ga: 1.25, gb: 2.2, gd: 3 });
    for (let i = 0; i <= 18; i++) {
      const z = z0 + i * bay;
      G.box(484.6, 485.0, eLow, 8.1, z - 0.32, z + 0.32, col.whiteW, PLAIN, null);
    }
    G.box(484.6, 485.05, 7.5, 8.1, z0, z1, col.whiteW, PLAIN, null);
  }
  // ---- east: the banded ramp up from North Avenue to the concourse, with the arched gate
  {
    const x0 = 477.5, x1 = 483.5, zS = 340.0, zT = 303.5, yS = 5.2, yT = 8.5, rb = low(476, 300, 485, 341);
    const yR = (z) => yS + ((yT - yS) * (zS - z)) / (zS - zT);
    G.poly([[x0, yS, zS], [x1, yS, zS], [x1, yT, zT], [x0, yT, zT]], UP, col.concL, CONC, 1.5, 3);
    G.box(x0, x1, rb, yT, 301.6, zT, col.block, BRICK, col.concL, CONC, 2);
    for (const [x, nx] of [[x0, -1], [x1, 1]]) {
      const xo = x + nx * 0.3;
      G.poly([[xo, rb, zS], [xo, rb, zT], [xo, yT + 1.1, zT], [xo, yS + 1.1, zS]], [nx, 0, 0], col.block, BRICK, 2);
      G.poly([[x, yS + 1.1, zS], [x, yT + 1.1, zT], [xo, yT + 1.1, zT], [xo, yS + 1.1, zS]], UP, col.stone, PLAIN);
      G.poly([[x, yS, zS], [x, yT, zT], [x, yT + 1.1, zT], [x, yS + 1.1, zS]], [-nx, 0, 0], col.block, PLAIN);
      for (let z = zT; z < zS; z += 1.0) addC(rect(Math.min(x, xo), z, Math.max(x, xo), z + 1.0), yR(z) + 1.1, rb, 'rampWall', false);
    }
    G.wall(x1 + 0.3, zS, x0 - 0.3, zS, rb, yS, col.block, BRICK, 2);
    for (let z = zT; z < zS; z += 1.0) addC(rect(x0, z, x1, z + 1.0), yR(z), rb - 1, 'ramp');
    addC(rect(x0, 301.6, x1, zT), yT, rb - 1, 'ramp');
    // arched gate in the Techwood wall near the stands: dark opening, stone jambs and a ten-segment arch ring
    const zc = 307.5, w = 1.6, ys = H(484.2, zc), yA = ys + 3.0, xg = x1 + 0.32;
    const arch = [[xg, ys, zc + w], [xg, ys, zc - w]];
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; arch.push([xg, yA + Math.sin(a) * w, zc - Math.cos(a) * w]); }
    G.poly([[xg, ys, zc - w], [xg, ys, zc + w], [xg, yA, zc + w], [xg, yA, zc - w]], [1, 0, 0], col.dark, PLAIN);
    for (let i = 0; i < 10; i++) {
      const a0 = (i / 10) * Math.PI, a1 = ((i + 1) / 10) * Math.PI, r0 = w, r1 = w + 0.45;
      const p = (a, r) => [xg + 0.01, yA + Math.sin(a) * r, zc - Math.cos(a) * r];
      G.poly([p(a0, r0), p(a1, r0), p(a1, r1), p(a0, r1)], [1, 0, 0], col.dark, PLAIN);
      const q = (a, r, dx) => [xg + dx, yA + Math.sin(a) * r, zc - Math.cos(a) * r];
      G.poly([q(a0, r1, 0.2), q(a1, r1, 0.2), q(a1, r1 + 0.4, 0.2), q(a0, r1 + 0.4, 0.2)], [1, 0, 0], col.stone, PLAIN);
      G.poly([q(a0, r1, 0.0), q(a1, r1, 0.0), q(a1, r1, 0.2), q(a0, r1, 0.2)], [0, -1, 0], col.stone, PLAIN);
    }
    G.box(xg, xg + 0.2, ys, yA, zc - w - 0.85, zc - w - 0.45, col.stone, PLAIN, null);
    G.box(xg, xg + 0.2, ys, yA, zc + w + 0.45, zc + w + 0.85, col.stone, PLAIN, null);
    G.poly([[xg + 0.005, ys, zc - w - 0.45], [xg + 0.005, ys, zc - w], [xg + 0.005, yA, zc - w], [xg + 0.005, yA, zc - w - 0.45]], [1, 0, 0], col.dark, PLAIN);
    G.poly([[xg + 0.005, ys, zc + w], [xg + 0.005, ys, zc + w + 0.45], [xg + 0.005, yA, zc + w + 0.45], [xg + 0.005, yA, zc + w]], [1, 0, 0], col.dark, PLAIN);
  }

  // ---- south: aluminium bleachers in front of Wardlaw, and the concourse behind them
  const SO = { axis: 0, sgn: 1, at: (s, u) => [u, ZS + s], u0: 382.8, u1: XE, aisle: 9.6, id: 'south' };
  {
    const y0 = fitY0(SO.at, 1.0, 0.7, 23, -3.9, 5.2, SO.u0, SO.u1);
    Object.assign(SO, rows(1.0, 0.7, 23, y0, 5.2));
    SO.caps = [true, true];
    const c0 = Math.min(capLow(SO.at, 17.1, SO.u0), capLow(SO.at, 17.1, SO.u1));
    SO.capBot = () => c0;
    SO.capC = col.concD;
    stand(SO);
    fieldWall(SO, [401.0, 427.0]);
    const sLow = low(378, 314, 453, 319);
    boxC(379.8, 452.0, sLow, 5.2, ZS + 17.1, 318.45, col.conc, CONC, 'southConcourse');
    G.box(379.8, 452.0, 5.2, 6.25, 318.3, 318.45, col.white, RAIL, null);
  }

  // ---------------------------------------------------------------- Wardlaw Center and the videoboard
  {
    const wl = low(371, 318, 461, 346);
    // The OSM "D" split at x 388: a taller brick block at the west end (D06, D07), the banded main block east of it.
    const XB = 388.0, ZB2 = 340.8, YB = 20.5;
    const block = [379.8, 318.45, XB, 318.45, XB, ZB2, 385.4, 340.1, 371.3, 334.3];
    const main = [XB, 318.45, 452, 318.45, 460.3, 334.8, 445.5, 340.7, 439.8, 342.1, 432.1, 343.9, 417.7, 345, 405.7, 344.5, 393.2, 342.2, XB, ZB2];
    // field face, in bands above the concourse: back-lit name band, LED ribbon, two glass storeys split by a white
    // band level with the board's champions strip (D07), parapet
    const fw = (y0, y1, c, k, a = 0, b = 0, d = 0) => G.wall(XB, 318.45, 452.0, 318.45, y0, y1, c, k, a, b, d);
    fw(wl, 5.2, col.conc, CONC, 3, 3);
    fw(5.2, 8.2, col.whiteW, STONE);
    fw(8.2, 9.0, col.white, LED);
    fw(9.0, 9.4, col.whiteW, STONE);
    fw(9.4, 12.0, col.glass, GLASS, 1.5, 2.6, 3);
    fw(12.0, 13.0, col.whiteW, STONE);
    fw(13.0, 15.0, col.glass, GLASS, 1.5, 2.0, 3);
    fw(15.0, WROOF, col.whiteW, STONE);
    G.sign([431.0, 318.41], [397.0, 318.41], 6.15, 7.25, atlasUV('git'), col.whiteW, 1, 0.3, 0.55);
    // the brick block stands on a grey precast base with a railed terrace toward the field (D06)
    G.wall(379.8, 318.45, XB, 318.45, wl, 11.0, col.precast, CONC, 3.6, 2.4);
    G.wall(379.8, 318.45, XB, 318.45, 11.0, YB, col.brick, BRICK);
    G.box(379.8, XB, 10.75, 11.0, 317.2, 318.45, col.concL, PLAIN, col.concL, PLAIN);
    G.wall(379.8, 317.2, XB, 317.2, 11.0, 12.05, col.navy, RAIL);
    G.wall(XB, 318.45, XB, ZB2, WROOF, YB, col.brick, BRICK);
    // North Avenue front: banded brick and cast stone, curved, cut open over the entrance recess
    const front = [[452, 318.45], [460.3, 334.8], [445.5, 340.7], [439.8, 342.1], [432.1, 343.9], [421.4, 344.72], [417.7, 345], [410.6, 344.7], [405.7, 344.5], [393.2, 342.2], [XB, ZB2]];
    for (let i = 0; i + 1 < front.length; i++) {
      const [ax, az] = front[i], [bx, bz] = front[i + 1];
      if (ax === 421.4 || ax === 417.7) {
        G.wall(ax, az, bx, bz, wl, 5.0, col.brick, BRICK, 1);
        G.wall(ax, az, bx, bz, 7.9, WROOF, col.brick, BRICK, 1);
      } else G.wall(ax, az, bx, bz, wl, WROOF, col.brick, BRICK, 1);
    }
    for (const [ax, az, bx, bz] of [[XB, ZB2, 385.4, 340.1], [385.4, 340.1, 371.3, 334.3]]) G.wall(ax, az, bx, bz, wl, YB, col.brick, BRICK);
    G.wall(371.3, 334.3, 379.8, 318.45, wl, 11.0, col.precast, CONC, 3.6, 2.4);
    G.wall(371.3, 334.3, 379.8, 318.45, 11.0, YB, col.brick, BRICK);
    G.hpoly(block, YB, col.roof, CONC);
    G.hpoly(main, WROOF - 0.02, col.roof, CONC);
    addC(main, WROOF, wl - 1, 'wardlaw');
    addC(block, YB, wl - 1, 'wardlaw');
    // the brick box over the centre; "TECH" on the brick panel under the arrow (the arrow is painted)
    G.box(412.0, 420.0, WROOF - 0.5, 17.2, 336.5, 344.2, col.brick, BRICK, col.roof, CONC);
    G.box(411.9, 420.1, 17.2, 17.45, 336.4, 344.3, col.stoneL, PLAIN, col.stoneL, PLAIN);
    addC(rect(412.0, 336.5, 420.0, 344.2), 17.45, WROOF - 1, 'wardlawBox');
    G.sign([414.25, 345.05], [417.75, 345.05], 10.03, 10.78, atlasUV('tech'), col.brick, 3, 0.0, 0.0);
    // the entrance: dark glass doors 2.2 m back in a brick-lined recess, the stone lintel with the engraved name
    const PLZ = Math.max(2.5, hStat(404, 350, 428, 356).hi + 0.05), zr = 342.5;
    G.wall(421.4, zr, 410.6, zr, 5.0, 7.9, col.glass, GLASS, 1.35, 2.9, 2);
    G.wall(410.6, zr, 410.6, 344.7, 5.0, 7.9, col.brick, BRICK);
    G.wall(421.4, 344.72, 421.4, zr, 5.0, 7.9, col.brick, BRICK);
    G.hrect(410.6, 421.4, zr, 344.75, 7.9, false, col.concD, PLAIN);
    G.box(409.6, 422.4, 7.9, 8.55, 344.55, 345.15, col.stoneL, PLAIN, col.stoneL, PLAIN);
    G.hrect(409.6, 422.4, 344.55, 345.15, 7.9, false, col.concD, PLAIN);
    G.sign([410.2, 345.17], [421.8, 345.17], 8.0, 8.45, atlasUV('wardlaw'), col.stoneL, 2, 0.0, 0.0);
    G.hrect(409.0, 423.0, zr, 346.4, 5.0, true, col.concL, CONC, 0.4, 3);
    addC(rect(409.0, 344.6, 423.0, 346.4), 5.0, PLZ - 1, 'wardlawLanding');
    // twelve steps down to the sidewalk
    const nS = 12, rise = (5.0 - PLZ) / nS, run = 0.33, sx0 = 409.0, sx1 = 423.0;
    for (let i = 0; i < nS - 1; i++) {
      const yt = 5.0 - (i + 1) * rise, z0 = 346.4 + i * run, z1 = z0 + run;
      G.hrect(sx0, sx1, z0, z1, yt, true, col.concL, CONC, 0.33, 3);
      G.wall(sx1, z0, sx0, z0, yt, yt + rise, col.conc, PLAIN);
      // collider: an even staircase three times finer than the steps, so it can be walked
      for (let j = 0, dy = (nS * rise) / (3 * (nS - 1) + 1); j < 3; j++) addC(rect(sx0, z0 + (j * run) / 3, sx1, z0 + ((j + 1) * run) / 3), 5.0 - (3 * i + j + 1) * dy, PLZ - 1, 'wardlawStep');
    }
    const zP = 346.4 + (nS - 1) * run;
    G.wall(sx1, zP, sx0, zP, PLZ - 0.3, PLZ + rise, col.conc, PLAIN);
    // brick piers with sloped stone tops beside the landing, then concrete parapets falling with the stair
    const pl = low(404, 349, 428, 356), zc = 346.6, yc = 5.0 - ((zc - 346.4) * (5.0 - PLZ)) / (zP - 346.4) + 0.9;
    for (const [x0, x1, xa, xb] of [[407.2, 409.0, 408.4, 409.0], [423.0, 424.8, 423.0, 423.6]]) {
      G.box(x0, x1, pl, 6.0, 344.7, zc, col.brick, BRICK, null);
      G.poly([[x0, 6.0, zc], [x1, 6.0, zc], [x1, 7.0, 344.7], [x0, 7.0, 344.7]], [0, 1, 1], col.stone, PLAIN);
      for (const [x, nx] of [[x0, -1], [x1, 1]]) G.poly([[x, 6.0, zc], [x, 7.0, 344.7], [x, 6.0, 344.7]], [nx, 0, 0], col.stone, PLAIN);
      addC(rect(x0, 344.7, x1, zc), 7.0, pl - 1, 'wardlawCheek', false);
      for (const [x, nx] of [[xa, -1], [xb, 1]]) G.poly([[x, pl, zc], [x, pl, zP], [x, PLZ + 0.9, zP], [x, yc, zc]], [nx, 0, 0], col.concL, CONC, 3, 3);
      G.poly([[xa, yc, zc], [xb, yc, zc], [xb, PLZ + 0.9, zP], [xa, PLZ + 0.9, zP]], [0, 1, 0.5], col.stone, PLAIN);
      G.poly([[xa, pl, zP], [xb, pl, zP], [xb, PLZ + 0.9, zP], [xa, PLZ + 0.9, zP]], [0, 0, 1], col.concL, PLAIN);
      addC(rect(xa, zc, xb, zP), yc, pl - 1, 'wardlawCheek', false);
    }
    // a short apron at the foot of the stair and the two bronze lantern posts
    G.box(404.5, 427.5, pl, PLZ, zP, 362.0, col.conc, CONC, col.conc, CONC, 0.6, 1.5);
    addC(rect(404.5, zP, 427.5, 362.0), PLZ, pl - 1, 'wardlawApron');
    for (const x of [405.8, 426.2]) {
      const z = zP + 0.6;
      G.cyl(x, z, 0.1, PLZ, PLZ + 3.9, 8, col.bronze, PLAIN);
      G.box(x - 0.28, x + 0.28, PLZ + 3.9, PLZ + 4.7, z - 0.28, z + 0.28, col.lamp, LAMP, null);
      G.box(x - 0.36, x + 0.36, PLZ + 4.7, PLZ + 4.85, z - 0.36, z + 0.36, col.bronze, PLAIN, col.bronze, PLAIN);
      addC(rect(x - 0.15, z - 0.15, x + 0.15, z + 0.15), PLZ + 4.8, PLZ - 1, 'lantern', false);
    }
    // videoboard: dark frame on the roof edge with the champions band, the screen, the header and a navy TECH sign;
    // wings with WELCOME TO BOBBY DODD STADIUM (east) and AT HYUNDAI FIELD (west; Grant Field until 2023) under GT-pattern panels
    const bz = 318.0;
    G.box(404.85, 423.15, 12.0, 27.6, bz, 320.5, col.frame, PLAIN, col.frame, PLAIN);
    G.sign([423.15, bz - 0.02], [404.85, bz - 0.02], 12.05, 13.0, atlasUV('champs'), col.frame, 0, 0.6, 0.0);
    G.vquad([422.85, bz - 0.04], [405.15, bz - 0.04], 13.1, 25.2, col.frame, SCREEN, 0, 17.7, 12.1, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    G.sign([423.15, bz - 0.02], [404.85, bz - 0.02], 25.3, 27.5, atlasUV('header'), col.signNavy, 1, 0.7, 0.1);
    G.box(408.5, 419.5, 27.6, 30.2, 318.6, 319.8, col.signNavy, PLAIN, col.frame, PLAIN);
    G.sign([419.4, 318.58], [408.6, 318.58], 27.75, 30.05, atlasUV('tech'), col.signNavy, 1, 0.8, 0.12);
    for (const [xa, xb, key] of [[423.15, 449.0, 'welcome'], [388.3, 404.85, 'grant']]) {
      G.box(xa, xb, WROOF, 22.4, 318.2, 320.0, col.frame, PLAIN, col.frame, PLAIN);
      const tw = xb - xa - 0.6;   // the atlas rows have this aspect, so the text fills the wing (D07)
      G.sign([(xa + xb + tw) / 2, 318.18], [(xa + xb - tw) / 2, 318.18], 15.6, 17.4, atlasUV(key), col.whiteW, 2, 0.0, 0.4);   // light band, dark letters (D02, D06, D07)
      G.vquad([xb - 0.2, 318.17], [xa + 0.2, 318.17], 17.6, 22.2, col.frame, SCREEN, 1, xb - xa - 0.4, 4.6, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
    addC(rect(388.3, 318.0, 449.0, 320.5), 27.6, WROOF - 0.5, 'board', false);
  }

  // ---------------------------------------------------------------- Fanning Center (2026), north-east corner
  {
    const fl = low(436, 104, 488, 166);
    const gAt = (x, z) => H(x, z);
    // main block on Techwood: two tiers of tall windows in cast-stone surrounds; dining overlook toward the field
    {
      const z0 = 121.0, z1 = 165.0, nb = 7, bay = (z1 - z0) / nb, wins = [];
      for (let i = 0; i < nb; i++) {
        const t = (i + 0.5) * bay;
        wins.push({ t0: t - 1.3, t1: t + 1.3, y0: gAt(486, z0 + t) + 0.9, y1: 6.8 });
        wins.push({ t0: t - 1.3, t1: t + 1.3, y0: 8.6, y1: 14.6 });
      }
      punchTiers(G, [484.0, z0], [484.0, z1], [1, 0], fl, 15.9, wins, { wc: col.fbrick, wk: BRICK, depth: 0.4, rc: col.fstone, rk: PLAIN, gc: col.glass, ga: 1.3, gb: 3.0, gd: 2, sur: 0.3, sc: col.fstone });
      G.box(443.6, 484.4, 15.9, 16.8, z0 - 0.4, z1 + 0.4, col.fstone, STONE, col.roof, CONC);
      G.wall(444.0, z1, 444.0, z0, fl, 15.9, col.fbrick, BRICK);
      G.wall(484.0, z1, 444.0, z1, fl, 11.4, col.fbrick, BRICK);
      G.wall(484.0, z1, 444.0, z1, 11.4, 15.4, col.glass, GLASS, 1.8, 4.0, 1);
      G.wall(484.0, z1, 444.0, z1, 15.4, 15.9, col.fstone, STONE);
      G.wall(444.0, z0, 484.0, z0, 12.4, 15.9, col.fbrick, BRICK);
      addC(rect(443.6, z0, 484.4, z1), 16.8, fl - 1, 'fanning');
      // brick parapet bay over the last bays at the south end, carrying the white GT letters (gt_signs.js)
      G.box(483.6, 484.4, 16.8, 20.2, 154.0, 165.0, col.fbrick, BRICK, col.fstone, STONE);
      addC(rect(483.6, 154.0, 484.4, 165.0), 20.2, 16.8, 'fanningBay');
      for (let i = 1; i < nb; i++) for (const y of [5.6, 13.2]) {
        const z = z0 + i * bay;
        G.box(484.0, 484.25, y, y + 0.35, z - 0.12, z + 0.12, col.lamp, LAMP, null);
      }
    }
    // north wing on Bobby Dodd Way and the glass lobby at its west end
    {
      const x0 = 444.0, x1 = 465.0, z0 = 106.0, z1 = 121.0, nb = 4, bay = (x1 - x0) / nb, wins = [];
      for (let i = 0; i < nb; i++) { const t = (i + 0.5) * bay; wins.push({ t0: t - 1.2, t1: t + 1.2, y0: gAt(x0 + t, 104) + 0.8, y1: 10.6 }); }
      punchTiers(G, [x0, z0], [x1, z0], [0, -1], fl, 11.6, wins, { wc: col.fbrick, wk: BRICK, depth: 0.4, rc: col.fstone, rk: PLAIN, gc: col.glass, ga: 1.2, gb: 2.6, gd: 2, sur: 0.28, sc: col.fstone });
      G.box(x0 - 0.3, x1, 11.6, 12.4, z0 - 0.3, z1, col.fstone, STONE, col.roof, CONC);
      addC(rect(x0, z0, x1, z1), 12.4, fl - 1, 'fanningWing');
      for (let i = 1; i < nb; i++) G.box(x0 + i * bay - 0.12, x0 + i * bay + 0.12, 6.0, 6.35, z0 - 0.25, z0, col.lamp, LAMP, null);
      // lobby: glass with vertical fins
      const lx0 = 437.5, lz0 = 107.5;
      G.wall(lx0, lz0, x0, lz0, fl, 12.4, col.glass, GLASS, 1.2, 4.2, 2);
      G.wall(lx0, z1, lx0, lz0, fl, 12.4, col.glass, GLASS, 1.2, 4.2, 2);
      G.hrect(lx0, x0, lz0, z1, 12.4, true, col.roof, CONC);
      G.box(lx0 - 0.4, x0, 12.4, 12.9, lz0 - 0.4, z1, col.fstone, STONE, col.roof, CONC);
      for (let x = lx0 + 0.6; x < x0; x += 1.2) G.box(x - 0.05, x + 0.05, fl, 12.4, lz0 - 0.45, lz0, col.fframe, PLAIN, null);
      addC(rect(lx0, lz0, x0, z1), 12.9, fl - 1, 'fanningLobby');
    }
    // the corner (F01): a two-storey brick base with tall windows; above it the glass lantern with GEORGIA TECH,
    // a brick tower on its Techwood side and a brick core behind, all under the deep timber-soffit roof
    {
      const x0 = 465.0, x1 = 484.5, z0 = 105.5, z1 = 121.0, yb = 11.6;
      const winsN = [], winsE = [];
      for (let i = 0; i < 4; i++) { const t = (i + 0.5) * ((x1 - x0) / 4); winsN.push({ t0: t - 1.3, t1: t + 1.3, y0: gAt(x0 + t, 103.5) + 0.8, y1: 10.4 }); }
      for (let i = 0; i < 3; i++) { const t = (i + 0.5) * ((z1 - z0) / 3); winsE.push({ t0: t - 1.3, t1: t + 1.3, y0: gAt(486.5, z0 + t) + 0.8, y1: 10.4 }); }
      const o = { wc: col.fbrick, wk: BRICK, depth: 0.45, rc: col.fstone, rk: PLAIN, gc: col.glass, ga: 1.3, gb: 2.9, gd: 2, sur: 0.3, sc: col.fstone };
      punchTiers(G, [x0, z0], [x1, z0], [0, -1], fl, yb, winsN, o);
      punchTiers(G, [x1, z0], [x1, z1], [1, 0], fl, yb, winsE, o);
      G.box(x0, x1 + 0.3, yb, 12.4, z0 - 0.3, z1, col.fstone, STONE, col.roof, CONC);
      addC(rect(x0, z0, x1, z1), 12.4, fl - 1, 'fanningCorner');
      // glass lantern on the corner (F01): glass to the north (GEORGIA TECH) and east, closed to the south by the tower
      // and the core
      const ly1 = 21.2, lx0 = 467.0, lx1 = 482.8, lz0 = 107.0, lz1 = 117.5;
      G.wall(lx0, lz0, lx1, lz0, 12.4, ly1, col.glass, GLASS, 1.05, 4.4, 1);
      G.wall(lx1, lz0, lx1, lz1, 12.4, ly1, col.glass, GLASS, 1.05, 4.4, 1);
      G.wall(lx0, lz1, lx0, lz0, 12.4, ly1, col.glass, GLASS, 1.05, 4.4, 1);
      G.sign([481.8, lz0 - 0.05], [468.0, lz0 - 0.05], 19.4, 20.95, atlasUV('gt'), col.glass, 0, 0.9, 0.0);
      addC(rect(lx0, lz0, lx1, lz1), ly1, 12.0, 'fanningLantern');
      // brick tower south of it on Techwood, one tall window over the main block's roof; the box stops behind the
      // window recess
      G.box(474.5, 483.5, 12.4, ly1, lz1, 131.0, col.fbrick, BRICK, null);
      G.wall(484.0, lz1, 484.0, 121.0, 12.4, ly1, col.fbrick, BRICK);
      punchTiers(G, [484.0, 121.0], [484.0, 131.0], [1, 0], 16.8, ly1, [{ t0: 2.05, t1: 4.45, y0: 17.4, y1: 20.4 }], o);
      G.wall(483.5, lz1, 484.0, lz1, 12.4, ly1, col.fbrick, BRICK);
      G.wall(484.0, 131.0, 483.5, 131.0, 16.8, ly1, col.fbrick, BRICK);
      addC(rect(474.5, lz1, 484.0, 131.0), ly1, 12.0, 'fanningTower');
      G.box(466.0, 474.5, fl, ly1, lz1, 127.0, col.fbrick, BRICK, null);
      addC(rect(466.0, lz1, 474.5, 127.0), ly1, fl - 1, 'fanningCore');
      // overhang: timber soffit underneath, cast-stone fascia, light roof on top
      G.box(462.5, 487.0, ly1, 22.1, 103.0, 131.5, col.stoneL, STONE, col.roof, CONC);
      G.hrect(462.5, 487.0, 103.0, 131.5, ly1, false, col.soffit, PLAIN);
      addC(rect(462.5, 103.0, 487.0, 131.5), 22.1, ly1 - 0.3, 'fanningRoof');
    }
    // the corner forecourt (F01): light concrete slabs in a grid of red brick bands, laid on the ground (data.js
    // grades it to one plane, so every cell sits the same 6 cm over it)
    const cuts = (a, b) => { const e = []; for (let v = a; v < b - 0.1; v += 3.2) e.push([v, Math.min(v + 0.4, b), 1], [v + 0.4, Math.min(v + 3.2, b), 0]); return e.filter((c) => c[1] > c[0] + 0.05); };
    for (const [x0, x1, bx] of cuts(456.0, 484.5)) for (const [z0, z1, bz] of cuts(87.0, 106.0)) {
      const h = [H(x0, z0), H(x1, z0), H(x1, z1), H(x0, z1)], up = 0.06;
      G.poly([[x0, h[0] + up, z0], [x1, h[1] + up, z0], [x1, h[2] + up, z1], [x0, h[3] + up, z1]], UP, bx || bz ? col.brickD : col.concL, bx || bz ? PLAIN : CONC, 100, 100);
    }
  }

  // ---------------------------------------------------------------- lights
  // White lattice frames on the west and east rims with LED banks facing the field; tall poles at the NW, SW and SE
  // corners (the SE pole stands in the gap east of Wardlaw, its bank level with the board's top: D02, D07, D21).
  const lattice = (cx, cz, fx, fz, y0, y1, yb) => {
    const rx = -fz, rz = fx, w = 4.6, d = 0.6;   // the back posts stand on the deck backs (D02)
    const p = (a, b, y) => [cx + rx * a - fx * b, y, cz + rz * a - fz * b];
    const W = col.whiteW;
    for (const a of [-w, w]) for (const b of [0, d]) G.beam(p(a, b, y0), p(a, b, y1), 0.24, 0.24, W, PLAIN);
    const ym = (y0 + y1) / 2;
    for (const y of [y0 + 0.2, ym, y1]) for (const b of [0, d]) G.beam(p(-w, b, y), p(w, b, y), 0.18, 0.18, W, PLAIN);
    for (const b of [0, d]) for (const [ya, yb2] of [[y0 + 0.2, ym], [ym, y1]]) {
      G.beam(p(-w, b, ya), p(w, b, yb2), 0.12, 0.12, W, PLAIN);
      G.beam(p(w, b, ya), p(-w, b, yb2), 0.12, 0.12, W, PLAIN);
    }
    bank(cx, cz, fx, fz, 5.0, y1, yb, 0.5);
  };
  const bank = (cx, cz, fx, fz, hw, y0, y1, lean) => {
    const rx = -fz, rz = fx;
    const p = (a, b, y) => [cx + rx * a + fx * b, y, cz + rz * a + fz * b];
    const f0 = 0.0, f1 = lean, bk = -0.6;
    const A = [p(-hw, f0, y0), p(hw, f0, y0), p(hw, f1, y1), p(-hw, f1, y1)];
    G.poly(A, [fx, -0.3, fz], col.white, FLOOD, 0, 0, 0, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    // from behind: the grey lamp housings in their grid (FLOOD with a = 1 is never lit)
    G.poly([p(-hw, bk, y0), p(hw, bk, y0), p(hw, bk, y1), p(-hw, bk, y1)], [-fx, 0, -fz], col.alu, FLOOD, 1, 0, 0, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    G.poly([p(-hw, bk, y1), p(hw, bk, y1), p(hw, f1, y1), p(-hw, f1, y1)], UP, col.alley, PLAIN);
    G.poly([p(-hw, bk, y0), p(hw, bk, y0), p(hw, f0, y0), p(-hw, f0, y0)], DOWN, col.alley, PLAIN);
    G.poly([p(-hw, bk, y0), p(-hw, f0, y0), p(-hw, f1, y1), p(-hw, bk, y1)], [-rx, 0, -rz], col.alley, PLAIN);
    G.poly([p(hw, bk, y0), p(hw, f0, y0), p(hw, f1, y1), p(hw, bk, y1)], [rx, 0, rz], col.alley, PLAIN);
  };
  for (const z of [205, 239, 273]) {
    lattice(325.8, z, 1, 0, 40.0, 45.0, 48.6);
    addC(rect(323.6, z - 5.2, 326.2, z + 5.2), 48.6, 40.0, 'frame', false);
    lattice(484.0, z, -1, 0, 23.0, 28.0, 31.4);
    addC(rect(483.6, z - 5.2, 486.2, z + 5.2), 31.4, 23.0, 'frame', false);
  }
  for (const [x, z, top] of [[351.0, 160.0, 42.5], [369.0, 319.0, 42.5], [465.0, 310.0, 29.0]]) {
    const g = H(x, z) - 0.3, dx = FX - x, dz = FZ - z, l = Math.hypot(dx, dz), fx = dx / l, fz = dz / l;
    G.cylT(x, z, 0.55, 0.32, g, top, 10, col.concL, PLAIN);
    G.beam([x - fz * 3.4, top - 0.2, z + fx * 3.4], [x + fz * 3.4, top - 0.2, z - fx * 3.4], 0.3, 0.3, col.white, PLAIN);
    bank(x + fx * 0.4, z + fz * 0.4, fx, fz, 3.3, top, top + 4.2, 0.9);
    addC(rect(x - 0.6, z - 0.6, x + 0.6, z + 0.6), top, g - 1, 'pole', false);
  }
  // gold gooseneck goalposts on the end lines
  for (const sg of [-1, 1]) {
    const ze = FZ + sg * 54.864, zb = ze + sg * 1.8, yc = FY + 3.05;
    G.cyl(FX, zb, 0.16, FY - 0.2, yc - 0.24, 8, col.post, PLAIN, true);   // closed on top, and the neck begins inside it
    G.beam([FX, yc - 0.37, zb + sg * 0.1], [FX, yc, ze], 0.2, 0.2, col.post, PLAIN);
    G.beam([FX - 2.82, yc, ze], [FX + 2.82, yc, ze], 0.14, 0.14, col.post, PLAIN);
    for (const x of [FX - 2.82, FX + 2.82]) G.cyl(x, ze, 0.065, yc, yc + 9.14, 6, col.post, PLAIN, true);
    G.cyl(FX, zb, 0.32, FY - 0.2, FY + 1.9, 8, col.signNavy, PLAIN, true);
    addC(rect(FX - 0.35, zb - 0.35, FX + 0.35, zb + 0.35), FY + 3.0, FY - 1, 'goalpost', false);
  }

  // ---------------------------------------------------------------- the bowl floor and the field
  const t = ctx.terrain, dxg = t.dx;
  const i0 = Math.round((385 - t.x0) / dxg), i1 = Math.round((450 - t.x0) / dxg), j0 = Math.round((180 - t.z0) / dxg), j1 = Math.round((300 - t.z0) / dxg);
  const nc = i1 - i0 + 1, nr = j1 - j0 + 1;
  const fpos = new Float32Array(nc * nr * 3), fnor = new Float32Array(nc * nr * 3), fidx = [];
  for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
    const i = i0 + c, j = j0 + r, k = (r * nc + c) * 3;
    fpos[k] = t.x0 + i * dxg; fpos[k + 1] = Math.max(FY, t.H[j * t.nx + i] + 0.07); fpos[k + 2] = t.z0 + j * dxg;
    fnor[k + 1] = 1;
  }
  for (let r = 0; r < nr - 1; r++) for (let c = 0; c < nc - 1; c++) {
    const a = r * nc + c, b = a + 1, cc = a + nc, d = cc + 1;
    fidx.push(a, cc, b, b, cc, d);
  }
  const fgeo = new THREE.BufferGeometry();
  fgeo.setAttribute('position', new THREE.BufferAttribute(fpos, 3));
  fgeo.setAttribute('normal', new THREE.BufferAttribute(fnor, 3));
  fgeo.setIndex(fidx);
  fgeo.computeBoundingSphere();
  addC(rect(385, 180, 450, 300), FY, FY - 3, 'field');

  // ---------------------------------------------------------------- meshes
  const maxAniso = ctx.renderer?.capabilities?.getMaxAnisotropy?.() || 4;
  const fieldTex = makeFieldTexture(THREE, Math.min(8, maxAniso));
  const fmat = ctx.look.litMaterial({
    fragmentPars: FIELD_PARS,
    fragmentMain: FIELD_MAIN,
    uniforms: {
      uField: { value: fieldTex }, uFC: { value: new THREE.Vector2(FX, FZ) },
      uTurf: { value: ctx.look.linV('#3B6331') }, uTurfB: { value: ctx.look.linV('#416B36') },
      uLine: { value: ctx.look.linV('#E8E8E4') }, uGoldF: { value: ctx.look.linV('#B3A369') }, uNavyF: { value: ctx.look.linV('#1B2A4A') },
    },
  });
  const field = new THREE.Mesh(fgeo, fmat);
  field.name = 'bobby_dodd_field';
  field.matrixAutoUpdate = false;

  if (!ATLAS.tex) {
    const at = new THREE.CanvasTexture(ATLAS.cv);
    at.colorSpace = THREE.NoColorSpace;
    at.format = THREE.RedFormat;   // the shader reads one channel: a quarter of the memory
    at.anisotropy = Math.min(8, maxAniso);
    at.minFilter = THREE.LinearMipmapLinearFilter;
    ATLAS.tex = at;
  }
  const mat = ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aK; attribute vec2 aT; varying vec4 vK; varying vec2 vUv;',
    vertexMain: 'vK = aK; vUv = aT;',
    fragmentPars: FRAG_PARS,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uAtlas: { value: ATLAS.tex },
      uConc: { value: ctx.look.linV('#B9B7B0') }, uMortar: { value: ctx.look.linV('#C9C1B3') },
      uStone: { value: ctx.look.linV('#D2CFC3') }, uBronze: { value: ctx.look.linV('#3E3830') },
      uGlassLo: { value: ctx.look.linV('#1F2833') }, uGlassHi: { value: ctx.look.linV('#5E7080') },
      uFrame: { value: ctx.look.linV('#2B2E30') }, uWhite: { value: ctx.look.linV('#ECEBE6') },
      uGold: { value: ctx.look.linV('#B3A369') }, uDark: { value: ctx.look.linV('#2A2D31') },
      uPewter: { value: ctx.look.linV('#3C3F44') }, uNavy: { value: ctx.look.linV('#0E2747') },
      uLed: { value: ctx.look.linV('#1E5BD8') }, uBand: { value: ctx.look.linV('#7D7064') },
    },
  });
  const mesh = new THREE.Mesh(G.build(THREE), mat);
  mesh.name = 'bobby_dodd';
  mesh.matrixAutoUpdate = false;
  const group = new THREE.Group();
  group.add(mesh, field);
  ctx.castShadow(mesh);
  group.userData.tris = G.tris + fidx.length / 3;

  // ---------------------------------------------------------------- collision (ids 'bobby_dodd:...')
  for (const [ring, o] of CL) ctx.collide.addPolygon(new Float32Array(ring), o);

  // Nothing grows on the field, the stands, the plazas or the ramp (trees load after landmarks).
  const F = (a) => new Float32Array(a);
  ctx.treeless.push(
    F(rect(384, 178, 451, 302)),
    F(rect(321, 170, 388, 311)),
    F([331, 134, 342, 123, 366, 112, 441, 112, 441, 182, 383, 182, 370, 175]),
    F(rect(446, 166, 490, 304)),
    F(rect(376, 296, 474, 320)),
    F([379.8, 318.45, 452, 318.45, 460.3, 334.8, 445.5, 340.7, 432.1, 343.9, 417.7, 345, 405.7, 344.5, 393.2, 342.2, 371.3, 334.3]),
    F(rect(396, 343, 436, 363)),
    F(rect(435, 101, 489, 167)),
    F(rect(455, 86, 485, 106)),
    F(rect(474, 300, 488, 347)),
    F(rect(332.5, 150.5, 362, 173)),   // the north-west gates, the Gate 4 ramp and apron, the Gate 5 flight
  );
  return group;
}

// ------------------------------------------------------------------ text atlas (white masks, coloured in the shader)
let ATLAS = null;
function atlasUV(key) {
  if (!ATLAS) ATLAS = makeAtlas([
    { key: 'header', text: 'GEORGIA TECH   YELLOW JACKETS', aspect: 18.3 / 2.2, font: SANS, weight: 800 },
    { key: 'champs', text: '1917     1928     NATIONAL CHAMPIONS     1952     1990', aspect: 18.3 / 0.95, font: SANS, weight: 700 },
    { key: 'welcome', text: 'WELCOME TO BOBBY DODD STADIUM', aspect: 25.25 / 1.8, font: SANS, weight: 700 },
    { key: 'grant', text: 'AT HYUNDAI FIELD', aspect: 15.95 / 1.8, font: SANS, weight: 700 },
    { key: 'git', text: 'GEORGIA INSTITUTE OF TECHNOLOGY', aspect: 34 / 1.1, font: SANS, weight: 600 },
    { key: 'football', text: 'GEORGIA TECH FOOTBALL', aspect: 16.6 / 1.8, font: SANS, weight: 800 },
    { key: 'wardlaw', text: 'WILLIAM C. WARDLAW JR. CENTER', aspect: 11.6 / 0.45, font: 'Georgia, "Times New Roman", serif', weight: 400 },
    { key: 'gt', text: 'GEORGIA TECH', aspect: 14.3 / 1.6, font: SANS, weight: 700 },   // the Fanning lantern: plain sans
    { key: 'tech', text: 'TECH', aspect: 2.7 / 0.58, font: SLAB, weight: 700, fill: 1.3 },   // big letters (D17)
    // the north-west gates: name headers and the gold boards on top of them
    { key: 'hdr4', text: 'GATE 4', aspect: 3.35 / 0.44, font: SERIF, weight: 700 },
    { key: 'hdr5', text: 'GATE 5', aspect: 6.4 / 0.44, font: SERIF, weight: 700 },
    { key: 'gate', text: 'GATE', aspect: 0.52 / 0.13, font: SANS, weight: 800 },
    { key: 'n4', text: '4', aspect: 0.4 / 0.33, font: SANS, weight: 800, fill: 1.2 },
    { key: 'n5', text: '5', aspect: 0.4 / 0.33, font: SANS, weight: 800, fill: 1.2 },
    { key: 'no', text: 'NO', aspect: 0.52 / 0.15, font: SANS, weight: 800 },
    { key: 'reentry', text: 'RE-ENTRY', aspect: 0.56 / 0.13, font: SANS, weight: 800 },
  ]);
  return ATLAS.uv[key];
}
function makeAtlas(list) {
  const W = 2048, RH = 128, pad = 8;
  let y = 0;
  const rows = list.map((e) => {
    const rw = Math.min(W, Math.round(e.aspect * RH)), rh = Math.round(rw / e.aspect);
    const r = { ...e, rw, rh, y0: y };
    y += rh + pad;
    return r;
  });
  const Hc = y;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = Hc;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, W, Hc);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const uv = {};
  for (const r of rows) {
    const fs = Math.round(r.rh * 0.74 * (r.fill || 1));
    g.font = `${r.weight} ${fs}px ${r.font}`;
    const w = g.measureText(r.text).width, sx = Math.min(1, (r.rw * 0.94) / w);
    g.setTransform(sx, 0, 0, 1, W / 2, r.y0 + r.rh / 2 + fs * 0.05);
    g.fillText(r.text, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
    uv[r.key] = [(W - r.rw) / 2 / W, 1 - (r.y0 + r.rh) / Hc, (W + r.rw) / 2 / W, 1 - r.y0 / Hc];
  }
  return { cv, uv, tex: null };
}

// ------------------------------------------------------------------ the field: navy end zones, letters, numbers
// R = white paint (numbers, arrows, letter outlines), G = gold letter fill, B = navy end zones. Lines are procedural.
function makeFieldTexture(THREE, aniso) {
  const W = 1024, Hh = 2048, kx = W / 56, kz = Hh / 120;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = Hh;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, W, Hh);
  g.globalCompositeOperation = 'lighter';
  const P = (fx, fz) => [(fx + 28) * kx, (fz + 60) * kz];
  g.fillStyle = '#0000ff';
  for (const z0 of [-54.864, 45.72]) { const [x, y] = P(-24.384, z0); g.fillRect(x, y, 48.768 * kx, 9.144 * kz); }
  // Text centred at (fx, fz), cap height hM, width wM, letter tops toward `up` ('N' = -z, 'S', 'E' = +x, 'W').
  const text = (str, fx, fz, up, hM, wM, font, fill, stroke, lw) => {
    g.font = `700 100px ${font}`;
    const s = hM / 72, w = g.measureText(str).width, sx = wM / (w * s);
    const [cx, cy] = P(fx, fz), a = s * sx;
    if (up === 'N') g.setTransform(kx * a, 0, 0, kz * s, cx, cy);
    else if (up === 'S') g.setTransform(-kx * a, 0, 0, -kz * s, cx, cy);
    else if (up === 'E') g.setTransform(0, kz * a, -kx * s, 0, cx, cy);
    else g.setTransform(0, -kz * a, kx * s, 0, cx, cy);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw / s; g.strokeText(str, 0, 4); }
    if (fill) { g.fillStyle = fill; g.fillText(str, 0, 4); }
    g.setTransform(1, 0, 0, 1, 0, 0);
  };
  // end zones: GEORGIA TECH in gold with a white outline, reading from the field
  text('GEORGIA TECH', 0, -50.29, 'N', 4.6, 41.5, SLAB, '#00ff00', '#ff0000', 0.42);
  text('GEORGIA TECH', 0, 50.29, 'S', 4.6, 41.5, SLAB, '#00ff00', '#ff0000', 0.42);
  // midfield: plain TECH, reading from the press-box side
  text('TECH', 0, 0, 'E', 3.0, 9.0, SLAB, '#00ff00', '#ff0000', 0.3);
  // yard numbers (tops 9 yd from the sideline, read from the near sideline) and the arrows toward the near goal
  for (let L = 10; L <= 90; L += 10) {
    const fz = -45.72 + L * 0.9144, lab = String(L <= 50 ? L : 100 - L);
    for (const side of [-1, 1]) {
      const fx = side * (24.384 - 7.315), up = side < 0 ? 'E' : 'W';
      const dz = side < 0 ? 0.78 : -0.78;
      text(lab[0], fx, fz - dz, up, 1.83, 1.22, SANS, '#ff0000', null, 0);
      text(lab[1], fx, fz + dz, up, 1.83, 1.22, SANS, '#ff0000', null, 0);
      if (L !== 50) {
        const toward = L < 50 ? -1 : 1, az = fz + toward * 2.05, ax = side * (24.384 - 7.6);
        const [p0x, p0y] = P(ax, az + toward * 0.46), [p1x, p1y] = P(ax - 0.23, az - toward * 0.46), [p2x, p2y] = P(ax + 0.23, az - toward * 0.46);
        g.fillStyle = '#ff0000';
        g.beginPath(); g.moveTo(p0x, p0y); g.lineTo(p1x, p1y); g.lineTo(p2x, p2y); g.closePath(); g.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = aniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.userData.fine = true;
  return tex;
}

// ------------------------------------------------------------------ walls with real recessed windows
// Wall from A to B (outward normal nO = [nx, nz]) between yb and yt; windows {t0, t1, y0, y1} in metres along AB.
function punchTiers(G, A, B, nO, yb, yt, wins, o) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), ex = (B[0] - A[0]) / L, ez = (B[1] - A[1]) / L;
  const p = (t, y, d = 0) => [A[0] + ex * t + nO[0] * d, y, A[1] + ez * t + nO[1] * d];
  const N3 = [nO[0], 0, nO[1]];
  const q = (t0, t1, y0, y1, d, c, k, a = 0, b = 0, dd = 0) => { if (t1 - t0 > 0.01 && y1 - y0 > 0.01) G.poly([p(t0, y0, d), p(t1, y0, d), p(t1, y1, d), p(t0, y1, d)], N3, c, k, a, b, dd); };
  // columns: group windows by their span along the wall
  const colsT = [];
  for (const w of wins) { let c = colsT.find((k) => Math.abs(k.t0 - w.t0) < 0.01); if (!c) colsT.push((c = { t0: w.t0, t1: w.t1, ws: [] })); c.ws.push(w); }
  colsT.sort((a, b) => a.t0 - b.t0);
  let t = 0;
  for (const c of colsT) {
    q(t, c.t0, yb, yt, 0, o.wc, o.wk);
    c.ws.sort((a, b) => a.y0 - b.y0);
    let y = yb;
    for (const w of c.ws) {
      q(c.t0, c.t1, y, w.y0, 0, o.wc, o.wk);
      const dp = -o.depth;
      G.poly([p(w.t0, w.y0, 0), p(w.t0, w.y0, dp), p(w.t0, w.y1, dp), p(w.t0, w.y1, 0)], [ex, 0, ez], o.rc, o.rk);
      G.poly([p(w.t1, w.y0, 0), p(w.t1, w.y0, dp), p(w.t1, w.y1, dp), p(w.t1, w.y1, 0)], [-ex, 0, -ez], o.rc, o.rk);
      G.poly([p(w.t0, w.y1, 0), p(w.t1, w.y1, 0), p(w.t1, w.y1, dp), p(w.t0, w.y1, dp)], DOWN, o.rc, o.rk);
      G.poly([p(w.t0, w.y0, 0), p(w.t1, w.y0, 0), p(w.t1, w.y0, dp), p(w.t0, w.y0, dp)], UP, o.rc, o.rk);
      q(w.t0, w.t1, w.y0, w.y1, dp, o.gc, GLASS, o.ga, o.gb, o.gd);
      if (o.sur) {
        const s = o.sur, d = 0.05;
        q(w.t0 - s, w.t1 + s, w.y1, w.y1 + s * 1.3, d, o.sc, STONE);
        q(w.t0 - s, w.t1 + s, w.y0 - s, w.y0, d, o.sc, STONE);
        q(w.t0 - s, w.t0, w.y0, w.y1, d, o.sc, STONE);
        q(w.t1, w.t1 + s, w.y0, w.y1, d, o.sc, STONE);
      }
      y = w.y1;
    }
    q(c.t0, c.t1, y, yt, 0, o.wc, o.wk);
    t = c.t1;
  }
  q(t, L, yb, yt, 0, o.wc, o.wk);
}
const punch = punchTiers;

// ------------------------------------------------------------------ geometry builder (flat normals, indexed)
function geoBuilder() {
  const P = [], N = [], Cc = [], A = [], T = [], I = [];
  let nv = 0;
  const Z2 = [0, 0];
  const v = (p, n, c, k, t) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); Cc.push(c.r, c.g, c.b); A.push(k[0], k[1], k[2], k[3]); T.push(t[0], t[1]); return nv++; };
  const G = {
    // Convex planar polygon (fan from vertex 0), normal from Newell, oriented along hint. uv: per-point [u, v].
    poly(pts, hint, c, kind, a = 0, b = 0, d = 0, uv = null) {
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
      }
      const l = Math.hypot(nx, ny, nz);
      if (l < 1e-9) return;
      nx /= l; ny /= l; nz /= l;
      const flip = nx * hint[0] + ny * hint[1] + nz * hint[2] < 0;
      if (flip) { nx = -nx; ny = -ny; nz = -nz; }
      const k = [kind, a, b, d], n = [nx, ny, nz], base = nv;
      for (let i = 0; i < pts.length; i++) v(pts[i], n, c, k, uv ? uv[i] : Z2);
      for (let i = 1; i < pts.length - 1; i++) {
        if (flip) I.push(base, base + i + 1, base + i); else I.push(base, base + i, base + i + 1);
      }
    },
    // Vertical wall from (ax, az) to (bx, bz); outward normal = (dz, -dx). uv.x runs 0 (bottom) to 1 (top).
    wall(ax, az, bx, bz, y0, y1, c, kind, a = 0, b = 0, d = 0) {
      const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
      G.poly([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [dz / l, 0, -dx / l], c, kind, a, b, d, T01);
      return G;
    },
    // Vertical quad from L to R as seen by the reader (it faces them). uv given per corner (bl, br, tr, tl).
    vquad(L, R, y0, y1, c, kind, a, b, d, uv) {
      const dx = R[0] - L[0], dz = R[1] - L[1], l = Math.hypot(dx, dz) || 1;
      G.poly([[L[0], y0, L[1]], [R[0], y0, R[1]], [R[0], y1, R[1]], [L[0], y1, L[1]]], [-dz / l, 0, dx / l], c, kind, a, b, d, uv);
    },
    // Text panel: uvr = atlas rect [u0, v0, u1, v1]; ci text colour index; gl letter glow, gb background glow (night).
    sign(L, R, y0, y1, uvr, bg, ci, gl, gb) {
      G.vquad(L, R, y0, y1, bg, SIGN, ci, gl, gb, [[uvr[0], uvr[1]], [uvr[2], uvr[1]], [uvr[2], uvr[3]], [uvr[0], uvr[3]]]);
    },
    hrect(x0, x1, z0, z1, y, up, c, kind, a = 0, b = 0, d = 0) {
      G.poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, up ? 1 : -1, 0], c, kind, a, b, d);
    },
    hpoly(ring, y, c, kind) {   // horizontal polygon facing up (ear clipping)
      const pts = [];
      for (let i = 0; i < ring.length; i += 2) pts.push({ x: ring[i], y: ring[i + 1] });
      const tris = earcut2(pts), base = nv, k = [kind, 0, 0, 0];
      for (const p of pts) v([p.x, y, p.y], [0, 1, 0], c, k, Z2);
      for (const [a, b, d] of tris) {
        const ax = pts[a].x, az = pts[a].y, cr = (pts[b].x - ax) * (pts[d].y - az) - (pts[b].y - az) * (pts[d].x - ax);
        if (cr < 0) I.push(base + a, base + b, base + d); else I.push(base + a, base + d, base + b);
      }
    },
    // Axis-aligned box. Side kind params (a, b, d) apply to the four walls; ct null = no top.
    box(x0, x1, y0, y1, z0, z1, cs, ks, ct, kt = 0, a = 0, b = 0, d = 0) {
      G.wall(x0, z1, x0, z0, y0, y1, cs, ks, a, b, d);
      G.wall(x1, z0, x1, z1, y0, y1, cs, ks, a, b, d);
      G.wall(x0, z0, x1, z0, y0, y1, cs, ks, a, b, d);
      G.wall(x1, z1, x0, z1, y0, y1, cs, ks, a, b, d);
      if (ct) G.hrect(x0, x1, z0, z1, y1, true, ct, kt);
    },
    cyl(x, z, r, y0, y1, sides, c, kind, cap = false) { G.cylT(x, z, r, r, y0, y1, sides, c, kind, cap); },
    cylT(x, z, r0, r1, y0, y1, sides, c, kind, cap = false) {
      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2, am = (a0 + a1) / 2;
        G.poly([[x + Math.cos(a0) * r0, y0, z + Math.sin(a0) * r0], [x + Math.cos(a1) * r0, y0, z + Math.sin(a1) * r0],
          [x + Math.cos(a1) * r1, y1, z + Math.sin(a1) * r1], [x + Math.cos(a0) * r1, y1, z + Math.sin(a0) * r1]], [Math.cos(am), 0, Math.sin(am)], c, kind);
      }
      if (cap) {
        const pts = [];
        for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2; pts.push([x + Math.cos(a) * r1, y1, z + Math.sin(a) * r1]); }
        G.poly(pts, UP, c, kind);
      }
    },
    // Rectangular member between two points: w across (horizontal), h the other way; four sides, no ends.
    beam(p0, p1, w, h, c, kind) {
      const ex = p1[0] - p0[0], ey = p1[1] - p0[1], ez = p1[2] - p0[2], el = Math.hypot(ex, ey, ez) || 1;
      const e = [ex / el, ey / el, ez / el];
      let s = [e[2], 0, -e[0]];
      let sl = Math.hypot(s[0], s[2]);
      if (sl < 1e-4) { s = [1, 0, 0]; sl = 1; }
      s = [s[0] / sl, 0, s[2] / sl];
      const u = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]];
      const hw = w / 2, hh = h / 2;
      const c4 = (p, a, b) => [p[0] + s[0] * a + u[0] * b, p[1] + s[1] * a + u[1] * b, p[2] + s[2] * a + u[2] * b];
      const sides = [[hw, -hh, hw, hh, s], [-hw, hh, -hw, -hh, [-s[0], -s[1], -s[2]]], [hw, hh, -hw, hh, u], [-hw, -hh, hw, -hh, [-u[0], -u[1], -u[2]]]];
      for (const [a0, b0, a1, b1, nn] of sides) G.poly([c4(p0, a0, b0), c4(p1, a0, b0), c4(p1, a1, b1), c4(p0, a1, b1)], nn, c, kind);
    },
    build(THREE) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
      g.setAttribute('aK', new THREE.Float32BufferAttribute(A, 4));
      g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 2));
      g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
      g.computeBoundingSphere();
      return g;
    },
    get tris() { return I.length / 3; },
  };
  return G;
}

// Ear clipping for simple polygons ({x, y} points, any winding) -> [[a, b, c], ...].
function earcut2(pts) {
  const n = pts.length, idx = [...Array(n).keys()], out = [];
  let area = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += pts[i].x * pts[j].y - pts[j].x * pts[i].y; }
  const s = area > 0 ? 1 : -1;
  const cross = (a, b, c) => ((pts[b].x - pts[a].x) * (pts[c].y - pts[a].y) - (pts[b].y - pts[a].y) * (pts[c].x - pts[a].x)) * s;
  const inTri = (p, a, b, c) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  let guard = 0;
  while (idx.length > 3 && guard++ < 1000) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length];
      if (cross(a, b, c) <= 1e-9) continue;
      if (idx.some((p) => p !== a && p !== b && p !== c && inTri(p, a, b, c))) continue;
      out.push([a, b, c]); idx.splice(i, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]);
  return out;
}

// ------------------------------------------------------------------ shaders
const COMMON = /* glsl */ `
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float gridD(float x, float s) { float f = fract(x / s); return min(f, 1.0 - f) * s; }
`;

const FRAG_PARS = /* glsl */ `
varying vec4 vK;
varying vec2 vUv;
uniform sampler2D uAtlas;
uniform vec3 uConc, uMortar, uStone, uBronze, uGlassLo, uGlassHi, uFrame, uWhite, uGold, uDark, uPewter, uNavy, uLed, uBand;
${COMMON}
`;

const FRAG_MAIN = /* glsl */ `
float kind = floor(vK.x + 0.5);
vec3 P = vWorld;
float u = abs(n.x) > abs(n.z) ? P.z : P.x;
float au = max(fwidth(u), 1e-4), ay = max(fwidth(P.y), 1e-4);
vec3 base = vColor;
float glow = 0.0;                          // night light share on this pixel
vec3 glowC = vec3(1.0, 0.62, 0.34);        // warm interiors
float flood = 0.0;                         // the stadium lights on the stands at night
if (kind < 0.5) {
  // ---------------- paint, steel, precast trims
  albedo = base * (0.94 + 0.1 * vnoise(P.xz * 0.7 + P.y * 0.5));
  flood = 0.05;
} else if (kind < 1.5) {
  // ---------------- brick: light mortar, per-brick tint, faded to the average when courses are sub-pixel
  float c = P.y / 0.0677, row = floor(c);
  float bu = u / 0.203 + 0.5 * mod(row, 2.0);
  float fineB = clamp(0.3 / max(fwidth(c), 1e-4) - 0.2, 0.0, 1.0);
  float mode = floor(vK.y + 0.5);
  vec3 bb = base;
  if (mode == 2.0) {
    // banded block (south-east ramp): grey-beige block with dark red brick bands
    bb = mix(base, uBand, step(1.0, mod(P.y + 40.0, 1.6)));
    c = P.y / 0.2; row = floor(c); bu = u / 0.4 + 0.5 * mod(row, 2.0);
    fineB = clamp(0.3 / max(fwidth(c), 1e-4) - 0.2, 0.0, 1.0);
  }
  vec3 br = bb * (0.93 + 0.12 * vnoise(vec2(u, P.y) * 0.35));
  vec3 brD = br * (0.87 + 0.22 * hash2(vec2(floor(bu), row)));
  float cs = mode == 2.0 ? 0.2 : 0.0677, bs = mode == 2.0 ? 0.4 : 0.203;
  float joint = max(thin(gridD(c, 1.0) * cs, 0.006, ay), thin(gridD(bu, 1.0) * bs, 0.006, au));
  brD = mix(brD, uMortar, joint);
  albedo = mix(mix(br, uMortar, 0.06), brD, fineB);
  if (mode == 1.0) {
    // Wardlaw's North Avenue front (D16, D17): cast-stone bands, 2x2 windows, the stone field around the brick
    // arrow over the entrance, a brick panel under the arrow for the TECH letters, white tiles
    float band = max(max(inside(P.y, 4.75, 5.2, ay), inside(P.y, 7.9, 8.55, ay)), max(max(inside(P.y, 10.0, 10.5, ay), inside(P.y, 12.6, 13.1, ay)), inside(P.y, 14.45, 15.6, ay)));
    float du = u - 416.0, adu = abs(du);
    float panel = inside(adu, -1.0, 1.8, au) * inside(P.y, 9.9, 10.9, ay);
    float fieldS = inside(P.y, 10.0, 14.45, ay) * inside(adu, -1.0, 3.3, au);
    float tri = step(adu, (14.45 - P.y) * 0.36) * step(10.9, P.y);
    float stone = max(band, fieldS) * (1.0 - tri) * (1.0 - panel);
    albedo = mix(albedo, uStone * (0.95 + 0.08 * vnoise(P.xz * 0.5 + P.y)), stone);
    float px = (fract((adu - 4.4) / 6.4 + 0.5) - 0.5) * 6.4;
    float far = step(3.4, adu);
    float wv = inside(P.y, 10.75, 12.45, ay) * inside(abs(px), -1.0, 1.05, au) * far;
    float wf = inside(P.y, 10.65, 12.55, ay) * inside(abs(px), -1.0, 1.16, au) * far;
    float bars = max(thin(abs(px), 0.04, au), thin(abs(P.y - 11.6), 0.04, ay));
    vec3 g = mix(uGlassLo, uGlassHi, 0.2 + 0.35 * clamp((P.y - 10.75) / 1.7, 0.0, 1.0)) + uHorizon * 0.05;
    albedo = mix(albedo, uBronze, clamp(wf - wv + wv * bars, 0.0, 1.0));
    albedo = mix(albedo, g, wv * (1.0 - bars));
    glow = wv * (1.0 - bars) * step(hash2(vec2(floor((adu - 4.4) / 6.4 + 0.5), sign(du) + 4.0)), 0.6) * 0.4;
    float tq = inside(P.y, 8.9, 9.4, ay) * thin(gridD(du, 1.3), 0.2, au) * inside(adu, -1.0, 4.2, au);
    albedo = mix(albedo, uStone * 1.05, tq);
  }
  flood = 0.04;
} else if (kind < 2.5) {
  // ---------------- glass: mullions every vK.y, transoms every vK.z; style vK.w (0 club and suites, 1 Fanning
  // lantern, 2 storefront and lobby, 3 white-framed)
  float st = floor(vK.w + 0.5);
  float ms = max(vK.y, 0.3), ts = max(vK.z, 0.3);
  float mul = thin(gridD(u, ms), st == 1.0 ? 0.05 : 0.04, au);
  float tr = thin(gridD(P.y, ts), 0.045, ay);
  vec2 cell = vec2(floor(u / ms), floor(P.y / ts));
  float h = hash2(cell + 5.0);
  float fy = fract(P.y / ts);
  vec3 g = mix(uGlassLo, uGlassHi, 0.12 + 0.45 * fy * fy) * (0.85 + 0.25 * h) + uHorizon * 0.07;
  vec3 fr = st == 1.0 || st == 3.0 ? uWhite * 0.8 : uFrame;
  if (st == 1.0) g = mix(g, vec3(0.3, 0.24, 0.17), 0.3);
  albedo = mix(g, fr, max(mul, tr));
  float lit = step(hash2b(cell * 1.37 + 11.0), st == 1.0 ? 0.97 : 0.88);
  glow = (1.0 - max(mul, tr)) * (0.25 + 0.75 * lit) * (st == 1.0 ? 0.6 : 0.24 + 0.08 * hash2(cell + 23.0));
} else if (kind < 4.5) {
  // ---------------- seating: treads (3) and risers (4). vK.y style (0 aluminium benches, 1 chairbacks, 2 walkway),
  // vK.z row axis (0 x, 1 z), vK.w aisle spacing; vUv.x runs front to back (treads) or bottom to top (risers)
  float sty = floor(vK.y + 0.5);
  float ua = vK.z > 0.5 ? P.z : P.x;
  float sp = max(vK.w, 1.0), aw = max(fwidth(ua), 1e-4);
  float ad = abs(fract(ua / sp) - 0.5) * sp;
  float aisle = sty > 1.5 ? 0.0 : 1.0 - smoothstep(0.6 - aw, 0.6 + aw, ad);
  float t = vUv.x, at = max(fwidth(t), 1e-3);
  vec3 conc = uConc * (0.9 + 0.14 * vnoise(P.xz * 1.1 + P.y * 0.7));
  vec3 seatC = base * (0.93 + 0.1 * hash2(vec2(floor(ua / 3.0), floor(P.y * 2.4))));
  float has = (1.0 - aisle) * step(sty, 1.5);
  if (kind < 3.5) {
    float seat = smoothstep(0.5 - at, 0.5 + at, t) * has;
    albedo = mix(conc, seatC, seat);
    albedo *= 1.0 - 0.16 * (1.0 - smoothstep(0.0, 0.12, t));
    albedo = mix(albedo, vec3(0.5, 0.42, 0.1), aisle * (1.0 - smoothstep(0.05 - at, 0.05 + at, t)));
  } else {
    float plank = sty > 0.5 ? smoothstep(0.1 - at, 0.1 + at, t) * (1.0 - 0.75 * thin(gridD(ua, 0.5), 0.035, aw)) : smoothstep(0.62 - at, 0.62 + at, t);
    albedo = mix(conc * 0.76, seatC * (sty > 0.5 ? 0.95 : 1.06), plank * has);
    albedo *= 1.0 - 0.3 * aisle * thin(abs(t - 0.5), 0.05, at);
  }
  flood = 0.3;
} else if (kind < 5.5) {
  // ---------------- concrete and precast: joints every vK.y (horizontal) and vK.z (vertical)
  float hs = max(vK.y, 0.1), vs = max(vK.z, 0.3);
  albedo = base * (0.9 + 0.12 * vnoise(P.xz * 0.9 + P.y * 0.6));
  albedo *= 1.0 - 0.16 * thin(gridD(P.y, hs), 0.02, ay) - 0.12 * thin(gridD(u, vs), 0.02, au);
  flood = 0.08;
} else if (kind < 6.5) {
  // ---------------- stepped precast underside of a deck (vK.y axis, vK.z row depth, vK.w first row) with downlights
  float cz = vK.y > 0.5 ? P.x : P.z, cu = vK.y > 0.5 ? P.z : P.x;
  float rq = (cz - vK.w) / max(vK.z, 0.3), f = fract(rq), ac = max(fwidth(rq), 1e-4);
  albedo = base * (0.8 + 0.2 * smoothstep(0.0, 0.3, f)) * (1.0 - 0.3 * thin(min(f, 1.0 - f), 0.04, ac)) * (0.95 + 0.08 * vnoise(P.xz * 0.4));
  float dl = step(mod(floor(rq), 3.0), 0.5) * (1.0 - smoothstep(0.1, 0.2, length(vec2(gridD(cu, 6.4), (f - 0.5) * vK.z))));
  glow = dl * 2.4; glowC = vec3(1.0, 0.8, 0.55);
} else if (kind < 7.5) {
  // ---------------- LED screen (vK.y 0) and wing panels (1): a generic navy and gold pattern, no marks.
  // vK.z, vK.w: panel size in metres
  vec2 q = vUv * vec2(vK.z, vK.w);
  vec3 c;
  if (vK.y < 0.5) {
    vec2 cell = floor(q / vec2(0.9, 0.78));
    float hc = hash2(cell + 13.0);
    float br = 0.5 + 0.5 * cos(6.2832 * (hc + uTime * 0.17));
    float sweep = smoothstep(0.55, 0.62, fract((q.x * 0.55 + q.y * 0.9) / 7.0 - uTime * 0.05));
    float edge = clamp(thin(gridD(q.x, 0.9), 0.05, max(fwidth(q.x), 1e-4)) + thin(gridD(q.y, 0.78), 0.05, max(fwidth(q.y), 1e-4)), 0.0, 1.0);
    c = mix(uNavy * (0.8 + 0.6 * br), uGold * (0.8 + 0.3 * br), sweep);
    c *= 1.0 - 0.35 * edge;
    float fr = 1.0 - inside(vUv.x, 0.025, 0.975, max(fwidth(vUv.x), 1e-4)) * inside(vUv.y, 0.035, 0.965, max(fwidth(vUv.y), 1e-4));
    c = mix(c, uGold, fr * 0.85);
  } else {
    float ch = abs(fract(q.y / 2.2 + abs(q.x - vK.z * 0.5) / 4.4 - uTime * 0.03) - 0.5);
    c = mix(uNavy * 1.2, uGold, smoothstep(0.3, 0.34, ch) * 0.85);
  }
  albedo = c * 0.3;
  emissive += c * (0.5 + 0.5 * uNight);
} else if (kind < 8.5) {
  // ---------------- text panels from the atlas: vK.y colour (0 white, 1 gold, 2 dark, 3 pewter), vK.z letter glow,
  // vK.w background glow (night)
  float m = texture2D(uAtlas, vUv).r;
  float ci = floor(vK.y + 0.5);
  vec3 tc = ci < 0.5 ? uWhite : ci < 1.5 ? uGold : ci < 2.5 ? uDark : uPewter;
  vec3 bgc = base * (0.95 + 0.06 * vnoise(P.xz + P.y));
  albedo = mix(bgc, tc, m);
  emissive += (tc * m * vK.z * (0.35 + 0.65 * uNight) + bgc * (1.0 - m) * vK.w * uNight) * 0.9;
  flood = 0.04;
} else if (kind < 9.5) {
  // ---------------- LED flood banks: rows of round heads, warm white when lit at night
  vec2 g2 = vec2(gridD(vUv.x * 8.0, 0.62), gridD(vUv.y * 4.0, 0.62));
  float head = 1.0 - smoothstep(0.2, 0.27, length(g2));
  albedo = mix(base * 0.45, vec3(0.6, 0.64, 0.66), head);
  glow = head * 2.4 * step(vK.y, 0.5); glowC = vec3(1.0, 0.88, 0.66);
  if (vK.y > 0.5) albedo = mix(base * 0.55, base, head);
} else if (kind < 10.5) {
  // ---------------- blue LED ribbon with a slow crawl of light dashes
  float dash = step(0.55, hash2(vec2(floor((u - uTime * 1.2) / 0.45), 3.0))) * inside(vUv.x, 0.3, 0.7, max(fwidth(vUv.x), 1e-4));
  vec3 c = mix(uLed, vec3(0.8, 0.84, 0.9), dash * 0.6);
  albedo = c * 0.3;
  emissive += c * (0.45 + 0.55 * uNight);
} else if (kind < 11.5) {
  // ---------------- cast stone and white precast with joints
  albedo = base * (0.93 + 0.1 * vnoise(P.xz * 0.8 + P.y * 0.7)) * (1.0 - 0.12 * max(thin(gridD(P.y, 0.61), 0.012, ay), thin(gridD(u, 1.22), 0.012, au)));
  flood = 0.06;
} else if (kind < 12.5) {
  // ---------------- railing and mesh panels (vUv.x bottom to top): top and bottom rails, pickets, posts
  float rl = 1.0 - inside(vUv.x, 0.07, 0.93, max(fwidth(vUv.x), 1e-4));
  float pk = thin(gridD(u, 0.14), 0.016, au), pst = thin(gridD(u, 2.4), 0.05, au);
  albedo = base * mix(0.42, 1.0, max(clamp(rl + pk + pst, 0.0, 1.0), 0.3));
  flood = 0.08;
} else if (kind < 13.5) {
  // ---------------- Ring of Honor fascia: white with gold name plates (letter-like strokes, not real words)
  float pu = (fract(u / 7.2) - 0.5) * 7.2;
  float av = max(fwidth(vUv.x), 1e-4);
  float plate = inside(abs(pu), -1.0, 2.6, au) * inside(vUv.x, 0.25, 0.75, av);
  float lt = step(0.22, hash2(vec2(floor(u / 0.3), floor(u / 7.2) + 5.0))) * inside(fract(u / 0.3), 0.12, 0.82, au / 0.3);
  albedo = mix(base * (0.95 + 0.05 * vnoise(P.xz)), uGold * 0.9, plate * lt);
  emissive += uGold * plate * lt * 0.3 * uNight;
  flood = 0.1;
} else if (kind < 14.5) {
  // ---------------- lamps and sconces
  albedo = base;
  glow = 1.6; glowC = vec3(1.0, 0.7, 0.4);
} else {
  // ---------------- expanded-metal gate leaves: a frame, a middle rail and a diamond mesh (vUv 0..1 across and up,
  // vK.y and vK.z the leaf's width and height in metres); the mesh fades to its average when sub-pixel
  vec2 q = vUv * vec2(vK.y, vK.z);
  vec2 aq = max(fwidth(q), vec2(1e-4));
  float fr = 1.0 - inside(q.x, 0.06, vK.y - 0.06, aq.x) * inside(q.y, 0.06, vK.z - 0.06, aq.y);
  float mid = thin(abs(q.y - vK.z * 0.46), 0.035, aq.y);
  vec2 d = vec2(q.x / 0.1 + q.y / 0.05, q.x / 0.1 - q.y / 0.05);
  float ad = max(fwidth(d.x), 1e-4);
  float strand = max(thin(gridD(d.x, 1.0), 0.16, ad), thin(gridD(d.y, 1.0), 0.16, ad));
  strand = mix(0.55, strand, clamp(0.35 / ad - 0.5, 0.0, 1.0));
  albedo = mix(mix(base, uConc * 0.55, 0.6), base * 0.8, strand);   // the gaps show the light paving behind
  albedo = mix(albedo, base, max(fr, mid));
  flood = 0.05;
}
emissive += glowC * glow * uNight + albedo * flood * uNight;
`;

const FIELD_PARS = /* glsl */ `
uniform sampler2D uField;
uniform vec2 uFC;
uniform vec3 uTurf, uTurfB, uLine, uGoldF, uNavyF;
${COMMON}
`;

const FIELD_MAIN = /* glsl */ `
vec2 f = vWorld.xz - uFC;
float ax = max(fwidth(f.x), 1e-4), az = max(fwidth(f.y), 1e-4);
vec3 tx = texture2D(uField, vec2((f.x + 28.0) / 56.0, 1.0 - (f.y + 60.0) / 120.0)).rgb;
float fop = inside(f.x, -24.384, 24.384, ax) * inside(f.y, -54.864, 54.864, az);
float bord = inside(f.x, -26.213, 26.213, ax) * inside(f.y, -56.693, 56.693, az) * (1.0 - fop);
float play = inside(abs(f.y), -1.0, 45.72, az);
float stripe = mod(floor((f.y + 45.72) / 4.572), 2.0) * play * fop;
vec3 turf = mix(uTurf, uTurfB, stripe) * (0.93 + 0.1 * vnoise(vWorld.xz * 0.8));
float across = inside(f.x, -24.384, 24.384, ax);
float goal = thin(abs(abs(f.y) - 45.72), 0.1, az) * across;
float yl = thin(gridD(f.y + 45.72, 4.572), 0.05, az) * inside(abs(f.y), -1.0, 45.8, az) * across;
float yd = thin(gridD(f.y + 45.72, 0.9144), 0.05, az) * inside(abs(f.y), -1.0, 45.3, az);
float hs = yd * (inside(abs(f.x), 5.79, 6.4, ax) + inside(abs(f.x), 23.67, 24.28, ax));
float pat = thin(abs(abs(f.y) - 42.977), 0.05, az) * inside(abs(f.x), -1.0, 0.305, ax);
float wht = clamp(bord + goal + yl + hs + pat + tx.r, 0.0, 1.0);
vec3 c = mix(turf, uNavyF * (0.95 + 0.07 * vnoise(vWorld.xz * 0.6)), tx.b);
c = mix(c, uLine * (0.96 + 0.04 * vnoise(vWorld.xz * 3.0)), wht);
c = mix(c, uGoldF, tx.g);
albedo = c;
emissive += c * mix(1.0, 0.45, max(wht, tx.g)) * uNight;
`;
