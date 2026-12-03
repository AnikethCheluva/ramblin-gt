// Brittain Dining Hall: the Marion L. Brittain Dining Hall (Bush-Brown and Gailey, 1928). See research/dining.md.
// A Collegiate Gothic great hall above Techwood Drive: red brick with darker headers and limestone trim under a steep
// variegated slate roof between stone-coped gables. The square tower over the west door carries the stone centrepiece
// (pointed entrance arch, carved panel, three-light oriel), small paired windows, twin lancets and a pierced parapet
// with short corner pinnacles. A ground-floor arcade of paired pointed arches runs along the front, with the ten carved
// corbel heads on its piers; the great stained-glass south window (1932) glows in colour at night; the flat-roofed
// kitchen and Brittain Rec wing sits behind. One merged mesh and one material: bricks, slates, tracery, glass and the
// night glow are painted in the shader from a per-vertex kind. Heights are measured from Y0, the ground at the foot of
// the entrance steps (research: +-1 m).

export const meta = {
  key: 'brittain',
  name: 'Brittain Dining Hall',
  osmIds: ['w42706747'],
  anchor: [551.0, 245.0],
  facts: [
    'Opened 1928; designed by Bush-Brown and Gailey',
    'The great south window (1932) was a student design by Julian Hoke Harris',
    'Ten carved stone heads of great thinkers line the west arcade',
    'Reopened in August 2026 after a two-year renovation',
  ],
};

const PLAIN = 0, WALL = 1, STONE = 2, SLATE = 3, GLAZE = 4, PAVE = 5;
const KS = [STONE, 0, 0, 0], KR = [SLATE, 0, 0, 0], KD = [PLAIN, 0.03, 0, 0];
// Plan. The OSM west front (x 546) is the window wall; the arcade stands 2.4 m in front of it, the tower 4.9 m.
const WX = 546.0, AXF = 543.6, AXB = 544.05, HX1 = 557.5, ZN = 222.0, ZS = 267.6, HCX = 551.75;
const TX0 = 541.1, TX1 = 547.3, TZ0 = 242.0, TZ1 = 248.0, TCZ = 245.0, TCX = 544.2;
const BAY = 4.67, W0 = 5.0;   // hall window centres (and arch pairs) at z = 245 +- (W0 + BAY * i), i = 0..3
// Heights above Y0: door sill, arcade floor, arch half span, springing and rise, arcade ceiling and top; hall windows, eaves,
// ridge; wing roof; tower cornice and parapet top.
const FL = 0.75, FA = 0.6, AHW = 0.62, AS = 2.55, AR = 0.9, AC = 3.7, AT = 4.1;
const WS = 4.95, WH = 8.75, EV = 11.25, RG = 16.1, WR = 10.0, TC = 19.4, TT = 20.5;

