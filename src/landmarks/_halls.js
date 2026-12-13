// Campus halls kit: plain academic buildings from a few prisms, on ONE material (one GL program for every hall).
// Not a landmark. It sits on the geometry kit of skyline.js (quad, loft, walls, cap, box, beam, seat ... all work here).
//
//   const S = { wall: STYLE({ wall: '#A8614A', bay: 4, sh: 4, n: 2, w: 0.8, gap: 0.4, sill: 0.9, head: 2.7 }) };
//   const h = halls(ctx, 'mykey');
//   h.block(ring, y0, yRoof, S.wall, { v0: yFloor });       // walls + parapet + roof + collider
//   return h.finish();                                      // THREE.Group with one merged mesh, casting shadows
//
// STYLE(o): a wall style; colours are sRGB hex, lengths metres. Every field travels as a vertex attribute, so styles
//   never cost a program or a draw call. Keep a style in a const and reuse the object.
//   wall, glass, trim   colours; trim paints window frames, mullions and the panel under a window
//   surf                PRECAST (plain) | BRICK (coursing, default) | METAL (ribs every 0.4 m) | ROOF (membrane) |
//                       STONE (granite rubble in mortar)
//   bay, sh             bay width (stretched so a wall holds whole bays) and storey height (exact, from v0 up)
//   n, w, gap           windows per bay, width of each, gap between them; the group is centred in the bay. n: 0 = no
//                       windows; w >= bay = a continuous ribbon
//   sill, head          of the glass above the storey's floor; sp: height of a trim-coloured panel under the sill
//   frame, mull         frame width; mullion spacing (0 = none)
//   arch                rise of an arched window head, m (0 = flat; w / 2 = half round)
//   corner              blank wall kept at both ends of each facade; lit: share of windows lit at night (a wall without
//                       windows, or a sign: over 1 it glows at night by what is over)
// Rings: flat [x, z, ...] like the world data, positive area (wrap hand-copied ones in ccw()); y is world height.
// A facade runs a -> b ([x, z]) with the outside on its left seen from above going that way (OSM outer order).
//   facade(a, b, y0, y1, st, v0 = y0)            one wall; storeys count up from v0, no windows below it
//   side.n / .s (x0, x1, z), side.e / .w (x, z0, z1)     the [a, b] of an axis-aligned wall facing that way
//   plate(a, b, s0, s1, y0, y1, st, d = 0.12)    a facade from s0 to s1 along a wall, d in front of it: doors, big windows
//   prism(ring, y0, y1, st, v0)                  a facade per edge; st may be (i, length, nx, nz) => style
//   roof(ring, y, { h, t, cope, hex })           parapet h above the deck y, coping t wide, membrane colour hex
//   block(ring, y0, y, st, o)                    prism to the parapet top + roof(o) + collider (o.collide: false skips)
//   slab(a, b, s0, s1, y0, y1, d0, d1, st, hide) box on a facade: s0..s1 along it, d0..d1 out from it (fins, ledges,
//                                                piers, beams, canopies: all of them are slabs). hide: faces nobody can
//                                                see, any of 's' (end at s0) 'e' (end at s1) 't' (top) 'b' (bottom)
//   ribs(a, b, n, y0, y1, w, d, st, d0 = 0)      n + 1 slabs at the bay lines (fins, piers, pilasters)
//   solid(ring, y0, y1, st, o)                   plain box + collider (walls, planters, penthouses)
//   fence(pts, w, hi, st)                        low wall along a polyline on the terrain, stepping down with it,
//                                                with colliders; keeps plants and street props off itself
//   stair(a, b, yTop, yBot, st, run)             flight falling outward from the landing edge a -> b, with colliders
//   band(ring, y0, y1, d, every, pw, glassSt, wallSt)   a storey whose glass sits d behind the wall line between
//                                                piers pw wide every `every` m; glassSt may be a function, null = solid edge
//   tilt(ring, y0, yAt, st, roofSt, v0)          prism whose top is yAt(x, z): sheds and sloped roofs
//   gable([a, b, c, d], y, rise, roofSt, endSt)  pitched roof, ridge from the middle of ab to the middle of cd
//   vault([a, b, c, d], y, rise, roofSt, endSt)  barrel roof, axis from the middle of ab to the middle of cd
//   disc(a, b, s, y, r, d, st)                   round plate standing d off a wall: vents, medallions, louvres
//                                                (gable, vault and hip bring their own colliders, in terraces up the slope)
//   hip(ring, y, rise, run, roofSt, eaveSt, o)   hipped roof on eaves o.over m wide, its slopes run m deep in plan; flat on top
//   sign(text, a, b, s, y, cap, st, hex, up)     raised letters cap metres high from s (null = centred) along a wall of
//                                                style st; plain sans, no logos. All halls share 32 rows, 1 per different text.
//                                                up: the text climbs from y, its baseline at s
//   use(st)                                      style for direct calls to the skyline kit (quad, cap, beam)
//   collide(ring, top, bottom, o)                a collider of your own (id = key); o.walkable: false for posts
// Seats: h.seat(ring) sets h.pad to the median ground under a ring and returns a safe base y.
import { kit } from './skyline.js';
export { rect, ccw, circle, place } from './skyline.js';

