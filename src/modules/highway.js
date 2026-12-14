// Traffic on the I-75/85 Downtown Connector. The motorway is always busy, as it is in real life: dense all day,
// crawling queues at the peaks (southbound 15:00-19:00, northbound 7:00-9:00), lighter but never empty at night.
//
// How it works:
// - Lanes. The two main-line carriageways are walked from the OSM `motorway` ways nearest (600, -700), one chain
//   per direction. Every painted lane of a chain becomes a "row": a polyline sampled every STEP metres. Where the lane
//   count changes, lanes start or end on the side the ramp or branch is on (the outside lanes on the right, the
//   median-side lanes at a left split, the others shifting across), and a lane that starts or ends there is joined
//   to that ramp or branch, on to the street it meets. Ramps that keep the lane count get a single-lane
//   row of their own. Lane centres follow the shared motorway cross-section (ctx.ground.MOTORWAY). Heights follow the
//   road as ground.js draws it: bridge decks for ramps and bridges, the trench floor under street decks and lids.
// - Rows live in a float texture (x, y, z per sample) and so do the vehicles, so the GPU places every one. Each frame
//   the CPU only lists the numbers of the vehicles to draw: those on road sections in view, with the full car body
//   (src/core/cars.js) close by, a 42-triangle one beyond and a 14-triangle box past BOX_D. One draw call each for near
//   cars, far cars, boxes, trucks and coaches, and at night the light on the road.
// - Vehicles sit in fixed "slots" SLOT metres apart that slide along the row at the row's speed. A stop-and-go wave
//   bunches the slots up and slows them down where it passes, and travels upstream at 5 m/s, like real waves. With
//   A*K <= 1 - 7.6/SLOT the spacing never drops below 7.6 m, so vehicles never overlap. Density hides some slots.
// - Lamps glow at night (white ahead, red behind); brake lights come on in the waves, day and night.
import * as THREE from 'three';
import { carGeometries, pickCarType, CAR_PARS, CAR_TYPES } from '../core/cars.js';
import { b17At } from '../core/trench.js';
import { hasLane, laneAt } from '../core/roadbeds.js';

const STEP = 4;                 // row sample spacing (m)
const SLOT = 12;                // slot spacing (m) at rest
const AK_MAX = 1 - 7.6 / SLOT;  // largest bunching: closest slots stay 7.6 m apart
const LAMBDA = 800;             // stop-and-go wavelength (m)
const JOIN_MAX = 3000;          // how far a joined ramp or branch is followed (m)
const TAU = Math.PI * 2;
const OMEGA = (5 * TAU) / LAMBDA;  // wave phase rate: waves travel upstream at about 5 m/s
// [hour, density SB, density NB, speed SB, speed NB (m/s)]. Shape from GDOT travel times (research: SB PM peak at
// 17:30, NB AM peak at 7:30-8:00, NB PM plateau), but density never drops below 0.45 and daytime speeds stay low,
// because the user wants the road to read as a busy Atlanta motorway at every hour.
const DAY = [
  [0, 0.45, 0.45, 22, 22], [4, 0.42, 0.42, 23, 23], [5.5, 0.6, 0.6, 21, 19], [6.5, 0.85, 0.9, 19, 12],
  [7.5, 0.95, 1, 17, 4.5], [8.5, 0.95, 1, 15, 4], [9.5, 0.9, 0.95, 16, 9], [11, 0.88, 0.88, 15, 14],
  [13, 0.9, 0.9, 13, 15], [14.5, 0.95, 0.92, 10, 11], [15.5, 1, 0.95, 6, 9.5], [17, 1, 0.95, 3.2, 9],
  [18, 1, 0.95, 4, 10], [19, 0.95, 0.9, 9, 16], [20, 0.85, 0.8, 13, 19], [21.5, 0.7, 0.65, 17, 21],
  [23, 0.55, 0.5, 21, 22], [24, 0.45, 0.45, 22, 22],
];
// Car colours (2025 US shares): white 26, black 22, grey 20, silver 12, blue 9, red 7, other 4 (percent).
const COLS = [['#E8E8E4', 26], ['#1E1F22', 22], ['#6B6E72', 20], ['#A9ACAF', 12], ['#2C4A6E', 9], ['#8E1E1E', 7],
  ['#B8A98A', 1.5], ['#2F4A3A', 1.5], ['#C2632A', 1]];
const CAB_COLS = ['#E8E8E4', '#E8E8E4', '#8E1E1E', '#2C4A6E', '#1E1F22', '#C8C9C4'];
// Vehicle types (aI.w): 0 sedan, 1 SUV, 2 pickup, 3 minivan (car mesh); 4 box truck, 5 semi, 6 coach (heavy mesh).
// Cars take their shares from cars.js; heavy rows: [type, slots taken, height, length m].
const HEAVY = { 4: [2, 0.88, 9], 5: [3, 1.0, 17], 6: [3, 0.9, 13.7] };
const CHUNK = 120;              // road section that is drawn or skipped as a whole (m)
const POOL_R = 250;             // light on the road within this distance (m)
const BOX_D = 900;              // cars on road sections wholly beyond this distance are boxes (m)
const CAR_HALF = 1;             // a car needs this much on either side of its lane's middle (m)

// Two rows that come into one lane (a ramp at its merge, the last lane of a carriageway) would put their cars into each
// other: of every such pair one row ends before the shared stretch or begins after it, whichever takes the least away.
// Rows are { xs, zs, ys, off }, points STEP apart.
export function endApart(rows) {
  const CELL = 8, W = 2.2, all = new Map(), key = (x, z) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
  rows.forEach((r, j) => r.xs.forEach((x, i) => { const k = key(x, r.zs[i]), l = all.get(k); if (l) l.push(j, i); else all.set(k, [j, i]); }));
  const dir = (r, i) => { const a = Math.min(i, r.xs.length - 2), dx = r.xs[a + 1] - r.xs[a], dz = r.zs[a + 1] - r.zs[a], L = Math.hypot(dx, dz) || 1; return [dx / L, dz / L]; };
  const from = rows.map(() => 0), to = rows.map((r) => r.xs.length), pairs = new Map();   // pair -> its shared points [i, j, i, j, ...]
  rows.forEach((r, a) => r.xs.forEach((x, i) => {
    const z = r.zs[i], [ux, uz] = dir(r, i);
    for (let cx = -1; cx < 2; cx++) for (let cz = -1; cz < 2; cz++) {
      const l = all.get(key(x + cx * CELL, z + cz * CELL));
      if (l) for (let n = 0; n < l.length; n += 2) {
        const b = l[n], j = l[n + 1], q = rows[b], dx = q.xs[j] - x, dz = q.zs[j] - z;
        if (b <= a || Math.abs(q.ys[j] - r.ys[i]) > 1.8 || Math.abs(dx * ux + dz * uz) > STEP || Math.abs(dx * uz - dz * ux) > W) continue;
        const k = a * 4096 + b, t = pairs.get(k);
        if (t) t.push(i, j); else pairs.set(k, [i, j]);
      }
    }
  }));
  const PAD = 2;   // points: the cars at an end keep this much clear
  for (const [k, l] of pairs) {
    const a = Math.floor(k / 4096), b = k % 4096, span = (o, r) => {
      const v = l.filter((_, n) => n % 2 === o).filter((i, n) => i >= from[r] && i < to[r]);
      return v.length ? [Math.min(...v), Math.max(...v)] : null;
    };
    const still = l.some((_, n) => n % 2 === 0 && l[n] >= from[a] && l[n] < to[a] && l[n + 1] >= from[b] && l[n + 1] < to[b]);
    if (!still) continue;
    const [a0, a1] = span(0, a), [b0, b1] = span(1, b);
    const least = [[a1 + PAD - from[a], () => { from[a] = a1 + PAD; }], [to[a] - a0 + PAD, () => { to[a] = a0 - PAD; }], [b1 + PAD - from[b], () => { from[b] = b1 + PAD; }], [to[b] - b0 + PAD, () => { to[b] = b0 - PAD; }]]
      .sort((p, q) => p[0] - q[0])[0];
    least[1]();
  }
  rows.forEach((r, j) => {
    for (const k of ['xs', 'zs', 'ys']) r[k] = r[k].slice(from[j], Math.max(from[j], to[j]));
    r.off += from[j] * STEP;
  });
}

