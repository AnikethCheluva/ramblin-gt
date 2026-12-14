// streets: the shape of the streets, worked out before ground.js draws them. Plain geometry, no three.js
// (test/streets_shape.test.js).
// - joinEnds(): which way runs on into which at a node, and what each does there: the mitre, its width, where its centre
//   line goes, and how the two halves of a divided street open out of the undivided one.
// - outline(): the one line round all that is paved. The ribbons' edges less what lies on another ribbon, with every
//   corner of a block rounded by an arc that touches both kerbs. ground.js lays the kerbs along it.
// A way here: { r (the road), p (flat x, z), hw, rank, link, kerb, two (has a centre line), uc (where, m right of the
// middle), nl, nr (lanes left and right of it), stiff (a bridge: it does not widen), fixed (its centre line stays where its
// lanes are, and so does that of a street it runs on into), y(x, z) (its height: two ways more than 1.5 m apart do not meet) }.
// joinEnds adds L and, per end 0 and 1: t (unit tangent of the last row), m (its mitre), h (half width), T (over how many
// metres it changes), c (shift of the centre line), off ([s, metres right] of the middle, or null). The two halves of a
// divided street (opp: the other one runs beside it) leave GAP metres of median between them: sq is [s, metres] that each
// gives up on its left, as far as its lanes allow (min: its least width).

import { done } from '../core/breathe.js';

const cross = (a, b) => a[0] * b[1] - a[1] * b[0], dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const C_FULL = 10, C_END = 36;   // the centre line is shifted in full this near the node, and not at all this far off

const minus = (a, b) => [a[0] - b[0], a[1] - b[1]];
export function lengthOf(p) { let s = 0; for (let i = 0; i + 3 < p.length; i += 2) s += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); return s; }
// Half width, shift of the middle and of the centre line s metres along way w.
const sqAt = (w, s) => { const q = w.sq; if (!q) return 0; let i = 1; while (i < q.length - 1 && s > q[i][0]) i++; return q[i - 1][1] + (q[i][1] - q[i - 1][1]) * Math.max(0, Math.min(1, (s - q[i - 1][0]) / (q[i][0] - q[i - 1][0]))); };
export const halfAt = (w, s) => (w.end[0].full ? w.end[0].h : w.hw + (w.end[0].h - w.hw) * Math.max(0, 1 - s / w.end[0].T) + (w.end[1].h - w.hw) * Math.max(0, 1 - (w.L - s) / w.end[1].T)) - sqAt(w, s) / 2;
export function offAt(w, s) {
  let o = sqAt(w, s) / 2;
  for (const [e, d] of [[w.end[0], s], [w.end[1], w.L - s]]) {
    const q = e.off;
    if (!q || d > q[q.length - 1][0]) continue;
    let i = 1;
    while (i < q.length - 1 && d > q[i][0]) i++;
    o += q[i - 1][1] + (q[i][1] - q[i - 1][1]) * Math.max(0, Math.min(1, (d - q[i - 1][0]) / (q[i][0] - q[i - 1][0])));
  }
  return o;
}
const fade = (d) => Math.max(0, Math.min(1, (C_END - d) / (C_END - C_FULL)));
export const centreShift = (w, s) => w.end[0].c * fade(s) + w.end[1].c * fade(w.L - s);
// Metres right of way w's own line, s metres along it, of what its cross-section has at u (-hw .. hw).
export function across(w, s, u) {
  const k = halfAt(w, s) / w.hw, c = w.two ? centreShift(w, s) / k : 0;
  if (c) u = u < w.uc ? -w.hw + ((u + w.hw) * (w.uc + c + w.hw)) / (w.uc + w.hw) : w.hw - ((w.hw - u) * (w.hw - w.uc - c)) / (w.hw - w.uc);
  return u * k + offAt(w, s);
}

