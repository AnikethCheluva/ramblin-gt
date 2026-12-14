// The Downtown Connector (I-75/85) through Midtown, 14th Street to south of North Avenue. Research: research/connector.md.
// The terrain under the motorway is carved by src/core/trench.js before the ground is built (same owner); the road
// surface and the bridge decks are drawn by ground.js on that carved terrain. This file adds what the 5 m grid cannot
// show: vertical retaining walls where the cut is steep (cast-in-place panels, buff ashlar MSE blocks near 14th),
// coping, chain-link or black picket fence on top, Jersey barriers at the wall foot, the tall median barrier (a
// retaining wall where the NB lanes run higher south of North Ave), twin-arm median lights, high masts near 14th,
// median piers under the decks, green overhead signs (plain text, no shields) on the bridge fascias and two gantries,
// and the whole 17th Street Bridge north of the trench (bridge17). Three draw calls: concrete and metal (kinds painted in the shader), fences (cut out), signs (canvas atlas).
import { trenchWays, FOOT, B17_LINE, B17_HALF, b17Y } from '../core/trench.js';
import { trafficRows } from '../modules/highway.js';
import { hasLane, laneAt, halfAt } from '../core/roadbeds.js';
import { RECT } from '../regions/downtown.data.js';
import { breathe } from '../core/breathe.js';

export const meta = {
  key: 'connector',
  name: 'Downtown Connector (I-75/85)',
  // The 17th Street Bridge's ways (built here, see bridge17): the four carriageways, the two sidewalks and the
  // crosswalk at the I-75 ramp signal (all bridge=yes, so ground.js would otherwise build them as decks/footbridges).
  osmIds: ['w112508108', 'w26786744', 'w963897075', 'w1452444264',
    'w636143630', 'w1354310196', 'w1354310197', 'w636143784', 'w1354310195'],
  // In the open trench south of the 5th St bridge: the UI names a big landmark by a 40 m circle round its anchor, and on
  // the deck itself the Fifth Street Bridge landmark should win.
  anchor: [612, -160],
  facts: [
    'I-75 and I-85 share about 14 lanes through Midtown',
    'Officially the James Wendell George Parkway',
    'The 5th Street Bridge (2006) is a 68 m wide plaza with lawns',
    'The road runs 6 to 10 m below the cross streets',
  ],
};

// Shader kinds (aK.x).
const PLAIN = 0, WALL = 1, MSE = 2, COPING = 3, BARRIER = 4, TOPG = 5, LAMP = 6, ASPH = 7, CHAIN = 8, PICKET = 9, DECK = 10;

// Signs (plain text, research/connector.md "Signage"). Lines: [text, size]; tab: small panel above; band: yellow strip.
const SIGNS = [
  { tab: 'LEFT  EXIT 251B', lines: [['I-85 NORTH', 1], ['Greenville', 1.15], ['3 LEFT LANES', 0.75]] },
  { lines: [['I-75 NORTH', 1], ['Marietta', 1.15], ['Chattanooga', 1.15], ['3 RIGHT LANES', 0.75]] },
  { tab: 'EXIT 250', lines: [['10th St', 1.2], ['14th St', 1.2], ['Georgia Tech', 1.2], ['EXIT 1/2 MILE', 0.75]] },
  { tab: 'LEFT  HOV EXIT', lines: [['Williams', 1.2], ['Street', 1.2], ['1/2 MILE', 0.8]] },
  { lines: [['SOUTH', 0.85], ['I-75  I-85', 1.1], ['Macon', 1.15], ['Montgomery', 1.15]] },
  { tab: 'EXIT 249D', lines: [['North Ave', 1.2], ['Georgia Tech', 1.2]], band: 'EXIT ONLY' },
  { tab: 'LEFT  HOV EXIT', lines: [['I-75 NORTH', 1.1], ['1/2 MILE', 0.8]] },
  { tab: 'LEFT  EXIT 251B', lines: [['I-85 NORTH', 1], ['TO GA 400', 0.8], ['Greenville', 1.15]], band: 'EXIT ONLY' },
  { lines: [['I-75 NORTH', 1], ['Marietta', 1.15], ['Chattanooga', 1.15]] },
  { tab: 'EXIT 251A', lines: [['17th St', 1.2], ['Midtown', 1.2], ['1/4 MILE', 0.8]] },
  { tab: 'EXIT 249C', lines: [['Williams St', 1.05], ['GWCC / Aquarium', 0.9], ['Mercedes-Benz Stadium', 0.75]], band: 'EXIT ONLY' },
  { tab: 'EXIT 248C', lines: [['Freedom Pkwy', 1.05], ['Carter Center', 1.05]], band: 'EXIT ONLY' },
  { tab: 'LEFT  HOV EXIT', lines: [['Williams', 1.2], ['Street', 1.2], ['1 MILE', 0.8]] },
  { lines: [['NORTH', 0.85], ['I-75  I-85', 1.1], ['Marietta', 1.15], ['Greenville', 1.15]] },
  { tab: 'EXIT 249D', lines: [['North Ave', 1.2], ['Georgia Tech', 1.2], ['1 MILE', 0.8]] },
  { white: true, lines: [['SPEED', 1], ['LIMIT', 1], ['55', 2.1]] },
  { tab: 'LEFT  HOV EXIT', lines: [['Williams', 1.2], ['Street', 1.2]] },
  { tab: 'HOV LANE', lines: [['SOUTH', 0.85], ['I-75  I-85', 1.1]] },
  { tab: 'EXIT 247', lines: [['I-20', 1.1], ['Augusta', 1.1], ['Birmingham', 1.1], ['2 MILES', 0.8]] },
  { tab: 'EXIT 249A', lines: [['Courtland St', 1], ['Georgia State', 1], ['University', 1], ['3/4 MILE', 0.75]] },
  { tab: 'EXIT 249A', lines: [['Courtland St', 1], ['Georgia State', 1], ['University', 1]], band: 'EXIT ONLY' },
  { tab: 'EXIT 247', lines: [['I-20', 1.1], ['Augusta', 1.1], ['Birmingham', 1.1], ['1 MILE', 0.8]] },
  { tab: 'EXIT 248A', lines: [['M L King Jr Dr', 1], ['State Capitol', 1], ['1/2 MILE', 0.8]] },
  { tab: 'EXIT 84', lines: [['17th St', 1.2], ['14th St', 1.2], ['10th St', 1.2]] },
  { tab: 'EXIT 248B', lines: [['Edgewood Ave', 1], ['Auburn Ave', 1], ['J W Dobbs Ave', 1]], band: 'EXIT ONLY' },
  { tab: 'EXIT 248C', lines: [['Freedom Pkwy', 1], ['Andrew Young', 1], ['Intl Blvd', 1]], band: 'EXIT ONLY' },
  { tab: 'EXIT 249B', lines: [['Pine St', 1], ['Peachtree St', 1], ['Civic Center', 1]], band: 'EXIT ONLY' },
  { tab: 'EXIT 249D', lines: [['Spring St', 1.1], ['W Peachtree St', 1]], band: 'EXIT ONLY' },
];
const ROWS = Math.ceil(SIGNS.length / 4);
// Where they hang: on a bridge fascia (deck entered by that carriageway near z) or on a gantry at z.
const SETS = [
  { nb: true, z: 372, deck: 'w38976991', signs: [0, 1, 2] },          // North Ave bridge, NB (p03)
  { nb: false, z: 350, deck: 'w38976991', signs: [16, 17, 18, 19, 10] }, // North Ave bridge, SB (p15)
  { nb: false, z: -250, deck: 'w560940891', signs: [3, 4, 5] },        // 5th Street plaza deck, SB (p13)
  { nb: true, z: -760, deck: 'w42106698', signs: [6, 7, 8, 9] },      // 10th Street bridge, NB (p06)
  { nb: false, z: -1324, deck: 'w9276298', signs: [12, 4, 14] },    // 14th Street bridge, SB (p11)
  { nb: false, z: -71, deck: false, signs: [10, 5] },         // truss gantry, SB (p14)
  { nb: true, z: -475, deck: false, signs: [], vms: true },    // truss gantry with a dark message sign, NB (p05)
  // Truss gantries ahead of the exits past the trench (texts and places: OSM destination and junction:ref tags).
  { nb: false, x: 625, z: 570, signs: [4, 10] }, { nb: false, x: 985, z: 958, signs: [4, 11, 20] },
  { nb: false, x: 1240, z: 1200, signs: [4, 11] }, { nb: false, x: 1610, z: 2500, signs: [4, 21, 22] },
  { nb: false, x: 475, z: -2670, signs: [4, 23] }, { nb: false, x: 185, z: -2480, signs: [4] },
  { nb: true, x: 1690, z: 2440, signs: [13, 24] }, { nb: true, x: 1760, z: 2180, signs: [13, 25] },
  { nb: true, x: 1180, z: 1086, signs: [13, 26] }, { nb: true, x: 905, z: 880, signs: [13, 2, 27] },
  { nb: true, x: 601, z: -1560, signs: [7, 8] }, { nb: true, x: 598, z: -2080, signs: [8] },
];
const SIGN_W = 5.8, SIGN_H = 4.5, CELL_W = 512, CELL_H = 400;