export async function build(ctx) {
  const { THREE } = ctx;
  const osm = ctx.world.buildings.find((b) => b.id === 'w42706747');
  if (!osm) return null;
  const hAt = ctx.heightAt, C = (h) => ctx.look.lin(h), col = ctx.collide, id = (s) => 'brittain:' + s;
  const Y0 = hAt(537.3, TCZ), yLow = osm.y0 - 1.2, Y = (h) => Y0 + h;
  let FAs = FA;   // the re-baked DEM rises up to 0.7 m over the floor under the south arcade: lift that side's floor clear
  for (let z = TZ1; z <= ZS; z += 0.5) for (const x of [AXF, 544.8, WX]) FAs = Math.max(FAs, hAt(x, z) + 0.04 - Y0);
  const FAo = (side) => (side < 0 ? FA : FAs);
  // Arch colliders start at the springing; where the floor is lifted they start just under the crown instead, so a
  // 1.75 m walker still passes (the crown stays 1.85 m clear even at the full 1 m lift).
  const AB = (side) => Y(Math.max(AS, Math.min(AS + AR - 0.08, FAo(side) + 1.78)));
  const c = {
    brick: C('#9A4B36'), stone: C('#D5CAB2'), slate: C('#888D94'), lead: C('#55585B'), dark: C('#1E1E1E'),
    lamp: C('#EFE8D6'), ceil: C('#CDBFA6'), head: C('#CFC6B4'), pave: C('#C8C2B4'), tread: C('#C9C2B3'),
    navy: C(ctx.look.GT.navy), plant: C('#8A8D8F'), door: C('#2B2622'),
  };
  const B = builder();
  const KW = (lay, cen = 0, ex = 0) => [WALL, cen, ex, lay];
  const lanes = (side) => [0, 1, 2, 3].map((i) => TCZ + side * (W0 + BAY * i)).sort((a, b) => a - b);

  // ---------------------------------------------------------------- hall: west window wall, recessed windows
  for (const side of [-1, 1]) {
    const za = side < 0 ? ZN : TZ1, zb = side < 0 ? TZ0 : ZS, K1 = KW(1), xr = WX + 0.22;
    const Q = (z0, z1, y0, y1, x = WX) => B.face([[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], [-1, 0, 0], c.brick, K1);
    Q(za, zb, yLow, Y(WS));
    Q(za, zb, Y(WH), Y(EV));
    let z = za;
    for (const w of lanes(side)) {
      Q(z, w - 1.0, Y(WS), Y(WH));
      z = w + 1.0;
      Q(w - 1.0, w + 1.0, Y(WS), Y(WH), xr);   // the window itself, painted
      B.face([[WX, Y(WS), w - 1], [WX, Y(WS), w + 1], [xr, Y(WS), w + 1], [xr, Y(WS), w - 1]], [0, 1, 0], c.stone, KS);
      B.face([[WX, Y(WH), w - 1], [WX, Y(WH), w + 1], [xr, Y(WH), w + 1], [xr, Y(WH), w - 1]], [0, -1, 0], c.stone, KS);
      for (const s of [-1, 1]) B.face([[WX, Y(WS), w + s], [WX, Y(WH), w + s], [xr, Y(WH), w + s], [xr, Y(WS), w + s]], [0, 0, -s], c.stone, KS);
    }
    Q(z, zb, Y(WS), Y(WH));
    B.box(WX - 0.25, WX, Y(EV - 0.32), Y(EV), za, zb, c.stone, KS, true, true);   // eaves cornice
    for (let i = 0; i < 3; i++) {   // stone tablets between the bays, rising through the eaves
      const zt = TCZ + side * (W0 + BAY * (i + 0.5));
      B.box(WX - 0.22, WX + 0.25, Y(EV - 1.7), Y(EV + 0.5), zt - 0.45, zt + 0.45, c.stone, KS, false);
      const g0 = Y(EV + 0.5), g1 = Y(EV + 0.95);
      for (const xg of [WX - 0.22, WX + 0.25]) B.face([[xg, g0, zt - 0.45], [xg, g0, zt + 0.45], [xg, g1, zt]], [xg - WX, 0, 0], c.stone, KS);
      for (const s of [-1, 1]) B.face([[WX - 0.22, g0, zt + 0.45 * s], [WX + 0.25, g0, zt + 0.45 * s], [WX + 0.25, g1, zt], [WX - 0.22, g1, zt]], [0, 1, s], c.stone, KS);
    }
  }
  B.face([[HX1, yLow, ZN], [HX1, yLow, ZS], [HX1, Y(EV), ZS], [HX1, Y(EV), ZN]], [1, 0, 0], c.brick, KW(0));
  B.box(HX1, HX1 + 0.25, Y(EV - 0.32), Y(EV), ZN, ZS, c.stone, KS, true, true);

  // ---------------------------------------------------------------- slate roof, coped gables, the two end windows
  B.face([[WX - 0.3, Y(EV), ZN], [WX - 0.3, Y(EV), ZS], [HCX, Y(RG), ZS], [HCX, Y(RG), ZN]], [-1, 1.1, 0], c.slate, KR);
  B.face([[HX1 + 0.3, Y(EV), ZN], [HX1 + 0.3, Y(EV), ZS], [HCX, Y(RG), ZS], [HCX, Y(RG), ZN]], [1, 1.1, 0], c.slate, KR);
  const gE = EV + 0.7, gA = RG + 0.42;
  const gTop = (s) => Y(gE + ((Math.min(s, 2 * HCX - s) - WX) / (HCX - WX)) * (gA - gE));
  for (const [zg, sg] of [[ZN, -1], [ZS, 1]]) {
    const F = (s, y) => [s, y, zg];
    const south = sg > 0;
    const ops = south
      ? [{ c: HCX, hw: 3.2, ys: Y(9.75), rise: 4.6 }]
      : [-1, 1].map((s) => ({ c: HCX + 1.25 * s, hw: 0.95, ys: Y(10.6), rise: 1.6 }));
    const K = KW(south ? 4 : 5, HCX);
    pierced(B, c, F, [0, 0, sg], [0, 0, -sg], [1, 0, 0], WX, HX1, yLow, Y(south ? 3.75 : 4.75), gTop, ops, [HCX], c.brick, K, 0.3, K);
    // stone coping up both rakes, kneelers at the eaves, a small finial at the apex
    const z0 = zg + 0.12 * sg, z1 = zg - 0.45 * sg;
    for (const [xa, xb] of [[WX - 0.12, HCX], [HX1 + 0.12, HCX]]) {
      const ya = gTop(Math.min(Math.max(xa, WX), HX1)), yb = gTop(xb);
      B.face([[xa, ya + 0.18, z0], [xb, yb + 0.18, z0], [xb, yb + 0.18, z1], [xa, ya + 0.18, z1]], [0, 1, 0], c.stone, KS);
      B.face([[xa, ya - 0.06, z0], [xb, yb - 0.06, z0], [xb, yb + 0.18, z0], [xa, ya + 0.18, z0]], [0, 0, sg], c.stone, KS);
      B.face([[xa, ya - 0.06, z1], [xb, yb - 0.06, z1], [xb, yb + 0.18, z1], [xa, ya + 0.18, z1]], [0, 0, -sg], c.stone, KS);
    }
    for (const xk of [WX, HX1]) {
      const x0 = xk === WX ? WX - 0.15 : HX1 - 0.6, x1 = xk === WX ? WX + 0.6 : HX1 + 0.15;
      B.box(x0, x1, Y(EV - 0.55), Y(gE + 0.3), Math.min(z0, z1), Math.max(z0, z1), c.stone, KS, true, true);
    }
    B.box(HCX - 0.24, HCX + 0.24, Y(gA), Y(gA + 0.75), Math.min(z0, z1), Math.max(z0, z1), c.stone, KS, false);
    B.cone(HCX, (z0 + z1) / 2, 0.42, Y(gA + 0.75), Y(gA + 1.35), 4, c.stone, KS, Math.PI / 4);
  }

  // ---------------------------------------------------------------- arcade: paired pointed arches, corbel heads
  const AK = KW(7), arcOps = [];
  for (const side of [-1, 1]) {
    const za = side < 0 ? ZN : TZ1, zb = side < 0 ? TZ0 : ZS, ops = [];
    for (const w of lanes(side)) for (const s of [-0.8, 0.8]) ops.push({ c: w + s, hw: AHW, ys: Y(AS), rise: AR });
    arcOps.push([za, zb, ops]);
    pierced(B, c, (s, y) => [AXF, y, s], [-1, 0, 0], [1, 0, 0], [0, 0, 1], za, zb, yLow, Y(FAo(side)), () => Y(AT), ops, [], c.brick, AK, AXB - AXF, null);
    pierced(B, c, (s, y) => [AXB, y, s], [1, 0, 0], [-1, 0, 0], [0, 0, 1], za, zb, Y(FAo(side)), Y(FAo(side)), () => Y(AT), ops, [], c.brick, AK, 0, null);
    B.face([[AXF, Y(FAo(side)), za], [WX, Y(FAo(side)), za], [WX, Y(FAo(side)), zb], [AXF, Y(FAo(side)), zb]], [0, 1, 0], c.tread, KS);   // floor
    const zi0 = side < 0 ? ZN + 0.45 : za, zi1 = side < 0 ? zb : ZS - 0.45;
    B.face([[AXB, Y(AC), zi0], [WX, Y(AC), zi0], [WX, Y(AC), zi1], [AXB, Y(AC), zi1]], [0, -1, 0], c.ceil, [PLAIN, 0.04, 0, 0.22]);
    B.face([[AXF, Y(AT), za], [WX, Y(AT), za], [WX, Y(AT), zb], [AXF, Y(AT), zb]], [0, 1, 0], c.lead, [PLAIN, 0.05, 0, 0]);
    const zc0 = side < 0 ? ZN - 0.1 : za, zc1 = side < 0 ? zb : ZS + 0.1;
    B.box(AXF - 0.1, AXB + 0.1, Y(AT - 0.2), Y(AT + 0.08), zc0, zc1, c.stone, KS, true, true);
    // a stone sill step along the front, so every arch can be walked into from the lawn (at most 0.43 m, then 0.3 m).
    // Its collider runs on under the floor to the pier line: the walker's 0.4 m step look-ahead must land on it.
    B.box(543.2, AXF + 0.05, Y(-0.5), Y(FAo(side) - 0.3), zc0, zc1, c.tread, KS);
    col.addBox((543.2 + AXB) / 2, (zc0 + zc1) / 2, (AXB - 543.2) / 2, (zc1 - zc0) / 2, 0, { top: Y(FAo(side) - 0.3), bottom: Y(-2), id: id('sill') });
    if (FAo(side) > FA + 0.3) {   // the lifted floor gets a second, lower step in front of the sill
      B.box(542.8, 543.2, Y(-0.5), Y(FAo(side) - 0.72), zc0, zc1, c.tread, KS);
      col.addBox(543.0, (zc0 + zc1) / 2, 0.2, (zc1 - zc0) / 2, 0, { top: Y(FAo(side) - 0.72), bottom: Y(-2), id: id('sill') });
    }
    // corbel heads on the five wide piers of each side (pale stone blocks under a small abacus)
    const edges = [za, ...ops.flatMap((o) => [o.c - o.hw, o.c + o.hw]), zb];
    for (let i = 0; i < edges.length; i += 2) {
      const p0 = edges[i], p1 = edges[i + 1];
      if (p1 - p0 < 0.6) continue;
      const zh = (p0 + p1) / 2;
      B.box(AXF - 0.22, AXF, Y(2.0), Y(2.52), zh - 0.19, zh + 0.19, c.head, [PLAIN, 0.14, 0, 0], true, true);
      B.box(AXF - 0.3, AXF, Y(2.52), Y(2.62), zh - 0.25, zh + 0.25, c.stone, KS, true, true);
    }
  }
  for (const [ze, sg] of [[ZN, -1], [ZS, 1]]) {   // open ends, where the walk comes through, and their steps
    const op = [{ c: 544.8, hw: AHW, ys: Y(AS), rise: AR }], KE = KW(8, 544.8);
    pierced(B, c, (s, y) => [s, y, ze], [0, 0, sg], [0, 0, -sg], [1, 0, 0], AXF, WX, yLow, Y(FAo(sg)), () => Y(AT), op, [], c.brick, KE, 0.45, null);
    pierced(B, c, (s, y) => [s, y, ze - 0.45 * sg], [0, 0, -sg], [0, 0, sg], [1, 0, 0], AXB, WX, Y(FAo(sg)), Y(FAo(sg)), () => Y(AT), op, [], c.brick, KE, 0, null);
    B.box(AXF - 0.1, WX, Y(AT - 0.2), Y(AT + 0.08), Math.min(ze + 0.1 * sg, ze - 0.5 * sg), Math.max(ze + 0.1 * sg, ze - 0.5 * sg), c.stone, KS, true, true);
    flight(B, col, c, 544.8, ze, 0, sg, 1.1, Y(FAo(sg)), hAt(544.8, ze + 1.4 * sg) + 0.02, 1.2);
  }

  // ---------------------------------------------------------------- tower
  const KT = KW(3, TCX);
  B.face([[TX0, yLow, TZ0], [TX0, yLow, TZ1], [TX0, Y(TC), TZ1], [TX0, Y(TC), TZ0]], [-1, 0, 0], c.brick, KW(2, TCZ));
  B.face([[TX1, yLow, TZ0], [TX1, yLow, TZ1], [TX1, Y(TC), TZ1], [TX1, Y(TC), TZ0]], [1, 0, 0], c.brick, KW(3, TCZ));
  B.face([[TX0, yLow, TZ0], [TX1, yLow, TZ0], [TX1, Y(TC), TZ0], [TX0, Y(TC), TZ0]], [0, 0, -1], c.brick, KT);
  B.face([[TX0, yLow, TZ1], [TX1, yLow, TZ1], [TX1, Y(TC), TZ1], [TX0, Y(TC), TZ1]], [0, 0, 1], c.brick, KT);
  const corners = [];
  for (const px of [TX0, TX1]) for (const pz of [TZ0, TZ1]) {   // corner piers, then pinnacles over them
    const sx = px === TX0 ? 1 : -1, sz = pz === TZ0 ? 1 : -1;
    const x0 = Math.min(px - 0.12 * sx, px + 0.63 * sx), x1 = Math.max(px - 0.12 * sx, px + 0.63 * sx);
    const z0 = Math.min(pz - 0.12 * sz, pz + 0.63 * sz), z1 = Math.max(pz - 0.12 * sz, pz + 0.63 * sz);
    corners.push([x0, x1, z0, z1]);
    B.box(x0, x1, yLow, Y(TC), z0, z1, c.brick, KW(3), false);
    B.box(x0, x1, Y(TC + 0.3), Y(TT + 0.35), z0, z1, c.brick, KW(3), false);
    B.box(x0 - 0.06, x1 + 0.06, Y(TT + 0.35), Y(TT + 0.5), z0 - 0.06, z1 + 0.06, c.stone, KS, false, true);
    B.cone((x0 + x1) / 2, (z0 + z1) / 2, 0.62, Y(TT + 0.5), Y(TT + 0.72), 4, c.stone, KS, Math.PI / 4);
  }
  B.box(TX0 - 0.25, TX1 + 0.25, Y(10.75), Y(10.97), TZ0 - 0.25, TZ1 + 0.25, c.stone, KS, true, true);   // string course
  B.box(TX0 - 0.2, TX1 + 0.2, Y(4.08), Y(4.45), TZ0 - 0.2, TZ1 + 0.2, c.stone, KS, true, true);   // and one linking the arcade copings
  B.box(TX0 - 0.3, TX1 + 0.3, Y(TC), Y(TC + 0.3), TZ0 - 0.3, TZ1 + 0.3, c.stone, KS, true, true);       // cornice
  B.face([[TX0, Y(TC + 0.31), TZ0], [TX1, Y(TC + 0.31), TZ0], [TX1, Y(TC + 0.31), TZ1], [TX0, Y(TC + 0.31), TZ1]], [0, 1, 0], c.lead, [PLAIN, 0.05, 0, 0]);
  for (const [nx, nz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {   // pierced stone parapet between the pinnacles
    const alongX = nz !== 0, s = nx + nz, e = nx < 0 ? TX0 : nx > 0 ? TX1 : nz < 0 ? TZ0 : TZ1;
    const a0 = (alongX ? TX0 : TZ0) + 0.63, a1 = (alongX ? TX1 : TZ1) - 0.63, d0 = Math.min(e + 0.12 * s, e - 0.18 * s), d1 = Math.max(e + 0.12 * s, e - 0.18 * s);
    const pb = (s0, s1, y0, y1) => (alongX ? B.box(s0, s1, y0, y1, d0, d1, c.stone, KS, true, true) : B.box(d0, d1, y0, y1, s0, s1, c.stone, KS, true, true));
    pb(a0, a1, Y(TC + 0.3), Y(TC + 0.48));
    pb(a0, a1, Y(TT - 0.2), Y(TT));
    const wp = 0.28, wo = (a1 - a0 - 9 * wp) / 8;
    for (let i = 0; i < 9; i++) pb(a0 + i * (wp + wo), a0 + i * (wp + wo) + wp, Y(TC + 0.48), Y(TT - 0.2));
  }
  // Oriel: a canted three-light bay on a stone corbel, capped in stone.
  const ox = TX0 - 0.55, OA = [TX0, 243.45], OB = [ox, 244.0], OC = [ox, 246.0], OD = [TX0, 246.55], ya = Y(5.65), yb = Y(10.2);
  for (const [p, q, n, w, nl] of [[OA, OB, [-1, 0, -1], 0.78, 1], [OB, OC, [-1, 0, 0], 2.0, 3], [OC, OD, [-1, 0, 1], 0.78, 1]]) {
    B.face([[p[0], ya, p[1]], [q[0], ya, q[1]], [q[0], yb, q[1]], [p[0], yb, p[1]]], n, c.stone, [GLAZE, 0, w, nl], [0, w, w, 0]);
  }
  const cap = [[TX0, 243.37], [ox - 0.08, 243.92], [ox - 0.08, 246.08], [TX0, 246.63]];
  for (let i = 0; i < 3; i++) {
    const p = cap[i], q = cap[i + 1];
    B.face([[p[0], yb, p[1]], [q[0], yb, q[1]], [q[0], Y(10.55), q[1]], [p[0], Y(10.55), p[1]]], [p[1] - q[1], 0, q[0] - p[0]], c.stone, KS);
  }
  B.face(cap.map(([x, z]) => [x, Y(10.55), z]), [0, 1, 0], c.stone, KS);
  B.face(cap.map(([x, z]) => [x, yb, z]), [0, -1, 0], c.stone, KS);
  const w5 = Y(4.65);
  B.face([[OB[0], ya, OB[1]], [OC[0], ya, OC[1]], [TX0, w5, 245.7], [TX0, w5, 244.3]], [-1, -1, 0], c.stone, KS);
  B.face([[OA[0], ya, OA[1]], [OB[0], ya, OB[1]], [TX0, w5, 244.3]], [-1, -1, -1], c.stone, KS);
  B.face([[OC[0], ya, OC[1]], [OD[0], ya, OD[1]], [TX0, w5, 245.7]], [-1, -1, 1], c.stone, KS);
  // Entrance: a square-headed stone frame, proud of the wall, round the pointed doorway (the doors are painted behind).
  const xf = TX0 - 0.12, eTop = Y(4.4), eHW = 1.6;
  pierced(B, c, (s, y) => [xf, y, s], [-1, 0, 0], [1, 0, 0], [0, 0, 1], TCZ - eHW, TCZ + eHW, Y(FL), Y(FL), () => eTop,
    [{ c: TCZ, hw: 1.05, ys: Y(2.5), rise: 1.2 }], [], c.stone, KS, 0.12, null);
  for (const s of [-1, 1]) B.face([[xf, Y(FL), TCZ + eHW * s], [TX0, Y(FL), TCZ + eHW * s], [TX0, eTop, TCZ + eHW * s], [xf, eTop, TCZ + eHW * s]], [0, 0, s], c.stone, KS);
  B.face([[xf, eTop, TCZ - eHW], [TX0, eTop, TCZ - eHW], [TX0, eTop, TCZ + eHW], [xf, eTop, TCZ + eHW]], [0, 1, 0], c.stone, KS);
  for (const s of [-1, 1]) {   // wall lanterns either side of the frame
    const zl = TCZ + 2.3 * s, xl = TX0 - 0.3, yl = Y(2.7);
    B.box(TX0 - 0.32, TX0, yl + 0.5, yl + 0.56, zl - 0.03, zl + 0.03, c.dark, KD);
    B.box(xl - 0.12, xl + 0.12, yl, yl + 0.42, zl - 0.12, zl + 0.12, c.lamp, [PLAIN, 0, 0, 1.8], true, true);
    B.cone(xl, zl, 0.2, yl + 0.42, yl + 0.62, 4, c.dark, KD, Math.PI / 4);
  }

  // ---------------------------------------------------------------- entrance steps and the forecourt
  const SZ0 = 242.55, SZ1 = 247.45;
  const treads = [[540.4, 541.1, FL], [539.675, 540.4, 0.6], [538.95, 539.675, 0.45], [538.225, 538.95, 0.3], [537.5, 538.225, 0.15]];
  for (const [x0, x1, t] of treads) {
    B.box(x0, x1, Y(-0.5), Y(t), SZ0, SZ1, c.tread, KS);
    col.addBox((x0 + x1) / 2, TCZ, (x1 - x0) / 2, (SZ1 - SZ0) / 2, 0, { top: Y(t), bottom: Y(t) - 2, id: id('steps') });
  }
  for (const [z0, z1] of [[SZ0 - 0.45, SZ0], [SZ1, SZ1 + 0.45]]) {   // stone cheek blocks
    for (const [x0, x1, t] of [[537.3, 539.0, 0.5], [539.0, 541.1, 1.1]]) {
      B.box(x0, x1, Y(-0.5), Y(t), z0, z1, c.stone, KS);
      col.addBox((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, { top: Y(t), bottom: Y(-2), id: id('cheek'), walkable: false });
    }
  }
  const FX = 533.4, FZ = 245.0, FR = 5.0, NS = 24, rings = [0, 1.25, 2.5, 3.75, FR];
  const fp = (r, i) => { const a = (i / NS) * Math.PI * 2, x = FX + Math.cos(a) * r, z = FZ + Math.sin(a) * r; return [x, hAt(x, z) + 0.08, z]; };
  const KP = [PAVE, FR, FX, FZ];
  for (let j = 0; j < rings.length - 1; j++) {
    for (let i = 0; i < NS; i++) {
      if (j === 0) { B.face([fp(0, 0), fp(rings[1], i), fp(rings[1], i + 1)], [0, 1, 0], c.pave, KP); continue; }
      B.face([fp(rings[j], i), fp(rings[j + 1], i), fp(rings[j + 1], i + 1)], [0, 1, 0], c.pave, KP);
      B.face([fp(rings[j], i), fp(rings[j + 1], i + 1), fp(rings[j], i + 1)], [0, 1, 0], c.pave, KP);
    }
  }
  for (const z of [233.4, 256.6]) {   // black lantern posts in front of the arcade
    const x = 540.8, y = hAt(x, z);
    lantern(B, x, y, z, c, 3.6);
    col.addCircle(x, z, 0.2, { top: y + 4.3, bottom: y - 1, id: id('lamp'), walkable: false }, 8);
  }

  // ---------------------------------------------------------------- kitchen and Brittain Rec wing (OSM outline, flat roof)
  const R = [];
  for (let i = 0; i < osm.ring.length; i += 2) R.push([osm.ring[i], osm.ring[i + 1]]);
  let ar = 0;
  for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length]; ar += p[0] * q[1] - q[0] * p[1]; }
  if (ar < 0) R.reverse();
  const KWg = KW(6, 0, WR);
  for (let i = 0; i < R.length; i++) {
    const p = R[i], q = R[(i + 1) % R.length];
    if ((p[0] + q[0]) / 2 < HX1 + 0.5) continue;   // the hall and the tower are built above
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / l, nz = (p[0] - q[0]) / l;
    B.face([[p[0], yLow, p[1]], [q[0], yLow, q[1]], [q[0], Y(WR + 0.4), q[1]], [p[0], Y(WR + 0.4), p[1]]], [nx, 0, nz], c.brick, KWg);
    const O = (r, k, y) => [r[0] + nx * k, y, r[1] + nz * k];
    B.face([O(p, 0.1, Y(WR + 0.55)), O(q, 0.1, Y(WR + 0.55)), O(q, -0.35, Y(WR + 0.55)), O(p, -0.35, Y(WR + 0.55))], [0, 1, 0], c.stone, KS);
    B.face([O(p, 0.1, Y(WR + 0.36)), O(q, 0.1, Y(WR + 0.36)), O(q, 0.1, Y(WR + 0.55)), O(p, 0.1, Y(WR + 0.55))], [nx, 0, nz], c.stone, KS);
  }
  const wing = R.filter(([x, z]) => x > HX1 - 0.1 && z > ZN + 0.5 && z < ZS - 0.5);
  B.flat(wing, Y(WR), 1, c.lead, [PLAIN, 0.06, 0, 0], THREE);
  B.box(562.5, 568.5, Y(WR), Y(WR + 1.7), 226.0, 232.5, c.plant, [PLAIN, 0.05, 0, 0]);   // rooftop plant
  B.box(560.5, 565.5, Y(WR), Y(WR + 1.2), 244.0, 250.0, c.plant, [PLAIN, 0.05, 0, 0]);
  {   // Brittain Rec door under its navy awning, east side
    const gx = 572.4, gz = 253.8, g = hAt(573.2, gz);
    B.face([[gx - 0.03, g, gz - 0.65], [gx - 0.03, g, gz + 0.65], [gx - 0.03, g + 2.4, gz + 0.65], [gx - 0.03, g + 2.4, gz - 0.65]].map(([x, y, z]) => [x + 0.06, y, z]), [1, 0, 0], c.door, [PLAIN, 0, 0, 0.5]);
    const t0 = g + 3.05, t1 = g + 2.6, xo = gx + 1.25, z0 = gz - 1.5, z1 = gz + 1.5;
    B.face([[gx, t0, z0], [gx, t0, z1], [xo, t1, z1], [xo, t1, z0]], [0.4, 1, 0], c.navy, [PLAIN, 0.04, 0, 0]);
    B.face([[xo, t1, z0], [xo, t1, z1], [xo, t1 - 0.32, z1], [xo, t1 - 0.32, z0]], [1, 0, 0], c.navy, [PLAIN, 0.04, 0, 0]);
    for (const z of [z0, z1]) B.face([[gx, t0, z], [xo, t1, z], [xo, t1 - 0.32, z]], [0, 0, z - gz], c.navy, [PLAIN, 0.04, 0, 0]);
  }

  // ---------------------------------------------------------------- mesh
  const lv = (h) => ({ value: ctx.look.linV(h) });
  const mat = ctx.look.litMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: FRAG_PARS,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uY0: { value: Y0 }, uMortar: lv('#D6C8B2'), uHeader: lv('#6B4A42'), uStone: lv('#D5CAB2'), uGlass: lv('#3A434B'),
      uFrame: lv('#E9E6DC'), uDoor: lv('#2B2622'), uScreen: lv('#2C2F33'), uSlateP: lv('#857A88'), uSlateG: lv('#7D867F'),
      uSB: lv('#1F3FA8'), uSR: lv('#B3202A'), uSE: lv('#1E7A3C'), uSG: lv('#E0A52A'), uSP: lv('#5B2E86'), uClear: lv('#E8E8E0'),
    },
  });
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(B.build(THREE), mat);
  mesh.matrixAutoUpdate = false;
  mesh.name = 'brittain';
  group.add(mesh);
  ctx.castShadow(group);

  // ---------------------------------------------------------------- collision, treeless ground, anchor
  col.addPolygon(new Float32Array([WX, ZN, HX1, ZN, HX1, ZS, WX, ZS]), { top: Y(EV), bottom: yLow - 2, id: id('hall') });
  col.addBox((TX0 + TX1) / 2, TCZ, (TX1 - TX0) / 2 + 0.12, (TZ1 - TZ0) / 2 + 0.12, 0, { top: Y(TC + 0.3), bottom: yLow - 2, id: id('tower') });
  col.addPolygon(new Float32Array(wing.flat()), { top: Y(WR), bottom: yLow - 2, id: id('wing') });
  for (const [k, [za, zb, ops]] of arcOps.entries()) {
    const zm = (za + zb) / 2, hz = (zb - za) / 2;
    col.addBox((AXF + WX) / 2, zm, (WX - AXF) / 2, hz, 0, { top: Y(FAo(k ? 1 : -1)), bottom: yLow - 2, id: id('arcade_floor') });
    col.addBox((AXF + AXB) / 2, zm, (AXB - AXF) / 2, hz, 0, { top: Y(AT), bottom: AB(k ? 1 : -1), id: id('arcade') });
    col.addBox((AXF + WX) / 2, zm, (WX - AXF) / 2, hz, 0, { top: Y(AT), bottom: Y(AC), id: id('arcade_roof') });
    const edges = [za, ...ops.flatMap((o) => [o.c - o.hw, o.c + o.hw]), zb];
    for (let i = 0; i < edges.length; i += 2) col.addBox((AXF + AXB) / 2, (edges[i] + edges[i + 1]) / 2, (AXB - AXF) / 2, (edges[i + 1] - edges[i]) / 2, 0, { top: Y(AT), bottom: yLow - 2, id: id('arcade') });
  }
  for (const [ze, sg] of [[ZN, -1], [ZS, 1]]) {
    const zz = ze - 0.225 * sg;
    for (const [x0, x1] of [[AXF, 544.8 - AHW], [544.8 + AHW, WX]]) col.addBox((x0 + x1) / 2, zz, (x1 - x0) / 2, 0.225, 0, { top: Y(AT), bottom: yLow - 2, id: id('arcade') });
    col.addBox(544.8, zz, AHW, 0.225, 0, { top: Y(AT), bottom: AB(sg), id: id('arcade') });
  }
  const disc = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; disc.push(FX + Math.cos(a) * (FR + 0.4), FZ + Math.sin(a) * (FR + 0.4)); }
  ctx.treeless.push(
    new Float32Array([540.2, 220.2, 546.3, 220.2, 546.3, 269.4, 540.2, 269.4]),
    new Float32Array([536.8, 242.3, 541.3, 242.3, 541.3, 247.7, 536.8, 247.7]),
    new Float32Array(disc),
    new Float32Array([512.5, 223.0, 526.0, 226.5, 534.5, 238.0, 529.0, 241.0, 520.0, 233.5, 511.5, 230.5]),   // the walk in from the north-west steps
  );
  ctx.anchors.brittain = { pos: new THREE.Vector3(540.0, Y(0.6), TCZ), name: 'Brittain' };
  return group;
}