// The lanes the traffic drives in: { rows, rnd, hits }. landmarks/connector.js asks first, so that nothing it builds stands
// in one; the second call gets the same.
export function trafficRows(ctx) {
  if (ctx.trafficRows) return ctx.trafficRows;
  const H = ctx.heightAt, TR = ctx.terrain;
  const MW = ctx.ground?.MOTORWAY || { pad: 0, inner: 0 };
  let seed = 20240917;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

  // ---------------------------------------------------------------- lanes
  const inB = (x, z) => x > TR.x0 + 20 && x < TR.xMax - 20 && z > TR.z0 + 20 && z < TR.zMax - 20;
  const ways = ctx.world.roads.filter((r) => (r.kind === 'motorway' || r.kind === 'motorway_link') && r.pts.length >= 4 && !r.footway);
  const key = (x, z) => Math.round(x) + ',' + Math.round(z);
  const starts = new Map(), ends = new Map();
  const add = (m, k, r) => { const a = m.get(k); if (a) a.push(r); else m.set(k, [r]); };
  for (const r of ways) { const p = r.pts, n = p.length; add(starts, key(p[0], p[1]), r); add(ends, key(p[n - 2], p[n - 1]), r); }
  const lanesOf = (r) => r.lanes || (r.kind === 'motorway' ? Math.max(2, Math.round(r.width / 3.6)) : Math.max(1, Math.round(r.width / 3.5)));
  // Lane k (0 = median side) centre, signed offset to the LEFT of travel (shared motorway cross-section).
  const laneOff = (r, k) => {
    const n = lanesOf(r), lw = r.width / n;
    return (r.kind === 'motorway' ? r.width / 2 + MW.pad - MW.inner : r.width / 2) - lw * (k + 0.5);
  };
  const dirAt = (r, end) => {   // unit direction of the first (end = false) or last segment
    const p = r.pts, i = end ? p.length - 4 : 0, dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L = Math.hypot(dx, dz) || 1;
    return [dx / L, dz / L];
  };
  // the next (fwd) or previous way of r among cands: most lanes, then straightest
  const pick = (r, cands, fwd) => {
    let best = null, bs = -1e9;
    const d0 = dirAt(r, fwd);
    for (const q of cands) {
      const d1 = dirAt(q, !fwd), s = lanesOf(q) * 10 + d0[0] * d1[0] + d0[1] * d1[1];
      if (s > bs) { bs = s; best = q; }
    }
    return best;
  };
  const head = (r) => [r.pts[0], r.pts[1]], tail = (r) => [r.pts[r.pts.length - 2], r.pts[r.pts.length - 1]];
  const mainWays = new Set();
  // Walk a chain forward (fwd) or back from a way while ok(q), at most maxLen metres; returns the ways in order.
  const wlen = (r) => { let L = 0; const p = r.pts; for (let i = 0; i < p.length - 2; i += 2) L += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); return L; };
  function walkDir(r, fwd, ok, maxLen) {
    const out = [], seen = new Set([r]);
    for (let len = 0; len < maxLen;) {
      const c = ((fwd ? starts.get(key(...tail(r))) : ends.get(key(...head(r)))) || []).filter((q) => !seen.has(q) && ok(q));
      const q = c.length && pick(r, c, fwd);
      if (!q || !inB(...(fwd ? head(q) : tail(q)))) break;
      out.push(q); seen.add(q); r = q; len += wlen(q);
    }
    return out;
  }
  // Samples every STEP m along a list of consecutive ways: x, z, direction, the way.
  function sample(list) {
    const S = [];
    let acc = 0;
    for (const r of list) {
      const p = r.pts;
      for (let i = 0; i < p.length - 2; i += 2) {
        const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, L = Math.hypot(dx, dz);
        if (L < 1e-3) continue;
        const ux = dx / L, uz = dz / L;
        for (let g = Math.ceil(acc / STEP) * STEP; g < acc + L; g += STEP) S.push({ x: ax + ux * (g - acc), z: az + uz * (g - acc), ux, uz, r });
        acc += L;
      }
    }
    return S;
  }
  const at = (q, k) => { const o = laneOff(q.r, k); return [q.x + q.uz * o, q.z - q.ux * o]; };

  // seeds: the main-line way nearest (600, -700), and the nearest one running the other way
  const near = (r, x, z) => {
    let best = 1e18, dir = null;
    const p = r.pts;
    for (let i = 0; i < p.length - 2; i += 2) {
      const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / L2));
      const d = (p[i] + dx * t - x) ** 2 + (p[i + 1] + dz * t - z) ** 2;
      if (d < best) { best = d; dir = [dx, dz]; }
    }
    return { d: best, dir };
  };
  const mains = ways.filter((r) => r.kind === 'motorway');
  const byDist = mains.map((r) => ({ r, ...near(r, 600, -700) })).sort((a, b) => a.d - b.d);
  const seeds = [];
  if (byDist.length) {
    seeds.push(byDist[0]);
    const o = byDist.find((q) => q.dir[0] * byDist[0].dir[0] + q.dir[1] * byDist[0].dir[1] < 0);
    if (o) seeds.push(o);
  }
  const chains = [];
  for (const s of seeds) {
    const ok = (q) => q.kind === 'motorway' && !mainWays.has(q);
    const c = [...walkDir(s.r, false, ok, Infinity).reverse(), s.r, ...walkDir(s.r, true, ok, Infinity)];
    for (const r of c) mainWays.add(r);
    chains.push(c);
  }

  // Rows: raw lane polylines [{pts: [[x, z, y], ...], nb, k, ramp, ci, off}]. off is the distance along the chain
  // of the row's first point, used to line up the stop-and-go waves across neighbouring lanes.
  const raw = [], usedJoin = new Set();
  const isMain = new Set();   // nodes where a main-line way starts or ends
  const chainNodes = chains.map((c) => {
    const s = new Set();
    for (const r of c) { s.add(key(...head(r))); s.add(key(...tail(r))); }
    for (const n of s) isMain.add(n);
    return s;
  });
  const wdir = (r) => { const [ax, az] = head(r), [bx, bz] = tail(r), L = Math.hypot(bx - ax, bz - az) || 1; return [(bx - ax) / L, (bz - az) / L]; };
  // Road height under a lane point, as ground.js draws the road. A motorway or ramp rides only its own bridge deck,
  // which also reaches over the ways that meet the bridge end to end (its approaches), and nobody else's: under a
  // street deck or a lid it stays down on the terrain. Streets ride any deck (surfaceAt).
  const surfaceAt = ctx.ground?.surfaceAt, visibleAt = ctx.ground?.visibleAt, feet = ctx.ground?.feet;
  const deckOf = new Map((ctx.ground?.decks || []).map((d) => [d.id, d]));
  const inRing = (x, z, r) => {
    let c = false;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      if ((r[i + 1] > z) !== (r[j + 1] > z) && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
    }
    return c;
  };
  const ownDecks = new Map();   // way -> the decks it rides: its own bridge's, or the bridges it meets end to end
  const decksOf = (r) => {
    let a = ownDecks.get(r);
    if (a) return a;
    a = [];
    const ns = [key(...head(r)), key(...tail(r))];
    for (const q of [r, ...ns.flatMap((n) => [...(starts.get(n) || []), ...(ends.get(n) || [])])]) {
      const d = q.bridge && deckOf.get(q.id);
      if (d && !a.includes(d)) a.push(d);
    }
    ownDecks.set(r, a);
    return a;
  };
  // yOwn: the last height came from the way's own deck (smoothing below never lets a car sink into it).
  let yOwn = 0;
  // The ribbon as it is drawn where it is within 0.6 m under or 2.3 m over (laid flat over the ground, which went down under
  // it), 4 m on a raised way (layer 1 and up: a bridge's approach, level with its deck over the ground falling away).
  const drawn = (x, z, y, r) => { const f = feet ? feet(x, z, y + (r.layer > 0 ? 4 : 2.3)) : -Infinity; return f > y - 0.6 ? f : y; };
  const yOf = (q, x, z) => {
    yOwn = 0;
    if (!/^motorway/.test(q.r.kind)) return drawn(x, z, (q.r.bridge ? b17At(x, z) : null) ?? (surfaceAt ? surfaceAt(x, z) : H(x, z)), q.r);
    for (const d of decksOf(q.r)) if (inRing(x, z, d.ring)) { yOwn = 1; return d.heightAt(x, z); }   // the drawn point, not the centreline
    const h = H(x, z), v = visibleAt ? visibleAt(x, z) : h;
    return drawn(x, z, hasLane(q.r.id) ? laneAt(q.r.id, x, z, h) : v > h + 1 ? h : v, q.r);
  };
  // Every sample of both chains (every other one), for keeping ramp lanes off the main-line lanes beside them.
  const SS = [];
  // A joined way's lane points, clamped so they stay outside main lane kOf(m) of the main-line sample m beside them
  // (only samples running the same way count): never further left than it for a ramp on the right (side -1), never
  // further right for a branch on the left (side +1).
  const joined = (list, kk, kOf, side = -1) => {
    const out = [];
    for (const q of sample(list)) {
      if (!inB(q.x, q.z)) continue;
      const k2 = Math.min(kk, lanesOf(q.r) - 1);
      let [x, z] = at(q, k2);
      let best = null, bd = 1600;   // nearest main sample within 40 m
      for (const m of SS) {
        if (m.ux * q.ux + m.uz * q.uz < 0.3) continue;
        const d = (m.x - x) ** 2 + (m.z - z) ** 2;
        if (d < bd) { bd = d; best = m; }
      }
      // a flyover runs on another level than the main line under or beside it: never clamp it (a ramp on the viaduct's own
      // deck, where it leaves the main line at its level, is: unclamped it cut across the lanes beside it)
      if (best && Math.abs(yOf(q, x, z) - yOf(best, best.x, best.z)) < 2) {
        const m = best, lat = (x - m.x) * m.uz - (z - m.z) * m.ux, o = laneOff(m.r, kOf(m));   // also fine past the last lane
        // only over the carriageway itself: a ramp beyond its far edge (in the median, say) is left alone
        const edge = m.r.width / 2 + (m.r.kind === 'motorway' ? MW.pad : 0) + 2;
        if (side < 0 ? lat > o && lat < edge : lat < o && lat > -edge) { x = m.x + m.uz * o; z = m.z - m.ux * o; }
      }
      out.push([x, z, yOf(q, x, z), yOwn]);
    }
    return out;
  };
  // Streets that ramps start or end on, by vertex, so a ramp row can carry on 50 m along the street: cars then fade in
  // and out away from the ramp terminal, among the street's own traffic, not at the signal.
  const STREET = new Set(['trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']);
  const streetAt = new Map();
  for (const r of ctx.world.roads) {
    if (!STREET.has(r.kind) || r.footway || r.tunnel) continue;
    for (let i = 0; i < r.pts.length; i += 2) add(streetAt, key(r.pts[i], r.pts[i + 1]), [r, i]);
  }
  // Lane points along the street at node n for 50 m: leaving it (exit, fwd) or arriving at it (entry). d is the
  // ramp's direction at the node; the street direction that turns right from (or into) the ramp wins.
  const STREET_LEN = 50;
  function streetExt(n, d, fwd) {
    let best = null, bs = -1e9;
    for (const [r, i] of streetAt.get(n) || []) {
      for (const s of [2, -2]) {
        if (r.oneway && (s > 0) !== fwd) continue;   // oneway: only the way's own direction
        const j = i + s;
        if (j < 0 || j >= r.pts.length) continue;
        // a: street direction of travel at the node (leaving it when fwd, arriving at it when not)
        let ax = r.pts[j] - r.pts[i], az = r.pts[j + 1] - r.pts[i + 1];
        if (!fwd) { ax = -ax; az = -az; }
        const L = Math.hypot(ax, az) || 1;
        ax /= L; az /= L;
        // right of the ramp's direction is (-dz, dx): turning right out of an exit, or arriving from the ramp's left
        const sc = ax * d[0] + az * d[1] + 0.5 * (fwd ? ax * -d[1] + az * d[0] : ax * d[1] - az * d[0]);
        if (sc > bs) { bs = sc; best = [r, i, s]; }
      }
    }
    if (!best) return [];
    const [r, i, s] = best, p = r.pts, out = [];
    const off = r.oneway ? Math.max(0, r.width / 2 - 1.8) : r.width / 4;   // the right-hand lane
    let acc = 0;
    for (let a = i; a + s >= 0 && a + s < p.length && acc < STREET_LEN; a += s) {
      const dx = p[a + s] - p[a], dz = p[a + s + 1] - p[a + 1], L = Math.hypot(dx, dz);
      if (L < 1e-3) continue;
      // travel direction: along the walk when fwd, against it when arriving
      const ux = (fwd ? dx : -dx) / L, uz = (fwd ? dz : -dz) / L;
      for (let g = acc === 0 ? STEP : Math.ceil(acc / STEP) * STEP; g < acc + L && g <= STREET_LEN; g += STEP) {
        const t = (g - acc) / L, q = { x: p[a] + dx * t, z: p[a + 1] + dz * t, ux, uz, r };
        const x = q.x - uz * off, z = q.z + ux * off;
        out.push([x, z, yOf(q, x, z), yOwn]);
      }
      acc += L;
    }
    return fwd ? out : out.reverse();
  }
  // The join walk filter: ways not yet carrying this lane, wide enough, not doubling back against the chain, and not
  // touching the other carriageway (that is a U-turn through the ramps). The walk also stops at any main-line node.
  const joinOk = (kk, ci, dir) => (q) => !mainWays.has(q) && lanesOf(q) > kk && !usedJoin.has(q.id + ':' + kk)
    && wdir(q)[0] * dir[0] + wdir(q)[1] * dir[1] > -0.5
    && chainNodes.every((s, c2) => c2 === ci || (!s.has(key(...head(q))) && !s.has(key(...tail(q)))));
  const claim = (list, kk) => { for (const q of list) usedJoin.add(q.id + ':' + kk); };

  // Lane topology. Each chain is cut into segments of constant lane count. At every cut, lanes are added or dropped
  // on the side the joining ramp or branch lies on: on the right the outside lanes start or end there; on the left
  // (the I-75 / I-85 splits and merges) the median-side lanes do, and the other lanes shift across one index per lane.
  const links = ways.filter((r) => !mainWays.has(r));
  // The ramp or branch at a cut: a way that begins (exit) or ends (entry) within 45 m of the chain point m and leaves
  // or joins in the chain's direction, preferring the one whose lane count matches the change. OSM often splits the
  // ramp off a little past the node where the lane count changes, so a search beats an exact node match.
  const ids = new Set(ways.map((r) => r.id));
  const cutHere = (q, exit) => { const [a, n = 0] = q.id.split('~'); return exit ? +n > 0 : ids.has(`${a}~${+n + 1}`); };   // one way cut in two where its bridge starts (tools/bake.py)
  function branchAt(m, exit, ci, d) {
    const ok = joinOk(0, ci, [m.ux, m.uz]);
    let best = null, bs = -1e9;
    for (const q of links) {
      const [px, pz] = exit ? head(q) : tail(q), dist = Math.hypot(px - m.x, pz - m.z);
      if (dist > 45 || cutHere(q, exit) || !ok(q)) continue;
      const qd = dirAt(q, !exit);
      if (qd[0] * m.ux + qd[1] * m.uz < 0.5) continue;
      if (Math.abs(yOf({ r: q }, px, pz) - yOf(m, m.x, m.z)) > 4) continue;   // a flyover beside the split, not its branch
      const s = -10 * Math.abs(lanesOf(q) - d) - dist * 0.2;
      if (s > bs) { bs = s; best = q; }
    }
    if (!best) return null;
    // the side it lies on about 56 m from the junction: +1 left (median side), -1 right
    const Q = sample(exit ? [best, ...walkDir(best, true, ok, 80)] : [...walkDir(best, false, ok, 80).reverse(), best]);
    if (Q.length < 4) return null;
    const p = exit ? Q[Math.min(Q.length - 1, 14)] : Q[Math.max(0, Q.length - 15)];
    return { q: best, side: (p.x - m.x) * m.uz - (p.z - m.z) * m.ux > 0 ? 1 : -1 };
  }
  const SC = chains.map((c) => sample(c).filter((q) => inB(q.x, q.z)));
  const runs = [];
  for (let ci = 0; ci < chains.length; ci++) {
    const S = SC[ci];
    if (S.length < 30) continue;
    for (let i = 0; i < S.length; i += 2) SS.push(S[i]);
    let uz = 0;
    for (const q of S) uz += q.uz;
    const nb = uz < 0;   // runs north overall
    const segs = [];
    for (let i = 0; i < S.length;) {
      const n = lanesOf(S[i].r);
      let j = i;
      while (j + 1 < S.length && lanesOf(S[j + 1].r) === n) j++;
      segs.push({ i, j, n });
      i = j + 1;
    }
    // cut c sits between segs c and c + 1: d lanes added (> 0) or dropped (< 0), on side (+1 left, -1 right)
    const cuts = [];
    for (let c = 0; c + 1 < segs.length; c++) {
      const d = segs[c + 1].n - segs[c].n, exit = d < 0, b = branchAt(S[exit ? segs[c].j : segs[c + 1].i], exit, ci, Math.abs(d));
      cuts.push({ d, side: b ? b.side : -1, q: b && b.q });
    }
    // where lane k of seg c goes in seg c + 1 (-1: it leaves at the cut)
    const nextK = (c, k) => {
      const { d, side } = cuts[c];
      if (d >= 0) return side > 0 ? k + d : k;
      return side > 0 ? (k < -d ? -1 : k + d) : (k < segs[c + 1].n ? k : -1);
    };
    for (let s = 0; s < segs.length; s++) {
      const fed = new Set();
      if (s > 0) for (let k = 0; k < segs[s - 1].n; k++) fed.add(nextK(s - 1, k));
      for (let k0 = 0; k0 < segs[s].n; k0++) {
        if (fed.has(k0)) continue;   // a lane already running from the segment before
        const parts = [];
        let k = k0, t = s;
        for (;;) {
          parts.push([segs[t].i, segs[t].j, k]);
          if (t + 1 >= segs.length) break;
          const k2 = nextK(t, k);
          if (k2 < 0) break;
          k = k2; t++;
        }
        runs.push({ ci, S, nb, parts, pre: [], post: [], preWay: null, postWay: null,
          // the joining lane at each end: the cut, the branch lane kk, and the main lane the branch must stay outside of
          start: s > 0 && cuts[s - 1].q ? { cut: cuts[s - 1], kk: cuts[s - 1].side > 0 ? k0 : k0 - segs[s - 1].n, kc: cuts[s - 1].side > 0 ? k0 - cuts[s - 1].d : k0 } : null,
          end: t + 1 < segs.length && cuts[t].q ? { cut: cuts[t], kk: cuts[t].side > 0 ? k : k - segs[t + 1].n, kc: cuts[t].side > 0 ? k + cuts[t].d : k } : null });
      }
    }
  }
  function join(run, exit) {
    const e = exit ? run.end : run.start;
    if (!e) return;
    const { cut, kk, kc } = e, m = run.S[exit ? run.parts[run.parts.length - 1][1] : run.parts[0][0]];
    const ok = joinOk(kk, run.ci, [m.ux, m.uz]);
    if (kk < 0 || !ok(cut.q)) return;
    const walk = walkDir(cut.q, exit, ok, JOIN_MAX), list = exit ? [cut.q, ...walk] : [...walk.reverse(), cut.q];
    claim(list, kk);
    run[exit ? 'post' : 'pre'] = joined(list, kk, () => kc, cut.side);
    run[exit ? 'postWay' : 'preWay'] = exit ? list[list.length - 1] : list[0];
  }
  // Exits first, so a lane that really ends at an exit gets it before an entry lane can claim the same ramp.
  for (const run of runs) join(run, true);
  for (const run of runs) join(run, false);
  // Street bridges over the motorway, sampled every 2 m on an 8 m grid. A lane that starts or ends with no ramp (a
  // lane drop) is moved to start or end just past the nearest bridge within 80 m, so its cars fade in or out under
  // the deck instead of in the open carriageway.
  const gk = (x, z) => Math.floor(x / 8) + ',' + Math.floor(z / 8), bgrid = new Map();
  for (const r of ctx.world.roads) {
    if (!r.bridge || !STREET.has(r.kind)) continue;
    const p = r.pts;
    for (let i = 0; i < p.length - 2; i += 2) {
      const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L = Math.hypot(dx, dz);
      for (let g = 0; g <= L; g += 2) { const x = p[i] + (dx * g) / L, z = p[i + 1] + (dz * g) / L; add(bgrid, gk(x, z), [x, z]); }
    }
  }
  const underBridge = (q) => (bgrid.get(gk(q.x, q.z)) || []).some((b) => (b[0] - q.x) ** 2 + (b[1] - q.z) ** 2 < 25)
    || [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([a, c]) => (bgrid.get(gk(q.x + a * 5, q.z + c * 5)) || []).some((b) => (b[0] - q.x) ** 2 + (b[1] - q.z) ** 2 < 25));
  const bridgeNear = (S, t0) => {
    for (let d = 0; d <= 20; d++) for (const t of [t0 + d, t0 - d]) if (t >= 0 && t < S.length && underBridge(S[t])) return t;
    return -1;
  };
  for (const run of runs) {
    const { S, parts } = run, main = [], p0 = parts[0], p1 = parts[parts.length - 1];
    if (!run.pre.length && p0[0] > 0) { const b = bridgeNear(S, p0[0]); if (b >= 0) p0[0] = Math.max(0, Math.min(p0[1], b - 4)); }
    if (!run.post.length && p1[1] < S.length - 1) { const b = bridgeNear(S, p1[1]); if (b >= 0) p1[1] = Math.min(S.length - 1, Math.max(p1[0], b + 4)); }
    let kLong = 0, nLong = -1;
    for (const [i, j, k] of parts) {
      for (let t = i; t <= j; t++) { const [x, z] = at(S[t], k); main.push([x, z, yOf(S[t], x, z), yOwn]); }
      if (j - i > nLong) { nLong = j - i; kLong = k; }
    }
    const sPre = run.preWay ? streetExt(key(...head(run.preWay)), dirAt(run.preWay, false), false) : [];
    const sPost = run.postWay ? streetExt(key(...tail(run.postWay)), dirAt(run.postWay, true), true) : [];
    const pts = sPre.concat(run.pre, main, run.post, sPost);
    if (pts.length * STEP > 120) raw.push({ pts, nb: run.nb, k: kLong, ramp: false, ci: run.ci, off: (parts[0][0] - run.pre.length - sPre.length) * STEP });
  }
  // Ramps whose main line keeps its lane count carry no lane row: give each one a single-lane row of its
  // own (the right-hand lane), at about half the main line's density. It starts on the street or at the diverge and
  // ends on the street or at the merge, kept just right of the main line's last lane there.
  // Every lane point so far, on an 8 m grid. Two OSM ramps sometimes run side by side or beside a joined lane, and
  // the clamp puts them in the same place, so a ramp row is cut where it comes within 3.3 m of another row.
  const grid = new Map();
  const addPts = (pts) => { for (const p of pts) add(grid, gk(p[0], p[1]), p); };
  const clear = (p) => {
    const cx = Math.floor(p[0] / 8), cz = Math.floor(p[1] / 8);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      for (const q of grid.get((cx + dx) + ',' + (cz + dz)) || []) if ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 < 11 && Math.abs(q[2] - p[2]) < 3) return false;
    }
    return true;
  };
  for (const rw of raw) addPts(rw.pts);
  const free = (q) => { for (let kk = 0; kk < lanesOf(q); kk++) if (usedJoin.has(q.id + ':' + kk)) return false; return true; };
  for (const r0 of links) {
    if (!free(r0)) continue;
    // walk back to where the ramp starts and forward to where it ends, stopping at the main line
    const back = walkDir(r0, false, (q) => !mainWays.has(q) && free(q) && !isMain.has(key(...tail(q))), JOIN_MAX);
    const list = [...back.reverse(), r0, ...walkDir(r0, true, (q) => !mainWays.has(q) && free(q) && !isMain.has(key(...head(q))), JOIN_MAX)];
    const first = list[0];
    claim(list, 0);
    const last = list[list.length - 1];
    const pts = streetExt(key(...head(first)), dirAt(first, false), false)
      .concat(joined(list, 99, (m) => lanesOf(m.r)), streetExt(key(...tail(last)), dirAt(last, true), true));
    const pieces = [[]];
    for (const p of pts) if (clear(p)) pieces[pieces.length - 1].push(p); else if (pieces[pieces.length - 1].length) pieces.push([]);
    for (const pc of pieces) if (pc.length * STEP > 120) { raw.push({ pts: pc, nb: false, k: -1, ramp: true, ci: -1, off: 0 }); addPts(pc); }
  }
  // A row that ends where another begins (a ramp row up to the ramp a lane row joins from, the walks stop at a claimed
  // way) carries on as that row: else its cars shrink away at the joint and the next row's grow out of it 30 m on.
  for (let again = true; again;) {
    again = false;
    for (const a of raw) {
      const e = a.pts[a.pts.length - 1], f = a.pts[a.pts.length - 2];
      const b = raw.find((q) => q !== a && Math.hypot(q.pts[0][0] - e[0], q.pts[0][1] - e[1]) < 6 && Math.abs(q.pts[0][2] - e[2]) < 1.5
        && (q.pts[1][0] - q.pts[0][0]) * (e[0] - f[0]) + (q.pts[1][1] - q.pts[0][1]) * (e[1] - f[1]) > 0.7 * STEP * STEP);
      if (!b) continue;
      const pts = a.pts.concat(b.pts);
      Object.assign(a, b.ramp ? { pts } : { ...b, pts, off: b.off - a.pts.length * STEP });   // a lane row keeps its own wave
      raw.splice(raw.indexOf(b), 1);
      again = true;
      break;
    }
  }
  // The point of each chain nearest the 5th Street bridge: the waves line up exactly there and closely elsewhere.
  const cRef = SC.map((S) => { let bi = 0, bd = 1e18; S.forEach((q, i) => { const d = (q.x - 600) ** 2 + (q.z + 250) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi * STEP; });
  const phi0 = chains.map(() => rnd() * TAU);

  // A deck the row passes under (its top 2 m or more above the road) that leaves less than LOW_CLEAR from the road
  // to its underside (top - UNDER) cuts the row there, with 12 m either side: the cars of both pieces fade out
  // and in under it instead of driving through the slab. Trucks are 4.0 m tall. Only where ground.js builds a deck
  // lower than the real one (the Spring-Techwood Connector over the NB lanes, a viaduct that in reality starts at
  // Spring St, z 684) or the floor under it is not carved (some ramps far off campus).
  const LOW_CLEAR = 4.1, UNDER = 1.2 + 0.7;   // slab plus the usual girders the landmarks hang under a deck
  const dks = (ctx.ground?.decks || []).map((d) => ({ d, bb: d.ring.reduce((b, v, i) => { const k = i & 1; b[k] = Math.min(b[k], v); b[k + 2] = Math.max(b[k + 2], v); return b; }, [Infinity, Infinity, -Infinity, -Infinity]) }));
  const lowDeck = (x, y, z) => dks.find(({ d, bb }) => x >= bb[0] && x <= bb[2] && z >= bb[1] && z <= bb[3] && inRing(x, z, d.ring)
    && (() => { const top = d.heightAt(x, z); return top - y >= 2 && top - UNDER - y < LOW_CLEAR; })())?.d;
  // Every low-deck sample, for the snapshot tool: [x, z, deck id, clearance under the girders].
  const lowCuts = (window.__highway = { lowCuts: [] }).lowCuts;
  // Smooth (rounds off the jogs between ways and the ramp joins). Heights get a 5-sample (+-8 m) median first, so one
  // bad sample (a deck edge, a lid) cannot make a car jump; on the way's own deck the smoothed height never drops under
  // the deck (smoothing toward the approach left cars 1 m into the slab). The low-deck test runs on the smoothed
  // heights (smoothing can pull a row down under a crossing deck), then the pieces are resampled at exactly STEP.
  const rows = [], cut = [];
  const med = (a) => a.map((_, i) => { const w = a.slice(Math.max(0, i - 2), i + 3).sort((p, q) => p - q); return w[w.length >> 1]; });
  for (const rw of raw) {
    let xs = rw.pts.map((p) => p[0]), zs = rw.pts.map((p) => p[1]), ys = med(rw.pts.map((p) => p[2]));
    for (let pass = 0; pass < 2; pass++) {
      const sm = (a) => a.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - 3); j <= Math.min(a.length - 1, i + 3); j++) { s += a[j]; n++; } return s / n; });
      xs = sm(xs); zs = sm(zs); ys = sm(ys);
    }
    ys = ys.map((y, i) => (rw.pts[i][3] ? Math.max(y, rw.pts[i][2]) : y));
    // Off the decks, smoothing only rounds off jogs: a height never drops under the terrain or rises more than 0.3 m
    // over the surface the row rides there (steep ramps under Ted Turner Dr and far off campus sank or floated 1-2 m).
    // A deck within 2 m of the car (one it may be on) is left alone; one 2 m or more above it is a bridge it runs under.
    ys = ys.map((y, i) => {
      const x = xs[i], z = zs[i];
      if (rw.pts[i][3] || dks.some(({ d, bb }) => x >= bb[0] && x <= bb[2] && z >= bb[1] && z <= bb[3] && inRing(x, z, d.ring) && d.heightAt(x, z) - y < 2)) return y;
      const h = H(x, z);
      return Math.min(Math.max(y, h), Math.max(h, rw.pts[i][2]) + 0.3);
    });
    const bad = xs.map((x, i) => {
      const d = !rw.pts[i][3] && lowDeck(x, ys[i], zs[i]);
      if (d) lowCuts.push([+x.toFixed(1), +zs[i].toFixed(1), d.id, +(d.heightAt(x, zs[i]) - UNDER - ys[i]).toFixed(2)]);
      return !!d;   // (Auburn and Edgewood Avenues run under the viaduct's decks, so the lanes go on over them)
    });
    for (let i = 0; i < bad.length;) {
      if (bad.slice(Math.max(0, i - 3), i + 4).some(Boolean)) { i++; continue; }
      let j = i;
      while (j < bad.length && !bad.slice(Math.max(0, j - 3), j + 4).some(Boolean)) j++;
      if ((j - i) * STEP > 120 || (i === 0 && j === bad.length)) cut.push({ rw, xs: xs.slice(i, j), zs: zs.slice(i, j), ys: ys.slice(i, j), off: rw.off + i * STEP });
      i = j;
    }
  }
  endApart(cut);
  for (const { rw, xs, zs, ys, off } of cut) {
    const P = [];
    let acc = 0, next = 0;
    for (let i = 0; i < xs.length - 1; i++) {
      const dx = xs[i + 1] - xs[i], dz = zs[i + 1] - zs[i], L = Math.hypot(dx, dz);
      while (next <= acc + L) { const t = L > 0 ? (next - acc) / L : 0; P.push(xs[i] + dx * t, ys[i] + (ys[i + 1] - ys[i]) * t, zs[i] + dz * t); next += STEP; }
      acc += L;
    }
    const n = P.length / 3;
    const Lr = Math.floor(((n - 2) * STEP) / SLOT) * SLOT;
    if (Lr < 10 * SLOT) continue;
    const K = (TAU * Math.max(1, Math.round(Lr / LAMBDA))) / Lr, D = rnd() * Lr;
    // Wave phase: the same function of distance along the chain for every lane of a carriageway (plus a little jitter),
    // so a jam covers the whole road; ramps get their own.
    const P0 = rw.ramp ? rnd() * TAU : (phi0[rw.ci] + K * (D + off - cRef[rw.ci]) + (rnd() - 0.5) * 0.6) % TAU;
    rows.push({ P, n, Lr, nb: rw.nb, k: rw.k, hov: rw.k === 0, ramp: rw.ramp, K, vf: 0.96 + rnd() * 0.08, D, P0, lap: 0 });
  }
  window.__highway.rows = rows;   // (for the snapshot tool too)
  // Does a car in one of the lanes touch the line from a to b, r metres thick and from y0 to y1 high?
  const near8 = new Map();
  rows.forEach((r) => { for (let i = 0; i < r.n; i++) { const [x, y, z] = r.P.slice(i * 3, i * 3 + 3), k = Math.floor(x / 8) * 4096 + Math.floor(z / 8), l = near8.get(k); if (l) l.push(x, y, z); else near8.set(k, [x, y, z]); } });
  const hits = (ax, az, bx, bz, rad, y0, y1) => {
    const R = rad + CAR_HALF, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, m = R + 2;   // (m: samples are STEP apart)
    for (let i = Math.floor((Math.min(ax, bx) - m) / 8); i <= Math.floor((Math.max(ax, bx) + m) / 8); i++) for (let j = Math.floor((Math.min(az, bz) - m) / 8); j <= Math.floor((Math.max(az, bz) + m) / 8); j++) {
      const l = near8.get(i * 4096 + j);
      if (l) for (let k = 0; k < l.length; k += 3) {
        if (l[k + 1] + 0.4 > y1 || l[k + 1] + 1.6 < y0) continue;
        const u = Math.max(0, Math.min(1, ((l[k] - ax) * dx + (l[k + 2] - az) * dz) / L2));
        if (Math.hypot(ax + dx * u - l[k], az + dz * u - l[k + 2]) < R) return true;
      }
    }
    return false;
  };
  grid.clear(); bgrid.clear(); streetAt.clear();   // (hits keeps this function's scope alive)
  for (const [k, l] of near8) near8.set(k, l.slice());   // (without the room to grow)
  ctx.on('region', ({ n }) => { if (n === 0) near8.clear(); });   // hits is asked while things are put up, downtown's (n 0) last: on a phone the east side can come first
  return (ctx.trafficRows = { rows, rnd, hits });
}

