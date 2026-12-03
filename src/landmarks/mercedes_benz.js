// Mercedes-Benz Stadium (2017), downtown Atlanta, 2.1 km south-west of Tech Green. Research: research/mercedes_benz.md.
// A skyline landmark: it has to read from campus and from the air, so the massing is modelled and the rest painted.
// - a glazed storefront base under a soffit on the OSM ring (w536744534);
// - eight 45-degree sectors round the roof centre: grey-blue ETFE/glass facets whose eave rises from 52 m to a 70 m
//   tip, with a tilted silver wing over each sector, so the top edge zig-zags in a pinwheel;
// - the "window to the city": an inverted triangle of glass leaning out over the east plaza (bearing 58),
//   flanked by two silver wings;
// - the roof: dark upper box where the eave is low, near-white facets, the scalloped eight-petal ETFE crown
//   (closed) up to 93 m with its dark rail ring, and two masts;
// - night: facets glow cool white, the window warm with the halo board behind it, the rail ring glows.
// No star, no wordmarks, no sculptures. One merged mesh, one material.

export const meta = {
  key: 'mercedes_benz',
  name: 'Mercedes-Benz Stadium',
  osmIds: ['w536744534'],
  anchor: [-326, 2128],
  facts: [
    'Opened 2017; home of the Falcons and Atlanta United',
    'Eight ETFE roof petals open like a camera aperture',
    'Halo board: 58 ft tall, about 1,100 ft around',
    'Hosted Super Bowl LIII and a 2026 World Cup semi-final',
  ],
};

const ID = 'w536744534';
const RING = [-345.9, 2000.2, -284.2, 2002.9, -281.2, 2005.5, -230.0, 2019.1, -192.7, 2062.7, -175.5, 2102.7,
  -182.7, 2154.4, -198.9, 2189.2, -202.7, 2200.2, -250.5, 2234.4, -305.2, 2255.7, -367.0, 2253.9, -419.1, 2237.6,
  -457.0, 2193.9, -457.7, 2189.1, -476.2, 2153.9, -468.1, 2101.0, -448.2, 2055.8, -401.6, 2021.8];
const CX = -326, CZ = 2128;               // roof centre
const WIN = 58 * Math.PI / 180;           // window bearing (centre of one sector)
// Heights above the pad (research: 93 m total; wing tips 62-72 m estimated; window top about 60 m).
const BASE = 12, LOW = 52, TIP = 70, WTOP = 62, BOX = 72, RIN = 74, PRIM = 76, PTOP = 93;
// Surface kinds (painted by the shader).
const STORE = 0, GREY = 1, WING = 2, GLASS = 3, DARK = 4, ROOF = 5, PETAL = 6;

