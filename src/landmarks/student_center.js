// John Lewis Student Center (OSM r3178621): the renovated brick Wenn slab and the grey ribbed-metal Penny and Roe
// Stamps Commons on its SE corner (2022), the east plaza, the Wenn NE terrace stair with its granite wall, and the
// Stamps NE-corner loggias with the charcoal stair, the Stamps north porch, the raised metal roof volumes and the south
// service yard. research/student_center_campanile.md sections 1 and 4.
// One merged mesh, one material, one canvas sign texture. kit() is the geometry writer campanile.js reuses.

export const meta = {
  key: 'student_center',
  name: 'John Lewis Student Center',
  osmIds: ['r3178621'],
  anchor: [-115.8, 79.4],
  facts: [
    'Named for Rep. John Lewis, dedicated 29 Sept 2022',
    'Renovated Wenn Center plus the new Stamps Commons (2022)',
    'Food court, post office, theatre, bowling, WREK radio',
    '2025 AIA Atlanta Merit Award',
  ],
};

// ---------------------------------------------------------------- geometry kit (shared with campanile.js)
// Vertex attributes: position, normal, color (linear), aA = (kind + 16 * count + 1024 * panes, u, p1, p2) and
// aB (4 floats a kind reads as it likes: window rect, door span, sign atlas rect, band spacing). k.S sets the style
// for everything written after it. u runs along walls in metres; horizontal faces use world x, z in the shader.
export function kit(ctx) {
  const { THREE } = ctx;
  const P = [], N = [], C = [], A = [], B = [], I = [];
  const st = { id: 0, p1: 0, p2: 0, c: [0.5, 0.5, 0.5], b: [0, 0, 0, 0] };
  const k = {};
  k.S = (kind, hex, o = {}) => {
    st.id = kind + 16 * (o.cnt || 0) + 1024 * (o.panes || 0);
    st.p1 = o.p1 || 0; st.p2 = o.p2 || 0; st.b = o.b || [0, 0, 0, 0];
    if (hex) { const c = ctx.look.lin(hex); st.c = [c.r, c.g, c.b]; }
  };
  k.v = (x, y, z, nx, ny, nz, u = 0) => {
    P.push(x, y, z); N.push(nx, ny, nz); C.push(st.c[0], st.c[1], st.c[2]);
    A.push(st.id, u, st.p1, st.p2); B.push(st.b[0], st.b[1], st.b[2], st.b[3]);
    return P.length / 3 - 1;
  };
  // Convex polygon [[x,y,z],...] facing n (winding fixed from Newell's normal).
  k.face = (pts, n, us) => {
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const flip = nx * n[0] + ny * n[1] + nz * n[2] < 0;
    const ids = pts.map((p, i) => k.v(p[0], p[1], p[2], n[0], n[1], n[2], us ? us[i] : 0));
    for (let i = 1; i < ids.length - 1; i++) flip ? I.push(ids[0], ids[i + 1], ids[i]) : I.push(ids[0], ids[i], ids[i + 1]);
  };
  // Vertical wall a->b; outward normal (dz, -dx) for rings with positive area. Returns its length.
  k.wall = (ax, az, bx, bz, y0, y1, u0 = 0) => {
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    if (L < 1e-4) return 0;
    k.face([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [dz / L, 0, -dx / L], [u0, u0 + L, u0 + L, u0]);
    return L;
  };
  // Horizontal polygon [[x,z],...] at y facing up (dir 1) or down (-1), with optional holes.
  k.flat = (ring, y, dir = 1, holes = []) => {
    const V = (p) => new THREE.Vector2(p[0], p[1]);
    const tris = THREE.ShapeUtils.triangulateShape(ring.map(V), holes.map((h) => h.map(V)));
    const all = ring.concat(...holes);
    const ids = all.map((p) => k.v(p[0], y, p[1], 0, dir, 0));
    for (const [a, b, c] of tris) {
      const pa = all[a], pb = all[b], pc = all[c];
      const cy = (pb[1] - pa[1]) * (pc[0] - pa[0]) - (pb[0] - pa[0]) * (pc[1] - pa[1]);
      cy * dir > 0 ? I.push(ids[a], ids[b], ids[c]) : I.push(ids[a], ids[c], ids[b]);
    }
  };
  k.prism = (ring, y0, y1, top = true) => {
    const r = area(ring) < 0 ? ring.slice().reverse() : ring;
    let u = 0;
    for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; u += k.wall(a[0], a[1], b[0], b[1], y0, y1, u); }
    if (top) k.flat(r, y1, 1);
  };
  k.box = (x0, z0, x1, z1, y0, y1, top = true) => k.prism([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, top);
  // Box turned by r radians about +y (same sense as Object3D.rotation.y).
  k.rbox = (cx, cz, hw, hd, r, y0, y1, top = true) => {
    const c = Math.cos(r), s = Math.sin(r);
    k.prism([[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([x, z]) => [cx + x * c + z * s, cz - x * s + z * c]), y0, y1, top);
  };
  // Rectangular beam from a to b ([x,y,z]), w wide, h tall, no end caps.
  k.beam = (a, b, w, h = w) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]), f = d.map((x) => x / L);
    let sx = -f[2], sz = f[0], sl = Math.hypot(sx, sz);
    if (sl < 1e-6) { sx = 1; sz = 0; sl = 1; }
    const sd = [sx / sl, 0, sz / sl];
    const up = [sd[1] * f[2] - sd[2] * f[1], sd[2] * f[0] - sd[0] * f[2], sd[0] * f[1] - sd[1] * f[0]];
    const Q = (p, s, t) => [0, 1, 2].map((i) => p[i] + sd[i] * s * w / 2 + up[i] * t * h / 2);
    for (const [s0, t0, s1, t1, n] of [[-1, 1, 1, 1, up], [1, -1, -1, -1, up.map((x) => -x)], [1, 1, 1, -1, sd], [-1, -1, -1, 1, sd.map((x) => -x)]])
      k.face([Q(a, s0, t0), Q(a, s1, t1), Q(b, s1, t1), Q(b, s0, t0)], n);
  };
  // Ground-hugging convex polygon [[x,z],...]: clipped against every terrain triangle so it follows heightAt exactly.
  k.drape = (ring, lift = 0.06) => {
    const T = ctx.terrain, d = T.dx, h = (p) => ctx.heightAt(p[0], p[1]);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, cx = 0, cz = 0;
    for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); cx += x / ring.length; cz += z / ring.length; }
    const planes = ring.map((a, i) => {
      const b = ring[(i + 1) % ring.length];
      const f = (x, z) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
      const sg = Math.sign(f(cx, cz));
      return (x, z) => sg * f(x, z);
    });
    for (let i = Math.floor((x0 - T.x0) / d); i <= Math.floor((x1 - T.x0) / d); i++) for (let j = Math.floor((z0 - T.z0) / d); j <= Math.floor((z1 - T.z0) / d); j++) {
      const ax = T.x0 + i * d, az = T.z0 + j * d;
      const a = [ax, az], b = [ax + d, az], c = [ax, az + d], e = [ax + d, az + d];
      for (const t of [[a, c, b], [b, c, e]]) {
        let poly = t;
        for (const pf of planes) {
          const out = [];
          for (let m = 0; m < poly.length; m++) {
            const p = poly[m], q = poly[(m + 1) % poly.length], fp = pf(p[0], p[1]), fq = pf(q[0], q[1]);
            if (fp >= 0) out.push(p);
            if ((fp >= 0) !== (fq >= 0)) { const s = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s]); }
          }
          poly = out;
          if (poly.length < 3) break;
        }
        if (poly.length < 3) continue;
        const y0 = h(t[0]), e1 = [t[1][0] - t[0][0], h(t[1]) - y0, t[1][1] - t[0][1]], e2 = [t[2][0] - t[0][0], h(t[2]) - y0, t[2][1] - t[0][1]];
        let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        const L = Math.hypot(n[0], n[1], n[2]) * Math.sign(n[1]);
        n = n.map((x) => x / L);
        k.face(poly.map((p) => [p[0], h(p) + lift, p[1]]), n);
      }
    }
  };
  k.tris = () => I.length / 3;
  k.mesh = (mat) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4));
    g.setAttribute('aB', new THREE.Float32BufferAttribute(B, 4));
    g.setIndex(I);
    g.computeBoundingSphere();
    return new THREE.Mesh(g, mat);
  };
  return k;
}

export const area = (r) => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
export const circle = (x, z, r, n) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), z + r * Math.sin((i / n) * 2 * Math.PI)]);
// Mitred inset of a positive ring by d metres.
const inset = (r, d) => r.map((p, i) => {
  const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length];
  const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(b[0] - p[0], b[1] - p[1]);
  const m1 = [-(p[1] - a[1]) / l1, (p[0] - a[0]) / l1], m2 = [-(b[1] - p[1]) / l2, (b[0] - p[0]) / l2];
  const s = d / (1 + m1[0] * m2[0] + m1[1] * m2[1]);
  return [p[0] + (m1[0] + m2[0]) * s, p[1] + (m1[1] + m2[1]) * s];
});

// kinds (the shader switches on these)
const K = { BRICK: 0, METAL: 1, CURTAIN: 2, BAND: 3, SOFFIT: 4, ROOF: 5, CONC: 6, GRANITE: 7, STEEL: 8, PAVE: 9, SIGN: 10, GRAVEL: 11, LOUVRE: 12, SOLAR: 13, PLAIN: 14, LAMP: 15 };

