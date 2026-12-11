// Interior kit: the helpers every interior author builds with (see src/interiors/README.md for the contract).
// Everything is in ROOM-LOCAL metres: origin = the building's main door at floor level, -z points into the building
// (the way you face when you walk in), +x to your right, y up. A `yaw` is a heading in that frame (0 = facing -z).
// All opaque parts land in ONE vertex-coloured mesh (one litMaterial, patterns painted in its shader by `kind`),
// glass and the soft dark edges round what stands on a floor in a second; signs share one canvas atlas. Colliders are registered at once (world coordinates).
import * as THREE from 'three';

export const KINDS = { plain: 0, tile: 1, wood: 2, carpet: 3, brick: 4, light: 5, window: 6, sign: 7, glowsign: 8, stone: 9, books: 10, domes: 11, glaze: 12, paver: 13, slab: 14 };

const VPARS = 'attribute float aKind; varying float vKind; varying vec3 vLocal; varying vec3 vLocalN; varying vec2 vUv2;';
const VMAIN = 'vKind = aKind; vLocal = transformed; vLocalN = objectNormal; vUv2 = uv;';
const FPARS = 'varying float vKind; varying vec3 vLocal; varying vec3 vLocalN; varying vec2 vUv2; uniform sampler2D uAtlas;';
const FMAIN = /* glsl */ `
  int k = int(vKind + 0.5);
  vec3 an = abs(vLocalN);
  vec2 q = an.y > 0.5 ? vLocal.xz : an.x > 0.5 ? vLocal.zy : vLocal.xy;   // the face's own plane (u along, v up)
  float px = max(fwidth(q.x), fwidth(q.y));              // metres per pixel on it
  if (k == 1) {                                         // tiles, 0.6 m, grout lines
    vec2 f = fract(q / 0.6);
    float e = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)) * 0.6;
    albedo *= mix(0.93 + 0.1 * hash2(floor(q / 0.6) + 11.0), 0.72, 1.0 - smoothstep(0.004, 0.011, e));
  } else if (k == 2) {                                  // planks 0.14 m wide, staggered 1.2 m boards, grain
    float row = floor(q.y / 0.14), u = q.x + hash2(vec2(row, 3.0)) * 1.2;
    float ey = min(fract(q.y / 0.14), 1.0 - fract(q.y / 0.14)) * 0.14, ex = min(fract(u / 1.2), 1.0 - fract(u / 1.2)) * 1.2;
    albedo *= (0.82 + 0.26 * hash2(vec2(row, floor(u / 1.2)))) * (0.9 + 0.14 * vnoise(vec2(u * 2.5, q.y * 45.0)));
    albedo *= mix(0.6, 1.0, smoothstep(0.002, 0.006, min(ex, ey)));
  } else if (k == 3) {                                  // carpet speckle
    albedo *= 0.88 + 0.18 * fbm3(q * 5.0) + 0.08 * (hash2(floor(q * 60.0)) - 0.5);
  } else if (k == 4) {                                  // running-bond brick, light mortar
    float row = floor(q.y / 0.075), u = q.x + 0.12 * mod(row, 2.0);
    float e = min(min(fract(u / 0.24), 1.0 - fract(u / 0.24)) * 0.24, min(fract(q.y / 0.075), 1.0 - fract(q.y / 0.075)) * 0.075);
    float far = clamp(px / 0.075 - 0.35, 0.0, 1.0);     // courses thinner than a pixel or two would shimmer: their mean
    albedo *= mix(0.84 + 0.24 * hash2(vec2(floor(u / 0.24), row)), 0.96, far);
    albedo = mix(vec3(0.42, 0.4, 0.37), albedo, mix(smoothstep(0.004, 0.007, e), 0.82, clamp(px / 0.012 - 0.5, 0.0, 1.0)));   // and joints, 11 mm
  } else if (k == 5) {                                  // light panel
    emissive = vColor * 1.25; albedo *= 0.15;
  } else if (k == 6) {                                  // window: today's sky, mullions every pane (uv counts panes)
    vec2 f = fract(vUv2);
    float e = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
    vec3 sky = mix(uHorizon, uSkyTop, clamp(f.y * 0.7 + 0.15, 0.0, 1.0));
    sky += vec3(0.05, 0.04, 0.03) * uNight * (1.0 - f.y);                     // the city's glow low in the pane
    float streak = 0.05 * smoothstep(0.08, 0.0, abs(f.x - f.y * 0.5 - 0.25));
    float pane = smoothstep(0.025, 0.04, e);
    emissive = (sky * 0.9 + streak) * pane; albedo *= 1.0 - pane;
  } else if (k == 7 || k == 8) {                        // sign from the atlas
    vec3 t = texture(uAtlas, vUv2).rgb;
    if (k == 8) { emissive = t * 1.1; albedo = t * 0.2; } else albedo = t;
  } else if (k == 9) {                                  // stone / terrazzo
    float h = hash2(floor(q * 16.0));
    albedo *= (0.95 + 0.08 * vnoise(q * 2.5)) * mix(1.0, h > 0.95 ? 0.7 : 1.08, step(0.88, h) * 0.5);
  } else if (k == 11) {                                 // tactile strip: domes 60 mm apart, plates 0.6 m long
    float d = length(fract(q / 0.06) - 0.5) * 0.06, e = min(min(fract(q.x / 0.6), 1.0 - fract(q.x / 0.6)), min(fract(q.y / 0.6), 1.0 - fract(q.y / 0.6))) * 0.6;
    float dome = 1.0 - smoothstep(0.009, 0.012, d), ring = (1.0 - smoothstep(0.015, 0.019, d)) * (1.0 - dome);
    albedo *= mix((1.0 + 0.1 * dome - 0.26 * ring) * mix(1.0, 0.8, 1.0 - smoothstep(0.002, 0.005, e)), 0.95, clamp(px / 0.016 - 0.35, 0.0, 1.0));
  } else if (k >= 12 && k <= 14) {                      // glazed wall tile 0.1 x 0.2 upright; pavers 0.2 x 0.1 and 0.3 x 0.15 in running bond
    vec2 sz = k == 12 ? vec2(0.1, 0.2) : k == 13 ? vec2(0.2, 0.1) : vec2(0.3, 0.15), w = max(fwidth(q), vec2(1e-4));
    float row = floor(q.y / sz.y), j = k == 12 ? 0.005 : 0.009;
    vec2 g = vec2(q.x / sz.x + (k == 12 ? 0.0 : 0.5 * mod(row, 2.0)), q.y / sz.y), e = (0.5 - abs(fract(g) - 0.5)) * sz;
    // a joint is as dark as the share of the pixel it covers, per direction: the pattern fades out but never shimmers
    vec2 line = mix(clamp((j * 0.5 - e) / w + 0.5, 0.0, 1.0) * min(vec2(1.0), j / w), j / sz, clamp(w / sz * 1.6 - 0.5, 0.0, 1.0));
    float far = clamp(max(w.x / sz.x, w.y / sz.y) * 1.2 - 0.4, 0.0, 1.0), glance = 1.0 - abs(dot(n, normalize(uCamPos - vWorld)));
    albedo *= k == 12 ? mix(0.97 + 0.05 * hash2(floor(g) + 11.0), 1.0, far) : mix(0.86 + 0.26 * hash2(floor(g) + 11.0), 0.99, far) * (0.9 + 0.2 * vnoise(q * 0.9 + 7.0));
    albedo *= 1.0 - (k == 12 ? 0.5 : 0.48) * max(line.x, line.y);
    albedo += (k == 12 ? 0.05 : 0.11) * glance * glance * glance * (0.6 + 0.8 * vnoise(q * 1.7 + 31.0));   // worn and waxed: it shines at a flat angle
  } else if (k == 10) {                                 // book spines: uv.x metres along the shelf, uv.y 0..1 up
    float cell = floor(vUv2.x / 0.045), h = hash2(vec2(cell, floor(vLocal.y * 3.0) + 5.0)), h2 = hash2b(vec2(cell, 9.0));
    vec3 c = h < 0.2 ? vec3(0.28, 0.04, 0.04) : h < 0.4 ? vec3(0.03, 0.07, 0.2) : h < 0.55 ? vec3(0.06, 0.18, 0.08)
           : h < 0.7 ? vec3(0.55, 0.42, 0.25) : h < 0.85 ? vec3(0.5, 0.36, 0.06) : vec3(0.32, 0.32, 0.3);
    // an edge is as soft as a pixel is wide, and books thinner than three pixels run together: no shimmer
    float gap = min(fract(vUv2.x / 0.045), 1.0 - fract(vUv2.x / 0.045)), w = fwidth(vUv2.x / 0.045);
    vec3 near = mix(albedo * 0.35, c * (0.8 + 0.3 * h2) * smoothstep(0.02, 0.09 + 0.5 * w, gap), clamp((0.6 + 0.36 * h2 - vUv2.y) / max(fwidth(vUv2.y), 1e-4) + 0.5, 0.0, 1.0));
    albedo = mix(near, mix(vec3(0.234, 0.181, 0.128), albedo * 0.35, clamp((vUv2.y - 0.6) / 0.36, 0.0, 1.0)), smoothstep(0.25, 0.6, w));
  }`;

