// The Coca-Cola Company headquarters campus, One Coca-Cola Plaza (North Ave NW at Luckie St), across North Ave
// south-west of the Georgia Tech campus. Contracts: AGENTS.md.
// Sources viewed (December 2026): Wikimedia Commons category "Coca-Cola headquarters" (the tower from CULC, from the
// north-east over Guggenheim, the pier above the parapet, the east face from Peachtree, the USA Building drone shot),
// CTBUH (122.8 m, 29 floors, 1980, FABRAP), ArtsATL (granite, deep windows, Rosser 1980 photo), ENR (two roof
// skylights), AIA Georgia / Gensler (Central Reception Building), Esri World Imagery z19 and USGS NAIP over the block.
// What is built:
// - North Avenue Tower (OSM w536717630): a light granite shaft, 47.5 m square, cut along the NW-SE diagonal. At the
//   NW and SE corners a stone pier stands in front of the cut, with a V-notch on each face between pier and body; the
//   body's diagonal face in each notch carries one window per floor. Base: recessed dark glazing up to +7 m, then a
//   plain stone band, 25 rows of deep punched windows (12 bays of 3.05 m per face, 3.96 m floors) from +12 to +111,
//   a solid top band to the parapet at +117.3, and the piers to +122.8 with a red aircraft light on each.
//   The deep recesses are painted by the shader as real boxes (the view ray is traced into each cell, with the sun's
//   shadow from the cell edges), so the shadow grid reads without 1,200 modelled cells.
//   Roof: light membrane deck, a flat mechanical spine from pier to pier, two triangular glass pyramid skylights,
//   a few plant boxes. Where the real tower has the company's script sign, each face has a plain red panel instead
//   (no logo, no ribbon); it glows at night. At night about one window in eight is lit.
// - Coca-Cola USA Building (w536718218): dark blue-teal curtain wall in a silver grid, a bronze attic band with
//   small louvres, a set-back bronze penthouse, a 2-storey granite base; its stepped south annex is low (about 3
//   floors, a guess).
// - The 9-storey office (w536718216): light stone with dark ribbon windows. The low link (w536718217): glazing under
//   a stone band. The Central Reception Building (w1450102600): white marble, a glass rotunda dome, the gridded
//   picture window and porte-cochere on its north front with a plain red disc (the logo disc, made plain). The tan
//   roofed pavilion by Luckie St (w1450102601).
// - Trees: magnolias along Luckie St, oaks in the motor court island and round the garden, crepe myrtles along the
//   reception front (planted by the trees module from ctx.anchors.landmarkTrees).
// One merged mesh with one facade material: 1 draw call.

export const meta = {
  key: 'coca_cola',
  name: 'The Coca-Cola Company headquarters',
  osmIds: ['w536717630', 'w536718218', 'w536718216', 'w536718217', 'w1450102600', 'w1450102601'],
  anchor: [40, 450],
  facts: [
    'North Avenue Tower: 29 floors, 122.8 m, 1980 (FABRAP)',
    'Granite skin with deeply recessed windows',
    'Two glass pyramid skylights light the top floor',
    'Global headquarters of The Coca-Cola Company',
  ],
};

// OSM rings (game metres), used if the data is missing.
const FALLBACK = {
  w536718218: [-35, 539.4, -53.3, 539.4, -53.4, 529.7, -61.9, 529.7, -61.9, 511.7, -70.7, 511.7, -70.8, 438.1, -35.1, 438.1],
  w536718216: [68.4, 544, 41.3, 543.9, 41.6, 480.6, 44.3, 478, 41.7, 475.4, 41.7, 470, 68.5, 469.9, 68.6, 534.9, 66.1, 537.1, 68.4, 539.7],
  w536718217: [45.2, 470, 45.2, 466.3, 56.3, 455.5, 56, 446.6, 59.8, 442.9, 70.7, 442.9, 73, 445.1, 72.7, 460.2, 62.8, 469.9],
  w1450102600: [-19.2, 449.5, 28.9, 450, 28.7, 454.8, 32.2, 454.9, 32, 466.2, 45.2, 466.3, 45.2, 470, 40.9, 469.7, 40.9, 472.2,
    32.4, 472.1, 32.3, 476.1, 12.6, 475.9, 12.8, 477.1, 5.7, 479.2, 1.1, 478.9, -5.6, 476.3, -29.3, 478.1, -29.1, 473.8,
    -11.8, 472.1, -11.9, 471.2, -18.8, 471.1],
  w1450102601: [74, 448.5, 94.2, 448.7, 94, 469.5, 73.8, 469.3],
};

// Tower plan (from the OSM ring, small chamfers squared off). The body is the square cut along both diagonal
// corners (x + z = 446.8 at NW, 522.2 at SE); a pier fills each cut corner, leaving a V-notch on each face.
const TW = {
  pad: 12.9,
  body: [[51.2, 395.6], [89, 395.6], [89, 433.2], [79.3, 442.9], [41.5, 442.9], [41.5, 405.3]],
  pierNW: [[41.5, 395.6], [45.1, 395.6], [48.15, 398.65], [44.55, 402.25], [41.5, 399.2]],
  pierSE: [[89, 442.9], [85.4, 442.9], [82.35, 439.85], [85.95, 436.25], [89, 439.3]],
};
const BASE_TOP = 7, PARAPET = 117.3, DECK = 116.1, PIER_TOP = 122.8, SPINE_TOP = 121;
const BAY = 3.05, NBAY = 12, MARGIN = 0.9;

// Surface kinds (painted by the facade shader).
const PLAIN = 0, STONE = 1, WAFFLE = 2, GLAZE = 3, ROOF = 4, SKYL = 5, SIGN = 6, LIGHT = 7, CURTAIN = 8, RIBBON = 9, MARBLE = 10;

