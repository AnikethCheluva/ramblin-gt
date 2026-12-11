// The Fountain of Rings: 256 jets on five plain granite circles (measured on the 2022 aerial), shows of about a
// minute at 12:00, 14:30, 18:30 and 21:00 or on demand. One instanced mesh of camera-facing strips; all motion is in
// its vertex shader, from the jet's ring and angle and the second of the show.
const RINGS = [[402.8, 1671.9], [411.6, 1671.9], [420.5, 1672.0], [407.2, 1675.3], [415.9, 1675.4]];
export const centres = (THREE) => RINGS.map(([x, z]) => new THREE.Vector2(x, z));
export const FLOOR = 28.03, TIMES = [12, 14.5, 18.5, 21], LENGTH = 66;
const CENTRE = [411.6, 1673.6], SEGS = 6, BEAT = 0.75;

// Which show time lies between two hours of the game clock (a jump of the clock starts none).
export const due = (from, to) => { const d = (to - from + 24) % 24; return d > 0 && d < 0.4 && TIMES.some((t) => (t - from + 24) % 24 <= d && t !== from); };

export function fountain(ctx) {
  const { THREE, look } = ctx, N = 256;
  const g = new THREE.InstancedBufferGeometry(), P = [], I = [];
  for (let i = 0; i <= SEGS; i++) P.push(-1, i / SEGS, 0, 1, i / SEGS, 0);
  for (let i = 0; i < SEGS; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setIndex(I);
  const J = new Float32Array(N * 4);   // x, z, ring, angle
  for (let i = 0; i < N; i++) {
    const r = i % 5, n = r ? 51 : 52, a = (Math.floor(i / 5) / n) * Math.PI * 2;
    J.set([RINGS[r][0] + 3.42 * Math.cos(a), RINGS[r][1] + 3.42 * Math.sin(a), r, a], i * 4);
  }
  g.setAttribute('aJet', new THREE.InstancedBufferAttribute(J, 4));
  g.instanceCount = N;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(CENTRE[0], FLOOR + 5, CENTRE[1]), 18);
  const uShow = { value: -1 }, uNow = { value: 0 };
  const mat = look.litMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uShow, uNow },
    vertexPars: /* glsl */ `
attribute vec4 aJet;
uniform float uShow, uNow;
varying vec4 vJ;   // across, height share, height in metres, seed
varying vec3 vC;
float beat(float t) { float f = fract(t); return 4.0 * f * (1.0 - f); }   // thrown up and falling back
float height(float x, float r, float a, float t) {
  if (t < 0.0) return 1.0 + 0.9 * beat(uNow * 0.22 + r * 0.2) * step(0.2, fract(uNow * 0.031 + r * 0.37));   // between the shows
  float w;
  if (t < 9.0) w = 3.2 * smoothstep(r * 1.4, r * 1.4 + 1.2, t);                                  // ring after ring
  else if (t < 21.0) w = 1.0 + 3.6 * pow(max(0.0, sin(a * 2.0 - t * 2.6 + r)), 2.0);             // two crests run round each ring
  else if (t < 32.0) w = 5.2 * beat(t / 1.5 + (r > 2.5 ? 0.5 : 0.0));                            // upper and lower rings answer
  else if (t < 43.0) w = 0.8 + 4.2 * pow(0.5 + 0.5 * sin(x * 0.42 - t * 2.4), 4.0);              // a wave from west to east
  else if (t < 54.0) w = 1.2 + 5.6 * pow(max(0.0, cos(a * 3.0 + t * (r > 2.5 ? -2.2 : 2.2))), 6.0);
  else w = 10.7 * smoothstep(54.0, 56.0, t) * (0.88 + 0.12 * sin(a * 8.0 + t * 9.0));            // all together, 35 ft
  return max(w, 0.02) * (1.0 - smoothstep(63.5, 65.5, t));
}`,
    vertexMain: /* glsl */ `
float t = position.y, sd = fract(aJet.w * 7.31 + aJet.z * 0.37);
float h = height(aJet.x, aJet.z, aJet.w, uShow) * (0.84 + 0.2 * fract(sd * 5.7)) * (0.93 + 0.14 * vnoise(vec2(uNow * 3.0 + sd * 90.0, aJet.z * 9.0)));
vec3 foot = vec3(aJet.x, ${FLOOR.toFixed(2)}, aJet.y);
vec2 side = normalize(vec2(foot.z - uCamPos.z, uCamPos.x - foot.x) + 1e-4);
float w = (0.7 + 0.7 * fract(sd * 11.3)) * (0.05 + 0.035 * h * t) + (0.08 + 0.05 * min(h, 4.0)) * smoothstep(0.4, 0.9, t) + 0.22 * smoothstep(0.2, 0.0, t) * min(h * 0.5, 1.0);   // a column, each of its own thickness, a head of drops, the splash
transformed = foot + vec3(side.x * position.x * w, h * t, side.y * position.x * w);
objectNormal = vec3(0.0, 1.0, 0.0);
vJ = vec4(position.x, t, h, sd);
float q = uShow < 0.0 ? 0.0 : floor(uShow / 5.5) + aJet.z;
vC = uShow < 0.0 ? vec3(0.75, 0.85, 1.0) : 0.55 + 0.45 * cos(6.2832 * (q * 0.21 + vec3(0.0, 0.33, 0.67)));`,
    fragmentPars: 'varying vec4 vJ; varying vec3 vC;',
    fragmentMain: /* glsl */ `
float run = vJ.y * vJ.z;
float d = vnoise(vec2(vJ.x * 1.6 + vJ.w * 40.0, run * 4.0 - uTime * 13.0)) * 0.5 + vnoise(vec2(vJ.x * 4.0 - vJ.w * 60.0, run * 11.0 - uTime * 17.0)) * 0.5;
float edge = min(1.0, 2.2 * (1.0 - vJ.x * vJ.x)), loose = smoothstep(0.1, 0.9, vJ.y);   // solid at the nozzle, drops at the top
alpha = edge * smoothstep(-0.02, 0.22, vJ.y) * mix(0.97, smoothstep(0.34, 0.54, d), loose) * (1.0 - smoothstep(0.82, 1.0, vJ.y + 0.3 * (d - 0.5)));
albedo = vec3(0.94, 0.97, 1.0) * (0.84 + 0.3 * d);   // white with air
emissive = vec3(0.16, 0.17, 0.18) * (1.0 - uNight) + vC * uNight * (1.5 - 1.1 * vJ.y);
if (alpha < 0.02) discard;`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'dt_olympic_park:jets'; mesh.matrixAutoUpdate = false; mesh.renderOrder = 5;

  // The tune of a show is our own: one chord a bar, its notes climbing.
  const CHORDS = [[261.6, 329.6, 392, 523.3], [220, 261.6, 329.6, 440], [174.6, 220, 261.6, 349.2], [196, 246.9, 293.7, 392]];
  let note = -1, hiss = 0;
  function sound(dt, near) {
    const au = ctx.audio;
    if (!au?.ac || near <= 0) return;
    hiss -= dt;
    if (hiss < 0) { hiss = 1.1; au.noise({ dur: 2.4, gain: (uShow.value < 0 ? 0.012 : 0.035) * near, filter: 'bandpass', f: 2400, q: 0.4, attack: 0.9, dest: au.amb }); }
    const b = Math.floor(uShow.value / (BEAT / 2));
    if (uShow.value < 0 || b === note || uShow.value > 62) return;
    note = b;
    const ch = CHORDS[Math.floor(b / 8) % 4], up = uShow.value > 54 ? 2 : 1;
    au.tone({ type: 'triangle', f: ch[b % 4] * up * (b % 8 > 3 ? 2 : 1), dur: 0.5, gain: 0.05 * near, attack: 0.01, dest: au.amb });
    if (b % 8 === 0) for (const f of ch) au.tone({ type: 'sine', f: f / 2, dur: BEAT * 4.2, gain: 0.035 * near, attack: 0.15, dest: au.amb });
  }
  return {
    mesh, uShow,
    start() { uShow.value = 0; note = -1; },
    update(dt, dist) {
      uNow.value = (uNow.value + dt) % 3600;
      if (uShow.value >= 0 && (uShow.value += dt) > LENGTH) uShow.value = -1;
      sound(dt, 1 - dist / 90);
    },
  };
}
