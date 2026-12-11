// MARTA on the street: the houses over the eight stations you can ride from, their pole signs, and the open cut west of
// Vine City, where the trains run in daylight. The rooms below are src/interiors/marta.js; the street doors (what Q opens)
// and the names are src/marta/doors.js, and every house here is built round its doors.
// All of it is one mesh on the halls' material (_halls.js): one draw call, no new program, texture or canvas. The train
// model and the timetable load the first time the camera is within 900 m of the cut.
// What each entrance looks like was read from photos and the USGS aerial; sizes are estimates unless OSM has the outline.
import { halls, inset, circle, STYLE, PRECAST, BRICK, METAL, ROOF, rect, ccw } from './_halls.js';
import { STOPS, DOORS, COLORS } from '../marta/doors.js';
import { RECT } from '../regions/downtown.data.js';

const LINE = { ns: 'Red and Gold Lines', ew: 'Blue and Green Lines' };
// The streets beside the downtown doors, with their baked line and width (m): the paving stops at their kerbs. They load after
// this file runs, so they are copied here; test/downtown.test.js compares them. The campus' are in ctx.world.
export const KERBS = {
  w133115165_2: [14.1, 866.7, 1929.9, 875.1, 1914.2, 891.1, 1882.2, 894.8, 1871], w133115165_3: [13.6, 894.8, 1871, 897, 1862.5, 897.9, 1854.6, 897.3, 1828.9, 897.6, 1801.2, 897.4, 1797.7, 898.6, 1792.5],
  w905997411: [12.8, 875.3, 1874.5, 870.2, 1868.5, 832, 1822.3, 828.9, 1818.7], w9254586: [7.2, 894.8, 1871, 891.5, 1869.5, 886.5, 1869.8, 879.9, 1871.6, 875.3, 1874.5],
  w630014207: [7, -661.3, 2026.2, -662.4, 2016.3, -662.9, 2011.5, -662.3, 2005.3, -649.3, 1975.4, -648.4, 1972, -646.9, 1965.2],
};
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
const CON = C('#A5A299'), PLANK = C('#9C978A', METAL), DIM = C('#6F6B64', PRECAST, { lit: 1.6 }), ROOM = C('#C4BDAE', METAL, { lit: 1.75 }), INK = '#2B2F33';
const STEEL = C('#A3A8AA'), POST = C('#CFCCC2'), BLK = C('#14161A'), PALE = C('#DAD6C9'), RED = C('#4A3533'), BRK = C('#94694C', BRICK), LAMP = C('#F4EFE2', PRECAST, { lit: 1.9 });
const GRANITE = C('#A07B6C', PRECAST), SOIL = C('#4F3E30', ROOF), GREEN = C('#4C6A37', ROOF), WHITE = C('#F2EFE8', PRECAST, { lit: 1.7 });
const GLASS = '#2C3841';
const doorSt = (n) => STYLE({ wall: '#7F868B', surf: PRECAST, glass: '#33414A', trim: '#A4AAAE', bay: 1.5, sh: 60, n: 1, w: 1.42, gap: 0.08, sill: 0.05, head: n, frame: 0.06, lit: 1 });
// what you see through a portal: a concrete wall with a row of ticket machines, blue screens over grey cases
const INSIDE = STYLE({ wall: '#8E877A', surf: METAL, glass: '#3A6E93', trim: '#7F868A', bay: 1.7, sh: 60, n: 1, w: 0.72, sill: 1.2, head: 1.65, sp: 1, frame: 0.1, lit: 1.6 });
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
  const h = halls(ctx, 'marta'), T = ctx.terrain;
  // The ground as it is drawn (ground.js): the 5 m grid near the campus and downtown, every 4th point of it beyond, up
  // to 4 m off the real height in the cut.
  const fine = ([x0, z0, x1, z1], m) => (x, z) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m, onCampus = fine(ctx.world.core, 150), inTown = fine(RECT, 0);
  const cell = (x, z) => (onCampus(x, z) || inTown(x, z) ? T.dx : T.dx * 4);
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

  // Paving: the ground's own triangles cut to a convex ring, `lift` m up, so it lies on every slope, and never on a street.
  const streets = [...ctx.world.roads.filter((q) => !q.tunnel && !q.bridge && onCampus(q.pts[0], q.pts[1]) && /^(primary|secondary|tertiary|residential|unclassified)/.test(q.kind)).map((q) => [q.width, ...q.pts]), ...Object.values(KERBS)];
  const part = (r, a, b, c) => {   // of convex ring r where a x + b z + c >= 0
    const o = [];
    for (let i = 0; i < r.length; i += 2) {
      const j = (i + 2) % r.length, d = a * r[i] + b * r[i + 1] + c, e = a * r[j] + b * r[j + 1] + c;
      if (d >= 0) o.push(r[i], r[i + 1]);
      if (d * e < 0) o.push(r[i] + (r[j] - r[i]) * d / (d - e), r[i + 1] + (r[j + 1] - r[i + 1]) * d / (d - e));
    }
    let A = 0;
    for (let i = 0; i < o.length; i += 2) A += o[i] * o[(i + 3) % o.length] - o[(i + 2) % o.length] * o[i + 1];
    return Math.abs(A) > 0.1 ? o : null;
  };
  function offStreets(r) {   // r less every street, in convex pieces
    let list = [r];
    for (const [w, ...p] of streets) for (let i = 0; i + 3 < p.length; i += 2) {
      if (Math.hypot(p[i] - r[0], p[i + 1] - r[1]) > 200) continue;
      const l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) || 1, u = (p[i + 2] - p[i]) / l, v = (p[i + 3] - p[i + 1]) / l, s = u * p[i] + v * p[i + 1], t = u * p[i + 1] - v * p[i], e = w / 2 + 0.35;
      list = list.flatMap((q) => {
        const out = [];
        let on = q;
        for (const [a, b, c] of [[-v, u, e - t], [v, -u, e + t], [u, v, w / 6 - s], [-u, -v, s + l + w / 6]]) {   // inside the street's rectangle
          const off = part(on, -a, -b, -c);
          if (off) out.push(off);
          if (!(on = part(on, a, b, c))) return [q];   // clear of it
        }
        return out;
      });
    }
    return list;
  }
  function pave(r, hex, lift = 0.1, clear = true) {
    if (clear) bare(r);
    for (const q of offStreets(r)) lay(q, hex, lift);
  }
  function lay(r, hex, lift) {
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
  function house(r, y0, yF, y1, st, key, doors, { d = 2.6, hd = 2.9, back = INSIDE, room = DIM, floor = room } = {}) {
    const a = [r[0], r[1]], b = [r[2], r[3]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    const p = (s, o) => [a[0] + u[0] * s - u[1] * o, a[1] + u[1] * s + u[0] * o], n = doors.length * 4;
    let q = r;
    for (const [s0, s1] of doors.slice().reverse()) q = h.notch(q, 0, s0, s1, d);
    h.prism(q, y0, y1, (i) => (i < n && i % 4 === 2 ? back : i < n && i % 4 ? room : st), yF);
    for (const [s0, s1] of doors) {
      const rec = [p(s0, 0), p(s1, 0), p(s1, d), p(s0, d)].flat(), m = (s0 + s1) / 2;
      h.use(room); h.cap(rec, yF + hd, false); h.use(floor); h.cap(rec, yF);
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

  midtown(); northAvenue(); artsCenter(); civicCenter(); peachtreeCenter(); fivePoints(); fountains(); secDistrict(); vineCity(); cut();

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
    pave(F.R(-12, 12, -0.6, 13), '#BBAE9B', 0.26);   // over the brick walks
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

  // ---------------------------------------------------------------- Civic Center: two long houses hang on either side of the West
  // Peachtree St bridge over the Connector; bands of windows look down on it, a glass vault runs along each. Along each
  // sidewalk one beam 2.4 m deep with its lower edge cut back, standing above the roof and running on past the house
  function civicCenter() {
    const LO = 19.6, TOP = 28.3;
    const road = STYLE({ wall: '#77746E', surf: PRECAST, glass: '#1F272E', trim: '#4E5458', bay: 6, sh: 4.35, n: 1, w: 6, sill: 1.35, head: 3.75, mull: 1.5, lit: 0.7 });
    const front = (head) => STYLE({ wall: '#AAA599', surf: PRECAST, glass: GLASS, trim: '#5B6064', bay: 5, sh: 60, n: 1, w: 4.6, sill: 0.45, head, mull: 1.53, frame: 0.06, lit: 0.6 });
    for (const [r, x, zs, yaw, k] of [
      [[920.2, 965.3, 920.2, 868.9, 931, 877.1, 930.1, 948, 926.3, 950.3, 926.4, 959.6], 920.2, [965.3, 957, 936, 922, 900, 868.9], -Math.PI / 2, 0],
      [[901, 856, 901, 950, 899.1, 954.5, 891, 948.7, 891, 936.3, 887.6, 933.9, 888.3, 861.1, 900.4, 853.4], 901, [856, 863, 884, 900, 912, 932, 950], Math.PI / 2, 1]]) {
      h.prism(r, LO, TOP, (i) => (i ? road : null));
      h.use(CON); h.cap(r, LO, false); h.collide(r, TOP, LO);
      // its sidewalk between the kerb, the edge of West Peachtree Street's deck, and the wall, which the aerial shows 3 m back
      const deck = (z) => ctx.collide.groundAt(k ? 906.5 : 914.5, z, 26), sgn = k ? -1 : 1, kerb = (z) => 909.5 + (969.8 - z) * 0.0153 + sgn * 6.65, za = Math.min(...zs), zb = Math.max(...zs);
      const strip = (a, b, e = 0) => (k ? [x, b, x, a, kerb(a) - e, a, kerb(b) - e, b] : [kerb(b) + e, b, kerb(a) + e, a, x, a, x, b]);
      h.tilt(strip(za, zb), LO, (px, pz) => deck(pz) + 0.15, CON, h.plain('#BDB7AA', ROOF)); h.use(CON); h.cap(strip(za, zb), LO, false);
      for (let i = 0; i < 12; i++) { const a = za + (zb - za) * i / 12, b = za + (zb - za) * (i + 1) / 12; h.collide(strip(a, b), deck((a + b) / 2) + 0.15, LO); }
      for (const [a, b] of [[za, za + 0.3], [zb - 0.3, zb]]) h.solid(strip(a, b, 0.4), LO, deck(a) + 1.15, CON, { walkable: false });
      // the street side, in lengths that follow the falling deck
      for (let i = 0; i + 1 < zs.length; i++) {
        const v0 = Math.max(deck(zs[i]), deck(zs[i + 1])) + 0.15, door = i === (k ? 3 : 2);
        h.facade([x, zs[i]], [x, zs[i + 1]], LO, TOP, door || !i ? CON : front(Math.min(3.8, TOP - v0 - 0.1)), v0);
      }
      const F0 = STOPS.find((s) => s.key === 'civic_center').doors[k], F = doorAt('civic_center', k), y = F0.y + 0.05, a = [x, F.P(-5, 0)[1]], b = [x, F.P(5, 0)[1]];
      h.plate(a, b, 1.5, 8.5, y - 0.3, y + 3.1, STEEL, 0.5); h.facade([x - sgn * 0.56, a[1] + 2 * (k ? 1 : -1)], [x - sgn * 0.56, a[1] + 8 * (k ? 1 : -1)], y, y + 2.6, INSIDE);
      hang(...[3.4, 6.6].map((q) => [x - sgn * 0.75, a[1] + q * (k ? 1 : -1)]), y + 2.35, 'civic_center');
      h.slab(a, b, 1.5, 8.5, y - 0.3, y + 3.1, 0, 0.5, STEEL);
      // the roof, and the beam: [out from its face, height], drawn along the street and closed at both ends
      const z0 = Math.min(...zs) - 4, z1 = Math.max(...zs) + 3, xf = x - sgn * 1.7, back = xf + sgn * 0.8;
      lid(k ? [888.5, 861.5, back, z0 + 3, back, z1 - 2, 899, 955.5, 890.5, 949] : [back, z1 - 2, back, z0 + 3, 931.5, 876.5, 930.5, 948.5, 926.6, 960.5], TOP, TOP + 1.2, CON);
      const prof = [[-1.7, TOP - 0.05], [-0.75, TOP - 0.05], [0, TOP + 0.6], [0, TOP + 2.35], [-0.8, TOP + 2.35], [-1.7, TOP + 1.1]], at3 = ([o, y], z) => [xf - sgn * o, y, z];
      h.use(CON);
      prof.forEach((p, i) => { const q = prof[(i + 1) % 6], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (i < 5) h.quad([at3(p, z0), at3(p, z1), at3(q, z1), at3(q, z0)], [-sgn * (q[1] - p[1]) / l, (p[0] - q[0]) / l, 0], [[z0, p[1]], [z1, p[1]], [z1, q[1]], [z0, q[1]]]); });
      for (const [z, nz] of [[z0, -1], [z1, 1]]) for (const f of [[0, 1, 2, 5], [2, 3, 4, 5]]) h.quad(f.map((i) => at3(prof[i], z)), [0, 0, nz], f.map((i) => prof[i]));
      h.collide(rect(Math.min(xf, xf + sgn * 1.7), Math.max(xf, xf + sgn * 1.7), z0, z1), TOP + 2.35, TOP);
      for (const s of k ? [z0 + 12, z1 - 22] : [z0 + 20, z1 - 16]) word(k ? [xf, z0] : [xf, z1], k ? [xf, z1] : [xf, z0], k ? s - z0 : z1 - s, TOP + 0.95, 1, CON);
      const p = k ? [902.9, 895.5] : [918.4, 938.5];
      pole(p[0], p[1], F.yaw + 1.2, 'civic_center', { g: deck(p[1]) + 0.15 });
    }
    // the vaults: the west one measured in the aerial picture, its twin placed after two photos
    const gl = C('#A9C4D2', PRECAST, { lit: 1.12 });
    for (const [x, z] of [[892.4, 868], [921.6, 873]]) {
      h.vault([[x, z], [x + 5.2, z], [x + 5.2, z + 46], [x, z + 46]], TOP + 1.2, 2.2, gl, gl, 8);
      h.use(STEEL);
      for (let i = 0; i <= 6; i++) for (let j = 0; j < 6; j++) { const p = (t) => [x - 0.1 + 5.4 * t, TOP + 1.26 + 8.8 * t * (1 - t), z + i * 46 / 6]; h.beam(p(j / 6), p((j + 1) / 6), 0.14); }
    }
  }

  // ---------------------------------------------------------------- Peachtree Center: the mouths of the long escalators. South of
  // Ellis Street two steel box canopies, white and tan, with lips along the fascia: one ribbed wall, the other side and the
  // back of glass. The two north ones are openings in building fronts
  function peachtreeCenter() {
    const dark = C('#5A5D5E', METAL), tan = C('#A08566'), white = C('#E4E3DE'), pane = panes(2.9, 0.1);
    const mouth = (k, w, deep, out, fascia, letters, { wall, pad = 6, walk } = {}) => {   // walk: [from, to, back, front] of the paving round it, as far as the road
      const F = doorAt('peachtree_center', k), p = F.P(0, 0), y = H(p[0], p[1]) + 0.12, y0 = Math.min(H(...F.P(-w, -deep)), H(...F.P(w, -deep)), y) - 1.5, Y = y + 3.05;
      pave(F.R(...(walk || [-w - 1.5, w + 1.5, -1, pad])), '#B9B4A8', walk ? 0.1 : 0.16); bare(F.R(-w - 2, w + 2, -deep - 2, 0));   // (0.16: over the brick walks)
      h.solid(F.R(-w, w, -deep, -0.2), y0, y, C('#9C988E', PRECAST, { lit: 1.35 }));
      const box = (s0, s1, d0, d1, st) => { const r = F.R(s0, s1, d0, d1); h.prism(r, y0, Y, st, y); h.collide(r, Y, y0); };
      box(w - 0.3, w, -deep, -0.2, wall || dark); box(-w, -w + (wall ? 0.3 : 0.12), -deep, -0.2, wall || pane); box(-w, w, -deep - 0.12, -deep, wall || pane);
      if (!wall) h.solid(F.R(-w - 0.3, -w - 0.02, -deep, -1.5), y0, y + 0.55, CON, { walkable: false });
      escalators(at(...F.P(0, -2), F.yaw), w - 0.35, y, deep - 2.1, 3);
      h.facade(F.P(0.35 - w, 0.06 - deep), F.P(w - 0.35, 0.06 - deep), y, Y - 0.05, ROOM);   // lit at night: the back of the shaft, and a strip over the gates
      h.use(LAMP); h.cap(F.R(0.5 - w, w - 0.5, -2.5, -2.2), Y - 0.04, false);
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
    const ne = mouth(0, 5, 8, 1, C('#8C6A58'), '#F2EFE8', { wall: C('#8C6A58'), pad: 3.9 }); pole(...ne.P(-4.6, 2.6), ne.yaw - 0.7, 'peachtree_center');
    const nw = mouth(1, 4.5, 6.4, 1, CON, INK, { wall: PLANK, pad: 5.6 }); pole(...nw.P(7, 2.6), nw.yaw + 0.7, 'peachtree_center');
    const se = mouth(2, 4.2, 13.5, 2.6, white, INK, { walk: [-16, 12, -15, 13] }); pole(...se.P(-8, 2), se.yaw + 0.7, 'peachtree_center');
    const sw = mouth(3, 3.8, 23, 2.6, tan, INK, { walk: [-13.4, 7.4, -24, 12] }); pole(...sw.P(-6.8, 1.5), sw.yaw - 0.7, 'peachtree_center');
  }

  // ---------------------------------------------------------------- Five Points as it stands in December 2026, after MARTA's photos
  // of September and October, the aerial and the lidar: the roof slabs are off the old canopy. A bare frame of beams round an
  // open drum stands on scaffolding that fills the block, only two corners of the outer ring are left; a yellow crane on the
  // Alabama Street side, a yard of scaffold parts towards Peachtree Street, black fences round it all. The one way in is on
  // Forsyth Street, under a paved terrace whose wide steps go down to the plaza behind it. Levels: street 38.8, plaza 39.7,
  // terrace 44.1. The hall behind the entrance is after photos of the concourse, its fittings are estimates.
  function fivePoints() {
    const F = doorAt('five_points', 0), P = F.P, Q = at(...P(6, -7), F.yaw), y = 39.7, yF = 38.95, top = 44.1, yel = C('#D9A31F'), tube = C('#9AA0A3'), deck = C('#8E887C', METAL);
    const paver = h.plain('#B08D7B', ROOF), red = h.plain('#8A5A46', ROOF), orange = C('#E0662A');
    bare([466, 2268, 487, 2243, 512, 2250, 536, 2264, 557, 2282, 592, 2314, 589, 2322, 565, 2356, 549, 2355, 483, 2312, 477, 2298, 466, 2286]); bare(F.R(-9, 14, -3, 5.5));
    // the entrance: a hall 12.8 m wide and 11 m deep, open to the street between two columns
    const f = house(F.R(-10.9, 17, -15, -1.2), 36, yF, top, PLANK, null, [[4.5, 17.3]], { d: 11, hd: 3.4, room: ROOM, floor: C('#7A5743', BRICK, { lit: 1.35 }), back: C('#BF5B30', BRICK, { lit: 1.6 }) }), p = f.p, box = (s0, s1, o0, o1) => [p(s0, o0), p(s1, o0), p(s1, o1), p(s0, o1)].flat();   // o: in from the front
    for (const [s0, s1, y0, y1, o] of [[4, 4.5, yF - 1, yF + 3.4, 0.4], [17.3, 17.8, yF - 1, yF + 3.4, 0.4], [4, 17.8, yF + 3.4, yF + 3.6, 0.55]]) h.collide(h.slab(f.a, f.b, s0, s1, y0, y1, 0, o, STEEL), y1, y0);
    for (const s of [8.5, 13.3]) post(...p(s, 0.35), 0.5, yF + 3.4, CON, yF - 0.5);
    h.use(LAMP); for (const o of [1.2, 3.4, 7.8, 9.6]) h.cap(box(5.2, 16.6, o - 0.16, o + 0.16), yF + 3.35, false);
    for (let i = 0; i < 7; i++) { const c = 5.8 + i * 1.7, r = box(c - 0.16, c + 0.16, 4.3, 5.9); h.solid(r, yF, yF + 1, STEEL, { walkable: false }); h.use(C('#46B978', PRECAST, { lit: 1.9 })); h.cap(inset(r, 0.07), yF + 1.03); }   // fare gates
    escalators(at(...p(10.9, 7), F.yaw), 2.8, yF, 3.8, 3);
    for (const s of [8, 13.7]) h.solid(box(s, s + 0.1, 6.9, 10.8), yF, yF + 1.1, STEEL, { walkable: false });
    for (const s of [5.6, 6.8, 15, 16.2]) { h.solid(box(s - 0.45, s + 0.45, 10.3, 11), yF, yF + 1.9, STEEL, { walkable: false }); h.facade(p(s - 0.28, 10.28), p(s + 0.28, 10.28), yF + 1.1, yF + 1.6, C('#3A86B8', PRECAST, { lit: 1.9 })); }   // ticket machines
    h.slab(p(0, 4.2), p(27.9, 4.2), 8.2, 13.6, yF + 2.55, yF + 3.1, 0, 0.12, GLOW); h.sign('To all trains', p(8.2, 4.1), p(13.6, 4.1), null, yF + 2.72, 0.26, GLOW);
    // its name over it, on a lit band; a sign that sticks out over the sidewalk, read along the street; what is open and closed
    const INFO = C('#F2EFE8', PRECAST, { lit: 1.6 });
    h.slab(f.a, f.b, 2.2, 19.6, yF + 3.65, yF + 5, 0, 0.3, GLOW); h.plate(f.a, f.b, 15.1, 19.6, yF + 3.65, yF + 5, WHITE, 0.33);
    h.sign('MARTA', p(15.1, -0.35), p(19.6, -0.35), null, yF + 3.98, 0.72, WHITE, INK); h.sign('Five Points Station', p(2.2, -0.35), p(15.1, -0.35), null, yF + 3.98, 0.72, GLOW);
    for (const s of [1, 24.4]) {
      h.slab(f.a, f.b, s, s + 0.2, yF + 3.25, yF + 4.15, 0, 2.5, GLOW);
      for (const [e, o0, o1] of [[s, -0.05, -2.5], [s + 0.2, -2.5, -0.05]]) word(p(e, o0), p(e, o1), null, yF + 3.48, 0.48, GLOW, '#F2EFE8');
    }
    for (const [s, head, hex, rows] of [[0.2, 'Buses', '#C8502D', ['Buses board here', 'on Forsyth Street:', 'A 3 10 20 21 22 42']], [18.1, 'Station entrance', '#2B6CA3', ['Red, Gold, Blue, Green', 'Only this one is open.', 'Alabama, Broad and', 'Peachtree are closed']]]) {
      const e = [p(s, -0.06), p(s + 3.6, -0.06)], st = C(hex, PRECAST, { lit: 1.5 });
      h.facade(...e, yF + 2.6, yF + 3.1, st); h.sign(head, ...e, null, yF + 2.75, 0.22, st);
      h.facade(...e, yF + 0.9, yF + 2.45, INFO); rows.forEach((t, i) => h.sign(t, ...e, null, yF + 2.12 - i * 0.35, 0.19, INFO, INK));
    }
    pole(...P(16.2, 3.2), F.yaw + 0.5, 'five_points', { g: 38.85 }); pole(464.2, 2286.6, F.yaw - 0.9, 'five_points');   // at the door, and at the corner of Alabama Street
    // the terrace on it: parapet with the orange barrier of the works, steps to the plaza, a brick ramp on either side
    h.use(paver); h.cap(F.R(-10.6, 16.7, -15, -1.5), top);
    for (const r of [F.R(-10.9, 17, -1.55, -1.2), F.R(-10.9, -10.55, -15, -1.55), F.R(16.65, 17, -15, -1.55)]) h.solid(r, top - 0.1, top + 0.5, CON);
    rail(P(-10.7, -1.4), P(16.8, -1.4), top + 0.5, top + 0.5, orange, 0.9);
    for (let i = 0; i < 9; i++) h.solid(F.R(-7, 13.5, -15.85 - i * 0.85, -15 - i * 0.85), y - 1, top - 0.45 - i * 0.44, C(i % 2 ? '#9F9B92' : '#AAA69C'));
    for (const [s0, s1] of [[-10.9, -7], [13.5, 17]]) { const r = F.R(s0, s1, -30, -15), up = (a, b) => y + 0.1 + (top - y - 0.1) * (1 + (F.D(a, b) + 15) / 15); h.tilt(r, y - 1, up, CON, red); h.collide(r, top, y - 1, { walkable: false }); }
    // beside it, round to Alabama Street: the raised bed behind its wall
    const bed = [470.2, 2268.6, 483.5, 2277.4, 491.5, 2283, 489.5, 2291.5, 484, 2301.5, 478, 2297, 474, 2296, 477, 2292, 467, 2285, 471, 2280, 468, 2278, 471, 2274];
    h.solid(bed, 35, 44, CON, { walkable: false }); h.use(h.plain('#8C7B62', ROOF)); h.cap(inset(bed, 0.35), 44.04);
    for (const [x, z, r] of [[474.5, 2276.5, 1.2], [480, 2281, 1.5], [474, 2285, 1.1], [484, 2288, 1.3], [481, 2296, 1.2]]) blob(x, z, r, 1.2, 44.04);
    // the terraces towards Alabama Street, planters and the steps between them
    const A = at(488, 2305, Math.atan2(-0.552, -0.834));   // s runs against the street there, d out to it
    h.solid(A.R(-72, 0, -5, 1), 36, y + 0.02, CON); h.solid(A.R(-60, -5, 1, 7.4), 35, 38.78, CON);
    for (const s of [-14, -26, -46, -58]) { const r = A.R(s - 4, s + 4, 2, 6.4); h.solid(r, 38, 39.5, CON, { walkable: false }); h.use(SOIL); h.cap(inset(r, 0.3), 39.52); for (const q of [-2.4, 0.4, 2.6]) blob(...A.P(s + q, 4.2), 0.9, 1, 39.52); }
    for (const s of [-36, -8]) for (let i = 0; i < 3; i++) h.solid(A.R(s - 2.6, s + 2.6, 1, 2.4 - i * 0.4), 38, 39 + i * 0.22, STEEL);
    // black mesh round the site, red and white barriers at its foot; three vents and the shops' side
    const mesh = C('#26292C'), stripes = STYLE({ wall: '#E6E2DA', surf: PRECAST, glass: '#C5362B', bay: 3.6, sh: 60, n: 1, w: 1.8, sill: 0.02, head: 0.85, lit: 0 });
    const closed = (pts) => {   // [x, z, ground]: panels of 3.6 m, each on its own level
      for (let i = 0; i + 1 < pts.length; i++) {
        const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 3.6), F1 = at(a[0], a[1], Math.atan2(b[0] - a[0], a[1] - b[1]));   // d runs along it
        for (let k = 0; k < n; k++) {
          const d0 = L * k / n, d1 = L * (k + 1) / n, g = a[2] + (b[2] - a[2]) * (k + 0.5) / n;
          h.solid(F1.R(-0.04, 0.04, d0, d1), g + 0.8, g + 2.3, mesh, { collide: false });
          h.prism(F1.R(-0.24, 0.24, d0, d1), g - 0.4, g + 0.85, stripes, g); h.use(POST); h.cap(F1.R(-0.24, 0.24, d0, d1), g + 0.85); h.collide(F1.R(-0.24, 0.24, d0, d1), g + 2.3, g - 0.4, { walkable: false });
        }
      }
    };
    closed([[479.5, 2300.5, 38.3], [484, 2311.5, 37.7], [510, 2328.5, 37.9], [530, 2342, 37.3], [549, 2354.5, 36.2], [563.5, 2356, 35.3]]);
    closed([[551.5, 2242, 38.3], [574.8, 2255.4, 38.2]]);
    closed([[561, 2286, 39.5], [590, 2307.5, 39.4], [607, 2319, 38.5], [608.5, 2327, 37.8]]);
    // where the other ways in were: to Forsyth Street, and by which street (arrow: 1 to the right of who reads it; s runs to the left)
    for (const [x, z, yaw, arrow, by] of [[608.9, 2323.2, 1.4, -1, 'by Alabama St'], [566, 2249.2, 0.53, 1, 'by Marietta St'], [541.2, 2349.4, -2.556, -1, 'by Alabama St']]) {
      const B = at(x, z, yaw), g = Math.min(H(...B.P(-2.6, 0.5)), H(...B.P(2.6, 0.5))), a = B.P(-2.9, 0.62), b = B.P(2.9, 0.62), q = (s, yy) => { const p = B.P(-s * arrow, 0.66); return [p[0], g + yy, p[1]]; };
      for (const s of [-2.5, 2.5]) post(...B.P(s, 0.5), 0.2, g + 4.4, STEEL);
      h.slab(a, b, 0, 5.8, g + 2.45, g + 4.5, -0.24, 0, GLOW); h.plate(a, b, 0, 5.8, g + 3.85, g + 4.5, WHITE, 0.02);
      h.sign('MARTA Five Points', B.P(-2.9, 0.65), B.P(2.9, 0.65), null, g + 4.0, 0.36, WHITE, INK);
      const t = [B.P(arrow < 0 ? -2.8 : -1.2, 0.64), B.P(arrow < 0 ? 1.2 : 2.8, 0.64)];
      h.sign('Entrance on Forsyth St', ...t, null, g + 3.3, 0.27, GLOW); h.sign(by, ...t, null, g + 2.75, 0.27, GLOW);
      h.use(WHITE); for (const [u, v] of [[[1.45, 3.15], [2.5, 3.15]], [[2.5, 3.15], [2.05, 3.6]], [[2.5, 3.15], [2.05, 2.7]]]) h.beam(q(...u), q(...v), 0.12);
    }
    for (const [x, z] of [[593.8, 2323.5], [598.3, 2326.6], [602.8, 2329.7]]) { const c = circle(x, z, 2.1, 12); h.solid(c, 33, 37.6, CON, { walkable: false }); h.use(BLK); h.cap(inset(c, 0.3), 37.62); }
    // at the end of the cut the track and Lower Wall Street go on under the plaza: a mouth for each, 7 m deep in the dark
    for (const [x, z, yaw, w, l, r0] of [[545.4, 2247.9, -0.977, 3.6, 4.6, 9.4], [540.6, 2256.6, -1.206, 2.8, 11, 5.4]]) {
      const M = at(x, z, yaw), g = 30.4;
      for (const [s0, s1] of [[-l, -w], [w, r0]]) h.solid(M.R(s0, s1, -7, 0.35), 29, 37.6, CON);
      h.solid(M.R(-l, r0, -7, 0.35), g + 5, 37.6, CON); h.solid(M.R(-w - 0.4, w + 0.4, 0.35, 0.6), g + 5, g + 5.9, PALE);
      h.use(CON); h.cap(M.R(-w, w, -7, 0.35), g + 5, false);
      h.solid(M.R(-w, w, -7.4, -6.8), 29, 37.6, BLK);
      h.use(w > 3 ? C('#3A3B3E') : C('#6F675D', ROOF)); h.cap(M.R(-w, w, -7, 0.3), g + 0.12);
      if (w < 3) for (const s of [-0.72, 0.72]) h.solid(M.R(s - 0.05, s + 0.05, -7, 0.3), g, g + 0.26, STEEL, { collide: false });
    }
    const bar = (a, b, w) => h.beam([a[0], a[2], a[1]], [b[0], b[2], b[1]], w), U = (s, d, yy) => [...Q.P(s, d), yy];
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
    for (let i = 0; i < 8; i++) for (const [r, yy] of [[Q.R(-30 + i * 6.3, -26.4 + i * 6.3, -98.5, -27.5), 42.95], [Q.R(-30.5, 18.5, -98 + i * 9, -93 + i * 9), 45.75]]) { h.cap(r, yy); h.cap(r, yy - 0.06, false); }
    h.collide(Q.R(-31, 19, -99, -27), 45.75, 42.9);
    for (const [s, d] of [[-27, -32], [-27, -62], [-27, -94], [15, -32], [15, -62], [15, -94], [-6, -32], [-6, -94]]) h.solid(Q.R(s - 0.9, s + 0.9, d - 0.9, d + 0.9), y, 47, PLANK, { walkable: false });
    // what is left of the outer ring: the corner on Peachtree Street, the corner of Forsyth and Alabama
    for (const r of [Q.R(-31, -13, -99, -98.3), Q.R(-31, -30.3, -98.3, -84), Q.R(-24, -23.2, -98.3, -82), Q.R(-31, -30.3, -42, -27.7), Q.R(-31, -11, -27.7, -27), Q.R(18.3, 19, -99, -88)]) lid(r, 46.6, 48.9, CON);
    // the square: four edge beams with a timber walkway, joists, two long beams across and the drum
    for (const r of [Q.R(-21, 16, -41, -40), Q.R(-21, 16, -81, -80), Q.R(-21, -20, -80, -41), Q.R(15, 16, -80, -41)]) lid(r, 48.3, 50.2, CON);
    for (const [s0, s1, d0, d1] of [[-22.2, 17.2, -40, -38.8], [-22.2, 17.2, -82.2, -81], [-22.2, -21, -81, -40], [16, 17.2, -81, -40]]) { h.solid(Q.R(s0, s1, d0, d1), 48.3, 48.75, C('#A9794A'), { collide: false }); h.cap(Q.R(s0, s1, d0, d1), 48.3, false); }
    for (const d of [-46, -52, -70, -75.5]) lid(Q.R(-20, 15, d - 0.25, d + 0.25), 48.5, 49.3, STEEL);
    const beam = (a, b) => { const p = Q.P(...a), q = Q.P(...b), l = Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.35, n = [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; lid([p[0] + n[0], p[1] + n[1], q[0] + n[0], q[1] + n[1], q[0] - n[0], q[1] - n[1], p[0] - n[0], p[1] - n[1]], 49.3, 51, CON); };
    beam([-20.5, -43], [15.5, -71]); beam([-20.5, -55], [9, -80.5]);
    const c = Q.P(-3, -62), o = circle(...c, 7, 18), n = circle(...c, 6.6, 18);
    h.prism(o, 46.4, 51.2, CON);
    for (let i = 0; i < 36; i += 2) { const j = (i + 2) % 36, a = [n[j], n[j + 1]], b = [n[i], n[i + 1]]; h.facade(a, b, 46.4, 51.2, CON); h.use(CON); h.quad([[o[i], 51.2, o[i + 1]], [o[j], 51.2, o[j + 1]], [a[0], 51.2, a[1]], [b[0], 51.2, b[1]]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
    // the crane: lattice mast and boom
    const M = [-38, -66], lattice = (a, b, w, k) => {   // a, b: [s, d, y]; k panels
      const up = Math.abs(b[2] - a[2]) > 25, q = (t, i) => { const e = (i & 1 ? w : -w), g = (i & 2 ? w : -w), m = a.map((v, j) => v + (b[j] - v) * t); return up ? U(m[0] + e, m[1] + g, m[2]) : U(m[0], m[1] + e, m[2] + g); };
      for (let i = 0; i < 4; i++) bar(q(0, i), q(1, i), 0.2);
      for (const [i, j] of [[0, 1], [1, 3], [3, 2], [2, 0]]) for (let t = 0; t < k; t++) bar(q(t / k, t % 2 ? i : j), q((t + 1) / k, t % 2 ? j : i), 0.1);
    };
    h.solid(Q.R(M[0] - 3.5, M[0] + 3.5, M[1] - 4.5, M[1] + 3), y, y + 1.1, BLK); h.solid(Q.R(M[0] - 2, M[0] + 2, M[1] - 5, M[1] + 2), y + 1.1, y + 3.4, C('#3A3C3D'));
    h.use(yel); lattice([...M, y + 1.1], [...M, y + 38], 0.9, 6); lattice([M[0] + 4, M[1], y + 37], [M[0] - 22, M[1], y + 43], 0.7, 4);
    h.solid(Q.R(M[0] + 1, M[0] + 6, M[1] - 1.2, M[1] + 1.2), y + 35.4, y + 37.4, C('#4A4C4D'), { collide: false });
    // the yard
    for (let i = 0; i < 22; i++) { const s = -26 + (i % 11) * 3.6, d = -113 - (i > 10 ? 6.5 : 0) - (i * 7 % 5) * 0.7, a = 1 + (i * 5 % 4) * 0.28; h.solid(F.R(s, s + 2.7, d - a, d + a), y - 0.3, y + 0.5 + (i * 3 % 4) * 0.28, [deck, tube, C('#7C7468'), C('#B98B55')][i % 4]); }
    for (const [s, d] of [[19.5, -32], [19.5, -40]]) h.solid(F.R(s - 1.3, s + 1.3, d - 3, d + 3), y - 0.2, y + 2.4, [WHITE, yel][d < -35 ? 1 : 0]);
    h.solid([468.4, 2302.2, 474.4, 2298, 477.4, 2301.4, 471.4, 2305.6], 40.4, 40.75, C('#E9E7E0')); for (const [x, z] of [[469.6, 2302.4], [474.2, 2299.2], [476, 2301.2], [471.4, 2304.4]]) post(x, z, 0.14, 40.4, STEEL, 36.8);   // the shelter on Alabama Street
  }

  // ---------------------------------------------------------------- the basins of Peachtree Fountains Plaza and the sunken court of
  // Underground Atlanta beside it: levels from the lidar, outlines from OSM and the aerial of 2024 (w800872818, -19, -20). Water
  // with a level surface inside rims of concrete; between the two in the court the raised lawn. The ground round them is in the region's data
  function fountains() {
    const WATER = C('#4F879C'), TURF = h.plain('#6B9A45', ROOF), solid = (ring, y0, y, st) => h.solid(ccw(ring), y0, y, st), basin = (ring, y0, y) => { solid(ring, y0, y, CON); h.use(WATER); h.cap(ring, y + 0.02); };
    // the long one: s runs down it from (634.3, 2359.5), o across it to the north-east
    const L = at(634.3, 2359.5, Math.atan2(0.747, 0.665)), q = (s0, s1, o0, o1) => L.R(s0, s1, o0, o1);
    basin(q(1.5, 54, 0.4, 2.8), 34, 35.85);
    solid(q(0, 55.9, 0, 0.4), 34, 36.05, CON); solid(q(1.5, 53, 2.8, 4), 34, 37.9, PLANK);
    h.tilt(q(1.5, 54, 4, 7.5), 34, (x, z) => 37.95 - 0.019 * ((x - 634.3) * 0.665 + (z - 2359.5) * 0.747), CON, C('#C8B68C', ROOF)); h.collide(q(1.5, 54, 4, 7.5), 37.4, 34);
    solid([634.3, 2359.5, 638.6, 2352.9, 644.8, 2356.9, 643.4, 2359, 635.4, 2360.8], 34, 37.97, CON); solid([...L.P(53, 0), ...L.P(53, 7.6), 676, 2394.8, 671.5, 2401.3], 34, 36.95, CON);
    // in the court: the wall of the terrace with its coping, the pool at its foot, the lawn, the lower pool
    solid([630, 2373.4, 637.4, 2378.2, 635.6, 2381.4, 665, 2405.4, 662.7, 2408.9, 656.7, 2404, 627.2, 2379.4, 626.2, 2378.9], 29, 36, CON);
    basin([629.3, 2381.4, 656.5, 2404, 654.8, 2406.1, 627.3, 2383.4], 29, 31.75);
    solid([627, 2379.5, 629.3, 2381.4, 627.1, 2383.4, 624.5, 2381.3], 29, 33, CON);
    solid([624.5, 2381.3, 654.7, 2406.2, 655.4, 2408.6, 646, 2411, 645.3, 2409.3, 647.3, 2406.3, 626.6, 2393, 628.8, 2389.6, 626.1, 2387.8], 29, 32.2, CON);
    h.use(TURF); h.cap([630.6, 2388.2, 650.9, 2403.9, 648, 2405.6, 628.5, 2392.8], 32.22);
    solid([626.6, 2393, 647.3, 2406.3, 647.6, 2405.9, 626.9, 2392.6], 29, 32.6, CON);
    h.use(WATER); h.cap([626.1, 2387.8, 628.8, 2389.6, 626.6, 2393, 647.3, 2406.3, 645.3, 2409.3, 621.9, 2394.3], 30.14);
    solid([621.9, 2394.3, 645.3, 2409.3, 645.6, 2408.9, 622.2, 2393.9], 29, 30.5, CON);
    h.tilt(ccw([626.1, 2387.8, 621.9, 2394.3, 622.3, 2394.5, 626.5, 2388]), 29, (x, z) => 32.3 - (z - 2387.8) * 0.27, CON, CON);
    h.facade([602.6, 2394.9], [641.4, 2420.8], 30, 33.7, panes(3, 0.4));   // the shops of Lower Alabama Street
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
    h.solid(E.R(-wd, wd, -deep, -deep + 2.6), y - 1, y + 2.6, ROOM);
    for (const d of [0.35, -deep - 0.35]) { const g = [E.P(-3.1, d), E.P(3.1, d)]; if (d < 0) g.reverse(); h.slab(...g, 0, 6.2, U - 0.75, U + 0.15, -0.1, 0.1, GLOW); const n = d < 0 ? -0.13 : 0.13; h.sign('SEC District Station', E.P(d < 0 ? 3.1 : -3.1, d + n), E.P(d < 0 ? -3.1 : 3.1, d + n), null, U - 0.54, 0.42, GLOW); }   // over the gates, both ways
    h.use(LAMP); for (const s of [-2.2, 0, 2.2]) h.cap(E.R(s - 0.12, s + 0.12, -9, 1.5), U + 0.02, false);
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
    const lamp = C('#A5A299', PRECAST, { lit: 1.45 }), drum = (s, d, r, st = CON) => { const c = F.P(s, d); h.solid(circle(...c, r, r > 1 ? 16 : 8), H(...c) - 1, U, st, { walkable: false }); };
    for (const q of [[-4.6, 4.2], [-10, -7.4]]) drum(...q, 1.75, lamp);
    for (const [s, d] of [[2.8, 5.8], [-16.3, 5.8], [-11, 5.8], [-16.3, -7.3], [2.8, -7.3]]) drum(s, d, 0.38);
    word(F.P(-6, 5.97), F.P(-3.2, 5.97), null, y + 2.5, 0.36, lamp); word(F.P(-8.6, -9.17), F.P(-11.4, -9.17), null, y + 2.5, 0.36, lamp);
    for (const [a, b] of [[F.P(-11.5, 7.45), F.P(-2.5, 7.45)], [F.P(-2, -8.95), F.P(-11, -8.95)]]) { h.slab(a, b, 0, 9, U - 0.15, U + 0.75, -0.1, 0.1, GLOW); const n = [(b[1] - a[1]) / 9 * 0.13, (a[0] - b[0]) / 9 * 0.13]; h.sign('SEC District Station', [a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], null, U + 0.06, 0.5, GLOW); }
    pole(...F.P(-12.8, 9), F.yaw - 0.15, 'sec_district');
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
    for (const [s, d] of [[-13.6, 1.4], [-7.4, 3.9], [4.8, 3.9], [9.6, 3.9], [14.2, 3.9]]) post(...F.P(s, d), 0.26, 28.1, PALE);
    h.use(PALE); for (const s of [-11, -7.4, -3.8, -0.2, 3.4, 7]) { const a = F.P(s, 4.4), b = F.P(s, -0.5); h.beam([a[0], 27.98, a[1]], [b[0], 27.98, b[1]], 0.24); }
    word(F.P(-14.5, 4.6), F.P(15, 4.6), 5, 28.24, 0.5, PALE);
    pave(F.R(-24, 22, -5, 9), '#C9C6BD', 0.1); bare(F.R(-18, 18, -6, 30));
    for (const [s, d, r] of [[-15.5, -3.4, 2], [17.4, -2.2, 2]]) { const [x, z] = F.P(s, d); blob(x, z, 1.3, 1.1, tub(x, z, r, 0.5, BRK)); }
    h.prism(rect(-636, -597, 1988.4, 2010.8), 22, 29.5, rib, 25.3); h.collide(rect(-636, -597, 1988.4, 2010.8), 29.5, 22);
    lid(rect(-638.4, -595, 1986, 2013.2), 29.5, 30.9, RED);
    for (const x of [-620, -607]) h.solid(rect(x - 2, x + 2, 1996.5, 2002.5), 30.9, 31.6, C('#A9C0CC'));
    const e = house(G.R(-4.8, 4.8, -9.5, -0.6), 22, yE, 28.9, BRK, 'vine_city', [[2, 7.6]], { d: 1.7, hd: 2.7 });
    lid(G.R(-6, 6, -9.5, 3), 28.9, 29.6, PALE); word(G.P(-6, 3), G.P(6, 3), null, 29, 0.48, PALE);
    for (const s of [-5.2, 5.2]) post(...G.P(s, 2.4), 0.26, 28.9, PALE);
    pave(G.R(-6, 6, -3.3, 6), '#B4AA9B', 0.1);
    for (const x of [-628, -606]) blob(x, 1983, 1.1, 1, tub(x, 1983, 1.8, 0.5, BRK));
    bare(rect(-640, -580, 1980, 2018));
    pole(...F.P(-16, 1.9), F.yaw + 0.6, 'vine_city', { old: true }); pole(...G.P(-8, 3), G.yaw - 0.6, 'vine_city', { old: true });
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
      if (best) ctx.markers.set('marta:stop', { x: best.x, z: best.z, y: best.y, label: `MARTA · ${STOPS.find((s) => s.key === best.stop).name}`, color: '#009E73', kind: 'pin', range: best.stop === 'five_points' ? 260 : 120 });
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
