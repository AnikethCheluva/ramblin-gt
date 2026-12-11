// outer_roads: the streets of the far map, beyond what ground.js (the core and its MORE boxes) and the detailed regions lay
// as ribbons. Without it a road out there is only blurry paint in the coarse ground cover.
// - layRoads() is plain geometry (test/outer_roads.test.js). Ways that run on into each other become one chain. Where two
//   chains meet, one lies over the other (over()): the other is cut at its edge, so no asphalt lies on asphalt.
//   Corners get a curb return, streets a kerb and a walk, big roads their lines, side streets a stop bar.
// - A strip lies on the ground as it is drawn (5 m tiles or the 20 m outer mesh): rows where the ground bends, then lifted
//   wherever a triangle of the ground would still come through. Where the two grids meet, or a bridge's deck begins, the
//   strip climbs the step in a ramp.
// - start() builds it a few milliseconds per frame once the game runs, with ground.js's road material, in three meshes that
//   cells.js cuts into squares. groundAt, drawnAt and roadAt count the strips from then on.
import { roadStyle, ribbonHeights } from './ground.js';
import { RECT } from '../regions/downtown.data.js';

const CAR = /^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|service|living_street)(_link)?$/;
const STEP = 2.5, CELL = 24, LIFT = 0.05, KERB = 0.13, FACE = 0.06, WALK = 0.85, EDGE = 0.35;   // m
const LONG = 24, CLEAR = 0.02;            // longest quad; how far the asphalt stands over the ground at least
const T_PLAIN = 0, T_ASPHALT = 1, T_WALK = 2, F_CURB = 16;   // as in ground.js
const lerp = (a, b, f) => a + (b - a) * f, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const keyOf = (x, z) => `${Math.round(x * 10)},${Math.round(z * 10)}`;
const inRing = (x, z, r) => {
  let c = false;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
  return c;
};