export async function init(ctx) {
  const look = ctx.look, { rows, rnd } = trafficRows(ctx), NR = rows.length;
  if (!NR) return;
  const TW = Math.max(...rows.map((r) => r.n));
  const tex = new Float32Array(TW * NR * 4);
  rows.forEach((r, j) => {
    for (let i = 0; i < TW; i++) {
      const ii = Math.min(i, r.n - 1), o = (j * TW + i) * 4;
      tex[o] = r.P[ii * 3]; tex[o + 1] = r.P[ii * 3 + 1] + 0.06; tex[o + 2] = r.P[ii * 3 + 2]; tex[o + 3] = 1;
    }
  });
  const dtex = new THREE.DataTexture(tex, TW, NR, THREE.RGBAFormat, THREE.FloatType);
  dtex.magFilter = dtex.minFilter = THREE.NearestFilter;
  dtex.needsUpdate = true;
  dtex.onUpdate = () => { dtex.image.data = dtex.onUpdate = null; };

  // ---------------------------------------------------------------- models (facing -z, metres)
  // Each part: box bounds, faces kept (no hidden bottoms), colour, tint (1 takes the instance colour, 2 only on a
  // coach), glow (1 headlamp, 2 tail lamp), and a per-vertex flag function (see the vertex shader).
  const V3 = THREE.Vector3;
  function model(parts) {
    const pos = [], nor = [], col = [], kk = [], idx = [];
    const FACES = { '+x': [0, 1], '-x': [0, -1], '+y': [1, 1], '-y': [1, -1], '+z': [2, 1], '-z': [2, -1] };
    for (const p of parts) {
      const [x0, x1, y0, y1, z0, z1] = p.b, lo = [x0, y0, z0], hi = [x1, y1, z1];
      for (const f of p.faces.match(/[+-][xyz]/g)) {
        const [ax, sg] = FACES[f], u = (ax + 1) % 3, v = (ax + 2) % 3;
        const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => {
          const c = [0, 0, 0];
          c[ax] = sg > 0 ? hi[ax] : lo[ax]; c[u] = a ? hi[u] : lo[u]; c[v] = b ? hi[v] : lo[v];
          return c;
        });
        const flags = corners.map((c) => (p.flag ? p.flag(c) : [0, 0]));
        const vs = corners.map((c) => new V3(...c));
        const nrm = new V3().subVectors(vs[2], vs[0]).cross(new V3().subVectors(vs[3], vs[1])).normalize();
        const out = [0, 0, 0]; out[ax] = sg;
        const order = nrm.dot(new V3(...out)) < 0 ? [3, 2, 1, 0] : [0, 1, 2, 3];
        if (order[0] === 3) nrm.negate();
        const tint = p.tint || 0, c = look.linV(p.col), base = pos.length / 3;
        for (const i of order) {
          pos.push(...corners[i]); nor.push(nrm.x, nrm.y, nrm.z); col.push(c.x, c.y, c.z);
          kk.push(tint, p.glow || 0, flags[i][0], flags[i][1]);
        }
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(kk, 4));
    g.setIndex(idx);
    return g;
  }
  const GL = '#2A3138', TY = '#1C1C1E', SH = '#141416', LAMP = '#F4F0E0', TAIL = '#B0201A';
  // Truck / coach: 40 triangles, built 10 m long (nose at z -5). The shader stretches it to the vehicle's length:
  // vertices with z < 0 stay with the nose, the rest go with the tail (aK.z = 1).
  // aK.w: 1 truck cab only, 2 coach only, 3 cargo-box front (moves up to the nose on a coach), 4 contact shadow and wheels.
  const hv = (w) => (c) => [c[2] > 0 ? 1 : 0, typeof w === 'function' ? w(c) : w];
  const heavyGeo = model([
    { b: [-1.35, 1.35, 0.03, 0.03, -5, 5.3], faces: '+y', col: SH, flag: hv(4) },
    { b: [-1.15, 1.15, 0.02, 0.6, -4.6, 4.5], faces: '+x-x', col: TY, flag: hv(4) },
    { b: [-1.2, 1.2, 0.45, 3.0, -5, -2.6], faces: '+x-x+y-z', col: '#FFFFFF', tint: 1, flag: hv(1) },
    { b: [-1.05, 1.05, 1.75, 2.75, -5.03, -5.03], faces: '-z', col: GL, flag: hv(1) },
    { b: [-1.28, 1.28, 0.6, 4.0, -2.4, 5], faces: '+x-x+y+z-z', col: '#E6E6E2', tint: 2, flag: hv((c) => (c[2] < 0 ? 3 : 0)) },
    { b: [-1.3, 1.3, 1.75, 2.85, -4.75, 4.2], faces: '+x-x-z', col: GL, flag: hv(2) },
    { b: [-1.05, -0.7, 0.7, 0.95, -5.05, -5.05], faces: '-z', col: LAMP, glow: 1, flag: hv(0) },
    { b: [0.7, 1.05, 0.7, 0.95, -5.05, -5.05], faces: '-z', col: LAMP, glow: 1, flag: hv(0) },
    { b: [-1.15, -0.85, 0.75, 1.0, 5.05, 5.05], faces: '+z', col: TAIL, glow: 2, flag: hv(0) },
    { b: [0.85, 1.15, 0.75, 1.0, 5.05, 5.05], faces: '+z', col: TAIL, glow: 2, flag: hv(0) },
  ]);

  // Light on the road: 12 triangles. A warm pool from the front bumper forward and a short red one behind the rear
  // bumper, brightest along the middle (aK.x), nothing at the edges. aK.z: the end of the vehicle it hangs on.
  function poolGeo() {
    const pos = [], col = [], kk = [], idx = [];
    const strip = (dir, hex, rows) => rows.forEach(([z, a, w], i) => {
      const c = look.linV(hex), b = pos.length / 3;
      for (const x of [-w, 0, w]) { pos.push(x, 0.02, dir * z); col.push(c.x, c.y, c.z); kk.push(x ? 0 : a, 3, dir, 0); }
      if (i) for (const k of [0, 1]) { const q = [b - 3 + k, b - 2 + k, b + 1 + k, b + k]; if (dir > 0) q.reverse(); idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
    });
    strip(-1, '#FFA030', [[0, 0.1, 1.0], [2.5, 0.2, 1.5], [9, 0, 1.8]]);
    strip(1, '#FF2A18', [[0, 0.14, 1.1], [1.8, 0, 1.2]]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(kk, 4));
    g.setIndex(idx);
    return g;
  }

  // ---------------------------------------------------------------- vehicles
  const colTotal = COLS.reduce((s, c) => s + c[1], 0);
  const pickCol = () => { let t = rnd() * colTotal; for (const [h, w] of COLS) if ((t -= w) <= 0) return h; return COLS[0][0]; };
  const VE = [];   // per vehicle, in row order: [row, s0, type, length (a car: scale, a truck: metres), r, g, b, height scale, hash]
  rows.forEach((r, j) => {
    r.v0 = VE.length;
    const n = Math.round(r.Lr / SLOT), heavyOK = r.k >= 4;
    for (let i = 0; i < n;) {
      const u = rnd();
      let ht = 0;
      if (r.hov && u < 0.012) ht = 6;
      else if (heavyOK && u < 0.05) ht = u < 0.03 ? 4 : 5;
      if (ht && i + HEAVY[ht][0] <= n) {
        const [m, sy, len] = HEAVY[ht], c = look.linV(ht === 6 ? (rnd() < 0.6 ? '#E8E8E4' : '#DADDE2') : CAB_COLS[Math.floor(rnd() * CAB_COLS.length)]);
        VE.push([j, (i + (m - 1) / 2) * SLOT, ht, len, c.x, c.y, c.z, sy, rnd()]);
        i += m;
        continue;
      }
      const ty = pickCarType(rnd()), c = look.linV(pickCol()), jl = 1 + (rnd() - 0.5) * 0.06;
      VE.push([j, i * SLOT + (rnd() - 0.5) * 0.8, ty, jl, c.x, c.y, c.z, 1, rnd()]);
      i++;
    }
    r.v1 = VE.length;
  });
  // vPick: a lower quality draws only the vehicles below its share, evenly spread.
  const NV = VE.length, VW = 512, vS = new Float32Array(NV), vHash = new Float32Array(NV), vPick = new Float32Array(NV), vTruck = new Uint8Array(NV), veh = new Float32Array(VW * 2 * Math.ceil(NV / VW) * 4);
  VE.forEach((v, i) => { vS[i] = v[1]; vTruck[i] = v[2] > 3 ? 1 : 0; vHash[i] = v[8]; vPick[i] = rnd(); veh.set(v.slice(0, 8), i * 8); });
  const vtex = new THREE.DataTexture(veh, VW * 2, Math.ceil(NV / VW), THREE.RGBAFormat, THREE.FloatType);
  vtex.magFilter = vtex.minFilter = THREE.NearestFilter;
  vtex.needsUpdate = true;

  // ---------------------------------------------------------------- material
  // uL[row] = (D distance travelled, wave phase, wave amplitude A, -), uR[row] = (ring length, K, W, speed V).
  const uL = { value: rows.map(() => new THREE.Vector4()) };
  const uR = { value: rows.map(() => new THREE.Vector4()) };
  const cars = carGeometries();
  const opts = {
    vertexColors: true,
    polygonOffset: [0, -2],       // no slope factor: it would pull faces seen edge-on through the body
    blending: THREE.NoBlending,   // opaque; three then compiles one program for this material and the pools' additive one
    uniforms: { uL, uR, uTex: { value: dtex }, uVeh: { value: vtex }, ...cars.uniforms },
    vertexPars: /* glsl */ `
${CAR_PARS}
attribute float aI;
uniform vec4 uL[${NR}]; uniform vec4 uR[${NR}];
uniform sampler2D uTex; uniform sampler2D uVeh; uniform float uNight;
varying float vGlow; varying float vPool;`,
    vertexMain: /* glsl */ `
  int id = int(aI + 0.5);
  ivec2 vt = ivec2((id % ${VW}) * 2, id / ${VW});
  vec4 V0 = texelFetch(uVeh, vt, 0), V1 = texelFetch(uVeh, vt + ivec2(1, 0), 0);
  int row = int(V0.x + 0.5);
  vec4 L = uL[row], R = uR[row];
  float ph = R.y * V0.y + L.y, s = mod(V0.y + L.x + L.z * sin(ph), R.x);   // (the wave before the wrap: a car fades out at the end, not A m short of it)
  float vis = smoothstep(0.0, 30.0, s) * smoothstep(R.x, R.x - 30.0, s);   // the row ends fade out over 30 m
  float f = clamp(s, 0.0, R.x - 0.01) / ${STEP.toFixed(1)};
  int i = int(f);
  vec3 p0 = texelFetch(uTex, ivec2(i, row), 0).xyz, p1 = texelFetch(uTex, ivec2(i + 1, row), 0).xyz;
  vec3 P = mix(p0, p1, f - float(i));
  vec3 fw = normalize(p1 - p0), rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0))), up = cross(rt, fw);
  vec3 lp = transformed;
  float ty = V0.z, dist = distance(P, uCamPos), coach = step(5.5, ty), lampY = 0.85 * V1.w;
  vPool = 1.0;
  if (aK.y > 2.5) {          // light on the road: aK.x brightness, aK.z the end of the vehicle it starts from
    lp.z += aK.z * (ty < 3.5 ? vec4(${CAR_TYPES.map((t) => (t.L / 2 - 0.05).toFixed(2))})[int(ty + 0.5)] : 0.5 * V0.w);
    vPool = aK.x * uNight * vis * (1.0 - smoothstep(${(POOL_R * 0.6).toFixed(1)}, ${POOL_R.toFixed(1)}, dist));
  } else if (ty < 3.5) {     // a car: cars.js holds the vertex for each body type
    lampY = carBody(ty, lp, objectNormal);
    lp.z *= V0.w;
  } else {
    if (aK.w > 2.5 && aK.w < 3.5) lp.z -= 2.6 * coach;
    lp.z += (aK.z > 0.5 ? 0.5 : -0.5) * (V0.w - 10.0);
    lp.y *= V1.w;
    lp *= aK.w > 1.5 && aK.w < 2.5 ? coach : aK.w > 0.5 && aK.w < 1.5 ? 1.0 - coach : 1.0;
  }
  if ((ty < 3.5 ? aK.w : aK.w - 3.0) > 0.5 && dist > 450.0) vis = 0.0;   // far away: no contact shadow or wheels (fewer tiny triangles)
  if (aK.y > 0.5 && aK.y < 2.5) {   // lamps grow with distance at night, so the rivers of light do not vanish below a pixel
    float far = mix(1.0, clamp(dist / 60.0, 1.0, 5.0), uNight);
    lp.y = lampY + (lp.y - lampY) * far; lp.x *= 1.0 + 0.12 * (far - 1.0);
  }
  lp *= vis;
  transformed = P + rt * lp.x + up * lp.y - fw * lp.z;
  objectNormal = rt * objectNormal.x + up * objectNormal.y - fw * objectNormal.z;
  vColor = aK.y > 2.5 ? color.rgb : ty < 3.5 ? carColor(V1.rgb, dist) : color.rgb * mix(vec3(1.0), V1.rgb, aK.x > 1.5 ? coach : aK.x);
  float acc = -L.z * R.z * R.z * sin(ph), v = R.w + L.z * R.z * cos(ph);
  float brake = clamp(-acc * 4.0 - 0.6, 0.0, 1.0) + step(v, 1.0);
  vGlow = aK.y < 0.5 ? 0.0 : aK.y < 1.5 ? 3.0 * uNight : aK.y < 2.5 ? 1.6 * uNight + min(brake, 1.0) * (1.2 + 1.5 * uNight) : 1.0;`,
    fragmentPars: 'varying float vGlow; varying float vPool;',
    fragmentMain: 'emissive = vColor * vGlow; alpha = vPool;',
  };
  const mat = look.litMaterial(opts);
  const poolMat = look.litMaterial({ ...opts, polygonOffset: [-3, -10], blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  const group = new THREE.Group();
  // Each mesh draws the vehicles whose numbers are in its instance list (aI), refilled by pickVisible.
  const lister = (geo, max, m) => {
    const g = new THREE.InstancedBufferGeometry(), ids = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
    for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    g.setIndex(geo.index); g.setAttribute('aI', ids.setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0;
    const mesh = new THREE.Mesh(g, m), range = { start: 0, count: 0 };
    mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
    group.add(mesh);
    const L = { n: 0, a: ids.array, done() {
      g.instanceCount = L.n; mesh.visible = L.n > 0;
      if (L.n) { range.count = L.n; ids.updateRanges[0] = range; ids.needsUpdate = true; }
    } };
    return L;
  };
  const nearL = lister(cars.near, 1024, mat), farL = lister(cars.far, NV, mat), boxL = lister(cars.box, NV, mat), heavyL = lister(heavyGeo, NV, mat), poolL = lister(poolGeo(), 1024, poolMat);
  ctx.addLayer('highway', group);
  ctx.on('quality', () => { group.visible = ctx.quality.traffic; });   // Settings: Traffic off
  let share = 1, nearR = 0, age = 99;   // age: frames since the lists were filled
  const setQuality = () => {
    const d = ctx.quality.detail;
    share = d >= 0.9 ? 1 : d >= 0.6 ? 0.8 : 0.55;
    nearR = d >= 0.9 ? 120 : d >= 0.6 ? 80 : 60;
    age = 99;
  };
  setQuality();
  ctx.on('quality', setQuality);

  // ---------------------------------------------------------------- what to draw
  // Bounding spheres of the CHUNK-long sections of every row: [x, y, z, r].
  const chunks = [];
  for (const r of rows) {
    r.c0 = chunks.length / 4;
    for (let a = 0; a < r.Lr; a += CHUNK) {
      const i0 = Math.floor(a / STEP), i1 = Math.min(r.n - 1, Math.ceil((a + CHUNK) / STEP)), m = (i0 + i1) >> 1, [x, y, z] = [r.P[m * 3], r.P[m * 3 + 1], r.P[m * 3 + 2]];
      let d = 0;
      for (let i = i0; i <= i1; i++) d = Math.max(d, Math.hypot(r.P[i * 3] - x, r.P[i * 3 + 1] - y, r.P[i * 3 + 2] - z));
      r.c1 = chunks.push(x, y, z, d + 18) / 4;   // a truck's half length, and what vehicles and camera move until the next fill
    }
  }
  const CK = Float32Array.from(chunks), seen = new Uint8Array(CK.length / 4);   // 0 out of view, +1 in view, +2 near, +4 pool range, +8 box range
  const frustum = new THREE.Frustum(), vp = new THREE.Matrix4(), sph = new THREE.Sphere(), eye = new THREE.Vector3(), aim = new THREE.Quaternion();
  // With last frame's camera. The lists hold for 4 frames, less if the camera moves 6 m or turns 1 degree
  // (the 18 m spare on the spheres covers that).
  function pickVisible() {
    const cam = ctx.camera, c = cam.position;
    if (++age < 4 && eye.distanceToSquared(c) < 36 && Math.abs(aim.dot(cam.quaternion)) > 0.99996) return;
    age = 0; eye.copy(c); aim.copy(cam.quaternion);
    const pool = ctx.U.uNight.value > 0.03 && ctx.quality.detail >= 0.6;
    const far = ctx.lowEye ? 900 : Infinity;   // in a street of the east side: as far as the campus' ground is drawn (regions.js)
    const boxD = BOX_D * Math.max(1, 0.52 / Math.tan((cam.fov * Math.PI) / 360));   // a narrower view than 55 degrees (a scope) puts the boxes as much farther
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    nearL.n = farL.n = boxL.n = heavyL.n = poolL.n = 0;
    for (let j = 0; j < NR; j++) {
      const r = rows[j], P = r.P, Lr = r.Lr, D = r.D, K = r.K, U = uL.value[j], ph = U.y, A = U.z, lap0 = (r.lap * 0.618034) % 1, dl = r.dl, c0 = r.c0;
      let k0 = -1, k1 = 0;   // first and last section in view
      for (let k = c0; k < r.c1; k++) {
        const R = sph.radius = CK[k * 4 + 3];
        sph.center.set(CK[k * 4], CK[k * 4 + 1], CK[k * 4 + 2]);
        const d = sph.center.distanceTo(c) - R;
        if (d > far || !frustum.intersectsSphere(sph)) { seen[k] = 0; continue; }
        seen[k] = 1 + (d < nearR ? 2 : 0) + (pool && d < POOL_R ? 4 : 0) + (d > boxD ? 8 : 0);
        if (k0 < 0) k0 = k;
        k1 = k;
      }
      if (k0 < 0) continue;
      // Only the vehicles that can be there: the row's are in order of vS, so take them from `lo` on for `span` metres.
      const lo = (((k0 - c0) * CHUNK - A - D) % Lr + Lr) % Lr, span = (k1 - k0 + 1) * CHUNK + 2 * A;
      let i = r.v0, hi = r.v1;
      while (i < hi) { const m = (i + hi) >> 1; if (vS[m] < lo) i = m + 1; else hi = m; }
      for (let n = r.v1 - r.v0; n > 0; n--, i++) {
        if (i >= r.v1) i = r.v0;
        if (vS[i] - lo + (vS[i] < lo ? Lr : 0) > span) break;
        if (vPick[i] >= share) continue;
        const b = vS[i] + D + A * Math.sin(K * vS[i] + ph), lap = Math.floor(b / Lr);
        let hv = vHash[i] + lap0 + lap * 0.618034;
        hv -= Math.floor(hv);
        if (hv > dl[(r.lap + lap) & 3]) continue;   // density: this slot is empty on this lap
        let s = b - lap * Lr;
        s = s < 0 ? 0 : s > Lr - 0.01 ? Lr - 0.01 : s;
        const v = seen[c0 + ((s / CHUNK) | 0)];
        if (!v) continue;
        if (v & 4 && poolL.n < poolL.a.length) poolL.a[poolL.n++] = i;
        if (vTruck[i]) { heavyL.a[heavyL.n++] = i; continue; }
        if (v & 2) {
          const k = ((s / STEP) | 0) * 3, dx = P[k] - c.x, dy = P[k + 1] - c.y, dz = P[k + 2] - c.z;
          sph.center.set(P[k], P[k + 1], P[k + 2]); sph.radius = 12;
          if (!frustum.intersectsSphere(sph)) continue;
          if (dx * dx + dy * dy + dz * dz < nearR * nearR && nearL.n < nearL.a.length) { nearL.a[nearL.n++] = i; continue; }
        }
        if (v & 8) boxL.a[boxL.n++] = i; else farL.a[farL.n++] = i;
      }
    }
    nearL.done(); farL.done(); boxL.done(); heavyL.done(); poolL.done();
  }

  // ---------------------------------------------------------------- update
  const cur = [0, 0, 0, 0];
  let lastH = -9;
  function today(h) {
    let a = DAY[0], b = DAY[1];
    for (let i = 1; i < DAY.length; i++) if (DAY[i][0] >= h) { a = DAY[i - 1]; b = DAY[i]; break; }
    const t = (h - a[0]) / Math.max(1e-6, b[0] - a[0]);
    for (let i = 0; i < 4; i++) cur[i] = a[i + 1] + (b[i + 1] - a[i + 1]) * t;
  }
  function update(dt) {
    if (!ctx.quality.traffic) return;
    dt = ctx.state === 'pause' ? 0 : Math.min(dt, 0.1);
    today(ctx.clock.hour);
    const jump = Math.abs(ctx.clock.hour - lastH) > 0.25;
    lastH = ctx.clock.hour;
    for (let j = 0; j < NR; j++) {
      const r = rows[j];
      // ramps: a little slower than the slower carriageway's free flow, never faster than 12 m/s, gentler waves
      let V = r.ramp ? Math.min(12, Math.min(cur[2], cur[3]) + 3) * r.vf : (r.nb ? cur[3] : cur[2]) * r.vf * (r.k >= 4 ? 0.97 : 1);
      if (r.hov) V = Math.max(V, 13);
      // W = K V + OMEGA: every row's wave pattern moves upstream at the same rate in phase, so the lined-up waves of
      // neighbouring lanes stay lined up (rows of slightly different K differ a little in wave speed, not in phase).
      const W = r.K * V + OMEGA, g = Math.min(0.95, Math.max(0, (20 - V) / 14)) * (r.hov ? 0.4 : r.ramp ? 0.6 : 1);
      const A = Math.min((g * V) / W, AK_MAX / r.K);
      // Density by lap: a slot is shown or not for a whole lap, by the density its lap was given when it was still
      // upstream of the row's start (a slot is 1 lap behind to 2 ahead of r.lap), so the hour's density changes only
      // where the vehicles fade in at the start, never mid-road. A jump of the clock sets them all.
      const dens = r.ramp ? 0.55 * Math.max(cur[0], cur[1]) : r.nb ? cur[1] : cur[0];
      if (!r.dl || jump) r.dl = [dens, dens, dens, dens];
      r.D += V * dt;
      if (r.D >= r.Lr) { r.D -= r.Lr; r.lap++; r.dl[(r.lap + 2) & 3] = dens; }
      r.P0 = (r.P0 + W * dt) % TAU;
      uL.value[j].set(r.D, r.P0, A, 0);
      uR.value[j].set(r.Lr, r.K, W, V);
    }
    pickVisible();
  }
  update(0);
  return { update, rows: NR, vehicles: NV, drawn: () => ({ near: nearL.n, far: farL.n, box: boxL.n, heavy: heavyL.n, pools: poolL.n }) };
}
