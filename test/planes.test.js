// The hangar's four aircraft, the save from before them, and models that measure what the aircraft measure.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FLEET, owned, usable } from '../src/planes/fleet.js';
import { DIMS, makePlane, makeFar, propMesh, foldGear } from '../src/planes/models.js';

test('the four aircraft: four kinds, their tails', () => {
  assert.deepEqual(FLEET.map((p) => p.id), ['n885gt', 'n365gt', 'n922gt', 'n558gt']);
  assert.deepEqual(FLEET.map((p) => p.tail), ['N885GT', 'N365GT', 'N922GT', 'N558GT']);
  assert.deepEqual(FLEET.map((p) => p.type), ['172S', 'J3', 'SR22', 'G58']);
  assert.deepEqual(FLEET.map((p) => p.name), ['Cessna 172S Skyhawk SP', 'Piper J-3 Cub', 'Cirrus SR22', 'Beechcraft Baron G58']);
  for (const p of FLEET) assert.equal(p.id, p.tail.toLowerCase());
});

// a save as main.js keeps it (JSON in and out), and what was written
function mem(o) {
  const d = JSON.parse(JSON.stringify(o)), writes = [];
  return { d, writes, get: (k, def) => (k in d ? JSON.parse(JSON.stringify(d[k])) : def), set: (k, v) => { writes.push(k); d[k] = JSON.parse(JSON.stringify(v)); } };
}
test('the save from before: each old aircraft owned becomes the next new kind, the hotbar with it, never more than four', () => {
  const cases = [
    [{}, []],
    [{ planes: { got: ['n885gt'] } }, ['n885gt']],
    [{ planes: { got: ['n2247t'] } }, ['n365gt']],
    [{ planes: { got: ['n885gt', 'n161gt', 'n98714'] } }, ['n885gt', 'n365gt', 'n922gt']],
    [{ planes: { got: ['n885gt', 'n161gt', 'n314gt', 'n98714', 'n2247t'] } }, ['n885gt', 'n365gt', 'n922gt', 'n558gt']],
    [{ planes: { got: ['n161gt', 'n314gt', 'n98714', 'n2247t'] } }, ['n885gt', 'n365gt', 'n922gt', 'n558gt']],   // four unlocks stay four
    [{ planes: { got: ['n365gt', 'n161gt'] } }, ['n365gt', 'n922gt']],   // (cannot happen, but the next kind not owned)
    [{ planes: { got: ['nope', 'n885gt'] } }, ['n885gt']],
  ];
  for (const [save, want] of cases) {
    const s = mem(save), got = owned(s);
    assert.deepEqual(got, want, JSON.stringify(save));
    if (save.planes) assert.deepEqual(s.d.planes.got, want);
    const n = s.writes.length;
    assert.deepEqual(owned(s), want);
    assert.equal(s.writes.length, n, 'a second read writes nothing');
  }
  assert.equal(mem({ planes: { got: ['n885gt', 'n365gt'] } }).writes.length, 0);
  const s = mem({ planes: { got: ['n885gt', 'n314gt', 'n2247t'] }, hotbar: ['walk', 'plane:n2247t', 'plane:n885gt', null, 'plane:n314gt', 'buzz'] });
  owned(s);
  assert.deepEqual(s.d.hotbar, ['walk', 'plane:n922gt', 'plane:n885gt', null, 'plane:n365gt', 'buzz']);
  const f = mem({ planes: { got: ['n161gt', 'n314gt', 'n98714', 'n2247t'] }, hotbar: ['plane:n2247t', 'plane:n161gt'] });
  owned(f);
  assert.deepEqual(f.d.hotbar, ['plane:n885gt', 'plane:n365gt']);
});

test('only at the airport: the aircraft added in the hangar, none anywhere else, old saves too', () => {
  const at = (save, area) => ({ save: mem(save), area });
  const air = { key: 'airport' }, all = FLEET.map((p) => p.id);
  assert.deepEqual(usable(at({}, air)), [], 'none added yet');
  assert.deepEqual(usable(at({ planes: { got: ['n922gt', 'n885gt'] } }, air)), ['n885gt', 'n922gt']);
  assert.deepEqual(usable(at({ planes: { got: all } }, null)), [], 'on the campus');
  assert.deepEqual(usable(at({ planes: { got: all } }, { key: 'elsewhere' })), [], 'another area');
  const old = at({ planes: { got: ['n161gt', 'n314gt', 'n98714', 'n2247t'] }, hotbar: ['walk', 'plane:n161gt'] }, null);
  assert.deepEqual(usable(old), [], 'an old save on the campus: none');
  assert.deepEqual(old.save.d.planes.got, all, 'but moved onto the new ones, kept');
  assert.deepEqual(old.save.d.hotbar, ['walk', 'plane:n365gt']);
  old.area = air;
  assert.deepEqual(usable(old), all, 'and all of them at the airport');
});