// crossings: the painted ones, [x, z, x, z] each; a fifth number is how far along the street a median stays open there (else 2.5 m).
export const joinEnds = (...a) => done(joinSteps(...a));
export function* joinSteps(ways, key, crossings = []) {   // the same, a few ways or nodes at a time (breathe.js)
  const nodes = new Map();
  let beat = 0;
  for (const w of ways) {
    if (!(++beat & 63)) yield;
    const p = w.p, n = p.length;
    w.L = lengthOf(p);
    w.end = [0, 1].map(() => ({ t: null, m: 1, h: w.hw, T: 30, c: 0, off: null, mate: null }));
    for (let i = 0; i < n; i += 2) {
      const k = key(p[i], p[i + 1]);
      let e = nodes.get(k);
      if (!e) nodes.set(k, (e = []));
      for (const j of [i - 2, i + 2]) {
        if (j < 0 || j >= n) continue;
        let x = p[j] - p[i], z = p[j + 1] - p[i + 1], l = Math.hypot(x, z);
        for (let q = j; l < 0.5 && q >= 0 && q < n; q += j - i) { x = p[q] - p[i]; z = p[q + 1] - p[i + 1]; l = Math.hypot(x, z); }
        e.push({ w, e: i === 0 && j === 2 ? 0 : i === n - 2 && j === n - 4 ? 1 : -1, d: [x / (l || 1), z / (l || 1)] });   // d: the way it leaves the node; e -1: it passes through
      }
    }
  }
  const split = [];
  for (const [, N] of nodes) {
    if (!(++beat & 31)) yield;
    const E = N.filter((q) => q.e >= 0);
    // A two-way street that divides: its halves start side by side on it, not on top of each other.
    const halves = new Set();
    for (const a of E) {
      if (!a.w.two || a.w.rank < 2) continue;
      const h = E.filter((q) => q !== a && q.w.r.oneway && q.w.rank > 1 && !q.w.link && dot(q.d, a.d) < -0.5), into = h.find((q) => q.e === 1), out = h.find((q) => q.e === 0);
      if (h.length !== 2 || !into || !out || N.length > 4) continue;
      for (const q of h) halves.add(q);
      split.push([a, into, out]);
    }
    // What runs straight on into what.
    const pairs = [];
    for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
      const a = E[i], b = E[j], c = -dot(a.d, b.d);
      if ((a.w === b.w && a.e === b.e) || halves.has(a) || halves.has(b) || c < (N.length === 2 ? -0.5 : 0.7) || (N.length > 2 && (a.w.rank < 2) !== (b.w.rank < 2))) continue;
      if (N.length > 2 && a.w.r.oneway && b.w.r.oneway && a.e === b.e) continue;   // both run in, or both out
      pairs.push([c + (a.w.r.name && a.w.r.name === b.w.r.name ? 0.4 : 0) + (a.w.rank === b.w.rank ? 0.1 : 0), a, b]);
    }
    pairs.sort((p, q) => q[0] - p[0]);
    const used = new Set();
    for (const [, a, b] of pairs) {
      if (used.has(a) || used.has(b)) continue;
      used.add(a); used.add(b);
      a.w.end[a.e].mate = [b.w, b.e]; b.w.end[b.e].mate = [a.w, a.e];
      let x = b.d[0] - a.d[0], z = b.d[1] - a.d[1];   // from a on to b
      const l = Math.hypot(x, z);
      if (l >= 1) {
        x /= l; z /= l;
        for (const [q, s] of [[a, 1], [b, -1]]) { const f = q.e ? s : -s, e = q.w.end[q.e]; e.t = [x * f, z * f]; e.m = 2 / l; }
      }
      const side = (sg) => N.some((q) => q !== a && q !== b && q.w.rank > 1 && Math.abs(x * q.d[1] - z * q.d[0]) > 0.5 && Math.sign(x * q.d[1] - z * q.d[0]) === sg);
      const other = N.some((q) => q !== a && q !== b && q.w.rank > 1), hi = a.w.hw > b.w.hw ? a : b, lo = hi === a ? b : a, dh = hi.w.hw - lo.w.hw;
      if (dh > 0.05) {
        // streets come in on both sides: their mouths part the kerbs. On one side or none: the kerb runs on past the node.
        if (!other || lo.w.stiff || lo.w.rank < 2) hi.w.end[hi.e].h = lo.w.hw;
        else if (!side(1) || !side(-1)) { const e = lo.w.end[lo.e]; e.h = hi.w.hw; e.T = Math.max(15, Math.min(35, 8 * dh)); }
      }
      if (a.w.two && b.w.two && !a.w.fixed && !b.w.fixed) {   // the centre lines meet half way
        const ka = a.w.end[a.e].h / a.w.hw, kb = b.w.end[b.e].h / b.w.hw, fa = a.e ? 1 : -1, fb = b.e ? -1 : 1, d = fb * b.w.uc * kb - fa * a.w.uc * ka;
        if (Math.abs(d) > 0.1) for (const [q, f, g] of [[a, fa, 0.5], [b, fb, -0.5]]) {
          const w = q.w, h = w.end[q.e].h, c = f * g * d, uc = (w.uc * h) / w.hw, room = c > 0 ? (h - uc) / w.nr : (h + uc) / w.nl, n = c > 0 ? w.nr : w.nl;
          w.end[q.e].c = Math.sign(c) * Math.min(Math.abs(c), Math.max(0, (room - 2.6) * n));
        }
      }
    }
  }
  for (const [a, into, out] of split) {
    // on along the street, over the bend where it divides
    const unit = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l, l]; }, ax = unit(into.d[0] + out.d[0], into.d[1] + out.d[1]), t = unit(ax[0] - a.d[0], ax[1] - a.d[1]), m = 2 / t[2];
    const face = (q, f, on) => { const e = q.w.end[q.e]; e.t = [t[0] * f, t[1] * f]; e.m = m; e.on = on; };
    face(a, a.e ? 1 : -1); face(into, -1, true); face(out, 1, true);   // (the street's own end shows between the two where they start apart)
    for (const q of [into, out]) {
      const D = a.w.hw - q.w.hw, sd = q === out ? 1 : -1, n = q.w.p.length, [ox, oz] = q.e ? q.w.p.slice(n - 2) : q.w.p;   // traffic keeps right: the half that leaves lies right of the axis (z down: right is (-z, x))
      if (D < 0.2) continue;
      for (let w = q.w, e = q.e, s = 0, open = true; w && open;) {   // on through the ways it is made of
        const p = w.p, n = p.length, at = (i) => (e ? n - 2 - i : i), off = [], s0 = s;
        for (let i = 0; i < n && open; i += 2) {
          const x = p[at(i)], z = p[at(i) + 1], j = at(Math.min(i + 2, n - 2)), l = Math.hypot(p[j] - x, p[j + 1] - z), k1 = Math.max(1, Math.ceil(l / 5));
          for (let k = 0; k < (i === n - 2 ? 1 : k1) && open; k++) {
            const X = x + ((p[j] - x) * k) / k1, Z = z + ((p[j + 1] - z) * k) / k1, lat = sd * (ax[0] * (Z - oz) - ax[1] * (X - ox)), o = Math.max(0, D - lat) * Math.max(0, Math.min(1, (60 - s) / 25));
            off.push([s - s0, o]);
            if (o <= 0 && s) open = false;
            s += l / k1;
          }
        }
        w.end[e].off = off;
        const nx = w.end[1 - e].mate;
        w = nx && nx[0] !== w ? nx[0] : null; e = nx?.[1];
        if (w?.end[e].off) break;
      }
    }
  }
  for (const w of ways) {
    for (const e of w.end) e.T = Math.min(e.T, w.L / 2);
    // A short piece between two wider ones is as wide as they are: no neck.
    const [a, b] = w.end;
    if (w.L > 45 || w.stiff || w.rank < 2 || !a.mate || !b.mate || a.mate[0] === b.mate[0]) continue;
    const h = Math.min(a.mate[0].hw, b.mate[0].hw);
    if (h < w.hw + 0.05) continue;
    for (const e of w.end) { const o = e.mate[0], f = o.end[e.mate[1]]; e.h = h; e.T = w.L / 2; e.full = true; if (f.h < h) f.h = Math.min(h, o.hw); }
  }
  yield* median(ways, (w) => openings(w, (i) => nodes.get(key(w.p[i], w.p[i + 1])) || [], crossings));
  return nodes;
}

