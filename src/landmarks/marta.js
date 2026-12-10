// MARTA on the street: the houses over the eight stations you can ride from, their pole signs, and the open cut west of
// Vine City, where the trains run in daylight. The rooms below are src/interiors/marta.js; the street doors (what Q opens)
// and the names are src/marta/doors.js, and every house here is built round its doors.
// All of it is one mesh on the halls' material (_halls.js): one draw call, no new program, texture or canvas. The train
// model and the timetable load the first time the camera is within 900 m of the cut.
// What each entrance looks like was read from photos and the USGS aerial; sizes are estimates unless OSM has the outline.
import { halls, STYLE, PRECAST, BRICK, METAL, ROOF, rect } from './_halls.js';
import { STOPS, DOORS, COLORS } from '../marta/doors.js';

const LINE = { ns: 'Red and Gold Lines', ew: 'Blue and Green Lines' };
const box = (x, z, r) => [x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r];
export const meta = {
  key: 'marta', name: 'MARTA stations', minor: true, keepNames: true, anchor: [1016, -713],
  osmIds: ['w269637571', 'w269637886', 'w230593407', 'w235006952', 'w235006968', 'w234939895', 'w269550509', 'w270470108', 'w270883921'],
  facts: ['Red, Gold, Blue and Green Lines', 'Real trains come every 5 to 6 minutes here, in the game every 2'],
  // places OpenStreetMap has no named building for, and Midtown's stair houses, whose names there are too long
  names: [['midtown', 998, -772.5, 5], ['midtown', 1031, -772.5, 5], ['arts_center', 913, -1602, 14], ['civic_center', 911, 910, 45], ['peachtree_center', 914, 1544, 14], ['peachtree_center', 884, 1612, 14], ['peachtree_center', 922, 1830, 16], ['peachtree_center', 880, 1845, 16],
    ['five_points', 520, 2302, 48], ['sec_district', 50, 1999, 18], ['sec_district', -138, 2041, 14]]
    .map(([k, x, z, r]) => { const s = STOPS.find((q) => q.key === k); return { name: `${s.name} Station`, sub: k === 'five_points' ? 'All four MARTA lines' : `MARTA ${LINE[s.net]}`, ring: box(x, z, r) }; }),
};

// ---------------------------------------------------------------- styles
const C = (wall, surf = PRECAST, o) => STYLE({ wall, surf, lit: 0, ...o });
const CON = C('#AAA599'), PLANK = C('#A39D8F', METAL), DIM = C('#6F6B64'), INK = '#2B2F33';
const STEEL = C('#8D9397'), POST = C('#CFCCC2'), BLK = C('#14161A'), RED = C('#6B2233'), BRK = C('#94694C', BRICK), LAMP = C('#F4EFE2', PRECAST, { lit: 1.9 });
const GLASS = '#2C3841';
const doorSt = (n) => STYLE({ wall: '#7F868B', surf: PRECAST, glass: '#33414A', trim: '#A4AAAE', bay: 1.5, sh: 60, n: 1, w: 1.42, gap: 0.08, sill: 0.05, head: n, frame: 0.06, lit: 1 });
const DOOR = doorSt(2.5);
const panes = (head, sill = 0.1) => STYLE({ wall: '#AAA599', surf: PRECAST, glass: GLASS, trim: '#5B6064', bay: 3, sh: 60, n: 1, w: 3, sill, head, mull: 1.5, lit: 0.6 });
const WAFFLE = STYLE({ wall: '#8F8A7F', surf: PRECAST, glass: '#5D594F', trim: '#8F8A7F', bay: 2.2, sh: 2.2, n: 1, w: 1.75, sill: 0.22, head: 1.97, lit: 0.14 });
const BAND = { ns: C('#C8502D', PRECAST, { lit: 1.5 }), ew: C('#2B6CA3', PRECAST, { lit: 1.5 }) };
const POLE = C('#37424E', PRECAST, { lit: 1.15 }), GLOW = { ...POLE, lit: 1.9 };

// ---------------------------------------------------------------- the open cut: both tracks level, along time.js TRACK
// [track, from, to (m along it, at the two mouths), rail height]. They stand on low banks, 1 m over the real rails:
// the ground drawn this far out is too coarse for the cut as it is. East of the first mouth that
// ground lies above the rails, so the mouth cannot move nearer to the station.
const CUT = [['wb', 5019, 5149, 15.4], ['eb', 1856, 1989, 16.6]], VIEW = [-762, 2008];
const WB = [-696.6, 1999.5, -826.3, 2007.4], EB = [-836.8, 2019.2, -704, 2012.7];   // their ends, x z

