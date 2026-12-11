// The shops round 14th Street, Hemphill Avenue and Northside Drive, beside the Student Competition Center: Antico Pizza
// and Gio's, Cafe Antico, the Shell, Burger King, Krystal, Cook Out, Waffle House and the McDonald's of 2025, the two old
// buildings on 14th, the triangle's shop and billboard, and the substation's transformers (shops()); the wooden poles and
// the 115 kV line with their wires (build()). Outlines are OSM's, heights FEMA's or from shadows in the county's 2024 aerial.
// The shops go into the SCC's two meshes, whose shader they use (scc.js calls shops()), so they cost no draw call of
// their own; the poles and wires are one mesh that is drawn near by only.
// No photo shows the street fronts of Antico, Gio's and the fast food: doors, colours and signs there are our guess.
import { kit } from './student_center.js';
import { inset } from './_halls.js';

export const meta = {
  key: 'hemphill_14th',
  name: 'Antico and Hemphill Avenue',
  osmIds: ['w230598227', 'w230598228', 'w269845712', 'w269845443', 'w360619293', 'w269845674', 'r5369287', 'w269845512', 'w269845676',
    'w269845505', 'w973196731', 'w269845475', 'w269845665', 'w269845672', 'w269845799',
    // drives and walks inside the lots that are paved here: McDonald's (the old building's loop and the walk to its door) and Krystal's red lane
    'w560703549', 'w560703550', 'w560703551', 'w560703552', 'w1301615882', 'w1301615883', 'w1213396464', 'w560701965'],
  anchor: [-768, -1105],
  keepNames: true,
  minor: true,
  names: [
    { name: 'Antico Pizza Napoletana', sub: '', ring: [-797, -1113, -755.7, -1112.2, -751, -1097.8, -791, -1097.8] },
    { name: "Gio's", sub: 'Chicken Amalfitano and Sicilian pizza', ring: [-797.1, -1149, -762, -1149, -762, -1115.9, -797.6, -1116.6] },
    { name: 'Cafe Antico', sub: '', ring: [-777, -1073, -748, -1073, -748, -1053.5, -768, -1053.5] },
    { name: "McDonald's", sub: 'Rebuilt in 2025', ring: [-899.3, -1144, -863.8, -1144, -863.8, -1130, -899.3, -1130] },
  ],
};

// Shop names on the SCC's letter sheet: left, top and width as shares of it; a line is 1/16 high (scc.js draws them).
export const SIGNS = {
  'ANTICO PIZZA': [0.5, 0.5625, 0.5], "McDONALD'S": [0.5, 0.625, 0.5], 'BURGER KING': [0.5, 0.6875, 0.5], 'WAFFLE HOUSE': [0, 0.75, 0.5], 'CAFE ANTICO': [0.5, 0.75, 0.5],
  'MASTERPIECE LIGHTING': [0, 0.8125, 0.5], 'HOME PARK': [0.5, 0.8125, 0.5], "GIO'S": [0, 0.875, 0.25], 'SHELL': [0.25, 0.875, 0.25], 'KRYSTAL': [0.5, 0.875, 0.25], 'COOK OUT': [0.75, 0.875, 0.25],
};
const WHITE = 0, DARK = 1, RED = 2;   // letters

const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const pairs = (r) => r.flatMap((v, i) => (i % 2 ? [] : [[v, r[i + 1]]]));
// walls of a box as [from, to], seen from outside right to left (the way kit.wall wants them)
const north = (x0, x1, z) => [[x0, z], [x1, z]], south = (x0, x1, z) => [[x1, z], [x0, z]], east = (z0, z1, x) => [[x, z0], [x, z1]], west = (z0, z1, x) => [[x, z1], [x, z0]];

// A kerb that follows the ground along a line of points.
export const curb = (k, H, pts, hex, h = 0.15, w = 0.18) => {
  k.S(0, hex);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [[ax, az], [bx, bz]] = [pts[i], pts[i + 1]], l = Math.hypot(bx - ax, bz - az), n = Math.ceil(l / 1.5), nx = (bz - az) / l, nz = (ax - bx) / l;
    for (let j = 0; j < n; j++) {
      const at = (t, s, y) => { const x = ax + (bx - ax) * t + nx * s * w / 2, z = az + (bz - az) * t + nz * s * w / 2; return [x, H(x, z) + y, z]; }, t0 = j / n, t1 = (j + 1) / n;
      k.face([at(t0, -1, h), at(t1, -1, h), at(t1, 1, h), at(t0, 1, h)], [0, 1, 0]);
      for (const s of [-1, 1]) k.face([at(t0, s, -0.1), at(t1, s, -0.1), at(t1, s, h), at(t0, s, h)], [nx * s, 0, nz * s]);
      for (const [t, s] of [[t0, -1], [t1, 1]]) k.face([at(t, -1, -0.1), at(t, 1, -0.1), at(t, 1, h), at(t, -1, h)], [(bx - ax) / l * s, 0, (bz - az) / l * s]);
    }
  }
};

