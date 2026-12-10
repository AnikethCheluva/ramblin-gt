// West Village Dining Commons ("Willage"), Lake|Flato (design architect) with Cooper Carry for Georgia Tech Dining,
// opened 2017 on a former parking lot at 8th Street and McMillan. See research/dining.md (lf_N11, lf_N13, cc_1..3,
// dn_wv_main, c10). A three-storey glass and metal block under one flat white canopy floating ~15 m up on thin white
// columns; terraces stacked at the north-east corner and along the courtyard face; a silver corrugated stair tower with
// a tall slot; "WEST VILLAGE" letters on a beam over the 8th Street entrance. A two-storey corrugated music wing
// (rehearsal rooms) closes the courtyard on the south under its own thin canopy, with a buff-brick core and a raised
// box on its roof. Courtyard (north-east, open to 8th Street): paved plaza and arcade, a raised water basin by the
// corner, a gravel café terrace with seat walls, a rain garden along the street, the lawn.
// One merged mesh, ONE material: mullions, X-bracing, corrugation, pavers, the letters' glow and the night light are
// painted in the fragment shader from a per-vertex kind (aK).

export const meta = {
  key: 'west_village',
  name: 'West Village',
  osmIds: ['w516716115', 'w516716114'],
  anchor: [-684, -520],
  facts: [
    'Opened 2017 on a former parking lot',
    'Designed by Lake|Flato with Cooper Carry',
    'Terraces on all three levels under one big roof',
    'Students call it Willage',
  ],
};

// Surface kinds painted by the shader.
const PLAIN = 0, GLASS = 1, WIN = 2, METAL = 3, SOFFIT = 4, ROOF = 5, PERF = 6, PAVE = 7, GRAVEL = 8, WATER = 9,
  LETTER = 10, BANNER = 11, BRICK = 12, WOOD = 13, LAWN = 14, PLANT = 15, CONC = 16, STAIR = 17;

// Building frame: origin at the OSM north-east corner of the main block (w516716115), u east along its north face,
// v south along its east face (the block is turned 1.78 degrees off the local grid). World (x, z) = P(u, v).
const OX = -676.3, OZ = -540.1, TH = 0.0311, CS = Math.cos(TH), SN = Math.sin(TH);
const P = (u, v) => [OX + u * CS - v * SN, OZ + u * SN + v * CS];

// Heights over the ground-floor datum L1: second and third floors, box top, the north band (stair tower and the parapet
// round the open L3 deck; the canopy floats ~5 m above it), canopy (girders, beams, soffit, top).
const S2 = 4.4, S3 = 8.4, TOPB = 13.2, TOWER = 9.3, GIRD = 13.7, BEAM = 14.0, SOF = 14.45, CTOP = 14.95;
// The silver stair tower on the north front (its east side lines the entrance) and its tall slot.
const TW0 = -15.7, TW1 = -10.9, SLOT = [-13.25, -12.25];
// Main block: the three-storey box (courtyard glass, south pier, south, west; its third floor sets back to v = 3.8)
// and the two-storey north band in front of it (north wall, stair tower, corner entrance notch) under an open L3 deck.
const BOX3 = [[-5.0, 3.8], [-5.0, 33.6], [-1.6, 33.6], [-1.6, 41.0], [-31.0, 41.0], [-31.0, 3.8]];
const NBAND = [[-31.0, 0.0], [TW0, 0.0], [TW0, -0.6], [TW1, -0.6], [TW1, 3.0], [-5.0, 3.0], [-5.0, 3.8], [-31.0, 3.8]];
const CAN = [-31.6, 0.8, -4.5, 41.6];                     // canopy u0, u1, v0, v1 (overhangs the street side)
const COLS = [[-1.2, -2.4], [-8.6, -2.4], [-16.0, -2.4], [-22.5, -2.4], [-29.0, -2.4],
  [-1.2, 3.8], [-1.2, 10.0], [-1.2, 16.2], [-1.2, 22.4], [-1.2, 28.6], [-1.2, 34.8]];
const TER2 = [[TW1, -2.55], [-1.45, -2.55], [-1.45, 33.6], [-5.0, 33.6], [-5.0, 3.0], [TW1, 3.0]];
const TER3 = [[TW1, -2.55], [-1.45, -2.55], [-1.45, 3.8], [-5.0, 3.8], [-5.0, 3.0], [TW1, 3.0]];
const TER3B = [[-5.0, 10.0], [-1.45, 10.0], [-1.45, 16.2], [-5.0, 16.2]];
const STRIP = [[-32.6, 36.8], [-31.0, 36.8], [-31.0, 41.0], [0.0, 41.0], [0.0, 45.2], [-3.3, 45.2], [-3.3, 47.3], [-32.6, 47.3]];
const ANNEX = [[-38.0, 2.2], [-31.0, 2.2], [-31.0, 36.8], [-38.0, 36.8]];
// Music wing (OSM w516716114 in the frame), its roof slab with the north canopy, the upper terrace at its west end.
const MW = [[3.29, 47.82], [3.17, 31.02], [32.77, 30.8], [32.89, 44.1], [30.49, 44.37], [30.6, 47.77]];
const MROOF = [[2.9, 27.6], [33.2, 27.6], [33.2, 44.4], [30.8, 44.4], [30.8, 48.1], [2.9, 48.1]];
const mN = (u) => 31.02 - 0.00743 * (u - 3.17);           // its north wall
const TU = 9.5, TV = 34.0;                                // terrace: east end, recessed glass
const MCOLS = [9.5, 14.0, 18.5, 23.0, 27.5, 32.0];
// Courtyard.
const vS = (u) => -5.81 - 0.0313 * u;                     // south edge of the 8th Street sidewalk (OSM w447781575)
const BASIN = [-0.6, 10.5, -3.6, -0.6];
const CAFE = [11.5, 27.0, -3.2, 8.5];
const TABLES = [[14.5, -0.6], [18.6, 0.4], [22.6, -0.9], [15.4, 4.3], [19.6, 5.1], [23.6, 4.0]];
const EAST = 35.0;                                        // lawn edge at the McMillan Street sidewalk