// roads: ways as in ctx.world.roads. style(way) -> roadStyle. ground(x, z): the height drawn there; grid(x, z): which mesh
// draws it. decks: ctx.ground.decks. mine(x, z): strips are wanted; theirs(x, z): another's ribbon lies there. clear(ring):
// nothing stands there. taper(id, s, L): how much wider than its
// style theirs is s metres along a way of length L. zone(x, z) -> number of the batch. Returns { batches, chains, stats }; a batch is what
// ground.js's ribbonHeights reads.
export async function layRoads({ roads, style, ground, grid = () => 0, decks = [], mine, theirs = () => false, taper = () => 1, clear = () => true, lines = true, zone = () => 0, lin, due = () => false, rest }) {
  const stats = { chains: 0, quads: 0, corners: 0, square: 0, bars: 0, steps: 0, lift: 0 };

  // ---------------------------------------------------------------- chains
  const close = (x, z) => { for (const a of [0, -40, 40]) for (const b of [0, -40, 40]) if (mine(x + a, z + b)) return true; return false; };
  const ways = [], nodes = new Map();
  for (const r of roads) {
    if (due()) await rest();
    if (r.tunnel || !CAR.test(r.kind) || r.pts.length < 4) continue;
    let near = false;
    for (let i = 0, p = r.pts; i + 3 < p.length && !near; i += 2) for (let k = 0, n = Math.ceil(Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) / 60); k <= n && !near; k++) near = close(lerp(p[i], p[i + 2], k / (n || 1)), lerp(p[i + 1], p[i + 3], k / (n || 1)));
    const st = near && style(r.kind === 'living_street' ? { ...r, kind: 'residential' } : r);
    if (st) ways.push({ r, st, p: r.pts, n: r.pts.length / 2 });
  }
  const node = (x, z) => { const k = keyOf(x, z); let e = nodes.get(k); if (!e) nodes.set(k, (e = { ends: [], mids: 0, pass: new Set(), stop: new Set(), at: [] })); return e; };
  for (const w of ways) for (let i = 0; i < w.n; i++) {
    const e = node(w.p[i * 2], w.p[i * 2 + 1]);
    if (i && i < w.n - 1) { e.mids++; continue; }
    const j = i ? i - 1 : 1, dx = w.p[j * 2] - w.p[i * 2], dz = w.p[j * 2 + 1] - w.p[i * 2 + 1], l = Math.hypot(dx, dz) || 1;
    e.ends.push({ w, end: i ? 1 : 0, dx: dx / l, dz: dz / l });
  }
  const link = new Map();   // way end -> the way end it runs on into
  for (const e of nodes.values()) {
    const E = e.ends, two = E.length === 2 && !e.mids, pairs = [];
    for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
      const a = E[i], b = E[j], dot = a.dx * b.dx + a.dz * b.dz;
      if (two ? dot < 0.35 : dot < -0.5 && a.w.r.oneway === b.w.r.oneway && a.w.st.rank > 1 === b.w.st.rank > 1) pairs.push([-dot + (a.w.r.name && a.w.r.name === b.w.r.name ? 0.3 : 0) + (a.w.st.rank === b.w.st.rank ? 0.2 : 0), a, b]);
    }
    for (const [, a, b] of pairs.sort((p, q) => q[0] - p[0])) if (!a.to && !b.to) { a.to = b; b.to = a; link.set(a.w, { ...link.get(a.w), [a.end]: b }); link.set(b.w, { ...link.get(b.w), [b.end]: a }); }
  }
  const chains = [], used = new Set();
  const walk = (w, end) => {   // from way w, entered at `end`
    const c = { id: chains.length, parts: [], pts: [], loop: false, on: new Set(), cut: { 1: [], '-1': [] }, box: [], rows: [] };
    for (let at = { w, end }; at; ) {
      if (used.has(at.w)) { c.loop = at.w === w; break; }
      used.add(at.w);
      const flip = at.end === 1, p = at.w.p, n = at.w.n, from = Math.max(0, c.pts.length - 1);
      for (let i = 0; i < n; i++) {
        const k = flip ? n - 1 - i : i, x = p[k * 2], z = p[k * 2 + 1], q = c.pts[c.pts.length - 1];
        if (!q || Math.hypot(q[0] - x, q[1] - z) > 0.05) c.pts.push([x, z]);
      }
      c.parts.push({ ...at.w, flip, from });
      at = link.get(at.w)?.[flip ? 0 : 1];
    }
    if (c.pts.length > 1) chains.push(c);
  };
  for (const w of ways) for (const end of [0, 1]) if (!used.has(w) && !link.get(w)?.[end]) walk(w, end);
  for (const w of ways) if (!used.has(w)) walk(w, 0);
  stats.chains = chains.length;
  for (const c of chains) {
    c.rank = Math.max(...c.parts.map((p) => p.st.rank));
    c.pr = c.rank * 100 + Math.max(...c.parts.map((p) => p.st.hw)) * 2;
    c.wide = c.parts.some((p) => p.st.hw > 5.3);   // needs a vertex in the middle
    c.keys = c.pts.map(([x, z]) => keyOf(x, z));
    c.keys.forEach((k, i) => { const e = nodes.get(k); (i && i < c.keys.length - 1) || c.loop ? e.pass.add(c) : e.stop.add(c); });
  }

  // ---------------------------------------------------------------- samples every STEP m: place, normal (mitred), half width, deck
  for (const c of chains) {
    if (due()) await rest();
    const P = c.pts, last = P.length - 1, grow = [0, 0];
    if (!c.loop) for (const i of [0, last]) {
      const e = nodes.get(c.keys[i]), on = [...e.pass].filter((a) => a !== c), by = [...e.stop].filter((a) => a !== c);
      for (const a of on) c.on.add(a);
      // ends that only meet each other run on a little, or a wedge stays open between them
      if (!on.length && by.length) grow[i ? 1 : 0] = 0.7 * Math.min(c.parts[i ? c.parts.length - 1 : 0].st.hw, Math.max(...by.map((a) => a.parts[0].st.hw)));
    }
    const X = [], Z = [], K = [], vert = [];   // K: the part of the piece after a sample; vert: sample of each point
    let part = 0;
    const add = (x, z) => { X.push(x); Z.push(z); K.push(part); };
    for (let i = 0; i < last; i++) {
      while (part + 1 < c.parts.length && c.parts[part + 1].from <= i) part++;
      const [ax, az] = P[i], [bx, bz] = P[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / STEP));
      if (!i && grow[0]) add(ax - ((bx - ax) / L) * grow[0], az - ((bz - az) / L) * grow[0]);
      vert.push(X.length);
      for (let k = 0; k < n; k++) add(lerp(ax, bx, k / n), lerp(az, bz, k / n));
      if (i === last - 1) { vert.push(X.length); add(bx, bz); if (grow[1]) add(bx + ((bx - ax) / L) * grow[1], bz + ((bz - az) / L) * grow[1]); }
    }
    const n = X.length, S = new Float64Array(n), NX = new Float32Array(n), NZ = new Float32Array(n), HW = new Float32Array(n);
    for (let i = 1; i < n; i++) S[i] = S[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]);
    for (let i = 0; i < n; i++) {
      const d = (a, b) => { const l = S[b] - S[a] || 1; return [(X[b] - X[a]) / l, (Z[b] - Z[a]) / l]; };
      const p = i ? d(i - 1, i) : c.loop ? d(n - 2, n - 1) : d(0, 1), q = i < n - 1 ? d(i, i + 1) : c.loop ? d(0, 1) : p;
      let tx = p[0] + q[0], tz = p[1] + q[1];
      const l = Math.hypot(tx, tz) || 1, m = Math.min(2, 2 / l);
      tx /= l; tz /= l;
      NX[i] = -tz * m; NZ[i] = tx * m;
      HW[i] = Math.max(c.parts[K[i]].st.hw, i ? c.parts[K[i - 1]].st.hw : 0);
    }
    Object.assign(c, { X, Z, K, S, NX, NZ, HW, n, L: S[n - 1], vert, D: new Array(n).fill(null) });
    // a wider part narrows into the next over some metres
    for (let i = 1; i < n; i++) if (K[i] !== K[i - 1]) {
      const a = c.parts[K[i - 1]].st.hw, b = c.parts[K[i]].st.hw, dw = Math.abs(a - b), dir = a > b ? 1 : -1;
      const T = Math.max(12, 12 * dw);
      for (let k = i; k >= 0 && k < n && Math.abs(S[k] - S[i]) < T && (k === i || K[dir > 0 ? k : Math.min(k, n - 2)] === K[dir > 0 ? i : i - 1]); k += dir) HW[k] = Math.max(HW[k], lerp(Math.max(a, b), Math.min(a, b), Math.abs(S[k] - S[i]) / T));
    }
    // at another's ribbon as wide as that is there
    const out = new Uint8Array(n), home = (i) => vert[c.parts[i].from], lens = c.parts.map((p, i) => (i + 1 < c.parts.length ? S[home(i + 1)] : S[vert[last]]) - S[home(i)]);
    for (let i = 0; i < n; i++) if (!mine(X[i], Z[i])) { const k = K[i], p = c.parts[k], s = clamp(S[i] - S[home(k)], 0, lens[k]); out[i] = 1; HW[i] = p.st.hw * taper(p.r.id, p.flip ? lens[k] - s : s, lens[k]); }
    for (let i = 1; i < n; i++) if (out[i] !== out[i - 1]) { const dir = out[i] ? -1 : 1, o = out[i] ? i : i - 1; for (let k = o + dir; k >= 0 && k < n && !out[k] && Math.abs(S[k] - S[o]) < 25; k += dir) HW[k] = lerp(HW[o], HW[k], Math.abs(S[k] - S[o]) / 25); }
    // the deck a bridge rides, and its run on over the approaches
    for (let i = 0; i < n; i++) {
      const r = c.parts[K[i]].r;
      if (r.bridge) c.D[i] = decks.find((d) => d.id === r.id && inRing(X[i], Z[i], d.ring)) || decks.find((d) => d.kind === 'bridge' && inRing(X[i], Z[i], d.ring)) || null;
    }
    for (const dir of [1, -1]) for (let i = dir > 0 ? 1 : n - 2; i >= 0 && i < n; i += dir) { const d = c.D[i - dir]; if (d && !c.D[i] && inRing(X[i], Z[i], d.ring)) c.D[i] = d; }
    c.keys.forEach((k, i) => nodes.get(k).at.push([c, S[vert[i]], c.loop || (i && i < last) ? 0 : i ? -1 : 1]));   // 0: passes, else the way it leaves
  }
  const seat = (c, s) => {   // sample before s, and how far on to the next
    let a = 0, b = c.n - 2;
    while (a < b) { const m = (a + b + 1) >> 1; if (c.S[m] <= s) a = m; else b = m - 1; }
    return [a, clamp((s - c.S[a]) / (c.S[a + 1] - c.S[a] || 1), 0, 1)];
  };
  const hwAt = (c, s) => { const [i, f] = seat(c, s); return lerp(c.HW[i], c.HW[i + 1], f); };
  const pt = (c, s, u) => { const [i, f] = seat(c, s); return [lerp(c.X[i] + c.NX[i] * u, c.X[i + 1] + c.NX[i + 1] * u, f), lerp(c.Z[i] + c.NZ[i] * u, c.Z[i + 1] + c.NZ[i + 1] * u, f)]; };
  const deckOf = (c, s) => { const [i] = seat(c, s); return c.D[i] || c.D[i + 1]; };
  // a street that ends on a bridge comes up to its deck
  for (const { at } of nodes.values()) for (const [c, , way] of at) if (way && c.on.size) for (const [a, s] of at) {
    const d = c.on.has(a) && deckOf(a, s);
    if (d) for (let i = way > 0 ? 0 : c.n - 1; i >= 0 && i < c.n && !c.D[i] && inRing(c.X[i], c.Z[i], d.ring); i += way) c.D[i] = d;
  }
  const G = (c, s, u) => { const [x, z] = pt(c, s, u), d = deckOf(c, s); return d && inRing(x, z, d.ring) ? Math.max(d.heightAt(x, z), ground(x, z)) : ground(x, z); };

  // ---------------------------------------------------------------- who lies over whom
  const over = (a, b) => (b.on.has(a) !== a.on.has(b) ? b.on.has(a) : a.pr !== b.pr ? a.pr > b.pr : a.id < b.id);
  const cells = new Map();
  for (const c of chains) {
    if (due()) await rest();
    for (let i = 0; i + 1 < c.n; i++) {
      const e = Math.max(c.HW[i], c.HW[i + 1]) + WALK + STEP + 0.1;
      for (let a = Math.floor((Math.min(c.X[i], c.X[i + 1]) - e) / CELL); a <= Math.floor((Math.max(c.X[i], c.X[i + 1]) + e) / CELL); a++)
        for (let b = Math.floor((Math.min(c.Z[i], c.Z[i + 1]) - e) / CELL); b <= Math.floor((Math.max(c.Z[i], c.Z[i + 1]) + e) / CELL); b++) {
          const k = a * 100000 + b, l = cells.get(k);
          if (l) l.push(c, i); else cells.set(k, [c, i]);
        }
    }
  }
  // The carriageway of another chain at (x, z) on the same level, `m` metres past its edge counted too: { c, s, u } or null.
  function hit(self, deck, x, z, m, only) {
    const l = cells.get(Math.floor(x / CELL) * 100000 + Math.floor(z / CELL));
    if (l) for (let k = 0; k < l.length; k += 2) {
      const c = l[k], i = l[k + 1];
      if (c === self || (only && !only(c)) || (c.D[i] || c.D[i + 1]) !== deck) continue;
      // between the mitres of the piece, and no further from its line than it is wide: as it is drawn
      const px = x - c.X[i], pz = z - c.Z[i], a = px * c.NZ[i] - pz * c.NX[i], b = (c.X[i + 1] - x) * c.NZ[i + 1] - (c.Z[i + 1] - z) * c.NX[i + 1];
      if (a < 0 || b < 0) continue;
      const t = a / (a + b || 1), u = (pz * (c.X[i + 1] - c.X[i]) - px * (c.Z[i + 1] - c.Z[i])) / (c.S[i + 1] - c.S[i]);
      if (Math.abs(u) < lerp(c.HW[i], c.HW[i + 1], t) + m) return { c, s: lerp(c.S[i], c.S[i + 1], t), u };
    }
    return null;
  }

  // ---------------------------------------------------------------- corners
  const fillets = [], bars = [];
  for (const [key, e] of nodes) {
    if (due()) await rest();
    if (new Set(e.at.map((q) => q[0])).size < 2) continue;
    const [nx, nz] = key.split(',').map((v) => v / 10);
    if (!mine(nx, nz)) continue;
    const legs = [];
    for (const [c, s, way] of e.at) for (const dir of way ? [way] : [1, -1]) {
      // up to the next junction along it, or its end
      let room = dir > 0 ? c.L - s : s;
      c.keys.forEach((k, i) => { const d = (c.S[c.vert[i]] - s) * dir; if (d > 0.5 && d < 2 * room && nodes.get(k).pass.size + nodes.get(k).stop.size > 1) room = Math.min(room, d / 2); });
      const [x, z] = pt(c, clamp(s + dir * Math.min(10, room), 0, c.L), 0), [x0, z0] = pt(c, s, 0);
      if (room > 1) legs.push({ c, s, dir, room, a: Math.atan2(z - z0, x - x0), hw: hwAt(c, s + dir * Math.min(5, room)), ext: 0, ends: !!way, rk: 0 });
    }
    legs.sort((a, b) => a.a - b.a);
    for (let i = 0; i < legs.length && legs.length > 1; i++) {
      const a = legs[i], b = legs[(i + 1) % legs.length], g = (((b.a - a.a) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), sin = Math.sin(g), cos = Math.cos(g);
      if (a.c === b.c || g < 0.5 || g > 2.65) continue;
      const ca = (b.hw + a.hw * cos) / sin, cb = (a.hw + b.hw * cos) / sin, sa = a.dir, sb = -b.dir;   // how far out the kerb lines cross; which side of each chain
      const R = Math.min(9, Math.max(3.5, 0.8 * Math.min(a.hw, b.hw) + 1.5));
      let t = Math.min(R / Math.tan(g / 2), 12, a.room - ca, b.room - cb), f = null;
      for (; t > 1.2 && !f; t /= 2) {
        const s1 = a.s + a.dir * (ca + t), s2 = b.s + b.dir * (cb + t), A = pt(a.c, s1, sa * hwAt(a.c, s1)), B = pt(b.c, s2, sb * hwAt(b.c, s2));
        const A0 = pt(a.c, s1 - a.dir * 0.5, sa * hwAt(a.c, s1)), B0 = pt(b.c, s2 - b.dir * 0.5, sb * hwAt(b.c, s2));
        const ux = A0[0] - A[0], uz = A0[1] - A[1], vx = B0[0] - B[0], vz = B0[1] - B[1], den = ux * vz - uz * vx;
        if (Math.abs(den) < 0.02) continue;
        const q = ((B[0] - A[0]) * vz - (B[1] - A[1]) * vx) / den, C = [A[0] + ux * q, A[1] + uz * q];
        if (q < 0 || Math.hypot(C[0] - A[0], C[1] - A[1]) > 3 * t + 2 || Math.hypot(C[0] - B[0], C[1] - B[1]) > 3 * t + 2) continue;
        const M = [(A[0] + B[0] + 2 * C[0]) / 4, (A[1] + B[1] + 2 * C[1]) / 4], dk = deckOf(a.c, s1);
        const other = (c) => c !== a.c && c !== b.c;
        if (![A, B, C, M].every(([x, z]) => mine(x, z) && !hit(null, dk, x, z, 0, other)) || dk !== deckOf(b.c, s2) || !clear([...A, ...C, ...B])) continue;
        f = { a: a.c, s1, sa, b: b.c, s2, sb, A, B, C, dk, da: a.dir, db: b.dir };
      }
      if (f) {
        fillets.push(f); stats.corners++;
        a.c.cut[sa].push([Math.min(a.s, f.s1), Math.max(a.s, f.s1)]); b.c.cut[sb].push([Math.min(b.s, f.s2), Math.max(b.s, f.s2)]);
      } else stats.square++;
      if (b.c.rank > 1 || a.c.rank === 1) { a.ext = Math.max(a.ext, f ? Math.abs(f.s1 - a.s) : ca); a.rk = Math.max(a.rk, b.c.rank); }
      if (a.c.rank > 1 || b.c.rank === 1) { b.ext = Math.max(b.ext, f ? Math.abs(f.s2 - b.s) : cb); b.rk = Math.max(b.rk, a.c.rank); }
    }
    for (const c of new Set(legs.map((l) => l.c))) {   // no lane lines in the junction
      const l = legs.filter((q) => q.c === c && q.ext);
      if (l.length) c.box.push([Math.min(l[0].s, ...l.map((q) => q.s + q.dir * q.ext)), Math.max(l[0].s, ...l.map((q) => q.s + q.dir * q.ext))]);
    }
    if (lines) for (const l of legs) if (l.ext && l.c.rank > 1 && (l.rk > l.c.rank || (l.ends && l.rk === l.c.rank)) && l.room > l.ext + 4) bars.push(l);
  }
  for (const c of chains) if (due()) await rest(); else c.box = c.box.sort((a, b) => a[0] - b[0]).reduce((o, b) => { const l = o[o.length - 1]; if (l && b[0] < l[1] + 6) l[1] = Math.max(l[1], b[1]); else o.push([...b]); return o; }, []);

  // ---------------------------------------------------------------- batches
  const batches = new Map(), colours = new Map();
  const col = (hex) => { let k = colours.get(hex); if (!k) colours.set(hex, (k = lin(hex))); return k; };
  const batch = (x, z) => { const k = zone(x, z); let b = batches.get(k); if (!b) batches.set(k, (b = { pos: [], col: [], road: [], misc: [], idx: [], n: 0 })); return b; };
  const vert = (b, x, y, z, u, v, hw, code, jf, layer, k) => { b.pos.push(x, y, z); b.col.push(k.r, k.g, k.b); b.road.push(u, v, hw, code); b.misc.push(jf, layer); return b.n++; };
  // m points across, two rows of them from a and b: in the order ribbonHeights reads as quads
  const strip = (b, p, q, m) => { for (let i = 0; i < m - 1; i++) b.idx.push(p + i, p + i + 1, q + i, p + i + 1, q + i + 1, q + i); };
  const codeOf = (st) => (st.conc ? -1 : 1) * (st.T + 8 * (lines ? st.F : st.F & F_CURB) + 512 * (st.lanes || 0) + (lines ? 8192 * (st.bike || 0) + 32768 * (st.park || 0) + 131072 * (st.lb || 0) + 2097152 * (st.cyc || 0) : 0));
  // what runs beside the asphalt: a kerb and a walk, a kerb alone (trunk roads), or a flat concrete edge (ramps, drives)
  const side = ({ st, r }) => (st.F & F_CURB ? { kerb: true, w: /^trunk/.test(r.kind) ? EDGE : WALK } : { kerb: false, w: EDGE });

  // ---------------------------------------------------------------- the strips, what lies over others first
  const order = [], seen = new Set();
  const visit = (c) => { if (seen.has(c)) return; seen.add(c); for (const a of c.on) visit(a); order.push(c); };
  for (const c of [...chains].sort((a, b) => b.pr - a.pr)) visit(c);
  // The asphalt of chain c at (s, u), where its rows are there already.
  const surf = (c, s, u) => {
    const R = c.rows;
    let a = 0, b = R.length - 1;
    if (b < 1 || s < R[0].s - 0.1 || s > R[b].s + 0.1) return null;
    while (b - a > 1) { const m = (a + b) >> 1; if (R[m].s <= s) a = m; else b = m; }
    const f = clamp((s - R[a].s) / (R[b].s - R[a].s || 1), 0, 1), hw = hwAt(c, s), k = clamp(u / hw, -1, 1), at = (r) => r.up + (k < 0 ? lerp(r.y[2], r.y[1], -k) : lerp(r.y[2], r.y[3], k));
    return lerp(at(R[a]), at(R[b]), f);
  };
  for (const c of order) {
    if (due()) await rest();
    // ---- the stretches to lay
    const here = (s) => mine(...pt(c, s, 0)), turn = (f, a, b) => { const v = f(a); for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (f(m) === v) a = m; else b = m; } return (a + b) / 2; };
    const runs = [];
    for (let i = 0, on = false, s0 = 0; i < c.n; i++) {
      const m = here(c.S[i]);
      if (m && !on) s0 = i ? turn(here, c.S[i - 1], c.S[i]) : 0;
      if (on && !m) runs.push([s0, turn(here, c.S[i - 1], c.S[i])]);
      on = m;
      if (on && i === c.n - 1) runs.push([s0, c.L]);
    }
    for (const r of runs) r.push(r[0], r[1]);   // where it changes hands
    for (const r of runs) for (const [k, dir] of [[0, -1], [1, 1]]) {   // on to the other's ribbon, which may begin some way inside its box
      if (r[k] < 0.01 || r[k] > c.L - 0.01) continue;
      let d = 0;
      while (d < 25 && !theirs(...pt(c, r[k] + dir * d, 0))) d += 0.25;
      r[k] = clamp(r[k] + dir * (d < 25 ? d + 1 : 8), 0, c.L);
    }
    if (!runs.length) continue;

    // ---- steps in the ground below it: metres along, height, at the left edge, the middle and the right edge
    const label = (s, u) => { const [x, z] = pt(c, s, u), d = deckOf(c, s); return d && inRing(x, z, d.ring) ? d : grid(x, z); };
    const J = [-1, 0, 1].map((k) => {
      const l = [];
      for (let i = 0, p = null; i < c.n; i++) {
        const u = (s) => k * hwAt(c, s), f = (s) => label(s, u(s)), q = f(c.S[i]);
        if (i && q !== p) { const s = turn(f, c.S[i - 1], c.S[i]), d = clamp(G(c, s + 0.02, u(s)) - G(c, s - 0.02, u(s)), -3.5, 3.5); if (Math.abs(d) > 0.03) { l.push([s, d, clamp(Math.abs(d) * 14, 6, 40)]); stats.steps = Math.max(stats.steps, Math.abs(d)); } }
        p = q;
      }
      return l;
    });
    // where another's ribbon lies on the low side of such a step, the ramp goes down over it
    for (const r of runs) for (const l of J) for (const [at, d, L] of l) if (d > 0 && Math.abs(at - r[2]) < 4) r[0] = Math.max(0, Math.min(r[0], at - L)); else if (d < 0 && Math.abs(at - r[3]) < 4) r[1] = Math.min(c.L, Math.max(r[1], at + L));
    const ramp = (s, k) => { let y = 0; for (const [at, d, L] of J[k]) { const e = d > 0 ? at - s : s - at; if (e >= 0.03 && e < L) y = Math.max(y, Math.abs(d) * (1 - e / L)); } return y; };
    const bent = J.some((l) => l.length), G5 = (s, u) => G(c, s, u);   // (the outer edges go down to the ground beside a ramp)
    const high = (s, k) => { for (const [at, d] of J[k]) if (Math.abs(s - at) < 0.03) return d > 0 ? at + 0.03 : at - 0.03; return s; };   // at the step itself: its upper side
    const base = (s, u) => { if (!bent) return G(c, s, u); const k = clamp(u / hwAt(c, s), -1, 1), y = G(c, high(s, Math.round(k) + 1), u), m = ramp(s, 1); return y + (k < 0 ? lerp(m, ramp(s, 0), -k) : lerp(m, ramp(s, 2), k)); };

    // ---- what changes along it: covered by another (left, middle, right), kerb (left, right), nothing else near (32)
    const edgeW = (s) => side(c.parts[c.K[seat(c, s)[0]]]).w + FACE;
    const free = new Uint8Array(c.n), lay = (a) => over(a, c);
    for (let i = 0; i < c.n; i++) { if (due()) await rest(); free[i] = [-1, 0, 1].some((k) => hit(c, c.D[i], c.X[i] + c.NX[i] * k * c.HW[i], c.Z[i] + c.NZ[i] * k * c.HW[i], WALK + STEP)) ? 0 : 1; }
    const state = (s) => {
      const i = seat(c, s)[0], hw = hwAt(c, s), dk = deckOf(c, s);
      let v = 0;
      if (free[i] && free[i + 1]) v = 24;
      else {
        for (const k of [-1, 0, 1]) { const [x, z] = pt(c, s, k * hw); if (hit(c, dk, x, z, -0.005, lay)) v |= 1 << (k + 1); }
        for (const k of [-1, 1]) if (!hit(c, dk, ...pt(c, s, k * (hw + 0.05)), 0) && !hit(c, dk, ...pt(c, s, k * (hw + edgeW(s))), 0)) v |= k < 0 ? 8 : 16;
      }
      for (const k of [-1, 1]) if (c.cut[k].some(([a, b]) => s > a && s < b)) v &= k < 0 ? ~8 : ~16;
      return v;
    };
    const us = (s) => { const h = hwAt(c, s), w = edgeW(s); return [-h - w, -h, 0, h, h + w]; };
    // [left, right] of what is left of the cross-section at s; v: state there
    const cutAt = (s, v) => {
      const h = hwAt(c, s), dk = deckOf(c, s), cov = (u) => !!hit(c, dk, ...pt(c, s, u), -0.005, lay), gap = (u0, u1) => { for (let i = 0; i < 12; i++) { const m = (u0 + u1) / 2; if (cov(m)) u0 = m; else u1 = m; } return u1; };
      const open = !(v & 2) ? 0 : !(v & 1) ? -h : h;   // (not covered)
      return [v & 1 ? gap(-h, open) : -h, v & 4 ? gap(h, open) : h];
    };
    const memo = new Map(), at5 = (i) => { let v = memo.get(i); if (!v) { const s = c.S[i]; memo.set(i, (v = us(s).map((u, i) => [...pt(c, s, u), (i % 4 ? base : G5)(s, u)]))); } return v; };   // [x, z, y] of the five at sample i

    for (const [from, to] of runs) {
      const stops = [from, to], mark = (s) => { if (s > from + 0.02 && s < to - 0.02) stops.push(s); };
      for (const k of [-1, 1]) for (const q of c.cut[k]) q.forEach(mark);
      c.box.forEach((q) => q.forEach(mark));
      for (const l of J) for (const [s] of l) mark(s);
      for (let i = 1; i < c.n; i++) {
        if (c.S[i] < from || c.S[i - 1] > to) continue;
        if (due()) await rest();
        if (i < c.n - 1 && c.K[i] !== c.K[i - 1]) mark(c.S[i]);
        const zn = (s) => zone(...pt(c, s, 0));
        if (zn(c.S[i]) !== zn(c.S[i - 1])) mark(turn(zn, c.S[i - 1], c.S[i]));
        if (free[i] && free[i - 1]) continue;
        for (let a = Math.max(from, c.S[i - 1]), v = state(a + 0.001), e = Math.min(to, c.S[i]); a < e - 0.01;) {
          const b = Math.min(e, a + 0.5), w = state(b - 0.001);
          if (w !== v) { for (let lo = a, hi = b, was = v; was !== w;) { const s = turn((q) => state(q) === was, lo, hi); mark(s); lo = s + 0.002; hi = b; const n = state(Math.min(lo, hi)); if (n === was || lo >= hi) break; was = n; } }   // each change of several
          a = b; v = w;
        }
      }
      stops.sort((a, b) => a - b);
      const M = stops.filter((s, i) => !i || s - stops[i - 1] > 0.02 || i === stops.length - 1);

      // ---- rows: at every stop, and between them only where the ground or the street bends
      const rows = [], quads = [], row = (s) => { const u = us(s), low = here(s) ? 0 : 1, y = u.map((u, i) => (i % 4 ? base : G5)(s, u) + LIFT - low * 0.025); if (!c.wide) y[2] = (y[1] + y[3]) / 2; return { s, u, y, up: 0, lo: 0, ro: 0, low: low * 0.2 }; };   // low: under another's ribbon
      rows.push(row(M[0]));
      for (let i = 0; i + 1 < M.length; i++) {
        if (due()) await rest();
        const p = M[i], q = M[i + 1], v = state((p + q) / 2), whole = !(v & 7), part = c.K[seat(c, (p + q) / 2)[0]];
        const jf = whole && !c.box.some(([a, b]) => (p + q) / 2 > a && (p + q) / 2 < b) ? 1 : 0;
        const add = (s) => { rows.push(row(s)); quads.push({ a: rows[rows.length - 2], b: rows[rows.length - 1], v, jf, part: c.parts[part] }); };
        const split = (a, b, n) => {   // a cut edge with a corner in it
          const m = (a + b) / 2, A = cutAt(a + 0.004, v), B = cutAt(b - 0.004, v);
          if (n && b - a > 0.2 && cutAt(m, v).some((u, i) => Math.abs(u - (A[i] + B[i]) / 2) > 0.08)) { split(a, m, n - 1); add(m); split(m, b, n - 1); }
        };
        const put = (s) => { if (!whole && (v & 7) < 7) split(rows[rows.length - 1].s, s, 4); add(s); };
        let k = seat(c, p)[0] + 1;
        while (k < c.n && c.S[k] < p + 0.3) k++;
        let A = { s: p, at: us(p).map((u, i) => [...pt(c, p, u), (i % 4 ? base : G5)(p, u)]) };
        while (k < c.n && c.S[k] < q - 0.3) {   // the furthest row that a straight piece from A still reaches
          let e = k;
          if (whole) for (let j = k + 1; j < c.n && c.S[j] < q - 0.3 && c.S[j] - A.s < LONG; j++) {
            const B = at5(j);
            let ok = true;
            for (let n = k; n < j && ok; n++) { const f = (c.S[n] - A.s) / (c.S[j] - A.s); ok = at5(n).every((o, g) => { const d = o[2] - lerp(A.at[g][2], B[g][2], f); return d < 0.05 && d > -0.14 && Math.hypot(o[0] - lerp(A.at[g][0], B[g][0], f), o[1] - lerp(A.at[g][1], B[g][1], f)) < 0.05; }); }
            if (!ok) break;
            e = j;
          }
          put(c.S[e]); A = { s: c.S[e], at: at5(e) }; k = e + 1;
        }
        put(q);
      }
      // ---- lift what the ground would still come through
      for (const { a, b, v, part } of quads) {
        if (due()) await rest();
        const n = Math.max(1, Math.ceil((b.s - a.s) / 1.25)), sd = side(part), A = v & 7 ? cutAt(a.s + 0.004, v) : [a.u[1], a.u[3]], B = v & 7 ? cutAt(b.s - 0.004, v) : [b.u[1], b.u[3]];
        let up = 0, lo = 0, ro = 0;
        for (let i = 0; i <= n; i++) {
          const f = i / n, s = lerp(a.s, b.s, f), hw = lerp(a.u[3], b.u[3], f), ya = (g) => lerp(a.y[g], b.y[g], f);
          if ((v & 7) < 7) for (let g = 0; g <= 6; g++) { const u = lerp(lerp(A[0], B[0], f), lerp(A[1], B[1], f), g / 6); up = Math.max(up, G(c, s, u) + CLEAR - (u < 0 ? lerp(ya(2), ya(1), -u / hw) : lerp(ya(2), ya(3), u / hw))); }
          for (const k of [-1, 1]) if (v & (k < 0 ? 8 : 16)) for (const w of [0.4, 0.7, 1]) {
            const e = k < 0 ? 1 : 3, o = k < 0 ? 0 : 4, d = (G(c, s, k * (hw + sd.w * w)) + CLEAR - lerp(ya(e) + (sd.kerb ? KERB : 0), ya(o), w)) / w;
            if (k < 0) lo = Math.max(lo, d); else ro = Math.max(ro, d);
          }
        }
        for (const r of [a, b]) { r.up = Math.max(r.up, up); r.lo = Math.max(r.lo, lo); r.ro = Math.max(r.ro, ro); }
        stats.lift = Math.max(stats.lift, up);
      }
      c.rows.push(...rows);

      // ---- triangles
      let last = null;
      for (const q of quads) {
        if (due()) await rest();
        const { a, b, v, jf, part } = q, st = part.st, f = part.flip ? -1 : 1, mid = (a.s + b.s) / 2, B = batch(...pt(c, mid, 0)), dk = deckOf(c, mid), sd = side(part);
        if ((v & 7) === 7) { last = null; continue; }
        const k = col(st.col), code = codeOf(st), join = last && last.q.b === a && last.B === B && last.q.part === part ? last : null;
        const line = (r, us, y) => us.map((u, i) => [...pt(c, r.s, u), u, y[i]]), hw = (r) => r.u[3];
        const now = { q, B };
        if (!(v & 7)) {
          const wide = c.wide, emit = (r) => { const n = B.n; for (const [x, z, u, y] of line(r, wide ? [r.u[1], 0, r.u[3]] : [r.u[1], r.u[3]], wide ? [r.y[1], r.y[2], r.y[3]] : [r.y[1], r.y[3]])) vert(B, x, y + r.up, z, ((f * u) / hw(r)) * st.hw, r.s, st.hw, code, jf, st.layer - r.low, k); return n; };
          const p = join?.road !== undefined && join.q.jf === jf ? join.road : emit(a);
          strip(B, p, (now.road = emit(b)), wide ? 3 : 2);
        } else {   // cut at the edge of the one that lies over it
          const cutRow = (r, s) => {
            const h = hwAt(c, s);
            return cutAt(s, v).map((u, i) => {
              const e = Math.abs(u) < h - 0.001 || (v & (i ? 4 : 1)), [x, z] = pt(c, r.s, u), o = e ? hit(c, dk, x, z, 0.1, lay) : null, y = o ? surf(o.c, o.s, o.u) : null;
              return [x, z, u, y ?? base(r.s, u) + LIFT - r.low / 8 + r.up];
            });
          };
          const e = Math.min(0.004, (b.s - a.s) / 4), emit = (R, r) => { const n = B.n; for (const [x, z, u, y] of R) vert(B, x, y, z, ((f * u) / hw(r)) * st.hw, r.s, st.hw, code, 0, st.layer - r.low, k); return n; };
          strip(B, emit(cutRow(a, a.s + e), a), emit(cutRow(b, b.s - e), b), 2);
        }
        for (const g of [-1, 1]) if (v & (g < 0 ? 8 : 16)) {
          const e = g < 0 ? 1 : 3, o = g < 0 ? 0 : 4, key = g < 0 ? 'l' : 'r', grey = col('#C8C2B4');
          const emit = (r) => {
            const n = B.n, h = g * hw(r), top = r.y[e] + r.up + KERB, foot = r.y[o] - 0.01 + (g < 0 ? r.lo : r.ro), out = h + g * (sd.w + FACE), V = (u, y, ua, w, code, layer, jf, k) => { const [x, z] = pt(c, r.s, u); vert(B, x, y, z, ua, r.s, w, code, jf, layer, k); };
            const road = [() => V(h, r.y[e] + r.up, g * st.hw, st.hw, T_ASPHALT + 8 * F_CURB, st.layer, 1, k), () => V(h + g * FACE, top, g * st.hw, st.hw, T_ASPHALT + 8 * F_CURB, st.layer, 1, k)];
            const walk = [() => V(h + g * FACE, top, (-g * sd.w) / 2, sd.w / 2, T_WALK, 1.1, 1, grey), () => V(out, foot, (g * sd.w) / 2, sd.w / 2, T_WALK, 1.1, 1, grey)];
            const flat = [() => V(h, r.y[e] + r.up, 0, 1, T_PLAIN, 1.1, 1, grey), () => V(h + g * sd.w, Math.min(foot, r.y[e] + r.up + 0.02), 0, 1, T_PLAIN, 1.1, 1, grey)];
            for (const l of sd.kerb ? [road, walk] : [flat]) (g < 0 ? l.reverse() : l).forEach((h) => h());
            return n;
          };
          const p = join?.[key] ?? emit(a), n = (now[key] = emit(b));
          strip(B, p, n, 2);
          if (sd.kerb) strip(B, p + 2, n + 2, 2);
        }
        stats.quads++;
        last = now;
      }
    }
  }

  // ---------------------------------------------------------------- curb returns: a fan from the crossing of the kerb lines to the arc
  for (const f of fillets) {
    if (due()) await rest();
    const on = (c, s) => c.parts[c.K[seat(c, s)[0]]], pa = on(f.a, f.s1), pb = on(f.b, f.s2), sa = side(pa), sb = side(pb), st = (f.a.pr > f.b.pr ? pa : pb).st, kerb = sa.kerb || sb.kerb;
    const gy = (x, z) => (f.dk && inRing(x, z, f.dk.ring) ? Math.max(f.dk.heightAt(x, z), ground(x, z)) : ground(x, z)), { A, B: E, C } = f, N = Math.hypot(A[0] - E[0], A[1] - E[1]) > 7 ? 5 : 3;
    const yA = surf(f.a, f.s1, f.sa * 99) ?? gy(...A) + LIFT, yB = surf(f.b, f.s2, f.sb * 99) ?? gy(...E) + LIFT, b = batch(...C), k = col(st.col), code = codeOf({ ...st, F: st.F & F_CURB });
    const p = [];
    for (let i = 0; i <= N; i++) { const t = i / N, x = (1 - t) ** 2 * A[0] + 2 * t * (1 - t) * C[0] + t * t * E[0], z = (1 - t) ** 2 * A[1] + 2 * t * (1 - t) * C[1] + t * t * E[1]; p.push([x, z, !i ? yA : i === N ? yB : gy(x, z) + LIFT]); }
    // the corner lies on the edge of the one on top; the whole fan over the ground
    const onA = hit(f.b, f.dk, ...C, 0.15, (c) => c === f.a), onB = hit(f.a, f.dk, ...C, 0.15, (c) => c === f.b);
    let yC = Math.max(gy(...C) + LIFT, (onA && surf(f.a, onA.s, onA.u)) ?? -1e9, (onB && surf(f.b, onB.s, onB.u)) ?? -1e9);
    for (let i = 0; i < N; i++) { const x = (C[0] + p[i][0] + p[i + 1][0]) / 3, z = (C[1] + p[i][1] + p[i + 1][1]) / 3, d = gy(x, z) + CLEAR - (yC + p[i][2] + p[i + 1][2]) / 3; if (d > 0) { if (i) p[i][2] += 1.5 * d; if (i + 1 < N) p[i + 1][2] += 1.5 * d; if (N === 1 || d > 0.05) yC += d; } }
    const n = b.n, up = (A[1] - C[1]) * (E[0] - C[0]) - (A[0] - C[0]) * (E[1] - C[1]) > 0;
    vert(b, C[0], yC, C[1], 0, 0, st.hw, code, 0, st.layer, k);
    for (const [x, z, y] of p) vert(b, x, y, z, 0, 0, st.hw, code, 0, st.layer, k);
    for (let i = 0; i < N; i++) up ? b.idx.push(n, n + 1 + i, n + 2 + i) : b.idx.push(n, n + 2 + i, n + 1 + i);
    // kerb and walk round it
    const grey = col('#C8C2B4'), base = b.n;
    let s = 0;
    for (let i = 0; i <= N; i++) {
      const t = i / N, [x, z, y] = p[i], dx = (1 - t) * (C[0] - A[0]) + t * (E[0] - C[0]), dz = (1 - t) * (C[1] - A[1]) + t * (E[1] - C[1]), l = Math.hypot(dx, dz) || 1;
      let nx = -dz / l, nz = dx / l;   // away from the street
      if ((C[0] - (A[0] + E[0]) / 2) * nx + (C[1] - (A[1] + E[1]) / 2) * nz > 0) { nx = -nx; nz = -nz; }
      if (i) s += Math.hypot(x - p[i - 1][0], z - p[i - 1][1]);
      const w = lerp(sa.w, sb.w, t) + (kerb ? FACE : 0), yo = gy(x + nx * w, z + nz * w) + LIFT - 0.01, V = (o, y, u, hw, code, layer, k) => vert(b, x + nx * o, y, z + nz * o, u, s, hw, code, 1, layer, k);
      const road = kerb ? [() => V(0, y, st.hw, st.hw, T_ASPHALT + 8 * F_CURB, st.layer, k), () => V(FACE, y + KERB, st.hw, st.hw, T_ASPHALT + 8 * F_CURB, st.layer, k)] : [];
      const out = kerb ? [() => V(FACE, y + KERB, -w / 2, w / 2, T_WALK, 1.1, grey), () => V(w, Math.max(yo, gy(x + nx * w / 2, z + nz * w / 2) * 2 + 2 * CLEAR - y - KERB), w / 2, w / 2, T_WALK, 1.1, grey)] : [() => V(0, y, 0, 1, T_PLAIN, 1.1, grey), () => V(w, Math.min(yo, y + 0.02), 0, 1, T_PLAIN, 1.1, grey)];
      for (const l of [road, out]) (up ? l : l.reverse()).forEach((g) => g());
    }
    const m = kerb ? 4 : 2;
    for (let i = 0; i < N; i++) for (let j = 0; j < m; j += 2) { const a = base + i * m + j, c = a + m; b.idx.push(a, a + 1, c, a + 1, c + 1, c); }
  }

  // ---------------------------------------------------------------- stop bars
  for (const l of bars) {
    const c = l.c, s0 = l.s + l.dir * (l.ext + 0.6), s1 = s0 + l.dir * 0.45, part = c.parts[c.K[seat(c, s0)[0]]], st = part.st, hw = hwAt(c, s0), flow = part.flip ? -1 : 1;
    if (part.r.oneway && flow !== -l.dir) continue;
    const mid = st.lb ? flow * (-st.hw + ((2 * st.hw) / st.lanes) * st.lb) : 0, u0 = part.r.oneway ? l.dir * (hw - 0.4) : mid - l.dir * 0.2, u1 = -l.dir * (hw - 0.4), dk = deckOf(c, s0);
    const P = [[s0, u0], [s0, u1], [s1, u0], [s1, u1]];
    if (P.some(([s, u]) => surf(c, s, u) === null || !mine(...pt(c, s, u)) || hit(c, dk, ...pt(c, s, u), 0.3)) || (u1 - u0) * -l.dir < 1.5) continue;
    if ((l.dir > 0) === (u1 > u0)) { } else P.splice(0, 4, P[1], P[0], P[3], P[2]);
    const b = batch(...pt(c, s0, 0)), n = b.n;
    for (const [s, u] of P) { const [x, z] = pt(c, s, u); vert(b, x, surf(c, s, u) + 0.015, z, 0, 0, 0, T_PLAIN, 1, 3.1, col('#EDEDE6')); }
    strip(b, n, n + 2, 2);
    stats.bars++;
  }
  return { batches, chains, stats, surf, pt, hwAt, hit };
}

