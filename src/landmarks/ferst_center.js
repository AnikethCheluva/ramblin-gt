// Robert H. Ferst Center for the Arts (OSM w43332730) and its Arts Plaza forecourt. Research: research/ferst_center.md.
// Massing at the real part heights (OSM's single 17.8 m is replaced): low brick lobby band, the green-roofed gable
// entrance pavilion with its recessed glazed arch, the fan-shaped auditorium with its curved rear wall, the tall brick
// fly tower (ridge ~23 m above the lobby floor) with a pale green gable roof and smoke hatches, the back-of-house
// block, and the DramaTech door on the east wall (medallion, display boxes, marquees, vertical banner).
// Forecourt: the E-W walk, the square plaza with its brick border, granite seat walls, pine-straw beds, black
// lanterns and the seated Griffin statue. Two meshes (building casts, ground does not), one material, one canvas
// sign texture. Geometry writer: kit() from student_center.js (shared with campanile.js).
import { kit } from './student_center.js';

export const meta = {
  key: 'ferst_center',
  name: 'Ferst Center for the Arts',
  osmIds: ['w43332730'],
  anchor: [-173.5, -12],               // the arch entrance on the Arts Plaza
  facts: [
    'Opened in April 1992 as the Georgia Tech Theatre for the Arts',
    'Hosted the 1992 Vice-Presidential debate',
    "DramaTech plays in its black box, the Dean James E. Dull Theatre",
    'Dean Dull created the Buzz costume and personality',
  ],
};

const K = { BRICK: 0, BLIND: 1, ROOF: 2, METAL: 3, GLASS: 4, SIGN: 5, PAVE: 6, STRAW: 7, PLAIN: 8, LAMP: 9, DT: 10, BANNER: 11, BPAVE: 12 };
const BRICK = '#C47A5C', STONE = '#CFCABE', GREEN = '#8FB3A4', GRANITE = '#D5D2CC';

