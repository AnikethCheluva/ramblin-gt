// One height function for everything. The grid is triangulated the same way everywhere:
// cell (i, j) with corners a=(i,j) b=(i+1,j) c=(i,j+1) d=(i+1,j+1) is split into triangles (a,c,b) and (b,c,d),
// so heightAt() matches gridGeometry() exactly and nothing floats or sinks.
import * as THREE from 'three';

export function makeTerrain(meta, H) {
  const { x0, z0, dx, nx, nz } = meta;
  const xMax = x0 + (nx - 1) * dx;
  const zMax = z0 + (nz - 1) * dx;

  function heightAt(x, z) {
    let fx = (x - x0) / dx, fz = (z - z0) / dx;
    fx = fx < 0 ? 0 : fx > nx - 1.0001 ? nx - 1.0001 : fx;
    fz = fz < 0 ? 0 : fz > nz - 1.0001 ? nz - 1.0001 : fz;
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j;
    const k = j * nx + i;
    const h00 = H[k], h10 = H[k + 1], h01 = H[k + nx], h11 = H[k + nx + 1];
    if (u + v <= 1) return h00 + (h10 - h00) * u + (h01 - h00) * v;
    return h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
  }

  // Smooth normal (central differences over one grid step). Good for shading and slopes, not for exact contact.
  function normalAt(x, z, out = new THREE.Vector3()) {
    const e = dx;
    const hx = heightAt(x + e, z) - heightAt(x - e, z);
    const hz = heightAt(x, z + e) - heightAt(x, z - e);
    return out.set(-hx, 2 * e, -hz).normalize();
  }

  // Min and median ground height under a ring (flat Float32Array x,z,...), sampled at vertices and edge midpoints.
  function ringStats(ring) {
    const s = [];
    const n = ring.length / 2;
    for (let i = 0; i < n; i++) {
      const ax = ring[i * 2], az = ring[i * 2 + 1];
      const j = (i + 1) % n, bx = ring[j * 2], bz = ring[j * 2 + 1];
      s.push(heightAt(ax, az), heightAt((ax + bx) / 2, (az + bz) / 2));
    }
    s.sort((a, b) => a - b);
    return { min: s[0], median: s[s.length >> 1], max: s[s.length - 1] };
  }

  // Grid mesh over vertex range [i0..i1] x [j0..j1] with a vertex stride `step`. step 1 matches heightAt exactly.
  function gridGeometry(i0, j0, i1, j1, step = 1) {
    i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(nx - 1, i1); j1 = Math.min(nz - 1, j1);
    const cols = Math.floor((i1 - i0) / step) + 1, rows = Math.floor((j1 - j0) / step) + 1;
    const pos = new Float32Array(cols * rows * 3), nor = new Float32Array(cols * rows * 3);
    const n = new THREE.Vector3();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = i0 + c * step, j = j0 + r * step, k = (r * cols + c) * 3;
      const x = x0 + i * dx, z = z0 + j * dx;
      pos[k] = x; pos[k + 1] = H[j * nx + i]; pos[k + 2] = z;
      normalAt(x, z, n); nor[k] = n.x; nor[k + 1] = n.y; nor[k + 2] = n.z;
    }
    const idx = new Uint32Array((cols - 1) * (rows - 1) * 6);
    let q = 0;
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, cc = a + cols, d = cc + 1;
      idx[q++] = a; idx[q++] = cc; idx[q++] = b;
      idx[q++] = b; idx[q++] = cc; idx[q++] = d;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }

  return { x0, z0, dx, nx, nz, xMax, zMax, H, heightAt, normalAt, ringStats, gridGeometry };
}
