// A basketball hall from inside, built from its table in bowl_plan.js: the court with its hoops, table and benches, the lower bowl, the
// concourse, the upper tiers with their ribbons, the stairs in the corners, the centre board and the lobby. mccamish.js and arena.js
// add the roof and what only they have. Looks: stadium_look.js and court.js; writers, rails, rows and people: stands.js.
import * as THREE from 'three';
import { COURT, rowY, roundRing } from './bowl_plan.js';
import { K, G, materials, makeAtlas } from './stadium_look.js';
import { stands, mix } from './stands.js';
import { courtMaterial, makeBoards, PIC, uv } from './court.js';

const RAIL = '#9DA1A5', FOOD = ['PIZZA', 'TACOS', 'BURGERS', 'POPCORN', 'BBQ', 'CHICKEN', 'PRETZELS', 'HOT DOGS', 'ICE CREAM', 'NACHOS', 'COFFEE', 'COLD DRINKS'];

// meta of a room from its plan: spawns and exits stand in the lobby, one a door.
export function metaOf(P, light) {
  const L = lobby(P), v = (d) => L.mid + d, yaw = Math.atan2(-L.n[0], L.n[1]);
  return {
    key: P.key, name: P.name, landmark: null, doors: P.doors.map(([x, z, y, yaw]) => ({ x, z, y, yaw, label: `Enter ${P.name}` })),
    spawns: L.doors.map((d) => { const [x, z] = L.at(v(d), L.depth - 3.4); return { x, y: P.lobby.y, z, yaw }; }),
    exits: L.doors.map((d, i) => { const [x, z] = L.at(v(d), L.depth - 0.9); return { x, y: P.lobby.y, z, r: 2, door: i, label: `Leave ${P.name}` }; }),
    bounds: { y0: -2, y1: P.top + 6 }, camDist: 5, light,
  };
}
// The lobby's own frame: at(u, v): u metres along the wall it opens in (from its s0 end), v metres out of the hall.
function lobby(P) {
  const { s0, s1, d, depth, doors } = P.lobby, a = P.ring.at(s0, d), b = P.ring.at(s1, d), w = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / w, (b[1] - a[1]) / w], n = [e[1], -e[0]];
  return { a, b, w, e, n, depth, mid: w / 2, doors, at: (u, v) => [a[0] + e[0] * u + n[0] * v, a[1] + e[1] * u + n[1] * v] };
}