export async function build(ctx) {
  const { THREE } = ctx;
  const H = ctx.heightAt;
  const Hf = (u, v) => H(...P(u, v));
  const C = (hex) => ctx.look.lin(hex);
  const col = {
    white: C('#EEEEEA'), column: C('#DADAD5'), soffit: C('#86705A'), beam: C('#CDCECB'), roof: C('#E2E2DD'), guard: C('#DEDDD8'),
    silver: C('#A9AEB5'), metal: C('#BEC2C8'), mmetal: C('#B2B5B9'), glass: C('#57605A'), win: C('#435459'),
    dark: C('#4A4D50'), letters: C('#BBB9BD'), navy: C('#003057'), brick: C('#C39A75'), wood: C('#B47A45'),
    conc: C('#C9C6BE'), deck: C('#D3D1CA'), pave: C('#B8B5AD'), gravel: C('#9D9E98'), lawn: C('#5E7D38'),
    water: C('#3B4648'), plant: C('#646E3C'), grass: C('#8E9C50'), tan: C('#B3A877'), slot: C('#3A3430'), table: C('#55585B'),
    chairB: C('#2D7FB8'), chairG: C('#8DBF3A'),
  };
  const G = geoBuilder(THREE);
  const nrm = new THREE.Vector3();

  // ---------------------------------------------------------------- frame helpers
  const wall = (ua, va, ub, vb, y0, y1, c, k, yb0 = y0, yb1 = y1) => {
    const [ax, az] = P(ua, va), [bx, bz] = P(ub, vb);
    G.wall(ax, az, bx, bz, y0, y1, c, k, yb0, yb1);
  };
  const flat = (ring, y, up, c, k) => G.hpoly(ring.map(([u, v]) => P(u, v)), y, up, c, k);
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const box = (u0, u1, v0, v1, y0, y1, c, k, top = true, bottom = false) => {
    wall(u0, v0, u1, v0, y0, y1, c, k); wall(u1, v0, u1, v1, y0, y1, c, k);
    wall(u1, v1, u0, v1, y0, y1, c, k); wall(u0, v1, u0, v0, y0, y1, c, k);
    if (top) flat(rect(u0, u1, v0, v1), y1, true, c, k);
    if (bottom) flat(rect(u0, u1, v0, v1), y0, false, c, k);
  };
  const minH = (ua, va, ub, vb) => {
    const n = Math.max(1, Math.ceil(Math.hypot(ub - ua, vb - va) / 2.5));
    let m = 1e9;
    for (let i = 0; i <= n; i++) m = Math.min(m, Hf(ua + ((ub - ua) * i) / n, va + ((vb - va) * i) / n));
    return m;
  };
  // Bottom of a wall: below the datum and half a metre into the ground (the site falls ~5 m to the north-east).
  const yb = (ua, va, ub, vb, datum) => Math.min(datum - 0.3, minH(ua, va, ub, vb) - 0.5);
  // Terrain-following patch, lifted `lift` m; v0 / v1 may be functions of u. Vertices every <= 2.5 m.
  const patch = (u0, u1, v0, v1, lift, c, k) => {
    const f0 = typeof v0 === 'function' ? v0 : () => v0, f1 = typeof v1 === 'function' ? v1 : () => v1;
    const nu = Math.max(1, Math.ceil((u1 - u0) / 2.5));
    let span = 0;
    for (let i = 0; i <= nu; i++) { const u = u0 + ((u1 - u0) * i) / nu; span = Math.max(span, f1(u) - f0(u)); }
    const nv = Math.max(1, Math.ceil(span / 2.5)), ids = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = u0 + ((u1 - u0) * i) / nu, v = f0(u) + ((f1(u) - f0(u)) * j) / nv, [x, z] = P(u, v);
      ctx.terrain.normalAt(x, z, nrm);
      ids.push(G.vert(x, H(x, z) + lift, z, nrm.x, nrm.y, nrm.z, c, k));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = ids[j * (nu + 1) + i], b = ids[j * (nu + 1) + i + 1], cc = ids[(j + 1) * (nu + 1) + i], d = ids[(j + 1) * (nu + 1) + i + 1];
      G.tri(a, cc, b, 0, 1, 0); G.tri(b, cc, d, 0, 1, 0);
    }
  };

  // Ground-floor datum at the 8th Street entrance; the music wing sits a little lower, at the lawn.
  const L1 = Math.round((Hf(-7, 1.5) + 0.1) * 20) / 20;
  const L1m = Math.round((Hf(10, 30.5) + 0.1) * 20) / 20;
  const T = L1 + TOPB;
  const silver = [METAL, 0, 0.16, 1.0], light = [METAL, 1, 0.22, 0.55], mmet = [METAL, 0, 0.12, 0.8];
  const glassK = (b, t) => [GLASS, b, t, L1], winK = (b, t, d = L1) => [WIN, b, t, d];

  // ---------------------------------------------------------------- main block: glass, tower, metal
  {
    const TT = L1 + TOWER, D3 = L1 + S3;   // top of the north band (tower, parapet); the open third-floor deck
    // corner entrance glass and the courtyard face (white X-bracing); the third floor sets back to v = 3.8
    let b = yb(TW1, 3.0, -5.0, 3.0, L1);
    wall(TW1, 3.0, -5.0, 3.0, b, D3, col.glass, glassK(b, D3));
    b = yb(-5.0, 3.0, -5.0, 33.6, L1);
    wall(-5.0, 3.0, -5.0, 3.8, b, D3, col.glass, glassK(b, D3));
    wall(-5.0, 3.8, -5.0, 33.6, b, T, col.glass, glassK(b, T));
    wall(-31.0, 3.8, -5.0, 3.8, D3, T, col.win, winK(D3, T));   // no bracing reads over the north parapet
    // silver pier closing the south end of the terraces
    b = yb(-5.0, 33.6, -1.6, 41.0, L1);
    wall(-5.0, 33.6, -1.6, 33.6, b, T, col.silver, silver);
    wall(-1.6, 33.6, -1.6, 41.0, b, T, col.silver, silver);
    // south and west: light metal above the two-storey wings
    wall(-1.6, 41.0, -31.0, 41.0, L1 + S3 - 0.2, T, col.metal, light);
    wall(-31.0, 41.0, -31.0, 3.8, L1 + S3 - 0.2, T, col.metal, light);
    wall(-31.0, 3.8, -31.0, 0.0, L1 + S3 - 0.2, TT, col.metal, light);
    b = yb(-31.0, 2.2, -31.0, 0.0, L1);
    wall(-31.0, 2.2, -31.0, 0.0, b, L1 + S3 - 0.2, col.metal, light);
    // north wall west of the tower: light metal, a two-storey glass strip, the street storefront, a ribbon window
    b = yb(-31.0, 0.0, TW0, 0.0, L1);
    wall(-31.0, 0.0, TW0, 0.0, b, TT, col.metal, light);
    const o = -0.05;   // windows stand 5 cm proud of the cladding
    wall(TW0 - 3.4, o, TW0 - 0.15, o, b, L1 + S3 - 0.1, col.win, winK(b, L1 + S3 - 0.1));
    wall(-28.5, o, -19.3, o, b, L1 + 3.7, col.win, winK(b, L1 + 3.7));
    wall(-30.6, o, -23.8, o, L1 + 5.3, L1 + 7.5, col.win, winK(L1 + 5.3, L1 + 7.5));
    // the open third-floor deck behind it: the parapet's inner faces and caps
    flat(NBAND, D3, true, col.deck, [CONC]);
    wall(TW0, 0.15, -30.85, 0.15, D3, TT, col.metal, light);
    wall(-30.85, 0.15, -30.85, 3.8, D3, TT, col.metal, light);
    flat(rect(-31.0, TW0, 0.0, 0.15), TT, true, col.white, [PLAIN]);
    flat(rect(-31.0, -30.85, 0.15, 3.8), TT, true, col.white, [PLAIN]);
    // the silver stair tower and its tall slot; it stops at the parapet, well under the canopy
    b = yb(TW0, -0.6, TW1, -0.6, L1);
    const s0 = L1 + 2.6, s1 = L1 + 7.1;
    wall(TW0, 0.0, TW0, -0.6, b, TT, col.silver, silver);
    wall(TW0, -0.6, SLOT[0], -0.6, b, TT, col.silver, silver);
    wall(SLOT[0], -0.6, SLOT[1], -0.6, b, s0, col.silver, silver);
    wall(SLOT[0], -0.6, SLOT[1], -0.6, s1, TT, col.silver, silver);
    wall(SLOT[1], -0.6, TW1, -0.6, b, TT, col.silver, silver);
    // the stair sits 0.3 m behind the face so the jambs hide little of it from the street
    wall(SLOT[0], -0.3, SLOT[1], -0.3, s0, s1, col.slot, [STAIR, SLOT[0], SLOT[1] - SLOT[0], s0]);
    wall(SLOT[0], -0.6, SLOT[0], -0.3, s0, s1, col.silver, [METAL, 0, 0.16, 0.5]);
    wall(SLOT[1], -0.3, SLOT[1], -0.6, s0, s1, col.silver, [METAL, 0, 0.16, 0.5]);
    flat(rect(SLOT[0], SLOT[1], -0.6, -0.3), s0, true, col.silver, [PLAIN]);
    flat(rect(SLOT[0], SLOT[1], -0.6, -0.3), s1, false, col.silver, [PLAIN]);
    wall(TW0, 3.0, TW0, 0.0, D3, TT, col.silver, silver);
    wall(TW1, 3.0, TW0, 3.0, D3, TT, col.silver, silver);
    flat(rect(TW0, TW1, -0.6, 3.0), TT, true, col.roof, [ROOF]);
    // tower east side: the wood-lined entrance under the porch, silver above
    const yw = L1 + S2 - 0.35;
    wall(TW1, -0.6, TW1, 3.0, b, yw, col.wood, [WOOD]);
    wall(TW1, -0.6, TW1, 3.0, yw, TT, col.silver, silver);
    flat(BOX3, T, true, col.roof, [ROOF]);
  }

  // ---------------------------------------------------------------- two-storey wings (south strip, west annex)
  {
    const T2 = L1 + S3;
    const low = (ring, skip) => {
      for (let i = 0; i < ring.length; i++) {
        if (skip.includes(i)) continue;
        const [ua, va] = ring[i], [ub, vb] = ring[(i + 1) % ring.length];
        wall(ua, va, ub, vb, yb(ua, va, ub, vb, L1), T2, col.metal, light);
      }
      flat(ring, T2, true, col.roof, [ROOF]);
    };
    low(STRIP, [0, 1, 2]);
    wall(-1.6, 41.0, 0.0, 41.0, yb(-1.6, 41.0, 0.0, 41.0, L1), T2, col.metal, light);
    low(ANNEX, [1]);
  }

  // ---------------------------------------------------------------- the canopy, its beams and columns
  {
    const [u0, u1, v0, v1] = CAN, yS = L1 + SOF, yT = L1 + CTOP, yB = L1 + BEAM, yG = L1 + GIRD;
    flat(rect(u0, u1, v0, v1), yT, true, col.roof, [ROOF]);
    flat(rect(u0, u1, v0, v1), yS, false, col.soffit, [SOFFIT, 0, 0.3, 1]);
    wall(u0, v0, u1, v0, yS, yT, col.white, [PLAIN]); wall(u1, v0, u1, v1, yS, yT, col.white, [PLAIN]);
    wall(u1, v1, u0, v1, yS, yT, col.white, [PLAIN]); wall(u0, v1, u0, v0, yS, yT, col.white, [PLAIN]);
    const bm = col.beam;           // light grey steel, a step brighter than the ribbed deck it carries
    const beamU = (v, w, y) => {   // east-west beam under the deck, ends showing at the fascia
      flat(rect(u0, u1, v - w, v + w), y, false, bm, [PLAIN]);
      wall(u0, v - w, u1, v - w, y, yS, bm, [PLAIN]); wall(u1, v + w, u0, v + w, y, yS, bm, [PLAIN]);
      wall(u1, v - w, u1, v + w, y, yS, bm, [PLAIN]); wall(u0, v + w, u0, v - w, y, yS, bm, [PLAIN]);
    };
    for (let v = v0 + 0.9; v < v1 - 0.5; v += 3.07) beamU(v, 0.11, yB);
    beamU(-2.4, 0.18, yG);                                 // girder on the north column line
    for (const u of [-1.2, -8.6, -16.0, -22.5, -29.0]) {   // a deep girder runs back from every front column
      const w = 0.18;
      flat(rect(u - w, u + w, v0, v1), yG, false, bm, [PLAIN]);
      wall(u + w, v0, u + w, v1, yG, yS, bm, [PLAIN]); wall(u - w, v1, u - w, v0, yG, yS, bm, [PLAIN]);
      wall(u - w, v0, u + w, v0, yG, yS, bm, [PLAIN]); wall(u + w, v1, u - w, v1, yG, yS, bm, [PLAIN]);
    }
    for (const [cu, cv] of COLS) { const [x, z] = P(cu, cv); G.cyl(x, z, 0.21, H(x, z) - 0.3, yG, 10, col.column, [PLAIN]); }
  }

  // ---------------------------------------------------------------- terraces: porches at the corner, the courtyard deck
  {
    const guard = (ua, va, ub, vb, y, solid) => {
      const L = Math.hypot(ub - ua, vb - va), du = (ub - ua) / L, dv = (vb - va) / L, iu = -dv * 0.06, iv = du * 0.06;
      const h = solid ? 1.3 : 1.1, k = solid ? [PLAIN] : [PERF, y + h], c = solid ? col.white : col.guard;
      wall(ua, va, ub, vb, y, y + h, c, k);
      wall(ub + iu, vb + iv, ua + iu, va + iv, y, y + h, c, k);
      flat([[ua, va], [ub, vb], [ub + iu, vb + iv], [ua + iu, va + iv]], y + h, true, col.white, [PLAIN]);
    };
    // The corner porches are heavy trays: a 0.75 m edge beam (inner face and underside, 0.3 m wide) under a 1.3 m parapet.
    const terrace = (ring, y, edges) => {
      flat(ring, y, true, col.deck, [CONC]);
      flat(ring, y - 0.35, false, col.soffit, [SOFFIT, 1, 0.3, 1]);
      for (const [ua, va, ub, vb, g] of edges) {
        const d = g === 1 ? 0.75 : 0.35;
        wall(ua, va, ub, vb, y - d, y, col.white, [PLAIN]);
        if (g === 1) {
          const L = Math.hypot(ub - ua, vb - va), iu = (-(vb - va) / L) * 0.3, iv = ((ub - ua) / L) * 0.3;
          wall(ub + iu, vb + iv, ua + iu, va + iv, y - d, y - 0.35, col.white, [PLAIN]);
          flat([[ua, va], [ub, vb], [ub + iu, vb + iv], [ua + iu, va + iv]], y - d, false, col.white, [PLAIN]);
        }
        if (g) guard(ua, va, ub, vb, y, g === 1);
      }
    };
    const y2 = L1 + S2, y3 = L1 + S3;
    // g: 1 solid white parapet (the corner porches), 2 perforated guard
    terrace(TER2, y2, [[TW1, -2.55, -1.45, -2.55, 1], [-1.45, -2.55, -1.45, 3.0, 1], [-1.45, 3.0, -1.45, 33.6, 2], [TW1, -0.6, TW1, -2.55, 1]]);
    terrace(TER3, y3, [[TW1, -2.55, -1.45, -2.55, 1], [-1.45, -2.55, -1.45, 3.0, 1], [-1.45, 3.0, -1.45, 3.8, 2],
      [-1.45, 3.8, -5.0, 3.8, 2], [TW1, -0.6, TW1, -2.55, 1]]);
    terrace(TER3B, y3, [[-5.0, 10.0, -1.45, 10.0, 2], [-1.45, 10.0, -1.45, 16.2, 2], [-1.45, 16.2, -5.0, 16.2, 2]]);
  }

  // ---------------------------------------------------------------- the entrance: letter beam, letters, banner
  box(-8.6, -1.2, -2.62, -2.33, L1 + 2.7, L1 + 3.0, col.white, [PLAIN], true, true);
  letters(G, P, 'WEST VILLAGE', -4.9, -2.475, L1 + 3.0, 0.55, col.letters);
  {   // navy banner with Buzz Gold rules on the corner column, facing the street
    const y0 = L1 + 3.2, h = 4.8, u0 = -1.58, u1 = -0.82, v = -2.7, k = [BANNER, y0, h, (u0 + u1) / 2];
    wall(u0, v - 0.01, u1, v - 0.01, y0, y0 + h, col.navy, k);
    wall(u1, v + 0.01, u0, v + 0.01, y0, y0 + h, col.navy, k);
  }

  // ---------------------------------------------------------------- music wing
  {
    const MT = L1m + 8.6, MTOP = L1m + 8.95, yT2 = L1m + S2, yP = yT2 + 1.05;
    const side = (ua, va, ub, vb, top) => {   // concrete plinth below the floor, corrugated metal above
      const b = yb(ua, va, ub, vb, L1m);
      wall(ua, va, ub, vb, b, L1m + 0.05, col.conc, [CONC]);
      wall(ua, va, ub, vb, L1m, top, col.mmetal, mmet);
    };
    side(3.17, 31.02, TU, mN(TU), yP);                     // under the terrace: storefront, parapet
    side(TU, mN(TU), 32.77, 30.8, MT);
    side(32.77, 30.8, 32.89, 44.1, MT); side(32.89, 44.1, 30.49, 44.37, MT); side(30.49, 44.37, 30.6, 47.77, MT);
    side(30.6, 47.77, 3.29, 47.82, MT);
    side(3.29, 47.82, 3.2, TV, MT); side(3.2, TV, 3.17, 31.02, yP);
    // north front: dark-framed storefronts and doors, the upper window, a clerestory, a dark panel (5 cm proud)
    const mwin = (u0, u1, y0, y1, c = col.win, k = winK(y0, y1, L1m)) => wall(u0, mN(u0) - 0.05, u1, mN(u1) - 0.05, y0, y1, c, k);
    mwin(3.6, 9.1, L1m, L1m + 3.9);
    mwin(10.0, 15.0, L1m, L1m + 3.6); mwin(10.0, 15.0, L1m + 5.4, L1m + 8.2);
    mwin(15.5, 19.6, L1m, L1m + 3.2, col.dark, [PLAIN]);
    mwin(20.0, 25.5, L1m, L1m + 3.6);
    mwin(20.0, 31.0, L1m + 7.2, L1m + 8.3);
    // upper terrace at the west end: deck, recessed glass, side wall, parapet faces and caps
    flat([[3.2, mN(3.2)], [TU, mN(TU)], [TU, TV], [3.2, TV]], yT2, true, col.deck, [CONC]);
    wall(3.2, TV, TU, TV, yT2, MT, col.win, winK(yT2, MT, L1m));
    wall(TU, TV, TU, mN(TU), yT2, MT, col.mmetal, mmet);
    wall(TU, mN(TU) + 0.2, 3.4, mN(3.4) + 0.2, yT2, yP, col.mmetal, mmet);
    wall(3.4, mN(3.4) + 0.2, 3.4, TV, yT2, yP, col.mmetal, mmet);
    flat([[3.17, mN(3.17)], [TU, mN(TU)], [TU, mN(TU) + 0.2], [3.4, mN(3.4) + 0.2]], yP, true, col.white, [PLAIN]);
    flat([[3.17, mN(3.17)], [3.4, mN(3.4) + 0.2], [3.4, TV], [3.2, TV]], yP, true, col.white, [PLAIN]);
    // roof slab and north canopy: white fascia, membrane, ribbed soffit
    for (let i = 0; i < MROOF.length; i++) {
      const [ua, va] = MROOF[i], [ub, vb] = MROOF[(i + 1) % MROOF.length];
      wall(ua, va, ub, vb, MT, MTOP, col.white, [PLAIN]);
    }
    flat(MROOF, MTOP, true, col.roof, [ROOF]);
    flat(MROOF, MT, false, col.soffit, [SOFFIT, 0, 0.3, 1]);
    // rehearsal box and the buff-brick core on the roof
    box(15.0, 29.0, 35.0, 46.5, MTOP - 0.1, L1m + 10.9, col.mmetal, [METAL, 1, 0.25, 0.6], false);
    flat(rect(15.0, 29.0, 35.0, 46.5), L1m + 10.9, true, col.roof, [ROOF]);
    box(9.8, 15.0, 34.2, 39.5, MTOP - 0.1, L1m + 11.1, col.brick, [BRICK, L1m + 11.1 - 0.25], false);
    flat(rect(9.8, 15.0, 34.2, 39.5), L1m + 11.1, true, col.conc, [CONC]);
    for (const u of MCOLS) { const [x, z] = P(u, mN(u) - 2.7); G.cyl(x, z, 0.15, H(x, z) - 0.3, MT, 8, col.column, [PLAIN]); }
  }

  // ---------------------------------------------------------------- courtyard
  const vSw = (u) => vS(u) - 0.1;   // paving tucks 10 cm under the sidewalk ribbon
  patch(-31.0, TW0, vSw, 0.3, 0.07, col.pave, [PAVE]);             // along the north wall
  patch(TW0, TW1, vSw, -0.3, 0.07, col.pave, [PAVE]);             // in front of the tower
  patch(TW1, -5.0, vSw, 3.3, 0.07, col.pave, [PAVE]);               // entrance porch
  patch(-5.0, CAFE[0], vSw, 8.5, 0.07, col.pave, [PAVE]);            // corner plaza around the basin
  patch(-5.3, 4.5, 8.5, 31.0, 0.07, col.pave, [PAVE]);               // arcade along the courtyard glass
  patch(-1.9, 3.5, 31.0, 45.4, 0.07, col.pave, [PAVE]);              // passage between the blocks
  patch(3.5, 33.5, 27.0, (u) => mN(u) + 0.3, 0.07, col.pave, [PAVE]); // under the music wing canopy
  patch(CAFE[0], CAFE[1], CAFE[2], CAFE[3], 0.07, col.gravel, [GRAVEL]);
  patch(CAFE[0], EAST, vSw, CAFE[2], 0.09, col.plant, [PLANT]);      // rain garden along 8th Street
  patch(4.5, EAST, CAFE[3], 27.0, 0.05, col.lawn, [LAWN]);
  patch(CAFE[1], EAST, CAFE[2], CAFE[3], 0.05, col.lawn, [LAWN]);
  for (let u = 12.0, i = 0; u < EAST - 0.3; u += 0.85, i++) {        // ornamental grasses in the rain garden, four rows
    for (const row of [0.15, 0.38, 0.62, 0.85]) {
      const v = vS(u) + (CAFE[2] - vS(u)) * row + (hash(i, row * 10) - 0.5) * 0.35, [x, z] = P(u + (hash(row * 7, i) - 0.5) * 0.4, v);
      const y = H(x, z) - 0.05, h = 0.55 + 0.4 * hash(i, 5 + row * 3);
      G.tuft(x, y, z, 0.45 + 0.2 * hash(i, 9 + row * 3), h, hash(i, row * 13) > 0.3 ? col.grass : col.tan, [PLANT, y, h], i * 7 + row * 50);
    }
  }
  // raised water basin at the corner: concrete walls and rim, still water
  const [bu0, bu1, bv0, bv1] = BASIN, rim = Math.max(Hf(bu0, bv0), Hf(bu0, bv1)) + 0.55, water = rim - 0.12;
  {
    const ring = rect(bu0, bu1, bv0, bv1), inner = rect(bu0 + 0.3, bu1 - 0.3, bv0 + 0.3, bv1 - 0.3);
    for (let i = 0; i < 4; i++) {
      const [ua, va] = ring[i], [ub, vb] = ring[(i + 1) % 4], [ia, ja] = inner[i], [ib, jb] = inner[(i + 1) % 4];
      wall(ua, va, ub, vb, minH(ua, va, ub, vb) - 0.3, rim, col.conc, [CONC]);
      wall(ib, jb, ia, ja, water - 0.1, rim, col.conc, [CONC]);
      flat([[ua, va], [ub, vb], [ib, jb], [ia, ja]], rim, true, col.conc, [CONC]);
    }
    flat(inner, water, true, col.water, [WATER]);
  }
  // café terrace: concrete seat walls on the lawn sides, tables with blue and green chairs
  const seats = [];
  const seat = (ua, va, ub, vb) => {
    const L = Math.hypot(ub - ua, vb - va), n = Math.max(1, Math.round(L / 3.2)), du = (ub - ua) / L, dv = (vb - va) / L;
    const iu = -dv * 0.4, iv = du * 0.4;
    for (let i = 0; i < n; i++) {
      const p0 = [ua + (du * L * i) / n, va + (dv * L * i) / n], p1 = [ua + (du * L * (i + 1)) / n, va + (dv * L * (i + 1)) / n];
      const q = [p0, p1, [p1[0] + iu, p1[1] + iv], [p0[0] + iu, p0[1] + iv]];
      const top = Math.max(...q.map(([u, v]) => Hf(u, v))) + 0.45, bot = Math.min(...q.map(([u, v]) => Hf(u, v))) - 0.3;
      for (let e = 0; e < 4; e++) { const [a0, a1] = q[e], [b0, b1] = q[(e + 1) % 4]; wall(a0, a1, b0, b1, bot, top, col.conc, [CONC]); }
      flat(q, top, true, col.conc, [CONC]);
      seats.push([q, top]);
    }
  };
  seat(CAFE[1], CAFE[2], CAFE[1], CAFE[3]);
  seat(CAFE[1], CAFE[3], CAFE[0] + 1.5, CAFE[3]);
  TABLES.forEach(([u, v], i) => {
    const y = Hf(u, v) + 0.05;
    box(u - 0.35, u + 0.35, v - 0.35, v + 0.35, y + 0.71, y + 0.75, col.table, [PLAIN], true, true);
    box(u - 0.04, u + 0.04, v - 0.04, v + 0.04, y, y + 0.71, col.table, [PLAIN], false);
    for (const s of [-1, 1]) {
      const cu = u + s * 0.68, c = (i + (s > 0 ? 1 : 0)) % 3 ? col.chairB : col.chairG;
      box(cu - 0.22, cu + 0.22, v - 0.22, v + 0.22, y + 0.42, y + 0.47, c, [PLAIN], true, true);
      box(cu - 0.17, cu + 0.17, v - 0.17, v + 0.17, y, y + 0.42, col.table, [PLAIN], false);
      const bu = cu + s * 0.2;
      box(Math.min(bu, bu + s * 0.04), Math.max(bu, bu + s * 0.04), v - 0.22, v + 0.22, y + 0.47, y + 0.88, c, [PLAIN]);
    }
  });

  // ---------------------------------------------------------------- mesh, one material
  const mat = ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: FRAG_PARS,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uFrame: { value: new THREE.Vector4(OX, OZ, CS, SN) }, uSt: { value: new THREE.Vector2(S2, S3) },
      uGlassLo: { value: ctx.look.linV('#2E3A3E') }, uGlassHi: { value: ctx.look.linV('#8DA3AE') },
      uMull: { value: ctx.look.linV('#4B4843') }, uWhite: { value: ctx.look.linV('#E8E8E3') },
      uWarm: { value: ctx.look.linV('#FFC680') }, uCeil: { value: ctx.look.linV('#FFD9A0') },
      uSofL: { value: ctx.look.linV('#FFE6C2') }, uWood: { value: ctx.look.linV('#B47A45') },
      uMortar: { value: ctx.look.linV('#D8CBB5') }, uLetter: { value: ctx.look.linV('#F4B83E') },
      uGold: { value: ctx.look.linV('#EAAA00') },
    },
  });
  const mesh = new THREE.Mesh(G.build(), mat);
  mesh.matrixAutoUpdate = false;
  mesh.name = 'west_village';
  const group = new THREE.Group();
  group.add(mesh);
  ctx.castShadow(group);

  // ---------------------------------------------------------------- collision (ids 'west_village:...')
  const cl = ctx.collide, low = Math.min(L1, L1m) - 4;
  const poly = (ring, o) => cl.addPolygon(new Float32Array(ring.flatMap(([u, v]) => P(u, v))), o);
  poly(BOX3, { top: L1 + CTOP, bottom: low, id: 'west_village:hall' });
  poly(NBAND, { top: L1 + S3, bottom: low, id: 'west_village:hall' });   // the north band up to the open L3 deck
  poly(rect(TW0, TW1, -0.6, 3.0), { top: L1 + TOWER, bottom: low, id: 'west_village:hall' });
  for (const r of [rect(-31.0, TW0, 0.0, 0.15), rect(-31.0, -30.85, 0.15, 3.8)]) {
    poly(r, { top: L1 + TOWER, bottom: L1 + S3, id: 'west_village:guard', walkable: false });
  }
  poly(STRIP, { top: L1 + S3, bottom: low, id: 'west_village:wing' });
  poly(ANNEX, { top: L1 + S3, bottom: low, id: 'west_village:wing' });
  poly(rect(...CAN), { top: L1 + CTOP, bottom: L1 + BEAM, id: 'west_village:canopy' });
  for (const [ring, y] of [[TER2, L1 + S2], [TER3, L1 + S3], [TER3B, L1 + S3]]) poly(ring, { top: y, bottom: y - 0.4, id: 'west_village:terrace' });
  for (const [ring, y] of [[rect(TW1, -1.45, -2.7, -2.5), L1 + S2], [rect(-1.65, -1.45, -2.55, 33.6), L1 + S2],
    [rect(TW1, -1.45, -2.7, -2.5), L1 + S3], [rect(-1.65, -1.45, -2.55, 3.8), L1 + S3], [rect(-1.65, -1.45, 10.0, 16.2), L1 + S3]]) {
    poly(ring, { top: y + 1.1, bottom: y - 0.4, id: 'west_village:guard', walkable: false });
  }
  poly(rect(-8.6, -1.2, -2.62, -2.33), { top: L1 + 3.6, bottom: L1 + 2.7, id: 'west_village:sign', walkable: false });
  for (const [u, v] of COLS) cl.addCircle(...P(u, v), 0.25, { top: L1 + GIRD, bottom: low, id: 'west_village:column', walkable: false }, 8);
  poly(MW, { top: L1m + 8.95, bottom: low, id: 'west_village:music' });
  poly(rect(2.9, 33.2, 27.6, 31.0), { top: L1m + 8.95, bottom: L1m + 8.6, id: 'west_village:music' });
  poly(rect(15.0, 29.0, 35.0, 46.5), { top: L1m + 10.9, bottom: L1m + 8.5, id: 'west_village:music' });
  poly(rect(9.8, 15.0, 34.2, 39.5), { top: L1m + 11.1, bottom: L1m + 8.5, id: 'west_village:music' });
  for (const u of MCOLS) cl.addCircle(...P(u, mN(u) - 2.7), 0.2, { top: L1m + 8.6, bottom: low, id: 'west_village:column', walkable: false }, 8);
  poly(rect(bu0, bu1, bv0, bv1), { top: rim, bottom: low, id: 'west_village:basin', walkable: false });
  for (const [q, top] of seats) poly(q, { top, bottom: low, id: 'west_village:seat', walkable: false });

  // The plaza and the courtyard stay open (Dining Wars uses the corner by the 8th Street door); nothing grows there.
  ctx.treeless.push(new Float32Array([[-31.6, vS(-31.6)], [EAST, vS(EAST)], [EAST, 31.0], [-31.6, 31.0]].flatMap(([u, v]) => P(u, v))));
  ctx.treeless.push(new Float32Array(rect(-1.9, 3.5, 31.0, 47.5).flatMap(([u, v]) => P(u, v))));
  ctx.treeless.push(new Float32Array(rect(-40.0, -32.6, 36.8, 50.0).flatMap(([u, v]) => P(u, v))));   // paving west of the strip
  { const [x, z] = P(-3.8, -4.0); ctx.anchors.willage = { pos: new THREE.Vector3(x, H(x, z), z), name: 'Willage' }; }
  return group;
}