// ------------------------------------------------------------------ in the game
const BUDGET = 5;                                // ms of building per frame, less while downtown builds
const EASTSIDE = [2400, -900, 3680, 2640];       // a region of its own takes over here once it is there (ctx.eastside)
const REACH = 700;                               // phones and Low: built once you are this near the first of them
// Streets the streetcar runs in east of downtown that the map data lacks (only secondary roads and up were fetched there):
// Auburn Ave and Jackson St NE, 2.8 m left of its track (LOOP, src/downtown/streetcar.js) as downtown's part of Auburn is,
// and the asphalt under its turn out of Edgewood Ave.
const street = (id, name, kind, width, pts) => ({ id, name, kind, width, pts, lanes: 2, lanesBack: 1, oneway: false, surface: 'asphalt', bike: 0, park: 0, cycle: 0 });
export const TRACK_STREETS = [
  street('or_auburn1', 'Auburn Avenue Northeast', 'tertiary', 7.2, [1390, 2112.8, 1440, 2113.4]),
  street('or_auburn2', 'Auburn Avenue Northeast', 'tertiary', 11, [1440, 2113.4, 1580.9, 2114.8, 1656.9, 2115.1, 1712.6, 2115.8, 1791.9, 2116.4, 1918.6, 2118.2, 2011.7, 2118.9, 2073.8, 2119.6, 2124.8, 2119.6, 2136, 2119.6]),
  street('or_jackson', 'Jackson Street Northeast', 'residential', 11, [2124.8, 2119.6, 2125.1, 2146.2, 2124.9, 2181.4, 2124.6, 2204.6, 2124.3, 2245.3]),
  street('or_turn', '', 'service', 4.6, [2104.3, 2246, 2110, 2244.7, 2117.2, 2240.8, 2122.6, 2235.2, 2125.2, 2229.9, 2126.5, 2224.8, 2127.1, 2217.2]),
];

