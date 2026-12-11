// MARTA on the street: the houses over the eight stations you can ride from, their pole signs, and the open cut west of
// Vine City, where the trains run in daylight. The rooms below are src/interiors/marta.js; the street doors (what Q opens)
// and the names are src/marta/doors.js, and every house here is built round its doors.
// All of it is one mesh on the halls' material (_halls.js): one draw call, no new program, texture or canvas. The train
// model and the timetable load the first time the camera is within 900 m of the cut.
// What each entrance looks like was read from photos and the USGS aerial; sizes are estimates unless OSM has the outline.
import { halls, inset, circle, STYLE, PRECAST, BRICK, METAL, ROOF, rect } from './_halls.js';
import { STOPS, DOORS, COLORS } from '../marta/doors.js';
import { bedAt } from '../core/roadbeds.js';

const LINE = { ns: 'Red and Gold Lines', ew: 'Blue and Green Lines' };
const box = (x, z, r) => [x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r];
export const meta = {
  key: 'marta', name: 'MARTA stations', minor: true, keepNames: true, anchor: [1016, -713],
  osmIds: ['w269637571', 'w269637886', 'w230593407', 'w235006952', 'w235006968', 'w234939895', 'w269550509', 'w270470108', 'w270883921', 'w265352286'],
  facts: ['Red, Gold, Blue and Green Lines', 'Real trains come every 5 to 6 minutes here, in the game every 2'],
  // places OpenStreetMap has no named building for, and Midtown's stair houses, whose names there are too long
  names: [['midtown', 998, -772.5, 5], ['midtown', 1031, -772.5, 5], ['arts_center', 913, -1602, 14], ['civic_center', 911, 910, 45], ['peachtree_center', 914, 1544, 14], ['peachtree_center', 884, 1612, 14], ['peachtree_center', 922, 1830, 16], ['peachtree_center', 880, 1845, 16],
    ['five_points', 520, 2302, 48], ['sec_district', 50, 1999, 18], ['sec_district', -138, 2041, 14]]
    .map(([k, x, z, r]) => { const s = STOPS.find((q) => q.key === k); return { name: `${s.name} Station`, sub: k === 'five_points' ? 'All four MARTA lines' : `MARTA ${LINE[s.net]}`, ring: box(x, z, r) }; }),
};

