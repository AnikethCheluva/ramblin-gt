// North Avenue Dining Hall ("Nav"), MAKE Architecture (then Menefee + Winer) for Georgia Tech Dining, 2011.
// See research/dining.md. From the North Ave / Techwood corner it reads as a long, low glass pavilion under a thin
// white lid with a deep cantilever, the glass base of the 10-storey North Avenue Apartments North (r4041025, left to
// the procedural pass): a west glass box over a red-brick plinth, broad concrete stairs and a stepped walk with
// stainless rails rising from the brick corner plaza and its grey paver circle; along North Avenue the lid, then two
// glass boxes with fins stepping up the street; a sedum roof against the dorm wall. Night: warm interior, the
// blue-teal backlit wall, a glowing soffit. Navy: a campus banner at the foot of the stairs.
// One merged mesh, ONE material: mullions, transoms, interior glimpses, brick coursing, pavers, sedum trays and the
// night light are painted in the fragment shader from a per-vertex kind (aK). Levels follow the baked terrain, which
// rises ~4 m across the site: stairs, landing and walk stay CLR above it so no ground or path ribbon shows through.

export const meta = {
  key: 'nav',
  name: 'North Avenue Dining Hall',
  // The pavilion, plus the plaza footways (paver circle w241193246 and three paths) that the brick paving replaces.
  osmIds: ['r4041026', 'w241193246', 'w241193239', 'w241193243', 'w924968752'],
  anchor: [552, 394],
  facts: [
    'Opened 2011, the first hall Tech Dining designed and built itself',
    'LEED Gold, with a sedum green roof',
    'Sits under the 1996 Olympic Village apartments',
    'Students call it Nav',
  ],
};

// Surface kinds painted by the shader.
const PLAIN = 0, GLASS = 1, LID = 2, GREEN = 3, BRICK = 4, CONC = 5, PAVER = 6, RAIL = 7, BANNER = 8, PLANT = 9, ROCK = 10;

// Plan, local metres (+x east, +z south). The OSM outline r4041026 is the lid edge; the glass sits under it.
const XG = 527.6, ZG = 390.6;                 // glass line: west face, North Avenue face
const XB1 = 541.9, ZB1 = 389.2;               // bay 1 (OSM bay 541.9-550.5), glazed under the lid
const XMB = 550.5, ZMB = 387.2, ZMON = 393.0; // middle glass box; its north part rises above the sedum (ju_05)
const XEB = 566.5, ZEB = 387.8;               // east glass box
const XES = 581.2, ZES = 395.4, XE = 592.7;   // east strip, set back
const ZBK = 399.3;                            // backs run into the dorm footprint, hidden by its walls
const XDM = 534.6, ZSG = 409.6;               // the dorm's west wall; south end of the west glass
const XS0 = 517.5, XS1 = 523.3;               // stairs (OSM steps w43674791 / w43674792): foot, top
const FLIGHTS = [[388.75, 391.8], [392.0, 395.35]];
const ZW0 = 395.6, ZW1 = 411.5;               // stepped walk along the west face (OSM w241039471-480)
const ZPF = 386.65;                           // planter front, just behind the North Avenue sidewalk
const LID_RING = [[525.0, 388.5], [541.9, 388.6], [541.9, 387.35], [550.5, 387.5], [550.5, 399.0], [537.0, 399.0], [537.0, 413.65], [525.5, 411.1]];
const LID_EDGES = [[7, 0], [0, 1], [1, 2], [2, 3], [6, 7]];   // exposed fascia (the rest is inside the dorm)
// One sedum roof over the lid, around the middle box's raised north part and over the east box.
const GREEN_RING = [[525.0, 388.5], [541.9, 388.6], [541.9, 387.35], [550.5, 387.5], [550.5, ZMON], [566.5, ZMON], [566.5, 387.8],
  [581.2, 387.8], [581.2, 399.0], [537.0, 399.0], [537.0, 413.65], [525.5, 411.1]];
// Plaza edge: paving (and south of z 403 a shrub bed) west of this stepped brick plinth wall, a planted bank east of it
// up to the walk's plinth (the baked terrain climbs ~3 m here toward the dorm courtyard; a flat plaza cannot follow).
const SEAT = [[517.5, 395.6], [517.5, 399.0], [514.0, 399.0], [514.0, 403.0], [511.0, 403.0], [511.0, 412.6]];
const CIRCLE = [508.7, 396.2, 5.3];           // grey paver circle (OSM footway ring w241193246)
const DOOR_Z = [407.2, 409.4];                // west door at the top of the walk (OSM w241193247)
const CLR = 0.12;                             // clearance over the terrain: path ribbons are lifted 4-7 cm

