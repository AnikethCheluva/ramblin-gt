// Midtown skyline icons (research/skyline.md, photos viewed there). Seen from campus at 1.0-1.9 km, so the
// silhouettes, crowns and colours are modelled and the window grids are painted in one facade shader.
// - One Atlantic Center: pink granite shaft, gothic arched crown with pinnacles, copper pyramid, gold lantern.
// - Promenade II: tan art-deco ziggurat crown with lit setback ledges and a steel spire.
// - 1180 Peachtree (Symphony Tower): blue-silver glass slab, the two glass "sail" fins above the roof.
// - Google / 1105 West Peachtree: white X-braced exoskeleton over teal glass (no letters: the real "G" is a logo).
// - Four Seasons / GLG Grand: pink granite shaft between two wings, slate hip caps (OSM tower parts were never baked).
// - Tower Square (ex-AT&T Midtown Center): cream precast slab with notched corners, the nearest 200 m tower.
// - 1072 West Peachtree (2026): blue glass shaft on a beige office block over a blank stone parking base.
// - Federal Reserve Bank of Atlanta: white marble block, pier loggia and the old bank's free-standing columns.
// This file also exports the geometry kit and facade material that skyline_downtown.js uses.

export const meta = {
  key: 'skyline',
  name: 'Midtown skyline',
  osmIds: [
    'w39450314',     // One Atlantic Center
    'w269637575',    // Promenade II
    'w885660351',    // 1180 Peachtree
    'w1427404721',   // 1105 West Peachtree office tower part (Google); the rest of the block stays procedural
    'w269843469',    // Four Seasons outline (+ its podium part); tower parts below are not baked yet
    'w1451185775', 'w1451185776', 'w1451185777', 'w1453256511',
    'w26800371',     // Tower Square
    'w1464967906', 'w1464967895', 'w1464967904', 'w1464967905',   // 1072 West Peachtree outline + parts
    'w28979077',     // Federal Reserve Bank of Atlanta outline (its parts go with it and are rebuilt here)
  ],
  keepNames: true,
  anchor: [1010, -1300],
  facts: [
    'One Atlantic Center, 250 m, copper pyramid (1987)',
    'Promenade II 211 m, 1180 Peachtree 200 m',
    'Google Atlanta at 1105 West Peachtree (2021)',
    'Tower Square, 206 m, 1 km east of Tech Green',
  ],
};

// Surface kinds painted by the facade shader.
export const K = { PLAIN: 0, STONE: 1, GLASS: 2, BAND: 3, GOOG: 4, ROOF: 5, LIT: 6, LED: 7, COPPER: 8, WARM: 9, ARCH: 10 };

export const rect = (x0, x1, z0, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];
export function circle(cx, cz, r, n = 24) {
  const o = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; o.push(cx + r * Math.cos(t), cz + r * Math.sin(t)); }
  return o;
}
// Signed-area orientation (AGENTS.md): outer rings positive. OSM rings copied by hand may come either way.
export function ccw(r) {
  let a = 0;
  const n = r.length / 2;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += r[i * 2] * r[j * 2 + 1] - r[j * 2] * r[i * 2 + 1]; }
  if (a >= 0) return r;
  const o = [];
  for (let i = n - 1; i >= 0; i--) o.push(r[i * 2], r[i * 2 + 1]);
  return o;
}
export function centroid(r) {
  let x = 0, z = 0;
  for (let i = 0; i < r.length; i += 2) { x += r[i]; z += r[i + 1]; }
  return [x / (r.length / 2), z / (r.length / 2)];
}
export function scaleR(r, s, c = centroid(r)) {
  const o = [];
  for (let i = 0; i < r.length; i += 2) o.push(c[0] + (r[i] - c[0]) * s, c[1] + (r[i + 1] - c[1]) * s);
  return o;
}
// Local ring (x east, z south about 0) turned by compass heading h and moved to (cx, cz).
export function place(r, cx, cz, h) {
  const c = Math.cos(h), s = Math.sin(h), o = [];
  for (let i = 0; i < r.length; i += 2) o.push(cx + r[i] * c - r[i + 1] * s, cz + r[i] * s + r[i + 1] * c);
  return o;
}