export async function build(ctx) {
  const { THREE, look } = ctx;
  const bld = ctx.world.buildings.find((o) => o.id === ID);
  const ring = bld ? Array.from(bld.ring) : RING;
  const st = ctx.terrain.ringStats(ring);
  const Y0 = st.median, YB = st.min - 1.0;

  // Distance from the centre to the ring along compass bearing b (outermost hit).
  function rAt(b) {
    const dx = Math.sin(b), dz = -Math.cos(b), n = ring.length / 2;
    let best = 100;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = ring[i * 2] - CX, az = ring[i * 2 + 1] - CZ, ex = ring[j * 2] - CX - ax, ez = ring[j * 2 + 1] - CZ - az;
      const den = dx * ez - dz * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = (ax * ez - az * ex) / den, s = (ax * dz - az * dx) / den;
      if (t > 0 && s >= 0 && s <= 1) best = Math.max(best, t);
    }
    return best;
  }
  // Point at bearing b, `off` metres outside the ring (or at fixed radius when abs), h above the pad.
  const pt = (b, h, off, abs = false) => { const r = abs ? off : rAt(b) + off; return [CX + Math.sin(b) * r, Y0 + h, CZ - Math.cos(b) * r]; };
  const out = (b) => [Math.sin(b), 0, -Math.cos(b)];
  const tan = (b) => [Math.cos(b), 0, Math.sin(b)];

  // ------------------------------------------------------------------ writer: flat-shaded triangles
  const P = [], N = [], A = [];
  function tri(a, b, c, hint, kind, flag = 0, u = null) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-3) return;
    nx /= l; ny /= l; nz /= l;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { [b, c] = [c, b]; nx = -nx; ny = -ny; nz = -nz; }
    for (const p of [a, b, c]) {
      P.push(p[0], p[1], p[2]); N.push(nx, ny, nz);
      A.push(kind, flag, 0, u ? u(p) : Math.atan2(p[0] - CX, CZ - p[2]) * 135);
    }
  }
  const quad = (a, b, c, d, hint, kind, flag) => { tri(a, b, c, hint, kind, flag); tri(a, c, d, hint, kind, flag); };
  // Strip between two polylines of equal length.
  const strip = (lo, hi, hint, kind, flag) => { for (let i = 0; i + 1 < lo.length; i++) quad(lo[i], lo[i + 1], hi[i + 1], hi[i], hint(i), kind, flag); };

  // ------------------------------------------------------------------ base: storefront on the ring inset 2 m, soffit
  {
    const n = ring.length / 2, inr = inset(ring, 2.0);
    let u = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ax = inr[i * 2], az = inr[i * 2 + 1], bx = inr[j * 2], bz = inr[j * 2 + 1];
      const len = Math.hypot(bx - ax, bz - az), h = [(bz - az) / len, 0, -(bx - ax) / len];
      const a0 = [ax, YB, az], b0 = [bx, YB, bz], b1 = [bx, Y0 + BASE + 0.3, bz], a1 = [ax, Y0 + BASE + 0.3, az];
      const uf = ((u0) => (p) => u0 + Math.hypot(p[0] - ax, p[2] - az))(u);   // metres along the base, for the columns
      tri(a0, b0, b1, h, STORE, 0, uf); tri(a0, b1, a1, h, STORE, 0, uf);
      u += len;
      const y = Y0 + BASE;
      quad([ax, y, az], [bx, y, bz], [ring[j * 2], y, ring[j * 2 + 1]], [ring[i * 2], y, ring[i * 2 + 1]], [0, -1, 0], GREY);
    }
  }

  // ------------------------------------------------------------------ the eight sectors
  const S = 8, SUB = 4, D = (2 * Math.PI) / S, B0 = WIN - D / 2;
  const eave = (k, s) => (k === 0 ? WTOP : LOW + (TIP - LOW) * s);
  const lean = (k) => (k === 0 ? 10 : 3);
  const bear = (k, s) => B0 + (k + s) * D;
  for (let k = 0; k < S; k++) {
    const ss = Array.from({ length: SUB + 1 }, (_, i) => i / SUB);
    const lo = ss.map((s) => pt(bear(k, s), BASE, 0));
    const hi = ss.map((s) => pt(bear(k, s), eave(k, s), lean(k)));
    // the roof rings are twisted a fifth of a sector, so the facet creases run in a pinwheel
    const box = ss.map((s) => pt(bear(k, s + 0.2), BOX, -10));
    const inn = ss.map((s) => pt(bear(k, s + 0.45), RIN, 66, true));
    const hint = (i) => out(bear(k, (ss[i] + ss[i + 1]) / 2));
    strip(lo, hi, hint, GLASS, k === 0 ? 1 : 0);
    strip(hi, box, () => [0, 1, 0], ROOF, k % 2);
    strip(box, inn, () => [0, 1, 0], ROOF, k % 2);

    // the silver wings, 0.8 m proud of the glass
    const wp = (s, h, o) => pt(bear(k, s), h, o);
    if (k === 0) {
      // the window: metal flanks, inverted glass triangle between them, apex at the bottom middle
      const tl = wp(0, WTOP, 10.8), tr = wp(1, WTOP, 10.8);
      for (const [s0, s1] of [[0, 0.25], [0.25, 0.5]]) tri(tl, wp(s0, BASE, 0.8), wp(s1, BASE, 0.8), hint(0), WING);
      for (const [s0, s1] of [[0.5, 0.75], [0.75, 1]]) tri(tr, wp(s0, BASE, 0.8), wp(s1, BASE, 0.8), hint(3), WING);
    } else {
      // pinwheel wing: from low at s 0.2 up to the tip at s 1, top edge along the rising eave
      const bs = [0.2, 0.6, 1.0], ts = [0.55, 0.775, 1.0];
      const wl = bs.map((s) => wp(s, BASE, 0.8)), wh = ts.map((s) => wp(s, eave(k, s), 3.8));
      strip(wl, wh, (i) => hint(i + 2), WING);
    }

    // the joint to the next sector: wedge between the two glass edges and the step up to the box
    const b = bear(k + 1, 0), kn = (k + 1) % S;
    const base = pt(b, BASE, 0), tp = pt(b, eave(k, 1), lean(k)), tn = pt(b, eave(kn, 0), lean(kn)), x = pt(bear(k + 1, 0.2), BOX, -10);
    const hj = lean(kn) > lean(k) ? tan(b).map((v) => -v) : tan(b); // the step faces whichever sector sticks out less
    tri(base, tp, tn, hj, DARK);
    tri(tp, tn, x, hj, DARK);
  }

  // ------------------------------------------------------------------ the petal crown: 16 scalloped rim points
  {
    const top = [CX, Y0 + PTOP, CZ];
    const rim = Array.from({ length: 16 }, (_, i) => pt(WIN + (i * Math.PI) / 8 + 0.12, PRIM + (i % 2) * 1.5, i % 2 ? 64 : 72, true));
    for (let i = 0; i < 16; i++) {
      const a = rim[i], c = rim[(i + 1) % 16];
      tri(top, a, c, [0, 1, 0], PETAL);
      // skirt down to the roof so no slit shows under the rim
      quad(a, c, [c[0], Y0 + RIN - 0.5, c[2]], [a[0], Y0 + RIN - 0.5, a[2]], [(a[0] + c[0]) / 2 - CX, 0, (a[2] + c[2]) / 2 - CZ], DARK);
    }
    // two masts at the ends of the field axis
    for (const b of [WIN + Math.PI / 2, WIN - Math.PI / 2]) {
      const [mx, , mz] = pt(b, 0, 62, true), y0 = Y0 + PRIM + 2, y1 = Y0 + PTOP + 8, w = 0.4;
      const c = [[mx - w, mz - w], [mx + w, mz - w], [mx + w, mz + w], [mx - w, mz + w]];
      for (let i = 0; i < 4; i++) {
        const p = c[i], q = c[(i + 1) % 4];
        quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [(p[0] + q[0]) / 2 - mx, 0, (p[1] + q[1]) / 2 - mz], DARK);
      }
    }
  }

  // ------------------------------------------------------------------ mesh
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('aK', new THREE.Float32BufferAttribute(A, 4));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, material(look, Y0));
  mesh.matrixAutoUpdate = false;
  mesh.name = 'mercedes_benz:body';
  const group = new THREE.Group();
  group.name = 'landmark:mercedes_benz';
  group.add(mesh);
  ctx.castShadow(group);

  // ------------------------------------------------------------------ collision: shell, upper box, crown
  const F = (a) => new Float32Array(a);
  const C = ctx.collide;
  C.addPolygon(F(ring), { top: Y0 + 60, bottom: YB, id: 'mercedes_benz:shell' });
  const boxR = [];
  for (let i = 0; i < 32; i++) { const p = pt((i / 32) * 2 * Math.PI, 0, -10); boxR.push(p[0], p[2]); }
  C.addPolygon(F(boxR), { top: Y0 + BOX, bottom: Y0 + 60, id: 'mercedes_benz:box' });
  // stepped crown so the collider follows the cone (about 77 m at the rim to 93 m at the centre)
  for (const [r, t] of [[60, 79], [45, 82.5], [30, 86], [15, 89.5]]) C.addCircle(CX, CZ, r, { top: Y0 + t, bottom: Y0 + BOX, id: 'mercedes_benz:crown' + r });
  ctx.treeless.push(F(inset(ring, -4)));
  // The Home Depot Backyard (old Georgia Dome site): an open event lawn, no groves
  for (const id of ['w25312496', 'w800491486', 'w800491487']) { const a = ctx.world.areas.find((o) => o.id === id); if (a) ctx.treeless.push(a.ring); }
  return group;
}

