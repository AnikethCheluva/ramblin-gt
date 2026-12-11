// 2D footprint collision with heights. Shapes are polygons (flat [x,z,...] rings, any winding) with a vertical
// span [bottom, top]. Walls block anything whose body overlaps that span; tops are walkable (roofs, decks).
// Uniform grid, no allocation in the per-frame queries.
export function createCollide(bounds, heightAt, cell = 16) {
  const { x0, z0 } = bounds;
  const nx = Math.ceil((bounds.x1 - x0) / cell) + 1, nz = Math.ceil((bounds.z1 - z0) / cell) + 1;
  const segCells = new Map(), polyCells = new Map(), byId = new Map();   // byId: id -> poly index, or a list of them
  const polys = [];                 // Shape, below
  // The six numbers of a shape live side by side in one array: as fields each would be a separate object, and the city has 90,000 shapes.
  let nums = new Float64Array(6 << 14);
  class Shape {
    constructor(i, rings, id, walkable) { this.i = i; this.rings = rings; this.id = id; this.walkable = walkable; this.alive = true; }
    get top() { return nums[this.i]; } set top(v) { nums[this.i] = v; }
    get bottom() { return nums[this.i + 1]; } set bottom(v) { nums[this.i + 1] = v; }
    get minx() { return nums[this.i + 2]; } get maxx() { return nums[this.i + 3]; }
    get minz() { return nums[this.i + 4]; } get maxz() { return nums[this.i + 5]; }
  }
  let segs = new Float32Array(1 << 20), sn = 0;   // ax, az, bx, bz, poly index of every segment end to end; numbers used
  let stamp = 1;
  const seen = new Uint32Array(1 << 20);   // per-segment visit stamps (grown on demand)
  const pseen = new Uint32Array(1 << 18);

  const ci = (x) => Math.max(0, Math.min(nx - 1, Math.floor((x - x0) / cell)));
  const cj = (z) => Math.max(0, Math.min(nz - 1, Math.floor((z - z0) / cell)));
  const push = (map, k, v) => { let a = map.get(k); if (!a) map.set(k, (a = [])); a.push(v); };

  function addPolygon(ring, o = {}) {
    const rings = [ring, ...(o.holes || [])];
    let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
    for (let i = 0; i < ring.length; i += 2) {
      minx = Math.min(minx, ring[i]); maxx = Math.max(maxx, ring[i]);
      minz = Math.min(minz, ring[i + 1]); maxz = Math.max(maxz, ring[i + 1]);
    }
    const pi = polys.length;
    if (pi * 6 === nums.length) { const g = new Float64Array(nums.length * 1.5); g.set(nums); nums = g; }
    nums.set([o.top ?? 1e4, o.bottom ?? -1e4, minx, maxx, minz, maxz], pi * 6);
    const id = o.id ?? '', had = byId.get(id);
    polys.push(new Shape(pi * 6, rings, id, o.walkable !== false));
    if (had === undefined) byId.set(id, pi); else if (typeof had === 'number') byId.set(id, [had, pi]); else had.push(pi);
    for (let j = ci(minx) - 0; j <= ci(maxx); j++) for (let k = cj(minz); k <= cj(maxz); k++) push(polyCells, k * nx + j, pi);
    for (const r of rings) {
      const n = r.length / 2;
      for (let i = 0; i < n; i++) {
        const a = i * 2, b = ((i + 1) % n) * 2;
        const si = sn / 5;
        if (sn + 5 > segs.length) { const g = new Float32Array(Math.ceil(segs.length * 1.4)); g.set(segs); segs = g; }
        segs[sn++] = r[a]; segs[sn++] = r[a + 1]; segs[sn++] = r[b]; segs[sn++] = r[b + 1]; segs[sn++] = pi;
        for (let j = ci(Math.min(r[a], r[b])); j <= ci(Math.max(r[a], r[b])); j++)
          for (let k = cj(Math.min(r[a + 1], r[b + 1])); k <= cj(Math.max(r[a + 1], r[b + 1])); k++) push(segCells, k * nx + j, si);
      }
    }
    return pi;
  }

  function addCircle(x, z, r, o = {}, sides = 12) {
    const ring = new Float32Array(sides * 2);
    for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2; ring[i * 2] = x + Math.cos(a) * r; ring[i * 2 + 1] = z + Math.sin(a) * r; }
    return addPolygon(ring, o);
  }

  // Oriented box: centre, half width (along local x) and half depth (local z), yaw in radians (rotation about +y).
  function addBox(cx, cz, hw, hd, yaw, o = {}) {
    const c = Math.cos(yaw), s = Math.sin(yaw), ring = new Float32Array(8);
    [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].forEach(([lx, lz], i) => {
      ring[i * 2] = cx + lx * c + lz * s; ring[i * 2 + 1] = cz - lx * s + lz * c;
    });
    return addPolygon(ring, o);
  }

  // Also drops the shape from the grid, so a collider re-added every time (a parked car) leaves no dead entries behind.
  function remove(id) {
    for (const pi of [byId.get(id) ?? []].flat()) {
      const p = polys[pi];
      if (!p.alive) continue;
      p.alive = false;
      for (let j = ci(p.minx); j <= ci(p.maxx); j++) for (let k = cj(p.minz); k <= cj(p.maxz); k++) {
        const pc = polyCells.get(k * nx + j);
        if (pc) { const i = pc.indexOf(pi); if (i >= 0) pc.splice(i, 1); }
        const sc = segCells.get(k * nx + j);
        if (sc) for (let i = sc.length - 1; i >= 0; i--) if (segs[sc[i] * 5 + 4] === pi) sc.splice(i, 1);
      }
    }
    byId.delete(id);
  }

  function inRing(x, z, r) {
    let inside = false;
    const n = r.length / 2;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const xi = r[i * 2], zi = r[i * 2 + 1], xj = r[j * 2], zj = r[j * 2 + 1];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  }
  function inPoly(x, z, p) {
    if (x < p.minx || x > p.maxx || z < p.minz || z > p.maxz || !inRing(x, z, p.rings[0])) return false;
    for (let h = 1; h < p.rings.length; h++) if (inRing(x, z, p.rings[h])) return false;
    return true;
  }
  function nextStamp() { if (++stamp > 0xfffffff0) { seen.fill(0); pseen.fill(0); stamp = 1; } return stamp; }

  // Highest walkable surface at (x, z) that is at most `stepUp` above y (terrain if none).
  function groundAt(x, z, y = Infinity, stepUp = 0.5) {
    let g = heightAt(x, z);
    const cell = polyCells.get(cj(z) * nx + ci(x));
    if (!cell) return g;
    for (let c = 0; c < cell.length; c++) {   // indexed: no iterator per query
      const p = polys[cell[c]];
      if (!p.alive || !p.walkable || p.top <= g || p.top > y + stepUp) continue;
      if (inPoly(x, z, p)) g = p.top;
    }
    return g;
  }

  // Push a vertical cylinder (pos.x, pos.z, radius, from pos.y to pos.y + height) out of shapes. Mutates pos.
  // Returns the number of contacts (0 = free). step: walkable tops at most this far above the feet do not block
  // (the caller steps up onto them with groundAt), so stairs climb smoothly.
  function resolve(pos, radius, height = 1.8, step = 0) {
    let hits = 0;
    for (let iter = 0; iter < 3; iter++) {
      const st = nextStamp();
      let moved = false;
      // Inside a footprint (fast movers): pop out through the nearest edge.
      const pc = polyCells.get(cj(pos.z) * nx + ci(pos.x));
      if (pc) for (let c = 0; c < pc.length; c++) {
        const p = polys[pc[c]];
        if (!p.alive || pos.y >= p.top - 0.05 || pos.y + height <= p.bottom || (step && p.walkable && p.top <= pos.y + step) || !inPoly(pos.x, pos.z, p)) continue;
        let best = Infinity, bx = 0, bz = 0;
        for (let h = 0; h < p.rings.length; h++) {
          const r = p.rings[h], n = r.length / 2;
          for (let i = 0; i < n; i++) {
            const a = i * 2, b = ((i + 1) % n) * 2;
            const q = closest(pos.x, pos.z, r[a], r[a + 1], r[b], r[b + 1]);
            const d = (q[0] - pos.x) ** 2 + (q[1] - pos.z) ** 2;
            if (d < best) { best = d; bx = q[0]; bz = q[1]; }
          }
        }
        const d = Math.sqrt(best) || 1e-6;
        pos.x = bx + ((bx - pos.x) / d) * radius * 1.01;
        pos.z = bz + ((bz - pos.z) / d) * radius * 1.01;
        hits++; moved = true;
      }
      for (let j = ci(pos.x - radius); j <= ci(pos.x + radius); j++) for (let k = cj(pos.z - radius); k <= cj(pos.z + radius); k++) {
        const sc = segCells.get(k * nx + j);
        if (!sc) continue;
        for (let c = 0; c < sc.length; c++) {
          const si = sc[c];
          if (si < seen.length) { if (seen[si] === st) continue; seen[si] = st; }
          const s = si * 5, p = polys[segs[s + 4]];
          if (!p.alive || pos.y >= p.top - 0.05 || pos.y + height <= p.bottom || (step && p.walkable && p.top <= pos.y + step)) continue;
          const q = closest(pos.x, pos.z, segs[s], segs[s + 1], segs[s + 2], segs[s + 3]);
          const dx = pos.x - q[0], dz = pos.z - q[1], d2 = dx * dx + dz * dz;
          if (d2 >= radius * radius) continue;
          const d = Math.sqrt(d2) || 1e-6;
          pos.x = q[0] + (dx / d) * radius; pos.z = q[1] + (dz / d) * radius;
          hits++; moved = true;
        }
      }
      if (!moved) break;
    }
    return hits;
  }

  const _q = [0, 0];
  function closest(px, pz, ax, az, bx, bz) {
    const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz;
    let t = l2 > 0 ? ((px - ax) * vx + (pz - az) * vz) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    _q[0] = ax + vx * t; _q[1] = az + vz * t;
    return _q;
  }

  // First blocking hit along a 3D segment (a -> b), tested against walls in 2D with the height at the crossing.
  // Returns t in [0, 1]; 1 means clear. Used for camera pull-in and line of sight.
  function segmentHit(ax, ay, az, bx, by, bz) {
    let tMin = 1;
    const st = nextStamp();
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / cell) + 1;
    for (let s = 0; s <= steps; s++) {
      const t0 = s / steps, x = ax + (bx - ax) * t0, z = az + (bz - az) * t0;
      for (let j = ci(x) - 1; j <= ci(x) + 1; j++) for (let k = cj(z) - 1; k <= cj(z) + 1; k++) {
        const sc = segCells.get(k * nx + j);
        if (!sc) continue;
        for (let c = 0; c < sc.length; c++) {
          const si = sc[c];
          if (si < seen.length) { if (seen[si] === st) continue; seen[si] = st; }
          const g = si * 5, p = polys[segs[g + 4]];
          if (!p.alive) continue;
          const t = segX(ax, az, bx, bz, segs[g], segs[g + 1], segs[g + 2], segs[g + 3]);
          if (t < 0 || t >= tMin) continue;
          const y = ay + (by - ay) * t;
          if (y < p.top && y > p.bottom) tMin = t;
        }
      }
    }
    return tMin;
  }
  function segX(ax, az, bx, bz, cx, cz, dx, dz) {
    const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz;
    const den = rx * sz - rz * sx;
    if (Math.abs(den) < 1e-9) return -1;
    const t = ((cx - ax) * sz - (cz - az) * sx) / den, u = ((cx - ax) * rz - (cz - az) * rx) / den;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1;
  }

  // Shapes overlapping a point (any height): for "which building am I in / on".
  function shapesAt(x, z) {
    const out = [];
    const cell = polyCells.get(cj(z) * nx + ci(x));
    if (cell) for (const pi of cell) { const p = polys[pi]; if (p.alive && inPoly(x, z, p)) out.push(p); }
    return out;
  }

  const forEach = (fn) => { for (const p of polys) if (p.alive) fn(p); };   // every live shape (boot-time use)

  return { forEach, addPolygon, addCircle, addBox, remove, groundAt, resolve, segmentHit, shapesAt, get count() { return polys.length; } };
}