test('each type its own icon (every one has one): closed svg markup, no two alike, the Cub yellow, the Baron with two propellers', () => {
  const icons = FLEET.map((p) => p.icon);
  assert.equal(new Set(icons).size, FLEET.length);
  for (const [i, s] of icons.entries()) {
    assert.ok(s && !/undefined|NaN/.test(s), FLEET[i].type);
    assert.equal((s.match(/<\w+/g) || []).length, (s.match(/\/>/g) || []).length, `${FLEET[i].type}: every element closed`);
  }
  const props = (s) => (s.match(/#EAAA00/g) || []).length;
  assert.equal(props(FLEET.find((p) => p.type === 'G58').icon), 2);
  assert.equal(props(FLEET.find((p) => p.type === 'SR22').icon), 1);
  assert.match(FLEET.find((p) => p.type === 'J3').icon, /#F0BC1C/, 'the Cub as its model: yellow');
});

// published: span, length, height (the Cub on its three wheels), main wheel track
const REF = { '172S': [11.0, 8.28, 2.72, 2.56], J3: [10.74, 6.83, 2.03, 1.8], SR22: [11.65, 7.9, 2.7, 2.77], G58: [11.53, 9.09, 2.97, 2.92] };
const BUDGET = 2132;   // triangles of the 182T it replaces (body 1856 + propeller 276), measured 2026-12-15; and its two draw calls
for (const [type, [span, len, h, track]] of Object.entries(REF)) {
  test(`${type}: span, length and height within 2 %, wheel track within 3 %, the propeller, the budget`, () => {
    const m = makePlane(type, 0), D = DIMS[type], all = m.body.clone();
    const box = new THREE.Box3().setFromBufferAttribute(all.attributes.position);
    for (const at of m.props) box.union(new THREE.Box3().setFromBufferAttribute(m.prop.clone().translate(...at).attributes.position));
    const size = box.getSize(new THREE.Vector3()), near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol * b, `${what} ${a.toFixed(3)} vs ${b}`);
    near(size.x, span, 0.02, 'span'); near(size.z, len, 0.02, 'length');
    assert.ok(Math.abs(box.min.y) < 0.005, `tyres on the ground (${box.min.y})`);
    // the height as it stands: the Cub nose up by td about its main wheels, its tail wheel then on the ground too
    const td = D.td || 0, sit = all.clone().translate(0, 0, -m.dims.wheelZ).rotateX(td), hb = new THREE.Box3().setFromBufferAttribute(sit.attributes.position);
    near(hb.max.y - hb.min.y, h, 0.02, 'height');
    if (td) {
      const p = sit.attributes.position.array, a = m.body.attributes.aP.array;
      let tail = Infinity;
      for (let v = 0; v < p.length / 3; v++) if (Math.round(a[v * 4 + 3]) === 7 && Math.abs(p[v * 3]) < 0.1) tail = Math.min(tail, p[v * 3 + 1]);
      assert.ok(Math.abs(tail - hb.min.y) < 0.01, `tail wheel on the ground at ${td} rad (${tail.toFixed(3)} vs ${hb.min.y.toFixed(3)})`);
    }
    // the main wheels: the middle of the tyre vertices on each side
    const p = m.body.attributes.position.array, a = m.body.attributes.aP.array, side = [[], []];
    for (let v = 0; v < p.length / 3; v++) if (Math.round(a[v * 4 + 3]) === 7 && Math.abs(p[v * 3]) > 0.4) side[p[v * 3] > 0 ? 0 : 1].push(p[v * 3]);
    const mid = (l) => l.reduce((s, x) => s + x, 0) / l.length;
    near(mid(side[0]) - mid(side[1]), track, 0.03, 'track');
    // the propellers: diameter and blades, clear of the ground (level, as on the take-off roll)
    let r = 0;
    const q = m.prop.attributes.position.array;
    for (let v = 0; v < q.length; v += 3) r = Math.max(r, Math.hypot(q[v], q[v + 1]));
    near(2 * r, D.prop, 0.02, 'propeller');
    for (const at of m.props) assert.ok(at[1] - r >= D.clear - 0.02, `propeller ${(at[1] - r).toFixed(3)} m clear of the ground`);
    // no more than the 182T: two draw calls (the body, every propeller in one InstancedMesh) and its triangles
    const pm = propMesh(m, new THREE.MeshBasicMaterial());
    assert.ok(pm.isInstancedMesh && pm.count === m.props.length && pm.geometry === m.prop);
    const tris = (m.body.index.count + m.props.length * m.prop.index.count) / 3;
    assert.ok(tris <= BUDGET, `${tris} triangles`);
    const far = makeFar(type);
    assert.ok(far.index.count / 3 < 80, `far version ${far.index.count / 3} triangles`);
  });
}

test('G58: two propellers; the gear folds up into the nacelles and the nose, and back down', () => {
  const m = makePlane('G58', 3), geo = m.body.clone();
  assert.equal(m.props.length, 2);
  assert.equal(m.gear.length, 3);
  foldGear(m, geo, 1);
  const p = geo.attributes.position.array, P0 = m.body.attributes.position.array;
  for (const u of m.gear) for (let v = u.v0; v < u.v1; v++) {
    const x = p[v * 3], y = p[v * 3 + 1];
    assert.ok(y > 0.5, `gear up: nothing below 0.5 m (${y.toFixed(2)})`);
    assert.ok(Math.abs(x) < 0.62 || Math.abs(Math.abs(x) - 1.75) < 0.34, `inside the nose or a nacelle (x ${x.toFixed(2)})`);
  }
  foldGear(m, geo, 0);
  assert.ok(p.every((x, i) => Math.abs(x - P0[i]) < 1e-5), 'down again: as built');
  assert.equal(makePlane('SR22', 2).gear, null);
});