const GAP = 0.6, STEP = 4;   // a median's least width: two kerbs back to back
// Where a street's two halves are one, from 2.5 m before each crosswalk to the junction it belongs to: [s, s] along half w.
function openings(w, at, crossings) {
  const X = [], J = [], p = w.p;
  for (let i = 0, s = 0; i < p.length; i += 2) {
    if (at(i).some((q) => q.w.rank > 1 && q.w.r.name !== w.r.name)) J.push(s);
    if (i + 3 >= p.length) break;
    const a = [p[i], p[i + 1]], d = [p[i + 2] - a[0], p[i + 3] - a[1]], L = Math.hypot(...d);
    for (const c of crossings) {
      if (Math.abs(c[0] - a[0]) > L + 40 || Math.abs(c[1] - a[1]) > L + 40) continue;
      const e = [c[2] - c[0], c[3] - c[1]], o = [c[0] - a[0], c[1] - a[1]], n = cross(d, e), t = cross(o, e) / n, u = cross(o, d) / n;
      if (Math.abs(n) > 1e-9 && t >= 0 && t <= 1 && u >= -0.2 && u <= 1.2) X.push([s + t * L, c[4] || 2.5]);
    }
    s += L;
  }
  return X.map(([x, R]) => { const j = J.filter((j) => Math.abs(j - x) < 30).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0] ?? x; return [Math.min(x - R, j), Math.max(x + R, j)]; });
}
function* median(ways, openOf) {
  const by = new Map();
  for (const w of ways) if (w.r.oneway && w.r.name && w.rank > 1 && !w.link && w.L > 1) { const l = by.get(w.r.name); if (l) l.push(w); else by.set(w.r.name, [w]); }
  const beside = (o, x, z, t) => {   // [metres left of (x, z) that o's line runs the other way, s there]
    let b = null;
    for (let i = 0, s = 0; i + 3 < o.p.length; i += 2) {
      const dx = o.p[i + 2] - o.p[i], dz = o.p[i + 3] - o.p[i + 1], l = Math.hypot(dx, dz) || 1, k = ((x - o.p[i]) * dx + (z - o.p[i + 1]) * dz) / l;
      if (k > -0.5 && k < l + 0.5 && dx * t[0] + dz * t[1] < -0.85 * l) { const d = (o.p[i] - x) * t[1] - (o.p[i + 1] - z) * t[0]; if (d > -1 && d < 40 && (!b || d < b[0])) b = [d, s + Math.max(0, Math.min(l, k))]; }
      s += l;
    }
    return b;
  };
  for (const l of by.values()) if (l.length > 1) for (const w of l) {
    yield;
    const q = [];
    for (let i = 0, s = 0; i + 3 < w.p.length; i += 2) {
      const dx = w.p[i + 2] - w.p[i], dz = w.p[i + 3] - w.p[i + 1], L = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(L / STEP));
      if (L < 0.01) continue;
      for (let k = 0; k < n + (i + 5 > w.p.length ? 1 : 0); k++) {
        const f = k / n, x = w.p[i] + dx * f, z = w.p[i + 1] + dz * f, at = s + L * f;
        let need = 0;
        for (const o of l) {
          const b = o !== w && beside(o, x, z, [dx / L, dz / L]);
          if (!b) continue;
          const gap = b[0] + offAt(w, at) + offAt(o, b[1]) - halfAt(w, at) - halfAt(o, b[1]);
          if (gap < 3) (w.opp ??= new Set()).add(o);
          const most = Math.max(0, 2 * halfAt(w, at) - (w.min ?? 1.6 * w.hw));
          if (gap < GAP && gap > -4) need = Math.max(need, Math.min((GAP - gap) / 2, most));
          if (most < -gap / 2 - 0.1) (w.laps ??= new Set()).add(o);   // no room even so
        }
        q.push([at, need]);
      }
      s += L;
    }
    w.want = q;
  }
  // it comes and goes by 1 in 20, on through the ways that follow
  const ease = (q) => { for (let i = 1; i < q.length; i++) q[i][1] = Math.max(q[i][1], q[i - 1][1] - (q[i][0] - q[i - 1][0]) / 20); for (let i = q.length - 2; i >= 0; i--) q[i][1] = Math.max(q[i][1], q[i + 1][1] - (q[i + 1][0] - q[i][0]) / 20); };
  const had = ways.filter((w) => w.want);
  for (let k = 0; k < 3; k++) for (const w of had) {
    yield;
    ease(w.want);
    [0, 1].forEach((e) => { const m = w.end[e].mate; if (m?.[0].want) { const a = w.want[e ? w.want.length - 1 : 0], b = m[0].want[m[1] ? m[0].want.length - 1 : 0]; a[1] = b[1] = Math.max(a[1], b[1]); } });
  }
  for (const w of had) {
    yield;
    const q = w.want;
    ease(q);
    for (const [a, b] of openOf(w)) for (const c of q) c[1] = Math.max(0, c[1] - Math.max(0, GAP / 2 + 0.05 - Math.max(0, a - c[0], c[0] - b) / 10));   // (they lap 0.1 m there: their yellow lines part them)
    if (q.some((a) => a[1] > 0.01)) w.sq = q.filter((a, i) => !i || i === q.length - 1 || Math.abs(a[1] - q[i - 1][1]) + Math.abs(a[1] - q[i + 1][1]) > 0.005);
    delete w.want;
  }
}

