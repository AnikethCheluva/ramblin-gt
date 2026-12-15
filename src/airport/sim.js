// The simulated day at Hartsfield-Jackson, a pure function of the time (ms, Date.now()) and of the day it is in (the seed), so
// every page at the airport sees the same planes without a word over the network. No three.js.
// P: assets/airport/paths.json.gz (tools/airport_paths.py). poses(t, out) fills `out` with reused objects and returns how many:
//   { id, cls, x, y, z, yaw, pitch, roll, gear, air, v, pow, tug, frt, stand, since, until }
// y: the game's height while air, else 0 (the caller puts it on its ground). yaw: the compass heading of the nose (AGENTS.md: 0
// north, pi/2 east, facing (sin yaw, -cos yaw)); pitch: nose up; roll: right wing down; v: m/s over the ground; pow: 0..1, take-off
// (or reverse) thrust; tug: a tug at the nose (the push back); frt: a freighter (the cargo stands: no cabin windows); stand: the
// stand's number while parked, else -1, and then since (s since it parked) and until (s to its push back).
// The day runs from 09:00 UTC (04:00 or 05:00 in Atlanta, the quietest hour): it starts with 85 % of the stands holding a parked
// airliner, and then movements at RATE[the Atlanta hour], about 2,100 a day, 15 an hour at night and 100-140 by day. The flow (landing and
// taking off towards the west, or the east) is drawn for the day: west on about 70 % of days, and on about a third of them it
// turns once in the afternoon. Arrivals use the outer runways, departures the inner ones (8R/26L, 9L/27R). An arrival parks at an
// empty stand and stays there until a departure takes it away (the same id all the way, so nothing pops); more departures in the
// morning and more arrivals in the evening keep the parked share near 70 % by day and 85 % at night. Movements are made in order
// from the day's start, each one later (up to 3 min; an arrival may instead hold short of a runway it crosses) until no
// other mover is within reach of it on the ground and none lands or takes off on a runway where it is ahead; one that still meets
// traffic is left out. Departures queue (70 m apart) at the holding point and line up while the one ahead rolls. Every track lies within its day: the first
// 25 minutes have only arrivals (a push would start in the day before) and the last 20 only departures (a taxi in would end
// in the next), so none is under way at the turn of the day, when the parked fleet is dealt anew (the one moment planes change
// in place), and the night never stops.
// On the ground they move as airliners do: pushed straight back by a tug with the tail swung onto the taxilane; every corner is a
// turn of up to 35 m radius (up to 105 m for a gentle bend) at no more than 1 m/s2 sideways or 11.5 degrees a second; 10 m/s on
// the straights, 5 m/s near the stand and 2 m/s for the last 30 m in; speeding up at 0.5 m/s2 and braking at 0.8, never at once;
// a departure lines up from its holding point along the taxiways to the centre line.
export const LEN = [38.0, 46.0, 62.0, 36.2];   // m, airliners.js builds the classes to these lengths
export const MIX = [0.50, 0.28, 0.07, 0.15];   // narrow, long narrow, wide, regional
export const GLIDE = (3 * Math.PI) / 180;
const SIZE = [1, 2, 3, 0];   // the classes by size: regional, narrow, long narrow, wide
const DAY = 86400, START = 9 * 3600, PRE = 1500, STAY = 3600, STEP = 2;   // s: the day's start (UTC), the longest taxi out, the shortest turnaround, separation samples
const KT = 0.514444, CROSS = 3000, DEG = Math.PI / 180;   // CROSS: m of taxiway a runway crossing costs
// By class: approach speed, take-off acceleration (m/s2), rotation speed (m/s), climb angle. Rolls of 1.3 to 2.5 km.
const VREF = [140, 145, 150, 135].map((k) => k * KT), ACC = [1.7, 1.6, 1.4, 1.9], VR = [76, 80, 84, 70], CLIMB = [8, 7, 6, 9].map((d) => d * DEG);
// rad, the nose up: on the runway at most ROT (lift-off, short of each model's tail strike at 6.5-9 degrees, as it turns about
// its middle on the ground; test/airport_sim.test.js), and PITCH in the climb, reached 6 s after lift-off
export const ROT = [0.14, 0.13, 0.125, 0.1];
const PITCH = 0.27;
// On the ground, m/s: straights, near the stand (the first and last 150 m), the last 30 m in, the push; m: turns; m/s2: speeding
// up and braking
const FAST = 10, LANE = 5, SLOW = 2, PUSH = 1.2, RAD = 35, SP = 70, UP = 0.5, DOWN = 0.8;   // SP: m between places in a queue
// ponytail: a hand curve of movements an hour by the Atlanta hour (about 2,150 a day; 796,224 in 2024 is 2,180), not a timetable
const RATE = [16, 15, 15, 15, 15, 45, 100, 140, 140, 140, 140, 140, 140, 140, 140, 140, 140, 140, 140, 140, 140, 140, 80, 35];

