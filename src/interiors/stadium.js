// The inside of Mercedes-Benz Stadium: three tiers round the field, the concourses behind them, the roof crown with the ring
// board, and the window to the city. The plan is stadium_plan.js (numbers only), the looks stadium_look.js.
// Four doors, one per gate. Gate 1 leads into a hall at the height of the field: a tunnel goes out to the grass, stairs go up to the
// 100 concourse, where Gates 2 to 4 come in from the plaza. Four towers of stairs and moving steps go on to the 200 and 300 levels.
// The skyline in the window is made of the real buildings of ctx.world, so it stands where the city stands.
import * as THREE from 'three';
import { FRAME, GROUND, CON, LOW, MID, TOP, TALL, EDGE, POST, GATES, aisles, lowPoint, lowName, lowFirst, ring, sec, chord, isVom, shell, walls, towers, FLIGHTS, LANDINGS,
  BRIDGE, hall, steps, TUNNEL, onHall, PIERS, BOWL, CLUBS, inside, mix, toLocal } from './stadium_plan.js';
import { K, G, materials, makeBoards, makeAtlas } from './stadium_look.js';

const SPAWN = 3.2, FL = (g) => CON[g.floor];
const light = { dir: [0.25, 1, 0.3], tint: [1, 1, 1], shade: [0.6, 0.6, 0.6], bounce: [0.06, 0.055, 0.05] };   // follows the hour, see update()
export const meta = {
  key: 'stadium', name: 'Mercedes-Benz Stadium', landmark: 'dt_stadium',
  doors: GATES.map((g) => ({ x: g.X, z: g.Z, yaw: g.yaw, label: `Enter the stadium (Gate ${g.n})` })),
  spawns: GATES.map((g) => { const [x, z] = walls[g.wall].at(g.u, SPAWN); return { x, y: FL(g), z, yaw: g.in }; }),
  exits: GATES.map((g, i) => { const [x, z] = walls[g.wall].at(g.u, 0.9); return { x, y: FL(g), z, r: 2, door: i, label: `Leave by Gate ${g.n}` }; }),
  bounds: { y0: -2, y1: 96 }, camDist: 5, light,
};

const FOOD = ['PIZZA', 'TACOS', 'BURGERS', 'POPCORN', 'BBQ', 'CHICKEN', 'PRETZELS', 'COLD DRINKS', 'HOT DOGS', 'ICE CREAM', 'NACHOS', 'COFFEE', 'WAFFLES', 'PEACH COBBLER'];
const RED = '#A5132B', BLACK = '#24262B', GREY = '#55585D';