export async function build(ctx) {
  const { THREE } = ctx;
  const H = ctx.heightAt;
  const demMax = (x0, x1, z0, z1) => {
    let m = -1e9;
    for (let x = x0; x < x1 + 0.2; x += 0.25) for (let z = z0; z < z1 + 0.2; z += 0.25) m = Math.max(m, H(Math.min(x, x1), Math.min(z, z1)));
    return m;
  };
  const demMin = (x0, x1, z0, z1) => {
    let m = 1e9;
    for (let x = x0; x < x1 + 0.2; x += 0.5) for (let z = z0; z < z1 + 0.2; z += 0.5) m = Math.min(m, H(Math.min(x, x1), Math.min(z, z1)));
    return m;
  };
  // Levels: landing ~1.9-2.5 m over the plaza (photo: ~11 risers), door walk at the dorm courtyard, lid ~9 m up.
  const yLand = Math.min(9.0, Math.max(8.55, demMax(XS1, XG, 388.6, ZW0) + CLR));
  const yDoor = Math.max(9.78, demMax(XS1, XG, 400.4, ZW1) + CLR);
  const yTr = yLand + 4.0, ySof = yLand + 5.9, yTop = ySof + 1.3, yRoof = yTop - 0.4, yMB = yTop + 2.0, yES = yTop - 1.3;
  const yLow = 4.5;

  const C = (hex) => ctx.look.lin(hex);
  const col = {
    glass: C('#557276'), glassTeal: C('#4C7C7B'), lid: C('#E8E8E4'), soffit: C('#D6D5CF'), coping: C('#F0F0EC'),
    membrane: C('#CFCFCA'), brick: C('#985744'), conc: C('#CFCFCB'), paver: C('#A85C47'), rail: C('#B5B9BC'),
    navy: C('#003057'), pole: C('#2B2E31'), plant: C('#6F7B3E'), shrub: C('#4E6B34'), mulch: C('#5A4636'),
    rock: C('#C9BBA2'), sedum: C('#9AA644'), door: C('#2E3336'), dorm: C('#94523D'),
  };
  const G = geoBuilder(THREE);
  const glassK = (base, top, fin) => [GLASS, base, top, fin];

  // ---------------------------------------------------------------- the glass pavilion
  // Main pavilion: west box + North Avenue front + bay 1, two-tier glazing under the lid soffit.
  G.wall(XG, ZSG, XG, ZG, yLow, ySof, col.glass, glassK(yLand, ySof, 0));                  // west face
  G.wall(XG, ZG, XB1, ZG, yLow, ySof, col.glass, glassK(yLand, ySof, 0));                  // North Ave face
  G.wall(XB1, ZG, XB1, ZB1, yLow, ySof, col.glass, glassK(yLand, ySof, 0));                // bay 1 return
  G.wall(XB1, ZB1, XMB, ZB1, yLow, ySof, col.glass, glassK(yLand, ySof, 0));               // bay 1
  G.wall(XDM, ZSG, XG, ZSG, yLow, ySof, col.glass, glassK(yLand, ySof, 0));                // south end, under the lid
  // Middle box: taller, vertical fins in the clerestory; it rises above the sedum roof (the teal box in ju_05).
  const yMBb = demMax(XMB, XEB, ZPF, ZMB + 0.1) + 0.1;
  G.wall(XMB, ZMON, XMB, ZMB, yLow, yMB - 0.5, col.glassTeal, glassK(yMBb, yMB - 0.5, 1));
  G.wall(XMB, ZMB, XEB, ZMB, yLow, yMB - 0.5, col.glassTeal, glassK(yMBb, yMB - 0.5, 1));
  G.wall(XEB, ZMB, XEB, ZMON, yLow, yMB - 0.5, col.glassTeal, glassK(yMBb, yMB - 0.5, 1));
  G.wall(XEB, ZMON, XMB, ZMON, yRoof - 0.1, yMB - 0.5, col.glassTeal, glassK(yRoof, yMB - 0.5, 1));
  // East box, level with the lid, and the set-back east strip.
  const yEBb = demMax(XEB, XES, ZPF, ZEB + 0.1) + 0.1;
  G.wall(XEB, ZEB, XES, ZEB, yLow, yTop - 0.5, col.glass, glassK(yEBb, yTop - 0.5, 1));
  G.wall(XES, ZEB, XES, ZBK, yLow, yTop - 0.5, col.glass, glassK(yEBb, yTop - 0.5, 1));
  const yESb = demMax(XES, XE, ZES - 0.6, ZES) + 0.08;
  G.wall(XES, ZES, XE, ZES, yLow, yES - 0.3, col.glassTeal, glassK(yESb, yES - 0.3, 0));
  G.wall(XE, ZES, XE, ZBK, yLow, yES - 0.3, col.glassTeal, glassK(yESb, yES - 0.3, 0));

  // ---------------------------------------------------------------- the lid: fascia, soffit, parapet, sedum
  for (const [i, j] of LID_EDGES) {
    const [ax, az] = LID_RING[i], [bx, bz] = LID_RING[j];
    G.wall(ax, az, bx, bz, ySof, yTop, col.lid, [LID]);
  }
  G.hpoly(LID_RING, ySof, false, col.soffit, [LID]);
  roof(G, GREEN_RING, yRoof, yTop, col);
  // Where the dorm (r4041025, procedural) stands in the sedum, a light flashing and a band of its brick (#9C5741 in
  // the facade pass, x0.87 at this height) cover its lowest window heads, which would poke out of the roof (ju_05).
  const dorm = ctx.world.buildings.find((b) => b.id === 'r4041025');
  for (let i = 0, r = dorm ? dorm.ring : [], n = r.length / 2; i < n; i++) {
    const ax = r[i * 2], az = r[i * 2 + 1], bx = r[((i + 1) % n) * 2], bz = r[((i + 1) % n) * 2 + 1];
    if (!inRing((ax + bx) / 2, (az + bz) / 2, GREEN_RING)) continue;
    const l = Math.hypot(bx - ax, bz - az) || 1, ox = ((bz - az) / l) * 0.05, oz = ((ax - bx) / l) * 0.05;
    G.wall(ax + ox, az + oz, bx + ox, bz + oz, yRoof - 0.05, yRoof + 0.2, col.membrane, [PLAIN]);
    G.wall(ax + ox, az + oz, bx + ox, bz + oz, yRoof + 0.2, yRoof + 0.7, col.dorm, [PLAIN]);
  }
  // Middle box: white band and a white membrane roof on its raised north part.
  G.wall(XMB, ZMON, XMB, ZMB, yMB - 0.5, yMB, col.lid, [LID]);
  G.wall(XMB, ZMB, XEB, ZMB, yMB - 0.5, yMB, col.lid, [LID]);
  G.wall(XEB, ZMB, XEB, ZMON, yMB - 0.5, yMB, col.lid, [LID]);
  G.wall(XEB, ZMON, XMB, ZMON, yMB - 0.5, yMB, col.lid, [LID]);
  G.hrect(XMB, XEB, ZMB, ZMON, yMB, true, col.membrane, [PLAIN]);
  // East box: white band as parapet (the sedum runs on behind it). East strip: band and membrane.
  G.wall(XEB, ZEB, XES, ZEB, yTop - 0.5, yTop, col.lid, [LID]);
  G.wall(XES, ZEB, XES, ZBK, yTop - 0.5, yTop, col.lid, [LID]);
  G.wall(XES, ZES, XE, ZES, yES - 0.3, yES, col.lid, [LID]);
  G.wall(XE, ZES, XE, ZBK, yES - 0.3, yES, col.lid, [LID]);
  G.hrect(XES, XE, ZES, ZBK, yES, true, col.membrane, [PLAIN]);

  // ---------------------------------------------------------------- stairs: two flights from the corner plaza
  const flights = FLIGHTS.map(([z0, z1]) => {
    const yF = demMax(XS0 - 0.4, XS0, z0, z1);
    const n = Math.max(8, Math.round((yLand - yF) / 0.168));
    const r = (yLand - yF) / n, td = (XS1 - XS0) / (n - 1);
    const ys = [];
    let prev = yF;
    for (let i = 0; i < n - 1; i++) {
      const xa = XS0 + i * td;
      const y = Math.min(yLand - 0.06 * (n - 1 - i), Math.max(yF + (i + 1) * r, demMax(xa, xa + td, z0, z1) + CLR, prev + 0.06));
      ys.push(y);
      prev = y;
    }
    return { z0, z1, yF, td, ys, yB: demMin(XS0 - 0.4, XS0 + 0.5, z0, z1) - 0.3 };
  });
  for (const F of flights) {
    F.ys.forEach((y, i) => {
      const xa = XS0 + i * F.td;
      G.hrect(xa, xa + F.td, F.z0, F.z1, y, true, col.conc, [CONC]);
      G.wall(xa, F.z1, xa, F.z0, i ? F.ys[i - 1] : F.yB, y, col.conc, [CONC, 1, y]);
    });
    G.wall(XS1, F.z1, XS1, F.z0, F.ys[F.ys.length - 1], yLand, col.conc, [CONC, 1, yLand]);
  }
  // Lead-in steps: the baked plaza falls ~14% west and across the stair foot, and the walk steps up at most 0.5 m,
  // so each quarter of a flight's width gets small steps down until its first riser is at most 0.4 m.
  const leads = [];
  for (const F of flights) for (let k = 0; k < 4; k++) {
    const z0 = F.z0 + (k * (F.z1 - F.z0)) / 4, z1 = z0 + (F.z1 - F.z0) / 4;
    for (let y = F.ys[0], x = XS0; x > XS0 - 2 && y - demMin(x - 0.4, x, z0, z1) > 0.4; ) {
      y = Math.max(y - 0.17, demMax(x - 0.4, x, z0, z1) + 0.1);
      x -= 0.4;
      leads.push([x, z0, z1, y]);
      G.hrect(x, x + 0.4, z0, z1, y, true, col.conc, [CONC]);
      G.wall(x, z1, x, z0, F.yB, y, col.conc, [CONC, 1, y]);
      G.wall(x, z0, x + 0.4, z0, F.yB, y, col.conc, [CONC]);
      G.wall(x + 0.4, z1, x, z1, F.yB, y, col.conc, [CONC]);
    }
  }
  // Cheek walls and the middle stringer: white concrete, sloped tops, cable rails on them.
  const nose = (F, x) => {   // top of a cheek next to flight F at x: the nosing line, never under a tread
    const t = (x - XS0) / (XS1 - XS0);
    let y = F.ys[0] + (yLand - F.ys[0]) * t;
    const i = Math.min(F.ys.length - 1, Math.max(0, Math.floor((x - XS0) / F.td)));
    return Math.max(y, F.ys[i]) + 0.12;
  };
  const cheeks = [[388.5, 388.75, [flights[0]]], [391.8, 392.0, flights], [395.35, 395.6, [flights[1]]]];
  const NX = 6;
  for (const [z0, z1, Fs] of cheeks) {
    const top = (x) => Math.max(...Fs.map((F) => nose(F, x)));
    const yB = Math.min(...Fs.map((F) => F.yB));
    for (let s = 0; s < NX; s++) {
      const xa = XS0 + ((XS1 - XS0) * s) / NX, xb = XS0 + ((XS1 - XS0) * (s + 1)) / NX, ta = top(xa), tb = top(xb);
      G.wall(xa, z0, xb, z0, yB, ta, col.conc, [CONC], yB, tb);
      G.wall(xb, z1, xa, z1, yB, tb, col.conc, [CONC], yB, ta);
      G.poly([[xa, ta, z0], [xb, tb, z0], [xb, tb, z1], [xa, ta, z1]], [0, 1, 0], col.conc, [CONC]);
    }
    G.wall(XS0, z1, XS0, z0, yB, top(XS0), col.conc, [CONC]);
    G.wall(XS1, z0, XS1, z1, yLand - 0.5, top(XS1), col.conc, [CONC]);
    // posts and rails
    const zc = (z0 + z1) / 2;
    for (let x = XS0 + 0.18; x < XS1; x += 1.4) G.box(x - 0.025, x + 0.025, top(x) - 0.05, top(x) + 0.92, zc - 0.025, zc + 0.025, col.rail, [RAIL], false);
    for (const h of [0.92, 0.48]) G.beam([XS0 + 0.1, top(XS0 + 0.1) + h, zc], [XS1, top(XS1) + h, zc], 0.045, col.rail, [RAIL]);
  }

  // ---------------------------------------------------------------- landing and the stepped walk (brick plinth)
  const pl = planterTop(demMax);
  G.hrect(XS1, XG, 388.6, ZW0, yLand, true, col.conc, [CONC]);
  G.wall(XS1, 388.6, XG, 388.6, pl.at(XS1) - 0.3, yLand, col.brick, [BRICK, yLand]);      // north face over the planter
  G.wall(XG, 388.6, XG, ZG, pl.at(XG) - 0.3, yLand, col.brick, [BRICK, yLand]);           // NE corner over the planter
  const nW = Math.max(4, Math.round((yDoor - yLand) / 0.17)), rW = (yDoor - yLand) / nW, tW = 0.8;
  const steps = [];
  let yPrev = yLand;
  for (let k = 1; k <= nW; k++) {
    const za = ZW0 + (k - 1) * tW, zb = k === nW ? ZW1 : za + tW;
    const y = Math.min(yDoor, Math.max(yLand + k * rW, demMax(XS1, XG, za, Math.min(zb, za + tW)) + CLR, yPrev + 0.05));
    steps.push([za, zb, y]);
    G.hrect(XS1, XG, za, zb, y, true, col.conc, [CONC]);
    G.wall(XS1, za, XG, za, yPrev, y, col.conc, [CONC, 1, y]);
    G.wall(XS1, zb, XS1, za, Math.min(H(XS1, za), H(XS1, zb)) - 0.4, y, col.brick, [BRICK, y]);   // west plinth face
    yPrev = y;
  }
  // The door landing continues east under the lid's south corner (a covered porch at the door).
  G.hrect(XG, 536.6, ZSG, ZW1, yDoor, true, col.conc, [CONC]);
  G.wall(536.6, ZW1, XS1, ZW1, Math.min(H(XS1, ZW1), H(536.6, ZW1)) - 0.4, yDoor, col.brick, [BRICK, yDoor]);
  G.wall(XS1, ZW0, XS1, 395.35, flights[1].yB, yLand, col.brick, [BRICK, yLand]);
  // Walk rail (west edge, stainless) and the landing rail along the north and NE edges.
  {
    const xr = XS1 + 0.12, yAt = (z) => { for (const [za, zb, y] of steps) if (z < zb) return y; return yDoor; };
    for (let z = ZW0 + 0.15; z < ZW1; z += 1.3) G.box(xr - 0.025, xr + 0.025, yAt(z) - 0.02, yAt(z) + 1.0, z - 0.025, z + 0.025, col.rail, [RAIL], false);
    const zTop = steps[steps.length - 1][0];
    for (const h of [1.0, 0.5]) {
      G.beam([xr, yLand + h, ZW0], [xr, yDoor + h, zTop + 0.4], 0.045, col.rail, [RAIL]);
      G.beam([xr, yDoor + h, zTop + 0.4], [xr, yDoor + h, ZW1], 0.045, col.rail, [RAIL]);
    }
    const zr = 388.72;
    for (let x = XS1 + 0.3; x < XG; x += 1.3) G.box(x - 0.025, x + 0.025, yLand, yLand + 1.0, zr - 0.025, zr + 0.025, col.rail, [RAIL], false);
    for (const h of [1.0, 0.5]) {
      G.beam([XS1, yLand + h, zr], [XG - 0.12, yLand + h, zr], 0.045, col.rail, [RAIL]);
      G.beam([XG - 0.12, yLand + h, zr], [XG - 0.12, yLand + h, ZG], 0.045, col.rail, [RAIL]);
    }
  }

  // ---------------------------------------------------------------- planter along North Avenue (brick, grasses)
  for (const s of pl.segs) {
    const xs = [];
    for (let x = s.x0; x < s.x1 - 0.1; x += 2.2) xs.push(x);
    xs.push(s.x1);
    for (let i = 0; i + 1 < xs.length; i++) {
      const xa = xs[i], xb = xs[i + 1], ta = pl.at(xa), tb = pl.at(xb);
      G.wall(xa, ZPF, xb, ZPF, H(xa, ZPF - 0.3) - 0.45, ta, col.brick, [BRICK, ta], H(xb, ZPF - 0.3) - 0.45, tb);
      G.poly([[xa, ta, ZPF], [xb, tb, ZPF], [xb, tb, s.z1], [xa, ta, s.z1]], [0, 1, 0], col.plant, [PLANT]);
    }
  }
  G.wall(521.0, 388.5, 521.0, ZPF, H(521, 387.5) - 0.45, pl.at(521.0), col.brick, [BRICK, pl.at(521.0)]);
  G.wall(XES, ZPF, XES, ZEB, H(XES, 387) - 0.45, pl.at(XES), col.brick, [BRICK, pl.at(XES)]);
  // Clumps of ornamental grass along the front of the planter (ju_06, ju_08a).
  const grass = [C('#8E9A55'), C('#A3A86A')];
  let gi = 0;
  for (let x = 522; x <= 580; x += 1.6) for (const z of [387.4, 388.6]) {
    const s = pl.segs.find((q) => x >= q.x0 && x <= q.x1);
    if (!s || z > s.z1 - 0.4) continue;
    G.blob(x + (hash(x, z) - 0.5) * 0.5, pl.at(x), z, 0.4, 0.6 + 0.25 * hash(z, x), 0.4, grass[gi % 2], [PLANT], gi++);
  }

  // ---------------------------------------------------------------- corner plaza: brick pavers, grey circle, beds
  for (const [x0, x1, z0, z1] of [[497.6, XS0, 386.7, 399.0], [497.6, 514.0, 399.0, 403.0], [XS0, 521.0, 386.7, 388.5]]) {
    G.terrain(ctx, x0, x1, z0, z1, 0.07, col.paver, [PAVER]);   // clear of the sidewalk ribbons (+0.04, pulled to the camera)
  }
  // Planting bed by the North Ave sidewalk (foreground of hg_nav_udc); the planted bank behind the plinth wall; the
  // shrub bed beyond the grey circle (hg_nav_udc right edge, tree cover in sat_nav_ov).
  bed(G, ctx, 502.0, 510.8, 387.4, 389.6, col, true, 1.6);
  for (const [x0, x1, z0, z1] of [[XS0, XS1, ZW0, 399.0], [514.0, XS1, 399.0, 403.0], [511.0, XS1, 403.0, 412.6], [497.6, 511.0, 403.0, 412.6]]) bed(G, ctx, x0, x1, z0, z1, col, false, 2.3);
  // Brick plinth wall along the plaza edge (hg_nav_udc: red brick right of the stairs) with a concrete coping, its top
  // 0.6 m over the bank 1.2 m behind it, so about 0.9-1.3 m tall from the plaza.
  const seatTops = [];
  for (let i = 0; i + 1 < SEAT.length; i++) {
    const [ax, az] = SEAT[i], [bx, bz] = SEAT[i + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    const nx = uz * 0.35, nz = -ux * 0.35, t0 = i ? -0.35 : 0, t1 = L + (i + 2 < SEAT.length ? 0.35 : 0);
    const k = Math.ceil((t1 - t0) / 2), at = (t) => [ax + ux * t, az + uz * t];
    const top = (t) => { const [x, z] = at(t); return Math.max(H(x, z), H(x + nx * 3.4, z + nz * 3.4)) + 0.6 + 0.02 * i; };
    let mx = 0;
    for (let j = 0; j < k; j++) {
      const ta = t0 + ((t1 - t0) * j) / k, tb = t0 + ((t1 - t0) * (j + 1)) / k, [xa, za] = at(ta), [xb, zb] = at(tb), ya = top(ta), yb = top(tb);
      G.wall(xb, zb, xa, za, H(xb, zb) - 0.3, yb, col.brick, [BRICK], H(xa, za) - 0.3, ya);
      G.wall(xa + nx, za + nz, xb + nx, zb + nz, H(xa, za) - 0.3, ya, col.brick, [BRICK], H(xb, zb) - 0.3, yb);
      G.poly([[xa, ya, za], [xb, yb, zb], [xb + nx, yb, zb + nz], [xa + nx, ya, za + nz]], [0, 1, 0], col.conc, [CONC]);
      mx = Math.max(mx, ya, yb);
    }
    if (i + 2 === SEAT.length) G.wall(bx, bz, bx + nx, bz + nz, H(bx, bz) - 0.3, top(L), col.brick, [BRICK]);
    seatTops.push([[ax + ux * t0, az + uz * t0], [ax + ux * t1, az + uz * t1], [ax + ux * t1 + nx, az + uz * t1 + nz], [ax + ux * t0 + nx, az + uz * t0 + nz], mx]);
  }
  // White concrete bench in front of it (hg_nav_udc), clear of the Dining Wars ring around the anchor.
  const BENCH = [515.2, 517.2, 398.25, 398.7], yBench = H(516.2, 398.5) + 0.45;
  G.box(BENCH[0], BENCH[1], demMin(...BENCH) - 0.1, yBench, BENCH[2], BENCH[3], col.conc, [CONC]);

  // ---------------------------------------------------------------- navy banner on a campus pole at the stair foot
  const poles = [[517.1, 396.7, 1]];
  for (const [x, z, s] of poles) {
    const y0 = H(x, z);
    G.cyl(x, z, 0.065, y0 - 0.3, y0 + 5.6, 8, col.pole, [PLAIN], true);
    const za = z + s * 0.12, zb = z + s * 0.78, b0 = y0 + 3.0, b1 = y0 + 4.9;
    G.wall(x + 0.01 * s, za, x + 0.01 * s, zb, b0, b1, col.navy, [BANNER, b0, b1 - b0]);   // two faces 2 cm apart
    G.wall(x - 0.01 * s, zb, x - 0.01 * s, za, b0, b1, col.navy, [BANNER, b0, b1 - b0]);
    for (const y of [b0 + 0.04, b1 - 0.04]) G.beam([x, y, z], [x, y, zb + s * 0.04], 0.035, col.pole, [PLAIN]);
  }

  // ---------------------------------------------------------------- mesh, one material
  const mat = ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: FRAG_PARS,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uGlassLo: { value: ctx.look.linV('#22312F') }, uGlassHi: { value: ctx.look.linV('#7F9BA0') }, uMull: { value: ctx.look.linV('#C8CCCD') },
      uWarm: { value: ctx.look.linV('#FFC680') }, uCeil: { value: ctx.look.linV('#FFD58A') }, uBlue: { value: ctx.look.linV('#3E8EF0') },
      uTeal: { value: ctx.look.linV('#3FD0C0') }, uSofL: { value: ctx.look.linV('#FFE6C2') }, uSedY: { value: ctx.look.linV('#A3B046') },
      uSedG: { value: ctx.look.linV('#7E9A3C') }, uSedR: { value: ctx.look.linV('#8A5A3C') }, uSoil: { value: ctx.look.linV('#54473D') },
      uMortar: { value: ctx.look.linV('#D0C4B0') }, uGrey: { value: ctx.look.linV('#BDBBB2') }, uGold: { value: ctx.look.linV('#B3A369') },
      uConc: { value: ctx.look.linV('#CFCFCB') }, uDoorC: { value: ctx.look.linV('#2E3336') },
      uCircle: { value: new THREE.Vector3(...CIRCLE) }, uDoor: { value: new THREE.Vector4(DOOR_Z[0], DOOR_Z[1], yDoor, yDoor + 2.6) },
      uTr: { value: yTr },
    },
  });
  const mesh = new THREE.Mesh(G.build(), mat);
  mesh.matrixAutoUpdate = false;
  mesh.name = 'nav';
  const group = new THREE.Group();
  group.add(mesh);
  ctx.castShadow(group);

  // ---------------------------------------------------------------- collision (ids 'nav:...')
  const c = ctx.collide, low = yLow - 1;
  const poly = (pts, o) => c.addPolygon(new Float32Array(pts.flat()), o);
  poly([[XG, ZG], [XB1, ZG], [XB1, ZB1], [XMB, ZB1], [XMB, ZBK], [XDM, ZBK], [XDM, ZSG], [XG, ZSG]], { top: yRoof, bottom: low, id: 'nav:pavilion' });
  poly(LID_RING, { top: yRoof, bottom: ySof, id: 'nav:lid' });
  poly([[XMB, ZMB], [XEB, ZMB], [XEB, ZMON], [XMB, ZMON]], { top: yMB, bottom: low, id: 'nav:box' });
  poly([[XMB, ZMON], [XEB, ZMON], [XEB, ZBK], [XMB, ZBK]], { top: yRoof, bottom: low, id: 'nav:box' });
  poly([[XEB, ZEB], [XES, ZEB], [XES, ZBK], [XEB, ZBK]], { top: yRoof, bottom: low, id: 'nav:box' });
  poly([[XES, ZES], [XE, ZES], [XE, ZBK], [XES, ZBK]], { top: yES, bottom: low, id: 'nav:box' });
  for (const F of flights) F.ys.forEach((y, i) => { const xa = XS0 + i * F.td; poly([[xa, F.z0], [xa + F.td, F.z0], [xa + F.td, F.z1], [xa, F.z1]], { top: y, bottom: low, id: 'nav:stairs' }); });
  for (const [x, z0, z1, y] of leads) poly([[x, z0], [x + 0.4, z0], [x + 0.4, z1], [x, z1]], { top: y, bottom: low, id: 'nav:stairs' });
  for (const [z0, z1] of [[388.5, 388.75], [391.8, 392.0], [395.35, 395.6]]) poly([[XS0, z0], [XS1, z0], [XS1, z1], [XS0, z1]], { top: yLand + 0.15, bottom: low, id: 'nav:cheek', walkable: false });
  poly([[XS1, 388.6], [XG, 388.6], [XG, ZW0], [XS1, ZW0]], { top: yLand, bottom: low, id: 'nav:landing' });
  for (const [za, zb, y] of steps) poly([[XS1, za], [XG, za], [XG, zb], [XS1, zb]], { top: y, bottom: low, id: 'nav:walk' });
  poly([[XG, ZSG], [536.6, ZSG], [536.6, ZW1], [XG, ZW1]], { top: yDoor, bottom: low, id: 'nav:walk' });
  poly([[XS1, ZW0], [XS1 + 0.17, ZW0], [XS1 + 0.17, ZW1], [XS1, ZW1]], { top: yDoor + 1.1, bottom: yLand - 0.3, id: 'nav:rail', walkable: false });
  poly([[XS1, 388.6], [XG, 388.6], [XG, 388.8], [XS1, 388.8]], { top: yLand + 1.1, bottom: yLand - 0.3, id: 'nav:rail', walkable: false });
  poly([[XG - 0.17, 388.6], [XG, 388.6], [XG, ZG], [XG - 0.17, ZG]], { top: yLand + 1.1, bottom: yLand - 0.3, id: 'nav:rail', walkable: false });
  for (const s of pl.segs) poly([[s.x0, ZPF], [s.x1, ZPF], [s.x1, s.z1], [s.x0, s.z1]], { top: (pl.at(s.x0) + pl.at(s.x1)) / 2, bottom: low, id: 'nav:planter' });
  for (const [p0, p1, p2, p3, top] of seatTops) poly([p0, p1, p2, p3], { top, bottom: low, id: 'nav:seat', walkable: false });
  poly([[BENCH[0], BENCH[2]], [BENCH[1], BENCH[2]], [BENCH[1], BENCH[3]], [BENCH[0], BENCH[3]]], { top: yBench, bottom: low, id: 'nav:bench', walkable: false });
  for (const [x, z] of poles) c.addCircle(x, z, 0.12, { top: H(x, z) + 5.6, bottom: low, id: 'nav:pole', walkable: false }, 6);

  // The corner plaza stays open: Dining Wars uses the foot of the stairs as Nav's base. Nothing grows on it.
  ctx.treeless.push(new Float32Array([497.4, 386.6, 528.0, 386.6, 528.0, 412.7, 497.4, 412.7]));
  ctx.treeless.push(new Float32Array([521.0, 386.6, XES, 386.6, XES, ZG, 521.0, ZG]));   // the North Avenue planter
  ctx.anchors.nav = { pos: new THREE.Vector3(514, H(514, 395), 395), name: 'Nav' };
  return group;
}

