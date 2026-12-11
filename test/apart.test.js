// Faces of one plane get depths of their own, what lies on top stays where it is, and what cannot flicker is left alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { apart } from '../src/landmarks/_apart.js';

// walls in the plane z = 0: [x0, x1, y0, y1, colour]
function walls(list) {
  const p = [], n = [], c = [], ix = [];
  list.forEach(([x0, x1, y0, y1, k], i) => {
    p.push(x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0);
    for (let v = 0; v < 4; v++) { n.push(0, 0, 1); c.push(k, k, k); ix.push(...(v ? [] : [0, 1, 2, 0, 2, 3].map((e) => e + i * 4))); }
  });
  const g = new THREE.BufferGeometry();
  for (const [name, a] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, 3));
  g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial());
  m.position.set(700, 5, -300);
  apart(new THREE.Group().add(m));
  return list.map((_, i) => [0, 1, 2, 3].map((v) => +g.attributes.position.getZ(i * 4 + v).toFixed(3))).map((z) => { assert.ok(z.every((e) => e === z[0]), 'a face stays flat'); return z[0] || 0; });
}

test('a wall sinks behind the band on it, and the band behind its sign', () => {
  assert.deepEqual(walls([[0, 10, 0, 5, 0.2], [0, 10, 2, 3, 0.5], [4, 6, 2.2, 2.8, 0.9]]), [-0.046, -0.023, 0]);
});
test('neighbours, and two faces of one look, do not move', () => {
  assert.deepEqual(walls([[0, 5, 0, 5, 0.2], [5, 10, 0, 5, 0.9]]), [0, 0]);
  assert.deepEqual(walls([[0, 5, 0, 5, 0.2], [3, 10, 0, 5, 0.2]]), [0, 0]);
});
test('letters cut out of overlapping squares stay in one line', () => {
  const g = new THREE.BufferGeometry(), p = [], uv = [], ix = [];
  for (let i = 0; i < 3; i++) { p.push(i, 0, 0, i + 1.2, 0, 0, i + 1.2, 1, 0, i, 1, 0); uv.push(i / 8, 0, (i + 1) / 8, 0, (i + 1) / 8, 0.1, i / 8, 0.1); ix.push(...[0, 1, 2, 0, 2, 3].map((e) => e + i * 4)); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  assert.equal(apart(new THREE.Mesh(g, new THREE.ShaderMaterial({ fragmentShader: 'void main() { discard; }' }))), 0);
});
test('a long row that overlaps at the ends uses two depths, not a staircase', () => {
  const z = walls(Array.from({ length: 9 }, (_, i) => [i * 4, i * 4 + 4.3, 0, 1, 0.1 + i * 0.1]));
  assert.ok(z.every((e) => e > -0.03));
  for (let i = 1; i < 9; i++) assert.notEqual(z[i], z[i - 1]);
});
test('a ledge of a two-sided material: its back goes into the wall', () => {
  const g = new THREE.BufferGeometry(), quad = (x0, x1, y0, y1, out) => (out ? [x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y0, 0, x1, y1, 0, x0, y1, 0] : [x1, y0, 0, x0, y0, 0, x0, y1, 0, x1, y0, 0, x0, y1, 0, x1, y1, 0]);
  g.setAttribute('position', new THREE.Float32BufferAttribute([...quad(0, 9, 0, 9, true), ...quad(0, 9, 4, 4.5, false)], 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute([...Array(18).fill(0.2), ...Array(18).fill(0.9)], 3));
  const z = (m) => [0, 6].map((i) => +m.geometry.attributes.position.getZ(i).toFixed(3));
  assert.equal(apart(new THREE.Mesh(g.clone(), new THREE.MeshBasicMaterial())), 0);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  assert.equal(apart(m), 2);   // its two triangles
  assert.deepEqual(z(m), [0, -0.035]);
});
test('of two whole walls back to back one moves, but too little to open its corner', () => {
  const p = [0, 0, 0, 9, 0, 0, 9, 9, 0, 0, 0, 0, 9, 9, 0, 0, 9, 0, 5, 0, 0, 2, 0, 0, 2, 5, 0, 5, 0, 0, 2, 5, 0, 5, 5, 0], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute([...Array(18).fill(0.2), ...Array(18).fill(0.9)], 3));
  assert.equal(apart(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))), 2);   // the smaller one's two triangles
  assert.deepEqual([0, 6].map((i) => +g.attributes.position.getZ(i).toFixed(3)), [0, -0.012]);
});
