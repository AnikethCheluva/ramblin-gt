// Painted sky dome: horizon -> mid -> zenith gradient, darker away from the sun, halo and disc, a few soft
// cumulus, stars at night. Uses the same horizonColor() as the fog so the seam vanishes.
import * as THREE from 'three';
import { U, GLSL_LOOK } from './look.js';

export function createSky() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${GLSL_LOOK}
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, -0.2, 1.0);
        vec3 hor = horizonColor(d);
        vec3 sky = h < 0.18 ? mix(hor, uSkyMid, smoothstep(0.0, 0.18, h)) : mix(uSkyMid, uSkyTop, smoothstep(0.18, 0.85, h));
        float away = 0.5 - 0.5 * dot(normalize(d.xz + 1e-4), normalize(uSunDirSky.xz + 1e-4));
        sky *= 1.0 - 0.10 * away * smoothstep(0.0, 0.5, h);
        float c = max(dot(d, uSunDirSky), 0.0);
        float day = 1.0 - 0.85 * uNight;
        sky += uSunColor * (0.25 * pow(c, 8.0) + 0.35 * pow(c, 64.0)) * day;
        sky += uSunColor * smoothstep(0.9993, 0.9996, c) * 4.0 * step(-0.015, uSunDirSky.y);

        if (d.y > 0.0) {
          // Fair-weather cumulus drifting slowly; shade side is the sky lightened, never grey.
          vec2 cp = d.xz / (d.y + 0.12) * 1.4 + vec2(uTime * 0.0035, uTime * 0.0012);
          float cl = fbm3(cp * 3.1);
          float cov = smoothstep(0.58, 0.8, cl) * smoothstep(0.02, 0.2, d.y);
          vec3 cloudShade = mix(uSkyMid, uHorizon, 0.55) * 1.18 + 0.02;
          vec3 cloudLit = cloudShade + uSunColor * 0.35 * (0.4 + 0.6 * pow(c, 3.0));
          vec3 cloud = mix(cloudShade, cloudLit, smoothstep(0.6, 0.85, fbm3(cp * 3.1 + 0.9))) * day + uSkyMid * 0.3 * uNight;
          sky = mix(sky, cloud, cov * 0.85);

          // Stars.
          if (uNight > 0.01) {
            vec2 sp = vec2(atan(d.z, d.x), asin(d.y)) * vec2(160.0, 160.0);
            vec2 cell = floor(sp);
            float s = hash2(cell);
            vec2 o = vec2(hash2b(cell), hash2(cell + 91.0));
            float r = length(fract(sp) - o * 0.6 - 0.2);
            float star = step(0.986, s) * smoothstep(0.22, 0.0, r) * (0.6 + 0.4 * hash2(cell + floor(uTime * 2.0)));
            sky += vec3(0.75, 0.82, 1.0) * star * uNight * (1.0 - cov) * smoothstep(0.05, 0.3, d.y);
          }
        }
        gl_FragColor = vec4(finalize(sky), 1.0);
      }`,
    side: THREE.BackSide,
    depthWrite: false,
    // Drawn after every opaque mesh (first in the transparent list, renderOrder -1000) so early depth test skips the
    // sky shader wherever the world already covers the pixel. NoBlending: alpha is 1, so the output is unchanged.
    // Nothing opaque may lie beyond the dome (nearest facet ~14.84 km; the ground's far ring reaches ~14.5 km from
    // anywhere on the map; camera far 15000). If camera far or ground.js D[4]=6500 changes, the radius must follow.
    transparent: true,
    blending: THREE.NoBlending,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(14900, 48, 24), mat);
  dome.frustumCulled = false;
  dome.renderOrder = -1000;
  dome.name = 'sky';
  return dome;
}
