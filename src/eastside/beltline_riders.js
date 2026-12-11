// People on bicycles on the Eastside Trail: one instanced mesh, a low-poly rider whose legs turn the pedals in the vertex
// shader. They keep right, brake behind you and turn back at the ends. Gone with the game's walkers (ctx.npcs switched off).


const N = 9, NEAR = 230;   // riders, and how far along the trail they are kept around you (metres)
const SHIRT = ['#2E86AB', '#F18F01', '#C73E1D', '#EDEBE6', '#3B7A57', '#6C4B9A', '#1F2A36', '#E8C547'];
const LEGS = /* glsl */ `
attribute vec4 aP; attribute vec4 aI;   // aP: 1 thigh 2 shin 3 shoe, share of its length, side, takes the rider's colour; aI: that colour, pedal angle
vec3 leg(vec3 p) {
  float th = aI.w + (aP.z > 0.0 ? 0.0 : 3.14159265);
  vec2 hip = vec2(-0.16, 0.95), foot = vec2(0.04, 0.33) + 0.165 * vec2(cos(th), -sin(th));   // (forward, up)
  vec2 d = foot - hip; float L = length(d), a = 0.44, b = 0.45, q = (a * a - b * b + L * L) / (2.0 * L), h = sqrt(max(a * a - q * q, 0.0));
  vec2 u = d / L, knee = hip + u * q + vec2(-u.y, u.x) * h;
  vec2 A = aP.x < 1.5 ? hip : aP.x < 2.5 ? knee : foot, B = aP.x < 1.5 ? knee : foot, e = aP.x < 2.5 ? normalize(B - A) : vec2(1.0, 0.0);
  vec2 c = aP.x < 2.5 ? mix(A, B, aP.y) : A + e * p.z;
  c += vec2(-e.y, e.x) * p.y;
  return vec3(p.x + aP.z * 0.11, c.y, c.x);
}`, MOVE = 'if (aP.x > 0.5) transformed = leg(position);';

