// The surveyed roads round Civic Center (src/core/roadbeds.js): no ground stands in a lane, roads meet their bridges,
// and the land beside the cut keeps its level.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bedAt, halfAt, hasBed, hasLane, laneAt, levelBeds, rimAt } from '../src/core/roadbeds.js';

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
