// Load test of the multiplayer server, on this machine only. It starts the server itself, so that it can read its processor
// time and event-loop delay, and refuses any address that is not this machine.
//   node tools/load.mjs --players 80 --seconds 20 --shape mixed     spread: all over campus; crowd: all within 50 m;
//                                                                   mixed: half of them around the spawn (default)
//     --old 0.1      this share are pages without the compact stream         --server DIR   test the server in another folder
//     --env K=V,K=V  environment for the server                              --port 2601
//   node tools/load.mjs --test rush | restart | garbage | lobbies
// Bots speak the protocol over bare sockets: the SDK would cost more than the server does. One in eight decodes what it gets.
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { createDecoder } from '../server/wire.js';

const core = createRequire(createRequire(import.meta.url).resolve('@colyseus/core'));
const { Packr, unpack } = core('msgpackr'), { WebSocket } = createRequire(createRequire(import.meta.url).resolve('@colyseus/ws-transport'))('ws');
const { values: arg } = parseArgs({ options: {
  players: { type: 'string', default: '40' }, seconds: { type: 'string', default: '20' }, shape: { type: 'string', default: 'mixed' }, old: { type: 'string', default: '0' },
  server: { type: 'string', default: '.' }, env: { type: 'string', default: '' }, port: { type: 'string', default: '2601' }, host: { type: 'string', default: 'http://127.0.0.1' }, test: { type: 'string', default: '' },
} });
const base = `${arg.host}:${arg.port}`;
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname)) throw new Error('Only this machine: never load-test the live server.');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const env = Object.fromEntries(arg.env.split(',').filter(Boolean).map((s) => s.split('=')));

// ---------------------------------------------------------------- the server, with a probe inside
const PROBE = `import{monitorEventLoopDelay as m}from'node:perf_hooks';const d=m({resolution:20});d.enable();process.on('message',()=>{const c=process.cpuUsage();
process.send({cpu:(c.user+c.system)/1000,p50:d.percentile(50)/1e6-20,p99:d.percentile(99)/1e6-20,max:d.max/1e6-20,rss:process.memoryUsage.rss()/1e6});d.reset()});process.channel.unref()`;
async function startServer() {
  const child = spawn(process.execPath, [...(process.env.PROF ? ['--cpu-prof', '--cpu-prof-dir=' + process.env.PROF] : []), '--import', 'data:text/javascript,' + encodeURIComponent(PROBE), 'server/index.js'],
    { cwd: resolve(arg.server), env: { ...process.env, NODE_ENV: 'production', ...env, PORT: arg.port }, stdio: ['ignore', process.env.SERVER_LOG ? 'inherit' : 'ignore', 'inherit', 'ipc'] });
  for (let i = 0; ; i++) {
    try { if ((await fetch(base + '/healthz')).ok) break; } catch {}
    if (i > 100) throw new Error('The server did not start');
    await sleep(100);
  }
  return { child, probe: () => new Promise((r) => { child.once('message', r); child.send(0); }), stop: () => new Promise((r) => { child.once('exit', r); child.kill('SIGTERM'); }) };
}

