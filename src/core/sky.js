// Painted sky dome: horizon -> mid -> zenith gradient, darker away from the sun, halo and disc, lit
// cumulus, stars and a moon at night. Uses the same horizonColor() as the fog so the seam vanishes.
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
      vec2 cloudPlane(vec3 d) { return d.xz / (d.y + 0.25) * 1.5 + vec2(uTime * 0.0035, uTime * 0.0012); }
      // value noise with eased cells: no creases along the lattice when a cell covers hundreds of pixels
      float eased(vec2 p) { vec2 f = fract(p); return vnoise(floor(p) + f * f * (3.0 - 2.0 * f)); }
      float cloudMass(vec2 p) {   // three octaves, each turned so no edge follows the lattice
        vec2 q = mat2(0.8, 0.6, -0.6, 0.8) * p;
        return 0.6 * eased(q * 1.5 + 7.7) + 0.27 * eased(p * 3.3 + 17.3) + 0.13 * eased(q.yx * 6.7 + 41.7);
      }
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
          // The moon stands where its light comes from (MOON in look.js). Drawn 1.6 degrees wide (really 0.5) so it reads.
          float night = smoothstep(0.2, 0.9, uNight), disc = 0.0;
          if (night > 0.0) {
            vec3 m = d - normalize(vec3(0.35, 0.72, 0.6));
            float r = length(m);
            disc = smoothstep(0.0146, 0.0132, r) * night;
            float halo = max(1.0 - r / 0.105, 0.0);
            sky += vec3(0.30, 0.36, 0.50) * 0.35 * halo * halo * halo * night;
            sky = mix(sky, vec3(0.88, 0.86, 0.76) * (0.72 + 0.28 * smoothstep(0.35, 0.6, vnoise(m.xy * 160.0 + 40.0))), disc);
          }

          // Fair-weather cumulus drifting slowly. Light comes from comparing the density a little nearer the sun (or moon)
          // and higher up: where it is thinner, the cloud turns its lit side to us.
          vec2 cp = cloudPlane(d);
          float body = cloudMass(cp), cov = 0.0;
          if (body > 0.505) {   // below that the fine octaves cannot reach the cloud edge
            float cl = body + (vnoise(cp * 9.0) - 0.5) * 0.10 + (vnoise(cp * 19.0 + 5.0) - 0.5) * 0.05;
            cov = smoothstep(0.58, 0.67, cl) * smoothstep(0.03, 0.22, d.y);
            float lit = body - cloudMass(cloudPlane(normalize(d + uSunDir * 0.07 + vec3(0.0, 0.05, 0.0))));
            vec3 cloud = mix(uShadeMul * 1.1, uSunTint * 0.86 + uSunColor * 0.3 * pow(c, 8.0) * day, smoothstep(-0.03, 0.12, lit + (cl - body) * 0.5));
            // The sun shines through: the cloud glows around it and thins over the disc.
            cloud += uSunColor * 0.5 * pow(c, 64.0) * day;
            cov *= 1.0 - 0.4 * pow(c, 200.0) * day;
            sky = mix(sky, cloud, cov * mix(0.92, 0.22, uNight));
          }

          // Stars.
          if (uNight > 0.01) {
            vec2 sp = vec2(atan(d.z, d.x), asin(d.y)) * vec2(160.0, 160.0);
            vec2 cell = floor(sp);
            float s = hash2(cell);
            vec2 o = vec2(hash2b(cell), hash2(cell + 91.0));
            float r = length(fract(sp) - o * 0.6 - 0.2);
            float star = step(0.986, s) * smoothstep(0.22, 0.0, r) * (0.8 + 0.2 * sin(uTime * 1.5 + o.x * 6.3));
            sky += vec3(0.75, 0.82, 1.0) * star * uNight * (1.0 - cov) * (1.0 - disc) * smoothstep(0.05, 0.3, d.y);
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
