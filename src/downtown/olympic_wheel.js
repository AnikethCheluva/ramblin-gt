// SkyView Atlanta near by: 61 m to the top, 42 dark closed cabins, 21 lattice spokes, a star of white spikes round the
// black hub, four fat legs. The wheel turns by the clock on the wall, so everybody sees the same turn and friends can
// ride together. The rotating half is one mesh moved in its vertex shader; legs, deck and gate go with the park's solids.
import { rect, circle, place } from '../landmarks/skyline.js';
import { M } from './olympic_look.js';

const HUB = [506.5, 67.3, 1749.5], D = [0.669, -0.743], N = [0.743, 0.669];   // along the wheel, across it (north-west is -N)
const R = 26.4, PIVOT = 27.6, CABINS = 42, TURN = 180, HANG = 3.05, HEAD = 42 * Math.PI / 180;
const DECK = 36.35, TAU = Math.PI * 2;
const at = (a, r, o) => [HUB[0] + D[0] * r * Math.sin(a) + N[0] * o, HUB[1] + r * Math.cos(a), HUB[2] + D[1] * r * Math.sin(a) + N[1] * o];
const pt = (s, o) => [HUB[0] + D[0] * s + N[0] * o, HUB[2] + D[1] * s + N[1] * o];   // plan point: s along, o across
const turnNow = () => ((Date.now() % (TURN * 1000)) / (TURN * 1000)) * TAU;
// the cabin nearest the platform
export const nearest = (turn) => Math.round((((Math.PI - turn) % TAU + TAU) % TAU) / (TAU / CABINS)) % CABINS;