// k: what stands (casts shadows), G: what lies on the ground, K: the kinds of scc.js's shader
export function shops(ctx, k, G, K) {
  const H = ctx.heightAt;
  const solid = (name, ring, top, bottom, walkable = true) => ctx.collide.addPolygon(new Float32Array(ring.flat()), { top, bottom, id: `hemphill_14th:${name}`, walkable });
  // lowest, middle and highest ground round a ring
  const under = (ring) => {
    const y = ring.flatMap(([x, z], i) => { const [u, w] = ring[(i + 1) % ring.length]; return [0, 0.25, 0.5, 0.75].map((t) => H(x + (u - x) * t, z + (w - z) * t)); }).sort((a, b) => a - b);
    return [y[0], y[y.length >> 1], y[y.length - 1]];
  };
  // The outlines are never quite square to the map: what hangs on a wall goes to the wall of the same direction nearest to
  // it (walls: [from, to] of every house so far), so that no pane or sign is let into the wall or stands off it.
  const walls = [], ringWalls = (ring) => ring.forEach((a, i) => walls.push([a, ring[(i + 1) % ring.length]]));
  const snap = (w) => {
    const [a, b] = w, l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let hit = null, near = 0.4;
    for (const [p, q] of walls) {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / L, z = (q[1] - p[1]) / L, t = ([u, v]) => (u - p[0]) * x + (v - p[1]) * z, off = Math.abs((m[0] - p[0]) * z - (m[1] - p[1]) * x);
      if (off < near && ((b[0] - a[0]) * x + (b[1] - a[1]) * z) / l > 0.98 && t(m) > 0 && t(m) < L) { near = off; hit = [a, b].map((e) => { const s = Math.max(0, Math.min(L, t(e))); return [p[0] + x * s, p[1] + z * s]; }); }
    }
    return hit || w;
  };
  // a wall piece d in front of a wall
  const onto = (w, d) => { const [[ax, az], [bx, bz]] = snap(w), l = Math.hypot(bx - ax, bz - az), nx = (bz - az) / l * d, nz = (ax - bx) / l * d; return [ax + nx, az + nz, bx + nx, bz + nz]; };
  const pane = (w, y0, y1, d = 0.05) => k.wall(...onto(w, d), y0, y1);
  const plain = (hex, o) => k.S(K.PLAIN, hex, o);
  // glass starts clear of the ground before it, and is left out where the ground covers most of it
  const glass = (w, y0, y1, m = 1.5) => { const [ax, az, bx, bz] = onto(w, 0.3), low = Math.max(y0, Math.max(H(ax, az), H(bx, bz), H((ax + bx) / 2, (az + bz) / 2)) + 0.35); if (y1 - low < 0.8) return; k.S(K.GLASS, '#323E47', { p1: m, p2: y0 + (y1 - y0) * 0.72 }); pane(w, low, y1); };
  const part = ([a, b], t0, t1) => [t0, t1].map((t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  const door = (w, y) => { plain('#D9DAD5'); pane(w, y - 0.3, y + 2.35, 0.04); k.S(K.GLASS, '#262E35', { p1: 1, p2: y + 2.05 }); pane(part(w, 0.05, 0.95), y, y + 2.25, 0.08); };
  // a name on a wall: the line of letters is h high, its middle at p with y its lower edge; w only gives the direction
  const sign = (text, w, [x, z], y, h, ink = WHITE, panel = null, d = 0.07) => {
    const [s, t, span] = SIGNS[text], [a, b] = w, l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, half = h * span * 8, v = onto([[x - dx * half, z - dz * half], [x + dx * half, z + dz * half]], d);
    k.S(14, panel, { p1: y, p2: y + h, b: [s, t, span, ink] });
    k.face([[v[0], y, v[1]], [v[2], y, v[3]], [v[2], y + h, v[3]], [v[0], y + h, v[1]]], [dz, 0, -dx], [1, 0, 0, 1]);
  };
  // Flat-roofed house: walls, a coping, the roof half a metre behind it. Returns its floor and its top.
  const house = (name, ring, h, wall, { cap = '#D8D6CF', roof = '#B4B2AB', band = 0.35, y = null, lip = 0.5, units = [] } = {}) => {
    const [lo, mid] = under(ring), floor = y ?? mid, top = floor + h, foot = Math.min(lo, floor) - 1, n = ring.length, inner = pairs(inset(ring.flat(), 0.3));
    const round = (r, y0, y1, back) => r.forEach((a, i) => { const b = r[(i + 1) % n]; back ? k.wall(b[0], b[1], a[0], a[1], y0, y1) : k.wall(a[0], a[1], b[0], b[1], y0, y1); });
    k.S(K.WALL, wall, { p1: 99, p2: 1, b: [99, 0, 0, 0] }); round(ring, foot, top - band);
    plain(cap); round(ring, top - band, top); round(inner, top - lip, top, true);
    ring.forEach((a, i) => { const j = (i + 1) % n, b = ring[j]; k.face([[a[0], top, a[1]], [b[0], top, b[1]], [inner[j][0], top, inner[j][1]], [inner[i][0], top, inner[i][1]]], [0, 1, 0]); });
    k.S(K.ROOF, roof); k.flat(inner, top - lip);
    k.S(K.METAL, '#9FA3A2');
    for (const [x, z, w = 1.8, d = 1.4] of units) k.box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, top - lip, top - lip + 1.1);
    solid(name, ring, top, foot); ringWalls(ring);
    return { y: floor, top };
  };
  const post = (x, z, r, y0, y1) => k.box(x - r, z - r, x + r, z + r, y0, y1, false);
  const pole = (name, x, z, r, y1) => { post(x, z, r, H(x, z) - 0.3, y1); ctx.collide.addCircle(x, z, r, { top: y1, bottom: H(x, z) - 1, id: `hemphill_14th:${name}${x}`, walkable: false }); };
  // awning on a wall: drops from y1 at the wall to y0 in front
  const awning = (w, d, y0, y1, hex) => {
    const [ax, az, bx, bz] = onto(w, 0.03), [cx, cz, ex, ez] = onto(w, d), l = Math.hypot(bx - ax, bz - az), n = [(bz - az) / l, 0.8, (ax - bx) / l], s = Math.hypot(...n);
    plain(hex, { p1: 0.1 });
    k.face([[ax, y1, az], [bx, y1, bz], [ex, y0, ez], [cx, y0, cz]], n.map((v) => v / s));
    k.face([[ax, y1 - 0.06, az], [bx, y1 - 0.06, bz], [ex, y0 - 0.06, ez], [cx, y0 - 0.06, cz]], n.map((v) => -v / s));
    k.wall(cx, cz, ex, ez, y0 - 0.25, y0);
  };
  const umbrella = (x, z, hex, r = 1.4) => {
    const g = H(x, z);
    plain('#6B6E6C'); post(x, z, 0.035, g, g + 2.5); k.box(x - 0.4, z - 0.4, x + 0.4, z + 0.4, g + 0.68, g + 0.74); ctx.collide.addCircle(x, z, 0.35, { top: g + 0.75, bottom: g - 1, id: `hemphill_14th:table${x}`, walkable: false });
    plain(hex);
    for (let i = 0; i < 8; i++) {
      const [a, b] = [i, i + 1].map((j) => [x + r * Math.cos(j * Math.PI / 4), g + 2.15, z + r * Math.sin(j * Math.PI / 4)]), t = (i + 0.5) * Math.PI / 4, n = [Math.cos(t) * 0.35, 0.94, Math.sin(t) * 0.35];
      k.face([[x, g + 2.7, z], a, b], n); k.face([[x, g + 2.65, z], a, b], n.map((v) => -v));
    }
  };
  const table = (x, z, top, seat) => {
    const g = H(x, z);
    plain(top); k.box(x - 0.6, z - 0.4, x + 0.6, z + 0.4, g + 0.68, g + 0.75); post(x, z, 0.05, g, g + 0.7);
    plain(seat); for (const s of [-0.75, 0.75]) k.box(x - 0.5, z + s - 0.2, x + 0.5, z + s + 0.2, g + 0.1, g + 0.45);
    ctx.collide.addBox(x, z, 0.6, 0.9, 0, { top: g + 0.75, bottom: g - 1, id: `hemphill_14th:table${x},${z}`, walkable: false });
  };
  const lay = (kind, hex, ring, lift = 0.09) => { G.S(kind, hex); G.drape(ring, lift); };
  const line = (x0, z0, x1, z1, hex = '#E6E6DF', w = 0.12) => { const l = Math.hypot(x1 - x0, z1 - z0), a = -(z1 - z0) / l * w / 2, b = (x1 - x0) / l * w / 2; lay(K.PLAIN, hex, [[x0 - a, z0 - b], [x1 - a, z1 - b], [x1 + a, z1 + b], [x0 + a, z0 + b]], 0.13); };
  const stalls = (x0, x1, step, z0, z1) => { for (let x = x0; x <= x1 + 0.01; x += step) line(x, z0, x, z1); };
  const hedge = (name, x0, z0, x1, z1, h) => { const g = under(box(x0, z0, x1, z1)); k.S(K.BUSH, '#44612F'); k.box(x0, z0, x1, z1, g[0] - 0.3, g[2] + h); solid(name, box(x0, z0, x1, z1), g[2] + h, g[0] - 1, false); };

  // ---------------------------------------------------------------- Antico Pizza, 1093 Hemphill
  {
    const b = house('antico', pairs([-777.9, -1112.7, -755.7, -1112.2, -755.8, -1097.8, -777.5, -1098.1]), 4.1, '#D9CFB9', { cap: '#ECE9E1', roof: '#85847E', units: [[-770.5, -1107.6], [-761.2, -1109], [-761.4, -1105.2, 2.6, 1.6]] });
    const wW = west(-1112.6, -1098.2, -777.8), wS = south(-777.4, -755.9, -1097.95), y = b.y + 0.05;
    door(west(-1103.4, -1101.2, -777.65), y);   // under the awning, to the stalls
    glass(west(-1111, -1106.6, -777.8), y + 0.9, y + 2.6); glass(west(-1100.8, -1098.9, -777.55), y + 0.9, y + 2.6);
    awning(west(-1105.5, -1099.1, -777.6), 1.5, y + 2.4, y + 2.95, '#A8322C');
    sign('ANTICO PIZZA', wW, [-777.8, -1106], b.top - 0.95, 0.9, RED, '#ECE9E1');
    for (const x of [-774, -767.5, -761]) glass(south(x - 1.6, x + 1.6, -1097.93), y + 1, y + 2.5);
    sign('ANTICO PIZZA', wS, [-766.8, -1097.95], b.top - 0.95, 0.9, RED, '#ECE9E1');
    door(east(-1109.5, -1107.6, -755.75), y);
    // the lot in front: four stalls, a hatched strip, the bed with palms along the alley, a bed along the sidewalk
    const sand = '#8A7455';
    stalls(-789.6, -780.4, 3.06, -1112, -1106.4);
    for (let z = -1111.6; z < -1106; z += 1.5) line(-780.4, z + 1.2, -778.9, z);
    lay(K.PLAIN, sand, box(-795.5, -1113.4, -778.4, -1112.5), 0.1);
    lay(K.PLAIN, '#6A5440', [[-799.4, -1112.6], [-796.4, -1112.4], [-790.4, -1098.6], [-792.8, -1098.6]], 0.1);
    k.S(K.BUSH, '#5C6B3A'); for (let i = 0; i < 6; i++) { const t = 0.08 + i * 0.16, x = -797.9 + 6.3 * t, z = -1112.4 + 13.6 * t, g = H(x, z); k.rbox(x, z, 0.5, 0.7, 0.44, g - 0.2, g + 0.55 + (i % 3) * 0.15); }
    lay(K.CONC, '#A9A498', box(-798.6, -1116.4, -768.2, -1113.4), 0.08); lay(K.CONC, '#A9A498', box(-778, -1116.2, -756, -1112.4), 0.085);   // the alley
    for (const x of [-793.5, -788.6, -785.8, -781.5]) {   // palms
      const g = H(x, -1113), r = 1.1; plain('#7A6248'); pole('palm', x, -1113, 0.09, g + 1.7);
      k.S(K.BUSH, '#4F7036');
      for (let i = 0; i < 7; i++) { const t = i * 0.9 + x, c = Math.cos(t), s = Math.sin(t); for (const f of [1, -1]) k.face([[x, g + 1.7, -1113], [x + c * r * 0.6 - s * 0.16, g + 2.2, -1113 + s * r * 0.6 + c * 0.16], [x + c * r, g + 1.75, -1113 + s * r], [x + c * r * 0.6 + s * 0.16, g + 2.2, -1113 + s * r * 0.6 - c * 0.16]], [0, f, 0]); }
    }
    // the patio on the east side: grey and red tables inside a row of planters
    lay(K.CONC, '#B9B2A4', box(-755.7, -1112.4, -751.2, -1102.2));
    for (const [x, z] of [[-754.4, -1111], [-752.6, -1109.6], [-754.4, -1107.8], [-752.6, -1106], [-754.4, -1104.4]]) table(x, z, '#9DA09E', '#A8322C');
    hedge('planters', -751.4, -1112.4, -751, -1104.2, 0.8);
  }

  // ---------------------------------------------------------------- Gio's, 1099 Hemphill, and the yard behind it
  {
    const b = house('gios', pairs([-797.1, -1149, -775.5, -1149, -776.1, -1129.6, -768.1, -1129.4, -768.1, -1116, -797.6, -1116.6]), 5, '#CFC8BA', { cap: '#E9E7E1', band: 1.1, roof: '#4C4B49', units: [[-789, -1145], [-785.5, -1136.5], [-793, -1132], [-782.8, -1127.4], [-792.8, -1126], [-773, -1119.5]] });
    const wS = south(-797.5, -768.2, -1116.55), wW = west(-1149, -1116.6, -797.4), y = b.y + 0.05, zS = (x) => -1116.6 + (x + 797.6) * 0.0203;
    door([[-784.6, zS(-784.6)], [-787, zS(-787)]], y); door(west(-1140.6, -1138.2, -797.2), y);
    for (const x of [-794, -790.6, -780]) glass([[x + 1.2, zS(x + 1.2)], [x - 1.2, zS(x - 1.2)]], y + 1, y + 2.7);
    sign("GIO'S", wS, [-786, zS(-786)], b.top - 1.1, 1.1, RED, '#E9E7E1', 0.08);
    for (const z of [-1146, -1134, -1127, -1121]) glass(west(z - 1.4, z + 1.4, -797.3), y + 1, y + 2.6);
    sign("GIO'S", wW, [-797.25, -1139.4], b.top - 1.1, 1.1, RED, '#E9E7E1', 0.1);
    plain('#A8322C'); k.box(-783.4, -1116.3, -783.3, -1115.5, y + 2.2, y + 4.2);   // the red banner over the alley
    awning(west(-1141.8, -1137, -797.3), 1.3, y + 2.6, y + 3.1, '#A8322C');
    // stalls on Curran
    for (let z = -1147.4; z <= -1126; z += 2.75) line(-803.1, z, -797.9, z);
    // pergola along the east wall, umbrellas, the white tent and the tables beside it
    const g = H(-772, -1141);
    plain('#8B6B4C');
    for (let z = -1146.6; z <= -1135.4; z += 1.12) k.box(-775.5, z - 0.07, -770.6, z + 0.07, g + 2.75, g + 2.95);
    for (const x of [-775.3, -770.9]) k.box(x - 0.07, -1147, x + 0.07, -1135, g + 2.55, g + 2.75);
    for (const z of [-1146.8, -1141, -1135.2]) { post(-770.9, z, 0.08, g - 0.3, g + 2.6); ctx.collide.addCircle(-770.9, z, 0.1, { top: g + 2.6, bottom: g - 1, id: `hemphill_14th:pergola${z}`, walkable: false }); }
    lay(K.CONC, '#B5A893', box(-775.6, -1147.5, -768.4, -1131));
    for (const [x, z] of [[-773.2, -1145], [-773.2, -1142], [-773.2, -1139]]) table(x, z, '#7C5A40', '#5E4634');
    for (const [z, c] of [[-1145.8], [-1142.6, 1], [-1139.4], [-1136.2, 1], [-1133]]) umbrella(-769.6, z, c ? '#E4DCCB' : '#B23A32');
    const t = H(-766, -1126) ;
    plain('#EDEDEA'); k.box(-767.6, -1130.4, -764, -1121.4, t + 2.6, t + 2.95); k.flat(box(-767.6, -1130.4, -764, -1121.4), t + 2.6, -1);
    for (const z of [-1130.2, -1125.9, -1121.6]) pole('tent', -764.2, z, 0.05, t + 2.6);
    lay(K.CONC, '#C2BCB0', box(-768, -1131, -761.2, -1119.4));
    for (const z of [-1129, -1126.4, -1123.8, -1121.2]) table(-762.5, z, '#E7E5DF', '#D8D6CF');
    for (let z = -1143; z <= -1112; z += 2.75) line(-756.4, z, -751, z);
  }

  // ---------------------------------------------------------------- Cafe Antico: a house with a round patio, and its annex
  {
    const ring = box(-768, -1064.4, -748.1, -1054.6), [lo, y] = under(ring), e = y + 3.3, r = y + 6, zr = -1059.5, o = 0.5;
    k.S(K.WALL, '#DEDACE', { p1: 99, p2: 1, b: [99, 0, 0, 0] }); k.prism(ring, lo - 1, e, false);
    for (const [x, s] of [[-768, -1], [-748.1, 1]]) { k.face([[x, e, -1064.4], [x, e, -1054.6], [x, r, zr]], [s, 0, 0]); }
    plain('#6F6C68');
    for (const s of [-1, 1]) {
      const zo = zr + s * 5.5, ye = e - 0.3, n = [0, 0.876, s * 0.482], q = [[-768 - o, r, zr], [-748.1 + o, r, zr], [-748.1 + o, ye, zo], [-768 - o, ye, zo]];
      k.face(q.map((p) => [p[0], p[1] + 0.12, p[2]]), n); k.face(q, n.map((v) => -v));
    }
    solid('cafe', ring, r - 0.6, lo - 1); ringWalls(ring);
    glass(north(-765.5, -762, -1064.4), y + 0.9, y + 2.5); glass(north(-756, -752.5, -1064.4), y + 0.9, y + 2.5); door(north(-760.2, -758, -1064.4), y + 0.05);
    for (const z of [-1061.6, -1057.4]) glass(west(z - 1, z + 1, -768), y + 0.9, y + 2.5);
    sign('CAFE ANTICO', west(-1064, -1055, -768), [-768, zr], y + 3.1, 0.8, DARK, '#DEDACE');
    lay(K.ASPH, '#BDB5A4', pairs([-750, -1084.6, -750.4, -1072.4, -777, -1072.4, -783.3, -1084.6]));   // the gravel lot
    const c = [-761.5, -1069], arc = Array.from({ length: 13 }, (_, i) => [c[0] + 8.5 * Math.cos(Math.PI + i * Math.PI / 12), c[1] + 1.6 + 5 * Math.sin(Math.PI + i * Math.PI / 12)]);
    lay(K.CONC, '#A8A08F', [...arc, [-753, -1064.5], [-770, -1064.5]], 0.12);
    for (const [x, z] of [[-766, -1069.4], [-761.5, -1070.2], [-757, -1069.2]]) umbrella(x, z, '#2F3230', 1.5);
    house('annex', pairs([-739.1, -1082.1, -739.3, -1056.9, -746.5, -1057, -746.4, -1065.8, -748.2, -1065.9, -748.1, -1082.2]), 4.5, '#C9C6BC', { cap: '#EDEDEA', roof: '#EDEDEA', lip: 0.15 });
  }

  // ---------------------------------------------------------------- Shell: ribbed canopy on six columns, four pump islands, the shop
  {
    const O = [-903.1, -1235], U = [-0.261, -0.965], V = [0.965, -0.261], L = 24.9, W = 5.55;   // U along the canopy (north by west), V to its right
    const P = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v], y = H(-906.5, -1247), top = y + 5.5, r = Math.atan2(V[0], V[1]);
    const slab = [P(0.1, -W), P(L, -W), P(L, W), P(0.1, W)], bar = (u0, v0, u1, v1, h0, h1, w) => { const [a, b] = [P(u0, v0), P(u1, v1)], h = (h0 + h1) / 2; k.beam([a[0], h, a[1]], [b[0], h, b[1]], w, h1 - h0); };
    k.S(K.METAL, '#B9B7AE'); k.prism(slab, top - 0.75, top - 0.15); k.flat(slab, top - 0.75, -1);
    plain('#A85B32'); for (let v = -W + 0.6; v < W; v += 1.45) bar(0.1, v, L, v, top - 0.16, top - 0.03, 0.12);
    plain('#E3C14A'); for (const v of [-W, W]) bar(0, v, L, v, top - 0.8, top, 0.12);
    for (const u of [0.1, L]) bar(u, -W, u, W, top - 0.8, top, 0.12);
    for (const u of [7, 13.4, 23.4]) for (const s of [-1, 1]) {   // columns and pumps stand between the lanes
      const [cx, cz] = P(u, s * 4.3), [x, z] = P(u, s * 2.1), g = H(x, z), id = `${u},${s}`;
      plain('#D5D3CB'); k.box(cx - 0.14, cz - 0.14, cx + 0.14, cz + 0.14, g - 0.5, top - 0.75, false); ctx.collide.addCircle(cx, cz, 0.2, { top: top - 0.8, bottom: g - 1, id: `hemphill_14th:column${id}`, walkable: false });
      plain('#C9C5BA'); k.rbox(x, z, 0.5, 1.5, r, g - 0.2, g + 0.2);
      plain('#E9E7E0', { p1: 0.4 }); k.rbox(x, z, 0.26, 0.5, r, g + 0.2, g + 1.5); plain('#C23B2E'); k.rbox(x, z, 0.28, 0.52, r, g + 1.45, g + 1.9);
      ctx.collide.addCircle(x, z, 0.6, { top: g + 1.9, bottom: g - 1, id: `hemphill_14th:pump${id}`, walkable: false });
    }
    const b = house('shell', pairs([-893.9, -1237.3, -891.5, -1227.8, -893.9, -1227.2, -893.1, -1224.1, -906.9, -1220.7, -907.6, -1223.3, -909.3, -1222.9, -911.8, -1232.8]), 4.2, '#D6CFC0', { cap: '#E3C14A', roof: '#A29A8C', units: [[-902, -1227], [-898, -1226.4]] });
    const w = (t0, t1) => part([[-911.8, -1232.8], [-893.9, -1237.3]], t0, t1);
    glass(w(0.05, 0.4), b.y + 0.6, b.y + 2.7); glass(w(0.56, 0.95), b.y + 0.6, b.y + 2.7); door(w(0.43, 0.53), b.y + 0.05);
    sign('SHELL', [P(0, -5), P(0, 5)], P(L, 0), top - 0.85, 0.9, RED, '#E3C14A', 0.1);   // on the fascia towards 14th
    const s = [-919.2, -1266.6], g = H(...s);
    plain('#8F8A80'); for (const x of [-0.9, 0.9]) pole('price', s[0] + x, s[1], 0.12, g + 3.1);
    plain('#E9E7E0', { p1: 0.5 }); k.box(s[0] - 1.8, s[1] - 0.2, s[0] + 1.8, s[1] + 0.2, g + 3, g + 6.2);
    for (const q of [north(0, 1, 0), south(0, 1, 0)]) sign('SHELL', q, s, g + 5, 0.9, RED, '#E9E7E0', 0.23);
    plain('#3C3F41'); for (const z of [-0.23, 0.23]) k.box(s[0] - 1.4, s[1] + z - 0.01, s[0] + 1.4, s[1] + z + 0.01, g + 3.4, g + 4.7);
  }

  // ---------------------------------------------------------------- fast food on Northside
  {   // Burger King: entrance and stalls on the south side, the drive-through round the north
    const b = house('burger', pairs([-904.4, -1193.5, -904.4, -1192.5, -896.6, -1192.3, -896.6, -1193.5, -892.3, -1193.4, -892.4, -1189.9, -889.6, -1189.8, -889.7, -1186.3, -894.3, -1186.7, -894.4, -1182.3, -906.9, -1182.6, -906.9, -1183.6, -909.8, -1185, -912.3, -1183, -920.1, -1183.1, -920.1, -1192.3, -911.3, -1192, -911.3, -1193.6]), 4.6, '#B79F84', { cap: '#8E2F28', band: 0.9, roof: '#D8D6CF', units: [[-915.5, -1188.5], [-903, -1188.6], [-898.5, -1186], [-899.4, -1190.5]] }), y = b.y + 0.05;
    glass(west(-1191.6, -1183.8, -920.1), y + 0.7, y + 2.7); glass(south(-919.6, -912.9, -1183.1), y + 0.7, y + 2.7); glass(south(-906, -898.6, -1182.5), y + 0.7, y + 2.7);
    door(south(-898, -895.6, -1182.35), y); glass(north(-903, -900.4, -1192.4), y + 1, y + 2.2);
    sign('BURGER KING', west(-1192.3, -1183.1, -920.1), [-920.1, -1187.7], b.top - 0.88, 0.86, WHITE, '#8E2F28'); sign('BURGER KING', south(-906.9, -894.4, -1182.45), [-900.6, -1182.45], b.top - 0.88, 0.86, WHITE, '#8E2F28');
  }
  {   // Krystal, with the red lane round it
    const b = house('krystal', pairs([-961.6, -1247.1, -961.4, -1237.9, -971.5, -1237.7, -971.5, -1237.1, -974.8, -1237, -974.8, -1238.3, -985.9, -1238, -986.1, -1246.4, -973.6, -1246.6, -973.6, -1248, -969.1, -1248.1, -969, -1246.9]), 4, '#E2DFD6', { cap: '#B5352F', band: 0.8, roof: '#DAD8D0', units: [[-981, -1243], [-977, -1242], [-972, -1243]] }), y = b.y + 0.05;
    glass(east(-1245.8, -1239, -961.5), y + 0.7, y + 2.7); glass(south(-970.8, -962.5, -1237.8), y + 0.7, y + 2.7); door(north(-967.4, -965.2, -1246.98), y); glass(north(-984, -981, -1246.4), y + 1, y + 2.2);
    sign('KRYSTAL', east(-1247, -1238, -961.5), [-961.5, -1242.5], b.top - 0.78, 0.76, WHITE, '#B5352F'); sign('KRYSTAL', north(-973.6, -969.1, -1248.05), [-971.3, -1248.05], b.top - 0.78, 0.76, WHITE, '#B5352F');
    const red = '#B5605F', x0 = -996.6, x1 = -954.2, z0 = -1258.4, z1 = -1233.3, R = 6, q = 3.6;   // outer edge, corner, lane width
    for (const r of [[x0 + R, z0, x1 - R, z0 + q], [x0 + R, z1 - q, x1 - R, z1], [x0, z0 + R, x0 + q, z1 - R], [x1 - q, z0 + R, x1, z1 - R]]) lay(K.ASPH, red, box(...r), 0.18);
    for (const [cx, cz, t] of [[x1 - R, z1 - R, 0], [x0 + R, z1 - R, 1], [x0 + R, z0 + R, 2], [x1 - R, z0 + R, 3]]) for (let i = 0; i < 4; i++) {
      const p = (r, j) => [cx + r * Math.cos((t + j / 4) * Math.PI / 2), cz + r * Math.sin((t + j / 4) * Math.PI / 2)];
      lay(K.ASPH, red, [p(R - q, i), p(R, i), p(R, i + 1), p(R - q, i + 1)], 0.18);
    }
  }
  {   // Cook Out: its red walls stand on steel frames 3 m above the roof
    const r = pairs([-967.1, -1171.7, -979.3, -1172, -978.9, -1195.6, -966.6, -1195.3]), b = house('cookout', r, 4.1, '#D8D4CA', { cap: '#D8D4CA', roof: '#E4E2DA', units: [[-975.6, -1188], [-969.8, -1188], [-975, -1179.5], [-970, -1176]] }), y = b.y + 0.05, top = b.y + 7, n = r.length;
    const out = pairs(inset(r.flat(), -0.35)), hang = (i, t) => { const w = [out[i], out[(i + 1) % n]]; return [w, part(w, t, t)[0]]; }, red = '#B23338';
    plain(red);
    out.forEach((a, i) => { const c = out[(i + 1) % n]; k.wall(a[0], a[1], c[0], c[1], b.y + 3.2, top); k.wall(c[0], c[1], a[0], a[1], b.y + 4.1, top); });
    const thick = pairs(inset(out.flat(), 0.2)); out.forEach((a, i) => { const j = (i + 1) % n, c = out[j]; k.face([[a[0], top, a[1]], [c[0], top, c[1]], [thick[j][0], top, thick[j][1]], [thick[i][0], top, thick[i][1]]], [0, 1, 0]); });
    plain('#7C3A38'); for (let z = -1194; z < -1172; z += 2.4) for (const [x, s] of [[-967, -1], [-978.8, 1]]) k.beam([x, top - 0.3, z], [x + s * 1.5, b.top - 0.4, z], 0.08);
    glass(east(-1194, -1187, -966.85), y + 0.8, y + 2.6); glass(east(-1182, -1176, -966.9), y + 0.8, y + 2.6); door(east(-1185.8, -1183.4, -966.88), y); glass(west(-1186, -1183, -979.1), y + 1, y + 2.2);
    ringWalls(out); sign('COOK OUT', ...hang(3, 0.5), b.y + 4, 2.2, WHITE, red); sign('COOK OUT', ...hang(2, 0.5), b.y + 4.2, 1.9, WHITE, red);
  }
  {   // Waffle House
    const b = house('waffle', pairs([-913, -1112.4, -889.1, -1112.6, -889, -1104.3, -912.9, -1104.1]), 4.2, '#A98B6C', { cap: '#E0B93A', band: 1, roof: '#CFCDC5', units: [[-906, -1108.5], [-895, -1108.5]] }), y = b.y + 0.05;
    glass(west(-1111.4, -1105.2, -912.95), y + 0.8, y + 2.8); glass(south(-911.8, -904, -1104.1), y + 0.8, y + 2.8); door(south(-903, -900.8, -1104.15), y); glass(south(-899.8, -893, -1104.2), y + 0.8, y + 2.8);
    sign('WAFFLE HOUSE', south(-913, -889, -1104.15), [-901, -1104.15], b.top - 0.98, 0.96, DARK, '#E0B93A'); sign('WAFFLE HOUSE', west(-1112.4, -1104.1, -912.97), [-912.97, -1108.2], b.top - 0.95, 0.85, DARK, '#E0B93A');
  }
  {   // McDonald's of 2025, on a new light lot; the old building burned in March 2024
    for (const r of [[-914, -1150, -842.5, -1150, -831, -1126.4, -831.5, -1121, -835, -1117.5, -913.5, -1117.5], [-914, -1157, -862, -1157, -858, -1150, -914, -1150]]) lay(K.ASPH, '#BDB8AC', pairs(r));
    for (const r of [[-907.8, -1141, -905.6, -1133.4, -903, -1131, -903, -1136, -906.6, -1141], [-863.2, -1142.6, -860.6, -1140.6, -859, -1137, -860.4, -1132, -863.2, -1130.6],
      [-855.6, -1142, -853, -1140.4, -851, -1136.4, -851.2, -1131.4, -853, -1130, -854.4, -1133], [-839.4, -1136.4, -836.8, -1139.2, -831.8, -1129.4, -836.6, -1129.6, -839, -1132]]) {
      const bed = pairs(r); lay(K.PLAIN, '#6F6445', bed, 0.12); curb(k, H, [...bed, bed[0]], '#CFCBC0', 0.22);
    }
    const wall = '#5E5953', cap = '#E8E6DF', a = house('mcdonalds', box(-899.3, -1144, -888.3, -1130), 5, '#8A6A4C', { cap, roof: '#EDEDEA', band: 0.5 }), y = a.y + 0.05, b = house('mcdonalds2', box(-888.3, -1143.6, -863.8, -1130.4), 4.5, wall, { y: a.y, cap, roof: '#EDEDEA', band: 0.5, units: [[-874, -1139.6, 3, 2], [-874.6, -1135, 2.4, 2], [-868.4, -1136, 2.2, 2], [-885.8, -1136.6, 1.4, 3]] });
    glass(west(-1142.6, -1131.4, -899.3), y + 0.4, y + 3.1); glass(south(-898.6, -893.6, -1130), y + 0.4, y + 3.1); door(south(-892.6, -890.2, -1130), y); glass(north(-898.4, -890, -1144), y + 0.8, y + 3);
    for (const x of [-884, -877.5]) glass(south(x - 1.1, x + 1.1, -1130.4), y + 1, y + 2.3, 1.1);
    plain(cap); k.box(-889.4, -1130, -886.6, -1128.8, y + 2.9, y + 3.15);
    sign("McDONALD'S", west(-1144, -1130, -899.3), [-899.3, -1137], a.top - 1.5, 1, WHITE, '#8A6A4C'); sign("McDONALD'S", south(-899, -864, -1130.35), [-876, -1130.35], b.top - 1.5, 0.95, WHITE, wall);
    stalls(-884, -866, 3, -1124, -1118.2); for (const [x, z] of [[-852.6, -1138.6], [-851.8, -1132.8]]) { const g = H(x, z); plain('#2C2F31'); pole('menu', x, z, 0.07, g + 2.6); plain('#2C2F31', { p1: 0.5 }); k.box(x - 0.08, z - 0.7, x + 0.08, z + 0.7, g + 0.9, g + 2.1); }
  }

  // ---------------------------------------------------------------- 558 and 568 14th Street: lamps and an estate agent in two old buildings
  {
    const y = H(-790, -1256), opt = { y, units: [[-789.6, -1247.2]] };
    const A = house('568', box(-799.5, -1251.9, -779.2, -1239.5), 7, '#7A4034', { ...opt, cap: '#B9A99A', roof: '#A9A69D' });
    for (const s of [0.5, 3.75]) { glass(north(-798.4, -780.2, -1251.9), y + s + 0.7, y + s + 2.5, 1.65); glass(west(-1250.8, -1240.6, -799.5), y + s + 0.7, y + s + 2.5, 1.7); glass(south(-798.4, -780.2, -1239.5), y + s + 0.7, y + s + 2.5, 1.65); }
    door(north(-791, -788.6, -1251.96), y);
    // the beige one: rounded corners to the street, a maroon band under the roof
    const c = (cx, cz, t) => [0, 1, 2, 3].map((i) => [cx + 2.4 * Math.cos((t + i / 3) * Math.PI / 2), cz + 2.4 * Math.sin((t + i / 3) * Math.PI / 2)]);
    const ring = [...c(-776.8, -1251.7, 2), ...c(-754.1, -1251.7, 3), [-751.7, -1242], [-749.6, -1238.6], [-751, -1236.2], [-756.6, -1235.8], [-756.5, -1212.1], [-761.1, -1212], [-761.1, -1203.5], [-769, -1203.4], [-769, -1235.9], [-779.2, -1235.8]];
    const B = house('558', ring, 9.2, '#CFC8BB', { y, cap: '#E6E3DB', roof: '#57544F', units: [[-776, -1239.4], [-767.6, -1238.6], [-763, -1245], [-763, -1223], [-763, -1217]] });
    plain('#6E3B40'); ring.forEach((p, i) => { if (i < 8) pane([p, ring[i + 1]], B.top - 2.2, B.top - 1.05, 0.04); }); pane([ring[17], ring[0]], B.top - 2.2, B.top - 1.05, 0.04);
    for (const s of [1, 4.2]) { for (const x of [-772.6, -767.2, -761.8, -757]) glass(north(x - 1.3, x + 1.3, -1254.1), y + s, y + s + 1.9, 1.3); for (const z of [-1249.6, -1245]) glass(east(z - 1.1, z + 1.1, -751.7), y + s, y + s + 1.9, 1.1); for (const z of [-1231, -1225, -1219]) glass(east(z - 1.6, z + 1.6, -756.55), y + s, y + s + 1.9, 1.6); }
    sign('MASTERPIECE LIGHTING', north(-777, -754, -1254.1), [-765.4, -1254.1], B.top - 2.1, 0.95, WHITE, '#6E3B40');
    const y2 = H(-788, -1226), C = house('558rear', box(-803, -1223.8, -771.5, -1182.2), 5.8, '#8B5142', { y: y2, cap: '#E9E8E3', roof: '#EDEDE8', units: [[-796, -1213], [-800, -1193], [-781.5, -1193]] });
    for (const z of [-1218, -1210, -1202, -1194]) glass(west(z - 2, z + 2, -803), C.y + 2.4, C.y + 4.2, 1);
    // the front lot lies higher than the street, behind a low wall
    lay(K.ASPH, '#48494B', pairs([-803.2, -1268.2, -738.6, -1268.2, -738.6, -1255, -803.2, -1255]));
    for (const [x0, x1] of [[-803, -785.2], [-779.6, -774.2]]) { const u = under(box(x0, -1269, x1, -1268.6)); k.S(K.CONC, '#A9A498'); k.box(x0, -1269, x1, -1268.6, u[0] - 0.4, u[2] + 0.45); solid(`wall${x0}`, box(x0, -1269, x1, -1268.6), u[2] + 0.45, u[0] - 1, false); }
    for (let x = -800.4; x < -787; x += 3.2) line(x, -1262.4, x + 2.4, -1267.6);
    stalls(-763.6, -742, 2.75, -1267.8, -1262.4); stalls(-798.6, -782, 2.75, -1258.6, -1252.4);
    const t = [-766.2, -1264.6], g = H(...t);   // the lit sign by the entrance
    plain('#E6E3DB', { p1: 0.5 }); k.box(t[0] - 0.35, t[1] - 1, t[0] + 0.35, t[1] + 1, g - 0.2, g + 2.6); solid('totem', box(t[0] - 0.35, t[1] - 1, t[0] + 0.35, t[1] + 1), g + 2.6, g - 1, false);
  }
  {   // the old shop under ivy: its bank and block wall on the sidewalk, a shingle roof with a gable to the street
    const bank = box(-831.2, -1269.5, -814.4, -1266.4), g = under(bank), y = g[2] + 1.2, e = y + 3.3, r = e + 2.5, xr = -827.4, wall = '#A9AAA4';
    k.S(K.CONC, '#4C4B48'); k.box(-831.2, -1269.5, -814.4, -1269.2, g[0] - 0.5, g[2] + 0.45);
    k.S(K.BUSH, '#4E6B33');
    k.face([[-831.2, g[2] + 0.4, -1269.2], [-814.4, g[2] + 0.4, -1269.2], [-814.4, y + 0.5, -1267.6], [-831.2, y + 0.5, -1267.6]], [0, 0.66, -0.75]);
    k.face([[-831.2, y + 0.5, -1267.6], [-814.4, y + 0.5, -1267.6], [-814.4, y + 0.5, -1266.3], [-831.2, y + 0.5, -1266.3]], [0, 1, 0]);
    for (const [x, s] of [[-831.2, -1], [-814.4, 1]]) k.face([[x, g[0] - 0.5, -1269.2], [x, g[2] + 0.4, -1269.2], [x, y + 0.5, -1267.6], [x, y + 0.5, -1266.3], [x, g[0] - 0.5, -1266.3]], [s, 0, 0]);
    solid('bank', bank, y + 0.5, g[0] - 1, false);
    const main = box(-830, -1266.4, -818.2, -1250.5), lo = under(main)[0] - 1;
    k.S(K.WALL, wall, { p1: 99, p2: 1, b: [99, 0, 0, 0] }); k.prism(main, lo, e, false);
    for (const [z, s] of [[-1266.4, -1], [-1250.5, 1]]) k.face([[-830, e, z], [-818.2, e, z], [xr, r, z]], [0, 0, s]);
    k.S(K.BUSH, '#8A7F74');   // weathered shingles
    for (const [x, s] of [[-830.3, -1], [-817.9, 1]]) { const n = [s * 2.5, Math.abs(x - xr)], l = Math.hypot(...n); for (const q of [1, -1]) k.face([[xr, r + 0.1 * q, -1266.8], [xr, r + 0.1 * q, -1250.2], [x, e - 0.05 + 0.1 * q, -1250.2], [x, e - 0.05 + 0.1 * q, -1266.8]], [n[0] / l * q, n[1] / l * q, 0]); }
    solid('ivy', main, r - 0.8, lo);
    house('ivy2', box(-818.2, -1265.3, -813.1, -1256.3), 3.1, wall, { y, cap: '#DEDCD5', roof: '#E4E3DD' }); house('ivy3', box(-829.9, -1250.5, -813.2, -1244.9), 3.1, wall, { y, cap: '#DEDCD5', roof: '#E4E3DD' });
    plain('#6C6D69'); for (const x of [-822.6, -820]) pane(north(x - 0.6, x + 0.6, -1266.4), y + 1, y + 2.3); pane(north(-828.8, -827, -1266.4), y + 1, y + 2.4);   // blocked-up windows
    k.S(K.BUSH, '#7B7A5E'); pane(north(-830, -825.6, -1266.4), y - 0.5, y + 1.3, 0.03); pane(west(-1262, -1252, -830), lo, y + 2.2, 0.03);
  }
  lay(K.ASPH, '#4F5051', pairs([-876.6, -1268, -850.4, -1268, -850.4, -1234.6, -860.8, -1234.6]));   // the empty corner lot
  for (let z = -1264; z < -1240; z += 2.9) line(-856, z, -851, z, '#B79A3E');

  // ---------------------------------------------------------------- the triangle between Northside and Hemphill
  {
    const b = house('triangle', pairs([-922.8, -1300, -918.5, -1300.1, -918.4, -1295.8, -922.7, -1295.6]), 3.5, '#8E8C86', { cap: '#55534F', roof: '#3F3E3C', units: [[-920.6, -1297.8, 2.6, 2.6]] });
    door(south(-921.8, -919.8, -1295.7), b.y + 0.05);
    lay(K.CONC, '#B7B2A6', [[-922.9, -1316], [-921.2, -1315.4], [-911.6, -1294.6], [-922.9, -1294.6]], 0.1);
    lay(K.GRASS, '#6B9A45', pairs([-922.9, -1294.6, -911, -1294.6, -908.9, -1289.6, -922.9, -1289.6]));
    const g = H(-916.6, -1292), y0 = g + 3.2, y1 = y0 + 5.6, z = -1291.2;
    plain('#5B5D5C'); for (const x of [-921, -916.5, -912]) { pole('board', x, z - 0.5, 0.16, y1 - 0.4); pole('brace', x + 0.01, z - 2.6, 0.12, y0 + 1); k.beam([x, y1 - 0.6, z - 0.5], [x, y0 + 0.9, z - 2.6], 0.14); }
    k.box(-922.6, z - 0.9, -910.4, z - 0.2, y0 - 0.3, y0 - 0.15);
    plain('#8D8F8C'); k.box(-922.5, z - 0.25, -910.5, z, y0, y1);
    plain('#2C4A63', { p1: 0.25 }); pane(south(-922.3, -910.7, z), y0 + 0.2, y1 - 0.2, 0.03);
    sign('HOME PARK', south(-922.3, -910.7, z), [-916.5, z], y0 + 1.8, 1.45, WHITE, '#2C4A63', 0.06);
  }

  // ---------------------------------------------------------------- the substation north of 16th Street
  const yard = [[[-937, -1517], [-928.4, -1452.2], [-898.8, -1455.8], [-888.4, -1530.4], [-923.2, -1524.6]], [[-897.1, -1447.4], [-861.6, -1451.2], [-856.3, -1467.4], [-864.9, -1535.4], [-888.4, -1530.4], [-898.8, -1455.8]]];   // gravel inside the fence
  for (const q of yard) { lay(K.ASPH, '#A9A59A', q, 0.07); ctx.treeless.push(new Float32Array(q.flat())); }
  for (const z of [-1484.8, -1495]) {
    const x = -880.6, g = under(box(x - 2.2, z - 1.6, x + 2.2, z + 1.6))[2];
    k.S(K.CONC, '#B5B1A7'); k.box(x - 3, z - 2.4, x + 3, z + 2.4, g - 1, g + 0.2);
    k.S(K.METAL, '#8F9693'); k.box(x - 1.8, z - 1.2, x + 1.8, z + 1.2, g + 0.2, g + 3.1); k.box(x - 2.5, z - 1, x - 1.8, z + 1, g + 0.6, g + 2.7); k.box(x + 1.8, z - 1, x + 2.5, z + 1, g + 0.6, g + 2.7);
    plain('#6E5B4E'); for (const d of [-1, 0, 1]) post(x + d, z, 0.13, g + 3.1, g + 4.3);
    solid(`transformer${z}`, box(x - 2.5, z - 1.2, x + 2.5, z + 1.2), g + 3.1, g - 1, false);
  }
  for (const [x, z, ux, uz] of PORTALS) {
    const g = H(x, z); plain('#8E9492');
    for (const d of [-4, 4]) pole(`portal${d}`, x + ux * d, z + uz * d, 0.2, g + 11);
    k.box(x - 4.3 * ux - 0.2 * uz, z - 4.3 * uz - 0.2 * ux, x + 4.3 * ux + 0.2 * uz, z + 4.3 * uz + 0.2 * ux, g + 9.6, g + 10);
  }

  // big bare trees round Antico and the cafe, small ones between Hemphill and Curran: [x, z, species, scale]
  const trees = [-784.4, -1099.6, 0, 1.05, -774.2, -1095.2, 0, 0.9, -788.6, -1103.4, 0, 0.8, -770, -1152, 0, 1, -757, -1151.6, 0, 0.9, -776, -1091, 0, 1.1, -763, -1090.6, 0, 1, -752, -1091, 0, 0.9,
    -735.5, -1066, 0, 1.1, -824.6, -1157.6, 0, 0.7, -829, -1166.8, 0, 0.75, -820.4, -1149.4, 0, 0.7];
  ctx.anchors.landmarkTrees = Float32Array.from([...(ctx.anchors.landmarkTrees || []), ...trees]);
  for (const r of [box(-797, -1113.6, -751, -1097), box(-798, -1149, -761, -1114), box(-786, -1088, -748, -1053), box(-917, -1153, -829, -1117), box(-804, -1269.6, -738, -1182), box(-832, -1269.6, -813, -1244), box(-922, -1268, -888, -1220), box(-926, -1303, -908, -1288), box(-998, -1262, -953, -1232)]) ctx.treeless.push(new Float32Array(r.flat()));
}

