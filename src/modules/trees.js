// Trees, grass and street furniture. Atlanta is "the city in a forest".
// - Placement (seeded, same every load): mapped OSM trees, street trees every 10-15 m on both sides, campus walks,
//   dense woods, lawn edges and park groves (never a grid), Home Park yards and a light canopy elsewhere. Tested
//   against a 2.5 m cover raster (roads, paths, paved areas, water, buildings) with distance fields, plus
//   ctx.ground.coverAt when the ground module provides it.
// - Four species (willow oak, southern magnolia, crepe myrtle, loblolly pine): a branching skeleton with
//   leaf-cluster cards, spherical normals, darker toward the heart. Tiers: full (near), simplified crown (mid),
//   billboard blob (far, one static mesh), crossfaded per tree with screen dither; near and mid re-picked every
//   25 m of camera travel, and only what the camera can see is drawn. Shadows: leaf cards within ~45 m, a lumpy crown stand-in beyond (shadow pass only).
// - Grass tufts in clumps near the camera. GT lamp posts (some with navy and Tech Gold banners), benches, bins and
//   bike racks. Every lamp goes into the lamp map (U.uLampMap), from which look.js lights all that stands near it.
import * as THREE from 'three';
import { inRing } from '../ui/places.js';
import { inside, regionOf } from '../regions/rects.js';
import { createView } from '../core/view.js';
import { wait } from '../core/breathe.js';

const TAU = Math.PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ deterministic randomness
function hash(x, z, s = 0) {
  let h = Math.imul(Math.round(x * 64) | 0, 0x27d4eb2d) ^ Math.imul(Math.round(z * 64) | 0, 0x165667b1) ^ Math.imul(s + 977, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z);
  let u = x - xi, v = z - zi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = hash(xi, zi, 5), b = hash(xi + 1, zi, 5), c = hash(xi, zi + 1, 5), d = hash(xi + 1, zi + 1, 5);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function mulberry(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------ tiny geometry builder
// colour is vec4: rgb = albedo (linear), a = flex (trees: leaf flutter) or glow (furniture). uv.x < 0 marks wood.
// v() adds a vertex used once; add() adds a shared vertex whose triangles the caller indexes (leaf cards).
class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.t = []; this.i = []; }
  add(p, n, c, a, u, w) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c.r, c.g, c.b, a); this.t.push(u, w); return this.p.length / 3 - 1; }
  v(p, n, c, a, u, w) { this.i.push(this.add(p, n, c, a, u, w)); }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 4));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2));
    g.setIndex(this.i);
    return g;
  }
}
// Tapered prism from a (radius r0) to b (radius r1), outward winding.
function tube(G, a, b, r0, r1, sides, c0, c1, f0 = 0, f1 = 0, u = -1) {
  const d = V().subVectors(b, a).normalize();
  const e1 = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0);
  e1.cross(d).normalize();
  const e2 = V().crossVectors(d, e1);
  for (let k = 0; k < sides; k++) {
    const t0 = (k / sides) * TAU, t1 = ((k + 1) / sides) * TAU;
    const n0 = e1.clone().multiplyScalar(Math.cos(t0)).addScaledVector(e2, Math.sin(t0));
    const n1 = e1.clone().multiplyScalar(Math.cos(t1)).addScaledVector(e2, Math.sin(t1));
    const A0 = a.clone().addScaledVector(n0, r0), A1 = a.clone().addScaledVector(n1, r0);
    const B0 = b.clone().addScaledVector(n0, r1), B1 = b.clone().addScaledVector(n1, r1);
    G.v(A0, n0, c0, f0, u, 0); G.v(A1, n1, c0, f0, u, 0); G.v(B1, n1, c1, f1, u, 0);
    G.v(A0, n0, c0, f0, u, 0); G.v(B1, n1, c1, f1, u, 0); G.v(B0, n0, c1, f1, u, 0);
  }
}
// Surface of revolution from a [radius, y] profile.
function lathe(G, prof, sides, col, a = 0) {
  for (let i = 0; i + 1 < prof.length; i++) {
    const [r0, y0] = prof[i], [r1, y1] = prof[i + 1];
    const L = Math.hypot(y1 - y0, r1 - r0) || 1, ny = -(r1 - r0) / L, nr = (y1 - y0) / L;
    for (let k = 0; k < sides; k++) {
      const c0 = Math.cos((k / sides) * TAU), s0 = Math.sin((k / sides) * TAU);
      const c1 = Math.cos(((k + 1) / sides) * TAU), s1 = Math.sin(((k + 1) / sides) * TAU);
      const A0 = V(r0 * c0, y0, r0 * s0), A1 = V(r0 * c1, y0, r0 * s1), B0 = V(r1 * c0, y1, r1 * s0), B1 = V(r1 * c1, y1, r1 * s1);
      const N0 = V(nr * c0, ny, nr * s0), N1 = V(nr * c1, ny, nr * s1);
      G.v(A0, N0, col, a, 0, 0); G.v(B1, N1, col, a, 0, 0); G.v(A1, N1, col, a, 0, 0);
      G.v(A0, N0, col, a, 0, 0); G.v(B0, N0, col, a, 0, 0); G.v(B1, N1, col, a, 0, 0);
    }
  }
}
// Lumpy closed ellipsoid (lat-long, outward winding): the shadow stand-in for a crown.
function blob(G, c, r, col, rnd) {
  const R = 4, S = 8, P = [];
  for (let i = 0; i <= R; i++) for (let j = 0; j < S; j++) {
    const th = (i / R) * Math.PI, ph = ((j + (i % 2) * 0.5) / S) * TAU, k = i === 0 || i === R ? 1 : 0.85 + rnd() * 0.3;
    const d = V(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph));
    P.push([V(c.x + d.x * r.x * k, c.y + d.y * r.y * k, c.z + d.z * r.z * k), d]);
  }
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) {
    const A = P[i * S + j], B = P[(i + 1) * S + j], C = P[i * S + ((j + 1) % S)], D = P[(i + 1) * S + ((j + 1) % S)];
    for (const [p, d] of [A, C, B, C, D, B]) G.v(p, d, col, 0, -1, 0);
  }
}
const BOX = [
  [[1, 0, 0], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]], [[-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]],
  [[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]], [[0, -1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]],
  [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]],
];
function box(G, cx, cy, cz, sx, sy, sz, col, a = 0) {
  for (const [n, q] of BOX) {
    const P = q.map(([x, y, z]) => V(cx + (x * sx) / 2, cy + (y * sy) / 2, cz + (z * sz) / 2)), N = V(...n);
    for (const i of [0, 1, 2, 0, 2, 3]) G.v(P[i], N, col, a, 0, 0);
  }
}
// One quad, both faces. flex = banner sway weight per corner (uv.y).
function quad2(G, P, n, col, flex) {
  const N = n.clone().negate();
  for (const i of [0, 1, 2, 0, 2, 3]) G.v(P[i], n, col, 0, 0, flex[i]);
  for (const i of [0, 2, 1, 0, 3, 2]) G.v(P[i], N, col, 0, 0, flex[i]);
}

// ------------------------------------------------------------------ GLSL shared by the tree tiers
const IGN = 'float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }';
const TREE_VPARS = /* glsl */ `
uniform vec4 uLod;
varying vec2 vUv;
varying float vFadeA;
varying float vFadeB;
varying float vSeed;
#ifdef SHADOW
uniform float uCardR;
uniform vec4 uShadowParams;
varying vec3 vCut;
#endif`;
const TREE_VWORLD = /* glsl */ `
  vec3 base = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz;
  vSeed = hash2(floor(base.xz * 1.3));
  float hh = max(wp.y - base.y, 0.0);
  float gust = vnoise(base.xz * 0.011 + uTime * vec2(0.07, 0.04));
  float sway = (0.3 + 0.7 * gust) * (0.85 + 0.15 * sin(uTime * (1.1 + vSeed) + vSeed * 6.2832));
  wp.xz += uWind * sway * hh * hh * 0.0011;
  wp.xyz += color.a * (0.025 + 0.05 * gust) * vec3(sin(uTime * 5.7 + wp.y * 1.3 + vSeed * 20.0), 0.5 * sin(uTime * 4.3 + wp.x * 1.1), sin(uTime * 6.4 + wp.z * 1.2));
  float dCam = distance(base, uCamPos);
  vFadeA = clamp((dCam - uLod.x - (vSeed - 0.5) * uLod.y) / 6.0 + 0.5, 0.0, 1.0);
  vFadeB = clamp((dCam - uLod.z - (vSeed - 0.5) * uLod.w) / 16.0 + 0.5, 0.0, 1.0);
  // Shadow pass: leaf cards (SHADOW 0) cast within uCardR, the crown stand-in (SHADOW 1) beyond (collapsed triangles draw
  // nothing). Over the last 6 m each texel takes one or the other, by its place from the tree's foot, so the pattern
  // stays put when the map slides along with the player (the place is not rounded: a foot between two texels would flip).
#ifdef SHADOW
  vec4 foot = projectionMatrix * viewMatrix * vec4(base, 1.0);
  vCut = vec3((foot.xy * 0.5 + 0.5) / uShadowParams.x, clamp((dCam - uCardR - (vSeed - 0.5) * 16.0) / 6.0 + 1.0, 0.0, 1.0));
  if (vCut.z == 1.0 - float(SHADOW)) wp.xyz = base;
#elif TIER == 0
  if (vFadeA == 1.0) wp.xyz = base;   // tierCut would drop every pixel
#else
  if (vFadeA == 0.0 || vFadeB == 1.0) wp.xyz = base;
#endif`;
const TREE_FPARS = /* glsl */ `
uniform sampler2D uLeaf;
varying vec2 vUv;
varying float vFadeA;
varying float vFadeB;
varying float vSeed;
${IGN}
#ifdef SHADOW
varying vec3 vCut;
bool shadowCut() { return (ign(gl_FragCoord.xy - vCut.xy) < vCut.z) == (SHADOW == 0); }
#endif
bool tierCut() {
  float d = ign(gl_FragCoord.xy);
#if TIER == 0
  return d < vFadeA;
#else
  return d >= vFadeA || d < vFadeB;
#endif
}
float leafCut() {   // alpha threshold that relaxes on far mips so crowns keep their mass
  vec2 t = fwidth(vUv) * 512.0;
  return 0.5 - 0.05 * clamp(log2(max(max(t.x, t.y), 1.0)), 0.0, 5.0);
}`;

const OAK = 0, MAG = 1, CREPE = 2, PINE = 3;
const K_LAWN = 2, K_WOOD = 3, K_PATH = 8, K_ROAD = 9, K_PAVED = 10, K_WATER = 11, K_BLDG = 12;
const F_CAMPUS = 16, F_HOME = 32, F_URBAN = 64, F_OPEN = 128;   // F_OPEN: sports lawns and quads stay open