export function wheelBase(ctx, S, G) {
  const { style, quad, beam, tube, block, solid, box, cap } = S, g = (p) => ctx.terrain.heightAt(p[0], p[1]);
  ctx.collide.remove('skyline_downtown:skyview-base');
  const slab = (s0, s1, o0, o1) => [...pt(s0, o0), ...pt(s1, o0), ...pt(s1, o1), ...pt(s0, o1)];
  G.lay(slab(-15, 15, -11, 11), M.CONCRETE, '#B4B2AC', { up: 0.06 });
  // legs: four fat tubes, eight stays
  for (const o of [-1, 1]) {
    const top = [HUB[0] + N[0] * o * 2.4, HUB[1], HUB[2] + N[1] * o * 2.4];
    for (const s of [-1, 1]) {
      const f = pt(s * 11.5, o * 8), y = g(f);
      style(M.PLAIN, '#E9EBEC'); tube([f[0], y, f[1]], top, 0.62, 0.55, 10);
      const q = pt(s * 5.2, o * 9), yq = g(q); tube([q[0], yq, q[1]], top, 0.28, 0.24, 6);
      const a = (t) => [f[0] + (top[0] - f[0]) * t, y + (top[1] - y) * t, f[1] + (top[2] - f[1]) * t], b = (t) => [q[0] + (top[0] - q[0]) * t, yq + (top[1] - yq) * t, q[1] + (top[2] - q[1]) * t];
      for (const t of [0.2, 0.42, 0.62]) beam(a(t), b(t + 0.05), 0.16);
      style(M.GRANITE, '#9B9C9A', 0); box(circle(f[0], f[1], 1.25, 10), y - 0.8, y + 0.45); box(circle(q[0], q[1], 0.7, 8), yq - 0.8, yq + 0.35);
      solid(circle(f[0], f[1], 1.1, 8), y + 5, y - 1, { walkable: false }); solid(circle(q[0], q[1], 0.5, 6), yq + 5, yq - 1, { walkable: false });
    }
  }
  style(M.PLAIN, '#DDE0E1'); tube([HUB[0] - N[0] * 2.9, HUB[1], HUB[2] - N[1] * 2.9], [HUB[0] + N[0] * 2.9, HUB[1], HUB[2] + N[1] * 2.9], 1, 1, 12);
  // boarding deck, its steps on the park side, railings in blue and yellow
  const y0 = Math.min(g(pt(-7, -4)), g(pt(7, -4)), g(pt(-7, 4)), g(pt(7, 4))) - 0.6, deck = slab(-8, 8, -4, 4);
  style(M.GRANITE, '#8E9294', 1.2); S.walls(deck, y0, DECK); style(M.SEAM, '#A9ADAE'); cap(deck, DECK); solid(deck, DECK, y0 - 1);
  const low = g(pt(0, -7)) + 0.05, n = Math.max(2, Math.ceil((DECK - low) / 0.17));
  for (let i = 0; i < n; i++) { const r = slab(-1.7, 1.7, -4 - 0.32 * (n - i), -3.9), y = low + ((DECK - low) * (i + 1)) / (n + 1); style(M.GRANITE, '#B9BBBB', 0); box(r, y0, y); solid(r, y, y0 - 1); }
  const rail = (a, b, hex) => { const A = pt(...a), B = pt(...b), L = Math.hypot(B[0] - A[0], B[1] - A[1]), m = Math.max(1, Math.round(L / 1.6)); style(M.PLAIN, hex);
    for (const h of [0.5, 1.05]) beam([A[0], DECK + h, A[1]], [B[0], DECK + h, B[1]], 0.07); for (let i = 0; i <= m; i++) { const t = i / m, x = A[0] + (B[0] - A[0]) * t, z = A[1] + (B[1] - A[1]) * t; beam([x, DECK, z], [x, DECK + 1.05, z], 0.07); }
    const nx = -(B[1] - A[1]) / L * 0.06, nz = (B[0] - A[0]) / L * 0.06; solid([A[0] + nx, A[1] + nz, B[0] + nx, B[1] + nz, B[0] - nx, B[1] - nz, A[0] - nx, A[1] - nz], DECK + 1.1, DECK - 1, { walkable: false }); };
  rail([-8, -1.35], [8, -1.35], '#E2B62C');   // between the queue and the cabins
  rail([-8, -4], [-1.9, -4], '#2C62B0'); rail([1.9, -4], [8, -4], '#2C62B0'); rail([-8, 4], [8, 4], '#E2B62C'); rail([-8, -4], [-8, 4], '#E2B62C'); rail([8, -4], [8, 4], '#E2B62C');
  // the arched black truss gate over the steps, with the name
  style(M.PLAIN, '#1C1E20');
  for (const s of [-2.4, 2.4]) { const p = pt(s, -6.6), y = g(p); for (const e of [-0.18, 0.18]) { const q = pt(s + e, -6.6); beam([q[0], y - 0.3, q[1]], [q[0], y + 5.2, q[1]], 0.09); } for (let i = 0; i < 9; i++) { const a = pt(s - 0.18, -6.6), b = pt(s + 0.18, -6.6); beam([a[0], y + i * 0.57, a[1]], [b[0], y + (i + 1) * 0.57, b[1]], 0.05); } solid(circle(p[0], p[1], 0.3, 6), y + 4, y - 1, { walkable: false }); }
  { const y = g(pt(0, -6.6)) + 5.2; for (let i = 0; i < 10; i++) { const f = (k, r) => { const a = Math.PI * (k / 10), p = pt(-Math.cos(a) * (2.4 + r), -6.6); return [p[0], y + Math.sin(a) * (1.3 + r), p[1]]; }; beam(f(i, 0.2), f(i + 1, 0.2), 0.09); beam(f(i, -0.2), f(i + 1, -0.2), 0.09); beam(f(i, -0.2), f(i + 1, 0.2), 0.05); }
    const a = pt(2, -6.68); S.sign(2, '#E8EEF2', 2, [a[0], y - 0.15, a[1]], -D[0], -D[1], 4, 0.55); const b = pt(0, -6.6); style(M.PLAIN, '#16324F'); S.turned(b[0], b[1], 4.3, 0.1, HEAD - Math.PI / 2, y - 0.25, y + 0.5); }
  // the red ticket kiosk
  { const p = pt(-11.5, -8.5), y = g(p), h = HEAD - Math.PI / 2; style(M.PLAIN, '#A82A2C'); solid(S.turned(p[0], p[1], 3, 2.4, h, y - 0.4, y + 1), y + 3, y - 1, { walkable: false }); style(M.GLASS, '#26343C', 1.5); S.turned(p[0], p[1], 2.9, 2.3, h, y + 1, y + 2.3); style(M.PLAIN, '#A82A2C'); S.turned(p[0], p[1], 3.6, 3, h, y + 2.3, y + 2.65); S.pyramid(place(rect(-1.8, 1.8, -1.5, 1.5), p[0], p[1], h), y + 2.65, y + 3.5); }
}