export async function build(ctx) {
  const { THREE, look } = ctx;
  const H = ctx.heightAt;
  const osm = ctx.world.buildings.find((b) => b.id === 'w43332730');
  if (!osm) return null;
  const k = kit(ctx), g = kit(ctx);       // k: building (casts shadows), g: ground work
  const F = (pts) => new Float32Array(pts.flat());
  const C = ctx.collide, ID = 'ferst_center:';

  // ---------------------------------------------------------------- levels (y, metres; lobby floor 293.3 m)
  const FL = H(-173.5, -12.5);                    // ~9.2, the arch doors
  const YB = osm.y0 - 0.6;                        // plinth below the lowest grade
  const LOW = FL + 4.8;                           // lobby band, east/west strips, DramaTech block
  const PE = FL + 7.0, PA = FL + 10.8;            // pavilion eave and gable apex
  const AUD = FL + 11.5;                          // auditorium walls
  const FE = FL + 18.7, FR = FL + 23.0;           // fly tower eave and ridge
  const NB = FL + 8.6;                            // back-of-house block

  const wall = (ax, az, bx, bz, y0, y1) => k.wall(ax, az, bx, bz, y0, y1, 0);
  const area = (r) => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  const pos = (r) => (area(r) < 0 ? r.slice().reverse() : r);
  // prism with brick walls (stone coping at the top) and a flat roof
  const mass = (ring, y0, y1, roofHex, o = {}) => {
    const r = pos(ring);
    k.S(o.kind ?? K.BRICK, BRICK, { p2: o.dark ? -y1 : y1 });   // negative p2: thin green-grey metal coping
    for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; wall(a[0], a[1], b[0], b[1], y0, y1); }
    k.S(K.ROOF, roofHex);
    k.flat(r, y1, 1);
  };

  // ---------------------------------------------------------------- podium: lobby band + the low strips round it
  // OSM ring with the arch notch replaced by a notch hidden inside the pavilion.
  const PX0 = -178.8, PX1 = -168.2, PZ = -13.0, PZN = -27.2, PCX = -173.5;   // pavilion
  const zf = (x) => -13.1 + ((x + 154.4) / (-193.2 + 154.4)) * (-13.6 + 13.1);   // lobby face line
  const pod = pos([[-153.6, -82.2], [-154.4, -13.1], [PX1 - 0.2, zf(PX1 - 0.2)], [PX1 - 0.2, -16], [PX0 + 0.2, -16], [PX0 + 0.2, zf(PX0 + 0.2)],
    [-193.2, -13.6], [-193.0, -29.5], [-194.8, -29.5], [-194.2, -80.8], [-187.3, -80.7], [-187.2, -84.3], [-160.5, -84.1], [-160.5, -82.3]]);
  const uOn = (a, b, x, z) => ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
  const WIN = { sp: 3.2, w: 1.6, s0: FL + 0.7, s1: FL + 2.3 };
  for (let i = 0; i < pod.length; i++) {
    const a = pod[i], b = pod[(i + 1) % pod.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    const cp = mz < -30 ? -LOW : LOW;              // back of house / DramaTech side: metal coping (2019 photo)
    if (mz > -14 && L > 8) {                       // lobby wings: four white-framed 3x3 windows each
      const n = 4, off = mx > PCX ? 1.3 : 1.0;     // east wing starts closer to the pavilion
      const fromPav = Math.abs(a[0] - PCX) < Math.abs(b[0] - PCX);
      const p1 = fromPav ? off + WIN.w / 2 + 0.6 : L - (off + WIN.w / 2 + 0.6) - (n - 1) * WIN.sp;
      k.S(K.BRICK, BRICK, { cnt: n, p1, p2: LOW, b: [WIN.sp, WIN.w, WIN.s0, WIN.s1] });
    } else if (mx > -156 && L > 30) {              // east wall: DramaTech door (z -70) and the East Lobby door (z -21)
      k.S(K.DT, BRICK, { p2: cp, b: [uOn(a, b, -153.7, -70.0), H(-152.5, -70) + 0.12, uOn(a, b, -154.3, -21.0), 1] });
    } else if (mx < -192.5 && mz > -30 && L > 10) { // west wall of the lobby: the West Lobby door (z -27)
      k.S(K.DT, BRICK, { p2: cp, b: [-50, 0, uOn(a, b, -193.0, -26.6), 0] });
    } else k.S(K.BRICK, BRICK, { p2: cp });
    wall(a[0], a[1], b[0], b[1], YB, LOW);
  }
  k.S(K.ROOF, '#8D8576');
  k.flat(pod, LOW, 1);

  // ---------------------------------------------------------------- entrance pavilion with the glazed arch
  const AXL = PCX - 2.5, AXR = PCX + 2.5,     // arch ~half the gable width (photos), top FL + 6.8
   AR = (AXR - AXL) / 2, AYS = FL + 6.8 - AR, ZR = -14.1, NA = 14;
  const arc = Array.from({ length: NA + 1 }, (_, i) => { const t = Math.PI * (1 - i / NA); return [PCX + AR * Math.cos(t), AYS + AR * Math.sin(t), t]; });
  const uP = (x) => x - PX0;
  const front = (pts) => k.face(pts.map(([x, y]) => [x, y, PZ]), [0, 0, 1], pts.map(([x]) => uP(x)));
  k.S(K.BRICK, BRICK, { p2: 0, b: [PCX - PX0, AR, AYS, 1] });   // with the rowlock ring round the arch
  front([[PX0, YB], [AXL, YB], [AXL, PE], [PX0, PE]]);
  front([[AXR, YB], [PX1, YB], [PX1, PE], [AXR, PE]]);
  front([[AXL, YB], [AXR, YB], [AXR, FL], [AXL, FL]]);
  for (let i = 0; i < NA; i++) { const p = arc[i], q = arc[i + 1]; front([[p[0], p[1]], [q[0], q[1]], [q[0], PE], [p[0], PE]]); }
  k.S(K.BRICK, BRICK, { p2: 0 });
  front([[PX0, PE], [PX1, PE], [PCX, PA]]);
  wall(PX1, PZN, PX1, PZ, YB, PE);
  wall(PX0, PZ, PX0, PZN, YB, PE);
  // gable ends of the side walls are under the roof; the roof: green standing seam, seams run down the slope
  const RZ0 = PZ - 0.3, rise = PA - PE, half = PCX - PX0;
  k.S(K.METAL, GREEN, { p1: 1 });
  k.face([[PX0, PE, RZ0], [PX0, PE, PZN], [PCX, PA, PZN], [PCX, PA, RZ0]], [-rise, half, 0].map((v) => v / Math.hypot(rise, half)));
  k.face([[PX1, PE, RZ0], [PCX, PA, RZ0], [PCX, PA, PZN], [PX1, PE, PZN]], [rise, half, 0].map((v) => v / Math.hypot(rise, half)));
  // the recess: jambs, arch soffit, floor and the glazed back (mullions, doors, sign band)
  k.S(K.BRICK, BRICK, { p2: 0 });
  wall(AXL, ZR, AXL, PZ, FL, AYS);
  wall(AXR, PZ, AXR, ZR, FL, AYS);
  for (let i = 0; i < NA; i++) {
    const p = arc[i], q = arc[i + 1], tm = (p[2] + q[2]) / 2;
    k.face([[p[0], p[1], PZ], [q[0], q[1], PZ], [q[0], q[1], ZR], [p[0], p[1], ZR]], [-Math.cos(tm), -Math.sin(tm), 0]);
  }
  k.S(K.PAVE, '#CFCBC4');
  k.flat([[AXL, PZ], [AXR, PZ], [AXR, ZR], [AXL, ZR]], FL + 0.02, 1);
  k.S(K.GLASS, '#3A3F46', { b: [AXR - AXL, FL, 0, 0] });
  k.face([[AXL, FL, ZR], [AXR, FL, ZR], ...arc.slice().reverse().map(([x, y]) => [x, y, ZR])], [0, 0, 1],
    [0, AXR - AXL, ...arc.slice().reverse().map(([x]) => x - AXL)]);
  // stone coping up the two rakes, standing proud of the roof
  k.S(K.PLAIN, STONE);
  k.beam([PX0 - 0.12, PE - 0.05, PZ - 0.2], [PCX, PA + 0.2, PZ - 0.2], 0.48, 0.3);
  k.beam([PCX, PA + 0.2, PZ - 0.2], [PX1 + 0.12, PE - 0.05, PZ - 0.2], 0.48, 0.3);

  // event banners either side of the arch, and the black sign band rows come from the sign canvas
  const ROW = (r) => [1 - (r + 1) / 4, 1 - r / 4];
  const banner = (cx, variant) => {
    k.S(K.BANNER, '#202326', { p1: variant, b: [1.5, FL + 2.4, FL + 6.2, 0] });
    k.face([[cx - 0.75, FL + 2.4, PZ + 0.06], [cx + 0.75, FL + 2.4, PZ + 0.06], [cx + 0.75, FL + 6.2, PZ + 0.06], [cx - 0.75, FL + 6.2, PZ + 0.06]], [0, 0, 1], [0, 1.5, 1.5, 0]);
  };
  banner(PCX - 3.6, 0);
  banner(PCX + 3.6, 1);
  // brushed aluminium "FERST CENTER / FOR THE ARTS" panel on the east wing, over its first two windows
  {
    const x0 = PX1 + 0.9, x1 = x0 + 4.0, y0 = FL + 2.75, y1 = FL + 3.75, d = 0.07;
    k.S(K.SIGN, '#A2AEBD', { b: [...ROW(1), y0, y1] });
    k.face([[x0, y0, zf(x0) + d], [x1, y0, zf(x1) + d], [x1, y1, zf(x1) + d], [x0, y1, zf(x0) + d]], [0, 0, 1], [0, 1, 1, 0]);
  }

  // ---------------------------------------------------------------- auditorium: fan with the curved rear wall
  const aud = [];
  for (let i = 0; i <= 12; i++) { const x = -186.5 + (30 * i) / 12, t = (x - -171.5) / 15; aud.push([x, -26.7 - 2.5 * t * t]); }
  aud.push([-159.5, -57.4], [-183.0, -57.4]);
  mass(aud, LOW - 0.1, AUD, '#878173');
  k.S(K.PLAIN, '#9A9790');
  k.box(-182.5, -50.5, -179.5, -47.5, AUD - 0.1, AUD + 1.6);          // rooftop unit

  // ---------------------------------------------------------------- back-of-house block (scene shop, dock, black box)
  const e = 0.05;
  mass([[-187.3 - e, -70], [-187.3 - e, -80.7], [-187.2 - e, -84.3 - e], [-160.5 + e, -84.1 - e], [-160.5 + e, -70]], YB, NB, '#776D60', { dark: true });
  // north (service) wall: loading dock door (12 ft) and the overhead door, grey steel with a dark lintel
  {
    const zN = (x) => -84.35 + ((x + 187.25) * 0.2) / 26.8;
    for (const cx of [-183.0, -178.3]) {
      const z = zN(cx) - 0.04, y0 = H(cx, -85.5), y1 = y0 + 4.0;
      k.S(K.PLAIN, '#7A7C78');
      k.face([[cx + 1.85, y0, z], [cx - 1.85, y0, z], [cx - 1.85, y1, z], [cx + 1.85, y1, z]], [0, 0, -1]);
      k.S(K.PLAIN, '#3B3D3C');
      k.face([[cx + 1.95, y1, z], [cx - 1.95, y1, z], [cx - 1.95, y1 + 0.15, z], [cx + 1.95, y1 + 0.15, z]], [0, 0, -1]);
    }
    // green-grey downspouts: two on the east (DramaTech) wall, one at the back block's east corner
    k.S(K.PLAIN, '#5F7870');
    k.box(-153.84, -60.08, -153.69, -59.93, H(-153.7, -60) - 0.1, LOW);
    k.box(-154.12, -36.08, -153.97, -35.93, H(-154, -36) - 0.1, LOW);
    k.box(-160.40, -70.4, -160.25, -70.25, LOW - 0.1, NB);
  }

  // ---------------------------------------------------------------- fly tower
  // the ridge sits north of centre (aerial: a narrow dark north slope with the hatches, a long pale south slope)
  const FX0 = -183, FX1 = -158, FZN = -70, FZS = -57.4, FZM = -66.0;
  k.S(K.BRICK, BRICK, { p2: 0 });
  wall(FX1, FZS, FX0, FZS, AUD - 0.3, FE);         // kit.wall's outward normal is (dz, -dx)
  wall(FX0, FZN, FX1, FZN, NB - 0.3, FE);
  // gable ends (east and west) with the tall blind arch
  for (const [x, s] of [[FX1, 1], [FX0, -1]]) {
    const zs = s > 0 ? [FZS, FZN] : [FZN, FZS];                       // left to right as seen from outside
    k.S(K.BLIND, BRICK, { b: [Math.abs(FZS - FZN) / 2, 3.2, FE - 0.6, NB + 0.8] });
    const pts = [[x, LOW - 0.2, zs[0]], [x, LOW - 0.2, zs[1]], [x, FE, zs[1]], [x, FR, FZM], [x, FE, zs[0]]];
    k.face(pts, [s, 0, 0], pts.map((p) => Math.abs(p[2] - zs[0])));
    k.S(K.PLAIN, '#6E9488');                                          // thin green metal roof edge (2019 photo)
    k.beam([x, FE - 0.05, FZS + 0.15], [x, FR + 0.22, FZM], 0.28, 0.16);
    k.beam([x, FR + 0.22, FZM], [x, FE - 0.05, FZN - 0.15], 0.28, 0.16);
  }
  // roof slopes (south pale green in sun, north with four smoke hatches); seams run down the slope
  const fr = FR - FE, fs = FZS - FZM, fn = FZM - FZN;
  k.S(K.METAL, GREEN, { p1: 0 });
  k.face([[FX0 + 0.1, FE, FZS + 0.15], [FX1 - 0.1, FE, FZS + 0.15], [FX1 - 0.1, FR, FZM], [FX0 + 0.1, FR, FZM]], [0, fs, fr].map((v) => v / Math.hypot(fr, fs)));
  k.S(K.METAL, '#7FA295', { p1: 0 });
  k.face([[FX0 + 0.1, FR, FZM], [FX1 - 0.1, FR, FZM], [FX1 - 0.1, FE, FZN - 0.15], [FX0 + 0.1, FE, FZN - 0.15]], [0, fn, -fr].map((v) => v / Math.hypot(fr, fn)));
  const slopeY = (z) => FE + (fr * (z - FZN)) / (FZM - FZN);
  k.S(K.PLAIN, '#7C8C86');
  for (const x of [-176, -172, -168, -164]) k.box(x - 0.8, -68.6, x + 0.8, -67.2, slopeY(-68.6) - 0.1, slopeY(-67.2) + 0.4);

  // ---------------------------------------------------------------- DramaTech vertical banner (east wall, by the NE corner)
  {
    const z0 = -80.4, z1 = z0 + 0.7, x = -153.6 + 0.3, yb = H(-152, -80) + 3.0, yt = yb + 3.4;
    k.S(K.SIGN, '#1F2326', { p1: 1, p2: 1, b: [...ROW(2), yb, yt] });
    k.face([[x, yb, z1], [x, yb, z0], [x, yt, z0], [x, yt, z1]], [1, 0, 0], [0, 1, 1, 0]);
  }

  // ---------------------------------------------------------------- forecourt (ground mesh)
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const treeless = (r) => ctx.treeless.push(F(r));
  g.S(K.PAVE, '#DEDAD3');
  const walk = rect(-205, -1.6, -156, 4.8);
  g.drape(walk, 0.08); treeless(rect(-205, -2.6, -156, 4.8));
  const entry = rect(-176.6, PZ, -170.4, -1.6);
  g.drape(entry, 0.08); treeless(entry);
  g.S(K.BPAVE, '#9C5B45');
  const plz = rect(-183.8, 4.8, -167.2, 15.4);
  g.drape(plz, 0.085); treeless(plz);
  g.drape(rect(-167.2, 5.4, -158.5, 9.4), 0.085); treeless(rect(-167.2, 5.4, -158.5, 9.4));   // red paver walk east
  g.S(K.PAVE, '#DCD8D0');
  g.drape(rect(-183.0, 4.8, -168.0, 14.6), 0.115);
  g.S(K.STRAW, '#B29174');
  g.drape(rect(-193.0, PZ - 0.3, -176.6, -1.6), 0.02);
  g.drape(rect(-170.4, PZ - 0.2, -154.6, -1.6), 0.02);
  // boxwood hedges in both beds (~1.1 m), three clumps each
  g.S(K.PLAIN, '#4E6B3C');
  for (const [x0, x1] of [[-190.5, -180.0], [-167.5, -158.5]]) {
    for (let i = 0; i < 3; i++) {
      const a = x0 + ((x1 - x0) * i) / 3, b = x0 + ((x1 - x0) * (i + 1)) / 3, yc = H((a + b) / 2, -7.9);
      g.box(a + 0.05, -9.0, b - 0.05, -6.8, yc - 0.1, yc + 1.1 + [0.0, 0.15, -0.12][i]);
    }
    C.addBox((x0 + x1) / 2, -7.9, (x1 - x0) / 2, 1.1, 0, { top: H((x0 + x1) / 2, -7.9) + 1.1, bottom: H((x0 + x1) / 2, -7.9) - 1, id: ID + `hedge${x0 | 0}` });
  }
  // black handrails down the entry walk (posts, top and mid rails)
  g.S(K.PLAIN, '#2A2A2A');
  for (const x of [-176.0, -171.0]) {
    for (const z of [-11.5, -9.0, -6.5, -4.0]) g.box(x - 0.03, z - 0.03, x + 0.03, z + 0.03, H(x, z) - 0.1, H(x, z) + 0.9);
    for (const dy of [0.9, 0.45]) g.beam([x, H(x, -11.5) + dy, -11.5], [x, H(x, -4.0) + dy, -4.0], 0.05, 0.05);
  }
  // granite seat walls along the north edge of the walk, the Griffin seat wall at the plaza's west end
  // seat wall in ~2.5 m blocks, each 0.45 m above its own ground (the walk slopes)
  const seat = (x0, z0, x1, z1, h = 0.45) => {
    const n = Math.max(1, Math.round((x1 - x0) / 2.5)), zc = (z0 + z1) / 2;
    let top = 0;
    for (let i = 0; i < n; i++) {
      const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, yg = H((a + b) / 2, zc + 0.8);
      top = yg + h;
      g.S(K.PLAIN, i % 2 ? '#CFCCC6' : GRANITE);
      g.box(a + 0.01, z0, b - 0.01, z1, yg - 0.4, top);
      C.addBox((a + b) / 2, zc, (b - a) / 2, (z1 - z0) / 2, 0, { top, bottom: yg - 1, id: ID + `seat${x0 | 0}_${i}`, walkable: false });
    }
    return top;
  };
  seat(-193.5, -2.3, -178.0, -1.6);
  seat(-169.0, -2.3, -162.0, -1.6);
  seat(-160.0, -2.3, -154.0, -1.6);
  const gs = seat(-191.5, 13.9, -185.5, 14.7, 0.45);
  // George C. Griffin, seated bronze facing the plaza
  {
    const x = -188.6, z = 14.3, y = gs;
    g.S(K.PLAIN, '#6E5238');
    g.box(x - 0.24, z - 0.15, x + 0.24, z + 0.12, y, y + 0.62);           // torso
    g.box(x - 0.11, z - 0.11, x + 0.11, z + 0.12, y + 0.62, y + 0.9);     // head
    g.box(x - 0.23, z + 0.12, x + 0.23, z + 0.55, y, y + 0.18);           // thighs
    g.box(x - 0.22, z + 0.48, x + 0.22, z + 0.62, y - gs + H(x, z + 0.6) - 0.05, y + 0.12);   // shins
    g.box(x - 0.34, z - 0.1, x - 0.22, z + 0.3, y + 0.2, y + 0.55);       // arms
    g.box(x + 0.22, z - 0.1, x + 0.34, z + 0.3, y + 0.2, y + 0.55);
  }
  // black lanterns
  for (const [x, z] of [[-185.5, -3.0], [-165.0, -3.0], [-195.0, 5.6], [-160.0, 5.6], [-183.5, 15.9]]) {
    const y = H(x, z);
    g.S(K.PLAIN, '#1E1E1E');
    g.box(x - 0.07, z - 0.07, x + 0.07, z + 0.07, y - 0.2, y + 3.4);
    g.box(x - 0.16, z - 0.16, x + 0.16, z + 0.16, y, y + 0.5);
    g.box(x - 0.24, z - 0.24, x + 0.24, z + 0.24, y + 4.05, y + 4.18);
    g.S(K.LAMP, '#E9E2CF');
    g.box(x - 0.18, z - 0.18, x + 0.18, z + 0.18, y + 3.4, y + 4.05);
    C.addCircle(x, z, 0.15, { top: y + 4.2, bottom: y - 1, id: ID + `lamp${x | 0}${z | 0}`, walkable: false }, 6);
  }

  // ---------------------------------------------------------------- material, meshes
  const sign = signTexture(THREE);
  const mat = look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aA; attribute vec4 aB; varying vec4 vA; varying vec4 vB;',
    vertexMain: 'vA = aA; vB = aB;',
    fragmentPars: FRAG,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uSign: { value: sign },
      uMortar: { value: look.linV('#CBBFB0') }, uStone: { value: look.linV(STONE) }, uFrame: { value: look.linV('#F2F2F0') },
      uBlue: { value: look.linV('#4A5F96') }, uDkGreen: { value: look.linV('#2F3D37') }, uCope: { value: look.linV('#5F7870') }, uFL: { value: FL },
    },
  });
  const group = new THREE.Group();
  group.name = 'landmark:ferst_center';
  const bm = k.mesh(mat), gm = g.mesh(mat);
  bm.name = 'ferst_center:building'; gm.name = 'ferst_center:forecourt';
  for (const m of [bm, gm]) { m.matrixAutoUpdate = false; group.add(m); }
  ctx.castShadow(bm);

  // ---------------------------------------------------------------- collision (walls block; roofs walkable)
  C.addPolygon(F(pod), { top: LOW, bottom: YB, id: ID + 'podium' });
  C.addPolygon(F(rect(PX0, PZN, PX1, PZ)), { top: PE, bottom: YB, id: ID + 'pavilion' });
  C.addPolygon(F(aud), { top: AUD, bottom: YB, id: ID + 'auditorium' });
  C.addPolygon(F(rect(-187.3, -84.3, -160.5, -70)), { top: NB, bottom: YB, id: ID + 'backhouse' });
  C.addPolygon(F(rect(FX0, FZN, FX1, FZS)), { top: FE, bottom: YB, id: ID + 'flytower' });
  ctx.anchors.ferst = { pos: new THREE.Vector3(PCX, FL, -12.0), name: 'Ferst Center' };
  return group;
}