// ------------------------------------------------------------------ parts
// Planter in front of the North Avenue glass: brick retaining wall at ZPF, grasses on top, just above the terrain
// (which climbs ~1.5 m between the sidewalk and the glass). Top heights sampled along x, linear in between.
function planterTop(demMax) {
  const segs = [
    { x0: 521.0, x1: XS1, z1: 388.5 }, { x0: XS1, x1: XG, z1: 388.6 }, { x0: XG, x1: XB1, z1: ZG },
    { x0: XB1, x1: XMB, z1: ZB1 }, { x0: XMB, x1: XEB, z1: ZMB }, { x0: XEB, x1: XES, z1: ZEB },
  ];
  const zAt = (x) => { for (const s of segs) if (x <= s.x1 + 1e-6) return s.z1; return ZEB; };
  const cache = new Map();
  const at = (x) => {
    const k = Math.round(x * 100);
    if (!cache.has(k)) cache.set(k, demMax(x - 1.1, x + 1.1, ZPF, Math.max(zAt(x - 1.1), zAt(x + 1.1))) + 0.1);
    return cache.get(k);
  };
  return { segs, at };
}

// Parapet, coping, river-rock border and sedum on a roof ring (outer ring = fascia line).
function roof(G, ring, yRoof, yTop, col) {
  const o = ring, a = inset(ring, 0.5), b = inset(ring, 1.3), n = ring.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    G.wall(a[j][0], a[j][1], a[i][0], a[i][1], yRoof - 0.05, yTop, col.lid, [LID]);   // inner parapet face
    G.poly([[o[i][0], yTop, o[i][1]], [o[j][0], yTop, o[j][1]], [a[j][0], yTop, a[j][1]], [a[i][0], yTop, a[i][1]]], [0, 1, 0], col.coping, [PLAIN]);
    G.poly([[a[i][0], yRoof, a[i][1]], [a[j][0], yRoof, a[j][1]], [b[j][0], yRoof, b[j][1]], [b[i][0], yRoof, b[i][1]]], [0, 1, 0], col.rock, [ROCK]);
  }
  G.hpoly(b, yRoof, true, col.sedum, [GREEN]);
}

