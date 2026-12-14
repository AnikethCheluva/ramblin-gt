// The flying club's fleet, and models that measure what club.md says the aircraft measure.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FLEET } from '../src/planes/fleet.js';
import { DIMS, makePlane, makeFar } from '../src/planes/models.js';

test('the five aircraft, their tails and types', () => {
  assert.deepEqual(FLEET.map((p) => p.id), ['n885gt', 'n161gt', 'n314gt', 'n98714', 'n2247t']);
  assert.deepEqual(FLEET.map((p) => p.tail), ['N885GT', 'N161GT', 'N314GT', 'N98714', 'N2247T']);
  assert.deepEqual(FLEET.map((p) => `${p.type} ${p.year}`), ['172S 2004', '172P 1986', '172P 1981', '172P 1984', '182T 2007']);
  for (const p of FLEET) assert.equal(p.id, p.tail.toLowerCase());
});

// club.md: span, length, height (fin tip, on its wheels), main wheel track
const REF = { '172S': [11.0, 8.28, 2.72, 2.56], '172P': [10.97, 8.2, 2.68, 2.55], '182T': [10.97, 8.84, 2.84, 2.74] };
for (const [type, [span, len, h, track]] of Object.entries(REF)) {
  test(`${type}: span, length and height within 2 %, wheel track within 3 %`, () => {
    const m = makePlane(type, 0), box = new THREE.Box3().setFromBufferAttribute(m.body.attributes.position);
    const prop = m.prop.clone().translate(...m.propAt);
    box.union(new THREE.Box3().setFromBufferAttribute(prop.attributes.position));
    const size = box.getSize(new THREE.Vector3()), near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * b, `${what} ${a.toFixed(3)} vs ${b}`);
    near(size.x, span, 0.02, 'span'); near(size.z, len, 0.02, 'length'); near(size.y, h, 0.02, 'height');
    assert.ok(Math.abs(box.min.y) < 0.005, `tyres on the ground (${box.min.y})`);
    // the main wheels: the middle of the tyre vertices on each side
    const p = m.body.attributes.position.array, a = m.body.attributes.aP.array, side = [[], []];
    for (let v = 0; v < p.length / 3; v++) if (Math.round(a[v * 4 + 3]) === 7 && Math.abs(p[v * 3]) > 0.4) side[p[v * 3] > 0 ? 0 : 1].push(p[v * 3]);
    const mid = (l) => l.reduce((s, x) => s + x, 0) / l.length;
    near(mid(side[0]) - mid(side[1]), track, 0.03, 'track');
    // the propeller: 1.93 m two-blade (172), 2.01 m three-blade (182T), clear of the ground
    let r = 0;
    const q = m.prop.attributes.position.array;
    for (let v = 0; v < q.length; v += 3) r = Math.max(r, Math.hypot(q[v], q[v + 1]));
    near(2 * r, DIMS[type].prop, 0.02, 'propeller');
    assert.ok(m.propAt[1] - r > 0.25, 'propeller clear of the ground');
    const far = makeFar(type);
    assert.ok(far.index.count / 3 < 80, `far version ${far.index.count / 3} triangles`);
  });
}

test('a model stays small: under 8,000 triangles for the near one', () => {
  for (const type of Object.keys(REF)) { const m = makePlane(type, 4); assert.ok((m.body.index.count + m.prop.index.count) / 3 < 8000, type); }
});
