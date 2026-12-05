// The Kendeda Building for Innovative Sustainable Design (2019), 422 Ferst Dr NW. research/kendeda.md.
// OSM ring w977377065, masses and levels from the architects' plans and section (Dezeen) scaled onto it:
// a two-storey timber building (honey wood box over mill-aluminium and storefront glass, charcoal recycled brick
// toward State St), a lower brick auditorium block whose roof is the garden and apiary, a corrugated-aluminium
// stair core, and over it all the white-steel PV canopy: eight east-west strips tilted 5 degrees south, open slots
// between them, a hole over the raised central roof, standing on eleven slender spindle masts over the west porch.
// The porch is a run of concrete terraces stepping down to the north, with planting beds between the masts; the
// constructed wetland sits by the south entrance and rain gardens west of the porch.
// One draw call (plus shadow): everything is one merged mesh with one material painted by surface kind.
import { geoBuilder } from './crc.js';

export const meta = {
  key: 'kendeda',
  name: 'Kendeda Building',
  osmIds: ['w977377065'],
  anchor: [-203, -450],
  facts: [
    'Opened 2019; a certified Living Building since 2021',
    '917 solar panels on a 330 kW canopy',
    'Timber frame; stair treads of Tech Tower heart pine',
    'Roof garden with beehives, 50,000-gallon cistern',
  ],
};

// Surface kinds (aK.x). Walls: aK.yz = (s along the face, world y). Glass: (s, t) in metres inside the window and
// vColor = (width, height, 0); aK.w = cols * 16 + rows. Horizontal surfaces paint from vWorld.xz.
const WOOD = 0, SLAT = 1, BRICK = 2, ALU = 3, GLASS = 4, CONC = 5, STEEL = 6, PVTOP = 7, PVBACK = 8, ROOF = 9,
  GARDEN = 10, BED = 11, PAVE = 12, PLAIN = 13;

// Levels (game y, section): Level 1, Level 2 / roof garden, the wood parapet (flat roof drawn at its top).
const L1 = 0.1, L2 = 4.7, PARA = 10.4, AUD_TOP = 5.0, AUD_PARA = 5.6, CORE_TOP = 11.0;
// Masses [x0, x1, z0, z1]
const MB = [-220.1, -187.4, -463.4, -430.8];      // main bar
const SE = [-200.7, -187.4, -430.8, -421.6];      // brick block toward Ferst Dr
const AUD = [-210.3, -187.7, -488.8, -463.4];     // auditorium, roof garden on top
const CORE = [-191.5, -185.1, -466.6, -456.1];    // stair / elevator core and penthouse
const RR = [-211.8, -195.2, -457.6, -432.9];      // raised central roof (clerestory)
const XG = -219.3;                                // ground floor west wall (upper storey cantilevers 0.8 m)
// Canopy: plan outline, 8 strips N-S, hole over the raised roof
const CX0 = -232.6, CX1 = -186.2, CZS = -419.8, CZN = -470.7, NS = 8, SW = (CZS - CZN) / NS, SLOT = 0.2;
const HOLE = [-212.4, -194.6];                    // x span of the hole (strips 2..5)
const TAN5 = Math.tan((5 * Math.PI) / 180), COS5 = Math.cos((5 * Math.PI) / 180), U_S = 11.70, GIR = 11.565;   // panel underside at a strip's south edge; girder axis
const MASTS = [[-227.5, -422.8], [-227.5, -429.4], [-227.5, -435.7], [-227.5, -442.2], [-227.5, -448.5], [-227.5, -454.9],
  [-227.5, -461.4], [-227.5, -468.0], [-218.6, -422.8], [-209.2, -422.8], [-218.6, -468.0]];
const PX0 = -232.6, PX1 = XG;                     // porch terraces x span
const NPORCH = [-219.3, -210.3, -470.7, -463.4];  // porch north of the main bar, west of the auditorium
const WET = [-219.0, -210.0, -425.0, -419.6];     // constructed wetland
const RAIN = [[-238.6, -233.4, -439.0, -432.0], [-238.2, -233.4, -452.0, -445.0], [-247.0, -241.5, -465.5, -456.5],
  [-245.0, -239.0, -476.5, -469.5], [-247.5, -243.5, -437.0, -430.0]];   // clear of the OSM footways

