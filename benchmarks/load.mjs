import { requireFreePorts } from '../test/ports.js';
import { PROTOCOL_VERSION } from '../server/room.js';
import { execFileSync, spawn } from 'node:child_process';
import { Client } from '@colyseus/sdk';
import { performance } from 'node:perf_hooks';

const count = Number(process.env.PLAYERS || 40);
const duration = Number(process.env.DURATION_SECONDS || 30);
const port = Number(process.env.BENCH_PORT || 28672);
const address = 'http://127.0.0.1:' + port;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
await requireFreePorts(port);
const server = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
const rooms = [];
const sent = new Map();
const delayBins = new Uint32Array(10001);
let measured = 0;
let received = 0;
let packets = 0;
let drops = 0;
let unexpectedLeaves = 0;
let measuring = false;
const resources = [];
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
    const room = await client.joinById(roomId, { version: PROTOCOL_VERSION });
    for (const type of ['snapshot', 'online', 'time', 'parties']) room.onMessage(type, () => {});
    room.onMessage('joined', () => {});
    room.onMessage('left', () => {});
    room.onDrop(() => { if (measuring) drops++; });
    room.onLeave(() => { if (measuring) unexpectedLeaves++; });
    room.onMessage('poses', (poses) => {
      packets++;
      for (const [id, sequence] of poses) {
        if (id === room.sessionId) continue;
        received++;
        const time = sent.get(id + ':' + sequence);
        if (time !== undefined) {
          delayBins[Math.min(10000, Math.floor((performance.now() - time) * 10))]++;
          measured++;
        }
      }
    });
    rooms.push(room);
  }
  function sampleResources() {   // ps: the same on macOS and Linux
    const [rssKb, cpuTime] = execFileSync('ps', ['-o', 'rss=,time=', '-p', String(server.pid)], { encoding: 'utf8' }).trim().split(/\s+/);
    resources.push({ elapsedSeconds: Math.round((performance.now() - started) / 1000), rssKb: Number(rssKb), cpuTime });
  }
  const readBytes = () => rooms.map((room) => room.connection.transport.ws?._socket?.bytesRead ?? null);
  const bytesBefore = readBytes();
  let seq = 0;
  const started = performance.now();
  measuring = true;
  sampleResources();
  const resourceTimer = setInterval(sampleResources, 60000);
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
  measuring = false;
  clearInterval(resourceTimer);
  sampleResources();
  function percentile(fraction) {
    let total = 0;
    for (let index = 0; index < delayBins.length; index++) {
      total += delayBins[index];
      if (total >= measured * fraction) return index / 10;
    }
    return null;
  }
  const bytesAfter = readBytes();
  const receivedBytes = bytesAfter.every((value) => value !== null) && bytesBefore.every((value) => value !== null)
    ? bytesAfter.reduce((total, value, index) => total + value - bytesBefore[index], 0) : null;
  console.log(JSON.stringify({
    receivedBytes,
    players: count, seconds: (performance.now() - started) / 1000, updatesPerPlayer: seq,
    received, packets, drops, unexpectedLeaves, resources, maximumUpdates: seq * count * (count - 1), delayP50ms: percentile(0.5),
    delayP95ms: percentile(0.95),
  }, null, 2));
} finally {
  await Promise.allSettled(rooms.map((room) => room.leave()));
  server.kill();
}