// Wooden poles behind the sidewalks of 14th Street and Hemphill, and the power company's 115 kV line past the SCC. Places
// from the aerial and OSM, heights by eye.
const WOOD = {
  south: [[-853.5, -1270.6], [-842, -1270.3], [-821, -1269.85], [-799.5, -1269.5], [-764.3, -1269.5], [-744, -1269.5], [-723, -1269.8], [-690, -1269.8], [-656, -1269.8]],
  north: [[-869.5, -1288.5], [-831, -1288.1], [-792.3, -1288], [-752, -1288.1]],
  hemphill: [[-890, -1250.3], [-864.2, -1240.7], [-848.3, -1208.7], [-832.5, -1176.7], [-822.1, -1155.7], [-813, -1139], [-796.1, -1103.6], [-779.9, -1072.6], [-764.2, -1040.7]],
};
const STEEL = [
  [[-1022.7, -1289.5], [-951.2, -1290.8], [-919.2, -1380.8], [-916.6, -1490.1]],
  [[-903.2, -1472.2], [-822.9, -1480.5], [-720.9, -1385.5], [-714.3, -1292.6], [-618.3, -1288]],
];
const PORTALS = [[-916.6, -1490.1, 1, 0], [-903.2, -1472.2, 0, 1]], GHOST = -720.9;   // where the line ends, and the way the beam there runs; a pole on the Baja course: seen, but not solid