// Instructions the server has run (macOS): its milliseconds double when the Mac puts a quiet process on a slow core.
const METER = `import ctypes,sys
b=(ctypes.c_uint64*64)()
ctypes.CDLL('/usr/lib/libproc.dylib').proc_pid_rusage(int(sys.argv[1]),4,b)
print(b[31])`;
const instructions = (pid) => { try { return +execFileSync('python3', ['-c', METER, String(pid)], { stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return NaN; } };

// ---------------------------------------------------------------- a bot
const packr = new Packr({ useRecords: false });
const frame = (type, message) => { const body = packr.pack(message), b = Buffer.allocUnsafe(2 + type.length + body.length); b[0] = 13; b[1] = 0xa0 | type.length; b.write(type, 2, 'latin1'); body.copy(b, 2 + type.length); return b; };
const LOOK = { skin: '#E6B591', hairStyle: 'short', hairColor: '#3B2519', top: 'GT tee', topColor: '#003057', bottom: 'shorts', bottomColor: '#C3B091', shoes: 'white sneakers', hat: 'none' };
const session = async () => (await (await fetch(base + '/session')).json()).roomId;
async function seat(roomId, options) {
  const r = await fetch(`${base}/matchmake/joinById/${roomId}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(options) });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || 'HTTP ' + r.status);
  return j;
}
const rnd = (a, b) => a + Math.random() * (b - a);
function bot(i, n) {
  const crowd = arg.shape === 'crowd' || (arg.shape === 'mixed' && i % 2 === 0), car = i % 5 === 4;
  const b = { old: i < n * +arg.old, crowd, car, bytes: 0, messages: 0, poses: 0, seen: new Map(), gaps: [], errors: 0, watch: i % 8 === 0, seq: 0, last: 0, sent: 0,
    x: crowd ? rnd(-35, 35) : rnd(-700, 700), z: crowd ? rnd(-35, 35) : rnd(-700, 700), y: 3, yaw: rnd(0, 6), turn: 0, speed: 0, until: 0, dead: false };
  b.walk = (now) => {   // walks or drives for some seconds, then stands for some; turns as it goes
    const dt = 1 / 15;
    if (now > b.until) { b.speed = Math.random() < 0.7 ? (car ? rnd(6, 18) : rnd(3, 7)) : 0; b.turn = rnd(-0.5, 0.5); b.until = now + rnd(2000, 8000); }
    if (Math.hypot(b.x, b.z) > (crowd ? 40 : 800)) b.yaw = Math.atan2(-b.x, b.z);
    if (b.speed) { b.yaw += b.turn * dt; b.x += Math.sin(b.yaw) * b.speed * dt; b.z -= Math.cos(b.yaw) * b.speed * dt; b.y = 3 + Math.sin(b.x / 30); }
    if (!b.speed && now - b.last < 2000) return;
    b.last = now; b.sent++;
    b.send('pose', { x: b.x, y: b.y, z: b.z, yaw: b.yaw, mode: car ? 'veh:solar' : 'walk', seq: ++b.seq, teleport: false, t: Math.round(now) });
  };
  b.send = (type, message) => { if (b.ws?.readyState === 1) b.ws.send(frame(type, message)); };
  b.join = async (roomId) => {
    const j = await seat(roomId, { version: 3, browser: 'bot-browser-' + i, ...(b.old ? {} : { lite: 1 }) });
    b.id = j.sessionId; b.room = roomId; b.decode = createDecoder();
    const ws = (b.ws = new WebSocket(`${base.replace('http', 'ws')}/${j.processId}/${roomId}?sessionId=${j.sessionId}`));
    await new Promise((ok, no) => {
      ws.on('error', no); ws.on('close', () => { b.dead = true; no(new Error('closed')); });
      ws.on('message', (data) => {
        b.bytes += data.length + (data.length > 125 ? 4 : 2); b.messages++;
        if (data[0] === 10) { ws.send(Uint8Array.of(10)); ok(); }
        else if (data[0] === 11) no(new Error(data.toString('latin1', 2)));
        else if (b.watch) b.read(data);
      });
    });
    b.send('name', 'Bot ' + i); b.send('look', LOOK); b.send('snapshot');
  };
  // What a page would get: is each player where that bot really is, and how long between two poses of one near by
  b.read = (data) => {
    const n = data[1] & 31, type = data.toString('latin1', 2, 2 + n), now = performance.now();
    const list = type === 'p' ? b.decode(data.subarray(3)) : type === 'poses' ? unpack(data.subarray(2 + n)).map(([id, , x, y, z]) => ({ id, x, y, z })) : [];
    b.poses += list.length;
    for (const p of list) if (p.id !== b.id) { b.seen.set(p.id, p); p.at = now; }
  };
  b.leave = () => { b.ws?.removeAllListeners('close'); b.ws?.close(); };
  return b;
}

// ---------------------------------------------------------------- measurements
async function joinAll(n, perSecond = 50) {
  const bots = [];
  for (let i = 0; i < n; i++) {
    const b = bot(i, n);
    for (let attempt = 0; ; attempt++) {   // the server lets only so many in per second
      try { await b.join(await session()); break; } catch (e) { if (attempt > 100) throw e; await sleep(200); }
    }
    bots.push(b);
    await sleep(1000 / perSecond);
  }
  return bots;
}
function run(bots) {
  const timers = bots.map((b) => setTimeout(() => { b.timer = setInterval(() => b.walk(performance.now()), 1000 / 15); }, rnd(0, 67)));
  return () => { timers.forEach(clearTimeout); bots.forEach((b) => clearInterval(b.timer)); };
}
async function measure(server, bots, seconds) {
  await server.probe();
  const before = await server.probe(), i0 = instructions(server.child.pid), t0 = performance.now(), from = bots.map((b) => [b.bytes, b.messages, b.sent]);
  await sleep(seconds * 1000);
  const after = await server.probe(), i1 = instructions(server.child.pid), s = (performance.now() - t0) / 1000;
  const bytes = bots.reduce((a, b, i) => a + b.bytes - from[i][0], 0) / s, messages = bots.reduce((a, b, i) => a + b.messages - from[i][1], 0) / s, posed = bots.reduce((a, b, i) => a + b.sent - from[i][2], 0) / s;
  const near = [], far = [], missing = [], byId = new Map(bots.map((b) => [b.id, b]));
  for (const b of bots) if (b.watch) for (const o of bots) {
    if (o === b || o.room !== b.room) continue;
    const p = b.seen.get(o.id);
    if (!p) { missing.push(o.id); continue; }
    (Math.hypot(o.x - b.x, o.z - b.z) < 120 ? near : far).push(Math.hypot(p.x - o.x, p.z - o.z));
  }
  const worst = (list) => (list.length ? +Math.max(...list).toFixed(1) : null);
  return { players: bots.length, lobbies: new Set([...byId.values()].map((b) => b.room)).size, kBps: +(bytes / 1000).toFixed(1), MBperHour: +(bytes * 3600 / 1e6).toFixed(0), BpsPerPlayer: Math.round(bytes / bots.length), msgps: Math.round(messages), posesIn: Math.round(posed),
    cpuMsPerS: +((after.cpu - before.cpu) / s).toFixed(1), MinstrPerS: Math.round((i1 - i0) / s / 1e6), lagP50: +after.p50.toFixed(1), lagP99: +after.p99.toFixed(1), lagMax: +after.max.toFixed(1), rssMB: Math.round(after.rss), offNear: worst(near), offFar: worst(far), missing: missing.length, dropped: bots.filter((b) => b.dead).length };
}

const server = await startServer();
let stop = () => {}, bots = [];
try {
  if (!arg.test) {
    bots = await joinAll(+arg.players);
    stop = run(bots);
    await sleep(+(process.env.WARM || 5) * 1000);
    console.log(JSON.stringify({ shape: arg.shape, old: +arg.old, ...await measure(server, bots, +arg.seconds) }));
  }
} finally {
  stop();
  bots.forEach((b) => b.leave());
  await server.stop();
}