export async function build(ctx) {
  const { THREE } = ctx;
  const H = ctx.heightAt, C = (h) => ctx.look.lin(h);
  // Shared contract with ground.js: a motorway's paved shoulders reach `pad` metres past its OSM half width; walls,
  // barriers and our shoulder asphalt stand outside that.
  const PAD = ctx.ground?.MOTORWAY?.pad ?? 0, padOf = (r) => (r.main ? PAD : 0);
  // Every motorway and ramp on the map gets the same parts; `planks` are the ones on their own bridges.
  const T0 = ctx.terrain, inMap = (x, z) => x > T0.x0 + 8 && x < T0.xMax - 8 && z > T0.z0 + 8 && z < T0.zMax - 8;
  const every = trenchWays(ctx.world.roads, 1, true).filter((r) => r.p.some((v, i) => !(i & 1) && inMap(v, r.p[i + 1])));
  const ways = every.filter((r) => !r.br), planks = every.filter((r) => r.br);
  if (!ways.length) return null;
  const about = new Map();   // the ways within 48 m of each 32 m cell
  const key32 = (x, z) => Math.floor(x / 32) * 4096 + Math.floor(z / 32);
  for (const r of every) {
    await breathe();
    const p = r.p, n = p.length / 2;
    r.cum = new Float32Array(n);
    for (let i = 1; i < n; i++) r.cum[i] = r.cum[i - 1] + Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
    r.len = r.cum[n - 1];
    // Segment grid (16 m cells) for the threshold test `close` below.
    r.grid = new Map();
    for (let i = 0; i < n - 1; i++) {
      const ax = p[i * 2], az = p[i * 2 + 1], bx = p[i * 2 + 2], bz = p[i * 2 + 3];
      for (let gx = Math.floor(Math.min(ax, bx) / 16); gx <= Math.floor(Math.max(ax, bx) / 16); gx++)
        for (let gz = Math.floor(Math.min(az, bz) / 16); gz <= Math.floor(Math.max(az, bz) / 16); gz++) {
          const key = gx * 4096 + gz, l = r.grid.get(key);
          if (l) l.push(i * 2); else r.grid.set(key, [i * 2]);
        }
    }
    r.at = 0;
    if (!r.br) for (let s = 0, i = 0; s <= r.len + 16; s += 16) {
      while (i < n - 2 && r.cum[i + 1] < s) i++;
      const u = Math.min(1, (s - r.cum[i]) / (r.cum[i + 1] - r.cum[i] || 1)), x = p[i * 2] + (p[i * 2 + 2] - p[i * 2]) * u, z = p[i * 2 + 1] + (p[i * 2 + 3] - p[i * 2 + 1]) * u;
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
        const k = key32(x + a * 32, z + b * 32), l = about.get(k);
        if (!l) about.set(k, new Set([r])); else l.add(r);
      }
    }
  }
  for (const [k, l] of about) about.set(k, [...l]);
  const waysAt = (x, z) => about.get(key32(x, z)) || [];
  const at = (r, s) => {   // point and unit tangent at arc length s
    const p = r.p, c = r.cum, n = p.length / 2;
    s = Math.max(0, Math.min(r.len, s));
    // resume from the last segment when s has not gone back past it (cum is non-decreasing: same answer as from 0)
    let i = c[r.at] < s ? r.at : 0;
    while (i < n - 2 && c[i + 1] < s) i++;
    r.at = i;
    const L = c[i + 1] - c[i] || 1, u = (s - c[i]) / L, tx = (p[i * 2 + 2] - p[i * 2]) / L, tz = (p[i * 2 + 3] - p[i * 2 + 1]) / L;
    return { x: p[i * 2] + tx * L * u, z: p[i * 2 + 1] + tz * L * u, tx, tz };
  };
  const near = (r, x, z) => {
    const p = r.p;
    let best = 1e9, s = 0;
    for (let i = 0; i < p.length - 2; i += 2) {
      const ax = p[i], az = p[i + 1], bx = p[i + 2] - ax, bz = p[i + 3] - az, L2 = bx * bx + bz * bz || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / L2)), d = Math.hypot(ax + bx * u - x, az + bz * u - z);
      if (d < best) { best = d; s = r.cum[i / 2] + u * Math.sqrt(L2); }
    }
    return { d: best, s };
  };
  // near(r, x, z).d < t, testing only the segments in grid cells within t (+1 m) of the point; same per-segment distance.
  const close = (r, x, z, t) => {
    const p = r.p, g0 = Math.floor((x - t - 1) / 16), g1 = Math.floor((x + t + 1) / 16), h0 = Math.floor((z - t - 1) / 16), h1 = Math.floor((z + t + 1) / 16);
    for (let gx = g0; gx <= g1; gx++) for (let gz = h0; gz <= h1; gz++) {
      const l = r.grid.get(gx * 4096 + gz);
      if (l) for (const i of l) {
        const ax = p[i], az = p[i + 1], bx = p[i + 2] - ax, bz = p[i + 3] - az, L2 = bx * bx + bz * bz || 1;
        const u = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / L2));
        if (Math.hypot(ax + bx * u - x, az + bz * u - z) < t) return true;
      }
    }
    return false;
  };
  // (x, z) on the paved width of a way other than self, level with a stretch of it (past either end does not count).
  const onPavement = (self, x, z) => waysAt(x, z).some((w) => { const q = w !== self && near(w, x, z); return q && q.d < w.hw + padOf(w) && q.s > 0.5 && q.s < w.len - 0.5; });
  const inZone = (x, z, self, slack = 0) => waysAt(x, z).some((r) => r !== self && close(r, x, z, r.e - slack));

  // ---------------------------------------------------------------- obstacles: building footprints and street ribbons
  // 1 m bitmap in 64 m tiles, only where a motorway is near. Wall blocks stop short of them.
  const tiles = new Map(), TK = (i, j) => (i >> 6) * 4096 + (j >> 6);   // i, j: whole metres
  for (const [k, l] of about) if (l.length) { const i = Math.round(k / 4096), j = k - i * 4096, q = TK(i * 32, j * 32); if (!tiles.has(q)) tiles.set(q, { o: new Uint8Array(4096), s: new Int16Array(4096).fill(-1) }); }
  const mark = (i, j, si) => { const q = tiles.get(TK(i, j)); if (q) { const k = (j & 63) * 64 + (i & 63); q.o[k] = 1; if (si >= 0) q.s[k] = si; } };
  const inRing = (x, z, r) => {
    let c = false;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const xi = r[i], zi = r[i + 1], xj = r[j], zj = r[j + 1];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  const xs = [];
  for (const b of ctx.world.buildings) {
    if (b.part) continue;
    const r = b.ring;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); }
    let any = false;
    for (let i = Math.floor(x0 / 64); i <= x1 / 64 && !any; i++) for (let j = Math.floor(z0 / 64); j <= z1 / 64; j++) if (tiles.has(i * 4096 + j)) { any = true; break; }
    if (!any) continue;
    await breathe();
    // Scanline fill, the same test as inRing per cell centre: a cell is in when an odd number of edge crossings lie
    // to its right (crossings computed with inRing's own expression).
    for (let z = Math.floor(z0 - 1); z <= Math.ceil(z1 + 1); z++) {
      const pz = z + 0.5;
      xs.length = 0;
      for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
        const xi = r[i], zi = r[i + 1], xj = r[j], zj = r[j + 1];
        if ((zi > pz) !== (zj > pz)) xs.push(((xj - xi) * (pz - zi)) / (zj - zi) + xi);
      }
      if (!xs.length) continue;
      xs.sort((a, b) => a - b);
      let k = 0;
      for (let x = Math.floor(x0 - 1); x <= Math.ceil(x1 + 1); x++) {
        const px = x + 0.5;
        while (k < xs.length && xs[k] <= px) k++;
        if ((xs.length - k) & 1) mark(x, z, -1);
      }
    }
  }
  // Street cells also remember which street they belong to (sid), for the kerb along a street on the rim.
  const trenchIds = new Set(ways.flatMap((r) => r.ids)), streets = [];
  for (const r of ctx.world.roads) {
    if (r.bridge || r.tunnel || FOOT.has(r.kind) || trenchIds.has(r.id) || r.kind === 'motorway' || r.kind === 'motorway_link') continue;
    await breathe();
    const p = r.pts, hw = r.width / 2 + 0.4, si = streets.push({ p, hw: r.width / 2, id: r.id }) - 1;
    for (let i = 0; i < p.length - 2; i += 2) {
      const ax = p[i], az = p[i + 1], bx = p[i + 2] - ax, bz = p[i + 3] - az, L2 = bx * bx + bz * bz || 1;
      const x0 = Math.floor(Math.min(ax, ax + bx) - hw), x1 = Math.ceil(Math.max(ax, ax + bx) + hw);
      const z0 = Math.floor(Math.min(az, az + bz) - hw), z1 = Math.ceil(Math.max(az, az + bz) + hw);
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        if (!tiles.has(TK(x, z))) { x |= 63; continue; }
        const px = x + 0.5, pz = z + 0.5, u = Math.max(0, Math.min(1, ((px - ax) * bx + (pz - az) * bz) / L2));
        if (Math.hypot(ax + bx * u - px, az + bz * u - pz) < hw) mark(x, z, si);
      }
    }
  }
  const tileAt = (x, z, f) => { const i = Math.floor(x), j = Math.floor(z), q = tiles.get(TK(i, j)); return q ? q[f][(j & 63) * 64 + (i & 63)] : -1; };
  const streetAt = (x, z) => tileAt(x, z, 's');
  // Nearest point on a street's centreline: [distance, x, z].
  const streetNear = (st, x, z) => {
    const p = st.p;
    let best = [1e9, 0, 0];
    for (let i = 0; i < p.length - 2; i += 2) {
      const ax = p[i], az = p[i + 1], bx = p[i + 2] - ax, bz = p[i + 3] - az, L2 = bx * bx + bz * bz || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / L2)), qx = ax + bx * u, qz = az + bz * u, d = Math.hypot(qx - x, qz - z);
      if (d < best[0]) best = [d, qx, qz];
    }
    return best;
  };
  const blocked = (x, z) => tileAt(x, z, 'o') === 1;

  const decks = (ctx.ground && ctx.ground.decks) || [];
  const levelIds = new Set(ctx.ground?.stats?.level || []), levelStreets = streets.filter((q) => levelIds.has(q.id));
  // bounding box first (padded 1 cm): outside it inRing is false
  const dbb = new Map(decks.map((d) => {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < d.ring.length; i += 2) { x0 = Math.min(x0, d.ring[i]); x1 = Math.max(x1, d.ring[i]); z0 = Math.min(z0, d.ring[i + 1]); z1 = Math.max(z1, d.ring[i + 1]); }
    return [d, [x0 - 0.01, z0 - 0.01, x1 + 0.01, z1 + 0.01]];
  }));
  const inDeckRing = (x, z, d) => { const b = dbb.get(d); return x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3] && inRing(x, z, d.ring); };
  const deckCells = new Map();   // 32 m cells -> the decks (not planks) whose box reaches into them, in the order of decks
  for (const d of decks) if (!d.plank) { const b = dbb.get(d); for (let i = Math.floor(b[0] / 32); i <= Math.floor(b[2] / 32); i++) for (let j = Math.floor(b[1] / 32); j <= Math.floor(b[3] / 32); j++) { const k = i * 4096 + j; (deckCells.get(k) || deckCells.set(k, []).get(k)).push(d); } }
  const deckAt = (x, z) => deckCells.get(Math.floor(x / 32) * 4096 + Math.floor(z / 32))?.find((d) => inDeckRing(x, z, d));
  for (const r of planks) r.deck = decks.find((d) => d.plank && d.id === r.id);
  // The road's surface on way r: its own bridge, else the ground.
  const laid = new Map(every.map((r) => [r, r.ids.filter(hasLane)]));   // (surveyed: core/roadbeds.js; a chain is several ways)
  const onWay = (r, x, z) => {
    if (r.deck) return r.deck.heightAt(x, z);
    const l = laid.get(r);
    return l.length ? laneAt(l.length > 1 ? l : l[0], x, z, H(x, z)) : H(x, z);
  };
  // Deck top where there is one (bridges and lids, not ground's level street lanes), else the terrain.
  const surf = (x, z) => { const d = deckAt(x, z); return d ? d.heightAt(x, z) : H(x, z); };

  // ---------------------------------------------------------------- geometry builders
  const mk = () => ({ P: [], N: [], Cc: [], K: [], U: [], I: [] });
  const G = mk(), F = mk(), S = mk();
  const quad = (g, a, b, c, d, col, k, uv) => {   // a b c d counter-clockwise seen from the front
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const kk = Array.isArray(k[0]) ? k : null;   // per-corner kinds
    const n0 = g.P.length / 3;
    g.I.push(n0, n0 + 1, n0 + 2, n0, n0 + 2, n0 + 3);
    for (const [q, t] of [[a, 0], [b, 1], [c, 2], [d, 3]]) {
      g.P.push(q[0], q[1], q[2]); g.N.push(nx, ny, nz); g.Cc.push(col.r, col.g, col.b);
      const e = kk ? kk[t] : k;
      g.K.push(e[0], e[1] ?? 0, e[2] ?? 0, e[3] ?? 0);
      if (uv) g.U.push(uv[t * 2], uv[t * 2 + 1]);
    }
  };
  // Box with yaw (radians, about y), from y0 to y1. Faces: 4 sides and top.
  const box = (g, cx, cz, hx, hz, y0, y1, yaw, col, k = [PLAIN]) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const pt = (a, b, y) => [cx + a * c - b * s, y, cz + a * s + b * c];
    const q = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
    for (let i = 0; i < 4; i++) {
      const [a0, b0] = q[i], [a1, b1] = q[(i + 1) % 4];
      quad(g, pt(a1, b1, y0), pt(a0, b0, y0), pt(a0, b0, y1), pt(a1, b1, y1), col, k);
    }
    quad(g, pt(-hx, hz, y1), pt(hx, hz, y1), pt(hx, -hz, y1), pt(-hx, -hz, y1), col, k);
  };
  // Box between two points (a thin member), square section w.
  const member = (g, a, b, w, col, k = [PLAIN]) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1;
    const t = [dx / L, dy / L, dz / L];
    const up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let u = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]];
    const ul = Math.hypot(...u); u = u.map((v) => (v / ul) * w / 2);
    let v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
    const vl = Math.hypot(...v) || 1; v = v.map((q) => (q / vl) * w / 2);
    const cs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (let i = 0; i < 4; i++) {
      const [p0, q0] = cs[i], [p1, q1] = cs[(i + 1) % 4];
      const o0 = [u[0] * p0 + v[0] * q0, u[1] * p0 + v[1] * q0, u[2] * p0 + v[2] * q0], o1 = [u[0] * p1 + v[0] * q1, u[1] * p1 + v[1] * q1, u[2] * p1 + v[2] * q1];
      quad(g, [a[0] + o0[0], a[1] + o0[1], a[2] + o0[2]], [a[0] + o1[0], a[1] + o1[1], a[2] + o1[2]], [b[0] + o1[0], b[1] + o1[1], b[2] + o1[2]], [b[0] + o0[0], b[1] + o0[1], b[2] + o0[2]], col, k);
    }
  };

  const col = {
    wall: C('#C2BCAE'), wallMse: C('#C9B99C'), coping: C('#CFCAC0'), barrier: C('#C6C1B4'), grass: C('#6F9046'),
    pier: C('#BDB8AC'), steel: C('#A8ACAE'), truss: C('#9EA2A4'), lampHead: C('#B9BDBF'), chain: C('#8D9195'),
    picket: C('#24272A'), shoulder: C('#5A5C5F'), signBack: C('#8E9294'), vms: C('#1E2124'), walk: C('#BDB7AA'),
  };
  const coll = ctx.collide;
  // Nothing solid in a lane the traffic drives in: a piece that would stand in one (another road's, as a rule) is left out or moved.
  await breathe();
  const { hits } = trafficRows(ctx);
  const fl = (a) => new Float32Array(a);
  // A walkable top that slopes as it is drawn, for a piece whose two ends (the middles of its end edges, pa and pb: [x, z])
  // lie at ya and yb (collide's pitched-roof rise, one-sided): a flat top at the higher end stood up to |yb - ya| over the
  // lower end, an edge cars on the street there ran into.
  const ramp = (pa, pb, ya, yb) => {
    if (Math.abs(yb - ya) < 0.02) return undefined;
    const [h, lo] = yb > ya ? [pb, pa] : [pa, pb], l = Math.hypot(lo[0] - h[0], lo[1] - h[1]) || 1;
    return { x: h[0], z: h[1], ax: (lo[0] - h[0]) / l, az: (lo[1] - h[1]) / l, l, w: 1e4, r: 0, y: Math.min(ya, yb) };
  };
  const edgeMid = (q, o0, o1) => [q.x + q.nx * (o0 + o1) / 2, q.z + q.nz * (o0 + o1) / 2];
  const midOf = (p, q) => [(p[0] + q[0]) / 2, (p[2] + q[2]) / 2];   // ([x, y, z] points)
  const treeless = [];
  const tops = [];   // wall tops for the high masts
  let nWalls = 0, jc = null;   // jc: the barrier samples not yet solid (solidJersey)

  // ---------------------------------------------------------------- retaining walls
  const STEP = 4;
  // West edge of the SB lanes from the 5th St bridge to Bobby Dodd Way: the land beside the road is level with it or
  // lower (GT surface lot ER51, the 249D exit ramp on its embankment), so there is no wall. Samples there that get no
  // wall are kept in `opens` and become a free-standing Jersey barrier with a black right-of-way fence behind it (below).
  const OPEN_Z0 = -175, OPEN_Z1 = 238, opens = [], sbEnds = [], bare = [];
  for (const r of ways) {
    for (const side of [1, -1]) {
      const all = [], cand = [], sbW = r.main && !r.nb && side > 0;
      const flush = () => all.push(null);
      const n = Math.max(2, Math.ceil(r.len / STEP) + 1);
      for (let i = 0; i < n; i++) {
        if (!(i & 15)) await breathe();   // (the loading screen stays alive)
        const s = (r.len * i) / (n - 1), c = at(r, s), nx = -c.tz * side, nz = c.tx * side;
        if (sbW && c.z > OPEN_Z0 && c.z < OPEN_Z1) cand[i] = { r, s, cx: c.x, cz: c.z, nx, nz };
        let o = r.e, Tmax = 8, between = false;
        // Another carriageway or ramp right beside this one: the wall stands halfway between their edges and is as
        // thick as the gap (a ramp climbing beside the main line, exit 249D, the NB entries south of North Ave).
        const other = waysAt(c.x, c.z).find((w) => w !== r && close(w, c.x + nx * (r.e + 1.5), c.z + nz * (r.e + 1.5), w.e - 0.5));
        if (other) {
          const D = near(other, c.x, c.z).d;
          if (D < r.hw + other.hw + padOf(r) + padOf(other) + 1.5) { flush(); continue; }
          o = (r.hw + D - other.hw) / 2; Tmax = Math.min(8, D - other.hw - o - 0.3); between = true;
        }
        // The face stands at the toe: where the ground first rises off the floor (never on the lanes or the shoulder:
        // the Jersey barrier's foot, 0.62 m in front of the face, stays 0.1 m or more outside the paved width).
        const half = r.main || !laid.get(r).length ? r.hw : halfAt(laid.get(r), c.x, c.z);   // (a chain's hw is its widest way's)
        const w0 = half + padOf(r), t0 = half + Math.max(1.2, padOf(r) + 0.72);
        // (trench.js keeps the floor flat up to one grid cell past the zone, so look up to 8 m past it.)
        const yf = onWay(r, c.x + nx * (w0 + 0.3), c.z + nz * (w0 + 0.3)), oMax = between ? o + Tmax - 0.5 : o + 8;
        let toe = o;
        const wide = r.far || laid.get(r).length;   // (no corner of the bank's triangles may show before the wall)
        for (let k = t0; k <= oMax; k += 0.5) if ((wide ? [0, -2, 2, -1, 1] : [0]).some((a) => H(c.x + nx * k + c.tx * a, c.z + nz * k + c.tz * a) > yf + (wide ? 0.15 : 0.3))) { toe = Math.max(t0, k - (wide ? 1 : 0.5)); break; }
        Tmax += o - toe; o = toe;
        let px = c.x + nx * o, pz = c.z + nz * o;
        if (!inMap(px, pz)) { flush(); continue; }
        // The block reaches back to the rim (where the smeared DEM slope flattens out), short of streets and buildings.
        let T = 0, top = -Infinity, hitStreet = 0, hitS = -1;
        const lim = between ? Tmax : r.far ? 7 : 22;   // (past the trench a wall holds the bank's foot: the rest stays a slope)
        for (let k = 0.5; k <= lim + 0.01; k += 0.5) {
          const x = px + nx * k, z = pz + nz * k;
          if (waysAt(x, z).some((w) => w !== r && close(w, x + nx * 0.5, z + nz * 0.5, w.hw + padOf(w)))) break;   // another ramp runs there
          if (blocked(x + nx * 0.3, z + nz * 0.3)) { hitStreet = k; hitS = streetAt(x + nx * 0.3, z + nz * 0.3); break; }
          const h = H(x, z);
          T = k; top = Math.max(top, h);
          if (k >= 3 && H(x + nx * 3, z + nz * 3) - h < 0.25) break;   // flat for the next 3 m: the rim
        }
        // A street on the rim right behind the toe (Williams St along the east side): the block reaches the street's
        // edge and its top is a sidewalk a kerb (0.15 m) above the street there, instead of the smeared DEM slope that
        // left the wall 2-3.5 m under the street. Width and height come from the street's centreline (nearest point),
        // not from the 0.5 m raster hit, so they do not jump from sample to sample.
        // The street's level is the higher of its centre, its near edge and the ground 3 m past its far edge (about the next grid vertex; less a
        // kerb): trench.js lets the near half of Williams St sag toward the floor where the grid cannot keep both it and
        // the shoulder level. Where it sags, a slab (Tf: out to where the ground under the street is back at that level)
        // carries the street at its level.
        let kerb = false, kmin = -1e9, Tf = 0;
        if (hitS >= 0 && !between) {
          const st = streets[hitS], [, sx, sz] = streetNear(st, px, pz);
          // across the motorway's normal: the street centre's offset from the carriageway centreline. Where the floor
          // reaches under the street (the toe found inside it), the face steps back to 0.6 m short of its near edge.
          const sc = (sx - c.x) * nx + (sz - c.z) * nz;
          if (o > sc - st.hw - 0.6) { o = Math.max(t0, sc - st.hw - 0.6); px = c.x + nx * o; pz = c.z + nz * o; }
          const d = sc - o;
          T = Math.max(0.6, d - st.hw + 0.05);
          const ex = sx - nx * st.hw, ez = sz - nz * st.hw;   // street edge
          // ground.js lays some streets level across (Williams St beside the trench): take the kerb from that street's
          // own surface and build no slab, which would sit over its painted lanes.
          // Nor on a street that runs on into one within 12 m: its last metres lie on the ground, and a slab would hang over them.
          const joins = !levelIds.has(st.id) && levelStreets.some((q) => streetNear(q, sx, sz)[0] < 12), lvl = joins || levelIds.has(st.id) || hasLane(st.id) || laid.get(r).length > 0;   // (round Civic Center the ground carries every street: a slab would lie across the lot's drive)
          if (joins) T = Math.min(T, hitStreet);   // (a ramp comes in there too: stop at its edge)
          const ys = lvl ? ctx.ground.surfaceAt(sx, sz) : Math.max(H(sx, sz), H(ex, ez), H(sx + nx * (st.hw + 3), sz + nz * (st.hw + 3)) - 0.13);
          kmin = ys + 0.1;
          top = kmin + 0.05;
          kerb = true;
          if (!lvl) for (let k = T; k <= d + st.hw + 0.01; k += 0.25) {
            if (H(px + nx * k, pz + nz * k) > ys - 0.02) break;
            Tf = k + 0.25;
          }
          if (Tf < T + 0.5) Tf = 0;
        }
        // A deck over any part of the wall block (a bridge abutment): stop just under its slab, no fence.
        let cap = 1e4;
        for (const k of [0, T * 0.5, Math.max(0.6, T)]) for (const a of [-2, 0, 2]) {
          const x = px + nx * k + c.tx * a, z = pz + nz * k + c.tz * a, sd = surf(x, z);
          if (sd > H(x, z) + 0.5) cap = Math.min(cap, sd - 1.25);
        }
        const under = cap < 1e4;
        top = Math.min(top, cap);
        top = Math.min(top + 0.04, yf + 14);
        if (T < (hitStreet ? 0.6 : 1) || top - yf < (r.far && !between ? (r.main ? 2 : 3) : 1.4)) { flush(); continue; }
        all.push({ s, x: px, z: pz, cx: c.x, cz: c.z, o, nx, nz, yf, top, T, Tf, between, under, cap, kerb, kmin, back: H(px + nx * T, pz + nz * T) });
      }
      // Bridge gaps of one or two samples, drop stubs shorter than three, emit the runs.
      for (let i = 1; i < all.length - 1; i++) {
        if (all[i]) continue;
        let j = i;
        while (j < all.length && !all[j]) j++;
        if (j - i <= 2 && all[i - 1] && j < all.length) {
          const a = all[i - 1], b = all[j];
          for (let k = i; k < j; k++) {
            const t = (k - i + 1) / (j - i + 1), q = {};
            for (const key of Object.keys(a)) q[key] = typeof a[key] === 'number' ? a[key] + (b[key] - a[key]) * t : a[key];
            q.cap = Math.min(a.cap, b.cap); q.under = a.under || b.under; q.kerb = a.kerb || b.kerb;
            // beside a kerb sample the gap is kerb too, with that sample's width and height (no grass / sidewalk flicker)
            if (a.kerb !== b.kerb) { const kq = a.kerb ? a : b; q.T = kq.T; q.top = kq.top; q.kmin = kq.kmin; q.back = kq.back; }
            if (!a.Tf !== !b.Tf) q.Tf = a.Tf || b.Tf;
            all[k] = q;
          }
        }
        i = j;
      }
      let run = [];
      for (const q of [...all, null]) {
        if (q) { run.push(q); continue; }
        if (run.length > 2) { emitRun(r, side, run); if (sbW) sbEnds.push(run[0], run[run.length - 1]); }
        run = [];
      }
      // samples in the open stretch that did not end up in a wall
      cand.forEach((q, i) => { if (q && !(all[i] && all[i].emitted)) opens.push(q); });
      bare.push({ r, side, n, walled: all.map((q) => (q && q.emitted ? (q.x - q.cx) * q.nx + (q.z - q.cz) * q.nz : 0)), open: cand, rail: [] });   // (how far out the wall stands; where a barrier does)
    }
  }
  openEdge();

  // Jersey barrier between two samples: 0.81 m, sloped face, its foot 0.62 m in front of the line (q.x, q.z) and the
  // normal (q.nx, q.nz) away from the road. ba, bb: the foot of its back face, where that shows.
  function jersey(a, b, ja, jb, ba, bb) {
    if (hits(a.x - a.nx * 0.3, a.z - a.nz * 0.3, b.x - b.nx * 0.3, b.z - b.nz * 0.3, 0.3, Math.min(ja, jb) - 0.3, Math.max(ja, jb) + 0.81)) { solidJersey(); return; }
    const A = (q, o, y) => [q.x + q.nx * o, y, q.z + q.nz * o];
    quad(G, A(b, -0.62, jb - 0.3), A(a, -0.62, ja - 0.3), A(a, -0.5, ja + 0.33), A(b, -0.5, jb + 0.33), col.barrier, [BARRIER]);
    quad(G, A(b, -0.5, jb + 0.33), A(a, -0.5, ja + 0.33), A(a, -0.16, ja + 0.81), A(b, -0.16, jb + 0.81), col.barrier, [BARRIER]);
    quad(G, A(b, -0.16, jb + 0.81), A(a, -0.16, ja + 0.81), A(a, 0.02, ja + 0.81), A(b, 0.02, jb + 0.81), col.barrier, [BARRIER]);
    if (ba !== undefined) quad(G, A(a, 0.02, ba), A(b, 0.02, bb), A(b, 0.02, jb + 0.81), A(a, 0.02, ja + 0.81), col.barrier, [BARRIER]);
    const y0 = Math.min(ja, jb, ba ?? ja, bb ?? jb) - 1, y1 = Math.max(ja, jb) + 0.81;
    const on = jc && jc.n < 4 && Math.abs(y1 - jc.y1) < 0.4 && (jc.b === a || jc.a === b) && jc.o.nx * a.nx + jc.o.nz * a.nz > 0.9995;
    if (!on) { solidJersey(); jc = { a, b, o: a, n: 1, y0, y1 }; return; }
    if (jc.b === a) jc.b = b; else jc.a = a;   // (a run goes either way along the road)
    jc.n++; jc.y0 = Math.min(jc.y0, y0); jc.y1 = Math.max(jc.y1, y1);
  }
  // The barrier's collision shape: one for up to four samples that lie in line (there are 5,000 samples).
  function solidJersey() {
    if (!jc) return;
    const { a, b, y0, y1 } = jc;
    coll.addPolygon(fl([a.x - a.nx * 0.65, a.z - a.nz * 0.65, b.x - b.nx * 0.65, b.z - b.nz * 0.65, b.x + b.nx * 0.02, b.z + b.nz * 0.02, a.x + a.nx * 0.02, a.z + a.nz * 0.02]),
      { top: y1, bottom: y0, id: 'connector:barrier', walkable: false });
    jc = null;
  }

  function emitRun(r, side, run) {
    // Even out the coping (the rim under it wanders with the 5 m grid): a 3-sample max, a 9-sample mean, kept under
    // any deck slab, then its rise limited to 0.12 m per sample over the road's own grade, both ways. Where a street
    // runs on the rim (kerb) the coping is the sidewalk: the mean may lift it but never pull it under the street, and
    // the rise limiter leaves it alone.
    // A lone non-kerb sample between two kerb samples is kerb too (the strip does not flick between grass and sidewalk).
    for (let i = 1; i < run.length - 1; i++) {
      const a = run[i - 1], b = run[i + 1], q = run[i];
      if (q.kerb || !a.kerb || !b.kerb) continue;
      q.kerb = true; q.T = (a.T + b.T) / 2; q.top = (a.top + b.top) / 2; q.kmin = (a.kmin + b.kmin) / 2; q.back = (a.back + b.back) / 2;
    }
    // the street slab: a lone sample without one between two with one gets one too, then its far edge is smoothed
    for (let i = 1; i < run.length - 1; i++) if (!run[i].Tf && run[i - 1].Tf && run[i + 1].Tf) run[i].Tf = (run[i - 1].Tf + run[i + 1].Tf) / 2;
    const kTf = run.map((q, i) => { if (!q.Tf) return 0; let t = 0, k = 0; for (let j = Math.max(0, i - 2); j <= Math.min(run.length - 1, i + 2); j++) if (run[j].Tf) { t = Math.max(t, run[j].Tf); k++; } return t; });
    const mx = run.map((q, i) => Math.max(q.top, run[Math.max(0, i - 1)].top, run[Math.min(run.length - 1, i + 1)].top));
    const mean = mx.map((_, i) => {
      let t = 0, k = 0;
      for (let j = Math.max(0, i - 4); j <= Math.min(run.length - 1, i + 4); j++) { t += mx[j]; k++; }
      return t / k;
    });
    // Kerb samples: a plain mean over the kerb samples near by (9 for the height, 5 for the width), never under the
    // street's own level.
    const kmean = (i, h, f) => {
      let t = 0, k = 0;
      for (let j = Math.max(0, i - h); j <= Math.min(run.length - 1, i + h); j++) if (run[j].kerb) { t += f(run[j]); k++; }
      return t / k;
    };
    const kTop = run.map((q, i) => (q.kerb ? kmean(i, 4, (o) => o.top) : 0)), kT = run.map((q, i) => (q.kerb ? kmean(i, 2, (o) => o.T) : 0));
    run.forEach((q, i) => {
      if (q.kerb) { q.T = kT[i]; q.top = Math.min(Math.max(kTop[i], q.kmin), q.cap); } else q.top = Math.min(mean[i], q.cap);
      q.Tf = q.kerb && kTf[i] > q.T + 0.5 ? kTf[i] : 0;
    });
    for (let i = 1; i < run.length; i++) { const a = run[i - 1], q = run[i]; if (!q.kerb) q.top = Math.min(q.top, a.top + Math.abs(q.yf - a.yf) + 0.12); }
    for (let i = run.length - 2; i >= 0; i--) { const a = run[i + 1], q = run[i]; if (!q.kerb) q.top = Math.min(q.top, a.top + Math.abs(q.yf - a.yf) + 0.12); }
    // Under a deck the wall is the bridge abutment (research/connector.md: the 5th St bridge stands on an MSE wall at
    // its west end and a tieback wall with a vertical face at its east end): one vertical face from the floor right up
    // to the slab, instead of a low wall with the smeared bank showing above it.
    for (const q of run) if (q.under) q.top = q.cap;
    for (const q of run) q.top = Math.max(q.top, q.yf + 1.1);
    // and the face line: the toe search moves in 0.5 m steps, a 5-sample mean takes the jogs out. The mean runs over a
    // 5-sample minimum, so the face never moves back behind its own toe (that left the slope in front of the wall).
    const omin = run.map((q, i) => { let t = Infinity; for (let j = Math.max(0, i - 2); j <= Math.min(run.length - 1, i + 2); j++) t = Math.min(t, run[j].o); return t; });
    const om = run.map((q, i) => { let t = 0, k = 0; for (let j = Math.max(0, i - 2); j <= Math.min(run.length - 1, i + 2); j++) { t += omin[j]; k++; } return t / k; });
    // (but its barrier's foot not onto another carriageway's pavement, level with it: where a ramp merges into the main
    // line, the NB link under the Piedmont Ave deck, its outer wall's face stood across the main line's lanes; it steps back)
    run.forEach((q, i) => { let o = om[i]; while (o < om[i] + 4 && onPavement(r, q.cx + q.nx * (o - 0.62), q.cz + q.nz * (o - 0.62))) o += 0.25; if (!q.between) { q.x = q.cx + q.nx * o; q.z = q.cz + q.nz * o; } });
    // where a bridge's walk deck runs on over the coping (North Ave's north walk at its east rim), keep the coping and
    // its top strip just under the deck, so no block of wall stands on the sidewalk (a sample's quads reach its
    // neighbours, so the whole of both segments counts)
    run.forEach((q, i) => {
      for (const n of [run[i - 1], q, run[i + 1]]) if (n) for (const t of [0, 0.25, 0.5, 0.75, 1]) for (const o of [0.3, Math.max(0.6, q.T)]) {
        const bx = q.x + (n.x - q.x) * t + q.nx * o, bz = q.z + (n.z - q.z) * t + q.nz * o, d = deckAt(bx, bz);
        if (d) q.top = Math.min(q.top, d.heightAt(bx, bz) - 0.05);
      }
    });
    const mse = (z) => z < -1120;
    // West side of the SB lanes from the 5th St bridge to south of North Ave: black picket fence (p14, p15, and the
    // 2020 Commons photo of the exit 249D gantry); else chain-link.
    const picket = (q) => !r.nb && r.main && side > 0 && q.z > OPEN_Z0 && q.z < 480;
    // The street slab's height at each sample: a kerb under the sidewalk, but never over the street drawn under it (it stood
    // 0.5-2 m over the street's outer lane, the same asphalt, so cars ran into a step they could not see); the kerb face
    // under the sidewalk then grows to the difference.
    run.forEach((q) => {
      q.sl = q.top - 0.05;
      if (!q.Tf) return;
      let g = -Infinity;
      for (let k = 0; k <= 4; k++) { const o = Math.max(0.6, q.T) + ((q.Tf - Math.max(0.6, q.T)) * k) / 4; g = Math.max(g, ctx.ground.visibleAt(q.x + q.nx * o, q.z + q.nz * o)); }
      q.sl = Math.min(q.sl, g + 0.05);
    });
    for (let i = 0; i < run.length - 1; i++) {
      // quads below are wound for the right-hand side; swapping the ends winds them for the left
      const [a, b] = side > 0 ? [run[i], run[i + 1]] : [run[i + 1], run[i]];
      if (Math.hypot(b.x - a.x, b.z - a.z) > STEP * 2.5) continue;
      const wk = mse(a.z) ? MSE : WALL, kW = [[wk, b.s, b.top], [wk, a.s, a.top], [wk, a.s, a.top], [wk, b.s, b.top]];
      const wc = mse(a.z) ? col.wallMse : col.wall;
      const ya = a.yf - 0.8, yb = b.yf - 0.8;
      // face (toward the road), coping lip, top, back
      const A = (q, o, y) => [q.x + q.nx * o, y, q.z + q.nz * o];
      quad(G, A(b, 0, yb), A(a, 0, ya), A(a, 0, a.top - 0.32), A(b, 0, b.top - 0.32), wc, kW);
      quad(G, A(b, -0.12, b.top - 0.32), A(a, -0.12, a.top - 0.32), A(a, -0.12, a.top + 0.06), A(b, -0.12, b.top + 0.06), col.coping, [COPING]);
      quad(G, A(b, 0, b.top - 0.32), A(a, 0, a.top - 0.32), A(a, -0.12, a.top - 0.32), A(b, -0.12, b.top - 0.32), col.coping, [COPING]);
      quad(G, A(b, -0.12, b.top + 0.06), A(a, -0.12, a.top + 0.06), A(a, 0.55, a.top + 0.06), A(b, 0.55, b.top + 0.06), col.coping, [COPING]);
      const Ta = Math.max(0.6, a.T), Tb = Math.max(0.6, b.T);
      // the strip on top: sidewalk where a street runs on the rim (up to 8 m back), else grass
      const walk = a.kerb && b.kerb && Ta <= 8 && Tb <= 8, wing = Math.abs(a.top - b.top) > 0.8 * Math.hypot(b.x - a.x, b.z - a.z);   // (wing: the slanted end of a bridge's abutment)
      quad(G, A(b, 0.55, b.top + 0.04), A(a, 0.55, a.top + 0.04), A(a, Ta, a.top + 0.04), A(b, Tb, b.top + 0.04), walk ? col.walk : wing ? col.wall : col.grass, [walk || wing ? PLAIN : TOPG]);
      // the street slab past the sidewalk (top 0.09 under the sidewalk, a kerb), with its far face; else the block's back
      const slab = a.Tf && b.Tf;
      if (slab) {
        // each corner on the ground drawn there (a street on a cross slope runs under it), never over the kerb height
        const lift = (q, o) => Math.min(q.sl, ctx.ground.visibleAt(q.x + q.nx * o, q.z + q.nz * o) + 0.05);
        const ia = lift(a, Ta), ib = lift(b, Tb), oa = lift(a, a.Tf), ob = lift(b, b.Tf);
        quad(G, A(b, Tb, ib), A(a, Ta, ia), A(a, a.Tf, oa), A(b, b.Tf, ob), col.shoulder, [ASPH]);
        quad(G, A(a, Ta, ia), A(b, Tb, ib), A(b, Tb, b.top + 0.04), A(a, Ta, a.top + 0.04), col.coping, [PLAIN]);
        const fa = H(a.x + a.nx * a.Tf, a.z + a.nz * a.Tf) - 0.4, fb = H(b.x + b.nx * b.Tf, b.z + b.nz * b.Tf) - 0.4;
        quad(G, A(a, a.Tf, fa), A(b, b.Tf, fb), A(b, b.Tf, ob), A(a, a.Tf, oa), col.shoulder, [ASPH]);
        // the collision top slopes the way it falls most: across (to the street) or along
        const across = Math.abs(Math.max(ia, ib) - Math.max(oa, ob)) > Math.abs(Math.max(ia, oa) - Math.max(ib, ob));
        coll.addPolygon(fl([a.x + a.nx * Ta, a.z + a.nz * Ta, b.x + b.nx * Tb, b.z + b.nz * Tb, b.x + b.nx * b.Tf, b.z + b.nz * b.Tf, a.x + a.nx * a.Tf, a.z + a.nz * a.Tf]),
          { top: Math.max(ia, ib, oa, ob), bottom: Math.min(a.yf, b.yf) - 2, id: 'connector:street',
            rise: across ? ramp(midOf(A(a, Ta, 0), A(b, Tb, 0)), midOf(A(a, a.Tf, 0), A(b, b.Tf, 0)), Math.max(ia, ib), Math.max(oa, ob)) : ramp(edgeMid(a, Ta, a.Tf), edgeMid(b, Tb, b.Tf), Math.max(ia, oa), Math.max(ib, ob)) });
      } else quad(G, A(a, Ta, Math.min(a.back - 0.4, ya)), A(b, Tb, Math.min(b.back - 0.4, yb)), A(b, Tb, b.top + 0.04), A(a, Ta, a.top + 0.04), col.coping, [PLAIN]);
      jersey(a, b, a.yf + 0.03, b.yf + 0.03);
      // fence on the coping: two-sided, cut out in its shader
      // (none where a bridge deck runs over the wall's top lower than a fence: it stood up through the deck there)
      const decked = (q) => decks.some((d) => inDeckRing(q.x + q.nx * 0.25, q.z + q.nz * 0.25, d) && d.heightAt(q.x + q.nx * 0.25, q.z + q.nz * 0.25) > q.top - 0.3 && d.heightAt(q.x + q.nx * 0.25, q.z + q.nz * 0.25) < q.top + 2.9);
      const pk = picket(a), fh = a.between || a.under || b.under || decked(a) || decked(b) || hits(a.x, a.z, b.x, b.z, 0.4, Math.min(a.top, b.top), Math.max(a.top, b.top) + 2.6) ? 0 : pk ? 1.9 : 2.6, fc = pk ? col.picket : col.chain, kind = pk ? PICKET : CHAIN;
      const f0 = 0.25;
      if (fh) quad(F, A(b, f0, b.top + 0.06), A(a, f0, a.top + 0.06), A(a, f0, a.top + 0.06 + fh), A(b, f0, b.top + 0.06 + fh), fc, [kind, 0, 0, fh], [b.s, 0, a.s, 0, a.s, fh, b.s, fh]);
      // collision: the wall block (walkable top at the rim) and the fence
      const poly = fl([a.x, a.z, b.x, b.z, b.x + b.nx * Tb, b.z + b.nz * Tb, a.x + a.nx * Ta, a.z + a.nz * Ta]);
      coll.addPolygon(poly, { top: Math.max(a.top, b.top) + 0.06, bottom: Math.min(a.yf, b.yf) - 2, id: 'connector:wall', rise: ramp(edgeMid(a, 0, Ta), edgeMid(b, 0, Tb), a.top + 0.06, b.top + 0.06) });
      if (fh) coll.addPolygon(fl([a.x + a.nx * 0.15, a.z + a.nz * 0.15, b.x + b.nx * 0.15, b.z + b.nz * 0.15, b.x + b.nx * 0.4, b.z + b.nz * 0.4, a.x + a.nx * 0.4, a.z + a.nz * 0.4]),
        { top: Math.max(a.top, b.top) + fh, bottom: Math.min(a.top, b.top) - 0.3, id: 'connector:fence', walkable: false });
      nWalls++;
    }
    // end caps
    for (const [q, dir] of [[run[0], -1], [run[run.length - 1], 1]]) {
      const T = Math.max(0.6, q.T), sg = dir * side;
      const p0 = [q.x - q.nx * 0.12, q.yf - 0.8, q.z - q.nz * 0.12], p1 = [q.x + q.nx * T, Math.min(q.back - 0.4, p0[1]), q.z + q.nz * T];   // (the ground between may hang lower)
      const a = [p0[0], p0[1], p0[2]], b = [p1[0], p1[1], p1[2]], c2 = [p1[0], q.top + 0.04, p1[2]], d = [p0[0], q.top + 0.06, p0[2]];
      if (sg < 0) quad(G, a, b, c2, d, col.wall, [PLAIN]); else quad(G, b, a, d, c2, col.wall, [PLAIN]);
    }
    for (const q of run) { tops.push(q); q.emitted = true; }
    // trees stay off the wall tops
    const L = [], R2 = [];
    for (const q of run) { L.push(q.x - q.nx * 1, q.z - q.nz * 1); R2.unshift(q.x + q.nx * (q.T + 2), q.z + q.nz * (q.T + 2)); }
    for (let i = 0; i < R2.length; i += 2) L.push(R2[i], R2[i + 1]);
    treeless.push(fl(L));
  }

  // The open stretch west of the SB lanes (OPEN_Z0..OPEN_Z1): a Jersey barrier just outside the paved shoulder, or
  // outside the 249D ramp where it runs beside or inside the SB pavement, and a black picket right-of-way fence 2 m
  // behind it on the ground. It carries on from the end of the wall run at the 5th St bridge without a gap.
  function openEdge() {
    // the ramps as single OSM ways: ground.js paves each with its own width (the 249D chain carries the widest, 7.6 m)
    const links = ctx.world.roads.filter((w) => w.kind === 'motorway_link' && trenchIds.has(w.id));
    const nearPt = (p, x, z) => {
      let best = [1e9, 0, 0];
      for (let i = 0; i < p.length - 2; i += 2) {
        const ax = p[i], az = p[i + 1], bx = p[i + 2] - ax, bz = p[i + 3] - az, L2 = bx * bx + bz * bz || 1;
        const u = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / L2)), qx = ax + bx * u, qz = az + bz * u, dd = Math.hypot(qx - x, qz - z);
        if (dd < best[0]) best = [dd, qx, qz];
      }
      return best;
    };
    // the ramps running beside a centreline point on this side (nearest point square across, not one of their ends
    // ahead or behind): [centre offset along the normal, width]
    const beside = (q) => {
      const out = [];
      for (const w of links) {
        const [dd, mx, mz] = nearPt(w.pts, q.cx, q.cz);
        if (dd > 40) continue;
        const sc = (mx - q.cx) * q.nx + (mz - q.cz) * q.nz, along = (mx - q.cx) * q.nz - (mz - q.cz) * q.nx;
        if (sc > 0 && Math.abs(along) < 2) out.push([sc, w.width]);
      }
      return out;
    };
    opens.sort((a, b) => a.cz - b.cz);
    const pts = [];
    for (const q of opens) {
      const last = pts[pts.length - 1];
      if (last && Math.hypot(q.cx - last.cx, q.cz - last.cz) < 1) continue;   // the shared end of two SB ways
      // the barrier's road-side foot 0.1 m past the paved shoulder, and 0.3 m past the edge of a ramp on this side
      let req = q.r.hw + padOf(q.r);
      for (const [sc, w] of beside(q)) req = Math.max(req, sc + w / 2 + 0.3);
      pts.push({ ...q, o: req + 0.72 });
    }
    // The face line never comes in closer than required, and steps out or in at most 1 in 12 (the SB pavement narrows
    // by 1.65 m where the exit lane leaves at the 249D gore, z -100).
    const d = [0];
    for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i].cx - pts[i - 1].cx, pts[i].cz - pts[i - 1].cz));
    // A wall run ending just past either end pins the line too, so the barrier carries on straight out of its foot.
    const pins = pts.map((p, i) => ({ d: d[i], o: p.o }));
    for (const [p, dp, sg] of pts.length ? [[pts[0], 0, -1], [pts[pts.length - 1], d[d.length - 1], 1]] : []) {
      const x = p.cx + p.nx * p.o, z = p.cz + p.nz * p.o;
      for (const e of sbEnds) {
        if (e.between || Math.hypot(e.x - x, e.z - z) > 12) continue;
        // along the road (tangent (nz, -nx) on this side) and across it
        const de = (e.x - p.cx) * p.nz - (e.z - p.cz) * p.nx, oe = (e.x - p.cx) * p.nx + (e.z - p.cz) * p.nz;
        if (de * sg > 0) pins.push({ d: dp + de, o: oe });
      }
    }
    const oS = pts.map((_, i) => Math.max(...pins.map((p) => p.o - Math.abs(d[i] - p.d) / 12)));
    // barrier face points (x, z), barrier base y (the road beside it), fence foot (fx, fz, fy)
    const FH = 1.9;
    // The fence stands 2 m behind the barrier, closer (down to 0.8 m) where a street runs right behind (Williams St
    // beside the 249D ramp), and not at all where even that is within about 0.5 m of the street. The barrier stops where its middle would
    // be on a street (the ramp meets Williams St).
    const P = pts.map((p, i) => {
      const o = oS[i], x = p.cx + p.nx * o, z = p.cz + p.nz * o;
      const fo = [2, 1.4, 0.8].find((k) => !blocked(x + p.nx * k, z + p.nz * k) && !blocked(x + p.nx * (k + 0.5), z + p.nz * (k + 0.5))), fx = x + p.nx * (fo ?? 2), fz = z + p.nz * (fo ?? 2);
      const fy = H(fx, fz) - 0.15;
      return { x, z, nx: p.nx, nz: p.nz, s: d[i], y: H(x - p.nx * 0.62, z - p.nz * 0.62), fx, fz, fy, ft: fy + 0.15 + FH, ok: !blocked(x - p.nx * 0.3, z - p.nz * 0.3), fok: fo !== undefined };
    });
    // runs: consecutive samples no more than 2.5 steps apart, none on a street
    const runs = [];
    let cur = [];
    for (const q of [...P, null]) {
      if (q && q.ok && (!cur.length || Math.hypot(q.x - cur[cur.length - 1].x, q.z - cur[cur.length - 1].z) < STEP * 2.5)) { cur.push(q); continue; }
      if (cur.length > 1) runs.push(cur);
      cur = q && q.ok ? [q] : [];
    }
    // The gore south of North Ave: the 249D ramp climbs beside the SB lanes and stands 1-2.5 m over their edge across
    // a 5 m grass slope, until the wall between them starts (z ~240). A Jersey barrier on the ramp's inner edge, facing
    // the ramp, from where the drop passes 0.6 m on, carried to the start of that wall. Its samples use the reversed
    // normal (the barrier's road side toward the ramp), and run north to south so the quads face the ramp.
    const gore = (q) => {
      const e = Math.min(...beside(q).map(([sc, w]) => sc - w / 2));   // the ramp's inner edge
      if (!(e < 40)) return null;
      const x = q.cx + q.nx * (e - 0.72), z = q.cz + q.nz * (e - 0.72);
      return { x, z, nx: -q.nx, nz: -q.nz, s: 0, y: H(q.cx + q.nx * e, q.cz + q.nz * e), fok: false, gore: true, e };
    };
    let gr = [];
    for (const q of pts) {
      const g = q.cz > 140 ? gore(q) : null, w0 = q.r.hw + padOf(q.r);
      if (g && g.e > w0 + 2 && g.y - H(q.cx + q.nx * (w0 + 0.3), q.cz + q.nz * (w0 + 0.3)) > 0.6) { gr.push(g); continue; }
      if (gr.length > 1) runs.push(gr.reverse());
      gr = [];
    }
    if (gr.length) {
      // on to the first sample of the between-wall just north
      const l = gr[gr.length - 1];
      const e = sbEnds.find((w) => w.between && w.cz > l.z && Math.hypot(w.x - l.x, w.z - l.z) < 12), g = e && gore(e);
      if (g) gr.push(g);
      if (gr.length > 1) runs.push(gr.reverse());
    }
    for (const run of runs) {
      // join a wall run ending close by: start (or end) at its last face point, the fence at its coping fence
      if (!run[0].gore) for (const [q, at0] of [[run[0], true], [run[run.length - 1], false]]) {
        let best = null, bd = 9;
        for (const e of sbEnds) { if (e.between) continue; const dd = Math.hypot(e.x - q.x, e.z - q.z); if (dd < bd) { bd = dd; best = e; } }
        if (!best) continue;
        // the fence there runs from the ground (the bank beside the wall's end) up to its height over the coping
        const fx = best.x + best.nx * 0.25, fz = best.z + best.nz * 0.25;
        const j = { x: best.x, z: best.z, nx: best.nx, nz: best.nz, s: q.s + (at0 ? -bd : bd), y: best.yf, fx, fz, fy: Math.min(best.top + 0.06, H(fx, fz) - 0.15), ft: best.top + 0.06 + FH, fok: true };
        if (at0) run.unshift(j); else run.push(j);
      }
      const L = [], R2 = [];
      for (let i = 0; i < run.length - 1; i++) {
        const a = run[i], b = run[i + 1];
        const ja = a.y + 0.03, jb = b.y + 0.03;
        jersey(a, b, ja, jb, Math.min(ja, H(a.x + a.nx * 0.02, a.z + a.nz * 0.02)) - 0.3, Math.min(jb, H(b.x + b.nx * 0.02, b.z + b.nz * 0.02)) - 0.3);
        // fence: posts every 2.6 m in the shader, its foot a little into the ground
        if (a.fok && b.fok && Math.hypot(b.fx - a.fx, b.fz - a.fz) < STEP * 3) {
          // v is the height under the top (FH at the top), so the rails stay level where the panel is taller
          quad(F, [b.fx, b.fy, b.fz], [a.fx, a.fy, a.fz], [a.fx, a.ft, a.fz], [b.fx, b.ft, b.fz], col.picket, [PICKET, 0, 0, FH], [b.s, FH - b.ft + b.fy, a.s, FH - a.ft + a.fy, a.s, FH, b.s, FH]);
          const tx = b.fx - a.fx, tz = b.fz - a.fz, tl = Math.hypot(tx, tz) || 1, ux = (-tz / tl) * 0.12, uz = (tx / tl) * 0.12;
          coll.addPolygon(fl([a.fx - ux, a.fz - uz, b.fx - ux, b.fz - uz, b.fx + ux, b.fz + uz, a.fx + ux, a.fz + uz]),
            { top: Math.max(a.ft, b.ft), bottom: Math.min(a.fy, b.fy) - 0.3, id: 'connector:fence', walkable: false });
        }
        nWalls++;
      }
      // no trees on the barrier or the fence line
      for (const q of run) { L.push(q.x - q.nx * 1, q.z - q.nz * 1); R2.unshift(q.x + q.nx * 3, q.z + q.nz * 3); }
      for (let i = 0; i < R2.length; i += 2) L.push(R2[i], R2[i + 1]);
      treeless.push(fl(L));
    }
    // The Third Street Tunnel (OSM w144417823), a footway under the Connector that Georgia Tech closed in 2008: the
    // campus path ends at its west portal, just in front of the fence. A concrete headwall with the dark opening and a
    // locked black gate; the tunnel itself is not modelled.
    for (const t of ctx.world.roads) {
      if (!t.tunnel || !FOOT.has(t.kind)) continue;
      const p = t.pts, n = p.length;
      for (const [ex, ez, ox, oz] of [[p[0], p[1], p[2], p[3]], [p[n - 2], p[n - 1], p[n - 4], p[n - 3]]]) {
        if (!P.some((q) => q.fok && Math.hypot(q.fx - ex, q.fz - ez) < 6)) continue;
        const ul = Math.hypot(ex - ox, ez - oz) || 1, ux = (ex - ox) / ul, uz = (ez - oz) / ul, y = H(ex, ez), yT = y + 2.9;
        // (b out of the portal, a across it)
        const Q = (a, b, yy) => [ex + ux * b - uz * a, yy, ez + uz * b + ux * a];
        box(G, ex - ux * 0.2, ez - uz * 0.2, 0.2, 2, y - 0.6, yT, Math.atan2(uz, ux), col.wall);
        quad(G, Q(1.3, 0.01, y - 0.05), Q(-1.3, 0.01, y - 0.05), Q(-1.3, 0.01, y + 2.5), Q(1.3, 0.01, y + 2.5), col.vms, [PLAIN]);
        quad(F, Q(1.3, 0.12, y - 0.05), Q(-1.3, 0.12, y - 0.05), Q(-1.3, 0.12, y + 2.45), Q(1.3, 0.12, y + 2.45), col.picket, [PICKET, 0, 0, 2.5], [0, 0, 2.6, 0, 2.6, 2.5, 0, 2.5]);
        const ring = [Q(2, 0.2, 0), Q(-2, 0.2, 0), Q(-2, -0.4, 0), Q(2, -0.4, 0)];
        coll.addPolygon(fl(ring.flatMap((v) => [v[0], v[2]])), { top: yT, bottom: y - 1, id: 'connector:portal', walkable: false });
        treeless.push(fl([Q(3, 1, 0), Q(-3, 1, 0), Q(-3, -1, 0), Q(3, -1, 0)].flatMap((v) => [v[0], v[2]])));
      }
    }
  }

  // ---------------------------------------------------------------- median: barrier or split-level wall, lights
  const sbs = ways.filter((r) => r.main && !r.nb), nbs = ways.filter((r) => r.main && r.nb);
  const lamps = [], medians = [];
  for (const r of sbs) {
    await breathe();
    const n = Math.max(2, Math.ceil(r.len / STEP) + 1);
    let prev = null;
    for (let i = 0; i < n; i++) {
      const s = (r.len * i) / (n - 1), c = at(r, s);
      if (!inMap(c.x, c.z)) { prev = null; continue; }
      let best = null;
      for (const m of waysAt(c.x, c.z)) if (m.main && m.nb) { const h = near(m, c.x, c.z); if (!best || h.d < best.d) best = { ...h, m }; }
      if (!best || best.d > r.hw + best.m.hw + 40) { prev = null; continue; }
      const o = at(best.m, best.s), ux = (o.x - c.x) / best.d, uz = (o.z - c.z) / best.d;
      const gap = best.d - r.hw - best.m.hw;
      if (gap < 0.5) { prev = null; continue; }
      const mid = r.hw + gap / 2, mx = c.x + ux * mid, mz = c.z + uz * mid;
      if (inZone(mx, mz, null, 1) && waysAt(mx, mz).some((w) => !w.main && close(w, mx, mz, w.hw + 0.5))) { prev = null; continue; }
      const yS = onWay(r, c.x + ux * (r.hw + 0.5), c.z + uz * (r.hw + 0.5)), yN = onWay(best.m, o.x - ux * (best.m.hw + 0.5), o.z - uz * (best.m.hw + 0.5));
      const cur = { x: mx, z: mz, yS, yN, ux, uz, gap, s };
      if (gap < 14 && prev) {
        const a = prev, b = cur;
        const split = Math.max(Math.abs(a.yN - a.yS), Math.abs(b.yN - b.yS)) > 0.8;   // either side may be the higher one
        const ya = Math.min(a.yS, a.yN), yb = Math.min(b.yS, b.yN), up = split ? Math.max : Math.min;
        const ta = up(a.yS, a.yN) + 1.15, tb = up(b.yS, b.yN) + 1.15;
        const A = (q, o, y) => [q.x + q.ux * o, y, q.z + q.uz * o];
        // two faces and a top, 0.6 m wide at the top (a tall single-slope barrier; a wall where NB runs higher)
        quad(G, A(a, -0.45, ya - 0.6), A(b, -0.45, yb - 0.6), A(b, -0.3, tb), A(a, -0.3, ta), col.barrier, [split ? WALL : BARRIER, a.s, ta]);
        quad(G, A(b, 0.45, yb - 0.6), A(a, 0.45, ya - 0.6), A(a, 0.3, ta), A(b, 0.3, tb), col.barrier, [BARRIER]);
        quad(G, A(a, -0.3, ta), A(b, -0.3, tb), A(b, 0.3, tb), A(a, 0.3, ta), col.coping, [COPING]);
        coll.addPolygon(fl([...[-0.45, 0.45].flatMap((o) => [a.x + a.ux * o, a.z + a.uz * o]), ...[0.45, -0.45].flatMap((o) => [b.x + b.ux * o, b.z + b.uz * o])]),
          { top: Math.max(ta, tb), bottom: Math.min(ya, yb) - 1, id: 'connector:median', walkable: split });
        treeless.push(fl([a.x - a.ux * 2, a.z - a.uz * 2, b.x - b.ux * 2, b.z - b.uz * 2, b.x + b.ux * 2, b.z + b.uz * 2, a.x + a.ux * 2, a.z + a.uz * 2]));
      }
      if (gap < 40) medians.push(cur);
      prev = gap < 14 ? cur : null;
    }
  }
  // On a viaduct they stand on the parapet between the two carriageways.
  for (const r of planks) if (r.main && !r.nb && r.deck) for (let s = 0; s <= r.len; s += STEP) {
    const c = at(r, s);
    let best = null;
    for (const m of planks) if (m.main && m.nb && m.deck && Math.abs(m.p[0] - c.x) < 400) { const h = near(m, c.x, c.z); if (!best || h.d < best.d) best = { ...h, m }; }
    if (!best || !inMap(c.x, c.z) || best.d > r.hw + best.m.hw + 40) continue;
    const o = at(best.m, best.s), ux = (o.x - c.x) / best.d, uz = (o.z - c.z) / best.d, mid = r.hw + 2.35, y = onWay(r, c.x, c.z);
    medians.push({ x: c.x + ux * mid, z: c.z + uz * mid, yS: y, yN: y, ux, uz, gap: 4.7 });
  }
  for (const q of medians) {
    const y = Math.max(q.yS, q.yN) + 2;
    if (lamps.some((l) => Math.hypot(l.x - q.x, l.z - q.z) < 52) || hits(q.x, q.z, q.x, q.z, 0.3, y - 2, y + 2)) continue;
    if (every.some((w) => !w.main && close(w, q.x, q.z, w.hw + 0.5) && Math.abs(onWay(w, q.x, q.z) - y + 2) < 2)) continue;   // a ramp runs in the median here
    if ([0, 6, -6].some((d) => { const x = q.x + q.uz * d, z = q.z - q.ux * d; return decks.some((e) => inDeckRing(x, z, e) && e.heightAt(x, z) > y); })) continue;   // no pole through a deck
    if (q.x > 1172 && q.x < 1262 && q.z > 1088 && q.z < 1210) continue;   // nor through the lid at Courtland St (the region's own deck)
    lamps.push(q);
  }
  // Twin-arm davit poles on the median (about 13 m), cobra heads over the lanes (p17).
  for (const q of lamps) {
    const y0 = Math.max(q.yS, q.yN) + (q.gap < 14 ? 1.1 : 0), top = Math.max(q.yS, q.yN) + 13;
    member(G, [q.x, y0 - 0.3, q.z], [q.x, top, q.z], 0.26, col.steel);
    for (const sg of [-1, 1]) {
      const reach = Math.min(4.2, q.gap / 2 + 2.6);
      const ex = q.x + q.ux * sg * reach, ez = q.z + q.uz * sg * reach;
      member(G, [q.x, top - 1.6, q.z], [q.x + q.ux * sg * reach * 0.55, top + 0.25, q.z + q.uz * sg * reach * 0.55], 0.14, col.steel);
      member(G, [q.x + q.ux * sg * reach * 0.55, top + 0.25, q.z + q.uz * sg * reach * 0.55], [ex, top + 0.05, ez], 0.14, col.steel);
      box(G, ex + q.ux * sg * 0.35, ez + q.uz * sg * 0.35, 0.55, 0.225, top - 0.3, top + 0.05, Math.atan2(q.uz, q.ux), col.lampHead, [LAMP]);
    }
    coll.addCircle(q.x, q.z, 0.25, { top, bottom: y0 - 2, id: 'connector:pole', walkable: false });
  }

  // ---------------------------------------------------------------- side barriers: along every main line and, on ramps,
  // where the ground falls away. Not where a wall stands, another road's pavement runs on, or the median barrier is near.
  for (const { r, side, n, walled, open, rail } of bare) {
    await breathe();
    let run = [];
    for (let i = 0; i <= n; i++) {
      let q = null;
      if (i < n && !walled[i] && !open[i]) {
        const s = (r.len * i) / (n - 1), c = at(r, s), nx = -c.tz * side, nz = c.tx * side, o = (r.hw + padOf(r)) * (r.main ? ctx.ground.taper(r.id, s, r.len) : 1) + 0.72;
        const x = c.x + nx * o, z = c.z + nz * o, y = onWay(r, x - nx * 0.62, z - nz * 0.62);
        const drop = y - H(c.x + nx * (o + 4), c.z + nz * (o + 4));
        if (inMap(x, z) && (r.main || drop > 1) && (laid.get(r).length || !blocked(x, z)) && !(deckAt(x, z)?.heightAt(x, z) < y + 4) && Math.abs(y - onWay(r, c.x, c.z)) < (laid.get(r).length ? 2 : 1.2)
          && !waysAt(x, z).some((w) => w !== r && (close(w, x, z, w.hw + padOf(w) + (w.main && r.main && w.nb === r.nb ? 0.5 : 0.8)) || (r.main && w.main && w.nb !== r.nb && close(w, x, z, w.hw + 13))))
          && !planks.some((w) => w.deck && inDeckRing(x, z, w.deck) && Math.abs(w.deck.heightAt(x, z) - y) < 2)) q = { x, z, nx, nz, s, i, y: y + 0.03 };
      }
      if (q) { run.push(q); continue; }
      if (run.length > (r.main ? 2 : 4)) for (const q of run) rail[q.i] = true;
      if (run.length > (r.main ? 2 : 4)) for (let k = 0; k < run.length - 1; k++) {   // (no stub beside a ramp)
        const [a, b] = side > 0 ? [run[k], run[k + 1]] : [run[k + 1], run[k]];
        jersey(a, b, a.y, b.y, Math.min(a.y, H(a.x, a.z)) - 0.3, Math.min(b.y, H(b.x, b.z)) - 0.3);
      }
      if (run.length > (r.main ? 2 : 4)) for (const [q, e] of [[run[0], -side], [run[run.length - 1], side]]) {   // its ends, closed
        const P = (o, y) => [q.x + q.nx * o, q.y + y, q.z + q.nz * o], f = [P(0.02, -0.6), P(-0.62, -0.6), P(-0.5, 0.33), P(-0.16, 0.81), P(0.02, 0.81)];
        for (const [i, j, k, l] of e > 0 ? [[0, 1, 2, 2], [0, 2, 3, 4]] : [[0, 2, 1, 1], [0, 4, 3, 2]]) quad(G, f[i], f[j], f[k], f[l], col.barrier, [BARRIER]);
      }
      run = [];
    }
  }

  solidJersey();

  // ---------------------------------------------------------------- shoulders: asphalt from the lane edge to the barrier
  // (a surveyed ramp gets a strip under its whole width: its ribbon tapers, and its ground belongs to the lower road beside it)
  for (const r of [...sbs, ...nbs, ...ways.filter((w) => !w.main && laid.get(w).length)]) {
    await breathe();
    const n = Math.max(2, Math.ceil(r.len / STEP) + 1), far = laid.get(r).length;   // (surveyed: asphalt right up to the walls and the median)
    const face = [1, -1].map((side) => bare.find((q) => q.r === r && q.side === side));
    let prev = null;
    for (let i = 0; i < n; i++) {
      const s = (r.len * i) / (n - 1), c = at(r, s);
      if (!inMap(c.x, c.z)) { prev = null; continue; }
      const cur = { c, o: [] };
      for (const side of [1, -1]) {
        const nx = -c.tz * side, nz = c.tx * side;
        const b = far && face[side > 0 ? 0 : 1], wall = b && b.walled[i];
        let out = wall ? wall - 0.5 : r.main ? r.e - 0.6 : r.hw + (b?.rail[i] ? 0.3 : 1.8);
        let mid = Infinity;   // to halfway across the median
        for (const m of waysAt(c.x, c.z)) {
          if (m.main && m.nb !== r.nb && close(m, c.x + nx * (r.hw + 2), c.z + nz * (r.hw + 2), m.hw + 16)) { const D = near(m, c.x, c.z).d; mid = Math.min(mid, (D - m.hw + r.hw) / 2); }
        }
        out = far && mid < r.hw + 7 ? mid - 0.4 : Math.min(out, mid - 0.5);
        let o = out;
        while (o > (r.main ? r.hw + 0.3 : 1.5) && waysAt(c.x, c.z).some((w) => w !== r && close(w, c.x + nx * o, c.z + nz * o, w.hw + (r.main ? 0.3 : padOf(w) + 0.3)))) o -= 0.5;
        cur.o.push(o);
      }
      if (prev) for (let k = 0; k < 2; k++) {
        const side = k ? -1 : 1, a = prev, b = cur, oa = a.o[k], ob = b.o[k], w0 = r.main ? r.hw + padOf(r) - 0.1 : 0;
        if (oa < w0 + 0.3 || ob < w0 + 0.3) continue;
        const pt = (q, o) => { const nx = -q.c.tz * side, nz = q.c.tx * side, x = q.c.x + nx * o, z = q.c.z + nz * o; return [x, onWay(r, x, z) + (r.main ? 0.05 : 0.02), z]; };
        const A0 = pt(a, w0), A1 = pt(a, oa), B0 = pt(b, w0), B1 = pt(b, ob);
        if (side > 0) quad(G, A0, A1, B1, B0, col.shoulder, [ASPH]); else quad(G, A1, A0, B0, B1, col.shoulder, [ASPH]);
        // its side, where the ground beside a ramp hangs lower
        const ga = H(A1[0], A1[2]), gb = H(B1[0], B1[2]);
        if (r.main || Math.max(A1[1] - ga, B1[1] - gb) < 0.12) continue;
        const A2 = [A1[0], ga - 0.2, A1[2]], B2 = [B1[0], gb - 0.2, B1[2]];
        if (side > 0) quad(G, B1, A1, A2, B2, col.barrier, [PLAIN]); else quad(G, A1, B1, B2, A2, col.barrier, [PLAIN]);
      }
      prev = cur;
    }
  }

  // ---------------------------------------------------------------- high masts near 14th Street (p07, p11, p22)
  for (const [zt, sgn] of [[-1380, 1], [-1250, -1], [-1180, 1]]) {
    let best = null;
    for (const q of tops) if (Math.sign(q.nx) === sgn && (!best || Math.abs(q.z - zt) < Math.abs(best.z - zt))) best = q;
    if (!best || Math.abs(best.z - zt) > 40) continue;
    const x = best.x + best.nx * 2.2, z = best.z + best.nz * 2.2, y0 = best.top, top = y0 + 30;
    member(G, [x, y0 - 0.5, z], [x, top, z], 0.7, col.steel);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      box(G, x + Math.cos(a) * 1.1, z + Math.sin(a) * 1.1, 0.35, 0.2, top - 0.1, top + 0.45, a, col.lampHead, [LAMP]);
    }
    box(G, x, z, 1.3, 1.3, top + 0.4, top + 0.65, 0, col.steel);
    coll.addCircle(x, z, 0.45, { top, bottom: y0 - 2, id: 'connector:mast', walkable: false });
  }

  // ---------------------------------------------------------------- decks: median piers, fascia signs
  // Where a carriageway passes under a deck: [s_in, s_out, deck]. A sidewalk deck that is part of a road deck (host)
  // counts as that deck, so the walks and road make one crossing: one set of girders, fascia and fence.
  const deckOf = (d) => (d && d.host && decks.find((e) => e.id === d.host)) || d;
  const inBridge = (x, z, d) => inDeckRing(x, z, d) || decks.some((e) => e.host === d.id && inDeckRing(x, z, e));
  const underMemo = new Map();
  const under = (r) => {
    if (underMemo.has(r)) return underMemo.get(r);
    const out = [];
    underMemo.set(r, out);
    let cur = null;
    for (let s = 0; s <= r.len; s += 1) {
      const c = at(r, s), d = deckOf(deckAt(c.x, c.z));
      if (d && (!cur || cur.d !== d)) { if (cur) out.push(cur); cur = { s0: s, s1: s, d }; }
      else if (d && cur) cur.s1 = s;
      else if (!d && cur) { out.push(cur); cur = null; }
    }
    if (cur) out.push(cur);
    return out;
  };
  await breathe();
  const crossings = [];
  for (const r of [...sbs, ...nbs]) for (const u of under(r)) if (u.s1 - u.s0 > 6) crossings.push({ r, ...u });
  for (const a of crossings) {
    if (a.r.nb) continue;
    await breathe();
    const b = crossings.find((q) => q.r.nb && q.d === a.d);
    if (!b) continue;
    const ca = at(a.r, (a.s0 + a.s1) / 2), cb = at(b.r, (b.s0 + b.s1) / 2);
    const D = Math.hypot(cb.x - ca.x, cb.z - ca.z), ux = (cb.x - ca.x) / D, uz = (cb.z - ca.z) / D;
    const gap = D - a.r.hw - b.r.hw;
    if (gap < 0.8 || gap > 45) continue;
    const off = a.r.hw + gap / 2;
    let mx = ca.x + ux * off, mz = ca.z + uz * off;
    const len0 = Math.max(a.s1 - a.s0, b.s1 - b.s0) + 1.5, yaw = Math.atan2(ca.tz, ca.tx);
    // The two carriageways need not run parallel under a long deck: the pier's ends come in until they stay 0.3 m off
    // every paved width (a box drawn on the median's middle line ran onto the NB shoulder under the Piedmont Ave deck).
    // Where that leaves less than 3 m the median is narrow all along: the whole pier stands (the I-85 bridge at x 494).
    const paved = (t) => waysAt(mx + ca.tx * t, mz + ca.tz * t).some((w) => close(w, mx + ca.tx * t, mz + ca.tz * t, w.hw + padOf(w) + 0.3));
    let t0 = -len0 / 2, t1 = len0 / 2;
    while (t0 < t1 && paved(t0)) t0 += 0.5;
    while (t1 > t0 && paved(t1)) t1 -= 0.5;
    if (t1 - t0 < 3) { t0 = -len0 / 2; t1 = len0 / 2; }
    const len = t1 - t0;
    mx += ca.tx * (t0 + t1) / 2; mz += ca.tz * (t0 + t1) / 2;
    const yb = Math.min(H(mx, mz), H(ca.x, ca.z)) - 0.8, yt = a.d.heightAt(mx, mz) - 1.24;
    if (yt - yb < 2 || hits(mx - ca.tx * len / 2, mz - ca.tz * len / 2, mx + ca.tx * len / 2, mz + ca.tz * len / 2, 0.6, yb, yt)) continue;
    box(G, mx, mz, len / 2, 0.6, yb, yt, yaw, col.pier, [WALL, 0, yt]);
    // collide.addBox turns the other way round from box() above, hence -yaw.
    coll.addBox(mx, mz, len / 2, 0.6, -yaw, { top: yt, bottom: yb - 1, id: 'connector:pier', walkable: false });
  }

  // Girders under each deck, across the trench (dark steel at North Ave, light beams elsewhere; p03, p08, p13).
  const GIRDER = { w38976991: ['#4A4642', 1.1], w42106698: ['#BDB8AC', 0.7], w9276298: ['#CFCBC0', 0.9], w287527637: ['#CFCBC0', 0.9], w560940891: ['#CBC6B9', 0.9] };
  const seenDeck = new Set();
  for (const a of crossings) {
    if (seenDeck.has(a.d)) continue;
    await breathe();
    seenDeck.add(a.d);
    const [hex, gd] = GIRDER[a.d.id] || ['#BDB8AC', 0.7], gc = C(hex);
    const n = Math.max(2, Math.round((a.s1 - a.s0) / 2.6));
    for (let i = 0; i <= n; i++) {
      const c = at(a.r, a.s0 + 0.5 + ((a.s1 - a.s0 - 1) * i) / n), ex = -c.tz, ez = c.tx;
      const end = (sg) => {
        let t = 0;
        while (t < 90) {
          const x = c.x + ex * sg * (t + 1), z = c.z + ez * sg * (t + 1);
          if (!inBridge(x, z, a.d) || H(x, z) > a.d.heightAt(x, z) - 1.25 - gd) break;
          t += 1;
        }
        return t;
      };
      const t0 = end(-1), t1 = end(1);
      if (t0 + t1 < 8) continue;
      const p0 = [c.x - ex * t0, 0, c.z - ez * t0], p1 = [c.x + ex * t1, 0, c.z + ez * t1];
      const y0 = a.d.heightAt(p0[0], p0[2]) - 1.21, y1 = a.d.heightAt(p1[0], p1[2]) - 1.21, w = i === 0 || i === n ? 0.5 : 0.36;
      const P = (q, y, o) => [q[0] + c.tx * o, y, q[2] + c.tz * o];
      quad(G, P(p0, y0 - gd, -w), P(p1, y1 - gd, -w), P(p1, y1, -w), P(p0, y0, -w), gc, [PLAIN]);
      quad(G, P(p1, y1 - gd, w), P(p0, y0 - gd, w), P(p0, y0, w), P(p1, y1, w), gc, [PLAIN]);
      quad(G, P(p0, y0 - gd, w), P(p1, y1 - gd, w), P(p1, y1 - gd, -w), P(p0, y0 - gd, -w), gc, [PLAIN]);
      // tall chain-link on the parapets of the road bridges (p03, p06; 14th has 3 m panels, p08)
      if ((i === 0 || i === n) && a.d.kind === 'bridge' && Math.abs(ex * a.d.dx + ez * a.d.dz) > 0.985) {
        const o = i === 0 ? -w - 0.6 : w + 0.6, h0 = y0 + 2.21, h1 = y1 + 2.21, fh = 2.8;
        quad(F, P(p0, h0, o), P(p1, h1, o), P(p1, h1 + fh, o), P(p0, h0 + fh, o), col.chain, [CHAIN, 0, 0, fh], [0, 0, t0 + t1, 0, t0 + t1, fh, 0, fh]);
        for (let t = 0; t <= t0 + t1; t += 9) {
          const q = [p0[0] + ex * t, 0, p0[2] + ez * t], y = a.d.heightAt(q[0] + c.tx * o, q[2] + c.tz * o) + 1.0;
          member(G, P(q, y - 1.2, o), P(q, y + fh + 2.2, o), 0.16, col.steel);
          box(G, q[0] + c.tx * o, q[2] + c.tz * o, 0.55, 0.225, y + fh + 2.0, y + fh + 2.3, Math.atan2(ez, ex), col.lampHead, [LAMP]);
        }
      }
    }
  }

  // The same fence and lights on a bridge that crosses at a slant: along its own edges, over the cut, not where a house stands.
  // (Inside RECT the region's decks are wider than these, down to a lid at Courtland St, and bring their own parapets.)
  for (const D of seenDeck) if (D.kind === 'bridge' && !GIRDER[D.id]) for (const d of [D, ...decks.filter((e) => e.host === D.id)]) {
    if (crossings.some((a) => { const c = a.d === D && at(a.r, (a.s0 + a.s1) / 2); return c && Math.abs(c.tx * D.dx + c.tz * D.dz) < 0.175; })) continue;   // (square across: above)
    const R = d.ring, m = R.length / 2, fh = 2.8;
    let run = 0;
    for (let i = 0; i < m; i++) {
      const ax = R[i * 2], az = R[i * 2 + 1], j = ((i + 1) % m) * 2, L = Math.hypot(R[j] - ax, R[j + 1] - az), ex = (R[j] - ax) / L, ez = (R[j + 1] - az) / L;
      if (L < 0.05 || Math.abs(ex * d.dx + ez * d.dz) < 0.64) continue;
      const k = Math.ceil(L / 4), P = (s, o, y) => { const x = ax + ex * s, z = az + ez * s; return [x + ez * o, d.heightAt(x, z) + y, z - ex * o]; };   // o: outward
      for (let q = 0; q < k; q++) {
        const s0 = (L * q) / k, s1 = (L * (q + 1)) / k, [x, y, z] = P((s0 + s1) / 2, 1.5, 0);
        if (H(x, z) > y - 4 || blocked(x + ez, z - ex) || blocked(x, z) || (z > RECT[1] && x < RECT[2]) || decks.some((e) => e !== d && inDeckRing(x, z, e) && Math.abs(e.heightAt(x, z) - y) < 2)) continue;
        quad(F, P(s0, -0.17, 1), P(s1, -0.17, 1), P(s1, -0.17, 1 + fh), P(s0, -0.17, 1 + fh), col.chain, [CHAIN, 0, 0, fh], [run, 0, run + s1 - s0, 0, run + s1 - s0, fh, run, fh]);
        if (Math.floor(run / 9) !== Math.floor((run + s1 - s0) / 9) || !run) {
          const b = P(s0, -0.17, 0);
          const lit = Math.floor((run + s1 - s0) / 9) % 3 === 1;   // a post every 9 m, a light on every third
          member(G, [b[0], b[1] - 0.2, b[2]], [b[0], b[1] + fh + (lit ? 3.2 : 1), b[2]], lit ? 0.16 : 0.1, col.steel);
          if (lit) box(G, b[0], b[2], 0.55, 0.225, b[1] + fh + 3, b[1] + fh + 3.3, Math.atan2(ex, -ez), col.lampHead, [LAMP]);
        }
        run += s1 - s0;
      }
    }
  }

  // ---------------------------------------------------------------- the motorways' own bridges (planks): girders under the
  // slab and bents every 28 m, their columns clear of the streets, tracks and roads below.
  const below = ctx.world.roads.filter((r) => !FOOT.has(r.kind) && !r.bridge);
  const cols = [];
  for (const r of planks) {
    await breathe();
    const d = r.deck;
    if (!d || d.plank.solid) continue;
    const bb = dbb.get(d), hw = d.plank.hw, SL = 1.2, GD = 0.8;
    const under1 = below.filter((q) => { for (let i = 0; i < q.pts.length - 2; i += 2) if (Math.max(q.pts[i], q.pts[i + 2]) > bb[0] - 9 && Math.min(q.pts[i], q.pts[i + 2]) < bb[2] + 9 && Math.max(q.pts[i + 1], q.pts[i + 3]) > bb[1] - 9 && Math.min(q.pts[i + 1], q.pts[i + 3]) < bb[3] + 9) return true; return false; });
    const others = decks.filter((e) => e !== d && e.plank && dbb.get(e)[0] < bb[2] && dbb.get(e)[2] > bb[0] && dbb.get(e)[1] < bb[3] && dbb.get(e)[3] > bb[1]);
    const Q = (c, o, y) => [c.x - c.tz * o, y, c.z + c.tx * o];
    const free = (x, z, y) => !blocked(x, z) && !hits(x, z, x, z, nC > 1 ? 0.6 : 0.9, H(x, z) - 1, y) && !under1.some((q) => streetNear({ p: q.pts }, x, z)[0] < (q.width || 3.2) / 2 + 1.5) && !others.some((e) => inDeckRing(x, z, e) && e.heightAt(x, z) < y - 2) && !cols.some((q) => Math.hypot(q[0] - x, q[1] - z) < 2.4);
    const nC = hw < 5.5 ? 1 : Math.max(2, Math.round((2 * hw) / 7));
    const m = Math.max(1, Math.ceil(r.len / 12)), k = Math.max(2, Math.round((2 * hw) / 3.4));
    let a = null;
    for (let i = 0; i <= m; i++) {
      const c = at(r, (r.len * i) / m);
      c.y = Array.from({ length: k + 1 }, (_, j) => { const o = -hw + 0.5 + ((2 * hw - 1) * j) / k, q = Q(c, o, 0); return [o, d.heightAt(q[0], q[2]) - SL, H(q[0], q[2])]; });
      if (a) for (let j = 0; j <= k; j++) {
        const [o, ya, ga] = a.y[j], [, yb, gb] = c.y[j];
        if (ga > ya - 0.1 && gb > yb - 0.1) continue;
        const A = (u, y) => Q(a, o + u, y), B = (u, y) => Q(c, o + u, y);
        quad(G, A(0.2, ya - GD), B(0.2, yb - GD), B(0.2, yb), A(0.2, ya), col.pier, [PLAIN]);
        quad(G, B(-0.2, yb - GD), A(-0.2, ya - GD), A(-0.2, ya), B(-0.2, yb), col.pier, [PLAIN]);
        quad(G, A(-0.2, ya - GD), B(-0.2, yb - GD), B(0.2, yb - GD), A(0.2, ya - GD), col.pier, [PLAIN]);
      }
      a = c;
    }
    const nB = Math.max(1, Math.round(r.len / 28));
    for (let i = 0; i < nB && r.len > 12; i++) {
      let best = null;
      for (const ds of [0, -3, 3, -6, 6, -9, 9, -12, 12]) {
        const s = ((i + 0.5) * r.len) / nB + ds;
        if (s < 2 || s > r.len - 2) continue;
        const c = at(r, s), y = d.heightAt(c.x, c.z) - SL - GD, ok = [];
        for (let j = 0; j < nC; j++) { const o = nC > 1 ? -hw + 1.8 + ((2 * hw - 3.6) * j) / (nC - 1) : 0, [x, , z] = Q(c, o, 0); if (inMap(x, z) && y - H(x, z) > 1.5 && free(x, z, y)) ok.push(o); }
        if (ok.length && (!best || ok.length > best.ok.length)) best = { c, y, ok };
      }
      if (!best || best.ok.length < Math.ceil(nC / 2)) continue;
      const { c, y, ok } = best, o0 = nC > 1 ? Math.min(...ok) - 1 : -hw + 1, o1 = nC > 1 ? Math.max(...ok) + 1 : hw - 1, mid = Q(c, (o0 + o1) / 2, 0);
      // a cap across the columns where there is height for it
      let low = -Infinity;
      for (let o = o0; o <= o1; o += 1) { const q = Q(c, o, 0); low = Math.max(low, H(q[0], q[2])); }
      const cap = y - low > 5.6 ? 1.1 : y - low > 3 ? 0.6 : 0, yaw = Math.atan2(c.tx, -c.tz);
      const B = (o, s) => [c.x - c.tz * o + c.tx * s, y - cap, c.z + c.tx * o + c.tz * s];
      if (cap) { box(G, mid[0], mid[2], (o1 - o0) / 2, 0.8, y - cap, y + 0.03, yaw, col.pier); quad(G, B(o0, -0.8), B(o0, 0.8), B(o1, 0.8), B(o1, -0.8), col.pier, [PLAIN]); }
      for (const o of ok) {
        const [x, , z] = Q(c, o, 0), y0 = H(x, z) - 0.5, rad = nC > 1 ? 0.6 : 0.9;
        for (let j = 0; j < 10; j++) {
          const t0 = ((j + 1) / 10) * Math.PI * 2, t1 = (j / 10) * Math.PI * 2, p0 = [x + Math.cos(t0) * rad, z + Math.sin(t0) * rad], p1 = [x + Math.cos(t1) * rad, z + Math.sin(t1) * rad];
          quad(G, [p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y - cap, p1[1]], [p0[0], y - cap, p0[1]], col.pier, [PLAIN]);
        }
        coll.addCircle(x, z, rad, { top: y, bottom: y0 - 2, id: 'connector:pier', walkable: false });
        cols.push([x, z]);
      }
    }
  }

  // ---------------------------------------------------------------- signs
  await breathe();
  const atlas = makeAtlas(THREE);
  const signAt = (cx, cy, cz, fx, fz, rx, rz, idx, hw = SIGN_W / 2, hh = SIGN_H / 2) => {
    // panel facing (fx, fz), centre (cx, cy, cz), right vector (rx, rz) as seen by the driver
    const col0 = idx % 4, row0 = Math.floor(idx / 4), AH = ROWS * CELL_H;
    const u0 = (col0 * CELL_W) / 2048, u1 = ((col0 + 1) * CELL_W) / 2048, v1 = 1 - (row0 * CELL_H) / AH, v0 = 1 - ((row0 + 1) * CELL_H) / AH;
    const p = (a, b) => [cx + rx * a, cy + b, cz + rz * a];
    quad(S, p(-hw, -hh), p(hw, -hh), p(hw, hh), p(-hw, hh), col.signBack, [0], [u0, v0, u1, v0, u1, v1, u0, v1]);
    // back and edges in plain galvanised grey
    const q = (a, b, o) => [cx + rx * a - fx * o, cy + b, cz + rz * a - fz * o];
    quad(G, q(hw, -hh, 0.12), q(-hw, -hh, 0.12), q(-hw, hh, 0.12), q(hw, hh, 0.12), col.signBack, [PLAIN]);
    quad(G, q(-hw, hh, 0.02), q(hw, hh, 0.02), q(hw, hh, 0.12), q(-hw, hh, 0.12), col.signBack, [PLAIN]);
  };
  const gantries = [];
  for (const set of SETS) {
    const cand = every.filter((r) => r.main && r.nb === set.nb);
    let best = null;
    for (const r of cand) {
      if (set.deck) {
        const us = under(r);
        for (let j = 0; j < us.length; j++) {
          if (us[j].d.id !== set.deck) continue;
          let j0 = j;   // a sidewalk deck mapped beside the road deck comes first: hang the signs on the outer face
          while (j0 > 0 && us[j0].s0 - us[j0 - 1].s1 < 8) j0--;
          if (us[j0].s0 < 0.5) continue;   // this way starts under the deck: its face is on the way before
          const c = at(r, us[j0].s0);
          if (!best || Math.abs(c.z - set.z) < Math.abs(best.c.z - set.z)) best = { r, s: us[j0].s0 - 0.4, c, d: us[j].d };
        }
      } else {
        for (let s = 0; s <= r.len; s += 2) { const c = at(r, s); if (Math.abs(c.z - set.z) < 2 && (set.x === undefined || Math.abs(c.x - set.x) < 60) && (!best || Math.abs(c.z - set.z) < Math.abs(best.c.z - set.z))) best = { r, s, c }; }
      }
    }
    if (!best) continue;
    const { r } = best, c = at(r, best.s), fx = -c.tx, fz = -c.tz;   // faces oncoming traffic
    const rx = -c.tz, rz = c.tx;                                       // driver's right
    const floor = onWay(r, c.x, c.z);
    const k = set.signs.length, span = k * SIGN_W + (k - 1) * 0.7;
    let base;
    if (set.deck) {
      // bottoms 0.3 m below the girder soffit, so the panels rise above the parapet (p03, p15)
      const dh = best.d.heightAt(c.x + c.tx * 1.5, c.z + c.tz * 1.5), gd = (GIRDER[best.d.id] || [0, 0.7])[1];
      base = Math.max(floor + 5.1, dh - 1.21 - gd - 0.3);
    } else base = floor + 5.6;
    const cy = base + SIGN_H / 2;
    for (let i = 0; i < k; i++) {
      const o = -span / 2 + SIGN_W / 2 + i * (SIGN_W + 0.7) + (set.nb ? 1.2 : -1.2);
      let qx = c.x + rx * o + fx * 0.05, qz = c.z + rz * o + fz * 0.05;
      const inDeck = (x, z) => [-1, 0, 1].some((e) => deckAt(x - fx * 0.2 + rx * e * SIGN_W / 2, z - fz * 0.2 + rz * e * SIGN_W / 2));
      if (set.deck) for (let t = 0; t < 16 && inDeck(qx, qz); t++) { qx += fx * 0.5; qz += fz * 0.5; }   // whole panel in front of a skewed face
      signAt(qx, cy, qz, fx, fz, rx, rz, set.signs[i]);
    }
    if (!set.deck) gantries.push({ c, r, rx, rz, fx, fz, floor, top: base + SIGN_H + 0.3, vms: set.vms, base });
  }
  // SPEED LIMIT 55 on one post on the SB median shoulder, beside the barrier (p14): 0.9 x 1.2 m, 2.1 m up, facing
  // southbound traffic.
  for (const r of sbs) {
    let s = -1;
    for (let t = 0; t <= r.len; t += 2) if (Math.abs(at(r, t).z + 60) < 1.5) { s = t; break; }
    if (s < 0) continue;
    const c = at(r, s), rx = -c.tz, rz = c.tx, gap = Math.min(...nbs.map((m) => near(m, c.x, c.z).d - m.hw)) - r.hw;
    const o = -(r.hw + Math.max(0.6, Math.min(1.5, gap / 2 - 0.8))), x = c.x + rx * o, z = c.z + rz * o, y = H(x, z);
    member(G, [x + c.tx * 0.2, y - 0.3, z + c.tz * 0.2], [x + c.tx * 0.2, y + 3.3, z + c.tz * 0.2], 0.1, col.steel);
    signAt(x, y + 2.7, z, -c.tx, -c.tz, rx, rz, 15, 0.45, 0.6);
    coll.addCircle(x, z, 0.12, { top: y + 3.3, bottom: y - 1, id: 'connector:post', walkable: false });
    break;
  }
  // Truss gantries: two posts beyond the shoulders, a box truss over the lanes (p05, p14, p28).
  for (const g of gantries) {
    const w0 = g.r.hw + (g.r.deck ? 2.25 : 2.2), yT = g.top, yB = g.base + 0.2, W = [w0, w0];   // W: left leg, right leg
    for (const sg of [-1, 1]) {
      // a leg that would stand in a ramp beside the road goes to its far side
      const leg = (w) => { const x = g.c.x + g.rx * w * sg, z = g.c.z + g.rz * w * sg; return { w, x, z, y0: w === w0 || (g.r.deck && inDeckRing(x, z, g.r.deck)) ? onWay(g.r, x, z) : H(x, z) }; };
      let q = leg(w0);
      for (let w = w0; w < w0 + 14; w += 0.5) { const t = leg(w), cx = t.x - g.fx * 0.95, cz = t.z - g.fz * 0.95; if (!hits(cx, cz, cx, cz, 0.7, t.y0 - 2, yT)) { q = t; break; } }
      const { x, z, y0 } = q;
      W[sg > 0 ? 1 : 0] = q.w;
      member(G, [x - g.fx * 0.5, y0 - 0.3, z - g.fz * 0.5], [x - g.fx * 0.5, yT, z - g.fz * 0.5], 0.32, col.truss);
      member(G, [x - g.fx * 1.4, y0 - 0.3, z - g.fz * 1.4], [x - g.fx * 1.4, yT, z - g.fz * 1.4], 0.32, col.truss);
      coll.addCircle(x - g.fx * 0.95, z - g.fz * 0.95, 0.7, { top: yT, bottom: y0 - 2, id: 'connector:gantry', walkable: false });
    }
    const P = (o, y, d) => [g.c.x + g.rx * o - g.fx * d, y, g.c.z + g.rz * o - g.fz * d];
    for (const y of [yT, yB]) for (const d of [0.5, 1.4]) member(G, P(-W[0], y, d), P(W[1], y, d), 0.16, col.truss);
    const span = W[0] + W[1], bays = Math.round(span / 2.2);
    for (let i = 0; i < bays; i++) {
      const o0 = -W[0] + (span * i) / bays, o1 = -W[0] + (span * (i + 1)) / bays;
      for (const d of [0.5, 1.4]) member(G, P(o0, yB, d), P(o1, yT, d), 0.07, col.truss);
    }
    if (g.vms) {   // dark variable message sign over the middle lanes
      box(G, g.c.x + g.fx * 0.3 - g.fx * 0.6, g.c.z + g.fz * 0.3 - g.fz * 0.6, 4.2, 0.5, yB - 0.2, yT - 0.1, Math.atan2(g.rz, g.rx), col.vms, [PLAIN]);
    }
  }

  await breathe();
  const b17 = bridge17(ctx, { inRing, G, F, quad, member, box, col, coll, fl, treeless, C });

  // ---------------------------------------------------------------- meshes
  const toGeom = (g, uv) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(g.P, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.N, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(g.Cc, 3));
    geo.setAttribute('aK', new THREE.Int16BufferAttribute(g.K.map((v) => Math.round(v * 40)), 4));   // steps of 2.5 cm
    if (uv) geo.setAttribute('aUV', new THREE.Float32BufferAttribute(g.U, 2));
    geo.setIndex(g.I);
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    return geo;
  };
  const kPars = 'attribute vec4 aK; varying vec4 vK;';
  const concrete = ctx.look.litMaterial({
    vertexColors: true, vertexPars: kPars, vertexMain: 'vK = aK / 40.0;',
    fragmentPars: 'varying vec4 vK; uniform vec3 uJoint; uniform vec3 uStain; uniform vec3 uLamp; uniform vec3 uPaint; uniform vec3 uYellow;',
    fragmentMain: CONCRETE_FRAG,
    uniforms: { uJoint: { value: ctx.look.linV('#8E8370') }, uStain: { value: ctx.look.linV('#8F8A80') }, uLamp: { value: ctx.look.linV('#FFB45A') },
      uPaint: { value: ctx.look.linV('#ECECE6') }, uYellow: { value: ctx.look.linV('#E0BE4A') } },
  });
  const fence = ctx.look.litMaterial({
    vertexColors: true, side: THREE.DoubleSide, vertexPars: kPars + ' attribute vec2 aUV; varying vec2 vUV;', vertexMain: 'vK = aK / 40.0; vUV = aUV;',
    fragmentPars: 'varying vec4 vK; varying vec2 vUV;', fragmentMain: FENCE_FRAG,
  });
  fence.alphaToCoverage = true;
  const signs = ctx.look.litMaterial({
    vertexPars: 'attribute vec2 aUV; varying vec2 vUV;', vertexMain: 'vUV = aUV;',
    fragmentPars: 'varying vec2 vUV; uniform sampler2D uAtlas;',
    fragmentMain: 'albedo = texture(uAtlas, vUV).rgb; emissive = albedo * 0.32 * uNight;',
    uniforms: { uAtlas: { value: atlas } },
  });
  const group = new THREE.Group();
  group.name = 'connector';
  const mG = new THREE.Mesh(toGeom(G), concrete), mF = new THREE.Mesh(toGeom(F, true), fence), mS = new THREE.Mesh(toGeom(S, true), signs);
  for (const m of [mG, mF, mS]) { m.matrixAutoUpdate = false; group.add(m); }
  ctx.castShadow(mG);
  ctx.castShadow(mS);

  // ---------------------------------------------------------------- no trees in the trench
  for (const r of ways) {
    const L = [], R2 = [], n = Math.max(2, Math.ceil(r.len / 8) + 1);
    for (let i = 0; i < n; i++) {
      const c = at(r, (r.len * i) / (n - 1)), w = r.e + 1;
      L.push(c.x + c.tz * w, c.z - c.tx * w);
      R2.unshift(c.x - c.tz * w, c.z + c.tx * w);
    }
    for (let i = 0; i < R2.length; i += 2) L.push(R2[i], R2[i + 1]);
    treeless.push(fl(L));
  }
  ctx.treeless.push(...treeless);
  // The woods on the banks round Civic Center station, crown by crown from the aerial; those south of the seam are planted with downtown.
  const woods = [797, 757, 806, 764, 812, 773, 820, 785, 830, 789, 838, 798, 846, 803, 853, 811, 888, 776, 893, 788, 891, 797, 885, 812, 892, 817, 882, 825, 893, 833, 886, 838, 856, 770, 865, 766, 872, 774, 862, 776, 793, 873, 803, 880, 812, 888, 820, 893, 795, 890, 826, 889, 792, 905, 803, 903, 812, 905, 822, 903, 795, 920, 806, 920, 800, 931, 848, 893, 845, 905, 855, 902, 866, 908, 877, 915, 850, 918, 862, 920, 874, 926, 884, 926, 842, 930, 855, 935, 868, 938, 880, 940, 838, 948, 850, 952, 863, 953, 876, 955, 886, 952, 870, 966, 884, 966];
  const here = [], there = (ctx.anchors.regionTrees ||= []);
  for (let i = 0; i < woods.length; i += 2) (woods[i + 1] < RECT[1] ? here : there).push(woods[i], woods[i + 1], 0, 0.85 + ((i * 7) % 10) / 25);
  ctx.anchors.landmarkTrees = Float32Array.from([...(ctx.anchors.landmarkTrees || []), ...here]);
  group.userData.stats = { walls: nWalls, lamps: lamps.length, b17, tris: (G.P.length + F.P.length + S.P.length) / 9 };
  return group;
}