// Geometry kit: one merged buffer, colours as sRGB (linearised in the shader), aW = (u, v, kind, seed),
// u = metres along the surface, v = metres above the building's pad.
export function kit(ctx) {
  const { THREE } = ctx;
  const P = [], N = [], C = [], A = [], I = [];
  let nv = 0, col = [1, 1, 1], kind = 0, seed = 0, pad = 0;
  const style = (k, hex, s = 0) => { kind = k; seed = s; col = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16) / 255); };
  const vx = (p, n, u, v) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(...col); A.push(u, v, kind, seed); return nv++; };
  // quad p0..p3 (around), facing n; uv per corner
  function quad(p, n, uv) {
    const b = nv;
    for (let i = 0; i < 4; i++) vx(p[i], n, uv[i][0], uv[i][1]);
    const ax = p[1][0] - p[0][0], ay = p[1][1] - p[0][1], az = p[1][2] - p[0][2];
    const bx = p[2][0] - p[0][0], by = p[2][1] - p[0][1], bz = p[2][2] - p[0][2];
    const d = (ay * bz - az * by) * n[0] + (az * bx - ax * bz) * n[1] + (ax * by - ay * bx) * n[2];
    if (d >= 0) I.push(b, b + 1, b + 2, b, b + 2, b + 3); else I.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  // side faces between ring ra at y0 and ring rb at y1 (same vertex count); a pyramid is rb shrunk to a point
  function loft(ra, y0, rb, y1, u0 = 0) {
    const n = ra.length / 2;
    let u = u0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const a = [ra[i * 2], y0, ra[i * 2 + 1]], b = [ra[j * 2], y0, ra[j * 2 + 1]];
      const c = [rb[j * 2], y1, rb[j * 2 + 1]], d = [rb[i * 2], y1, rb[i * 2 + 1]];
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      if (len < 0.01) continue;
      // outward normal: (c - a) x (b - a), falling back to the plan normal
      const ex = c[0] - a[0], ey = c[1] - a[1], ez = c[2] - a[2], fx = b[0] - a[0], fz = b[2] - a[2];
      let nx = ey * fz, ny = ez * fx - ex * fz, nz = -ey * fx;
      const l = Math.hypot(nx, ny, nz);
      if (l < 1e-6) { nx = fz / len; ny = 0; nz = -fx / len; } else { nx /= l; ny /= l; nz /= l; }
      quad([a, b, c, d], [nx, ny, nz], [[u, y0 - pad], [u + len, y0 - pad], [u + len, y1 - pad], [u, y1 - pad]]);
      u += len;
    }
    return u;
  }
  const walls = (r, y0, y1) => loft(r, y0, r, y1);
  function cap(r, y, up = true, holes = []) {
    const v2 = (q) => { const o = []; for (let i = 0; i < q.length; i += 2) o.push(new THREE.Vector2(q[i], q[i + 1])); return o; };
    const pts = v2(r), hs = holes.map(v2);
    const b = nv, n = [0, up ? 1 : -1, 0];
    for (const p of pts.concat(...hs)) vx([p.x, y, p.y], n, p.x, p.y);
    for (const t of THREE.ShapeUtils.triangulateShape(pts, hs)) {
      const [i0, i1, i2] = [b + t[0], b + t[1], b + t[2]];
      const ux = P[i1 * 3] - P[i0 * 3], uz = P[i1 * 3 + 2] - P[i0 * 3 + 2], wx = P[i2 * 3] - P[i0 * 3], wz = P[i2 * 3 + 2] - P[i0 * 3 + 2];
      if ((uz * wx - ux * wz > 0) === up) I.push(i0, i1, i2); else I.push(i0, i2, i1);
    }
  }
  const box = (r, y0, y1) => { walls(r, y0, y1); cap(r, y1); };
  const pyramid = (r, y0, y1) => loft(r, y0, scaleR(r, 0), y1);
  // square tube a -> b (no end caps), width w
  function beam(a, b, w, u0 = 0) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d);
    d[0] /= L; d[1] /= L; d[2] /= L;
    const up = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const nrm = (p) => { const l = Math.hypot(...p); return [p[0] / l, p[1] / l, p[2] / l]; };
    const e1 = nrm(cr(d, up)), e2 = nrm(cr(d, e1)), h = w / 2;
    const o = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([s, t]) => [h * (s * e1[0] + t * e2[0]), h * (s * e1[1] + t * e2[1]), h * (s * e1[2] + t * e2[2])]);
    for (let m = 0; m < 4; m++) {
      const p = o[m], q = o[(m + 1) % 4], n = nrm([p[0] + q[0], p[1] + q[1], p[2] + q[2]]);
      const P0 = [a[0] + p[0], a[1] + p[1], a[2] + p[2]], P1 = [a[0] + q[0], a[1] + q[1], a[2] + q[2]];
      const P2 = [b[0] + q[0], b[1] + q[1], b[2] + q[2]], P3 = [b[0] + p[0], b[1] + p[1], b[2] + p[2]];
      quad([P0, P1, P2, P3], n, [[u0, P0[1] - pad], [u0 + w, P1[1] - pad], [u0 + L, P2[1] - pad], [u0 + L, P3[1] - pad]]);
    }
  }
  // flat two-sided panel a -> b (plan), heights y0 .. y1a at a / y1b at b
  function fin(a, b, y0, y1a, y1b, t = 0.3) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = dz / l * t, nz = -dx / l * t;
    for (const s of [1, -1]) {
      const n = [s * nx / t, 0, s * nz / t], ox = s * nx, oz = s * nz;
      quad([[a[0] + ox, y0, a[1] + oz], [b[0] + ox, y0, b[1] + oz], [b[0] + ox, y1b, b[1] + oz], [a[0] + ox, y1a, a[1] + oz]], n,
        [[0, y0 - pad], [l, y0 - pad], [l, y1b - pad], [0, y1a - pad]]);
    }
  }
  // seat a building on its own ground: pad = median terrain under the ring, returns a base below the lowest point
  function seat(r) { const s = ctx.terrain.ringStats(new Float32Array(r)); pad = s.median; return s.min - 2.5; }
  const Y = (h) => pad + h;
  function mesh(name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('aW', new THREE.Float32BufferAttribute(A, 4));
    g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, facadeMaterial(ctx));
    m.name = name;
    m.matrixAutoUpdate = false;
    return m;
  }
  const collide = (key) => (r, top, bottom, id) => ctx.collide.addPolygon(new Float32Array(r), { top, bottom, id: `${key}:${id}` });
  return { style, quad, loft, walls, cap, box, pyramid, beam, fin, seat, Y, mesh, collide, get pad() { return pad; } };
}

