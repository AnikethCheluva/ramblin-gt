// Hank McCamish Pavilion (the 1956 Alexander Memorial Coliseum dome, rebuilt by Populous in 2012), with the attached
// Luck Building connector and Zelnak Basketball Center. Research: research/mccamish.md. Contracts: AGENTS.md.
// Three layers from outside in: the 2012 wrapper (thick rounded silver fascia over a black soffit, the two-storey blue
// glass lobby at the NW corner, brick plinth and ribbed metal elsewhere), the low ring roof with the west drum
// (WEST ENTRANCE) and the shallow 32-rib silver dome with its white-capped cupola. The grand fan stair climbs from the
// 10th/Fowler corner; a freestanding canopy ring wraps the William Alexander Courtyard on Fowler.
// One merged mesh, ONE material: brick, mullions, panel joints, dome seams, signs and night light are painted in the
// fragment shader from a per-vertex kind (aK). Coplanar layers are offset a few cm at build time.

export const meta = {
  key: 'mccamish',
  name: 'McCamish Pavilion',
  osmIds: ['w42726641', 'w884952820', 'w42726645', 'w178716337'],   // arena outline, dome part, Luck connector, Zelnak
  anchor: [421, -667],
  keepNames: true,
  showName: true,   // the pavilion is also a place of its own (banner, map pin)
  facts: [
    'Opened 1956 as Alexander Memorial Coliseum',
    'Rebuilt 2012 under the original 270 ft dome',
    '8,600 seats around Cremins Court',
    'Nickname: the Thrillerdome',
  ],
};

const PLAIN = 0, BRICK = 1, CW = 2, PANEL = 3, ROOF = 4, DOME = 5, LOUVRE = 6, PAVE = 7, SIGN = 8, SOFFIT = 9, STAIR = 10, LAWN = 11;
const D2R = Math.PI / 180;
const C = [421, -667];                       // dome centre (OSM part w884952820)
// Datums (world y). Pad -6.3 (DEM). Dome: 270 ft span, 50 ft rise from the pad -> sphere R 63.18, crown 8.94.
const PAD = -6.3, RS = 63.18, YSC = PAD + 15.24 - RS;
const Y_RING = -2.7, Y_DRUM = -0.6, Y_F0 = 2.9, Y_F1 = 5.3, Y_RF = 5.05, Y_PL = -2.5;
const Y_CUP0 = 8.2, Y_CUP1 = 10.4, Y_CUP2 = 11.3, R_CUP = 6.5;
const domeY = (r) => YSC + Math.sqrt(RS * RS - r * r);
// Traced 2012 roof edge, west courtyard -> north -> east (research, shifted 1.5 m south for the satellite lean).
const TRACE = [
  [363, -647], [363, -680], [363.5, -690], [368.7, -698.5], [371.5, -708], [375.3, -717.5], [380.1, -725], [384.9, -728.4],
  [390, -729.4], [422, -729.4], [430.7, -727.5], [440, -725], [450, -721], [459.8, -715], [470.9, -706.6], [475.9, -698],
  [477.8, -685], [477.8, -677], [476.8, -665.5], [472.5, -653.5],
].map(([x, z]) => [x, z + 1.5]);
// The rest of the podium (OSM south side) from the wrapper's east end round to the west drum.
const SOUTH = [[463.9, -640.9], [468.9, -635.8], [459.5, -627.2], [455.6, -631.2], [446.1, -624.3], [436.4, -620.2], [436.3, -603.1],
  [426.9, -603.1], [426.9, -599.8], [400, -600.2], [400.3, -615.8], [383, -622.5], [391.6, -629.3]];
const R_DR = 47.6, B_DR0 = 218, B_DR1 = 244;          // west drum arc about C (fits the OSM vertices to 0.2 m)
const SB = [[383, -622.5], [400.3, -615.8], [400, -600.2], [426.9, -599.8], [436.3, -603.1], [436.4, -620.2], [420, -624], [398, -629]];
const CAN = [384, -644], R_CAN = 20.7;                // west canopy ring (SW quadrant, bearings 180..270)
const LUCK = 'w42726645', ZEL = 'w178716337';
const CORNER = [347, -750];                           // 10th St and Fowler St