export async function build(ctx) {
  const h = halls(ctx, 'marta'), T = ctx.terrain, [cx0, cz0, cx1, cz1] = ctx.world.core;
  // The ground as it is drawn (ground.js): the 5 m grid near the campus, every 4th point of it beyond, up to 4 m off
  // the real height in the cut.
  const cell = (x, z) => (x > cx0 - 150 && x < cx1 + 150 && z > cz0 - 150 && z < cz1 + 150 ? T.dx : T.dx * 4);
  const H = (x, z) => {
    const D = cell(x, z), i = Math.floor((x - T.x0) / D), j = Math.floor((z - T.z0) / D), u = (x - T.x0) / D - i, w = (z - T.z0) / D - j;
    const g = (p, q) => T.heightAt(T.x0 + (i + p) * D, T.z0 + (j + q) * D), b = g(1, 0), c = g(0, 1);
    if (u + w <= 1) { const a = g(0, 0); return a + (b - a) * u + (c - a) * w; }
    const d = g(1, 1); return d + (c - d) * (1 - u) + (b - d) * (1 - w);
  };
  const bare = (r) => ctx.treeless.push(new Float32Array(r));

  // A frame at a door: s runs along the front, d out of it. R() gives a ring whose edge 0 is the front at d1.
  const at = (x, z, yaw) => {
    const fx = Math.sin(yaw), fz = -Math.cos(yaw), P = (s, d) => [x - fz * s + fx * d, z + fx * s + fz * d];
    return { P, R: (s0, s1, d0, d1) => [P(s0, d1), P(s1, d1), P(s1, d0), P(s0, d0)].flat(), yaw };
  };
  const doorAt = (key, k) => { const d = STOPS.find((s) => s.key === key).doors[k]; return at(d.x, d.z, d.yaw); };
  const lid = (r, y0, y1, st, o) => { h.solid(r, y0, y1, st, o); h.use(st); h.cap(r, y0, false); };
  const post = (x, z, w, y1, st = CON, y0 = H(x, z) - 0.4) => h.solid(rect(x - w / 2, x + w / 2, z - w / 2, z + w / 2), y0, y1, st, { walkable: false });

  // Paving: the ground's own triangles cut to a convex ring, `lift` m up, so it lies on every slope.
  function pave(r, hex, lift = 0.1, clear = true) {
    if (clear) bare(r);
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); z0 = Math.min(z0, r[i + 1]); z1 = Math.max(z1, r[i + 1]); }
    h.use(h.plain(hex, ROOF));
    const D = cell(r[0], r[1]), side = (p, i) => { const j = (i + 2) % r.length; return (p[0] - r[i]) * (r[j + 1] - r[i + 1]) - (p[1] - r[i + 1]) * (r[j] - r[i]); };   // <= 0: inside edge i
    const put = (q) => h.quad(q.map(([x, z]) => [x, H(x, z) + lift, z]), [0, 1, 0], q);
    for (let j = Math.floor((z0 - T.z0) / D); T.z0 + j * D < z1; j++) for (let i = Math.floor((x0 - T.x0) / D); T.x0 + i * D < x1; i++) {
      const X = T.x0 + i * D, Z = T.z0 + j * D, a = [X, Z], b = [X + D, Z], c = [X, Z + D], d = [X + D, Z + D];
      if ([a, b, c, d].every((p) => { for (let e = 0; e < r.length; e += 2) if (side(p, e) > 0) return false; return true; })) { put([b, d, c, a]); continue; }
      for (let q of [[a, c, b], [b, c, d]]) {
        for (let e = 0; e < r.length && q.length; e += 2) {
          const o = [];
          q.forEach((p, n) => {
            const g = q[(n + 1) % q.length], u = side(p, e), v = side(g, e);
            if (u <= 0) o.push(p);
            if (u * v < 0) o.push([p[0] + (g[0] - p[0]) * u / (u - v), p[1] + (g[1] - p[1]) * u / (u - v)]);
          });
          q = o;
        }
        for (let n = 1; n + 1 < q.length; n += 2) put([q[0], q[n], q[n + 1], q[n + 2] || q[n + 1]]);
      }
    }
  }

  // A house with doorways in its front (edge 0 of ring r), [from, to] m along it: recesses d deep and hd high, with
  // sliding doors at the back, a lamp in the ceiling and a coloured band over them. yF: their floor.
  function house(r, y0, yF, y1, st, key, doors, { d = 2.6, hd = 2.9, back = DOOR } = {}) {
    const a = [r[0], r[1]], b = [r[2], r[3]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    const p = (s, o) => [a[0] + u[0] * s - u[1] * o, a[1] + u[1] * s + u[0] * o], n = doors.length * 4;
    let q = r;
    for (const [s0, s1] of doors.slice().reverse()) q = h.notch(q, 0, s0, s1, d);
    h.prism(q, y0, y1, (i) => (i < n && i % 4 === 2 ? back : i < n && i % 4 ? DIM : st), yF);
    for (const [s0, s1] of doors) {
      const rec = [p(s0, 0), p(s1, 0), p(s1, d), p(s0, d)].flat(), m = (s0 + s1) / 2;
      h.use(DIM); h.cap(rec, yF + hd, false); h.cap(rec, yF);
      h.use(LAMP); h.cap([p(s0 + 0.5, d / 2 - 0.12), p(s1 - 0.5, d / 2 - 0.12), p(s1 - 0.5, d / 2 + 0.12), p(s0 + 0.5, d / 2 + 0.12)].flat(), yF + hd - 0.03, false);
      h.facade(p(s0, 0), p(s1, 0), yF + hd, y1, st);
      if (key) {
        const q = STOPS.find((o) => o.key === key), w = Math.min(s1 - s0 - 0.3, 5), e = [p(m - w / 2, d - 0.1), p(m + w / 2, d - 0.1)];
        h.facade(...e, yF + hd - 0.45, yF + hd - 0.05, BAND[q.net]); h.sign(q.name, ...e, null, yF + hd - 0.35, 0.21, BAND[q.net]);
      }
      h.collide(rec, yF, yF - 1);
    }
    h.collide(q, y1, y0);
    return { a, b, p, L };
  }

  // The pole sign: a dark slab with the word, the station climbing up it and a dot for every line. Both faces.
  function pole(x, z, yaw, key, g = H(x, z)) {
    const s = STOPS.find((q) => q.key === key), F = at(x, z, yaw), r = F.R(-0.5, 0.5, -0.13, 0.13);
    const lines = key === 'five_points' ? ['Red', 'Gold', 'Blue', 'Green'] : s.net === 'ns' ? ['Red', 'Gold'] : ['Blue', 'Green'];
    h.solid(F.R(-0.62, 0.62, -0.25, 0.25), g - 0.5, g + 0.35, CON, { walkable: false });
    h.solid(r, g + 0.35, g + 4.2, POLE, { walkable: false });
    for (const [i, j] of [[0, 2], [4, 6]]) {
      const a = [r[i], r[i + 1]], b = [r[j], r[j + 1]], n = [(b[1] - a[1]), -(b[0] - a[0])];
      h.sign('MARTA', [a[0] - n[0] * 0.1, a[1] - n[1] * 0.1], [b[0] - n[0] * 0.1, b[1] - n[1] * 0.1], null, g + 3.72, 0.165, GLOW);
      h.sign(s.name, a, b, 0.4, g + 1.05, Math.min(0.28, 2.4 / (s.name.length * 0.82)), GLOW, '#F2EFE8', true);
      lines.forEach((l, k) => {   // an octagon, 3 quads
        const cs = 0.5 + (k - (lines.length - 1) / 2) * 0.21, y = g + 0.75;
        h.use(C(COLORS[l], PRECAST, { lit: 1.9 }));
        const q = Array.from({ length: 8 }, (_, e) => { const t = (e + 0.5) * Math.PI / 4, w = cs + Math.cos(t) * 0.085; return [a[0] + (b[0] - a[0]) * w + n[0] * 0.02, y + Math.sin(t) * 0.085, a[1] + (b[1] - a[1]) * w + n[1] * 0.02]; });
        for (const f of [[0, 1, 2, 3], [3, 4, 7, 0], [4, 5, 6, 7]]) h.quad(f.map((e) => q[e]), [n[0], 0, n[1]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      });
    }
    bare(F.R(-2.5, 2.5, -2.5, 2.5));
  }
  const word = (a, b, s, y, cap, st, hex = INK) => h.sign('MARTA', a, b, s, y, cap, st, hex);
  // a flat ceiling of square coffers, some of them lit at night; corner p, along u then v (m)
  const coffers = (F, s0, s1, d0, d1, y) => { h.use(WAFFLE); h.quad([[s0, d0], [s1, d0], [s1, d1], [s0, d1]].map(([s, d]) => { const q = F.P(s, d); return [q[0], y, q[1]]; }), [0, -1, 0], [[0, 0], [s1 - s0, 0], [s1 - s0, d1 - d0], [0, d1 - d0]]); };

  midtown(); northAvenue(); artsCenter(); civicCenter(); peachtreeCenter(); fivePoints(); secDistrict(); vineCity(); cut();

  // ---------------------------------------------------------------- Midtown: one wide flat roof on deep beams whose ends
  // stick out like teeth, tan concrete and dark glass set back under it; the bus bay on the west side is open
  function midtown() {
    const X0 = 975.4, X1 = 1041.6, Z0 = -735.4, Z1 = -692.3, U = 12.2, N = -731.6, S = -696, W = 991, E = 1037, M = -713.8, yF = 8.3;
    pave(rect(X0 + 14.5, X1, Z0 - 0.5, Z1 + 0.5), '#B5AFA2', 0.08, false);
    for (const [r, s, g] of [[[W, N, E, N, E, M, W, M], 19.5, 29], [[E, S, W, S, W, M, E, M], 14, 4]]) {   // north and south half
      const f = house(r, 2.5, yF, U, PLANK, 'midtown', [[s, s + 9]], { hd: 3.1 });
      const [a, b] = [Math.min(s + 9, g), Math.max(s + 9, g)];
      h.plate(f.a, f.b, g === 4 ? 0.6 : s + 9.4, g === 4 ? s - 0.4 : f.L - 0.6, yF, U, panes(3.7), 0.08);
      word(f.a, f.b, g === 4 ? s + 13 : 6, yF + 1.9, 0.95, PLANK);
    }
    lid(rect(X0, X1, Z0, Z1), U, U + 1.35, CON);
    coffers(at(X0, Z0, Math.PI), 0, -(X1 - X0), 0, Z1 - Z0, U - 0.02);
    for (const [a, b, n] of [[[X0, Z0], [X1, Z0], 29], [[X1, Z0], [X1, Z1], 19], [[X1, Z1], [X0, Z1], 29], [[X0, Z1], [X0, Z0], 19]]) h.ribs(a, b, n, U + 0.1, U + 1.1, 0.9, 1.2, CON);
    h.use(h.plain('#8A7C68', ROOF)); h.cap(rect(X0 + 0.7, X1 - 0.7, Z0 + 0.7, Z1 - 0.7), U + 1.38);
    h.solid(rect(1004, 1031, -718, -709.5), U + 1.3, U + 2.3, C('#A9C0CC'));
    for (const z of [-733, -720, -708, -695]) post(979.5, z, 1.1, U);
    const w = doorAt('midtown', 2).R(-4.4, 4.4, -12.6, -0.5);
    house(w, 7.5, 8.8, 12.3, PLANK, 'midtown', [[2.4, 6.4]]); lid(doorAt('midtown', 2).R(-4.9, 4.9, -13.2, 2), 12.3, 13.1, CON);
    const e = at(1025.2, -771.8, -Math.PI / 2);   // its twin is shut
    house(e.R(-4.4, 4.4, -12.6, 0), 7.5, 8.8, 12.3, PLANK, null, [[2.4, 6.4]], { d: 0.5, back: C('#8C9093', METAL) }); lid(e.R(-4.9, 4.9, -13.2, 2.5), 12.3, 13.1, CON);
    pole(1005.5, -737.6, 0.5, 'midtown'); pole(1026.5, -690.2, Math.PI - 0.5, 'midtown'); pole(1007.6, -765.8, 1, 'midtown');
  }

  // ---------------------------------------------------------------- North Avenue: an angular house of raw concrete with a tall
  // blank fascia, tan plaza; glass doors in the low Tower Square building at the other end of the platforms
  function northAvenue() {
    const r = [957.8, 343.3, 939.8, 358.3, 940.2, 351.6, 942.5, 312.3, 957.1, 299.9, 955.2, 331.4, 958.2, 334.6], yF = 21.5;
    pave([957.8, 343.3, 961.8, 348.4, 950, 358.3, 939.8, 358.3], '#C2AB92', 0.11);
    const f = house(r, 19, yF, 24.7, CON, 'north_avenue', [[1.9, 11.4]], { d: 5.4, hd: 3 });
    const top = (x, z) => 24.7 + 1.1 + 0.045 * (z - 300);   // the roof climbs to the avenue
    h.tilt(r, 24.7, top, CON, h.plain('#9B968B', ROOF)); h.collide(r, 26.4, 24.7);
    word(f.a, f.b, 4.2, 25.45, 1, CON);
    word([942.5, 312.3], [957.1, 299.9], null, 25, 0.7, CON);
    h.plate(f.a, f.b, 13, 21.5, yF, 24.6, panes(2.6, 0.9), 0.06);
    word([940.2, 351.6], [942.5, 312.3], 14, 24, 1.3, CON);
    for (const z of [345, 334, 323]) h.solid(rect(937, 938.6, z - 2.5, z + 2.5), 20, H(938, z) + 0.8, C('#9A7566'), { walkable: false });
    pole(951, 357, 2.1, 'north_avenue');
    for (const [k, yaw, x, z] of [[1, -1.492, 942.3, 132.6], [2, 0.077, 973, 107.65]]) {
      const F = at(x, z, yaw), y = H(...F.P(0, 0.6)) + 0.05, a = F.P(-3.4, 0), b = F.P(3.4, 0);
      h.facade(F.P(-3.4, 0.1), F.P(3.4, 0.1), y - 0.5, y + 3.2, doorSt(2.6), y);
      for (const s of [-3.7, 3.4]) h.slab(a, b, s + 3.4, s + 3.7, y - 0.5, y + 3.2, 0, 0.5, STEEL);
      lid(F.R(-4.2, 4.2, 0, 2.4), y + 3.2, y + 3.75, STEEL);
      word(F.P(-4.2, 2.4), F.P(4.2, 2.4), null, y + 3.36, 0.26, STEEL, '#F2EFE8');
      pole(...F.P(k === 1 ? -6 : 6, 2.6), yaw + 0.6, 'north_avenue');
    }
  }

  // ---------------------------------------------------------------- Arts Center: a long low house in the hillside under one slab
  // roof, the bus level under a second one, and the covered walk to the arts centre with panels of coloured glass
  function artsCenter() {
    const w = [914.8, -1595.5, 912.8, -1609.9, 907.5, -1642.7, 909.7, -1643.1, 905, -1672.5, 923.7, -1675.5, 942.9, -1554.7, 924.5, -1551.8, 922.7, -1562.9, 920, -1562.4];
    const band = STYLE({ wall: '#A39D8F', surf: METAL, glass: GLASS, trim: '#5B6064', bay: 6, sh: 60, n: 1, w: 4.6, sill: 2.3, head: 3.7, frame: 0.08, mull: 1.5, lit: 0.5 }), yF = -3.75;
    house(w, -6, yF, 0.7, band, 'arts_center', [[3.8, 10.4]]);
    lid([905, -1672.5, 923.7, -1675.5, 942.9, -1554.7, 924.5, -1551.8], 0.7, 1.75, CON);
    const wing = [897.3, -1610, 913.4, -1612.5, 915.4, -1592.7, 900.3, -1590.6];
    lid(wing, 0.7, 1.8, CON); pave(wing, '#8A7767', 0.1);
    pave([892.5, -1604.5, 898.6, -1605.5, 899.4, -1599.8, 892.5, -1598.7], '#8A7767', 0.1);
    for (const [x, z] of [[899.3, -1608.8], [900.9, -1599], [901.9, -1592.4]]) post(x, z, 0.9, 0.7);
    h.solid([906, -1611.3, 911.2, -1612.2, 911.2, -1611.6, 906, -1610.8], -6, 0.7, PLANK);
    word([900.3, -1590.6], [897.3, -1610], 1.5, 0.98, 0.6, CON);
    pole(894, -1594.5, -1.2, 'arts_center');
    // bus level
    const bar = [934.6, -1676.2, 953.1, -1679.1, 969.6, -1572.9, 951.8, -1570];
    lid(bar, 5.7, 6.8, CON);
    for (let i = 0; i < 9; i++) for (const k of [0.1, 0.9]) { const t = 0.03 + i * 0.1175, x0 = 934.6 + 17.2 * t, z0 = -1676.2 + 106.2 * t; post(x0 + 18.2 * k, z0 - 2.9 * k, 0.8, 5.7); }
    h.solid([950.6, -1622.6, 959.4, -1624, 963, -1601, 954.2, -1599.6], -1, 5.7, PLANK);
    // the walk: a bridge from the plaza over the bus road, its house on the plaza's edge
    const F = doorAt('arts_center', 1), y = 4.45, top = 8.3;
    const g = house(F.R(-6.2, 6.2, -9, -0.5), -1, y, top, CON, 'arts_center', [[3.2, 9.2]], { hd: 3.1 });
    lid(F.R(-5, 5, -22, -9), y - 0.7, y, CON); lid(F.R(-7.4, 7.4, -22, 2.4), top, top + 1.05, CON);
    for (const s of [-6.6, 6.6]) post(...F.P(s, 1.8), 0.7, top);
    const art = ['#C8452E', '#E0A030', '#2F7FB5', '#4F9A57', '#D9763A', '#7A4E8E', '#E6C24A', '#2E9A98'];
    for (const s of [-5, 5]) for (let i = 0; i < 8; i++) { const a = F.P(s, -9.3 - i * 1.55), b = F.P(s, -9.3 - i * 1.55 - 1.4); for (const [p, q] of [[a, b], [b, a]]) h.facade(p, q, y + 0.15, y + 2.6, C(art[(i * 3 + (s > 0 ? 4 : 0)) % 8], PRECAST, { lit: 1.35 })); }
    for (const [s, i] of [[0.7, 0], [1.9, 5], [9.6, 2], [10.8, 6]]) h.plate(g.a, g.b, s, s + 1, y + 0.2, y + 2.9, C(art[i], PRECAST, { lit: 1.35 }), 0.06);
    word(F.P(-7.4, 2.4), F.P(7.4, 2.4), null, top + 0.24, 0.6, CON);
    pole(...F.P(8.5, 3), F.yaw + 0.6, 'arts_center');
    // 15th Street
    const B = doorAt('arts_center', 2), b = H(964.8, -1535.3);
    house(B.R(-5, 5, -5.5, -0.5), b - 1.5, b + 0.1, b + 3.6, CON, 'arts_center', [[2, 8]], { hd: 2.8 });
    lid(B.R(-6.2, 6.2, -6.2, 2.4), b + 3.6, b + 4.6, CON); pave(B.R(-5.5, 5.5, -3.2, 3), '#8A7767', 0.1);
    for (const s of [-5.6, 5.6]) post(...B.P(s, 1.8), 0.5, b + 3.6);
    word(B.P(-6.2, 2.4), B.P(6.2, 2.4), null, b + 3.85, 0.5, CON);
    pole(...B.P(-8.5, 2), B.yaw - 0.6, 'arts_center');
  }

  // ---------------------------------------------------------------- Civic Center: two long houses hang on either side of the West
  // Peachtree St bridge over the Connector; bands of windows look down on it, a glass vault runs along the west one
  function civicCenter() {
    const LO = 15.9, TOP = 24.1;
    const road = STYLE({ wall: '#77746E', surf: PRECAST, glass: '#27313A', trim: '#5B6064', bay: 6, sh: 4.1, n: 1, w: 6, sill: 1.3, head: 3.5, mull: 1.5, lit: 0.7 });
    const front = (head) => STYLE({ wall: '#AAA599', surf: PRECAST, glass: GLASS, trim: '#5B6064', bay: 5, sh: 60, n: 1, w: 4.1, sill: 1.1, head, mull: 1.37, frame: 0.06, lit: 0.6 });
    for (const [r, x, zs, yaw, k] of [
      [[916, 965.3, 916, 868.9, 931, 877.1, 930.1, 948, 926.3, 950.3, 926.4, 959.6], 916, [965.3, 936, 922, 900, 868.9], -Math.PI / 2, 0],
      [[904.7, 856, 904.7, 950, 899.1, 954.5, 891, 948.7, 891, 936.3, 887.6, 933.9, 888.3, 861.1, 900.4, 853.4], 904.7, [856, 884, 900, 912, 932, 950], Math.PI / 2, 1]]) {
      h.prism(r, LO, TOP, (i) => (i ? road : null));
      h.use(DIM); h.cap(r, LO, false); h.collide(r, TOP, LO);
      // the street side, in lengths that follow the falling deck
      const deck = (z) => ctx.collide.groundAt(k ? 906.5 : 914.5, z, 22.5), sgn = k ? -1 : 1;
      for (let i = 0; i + 1 < zs.length; i++) {
        const v0 = Math.max(deck(zs[i]), deck(zs[i + 1])), door = i === (k ? 2 : 1);
        h.facade([x, zs[i]], [x, zs[i + 1]], LO, TOP, door ? CON : front(Math.min(3.4, TOP - v0 - 0.25)), v0);
      }
      const F = doorAt('civic_center', k), y = k ? 20.45 : 19.75, a = [x, F.P(-5, 0)[1]], b = [x, F.P(5, 0)[1]];
      h.plate(a, b, 1.5, 8.5, y - 0.3, y + 3.1, STEEL, 0.5); h.facade([x - sgn * 0.56, a[1] + 2 * (k ? 1 : -1)], [x - sgn * 0.56, a[1] + 8 * (k ? 1 : -1)], y, y + 2.6, doorSt(2.45));
      const e = [2, 8].map((q) => [x - sgn * 0.58, a[1] + q * (k ? 1 : -1)]);
      h.facade(...e, y + 2.6, y + 3, BAND.ns); h.sign('Civic Center', ...e, null, y + 2.7, 0.21, BAND.ns);
      h.slab(a, b, 1.5, 8.5, y - 0.3, y + 3.1, 0, 0.5, STEEL);
      // one long beam along the street
      const z0 = Math.min(...zs) - 1, z1 = Math.max(...zs) + 1, xf = x - sgn * 1.1;
      lid(k ? [888.5, 861.5, xf, z0, xf, z1, 899, 955.5, 890.5, 949] : [xf, z1, xf, z0, 931.5, 876.5, 930.5, 948.5, 926.6, 960.5], TOP, TOP + 1.2, CON);
      for (const s of k ? [z0 + 16, z1 - 22] : [z0 + 20, z1 - 16]) word(k ? [xf, z0] : [xf, z1], k ? [xf, z1] : [xf, z0], k ? s - z0 : z1 - s, TOP + 0.28, 0.7, CON);
      const p = k ? [906.2, 895.5] : [914.6, 938.5];
      pole(p[0], p[1], F.yaw + 1.2, 'civic_center', deck(p[1]));
    }
    const gl = C('#A9C4D2', PRECAST, { lit: 1.12 });
    h.vault([[892.4, 868], [897.6, 868], [897.6, 914], [892.4, 914]], TOP + 1.2, 2.2, gl, gl, 8);
    for (let z = 868; z <= 914; z += 4.6) for (let i = 0; i < 8; i++) { const p = (t) => [892.3 + 5.4 * t, TOP + 1.24 + 8.8 * t * (1 - t), z]; h.use(POST); h.beam(p(i / 8), p((i + 1) / 8), 0.12); }
  }

  // ---------------------------------------------------------------- Peachtree Center: four mouths of the long escalators
  function peachtreeCenter() {
    const dark = C('#4A4E52', METAL), tan = C('#A98E6F'), white = C('#E4E3DE');
    const mouth = (k, w, deep, out, fascia, letters, o = {}) => {
      const F = doorAt('peachtree_center', k), p = F.P(0, 0), y = H(p[0], p[1]) + 0.12, y0 = Math.min(H(...F.P(-w, -deep)), H(...F.P(w, -deep)), y) - 1.5;
      const pad = F.R(-w - 1.5, w + 1.5, -1, o.pad || 6);
      pave(pad, '#B9B4A8', 0.1); bare(F.R(-w - 2, w + 2, -deep - 2, 0));
      house(F.R(-w, w, -deep, -0.6), y0, y, y + 3.2, o.wall || dark, 'peachtree_center', [[0.5, 2 * w - 0.5]], { d: 2.8, hd: 2.9 });
      lid(F.R(-w - 0.5, w + 0.5, -deep - 0.4, out), y + 3.2, y + 4.5, fascia);
      if (out > 1.5) for (const s of [-w, w]) post(...F.P(s, out - 0.4), 0.28, y + 3.2, POST);
      word(F.P(-w - 0.5, out), F.P(w + 0.5, out), null, y + 3.5, 0.72, fascia, letters);
      return F;
    };
    const ne = mouth(0, 5, 8, 1, C('#8C6A58'), '#F2EFE8', { wall: C('#8C6A58', PRECAST), pad: 4.6 }); pole(...ne.P(-4.6, 2.6), ne.yaw - 0.7, 'peachtree_center');
    const nw = mouth(1, 4.5, 6.4, 1, CON, INK, { wall: PLANK, pad: 5.6 }); pole(...nw.P(7, 2.6), nw.yaw + 0.7, 'peachtree_center');
    const se = mouth(2, 4.5, 13.5, 2.6, white, INK, { pad: 16 }); pole(...se.P(7.5, 4), se.yaw + 0.7, 'peachtree_center');
    const sw = mouth(3, 3.4, 23, 2.6, tan, INK, { pad: 9 }); pole(...sw.P(-5.8, 3.5), sw.yaw - 0.7, 'peachtree_center');
  }

  // ---------------------------------------------------------------- Five Points as it stands in December 2026: the old canopy half
  // taken down and propped, the block fenced off, one way in from Forsyth Street
  function fivePoints() {
    const F = doorAt('five_points', 0), y = 40.15, yF = 39, S0 = -45, S1 = 21, D0 = -106, board = C('#3F6E86'), prop = C('#C99A2E');
    const plaza = [[S0, -3], [-11, -3], [-11, -15], [11, -15], [11, -3], [S1, -3], [S1, D0], [S0, D0]].flatMap(([s, d]) => F.P(s, d));   // round the house, whose floor lies lower
    h.solid(plaza, 28, y, C('#B9B3A6')); bare(F.R(S0 - 3, S1 + 3, D0 - 3, 12));
    // the fence round the site
    for (const [s0, s1, d0, d1] of [[S0, S1, D0, D0 + 0.3], [S0, S0 + 0.3, D0, -3], [S1 - 0.3, S1, D0, -3], [S0, -11, -3.3, -3], [11, S1, -3.3, -3]]) {
      h.solid(F.R(s0, s1, d0, d1), y, y + 2.3, board, { walkable: false }); h.solid(F.R(s0 - 0.04, s1 + 0.04, d0 - 0.04, d1 + 0.04), y + 2.3, y + 2.45, POST, { walkable: false });
    }
    // the way in, under a working deck on props
    pave(F.R(-11, 11, -3.2, 10), '#B9B4A8', 0.1);
    const f = house(F.R(-11, 11, -16, -0.7), 30, yF, 43.2, PLANK, 'five_points', [[6.5, 15.5]], { d: 3.2, hd: 3.1 });
    lid(F.R(-11.3, 11.3, -16.3, -0.5), 43.2, 44.1, CON);
    for (const [s, net] of [[1, 'ns'], [16.4, 'ew']]) { const e = [f.p(s, -0.1), f.p(s + 4.6, -0.1)]; h.facade(...e, yF + 2.65, yF + 3.05, BAND[net]); h.sign(LINE[net], ...e, null, yF + 2.75, 0.21, BAND[net]); }
    h.sign('Five Points', f.p(6.5, 0), f.p(15.5, 0), null, yF + 3.35, 0.55, PLANK, INK);
    lid(F.R(-8, 8, -0.5, 4.6), yF + 4.3, yF + 4.55, C('#A68455')); word(F.P(-8, 4.6), F.P(8, 4.6), null, yF + 4.72, 0.6, board, '#F2EFE8');
    h.solid(F.R(-8, 8, 4.45, 4.6), yF + 4.55, yF + 5.6, board, { walkable: false });
    for (const s of [-7.6, -2.6, 2.6, 7.6]) post(...F.P(s, 4.2), 0.16, yF + 4.3, prop);
    for (const [a, b] of [[-7.6, -2.6], [2.6, 7.6]]) { const p = F.P(a, 4.2), q = F.P(b, 4.2); h.use(prop); h.beam([p[0], yF + 2.6, p[1]], [q[0], yF + 4.2, q[1]], 0.09); h.beam([q[0], yF + 2.6, q[1]], [p[0], yF + 4.2, p[1]], 0.09); }
    // what is left of the canopy, 10 m over the plaza: a broken edge on yellow shoring towers
    const U = 49, R = [[-40, -22], [-9, -22], [-9, -27], [-14, -27], [-14, -36], [-5, -36], [-5, -43], [2, -43], [2, -58], [14, -58], [14, -101], [-40, -101]].map(([s, d]) => F.P(s, d)).flat();
    h.solid(R, U, U + 1.9, CON); coffers(F, -39, 13, -100, -58, U - 0.03); coffers(F, -39, -15, -58, -23, U - 0.03);
    h.use(CON); h.cap(R, U, false);
    for (const [s, d] of [[-35, -27], [-35, -50], [-35, -73], [-35, -96], [-12, -50], [-12, -73], [-12, -96], [9, -73], [9, -96]]) { h.solid(F.R(s - 1, s + 1, d - 1, d + 1), y, U, PLANK, { walkable: false }); h.solid(F.R(s - 2, s + 2, d - 2, d + 2), U - 1.2, U, CON, { walkable: false }); }
    h.use(prop);
    for (const [s, d] of [[-17, -25], [-9, -40], [-1, -54], [10, -61]]) {
      const c = [[-1.2, -1.2], [1.2, -1.2], [1.2, 1.2], [-1.2, 1.2]].map(([i, j]) => F.P(s + i, d + j));
      c.forEach((p, i) => { const q = c[(i + 1) % 4]; h.beam([p[0], y, p[1]], [p[0], U, p[1]], 0.16); for (let k = 0; k < 3; k++) h.beam([p[0], y + k * 2.95, p[1]], [q[0], y + (k + 1) * 2.95, q[1]], 0.08); });
    }
    word(F.P(-40, -22), F.P(-9, -22), 10, U + 0.45, 1.1, CON);
    pole(...F.P(10.5, 6), F.yaw + 0.6, 'five_points');
  }

  // ---------------------------------------------------------------- SEC District: a low space frame with a row of small pyramids on
  // fat round drums, over the stairs; a plain portal on the stadium side
  function secDistrict() {
    const F = doorAt('sec_district', 0), y = H(...F.P(0, 0)) + 0.1, U = y + 3.9, off = C('#D6D1C2');
    const s0 = -14, s1 = 4, d0 = -20, d1 = 4, nS = 3, nD = 4, p = (s, d, z) => { const q = F.P(s, d); return [q[0], z, q[1]]; };
    pave(F.R(-20, 4.6, -24, 9), '#B4AA9B', 0.1);
    house(F.R(-12, 3.4, -17, -0.6), y - 2.5, y, y + 2.95, PLANK, 'sec_district', [[8.4, 15]], { hd: 2.75 });
    const dS = (s1 - s0) / nS, dD = (d1 - d0) / nD;
    h.use(off);
    const edge = [];
    for (let i = 0; i <= nS; i++) { h.beam(p(s0 + i * dS, d0, U), p(s0 + i * dS, d1, U), 0.16); }
    for (let j = 0; j <= nD; j++) { h.beam(p(s0, d0 + j * dD, U), p(s1, d0 + j * dD, U), 0.16); }
    for (const [a, b, n] of [[[s0, d1], [s1, d1], 9], [[s1, d1], [s1, d0], 12], [[s1, d0], [s0, d0], 12], [[s0, d0], [s0, d1], 12]]) {
      const m = (t, z) => p(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z);
      h.beam(m(0, U + 1.1), m(1, U + 1.1), 0.16);
      for (let i = 0; i < n; i++) { h.beam(m(i / n, U), m((i + 0.5) / n, U + 1.1), 0.09); h.beam(m((i + 0.5) / n, U + 1.1), m((i + 1) / n, U), 0.09); }
    }
    lid(F.R(s0 - 0.3, s1 + 0.3, d0 - 0.3, d1 + 0.3), U + 1.15, U + 1.5, off);
    for (let i = 0; i < nS; i++) for (let j = 0; j < nD; j++) h.pyramid(F.R(s0 + i * dS + 0.3, s0 + (i + 1) * dS - 0.3, d0 + j * dD + 0.3, d0 + (j + 1) * dD - 0.3), U + 1.5, U + 2.7);
    const drum = (s, d, r) => { const c = F.P(s, d), q = Array.from({ length: 14 }, (_, i) => [c[0] + r * Math.cos(i / 7 * Math.PI), c[1] + r * Math.sin(i / 7 * Math.PI)]).flat(); h.solid(q, H(...c) - 1, U, CON, { walkable: false }); };
    drum(-9.5, 1.2, 1.7); drum(-12, -18, 1.2); drum(2.6, 2.6, 0.45); drum(2.6, -18.6, 0.45);
    word(F.P(-12, -0.6), F.P(3.4, -0.6), 5.2, y + 1.6, 0.6, PLANK);
    pole(...F.P(-13, 7), F.yaw - 0.6, 'sec_district');
    const W = doorAt('sec_district', 1), b = H(-140, 2041.1) + 0.1;
    pave(W.R(-8, 8, -3.9, 10), '#B4AA9B', 0.1); bare(W.R(-9, 9, -12, 0));
    const w = house(W.R(-7, 7, -10, -0.6), b - 2, b, b + 4.4, PLANK, 'sec_district', [[3.5, 10.5]], { d: 3.2, hd: 3 });
    lid(W.R(-7.6, 7.6, -10, -0.2), b + 4.4, b + 5.2, CON); word(w.a, w.b, null, b + 3.4, 0.62, PLANK);
    pole(...W.P(8.5, 3), W.yaw + 0.7, 'sec_district');
  }

  // ---------------------------------------------------------------- Vine City: brown brick under low flat roofs at two heights, deep
  // dark red edges on pale posts
  function vineCity() {
    const rib = STYLE({ wall: '#94694C', surf: BRICK, glass: GLASS, trim: '#CFCCC2', bay: 4, sh: 60, n: 1, w: 3.2, sill: 2.2, head: 3.5, frame: 0.08, mull: 1.6, lit: 0.5 });
    const F = doorAt('vine_city', 0), G = doorAt('vine_city', 1), yW = H(-648, 1993) + 0.12, yE = H(-588, 2003) + 0.1;
    const west = [...F.P(-10.5, -0.6), ...F.P(9.5, -0.6), -636, 1988.2, -636, 2010.6, -645, 2010.6];
    const f = house(west, 21, yW, 28.1, BRK, 'vine_city', [[7, 14]], { hd: 3 });
    h.plate(f.a, f.b, 15, 19, yW, 28, panes(3, 0.4), 0.06);
    lid([...F.P(-12.5, 3), ...F.P(11, 3), -634.5, 1985.6, -634.5, 2012.6, -646.5, 2012.6], 28.1, 29.2, RED);
    for (const s of [-11.5, -5.6, 4.8, 10]) post(...F.P(s, 2.4), 0.3, 28.1, POST);
    word(F.P(-12.5, 3), F.P(11, 3), 4, 28.35, 0.62, RED, '#F2EFE8');
    pave(F.R(-13, 11, -3.3, 5.5), '#B4AA9B', 0.1); bare(F.R(-16, 16, -6, 30));
    h.prism(rect(-636, -597, 1988.4, 2010.8), 22, 29.5, rib, 25.3); h.collide(rect(-636, -597, 1988.4, 2010.8), 29.5, 22);
    lid(rect(-638.4, -595, 1986, 2013.2), 29.5, 30.9, RED);
    for (const x of [-620, -607]) h.solid(rect(x - 2, x + 2, 1996.5, 2002.5), 30.9, 31.6, C('#A9C0CC'));
    const e = house(G.R(-4.8, 4.8, -9.5, -0.6), 22, yE, 28.9, BRK, 'vine_city', [[2, 7.6]], { hd: 2.7 });
    lid(G.R(-6, 6, -9.5, 3), 28.9, 29.9, RED); word(G.P(-6, 3), G.P(6, 3), null, 29.1, 0.55, RED, '#F2EFE8');
    for (const s of [-5.2, 5.2]) post(...G.P(s, 2.4), 0.3, 28.9, POST);
    pave(G.R(-6, 6, -3.3, 6), '#B4AA9B', 0.1);
    for (const [x, z, r] of [[-632, 1982.5, 1.8], [-603, 1983, 1.8]]) h.solid(Array.from({ length: 12 }, (_, i) => [x + r * Math.cos(i / 6 * Math.PI), z + r * Math.sin(i / 6 * Math.PI)]).flat(), 22, H(x, z) + 0.5, BRK);
    bare(rect(-640, -580, 1980, 2018));
    pole(...F.P(13, 3.5), F.yaw + 0.6, 'vine_city'); pole(...G.P(-8, 3), G.yaw - 0.6, 'vine_city');
  }

  // ---------------------------------------------------------------- the open cut: two beds with rails between low walls, and a
  // concrete mouth where each one enters the hill
  function cut() {
    const bed = C('#7A7268', ROOF), rail = C('#8C7A6B');
    for (const [[x0, z0, x1, z1], y] of [[WB, CUT[0][3]], [EB, CUT[1][3]]]) {
      const L = Math.hypot(x1 - x0, z1 - z0), F = at(x0, z0, Math.atan2(x1 - x0, -(z1 - z0))), n = 8, w = 2.6;   // d runs along the track; a line is within 0.4 m of the mapped bend
      h.use(bed); h.cap(F.R(-w, w, 0, L), y - 0.18); h.collide(F.R(-w, w, 0, L), y - 0.18, y - 3);
      for (const s of [-0.72, 0.72]) h.solid(F.R(s - 0.06, s + 0.06, 0, L), y - 0.2, y, rail, { collide: false });
      for (const s of [-w - 0.3, w]) for (let i = 0; i < n; i++) {
        const d0 = L * i / n, d1 = L * (i + 1) / n, r = F.R(s, s + 0.3, d0, d1), lo = Math.min(H(...F.P(s, d0)), H(...F.P(s, d1)), y) - 0.8;
        h.solid(r, lo, y + 0.75, CON, { collide: false }); h.collide(r, y + 2.2, lo, { walkable: false });   // taller than a jump: the trains do not stop for anybody
      }
      for (const [d, out] of [[0, 1], [L, -1]]) {   // the mouths
        const M = at(...F.P(0, d), F.yaw + (out > 0 ? 0 : Math.PI));
        h.solid(M.R(-4.2, 4.2, -24, 0), y - 3, y + 5, PLANK); h.facade(M.P(-2.5, 0.06), M.P(2.5, 0.06), y - 0.2, y + 4.3, BLK);
        for (const s of [-3.1, 2.5]) h.solid(M.R(s, s + 0.6, 0, 0.6), y - 1, y + 4.3, CON);
        h.solid(M.R(-3.1, 3.1, 0, 0.6), y + 4.3, y + 5, CON);
      }
      bare(F.R(-9, 9, -4, L + 4));
    }
    bare([-686, 1985, -650, 1985, -650, 2016, -686, 2030]);   // the view from the Electric Avenue door
    bare(rect(-845, -700, 2012, 2042));   // the south bank: grass stands on the real slope, up to 3 m over the ground as it is drawn here
  }

  const group = h.finish();
  live = { group, trains: null, loading: false, near: null, at: 0 };
  return group;
}

// ---------------------------------------------------------------- every frame: the nearest entrance, and the trains in the cut
let live = null;
const O = { line: '', dest: '', lead: 1, left: 0, right: 0 }, P = {}, Q = {};
export function update(dt, ctx) {
  if (!live || ctx.inside || !window.rb?.ready) return;
  const A = ctx.avatar.pos, cam = ctx.camera.position;
  if (ctx.time - live.at > 0.5) {
    live.at = ctx.time;
    let best = null, bd = 450;
    for (const d of DOORS) { const q = Math.hypot(d.x - A.x, d.z - A.z); if (q < bd) { bd = q; best = d; } }
    if (best !== live.near) {
      live.near = best;
      if (best) ctx.markers.set('marta:stop', { x: best.x, z: best.z, y: best.y, label: `MARTA · ${STOPS.find((s) => s.key === best.stop).name}`, color: '#009E73', kind: 'pin', range: 120 });
      else ctx.markers.delete('marta:stop');
    }
    if (!live.trains && !live.loading && Math.hypot(cam.x - VIEW[0], cam.z - VIEW[1]) < 900) load(ctx);
  }
  const R = live.trains;
  if (!R) return;
  const far = Math.hypot(cam.x - VIEW[0], cam.z - VIEW[1]) > 900;
  let n = 0, rumble = 0;
  if (!far) R.time.outdoor(ctx.marta?.clock ?? Date.now() / 1000, (track, s, v, line) => {
    const [, from, to, y] = CUT[track === 'wb' ? 0 : 1];
    if (n > 1 || s + 47 < from || s - 47 > to) return;
    R.time.at(R.time.TRACK[track], s, P);
    O.line = line; O.dest = R.time.DEST[line][track === 'wb' ? 0 : 1];
    for (const e of [0, 1]) {   // each half points from the middle to its own nose, so the train bends with the track
      R.time.at(R.time.TRACK[track], s + (e ? -47.1 : 47.1), Q);
      R.set.setHalf(n * 2 + e, P.x, y + 1.12, P.z, Math.atan2(Q.x - P.x, P.z - Q.z), O);
    }
    n++;
    if (v > 1 && Math.hypot(P.x - A.x, P.z - A.z) < 100) rumble = v / 22;
  });
  R.set.count(n); R.set.mesh.visible = n > 0;
  if (rumble && ctx.state === 'play' && ctx.audio && ctx.time > R.next) { R.next = ctx.time + 0.5; ctx.audio.noise({ dur: 0.9, attack: 0.3, gain: 0.1 * rumble, filter: 'lowpass', f: 90 + 120 * rumble }); }
}
async function load(ctx) {
  live.loading = true;
  try {
    const [time, { createTrains }] = await Promise.all([import('../marta/time.js'), import('../marta/train.js')]);
    const set = createTrains(ctx, { trains: 2, inside: false });
    await ctx.renderer.compileAsync(set.mesh, ctx.camera, ctx.scene);
    ctx.scene.add(set.mesh);
    live.trains = { time, set, next: 0 };
  } catch (e) { ctx.report('marta trains', e); }
}