export async function build(ctx, kit) {
  const boards = makeBoards(), atlas = makeAtlas(), uBoard = { value: boards.tex }, uAtlas = { value: atlas.tex };
  const mat = materials(ctx, uBoard, uAtlas), group = new THREE.Group();
  let t0 = performance.now();
  const rest = async () => { if (performance.now() - t0 > 12) { await new Promise((r) => { requestAnimationFrame(r); setTimeout(r, 200); }); t0 = performance.now(); } };   // slices, so the fade goes on (the timer: a hidden tab has no frames)

  // ================================================================== writers
  const hexes = new Map(), lin = (h) => { let c = hexes.get(h); if (!c) { const v = ctx.look.lin(h); hexes.set(h, (c = [v.r, v.g, v.b])); } return c; };
  function writer() {
    const P = [], N = [], C = [], A = [], I = [];
    let n = 0, kind = 0, col = [1, 1, 1], w = 0;
    const B = {
      style(k, hex = '#FFFFFF', third = 0, dim = 1) { kind = k; const c = lin(hex); col = dim === 1 ? c : [c[0] * dim, c[1] * dim, c[2] * dim]; w = third; return B; },
      // four corners in a ring; hint: the side it is seen from. uv: [u, v] per corner. dims: per-corner brightness
      quad(a, b, c, d, hint, uv, dims) {
        let x = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), z = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        let l = Math.hypot(x, y, z);
        if (l < 1e-6) { x = (c[1] - a[1]) * (d[2] - a[2]) - (c[2] - a[2]) * (d[1] - a[1]); y = (c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]); z = (c[0] - a[0]) * (d[1] - a[1]) - (c[1] - a[1]) * (d[0] - a[0]); l = Math.hypot(x, y, z) || 1; }
        const f = hint && x * hint[0] + y * hint[1] + z * hint[2] < 0 ? -1 : 1, q = [a, b, c, d];
        for (let i = 0; i < 4; i++) {
          const p = q[i], m = dims ? dims[i] : 1;
          P.push(p[0], p[1], p[2]); N.push(x * f / l, y * f / l, z * f / l); C.push(col[0] * m, col[1] * m, col[2] * m); A.push(kind, uv ? uv[i][0] : 0, uv ? uv[i][1] : 0, w);
        }
        if (f > 0) I.push(n, n + 1, n + 2, n, n + 2, n + 3); else I.push(n, n + 2, n + 1, n, n + 3, n + 2);
        n += 4;
      },
      // an upright wall over the line a -> b, seen from the side of `to` (a point, or a direction when dir)
      wall(a, b, y0, y1, to, o = {}) {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = o.u || 0, h = o.dir ? [to[0], 0, to[1]] : [to[0] - (a[0] + b[0]) / 2, 0, to[1] - (a[1] + b[1]) / 2];
        const uv = o.uv ? [[o.uv[0], o.uv[1]], [o.uv[2], o.uv[1]], [o.uv[2], o.uv[3]], [o.uv[0], o.uv[3]]] : [[u, o.unit ? 0 : y0], [u + L, o.unit ? 0 : y0], [u + L, o.unit ? 1 : y1], [u, o.unit ? 1 : y1]];
        B.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], h, uv, o.dims && [o.dims[0], o.dims[0], o.dims[1], o.dims[1]]);
      },
      flat(a, b, c, d, y, up = 1, uv) { B.quad([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]], [0, up, 0], uv); },
      // upright box over a ring of corners (convex), or a turned rectangle by centre
      block(r, y0, y1, o = {}) {
        const c = [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length];
        r.forEach((a, i) => { const b = r[(i + 1) % r.length]; B.wall(a, b, y0, y1, [(a[0] + b[0]) - c[0], (a[1] + b[1]) - c[1]]); });
        if (o.top !== false) for (let i = 2; i < r.length; i += 2) B.flat(r[0], r[i - 1], r[i], r[i + 1] || r[i], y1);
        if (o.under) for (let i = 2; i < r.length; i += 2) B.flat(r[0], r[i - 1], r[i], r[i + 1] || r[i], y0, -1);
      },
      // a square bar from a to b, without ends
      bar(a, b, w, h = w) {
        const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), u = Math.abs(d[1]) / l > 0.95 ? [1, 0, 0] : [0, 1, 0];
        let s = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]; const m = Math.hypot(...s); s = s.map((v) => v / m);
        const t = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]].map((v) => v / l);
        const at = (p, i, j) => [p[0] + (s[0] * w * i + t[0] * h * j) / 2, p[1] + (s[1] * w * i + t[1] * h * j) / 2, p[2] + (s[2] * w * i + t[2] * h * j) / 2], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        for (let i = 0; i < 4; i++) { const e = q[i], f = q[(i + 1) % 4], o = [e[0] + f[0], e[1] + f[1]]; B.quad(at(a, ...e), at(a, ...f), at(b, ...f), at(b, ...e), [0, 1, 2].map((k) => s[k] * o[0] + t[k] * o[1])); }
      },
      mesh(name, material, order = 0) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(P), 3));
        g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(N, (v, i) => Math.round(v * 127)), 3, true));
        g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(C), 3));
        g.setAttribute('aK', new THREE.BufferAttribute(Float32Array.from(A), 4));
        g.setIndex(new THREE.BufferAttribute(Uint32Array.from(I), 1));
        const m = new THREE.Mesh(g, material); m.name = `stadium:${name}`; m.renderOrder = order; m.frustumCulled = false; group.add(m);
        P.length = N.length = C.length = A.length = I.length = 0;                             // 21 MB that nobody reads again
      },
    };
    return B;
  }
  const B = writer(), seats = writer(), glass = writer();
  const rect = (cx, cz, w, d, ux = 1, uz = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [cx + (ux * w * i - uz * d * j) / 2, cz + (uz * w * i + ux * d * j) / 2]);
  // Text on an upright quad: middle (x, z), bottom y, looking along (nx, nz)
  function sign(text, x, z, y, w, h, nx, nz, o = {}) {
    const l = Math.hypot(nx, nz), e = [nz / l, -nx / l], r = atlas.sign(text, w, h, o.bg, o.fg, o.px, o.size), a = [x - e[0] * w / 2, z - e[1] * w / 2], b = [x + e[0] * w / 2, z + e[1] * w / 2];
    B.style(o.kind ?? K.SIGN, '#FFFFFF', o.glow ?? 0.45).wall(a, b, y, y + h, [nx, nz], { dir: 1, uv: [r[0], r[1], r[2], r[3]] });
  }

  // ================================================================== what stops you: colliders in world numbers
  const ids = [], Y0 = kit.origin.y;
  function solid(r, y0, y1, walkable = true, holes) {
    const f = (q) => { const a = new Float32Array(q.length * 2); q.forEach((p, i) => { const v = kit.toWorld(p[0], 0, p[1]); a[i * 2] = v.x; a[i * 2 + 1] = v.z; }); return a; };
    const id = `interior:stadium:${ids.length}`; ids.push(id);
    ctx.collide.addPolygon(f(r), { bottom: Y0 + y0, top: Y0 + y1, walkable, id, holes: holes?.map(f) });
  }
  const solidAt = (at, s0, s1, d0, d1, y0, y1) => solid([at(s0, d0), at(s1, d0), at(s1, d1), at(s0, d1)], y0, y1, false);   // thick where nobody sees it: one long frame cannot jump over it
  const fence = (a, b, y0, y1, t = 0.1) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; solid(rect((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, l, t, (b[0] - a[0]) / l, (b[1] - a[1]) / l), y0, y1, false); };
  // A rail you see and cannot pass (open: only to see)
  const rail = (a, b, y, h = 1.1, open) => { glass.style(G.RAIL, '#8B9096', h - 0.03).wall(a, b, y, y + h, [1, 0.01], { dir: 1, uv: [0, 0, Math.hypot(b[0] - a[0], b[1] - a[1]), h] }); if (!open) fence(a, b, y - 0.3, y + h); };

  // ================================================================== the field
  solid(rect(0, 0, 320, 280), -3, 0);
  B.style(K.FIELD).flat([-62, -43], [62, -43], [62, 43], [-62, 43], 0, 1, [[-62, -43], [62, -43], [62, 43], [-62, 43]]);
  for (const s of [-1, 1]) {                                                              // goal posts
    B.style(K.PLAIN, '#E3C21B');
    const x = s * POST.x, b = s * (POST.x + 1.9);
    B.bar([b, 0, 0], [b, 2.1, 0], 0.22); B.bar([b, 2.05, 0], [x, POST.bar - 0.05, 0], 0.2); B.bar([x, POST.bar, -POST.half - 0.06], [x, POST.bar, POST.half + 0.06], 0.14);
    for (const z of [-POST.half, POST.half]) B.bar([x, POST.bar - 0.05, z], [x, POST.top, z], 0.11);
    B.style(K.PLAIN, '#1E2126').block(rect(b, 0, 0.8, 0.8), 0, 1.9); solid(rect(b, 0, 0.8, 0.8), 0, 1.9, false);
    for (const z of [-24.4, 24.4]) for (const e of [45.72, POST.x]) { B.style(K.PLAIN, '#E86A10').block(rect(s * (e + 0.15), z + Math.sign(z) * 0.1, 0.13, 0.13), 0, 0.45); }
    B.style(K.PLAIN, '#D8DADB');                                                              // the teams' benches
    for (let i = 0; i < 5; i++) { const r = rect(-18 + i * 9, s * 35.6, 6, 0.55); B.block(r, 0.35, 0.47, { under: true }); B.block(rect(-18 + i * 9, s * 36.05, 6, 0.1), 0.5, 0.95, { under: true }); B.block(rect(-18 + i * 9, s * 35.7, 5.4, 0.3), 0, 0.35, { top: false }); solid(r, 0, 0.47); solid(rect(-18 + i * 9, s * 36.05, 6, 0.1), 0, 0.95, false); }
    B.style(K.PLAIN, '#2C6FB4'); for (const x of [-24.5, 24.5]) B.block(rect(x, s * 36, 1.6, 1), 0, 1); for (const x of [-24.5, 24.5]) solid(rect(x, s * 36, 1.6, 1), 0, 1);
  }

  // ================================================================== rows of seats
  const people = [];                                                                        // where somebody may sit: [a, b, y, seats]
  // One row between the lines p0 -> p1 (front) and q0 -> q1 (back), feet at y: step, riser in front, seats facing the front.
  // cut: metres at each end without seats (the stairs). colours: one, or [until 0..1, colour, ...].
  function row(p0, p1, q0, q1, y, rise, colours, dim, cut = [0.6, 0.6], w) {
    const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), Lq = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]), back = [q0[0] + q1[0] - p0[0] - p1[0], q0[1] + q1[1] - p0[1] - p1[1]], t = Math.hypot(...back) / 2, o = [back[0] / t / 2, back[1] / t / 2];
    B.style(K.TREAD, '#A09E98', w ?? L / 2, dim); B.flat(p0, p1, q1, q0, y, 1, [[-L / 2, 0], [L / 2, 0], [L / 2, t], [-L / 2, t]]);
    if (rise) B.style(K.TREAD, '#8C8A84', w ?? L / 2, dim * 0.9).wall(p0, p1, y - rise, y, [-o[0], -o[1]], { dir: 1, uv: [-L / 2, 0.5, L / 2, 0.5] });
    const M = (L + Lq) / 2, a = mix(p0, q0, 0.6), b = mix(p1, q1, 0.6), n = Math.floor((M - cut[0] - cut[1]) / 0.52);
    if (n < 1) return;
    const A = mix(a, b, cut[0] / M), Z = mix(a, b, 1 - cut[1] / M), at = (p, d, h) => [p[0] + o[0] * d, y + h, p[1] + o[1] * d];
    const list = Array.isArray(colours) ? colours : [1, colours];
    for (let i = 0, u = 0; i < list.length; i += 2) {
      const v = Math.round(list[i] * n) / n; if (v <= u) continue;
      const s = mix(A, Z, u), e = mix(A, Z, v); 
      const part = (d0, h0, d1, h1, k) => { seats.style(y, list[i + 1], k, dim); seats.quad(at(s, d0, h0), at(e, d0, h0), at(e, d1, h1), at(s, d1, h1), [-o[0], 0.2, -o[1]], [[u * n, 0], [v * n, 0], [v * n, 1], [u * n, 1]]); };
      part(0, 0, 0.12, 0.86, 0); part(-0.05, 0.42, -0.27, 0.72, 1); u = v;
    }
    people.push([A, Z, y, n, -o[0], -o[1]]);
  }

  // ------------------------------------------------------------------ the lower bowl
  // The east end is black with red wedges, the corner beside it too; the rest is red.
  const wedge = (i, t) => ({ 35: [0.16 + 0.34 * (1 - t), BLACK, 0.86, RED, 1, BLACK], 0: [0.3, BLACK, 0.72 - 0.1 * (1 - t), RED, 1, BLACK], 1: [0.14, BLACK, 0.4 + 0.36 * t, RED, 1, BLACK], 2: [0.1, BLACK, 0.25 + 0.4 * t, RED, 0.55 + 0.2 * t, BLACK, 0.9, RED, 1, BLACK] })[i] || (i === 33 || i === 34 || i === 32 ? BLACK : RED);
  const lowY = (k) => LOW.y + LOW.rise * k;
  for (let i = 0; i < LOW.n; i++) {
    for (let k = lowFirst(i); k < LOW.rows; k++) {
      const a = lowPoint(i, k), b = lowPoint(i + 1, k), c = lowPoint(i + 1, k + 1), d = lowPoint(i, k + 1), y = lowY(k);
      row(a, b, d, c, y, k === lowFirst(i) ? 0 : LOW.rise, wedge(i, k / LOW.rows), 1 - 0.4 * Math.max(0, (k - 29) / 8));
      solid([a, b, c, d], k < 8 ? -1 : TUNNEL.top, y);
    }
    await rest();
  }
  // its front: a dark wall with a rail, and steps down to the grass in the four corners (aisles 4, 13, 22, 31)
  const DOWN = [4, 13, 22, 31];
  for (let i = 0; i < LOW.n; i++) if (!lowFirst(i)) {
    let a = aisles[i].f, b = aisles[(i + 1) % 36].f; const L = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    const n = e[0] * -a[1] + e[1] * a[0] > 0 ? [e[1], -e[0]] : [-e[1], e[0]];
    const board = Math.abs(a[1] + b[1]) > 82.9 ? 1.2 : 2.35;                                  // light boards along both sidelines
    B.style(K.PLAIN, '#17191D').wall(a, b, 0, board, [0, 0]); if (board < 2) { const s = -Math.sign(a[1]); B.style(K.RIBBON).wall(a, b, board, 2.35, [0, 0], { uv: [a[0] * s, 0, b[0] * s, 1] }); }
    if (DOWN.includes(i)) a = [a[0] + e[0] * 1.1, a[1] + e[1] * 1.1];
    if (DOWN.includes((i + 1) % 36)) b = [b[0] - e[0] * 1.1, b[1] - e[1] * 1.1];
    B.style(K.PLAIN, '#2A2D33').wall(a, b, LOW.y, LOW.y + 0.35, [a[0] * 9, a[1] * 9]); B.flat(a, b, [b[0] + n[0] * -0.02, b[1] + n[1] * -0.02], a, LOW.y + 0.35);
    glass.style(G.RAIL, '#8B9096', 0.7).wall(a, b, LOW.y + 0.35, LOW.y + 1.08, [1, 0], { dir: 1, uv: [0, 0, L, 0.73] });
    fence(a, b, -1, LOW.y + 1.08, 0.12);
  }
  for (const i of DOWN) {
    const p = aisles[i].f, a = lowPoint(i - 1, 0), b = lowPoint(i + 1, 0), l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], s = p[0] * e[1] - p[1] * e[0] > 0 ? -1 : 1, n = [e[1] * s, -e[0] * s];
    for (let k = 0; k < 6; k++) {
      const o = k ? 0.2 + k * 0.4 : -0.1, c = [p[0] + n[0] * o, p[1] + n[1] * o], r = rect(c[0], c[1], 2, k ? 0.4 : 1, e[0], e[1]), y = LOW.y * (6 - k) / 7;
      B.style(K.CONC, '#A6A49E').block(r, 0, y); solid(r, -1, y);
    }
    for (const t of [-1.05, 1.05]) { const q = (d) => [p[0] + e[0] * t + n[0] * d, p[1] + e[1] * t + n[1] * d]; glass.style(G.RAIL, '#8B9096', 1).quad([q(0)[0], LOW.y, q(0)[1]], [q(2.4)[0], 0.2, q(2.4)[1]], [q(2.4)[0], 1.2, q(2.4)[1]], [q(0)[0], LOW.y + 1, q(0)[1]], null, [[0, 0], [3.2, 0], [3.2, 1], [0, 1]]); fence(q(0), q(1.2), -1, LOW.y + 0.75); fence(q(1.2), q(2.4), -1, LOW.y); }
  }

  // ------------------------------------------------------------------ the two ends: suites at the grass between the tunnels, with the row-8 deck over them
  const T = TUNNEL, deck = lowY(8);
  for (const sx of [-1, 1]) {
    const m = (x, z) => [x * sx, z], IN = [0, 0];
    B.style(K.PLAIN, '#17191D').wall(m(T.x0, -23.3), m(T.x0, 23.3), 0, 2.35, IN); B.style(K.PLAIN, '#3A3E45').flat(m(T.x0, -23.3), m(T.x0, 23.3), m(T.x0 + 0.25, 23.3), m(T.x0 + 0.25, -23.3), 2.35);
    B.style(K.PLAIN, '#3A3E45').wall(m(T.x0 + 0.25, -23.3), m(T.x0 + 0.25, 23.3), 1.6, 2.35, m(80, 0));
    B.style(K.FLOOR, '#4A4B4E').flat(m(T.x0, -23.3), m(T.x0, 23.3), m(69, 23.3), m(69, -23.3), 1.6);
    B.style(K.SUITE).wall(m(68.9, -23.3), m(68.9, 23.3), 1.6, deck - 0.3, IN, { unit: 1 });
    for (const [x, y, c] of [[64, 1.6, BLACK], [65.6, 1.6, BLACK]]) for (let z = -23; z < 22; z += 11.6) row(m(x, z), m(x, z + 11), m(x + 1, z), m(x + 1, z + 11), y + 0.04, 0.04, c, 0.8, [0.3, 0.3], 99);
    B.style(K.PLAIN, '#17191D').wall(m(69, -23.3), m(69, 23.3), deck - 0.3, deck + 0.4, IN); rail(m(69.06, -23.3), m(69.06, 23.3), deck, 1.08);
    solid([m(T.x0, -23.4), m(T.x0, 23.4), m(T.x0 + 0.25, 23.4), m(T.x0 + 0.25, -23.4)], -1, 2.35); solid([m(T.x0, -23.4), m(T.x0, 23.4), m(69, 23.4), m(69, -23.4)], -1, 1.6);
    solid([m(68.9, -23.4), m(68.9, 23.4), m(69.1, 23.4), m(69.1, -23.4)], 1, deck, false);
    for (const sz of [-1, 1]) {                                                             // the tunnel
      const q = (x, z) => [x * sx, z * sz], west = sx < 0 && sz < 0, x1 = west ? T.x1 : 82, z0 = T.z0, z1 = T.z1;
      const cut = [q(T.x0, 31), q(69, 32), mix(aisles[3].f, aisles[3].b, 8 / 37).map((v, i) => v * (i ? sz : sx)), q(61, 31)];
      B.style(K.CONC, '#9A9892').flat(q(T.x0, 23.3), q(69, 23.3), q(69, 32), q(T.x0, 31), deck - 0.03); B.flat(cut[0], cut[1], cut[2], cut[3], deck - 0.03);
      solid([q(T.x0, 23.3), q(69, 23.3), q(69, 32), q(T.x0, 31)], T.top, deck); solid([...cut], -1, deck); solid([q(T.x0, z1), q(69, z1), q(69, 32), q(T.x0, 31)], -1, deck);
      B.style(K.PLAIN, '#DADCDC'); B.wall(q(T.x0, z1), q(T.x0, 31), 0, deck + 1, IN); B.wall(q(T.x0, 23.3), q(T.x0, z1), T.top, deck + 1, IN); B.wall(q(T.x0, 23.3), q(T.x0, z0), 0, T.top, IN);
      B.wall(q(T.x0 + 0.12, 23.3), q(T.x0 + 0.12, 31), deck, deck + 1, q(80, 27)); B.flat(q(T.x0, 23.3), q(T.x0, 31), q(T.x0 + 0.12, 31), q(T.x0 + 0.12, 23.3), deck + 1);
      B.wall(q(T.x0, 31), q(61, 31), 0, deck, [0, sz * -9], { dir: 1 }); B.wall(q(61, 31), cut[2], LOW.y, deck, [0, sz * 9], { dir: 1 }); B.wall(q(T.x0, 23.3), q(69, 23.3), 1.6, deck, IN); rail(q(61, 31), q(T.x0, 31), deck, 1.05);
      sign('TUNNEL', T.x0 * sx - sx * 0.04, sz * (z0 + z1) / 2, T.top + 0.2, 3.6, 0.9, -sx, 0, { bg: '#DADCDC', fg: '#1B1D20', glow: 0.1 });
      fence(q(T.x0 + 0.06, 23.3), q(T.x0 + 0.06, 31), deck - 0.5, deck + 1.05); rail(q(T.x0, 23.3), q(69, 23.3), deck, 1.05); fence(q(61, 31), cut[2], deck - 0.5, deck + 1.05); glass.style(G.RAIL, '#8B9096', 1).wall(q(61, 31), cut[2], deck, deck + 1.05, [1, 0], { dir: 1, uv: [0, 0, 7, 1.05] });
      B.style(K.FLOOR, '#77787A').flat(q(T.x0, z0), q(x1, z0), q(x1, z1), q(T.x0, z1), 0);
      B.style(K.PLAIN, '#5A5D62').flat(q(T.x0, z0), q(x1, z0), q(x1, z1), q(T.x0, z1), T.top, -1);
      B.style(K.BLOCK, '#8E9196').wall(q(T.x0, z0), q(x1, z0), 0, T.top, q(70, 27)); B.wall(q(T.x0, z1), q(west ? T.turn : x1, z1), 0, T.top, q(70, 25));
      fence(q(T.x0, z0 - 0.1), q(x1, z0 - 0.1), -1, T.top, 0.2); fence(q(T.x0, z1 + 0.1), q(west ? T.turn : x1, z1 + 0.1), -1, T.top, 0.2);
      for (let x = 66; x < x1; x += 7) B.style(K.LAMP, '#FFF1D8', 0.9).flat(q(x, 25.4), q(x + 2, 25.4), q(x + 2, 27), q(x, 27), T.top - 0.05, -1);
      if (!west) { B.style(K.METAL, '#A7ABAF').wall(q(x1, z0), q(x1, z1), 0, T.top, q(70, 26)); fence(q(x1 + 0.1, z0), q(x1 + 0.1, z1), -1, T.top, 0.2); sign('LOCKER ROOMS', sx * (x1 - 0.05), sz * 26.2, 2.9, 3.4, 0.55, -sx, 0); }
    }
  }
  await rest();

  // ------------------------------------------------------------------ 101 to 103 go on above the concourse, with two ways through
  const tx = (k) => TALL.x + TALL.tread * k;
  TALL.parts.forEach(([z0, z1, rows], i) => {
    const tall = (k) => TALL.y + TALL.rise * (k + 1) - (i ? 0 : 0.3);                          // the middle one starts at the last row in front of it, a step lower
    for (let k = 0; k < rows; k++) {
      const a = [tx(k), z0], b = [tx(k), z1], c = [tx(k + 1), z1], d = [tx(k + 1), z0], y = tall(k);
      row(a, b, d, c, y, TALL.rise, wedge([35, 0, 1][i], 1), 1, [0.2, 0.2], 99); solid([a, b, c, d], 12, y);
      for (const [z, o] of [[z0, -1], [z1, 1]]) B.style(K.PLAIN, '#D4D6D6').wall([tx(k), z], [tx(k + 1), z], TALL.y, y + 1, [0, o], { dir: 1 }), B.wall([tx(k), z - o * 0.12], [tx(k + 1), z - o * 0.12], y, y + 1, [0, -o], { dir: 1 }), B.flat([tx(k), z], [tx(k + 1), z], [tx(k + 1), z - o * 0.12], [tx(k), z - o * 0.12], y + 1);
      if (k % 2 === 0) for (const z of [z0 + 0.06, z1 - 0.06]) fence([tx(k), z], [tx(Math.min(rows, k + 2)), z], 12, tall(Math.min(rows - 1, k + 1)) + 1.15, 0.12);
    }
    const x = tx(rows), y = tall(rows - 1);
    B.style(K.PLAIN, '#2A2D33').wall([x, z0], [x, z1], TALL.y, y + 1.1, [1, 0], { dir: 1 }); B.wall([x - 0.12, z0], [x - 0.12, z1], y, y + 1.1, [-1, 0], { dir: 1 }); B.flat([x, z0], [x, z1], [x - 0.12, z1], [x - 0.12, z0], y + 1.1);
    fence([x - 0.06, z0], [x - 0.06, z1], 12, y + 1.1, 0.12);
    sign(['NTA', 'LA', 'AT'][i], x + 0.05, (z0 + z1) / 2, TALL.y + 2.2, z1 - z0 - 0.3, 5.6, 1, 0, { kind: K.SCREEN, bg: '#000', px: 96, size: 1.05 });   // one screen over three backs
  });

  // ------------------------------------------------------------------ the 200 and the 300 stand, the suites between them and the plates of their concourses
  const flatBand = (st, s0, s1, d0, d1, y, up) => { const a = ring.at(s0, d0), b = ring.at(s1, d0), c = ring.at(s1, d1), d = ring.at(s0, d1); B.style(...st).flat(a, b, c, d, y, up); return [a, b, c, d]; };
  const band = (st, s0, s1, d, y0, y1, out, o) => B.style(...st).wall(ring.at(s0, d), ring.at(s1, d), y0, y1, out > 0 ? ring.at((s0 + s1) / 2, d + 9) : ring.at((s0 + s1) / 2, d - 9), o);
  const S1 = [16.2, 17.4, 20.6], dMid = MID.rows * MID.tread, dBack = TOP.vom[1] * TOP.tread, dTop = TOP.rows * TOP.tread, UNDER = 29.7;
  for (let j = 0; j < MID.n; j++) {
    const s0 = sec(MID, j), s1 = sec(MID, j + 1), sm = (s0 + s1) / 2;
    for (let k = 0; k < MID.rows; k++) {
      const a = ring.at(s0, k * MID.tread), b = ring.at(s1, k * MID.tread), c = ring.at(s1, (k + 1) * MID.tread), d = ring.at(s0, (k + 1) * MID.tread), y = MID.y + MID.rise * k;
      row(a, b, d, c, y, k && MID.rise, k > 9 && j % 7 === 3 ? GREY : BLACK, 1 - 0.25 * k / MID.rows); solid([a, b, c, d], S1[0], y);
    }
    const f = ring.at(s0, 0), g = ring.at(s1, 0);
    band([K.RIBBON], s0, s1, 0, S1[0], S1[1], -1, { uv: [s0, 0, s1, 1] });
    flatBand([K.PLAIN, '#8E9196'], s0, s1, 0, 1.4, S1[1], 1); flatBand([K.PLAIN, '#6E7277'], s0, s1, 0, 1.4, S1[2], -1);
    band([K.SUITE], s0, s1, 1.4, S1[1], S1[2], -1, { u: s0, unit: 1 });
    band([K.PLAIN, '#4E5258'], s0, s1, 0, S1[2], MID.y + 0.4, -1); band([K.PLAIN, '#2A2D33'], s0, s1, 0.12, MID.y, MID.y + 0.4, 1); flatBand([K.PLAIN, '#6E7277'], s0, s1, 0, 0.12, MID.y + 0.4, 1);
    glass.style(G.RAIL, '#8B9096', 0.62).wall(f, g, MID.y + 0.4, MID.y + 1.08, [1, 0], { dir: 1, uv: [s0, 0, s1, 0.68] }); solidAt(ring.at, s0, s1, -0.6, 0.07, MID.y - 2, MID.y + 1.6);
    flatBand([K.CONC, '#A9A8A3', 0, 0.8], s0, s1, 0, dMid + 0.4, S1[0], -1); band([K.METAL, j % 4 === 1 ? '#640E1E' : '#3C4046'], s0, s1, dMid + 0.4, S1[0], CON[2] - 0.6, 1, { u: s0 });
    // plates
    const p2 = flatBand([K.FLOOR, '#7F7F7B'], s0, s1, dMid, EDGE, CON[2], 1); solid(p2, CON[2] - 0.6, CON[2]);
    flatBand([K.CONC, '#9C9B96', 0, 0.7], s0, s1, dMid + 0.4, EDGE, CON[2] - 0.6, -1); band([K.CONC, '#A4A29C'], s0, s1, EDGE, CON[2] - 0.6, CON[2], 1);
    B.style(K.LAMP, '#FFF3DC', 0.95);
    for (const [d, y] of [[6, S1[0]], [17, CON[2] - 0.6], [17, CON[3] - 0.6], [5, UNDER]]) { const a = ring.at(sm - 1.6, d), b = ring.at(sm + 1.6, d), c = ring.at(sm + 1.6, d + 0.35), e = ring.at(sm - 1.6, d + 0.35); B.flat(a, b, c, e, y - 0.06, -1); }
    sign(String(MID.first + j), ...ring.at(sm, dMid + 0.6), CON[2] + 2.75, 1.5, 0.6, ...back(sm), { bg: '#8E1226', px: 40 });
    if (j) { const p = ring.at(s0, dMid + 1.1); B.style(K.CONC, '#A3A19B'); pole(p[0], p[1], 0.42, CON[2], UNDER); pole(p[0], p[1], 0.5, CON[1], CON[2] - 0.6); solid(round(p[0], p[1], 0.5), CON[1] - 1, UNDER, false); }
    await rest();
  }
  function back(s) { const a = ring.at(s, 0), b = ring.at(s, 1); return [b[0] - a[0], b[1] - a[1]]; }
  function round(x, z, r, n = 10) { return Array.from({ length: n }, (_, i) => [x + r * Math.cos(i * 2 * Math.PI / n), z + r * Math.sin(i * 2 * Math.PI / n)]); }
  function pole(x, z, r, y0, y1) { B.block(round(x, z, r), y0, y1, { top: false }); }

  for (let j = 0; j < TOP.n; j++) {
    const s0 = sec(TOP, j), s1 = sec(TOP, j + 1), [v0, v1] = TOP.vom, HW = 1.15;
    for (let k = 0; k < TOP.rows; k++) {
      const cut = k >= v0 && k < v1, l = cut && isVom(j) ? HW : 0, r = cut && isVom(j + 1) ? HW : 0, d0 = k * TOP.tread, d1 = d0 + TOP.tread, y = TOP.y + TOP.rise * k;
      const on = (t, e) => mix(ring.at(s0, e), ring.at(s1, e), t / (s1 - s0)), L = s1 - s0, a = on(l, d0), b = on(L - r, d0), c = on(L - r, d1), d = on(l, d1), west = Math.abs(j - 25) < 2.5;
      row(a, b, d, c, y, k && TOP.rise, west && k > 12 && k < 22 ? BLACK : RED, 1, [l ? 0.15 : 0.6, r ? 0.15 : 0.6], cut && (l || r) ? 99 : undefined);
      solid([a, b, on(L - r, d1 + 0.05), on(l, d1 + 0.05)], k < v1 ? UNDER : y - (k > v1 ? 0.6 : 0.1), y);   // a little under the next row: no slit; room to jump behind the wall
      if (k >= v1) { B.style(K.CONC, '#7F7E7A', 0, 0.55).quad([a[0], y - 0.6, a[1]], [b[0], y - 0.6, b[1]], [c[0], y - 0.6 + TOP.rise, c[1]], [d[0], y - 0.6 + TOP.rise, d[1]], [0, -1, 0]); }
    }
    const f = ring.at(s0, 0), g = ring.at(s1, 0);
    band([K.RIBBON], s0, s1, 0, UNDER, TOP.y + 0.4, -1, { uv: [s0 + 23, 0, s1 + 23, 1] }); band([K.PLAIN, '#2A2D33'], s0, s1, 0.12, TOP.y, TOP.y + 0.4, 1); flatBand([K.PLAIN, '#6E7277'], s0, s1, 0, 0.12, TOP.y + 0.4, 1);
    glass.style(G.RAIL, '#8B9096', 0.62).wall(f, g, TOP.y + 0.4, TOP.y + 1.08, [1, 0], { dir: 1, uv: [s0, 0, s1, 0.68] }); solidAt(ring.at, s0, s1, -0.6, 0.07, UNDER, TOP.y + 1.65);
    flatBand([K.CONC, '#8C8B87', 0, 0.75], s0, s1, 0, dBack, UNDER, -1); band([K.CONC, '#8C8B87', 0, 0.7], s0, s1, dBack, UNDER, CON[3] - 0.6, 1);
    const p = flatBand([K.FLOOR, '#7F7F7B'], s0, s1, dBack, EDGE, CON[3], 1); solid(p, CON[3] - 0.6, CON[3]);
    flatBand([K.CONC, '#9C9B96', 0, 0.75], s0, s1, dBack, EDGE, CON[3] - 0.6, -1); band([K.CONC, '#A4A29C'], s0, s1, EDGE, CON[3] - 0.6, CON[3], 1);
    // the wall behind rows 4 to 9, and the parapet behind the last row
    const l = isVom(j) ? HW : 0, r = isVom(j + 1) ? HW : 0, yB = TOP.y + TOP.rise * v1;
    B.style(K.BLOCK, '#9EA1A4').wall(mix(ring.at(s0, dBack), ring.at(s1, dBack), l / (s1 - s0)), mix(ring.at(s0, dBack), ring.at(s1, dBack), 1 - r / (s1 - s0)), CON[3], yB - 0.6, ring.at((s0 + s1) / 2, dBack + 9));
    const yT = TOP.y + TOP.rise * (TOP.rows - 1); band([K.PLAIN, '#3A3E45'], s0, s1, dTop - 0.1, yT, yT + 1.15, -1); band([K.METAL, '#7E848A'], s0, s1, dTop, yT - 0.6, yT + 1.15, 1, { u: s0 }); flatBand([K.PLAIN, '#6E7277'], s0, s1, dTop - 0.1, dTop, yT + 1.15, 1);
    solidAt(ring.at, s0, s1, dTop - 0.1, dTop + 0.6, yT - 0.6, yT + 1.15);
    if (Math.abs(f[1]) > 55 && Math.abs(g[1]) > 55) { const a = ring.at(s0, dTop - 1), b = ring.at(s1, dTop - 1); B.style(K.PLAIN, '#C6CACD'); for (const w of [0.8, 1.5]) B.bar([a[0], 48.6, a[1]], [b[0], 48.6, b[1]], w, 2.3 - w); }   // silver air ducts
    if (isVom(j)) {                                                                          // the door: an open slot in rows 4 to 9
      const d0 = v0 * TOP.tread, X = (s, d) => chord(TOP, s, d);
      for (const e of [-HW, HW]) { const pf = [X(s0, d0), X(s0 + e, d0), X(s0 + e, dBack), X(s0, dBack)]; B.style(K.CONC, '#A09E98').flat(...pf, CON[3]); solid(pf, UNDER, CON[3]); }
      for (const e of [-1, 1]) for (let k = v0; k < v1; k += 2) {
        const a = X(s0 + e * HW, k * TOP.tread), b = X(s0 + e * HW, (k + 2) * TOP.tread), y = TOP.y + TOP.rise * (k + 1) + 0.8, t = ring.at(s0, (k + 1) * TOP.tread), o = [a[0] * 2 - t[0], a[1] * 2 - t[1]], m = (p) => { const q = ring.at(s0 + e * (HW + 0.12), 0), z = ring.at(s0 + e * HW, 0); return [p[0] + q[0] - z[0], p[1] + q[1] - z[1]]; };
        B.style(K.CONC, '#8F9193').wall(a, b, CON[3], y, t); B.wall(m(a), m(b), CON[3], y, o); B.flat(a, b, m(b), m(a), y); B.wall(a, m(a), y - 1.2, y, ring.at(s0, -9)); fence(a, b, UNDER, y, 0.14);
      }
      const h = [X(s0 - HW, dBack - 0.05), X(s0 + HW, dBack - 0.05)], h2 = [X(s0 - HW, dBack + 0.12), X(s0 + HW, dBack + 0.12)]; B.style(K.PLAIN, '#C9CBCB').wall(...h, yB - 0.6, yB + 1.02, ring.at(s0, 0)); B.wall(...h2, yB, yB + 1.02, ring.at(s0, 99)); B.flat(...h, h2[1], h2[0], yB + 1.02); fence(...h, yB - 0.6, yB + 1.02, 0.2);
      for (const [p, o] of [[mix(...h, 0.5), -1], [ring.at(s0, dBack), 1]]) { const n = back(s0); sign(`${TOP.first + j - 1}   ${TOP.first + j}`, p[0] + n[0] * 0.06 * o, p[1] + n[1] * 0.06 * o, yB - 0.56 - (o > 0 ? 0.02 : 0), 2.2, 0.5, n[0] * o, n[1] * o, { bg: '#8E1226', px: 40 }); }
    }
    if (j % 2) { const p = ring.at(s0 + HW + 2.2, dBack + 4.6); B.style(K.CONC, '#A3A19B'); pole(p[0], p[1], 0.38, CON[3], TOP.y + TOP.rise * 15 - 0.3); solid(round(p[0], p[1], 0.38, 8), CON[3] - 0.2, TOP.y + TOP.rise * 15, false); }
    await rest();
  }
  // their ends at the window, and the bridges between them
  for (const e of [0, 1]) {
    const s = e * ring.len, n = [0, e ? 1 : -1], at = (d) => ring.at(s, d);
    for (let k = 0; k < MID.rows; k += 2) { const y = MID.y + MID.rise * (k + 1); B.style(K.PLAIN, '#54585E').wall(at(k * MID.tread), at((k + 2) * MID.tread), S1[0], y + 1, n, { dir: 1 }); B.wall(at(k * MID.tread), at((k + 2) * MID.tread), y - 0.5, y + 1, [0, -n[1]], { dir: 1 }); fence(at(k * MID.tread), at((k + 2) * MID.tread), S1[0], y + 1.15, 0.14); }
    for (let k = 0; k < TOP.rows; k += 2) { const y = TOP.y + TOP.rise * (k + 1), lo = k < TOP.vom[1] ? UNDER : y - 1.6; B.style(K.PLAIN, '#54585E').wall(at(k * TOP.tread), at((k + 2) * TOP.tread), lo, y + 1, n, { dir: 1 }); B.wall(at(k * TOP.tread), at((k + 2) * TOP.tread), y - 0.5, y + 1, [0, -n[1]], { dir: 1 }); fence(at(k * TOP.tread), at((k + 2) * TOP.tread), lo, y + 1.15, 0.14); }
    rail(at(dMid), at(17), CON[2]); rail(at(dTop - 5), at(17), CON[3]); rail(at(dBack), at(dTop - 5), CON[3]);
  }
  for (const f of [2, 3]) {
    const y = CON[f], a = ring.at(0, 17), b = ring.at(0, EDGE), c = ring.at(ring.len, EDGE), d = ring.at(ring.len, 17);
    B.style(K.FLOOR, '#7F7F7B').flat(a, b, c, d, y); B.style(K.CONC, '#8C8B87').flat(a, b, c, d, y - 0.6, -1); solid([a, b, c, d], y - 0.6, y);
    B.style(K.PLAIN, '#C9CBCB').wall(a, d, y - 0.6, y, [-1, 0], { dir: 1 }); B.wall(b, c, y - 0.6, y, [1, 0], { dir: 1 }); rail(a, d, y);
    sign('CITY VIEW', a[0] - 0.05, 0, y - 0.53, 4, 0.46, -1, 0, { bg: '#C9CBCB', fg: '#1B1D20', glow: 0.1 });
  }

  // ================================================================== stairs
  // lane at(u, w): half steps, half moving steps going up. Returned for update(): you are carried.
  const belts = [];
  function flight(at, f) {
    const n = steps(f), y0 = CON[f.from], rise = (CON[f.to ?? f.from + 1] - y0) / n, run = (f.u1 - f.u0) / n, wm = f.w0 + (f.w1 - f.w0) * 0.6, soff = 0.5;
    for (let i = 0; i < n; i++) {
      const u = f.u0 + run * i, v = u + run, y = y0 + rise * (i + 1), q = (a, b) => [at(u, a), at(v, a), at(v, b), at(u, b)];
      B.style(K.CONC, '#A6A49E'); B.flat(...q(f.w0, wm - 0.12), y); B.wall(at(u, f.w0), at(u, wm - 0.12), y - rise, y, at(u - run * 9, f.w0));
      B.style(K.BELT, '#3A3D42', (f.w1 - wm) / 2 - 0.08); const m = (f.w1 - wm) / 2, uv = [[-m, i * 0.4], [-m, i * 0.4 + 0.4], [m, i * 0.4 + 0.4], [m, i * 0.4]];
      B.flat(...q(wm, f.w1), y, 1, uv); B.style(K.PLAIN, '#26282C').wall(at(u, wm), at(u, f.w1), y - rise, y, at(u - run * 9, f.w0));
      const e = v + run * 0.15; solid([at(u, f.w0), at(e, f.w0), at(e, f.w1), at(u, f.w1)], y - 0.7 - (i ? 0 : 1), y);
    }
    const yA = y0 + rise, yB = y0 + rise * n, P = (u, w, y) => { const p = at(u, w); return [p[0], y, p[1]]; }, segs = 8,
      piece = (i) => { const t = i / segs; return [f.u0 + (f.u1 - f.u0) * t, yA + (yB - yA) * t]; },                // straight pieces along the bent edge of the plate
      slope = (w, lo, hi, side, w2 = w, S = B, uv) => { for (let i = 0; i < segs; i++) { const [u, y] = piece(i), [v, z] = piece(i + 1); S.quad(P(u, w, y + lo), P(v, w, z + lo), P(v, w2, z + hi), P(u, w2, y + hi), side, uv?.(i)); } };
    const out = [at(0, f.w1)[0] - at(0, f.w0)[0], 0, at(0, f.w1)[1] - at(0, f.w0)[1]], neg = out.map((v) => -v);
    B.style(K.CONC, '#8C8B87', 0, 0.8); slope(f.w0, -soff - rise, -soff - rise, [0, -1, 0], f.w1);
    B.style(K.PLAIN, '#B4B8BA'); slope(f.w0, -soff - rise, 0.1, neg); slope(f.w1, -soff - rise, 0.1, out);
    B.style(K.PLAIN, '#8B9096'); slope(wm - 0.12, -0.2, 0.85, neg); slope(wm, -0.2, 0.85, out); slope(f.w1, -0.1, 0.85, neg); slope(wm - 0.12, 0.85, 0.85, [0, 1, 0], wm);
    const len = Math.hypot(f.u1 - f.u0, yB - yA) / segs; glass.style(G.RAIL, '#8B9096', 1.05);
    for (const w of [f.w0 - 0.03, f.w1 + 0.03]) slope(w, 0, 1.08, null, w, glass, (i) => [[len * i, 0], [len * i + len, 0], [len * i + len, 1.08], [len * i, 1.08]]);
    for (let i = 0; i < segs; i++) { const [u, y] = piece(i), [v, z] = piece(i + 1); for (const w of [f.w0, f.w1]) fence(at(u, w), at(v, w), y - 1.2, z + 1.1); fence(at(u, wm - 0.06), at(v, wm - 0.06), y - 1, z + 0.85, 0.12); }
    const a = at(f.u0, (wm + f.w1) / 2), b = at(f.u1, (wm + f.w1) / 2), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    belts.push({ x: a[0], z: a[1], ex: (b[0] - a[0]) / l, ez: (b[1] - a[1]) / l, l, w: (f.w1 - wm) / 2, y0, y1: yB });
  }
  for (const at of towers) {
    for (const f of FLIGHTS) flight(at, f);
    for (const L of LANDINGS) {
      const y = CON[L.floor], cut = [0, 1, 2, 3, 4].map((i) => L.u0 + (L.u1 - L.u0) * i / 4);
      // the landing follows the plate's edge, so the two meet without a gap
      for (let i = 0; i < 4; i++) { const q = [at(cut[i], 0), at(cut[i + 1], 0), at(cut[i + 1], 8.4), at(cut[i], 8.4)]; B.style(K.FLOOR, '#7F7F7B').flat(...q, y); B.style(K.CONC, '#8C8B87', 0, 0.8).flat(...q, y - 0.6, -1); solid([at(cut[i], -0.4), at(cut[i + 1], -0.4), q[2], q[3]], y - 0.6, y); }
      B.style(K.CONC, '#A4A29C'); B.wall(at(L.u0, 8.4), at(L.u1, 8.4), y - 0.6, y, at(0, 99)); rail(at(L.u0, 8.4), at(L.u1, 8.4), y);
      const far_ = L.floor === 2 ? L.u1 : L.u0, near = L.floor === 2 ? L.u0 : L.u1; rail(at(far_, 0), at(far_, 8.4), y);
      for (const u of [far_, near]) B.style(K.CONC, '#A4A29C').wall(at(u, 0), at(u, 8.4), y - 0.6, y - 0.001, at(u === far_ ? u * 99 : 0, 4));
      if (L.floor === 2) { rail(at(near, 0), at(near, 1.6), y); rail(at(near, 4.8), at(near, 5.2), y); } else rail(at(near, 0), at(near, 5.2), y);
    }
    const p = at(-13.4, 0.9), q = at(-14.4, 0.9); sign('LEVELS 200 + 300', p[0], p[1], CON[1] + 3.4, 4.6, 0.7, q[0] - p[0], q[1] - p[1], { bg: '#8E1226' });
  }
  // rails along the outer edge of the plates, open where a tower meets them
  for (const f of [2, 3]) {
    const gaps = [], L = LANDINGS.find((l) => l.floor === f), y = CON[f], T = f === 2 ? MID : TOP, w = ring.len / T.n;
    for (const at of towers.slice(0, 3)) { const s = ring.find(...at(0, -EDGE)).s; gaps.push([s + L.u0, s + L.u1]); }
    gaps.sort((a, b) => a[0] - b[0]);
    let s = 0; const run = (a, b) => { for (let x = a, n; x < b - 0.01; x = n) { n = Math.min(b, (Math.floor(x / w + 1e-6) + 1) * w); rail(chord(T, x, EDGE - 0.05), n % w < 1e-6 ? ring.at(n, EDGE - 0.05) : chord(T, n, EDGE - 0.05), y, 1.1, 1); solidAt((s, d) => chord(T, s, d), x, n - 0.001, EDGE - 0.1, EDGE + 0.6, y - 0.3, y + 1.1); } };
    for (const [a, b] of gaps) { run(s, a); s = b; } run(s, ring.len);
    const at = towers[3], z = (u) => at(u, -0.05); rail([BRIDGE.x1 - 0.05, -BRIDGE.z], z(L.u0), y); rail(z(L.u1), [BRIDGE.x1 - 0.05, BRIDGE.z], y);
  }
  await rest();

  // ================================================================== the 100 concourse
  const H = hall, Fh = H.flight, holeR = [[0, Fh.w0 - 0.06], [1, Fh.w0 - 0.06], [1, Fh.w1 + 0.06], [0, Fh.w1 + 0.06]].map(([i, w]) => H.at(H.hole[i], w));
  const Q = shell.Q, V2 = (r) => r.map((p) => new THREE.Vector2(...p));
  {
    const cwise = (r) => (THREE.ShapeUtils.area(V2(r)) > 0 ? r : [...r].reverse());
    const o = cwise(Q), h = [BOWL, holeR].map((r) => cwise(r).reverse()), pts = [...o, ...h[0], ...h[1]];
    for (const t of THREE.ShapeUtils.triangulateShape(V2(o), h.map(V2))) {
      const [a, b, c] = t.map((i) => pts[i]);
      B.style(K.FLOOR, '#8B8A85').flat(a, b, c, c, CON[1]); B.style(K.CONC, '#7C7B77', 0, 0.8).flat(a, b, c, c, CON[1] - 0.5, -1);
    }
    solid(Q, CON[1] - 0.5, CON[1], true, [BOWL, holeR]);
    holeR.forEach((a, i) => { const b = holeR[(i + 1) % 4], c = H.at(49, 12); B.style(K.CONC, '#A4A29C').wall(a, b, CON[1] - 0.5, CON[1], c); if (i !== 1) rail(a, b, CON[1]); });
  }
  // the outside wall: steel and blocks, glass towards the plaza; nobody gets through or over it
  walls.forEach((w, i) => {
    const a = Q[i], b = Q[(i + 1) % 8], city = i === 5 || i === 6;
    solid([a, b, [b[0] - w.n[0], b[1] - w.n[1]], [a[0] - w.n[0], a[1] - w.n[1]]], -3, 90, false);
    if (city) glass.style(G.PANE, '#9FB2BC').wall(a, b, CON[1] + 3.2, 25, [0, 0]), glass.style(G.PANE, '#9FB2BC').wall(a, b, CON[1], CON[1] + 3.2, [0, 0]), B.style(K.PLAIN, '#3A3E45').bar([a[0], CON[1] + 3.2, a[1]], [b[0], CON[1] + 3.2, b[1]], 0.3, 0.25);
    else { B.style(K.BLOCK, '#A9ABAA').wall(a, b, CON[1], CON[1] + 4, [0, 0]); B.style(K.METAL, '#8F959A').wall(a, b, CON[1] + 4, 21, [0, 0]); B.style(K.GLOW, '#5A5F64').wall(a, b, 21, 25, [0, 0]); }
  });
  // portals from the bowl: the dark wall under the suites, open behind every aisle but the four inner ones of the long sides
  const doors = aisles.map((a, i) => ({ i, ...ring.find(...a.b) })).filter(({ i }) => ![7, 8, 9, 10, 25, 26, 27, 28].includes(i) && !(i < 2 || i > 33)).map((d) => ({ i: d.i, s: Math.max(1.6, Math.min(ring.len - 1.6, d.s)) })).sort((a, b) => a.s - b.s);
  {
    const D = 0.35, HW = 1.5, yT = CON[1] + 2.5;
    const piece = (a, b, y0, y1) => { const n = Math.max(1, Math.ceil((b - a) / 5)); for (let k = 0; k < n; k++) { const s = a + (b - a) * k / n, e = a + (b - a) * (k + 1) / n; band([K.PLAIN, '#26282C'], s, e, D, y0, y1, -1); band([K.BLOCK, '#B4B5B3'], s, e, D + 0.25, y0, y1, 1); if (y0 < CON[1] + 1) { const r = [ring.at(s, D), ring.at(e, D), ring.at(e, D + 0.25), ring.at(s, D + 0.25)]; solid(r, CON[1] - 1, S1[0], false); } } };
    let s = 0;
    for (const d of doors) {
      const a = d.s - HW, b = d.s + HW; if (a > s) piece(s, a, CON[1], S1[0]); piece(a, b, yT, S1[0]); s = b;
      for (const e of [a, b]) B.style(K.PLAIN, '#D4D6D6').wall(ring.at(e, D), ring.at(e, D + 0.25), CON[1], yT, ring.at(d.s, D));
      flatBand([K.PLAIN, '#D4D6D6'], a, b, D, D + 0.25, yT, -1);
      const n = back(d.s), t = `${lowName((d.i + 35) % 36)}   ${lowName(d.i)}`; sign(t, ...ring.at(d.s, D - 0.05), yT + 0.1, 2.2, 0.5, -n[0], -n[1], { bg: '#8E1226', px: 40 }); sign(t, ...ring.at(d.s, D + 0.31), yT + 0.02, 2.02, 0.46, ...n, { bg: '#8E1226', px: 40 });
    }
    piece(s, ring.len, CON[1], S1[0]);
    for (const e of [0, ring.len]) { B.style(K.PLAIN, '#B4B5B3').wall(ring.at(e, D), ring.at(e, dMid + 0.4), CON[1], S1[0], [0, e ? 1 : -1], { dir: 1 }); fence(ring.at(e, D), ring.at(e, dMid + 0.4), CON[1] - 1, S1[0], 0.16); }
    // in the north-east the floor lies open to the bowl behind a rail, beside the great column
    for (const [i, j] of [[33, 34], [34, 35]]) { const a = mix(aisles[i].b, aisles[j].b, 0.06), b = mix(aisles[i].b, aisles[j].b, 0.94); rail(a, b, CON[1]); }
  }
  // the two clubs behind the middle of the long sides, closed
  for (const [x0, z0, x1, z1] of CLUBS) {
    const r = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], s = z0 > 0 ? 1 : -1, zo = s > 0 ? z1 : z0;
    for (const [a, b, y] of [[77, 86.5, S1[0]], [86.5, Math.abs(zo), CON[2] - 0.6]]) solid([[x0, s * a], [x1, s * a], [x1, s * b], [x0, s * b]], CON[1] - 1, y, false);   // the 200 stand lies over its front half
    B.style(K.WOOD, '#8A6A4A');
    const o = { dir: 1 }, front = (a, b, d, y0, y1) => B.wall([a, zo + s * d], [b, zo + s * d], CON[1] + y0, CON[1] + y1, [0, s], o);
    for (const x of [x0, x1]) B.wall([x, s * 77.5], [x, s * 86.5], CON[1], S1[0], [x, 0], o), B.wall([x, s * 86.5], [x, zo], CON[1], CON[2] - 0.6, [x, 0], o);
    front(x0, x1, 0, 3.4, CON[2] - CON[1] - 0.6); B.style(K.LAMP, '#2A1C10', 0.5); front(x0, x1, 0, 0, 3.4);         // a dim room behind dark glass
    B.style(K.LAMP, '#FFD9A0', 0.75); for (let x = x0 + 1.2; x < x1; x += 4.8) front(x, x + 2.4, 0.03, 2.75, 2.85);
    glass.style(G.PANE, '#15181C').wall([x0, zo + s * 0.12], [x1, zo + s * 0.12], CON[1], CON[1] + 3.4, [0, s], o);
    for (const x of [x0 / 2, x1 / 2]) { B.style(K.PLAIN, '#1B1D20'); front(x - 2, x + 2, 0.2, 0, 3); B.style(K.WOOD, '#A9805A'); front(x - 1.7, x - 0.04, 0.24, 0.05, 2.7); front(x + 0.04, x + 1.7, 0.24, 0.05, 2.7); B.style(K.PLAIN, '#D8B56A'); for (const h of [-0.22, 0.14]) front(x + h, x + h + 0.08, 0.28, 0.8, 1.7); }
    sign(s > 0 ? 'SOUTH CLUB' : 'NORTH CLUB', 0, zo + s * 0.06, CON[1] + 4.1, 8, 1.1, 0, s, { bg: '#6C5238', glow: 0.7 });
  }
  // piers up to the roof; the north-east one is the great column with boards on four sides
  PIERS.forEach(([x, z, h], i) => {
    const r = rect(x, z, h * 2, h * 2), low = x < 0 && z < 0 && x > -60 ? 0 : CON[1], mega = i === 1;
    B.style(K.CONC, mega ? '#33363B' : '#A9A79F').block(r, low, 53.4); solid(r, low - 1, 60, false);
    for (const [a, b] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) B.style(K.PLAIN, '#6A6F75').bar([x + a * h * 0.7, 53.4, z + b * h * 0.7], [x - a * h * 0.2, 57, z - b * h * 0.2], 0.35);
    if (mega) r.forEach((p, k) => { const q = r[(k + 1) % 4], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], o = [m[0] - x, m[1] - z], f = (v) => [v[0] + o[0] / h * 0.25, v[1] + o[1] / h * 0.25], swap = (q[0] - p[0]) * o[1] - (q[1] - p[1]) * o[0] > 0; B.style(K.COLUMN).wall(f(swap ? p : q), f(swap ? q : p), 15.7, 46.5, o, { dir: 1, uv: [0, 0, 1, 1] }); });
  });
  await rest();

  // ------------------------------------------------------------------ food, signs, banners, tables
  // A stand: middle (x, z), front looking along (nx, nz), floor y
  let nf = 0;
  const folk = [], stander = (p, to, y) => folk.push([p, p, y, 1, to[0] - p[0], to[1] - p[1]]), near = (p, r) => { const a = kit.rand() * 6.283; return [p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)]; };   // people who stand: where, looking at what
  function stand(x, z, nx, nz, y, w = 8, h = 3, name = FOOD[nf++ % FOOD.length]) {
    const l = Math.hypot(nx, nz); nx /= l; nz /= l;
    const e = [nz, -nx], at = (u, v) => [x + e[0] * u + nx * v, z + e[1] * u + nz * v], D = 1.9, n = [nx, nz], o = { dir: 1 }, W = w / 2, col = ['#7A1F2B', '#2E3A46', '#8A5A2E', '#3C4A3A'][name.charCodeAt(1) % 4];
    B.style(K.WOOD, col).wall(at(-W, -D), at(W, -D), y, y + h, [-nx, -nz], o); for (const s of [-1, 1]) B.wall(at(s * W, -D), at(s * W, D), y, y + h, [e[0] * s, e[1] * s], o);
    B.style(K.PLAIN, '#4A4E54').flat(at(-W, -D), at(W, -D), at(W, D), at(-W, D), y + h);
    B.style(K.WOOD, col).wall(at(-W, D), at(W, D), y, y + 1.05, n, o); B.style(K.PLAIN, '#C9C6BE').flat(at(-W, D + 0.12), at(W, D + 0.12), at(W, D - 0.6), at(-W, D - 0.6), y + 1.08); B.wall(at(-W, D + 0.12), at(W, D + 0.12), y + 1, y + 1.08, n, o);
    B.style(K.LAMP, '#FFE2B0', 0.42).wall(at(-W + 0.1, -D + 0.4), at(W - 0.1, -D + 0.4), y + 0.9, y + 1.7, n, o); B.style(K.LAMP, '#3A2B20', 0.7).wall(at(-W + 0.1, -D + 0.4), at(W - 0.1, -D + 0.4), y, y + 0.9, n, o);
    for (const s of [-1, 1]) B.style(K.LAMP, '#C9A679', 0.3).wall(at(s * (W - 0.1), -D + 0.4), at(s * (W - 0.1), D - 0.6), y, y + h - 0.7, [-e[0] * s, -e[1] * s], o);
    for (let i = 0; i < 3; i++) { const u = (i - 1) * w * 0.3; B.style(K.LAMP, ['#23170F', '#1D242C', '#2B1B12'][i], 0.9).wall(at(u - w * 0.14, -D + 0.46), at(u + w * 0.14, -D + 0.46), y + 1.72, y + 2.3, n, o); }
    B.style(K.LAMP, '#FFF1D8', 0.9).flat(at(-W + 0.4, -0.4), at(W - 0.4, -0.4), at(W - 0.4, 0), at(-W + 0.4, 0), y + h - 0.74, -1); B.style(K.PLAIN, '#3A3E45').flat(at(-W, -D + 0.4), at(W, -D + 0.4), at(W, D), at(-W, D), y + h - 0.7, -1);
    const p = at(0, D + 0.02); B.style(K.PLAIN, col).wall(at(-W, D), at(W, D), y + h - 0.7, y + h + 0.25, n, o); B.wall(at(-W, D - 0.1), at(W, D - 0.1), y + h - 0.7, y + h + 0.25, [-nx, -nz], o);
    sign(name, p[0] + nx * 0.03, p[1] + nz * 0.03, y + h - 0.62, 4.8, 0.78, nx, nz, { bg: col, fg: '#FFF4DE', glow: 0.8 });
    const B0 = h === 2.8 ? -D - 0.4 : -D; solid([at(-W, B0), at(W, B0), at(W, D), at(-W, D)], y - 0.5, y + h, false);   // no slit behind those against the bowl
    if (y < CON[2]) for (let i = 0, k = Math.floor(kit.rand() * 4); i < k; i++) stander(at((i - 1) * 0.8 + kit.rand() * 0.4, D + 0.7 + kit.rand()), at(0, 0), y);
  }
  const mid2 = (i) => { const a = doors.find((d) => d.i === i)?.s, b = doors.find((d) => d.i === i + 1)?.s; return a === undefined || b === undefined ? null : (a + b) / 2; };
  for (const i of [2, 3, 4, 5, 11, 12, 13, 14, 16, 17, 18, 20, 22, 23, 29, 30, 31]) {          // back to back with the bowl, between two portals
    const s = mid2(i); if (s === null) continue;
    const gap = Math.abs(doors.find((d) => d.i === i).s - doors.find((d) => d.i === i + 1).s) - 4, n = back(s); stand(...ring.at(s, 2.7), ...n, CON[1], Math.min(9, gap), 2.8);
  }
  for (const [i, u] of [[1, 30], [1, 66], [2, 34], [2, 70], [3, 30], [3, 82], [4, 34], [4, 84], [7, 34], [7, 78], [0, 14]]) { const w = walls[i]; stand(...w.at(u, 2.4), ...w.n, CON[1], 8, 3.2); }
  { const w = walls[5], [x, z] = w.at(72, 2.4); stand(x, z, ...w.n, CON[1], 12, 3.4, 'STADIUM SHOP'); }
  for (let j = 3; j < TOP.n - 1; j += 4) { const s = sec(TOP, j) + 5, n = back(s); if (towers.slice(0, 3).every((t) => Math.abs(ring.find(...t(0, -EDGE)).s - s) > 22)) { stand(...ring.at(s, 19.6), -n[0], -n[1], CON[3], 6, 2.7); stand(...ring.at(s, 19.6), -n[0], -n[1], CON[2], 6, 2.7); } }
  await rest();
  // a tall table, downstairs with people round it
  function table(t, y) {
    B.style(K.PLAIN, '#2A2D33'); pole(t[0], t[1], 0.05, y, y + 1.05); B.style(K.WOOD, '#8A6A4A').block(round(t[0], t[1], 0.42, 8), y + 1.05, y + 1.1, { under: true }); solid(round(t[0], t[1], 0.3, 6), y - 0.2, y + 1.1, false);
    if (y < CON[2]) for (let i = kit.rand() * 4; i > 1; i--) stander(near(t, 0.85), t, y);
  }
  for (const [x0, , x1, z] of CLUBS) for (const x of [x0 + 9, x1 - 9]) table([x, z + (z > 0 ? 3 : -19)], CON[1]);
  // what you meet first at Gates 2 and 4: food left and right, tables, people
  for (const g of [GATES[1], GATES[3]]) for (const s of [-1, 1]) {
    const w = walls[g.wall], n = w.n; stand(...w.at(g.u + s * 8.5, 15), -n[0], -n[1], CON[1], 7, 2.9);
    for (const [u, v] of [[4.6, 9], [9.5, 8.5]]) table(w.at(g.u + s * u, v), CON[1]);
    for (let i = 0; i < 3; i++) { const p = w.at(g.u + s * (3 + kit.rand() * 9), 4 + kit.rand() * 8); stander(p, near(p, 1), CON[1]); }
  }
  // hanging signs and cloth over the concourse
  for (let j = 2; j < MID.n; j += 3) {
    const s = sec(MID, j) + 4, p = ring.at(s, 15.5), a = ring.at(s - 1, 15.5), b = ring.at(s + 1, 15.5), e = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...e), n = back(s), y = CON[1] + 6;
    const c = [p[0] + n[0] * 2.2, p[1] + n[1] * 2.2], col = ['#8E1226', '#1F2226', '#A98B4B'][j % 3];
    for (const o of [-1, 1]) B.style(K.CLOTH, col).wall([c[0] - n[0] * 1.1 + e[0] / l * 0.02 * o, c[1] - n[1] * 1.1 + e[1] / l * 0.02 * o], [c[0] + n[0] * 1.1 + e[0] / l * 0.02 * o, c[1] + n[1] * 1.1 + e[1] / l * 0.02 * o], y, y + 5.2, [e[0] * o, e[1] * o], { dir: 1, uv: [0, 0, 1, 1] });
    const low = lowName(aisles.reduce((m, q, i) => (Math.hypot(q.b[0] - p[0], q.b[1] - p[1]) < Math.hypot(aisles[m].b[0] - p[0], aisles[m].b[1] - p[1]) ? i : m), 0));
    for (const o of [-1, 1]) sign(`SECTION ${low}`, ring.at(s, 9.2)[0] + e[0] / l * 0.05 * o, ring.at(s, 9.2)[1] + e[1] / l * 0.05 * o, S1[0] - 0.75, 3, 0.6, e[0] * o, e[1] * o, { px: 40 });
    for (const f of [1, 2, 3]) for (const d of [-2.2, 2.2]) {
      const t = ring.at(s + d + (f > 1 ? 3 : 0), f === 1 ? 19.4 : 14.8); if (CLUBS.some(([x0, z0, x1, z1]) => t[0] > x0 - 1.4 && t[0] < x1 + 1.4 && t[1] > z0 - 1.4 && t[1] < z1 + 1.4) || inside(t, holeR)) continue;
      table(t, CON[f]);
    }
  }
  for (const d of [5.2, 6.9]) for (let i = 0; i < 100; i++) { const a = ring.at(ring.len * i / 100, d), b = ring.at(ring.len * (i + 1) / 100, d); B.style(K.PLAIN, '#B9BDC0').bar([a[0], S1[0] - 0.55, a[1]], [b[0], S1[0] - 0.55, b[1]], 0.5); }   // ducts
  await rest();

  // ------------------------------------------------------------------ gates: four pairs of glass doors, the number over them
  for (const g of GATES) {
    const w = walls[g.wall], y = FL(g), P = (u, v) => w.at(g.u + u, v), n = w.n, o = { dir: 1 };
    B.style(K.PLAIN, '#2A2D33').wall(P(-5.2, 0.12), P(5.2, 0.12), y + 2.7, y + 4.4, n, o); B.flat(P(-5.2, 0), P(5.2, 0), P(5.2, 0.12), P(-5.2, 0.12), y + 2.7, -1);
    for (let i = -4; i < 4; i++) { B.style(K.GLOW, '#3A3E45', 0, 1).wall(P(i * 1.25 + 0.06, 0.06), P(i * 1.25 + 1.19, 0.06), y + 0.1, y + 2.6, n, { dir: 1, uv: [0.3, 0.3, 1.43, 2.8] }); B.style(K.PLAIN, '#B9BDC0').wall(P(i * 1.25 + 0.2, 0.1), P(i * 1.25 + 1.05, 0.1), y + 1, y + 1.08, n, o); }
    for (let i = -4; i <= 4; i++) { const p = P(i * 1.25, 0.1); B.style(K.PLAIN, '#24272B').block(rect(p[0], p[1], 0.14, 0.16, w.e[0], w.e[1]), y, y + 2.7, { top: false }); }
    const p = P(0, 0.2); sign(`GATE ${g.n}`, p[0], p[1], y + 2.95, 5, 1.2, ...n, { bg: '#8E1226', glow: 0.8 }); B.style(K.PLAIN, '#3C3F44').flat(P(-5, 0.2), P(5, 0.2), P(5, 2.6), P(-5, 2.6), y + 0.02);
  }

  // ------------------------------------------------------------------ the hall behind Gate 1 and the way to the tunnel
  {
    const C0 = H.at(H.u0, 0), C1 = H.at(H.u1, 0), C2 = H.at(H.u1, H.v1), C3 = H.at(H.u0, H.v1), xa = -T.x1, xb = -T.turn, za = onHall(xa), zb = onHall(xb), top = CON[1] - 0.5, M = H.at(30, 12);
    B.style(K.FLOOR, '#7F7E7A').flat(C0, C1, C2, C3, 0); B.style(K.FLOOR, '#77787A').flat([xa, -T.z1], [xb, -T.z1], [xb, zb], [xa, za], 0); B.style(K.PLAIN, '#5A5D62').flat([xa, -T.z1], [xb, -T.z1], [xb, zb], [xa, za], T.top, -1);
    const put = (a, b, y0, y1) => { const m = Math.max(y0, 1.2); if (!y0) B.style(K.BLOCK, '#4A4E54').wall(a, b, 0, m, M); B.style(K.BLOCK, '#A9ABAA').wall(a, b, m, y1, M); };
    put(C0, C1, 0, top); put(C1, C2, 0, top); put(C3, C0, 0, top); put([xb, zb], C2, 0, top); put(C3, [xa, za], 0, top); put([xa, za], [xb, zb], T.top, top);
    B.style(K.BLOCK, '#8E9196').wall([xa, -T.z0], [xa, za], 0, T.top, [-92, -40]); B.wall([xb, -T.z1], [xb, zb], 0, T.top, [-92, -40]);
    const f = (a, b) => fence(a, b, -1, CON[1] - 0.5, 0.3); f(C1, C2); f(C3, C0); f([xb, zb], C2); f(C3, [xa, za]); fence([xa, -T.z0], [xa, za], -1, T.top + 8, 0.3); fence([xb, -T.z1], [xb, zb], -1, T.top + 8, 0.3);
    for (let z = -32; z > za + 4; z -= 8) B.style(K.LAMP, '#FFF1D8', 0.9).flat([-92.8, z], [-91.2, z], [-91.2, z - 2], [-92.8, z - 2], T.top - 0.05, -1);
    for (let u = 8; u < 62; u += 9) for (const v of [5, 20]) { const a = H.at(u - 2, v - 0.3), b = H.at(u + 2, v - 0.3), c = H.at(u + 2, v + 0.3), d = H.at(u - 2, v + 0.3); B.style(K.LAMP, '#FFF3DC', 0.95).flat(a, b, c, d, top - 0.06, -1); }
    flight((u, w) => H.at(u, w), { from: 0, to: 1, ...Fh });
    for (const [u, v] of [[9, 11], [32, 5], [33, 20]]) { const p = H.at(u, v); B.style(K.CONC, '#A3A19B'); pole(p[0], p[1], 0.6, 0, top); solid(round(p[0], p[1], 0.6), -1, top, false); }
    const n = H.at(0, 1), z = H.at(0, 0), N = [n[0] - z[0], n[1] - z[1]], s1 = H.at(5.6, H.v1 - 0.06), s2 = H.at(31, Fh.w0 + 2.7), e = [H.at(1, 0)[0] - z[0], H.at(1, 0)[1] - z[1]];
    sign('TO THE FIELD', s1[0], s1[1], T.top + 0.4, 5, 1, -N[0], -N[1], { glow: 0.8 }); sign('UP TO THE 100 LEVEL', s2[0], s2[1], 5.4, 6, 0.8, -e[0], -e[1], { bg: '#8E1226', glow: 0.8 });
    stand(...H.at(60, 12), -e[0], -e[1], 0, 9, 3.2, 'WELCOME');
    // the first thing you see at the gate: a piece of the ring board on the wall
    B.style(K.PLAIN, '#17191D').wall(H.at(10, H.v1 - 0.05), H.at(32, H.v1 - 0.05), 2.4, 7.5, M); B.style(K.HALO).wall(H.at(10.2, H.v1 - 0.1), H.at(31.8, H.v1 - 0.1), 2.6, 7.3, M, { uv: [1, 0, 0, 1] });
  }
  await rest();

  // ================================================================== the shell: what the outside model shows, from the inside
  const { W } = shell, R0 = 79.9, kY = (p, q, y) => mix(p, q, (y - p[1]) / (q[1] - p[1]));
  const C0 = [shell.apex[0], shell.apex[2]], inw = (p) => [C0[0] - p[0], 0, C0[1] - p[2]];
  const rim25 = [];
  W.forEach((w, i) => {
    const nx = W[(i + 1) % 8], { H: hi, L, A } = w, S = shell.star, a1 = kY(A, hi, 25), a2 = kY(A, L, 25), p = kY(nx.A, L, 25), city = i === 6;
    const e = [L[0] - hi[0], L[1] - hi[1], L[2] - hi[2]], l = Math.hypot(...e), eu = e.map((v) => v / l), d = [A[0] - hi[0], A[1] - hi[1], A[2] - hi[2]], du = d[0] * eu[0] + d[1] * eu[1] + d[2] * eu[2], v = d.map((x, k) => x - eu[k] * du), vl = Math.hypot(...v), uv = (q) => { const r = [q[0] - hi[0], q[1] - hi[1], q[2] - hi[2]]; return [r[0] * eu[0] + r[1] * eu[1] + r[2] * eu[2], (r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) / vl]; };
    rim25.push([a1[0], a1[2]], [a2[0], a2[2]], [p[0], p[2]]);
    const hint = inw(A), o = [uv(hi), uv(L), uv(a2), uv(a1)];
    if (city) { glass.style(G.FILM, '#C3CCD5').quad(hi, L, a2, a1, hint, o); B.style(K.PLAIN, '#C3CCD5'); for (const [m, n] of [[hi, a1], [L, a2], [hi, L], [kY(A, hi, 31), kY(A, L, 31)]]) B.bar(m, n, 0.9); }
    else { B.style(K.METAL, '#9A9FA3').quad(hi, L, a2, a1, hint, o); B.style(K.PLAIN, '#6E747A'); for (let t = 0.12; t < 1; t += 0.16) B.bar(mix(hi, L, t), mix(a1, a2, t), 0.5, 0.9); }
    const g = (q) => [Math.hypot(q[0] - a2[0], q[2] - a2[2]), q[1]];
    B.style(K.GLOW, '#5A5F64').quad(a2, p, L, L, hint, [g(a2), g(p), g(L), g(L)]);
    const h2 = nx.H, s1 = S[i * 2 + 1], s2 = S[(i * 2 + 2) % 16], s0 = S[i * 2];
    B.style(K.METAL, '#7E848A').quad(p, kY(nx.A, h2, 25), h2, L, hint, [p, nx.A, h2, L].map((q) => [g(q)[0], q[1]])); B.style(K.METAL, '#2E3237', 1).quad(s1, s2, h2, L, hint, [g(s1), g(s2), g(h2), g(L)]);
    B.style(K.METAL, '#2E3237', 1).quad(hi, s0, s1, L, [0, -1, 0], [uv(hi), uv(s0), uv(s1), uv(L)]);
    for (let k = 0; k < 3; k++) { const a = mix(hi, L, 0.2 + k * 0.3), b = mix(s0, s1, 0.2 + k * 0.3); B.style(K.PLAIN, '#3A3F44').bar([a[0], a[1] - 0.8, a[2]], [b[0], b[1] - 0.8, b[2]], 0.6, 1.4); }
  });
  const tiles = (o, h, fn) => { const cw = (r) => (THREE.ShapeUtils.area(V2(r)) > 0 ? r : [...r].reverse()), a = cw(o), b = cw(h).reverse(), pts = [...a, ...b]; for (const t of THREE.ShapeUtils.triangulateShape(V2(a), [V2(b)])) fn(...t.map((i) => pts[i])); };
  tiles(rim25, Q, (a, b, c) => B.style(K.PLAIN, '#8B9197').flat(a, b, c, c, 25));
  const crown = shell.crown.map((p) => [p[0], p[2]]);
  tiles(shell.star.map((p) => [p[0], p[2]]), crown, (a, b, c) => B.style(K.METAL, '#25282C', 1).flat(a, b, c, c, R0, -1, [a, b, c, c]));
  // the crown: a curb, eight petals of three facets each from the rim to the middle, ribs and lattice under them
  const top = shell.apex, n24 = (i) => ((i % 24) + 24) % 24;
  for (let i = 0; i < 24; i++) {
    const a = crown[i], b = crown[n24(i + 1)], yR = 86, dark = i % 3 === 2, A = [a[0], yR, a[1]], D = [b[0], yR, b[1]];
    B.style(K.METAL, '#5A5F64').wall(a, b, R0, yR, C0);
    const ang = Math.atan2((a[1] + b[1]) / 2 - C0[1], (a[0] + b[0]) / 2 - C0[0]), U = (p) => [(p[0] - C0[0]) * -Math.sin(ang) + (p[2] - C0[1]) * Math.cos(ang), (p[0] - C0[0]) * Math.cos(ang) + (p[2] - C0[1]) * Math.sin(ang)];
    const k = 0.86, a2 = mix(top, A, k), d2 = mix(top, D, k); a2[1] += 1.4; d2[1] += 1.4;
    B.style(dark ? K.METAL : K.PETAL, dark ? '#4A4F55' : '#9DA2A6').quad(A, D, d2, a2, [0, -1, 0], [A, D, d2, a2].map(U)); B.style(K.PETAL, '#9DA2A6').quad(a2, d2, top, top, [0, -1, 0], [a2, d2, top, top].map(U));
    const low = (p, t, h) => { const q = mix(top, p, t); return [q[0], q[1] - h, q[2]]; }, main = i % 3 === 0;
    B.style(K.PLAIN, main ? '#4A4F55' : '#8A9095');
    B.bar(low(A, 0.04, 2.6), low(A, 1, 3.4), main ? 0.8 : 0.3); if (main) B.bar(low(A, 0.04, 0.4), low(A, 1, 0.4), 0.6);
    for (let m = 1; m <= 9; m++) {
      const t = m / 9.5, t2 = (m + 1) / 9.5; B.bar(low(A, t, 2.8), low(D, t, 2.8), 0.22);
      if (m < 9) { B.bar(low(A, t, 2.8), low(D, t2, 2.8), 0.17); B.bar(low(D, t, 2.8), low(A, t2, 2.8), 0.17); }
      B.bar(low(A, t, 2.8), low(A, t, 0.3), main ? 0.3 : 0.14); if (main && m < 9) B.bar(low(A, t, 2.8), low(A, t2, 0.4), 0.26);
    }
  }
  B.style(K.PLAIN, '#3A3E45').block(round(C0[0], C0[1], 2.6, 12), top[1] - 4.5, top[1] - 0.5, { under: true });
  await rest();

  // ------------------------------------------------------------------ the ring board and the trusses that carry the roof
  const oval = (t, r = 0) => [(57 + r) * Math.cos(t), (50 + r) * Math.sin(t)], N = 72, HB = [55, 72.7];
  for (let i = 0; i < N; i++) {
    const t = i * 2 * Math.PI / N, t2 = t + 2 * Math.PI / N, a = oval(t), b = oval(t2), u = (x) => 4 * x / N, p = (r, y, q = t) => { const o = oval(q, r); return [o[0], y, o[1]]; };
    B.style(K.HALO).wall(b, a, HB[0], HB[1], C0, { uv: [u(i + 1), 0, u(i), 1] });
    B.style(K.PLAIN, '#26292E').wall(oval(t, 0.9), oval(t2, 0.9), HB[0] - 0.4, HB[1] + 0.4, oval(t, 99)); for (const [y, s] of [[HB[0] - 0.4, -1], [HB[1] + 0.4, 1]]) B.flat(a, b, oval(t2, 0.9), oval(t, 0.9), y, s); B.wall(a, b, HB[0] - 0.4, HB[0], C0); B.wall(a, b, HB[1], HB[1] + 0.4, C0);
    B.style(K.PLAIN, '#3C4146');
    for (const [r, y, w] of [[1.6, 54, 0.4], [6, 54, 0.4], [3.8, 57.5, 0.3], [0.6, 74.4, 0.45], [0.6, 79, 0.45], [6, 78.6, 0.4]]) B.bar(p(r, y), p(r, y, t2), w);
    const c = i % 2 ? t2 : t, d = i % 2 ? t : t2; B.bar(p(1.6, 54, c), p(6, 54, d), 0.2); B.bar(p(1.6, 54, c), p(3.8, 57.5, d), 0.2); B.bar(p(6, 54, c), p(3.8, 57.5, d), 0.2); B.bar(p(0.6, 74.4, c), p(0.6, 79, d), 0.22); B.bar(p(0.6, 74.4, d), p(0.6, 79, d), 0.16);
    if (i % 3 === 0) { B.bar(p(6, 54), p(6, 78.6), 0.45); B.bar(p(6, 78.6), p(0.9, 72), 0.25); B.bar(p(6, 54), p(0.6, 79), 0.2); }
  }
  const oval1 = (x, z) => Math.hypot(x / 64, z / 57);
  for (const [x0, z0, x1, z1] of shell.rails) {                                                // sixteen long trusses, where the petals' rails run on the roof
    const l = Math.hypot(x1 - x0, z1 - z0), e = [(x1 - x0) / l, (z1 - z0) / l], M = 9, lo = 57.5, hi = 78.6, P = (u, y) => [x0 + e[0] * u, y, z0 + e[1] * u];
    const ok = (u) => oval1(x0 + e[0] * u, z0 + e[1] * u) > 1 && inside([x0 + e[0] * (u + 7), z0 + e[1] * (u + 7)], Q) && inside([x0 + e[0] * (u - 9), z0 + e[1] * (u - 9)], Q);
    B.style(K.PLAIN, '#33373C');
    for (let u = -18; u < l + 46; u += M) if (ok(u) && ok(u + M)) {
      B.bar(P(u, lo), P(u + M, lo), 0.65, 0.8); B.bar(P(u, hi), P(u + M, hi), 0.65, 0.8); B.bar(P(u, lo), P(u, hi), 0.35); B.bar(P(u, lo), P(u + M, hi), 0.35); B.bar(P(u, 68), P(u + M, 68), 0.2); B.bar(P(u + M, lo), P(u, hi), 0.22);
    }
  }
  // floodlights: long rows on the lower chords, looking down at the field
  for (const [x, z, w, d] of [[-42, -62, 22, 0], [0, -63, 22, 0], [42, -62, 22, 0], [-42, 62, 22, 0], [0, 63, 22, 0], [42, 62, 22, 0], [-70, -20, 0, 18], [-70, 20, 0, 18], [72, -24, 0, 16], [72, 24, 0, 16]]) {
    const n = Math.round((w || d) / 1.3), o = Math.hypot(x, z), q = [-x / o, -z / o]; B.style(K.PLAIN, '#1E2126').bar([x - w / 2, 53.3, z - d / 2], [x + w / 2, 53.3, z + d / 2], 1.6, 0.5); B.bar([x, 53.2, z], [x, 58, z], 0.3);
    B.style(K.LAMP, '#F4F8FF', 1.6);
    for (let i = 0; i < n; i++) for (const r of [0, 1, 2]) { const t = (i + 0.5) / n - 0.5, cx = x + w * t + q[0] * (0.7 + 0.5 * r), cz = z + d * t + q[1] * (0.7 + 0.5 * r), a = w ? [0.42, 0] : [0, 0.42], y = 52.9 - 0.25 * r; B.quad([cx - a[0], y, cz - a[1]], [cx + a[0], y, cz + a[1]], [cx + a[0] + q[0] * 0.35, y + 0.35, cz + a[1] + q[1] * 0.35], [cx - a[0] + q[0] * 0.35, y + 0.35, cz - a[1] + q[1] * 0.35], [q[0], -1, q[1]]); }
    const W = w * 0.62, D = d * 0.62, g = (i, j) => [x + W * i + q[0] * (1.2 + j * 2.6), 52.6 - j * 3.4, z + D * i + q[1] * (1.2 + j * 2.6)]; glass.style(G.GLARE).quad(g(-1, -1), g(1, -1), g(1, 1), g(-1, 1), null, [[-1, -1], [1, -1], [1, 1], [-1, 1]]);
  }
  await rest();

  // ================================================================== the city behind the window
  {
    const dome = (a, y) => [C0[0] + 1900 * Math.cos(a), y, C0[1] + 1900 * Math.sin(a)], n = 12;
    B.style(K.SKY); for (let i = 0; i < n; i++) { const a = -1.5 + 3 * i / n, b = a + 3 / n; for (const [y0, y1] of [[-150, 250], [250, 900], [900, 2400]]) B.quad(dome(a, y0), dome(b, y0), dome(b, y1), dome(a, y1), [-Math.cos(a), 0, -Math.sin(a)]); }
    B.style(K.LAND, '#8E897E').flat([100, -400], [300, -700], [300, 700], [100, 400], CON[1] - 0.05); B.style(K.LAND, '#6C7160').flat([300, -1800], [1880, -1800], [1880, 1800], [300, 1800], CON[1] - 0.05);
    const tint = ['#A9AEB2', '#8C949B', '#B7AB9B', '#9C8776', '#7D8E9C', '#C2BEB4'];
    // every building of the map over 18 m that the window looks at
    for (const b of ctx.world?.buildings || []) {
      const h = b.top - GROUND; if (h < 18 + CON[1] || b.hasParts) continue;
      const [x, z] = toLocal(b.cx, b.cz); if (x < 190 || x > 1800 || Math.abs(z) > x * 1.15 || (x > 900 && h < 70)) continue;
      const r = []; for (let i = 0; i < b.ring.length; i += 2) r.push(toLocal(b.ring[i], b.ring[i + 1]));
      const keep = r.length > 14 ? r.filter((_, i) => i % Math.ceil(r.length / 12) === 0) : r, hash = Math.abs(Math.round(b.cx * 7 + b.cz * 13));
      B.style(K.TOWER, /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : tint[hash % 6], hash % 97);
      keep.forEach((p, i) => { const q = keep[(i + 1) % keep.length]; B.wall(p, q, Math.max(CON[1], b.bottom - GROUND), h, [p[0] + q[0] - x * 2, p[1] + q[1] - z * 2], { dir: 1 }); });
      for (const t of THREE.ShapeUtils.triangulateShape(V2(keep), [])) B.flat(...t.map((i) => keep[i]), keep[t[2]], h);
    }
  }
  await rest();

  // ================================================================== people in the seats and on the concourse: one call
  let seated;
  {
    const box = (x, y, z, w, h, d, part) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), n = g.attributes.position.count; g.deleteAttribute('uv'); g.setAttribute('aP', new THREE.Float32BufferAttribute(new Float32Array(n).fill(part), 1)); return g; };
    const geo = ctx.utils.mergeGeometries([box(0, 0.79, 0.05, 0.4, 0.56, 0.24, 0), box(0, 1.2, 0.02, 0.2, 0.25, 0.21, 1), box(0, 1.31, 0.04, 0.23, 0.12, 0.24, 4), box(-0.1, 0.5, -0.2, 0.16, 0.15, 0.5, 2), box(0.1, 0.5, -0.2, 0.16, 0.15, 0.5, 2), box(-0.1, 0.24, -0.42, 0.13, 0.46, 0.13, 2), box(0.1, 0.24, -0.42, 0.13, 0.46, 0.13, 2), box(-0.23, 0.74, -0.12, 0.09, 0.09, 0.4, 3), box(0.23, 0.74, -0.12, 0.09, 0.09, 0.4, 3)]);
    const n = 1500 + folk.length, m = new THREE.InstancedMesh(geo, mat.crowd, n), M = new THREE.Matrix4(), c = new THREE.Color(), shirts = ['#A5132B', '#C8102E', '#1D1F23', '#E4E1DA', '#8C9096', '#31486B', '#B3A369', '#5B2333', '#3E5A47', '#D8D3C6'], taken = new Set();
    let k = 0;
    const put = (r, p, y, turn) => { M.makeRotationY(Math.atan2(-r[4], -r[5]) + (kit.rand() - 0.5) * turn).scale(new THREE.Vector3(1, y + 0.16 * kit.rand(), 1)).setPosition(p[0], r[2], p[1]); m.setMatrixAt(k, M); m.setColorAt(k++, c.set(shirts[Math.floor(kit.rand() * shirts.length)])); };
    for (const r of folk) { put(r, r[0], 1.92, 0.8); solid(round(...r[0], 0.2, 6), r[2] - 0.2, r[2] + 1.7, false); }   // standing: see CROWD_V
    for (let guard = 0; k < n && guard < 20000; guard++) {
      const r = people[Math.floor(kit.rand() * people.length)]; if (kit.rand() > (r[2] < 14 ? 1 : 0.45)) continue;     // fuller downstairs
      const s = Math.floor(kit.rand() * r[3]);
      for (let g = 0; g < 1 + Math.floor(kit.rand() * 4) && k < n && s + g < r[3]; g++) {
        const p = mix(r[0], r[1], (s + g + 0.5) / r[3]), id = `${r[2].toFixed(1)},${p[0].toFixed(1)},${p[1].toFixed(1)}`; if (taken.has(id)) continue; taken.add(id);
        put(r, p, 0.92, 0.3);
      }
    }
    m.name = 'stadium:crowd'; m.frustumCulled = false; group.add(m); seated = (on) => { m.count = on ? k : folk.length; };
  }
  B.mesh('big', mat.big); await rest(); seats.mesh('seats', mat.seat); await rest(); glass.mesh('glass', mat.glass, 1);
  boards.draw();

  // ------------------------------------------------------------------ four people who look after the field; they stay off it
  const crew = !ctx.characters ? [] : [[-1, 8], [1, -6], [-1, -30], [1, 34]].map(([s, x0], i) => {
    const look = { ...ctx.characters.randomLook(), top: 'GT tee', topColor: '#E8E3D6', hat: 'none' }, c = ctx.characters.make(look); c.object.traverse((o) => o.layers.set(5)); group.add(c.object);
    return { c, s, x0, i };
  });

  // ================================================================== the camera's ceiling: a coarse map of how far behind the stands' front a point lies
  const N0 = 160, CELL = 2, depth = new Float32Array(N0 * N0), along = new Float32Array(N0 * N0);
  for (let j = 0; j < N0; j++) for (let i = 0; i < N0; i++) { const x = (i - N0 / 2) * CELL, z = (j - N0 / 2) * CELL, f = Math.hypot(x / 94, z / 70) > 0.9 ? ring.find(x, z) : { s: 0, d: -9 }; depth[j * N0 + i] = f.d; along[j * N0 + i] = f.s; }
  const sample = (x, z) => { const i = Math.round(x / CELL + N0 / 2), j = Math.round(z / CELL + N0 / 2); return i < 0 || j < 0 || i >= N0 || j >= N0 ? -1 : j * N0 + i; };
  const hallR = [H.at(H.u0, 0), H.at(H.u1, 0), H.at(H.u1, H.v1), H.at(H.u0, H.v1)];
  function ceilingAt(x, z, feet) {
    const q = sample(x, z);
    if (q < 0 || !inside([x, z], Q)) return Infinity;
    const d = depth[q], open = x > 94 && Math.abs(z) < 34.5;
    if (feet > -50 && feet < 11.5) {                                                           // field level
      if (inside([x, z], hallR)) return inside([x, z], holeR) ? 25 : CON[1] - 0.5;
      if (Math.abs(x) > T.x0 && Math.abs(z) < 29.2 && Math.abs(z) > 23 && feet < 1) return T.top;
      if (feet < 1 && x < -T.turn + 0.2 && x > -T.x1 - 0.2 && z < -T.z0 && z > onHall(x) - 0.5) return T.top;
    }
    if (open) return x > BRIDGE.x0 - 0.2 && x < BRIDGE.x1 + 0.2 ? (feet < 24.5 ? CON[2] - 0.6 : feet < 31 ? CON[3] - 0.6 : 52) : 52;
    if (d < 0 || d > EDGE) return 52;
    if (feet < 14.5) return d < dMid + 0.4 ? S1[0] : CON[2] - 0.6;
    if (feet < MID.y + 8) return d < dBack ? UNDER : CON[3] - 0.6;
    const k = Math.floor(d / TOP.tread), y = TOP.y + TOP.rise * k;
    return k >= TOP.vom[1] && k < TOP.rows && feet < y - 1.5 ? y - 0.6 : 52;
  }

  // ================================================================== every frame
  const U = ctx.U, A = ctx.avatar, v = new THREE.Vector3();
  let wait = 0;
  function update(dt) {
    const night = U.uNight.value;                                            // floodlit at any hour
    [1.04, 1.05, 1.06].forEach((v, i) => { light.tint[i] = v - 0.24 * night; light.shade[i] = [0.6, 0.62, 0.68][i] - 0.28 * night; });   // the rest of the night is in the shaders
    if ((wait -= dt) < 0) { wait = 0.25; boards.draw(Date.now(), ctx.football?.board); }
    const match = ctx.activity?.room === 'stadium' && ctx.activity !== ctx.interiors?.visit, t = ctx.time;
    seated(!match);                                                                          // a match fills the seats with its own people, from `rows`
    for (const { c, s, x0, i } of crew) {                                                      // up and down behind the benches
      c.object.visible = !match; const w = (t * 0.02 + i * 0.27) % 1, go = w < 0.35 ? w / 0.35 : w < 0.5 ? 1 : w < 0.85 ? (0.85 - w) / 0.35 : 0, walking = w < 0.35 || (w > 0.5 && w < 0.85);
      c.object.position.set(x0 + go * 14 - 7, 0, s * 33.2); c.object.rotation.y = walking ? (w < 0.5 ? -Math.PI / 2 : Math.PI / 2) : s > 0 ? 0 : Math.PI; c.update(dt, walking ? 0.8 : 0, false);
    }
    if (A.mode === 'walk' && A.grounded !== false) {                                           // moving steps carry you up
      kit.toLocal(A.pos.x, A.pos.y, A.pos.z, v);
      for (const b of belts) {
        const x = v.x - b.x, z = v.z - b.z, u = x * b.ex + z * b.ez; if (u < -0.2 || u > b.l + 0.2 || v.y < b.y0 - 0.1 || v.y > b.y1 + 0.1 || Math.abs(x * b.ez - z * b.ex) > b.w) continue;
        if (Math.abs(v.y - b.y0 - (b.y1 - b.y0) * u / b.l) > 0.9) continue;
        kit.toWorld(v.x + b.ex * dt * 1.1, 0, v.z + b.ez * dt * 1.1, v); A.pos.x = v.x; A.pos.z = v.z; break;
      }
    }
  }
  const [fx, fz] = [FRAME.x, FRAME.z];
  return { group, colliders: ids, ceilingAt, update, crowd: true, rows: people, field: { x: fx, y: Y0, z: fz, yaw: Math.PI / 2 - FRAME.rot } };
}
