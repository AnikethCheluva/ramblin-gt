// The surveyed roads round Civic Center (src/core/roadbeds.js): no ground stands in a lane, roads meet their bridges,
// and the land beside the cut keeps its level.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bedAt, cut, halfAt, hasBed, hasLane, laneAt, levelBeds, rimAt } from '../src/core/roadbeds.js';

const G = { x0: -2400, z0: -2720, dx: 5, nx: 1217, nz: 1073 }, H = new Float32Array(G.nx * G.nz).fill(30);
levelBeds(G, H);
const at = (x, z) => {   // the ground as it is drawn: two triangles a cell
  const fx = (x - G.x0) / 5, fz = (z - G.z0) / 5, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * G.nx + i, [a, b, c, d] = [H[k], H[k + 1], H[k + G.nx], H[k + G.nx + 1]];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
};

test('no ground over the Connector, though its two sides lie up to 3 m apart', () => {
  // [way, from, to] along its middle, half width
  for (const [id, ax, az, bx, bz, hw] of [['w337901423', 1088, 1037, 1150, 1092, 12], ['w337901415', 1193, 1096, 1123, 1025, 10], ['w600956778', 888, 868, 866, 851, 10], ['w492215616', 931, 894, 888, 868, 10]]) {
    assert.ok(hasLane(id) && !hasBed(id));
    const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
    for (let s = 0; s <= l; s += 0.7) for (let o = -hw; o <= hw; o += 0.9) {
      const x = ax + ux * s - uz * o, z = az + uz * s + ux * o, y = laneAt(id, x, z, 30);
      assert.ok(at(x, z) < y + 0.01, `${id} at ${x.toFixed(1)}, ${z.toFixed(1)}: ground ${at(x, z).toFixed(2)} over the lane ${y.toFixed(2)}`);
      assert.ok(Math.abs(laneAt(id, x + ux, z + uz, 30) - y) < 0.12, `${id}: a step`);
    }
  }
});

test('a bridge and its streets are one line', () => {
  assert.ok(hasBed('w38976074') && Math.abs(bedAt(911, 901) - 23.6) < 0.15, 'West Peachtree St by the station (lidar 23.6)');
  for (let z = 800, y = bedAt(913.5, 799); z < 1080; z++) { const q = bedAt(910.5, z); assert.ok(Math.abs(q - y) < 0.08, `a step at ${z}`); y = q; }
});

test('the land keeps its level up to the wall, and lanes and open ground are left alone', () => {
  let n = 0;
  for (let o = 10; o < 22; o += 0.5) {   // across the NB rim at (1060, 978)
    const x = 1056 + 0.56 * o, z = 975 - 0.83 * o, g = at(x, z), r = rimAt(x, z, g);
    assert.ok(r >= g && r <= 30.001);
    if (g < 25 && r > 29) n++;
  }
  assert.ok(n > 0, 'no sample on the bank');
  assert.equal(rimAt(0, 0, 30), 30);
  assert.equal(laneAt('w38974973', 1100, 900, 7), 7, 'a bridge has no lane on the ground');
});

test('ramps: the floor is flat out to the wall, a chain has each way\'s own width, and a free end comes down to the ground', () => {
  const ids = ['w9235901', 'w247954184', 'w247954190'];
  assert.ok(Math.abs(halfAt(ids, 790, 770) - 2.1) < 0.01 && Math.abs(halfAt(ids, 746, 694) - 3.8) < 0.01, 'half widths of the exit at Williams St');
  for (let s = 0; s < 20; s++) {   // along the exit, 1.2 m outside its east edge: no bank in front of the wall
    const x = 775 + s * 0.87 + 0.87 * 3.3, z = 746 + s * 1.5 - 0.5 * 3.3;
    assert.ok(at(x, z) < laneAt(ids, x, z, 30) + 0.15, `bank at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  assert.equal(laneAt('w600956778', 400, 400, 7), 7, 'far from the cut');
});

test('rimAt gives what it gave before it lost its arrays, to the bit', () => {
  const old = (x, z, g, far = false) => {   // rimAt as it was (0238fe9)
    const { at, H, x0, z0, dx, nx } = cut, fx = (x - x0) / dx, fz = (z - z0) / dx, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * nx + i;
    const c = u + v <= 1 ? [[k, 1 - u - v], [k + 1, u], [k + nx, v]] : [[k + nx + 1, u + v - 1], [k + 1, 1 - v], [k + nx, 1 - u]];
    let s = 0, t = 0, low = Infinity, top = -Infinity;
    if (far) for (let q = -1; q <= 2; q++) for (let p = -1; p <= 2; p++) if (!at.has(k + q * nx + p)) top = Math.max(top, H[k + q * nx + p]);
    const down = (n) => at.has(n) || H[n] < top - 3;
    if (!c.some(([n]) => at.has(n))) return g;
    for (const [n, w] of c) if (down(n)) low = Math.min(low, H[n]); else { s += (w + 1e-6) * H[n]; t += w + 1e-6; }
    if (!t && !far) return g;
    let a = 0, b = 0;
    if (far) for (let q = -1; q <= 2; q++) for (let p = -1; p <= 2; p++) {
      const n = k + q * nx + p, d2 = (p - u) ** 2 + (q - v) ** 2, w = down(n) ? 0 : (Math.max(0, 1 - d2 / 4) * Math.max(0, H[n] - low) ** 2) ** 2 / (d2 + 1e-4);
      a += w; b += w * H[n];
    }
    const y = far ? s + (1 - t) * (a ? b / a : g) : s / t;
    return y > g ? g + Math.max(0, Math.min(1, y - low - (far ? 4 : 1))) * (y - g) : g;
  };
  let seed = 7, moved = 0;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let n = 0; n < 200000; n++) {   // round the cut (x 700..1250, z 600..1150), the ground there or a little off it
    const x = 700 + rnd() * 550, z = 600 + rnd() * 550, g = at(x, z) + (rnd() - 0.5) * 4, far = rnd() < 0.5, r = rimAt(x, z, g, far);
    assert.ok(Object.is(r, old(x, z, g, far)), `at ${x}, ${z}, ${g}, ${far}`);
    if (r !== g) moved++;
  }
  assert.ok(moved > 1000, `only ${moved} samples on a rim`);
});