export async function build(ctx) {
  const { THREE } = ctx;
  const H = ctx.heightAt;
  const L = (h) => ctx.look.lin(h);
  const col = {
    silver: L('#CBD5E0'), soffit: L('#33373C'), panel: L('#5C6B78'), rib: L('#8A9DAB'), brick: L('#9A4E3A'),
    drum: L('#A8B4B6'), dome: L('#C4CED8'), cap: L('#E8ECEE'), louvre: L('#3A4048'), stone: L('#D6D2C6'),
    column: L('#A8A296'), conc: L('#C4BEB2'), pave: L('#A8705C'), ring: L('#7D766B'), roof: L('#C9CCCD'),
    zroof: L('#8F8E88'), lroof: L('#DCDCD6'), hvac: L('#B8BCBE'), pine: L('#2E4026'), pine2: L('#3B5230'),
    lawn: L('#6B9A45'), rail: L('#B8BCC0'), navy: L('#2A2F36'), band: L('#8E979E'), zpanel: L('#B4BEC9'),
    cwGlass: L('#3F84B6'), door: L('#2C5672'), canopyU: L('#9AA3AC'),
  };
  const G = builder();

  // ---------------------------------------------------------------- the wrapper (sections along the roof edge)
  const E = chaikin(TRACE, 2), n = E.length;
  const mIn = [], mc = [];                             // inward miter direction and its length factor per section
  {
    const sN = [];
    for (let i = 0; i < n - 1; i++) {
      const dx = E[i + 1][0] - E[i][0], dz = E[i + 1][1] - E[i][1], l = Math.hypot(dx, dz);
      let nx = -dz / l, nz = dx / l;
      const mx = (E[i][0] + E[i + 1][0]) / 2, mz = (E[i][1] + E[i + 1][1]) / 2;
      if (nx * (C[0] - mx) + nz * (C[1] - mz) < 0) { nx = -nx; nz = -nz; }
      sN.push([nx, nz]);
    }
    for (let i = 0; i < n; i++) {
      const a = sN[Math.max(0, i - 1)], b = sN[Math.min(n - 2, i)];
      let mx = a[0] + b[0], mz = a[1] + b[1];
      const l = Math.hypot(mx, mz); mx /= l; mz /= l;
      mIn.push([mx, mz]); mc.push(Math.max(0.5, mx * b[0] + mz * b[1]));
    }
  }
  const pt = (i, d) => [E[i][0] + (mIn[i][0] * d) / mc[i], E[i][1] + (mIn[i][1] * d) / mc[i]];
  const D_W = 2.6, D_I = 13;
  const Wl = E.map((_, i) => pt(i, D_W)), Wi = E.map((_, i) => pt(i, D_I));
  const uW = [0];
  for (let i = 1; i < n; i++) uW.push(uW[i - 1] + Math.hypot(Wl[i][0] - Wl[i - 1][0], Wl[i][1] - Wl[i - 1][1]));
  const bearing = (x, z) => ((Math.atan2(x - C[0], -(z - C[1])) / D2R) + 360) % 360;
  let yLow = PAD;
  for (const [x, z] of [...E, ...SOUTH]) yLow = Math.min(yLow, H(x, z));
  yLow = Math.min(yLow, H(350, -752)) - 1.5;
  const low = yLow - 1;

  // profile strip between (d0, y0) and (d1, y1) over sections i..i+1; normals from the profile, smooth along the curve
  const strip = (i, d0, y0, d1, y1, c, kind, ky = 0, kz = 0, useU = true) => {
    const no = y1 - y0, ny = d1 - d0, l = Math.hypot(no, ny) || 1;
    const V = [], N = [], K = [];
    for (const [j, d, y] of [[i, d0, y0], [i + 1, d0, y0], [i + 1, d1, y1], [i, d1, y1]]) {
      const p = pt(j, d);
      V.push([p[0], y, p[1]]);
      N.push([(-mIn[j][0] * no) / l, ny / l, (-mIn[j][1] * no) / l]);
      K.push([kind, ky, kz, useU ? uW[j] + 1000 : 0]);
    }
    G.quadNK(V, N, c, K);
  };
  // The NW lobby faces the corner of 10th and Fowler; the stair axis is the outward normal at bearing ~312.
  // O: the wall point whose outward normal looks most directly at the 10th/Fowler corner
  let iO = 0, best = -2;
  for (let i = 0; i < n; i++) {
    const dx = CORNER[0] - Wl[i][0], dz = CORNER[1] - Wl[i][1], l = Math.hypot(dx, dz), d = -(mIn[i][0] * dx + mIn[i][1] * dz) / l;
    if (d > best) { best = d; iO = i; }
  }
  const uO = uW[iO];
  // stair axis frame: s outward from the lobby glass toward the corner, p across
  const O = Wl[iO], ax = -mIn[iO][0], az = -mIn[iO][1], qx = -az, qz = ax;
  const F = (s, p) => [O[0] + ax * s + qx * p, O[1] + az * s + qz * p];
  // PW: terrace and berm half-width; 14 keeps the berms off the 10th St and Fowler St sidewalks at the corner
  const S0 = 14, PW = 14, tread = 0.42;
  // entry terrace sits just above the highest terrain under it (the DEM rises toward the doors)
  let Y_T = -8;
  for (let s = 0; s <= S0; s++) for (let p = -PW; p <= PW; p += 2) Y_T = Math.max(Y_T, H(...F(s, p)) + 0.12);
  for (let i = 0; i < n - 1; i++) {
    // fascia: bottom bevel, face, top bevel, cap, step down to the membrane
    strip(i, 0.45, Y_F0, 0, Y_F0 + 0.45, col.silver, PANEL, 3.0, 2);
    strip(i, 0, Y_F0 + 0.45, 0, Y_F1 - 0.45, col.silver, PANEL, 3.0, 2);
    strip(i, 0, Y_F1 - 0.45, 0.45, Y_F1, col.silver, PANEL, 3.0, 2);
    strip(i, 0.45, Y_F1, 1.2, Y_F1, col.silver, PLAIN);
    strip(i, 1.2, Y_F1, 1.2, Y_RF, col.silver, PLAIN);
    strip(i, 1.2, Y_RF, D_I, Y_RF, col.roof, ROOF, 0, 0, false);
    strip(i, D_I, Y_RF, D_I, Y_RING - 0.1, col.drum, PANEL, 3.0);
    strip(i, D_W, Y_F0, 0.45, Y_F0, col.soffit, SOFFIT);
    // wall under the soffit
    if (Math.abs((uW[i] + uW[i + 1]) / 2 - uO) < 25) {
      strip(i, D_W, yLow, D_W, Y_F0 + 0.02, col.cwGlass, CW, 0, Y_T);
    } else {
      strip(i, D_W, yLow, D_W, Y_PL, col.brick, BRICK, 1);
      // dark slate panel only behind the GT panels; ribbed silver band elsewhere (hgor_54W, c_main_corner)
      const um = (uW[i] + uW[i + 1]) / 2, nearGT = Math.abs(Math.abs(um - uO) - 30) < 8;
      if (nearGT) strip(i, D_W, Y_PL, D_W, 0.3, col.panel, PANEL, 2.4, 0);
      strip(i, D_W, nearGT ? 0.3 : Y_PL, D_W, Y_F0 + 0.02, col.rib, PANEL, 6.0, 1);
    }
  }
  // end caps
  for (const [i, j] of [[0, 1], [n - 1, n - 2]]) {
    const tx = E[i][0] - E[j][0], tz = E[i][1] - E[j][1], tl = Math.hypot(tx, tz), nn = [tx / tl, 0, tz / tl];
    const P = (d, y) => { const p = pt(i, d); return [p[0], y, p[1]]; };
    G.poly([P(D_W, yLow), P(D_I, yLow), P(D_I, Y_PL), P(D_W, Y_PL)], nn, col.brick, [BRICK]);
    G.poly([P(D_W, Y_PL), P(D_I, Y_PL), P(D_I, Y_F0), P(D_W, Y_F0)], nn, col.rib, [PANEL, 6.0, 1]);
    G.poly([P(D_W, Y_F0), P(D_I, Y_F0), P(D_I, Y_RF), P(D_W, Y_RF)], nn, col.silver, [PLAIN]);
    G.poly([P(0, Y_F0), P(D_W, Y_F0), P(D_W, Y_F1), P(1.2, Y_F1), P(0, Y_F1 - 0.45), P(0, Y_F0 + 0.45)], nn, col.silver, [PLAIN]);
  }

  // GT panels (plain letters, no logo): dark navy boxes standing proud of the wall, north (10th St) and west (Fowler).
  const gtPanel = (u0, hl, y0, y1, ticket = false) => {   // u0: distance along the wall from the courtyard end
    let i = 0;
    for (let k = 0; k < n - 1; k++) if (Math.abs(uW[k] - u0) < Math.abs(uW[i] - u0)) i = k;
    const [cx, cz] = Wl[i], tx = Wl[i + 1][0] - Wl[i][0], tz = Wl[i + 1][1] - Wl[i][1], tl = Math.hypot(tx, tz);
    const ox = -mIn[i][0], oz = -mIn[i][1];
    let rx = tx / tl, rz = tz / tl;
    // viewer faces -o; their right is (o.z, -o.x)
    if (rx * oz - rz * ox < 0) { rx = -rx; rz = -rz; }
    const c0 = [cx - ox * 0.3, cz - oz * 0.3];
    const Pt = (s, d) => [c0[0] + rx * s + ox * d, c0[1] + rz * s + oz * d];
    const a = Pt(-hl, 1.0), bb = Pt(hl, 1.0), a0 = Pt(-hl, 0), b0p = Pt(hl, 0);
    G.quadNK([[a[0], y0, a[1]], [bb[0], y0, bb[1]], [bb[0], y1, bb[1]], [a[0], y1, a[1]]], [[ox, 0, oz], [ox, 0, oz], [ox, 0, oz], [ox, 0, oz]], col.navy,
      [[SIGN, 1, 0, 0], [SIGN, 1, 0.5, 0], [SIGN, 1, 0.5, 0.5], [SIGN, 1, 0, 0.5]]);
    G.poly([[a0[0], y0, a0[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [a0[0], y1, a0[1]]], [-rx, 0, -rz], col.navy, [PLAIN]);
    G.poly([[b0p[0], y0, b0p[1]], [bb[0], y0, bb[1]], [bb[0], y1, bb[1]], [b0p[0], y1, b0p[1]]], [rx, 0, rz], col.navy, [PLAIN]);
    G.poly([[a0[0], y1, a0[1]], [b0p[0], y1, b0p[1]], [bb[0], y1, bb[1]], [a[0], y1, a[1]]], [0, 1, 0], col.navy, [PLAIN]);
    G.poly([[a0[0], y0, a0[1]], [b0p[0], y0, b0p[1]], [bb[0], y0, bb[1]], [a[0], y0, a[1]]], [0, -1, 0], col.navy, [PLAIN]);
    if (ticket) {
      // TICKET OFFICE in metal letters on the brick below
      const l = Pt(-2.6, 0.42), r = Pt(2.6, 0.42), t0 = Y_PL - 0.95, t1 = Y_PL - 0.55, on = [ox, 0, oz];
      G.quadNK([[l[0], t0, l[1]], [r[0], t0, r[1]], [r[0], t1, r[1]], [l[0], t1, l[1]]], [on, on, on, on], col.brick,
        [[SIGN, 0, 0.2, 0.625], [SIGN, 0, 0.8, 0.625], [SIGN, 0, 0.8, 0.75], [SIGN, 0, 0.2, 0.75]]);
    }
  };
  gtPanel(uO + 30, 4.6, -2.2, 2.4, true);   // 10th St side, just east of the lobby glass (hgor_54W)
  gtPanel(uO - 30, 4.6, -3.2, 1.4);   // Fowler side, just south of the glass (c_main_corner)

  // ---------------------------------------------------------------- podium (ring roof) and the south blocks
  const drumPts = [];
  for (let k = 0; k <= 8; k++) { const b = (B_DR0 + ((B_DR1 - B_DR0) * k) / 8) * D2R; drumPts.push([C[0] + R_DR * Math.sin(b), C[1] - R_DR * Math.cos(b)]); }
  const OUT = [...Wl, ...SOUTH, ...drumPts.slice(1)];
  const nW = Wl.length, nS = SOUTH.length;
  G.hpoly(OUT.flat(), Y_RING, true, col.ring, [ROOF]);
  const outFlip = signedArea(OUT) < 0;
  for (let i = nW - 1; i < OUT.length; i++) {
    const a = OUT[i], b = OUT[(i + 1) % OUT.length];
    const iDrum = i >= nW + nS - 1 && i < OUT.length - 1;
    const [p, q] = outFlip ? [b, a] : [a, b];   // G.wall faces (dz, -dx): outward on positive-area rings
    if (iDrum) {
      G.wall(p[0], p[1], q[0], q[1], yLow, Y_DRUM, col.drum, [PANEL, 2.0, 0]);
    } else {
      G.wall(p[0], p[1], q[0], q[1], yLow, Y_RING + 0.6, col.brick, [BRICK]);
    }
  }
  // drum: storefront and WEST ENTRANCE band (curved strips just proud of the wall)
  const yC = H(380, -642);
  // u along the arc in metres via vK.w (the shader's normal-based u sweeps far too fast on a curved strip)
  const L_SF = (R_DR + 0.04) * 18 * D2R;
  arcStrip(G, C, R_DR + 0.04, 222, 240, yC - 0.1, yC + 3.0, col.cwGlass, (s, t) => [CW, 1, yC, 1000 + s * L_SF], 6);
  arcStrip(G, C, R_DR + 0.05, 222, 240, yC + 3.45, yC + 4.25, col.band, (s, t) => [SIGN, 0, 0.12 + 0.76 * s, 0.75 + 0.125 * t], 6);
  arcFlat(G, C, R_DR - 0.4, R_DR, B_DR0, B_DR1, Y_DRUM, 1, col.stone, [PLAIN], 8);
  arcWall(G, C, R_DR - 0.4, B_DR0, B_DR1, Y_RING - 0.05, Y_DRUM, -1, col.drum, [PANEL, 2.0, 0], 8);
  // south brick block with a silver top band (c_west_entrance, right)
  const sb = offsetFlat(SB, -0.05);
  prism(G, sb, yLow, [[yLow, 0.4, col.brick, [BRICK]], [0.4, 1.9, col.silver, [PANEL, 3.0, 0]]], 1.7, col.roof);
  // Luck connector and Zelnak from their OSM outlines, seated on their pads
  const bLuck = ctx.world.buildings.find((b) => b.id === LUCK), bZel = ctx.world.buildings.find((b) => b.id === ZEL);
  if (bLuck) {
    const r = offsetFlat(toPts(bLuck.ring), -0.06), y0 = bLuck.y0 - 1.5, top = bLuck.pad + 9;
    prism(G, r, y0, [[y0, top - 2.2, col.brick, [BRICK]], [top - 2.2, top - 1.6, col.stone, [PLAIN]], [top - 1.6, top, col.brick, [BRICK]]], top, col.lroof);
  }
  let zTop = 9.6;
  if (bZel) {
    const r = offsetFlat(toPts(bZel.ring), -0.1), y0 = bZel.y0 - 1.5, top = bZel.pad + 13;
    zTop = top;
    prism(G, r, y0, [[y0, bZel.pad + 3.6, col.brick, [BRICK]], [bZel.pad + 3.6, top - 3.4, col.zpanel, [PANEL, 3.0, 0]],
      [top - 3.4, top - 1.4, col.cwGlass, [CW, 2, 0]], [top - 1.4, top, col.zpanel, [PANEL, 3.0, 0]]], top, col.zroof);
  }

  // ---------------------------------------------------------------- dome and cupola
  const NSEC = 64, radii = [37.2, 34, 30.5, 27, 23.5, 20, 16.5, 13, 10, 7.5, 6.0];
  const dv = (r, a) => { const y = domeY(r), x = C[0] + r * Math.sin(a), z = C[1] - r * Math.cos(a); return [[x, y, z], [(x - C[0]) / RS, (y - YSC) / RS, (z - C[1]) / RS]]; };
  for (let k = 0; k < radii.length - 1; k++) {
    for (let s = 0; s < NSEC; s++) {
      const a0 = (s / NSEC) * Math.PI * 2, a1 = ((s + 1) / NSEC) * Math.PI * 2;
      const [p00, n00] = dv(radii[k], a0), [p01, n01] = dv(radii[k], a1), [p11, n11] = dv(radii[k + 1], a1), [p10, n10] = dv(radii[k + 1], a0);
      G.quadNK([p00, p01, p11, p10], [n00, n01, n11, n10], col.dome, [[DOME], [DOME], [DOME], [DOME]]);
    }
  }
  G.cyl(C[0], C[1], R_CUP, Y_CUP0, Y_CUP1, 16, col.louvre, [LOUVRE]);
  G.cyl(C[0], C[1], R_CUP + 0.45, Y_CUP1 - 0.35, Y_CUP1, 16, col.cap, [PLAIN]);
  G.cone(C[0], C[1], Y_CUP1, Y_CUP2, R_CUP + 0.45, 16, col.cap);

  // HVAC units on the ring roof (aerial)
  for (const [b, r, w, d, h] of [[255, 41, 4, 2.5, 1.6], [300, 42, 3, 2, 1.4], [350, 41.5, 5, 2.5, 1.8], [20, 42, 3, 2, 1.4], [55, 40.5, 4, 3, 1.8],
    [85, 40, 3, 2.5, 1.5], [118, 40, 5, 3, 2.0], [150, 39.5, 3, 2, 1.4], [205, 40, 4, 2.5, 1.6]]) {
    const a = b * D2R, x = C[0] + r * Math.sin(a), z = C[1] - r * Math.cos(a);
    G.box(x, z, Math.cos(a), Math.sin(a), w / 2, d / 2, Y_RING - 0.05, Y_RING + h, col.hvac, [PANEL, 1.0, 0]);
  }

  // ---------------------------------------------------------------- the west canopy ring and courtyard
  const yCan = H(CAN[0], CAN[1]), ySof = yC + 5.8, yTop = yC + 7.3;
  const B0 = 181, B1 = 269;
  arcWall(G, CAN, R_CAN + 0.65, B0, B1, ySof, yTop, 1, col.silver, [PANEL, 3.0, 2], 24);
  arcWall(G, CAN, R_CAN - 0.65, B0, B1, ySof, yTop, -1, col.silver, [PANEL, 3.0, 2], 24);
  arcFlat(G, CAN, R_CAN - 0.65, R_CAN + 0.65, B0, B1, yTop, 1, col.silver, [PLAIN], 24);
  arcFlat(G, CAN, R_CAN - 0.65, R_CAN + 0.65, B0, B1, ySof, -1, col.canopyU, [SOFFIT, 1], 24);
  for (const b of [B0, B1]) {
    const a = b * D2R, ti = [Math.cos(a), Math.sin(a)], s = b === B0 ? -1 : 1;
    const P = (r, y) => [CAN[0] + r * Math.sin(a), y, CAN[1] - r * Math.cos(a)];
    G.poly([P(R_CAN - 0.65, ySof), P(R_CAN + 0.65, ySof), P(R_CAN + 0.65, yTop), P(R_CAN - 0.65, yTop)], [ti[0] * s, 0, ti[1] * s], col.silver, [PLAIN]);
  }
  const canCols = [];
  for (const b of [193, 217, 241, 264]) {
    const a = b * D2R, x = CAN[0] + R_CAN * Math.sin(a), z = CAN[1] - R_CAN * Math.cos(a);
    G.cyl(x, z, 0.38, H(x, z) - 0.4, ySof + 0.02, 10, col.column, [PLAIN]);
    canCols.push([x, z]);
  }
  // courtyard paving: light concrete squares in a red-brick grid (ground-following, +12 cm)
  const inYard = (x, z) => (Math.hypot(x - CAN[0], z - CAN[1]) < R_CAN + 2.5 && x < 395) || (x > 348.5 && x < 368 && z > -652 && z < -624);
  groundGrid(G, H, inYard, 348, CAN[1] - 24, CAN[0] + 12, CAN[1] + 24, 3, col.conc, [PAVE, 0]);
  // WILLIAM ALEXANDER COURTYARD sign wall and its seat wall, in front of the south brick block (c_west_entrance, c_courtyard)
  const walls = [];
  const wallBox = (a, b, t, top, cap) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
    const y0 = Math.min(H(...a), H(...b), H(cx, cz)) - 0.2;
    G.box(cx, cz, ux, uz, l / 2, t / 2, y0, top - cap, col.brick, [BRICK]);
    G.box(cx, cz, ux, uz, l / 2 + 0.04, t / 2 + 0.04, top - cap, top, col.stone, [PLAIN]);
    walls.push({ c: [cx, cz], u: [ux, uz], hl: l / 2 + 0.04, hw: t / 2 + 0.04, top });
    return { cx, cz, ux, uz, l };
  };
  {
    const w = wallBox([387, -627.6], [395.5, -631.2], 0.6, yC + 2.6, 0.12);
    // stone panel on the courtyard (NW) face; viewer faces -o, their right is (o.z, -o.x)
    let ox = -w.uz, oz = w.ux;
    if (ox * (CAN[0] - w.cx) + oz * (CAN[1] - w.cz) < 0) { ox = -ox; oz = -oz; }
    const rx = oz, rz = -ox, d = 0.34, on = [ox, 0, oz];
    const Q = (sx, y) => [w.cx + ox * d + rx * sx, y, w.cz + oz * d + rz * sx];
    G.poly([Q(-1.3, yC + 1.5), Q(1.3, yC + 1.5), Q(1.3, yC + 2.1), Q(-1.3, yC + 2.1)], on, col.band, [PLAIN]);   // grey stone panel, light letters
    const t0 = yC + 1.68, t1 = yC + 1.92;
    G.quadNK([Q(-1.2, t0), Q(1.2, t0), Q(1.2, t1), Q(-1.2, t1)].map(([x, y, z]) => [x + ox * 0.01, y, z + oz * 0.01]), [on, on, on, on], col.band,
      [[SIGN, 0, 0.02, 0.5], [SIGN, 0, 0.98, 0.5], [SIGN, 0, 0.98, 0.625], [SIGN, 0, 0.02, 0.625]]);
    wallBox([387, -627.6], [380.5, -625], 0.5, H(384, -626.3) + 0.5, 0.1);
  }

  // ---------------------------------------------------------------- the grand stair, terrace and corner plaza
  const V3 = (s, p, y) => { const [x, z] = F(s, p); return [x, y, z]; };
  // Lift the flight until no tread is under the DEM anywhere across its width (sampled at the outer edge too),
  // with the step count held fixed while lifting, then re-derived until it settles.
  let yBot = H(...F(S0 + 9, 0)), nStep = 0;
  for (let k = 0; k < 6; k++) {
    const n = Math.max(4, Math.round((Y_T - yBot) / 0.16));
    if (n === nStep) break;
    nStep = n;
    for (let i = 0; i < n; i++) {
      const w = 9 + (3 * (i + 1)) / n;
      let h = -99;
      for (const s of [S0 + i * tread + 0.02, S0 + (i + 1) * tread - 0.02]) for (let p = -w; p <= w + 1e-6; p += w / 12) h = Math.max(h, H(...F(s, p)) + 0.03);
      yBot = Math.max(yBot, Y_T - ((Y_T - h) * n) / (i + 1));
    }
  }
  const rise = (Y_T - yBot) / nStep, S1 = S0 + nStep * tread;
  const hw = (s) => 9 + (3 * (s - S0)) / (S1 - S0);
  // terrace slab
  G.poly([V3(-8, -PW, Y_T), V3(S0, -PW, Y_T), V3(S0, PW, Y_T), V3(-8, PW, Y_T)], [0, 1, 0], col.conc, [PAVE, 2]);
  for (const [s0, p0, s1, p1, nx, nz] of [[S0, -PW, S0, PW, ax, az], [-8, -PW, S0, -PW, -qx, -qz], [-8, PW, S0, PW, qx, qz]])
    G.poly([V3(s0, p0, yLow), V3(s1, p1, yLow), V3(s1, p1, Y_T), V3(s0, p0, Y_T)], [nx, 0, nz], col.conc, [PLAIN]);
  // the door you go in by (landmarks/interiors.js): two glass leaves with handles in a dark frame, a hand in front of the painted ones
  G.box(...F(0.1, 0), qx, qz, 1.95, 0.12, Y_T, Y_T + 2.85, col.navy, [PLAIN]);
  for (const sd of [-1, 1]) {
    G.poly([V3(0.23, sd * 0.07, Y_T + 0.14), V3(0.23, sd * 1.78, Y_T + 0.14), V3(0.23, sd * 1.78, Y_T + 2.45), V3(0.23, sd * 0.07, Y_T + 2.45)], [ax, 0, az], col.door, [PLAIN, 0.42]);
    G.rod(V3(0.3, sd * 0.24, Y_T + 0.8), V3(0.3, sd * 0.24, Y_T + 1.6), 0.03, 4, col.rail, [PLAIN, 0.5]);
  }
  // steps
  for (let i = 0; i < nStep; i++) {
    const s0 = S0 + i * tread, s1 = s0 + tread, yt = Y_T - (i + 1) * rise, w0 = hw(s0), w1 = hw(s1);
    G.poly([V3(s0, -w0, yt + rise + 0.005), V3(s0, w0, yt + rise + 0.005), V3(s0, w0, yt), V3(s0, -w0, yt)], [ax, 0, az], col.conc, [STAIR, 1]);
    G.poly([V3(s0, -w0, yt), V3(s0, w0, yt), V3(s1, w1, yt), V3(s1, -w1, yt)], [0, 1, 0], col.conc, [STAIR, 0]);
  }
  // cheek walls and the raised lawn berms with clipped pines
  const yB = (s) => Y_T + 0.3 + ((yBot + 0.7 - Y_T - 0.3) * (s - S0)) / (S1 - S0);
  for (const sd of [-1, 1]) {
    const c0 = hw(S0) + 0.1, c1 = hw(S1) + 0.1, e0 = c0 + 0.4, e1 = c1 + 0.4;
    G.poly([V3(S0, sd * c0, yLow), V3(S1, sd * c1, yLow), V3(S1, sd * c1, yB(S1) + 0.15), V3(S0, sd * c0, yB(S0) + 0.15)], [-qx * sd, 0, -qz * sd], col.conc, [PLAIN]);
    G.poly([V3(S0, sd * c0, yB(S0) + 0.15), V3(S1, sd * c1, yB(S1) + 0.15), V3(S1, sd * e1, yB(S1) + 0.15), V3(S0, sd * e0, yB(S0) + 0.15)], [0, 1, 0], col.conc, [PLAIN]);
    G.poly([V3(S0, sd * e0, yB(S0)), V3(S1, sd * e1, yB(S1)), V3(S1, sd * PW, yB(S1)), V3(S0, sd * PW, yB(S0))], [0, 1, 0], col.lawn, [LAWN]);
    G.poly([V3(S1, sd * c1, yLow), V3(S1, sd * PW, yLow), V3(S1, sd * PW, yB(S1)), V3(S1, sd * c1, yB(S1) + 0.15)], [ax, 0, az], col.conc, [PLAIN]);
    G.poly([V3(S0, sd * PW, yLow), V3(S1, sd * PW, yLow), V3(S1, sd * PW, yB(S1)), V3(S0, sd * PW, yB(S0))], [qx * sd, 0, qz * sd], col.conc, [PLAIN]);
    for (const [s, p, h] of [[S0 + 2, 11.5, 5.0], [S0 + 4.5, 12.6, 4.2], [S1 - 1.5, 13.3, 4.6], [S0 + 0.8, 13.2, 3.6]]) {
      const [x, z] = F(s, sd * p), y = yB(s);
      G.cone(x, z, y + 0.4, y + h * 0.65, h * 0.42, 7, col.pine);
      G.cone(x, z, y + h * 0.45, y + h, h * 0.3, 7, col.pine2);
    }
  }
  // stainless centre rail
  for (const p of [-0.06, 0.06]) G.rod(V3(S0 - 0.2, p, Y_T + 0.95), V3(S1, p, yBot + 0.95), 0.03, 4, col.rail, [PLAIN]);
  for (let s = S0; s <= S1 + 0.01; s += (S1 - S0) / 3) {
    const y = Y_T + ((yBot - Y_T) * (s - S0)) / (S1 - S0);
    G.rod(V3(s, 0, y - 0.05), V3(s, 0, y + 0.95), 0.025, 4, col.rail, [PLAIN]);
  }
  // corner plaza: brick herringbone, ground-following (+12 cm)
  {
    // runs from the stair foot to the 10th / Fowler sidewalks (hgor_01, hgor_02); clipped at the curbs (x 349.5, z -746.5)
    const N1 = 12, N2 = 14, sA = S1, sB = S1 + 20, X0 = 349.5, Z0 = -746.5;
    for (let i = 0; i < N1; i++) for (let j = 0; j < N2; j++) {
      const s0 = sA + ((sB - sA) * i) / N1, s1 = sA + ((sB - sA) * (i + 1)) / N1, p0 = -24 + (48 * j) / N2, p1 = -24 + (48 * (j + 1)) / N2;
      if (![[s0, p0], [s1, p0], [s1, p1], [s0, p1]].some(([s, p]) => { const [x, z] = F(s, p); return x > X0 && z > Z0; })) continue;
      const v = (s, p) => { let [x, z] = F(s, p); x = Math.max(x, X0); z = Math.max(z, Z0); return [x, Math.max(H(x, z), i === 0 && s === sA ? yBot : -99) + 0.12, z]; };
      G.poly([v(s0, p0), v(s1, p0), v(s1, p1), v(s0, p1)], [0, 1, 0], col.pave, [PAVE, 1]);
    }
  }

  // ---------------------------------------------------------------- mesh
  const atlas = makeAtlas(THREE);
  const mat = ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: FRAG_PARS,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uAtlas: { value: atlas }, uSignU: { value: new THREE.Vector2(uO, 15.0) },
      uGlassLo: { value: ctx.look.linV('#245A86') }, uGlassHi: { value: ctx.look.linV('#6FA6CF') }, uMull: { value: ctx.look.linV('#22303D') },
      uMortar: { value: ctx.look.linV('#B9AFA2') }, uSilver: { value: ctx.look.linV('#D9E0E6') }, uGold: { value: ctx.look.linV('#EAAA00') },
      uDark: { value: ctx.look.linV('#4A4F55') }, uConc: { value: ctx.look.linV('#C4BEB2') }, uBrickP: { value: ctx.look.linV('#A8604C') },
    },
  });
  const mesh = new THREE.Mesh(G.build(THREE), mat);
  mesh.matrixAutoUpdate = false;
  mesh.name = 'mccamish';
  const group = new THREE.Group();
  group.add(mesh);
  ctx.castShadow(group);

  // ---------------------------------------------------------------- collision (ids 'mccamish:...')
  const c = ctx.collide, flat = (p) => new Float32Array(p.flat());
  c.addPolygon(flat(OUT), { top: Y_RING, bottom: low, id: 'mccamish:podium' });
  c.addPolygon(flat([...Wl, ...Wi.slice().reverse()]), { top: Y_RF, bottom: low, id: 'mccamish:wrapper' });
  c.addPolygon(flat([...E, ...Wl.slice().reverse()]), { top: Y_F1, bottom: Y_F0, id: 'mccamish:fascia' });
  for (const r of [36.5, 32, 27, 22, 17, 12, R_CUP + 0.45]) c.addCircle(C[0], C[1], r, { top: r > R_CUP + 1 ? domeY(r + 2.5) : Y_CUP2, bottom: low, id: 'mccamish:dome' });
  c.addPolygon(flat(sb), { top: 1.7, bottom: low, id: 'mccamish:south' });
  if (bLuck) c.addPolygon(bLuck.ring, { top: bLuck.pad + 9, bottom: low, id: 'mccamish:luck' });
  if (bZel) c.addPolygon(bZel.ring, { top: zTop, bottom: low, id: 'mccamish:zelnak' });
  c.addPolygon(flat([F(-8, -PW), F(S0, -PW), F(S0, PW), F(-8, PW)]), { top: Y_T, bottom: low, id: 'mccamish:terrace' });
  for (let i = 0; i < nStep; i++) {
    const s0 = S0 + i * tread, s1 = s0 + tread;
    c.addPolygon(flat([F(s0, -hw(s0)), F(s1, -hw(s1)), F(s1, hw(s1)), F(s0, hw(s0))]), { top: Y_T - (i + 1) * rise, bottom: low, id: 'mccamish:stair' });
  }
  for (const sd of [-1, 1]) {
    const c0 = hw(S0) + 0.1, c1 = hw(S1) + 0.1;
    c.addPolygon(flat([F(S0, sd * c0), F(S1, sd * c1), F(S1, sd * PW), F(S0, sd * PW)]), { top: yB(S0), bottom: low, id: 'mccamish:berm', walkable: false });
  }
  for (const { c: [cx, cz], u: [ux, uz], hl, hw: hd, top } of walls) {
    const P = (a, b) => [cx + ux * a - uz * b, cz + uz * a + ux * b];
    c.addPolygon(flat([P(-hl, -hd), P(hl, -hd), P(hl, hd), P(-hl, hd)]), { top, bottom: low, id: 'mccamish:signwall', walkable: false });
  }
  for (const [x, z] of canCols) c.addCircle(x, z, 0.4, { top: ySof, bottom: low, id: 'mccamish:column', walkable: false });
  for (let k = 0; k < 6; k++) {
    const b0 = B0 + ((B1 - B0) * k) / 6, b1 = B0 + ((B1 - B0) * (k + 1)) / 6;
    c.addPolygon(flat([...arcPts(CAN, R_CAN - 0.65, b0, b1, 3), ...arcPts(CAN, R_CAN + 0.65, b1, b0, 3)]), { top: yTop, bottom: ySof, id: 'mccamish:canopy' });
  }

  // ---------------------------------------------------------------- trees stay off the new wrapper, stair, plaza and courtyard
  ctx.treeless.push(
    flat([...E, ...SOUTH, ...drumPts.slice(1)]),
    flat([F(-8, -PW - 1), F(S1 + 21, -PW - 1), F(S1 + 21, PW + 1), F(-8, PW + 1)]),
    flat(arcPts(CAN, R_CAN + 2.5, 0, 360, 24).slice(0, 24)),
    flat([[348, -652], [368, -652], [368, -624], [348, -624]]),
  );
  if (bLuck) ctx.treeless.push(bLuck.ring);
  if (bZel) ctx.treeless.push(bZel.ring);
  return group;
}