// Low planting bed: terrain-following mulch with grasses, a concrete curb, a few shrubs.
function bed(G, ctx, x0, x1, z0, z1, col, curb, step) {
  const H = ctx.heightAt;
  G.terrain(ctx, x0, x1, z0, z1, curb ? 0.2 : 0.12, curb ? col.mulch : col.plant, [PLANT]);
  const edge = (ax, az, bx, bz) => G.wall(ax, az, bx, bz, H(ax, az) - 0.1, H(ax, az) + 0.2, col.conc, [CONC], H(bx, bz) - 0.1, H(bx, bz) + 0.2);
  if (curb) { edge(x0, z0, x1, z0); edge(x1, z0, x1, z1); edge(x1, z1, x0, z1); edge(x0, z1, x0, z0); }
  const nx = Math.max(1, Math.round((x1 - x0) / step)), nz = Math.max(1, Math.round((z1 - z0) / step));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = x0 + ((i + 0.5) * (x1 - x0)) / nx + (hash(i, j) - 0.5) * 0.4, z = z0 + ((j + 0.5) * (z1 - z0)) / nz + (hash(j, i + 7) - 0.5) * 0.4;
    const r = 0.45 + 0.25 * hash(i + 3, j);
    G.blob(x, H(x, z) + 0.15, z, r, 0.35 + 0.3 * hash(i, j + 5), r, col.shrub, [PLANT], i * 31 + j);
  }
}

