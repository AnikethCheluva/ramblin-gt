// Meshes that reach across the map (streets, blocks of city, signals) are drawn in squares: the index buffer is sorted
// by square once, at boot, and each view draws the squares it can see with one call (WEBGL_multi_draw; without it, the
// stretch of the buffer from the first of them to the last).
import * as THREE from 'three';
import { createView } from './view.js';

const SIZE = 128, LEAST = 3000, WIDE = 150;   // m a square; triangles and radius (m) from which a mesh is cut

// From a street of houses and trees, what rises less than this over the eye at d metres stays behind them: nothing up to
// 660 m, 7 m at 900 m, 40 m at 1500 m, 160 m at 3 km.
export const lowLimit = (d) => Math.max((d - 200) * 0.03 - 14, (d - 1000) * 0.08);

// Sorts idx by square (in place, order kept within a square) -> { start, box } of the squares, start in triangles.
// W: x y z of the corners in the world.
export function sortBySquare(idx, W, size = SIZE) {
  const n = idx.length / 3, at = new Uint16Array(n), ids = new Map(), count = [], box = [];
  for (let t = 0, last = NaN, c = 0; t < n; t++) {
    const a = idx[t * 3] * 3, k = Math.floor(W[a] / size) * 4096 + Math.floor(W[a + 2] / size);
    if (k !== last) {
      last = k; c = ids.get(k);
      if (c === undefined) { ids.set(k, (c = count.length)); count.push(0); box.push([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]); }
    }
    at[t] = c; count[c]++;
  }
  // neighbours next to each other, so that squares in view join into few stretches
  const order = [...ids].sort((a, b) => a[0] - b[0]).map((e) => e[1]), start = new Uint32Array(order.length + 1), put = new Uint32Array(order.length);
  order.forEach((c, i) => { start[i + 1] = start[i] + count[c]; put[c] = start[i]; });
  const src = idx.slice();
  for (let t = 0; t < n; t++) {
    const o = put[at[t]]++ * 3, b = box[at[t]];
    for (let k = 0; k < 3; k++) {
      const v = (idx[o + k] = src[t * 3 + k]) * 3, x = W[v], y = W[v + 1], z = W[v + 2];
      if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (z < b[2]) b[2] = z;
      if (x > b[3]) b[3] = x; if (y > b[4]) b[4] = y; if (z > b[5]) b[5] = z;
    }
  }
  return { start, box: order.map((c) => box[c]) };
}

export function createCells(gl) {
  const ext = gl.getExtension('WEBGL_multi_draw'), draw = gl.drawElements, meshes = [], view = createView(1, 0.02);
  let live = null;   // the mesh being drawn
  if (ext) gl.drawElements = (mode, n, type, at) => (live ? ext.multiDrawElementsWEBGL(mode, live.counts, 0, type, live.starts, 0, live.n) : draw.call(gl, mode, n, type, at));

  const hook = (e) => { e.o.onBeforeRender = () => { live = e; }; e.o.onAfterRender = () => { live = null; }; };   // (out here: made inside cut they would keep its work array)

  // Before the first frame (geometry arrays may be freed after it), once every mesh under `roots` has its place.
  // stays(box, o): squares of a mesh o with userData.thin that are drawn however far they are.
  function cut(roots, stays = () => false) {
    let W = new Float32Array(0);   // one work array for all of them
    for (const root of roots) root.traverse((o) => {
      const g = o.geometry, idx = g?.index?.array, pos = g?.attributes.position;
      if (!o.isMesh || o.isInstancedMesh || !idx || idx.length < LEAST * 3 || pos.isInterleavedBufferAttribute || g.drawRange.count !== Infinity || g.groups.length || o.material.transparent || o.layers.mask !== 1) return;   // (what casts its own shadow stays whole)
      if (!g.boundingSphere) g.computeBoundingSphere();
      if (g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() < WIDE) return;
      const m = o.matrixWorld.elements, a = pos.array, step = pos.itemSize, k = pos.normalized ? THREE.MathUtils.denormalize(1, a) : 1;
      if (W.length < pos.count * 3) W = new Float32Array(pos.count * 3);
      for (let i = 0, j = 0; j < pos.count * 3; i += step, j += 3) {
        const x = a[i] * k, y = a[i + 1] * k, z = a[i + 2] * k;
        W[j] = m[0] * x + m[4] * y + m[8] * z + m[12]; W[j + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; W[j + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      }
      const { start, box } = sortBySquare(idx, W, g.boundingSphere.radius > 5000 ? SIZE * 4 : SIZE);   // (the land around the map is coarse)
      const e = {
        o, land: o.name.startsWith('ground:'), thin: box.map((b) => !!o.userData.thin && !stays(b, o)), bytes: idx.BYTES_PER_ELEMENT * 3, start, n: 1, starts: new Int32Array(box.length), counts: new Int32Array(box.length).fill(idx.length),   // all of it, until look()
        mid: box.map((b) => new THREE.Vector3((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2)),
        ext: box.map((b) => new THREE.Vector3((b[3] - b[0]) / 2 + 1, (b[4] - b[1]) / 2 + 1, (b[5] - b[2]) / 2 + 1)),   // + 1: what a shader moves
      };
      if (ext) hook(e);
      o.frustumCulled = false;
      meshes.push(e);
    });
    was = NaN;   // look() again, even if the camera stands still: what is cut during the game is drawn whole until then
    return new Set(meshes.map((e) => e.o));
  }

  // Once per frame, when the camera is in its place. reach: metres beyond which meshes with userData.thin are left out.
  // low: in a street, squares of buildings that stay under lowLimit are left out (ctx.lowEye, regions.js).
  let was = Infinity, reaches = 0, wasLow = false;
  function look(camera, reach = Infinity, low = false) {
    let sum = 0;
    for (const e of meshes) sum += e.o.userData.reach || 0;
    if (meshes.length && !view.stale(camera) && reach === was && sum === reaches && low === wasLow) return;
    view.set(camera); was = reach; reaches = sum; wasLow = low;
    const { x, y, z } = camera.position;
    for (const e of meshes) {
      let n = 0, sum = 0, last = -1;
      const far = Math.min(reach, e.o.userData.reach ?? Infinity);   // (a mesh may ask for less)
      for (let i = 0; i < e.mid.length; i++) {
        if (!view.seesBox(e.mid[i], e.ext[i]) || (e.thin[i] && Math.hypot(Math.max(0, Math.abs(x - e.mid[i].x) - e.ext[i].x), Math.max(0, Math.abs(z - e.mid[i].z) - e.ext[i].z)) > far)) continue;
        if (low && !e.land && e.mid[i].y + e.ext[i].y - y < lowLimit(Math.hypot(e.mid[i].x - x, e.mid[i].z - z))) continue;
        const c = e.start[i + 1] - e.start[i];
        if (last === i - 1 && n) e.counts[n - 1] += c * 3; else { e.starts[n] = e.start[i] * e.bytes; e.counts[n++] = c * 3; }
        sum += c; last = i;
      }
      e.n = n;
      if (n) {
        e.o.layers.enable(0);
        const first = e.starts[0] / e.bytes;
        if (ext) e.o.geometry.setDrawRange(0, sum * 3); else e.o.geometry.setDrawRange(first * 3, (e.start[last + 1] - first) * 3);   // (with multi_draw only the count in renderer.info)
      } else e.o.layers.disable(0);
    }
  }
  // a mesh that is gone for good
  const drop = (o) => { const i = meshes.findIndex((e) => e.o === o); if (i >= 0) meshes.splice(i, 1); };
  return { cut, look, drop };
}
