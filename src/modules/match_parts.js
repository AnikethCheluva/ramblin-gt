// What the football and the basketball stage share: poses of the players, instanced meshes, the marks on the ground, the crowd's cards
// and its sound. Field frame: x along, y to its right; `field` is a group in which x = across, z = -along (football_stage.js).
import { noiseLoop, murmurLoop } from './ambience.js';

export const R = Math.PI / 180, TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const wrap = (a) => a - TAU * Math.round(a / TAU);
export const key = (t, ...k) => {   // value at t between keys: time, value, time, value, ...
  if (t <= k[0]) return k[1];
  for (let i = 2; i < k.length; i += 2) if (t < k[i]) return mix(k[i - 1], k[i + 1], ease(k[i - 2], k[i], t));
  return k[k.length - 1];
};

// ---------------------------------------------------------------- poses
// Joint angles as in player.js: thigh, upper arm and elbow + forward, knee - bent, spine - leaning forward, head + up, z + outward on the
// right side. T is the pose being made (it starts as the normal run), each function returns the height of the pelvis.
export const PEL = 0, SPI = 3, HED = 6, AL = 9, EL = 12, AR = 15, ER = 18, TL = 21, SL = 24, FL = 27, TR = 30, SR = 33, FR = 36;
export const T = new Float32Array(39);
export function leg(left, hip, knee) {   // hip: against the ground, whatever the pelvis does. The sole stays flat. Returns how high it holds the pelvis
  const a = left ? TL : TR;
  T[a] = hip - T[PEL]; T[a + 1] = T[a + 2] = 0; T[a + 3] = knee; T[a + 6] = -hip - knee;
  return 0.42 * Math.cos(hip) + 0.42 * Math.cos(hip + knee) + 0.09;
}
export const legs = (h1, k1, h2, k2) => Math.max(leg(true, h1 * R, k1 * R), leg(false, h2 * R, k2 * R));
export function arm(left, fwd, out, elbow, twist = 0) { const a = left ? AL : AR; T[a] = fwd * R; T[a + 1] = twist * R; T[a + 2] = (left ? -out : out) * R; T[a + 3] = elbow * R; }
export const body = (pelvis, spine, turn = 0, head = -0.6 * (pelvis + spine)) => { T[PEL] = pelvis * R; T[SPI] = spine * R; T[SPI + 1] = turn * R; T[HED] = head * R; T[HED + 1] = -0.7 * turn * R; };
/** Poses by name, blended by weight. IN, OUT: how fast each comes and goes (a second), else 12 and 6. An actor a has { c: the figure, hip, w: {}, t: {}, also, catch }. */
export function poser(POSE, IN, OUT) {
  const NAMES = Object.keys(POSE);
  function pose(a) {
    const r = a.c.rot, c = a.c;
    if (a.hip) { r[PEL + 1] -= a.hip; r[SPI + 1] += a.hip; }   // the legs go where he runs, the chest faces the ball
    for (const n of NAMES) {
      const w = a.w[n];
      if (w < 0.004) continue;
      T.set(r);
      const y = POSE[n](a, a.t[n], a.catch);
      for (let j = 0; j < 39; j++) r[j] += (T[j] - r[j]) * w;
      if (y != null) c.pelvisY = mix(c.pelvisY, y, w);
    }
  }
  function blend(a, name, dt) {   // `name`: what he does now
    for (const n of NAMES) {
      const on = n === name || (n === a.also);
      a.w[n] = on ? Math.min(1, a.w[n] + dt * (IN[n] || 12)) : Math.max(0, a.w[n] - dt * (OUT[n] || 6));
      if (!on) a.t[n] += dt;
    }
  }
  return { NAMES, pose, blend };
}