const HOUR = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' });
export const atlHour = (ms) => +HOUR.format(ms) % 24;
// The parked share the day steers towards: 85 % from 22:00 to 06:00 in Atlanta, 70 % from 08:00 to 20:00, and ramps between.
export function share(ms) {
  const h = atlHour(ms) + ((ms / 3600e3) % 1);
  return h < 6 || h >= 22 ? 0.85 : h < 8 ? 0.85 - 0.075 * (h - 6) : h < 20 ? 0.70 : 0.70 + 0.075 * (h - 20);
}
export const dayOf = (ms) => Math.floor((ms / 1000 - START) / DAY);
// Small integer hashes and a seeded stream (mulberry32): same numbers on every page.
export const hash = (n) => { n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (u, mix) => { let c = 0; while (c < mix.length - 1 && u >= mix[c]) u -= mix[c++]; return c; };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const head = (ax, az, bx, bz) => Math.atan2(bx - ax, -(bz - az));
// West flow at t (s) on day d (begin: its first second)? Drawn for the day, with at most one change, between 13:00 and 18:00.
export function westAt(d, begin, t) {
  const turn = hash(d * 37 + 11) < 0.35 ? begin + (9 + 5 * hash(d * 41 + 3)) * 3600 : Infinity;
  return (hash(d * 31 + 7) >= 0.3) !== (t >= turn);
}

// A ground path through the points [x, z]: back-and-forths dropped, every corner rounded into an arc of at most `rad` m (a gentle
// bend up to 3 rad, keeping within 3 m of the corner; less where the legs are short) -> [[x, z, heading of the way there, radius
// of the arc that ends there or 0], ...]
export function round(pts, rad = RAD) {
  const p = [];
  for (const q of pts) {
    if (p.length && Math.hypot(q[0] - p.at(-1)[0], q[1] - p.at(-1)[1]) < 0.5) continue;
    // there and back, or nearly: the corner is dropped
    while (p.length > 1 && Math.abs(wrap(head(p.at(-1)[0], p.at(-1)[1], q[0], q[1]) - head(p.at(-2)[0], p.at(-2)[1], p.at(-1)[0], p.at(-1)[1]))) > 2.6) p.pop();
    if (!p.length || Math.hypot(q[0] - p.at(-1)[0], q[1] - p.at(-1)[1]) >= 0.5) p.push(q);
  }
  const out = [[p[0][0], p[0][1], p.length > 1 ? head(p[0][0], p[0][1], p[1][0], p[1][1]) : 0, 0]];
  for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1], [bx, bz] = p[i], h1 = head(ax, az, bx, bz), c = p[i + 1];
    const turn = c ? wrap(head(bx, bz, c[0], c[1]) - h1) : 0;
    if (Math.abs(turn) < 0.05) { out.push([bx, bz, h1, 0]); continue; }
    const t = Math.tan(Math.abs(turn) / 2), r = Math.min(Math.max(rad, Math.min(3 * rad, 3 / (1 / Math.cos(turn / 2) - 1))), Math.min(Math.hypot(bx - ax, bz - az), Math.hypot(c[0] - bx, c[1] - bz)) / 2 / t), tl = r * t;
    const sg = Math.sign(turn), x0 = bx - Math.sin(h1) * tl, z0 = bz + Math.cos(h1) * tl;
    const cx = x0 + sg * Math.cos(h1) * r, cz = z0 + sg * Math.sin(h1) * r;   // the centre: to the right of the way for a right turn
    out.push([x0, z0, h1, 0]);
    for (let k = 1, n = Math.ceil(Math.abs(turn) / (10 * DEG)); k <= n; k++) {
      const h = h1 + (turn * k) / n;
      out.push([cx - sg * Math.cos(h) * r, cz - sg * Math.sin(h) * r, h, r]);
    }
  }
  return out;
}
const len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
// Into each point of a rounded path its 5th entry, the most speed on the way there (m/s): FAST, less in a turn (1 m/s2 sideways,
// 11.5 degrees a second), and no more than cap(m done before it, m to go after it). -> path
export function capped(path, cap) {
  let all = 0;
  for (let i = 1; i < path.length; i++) all += len(path[i - 1], path[i]);
  for (let i = 1, d = 0; i < path.length; i++) {
    const l = len(path[i - 1], path[i]), r = path[i][3];
    path[i][4] = Math.min(r ? Math.min(FAST, Math.sqrt(r), r * 0.2) : FAST, cap(d, all - d - l));
    d += l;
  }
  return path;
}
// Along a capped path from v0 (m/s) to standing, speeding up at UP and braking at DOWN -> [[point, share of the way there from the one
// before, s from the start], ...]: at the end of every leg, and about every 0.5 s while the speed changes.
export function drive(path, v0 = 0) {
  const n = path.length, v = [v0], L = [0];
  for (let i = 1; i < n; i++) { v.push(i + 1 < n ? Math.min(path[i][4], path[i + 1][4]) : 0); L.push(len(path[i - 1], path[i])); }
  for (let i = 1; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * UP * L[i]));
  for (let i = n - 1; i > 0; i--) v[i - 1] = Math.min(v[i - 1], Math.sqrt(v[i] ** 2 + 2 * DOWN * L[i]));
  const out = [];
  let t = 0;
  for (let i = 1; i < n; i++) {
    const l = L[i], c = Math.max(path[i][4], v[i - 1]), u = v[i - 1], w = v[i], brake = l - (c * c - w * w) / (2 * DOWN);
    const f = (s) => Math.min(c, Math.sqrt(u * u + 2 * UP * s), Math.sqrt(w * w + 2 * DOWN * Math.max(0, l - s)));
    for (let s = 0; s < l;) {
      const a = f(s), s1 = Math.min(l, a >= c - 1e-6 && brake > s + 1 ? brake : s + Math.max(0.15, 0.5 * a));   // (a cruise in one; else about every 0.5 s)
      t += (2 * (s1 - s)) / Math.max(a + f(s1), 1e-3); s = s1;
      out.push([i, l > 0 ? s / l : 1, t]);
    }
  }
  return out;
}
const ends = (path, v0) => drive(path, v0).at(-1)?.[2] || 0;   // s along it all