// ------------------------------------------------------------------ parts
// Pointed (two-centred) arch over an opening centred at s = sc: [s, y] from the left springing over the crown to the
// right springing, n segments a side. A rise above hw gives a lancet, below it a flatter Tudor-like point.
function archPts(sc, hw, ys, rise, n) {
  const cc = (rise * rise - hw * hw) / (2 * hw), R = hw + cc, t1 = Math.atan2(rise, -cc), L = [];
  for (let i = 0; i <= n; i++) { const t = Math.PI + ((t1 - Math.PI) * i) / n; L.push([sc + cc + R * Math.cos(t), ys + R * Math.sin(t)]); }
  for (let i = n - 1; i >= 0; i--) L.push([2 * sc - L[i][0], L[i][1]]);
  L[n][0] = sc;
  return L;
}
// A vertical wall face pierced by pointed openings {c, hw, ys, rise} that rise from the sill yS. F(s, y) maps face
// coordinates to world, h is the outward normal, inw the inward unit vector and ds the world direction of +s. The face
// runs s0..s1 from yB up to top(s), which is straight between breakpoints (brk, the arch points). Stone reveals go dep
// deep; `pane` (a kind) closes each opening at that depth.
function pierced(B, c, F, h, inw, ds, s0, s1, yB, yS, top, ops, brk, cw, kw, dep, pane) {
  const arcs = ops.map((o) => archPts(o.c, o.hw, o.ys, o.rise, 6));
  const S = [...new Set([s0, s1, ...brk, ...arcs.flatMap((a) => a.map((p) => p[0]))])].filter((s) => s >= s0 - 1e-6 && s <= s1 + 1e-6).sort((a, b) => a - b);
  const arcY = (a, s) => { let best = a[0]; for (const p of a) if (Math.abs(p[0] - s) < Math.abs(best[0] - s)) best = p; return best[1]; };
  if (yS - yB > 1e-3) B.face([F(s0, yB), F(s1, yB), F(s1, yS), F(s0, yS)], h, cw, kw);
  for (let i = 0; i < S.length - 1; i++) {
    const a = S[i], b = S[i + 1];
    if (b - a < 1e-4) continue;
    const m = (a + b) / 2, k = ops.findIndex((o) => Math.abs(m - o.c) < o.hw);
    const ya = k < 0 ? yS : arcY(arcs[k], a), yb = k < 0 ? yS : arcY(arcs[k], b);
    B.face([F(a, ya), F(b, yb), F(b, top(b)), F(a, top(a))], h, cw, kw);
  }
  if (dep <= 0) return;
  const D = (p) => [p[0] + inw[0] * dep, p[1] + inw[1] * dep, p[2] + inw[2] * dep];
  const W = (us, uy) => [ds[0] * us, uy, ds[2] * us];
  ops.forEach((o, k) => {
    const a = arcs[k];
    for (const [s, sg] of [[o.c - o.hw, 1], [o.c + o.hw, -1]]) {
      const p = F(s, yS), q = F(s, o.ys);
      B.face([p, q, D(q), D(p)], W(sg, 0), c.stone, KS);
    }
    for (let i = 0; i < a.length - 1; i++) {
      const p = F(a[i][0], a[i][1]), q = F(a[i + 1][0], a[i + 1][1]);
      B.face([p, q, D(q), D(p)], W(o.c - (a[i][0] + a[i + 1][0]) / 2, o.ys - (a[i][1] + a[i + 1][1]) / 2), c.stone, KS);
    }
    if (pane) B.face([F(o.c - o.hw, yS), ...a.map(([s, y]) => F(s, y)), F(o.c + o.hw, yS)].map(D), h, cw, pane);
  });
}
// A flight of steps from a platform edge (x, z) down along (ux, uz) to the ground: one walkable box per tread.
function flight(B, col, c, x, z, ux, uz, w, yTop, yBot, run) {
  const n = Math.max(2, Math.round((yTop - yBot) / 0.17)), r = (yTop - yBot) / n, t = run / (n - 1);
  const hx = (Math.abs(ux) * t) / 2 + (Math.abs(uz) * w) / 2, hz = (Math.abs(uz) * t) / 2 + (Math.abs(ux) * w) / 2;
  for (let j = 1; j < n; j++) {
    const y = yTop - j * r, cx = x + ux * (j - 0.5) * t, cz = z + uz * (j - 0.5) * t;
    B.box(cx - hx, cx + hx, yBot - 0.6, y, cz - hz, cz + hz, c.tread, KS);
    col.addBox(cx, cz, hx, hz, 0, { top: y, bottom: y - 2, id: 'brittain:steps' });
  }
}
// Black iron lantern post (post height hp) with a warm glass lantern.
function lantern(B, x, y, z, c, hp) {
  B.box(x - 0.15, x + 0.15, y - 0.2, y + 0.3, z - 0.15, z + 0.15, c.dark, KD);
  B.cyl(x, z, 0.055, y + 0.3, y + hp, 6, c.dark, KD);
  B.box(x - 0.18, x + 0.18, y + hp - 0.04, y + hp + 0.03, z - 0.18, z + 0.18, c.dark, KD, true, true);
  B.box(x - 0.13, x + 0.13, y + hp + 0.03, y + hp + 0.48, z - 0.13, z + 0.13, c.lamp, [PLAIN, 0, 0, 2.2], false);
  B.cone(x, z, 0.24, y + hp + 0.48, y + hp + 0.74, 4, c.dark, KD, Math.PI / 4);
}