// ------------------------------------------------------------------ the shared facade material
let MAT = null;
export function facadeMaterial(ctx) {
  if (MAT) return MAT;
  MAT = ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aW; varying vec4 vW;',
    vertexMain: 'vW = aW; vColor = pow(vColor, vec3(2.2));',
    fragmentPars: /* glsl */ `
varying vec4 vW;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
vec3 sky(float v) { return mix(uHorizon, uSkyMid, clamp(v / 220.0, 0.0, 1.0)); }`,
    fragmentMain: /* glsl */ `
float u = vW.x, v = vW.y, seed = vW.w;
int k = int(vW.z + 0.5);
float au = max(fwidth(u), 1e-4), av = max(fwidth(v), 1e-4);
float winM = 0.0, avgW = 0.0, litShare = 0.4, glow = 1.0;
vec2 cell = vec2(0.0);
vec3 wallC = vColor;
if (k == 1) {
  // ---- stone / precast piers with dark windows (granite towers)
  float bw = 3.0, fh = 3.9;
  float fx = fract(u / bw) * bw, fy = fract(v / fh) * fh;
  cell = vec2(floor(u / bw) + floor(seed * 211.0), floor(v / fh));
  vec3 glass = vec3(0.03, 0.036, 0.046) * (0.8 + 0.5 * hash2(cell)) + sky(v) * 0.09;
  float win = inside(fx, 0.8, bw - 0.8, au) * inside(fy, 1.1, fh - 0.45, av);
  vec3 stone = wallC * (0.92 + 0.1 * vnoise(vec2(u * 0.2, v * 0.1) + seed * 40.0));
  float fine = smoothstep(1.2, 3.5, min(bw / au, fh / av));
  avgW = 0.37;
  albedo = mix(mix(stone, glass, avgW * 0.85), mix(stone, glass, win), fine);
  winM = win;
} else if (k == 2 || k == 9) {
  // ---- curtain wall: reflective glass, mullions every 1.5 m, floor lines; WARM = dense lit band (restaurants)
  float fh = 3.7, bw = 1.5, fy = fract(v / fh) * fh;
  cell = vec2(floor(u / 4.5) + floor(seed * 97.0), floor(v / fh));
  float refl = 0.75 + 0.4 * vnoise(vec2(u * 0.06 + seed * 30.0, v * 0.012));
  vec3 glass = wallC * refl + sky(v) * 0.06;
  float mull = thin(abs(fract(u / bw + 0.5) - 0.5) * bw, 0.05, au);
  float fl = thin(abs(fy - 0.15), 0.14, av);
  float fine = smoothstep(1.0, 3.5, bw / au);
  albedo = mix(mix(glass, vec3(0.45, 0.48, 0.5), 0.1), mix(glass, vec3(0.45, 0.48, 0.5), max(mull * 0.6, fl * 0.55)), fine);
  winM = inside(fy, 0.4, fh - 0.3, av) * (1.0 - mull);
  avgW = 0.8; litShare = k == 9 ? 0.9 : 0.35; glow = k == 9 ? 1.6 : 0.8;
} else if (k == 3) {
  // ---- precast with continuous ribbon windows and balcony rails
  float fh = 3.0, fy = fract(v / fh) * fh;
  cell = vec2(floor(u / 3.6) + floor(seed * 131.0), floor(v / fh));
  float win = inside(fy, 0.9, 2.45, av);
  float mull = thin(abs(fract(u / 1.8 + 0.5) - 0.5) * 1.8, 0.1, au);
  vec3 glass = vec3(0.03, 0.035, 0.045) + sky(v) * 0.08;
  float fine = smoothstep(1.2, 3.5, fh / av);
  avgW = 0.45;
  albedo = mix(mix(wallC, glass, avgW * 0.8), mix(wallC, glass, win * (1.0 - mull)), fine);
  winM = win * (1.0 - mull);
} else if (k == 4) {
  // ---- Google exoskeleton plane (1 m outside the glass): 3 bays per face, rings every 24.5 m, X braces in the
  //      outer bays. Up close the gaps are cut out; far away the plane is the average of frame and glass.
  float W = seed, bw = W / 3.0, hh = 24.5, y = v - 9.0;
  float bi = floor(u / bw), fx = u - bi * bw, fy = y - floor(y / hh) * hh;
  float colm = thin(min(fx, bw - fx), 0.65, au);
  float ring = thin(min(fy, hh - fy), 0.55, av) * step(0.0, y);
  float L = sqrt(bw * bw + hh * hh);
  float d1 = abs(fx * hh - fy * bw) / L, d2 = abs(fx * hh - (hh - fy) * bw) / L;
  float xb = (abs(bi - 1.0) > 0.5 && y > 0.0) ? thin(min(d1, d2), 0.45, max(au, av)) : 0.0;
  float fr = max(max(colm, ring), xb);
  float fine = 1.0 - smoothstep(350.0, 600.0, distance(vWorld, uCamPos));   // by distance: fwidth blows up edge-on
  if (fr < 0.5 && fine > 0.5) discard;
  vec3 glassC = vec3(0.05, 0.12, 0.12) + sky(v) * 0.05;
  albedo = mix(mix(glassC, wallC, 0.28), wallC, fine);
  cell = vec2(floor(u / 3.0), floor(v / 4.0));
  avgW = 0.6 * (1.0 - fine); winM = 0.0; litShare = 0.45;
} else if (k == 5) {
  albedo = wallC * (0.88 + 0.18 * fbm3(vWorld.xz * 0.15 + seed * 40.0));
} else if (k == 6) {
  // ---- floodlit crown / lamp: seed = night intensity
  albedo = wallC * (0.93 + 0.1 * vnoise(vWorld.xz * 0.3 + vWorld.y * 0.2));
  emissive += wallC * seed * uNight;
} else if (k == 7) {
  // ---- SkyView LEDs: white by day, slowly cycling colours along the rim at night
  albedo = wallC;
  vec3 c = 0.55 + 0.45 * cos(6.2832 * (uTime * 0.025 + u * 0.006 + vec3(0.0, 0.33, 0.67)));
  emissive += mix(c, vec3(0.55, 0.75, 1.0), 0.35) * 1.1 * uNight;
} else if (k == 8) {
  // ---- copper roof: standing seams, floodlit from below at night
  float seam = smoothstep(0.3, 0.9, abs(fract(u / 1.2) - 0.5) * 2.0) * min(1.0, 0.06 / au);
  albedo = wallC * (0.85 + 0.2 * seam + 0.1 * vnoise(vec2(u * 0.1, v * 0.2)));
  emissive += vec3(0.85, 0.75, 0.5) * wallC * 2.2 * smoothstep(seed + 32.0, seed, v) * uNight;
} else if (k == 10) {
  // ---- gothic crown: tall pointed arches between piers; seed = base height above pad; floodlit at night
  float bw = 4.4, fx = fract(u / bw) * bw, y = v - seed;
  float top = 27.0 - 1.4 * abs(fx - bw * 0.5);
  float win = inside(fx, 1.1, bw - 1.1, au) * inside(y, 3.0, top, av);
  vec3 glass = vec3(0.035, 0.04, 0.05) + sky(v) * 0.1;
  float fine = smoothstep(1.2, 3.5, bw / au);
  albedo = mix(mix(wallC, glass, 0.38), mix(wallC, glass, win), fine);
  emissive += wallC * 0.3 * uNight;
} else {
  albedo = wallC * (0.93 + 0.12 * vnoise(vWorld.xz * 0.3 + vWorld.y * 0.2));
}
// night: a share of windows lit warm; far away a dim average
if (avgW > 0.0) {
  float lit = step(hash2b(cell * 1.37 + 11.0), litShare);
  float hw = hash2(cell + 7.0);
  vec3 wc = mix(vec3(1.0, 0.55, 0.24), vec3(1.0, 0.76, 0.47), hw) * (0.4 + 0.4 * hash2(cell + 23.0));
  float fineN = smoothstep(1.2, 3.5, min(3.0 / au, 3.2 / av));
  emissive += wc * glow * mix(litShare * 0.45 * avgW, lit * winM, fineN) * uNight;
}`,
  });
  return MAT;
}