const signedArea = (r) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
const pairs = (f) => { const r = []; for (let i = 0; i < f.length; i += 2) r.push([f[i], f[i + 1]]); return r; };
const posRing = (r) => (signedArea(r) < 0 ? r.slice().reverse() : r);
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// Ring moved inward by d (miter offset; rings are positive, outward normal (dz, -dx)).
function insetRing(r, d) {
  const n = r.length;
  return r.map((p, k) => {
    const a = r[(k + n - 1) % n], b = r[(k + 1) % n];
    const e1x = p[0] - a[0], e1z = p[1] - a[1], e2x = b[0] - p[0], e2z = b[1] - p[1];
    const l1 = Math.hypot(e1x, e1z) || 1, l2 = Math.hypot(e2x, e2z) || 1;
    const n1 = [e1z / l1, -e1x / l1], n2 = [e2z / l2, -e2x / l2];
    let mx = n1[0] + n2[0], mz = n1[1] + n2[1];
    const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
    const s = d / Math.max(0.3, mx * n1[0] + mz * n1[1]);
    return [p[0] - mx * s, p[1] - mz * s];
  });
}

export async function build(ctx) {
  const { THREE, look } = ctx;
  const ringOf = (id) => {
    const b = ctx.world.buildings.find((q) => q.id === id);
    return posRing(pairs(b ? Array.from(b.ring) : FALLBACK[id]));
  };
  const stats = (r) => ctx.terrain.ringStats(new Float32Array(r.flat()));

  // ------------------------------------------------------------------ vertex writer (one merged mesh)
  const B = { p: [], n: [], c: [], w: [], q: [], i: [], nv: 0 };
  let col = [255, 255, 255], kind = PLAIN, prm = [0, 0, 0, 0], vpad = 0;
  const style = (k, hex, q = [0, 0, 0, 0]) => { kind = k; col = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16)); prm = q; };
  function vx(x, y, z, nx, ny, nz, u, v) {
    B.p.push(x, y, z); B.n.push(nx, ny, nz); B.c.push(col[0], col[1], col[2]);
    B.w.push(u, v, 0, kind); B.q.push(prm[0], prm[1], prm[2], prm[3]);
    return B.nv++;
  }
  function tri(a, b, c, nx, ny, nz) {
    const P = B.p, ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, wx = P[c * 3] - ax, wy = P[c * 3 + 1] - ay, wz = P[c * 3 + 2] - az;
    const d = (uy * wz - uz * wy) * nx + (uz * wx - ux * wz) * ny + (ux * wy - uy * wx) * nz;
    if (d < 0) B.i.push(a, c, b); else B.i.push(a, b, c);
  }
  // Flat triangle from [x, y, z, u, v] points, its normal turned to agree with `hint`.
  function face3(P0, P1, P2, hint) {
    const ux = P1[0] - P0[0], uy = P1[1] - P0[1], uz = P1[2] - P0[2], wx = P2[0] - P0[0], wy = P2[1] - P0[1], wz = P2[2] - P0[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const ids = [P0, P1, P2].map((p) => vx(p[0], p[1], p[2], nx, ny, nz, p[3] ?? p[0] + p[2], p[4] ?? p[1] - vpad));
    tri(ids[0], ids[1], ids[2], nx, ny, nz);
  }
  // Planar quad from [x, y, z] points (Newell normal oriented along `hint`); uv defaults to (x + z, y - pad).
  function quad(pts, hint, uv) {
    let nx = 0, ny = 0, nz = 0;
    for (let k = 0; k < 4; k++) {
      const p = pts[k], q = pts[(k + 1) % 4];
      nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const v = pts.map((p, k) => vx(p[0], p[1], p[2], nx, ny, nz, uv ? uv[k][0] : p[0] + p[2], uv ? uv[k][1] : p[1] - vpad));
    tri(v[0], v[1], v[2], nx, ny, nz); tri(v[0], v[2], v[3], nx, ny, nz);
  }
  // Vertical wall a -> b (positive ring order: outward normal (dz, -dx)), world y0..y1, u from u0 along the wall.
  function wall(a, b, y0, y1, u0 = 0) {
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 0.01 || y1 <= y0) return;
    const nx = dz / len, nz = -dx / len;
    const i0 = vx(a[0], y0, a[1], nx, 0, nz, u0, y0 - vpad), i1 = vx(b[0], y0, b[1], nx, 0, nz, u0 + len, y0 - vpad);
    const i2 = vx(b[0], y1, b[1], nx, 0, nz, u0 + len, y1 - vpad), i3 = vx(a[0], y1, a[1], nx, 0, nz, u0, y1 - vpad);
    tri(i0, i1, i2, nx, 0, nz); tri(i0, i2, i3, nx, 0, nz);
  }
  // Horizontal polygon (optionally with holes) at height y.
  function hpoly(r, y, up = true, holes = []) {
    const V = (q) => q.map((p) => new THREE.Vector2(p[0], p[1]));
    const all = [r, ...holes].flat(), ny = up ? 1 : -1, base = B.nv;
    for (const p of all) vx(p[0], y, p[1], 0, ny, 0, p[0], p[1]);
    for (const t of THREE.ShapeUtils.triangulateShape(V(r), holes.map(V))) tri(base + t[0], base + t[1], base + t[2], 0, ny, 0);
  }
  const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];   // z0 north of z1: positive
  function box(r, y0, y1, top = true) {
    for (let k = 0; k < r.length; k++) wall(r[k], r[(k + 1) % r.length], y0, y1);
    if (top) hpoly(r, y1, true);
  }
  // Parapet: inner face and coping over the outer ring r, from roof level y0 to y1, d thick.
  function parapet(r, y0, y1, d, hex) {
    const ri = insetRing(r, d), n = r.length;
    style(PLAIN, hex);
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n;
      wall(ri[m], ri[k], y0, y1);
      quad([[r[k][0], y1, r[k][1]], [r[m][0], y1, r[m][1]], [ri[m][0], y1, ri[m][1]], [ri[k][0], y1, ri[k][1]]], [0, 1, 0]);
    }
    return ri;
  }

  // ------------------------------------------------------------------ the North Avenue Tower
  const pad = TW.pad, H = TW.body, PN = TW.pierNW, PS = TW.pierSE;
  const allRings = [H, PN, PS, ringOf('w536718218'), ringOf('w536718216'), ringOf('w536718217'), ringOf('w1450102600'), ringOf('w1450102601')];
  const yb = Math.min(...allRings.map((r) => stats(r).min)) - 1.5;   // footings below the lowest ground
  vpad = pad;
  const STONE_HEX = '#CFCAC2';
  // Base: dark glazing set 1.5 m back under a stone soffit at +7 m.
  const Hin = insetRing(H, 1.5);
  style(GLAZE, '#1E2328', [1.55, 0, 0, 0]);
  for (let k = 0; k < Hin.length; k++) wall(Hin[k], Hin[(k + 1) % Hin.length], yb, pad + BASE_TOP);
  style(PLAIN, '#BDB8B0');
  hpoly(H, pad + BASE_TOP, false, [Hin.slice().reverse()]);
  // Main faces: one quad each, the waffle painted by the shader. q = [bay start u, bays, bay width, opening width].
  const faceLen = (k) => Math.hypot(H[(k + 1) % 6][0] - H[k][0], H[(k + 1) % 6][1] - H[k][1]);
  const bayStart = { 0: faceLen(0) - MARGIN - NBAY * BAY, 1: MARGIN, 3: faceLen(3) - MARGIN - NBAY * BAY, 4: MARGIN };
  for (const k of [0, 1, 3, 4]) {
    style(WAFFLE, STONE_HEX, [bayStart[k], NBAY, BAY, 2.15]);
    wall(H[k], H[(k + 1) % 6], pad + BASE_TOP, pad + PARAPET);
  }
  // Diagonal faces: only the parts inside the notches show (the pier covers the middle); one window per floor.
  const notchFaces = [[H[2], PS[3]], [PS[2], H[3]], [H[5], PN[3]], [PN[2], H[0]]];
  for (const [a, b] of notchFaces) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    style(WAFFLE, STONE_HEX, [0, 1, L, 2.3]);
    wall(a, b, pad + BASE_TOP, pad + PARAPET);
  }
  // Roof: membrane deck inside a 0.4 m parapet.
  const deckR = parapet(H, pad + DECK, pad + PARAPET, 0.4, '#C4BFB6');
  style(ROOF, '#CFCFCB'); hpoly(deckR, pad + DECK);
  // Corner piers: blank granite from the footing to +122.8; the inner face shows only under the soffit and above
  // the parapet.
  for (const P of [PN, PS]) {
    style(STONE, STONE_HEX);
    for (const k of [0, 1, 3, 4]) wall(P[k], P[(k + 1) % 5], yb, pad + PIER_TOP);
    wall(P[2], P[3], yb, pad + BASE_TOP);
    wall(P[2], P[3], pad + PARAPET, pad + PIER_TOP);
    style(PLAIN, '#C9C4BB'); hpoly(P, pad + PIER_TOP);
    // red aircraft light on the pier top
    const cx = P.reduce((s, p) => s + p[0], 0) / 5, cz = P.reduce((s, p) => s + p[1], 0) / 5;
    style(LIGHT, '#B0202A');
    box(rect(cx - 0.6, cx + 0.6, cz - 0.6, cz + 0.6), pad + PIER_TOP, pad + PIER_TOP + 1.5);
  }
  // Mechanical spine from pier to pier along the NW-SE diagonal (flat top, +121).
  const e = [Math.SQRT1_2, Math.SQRT1_2], pd = [Math.SQRT1_2, -Math.SQRT1_2];
  const onDiag = (c) => { const t = (c - 437.1) / 2; return [41.5 + t, 395.6 + t]; };   // centre line point where x + z = c
  const sNW = onDiag(447.37), sSE = onDiag(521.63), hw = 2.8;
  const spine = [[sNW[0] + pd[0] * hw, sNW[1] + pd[1] * hw], [sSE[0] + pd[0] * hw, sSE[1] + pd[1] * hw],
    [sSE[0] - pd[0] * hw, sSE[1] - pd[1] * hw], [sNW[0] - pd[0] * hw, sNW[1] - pd[1] * hw]];
  style(PLAIN, '#C8C3BA'); box(spine, pad + DECK, pad + SPINE_TOP);
  // Two triangular pyramid skylights (each about 200 m2), right-angled corner toward the NE and SW corners.
  const ctr = [65.25, 419.25], pyramids = [];
  style(SKYL, '#3E4A55');
  for (const s of [1, -1]) {
    const M = [ctr[0] + pd[0] * 4 * s, ctr[1] + pd[1] * 4 * s];
    const A = [M[0] - e[0] * 14.14, M[1] - e[1] * 14.14], Bq = [M[0] + e[0] * 14.14, M[1] + e[1] * 14.14];
    const Cq = [M[0] + pd[0] * 14.14 * s, M[1] + pd[1] * 14.14 * s];
    const ax = [(A[0] + Bq[0] + Cq[0]) / 3, pad + DECK + 3.5, (A[1] + Bq[1] + Cq[1]) / 3];
    const y = pad + DECK, P3 = (p) => [p[0], y, p[1], (p[0] + p[1]) / 2.4, (p[0] - p[1]) / 2.4];
    const apex = [ax[0], ax[1], ax[2], (ax[0] + ax[2]) / 2.4, (ax[0] - ax[2]) / 2.4];
    for (const [a, b] of [[A, Bq], [Bq, Cq], [Cq, A]]) {
      const mx = (a[0] + b[0]) / 2 - ax[0], mz = (a[1] + b[1]) / 2 - ax[2];
      face3(P3(a), P3(b), apex, [mx, 3, mz]);
    }
    pyramids.push([A, Bq, Cq]);
  }
  // Plant boxes on the deck, clear of the spine and skylights.
  style(PLAIN, '#B5B7B6');
  const plant = [rect(82, 86.5, 399, 402), rect(84.5, 87.5, 414, 422), rect(44, 48.5, 437, 440), rect(43, 46, 418, 425), rect(70, 75, 437.5, 440)];
  for (const r of plant) box(r, pad + DECK, pad + DECK + 2.2);
  // Plain red panels where the script sign is, centred over the window bays of each face, 0.15 m proud.
  const signs = [];
  for (const k of [0, 1, 3, 4]) {
    const a = H[k], b = H[(k + 1) % 6], L = faceLen(k), uc = bayStart[k] + NBAY * BAY / 2;
    const t0 = (uc - 6.5) / L, t1 = (uc + 6.5) / L;
    const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;
    const p0 = lerp2(a, b, t0), p1 = lerp2(a, b, t1);
    const q0 = [p0[0] + nx * 0.15, p0[1] + nz * 0.15], q1 = [p1[0] + nx * 0.15, p1[1] + nz * 0.15];
    style(SIGN, '#D2232F');
    const y0 = pad + 112.5, y1 = pad + 114.9;
    wall(q0, q1, y0, y1);
    wall(p0, q0, y0, y1); wall(q1, p1, y0, y1);
    quad([[p0[0], y1, p0[1]], [p1[0], y1, p1[1]], [q1[0], y1, q1[1]], [q0[0], y1, q0[1]]], [0, 1, 0]);
    quad([[p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [q1[0], y0, q1[1]], [q0[0], y0, q0[1]]], [0, -1, 0]);
    signs.push([p0, p1]);
  }

  // ------------------------------------------------------------------ Coca-Cola USA Building
  const usa = ringOf('w536718218'), padU = stats(usa).median, topU = padU + 78.3, annexTop = padU + 12;
  const UT = rect(-70.8, -35.1, 438.1, 511.7);
  const annex = [[-35.1, 511.7], [-35, 539.4], [-53.3, 539.4], [-53.4, 529.7], [-61.9, 529.7], [-61.9, 511.7]];
  vpad = padU;
  // q = [heavy mullion pitch, wall height]: about 6 m on the long faces, 9 m on the short ones.
  for (let k = 0; k < 4; k++) {
    const a = UT[k], b = UT[(k + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    style(CURTAIN, '#2E4352', [L / Math.round(L / (L > 50 ? 6.1 : 8.9)), 78.3, 0, 0]);
    wall(a, b, yb, topU);
  }
  style(ROOF, '#6E6A66'); hpoly(insetRing(UT, 0.4), topU - 0.6);
  parapet(UT, topU - 0.6, topU, 0.4, '#5E534E');
  // set-back bronze penthouse with a grey louvred end
  style(PLAIN, '#5E534E'); box(rect(-60, -46, 462, 486), topU - 0.6, topU + 6);
  style(PLAIN, '#8C9196'); box(rect(-59.5, -46.5, 486, 497), topU - 0.6, topU + 5.2);
  // annex: dark granite, glazed between piers (its north wall stands against the tower and is left out)
  style(CURTAIN, '#2E4352', [6.0, 12, 0, 0]);
  for (let k = 0; k < annex.length - 1; k++) wall(annex[k], annex[k + 1], yb, annexTop);
  style(ROOF, '#7A7672'); hpoly(annex, annexTop);

  // ------------------------------------------------------------------ 9-storey office, link and pavilion
  const off = ringOf('w536718216'), padO = stats(off).median, topO = padO + 35.2;
  vpad = padO;
  style(RIBBON, '#C9C4BA');
  for (let k = 0; k < off.length; k++) wall(off[k], off[(k + 1) % off.length], yb, topO);
  const offIn = parapet(off, topO - 1.0, topO, 0.35, '#BEB9AF');
  style(ROOF, '#BDBDB8'); hpoly(offIn, topO - 1.0);
  style(PLAIN, '#A9AAA8'); box(rect(48, 61, 492, 506), topO - 1.0, topO + 3.2);

  const link = ringOf('w536718217'), padL = stats(link).median, topL = padL + 12.7;
  vpad = padL;
  style(GLAZE, '#24303A', [1.6, 9.8, 0, 0]);
  for (let k = 0; k < link.length; k++) wall(link[k], link[(k + 1) % link.length], yb, topL);
  style(ROOF, '#B4B3AE'); hpoly(link, topL);

  const pav = ringOf('w1450102601'), padV = stats(pav).median, eaveV = padV + 7, ridgeV = padV + 11;
  vpad = padV;
  style(GLAZE, '#2A3036', [2.0, 6.2, 0, 0]);
  for (let k = 0; k < pav.length; k++) wall(pav[k], pav[(k + 1) % pav.length], yb, eaveV);
  {
    // shallow hipped tan roof over a 0.6 m overhang
    const ro = insetRing(pav, -0.6), cx = ro.reduce((s, p) => s + p[0], 0) / 4, cz = ro.reduce((s, p) => s + p[1], 0) / 4;
    const r0 = [cx - 3, ridgeV, cz], r1 = [cx + 3, ridgeV, cz];
    style(ROOF, '#D9C8A8');
    const P = (p) => [p[0], eaveV, p[1]];
    for (let k = 0; k < 4; k++) {
      const a = ro[k], b = ro[(k + 1) % 4], mx = (a[0] + b[0]) / 2 - cx, mz = (a[1] + b[1]) / 2 - cz;
      const ra = a[0] < cx ? r0 : r1, rb = b[0] < cx ? r0 : r1;
      if (ra === rb) face3(P(a), P(b), ra, [mx, 4, mz]);
      else quad([P(a), P(b), rb, ra], [mx, 4, mz]);
    }
    style(PLAIN, '#C9B795'); hpoly(ro, eaveV, false, [pav.slice().reverse()]);
  }

  // ------------------------------------------------------------------ Central Reception Building
  const crb = ringOf('w1450102600'), padC = stats(crb).median, topC = padC + 15.4;
  vpad = padC;
  let uAcc = 0;
  for (let k = 0; k < crb.length; k++) {
    const a = crb[k], b = crb[(k + 1) % crb.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // the long north front (motor court) carries the picture window and porte-cochere, centred on it
    const north = L > 40 && (b[0] - a[0]) > 0 && Math.abs(b[1] - a[1]) < 2;
    style(MARBLE, '#E2DDD6', [north ? 1 : 2, north ? L / 2 : 0, 0, 0]);
    wall(a, b, yb, topC, north ? 0 : uAcc);
    uAcc += L;
  }
  const crbIn = parapet(crb, topC - 0.8, topC, 0.35, '#D6D0C8');
  style(ROOF, '#8F8E88'); hpoly(crbIn, topC - 0.8);
  // glass rotunda: a low drum and a ribbed dome, 16 ribs
  {
    const cx = 3.5, cz = 460, R = 8, y0 = topC - 0.8, yd = y0 + 1.2, hD = 3.6, NS = 16, NR = 4;
    style(SKYL, '#3E4A55');
    for (let i = 0; i < NS; i++) {
      const a0 = (i / NS) * Math.PI * 2, a1 = ((i + 1) / NS) * Math.PI * 2;
      const pt = (a, j) => { const ph = (j / NR) * Math.PI / 2, r = R * Math.cos(ph); return [cx + Math.cos(a) * r, yd + hD * Math.sin(ph), cz + Math.sin(a) * r, i + (a === a1 ? 1 : 0), j]; };
      const am = (a0 + a1) / 2;
      quad([[cx + Math.cos(a0) * R, y0, cz + Math.sin(a0) * R], [cx + Math.cos(a1) * R, y0, cz + Math.sin(a1) * R],
        [cx + Math.cos(a1) * R, yd, cz + Math.sin(a1) * R], [cx + Math.cos(a0) * R, yd, cz + Math.sin(a0) * R]],
      [Math.cos(am), 0, Math.sin(am)], [[i, -1], [i + 1, -1], [i + 1, 0], [i, 0]]);
      for (let j = 0; j < NR; j++) {
        const p00 = pt(a0, j), p10 = pt(a1, j), p11 = pt(a1, j + 1), p01 = pt(a0, j + 1);
        const hint = [Math.cos(am), 0.8, Math.sin(am)];
        if (j === NR - 1) face3(p00, p10, p11, hint);
        else { face3(p00, p10, p11, hint); face3(p00, p11, p01, hint); }
      }
    }
  }
  // plain red disc hanging in the top of the porte-cochere opening, 3.6 m across, 0.35 m proud of the north front
  {
    const a = crb.find((p, k) => { const b = crb[(k + 1) % crb.length]; return Math.hypot(b[0] - p[0], b[1] - p[1]) > 40 && b[0] > p[0] && Math.abs(b[1] - p[1]) < 2; }) || [-19.2, 449.5];
    const b = crb[(crb.indexOf(a) + 1) % crb.length] || [28.9, 450];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = lerp2(a, b, 0.5), nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;
    const tx = -nz, tz = nx, cy = padC + 3.4, R = 1.8, N = 14, out = 0.35;
    style(SIGN, '#C8202C');
    const ring = [];
    for (let i = 0; i < N; i++) { const t = (i / N) * Math.PI * 2; ring.push([m[0] + tx * Math.cos(t) * R, cy + Math.sin(t) * R, m[1] + tz * Math.cos(t) * R]); }
    const F = (p) => [p[0] + nx * out, p[1], p[2] + nz * out];
    const c = F([m[0], cy, m[1]]);
    for (let i = 0; i < N; i++) {
      const p = ring[i], q = ring[(i + 1) % N];
      face3(c, F(p), F(q), [nx, 0, nz]);
      quad([p, q, F(q), F(p)], [(p[0] + q[0]) / 2 - m[0], (p[1] + q[1]) / 2 - cy, (p[2] + q[2]) / 2 - m[1]]);
    }
  }

  // ------------------------------------------------------------------ grey granite paving: plaza, motor court, drive
  // Terrain-hugging 5 m cells (same split as heightAt), 4 cm up, from the North Ave sidewalk to the reception front.
  // The grass island inside the drive loop and the cells hidden inside the tower are left out.
  {
    const T = ctx.terrain, dx = T.dx;
    const inBody = (x, z) => x >= 41.5 && x <= 89 && z >= 395.6 && z <= 442.9 && x + z >= 446.8 && x + z <= 522.2;
    style(ROOF, '#9C9A96');
    const gi = (x) => Math.round((x - T.x0) / dx), gj = (z) => Math.round((z - T.z0) / dx);
    const P = (i, j) => { const x = T.x0 + i * dx, z = T.z0 + j * dx; return vx(x, ctx.heightAt(x, z) + 0.04, z, 0, 1, 0, x, z); };
    for (let i = gi(-25); i < gi(95); i++) for (let j = gj(380); j < gj(450); j++) {
      const x = T.x0 + i * dx, z = T.z0 + j * dx;
      if (x >= -20 && x < 30 && z >= 405 && z < 435) continue;                          // grass island
      if (inBody(x, z) && inBody(x + dx, z) && inBody(x, z + dx) && inBody(x + dx, z + dx)) continue;
      const a = P(i, j), b = P(i + 1, j), c = P(i, j + 1), d = P(i + 1, j + 1);
      tri(a, c, b, 0, 1, 0); tri(b, c, d, 0, 1, 0);
    }
  }

  // ------------------------------------------------------------------ mesh
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(B.c), 3, true));
  geo.setAttribute('aW', new THREE.Float32BufferAttribute(B.w, 4));
  geo.setAttribute('aQ', new THREE.Float32BufferAttribute(B.q, 4));
  geo.setIndex(B.nv > 65535 ? new THREE.Uint32BufferAttribute(B.i, 1) : new THREE.Uint16BufferAttribute(B.i, 1));
  geo.computeBoundingSphere();
  const body = new THREE.Mesh(geo, facadeMaterial(look));
  body.matrixAutoUpdate = false;
  body.name = 'coca_cola:body';
  const group = new THREE.Group();
  group.name = 'landmark:coca_cola';
  group.add(body);
  ctx.castShadow(body);

  // ------------------------------------------------------------------ collision (ids prefixed with the key)
  const C = ctx.collide, F = (r) => new Float32Array(r.flat()), id = (s) => `coca_cola:${s}`;
  C.addPolygon(F(Hin), { top: pad + BASE_TOP, bottom: yb - 1, id: id('tower-base') });
  C.addPolygon(F(H), { top: pad + DECK, bottom: pad + BASE_TOP, id: id('tower') });
  C.addPolygon(F(H), { holes: [F(deckR.slice().reverse())], top: pad + PARAPET, bottom: pad + DECK - 0.2, id: id('tower-parapet'), walkable: false });
  C.addPolygon(F(PN), { top: pad + PIER_TOP, bottom: yb - 1, id: id('pier-nw'), walkable: false });
  C.addPolygon(F(PS), { top: pad + PIER_TOP, bottom: yb - 1, id: id('pier-se'), walkable: false });
  C.addPolygon(F(spine), { top: pad + SPINE_TOP, bottom: pad + DECK - 0.2, id: id('spine') });
  pyramids.forEach((r, k) => C.addPolygon(F(r), { top: pad + DECK + 3.5, bottom: pad + DECK - 0.2, id: id(`skylight${k}`), walkable: false }));
  plant.forEach((r, k) => C.addPolygon(F(r), { top: pad + DECK + 2.2, bottom: pad + DECK - 0.2, id: id(`plant${k}`) }));
  C.addPolygon(F(UT), { top: topU - 0.6, bottom: yb - 1, id: id('usa') });
  C.addPolygon(F(annex), { top: annexTop, bottom: yb - 1, id: id('usa-annex') });
  C.addPolygon(F(off), { top: topO - 1.0, bottom: yb - 1, id: id('office') });
  C.addPolygon(F(link), { top: topL, bottom: yb - 1, id: id('link') });
  C.addPolygon(F(pav), { top: eaveV, bottom: yb - 1, id: id('pavilion') });
  C.addPolygon(F(insetRing(pav, -0.6)), { top: ridgeV - 1.5, bottom: eaveV - 0.1, id: id('pavilion-roof'), walkable: false });
  C.addPolygon(F(rect(-60, -46, 462, 486)), { top: topU + 6, bottom: topU - 1, id: id('usa-ph') });
  C.addPolygon(F(rect(-59.5, -46.5, 486, 497)), { top: topU + 5.2, bottom: topU - 1, id: id('usa-ph2') });
  C.addPolygon(F(rect(48, 61, 492, 506)), { top: topO + 3.2, bottom: topO - 1.2, id: id('office-ph') });
  C.addPolygon(F(off), { holes: [F(offIn.slice().reverse())], top: topO, bottom: topO - 1.2, id: id('office-parapet'), walkable: false });
  C.addPolygon(F(crb), { holes: [F(crbIn.slice().reverse())], top: topC, bottom: topC - 1.0, id: id('crb-parapet'), walkable: false });
  C.addPolygon(F(crb), { top: topC - 0.8, bottom: yb - 1, id: id('crb') });
  C.addCircle(3.5, 460, 8, { top: topC + 4, bottom: topC - 1, id: id('rotunda'), walkable: false }, 12);

  // ------------------------------------------------------------------ trees and clear ground
  const hsh = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
  const trees = [];
  for (let z = 404; z <= 446; z += 6) trees.push(96 + (hsh(z, 1) - 0.5), z, 1, 0.9 + 0.2 * hsh(z, 2));            // magnolias, Luckie St
  for (const [x, z] of [[-10, 414], [-2, 424], [6, 413], [13, 423], [18, 416]]) trees.push(x, z, 0, 0.85 + 0.2 * hsh(x, z));   // motor court island
  for (const x of [-19, -13, -7, 17, 23, 29]) trees.push(x, 444, 2, 0.9);   // crepe myrtles either side of the porte-cochere drive
  for (const [x, z] of [[-17, 492], [-16, 515], [23, 497], [27, 515], [33, 530], [-18, 535]]) trees.push(x, z, 0, 1.0 + 0.15 * hsh(x, z));   // garden
  for (let x = -14; x <= 34; x += 8) trees.push(x + (hsh(x, 5) - 0.5) * 3, 549 + (hsh(x, 6) - 0.5) * 6, hsh(x, 7) < 0.4 ? 1 : 0, 1.05);    // grove
  const prevT = ctx.anchors.landmarkTrees;
  ctx.anchors.landmarkTrees = prevT ? Float32Array.from([...prevT, ...trees]) : new Float32Array(trees);
  for (const r of [H, PN, PS, usa, off, link, pav, crb]) ctx.treeless.push(F(r));
  ctx.treeless.push(F(rect(-22, 31, 395, 408)), F(rect(-22, 31, 430, 449)));   // motor court paving round the island
  ctx.treeless.push(F(rect(-25, 95, 380, 395)), F(rect(-25, -20, 395, 450)), F(rect(30, 41.5, 395, 450)));   // the rest of the paving
  return group;
}

// ---------------------------------------------------------------------- the facade material
function facadeMaterial(look) {
  const u = (hex) => ({ value: look.linV(hex) });
  return look.litMaterial({
    vertexColors: true,
    uniforms: { uGlass: u('#2A2E33'), uFrame: u('#24262A'), uSilver: u('#9AA3A8'), uBronze: u('#5E534E'), uGranite: u('#4A4E52'), uRib: u('#E8E8E4') },
    vertexPars: 'attribute vec4 aW; attribute vec4 aQ; varying vec4 vW; varying vec4 vQ;',
    vertexMain: 'vColor = pow(vColor, vec3(2.2)); vW = aW; vQ = aQ;',
    fragmentPars: /* glsl */ `
varying vec4 vW; varying vec4 vQ;
uniform vec3 uGlass, uFrame, uSilver, uBronze, uGranite, uRib;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float grid(float x, float p, float hw, float aa) { return thin(abs(fract(x / p + 0.5) - 0.5) * p, hw, aa); }
// a muted sky above the horizon, streets and buildings below
vec3 skyRefl(vec3 R, vec3 nn) {
  vec3 rf = reflect(R, nn);
  vec3 s = mix(uHorizon, uSkyMid, clamp(rf.y * 1.6 + 0.15, 0.0, 1.0));
  s = mix(vec3(0.1, 0.11, 0.12) + uHorizon * 0.25, s, smoothstep(-0.02, 0.2, rf.y));
  return mix(s, vec3(luma(s)), 0.3) * (1.0 - 0.85 * uNight);
}`,
    fragmentMain: /* glsl */ `
int kind = int(vW.w + 0.5);
float u = vW.x, v = vW.y;
float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4);
vec3 n0 = n;
vec3 R = normalize(vWorld - uCamPos);
float rN = max(-dot(R, n0), 0.04);
vec3 wc = vec3(1.0, 0.82, 0.58);
float glow = 0.0;
if (kind == 1 || kind == 2) {
  // ---- granite: floor joints in line with the window rows, a vertical joint every 1.8 m on blank stone
  vec3 st = vColor * (0.94 + 0.08 * vnoise(vec2(u * 0.6, v * 0.45) + vQ.x));
  float j = grid(v - 12.0, 3.96, 0.012, av);
  if (kind == 1) j = max(j, grid(u, 1.8, 0.01, au));
  albedo = st * (1.0 - 0.14 * j);
  if (kind == 2) {
    // ---- deep punched windows: each opening is traced as a 1 m deep box (jambs, head, sill, dark glass)
    float uA = vQ.x, nb = vQ.y, bw = vQ.z, ow = vQ.w;
    float uu = u - uA, bi = floor(uu / bw), fu = uu - bi * bw;
    float vv = v - 12.0, ri = floor(vv / 3.96), fv = vv - ri * 3.96;
    if (bi >= 0.0 && bi < nb && ri >= 0.0 && ri < 25.0) {
      float u0 = 0.5 * (bw - ow), u1 = u0 + ow;
      const float v0 = 0.7, v1 = 3.2, D = 1.0;
      float fine = smoothstep(1.2, 3.5, min(ow / au, (v1 - v0) / av));
      float seed = floor(n0.x * 3.0 + 3.5) * 7.0 + floor(n0.z * 3.0 + 3.5) * 29.0 + nb * 3.0;
      float on = step(hash2(vec2(bi + seed, ri * 3.0 + 11.0)), 0.12);
      float openA = ow * (v1 - v0) / (bw * 3.96);
      vec3 aD = albedo, nD = n0; float kD = 1.0, gD = 0.0;
      if (fu > u0 && fu < u1 && fv > v0 && fv < v1) {
        vec3 T = normalize(vec3(-n0.z, 0.0, n0.x));
        vec2 k = vec2(dot(R, T), R.y) / max(rN, 0.04);
        float sU = k.x > 1e-4 ? (u1 - fu) / k.x : (k.x < -1e-4 ? (u0 - fu) / k.x : 1e4);
        float sV = k.y > 1e-4 ? (v1 - fv) / k.y : (k.y < -1e-4 ? (v0 - fv) / k.y : 1e4);
        float s = min(min(sU, sV), D);
        vec2 h = vec2(fu, fv) + k * s;
        vec3 sn = n0;
        if (s >= D - 1e-3) {
          // the glass at the back: dark tint, a little sky, a dark frame
          float fres = 0.08 + 0.45 * pow(1.0 - rN, 3.0);
          aD = mix(uGlass, skyRefl(R, n0), fres);
          float fr = max(thin(min(h.x - u0, u1 - h.x), 0.06, au), thin(min(h.y - v0, v1 - h.y), 0.06, av));
          fr = max(fr, thin(abs(h.x - 0.5 * (u0 + u1)), 0.03, au));
          aD = mix(aD, uFrame, fr);
          gD = on * (1.0 - fr) * (0.35 + 0.25 * smoothstep(1.2, 2.3, h.y - v0));
        } else if (sU < sV) { sn = k.x > 0.0 ? -T : T; aD = albedo * 0.9; }
        else { sn = k.y > 0.0 ? vec3(0.0, -1.0, 0.0) : vec3(0.0, 1.0, 0.0); aD = albedo * (k.y > 0.0 ? 0.72 : 1.0); }
        // sun shadow inside the box: does the ray to the sun leave through the opening?
        vec3 Ls = vec3(dot(uSunDir, T), uSunDir.y, dot(uSunDir, n0));
        float sl = 0.0;
        if (Ls.z > 0.01) { vec2 ex = h + Ls.xy / Ls.z * s; sl = step(u0, ex.x) * step(ex.x, u1) * step(v0, ex.y) * step(ex.y, v1); }
        float nd = dot(sn, uSunDir);
        if (sl < 0.5 && nd > -0.15) sn = normalize(sn - uSunDir * (nd + 0.15));
        nD = sn; kD = 1.0 - 0.5 * s / D;
      }
      // far away the cells blend to their average: stone, shadowed jambs and dark glass
      vec3 avg = mix(albedo, mix(uGlass, albedo * 0.45, 0.35), openA * 0.85);
      albedo = mix(avg, aD, fine);
      n = normalize(mix(n0, nD, fine));
      shadeK = mix(1.0 - 0.1 * openA, kD, fine);
      glow = mix(0.12 * 0.4 * openA, gD, fine);
    }
  }
} else if (kind == 3) {
  // ---- glazing: tall panes on a vQ.x pitch, transom at 3.4 m; stone band from vQ.y up (if set)
  float pw = vQ.x, ci = floor(u / pw);
  float mul = max(grid(u, pw, 0.05, au), grid(v, 3.4, 0.06, av));
  float fres = 0.15 + 0.5 * pow(1.0 - rN, 2.0);
  float h1 = hash2(vec2(ci, floor(v / 3.4)) + 21.0);
  vec3 c = mix(vColor * (0.8 + 0.4 * h1), skyRefl(R, n0), fres);
  albedo = mix(c, vec3(0.05, 0.055, 0.06), mul);
  if (vQ.y > 0.5 && v > vQ.y) { albedo = vec3(0.6, 0.58, 0.54) * (1.0 - 0.12 * grid(v - vQ.y, 1.0, 0.01, av)); mul = 1.0; }
  glow = (1.0 - mul) * (0.25 + 0.2 * h1) * step(0.0, v);
} else if (kind == 4) {
  // ---- roofs: membrane seams and stains
  vec2 p = vWorld.xz;
  albedo = vColor * (0.86 + 0.2 * fbm3(p * 0.13)) * (1.0 - 0.06 * grid(p.x + p.y, 1.8, 0.03, max(fwidth(p.x), 1e-4)));
} else if (kind == 5) {
  // ---- skylight glass with light ribs (pyramids: diagonal grid; dome: radial ribs and rings)
  float rib = max(grid(u, 1.0, 0.04, au), grid(v, 1.0, 0.05, av));
  float fres = 0.2 + 0.6 * pow(1.0 - rN, 2.0);
  albedo = mix(mix(vColor, skyRefl(R, n0), fres), uRib, rib);
  glow = (1.0 - rib) * 0.25;
  wc = vec3(1.0, 0.86, 0.66);
} else if (kind == 6) {
  // ---- plain red panel / disc, lit at night
  albedo = vColor;
  emissive += vColor * (0.03 + 1.1 * uNight);
} else if (kind == 7) {
  // ---- red aircraft light (slow pulse)
  albedo = vColor;
  emissive += vec3(1.0, 0.03, 0.02) * (0.3 + 4.0 * uNight * (0.6 + 0.4 * step(0.5, fract(uTime * 0.5))));
} else if (kind == 8) {
  // ---- USA Building curtain wall: blue-teal glass, silver transoms every 3.9 m, heavy silver verticals on a
  // vQ.x pitch with thin dark sub-mullions; a bronze attic band with louvres; a granite base two floors tall.
  float P = vQ.x, Hh = vQ.y;
  float fl = floor(v / 3.9), fv = v - fl * 3.9;
  float heavy = grid(u, P, 0.2, au), sub = grid(u, P / 4.0, 0.03, au), tr = grid(v, 3.9, 0.1, av);
  float fres = 0.3 + 0.5 * pow(1.0 - rN, 2.0);
  float h1 = hash2(vec2(floor(u / P), fl) + 5.0);
  vec3 g = mix(vColor * (0.85 + 0.3 * h1), skyRefl(R, n0) * vec3(0.85, 0.97, 1.05), fres);
  g = mix(g, g * 0.55, inside(fv, 0.0, 1.0, av));   // spandrel glass reads darker
  albedo = mix(mix(g, uFrame, sub * 0.8), uSilver, max(heavy, tr));
  glow = step(hash2b(vec2(floor(u / (P / 4.0)), fl)), 0.15) * (1.0 - max(heavy, tr)) * (1.0 - sub) * inside(fv, 1.0, 3.8, av) * 0.3;
  if (v > Hh - 5.0 && Hh > 30.0) {
    float lv = inside(fract(u / 2.0) * 2.0, 0.5, 1.5, au) * inside(v, Hh - 3.3, Hh - 2.3, av);
    albedo = mix(uBronze * (0.95 + 0.1 * vnoise(vec2(u, v) * 0.5)), vec3(0.04), lv);
    glow = 0.0;
  } else if (v < 7.8 && Hh > 30.0) {
    float pier = inside(abs(fract(u / P + 0.5) - 0.5) * P, -1.0, 0.9, au);
    albedo = mix(mix(vec3(0.03, 0.035, 0.04), skyRefl(R, n0), 0.25), uGranite, max(pier, 1.0 - step(0.6, v)));
    glow = (1.0 - pier) * 0.3;
  } else if (Hh < 30.0) {
    float pier = inside(abs(fract(u / P + 0.5) - 0.5) * P, -1.0, 1.2, au);
    albedo = mix(albedo, uGranite, max(pier, step(Hh - 2.0, v)));
  }
} else if (kind == 9) {
  // ---- office: light stone with continuous dark ribbon windows, 1.6 m tall, every 3.9 m
  float fl = floor(v / 3.9), fv = v - fl * 3.9;
  float rib = inside(fv, 1.05, 2.65, av) * step(1.0, fl) * step(fl, 8.0);
  float ground = inside(v, 0.0, 3.3, av);
  float mul = grid(u, 1.5, 0.03, au);
  float fres = 0.12 + 0.5 * pow(1.0 - rN, 2.0);
  vec3 g = mix(vec3(0.028, 0.04, 0.056), skyRefl(R, n0), fres);
  albedo = mix(vColor * (0.94 + 0.08 * vnoise(vec2(u, v) * 0.4)), mix(g, vec3(0.05), mul), max(rib, ground));
  glow = max(rib, ground) * (1.0 - mul) * step(hash2(vec2(floor(u / 6.0), fl) + 9.0), 0.2) * 0.3;
} else if (kind == 10) {
  // ---- reception: white marble with grey veining; on the north front the porte-cochere, the 4 x 4 picture
  // window in a 12 m stone frame and glazed lanterns at the outer upper corners
  float vein = smoothstep(0.58, 0.8, fbm3(vec2(u * 0.35 + v * 0.22, v * 0.5 - u * 0.1)));
  albedo = vColor * (0.95 + 0.06 * vnoise(vec2(u, v) * 0.8)) * (1.0 - 0.14 * vein);
  albedo *= 1.0 - 0.1 * grid(v, 1.2, 0.008, av);
  if (vQ.x > 0.5 && vQ.x < 1.5) {
    float du = abs(u - vQ.y);
    float porte = inside(du, -1.0, 7.5, au) * inside(v, -1.0, 5.2, av);
    float pic = inside(du, -1.0, 4.5, au) * inside(v, 7.2, 13.6, av);
    float lant = inside(du, 9.0, 15.0, au) * inside(v, 10.0, 14.4, av);
    float bars = max(grid(du + 4.5, 2.25, 0.07, au), grid(v - 7.2, 1.6, 0.07, av));
    float fres = 0.2 + 0.5 * pow(1.0 - rN, 2.0);
    vec3 g = mix(vec3(0.06, 0.07, 0.075), skyRefl(R, n0), fres);
    albedo = mix(albedo, vec3(0.05, 0.05, 0.05), porte);
    albedo = mix(albedo, mix(g, vec3(0.85, 0.85, 0.84), bars), pic);
    albedo = mix(albedo, mix(g, vec3(0.8), grid(du, 1.5, 0.05, au)), lant);
    glow = porte * 0.5 + pic * (1.0 - bars) * 0.6 + lant * 0.5;
  } else if (vQ.x > 1.5) {
    // the other sides: two glazed bands on the upper floors (balcony, patio and cafe glazing), 4 m panes
    float win = inside(fract(u / 6.0) * 6.0, 1.0, 5.0, au) * max(inside(v, 4.6, 7.4, av), inside(v, 9.4, 12.2, av));
    albedo = mix(albedo, mix(vec3(0.06, 0.07, 0.075), skyRefl(R, n0), 0.2 + 0.5 * pow(1.0 - rN, 2.0)), win);
    glow = win * 0.45;
  }
} else {
  // ---- plain stone, metal, membrane
  albedo = vColor * (0.95 + 0.08 * vnoise(vWorld.xz * 0.5 + vWorld.y * 0.3));
}
emissive += wc * glow * uNight;
`,
  });
}