export async function build(ctx) {
  const { THREE } = ctx;
  const L = (h) => { const c = ctx.look.lin(h); return [c.r, c.g, c.b]; };
  const col = { w: [1, 1, 1], roof: L('#9C9B95'), white: L('#E6E6E0'), steel: L('#F0F0EC'), rail: L('#3A3A38'),
    bench: L('#A9875A'), hive: L('#EDE8DA') };
  const H = (x, z) => ctx.heightAt(x, z);
  // min / max ground over a rectangle (1.5 m grid)
  const grade = (r) => {
    let lo = Infinity, hi = -Infinity;
    for (let x = r[0]; x <= r[1] + 0.01; x += Math.max(0.5, (r[1] - r[0]) / Math.ceil((r[1] - r[0]) / 1.5))) {
      for (let z = r[2]; z <= r[3] + 0.01; z += Math.max(0.5, (r[3] - r[2]) / Math.ceil((r[3] - r[2]) / 1.5))) {
        const h = H(x, z); lo = Math.min(lo, h); hi = Math.max(hi, h);
      }
    }
    return [lo, hi];
  };
  const G = geoBuilder();

  // ---------------------------------------------------------------- faces
  // A face line from (x0, z0) to (x1, z1); its outward normal is (dz, -dx), so walk each mass like a positive ring.
  const line = (x0, z0, x1, z1) => {
    const l = Math.hypot(x1 - x0, z1 - z0);
    return { x0, z0, ux: (x1 - x0) / l, uz: (z1 - z0) / l, nx: (z1 - z0) / l, nz: -(x1 - x0) / l, l };
  };
  const at = (f, s, off) => [f.x0 + f.ux * s + f.nx * off, f.z0 + f.uz * s + f.nz * off];
  const lowOf = (f) => { let m = Infinity; for (let s = 0; s <= f.l; s += 1.5) { const [x, z] = at(f, s, 0.3); m = Math.min(m, H(x, z)); } return m - 0.4; };
  // wall band from y0 to y1 over s0..s1 (offset off), kind k
  const band = (f, s0, s1, y0, y1, k, c = col.w, off = 0, q = 0) => {
    const [ax, az] = at(f, s0, off), [bx, bz] = at(f, s1, off);
    G.quad([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], c, k, [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], q, [f.nx, 0, f.nz]);
  };
  // window: glass painted with a dark frame, cols x rows panes, 4 cm proud of the wall
  const win = (f, s0, s1, y0, y1, cols, rows, off = 0.04) => {
    const [ax, az] = at(f, s0, off), [bx, bz] = at(f, s1, off), w = s1 - s0, h = y1 - y0;
    G.quad([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [w, h, 0], GLASS, [[0, 0], [w, 0], [w, h], [0, h]], cols * 16 + rows, [f.nx, 0, f.nz]);
  };
  const hquad = (x0, x1, z0, z1, y, k, c = col.w, down = false, q = 0) =>
    G.quad([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], c, k, null, q, [0, down ? -1 : 1, 0]);
  const boxR = (r, y0, y1, ks, kt, cs = col.w, ct = cs) => G.box(r[0], r[1], y0, y1, r[2], r[3], cs, ks, ct, kt);

  // ---------------------------------------------------------------- porch terraces (levels needed by the walls)
  const strip = (i) => [CZS - (i + 1) * SW, CZS - i * SW];   // [zN, zS]
  const lvl = [];
  for (let i = 0; i < NS; i++) { const [zN, zS] = strip(i); lvl.push(grade([PX0, PX1, zN, zS])[1] + 0.12); }
  const lvlAt = (z) => lvl[Math.max(0, Math.min(NS - 1, Math.floor((CZS - z) / SW)))];
  const lvlN = Math.max(lvl[NS - 1], grade(NPORCH)[1] + 0.12);

  // ---------------------------------------------------------------- main bar
  {
    // west, ground floor (set back 0.8 m): aluminium, storefront glass stepping down with the porch terraces
    const fg = line(XG, MB[3], XG, MB[2]);   // south -> north, faces west
    band(fg, 0, fg.l, lowOf(fg), L2, ALU);
    for (let i = 1; i < NS; i++) {
      const [zN, zS] = strip(i), s0 = Math.max(0, MB[3] - zS) + 0.5, s1 = Math.min(fg.l, MB[3] - zN) - 0.5;
      if (s1 - s0 < 1.5 || i === 3) continue;   // one aluminium bay (lab) breaks the glass
      win(fg, s0, s1, lvl[i] + 0.02, 3.9, Math.max(1, Math.round((s1 - s0) / 1.6)), 2);
    }
    hquad(MB[0], XG, MB[2], MB[3], L2, WOOD, col.w, true);   // soffit under the cantilever
    // west, upper wood box: two big window groups (4 x 2 panes), vertical slat panels between
    const fu = line(MB[0], MB[3], MB[0], MB[2]);
    band(fu, 0, fu.l, L2, PARA, WOOD);
    win(fu, 4.5, 10.9, 5.5, 9.1, 4, 2); win(fu, 21.5, 27.9, 5.5, 9.1, 4, 2);
    for (const [a, b] of [[1.0, 3.6], [12.2, 20.2], [29.2, 31.6]]) band(fu, a, b, 5.1, 9.9, SLAT, col.w, 0.03);
    // south: storefront and the entrance doors under the wood box (3 window groups, slats between)
    const sg = line(SE[0], MB[3], XG, MB[3]), su = line(SE[0], MB[3], MB[0], MB[3]);
    band(sg, 0, sg.l, lowOf(sg), L2, ALU);
    win(sg, 0.3, 4.3, L1, 3.3, 2, 1); win(sg, 4.8, 12.4, L1, 3.9, 5, 2);
    band(sg, 0.3, 4.3, 3.3, 3.9, PLAIN, L('#2B2A28'), 0.04);
    band(su, 0, su.l, L2, PARA, WOOD);
    for (const [a, b] of [[1.8, 5.4], [7.9, 11.5], [14.0, 17.6]]) win(su, a, b, 5.5, 9.1, 2, 2);
    for (const [a, b] of [[5.9, 7.4], [12.0, 13.5], [18.1, 19.4]]) band(su, a, b, 5.1, 9.9, SLAT, col.w, 0.03);
    // north end on the porch, and the upper face over the roof garden (rooftop lab glass)
    const ng = line(XG, MB[2], AUD[0], MB[2]), nu = line(MB[0], MB[2], AUD[0], MB[2]), nr = line(AUD[0], MB[2], CORE[0], MB[2]);
    band(ng, 0, ng.l, lowOf(ng), L2, ALU);
    win(ng, 2.0, 7.0, lvlN + 0.02, 3.9, 3, 2);
    band(nu, 0, nu.l, L2, PARA, WOOD);
    band(nu, 2.0, 8.0, 5.1, 9.9, SLAT, col.w, 0.03);
    band(nr, 0, nr.l, AUD_TOP, PARA, WOOD);
    win(nr, 3.3, 14.3, 5.4, 8.8, 6, 2);
    // east (State St) and the SE block: charcoal brick over a concrete plinth, slot windows in two rows
    const fe = line(MB[1], CORE[3], MB[1], SE[3]);   // north -> south, faces east
    const lo = lowOf(fe);
    band(fe, 0, fe.l, lo, -1.2, CONC);
    band(fe, 0, fe.l, -1.2, PARA, BRICK);
    for (let i = 0; i < 7; i++) { const s = 2.5 + 3.4 * i; win(fe, s - 0.38, s + 0.38, 1.0, 3.8, 1, 1); win(fe, s - 0.38, s + 0.38, 5.4, 8.9, 1, 1); }
    win(fe, 30.4, 33.4, 0.4, 9.2, 2, 6);   // tall louvred glazing strip at the SE corner
    const ss = line(SE[1], SE[3], SE[0], SE[3]);   // SE block south, faces Ferst Dr
    band(ss, 0, ss.l, lowOf(ss), -0.3, CONC);
    band(ss, 0, ss.l, -0.3, PARA, BRICK);
    win(ss, 4.0, 9.5, L1, 3.6, 4, 1);
    for (const s of [3.2, 6.6, 10.0]) win(ss, s - 0.38, s + 0.38, 5.4, 8.9, 1, 1);
    const sw = line(SE[0], SE[3], SE[0], SE[2]);   // SE block west, at the entrance
    band(sw, 0, sw.l, lowOf(sw), PARA, BRICK);
    win(sw, 1.0, 8.2, L1, 3.6, 4, 1);
    // roof (flat at the parapet top; the canopy hides it)
    hquad(MB[0], MB[1], MB[2], MB[3], PARA, ROOF, col.roof);
    hquad(SE[0], SE[1], SE[2], SE[3], PARA, ROOF, col.roof);
  }

  // ---------------------------------------------------------------- raised central roof: clerestory band, white parapet, flat PV
  {
    const fs = [line(RR[0], RR[2], RR[1], RR[2]), line(RR[1], RR[2], RR[1], RR[3]), line(RR[1], RR[3], RR[0], RR[3]), line(RR[0], RR[3], RR[0], RR[2])];
    for (const f of fs) {
      band(f, 0, f.l, PARA, 12.2, PLAIN, col.white);
      win(f, 0.4, f.l - 0.4, 10.55, 11.45, Math.round(f.l / 1.6), 1);
    }
    hquad(RR[0], RR[1], RR[2], RR[3], 12.2, PLAIN, col.white);
    hquad(RR[0] + 1.1, RR[1] - 1.1, RR[2] + 1.1, RR[3] - 1.1, 12.24, PVTOP);
  }

  // ---------------------------------------------------------------- stair core / penthouse (mill aluminium)
  boxR(CORE, lowOf(line(CORE[1], CORE[2], CORE[1], CORE[3])), CORE_TOP, ALU, ROOF, col.w, col.roof);

  // ---------------------------------------------------------------- auditorium block, roof garden, apiary
  {
    const fw = line(AUD[0], MB[2], AUD[0], AUD[2]);   // west, south -> north
    const fn = line(AUD[0], AUD[2], AUD[1], AUD[2]);
    const fe = line(AUD[1], AUD[2], AUD[1], CORE[2]);
    for (const f of [fw, fn, fe]) { const lo = lowOf(f); band(f, 0, f.l, lo, lo + 0.7, CONC); band(f, 0, f.l, lo + 0.7, 4.8, BRICK); }
    for (const s of [4, 9, 14, 19]) win(fw, s - 0.4, s + 0.4, -1.0, 3.6, 1, 2);
    for (const s of [4.5, 8.5, 12.5, 16.5]) win(fn, s - 0.4, s + 0.4, 1.0, 3.8, 1, 1);
    { const g = H(AUD[1] + 1, -471.4); band(fe, 15.4, 19.4, g - 0.1, g + 3.6, ALU, col.w, 0.05); }   // basement service door
    // parapets (brick) with a dark steel guard rail
    const pw = 0.3;
    boxR([AUD[0], AUD[0] + pw, AUD[2], MB[2]], 4.8, AUD_PARA, BRICK, BRICK);
    boxR([AUD[0], AUD[1], AUD[2], AUD[2] + pw], 4.8, AUD_PARA, BRICK, BRICK);
    boxR([AUD[1] - pw, AUD[1], AUD[2], CORE[2]], 4.8, AUD_PARA, BRICK, BRICK);
    const rail = (a, b) => {
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5));
      for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n; G.beam([x, AUD_PARA, z], [x, 6.2, z], 0.025, col.rail, PLAIN); }
      G.beam([a[0], 6.2, a[1]], [b[0], 6.2, b[1]], 0.03, col.rail, PLAIN);
    };
    rail([AUD[0] + 0.15, MB[2]], [AUD[0] + 0.15, AUD[2] + 0.15]);
    rail([AUD[0] + 0.15, AUD[2] + 0.15], [AUD[1] - 0.15, AUD[2] + 0.15]);
    rail([AUD[1] - 0.15, AUD[2] + 0.15], [AUD[1] - 0.15, CORE[2]]);
    hquad(AUD[0] + pw, AUD[1] - pw, AUD[2] + pw, MB[2], AUD_TOP, GARDEN);
    hquad(-197, AUD[1] - pw, -471, MB[2], AUD_TOP + 0.03, PAVE);   // roof deck by the core
    for (const z of [-486, -483.5, -481, -478.5]) G.box(-189.4, -188.9, AUD_TOP, AUD_TOP + 0.75, z - 0.23, z + 0.23, col.hive, PLAIN, col.hive, PLAIN);
  }

  // ---------------------------------------------------------------- porch: terraces, planting beds between the masts, benches
  const slabs = [];
  for (let i = 0; i < NS; i++) {
    const [zN, zS] = strip(i);
    slabs.push([[PX0, PX1, zN, zS], lvl[i]]);
  }
  slabs.push([NPORCH, lvlN]);
  // half-height treads where a terrace meets a walk more than 0.45 m below (north paths, Ferst sidewalk, entrance plaza)
  for (const [r, y] of [[[PX0, PX1, CZN - 0.7, CZN], lvl[NS - 1]], [[NPORCH[0], NPORCH[1], NPORCH[2] - 0.7, NPORCH[2]], lvlN],
    [[PX0, PX1, CZS, CZS + 0.7], lvl[0]], [[PX1, PX1 + 0.7, MB[3], strip(0)[0]], lvl[1]]]) {
    const g = grade(r)[0];
    if (y - g > 0.45) slabs.push([r, (y + g) / 2]);
  }
  for (const [r, y] of slabs) boxR(r, grade(r)[0] - 0.4, y, CONC, PAVE);
  const beds = [];
  for (let i = 0; i < NS; i++) {
    const [zN, zS] = strip(i), mz = MASTS[i][1], y = lvl[i];
    for (const [a, b] of [[zN + 0.3, mz - 0.7], [mz + 0.7, zS - 0.3]]) if (b - a > 1) {
      const r = [PX0 + 0.3, PX0 + 2.7, a, b];
      boxR(r, y - 0.05, y + 0.4, CONC, BED);
      beds.push([r, y + 0.4]);
    }
  }
  const benches = [];
  for (const i of [1, 3, 5, 6]) {
    const [zN, zS] = strip(i), zc = (zN + zS) / 2, r = [-223.2, -222.7, zc - 1.0, zc + 1.0];
    boxR(r, lvl[i], lvl[i] + 0.45, PLAIN, PLAIN, col.bench);
    benches.push([r, lvl[i] + 0.45]);
  }
  // constructed wetland by the entrance: low stone curb, planted bed
  const wetTop = grade(WET)[1] + 0.25;
  boxR(WET, grade(WET)[0] - 0.4, wetTop, CONC, PAVE);
  hquad(WET[0] + 0.25, WET[1] - 0.25, WET[2] + 0.25, WET[3] - 0.25, wetTop + 0.02, BED, col.w, false, 1);
  // rain gardens west of the porch, draped on the ground (q = 0.5 marks them)
  for (const r of RAIN) {
    const rows = [];
    for (let j = 0; j <= 4; j++) {
      const z = r[2] + ((r[3] - r[2]) * j) / 4, row = [];
      for (let i = 0; i <= 4; i++) { const x = r[0] + ((r[1] - r[0]) * i) / 4; row.push([x, H(x, z) + 0.05, z]); }
      rows.push(row);
    }
    G.surface(rows, [0, 1, 0], col.w, BED, 0.5);
  }

  // ---------------------------------------------------------------- solar canopy: strips, girders, purlins, posts, masts
  const pieces = [];
  const inHoleRow = (i) => i >= 2 && i <= 5;
  for (let i = 0; i < NS; i++) {
    const [zN0, zS0] = strip(i), zS = zS0 - SLOT, zN = zN0 + SLOT, zc = (zN0 + zS0) / 2;
    const yS = U_S, yN = U_S + (zS - zN) * TAN5, d = 0.12;
    const spans = inHoleRow(i) ? [[CX0, HOLE[0]], [HOLE[1], CX1]] : [[CX0, CX1]];
    for (const [x0, x1] of spans) {
      // top (PV), underside (pale panel backs), white fascia on the four edges
      G.quad([[x0, yN + d, zN], [x1, yN + d, zN], [x1, yS + d, zS], [x0, yS + d, zS]], col.w, PVTOP, null, 0, [0, COS5, TAN5 * COS5]);
      G.quad([[x0, yS, zS], [x1, yS, zS], [x1, yN, zN], [x0, yN, zN]], col.w, PVBACK, null, 0, [0, -COS5, -TAN5 * COS5]);
      G.quad([[x0, yS, zS], [x0, yS + d, zS], [x1, yS + d, zS], [x1, yS, zS]], col.steel, STEEL, null, 0, [0, 0, 1]);
      G.quad([[x1, yN, zN], [x1, yN + d, zN], [x0, yN + d, zN], [x0, yN, zN]], col.steel, STEEL, null, 0, [0, 0, -1]);
      G.quad([[x0, yN, zN], [x0, yN + d, zN], [x0, yS + d, zS], [x0, yS, zS]], col.steel, STEEL, null, 0, [-1, 0, 0]);
      G.quad([[x1, yS, zS], [x1, yS + d, zS], [x1, yN + d, zN], [x1, yN, zN]], col.steel, STEEL, null, 0, [1, 0, 0]);
      G.beam([x0, GIR, zc], [x1, GIR, zc], 0.2, col.steel, STEEL);   // primary girder under the strip
      const n = Math.max(1, Math.round((x1 - x0) / 4.6));
      for (let k = 0; k <= n; k++) {
        const x = x0 + 0.25 + ((x1 - x0 - 0.5) * k) / n;
        G.beam([x, yS - 0.09, zS], [x, yN - 0.09, zN], 0.08, col.steel, STEEL);   // purlins under the panels
      }
      pieces.push([x0, x1, zN, zS, (yN + yS) / 2 + d]);
    }
    // short posts down to the roofs where the strip passes over the building
    for (const x of [-218.5, -205, -191]) {
      if (inHoleRow(i) && x > HOLE[0] && x < HOLE[1]) continue;
      const inR = (r) => x > r[0] && x < r[1] && zc > r[2] && zc < r[3];
      const base = inR(MB) || inR(SE) ? PARA : inR(AUD) ? AUD_TOP : null;
      if (base !== null) G.cyl(x, zc, base, GIR - 0.2, 0.14, 0.12, 8, col.steel, STEEL);
    }
  }
  // free-standing masts: slender white tube, a four-spar cable spindle at mid-height, a small fork into the girder
  const mastBase = (x, z) => (x > PX0 && x < PX1 && z > CZN && z < CZS ? lvlAt(z) : x > NPORCH[0] && x < NPORCH[1] && z > NPORCH[2] && z < NPORCH[3] ? lvlN : H(x, z));
  const masts = [];
  for (const [x, z] of MASTS) {
    const b = mastBase(x, z), top = GIR - 0.2, mid = (b + top) / 2, hm = top - 0.6;
    G.cyl(x, z, b - 0.1, hm, 0.12, 0.11, 8, col.steel, STEEL);
    G.beam([x, hm, z], [x - 0.45, top, z], 0.07, col.steel, STEEL);
    G.beam([x, hm, z], [x + 0.45, top, z], 0.07, col.steel, STEEL);
    for (let a = 0; a < 4; a++) {
      const ang = Math.PI / 4 + (a * Math.PI) / 2, tx = x + Math.cos(ang) * 1.0, tz = z + Math.sin(ang) * 1.0;
      G.beam([x, mid, z], [tx, mid, tz], 0.035, col.steel, STEEL);
      G.beam([x, hm - 0.3, z], [tx, mid, tz], 0.012, col.steel, STEEL);
      G.beam([tx, mid, tz], [x, b + 0.8, z], 0.012, col.steel, STEEL);
    }
    masts.push([x, z, b]);
  }

  // ---------------------------------------------------------------- mesh
  const mesh = new THREE.Mesh(G.build(THREE), kendedaMaterial(ctx));
  mesh.name = 'kendeda';
  mesh.matrixAutoUpdate = false;
  const group = new THREE.Group();
  group.add(mesh);
  ctx.castShadow(mesh);

  // ---------------------------------------------------------------- collision and treeless ground
  const c = ctx.collide;
  const R = (r) => new Float32Array([r[0], r[2], r[1], r[2], r[1], r[3], r[0], r[3]]);
  c.addPolygon(R([XG, MB[1], MB[2], MB[3]]), { top: PARA, bottom: -9, id: 'kendeda:main' });
  c.addPolygon(R([MB[0], XG, MB[2], MB[3]]), { top: PARA, bottom: L2, id: 'kendeda:cantilever' });
  c.addPolygon(R(SE), { top: PARA, bottom: -9, id: 'kendeda:se' });
  c.addPolygon(R(CORE), { top: CORE_TOP, bottom: -9, id: 'kendeda:core' });
  c.addPolygon(R(AUD), { top: AUD_TOP, bottom: -9, id: 'kendeda:aud' });
  c.addPolygon(R(RR), { top: 12.2, bottom: PARA - 0.2, id: 'kendeda:raised' });
  c.addPolygon(R([AUD[0], AUD[0] + 0.3, AUD[2], MB[2]]), { top: AUD_PARA, bottom: AUD_TOP - 0.2, id: 'kendeda:parapet_w' });
  c.addPolygon(R([AUD[0], AUD[1], AUD[2], AUD[2] + 0.3]), { top: AUD_PARA, bottom: AUD_TOP - 0.2, id: 'kendeda:parapet_n' });
  c.addPolygon(R([AUD[1] - 0.3, AUD[1], AUD[2], CORE[2]]), { top: AUD_PARA, bottom: AUD_TOP - 0.2, id: 'kendeda:parapet_e' });
  pieces.forEach(([x0, x1, zN, zS, y], i) => {   // two halves per strip so the top follows the 5 degree tilt
    const zm = (zN + zS) / 2, dy = ((zS - zN) * TAN5) / 4;
    c.addPolygon(R([x0, x1, zN, zm]), { top: y + dy, bottom: GIR - 0.25, id: `kendeda:canopy${i}n` });
    c.addPolygon(R([x0, x1, zm, zS]), { top: y - dy, bottom: GIR - 0.25, id: `kendeda:canopy${i}s` });
  });
  slabs.forEach(([r, y], i) => c.addPolygon(R(r), { top: y, bottom: y - 4, id: `kendeda:terrace${i}` }));
  beds.forEach(([r, y], i) => c.addPolygon(R(r), { top: y, bottom: y - 1, id: `kendeda:bed${i}` }));
  benches.forEach(([r, y], i) => c.addPolygon(R(r), { top: y, bottom: y - 0.5, id: `kendeda:bench${i}` }));
  c.addPolygon(R(WET), { top: wetTop, bottom: wetTop - 1.5, id: 'kendeda:wetland' });
  masts.forEach(([x, z, b], i) => c.addCircle(x, z, 0.2, { top: GIR, bottom: b - 1, id: `kendeda:mast${i}`, walkable: false }));
  ctx.treeless.push(R([-234, -184.5, -472.2, -418.5]), R([-210.8, -184.5, -490, -472.2]));
  for (const r of RAIN) ctx.treeless.push(R([r[0] - 0.5, r[1] + 0.5, r[2] - 0.5, r[3] + 0.5]));
  return group;
}