// ------------------------------------------------------------------ Midtown
export async function build(ctx) {
  const { THREE } = ctx;
  const W = (id) => ctx.world.byId && ctx.world.byId.get(id);
  const ring = (id) => { const b = W(id); return b ? Array.from(b.ring) : null; };
  const k = kit(ctx), { style, walls, cap, box, pyramid, loft, beam, fin, seat, Y } = k;
  const poly = k.collide('skyline');

  // ============================================================ One Atlantic Center (250 m to the finial)
  {
    const r = ring('w39450314');
    if (r) {
      const yb = seat(r), cx = 921.8, cz = -1373.3;
      style(K.STONE, '#C9A497', 0.11); walls(r, yb, Y(175));
      style(K.ARCH, '#C9A497', 175); walls(r, Y(175), Y(207));
      style(K.STONE, '#BE9789', 0.12); walls(r, Y(207), Y(210));
      style(K.ROOF, '#8E8A84'); cap(r, Y(209.6));
      // pinnacles on the chamfered corners and the face centres
      style(K.STONE, '#D1AD9F', 0.4);
      for (const [x, z, s] of [[943.4, -1394.7, 3], [943.2, -1352.1, 3], [900.2, -1352, 3], [900.3, -1394.8, 3],
        [921.8, -1398, 2.2], [946.8, -1373.3, 2.2], [921.8, -1348.6, 2.2], [896.8, -1373.3, 2.2]]) {
        const q = rect(x - s / 2, x + s / 2, z - s / 2, z + s / 2);
        walls(q, Y(209), Y(214)); pyramid(q, Y(214), Y(220));
      }
      // copper pyramid, gold lantern and spike
      const sq = (h) => rect(cx - h, cx + h, cz - h, cz + h);
      style(K.COPPER, '#4F8C84', 207); loft(sq(19), Y(209.6), sq(2.6), Y(237.5));
      style(K.LIT, '#D6AE3A', 1.2); box(sq(2.2), Y(237.5), Y(242)); pyramid(sq(1.6), Y(242), Y(250));
      poly(r, Y(210), yb, 'one-atlantic');
    }
  }

  // ============================================================ Promenade II (211 m with the spire)
  {
    const r = ring('w269637575');
    if (r) {
      const yb = seat(r), cx = 1128, cz = -1460.5, H = -45.5 * Math.PI / 180;
      style(K.STONE, '#CBBBA1', 0.27); walls(r, yb, Y(150));
      style(K.ROOF, '#C9BEA9'); cap(r, Y(150));
      // wide dark grey-violet glass central bays between the tan piers
      style(K.GLASS, '#5A5F6E', 0.3);
      for (let j = 0; j < r.length; j += 2) {
        const ax = r[j], az = r[j + 1], bx = r[(j + 2) % r.length], bz = r[(j + 3) % r.length], L = Math.hypot(bx - ax, bz - az);
        if (L < 25) continue;
        const nx = (bz - az) / L, nz = -(bx - ax) / L, p = (t, yy) => [ax + (bx - ax) * t + nx * 0.2, yy, az + (bz - az) * t + nz * 0.2];
        k.quad([p(0.3, yb + 6), p(0.7, yb + 6), p(0.7, Y(149)), p(0.3, Y(149))], [nx, 0, nz], [[0, yb + 6 - k.pad], [L * 0.4, yb + 6 - k.pad], [L * 0.4, 149], [0, 149]]);
      }
      // ziggurat: tiers stepping in on both axes (width across, length along the 135 deg axis)
      let y = Y(150);
      for (const [w, l, h] of [[34, 48, 156], [30, 42, 162], [26, 36, 168], [21, 30, 174], [16, 24, 180], [12, 18, 185], [8, 12, 190]]) {
        const t = place(rect(-w / 2, w / 2, -l / 2, l / 2), cx, cz, H);
        style(K.STONE, '#CBBBA1', 0.27); walls(t, y, Y(h - 0.8));
        style(K.LIT, '#E6DAC3', 0.55); walls(t, Y(h - 0.8), Y(h));   // light trim cap, lit at night
        style(K.ROOF, '#D2C6B0'); cap(t, Y(h));
        y = Y(h);
      }
      style(K.LIT, '#E6DAC3', 0.9); box(place(rect(-2.5, 2.5, -2.5, 2.5), cx, cz, H), y, Y(196));
      style(K.PLAIN, '#C8CCD0'); pyramid(place(rect(-1.4, 1.4, -1.4, 1.4), cx, cz, H), Y(196), Y(210.6));
      poly(r, Y(150), yb, 'promenade-ii');
    }
  }

  // ============================================================ 1180 Peachtree (200 m, glass sail fins)
  {
    const r = ring('w885660351');
    if (r) {
      const yb = seat(r);
      // the ring's rounded west end (x < 1172.6) is the low lobby; the rest is the slab
      const slab = [], lobby = [];
      const n = r.length / 2;
      for (let i = 0; i < n; i++) {
        const x = r[i * 2], z = r[i * 2 + 1];
        if (x > 1171.5) slab.push(x, z);
        if (x < 1172.6) lobby.push(x, z);
      }
      style(K.GLASS, '#7F9BB3', 0.41); walls(slab, yb, Y(200));
      style(K.ROOF, '#8F8E88'); cap(slab, Y(200));
      style(K.GLASS, '#6F8CA3', 0.66); box(ccw(lobby), yb, Y(18));
      // fins: the long faces carried up above the roof, sweeping to a point (north peaks east, south peaks west)
      style(K.LIT, '#A9C4DA', 0.55);
      const S = 6;
      for (let i = 0; i < S; i++) {
        const t0 = i / S, t1 = (i + 1) / S, xa = 1172.5 + 101 * t0, xb = 1172.5 + 101 * t1, f = (t) => Y(201.5 + 17 * t * t);
        fin([xa, -1338.4], [xb, -1338.4], Y(197), f(t0), f(t1));
        fin([xb, -1373.9], [xa, -1373.9], Y(197), f(1 - t1), f(1 - t0));
      }
      poly(slab, Y(200), yb, '1180-slab');
      poly(lobby, Y(18), yb, '1180-lobby');
    }
  }

  // ============================================================ Google: 1105 West Peachtree office tower
  {
    const r = ring('w1427404721');
    if (r) {
      const yb = seat(r);
      style(K.GLASS, '#3F6A6A', 0.83); walls(r, yb, Y(129));
      style(K.ROOF, '#9A9C98'); cap(r, Y(129));
      // exoskeleton planes on the bbox, 0.8 m out
      const x0 = 892.5, x1 = 945.5, z0 = -1164.7, z1 = -1109.0, c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      for (let i = 0; i < 4; i++) {
        const a = c[i], b = c[(i + 1) % 4], w = Math.hypot(b[0] - a[0], b[1] - a[1]);
        style(K.GOOG, '#D9DCDC', w);
        k.quad([[a[0], yb, a[1]], [b[0], yb, b[1]], [b[0], Y(133), b[1]], [a[0], Y(133), a[1]]],
          [(b[1] - a[1]) / w, 0, -(b[0] - a[0]) / w], [[0, yb - k.pad], [w, yb - k.pad], [w, 133], [0, 133]]);
        // the frame posts poke above the roof
        style(K.PLAIN, '#DADDDD');
        for (const t of [0, 1 / 3, 2 / 3]) {
          const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
          beam([x, Y(127), z], [x, Y(135.5), z], 1.5);
        }
      }
      // the frame's top ring beam behind the posts, seen against the sky
      style(K.PLAIN, '#DADDDD');
      for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; beam([a[0], Y(132.4), a[1]], [b[0], Y(132.4), b[1]], 1.3); }
    }
  }

  // ============================================================ Four Seasons / GLG Grand (186 m)
  {
    const r = ring('w269843469');
    if (r) {
      const yb = seat(r);
      style(K.STONE, '#C7A090', 0.52); box(r, yb, Y(16.8));
      const shaft = rect(1099, 1117, -1299, -1268);
      style(K.STONE, '#C7A090', 0.53); walls(shaft, Y(16.8), Y(172));
      style(K.ROOF, '#4C5560'); loft(shaft, Y(172), rect(1107.6, 1108.4, -1290, -1277), Y(186));
      for (const w of [rect(1086, 1099, -1296, -1271), rect(1117, 1130, -1296, -1271)]) {
        style(K.STONE, '#C7A090', 0.6); walls(w, Y(16.8), Y(165));
        style(K.ROOF, '#4C5560'); loft(w, Y(165), scaleR(w, 0.25), Y(177));
      }
      poly(r, Y(16.8), yb, 'four-seasons-podium');
      poly(rect(1086, 1130, -1299, -1268), Y(186), Y(16.8), 'four-seasons-tower');
    }
  }

  // ============================================================ Tower Square (206 m)
  {
    const r = ring('w26800371');
    if (r) {
      const yb = seat(r);
      style(K.STONE, '#DCD5C4', 0.31); walls(r, yb, Y(204.5));
      style(K.PLAIN, '#E4DED0'); walls(r, Y(204.5), Y(206.4));
      style(K.ROOF, '#9A968C'); cap(r, Y(206));
      style(K.PLAIN, '#C9C3B4'); box([980, 196, 1010, 198.5, 1008, 224, 978, 221.5], Y(206), Y(212));
      poly(r, Y(206.4), yb, 'tower-square');
    }
  }

  // ============================================================ 1072 West Peachtree (228.3 m, 60 floors, 2026)
  // Blank stone parking base, beige precast office block with punched windows, blue glass shaft with a dark balcony
  // slot up the east face, a glass parapet screen hiding the roof (research/skyline.md section 14).
  {
    const base = ring('w1464967895'), office = ring('w1464967905'), tw = ring('w1464967904');
    if (base && office && tw) {
      const yb = seat(base);
      style(K.PLAIN, '#B9B1A2'); walls(base, yb, Y(39));
      style(K.ROOF, '#8F8E88'); cap(base, Y(39));
      style(K.STONE, '#C8BCA6', 0.71); walls(office, Y(39), Y(76.5));
      style(K.ROOF, '#9A968C'); cap(office, Y(76.5));
      style(K.GLASS, '#4A6E94', 0.72); walls(tw, Y(76.5), Y(223.5));
      style(K.GLASS, '#6F8FB0', 0.73); walls(tw, Y(223.5), Y(228.3));
      style(K.ROOF, '#8F8E88'); cap(tw, Y(228.3));   // level with the parapet top and the collider
      style(K.BAND, '#7E858C', 0.74);
      const sx = 863.0 + 0.15, z0 = -1056.5, z1 = -1052.5, y0 = Y(78), y1 = Y(222);
      k.quad([[sx, y0, z0], [sx, y0, z1], [sx, y1, z1], [sx, y1, z0]], [1, 0, 0], [[0, 78], [4, 78], [4, 222], [0, 222]]);
      poly(base, Y(39), yb, '1072-base');
      poly(office, Y(76.5), Y(39), '1072-office');
      poly(tw, Y(228.3), Y(76.5), '1072-tower');
    }
  }

  // ============================================================ Federal Reserve Bank of Atlanta (2001)
  // White Georgia marble, 10 storeys with deep punched windows and a chamfered corner tower; along Peachtree a
  // two-storey loggia of square piers, and in front of it a free-standing row of Corinthian columns from the old bank
  // (photo Federal_Reserve_Bank_Building__Atlanta___Sept_2023.jpg). Every OSM part is rebuilt from its ring.
  {
    const r = ring('w28979077');
    if (r) {
      const yb = seat(r);
      for (const b of ctx.world.buildings) {
        if (b.of !== 'w28979077') continue;
        const pr = Array.from(b.ring), hs = (b.holes || []).map((h) => Array.from(h));
        const loggia = b.id === 'w1457022228';
        style(loggia ? K.GLASS : K.STONE, loggia ? '#4A5866' : '#E9E8E4', 0.9 + b.h * 0.002);
        walls(pr, yb, Y(b.h));
        style(K.STONE, '#E9E8E4', 0.95);
        for (const h of hs) walls(h, yb, Y(b.h));
        style(K.ROOF, '#C4C1B9'); cap(pr, Y(b.h), true, hs);
        ctx.collide.addPolygon(b.ring, { holes: b.holes, top: Y(b.h), bottom: yb, id: `skyline:${b.id}` });
      }
      // loggia piers and their entablature along the east face (1188.8,-887) -> (1187,-830.8)
      style(K.PLAIN, '#ECEBE7');
      const ax = 1189.6, az = -887.0, bx = 1187.8, bz = -830.8, NP = 10;
      for (let i = 0; i <= NP; i++) {
        const t = i / NP, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        beam([x, yb, z], [x, Y(12.2), z], 1.5);
        ctx.collide.addBox(x, z, 0.75, 0.75, 0, { top: Y(13.6), bottom: yb, id: `skyline:fed-pier${i}` });
      }
      beam([ax, Y(12.8), az], [bx, Y(12.8), bz], 1.6);
      // the old bank's columns: plinth, round shaft, flared capital
      style(K.PLAIN, '#DAD6CC');
      for (let i = 0; i < 8; i++) {
        const x = 1199.5 - i * 0.2, z = -879 + i * 6.2, g = ctx.heightAt(x, z) - 0.3;
        box(rect(x - 0.8, x + 0.8, z - 0.8, z + 0.8), g, g + 1.0);
        walls(circle(x, z, 0.55, 8), g + 1.0, g + 8.4);
        loft(circle(x, z, 0.55, 8), g + 8.4, circle(x, z, 0.95, 8), g + 9.4);
        box(rect(x - 1.0, x + 1.0, z - 1.0, z + 1.0), g + 9.4, g + 9.8);
        cap(rect(x - 1.0, x + 1.0, z - 1.0, z + 1.0), g + 9.4, false);   // abacus soffit, seen from the lawn
        ctx.collide.addCircle(x, z, 0.8, { top: g + 9.8, bottom: g, id: `skyline:fed-col${i}` });
      }
      // column row and pier line stand outside the OSM footprints: keep trees and tufts off them
      ctx.treeless.push(new Float32Array(rect(1187.4, 1201.5, -888, -830)));   // piers, the gap and the column row
    }
  }

  const mesh = k.mesh('skyline');
  ctx.castShadow(mesh);
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