export async function bowl(ctx, kit, P, look) {
  const group = new THREE.Group(), atlas = makeAtlas(1024, 512), boards = makeBoards(look.boards, ctx), mat = materials(ctx, { value: boards.tex }, { value: atlas.tex }, false);
  const S = stands(ctx, kit, group, P.key, atlas), { B, seats, glass, rect, sign, ids, solid, fence, row, people, writer } = S;
  const rail = (a, b, y, h) => { S.rail(a, b, y, h); fence(a, b, y + h, y + h + 0.5); };       // higher than it looks: no jump over it from a row or a step beside it
  const R = P.ring, at = R.at, C0 = [0, 0], V2 = (r) => r.map((p) => new THREE.Vector2(...p));
  let t0 = performance.now();
  const rest = async () => { if (performance.now() - t0 > 8) { await new Promise((r) => requestAnimationFrame(r)); t0 = performance.now(); } };   // slices, so the fade goes on
  const round = (x, z, r, n = 10) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i * 2 * Math.PI / n), z + r * Math.sin(i * 2 * Math.PI / n)]);
  const screen = (a, b, y0, y1, to, pic, o = {}) => B.style(K.SCREEN).wall(a, b, y0, y1, to, { dir: 1, uv: uv(pic, o.u0, o.u1) });
  // a flat floor with holes, and what carries you on it
  function plate(outer, holes, y, st, up = 1) {
    const cw = (r) => (THREE.ShapeUtils.area(V2(r)) > 0 ? r : [...r].reverse()), o = cw(outer), h = holes.map((r) => [...cw(r)].reverse()), pts = [...o, ...h.flat()];
    B.style(...st); for (const t of THREE.ShapeUtils.triangulateShape(V2(o), h.map(V2))) { const [a, b, c] = t.map((i) => pts[i]); B.flat(a, b, c, c, y, up); }
  }
  // a wall along the ring between s0 and s1 in straight pieces that end at `cuts`, left open at [from, to, height] of `gaps`
  function ringWall(cuts, d, y0, y1, side, st, gaps = [], stop = true) {
    for (let i = 0; i + 1 < cuts.length; i++) {
      const s0 = cuts[i], s1 = cuts[i + 1], a = at(s0, d), b = at(s1, d), to = at((s0 + s1) / 2, d + 9 * side), put = (u, v, lo, hi) => { if (v - u < 1e-4 || hi - lo < 0.01) return; const p = mix(a, b, u), q = mix(a, b, v); B.style(...st).wall(p, q, lo, hi, to, { u: s0 }); if (stop) fence(p, q, lo, hi, 0.16); };
      const f = (s) => Math.max(0, Math.min(1, (s - s0) / (s1 - s0))), g = gaps.find(([u, v]) => f(v) > f(u));
      if (!g) put(0, 1, y0, y1); else { put(0, f(g[0]), y0, y1); put(f(g[1]), 1, y0, y1); put(f(g[0]), f(g[1]), g[2], y1); }
    }
  }
  const cutsOf = (s0, s1, n) => Array.from({ length: n + 1 }, (_, i) => s0 + (s1 - s0) * i / n);

  // ================================================================== the court
  solid(rect(0, 0, 190, 180), -3, 0);
  const floor = writer(), [wx, wz] = P.wood, wood = [[-wx, -wz], [wx, -wz], [wx, wz], [-wx, wz]];
  floor.flat(...wood, 0.03, 1, wood); for (let i = 0; i < 4; i++) B.style(K.PLAIN, '#5A4632').wall(wood[i], wood[(i + 1) % 4], 0, 0.03, [wood[i][0] + wood[(i + 1) % 4][0], wood[i][1] + wood[(i + 1) % 4][1]], { dir: 1 });
  for (const x of [-1, 1]) {                                                                  // the hoops
    const bx = COURT.board, rx = COURT.rim, y = COURT.rimY, p = (a, b, c) => [x * a, b, c], bar = (a, b, w, h) => B.bar(p(...a), p(...b), w, h);
    B.style(K.PLAIN, look.pad).block(rect(x * 16.95, 0, 2.1, 1), 0.1, 0.75); B.block(rect(x * 16.35, 0, 0.5, 0.62), 0.75, 2.15); B.style(K.PLAIN, '#1B1D20').block(rect(x * 16.95, 0, 2.3, 1.1), 0, 0.1);
    solid(rect(x * 16.95, 0, 2.3, 1.1), 0, 2.15, false);
    B.style(K.PLAIN, '#2A2D33'); for (const z of [-0.2, 0.2]) { bar([17.3, 0.7, z], [16.2, 3.1, z], 0.13); bar([16.2, 3.1, z], [bx + 0.12, 3.75, z], 0.12, 0.16); bar([16.4, 2.5, z], [bx + 0.12, 3.2, z], 0.1); }
    glass.style(G.PANE, '#DCE6EA').quad(p(bx, 2.9, -0.914), p(bx, 2.9, 0.914), p(bx, 3.967, 0.914), p(bx, 3.967, -0.914), [-x, 0, 0], [[0.3, 0.4], [2.1, 0.4], [2.1, 1.4], [0.3, 1.4]]);
    B.style(K.PLAIN, '#F2F2EE'); const frame = (z, lo, hi, w) => { for (const s of [-1, 1]) bar([bx, lo, s * z], [bx, hi, s * z], 0.03, w); for (const h of [lo, hi]) bar([bx, h, -z], [bx, h, z], 0.03, w); };
    frame(0.9, 2.92, 3.95, 0.05); frame(0.28, 3.07, 3.5, 0.05);
    B.style(K.PLAIN, look.pad); bar([bx, 2.9, -0.93], [bx, 2.9, 0.93], 0.1, 0.07); for (const z of [-0.93, 0.93]) bar([bx, 2.88, z], [bx, 3.25, z], 0.1, 0.06);
    B.style(K.PLAIN, '#E4501E'); for (let i = 0; i < 16; i++) { const q = (j) => [rx + Math.cos(j * Math.PI / 8) * (COURT.rimR + 0.009), y, Math.sin(j * Math.PI / 8) * (COURT.rimR + 0.009)]; bar(q(i), q(i + 1), 0.018); } B.block(rect(x * (bx - 0.07), 0, 0.14, 0.2), y - 0.1, y + 0.01, { under: true });
    solid(rect(x * bx, 0, 0.08, 1.83), 2.85, 3.97, false);
    B.style(K.PLAIN, '#141518').block(rect(x * (bx + 0.3), 0, 0.2, 0.96), 4.35, 5.15, { under: true }); bar([bx + 0.35, 3.7, 0], [bx + 0.35, 4.4, 0], 0.08);   // time and shot clock over the board, both ways
    for (const s of [-1, 1]) screen([x * (bx + 0.3) + s * 0.105, 0.42], [x * (bx + 0.3) + s * 0.105, -0.42], 4.4, 5.1, [s, 0], PIC.clock, s < 0 ? { u0: 1, u1: 0 } : {});
  }
  // the nets: one small mesh each, so a ball can swing it: net(side, push)
  const nets = [-1, 1].map((x) => {
    const W = writer(), r = (h) => 0.229 - 0.09 * Math.min(1, h / 0.3), y = (j) => -0.457 * j / 4, p = (i, j) => { const w = (i + (j & 1) / 2) * Math.PI / 6, q = r(-y(j)); return [Math.cos(w) * q, y(j), Math.sin(w) * q]; };
    W.style(K.PLAIN, '#F4F4F0'); for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) { W.bar(p(i, j), p(i, j + 1), 0.009); W.bar(p(i, j), p(i + (j & 1 ? 1 : -1), j + 1), 0.009); }
    const m = W.mesh(x < 0 ? 'net0' : 'net1', mat.big); m.position.set(x * COURT.rim, COURT.rimY - 0.01, 0); return m;
  });

  // ------------------------------------------------------------------ the table, the benches, boards and chairs along the floor
  const chair = (x, z, f, hex) => { B.style(K.PLAIN, hex).block(rect(x, z, 0.46, 0.44), 0.4, 0.47, { under: true }); B.block(rect(x, z - f * 0.22, 0.46, 0.05), 0.47, 0.88, { under: true }); B.style(K.PLAIN, '#7C8186'); for (const e of [-0.2, 0.2]) B.block(rect(x + e, z, 0.03, 0.4), 0, 0.4, { top: false }); };
  const bench = { y: 0.45, home: [], away: [] };
  B.style(K.PLAIN, '#17191D').block(rect(0, -9.25, 12, 0.6), 0, 0.78); solid(rect(0, -9.25, 12, 0.6), 0, 0.78); screen([-5.95, -8.94], [5.95, -8.94], 0.04, 0.74, [0, 1], PIC.led);
  for (let i = 0; i < 12; i++) { const x = 7.2 + i * 0.68; for (const s of [-1, 1]) { chair(s * x, -9.25, 1, look.bench); bench[s > 0 ? 'home' : 'away'].push([s * x, -9.2]); } chair(-5.2 + i * 0.95, -9.95, 1, '#24262B'); }
  for (const s of [-1, 1]) { const x = s * 9.6; B.style(K.PLAIN, '#17191D').block(rect(x, 9.05, 6, 0.3), 0, 0.92); solid(rect(x, 9.05, 6, 0.3), 0, 0.92, false); screen([x + 3, 8.89], [x - 3, 8.89], 0.05, 0.88, [0, -1], PIC.led, { u0: 0, u1: 0.5 }); }
  for (let i = 0; i < 14; i++) chair(-5.2 + i * 0.8, 9.6, -1, '#24262B');
  people.push([[-5.6, 9.6], [5.6, 9.6], 0, 14, 0, -1], [[-5.675, -9.95], [5.725, -9.95], 0, 12, 0, 1]);

  // ================================================================== steps up the aisles: half a row high, a handrail in the middle
  // p(k): the aisle's line at row k (fractions too), y(k): the height of row k, e: along the rows, shift: metres off the line
  function climb(p, y, k0, k1, e, shift = 0, hand = true) {
    const q = (k, w) => { const c = p(k); return [c[0] + e[0] * (w + shift), c[1] + e[1] * (w + shift)]; }, front = (() => { const a = p(k0), b = p(k1); return [a[0] - b[0], a[1] - b[1]]; })();
    for (let k = k0; k < k1; k++) {
      if (k && k === vom && k0 === vom) continue;                                                // that one would hang in the tunnel
      const lo = k ? y(k - 1) : 0, h = (lo + y(k)) / 2, r = [q(k - 0.45, -0.55), q(k - 0.45, 0.55), q(k, 0.55), q(k, -0.55)];
      B.style(K.CONC, look.step).flat(...r, h); B.style(K.CONC, look.step, 0, 0.62).wall(r[0], r[1], lo, h, front, { dir: 1 }); solid(r, lo - 0.1, h);
    }
    if (hand) for (let k = k0 + 1; k + 4 < k1; k += 6) {
      const a = p(k + 0.2), b = p(k + 4.2), P3 = (c, h) => [c[0], h, c[1]], ya = y(k) + 0.9, yb = y(k + 4) + 0.9; seats.style(0, RAIL, 2).bar(P3(a, ya), P3(b, yb), 0.05);   // with the seats: it gives way to the camera
      for (const [c, h] of [[a, ya], [mix(a, b, 0.5), (ya + yb) / 2], [b, yb]]) seats.bar(P3(c, h - 0.95), P3(c, h), 0.045); fence(a, b, y(k) - 0.2, yb, 0.08);
    }
  }
  // the wall at the end of some rows: p(k), y(k) as above, from row k0 to k1, its foot at `foot`; to: a point on its free side
  function cheek(p, y, k0, k1, foot, to) {
    for (let k = k0; k < k1; k += 2) {
      const a = p(k), b = p(Math.min(k1, k + 2)), h = y(Math.min(k1 - 1, k + 1)) + 1, o = [to[0] - a[0], to[1] - a[1]];
      B.style(K.PLAIN, look.trim).wall(a, b, foot, h, o, { dir: 1 }); B.wall(a, b, y(k), h, [-o[0], -o[1]], { dir: 1 }); B.style(K.PLAIN, RAIL).bar([a[0], h, a[1]], [b[0], h, b[1]], 0.07); fence(a, b, foot, h + 0.6, 0.14);   // + 0.6: no jump over it from the row above
    }
  }

  // ================================================================== the lower bowl
  const L = P.low, A = L.aisles, N = A.length, lowY = (k) => rowY(L, k), low = (i, k) => mix(A[(i + N) % N].f, A[(i + N) % N].b, k / L.n), vom = L.vom || 0;
  for (let i = 0; i < N; i++) {
    const cut0 = A[i].tunnel ? L.hw : 0, cut1 = A[(i + 1) % N].tunnel ? L.hw : 0, name = look.section ? look.section(i) : null;
    for (let k = 0; k < L.n; k++) {
      const l = k < vom ? cut0 : 0, r = k < vom ? cut1 : 0, on = (w, q) => { const a = low(i, q), b = low(i + 1, q); return mix(a, b, w < 0 ? 1 + w / Math.hypot(b[0] - a[0], b[1] - a[1]) : w / Math.hypot(b[0] - a[0], b[1] - a[1])); };
      const a = on(l, k), b = r ? on(-r, k) : low(i + 1, k), c = r ? on(-r, k + 1) : low(i + 1, k + 1), d = on(l, k + 1), y = lowY(k), benches = name?.benches > k;
      row(a, b, d, c, y, k ? y - lowY(k - 1) : y, benches ? [] : name?.seat || look.seat, look.dim, [l ? 0.15 : 0.62, r ? 0.15 : 0.62], l || r ? 99 : undefined);
      solid([a, b, c, d], (cut0 || cut1) && k >= vom ? 2.7 : -1, y);
      if (benches) { const h = [mix(a, b, 0.06), mix(a, b, 0.94), mix(d, c, 0.94), mix(d, c, 0.06)], z = (p, q, t) => mix(p, q, t), f = [z(h[0], h[3], 0.45), z(h[1], h[2], 0.45), z(h[1], h[2], 0.8), z(h[0], h[3], 0.8)]; B.style(K.PLAIN, name.hex).block(f, y + 0.36, y + 0.43, { under: true }); }
    }
    const p = (k) => low(i, k), n = Math.hypot(A[i].b[0] - A[i].f[0], A[i].b[1] - A[i].f[1]), e = [-(A[i].b[1] - A[i].f[1]) / n, (A[i].b[0] - A[i].f[0]) / n];
    climb(p, lowY, cut0 ? vom : 0, L.n, e);
    if (cut0) {                                                                               // a tunnel under the corner: the teams come out here
      const side = (w, k) => { const a = low(i, k), b = low(i + Math.sign(w), k), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return mix(a, b, Math.abs(w) / l); }, far = vom + 5, dark = '#3A3D42';
      for (const w of [-L.hw, L.hw]) {
        cheek((k) => side(w, k), lowY, 0, vom, 0, low(i, vom / 2));
        const a = side(w, vom), b = side(w, far), o = low(i, far); B.style(K.BLOCK, '#6A6E73').wall(a, b, 0, 2.6, o); fence(a, b, 0, 2.7, 0.14);
      }
      const [a, b, c, d] = [side(-L.hw, vom), side(L.hw, vom), side(L.hw, far), side(-L.hw, far)];
      B.style(K.CONC, look.step).flat(a, p(vom), b, b, lowY(vom)); solid([a, p(vom), b], 2.7, lowY(vom));   // between the straight front and the bent rows
      B.style(K.PLAIN, '#17191D').wall(a, b, 2.6, lowY(vom) + 1, C0); B.wall(a, b, lowY(vom), lowY(vom) + 1, [a[0] * 9, a[1] * 9]); B.style(K.PLAIN, RAIL).bar([a[0], lowY(vom) + 1, a[1]], [b[0], lowY(vom) + 1, b[1]], 0.07); fence(a, b, 2.6, lowY(vom) + 1, 0.14);
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), s = Math.sign((b[1] - a[1]) * a[0] - (b[0] - a[0]) * a[1]) / l, n = [-(b[1] - a[1]) * s, (b[0] - a[0]) * s], off = (q) => [q[0] + n[0] * 0.04, q[1] + n[1] * 0.04];   // n: out of the tunnel
      screen(off(mix(a, b, 0.14)), off(mix(a, b, 0.86)), 2.75, 3.25, n, PIC.led, { u0: 0, u1: 0.5 });
      B.style(K.PLAIN, '#2A2C30').flat(a, b, c, d, 2.6, -1); B.style(K.LAMP, '#FFF1D8', 0.8).flat(mix(mix(a, d, 0.3), mix(b, c, 0.3), 0.3), mix(mix(a, d, 0.3), mix(b, c, 0.3), 0.7), mix(mix(a, d, 0.4), mix(b, c, 0.4), 0.7), mix(mix(a, d, 0.4), mix(b, c, 0.4), 0.3), 2.58, -1);
      B.style(K.METAL, dark).wall(d, c, 0, 2.6, C0); fence(d, c, 0, 2.7, 0.2); sign('LOCKER ROOMS', ...off(mix(d, c, 0.5)), 2.05, 2.2, 0.4, ...n, { px: 32 }); B.style(K.FLOOR, look.apron).flat(side(-L.hw, 0), side(L.hw, 0), c, d, 0.005);
    }
    await rest();
  }
  plate(rect(0, 0, 2 * wx + 9, 29), [wood], 0, [K.FLOOR, look.apron]);                        // round the wood, under the first rows

  // ================================================================== the concourse behind it
  const con = P.con, back = A.map((a) => a.b), lob = P.lobby, M = look.conWalls, TW = P.towers, inGap = (s) => TW.some((t) => Math.abs(((s - t.c + R.len * 1.5) % R.len) - R.len / 2) < t.g - 1e-6);
  const marks = [...TW.flatMap((t) => [t.c - t.g, t.c + t.g]), ...(lob.d === con.d ? [lob.s0, lob.s1] : [])].map((s) => (s + R.len) % R.len).sort((a, b) => a - b);
  const inLobby = (s) => lob.d === con.d && s > lob.s0 && s < lob.s1, conCuts = marks.flatMap((s, i) => { const e = i + 1 < marks.length ? marks[i + 1] : marks[0] + R.len; return cutsOf(s, e, inLobby((s + e) / 2) ? 1 : Math.max(1, Math.round((e - s) / (R.len / M)))).slice(0, -1); });
  conCuts.push(conCuts[0] + R.len);
  const conEdge = conCuts.slice(0, -1).map((s) => at(s, con.d));
  plate(conEdge, [back], con.y, [K.FLOOR, look.floor]); solid(conEdge, con.y - 0.4, con.y, true, [back]);
  for (let i = 0; i < N; i++) {                                                               // a rail behind the last row, open at the aisles
    const a = back[i], b = back[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = mix(a, b, 0.75 / l), q = mix(a, b, 1 - 0.75 / l), m = mix(a, b, 0.5), no = String(L.base + (L.first - L.base + i) % N), o = Math.hypot(...m), x = at(R.find(...m).s, P.tiers[0].d + 0.7);   // behind the ribbon, so it hides nothing
    rail(p, q, con.y, 1.05); B.style(K.PLAIN, RAIL).bar([p[0], con.y + 1.05, p[1]], [q[0], con.y + 1.05, q[1]], 0.06);
    const y = P.tiers[0].under - 0.5; sign(no, x[0], x[1], y, 1.2, 0.48, m[0], m[1], { bg: look.signs, px: 32 }); sign(no, x[0] - m[0] / o * 0.03, x[1] - m[1] / o * 0.03, y, 1.2, 0.48, -m[0], -m[1], { bg: look.signs, px: 32 });
  }
  await rest();
  // stands along the wall: food with a lit counter, and doors
  function stall(a, b, y, i, to) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m = mix(a, b, 0.5), n = [to[0] - m[0], to[1] - m[1]], k = Math.hypot(...n), p = (u, v) => [m[0] + e[0] * u + n[0] / k * v, m[1] + e[1] * u + n[1] / k * v], w = Math.min(5.2, l - 1.4);
    if (w < 2) return;
    if (i % 4 === 3) {
      for (const [u, t] of [[-w / 4, 'WOMEN'], [w / 4, 'MEN']]) { B.style(K.PLAIN, '#1E2024').wall(p(u - 0.55, 0.03), p(u + 0.55, 0.03), y, y + 2.1, n, { dir: 1 }); sign(t, ...p(u, 0.05), y + 2.2, 1.3, 0.32, ...n, { bg: look.signs, px: 32 }); }
      return;
    }
    B.style(K.LAMP, look.warm, 0.5).wall(p(-w / 2, 0.03), p(w / 2, 0.03), y + 1.05, y + 2.1, n, { dir: 1 });
    B.style(K.PLAIN, '#2A2420'); const c = Math.floor((w - 0.3) / 0.9); for (let j = 0; j < c; j++) { const u = (j - c / 2) * 0.9 + 0.14; B.wall(p(u, 0.05), p(u + 0.62, 0.05), y + 1.25, y + 1.75, n, { dir: 1 }); }
    B.style(K.WOOD, look.wood).block([p(-w / 2, 0), p(w / 2, 0), p(w / 2, 0.6), p(-w / 2, 0.6)], y, y + 1.05); solid([p(-w / 2, 0), p(w / 2, 0), p(w / 2, 0.6), p(-w / 2, 0.6)], y, y + 1.05, false);
    sign(FOOD[(i * 5) % 12], ...p(0, 0.08), y + 2.12, Math.min(w, 3.6), 0.42, ...n, { bg: look.signs, px: 32 });
  }
  for (let i = 0; i + 1 < conCuts.length; i++) {
    const s0 = conCuts[i], s1 = conCuts[i + 1], s = (s0 + s1) / 2, gap = inGap(s), a = at(s0, con.d), b = at(s1, con.d);
    const under = P.tiers[0].under, top = gap ? look.gapTop : look.conTop;
    if (inLobby(s)) { ringWall(cutsOf(s0, s1, 6), con.d, under, top, -1, look.high); continue; }
    ringWall([s0, s1], con.d, con.y, Math.min(top, under), -1, look.conWall); ringWall([s0, s1], con.d, under, top, -1, look.high);
    if (!gap) stall(a, b, con.y, i, at(s, con.d - 5));
  }

  // ================================================================== the upper tiers
  const ribbon = (s0, s1, a, b, y0, y1) => screen(a, b, y0, y1, [-a[0] - b[0], -a[1] - b[1]], PIC.ribbon, { u0: s0 / 30, u1: s1 / 30 });
  const meets = (T, s) => TW.some((t) => t.landings.some(([u0, u1, , , y]) => y === T.y && [u0, u1].some((u) => Math.abs(Math.abs(u) - t.g) < 1e-6 && Math.abs(((t.c + u - s + R.len * 1.5) % R.len) - R.len / 2) < 1e-6)));
  for (const T of P.tiers) {
    const y = (k) => rowY(T, k), dz = (k) => T.d + T.tread * k, end = T.back ?? dz(T.n);
    for (const [s0, s1, m, first, pre] of T.spans) {
      const cut = cutsOf(s0, s1, m);
      for (let j = 0; j < m; j++) {
        const u = cut[j], v = cut[j + 1], q = (d0, d1) => [at(u, d0), at(v, d0), at(v, d1), at(u, d1)], f = at(u, T.d), g = at(v, T.d), mid = at((u + v) / 2, 0), out = [mid[0], mid[1]];
        for (let k = 0; k < T.n; k++) { const [a, b, c, d] = q(dz(k), dz(k + 1)); row(a, b, d, c, y(k), k && y(k) - y(k - 1), look.seat, look.dim); solid([a, b, c, d], T.under, y(k)); }
        ribbon(u, v, f, g, T.under, T.y + T.parapet); const f1 = at(u, T.d + 0.1), g1 = at(v, T.d + 0.1); B.style(K.PLAIN, look.trim).wall(f1, g1, T.y, T.y + T.parapet, out, { dir: 1 }); B.flat(f, g, g1, f1, T.y + T.parapet);
        glass.style(G.RAIL, '#8B9096', 1.05 - T.parapet).wall(f, g, T.y + T.parapet, T.y + 1.08, [1, 0.01], { dir: 1, uv: [u, 0, v, 1.08 - T.parapet] }); fence(f, g, T.under, T.y + 1.6, 0.12);
        B.style(K.CONC, look.soffit).flat(...q(T.d, end), T.under, -1);
        B.style(K.LAMP, '#FFF1DC', 0.95); for (const d of [T.d + 2.2, T.d + 5.2]) if (d < end) { const w = (v - u) / 2, e = 1.1; B.flat(at(u + w - e, d), at(u + w + e, d), at(u + w + e, d + 0.25), at(u + w - e, d + 0.25), T.under - 0.03, -1); }
        if (T.back) { const b = q(dz(T.n), T.back + 1.3); B.style(K.FLOOR, look.floor).flat(...b, y(T.n)); B.style(K.TREAD, '#8C8A84', 99, look.dim).wall(b[0], b[1], y(T.n - 1), y(T.n), [-out[0], -out[1]], { dir: 1 }); solid(b, T.under, y(T.n)); }   // 1.3: past the wall, whose pieces are shorter
        const n = at(u, 1), o = at(u, 0), ex = [-(n[1] - o[1]), n[0] - o[0]];
        climb((k) => at(u, dz(k)), y, 1, T.n, ex, j ? 0 : 0.62, j > 0); if (j === m - 1) climb((k) => at(v, dz(k)), y, 1, T.n, (([a, b], [c, d]) => [-(d - b), c - a])(at(v, 0), at(v, 1)), -0.62, false);
        if (T.back || T === P.tiers.at(-1)) { const p = at((u + v) / 2, end - 0.25), h = y(T.n) + 1.1; sign(pre + (look.number?.(first + j) ?? first + j), p[0], p[1], h, 1.5, 0.6, -out[0], -out[1], { bg: look.signs, px: 32 }); }
        await rest();
      }
      for (const [s, o] of [[s0, -1], [s1, 1]]) cheek((k) => at(s, dz(k)), y, meets(T, s) ? 2 : 0, T.n, T.under, at(s + o * 3, dz(3)));
      if (T.back) for (const [s, o] of [[s0, -1], [s1, 1]]) { const a = at(s, dz(T.n)), b = at(s, T.back); B.style(K.PLAIN, look.trim).wall(a, b, T.under, y(T.n) + 1, at(s + o * 3, dz(T.n))); B.wall(a, b, y(T.n), y(T.n) + 1, at(s - o * 3, dz(T.n))); fence(a, b, T.under, y(T.n) + 1, 0.14); }
    }
  }

  // ================================================================== stairs
  // Straight steps from u0, y0 to u1, y1 between d0 and d1, solid down to the floor. pt(u, d): a point of the corner
  function flight(pt, [u0, u1, d0, d1, y0, y1]) {
    const n = Math.round((y1 - y0) / 0.208), h = (y1 - y0) / n, w = (u1 - u0) / n, P3 = (u, d, y) => { const p = pt(u, d); return [p[0], y, p[1]]; };
    for (let i = 0; i < n; i++) {
      const u = u0 + w * i, v = u + w, y = y0 + h * (i + 1), r = [pt(u, d0), pt(v, d0), pt(v, d1), pt(u, d1)];
      B.style(K.CONC, '#A9A69E').flat(...r, y); B.style(K.CONC, '#8F8C85').wall(r[0], r[3], y - h, y, pt(u - w * 9, d0)); B.style(K.PLAIN, look.trim).wall(r[0], r[1], y0, y, pt(u, d0 - 9)); B.wall(r[3], r[2], y0, y, pt(u, d1 + 9));
      solid([r[0], pt(v + w * 0.2, d0), pt(v + w * 0.2, d1), r[3]], y0 - 0.2, y);
    }
    B.style(K.CONC, '#8F8C85').wall(pt(u1, d0), pt(u1, d1), y0, y1, pt(u1 + w * 9, d0));
    for (const d of [d0, d1]) { const l = Math.hypot(...[0, 1].map((i) => pt(u1, d)[i] - pt(u0, d)[i])); glass.style(G.RAIL, '#8B9096', 1).quad(P3(u0, d, y0 + h), P3(u1, d, y1), P3(u1, d, y1 + 1.05), P3(u0, d, y0 + h + 1.05), null, [[0, 0], [l, 0], [l, 1.05], [0, 1.05]]); B.style(K.PLAIN, RAIL).bar(P3(u0, d, y0 + h + 1.05), P3(u1, d, y1 + 1.05), 0.06);
      for (let i = 0; i < 6; i++) fence(pt(u0 + (u1 - u0) * i / 6, d), pt(u0 + (u1 - u0) * (i + 1) / 6, d), y0 - 0.1, y0 + (y1 - y0) * (i + 1) / 6 + 1.05, 0.1); }
  }
  for (const t of TW) {
    const pt = (u, d) => at(t.c + u, d);
    for (const f of t.flights) flight(pt, f);
    for (const [u0, u1, d0, d1, y] of t.landings) {
      const m = (u0 + u1) / 2, pieces = [[u0, m], [m, u1]], lo = y - 0.35, edge = Math.abs(u0) > Math.abs(u1) ? u0 : u1, near = edge === u0 ? u1 : u0, tier = P.tiers.find((T) => T.y === y), F = t.flights.find((f) => Math.abs(f[1] - near) < 1e-6);
      for (const [a, b] of pieces) { const r = [pt(a, d0), pt(b, d0), pt(b, d1), pt(a, d1)]; B.style(K.FLOOR, look.floor).flat(...r, y); B.style(K.CONC, look.soffit).flat(...r, lo, -1); B.style(K.PLAIN, look.trim).wall(r[0], r[1], lo, y, C0); B.wall(r[3], r[2], lo, y, pt(m, d1 + 9)); solid(r, lo, y); rail(r[0], r[1], y, 1.05); if (P.walk ? y !== P.walk.y : d1 < con.d) rail(r[3], r[2], y, 1.05); }
      for (const u of [u0, u1]) B.style(K.PLAIN, look.trim).wall(pt(u, d0), pt(u, d1), lo, y, pt(u + Math.sign(u - m) * 9, d0));
      if (F[2] - d0 > 0.1) rail(pt(near, d0), pt(near, F[2]), y, 1.05); if (d1 - F[3] > 0.1) rail(pt(near, F[3]), pt(near, d1), y, 1.05);
      if (!tier) rail(pt(edge, d0), pt(edge, d1), y, 1.05);
    }
    await rest();
  }

  // ================================================================== the centre board: pictures on four sides, a band below, a name on top
  {
    const b = P.board, w = b.w / 2, d = b.d / 2, pic = [...PIC.main], y0 = b.y0 + (b.cut ? 1.15 : 0), y1 = b.y1;
    const loop = (g) => (b.cut ? [[w + g, d + g - b.cut], [w + g - b.cut, d + g], [-w - g + b.cut, d + g], [-w - g, d + g - b.cut], [-w - g, -d - g + b.cut], [-w - g + b.cut, -d - g], [w + g - b.cut, -d - g], [w + g, -d - g + b.cut]] : (() => { const q = roundRing(w + g, d + g, b.r + g); return cutsOf(0, q.len, 40).slice(0, -1).map((s) => q.at(s)); })());
    const p = loop(0), o = loop(0.12), n = p.length, cap = (r, y, up) => { for (let i = 0; i < r.length; i++) B.flat(C0, r[i], r[(i + 1) % r.length], r[(i + 1) % r.length], y, up); };
    for (let i = 0; i < n; i++) {
      const a = p[i], c = p[(i + 1) % n], out = [a[0] + c[0], a[1] + c[1]];
      if (b.cut && i % 2 === 0) screen(a, c, y0, y1, out, PIC.comb);                         // the cut corners: honeycomb
      else if (b.cut) screen(a, c, y0, y1, out, pic, { u0: 1, u1: 0 });
      else { const u = (j) => 1 - ((j / n * 4 + 0.5) % 1), u0 = u(i), u1 = u(i + 1); screen(a, c, y0, y1, out, pic, { u0, u1: u1 > u0 ? 0 : u1 }); }
      B.style(K.PLAIN, '#131418'); for (const [lo, hi] of [[y0 - 0.14, y0], [y1, y1 + 0.5]]) B.wall(o[i], o[(i + 1) % n], lo, hi, out, { dir: 1 });
    }
    B.style(K.PLAIN, '#131418'); cap(o, y1 + 0.5, 1); cap(o, y0 - 0.14, -1);
    if (!b.cut) for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) { B.style(K.PLAIN, (i + j) & 1 ? '#34373E' : '#2A2D33').flat(...rect(i * 2.3, j * 2, 2.1, 1.8), y0 - 0.16, -1); if (!i || !j) B.style(K.LAMP, look.warm, 0.5).flat(...rect(i * 2.3, j * 2, 1.2, 0.12), y0 - 0.17, -1); }   // panels under it
    if (b.cut) {                                                                              // McCamish: a smaller board below, lit from under too
      const r = loop(-0.62), m = b.y0, at2 = (q, t) => [q[0] * (1 - t), q[1] * (1 - t)];
      for (let i = 0; i < n; i++) { const a = r[i], c = r[(i + 1) % n]; const out = [a[0] + c[0], a[1] + c[1]]; if (i % 2) screen(a, c, m, y0 - 0.14, out, PIC.low, { u0: 1, u1: 0 }); else B.style(K.PLAIN, look.boards.led, 0).wall(a, c, m, y0 - 0.14, out, { dir: 1 }); }
      const I = uv(PIC.under), U = (q) => [I[0] + (I[2] - I[0]) * (0.5 - q[0] / 5.2), I[1] + (I[3] - I[1]) * (0.5 - q[1] / 5.2)];
      B.style(K.SCREEN); for (let i = 0; i < n; i++) { const a = at2(r[i], 0.04), c = at2(r[(i + 1) % n], 0.04); B.flat(C0, a, c, c, m + 0.02, -1, [U(C0), U(a), U(c), U(c)]); }
    }
    const tall = b.cut ? 0.62 : 1.3, ty = y1 + (b.cut ? 0.02 : 0.62);
    for (const [x, z] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) sign(look.boardName, x * (w + 0.14), z * (d + 0.14), ty, b.cut ? 4.6 : 8.5, tall, x, z, { bg: '#131418', glow: 1, px: 64 });
    B.style(K.PLAIN, '#2A2D33'); for (const x of [-1, 1]) for (const z of [-1, 1]) B.bar([x * w * 0.6, y1 + 0.5, z * d * 0.6], [x * w * 0.75, P.top - 0.5, z * d * 0.75], 0.09);
  }
  await rest();

  // ================================================================== the lobby: from the street doors to the hall
  const Lb = lobby(P), LY = lob.y, LH = LY + lob.h, p = Lb.at, W = Lb.w, D = Lb.depth, EXT = 0.35;
  {
    const box = [p(0, -EXT), p(W, -EXT), p(W, D), p(0, D)], mid = p(W / 2, D / 2);
    B.style(K.FLOOR, look.lobby.floor).flat(p(0, 0), p(W, 0), p(W, D), p(0, D), LY); solid(box, LY - 0.5, LY);
    const low = look.lobby.low || 0, hi = LH, doorTop = (low ? P.tiers.at(-1) : P.tiers[0]).under;   // `low`: the first metres lie under the upper tier
    if (!low) B.style(K.PLAIN, look.lobby.ceil).wall(p(0, 0.05), p(W, 0.05), doorTop, hi, mid);
    if (low) { B.style(K.CONC, look.soffit).flat(p(0, 0), p(W, 0), p(W, low), p(0, low), doorTop, -1); B.style(K.PLAIN, look.lobby.ceil).wall(p(0, low), p(W, low), doorTop, hi, mid); }
    B.style(K.PLAIN, look.lobby.ceil).flat(p(0, low), p(W, low), p(W, D), p(0, D), hi, -1);
    for (const u of [0, W]) for (const [v0, v1, top] of [[0, low, doorTop], [low, D, hi]]) if (v1 > v0) { B.style(...look.lobby.wall).wall(p(u, v0), p(u, v1), LY, top, mid, { u: v0 }); fence(p(u, v0), p(u, v1), LY - 1, top, 0.2); }
    B.style(K.GLOW, '#5A5F64').wall(p(0, D), p(W, D), LY, hi, mid); fence(p(0, D + 0.05), p(W, D + 0.05), LY - 1, hi, 0.2);   // the glass front
    B.style(K.PLAIN, '#24272C'); for (let u = 0; u <= W + 0.01; u += W / 8) if (!Lb.doors.some((d) => Math.abs(u - W / 2 - d) < 2)) B.block([p(u - 0.06, D - 0.2), p(u + 0.06, D - 0.2), p(u + 0.06, D), p(u - 0.06, D)], LY, hi, { top: false });
    for (const d of Lb.doors) { const u = W / 2 + d; B.style(K.PLAIN, '#1B1D1F').wall(p(u - 1.9, D - 0.06), p(u + 1.9, D - 0.06), LY, LY + 2.9, mid); B.style(K.GLOW, '#8E979B'); for (const x of [-0.92, 0.92]) B.wall(p(u + x - 0.82, D - 0.08), p(u + x + 0.82, D - 0.08), LY + 0.15, LY + 2.25, mid); sign('EXIT', ...p(u, D - 0.1), LY + 2.36, 1.2, 0.44, -Lb.n[0], -Lb.n[1], { bg: '#1E6B3A', glow: 0.9, px: 40 }); }
    B.style(K.LAMP, '#FFF1DC', 1); for (let v = low + 2; v < D - 1; v += 4) for (let u = 2; u < W - 1; u += 4.1) B.flat(p(u, v), p(u + 1.4, v), p(u + 1.4, v + 0.4), p(u, v + 0.4), hi - 0.03, -1);
    for (let u = 2.2; u < W - 3.2; u += 2.3) { const r = (a, b, c, d) => [p(u + a, D - c), p(u + b, D - c), p(u + b, D - d), p(u + a, D - d)]; B.style(K.PLAIN, '#B9BDC0').block(r(0, 0.22, 7, 5.9), LY, LY + 0.98); B.style(K.PLAIN, '#1B1D20').block(r(-0.02, 0.24, 7.02, 5.88), LY + 0.98, LY + 1.03); B.style(K.LAMP, '#5FD08A', 0.7).flat(...r(0.04, 0.18, 6.1, 5.95), LY + 1.04); solid(r(0, 0.22, 7, 5.9), LY, LY + 1.05, false); }   // ticket readers
    sign(look.lobby.name, ...p(W / 2, low + 0.06), doorTop + 0.35, Math.min(W - 2, 12), 1.05, ...Lb.n, { bg: look.signs, glow: 0.7, px: 64 });
  }

  // ================================================================== finish
  function ceilingAt(x, z, feet) {                                                             // for the camera
    const u = (x - Lb.a[0]) * Lb.e[0] + (z - Lb.a[1]) * Lb.e[1], v = (x - Lb.a[0]) * Lb.n[0] + (z - Lb.a[1]) * Lb.n[1];
    if (v > 0 && u > 0 && u < W && v < D) { if (v > (look.lobby.low || 0)) return LH; if (feet < P.tiers.at(-1).under - 1) return P.tiers.at(-1).under; }
    const { s, d } = R.find(x, z), q = ((s % R.len) + R.len) % R.len;
    if (d > look.out) return Infinity;
    if (feet > -50 && feet < 0.3 && vom) for (let i = 0; i < N; i++) if (A[i].tunnel) { const [a, b] = [low(i, vom), low(i, vom + 5)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], t = (x - a[0]) * e[0] + (z - a[1]) * e[1]; if (t > 0 && Math.abs((x - a[0]) * e[1] - (z - a[1]) * e[0]) < L.hw) return 2.6; }
    for (const T of P.tiers) if (feet < T.under - 1 && d > T.d && d < (T.back ?? T.d + T.tread * T.n) && T.spans.some(([a, b]) => [q, q - R.len].some((s) => s > a && s < b))) return T.under;
    return look.ceiling(x, z, d, feet, q);
  }
  let wait = 0, match = false, crowd = null;
  async function done(extra = {}) {
    crowd = S.crowd(mat.crowd, look.people, look.shirts, con.y); const n = crowd.count;
    const fill = () => { crowd.visible = !match; crowd.count = Math.round(n * (ctx.quality?.people ?? 1)); };
    floor.mesh('court', courtMaterial(ctx, P, look.court)); B.mesh('big', mat.big); await rest(); seats.mesh('seats', mat.seat); await rest(); glass.mesh('glass', mat.glass, 1); boards.draw();
    const o = kit.toWorld(0, 0, 0);
    return {
      group, colliders: ids, ceilingAt, rows: people, away: look.away, bench, tris: B.tris + seats.tris + glass.tris + floor.tris,
      field: { x: o.x, y: o.y, z: o.z, yaw: Math.PI / 2 - P.frame.rot },
      onEnter: fill, show(state) { match = !!state; boards.show(state); fill(); },
      net(side, push) { const m = nets[side], k = 1 + 0.22 * push; m.scale.set(k, 1 - 0.35 * push, k); },
      update(dt) { if ((wait -= dt) < 0) { wait = 0.5; boards.draw(); } extra.update?.(dt); },
    };
  }
  return { ...S, rail, at, mat, plate, ringWall, cutsOf, cheek, screen, round, stall, ribbon, rest, done, lobby: Lb, conCuts, inGap, inLobby };
}