export const PRECAST = 0, BRICK = 1, METAL = 2, ROOF = 3, SIGN = 4, STONE = 5;
export const STYLE = (o) => ({
  wall: '#A9674F', glass: '#33404B', trim: '#7E878C', surf: BRICK, bay: 5, sh: 4, n: 0, w: 0, gap: 0.3, sill: 0.9,
  head: 2.7, sp: 0, frame: 0, mull: 0, corner: 0, arch: 0, lit: 0.32, ...o,
});

// Ring moved inward by d (mitred corners).
export function inset(r, d) {
  const n = r.length / 2, o = [];
  const nrm = (i) => { const a = (i % n) * 2, b = ((i + 1) % n) * 2, dx = r[b] - r[a], dz = r[b + 1] - r[a + 1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; };
  for (let i = 0; i < n; i++) {
    const p = nrm(i + n - 1), q = nrm(i), k = d / Math.max(0.3, 1 + p[0] * q[0] + p[1] * q[1]);
    o.push(r[i * 2] + (p[0] + q[0]) * k, r[i * 2 + 1] + (p[1] + q[1]) * k);
  }
  return o;
}

export const side = {
  n: (x0, x1, z) => [[x0, z], [x1, z]], s: (x0, x1, z) => [[x1, z], [x0, z]],
  e: (x, z0, z1) => [[x, z0], [x, z1]], w: (x, z0, z1) => [[x, z1], [x, z0]],
};

export function halls(ctx, key) {
  const { THREE } = ctx, k = kit(ctx), styles = [];
  // faces wholly under the terrain (the feet of piers and walls) are never seen: not built
  const buried = (p) => p[1] < ctx.heightAt(p[0], p[2]) - 0.3, rawQuad = k.quad;
  k.quad = (p, n, uv) => { if (!p.every(buried)) rawQuad(p, n, uv); };
  const use = (st) => { let i = styles.indexOf(st); if (i < 0) i = styles.push(st) - 1; k.style(i, st.wall); };
  const frame = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return { L, ux: dx / L, uz: dz / L, nx: dz / L, nz: -dx / L }; };

  function facade(a, b, y0, y1, st, v0 = y0) {
    const { L, ux, uz, nx, nz } = frame(a, b);
    if (L < 0.02 || y1 <= y0) return;
    const c = L > st.corner * 2 + st.bay * 0.6 ? st.corner : 0;
    const mid = L - 2 * c, bays = Math.max(1, Math.round(mid / st.bay)), win = st.n && mid > st.bay * 0.6;
    const part = (s0, s1, u0, u1) => {
      const p = [a[0] + ux * s0, a[1] + uz * s0], q = [a[0] + ux * s1, a[1] + uz * s1];
      k.quad([[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [nx, 0, nz],
        [[u0, y0 - v0], [u1, y0 - v0], [u1, y1 - v0], [u0, y1 - v0]]);
    };
    use(win ? st : blank(st));
    part(c, L - c, 0, bays * st.bay);
    if (c) { use(blank(st)); part(0, c, 0, c); part(L - c, L, 0, c); }
  }
  // the same wall without windows
  const blanks = new Map();
  const blank = (st) => { if (!st.n) return st; let b = blanks.get(st); if (!b) blanks.set(st, (b = { ...st, n: 0 })); return b; };

  function plate(a, b, s0, s1, y0, y1, st, d = 0.12) {
    const { ux, uz, nx, nz } = frame(a, b), P = (s) => [a[0] + ux * s + nx * d, a[1] + uz * s + nz * d];
    facade(P(s0), P(s1), y0, y1, st);
  }

  const edge = (r, i) => { const n = r.length, j = (i * 2 + 2) % n; return [[r[i * 2], r[i * 2 + 1]], [r[j], r[j + 1]]]; };
  function prism(r, y0, y1, st, v0 = y0) {
    for (let i = 0; i < r.length / 2; i++) {
      const [a, b] = edge(r, i);
      let s = st;
      if (typeof st === 'function') { const f = frame(a, b); s = st(i, f.L, f.nx, f.nz); }
      if (s) facade(a, b, y0, y1, s, v0);
    }
  }
  const roofs = new Map();
  const plain = (hex, surf) => { const id = hex + surf; let s = roofs.get(id); if (!s) roofs.set(id, (s = STYLE({ wall: hex, surf }))); return s; };
  function roof(r, y, { h = 0.6, t = 0.35, cope = '#CFC9BB', hex = '#8F8E88' } = {}) {
    const inn = inset(r, t), m = r.length;
    if (h > 0) {
      use(plain(cope, PRECAST));
      for (let i = 0; i < m; i += 2) {
        const j = (i + 2) % m, T = y + h;
        k.quad([[r[i], T, r[i + 1]], [r[j], T, r[j + 1]], [inn[j], T, inn[j + 1]], [inn[i], T, inn[i + 1]]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
        const f = frame([inn[j], inn[j + 1]], [inn[i], inn[i + 1]]);
        if (f.L > 0.02) k.quad([[inn[j], y, inn[j + 1]], [inn[i], y, inn[i + 1]], [inn[i], T, inn[i + 1]], [inn[j], T, inn[j + 1]]], [f.nx, 0, f.nz], [[0, 0], [f.L, 0], [f.L, h], [0, h]]);
      }
    }
    use(plain(hex, ROOF));
    k.cap(h > 0 ? inn : r, y);
  }
  const collide = (r, top, bottom, o = {}) => ctx.collide.addPolygon(new Float32Array(r), { top, bottom, id: key, ...o });
  function block(r, y0, y, st, o = {}) {
    prism(r, y0, y + (o.h ?? 0.6), st, o.v0);
    roof(r, y, o);
    if (o.collide !== false) collide(r, y, y0);
  }

  function slab(a, b, s0, s1, y0, y1, d0, d1, st, hide = '') {
    const { ux, uz, nx, nz } = frame(a, b);
    const P = (s, d, y) => [a[0] + ux * s + nx * d, y, a[1] + uz * s + nz * d];
    const q = (p, n, w, h) => k.quad(p, n, [[0, 0], [w, 0], [w, h], [0, h]]);
    const w = s1 - s0, h = y1 - y0, d = d1 - d0;
    use(blank(st));
    q([P(s0, d1, y0), P(s1, d1, y0), P(s1, d1, y1), P(s0, d1, y1)], [nx, 0, nz], w, h);
    if (d0) q([P(s0, d0, y0), P(s1, d0, y0), P(s1, d0, y1), P(s0, d0, y1)], [-nx, 0, -nz], w, h);   // off the wall line: it has a back
    if (!hide.includes('s')) q([P(s0, d0, y0), P(s0, d1, y0), P(s0, d1, y1), P(s0, d0, y1)], [-ux, 0, -uz], d, h);
    if (!hide.includes('e')) q([P(s1, d1, y0), P(s1, d0, y0), P(s1, d0, y1), P(s1, d1, y1)], [ux, 0, uz], d, h);
    if (!hide.includes('t')) q([P(s0, d0, y1), P(s1, d0, y1), P(s1, d1, y1), P(s0, d1, y1)], [0, 1, 0], w, d);
    if (!hide.includes('b')) q([P(s0, d0, y0), P(s1, d0, y0), P(s1, d1, y0), P(s0, d1, y0)], [0, -1, 0], w, d);
    return [P(s0, d0, 0), P(s1, d0, 0), P(s1, d1, 0), P(s0, d1, 0)].flatMap((p) => [p[0], p[2]]);   // plan ring, for collide()
  }
  function solid(r, y0, y1, st, o = {}) { use(blank(st)); k.box(r, y0, y1); if (o.collide !== false) collide(r, y1, y0, o); }
  // each tread is a slab down to 1 m below the bottom, with its own collider
  function stair(a, b, yTop, yBot, st, run = 0.32) {
    const n = Math.max(1, Math.ceil((yTop - yBot) / 0.17)), { L } = frame(a, b);
    for (let i = 1; i <= n; i++) { const y = yTop - ((yTop - yBot) * i) / (n + 1); collide(slab(a, b, 0, L, yBot - 1, y, (i - 1) * run, i * run, st), y, yBot - 1); }
  }
  function fence(pts, w, hi, st) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], { L, ux, uz } = frame(a, b), n = Math.ceil(L / 3.2), g = (s) => ctx.heightAt(a[0] + ux * s, a[1] + uz * s);
      for (let j = 0; j < n; j++) {
        const s0 = (L * j) / n - 0.12, s1 = (L * (j + 1)) / n + 0.12, m = (s0 + s1) / 2, lo = Math.min(g(s0), g(m), g(s1)) - 0.6, y = g(m) + hi;
        collide(slab(a, b, s0, s1, lo, y, -w, 0, st), y, lo);
        ctx.treeless.push(new Float32Array([[s0, -0.5], [s1, -0.5], [s1, w + 0.5], [s0, w + 0.5]].flatMap(([s, d]) => [a[0] + ux * s - uz * d, a[1] + uz * s + ux * d])));
      }
    }
  }
  function ribs(a, b, n, y0, y1, w, d, st, d0 = 0) {
    const { L } = frame(a, b), out = [];
    for (let i = 0; i <= n; i++) {
      const s = Math.min(L - w, Math.max(0, (L * i) / n - w / 2));
      out.push(slab(a, b, s, s + w, y0, y1, d0, d0 + d, st));
    }
    return out;
  }

  function band(r, y0, y1, d, every, pw, glassSt, wallSt) {
    use(blank(wallSt)); k.cap(r, y0); k.cap(r, y1, false);
    prism(inset(r, d), y0, y1, glassSt);
    for (let i = 0; i < r.length / 2; i++) {
      const [a, b] = edge(r, i), f = frame(a, b);
      if (typeof glassSt === 'function' && !glassSt(i, f.L, f.nx, f.nz)) facade(a, b, y0, y1, blank(wallSt));
      else if (f.L > pw * 2) ribs(a, b, Math.max(1, Math.round(f.L / every)), y0, y1, pw, d, wallSt, -d);
    }
  }

  function tilt(r, y0, yAt, st, roofSt, v0 = y0) {
    for (let i = 0; i < r.length / 2; i++) {
      const [a, b] = edge(r, i), { L, nx, nz } = frame(a, b), ya = yAt(...a), yb = yAt(...b);
      use(blank(typeof st === 'function' ? st(i, L, nx, nz) : st));
      k.quad([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], yb, b[1]], [a[0], ya, a[1]]], [nx, 0, nz], [[0, y0 - v0], [L, y0 - v0], [L, yb - v0], [0, ya - v0]]);
    }
    // one plane through the first corner: good for convex rings, which is all a shed roof needs
    use(roofSt);
    for (let i = 1; i + 1 < r.length / 2; i++) tri([0, i, i + 1].map((j) => [r[j * 2], yAt(r[j * 2], r[j * 2 + 1]), r[j * 2 + 1]]), 1);
  }
  // triangle facing up (or out along n); uv = plan metres
  function tri(p, up, n) {
    const e = p[1].map((v, i) => v - p[0][i]), f = p[2].map((v, i) => v - p[0][i]);
    let m = n || [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const l = Math.hypot(...m) || 1, s = !n && m[1] * up < 0 ? -1 : 1;
    m = m.map((v) => (v * s) / l);
    k.quad([p[0], p[1], p[2], p[2]], m, [p[0], p[1], p[2], p[2]].map((q) => [q[0], q[2]]));
  }
  // sloped roofs are walkable in terraces at most 0.45 m high: ring(q) is the outline where the slope has run q (0..1)
  function terraces(y, rise, ring) { const n = Math.ceil(rise / 0.45); for (let i = 1; i <= n; i++) collide(ring((i - 0.5) / n), y + (rise * i) / n, y); }
  function gable([a, b, c, d], y, rise, roofSt, endSt) {
    const m = [(a[0] + b[0]) / 2, y + rise, (a[1] + b[1]) / 2], w = [(c[0] + d[0]) / 2, y + rise, (c[1] + d[1]) / 2];
    const V = (p) => [p[0], y, p[1]];
    use(roofSt);
    for (const [p, q, r, s] of [[V(b), V(c), w, m], [V(d), V(a), m, w]]) { tri([p, q, r], 1); tri([p, r, s], 1); }
    k.cap([a, b, c, d].flat(), y - 0.02, false);
    terraces(y, rise, (q) => [[a, m], [b, m], [c, w], [d, w]].flatMap(([p, r]) => [p[0] + (r[0] - p[0]) * q, p[1] + (r[2] - p[1]) * q]));
    use(endSt);
    for (const [p, q, r] of [[a, b, m], [c, d, w]]) { const f = frame(p, q); tri([V(p), V(q), r], 1, [f.nx, 0, f.nz]); }
  }

  function vault([a, b, c, d], y, rise, roofSt, endSt, n = 12) {
    const at = (p, q, i) => { const t = i / n; return [p[0] + (q[0] - p[0]) * t, y + rise * 4 * t * (1 - t), p[1] + (q[1] - p[1]) * t]; };
    const { L, ux, uz } = frame(a, b), mixP = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    terraces(y, rise, (f) => { const w = Math.sqrt(1 - f) / 2; return [mixP(a, b, 0.5 - w), mixP(a, b, 0.5 + w), mixP(d, c, 0.5 + w), mixP(d, c, 0.5 - w)].flat(); });
    for (let i = 0; i < n; i++) {
      const q = [at(a, b, i), at(a, b, i + 1), at(d, c, i + 1), at(d, c, i)], t = (i + 0.5) / n, k = (rise * 4 * (1 - 2 * t)) / L, l = Math.hypot(1, k);
      use(roofSt);
      flat(q, [(-k * ux) / l, 1 / l, (-k * uz) / l]);
      use(endSt);
      for (const [p, o] of [[q.slice(0, 2), 1], [[q[2], q[3]], -1]]) {
        const f = frame(a, b);
        flat([[p[0][0], y, p[0][2]], [p[1][0], y, p[1][2]], p[1], p[0]], [f.nx * o, 0, f.nz * o]);
      }
    }
  }
  const flat = (p, n) => k.quad(p, n, p.map((q) => [q[0] + q[2], q[1]]));

  function disc(a, b, s, y, r, d, st, n = 14) {
    const { ux, uz, nx, nz } = frame(a, b);
    const P = (i, o) => { const t = (i / n) * Math.PI * 2, q = s + Math.cos(t) * r; return [a[0] + ux * q + nx * o, y + Math.sin(t) * r, a[1] + uz * q + nz * o]; };
    const c = [a[0] + ux * s + nx * d, y, a[1] + uz * s + nz * d];
    use(st);
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n) * Math.PI * 2;
      flat([c, P(i, d), P(i + 1, d), P(i + 1, d)], [nx, 0, nz]);
      flat([P(i, 0), P(i + 1, 0), P(i + 1, d), P(i, d)], [ux * Math.cos(t), Math.sin(t), uz * Math.cos(t)]);
    }
  }

  function hip(r, y, rise, run, roofSt, eaveSt, { over = 0.8, t = 0.35, top = null } = {}) {
    const o = inset(r, -over), q = inset(r, run);
    use(eaveSt); k.cap(o, y, false); k.walls(o, y, y + t);
    use(roofSt); k.loft(o, y + t, q, y + rise);
    if (top) use(top);
    k.cap(q, y + rise);
    terraces(y + t, rise - t, (f) => inset(r, f * (run + over) - over));
  }

  function sign(text, a, b, s, y, cap, st, hex = '#F2EFE8', up = false) {
    const t = writeSign(ctx, text), { L, ux, uz, nx, nz } = frame(a, b), w = t.w * cap, H = cap * 1.5, o = up ? 0.02 : 0.12;
    if (s === null) s = (L - w) / 2;
    const P = (q, yy) => [a[0] + ux * q + nx * o, yy, a[1] + uz * q + nz * o];
    use({ ...st, n: 0, surf: SIGN, trim: hex, sp: st.surf });
    const y0 = y - cap * 0.25, s0 = s - cap * 0.25;
    // text reads left to right for someone facing the wall: against a -> b
    if (up) k.quad([P(s0, y), P(s0, y + w), P(s0 + H, y + w), P(s0 + H, y)], [nx, 0, nz], [[t.u0, t.v0], [t.u1, t.v0], [t.u1, t.v1], [t.u0, t.v1]]);
    else k.quad([P(s, y0), P(s + w, y0), P(s + w, y0 + H), P(s, y0 + H)], [nx, 0, nz], [[t.u1, t.v0], [t.u0, t.v0], [t.u0, t.v1], [t.u1, t.v1]]);
    return w;
  }

  function finish() {
    const mesh = k.mesh(key), g = mesh.geometry, W = g.attributes.aW, C = g.attributes.color, n = W.count;
    const F = new Float32Array(n * 4), G = new Float32Array(n * 4), GL = new Float32Array(n * 4), T = new Float32Array(n * 4);
    const L = styles.map((s) => [s.wall, s.glass, s.trim].map((c) => ctx.look.linV(c).toArray()));
    for (let i = 0; i < n; i++) {
      const j = Math.round(W.getZ(i)), s = styles[j], [w, gl, tr] = L[j];
      C.setXYZ(i, ...w);
      F.set([s.bay, s.sh, s.n, s.w], i * 4); G.set([s.gap, s.sill, s.head, s.sp], i * 4);
      GL.set([...gl, s.mull], i * 4); T.set([...tr, s.frame], i * 4);
      W.setZ(i, s.surf + 8 * Math.round(s.arch * 20)); W.setW(i, s.lit);   // surface kind and arch rise (5 cm steps) share a slot
    }
    for (const [name, a] of [['aF', F], ['aG', G], ['aGl', GL], ['aT', T]]) g.setAttribute(name, new THREE.BufferAttribute(a, 4));
    mesh.material = hallMaterial(ctx);
    const group = new THREE.Group();
    group.add(mesh);
    ctx.castShadow(group);
    return group;
  }
  return { ...k, use, facade, plate, vault, disc, hip, prism, roof, block, solid, slab, fence, stair, ribs, band, tilt, gable, sign, collide, finish, plain, get pad() { return k.pad; } };
}

