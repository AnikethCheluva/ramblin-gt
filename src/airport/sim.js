// The simulated day at Hartsfield-Jackson, a pure function of the time (ms, Date.now()) and of the day it is in (the seed), so
// every page at the airport sees the same planes without a word over the network. No three.js.
// P: assets/airport/paths.json.gz (tools/airport_paths.py). poses(t, out) fills `out` with reused objects and returns how many:
//   { id, cls, x, y, z, yaw, pitch, roll, gear, air, stand }
// y: the game's height while air, else 0 (the caller puts it on its ground). yaw: the compass heading of the nose (AGENTS.md: 0
// north, pi/2 east, facing (sin yaw, -cos yaw)); pitch: nose up; stand: the stand's number while parked, else -1.
// The day runs from 09:00 UTC (04:00 or 05:00 in Atlanta, the quietest hour): it starts with 85 % of the stands holding a parked
// airliner, and then an arrival or a departure every 45-90 s, west flow (landing and taking off towards the west), east flow in
// Atlanta's hours 10 and 22. Arrivals use the outer runways, departures the inner ones (8R/26L, 9L/27R). An arrival parks at an
// empty stand and stays there until a departure takes it away (the same id all the way, so nothing pops); more departures in the
// morning and more arrivals in the evening keep the parked share near 70 % by day and 85 % at night. Movements are made in order
// from the day's start, each one later (up to 3.5 min) until no other mover is within reach of it on the ground and no other
// uses a runway it is on; one that still meets traffic is left out. The day's first 15 and last 25 minutes have no movements,
// so none is under way at the turn of the day, when the parked fleet is dealt anew (the one moment planes change in place).
export const LEN = [38.0, 46.0, 62.0, 36.2];   // m, airliners.js builds the classes to these lengths
export const MIX = [0.60, 0.15, 0.10, 0.15];   // narrow, long narrow, wide, regional
export const GLIDE = (3 * Math.PI) / 180;
const DAY = 86400, START = 9 * 3600, PRE = 900, STAY = 3600, STEP = 2;   // s: the day's start (UTC), the longest taxi out, the shortest turnaround, separation samples
const KT = 0.514444, TAXI = 9, VREF = 140 * KT, VR = 78, CLIMB = (7 * Math.PI) / 180, CROSS = 3000;   // CROSS: m of taxiway a runway crossing costs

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