// Where every tree and piece of street furniture stands, and what lies on the ground there. Run once for the campus and
// the city, and again for each region (ctx.region) on its own world, in small steps: `if (due()) await ctx.rest()`.
export async function place(ctx) {
  const { world, region } = ctx;
  // (at boot, behind the loading screen, it gives way every 50 ms too, as ground.js does; never outside a page: the tests)
  let rested = performance.now();
  const due = ctx.due || (typeof document === 'undefined' ? () => false : () => performance.now() - rested > 50), rest = ctx.rest || (async () => { await wait(); rested = performance.now(); });
  // ================================================================ cover rasters and distance fields
  // Two rasters on the terrain's grid lines from (X0, Z0): 2.5 m over world.core plus FM metres (FIN), 5 m over the
  // whole terrain. Lookups inside FIN use the fine one, which reaches 70 m further so its distance fields (which stop
  // at 63.75 m) are exact there. Cells are indexed from X0 / Z0 and IO / JO keep the per-cell hashes keyed to the old
  // -2400 origin, so trees inside FIN stay exactly where the single 2.5 m raster put them.
  const C = 2.5, X0 = ctx.terrain.x0, Z0 = ctx.terrain.z0, FM = 80;
  const core = world.core || [X0, Z0, ctx.terrain.xMax, ctx.terrain.zMax];
  const FIN = [core[0] - FM, core[1] - FM, core[2] + FM, core[3] + FM];
  function grid(c, x0, z0, x1, z1) {   // cells [oi, oi + nx) x [oj, oj + nz) of size c, clamped to the terrain
    const NX = Math.ceil((ctx.terrain.xMax - X0) / c), NZ = Math.ceil((ctx.terrain.zMax - Z0) / c);
    const oi = clamp(Math.floor((x0 - X0) / c), 0, NX), oj = clamp(Math.floor((z0 - Z0) / c), 0, NZ);
    const nx = clamp(Math.ceil((x1 - X0) / c), oi, NX) - oi, nz = clamp(Math.ceil((z1 - Z0) / c), oj, NZ) - oj;
    return { c, oi, oj, nx, nz, io: Math.round((X0 + 2400) / c), jo: Math.round((Z0 + 2400) / c), cls: new Uint8Array(nx * nz) };
  }
  const FINE = grid(C, FIN[0] - 70, FIN[1] - 70, FIN[2] + 70, FIN[3] + 70), COARSE = region ? null : grid(5, X0, Z0, ctx.terrain.xMax, ctx.terrain.zMax);
  const GRIDS = region ? [FINE] : [FINE, COARSE];
  const gridAt = (x, z) => (region || x >= FIN[0] && x < FIN[2] && z >= FIN[1] && z < FIN[3] ? FINE : COARSE);
  const cellOf = (G, x, z) => {
    const i = Math.floor((x - X0) / G.c) - G.oi, j = Math.floor((z - Z0) / G.c) - G.oj;
    return i < 0 || j < 0 || i >= G.nx || j >= G.nz ? -1 : j * G.nx + i;
  };
  const setK = (v) => (cls, k) => { if ((cls[k] & 15) < v) cls[k] = (cls[k] & 0xf0) | v; };
  const setF = (f) => (cls, k) => { cls[k] |= f; };
  function fillPoly(rings, fn) {   // even-odd over all rings, cell centres inside
    let z0 = Infinity, z1 = -Infinity;
    for (const r of rings) for (let i = 1; i < r.length; i += 2) { if (r[i] < z0) z0 = r[i]; if (r[i] > z1) z1 = r[i]; }
    for (const G of GRIDS) {
      const c = G.c, { oi, oj, nx, cls } = G;
      const j0 = Math.max(oj, Math.ceil((z0 - Z0) / c - 0.5)), j1 = Math.min(oj + G.nz - 1, Math.floor((z1 - Z0) / c - 0.5));
      const xs = [];
      for (let j = j0; j <= j1; j++) {
        const z = Z0 + (j + 0.5) * c;
        xs.length = 0;
        for (const r of rings) {
          const n = r.length / 2;
          for (let i = 0, k = n - 1; i < n; k = i++) {
            const za = r[i * 2 + 1], zb = r[k * 2 + 1];
            if ((za > z) !== (zb > z)) xs.push(r[i * 2] + ((z - za) / (zb - za)) * (r[k * 2] - r[i * 2]));
          }
        }
        xs.sort((a, b) => a - b);
        for (let q = 0; q + 1 < xs.length; q += 2) {
          const i0 = Math.max(oi, Math.ceil((xs[q] - X0) / c - 0.5)), i1 = Math.min(oi + nx - 1, Math.floor((xs[q + 1] - X0) / c - 0.5));
          for (let i = i0; i <= i1; i++) fn(cls, (j - oj) * nx + i - oi);
        }
      }
    }
  }
  function fillSeg(ax, az, bx, bz, r, fn) {
    const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1e-9;
    for (const G of GRIDS) {
      const c = G.c, { oi, oj, nx, cls } = G;
      const i0 = Math.max(oi, Math.floor((Math.min(ax, bx) - r - X0) / c)), i1 = Math.min(oi + nx - 1, Math.floor((Math.max(ax, bx) + r - X0) / c));
      const j0 = Math.max(oj, Math.floor((Math.min(az, bz) - r - Z0) / c)), j1 = Math.min(oj + G.nz - 1, Math.floor((Math.max(az, bz) + r - Z0) / c));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = X0 + (i + 0.5) * c - ax, pz = Z0 + (j + 0.5) * c - az;
        const t = clamp((px * vx + pz * vz) / l2, 0, 1), dx = px - vx * t, dz = pz - vz * t;
        if (dx * dx + dz * dz <= r * r) fn(cls, (j - oj) * nx + i - oi);
      }
    }
  }
  const AREA_K = { wood: K_WOOD, grass: K_LAWN, water: K_WATER, plaza: K_PAVED, parking: K_PAVED, pitch: K_PAVED, track: K_PAVED, stadium: K_PAVED, bridge: K_PAVED, sand: K_PAVED, playground: K_PAVED, sports: K_PAVED, dirt: K_PAVED };
  const AREA_F = { campus: region?.urban ? F_URBAN : F_CAMPUS, lu_residential: F_HOME, lu_commercial: F_URBAN, lu_retail: F_URBAN, lu_industrial: F_URBAN, lu_railway: F_URBAN, lu_garages: F_URBAN };
  for (const r of world.campus) fillPoly([r], setF(F_CAMPUS));
  for (const a of world.areas) {
    if (due()) await rest();
    const rings = a.holes ? [a.ring, ...a.holes] : [a.ring];
    if (AREA_F[a.kind]) fillPoly(rings, setF(AREA_F[a.kind]));
  }
  for (const a of world.areas) {
    if (due()) await rest();
    const rings = a.holes ? [a.ring, ...a.holes] : [a.ring];
    const k = a.kind === 'grass' && (a.tag === 'turf' || a.tag === 'golf_course') ? K_PAVED : AREA_K[a.kind];
    if (k) fillPoly(rings, setK(k));
    if (a.kind === 'grass' && (a.tag === 'recreation_ground' || /soccer|football|fitness/.test(a.tag))) fillPoly(rings, setF(F_OPEN));
  }
  const PATHS = new Set(['footway', 'path', 'cycleway', 'steps', 'pedestrian', 'bridleway', 'track', 'corridor']);
  for (const r of world.roads) {
    if (due()) await rest();
    if (r.tunnel) continue;
    const fn = setK(PATHS.has(r.kind) ? K_PATH : K_ROAD), hw = r.width / 2 + 0.6, p = r.pts;
    for (let i = 0; i + 3 < p.length; i += 2) fillSeg(p[i], p[i + 1], p[i + 2], p[i + 3], hw, fn);
  }
  for (const b of world.buildings) if (!b.part || !b.of) fillPoly(b.holes ? [b.ring, ...b.holes] : [b.ring], setK(K_BLDG));
  for (const r of ctx.treeless || []) fillPoly([r], setK(K_BLDG));   // landmark plazas and structures

  // Chamfer distance (units of 0.25 m, 255 = 63.75 m or more) to the nearest cell passing `test`.
  async function distField(G, test) {   // (a pause between rows now and then: the same numbers)
    const { nx: NX, nz: NZ, cls } = G, A = 4 * G.c, B = Math.round(5.6 * G.c), d = new Uint8Array(NX * NZ);
    const lut = new Uint8Array(16).map((_, c) => (test(c) ? 0 : 255));
    for (let k = 0; k < d.length; k++) d[k] = lut[cls[k] & 15];
    for (let j = 0; j < NZ; j++) for (let i = 0, k = j * NX; i < NX; i++, k++) {
      if (!i && !(j & 63) && due()) await rest();
      let v = d[k];
      if (!v) continue;
      if (i > 0 && d[k - 1] + A < v) v = d[k - 1] + A;
      if (j > 0) {
        if (d[k - NX] + A < v) v = d[k - NX] + A;
        if (i > 0 && d[k - NX - 1] + B < v) v = d[k - NX - 1] + B;
        if (i < NX - 1 && d[k - NX + 1] + B < v) v = d[k - NX + 1] + B;
      }
      d[k] = v;
    }
    for (let j = NZ - 1; j >= 0; j--) for (let i = NX - 1, k = j * NX + NX - 1; i >= 0; i--, k--) {
      if (i === NX - 1 && !(j & 63) && due()) await rest();
      let v = d[k];
      if (!v) continue;
      if (i < NX - 1 && d[k + 1] + A < v) v = d[k + 1] + A;
      if (j < NZ - 1) {
        if (d[k + NX] + A < v) v = d[k + NX] + A;
        if (i < NX - 1 && d[k + NX + 1] + B < v) v = d[k + NX + 1] + B;
        if (i > 0 && d[k + NX - 1] + B < v) v = d[k + NX - 1] + B;
      }
      d[k] = v;
    }
    return d;
  }
  for (const G of GRIDS) {
    if (due()) await rest();
    G.hard = await distField(G, (c) => c >= K_PATH);
    if (due()) await rest();
    G.bld = await distField(G, (c) => c === K_BLDG);
  }
  const hardAt = (x, z) => { const G = gridAt(x, z), k = cellOf(G, x, z); return k < 0 || !G.hard ? 0 : G.hard[k] * 0.25; };
  const bldAt = (x, z) => { const G = gridAt(x, z), k = cellOf(G, x, z); return k < 0 ? 0 : G.bld[k] * 0.25; };
  const clsAt = (x, z) => { const G = gridAt(x, z), k = cellOf(G, x, z); return k < 0 ? K_BLDG : G.cls[k]; };
  // Anything the ground module says is not soil vetoes a tree, a prop or a tuft.
  const cover = ctx.ground && typeof ctx.ground.coverAt === 'function' ? (x, z) => ctx.ground.coverAt(x, z) : null;
  const SOIL = new Set(['grass', 'lawn', 'wood', 'forest', 'dirt', 'soil', 'ground', 'clay', 'yard', 'park', 'garden', 'meadow', 'mulch', 'bare', 'earth']);
  const soil = (x, z) => !cover || SOIL.has(cover(x, z));
  // Exact distance to road and path ribbons, for trunks and tufts at walk edges (the 2.5 m raster is too coarse there).
  const SG = 32, segs = new Map();
  for (const r of world.roads) {
    if (due()) await rest();
    if (r.tunnel) continue;
    const p = r.pts, hw = r.width / 2, m = hw + 2, car = !PATHS.has(r.kind);
    for (let i = 0; i + 3 < p.length; i += 2) {
      const s = [p[i], p[i + 1], p[i + 2], p[i + 3], hw, +car];   // (a number: the six then lie in one block)
      for (let a = Math.floor((Math.min(s[0], s[2]) - m) / SG); a <= Math.floor((Math.max(s[0], s[2]) + m) / SG); a++) {
        for (let b = Math.floor((Math.min(s[1], s[3]) - m) / SG); b <= Math.floor((Math.max(s[1], s[3]) + m) / SG); b++) {
          const k = a * 65536 + b, l = segs.get(k);
          if (l) l.push(s); else segs.set(k, [s]);
        }
      }
    }
  }
  function onHard(x, z, margin, carOnly = false) {   // within margin (<= 2 m) of a road (or path) edge
    const l = segs.get(Math.floor(x / SG) * 65536 + Math.floor(z / SG));
    if (l) for (const [ax, az, bx, bz, hw, car] of l) {
      if (carOnly && !car) continue;
      const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < hw + margin) return true;
    }
    return false;
  }
  // A trunk or a post inside a carriageway (to its edge + `near` m) moves out to edge + `to` m along the normal; null when
  // that lands in another carriageway or a building. Vehicles collide with both (wreck.pushOut).
  const inStreet = (x, z) => { for (let a = 0; a < TAU; a += TAU / 8) if (ctx.ground?.paved?.(x + Math.cos(a) * 0.5, z + Math.sin(a) * 0.5)) return true; return false; };
  function offRoad(x, z, near, to) {   // off the drawn corners and tapers too (ground.js paved): to the nearest place behind the kerb
    const o = offLine(x, z, near, to);
    if (!o || !inStreet(o[0], o[1])) return o;
    for (let r = 0.4; r < 6; r += 0.4) for (let a = 0; a < TAU; a += TAU / 12) { const X = o[0] + Math.cos(a) * r, Z = o[1] + Math.sin(a) * r; if (!inStreet(X, Z) && !onHard(X, Z, 0.3, true)) return (clsAt(X, Z) & 15) === K_BLDG ? null : [X, Z]; }
    return null;
  }
  function offLine(x, z, near = 0.3, to = 0.8) {
    for (let pass = 0; pass < 3; pass++) {
      const l = segs.get(Math.floor(x / SG) * 65536 + Math.floor(z / SG));
      let moved = false;
      if (l) for (const [ax, az, bx, bz, hw, car] of l) {
        if (!car) continue;
        const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / (L * L), 0, 1);
        const cx = ax + dx * t, cz = az + dz * t, d = Math.hypot(x - cx, z - cz);
        if (d >= hw + near) continue;
        const sd = (x - ax) * dz - (z - az) * dx < 0 ? 1 : -1;   // which side of the centreline
        const nx = d > 0.05 ? (x - cx) / d : (-dz / L) * sd, nz = d > 0.05 ? (z - cz) / d : (dx / L) * sd;
        x = cx + nx * (hw + to); z = cz + nz * (hw + to); moved = true;
      }
      if (!moved) return pass && (clsAt(x, z) & 15) === K_BLDG ? null : [x, z];
    }
    return null;
  }

  // Juniper St's bike lane is a way of its own with planters between it and the street (ground.js planters). A post or
  // trunk on the lane or on that strip (to the lane's left) goes to the sidewalk behind the lane.
  const bikeways = world.roads.filter((r) => /^Juniper St One-Way/.test(r.name));
  function offStrip(x, z) {
    for (const { pts: p, width } of bikeways) for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, L = Math.hypot(dx, dz);
      const s = ((x - ax) * dx + (z - az) * dz) / L, u = ((x - ax) * dz - (z - az) * dx) / L, out = -(width / 2 + 1.1);   // s along, u to the left
      if (s >= -1 && s <= L + 1 && u > out && u < 5.5) return [ax + (dx * s + dz * out) / L, az + (dz * s - dx * out) / L];
    }
    return [x, z];
  }

  // ================================================================ placement
  const SPEC = [{ R: 7.5, gap: 5.0 }, { R: 4.6, gap: 3.6 }, { R: 3.0, gap: 2.6 }, { R: 4.0, gap: 3.2 }];
  const WALL = [0.8, 0.95, 0.95, 0.75];   // share of the crown radius that must clear a wall
  const MIX = {   // oak, magnolia, crepe myrtle, pine
    street: [0.72, 0.05, 0.18, 0.05], campus: [0.46, 0.22, 0.19, 0.13], wood: [0.5, 0.08, 0.02, 0.4],
    park: [0.55, 0.14, 0.12, 0.19], yard: [0.5, 0.12, 0.2, 0.18], fill: [0.55, 0.1, 0.1, 0.25], urban: [0.45, 0.1, 0.4, 0.05],
  };
  const OC = 6, occ = new Map();
  const okey = (i, j) => i * 65536 + j;
  function roomFor(x, z, r) {
    const i0 = Math.floor((x - 9) / OC), i1 = Math.floor((x + 9) / OC), j0 = Math.floor((z - 9) / OC), j1 = Math.floor((z + 9) / OC);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const a = occ.get(okey(i, j));
      if (a) for (let q = 0; q < a.length; q += 3) {
        const dx = a[q] - x, dz = a[q + 1] - z, rr = Math.max(r, a[q + 2]);
        if (dx * dx + dz * dz < rr * rr) return false;
      }
    }
    return true;
  }
  function occupy(x, z, r) {
    const k = okey(Math.floor(x / OC), Math.floor(z / OC));
    let a = occ.get(k);
    if (!a) occ.set(k, (a = []));
    a.push(x, z, r);
  }
  // Exact ctx.treeless test (the 5 m class raster misses cells whose centre is outside a thin ring, e.g. trail edges).
  const TL = new Map(), TLC = 32;   // 32 m cell -> treeless rings whose bbox touches it
  for (const r of ctx.treeless || []) {
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (let i = 0; i < r.length; i += 2) { a = Math.min(a, r[i]); c = Math.max(c, r[i]); b = Math.min(b, r[i + 1]); d = Math.max(d, r[i + 1]); }
    for (let i = Math.floor(a / TLC); i <= Math.floor(c / TLC); i++) for (let j = Math.floor(b / TLC); j <= Math.floor(d / TLC); j++) {
      const k = okey(i, j), l = TL.get(k);
      if (l) l.push(r); else TL.set(k, [r]);
    }
  }
  const ringsAt = (x, z) => (TL.get(okey(Math.floor(x / TLC), Math.floor(z / TLC))) || []).filter((r) => inRing(r, x, z));
  const treeless = (x, z) => ringsAt(x, z).length > 0;
  // ty: the height a tree stands at, or NaN for the terrain. Only landmark trees on a lid set it (the 5th Street
  // Bridge's planters stand on the deck, not on the motorway under it). Under a road bridge (BeltLine trees under
  // Highland Ave) a tree stays on the ground, so plain bridge decks do not count.
  const tx = [], tz = [], tsp = [], tsc = [], ty = [], th = [];   // th: the stretch in height, where it was measured
  const lids = (ctx.ground?.decks || []).filter((d) => d.kind === 'lid');
  const deckY = (x, z) => (region?.decks?.on(x, z) ? region.decks.over(x, z) : NaN);   // downtown's plazas and viaducts
  // (a ring's box first, 1 cm wider: a point outside it is never in the ring, so the answers are the same, only sooner)
  const boxOf = (r, m) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (let i = 0; i < r.length; i += 2) { a = Math.min(a, r[i]); c = Math.max(c, r[i]); b = Math.min(b, r[i + 1]); d = Math.max(d, r[i + 1]); } return [a - m, b - m, c + m, d + m]; };
  const inBox = (q, x, z) => x > q[0] && x < q[2] && z > q[1] && z < q[3];
  const lidBox = lids.map((d) => boxOf(d.ring, 0.01));
  const lidY = (x, z) => { for (let i = 0; i < lids.length; i++) if (inBox(lidBox[i], x, z) && inRing(lids[i].ring, x, z)) return lids[i].heightAt(x, z); return NaN; };
  // Beside a bridge of the east side a trunk stands in its abutment.
  const bridges = region && !region.urban ? (ctx.ground?.decks || []).filter((d) => d.kind === 'bridge' && !d.plank) : [], bridgeBox = bridges.map((d) => boxOf(d.ring, 3.01)), NEAR = [0, 0, 3, 0, -3, 0, 0, 3, 0, -3];
  const atBridge = (x, z) => { for (let i = 0; i < bridges.length; i++) if (inBox(bridgeBox[i], x, z)) for (let k = 0; k < NEAR.length; k += 2) if (inRing(bridges[i].ring, x + NEAR[k], z + NEAR[k + 1])) return true; return false; };
  // A tree of the lidar, h metres tall with a crown of radius r: the species whose shape is nearest, stretched to fit.
  const SHAPE = [[7.5, 16.5], [4.6, 14], [3, 6.8], [4, 25]];   // crown radius and height at scale 1, as SPEC
  function grow(x, z, h, r) {
    const o = offRoad(x, z, 0.9, 1.1);   // narrow streets are driven to the kerb
    if (!o || atBridge(o[0], o[1]) || treeless(o[0], o[1]) || (clsAt(o[0], o[1]) & 15) >= K_WATER || !roomFor(o[0], o[1], Math.min(1.5, r * 0.6))) return;
    [x, z] = o;
    const off = (k) => Math.abs(Math.log((h / r) / (SHAPE[k][1] / SHAPE[k][0]))) + (k === PINE ? (h > 14 ? 0.8 : 9) : k === MAG ? 0.25 : 0) + (k === CREPE ? h > 9 ? 2 : 0 : h < 5 ? 1 : 0) + 0.3 * hash(x, z, 11 + k);
    const sp = [0, 1, 2, 3].reduce((a, k) => (off(k) < off(a) ? k : a));
    const s = clamp(r / SHAPE[sp][0], 0.3, 1.5);
    occupy(x, z, 1.5);
    tx.push(x); tz.push(z); tsp.push(sp); tsc.push(s); ty.push(deckY(x, z)); th[tx.length - 1] = clamp(h / SHAPE[sp][1], 0.6 * s, 1.8 * s);
  }
  function plant(x, z, mix, mapped = false, grate = false) {   // grate: a street tree in a paved sidewalk
    if (world.grown && !mapped && (z > 950 || !region.urban)) return false;   // nothing made up where every tree was measured
    [x, z] = offStrip(x, z);
    if (treeless(x, z) || !Number.isNaN(lidY(x, z))) return false;   // generic trees would stand under a lid, at the terrain
    let h = hash(x, z, 11), sp = 0;
    while (sp < 3 && h >= mix[sp]) { h -= mix[sp]; sp++; }
    const young = mapped && x > 10 && x < 60 && z > -112 && z < -62;   // Van Leer's south lawn: young saplings
    let s = young ? 0.45 : 0.8 + 0.45 * hash(x, z, 12);
    // Crown clearance from walls. The wall may be half a cell (1.25 m, 2.5 m outside FIN) nearer than the field says; high crowns
    // (oak, pine) may overhang a little, low ones (magnolia, crepe myrtle) must not.
    const room = bldAt(x, z) - gridAt(x, z).c / 2, need = (k) => SPEC[k].R * WALL[k];
    if (need(sp) * s > room) {
      if (sp !== CREPE) sp = room > need(MAG) * 0.7 ? MAG : CREPE;   // tight spot next to a building: a smaller tree
      s = Math.min(s, room / need(sp));
      if (s < (young ? 0.3 : 0.55)) return false;
    }
    const gap = SPEC[sp].gap * s * (mapped ? 0.5 : 1);
    if (!roomFor(x, z, gap) || (grate ? cover && cover(x, z) !== 'paved' : !soil(x, z)) || onHard(x, z, 0.9, grate)) return false;
    occupy(x, z, gap);
    tx.push(x); tz.push(z); tsp.push(sp); tsc.push(s); ty.push(deckY(x, z));
    return true;
  }

  // Street furniture first, so trees keep clear of it.
  const PROPS = { lamp: [], banner: [], street: [], tear: [], kiosk: [], bench: [], bin: [], bikes: [] };   // flat [x, y, z, yaw]
  const lamps = new Map(), LG = 18;   // generated lamps keep LG metres from any other lamp
  function putProp(type, x, z, yaw, street) {   // street: the height of the street a lamp belongs to
    const o = type === 'bikes' ? offRoad(x, z, 1.4, 1.4) : offRoad(x, z);   // (a rack is 1.8 m long: one across the kerb stood 0.4 m into the lane)
    if (!o) return;
    [x, z] = offStrip(o[0], o[1]);
    // not on a bridge or lid deck (or a raised street lane): the prop would stand at the terrain under it
    if (ctx.ground?.surfaceAt && ctx.ground.surfaceAt(x, z) - ctx.heightAt(x, z) > 0.3) return;
    const top = ctx.heightAt(x, z), y = Math.max(top, ctx.collide.groundAt(x, z, top + 0.3, 0));   // on landmark paving too (collide does not know a region's decks yet)
    // a street lamp whose place lies on another level than its street, beside a viaduct or on the deck over it, or under a deck with its arm: none
    if (street !== undefined && (Math.abs(top - street) > 2 || ctx.heightAt(x + Math.sin(yaw) * 2.4, z - Math.cos(yaw) * 2.4) - top > 2)) return;
    // not inside a building (landmarks and corrected footprints reach past the class raster); posts are narrower
    if (ctx.collide.shapesAt(x, z).some((s) => s.bottom < y + 1 && s.top > y + 3 && Math.max(s.maxx - s.minx, s.maxz - s.minz) > 1.5)) return;
    PROPS[type].push(x, y, z, yaw); occupy(x, z, 1.2);
    if (/^(lamp|banner|street|tear)$/.test(type)) { const k = Math.floor(x / LG) * 65536 + Math.floor(z / LG), l = lamps.get(k); if (l) l.push(x, z); else lamps.set(k, [x, z]); }
  }
  function lampRoom(x, z) {
    const a = Math.floor(x / LG), b = Math.floor(z / LG);
    for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) {
      const l = lamps.get(i * 65536 + j);
      if (l) for (let k = 0; k < l.length; k += 2) if (Math.hypot(l[k] - x, l[k + 1] - z) < LG) return false;
    }
    return true;
  }
  // Heading toward the nearest walk within a few metres (benches and racks face it).
  function faceWalk(x, z) {
    for (const r of [1.5, 3, 4.5, 6]) for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU, px = x + Math.sin(a) * r, pz = z - Math.cos(a) * r, c = clsAt(px, pz) & 15;
      if (c === K_PATH || c === K_PAVED || onHard(px, pz, 0)) return a;   // onHard: landmark plazas overwrite the class raster
    }
    return hash(x, z, 52) * TAU;
  }
  for (const p of world.props) {
    if (due()) await rest();
    if (p.k === 'kiosk') putProp('kiosk', p.x, p.z, faceWalk(p.x, p.z));
    if (p.k === 'lamp' && treeless(p.x, p.z)) continue;   // the landmark there places its own
    if (p.k === 'lamp') putProp('lamp', p.x, p.z, 0);
    else if (p.k === 'bench') putProp('bench', p.x, p.z, faceWalk(p.x, p.z));
    else if (p.k === 'bin') putProp('bin', p.x, p.z, hash(p.x, p.z, 51) * TAU);
    else if (p.k === 'bikes' || p.k === 'bikeshare') putProp('bikes', p.x, p.z, faceWalk(p.x, p.z));
  }
  const STREET = new Set(['residential', 'tertiary', 'secondary', 'primary', 'unclassified', 'living_street', 'tertiary_link', 'secondary_link', 'primary_link']);
  const WALK = new Set(['footway', 'path', 'cycleway', 'pedestrian']);
  const SIDEWALK = new Set(['sidewalk', 'crossing', 'traffic_island', 'access_aisle']);
  const furnOk = (x, z) => { const c = clsAt(x, z) & 15; return c !== K_ROAD && c !== K_WATER && c !== K_BLDG && bldAt(x, z) > 1; };
  // Walk a polyline, calling fn(x, z, tx, tz) every `step(d)` metres.
  function along(p, start, step, fn) {
    let d = start;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i], az = p[i + 1], L = Math.hypot(p[i + 2] - ax, p[i + 3] - az);
      if (L < 0.01) continue;
      const ux = (p[i + 2] - ax) / L, uz = (p[i + 3] - az) / L;
      for (; d < L; d += step(ax + ux * d, az + uz * d)) fn(ax + ux * d, az + uz * d, ux, uz);
      d -= L;
    }
  }
  for (const r of world.roads) {
    if (due()) await rest();
    if (r.tunnel || r.bridge) continue;
    const p = r.pts, mid = Math.floor(p.length / 4) * 2, campus = clsAt(p[mid], p[mid + 1]) & F_CAMPUS, hw = r.width / 2;
    if (!campus) continue;
    if (WALK.has(r.kind) && !SIDEWALK.has(r.footway)) {
      along(p, hash(p[0], p[1], 61) * 20, (x, z) => 24 + hash(x, z, 62) * 8, (x, z, ux, uz) => {
        const s = hash(x, z, 63) < 0.5 ? 1 : -1, ox = x - uz * s * (hw + 0.5), oz = z + ux * s * (hw + 0.5);
        if (furnOk(ox, oz) && lampRoom(ox, oz)) putProp('lamp', ox, oz, 0);
      });
      along(p, 10 + hash(p[2], p[3], 64) * 30, (x, z) => 34 + hash(x, z, 65) * 30, (x, z, ux, uz) => {
        if (hash(x, z, 66) > 0.45) return;
        const s = hash(x, z, 67) < 0.5 ? 1 : -1, ox = x - uz * s * (hw + 0.6), oz = z + ux * s * (hw + 0.6);
        if (!furnOk(ox, oz) || onHard(ox, oz, 0.4) || !roomFor(ox, oz, 2)) return;   // onHard: another walk that runs close by
        putProp('bench', ox, oz, Math.atan2(uz * s, ux * s));   // facing back across the walk
        if (hash(x, z, 68) < 0.5 && furnOk(ox + ux * 1.5, oz + uz * 1.5) && !onHard(ox + ux * 1.5, oz + uz * 1.5, 0.4)) putProp('bin', ox + ux * 1.5, oz + uz * 1.5, 0);
      });
    } else if (STREET.has(r.kind)) {
      for (const s of [1, -1]) {
        along(p, (s > 0 ? 0 : 16) + hash(p[0], p[1], 69) * 10, (x, z) => 30 + hash(x, z, 70) * 8, (x, z, ux, uz) => {
          const ox = x - uz * s * (hw + 0.8), oz = z + ux * s * (hw + 0.8);
          if (!furnOk(ox, oz) || !lampRoom(ox, oz)) return;
          putProp(hash(x, z, 71) < 0.7 ? 'banner' : 'lamp', ox, oz, Math.atan2(ux, -uz));
        });
      }
    }
  }

  // City street lights (galvanised pole, cobra head over the kerb) every 35 m on both sides, staggered, along the
  // secondary and tertiary streets of the outer zone (outside world.core, plus West Midtown west of x -1172, which
  // was outer until the core widened) and Northside Drive. On the sidewalk, never in a carriageway or a landmark plaza.
  const cityZone = (x, z) => region || x < -1172 || x < core[0] || x > core[2] || z < core[1] || z > core[3];
  // Landmarks light their own frontages (Star Metals, the Interlock, the BeltLine): no city light within 12 m of one
  // of their lamp posts (colliders named '<key>:lamp...'). Only searched near a landmark's anchor.
  const lmAnchors = [...(ctx.landmarks?.values() || [])].map((l) => l.meta?.anchor).filter(Boolean);
  const lmLamps = [];
  ctx.collide.forEach((p) => { if (/:lamp/.test(p.id)) lmLamps.push(p); });
  function nearLandmarkLamp(x, z) {
    if (!lmAnchors.some(([ax, az]) => Math.abs(ax - x) < 350 && Math.abs(az - z) < 350)) return false;
    if (!lmLamps.some((p) => p.minx < x + 12 && p.maxx > x - 12 && p.minz < z + 12 && p.maxz > z - 12)) return false;
    for (let dx = -12; dx <= 12; dx += 0.3) for (let dz = -12; dz <= 12; dz += 0.3) {
      if (dx * dx + dz * dz > 144) continue;
      for (const s of ctx.collide.shapesAt(x + dx, z + dz)) if (/:lamp/.test(s.id)) return true;
    }
    return false;
  }
  for (const r of world.roads) {
    if (due()) await rest();
    if (r.tunnel || r.bridge || !((region ? /^(primary|secondary|tertiary)$/ : /^(secondary|tertiary)$/).test(r.kind) || /^Northside Drive/.test(r.name) && /^(trunk|primary)$/.test(r.kind))) continue;
    const p = r.pts, hw = r.width / 2;
    for (const s of [1, -1]) {
      along(p, (s > 0 ? 0 : 17.5) + hash(p[0], p[1], 72) * 6, () => 35, (x, z, ux, uz) => {
        const ox = x - uz * s * (hw + 1.0), oz = z + ux * s * (hw + 1.0);
        if (!cityZone(ox, oz) || clsAt(ox, oz) & F_CAMPUS || !furnOk(ox, oz) || treeless(ox, oz) || !lampRoom(ox, oz) || nearLandmarkLamp(ox, oz)) return;
        // Downtown's posts by street, read from photographs of 2024: black lanterns, black teardrops, plain masts on the viaducts.
        const type = !region?.urban || region.decks.on(x, z) ? 'street' : /^(Marietta|Ivan Allen|Peters|Walker|Nelson)/.test(r.name) ? 'lamp' : /^(Peachtree Street|Centennial Olympic|Baker|Edgewood)/.test(r.name) ? 'tear' : 'street';
        putProp(type, ox, oz, Math.atan2(uz * s, ux * s), region?.decks && r.low ? region.decks.low(x, z) : ctx.heightAt(x, z));   // the arm reaches out over the street
      });
    }
  }

  // Trees: mapped first, then streets, campus walks and the area scatter.
  const T = world.trees, G0 = world.grown || [];
  for (let q = 0; q < T.length; q += 2) {
    if (due()) await rest();
    if (q < G0.length) { grow(T[q], T[q + 1], G0[q] / 2, G0[q + 1] / 5); continue; }
    const c = clsAt(T[q], T[q + 1]) & 15;
    if (c === K_ROAD || c === K_WATER || c === K_BLDG) continue;
    plant(T[q], T[q + 1], clsAt(T[q], T[q + 1]) & F_CAMPUS ? MIX.campus : MIX.street, true);
  }
  // Landmark tree rows (ctx.anchors.techGreenTrees: [x, z, species, scale] groups). The landmark vouches for each
  // spot, so no class or wall-clearance test; only keep clear of street furniture and the mapped trees.
  // Tech Green's rows, plus trees other landmarks list in ctx.anchors.landmarkTrees (same [x, z, species, scale] groups).
  // On a lid the roads under it (the motorway) are no reason to move a tree.
  for (const LT of region ? [region.trees, ctx.anchors.regionTrees] : [ctx.anchors.techGreenTrees, ctx.anchors.landmarkTrees]) if (LT) for (let q = 0; q < LT.length; q += 4) {
    const ly = lidY(LT[q], LT[q + 1]);
    const o = Number.isNaN(ly) ? offRoad(LT[q], LT[q + 1]) : [LT[q], LT[q + 1]];
    if (!o) continue;
    const [x, z] = o;
    if (roomFor(x, z, 3)) { occupy(x, z, 3); tx.push(x); tz.push(z); tsp.push(LT[q + 2]); tsc.push(LT[q + 3]); ty.push(Number.isNaN(ly) ? deckY(x, z) : ly); }
  }
  for (const r of world.roads) {
    if (due()) await rest();
    if (r.tunnel || r.bridge) continue;
    const street = STREET.has(r.kind), walk = WALK.has(r.kind) && !SIDEWALK.has(r.footway);
    if (!street && !walk) continue;
    const p = r.pts, hw = r.width / 2;
    // Midtown and Tech Square sidewalks are paved to the building line: street trees stand in grates every 9 m
    // (research/tech_square.md "Street character"), 1.6 m behind the kerb.
    if (cover && /^(primary|secondary|tertiary)$/.test(r.kind) && (region ? region.urban : Math.min(p[0], p[p.length - 2]) > 640 && Math.max(p[0], p[p.length - 2]) < 1300)) {
      along(p, hash(p[0], p[1], 7) * 9, () => 9, (x, z, ux, uz) => {
        for (const s of [1, -1]) {
          const ox = x - uz * s * (hw + 1.6), oz = z + ux * s * (hw + 1.6);
          if ((clsAt(ox, oz) & 15) !== K_BLDG) plant(ox, oz, MIX.urban, false, true);
        }
      });
    }
    if (street) {
      along(p, hash(p[0], p[1], 3) * 12, (x, z) => 10 + hash(x, z, 4) * 5, (x, z, ux, uz) => {
        for (const s of [1, -1]) {
          if (hash(x, z, 20 + s) < 0.15) continue;   // gaps: driveways, utilities, a lost tree
          const f = clsAt(x, z), mix = f & F_URBAN ? MIX.urban : f & F_CAMPUS ? MIX.campus : MIX.street;
          for (const off of [2.4, 3.6, 1.8, 5.2]) {
            const ox = x - uz * s * (hw + off), oz = z + ux * s * (hw + off);
            if (hardAt(ox, oz) >= 1.2 && plant(ox, oz, mix)) break;
          }
        }
      });
    } else {
      const m = Math.floor(p.length / 4) * 2, f = clsAt(p[m], p[m + 1]);
      if (!(f & F_CAMPUS) && (f & 15) !== K_LAWN) continue;
      along(p, hash(p[0], p[1], 5) * 15, (x, z) => 13 + hash(x, z, 6) * 9, (x, z, ux, uz) => {
        for (const s of [1, -1]) {
          if (hash(x, z, 30 + s) < (f & F_CAMPUS ? 0.3 : 0.5)) continue;
          for (const off of [2.8, 4.0, 5.5]) {
            const ox = x - uz * s * (hw + off), oz = z + ux * s * (hw + off);
            if (hardAt(ox, oz) >= 1.4 && plant(ox, oz, MIX.campus)) break;
          }
        }
      });
    }
  }
  // Area scatter: one candidate per raster cell, probability by what the ground is.
  // A 5 m cell takes the odds of the four 2.5 m cells it covers; each spot belongs to one raster (FIN: the fine one).
  // pMax: the most each cell rule below can give, so most cells stop after one hash (same trees, less work).
  const pMax = (c, kk) => (kk === K_WOOD ? 0.265 : kk === K_LAWN ? (c & (F_CAMPUS | F_OPEN) ? 0.0293 : 0.12)
    : c & F_CAMPUS ? 0.0143 : c & F_HOME ? 0.0443 : c & F_URBAN ? 0.0025 : 0.0217);
  for (const G of GRIDS) {
    const { nx, nz, oi, oj, io, jo, cls, hard: hardD } = G, a = (G.c / C) ** 2;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      if (!i && due()) await rest();
      const k = j * nx + i, c = cls[k], kk = c & 15;
      if (kk >= K_PATH || hardD[k] < (kk === K_WOOD ? 6 : 8)) continue;
      const gi = i + oi, gj = j + oj, hi = gi + io, hj = gj + jo, r = hash(hi, hj, 33) / a;
      if (r > 0.25 || r >= pMax(c, kk)) continue;   // the 0.25 cap is the old cut (dense woods); hash / 4 never reaches it
      const x = X0 + (gi + hash(hi, hj, 31)) * G.c, z = Z0 + (gj + hash(hi, hj, 32)) * G.c;
      if ((G === FINE) !== (gridAt(x, z) === FINE) || (world.outer && x > world.outer[2])) continue;   // (the last 600 m in the east are blank until the region is in)
      let p, mix;
      if (kk === K_WOOD) { p = 0.165 * (0.4 + 1.2 * noise(x / 30, z / 30)); mix = MIX.wood; }
      else if (kk === K_LAWN) {
        const edge = 1 - smooth(4, 13, hardD[k] * 0.25), grove = smooth(0.58, 0.82, noise(x / 55 + 9.1, z / 55 - 3.7));
        p = c & (F_CAMPUS | F_OPEN) ? 6.25 * (edge / 230 + 1 / 3000) : 6.25 * (1 / 420 + edge / 400 + grove / 70);
        mix = c & F_CAMPUS ? MIX.campus : MIX.park;
      } else if (c & F_CAMPUS) { p = (6.25 / 700) * (0.4 + 1.2 * noise(x / 60, z / 60)); mix = MIX.campus; }
      else if (c & F_HOME) { p = (6.25 / 240) * (0.3 + 1.4 * noise(x / 70, z / 70)); mix = MIX.yard; }
      else if (c & F_URBAN) { p = 6.25 / 2600; mix = MIX.urban; }
      else { p = (6.25 / 520) * (0.2 + 1.6 * noise(x / 90, z / 90)); mix = MIX.fill; }
      if (r < p) plant(x, z, mix);
    }
  }
  for (const G of GRIDS) { G.bld = null; if (cover) G.hard = null; }   // placement done; the cover rasters stay for the grass
  occ.clear();   // the functions returned keep this scope alive
  for (const [k, l] of segs) segs.set(k, l.slice());   // (without the room to grow)
  return { tx, tz, tsp, tsc, ty, th, PROPS, cover, clsAt, onHard, ringsAt, gridAt, cellOf };
}

