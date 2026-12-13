// 2D footprint collision with heights. Shapes are polygons (flat [x,z,...] rings, any winding) with a vertical
// span [bottom, top]. Walls block anything whose body overlaps that span; tops are walkable (roofs, decks).
// Uniform grid, no allocation in the per-frame queries.
export function createCollide(bounds, heightAt, cell = 16) {
  const { x0, z0 } = bounds;
  const nx = Math.ceil((bounds.x1 - x0) / cell) + 1, nz = Math.ceil((bounds.z1 - z0) / cell) + 1;
  const segCells = new Map(), polyCells = new Map(), byId = new Map();   // byId: id -> poly index, or several
  // o.rise: a pitched roof, { x, z, ax, az, l, w, r, y }: centre, axis, half length and width at the eaves, half length of the ridge,
  // height of the eaves; `top` is the ridge. One shape that people walk on as it is drawn.
  // 90,000 shapes with both regions in, so they live in plain number arrays (an object each took 25 MB): N per shape TOP,
  // BOTTOM and its box, flags, and where its segments start (all rings, holes too, one after the other).
  const TOP = 0, BOT = 1, X0 = 2, X1 = 3, Z0 = 4, Z1 = 5, N = 6, ALIVE = 1, WALK = 2, ids = [], rises = new Map();
  let num = new Float32Array(N << 16), flag = new Uint8Array(1 << 16), from = new Uint32Array(1 << 16);
  const more = (a, k) => { const g = new a.constructor(k); g.set(a); return g; };
  let segs = new Float32Array(5 << 18), sn = 0;   // ax, az, bx, bz, poly index of every segment end to end; numbers used
  let stamp = 1;
  let seen = new Uint16Array(segs.length / 5);   // per-segment visit stamps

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
    const pi = ids.length;
    if (pi + 1 >= flag.length) { const k = Math.ceil(flag.length * 1.4); num = more(num, k * N); flag = more(flag, k); from = more(from, k); }
    ids.push(o.id ?? '');
    num[pi * N + TOP] = o.top ?? 1e4; num[pi * N + BOT] = o.bottom ?? -1e4;
    num[pi * N + X0] = minx; num[pi * N + X1] = maxx; num[pi * N + Z0] = minz; num[pi * N + Z1] = maxz;
    flag[pi] = ALIVE | (o.walkable !== false ? WALK : 0);
    from[pi] = sn;
    if (o.rise) rises.set(pi, o.rise);
    const was = byId.get(ids[pi]);
    if (was === undefined) byId.set(ids[pi], pi); else if (was.push) was.push(pi); else byId.set(ids[pi], [was, pi]);
    for (let j = ci(minx); j <= ci(maxx); j++) for (let k = cj(minz); k <= cj(maxz); k++) push(polyCells, k * nx + j, pi);
    for (const r of rings) {
      const n = r.length / 2;
      for (let i = 0; i < n; i++) {
        const a = i * 2, b = ((i + 1) % n) * 2;
        const si = sn / 5;
        if (sn + 5 > segs.length) { segs = more(segs, 5 * Math.ceil(segs.length / 5 * 1.4)); seen = new Uint16Array(segs.length / 5); }
        segs[sn++] = r[a]; segs[sn++] = r[a + 1]; segs[sn++] = r[b]; segs[sn++] = r[b + 1]; segs[sn++] = pi;
        for (let j = ci(Math.min(r[a], r[b])); j <= ci(Math.max(r[a], r[b])); j++)
          for (let k = cj(Math.min(r[a + 1], r[b + 1])); k <= cj(Math.max(r[a + 1], r[b + 1])); k++) push(segCells, k * nx + j, si);
      }
    }
    from[pi + 1] = sn;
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
      flag[pi] &= ~ALIVE; rises.delete(pi);
      const p = pi * N;
      for (let j = ci(num[p + X0]); j <= ci(num[p + X1]); j++) for (let k = cj(num[p + Z0]); k <= cj(num[p + Z1]); k++) {
        const pc = polyCells.get(k * nx + j);
        if (pc) { const i = pc.indexOf(pi); if (i >= 0) pc.splice(i, 1); }
        const sc = segCells.get(k * nx + j);
        if (sc) for (let i = sc.length - 1; i >= 0; i--) if (segs[sc[i] * 5 + 4] === pi) sc.splice(i, 1);
      }
    }
    byId.delete(id);
  }

  function inPoly(x, z, pi) {   // (crossings of all rings: a hole's take it out again)
    const p = pi * N;
    if (x < num[p + X0] || x > num[p + X1] || z < num[p + Z0] || z > num[p + Z1]) return false;
    let inside = false;
    for (let s = from[pi], e = from[pi + 1]; s < e; s += 5) {
      const za = segs[s + 1], zb = segs[s + 3];
      if ((za > z) !== (zb > z) && x < ((segs[s + 2] - segs[s]) * (z - za)) / (zb - za) + segs[s]) inside = !inside;
    }
    return inside;
  }
  function topAt(pi, x, z) {
    const r = rises.get(pi), top = num[pi * N + TOP];
    if (!r) return top;
    const a = Math.abs((x - r.x) * r.ax + (z - r.z) * r.az), c = Math.abs((z - r.z) * r.ax - (x - r.x) * r.az), f = Math.max(c / r.w, r.l > r.r ? (a - r.r) / (r.l - r.r) : 0);
    return top - (top - r.y) * (f < 0 ? 0 : f > 1 ? 1 : f);
  }
  // Does shape pi stop a body from y to y + height at (x, z)?
  function stops(pi, x, z, y, height, step) {
    const top = num[pi * N + TOP], f = flag[pi];
    if (!(f & ALIVE) || y >= top - 0.05 || y + height <= num[pi * N + BOT] || (step && f & WALK && top <= y + step)) return false;
    return !rises.has(pi) || topAt(pi, x, z) > y + Math.max(step, 0.05);
  }
  function nextStamp() { if (++stamp > 0xffff) { seen.fill(0); stamp = 1; } return stamp; }

  // Highest walkable surface at (x, z) that is at most `stepUp` above y (terrain if none).
  function groundAt(x, z, y = Infinity, stepUp = 0.5) {
    let g = heightAt(x, z);
    const cell = polyCells.get(cj(z) * nx + ci(x));
    if (!cell) return g;
    for (let c = 0; c < cell.length; c++) {   // indexed: no iterator per query
      const pi = cell[c];
      let t = num[pi * N + TOP];
      if (flag[pi] !== (ALIVE | WALK) || t <= g) continue;
      if (rises.has(pi)) t = topAt(pi, x, z);
      if (t <= g || t > y + stepUp) continue;
      if (inPoly(x, z, pi)) g = t;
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
        const pi = pc[c];
        if (!stops(pi, pos.x, pos.z, pos.y, height, step) || !inPoly(pos.x, pos.z, pi)) continue;
        let best = Infinity, bx = 0, bz = 0;
        for (let s = from[pi], e = from[pi + 1]; s < e; s += 5) {
          const q = closest(pos.x, pos.z, segs[s], segs[s + 1], segs[s + 2], segs[s + 3]);
          const d = (q[0] - pos.x) ** 2 + (q[1] - pos.z) ** 2;
          if (d < best) { best = d; bx = q[0]; bz = q[1]; }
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
          if (seen[si] === st) continue;
          seen[si] = st;
          const s = si * 5;
          if (!stops(segs[s + 4], pos.x, pos.z, pos.y, height, step)) continue;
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
          if (seen[si] === st) continue;
          seen[si] = st;
          const g = si * 5, pi = segs[g + 4];
          if (!(flag[pi] & ALIVE)) continue;
          const t = segX(ax, az, bx, bz, segs[g], segs[g + 1], segs[g + 2], segs[g + 3]);
          if (t < 0 || t >= tMin) continue;
          const y = ay + (by - ay) * t;
          if (y < (rises.get(pi)?.y ?? num[pi * N + TOP]) && y > num[pi * N + BOT]) tMin = t;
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

  // A shape as others see it; `alive` switches it on and off.
  class Shape {
    constructor(pi) { this.pi = pi; }
    get id() { return ids[this.pi]; }
    get top() { return num[this.pi * N + TOP]; } set top(v) { num[this.pi * N + TOP] = v; }
    get bottom() { return num[this.pi * N + BOT]; } set bottom(v) { num[this.pi * N + BOT] = v; }
    get minx() { return num[this.pi * N + X0]; }
    get maxx() { return num[this.pi * N + X1]; }
    get minz() { return num[this.pi * N + Z0]; }
    get maxz() { return num[this.pi * N + Z1]; }
    get walkable() { return !!(flag[this.pi] & WALK); }
    get alive() { return !!(flag[this.pi] & ALIVE); }
    set alive(on) { if (on) flag[this.pi] |= ALIVE; else flag[this.pi] &= ~ALIVE; }
  }

  // Shapes overlapping a point (any height): for "which building am I in / on".
  function shapesAt(x, z) {
    const out = [];
    const cell = polyCells.get(cj(z) * nx + ci(x));
    if (cell) for (const pi of cell) if (flag[pi] & ALIVE && inPoly(x, z, pi)) out.push(new Shape(pi));
    return out;
  }

  const forEach = (fn) => { for (let pi = 0; pi < ids.length; pi++) if (flag[pi] & ALIVE) fn(new Shape(pi)); };   // every live shape (boot-time use)

  // Boot and a region's end: lists and numbers without the room they kept to grow.
  function trim() {
    for (const m of [segCells, polyCells]) for (const [k, a] of m) m.set(k, a.slice());
    segs = segs.slice(0, sn); seen = new Uint16Array(sn / 5);
    const n = ids.length + 1; num = num.slice(0, n * N); flag = flag.slice(0, n); from = from.slice(0, n);
  }

  return { forEach, addPolygon, addCircle, addBox, remove, groundAt, resolve, segmentHit, shapesAt, trim, get count() { return ids.length; } };
}
