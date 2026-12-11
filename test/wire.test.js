import test from 'node:test';
import assert from 'node:assert/strict';
import { createDecoder, encodeFields, encodeText, put, quantise, JUMP, LATE } from '../server/wire.js';

// A walk across every awkward number: far corners, rooms high up, yaw that winds on, a clock past its wrap, a jump.
test('poses survive the compact stream', () => {
  const path = [
    { x: -19999.99, y: -5000, z: 20000, yaw: -10000, t: 65530 }, { x: -19999.6, y: -5000, z: 19999.7, yaw: -9999.95, t: 65597 },
    { x: 5, y: 3050.2, z: -3, yaw: 1, t: 65664 }, { x: 5, y: 3050.2, z: -3, yaw: 1 + Math.PI, t: 65730 }, { x: 0, y: 0, z: 0, yaw: 0, t: 200000 },
    { x: 0, y: 0, z: 0, yaw: 6.2825, t: 200001 },
  ];
  for (const deltas of [true, false]) {
    const decode = createDecoder(), buf = new Uint8Array(4096);
    let o = 0, base = null;
    path.forEach((p, i) => {
      const q = quantise(p, p.t), [head, fields] = encodeFields(q, deltas ? base : null);
      o = put(buf, o, 7, head | (i === 2 ? JUMP : 0) | (i % 4), i ? null : encodeText('aB3_-xyz9'), i === 0 ? encodeText('veh:solar') : i === 3 ? encodeText('walk') : null, fields);
      base = q;
    });
    const got = decode(buf.subarray(0, o));
    assert.equal(got.length, path.length);
    got.forEach((g, i) => {
      const p = path[i];
      for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(g[k] - p[k]) <= 0.0051, `${k} of ${i}: ${g[k]}`);
      const turn = Math.atan2(Math.sin(g.yaw - p.yaw), Math.cos(g.yaw - p.yaw));
      assert.ok(Math.abs(turn) <= Math.PI / 2048 + 1e-9, `yaw of ${i}: ${turn}`);
      assert.equal(g.id, 'aB3_-xyz9');
      assert.equal(g.mode, i < 3 ? 'veh:solar' : 'walk');
      assert.equal(g.teleport, i === 2);
      assert.equal(g.late, LATE[i % 4]);
      if (i) { assert.equal((g.t - got[i - 1].t) % 65536, (p.t - path[i - 1].t) % 65536); assert.ok(g.seq > got[i - 1].seq); }
    });
  }
});

test('a step on foot is at most 7 bytes', () => {
  const a = quantise({ x: 120, y: 3, z: -80, yaw: 1 }, 1000), b = quantise({ x: 120.4, y: 3.02, z: -80.3, yaw: 1.1 }, 1067);
  assert.ok(encodeFields(b, a)[1].length + 2 <= 7);
});

test('an unknown number is left out, not shown', () => {
  const buf = new Uint8Array(64), [head, fields] = encodeFields(quantise({ x: 1, y: 1, z: 1, yaw: 1 }, 5));
  assert.deepEqual(createDecoder()(buf.subarray(0, put(buf, 0, 3, head, null, null, fields))), []);
});