// ---------------------------------------------------------------------- sign canvas (plain lettering, no logos)
// Rows (top to bottom): the black band over the arch doors, the brushed aluminium wing panel, the DramaTech banner.
function signTexture(THREE) {
  const W = 1024, R = 256, cv = document.createElement('canvas');
  cv.width = W; cv.height = R * 4;
  const c = cv.getContext('2d');
  const font = (px, w = 700) => `${w} ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  const row = (r, bg, fg, lines) => {
    c.fillStyle = bg; c.fillRect(0, r * R, W, R);
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const [text, px, y, sp] of lines) {
      c.font = font(px);
      if ('letterSpacing' in c) c.letterSpacing = `${sp || 0}px`;
      c.fillText(text, W / 2, r * R + y, W - 60);
    }
  };
  row(0, '#1F2326', '#F1F1EE', [['FERST CENTER', 118, 96, 6], ['FOR THE ARTS', 60, 196, 10]]);
  row(1, '#A9B4C2', '#262B33', [['FERST CENTER', 118, 96, 6], ['FOR THE ARTS', 58, 196, 10]]);
  row(2, '#1F2326', '#F1F1EE', [['DramaTech', 170, 132, 0]]);
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------------- shader
const FRAG = /* glsl */ `
varying vec4 vA;
varying vec4 vB;
uniform sampler2D uSign;
uniform vec3 uMortar, uStone, uFrame, uBlue, uDkGreen, uCope;
uniform float uFL;
const vec3 WARM = vec3(1.0, 0.7, 0.42);
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
vec3 brickTex(vec3 base, float u, float y) {
  float ch = 0.0677, bl = 0.203;
  float row = floor(y / ch);
  float uu = u + mod(row, 2.0) * bl * 0.5;
  float h = hash2(vec2(floor(uu / bl), row));
  vec3 c = base * (0.88 + 0.22 * h) * (0.93 + 0.12 * vnoise(vec2(u, y * 2.0) * 0.3));
  float fu = max(fwidth(u), 1e-4), fy = max(fwidth(y), 1e-4);
  float fade = 1.0 - smoothstep(0.008, 0.025, max(fu, fy));
  float m = max(thin(abs(fract(y / ch + 0.5) - 0.5) * ch, 0.005, fy), thin(abs(fract(uu / bl + 0.5) - 0.5) * bl, 0.005, fu));
  return mix(mix(c, uMortar, 0.12), mix(c, uMortar, m * 0.75), fade);
}
// double glass door pair, centred on du, floor at 0 (lv), width w
float doorMask(float du, float lv, float w, float h) { return inside(du, -w * 0.5, w * 0.5, 0.01) * inside(lv, -0.5, h, 0.01); }
`;

const FRAG_MAIN = /* glsl */ `
float id = vA.x + 0.5;
int kd = int(mod(id, 16.0));
float cnt = floor(mod(id, 1024.0) / 16.0);
float u = vA.y, y = vWorld.y;
float aa = max(fwidth(u), 1e-4), ay = max(fwidth(y), 1e-4);
vec3 base = vColor;
vec2 suv = vec2(0.0);
if (kd == ${K.SIGN}) {
  float t = clamp((y - vB.z) / (vB.w - vB.z), 0.0, 1.0);
  suv = vA.z > 0.5 ? vec2(t, mix(vB.x, vB.y, 1.0 - u)) : vec2(u, mix(vB.x, vB.y, t));
} else if (kd == ${K.GLASS}) {
  suv = vec2(u / vB.x, mix(0.75, 1.0, clamp((y - vB.y - 2.25) / 0.85, 0.0, 1.0)));
}
vec3 sg = texture(uSign, suv).rgb;
if (kd == ${K.BRICK} || kd == ${K.DT} || kd == ${K.BLIND}) {
  albedo = brickTex(base, u, y);
  if (kd == ${K.BRICK} && cnt > 0.5) {
    // white-framed 3x3 windows: cnt windows from p1, spacing vB.x, width vB.y, sill vB.z, head vB.w
    float sp = vB.x, w = vB.y;
    float kk = clamp(floor((u - vA.z) / sp + 0.5), 0.0, cnt - 1.0);
    float du = u - (vA.z + kk * sp);
    float win = inside(du, -w * 0.5, w * 0.5, aa) * inside(y, vB.z, vB.w, ay);
    float lu = du / w + 0.5, lv = (y - vB.z) / (vB.w - vB.z);
    float glass = inside(du, -w * 0.5 + 0.07, w * 0.5 - 0.07, aa) * inside(y, vB.z + 0.07, vB.w - 0.07, ay);
    float mull = max(thin(abs(fract(lu * 3.0 + 0.5) - 0.5) * w / 3.0, 0.025, aa), thin(abs(fract(lv * 3.0 + 0.5) - 0.5) * (vB.w - vB.z) / 3.0, 0.025, ay));
    glass *= 1.0 - mull;
    vec3 gc = vec3(0.05, 0.06, 0.07) * (0.8 + 0.6 * lv) + uHorizon * (0.06 + 0.14 * lv);
    albedo = mix(albedo, mix(uFrame, gc, glass), win);
    albedo = mix(albedo, uStone, inside(y, vB.z - 0.12, vB.z, ay) * inside(du, -w * 0.5 - 0.08, w * 0.5 + 0.08, aa));   // stone sill
    float lit = 0.55 + 0.45 * hash2(vec2(kk, floor(u / 40.0) + 3.0));
    emissive += WARM * glass * lit * (0.03 + 0.5 * uNight);
  }
  if (kd == ${K.DT}) {
    // door 1 (vB.x, floor vB.y): DramaTech's dark-framed double door with the medallion, boxes and marquees
    // (vB.w = 1), else a blue-framed double door; door 2 (vB.z): the blue-framed lobby double door at uFL
    float d1 = u - vB.x, l1 = y - vB.y, d2 = u - vB.z, l2 = y - uFL;
    float m1 = doorMask(d1, l1, 1.9, 2.3), m2 = doorMask(d2, l2, 1.9, 2.3);
    float fr1 = 1.0 - inside(abs(d1), -1.0, 0.85, aa) * inside(l1, 0.0, 2.2, ay) * thin(abs(d1) - 0.42, 0.36, aa);
    float fr2 = 1.0 - inside(abs(d2), -1.0, 0.85, aa) * inside(l2, 0.0, 2.2, ay) * thin(abs(d2) - 0.42, 0.36, aa);
    vec3 gl = vec3(0.04, 0.045, 0.05) + uHorizon * 0.08;
    vec3 f1 = vB.w > 0.5 ? uDkGreen : uBlue;
    albedo = mix(albedo, mix(gl, f1, fr1), m1);
    albedo = mix(albedo, mix(gl, uBlue, fr2), m2);
    albedo = mix(albedo, uFrame * 0.9, max(inside(l1, 2.3, 2.38, ay) * inside(abs(d1), -1.0, 1.0, aa) * step(0.5, vB.w), 0.0));
    emissive += WARM * ((1.0 - fr1) * m1 + (1.0 - fr2) * m2) * (0.02 + 0.6 * uNight);
    if (vB.w > 0.5) {
      // medallion (stained glass rose) over the door
      float r = length(vec2(d1, l1 - 4.7));
      float med = 1.0 - smoothstep(0.78, 0.78 + aa, r);
      vec3 rose = mix(vec3(0.16, 0.17, 0.17), vec3(0.18, 0.42, 0.42), step(0.5, fract(r * 3.0 + 0.2)) * step(r, 0.62));
      rose = mix(rose, vec3(0.75, 0.72, 0.62), 1.0 - smoothstep(0.12, 0.14, r));
      albedo = mix(albedo, rose, med);
      // two framed stained-glass display boxes either side
      float bx = inside(abs(d1), 1.45, 2.35, aa) * inside(l1, 3.6, 4.85, ay);
      float bin = inside(abs(d1), 1.53, 2.27, aa) * inside(l1, 3.68, 4.77, ay);
      vec3 sgc = mix(vec3(0.62, 0.38, 0.18), vec3(0.3, 0.5, 0.55), step(abs(abs(d1) - 1.9), 0.1));
      albedo = mix(albedo, mix(vec3(0.22, 0.22, 0.2), sgc, bin), bx);
      // marquee light boxes either side, lower
      float mq = inside(abs(d1), 3.0, 4.7, aa) * inside(l1, 2.4, 3.4, ay);
      float mqi = inside(abs(d1), 3.07, 4.63, aa) * inside(l1, 2.47, 3.33, ay);
      float txt = thin(abs(fract((l1 - 2.47) / 0.21) - 0.5) * 0.21, 0.025, ay) * step(0.35, vnoise(vec2(u * 9.0, floor((l1 - 2.47) / 0.21) * 7.0)));
      albedo = mix(albedo, mix(vec3(0.25), mix(vec3(0.86, 0.85, 0.8), vec3(0.15), txt), mqi), mq);
      emissive += vec3(1.0, 0.95, 0.85) * mqi * (1.0 - txt) * 0.9 * uNight;
      emissive += vec3(0.3, 0.6, 0.6) * med * step(0.5, fract(r * 3.0 + 0.2)) * 0.5 * uNight;
    }
  }
  if (kd == ${K.BLIND}) {
    // tall blind arch: centre vB.x, half width vB.y, springing vB.z, foot vB.w; a recessed panel and a brick ring
    float dx = u - vB.x, dy = y - vB.z;
    float d = dy < 0.0 ? abs(dx) - vB.y : length(vec2(dx, dy)) - vB.y;
    float inA = (1.0 - smoothstep(-aa, aa, d)) * inside(y, vB.w, 999.0, ay);
    albedo *= 1.0 - 0.13 * inA;
    albedo = mix(albedo, albedo * 0.78, thin(abs(d + 0.1), 0.1, aa) * inside(y, vB.w, 999.0, ay));
  }
  if (kd == ${K.BRICK} && cnt < 0.5 && vB.w > 0.5) {
    // rowlock ring round the pavilion arch: centre u vB.x, radius vB.y, springing vB.z
    float dx = u - vB.x, dy = y - vB.z;
    float d = dy < 0.0 ? abs(dx) - vB.y : length(vec2(dx, dy)) - vB.y;
    float ring = inside(d, 0.0, 0.42, aa) * step(uFL, y);
    albedo = mix(albedo, albedo * 0.9, ring);
    albedo = mix(albedo, uMortar, ring * thin(abs(d - 0.21), 0.012, aa) * 0.6);
  }
  if (vA.w != 0.0) {   // coping: stone (p2 > 0) or thin green-grey metal (p2 < 0)
    float cw = abs(vA.w); bool dk = vA.w < 0.0;
    vec3 cc = dk ? uCope : uStone * (0.94 + 0.08 * vnoise(vec2(u, y) * 0.8));
    albedo = mix(albedo, cc, inside(y, cw - (dk ? 0.2 : 0.34), cw + 1.0, ay));
  }
  albedo = mix(albedo, albedo * 0.85, 1.0 - smoothstep(0.0, 0.5, y - uFL + 2.6));   // a little grime at the foot
} else if (kd == ${K.GLASS}) {
  // the arch: four blue-framed door leaves, the black sign band, white mullions in a ~0.65 m grid above
  float lv = y - vB.y, w = vB.x;
  float doors = 1.0 - step(2.25, lv);
  float band = inside(lv, 2.25, 3.1, ay);
  float lw = w / 4.0, fu = fract(u / lw);
  float dfr = 1.0 - inside(fu * lw, 0.09, lw - 0.09, aa) * inside(lv, 0.1, 2.12, ay);
  vec3 gl = vec3(0.045, 0.05, 0.06) * (0.9 + 0.5 * clamp((lv - 3.1) / 3.8, 0.0, 1.0)) + uHorizon * (0.04 + 0.08 * clamp((lv - 3.1) / 3.8, 0.0, 1.0)) * (0.7 + 0.6 * vnoise(vec2(u, lv) * 0.8));
  float mull = max(thin(abs(fract(u / (w / 6.0) + 0.5) - 0.5) * (w / 6.0), 0.035, aa), thin(abs(fract((lv - 3.1) / 0.62 + 0.5) - 0.5) * 0.62, 0.035, ay));
  mull = max(mull, thin(abs(lv - 3.13), 0.04, ay));
  vec3 up = mix(gl, uFrame, mull);
  vec3 dn = mix(gl, uBlue, dfr);
  vec3 bandC = pow(sg, vec3(2.2));
  albedo = doors > 0.5 ? dn : (band > 0.5 ? bandC : up);
  float glassA = doors > 0.5 ? 1.0 - dfr : (band > 0.5 ? 0.0 : 1.0 - mull);
  emissive += WARM * glassA * (0.04 + 0.42 * uNight);
  emissive += vec3(1.0, 0.98, 0.94) * band * step(0.6, sg.r) * 0.9 * uNight;
} else if (kd == ${K.SIGN}) {
  albedo = pow(sg, vec3(2.2));
  emissive += vec3(1.0, 0.98, 0.94) * vA.w * step(0.6, sg.r) * 0.7 * uNight;
} else if (kd == ${K.BANNER}) {
  // event banners in black frames: abstract posters (no real artwork), lightly uplit at night
  float bw = vB.x, lv = (y - vB.y) / (vB.z - vB.y);
  float inner = inside(u, 0.07, bw - 0.07, aa) * inside(y, vB.y + 0.07, vB.z - 0.07, ay);
  vec3 c0 = vA.z > 0.5 ? vec3(0.03, 0.05, 0.16) : vec3(0.18, 0.5, 0.38);
  vec3 c1 = vA.z > 0.5 ? vec3(0.1, 0.22, 0.55) : vec3(0.55, 0.78, 0.6);
  vec3 p = mix(c0, c1, smoothstep(0.2, 0.9, lv + 0.2 * vnoise(vec2(u, lv) * 3.0)));
  float title = inside(lv, 0.76, 0.9, 0.005) * step(0.5, fract(lv * 22.0)) * inside(u, 0.2, bw - 0.2 - 0.4 * step(0.82, lv), aa);
  float fig = 1.0 - smoothstep(0.18, 0.22, length(vec2((u - bw * 0.5) * 1.6, lv - 0.45)));
  p = mix(p, vA.z > 0.5 ? vec3(0.9, 0.75, 0.3) : vec3(0.08, 0.1, 0.12), max(title, fig * 0.8));
  albedo = mix(base, p, inner);
  emissive += p * inner * 0.25 * uNight;
} else if (kd == ${K.METAL}) {
  float cc = vA.z > 0.5 ? vWorld.z : vWorld.x;
  float seam = thin(abs(fract(cc / 0.5 + 0.5) - 0.5) * 0.5, 0.02, max(fwidth(cc), 1e-4));
  albedo = base * (0.92 + 0.12 * vnoise(vWorld.xz * 0.15)) * (1.0 + 0.18 * seam);
} else if (kd == ${K.ROOF}) {
  albedo = base * (0.84 + 0.26 * fbm3(vWorld.xz * 0.25));
} else if (kd == ${K.PAVE}) {
  float fx = max(fwidth(vWorld.x), 1e-4), fz = max(fwidth(vWorld.z), 1e-4);
  float j = max(thin(abs(fract(vWorld.x / 1.5 + 0.5) - 0.5) * 1.5, 0.01, fx), thin(abs(fract(vWorld.z / 1.5 + 0.5) - 0.5) * 1.5, 0.01, fz));
  albedo = base * (0.92 + 0.12 * fbm3(vWorld.xz * 0.5)) * (1.0 - 0.18 * j);
} else if (kd == ${K.BPAVE}) {
  float row = floor(vWorld.z / 0.1);
  float h = hash2(vec2(floor((vWorld.x + mod(row, 2.0) * 0.1) / 0.2), row));
  albedo = base * (0.85 + 0.25 * h);
} else if (kd == ${K.STRAW}) {
  albedo = base * (0.7 + 0.5 * fbm3(vWorld.xz * 1.4));
} else if (kd == ${K.LAMP}) {
  albedo = base;
  emissive += vec3(1.0, 0.8, 0.52) * (0.05 + 2.2 * uNight);
} else {
  albedo = base * (0.93 + 0.12 * vnoise(vWorld.xz * 0.9 + vWorld.y * 0.7));
}
`;
