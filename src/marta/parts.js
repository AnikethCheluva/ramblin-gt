// Building parts shared by the eight MARTA stations (stations/): thin helpers over the interior kit. Station-local
// metres, y 0 = platform floor, -z = the way a southbound (westbound) train goes. No three.js and no DOM in here.
const { sin, cos, abs, hypot, round, min, max, PI } = Math;
export const END = 91.5, BED = -1.35, EDGE = 1.66;          // half platform length, track bed, platform edge from the track centre
export const DOT = { Red: '#E0343B', Gold: '#F0B323', Blue: '#1C86D1', Green: '#17A65A' };

export function makeParts(kit, atlas = { cells: new Map(), x: 0, y: 0 }) {
  const C = kit.collider;

  // ---------------------------------------------------------------- faces
  // Quad through four corners in order round the edge, turned so that it faces the point `to` (or along it: 'up', 'down').
  function quad(a, b, c, d, to, color, kind, ao = [1, 1, 1, 1], uv) {
    const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];   // the diagonals: two corners may be one point
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = hypot(...n) || 1, s = to === 'up' ? n[1] : to === 'down' ? -n[1] : n[0] * (to[0] - a[0]) + n[1] * (to[1] - a[1]) + n[2] * (to[2] - a[2]);
    n = n.map((k) => (s < 0 ? -k : k) / l);
    if (s < 0) { [b, d] = [d, b]; ao = [ao[0], ao[3], ao[2], ao[1]]; if (uv) uv = [uv[0], uv[1], uv[6], uv[7], uv[4], uv[5], uv[2], uv[3]]; }
    kit.quad(a, b, c, d, n, color, kind === 'boards' ? undefined : kind, ao, uv);
  }
  const flat = (x0, z0, x1, z1, y, up, color, kind) => quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], up ? 'up' : 'down', color, kind);
  // Upright face a -> b, seen with a on the left. open: [[from, to, y0, y1], ...] metres along it and heights. A collider
  // stands behind it unless solid is false. Kind 'boards' is concrete cast against upright planks: strips of uneven width
  // and tone (a pattern in the shader shimmers on walls this long).
  let seed = 7;
  function wall(ax, az, bx, bz, y0, y1, color, kind, { open = [], solid = true, ao = [0.78, 1] } = {}) {
    const len = hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, nx = -dz, nz = dx;
    const piece = (u0, u1, ya, yb) => {
      if (u1 - u0 < 0.01 || yb - ya < 0.01) return;
      const A = [ax + dx * u0, az + dz * u0], B = [ax + dx * u1, az + dz * u1], k = (y) => ao[0] + (ao[1] - ao[0]) * (y - y0) / (y1 - y0);
      const face = (p, q, g, kd) => kit.quad([ax + dx * p, ya, az + dz * p], [ax + dx * q, ya, az + dz * q], [ax + dx * q, yb, az + dz * q], [ax + dx * p, yb, az + dz * p], [nx, 0, nz], color, kd, [k(ya) * g, k(ya) * g, k(yb) * g, k(yb) * g]);
      if (kind !== 'boards') face(u0, u1, 1, kind);
      else for (let u = u0; u < u1;) { seed = (seed * 16807) % 2147483647; const t = seed / 2147483647, e = u1 - u < 0.75 ? u1 : u + 0.28 + 0.4 * t; face(u, e, 0.88 + 0.15 * ((t * 7) % 1)); u = e; }
      if (solid) C.box((A[0] + B[0]) / 2 - nx * 0.25, (A[1] + B[1]) / 2 - nz * 0.25, dx ? (u1 - u0) : 0.5, dx ? 0.5 : (u1 - u0), { y: ya - 0.3, h: yb - ya + 0.3, walk: false });
    };
    let u = 0;
    for (const [a, b, ya, yb] of [...open].sort((p, q) => p[0] - q[0])) { piece(u, max(a, u), y0, y1); piece(max(a, u), b, y0, ya); piece(max(a, u), b, yb, y1); u = max(u, b); }
    piece(u, len, y0, y1);
  }
  // Beam of section w x h along a -> b (3D points, the middle of its top).
  function bar(a, b, w, h, color, kind) {
    const l = hypot(b[0] - a[0], b[2] - a[2]) || 1, sx = -(b[2] - a[2]) / l * w / 2, sz = (b[0] - a[0]) / l * w / 2;
    const p = (q, s, t) => [q[0] + sx * s, q[1] - h * t, q[2] + sz * s], m = [(a[0] + b[0]) / 2, (a[1] + b[1] - h) / 2, (a[2] + b[2]) / 2];
    const away = (s, t) => [m[0] + sx * s * 50, m[1] + t * 50, m[2] + sz * s * 50];
    quad(p(a, -1, 0), p(b, -1, 0), p(b, 1, 0), p(a, 1, 0), away(0, 1), color, kind);
    quad(p(a, -1, 1), p(b, -1, 1), p(b, 1, 1), p(a, 1, 1), away(0, -1), color, kind, [0.8, 0.8, 0.8, 0.8]);
    for (const s of [-1, 1]) quad(p(a, s, 1), p(b, s, 1), p(b, s, 0), p(a, s, 0), away(s, 0), color, kind, [0.85, 0.85, 1, 1]);
  }
  // Profile [[x, y], ...] drawn from z0 to z1 (there `dy` higher), facing the point (tx, ty).
  function vault(pts, z0, z1, [tx, ty], color, kind, ao = 1, dy = 0) {
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1] + dy, z1], [a[0], a[1] + dy, z1], [tx, ty + dy / 2, (z0 + z1) / 2], color, kind, [ao, ao, ao, ao]);
    }
  }
  function pipe(x, y, r, z0, z1, color) {
    const P = arc(x, y, r, r, 0, 2 * PI, 8);
    for (let i = 0; i < 8; i++) vault([P[i], P[i + 1]], z0, z1, [x + (P[i][0] + P[i + 1][0] - 2 * x) * 50, y + (P[i][1] + P[i + 1][1] - 2 * y) * 50], color);
  }
  const arc = (cx, cy, rx, ry, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + cos(a) * rx, cy + sin(a) * ry]; });
  // What is left of a wall above an arch: from the profile up to y = top, at z, facing toward zTo.
  function spandrel(pts, z, zTo, top, color, kind) {
    for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; if (min(a[1], b[1]) < top && abs(a[0] - b[0]) > 0.01) quad([a[0], min(a[1], top), z], [b[0], min(b[1], top), z], [b[0], top, z], [a[0], top, z], [0, top, zTo], color, kind); }
  }
  // Eight-sided plate: facing down (yaw null) or standing, facing yaw.
  function disc(x, y, z, r, color, kind = 'light', yaw = null) {
    const rx = cos(yaw || 0), rz = sin(yaw || 0);
    const p = Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * PI / 4; return yaw === null ? [x + cos(a) * r, y, z + sin(a) * r] : [x + cos(a) * r * rx, y + sin(a) * r, z + cos(a) * r * rz]; });
    const to = yaw === null ? 'down' : [x + sin(yaw) * 9, y, z - cos(yaw) * 9];
    for (const [a, b, c, d] of [[0, 1, 2, 3], [0, 3, 4, 7], [4, 5, 6, 7]]) quad(p[a], p[b], p[c], p[d], to, color, kind);
  }

  // ---------------------------------------------------------------- floors
  // Rectangle less holes [[x0, z0, x1, z1], ...]: calls fn(x0, z0, x1, z1) for each piece.
  function pieces(x0, z0, x1, z1, holes, fn) {
    holes = holes.filter((h) => h[0] < x1 && h[2] > x0);
    const zs = [...new Set([z0, z1, ...holes.flatMap((h) => [h[1], h[3]])])].filter((z) => z >= z0 && z <= z1).sort((a, b) => a - b);
    for (let i = 1; i < zs.length; i++) {
      const a = zs[i - 1], b = zs[i];
      let x = x0;
      for (const h of holes.filter((q) => q[1] < b && q[3] > a).sort((p, q) => p[0] - q[0])) { if (h[0] > x) fn(x, a, h[0], b); x = max(x, h[2]); }
      if (x < x1) fn(x, a, x1, b);
    }
  }
  // The sides of a hole, seen from inside it.
  function rimWalls(a, b, c, d, y0, y1, color, kind, o) { wall(a, b, c, b, y0, y1, color, kind, o); wall(c, d, a, d, y0, y1, color, kind, o); wall(a, d, a, b, y0, y1, color, kind, o); wall(c, b, c, d, y0, y1, color, kind, o); }
  // Upper floor with holes: top at y, t thick. under: false draws no soffit (a ceiling of its own hangs there).
  function deck(x0, z0, x1, z1, y, { t = 0.5, color = '#8A8880', kind = 'tile', under = '#9A958A', underKind, rim = under || color, holes = [] } = {}) {
    pieces(x0, z0, x1, z1, holes, (a, b, c, d) => {
      flat(a, b, c, d, y, true, color, kind);
      if (under) flat(a, b, c, d, y - t, false, under, underKind);
      C.floor(a, b, c, d, y, t);
      kit.ceiling(a, b, c, d, y - t);
    });
    for (const [a, b, c, d] of holes) {
      const r = { solid: false, ao: [0.9, 1] };
      rimWalls(a, b, c, d, y - t, y, rim, undefined, r);
    }
  }
  // Platform from x0 to x1, with a warning strip along each edge in `edges` (their x). warn: its colour, pale: the stone beside it,
  // t: how thick it is for a walker (thin where people pass under it).
  function platform(x0, x1, edges, { y = 0, color, kind = 'tile', warn = '#CFCBC0', pale = '#B9B2A2', side = '#6F6A60', z = END, holes = [], t = -BED } = {}) {
    let a = x0, b = x1;
    for (const e of edges) {
      const s = e === x0 ? 1 : -1, w = 0.62, p = 0.45;
      flat(min(e, e + s * w), -z, max(e, e + s * w), z, y, true, warn);
      flat(min(e + s * w, e + s * (w + p)), -z, max(e + s * w, e + s * (w + p)), z, y, true, pale, 'stone');
      if (s > 0) { a = e + w + p; wall(e, -z, e, z, y - 0.2, y, pale, undefined, { solid: false }); wall(e + 0.25, -z, e + 0.25, z, y + BED, y - 0.2, side, undefined, { solid: false, ao: [0.4, 0.5] }); }
      else { b = e - w - p; wall(e, z, e, -z, y - 0.2, y, pale, undefined, { solid: false }); wall(e - 0.25, z, e - 0.25, -z, y + BED, y - 0.2, side, undefined, { solid: false, ao: [0.4, 0.5] }); }
      flat(min(e, e + s * 0.25), -z, max(e, e + s * 0.25), z, y - 0.2, false, side);
    }
    pieces(a, -z, b, z, holes, (...q) => flat(...q, y, true, color, kind));
    pieces(x0, -z, x1, z, holes, (...q) => C.floor(...q, y, t));
  }
  // Track beds between x0 and x1 with two running rails and a covered third rail for every track in xs.
  function tracks(x0, x1, xs, { y = 0, z = END, color = '#39352F' } = {}) {
    flat(x0, -z, x1, z, y + BED, true, color, 'stone');
    C.floor(x0, -z, x1, z, y + BED, 1);
    for (const x of xs) {
      for (let k = -z + 1; k < z; k += 1.6) flat(x - 1.25, k - 0.13, x + 1.25, k + 0.13, y + BED + 0.03, true, '#57514A');
      for (const s of [-1, 1]) kit.box(x + s * 0.75, y + BED, 0, 0.08, 0.2, 2 * z, '#8D877D', { ao: [0.5, 1], shade: false, bottom: false });
      kit.box(x + (x > (x0 + x1) / 2 ? -1 : 1) * (xs.length > 1 ? 1.3 : 0), y + BED, 0, xs.length > 1 ? 0.28 : 0.02, 0.34, 2 * z, '#8F8A7C', { ao: [0.6, 1], shade: false, bottom: false });
    }
  }
  // End wall across the platforms at z = side * END, with the openings for the tunnels.
  function endWall(side, x0, x1, xs, y1, color, kind, { y = 0, open = [], z = END } = {}) {
    const f = side > 0 ? (x) => x1 - x : (x) => x - x0, o = (a, b, ya, yb) => [min(f(a), f(b)), max(f(a), f(b)), ya, yb];
    const holes = [...xs.map((x) => o(x - 2.3, x + 2.3, y - 1.3, y + 3.7)), ...open.map((q) => o(...q))];
    if (side > 0) wall(x1, z, x0, z, y + BED, y1, color, kind, { open: holes }); else wall(x0, -z, x1, -z, y + BED, y1, color, kind, { open: holes });
    for (const x of xs) C.box(x, side * (z + 0.25), 4.7, 0.5, { y: y + BED, h: 5.1, walk: false });   // nobody slips past the edge into a tunnel
  }

  // ---------------------------------------------------------------- stairs
  // Flight of stairs: the middle of its foot at (x, y0, z), up to y1 toward heading yaw over `len` metres. cheeks: sides with a solid parapet
  // (-1 left, 1 right of somebody going up) down to `base`. Returns the foot of the landing { x, z }.
  function flight(x, z, y0, y1, yaw, { len, w = 2.2, rise = 0.175, color = '#8F8B82', riser, kind, cheeks = [], cheek = '#8D877A', cheekKind, base = y0, hp = 1.05, t = 0.22, rail = '#4A4C4E', lanes = 0 } = {}) {
    const n = round((y1 - y0) / rise), r = (y1 - y0) / n, L = len, run = L / n, fx = sin(yaw), fz = -cos(yaw), rx = cos(yaw), rz = sin(yaw);
    const P = (u, v, y) => [x + fx * u + rx * v, y, z + fz * u + rz * v], back = P(-99, 0, y0);
    for (let i = 0; i < n; i++) {
      const u = i * run, y = y0 + i * r;
      quad(P(u, -w / 2, y), P(u, w / 2, y), P(u, w / 2, y + r), P(u, -w / 2, y + r), back, riser || color, kind, [0.5, 0.5, 0.7, 0.7]);
      quad(P(u, -w / 2, y + r), P(u, w / 2, y + r), P(u + run, w / 2, y + r), P(u + run, -w / 2, y + r), 'up', color, kind, [1, 1, 0.8, 0.8]);
      const m = P(u + run / 2, 0, 0);
      C.box(m[0], m[2], w + 0.1, run, { y: y - 0.6, h: r + 0.6, yaw });
    }
    const k = (y1 - y0) / L, e = 0.4;                          // seen from below and behind: a slab e thick
    quad(P(e / k, -w / 2, y0), P(e / k, w / 2, y0), P(L, w / 2, y1 - e), P(L, -w / 2, y1 - e), 'down', color, undefined, [0.5, 0.5, 0.7, 0.7]);
    quad(P(L, -w / 2, y1 - e), P(L, w / 2, y1 - e), P(L, w / 2, y1), P(L, -w / 2, y1), P(L + 99, 0, y1), color, undefined, [0.7, 0.7, 0.7, 0.7]);
    const side = (v, hh, tt, col, kd, bs, solid, railing) => {
      const top = (u) => y0 + u * k + r * 0.5 + hh, e = 0.3;
      for (const s of [-1, 1]) { const q = v + s * tt / 2; quad(P(-e, q, bs), P(L, q, bs), P(L, q, top(L)), P(-e, q, top(0)), P(0, v + s * 9, y0), col, kd, [0.75, 0.85, 1, 1]); }
      quad(P(0, v - tt / 2, top(0)), P(L, v - tt / 2, top(L)), P(L, v + tt / 2, top(L)), P(0, v + tt / 2, top(0)), 'up', col, kd);
      quad(P(-e, v - tt / 2, top(0)), P(0, v - tt / 2, top(0)), P(0, v + tt / 2, top(0)), P(-e, v + tt / 2, top(0)), 'up', col, kd);
      quad(P(-e, v - tt / 2, bs), P(-e, v + tt / 2, bs), P(-e, v + tt / 2, top(0)), P(-e, v - tt / 2, top(0)), back, col, kd, [0.75, 0.75, 1, 1]);
      quad(P(L, v - tt / 2, bs), P(L, v + tt / 2, bs), P(L, v + tt / 2, top(L)), P(L, v - tt / 2, top(L)), P(L + 99, 0, y1), col, kd);
      if (railing) bar(P(-e, v, top(0) + 0.06), P(L, v, top(L) + 0.06), 0.09, 0.06, railing);
      if (solid) for (let i = 0, m = Math.ceil(L / 1.2); i < m; i++) { const u = L * (i + 0.5) / m, q = P(u, v, 0); C.box(q[0], q[2], tt + 0.06, L / m + (i ? 0 : 0.6), { y: min(bs, y0), h: top(L * (i + 1) / m) - min(bs, y0), yaw, walk: false }); }
    };
    for (const s of cheeks) side(s * (w / 2 + t / 2), hp, t, cheek, cheekKind, base, true, rail);
    // steel balustrades between the lanes of an escalator bank
    for (let i = 1; i < lanes; i++) side(w * (i / lanes - 0.5), 0.85, 0.3, '#A9ABAA', undefined, y0, true, '#191B1D');
    return { x: x + fx * L, z: z + fz * L, L, P };
  }
  // Bank of `lanes` escalators, placed like a flight: steel balustrades with black handrails, dark grooved steps.
  function escalator(x, z, y0, y1, yaw, { len, lanes = 1, w = 1.35 * lanes, color = '#4A4C4F', riser = '#36383A', base } = {}) {
    return flight(x, z, y0, y1, yaw, { len, w, rise: 0.2, color, riser, lanes, cheeks: [-1, 1], cheek: '#A9ABAA', hp: 0.85, t: 0.3, rail: '#191B1D', base });
  }
  // Lift doors flat against a wall, facing yaw, with their frame and call button.
  function lift(x, z, yaw, y, { w = 1.1, h = 2.1, color = '#A9ABAA' } = {}) {
    const rx = cos(yaw), rz = sin(yaw), f = (d) => [x + sin(yaw) * d, z - cos(yaw) * d];
    let [a, b] = f(0.03); kit.box(a, y, b, w + 0.3, h + 0.15, 0.06, '#4A4C4E', { yaw, shade: false });
    [a, b] = f(0.05); for (const s of [-1, 1]) kit.box(a + rx * s * w / 4, y + 0.02, b + rz * s * w / 4, w / 2 - 0.02, h, 0.06, color, { yaw, shade: false });
    kit.box(a + rx * (w / 2 + 0.4), y + 1, b + rz * (w / 2 + 0.4), 0.14, 0.24, 0.05, '#2A2D31', { yaw, shade: false });
  }
  // Low wall a -> b with both faces, ends and a top.
  function parapet(ax, az, bx, bz, y, h, t, color, kind) {
    const l = hypot(bx - ax, bz - az), nx = -(bz - az) / l * t / 2, nz = (bx - ax) / l * t / 2, o = { solid: false, ao: [0.85, 1] };
    wall(ax + nx, az + nz, bx + nx, bz + nz, y, y + h, color, kind, o); wall(bx - nx, bz - nz, ax - nx, az - nz, y, y + h, color, kind, o);
    wall(ax - nx, az - nz, ax + nx, az + nz, y, y + h, color, kind, o); wall(bx + nx, bz + nz, bx - nx, bz - nz, y, y + h, color, kind, o);
    quad([ax + nx, y + h, az + nz], [bx + nx, y + h, bz + nz], [bx - nx, y + h, bz - nz], [ax - nx, y + h, az - nz], 'up', color, kind);
    C.box((ax + bx) / 2, (az + bz) / 2, abs(bx - ax) + t, abs(bz - az) + t, { y: y - 0.3, h: h + 0.3, walk: false });
  }
  // Square pillar from y0 to y1.
  function post(x, z, w, d, y0, y1, color, kind, { solid = true, ao } = {}) {
    const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, o = { solid: false, ao };
    if (solid) kit.box(x, y0, z, w - 0.04, y1 - y0, d - 0.04, color, { solid: true, walk: false, top: false, bottom: false });   // the collider and the soft shade at its foot
    wall(b, c, a, c, y0, y1, color, kind, o); wall(a, e, b, e, y0, y1, color, kind, o); wall(a, c, a, e, y0, y1, color, kind, o); wall(b, e, b, c, y0, y1, color, kind, o);
  }
  // Parapet or steel railing round a hole; `gap` is the side left open ('z0', 'z1', 'x0', 'x1').
  function guard(x0, z0, x1, z1, y, gap, { color = '#4A4C4E', solid, kind, t = 0.18, h = 1.08 } = {}) {
    const S = { z0: [x0, z0, x1, z0], z1: [x0, z1, x1, z1], x0: [x0, z0, x0, z1], x1: [x1, z0, x1, z1] };
    for (const [k, s] of Object.entries(S)) if (![gap].flat().includes(k)) solid ? parapet(...s, y, h, t, color, kind) : kit.railing(...s, { y, color, h, post: 1.8 });
  }

  // ---------------------------------------------------------------- ceilings
  // Coffered slab: beams bw wide whose undersides are at y, panels `depth` higher, a round lamp in every `every`-th coffer.
  function coffers(x0, z0, x1, z1, y, { depth = 0.75, nx, nz, pitch = 2.6, bw = 0.34, beam = '#8F897A', panel = '#6E695C', lamp = 2, r = 0.2, kind, light = '#FFF3DC' } = {}) {
    const X = x1 - x0, Z = z1 - z0; nx = nx || max(1, round(X / pitch)); nz = nz || max(1, round(Z / pitch));
    flat(x0, z0, x1, z1, y + depth, false, panel, kind);
    kit.ceiling(x0, z0, x1, z1, y);
    for (let i = 0; i <= nx; i++) { const x = min(max(x0 + X * i / nx, x0 + bw / 2), x1 - bw / 2); rib(x - bw / 2, z0, x + bw / 2, z1); }
    for (let j = 0; j <= nz; j++) { const z = min(max(z0 + Z * j / nz, z0 + bw / 2), z1 - bw / 2); rib(x0, z - bw / 2, x1, z + bw / 2); }
    function rib(a, b, c, d) {
      flat(a, b, c, d, y, false, beam, kind);
      const o = { solid: false, ao: [0.85, 0.5] };
      if (c - a < d - b) { wall(a, b, a, d, y, y + depth, beam, kind, o); wall(c, d, c, b, y, y + depth, beam, kind, o); } else { wall(c, b, a, b, y, y + depth, beam, kind, o); wall(a, d, c, d, y, y + depth, beam, kind, o); }
    }
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if ((i + j * 3) % (lamp * 2) === 1 % (lamp * 2)) disc(x0 + X * (i + 0.5) / nx, y + depth * 0.45, z0 + Z * (j + 0.5) / nz, r, light);
  }
  // Smooth ceiling with holes; the camera stays under it.
  function soffit(x0, z0, x1, z1, y, color, kind, holes = []) {
    pieces(x0, z0, x1, z1, holes, (...q) => { flat(...q, y, false, color, kind); kit.ceiling(...q, y); });
  }
  // Long slats along z, hung under a dark void.
  function slats(x0, z0, x1, z1, y, { pitch = 0.3, w = 0.2, color = '#D8D5CC', back = '#15161A', gap = 0.12, holes = [] } = {}) {
    const n = round((x1 - x0) / pitch), p = (x1 - x0) / n;
    soffit(x0, z0, x1, z1, y + gap, back, undefined, holes);
    for (let i = 0; i < n; i++) { const x = x0 + p * (i + 0.5); pieces(x - w / 2, z0, x + w / 2, z1, holes.filter((h) => h[0] < x && h[2] > x).map((h) => [x - w, h[1], x + w, h[3]]), (...q) => flat(...q, y, false, color)); }
  }

  // ---------------------------------------------------------------- signs
  // The kit paints every sign into a new cell of its canvas. Here a text already painted is used again: `atlas` repeats the
  // kit's own packing to know where each one lies.
  function sign(text, x, y, z, yaw, w, h, { bg = '#23262B', fg = '#FFFFFF', glow = false } = {}) {
    const pw = min(1024, round(96 * w / h)), id = text + bg + fg + pw;
    let c = atlas.cells.get(id);
    if (!c) {
      if (atlas.x + pw > 1024) { atlas.x = 0; atlas.y += 96; }
      c = [atlas.x / 1024, 1 - (atlas.y + 96) / 1024, (atlas.x + pw) / 1024, 1 - atlas.y / 1024]; atlas.cells.set(id, c); atlas.x += pw;
      kit.sign(text, x, y, z, { yaw, w, h, bg, fg, glow });
      return;
    }
    const nx = sin(yaw), nz = -cos(yaw), rx = -cos(yaw) * w / 2, rz = -sin(yaw) * w / 2, p = (s, t) => [x + rx * s, y + t * h / 2, z + rz * s];
    kit.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), [nx, 0, nz], '#FFFFFF', glow ? 'glowsign' : 'sign', [1, 1, 1, 1], [c[0], c[1], c[2], c[1], c[2], c[3], c[0], c[3]]);
  }
  // Box hung from the ceiling at height `top`, the same words on both faces, round line dots to the left of them.
  function hang(text, x, y, z, yaw, w, h, top, dots = [], o = {}) {
    const bg = o.bg || '#23262B', px = cos(yaw), pz = sin(yaw), d = h * 0.75, dw = dots.length * d, full = w + dw + 0.1;
    kit.box(x, y - h / 2 - 0.04, z, full, h + 0.08, 0.14, bg, { yaw, shade: false, bottom: true, ao: [1, 1] });
    for (const s of [-1, 1]) if (top > y + h) kit.box(x + px * s * full * 0.38, y + h / 2, z + pz * s * full * 0.38, 0.035, top - y - h / 2, 0.035, '#55585C', { shade: false, top: false, ao: [1, 1] });
    for (const a of [yaw, yaw + PI]) {
      const at = (u) => [x + sin(a) * 0.08 - cos(a) * u, z - cos(a) * 0.08 - sin(a) * u];   // u metres to the reader's right
      let [tx, tz] = at(dw / 2);
      sign(text, tx, y, tz, a, w, h, { ...o, bg });
      dots.forEach((c, i) => { [tx, tz] = at(-full / 2 + 0.08 + d * (i + 0.5)); disc(tx, y, tz, h * 0.3, DOT[c], 'light', a); });
    }
  }

  // ---------------------------------------------------------------- things
  // Two lines joined up and raised from depth d0 to d1 off a wall. at(s, t, d) -> point; L and R: [[s, t], ...], same length.
  function strip(at, L, R, d0, d1, color, kind) {
    const n = L.length - 1, f = (p, d) => at(p[0], p[1], d), far = (p, q) => at(2 * p[0] - q[0], 2 * p[1] - q[1], (d0 + d1) / 2);
    for (let i = 0; i < n; i++) {
      quad(f(L[i], d1), f(R[i], d1), f(R[i + 1], d1), f(L[i + 1], d1), at(L[i][0], L[i][1], d1 + 9), color, kind);
      if (d1 - d0 < 0.03) continue;
      for (const [p, q] of [[L, R], [R, L]]) quad(f(p[i], d0), f(p[i + 1], d0), f(p[i + 1], d1), f(p[i], d1), far(p[i], q[i]), color, kind, [0.45, 0.45, 0.75, 0.75]);
    }
    if (d1 - d0 >= 0.03) for (const [i, j] of [[0, 1], [n, n - 1]]) quad(f(L[i], d0), f(R[i], d0), f(R[i], d1), f(L[i], d1), far(L[i], L[j]), color, kind, [0.45, 0.45, 0.75, 0.75]);
  }
  // Near a wall a jump can end behind it: the collider of a thing you cannot stand on puts you out on its nearest side. So a
  // bench there can be stood on (walk), which no bench within 3 m of a platform edge may be (from its top a jump clears the
  // edge wall), and a bin stands 1.05 m off the wall, with room for a person behind it.
  const bench = (x, z, { w = 2.4, color = '#8D877A', kind = 'stone', walk = false } = {}) => kit.box(x, 0, z, 0.55, 0.46, w, color, { kind, solid: true, walk });
  const bin = (x, z, color = '#B9B6AC') => { kit.cyl(x, 0, z, 0.3, 0.85, color, { sides: 10, solid: true, walk: false }); kit.cyl(x, 0.85, z, 0.22, 0.02, '#1B1C1E', { sides: 8 }); };
  // Row of fare gates across the way: n lanes, from (x, z) along heading `along`.
  function gates(x, z, n, along, y, { w = 1.05, color = '#A9ABAA' } = {}) {
    const ux = sin(along), uz = -cos(along);
    for (let i = 0; i <= n; i++) {
      const px = x + ux * (i - n / 2) * (w + 0.26), pz = z + uz * (i - n / 2) * (w + 0.26);
      kit.box(px, y, pz, 1.7, 0.98, 0.26, color, { yaw: along, solid: true, walk: false, ao: [0.7, 1] });
      kit.box(px, y + 0.98, pz, 1.2, 0.04, 0.18, '#17191C', { yaw: along, shade: false });
      for (const s of [-1, 1]) disc(px + uz * s * 0.86, y + 0.72, pz - ux * s * 0.86, 0.07, '#34D17A', 'light', along - s * PI / 2);
    }
  }
  function tickets(x, z, yaw, y, n = 3) {
    const rx = cos(yaw), rz = sin(yaw);
    for (let i = 0; i < n; i++) {
      const px = x + rx * (i - (n - 1) / 2) * 1.05, pz = z + rz * (i - (n - 1) / 2) * 1.05, f = (d) => [px + sin(yaw) * d, pz - cos(yaw) * d];
      kit.box(px, y, pz, 0.92, 1.9, 0.6, '#3B6FA8', { yaw, solid: true, walk: false });
      const [a, b] = f(0.315); kit.box(a, y + 1.15, b, 0.62, 0.42, 0.03, '#BFE4F2', { yaw, kind: 'light', shade: false }); kit.box(a, y + 0.75, b, 0.62, 0.22, 0.03, '#D9DADB', { yaw, shade: false });
    }
  }
  // The way out behind a HALL point: glass doors with the day behind them and a sign with the street.
  function door(h, to, { w = 3.2, frame = '#2A2D31' } = {}) {
    const bx = -sin(h.yaw), bz = cos(h.yaw), x = h.x + bx * 2.3, z = h.z + bz * 2.3, rx = cos(h.yaw), rz = sin(h.yaw), f = (d) => [x - bx * d, z - bz * d];
    let [a, b] = f(0.05);
    kit.box(a, h.y, b, w + 0.3, 2.65, 0.1, frame, { yaw: h.yaw, shade: false, ao: [1, 1], bottom: false });
    [a, b] = f(0.12);
    kit.window(a - rx * w / 2, b - rz * w / 2, a + rx * w / 2, b + rz * w / 2, { y: h.y + 0.06, h: 2.45, pane: w / 4, face: [-bx, -bz] });
    [a, b] = f(0.16);
    for (const s of [-0.12, 0.12]) kit.box(a + rx * s, h.y + 0.85, b + rz * s, 0.04, 0.5, 0.06, '#C9CBCC', { yaw: h.yaw, shade: false });
    [a, b] = f(0.14);
    sign('EXIT  ' + to, a, h.y + 2.95, b, h.yaw, 3.36, 0.42, { bg: '#23262B', glow: true });
  }
  // Places for arrival boards, 2.4 x 0.6 m: a dark case on rods, one board on each face.
  function board(x, y, z, net, dir, top, yaw = 0) {
    kit.box(x, y - 0.36, z, 2.5, 0.72, 0.16, '#131518', { yaw, shade: false, bottom: true, ao: [1, 1] });
    for (const s of [-0.9, 0.9]) kit.box(x + cos(yaw) * s, y + 0.36, z + sin(yaw) * s, 0.035, top - y - 0.36, 0.035, '#55585C', { shade: false, top: false, ao: [1, 1] });
    return [0, PI].map((a) => ({ x: x + sin(yaw + a) * 0.1, y, z: z - cos(yaw + a) * 0.1, yaw: yaw + a, net, dir }));
  }
  return { atlas, ceil: kit.ceiling, strip, soffit, quad, flat, wall, bar, vault, spandrel, pipe, arc, disc, pieces, rimWalls, deck, platform, tracks, endWall, flight, escalator, lift, guard, parapet, post, coffers, slats, sign, hang, bench, bin, gates, tickets, door, board };
}