// The second mesh: glass, and contact shadows (aKind 20 + strength; uv = metres from the middle of the footprint, colour
// = its half width, half depth and how far the shade reaches past it).
const GLASS_MAIN = /* glsl */ `
  alpha = 0.22; emissive = albedo * 0.04;
  if (vKind > 19.5) {
    alpha = (vKind - 20.0) * (1.0 - smoothstep(0.0, vColor.z, length(max(abs(vUv2) - vColor.xy, 0.0))));
    albedo = emissive = vec3(0.0);
  }`;

// opts: { ctx, key, origin: {x, y, z}, rot (three rotation.y of the room), layer }
export function createKit(ctx, { key, origin, rot }) {
  const { lin } = ctx.look;
  const cosR = Math.cos(rot), sinR = Math.sin(rot);
  const mk = () => ({ p: [], n: [], c: [], uv: [], k: [] });
  const solid = mk(), glass = mk();
  const colliders = [], ceilings = [];
  const floors = [], stands = [];   // [x0, z0, x1, z1, y]; [x, y, z, height, half width, half depth, yaw, reach, strength]
  const stand = (x, y, z, h, hw, hd, yaw = 0, reach = 0.32, k = 0.4) => { stands.push([x, y, z, h, hw, hd, yaw, reach, k]); };
  let nid = 0, seed = 1;
  const _c = new THREE.Color();
  const kindOf = (k) => (typeof k === 'number' ? k : KINDS[k ?? 'plain'] ?? 0);

  // ------------------------------------------------ world transforms (room-local -> world)
  const wx = (x, z) => origin.x + x * cosR + z * sinR;
  const wz = (x, z) => origin.z - x * sinR + z * cosR;
  const toWorld = (x, y, z, out = new THREE.Vector3()) => out.set(wx(x, z), origin.y + y, wz(x, z));
  const toLocal = (X, Y, Z, out = new THREE.Vector3()) => {
    const dx = X - origin.x, dz = Z - origin.z;
    return out.set(dx * cosR - dz * sinR, Y - origin.y, dx * sinR + dz * cosR);
  };

  // ------------------------------------------------ raw emission
  // A quad a b c d (counter-clockwise seen from its front), flat normal, per-corner AO multipliers, per-corner uv.
  function quad(buf, a, b, c, d, n, color, kind, ao = [1, 1, 1, 1], uv = [0, 0, 1, 0, 1, 1, 0, 1]) {
    _c.set(color);
    const pts = [a, b, c, d], k = kindOf(kind);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const p = pts[i];
      buf.p.push(p[0], p[1], p[2]); buf.n.push(n[0], n[1], n[2]);
      buf.c.push(_c.r * ao[i], _c.g * ao[i], _c.b * ao[i]); buf.uv.push(uv[i * 2], uv[i * 2 + 1]); buf.k.push(k);
    }
  }
  // Vertical quad on the line a -> b from y0 to y1, facing the side of the line that (nx, nz) points to.
  function vquad(buf, ax, az, bx, bz, y0, y1, nx, nz, color, kind, ao = [1, 1], uv) {
    if (nx * -(bz - az) + nz * (bx - ax) < 0) { [ax, az, bx, bz] = [bx, bz, ax, az]; if (uv) uv = [uv[2], uv[3], uv[0], uv[1], uv[6], uv[7], uv[4], uv[5]]; }
    const l = Math.hypot(nx, nz) || 1;
    quad(buf, [ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], [nx / l, 0, nz / l], color, kind, [ao[0], ao[0], ao[1], ao[1]], uv);
  }
  function hquad(buf, x0, z0, x1, z1, y, up, color, kind, uv) {
    if (up) quad(buf, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], color, kind, undefined, uv);
    else quad(buf, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0], color, kind, undefined, uv);
  }

  // Box: centre (x, z), bottom y, size w (x) h (y) d (z), turned by o.yaw. o: { yaw, kind, ao: [bottom, top], top: false
  // (skip the top face), bottom: false (skip the bottom face, default when y is 0), solid, walk, buf, shade: false (no
  // contact shadow) }
  function box(x, y, z, w, h, d, color, o = {}) {
    const ps = Math.sin(o.yaw || 0), pc = Math.cos(o.yaw || 0), hw = w / 2, hd = d / 2, y0 = y, y1 = y + h;
    const T = (px, py, pz) => [x + px * pc - pz * ps, py, z + px * ps + pz * pc];
    const N = (nx, nz) => [nx * pc - nz * ps, 0, nx * ps + nz * pc];
    const a0 = o.ao ? o.ao[0] : 0.82, a1 = o.ao ? o.ao[1] : 1, buf = o.buf || solid, kd = o.kind;
    const side = [a0, a0, a1, a1];
    quad(buf, T(hw, y0, hd), T(hw, y0, -hd), T(hw, y1, -hd), T(hw, y1, hd), N(1, 0), color, kd, side);
    quad(buf, T(-hw, y0, -hd), T(-hw, y0, hd), T(-hw, y1, hd), T(-hw, y1, -hd), N(-1, 0), color, kd, side);
    quad(buf, T(-hw, y0, hd), T(hw, y0, hd), T(hw, y1, hd), T(-hw, y1, hd), N(0, 1), color, kd, side);
    quad(buf, T(hw, y0, -hd), T(-hw, y0, -hd), T(-hw, y1, -hd), T(hw, y1, -hd), N(0, -1), color, kd, side);
    if (o.top !== false) quad(buf, T(-hw, y1, hd), T(hw, y1, hd), T(hw, y1, -hd), T(-hw, y1, -hd), [0, 1, 0], color, kd, [a1, a1, a1, a1]);
    if (o.bottom ?? y !== 0) quad(buf, T(-hw, y0, -hd), T(hw, y0, -hd), T(hw, y0, hd), T(-hw, y0, hd), [0, -1, 0], color, kd, [a0, a0, a0, a0]);
    if (o.shade !== false && h > 0.12 && Math.min(w, d) > 0.12) stand(x, y, z, h, hw, hd, o.yaw);
    if (o.solid) collideBox(x, z, w, d, { y, h, yaw: o.yaw, walk: o.walk });
  }

  // Any three.js geometry (indexed or not), placed at (o.x, o.y, o.z) and turned by o.yaw. Uses its normals and uvs.
  function add(geometry, color, o = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const P = g.attributes.position, Nn = g.attributes.normal, UVa = g.attributes.uv;
    const ps = Math.sin(o.yaw || 0), pc = Math.cos(o.yaw || 0), x = o.x || 0, y = o.y || 0, z = o.z || 0;
    const buf = o.buf || solid, k = kindOf(o.kind);
    let ymin = Infinity, ymax = -Infinity;
    for (let i = 0; i < P.count; i++) { ymin = Math.min(ymin, P.getY(i)); ymax = Math.max(ymax, P.getY(i)); }
    const a0 = o.ao ? o.ao[0] : 0.85, a1 = o.ao ? o.ao[1] : 1;
    _c.set(color);
    for (let i = 0; i < P.count; i++) {
      const px = P.getX(i), py = P.getY(i), pz = P.getZ(i), t = ymax > ymin ? (py - ymin) / (ymax - ymin) : 1, a = a0 + (a1 - a0) * t;
      buf.p.push(x + px * pc - pz * ps, y + py, z + px * ps + pz * pc);
      const nx = Nn ? Nn.getX(i) : 0, ny = Nn ? Nn.getY(i) : 1, nz = Nn ? Nn.getZ(i) : 0;
      buf.n.push(nx * pc - nz * ps, ny, nx * ps + nz * pc);
      buf.c.push(_c.r * a, _c.g * a, _c.b * a);
      buf.uv.push(UVa ? UVa.getX(i) : 0, UVa ? UVa.getY(i) : 0); buf.k.push(k);
    }
    if (g !== geometry) g.dispose();
    geometry.dispose();
  }

  // Cylinder or prism: centre (x, z), bottom y. o: { sides = 12 (4 = square post), r2 (top radius), kind, ao, solid }
  function cyl(x, y, z, r, h, color, o = {}) {
    const s = o.sides || 12;
    add(new THREE.CylinderGeometry(o.r2 ?? r, r, h, s, 1, o.open === true).translate(0, h / 2, 0).rotateY(s === 4 ? Math.PI / 4 : 0), color, { ...o, x, y, z });
    if (h > 0.12 && r > 0.06) stand(x, y, z, h, r * 0.6, r * 0.6, 0, 0.25 + r * 0.45);
    if (o.solid) collideCircle(x, z, r, { y, h, walk: o.walk });
  }

  // ------------------------------------------------ colliders (local in, world registered)
  function ringWorld(ring) {
    const out = new Float32Array(ring.length);
    for (let i = 0; i < ring.length; i += 2) { out[i] = wx(ring[i], ring[i + 1]); out[i + 1] = wz(ring[i], ring[i + 1]); }
    return out;
  }
  // ring: [x0, z0, x1, z1, ...] local. o: { y (bottom), h, walk (top walkable, default true) }
  function collideRing(ring, o = {}) {
    const id = `in:${key}:${nid++}`, y = o.y ?? 0;
    ctx.collide.addPolygon(ringWorld(ring), { top: origin.y + y + (o.h ?? 3), bottom: origin.y + y, id, walkable: o.walk !== false });
    colliders.push(id);
    return id;
  }
  function collideBox(x, z, w, d, o = {}) {
    const ps = Math.sin(o.yaw || 0), pc = Math.cos(o.yaw || 0), r = [];
    for (const [lx, lz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]) r.push(x + lx * pc - lz * ps, z + lx * ps + lz * pc);
    return collideRing(r, o);
  }
  function collideCircle(x, z, r, o = {}) {
    const ring = [];
    for (let i = 0; i < 8; i++) ring.push(x + Math.cos((i / 8) * Math.PI * 2) * r, z + Math.sin((i / 8) * Math.PI * 2) * r);
    return collideRing(ring, o);
  }
  // A walkable floor plate (top at y) that blocks nothing standing on it.
  const floorCollider = (x0, z0, x1, z1, y, t = 1) => {
    floors.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), y]);
    return collideRing([x0, z0, x1, z0, x1, z1, x0, z1], { y: y - t, h: t });
  };
  // Where the camera must stay below: inside the rectangle, for a player whose feet are more than 1 m under y.
  const ceiling = (x0, z0, x1, z1, y) => { ceilings.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), y]); };
  function ceilingAt(x, z, feet) {
    let c = Infinity;
    for (const [x0, z0, x1, z1, y] of ceilings) if (x >= x0 && x <= x1 && z >= z0 && z <= z1 && y > feet + 1 && y < c) c = y;
    return c;
  }

  // ------------------------------------------------ walls with openings
  // Splits [0, len] around openings [{ at (centre, m from the start), w, h, y (sill, default 0) }] and calls
  // piece(u0, u1, yb, yt) for every solid rectangle (full height, lintels, sills).
  function split(len, y, h, open, piece) {
    const os = (open || []).map((o) => ({ a: o.at - o.w / 2, b: o.at + o.w / 2, y: o.y || 0, h: o.h ?? 2.4 })).sort((p, q) => p.a - q.a);
    let u = 0;
    for (const o of os) {
      if (o.a > u) piece(u, o.a, y, y + h);
      if (o.y + o.h < h) piece(o.a, o.b, y + o.y + o.h, y + h);
      if (o.y > 0) piece(o.a, o.b, y, y + o.y);
      u = Math.max(u, o.b);
    }
    if (u < len) piece(u, len, y, y + h);
  }

  // Free-standing wall a -> b (both faces), thickness t. o: { y, h, t = 0.2, color, kind, open: [...], ao, solid = true }
  function wall(ax, az, bx, bz, o = {}) {
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, t = o.t ?? 0.2, yaw = Math.atan2(dz, dx);
    split(len, o.y || 0, o.h ?? 3, o.open, (u0, u1, yb, yt) => {
      const m = (u0 + u1) / 2, cx = ax + dx * m, cz = az + dz * m;
      // a box whose local x runs along the wall: heading yaw' with sin/cos so that local +x maps to (dx, dz)
      box(cx, yb, cz, u1 - u0, yt - yb, t, o.color || '#E8E2D6', { yaw: yaw, kind: o.kind, ao: o.ao || [0.8, 0.97], bottom: false });
      if (o.solid !== false) collideBox(cx, cz, u1 - u0, t + 0.1, { y: yb - (yb === (o.y || 0) ? 1 : 0), h: yt - yb + (yb === (o.y || 0) ? 1 : 0), yaw, walk: false });
    });
  }

  // A box room seen from inside: floor, ceiling, 4 inward walls (with openings and windows), perimeter colliders,
  // the floor collider and a camera ceiling. Sides: 'back' (z0, far from the door), 'front' (z1), 'left' (x0), 'right' (x1).
  // o: { x0, z0, x1, z1, y = 0, h = 3.6, wall, floor, ceil (colours), wallKind, floorKind, ceilKind, ao,
  //      open: [{ side, at, w, h, y }], windows: [{ side, at, w, h, y = 0.9, pane = 1.2 }], noFloor, noCeiling,
  //      t = 0.6 (collider thickness outside the wall), shared: ['right', ...] (sides that touch another room: thin collider) }
  function room(o) {
    const { x0, z0, x1, z1 } = o, y = o.y || 0, h = o.h ?? 3.6, t = o.t ?? 0.6, ao = o.ao || [0.74, 0.96];
    const sides = {
      back: { ax: x0, az: z0, bx: x1, bz: z0, nx: 0, nz: 1 },
      front: { ax: x0, az: z1, bx: x1, bz: z1, nx: 0, nz: -1 },
      left: { ax: x0, az: z0, bx: x0, bz: z1, nx: 1, nz: 0 },
      right: { ax: x1, az: z0, bx: x1, bz: z1, nx: -1, nz: 0 },
    };
    for (const [name, S] of Object.entries(sides)) {
      const len = Math.hypot(S.bx - S.ax, S.bz - S.az), dx = (S.bx - S.ax) / len, dz = (S.bz - S.az) / len, sh = (o.shared || []).includes(name);
      split(len, y, h, (o.open || []).filter((p) => p.side === name), (u0, u1, yb, yt) => {
        vquad(solid, S.ax + dx * u0, S.az + dz * u0, S.ax + dx * u1, S.az + dz * u1, yb, yt, S.nx, S.nz, o.wall || '#E9E4DA', o.wallKind,
          [ao[0] + (ao[1] - ao[0]) * ((yb - y) / h), ao[0] + (ao[1] - ao[0]) * ((yt - y) / h)]);
        // collider: a slab just outside the wall line (a thin one on the line for a wall shared with the next room);
        // pieces at the wall's ends run on past the corners
        const tt = sh ? 0.3 : t, off = sh ? 0 : t / 2;
        const v0 = u0 === 0 ? -tt : u0, v1 = u1 === len ? len + tt : u1, m = (v0 + v1) / 2, full = yb === y;
        const cx = S.ax + dx * m - S.nx * off, cz = S.az + dz * m - S.nz * off;
        if (full) stand(S.ax + (dx * (u0 + u1)) / 2, y, S.az + (dz * (u0 + u1)) / 2, yt - yb, dx ? (u1 - u0) / 2 : 0, dz ? (u1 - u0) / 2 : 0, 0, 0.35, 0.35);
        collideBox(cx, cz, dx ? v1 - v0 : tt, dz ? v1 - v0 : tt, { y: full ? yb - 1 : yb, h: yt - yb + (full ? 1 : 0) + (yt === y + h ? 1 : 0), walk: false });
      });
      for (const wdw of (o.windows || []).filter((p) => p.side === name)) {
        const a = wdw.at - wdw.w / 2, b = wdw.at + wdw.w / 2, wy = y + (wdw.y ?? 0.9), off = 0.02;
        window_(S.ax + dx * a + S.nx * off, S.az + dz * a + S.nz * off, S.ax + dx * b + S.nx * off, S.az + dz * b + S.nz * off,
          { y: wy, h: wdw.h ?? 1.8, pane: wdw.pane, rows: wdw.rows, face: [S.nx, S.nz] });
      }
    }
    if (!o.noFloor) { hquad(solid, x0, z0, x1, z1, y, true, o.floor || '#B8B2A6', o.floorKind || 'tile'); floorCollider(x0, z0, x1, z1, y); }
    if (!o.noCeiling) hquad(solid, x0, z0, x1, z1, y + h, false, o.ceil || '#F1EEE6', o.ceilKind || 'tile');
    ceiling(x0, z0, x1, z1, y + h);
  }

  // A floor plate / mezzanine: box from y - t to y, walkable on top, a camera ceiling under it.
  function slab(x0, z0, x1, z1, o = {}) {
    const y = o.y ?? 4, t = o.t ?? 0.35;
    box((x0 + x1) / 2, y - t, (z0 + z1) / 2, Math.abs(x1 - x0), t, Math.abs(z1 - z0), o.color || '#CFC8BA', { kind: o.kind, ao: [0.9, 1], bottom: true });
    if (o.under) hquad(solid, Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), y - t - 0.01, false, o.under, o.underKind);
    floorCollider(x0, z0, x1, z1, y, t);
    ceiling(x0, z0, x1, z1, y - t);
  }

  // Straight stairs: the first step's front edge centre at (x, z), climbing toward heading yaw.
  // o: { y = 0, w = 1.6, n = 12, rise = 0.18, run = 0.3, yaw = 0, color, kind, solid = true }. Returns the top landing point.
  function stairs(x, z, o = {}) {
    const n = o.n ?? 12, rise = o.rise ?? 0.18, run = o.run ?? 0.3, w = o.w ?? 1.6, yaw = o.yaw || 0, y = o.y || 0;
    const fx = Math.sin(yaw), fz = -Math.cos(yaw);
    for (let i = 0; i < n; i++) {
      const cx = x + fx * run * (i + 0.5), cz = z + fz * run * (i + 0.5);
      box(cx, y, cz, w, rise * (i + 1), run, o.color || '#BDB6A8', { yaw, kind: o.kind, ao: [0.8, 1], bottom: false, shade: false });
      if (o.solid !== false) collideBox(cx, cz, w, run, { y: y - 0.5, h: rise * (i + 1) + 0.5, yaw });
    }
    stand(x + (fx * run * n) / 2, y, z + (fz * run * n) / 2, rise * n, w / 2, (run * n) / 2, yaw);
    return { x: x + fx * run * n, z: z + fz * run * n, y: y + rise * n };
  }

  // Railing a -> b: posts, a top rail and a mid rail, or a glass panel. o: { y, h = 1.05, color, glass, post = 1.5 }
  function railing(ax, az, bx, bz, o = {}) {
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, yaw = Math.atan2(dz, dx), h = o.h ?? 1.05, y = o.y || 0;
    const col = o.color || '#3C4146', n = Math.max(1, Math.round(len / (o.post ?? 1.5)));
    box((ax + bx) / 2, y + h - 0.05, (az + bz) / 2, len, 0.05, 0.07, col, { yaw, ao: [1, 1] });
    if (o.glass) glassPane(ax, az, bx, bz, { y, h: h - 0.06, tint: o.tint, solid: false });
    else box((ax + bx) / 2, y + 0.45, (az + bz) / 2, len, 0.03, 0.03, col, { yaw, ao: [1, 1] });
    for (let i = 0; i <= n; i++) box(ax + dx * len * (i / n), y, az + dz * len * (i / n), 0.05, h - 0.05, 0.05, col, { ao: [0.9, 1], bottom: false });
    collideBox((ax + bx) / 2, (az + bz) / 2, len, 0.12, { y, h, yaw, walk: false });
  }

  // Column at (x, z). o: { y = 0, h = 3.6, r = 0.3, sides = 16 (4 = square), color, kind, solid = true }
  function column(x, z, o = {}) {
    cyl(x, o.y || 0, z, o.r ?? 0.3, o.h ?? 3.6, o.color || '#E6E0D4', { sides: o.sides ?? 16, kind: o.kind, ao: [0.8, 1], solid: false });
    if (o.solid !== false) collideCircle(x, z, (o.r ?? 0.3) + 0.02, { y: (o.y || 0) - 0.5, h: (o.h ?? 3.6) + 0.5, walk: false });
  }

  // ------------------------------------------------ furniture (merged into the room mesh)
  function table(x, z, o = {}) {
    const w = o.w ?? 1.6, d = o.d ?? 0.8, h = o.h ?? 0.75, y = o.y || 0, yaw = o.yaw || 0, ps = Math.sin(yaw), pc = Math.cos(yaw);
    box(x, y + h - 0.04, z, w, 0.04, d, o.top || '#C9A878', { yaw, kind: o.kind ?? 'wood', ao: [1, 1], bottom: true });
    for (const [lx, lz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const px = lx * (w / 2 - 0.08), pz = lz * (d / 2 - 0.08);
      box(x + px * pc - pz * ps, y, z + px * ps + pz * pc, 0.05, h - 0.04, 0.05, o.legs || '#3A3D40', { yaw, ao: [0.8, 1], bottom: false, top: false });
    }
    stand(x, y, z, h, w / 2 - 0.25, d / 2 - 0.25, yaw, 0.4, 0.35);
    if (o.solid !== false) collideBox(x, z, w, d, { y, h, yaw });
  }
  function chair(x, z, o = {}) {
    const y = o.y || 0, yaw = o.yaw || 0, ps = Math.sin(yaw), pc = Math.cos(yaw), col = o.color || '#2E4A6B';
    const P = (px, pz) => [x + px * pc - pz * ps, z + px * ps + pz * pc];
    box(x, y + 0.43, z, 0.46, 0.05, 0.44, col, { yaw, ao: [0.9, 1], bottom: true });
    stand(x, y, z, 0.43, 0.06, 0.06, yaw, 0.3, 0.35);
    const [bx, bz] = P(0, 0.2);
    box(bx, y + 0.48, bz, 0.46, 0.42, 0.04, col, { yaw, ao: [0.95, 1], bottom: true });
    for (const [lx, lz] of [[-0.2, -0.18], [0.2, -0.18], [0.2, 0.18], [-0.2, 0.18]]) { const [px, pz] = P(lx, lz); box(px, y, pz, 0.035, 0.43, 0.035, o.legs || '#3A3D40', { ao: [0.8, 1], bottom: false, top: false }); }
  }
  // Shelf unit facing heading yaw (books on the front). o: { y, w = 1.8, d = 0.4, h = 2.1, yaw, color, rows = 5, books = true }
  function shelf(x, z, o = {}) {
    const w = o.w ?? 1.8, d = o.d ?? 0.4, h = o.h ?? 2.1, y = o.y || 0, yaw = o.yaw || 0, rows = o.rows ?? 5, col = o.color || '#8A6A48';
    const ps = Math.sin(yaw), pc = Math.cos(yaw), P = (px, pz) => [x + px * pc - pz * ps, z + px * ps + pz * pc];
    box(x, y, z, w, h, d, col, { yaw, kind: 'wood', ao: [0.75, 1], bottom: false });
    if (o.books !== false) {
      const fx = Math.sin(yaw), fz = -Math.cos(yaw), [ax, az] = P(-w / 2 + 0.04, -d / 2 - 0.005), [bx, bz] = P(w / 2 - 0.04, -d / 2 - 0.005), rh = (h - 0.16) / rows;
      for (let r = 0; r < rows; r++) {
        const y0 = y + 0.1 + r * rh;
        vquad(solid, ax, az, bx, bz, y0, y0 + rh - 0.03, fx, fz, col, 'books', [1, 1], [0, 0, w - 0.08, 0, w - 0.08, 1, 0, 1]);
      }
    }
    if (o.solid !== false) collideBox(x, z, w, d, { y, h, yaw, walk: false });
  }

  // Ceiling light panel (facing down) centred at (x, z), at height y. o: { y, w = 1.2, d = 0.6, color }
  function light(x, z, o = {}) {
    const w = o.w ?? 1.2, d = o.d ?? 0.6;
    hquad(solid, x - w / 2, z - d / 2, x + w / 2, z + d / 2, o.y ?? 3.5, false, o.color || '#FFF1D6', 'light');
  }

  // Window a -> b showing today's sky (both faces, or o.face = [nx, nz] for one). o: { y = 0.9, h = 1.8, pane = 1.2, rows = 1 }
  function window_(ax, az, bx, bz, o = {}) {
    const len = Math.hypot(bx - ax, bz - az), cols = Math.max(1, Math.round(len / (o.pane ?? 1.2))), rows = o.rows ?? 1, y = o.y ?? 0.9, h = o.h ?? 1.8;
    const uv = [0, 0, cols, 0, cols, rows, 0, rows];
    const fs = o.face ? [o.face] : [[-(bz - az), bx - ax], [bz - az, -(bx - ax)]];
    for (const [nx, nz] of fs) vquad(solid, ax, az, bx, bz, y, y + h, nx, nz, o.frame || '#3A3F44', 'window', [1, 1], uv);
  }

  // Glass a -> b (drawn in the glass mesh, both faces). o: { y, h = 2.6, tint, solid = true }
  function glassPane(ax, az, bx, bz, o = {}) {
    const y = o.y || 0, h = o.h ?? 2.6;
    vquad(glass, ax, az, bx, bz, y, y + h, -(bz - az), bx - ax, o.tint || '#BFD8DE', 'plain');
    if (o.solid !== false) {
      const len = Math.hypot(bx - ax, bz - az);
      collideBox((ax + bx) / 2, (az + bz) / 2, len, 0.1, { y, h, yaw: Math.atan2(bz - az, bx - ax), walk: false });
    }
  }

  // ------------------------------------------------ signs: one canvas atlas for the room
  const AW = 1024, AH = 1024;
  let atlas = null, g2 = null;   // made by the first sign
  let ax0 = 0, ay0 = 0, rowH = 0;
  // Sign centred at (x, y, z) facing heading yaw. Generic text only (no logos). o: { yaw, w = 2, h = 0.5, bg, fg, glow, font }
  function sign(text, x, y, z, o = {}) {
    const w = o.w ?? 2, h = o.h ?? 0.5, ph = 96, pw = Math.min(AW, Math.round((ph * w) / h));
    if (ax0 + pw > AW) { ax0 = 0; ay0 += rowH; rowH = 0; }
    if (ay0 + ph > AH) { console.warn(`interior ${key}: sign atlas full, "${text}" skipped`); return; }
    if (!atlas) { atlas = document.createElement('canvas'); atlas.width = AW; atlas.height = AH; g2 = atlas.getContext('2d'); }
    const px = ax0, py = ay0;
    ax0 += pw; rowH = Math.max(rowH, ph);
    g2.fillStyle = o.bg || '#003057'; g2.fillRect(px, py, pw, ph);
    g2.fillStyle = o.fg || '#FFFFFF';
    let fs = 60;
    g2.font = o.font || `600 ${fs}px system-ui, sans-serif`;
    if (!o.font) while (fs > 16 && g2.measureText(text).width > pw * 0.88) g2.font = `600 ${(fs -= 4)}px system-ui, sans-serif`;
    g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.fillText(text, px + pw / 2, py + ph / 2 + 2);
    const u0 = px / AW, u1 = (px + pw) / AW, v0 = 1 - (py + ph) / AH, v1 = 1 - py / AH;
    const yaw = o.yaw || 0, nx = Math.sin(yaw), nz = -Math.cos(yaw), rx = nz, rz = -nx, hw = w / 2;
    vquad(solid, x - rx * hw, z - rz * hw, x + rx * hw, z + rz * hw, y - h / 2, y + h / 2, nx, nz, '#FFFFFF', o.glow ? 'glowsign' : 'sign', [1, 1], [u0, v0, u1, v0, u1, v1, u0, v1]);
  }

  // ------------------------------------------------ contact shadows: soft dark quads round what stands on a floor
  // Each one is cut to the floor plates it lies on, 1.8 cm up (over the rugs), so none hangs out over an edge.
  function cut(poly, i, s, v) {   // the part of a polygon of [x, z] with s * (coordinate i) >= s * v
    const out = [];
    poly.forEach((a, n) => {
      const b = poly[(n + 1) % poly.length], da = s * (a[i] - v), db = s * (b[i] - v);
      if (da >= 0) out.push(a);
      if (da >= 0 !== db >= 0) out.push([a[0] + ((b[0] - a[0]) * da) / (da - db), a[1] + ((b[1] - a[1]) * da) / (da - db)]);
    });
    return out;
  }
  function contacts() {
    for (const [x, y, z, h, hw, hd, yaw, e, k] of stands) for (const [x0, z0, x1, z1, fy] of floors) {
      if (y > fy + 0.03 || y + h < fy + 0.12) continue;
      const ps = Math.sin(yaw), pc = Math.cos(yaw);
      let p = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [x + a * (hw + e) * pc - b * (hd + e) * ps, z + a * (hw + e) * ps + b * (hd + e) * pc]);
      p = cut(cut(cut(cut(p, 0, 1, x0), 0, -1, x1), 1, 1, z0), 1, -1, z1);
      for (let i = 2; i < p.length; i++) for (const [a, b] of [p[0], p[i - 1], p[i]]) {
        glass.p.push(a, fy + 0.018, b); glass.n.push(0, 1, 0); glass.c.push(hw, hd, e); glass.k.push(20 + k);
        glass.uv.push((a - x) * pc + (b - z) * ps, (b - z) * pc - (a - x) * ps);
      }
    }
  }

  // ------------------------------------------------ finish: one opaque mesh (+ one glass mesh), placed in the world
  function geometry(b) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.setAttribute('aKind', new THREE.Float32BufferAttribute(b.k, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
  function finish() {
    contacts();
    const group = new THREE.Group();
    group.name = `interior:${key}`;
    group.position.set(origin.x, origin.y, origin.z);
    group.rotation.y = rot;
    const tex = atlas && new THREE.CanvasTexture(atlas);
    if (tex) { tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; }
    const mat = ctx.look.litMaterial({ vertexColors: true, vertexPars: VPARS, vertexMain: VMAIN, fragmentPars: FPARS, fragmentMain: FMAIN, uniforms: { uAtlas: { value: tex } } });
    const bounds = new THREE.Box3();
    if (solid.p.length) { const g = geometry(solid); bounds.union(g.boundingBox); group.add(new THREE.Mesh(g, mat)); }
    if (glass.p.length) {
      const gm = ctx.look.litMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexPars: 'attribute float aKind; varying float vKind; varying vec2 vUv2;', vertexMain: 'vKind = aKind; vUv2 = uv;',
        fragmentPars: 'varying float vKind; varying vec2 vUv2;', fragmentMain: GLASS_MAIN });
      const g = geometry(glass); bounds.union(g.boundingBox);
      const m = new THREE.Mesh(g, gm); m.renderOrder = 1; group.add(m);
    }
    const tris = (solid.p.length + glass.p.length) / 9;
    solid.p = solid.n = solid.c = solid.uv = solid.k = glass.p = glass.n = glass.c = glass.uv = glass.k = null;
    return { group, colliders, ceilingAt, bounds, tris };
  }

  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };   // seeded: rooms build the same every time

  return {
    KINDS, origin, toWorld, toLocal, rand, lin,
    quad: (a, b, c, d, n, color, kind, ao, uv) => quad(solid, a, b, c, d, n, color, kind, ao, uv),
    box, cyl, add, room, wall, slab, stairs, railing, column, table, chair, shelf, light, sign,
    window: window_, glass: glassPane, ceiling,
    collider: { ring: collideRing, box: collideBox, circle: collideCircle, floor: floorCollider },
    finish,
  };
}