// host: { cells, updaters } of main.js. ctx.outerRoads: { state: 'idle' | 'building' | 'ready' | 'failed', settle(), bed: a
// promise, kept once the streets under the streetcar lie there }.
export function start(ctx, { cells, updaters }) {
  const { THREE, scene, camera, renderer, world: W, terrain: T, ground: G, collide } = ctx;
  const D = (ctx.outerRoads = { state: 'idle', settle, stats: { tris: 0, calls: 0, ms: 0, longest: 0 } });
  let t0 = performance.now(), hurry = false;
  const due = () => performance.now() - t0 > (hurry ? 40 : ctx.downtown?.state === 'loading' ? 2 : BUDGET);
  const rest = () => new Promise((r) => {   // the next frame; a hidden tab has none
    if (!hurry) D.stats.longest = Math.max(D.stats.longest, +(performance.now() - t0).toFixed(1));
    const go = () => { t0 = performance.now(); r(); };
    const id = setTimeout(() => { cancelAnimationFrame(f); go(); }, hurry ? 0 : 200), f = requestAnimationFrame(() => { clearTimeout(id); go(); });
  });
  const inside = (b, x, z, m = 0) => x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m;
  const F = G.stats.fine, boxes = [F, RECT, ...G.blocks.map((b) => b.box).filter((b) => !inside(F, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2))];   // laid by others
  const inMap = (x, z) => x > T.x0 + 0.5 && x < T.xMax - 0.5 && z > T.z0 + 0.5 && z < T.zMax - 0.5;
  const mine = (x, z) => inMap(x, z) && !boxes.some((b) => inside(b, x, z));
  const theirs = (x, z) => boxes.some((b) => inside(b, x, z, -0.1)) && G.feet(x, z, G.visibleAt(x, z) + 0.5) > -Infinity;
  const group = ctx.addLayer('outer_roads', new THREE.Group()), laid = [];   // { east, m, at }

  // feet, wheels and traffic stand on them
  const gone = (l) => l.east && ctx.eastside?.state === 'ready';
  const top = (x, z, y) => { let h = -Infinity; for (let i = 0; i < laid.length; i++) if (!gone(laid[i])) h = Math.max(h, laid[i].at(x, z, y)); return h; };
  const under = collide.groundAt, drawn = G.drawnAt, road = G.roadAt;
  collide.groundAt = (x, z, y = Infinity, up = 0.5) => Math.max(under(x, z, y, up), top(x, z, y + up));
  G.drawnAt = (x, z, base = G.visibleAt(x, z)) => Math.max(drawn.call(G, x, z, base), top(x, z, base + 1));
  // a deck reaches a few metres past its own way: the street that goes on from it starts up there, not on the ground below
  const ends = new Map();
  for (const d of G.decks) if (d.kind === 'bridge' && !d.plank && mine(d.ring[0], d.ring[1])) {
    const b = W.roads.find((r) => r.id === d.id)?.pts || [];
    for (const r of W.roads) if (!r.bridge && !r.tunnel) for (const i of [0, r.pts.length - 2]) {
      const x = r.pts[i], z = r.pts[i + 1];
      if (Math.abs(x - d.ring[0]) + Math.abs(z - d.ring[1]) > 400 || (ends.get(r.id) || []).includes(d)) continue;
      for (let k = 0; k < b.length; k += 2) if (Math.hypot(b[k] - x, b[k + 1] - z) < 4) { ends.set(r.id, [...(ends.get(r.id) || []), d]); break; }
    }
  }
  G.roadAt = (id, x, z) => {
    let y = road(id, x, z);
    const l = ends.get(id);
    if (l) for (const d of l) if (inRing(x, z, d.ring)) y = Math.max(y, d.heightAt(x, z));
    return Math.max(y, top(x, z, y + 3));   // (a ramp up to a deck is that high over the ground)
  };

  let was = G.tiles[0].box;   // the tile of the last question
  const grid = (x, z) => { if (inside(was, x, z)) return 5; const t = G.tiles.find((t) => inside(t.box, x, z)); if (t) was = t.box; return t ? 5 : 20; };
  // near the ground a street a kilometre off is thinner than a pixel, and the paint in the ground cover goes on below it
  const reach = (p) => 900 + 15 * Math.max(0, p.y - ctx.heightAt(p.x, p.z));
  async function lay(opts) {
    const s0 = performance.now(), { batches, stats } = await layRoads({
      style: (r) => roadStyle(r, ctx.heightAt, () => false), ground: (x, z) => G.visibleAt(x, z), grid, decks: G.decks.filter((d) => d.kind === 'bridge' && !d.plank),
      theirs, taper: (id, s, L) => G.taper(id, s, L), lin: ctx.look.lin, lines: ctx.quality.name !== 'low' && !ctx.isTouch, due, rest, ...opts,
    });
    for (const [k, b] of batches) {
      const box = [Infinity, Infinity, -Infinity, -Infinity];
      for (let i = 0; i < b.pos.length; i += 3) { box[0] = Math.min(box[0], b.pos[i] - 1); box[1] = Math.min(box[1], b.pos[i + 2] - 1); box[2] = Math.max(box[2], b.pos[i] + 1); box[3] = Math.max(box[3], b.pos[i + 2] + 1); }
      await rest();
      const at = await ribbonHeights([b], box, { due, rest }), g = new THREE.BufferGeometry();
      await rest();
      for (const [name, a, n] of [['position', b.pos, 3], ['color', b.col, 3], ['aRoad', b.road, 4], ['aMisc', b.misc, 2]]) { g.setAttribute(name, new THREE.Float32BufferAttribute(a, n)); if (due()) await rest(); }
      g.setIndex(b.idx); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, G.blocks[0].m.material), tris = b.idx.length / 3;
      m.name = `outer_roads:${k}`; m.userData.thin = m.userData.late = true; m.userData.reach = reach(camera.position); m.matrixAutoUpdate = false;
      for (const a of ['pos', 'col', 'road', 'misc', 'idx']) b[a] = null;
      await rest();
      cells?.cut([m]);
      for (const a of [...Object.values(g.attributes), g.index]) a.onUpload(function () { this.array = null; });
      await rest();
      // its buffers go to the graphics card now, not in the first frame that shows it
      renderer.setScissor(-2, -2, 1, 1); renderer.setScissorTest(true); renderer.render(m, camera); renderer.setScissorTest(false);
      group.add(m); laid.push({ east: k === 'east', m, at });
      D.stats.tris += tris; D.stats.calls++;
      await rest();
    }
    D.stats.ms += Math.round(performance.now() - s0);
    return stats;
  }

  async function build() {
    D.state = 'building';
    await D.bed;
    // what stands in a street corner keeps its place: the corner gets smaller
    const posts = new Map(), post = (x, z) => { const k = Math.floor(x / 16) * 100000 + Math.floor(z / 16), l = posts.get(k); if (l) l.push(x, z); else posts.set(k, [x, z]); };
    const R = ctx.trees;
    if (R) { for (let i = 0; i < R.count; i++) { if (!(i & 1023) && due()) await rest(); if (mine(R.x[i], R.z[i])) post(R.x[i], R.z[i]); } for (const k in R.props) for (let i = 0, l = R.props[k]; i < l.length; i += 4) if (mine(l[i], l[i + 2])) post(l[i], l[i + 2]); }
    const clear = (r) => {
      for (let i = Math.floor((Math.min(r[0], r[2], r[4]) - 1) / 16); i <= Math.floor((Math.max(r[0], r[2], r[4]) + 1) / 16); i++) for (let j = Math.floor((Math.min(r[1], r[3], r[5]) - 1) / 16); j <= Math.floor((Math.max(r[1], r[3], r[5]) + 1) / 16); j++) {
        const l = posts.get(i * 100000 + j);
        if (l) for (let k = 0; k < l.length; k += 2) if (inRing(l[k], l[k + 1], r)) return false;
      }
      return true;
    };
    Object.assign(D.stats, await lay({ roads: W.roads.filter((r) => !ctx.suppress.has(r.id)), mine, clear, zone: (x, z) => (inside(EASTSIDE, x, z) ? 'east' : 'far') }));
    ctx.emit('outerRoads', D.stats);
  }
  const fail = (e) => { D.state = 'failed'; ctx.report('outer_roads', e); };
  D.bed = lay({ roads: TRACK_STREETS, mine: (x, z) => x > RECT[2] && x < 2140 && z > 2090 && z < 2250 && !theirs(x, z), zone: () => 'track' }).catch(fail);
  let going = null;
  const load = () => (going ??= build().then(() => { D.state = 'ready'; }, fail));
  const lazy = ctx.isTouch || ctx.quality.name === 'low';
  updaters.push({ name: 'outer_roads', fn() {
    const p = camera.position;
    if (!going && (!lazy || Math.min(p.x - F[0], F[2] - p.x, p.z - F[1], F[3] - p.z) < REACH)) load();
    for (const { east, m } of laid) { m.visible = !(east && ctx.eastside?.shown); m.userData.reach = reach(p); }
  } });
  async function settle() { hurry = true; await load(); hurry = false; }   // for tests and pictures: all of it, now
  return D;
}