export function wheel(ctx) {
  const { THREE, look } = ctx, P = [], Nn = [], C = [], A = [], I = [];
  let nv = 0, kind = 0, rot = 1, col = [1, 1, 1];
  const style = (k, hex, r = rot) => { kind = k; rot = r; col = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16) / 255); };
  const quad = (p, n, uv) => {
    const b = nv, e = [0, 1, 2].map((i) => p[1][i] - p[0][i]), f = [0, 1, 2].map((i) => p[2][i] - p[0][i]);
    for (let i = 0; i < 4; i++) { P.push(...p[i]); Nn.push(...n); C.push(...col); A.push(uv[i][0], uv[i][1], kind, rot); nv++; }
    const d = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2];
    if (d >= 0) I.push(b, b + 1, b + 2, b, b + 2, b + 3); else I.push(b, b + 2, b + 1, b, b + 3, b + 2);
  };
  const beam = (a, b, w, u = 0) => {
    const d = b.map((v, i) => v - a[i]), L = Math.hypot(...d), e = d.map((v) => v / L), n = [N[0], 0, N[1]];
    let h = Math.abs(e[0] * n[0] + e[2] * n[2]) > 0.9 ? [0, 1, 0] : n;
    const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], nm = (p) => { const l = Math.hypot(...p); return p.map((v) => v / l); };
    const s = nm(cr(e, h)), t = cr(e, s);
    for (const [p, q] of [[s, t], [t, s.map((v) => -v)], [s.map((v) => -v), t.map((v) => -v)], [t.map((v) => -v), s]]) {
      const o1 = p.map((v, i) => (v - q[i]) * w / 2), o2 = p.map((v, i) => (v + q[i]) * w / 2);
      quad([a.map((v, i) => v + o1[i]), a.map((v, i) => v + o2[i]), b.map((v, i) => v + o2[i]), b.map((v, i) => v + o1[i])], p, [[u, 0], [u, 1], [u + L, 1], [u + L, 0]]);
    }
  };
  // kinds: 0 steel, 1 steel with lights (u = metres from the hub), 2 cabin wall (v = 0..1 up), 3 hub disc, 4 plain dark
  // rim: two rings and the cross ties that carry the cabins
  style(1, '#E9ECED', 1);
  for (let i = 0; i < CABINS; i++) {
    const a = (i / CABINS) * TAU, b = ((i + 1) / CABINS) * TAU, m = (a + b) / 2;
    for (const s of [-1.15, 1.15]) { beam(at(a, R, s), at(b, R, s), 0.26, R); beam(at(a, R - 1.9, s), at(b, R - 1.9, s), 0.2, R - 2); beam(at(a, R, s), at(m, R - 1.9, s), 0.11, R); beam(at(m, R - 1.9, s), at(b, R, s), 0.11, R); beam(at(a, R, s), at(a, PIVOT, s * 0.85), 0.14, R); }
    beam(at(a, R, -1.15), at(a, R, 1.15), 0.14, R); beam(at(a, PIVOT, -1), at(a, PIVOT, 1), 0.14, R); beam(at(a, R - 1.9, -1.15), at(b, R, 1.15), 0.09, R);
  }
  for (let i = 0; i < 21; i++) {   // lattice spokes: two chords that meet at the rim, ties between them
    const a = (i / 21) * TAU, o = (r) => 1.9 - 0.75 * (r / R);
    for (const s of [-1, 1]) beam(at(a, 2, s * o(2)), at(a, R - 1.9, s * o(R - 1.9)), 0.2, 2);
    for (let k = 0; k < 8; k++) { const r0 = 2.6 + k * 2.7, r1 = r0 + 2.7, s = k % 2 ? 1 : -1; beam(at(a, r0, s * o(r0)), at(a, r1, -s * o(r1)), 0.08, r0); }
  }
  for (let i = 0; i < 42; i++) for (const s of [-1, 1]) {   // spikes, in two lengths
    const a = ((i + 0.5) / 42) * TAU, l = i % 2 ? 11 : 8, w = 0.055;
    style(1, '#F3F4F4', 1);
    for (const t of [1, -1]) quad([at(a - w * 2.4, 2.4, s * 2.05), at(a + w * 2.4, 2.4, s * 2.05), at(a, l, s * 1.75), at(a, l, s * 1.75)], [N[0] * s * t, 0, N[1] * s * t], [[2, 0], [2, 1], [l, 1], [l, 0]]);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU, b = ((i + 1) / 24) * TAU, n = [N[0] * s, 0, N[1] * s], uv = (t, r) => [Math.sin(t) * r, Math.cos(t) * r];
    style(3, '#17191C', 1); quad([at(0, 0, s * 2.55), at(a, 2.5, s * 2.55), at(b, 2.5, s * 2.55), at(b, 2.5, s * 2.55)], n, [[0, 0], uv(a, 2.5), uv(b, 2.5), uv(b, 2.5)]);
    style(0, '#DCDFE0', 1); const m = (a + b) / 2; quad([at(a, 2.5, s * 2.55), at(b, 2.5, s * 2.55), at(b, 2.6, s * 1.9), at(a, 2.6, s * 1.9)], [D[0] * Math.sin(m), Math.cos(m), D[1] * Math.sin(m)], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  // cabins: they keep upright, so their angle goes into the attribute (10 + angle) and the shader only moves them
  for (let i = 0; i < CABINS; i++) {
    const a = (i / CABINS) * TAU, c = at(a, PIVOT, 0), q = (s, o, y) => [c[0] + D[0] * s + N[0] * o, c[1] + y, c[2] + D[1] * s + N[1] * o], id = 10 + a;
    const rings = [[0.62, 0.7, -HANG - 0.12], [0.82, 0.92, -HANG + 0.25], [0.86, 0.96, -HANG + 0.95], [0.8, 0.9, -HANG + 1.95], [0.6, 0.7, -HANG + 2.3]];
    for (let r = 0; r < 4; r++) {
      const [s0, o0, y0] = rings[r], [s1, o1, y1] = rings[r + 1];
      style(r === 2 ? 2 : 4, '#2A2E32', id);
      for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const A0 = x ? [x * s0, -o0] : [-s0, y * o0], B0 = x ? [x * s0, o0] : [s0, y * o0], A1 = x ? [x * s1, -o1] : [-s1, y * o1], B1 = x ? [x * s1, o1] : [s1, y * o1];
        quad([q(...A0, y0), q(...B0, y0), q(...B1, y1), q(...A1, y1)], [D[0] * x + N[0] * y, 0, D[1] * x + N[1] * y], [[0, 0], [1, 0], [1, 1], [0, 1]]);
      }
    }
    style(4, '#3A3F44', id); quad([q(-0.6, -0.7, -HANG + 2.3), q(0.6, -0.7, -HANG + 2.3), q(0.6, 0.7, -HANG + 2.3), q(-0.6, 0.7, -HANG + 2.3)], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    quad([q(-0.62, -0.7, -HANG - 0.12), q(0.62, -0.7, -HANG - 0.12), q(0.62, 0.7, -HANG - 0.12), q(-0.62, 0.7, -HANG - 0.12)], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    quad([q(-0.8, -0.9, -HANG + 0.2), q(0.8, -0.9, -HANG + 0.2), q(0.8, 0.9, -HANG + 0.2), q(-0.8, 0.9, -HANG + 0.2)], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);   // its floor, seen by the rider
    for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) beam(q(x * 0.84, y * 0.94, -HANG + 0.9), q(x * 0.79, y * 0.89, -HANG + 2), 0.07);
    for (const o of [-0.5, 0.5]) beam(q(0, o, -HANG + 2.3), q(0, o * 1.6, 0), 0.12);
  }
  const geo = new THREE.BufferGeometry();
  for (const [k, a, n] of [['position', P, 3], ['normal', Nn, 3], ['color', C, 3], ['aW', A, 4]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
  geo.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(I, 1) : new THREE.Uint16BufferAttribute(I, 1));
  P.length = Nn.length = C.length = A.length = I.length = 0;   // copied; the turning wheel keeps this function's scope alive
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(...HUB), 33);
  const uTurn = { value: turnNow() }, f = (v) => v.toFixed(3), move = /* glsl */ `
const vec3 hub = vec3(${HUB.map(f)}), dir = vec3(${f(D[0])}, 0.0, ${f(D[1])});
float sa = sin(uTurn), ca = cos(uTurn);
if (aW.w > 5.0) {
  float b = aW.w - 10.0;
  transformed += ${f(PIVOT)} * (dir * (sin(b + uTurn) - sin(b)) + vec3(0.0, cos(b + uTurn) - cos(b), 0.0));
} else {
  vec3 q = transformed - hub;
  float s = dot(q, dir), m = dot(objectNormal, dir);
  transformed += dir * (s * ca + q.y * sa - s) + vec3(0.0, q.y * ca - s * sa - q.y, 0.0);
  objectNormal += dir * (m * ca + objectNormal.y * sa - m) + vec3(0.0, objectNormal.y * ca - m * sa - objectNormal.y, 0.0);
}`;
  const mat = look.litMaterial({
    vertexColors: true, uniforms: { uTurn }, vertexPars: 'attribute vec4 aW; varying vec4 vW; uniform float uTurn;', vertexMain: `${move}\nvW = aW; vColor = pow(vColor, vec3(2.2));`,
    fragmentPars: 'varying vec4 vW;',
    fragmentMain: /* glsl */ `
int k = int(vW.z + 0.5);
albedo = vColor;
vec3 led = 0.5 + 0.5 * cos(6.2832 * (uTime * 0.04 - vW.x * 0.012 + vec3(0.0, 0.36, 0.64)));
if (k == 1) emissive += led * uNight * (0.75 + 0.5 * step(0.5, fract(vW.x * 0.12 - uTime * 0.35)));
else if (k == 2) {
  // windows between dark corner posts, a dim light inside at night
  float g = step(0.07, vW.x) * step(vW.x, 0.93) * step(0.06, vW.y) * step(vW.y, 0.94);
  vec3 r = reflect(normalize(vWorld - uCamPos), n);
  albedo = mix(vColor, vColor * 0.5 + mix(uHorizon, uSkyMid, clamp(r.y * 1.5 + 0.3, 0.0, 1.0)) * 0.3, g);
  emissive += vec3(0.5, 0.6, 0.8) * uNight * g * 0.35;
} else if (k == 3) {
  float r = length(vW.xy);
  emissive += led.bgr * uNight * smoothstep(0.35, 0.65, vnoise(vec2(r * 2.2 - uTime * 0.8, atan(vW.y, vW.x) * 2.0))) * step(r, 2.35);
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'dt_olympic_park:skyview'; mesh.matrixAutoUpdate = false;
  ctx.castShadow(mesh, look.depthMaterial({ uniforms: { uTurn }, vertexPars: 'attribute vec4 aW; uniform float uTurn;', vertexMain: move }));

  // ------------------------------------------------------------ the ride: one turn in the cabin nearest the platform
  const V = new THREE.Vector3(), A0 = ctx.avatar, gate = pt(0, -2.6), K = 'veh:skyview';
  let cab = -1, left = 0, put = true, hudT = 0;
  const SIDE = 1.75;   // the rider's eye is moved this far out to the park side: in the cabin's middle the rims fill the view
  const seat = (i, turn, out) => { const a = (i / CABINS) * TAU + turn; return out.set(HUB[0] + D[0] * PIVOT * Math.sin(a) - N[0] * SIDE, HUB[1] + PIVOT * Math.cos(a) - HANG + 0.22, HUB[2] + D[1] * PIVOT * Math.sin(a) - N[1] * SIDE); };
  // the cabin's window as the rider sees it: sill, header, two posts; drawn only during the ride
  const win = new THREE.Mesh(new THREE.BufferGeometry(), look.litMaterial({ vertexColors: true }));
  { const p = [], n = [], c = [], bar = (s0, s1, y0, y1, o0, o1, hex) => { const b = new THREE.BoxGeometry(s1 - s0, y1 - y0, o1 - o0).toNonIndexed(), q = b.attributes.position, m = b.attributes.normal, k = look.lin(hex), w = (a, i, f) => [D[0] * (a.getX(i) + f * (s0 + s1) / 2) - N[0] * (a.getZ(i) + f * (o0 + o1) / 2), a.getY(i) + f * (y0 + y1) / 2, D[1] * (a.getX(i) + f * (s0 + s1) / 2) - N[1] * (a.getZ(i) + f * (o0 + o1) / 2)]; for (let e = 0; e < q.count; e++) { const i = e - e % 3 + [0, 2, 1][e % 3]; p.push(...w(q, i, 1)); n.push(...w(m, i, 0)); c.push(k.r, k.g, k.b); } };
    bar(-1.1, 1.1, 0.96, 1.04, 0.28, 0.52, '#4A5056'); bar(-1.1, 1.1, 0.2, 0.96, 0.44, 0.5, '#2A2E32'); bar(-1.1, 1.1, 1.98, 2.3, 0.4, 0.5, '#2A2E32'); for (const s of [-1, 1]) bar(s * 0.95 - 0.06, s * 0.95 + 0.06, 1, 2, 0.4, 0.5, '#2A2E32');
    for (const [k, a] of [['position', p], ['normal', n], ['color', c]]) win.geometry.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); win.frustumCulled = false; win.visible = false; win.name = 'dt_olympic_park:window'; }
  if (A0?.modes && ctx.interact) {
    A0.modes.set(K, {
      label: 'SkyView',
      enter() {
        cab = nearest(uTurn.value); left = TURN; put = true; hudT = 0;
        seat(cab, uTurn.value, A0.pos); A0.vel.set(0, 0, 0);
        A0.camYaw = Math.atan2(-N[0], N[1]); A0.camPitch = -0.08;   // to the fountain
        Object.assign(A0.cam, { dist: 0.35, height: 1.5, fov: 66, shoulder: 0, follow: false, lockY: true });
        ctx.ui.toast('Aboard SkyView', 1800);
      },
      exit() {
        A0.cam.lockY = false; A0.vel.set(0, 0, 0); cab = -1; win.visible = false;
        ctx.ui.panel('skyview', null);
        if (put) { A0.pos.set(gate[0], DECK, gate[1]); A0.yaw = A0.camYaw = Math.atan2(D[0], -D[1]); }
      },
      update(dt) {
        win.visible = cab >= 0;
        if (cab < 0 || (left -= dt) < 0) { A0.setMode('walk'); return; }
        V.copy(A0.pos); seat(cab, uTurn.value, A0.pos); win.position.copy(A0.pos);
        A0.yaw = A0.camYaw;
        if (dt > 0) A0.vel.copy(A0.pos).sub(V).divideScalar(dt).clampLength(0, 2);
        if ((hudT -= dt) < 0) { hudT = 1; ctx.ui.panel('skyview', `<div class="rb-k">SkyView Atlanta</div><b>${Math.max(0, Math.round(A0.pos.y + 1.5 - 34.5))} m</b> up<div style="opacity:.7">${ctx.isTouch ? 'EXIT' : 'Q'}: get off</div>`); }
      },
    });
    ctx.interact.add({ id: 'dt_olympic_park:skyview', pos: new THREE.Vector3(gate[0], DECK, gate[1]), r: 3.4, label: 'Ride SkyView', when: () => A0.mode === 'walk' && !ctx.activity, use: () => A0.setMode(K) });
    ctx.interact.add({ id: 'dt_olympic_park:skyview-off', pos: A0.pos, r: 4, out: true, label: 'Get off', when: () => A0.mode === K, use: () => A0.setMode('walk') });
    ctx.on('modeChange', ({ to }) => { if (to === K) document.querySelector('.rb-strip')?.classList.remove('on'); });   // ui.js shows a car's keys for every veh: mode
    ctx.on('teleport', () => { if (A0.mode === K) { put = false; A0.setMode('walk'); } });
  }
  return { meshes: [mesh, win], update() { uTurn.value = turnNow(); } };
}
