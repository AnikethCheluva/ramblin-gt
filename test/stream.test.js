import test from 'node:test';
import assert from 'node:assert/strict';
import { Stream } from '../server/stream.js';
import { createDecoder, LATE } from '../server/wire.js';
import { PoseBuffer } from '../src/modules/pose-buffer.js';

// A room without a network: players send 15 poses a second along path(ms), the stream steps every 50 ms, every viewer decodes.
function room(paths, { rounds = () => null } = {}) {
  const got = new Map(), decoders = new Map(), sent = [];
  let bytes = 0, messages = 0, now = 0;
  const stream = new Stream((id, b) => { bytes += b.length; messages++; for (const p of decoders.get(id)(b)) got.get(id).push({ ...p, at: now }); });
  const ids = Object.keys(paths), seq = {}, enter = (id) => { got.set(id, []); decoders.set(id, createDecoder()); stream.join(id, true); seq[id] = 0; };
  ids.forEach(enter);
  const pose = (id, t) => { const p = paths[id](t); return p && { mode: 'walk', teleport: false, y: 0, yaw: 0, x: 0, z: 0, ...p }; };
  return {
    stream, got, sent, enter, get bytes() { return bytes; }, get messages() { return messages; },
    run(ms) {
      for (const end = now + ms; now < end; now++) {
        ids.forEach((id, i) => { if (now % 200 === [0, 67, 133][0] + (i * 7) % 60 || now % 200 === 67 + (i * 7) % 60 || now % 200 === 133 + (i * 7) % 60) { const p = stream.of.has(id) && pose(id, now); if (p) { stream.add(id, { ...p, seq: seq[id]++ }, now + i * 1000); /* each on a clock of their own */ sent.push({ ...p, id, seq: seq[id], t: now }); } } });
        if (now % 50 === 49) stream.step(rounds);
      }
    },
    last: (viewer, id) => got.get(viewer).findLast((p) => p.id === id),
  };
}
const turning = (x0, z0, speed = 6) => (t) => { const a = t / 1500; return { x: x0 + Math.sin(a) * speed * 1.5, z: z0 - Math.cos(a) * speed * 1.5, y: Math.abs(Math.sin(t / 300)), yaw: a }; };

