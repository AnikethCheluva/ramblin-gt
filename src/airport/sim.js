// The simulated day at Hartsfield-Jackson, a pure function of the time (ms, Date.now()) and of the day it is in (the seed), so
// every page at the airport sees about the same planes without a word over the network. No three.js.
// P: assets/airport/paths.json.gz (tools/airport_paths.py). poses(t, out) fills `out` with reused objects and returns how many:
//   { id, cls, x, y, z, yaw, pitch, roll, gear, air, stand }
// y: metres above the field (game y) while air, else 0 (the caller puts it on its ground). yaw: the compass heading of the nose
// (AGENTS.md: 0 north, pi/2 east, facing (sin yaw, -cos yaw)); pitch: nose up; stand: the stand's number while parked, else -1.
// The day: about 70 % of the stands hold a parked airliner (85 % at night), and an arrival or a departure every 45-90 s, west flow
// (landing and taking off towards the west), east flow in Atlanta's hours 10 and 22. Arrivals use the outer runways, departures
// the inner ones (8R/26L, 9L/27R), each in turn, so no runway has two of them at once.
export const LEN = [38.0, 46.0, 62.0, 36.2];   // m, airliners.js builds the classes to these lengths
export const MIX = [0.60, 0.15, 0.10, 0.15];   // narrow, long narrow, wide, regional
export const GLIDE = (3 * Math.PI) / 180;
const DAY = 86400, PRE = 900, STAY = 3600;     // s: the longest taxi out, how long an arrival stays at its stand
const KT = 0.514444, TAXI = 9, VREF = 140 * KT, VR = 78, CLIMB = (7 * Math.PI) / 180;
const ROOM = [30, 36, 55, 20];                 // m from stand to stand that a class needs (spans 35.8, 38, 60, 24.9)

