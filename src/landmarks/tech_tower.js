// Tech Tower: the Lettie Pate Whitehead Evans Administration Building (Bruce & Morgan, 1888). See research/tech_tower.md.
// A red brick Romanesque block on the crest of the Hill under grey hipped roofs, gables, a round corner turret and tall
// chimneys; the square tower with its four TECH signs, dormer gables, white-capped turrets and a pale copper spire; the
// double-arched portico, the porch steps and the long granite stair down the lawn with its lantern posts; Sideways'
// grave west of the building. One merged mesh and one material (windows, brick courses, shingles, fish-scale copper and
// the night glow are painted in the shader from a per-vertex kind), plus the east-facing T as its own mesh so it can be
// stolen. Heights are measured from Y0, the ground in front of the porch steps (research: +-1 m).

export const meta = {
  key: 'tech_tower',
  name: 'Tech Tower',
  osmIds: ['w42706709'],
  anchor: [243.55, 253.9],
  facts: [
    'Built 1887-88 by Bruce & Morgan as the Academic Building',
    'TECH signs since 1918, neon since about 1949',
    'Tradition says the east-facing T is the one to steal',
    '145 ft from the ground floor to the gilded finial',
  ],
};

const PLAIN = 0, WALL = 1, BRICK = 2, ROOF = 3, SPIRE = 4;
const KC = [PLAIN, 0.03, 1, 0.5];   // white caps up in the spire floodlights: glow their own colour at night
const KT = [PLAIN, 0.03, 0, 0], KS = [PLAIN, 0.05, 0, 0], KG = [PLAIN, 0.08, 0, 0], KD = [PLAIN, 0.03, 0, 0], KB = [BRICK, 0, 0, 0], KR = [ROOF, 0, 0, 0];
// Tower shaft (OSM part w28951319, squared up) and its centre; the stair, porch and portico share its axis.
const TX0 = 239.6, TX1 = 247.5, TZ0 = 249.95, TZ1 = 257.85, TCX = 243.55, TCZ = 253.9, TH = 3.95;
const SLOT = [-2.5, -0.83, 0.83, 2.5];                  // letter centres along a face, reading left to right
const FACES = [[0, 1], [1, 0], [0, -1], [-1, 0]];       // outward normals (x, z): south, east, north, west
// Letters: x = reading direction, y up, metres. Boxes [x0, x1, y0, y1]; a heavy slab serif, 1.5 m tall (c16).
const LET = {
  T: [[-0.725, 0.725, 0.45, 0.75], [-0.725, -0.58, 0.22, 0.45], [0.58, 0.725, 0.22, 0.45], [-0.21, 0.21, -0.6, 0.45], [-0.45, 0.45, -0.75, -0.6]],
  E: [[-0.55, -0.13, -0.45, 0.45], [-0.725, 0.62, 0.45, 0.75], [-0.725, 0.68, -0.75, -0.45], [-0.13, 0.35, -0.13, 0.13], [0.47, 0.62, 0.2, 0.45], [0.53, 0.68, -0.45, -0.2], [0.22, 0.35, -0.25, 0.25]],
  C: [[0.45, 0.62, 0.2, 0.6], [0.45, 0.62, -0.6, -0.2]],
  H: [[-0.6, -0.18, -0.6, 0.6], [0.18, 0.6, -0.6, 0.6], [-0.18, 0.18, -0.13, 0.13], [-0.725, -0.05, 0.6, 0.75], [-0.725, -0.05, -0.75, -0.6], [0.05, 0.725, 0.6, 0.75], [0.05, 0.725, -0.75, -0.6]],
};