// ------------------------------------------------------------------ the 17th Street Bridge
// Atlantic Station to Midtown over I-75/85 and its ramps (2005; research/connector.md "17th Street Bridge", p10, p19).
// North of the trench; its OSM ways (carriageways, sidewalks, crosswalk) are in meta.osmIds so the ground pass does not
// paint them, and the deck is built here. The fine ground region covers it (data/world.json core), so ground.js's OSM
// bridge-deck loop must also skip ctx.suppress, or it builds its own deck and parapets inside this one.
// The deck (trench.js b17Y) rises from the Atlantic Station platform (y -7.75, x 330) to a crest over the lanes and comes
// down to Spring St (y -8.95, x 655). 41.8 m wide (NBI): two 3-lane carriageways, wide raised sidewalks,
// a low parapet with a steel railing and black lantern posts; beige haunched plate girders (the fascia girders form the outer faces) on round-column
// piers placed only where no road runs under them (the medians and gores).
const B17_ROAD = 11.6, B17_KERB = 0.18, B17_PARA = 0.75;
const B17_PIERS = [38, 130, 225, 290];   // target stations (m from the west end): 2 approach + 3 main spans
function bridge17(ctx, { inRing, G, F, quad, member, box, col, coll, fl, treeless, C }) {
  const H = ctx.heightAt;
  // centreline resampled every metre and smoothed (3 passes of +-8 m), so the curve has no kinks; the ends stay put
  // so the deck meets the ground where B17_LINE says
  let pts = [];
  for (let i = 0; i < B17_LINE.length - 1; i++) {
    const [ax, az] = B17_LINE[i], [bx, bz] = B17_LINE[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az));
    for (let k = 0; k < n; k++) pts.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  pts.push(B17_LINE[B17_LINE.length - 1]);
  for (let pass = 0; pass < 3; pass++) {
    pts = pts.map((_, i) => {
      if (i === 0 || i === pts.length - 1) return pts[i];
      let x = 0, z = 0, k = 0;
      for (let j = Math.max(0, i - 8); j <= Math.min(pts.length - 1, i + 8); j++) { x += pts[j][0]; z += pts[j][1]; k++; }
      return [x / k, z / k];
    });
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = cum[cum.length - 1];
  const frame = (s) => {
    let i = 0;
    while (i < pts.length - 2 && cum[i + 1] < s) i++;
    const l = cum[i + 1] - cum[i] || 1, u = Math.max(0, Math.min(1, (s - cum[i]) / l));
    const tx = (pts[i + 1][0] - pts[i][0]) / l, tz = (pts[i + 1][1] - pts[i][1]) / l;
    return { s, x: pts[i][0] + tx * l * u, z: pts[i][1] + tz * l * u, tx, tz, y: b17Y(pts[i][0] + tx * l * u) };
  };
  // across offset o > 0 is the right of eastbound travel (south side)
  const P = (f, o, y) => [f.x - f.tz * o, y, f.z + f.tx * o];

  // Piers: four round columns per line; a column is dropped where a road (or ramp) runs within its width + 1.6 m.
  const roads = ctx.world.roads.filter((r) => {
    if (ctx.suppress.has(r.id) || FOOT.has(r.kind) || !(r.width > 0)) return false;
    for (let i = 0; i < r.pts.length; i += 2) if (r.pts[i] > 260 && r.pts[i] < 740 && r.pts[i + 1] > -2000 && r.pts[i + 1] < -1730) return true;
    return false;
  });
  const clear = (x, z) => !roads.some((r) => {
    const p = r.pts, hw = r.width / 2 + 1.6;
    for (let i = 0; i < p.length - 2; i += 2) {
      const ax = p[i], az = p[i + 1], bx = p[i + 2] - ax, bz = p[i + 3] - az, L2 = bx * bx + bz * bz || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / L2));
      if (Math.hypot(ax + bx * u - x, az + bz * u - z) < hw) return true;
    }
    return false;
  });
  const COLS = [-16, -5.5, 5.5, 16];
  const piers = [];
  for (const t of B17_PIERS) {
    let best = null;
    for (let s = Math.max(12, t - 30); s <= Math.min(L - 12, t + 30); s += 1) {
      const f = frame(s), ok = COLS.filter((o) => { const [x, , z] = P(f, o, 0); return clear(x, z) && H(x, z) < f.y - 6; });
      if (!best || ok.length > best.ok.length || (ok.length === best.ok.length && Math.abs(s - t) < Math.abs(best.s - t))) best = { s, ok };
    }
    if (best && best.ok.length >= 2) piers.push(best);
  }
  // Haunched girders: 3.2 m deep over the piers, 1.5 m at midspan, never closer than 5 m to the ground under them.
  const SLAB = 0.45;
  const depth = (f) => {
    let dp = Infinity;
    for (const p of piers) dp = Math.min(dp, Math.abs(f.s - p.s));
    const h = 1.5 + 1.7 * Math.max(0, 1 - dp / 26) ** 2;
    let room = Infinity;
    for (const o of [-B17_HALF, -10, 0, 10, B17_HALF]) { const [x, , z] = P(f, o, 0); room = Math.min(room, f.y - SLAB - H(x, z) - 5); }
    return Math.max(0.9, Math.min(h, room));
  };

  const gird = C('#C8B48A'), soffit = C('#9A968C'), walk = C('#C8C2B4'), kerb = C('#BDB8AC'), asph = C('#4A4B4D'), rail = C('#8E9294');
  const pole = C('#2B2F33');
  const n = Math.ceil(L / 3), F_ = [];
  for (let i = 0; i <= n; i++) { const f = frame((L * i) / n); f.d = depth(f); F_.push(f); }
  // faces: horizontal (up or down) between offsets o0 < o1; vertical at o facing +o (sg 1) or -o (sg -1)
  const hface = (a, b, o0, o1, ya, yb, up, c, k) => (up
    ? quad(G, P(a, o0, ya), P(a, o1, ya), P(b, o1, yb), P(b, o0, yb), c, k)
    : quad(G, P(a, o0, ya), P(b, o0, yb), P(b, o1, yb), P(a, o1, ya), c, k));
  const vface = (g, a, b, o, a0, a1, b0, b1, sg, c, k, uv) => (sg > 0
    ? quad(g, P(a, o, a0), P(b, o, b0), P(b, o, b1), P(a, o, a1), c, k, uv)
    : quad(g, P(b, o, b0), P(a, o, a0), P(a, o, a1), P(b, o, b1), c, k, uv));
  // Where a ramp comes in at grade, the walk and the parapet on that side stop for it.
  const ramps = (ctx.ground?.decks || []).filter((d) => d.plank);
  const gap = (a, b, sg) => ramps.some((d) => [0, 0.5, 1].some((u) => {
    const x = a.x + (b.x - a.x) * u - a.tz * sg * (B17_HALF - 0.5), z = a.z + (b.z - a.z) * u + a.tx * sg * (B17_HALF - 0.5);
    return inRing(x, z, d.ring) && Math.abs(d.heightAt(x, z) - a.y) < 1.2;
  }));
  const W = B17_HALF, R = B17_ROAD, K = B17_KERB, PA = B17_PARA;
  for (let i = 0; i < n; i++) {
    const a = F_[i], b = F_[i + 1], ya = a.y, yb = b.y;
    // roadway with its paint (kind DECK: offset and station per corner)
    hface(a, b, -R, R, ya, yb, true, asph, [[DECK, -R, a.s], [DECK, R, a.s], [DECK, R, b.s], [DECK, -R, b.s]]);
    for (const sg of [-1, 1]) {
      const [o0, o1] = sg > 0 ? [R, W - 0.5] : [-(W - 0.5), -R], open = gap(a, b, sg);
      if (open) hface(a, b, sg > 0 ? R : -W, sg > 0 ? W : -R, ya, yb, true, asph, [ASPH]);
      else {
        vface(G, a, b, sg * R, ya, ya + K, yb, yb + K, -sg, kerb, [PLAIN]);               // kerb face toward the road
        hface(a, b, o0, o1, ya + K, yb + K, true, walk, [PLAIN]);                          // sidewalk
        vface(G, a, b, sg * (W - 0.5), ya + K, ya + PA, yb + K, yb + PA, -sg, kerb, [PLAIN]); // parapet, inner face
        hface(a, b, sg > 0 ? W - 0.5 : -W, sg > 0 ? W : -(W - 0.5), ya + PA, yb + PA, true, kerb, [COPING]);
      }
      // outer face: a straight concrete band (parapet and slab edge) over the beige haunched fascia girder
      vface(G, a, b, sg * W, ya - SLAB, ya + (open ? 0 : PA), yb - SLAB, yb + (open ? 0 : PA), sg, kerb, [PLAIN]);
      vface(G, a, b, sg * (W - 0.12), ya - SLAB - a.d, ya - SLAB, yb - SLAB - b.d, yb - SLAB, sg, gird, [PLAIN]);
      hface(a, b, sg > 0 ? W - 0.12 : -W, sg > 0 ? W : -(W - 0.12), ya - SLAB, yb - SLAB, false, kerb, [PLAIN]);
      vface(G, a, b, sg * (W - 0.5), ya - SLAB - a.d, ya - SLAB, yb - SLAB - b.d, yb - SLAB, -sg, gird, [PLAIN]);
      hface(a, b, sg > 0 ? W - 0.5 : -(W - 0.12), sg > 0 ? W - 0.12 : -(W - 0.5), ya - SLAB - a.d, yb - SLAB - b.d, false, gird, [PLAIN]);
      // railing on the parapet (cut out in the fence shader)
      const ra = ya + PA, rb = yb + PA, fh = 1.15;
      if (!open) vface(F, a, b, sg * (W - 0.25), ra, ra + fh, rb, rb + fh, sg, rail, [PICKET, 0, 0, fh], [a.s, 0, b.s, 0, b.s, fh, a.s, fh]);
    }
    hface(a, b, -(W - 0.5), W - 0.5, ya - SLAB, yb - SLAB, false, soffit, [PLAIN]);    // deck underside
    // inner girders: web both sides and bottom flange
    for (const o of [-14, -7, 0, 7, 14]) {
      const da = a.d * 0.92, db = b.d * 0.92;
      for (const sg of [-1, 1]) vface(G, a, b, o + sg * 0.2, ya - SLAB - da, ya - SLAB, yb - SLAB - db, yb - SLAB, sg, gird, [PLAIN]);
      hface(a, b, o - 0.35, o + 0.35, ya - SLAB - da, yb - SLAB - db, false, gird, [PLAIN]);
    }
    // collision: flat strips, no more than 4 cm apart in height, sidewalks a kerb higher, parapet and railing solid
    const top = Math.max(ya, yb), nq = Math.max(1, Math.ceil(Math.abs(yb - ya) / 0.04)), mix = (p, q, u) => p.map((v, j) => v + (q[j] - v) * u);
    const quadOf = (o0, o1, u0, u1) => { const p = [P(a, o0, 0), P(b, o0, 0), P(a, o1, 0), P(b, o1, 0)]; return fl([mix(p[0], p[1], u0), mix(p[0], p[1], u1), mix(p[2], p[3], u1), mix(p[2], p[3], u0)].flatMap((q) => [q[0], q[2]])); };
    const strip = (o0, o1) => quadOf(o0, o1, 0, 1);
    const deck = (o0, o1, up) => { for (let q = 0; q < nq; q++) { const y = ya + ((yb - ya) * (q + 0.5)) / nq + up; coll.addPolygon(quadOf(o0, o1, q / nq, (q + 1) / nq), { top: y, bottom: y - up - SLAB, id: 'connector:b17' }); } };   // (down to the drawn underside: 17th St runs under it)
    deck(-R, R, 0);
    for (const sg of [-1, 1]) {
      const [o0, o1] = sg > 0 ? [R, W - 0.5] : [-(W - 0.5), -R];
      if (gap(a, b, sg)) { deck(Math.min(sg * R, sg * W), Math.max(sg * R, sg * W), 0); continue; }
      deck(o0, o1, K);
      coll.addPolygon(strip(sg > 0 ? W - 0.5 : -W, sg > 0 ? W : -(W - 0.5)), { top: top + PA + 1.15, bottom: top - 1.2, id: 'connector:b17rail', walkable: false });
    }
  }
  // Abutment faces at both ends: precast-block walls from the girders down into the ground (MSE, p19).
  for (const f of [F_[0], F_[n]]) {
    for (let o = -W; o < W - 0.01; o += 2) {
      const o1 = Math.min(W, o + 2), q0 = P(f, o, 0), q1 = P(f, o1, 0), y0 = H(q0[0], q0[2]) - 1, y1 = H(q1[0], q1[2]) - 1, yt = f.y - SLAB;
      if (Math.min(y0, y1) > yt - 0.3) continue;
      const A = [q0[0], y0, q0[2]], B = [q1[0], y1, q1[2]], Bt = [q1[0], yt, q1[2]], At = [q0[0], yt, q0[2]];
      const k = [[MSE, o], [MSE, o1], [MSE, o1], [MSE, o]];
      quad(G, B, A, At, Bt, col.wallMse, [k[1], k[0], k[0], k[1]]); quad(G, A, B, Bt, At, col.wallMse, k);   // seen from both sides
    }
  }
  // Piers: a cap beam across the columns under the girders, round columns down to the ground.
  for (const p of piers) {
    const f = frame(p.s), d = depth(f), capTop = f.y - SLAB - d, capBot = capTop - 1.3;
    const o0 = Math.min(...p.ok) - 1.4, o1 = Math.max(...p.ok) + 1.4, mid = P(f, (o0 + o1) / 2, 0);
    box(G, mid[0], mid[2], (o1 - o0) / 2, 0.9, capBot, capTop + 0.05, Math.atan2(f.tx, -f.tz), col.pier, [PLAIN]);
    for (const o of p.ok) {
      const [x, , z] = P(f, o, 0), y0 = H(x, z) - 0.5;
      if (capBot - y0 < 2) continue;
      for (let k = 0; k < 10; k++) {
        const t0 = ((k + 1) / 10) * Math.PI * 2, t1 = (k / 10) * Math.PI * 2, r = 0.75;
        const p0 = [x + Math.cos(t0) * r, z + Math.sin(t0) * r], p1 = [x + Math.cos(t1) * r, z + Math.sin(t1) * r];
        quad(G, [p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], capBot, p1[1]], [p0[0], capBot, p0[1]], col.pier, [PLAIN]);
      }
      coll.addCircle(x, z, 0.8, { top: capBot, bottom: y0 - 2, id: 'connector:b17pier', walkable: false });
    }
  }
  // Black lantern posts at the back of the sidewalks, both sides, staggered every 32 m (p19).
  for (let s = 14, k = 0; s < L - 8; s += 16, k++) {
    const f = frame(s), sg = k & 1 ? 1 : -1, base = f.y + K;
    if (gap(f, f, sg)) continue;
    const top = base + 4.4, a = Math.atan2(f.tx, -f.tz);
    const [x, , z] = P(f, sg * (W - 1.2), 0);
    member(G, [x, base, z], [x, top, z], 0.16, pole);
    box(G, x, z, 0.2, 0.2, top, top + 0.55, a, col.lampHead, [LAMP]);       // lantern glass
    box(G, x, z, 0.3, 0.3, top + 0.55, top + 0.75, a, pole);                // cap, and its underside
    const c = Math.cos(a), sn = Math.sin(a), u = (p, q) => [x + p * c - q * sn, top + 0.55, z + p * sn + q * c];
    quad(G, u(-0.3, -0.3), u(0.3, -0.3), u(0.3, 0.3), u(-0.3, 0.3), pole, [PLAIN]);
    coll.addCircle(x, z, 0.2, { top: top + 0.75, bottom: base - 1, id: 'connector:b17pole', walkable: false });
  }
  // no trees through the deck
  const Lr = [], Rr = [];
  for (const f of F_) { Lr.push(...P(f, -W - 2, 0).filter((_, j) => j !== 1)); Rr.unshift(...P(f, W + 2, 0).filter((_, j) => j !== 1)); }
  treeless.push(fl([...Lr, ...Rr]));
  return { L, ends: [F_[0], F_[n]].map((f) => [f.x, f.z, f.tx, f.tz, f.y]), piers: piers.map((p) => [Math.round(p.s), p.ok.length]) };
}