function builder() {
  const P = [], N = [], Cl = [], K = [], I = [];
  let nv = 0;
  const B = {
    // Convex planar polygon (fan); h = a rough outward direction; k = [kind, a, b, c]; us = per-vertex k[1] (u).
    face(pts, h, cc, k, us) {
      let nx = 0, ny = 0, nz = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
      }
      const flip = nx * h[0] + ny * h[1] + nz * h[2] < 0, s = (flip ? -1 : 1) / (Math.hypot(nx, ny, nz) || 1), b = nv;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        P.push(p[0], p[1], p[2]); N.push(nx * s, ny * s, nz * s); Cl.push(cc.r, cc.g, cc.b); K.push(k[0], us ? us[i] : k[1], k[2], k[3]);
        nv++;
      }
      for (let i = 1; i < pts.length - 1; i++) if (flip) I.push(b, b + i + 1, b + i); else I.push(b, b + i, b + i + 1);
    },
    box(x0, x1, y0, y1, z0, z1, cc, k, top = true, bot = false) {
      B.face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], cc, k);
      B.face([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0], cc, k);
      B.face([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], cc, k);
      B.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], cc, k);
      if (top) B.face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], cc, k);
      if (bot) B.face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], cc, k);
    },
    cyl(x, z, r, y0, y1, n, cc, k) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
        const p = [x + Math.cos(a) * r, z + Math.sin(a) * r], q = [x + Math.cos(b) * r, z + Math.sin(b) * r];
        B.face([[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [(p[0] + q[0]) / 2 - x, 0, (p[1] + q[1]) / 2 - z], cc, k);
      }
    },
    cone(x, z, r, y0, y1, n, cc, k, a0 = 0) {
      for (let i = 0; i < n; i++) {
        const a = a0 + (i / n) * Math.PI * 2, b = a0 + ((i + 1) / n) * Math.PI * 2, m = (a + b) / 2;
        B.face([[x + Math.cos(a) * r, y0, z + Math.sin(a) * r], [x + Math.cos(b) * r, y0, z + Math.sin(b) * r], [x, y1, z]], [Math.cos(m), r / (y1 - y0), Math.sin(m)], cc, k);
      }
    },
    // Any simple polygon ([x, z] ring) at height y, triangulated; up = +1 or -1.
    flat(ring, y, up, cc, k, THREE) {
      const T = THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, z)), []);
      for (const t of T) B.face(t.map((i) => [ring[i][0], y, ring[i][1]]), [0, up, 0], cc, k);
    },
    build(THREE) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3));
      g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4));
      g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
      g.computeBoundingSphere();
      return g;
    },
  };
  return B;
}