// ---------------------------------------------------------------- styles
const C = (wall, surf = PRECAST, o) => STYLE({ wall, surf, lit: 0, ...o });
const CON = C('#A5A299'), PLANK = C('#9C978A', METAL), DIM = C('#6F6B64', PRECAST, { lit: 1.6 }), INK = '#2B2F33';
const STEEL = C('#A3A8AA'), POST = C('#CFCCC2'), BLK = C('#14161A'), PALE = C('#DAD6C9'), RED = C('#4A3533'), BRK = C('#94694C', BRICK), LAMP = C('#F4EFE2', PRECAST, { lit: 1.9 });
const GRANITE = C('#A07B6C', PRECAST), SOIL = C('#4F3E30', ROOF), GREEN = C('#4C6A37', ROOF), WHITE = C('#F2EFE8', PRECAST, { lit: 1.7 });
const GLASS = '#2C3841';
const doorSt = (n) => STYLE({ wall: '#7F868B', surf: PRECAST, glass: '#33414A', trim: '#A4AAAE', bay: 1.5, sh: 60, n: 1, w: 1.42, gap: 0.08, sill: 0.05, head: n, frame: 0.06, lit: 1 });
// what you see through a portal: a concrete wall with a row of ticket machines, blue screens over grey cases
const INSIDE = STYLE({ wall: '#57544D', surf: METAL, glass: '#3A6E93', trim: '#7F868A', bay: 1.7, sh: 60, n: 1, w: 0.72, sill: 1.2, head: 1.65, sp: 1, frame: 0.1, lit: 1 });
const panes = (head, sill = 0.1) => STYLE({ wall: '#AAA599', surf: PRECAST, glass: GLASS, trim: '#5B6064', bay: 3, sh: 60, n: 1, w: 3, sill, head, mull: 1.5, lit: 0.6 });
const WAFFLE = STYLE({ wall: '#8F8A7F', surf: PRECAST, glass: '#5D594F', trim: '#8F8A7F', bay: 2.2, sh: 2.2, n: 1, w: 1.75, sill: 0.22, head: 1.97, lit: 0.14 });
const POLE = C('#37424E', PRECAST, { lit: 1.15 }), GLOW = { ...POLE, lit: 1.9 }, CAP = C('#7E93A6', PRECAST, { lit: 1.5 });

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
    return { P, R: (s0, s1, d0, d1) => [P(s0, d1), P(s1, d1), P(s1, d0), P(s0, d0)].flat(), D: (px, pz) => (px - x) * fx + (pz - z) * fz, yaw };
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

  // A house with doorways in its front (edge 0 of ring r), [from, to] m along it: open portals d deep and hd high, with
  // ticket machines at the back, a lamp in the ceiling and a dark sign hanging in front. yF: their floor.
  function house(r, y0, yF, y1, st, key, doors, { d = 2.6, hd = 2.9, back = INSIDE } = {}) {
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
      if (key) hang(p(m - 1.6, 0), p(m + 1.6, 0), yF + hd - 0.5, key);
      h.collide(rec, yF, yF - 1);
    }
    h.collide(q, y1, y0);
    return { a, b, p, L };
  }
  // the dark sign that hangs over every way in, front along a -> b
  const named = (key) => STOPS.find((s) => s.key === key).name;
  const hang = (a, b, y, key) => { h.slab(a, b, 0, Math.hypot(b[0] - a[0], b[1] - a[1]), y, y + 0.42, -0.16, 0, GLOW); h.sign(named(key), a, b, null, y + 0.11, 0.2, GLOW); };
  const lamps = (pts, y) => { h.use(LAMP); for (const [x, z] of pts) h.cap(circle(x, z, 0.26, 8), y, false); };
  // round planter: a seat wall with soil in it; blob: a clipped shrub
  const tub = (x, z, r, hi, st) => { const c = circle(x, z, r, 14), y = H(x, z) + hi; h.solid(c, y - hi - 0.8, y, st); h.use(SOIL); h.cap(circle(x, z, r - 0.5, 12), y + 0.02); bare(circle(x, z, r + 0.4, 8)); return y; };
  const blob = (x, z, r, hi, y = H(x, z), st = GREEN) => { h.use(st); const a = circle(x, z, r * 0.8, 6), b = circle(x, z, r, 6), c = circle(x, z, r * 0.5, 6); h.loft(a, y - 0.1, b, y + hi * 0.55); h.loft(b, y + hi * 0.55, c, y + hi); h.cap(c, y + hi); h.collide(a, y + hi, y - 1, { walkable: false }); };
  // a handrail with two bars between a and b
  function rail(a, b, y0, y1, st, hi = 1.05) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 3), q = (t, o) => [a[0] + (b[0] - a[0]) * t, y0 + (y1 - y0) * t + o, a[1] + (b[1] - a[1]) * t], w = [(b[1] - a[1]) / L * 0.05, (a[0] - b[0]) / L * 0.05];
    h.use(st);
    for (const o of [0.5, 1]) h.beam(q(0, o * hi), q(1, o * hi), 0.06);
    for (let i = 0; i <= n; i++) h.beam(q(i / n, -0.2), q(i / n, hi), 0.07);
    h.collide([a[0] + w[0], a[1] + w[1], b[0] + w[0], b[1] + w[1], b[0] - w[0], b[1] - w[1], a[0] - w[0], a[1] - w[1]], Math.max(y0, y1) + hi, Math.min(y0, y1) - 1, { walkable: false });
  }
  // The heads of a bank of escalators that run down away from frame E: steel balustrades that sink into a black shaft.
  // The ground cannot be opened, so the shaft is a black floor; nobody can step on it.
  function escalators(E, w, y, deep, lanes) {
    h.use(BLK); h.cap(E.R(-w, w, -deep, 0), y + 0.03);
    h.use(C('#D9B64A')); h.cap(E.R(-w, w, 0.02, 0.14), y + 0.03);
    for (let i = 0; i <= lanes; i++) {
      const s = -w + 0.22 + (i * (2 * w - 0.44)) / lanes;
      h.tilt(E.R(s - 0.2, s + 0.2, -1.2, 0), y, () => y + 0.98, STEEL, BLK);
      h.tilt(E.R(s - 0.2, s + 0.2, -3.1, -1.2), y, (x, z) => y + 0.98 + (E.D(x, z) + 1.2) * 0.5, STEEL, BLK);
    }
    h.collide(E.R(-w, w, -deep, -0.2), y + 2.9, y - 1);
  }

  // The pylon: a grey-blue slab with the word on a white band, a plain disc over it, the station climbing up it and a dot for
  // every line. Both faces. old: the first kind, a shorter panel high up beside a post.
  function pole(x, z, yaw, key, { g = H(x, z), old } = {}) {
    const s = STOPS.find((q) => q.key === key), F = at(x, z, yaw), w = old ? 0.46 : 0.5, r = F.R(-w, w, -0.15, 0.15), y0 = g + (old ? 3.1 : 0.3), y1 = g + (old ? 5.9 : 5.1);
    const lines = key === 'five_points' ? ['Red', 'Gold', 'Blue', 'Green'] : s.net === 'ns' ? ['Red', 'Gold'] : ['Blue', 'Green'];
    if (old) h.solid(F.R(-0.74, -0.5, -0.12, 0.12), g, y1 + 0.1, POLE, { walkable: false });
    h.solid(old ? F.R(-0.95, -0.29, -0.33, 0.33) : F.R(-0.55, 0.55, -0.2, 0.2), g - 0.5, g + 0.3, old ? POLE : BLK, { walkable: false });
    h.solid(r, y0, y1, GLOW, { walkable: false });
    for (const [i, j] of [[0, 2], [4, 6]]) {
      const a = [r[i], r[i + 1]], b = [r[j], r[j + 1]], L = 2 * w, n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], q = (u, o) => [a[0] + (b[0] - a[0]) * u + n[0] * o, a[1] + (b[1] - a[1]) * u + n[1] * o];
      h.plate(a, b, 0, L, y1 - 0.95, y1 - 0.02, CAP, 0.02); h.plate(a, b, 0, L, y1 - 1.33, y1 - 0.95, WHITE, 0.02);
      h.sign('MARTA', q(0, -0.08), q(1, -0.08), null, y1 - 1.22, 0.165, WHITE, INK);
      const room = y1 - 1.5 - (y0 + (old ? 0.5 : 1.15));
      h.sign(s.name, a, b, L / 2 - 0.1, y0 + (old ? 0.5 : 1.15), Math.min(0.28, room / (s.name.length * 0.82)), GLOW, '#F2EFE8', true);
      const dot = (u, y, rad, o, st) => {   // an octagon, 3 quads; the small ones hexagons, 2
        const k = rad < 0.2 ? 6 : 8;
        h.use(st); const e8 = Array.from({ length: k }, (_, e) => { const t = (e + 0.5) * Math.PI * 2 / k, p = q(u + Math.cos(t) * rad / L, o); return [p[0], y + Math.sin(t) * rad, p[1]]; });
        for (const f of k < 8 ? [[0, 1, 2, 3], [3, 4, 5, 0]] : [[0, 1, 2, 3], [3, 4, 7, 0], [4, 5, 6, 7]]) h.quad(f.map((e) => e8[e]), [n[0], 0, n[1]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      };
      dot(0.5, y1 - 0.48, 0.32, 0.035, WHITE);
      h.plate(a, b, L / 2 - 0.16, L / 2 + 0.16, y1 - 0.66, y1 - 0.3, POLE, 0.05); h.plate(a, b, L / 2 - 0.11, L / 2 + 0.11, y1 - 0.48, y1 - 0.35, WHITE, 0.065);   // the front of a train
      lines.forEach((l, k) => dot(0.5 - (k - (lines.length - 1) / 2) * 0.22, y0 + (old ? 0.25 : 0.8), 0.09, 0.02, C(COLORS[l], PRECAST, { lit: 1.9 })));
    }
    bare(F.R(-2.5, 2.5, -2.5, 2.5));
  }
  const word = (a, b, s, y, cap, st, hex = INK) => h.sign('MARTA', a, b, s, y, cap, st, hex);
  // a flat ceiling of square coffers, some of them lit at night; corner p, along u then v (m)
  const coffers = (F, s0, s1, d0, d1, y) => { h.use(WAFFLE); h.quad([[s0, d0], [s1, d0], [s1, d1], [s0, d1]].map(([s, d]) => { const q = F.P(s, d); return [q[0], y, q[1]]; }), [0, -1, 0], [[0, 0], [s1 - s0, 0], [s1 - s0, d1 - d0], [0, d1 - d0]]); };

  midtown(); northAvenue(); artsCenter(); civicCenter(); peachtreeCenter(); fivePoints(); secDistrict(); vineCity(); cut();

  // ---------------------------------------------------------------- Midtown: one wide flat roof whose beams run on 2 m past it
  // as thin fins, shorter and lower from one to the next and big again after nine; open coffers between them. To the bus
  // bay it shows a blank parapet over a row of thick blocks. Dark glass, a steel portal and a block of
  // board-marked concrete with the word set back under it, the same on both streets; the bus bay on the west side is open
  function midtown() {
    const X0 = 977.4, X1 = 1039.6, Z0 = -733.4, Z1 = -694.3, U = 12.2, N = -731.4, S = -696.2, W = 991, E = 1037, M = -713.8, yF = 8.3;
    pave(rect(X0 + 12.5, X1 + 2, Z0 - 2.5, Z1 + 2.5), '#B9B5AA', 0.08, false);
    for (const [r, c] of [[[W, N, E, N, E, M, W, M], 25.5], [[E, S, W, S, W, M, E, M], 20.3]]) {   // north and south half, c = the door along the front
      const f = house(r, 2.5, yF, U, PLANK, null, [[c - 2.6, c + 2.6]], { d: 1.4, hd: 3.1 }), glass = panes(3.8, 0.15);
      h.plate(f.a, f.b, c + 3.3, c + 8.6, yF, U, glass, 0.08); h.plate(f.a, f.b, 0.6, c - 3.3, yF, U, glass, 0.08);
      for (const [s0, s1, y0, y1] of [[c - 3.3, c - 2.6, yF - 0.5, yF + 3.1], [c + 2.6, c + 3.3, yF - 0.5, yF + 3.1], [c - 3.3, c + 3.3, yF + 3.1, yF + 3.75]]) h.collide(h.slab(f.a, f.b, s0, s1, y0, y1, 0, 0.9, STEEL), y1, y0);
      h.collide(h.slab(f.a, f.b, c + 8.6, c + 15, 2.5, U, 0, 1.2, PLANK, 'tb'), U, 2.5);
      h.sign('MARTA', f.p(c + 8.6, -1.2), f.p(c + 15, -1.2), 1.1, yF + 1.75, 0.95, PLANK, INK);
      hang(f.p(c + 1.4, -1.9), f.p(c + 3.4, -1.9), yF + 3.2, 'midtown');
      for (const s of [c - 4.2, c + 4.2]) { const b = h.slab(f.a, f.b, s - 0.35, s + 0.35, yF - 0.6, yF + 1, 0.9, 1.6, C('#B9BCBA'), 'tb'); h.collide(b, yF + 1, yF - 0.6, { walkable: false }); h.use(BLK); h.cap(inset(b, 0.1), yF + 1.02); }   // bins, open at the top
      const p = h.slab(f.a, f.b, c + 9.4, c + 16.5, yF - 1.6, yF + 0.9, 1.9, 3.5, PLANK, 'tb'); h.collide(p, yF + 0.9, yF - 1.6); h.use(SOIL); h.cap(inset(p, 0.3), yF + 0.92);
      lamps([-9, -4.5, 0, 4.5, 9].map((s) => f.p(c + s, -2.4)), U - 0.04);
    }
    lid(rect(X0, X1, Z0, Z1), U, U + 1.35, CON);
    coffers(at(X0, Z0, Math.PI), 0, -(X1 - X0), 0, Z1 - Z0, U - 0.02);
    for (const [a, b, n] of [[[X0 - 1.4, Z0], [X1 + 1.4, Z0], 31], [[X1, Z0], [X1, Z1], 18], [[X1 + 1.4, Z1], [X0 - 1.4, Z1], 31]]) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      h.slab(a, b, 0, L, U + 0.25, U + 0.95, 0.8, 1.1, CON, 'se');
      for (let i = 0; i <= n; i++) { const s = (L - 0.36) * i / n, g = (i % 9) / 8; h.slab(a, b, s, s + 0.36, U + 0.02, U + 1.95 - 0.65 * g, 0, 2.7 - 0.8 * g, CON); }
    }
    h.slab([X0, Z1], [X0, Z0], 0, Z1 - Z0, U + 0.7, U + 2.5, 0, 0.35, PLANK);
    for (let i = 0; i < 14; i++) h.slab([X0, Z1], [X0, Z0], 0.6 + i * 2.72, 2.1 + i * 2.72, U + 0.02, U + 0.95, 0, 1.5, CON);
    h.use(h.plain('#8A7C68', ROOF)); h.cap(rect(X0 + 0.7, X1 - 0.7, Z0 + 0.7, Z1 - 0.7), U + 1.38);
    h.solid(rect(1004, 1031, -718, -709.5), U + 1.3, U + 2.3, C('#A9C0CC'));
    for (const z of [-733, -720, -708, -695]) post(979.5, z, 1.1, U);
    const w = doorAt('midtown', 2).R(-4.4, 4.4, -12.6, -0.5);
    house(w, 7.5, 8.8, 12.3, PLANK, 'midtown', [[2.4, 6.4]], { d: 1.8 }); lid(doorAt('midtown', 2).R(-4.9, 4.9, -13.2, 2), 12.3, 13.1, CON);
    const e = at(1025.2, -771.8, -Math.PI / 2);   // its twin is shut
    house(e.R(-4.4, 4.4, -12.6, 0), 7.5, 8.8, 12.3, PLANK, null, [[2.4, 6.4]], { d: 0.5, back: C('#8C9093', METAL) }); lid(e.R(-4.9, 4.9, -13.2, 2.5), 12.3, 13.1, CON);
    pole(1005.5, -737.6, 0.5, 'midtown'); pole(1026.5, -690.2, Math.PI - 0.5, 'midtown'); pole(1005.2, -766.4, 1, 'midtown');
  }

  // ---------------------------------------------------------------- North Avenue: a flat band of raw concrete, 1.9 m deep, round an
  // angular house. Under it a hall open to West Peachtree along most of that side, and from it a portal through to the bus
  // lane; tan plaza with granite planters. Heights are measured in two photos against the eye line. At the other end of the
  // platforms: glass doors in the low Tower Square building
  function northAvenue() {
    const A = [957.8, 343.3], B = [939.8, 358.3], K = [940.2, 351.6], D = [942.5, 312.3], yF = 21.5, lo = yF + 3.35, top = yF + 5.25;
    const F = doorAt('north_avenue', 0), P = F.P, ring = [A, B, K, D, [957.1, 299.9], [955.2, 331.4], [958.2, 334.6]];
    const j = [P(-4.2, 4.82), P(-4.2, -1.1), P(3.6, -1.1), P(-2.5, -9), P(-4.5, -15), P(-2.65, -16.5)], e = [P(5.3, 4.82), P(5.3, 3.8), P(16.3, 3.8)];
    const core = [A, ...j, ...ring.slice(3)].flat(), dark = panes(3.3, 0.5);
    h.prism(core, 18.5, lo, (i) => (i === 2 ? INSIDE : i === 3 || i === 4 ? dark : i === 5 ? DIM : CON), yF); h.collide(core, lo, 18.5);
    h.solid([e[0], B, e[2], e[1]].flat(), 18.5, lo, CON);
    const hall = [j[0], ...e.slice(0, 1), e[1], e[2], K, ...j.slice().reverse().slice(0, 5)].flat(), tan = C('#B79E84', ROOF);
    h.solid(hall, 18.5, yF, tan); bare(inset(ring.flat(), -1));
    const band = inset(ring.flat(), -0.07);
    lid(band, lo, top, CON);
    lamps([[1.5, 2.5], [1.5, 0.3], [6, 1.5], [10, 0], [6, -4.5], [2, -8]].map(([s, d]) => P(s, d)), lo - 0.03);
    hang(P(-1.6, 3.4), P(1.6, 3.4), lo - 0.47, 'north_avenue'); hang([941.9, 334], [941.6, 337.2], lo - 0.47, 'north_avenue');
    word([band[0], band[1]], [band[2], band[3]], 2, lo + 0.45, 0.95, CON); word([band[4], band[5]], [band[6], band[7]], 18, lo + 0.45, 0.95, CON); word([942.5, 312.3], [957.1, 299.9], null, lo + 0.5, 0.8, CON);
    for (const [x, z, w] of [[948.6, 342, 8], [948.8, 331, 7], [949.6, 319, 7.5]]) { const r = rect(x - w / 2, x + w / 2, z - w / 2, z + w / 2); h.use(C('#B8C3C7', METAL)); h.pyramid(r, top, top + 1.5); }
    // the plaza: aggregate, granite round the beds, concrete tubs along the south wall, two round planters
    pave([957.8, 343.3, 963.5, 350, 952, 360, 939.8, 360], '#C0A78D', 0.11); pave([930.5, 324, 942.2, 324, 940.2, 358.3, 930.5, 358.3], '#C0A78D', 0.1, false);
    pave([P(-5, 5), P(-5.4, 13), P(-13, 8.5), P(-6.4, 4.9)].flat(), '#9C744C', 0.16); h.solid([P(-4.5, 5), P(-4.5, 12.5), P(-5, 12.5), P(-5, 5)].flat(), 20, yF + 0.4, GRANITE);
    h.solid(F.R(6.2, 15.2, 4.95, 7), 20, yF + 0.35, GRANITE);
    for (const s of [7.6, 11, 14.3]) { h.solid(F.R(s - 0.75, s + 0.75, 5.1, 6.6), yF, yF + 1.45, CON, { walkable: false }); blob(...P(s, 5.85), 0.75, 1.1, yF + 1.45, C('#5B6B3C', ROOF)); }
    pole(932.1, 346, 3.6, 'north_avenue', { g: tub(932.1, 346, 2.4, 0.75, GRANITE) }); blob(933.6, 331, 1.1, 0.9, tub(933.6, 331, 1.7, 0.75, GRANITE));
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
  // roof, dark glass along it; its wing to the street shows a concrete wall with a mural over low terraces, and you go in
  // from the side, between round columns. The bus level lies under a second slab, and a covered walk with panels of coloured
  // glass leads to the upper plaza
  function artsCenter() {
    const w = [914.8, -1595.5, 912.8, -1609.9, 907.5, -1642.7, 909.7, -1643.1, 905, -1672.5, 923.7, -1675.5, 942.9, -1554.7, 924.5, -1551.8, 922.7, -1562.9, 920, -1562.4];
    const glass = STYLE({ wall: '#A5A299', surf: PRECAST, glass: GLASS, trim: '#3B4146', bay: 6, sh: 60, n: 1, w: 5.4, sill: 1, head: 4.2, frame: 0.06, mull: 1.35, lit: 0.6 }), yF = -3.75, brown = '#8F7C6A';
    house(w, -6, yF, 0.7, glass, 'arts_center', [[3.8, 10.4]], { d: 1.5 });
    lid([903.9, -1673.4, 924.5, -1676.7, 944, -1553.8, 923.6, -1550.6, 921.6, -1561.6, 917, -1561, 913.4, -1592, 911, -1612], 0.7, 2.1, CON);
    const wing = [897.3, -1610, 913.4, -1612.5, 915.4, -1592.7, 900.3, -1590.6], V = at(901.05, -1601.55, -1.7244);   // V: the street wall, s north, d to the street
    lid(wing, 0.62, 2.15, CON); pave(wing, brown, 0.1); pave([900.3, -1590.6, 915.4, -1592.7, 917, -1583, 905, -1579, 898, -1583], brown, 0.1);
    h.solid([V.P(-7.6, 0), V.P(7.8, 0), V.P(7.8, -0.4), V.P(-7.6, -0.4)].flat(), -6.5, 0.62, PLANK);
    for (const [x, z] of [[902.3, -1592.4], [910, -1593.4]]) { const r = circle(x, z, 0.48, 12); h.solid(r, -6, 0.62, CON, { walkable: false }); }
    // the mural: our own slabs of colour in the place and size of the real one (2020)
    const hue = ['#2F8FC4', '#16181B', '#1F9E86', '#F0C95A', '#C23A34', '#EDEAE2', '#1E5FA8', '#57C9A4', '#16181B', '#E58B3A', '#2F8FC4', '#C23A34', '#EDEAE2', '#1F9E86'];
    const lowS = [-7, -5.2, -3.6, -1, 1.2, 3.4, 5.4, 7.3], topS = [-7, -4, -3.2, 0.4, 0.9, 4.6, 5.1, 7.3], y0 = -3.15, y1 = -0.25;
    for (let i = 0; i < 7; i++) {
      const u = 0.25 + 0.5 * ((i * 0.618) % 1), v = 0.25 + 0.5 * ((i * 0.618 + 0.45) % 1), q = (t, k) => { const p = V.P(lowS[k] + (topS[k] - lowS[k]) * t, 0.03); return [p[0], y0 + (y1 - y0) * t, p[1]]; };
      for (const [t, c] of [[[0, 0, u, v], hue[i * 2]], [[v, u, 1, 1], hue[i * 2 + 1]]]) { h.use(C(c)); h.quad([q(t[0], i), q(t[1], i + 1), q(t[2], i + 1), q(t[3], i)], [Math.sin(V.yaw), 0, -Math.cos(V.yaw)], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
    }
    const sand = C('#B59B78');
    h.solid([V.P(-7.4, 1.5), V.P(6, 1.7), V.P(7.4, 0), V.P(-7.6, 0)].flat(), -6.5, -3.55, sand); h.solid([V.P(-6.2, 3.2), V.P(-2, 2.7), V.P(2.4, 3.4), V.P(5.4, 2.7), V.P(6, 1.7), V.P(-7.4, 1.5)].flat(), -6.5, -3.98, sand);
    pave([V.P(-6.5, 7.2), V.P(7.5, 7), V.P(7.5, 1), V.P(-7.4, 1)].flat(), '#3B6B3A', 0.09);
    for (const [s, d] of [[-9.6, 2.5], [-10.4, 5]]) blob(...V.P(s, d), 1.3, 1.1);
    word([900.3, -1590.6], [897.3, -1610], 4, 0.98, 0.75, CON);
    pole(894, -1590, -1.2, 'arts_center');
    // bus level
    const bar = [934.6, -1676.2, 953.1, -1679.1, 969.6, -1572.9, 951.8, -1570];
    lid(bar, 5.7, 6.8, CON);
    for (let i = 0; i < 9; i++) for (const k of [0.1, 0.9]) { const t = 0.03 + i * 0.1175, x0 = 934.6 + 17.2 * t, z0 = -1676.2 + 106.2 * t; post(x0 + 18.2 * k, z0 - 2.9 * k, 0.8, 5.7); }
    h.solid([950.6, -1622.6, 959.4, -1624, 963, -1601, 954.2, -1599.6], -1, 5.7, PLANK);
    // the walk: a bridge from the plaza over the bus road. Its house: two blocks of concrete under a slab that reaches far
    // out, between them the open way in with coloured glass along the railing behind it
    const F = doorAt('arts_center', 1), y = 4.95, top = 8.2, art = ['#C8452E', '#E0A030', '#2F7FB5', '#4F9A57', '#D9763A', '#7A4E8E', '#E6C24A', '#2E9A98'];
    const pane = (i) => C(art[i % 8], PRECAST, { lit: 1.35 });
    const g = house(F.R(-6.2, 6.2, -9, -0.5), -1, y, top, PLANK, 'arts_center', [[3, 9.6]], { d: 1.7, hd: 3.1, back: DIM });
    for (let i = 0; i < 7; i++) h.facade(g.p(3.15 + i * 0.92, 1.65), g.p(3.15 + i * 0.92 + 0.8, 1.65), y + 0.1, y + 2.85, pane(i * 3 + 1));
    rail(g.p(3, 1.5), g.p(9.6, 1.5), y, y, STEEL);
    lid(F.R(-5, 5, -22, -9), 3.75, 4.45, CON); lid(F.R(-8.4, 8.4, -22, 3), top, top + 1.5, CON);
    for (const s of [-5, 5]) for (let i = 0; i < 8; i++) { const a = F.P(s, -9.3 - i * 1.55), b = F.P(s, -9.3 - i * 1.55 - 1.4); for (const [p, q] of [[a, b], [b, a]]) h.facade(p, q, 4.6, 7.05, pane(i * 3 + (s > 0 ? 4 : 0))); }
    pave(F.R(-12, 12, -0.6, 13), '#BBAE9B', 0.13);
    for (const [s0, s1, hex] of [[-15, -10.8, '#2C4F8F'], [-10.8, -6.4, '#B23A34'], [6.4, 10.8, '#2C4F8F'], [10.8, 15, '#3E8A58']]) { const a = F.P(s0, 0.2), b = F.P(s1, 0.2); rail(a, b, H(...a) + 0.1, H(...b) + 0.1, C(hex)); }
    pole(...F.P(8.5, 5), F.yaw + 0.6, 'arts_center');
    // 15th Street
    const B = doorAt('arts_center', 2), b = H(964.8, -1535.3);
    house(B.R(-5, 5, -5.5, -0.5), b - 1.5, b + 0.1, b + 3.6, PLANK, 'arts_center', [[2, 8]], { d: 1.7, hd: 2.8 });
    lid(B.R(-6.2, 6.2, -6.2, 2.4), b + 3.6, b + 4.8, CON); pave(B.R(-5.5, 5.5, -3.2, 3), brown, 0.1);
    for (const s of [-5.6, 5.6]) post(...B.P(s, 1.8), 0.5, b + 3.6);
    word(B.P(-6.2, 2.4), B.P(6.2, 2.4), null, b + 3.9, 0.6, CON);
    pole(...B.P(-8.5, 2), B.yaw - 0.6, 'arts_center');
  }

  // ---------------------------------------------------------------- Civic Center: one concrete box across the Connector, the platforms in
  // it and West Peachtree St on top of it, between two long flat houses. Bands of windows look down on the motorway, a
  // glass vault runs along each house. Along each sidewalk one beam with its lower edge cut back stands over the glass
  // front as an awning. Outlines and heights from the lidar: street 23.2 to 24, platforms 18.6, roofs 27.6 to 28.2.
  function civicCenter() {
    const LO = 15.9, TOP = 26.6, deck = (z) => bedAt(911, z);
    const road = STYLE({ wall: '#77746E', surf: PRECAST, glass: '#1F272E', trim: '#4E5458', bay: 6, sh: 5.35, n: 1, w: 6, sill: 2.3, head: 4.6, mull: 1.5, lit: 0.7 });
    const front = (head) => STYLE({ wall: '#AAA599', surf: PRECAST, glass: GLASS, trim: '#5B6064', bay: 5, sh: 60, n: 1, w: 4.6, sill: 0.45, head, mull: 1.53, frame: 0.06, lit: 0.6 });
    // the box under the street, closed at both ends and below
    const box = [900.2, 954.5, 900.2, 853, 919.6, 868.6, 919.6, 965];
    h.prism(box, LO, 23, CON); h.use(CON); h.cap(box, LO, false); h.collide(box, 22.8, LO);
    for (const [r, x, zs, k] of [
      [[919.6, 965, 919.6, 868.6, 931, 877, 931, 945, 926.6, 948, 926.6, 959], 919.6, [965, 957, 936, 922, 900, 868.6], 0],
      [[900.2, 853, 900.2, 954.5, 892, 945, 892, 931, 888.4, 931, 888.4, 861.5], 900.2, [853, 863, 884, 900, 912, 932, 954.5], 1]]) {
      h.prism(r, LO, TOP, (i) => (i ? road : null));
      h.use(CON); h.cap(r, LO, false); h.collide(r, TOP, LO);
      // the street side, in lengths that follow the falling deck; the sidewalk runs on from the bridge's edge up to it
      const sgn = k ? -1 : 1, xs = x - sgn * 2.2;
      for (let i = 0; i + 1 < zs.length; i++) {
        const v0 = Math.max(deck(zs[i]), deck(zs[i + 1])), door = i === (k ? 3 : 2);
        h.facade([x, zs[i]], [x, zs[i + 1]], 22, TOP, door || !i ? CON : front(Math.min(2.6, TOP - v0 - 0.1)), v0);
        for (let a = zs[i], n = Math.ceil(Math.abs(zs[i + 1] - a) / 6), d = (zs[i + 1] - a) / n, q = 0; q < n; q++, a += d) {
          const f = rect(Math.min(x, xs), Math.max(x, xs), Math.min(a, a + d), Math.max(a, a + d));
          h.tilt(f, 21, (X, Z) => deck(Z) - 0.01, CON, CON); h.collide(f, deck(a + d / 2) + 0.03, 21);
        }
      }
      const F = doorAt('civic_center', k), y = deck(F.P(0, 0)[1]) + 0.05, a = [x, F.P(-5, 0)[1]], b = [x, F.P(5, 0)[1]];
      h.plate(a, b, 1.5, 8.5, y - 0.3, y + 2.8, STEEL, 0.5); h.facade([x - sgn * 0.56, a[1] + 2 * (k ? 1 : -1)], [x - sgn * 0.56, a[1] + 8 * (k ? 1 : -1)], y, y + 2.5, INSIDE);
      hang(...[3.4, 6.6].map((q) => [x - sgn * 0.75, a[1] + q * (k ? 1 : -1)]), y + 2.25, 'civic_center');
      h.slab(a, b, 1.5, 8.5, y - 0.3, y + 2.8, 0, 0.5, STEEL);
      // the roof, and the beam: [out from its face, height], drawn along the street and closed at both ends
      const z0 = Math.min(...zs), z1 = Math.max(...zs), xf = x - sgn * 1.4, back = xf + sgn * 0.8;
      lid(r.map((v, i) => (i & 1 || v !== x ? v : back)), TOP, TOP + 1.2, CON);
      const prof = [[-1.4, TOP - 0.05], [-0.6, TOP - 0.05], [0, TOP + 0.5], [0, TOP + 1.65], [-0.8, TOP + 1.65], [-1.4, TOP + 1.1]], at3 = ([o, y], z) => [xf - sgn * o, y, z];
      h.use(CON);
      prof.forEach((p, i) => { const q = prof[(i + 1) % 6], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (i < 5) h.quad([at3(p, z0), at3(p, z1), at3(q, z1), at3(q, z0)], [-sgn * (q[1] - p[1]) / l, (p[0] - q[0]) / l, 0], [[z0, p[1]], [z1, p[1]], [z1, q[1]], [z0, q[1]]]); });
      for (const [z, nz] of [[z0, -1], [z1, 1]]) for (const f of [[0, 1, 2, 5], [2, 3, 4, 5]]) h.quad(f.map((i) => at3(prof[i], z)), [0, 0, nz], f.map((i) => prof[i]));
      h.collide(rect(Math.min(xf, xf + sgn * 1.4), Math.max(xf, xf + sgn * 1.4), z0, z1), TOP + 1.65, TOP);
      for (const s of k ? [z0 + 12, z1 - 22] : [z0 + 20, z1 - 16]) word(k ? [xf, z0] : [xf, z1], k ? [xf, z1] : [xf, z0], k ? s - z0 : z1 - s, TOP + 0.7, 0.75, CON);
      const p = k ? [902.9, 895.5] : [917, 938.5];
      pole(p[0], p[1], F.yaw + 1.2, 'civic_center', { g: deck(p[1]) });
    }
    // the vaults over the two platforms
    const gl = C('#A9C4D2', PRECAST, { lit: 1.12 });
    for (const [x, z] of [[890.4, 866], [924.4, 880]]) {
      h.vault([[x, z], [x + 4.6, z], [x + 4.6, z + 46], [x, z + 46]], TOP + 1.2, 1.1, gl, gl, 8);
      h.use(STEEL);
      for (let i = 0; i <= 6; i++) for (let j = 0; j < 6; j++) { const p = (t) => [x - 0.1 + 4.8 * t, TOP + 1.26 + 4.4 * t * (1 - t), z + i * 46 / 6]; h.beam(p(j / 6), p((j + 1) / 6), 0.14); }
    }
  }

  // ---------------------------------------------------------------- Peachtree Center: the mouths of the long escalators. South of
  // Ellis Street two steel box canopies, white and tan, with lips along the fascia: one ribbed wall, the other side and the
  // back of glass. The two north ones are openings in building fronts
  function peachtreeCenter() {
    const dark = C('#5A5D5E', METAL), tan = C('#A08566'), white = C('#E4E3DE'), pane = panes(2.9, 0.1);
    const mouth = (k, w, deep, out, fascia, letters, { wall, pad = 6, walk } = {}) => {   // walk: [from, to, back, front] of the paving round it, as far as the road
      const F = doorAt('peachtree_center', k), p = F.P(0, 0), y = H(p[0], p[1]) + 0.12, y0 = Math.min(H(...F.P(-w, -deep)), H(...F.P(w, -deep)), y) - 1.5, Y = y + 3.05;
      pave(F.R(...(walk || [-w - 1.5, w + 1.5, -1, pad])), '#B9B4A8', 0.1); bare(F.R(-w - 2, w + 2, -deep - 2, 0));
      h.solid(F.R(-w, w, -deep, -0.2), y0, y, C('#9C988E'));
      const box = (s0, s1, d0, d1, st) => { const r = F.R(s0, s1, d0, d1); h.prism(r, y0, Y, st, y); h.collide(r, Y, y0); };
      box(w - 0.3, w, -deep, -0.2, wall || dark); box(-w, -w + (wall ? 0.3 : 0.12), -deep, -0.2, wall || pane); box(-w, w, -deep - 0.12, -deep, wall || pane);
      if (!wall) h.solid(F.R(-w - 0.3, -w - 0.02, -deep, -1.5), y0, y + 0.55, CON, { walkable: false });
      escalators(at(...F.P(0, -2), F.yaw), w - 0.35, y, deep - 2.1, 3);
      const top = wall ? 1.3 : 1.05, r = F.R(-w - 0.4, w + 0.4, -deep - 0.4, out);
      lid(r, Y, Y + top, fascia);
      if (!wall) for (const o of [-0.03, top - 0.09]) { const q = inset(r, -0.16); h.solid(q, Y + o, Y + o + 0.11, fascia, { collide: false }); h.use(fascia); h.cap(q, Y + o, false); }
      if (!wall) for (const s of [-w - 0.1, w + 0.1]) for (const d of [out - 0.7, -0.35]) post(...F.P(s, d), 0.26, Y, fascia);
      const n = Math.min(4, Math.floor((deep + out) / 3.2)); lamps(Array.from({ length: n * 2 }, (_, i) => F.P(i % 2 ? w * 0.45 : -w * 0.45, out - 1 - (i >> 1) * 3.2)), Y - 0.05);
      hang(F.P(-1.9, -0.6), F.P(1.9, -0.6), Y - 0.5, 'peachtree_center');
      word(F.P(-w - 0.4, out), F.P(w + 0.4, out), null, Y + 0.26, wall ? 0.72 : 0.62, fascia, letters);
      if (!wall) word(F.P(-w - 0.4, -deep - 0.4), F.P(-w - 0.4, out), deep - 2, Y + 0.26, 0.62, fascia, letters);
      return F;
    };
    const ne = mouth(0, 5, 8, 1, C('#8C6A58'), '#F2EFE8', { wall: C('#8C6A58'), pad: 4.6 }); pole(...ne.P(-4.6, 2.6), ne.yaw - 0.7, 'peachtree_center');
    const nw = mouth(1, 4.5, 6.4, 1, CON, INK, { wall: PLANK, pad: 5.6 }); pole(...nw.P(7, 2.6), nw.yaw + 0.7, 'peachtree_center');
    const se = mouth(2, 4.2, 13.5, 2.6, white, INK, { walk: [-16, 12, -15, 15.2] }); pole(...se.P(-8, 2), se.yaw + 0.7, 'peachtree_center');
    const sw = mouth(3, 3.8, 23, 2.6, tan, INK, { walk: [-13.4, 4.4, -24, 12] }); pole(...sw.P(-6.8, 1.5), sw.yaw - 0.7, 'peachtree_center');
  }

  // ---------------------------------------------------------------- Five Points as it stands in December 2026, after MARTA's photos
  // of September and October: the roof slabs are off the old canopy. A bare frame of beams round an open drum stands on
  // scaffolding that fills the block, only two corners of the outer ring are left; a yellow crane on the Alabama Street side,
  // a yard of scaffold parts on Peachtree Street, and one way in from Forsyth Street
  function fivePoints() {
    const F = doorAt('five_points', 0), P = F.P, y = 40.15, yF = 39, S0 = -45, S1 = 21, D0 = -112, mesh = C('#26292C'), yel = C('#D9A31F'), tube = C('#9AA0A3'), deck = C('#8E887C', METAL);
    const plaza = [[S0, -3], [-11, -3], [-11, -15], [11, -15], [11, -3], [S1, -3], [S1, D0], [S0, D0]].flatMap(([s, d]) => P(s, d));   // round the house, whose floor lies lower
    h.solid(plaza, 28, y, C('#B3A797')); bare(F.R(S0 - 3, S1 + 3, D0 - 3, 12));
    // black mesh round the site, red and white barriers at its foot
    const stripes = STYLE({ wall: '#E6E2DA', surf: PRECAST, glass: '#C5362B', bay: 3.6, sh: 60, n: 1, w: 1.8, sill: 0.02, head: 0.85, lit: 0 });
    for (const [s0, s1, d0, d1] of [[S0, S1, D0, D0 + 0.3], [S0, S0 + 0.3, D0, -3], [S1 - 0.3, S1, D0, -3], [S0, -11, -3.3, -3], [11, S1, -3.3, -3]]) {
      h.solid(F.R(s0, s1, d0, d1), y, y + 2.2, mesh, { walkable: false }); h.prism(F.R(s0 - 0.14, s1 + 0.14, d0 - 0.14, d1 + 0.14), y, y + 0.85, stripes); h.use(POST); h.cap(F.R(s0 - 0.14, s1 + 0.14, d0 - 0.14, d1 + 0.14), y + 0.85);
    }
    // the way in, under a working deck on scaffold tubes
    pave(F.R(-45, 21, -3.2, 12.5), '#B9B4A8', 0.1);
    const f = house(F.R(-11, 11, -16, -0.7), 30, yF, 43.2, PLANK, 'five_points', [[6.5, 15.5]], { d: 1.6, hd: 3.1 });
    lid(F.R(-11.3, 11.3, -16.3, -0.5), 43.2, 44.1, CON);
    for (const [s, net, hex] of [[1, 'ns', '#C8502D'], [16.4, 'ew', '#2B6CA3']]) { const e = [f.p(s, -0.1), f.p(s + 4.6, -0.1)], st = C(hex, PRECAST, { lit: 1.5 }); h.facade(...e, yF + 2.65, yF + 3.05, st); h.sign(LINE[net], ...e, null, yF + 2.75, 0.21, st); }
    h.sign('Five Points', f.p(6.5, 0), f.p(15.5, 0), null, yF + 3.35, 0.55, PLANK, INK);
    lid(F.R(-8, 8, -0.5, 4.6), yF + 4.3, yF + 4.55, deck); word(P(-8, 4.6), P(8, 4.6), null, yF + 4.72, 0.6, POLE, '#F2EFE8');
    h.solid(F.R(-8, 8, 4.45, 4.6), yF + 4.55, yF + 5.6, POLE, { walkable: false });
    const bar = (a, b, w) => h.beam([a[0], a[2], a[1]], [b[0], b[2], b[1]], w), U = (s, d, yy) => [...P(s, d), yy];
    for (const s of [-7.6, -2.6, 2.6, 7.6]) post(...P(s, 4.2), 0.12, yF + 4.3, tube);
    h.use(tube); for (const a of [-7.6, 2.6]) { bar(U(a, 4.2, yF + 2.6), U(a + 5, 4.2, yF + 4.2), 0.07); bar(U(a, 4.2, yF + 2.6), U(a + 5, 4.2, yF + 2.6), 0.07); }
    // the scaffolding: an outer skin of tubes round two full decks, under the ring (to 48.6) and the square inside it (to 50)
    const skin = (s0, s1, d0, d1, y0, y1, step) => {
      for (const [a, b] of [[[s0, d1], [s1, d1]], [[s1, d1], [s1, d0]], [[s1, d0], [s0, d0]], [[s0, d0], [s0, d1]]]) {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / step), q = (t, yy) => U(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, yy);
        for (let yy = y0 + 2.8; yy <= y1; yy += 2.8) bar(q(0, yy), q(1, yy), 0.09);
        for (let i = 0; i < n; i++) { bar(q(i / n, y0), q(i / n, y1 + 0.9), 0.1); if (i % 3 === 1) bar(q(i / n, y0), q((i + 1) / n, y1), 0.07); }
      }
    };
    h.use(tube); skin(-31, 19, -99, -27, y, 48.6, 4.2);
    h.use(deck);   // planks: strips with gaps, lengthwise on the lower level and crosswise on the upper
    for (let i = 0; i < 8; i++) for (const [r, yy] of [[F.R(-30 + i * 6.3, -26.4 + i * 6.3, -98.5, -27.5), 42.95], [F.R(-30.5, 18.5, -98 + i * 9, -93 + i * 9), 45.75]]) { h.cap(r, yy); h.cap(r, yy - 0.06, false); }
    h.collide(F.R(-31, 19, -99, -27), 45.75, 42.9);
    for (const [s, d] of [[-27, -32], [-27, -62], [-27, -94], [15, -32], [15, -62], [15, -94], [-6, -32], [-6, -94]]) h.solid(F.R(s - 0.9, s + 0.9, d - 0.9, d + 0.9), y, 47, PLANK, { walkable: false });
    // what is left of the outer ring: the corner on Peachtree Street, the corner of Forsyth and Alabama
    for (const r of [F.R(-31, -13, -99, -98.3), F.R(-31, -30.3, -98.3, -84), F.R(-24, -23.2, -98.3, -82), F.R(-31, -30.3, -42, -27.7), F.R(-31, -11, -27.7, -27), F.R(18.3, 19, -99, -88)]) lid(r, 46.6, 48.9, CON);
    // the square: four edge beams with a timber walkway, joists, two long beams across and the drum
    for (const r of [F.R(-21, 16, -41, -40), F.R(-21, 16, -81, -80), F.R(-21, -20, -80, -41), F.R(15, 16, -80, -41)]) lid(r, 48.3, 50.2, CON);
    for (const [s0, s1, d0, d1] of [[-22.2, 17.2, -40, -38.8], [-22.2, 17.2, -82.2, -81], [-22.2, -21, -81, -40], [16, 17.2, -81, -40]]) { h.solid(F.R(s0, s1, d0, d1), 48.3, 48.75, C('#A9794A'), { collide: false }); h.cap(F.R(s0, s1, d0, d1), 48.3, false); }
    for (const d of [-46, -52, -70, -75.5]) lid(F.R(-20, 15, d - 0.25, d + 0.25), 48.5, 49.3, STEEL);
    const beam = (a, b) => { const p = P(...a), q = P(...b), l = Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.35, n = [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; lid([p[0] + n[0], p[1] + n[1], q[0] + n[0], q[1] + n[1], q[0] - n[0], q[1] - n[1], p[0] - n[0], p[1] - n[1]], 49.3, 51, CON); };
    beam([-20.5, -43], [15.5, -71]); beam([-20.5, -55], [9, -80.5]);
    const c = P(-3, -62), o = circle(...c, 7, 18), n = circle(...c, 6.6, 18);
    h.prism(o, 46.4, 51.2, CON);
    for (let i = 0; i < 36; i += 2) { const j = (i + 2) % 36, a = [n[j], n[j + 1]], b = [n[i], n[i + 1]]; h.facade(a, b, 46.4, 51.2, CON); h.use(CON); h.quad([[o[i], 51.2, o[i + 1]], [o[j], 51.2, o[j + 1]], [a[0], 51.2, a[1]], [b[0], 51.2, b[1]]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
    // the crane: lattice mast and boom
    const M = [-38, -66], lattice = (a, b, w, k) => {   // a, b: [s, d, y]; k panels
      const up = Math.abs(b[2] - a[2]) > 25, q = (t, i) => { const e = (i & 1 ? w : -w), g = (i & 2 ? w : -w), m = a.map((v, j) => v + (b[j] - v) * t); return up ? U(m[0] + e, m[1] + g, m[2]) : U(m[0], m[1] + e, m[2] + g); };
      for (let i = 0; i < 4; i++) bar(q(0, i), q(1, i), 0.2);
      for (const [i, j] of [[0, 1], [1, 3], [3, 2], [2, 0]]) for (let t = 0; t < k; t++) bar(q(t / k, t % 2 ? i : j), q((t + 1) / k, t % 2 ? j : i), 0.1);
    };
    h.solid(F.R(M[0] - 3.5, M[0] + 3.5, M[1] - 4.5, M[1] + 3), y, y + 1.1, BLK); h.solid(F.R(M[0] - 2, M[0] + 2, M[1] - 5, M[1] + 2), y + 1.1, y + 3.4, C('#3A3C3D'));
    h.use(yel); lattice([...M, y + 1.1], [...M, y + 38], 0.9, 6); lattice([M[0] + 4, M[1], y + 37], [M[0] - 22, M[1], y + 43], 0.7, 4);
    h.solid(F.R(M[0] + 1, M[0] + 6, M[1] - 1.2, M[1] + 1.2), y + 35.4, y + 37.4, C('#4A4C4D'), { collide: false });
    // the yard
    for (let i = 0; i < 13; i++) { const s = -41 + i * 4.7, d = -102.6 - (i * 7 % 5) * 1.5, a = 1.1 + (i * 5 % 4) * 0.3; h.solid(F.R(s, s + 2.9, d - a, d + a), y, y + 0.4 + (i * 3 % 4) * 0.28, [deck, tube, C('#7C7468'), C('#B98B55')][i % 4]); }
    for (const [s, d] of [[-41, -20], [-41, -34], [-41, -88]]) h.solid(F.R(s - 1.3, s + 1.3, d - 3, d + 3), y, y + 2.5, [WHITE, yel][d < -50 ? 1 : 0]);
    pole(...P(10.5, 6), F.yaw + 0.6, 'five_points');
  }

  // ---------------------------------------------------------------- SEC District: a low space frame of white tubes with rows of
  // small pyramids on it, carried by fat round drums and columns over an open stairwell with a low wall and a railing; the
  // escalators go down from its arena end. A plain portal on the stadium side (no photo found)
  function secDistrict() {
    const F = doorAt('sec_district', 0), y = H(...F.P(0, 0)) + 0.1, U = y + 3.7, off = C('#D6D1C2'), top = C('#C4BFB1');
    const s0 = -17.5, s1 = 4, d0 = -8.5, d1 = 7, nS = 6, nD = 5, p = (s, d, z) => { const q = F.P(s, d); return [q[0], z, q[1]]; };
    pave([F.P(-32, 26), F.P(11, 26), F.P(10, 22), F.P(3.2, -12), F.P(-32, -14)].flat(), '#B4AA9B', 0.1);   // up to the wall of the arena
    // the well
    const E = at(...F.P(-2.6, -1.6), F.yaw + Math.PI / 2), wd = 3.1, deep = 14.2;
    escalators(E, wd, y, deep, 4);
    for (const [a, b, g, k] of [[wd, wd + 0.3, -deep, 0.4], [-wd - 0.3, -wd, -deep, 0.4], [-wd - 0.3, wd + 0.3, -deep - 0.3, -deep]]) h.solid(E.R(a, b, g, k), y - 2.5, y + 0.95, CON, { walkable: false });
    for (const [a, b] of [[[wd + 0.15, 0.3], [wd + 0.15, -deep - 0.15]], [[wd + 0.15, -deep - 0.15], [-wd - 0.15, -deep - 0.15]], [[-wd - 0.15, -deep - 0.15], [-wd - 0.15, 0.3]]]) rail(E.P(...a), E.P(...b), y + 0.95, y + 0.95, POLE, 0.95);
    h.solid(E.R(-wd, wd, -deep, -deep + 2.6), y - 1, y + 2.6, PLANK);
    const dS = (s1 - s0) / nS, dD = (d1 - d0) / nD;
    h.use(off);
    for (let i = 0; i <= nS; i++) h.beam(p(s0 + i * dS, d0, U), p(s0 + i * dS, d1, U), 0.14);
    for (let j = 0; j <= nD; j++) h.beam(p(s0, d0 + j * dD, U), p(s1, d0 + j * dD, U), 0.14);
    for (const [a, b, n] of [[[s0, d1], [s1, d1], 11], [[s1, d1], [s1, d0], 8], [[s1, d0], [s0, d0], 11], [[s0, d0], [s0, d1], 8]]) {
      const m = (t, z) => p(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z);
      for (let i = 0; i < n; i++) { h.beam(m(i / n, U), m((i + 0.5) / n, U + 1.15), 0.09); h.beam(m((i + 0.5) / n, U + 1.15), m((i + 1) / n, U), 0.09); }
    }
    lid(F.R(s0 - 0.3, s1 + 0.3, d0 - 0.3, d1 + 0.3), U + 1.15, U + 1.65, off);
    h.use(top); for (let i = 0; i < nS; i++) for (let j = 0; j < nD; j++) h.pyramid(F.R(s0 + i * dS + 0.2, s0 + (i + 1) * dS - 0.2, d0 + j * dD + 0.2, d0 + (j + 1) * dD - 0.2), U + 1.65, U + 2.7);
    lamps([-14, -9.5, -5, 0].flatMap((s) => [F.P(s, 4.5), F.P(s, -1)]), U + 1.1);
    const drum = (s, d, r, st = CON) => { const c = F.P(s, d); h.solid(circle(...c, r, r > 1 ? 16 : 8), H(...c) - 1, U, st, { walkable: false }); };
    drum(-4.6, 4.2, 1.75); drum(-10, -7.4, 1.75);
    for (const [s, d] of [[2.8, 5.8], [-16.3, 5.8], [-11, 5.8], [-16.3, -7.3], [2.8, -7.3]]) drum(s, d, 0.38);
    word(F.P(-6, 5.97), F.P(-3.2, 5.97), null, y + 2.5, 0.5, CON); word(F.P(-8.6, -9.17), F.P(-11.4, -9.17), null, y + 2.5, 0.5, CON);
    pole(...F.P(-7.4, 9.4), F.yaw - 0.15, 'sec_district');
    const W = doorAt('sec_district', 1), b = H(-140, 2041.1) + 0.1;
    pave(W.R(-14, 14, -12, 20), '#B4AA9B', 0.1); bare(W.R(-9, 9, -12, 0));
    const w = house(W.R(-7, 7, -10, -0.6), b - 2, b, b + 4.4, PLANK, 'sec_district', [[3.5, 10.5]], { d: 1.7, hd: 3 });
    lid(W.R(-7.6, 7.6, -10, -0.2), b + 4.4, b + 5.2, CON); word(w.a, w.b, null, b + 3.4, 0.62, PLANK);
    pole(...W.P(8.5, 3), W.yaw + 0.7, 'sec_district');
  }

  // ---------------------------------------------------------------- Vine City: brown brick under low flat roofs at two heights. The
  // canopies were dark red and are cream since the works of 2026; round brick seat walls on new concrete in front
  function vineCity() {
    const rib = STYLE({ wall: '#94694C', surf: BRICK, glass: GLASS, trim: '#CFCCC2', bay: 4, sh: 60, n: 1, w: 3.2, sill: 2.2, head: 3.5, frame: 0.08, mull: 1.6, lit: 0.5 });
    const F = doorAt('vine_city', 0), G = doorAt('vine_city', 1), yW = H(-648, 1993) + 0.12, yE = H(-588, 2003) + 0.1;
    const west = [...F.P(-10.5, -0.6), ...F.P(9.5, -0.6), -636, 1988.2, -636, 2010.6, -645, 2010.6];
    const f = house(west, 21, yW, 28.1, BRK, 'vine_city', [[7, 14]], { d: 1.7, hd: 3 });
    h.plate(f.a, f.b, 15, 19, yW, 28, panes(3, 0.4), 0.06);
    lid([...F.P(-14.5, 4.6), ...F.P(15, 4.6), ...F.P(15, 0.6), ...F.P(10.2, 0.6), -634.5, 1985.6, -634.5, 2012.6, -646.5, 2012.6], 28.1, 28.9, PALE);
    for (const s of [-13.6, -7.4, 4.8, 9.6, 14.2]) post(...F.P(s, 3.9), 0.26, 28.1, PALE);
    h.use(PALE); for (const s of [-11, -7.4, -3.8, -0.2, 3.4, 7]) { const a = F.P(s, 4.4), b = F.P(s, -0.5); h.beam([a[0], 27.98, a[1]], [b[0], 27.98, b[1]], 0.24); }
    word(F.P(-14.5, 4.6), F.P(15, 4.6), 5, 28.24, 0.5, PALE);
    pave(F.R(-24, 22, -5, 20), '#C9C6BD', 0.1); bare(F.R(-18, 18, -6, 30));
    for (const [s, d, r] of [[-10.5, 8.4, 2.2], [11.5, 8.6, 2.2]]) { const [x, z] = F.P(s, d); blob(x, z, 1.3, 1.1, tub(x, z, r, 0.5, BRK)); }
    h.prism(rect(-636, -597, 1988.4, 2010.8), 22, 29.5, rib, 25.3); h.collide(rect(-636, -597, 1988.4, 2010.8), 29.5, 22);
    lid(rect(-638.4, -595, 1986, 2013.2), 29.5, 30.9, RED);
    for (const x of [-620, -607]) h.solid(rect(x - 2, x + 2, 1996.5, 2002.5), 30.9, 31.6, C('#A9C0CC'));
    const e = house(G.R(-4.8, 4.8, -9.5, -0.6), 22, yE, 28.9, BRK, 'vine_city', [[2, 7.6]], { d: 1.7, hd: 2.7 });
    lid(G.R(-6, 6, -9.5, 3), 28.9, 29.6, PALE); word(G.P(-6, 3), G.P(6, 3), null, 29, 0.48, PALE);
    for (const s of [-5.2, 5.2]) post(...G.P(s, 2.4), 0.26, 28.9, PALE);
    pave(G.R(-6, 6, -3.3, 6), '#B4AA9B', 0.1);
    for (const x of [-628, -606]) blob(x, 1983, 1.1, 1, tub(x, 1983, 1.8, 0.5, BRK));
    bare(rect(-640, -580, 1980, 2018));
    pole(...F.P(-18, 5), F.yaw + 0.6, 'vine_city', { old: true }); pole(...G.P(-8, 3), G.yaw - 0.6, 'vine_city', { old: true });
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