// The rows of a way where its edges turn: [x, z, rx, rz (to the right, stretched by the mitre), s, half width].
function rowsOf(w) {
  const p = w.p, n = p.length / 2, S = [];
  let s = 0;
  for (let i = 0; i < n; i++) {
    if (i) { const l = Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]); if (l < 0.05) continue; s += l; }
    S.push([p[i * 2], p[i * 2 + 1], s]);
  }
  if (S.length < 2) return [];
  const D = S.slice(1).map((b, i) => { const a = S[i], l = b[2] - a[2]; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const at = new Set([0, w.L]);
  for (const [e, f] of [[w.end[0], (d) => d], [w.end[1], (d) => w.L - d]]) {
    if (e.h !== w.hw) at.add(f(e.T));
    if (e.off) for (const q of e.off) if (q[0] < w.L) at.add(f(q[0]));
  }
  if (w.sq) for (const q of w.sq) at.add(q[0]);
  const out = [];
  S.forEach((q, i) => {
    let t = D[Math.min(i, D.length - 1)], m = 1;
    if (i === 0 && w.end[0].t) { t = w.end[0].t; m = w.end[0].m; } else if (i === S.length - 1 && w.end[1].t) { t = w.end[1].t; m = w.end[1].m; } else if (i > 0 && i < S.length - 1) {
      const x = D[i - 1][0] + D[i][0], z = D[i - 1][1] + D[i][1], l = Math.hypot(x, z);
      if (l > 1e-3) { t = [x / l, z / l]; m = 1 / Math.max(0.5, dot(t, D[i])); }
    }
    out.push([q[0], q[1], t, m, q[2]]);
  });
  for (const s of at) {
    if (out.some((q) => Math.abs(q[4] - s) < 0.3)) continue;
    let i = 0;
    while (i < S.length - 2 && S[i + 1][2] < s) i++;
    out.push([S[i][0] + D[i][0] * (s - S[i][2]), S[i][1] + D[i][1] * (s - S[i][2]), D[i], 1, s]);
  }
  out.sort((a, b) => a[4] - b[4]);
  return out.map(([x, z, t, m, s]) => { const h = halfAt(w, s), o = offAt(w, s); return [x - t[1] * o * m, z + t[0] * o * m, -t[1] * m, t[0] * m, s, h]; });
}

// radius(a, b): the kerb's radius between ways a and b (m). Returns {
//   runs: [{ w, side (1 right, -1 left, 0 an end), a, b (s along w, a < b), open (not a kerb) }]  what is left of the edges,
//   corners: [{ C, A, B (points from the corner out to where the arc touches), arc, O, R, wa, wb, sa, sb (side), ta, tb (s)
//     , turn }],
//   at(x, z): whether that is paved, holes: [ring] to be paved over, isles: [ring] of narrow blocks (medians), gone: their edges as runs, covers: way -> [{ side, a, b, q (the way it lies on), x (|sine| of the angle) }] }.
export const outline = (...a) => done(outlineSteps(...a));
export function* outlineSteps(ways, radius, { tMax = 14, hole = 18, nose = 0.6 } = {}) {   // the same, a few ways or edges at a time (breathe.js)
  const CS = 16, grid = new Map(), edges = [];
  let beat = 0;
  const cells = (x0, z0, x1, z1, f) => { for (let i = Math.floor(x0 / CS); i <= Math.floor(x1 / CS); i++) for (let j = Math.floor(z0 / CS); j <= Math.floor(z1 / CS); j++) f(i * 100003 + j); };
  const put = (q) => {   // v: round its edge, the sides of the way at odd places (of a quad)
    const X = q.v.map((v) => v[0]), Z = q.v.map((v) => v[1]);
    q.x0 = Math.min(...X); q.x1 = Math.max(...X); q.z0 = Math.min(...Z); q.z1 = Math.max(...Z);
    cells(q.x0, q.z0, q.x1, q.z1, (k) => { const l = grid.get(k); if (l) l.push(q); else grid.set(k, [q]); });
  };
  for (const w of ways) {
    if (!(++beat & 3)) yield;
    w.rows = rowsOf(w);
    const R = w.rows, P = R.map(([x, z, a, b, , h]) => [[x - a * h, z - b * h], [x + a * h, z + b * h]]);
    if (R.length < 2) continue;
    for (let i = 0; i + 1 < R.length; i++) {
      const s = (R[i][4] + R[i + 1][4]) / 2, half = (R[i + 1][4] - R[i][4]) / 2, [l0, r0] = P[i], [l1, r1] = P[i + 1], d = [R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1]], v = [l0, r0, r1, l1];
      // (a piece that a sharp bend folds over is two triangles, as it is drawn)
      if (v.every((a, k) => cross(minus(v[(k + 1) & 3], a), minus(v[(k + 2) & 3], v[(k + 1) & 3])) > 0)) put({ w, v, d, s, half }); else { put({ w, v: [l0, r0, r1], d, s, half }); put({ w, v: [l0, r1, l1], d, s, half }); }
      edges.push({ w, d, side: 1, i, a: r0, b: r1, sa: R[i][4], sb: R[i + 1][4] }, { w, d, side: -1, i, a: l1, b: l0, sa: R[i + 1][4], sb: R[i][4] });
    }
    const n = R.length - 1;
    edges.push({ w, side: 0, i: n, a: P[n][1], b: P[n][0], sa: w.L, sb: w.L }, { w, side: 0, i: -1, a: P[0][0], b: P[0][1], sa: 0, sb: 0 });
  }
  // [t0, t1] of segment a-b inside the quad (either way round) less e metres at its sides and f at its ends, or null
  const within = (a, b, v, e, f) => {
    let t0 = 0, t1 = 1;
    const x = b[0] - a[0], z = b[1] - a[1], n = v.length, g = cross(minus(v[1], v[0]), minus(v[2], v[0])) < 0 ? -1 : 1;
    for (let i = 0; i < n; i++) {
      const p = v[i], q = v[(i + 1) % n], ex = q[0] - p[0], ez = q[1] - p[1], l = Math.hypot(ex, ez);
      if (l < 1e-6) continue;
      // inside: g * cross(e, point - p) >= e * l
      const f0 = (g * (ex * (a[1] - p[1]) - ez * (a[0] - p[0]))) / l - (n === 4 && i & 1 ? e : f), df = (g * (ex * z - ez * x)) / l;
      if (Math.abs(df) < 1e-9) { if (f0 < 0) return null; continue; }
      const t = -f0 / df;
      if (df > 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
      if (t0 >= t1) return null;
    }
    return [t0, t1];
  };
  const mw = (w) => w.r.kind === 'motorway', apart = (a, b) => (mw(a) && !b.link) || (mw(b) && !a.link);   // motorways only meet their ramps
  // A way can come back to itself (Atlantic Dr NW): a piece of it much further on counts as another way.
  const beyond = (w, e, q) => { const d = Math.abs((e.sa + e.sb) / 2 - q.s) - Math.abs(e.sa - e.sb) / 2 - q.half; return (w.end[0].mate?.[0] === w ? Math.min(d, w.L - d) : d) > 6 * w.hw; };
  let tick = 0;
  const covers = new Map(), pieces = [];
  for (const e of edges) {
    if (!(++beat & 31)) yield;
    const I = [], { a, b, w } = e;
    if (e.side && dot(minus(b, a), e.d) * e.side < 0) continue;   // folded over by a sharp bend
    tick++;
    cells(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), (k) => {
      for (const q of grid.get(k) || []) {
        if (q.seen === tick || (q.w === w ? !beyond(w, e, q) : apart(w, q.w))) continue;
        q.seen = tick;
        if (Math.max(a[0], b[0]) < q.x0 || Math.min(a[0], b[0]) > q.x1 || Math.max(a[1], b[1]) < q.z0 || Math.min(a[1], b[1]) > q.z1) continue;
        const t = e.side ? within(a, b, q.v, 0.03, 0) : within(a, b, q.v, 0, -0.05);
        if (!t) continue;
        const f = (t[0] + t[1]) / 2, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f;
        if (Math.abs(w.y(x, z) - q.w.y(x, z)) > 1.5) continue;
        I.push(t);
        if (e.side) {
          const l = Math.hypot(...q.d) * Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = (f) => e.sa + (e.sb - e.sa) * f, u = s(t[0]), v = s(t[1]);
          if (!covers.has(w)) covers.set(w, []);
          covers.get(w).push({ side: e.side, a: Math.min(u, v), b: Math.max(u, v), q: q.w, x: Math.abs(cross(q.d, [b[0] - a[0], b[1] - a[1]])) / l });
        }
      }
    });
    if (!e.side && (w.end[e.i < 0 ? 0 : 1].mate || w.end[e.i < 0 ? 0 : 1].on)) continue;
    I.sort((p, q) => p[0] - q[0]);
    let t = 0;
    const put = (u, v) => { if (v - u > 1e-6) pieces.push({ e, u, v, a: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], b: [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v] }); };
    for (const [u, v] of I) { if (u > t) put(t, u); t = Math.max(t, v); }
    put(t, 1);
  }
  // Pieces of one side that follow each other are one run, directed with the block on the right (-dz, dx).
  const runs = [];
  let last = null;
  const by = (p) => (p.e.side ? (p.e.side > 0 ? p.e.i : -p.e.i) : 0);
  const groups = new Map();
  for (const p of pieces) { const k = p.e.side; let g = groups.get(p.e.w); if (!g) groups.set(p.e.w, (g = { '1': [], '-1': [], 0: [] })); g[k].push(p); }
  yield;
  for (const [w, g] of groups) for (const sd of [1, -1, 0]) {
    if (!(++beat & 63)) yield;
    const l = g[sd].sort((p, q) => by(p) - by(q) || p.u - q.u);
    last = null;
    for (const p of l) {
      if (last && sd && Math.abs(last.end[0] - p.a[0]) + Math.abs(last.end[1] - p.a[1]) < 1e-3) { last.P.push(p.b); last.S.push(p.e.sa + (p.e.sb - p.e.sa) * p.v); last.end = p.b; continue; }
      runs.push((last = { w, side: sd, P: [p.a, p.b], S: [p.e.sa + (p.e.sb - p.e.sa) * p.u, p.e.sa + (p.e.sb - p.e.sa) * p.v], end: p.b }));
    }
  }
  const len = (P) => { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; };
  for (const r of runs) { r.len = len(r.P); r.cut = [0, 0]; r.next = r.prev = null; }
  const live = runs.filter((r) => r.len > 1);   // (the end of a strip narrower than that is its tip)
  yield;
  // The end of a run meets the start of the next one round the block.
  {
    const near = new Map(), key = (p) => Math.floor(p[0]) * 100003 + Math.floor(p[1]);
    for (const r of live) { const k = key(r.P[0]); const l = near.get(k); if (l) l.push(r); else near.set(k, [r]); }
    const cand = [];
    for (const r of live) {
      if (!(++beat & 255)) yield;
      const p = r.P[r.P.length - 1];
      for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) for (const q of near.get(key([p[0] + i, p[1] + j])) || []) {
        const d = Math.hypot(q.P[0][0] - p[0], q.P[0][1] - p[1]);
        if (d < 1.6 && (q !== r || r.len > 3)) cand.push([d, r, q]);
      }
    }
    yield;
    cand.sort((a, b) => a[0] - b[0]);
    for (const [, r, q] of cand) if (!r.next && !q.prev) { r.next = q; q.prev = r; }
  }
  const dirAt = (P, end) => {   // the direction a run has at its end / start, over its first half metre
    const n = P.length;
    if (end) { let i = n - 2; while (i > 0 && Math.hypot(P[n - 1][0] - P[i][0], P[n - 1][1] - P[i][1]) < 0.5) i--; const x = P[n - 1][0] - P[i][0], z = P[n - 1][1] - P[i][1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; }
    let i = 1; while (i < n - 1 && Math.hypot(P[i][0] - P[0][0], P[i][1] - P[0][1]) < 0.5) i++;
    const x = P[i][0] - P[0][0], z = P[i][1] - P[0][1], l = Math.hypot(x, z) || 1;
    return [x / l, z / l];
  };
  // Holes: small blocks nobody needs. They are paved over.
  const holes = [], isles = [];
  yield;
  for (const r of live) {
    if (!(++beat & 63)) yield;
    if (r.loop !== undefined) continue;
    const L = [];
    let q = r;
    while (q && q.loop === undefined && L.length < 60) { q.loop = null; L.push(q); q = q.next; }
    if (q !== r) continue;
    const ring = L.flatMap((o) => o.P.slice(0, -1)), n = ring.length;
    let A = 0, per = 0;
    for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; per += Math.hypot(a[0] - b[0], a[1] - b[1]); }
    A = A / 2;
    // (a block lies on the right of its own line: positive in x right, z down)
    const mid = per > 14 && L.some((a) => a.w.opp && L.some((b) => a.w.opp.has(b.w)));   // a median is no block
    const paint = 2 * A < 5 * per && L.reduce((t, a) => t + (a.w.flat && a.side < 0 ? a.len : 0), 0) > per / 4;   // one of paint only: paved, and the lines at the left of the streets round it stay
    if (A > 0 && (paint || (!mid && (A < hole || (2 * A < 0.9 * per && per < 24))))) { if (paint) ring.paint = L.flatMap((o) => o.P.slice(1).map((_, i) => [o.w, o.side, o.S[i], o.S[i + 1]])); holes.push(ring); for (const o of L) o.gone = paint ? 'paint' : true; } else if (A > 0 && 2 * A < 3.5 * per) isles.push(L);
  }
  // Corners: an arc of the radius the two streets ask for, smaller where there is no room.
  const corners = [];
  for (const r of live) {
    if (!(++beat & 255)) yield;
    const q = r.next;
    if (!q || r.gone) continue;
    const a = dirAt(r.P, true), b = dirAt(q.P, false), turn = Math.atan2(cross(a, b), dot(a, b));
    if (turn < 0.12) continue;
    const R = radius(r.w, q.w);
    if (!R) continue;
    // (a median's tip: so far out that it is wide enough for a nose)
    const t = Math.min(turn > 2.4 ? 40 : tMax, (turn > 2.4 ? Math.max(nose, Math.min(R, tMax / Math.tan(turn / 2))) : R) * Math.tan(turn / 2));
    corners.push({ r, q, turn, R, t });
    r.cut[1] = q.cut[0] = t;
  }
  const back = (P) => P.slice().reverse();
  const distTo = (x, z, P) => { let best = [Infinity]; for (let i = 0, s = 0; i + 1 < P.length; i++) { const ex = P[i + 1][0] - P[i][0], ez = P[i + 1][1] - P[i][1], l2 = ex * ex + ez * ez || 1e-9, t = Math.max(0, Math.min(1, ((x - P[i][0]) * ex + (z - P[i][1]) * ez) / l2)), d = Math.hypot(P[i][0] + ex * t - x, P[i][1] + ez * t - z); if (d < best[0]) best = [d, s + t * Math.sqrt(l2), P[i][0] + ex * t, P[i][1] + ez * t]; s += Math.sqrt(l2); } return best; };
  const first = (P, d) => { const o = [P[0]]; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (l >= d) { o.push([P[i - 1][0] + ((P[i][0] - P[i - 1][0]) * d) / l, P[i - 1][1] + ((P[i][1] - P[i - 1][1]) * d) / l]); return o; } o.push(P[i]); d -= l; } return o; };
  const out = [];
  for (const c of corners) {
    if (!(++beat & 3)) yield;
    const { r, q, turn } = c, room = (o, e) => { const [x, y] = o.cut; return x + y > o.len - 0.3 ? (Math.max(0, o.len - 0.3) * o.cut[e]) / (x + y) : o.cut[e]; };
    const C = r.P[r.P.length - 1], ra = room(r, 1), rb = room(q, 0), A = first(back(r.P), ra + 0.05), B = first(q.P, rb + 0.05);
    let best = null;
    for (let R = Math.min(c.R, (Math.min(ra, rb) / Math.tan(turn / 2)) * 1.3); R > 0.2 && !best; R *= 0.85) {
      let lo = null;
      const la = len(A), step = Math.min(0.5, la / 6) || 0.1;
      const f = (s) => {   // the circle that touches A s metres out: how far its rim is from B
        let i = 1, d = s, l = 0;
        for (; i < A.length; i++) { l = Math.hypot(A[i][0] - A[i - 1][0], A[i][1] - A[i - 1][1]); if (d <= l || i === A.length - 1) break; d -= l; }
        const x = (A[i][0] - A[i - 1][0]) / (l || 1), z = (A[i][1] - A[i - 1][1]) / (l || 1), px = A[i - 1][0] + x * d, pz = A[i - 1][1] + z * d;
        const O = [px + z * R, pz - x * R], b = distTo(O[0], O[1], B);   // (A runs out from the corner: the block is on its left)
        return { g: b[0] - R, O, b, p: [px, pz], s };
      };
      for (let s = 0; s <= la + 1e-6; s += step) { const q = f(Math.min(s, la)); if (q.g >= 0) { if (lo) { let u = lo.s, v = q.s; for (let i = 0; i < 14; i++) { const m = (u + v) / 2; if (f(m).g >= 0) v = m; else u = m; } best = f(v); } break; } lo = q; }
      if (best && (best.b[1] >= len(B) - 0.02 || best.g > 0.05)) best = null;
      if (best) best.R = R;
    }
    if (!best) { r.cut[1] = q.cut[0] = 0; continue; }
    const { O, R, s } = best, tb = best.b[1], a0 = Math.atan2(best.p[1] - O[1], best.p[0] - O[0]);
    let sweep = Math.atan2(best.b[3] - O[1], best.b[2] - O[0]) - a0;
    while (sweep > Math.PI) sweep -= 2 * Math.PI;
    while (sweep < -Math.PI) sweep += 2 * Math.PI;
    const big = r.w.rank > 1 && q.w.rank > 1, n = Math.max(2, Math.ceil((Math.abs(sweep) / 1.57) * (R < 1.5 ? 3 : big ? 6 : 4))), arc = [];
    for (let i = 0; i <= n; i++) { const g = a0 + (sweep * i) / n; arc.push([O[0] + Math.cos(g) * R, O[1] + Math.sin(g) * R]); }
    arc[0] = best.p; arc[n] = [best.b[2], best.b[3]];
    r.cut[1] = s; q.cut[0] = tb;
    c.done = { C, A: first(A, s), B: first(B, tb), arc, O, R, wa: r.w, wb: q.w, sa: r.side, sb: q.side, turn, r, q };
    out.push(c.done);
  }
  // What the corners leave of each run, as s along its way.
  const sAt = (r, d) => { for (let i = 1; i < r.P.length; i++) { const l = Math.hypot(r.P[i][0] - r.P[i - 1][0], r.P[i][1] - r.P[i - 1][1]); if (d <= l + 1e-9 || i === r.P.length - 1) return r.S[i - 1] + (r.S[i] - r.S[i - 1]) * Math.min(1, d / (l || 1)); d -= l; } return r.S[0]; };
  for (const c of out) { if (!(++beat & 255)) yield; c.ta = sAt(c.r, c.r.len - c.r.cut[1]); c.tb = sAt(c.q, c.q.cut[0]); c.ca = sAt(c.r, c.r.len); c.cb = sAt(c.q, 0); }
  yield;
  const kept = live.filter((r) => !r.gone && r.len - r.cut[0] - r.cut[1] > 0.02).map((r) => {
    const s0 = sAt(r, r.cut[0]), s1 = sAt(r, r.len - r.cut[1]);
    return { w: r.w, side: r.side, a: Math.min(s0, s1), b: Math.max(s0, s1), P: r.side ? null : r.P, at: r.side ? 0 : r.S[0] };
  });
  yield;
  const gone = live.filter((r) => r.gone && r.side).map((r) => ({ w: r.w, side: r.side, flush: r.gone === 'paint' && r.side < 0, a: Math.min(sAt(r, 0), sAt(r, r.len)), b: Math.max(sAt(r, 0), sAt(r, r.len)) }));
  const trim = (r) => back(first(back(first(r.P, r.len - r.cut[1])), Math.max(0.01, r.len - r.cut[0] - r.cut[1])));
  const arcOf = new Map(out.map((c) => [c.r, c.arc]));
  const rings = isles.map((L) => L.flatMap((r) => [...trim(r), ...(arcOf.get(r) || [])]));
  yield;
  for (const { r, q, ...c } of out) { const v = [c.C, ...c.A.slice(1), ...c.arc.slice(1), ...c.B.slice(0, -1).reverse()]; put({ w: c.wa, v }); }
  for (const v of holes) put({ w: null, v });
  // Whether (x, z) is on a street whose way passes `ok`, or (`paved`) on a paved hole.
  const at = (x, z, ok = () => true, paved = true) => (grid.get(Math.floor(x / CS) * 100003 + Math.floor(z / CS)) || []).some(({ w, v }) => {
    let s = false;
    if (w ? !ok(w) : !paved) return false;
    for (let i = 0, j = v.length - 1; i < v.length; j = i++) if ((v[i][1] > z) !== (v[j][1] > z) && x < ((v[j][0] - v[i][0]) * (z - v[i][1])) / (v[j][1] - v[i][1]) + v[i][0]) s = !s;
    return s;
  });
  return { at, runs: kept, gone, corners: out.map(({ r, q, ...c }) => c), holes, isles: rings, covers };
}