const FRAG = /* glsl */ `
varying vec4 vA;
varying vec4 vB;
uniform sampler2D uSign;
uniform vec3 uBr0, uBr1, uBr2, uBand, uMet, uGlass, uSilver, uChar, uPv0, uPv1, uPv2;
uniform float uWP;
float inside(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float lines(float x, float p, float hw, float aa) { return thin(abs(fract(x / p + 0.5) - 0.5) * p, hw, aa); }
vec3 n_;   // shading normal, copied at the top of main
vec3 glassC(vec2 cell, float gy) {
  vec3 V = normalize(vWorld - uCamPos);
  float fr = pow(1.0 - abs(dot(V, n_)), 4.0);
  vec3 g = uGlass * (0.78 + 0.26 * hash2(cell + 3.0)) * (0.8 + 0.3 * gy);
  return mix(g, horizonColor(reflect(V, n_)) * 0.9, 0.12 + 0.5 * fr);
}
`;

const FRAG_MAIN = /* glsl */ `
n_ = n;
float id = floor(vA.x + 0.5);
int kind = int(mod(id, 16.0) + 0.5);
float cnt = mod(floor(id / 16.0), 64.0);
float panes = floor(id / 1024.0);
float u = vA.y, y = vWorld.y;
float au = max(fwidth(u), 1e-4), ay = max(fwidth(y), 1e-4);
vec2 wp = vWorld.xz;
float axz = max(max(fwidth(wp.x), fwidth(wp.y)), 1e-4);
float winM = 0.0, allLit = 0.0;
vec2 cell = vec2(0.0);
vec3 frameC = uSilver;
bool hasWin = false;
if (kind == 0) {                                   // Wenn brick, running bond; band courses and coping at the parapet
  float row = floor(y / 0.0667);
  float bu = u / 0.2 + 0.5 * mod(row, 2.0);
  float h = hash2(vec2(floor(bu), row));
  vec3 b = h < 0.3 ? mix(uBr1, uBr0, 0.7) : h > 0.75 ? mix(uBr1, uBr2, 0.8) : uBr1;
  float mort = max(lines(y, 0.0667, 0.006, ay), lines(bu, 1.0, 0.03, au / 0.2));
  albedo = mix(uBr1, mix(b, vec3(0.5, 0.47, 0.43), mort * 0.7), smoothstep(1.5, 4.0, 0.0667 / ay));
  albedo *= 0.9 + 0.14 * vnoise(vec2(u * 0.12, y * 0.2) + 11.0);
  float tp = uWP - y;
  albedo *= 1.0 - 0.4 * (thin(abs(tp - 0.55), 0.05, ay) + thin(abs(tp - 1.05), 0.05, ay));
  albedo = mix(albedo, uBand, inside(tp, -1.0, 0.16, ay));
  frameC = vColor;
  hasWin = true;
} else if (kind == 1) {                            // Stamps vertical-rib metal panels
  albedo = uMet * (0.93 + 0.1 * vnoise(vec2(u * 0.15, y * 0.1) + 5.0));
  albedo *= 1.0 + 0.16 * lines(u, 0.42, 0.03, au) - 0.24 * lines(u - 0.07, 0.42, 0.025, au);
  albedo *= 1.0 - 0.15 * lines(y, 4.4, 0.012, ay);
  frameC = vColor;
  hasWin = true;
} else if (kind == 2) {                            // curtain wall: mullions every p1, transoms every p2 from vB.z, doors
  frameC = vB.w > 0.5 ? uChar : uSilver;
  float mp = max(vA.z, 0.3), tq = max(vA.w, 0.3);
  float door = inside(u, vB.x, vB.y, au) * inside(y, vB.z - 2.0, vB.z + 2.45, ay) * step(0.01, vB.y - vB.x);
  float mull = lines(u, mp, 0.045, au);
  float tr = lines(y - vB.z, tq, 0.04, ay) * (1.0 - door);
  float dl = door * max(lines(u - vB.x, 0.95, 0.035, au), thin(abs(y - vB.z - 2.45), 0.06, ay));
  cell = vec2(floor(u / (2.0 * mp)) + floor(vB.z * 3.0), floor((y - vB.z) / 4.4));
  albedo = mix(glassC(cell, fract((y - vB.z) / tq)) * (vB.w > 0.5 ? 0.45 : 1.0), frameC, max(max(mull, tr), dl));
  albedo = mix(albedo, albedo * 0.5, door * (1.0 - dl) * 0.6);
  winM = (1.0 - max(mull, tr)) * (1.0 - dl);
  allLit = step(1.5, vB.w);                        // Stamps L1 and loggia back walls: lit all evening (aia1)
} else if (kind == 3) {                            // light warm-grey metal band
  albedo = uBand * (0.95 + 0.07 * vnoise(vec2(u * 0.3, y * 2.0)));
  albedo *= 1.0 - 0.25 * lines(u, 1.5, 0.012, au) * step(0.5, 1.0 - abs(n.y));
} else if (kind == 4) {                            // soffit with downlights every p1 metres
  albedo = vColor * 0.92;
  float sp = max(vA.z, 1.0);
  vec2 q = (fract(wp / sp + 0.5) - 0.5) * sp;
  float dl = 1.0 - smoothstep(0.06, 0.06 + 1.5 * axz, length(q));
  albedo = mix(albedo, vec3(0.6, 0.58, 0.54), dl * 0.8);
  emissive += vec3(1.0, 0.72, 0.42) * (dl * 0.7 + 0.05) * uNight;
} else if (kind == 5) {                            // roof membrane
  albedo = vColor * (0.9 + 0.1 * vnoise(wp * 0.2)) * (1.0 - 0.07 * lines(wp.x, 2.0, 0.02, axz));
} else if (kind == 6) {                            // concrete
  albedo = vColor * (0.88 + 0.16 * fbm3(vec2(u, y) * 0.9 + wp * 0.7));
} else if (kind == 7) {                            // rough split-face granite blocks, smooth tops
  float ch = vA.z > 0.01 ? vA.z : 0.45;
  float row = floor(y / ch);
  float bu = u / (2.0 * ch) + 0.37 * row;
  float h = hash2(vec2(floor(bu), row) + 17.0);
  albedo = vColor * mix(0.64, 1.41, h) * (0.86 + 0.24 * vnoise(vec2(u, y) * 3.0));   // base..top around the main colour
  albedo *= 1.0 - 0.45 * max(lines(y, ch, 0.012, ay), lines(bu, 1.0, 0.016, au / (2.0 * ch)));
  if (n.y > 0.6) albedo = vColor * 1.41 * (0.9 + 0.1 * vnoise(wp * 1.5));
} else if (kind == 8) {                            // painted steel
  albedo = vColor;
} else if (kind == 9) {                            // plaza: light concrete slabs with thin red brick bands
  vec2 sc = floor(wp / 1.5);
  float h = hash2(sc + 40.0);
  albedo = mix(uPv1, h < 0.5 ? uPv0 : uPv2, abs(h - 0.5) * 0.5);
  albedo *= 1.0 - 0.12 * max(lines(wp.x, 1.5, 0.012, axz), lines(wp.y, 1.5, 0.012, axz));
  float band = 0.0;
  if (vB.x > 0.0) band = max(band, inside(abs(fract((wp.y - vB.y) / vB.x + 0.5) - 0.5) * vB.x, -1.0, 0.22, axz));
  if (vB.z > 0.0) band = max(band, inside(abs(fract((wp.x - vB.w) / vB.z + 0.5) - 0.5) * vB.z, -1.0, 0.22, axz));
  albedo = mix(albedo, mix(uBr0, uBr1, hash2(floor(wp / 0.21))), band);
} else if (kind == 10) {                           // sign panel from the canvas atlas
  float t = clamp((y - vA.z) / max(vA.w - vA.z, 0.01), 0.0, 1.0);
  vec3 s = texture(uSign, vec2(mix(vB.x, vB.z, u), mix(vB.y, vB.w, t))).rgb;
  albedo = s;
  emissive += s * 0.22 * uNight;
} else if (kind == 11) {                           // dark gravel
  albedo = vColor * (0.75 + 0.4 * vnoise(wp * 7.0));
} else if (kind == 12) {                           // penthouse louvres
  albedo = vColor * (1.0 - 0.35 * lines(y, 0.15, 0.03, ay) * step(0.5, 1.0 - abs(n.y)));
} else if (kind == 13) {                           // solar panels
  vec3 V = normalize(vWorld - uCamPos);
  albedo = mix(vec3(0.016, 0.022, 0.045), horizonColor(reflect(V, n)) * 0.5, 0.15 + 0.5 * pow(1.0 - abs(dot(V, n)), 3.0));
  albedo = mix(albedo, vec3(0.45), 0.5 * max(lines(wp.x, 1.0, 0.015, axz), lines(wp.y, 1.7, 0.015, axz)));
} else if (kind == 14) {
  albedo = vColor;
} else {                                           // lantern glass
  albedo = vColor * 0.5;
  emissive += vec3(1.0, 0.7, 0.38) * 0.8 * uNight;
}
if (hasWin && vB.y > 0.0) {                        // window group: vB = (u0, width, y0, y1), p1 = repeat, p2 = pair pitch
  float rep = max(vA.z, 0.01);
  float wk = clamp(floor((u - vB.x) / rep), 0.0, max(cnt - 1.0, 0.0));
  float lu = u - vB.x - wk * rep;
  if (vA.w > 0.0) lu -= vA.w * clamp(floor(lu / vA.w), 0.0, 1.0);
  float w = vB.y, y0 = vB.z, y1 = vB.w;
  float wi = inside(lu, 0.0, w, au) * inside(y, y0, y1, ay);
  float fr = clamp(inside(lu, -0.07, w + 0.07, au) * inside(y, y0 - 0.07, y1 + 0.07, ay) - wi, 0.0, 1.0);
  float mull = lines(lu, w / max(panes, 1.0), 0.03, au);
  float hh = y1 - y0, nt = max(1.0, floor(hh / 2.3 + 0.5));
  float tr = nt > 1.0 ? lines(y - y0, hh / nt, 0.03, ay) : 0.0;
  cell = vec2(wk + floor(vB.x * 1.7), floor(y / 4.4));
  vec3 g = glassC(cell, fract((y - y0) / (hh / nt))) * (luma(frameC) < 0.1 ? 0.55 : 1.0);
  g *= 1.0 - 0.4 * smoothstep(0.85, 1.0, clamp((y - y0) / max(hh, 0.1), 0.0, 1.0));
  albedo = mix(albedo, mix(g, frameC, max(mull, tr)), wi);
  albedo = mix(albedo, frameC, fr);
  winM = wi * (1.0 - max(mull, tr));
}
if (winM > 0.0) {
  float lit = max(step(hash2b(cell * 1.37 + 11.0), 0.62), allLit);
  emissive += vec3(1.0, 0.7, 0.4) * winM * lit * mix(0.3 + 0.35 * hash2(cell + 23.0), 0.55, allLit) * uNight;
}
`;