// The figures 0 to 9 as block figures with cut corners: red the figure, green its outline.
export function digitTexture(THREE, aniso) {
  const W = 64, H = 96, cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.width = W * 10; cv.height = H;
  g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, H);
  const D = ['2 0 4 0 6 2 6 8 4 10 2 10 0 8 0 2 2 0 4 0', '1.4 1.6 3.2 0 3.2 10,1.2 10 5.2 10', '0 2.6 0 2 2 0 4 0 6 2 6 3.6 0 9 0 10 6 10', '0 2 2 0 4 0 6 2 6 3.6 4.6 4.8 2.4 4.8,4.6 4.8 6 6 6 8 4 10 2 10 0 8', '4.4 10 4.4 0 0 6.8 6.4 6.8',
    '5.8 0 0.2 0 0.2 4.4 4 4.4 6 6 6 8 4 10 2 10 0 8.4', '6 2 4 0 2 0 0 2 0 8 2 10 4 10 6 8 6 6.4 4.4 4.6 0 4.6', '0 0 6 0 6 1.4 2.4 10', '2 0 4 0 6 1.8 6 3 4.4 4.7 1.6 4.7 0 3 0 1.8 2 0 4 0,1.6 4.7 0 6.4 0 8.2 2 10 4 10 6 8.2 6 6.4 4.4 4.7', '0 8 2 10 4 10 6 8 6 2 4 0 2 0 0 2 0 3.6 1.6 5.4 6 5.4'];
  g.globalCompositeOperation = 'lighter'; g.lineJoin = 'bevel'; g.lineCap = 'butt';
  for (const [w, c] of [[21, '#00ff00'], [13, '#ff0000']]) D.forEach((d, n) => {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath();
    for (const line of d.split(',')) { const v = line.split(' ').map(Number); for (let i = 0; i < v.length; i += 2) g[i ? 'lineTo' : 'moveTo'](n * W + 14 + v[i] * 6, 14 + v[i + 1] * 6.8); }
    g.stroke();
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = aniso; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

/** keep(x) puts what must be disposed on a list. */
export function instancer({ THREE, castShadow }, keep) {
  const NONE = new THREE.Matrix4().makeScale(0, 0, 0);
  return (geo, mat, n, shadow) => {
    const m = new THREE.InstancedMesh(keep(geo), mat, n);
    m.frustumCulled = false; m.layers.enable(5); keep(m);   // 5: rooms
    for (let i = 0; i < n; i++) m.setMatrixAt(i, NONE);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (shadow) castShadow(m);
    return m;
  };
}

// ---------------------------------------------------------------- marks on the ground: one flat mesh, its figures drawn in the shader
export const LINE = 0, RING = 1, DASH = 2, ARROW = 3;
export function groundMarks({ THREE, look }, instanced, keep, field, MARKS = 48) {
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const markGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const markCol = new THREE.InstancedBufferAttribute(new Float32Array(MARKS * 4), 4), markPar = new THREE.InstancedBufferAttribute(new Float32Array(MARKS * 4), 4);
  markGeo.setAttribute('aC', markCol); markGeo.setAttribute('aP', markPar);
  const marks = instanced(markGeo, keep(look.unlitMaterial({
    transparent: true, depthWrite: false, polygonOffset: [-2, -6],
    vertexPars: 'attribute vec4 aC, aP; varying vec4 vC, vP; varying vec2 vQ;', vertexMain: 'vC = aC; vP = aP; vQ = position.xz;',
    fragmentPars: 'varying vec4 vC, vP; varying vec2 vQ;',
    fragmentMain: `   // vP: figure, its share 0..1, width and length in metres
      vec2 m = vQ * vP.zw, f = max(fwidth(m), vec2(0.002)), h = vP.zw * 0.5;
      float a = clamp((h.x - abs(m.x)) / f.x, 0.0, 1.0) * clamp((h.y - abs(m.y)) / f.y, 0.0, 1.0);
      if (vP.x > 2.5) {   // arrow along -z
        float y = m.y + h.y, head = min(0.36 * vP.w, vP.z * 1.1), w = y < head ? h.x * y / head : h.x * 0.3;
        a *= clamp((w - abs(m.x)) / f.x, 0.0, 1.0);
      } else if (vP.x > 1.5) a *= smoothstep(0.0, f.y * 1.5, abs(fract(m.y / 1.5 + vP.y) - 0.5) * 1.5 - 0.3);
      else if (vP.x > 0.5) {
        float r = length(m), t = fract(atan(m.x, -m.y) / 6.2832 + 1.0), w = 0.1 + 0.02 * h.x + max(vP.y - 1.0, 0.0), e = fwidth(r);   // a share over 1: that much thicker, in metres
        a = clamp((h.x - r) / e, 0.0, 1.0) * clamp((r - h.x + w) / e, 0.0, 1.0) * (t < vP.y ? 1.0 : 0.22);
      }
      albedo = vC.rgb; alpha = a * vC.a;`,
  })), MARKS);
  marks.renderOrder = 2; field.add(marks);
  const HEX = Object.fromEntries(Object.entries({ blue: '#2E7BFF', gold: '#FFC81E', white: '#FFFFFF', ball: '#FFE9A8' }).map(([k, h]) => [k, look.linV(h)]));
  let nm = 0;
  function mark(kind, x, y, w, l, turn, c, alpha, share = 1, up = 0) {   // at field x, y; `turn`: heading of its length; up: where the ground is not at 0
    if (nm >= MARKS) return;
    marks.setMatrixAt(nm, _m.compose(_v.set(y, up + 0.03 + 0.0006 * nm, -x), _q.setFromAxisAngle(UP, -turn), _s.set(w, 1, l)));
    markCol.setXYZW(nm, c.x, c.y, c.z, alpha); markPar.setXYZW(nm++, kind, share, w, l);
  }
  return { HEX, mark, clear() { nm = 0; }, flush() { marks.count = nm; marks.instanceMatrix.needsUpdate = markCol.needsUpdate = markPar.needsUpdate = true; } };
}

// ---------------------------------------------------------------- the crowd: cards of five people on the rows of the stands
export const CARD = 2.75;   // metres of a row
/** spots: x, y, z, the way it looks (4 numbers each), in the world. colors: three of the home side, three of the visitors. away(x, z): the visitors' people.
 *  uCrowd: home up, visitors up, time of the wave, 0. */
export function crowdCards({ THREE, look }, keep, { spots, most, colors, away, uCrowd }) {
  const all = spots.length / 4, n = Math.min(all, most);
  if (!n) return null;
  const geo = keep(new THREE.InstancedBufferGeometry()), plane = new THREE.PlaneGeometry(2.7, 1.3).translate(0, 0.62, 0), at = new Float32Array(n * 4), seed = new Float32Array(n * 2);
  geo.index = plane.index; geo.setAttribute('position', plane.attributes.position); geo.setAttribute('normal', plane.attributes.normal); geo.setAttribute('uv', plane.attributes.uv);
  for (let i = 0; i < n; i++) {
    const j = Math.floor((i * all) / n) * 4;
    at.set(spots.slice(j, j + 4), i * 4);
    seed[i * 2] = (i * 37) % 251; seed[i * 2 + 1] = away(spots[j], spots[j + 2]) ? 1 : 0;
  }
  geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 2));
  geo.instanceCount = n;
  const shirts = colors.map((c) => look.linV(c));
  const mesh = new THREE.Mesh(geo, keep(look.litMaterial({
    uniforms: { uCrowd, uShirt: { value: shirts } },
    vertexPars: 'attribute vec4 aAt; attribute vec2 aSeed; uniform vec4 uCrowd; varying vec2 vU; flat varying vec3 vS;',
    vertexMain: `vU = vec2(uv.x * 5.0, position.y);
      float up = mix(uCrowd.x, uCrowd.y, aSeed.y) * smoothstep(-0.5, 0.4, sin(aAt.x * 0.09 + aAt.z * 0.07 - uCrowd.z * 3.0) + 0.6);
      vS = vec3(aSeed, up);
      transformed.y *= 1.0 + 0.32 * up + 0.015 * sin(uTime * 3.0 + aSeed.x);
      float c = cos(aAt.w), s = sin(aAt.w);
      transformed = vec3(transformed.x * c, transformed.y, transformed.x * -s) + aAt.xyz;
      objectNormal = normalize(vec3(s, 0.5, c));`,
    fragmentPars: 'uniform vec3 uShirt[6]; varying vec2 vU; flat varying vec3 vS;',
    fragmentMain: `
      float who = floor(vU.x), x = (fract(vU.x) - 0.5) * 0.54, y = vU.y, r1 = hash2(vec2(vS.x + who * 13.0, who)), r2 = hash2(vec2(who * 7.0 + 3.0, vS.x)), r3 = hash2b(vec2(vS.x, who));
      x += (r2 - 0.5) * 0.06; y -= (r1 - 0.5) * 0.09;
      float head = 1.0 - smoothstep(0.1, 0.125, length(vec2(x, (y - 1.02) * 0.85)));
      float trunk = step(abs(x), 0.2 - 0.07 * smoothstep(0.72, 0.9, y)) * step(y, 0.9), arms = step(0.55, vS.z) * step(r1, 0.85) * step(abs(abs(x) - 0.19 - 0.04 * (y - 0.8)), 0.035) * step(0.7, y) * step(y, 1.2);
      if (r3 > 0.94 || max(max(head, trunk), arms) < 0.5) discard;
      int t = vS.y > 0.5 ? 3 : 0;
      vec3 shirt = r1 < 0.36 ? uShirt[t] : r1 < 0.7 ? uShirt[t + 1] : r1 < 0.9 ? uShirt[t + 2] : vec3(0.12 + 0.3 * r2, 0.14, 0.2);
      vec3 skin = mix(vec3(0.75, 0.46, 0.3), vec3(0.12, 0.055, 0.03), r2);
      albedo = trunk > 0.5 ? (y < 0.3 ? vec3(0.05, 0.06, 0.09) + 0.1 * r3 : shirt * (0.8 + 0.3 * r3)) : y > 1.06 && head > 0.5 && arms < 0.5 ? (r3 < 0.35 ? uShirt[t] : vec3(0.05, 0.03, 0.02) + 0.16 * r3 * r3) : skin;
      shadeK = 0.72 + 0.28 * smoothstep(0.1, 0.8, y);
      emissive = albedo * 0.3 * uNight;`,
  })));
  mesh.frustumCulled = false; mesh.layers.enable(5);
  return mesh;
}