// ------------------------------------------------------------------ shader
// vK: x kind. PLAIN: y mottling (< 0 speckle), z glow tint (0 warm lamp, 1 own colour), w night glow.
// WALL: y face centre (u of the opening axis), z extra (wing roof height), w layout. GLAZE: y u across the face,
// z face width, w lights. PAVE: y kerb radius, zw centre. Walls are axis-aligned, so u is world z or x.
const FRAG_PARS = /* glsl */ `
varying vec4 vK;
uniform float uY0;
uniform vec3 uMortar, uHeader, uStone, uGlass, uFrame, uDoor, uScreen, uSlateP, uSlateG;
uniform vec3 uSB, uSR, uSE, uSG, uSP, uClear;
const vec3 WARM = vec3(1.0, 0.72, 0.42);
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float gridD(float x, float s) { float f = fract(x / s); return min(f, 1.0 - f) * s; }
float cover(float d, float aa) { return clamp(0.5 - d / aa, 0.0, 1.0); }
// Pointed two-centred arch opening: signed distance (negative inside). x from the centre line, half span hw,
// springing ys, rise r; straight jambs below the springing.
float archD(float x, float y, float hw, float ys, float r) {
  float c = (r * r - hw * hw) / (2.0 * hw);
  return y < ys ? abs(x) - hw : length(vec2(abs(x) + c, y - ys)) - (hw + c);
}
float boxD(float x, float y, float hw, float y0, float y1) { return max(abs(x) - hw, max(y0 - y, y - y1)); }
// Red brick in running bond, about one dark flashed header in three; fades to its average with distance.
vec3 brick(vec2 q, vec3 base, float au, float ay) {
  float c = q.y / 0.0677, row = floor(c);
  float bu = q.x / 0.203 + 0.5 * mod(row, 2.0);
  float fineB = clamp(0.3 / max(fwidth(c), 1e-4) - 0.2, 0.0, 1.0);
  vec3 br = base * (0.9 + 0.16 * vnoise(q * 0.35));
  float hb = hash2(vec2(floor(bu), row));
  vec3 brD = mix(br * (0.84 + 0.3 * fract(hb * 13.1)), uHeader * (0.85 + 0.3 * fract(hb * 7.3)), step(0.68, hb));
  float joint = max(thin(gridD(c, 1.0) * 0.0677, 0.006, ay), thin(gridD(bu, 1.0) * 0.203, 0.006, au));
  brD = mix(brD, mix(br, uMortar, 0.3), step(0.62, hb) * step(hb, 0.66));
  return mix(mix(mix(br, uHeader, 0.32), uMortar, 0.2), mix(brD, uMortar, joint), fineB);
}
// Tower upper stages on a face centred at x = 0: string course, paired small windows (lit at night), quatrefoil
// panels and twin louvred lancets with stone surrounds and tracery heads.
void towerUpper(float x, float y, float au, float ay, vec3 stn, inout vec3 albedo, inout vec3 emissive) {
  float aa = max(au, ay), lx = abs(x) - 0.8;
  albedo = mix(albedo, stn, inside(y, 10.72, 11.0, ay));
  float dl = max(archD(lx, y, 0.35, 17.65, 0.8), 13.4 - y), inL = cover(dl, aa);
  albedo = mix(albedo, stn, cover(dl - 0.26, aa) * (1.0 - inL));
  float tr = max(thin(abs(y - 17.25), 0.05, ay), thin(abs(length(vec2(lx, y - 17.85)) - 0.2), 0.04, aa));
  vec3 scr = uScreen * (0.8 + 0.35 * thin(gridD(y, 0.18), 0.03, ay));
  albedo = mix(albedo, mix(scr, stn, tr), inL);
  vec2 qp = vec2(lx, y - 12.8);
  float qm = cover(boxD(lx, y, 0.34, 12.46, 13.14), aa);
  float qf = min(min(length(qp - vec2(0.1, 0.0)), length(qp + vec2(0.1, 0.0))), min(length(qp - vec2(0.0, 0.1)), length(qp + vec2(0.0, 0.1)))) - 0.1;
  albedo = mix(albedo, mix(stn, stn * 0.4, cover(qf, aa)), qm);
  float sd = boxD(lx, y, 0.28, 11.1, 12.2), sm = cover(sd, aa);
  albedo = mix(albedo, stn, cover(sd - 0.12, aa) * (1.0 - sm));
  float bar = max(thin(abs(lx), 0.025, au), thin(abs(y - 11.65), 0.025, ay));
  albedo = mix(albedo, mix(uGlass + uHorizon * 0.05, uFrame, bar), sm);
  emissive += WARM * 0.5 * sm * (1.0 - bar) * uNight;
}
`;