let wires = null;

export async function build(ctx) {
  const k = kit(ctx), H = ctx.heightAt, PLAIN = 0;
  const stand = (x, z, r, h, hex) => { const g = H(x, z); k.S(PLAIN, hex); k.prism(Array.from({ length: 6 }, (_, i) => [x + r * Math.cos(i * Math.PI / 3), z + r * Math.sin(i * Math.PI / 3)]), g - 0.4, g + h); if (x !== GHOST) ctx.collide.addCircle(x, z, r, { top: g + h, bottom: g - 1, id: `hemphill_14th:pole${x}`, walkable: false }); return g + h; };
  // a wire from a to b that hangs through by 2.5 % of its length
  const wire = (a, b, w) => {
    const sag = Math.hypot(b[0] - a[0], b[2] - a[2]) * 0.025, at = (t) => a.map((v, i) => v + (b[i] - v) * t - (i === 1 ? 4 * sag * t * (1 - t) : 0));
    for (let i = 0; i < 5; i++) k.beam(at(i / 5), at((i + 1) / 5), w);
  };
  // side: unit vector across a line of poles at pole i
  const side = (l, i) => { const a = l[Math.max(i - 1, 0)], b = l[Math.min(i + 1, l.length - 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; };
  // where wire j ties on at pole i: at an arm, or beside the others on the beam of a portal
  const tie = (l, tops, i, [s, dy], j) => {
    const [x, z] = l[i], [sx, sz] = side(l, i), p = PORTALS.find((q) => q[0] === x), d = [2.8, -2.8, 0][j];
    return p ? [x + p[2] * d, tops[i], z + p[3] * d] : [x + sx * s, tops[i] + dy, z + sz * s];
  };
  const string = (l, tops, ties, w) => { for (let i = 1; i < l.length; i++) ties.forEach((t, j) => wire(tie(l, tops, i - 1, t, j), tie(l, tops, i, t, j), w)); };
  for (const [row, l] of Object.entries(WOOD)) {
    const tops = l.map(([x, z], i) => {
      const top = stand(x, z, 0.16, row === 'north' ? 9.5 : 11.5, '#7C6650'), [sx, sz] = side(l, i);
      if (row === 'north') { k.S(PLAIN, '#9DA1A0'); k.box(x - 0.1, z + 0.1, x + 0.1, z + 0.28, H(x, z) - 0.2, top - 5.5); return top; }
      k.beam([x - sx * 1.2, top - 0.5, z - sz * 1.2], [x + sx * 1.2, top - 0.5, z + sz * 1.2], 0.12);
      if (i % 2) { k.S(PLAIN, '#8E9290'); k.box(x - 0.28, z + 0.16, x + 0.28, z + 0.7, top - 2.6, top - 1.5); }   // transformer
      if (row === 'south') { k.S(PLAIN, '#A9ADAC'); k.beam([x, top - 3, z], [x, top - 2.5, z - 2.8], 0.07); k.box(x - 0.14, z - 3.5, x + 0.14, z - 2.7, top - 2.6, top - 2.44); }   // lamp over the road
      return top;
    });
    k.S(PLAIN, '#2B2C2E');
    string(l, tops, row === 'north' ? [[0, -0.2]] : [[-1.1, -0.4], [0, 0], [1.1, -0.4]], 0.03);
    if (row !== 'north') string(l, tops, [[0.18, -4.2]], 0.07);
  }
  for (const l of STEEL) {
    const tops = l.map(([x, z], i) => {
      if (PORTALS.some((p) => p[0] === x)) return H(x, z) + 9.8;
      const top = stand(x, z, 0.32, 22, '#8C8E8B'), [sx, sz] = side(l, i);
      for (const [s, dy] of [[1.7, -0.6], [-1.7, -2.4], [1.7, -4.2]]) k.beam([x, top + dy - 0.3, z], [x + sx * s, top + dy, z + sz * s], 0.14);
      return top;
    });
    k.S(PLAIN, '#3A3C3E');
    string(l, tops, [[1.7, -0.65], [-1.7, -2.45], [1.7, -4.25]], 0.04);
  }
  wires = k.mesh(ctx.look.litMaterial({ vertexColors: true }));
  for (const a of ['aA', 'aB']) wires.geometry.deleteAttribute(a);
  const group = new ctx.THREE.Group();
  group.add(wires);
  return group;
}

// One draw call near by, none from afar, where a pole is a pixel wide.
export function update(dt, ctx) {
  const c = ctx.camera.position;
  if (wires) wires.visible = Math.hypot(c.x + 840, c.z + 1270) < 550;
}