function signTexture(THREE) {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#D2CEC6'; g.fillRect(0, 0, 1024, 72);
  g.fillStyle = '#2E3236'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 46px Helvetica, Arial, sans-serif';
  g.fillText('JOHN LEWIS STUDENT CENTER', 512, 38, 990);
  g.fillStyle = '#1C1E20'; g.fillRect(0, 88, 672, 168);
  g.fillStyle = '#EEECE6'; g.fillRect(6, 94, 660, 156);
  g.fillStyle = '#1C1E20'; g.font = 'bold 58px Helvetica, Arial, sans-serif';
  g.fillText('PENNY AND ROE STAMPS', 336, 136, 630);
  g.fillText('STUDENT CENTER COMMONS', 336, 208, 630);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export async function build(ctx) {
  const { THREE, look } = ctx;
  const H = ctx.heightAt;
  const k = kit(ctx);
  const col = ctx.collide;
  const F = (r) => new Float32Array(r.flat());
  const ID = 'student_center:';
  const treeless = (r) => ctx.treeless.push(F(r));
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

  // ------------------------------------------------ levels (DEM at the doors, storey heights from photos)
  const WN = [[-158.7, 19.8], [-117.2, 20.1], [-117.7, 82.6], [-117.8, 101.6], [-159.4, 101.3]];
  const OS = [[-117.7, 82.6], [-114.4, 82.6], [-114.3, 81.0], [-65.6, 81.5], [-65.9, 112.0], [-122.4, 111.5], [-122.3, 101.6], [-117.8, 101.6]];
  const yb = ctx.terrain.ringStats(F(WN.concat(OS))).min - 1.5;
  const FW = H(-117.6, 72.2);
  const W2 = FW + 4.4, W2b = W2 + 1.3, W3 = W2b + 3.7, W3b = W3 + 1.2, WR = W3b + 3.7, WP = WR + 1.3;   // bands A, B about a third of a storey (gtnews, uzun1)
  // Stamps L1 stands on a concrete porch 0.6 m over the north plaza (olin03, uzun1); the plaza by the doors is the datum
  const FS = H(-100, 80) + 0.07 + 0.6;
  const SS = FS + 4.7, S2 = SS + 1.2, S3 = S2 + 4.4, SR = S3 + 4.4, SP = Math.max(SR + 2.2, WP + 0.25), SRoof = SP - 1.1;

  // ------------------------------------------------ facade helpers: edge e = [ax, az, bx, bz], u metres from a
  const len = (e) => Math.hypot(e[2] - e[0], e[3] - e[1]);
  const pt = (e) => { const L = len(e), dx = (e[2] - e[0]) / L, dz = (e[3] - e[1]) / L; return (u, o = 0) => [e[0] + dx * u + dz * o, e[1] + dz * u - dx * o]; };
  const strip = (e, u0, u1, y0, y1, off = 0) => { const p = pt(e), a = p(u0, off), b = p(u1, off); k.wall(a[0], a[1], b[0], b[1], y0, y1, u0); };
  let FR = '#BFC3C4';   // window frames on brick / metal walls: silver on Wenn, charcoal on Stamps
  const seg = (e, u0, u1, y0, y1, kind, hex, o = {}, off = 0) => { k.S(kind, hex ?? (kind === K.BRICK || kind === K.METAL ? FR : null), o); strip(e, u0, u1 ?? len(e), y0, y1, off); };
  const hstrip = (e, u0, u1, o0, o1, y, dir) => { const p = pt(e); k.flat([p(u0, o0), p(u1, o0), p(u1, o1), p(u0, o1)], y, dir); };
  const cap = (e, u, o0, o1, y0, y1, sg) => {
    const p = pt(e), L = len(e), a = p(u, o0), b = p(u, o1);
    k.face([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [sg * (e[2] - e[0]) / L, 0, sg * (e[3] - e[1]) / L], [0, o1 - o0, o1 - o0, 0]);
  };
  const win = (x, w, y0, y1, n = 1, rep = 1, panes = 1, pair = 0) => ({ b: [x, w, y0, y1], p1: rep, p2: pair, cnt: n, panes });
  const slots = (x, n, y0, y1) => win(x, 0.45, y0, y1, n, 0.95, 1);
  const ribbon = (x, np, y0, y1) => win(x, np * 1.2, y0, y1, 1, 1, np);
  const curtain = (mp, tp, base, d0 = 0, d1 = 0, stamps = 0) => ({ p1: mp, p2: tp, b: [d0, d1, base, stamps] });
  const SILVER_RAIL = '#A9ADB0';
  const rail = (pts, y, h = 1.05, post = 1.5) => {      // stainless top rail + posts along a polyline at fixed y
    k.S(K.STEEL, SILVER_RAIL);
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
      k.beam([ax, y + h, az], [bx, y + h, bz], 0.05);
      k.beam([ax, y + h * 0.5, az], [bx, y + h * 0.5, bz], 0.02);
      for (let s = 0; s <= L + 1e-3; s += L / Math.max(1, Math.round(L / post))) { const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L; k.beam([x, y, z], [x, y + h, z], 0.045); }
    }
  };

  // ------------------------------------------------ Wenn (brick slab, N-S)
  const EN = [-158.7, 19.8, -117.2, 20.1];    // north, u from the west end
  const EE = [-117.2, 20.1, -117.7, 82.6];    // east (plaza), u from the NE corner
  const ES = [-117.8, 101.6, -159.4, 101.3];  // south, u from the east end; u < 4.5 is behind Stamps
  const EW = [-159.4, 101.3, -158.7, 19.8];   // west, u from the SW corner
  const B = K.BRICK, BAND = '#D2CEC6';
  // east L1: recessed glazing behind the stair (u 0-25), brick with tall windows, the main-door porch (u 43.9-59.9)
  seg(EE, 25, 43.9, yb, W2, B, null, win(26.5, 1.3, FW + 0.4, W2 - 0.7, 4, 4.6, 1));
  seg(EE, 59.9, 62.5, yb, W2, B);
  seg([-117.7, 82.6, -117.8, 101.6], 0, null, yb, SS, B);   // the passage between Wenn and Stamps
  // band A: the light-grey cantilever band at the 2nd floor, projecting 0.3 m, wrapping the NE corner
  seg(EE, -0.3, 62.5, W2, W2b, K.BAND, BAND, {}, 0.3);
  seg(EN, 27.5, 41.8, W2, W2b, K.BAND, BAND, {}, 0.3);
  hstrip(EE, -0.3, 62.5, 0, 0.3, W2 - 0.02, -1);
  hstrip(EN, 27.5, 41.8, 0, 0.3, W2 - 0.02, -1);
  hstrip(EE, 13, 36, 0, 0.3, W2b, 1);
  hstrip(EN, 27.5, 34, 0, 0.3, W2b, 1);
  cap(EN, 27.5, 0, 0.3, W2, W2b, -1);
  // glass box wrapping the NE corner on the 2nd floor
  seg(EE, -0.3, 13, W2b, W3b, K.CURTAIN, null, curtain(1.5, 9, W2b), 0.3);
  seg(EN, 34, 41.8, W2b, W3b, K.CURTAIN, null, curtain(1.5, 9, W2b), 0.3);
  k.S(K.BAND, BAND);
  hstrip(EE, -0.3, 13, 0, 0.3, W3b, 1);
  hstrip(EN, 34, 41.8, 0, 0.3, W3b, 1);
  cap(EE, 13, 0, 0.3, W2b, W3b, 1);
  cap(EN, 34, 0, 0.3, W2b, W3b, -1);
  // east L2 / L3
  seg(EE, 13, 16.5, W2b, W3, B, null, slots(13.6, 3, W2b + 0.6, W3 - 0.4));
  seg(EE, 16.5, 25, W2b, W3, B, null, ribbon(17.15, 6, W2b + 0.5, W3 - 0.5));
  seg(EE, 25, 28, W2b, W3, B, null, slots(25.6, 3, W2b + 0.6, W3 - 0.4));
  seg(EE, 28, 36, W2b, W3, B, null, ribbon(29.0, 5, W2b + 0.5, W3 - 0.5));
  seg(EE, 0, 13, W3b, WP, B);
  seg(EE, 13, 16.5, W3, WP, B, null, slots(13.6, 3, W3b + 0.4, W3b + 2.8));
  seg(EE, 16.5, 25, W3, WP, B);
  seg(EE, 25, 28, W3, WP, B, null, slots(25.6, 3, W3b + 0.4, W3b + 2.8));
  seg(EE, 28, 36, W3, WP, B);
  seg(EE, 36, 62.5, W3, W3b, K.BAND, BAND);
  seg(EE, 36, 39.5, W3b, WP, B, null, slots(36.8, 2, W3b + 0.4, W3b + 2.8));
  seg(EE, 39.5, 44, W3b, WP, B, null, ribbon(40.0, 3, W3b + 0.4, W3b + 2.6));
  seg(EE, 44, 47, W3b, WP, B, null, slots(45.0, 2, W3b + 0.4, W3b + 2.8));
  seg(EE, 47, 58, W3b, WP, B, null, ribbon(47.7, 8, W3b + 0.4, W3b + 2.6));
  seg(EE, 58, 62.5, W3b, WP, B, null, slots(59.5, 2, W3b + 0.4, W3b + 2.8));
  // 2nd-floor balcony recess over the main doors (u 36-62.5, 1.6 m deep) with its glass, deck, lit ceiling and rail
  seg(EE, 36, 62.5, W2b, W3, K.CURTAIN, null, curtain(1.5, 9, W2b), -1.6);
  k.S(K.CONC, '#B9B4A8'); hstrip(EE, 36, 62.5, -1.6, 0.3, W2b, 1);
  k.S(K.SOFFIT, BAND, { p1: 2.4 }); hstrip(EE, 36, 62.5, -1.6, 0, W3, -1);
  k.S(B); cap(EE, 36, -1.6, 0, W2b, W3, 1); cap(EE, 62.5, -1.6, 0, W2b, W3, -1);
  { const p = pt(EE); rail([p(36, 0.15), p(62.5, 0.15)], W2b); }
  // main-door porch: glazed back wall with two door pairs centred on z 72, brick sides, lit soffit
  const dW = H(-119, 72) + 0.07;
  seg(EE, 43.9, 59.9, yb, W2, K.CURTAIN, null, curtain(1.6, 3.2, dW, 50.0, 53.8, 0), -2.5);
  k.S(B); cap(EE, 43.9, -2.5, 0, yb, W2, 1); cap(EE, 59.9, -2.5, 0, yb, W2, -1);
  k.S(K.SOFFIT, BAND, { p1: 2.0 }); hstrip(EE, 43.9, 59.9, -2.5, 0, W2, -1);
  // NE corner: L-shaped recessed glazing under the cantilevered band, glass to glass at the corner (gtnews). The north
  // leg stops at u 33.5, where the grade starts to bury it; brick west of that.
  seg(EE, 2.0, 25, yb, W2, K.CURTAIN, null, curtain(1.5, 3.0, FW), -2.0);
  seg(EN, 33.5, 39.5, yb, W2, K.CURTAIN, null, curtain(1.5, 3.0, FW), -2.0);
  k.S(B); cap(EE, 25, -2.0, 0, yb, W2, -1); cap(EN, 33.5, -2.0, 0, yb, W2, 1);
  {
    const e = pt(EE), nn = pt(EN);
    k.S(K.SOFFIT, BAND, { p1: 2.4 });
    k.flat([nn(33.5, 0.3), nn(41.8, 0.3), e(25, 0.3), e(25, -2.0), e(2.0, -2.0), nn(33.5, -2.0)], W2, -1);
  }
  // north
  seg(EN, 0, 33.5, yb, W2, B);
  seg(EN, 0, 10, W2, W3, B, null, ribbon(2.6, 6, W2b + 0.5, W3 - 0.5));
  seg(EN, 10, 13.5, W2, W3, B, null, slots(10.6, 3, W2b + 0.6, W3 - 0.4));
  seg(EN, 13.5, 21.5, W2, W3, B, null, ribbon(14.1, 6, W2b + 0.5, W3 - 0.5));
  seg(EN, 21.5, 27.5, W2, W3, B, null, slots(22.6, 3, W2b + 0.6, W3 - 0.4));
  seg(EN, 27.5, 34, W2b, W3b, B);
  seg(EN, 0, 27.5, W3, WP, B, null, win(3.0, 6.0, W3b + 0.4, W3b + 2.6, 3, 8.5, 5));
  seg(EN, 27.5, 41.5, W3b, WP, B);
  // west (ground about one storey higher: the entrance is at the 2nd-floor level)
  const dWest = H(-159.1, 70.0) + 0.05;
  seg(EW, 0, 28.5, yb, W2, B);
  seg(EW, 34, null, yb, W2, B);
  seg(EW, 28.5, 34, yb, W3, K.CURTAIN, null, curtain(1.4, 3.0, dWest, 29.9, 32.6, 0));
  seg(EW, 0, 28.5, W2, W3, B, null, win(3, 6, W2b + 0.3, W3 - 0.5, 3, 8.5, 5));
  seg(EW, 34, null, W2, W3, B, null, win(36, 6, W2b + 0.3, W3 - 0.5, 5, 8.5, 5));
  seg(EW, 0, 28.5, W3, WP, B, null, win(5, 4.8, W3b + 0.4, W3b + 2.6, 3, 8.5, 4));
  seg(EW, 28.5, 34, W3, WP, B);
  seg(EW, 34, null, W3, WP, B, null, win(37, 4.8, W3b + 0.4, W3b + 2.6, 5, 8.5, 4));
  // south
  seg(ES, 4.5, null, yb, W2, B, null, win(7, 1.6, FW + 0.5, W2 - 0.8, 8, 4, 1));
  seg(ES, 4.5, null, W2, W3, B, null, win(5.5, 6, W2b + 0.5, W3 - 0.5, 4, 9, 5));
  seg(ES, 4.5, null, W3, WP, B, null, win(5.5, 6, W3b + 0.4, W3b + 2.6, 4, 9, 5));
  // roof: membrane, parapet inner faces, coping, two louvred penthouses
  const roof = (ring, yR, yP, wk) => {
    const ri = inset(ring, 0.3);
    k.S(K.ROOF, '#D8D8D4'); k.flat(ri, yR, 1);
    k.S(wk);
    for (let i = 0; i < ri.length; i++) { const a = ri[i], b = ri[(i + 1) % ri.length]; k.wall(b[0], b[1], a[0], a[1], yR, yP); }
    k.S(K.BAND, BAND); k.flat(ring, yP, 1, [ri]);
  };
  roof(WN, WR, WP, B);
  // light-grey metal-clad volumes over the middle and south of Wenn (aia4, the aerial, the master plan): a N-S spine,
  // a wide south bar and a small penthouse. Heights from shadow widths, about +-1.5 m. Walkable tops for Buzz.
  const pent = (x0, z0, x1, z1, y0, h) => {
    k.S(K.LOUVRE, '#C9C7C1'); k.box(x0, z0, x1, z1, y0, y0 + h - 0.25, false);
    k.S(K.BAND, BAND); k.box(x0 - 0.08, z0 - 0.08, x1 + 0.08, z1 + 0.08, y0 + h - 0.25, y0 + h);
    col.addPolygon(F(rect(x0, z0, x1, z1)), { top: y0 + h, bottom: y0, id: ID + 'pent' });
  };
  pent(-140.5, 60.5, -128.5, 80, WR, 5);      // spine
  pent(-153, 80, -118.5, 97.5, WR, 3.5);      // south bar
  pent(-150, 56, -144, 65, WR, 2.5);          // small penthouse

  // ------------------------------------------------ Stamps Commons (grey metal bar, SE)
  // L1: recessed under the upper floors on the north and NE. Charcoal curtain wall along the whole north face, brick
  // behind the stair under the NE cantilever and round the east and south (uzun1, newcomb_ext, aia_1)
  FR = '#3A3D40';
  const SN1 = [-117.7, 85.3, -69.7, 85.3];
  seg(SN1, 0, 4, yb, SS, K.CURTAIN, null, curtain(1.6, 3.0, FS, 1.0, 2.9, 2));
  seg(SN1, 4, 30, yb, SS, K.CURTAIN, null, curtain(1.6, 3.0, FS, 0, 0, 2));
  seg(SN1, 30, 48, yb, SS, K.CURTAIN, null, curtain(1.6, 3.0, FS, 39.6, 43.4, 2));
  seg([-69.7, 85.3, -69.7, 97.0], 0, null, yb, SS, B);
  seg([-69.7, 97.0, -65.8, 97.0], 0, null, yb, SS, B);
  seg([-65.8, 97.0, -65.9, 112.0], 0, null, yb, SS, B, null, win(1.5, 2.4, FS + 0.4, FS + 3.6, 3, 4.5, 2));
  // (blank west of x -100: the loading dock under the canopy)
  seg([-65.9, 112.0, -122.4, 111.5], 0, null, yb, SS, B, null, win(3, 3, FS + 0.4, FS + 3.6, 5, 6.5, 3));
  seg([-122.4, 111.5, -122.3, 101.6], 0, null, yb, SS, B);
  // upper floors: plain metal spandrel (SS-S2) and top band (SR-SP) all round, windowed middle (S2-SR)
  const OSE = [];
  for (let i = 0; i < 6; i++) OSE.push([...OS[i], ...OS[i + 1]]);
  for (const e of OSE) { seg(e, 0, null, SS, S2, K.METAL); seg(e, 0, null, SR, SP, K.METAL); }
  const CW = curtain(1.1, 4.4, S2, 0, 0, 1), pair = (x, n) => win(x, 1.15, S2 + 0.4, SR - 0.5, n, 6.1, 1, 1.55);
  seg(OSE[0], 0, null, S2, SR, K.CURTAIN, null, CW);
  seg(OSE[1], 0, null, S2, SR, K.CURTAIN, null, CW);
  seg(OSE[2], 0, 7, S2, SR, K.CURTAIN, null, CW);
  seg(OSE[2], 7, 39.7, S2, SR, K.METAL, null, win(8.85, 3.0, S2 + 0.4, SR - 0.5, 5, 6.1, 2, 0));   // north: one 2-pane window per bay (uzun1)
  seg(OSE[3], 12.0, null, S2, SR, K.METAL, null, pair(14.0, 3));
  seg(OSE[4], 0, null, S2, SR, K.METAL, null, pair(2.5, 9));
  seg(OSE[5], 0, null, S2, SR, K.METAL, null, pair(3.6, 1));
  // NE loggias (uzun1): the corner is open on L2 and L3 in the notch x -74.6..-65.75, z 81.4..93.5. L2 deck behind
  // the metal spandrel, L3 a projecting concrete slab, dark ceiling under the top band, glazed back wall.
  const LX0 = -74.6, LX1 = -65.75, LZ0 = 81.41, LZ1 = 93.5, DARK = '#76746F';
  seg([LX0, LZ0, LX0, LZ1], 0, null, S2, SR, K.CURTAIN, null, curtain(1.5, 4.4, S2, 4.0, 5.9, 2));
  seg([LX0, LZ1, LX1, LZ1], 0, null, S2, SR, K.METAL);
  const LF = [[LX0, LZ0], [-65.6, 81.5], [LX1, LZ1], [LX0, LZ1]], HOLE1 = rect(-68.0, 87.4, -66.8, 93.0);
  const L3 = [[LX0, 80.81], [-65.0, 80.9], [-65.15, LZ1], [LX0, LZ1]], HOLE2 = rect(-69.8, 84.6, -68.6, 89.4);
  k.S(K.CONC, '#B9B4A8');
  k.flat(LF, S2, 1, [HOLE1]);
  k.flat(L3, S3, 1, [HOLE2]);
  k.S(K.SOFFIT, '#8A8780', { p1: 3.6 }); k.flat(L3, S3 - 0.5, -1, [HOLE2]);
  k.S(K.CONC, '#B9B4A8');
  k.wall(L3[0][0], L3[0][1], L3[1][0], L3[1][1], S3 - 0.5, S3); k.wall(L3[1][0], L3[1][1], L3[2][0], L3[2][1], S3 - 0.5, S3);
  k.wall(L3[2][0], L3[2][1], LX1, LZ1, S3 - 0.5, S3);
  for (const [h, y0, y1] of [[HOLE1, SS, S2], [HOLE2, S3 - 0.5, S3]]) for (let i = 0; i < 4; i++) { const a = h[i], b = h[(i + 1) % 4]; k.wall(b[0], b[1], a[0], a[1], y0, y1); }
  k.S(K.SOFFIT, DARK, { p1: 3.6 }); k.flat(L3, SR, -1);
  rail([[LX0, 81.55], [-65.75, 81.63], [-65.9, LZ1 - 0.1]], S2);
  rail([[LX0, 80.88], [-65.08, 80.97], [-65.22, LZ1 - 0.05]], S3);
  // porch soffit under the upper floors (slot for the lower flight)
  k.S(K.SOFFIT, DARK, { p1: 3.6 });
  k.flat([[-117.7, 82.6], [-114.4, 82.6], [-114.3, 81.0], [-65.6, 81.5], [-65.75, 97.0], [-69.7, 97.0], [-69.7, 85.3], [-117.7, 85.3]], SS, -1, [HOLE1]);
  // exposed concrete columns under the cantilever
  k.S(K.CONC, '#B9B4A8');
  const COLS = [[-66.3, 82.2, 0.36, SS], [-66.25, 88.2, 0.33, SR], [-66.3, 94.6, 0.3, SS], [-78, 81.9, 0.3, SS], [-90, 81.9, 0.3, SS], [-102, 81.9, 0.3, SS]];
  for (const [x, z, r, top] of COLS) { k.prism(circle(x, z, r, 8), yb, top, false); col.addCircle(x, z, r, { top, bottom: yb, id: ID + 'col', walkable: false }, 8); }
  // charcoal steel stair zig-zagging up the loggias: ground -> L2 rising south from the plaza, L2 -> L3 rising north.
  // 0.135 m risers at about 30 degrees: the player controller lifts to the step 0.4 m ahead and drops back if that is more
  // than about 0.33 m, so two risers inside 0.4 m must stay well under that.
  const stair = (x0, x1, zA, yA, zB, yB) => {
    const n = Math.max(1, Math.round((yB - yA) / 0.135)), run = (zB - zA) / n;
    k.S(K.STEEL, '#3A3D40');
    for (let i = 1; i <= n; i++) {
      const top = yA + (yB - yA) * i / n, za = zA + run * (i - 1), zb = zA + run * i;
      k.box(x0, Math.min(za, zb), x1, Math.max(za, zb), top - 0.06, top);
      col.addPolygon(F(rect(x0, Math.min(za, zb), x1, Math.max(za, zb))), { top, bottom: top - 0.6, id: ID + 'stair' });
    }
    for (const x of [x0 - 0.04, x1 + 0.04]) {
      k.beam([x, yA - 0.2, zA], [x, yB - 0.15, zB], 0.06, 0.35);
      k.beam([x, yA + 0.95, zA], [x, yB + 0.95, zB], 0.05);
      for (let i = 0; i <= 4; i++) { const t = i / 4, z = zA + (zB - zA) * t, yy = yA + (yB - yA) * t; k.beam([x, yy, z], [x, yy + 0.95, z], 0.045); }
    }
  };
  stair(-68.0, -66.8, 82.1, H(-67.4, 81.9), 93.0, S2);
  stair(-69.8, -68.6, 92.0, S2, 84.6, S3);
  // roof: membrane, parapet, central penthouse, solar arrays
  roof(OS, SRoof, SP, K.METAL);
  pent(-100.5, 87, -80.5, 104, SRoof, 4);
  k.S(K.SOLAR, '#20283A');
  for (const [x0, x1, z0, z1] of [[-112, -101.5, 85, 92], [-79.5, -72, 98, 108]]) for (let z = z0; z + 1.7 <= z1 + 0.01; z += 2.4) {
    k.face([[x0, SRoof + 0.9, z], [x1, SRoof + 0.9, z], [x1, SRoof + 0.4, z + 1.7], [x0, SRoof + 0.4, z + 1.7]], [0, 0.96, 0.28]);
    k.face([[x0, SRoof, z], [x1, SRoof, z], [x1, SRoof + 0.9, z], [x0, SRoof + 0.9, z]], [0, 0, -1]);
  }

  // ------------------------------------------------ signs (canvas atlas: Wenn band strip on top, Stamps panel below)
  const sign = (lx, lz, rx, rz, y0, y1, r) => {
    const dx = rx - lx, dz = rz - lz, L = Math.hypot(dx, dz);
    k.S(K.SIGN, '#FFFFFF', { p1: y0, p2: y1, b: r });
    k.face([[lx, y0, lz], [rx, y0, rz], [rx, y1, rz], [lx, y1, lz]], [-dz / L, 0, dx / L], [0, 1, 1, 0]);
  };
  { const p = pt(EE), l = p(57, 0.34), r = p(47, 0.34); sign(l[0], l[1], r[0], r[1], W2 + 0.35, W2 + 0.95, [0, 0.71875, 1, 1]); }
  sign(-74.3, 85.24, -78.1, 85.24, FS + 3.0, FS + 3.95, [0, 0, 0.65625, 0.65625]);

  // ------------------------------------------------ Wenn NE terrace, its stair and the granite wall (gtnews)
  // The terrace runs north along the wall to the corner, about 2.6 m under the cantilevered band (the glazing behind it
  // in gtnews); a short stair climbs to it from the walk at z 37.5. The 5 m DEM still holds the old grade up to 8.4 under
  // the terrace (ground hand-off), so the terrace never drops below the ground beneath it.
  {
    const sx0 = -117.2, sx1 = -115.0, wx = -114.5, zBot = 37.5, zN = 15.0, run = 0.35, xr = -114.75;
    let gT = -Infinity;
    for (let z = zN; z <= 34; z += 0.5) for (const x of [sx0, -116.1, sx1]) gT = Math.max(gT, H(x, z));
    // the foot sits on the lowest ground across the stair, so no riser exceeds 0.19 m (the high west edge buries a little)
    const yBot = Math.min(H(sx0, zBot), H(-116.1, zBot + 0.3), H(sx1, zBot)) + 0.03;
    const tl = Math.max(W2 - 2.6, gT + 0.04);
    const n = Math.max(1, Math.ceil((tl - yBot) / 0.16 - 1e-6)), rise = (tl - yBot) / n, zT = zBot - run * (n - 1);
    // the landing reaches the glazing (gtnews) once the recess ground is below it; until then a mulch strip fills the recess
    let gR = -Infinity;
    for (let z = zN; z <= zT; z += 1) gR = Math.max(gR, H(-119.15, z), H(-118.2, z));
    const lx = gR < tl - 0.05 ? -119.15 : sx0;
    const gmin = (x0, z0, x1, z1) => Math.min(H(x0, z0), H(x1, z0), H(x0, z1), H(x1, z1), H(wx, z0), H(wx, z1));
    const wall = (z0, z1, top) => {
      const g = gmin(sx1, z0, wx, z1);
      k.S(K.GRANITE, '#A9ADAD'); k.box(sx1, z0, wx, z1, g - 0.6, top + 0.15);
      col.addPolygon(F(rect(sx1, z0, wx, z1)), { top: top + 1.07, bottom: g - 0.6, id: ID + 'gwall', walkable: false });
    };
    // n risers of at most 0.16 m on 0.35 m treads; the last lands on the terrace
    for (let i = 1; i < n; i++) {
      const z0 = zBot - run * i, z1 = z0 + run;
      const top = Math.max(yBot + rise * i, Math.min(H(sx0, z0), H(sx1, z0), H(sx0, z1), H(sx1, z1)) + 0.03);
      k.S(K.CONC, '#C9C5BE'); k.box(sx0, z0, sx1, z1, gmin(sx0, z0, sx1, z1) - 0.4, top);
      col.addPolygon(F(rect(sx0, z0, sx1, z1)), { top, bottom: top - 0.6, id: ID + 'tstair' });
      wall(z0, z1, top);
    }
    k.S(K.CONC, '#C9C5BE'); k.box(lx, zN, sx1, zT, gmin(lx, zN, sx1, zT) - 0.4, tl);
    col.addPolygon(F(rect(lx, zN, sx1, zT)), { top: tl, bottom: tl - 0.6, id: ID + 'tstair' });
    wall(zN, zT, tl);
    // stainless cable-rail guards: on the wall (sloping with the stair, then level), inside the stair, across the north end
    const guard = (x, pts) => {
      k.S(K.STEEL, SILVER_RAIL);
      for (let i = 0; i + 1 < pts.length; i++) {
        const [za, ya] = pts[i], [zb, yz] = pts[i + 1], m = Math.max(1, Math.round(Math.abs(zb - za) / 1.5));
        k.beam([x, ya + 1.2, za], [x, yz + 1.2, zb], 0.05);
        k.beam([x, ya + 0.6, za], [x, yz + 0.6, zb], 0.02);
        for (let j = 0; j <= m; j++) { const t = j / m, y = ya + (yz - ya) * t, z = za + (zb - za) * t; k.beam([x, y, z], [x, y + 1.2, z], 0.045); }
      }
    };
    guard(xr, [[zBot, yBot], [zT, tl], [zN + 0.05, tl]]);
    guard(sx0 + 0.05, [[zBot, yBot], [zT, tl]]);
    rail([[lx + 0.05, zN + 0.05], [sx1, zN + 0.05]], tl);
    col.addPolygon(F(rect(lx, zN, sx1, zN + 0.1)), { top: tl + 1.05, bottom: tl, id: ID + 'rail', walkable: false });
    // planting strip in the recess between the stair and the glazing, south of the landing when it reaches the glass
    k.S(K.GRAVEL, '#795C4A'); k.drape(rect(-119.15, lx === sx0 ? 22.15 : zT, sx0 - 0.02, 45.0), 0.115);
    treeless(rect(-119.2, 13.5, -114.2, 45.0));
    // mulch bed along the whole wall (gtnews; OSM tags part of it wood, but it was planted in 2022). Lift 0.09 keeps it
    // over the campanile's mulch on w1453498876, which it overlaps; its saplings come from campanile.js.
    k.S(K.GRAVEL, '#795C4A'); const bed = rect(-114.4, 8.0, -108.5, 37.5); k.drape(bed, 0.115); treeless(bed);
  }

  // ------------------------------------------------ plaza: paving with brick bands, gravel patios, seat walls
  // (the walks and drives of the map lie 4 to 7 cm over the ground)
  const pave = (r, bands = [9.0, 68.2, 12.0, -116.0], lift = 0.095) => { k.S(K.PAVE, '#C2BEB8', { b: bands }); k.drape(r, lift); treeless(r); };
  pave([[-117.6, 66.3], [-65.6, 66.3], [-65.6, 85.3], [-117.6, 85.3]]);
  pave(rect(-120.3, 63.8, -117.6, 80.2), [0, 0, 0, 0]);                       // Wenn porch
  pave(rect(-65.6, 66.5, -47.0, 77.0));
  pave(rect(-65.6, 77.0, -61.6, 85.3));
  pave(rect(-69.7, 85.3, -61.6, 97.0), [0, 0, 6.0, -67.4]);
  pave(rect(-65.8, 97.0, -61.6, 114.0), [0, 0, 0, 0]);
  pave([[-117.33, 37.5], [-112.7, 37.5], [-112.7, 66.3], [-117.56, 66.3]], [8.0, 41.0, 0, 0]);
  pave(rect(-117.3, 13.5, -114.4, 15.0), [0, 0, 0, 0]);
  pave(rect(-46.95, 77.0, -44.35, 96.0), [0, 0, 100, -45.65]);                 // walk in front of the east seat wall
  pave(rect(-49.0, 96.0, -44.35, 112.0), [0, 0, 100, -45.65]);                 // walk east of Stamps (olin04)
  k.S(K.GRAVEL, '#6E6E74');
  for (const r of [rect(-61.6, 77.0, -47.0, 95.0), rect(-112.7, 42.5, -100.8, 59.7), rect(-96.9, 60.1, -88.0, 65.2)]) { k.drape(r, 0.08); treeless(r); }
  // granite seat walls, 0.57 m above the paving and sloping with it (2 m pieces)
  const seatWall = (x0, z0, x1, z1) => {
    const along = x1 - x0 > z1 - z0, n = Math.max(1, Math.round((along ? x1 - x0 : z1 - z0) / 2));
    k.S(K.GRANITE, '#948E88', { p1: 0.3 });
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n;
      const r = along ? rect(x0 + (x1 - x0) * a, z0, x0 + (x1 - x0) * b, z1) : rect(x0, z0 + (z1 - z0) * a, x1, z0 + (z1 - z0) * b);
      const t = r.map((p) => H(p[0], p[1]) + 0.57), bot = Math.min(...t) - 1.0;
      k.face(r.map((p, j) => [p[0], t[j], p[1]]), [0, 1, 0]);
      let u = 0;
      for (let j = 0; j < 4; j++) {
        const p = r[j], q = r[(j + 1) % 4], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
        k.face([[p[0], bot, p[1]], [q[0], bot, q[1]], [q[0], t[(j + 1) % 4], q[1]], [p[0], t[j], p[1]]], [(q[1] - p[1]) / L, 0, -(q[0] - p[0]) / L], [u, u + L, u + L, u]);
        u += L;
      }
      col.addPolygon(F(r), { top: Math.max(...t), bottom: bot, id: ID + 'seat', walkable: false });
    }
  };
  seatWall(-75.6, 79.2, -62, 79.8);
  seatWall(-61.4, 78, -60.8, 94);
  seatWall(-47.6, 79, -47.0, 94.5);
  // ------------------------------------------------ Stamps north porch (olin03, uzun1): a concrete deck at the L1 floor,
  // 0.6 m over the plaza, the length of the north face; a flight with a handrail at the doors and a second one west.
  // East of the door flight the DEM falls 2 m towards the east patio, so that edge gets a guard rail.
  {
    const px0 = -117.6, px1 = -70.0, pz0 = 81.0, pz1 = 85.3;
    let g = Infinity;
    for (let x = px0; x <= px1 + 0.01; x += 2.38) g = Math.min(g, H(x, pz0), H(x, pz1));
    k.S(K.CONC, '#B9B4A8'); k.box(px0, pz0, px1, pz1, g - 0.3, FS);
    col.addPolygon(F(rect(px0, pz0, px1, pz1)), { top: FS, bottom: g - 0.3, id: ID + 'porch' });
    // each flight runs down from the porch edge on 0.35 m treads with equal risers of 0.18 m or less over the lowest
    // ground at its foot; the lowest tread stays 0.01 m clear of the paving drape under it. The door flight stands just
    // west of the doors, where the plaza is level (olin03, aia1).
    for (const [x0, x1] of [[-85, -81], [-104, -100]]) {
      const gx = (z) => [H(x0, z), H((x0 + x1) / 2, z), H(x1, z)];
      let n = 1, base;
      for (;;) {
        const zf = pz0 - 0.35 * n;
        base = Math.min(...gx(zf));
        const r = (FS - base) / (n + 1), pav = Math.max(...gx(zf), ...gx(zf + 0.35)) + 0.08;
        if ((r <= 0.18 && base + r >= pav) || n > 8) break;
        n++;
      }
      const r = (FS - base) / (n + 1), zf = pz0 - 0.35 * n;
      for (let i = 1; i <= n; i++) {
        const z1 = pz0 - 0.35 * (i - 1), z0 = z1 - 0.35, top = FS - r * i;
        k.box(x0, z0, x1, z1, g - 0.3, top);
        col.addPolygon(F(rect(x0, z0, x1, z1)), { top, bottom: top - 0.6, id: ID + 'pstep' });
      }
      if (x0 === -85) {                              // stainless handrail up the middle of the door flight
        const xm = -83;
        k.S(K.STEEL, SILVER_RAIL);
        k.beam([xm, base + 0.9, zf - 0.3], [xm, base + 0.9, zf], 0.05);
        k.beam([xm, base + 0.9, zf], [xm, FS + 0.9, pz0], 0.05);
        k.beam([xm, FS + 0.9, pz0], [xm, FS + 0.9, pz0 + 0.3], 0.05);
        k.beam([xm, base - 0.05, zf - 0.3], [xm, base + 0.92, zf - 0.3], 0.045);
        k.beam([xm, FS - 0.05, pz0 + 0.3], [xm, FS + 0.92, pz0 + 0.3], 0.045);
        k.S(K.CONC, '#B9B4A8');
      }
    }
    rail([[-80.9, pz0 + 0.08], [px1 + 0.08, pz0 + 0.08], [px1 + 0.08, pz1 - 0.05]], FS);
    col.addPolygon(F(rect(-80.9, pz0, px1, pz0 + 0.14)), { top: FS + 1.05, bottom: FS, id: ID + 'rail', walkable: false });
    col.addPolygon(F(rect(px1, pz0, px1 + 0.14, pz1)), { top: FS + 1.05, bottom: FS, id: ID + 'rail', walkable: false });
  }

  // ------------------------------------------------ south service yard off Ferst Drive (aerial, master plan): concrete
  // apron, the round above-grade cistern and a low white-roofed loading canopy on the Stamps south wall. No ground-level
  // photo of this side exists, so the colour and the tank and canopy heights are inferred.
  {
    k.S(K.CONC, '#B5B1AA');
    for (const r of [rect(-158, 101.5, -122.3, 111.5), rect(-158, 111.5, -100, 130)]) { k.drape(r, 0.1); treeless(r); }
    const tx = -108, tz = 118.6, tg = Math.min(...circle(tx, tz, 3.25, 8).map((p) => H(p[0], p[1])));
    k.S(K.METAL, '#9A9EA2'); k.prism(circle(tx, tz, 3.25, 16), tg - 0.3, tg + 5);
    col.addCircle(tx, tz, 3.25, { top: tg + 5, bottom: tg - 0.3, id: ID + 'tank' }, 16);
    const cx0 = -122, cx1 = -100, cz0 = 111.45, cz1 = 115;
    const cg = Math.max(H(cx0, cz1), H(cx1, cz1), H(cx0, cz0), H(cx1, cz0)), cgl = Math.min(H(cx0, cz1), H(cx1, cz1));
    k.S(K.PLAIN, '#E6E4DE'); k.box(cx0, cz0, cx1, cz1, cg + 3.7, cg + 4.0);
    k.S(K.SOFFIT, '#8A8780', { p1: 3.6 }); k.flat(rect(cx0, cz0, cx1, cz1), cg + 3.69, -1);
    col.addPolygon(F(rect(cx0, cz0, cx1, cz1)), { top: cg + 4.0, bottom: cg + 3.7, id: ID + 'canopy' });
    k.S(K.STEEL, '#3A3D40');
    for (let x = cx0 + 0.3; x <= cx1 - 0.29; x += (cx1 - cx0 - 0.6) / 4) {
      k.box(x - 0.1, cz1 - 0.4, x + 0.1, cz1 - 0.2, cgl - 0.3, cg + 3.7, false);
      col.addCircle(x, cz1 - 0.3, 0.12, { top: cg + 3.7, bottom: cgl - 0.3, id: ID + 'canopy', walkable: false }, 6);
    }
  }

  // white patio umbrellas
  const umbrella = (x, z) => {
    const g = H(x, z) + 0.08, top = [x, g + 2.75, z];
    k.S(K.STEEL, '#3A3D40'); k.beam([x, g, z], [x, g + 2.7, z], 0.05);
    k.S(K.PLAIN, '#ECEAE4');
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * 2 * Math.PI, a1 = ((i + 1) / 8) * 2 * Math.PI, am = (a0 + a1) / 2;
      const p0 = [x + 1.4 * Math.cos(a0), g + 2.2, z + 1.4 * Math.sin(a0)], p1 = [x + 1.4 * Math.cos(a1), g + 2.2, z + 1.4 * Math.sin(a1)];
      const nu = [Math.cos(am) * 0.37, 0.93, Math.sin(am) * 0.37];
      k.face([top, p0, p1], nu); k.face([top, p1, p0], nu.map((v) => -v));
    }
  };
  for (const [x, z] of [[-57, 81], [-51, 84.5], [-56, 89.5], [-50.5, 92], [-108.5, 49.5], [-104.5, 51], [-109, 56]]) umbrella(x, z);
  // black lantern posts (trees.js keeps street furniture off treeless plazas)
  const lantern = (x, z) => {
    const g = H(x, z) + 0.06;
    k.S(K.STEEL, '#1E2022'); k.box(x - 0.07, z - 0.07, x + 0.07, z + 0.07, g, g + 3.4, false);
    k.box(x - 0.25, z - 0.25, x + 0.25, z + 0.25, g + 3.95, g + 4.07);
    k.S(K.LAMP, '#FFF2D8'); k.box(x - 0.18, z - 0.18, x + 0.18, z + 0.18, g + 3.4, g + 3.95, false);
    col.addCircle(x, z, 0.12, { top: g + 4, bottom: g - 1, id: ID + 'lamp', walkable: false }, 6);
  };
  for (const [x, z] of [[-108, 67], [-94, 67], [-80, 67], [-66, 67], [-62.5, 88], [-113.2, 45], [-113.2, 58]]) lantern(x, z);

  // ------------------------------------------------ Pathway of Progress (opened 8 March 2025, artist Merica May Jensen)
  // A cable-net ribbon of 2,946 mirrored hexagon tiles over the stepped walk north of the Student Center (OSM
  // w1453188192..w1453215663, the walk from central to east campus off Tech Walkway): it rises from a silver cloud granite
  // table beside a spiral UHPC bench and climbs about 260 ft west to tree height. arts.gatech.edu, news.gatech.edu
  // 2025-02-06, metropolismag. Mast colour is not confirmed from a photo (charcoal assumed).
  const ppGround = (x, z) => (H(x, z) * 2 + H(x + 2, z) + H(x - 2, z) + H(x, z + 2) + H(x, z - 2)) / 6;
  const ppCurve = new THREE.CatmullRomCurve3([[-106, 0.9, -28.8], [-113, 3.6, -23.8], [-125, 5.2, -15.6], [-142, 6.6, -6.7], [-158, 8.0, 1.6], [-167, 8.6, 6.2]].map((p) => new THREE.Vector3(...p)));
  const ppN = 120, ppM = 6, ppPts = ppCurve.getSpacedPoints(ppN), ppLen = ppCurve.getLength();
  const walkD = (x, z) => ((x + 101.6) * 31.2 + (z + 27.5) * 60.5) / 68.07;   // signed distance from the walk centreline (+ south)
  const ppPos = [], ppUv = [], ppIdx = [], ppEdge = [];
  for (let i = 0; i <= ppN; i++) {
    const t = i / ppN, p = ppPts[i], a = ppPts[Math.max(0, i - 1)], b = ppPts[Math.min(ppN, i + 1)];
    let tx = b.x - a.x, tz = b.z - a.z; const tl = Math.hypot(tx, tz); tx /= tl; tz /= tl;
    const w = 1.0 + 4.6 * Math.min(1, t / 0.35) + 1.2 * Math.max(0, t - 0.35), bank = 0.45 * Math.sin(t * Math.PI * 2.4) * Math.min(1, t * 5);
    const lx = -tz * Math.cos(bank), ly = Math.sin(bank), lz = tx * Math.cos(bank), y = ppGround(p.x, p.z) + p.y;
    for (let j = 0; j <= ppM; j++) {
      const v = (j / ppM - 0.5) * w, sag = -0.35 * (1 - (2 * j / ppM - 1) ** 2) * Math.min(1, t * 4);
      ppPos.push(p.x + lx * v, y + ly * v + sag, p.z + lz * v); ppUv.push(t * ppLen, v);
      if (i < ppN && j < ppM) { const q = i * (ppM + 1) + j; ppIdx.push(q, q + ppM + 1, q + 1, q + 1, q + ppM + 1, q + ppM + 2); }
    }
    ppEdge.push([p.x - lx * w / 2, y - ly * w / 2, p.z - lz * w / 2, tz, -tx], [p.x + lx * w / 2, y + ly * w / 2, p.z + lz * w / 2, -tz, tx]);
    if (p.y < 2.2) col.addCircle(p.x, p.z, w / 2, { top: y + 0.15, bottom: y - 3, id: ID + 'pp', walkable: false }, 8);
  }
  // charcoal masts outside each edge (kept 1.8 m off the walk) with a stay cable to the net edge
  k.S(K.STEEL, '#2E3134');
  for (const i of [36, 54, 72, 90, 108, 120]) for (const s of [0, 1]) {
    if (i === 120 && s === 1) continue;
    const [ex, ey, ez, ox, oz] = ppEdge[i * 2 + s];
    let mx = ex + ox * 1.2, mz = ez + oz * 1.2;
    const d = walkD(mx, mz);
    if (Math.abs(d) < 1.8) { const push = (Math.sign(d) || 1) * 1.8 - d; mx += 31.2 / 68.07 * push; mz += 60.5 / 68.07 * push; }
    const g = H(mx, mz), top = Math.max(ey + 1.6, g + 3);
    k.prism(circle(mx, mz, 0.11, 8), g - 0.3, top);
    k.beam([mx, top - 0.1, mz], [ex, ey, ez], 0.03);
    col.addCircle(mx, mz, 0.12, { top, bottom: g - 1, id: ID + 'ppMast', walkable: false }, 6);
  }
  // silver cloud granite table the ribbon rises from, and the spiral bench (ultra-high-performance concrete)
  { const g = H(-106, -28.8); k.S(K.PLAIN, '#B9BAB6'); k.rbox(-106, -28.8, 1.3, 0.55, 0.47, g - 0.3, g + 0.85); col.addBox(-106, -28.8, 1.3, 0.55, 0.47, { top: g + 0.85, bottom: g - 1, id: ID + 'ppTable' }); }
  {
    const cx = -108.5, cz = -33.0, path = [];
    for (let a = 0; a <= Math.PI * 2.6; a += 0.22) { const r = 0.9 + 1.7 * a / (Math.PI * 2.6); path.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); }
    k.S(K.PLAIN, '#CFCAC0');
    for (let i = 0; i + 1 < path.length; i++) {
      const [ax, az] = path[i], [bx, bz] = path[i + 1], g = Math.min(H(ax, az), H(bx, bz));
      k.beam([ax, g + 0.2, az], [bx, g + 0.2, bz], 0.5, 0.5);
      col.addCircle(ax, az, 0.25, { top: g + 0.45, bottom: g - 1, id: ID + 'ppBench' }, 6);
    }
    for (const [x, z] of [path[0], path[path.length - 1]]) k.prism(circle(x, z, 0.25, 8), H(x, z) - 0.05, H(x, z) + 0.45);
    treeless(circle(cx, cz, 3.4, 12));
  }

  // ------------------------------------------------ collision
  const e = pt(EE);
  col.addPolygon(F([WN[0], WN[1], e(43.9), e(43.9, -2.5), e(59.9, -2.5), e(59.9), WN[2], WN[3], WN[4]]), { top: W2, bottom: yb, id: ID + 'wenn1', walkable: false });
  col.addPolygon(F(WN), { top: WR, bottom: W2, id: ID + 'wenn' });
  col.addPolygon(F([[-117.7, 85.3], [-69.7, 85.3], [-69.7, 97.0], [-65.8, 97.0], [-65.9, 112.0], [-122.4, 111.5], [-122.3, 101.6], [-117.8, 101.6]]), { top: SS, bottom: yb, id: ID + 'stamps1', walkable: false });
  col.addPolygon(F([[-117.7, 82.6], [-114.4, 82.6], [-114.3, 81.0], [LX0, LZ0], [LX0, LZ1], [LX1, LZ1], [-65.9, 112.0], [-122.4, 111.5], [-122.3, 101.6], [-117.8, 101.6]]), { top: SR, bottom: SS, id: ID + 'stamps', walkable: false });
  col.addPolygon(F(OS), { top: SRoof, bottom: SR, id: ID + 'stampsRoof' });
  col.addPolygon(F(LF), { holes: [F(HOLE1)], top: S2, bottom: SS, id: ID + 'loggia2' });
  col.addPolygon(F(L3), { holes: [F(HOLE2)], top: S3, bottom: S3 - 0.5, id: ID + 'loggia3' });
  for (const [y, zn, xe] of [[S2, 81.55, -65.75], [S3, 80.88, -65.1]]) {
    col.addPolygon(F([[LX0, zn - 0.06], [xe + 0.06, zn - 0.06], [xe + 0.06, zn + 0.06], [LX0, zn + 0.06]]), { top: y + 1.05, bottom: y, id: ID + 'rail', walkable: false });
    col.addPolygon(F([[xe - 0.1, zn], [xe + 0.06, zn], [xe - 0.1, LZ1], [xe - 0.26, LZ1]]), { top: y + 1.05, bottom: y, id: ID + 'rail', walkable: false });
  }

  const mat = look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aA; attribute vec4 aB; varying vec4 vA; varying vec4 vB;',
    vertexMain: 'vA = aA; vB = aB;',
    fragmentPars: FRAG,
    fragmentMain: FRAG_MAIN,
    uniforms: {
      uSign: { value: signTexture(THREE) },
      uBr0: { value: look.linV('#94604E') }, uBr1: { value: look.linV('#B47A62') }, uBr2: { value: look.linV('#C48E74') },
      uBand: { value: look.linV(BAND) }, uMet: { value: look.linV('#8E9195') }, uGlass: { value: look.linV('#6C8799') },
      uSilver: { value: look.linV('#BFC3C4') }, uChar: { value: look.linV('#3A3D40') },
      uPv0: { value: look.linV('#A9A49D') }, uPv1: { value: look.linV('#C2BEB8') }, uPv2: { value: look.linV('#D3CFC8') },
      uWP: { value: WP },
    },
  });
  const group = new THREE.Group();
  group.name = 'student_center';
  group.add(k.mesh(mat));
  ctx.castShadow(group);

  // Pathway of Progress net: 0.36 m hexagon tiles (about 2,900 over the ribbon), see-through between them. Most are
  // polished silver mirrors, some gold-coated titanium, some textured; each is clamped at its own small tilt.
  const ppGeo = new THREE.BufferGeometry();
  ppGeo.setAttribute('position', new THREE.Float32BufferAttribute(ppPos, 3));
  ppGeo.setAttribute('aUv', new THREE.Float32BufferAttribute(ppUv, 2));
  ppGeo.setIndex(ppIdx);
  ppGeo.computeVertexNormals();
  const HEX = /* glsl */ `
varying vec2 vUv;
// x: tile coverage (antialiased), yz: cell id
vec3 hexTile(vec2 uv) {
  vec2 p = uv / 0.36, s = vec2(1.0, 1.7320508);
  vec2 a = mod(p, s) - 0.5 * s, b = mod(p - 0.5 * s, s) - 0.5 * s;
  vec2 g = dot(a, a) < dot(b, b) ? a : b;
  float d = max(dot(abs(g), vec2(0.5, 0.8660254)), abs(g.x));
  float aa = max(fwidth(d), 1e-4);
  float far = smoothstep(0.12, 0.3, length(fwidth(p)));
  return vec3(mix(clamp((0.43 - d) / aa + 0.5, 0.0, 1.0), 0.8, far), p - g);
}`;
  const ppOpts = { vertexPars: 'attribute vec2 aUv; varying vec2 vUv;', vertexMain: 'vUv = aUv;', side: THREE.DoubleSide };
  const ppMat = look.litMaterial({
    ...ppOpts,
    fragmentPars: HEX + 'uniform vec3 uGold, uSilver, uGround;',
    fragmentMain: /* glsl */ `
vec3 ht = hexTile(vUv);
alpha = ht.x;
if (alpha < 0.02) discard;
vec2 cell = floor(ht.yz * 2.0 + 0.5);
float h = hash2(cell + 11.0);
vec3 tn = normalize(n + 0.28 * (vec3(hash2b(cell), hash2(cell + 57.0), hash2b(cell + 23.0)) - 0.5));
vec3 V = normalize(vWorld - uCamPos), r = reflect(V, tn);
vec3 sky = mix(uHorizon, mix(uSkyMid, uSkyTop, smoothstep(0.3, 0.9, r.y)), smoothstep(0.0, 0.3, r.y));
vec3 env = r.y >= 0.0 ? mix(horizonColor(r), sky, smoothstep(0.0, 0.25, r.y)) : mix(horizonColor(r), uGround, smoothstep(0.0, 0.2, -r.y));
vec3 tint = h < 0.15 ? uGold : vec3(1.0);
float rough = step(0.8, h);
albedo = mix(vec3(0.05), uSilver, rough);
float sh = sunShadow(vWorld, tn);
emissive = env * tint * mix(0.85, 0.22, rough) + uSunColor * tint * pow(max(dot(r, uSunDir), 0.0), 120.0) * 2.5 * (1.0 - rough) * sh * (1.0 - uNight);`,
    uniforms: { uGold: { value: look.linV('#E2C27A') }, uSilver: { value: look.linV('#B9BCBF') }, uGround: { value: look.linV('#7C8068') } },
  });
  ppMat.alphaToCoverage = true;
  const ppMesh = new THREE.Mesh(ppGeo, ppMat);
  ppMesh.name = 'student_center:pathway_of_progress';
  group.add(ppMesh);
  ctx.castShadow(ppMesh, look.depthMaterial({ ...ppOpts, fragmentPars: HEX, depthMain: 'if (hexTile(vUv).x < 0.5) discard;' }));
  return group;
}