export async function build(ctx) {
  const { THREE } = ctx;
  const osm = ctx.world.buildings.find((b) => b.id === 'w42706709');
  if (!osm) return null;
  const hAt = ctx.heightAt, C = (h) => ctx.look.lin(h), col = ctx.collide;
  const Y0 = hAt(TCX, 264.4), yLow = osm.y0 - 1.5;
  const EM = Y0 + 19.8, EC = Y0 + 12.5, EW = Y0 + 15.6, DK = Y0 + 24.5, YP = Y0 + 1.5, YC = Y0 + 29.2, YT = Y0 + 30.0;
  const c = {
    brick: C('#B26048'), trim: C('#ECE9DF'), stone: C('#D8C7AC'), granite: C('#B3AFA4'), roof: C('#6A6C67'), deck: C('#55575A'),
    copper: C('#9DC3C6'), gold: C('#D9B450'), face: C('#F1EFE8'), side: C('#E0B526'), dark: C('#232527'), lamp: C('#EFE8D6'),
    tread: C('#C2C3BB'), riser: C('#A3A59D'), cheek: C('#B7B8B0'), cap: C('#CFD0C9'), marble: C('#D9A08C'), ceil: C('#E6E1D6'),
    navy: C(ctx.look.GT.navy), gtGold: C(ctx.look.GT.gold), gravel: C('#7E8791'), edge: C('#313334'), stoneG: C('#C6C3BB'),
    slab: C('#A9A69E'), penny: C('#B8774A'),
  };
  const B = builder();

  // ---------------------------------------------------------------- walls from the OSM outline
  const R = [];
  for (let i = 0; i < osm.ring.length; i += 2) R.push([osm.ring[i], osm.ring[i + 1]]);
  let ar = 0;
  for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length]; ar += p[0] * q[1] - q[0] * p[1]; }
  if (ar < 0) R.reverse();
  // Split the chapel's east wall where the main block starts, and the west wing's west wall where its low north end stops.
  for (const [test, zc] of [[(x) => x > 245, 231.45], [(x) => x < 229, 238.5]]) {
    for (let i = 0; i < R.length; i++) {
      const p = R[i], q = R[(i + 1) % R.length];
      if (test(p[0]) && (p[1] - zc) * (q[1] - zc) < 0 && Math.abs(q[0] - p[0]) < 1) {
        R.splice(i + 1, 0, [p[0] + ((q[0] - p[0]) * (zc - p[1])) / (q[1] - p[1]), zc]);
        break;
      }
    }
  }
  const nR = R.length, NRM = [];
  for (let i = 0; i < nR; i++) {
    const p = R[i], q = R[(i + 1) % nR], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    NRM.push([(q[1] - p[1]) / l, (p[0] - q[0]) / l]);
  }
  const OFF = R.map((p, i) => {   // cornice line 0.5 m out, mitred
    const a = NRM[(i + nR - 1) % nR], b = NRM[i], k = 0.5 / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k];
  });
  R.forEach((p, i) => { if (p[0] < 229 && p[1] === 238.5) OFF[i][1] = 238.0; });   // mitre the upper west cornice to the step's
  const cornice = (p, q, o, o2, E, nx, nz) => {
    B.face([[o[0], E - 0.45, o[1]], [o2[0], E - 0.45, o2[1]], [o2[0], E, o2[1]], [o[0], E, o[1]]], [nx, 0, nz], c.trim, KT);
    B.face([[p[0], E - 0.45, p[1]], [q[0], E - 0.45, q[1]], [o2[0], E - 0.45, o2[1]], [o[0], E - 0.45, o[1]]], [0, -1, 0], c.trim, KT);
  };
  for (let i = 0; i < nR; i++) {
    const p = R[i], q = R[(i + 1) % nR], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
    if (mx > 239.8 && mx < 247 && mz > 257.55 && mz < 259.4) continue;   // portico front: built below
    const chapel = mz < 231.2 && Math.max(p[1], q[1]) < 232, E = chapel ? EC : mx < 236.6 && mz < 238.6 ? EW : EM;
    B.wall(p[0], p[1], q[0], q[1], yLow, E, c.brick, [WALL, 0, Math.hypot(q[0] - p[0], q[1] - p[1]), chapel ? 1 : NRM[i][1] > 0.7 ? 0 : 4]);
    cornice(p, q, OFF[i], OFF[(i + 1) % nR], E, NRM[i][0], NRM[i][1]);
  }
  // North wall of the main block above the chapel roof.
  B.wall(236.35, 231.5, 250.92, 231.45, EC - 0.6, EM, c.brick, [WALL, 0, 14.57, 4]);
  cornice([236.35, 231.5], [250.92, 231.45], [235.85, 231.0], [251.42, 230.95], EM, 0, -1);

  // ---------------------------------------------------------------- roofs, gables, turret, chimneys
  hip(B, 228, 251.8, 238.5, 257.6, EM, 0.9, DK, 0.5, c);       // main block, behind the west wing's low north end
  hip(B, 236.4, 251.8, 231.4, 257.6, EM, 0.9, DK, 0.5, c);
  hip(B, 251.8, 263.5, 233.7, 250.4, EM, 0.9, Y0 + 24.3, 0.5, c);
  hip(B, 252.0, 260.85, 244.0, 256.85, EM, 0.9, Y0 + 24.25, 0.5, c);
  hip(B, 236.3, 251.0, 221.9, 231.45, EC, 0.51, EC + 3.1, 0.4, c);
  pyramid(B, [[263.35, 243.5], [264.4, 243.5], [266.4, 245.6], [266.4, 248.4], [264.3, 250.4], [263.35, 250.4]], EM, [264.6, EM + 2.4, 246.95], c.roof);
  pyramid(B, [[239.5, 221.9], [239.5, 220.1], [241.3, 218.4], [246.1, 218.4], [247.8, 220.2], [247.8, 221.9]], EC, [243.65, EC + 2.2, 221.2], c.roof);
  gable(B, 'W', 226.0, 245.2, 256.7, 236.0, EM, Y0 + 25.95, 0.4, 0.3, c, 3);     // big steep west gable
  const dW = ((Y0 + 25.95 - DK) * 6.15) / (Y0 + 25.95 - EM);   // its ridge stands over the main deck: close its inner end
  B.face([[236.0, DK, 250.95 - dW], [236.0, DK, 250.95 + dW], [236.0, Y0 + 25.95, 250.95]], [1, 0, 0], c.brick, KB);
  gable(B, 'S', 257.45, 228.0, 232.5, 251.5, EM, Y0 + 23.6, 0.3, 0.3, c, 3);     // front window bay
  gable(B, 'S', 256.87, 254.0, 260.0, 251.5, EM, Y0 + 23.1, 0.3, 0.25, c, 6);    // east pavilion pediment
  // West wing's north end (c22, c01): three storeys under a cornice at the 4th-floor sill and a ~54 deg gable with three
  // small windows. Its ridge dies into the main roof's north slope; brick steps up to the main eave behind and beside it.
  const AN = Y0 + 22.0, pN = (AN - EW) / 4.6, yN = EM + 0.45;
  gable(B, 'N', 231.4, 228.0, 236.4, 238.5, EW, AN, 0.4, 0.3, c, 7);
  for (const s of [-1, 1]) B.face([[232.2 + (s * (AN - yN)) / pN, yN, 238.5], [232.2, AN, 238.5], [232.2, AN, 238.0 + (AN - EM) / 0.9]], [s, 1, 0], c.roof, KR);
  B.wall(228.0, 238.5, 236.4, 238.5, EW, EM, c.brick, KB);
  B.wall(236.4, 238.5, 236.4, 231.45, EW, EM, c.brick, KB);
  cornice([228.0, 238.5], [236.4, 238.5], [227.5, 238.0], [235.9, 238.0], EM, 0, -1);
  cornice([236.4, 238.5], [236.4, 231.45], [235.9, 238.0], [235.85, 231.0], EM, -1, 0);
  // Round turret with a white conical cap at the bay's west corner.
  B.cyl(227.75, 256.95, 0.9, yLow, EM + 1.0, 12, c.brick, KB);
  B.cyl(227.75, 256.95, 1.02, EM + 0.6, EM + 1.15, 12, c.trim, KT, true);
  B.cone(227.75, 256.95, 1.08, EM + 1.15, Y0 + 25.6, 12, c.trim, KT);
  B.cyl(227.75, 256.95, 0.04, Y0 + 25.4, Y0 + 26.4, 4, c.dark, KD);
  // Tall corbelled chimneys (none over the west wing's low north end: c01 and c22 show none there).
  for (const [x, z, top] of [[237.6, 233.6, Y0 + 27.6], [257.8, 236.4, Y0 + 25.6]]) {
    B.box(x - 0.45, x + 0.45, EW, top - 0.5, z - 0.7, z + 0.7, c.brick, KB, false);
    B.box(x - 0.6, x + 0.6, top - 0.5, top, z - 0.85, z + 0.85, c.brick, KB, true, true);
    B.face([[x - 0.35, top + 0.01, z - 0.6], [x + 0.35, top + 0.01, z - 0.6], [x + 0.35, top + 0.01, z + 0.6], [x - 0.35, top + 0.01, z + 0.6]], [0, 1, 0], c.dark, KD);
  }

  // ---------------------------------------------------------------- tower
  B.wall(TX0, TZ1, TX1, TZ1, yLow, YC, c.brick, [WALL, 0, 7.9, 2], [0, 0, 1]);
  B.wall(TX1, TZ0, TX0, TZ0, yLow, YC, c.brick, [WALL, 0, 7.9, 2], [0, 0, -1]);
  B.wall(TX0, TZ0, TX0, TZ1, yLow, YC, c.brick, [WALL, 0, 7.9, 2], [-1, 0, 0]);
  B.wall(TX1, TZ1, TX1, TZ0, yLow, YC, c.brick, [WALL, 0, 7.9, 2], [1, 0, 0]);
  for (const [px, pz] of [[TX0, TZ0], [TX1, TZ0], [TX0, TZ1], [TX1, TZ1]]) {   // corner piers, proud 0.18 m
    const sx = px < TCX ? 1 : -1, sz = pz < TCZ ? 1 : -1, ax = px - 0.18 * sx, bx = px + 0.9 * sx, az = pz - 0.18 * sz, bz = pz + 0.9 * sz;
    B.box(Math.min(ax, bx), Math.max(ax, bx), yLow, Y0 + 28.55, Math.min(az, bz), Math.max(az, bz), c.brick, KB, false);
  }
  B.box(TX0 - 0.35, TX1 + 0.35, YC, YC + 0.4, TZ0 - 0.35, TZ1 + 0.35, c.trim, KT, false, true);
  B.box(TX0 - 0.65, TX1 + 0.65, YC + 0.4, YT, TZ0 - 0.65, TZ1 + 0.65, c.trim, KT, true, true);
  // Spire apex 11.5 m over the cornice (face pitch ~72 deg): c10 and n01 put cornice-to-apex at ~1.5x the cornice width.
  const YA = Y0 + 41.5, dS = (y) => (3.8 * (YA - y)) / (YA - YT);   // spire face distance from the tower centre at height y
  for (const [nx, nz] of FACES) {
    const rx = nz, rz = -nx;   // reading direction for someone facing this side
    const W = (lat, y, d) => [TCX + nx * d + rx * lat, y, TCZ + nz * d + rz * lat];
    B.face([W(-3.8, YT, 3.8), W(3.8, YT, 3.8), [TCX, YA, TCZ]], [nx, 0.33, nz], c.copper, [SPIRE, 0, 0, 0], [-3.8, 3.8, 0]);
    // Dormer gable with a big arched window, copper roof back to the spire, white raking trim. Measured on n01 (a level
    // telephoto), c16, c09 and c06: 2.8 m of brick between round turrets at +-1.7 m (0.55 of the word span; the research's
    // 4.3 m is the width over the turret caps), eaves 2.75 m and the trim apex 4.25 m over the ledge, rakes ~46 deg.
    const yS = YT + 2.75, yA = YT + 4.1, dw = 1.4;
    B.face([W(-dw, YT, 3.85), W(dw, YT, 3.85), W(dw, yS, 3.85), W(0, yA, 3.85), W(-dw, yS, 3.85)], [nx, 0, nz], c.brick, [WALL, 0, 2 * dw, 5], [0, 2 * dw, 2 * dw, dw, 0]);
    for (const s of [-1, 1]) {
      B.face([W(dw * s, YT, 3.85), W(dw * s, yS, 3.85), W(dw * s, yS, dS(yS)), W(dw * s, YT, dS(YT))], [rx * s, 0, rz * s], c.brick, KB);
      B.face([W((dw + 0.15) * s, yS - 0.1, 3.95), W(0, yA + 0.15, 3.95), W(0, yA + 0.15, dS(yA + 0.15)), W((dw + 0.15) * s, yS - 0.1, dS(yS - 0.1))], [rx * s, 1, rz * s], c.copper, [SPIRE, 0, 0, 0], [(dw + 0.15) * s, 0, 0, (dw + 0.15) * s]);
      B.face([W((dw + 0.15) * s, yS - 0.1, 3.9), W(0, yA + 0.15, 3.9), W(0, yA - 0.12, 3.9), W((dw + 0.15) * s, yS - 0.37, 3.9)], [nx, 0, nz], c.trim, KT);
      const t = W(1.7 * s, 0, 3.5);   // round turrets at the rake ends: the trim stops on them, ~0.55 m under the caps
      B.cyl(t[0], t[2], 0.3, YT, YT + 3.2, 8, c.brick, KB);
      B.cyl(t[0], t[2], 0.37, YT + 3.2, YT + 3.38, 8, c.trim, KC, true);
      B.cone(t[0], t[2], 0.37, YT + 3.38, YT + 4.05, 8, c.trim, KC);
    }
    // TECH stands 0.4 m clear of the ledge (n01, c16) on a black steel frame: a rail under the letters on two posts.
    for (let i = 0; i < 4; i++) {
      if (nx === 1 && i === 0) continue;   // the east-facing T is its own mesh (below)
      const o = W(SLOT[i], 0, TH + 0.45);
      letter(B, 'TECH'[i], [o[0], Y0 + 31.1, o[2]], [rx, 0, rz], [nx, 0, nz], c);
    }
    const fr = (l0, l1, y0, y1, d0, d1) => {
      const a = W(l0, 0, d0), b = W(l1, 0, d1);
      B.box(Math.min(a[0], b[0]), Math.max(a[0], b[0]), y0, y1, Math.min(a[2], b[2]), Math.max(a[2], b[2]), c.dark, KD, true, true);
    };
    fr(-3.2, 3.2, Y0 + 30.3, Y0 + 30.4, TH + 0.4, TH + 0.5);
    for (const s of [-1, 1]) fr(2.5 * s - 0.04, 2.5 * s + 0.04, YT, Y0 + 30.3, TH + 0.41, TH + 0.49);
  }
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {   // corner pinnacles
    B.cyl(TCX + 3.62 * sx, TCZ + 3.62 * sz, 0.28, YT, YT + 1.4, 8, c.brick, KB);
    B.cone(TCX + 3.62 * sx, TCZ + 3.62 * sz, 0.34, YT + 1.4, YT + 2.4, 8, c.trim, KC);
  }
  const KF = [PLAIN, 0.06, 0, 0];   // gilded finial
  B.cyl(TCX, TCZ, 0.06, YA - 0.4, YA + 1.8, 6, c.gold, KF);
  for (const [r, y, h] of [[0.22, 41.95, 0.3], [0.13, 42.75, 0.17]]) {
    B.cone(TCX, TCZ, r, Y0 + y, Y0 + y + h, 8, c.gold, KF);
    B.cone(TCX, TCZ, r, Y0 + y, Y0 + y - h, 8, c.gold, KF);
  }

  // ---------------------------------------------------------------- portico, porch and porch steps
  const PX0 = 240.3, PX1 = 246.8, PZB = 259.2, PZF = 259.6, YS = Y0 + 4.2, YF = Y0 + 6.0;
  B.box(239.3, 247.8, yLow, YP, TZ1, 261.7, c.granite, KG);
  B.box(PX0, 241.1, YP, YF, TZ1, PZF, c.brick, KB, false);
  B.box(246.0, PX1, YP, YF, TZ1, PZF, c.brick, KB, false);
  for (const cx of [242.2, 244.9]) {   // two round arches (r 1.1) on a pink marble column
    for (let i = 0; i < 10; i++) {
      const a0 = Math.PI * (1 - i / 10), a1 = Math.PI * (1 - (i + 1) / 10);
      const p = [cx + Math.cos(a0) * 1.1, YS + Math.sin(a0) * 1.1], q = [cx + Math.cos(a1) * 1.1, YS + Math.sin(a1) * 1.1];
      B.face([[p[0], p[1], PZF], [q[0], q[1], PZF], [q[0], YF, PZF], [p[0], YF, PZF]], [0, 0, 1], c.brick, KB);
      B.face([[p[0], p[1], PZB], [q[0], q[1], PZB], [q[0], q[1], PZF], [p[0], p[1], PZF]], [cx - (p[0] + q[0]) / 2, YS - (p[1] + q[1]) / 2, 0], c.brick, KB);
    }
  }
  B.face([[243.3, YS, PZF], [243.8, YS, PZF], [243.8, YF, PZF], [243.3, YF, PZF]], [0, 0, 1], c.brick, KB);
  B.box(243.27, 243.83, YP, YP + 0.25, 259.12, 259.68, c.cap, KS);
  B.cyl(243.55, 259.4, 0.2, YP + 0.25, YS - 0.22, 10, c.marble, [PLAIN, 0.1, 0, 0]);
  B.box(243.22, 243.88, YS - 0.22, YS, 259.07, 259.73, c.trim, KT, true, true);
  B.box(PX0 - 0.05, PX1 + 0.05, YF, Y0 + 6.95, TZ1, PZF + 0.05, c.brick, KB, false, true);      // brick frieze
  B.face([[241.0, YF + 0.2, PZF + 0.07], [246.1, YF + 0.2, PZF + 0.07], [246.1, YF + 0.68, PZF + 0.07], [241.0, YF + 0.68, PZF + 0.07]], [0, 0, 1], c.stone, KS);   // name panel
  for (const [x0, x1] of [[PX0 - 0.03, 241.13], [245.97, PX1 + 0.03]]) B.box(x0, x1, YS - 0.28, YS, PZF - 0.5, PZF + 0.03, c.stone, KS, false, false);   // carved imposts
  B.box(PX0 - 0.35, PX1 + 0.35, Y0 + 6.95, Y0 + 7.35, TZ1, PZF + 0.45, c.trim, KT, true, true);  // sheet-metal cornice
  B.face([[241.1, Y0 + 5.6, TZ1], [246.0, Y0 + 5.6, TZ1], [246.0, Y0 + 5.6, PZB], [241.1, Y0 + 5.6, PZB]], [0, -1, 0], c.ceil, [PLAIN, 0, 0, 0.35]);
  const tmax = (x0, x1, z0, z1, ni = 4) => {
    let m = -1e9;
    for (let i = 0; i <= ni; i++) for (let j = 0; j <= 2; j++) m = Math.max(m, hAt(x0 + ((x1 - x0) * i) / ni, z0 + ((z1 - z0) * j) / 2));
    return m;
  };
  const ygA = tmax(242.15, 244.95, 264.2, 264.8) + 0.03;
  flight(B, col, c, TCX, 261.7, 0, 1, 2.8, YP, ygA, 2.5);
  flight(B, col, c, 239.3, 259.85, -1, 0, 1.9, YP, tmax(236.2, 236.8, 258.9, 260.8) + 0.03, 2.5);
  flight(B, col, c, 247.8, 259.85, 1, 0, 1.9, YP, tmax(250.3, 250.9, 258.9, 260.8) + 0.03, 2.5);
  for (const x of [242.3, 244.8]) {   // black rails down the porch steps
    beam(B, [x, YP + 0.92, 261.75], [x, ygA + 0.92, 264.15], 0.05, c.dark, KD);
    for (const [z, y] of [[261.8, YP], [264.05, ygA]]) B.cyl(x, z, 0.025, y - 0.1, y + 0.92, 4, c.dark, KD);
  }
  for (const x of [239.7, 247.4]) lantern(B, x, YP, 261.3, c, true, 3.0);

  // ---------------------------------------------------------------- the long granite stair down the lawn
  // Uniform treads; the risers relax over the convex hillside so every tread clears the ground (steps stay <= ~0.25 m).
  const SX0 = TCX - 2.15, SX1 = TCX + 2.15, CW = 0.4, zs = 269.0, zf = 278.3, NS = 22, sd = (zf - zs) / NS;
  const yL = tmax(SX0 - CW, SX1 + CW, 267.6, zs) + 0.08, yF = tmax(SX0, SX1, zf, zf + 0.6) + 0.02;
  const need = [], ys = [];
  for (let k = 0; k < NS; k++) { need.push(tmax(SX0 - CW, SX1 + CW, zs + k * sd, zs + (k + 1) * sd) + 0.08); ys.push(yL + ((yF - yL) * (k + 1)) / (NS + 1)); }
  for (let it = 0; it < 500; it++) for (let k = 0; k < NS; k++) ys[k] = Math.max(need[k], 0.5 * ((k ? ys[k - 1] : yL) + (k < NS - 1 ? ys[k + 1] : yF)));
  const yAt = (j) => 0.5 * ((j ? ys[j - 1] : yL) + (j < NS ? ys[j] : yF));   // mid-riser height at z = zs + j * sd
  const yB = yF - 1.2;
  // The brick walk across the stair head (z 267-269.4) is the landing: the granite pad stays under its paving (it
  // poked through it), and a riser closes the front of the top tread down to the pad.
  let yPad = yL;
  for (let i = 0; i <= 4; i++) for (const z of [267.6, zs]) yPad = Math.min(yPad, hAt(SX0 - CW + ((SX1 - SX0 + 2 * CW) * i) / 4, z) - 0.02);
  B.box(SX0 - CW, SX1 + CW, yPad - 0.6, yPad, 267.6, zs, c.tread, KG);
  B.face([[SX0, yPad, zs], [SX1, yPad, zs], [SX1, ys[0], zs], [SX0, ys[0], zs]], [0, 0, -1], c.riser, KG);
  for (let k = 0; k < NS; k++) {
    const za = zs + k * sd, zb = za + sd, y = ys[k], yn = (k < NS - 1 ? ys[k + 1] : yF) - 0.3;
    B.face([[SX0, y, za], [SX1, y, za], [SX1, y, zb], [SX0, y, zb]], [0, 1, 0], c.tread, KG);
    B.face([[SX0, yn, zb], [SX1, yn, zb], [SX1, y, zb], [SX0, y, zb]], [0, 0, 1], c.riser, KG);
    // The lawn falls 0.36 m per metre at the foot, so the first step would be taller than the player's 0.33 m snap
    // from where the player stands; a lower collision strip on the front of the bottom tread splits it in two.
    const front = k === NS - 1 ? 0.25 : 0;
    col.addBox(TCX, (za + zb - front) / 2, 2.15, (sd - front) / 2, 0, { top: y, bottom: y - 2, id: 'tech_tower:stair' });
    if (front) col.addBox(TCX, zb - front / 2, 2.15, front / 2, 0, { top: y - 0.1, bottom: y - 2, id: 'tech_tower:stair' });
  }
  // Invisible run-up on the lawn below the bottom tread, 8 rows x 4 columns of 0.1 m, each 0.07 m over the highest ground
  // under it: on the east half the walk's 0.4 m step probe alone cannot climb onto the strip. Rows deeper than 0.1 m or an
  // offset over ~0.1 m fail again at some x.
  for (let r = 0; r < 8; r++) for (let k = 0; k < 4; k++) {
    const z0 = zf + 0.1 * r, xa = SX0 + k * 1.075, h = tmax(xa, xa + 1.075, z0, z0 + 0.1, 6);
    col.addBox(xa + 0.5375, z0 + 0.05, 0.5375, 0.05, 0, { top: h + 0.07, bottom: h - 1.43, id: 'tech_tower:stair' });
  }
  for (const [c0, c1] of [[SX0 - CW, SX0], [SX1, SX1 + CW]]) {   // granite cheek walls
    for (let j = 0; j < NS; j++) {
      const za = zs + j * sd, zb = za + sd, ya = yAt(j) + 0.6, yb = yAt(j + 1) + 0.6;
      B.face([[c0, yB, za], [c0, yB, zb], [c0, yb, zb], [c0, ya, za]], [-1, 0, 0], c.cheek, KG);
      B.face([[c1, yB, za], [c1, yB, zb], [c1, yb, zb], [c1, ya, za]], [1, 0, 0], c.cheek, KG);
      B.face([[c0, ya, za], [c1, ya, za], [c1, yb, zb], [c0, yb, zb]], [0, 1, 0], c.cap, KG);
      col.addBox((c0 + c1) / 2, (za + zb) / 2, CW / 2, sd / 2, 0, { top: Math.max(ya, yb), bottom: yB, id: 'tech_tower:cheek' });
    }
  }
  for (const cx of [SX0 - CW / 2, SX1 + CW / 2]) for (const [pz, j] of [[zs + 0.35, 0], [zf - 0.35, NS]]) {   // pedestals, lanterns
    const top = yAt(j) + 0.95;
    B.box(cx - 0.4, cx + 0.4, yB, top, pz - 0.4, pz + 0.4, c.cheek, KG);
    B.box(cx - 0.47, cx + 0.47, top, top + 0.12, pz - 0.47, pz + 0.47, c.cap, KG, true, true);
    lantern(B, cx, top + 0.12, pz, c, j > 0, j > 0 ? 3.0 : 4.3);
    col.addBox(cx, pz, 0.47, 0.47, 0, { top: top + 0.12, bottom: yB, id: 'tech_tower:pedestal', walkable: false });
  }
  const rail = [];
  for (let j = 0; j <= NS; j++) rail.push([TCX, yAt(j) + 0.9, zs + j * sd]);
  for (let j = 0; j < NS; j++) {
    beam(B, rail[j], rail[j + 1], 0.06, c.dark, KD);
    beam(B, [TCX, rail[j][1] - 0.62, rail[j][2]], [TCX, rail[j + 1][1] - 0.62, rail[j + 1][2]], 0.04, c.dark, KD);
    col.addBox(TCX, zs + (j + 0.5) * sd, 0.05, sd / 2, 0, { top: Math.max(rail[j][1], rail[j + 1][1]), bottom: ys[j], id: 'tech_tower:rail', walkable: false });
  }
  for (let k = 0; k < NS; k += 3) B.cyl(TCX, zs + (k + 0.5) * sd, 0.025, ys[k], (rail[k][1] + rail[k + 1][1]) / 2, 4, c.dark, KD);

  // ---------------------------------------------------------------- Sideways' grave (OSM node, x 221.4 z 231.1)
  const gx = 221.4, gz = 231.1, gh = (287 * Math.PI) / 180;   // the stone faces the brick walk to the WNW
  const fx = Math.sin(gh), fz = -Math.cos(gh), rx = Math.cos(gh), rz = Math.sin(gh);
  const gy = tmax(gx - 1.1, gx + 1.1, gz - 1.1, gz + 1.1) + 0.03;
  const G = (a, b, y) => [gx + rx * a + fx * b, y, gz + rz * a + fz * b];
  const bed = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, p = G(Math.cos(a) * 1.1, Math.sin(a) * 0.8, 0); p[1] = hAt(p[0], p[2]) + 0.03; bed.push(p); }
  B.face(bed, [0, 1, 0], c.gravel, [PLAIN, -0.3, 0, 0]);
  for (let i = 0; i < 12; i++) {
    const p = bed[i], q = bed[(i + 1) % 12];
    B.face([[p[0], p[1] - 0.12, p[2]], [q[0], q[1] - 0.12, q[2]], [q[0], q[1] + 0.025, q[2]], [p[0], p[1] + 0.025, p[2]]], [(p[0] + q[0]) / 2 - gx, 0, (p[2] + q[2]) / 2 - gz], c.edge, KD);
  }
  const obox = (a0, a1, b0, b1, y0, h0, h1, cc) => {   // oriented block; top slopes from h1 (back, b0) to h0 (front, b1)
    B.face([G(a0, b1, y0 + h0), G(a1, b1, y0 + h0), G(a1, b0, y0 + h1), G(a0, b0, y0 + h1)], [fx * 0.3, 1, fz * 0.3], cc, KS);
    B.face([G(a0, b1, y0), G(a1, b1, y0), G(a1, b1, y0 + h0), G(a0, b1, y0 + h0)], [fx, 0, fz], cc, KS);
    B.face([G(a0, b0, y0), G(a1, b0, y0), G(a1, b0, y0 + h1), G(a0, b0, y0 + h1)], [-fx, 0, -fz], cc, KS);
    B.face([G(a0, b0, y0), G(a0, b1, y0), G(a0, b1, y0 + h0), G(a0, b0, y0 + h1)], [-rx, 0, -rz], cc, KS);
    B.face([G(a1, b0, y0), G(a1, b1, y0), G(a1, b1, y0 + h0), G(a1, b0, y0 + h1)], [rx, 0, rz], cc, KS);
  };
  obox(-0.45, 0.45, -0.275, 0.275, gy - 0.05, 0.17, 0.17, c.slab);
  obox(-0.375, 0.375, -0.255, 0.115, gy + 0.12, 0.15, 0.3, c.stoneG);   // slant stone at the back of the base, a ledge in front
  B.face([G(-0.33, 0.25, gy + 0.13), G(0.37, 0.25, gy + 0.13), G(0.37, 0.125, gy + 0.13), G(-0.33, 0.125, gy + 0.13)], [0, 1, 0], c.penny, [PLAIN, -0.45, 0, 0]);   // pennies heaped on the ledge
  for (const [a, b] of [[-0.2, 0.05], [0.04, -0.06], [0.19, 0.03], [-0.06, -0.15], [0.27, -0.1], [-0.29, -0.08], [0.11, 0.06]]) {   // pennies on the slant face
    const y = gy + 0.12 + 0.15 + ((0.115 - b) / 0.37) * 0.15 + 0.006;
    B.face([G(a - 0.02, b + 0.02, y - 0.0075), G(a + 0.02, b + 0.02, y - 0.0075), G(a + 0.02, b - 0.02, y + 0.0075), G(a - 0.02, b - 0.02, y + 0.0075)], [fx * 0.35, 1, fz * 0.35], c.penny, KS);
  }

  // ---------------------------------------------------------------- mesh, the stealable T
  const mat = ctx.look.litMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: FRAG_PARS,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uY0: { value: Y0 }, uMortar: { value: ctx.look.linV('#CBC2B2') }, uGlass: { value: ctx.look.linV('#3E4F5C') },
      uFrame: { value: ctx.look.linV('#ECEAE2') }, uStone: { value: ctx.look.linV('#D8C7AC') }, uGranite: { value: ctx.look.linV('#8A857D') },
      uTerra: { value: ctx.look.linV('#B46247') }, uDoor: { value: ctx.look.linV('#2A2C2E') },
    },
  });
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(B.build(THREE), mat);
  mesh.matrixAutoUpdate = false;
  mesh.name = 'tech_tower';
  group.add(mesh);
  const BT = builder();
  letter(BT, 'T', [0, 0, 0], [-1, 0, 0], [0, 0, -1], c);   // built facing -z (north), centred on its origin
  const tMesh = new THREE.Mesh(BT.build(THREE), mat);
  tMesh.name = 'tech_tower:T';
  tMesh.position.set(TCX + TH + 0.45, Y0 + 31.1, TCZ - SLOT[0]);
  tMesh.rotation.y = -Math.PI / 2;
  group.add(tMesh);
  ctx.castShadow(group);

  // ---------------------------------------------------------------- collision, treeless ground, anchors
  const cr = [];
  for (const p of R) if (!(p[1] > 258.3 && p[0] > 239 && p[0] < 248)) cr.push(p[0], p[1]);   // the porch stays open
  col.addPolygon(new Float32Array(cr), { top: EM, bottom: yLow - 2, id: 'tech_tower:main' });
  col.addBox(TCX, TCZ, TH, TH, 0, { top: YT, bottom: yLow - 2, id: 'tech_tower:tower' });
  col.addBox(TCX, TCZ, 3.8, 3.8, 0, { top: Y0 + 36.0, bottom: YT - 0.1, id: 'tech_tower:spire', walkable: false });
  col.addBox(TCX, (TZ1 + 261.7) / 2, 4.25, (261.7 - TZ1) / 2, 0, { top: YP, bottom: yLow - 2, id: 'tech_tower:porch' });
  for (const x of [(PX0 + 241.1) / 2, (246.0 + PX1) / 2]) col.addBox(x, (TZ1 + PZF) / 2, 0.4, (PZF - TZ1) / 2, 0, { top: Y0 + 7.35, bottom: yLow - 2, id: 'tech_tower:portico' });
  col.addBox(TCX, (TZ1 + PZF) / 2, 3.25, (PZF - TZ1) / 2, 0, { top: Y0 + 7.35, bottom: Y0 + 5.3, id: 'tech_tower:portico' });
  col.addCircle(243.55, 259.4, 0.22, { top: YS, bottom: YP - 1, id: 'tech_tower:column', walkable: false }, 8);
  col.addBox(gx, gz, 0.45, 0.275, -gh, { top: gy + 0.42, bottom: gy - 0.5, id: 'tech_tower:grave', walkable: false });
  ctx.treeless.push(
    new Float32Array([236.0, 257.5, 251.0, 257.5, 251.0, 278.4, 236.0, 278.4]),
    new Float32Array([gx - 1.6, gz - 1.6, gx + 1.6, gz - 1.6, gx + 1.6, gz + 1.6, gx - 1.6, gz + 1.6]),
    new Float32Array([247.4, 280.5, 251.4, 280.5, 251.4, 284.5, 247.4, 284.5]),   // stair foot: low shrubs only (c02, c03)
    new Float32Array([286.3, 301.8, 292.3, 301.8, 292.3, 307.8, 286.3, 307.8]),   // V2b (c07): oak on the sight line to TECH
    new Float32Array([305.1, 323.6, 307.1, 323.6, 307.1, 325.6, 305.1, 325.6]),   // V2b: crepe myrtle on the viewpoint itself
  );
  ctx.anchors.techTowerT = { object: tMesh, pos: tMesh.position.clone(), face: Math.PI / 2 };
  ctx.anchors.sidewaysGrave = { pos: new THREE.Vector3(gx, gy + 0.3, gz) };
  return group;
}