export function createSim(P) {
  const N = P.nodes, nx = (i) => N[2 * i], nz = (i) => N[2 * i + 1], nodes = N.length / 2;
  const adj = Array.from({ length: nodes }, () => []), onRw = new Uint8Array(nodes);
  for (let k = 0; k < P.edges.length; k += 3) {
    const a = P.edges[k], b = P.edges[k + 1], w = Math.hypot(nx(a) - nx(b), nz(a) - nz(b)) * (P.edges[k + 2] ? 6 : 1);   // keep off runways
    adj[a].push(b, w); adj[b].push(a, w);
    if (P.edges[k + 2]) onRw[a] = onRw[b] = 1;
  }
  const stands = P.stands.map(([x, z, yaw, room, node, fx, fz, fit], k) => ({ k, x, z, yaw, room, node, fx, fz, fit }));
  const fits = (s, c) => ((s.fit >> c) & 1) === 1;   // (the bake: wings clear of the neighbours, tail of the taxilane, all of buildings)
  const runways = P.rw.map((r) => { const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]); return { ...r, len, ux: (r.b[0] - r.a[0]) / len, uz: (r.b[1] - r.a[1]) / len }; });

  // Shortest paths from one node to every other (Dijkstra with a binary heap) -> prev. A runway crossing costs CROSS more, so the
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

  // A movement's path in time: keyframes [s, x, y, z, yaw, pitch, air, gear, back, runway use]. Built when first needed; null
  // when the taxi out would take longer than PRE.
  const tracks = new Map(), exits = new Map();
  function track(ev) {
    let K = tracks.get(ev.id);
    if (K) return K;
    K = [];
    const R = runways[ev.rw], s = stands[ev.stand], half = LEN[ev.cls] / 2;
    const dir = ev.west ? -1 : 1, ux = R.ux * dir, uz = R.uz * dir, ryaw = Math.atan2(ux, -uz);
    const start = ev.west ? R.b : R.a, end = ev.west ? R.a : R.b, thr = ev.west ? R.thr[1] : R.thr[0];
    const yAt = (d) => start[2] + (end[2] - start[2]) * (d / R.len);   // runway height d metres from the start end
    const at = (d) => [start[0] + ux * d, start[1] + uz * d];
    const cx = s.x - Math.sin(s.yaw) * half, cz = s.z + Math.cos(s.yaw) * half;   // the parked plane's middle
    let T = 0;
    const key = (x, z, yaw, o = {}) => K.push([T, x, o.y || 0, z, yaw, o.pitch || 0, o.air ? 1 : 0, o.gear === false ? 0 : 1, o.back ? 1 : 0, o.rwy ? 1 : 0]);
    const head = (ax, az, bx, bz) => Math.atan2(bx - ax, -(bz - az));
    const taxi = (nodes, v, yaw) => {   // along the nodes at v m/s
      let px = K.at(-1)[1], pz = K.at(-1)[3];
      for (const n of nodes) {
        const x = nx(n), z = nz(n), d = Math.hypot(x - px, z - pz);
        if (d < 0.5) continue;
        T += d / v; yaw = head(px, pz, x, z); key(x, z, yaw); px = x; pz = z;
      }
      return yaw;
    };
    if (ev.arr) {
      const td = thr + 300, far = 10000, ytd = yAt(td);
      const [x0, z0] = at(td - far), [x1, z1] = at(td);
      T = ev.t - far / VREF;
      key(x0, z0, ryaw, { y: ytd + far * Math.tan(GLIDE), pitch: 0.05, air: 1 });
      T = ev.t; key(x1, z1, ryaw, { y: ytd, pitch: 0.05, rwy: 1 });
      // landing roll: 1.7 m/s2 down to 12 m/s, then on to the first junction off the runway
      const a = 1.7, v1 = 12, tr = (VREF - v1) / a;
      for (let k = 2; k <= tr + 1.99; k += 2) { const q = Math.min(k, tr); T = ev.t + q; const d = td + VREF * q - a * q * q / 2, [x, z] = at(d); key(x, z, ryaw, { y: yAt(d), rwy: 1 }); }
      const ek = ev.rw * 2 + dir;
      let exit = exits.get(ek);
      if (exit === undefined) {
        const dStop = td + (VREF * VREF - v1 * v1) / (2 * a);
        let best = Infinity;
        exit = ev.west ? R.na : R.nb;
        for (let n = 0; n < nodes; n++) {
          const d = (nx(n) - start[0]) * ux + (nz(n) - start[1]) * uz, side = Math.abs(-(nx(n) - start[0]) * uz + (nz(n) - start[1]) * ux);
          if (side < 3 && d >= dStop && d < best && adj[n].length >= 6) { best = d; exit = n; }
        }
        exits.set(ek, exit);
      }
      const [ex, ez] = [nx(exit), nz(exit)], dx = Math.hypot(ex - K.at(-1)[1], ez - K.at(-1)[3]);
      T += dx / v1; key(ex, ez, ryaw, { rwy: 1 });
      taxi(route(exit, s.node).slice(1), TAXI, ryaw);
      // the foot is straight behind the stand: in along the stand's heading
      T += Math.hypot(s.fx - K.at(-1)[1], s.fz - K.at(-1)[3]) / TAXI; key(s.fx, s.fz, head(K.at(-1)[1], K.at(-1)[3], s.fx, s.fz));
      T += Math.hypot(cx - s.fx, cz - s.fz) / 3; key(cx, cz, s.yaw);
    } else {
      // backwards from the start of the take-off roll: line up, the holding point, the taxi, the push back
      const hold = P.holds.filter((h) => h[2] === ev.rw && h[3] === (ev.west ? 1 : 0)).sort((p, q) => Math.hypot(p[0] - start[0], p[1] - start[1]) - Math.hypot(q[0] - start[0], q[1] - start[1]))[0];
      const endNode = ev.west ? R.nb : R.na, holdNode = hold ? hold[4] : endNode;
      const out = route(holdNode, s.node).reverse(), on = route(holdNode, endNode);
      const len = (nodes, x, z) => nodes.reduce((sum, n) => { const d = Math.hypot(nx(n) - x, nz(n) - z); x = nx(n); z = nz(n); return sum + d; }, 0);
      const pushback = Math.hypot(cx - s.fx, cz - s.fz) / 1.5;
      const taxiOut = len(out, s.fx, s.fz) / TAXI, lineUp = len(on, nx(holdNode), nz(holdNode)) / 6;
      const total = 20 + pushback + 15 + taxiOut + 30 + lineUp + 12;
      if (total > PRE) return null;
      T = ev.t - total;
      key(cx, cz, s.yaw);
      T += 20; key(cx, cz, s.yaw, { back: 1 });
      T += pushback; const back = head(s.fx, s.fz, cx, cz); key(s.fx, s.fz, back);
      T += 15; key(s.fx, s.fz, out.length > 1 ? head(s.fx, s.fz, nx(out[1]), nz(out[1])) : back);
      taxi(out, TAXI, back);
      T += 30; key(K.at(-1)[1], K.at(-1)[3], K.at(-1)[4]);
      taxi(on, 6, K.at(-1)[4]);
      T = Math.max(T, ev.t - 12); key(K.at(-1)[1], K.at(-1)[3], K.at(-1)[4], { rwy: 1 });
      T = ev.t; key(start[0], start[1], ryaw, { y: start[2], rwy: 1 });
      // take-off roll at 2 m/s2 to VR, then 7 degrees up at 80 m/s, gear up after 6 s, out to 10 km
      const a = 2, tr = VR / a;
      for (let k = 2; k <= tr + 1.99; k += 2) { const q = Math.min(k, tr); T = ev.t + q; const d = a * q * q / 2, [x, z] = at(d); key(x, z, ryaw, { y: yAt(d), rwy: 1, pitch: q > tr - 3 ? 0.16 * (1 - (tr - q) / 3) : 0 }); }
      const d0 = VR * VR / (2 * a);
      for (const q of [6, 125]) { T = ev.t + tr + q; const [x, z] = at(d0 + 80 * q); key(x, z, ryaw, { y: yAt(Math.min(d0, R.len)) + 80 * q * Math.tan(CLIMB), pitch: 0.16, gear: q < 6, air: 1 }); }
    }
    tracks.set(ev.id, K);
    if (tracks.size > 64) tracks.delete(tracks.keys().next().value);
    return K;
  }

  // The pose of a track at s seconds, into o. Heading from the way it moves (the next 2 s) where it moves, else the keyframe's.
  function at(K, s, o) {
    let lo = 0, hi = K.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (K[m][0] <= s) lo = m; else hi = m; }
    const lerp = (q, A, B) => (B[0] > A[0] ? Math.min(1, Math.max(0, (q - A[0]) / (B[0] - A[0]))) : 1);
    const A = K[lo], B = K[hi], f = lerp(s, A, B);
    o.x = A[1] + (B[1] - A[1]) * f; o.z = A[3] + (B[3] - A[3]) * f;
    o.air = f < 1 ? A[6] | B[6] : B[6];   // (from the last approach point down to the touchdown, and from lift-off up)
    o.y = o.air ? A[2] + (B[2] - A[2]) * f : 0;
    o.pitch = A[5] + (B[5] - A[5]) * f;
    o.gear = !!(f < 1 ? A[7] : B[7]);
    const dy = Math.atan2(Math.sin(B[4] - A[4]), Math.cos(B[4] - A[4]));
    o.yaw = A[4] + dy * f;
    if (!o.air && !A[8]) {   // on the ground and not pushed: face where it goes
      const s2 = Math.min(s + 2, K.at(-1)[0]);
      let j = lo; while (j < K.length - 1 && K[j + 1][0] <= s2) j++;
      const C = K[j], D = K[Math.min(j + 1, K.length - 1)], g = lerp(s2, C, D);
      const x2 = C[1] + (D[1] - C[1]) * g, z2 = C[3] + (D[3] - C[3]) * g;
      if (Math.hypot(x2 - o.x, z2 - o.z) > 1) o.yaw = Math.atan2(x2 - o.x, -(z2 - o.z));
    }
    o.roll = 0;
    return o;
  }

  // Where a track is every STEP s (on the grid of whole STEPs): x, z and flags (1 on the ground, 2 << r on runway r's strip:
  // within 60 m of its centre line, on it or, in the air, within 3 km of its ends), to keep movements apart.
  function samples(K, cls) {
    const i0 = Math.ceil(K[0][0] / STEP), n = Math.max(0, Math.floor(K.at(-1)[0] / STEP) - i0 + 1);
    const xz = new Float32Array(2 * n), f = new Uint8Array(n), o = {};
    for (let i = 0; i < n; i++) {
      at(K, (i0 + i) * STEP, o);
      let b = o.air ? 0 : 1;
      for (let r = 0; r < runways.length; r++) {
        const R = runways[r], dx = o.x - R.a[0], dz = o.z - R.a[1], al = dx * R.ux + dz * R.uz;
        if (Math.abs(dz * R.ux - dx * R.uz) < 60 && (o.air ? al > -3000 && al < R.len + 3000 : al > -60 && al < R.len + 60)) b |= 2 << r;
      }
      xz[2 * i] = o.x; xz[2 * i + 1] = o.z; f[i] = b;
    }
    return { i0, n, xz, f, half: LEN[cls] / 2 };
  }
  // Too close: both on one runway's strip, or both on the ground with less than their half lengths and 3 m between them.
  function clash(A, B) {
    const lo = Math.max(A.i0, B.i0), hi = Math.min(A.i0 + A.n, B.i0 + B.n), sep = (A.half + B.half + 3) ** 2;
    for (let i = lo; i < hi; i++) {
      const a = i - A.i0, b = i - B.i0, both = A.f[a] & B.f[b];
      if (both > 1) return true;
      if (both && (A.xz[2 * a] - B.xz[2 * b]) ** 2 + (A.xz[2 * a + 1] - B.xz[2 * b + 1]) ** 2 < sep) return true;
    }
    return false;
  }

  // The days: d -> { list (movements, in the order made), at (stand -> its movements), first (stand -> who is parked there at the
  // start: { id, cls } or null), t (when the next movement comes), done }. Made a movement at a time, from the day's start.
  const days = new Map();
  function day(d) {
    let D = days.get(d);
    if (D) return D;
    const begin = d * DAY + START, r = rng(d * 2654435761 + 1013), busy = new Float64Array(stands.length).fill(-Infinity), turn = [0, 0], active = [];
    const occ = stands.map((s) => {
      if (hash(s.k * 7919 + d * 104729) >= 0.85) return null;
      let c = pick(hash(s.k * 104729 + d * 7919 + 17), MIX);
      if (!fits(s, c)) c = [0, 3, 1, 2].find((q) => fits(s, q));
      return { id: `p${d}_${s.k}`, cls: c };
    });
    let count = occ.filter(Boolean).length, i = 0;
    D = { list: [], at: stands.map(() => []), first: occ.slice(), t: begin + PRE + 45 * r(), done: false };
    D.next = () => {
      const t = D.t;
      D.t += 45 + 45 * r();
      if (t >= begin + DAY - 1500) { D.done = true; return; }
      const target = share(t * 1000) * stands.length, arr = count < target - 0.5 || (count <= target + 0.5 && i % 2 === 0), h = atlHour(t * 1000);
      const rw = arr ? [0, 3, 4][turn[0]++ % 3] : [1, 2][turn[1]++ % 2], id = `${arr ? 'a' : 'd'}${d}_${i++}`;
      // a stand: empty for an arrival, with a plane for a departure; first one of the class drawn, else any
      let cls = pick(r(), MIX), stand = -1;
      const k0 = Math.floor(r() * stands.length);
      for (let pass = 0; pass < 2 && stand < 0; pass++) {
        for (let j = 0; j < stands.length; j++) {
          const s = stands[(k0 + j) % stands.length];
          if (busy[s.k] <= t && !occ[s.k] === arr && (pass || (arr ? fits(s, cls) : occ[s.k].cls === cls))) { stand = s.k; break; }
        }
      }
      if (stand < 0) return;
      cls = !arr ? occ[stand].cls : fits(stands[stand], cls) ? cls : [0, 3, 1, 2].find((q) => fits(stands[stand], q));
      const ev = { id, arr, t, rw, west: h !== 10 && h !== 22, cls, stand, day: d, occ: arr ? id : occ[stand].id };
      for (let k = active.length - 1; k >= 0; k--) if ((active[k].i0 + active[k].n) * STEP < t - PRE) active.splice(k, 1);
      let S = null;
      for (let k = 0; k < 8 && !S; k++) {   // later, until the way is clear
        ev.t = t + 30 * k; tracks.delete(id);
        const K = track(ev);
        if (!K || K.at(-1)[0] > begin + DAY) break;
        const A = samples(K, cls);
        if (!active.some((B) => clash(A, B))) { S = A; ev.t0 = K[0][0]; ev.t1 = K.at(-1)[0]; }
      }
      if (!S) { tracks.delete(id); return; }
      active.push(S);
      D.list.push(ev); D.at[stand].push(ev);
      if (arr) { occ[stand] = ev; busy[stand] = ev.t + STAY; count++; } else { occ[stand] = null; busy[stand] = ev.t + 300; count--; }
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
  // Who is parked at stand s at t (s): { id or occ, cls } or null.
  function parked(s, t) {
    const d = dayOf(t * 1000), D = day(d);
    extend(d, t + PRE);
    let p = D.first[s.k];
    for (const ev of D.at[s.k]) { if ((ev.arr ? ev.t1 : ev.t0) > t) break; p = ev.arr ? ev : null; }
    return p;
  }

  return {
    stands, runways, route, track, at, fits,
    // The day's movements, all made: [{ id, arr, t (s: touchdown, or the start of the take-off roll), t0, t1 (its track's ends),
    // rw, west, cls, stand, occ (the id of the plane: an arrival's own, a departure's from the stand) }]
    events(d) { extend(d, Infinity); return day(d).list; },
    // Makes what poses(ms) needs, for at most `ms` milliseconds of work now -> true when all is there (to slice the first time).
    warm(ms, budget) { return extend(dayOf(ms), ms / 1000 + PRE, performance.now() + budget); },
    parked: (s, ms) => parked(s, ms / 1000),
    // ms: time. live: null, or a Set of stands to leave empty (live aircraft there); with it no movers come, only the parked ones.
    poses(ms, out, live = null) {
      const t = ms / 1000;
      let n = 0;
      const next = () => out[n] || (out[n] = { id: '', cls: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, gear: true, air: 0, stand: -1 });
      const d = dayOf(ms);
      extend(d, t + PRE);
      if (!live) {
        for (const ev of day(d).list) {
          if (ev.t > t + PRE + 300) break;   // (made in order of t; 3.5 min later at the most)
          if (t < ev.t0 || t > ev.t1) continue;
          const o = at(track(ev), t, next()); o.id = ev.occ; o.cls = ev.cls; o.stand = -1; n++;
        }
      }
      for (const s of stands) {
        const p = live?.has(s.k) ? null : parked(s, t);
        if (!p) continue;
        const o = next(), half = LEN[p.cls] / 2;
        o.id = p.occ || p.id; o.cls = p.cls; o.x = s.x - Math.sin(s.yaw) * half; o.z = s.z + Math.cos(s.yaw) * half; o.y = 0;
        o.yaw = s.yaw; o.pitch = o.roll = 0; o.gear = true; o.air = 0; o.stand = s.k;
        n++;
      }
      return n;
    },
  };
}
