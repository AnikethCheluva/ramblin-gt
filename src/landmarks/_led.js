// Shared LED lines for the landmarks (NCR and George|Scheller). Not a landmark: index.js lists landmarks by name.
// Thin lit tubes along polylines ([[x, y, z], [x, y, z]] segments). Each segment is a ribbon turned to the camera; far
// away it widens to stay about 1.5 px wide and is pulled a little toward the camera so the glass behind never hides it.
// By day it reads as a pale aluminium channel, at night it glows. `colorB` + `cycle`: now and then a slow fade to a
// second colour (an RGB strip's scene) and back.
export function ledLines(ctx, segs, o = {}) {
  const { THREE, look } = ctx;
  const P = [], D = [], S = [], I = [];
  const out = o.out ?? 0.05;
  // each segment may carry its outward direction [nx, nz]: the line sits just outside the edge, on top of it
  for (const [a0, b0, nrm] of segs) {
    const push = (p) => (nrm ? [p[0] + nrm[0] * out, p[1] + 0.04, p[2] + nrm[1] * out] : [p[0], p[1] + 0.04, p[2]]);
    const a = push(a0), b = push(b0);
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz);
    if (l < 0.01) continue;
    const d = [dx / l, dy / l, dz / l], base = P.length / 3;
    for (const [p, e] of [[a, -1], [b, 1]]) for (const s of [-1, 1]) { P.push(...p); D.push(...d); S.push(s, e); }
    I.push(base, base + 3, base + 2, base, base + 1, base + 3);   // front-facing for the camera-turned ribbon
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(P.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geo.setAttribute('aDir', new THREE.Float32BufferAttribute(D, 3));
  geo.setAttribute('aSE', new THREE.Float32BufferAttribute(S, 2));
  geo.setIndex(I);
  geo.computeBoundingSphere();
  geo.boundingSphere.radius += 30;
  const mat = look.litMaterial({
    uniforms: {
      uLedA: { value: look.linV(o.color || '#FFFFFF') }, uLedB: { value: look.linV(o.colorB || o.color || '#FFFFFF') },
      uLedW: { value: o.width ?? 0.07 }, uLedCycle: { value: o.cycle ? 1 : 0 }, uLedGain: { value: o.gain ?? 2.4 },
    },
    vertexPars: 'attribute vec3 aDir; attribute vec2 aSE; uniform float uLedW;',
    vertexMain: /* glsl */ `
vec3 toC = uCamPos - transformed;
float dC = length(toC);
toC /= max(dC, 1e-3);
vec3 sd = cross(aDir, toC);
float sl = length(sd);
sd = sl > 1e-4 ? sd / sl : vec3(0.0, 1.0, 0.0);
float w = max(uLedW, dC * 0.0016);
transformed += sd * aSE.x * w + aDir * aSE.y * w + toC * min(dC * 0.0008, 4.0);
objectNormal = normalize(toC + vec3(0.0, 0.6, 0.0));`,
    fragmentPars: 'uniform vec3 uLedA, uLedB; uniform float uLedCycle, uLedGain;',
    fragmentMain: /* glsl */ `
albedo = vec3(0.62, 0.64, 0.66);
float ph = fract(uTime / 300.0);
float kB = uLedCycle * smoothstep(0.80, 0.86, ph) * (1.0 - smoothstep(0.94, 1.0, ph));
vec3 c = mix(uLedA, uLedB, kB);
emissive += c * (0.06 + uNight * uLedGain);`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.matrixAutoUpdate = false;
  m.name = o.name || 'led';
  return m;
}