export function createSim(P) {
  const N = P.nodes, nx = (i) => N[2 * i], nz = (i) => N[2 * i + 1], nodes = N.length / 2;
  const adj = Array.from({ length: nodes }, () => []), onRw = new Uint8Array(nodes);
  for (let k = 0; k < P.edges.length; k += 3) {
    const a = P.edges[k], b = P.edges[k + 1], w = Math.hypot(nx(a) - nx(b), nz(a) - nz(b)) * (P.edges[k + 2] ? 6 : 1);   // keep off runways
    adj[a].push(b, w); adj[b].push(a, w);
    if (P.edges[k + 2]) onRw[a] = onRw[b] = 1;
  }
  // (cargo: the North Cargo Ramp, x -2130..-1321 north of 8L/26R, and all south of 9R/27L; not Ramps 19 and 20 west of it,
  // the hangars and the FBO)
  const stands = P.stands.map(([x, z, yaw, room, node, fx, fz, fit], k) => ({ k, x, z, yaw, room, node, fx, fz, fit, cargo: (z < P.rw[0].a[1] && x > -2130 && x < -1321) || z > P.rw[3].a[1] }));
  const fits = (s, c) => ((s.fit >> c) & 1) === 1;   // (the bake: wings clear of the neighbours, tail of the taxilane, all of buildings)
  for (const s of stands) s.big = Math.max(...[0, 1, 2, 3].filter((c) => fits(s, c)).map((c) => SIZE[c]));   // the biggest class it takes
  const runways = P.rw.map((r) => { const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]); return { ...r, len, ux: (r.b[0] - r.a[0]) / len, uz: (r.b[1] - r.a[1]) / len }; });

  // Shortest paths from one node to every other (Dijkstra with a binary heap) -> prev (and prev.dist). A runway crossing costs CROSS more, so the
  // taxi goes round the runway ends where it can. Few sources are used (holding points, runway exits), so the trees are kept.
  const trees = new Map();
  function tree(from) {
    let prev = trees.get(from);
    if (prev) return prev;
    const dist = new Float64Array(nodes).fill(Infinity), heap = [[0, from]];
    prev = new Int32Array(nodes).fill(-1);
    dist[from] = 0;
    while (heap.length) {
      const [d, a] = heap[0], last = heap.pop();
      if (heap.length) { heap[0] = last; for (let i = 0; ;) { let m = i; const l = 2 * i + 1, r = l + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } }
      if (d > dist[a]) continue;
      for (let j = 0, L = adj[a]; j < L.length; j += 2) {
        const b = L[j], nd = d + L[j + 1] + (onRw[b] ? CROSS : 0);
        if (nd >= dist[b]) continue;
        dist[b] = nd; prev[b] = a; heap.push([nd, b]);
        for (let i = heap.length - 1; i > 0;) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; }
      }
    }
    prev.dist = dist;   // (by the taxiways, with the crossings' cost)
    trees.set(from, prev);
    if (trees.size > 24) trees.delete(trees.keys().next().value);
    return prev;
  }
  // -> [from, ..., to]; [from] when there is no way
  function route(from, to) {
    const prev = tree(from), out = [];
    for (let a = to; a >= 0 && out.length <= nodes; a = a === from ? -1 : prev[a]) out.push(a);
    return out[out.length - 1] === from ? out.reverse() : [from];
  }

  // A runway seen from where a movement starts on it: d metres along it from its start end, its heading, its height.
  function frame(R, west) {
    const dir = west ? -1 : 1, ux = R.ux * dir, uz = R.uz * dir, start = west ? R.b : R.a, end = west ? R.a : R.b;
    const along = (x, z) => (x - start[0]) * ux + (z - start[1]) * uz;
    return {
      ux, uz, start, along, ryaw: Math.atan2(ux, -uz), thr: west ? R.thr[1] : R.thr[0],
      at: (d) => [start[0] + ux * d, start[1] + uz * d],
      yAt: (d) => start[2] + (end[2] - start[2]) * (Math.min(Math.max(d, 0), R.len) / R.len),
      side: (x, z) => Math.abs(-(x - start[0]) * uz + (z - start[1]) * ux),
      onIt: (x, z) => Math.abs(-(x - start[0]) * uz + (z - start[1]) * ux) < 45 && along(x, z) > -60 && along(x, z) < R.len + 60,
    };
  }
  const centre = new Map(), wayCache = new Map(), inPaths = new Map();
  const outCap = (done) => (done < 150 ? LANE : FAST), inCap = (done, left) => (left < 30 ? SLOW : left < 150 ? LANE : FAST);
  // A departure's ways, by its stand, runway, flow and class (no times): the push back (straight back, the tail swung onto the
  // taxilane so that the nose points the way out), and the taxi to the holding point within 600 m of the runway's start end (and
  // 300 m short of where the class's roll would end) that is nearest the stand (its side of the runway) and on along the taxiway
  // to the centre line. ih: the holding point's index in it;
  // seconds: pushT (from the start, with 20 s before and 15 s after the push), toHold, lineup. null when there is no way. Kept for
  // the last 64 asked (a movement tries up to 9 times; nothing in them is changed later).
  function ways(ev) {
    const wk = ((ev.stand * 8 + ev.rw) * 2 + (ev.west ? 1 : 0)) * 4 + ev.cls;
    if (!wayCache.has(wk)) { wayCache.set(wk, makeWays(ev)); if (wayCache.size > 64) wayCache.delete(wayCache.keys().next().value); }
    return wayCache.get(wk);
  }
  function makeWays(ev) {
    const R = runways[ev.rw], s = stands[ev.stand], half = LEN[ev.cls] / 2, F = frame(R, ev.west);
    const hold = P.holds.filter((h) => h[2] === ev.rw && h[3] === (ev.west ? 1 : 0) && F.along(h[0], h[1]) < Math.min(600, R.len - VR[ev.cls] ** 2 / (2 * ACC[ev.cls]) - 300)).sort((p, q) => Math.hypot(p[0] - s.fx, p[1] - s.fz) - Math.hypot(q[0] - s.fx, q[1] - s.fz))[0];
    const holdNode = hold ? hold[4] : ev.west ? R.nb : R.na, out = route(holdNode, s.node).reverse();
    const next = out.find((n) => Math.hypot(nx(n) - s.fx, nz(n) - s.fz) > 5);
    if (next === undefined || out.at(-1) !== holdNode) return null;
    const cx = s.x - Math.sin(s.yaw) * half, cz = s.z + Math.cos(s.yaw) * half, h0 = wrap(head(s.fx, s.fz, nx(next), nz(next)) - s.yaw);
    // (the way on runs straight back past the foot: the tail swings a quarter turn, or round() would drop the swing)
    const hd = s.yaw + (Math.abs(h0) > 2.5 ? Math.sign(h0) * Math.PI / 2 : h0);
    const push = round([[cx, cz], [s.fx, s.fz], [s.fx - Math.sin(hd) * 80, s.fz + Math.cos(hd) * 80]], 25);
    push.pop(); capped(push, () => PUSH);
    // on from the holding point along the taxiway to the centre line, at its node nearest by the taxiways (not straight across)
    const ck = holdNode * 16 + ev.rw * 2 + (ev.west ? 1 : 0);
    let cl = centre.get(ck);
    if (cl === undefined) {
      const dist = tree(holdNode).dist;
      cl = holdNode;
      for (let n = 0, best = Infinity; n < nodes; n++) if (onRw[n] && F.side(nx(n), nz(n)) < 3 && dist[n] < best) { best = dist[n]; cl = n; }
      centre.set(ck, cl);
    }
    const p0 = push.at(-1), dE = Math.max(0, F.along(nx(cl), nz(cl))), on = [...out, ...route(holdNode, cl).slice(1, -1)];
    const taxi = round([[p0[0], p0[1]], ...on.map((n) => [nx(n), nz(n)]), F.at(dE), F.at(dE + 400)]);
    taxi.pop(); capped(taxi, outCap);
    let ih = 0, dh = 0;
    taxi.forEach((q, i) => { if (Math.hypot(q[0] - nx(holdNode), q[1] - nz(holdNode)) < Math.hypot(taxi[ih][0] - nx(holdNode), taxi[ih][1] - nz(holdNode))) ih = i; });
    for (let i = 1; i <= ih; i++) dh += len(taxi[i - 1], taxi[i]);
    return { cx, cz, push, taxi, ih, dh, pushT: 35 + ends(push), toHold: ends(taxi.slice(0, ih + 1)), lineup: ends(taxi.slice(ih)) };
  }

  // A movement's path in time: keyframes [s, x, y, z, yaw, pitch, air, gear, back (pushed), on its runway, roll, pow]. Built when
  // first needed; null when there is no way. K.free: from then on (s) a departure holds no runway; K.roll: from then on it does.
  const tracks = new Map(), exits = new Map();
  function track(ev) {
    let K = tracks.get(ev.id);
    if (K) return K;
    K = [];
    K.rw = ev.rw; K.dir = ev.west ? -1 : 1;
    const c = ev.cls, R = runways[ev.rw], s = stands[ev.stand], F = frame(R, ev.west), { at, yAt, along, ryaw } = F;
    let T = 0;
    const key = (x, z, yaw, o = {}) => K.push([T, x, o.y || 0, z, yaw, o.pitch || 0, o.air ? 1 : 0, o.gear === false ? 0 : 1, o.back ? 1 : 0, !o.air && (o.rwy ?? F.onIt(x, z)) ? 1 : 0, o.roll || 0, o.pow || 0]);
    // along a capped path from v0 (m/s) to standing (o.back: pushed, the nose the other way); stops [{ d (m along it), until (s)
    // or wait (s), pass: on through if it would come 8 s or more after until }], in order: it brakes to stand at each
    const go = (path, o = {}, stops = [], v0 = 0) => {
      const turn = o.back ? Math.PI : 0, pts = [path[0]], at = [];
      for (let i = 1, d = 0, j = 0; i < path.length; i++) {
        const A = path[i - 1], B = path[i], l = len(A, B);
        for (; j < stops.length && stops[j].d <= d + l; j++) {
          const f = l > 0 ? Math.max(0, stops[j].d - d) / l : 1;
          pts.push([A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + wrap(B[2] - A[2]) * f, B[3], B[4]]); at.push(pts.length - 1);
        }
        pts.push(B); d += l;
      }
      for (let k = 0, b0 = 0, v = v0; k <= at.length; k++) {
        const b1 = k < at.length ? at[k] : pts.length - 1, S = stops[k], part = pts.slice(b0, b1 + 1), D = drive(part, v), t0 = T;
        if (S?.pass && t0 + (D.at(-1)?.[2] || 0) >= S.until + 8) continue;
        for (const [i, f, t] of D) {
          const A = part[i - 1], B = part[i];
          T = t0 + t; key(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + wrap(B[2] - A[2]) * f + turn, o);
        }
        if (S) { const L = K.at(-1); T = Math.max(T + (S.wait || 0), S.until ?? -Infinity); key(L[1], L[3], L[4], o); }
        b0 = b1; v = 0;
      }
    };
    if (ev.arr) {
      const vref = VREF[c], td = F.thr + 300, far = 10000, ytd = yAt(td), up = (d) => ytd + d * Math.tan(GLIDE);
      const half = LEN[c] / 2, cx = s.x - Math.sin(s.yaw) * half, cz = s.z + Math.cos(s.yaw) * half;
      T = ev.t - far / vref; key(...at(td - far), ryaw, { y: up(far), pitch: 0.05, air: 1 });
      T = ev.t - 5; key(...at(td - 5 * vref), ryaw, { y: up(5 * vref), pitch: 0.05, air: 1 });   // the flare
      T = ev.t; key(...at(td), ryaw, { y: ytd, pitch: 0.1 });
      // landing roll: 1.7 m/s2 down to 10 m/s (reversers for the first 10 s), then on to the first junction off the runway
      const a = 1.7, v1 = 10, tr = (vref - v1) / a;
      for (let k = 2; k <= tr + 1.99; k += 2) { const q = Math.min(k, tr); T = ev.t + q; const d = td + vref * q - a * q * q / 2; key(...at(d), ryaw, { y: yAt(d), pitch: k === 2 ? 0.04 : 0, pow: q <= 10 ? 0.5 : 0 }); }
      const ek = (ev.rw * 2 + (ev.west ? 1 : 0)) * 4 + c;
      let exit = exits.get(ek);
      if (exit === undefined) {
        const dStop = td + (vref * vref - v1 * v1) / (2 * a);
        let best = Infinity;
        exit = ev.west ? R.na : R.nb;
        for (let n = 0; n < nodes; n++) { const d = along(nx(n), nz(n)); if (F.side(nx(n), nz(n)) < 3 && d >= dStop + 80 && d < best && adj[n].length >= 6) { best = d; exit = n; } }
        exits.set(ek, exit);
      }
      // in to the stand; where it first comes onto another runway's strip it holds short for ev.w s (for a gap in the traffic)
      const pk = ev.stand * 64 + ek;   // (the way in is the same for every try: kept for the last 64)
      if (!inPaths.has(pk)) { inPaths.set(pk, capped(round([[K.at(-1)[1], K.at(-1)[3]], ...route(exit, s.node).map((n) => [nx(n), nz(n)]), [cx, cz]]), inCap)); if (inPaths.size > 64) inPaths.delete(inPaths.keys().next().value); }
      const path = inPaths.get(pk), stops = [];
      if (ev.w) {
        const dd = [0];
        for (let i = 1; i < path.length; i++) dd.push(dd[i - 1] + len(path[i - 1], path[i]));
        find: for (let i = 1; i < path.length; i++) {
          for (let d = dd[i - 1]; d < dd[i]; d += 5) {
            const f = (d - dd[i - 1]) / (dd[i] - dd[i - 1]), x = path[i - 1][0] + (path[i][0] - path[i - 1][0]) * f, z = path[i - 1][1] + (path[i][1] - path[i - 1][1]) * f;
            if (runways.some((_, r) => r !== ev.rw && strip(r, x, z, 70))) { stops.push({ d: Math.max(0, d - 5), wait: ev.w }); break find; }
          }
        }
      }
      go(path, {}, stops, v1);
      K.roll = -Infinity; K.lu = Infinity; K.free = Infinity;
    } else {
      // from the push at ev.p; in the queue behind the holding point (SP m a place, one place up each time a plane ahead leaves
      // the holding point: ev.q, when they do), at the holding point until the line-up, lined up on the runway until ev.t
      const W = ways(ev);
      if (!W) return null;
      T = ev.p;
      key(W.cx, W.cz, s.yaw); T += 20; key(W.cx, W.cz, s.yaw, { back: 1 });
      go(W.push, { back: 1 });
      const p0 = K.at(-1);
      T += 15; key(p0[1], p0[3], p0[4]);
      const q = ev.q || [], stops = q.map((tq, k) => ({ d: Math.max(0, W.dh - (q.length - k) * SP), until: tq, pass: 1 }));
      go(W.taxi, { rwy: false }, [...stops, { d: W.dh, until: ev.t - 12 - W.lineup }]);
      if (T > ev.t - 11) return null;
      const L = K.at(-1), dS = along(L[1], L[3]);
      T = ev.t; key(L[1], L[3], ryaw);
      // take-off roll by class, the nose up to ROT from 3 s before lift-off (PITCH 6 s after), gear up after 6 s, take-off power for 20 s; on half the
      // departures a turn of 10 to 30 degrees from 2 km past the runway's end; out to 10 km
      const a = ACC[c], vr = VR[c], tr = vr / a, vc = vr + 8, cl = CLIMB[c];
      const qs = [...Array.from({ length: Math.floor(tr / 2) }, (_, i) => 2 * i + 2).filter((q) => q < tr - 3.5), tr - 3, tr];
      for (const q of qs) { T = ev.t + q; const d = dS + a * q * q / 2; key(...at(d), ryaw, { y: yAt(d), pitch: q > tr - 3 ? ROT[c] * (1 - (tr - q) / 3) : 0, pow: 1 }); }
      const dLo = dS + vr * vr / (2 * a), y0 = yAt(dLo), t0 = ev.t + tr;
      K.roll = ev.t; K.lu = ev.t - 12 - W.lineup; K.lift = t0; K.free = t0 + 1800 / vc;
      let [px, pz] = at(dLo), h = ryaw, run = 0;
      const fly = (len, o) => { px += Math.sin(h) * len; pz -= Math.cos(h) * len; run += len; T = t0 + run / vc; key(px, pz, h, { y: y0 + run * Math.tan(cl), pitch: PITCH, air: 1, gear: false, ...o }); };
      fly(6 * vc, { pow: 1 }); fly(14 * vc, { pow: 1 });
      const u = hash(ev.stand * 977 + Math.round(ev.t)), turn = u < 0.5 ? (u < 0.25 ? -1 : 1) * (10 + 80 * (u % 0.25)) * DEG : 0;
      if (turn) {
        fly(Math.max(100, R.len + 2000 - (dLo + run)));
        const r = 1600, n = Math.ceil(Math.abs(turn) / (5 * DEG)), step = 2 * r * Math.sin(Math.abs(turn) / n / 2), h0 = h;
        for (let k = 1; k <= n; k++) { h = h0 + (turn * (k - 0.5)) / n; fly(step, { roll: k < n ? Math.sign(turn) * 0.4 : 0 }); }
        h = h0 + turn;
      }
      fly(Math.max(500, 10000 - run));
    }
    tracks.set(ev.id, K);
    if (tracks.size > 96) tracks.delete(tracks.keys().next().value);
    return K;
  }

  // The pose of a track at s seconds, into o: everything between two keyframes in proportion (headings the short way round).
  function at(K, s, o) {
    let lo = 0, hi = K.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (K[m][0] <= s) lo = m; else hi = m; }
    const A = K[lo], B = K[hi], span = B[0] - A[0], f = span > 0 ? Math.min(1, Math.max(0, (s - A[0]) / span)) : 1;
    o.x = A[1] + (B[1] - A[1]) * f; o.z = A[3] + (B[3] - A[3]) * f;
    o.air = f < 1 ? A[6] | B[6] : B[6];   // (from the last approach point down to the touchdown, and from lift-off up)
    o.y = o.air ? A[2] + (B[2] - A[2]) * f : 0;
    o.pitch = A[5] + (B[5] - A[5]) * f;
    o.gear = !!(f < 1 ? A[7] : B[7]);
    o.yaw = A[4] + wrap(B[4] - A[4]) * f;
    o.roll = A[10] + (B[10] - A[10]) * f;
    o.pow = A[11] + (B[11] - A[11]) * f;
    o.tug = f < 1 ? A[8] | B[8] : B[8];
    o.v = f < 1 && span > 0 ? Math.hypot(B[1] - A[1], B[3] - A[3]) / span : 0;
    return o;
  }

  // Where a track is every STEP s (on the grid of whole STEPs): x, z, flags (1 on the ground, 2 << r on runway r's strip: within
  // 60 m of its centre line, on it or, in the air, within 3 km of its ends), al (m along that runway from its end a) and mv (it
  // lands or takes off there: a departure from its roll to 1.8 km past lift-off, an arrival from 3 km out to the runway's exit),
  // to keep movements apart. A departure lining up (from its holding point to its roll) holds no strip of its own runway; one
  // taxiing along it before that, or an arrival crossing its own runway again later, is like any other on the ground there.
  function samples(K, cls) {
    const i0 = Math.ceil(K[0][0] / STEP), n = Math.max(0, Math.floor(K.at(-1)[0] / STEP) - i0 + 1);
    const xz = new Float32Array(2 * n), f = new Uint8Array(n), al = new Float32Array(n), mv = new Uint8Array(n), o = {};
    for (let i = 0, j = 0, was = 0, off = 0; i < n; i++) {
      // (at() for x, z and air alone, walking on through the keys: the samples are most of the time it takes to make a day)
      const t = (i0 + i) * STEP;
      while (j + 2 < K.length && K[j + 1][0] <= t) j++;
      const A = K[j], B = K[j + 1] || A, span = B[0] - A[0], q = span > 0 ? Math.min(1, Math.max(0, (t - A[0]) / span)) : 1;
      o.x = A[1] + (B[1] - A[1]) * q; o.z = A[3] + (B[3] - A[3]) * q; o.air = q < 1 ? A[6] | B[6] : B[6];
      let b = o.air ? 0 : 1;
      if (!o.air || t < K.free) {
        for (let r = 0; r < runways.length; r++) {
          if (r === K.rw && t >= K.lu && t < K.roll) continue;
          const R = runways[r], d = (o.x - R.a[0]) * R.ux + (o.z - R.a[1]) * R.uz;
          if (strip(r, o.x, o.z, 60, o.air ? 3000 : 60)) { b |= 2 << r; al[i] = d; mv[i] = r === K.rw && t >= K.roll && !off ? 1 : 0; }
        }
      }
      if (mv[i]) was = 1; else if (was) off = 1;
      xz[2 * i] = o.x; xz[2 * i + 1] = o.z; f[i] = b;
    }
    return { i0, n, xz, f, al, mv, dir: K.dir, half: LEN[cls] / 2 };
  }
  // Within w m of runway r's centre line, and no more than `out` m past its ends.
  function strip(r, x, z, w, out = 60) {
    const R = runways[r], dx = x - R.a[0], dz = z - R.a[1], d = dx * R.ux + dz * R.uz;
    return Math.abs(dz * R.ux - dx * R.uz) < w && d > -out && d < R.len + out;
  }
  // Too close -> 0, or: on one runway's strip together, where one lands or takes off and the other has not passed it by 100 m or
  // crosses ahead of it (2 << r, + 1 when A is on the ground), or both on the ground with less than their half lengths and 3 m
  // between them (1).
  function clash(A, B) {
    const lo = Math.max(A.i0, B.i0), hi = Math.min(A.i0 + A.n, B.i0 + B.n), sep = (A.half + B.half + 3) ** 2;
    for (let i = lo; i < hi; i++) {
      const a = i - A.i0, b = i - B.i0, both = A.f[a] & B.f[b];
      if (both > 1 && (A.mv[a] || B.mv[b])) {
        const ahead = A.mv[a] && B.mv[b] ? 1 : A.mv[a] ? (B.al[b] - A.al[a]) * A.dir : (A.al[a] - B.al[b]) * B.dir;
        if (ahead > -100) return (both & ~1) | (A.f[a] & 1);
      }
      if (both & 1 && (A.xz[2 * a] - B.xz[2 * b]) ** 2 + (A.xz[2 * a + 1] - B.xz[2 * b + 1]) ** 2 < sep) return 1;
    }
    return 0;
  }

  // The days: d -> { list (movements, in the order made), at (stand -> its movements), first (stand -> who is parked there at the
  // start: { id, cls } or null), t (when the next movement comes), done }. Made a movement at a time, from the day's start.
  const days = new Map();
  function day(d) {
    let D = days.get(d);
    if (D) return D;
    const begin = d * DAY + START, r = rng(d * 2654435761 + 1013), busy = new Float64Array(stands.length).fill(-Infinity), turn = [0, 0], active = [], queues = [];
    const occ = stands.map((s) => {
      if (hash(s.k * 7919 + d * 104729) >= 0.85) return null;
      let c = fits(s, 2) ? 2 : pick(hash(s.k * 104729 + d * 7919 + 17), MIX);   // (the few stands for wide bodies hold them)
      if (!fits(s, c)) c = [0, 3, 1, 2].find((q) => fits(s, q));
      return { id: `p${d}_${s.k}`, cls: c };
    });
    let count = occ.filter(Boolean).length, i = 0;
    D = { list: [], at: stands.map(() => []), first: occ.slice(), t: begin + 200 + 45 * r(), done: false };
    D.next = () => {
      const t = D.t, h = atlHour(t * 1000);
      D.t += (3600 / RATE[h]) * (0.5 + r());
      if (t >= begin + DAY - 300) { D.done = true; return; }
      // ponytail: count holds the planes landed or parked as made so far; RATE * 0.15 stands for those still taxiing in and those
      // whose push (some 15 min before the departure is made) has already emptied a stand, so the parked share comes out right
      const target = share(t * 1000) * stands.length + RATE[h] * 0.15, late = t > begin + DAY - 1200;
      const arr = t < begin + PRE + 120 || (!late && (count < target - 0.5 || (count <= target + 0.5 && i % 2 === 0)));
      const rw = arr ? [0, 3, 4][turn[0]++ % 3] : [1, 2][turn[1]++ % 2], id = `${arr ? 'a' : 'd'}${d}_${i++}`;
      // a stand: empty for an arrival, with a plane for a departure; first one of the class drawn (an arrival: one of its size, else
      // one that takes it and is not for wide bodies, else any that takes it), else any
      let cls = pick((turn[arr ? 0 : 1] * 0.6180339887 + hash(d)) % 1, MIX), stand = -1;   // (a golden-ratio stream: the mix holds day by day)
      const k0 = Math.floor(r() * stands.length);
      const ok = arr ? [(s) => fits(s, cls) && s.big === SIZE[cls], (s) => fits(s, cls) && (cls === 2 || !fits(s, 2)), (s) => fits(s, cls), () => true] : [(s) => occ[s.k].cls === cls, () => true];
      for (let pass = 0; pass < ok.length && stand < 0; pass++) {
        for (let j = 0; j < stands.length; j++) {
          const s = stands[(k0 + j) % stands.length];
          if (busy[s.k] <= t && !occ[s.k] === arr && ok[pass](s)) { stand = s.k; break; }
        }
      }
      if (stand < 0) return;
      cls = !arr ? occ[stand].cls : fits(stands[stand], cls) ? cls : [0, 3, 1, 2].find((q) => fits(stands[stand], q));
      const ev = { id, arr, t, g: t, rw, west: westAt(d, begin, t), cls, stand, day: d, occ: arr ? id : occ[stand].id };
      for (let k = active.length - 1; k >= 0; k--) if ((active[k].i0 + active[k].n) * STEP < t - PRE) active.splice(k, 1);
      // A departure pushes so as to roll at t; it lines up after the one before it on that runway (20 s after it left the holding
      // point, to roll when that one has let go of the runway) and queues behind those still at the holding point when it comes.
      let S = null, why = 0, W = null, Q = null, L = 0, free = 0;
      if (!arr) {
        W = ways(ev);
        if (!W) return;
        Q = queues[rw * 2 + (ev.west ? 1 : 0)] ||= [];
        const last = Q.at(-1);
        L = Math.max(t - 12 - W.lineup, last ? Math.max(last.L + 20, last.free - 12 - W.lineup) : -Infinity);
      }
      // Until the way is clear: an arrival lands 20 s later, or holds short 20 s longer where it meets another runway on the
      // ground; a departure goes all of it 20 s later.
      // (An arrival only landing later is the same track later: its times and samples are moved on, not made again.)
      let ta = t, w = 0, K = null, A = null;
      for (let k = 0; k < 9 && !S; k++) {
        if (arr && A && ev.w === w) { ev.t = ta; for (const q of K) q[0] += 20; A.i0 += 20 / STEP; }
        else {
          if (arr) { ev.t = ta; ev.w = w; }
          else {
            ev.p = t + 20 * k - 12 - W.lineup - 30 - W.toHold - W.pushT; ev.t = L + 20 * k + W.lineup + 12;
            ev.q = Q.filter((x) => x.L > ev.p + W.pushT + W.toHold - 20).map((x) => x.L);
          }
          tracks.delete(id);
          K = !arr && ev.t - ev.p > PRE ? null : track(ev);
          if (!K) break;
          A = samples(K, cls);
        }
        if (K.at(-1)[0] > begin + DAY) break;
        why = 0; for (const B of active) if ((why = clash(A, B))) break;
        if (!why) { S = A; ev.t0 = K[0][0]; ev.t1 = K.at(-1)[0]; free = K.free; } else if (why & 1 && why > 1 && !(why & (2 << rw))) w += 20; else ta += 20;
      }
      if (S && !arr) { Q.push({ L: ev.t - 12 - W.lineup, free }); if (Q.length > 12) Q.shift(); }
      if (!S) { tracks.delete(id); return; }
      active.push(S);
      D.list.push(ev); D.at[stand].push(ev);
      if (arr) { occ[stand] = ev; busy[stand] = ev.t + STAY; count++; } else { occ[stand] = null; busy[stand] = ev.t0 + 300; count--; }
    };
    days.set(d, D);
    if (days.size > 3) days.delete(days.keys().next().value);
    return D;
  }
  // Day d made up to the time `until` (s); false when `deadline` (performance.now()) came first.
  function extend(d, until, deadline = Infinity) {
    const D = day(d);
    while (!D.done && D.t <= until) { D.next(); if (performance.now() > deadline) return D.done || D.t > until; }
    return true;
  }
  // Who is parked at stand s at t (s): { id or occ, cls } or null; into o (if given) since (s since it parked) and until (s to
  // its push back), Infinity when not known.
  function parked(s, t, o) {
    const d = dayOf(t * 1000), D = day(d);
    extend(d, t + PRE);
    let p = D.first[s.k], since = Infinity, until = Infinity;
    for (const ev of D.at[s.k]) {
      const te = ev.arr ? ev.t1 : ev.t0;
      if (te > t) { if (!ev.arr && ev.g <= t + PRE) until = te - t; break; }   // (known as far as the day is made for t)
      p = ev.arr ? ev : null; since = t - te;
    }
    if (o) { o.since = since; o.until = until; }
    return p;
  }

  const was = {};
  return {
    stands, runways, route, track, at, fits,
    // The day's movements, all made: [{ id, arr, t (s: touchdown, or the start of the take-off roll), t0, t1 (its track's ends),
    // rw, west, cls, stand, occ (the id of the plane: an arrival's own, a departure's from the stand) }]
    events(d) { extend(d, Infinity); return day(d).list; },
    // Makes what poses(ms) needs, for at most `ms` milliseconds of work now -> true when all is there (to slice the first time).
    warm(ms, budget) { return extend(dayOf(ms), ms / 1000 + PRE, performance.now() + budget); },
    parked: (s, ms, o) => parked(s, ms / 1000, o),
    // ms: time. live: null, or a Set of stands to leave empty (live aircraft there); with it no new movers come, only the parked
    // ones and those that were in the air at `since` (ms, when the live ones came), to the end of their tracks.
    poses(ms, out, live = null, since = 0) {
      const t = ms / 1000;
      let n = 0;
      const next = () => out[n] || (out[n] = { id: '', cls: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, gear: true, air: 0, v: 0, pow: 0, tug: 0, frt: false, stand: -1, since: 0, until: 0 });
      const d = dayOf(ms);
      extend(d, t + PRE);
      for (const ev of day(d).list) {
        if (ev.g > t + PRE) break;   // (made in order; a track starts at most PRE before it was made)
        if (t < ev.t0 || t > ev.t1) continue;
        if (live && !(ev.t0 * 1000 <= since && at(track(ev), since / 1000, was).air)) continue;
        const o = at(track(ev), t, next()); o.id = ev.occ; o.cls = ev.cls; o.frt = stands[ev.stand].cargo; o.stand = -1; n++;
      }
      for (const s of stands) {
        const o = next(), p = live?.has(s.k) ? null : parked(s, t, o);
        if (!p) continue;
        const half = LEN[p.cls] / 2;
        o.id = p.occ || p.id; o.cls = p.cls; o.x = s.x - Math.sin(s.yaw) * half; o.z = s.z + Math.cos(s.yaw) * half; o.y = 0;
        o.yaw = s.yaw; o.pitch = o.roll = o.v = o.pow = o.tug = 0; o.gear = true; o.air = 0; o.frt = s.cargo; o.stand = s.k;
        n++;
      }
      return n;
    },
  };
}