// The line p ([x, z, ...]) in two at s metres along it: [before, after], either of them [] past its ends.
export function cutLine(p, s) {
  if (s <= 0) return [[], [...p]];
  for (let i = 2; i < p.length; i += 2) {
    const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
    if (s < l) { const q = [p[i - 2] + ((p[i] - p[i - 2]) * s) / l, p[i - 1] + ((p[i + 1] - p[i - 1]) * s) / l]; return [[...p.slice(0, i), ...q], [...q, ...p.slice(i)]]; }
    s -= l;
  }
  return [[...p], []];
}

// Streets in the terrain. The survey's 5 m grid smears walls and banks over the streets beside them, which then lean
// sideways by up to a half. Each street's ground is cut and filled to its own height along the middle, with at most LEAN of
// cross fall, running out over the 5 m past its kerbs. t: the terrain's { H, x0, z0, dx, nx, nz }. ways: [{ p, hw, keep }],
// keep: not graded itself, nor is what lies nearer to it than to a street. box: where to; ok(x, z): what may change.
const LEAN = 0.05, RUN = 5, CUT = 1.5, FILL = 3;
export const gradeStreets = (...a) => done(gradeSteps(...a));
export function* gradeSteps(t, heightAt, ways, [bx0, bz0, bx1, bz1], ok) {   // the same, a few streets at a time (breathe.js)
  const { H, x0, z0, dx, nx } = t, best = new Map();
  let beat = 0;
  for (const { p, hw, keep } of ways) {
    if (!(++beat & 3)) yield;
    const S = [];
    for (let i = 0; i + 3 < p.length; i += 2) {
      const l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]), n = Math.max(1, Math.ceil(l / 2.5));
      for (let k = i ? 1 : 0; k <= n; k++) { const x = p[i] + ((p[i + 2] - p[i]) * k) / n, z = p[i + 1] + ((p[i + 3] - p[i + 1]) * k) / n; S.push([x, z, heightAt(x, z)]); }
    }
    for (let i = 0; i < S.length; i++) {
      const [x, z] = S[i];
      if (!(++beat & 63)) yield;
      if (x < bx0 - 20 || x > bx1 + 20 || z < bz0 - 20 || z > bz1 + 20) continue;
      let y = 0, c = 0;
      for (let k = Math.max(0, i - 3); k <= Math.min(S.length - 1, i + 3); k++) { y += S[k][2]; c++; }
      y /= c;
      const R = hw + RUN;
      for (let j = Math.ceil((z - R - z0) / dx); j <= (z + R - z0) / dx; j++) for (let q = Math.ceil((x - R - x0) / dx); q <= (x + R - x0) / dx; q++) {
        const X = x0 + q * dx, Z = z0 + j * dx, d = Math.hypot(X - x, Z - z), k = j * nx + q, b = best.get(k);
        if (d < R && X >= bx0 && X <= bx1 && Z >= bz0 && Z <= bz1 && (!b || d - hw < b[0])) best.set(k, [d - hw, d, y, keep, X, Z]);
      }
    }
  }
  let n = 0;
  for (const [k, [o, d, y, keep, X, Z]] of best) {
    if (!(++beat & 4095)) yield;
    const e = H[k] - y, lim = LEAN * d;
    if (keep || Math.abs(e) <= lim || !ok(X, Z)) continue;
    H[k] += Math.max(-CUT, Math.min(FILL, Math.sign(e) * lim - e)) * Math.min(1, (RUN - o) / (RUN - 1));
    n++;
  }
  return n;
}