// ------------------------------------------------------------------ helpers
function chaikin(p, it) {
  for (let k = 0; k < it; k++) {
    const q = [p[0]];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1];
      q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    q.push(p[p.length - 1]);
    p = q;
  }
  return p;
}
const toPts = (r) => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([r[i], r[i + 1]]); return o; };
function signedArea(r) { let a = 0; for (let i = 0; i < r.length; i++) { const j = (i + 1) % r.length; a += r[i][0] * r[j][1] - r[j][0] * r[i][1]; } return a * 0.5; }
// Miter offset of a ring of [x, z] points; d > 0 moves into the solid, d < 0 out.
function offsetFlat(ring, d) {
  const r = signedArea(ring) > 0 ? ring : [...ring].reverse(), n = r.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = r[(i + n - 1) % n], q = r[(i + 1) % n], [x, z] = r[i];
    let e0x = x - p[0], e0z = z - p[1], e1x = q[0] - x, e1z = q[1] - z;
    const l0 = Math.hypot(e0x, e0z) || 1, l1 = Math.hypot(e1x, e1z) || 1;
    e0x /= l0; e0z /= l0; e1x /= l1; e1z /= l1;
    let mx = -e0z - e1z, mz = e0x + e1x;
    const ml = Math.hypot(mx, mz);
    if (ml < 1e-6) { mx = -e0z; mz = e0x; } else { mx /= ml; mz /= ml; }
    const c = Math.max(mx * -e0z + mz * e0x, 0.34);
    out.push([x + (mx * d) / c, z + (mz * d) / c]);
  }
  return out;
}
// walls in bands + flat roof over a ring of [x, z] points
function prism(G, ring, y0, bands, top, roofCol) {
  const r = signedArea(ring) > 0 ? ring : [...ring].reverse(), n = r.length;
  for (let i = 0; i < n; i++) {
    const a = r[i], b = r[(i + 1) % n];
    for (const [b0, b1, c, k] of bands) G.wall(a[0], a[1], b[0], b[1], b0, b1, c, k);
  }
  G.hpoly(r.flat(), top, true, roofCol, [ROOF]);
}
const AP = (cen, R, b) => [cen[0] + R * Math.sin(b * D2R), cen[1] - R * Math.cos(b * D2R)];
function arcPts(cen, R, b0, b1, n) { const o = []; for (let i = 0; i <= n; i++) o.push(AP(cen, R, b0 + ((b1 - b0) * i) / n)); return o; }
// curved wall at radius R over bearings b0..b1 (deg); dir 1 faces out
function arcWall(G, cen, R, b0, b1, y0, y1, dir, c, k, n) {
  for (let i = 0; i < n; i++) {
    const ba = b0 + ((b1 - b0) * i) / n, bb = b0 + ((b1 - b0) * (i + 1)) / n, [ax, az] = AP(cen, R, ba), [bx, bz] = AP(cen, R, bb);
    const na = [Math.sin(ba * D2R) * dir, 0, -Math.cos(ba * D2R) * dir], nb = [Math.sin(bb * D2R) * dir, 0, -Math.cos(bb * D2R) * dir];
    G.quadNK([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [na, nb, nb, na], c, [k, k, k, k]);
  }
}
// curved strip facing out with per-vertex k from (s, t): s runs left to right as seen from outside, t bottom to top
function arcStrip(G, cen, R, b0, b1, y0, y1, c, kf, n) {
  for (let i = 0; i < n; i++) {
    const ba = b0 + ((b1 - b0) * i) / n, bb = b0 + ((b1 - b0) * (i + 1)) / n, [ax, az] = AP(cen, R, ba), [bx, bz] = AP(cen, R, bb);
    const sa = 1 - i / n, sb = 1 - (i + 1) / n;
    const na = [Math.sin(ba * D2R), 0, -Math.cos(ba * D2R)], nb = [Math.sin(bb * D2R), 0, -Math.cos(bb * D2R)];
    G.quadNK([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [na, nb, nb, na], c, [kf(sa, 0), kf(sb, 0), kf(sb, 1), kf(sa, 1)]);
  }
}
// flat annular strip; up 1 faces up
function arcFlat(G, cen, R0, R1, b0, b1, y, up, c, k, n) {
  for (let i = 0; i < n; i++) {
    const ba = b0 + ((b1 - b0) * i) / n, bb = b0 + ((b1 - b0) * (i + 1)) / n;
    const p = [AP(cen, R0, ba), AP(cen, R0, bb), AP(cen, R1, bb), AP(cen, R1, ba)].map(([x, z]) => [x, y, z]);
    G.poly(p, [0, up, 0], c, k);
  }
}
// ground-following paving over a box, kept where keep(x, z)
function groundGrid(G, H, keep, x0, z0, x1, z1, step, c, k) {
  for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) {
    if (!keep(x + step / 2, z + step / 2)) continue;
    const v = (px, pz) => [px, H(px, pz) + 0.12, pz];
    G.poly([v(x, z), v(x + step, z), v(x + step, z + step), v(x, z + step)], [0, 1, 0], c, k);
  }
}

// Mask atlas (red): rows of plain capitals, and a GT block (bottom-left, 2:1) for the panels.
function makeAtlas(THREE) {
  const W = 1024, cv = document.createElement('canvas');
  cv.width = W; cv.height = 512;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, W, 512);
  g.fillStyle = '#f00'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const row = (text, y, px, maxW) => {
    g.font = `600 ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
    g.setTransform(Math.min(1, maxW / g.measureText(text).width), 0, 0, 1, W / 2, y);
    g.fillText(text, 0, 0);
    g.setTransform(1, 0, 0, 1, 0, 0);
  };
  row('McCAMISH PAVILION', 33, 50, 980);
  row('WEST ENTRANCE', 97, 50, 980);
  row('TICKET OFFICE', 161, 50, 980);
  row('WILLIAM ALEXANDER COURTYARD', 225, 46, 1000);
  g.font = '800 236px "Helvetica Neue", Helvetica, Arial, sans-serif';
  g.fillText('GT', 256, 392);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 4;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// ------------------------------------------------------------------ shader
const FRAG_PARS = /* glsl */ `
varying vec4 vK;
uniform sampler2D uAtlas;
uniform vec2 uSignU;
uniform vec3 uGlassLo, uGlassHi, uMull, uMortar, uSilver, uGold, uDark, uConc, uBrickP;
const vec2 DC = vec2(${C[0].toFixed(1)}, ${C[1].toFixed(1)});
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float gridD(float x, float s) { float f = fract(x / s); return min(f, 1.0 - f) * s; }
`;

const FRAG_MAIN = /* glsl */ `
float kind = floor(vK.x + 0.5);
vec3 P = vWorld;
vec2 tg = normalize(vec2(n.z, -n.x) + vec2(1e-5, 0.0));
float u = vK.w > 500.0 ? vK.w - 1000.0 : dot(P.xz, tg);
float au = max(fwidth(u), 1e-4), ay = max(fwidth(P.y), 1e-4);
vec3 base = vColor;
float glow = 0.0;
vec3 glowC = vec3(1.0, 0.84, 0.6);
if (kind < 0.5) {
  albedo = base * (0.94 + 0.08 * vnoise(P.xz * 0.5 + P.y * 0.4));
  glow = vK.y;
} else if (kind < 1.5) {
  // brick: running bond, faded to the average when courses are sub-pixel
  float c = P.y / 0.0677, row = floor(c);
  float bu = u / 0.203 + 0.5 * mod(row, 2.0);
  float fineB = clamp(0.35 / max(fwidth(c), 1e-4) - 0.25, 0.0, 1.0);
  vec3 br = base * (0.92 + 0.14 * vnoise(vec2(u * 0.3, P.y * 0.35)));
  vec3 brD = br * (0.86 + 0.26 * hash2(vec2(floor(bu), row)));
  float joint = max(thin(gridD(c, 1.0) * 0.0677, 0.005, ay), thin(gridD(bu, 1.0) * 0.203, 0.005, au));
  brD = mix(brD, uMortar, joint * 0.85);
  albedo = mix(mix(br, uMortar, 0.06), brD, fineB);
  if (vK.y > 0.5) {
    // wrapper plinth: tall dark openings between brick piers, thin dark frames (hgor_54W)
    float bi = floor(u / 3.6 + 0.5), px = gridD(u, 3.6);
    float on = step(0.15, hash2(vec2(bi, 5.0)));
    float win = on * inside(px, -0.7, 0.7, au) * inside(P.y, -5.6, -3.3, ay);
    float fr = on * inside(px, -0.8, 0.8, au) * inside(P.y, -5.7, -3.2, ay) - win;
    albedo = mix(albedo, uMull, clamp(fr, 0.0, 1.0));
    albedo = mix(albedo, uGlassLo * 0.45 + uHorizon * 0.05, win);
    glow = win * step(hash2(vec2(bi, 9.0)), 0.6) * 0.7;
  }
} else if (kind < 2.5) {
  // glass. mode 0: NW lobby (doors, dark sign band, two storeys of reflective blue grid); 1: storefront; 2: clerestory
  float mode = floor(vK.y + 0.5);
  float fy = P.y - vK.z;
  float mul = thin(gridD(u, 1.5), 0.05, au);
  if (mode < 0.5) {
    float up = fy - 4.4;
    float tr = thin(gridD(up, 2.0), 0.05, ay);
    vec2 cell = vec2(floor(u / 1.5), floor(up / 2.0));
    float h = hash2(cell + 3.0), vy = fract(up / 2.0);
    // reflective blue with a sky band toward the top and a few panes showing the warm brick across the street
    vec3 gl = mix(uGlassLo, uGlassHi, clamp(0.2 + 0.35 * vy + 0.3 * (h - 0.5) + 0.04 * up, 0.0, 1.0)) + uHorizon * 0.06;
    albedo = mix(gl, uMull, max(mul, tr));
    glow = (1.0 - max(mul, tr)) * (0.06 + 0.04 * h + 0.8 * smoothstep(0.82, 0.96, vy));   // mostly dark, bright ceiling strip under each slab
    // dark soffit / spandrel band at the top of the curtain wall (c_main_corner, wt_exterior-4)
    float spd = step(8.4, fy);   // above the two 2 m storeys
    albedo = mix(albedo, uMull * 1.1, spd);
    glow *= 1.0 - spd;
    if (fy < 3.2) {
      // doors: dark interior behind light frames
      float fr = max(thin(gridD(u, 1.5), 0.07, au), thin(abs(fy - 2.5), 0.05, ay));
      albedo = mix(uGlassLo * 0.45 + uHorizon * 0.03, uSilver * 0.75, fr);
      glow = (1.0 - fr) * 0.5;
    }
    float band = inside(fy, 3.2, 4.4, ay);
    albedo = mix(albedo, uDark, band);
    glow *= 1.0 - band;
    float s = 0.5 - (u - uSignU.x) / uSignU.y, t = (fy - 3.45) / 0.75;
    if (s > 0.0 && s < 1.0 && t > 0.0 && t < 1.0) {
      float m = texture(uAtlas, vec2(s, 0.875 + 0.125 * t)).r;
      albedo = mix(albedo, uSilver, m);
      glow += m * 1.2;
      glowC = mix(glowC, vec3(0.95, 0.95, 0.9), m);
    }
    if (fy < 0.0) { albedo = uConc * (0.9 + 0.1 * vnoise(P.xz)); glow = 0.0; }
  } else {
    float tr = mode < 1.5 ? thin(abs(fy - 2.4), 0.05, ay) : 0.0;
    vec3 gl = mode < 1.5 ? uGlassLo * 0.3 + uHorizon * 0.05   // storefront: dark interior behind silver door frames
                         : mix(uGlassLo * 0.35, uGlassHi * 0.55, clamp(0.15 + 0.08 * (P.y - vK.z), 0.0, 1.0)) + uHorizon * 0.07;
    albedo = mix(gl, mode < 1.5 ? uSilver * 0.9 : uMull, max(mul, tr));
    glow = (1.0 - max(mul, tr)) * (mode < 1.5 ? 0.9 : 0.4);
  }
} else if (kind < 3.5) {
  // metal panels: joints every vK.y m across, 1.2 m up; vK.z 1: horizontal ribs; 2: fascia (joints only across)
  float sp = max(vK.y, 0.3);
  float jv = thin(gridD(u, sp), 0.02, au), jh = thin(gridD(P.y, 1.2), 0.02, ay);
  albedo = base * (0.94 + 0.08 * hash2(vec2(floor(u / sp), floor(P.y / 1.2)) + 9.0));
  if (vK.z > 1.5) { jh = 0.0; albedo = base * (0.97 + 0.05 * hash2(vec2(floor(u / sp), 2.0))); }
  else if (vK.z > 0.5) {
    float rb = gridD(P.y, 0.22) / 0.11;
    albedo *= mix(0.9, 0.72 + 0.34 * smoothstep(0.0, 0.8, rb), smoothstep(0.6, 2.0, 0.22 / ay));
    jh = 0.0;
  }
  albedo *= 1.0 - 0.25 * max(jv, jh);
} else if (kind < 4.5) {
  albedo = base * (0.88 + 0.16 * fbm3(P.xz * 0.13));
} else if (kind < 5.5) {
  // dome: standing seam with 32 ribs
  vec2 d = P.xz - DC;
  float a = atan(d.x, -d.y) * 32.0 / 6.2831853;
  float aa = max(fwidth(a), 1e-4);
  float rib = thin(gridD(a, 1.0), 0.018, aa);
  float a8 = a * 6.0, aa8 = max(fwidth(a8), 1e-4);
  float seam = thin(gridD(a8, 1.0), 0.06, aa8) * clamp(0.4 / aa8 - 0.4, 0.0, 1.0);
  albedo = base * (0.95 + 0.07 * vnoise(d * 0.15));
  albedo *= 1.0 - 0.1 * seam;
  albedo = mix(albedo, base * 0.8, rib * 0.85);
} else if (kind < 6.5) {
  float sl = gridD(P.y, 0.3) / 0.15;
  albedo = base * mix(0.75, 0.55 + 0.6 * sl, smoothstep(0.5, 2.0, 0.3 / ay));
  albedo = mix(albedo, uSilver * 0.7, thin(gridD(u, 2.2), 0.06, au));
  glow = 0.05;
} else if (kind < 7.5) {
  vec2 q = P.xz;
  float ax = max(fwidth(q.x), 1e-4), az = max(fwidth(q.y), 1e-4);
  if (vK.y < 0.5) {
    // courtyard: light concrete squares in a red-brick grid (c_west_entrance)
    float j = max(thin(gridD(q.x, 1.5), 0.012, ax), thin(gridD(q.y, 1.5), 0.012, az));
    float bb = max(thin(gridD(q.x - 1.0, 6.0), 0.13, ax), thin(gridD(q.y - 1.0, 6.0), 0.13, az));
    albedo = base * (0.92 + 0.1 * fbm3(q * 0.35)) * (1.0 - 0.15 * j);
    albedo = mix(albedo, uBrickP * (0.9 + 0.15 * vnoise(q * 3.0)), bb);
  } else if (vK.y < 1.5) {
    float j = max(thin(gridD(q.x + q.y, 0.3), 0.012, ax + az), thin(gridD(q.x - q.y, 0.6), 0.012, ax + az));
    albedo = base * (0.86 + 0.22 * vnoise(q * 2.3)) * (1.0 - 0.18 * j);
  } else {
    float j = max(thin(gridD(q.x, 1.2), 0.012, ax), thin(gridD(q.y, 1.2), 0.012, az));
    albedo = base * (0.93 + 0.08 * fbm3(q * 0.4)) * (1.0 - 0.12 * j);
  }
} else if (kind < 8.5) {
  float m = texture(uAtlas, vK.zw).r;
  if (vK.y < 0.5) {
    albedo = mix(base, uSilver, m);
    glow = m * 1.2;
    glowC = vec3(0.95, 0.95, 0.9);
  } else {
    // GT: silver letters by day, a gold honeycomb of light at night
    vec2 hq = vec2(u, P.y) / 0.16;
    hq.x += 0.5 * mod(floor(hq.y), 2.0);
    float hc = 1.0 - smoothstep(0.3, 0.42, length(fract(hq) - 0.5));
    albedo = mix(base, mix(uSilver, uGold * 0.85, uNight), m);   // silver letters by day, gold at night
    glow = m * (0.9 + 0.9 * hc);
    glowC = vec3(1.0, 0.62, 0.1);
  }
} else if (kind < 9.5) {
  // soffit: linear slats with recessed downlights
  albedo = base * (0.92 + 0.08 * vnoise(P.xz * 0.8));
  float dl = 1.0 - smoothstep(0.1, 0.22, length(vec2(gridD(P.x, 3.2), gridD(P.z, 3.2))));
  glow = (vK.y > 0.5 ? 0.25 : 0.12) + dl * 3.0;
  glowC = vec3(1.0, 0.88, 0.7);
} else if (kind < 10.5) {
  albedo = base * (0.9 + 0.1 * vnoise(P.xz * 1.7)) * (vK.y > 0.5 ? 0.62 : 1.0);
} else {
  vec2 q = P.xz;
  albedo = mix(vec3(0.1, 0.2, 0.05), base, 0.6 + 0.4 * fbm3(q * 0.5));
}
emissive += glowC * glow * uNight;
`;

// ------------------------------------------------------------------ geometry builder (indexed, per-vertex normals and kinds)
function builder() {
  const P = [], N = [], Cc = [], K = [], I = [];
  let nv = 0;
  const vtx = (p, n, c, k) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); Cc.push(c.r, c.g, c.b); K.push(k[0], k[1] || 0, k[2] || 0, k[3] || 0); return nv++; };
  const tri = (a, b, c, h) => {
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
    const d = (uy * vz - uz * vy) * h[0] + (uz * vx - ux * vz) * h[1] + (ux * vy - uy * vx) * h[2];
    if (d < 0) I.push(a, c, b); else I.push(a, b, c);
  };
  const G = {
    poly(pts, hint, c, k) {
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
      }
      const l = Math.hypot(nx, ny, nz) || 1;
      let n = [nx / l, ny / l, nz / l];
      if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) n = [-n[0], -n[1], -n[2]];
      const b = nv;
      for (const p of pts) vtx(p, n, c, k);
      for (let i = 1; i < pts.length - 1; i++) tri(b, b + i, b + i + 1, n);
    },
    quadNK(p, ns, c, ks) {
      const b = nv;
      for (let i = 0; i < 4; i++) vtx(p[i], ns[i], c, ks[i]);
      const h = [ns[0][0] + ns[2][0], ns[0][1] + ns[2][1], ns[0][2] + ns[2][2]];
      tri(b, b + 1, b + 2, h); tri(b, b + 2, b + 3, h);
    },
    wall(ax, az, bx, bz, y0, y1, c, k) {
      const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
      G.poly([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [dz / l, 0, -dx / l], c, k);
    },
    hpoly(ring, y, up, c, k) {
      const pts = [];
      for (let i = 0; i < ring.length; i += 2) pts.push([ring[i], ring[i + 1]]);
      const n = [0, up ? 1 : -1, 0], b = nv;
      for (const p of pts) vtx([p[0], y, p[1]], n, c, k);
      for (const [x, yy, z] of earcut(pts)) tri(b + x, b + yy, b + z, n);
    },
    box(cx, cz, ax, az, hl, hw, y0, y1, c, k) {
      const Q = [[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([a, b]) => [cx + ax * a - az * b, cz + az * a + ax * b]);
      for (let i = 0; i < 4; i++) {
        const p = Q[i], q = Q[(i + 1) % 4];
        G.poly([[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [(p[0] + q[0]) / 2 - cx, 0, (p[1] + q[1]) / 2 - cz], c, k);
      }
      G.poly(Q.map((p) => [p[0], y1, p[1]]), [0, 1, 0], c, k);
    },
    cyl(x, z, r, y0, y1, sides, c, k) {
      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2;
        const n0 = [Math.cos(a0), 0, Math.sin(a0)], n1 = [Math.cos(a1), 0, Math.sin(a1)];
        G.quadNK([[x + n0[0] * r, y0, z + n0[2] * r], [x + n1[0] * r, y0, z + n1[2] * r], [x + n1[0] * r, y1, z + n1[2] * r], [x + n0[0] * r, y1, z + n0[2] * r]], [n0, n1, n1, n0], c, [k, k, k, k]);
      }
    },
    cone(x, z, y0, y1, r, sides, c) {
      const ring = [];
      for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2; ring.push([x + Math.cos(a) * r, y0, z + Math.sin(a) * r]); }
      for (let i = 0; i < sides; i++) G.poly([ring[i], ring[(i + 1) % sides], [x, y1, z]], [0, 1, 0], c, [PLAIN]);
      G.poly(ring, [0, -1, 0], c, [PLAIN]);
    },
    rod(a, b, r, sides, c, k) {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d);
      const dn = d.map((v) => v / l);
      let e1 = [dn[2], 0, -dn[0]];
      const l1 = Math.hypot(...e1);
      e1 = l1 < 1e-3 ? [1, 0, 0] : e1.map((v) => v / l1);
      const e2 = [dn[1] * e1[2] - dn[2] * e1[1], dn[2] * e1[0] - dn[0] * e1[2], dn[0] * e1[1] - dn[1] * e1[0]];
      const o = (an) => [0, 1, 2].map((j) => e1[j] * Math.cos(an) + e2[j] * Math.sin(an));
      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2, o0 = o(a0), o1 = o(a1), m = o((a0 + a1) / 2);
        const at = (p, q) => [p[0] + q[0] * r, p[1] + q[1] * r, p[2] + q[2] * r];
        G.poly([at(a, o0), at(a, o1), at(b, o1), at(b, o0)], m, c, k);
      }
    },
    build(THREE) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
      g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4));
      g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
      g.computeBoundingSphere();
      return g;
    },
  };
  return G;
}

// Ear clipping for simple polygons ([x, z] points, any winding) -> [[a, b, c], ...].
function earcut(pts) {
  const n = pts.length, idx = [...Array(n).keys()], out = [];
  let area = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1]; }
  const s = area > 0 ? 1 : -1;
  const cross = (a, b, c) => ((pts[b][0] - pts[a][0]) * (pts[c][1] - pts[a][1]) - (pts[b][1] - pts[a][1]) * (pts[c][0] - pts[a][0])) * s;
  const inTri = (p, a, b, c) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  let guard = 0;
  while (idx.length > 3 && guard++ < 8000) {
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