const f = (v) => v.toFixed(3);   // JS constants into GLSL
const FRAG_MAIN = /* glsl */ `
float kind = floor(vK.x + 0.5);
vec3 P = vWorld;
float y = P.y - uY0;
float ay = max(fwidth(P.y), 1e-4);
float u = abs(n.x) > abs(n.z) ? P.z : P.x;
float au = max(fwidth(u), 1e-4);
float aa = max(au, ay);
vec3 base = vColor;
vec3 stn = uStone * (0.92 + 0.13 * vnoise(vec2(u, P.y) * 2.3));
if (kind < 0.5) {
  float m = vK.y >= 0.0 ? vnoise(P.xz * 3.1 + P.y * 2.3) : hash2(floor(P.xz * 24.0 + P.y * 11.0));
  albedo = base * (1.0 + abs(vK.y) * (2.0 * m - 1.0));
  if (vK.w > 0.0) {
    albedo *= 1.0 - 0.5 * uNight * (1.0 - vK.z);
    emissive += mix(WARM, base, vK.z) * vK.w * uNight;
  }
} else if (kind < 1.5) {
  float lay = floor(vK.w + 0.5);
  albedo = brick(vec2(u, P.y), base, au, ay);
  if (lay == 1.0) {
    // ---------------- hall west front: three-light windows with tracery heads; the arcade's back wall below
    float dz = abs(u - 245.0) - 5.0;
    float bi = clamp(floor(dz / 4.67 + 0.5), 0.0, 3.0), x = dz - bi * 4.67;
    if (y < ${f(AC + 0.15)}) {
      albedo *= 0.62;
      float dd = max(archD(abs(x) - 0.8, y, 0.42, 2.2, 0.5), 0.6 - y), dm = cover(dd, aa);
      albedo = mix(albedo, stn * 0.6, cover(dd - 0.12, aa) * (1.0 - dm));
      float gl = dm * inside(y, 1.0, 2.5, ay) * inside(abs(abs(x) - 0.8), -1.0, 0.3, au);
      albedo = mix(albedo, mix(uDoor, uGlass * 0.8, gl), dm);
      emissive += WARM * 0.45 * gl * uNight;
    } else {
      float d = boxD(x, y, 1.0, ${f(WS)}, ${f(WH)}), m = cover(d, aa);
      albedo = mix(albedo, stn, cover(d - 0.17, aa) * (1.0 - m));
      float lx = mod(x + 1.0, 0.66667) - 0.33333;
      float tr = max(thin(abs(abs(x) - 0.33333), 0.05, au), thin(abs(y - ${f(WH - 0.75)}), 0.05, ay));
      tr = max(tr, step(${f(WH - 0.75)}, y) * (1.0 - cover(archD(lx, y, 0.26, ${f(WH - 0.5)}, 0.42), aa)));
      float sash = max(thin(gridD(lx + 0.33333, 0.22222), 0.018, au), thin(gridD(y - ${f(WS)}, 0.32), 0.018, ay)) * step(y, ${f(WH - 0.75)});
      vec3 g = uGlass * (0.85 + 0.3 * clamp((y - ${f(WS)}) / ${f(WH - WS)}, 0.0, 1.0)) + uHorizon * 0.06;
      g = mix(g, uFrame, sash * 0.85);
      albedo = mix(albedo, mix(g, stn, tr), m);
      float glow = m * (1.0 - tr) * (1.0 - 0.7 * sash);
      emissive += WARM * (0.4 + 0.3 * smoothstep(${f(WS + 1.0)}, ${f(WH)}, y)) * glow * uNight;
    }
  } else if (lay == 2.0 || lay == 3.0) {
    // ---------------- tower: stone base course; the west face carries the entrance, carved panel and jamb stones
    float x = u - vK.y, ax = abs(x);
    albedo = mix(albedo, stn, 1.0 - inside(y, 0.95, 1e5, ay));
    if (lay == 2.0) {
      float dd = max(archD(x, y, 1.05, 2.5, 1.2), 0.75 - y), dm = cover(dd, aa);
      albedo = mix(albedo, stn, cover(dd - 0.3, aa) * (1.0 - dm));
      float leaf = max(thin(abs(x), 0.05, au), thin(abs(y - 2.5), 0.05, ay));
      float pane = clamp(inside(ax, 0.16, 1.0, au) * inside(y, 1.05, 2.35, ay) + step(2.55, y), 0.0, 1.0) * (1.0 - leaf);
      albedo = mix(albedo, mix(uDoor, uGlass * 0.8 + uHorizon * 0.04, pane), dm);
      emissive += WARM * 0.65 * pane * dm * uNight;
    }
    towerUpper(x, y, au, ay, stn, albedo, emissive);
  } else if (lay == 4.0) {
    // ---------------- the great south window: seven lancets of figures in deep colour under a clear tracery head
    float x = u - vK.y;
    float d = max(archD(x, y, 3.2, 9.75, 4.6), 3.75 - y), m = cover(d, aa);
    albedo = mix(albedo, stn, cover(d - 0.32, aa) * (1.0 - m));
    albedo = mix(albedo, stn, thin(abs(d - 0.62), 0.07, aa) * step(9.3, y));
    if (m > 0.0) {
      float lw = 6.4 / 7.0, xs = x + 3.2;
      float li = clamp(floor(xs / lw), 0.0, 6.0), lx = xs - (li + 0.5) * lw;
      float lys = (li > 1.5 && li < 4.5) ? 10.75 : 9.35;
      float lm = cover(max(archD(lx, y, 0.5 * lw - 0.07, lys, 0.75), 3.85 - y), aa);
      float headZ = step(lys, y) * (1.0 - lm);
      float ring = min(min(abs(length(vec2(x, y - 12.55)) - 0.95), abs(length(vec2(abs(x) - 1.75, y - 11.7)) - 0.62)), abs(length(vec2(abs(x) - 0.95, y - 13.3)) - 0.35));
      float web = clamp((1.0 - lm) * (1.0 - headZ) + headZ * thin(ring, 0.06, aa), 0.0, 1.0);
      float lead = max(thin(gridD(lx + 0.3, 0.3), 0.012, au), thin(gridD(y, 0.34), 0.012, ay));
      float hs = hash2(vec2(li * 3.0 + floor((lx + 0.5) / 0.3), floor(y / 0.34)));
      float k = mod(li * 2.0 + floor(y / 2.6), 4.0);
      vec3 robe = k < 0.5 ? uSR : k < 1.5 ? uSE : k < 2.5 ? uSP : uSG;
      float fig = inside(abs(lx), -1.0, 0.16 + 0.05 * step(6.6, y), au) * max(inside(y, 6.6, lys - 0.3, ay), inside(y, 4.05, 5.5, ay));
      float headC = max(cover(length(vec2(lx, y - (lys - 0.5))) - 0.13, aa), cover(length(vec2(lx, y - 5.68)) - 0.1, aa));
      vec3 sg = mix(uSB * (0.75 + 0.5 * hs), robe * (0.8 + 0.4 * hs), fig);
      sg = mix(sg, mix(uSG, uSR, step(0.5, fract(li * 0.5))), inside(y, 5.85, 6.45, ay) * 0.85);
      sg = mix(sg, uSG * 0.9, headC);
      sg *= 1.0 - 0.8 * lead;
      vec3 clr = uClear * (0.9 + 0.1 * hs) * (1.0 - 0.6 * lead);
      vec3 gl = mix(sg, clr * 0.6, headZ);
      float glassM = 1.0 - web;
      albedo = mix(albedo, mix(stn, gl * 0.14 + uGlass * 0.6 + uHorizon * 0.05, glassM), m);
      emissive += mix(sg * 1.35, clr * vec3(1.0, 0.86, 0.62) * 0.75, headZ) * glassM * m * uNight;
    }
  } else if (lay == 5.0) {
    // ---------------- north gable: a twin lancet of clear glass
    float x = u - vK.y, lx = abs(x) - 1.25;
    float d = max(archD(lx, y, 0.95, 10.6, 1.6), 4.75 - y), m = cover(d, aa);
    albedo = mix(albedo, stn, cover(d - 0.22, aa) * (1.0 - m));
    albedo = mix(albedo, stn, thin(abs(d - 0.45), 0.06, aa) * step(10.2, y));
    float bars = max(thin(abs(lx), 0.05, au), thin(gridD(y - 4.75, 1.6), 0.05, ay));
    float lead = max(thin(gridD(lx, 0.24), 0.01, au), thin(gridD(y, 0.3), 0.01, ay));
    vec3 g = uGlass * (0.85 + 0.25 * hash2(vec2(floor(lx / 0.24), floor(y / 0.3)))) + uHorizon * 0.06;
    albedo = mix(albedo, mix(g * (1.0 - 0.3 * lead), stn, bars), m);
    emissive += WARM * 0.5 * (1.0 - bars) * m * uNight;
  } else if (lay == 6.0) {
    // ---------------- kitchen and Rec wing: tall white-framed multi-pane windows under the parapet
    float top = vK.z;
    float cell = floor(u / 3.4), x = u - (cell + 0.5) * 3.4;
    float d = boxD(x, y, 0.78, top - 4.6, top - 1.2), m = cover(d, aa);
    albedo = mix(albedo, stn, inside(abs(x), -1.0, 0.9, au) * inside(y, top - 4.78, top - 4.6, ay));
    albedo = mix(albedo, stn, inside(y, top + 0.2, 1e5, ay));
    float fr = 1.0 - cover(d + 0.07, aa);
    float sash = max(thin(gridD(x + 0.78, 0.39), 0.02, au), thin(gridD(y - top, 0.425), 0.02, ay));
    float lit = step(hash2b(vec2(cell, floor(n.x * 3.0 + n.z * 7.0) + 11.0)), 0.6);
    vec3 g = uGlass * (0.85 + 0.2 * hash2(vec2(cell, 3.0))) + uHorizon * 0.05;
    albedo = mix(albedo, mix(g, uFrame, max(fr, sash)), m);
    emissive += WARM * 0.5 * lit * m * (1.0 - max(fr, sash)) * uNight;
  } else if (lay >= 7.0) {
    // ---------------- arcade: stone jambs and voussoirs round the pointed arches, a stone plinth
    float x = u - vK.y;
    if (lay < 7.5) { float dz = abs(u - 245.0) - 5.0; float bi = clamp(floor(dz / 4.67 + 0.5), 0.0, 3.0); x = abs(dz - bi * 4.67) - 0.8; }
    float d = archD(x, y, ${f(AHW)}, ${f(AS)}, ${f(AR)});
    albedo = mix(albedo, stn, cover(d - 0.2, aa) * step(${f(FA)}, y));
    albedo = mix(albedo, stn, inside(y, ${f(FA - 0.14)}, ${f(FA + 0.02)}, ay));
    if (dot(n, vec3(1.0, 0.0, 0.0)) > 0.5 || (lay > 7.5 && abs(P.z - 244.8) < 22.5)) albedo *= 0.65;
  }
} else if (kind < 2.5) {
  // ---------------- limestone: ashlar courses on walls, flags on treads and floors
  vec2 q = abs(n.y) > 0.7 ? P.xz : vec2(u, P.y);
  float cr = q.y / 0.42, r = floor(cr);
  float su = q.x / 0.84 + 0.5 * mod(r, 2.0);
  float fineS = clamp(0.3 / max(fwidth(cr), 1e-4) - 0.2, 0.0, 1.0);
  vec3 st = base * (0.92 + 0.12 * hash2(vec2(floor(su), r)));
  float j = max(thin(gridD(cr, 1.0) * 0.42, 0.005, max(fwidth(q.y), 1e-4)), thin(gridD(su, 1.0) * 0.84, 0.005, max(fwidth(q.x), 1e-4)));
  albedo = mix(base * (0.96 + 0.08 * vnoise(q * 1.3)), mix(st, st * 0.8, j), fineS);
} else if (kind < 3.5) {
  // ---------------- variegated slate: 0.16 m courses of staggered 0.3 m slates, purple and green-grey strays
  float cr = P.y / 0.16, r = floor(cr);
  float su = u / 0.3 + 0.5 * mod(r, 2.0);
  float h = hash2(vec2(floor(su), r)), h2 = hash2(vec2(floor(su) + 17.0, r + 5.0));
  vec3 sl = base * (0.8 + 0.34 * h);
  sl = mix(sl, uSlateP * (0.85 + 0.3 * h2), step(0.78, h2));
  sl = mix(sl, uSlateG * (0.85 + 0.3 * h), step(0.9, h) * (1.0 - step(0.78, h2)));
  float fineR = clamp(0.25 / max(fwidth(cr), 1e-4) - 0.2, 0.0, 1.0);
  sl *= 1.0 - 0.3 * thin(gridD(cr, 1.0) * 0.16, 0.012, ay) - 0.15 * thin(gridD(su, 1.0) * 0.3, 0.01, au);
  vec3 avg = mix(base, mix(uSlateP, uSlateG, 0.4), 0.18) * (0.9 + 0.2 * vnoise(vec2(u, P.y) * 0.8));
  albedo = mix(avg, sl, fineR);
} else if (kind < 4.5) {
  // ---------------- oriel lights: stone mullions and transom, leaded panes, warm at night
  float uu = vK.y, W = vK.z, lw = W / vK.w, aU = max(fwidth(uu), 1e-4);
  float st = max(thin(gridD(uu, lw), 0.1, aU), 1.0 - inside(y, 6.5, 9.55, ay));
  st = max(st, thin(abs(y - 8.3), 0.08, ay));
  float lead = max(thin(gridD(uu, lw / 3.0), 0.01, aU), thin(gridD(y, 0.26), 0.01, ay));
  vec3 g = uGlass * (0.8 + 0.3 * hash2(vec2(floor(uu / lw) + W, floor(y / 2.0)))) + uHorizon * 0.07;
  g = mix(g, uDoor, lead * 0.5);
  albedo = mix(g, stn, st);
  float sunk = max(inside(y, 5.85, 6.3, ay), inside(y, 9.75, 10.05, ay)) * (1.0 - thin(gridD(uu, lw), 0.07, aU));
  albedo *= 1.0 - 0.22 * sunk;
  emissive += WARM * 0.55 * (1.0 - st) * (1.0 - 0.6 * lead) * uNight;
} else {
  // ---------------- concrete forecourt slabs inside a granite kerb ring
  vec2 q = P.xz;
  float rr = length(q - vK.zw);
  float j = max(thin(gridD(q.x, 1.2), 0.012, max(fwidth(q.x), 1e-4)), thin(gridD(q.y, 1.2), 0.012, max(fwidth(q.y), 1e-4)));
  albedo = base * (0.94 + 0.1 * vnoise(q * 0.9) + 0.05 * hash2(floor(q / 1.2))) * (1.0 - 0.25 * j);
  albedo = mix(albedo, uStone * 0.78, inside(rr, vK.y - 0.25, 1e5, 0.03));
}
`;
