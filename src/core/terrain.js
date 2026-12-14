// One height function for everything. The grid is triangulated the same way everywhere:
// cell (i, j) with corners a=(i,j) b=(i+1,j) c=(i,j+1) d=(i+1,j+1) is split into triangles (a,c,b) and (b,c,d),
// so heightAt() matches gridGeometry() exactly and nothing floats or sinks.
import * as THREE from 'three';

export function makeTerrain(meta, H) {
  const { x0, z0, dx, nx, nz } = meta;
  const xMax = x0 + (nx - 1) * dx;
  const zMax = z0 + (nz - 1) * dx;

  // away: null, or the height of a place off the grid that is being visited (src/airport/area.js); the grid itself never changes.
  function heightAt(x, z) {
    if (T.away && (x < x0 || x > xMax || z < z0 || z > zMax)) return T.away(x, z);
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
  // (at: another surface on the same grid, as the decks of src/regions/decks.js.)
  function normalAt(x, z, out = new THREE.Vector3(), at = heightAt) {
    const e = dx;
    const hx = at(x + e, z) - at(x - e, z);
    const hz = at(x, z + e) - at(x, z - e);
    return out.set(-hx, 2 * e, -hz).normalize();
  }

  // Min and median ground height under a ring (flat Float32Array x,z,...), sampled at vertices and edge midpoints.
  function ringStats(ring, at = heightAt) {
    const s = [];
    const n = ring.length / 2;
    for (let i = 0; i < n; i++) {
      const ax = ring[i * 2], az = ring[i * 2 + 1];
      const j = (i + 1) % n, bx = ring[j * 2], bz = ring[j * 2 + 1];
      s.push(at(ax, az), at((ax + bx) / 2, (az + bz) / 2));
    }
    s.sort((a, b) => a - b);
    return { min: s[0], median: s[s.length >> 1], max: s[s.length - 1] };
  }

  // Grid mesh over vertex range [i0..i1] x [j0..j1] with a vertex stride `step`. step 1 matches heightAt exactly.
  // With skirt (m) the mesh is a terrain tile: its edges hang down that far, which hides the cracks beside a tile of
  // another step, and a coarse one is lowered until it stands nowhere over heightAt, so it never covers a road.
  function gridGeometry(i0, j0, i1, j1, step = 1, skirt = 0) {
    i0 = Math.max(0, i0); j0 = Math.max(0, j0); i1 = Math.min(nx - 1, i1); j1 = Math.min(nz - 1, j1);
    const cols = Math.floor((i1 - i0) / step) + 1, rows = Math.floor((j1 - j0) / step) + 1, n = cols * rows;
    const rim = skirt ? 2 * (cols + rows) - 4 : 0;
    const pos = new Float32Array((n + rim) * 3), nor = new Float32Array((n + rim) * 3);
    for (let r = 0, k = 0; r < rows; r++) for (let c = 0; c < cols; c++, k += 3) {
      const i = i0 + c * step, j = j0 + r * step, q = j * nx + i;
      pos[k] = x0 + i * dx; pos[k + 1] = H[q]; pos[k + 2] = z0 + j * dx;
      // normalAt, read off the grid
      const hx = H[i < nx - 1 ? q + 1 : q] - H[i ? q - 1 : q], hz = H[j < nz - 1 ? q + nx : q] - H[j ? q - nx : q], l = Math.hypot(hx, 2 * dx, hz);
      nor[k] = -hx / l; nor[k + 1] = (2 * dx) / l; nor[k + 2] = -hz / l;
    }
    if (skirt && step > 1) {
      const drop = new Float32Array(n);
      for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
        const k = r * cols + c, q = (j0 + r * step) * nx + i0 + c * step;
        const h00 = H[q], h10 = H[q + step], h01 = H[q + step * nx], h11 = H[q + step * nx + step];
        let over = 0;
        for (let v = 0; v <= step; v++) for (let u = 0; u <= step; u++) {
          const a = u / step, b = v / step, y = u + v <= step ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b);
          over = Math.max(over, y - H[q + v * nx + u]);
        }
        if (over) for (const e of [k, k + 1, k + cols, k + cols + 1]) drop[e] = Math.max(drop[e], over);
      }
      for (let k = 0; k < n; k++) pos[k * 3 + 1] -= drop[k];
    }
    const idx = new (n + rim > 65535 ? Uint32Array : Uint16Array)((cols - 1) * (rows - 1) * 6 + rim * 6);
    let q = 0;
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, cc = a + cols, d = cc + 1;
      idx[q++] = a; idx[q++] = cc; idx[q++] = b;
      idx[q++] = b; idx[q++] = cc; idx[q++] = d;
    }
    for (let e = 0, a = 0; e < rim; e++) {   // round the rim: north, east, south, west; a faces outward
      const s = e < cols - 1 ? 1 : e < cols + rows - 2 ? cols : e < 2 * cols + rows - 3 ? -1 : -cols, d = n + e, d2 = n + ((e + 1) % rim);
      pos[d * 3] = pos[a * 3]; pos[d * 3 + 1] = pos[a * 3 + 1] - skirt; pos[d * 3 + 2] = pos[a * 3 + 2];
      nor[d * 3] = nor[a * 3]; nor[d * 3 + 1] = nor[a * 3 + 1]; nor[d * 3 + 2] = nor[a * 3 + 2];
      idx[q++] = a; idx[q++] = a + s; idx[q++] = d; idx[q++] = d; idx[q++] = a + s; idx[q++] = d2;
      a += s;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    return g;
  }

  const T = { x0, z0, dx, nx, nz, xMax, zMax, H, heightAt, normalAt, ringStats, gridGeometry, away: null };
  return T;
}