// Inset of a simple ring ([[x, z], ...], positive area in this file's +x east / +z south frame) by d metres.
function inset(r, d) {
  const n = r.length, out = [];
  let area = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += r[i][0] * r[j][1] - r[j][0] * r[i][1]; }
  const s = area > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const p = r[(i + n - 1) % n], q = r[i], w = r[(i + 1) % n];
    let e0x = q[0] - p[0], e0z = q[1] - p[1], e1x = w[0] - q[0], e1z = w[1] - q[1];
    const l0 = Math.hypot(e0x, e0z) || 1, l1 = Math.hypot(e1x, e1z) || 1;
    e0x /= l0; e0z /= l0; e1x /= l1; e1z /= l1;
    // inward normals: rotate edges toward the inside
    const n0x = -e0z * s, n0z = e0x * s, n1x = -e1z * s, n1z = e1x * s;
    let mx = n0x + n1x, mz = n0z + n1z;
    const ml = Math.hypot(mx, mz) || 1;
    mx /= ml; mz /= ml;
    const k = Math.max(mx * n0x + mz * n0z, 0.35);
    out.push([q[0] + (mx * d) / k, q[1] + (mz * d) / k]);
  }
  return out;
}

function inRing(x, z, r) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
}

function hash(a, b) {
  let h = Math.imul(Math.round(a * 97) | 0, 0x27d4eb2d) ^ Math.imul(Math.round(b * 131) | 0, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ------------------------------------------------------------------ geometry builder (one merged mesh)
function geoBuilder(THREE) {
  const P = [], N = [], Cc = [], K = [], I = [];
  let nv = 0;
  const v = (x, y, z, nx, ny, nz, c, k) => {
    P.push(x, y, z); N.push(nx, ny, nz); Cc.push(c.r, c.g, c.b); K.push(k[0], k[1] || 0, k[2] || 0, k[3] || 0);
    return nv++;
  };
  // Triangle wound so its geometric normal agrees with (nx, ny, nz).
  const tri = (a, b, c, nx, ny, nz) => {
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, wx = P[c * 3] - ax, wy = P[c * 3 + 1] - ay, wz = P[c * 3 + 2] - az;
    if ((uy * wz - uz * wy) * nx + (uz * wx - ux * wz) * ny + (ux * wy - uy * wx) * nz < 0) I.push(a, c, b); else I.push(a, b, c);
  };
  const nrm = new THREE.Vector3();
  const G = {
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
    hrect(x0, x1, z0, z1, y, up, c, k) { G.poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, up ? 1 : -1, 0], c, k); },
    box(x0, x1, y0, y1, z0, z1, c, k, top = true) {
      G.wall(x0, z1, x0, z0, y0, y1, c, k); G.wall(x1, z0, x1, z1, y0, y1, c, k);
      G.wall(x0, z0, x1, z0, y0, y1, c, k); G.wall(x1, z1, x0, z1, y0, y1, c, k);
      if (top) G.hrect(x0, x1, z0, z1, y1, true, c, k);
    },
    hpoly(ring, y, up, c, k) {
      const pts = ring.map(([x, z]) => new THREE.Vector2(x, z));
      const faces = THREE.ShapeUtils.triangulateShape(pts, []);
      const b = nv, ny = up ? 1 : -1;
      for (const p of pts) v(p.x, y, p.y, 0, ny, 0, c, k);
      for (const f of faces) tri(b + f[0], b + f[1], b + f[2], 0, ny, 0);
    },
    // Square-section beam (rails) from p0 to p1.
    beam(p0, p1, w, c, k) {
      const d = new THREE.Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]).normalize();
      const s = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(w / 2);
      const u = new THREE.Vector3().crossVectors(s, d).normalize().multiplyScalar(w / 2);
      const q = (p, a, b) => [p[0] + s.x * a + u.x * b, p[1] + s.y * a + u.y * b, p[2] + s.z * a + u.z * b];
      for (const [a0, b0, a1, b1] of [[1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1], [-1, 1, 1, 1]]) {
        const hint = [s.x * (a0 + a1) + u.x * (b0 + b1), s.y * (a0 + a1) + u.y * (b0 + b1), s.z * (a0 + a1) + u.z * (b0 + b1)];
        G.poly([q(p0, a0, b0), q(p0, a1, b1), q(p1, a1, b1), q(p1, a0, b0)], hint, c, k);
      }
    },
    cyl(x, z, r, y0, y1, sides, c, k, cap = false) {
      for (let i = 0; i < sides; i++) {
        const a0 = (i / sides) * Math.PI * 2, a1 = ((i + 1) / sides) * Math.PI * 2, am = (a0 + a1) / 2;
        G.poly([[x + Math.cos(a0) * r, y0, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, y0, z + Math.sin(a1) * r], [x + Math.cos(a1) * r, y1, z + Math.sin(a1) * r], [x + Math.cos(a0) * r, y1, z + Math.sin(a0) * r]], [Math.cos(am), 0, Math.sin(am)], c, k);
      }
      if (cap) G.poly(Array.from({ length: sides }, (_, i) => [x + Math.cos((i / sides) * Math.PI * 2) * r, y1, z + Math.sin((i / sides) * Math.PI * 2) * r]), [0, 1, 0], c, k);
    },
    // Lumpy dome (shrubs): lat-long 3 x 7, smooth normals.
    blob(cx, cy, cz, rx, ry, rz, c, k, seed) {
      const R = 3, S = 7, b = nv;
      for (let i = 0; i <= R; i++) for (let j = 0; j < S; j++) {
        const th = (Math.PI * 0.55 * i) / R, ph = ((j + (i % 2) * 0.5) / S) * Math.PI * 2;
        const w = i === 0 ? 1 : 0.85 + 0.3 * hash(seed + i, j);
        const d = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
        v(cx + d[0] * rx * w, cy + d[1] * ry * w, cz + d[2] * rz * w, d[0], d[1], d[2], c, k);
      }
      for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) {
        const a = b + i * S + j, bb = b + (i + 1) * S + j, cc = b + i * S + ((j + 1) % S), dd = b + (i + 1) * S + ((j + 1) % S);
        I.push(a, cc, bb, cc, dd, bb);
      }
    },
    // Terrain-following patch, lifted `lift` m: vertices on the 2.5 m lattice (a subdivision of the 5 m terrain grid,
    // split along the same diagonal), so it hugs heightAt() exactly.
    terrain(ctx, x0, x1, z0, z1, lift, c, k) {
      const lines = (a, b) => { const s = [a]; for (let t = Math.floor(a / 2.5 + 1) * 2.5; t < b - 0.05; t += 2.5) if (t > a + 0.05) s.push(t); s.push(b); return s; };
      const xs = lines(x0, x1), zs = lines(z0, z1), W = xs.length, ids = [];
      for (const z of zs) for (const x of xs) {
        ctx.terrain.normalAt(x, z, nrm);
        ids.push(v(x, ctx.heightAt(x, z) + lift, z, nrm.x, nrm.y, nrm.z, c, k));
      }
      for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i + 1 < W; i++) {
        const a = ids[j * W + i], b = ids[j * W + i + 1], cc = ids[(j + 1) * W + i], d = ids[(j + 1) * W + i + 1];
        tri(a, cc, b, 0, 1, 0); tri(b, cc, d, 0, 1, 0);
      }
    },
    build() {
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

// ------------------------------------------------------------------ shader
const FRAG_PARS = /* glsl */ `
varying vec4 vK;
uniform vec3 uGlassLo, uGlassHi, uMull, uWarm, uCeil, uBlue, uTeal, uSofL, uSedY, uSedG, uSedR, uSoil, uMortar, uGrey, uGold, uConc, uDoorC;
uniform vec3 uCircle;
uniform vec4 uDoor;
uniform float uTr;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float lines(float x, float p, float hw, float aa) { return thin(abs((fract(x / p + 0.5) - 0.5) * p), hw, aa); }
`;

const FRAG_MAIN = /* glsl */ `
float kd = floor(vK.x + 0.5);
vec3 W = vWorld;
float wu = abs(n.z) > abs(n.x) ? W.x : W.z;          // along a vertical wall
if (kd < 0.5) {
  // ---- plain paint / metal / membrane
  albedo = vColor * (0.95 + 0.08 * vnoise(W.xz * 0.7 + W.y * 0.5));
} else if (kd < 1.5) {
  // ---- curtain wall: two tiers (tall lower panes, transom, clerestory), silver mullions, fins on the boxes
  float base = vK.y, top = vK.z, fin = vK.w;
  float v = W.y - base, Ht = top - base, tr = uTr - base;
  float au = max(fwidth(wu), 1e-4), av = max(fwidth(W.y), 1e-4);
  float up = step(tr, v);
  float bay = mix(1.5, 0.52, fin * up);
  float mull = lines(wu, bay, mix(0.035, 0.045, fin * up), au);
  float rails = max(thin(abs(v - tr), 0.07, av), thin(abs(v - 0.95), 0.025, av) * (1.0 - up));
  rails = max(rails, 1.0 - smoothstep(0.05, 0.11, v));
  rails = max(rails, smoothstep(Ht - 0.12, Ht - 0.05, v));
  float t = up > 0.5 ? (v - tr) / max(Ht - tr, 0.5) : v / max(tr, 0.5);
  vec2 cell = vec2(floor(wu / bay), up + floor(base * 3.0));
  float hc = hash2(cell + 17.0);
  float lo = 1.0 - up;   // the lower tier mirrors the dark street trees (hg_nav_udc), the clerestory the sky
  vec3 g = mix(uGlassLo, vColor, smoothstep(0.0, 0.75, t) * mix(1.0, 0.3, lo));
  g = mix(g, uGlassHi, smoothstep(0.5, 1.0, t) * mix(0.5, 0.1, lo));
  g = g * (0.86 + 0.26 * hc) * mix(1.0, 0.75, lo) + uHorizon * mix(0.05, 0.012, lo);
  // white round columns just inside the glass, every 6 m (faint by day, silhouettes at night)
  float colm = (1.0 - up) * (1.0 - fin) * thin(abs((fract((wu - 1.2) / 6.0 + 0.5) - 0.5) * 6.0), 0.22, au);
  g = mix(g, g * 1.45 + vec3(0.025), colm * 0.45);
  // fins: the glass between them reads lighter (the lit room behind), fins white
  g = mix(g, g * 1.25 + uHorizon * 0.04, fin * up * 0.6);
  albedo = mix(g, uMull, max(mull, rails));
  // small wall lights on the transom (ju_06), every 4.5 m on the main pavilion
  float lamp = (1.0 - fin) * inside(v, tr - 0.24, tr - 0.07, av) * thin(abs((fract((wu + 0.7) / 4.5 + 0.5) - 0.5) * 4.5), 0.16, au);
  albedo = mix(albedo, vec3(0.75), lamp);
  // the door at the top of the west walk
  float door = step(n.x, -0.5) * inside(W.z, uDoor.x, uDoor.y, au) * inside(W.y, uDoor.z - 0.3, uDoor.w, av);
  float dframe = door * max(max(thin(abs(W.z - uDoor.x), 0.07, au), thin(abs(W.z - uDoor.y), 0.07, au)),
    max(thin(abs(W.z - 0.5 * (uDoor.x + uDoor.y)), 0.05, au), thin(abs(W.y - uDoor.w), 0.08, av)));
  albedo = mix(albedo, mix(uGlassLo * 0.8, uDoorC, dframe), door);
  shadeK *= mix(0.78, 1.0, smoothstep(0.0, 1.4, v));
  // night: a dim warm room with tables and people low down, the lit ceiling in the clerestory, the blue-teal
  // backlit wall in a few bays under the lid, white columns as silhouettes
  float pane = (1.0 - mull) * (1.0 - rails) * (1.0 - dframe);
  float furn = (1.0 - up) * (1.0 - smoothstep(0.16, 0.38, t)) * smoothstep(0.35, 0.7, vnoise(vec2(wu * 1.6, W.y * 2.5) + cell * 3.1));
  vec3 warm = uWarm * (0.2 + 0.2 * hc + 0.35 * smoothstep(0.6, 1.0, t)) * (1.0 - 0.6 * furn);
  warm = mix(warm, uCeil * (0.55 + 0.25 * hc), up * smoothstep(0.0, 0.6, t));
  float band = (1.0 - up) * inside(v, 0.5, 2.6, av) * step(0.5, -n.z) * inside(W.x, 531.0, 540.0, au);
  warm = mix(warm, mix(uBlue, uTeal, smoothstep(532.0, 539.0, W.x)) * 0.6, band * 0.7);
  warm *= 1.0 - 0.6 * colm;
  emissive += (warm * pane + uMull * 0.3 * (1.0 - pane) * (1.0 - door) + vec3(1.0, 0.86, 0.62) * lamp * 1.1) * uNight;
} else if (kd < 2.5) {
  // ---- white lid: fascia with panel joints, soffit with downlights (lit at night)
  albedo = vColor;
  if (n.y < -0.5) {
    vec2 q = (fract(W.xz / 2.4 + 0.5) - 0.5) * 2.4;
    float aa = max(fwidth(W.x), 1e-4);
    float spot = inside(length(q), -1.0, 0.12, aa);
    albedo = mix(albedo, vec3(0.8), spot * 0.3);
    emissive += uSofL * (0.3 + 1.3 * spot) * uNight;
  } else if (n.y < 0.5) {
    albedo *= 1.0 - 0.1 * lines(wu, 1.52, 0.01, max(fwidth(wu), 1e-4));
    emissive += vec3(0.15, 0.17, 0.21) * uNight;
  }
} else if (kd < 3.5) {
  // ---- sedum trays: dark soil with yellow-green rosettes, a few rust-red trays, dark tray joints (ju_05)
  vec2 p = W.xz / 0.6;
  vec2 ti = floor(p), tf = fract(p);
  float aa = max(fwidth(p.x), 1e-4), ar = max(fwidth(W.x / 0.22), 1e-4);
  float gap = max(thin(min(tf.x, 1.0 - tf.x), 0.025, aa), thin(min(tf.y, 1.0 - tf.y), 0.025, aa));
  float h = hash2(ti + 5.0);
  vec3 sed = mix(uSedG, uSedY, smoothstep(0.2, 0.8, h));
  sed = mix(sed, uSedR, step(0.93, hash2b(ti)) * 0.7);
  vec2 rc = W.xz / 0.22, ri = floor(rc);
  float rr = 0.24 + 0.2 * hash2(ri + 3.0);
  float ros = 1.0 - smoothstep(rr - 0.07, rr + 0.03, length(fract(rc) - 0.5 - (vec2(hash2(ri), hash2b(ri)) - 0.5) * 0.45));
  ros = mix(ros * step(0.15, hash2(ri + 9.0)), 0.33, smoothstep(0.15, 0.6, ar));
  sed = mix(sed, uSedY, hash2b(ri + 2.0) * 0.5 * (1.0 - smoothstep(0.15, 0.6, ar)));
  vec3 near = mix(mix(uSoil, sed, ros), uSoil * 0.5, gap);
  albedo = mix(mix(uSoil, sed, 0.36), near, smoothstep(0.6, 0.15, aa));
} else if (kd < 4.5) {
  // ---- red brick, running bond, cream mortar; concrete coping at the top (vK.y = top y)
  float u = abs(n.y) > 0.5 ? W.x : wu;
  float row = W.y / 0.0762, ri = floor(row);
  float bu = u / 0.2032 + 0.5 * mod(ri, 2.0);
  float au = max(fwidth(bu), 1e-4), av = max(fwidth(row), 1e-4);
  float mort = max(thin(abs(fract(row + 0.5) - 0.5), 0.07, av), thin(abs(fract(bu + 0.5) - 0.5), 0.035, au));
  vec3 bc = vColor * (0.84 + 0.28 * hash2(vec2(floor(bu), ri)));
  albedo = mix(vColor * 0.98, mix(bc, uMortar, mort * 0.8), smoothstep(0.5, 0.15, max(av, au)));
  albedo = mix(albedo, uConc * 0.92, step(0.5, vK.y) * step(vK.y - 0.1, W.y));
  albedo *= 0.9 + 0.1 * smoothstep(0.0, 2.0, W.y - vK.y + 2.0);
} else if (kd < 5.5) {
  // ---- light concrete: stairs, cheeks, curbs. Stair risers (vK.y = 1, vK.z = nosing y) darker, with the nosing's
  // shadow line along the top, so every step reads in full sun (g_nav_udc)
  float nose = step(0.5, vK.y) * inside(W.y, vK.z - 0.045, vK.z + 1.0, max(fwidth(W.y), 1e-4));
  albedo = vColor * (0.93 + 0.1 * vnoise(W.xz * 1.3 + W.y * 2.0)) * (abs(n.y) > 0.5 ? 1.0 : (vK.y > 0.5 ? 0.7 - 0.35 * nose : 0.9));
} else if (kd < 6.5) {
  // ---- corner plaza: red brick pavers, the grey paver circle with a darker border
  vec2 p = W.xz;
  float d = length(p - uCircle.xy);
  float ad = max(fwidth(d), 1e-4);
  float inC = inside(d, -1.0, uCircle.z, ad);
  float border = inC * inside(d, uCircle.z - 0.32, uCircle.z + 1.0, ad);
  vec2 b = vec2(p.x / 0.2, p.y / 0.1);
  b.x += 0.5 * mod(floor(b.y), 2.0);
  vec2 bi = floor(b), bf = fract(b), ab = max(fwidth(b), vec2(1e-4));
  float joint = max(thin(min(bf.x, 1.0 - bf.x), 0.05, ab.x), thin(min(bf.y, 1.0 - bf.y), 0.07, ab.y));
  float fine = smoothstep(0.45, 0.12, max(ab.x, ab.y));
  vec3 brick = mix(vColor * (0.84 + 0.3 * hash2(bi)), uMortar * 0.75, joint * 0.7);
  vec3 grey = mix(uGrey * (0.9 + 0.16 * hash2(bi + 50.0)), uMortar * 0.7, joint * 0.5);
  grey = mix(grey, uGrey * 0.72, border);
  albedo = mix(mix(vColor, uGrey * mix(0.95, 0.72, border), inC), mix(brick, grey, inC), fine);
  albedo *= 0.94 + 0.1 * vnoise(p * 0.35);
} else if (kd < 7.5) {
  // ---- brushed stainless
  albedo = vColor * (0.82 + 0.28 * max(n.y, 0.0) + 0.08 * vnoise(W.xz * 3.0 + W.y));
} else if (kd < 8.5) {
  // ---- navy banner with Tech Gold rules (vK.y = bottom y, vK.z = height)
  float t = (W.y - vK.y) / max(vK.z, 0.1);
  float av = max(fwidth(t), 1e-4);
  float rule = max(inside(t, 0.06, 0.1, av), inside(t, 0.9, 0.94, av));
  albedo = mix(vColor * (0.92 + 0.12 * vnoise(W.zy * 2.0)), uGold, rule);
} else if (kd < 9.5) {
  // ---- planting: grasses and shrubs over mulch, a few dry tips
  float g = vnoise(W.xz * 2.7 + W.y * 1.9);
  albedo = vColor * (0.62 + 0.6 * g);
  albedo = mix(albedo, albedo * vec3(1.3, 1.18, 0.7), smoothstep(0.62, 0.9, vnoise(W.xz * 5.1 + 3.0)) * 0.5);
} else {
  // ---- river rock border
  float aa = max(fwidth(W.x / 0.09), 1e-4);
  albedo = vColor * mix(1.0, 0.72 + 0.48 * hash2(floor(W.xz / 0.09)), smoothstep(0.5, 0.15, aa));
}
`;
