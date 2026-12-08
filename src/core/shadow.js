// One orthographic sun shadow map laid over where the camera looks, snapped to texels so it never shimmers.
// Casters are registered with ctx.castShadow(obj[, depthMaterial]); they render on layer 1 into a depth texture
// that every litMaterial reads through sunShadow().
import * as THREE from 'three';
import { U, depthMaterial } from './look.js';

export const SHADOW_LAYER = 1;

export function createShadow(renderer, scene) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 3001);
  cam.layers.set(SHADOW_LAYER);
  // One default depth material per mesh kind (plain, instanced, instanced with instanceColor): three.js keeps one
  // program state per material, so a material shared across kinds re-resolves its program whenever the kind
  // alternates in the draw order. Same shader, so the same GL program.
  const DEPTH = [depthMaterial({}), depthMaterial({}), depthMaterial({})];
  // Casters as a flat list of { o, d (depth material asked for, or null), prev } (indexed loops, no Set iterator
  // garbage per frame) with an index for O(1) removal.
  const casters = [], index = new Map();
  let rt = null, size = 0, half = 100, every = 1, frame = 0, enabled = true;
  const right = new THREE.Vector3(), up = new THREE.Vector3(), back = new THREE.Vector3(), c = new THREE.Vector3();
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

  function configure(q) {
    enabled = q.shadowSize > 0;
    every = q.shadowEvery || 1;
    half = q.shadowHalf;
    if (rt && size === q.shadowSize) return;
    if (rt) { rt.depthTexture.dispose(); rt.dispose(); rt = null; }
    size = q.shadowSize;
    if (!enabled) { U.uShadowParams.value.z = 0; return; }
    rt = new THREE.WebGLRenderTarget(size, size, {
      format: THREE.RedFormat, type: THREE.UnsignedByteType, depthBuffer: true, stencilBuffer: false,
      minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false,
    });
    rt.depthTexture = new THREE.DepthTexture(size, size);
    U.uShadowMap.value = rt.depthTexture;
  }

  function add(obj, depthMat) {
    obj.traverse((o) => {
      if (!o.isMesh) return;
      o.layers.enable(SHADOW_LAYER);
      const e = casters[index.get(o)];
      if (e) { if (depthMat) e.d = depthMat; return; }
      index.set(o, casters.length);
      casters.push({ o, d: depthMat || null, prev: null });
    });
  }
  function remove(obj) {
    obj.traverse((o) => {
      o.layers.disable(SHADOW_LAYER);
      const i = index.get(o);
      if (i === undefined) return;
      const last = casters.pop();
      if (i < casters.length) { casters[i] = last; index.set(last.o, i); }
      index.delete(o);
    });
  }

  function update(focus, force = false) {
    if (!enabled || !rt) return;
    frame++;
    if (!force && frame % every !== 0) return;
    const L = U.uSunDir.value;
    cam.position.copy(L).multiplyScalar(1500);
    cam.up.set(0, 1, 0);
    if (Math.abs(L.y) > 0.995) cam.up.set(0, 0, -1);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld();
    right.setFromMatrixColumn(cam.matrixWorld, 0);
    up.setFromMatrixColumn(cam.matrixWorld, 1);
    back.setFromMatrixColumn(cam.matrixWorld, 2);
    const texel = (2 * half) / size;
    c.set(0, 0, 0)
      .addScaledVector(right, Math.round(focus.dot(right) / texel) * texel)
      .addScaledVector(up, Math.round(focus.dot(up) / texel) * texel)
      .addScaledVector(back, focus.dot(back));
    cam.position.copy(c).addScaledVector(L, 1500);
    cam.lookAt(c);
    cam.left = -half; cam.right = half; cam.top = half; cam.bottom = -half;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();

    for (let i = 0; i < casters.length; i++) {
      const e = casters[i], o = e.o;   // kind read every pass: instanceColor can appear after registration
      e.prev = o.material; o.material = e.d || DEPTH[o.isInstancedMesh ? (o.instanceColor ? 2 : 1) : 0];
    }
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(rt);
    renderer.clear(true, true, false);
    renderer.render(scene, cam);
    renderer.setRenderTarget(prev);
    for (let i = 0; i < casters.length; i++) { const e = casters[i]; e.o.material = e.prev; e.prev = null; }

    U.uShadowMat.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    U.uShadowParams.value.set(1 / size, 0.1 / (cam.far - cam.near), 1, 0.06);
  }

  return { configure, add, remove, update, camera: cam, get casters() { return casters.length; } };
}