// ---------------------------------------------------------------- sound: all of it into one bus on the ambience level
export function crowdSound(audio) {
  const S = { bus: null, hum: null, level: 0, loops: [] };
  function soundOn() {
    const ac = audio.ac;
    if (S.bus || !ac) return;
    S.bus = ac.createGain(); S.bus.connect(audio.amb); S.hum = ac.createGain(); S.hum.gain.value = 0; S.hum.connect(S.bus);
    const loop = (d, g, ...filters) => {
      const buf = ac.createBuffer(1, d.length, 22050), src = ac.createBufferSource(), gain = ac.createGain();
      buf.copyToChannel(d, 0); src.buffer = buf; src.loop = true; gain.gain.value = g;
      let n = src; for (const [type, f, q] of filters) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; n.connect(b); n = b; }
      n.connect(gain).connect(S.hum); src.start(); S.loops.push(src);
    };
    const noise = noiseLoop();
    loop(noise, 0.5, ['bandpass', 620, 0.7]); loop(noise, 0.22, ['bandpass', 1500, 0.9]); loop(murmurLoop(), 0.9);
  }
  const noise = (dur, gain, filter, f, o) => audio.noise({ dur, gain, filter, f, dest: S.bus, ...o }), tone = (type, f, dur, gain, o) => audio.tone({ type, f, dur, gain, dest: S.bus, ...o });
  return {
    S, soundOn, noise, tone, stop() { for (const l of S.loops) l.stop(); S.bus?.disconnect(); S.hum?.disconnect(); },
    whistle(long) {   // a pea whistle: a high tone that trembles
      const ac = audio.ac, t = ac.currentTime, o = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(), d = long ? 0.7 : 0.32;
      o.type = 'triangle'; o.frequency.value = 2850; l.frequency.value = 38; lg.gain.value = 170; l.connect(lg).connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.02); g.gain.setValueAtTime(0.05, t + d - 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(S.bus); o.start(t); l.start(t); o.stop(t + d); l.stop(t + d);
    },
    cheer(k) {   // thousands of them: noise that swells, and a few voices out of it
      const d = 1.4 + 2.4 * k;
      noise(d, 0.2 * k, 'bandpass', 900, { f1: 1250, q: 0.5, attack: 0.18 }); noise(d * 0.8, 0.07 * k, 'bandpass', 2600, { q: 0.8, attack: 0.12 });
      for (let i = 0; i < 4 + 6 * k; i++) tone('sawtooth', 330 + Math.random() * 260, 0.5 + Math.random() * 0.5, 0.006 * k, { f1: 560 + Math.random() * 300, at: Math.random() * d * 0.5, attack: 0.09 });
    },
    groan(k) { noise(1.5, 0.13 * k, 'bandpass', 640, { f1: 330, q: 0.8, attack: 0.15 }); for (let i = 0; i < 4; i++) tone('sawtooth', 210 + Math.random() * 60, 0.9, 0.007 * k, { f1: 130, at: Math.random() * 0.2, attack: 0.12 }); },
  };
}