// Ring moved inward by d (bisector offset; negative d moves it out). Outer rings have positive signed area.
function inset(r, d) {
  const n = r.length / 2, o = [];
  for (let i = 0; i < n; i++) {
    const p = (i + n - 1) % n, q = (i + 1) % n;
    const e1x = r[i * 2] - r[p * 2], e1z = r[i * 2 + 1] - r[p * 2 + 1], e2x = r[q * 2] - r[i * 2], e2z = r[q * 2 + 1] - r[i * 2 + 1];
    const l1 = Math.hypot(e1x, e1z) || 1, l2 = Math.hypot(e2x, e2z) || 1;
    const n1x = -e1z / l1, n1z = e1x / l1, n2x = -e2z / l2, n2z = e2x / l2, k = d / (1 + n1x * n2x + n1z * n2z);
    o.push(r[i * 2] + (n1x + n2x) * k, r[i * 2 + 1] + (n1z + n2z) * k);
  }
  return o;
}

function material(look, y0) {
  const u = (hex) => ({ value: look.linV(hex) });
  return look.litMaterial({
    uniforms: {
      uY0: { value: y0 }, uC: { value: [CX, CZ] },
      uStoreG: u('#4F6170'), uCol: u('#9EA4A9'), uWing: u('#B8BEC4'), uGl: u('#8FA3B3'), uGrid: u('#E4E7EA'),
      uDark: u('#6C737B'), uRoof: u('#CED2D4'), uPet: u('#E8EBEC'), uSeam: u('#BFC5C9'), uRail: u('#4A5056'),
      uInt: u('#7590A6'), uCool: u('#CFE3F2'), uWarm: u('#FFD9A0'), uHalo: u('#F4F1EA'), uHalo2: u('#E0533A'),
    },
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: /* glsl */ `
varying vec4 vK;
uniform float uY0; uniform vec2 uC;
uniform vec3 uStoreG, uCol, uWing, uGl, uGrid, uDark, uRoof, uPet, uSeam, uRail, uInt, uCool, uWarm, uHalo, uHalo2;
float thin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float gridL(float x, float p, float hw, float aa) { return thin(abs(fract(x / p + 0.5) - 0.5) * p, hw, aa); }
vec3 skyRefl(vec3 R, vec3 nn) {
  vec3 rf = reflect(R, nn);
  vec3 s = mix(uHorizon, uSkyMid, clamp(rf.y * 1.6 + 0.15, 0.0, 1.0));
  s = mix(vec3(0.09, 0.095, 0.1) + uHorizon * 0.18, s, smoothstep(-0.02, 0.22, rf.y));
  return mix(s, vec3(luma(s)), 0.35);
}
// The halo board's soft video: a slow gradient of cool white and red-orange, no content.
vec3 halo(float a) { return mix(uHalo, uHalo2, 0.5 + 0.5 * cos(a * 2.0 + uTime * 0.4)); }`,
    fragmentMain: /* glsl */ `
int kind = int(vK.x + 0.5);
float u = vK.w, y = vWorld.y, h = y - uY0;
float au = max(fwidth(u), 1e-3), av = max(fwidth(y), 1e-3);
vec3 R = normalize(vWorld - uCamPos);
float fres = 0.2 + 0.6 * pow(1.0 - max(-dot(R, n), 0.04), 3.0);
vec2 d = vWorld.xz - uC;
float rr = length(d), ang = atan(d.x, -d.y);
vec3 glow = vec3(0.0);
if (kind == 0) {
  // storefront: glass between grey columns about 9.5 m apart, a transom at 5 m
  float col = gridL(u, 9.5, 0.45, au), tr = thin(abs(h - 5.0), 0.15, av);
  vec3 g = mix(uStoreG, skyRefl(R, n) * 0.7, fres * 0.7);
  float m = max(col, tr * 0.8);
  albedo = mix(g, uCol, m);
  glow = uWarm * (0.18 + 0.1 * vnoise(vec2(u * 0.11, 0.0))) * (1.0 - m) * (1.0 - tr);
} else if (kind == 1) {
  albedo = uCol;
} else if (kind == 2) {
  // silver wing: faint horizontal panel joints, fading out with distance
  float j = gridL(y, 1.6, 0.04, av) * (1.0 - smoothstep(0.05, 0.4, av));
  albedo = uWing * (0.96 + 0.06 * vnoise(vWorld.xz * 0.05 + y * 0.02)) * (1.0 - 0.12 * j);
} else if (kind == 3) {
  bool win = vK.y > 0.5;
  float pu = win ? 15.5 : 5.0, pv = win ? 6.5 : 4.5;
  float g = max(gridL(u, pu, win ? 0.35 : 0.18, au), gridL(h, pv, win ? 0.3 : 0.15, av));
  g *= 1.0 - smoothstep(0.3, 1.5, max(au, av) / (win ? 1.0 : 0.5)) * 0.6;
  vec3 tint = win ? uInt : uGl;
  vec3 gl = mix(tint, skyRefl(R, n) * (win ? 0.85 : 1.0), fres * (win ? 0.8 : 0.55));
  albedo = mix(gl, uGrid, g);
  if (win) {
    // seen through the window: the bowl lights, and the halo board as a band about 35-52 m up
    float band = smoothstep(33.0, 36.0, h) * (1.0 - smoothstep(50.0, 53.0, h));
    glow = (uWarm * (0.3 + 0.15 * smoothstep(20.0, 0.0, h)) * (1.0 - band) + halo(u * 0.02) * band * 0.9) * (1.0 - g);
  } else {
    glow = uCool * 0.16 * (1.0 - g) * (0.8 + 0.4 * vnoise(vWorld.xz * 0.03 + h * 0.05));
  }
} else if (kind == 4) {
  albedo = uDark;
} else if (kind == 5) {
  // outer roof: the steep set-back box is dark metal, the shallow facets near-white
  float k = smoothstep(0.62, 0.72, n.y);
  albedo = mix(uDark, uRoof * (vK.y > 0.5 ? 0.9 : 1.0), k);
  glow = uCool * 0.05 * k;
} else {
  // ETFE petals: fine radial seams, a pinwheel of eight darker overlap lines, the rail ring at r 45
  float sa = rr * 0.0523;   // metres per 3 degrees at this radius
  float aw = max(fwidth(ang * rr), 0.02);
  float seam = gridL(ang * rr, max(sa, 0.5), 0.12, aw) * (1.0 - smoothstep(0.1, 0.6, aw));
  float pin = thin(abs(fract((ang + rr * 0.006) / 0.7854 + 0.5) - 0.5) * 0.7854 * rr, 0.6, aw);
  float rail = thin(abs(rr - 45.0), 1.2, max(fwidth(rr), 0.05));
  albedo = mix(uPet, uSeam, seam * 0.7) * (0.97 + 0.06 * step(0.5, fract((ang + rr * 0.006) / 0.7854)));
  albedo = mix(albedo, uRail, pin * 0.6);
  albedo = mix(albedo, uRail, rail);
  glow = uPet * 0.08 + halo(ang) * rail * 1.2;
}
emissive += glow * uNight;
`,
  });
}