// ------------------------------------------------------------------ sign atlas: 32 rows of white text, each filled from the left
const SN = 1024, ROW = 32, PX = 20;       // canvas size, row height, cap height in pixels
let signs = null;
function atlas(ctx) {
  if (signs) return signs;
  const cv = document.createElement('canvas');
  cv.width = cv.height = SN;
  const tex = new ctx.THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  tex.userData.open = true;   // (every hall writes its own)
  return (signs = { g: cv.getContext('2d'), tex, x: 0, row: 0, rows: new Map() });
}
function writeSign(ctx, text) {
  const s = atlas(ctx), old = s.rows.get(text);
  if (old) return old;
  s.g.font = `700 ${PX / 0.72}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  s.g.textBaseline = 'alphabetic'; s.g.fillStyle = '#fff';
  const w = Math.min(SN, Math.ceil(s.g.measureText(text).width) + 8);
  if (s.x + w > SN) { s.x = 0; s.row++; }
  const x = s.x, y = (s.row % (SN / ROW)) * ROW;
  s.x += w;
  s.g.fillText(text, x + 4, y + PX + 5, SN - 8);
  s.tex.needsUpdate = true;
  // 1.5 cap heights tall, baseline a quarter cap above the bottom; canvas y runs down, texture v up
  const bot = y + 5 + PX * 1.25, top = bot - PX * 1.5;
  const t = { w: w / PX, u0: x / SN, u1: (x + w) / SN, v0: 1 - bot / SN, v1: 1 - top / SN };
  s.rows.set(text, t);
  return t;
}

// ------------------------------------------------------------------ the one material
let MAT = null;
function hallMaterial(ctx) {
  if (MAT) return MAT;
  MAT = ctx.look.litMaterial({
    vertexColors: true,
    uniforms: { uSigns: { value: atlas(ctx).tex } },
    vertexPars: `attribute vec4 aW, aF, aG, aGl, aT;
varying vec2 vUv; flat varying vec2 vS; flat varying vec4 vF, vG, vGl, vT;`,
    vertexMain: 'vUv = aW.xy; vS = aW.zw; vF = aF; vG = aG; vGl = aGl; vT = aT;',
    fragmentPars: /* glsl */ `
uniform sampler2D uSigns;
varying vec2 vUv; flat varying vec2 vS; flat varying vec4 vF, vG, vGl, vT;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
// s: metres along the wall, y: height
vec3 surface(int k, vec3 c, float s, float y, vec2 plan) {
  if (k == 1) {
    vec2 p = vec2(s / 0.22, y / 0.078);
    float fade = 1.0 - smoothstep(0.15, 0.45, max(fwidth(p.x), fwidth(p.y)));
    float row = floor(p.y);
    p.x += 0.5 * mod(row, 2.0);
    float joint = 1.0 - step(0.05, fract(p.x)) * step(0.14, fract(p.y));
    return c * (0.92 + 0.14 * vnoise(vec2(s, y) * 0.4)) * mix(1.0, mix(0.88 + 0.2 * hash2(vec2(floor(p.x), row)), 1.22, joint), fade);
  }
  if (k == 2) return c * (1.0 - 0.22 * smoothstep(0.3, 0.5, abs(fract(s / 0.4) - 0.5)) * min(1.0, 0.08 / max(fwidth(s), 1e-4)));
  if (k == 5) {                                                   // rubble: courses of uneven stones in pale mortar
    vec2 p = vec2(s, y) + 0.05 * (vec2(vnoise(vec2(s, y) * 3.1), vnoise(vec2(y, s) * 3.1 + 9.0)) - 0.5);
    float row = floor(p.y / 0.26), x = p.x / (0.36 + 0.22 * hash2(vec2(row, 3.0))) + 7.0 * hash2(vec2(row, 8.0));
    vec2 f = vec2(fract(x), fract(p.y / 0.26)), e = min(f, 1.0 - f) * vec2(0.47, 0.26);
    float fade = 1.0 - smoothstep(0.15, 0.5, max(fwidth(p.x), fwidth(p.y)) / 0.26);
    float stone = smoothstep(0.008, 0.024, min(e.x, e.y));
    return c * mix(1.0, mix(1.16, 0.74 + 0.42 * hash2(vec2(floor(x), row)), stone), fade);
  }
  if (k == 3) return c * (0.88 + 0.18 * fbm3(plan * 0.15));
  return c * (0.95 + 0.08 * vnoise(vec2(s, y) * 0.5 + plan * 0.2));
}`,
    fragmentMain: /* glsl */ `
float u = vUv.x, v = vUv.y, au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4);
float s = dot(vWorld.xz, vec2(-n.z, n.x));
int surf = int(mod(vS.x + 0.5, 8.0));
float rise = floor((vS.x + 0.5) / 8.0) * 0.05;
if (surf == 4) {
  albedo = mix(surface(int(vG.w + 0.5), vColor, s, vWorld.y, vWorld.xz), vT.rgb, texture(uSigns, vUv).a);
} else {
  bool lid = surf == 5 && n.y > 0.5;
  albedo = surface(surf, vColor, lid ? vWorld.x : s, lid ? vWorld.z : vWorld.y, vWorld.xz);
  if (vF.z > 0.5) {
    float bay = vF.x, sh = vF.y, nw = vF.z, w = vF.w, p = w + vG.x, sill = vG.y, head = vG.z, sp = vG.w, fr = vT.w;
    float fx = fract(u / bay) * bay, fy = fract(v / sh) * sh, row = floor(v / sh);
    bool rib = w > bay - 0.01;
    float x0 = 0.5 * (bay - nw * p + vG.x), i = clamp(floor((fx - x0) / p), 0.0, nw - 1.0), x = rib ? 1.0 : fx - x0 - i * p;
    float ww = rib ? 2.0 : w, above = clamp(v / av + 0.5, 0.0, 1.0);
    float top = head;
    if (rise > 0.0) { float c = 0.5 * ww, R = (c * c + rise * rise) / (2.0 * rise), d = clamp(x - c, -c, c); top = head - R + sqrt(max(R * R - d * d, 0.0)); }
    float open = inside(x, 0.0, ww, au) * inside(fy, sill - sp, top, av) * above;
    float pane = inside(x, fr, ww - fr, au) * inside(fy, sill + fr, top - fr, av) * above;
    if (vGl.a > 0.0) {
      float m = rib ? u : x, hw = 0.045;
      pane *= 1.0 - (1.0 - smoothstep(hw - au, hw + au, abs(fract(m / vGl.a + 0.5) - 0.5) * vGl.a)) * min(1.0, hw / au);
    }
    vec2 cell = vec2(rib ? floor(u / 3.0) : floor(u / bay) * nw + i, row) + floor(n.xz * 29.0 + 0.5);
    float hc = hash2(cell), wy = clamp((fy - sill) / (head - sill), 0.0, 1.0);
    vec3 g = vGl.rgb * (0.8 + 0.3 * hc) * (0.8 + 0.3 * wy) + uHorizon * 0.035;
    g *= 1.0 - 0.45 * smoothstep(-0.35, 0.0, fy - head);          // the lintel's shadow in the reveal
    // three levels of detail: single windows, then the bay's group as one strip, then the average of the wall
    float gw = rib ? bay : nw * p - vG.x, dens = rib ? 1.0 : nw * w / gw, gh = head - sill;
    float strip = (rib ? 1.0 : inside(fx, x0, x0 + gw, au)) * inside(fy, sill, head, av) * above;
    float fine = smoothstep(1.0, 3.0, min(min(w, 3.0) / au, gh / av)), mid = smoothstep(1.0, 3.0, min(gw / au, gh / av));
    vec3 avg = mix(mix(albedo, vGl.rgb, gw / bay * gh / sh * dens * above), vT.rgb, gw / bay * sp / sh * dens * above);
    vec3 far = mix(avg, mix(albedo, vGl.rgb, strip * dens), mid);
    albedo = mix(far, mix(mix(albedo, vT.rgb, open), g, pane), fine);
    float lit = step(hash2b(cell * 1.37 + 11.0), vS.y);
    vec3 wc = mix(vec3(1.0, 0.55, 0.24), vec3(1.0, 0.78, 0.5), hash2(cell + 7.0));
    float bayLit = step(hash2b(vec2(floor(u / bay), row) + floor(n.xz * 29.0 + 0.5) + 3.0), vS.y);
    float farLit = 0.5 * dens * mix(vS.y * gw / bay * gh / sh * above, bayLit * strip, mid);
    emissive += wc * mix(farLit, lit * pane * (0.34 + 0.42 * hash2(cell + 23.0)), fine) * uNight;
  }
}
emissive += albedo * max(vS.y - 1.0, 0.0) * uNight;`,
  });
  return MAT;
}