// ------------------------------------------------------------------ the letters
// Square stroke capitals ("techy"), standing on the beam, read from 8th Street (from the north the east end is on the
// reader's left). Glyphs in cap-height units: [width, [x0, y0, x1, y1] ...].
const GLYPHS = {
  W: [0.95, [[0, 1, 0.22, 0], [0.22, 0, 0.475, 0.62], [0.475, 0.62, 0.73, 0], [0.73, 0, 0.95, 1]]],
  E: [0.66, [[0, 0, 0, 1], [0, 1, 0.66, 1], [0, 0.5, 0.56, 0.5], [0, 0, 0.66, 0]]],
  S: [0.66, [[0.66, 1, 0, 1], [0, 1, 0, 0.5], [0, 0.5, 0.66, 0.5], [0.66, 0.5, 0.66, 0], [0.66, 0, 0, 0]]],
  T: [0.7, [[0, 1, 0.7, 1], [0.35, 1, 0.35, 0]]],
  V: [0.75, [[0, 1, 0.375, 0], [0.375, 0, 0.75, 1]]],
  I: [0, [[0, 0, 0, 1]]],
  L: [0.6, [[0, 1, 0, 0], [0, 0, 0.6, 0]]],
  A: [0.78, [[0, 0, 0.39, 1], [0.39, 1, 0.78, 0], [0.17, 0.4, 0.61, 0.4]]],
  G: [0.7, [[0.7, 1, 0, 1], [0, 1, 0, 0], [0, 0, 0.7, 0], [0.7, 0, 0.7, 0.48], [0.7, 0.48, 0.36, 0.48]]],
  ' ': [0.3, []],
};
function letters(G, P, text, uMid, v, y0, h, c) {
  const sw = 0.17, gap = 0.18;
  let width = 0;
  for (const ch of text) width += GLYPHS[ch][0] + sw + gap;
  width -= gap;
  let s = (uMid + (width * h) / 2) * -1;                  // s = -u: grows westward, the reading direction
  const nF = [SN, 0, -CS], nB = [-SN, 0, CS], e = (sw * h) / 2;
  const pt = (sx, y, dv) => { const [x, z] = P(-sx, v + dv); return [x, y, z]; };
  for (const ch of text) {
    const [w, segs] = GLYPHS[ch];
    const s0 = s + e;
    for (const [x0, a0, x1, a1] of segs) {
      const px = s0 + x0 * h, py = y0 + a0 * h, qx = s0 + x1 * h, qy = y0 + a1 * h;
      const L = Math.hypot(qx - px, qy - py) || 1, dx = (qx - px) / L, dy = (qy - py) / L, mx = -dy * e, my = dx * e;
      const quad = [[px - dx * e + mx, py - dy * e + my], [px - dx * e - mx, py - dy * e - my], [qx + dx * e - mx, qy + dy * e - my], [qx + dx * e + mx, qy + dy * e + my]];
      G.poly(quad.map(([a, b]) => pt(a, b, -0.035)), nF, c, [LETTER]);
      G.poly(quad.map(([a, b]) => pt(a, b, 0.035)), nB, c, [LETTER]);
    }
    s += (w + sw + gap) * h;
  }
}