export async function init(ctx) {
  const { look, camera } = ctx;
  const lin = look.lin;
  const P0 = await place(ctx), { PROPS, cover, cellOf } = P0;
  const own = [];   // the regions', once they are there (extend)
  const on = (x, z) => own[regionOf(x, z)] || P0;
  const clsAt = (x, z) => on(x, z).clsAt(x, z), onHard = (x, z, m, car) => on(x, z).onHard(x, z, m, car), ringsAt = (x, z) => on(x, z).ringsAt(x, z), gridAt = (x, z) => on(x, z).gridAt(x, z);
  const treeless = (x, z) => ringsAt(x, z).length > 0;

  let n = 0, TX = new Float32Array(0), TZ = TX, TY = TX, TA = TX, TB = TX, TH = TX, TINT = TX, TS = new Uint8Array(0);
  // Adds the trees of a place(), first in the slots of those `drop` says are gone.
  function addTrees({ tx, tz, tsp, tsc, ty, th }, drop = null) {
    const free = [];
    if (drop) for (let i = 0; i < n; i++) if (drop(TX[i], TZ[i])) { free.push(i); TY[i] = -1e4; }
    const m = n + Math.max(0, tx.length - free.length), grow = (A, k = 1) => { const B = new A.constructor(m * k); B.set(A); return B; };
    TX = grow(TX); TZ = grow(TZ); TY = grow(TY); TA = grow(TA); TB = grow(TB); TH = grow(TH); TINT = grow(TINT, 3); TS = grow(TS);
    for (let q = 0; q < tx.length; q++) {
      const i = q < free.length ? free[q] : n + q - free.length;
      const x = tx[q], z = tz[q], s = tsc[q], a = hash(x, z, 13) * TAU, sp = tsp[q];
      TX[i] = x; TZ[i] = z; TS[i] = sp;
      TY[i] = Number.isNaN(ty[q]) ? ctx.heightAt(x, z) : ty[q];
      TA[i] = Math.cos(a) * s; TB[i] = Math.sin(a) * s; TH[i] = th[q] || s * (0.88 + 0.24 * hash(x, z, 17));
      const v = 0.86 + 0.26 * hash(x, z, 14), hu = hash(x, z, 15);
      let r = v, g = v, b = v;
      if (hu < 0.3) { r *= 1.08; g *= 1.03; b *= 0.84; } else if (hu > 0.72) { r *= 0.9; g *= 0.98; b *= 1.07; }
      if (sp === OAK && hash(x, z, 16) < 0.07) { r *= 1.35; g *= 1.02; b *= 0.7; }   // early fall colour (10 October)
      TINT[i * 3] = r; TINT[i * 3 + 1] = g; TINT[i * 3 + 2] = b;
    }
    n = m;
    tx.length = tz.length = tsp.length = tsc.length = ty.length = 0;   // update closures keep their scope alive
  }
  addTrees(P0);

  // ================================================================ species prototypes
  const LEAF = [lin('#4F7A33'), lin('#39582D'), lin('#5E8236'), lin('#4C6A35')];
  const BARK = [[lin('#463c35'), lin('#665a4f')], [lin('#4b4842'), lin('#6e685f')], [lin('#8d7765'), lin('#b29c88')], [lin('#4a3226'), lin('#7a5541')]];
  const dirFrom = (az, tilt) => V(Math.sin(tilt) * Math.cos(az), Math.cos(tilt), Math.sin(tilt) * Math.sin(az));
  const rand3 = (rnd) => V(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1);

  // Wood geometry into G; returns leaf-cluster anchor tips and the trunk for the mid tier.
  function skeleton(sp, G, rnd) {
    const [b0, b1] = BARK[sp], tips = [], limbs = [];   // limbs: [from, to, radius], kept by the mid tier
    if (sp === OAK) {   // willow oak: short trunk, six scaffold limbs, broad rounded crown
      tube(G, V(0, -0.4, 0), V(0.01, 0.3, 0), 1.0, 0.64, 10, b0, b0);   // root flare
      tube(G, V(0.008, 0.25, 0), V(0.05, 1.1, 0), 0.64, 0.47, 10, b0, b0);   // each section starts inside the one below: their rings lean apart
      const top = V(0.25, 5.0, 0.12);
      tube(G, V(0.047, 1.05, 0), top, 0.47, 0.36, 10, b0, b1, 0, 0.02);
      for (let i = 0; i < 6; i++) {
        const az = (i / 6) * TAU + rnd() * 0.7, tilt = 0.35 + rnd() * 0.5, L = 7 + rnd() * 2.5;
        const s = V(0.2 * rnd(), 4.2 + rnd() * 2.3, 0.1 * rnd());
        const m = s.clone().addScaledVector(dirFrom(az, tilt), L * 0.5);
        const e = m.clone().addScaledVector(dirFrom(az + (rnd() - 0.5) * 0.5, tilt * 0.75), L * 0.55);
        tube(G, s, m, 0.2, 0.13, 5, b1, b1, 0.02, 0.12);
        tube(G, m, e, 0.13, 0.05, 4, b1, b1, 0.12, 0.35);
        tips.push(e, m.clone().add(V(0, 0.8, 0)));
        limbs.push([s, e, 0.2]);
        for (const side of [-1, 1]) {
          const q = side < 0 ? s.clone().lerp(m, 0.55 + rnd() * 0.4) : m.clone().lerp(e, 0.2 + rnd() * 0.5);
          const e2 = q.clone().addScaledVector(dirFrom(az + side * (0.6 + rnd() * 0.4), tilt + 0.15), 3 + rnd() * 1.5);
          tube(G, q, e2, 0.08, 0.03, 3, b1, b1, 0.12, 0.4);
          tips.push(e2);
        }
      }
      const lt = V(0, 14.5, 0);
      tube(G, top, lt, 0.28, 0.07, 5, b1, b1, 0.02, 0.35);
      tips.push(lt, V(0.3, 11, 0.2));
      return { tips, limbs, per: 4, size: 3.6, spread: 2.0, cross: 0.3, top, r: 0.45 };
    }
    if (sp === MAG) {   // southern magnolia: central leader, short near-horizontal branches, dense cone
      tube(G, V(0, -0.3, 0), V(0, 1.4, 0), 0.36, 0.28, 6, b0, b0);
      const top = V(0.05, 12.4, 0.05);
      tube(G, V(0, 1.4, 0), top, 0.28, 0.06, 6, b0, b1, 0, 0.3);
      const nb = 14;
      for (let i = 0; i < nb; i++) {
        const y = 1.5 + (i / (nb - 1)) * 10, az = i * 2.39996 + rnd() * 0.5;
        const reach = 4.6 * Math.pow(1 - (y - 1.5) / 11.5, 0.7) * (0.8 + rnd() * 0.3) + 0.7;
        const s = V(0, y, 0), e = s.clone().addScaledVector(dirFrom(az, 1.2 - 0.03 * i), reach);
        tube(G, s, s.clone().lerp(e, 0.7), 0.1, 0.04, 3, b1, b1, 0.05, 0.25);   // ends inside the leaves
        tips.push(e, s.clone().lerp(e, 0.45).add(V(0, 0.5, 0)));
      }
      tips.push(V(0, 13, 0));
      return { tips, per: 3, size: 3.0, spread: 1.2, cross: 0.5, top: V(0, 2.5, 0), r: 0.3 };
    }
    if (sp === CREPE) {   // crepe myrtle: four smooth stems in a vase, forked twigs
      const top = V(0, 3.2, 0);
      for (let i = 0; i < 4; i++) {
        const az = (i / 4) * TAU + rnd() * 0.7, s = V(Math.cos(az) * 0.12, -0.2, Math.sin(az) * 0.12);
        const m = s.clone().addScaledVector(dirFrom(az, 0.28 + rnd() * 0.12), 3.3);
        const e = m.clone().addScaledVector(dirFrom(az, 0.12), 1.3);
        tube(G, s, m, 0.1, 0.07, 4, b0, b1, 0, 0.1);
        tube(G, m, e, 0.07, 0.04, 3, b1, b1, 0.1, 0.25);
        tips.push(e);
        for (const side of [-1, 1]) {
          const e2 = e.clone().addScaledVector(dirFrom(az + side * 0.55, 0.55), 1.5 + rnd() * 0.5);
          tube(G, e, e2, 0.04, 0.02, 3, b1, b1, 0.25, 0.45);
          tips.push(e2);
        }
      }
      return { tips, per: 4, size: 2.3, spread: 1.1, cross: 0.4, top, r: 0.2 };
    }
    // loblolly pine: tall straight trunk, crown only in the top third, tufts along short upturned branches
    const mid = V(0.1, 14, 0.05), top = V(0.05, 23.5, 0);
    tube(G, V(0, -0.3, 0), mid, 0.42, 0.24, 6, b0, b1, 0, 0.02);
    tube(G, mid, top, 0.24, 0.05, 5, b1, b1, 0.02, 0.3);
    for (let i = 0; i < 12; i++) {
      const y = 13.6 + (i / 11) * 8.8 + rnd() * 0.6, az = i * 2.39996 + rnd() * 0.8;
      const s = V(0.08, y, 0.03), L = 3.9 - (y - 13.5) * 0.24 + rnd() * 0.9;
      const e = s.clone().addScaledVector(dirFrom(az, 1.25 - (y - 13.5) * 0.05), L);
      tube(G, s, s.clone().lerp(e, 0.7), 0.1, 0.04, 3, b1, b1, 0.05, 0.2);   // ends inside the needles
      tips.push(e.add(V(0, 0.4, 0)), s.clone().lerp(e, 0.55).add(V(0, 0.3, 0)));
    }
    tips.push(V(0.05, 23.9, 0));
    return { tips, per: 3, size: 3.0, spread: 0.9, cross: 0.3, top: mid, r: 0.42, flat: true };
  }

  // Leaf card: faces n, texture up roughly along world up, uv in the species' atlas tile.
  function card(G, c, n, size, tile, col, sph, rnd) {
    let up = V(0, 1, 0).addScaledVector(n, -n.y);
    if (up.lengthSq() < 0.04) up = V(1, 0, 0).addScaledVector(n, -n.x);
    up.normalize();
    const rt = up.clone().cross(n).normalize(), a = (rnd() - 0.5) * 0.9, ca = Math.cos(a), sa = Math.sin(a), h = size / 2;
    const r2 = rt.clone().multiplyScalar(ca).addScaledVector(up, sa), u2 = up.clone().multiplyScalar(ca).addScaledVector(rt, -sa);
    const u0 = (tile % 2) * 0.5, v0 = (tile >> 1) * 0.5, flip = rnd() < 0.5;
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => c.clone().addScaledVector(r2, x * h).addScaledVector(u2, y * h));
    const UV = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => [u0 + 0.5 * (0.02 + 0.96 * (flip ? 1 - x : x)), v0 + 0.5 * (0.02 + 0.96 * y)]);
    const NN = P.map((p) => sph(p).multiplyScalar(0.8).addScaledVector(n, 0.2).normalize());
    const b = G.add(P[0], NN[0], col, 1, UV[0][0], UV[0][1]);
    for (let i = 1; i < 4; i++) G.add(P[i], NN[i], col, 1, UV[i][0], UV[i][1]);
    G.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }

  function makeSpecies(sp) {
    const rnd = mulberry(1000 + sp * 77), G = new Geo(), S = skeleton(sp, G, rnd);
    if (sp === CREPE) for (let i = 0; i < G.t.length; i += 2) G.t[i] = -2;   // uv.x -2: smooth bark
    const cl = [];
    S.tips.forEach((t, g) => {
      const out = V(t.x, 0, t.z);
      if (out.lengthSq() < 0.01) out.set(0, 0, 0); else out.normalize();
      for (let k = 0; k < S.per; k++) {
        const o = rand3(rnd).multiplyScalar(S.spread).addScaledVector(out, S.spread * 0.35);
        o.y = o.y * (S.flat ? 0.45 : 1) + S.spread * 0.25;
        cl.push({ p: t.clone().add(o), g, s: S.size * (0.8 + rnd() * 0.4) });
      }
    });
    const bb = new THREE.Box3();
    cl.forEach((c) => bb.expandByPoint(c.p));
    const cen = bb.getCenter(V()), rad = bb.getSize(V()).multiplyScalar(0.5).addScalar(S.size * 0.35);
    const sph = (p) => V((p.x - cen.x) / (rad.x * rad.x), (p.y - cen.y) / (rad.y * rad.y), (p.z - cen.z) / (rad.z * rad.z)).normalize();
    const tone = (p) => {   // darker toward the heart and the underside of the crown
      const e = Math.hypot((p.x - cen.x) / rad.x, (p.y - cen.y) / rad.y, (p.z - cen.z) / rad.z);
      return (0.5 + 0.5 * smooth(0.2, 0.9, e)) * (0.86 + 0.14 * clamp((p.y - cen.y) / rad.y, -1, 1));
    };
    for (const c of cl) {
      const col = LEAF[sp].clone().multiplyScalar(tone(c.p) * (0.9 + rnd() * 0.18));
      const nOut = sph(c.p);
      if (S.flat) nOut.y += 0.8;
      card(G, c.p, nOut.add(rand3(rnd).multiplyScalar(0.6)).normalize(), c.s, sp, col, sph, rnd);
      if (rnd() < S.cross) card(G, c.p, rand3(rnd).normalize(), c.s * 0.8, sp, col, sph, rnd);
    }
    // Mid tier: the trunk and every third cluster, bigger, on the same envelope.
    const M = new Geo(), [b0, b1] = BARK[sp];
    tube(M, V(0, -0.4, 0), S.top, S.r, S.r * 0.6, 4, b0, b1);
    for (const [a, b, r] of S.limbs || []) tube(M, a, b, r, r * 0.4, 3, b1, b1);
    cl.forEach((c, i) => {
      if (i % 3) return;
      const nOut = sph(c.p);
      if (S.flat) nOut.y += 0.8;
      card(M, c.p, nOut.add(rand3(rnd).multiplyScalar(0.3)).normalize(), c.s * 1.6, sp, LEAF[sp].clone().multiplyScalar(tone(c.p)), sph, rnd);
    });
    // Shadow stand-in past the card-shadow radius: trunk plus one lumpy ellipsoid inside the crown.
    const P = new Geo(), white = new THREE.Color(1, 1, 1);
    tube(P, V(0, -0.4, 0), S.top, S.r, S.r * 0.6, 4, white, white);
    blob(P, cen, rad.clone().multiply(V(0.78, 0.8, 0.78)), white, rnd);
    return { near: G.build(), mid: M.build(), proxy: P.build(), cen, rad };
  }
  const SPECIES = [OAK, MAG, CREPE, PINE].map(makeSpecies);

  // Leaf atlas: 2x2 tiles (oak, magnolia, crepe myrtle, pine). R = value of each leaf dab (lit from above),
  // G = blossom (crepe myrtle), A = cut-out.
  function leafAtlas() {
    const S = 256, W2 = S * 2, cv = document.createElement('canvas');
    cv.width = cv.height = W2;
    const g = cv.getContext('2d', { willReadFrequently: true }), rnd = mulberry(4242);
    for (let t = 0; t < 4; t++) {
      const ox = (t % 2) * S, oy = (1 - (t >> 1)) * S, cx = ox + S / 2, cy = oy + S / 2;
      g.save(); g.beginPath(); g.rect(ox + 4, oy + 4, S - 8, S - 8); g.clip();
      const subs = [], dabs = [];
      for (let k = 0; k < (t === 3 ? 10 : 7); k++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * S * 0.24; subs.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9]); }
      const [rx, ry, count, spread] = [[8, 3, 650, 40], [13, 6, 260, 40], [6, 4, 520, 38], [0, 0, 0, 0]][t];
      for (let i = 0; i < count; i++) {
        const [sx, sy] = subs[i % subs.length], a = rnd() * TAU, r = Math.sqrt(rnd()) * spread;
        const x = sx + Math.cos(a) * r, y = sy + Math.sin(a) * r * 0.85;
        const v = clamp(0.55 + ((sy - y) / spread) * 0.4 + (rnd() - 0.5) * 0.4, 0.12, 1);
        dabs.push({ x, y, rx: rx * (0.7 + rnd() * 0.6), ry: ry * (0.7 + rnd() * 0.6), rot: rnd() * Math.PI, v, b: 0 });
        if (t === 1 && rnd() < 0.18) dabs.push({ x, y: y - ry * 0.4, rx: rx * 0.5, ry: ry * 0.3, rot: rnd() * Math.PI, v: 1.0, b: 0 });   // magnolia gloss
      }
      if (t === 2) for (let i = 0; i < 70; i++) {   // crepe myrtle blossom panicles, upper side
        const [sx, sy] = subs[i % 4], a = rnd() * TAU, r = Math.sqrt(rnd()) * 16;
        dabs.push({ x: sx + Math.cos(a) * r, y: sy - 12 + Math.sin(a) * r * 1.3, rx: 3.5, ry: 3.5, rot: 0, v: 0.6 + rnd() * 0.4, b: 1 });
      }
      dabs.sort((p, q) => p.v - q.v);
      for (const d of dabs) {
        g.fillStyle = `rgb(${(d.v * 255) | 0},${d.b ? 255 : 0},0)`;
        g.beginPath(); g.ellipse(d.x, d.y, d.rx, d.ry, d.rot, 0, TAU); g.fill();
      }
      if (t === 3) {   // loblolly needle tufts: radiating strokes, brighter facing up
        g.lineWidth = 2.2; g.lineCap = 'round';
        const strokes = [];
        for (const [sx, sy] of subs) {
          strokes.push({ x: sx, y: sy, a: 0, L: 0, v: 0.3, core: true });
          for (let k = 0; k < 55; k++) {
            const a = rnd() * TAU, L = 14 + rnd() * 22;
            strokes.push({ x: sx, y: sy, a, L, v: clamp(0.5 - Math.sin(a) * 0.35 + (rnd() - 0.5) * 0.3, 0.15, 1) });
          }
        }
        strokes.sort((p, q) => p.v - q.v);
        for (const s of strokes) {
          g.strokeStyle = g.fillStyle = `rgb(${(s.v * 255) | 0},0,0)`;
          if (s.core) { g.beginPath(); g.arc(s.x, s.y, 9, 0, TAU); g.fill(); continue; }
          g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x + Math.cos(s.a) * s.L, s.y + Math.sin(s.a) * s.L); g.stroke();
        }
      }
      g.restore();
    }
    const src = g.getImageData(0, 0, W2, W2).data, out = new Uint8Array(W2 * W2 * 4);
    for (let y = 0; y < W2; y++) for (let x = 0; x < W2; x++) {
      const s = (y * W2 + x) * 4, d = ((W2 - 1 - y) * W2 + x) * 4, a = src[s + 3];
      out[d] = a > 8 ? src[s] : 150; out[d + 1] = a > 8 ? src[s + 1] : 0; out[d + 3] = a;
    }
    const tex = new THREE.DataTexture(out, W2, W2, THREE.RGBAFormat);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    tex.onUpdate = () => { tex.image.data = tex.onUpdate = null; };
    return tex;
  }

  // ================================================================ tree materials and tiers
  const uLod = { value: new THREE.Vector4(120, 24, 600, 100) };
  const uLeaf = { value: leafAtlas() }, uCardR = { value: 45 };
  const treeOpts = (tier, defs = {}) => ({
    vertexColors: true, side: THREE.DoubleSide, defines: { TIER: tier, ...defs }, uniforms: { uLod, uLeaf, uCardR },
    vertexPars: TREE_VPARS, vertexMain: 'vUv = uv;', vertexWorld: TREE_VWORLD, fragmentPars: TREE_FPARS,
  });
  const treeMat = (tier) => look.litMaterial({
    ...treeOpts(tier),
    fragmentMain: /* glsl */ `
      if (tierCut()) discard;
      if (ign(gl_FragCoord.yx) < clamp((4.5 - distance(vWorld, uCamPos)) / 3.0, 0.0, 1.0)) discard;   // dissolve within 4.5 m of the camera: never a screen full of leaves
      n = normalize(vNormalW);   // spherical crown normals: no back-face flip
      float dc = distance(vWorld, uCamPos);
      if (vUv.x < 0.0) {
        if (vUv.x > -1.5 && dc < 36.0) {   // bark ridges, the fine ones only close up; |angle| so there is no seam
          float a = abs(atan(n.z, n.x + 1e-4));
          float rg = 0.6 * mix(vnoise(vec2(a * 11.5 + vSeed * 50.0, vWorld.y * 1.1)), 0.5, smoothstep(16.0, 36.0, dc))
            + 0.4 * mix(vnoise(vec2(a * 25.0, vWorld.y * 3.7 + vSeed * 90.0)), 0.5, smoothstep(6.0, 16.0, dc));
          albedo *= 0.625 + 0.75 * smoothstep(0.3, 0.7, rg);
        }
      } else {
        vec4 lf = texture(uLeaf, vUv);
        // a card seen edge-on is a splinter, not leaves
        if (lf.a < leafCut() || abs(dot(normalize(cross(dFdx(vWorld), dFdy(vWorld))), vWorld - uCamPos)) < 0.16 * dc) discard;
        albedo = vColor * (0.62 + 0.6 * lf.r);
        vec3 bloom = mix(vec3(0.80, 0.16, 0.36), vec3(0.55, 0.36, 0.78), step(0.55, fract(vSeed * 7.0)));
        albedo = mix(albedo, bloom * (0.7 + 0.4 * lf.r), lf.g * step(0.6, vSeed));   // October: a few crepe myrtles still in bloom
        albedo *= mix(0.84, 1.1, smoothstep(0.0, 0.7, dot(n, uSunDir)));   // half tone -> light
      }`,
  });
  const nearDepth = look.depthMaterial({
    ...treeOpts(0, { SHADOW: 0 }),
    // the leaf is read before any pixel is dropped: after that its mip level is undefined, and changed with every texel the map moved
    depthMain: 'float hole = texture(uLeaf, vUv).a - leafCut(); if (shadowCut() || (vUv.x >= 0.0 && hole < 0.0)) discard;',
  });
  const proxyDepth = look.depthMaterial({ ...treeOpts(1, { SHADOW: 1 }), side: THREE.FrontSide, depthMain: 'if (shadowCut()) discard;' });
  const farMat = look.litMaterial({
    vertexColors: true, uniforms: { uLod },
    vertexPars: 'attribute vec4 aR; attribute vec4 aTint; uniform vec4 uLod; varying vec2 vUv; varying float vFadeB; varying float vSeed;',
    vertexMain: 'vColor = aTint.rgb * aTint.rgb;',
    vertexWorld: /* glsl */ `
      vec3 base = wp.xyz;   // every vertex of a tree's quad sits on its base; aR = radius x, radius y, crown height, corner
      vec2 uv = vec2(mod(aR.w, 2.0), step(1.5, aR.w)) * 2.0 - 1.0;
      vSeed = hash2(floor(base.xz * 1.3));
      vFadeB = clamp((distance(base, uCamPos) - uLod.z - (vSeed - 0.5) * uLod.w) / 16.0 + 0.5, 0.0, 1.0);
      vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
      vec3 Up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      vUv = uv;
      if (vFadeB > 0.0) wp.xyz += vec3(0.0, aR.z, 0.0) + R * uv.x * aR.x + Up * uv.y * mix(aR.x, aR.y, abs(Up.y));`,
    fragmentPars: `varying vec2 vUv; varying float vFadeB; varying float vSeed; ${IGN}`,
    fragmentMain: /* glsl */ `
      if (ign(gl_FragCoord.xy) >= vFadeB) discard;
      vec2 q = vUv / (0.8 + 0.28 * vnoise(vUv * 2.6 + vSeed * 91.0));
      float rr = dot(q, q);
      if (rr > 1.0) discard;
      vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
      vec3 Up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      vec3 F = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
      n = normalize(R * q.x + Up * q.y + F * sqrt(1.0 - rr));
      albedo = vColor * mix(0.6, 1.0, smoothstep(-0.8, 0.6, q.y)) * (0.88 + 0.24 * vnoise(vUv * 9.0 + vSeed * 37.0));
      albedo *= mix(0.84, 1.1, smoothstep(0.0, 0.7, dot(n, uSunDir)));`,
  });

  const treeGroup = new THREE.Group();
  const nearMat = treeMat(0), midMat = treeMat(1);
  function instanced(geo, mat, cap, group) {
    const m = new THREE.InstancedMesh(geo, mat, cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage);
    m.count = 0;
    m.frustumCulled = false;
    group.add(m);
    return m;
  }
  const NEAR_CAP = 300, MID_CAP = 2048;   // most ever seen: 188 and 1,412
  const near = SPECIES.map((s) => instanced(s.near, nearMat, NEAR_CAP, treeGroup));
  const mid = SPECIES.map((s) => instanced(s.mid, midMat, MID_CAP, treeGroup));
  // Shadow-only meshes (layer 1, the main camera never draws them): leaf cards for trees within uCardR, a crown
  // stand-in for the rest of the near and mid trees.
  const shadowOnly = (m, depth) => { ctx.castShadow(m, depth); m.layers.disable(0); return m; };
  const proxy = SPECIES.map((s) => shadowOnly(instanced(s.proxy, proxyDepth, MID_CAP, treeGroup), proxyDepth));
  const cards = SPECIES.map((s) => shadowOnly(instanced(s.near, nearDepth, NEAR_CAP, treeGroup), nearDepth));
  ctx.addLayer('trees', treeGroup);
  // Far tier: one static billboard per tree, built once (no tiny instances). Trees inside the far range collapse to a
  // point in the vertex shader. One draw call, culled by compass sector: every FAR_MOVE metres of camera travel the
  // index buffer is re-sorted into FS sectors around the camera (laid out twice, so any arc of sectors is one range),
  // leaving out the trees that stay inside the fade-in radius until the next sort; each frame draws only the sectors
  // the view can see.
  let farI, farSec;
  const FS = 24, FAR_MOVE = 100, secAt = new Uint32Array(FS + 1);
  let far, farN = 0, farRX = 0, minTY = Infinity, maxTY = -Infinity;
  function farGeo() {
    farI = new Uint32Array(n * 12); farSec = new Uint8Array(n);
    const P = new Float32Array(n * 12), C = new Uint8Array(n * 16), R = new Uint16Array(n * 16), half = THREE.DataUtils.toHalfFloat;
    for (let i = 0; i < n; i++) {
      const sp = TS[i], S = SPECIES[sp], s = Math.hypot(TA[i], TB[i]), f = [LEAF[sp].r, LEAF[sp].g, LEAF[sp].b];
      const rx = Math.max(S.rad.x, S.rad.z) * 0.8 * s, ry = S.rad.y * 0.85 * TH[i], cy = S.cen.y * TH[i];
      if (TY[i] < -1e3) continue;   // an empty slot
      farRX = Math.max(farRX, Math.hypot(rx, ry)); minTY = Math.min(minTY, TY[i]); maxTY = Math.max(maxTY, TY[i]);
      for (let k = 0; k < 4; k++) {
        const v = i * 4 + k;
        P[v * 3] = TX[i]; P[v * 3 + 1] = TY[i]; P[v * 3 + 2] = TZ[i];
        for (let c = 0; c < 3; c++) C[v * 4 + c] = Math.min(255, Math.sqrt(0.8 * f[c] * TINT[i * 3 + c]) * 255 + 0.5);   // (farMat squares it)
        R[v * 4] = half(rx); R[v * 4 + 1] = half(ry); R[v * 4 + 2] = half(cy); R[v * 4 + 3] = half(k);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('aTint', new THREE.BufferAttribute(C, 4, true));
    g.setAttribute('aR', new THREE.Float16BufferAttribute(R, 4));
    g.computeBoundingSphere();
    for (const k in g.attributes) g.attributes[k].onUpload(function () { this.array = null; });
    g.setIndex(new THREE.BufferAttribute(farI, 1).setUsage(THREE.DynamicDrawUsage));
    return g;
  }
  {
    far = new THREE.Mesh(farGeo(), farMat);
    far.frustumCulled = false;
    far.onBeforeRender = (r, s, cam) => farRange(cam);
    treeGroup.add(far);
  }
  const farAt = V(1e9, 0, 0), _v = V(), secW = TAU / FS;
  const azOf = (dx, dz) => Math.atan2(dx, -dz) + Math.PI;   // 0..2 pi
  function sortFar() {
    const p = camera.position, L = uLod.value, rEx = Math.max(0, L.z - L.w / 2 - 8 - FAR_MOVE), r2 = rEx * rEx;
    farAt.copy(p);
    secAt.fill(0);
    for (let i = 0; i < n; i++) {
      const dx = TX[i] - p.x, dy = TY[i] - p.y, dz = TZ[i] - p.z;
      if (dx * dx + dy * dy + dz * dz <= r2) { farSec[i] = 255; continue; }
      const s = Math.min(FS - 1, Math.floor(azOf(dx, dz) / secW));
      farSec[i] = s; secAt[s + 1]++;
    }
    for (let s = 0; s < FS; s++) secAt[s + 1] += secAt[s];
    farN = secAt[FS];
    const fill = secAt.slice(0, FS);
    for (let i = 0; i < n; i++) {
      if (farSec[i] === 255) continue;
      const q = fill[farSec[i]]++ * 6, b = i * 4;
      farI[q] = farI[q + farN * 6] = b; farI[q + 1] = farI[q + 1 + farN * 6] = b + 1; farI[q + 2] = farI[q + 2 + farN * 6] = b + 3;
      farI[q + 3] = farI[q + 3 + farN * 6] = b; farI[q + 4] = farI[q + 4 + farN * 6] = b + 3; farI[q + 5] = farI[q + 5 + farN * 6] = b + 2;
    }
    const ix = far.geometry.index;
    ix.clearUpdateRanges(); ix.addUpdateRange(0, Math.max(1, farN * 12)); ix.needsUpdate = true;
  }
  // The compass arc a camera can see (its frustum corners; all of it when straight up or down is in view), padded by
  // the angle the camera's travel since the sort plus the widest billboard can make at the nearest drawn tree: 3D
  // distance >= R, so horizontal distance >= sqrt(R^2 - dy^2) with dy bounded by the trees' height range.
  function farRange(cam) {
    const dr = far.geometry.drawRange;
    dr.start = 0; dr.count = farN * 6;
    if (!cam.isPerspectiveCamera) return;
    for (const y of [-1, 1]) {
      _v.set(0, y, 0).transformDirection(cam.matrixWorldInverse);
      if (_v.z < 0 && (_v.applyMatrix4(cam.projectionMatrix), Math.abs(_v.x) <= 1 && Math.abs(_v.y) <= 1)) return;
    }
    cam.getWorldDirection(_v);
    const a0 = azOf(_v.x, _v.z);
    let lo = 0, hi = 0;
    for (let k = 0; k < 4; k++) {
      _v.set(k & 1 ? 1 : -1, k & 2 ? 1 : -1, 0.5).unproject(cam).sub(cam.position);
      const d = ((azOf(_v.x, _v.z) - a0 + 3 * Math.PI) % TAU) - Math.PI;
      if (d < lo) lo = d; if (d > hi) hi = d;
    }
    const L = uLod.value, R = L.z - L.w / 2 - 8, p = cam.position, dy = Math.max(p.y - minTY, maxTY - p.y), h2 = R * R - dy * dy;
    const m = p.distanceTo(farAt) + farRX;
    if (h2 <= m * m) return;
    const pad = Math.asin(m / Math.sqrt(h2)) + 0.01, s0 = Math.floor((a0 + lo - pad) / secW), s1 = Math.floor((a0 + hi + pad) / secW);
    if (s1 - s0 + 1 >= FS) return;
    const a = ((s0 % FS) + FS) % FS, b = a + s1 - s0 + 1;
    dr.start = secAt[a] * 6;
    dr.count = ((b <= FS ? secAt[b] : farN + secAt[b - FS]) - secAt[a]) * 6;
  }
  // Static: no per-frame matrix work. renderOrder 2 draws the cut-out tiers after the ground and buildings (meshes
  // only: a Group's renderOrder would become the group order and sort the trees after the sky).
  const freeze = (g) => g.traverse((o) => { if (o.isMesh && !o.material.transparent) o.renderOrder = 2; o.updateMatrix(); o.matrixAutoUpdate = false; });
  freeze(treeGroup);

  function putTree(m, k, i) {
    const a = m.instanceMatrix.array, o = k * 16, c = TA[i], s = TB[i];
    a[o] = c; a[o + 1] = 0; a[o + 2] = -s; a[o + 3] = 0;
    a[o + 4] = 0; a[o + 5] = TH[i]; a[o + 6] = 0; a[o + 7] = 0;
    a[o + 8] = s; a[o + 9] = 0; a[o + 10] = c; a[o + 11] = 0;
    a[o + 12] = TX[i]; a[o + 13] = TY[i]; a[o + 14] = TZ[i]; a[o + 15] = 1;
    const ic = m.instanceColor.array;
    ic[k * 3] = TINT[i * 3]; ic[k * 3 + 1] = TINT[i * 3 + 1]; ic[k * 3 + 2] = TINT[i * 3 + 2];
  }
  function commit(m, count) {
    m.count = count;
    for (const at of [m.instanceMatrix, m.instanceColor]) {
      at.clearUpdateRanges(); at.addUpdateRange(0, Math.max(1, count) * at.itemSize); at.needsUpdate = true;
    }
  }
  const nc = [0, 0, 0, 0], mc = [0, 0, 0, 0], pc = [0, 0, 0, 0], cc = [0, 0, 0, 0];
  let shReach = 460, shHalf = 230;
  // The shadow map (src/core/shadow.js) is an ortho box along uSunDir, +-shadowHalf across, centred on the focus
  // main.js gives it. Stand-ins and cards outside it cannot reach the map; SH_PAD covers 25 m of focus travel, 1 degree
  // of sun (11 m at 650 m), a 33 m crown and sway between picks.
  const SH_PAD = 80, shR = V(), shU = V(), shFocus = V(1e9, 0, 0), shSun = V(), _f = V();
  function shadowFocus(out) {
    if (ctx.state === 'play' || ctx.state === 'pause') return out.copy(ctx.avatar.pos);
    camera.getWorldDirection(out);
    out.multiplyScalar(120).add(camera.position);
    out.y = ctx.heightAt(out.x, out.z);
    return out;
  }
  // pickTrees gathers the trees near enough to be drawn or to cast a shadow, every 25 m; fillTrees puts those of them
  // into the meshes that the camera can see (or whose shadow it can), again whenever it has moved 10 m or turned 10
  // degrees. reach: the ball round a tree of size 1 (middle above the foot, radius).
  const around = new Uint32Array(n), view = createView(10, Math.PI / 18), ball = new THREE.Sphere();
  const reach = SPECIES.map((s) => { s.near.computeBoundingBox(); const b = s.near.boundingBox; return [b.max.y / 2, Math.hypot(b.max.y / 2, Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z)) + 2]; });
  let aroundN = 0;
  function pickTrees() {
    const p = lastPick, L = uLod.value, r2 = (L.z + L.w / 2 + 8 + 27) ** 2;   // 27: the 25 m of travel between picks
    shSun.copy(ctx.U.uSunDir.value); shadowFocus(shFocus);
    aroundN = 0;
    for (let i = 0; i < n; i++) {
      const dx = TX[i] - p.x, dy = TY[i] - p.y, dz = TZ[i] - p.z;
      if (dx * dx + dy * dy + dz * dz < r2) around[aroundN++] = i;
    }
  }
  function fillTrees() {
    const p = lastPick, L = uLod.value, M = 27, S = shSun, sun = ctx.U.uSunDir.value;
    shR.set(0, Math.abs(S.y) > 0.995 ? 0 : 1, Math.abs(S.y) > 0.995 ? -1 : 0).cross(S).normalize();   // shadow camera right and up
    shU.crossVectors(S, shR);
    const fx = shFocus.dot(shR), fy = shFocus.dot(shU), H = shHalf + SH_PAD;
    const nearMax = (L.x + L.y / 2 + 3 + M) ** 2, midMin = Math.max(0, L.x - L.y / 2 - 3 - M) ** 2;
    const shMax = (shReach + M) ** 2, cardMax = Math.max(0, uCardR.value + 8 + M) ** 2;   // stand-ins past shMax miss the shadow map
    nc.fill(0); mc.fill(0); pc.fill(0); cc.fill(0);
    for (let j = 0; j < aroundN; j++) {
      const i = around[j], x = TX[i], y = TY[i], z = TZ[i], sp = TS[i];
      const dx = x - p.x, dy = y - p.y, dz = z - p.z, d2 = dx * dx + dy * dy + dz * dz;
      ball.center.x = x; ball.center.y = y + reach[sp][0] * TH[i]; ball.center.z = z;
      ball.radius = (reach[sp][1] * TH[i]) / 0.88;   // (as tall as 0.88 to 1.12 times its width)
      if (view.sees(ball)) {
        if (d2 < nearMax && nc[sp] < NEAR_CAP) putTree(near[sp], nc[sp]++, i);
        if (d2 > midMin && mc[sp] < MID_CAP) putTree(mid[sp], mc[sp]++, i);
      }
      if (d2 >= shMax) continue;
      if (Math.abs(x * shR.x + y * shR.y + z * shR.z - fx) >= H || Math.abs(x * shU.x + y * shU.y + z * shU.z - fy) >= H) continue;
      if (!view.sees(ball, sun)) continue;
      if (pc[sp] < MID_CAP) putTree(proxy[sp], pc[sp]++, i);
      if (d2 < cardMax && cc[sp] < NEAR_CAP) putTree(cards[sp], cc[sp]++, i);
    }
    for (let sp = 0; sp < 4; sp++) { commit(near[sp], nc[sp]); commit(mid[sp], mc[sp]); commit(proxy[sp], pc[sp]); commit(cards[sp], cc[sp]); }
  }

  // ================================================================ grass tufts
  function tuftGeo() {
    const G = new Geo(), rnd = mulberry(77), white = new THREE.Color(1, 1, 1);
    for (let b = 0; b < 12; b++) {   // short one-triangle blades, spread wide enough for tufts to run together
      const a = rnd() * TAU, lean = 0.2 + rnd() * 0.5, h = 0.06 + rnd() * 0.08, w = 0.006 + rnd() * 0.006, r = 0.28 * Math.sqrt(rnd()), o = rnd() * TAU;
      const ox = Math.cos(o) * r, oz = Math.sin(o) * r, dx = Math.cos(a), dz = Math.sin(a), nm = V(dx * 0.35, 1, dz * 0.35).normalize();
      G.v(V(ox + dz * w, 0, oz - dx * w), nm, white, 0, 0, 0);
      G.v(V(ox - dz * w, 0, oz + dx * w), nm, white, 0, 0, 0);
      G.v(V(ox + dx * lean * h, h, oz + dz * lean * h), nm, white, 1, 0, 0);
    }
    return G.build();
  }
  const GRASS_CAP = 16000, CH = 16;
  const tg = tuftGeo(), grassGeo = new THREE.InstancedBufferGeometry();
  for (const k of ['position', 'normal', 'color']) grassGeo.setAttribute(k, tg.getAttribute(k));
  grassGeo.setIndex(tg.getIndex());
  const tuftAttr = new THREE.InstancedBufferAttribute(new Float32Array(GRASS_CAP * 4), 4).setUsage(THREE.DynamicDrawUsage);
  grassGeo.setAttribute('aT', tuftAttr);
  grassGeo.instanceCount = 0;
  // Each tuft has its own reach, uGrassR * (0.25 .. 1), most of them short: dense at your feet, thin further out.
  const uGrassR = { value: 45 }, tuftR = (w) => 0.25 + 0.75 * ((w * 7.31) % 1) ** 4;
  const grassMat = look.litMaterial({
    vertexColors: true, side: THREE.DoubleSide,
    uniforms: { uGrassR, uLawn: { value: look.linV('#6B9A45') } },
    vertexPars: 'attribute vec4 aT; uniform float uGrassR; varying float vH; varying float vSd;',
    vertexMain: /* glsl */ `
      float an = aT.w * 6.2832, cs = cos(an), sn = sin(an);
      float reach = fract(aT.w * 7.31); reach *= reach; reach = uGrassR * (0.25 + 0.75 * reach * reach);
      float sc = (0.7 + 0.6 * fract(aT.w * 13.7)) * (1.0 - smoothstep(reach * 0.6, reach, distance(aT.xyz, uCamPos)));
      transformed = vec3(cs * position.x - sn * position.z, position.y, sn * position.x + cs * position.z) * sc + aT.xyz;
      objectNormal = vec3(cs * normal.x - sn * normal.z, normal.y, sn * normal.x + cs * normal.z);
      vH = color.a; vSd = aT.w;`,
    vertexWorld: 'wp.xz += uWind * vH * vH * (0.04 + 0.1 * vnoise(wp.xz * 0.07 + uTime * vec2(0.4, 0.17)));',
    fragmentPars: 'uniform vec3 uLawn; varying float vH; varying float vSd;',
    fragmentMain: /* glsl */ `
      vec3 g = uLawn * (0.85 + 0.3 * fbm3(vWorld.xz * 0.05));
      albedo = mix(g, g * vec3(1.22, 1.2, 0.86) + vec3(0.015, 0.02, 0.0), vH * (0.55 + 0.45 * vSd));
      n = normalize(mix(vec3(0.0, 1.0, 0.0), n, 0.3 * vH));`,
  });
  const grass = new THREE.Mesh(grassGeo, grassMat);
  grass.frustumCulled = false;
  ctx.addLayer('grass', grass);
  const tuftOk = (x, z) => { const r = ringsAt(x, z); return r.length ? r.every((q) => q.grassOk) : (clsAt(x, z) & 15) !== K_BLDG; };
  const isGrass = cover
    ? (x, z) => cover(x, z) === 'grass' && !onHard(x, z, 0.3) && tuftOk(x, z)
    : (x, z) => { const G = gridAt(x, z), k = cellOf(G, x, z); if (k < 0 || G.hard[k] < 4) return false; const c = G.cls[k], kk = c & 15; return (kk === K_LAWN || (kk === 0 && (c & (F_CAMPUS | F_HOME)) !== 0)) && !treeless(x, z); };
  const chunks = new Map();
  function chunk(ci, cj) {
    const key = ci * 65536 + cj;
    let a = chunks.get(key);
    if (a) return a;
    const out = [], S = 0.5;
    for (let u = 0; u < CH / S; u++) for (let v = 0; v < CH / S; v++) {
      const x = ci * CH + (u + hash(ci * 40 + u, cj * 40 + v, 41)) * S, z = cj * CH + (v + hash(ci * 40 + u, cj * 40 + v, 42)) * S;
      if (noise(x * 0.23, z * 0.23) * 0.65 + noise(x * 0.9, z * 0.9) * 0.35 < 0.42 || !isGrass(x, z) || inMulch(x, z)) continue;
      out.push([x, ctx.heightAt(x, z), z, hash(x, z, 43)]);
    }
    if (chunks.size > 3000) chunks.clear();
    out.sort((p, q) => tuftR(q[3]) - tuftR(p[3]));   // longest reach first: pickGrass stops early in far chunks
    chunks.set(key, (a = new Float32Array(out.flat())));
    return a;
  }
  function pickGrass() {
    const p = camera.position, R = uGrassR.value, arr = tuftAttr.array;
    let cnt = 0;
    if (p.y - ctx.heightAt(p.x, p.z) < R * 0.8) {
      for (let ci = Math.floor((p.x - R) / CH); ci <= Math.floor((p.x + R) / CH); ci++) {
        for (let cj = Math.floor((p.z - R) / CH); cj <= Math.floor((p.z + R) / CH); cj++) {
          const dx = Math.max(ci * CH - p.x, 0, p.x - (ci + 1) * CH), dz = Math.max(cj * CH - p.z, 0, p.z - (cj + 1) * CH);
          const d2 = dx * dx + dz * dz;
          if (d2 > R * R) continue;
          const a = chunk(ci, cj);
          ball.center.set((ci + 0.5) * CH, a[1], (cj + 0.5) * CH); ball.radius = 16;   // half its diagonal, and slopes
          if (!a.length || !view.sees(ball)) continue;
          for (let i = 0; i < a.length && cnt < GRASS_CAP; i += 4) {
            const r = R * tuftR(a[i + 3]) + 3, x = a[i] - p.x, y = a[i + 1] - p.y, z = a[i + 2] - p.z;   // + 3 m: the travel until the next pick
            if (d2 > r * r) break;
            if (x * x + y * y + z * z > r * r) continue;
            for (let q = 0; q < 4; q++) arr[cnt * 4 + q] = a[i + q];
            cnt++;
          }
        }
      }
    }
    grassGeo.instanceCount = cnt;
    tuftAttr.clearUpdateRanges(); tuftAttr.addUpdateRange(0, Math.max(1, cnt) * 4); tuftAttr.needsUpdate = true;
  }

  // ================================================================ street furniture
  const IRON = lin('#26292c'), GLASS = lin('#efe8d6'), NAVY = lin('#003057'), GOLD = lin('#B3A369');
  function lampGeo(banner) {
    const G = new Geo();
    lathe(G, [[0.2, 0], [0.2, 0.14], [0.12, 0.55], [0.085, 0.62]], 6, IRON);
    tube(G, V(0, 0.6, 0), V(0, 3.76, 0), 0.07, 0.06, 6, IRON, IRON, 0, 0, 0);
    lathe(G, [[0.06, 3.75], [0.13, 3.82], [0.09, 3.9]], 6, IRON);
    lathe(G, [[0.09, 3.9], [0.2, 4.04], [0.21, 4.26], [0.12, 4.5], [0.03, 4.6]], 8, GLASS, 1);   // acorn globe
    lathe(G, [[0.05, 4.6], [0, 4.76]], 6, IRON);
    if (banner) {   // a navy and a Tech Gold banner, one each side, on two arms
      box(G, 0, 3.45, 0, 1.36, 0.04, 0.04, IRON);
      box(G, 0, 2.05, 0, 1.36, 0.04, 0.04, IRON);
      for (const s of [1, -1]) {
        const [top, band] = s > 0 ? [NAVY, GOLD] : [GOLD, NAVY], x0 = 0.09 * s, x1 = 0.66 * s, nz = V(0, 0, 1);
        quad2(G, [V(x0, 2.36, 0), V(x1, 2.36, 0), V(x1, 3.42, 0), V(x0, 3.42, 0)], nz, top, [0, 1, 1, 0]);
        quad2(G, [V(x0, 2.08, 0), V(x1, 2.08, 0), V(x1, 2.36, 0), V(x0, 2.36, 0)], nz, band, [0, 1, 1, 0]);
      }
    }
    return G.build();
  }
  function streetGeo() {   // cobra-head street light on an 8.6 m galvanised pole, arm toward -z (the street)
    const G = new Geo(), GALV = lin('#8E9398');
    lathe(G, [[0.2, 0], [0.2, 0.45], [0.11, 0.6]], 6, GALV);
    tube(G, V(0, 0.6, 0), V(0, 8.6, 0), 0.1, 0.065, 6, GALV, GALV);
    tube(G, V(0, 8.2, 0), V(0, 8.75, -1.9), 0.045, 0.04, 4, GALV, GALV);
    box(G, 0, 8.74, -2.2, 0.34, 0.16, 0.72, GALV);
    box(G, 0, 8.64, -2.2, 0.26, 0.04, 0.52, GLASS, 1);   // the lens glows at night
    return G.build();
  }
  function tearGeo() {   // downtown's teardrop light: a black pole of 8.4 m, a bent arm, the lamp hanging from it (size estimated)
    const G = new Geo(), arc = [0, 1, 2, 3, 4].map((k) => V(0, 8.2 + 0.75 * Math.sin(k * 0.6), -0.95 * (1 - Math.cos(k * 0.6))));
    lathe(G, [[0.24, 0], [0.24, 0.5], [0.13, 1.1]], 8, IRON);
    tube(G, V(0, 1.1, 0), arc[0], 0.11, 0.07, 6, IRON, IRON);
    for (let k = 0; k < 4; k++) tube(G, arc[k], arc[k + 1], 0.05, 0.05, 4, IRON, IRON);
    const at = G.p.length, e = arc[4];
    lathe(G, [[0.04, 0.1], [0.16, -0.05], [0.24, -0.3]], 8, IRON);
    lathe(G, [[0.24, -0.3], [0.2, -0.52], [0.05, -0.66]], 8, GLASS, 1);
    for (let i = at; i < G.p.length; i += 3) { G.p[i] += e.x; G.p[i + 1] += e.y; G.p[i + 2] += e.z; }
    return G.build();
  }
  function kioskGeo() {   // the city's digital kiosks: a black slab, 2.5 x 0.9 m, a screen on both faces
    const G = new Geo(), SCREEN = lin('#3E5C7C');
    box(G, 0, 1.25, 0, 0.9, 2.5, 0.3, lin('#141414'));
    box(G, 0, 1.5, 0, 0.76, 1.5, 0.32, SCREEN, 0.35);
    return G.build();
  }
  function benchGeo() {
    const G = new Geo(), wood = lin('#8a6a4a');
    for (const sx of [-0.82, 0.82]) {
      box(G, sx, 0.22, 0, 0.06, 0.44, 0.5, IRON);
      box(G, sx, 0.62, 0.2, 0.06, 0.42, 0.06, IRON);
      box(G, sx, 0.64, -0.03, 0.06, 0.04, 0.5, IRON);
    }
    for (let k = 0; k < 4; k++) box(G, 0, 0.45, -0.19 + k * 0.12, 1.72, 0.035, 0.09, wood);
    for (let k = 0; k < 2; k++) box(G, 0, 0.62 + k * 0.15, 0.22, 1.72, 0.09, 0.035, wood);
    return G.build();
  }
  function binGeo() {
    const G = new Geo(), body = lin('#2e3a35');
    lathe(G, [[0, 0.02], [0.27, 0.02], [0.28, 0.9], [0.3, 0.92], [0.3, 0.98], [0.22, 1.04], [0, 1.06]], 10, body);
    return G.build();
  }
  function bikesGeo() {
    const G = new Geo(), steel = lin('#9fa3a6');
    for (const x of [-0.9, -0.3, 0.3, 0.9]) {
      box(G, x, 0.42, -0.32, 0.05, 0.84, 0.05, steel);
      box(G, x, 0.42, 0.32, 0.05, 0.84, 0.05, steel);
      box(G, x, 0.84, 0, 0.05, 0.05, 0.69, steel);
    }
    return G.build();
  }
  const furnMat = look.litMaterial({
    vertexColors: true,
    vertexPars: 'varying float vGlow;',
    vertexMain: 'vGlow = color.a;',
    vertexWorld: 'wp.xz += uWind * uv.y * (0.06 + 0.06 * sin(uTime * 2.3 + wp.x * 0.7 + wp.z * 0.5));',
    fragmentPars: 'varying float vGlow;',
    fragmentMain: 'albedo *= 1.0 - 0.5 * uNight * vGlow; emissive = vec3(1.0, 0.74, 0.42) * 2.4 * uNight * vGlow;',
  });
  // Mulch rings at the trunks on campus lawns: one low cone each, every corner just over the ground (which folds every
  // 5 m). pickMulch copies the ones near the camera into one mesh. (A changing index stalled frames for 0.5 s.)
  const MU = 14, MCAP = 400;
  let mulchP = [], mulchN = [];   // corners round a ring, rings drawn, positions and normals of all rings
  const mulch = [], ringed = [], mulchR = (i) => (TS[i] === OAK ? 1.6 : 1) * Math.hypot(TA[i], TB[i]);   // tree indices; an oak's root flare is wide
  for (let i = 0; i < n; i++) {
    const x = TX[i], z = TZ[i], c = clsAt(x, z);
    if (TS[i] !== CREPE && c & F_CAMPUS && (c & 15) !== K_WOOD && cover && cover(x, z) === 'grass' && !onHard(x, z, Math.min(2, 1.2 * mulchR(i) + 0.1))) {
      const R = 1.1 * mulchR(i), y0 = ctx.heightAt(x, z), up = TY[i] - y0;
      let poke = false;   // a sharp fold that would come up through the cone (1 tree in 80): no ring
      for (let k = 0; k < MU * 2; k++) {
        const a = (k / MU / 2) * TAU, dx = R * Math.cos(a), dz = R * Math.sin(a), rim = ctx.heightAt(x + dx, z + dz) + 0.02;
        for (const t of [0.3, 0.5, 0.7, 0.85]) poke ||= ctx.heightAt(x + dx * t, z + dz * t) > (y0 + 0.09) * (1 - t) + rim * t;
      }
      if (poke) continue;
      for (let k = 0; k < MU * 2; k++) {   // outer corner, middle (closed: a trunk close to the camera is see-through)
        const a = ((k >> 1) / MU) * TAU, r = (k & 1 ? 0.01 : 1.1) * mulchR(i), px = x + r * Math.cos(a), pz = z + r * Math.sin(a);
        mulchP.push(px, ctx.heightAt(px, pz) + up + (k & 1 ? 0.09 : 0.02), pz); mulchN.push(...ctx.terrain.normalAt(px, pz, V()));
      }
      ringed[i] = 1; mulch.push(i);
    }
  }
  mulchP = new Float32Array(mulchP); mulchN = new Float32Array(mulchN);
  const propGroup = new THREE.Group();
  const KINDS = { lamp: lampGeo(false), banner: lampGeo(true), street: streetGeo(), tear: tearGeo(), kiosk: kioskGeo(), bench: benchGeo(), bin: binGeo(), bikes: bikesGeo() };
  const propMesh = {};
  const propMat = (k) => {
    const old = propMesh[k], m = (propMesh[k] = new THREE.InstancedMesh(KINDS[k], furnMat, Math.max(1, PROPS[k].length / 4)));
    if (old) { ctx.uncastShadow(old); propGroup.remove(old); old.dispose(); }
    m.count = 0;
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    propGroup.add(m);
    ctx.castShadow(m);
  };
  for (const k in KINDS) propMat(k);
  // The lamp map (U.uLampMap, read by lampLight in look.js, which explains the bytes): for each 10 m cell the four
  // lamps that reach it best.
  function lampMap() {
    const CL = 10, { x0, z0, xMax, zMax } = ctx.terrain, nx = Math.ceil((xMax - x0) / CL), nz = Math.ceil((zMax - z0) / CL);
    const d = new Uint8Array(nx * nz * 16), best = new Float32Array(nx * nz * 4);
    const light = (x, y, z, street) => {
      const R = street ? 18 : 13;   // as in lampLight
      for (let j = Math.max(0, Math.floor((z - R - z0) / CL)); j <= Math.min(nz - 1, Math.floor((z + R - z0) / CL)); j++) {
        for (let i = Math.max(0, Math.floor((x - R - x0) / CL)); i <= Math.min(nx - 1, Math.floor((x + R - x0) / CL)); i++) {
          const dx = x - x0 - (i + 0.5) * CL, dz = z - z0 - (j + 0.5) * CL, k = (j * nx + i) * 4;
          const f = 1 - Math.hypot(Math.max(0, Math.abs(dx) - CL / 2), Math.max(0, Math.abs(dz) - CL / 2)) / R;
          let q = k + 4;   // its place among the cell's four, strongest first
          while (q > k && f > best[q - 1]) q--;
          if (q === k + 4) continue;
          best.copyWithin(q + 1, q, k + 3); d.copyWithin(q * 4 + 4, q * 4, k * 4 + 12);
          best[q] = f;
          [dx / 0.25 + 128, dz / 0.25 + 128, (y + 40) * 2, street ? 255 : 128].forEach((v, b) => { d[q * 4 + b] = clamp(Math.round(v), 0, 255); });
        }
      }
    };
    for (const k of ['lamp', 'banner']) for (let i = 0, l = PROPS[k]; i < l.length; i += 4) light(l[i], l[i + 1], l[i + 2], false);
    for (const l of [PROPS.street, PROPS.tear]) for (let i = 0; i < l.length; i += 4) light(l[i] + Math.sin(l[i + 3]) * 2.2, l[i + 1], l[i + 2] - Math.cos(l[i + 3]) * 2.2, true);   // under the head
    // Lamp posts that landmarks built: colliders named '<key>:lamp...', as tall as the post.
    ctx.collide.forEach?.((s) => {
      if (!/:lamp/.test(s.id)) return;
      const x = (s.minx + s.maxx) / 2, z = (s.minz + s.maxz) / 2, tall = s.top - ctx.collide.groundAt(x, z, s.top - 1, 0) > 7;
      light(x, s.top - (tall ? 8.6 : 4.2), z, tall);
    });
    const t = new THREE.DataTexture(d, nx * 4, nz);
    t.onUpdate = () => { t.image.data = t.onUpdate = null; };
    t.needsUpdate = true;
    ctx.U.uLampMap.value?.dispose?.();
    ctx.U.uLampMap.value = t; ctx.U.uLampOrg.value.set(x0, z0);
  }
  lampMap();
  const MG = new Geo(), BROWN = lin('#5A4632'), zero = V();
  for (let v = 0; v < MCAP * MU * 2; v++) MG.add(zero, zero, BROWN, 0, 0, 0);
  for (let j = 0; j < MCAP; j++) for (let k = 0, b = j * MU * 2; k < MU; k++) {
    const o = b + k * 2, q = b + ((k + 1) % MU) * 2;
    MG.i.push(o, q + 1, q, o, o + 1, q + 1);
  }
  const mulchGeo = MG.build();
  for (const k of ['position', 'normal']) mulchGeo.getAttribute(k).setUsage(THREE.DynamicDrawUsage);
  const mulchMesh = new THREE.InstancedMesh(mulchGeo, furnMat, 1);   // one instance: furnMat keeps its one GL program
  mulchMesh.setMatrixAt(0, new THREE.Matrix4());
  mulchMesh.frustumCulled = false;
  propGroup.add(mulchMesh);
  ctx.addLayer('props', propGroup);
  freeze(propGroup);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  let propR = 300;
  function fillProps() {   // those in view, or whose shadow is
    const p = lastPick, R2 = propR * propR, sun = ctx.U.uSunDir.value;
    for (const k in PROPS) {
      const m = propMesh[k], list = PROPS[k], at = m.instanceMatrix;
      let c = 0;
      for (let i = 0; i < list.length; i += 4) {
        const dx = list[i] - p.x, dy = list[i + 1] - p.y, dz = list[i + 2] - p.z;
        if (dx * dx + dy * dy + dz * dz > R2) continue;
        ball.center.x = list[i]; ball.center.y = list[i + 1] + 4.4; ball.center.z = list[i + 2]; ball.radius = 5.5;   // the tallest: 8.8 m
        if (!view.sees(ball, sun)) continue;
        _q.setFromAxisAngle(_s.set(0, 1, 0), -list[i + 3]);
        m.setMatrixAt(c++, _m.compose(_p.set(list[i], list[i + 1], list[i + 2]), _q, _s.set(1, 1, 1)));
      }
      m.count = c;
      at.clearUpdateRanges(); at.addUpdateRange(0, Math.max(1, c) * 16); at.needsUpdate = true;
    }
  }
  function pickMulch() {
    const p = lastPick;
    const P = mulchGeo.getAttribute('position'), N = mulchGeo.getAttribute('normal'), L = MU * 6;
    const MR = 120;   // at every quality: nearer, a ring would pop in before a walker's eyes
    let c = 0;
    for (let j = 0; j < mulch.length && c < MCAP; j++) {
      const i = mulch[j], dx = TX[i] - p.x, dy = TY[i] - p.y, dz = TZ[i] - p.z;
      if (dx * dx + dy * dy + dz * dz > MR * MR) continue;
      for (let k = 0; k < L; k++) { P.array[c * L + k] = mulchP[j * L + k]; N.array[c * L + k] = mulchN[j * L + k]; }
      c++;
    }
    mulchGeo.setDrawRange(0, c * L);   // MU * 6 indices a ring, too
    for (const at of [P, N]) { at.clearUpdateRanges(); at.addUpdateRange(0, Math.max(1, c * L)); at.needsUpdate = true; }
  }

  // ================================================================ quality, re-picking
  const lastPick = V(1e9, 0, 0), lastGrass = V(1e9, 0, 0);
  function applyQuality() {
    const d = ctx.quality.detail ?? 1, k = Math.sqrt(d);
    // Simple (Settings): whole crowns only near by, the billboards from half as far, tufts at your feet, and no shadows of
    // leaves, only of crowns, as far as you would see them from the ground.
    const simple = ctx.quality.trees === 'simple', cast = ctx.quality.shadowSize > 0;
    uLod.value.set(simple ? 30 : 120 * k, simple ? 8 : 24, simple ? Math.min(300, 600 * k) : 600 * k, 100);
    uGrassR.value = simple ? 14 : 45 * d;
    uCardR.value = simple ? -35 : 45 * k;   // (-35: none, whatever is added to it)
    shHalf = ctx.quality.shadowHalf || 230;
    shReach = !cast ? -27 : simple ? Math.min(2 * shHalf, 150) : 2 * shHalf;
    propR = 300 * k;
    lastPick.set(1e9, 0, 0); lastGrass.set(1e9, 0, 0);
    sortFar();   // the fade-in radius may have changed
  }
  applyQuality();
  ctx.on('quality', applyQuality);
  ctx.on('teleport', () => { lastPick.set(1e9, 0, 0); lastGrass.set(1e9, 0, 0); farAt.set(1e9, 0, 0); });
  // Trunks block walkers: a CSR grid of trunk positions; pushOut(p, r) moves p (a Vector3) off any trunk it overlaps.
  // ponytail: one trunk radius (0.3 m) and 3 m of trunk for every species, as wreck.js does for the car.
  const TC = 16, TR = ctx.terrain, gnx = Math.ceil((TR.xMax - TR.x0) / TC) + 1, gnz = Math.ceil((TR.zMax - TR.z0) / TC) + 1;
  const gi = (x) => clamp(Math.floor((x - TR.x0) / TC), 0, gnx - 1), gj = (z) => clamp(Math.floor((z - TR.z0) / TC), 0, gnz - 1);
  let gStart, gIdx;
  function trunkGrid() {
    gStart = new Uint32Array(gnx * gnz + 1); gIdx = new Uint32Array(n);
  for (let i = 0; i < n; i++) gStart[gi(TX[i]) + gj(TZ[i]) * gnx + 1]++;
  for (let c = 0; c < gnx * gnz; c++) gStart[c + 1] += gStart[c];
  const gFill = gStart.slice(0, gnx * gnz);
  for (let i = 0; i < n; i++) gIdx[gFill[gi(TX[i]) + gj(TZ[i]) * gnx]++] = i;
  }
  trunkGrid();
  function pushOut(p, r) {
    const R = r + 0.3;
    let hit = false;
    for (let j = gj(p.z - R); j <= gj(p.z + R); j++) for (let i = gi(p.x - R); i <= gi(p.x + R); i++) {
      for (let k = gStart[i + j * gnx], e = gStart[i + j * gnx + 1]; k < e; k++) {
        const t = gIdx[k], dx = p.x - TX[t], dz = p.z - TZ[t], d2 = dx * dx + dz * dz;
        if (d2 >= R * R || p.y > TY[t] + 3 || p.y + 1.8 < TY[t]) continue;
        const d = Math.sqrt(d2);
        if (d < 1e-4) p.x += R; else { p.x += (dx / d) * (R - d); p.z += (dz / d) * (R - d); }
        hit = true;
      }
    }
    return hit;
  }
  function inMulch(x, z) {   // on a tree's mulch ring: no grass tufts
    const R = 2.6;   // no ring is wider
    for (let j = gj(z - R); j <= gj(z + R); j++) for (let i = gi(x - R); i <= gi(x + R); i++) {
      for (let k = gStart[i + j * gnx], e = gStart[i + j * gnx + 1]; k < e; k++) {
        const t = gIdx[k];
        if (ringed[t] && Math.hypot(x - TX[t], z - TZ[t]) < 1.2 * mulchR(t)) return true;
      }
    }
    return false;
  }
  // Read-only positions for other modules. extend(rctx): a region's trees and furniture take the place of the far ones
  // that stood there (the same meshes draw them: no more calls), in small steps; show() puts them in the picture.
  ctx.trees = { count: n, x: TX, y: TY, z: TZ, species: TS, props: PROPS, pushOut, async extend(rctx) {
    const { n: rn, rect } = rctx.region, inRect = (x, z) => inside(rect, x, z), P = await place(rctx), keep = P.tx.map((x, i) => inRect(x, P.tz[i]));
    P.th.length = P.tx.length;
    for (const k of ['tx', 'tz', 'tsp', 'tsc', 'ty', 'th']) { const a = P[k].filter((_, i) => keep[i]); P[k].length = 0; for (const v of a) P[k].push(v); }
    return async () => {
      own[rn] = P;
      addTrees(P, inRect);
      if (rctx.due()) await rctx.rest();
      const g = farGeo();
      far.geometry.dispose(); far.geometry = g;
      if (rctx.due()) await rctx.rest();
      sortFar();
      if (rctx.due()) await rctx.rest();
      trunkGrid();
      if (rctx.due()) await rctx.rest();
      for (const k in PROPS) {
        const l = PROPS[k], a = [];
        for (const [L, its] of [[l, false], [P.PROPS[k], true]]) for (let i = 0; i < L.length; i += 4) if (inRect(L[i], L[i + 2]) === its) a.push(L[i], L[i + 1], L[i + 2], L[i + 3]);
        l.length = 0; for (const v of a) l.push(v);
        propMat(k);
      }
      freeze(propGroup);
      lastPick.set(1e9, 0, 0);
      if (rctx.due()) await rctx.rest();
      lampMap(); chunks.clear(); lastGrass.set(1e9, 0, 0);
      Object.assign(ctx.trees, { count: n, x: TX, y: TY, z: TZ, species: TS });
    };
  } };

  // Before each render, when the places of the camera and the sun are final: a cut to another view shows no gap.
  const before = ctx.scene.onBeforeRender;
  ctx.scene.onBeforeRender = (...a) => {
    before(...a);
    const p = camera.position, picked = p.distanceToSquared(lastPick) > 625 || shadowFocus(_f).distanceToSquared(shFocus) > 625 || ctx.U.uSunDir.value.dot(shSun) < 0.99985;
    if (picked) { lastPick.copy(p); pickTrees(); pickMulch(); }
    const fill = picked || view.stale(camera);
    if (fill) { view.set(camera); fillTrees(); fillProps(); }
    if (fill || p.distanceToSquared(lastGrass) > 9) { lastGrass.copy(p); pickGrass(); }
    if (p.distanceToSquared(farAt) > FAR_MOVE * FAR_MOVE) sortFar();
  };
}
