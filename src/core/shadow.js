// One orthographic sun shadow map laid over where the camera looks. Its texels lie still on the ground, so shadow edges
// do not boil: the map moves by whole texels, and while the sun travels its axes stay as they are and the map is sheared
// along the light instead (until that is too much and it is laid afresh, every half minute or so).
// Casters are registered with ctx.castShadow(obj[, depthMaterial]); they render on layer 1 into a depth texture
// that every litMaterial reads through sunShadow().
import * as THREE from 'three';
import { U, depthMaterial, shadowTexture } from './look.js';
import { createView } from './view.js';

export const SHADOW_LAYER = 1;
function free() { this.array = null; }   // (out here: made inside bake it would keep all of bake's work arrays)

export function createShadow(renderer, scene, heightAt, short = false) {   // short: a shadow map of half the memory
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 3001);
  cam.layers.set(SHADOW_LAYER);
  cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false;   // update() writes its matrices
  // One default depth material per mesh kind (plain, instanced, instanced with instanceColor): three.js keeps one
  // program state per material, so a material shared across kinds re-resolves its program whenever the kind
  // alternates in the draw order. Same shader, so the same GL program.
  const DEPTH = [depthMaterial({}), depthMaterial({}), depthMaterial({})];
  // Casters as a flat list of { o, d (depth material asked for, or null), prev } (indexed loops, no Set iterator
  // garbage per frame) with an index for O(1) removal.
  const casters = [], index = new Map();
  let calls = 0, tris = 0;   // of the last shadow pass
  let rt = null, size = 0, half = 100, every = 1, frame = 0, enabled = true;
  // Only what the camera sees, or whose shadow it sees, is cast. Where the map is kept for a few frames the view gets some
  // slack (3 m, 8 degrees), and a faster turn draws the map at once.
  const exact = createView(), loose = createView(3, 0.14), ball = new THREE.Sphere();
  // The map's axes, square to the light when it was laid, and the height of the ground there. Then those axes slanted so
  // that they still take in the light end on: a point p lies at (right.p + atR, up.p + atU) from the middle of the map.
  const right0 = new THREE.Vector3(), up0 = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
  const L = new THREE.Vector3();   // the light this map was drawn with
  let laid = false, level = 0, atR = 0, atU = 0;
  const reversed = renderer.capabilities.reversedDepthBuffer;   // depth falls from 1 to 0 with the distance (main.js)
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, reversed ? 1 : 0.5, reversed ? 0 : 0.5, 0, 0, 0, 1);

  function configure(q) {
    enabled = q.shadowSize > 0;
    every = q.shadowEvery || 1;
    half = q.shadowHalf;
    if (rt && size === q.shadowSize) return;
    if (rt) { rt.depthTexture.dispose(); rt.dispose(); rt = null; }
    size = q.shadowSize;
    if (!enabled) { U.uShadowParams.value.z = calls = tris = 0; return; }
    rt = new THREE.WebGLRenderTarget(size, size, {
      format: THREE.RedFormat, type: THREE.UnsignedByteType, depthBuffer: true, stencilBuffer: false,
      minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false,
    });
    rt.depthTexture = shadowTexture(size, reversed, short);
    U.uShadowMap.value = rt.depthTexture;
    // Depth alone: without its colour picture the pass writes 16 MB less per frame at High.
    const before = renderer.getRenderTarget(), gl = renderer.getContext();
    renderer.setRenderTarget(rt);
    const colour = renderer.properties.get(rt.texture).__webglTexture, attach = (t) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    attach(null);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) gl.deleteTexture(colour); else attach(colour);
    renderer.setRenderTarget(before);
    frame = -1;   // draw it on the very next update: an unfilled map is not a depth texture yet, and a sampler2DShadow draw fails on it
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
  function drop(o) {
    const i = index.get(o);
    o.layers.disable(SHADOW_LAYER);
    if (i === undefined) return;
    const last = casters.pop();
    if (i < casters.length) { casters[i] = last; index.set(last.o, i); }
    index.delete(o);
  }
  const remove = (obj) => obj.traverse(drop);

  // Once, at the end of boot: what stands still under `roots` is cast by one shadow-only mesh per square (CELL across,
  // or 2 or 4 CELLs where that holds fewer than BUSY triangles), however many landmarks and blocks of city have a part
  // in it. Each would be a call of its own, and the wide ones (a city chunk, the connector, the signals) would be drawn
  // whole wherever the player is. These meshes hold positions alone, welded, in 16-bit steps (about 1 cm). Meshes under
  // 20 m radius keep casting for themselves: some of them move (the T). So do those with a depth material of their own,
  // but the wide and heavy ones are cut into squares too, sharing their vertex buffers. Run it before the first frame:
  // some modules free their arrays after the upload.
  const CELL = 190, BUSY = 11000;
  // set: { on }, whether what is baked here is cast now (downtown has two pictures of itself, src/regions/downtown.js).
  function bake(roots, set) { for (const _ of baking(roots, set)); }
  let shelf = null;   // core/shelf.js, on phones
  const put = (o) => {   // a square on the graphics card again, drawn beside the map
    if (!rt) return;   // (shadows off: then with the first map)
    const was = renderer.getRenderTarget(), { visible } = o;
    rt.scissor.set(-2, -2, 1, 1); rt.scissorTest = o.visible = true;
    renderer.setRenderTarget(rt); renderer.render(o, cam); renderer.setRenderTarget(was);
    rt.scissorTest = false; rt.scissor.set(0, 0, size, size); o.visible = visible;
  };
  function* baking(roots, set = { on: true }) {   // yields between its pieces, for a region that loads while you play
    const bins = new Map();
    const part = (g, box, d) => {   // a mesh for the shadow pass alone, drawn when its box reaches the map
      const m = new THREE.Mesh(g, DEPTH[0]);
      m.name = 'shadow part'; m.matrixAutoUpdate = false; m.frustumCulled = false; m.layers.set(SHADOW_LAYER);
      index.set(m, casters.length);
      casters.push({ o: m, d, prev: null, set, mid: box.getCenter(new THREE.Vector3()), ext: box.getSize(new THREE.Vector3()).multiplyScalar(0.5) });
      return m;
    };
    const boxOf = (runs) => {
      let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
      for (const [w, ids] of runs) for (let j = 0; j < ids.length; j++) {
        const i = ids[j] * 3, x = w[i], y = w[i + 1], z = w[i + 2];
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
      }
      return new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
    };
    const all = [];
    for (const root of roots) root.traverse((o) => all.push(o));
    for (const o of all) {
      const e = casters[index.get(o)], g = o.geometry;
      if (!e || e.mid || o.isInstancedMesh || g.drawRange.count !== Infinity || !(g.attributes.position.array instanceof Float32Array)) continue;
      if (!g.boundingSphere) g.computeBoundingSphere();
      if (g.boundingSphere.radius < (e.d ? CELL * 2 : 20)) continue;
      yield;
      const pos = g.attributes.position, step = e.d ? CELL * 2 : CELL, idx = g.index?.array, n = idx ? idx.length : pos.count, w = new Float32Array(pos.count * 3), cells = new Map();
      w.set(pos.array);
      new THREE.BufferAttribute(w, 3).applyMatrix4(o.matrixWorld);
      for (let i = 0, last = NaN, c; i < n; i += 3) {
        const a = idx ? idx[i] : i, k = Math.floor(w[a * 3] / step) * 4096 + Math.floor(w[a * 3 + 2] / step) + 2048;
        if (k !== last) { last = k; c = cells.get(k) || cells.set(k, []).get(k); }
        c.push(a, idx ? idx[i + 1] : i + 1, idx ? idx[i + 2] : i + 2);
      }
      if (!e.d) {
        drop(o);
        for (const [k, ids] of cells) (bins.get(k) || bins.set(k, []).get(k)).push([w, ids]);
      } else if (n > 18000) {   // a small one is one call, whole
        drop(o);
        for (const ids of cells.values()) {
          const c = new THREE.BufferGeometry();
          for (const name in g.attributes) c.setAttribute(name, g.attributes[name]);
          const ix = new THREE.BufferAttribute(pos.count < 65536 ? new Uint16Array(ids) : new Uint32Array(ids), 1);
          ix.isIndex = true;   // (phones: the part leaves the graphics card with its mesh, whose buffers it shares: same pack, core/shelf.js)
          c.setIndex(ix.onUpload(shelf?.keep || free));
          c.boundingSphere = g.boundingSphere;   // only for the draw order
          const m = part(c, boxOf([[w, ids]]), e.d);
          o.add(m); m.matrixWorld.copy(o.matrixWorld);
        }
      }
    }
    const size = (runs) => runs.reduce((a, r) => a + r[1].length, 0), squares = [];
    for (let level = 0; level < 2; level++) {
      const wide = new Map();
      for (const [k, runs] of bins) {
        const x = Math.floor(k / 4096), j = (x >> 1) * 4096 + ((k - x * 4096) >> 1);
        (wide.get(j) || wide.set(j, []).get(j)).push(runs);
      }
      bins.clear();
      for (const [j, four] of wide) { const all = four.flat(); if (size(all) < BUSY * 3) bins.set(j, all); else squares.push(...four); }
    }
    squares.push(...bins.values());
    for (const runs of squares) {
      yield;
      const box = boxOf(runs), { min } = box, span = box.getSize(new THREE.Vector3()), n = size(runs);
      const mask = 2 ** Math.ceil(Math.log2(n * 2)) - 1, slots = new Int32Array(mask + 1).fill(-1), P = new Uint16Array(n * 4), I = new Uint32Array(n);
      let count = 0, j = 0;
      const { x: x0, y: y0, z: z0 } = min, sx = 65535 / span.x, sy = 65535 / span.y, sz = 65535 / span.z;
      for (const [w, ids] of runs) for (let r = 0; r < ids.length; r++) {
        const i = ids[r] * 3, x = Math.round((w[i] - x0) * sx), y = Math.round((w[i + 1] - y0) * sy), z = Math.round((w[i + 2] - z0) * sz);
        let h = Math.imul(Math.imul(Math.imul(x, 73856093) ^ y, 19349663) ^ z, 83492791);
        for (h = (h ^ h >>> 15) & mask; ; h = (h + 1) & mask) {   // the corner's place in the hash table
          const q = slots[h] * 4;
          if (q < 0) { const c = count * 4; P[c] = x; P[c + 1] = y; P[c + 2] = z; slots[h] = count++; break; }
          if (P[q] === x && P[q + 1] === y && P[q + 2] === z) break;
        }
        I[j++] = slots[h];
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(P.slice(0, count * 4), 4, true).onUpload(shelf?.keep || free));
      g.setIndex(new THREE.BufferAttribute(count < 65536 ? new Uint16Array(I) : I, 1).onUpload(shelf?.keep || free));
      g.index.isIndex = true;
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0.5, 0.5, 0.5), 0.9);
      const m = part(g, box, null);
      m.matrix.compose(min, new THREE.Quaternion(), span); m.matrixWorld.copy(m.matrix);
      casters.at(-1).pack = shelf?.pack([m], put);
      scene.add(m);
    }
  }

  // Does the box (centre m, half size e) reach across `axis` into the map's square? Tighter than a sphere test.
  const reaches = (m, e, axis, at) => Math.abs(m.dot(axis) + at) < half + e.x * Math.abs(axis.x) + e.y * Math.abs(axis.y) + e.z * Math.abs(axis.z);

  function seen(o, view, sun) {
    const g = o.isInstancedMesh ? o : o.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    return view.sees(ball.copy(g.boundingSphere).applyMatrix4(o.matrixWorld), sun);
  }

  function update(focus, camera) {
    if (!enabled || !rt) return;
    const view = every > 1 ? loose : exact;
    if (++frame % every !== 0 && !view.stale(camera)) return;
    view.set(camera);
    // Every step of the sun draws the leaves' shadows anew in other texels, so it takes larger ones here: 0.12 degrees, or
    // half a texel in the shadow of something 10 m high, every second and a half.
    if (L.dot(U.uSunDir.value) < 1 - 2.2e-6) L.copy(U.uSunDir.value);
    if (!laid || Math.max(Math.abs(right0.dot(L)), Math.abs(up0.dot(L))) > 0.07 * L.y) {
      right0.set(0, 1, 0); if (L.y > 0.995) right0.set(0, 0, -1);
      right0.cross(L).normalize(); up0.crossVectors(L, right0);
      level = heightAt(focus.x, focus.z); laid = true;
    }
    const texel = (2 * half) / size, r = right0.dot(L) / L.y, u = up0.dot(L) / L.y;
    right.copy(right0).y -= r; up.copy(up0).y -= u;
    atR = r * level; atU = u * level;
    atR -= Math.round((right.dot(focus) + atR) / texel) * texel;
    atU -= Math.round((up.dot(focus) + atU) / texel) * texel;
    cam.matrixWorldInverse.set(right.x, right.y, right.z, atR, up.x, up.y, up.z, atU, L.x, L.y, L.z, -1500 - L.dot(focus), 0, 0, 0, 1);
    cam.matrixWorld.copy(cam.matrixWorldInverse).invert();
    cam.left = -half; cam.right = half; cam.top = half; cam.bottom = -half;
    cam._reversedDepth = reversed;   // (three.js sets it only at the first draw)
    cam.updateProjectionMatrix();

    for (let i = 0; i < casters.length; i++) {
      const e = casters[i], o = e.o;   // kind read every pass: instanceColor can appear after registration
      // Phones: a square so far off that it throws no shadow into the map leaves the graphics card.
      const far = e.pack && Math.hypot(Math.max(0, Math.abs(focus.x - e.mid.x) - e.ext.x), Math.max(0, Math.abs(focus.z - e.mid.z) - e.ext.z));
      if (e.mid) o.visible = (!e.pack || shelf.want(e.pack, e.set.on && far < half * 2 + (e.pack.on ? 240 : 160))) && e.set.on && reaches(e.mid, e.ext, right, atR) && reaches(e.mid, e.ext, up, atU) && view.seesBox(e.mid, e.ext, L);
      else if (o.visible) { if (!o.frustumCulled || seen(o, view, L)) o.layers.enable(SHADOW_LAYER); else o.layers.disable(SHADOW_LAYER); }
      e.prev = o.material; o.material = e.d || DEPTH[o.isInstancedMesh ? (o.instanceColor ? 2 : 1) : 0];
    }
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(rt);
    renderer.clear(false, true, false);
    renderer.render(scene, cam);
    calls = renderer.info.render.calls; tris = renderer.info.render.triangles;
    renderer.setRenderTarget(prev);
    for (let i = 0; i < casters.length; i++) { const e = casters[i]; e.o.material = e.prev; e.prev = null; }

    U.uShadowMat.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    U.uShadowParams.value.set(1 / size, (reversed ? -0.1 : 0.1) / (cam.far - cam.near), size > 1024 ? 4 : 1, 0.06);   // Low: one read
  }

  // Every caster with the material it wears in the shadow pass, and the map: warm.js draws each once before the game starts.
  const worn = () => casters.map(({ o, d }) => [o, d || DEPTH[o.isInstancedMesh ? (o.instanceColor ? 2 : 1) : 0]]);

  return { set shelf(s) { shelf = s; }, configure, add, remove, bake, baking, update, worn, casts: (o) => index.has(o), redraw() { frame = -1; }, get target() { return rt; }, camera: cam, get casters() { return casters.length; }, get calls() { return calls; }, get tris() { return tris; } };
}
