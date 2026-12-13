// What a phone holds (AGENTS.md, "Memory on phones"). Without a browser: the numbers that decide it are looked at where they
// are made. A vertex of the streets and of the buildings, a sign sheet and a buffer on the shelf may not grow unseen.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { deflate, inflate } from '../src/core/shelf.js';
import { packGeometry, sheetSize } from '../src/core/share.js';
import { createCollide } from '../src/core/collide.js';
import { roadGeometry } from '../src/modules/ground.js';

const bytes = (g) => [...new Set(Object.values(g.attributes).map((a) => a.data || a))].reduce((s, b) => s + b.array.byteLength, 0) / g.attributes.position.count;

test('a vertex of the streets takes 32 bytes', async () => {
  const b = { pos: [], col: [], road: [], misc: [], n: 3 };
  for (let i = 0; i < 3; i++) { b.pos.push(i, 0, i * 2); b.col.push(0.1, 0.2, 0.3); b.road.push(0, i, 3.5, 1); b.misc.push(1, 0.5); }
  assert.ok(bytes(await roadGeometry([b])) <= 32);
});

test('a vertex of a landmark takes 28 bytes, 24 on Low', () => {
  for (const [lean, most] of [[1, 28], [2, 24]]) {
    const g = new THREE.PlaneGeometry();
    g.deleteAttribute('uv');
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(12).fill(0.5), 3));
    packGeometry(new THREE.Mesh(g), lean);
    assert.ok(bytes(g) <= most, `${bytes(g)} bytes`);
  }
});

test('sign sheets: whole on a computer, half on a phone, small on Low', () => {
  assert.deepEqual(sheetSize(2048, 2048, 0), [2048, 2048]);
  assert.deepEqual(sheetSize(2048, 2048, 1), [1024, 1024]);
  assert.deepEqual(sheetSize(2048, 2048, 2), [512, 512]);
  assert.deepEqual(sheetSize(2048, 2048, 1, true), [2048, 2048]);   // read from close by
});

test('a buffer comes back from the shelf as it went, at a fraction of its size', async () => {
  const n = 70001, pos = new Float32Array(n * 3), side = new Int16Array(n * 4), index = new Uint32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos.set([i * 0.31, Math.sin(i / 50), -i * 0.2], i * 3);
    side.set([i % 2 ? 350 : -350, 350, i % 900, 0], i * 4);
    index.set([i, i + 1, i + 2], i * 3);
  }
  for (const [a, stride, most] of [[pos, 3, 0.8], [side, 4, 0.2], [index, 1, 0.02]]) {
    const raw = new Uint8Array(a.buffer), z = await deflate(raw, a.BYTES_PER_ELEMENT, stride);
    assert.ok(z.length < raw.length * most, `${a.constructor.name}: ${z.length} of ${raw.length}`);
    assert.ok(Buffer.from(await inflate(z, a.BYTES_PER_ELEMENT, stride)).equals(Buffer.from(raw)));
  }
});

test('trimmed colliders still stop and carry, and take new ones', () => {
  const c = createCollide({ x0: -100, x1: 100, z0: -100, z1: 100 }, () => 0);
  c.addBox(0, 0, 5, 5, 0, { top: 3, bottom: 0 });
  c.trim();
  c.addBox(40, 0, 5, 5, 0, { top: 2, bottom: 0 });
  assert.equal(c.groundAt(0, 0), 3);
  assert.equal(c.groundAt(40, 0), 2);
  for (const x of [4.9, 44.9]) { const p = { x, y: 0, z: 0 }; assert.ok(c.resolve(p, 0.3) && p.x > x + 0.3); }
});