function hash(a, b) {
  let h = Math.imul(Math.round(a * 97) | 0, 0x27d4eb2d) ^ Math.imul(Math.round(b * 131) | 0, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ------------------------------------------------------------------ geometry builder (one merged mesh)
function geoBuilder(THREE) {
  const P3 = [], N = [], Cc = [], K = [], I = [];
  let nv = 0;
  const v = (x, y, z, nx, ny, nz, c, k) => {
    P3.push(x, y, z); N.push(nx, ny, nz); Cc.push(c.r, c.g, c.b); K.push(k[0], k[1] || 0, k[2] || 0, k[3] || 0);
    return nv++;
  };
  // Triangle wound so its geometric normal agrees with (nx, ny, nz).
  const tri = (a, b, c, nx, ny, nz) => {
    const ax = P3[a * 3], ay = P3[a * 3 + 1], az = P3[a * 3 + 2];
    const ux = P3[b * 3] - ax, uy = P3[b * 3 + 1] - ay, uz = P3[b * 3 + 2] - az, wx = P3[c * 3] - ax, wy = P3[c * 3 + 1] - ay, wz = P3[c * 3 + 2] - az;
    if ((uy * wz - uz * wy) * nx + (uz * wx - ux * wz) * ny + (ux * wy - uy * wx) * nz < 0) I.push(a, c, b); else I.push(a, b, c);
  };
  const G = {
    vert: v,
    tri,
    // Planar convex polygon ([x, y, z] points), flat normal (Newell) oriented along hint.
    poly(pts, hint, c, k) {
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
      }
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const b = nv;
      for (const p of pts) v(p[0], p[1], p[2], nx, ny, nz, c, k);
      for (let i = 1; i < pts.length - 1; i++) tri(b, b + i, b + i + 1, nx, ny, nz);
    },
    // Vertical wall a -> b, outward normal (dz, -dx). Bottom / top heights at b default to those at a.
    wall(ax, az, bx, bz, ya0, ya1, c, k, yb0 = ya0, yb1 = ya1) {
      const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
      G.poly([[ax, ya0, az], [bx, yb0, bz], [bx, yb1, bz], [ax, ya1, az]], [dz / l, 0, -dx / l], c, k);
    },
    hpoly(ring, y, up, c, k) {
      const pts = ring.map(([x, z]) => new THREE.Vector2(x, z));
      const faces = THREE.ShapeUtils.triangulateShape(pts, []);
      const b = nv, ny = up ? 1 : -1;
      for (const p of pts) v(p.x, y, p.y, 0, ny, 0, c, k);
      for (const f of faces) tri(b + f[0], b + f[1], b + f[2], 0, ny, 0);
    },
    cyl(x, z, r, y0, y1, sides, c, k) {
      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2, am = (a0 + a1) / 2;
        G.poly([[x + Math.cos(a0) * r, y0, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, y0, z + Math.sin(a1) * r],
          [x + Math.cos(a1) * r, y1, z + Math.sin(a1) * r], [x + Math.cos(a0) * r, y1, z + Math.sin(a0) * r]], [Math.cos(am), 0, Math.sin(am)], c, k);
      }
    },
    // Grass clump: tapering blades fanning out from a tight base, both faces; normals lean up so it shades softly.
    tuft(cx, cy, cz, r, h, c, k, seed) {
      for (let j = 0, B = 9; j < B; j++) {
        const a = ((j + 0.6 * hash(seed, j)) / B) * Math.PI * 2 + seed, ca = Math.cos(a), sa = Math.sin(a);
        const lean = r * (0.35 + 0.65 * hash(j, seed)), ht = h * (0.6 + 0.4 * hash(seed + 3, j)), bw = 0.07;
        const p0 = v(cx - sa * bw, cy, cz + ca * bw, ca * 0.3, 0.95, sa * 0.3, c, k);
        const p1 = v(cx + sa * bw, cy, cz - ca * bw, ca * 0.3, 0.95, sa * 0.3, c, k);
        const p2 = v(cx + ca * lean, cy + ht, cz + sa * lean, ca * 0.3, 0.95, sa * 0.3, c, k);
        I.push(p0, p1, p2, p0, p2, p1);
      }
    },
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3));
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

