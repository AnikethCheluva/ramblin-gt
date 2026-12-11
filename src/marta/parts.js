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
  // Round plate of n (even) sides: facing down (yaw null) or standing, facing yaw.
  function disc(x, y, z, r, color, kind = 'light', yaw = null, n = 8) {
    const rx = cos(yaw || 0), rz = sin(yaw || 0);
    const p = Array.from({ length: n }, (_, i) => { const a = (i + 0.5) * 2 * PI / n; return yaw === null ? [x + cos(a) * r, y, z + sin(a) * r] : [x + cos(a) * r * rx, y + sin(a) * r, z + cos(a) * r * rz]; });
    const to = yaw === null ? 'down' : [x + sin(yaw) * 9, y, z - cos(yaw) * 9];
    for (let i = 1; i < n - 1; i += 2) quad(p[0], p[i], p[i + 1], p[i + 2], to, color, kind);
  }

  // Points of a thing at (x, z) with heading yaw: (r to the right of the heading, height, f ahead; f0 is added).
  const frame = (x, z, yaw, f0 = 0) => { const c = cos(yaw), s = sin(yaw); return (r, y, f) => [x + c * r + s * (f + f0), y, z + s * r - c * (f + f0)]; };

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
      flat(min(e, e + s * w), -z, max(e, e + s * w), z, y, true, warn, 'domes');
      flat(min(e + s * w, e + s * (w + p)), -z, max(e + s * w, e + s * (w + p)), z, y, true, pale, 'stone');
      if (s > 0) { a = e + w + p; wall(e, -z, e, z, y - 0.2, y, pale, undefined, { solid: false }); wall(e + 0.25, -z, e + 0.25, z, y + BED, y - 0.2, side, undefined, { solid: false, ao: [0.4, 0.5] }); }
      else { b = e - w - p; wall(e, z, e, -z, y - 0.2, y, pale, undefined, { solid: false }); wall(e - 0.25, z, e - 0.25, -z, y + BED, y - 0.2, side, undefined, { solid: false, ao: [0.4, 0.5] }); }
      flat(min(e, e + s * 0.25), -z, max(e, e + s * 0.25), z, y - 0.2, false, side);
    }
    pieces(a, -z, b, z, holes, (...q) => flat(...q, y, true, color, kind));
    pieces(x0, -z, x1, z, holes, (...q) => C.floor(...q, y, t));
  }
  // Track beds between x0 and x1: the rails lie on two concrete strips in steel fasteners, no sleepers; beside each track the third
  // rail under its cover. third: its side per track (-1, 1, 0 = none); it lies between two tracks, or along the wall away from x = 0.
  function tracks(x0, x1, xs, { y = 0, z = END, color = '#39352F', third } = {}) {
    const b = y + BED, o = { ao: [0.6, 1], shade: false, bottom: false };
    flat(x0, -z, x1, z, b, true, color, 'stone');
    C.floor(x0, -z, x1, z, b, 1);
    for (const x of xs) {
      for (const s of [-1, 1]) {
        const c = x + s * 0.75;
        kit.box(c, b, 0, 0.46, 0.07, 2 * z, '#55504A', o);
        for (let k = -z + 0.5; k < z; k += 0.92) flat(c - 0.17, k - 0.09, c + 0.17, k + 0.09, b + 0.085, true, '#1D1A17');
        kit.box(c, b + 0.07, 0, 0.075, 0.14, 2 * z, '#4E4138', { ...o, top: false });
        flat(c - 0.037, -z, c + 0.037, z, b + 0.21, true, '#B5B1A8');
      }
      const s = third ?? (xs.length > 1 ? (x > (x0 + x1) / 2 ? -1 : 1) : Math.sign(x)), c = x + s * 1.3;
      if (!s) continue;
      kit.box(c, b + 0.24, 0, 0.25, 0.11, 2 * z, '#80776A', { ...o, bottom: true });
      kit.box(c, b + 0.12, 0, 0.09, 0.12, 2 * z, '#2B2622', { ...o, top: false });
      for (let k = -z + 1; k < z; k += 3) kit.box(c, b, k, 0.16, 0.13, 0.2, '#6B5B4C', { ...o, top: false });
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
  // (-1 left, 1 right of somebody going up) down to `base` (null: they hang free and follow the slope). Returns the foot of the landing { x, z }.
  function flight(x, z, y0, y1, yaw, { len, w = 2.2, rise = 0.175, color = '#8F8B82', riser, kind, cheeks = [], cheek = '#8D877A', cheekKind, base = y0, hp = 1.05, t = 0.22, rail = '#4A4C4E', lanes = 0, rails = lanes ? [] : [-1, 1], tube = '#8D908F', nose = lanes ? '#85888A' : undefined } = {}) {
    const n = round((y1 - y0) / rise), r = (y1 - y0) / n, L = len, run = L / n, fx = sin(yaw), fz = -cos(yaw), rx = cos(yaw), rz = sin(yaw);
    const P = (u, v, y) => [x + fx * u + rx * v, y, z + fz * u + rz * v], back = P(-99, 0, y0);
    for (let i = 0; i < n; i++) {
      const u = i * run, y = y0 + i * r;
      quad(P(u, -w / 2, y), P(u, w / 2, y), P(u, w / 2, y + r), P(u, -w / 2, y + r), back, riser || color, kind, [0.5, 0.5, 0.7, 0.7]);
      quad(P(u, -w / 2, y + r), P(u, w / 2, y + r), P(u + run, w / 2, y + r), P(u + run, -w / 2, y + r), 'up', color, kind, [1, 1, 0.8, 0.8]);
      if (nose) quad(P(u, -w / 2, y + r + 0.012), P(u, w / 2, y + r + 0.012), P(u + 0.035, w / 2, y + r + 0.012), P(u + 0.035, -w / 2, y + r + 0.012), 'up', nose);
      const m = P(u + run / 2, 0, 0);
      C.box(m[0], m[2], w + 0.1, run, { y: y - 0.6, h: r + 0.6, yaw });
    }
    const k = (y1 - y0) / L, e = 0.4;                          // seen from below and behind: a slab e thick
    quad(P(e / k, -w / 2, y0), P(e / k, w / 2, y0), P(L, w / 2, y1 - e), P(L, -w / 2, y1 - e), 'down', color, undefined, [0.5, 0.5, 0.7, 0.7]);
    quad(P(L, -w / 2, y1 - e), P(L, w / 2, y1 - e), P(L, w / 2, y1), P(L, -w / 2, y1), P(L + 99, 0, y1), color, undefined, [0.7, 0.7, 0.7, 0.7]);
    const side = (v, hh, tt, col, kd, bs, railing) => {        // railing: how far from its middle the handrails lie
      const top = (u) => y0 + u * k + r * 0.5 + hh, e = lanes ? 0 : 0.3, hang = bs === null, low = (u) => (hang ? max(y0, y0 + u * k - 0.4) : bs);
      for (const s of [-1, 1]) { const q = v + s * tt / 2; quad(P(-e, q, low(0)), P(L, q, low(L)), P(L, q, top(L)), P(-e, q, top(0)), P(0, v + s * 9, y0), col, kd, [0.75, 0.85, 1, 1]); }
      if (hang && abs(v) > w / 2) quad(P(0.4 / k, v - tt / 2, y0), P(L, v - tt / 2, low(L)), P(L, v + tt / 2, low(L)), P(0.4 / k, v + tt / 2, y0), 'down', col, kd, [0.6, 0.6, 0.7, 0.7]);
      quad(P(0, v - tt / 2, top(0)), P(L, v - tt / 2, top(L)), P(L, v + tt / 2, top(L)), P(0, v + tt / 2, top(0)), 'up', col, kd);
      if (!lanes) {
        quad(P(-e, v - tt / 2, top(0)), P(0, v - tt / 2, top(0)), P(0, v + tt / 2, top(0)), P(-e, v + tt / 2, top(0)), 'up', col, kd);
        quad(P(-e, v - tt / 2, low(0)), P(-e, v + tt / 2, low(0)), P(-e, v + tt / 2, top(0)), P(-e, v - tt / 2, top(0)), back, col, kd, [0.75, 0.75, 1, 1]);
        quad(P(L, v - tt / 2, low(L)), P(L, v + tt / 2, low(L)), P(L, v + tt / 2, top(L)), P(L, v - tt / 2, top(L)), P(L + 99, 0, y1), col, kd);
      }
      for (const a of railing) bar(P(-e, v + a, top(0) + 0.06), P(L, v + a, top(L) + 0.06), lanes ? 0.075 : 0.09, 0.06, rail);
      // an escalator's balustrade runs on past both ends and comes down in a half circle, the handrail round it
      if (lanes) for (const [u0, g, yy, tp] of [[0, -1, y0, top(0)], [L, 1, y1, top(L)]]) {
        newel(P, u0, g, v, yy, tp, tt, col, railing, 0.075, rail);
        const l = 0.5 + (tp - yy) / 2, c = P(u0 + g * l / 2, v, 0); C.box(c[0], c[2], tt + 0.06, l, { y: yy - 0.3, h: tp - yy + 0.3, yaw, walk: false });
      }
      for (let i = 0, m = Math.ceil(L / 1.2); i < m; i++) { const u = L * (i + 0.5) / m, q = P(u, v, 0); C.box(q[0], q[2], tt + 0.06, L / m + (i ? 0 : 0.6), { y: hang ? low(L * i / m) : min(bs, y0), h: top(L * (i + 1) / m) - (hang ? low(L * i / m) : min(bs, y0)), yaw, walk: false }); }
    };
    if (lanes && cheeks.length && base !== null) quad(P(L - 0.02, -w / 2 - t, base), P(L - 0.02, w / 2 + t, base), P(L - 0.02, w / 2 + t, y1 - 0.02), P(L - 0.02, -w / 2 - t, y1 - 0.02), P(L + 99, 0, y0), cheek, undefined, [0.6, 0.6, 0.9, 0.9]);   // closed below its upper end
    for (const s of cheeks) side(s * (w / 2 + t / 2), hp, t, cheek, cheekKind, base, [lanes ? -s * 0.07 : 0]);
    for (let i = 1; i < lanes; i++) side(w * (i / lanes - 0.5), 0.85, 0.3, '#A9ABAA', undefined, null, [-0.09, 0.09]);   // between the lanes of a bank
    if (lanes) for (const [a, b, h] of [[-1.1, 0, y0], [L, L + 1.1, y1]]) quad(P(a, -w / 2, h + 0.012), P(a, w / 2, h + 0.012), P(b, w / 2, h + 0.012), P(b, -w / 2, h + 0.012), 'up', '#7E8183');   // comb plates
    for (const s of rails) {                                 // steel handrails on the side walls, level for a foot at each end
      const v = s * (w / 2 - 0.07), h = 0.9 + r / 2, pts = [P(-0.3, v, y0 + h), P(0, v, y0 + h), P(L, v, y1 + h), P(L + 0.3, v, y1 + h)];
      for (let i = 1; i < 4; i++) bar(pts[i - 1], pts[i], 0.045, 0.045, tube);
    }
    return { x: x + fx * L, z: z + fz * L, L, P };
  }
  // The round end of an escalator's balustrade, from u on toward g (P: the flight's points): steel t thick over a black foot, and the
  // handrails (how far from its middle v, their width) in one smooth loop from the top down to the floor.
  function newel(P, u, g, v, y, top, t, color, rails, rw, rail = '#191B1D') {
    const R = (top - y) / 2, m = [u + g * 0.5, y + R], N = 6, A = Array.from({ length: N + 1 }, (_, i) => { const a = PI * (0.5 - i / N); return [m[0] + g * cos(a) * R, m[1] + sin(a) * R]; }), one = [1, 1, 1, 1];
    const pt = ([a, h], w) => P(a, w, h), side = (w, s, c, ...q) => quad(...q.map((k) => pt(k, w)), P(u, v + s * 99, y), c, undefined, one);
    const out = (a, b) => pt(m, v).map((c, j) => c + (P((a[0] + b[0]) / 2, v, (a[1] + b[1]) / 2)[j] - c) * 99);
    for (const s of [-1, 1]) {
      const w = v + s * t / 2; side(w, s, color, [u, y], [u, top], A[0], A[N]);
      for (let i = 0; i < N / 2; i++) side(w, s, color, A[i], A[i + 1], A[N - i - 1], A[N - i]);
      side(w + s * 0.01, s, '#26282B', [u, y], [m[0] + g * R * 0.55, y], [m[0] + g * R * 0.75, y + 0.16], [u, y + 0.16]);
    }
    const B = [[u, top], ...A], o = (q, i) => (i ? [m[0] + (q[0] - m[0]) * (1 + 0.06 / R), m[1] + (q[1] - m[1]) * (1 + 0.06 / R)] : [u, top + 0.06]);
    for (let i = 1; i < B.length; i++) {
      const a = B[i - 1], b = B[i], c = o(a, i - 1), d = o(b, i), to = i > 1 ? out(a, b) : 'up', band = (w, x, p, q, k) => quad(pt(p, w), pt(q, w), pt(q, x), pt(p, x), to, k, undefined, one);
      band(v - t / 2, v + t / 2, a, b, color);
      for (const e of rails) { band(v + e - rw / 2, v + e + rw / 2, c, d, rail); for (const s of [-1, 1]) side(v + e + s * rw / 2, s, rail, a, b, d, c); }
    }
  }
  // Bank of `lanes` escalators, placed like a flight: steel balustrades (cheek: their colour) with black handrails, dark grooved steps.
  function escalator(x, z, y0, y1, yaw, { len, lanes = 1, w = 1.35 * lanes, color = '#4A4C4F', riser = '#36383A', base, cheek = '#A9ABAA' } = {}) {
    return flight(x, z, y0, y1, yaw, { len, w, rise: 0.2, color, riser, lanes, cheeks: [-1, 1], cheek, hp: 0.85, t: 0.3, rail: '#191B1D', base });
  }
  // Lift flat against a wall, facing yaw: steel frame, one door with a slit of a window, call button, the sign above.
  function lift(x, z, yaw, y, { w = 1.1, h = 2.1, color = '#A9ABAA', label = 'Elevator' } = {}) {
    const at = frame(x, z, yaw), box = (r, v, f, l, hh, d, c, k) => { const [a, , b] = at(r, 0, f); kit.box(a, y + v, b, l, hh, d, c, { yaw, shade: false, kind: k }); };
    box(0, 0, 0.03, w + 0.3, h + 0.15, 0.06, '#C2C4C2');
    box(0, 0.01, 0.045, w + 0.02, h + 0.01, 0.06, '#2A2D31');
    box(0, 0.02, 0.055, w - 0.04, h - 0.02, 0.06, color);
    box(-w / 2 + 0.2, 0.95, 0.06, 0.08, 0.6, 0.06, '#1B1D20');
    box(w / 2 + 0.36, 0.95, 0.02, 0.14, 0.3, 0.04, '#C2C4C2'); box(w / 2 + 0.36, 1.1, 0.03, 0.05, 0.05, 0.04, '#FFB35A', 'light');
    if (label) { box(0, h + 0.25, 0.05, 1.5, 0.3, 0.1, '#23262B'); const [a, , b] = at(0, 0, 0.115); sign(label, a, y + h + 0.4, b, yaw, 1.4, 0.28, { small: true }); }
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
    const o = [x0 - 0.012, z0 - 0.012, x1 + 0.012, z1 + 0.012];            // its back, closed all round, just behind the walls
    soffit(...o, y + gap, back, undefined, holes); rimWalls(...o, y, y + gap, back, undefined, { solid: false });
    for (let i = 0; i < n; i++) { const x = x0 + p * (i + 0.5); pieces(x - w / 2, z0, x + w / 2, z1, holes.filter((h) => h[0] < x && h[2] > x).map((h) => [x - w, h[1], x + w, h[3]]), (...q) => flat(...q, y, false, color)); }
  }

  // ---------------------------------------------------------------- signs
  // The kit paints every sign into a new cell of its canvas. Here a text already painted is used again: `atlas` repeats the
  // kit's own packing to know where each one lies.
  // deep: a box that stands this far off the wall at (x, z). small: for a narrow strip, painted at half size (or at the share you give) with the empty margin cut off; serif: the older lettering.
  function sign(text, x, y, z, yaw, w, h, { bg = '#23262B', fg = '#FFFFFF', glow = false, small = false, serif = false, deep = 0 } = {}) {
    if (deep) { const [a, , b] = frame(x, z, yaw)(0, 0, deep / 2); kit.box(a, y - h / 2 - 0.02, b, w + 0.04, h + 0.04, deep, bg, { yaw, shade: false, bottom: true, ao: [1, 1] }); [x, , z] = frame(x, z, yaw)(0, 0, deep + 0.012); }
    const q = small === true ? 0.5 : small || 1, pw = min(1024, round(96 * q * w / h)), px = Math.floor(min(66 * q, 1.65 * pw / text.length));
    const font = small || serif ? `600 ${px}px ${serif ? 'Georgia, serif' : 'system-ui, sans-serif'}` : undefined, id = text + bg + fg + pw + font;
    const nx = sin(yaw), nz = -cos(yaw), rx = -cos(yaw) * w / 2, rz = -sin(yaw) * w / 2, p = (s, t) => [x + rx * s, y + t * h / 2, z + rz * s];
    let c = atlas.cells.get(id);
    if (!c) {
      if (atlas.x + pw > 1024) { atlas.x = 0; atlas.y += 96; }
      const m = atlas.y + 48, e = 48 * q;
      c = [atlas.x / 1024, 1 - (m + e) / 1024, (atlas.x + pw) / 1024, 1 - (m - e) / 1024];
      if (atlas.y + 96 <= 1024) atlas.cells.set(id, c);      // else the canvas is full and the kit says so
      atlas.x += pw;
      if (!small) return kit.sign(text, x, y, z, { yaw, w, h, bg, fg, glow, font });
      kit.sign(text, x - nx * 0.02, y, z - nz * 0.02, { yaw, w: pw / 96e3, h: 1e-3, bg, fg, font });   // only to have it painted: a speck behind the sign
      if (!atlas.cells.has(id)) return;
    }
    kit.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), [nx, 0, nz], '#FFFFFF', glow ? 'glowsign' : 'sign', [1, 1, 1, 1], [c[0], c[1], c[2], c[1], c[2], c[3], c[0], c[3]]);
  }
  // Box hung from the ceiling at height `top`, the same words on both faces, round line dots to the left of them. A text that
  // begins with EXIT gets the lit white plate with red letters. o.sub: the words on the white strip below (MARTA names the last
  // stops there); o.serif: the older lettering, on the strip if there is one ('all': on both); o.cap: colour of the ends (pale on the coloured signs).
  function hang(text, x, y, z, yaw, w, h, top, dots = [], o = {}) {
    const { sub, serif, cap = o.bg && '#D6D3C8', ...s } = o, bg = o.bg || '#23262B', main = { ...s, bg, serif: serif === 'all' || (!!serif && !sub) }, d = h * 0.75, dw = dots.length * d, full = w + dw + 0.1, at = frame(x, z, yaw), rest = /^EXIT\s+(.+)/.exec(text)?.[1];
    const box = (r, v, l, hh, t, c) => { const [a, , b] = at(r, 0, 0); kit.box(a, v, b, l, hh, t, c, { yaw, shade: false, bottom: true, ao: [1, 1] }); };
    box(0, y - h / 2 - 0.04, full, h + 0.08, 0.14, bg);
    if (cap) for (const e of [-1, 1]) box(e * (full / 2 + 0.02), y - h / 2 - 0.05, 0.04, h + 0.1, 0.17, cap);
    if (top > y + h) for (const e of [-0.38, 0.38]) { const [a, , b] = at(e * full, 0, 0); kit.box(a, y + h / 2, b, 0.045, top - y - h / 2, 0.045, '#7E8184', { shade: false, top: false, ao: [1, 1] }); }
    const sh = h * 0.52, sy = y - h / 2 - 0.05 - sh / 2;
    if (sub) box(0, sy - sh / 2, full, sh, 0.12, '#E9E6DC');
    for (const a of [yaw, yaw + PI]) {
      const to = frame(x, z, a), put = (words, u, v, ww, hh, g, k) => { const [tx, , tz] = to(-u, 0, g); sign(words, tx, v, tz, a, ww, hh, k); };   // u metres to the reader's right
      const e = rest ? h * 1.5 : 0;
      if (rest) { put('EXIT', -w / 2 + h * 0.75, y, h * 1.2, h * 0.76, 0.092, { bg: '#F7F2EC', fg: '#D3203F', glow: true }); put(rest, e / 2, y, w - e, h, 0.08, main); }
      else put(text, dw / 2, y, w, h, 0.08, main);
      if (sub) put(sub, 0, sy, full - 0.06, sh - 0.02, 0.07, { bg: '#E9E6DC', fg: '#1B1D20', small: true, serif: !!serif });
      dots.forEach((c, i) => { const [tx, , tz] = to(full / 2 - 0.08 - d * (i + 0.5), 0, 0.085); disc(tx, y, tz, h * 0.3, DOT[c], 'light', a, 14); });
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
  // MARTA's benches are plain blocks with steel hoops across the seat (hoops: how many). yaw 0: its length runs along z.
  function bench(x, z, { w = 2.4, color = '#8D877A', kind = 'stone', walk = false, yaw = 0, y = 0, hoops = round(w / 1.2) } = {}) {
    kit.box(x, y, z, 0.43, 0.34, w - 0.14, '#4B4842', { yaw, top: false, bottom: false });
    kit.box(x, y + 0.34, z, 0.55, 0.12, w, color, { yaw, kind, shade: false, bottom: false, ao: [0.85, 1] });
    C.box(x, z, 0.55, w, { y, h: 0.46, yaw, walk });
    const at = frame(x, z, yaw);
    for (let i = 0; i < hoops; i++) {
      const f = w * ((i + 0.5) / hoops - 0.5), tube = (r, v, l, h) => { const [a, , b] = at(r, 0, f); kit.box(a, y + v, b, l, h, 0.035, '#B4B7B6', { yaw, shade: false, bottom: false, top: h < 0.1, ao: [0.9, 1] }); };
      for (const s of [-0.19, 0.19]) tube(s, 0.46, 0.035, 0.2);
      tube(0, 0.66, 0.415, 0.035);
    }
  }
  // Litter bin: a drum with a wide rim. { y } for an upper floor, { r } its size.
  function bin(x, z, color = '#8E918F', { y = 0, r = 0.3 } = {}) {
    kit.cyl(x, y, z, r, 0.8, color, { sides: 12, solid: true, walk: false });
    kit.cyl(x, y + 0.8, z, r + 0.035, 0.05, '#C4C6C3', { sides: 12 });
    kit.cyl(x, y + 0.845, z, r - 0.07, 0.015, '#141517', { sides: 12 });
  }
  // Row of fare gates across the way: n lanes, from (x, z) along heading `along`. The gates of 2026: steel cabinets with a reader and
  // a green arrow for the lane on your left, glass leaves drawn back into them. wide: width of the last lane. Returns half its length.
  function gates(x, z, n, along, y, { w = 1.05, color = '#969894', wide = w } = {}) {
    const T = 0.13, L = 0.85, half = (n * (w + 2 * T) + wide - w) / 2;
    for (let i = 0; i <= n; i++) {
      const f0 = i * (w + 2 * T) + (i === n ? wide - w : 0) - half, at = frame(x, z, along, f0), far = (r, f) => at(r * 99, y + 0.5, f * 99), [px, , pz] = at(0, y, 0);
      kit.box(px, y, pz, 2 * L, 0.84, 2 * T, color, { yaw: along, top: false, bottom: false, ao: [0.6, 0.95] });
      C.box(px, pz, 2 * L, 2 * T, { y, h: 1.9, yaw: along, walk: false });
      quad(at(-0.42, y + 1.02, -T), at(0.42, y + 1.02, -T), at(0.42, y + 1.02, T), at(-0.42, y + 1.02, T), 'up', color);
      for (const s of [-1, 1]) {
        quad(at(-L, y + 0.84, s * T), at(L, y + 0.84, s * T), at(0.42, y + 1.02, s * T), at(-0.42, y + 1.02, s * T), far(0, s), color);
        quad(at(-0.02, y + 0.05, s * (T + 0.012)), at(0.02, y + 0.05, s * (T + 0.012)), at(0.02, y + 1, s * (T + 0.012)), at(-0.02, y + 1, s * (T + 0.012)), far(0, s), '#17191C');
        quad(at(s * L, y + 0.84, -T), at(s * L, y + 0.84, T), at(s * 0.42, y + 1.02, T), at(s * 0.42, y + 1.02, -T), 'up', '#BCBEBA');
        const own = s > 0 ? i > 0 : i < n, up = (r, f, d) => at(s * r, y + 0.84 + (L - r) * 0.419 + d, f);   // has this end a lane on its left?
        if (!own) continue;
        for (const [a, b, g, d, c] of [[0.52, 0.76, 0.075, 0.01, '#D9722B'], [0.535, 0.745, 0.062, 0.02, '#101214']]) quad(up(a, -g, d), up(a, g, d), up(b, g, d), up(b, -g, d), 'up', c);
        const e = (u, v, d = 0.024) => at(s * (L + d), y + 0.66 + v, s * u), bit = (p, d, c, k) => quad(...p.map(([u, v]) => e(u, v, d)), far(s, 0), c, k);   // u to the reader's right
        bit([[-0.07, -0.07], [0.07, -0.07], [0.07, 0.07], [-0.07, 0.07]], 0.012, '#0F2417');
        for (const p of [[[-0.05, -0.05], [0.035, -0.05], [0.035, -0.028], [-0.05, -0.028]], [[-0.05, -0.05], [-0.028, -0.05], [-0.028, 0.035], [-0.05, 0.035]], [[-0.04, -0.025], [-0.025, -0.04], [0.05, 0.035], [0.035, 0.05]]]) bit(p, 0.024, '#2FE07A', 'light');
      }
      const pane = (f, g, ya) => { const [a, , b] = at(0, 0, f), [c, , d] = at(0, 0, g); kit.glass(a, b, c, d, { y: y + ya, h: 1.9 - ya, tint: '#BFE0DA', solid: false }); };
      pane(-T, T, 1.02);
      for (const s of [-1, 1]) for (const [f, ya, yb, d, c] of [[0.085, 1.5, 1.72, 0.012, '#C5202C'], [0.05, 1.655, 1.675, 0.024, '#F3EDE6'], [0.065, 1.61, 1.635, 0.024, '#F3EDE6'], [0.04, 1.55, 1.565, 0.024, '#F3EDE6']]) quad(at(s * d, y + ya, -f), at(s * d, y + ya, f), at(s * d, y + yb, f), at(s * d, y + yb, -f), far(s, 0), c);   // the red notice on the glass
      for (const s of [-1, 1]) if (s < 0 ? i > 0 : i < n) {
        pane(s * T, s * (T + 0.16), 0.1);
        for (const r of [-1, 1]) quad(at(0, y + 0.1, s * (T + 0.15)), at(0, y + 0.1, s * (T + 0.165)), at(0, y + 1.9, s * (T + 0.165)), at(0, y + 1.9, s * (T + 0.15)), far(r, 0), '#A8CDBF');
      }
    }
    return half;
  }
  // Steel fence beside the gates, a -> b: upright bars under a waved one. door: metres from a to the middle of an emergency door.
  function fence(ax, az, bx, bz, y, { h = 1.6, color = '#8C8F8E', door } = {}) {
    const len = hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, yaw = Math.atan2(dz, dx), P = (u, v) => [ax + dx * u, y + v, az + dz * u], m = (u) => [ax + dx * u, az + dz * u];
    const two = (a, b, c, d) => { for (const s of [-1, 1]) quad(a, b, c, d, [a[0] - dz * s * 99, a[1], a[2] + dx * s * 99], color); };
    const beam = (u0, u1, v, t, c = color) => { const [x, z] = m((u0 + u1) / 2); kit.box(x, y + v, z, u1 - u0, t, t, c, { yaw, shade: false, bottom: true, ao: [0.9, 1] }); };
    const post = (u) => { const [x, z] = m(u); kit.box(x, y, z, 0.07, h + 0.03, 0.07, color, { yaw, bottom: false, ao: [0.8, 1] }); };
    for (const v of [0.12, h - 0.34, h - 0.04]) beam(0, len, v, 0.04);
    const n = max(1, round(len / 2)), k = round(len / 0.15);
    for (let i = 0; i <= n; i++) if (door === undefined || abs(len * i / n - door) > 0.7) post(len * i / n);
    for (let i = 1; i < k; i++) { const u = len * i / k; two(P(u - 0.011, 0.14), P(u + 0.011, 0.14), P(u + 0.011, h - 0.32), P(u - 0.011, h - 0.32)); }
    for (let i = 0, q = round(len / 0.2), v = (j) => h - 0.17 + 0.09 * sin(j * len / q * 5.2); i < q; i++) two(P(len * i / q, v(i)), P(len * (i + 1) / q, v(i + 1)), P(len * (i + 1) / q, v(i + 1) + 0.03), P(len * i / q, v(i) + 0.03));
    if (door !== undefined) { post(door - 0.6); post(door + 0.6); beam(door - 0.5, door + 0.5, 0.95, 0.09, '#B3261E'); }
    const [x, z] = m(len / 2); C.box(x, z, len, 0.14, { y, h, yaw, walk: false });
  }
  // Bank of n ticket machines in a steel front, facing yaw: an amber text over each, a blue screen in a pale panel.
  function tickets(x, z, yaw, y, n = 3) {
    const at = frame(x, z, yaw), W = n * 1.05 + 0.1;
    kit.box(x, y, z, W, 2.35, 0.6, '#8B8E8D', { yaw, solid: true, walk: false, ao: [0.7, 1] });
    const face = (r0, r1, v0, v1, d, c, k) => quad(at(-r0, y + v0, 0.3 + d), at(-r1, y + v0, 0.3 + d), at(-r1, y + v1, 0.3 + d), at(-r0, y + v1, 0.3 + d), at(0, y + 1, 99), c, k);   // r to the reader's right
    face(-W / 2, W / 2, 2.14, 2.35, 0.012, '#A9ACAA');
    for (let i = 0; i < n; i++) {
      const m = (i - (n - 1) / 2) * 1.05, f = (a, b, ...o) => face(m + a, m + b, ...o);
      f(-0.45, 0.45, 0.05, 2.1, 0.012, '#1B1D20'); f(-0.39, 0.39, 0.06, 1.82, 0.026, '#989B99');
      f(-0.39, 0.39, 1.79, 1.82, 0.04, '#B7A6F2', 'light');
      f(-0.35, 0.35, 1.71, 1.765, 0.04, '#D9722B'); f(-0.35, 0.35, 1.5, 1.7, 0.04, '#23262F'); f(0.2, 0.35, 1.5, 1.7, 0.052, '#D9722B');   // the fares
      f(-0.35, 0.35, 0.84, 1.46, 0.04, '#DADCDA');
      f(-0.3, 0.08, 1.04, 1.32, 0.052, '#2B2E33'); f(-0.28, 0.06, 1.06, 1.3, 0.064, '#4C8FE0', 'light');
      for (const [a, b, c, d] of [[0.16, 0.29, 1.26, 1.36], [0.16, 0.29, 1.1, 1.19], [0.16, 0.29, 0.92, 1.02], [-0.28, 0.08, 0.9, 0.97]]) f(a, b, c, d, 0.052, '#1A1C1F');
      f(-0.2, 0.2, 0.6, 0.71, 0.04, '#1A1C1F');
      const [a, , b] = at(-m, 0, 0.35); kit.box(a, y + 1.84, b, 0.8, 0.2, 0.14, '#B4B7B5', { yaw, shade: false, bottom: true, ao: [0.9, 1] });
      const [c, , d] = at(-m, 0, 0.432); sign('Buy tickets here', c, y + 1.94, d, yaw, 0.7, 0.11, { bg: '#140C05', fg: '#FFA32B', glow: true, small: true });
    }
  }
  // 'Maps and Information' flat against a wall, facing yaw: two framed sheets under a white band. The plan is our own sketch.
  function maps(x, z, yaw, y = 0, { serif = true } = {}) {
    const at = frame(x, z, yaw), box = (v, l, h, d, c) => { const [a, , b] = at(0, 0, d / 2); kit.box(a, y + v, b, l, h, d, c, { yaw, shade: false, bottom: true, ao: [0.95, 1] }); };
    const face = (r0, r1, v0, v1, d, c, k) => quad(at(-r0, y + v0, d), at(-r1, y + v0, d), at(-r1, y + v1, d), at(-r0, y + v1, d), at(0, y + 1, 99), c, k);
    box(0.75, 1.9, 1.2, 0.08, '#A9ACAA');
    for (const s of [-0.46, 0.46]) face(s - 0.4, s + 0.4, 0.83, 1.87, 0.092, '#262A35');
    for (let i = 0; i < 9; i++) face(-0.78, -0.2 - 0.07 * (i * 5 % 3), 0.95 + i * 0.09, 0.965 + i * 0.09, 0.104, '#B9BCC4');
    for (const [a, b, c, d, k] of [[0.44, 0.455, 0.9, 1.8, 'Red'], [0.465, 0.48, 0.9, 1.62, 'Gold'], [0.12, 0.8, 1.3, 1.315, 'Blue'], [0.2, 0.7, 1.325, 1.34, 'Green']]) face(a, b, c, d, 0.104, DOT[k]);
    const [a, , b] = at(0, 0, 0); sign('Maps and Information', a, y + 2.1, b, yaw, 1.9, 0.24, { bg: '#E9E6DC', fg: '#1B1D20', small: true, serif, deep: 0.1 });
  }
  // Emergency telephone on a wall or a pillar, facing yaw, under its blue lamp.
  function phone(x, z, yaw, y = 0) {
    const at = frame(x, z, yaw), box = (v, l, h, d, c, k) => { const [a, , b] = at(0, 0, d / 2); kit.box(a, y + v, b, l, h, d, c, { yaw, shade: false, bottom: true, kind: k, ao: [0.95, 1] }); };
    box(1.15, 0.2, 0.28, 0.12, '#8F9291'); box(1.43, 0.2, 0.21, 0.12, '#24262A'); box(1.46, 0.17, 0.15, 0.14, '#C5202C'); box(1.64, 0.2, 0.1, 0.15, '#3C6BFF', 'light'); box(1.22, 0.05, 0.05, 0.14, '#C5202C');
  }
  // The way out behind a HALL point: glass doors with the day behind them and a sign with the street.
  function door(h, to, { w = 3.2, frame = '#2A2D31' } = {}) {
    const bx = -sin(h.yaw), bz = cos(h.yaw), x = h.x + bx * 2.3, z = h.z + bz * 2.3, rx = cos(h.yaw), rz = sin(h.yaw), f = (d) => [x - bx * d, z - bz * d];
    let [a, b] = f(0.05);
    kit.box(a, h.y, b, w + 0.3, 2.65, 0.1, frame, { yaw: h.yaw, shade: false, ao: [1, 1], bottom: false });
    [a, b] = f(0.12);
    kit.window(a - rx * w / 2, b - rz * w / 2, a + rx * w / 2, b + rz * w / 2, { y: h.y + 0.06, h: 2.45, pane: w / 4, face: [-bx, -bz] });
    const pane = (r0, r1, v0, v1, d, c) => { const [m, n] = f(d); quad([m + rx * r0, h.y + v0, n + rz * r0], [m + rx * r1, h.y + v0, n + rz * r1], [m + rx * r1, h.y + v1, n + rz * r1], [m + rx * r0, h.y + v1, n + rz * r0], [h.x, h.y, h.z], c); };
    for (const [v0, v1, c] of [[0.06, 0.78, '#A8A49B'], [0.78, 1.02, '#54575A'], [1.02, 1.12, '#9A978F'], [1.12, 1.66, '#8C857A']]) pane(-w / 2, w / 2, v0, v1, 0.13, c);   // the pavement, the road and a front across it
    for (const r of [-0.375, -0.12, 0.17, 0.4]) pane(w * r, w * (r + 0.09), 1.2, 1.5, 0.138, '#4C545B');
    for (const r of [-0.25, 0, 0.25]) pane(w * r - 0.03, w * r + 0.03, 0.06, 1.66, 0.146, frame);
    [a, b] = f(0.16);
    for (const s of [-0.12, 0.12]) kit.box(a + rx * s, h.y + 0.85, b + rz * s, 0.04, 0.5, 0.06, '#C9CBCC', { yaw: h.yaw, shade: false });
    [a, b] = f(0.14);
    sign('EXIT', a + rx * 1.26, h.y + 2.95, b + rz * 1.26, h.yaw, 0.63, 0.42, { bg: '#F7F2EC', fg: '#D3203F', glow: true });
    sign(to, a - rx * 0.325, h.y + 2.95, b - rz * 0.325, h.yaw, 2.53, 0.42, { glow: true, small: 0.65 });
  }
  // Places for arrival boards, 2.4 x 0.6 m: a dark case on rods, one board on each face.
  function board(x, y, z, net, dir, top, yaw = 0) {
    kit.box(x, y - 0.4, z, 2.56, 0.78, 0.17, '#131518', { yaw, shade: false, bottom: true, ao: [1, 1] });
    const beam = top - y > 0.75;                             // the black beam the screens hang from
    if (beam) kit.box(x, y + 0.56, z, 1.5, 0.11, 0.11, '#17191C', { yaw, shade: false, bottom: true, ao: [1, 1] });
    for (const s of [-0.55, 0.55]) kit.box(x + cos(yaw) * s, y + 0.38, z + sin(yaw) * s, 0.05, top - y - 0.38, 0.05, '#2A2C30', { shade: false, top: false, ao: [1, 1] });
    return [0, PI].map((a) => ({ x: x + sin(yaw + a) * 0.1, y, z: z - cos(yaw + a) * 0.1, yaw: yaw + a, net, dir }));
  }
  return { atlas, ceil: kit.ceiling, strip, soffit, quad, flat, wall, bar, vault, spandrel, pipe, arc, disc, pieces, rimWalls, deck, platform, tracks, endWall, flight, newel, escalator, lift, guard, parapet, post, coffers, slats, sign, hang, bench, bin, gates, fence, tickets, maps, phone, door, board };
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
    wall: line(kit.wall), railing: line(kit.railing), glass: line(kit.glass), window: line((a, b, c, d, o) => kit.window(a, b, c, d, { ...o, face: o.face && [-o.face[1], o.face[0]] })),
    ceiling: (x0, z0, x1, z1, y) => kit.ceiling(X(0, z0), Z(x0), X(0, z1), Z(x1), y + dy),
    collider: { box: (x, z, w, d, o) => kit.collider.box(X(x, z), Z(x), w, d, o2(o)), floor: (x0, z0, x1, z1, y, t) => kit.collider.floor(Math.min(X(0, z0), X(0, z1)), Z(x0), Math.max(X(0, z0), X(0, z1)), Z(x1), y + dy, t) },
  };
}