// ------------------------------------------------------------------ shaders
const CONCRETE_FRAG = /* glsl */ `
  float kind = floor(vK.x + 0.5);
  if (kind == 1.0) {            // cast-in-place wall: panel joints, lift lines, rain streaks from the coping
    float u = vK.y, top = vK.z;
    float j = abs(fract(u / 7.2) - 0.5) * 7.2;
    float jl = 1.0 - smoothstep(0.02, 0.06, j);
    float lift = 1.0 - smoothstep(0.01, 0.03, abs(fract(vWorld.y / 1.22) - 0.5) * 1.22 - 0.58);
    float st = vnoise(vec2(u * 0.35, 3.0)) * smoothstep(3.5, 0.0, top - vWorld.y) * 0.5 + fbm3(vec2(u * 0.12, vWorld.y * 0.08)) * 0.35;
    albedo = mix(albedo, uStain, clamp(st * 0.55, 0.0, 0.6));
    albedo *= 1.0 - jl * 0.35 - lift * 0.06;
  } else if (kind == 2.0) {     // MSE ashlar blocks (14th Street): staggered 1.5 m courses
    float u = vK.y, y = vWorld.y;
    float row = floor(y / 0.75);
    float uu = u + mod(row, 2.0) * 0.75;
    float jx = abs(fract(uu / 1.5) - 0.5) * 1.5, jy = abs(fract(y / 0.75) - 0.5) * 0.75;
    float jn = 1.0 - smoothstep(0.012, 0.03, min(0.75 - jx, 0.375 - jy));
    float tone = hash2(vec2(floor(uu / 1.5), row));
    albedo *= 0.92 + tone * 0.14;
    albedo = mix(albedo, uJoint, jn * 0.8);
  } else if (kind == 4.0) {     // barriers: grime toward the road
    albedo *= 0.88 + 0.12 * fbm3(vWorld.xz * 0.4);
  } else if (kind == 5.0) {     // grass and ivy on the rim
    albedo *= 0.8 + 0.35 * fbm3(vWorld.xz * 0.25);
  } else if (kind == 7.0) {     // shoulder asphalt
    albedo *= 0.9 + 0.16 * fbm3(vWorld.xz * 0.6);
  } else if (kind == 10.0) {    // 17th St Bridge roadway: double yellow centre, dashed lane lines, white edge lines
    float o = abs(vK.y), fw = fwidth(vK.y) + 0.01;
    albedo *= 0.9 + 0.16 * fbm3(vWorld.xz * 0.6);
    float yl = 1.0 - smoothstep(0.06, 0.06 + fw, abs(o - 0.18));
    float ln = (1.0 - smoothstep(0.06, 0.06 + fw, min(abs(o - 3.85), abs(o - 7.45)))) * step(fract(vK.z / 12.0), 0.25);
    float ed = 1.0 - smoothstep(0.07, 0.07 + fw, abs(o - 11.0));
    albedo = mix(albedo, uYellow, yl * 0.9);
    albedo = mix(albedo, uPaint, max(ln, ed) * 0.85);
  } else if (kind == 6.0) {     // sodium lamps
    emissive = uLamp * (2.2 * step(n.y, -0.3) + 1.3) * uNight;
    albedo = mix(albedo, uLamp, 0.4 * uNight);
  }
`;
const FENCE_FRAG = /* glsl */ `
  float kind = floor(vK.x + 0.5), h = vK.w;
  float u = vUV.x, v = vUV.y;
  float c;
  if (kind == 8.0) {            // chain-link diamonds, posts every 3 m, top rail
    float a = (u + v) / 0.06, b = (u - v) / 0.06;
    float fa = abs(fract(a) - 0.5), fb = abs(fract(b) - 0.5);
    float wa = fwidth(a), wb = fwidth(b);
    float lines = max(smoothstep(0.5 - 0.1 - wa, 0.5, fa), smoothstep(0.5 - 0.1 - wb, 0.5, fb));
    float far = clamp(max(wa, wb) * 1.5, 0.0, 1.0);
    c = mix(lines, 0.3, far);
    float post = 1.0 - step(0.05, abs(fract(u / 3.0 + 0.5) - 0.5) * 3.0);
    float rail = step(h - 0.06, v) + step(v, 0.04);
    c = max(c, max(post, rail));
  } else {                      // black picket: bars every 0.13 m, two rails
    float a = u / 0.13, wa = fwidth(a);
    float bar = 1.0 - smoothstep(0.17, 0.17 + wa, abs(fract(a) - 0.5));
    float far = clamp(wa * 1.2, 0.0, 1.0);
    c = mix(bar, 0.25, far);
    float rail = 1.0 - step(0.05, min(abs(v - 0.15), abs(v - h + 0.12)));
    float post = 1.0 - step(0.05, abs(fract(u / 2.6 + 0.5) - 0.5) * 2.6);
    c = max(c, max(rail, post));
  }
  alpha = clamp(c, 0.0, 1.0);
  if (c < 0.02) discard;
`;