test('someone near is shown as if every pose had come', () => {
  const l = room({ me: () => ({ x: 0 }), runner: turning(40, 0), straight: (t) => ({ x: 20 + t / 200, z: 9, yaw: 1.57 }) });
  l.run(12000);
  for (const [id, t0] of [['runner', 1000], ['straight', 2000]]) {
    const shown = new PoseBuffer(LATE[0]), ideal = new PoseBuffer(LATE[0]), list = l.got.get('me').filter((p) => p.id === id), all = l.sent.filter((p) => p.id === id), a = {}, b = {};
    let worst = 0, i = 0, j = 0;
    for (let now = 0; now < 11900; now += 16) {
      while (list[i]?.at + 40 <= now) { shown.add(list[i], list[i].t - t0); i++; }   // 40 ms of network
      while (all[j]?.t <= now) { ideal.add(all[j], all[j].t); j++; }
      if (now < 1000) continue;
      shown.sample(now, a); ideal.sample(now, b);
      worst = Math.max(worst, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
    }
    assert.ok(worst < 0.04, `${id}: ${worst.toFixed(3)} m off`);
    if (id === 'straight') assert.ok(list.length < all.length * 0.75, 'poses on a straight line are left out');
  }
});

test('far ones come seldom, and their newest place is not older than two seconds', () => {
  const l = room({ me: () => ({ x: 0 }), near: turning(20, 0), middle: turning(200, 0), far: turning(800, 0) });
  l.run(20000);
  const of = (id) => l.got.get('me').filter((p) => p.id === id);
  assert.ok(of('near').length > 190 && of('middle').length < 75 && of('far').length < 14, [of('near').length, of('middle').length, of('far').length].join());
  for (const [id, ms] of [['near', 170], ['middle', 420], ['far', 1950]]) of(id).forEach((p, i, all) => { if (i) assert.ok(p.at - all[i - 1].at <= ms, `${id}: ${p.at - all[i - 1].at} ms`); });
  assert.deepEqual([...new Set(of('far').map((p) => p.late))], [LATE[3]]);
});

test('who stands still is told once; jumps and modes are not lost at any distance', () => {
  const l = room({
    me: () => ({ x: 0 }), statue: () => ({ x: 5 }),
    jumper: (t) => ({ x: t < 5000 ? 900 : 950, teleport: t >= 5000 && t < 5067, mode: t < 5000 ? 'walk' : 'veh:solar', z: t / 1000 }),
    leaver: (t) => (t < 5000 ? { x: 10, z: t / 1000 } : { x: 10, y: 2000, z: 9, teleport: t < 5067 }),   // into a room: seen to go at once
  });
  l.run(5000);
  l.run(200);
  assert.equal(l.last('me', 'leaver').y, 2000);
  l.run(3000);
  assert.equal(l.got.get('me').filter((p) => p.id === 'statue').length, 1);
  assert.equal(l.got.get('me').filter((p) => p.id === 'jumper' && p.teleport && p.x > 940).length, 1);
  assert.equal(l.last('me', 'jumper').mode, 'veh:solar');
  // Someone else gets the number of a player who left; a page that starts anew hears of everyone again.
  l.stream.leave('jumper');
  l.enter('new');
  l.stream.add('new', { x: 1, y: 2, z: 3, yaw: 0, mode: 'buzz', teleport: false, seq: 0 }, 5);
  l.run(200);
  assert.equal(l.last('me', 'new').mode, 'buzz');
  l.stream.reset('me', true);
  l.run(200);
  assert.equal(l.got.get('me').filter((p) => p.id === 'statue').length, 2);
});

test('a passenger has the driver near, and a round keeps its players together', () => {
  const party = {}, l = room({
    driver: (t) => ({ x: t / 50, mode: 'veh:solar' }), rider: (t) => (t < 3000 ? { x: 1 } : { x: 700, mode: 'ride:driver:1' }), far: (t) => ({ x: -900, z: t / 100 }),
  }, { rounds: (id) => (id === 'driver' ? null : party) });
  l.run(12000);
  const late = l.got.get('rider').filter((p) => p.at > 6000);
  assert.ok(late.filter((p) => p.id === 'driver').every((p) => p.late === LATE[0]));
  assert.ok(late.filter((p) => p.id === 'far').length > 15);
  assert.ok(l.got.get('far').filter((p) => p.id === 'rider' && p.at > 4000).length < 6);   // drawn on the car
});

// 20 players spread over campus: bytes a second and player. The old stream sent each of them 20 x 15 x 70 = 21 000.
test('a campus of twenty costs a small part of what it did', () => {
  const l = room(Object.fromEntries(Array.from({ length: 20 }, (_, i) => ['player-' + i, turning((i % 5) * 300 - 600, Math.floor(i / 5) * 300 - 450)])));
  l.run(20000);
  assert.ok(l.bytes / 20 / 20 < 700, `${Math.round(l.bytes / 400)} B/s`);
});

test('a crowd: the nearest as near ones, everybody within 60 m at least 3 times a second, and a limit to it all', () => {
  const ring = (n, r) => Array.from({ length: n }, (_, i) => [`at${r}-${i}`, turning(Math.cos((i / n) * 6.28) * r, Math.sin((i / n) * 6.28) * r, 3)]);
  const l = room({ me: () => ({ x: 0 }), ...Object.fromEntries([...ring(10, 8), ...ring(15, 22), ...ring(50, 45), ...ring(24, 100)]) });
  l.run(10000);
  const gaps = (r) => { const worst = []; for (const id of l.got.keys()) if (id.startsWith(`at${r}-`)) { const p = l.got.get('me').filter((q) => q.id === id && q.at > 2000); worst.push(Math.max(...p.map((q, i) => (i ? q.at - p[i - 1].at : 0)))); } return Math.max(...worst); };
  assert.ok(gaps(8) <= 200 && gaps(22) <= 250 && gaps(45) <= 420 && gaps(100) > 1000, [8, 22, 45, 100].map(gaps).join());
  const mine = l.got.get('me').filter((p) => p.at >= 5000).length / 5;
  assert.ok(mine < 450, `${mine} poses a second of 99 people`);
});

test('with little data left everybody is told less often, but not about the others in their game', () => {
  const crowd = (saving) => {
    const l = room({ me: () => ({ x: 0 }), mate: turning(30, 0, 3), ...Object.fromEntries(Array.from({ length: 80 }, (_, i) => ['p' + i, turning(Math.cos(i * 0.4) * (6 + i * 0.9), Math.sin(i * 0.4) * (6 + i * 0.9), 3)])) },
      { rounds: (id) => (id === 'me' || id === 'mate' ? 'game' : null) });
    l.stream.saving = saving;
    l.run(10000);
    const gap = (id) => { const p = l.got.get('me').filter((q) => q.id === id && q.at > 2000); return Math.max(...p.map((q, i) => (i ? q.at - p[i - 1].at : 0))); };
    return { bytes: l.bytes, mate: gap('mate'), near: gap('p0') };
  };
  const [full, half, quarter] = [0, 1, 2].map(crowd), show = JSON.stringify([full, half, quarter]);
  if (process.env.SHOW) console.log(show);
  assert.ok(half.bytes < full.bytes * 0.9 && quarter.bytes < full.bytes * 0.75, show);
  assert.ok(half.mate <= 200 && quarter.mate <= 200 && quarter.near <= 420, show);
});