// The kit seen from a frame turned by a quarter: local -z runs along the station's +x (the Blue and Green level of Five Points).
export function quarterTurn(kit, dx, dy, dz) {
  const X = (x, z) => -z + dx, Z = (x) => x + dz, pt = ([x, y, z]) => [X(x, z), y + dy, Z(x)], A = Math.PI / 2, o2 = (o = {}) => ({ ...o, y: (o.y || 0) + dy, yaw: (o.yaw || 0) + A });
  const line = (f) => (ax, az, bx, bz, o) => f(X(ax, az), Z(ax), X(bx, bz), Z(bx), o2(o));
  return {
    quad: (a, b, c, d, n, ...r) => kit.quad(pt(a), pt(b), pt(c), pt(d), [-n[2], n[1], n[0]], ...r),
    box: (x, y, z, w, h, d, c, o = {}) => kit.box(X(x, z), y + dy, Z(x), w, h, d, c, { ...o, yaw: (o.yaw || 0) + A }),
    cyl: (x, y, z, r, h, c, o) => kit.cyl(X(x, z), y + dy, Z(x), r, h, c, o),
    column: (x, z, o) => kit.column(X(x, z), Z(x), o2(o)),
    sign: (t, x, y, z, o = {}) => kit.sign(t, X(x, z), y + dy, Z(x), { ...o, yaw: (o.yaw || 0) + A }),
    wall: line(kit.wall), railing: line(kit.railing), window: line((a, b, c, d, o) => kit.window(a, b, c, d, { ...o, face: o.face && [-o.face[1], o.face[0]] })),
    ceiling: (x0, z0, x1, z1, y) => kit.ceiling(X(0, z0), Z(x0), X(0, z1), Z(x1), y + dy),
    collider: { box: (x, z, w, d, o) => kit.collider.box(X(x, z), Z(x), w, d, o2(o)), floor: (x0, z0, x1, z1, y, t) => kit.collider.floor(Math.min(X(0, z0), X(0, z1)), Z(x0), Math.max(X(0, z0), X(0, z1)), Z(x1), y + dy, t) },
  };
}