export function riders(ctx, P) {
  const { THREE, look } = ctx, pos = [], nor = [], col = [], ap = [], idx = [];
  let C = [1, 1, 1], A = [0, 0, 0, 0];
  const ink = (hex, a = [0, 0, 0, 0]) => { const v = look.linV(hex); C = [v.x, v.y, v.z]; A = a; };
  const vx = (p, n, a = A) => { pos.push(...p); nor.push(...n); col.push(...C); ap.push(...a); return pos.length / 3 - 1; };
  // a tube of n sides from a (radius ra) to b (rb); x right, y up, z forward
  const tube = (a, b, ra, rb, n = 6, cap = true) => {
    const d = b.map((v, i) => v - a[i]), L = Math.hypot(...d), w = d.map((v) => v / L), t = Math.abs(w[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    let u = cr(w, t); const l = Math.hypot(...u); u = u.map((v) => v / l); const v = cr(w, u), o = [];
    for (let i = 0; i < n; i++) { const c = Math.cos(i / n * Math.PI * 2), s = Math.sin(i / n * Math.PI * 2), m = u.map((k, j) => k * c + v[j] * s); o.push(vx(a.map((k, j) => k + m[j] * ra), m), vx(b.map((k, j) => k + m[j] * rb), m)); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, [p, q, r, s] = [o[i * 2], o[j * 2], o[j * 2 + 1], o[i * 2 + 1]]; idx.push(p, q, r, p, r, s); if (cap && i > 1) idx.push(o[1], o[i * 2 - 1], o[i * 2 + 1]); }
  };
  const ball = (c, r, sy = 1, y0 = -1) => { const S = 8, T = 5, o = []; for (let i = 0; i <= T; i++) for (let j = 0; j < S; j++) { const a = Math.max(y0 * Math.PI / 2, -Math.PI / 2 + Math.PI * i / T), b = j / S * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)]; o.push(vx([c[0] + n[0] * r, c[1] + n[1] * r * sy, c[2] + n[2] * r], n)); } for (let i = 0; i < T; i++) for (let j = 0; j < S; j++) { const k = (j + 1) % S, a = o[i * S + j], b = o[i * S + k], d = o[i * S + S + j], e = o[i * S + S + k]; idx.push(a, d, e, a, e, b); } };
  ink('#1E1F21');
  for (const z of [-0.52, 0.52]) for (let j = 0; j < 14; j++) { const f = (i) => { const a = i / 14 * Math.PI * 2; return [0, 0.34 + 0.32 * Math.sin(a), z + 0.32 * Math.cos(a)]; }; tube(f(j), f(j + 1), 0.022, 0.022, 4, false); }
  ink('#FFFFFF', [0, 0, 0, 0.6]);
  for (const [a, b] of [[[0, 0.34, -0.52], [0, 0.33, 0.02]], [[0, 0.34, -0.52], [0, 0.82, -0.14]], [[0, 0.33, 0.02], [0, 0.84, -0.15]], [[0, 0.33, 0.02], [0, 0.8, 0.36]], [[0, 0.8, -0.13], [0, 0.84, 0.35]]]) tube(a, b, 0.022, 0.022, 5, false);
  ink('#2B2D30'); tube([0, 0.34, 0.52], [0, 0.98, 0.34], 0.02, 0.02, 5); tube([-0.27, 1.0, 0.32], [0.27, 1.0, 0.32], 0.018, 0.018, 5); tube([0, 0.9, -0.28], [0, 0.91, -0.05], 0.07, 0.04, 6);
  ink('#FFFFFF', [0, 0, 0, 1]); tube([0, 0.93, -0.17], [0, 1.2, -0.03], 0.15, 0.17, 8); tube([0, 1.2, -0.03], [0, 1.42, 0.08], 0.17, 0.11, 8);
  for (const s of [1, -1]) { ink('#FFFFFF', [0, 0, 0, 1]); tube([s * 0.17, 1.36, 0.05], [s * 0.24, 1.15, 0.14], 0.055, 0.045, 6); ink('#8D5A3C'); tube([s * 0.24, 1.15, 0.14], [s * 0.23, 1.02, 0.32], 0.04, 0.035, 6); }
  ink('#8D5A3C'); tube([0, 1.4, 0.07], [0, 1.52, 0.11], 0.05, 0.05, 6, false); ball([0, 1.6, 0.13], 0.1, 1.2); ink('#F0EFEA'); ball([0, 1.63, 0.12], 0.125, 1, -0.05);
  for (const s of [1, -1]) {   // thigh, shin, shoe: cross-sections only, the shader sets them between hip and pedal
    for (const [k, hex, ra, rb] of [[1, '#26303B', 0.085, 0.06], [2, '#8D5A3C', 0.055, 0.04]]) { const o = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, n = [Math.cos(a), Math.sin(a), 0]; ink(hex); o.push(vx([n[0] * ra, n[1] * ra, 0], n, [k, 0, s, 0]), vx([n[0] * rb, n[1] * rb, 0], n, [k, 1, s, 0])); } for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, [p, q, r, t] = [o[i * 2], o[j * 2], o[j * 2 + 1], o[i * 2 + 1]]; idx.push(p, r, q, p, t, r); } }
    ink('#E9E7E2', [3, 0, s, 0]); tube([0, -0.03, -0.1], [0, -0.03, 0.15], 0.05, 0.035, 6);
  }
  const g = new THREE.InstancedBufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n), info = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
  g.setAttribute('position', f(pos, 3)); g.setAttribute('normal', f(nor, 3)); g.setAttribute('color', f(col, 3)); g.setAttribute('aP', f(ap, 4)); g.setAttribute('aI', info); g.setIndex(idx);
  const mesh = new THREE.InstancedMesh(g, look.litMaterial({ vertexColors: true, vertexPars: LEGS, vertexMain: `${MOVE} vColor = mix(vColor, aI.rgb * (aP.w < 0.9 ? 0.55 : 1.0), step(0.1, aP.w));`, fragmentMain: '' }), N);
  mesh.name = 'es_beltline:riders'; mesh.frustumCulled = false; mesh.renderOrder = 4; info.setUsage(THREE.DynamicDrawUsage); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const depth = look.depthMaterial({ vertexPars: LEGS, vertexMain: MOVE });

  const s0 = P[0].s, s1 = P[P.length - 1].s, step = P[1].s - s0, m = new THREE.Matrix4();
  const R = Array.from({ length: N }, (_, i) => { const v = look.linV(SHIRT[i % SHIRT.length]); info.setXYZ(i, v.x, v.y, v.z); return { s: NaN, d: i % 2 ? 1 : -1, v: 4 + (i * 0.37) % 2.2, now: 4, a: i, u: 1.15 }; });
  let me = null, off = 0, wait = 0;
  return { mesh, depth, update(dt) {
    const you = ctx.avatar.pos;
    if ((wait -= dt) < 0) {   // where you are beside the trail
      wait = 0.3; let best = 90 * 90; me = null;
      for (const p of P) { const d = (p.x - you.x) ** 2 + (p.z - you.z) ** 2; if (d < best) { best = d; me = p; } }
      const on = ctx.npcs?.enabled !== false && ctx.npcs?.max !== 0, h = ctx.clock.hour % 24, day = h < 5.5 || h > 22.5 ? 0.15 : h < 7 || h > 19.5 ? 0.5 : 1;
      mesh.count = me && on ? Math.round(N * day * (ctx.quality?.detail >= 0.6 ? 1 : 0.6)) : 0; mesh.visible = mesh.count > 0;
      off = me ? -(you.x - me.x) * me.tz + (you.z - me.z) * me.tx : 99;
    }
    if (!mesh.visible) { for (const r of R) r.s = NaN; return; }
    for (let i = 0; i < mesh.count; i++) {
      const r = R[i];
      if (!(Math.abs(r.s - me.s) < NEAR + 40)) { const first = Number.isNaN(r.s), far = first ? (i / N * 2 - 1) * NEAR : (i % 2 ? 1 : -1) * NEAR; r.s = Math.max(s0 + 1, Math.min(s1 - 1, me.s + far)); if (!first) r.d = far > 0 ? -1 : 1; }
      if (r.s < s0 + 2) r.d = 1; else if (r.s > s1 - 3) r.d = -1;
      const gap = (me.s - r.s) * r.d, lane = r.u * r.d, block = gap > -0.5 && gap < 9 && Math.abs(off) < 3 && Math.abs(you.y - me.y) < 3;
      const want = block ? lane + (off > lane ? -1.1 : 1.1) : lane; r.x ??= lane; r.x += (Math.max(-1.9, Math.min(1.9, want)) - r.x) * Math.min(1, dt * 1.8);
      let stop = block && Math.abs(off - r.x) < 0.85 ? Math.max(0, (gap - 1.6) / 5) : 1;
      for (let j = 0; j < mesh.count; j++) { const o = R[j], g = (o.s - r.s) * r.d; if (j !== i && o.d === r.d && (g > 0 || (g === 0 && j < i)) && g < 5 && Math.abs((o.x ?? 9) - r.x) < 0.8) stop = Math.min(stop, Math.max(0, (g - 2.1) / 2.5)); }   // not into the one in front
      r.now += (r.v * stop - r.now) * Math.min(1, dt * 3); r.s += r.d * r.now * dt; r.a += r.now * dt * 1.9;
      const q = Math.max(0, Math.min(P.length - 1.001, (r.s - s0) / step)), j = q | 0, t = q - j, A = P[j], B = P[j + 1], tx = (A.tx + (B.tx - A.tx) * t) * r.d, tz = (A.tz + (B.tz - A.tz) * t) * r.d, dy = (B.y - A.y) / step * r.d;
      const x = A.x + (B.x - A.x) * t - A.tz * r.x, z = A.z + (B.z - A.z) * t + A.tx * r.x, y = A.y + (B.y - A.y) * t;
      m.set(tz, 0, tx, x, 0, 1, dy, y, -tx, 0, tz, z, 0, 0, 0, 1); mesh.setMatrixAt(i, m); info.setW(i, r.a % 6.2831853);
    }
    mesh.instanceMatrix.needsUpdate = true; info.needsUpdate = true;
  } };
}