// ------------------------------------------------------------------ material (one, painted by kind)
function kendedaMaterial(ctx) {
  const lv = ctx.look.linV;
  return ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: /* glsl */ `
varying vec4 vK;
uniform vec3 uWood, uWoodB, uSlat, uBrick, uAlu, uGlass, uFrame, uConc, uSteel, uPV, uPVb, uSky, uGarden, uPath,
  uMulch, uLeaf, uWet, uWarm;
float bx1(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float line1(float d, float w, float aa) { return 1.0 - smoothstep(w, w + aa, d); }`,
    fragmentMain: /* glsl */ `
{
  float k = vK.x, s = vK.y, t = vK.z, q = vK.w;
  float as = max(fwidth(s), 1e-4), at = max(fwidth(t), 1e-4), aa = max(as, at);
  float fine = 1.0 - smoothstep(0.03, 0.12, aa);
  vec2 p = vWorld.xz;
  float ap = max(max(fwidth(p.x), fwidth(p.y)), 1e-4);
  float fp = 1.0 - smoothstep(0.04, 0.2, ap);
  if (k < 0.5) {
    // honey wood siding: 14 cm horizontal boards, each a slightly different tone
    float row = floor(t / 0.14);
    vec3 c = mix(uWood, uWoodB, 0.15 + 0.5 * hash2(vec2(row, floor(s / 3.7 + hash2(vec2(row, 3.0)))))) * (0.94 + 0.1 * vnoise(vec2(s * 0.6, t * 3.0)));
    float j = line1(abs(fract(t / 0.14) - 0.5) * 0.14 - 0.062, 0.0, at);
    albedo = mix(mix(uWood, uWoodB, 0.4), mix(c, uWoodB * 0.6, j * 0.7), fine);
    emissive += uWarm * 0.05 * uNight;   // spill from the windows
  } else if (k < 1.5) {
    // vertical slat screen: 9 cm slats, dark gaps
    float f = fract(s / 0.09);
    vec3 c = uSlat * (0.88 + 0.2 * hash2(vec2(floor(s / 0.09), 7.0)));
    albedo = mix(uSlat * 0.8, mix(c, uSlat * 0.3, line1(abs(f - 0.5), 0.12, as / 0.09)), fine);
    emissive += uWarm * 0.05 * uNight;
  } else if (k < 2.5) {
    // charcoal recycled brick, running bond, slightly lighter mortar
    float row = floor(t / 0.075), bs = s / 0.2 + 0.5 * mod(row, 2.0);
    vec3 c = uBrick * (0.8 + 0.4 * hash2(vec2(floor(bs), row)));
    float j = max(line1(abs(fract(t / 0.075) - 0.5) * 0.075 - 0.031, 0.0, at), line1((0.5 - abs(fract(bs) - 0.5)) * 0.2, 0.008, as));
    albedo = mix(uBrick, mix(c, uBrick * 1.7, j), fine);
  } else if (k < 3.5) {
    // mill-finish corrugated aluminium: 20 cm ribs, panel joints, faint patina
    float r = abs(fract(s / 0.2) - 0.5) * 2.0;
    vec3 c = uAlu * (0.9 + 0.08 * vnoise(vec2(s * 0.3, t * 0.5)));
    c *= mix(1.0, 0.82 + 0.3 * r, fine);
    c *= 1.0 - 0.3 * line1(abs(fract(t / 3.0) - 0.5) * 3.0 - 1.48, 0.0, at) * fine;
    albedo = c;
  } else if (k < 4.5) {
    // glass in a dark frame: cols x rows panes, warm interior, glulam posts seen through it
    float w = vColor.x, h = vColor.y, cols = floor(q / 16.0), rows = q - cols * 16.0;
    float pw = w / max(cols, 1.0), ph = h / max(rows, 1.0);
    float ms = min(fract(s / pw), 1.0 - fract(s / pw)) * pw, mt = min(fract(t / ph), 1.0 - fract(t / ph)) * ph;
    float fr = max(line1(min(s, w - s), 0.09, as), line1(min(t, h - t), 0.09, at));
    float mu = max(line1(ms, 0.03, as), line1(mt, 0.03, at));
    vec3 g = uGlass * (0.85 + 0.3 * smoothstep(-2.0, 12.0, vWorld.y)) + uSky * 0.08 * smoothstep(0.3, 1.0, t / h);
    float post = line1(abs(fract((vWorld.x + vWorld.z) / 6.45) - 0.5) * 6.45, 0.14, 0.05) * (1.0 - fr);
    g = mix(g, uWoodB * 0.45, post * 0.5);
    albedo = mix(g, uFrame, max(fr, mu * fine));
    float lit = step(hash2(vec2(floor(s / pw), floor(t / ph)) + floor(vWorld.xz * 0.3)), 0.82);
    emissive += uWarm * 0.75 * (1.0 - max(fr, mu)) * mix(0.25, 1.0, lit) * (1.0 - post * 0.6) * uNight;
  } else if (k < 5.5) {
    // board-formed concrete
    albedo = uConc * (0.9 + 0.1 * vnoise(vec2(s * 0.5, t * 2.0))) * (1.0 - 0.08 * line1(abs(fract(t / 0.6) - 0.5) * 0.6 - 0.29, 0.0, at) * fine);
  } else if (k < 6.5) {
    // white canopy steel, softly lit at night
    albedo = uSteel;
    emissive += uSteel * 0.07 * uNight;
  } else if (k < 7.5) {
    // PV tops: blue-black monocrystalline panels 1.87 x 1.0 m, fine silver frames, sky sheen at low angles
    vec2 cell = vec2(p.x / 1.87, p.y / 1.0);
    vec2 f = abs(fract(cell) - 0.5);
    float fr = max(line1(0.5 - f.x, 0.012, ap / 1.87), line1(0.5 - f.y, 0.02, ap));
    vec3 c = uPV * (0.9 + 0.2 * hash2(floor(cell) + 11.0));
    vec3 V = normalize(uCamPos - vWorld);
    float fres = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 4.0);
    albedo = mix(uPV * 1.1, mix(c, uSteel * 0.75, fr * 0.6), fp) + uSky * 0.35 * fres;
  } else if (k < 8.5) {
    // panel backs from below: pale, with the panel seams
    vec2 f = abs(fract(vec2(p.x / 1.87, p.y)) - 0.5);
    float sm = max(line1(0.5 - f.x, 0.01, ap / 1.87), line1(0.5 - f.y, 0.015, ap));
    albedo = uPVb * (1.0 - 0.18 * sm * fp);
    emissive += uPVb * 0.06 * uNight;
  } else if (k < 9.5) {
    albedo = vColor * (0.92 + 0.12 * vnoise(p * 0.4));
  } else if (k < 10.5) {
    // roof garden: blueberry rows east-west, wood-tile paths around and through the middle
    float rowF = abs(fract(p.y / 1.6) - 0.5) * 1.6;
    float bush = (0.4 + 0.6 * smoothstep(0.25, 0.65, vnoise(p * 1.3))) * smoothstep(0.25, 0.4, rowF);
    vec3 c = mix(uMulch, mix(uGarden, uLeaf, 0.5 * vnoise(p * 3.1)), 0.45 + 0.55 * bush);
    float path = max(line1(abs(p.x + 199.0), 0.6, ap), max(line1(min(abs(p.y + 488.0), abs(p.y + 471.5)), 0.5, ap), line1(min(abs(p.x + 209.5), abs(p.x + 188.5)), 0.5, ap)));
    albedo = mix(mix(uGarden, uMulch, 0.35), mix(c, uPath, path), fp * 0.7 + 0.3);
  } else if (k < 11.5) {
    // planting beds: mulch and clumps of native plants; the wetland (q = 1) is reeds over dark water
    float clump = smoothstep(0.3, 0.7, vnoise(p * 1.7 + q * 9.0));
    vec3 c = mix(uMulch, mix(uLeaf, uGarden, vnoise(p * 4.0)), 0.3 + 0.7 * clump);
    if (q > 0.75) c = mix(uWet, mix(uLeaf, uGarden, 0.4) * 1.1, smoothstep(0.35, 0.6, vnoise(p * 2.2)));
    albedo = c * (0.9 + 0.15 * vnoise(p * 6.0));
  } else if (k < 12.5) {
    // porch concrete: 1.5 m joints
    vec2 f = abs(fract(p / 1.5) - 0.5) * 1.5;
    float j = max(line1(0.75 - f.x, 0.012, ap), line1(0.75 - f.y, 0.012, ap));
    albedo = uConc * (0.95 + 0.08 * vnoise(p * 0.7)) * (1.0 - 0.15 * j * fp);
  } else {
    albedo = vColor;
  }
}`,
    uniforms: {
      uWood: { value: lv('#C9A46A') }, uWoodB: { value: lv('#A9875A') }, uSlat: { value: lv('#B8925C') }, uBrick: { value: lv('#3E3B38') },
      uAlu: { value: lv('#A8ACAD') }, uGlass: { value: lv('#4A5A66') }, uFrame: { value: lv('#2B2A28') }, uConc: { value: lv('#BDB8AE') },
      uSteel: { value: lv('#F0F0EC') }, uPV: { value: lv('#1E2633') }, uPVb: { value: lv('#D9DCDD') }, uSky: { value: lv('#9DB2C0') },
      uGarden: { value: lv('#6F7F45') }, uPath: { value: lv('#A89A70') }, uMulch: { value: lv('#6A5440') }, uLeaf: { value: lv('#55703A') },
      uWet: { value: lv('#3B4A44') }, uWarm: { value: lv('#FFC27A') },
    },
  });
}
