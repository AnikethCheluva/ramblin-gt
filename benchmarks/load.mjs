import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { Client } from '@colyseus/sdk';
import { performance } from 'node:perf_hooks';

const count = Number(process.env.PLAYERS || 40);
const duration = Number(process.env.DURATION_SECONDS || 30);
const port = 28672;
const address = 'http://127.0.0.1:' + port;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const server = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
const rooms = [];
const sent = new Map();
const delayBins = new Uint32Array(10001);
let measured = 0;
let received = 0;
try {
  let ready = false;
  for (let i = 0; i < 100 && !ready; i++) {
    try { ready = (await fetch(address + '/healthz')).ok; } catch {}
    if (!ready) await sleep(100);
  }
  if (!ready) throw new Error('Server did not start');
  const { roomId } = await (await fetch(address + '/session')).json();
  const client = new Client(address);
  for (let i = 0; i < count; i++) {
    const room = await client.joinById(roomId, { version: 1 });
    room.onMessage('snapshot', () => {});
    room.onMessage('joined', () => {});
    room.onMessage('left', () => {});
    room.onMessage('pose', (pose) => {
      received++;
      const time = sent.get(pose.id + ':' + pose.seq);
      if (time !== undefined) {
        delayBins[Math.min(10000, Math.floor((performance.now() - time) * 10))]++;
        measured++;
      }
    });
    rooms.push(room);
  }
  let seq = 0;
  const started = performance.now();
  const timer = setInterval(() => {
    seq++;
    const now = performance.now();
    for (let i = 0; i < rooms.length; i++) {
      const room = rooms[i];
      sent.set(room.sessionId + ':' + seq, now);
      room.send('pose', { seq, x: i + Math.sin(seq / 15), y: 0, z: seq / 15, yaw: 0, mode: 'walk', teleport: false });
    }
    for (const [key, time] of sent) if (now - time > 2000) sent.delete(key);
  }, 1000 / 15);
  await sleep(duration * 1000);
  clearInterval(timer);
  await sleep(500);
  const status = await readFile('/proc/' + server.pid + '/status', 'utf8');
  const rss = status.match(/^VmRSS:\s+(.+)$/m)?.[1] || 'unavailable';
  function percentile(fraction) {
    let total = 0;
    for (let index = 0; index < delayBins.length; index++) {
      total += delayBins[index];
      if (total >= measured * fraction) return index / 10;
    }
    return null;
  }
  console.log(JSON.stringify({
    players: count, seconds: (performance.now() - started) / 1000, updatesPerPlayer: seq,
    received, expected: seq * count * (count - 1), delayP50ms: percentile(0.5),
    delayP95ms: percentile(0.95), serverRss: rss,
  }, null, 2));
} finally {
  await Promise.allSettled(rooms.map((room) => room.leave()));
  server.kill();
}