// Sign atlas: 4 x 4 cells of 512 x 400 px, green panels with a white border and white letters (no shields, no logos).
function makeAtlas(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 2048; cv.height = ROWS * CELL_H;
  const g = cv.getContext('2d');
  g.fillStyle = '#5A5E61'; g.fillRect(0, 0, 2048, cv.height);
  SIGNS.forEach((s, i) => {
    const x0 = (i % 4) * CELL_W, y0 = Math.floor(i / 4) * CELL_H;
    const green = '#1F6E47', white = '#F2F2EC';
    const tabH = s.tab ? 58 : 0, bandH = s.band ? 56 : 0;
    const bx = x0 + 10, by = y0 + 10 + tabH, bw = CELL_W - 20, bh = CELL_H - 20 - tabH;
    g.fillStyle = s.white ? '#ECECE6' : green; g.fillRect(bx, by, bw, bh);
    g.strokeStyle = s.white ? '#1A1A1A' : white; g.lineWidth = 7; g.strokeRect(bx + 9, by + 9, bw - 18, bh - 18);
    if (s.tab) {
      g.font = '700 38px "Helvetica Neue", Helvetica, Arial, sans-serif';
      const tw = Math.min(bw - 40, g.measureText(s.tab).width + 40);
      const tx = s.tab.startsWith('LEFT') ? bx + 20 : bx + bw - tw - 20;
      g.fillStyle = green; g.fillRect(tx, y0 + 10, tw, tabH + 10);
      g.strokeStyle = white; g.lineWidth = 5; g.strokeRect(tx + 6, y0 + 16, tw - 12, tabH + 8);
      g.fillStyle = white; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(s.tab, tx + tw / 2, y0 + 12 + tabH / 2);
    }
    if (s.band) {
      g.fillStyle = '#F2C230'; g.fillRect(bx + 18, by + bh - bandH - 18, bw - 36, bandH);
      g.fillStyle = '#1A1A1A'; g.font = '700 40px "Helvetica Neue", Helvetica, Arial, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(s.band, bx + bw / 2, by + bh - bandH / 2 - 16);
    }
    const tot = s.lines.reduce((a, [, k]) => a + k, 0), avail = bh - 60 - bandH, unit = Math.min(64, avail / (tot * 1.18));
    let y = by + 30 + (avail - tot * unit * 1.18) / 2;
    g.fillStyle = s.white ? '#1A1A1A' : white; g.textAlign = 'center'; g.textBaseline = 'top';
    for (const [t, k] of s.lines) {
      const px = Math.round(unit * k);
      g.font = `600 ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
      const w = g.measureText(t).width, sx = Math.min(1, (bw - 60) / w);
      g.setTransform(sx, 0, 0, 1, bx + bw / 2, y);
      g.fillText(t, 0, 0);
      g.setTransform(1, 0, 0, 1, 0, 0);
      y += px * 1.18;
    }
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