const HOUR = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' });
export const atlHour = (ms) => +HOUR.format(ms) % 24;
const night = (ms) => { const h = atlHour(ms); return h >= 22 || h < 6; };
// Small integer hashes and a seeded stream (mulberry32): same numbers on every page.
export const hash = (n) => { n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (u, mix) => { let c = 0; while (c < mix.length - 1 && u >= mix[c]) u -= mix[c++]; return c; };

export function createSim(P) {
  const N = P.nodes, nx = (i) => N[2 * i], nz = (i) => N[2 * i + 1];
  const adj = Array.from({ length: N.length / 2 }, () => []);
  for (let k = 0; k < P.edges.length; k += 3) {
    const a = P.edges[k], b = P.edges[k + 1], w = Math.hypot(nx(a) - nx(b), nz(a) - nz(b)) * (P.edges[k + 2] ? 6 : 1);   // keep off runways
    adj[a].push(b, w); adj[b].push(a, w);
  }
  const stands = P.stands.map(([x, z, yaw, room, node, fx, fz], k) => ({ k, x, z, yaw, room, node, fx, fz, ids: LEN.map((_, c) => `p${k}c${c}`) }));
  const runways = P.rw.map((r) => { const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]); return { ...r, len, ux: (r.b[0] - r.a[0]) / len, uz: (r.b[1] - r.a[1]) / len }; });

  // Shortest path between two nodes (Dijkstra with a binary heap) -> [node, ...].
  function route(from, to) {
    const n = adj.length, dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), heap = [[0, from]];
    dist[from] = 0;
    while (heap.length) {
      const [d, a] = heap[0], last = heap.pop();
      if (heap.length) { heap[0] = last; for (let i = 0; ;) { let m = i; const l = 2 * i + 1, r = l + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } }
      if (a === to) break;
      if (d > dist[a]) continue;
      for (let j = 0, L = adj[a]; j < L.length; j += 2) {
        const b = L[j], nd = d + L[j + 1];
        if (nd >= dist[b]) continue;
        dist[b] = nd; prev[b] = a; heap.push([nd, b]);
        for (let i = heap.length - 1; i > 0;) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; }
      }
    }
    const out = [];
    for (let a = to; a >= 0; a = a === from ? -1 : prev[a]) out.push(a);
    return out[out.length - 1] === from ? out.reverse() : [from];
  }

  // The parked fleet of the day: a stand holds a plane while its number is under the share; the class by another number, as
  // big as the stand allows.
  const share = (ms) => (night(ms) ? 0.85 : 0.70);
  const fits = (s, c) => s.room >= ROOM[c];
  // fleet(day, sh) -> the class parked at each stand, -1 for none: the day's numbers pick the share sh of the stands, the
  // classes go by the mix, the biggest to the stands with the most room.
  const fleets = new Map(), ok = stands.filter((s) => s.room >= ROOM[3]);
  function fleet(day, sh) {
    const key = day * 10 + sh * 2;
    if (fleets.has(key)) return fleets.get(key);
    const cls = new Int8Array(stands.length).fill(-1), n = Math.round(sh * ok.length);
    const on = ok.map((s) => [hash(s.k * 7919 + day * 104729), s]).sort((a, b) => a[0] - b[0]).slice(0, n).map((a) => a[1]).sort((a, b) => b.room - a.room || a.k - b.k);
    let i = 0;
    for (const c of [2, 1, 0, 3]) for (const end = c === 3 ? n : i + Math.round(MIX[c] * n); i < end; i++) cls[on[i].k] = fits(on[i], c) ? c : 3;
    fleets.set(key, cls);
    if (fleets.size > 6) fleets.delete(fleets.keys().next().value);
    return cls;
  }
  const classAt = (s, day, sh) => fleet(day, sh)[s.k];
  const filled = (s, day, sh) => fleet(day, sh)[s.k] >= 0;   // sh: share(ms)

  // The day's movements, made once a day: [{ id, arr, t (s: touchdown, or the start of the take-off roll), rw, west, cls, stand }]
  const days = new Map();
  function events(day) {
    if (days.has(day)) return days.get(day);
    const r = rng(day * 2654435761 + 1013), list = [], busy = new Float64Array(stands.length).fill(-Infinity);
    let t = day * DAY + 45 * r(), turn = [0, 0];
    for (let i = 0; t < (day + 1) * DAY; i++, t += 45 + 45 * r()) {
      const arr = i % 2 === 0, h = atlHour(t * 1000), west = h !== 10 && h !== 22, sh = share(t * 1000);
      const rw = arr ? [0, 3, 4][turn[0]++ % 3] : [1, 2][turn[1]++ % 2];
      let cls = pick(r(), MIX), stand = -1;
      for (let j = 0, k0 = Math.floor(r() * stands.length); j < stands.length; j++) {
        const s = stands[(k0 + j) % stands.length];
        if (busy[s.k] > t - PRE || filled(s, day, sh) !== !arr || (arr ? !fits(s, cls) : false)) continue;
        if (!arr) cls = classAt(s, day, sh);
        stand = s.k; busy[s.k] = t + STAY;
        break;
      }
      if (stand >= 0) list.push({ id: `${arr ? 'a' : 'd'}${day}_${i}`, arr, t, rw, west, cls, stand, day });
    }
    days.set(day, list);
    if (days.size > 3) days.delete(days.keys().next().value);
    return list;
  }

  // A movement's path in time: keyframes [s, x, y, z, yaw, pitch, air, gear, back, runway use]. Built once, when first needed.
  const tracks = new Map();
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
      // landing roll: 1.7 m/s2 down to 12 m/s, then on to the first taxiway off the runway
      const a = 1.7, v1 = 12, tr = (VREF - v1) / a;
      for (let k = 2; k <= tr + 1.99; k += 2) { const q = Math.min(k, tr); T = ev.t + q; const d = td + VREF * q - a * q * q / 2, [x, z] = at(d); key(x, z, ryaw, { y: yAt(d), rwy: 1 }); }
      const dStop = td + (VREF * VREF - v1 * v1) / (2 * a);
      let exit = ev.west ? R.na : R.nb, best = Infinity;
      for (let n = 0; n < adj.length; n++) {
        const d = (nx(n) - start[0]) * ux + (nz(n) - start[1]) * uz, side = Math.abs(-(nx(n) - start[0]) * uz + (nz(n) - start[1]) * ux);
        if (side < 3 && d >= dStop && d < best && adj[n].length >= 6) { best = d; exit = n; }
      }
      const [ex, ez] = [nx(exit), nz(exit)], dx = Math.hypot(ex - K.at(-1)[1], ez - K.at(-1)[3]);
      T += dx / v1; key(ex, ez, ryaw, { rwy: 1 });
      let yaw = taxi(route(exit, s.node).slice(1), TAXI, ryaw);
      T += Math.hypot(s.fx - K.at(-1)[1], s.fz - K.at(-1)[3]) / TAXI; yaw = head(K.at(-1)[1], K.at(-1)[3], s.fx, s.fz); key(s.fx, s.fz, yaw);
      T += Math.hypot(cx - s.fx, cz - s.fz) / 3; key(cx, cz, s.yaw);
      T = Math.max(T, ev.t + STAY - 60); key(cx, cz, s.yaw);
    } else {
      // backwards from the start of the take-off roll: line up, the holding point, the taxi, the push back
      const hold = P.holds.filter((h) => h[2] === ev.rw && h[3] === (ev.west ? 1 : 0)).sort((p, q) => Math.hypot(p[0] - start[0], p[1] - start[1]) - Math.hypot(q[0] - start[0], q[1] - start[1]))[0];
      const endNode = ev.west ? R.nb : R.na, holdNode = hold ? hold[4] : endNode;
      const out = route(s.node, holdNode), on = route(holdNode, endNode);
      const len = (nodes, x, z) => nodes.reduce((sum, n) => { const d = Math.hypot(nx(n) - x, nz(n) - z); x = nx(n); z = nz(n); return sum + d; }, 0);
      const pushback = Math.hypot(cx - s.fx, cz - s.fz) / 1.5;
      const taxiOut = len(out, s.fx, s.fz) / TAXI, lineUp = len(on, nx(holdNode), nz(holdNode)) / 6;
      T = ev.t - Math.min(PRE, 20 + pushback + 15 + taxiOut + 30 + lineUp + 12);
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
    if (tracks.size > 200) tracks.delete(tracks.keys().next().value);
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

  const taken = new Set();
  return {
    stands, runways, route, events, track, at, share,
    classAt, filled,
    // t: ms. live: null, or a Set of stands to leave empty (live aircraft there); with it no movers come, only the parked ones.
    poses(ms, out, live = null) {
      const t = ms / 1000, day = Math.floor(t / DAY), sh = share(ms);
      let n = 0;
      const next = () => out[n] || (out[n] = { id: '', cls: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, gear: true, air: 0, stand: -1 });
      taken.clear();
      for (const d of [day - 1, day]) for (const ev of events(d)) {
        if (ev.t < t - STAY || ev.t > t + PRE) continue;
        const K = track(ev), end = K.at(-1)[0];
        if (t < K[0][0]) continue;
        if (t <= (ev.arr ? end : ev.t + STAY)) taken.add(ev.stand);   // a departure's stand stays empty for a while
        if (live || t > end) continue;
        const o = at(K, t, next()); o.id = ev.id; o.cls = ev.cls; o.stand = -1; n++;
      }
      for (const s of stands) {
        if (taken.has(s.k) || live?.has(s.k) || !filled(s, day, sh)) continue;
        const o = next(), c = classAt(s, day, sh), half = LEN[c] / 2;
        o.id = s.ids[c]; o.cls = c; o.x = s.x - Math.sin(s.yaw) * half; o.z = s.z + Math.cos(s.yaw) * half; o.y = 0;
        o.yaw = s.yaw; o.pitch = o.roll = 0; o.gear = true; o.air = 0; o.stand = s.k;
        n++;
      }
      return n;
    },
  };
}