// ------------------------------------------------------------------ shader
const FRAG_PARS = /* glsl */ `
varying vec4 vK;
uniform vec4 uFrame;
uniform vec2 uSt;
uniform vec3 uGlassLo, uGlassHi, uMull, uWhite, uWarm, uCeil, uSofL, uWood, uMortar, uLetter, uGold;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float lines(float x, float p, float hw, float aa) { return thin(abs((fract(x / p + 0.5) - 0.5) * p), hw, aa); }
`;

const FRAG_MAIN = /* glsl */ `
float kd = floor(vK.x + 0.5);
vec3 W = vWorld;
vec2 rel = W.xz - uFrame.xy;
float fu = rel.x * uFrame.z + rel.y * uFrame.w;        // building frame: u east along the north face
float fv = -rel.x * uFrame.w + rel.y * uFrame.z;       //                 v south along the courtyard face
float nu = n.x * uFrame.z + n.z * uFrame.w, nv = -n.x * uFrame.w + n.z * uFrame.z;
float wu = abs(nv) > abs(nu) ? fu : fv;                // along a vertical wall
if (kd < 0.5) {
  // ---- white steel, columns, fascias, slab edges, furniture
  albedo = vColor * (0.96 + 0.06 * vnoise(W.xz * 0.6 + W.y * 0.4));
} else if (kd < 2.5) {
  // ---- GLASS: the courtyard and entrance curtain wall with white steel bays and X-bracing;
  //      WIN: storefronts and windows. vK = (kind, bottom, top, storey datum)
  float bot = vK.y, top = vK.z, y = W.y - vK.w;
  float au = max(fwidth(wu), 1e-4), av = max(fwidth(W.y), 1e-4);
  float st = y < uSt.x ? 0.0 : (y < uSt.y ? 1.0 : 2.0);
  float y0 = st < 0.5 ? 0.0 : (st < 1.5 ? uSt.x : uSt.y);
  float y1 = min(st < 0.5 ? uSt.x : (st < 1.5 ? uSt.y : 99.0), top - vK.w);
  float hs = max(y1 - y0, 0.5), ly = y - y0, t = clamp(ly / hs, 0.0, 1.0);
  float cw = 1.0 - step(1.5, kd);
  float mull = lines(wu, 1.55, 0.03, au);
  float tran = thin(abs(ly - 2.7), 0.03, av) * step(3.3, hs);
  float slab = step(0.5, st) * inside(ly, -0.6, 0.06, av);
  float edge = max(inside(W.y, top - 0.14, top + 9.0, av), inside(W.y, bot - 9.0, bot + 0.1, av));
  float Wb = 3.1, bx = fract((wu + 2.4) / Wb) * Wb, bi = floor((wu + 2.4) / Wb);
  float posts = cw * thin(min(bx, Wb - bx), 0.06, au);
  float xb = min(abs(hs * bx - Wb * ly), abs(hs * bx + Wb * ly - Wb * hs)) * inversesqrt(hs * hs + Wb * Wb);
  float brace = cw * (st > 0.5 ? 1.0 : step(0.5, mod(bi, 2.0))) * thin(xb, 0.032, max(au, av) * 1.3);
  float white = max(posts, brace) * 0.85;
  float dark = max(max(mull, tran), max(slab, edge));
  vec2 cell = vec2(floor(wu / 1.55), st + floor(vK.w));
  float hc = hash2(cell + 23.0);
  vec3 g = mix(uGlassLo, vColor, smoothstep(0.05, 0.85, t));
  g = mix(g, uGlassHi, smoothstep(0.55, 1.0, t) * 0.45);
  g = g * (0.85 + 0.25 * hc) + uHorizon * 0.06;
  float furn = (1.0 - smoothstep(0.1, 0.34, t)) * smoothstep(0.4, 0.75, vnoise(vec2(wu * 1.3, y * 2.0) + cell * 5.3));
  g = mix(g, uWood * 0.5, furn * (0.35 + 0.35 * cw));   // more warm interior through the curtain wall
  albedo = mix(mix(g, uMull, dark), uWhite, white);
  shadeK *= mix(0.8, 1.0, smoothstep(0.0, 1.0, ly));
  // night: warm rooms on every floor, pendants under the ceilings, people and tables against the light
  float pane = (1.0 - dark) * (1.0 - white);
  vec3 warm = uWarm * (0.22 + 0.18 * hc + 0.3 * smoothstep(0.55, 1.0, t)) * (1.0 - 0.55 * furn);
  vec2 pq = vec2((fract(wu / 1.55) - 0.5) * 1.55, (ly - hs + 0.9) * 1.6);
  warm += uCeil * 1.4 * thin(length(pq), 0.12, au) * step(0.45, hash2(cell + 7.0));
  emissive += (warm * pane + uWarm * 0.08 * white) * uNight;
} else if (kd < 3.5) {
  // ---- corrugated metal: vK = (kind, ribs horizontal?, pitch, contrast); panel joints every 3 m
  float c = vK.y < 0.5 ? wu : W.y;
  float f = c / max(vK.z, 0.02), af = max(fwidth(f), 1e-4);
  float rib = abs(fract(f) - 0.5) * 2.0;
  float sh = mix(1.0, 0.82 + 0.3 * smoothstep(0.15, 0.85, rib), smoothstep(0.7, 0.25, af) * vK.w);
  float j = vK.y < 0.5 ? W.y : wu;
  float joint = thin(abs(fract(j / 3.0 + 0.5) - 0.5) * 3.0, 0.012, max(fwidth(j), 1e-4));
  albedo = vColor * sh * (0.95 + 0.07 * vnoise(vec2(wu * 0.25, W.y * 0.12))) * (1.0 - 0.15 * joint);
  albedo += uHorizon * 0.035 * (1.0 - abs(n.y));
} else if (kd < 4.5) {
  // ---- soffits: ribbed deck (vK.y: ribs along v or u, vK.z pitch), downlights (vK.w); lit at night
  float c = vK.y < 0.5 ? fu : fv;
  float f = c / max(vK.z, 0.05), af = max(fwidth(f), 1e-4);
  float rib = abs(fract(f) - 0.5) * 2.0;
  albedo = vColor * mix(0.9, 0.76 + 0.24 * smoothstep(0.2, 0.8, rib), smoothstep(0.7, 0.25, af));
  vec2 q = vec2((fract(fu / 3.1) - 0.5) * 3.1, (fract((fv + 1.55) / 3.07) - 0.5) * 3.07);
  float spot = thin(length(q), 0.14, max(fwidth(fu), 1e-4)) * vK.w;
  albedo = mix(albedo, vec3(0.75), spot * 0.4);
  emissive += uSofL * (0.16 + 1.5 * spot) * uNight;
} else if (kd < 5.5) {
  // ---- white membrane roofs, seams
  albedo = vColor * (0.92 + 0.08 * vnoise(W.xz * 0.12)) * (1.0 - 0.07 * lines(fu, 1.8, 0.02, max(fwidth(fu), 1e-4)));
} else if (kd < 6.5) {
  // ---- perforated guard with a white top rail (vK.y = rail top); a little light through it at night
  vec2 g = vec2(wu, W.y) / 0.03;
  float ag = max(fwidth(g.x), 1e-4);
  float hole = inside(length(fract(g) - 0.5), -1.0, 0.24, ag);
  float dk = mix(hole, 0.18, smoothstep(0.2, 0.6, ag));   // 0.18: the open area of r 0.24 holes on the grid
  albedo = mix(vColor, vColor * 0.55, dk);
  float rail = inside(W.y, vK.y - 0.06, vK.y + 1.0, max(fwidth(W.y), 1e-4));
  albedo = mix(albedo, uWhite, rail);
  emissive += uWarm * (0.1 + 0.6 * dk) * (1.0 - rail) * uNight;   // the lit rooms show through at night
} else if (kd < 7.5) {
  // ---- concrete pavers 0.9 x 0.6 m, staggered, on the frame grid
  vec2 p = vec2(fu / 0.9, fv / 0.6);
  p.x += 0.5 * mod(floor(p.y), 2.0);
  vec2 pi = floor(p), pf = fract(p), ap = max(fwidth(p), vec2(1e-4));
  float joint = max(thin(min(pf.x, 1.0 - pf.x), 0.025, ap.x), thin(min(pf.y, 1.0 - pf.y), 0.035, ap.y));
  float fine = smoothstep(0.45, 0.12, max(ap.x, ap.y));
  vec3 pv = vColor * (0.92 + 0.14 * hash2(pi + 11.0));
  albedo = mix(vColor * 0.97, mix(pv, vColor * 0.72, joint * 0.7), fine) * (0.95 + 0.08 * vnoise(W.xz * 0.4));
} else if (kd < 8.5) {
  // ---- gravel (decomposed granite)
  float fine = smoothstep(0.08, 0.02, max(fwidth(W.x), 1e-4));
  albedo = vColor * (0.92 + 0.12 * vnoise(W.xz * 0.9)) * mix(1.0, 0.8 + 0.4 * hash2(floor(W.xz / 0.05)), fine);
} else if (kd < 9.5) {
  // ---- still water: dark, the sky in it at a glancing angle, slow ripples
  vec3 V = normalize(W - uCamPos);
  float fr = pow(1.0 - min(abs(V.y), 1.0), 3.0);
  float rip = 0.5 * vnoise(W.xz * 2.0 + vec2(uTime * 0.3, 0.0)) + 0.5 * vnoise(W.xz * 3.1 - vec2(0.0, uTime * 0.25));
  albedo = mix(vColor, uHorizon * 0.8, fr * 0.6) * (0.9 + 0.2 * rip);
} else if (kd < 10.5) {
  // ---- the letters: light silver by day (dn_wv_main), warm gold at night
  albedo = vColor * (0.95 + 0.12 * max(n.y, 0.0));
  emissive += uLetter * 0.9 * uNight;
} else if (kd < 11.5) {
  // ---- navy banner with Buzz Gold border and rules (vK.y bottom, vK.z height, vK.w centre u)
  float t = (W.y - vK.y) / max(vK.z, 0.1), x = abs(fu - vK.w);
  float av = max(fwidth(t), 1e-4), ax = max(fwidth(x), 1e-4);
  float gold = max(thin(abs(x - 0.31), 0.02, ax), max(thin(abs(t - 0.042), 0.008, av), thin(abs(t - 0.958), 0.008, av)));
  gold = max(gold, max(thin(abs(t - 0.168), 0.006, av), thin(abs(t - 0.832), 0.006, av)) * step(x, 0.3));
  albedo = mix(vColor * (0.92 + 0.1 * vnoise(vec2(fu, W.y) * 2.0)), uGold, gold);
  emissive += uGold * 0.12 * gold * uNight;
} else if (kd < 12.5) {
  // ---- buff brick, running bond, concrete coping from vK.y up
  float row = W.y / 0.0762, ri = floor(row);
  float bu = wu / 0.2032 + 0.5 * mod(ri, 2.0);
  float au = max(fwidth(bu), 1e-4), av = max(fwidth(row), 1e-4);
  float mort = max(thin(abs(fract(row + 0.5) - 0.5), 0.07, av), thin(abs(fract(bu + 0.5) - 0.5), 0.035, au));
  vec3 bc = vColor * (0.86 + 0.26 * hash2(vec2(floor(bu), ri)));
  albedo = mix(vColor * 0.98, mix(bc, uMortar, mort * 0.7), smoothstep(0.5, 0.15, max(av, au)));
  albedo = mix(albedo, vec3(0.62, 0.61, 0.58), step(vK.y, W.y));
} else if (kd < 13.5) {
  // ---- wood boards (the entrance), warm at night
  float b = wu / 0.14, ab = max(fwidth(b), 1e-4), bi = floor(b);
  float gap = thin(min(fract(b), 1.0 - fract(b)), 0.06, ab);
  vec3 w = vColor * (0.84 + 0.26 * hash2(vec2(bi, 5.0))) * (0.93 + 0.1 * vnoise(vec2(bi * 3.7, W.y * 1.7)));
  albedo = mix(vColor * 0.98, mix(w, vColor * 0.55, gap), smoothstep(0.6, 0.2, ab));
  emissive += uWarm * 0.1 * uNight;
} else if (kd < 14.5) {
  // ---- mown lawn, faint stripes
  float stripe = inside(fract(fu / 4.0) * 4.0, 0.0, 2.0, max(fwidth(fu), 1e-4) * 2.0);
  albedo = vColor * (0.88 + 0.2 * fbm3(W.xz * 0.5)) * (0.98 + 0.04 * stripe);
} else if (kd < 15.5) {
  // ---- rain garden: grasses over mulch, dry tips; clumps (vK.y base, vK.z height) streaked like blades
  float g = vnoise(W.xz * 2.7 + W.y * 1.9);
  albedo = vColor * (0.62 + 0.6 * g);
  albedo = mix(albedo, albedo * vec3(1.3, 1.18, 0.7), smoothstep(0.62, 0.9, vnoise(W.xz * 5.1 + 3.0)) * 0.5);
  if (vK.z > 0.0) {
    float t = clamp((W.y - vK.y) / vK.z, 0.0, 1.0);
    float bl = vnoise(vec2((W.x - W.z) * 9.0, W.y * 1.3)) * 0.6 + vnoise(vec2((W.x + W.z) * 13.0, W.y)) * 0.4;
    albedo = vColor * (0.55 + 0.6 * bl) * mix(0.6, 1.15, t);
    albedo = mix(albedo, albedo * vec3(1.25, 1.15, 0.75), smoothstep(0.55, 0.95, t) * 0.6);
  }
} else if (kd < 16.5) {
  // ---- light concrete (tops a touch lighter)
  albedo = vColor * (0.93 + 0.1 * vnoise(W.xz * 1.1 + W.y * 1.7)) * (abs(n.y) > 0.5 ? 1.0 : 0.92);
} else {
  // ---- the stair seen through the tower slot: zig-zag flights and landings (vK.y slot west edge, vK.z width, vK.w bottom)
  float sx = clamp((fu - vK.y) / max(vK.z, 0.1), 0.0, 1.0);
  float h = (W.y - vK.w) / 1.65, fh = fract(h);
  float d = mod(floor(h), 2.0) < 0.5 ? sx : 1.0 - sx;
  float ah = max(fwidth(h), 1e-4);
  float s = max(thin(abs(fh - d), 0.12, ah), thin(min(fh, 1.0 - fh), 0.03, ah) * 0.8);
  albedo = mix(vColor, uWhite * 0.95, s);
  emissive += (uWarm * 0.18 + uCeil * 0.25 * s) * uNight;
}
`;