// ------------------------------------------------------------------ parts
// Hip (or hip-and-deck) roof over a rectangle, eave E at the overhang edge, pitch p (rise / run), deck at D.
function hip(B, x0, x1, z0, z1, E, p, D, o, c) {
  x0 -= o; x1 += o; z0 -= o; z1 += o;
  const t = Math.min((D - E) / p, (x1 - x0) / 2, (z1 - z0) / 2), Ht = E + t * p;
  const ax = x0 + t, bx = x1 - t, az = z0 + t, bz = z1 - t;
  B.face([[x0, E, z0], [x1, E, z0], [bx, Ht, az], [ax, Ht, az]], [0, 1, -1], c.roof, KR);
  B.face([[x1, E, z1], [x0, E, z1], [ax, Ht, bz], [bx, Ht, bz]], [0, 1, 1], c.roof, KR);
  B.face([[x0, E, z1], [x0, E, z0], [ax, Ht, az], [ax, Ht, bz]], [-1, 1, 0], c.roof, KR);
  B.face([[x1, E, z0], [x1, E, z1], [bx, Ht, bz], [bx, Ht, az]], [1, 1, 0], c.roof, KR);
  if (bx - ax > 0.01 && bz - az > 0.01) B.face([[ax, Ht, az], [bx, Ht, az], [bx, Ht, bz], [ax, Ht, bz]], [0, 1, 0], c.deck, [PLAIN, 0.06, 0, 0]);
}
// Pyramid roof over a bay (ring of [x, z]), pushed out 0.4 m to meet the cornice.
function pyramid(B, ring, E, apex, cr) {
  const pts = ring.map(([x, z]) => { const dx = x - apex[0], dz = z - apex[2], l = Math.hypot(dx, dz) || 1; return [x + (dx / l) * 0.4, z + (dz / l) * 0.4]; });
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    B.face([[p[0], E, p[1]], [q[0], E, q[1]], apex], [(p[0] + q[0]) / 2 - apex[0], 1, (p[1] + q[1]) / 2 - apex[2]], cr, KR);
  }
}
// Gable roof whose end wall faces `dir` at coordinate e; s0..s1 across it, the ridge runs inward to t1. Apex A.
function gable(B, dir, e, s0, s1, t1, E, A, o, oe, c, lay) {
  const ax = dir === 'W' || dir === 'E', sg = dir === 'W' || dir === 'N' ? -1 : 1;
  const Pt = (s, y, t) => (ax ? [t, y, s] : [s, y, t]);
  const sm = (s0 + s1) / 2, p = (A - E) / (sm - s0 + o), tO = e + sg * oe, Ew = E + o * p, hn = ax ? [sg, 0, 0] : [0, 0, sg];
  B.face([Pt(s0 - o, E, tO), Pt(s0 - o, E, t1), Pt(sm, A, t1), Pt(sm, A, tO)], ax ? [0, 1, -1] : [-1, 1, 0], c.roof, KR);
  B.face([Pt(s1 + o, E, tO), Pt(s1 + o, E, t1), Pt(sm, A, t1), Pt(sm, A, tO)], ax ? [0, 1, 1] : [1, 1, 0], c.roof, KR);
  B.face([Pt(s0, E, e), Pt(s1, E, e), Pt(s1, Ew, e), Pt(sm, A, e), Pt(s0, Ew, e)], hn, c.brick, [WALL, 0, s1 - s0, lay], [0, s1 - s0, s1 - s0, sm - s0, 0]);
  for (const sx of [s0 - o, s1 + o]) B.face([Pt(sx, E, tO), Pt(sm, A, tO), Pt(sm, A - 0.3, tO), Pt(sx, E - 0.3, tO)], hn, c.trim, KT);
}
// A flight of steps from a platform edge (x, z) down along (ux, uz) to the ground: one walkable box per tread.
function flight(B, col, c, x, z, ux, uz, w, yTop, yBot, run) {
  const n = Math.max(2, Math.round((yTop - yBot) / 0.17)), r = (yTop - yBot) / n, t = run / (n - 1);
  const hx = Math.abs(ux) * t / 2 + Math.abs(uz) * w / 2, hz = Math.abs(uz) * t / 2 + Math.abs(ux) * w / 2;
  for (let j = 1; j < n; j++) {
    const y = yTop - j * r, cx = x + ux * (j - 0.5) * t, cz = z + uz * (j - 0.5) * t;
    B.box(cx - hx, cx + hx, yBot - 0.6, y, cz - hz, cz + hz, c.tread, KG);
    col.addBox(cx, cz, hx, hz, 0, { top: y, bottom: y - 2, id: 'tech_tower:steps' });
  }
}
// GT lantern post (post height hp): black post, warm glass lantern, optional navy and gold banners on two arms.
function lantern(B, x, y, z, c, banner, hp) {
  B.box(x - 0.17, x + 0.17, y, y + 0.3, z - 0.17, z + 0.17, c.dark, KD);
  B.cyl(x, z, 0.06, y + 0.3, y + hp, 6, c.dark, KD);
  B.box(x - 0.2, x + 0.2, y + hp - 0.04, y + hp + 0.03, z - 0.2, z + 0.2, c.dark, KD, true, true);
  B.box(x - 0.14, x + 0.14, y + hp + 0.03, y + hp + 0.5, z - 0.14, z + 0.14, c.lamp, [PLAIN, 0, 0, 2.2], false);
  B.cone(x, z, 0.26, y + hp + 0.5, y + hp + 0.78, 4, c.dark, KD, Math.PI / 4);
  if (!banner) return;
  for (const s of [1, -1]) {
    B.box(Math.min(x, x + 0.66 * s), Math.max(x, x + 0.66 * s), y + 2.7, y + 2.74, z - 0.02, z + 0.02, c.dark, KD);
    const xa = x + 0.09 * s, xb = x + 0.62 * s, [top, band] = s > 0 ? [c.navy, c.gtGold] : [c.gtGold, c.navy];
    B.face([[xa, y + 1.85, z], [xb, y + 1.85, z], [xb, y + 2.68, z], [xa, y + 2.68, z]], [0, 0, 1], top, [PLAIN, 0, 0, 0]);
    B.face([[xa, y + 1.62, z], [xb, y + 1.62, z], [xb, y + 1.85, z], [xa, y + 1.85, z]], [0, 0, 1], band, [PLAIN, 0, 0, 0]);
  }
}
// Square beam between two points (rails), vertical sides.
function beam(B, a, b, w, cc, k) {
  const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, sx = (-dz / l) * (w / 2), sz = (dx / l) * (w / 2), h = w / 2;
  const P = (q, s, v) => [q[0] + sx * s, q[1] + h * v, q[2] + sz * s];
  B.face([P(a, -1, 1), P(a, 1, 1), P(b, 1, 1), P(b, -1, 1)], [0, 1, 0], cc, k);
  B.face([P(a, -1, -1), P(a, 1, -1), P(b, 1, -1), P(b, -1, -1)], [0, -1, 0], cc, k);
  B.face([P(a, 1, -1), P(a, 1, 1), P(b, 1, 1), P(b, 1, -1)], [sx, 0, sz], cc, k);
  B.face([P(a, -1, -1), P(a, -1, 1), P(b, -1, 1), P(b, -1, -1)], [-sx, 0, -sz], cc, k);
}
// One sign letter: o = centre, r = reading direction, n = outward (both horizontal). White faces, gold returns;
// both glow at night (white neon on the faces, gold neon on the edges).
function letter(B, ch, o, r, n, c) {
  const W = (x, y, z) => [o[0] + r[0] * x * 0.9 + n[0] * z, o[1] + y * 0.9, o[2] + r[2] * x * 0.9 + n[2] * z];   // 1.35 m letters
  const kF = [PLAIN, 0, 0.6, 1.0], kS = [PLAIN, 0, 1, 0.9], z0 = -0.15, z1 = 0.15;
  const quad = (pts, h, face) => B.face(pts, h, face ? c.face : c.side, face ? kF : kS);
  const hr = (x, y) => [r[0] * x, y, r[2] * x];
  for (const [x0, x1, y0, y1] of LET[ch]) {
    quad([W(x0, y0, z1), W(x1, y0, z1), W(x1, y1, z1), W(x0, y1, z1)], n, true);
    quad([W(x0, y0, z0), W(x0, y0, z1), W(x0, y1, z1), W(x0, y1, z0)], hr(-1, 0), false);
    quad([W(x1, y0, z0), W(x1, y0, z1), W(x1, y1, z1), W(x1, y1, z0)], hr(1, 0), false);
    quad([W(x0, y1, z0), W(x1, y1, z0), W(x1, y1, z1), W(x0, y1, z1)], [0, 1, 0], false);
    quad([W(x0, y0, z0), W(x1, y0, z0), W(x1, y0, z1), W(x0, y0, z1)], [0, -1, 0], false);
  }
  if (ch !== 'C') return;
  const S = 10, a0 = (40 * Math.PI) / 180, a1 = (320 * Math.PI) / 180;
  const O = (a) => [0.72 * Math.cos(a), 0.75 * Math.sin(a)], I = (a) => [0.32 * Math.cos(a), 0.42 * Math.sin(a)];
  for (let i = 0; i < S; i++) {
    const a = a0 + ((a1 - a0) * i) / S, b = a0 + ((a1 - a0) * (i + 1)) / S, m = (a + b) / 2;
    const oa = O(a), ob = O(b), ia = I(a), ib = I(b);
    quad([W(oa[0], oa[1], z1), W(ob[0], ob[1], z1), W(ib[0], ib[1], z1), W(ia[0], ia[1], z1)], n, true);
    quad([W(oa[0], oa[1], z0), W(ob[0], ob[1], z0), W(ob[0], ob[1], z1), W(oa[0], oa[1], z1)], hr(Math.cos(m), Math.sin(m)), false);
    quad([W(ia[0], ia[1], z0), W(ib[0], ib[1], z0), W(ib[0], ib[1], z1), W(ia[0], ia[1], z1)], hr(-Math.cos(m), -Math.sin(m)), false);
  }
  for (const [a, s] of [[a0, 1], [a1, -1]]) {
    const oa = O(a), ia = I(a);
    quad([W(ia[0], ia[1], z0), W(oa[0], oa[1], z0), W(oa[0], oa[1], z1), W(ia[0], ia[1], z1)], hr(Math.sin(a) * s, -Math.cos(a) * s), false);
  }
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
    // Vertical wall a -> b; outward normal (dz, -dx) unless h is given. WALL kinds get u along the wall.
    wall(ax, az, bx, bz, y0, y1, cc, k, h) {
      const L = Math.hypot(bx - ax, bz - az);
      B.face([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], h || [bz - az, 0, ax - bx], cc, k, k[0] === WALL ? [0, L, L, 0] : null);
    },
    box(x0, x1, y0, y1, z0, z1, cc, k, top = true, bot = false) {
      B.face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], cc, k);
      B.face([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0], cc, k);
      B.face([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], cc, k);
      B.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], cc, k);
      if (top) B.face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], cc, k);
      if (bot) B.face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], cc, k);
    },
    cyl(x, z, r, y0, y1, n, cc, k, top = false) {
      const ring = [];
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; ring.push([x + Math.cos(a) * r, z + Math.sin(a) * r]); }
      for (let i = 0; i < n; i++) {
        const p = ring[i], q = ring[(i + 1) % n];
        B.face([[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [(p[0] + q[0]) / 2 - x, 0, (p[1] + q[1]) / 2 - z], cc, k);
      }
      if (top) B.face(ring.map((p) => [p[0], y1, p[1]]), [0, 1, 0], cc, k);
    },
    cone(x, z, r, y0, y1, n, cc, k, a0 = 0) {   // y1 < y0 points down
      for (let i = 0; i < n; i++) {
        const a = a0 + (i / n) * Math.PI * 2, b = a0 + ((i + 1) / n) * Math.PI * 2, m = (a + b) / 2;
        B.face([[x + Math.cos(a) * r, y0, z + Math.sin(a) * r], [x + Math.cos(b) * r, y0, z + Math.sin(b) * r], [x, y1, z]], [Math.cos(m), r / (y1 - y0), Math.sin(m)], cc, k);
      }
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
// vK: x kind; PLAIN: y mottling (< 0 speckle), z glow tint (0 warm lamp, 1 own colour), w night glow;
// WALL: y = u along the wall, z = wall length, w = window layout; SPIRE: y = u across the face.
const FRAG_PARS = /* glsl */ `
varying vec4 vK;
uniform float uY0;
uniform vec3 uMortar, uGlass, uFrame, uStone, uGranite, uTerra, uDoor;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float gridD(float x, float s) { float f = fract(x / s); return min(f, 1.0 - f) * s; }
// Window opening: signed distance (negative inside). x from the window centre, y0 sill, y1 head (crown if arched).
float winD(float x, float y, float hw, float y0, float y1, float arch) {
  if (arch > 0.5) return max(length(vec2(x, max(y - (y1 - hw), 0.0))) - hw, y0 - y);
  return max(abs(x) - hw, max(y0 - y, y - y1));
}
vec3 brick(vec2 q, vec3 base, float au, float ay) {
  float c = q.y / 0.0677, row = floor(c);
  float bu = q.x / 0.203 + 0.5 * mod(row, 2.0);
  float fineB = clamp(0.3 / max(fwidth(c), 1e-4) - 0.2, 0.0, 1.0);
  vec3 br = base * (0.92 + 0.14 * vnoise(q * 0.35));
  vec3 brD = br * (0.84 + 0.3 * hash2(vec2(floor(bu), row)));
  float joint = max(thin(gridD(c, 1.0) * 0.0677, 0.006, ay), thin(gridD(bu, 1.0) * 0.203, 0.006, au));
  return mix(mix(br, uMortar, 0.07), mix(brD, uMortar, joint), fineB);
}
`;

const FRAG_MAIN = /* glsl */ `
float kind = floor(vK.x + 0.5);
vec3 P = vWorld;
float y = P.y - uY0;
float ay = max(fwidth(P.y), 1e-4);
vec3 base = vColor;
if (kind < 0.5) {
  float m = vK.y >= 0.0 ? vnoise(P.xz * 3.1 + P.y * 2.3) : hash2(floor(P.xz * 24.0 + P.y * 11.0));
  albedo = base * (1.0 + abs(vK.y) * (2.0 * m - 1.0));
  if (vK.w > 0.0) {
    albedo *= 1.0 - 0.5 * uNight * (1.0 - vK.z);
    emissive += mix(vec3(1.0, 0.74, 0.42), base, vK.z) * vK.w * uNight;
  }
} else if (kind < 1.5) {
  // ---------------- brick walls: granite base, stone bands, white-framed windows (rows per layout), warm at night
  float u = vK.y, L = vK.z, lay = floor(vK.w + 0.5);
  float au = max(fwidth(u), 1e-4);
  albedo = brick(vec2(u, P.y), base, au, ay);
  vec3 gran = uGranite * (0.7 + 0.5 * hash2(floor(vec2(u / 0.62 + 0.5 * floor(P.y / 0.31), P.y / 0.31))));
  albedo = mix(albedo, gran, 1.0 - inside(y, 1.3, 1e5, ay));
  albedo = mix(albedo, uStone, inside(y, 1.12, 1.34, ay));
  if (lay < 2.5 || lay == 4.0) albedo = mix(albedo, uStone, max(max(inside(y, 2.28, 2.5, ay), inside(y, 6.88, 7.1, ay)), inside(y, 11.48, 11.7, ay)));
  float hw = 0.0, y0 = 0.0, y1 = 0.0, arch = 0.0, bay = lay == 4.0 ? 2.9 : 2.1, lights = 1.0, row = 0.0, ok = 1.0;
  if (lay == 0.0 || lay == 4.0) {
    if (y < 1.6) { hw = 0.45; y0 = -1.6; y1 = 0.6; ok = step(3.5, lay); }
    else if (y < 6.2) { hw = 0.5; y0 = 2.5; y1 = 5.3; row = 1.0; }
    else if (y < 10.6) { hw = 0.5; y0 = 7.1; y1 = 9.7; row = 2.0; }
    else if (y < 15.2) { hw = 0.5; y0 = 11.7; y1 = 14.3; arch = 1.0; row = 3.0; }
    else { hw = 0.3; y0 = 16.3; y1 = 17.9; row = 4.0; }
  } else if (lay == 1.0) {
    bay = 2.35;   // chapel: one double-height storey of tall round-arched windows over the basement
    if (y < 1.6) { hw = 0.45; y0 = -1.6; y1 = 0.6; }
    else { hw = 0.8; y0 = 4.2; y1 = 10.3; arch = 1.0; row = 2.0; }
  } else if (lay == 2.0) {
    bay = 0.0; lights = 3.0;
    if (y < 6.4) { hw = 0.75; y0 = 1.5; y1 = 5.0; arch = 1.0; lights = 1.0; row = 5.0; }
    else if (y < 10.6) { hw = 1.5; y0 = 7.1; y1 = 9.7; row = 6.0; }
    else if (y < 15.0) { hw = 1.5; y0 = 11.7; y1 = 14.3; row = 7.0; }
    else if (y < 22.0) { hw = 1.8; y0 = 15.6; y1 = 20.6; arch = 1.0; row = 8.0; }
    else { hw = 1.45; y0 = 25.75; y1 = 28.05; row = 9.0; }
  } else if (lay == 3.0) { bay = 0.0; hw = 0.85; y0 = 20.5; y1 = 22.9; arch = 1.0; lights = 3.0; row = 10.0; }
  else if (lay == 5.0) { bay = 0.0; hw = 0.95; y0 = 30.7; y1 = 32.5; arch = 1.0; row = 11.0; }   // dormer: big arch behind TECH
  else if (lay == 6.0) { bay = 0.0; hw = 0.45; y0 = 20.4; y1 = 22.2; arch = 1.0; row = 12.0; }
  else if (lay == 7.0) { bay = 0.0; hw = 0.34; y0 = 15.8; y1 = 17.2; row = 13.0; }   // west wing's north gable: 3 lights
  else ok = 0.0;
  float x = u - 0.5 * L, cell = 0.0;
  if (row == 5.0) x = abs(x) - 1.35;              // tower base: a door behind each portico arch
  if (row == 13.0) { cell = clamp(floor(x / 1.1 + 0.5), -1.0, 1.0); x -= cell * 1.1; }
  if (bay > 0.0) {
    float nb = L > 1.8 ? max(1.0, floor((L - 0.6) / bay)) : 0.0;
    float off = 0.5 * (L - nb * bay);
    cell = floor((u - off) / bay);
    x = u - off - (cell + 0.5) * bay;
    ok *= step(0.0, cell) * step(cell, nb - 1.0);
    if (row == 4.0) x = abs(x) - 0.5;            // 4th floor: small windows in pairs
  }
  if (ok > 0.5) {
    float d = winD(x, y, hw, y0, y1, arch);
    float top = y1 - arch * hw;
    float frameM = clamp(0.5 - d / au, 0.0, 1.0);
    float glassM = clamp(0.5 - (d + 0.09) / au, 0.0, 1.0);
    if (lights > 1.5) glassM *= 1.0 - thin(gridD(x + hw, 2.0 * hw / lights), 0.06, au);
    if (row != 5.0) glassM *= 1.0 - thin(abs(y - 0.5 * (y0 + top)), 0.035, ay);
    if (arch > 0.5) glassM *= 1.0 - thin(abs(y - top), 0.04, ay);   // fan transom bar
    float sill = inside(y, y0 - 0.18, y0, ay) * inside(abs(x), -1.0, hw + 0.12, au);
    float lint = (1.0 - arch) * inside(y, y1, y1 + 0.3, ay) * inside(abs(x), -1.0, hw + 0.15, au);
    float ring = arch * step(top, y) * inside(d, 0.0, 0.3, au);
    albedo = mix(albedo, uStone, max(sill, lint));
    albedo = mix(albedo, albedo * 0.8, ring);
    vec2 id = vec2(cell + floor(L * 7.3), row + 17.0 * floor(n.x * 2.0 + n.z * 5.0 + 8.0));
    vec3 g = uGlass * (0.8 + 0.35 * clamp((y - y0) / (y1 - y0), 0.0, 1.0)) * (0.88 + 0.24 * hash2(id + 3.0)) + uHorizon * 0.05;
    albedo = mix(albedo, uFrame, frameM);
    albedo = mix(albedo, g, glassM);
    float lit = step(hash2b(id), 0.45);
    if (row == 5.0) { albedo = mix(albedo, uDoor, glassM * step(y, 4.25)); lit = step(4.25, y); }
    if (row == 13.0 && cell < 0.5) { albedo = mix(albedo, uFrame * (0.95 - 0.35 * thin(gridD(y, 0.1), 0.02, ay)), glassM); lit = 0.0; }   // white louvres; the east light is glazed
    emissive += vec3(1.0, 0.72, 0.42) * (0.45 + 0.35 * hash2(id + 23.0)) * lit * glassM * uNight;
  }
  if (lay == 2.0) {
    // terracotta spandrel between the 2nd and 3rd floor lights; corbel band under the cornice
    float xc = abs(u - 0.5 * L);
    albedo = mix(albedo, uTerra * (0.9 + 0.2 * hash2(floor(vec2(u / 0.25, P.y / 0.25)))), 0.75 * max(inside(y, 9.95, 11.45, ay), inside(y, 23.7, 24.95, ay)) * inside(xc, -1.0, 1.5, au));
    albedo = mix(albedo, mix(uStone, uStone * 0.5, thin(gridD(u, 0.45), 0.08, au) * inside(y, 28.55, 28.95, ay)), inside(y, 28.55, 29.2, ay));
  }
} else if (kind < 2.5) {
  float u = abs(n.x) > abs(n.z) ? P.z : P.x;
  albedo = brick(vec2(u, P.y), base, max(fwidth(u), 1e-4), ay);
} else if (kind < 3.5) {
  // ---------------- asphalt shingles: courses every 0.2 m of height, staggered tabs
  float cc = P.y / 0.2, r = floor(cc);
  float u = (abs(n.x) > abs(n.z) ? P.z : P.x) / 0.34 + 0.5 * mod(r, 2.0);
  float fineR = clamp(0.25 / max(fwidth(cc), 1e-4) - 0.2, 0.0, 1.0);
  vec3 sh = base * (0.84 + 0.28 * hash2(vec2(floor(u), r))) * (1.0 - 0.3 * thin(gridD(cc, 1.0) * 0.2, 0.015, ay));
  albedo = mix(base * (0.93 + 0.12 * vnoise(P.xz * 0.5)), sh, fineR);
} else {
  // ---------------- copper fish-scale shingles, floodlit warm from below at night
  float sr = P.y / 0.26, r = floor(sr);
  float sx = vK.y / 0.3 + 0.5 * mod(r, 2.0);
  float d = length(vec2(fract(sx) - 0.5, (fract(sr) - 1.0) * 1.15));
  float fineS = clamp(0.3 / max(fwidth(sr), 1e-4) - 0.2, 0.0, 1.0);
  vec3 cu = base * (0.86 + 0.26 * hash2(vec2(floor(sx), r))) * (1.0 - 0.28 * thin(abs(d - 0.5) * 0.26, 0.012, ay));
  albedo = mix(base * (0.95 + 0.1 * vnoise(vec2(vK.y, P.y) * 0.7)), cu, fineS);
  float fl = uNight * (1.0 - 0.5 * smoothstep(30.0, 42.5, y));   // warm floodlights on the sign frames, up to the apex (n01, n02)
  emissive += dot(albedo, vec3(0.3, 0.5, 0.2)) * vec3(1.0, 0.68, 0.32) * 0.85 * fl;   // #FFD79A
  albedo *= 1.0 - 0.6 * fl;
}
`;
