// Load test of the multiplayer server, on this machine only. It starts the server itself, so that it can read its processor
// time and event-loop delay, and refuses any address that is not this machine.
//   node tools/load.mjs --players 80 --seconds 20 --shape mixed     spread: all over campus; crowd: all within 50 m;
//                                                                   mixed: half of them around the spawn (default)
//     --old 0.1      this share are pages without the compact stream         --server DIR   test the server in another folder
//     --env K=V,K=V  environment for the server                              --port 2601
//     --cpu 50       ms of processor time it may use in a second (Render's 0.1 CPU is 100 ms of a slower core: about 50 here)
//   node tools/load.mjs --test rush | asks | joins | restart | garbage | party     what each of them does is said below; fails with an error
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
  server: { type: 'string', default: '.' }, env: { type: 'string', default: '' }, port: { type: 'string', default: '2601' }, host: { type: 'string', default: 'http://127.0.0.1' }, test: { type: 'string', default: '' }, cpu: { type: 'string', default: '0' },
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
    if (i > 300) { child.kill('SIGKILL'); throw new Error('The server did not start'); }
    await sleep(100);
  }
  if (+arg.cpu) spawn('python3', ['-c', BRAKE, String(child.pid), arg.cpu], { stdio: 'inherit' });
  return { child, probe: () => new Promise((r) => { child.once('message', r); child.send(0); }), stop: () => new Promise((r) => { child.once('exit', r); child.kill('SIGCONT'); child.kill('SIGTERM'); }) };
}

// --cpu 50: the server gets only that many ms of processor time in a second, as in a container with a quota (macOS). In every
// tenth of a second it runs until its share is used up, and stands still for the rest.
const BRAKE = `import ctypes,os,signal,sys,time
pid,quota=int(sys.argv[1]),float(sys.argv[2])/10
lib,b=ctypes.CDLL('/usr/lib/libproc.dylib'),(ctypes.c_uint64*64)()
def used(): return (b[2]+b[3])*125/3/1e6 if lib.proc_pid_rusage(pid,4,b)==0 else sys.exit()
def tell(sig):
  try: os.kill(pid,sig)
  except ProcessLookupError: sys.exit()
while True:
  start,t,stopped=used(),time.time(),False
  while (left:=t+0.1-time.time())>0:
    if not stopped and used()-start>=quota: tell(signal.SIGSTOP); stopped=True
    time.sleep(left if stopped else 0.001)
  if stopped: tell(signal.SIGCONT)`;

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
  const near = [], far = [], missing = [];
  for (const b of bots) if (b.watch) for (const o of bots) {
    if (o === b) continue;
    const p = b.seen.get(o.id);
    if (!p) { missing.push(o.id); continue; }
    (Math.hypot(o.x - b.x, o.z - b.z) < 120 ? near : far).push(Math.hypot(p.x - o.x, p.z - o.z));
  }
  const worst = (list) => (list.length ? +Math.max(...list).toFixed(1) : null);
  return { players: bots.length, kBps: +(bytes / 1000).toFixed(1), MBperHour: +(bytes * 3600 / 1e6).toFixed(0), BpsPerPlayer: Math.round(bytes / bots.length), msgps: Math.round(messages), posesIn: Math.round(posed),
    cpuMsPerS: +((after.cpu - before.cpu) / s).toFixed(1), MinstrPerS: Math.round((i1 - i0) / s / 1e6), lagP50: +after.p50.toFixed(1), lagP99: +after.p99.toFixed(1), lagMax: +after.max.toFixed(1), rssMB: Math.round(after.rss), offNear: worst(near), offFar: worst(far), missing: missing.length, dropped: bots.filter((b) => b.dead).length };
}

// ---------------------------------------------------------------- tests of single dangers
const ask = async () => (await fetch(base + '/lobbies')).json();
const must = (ok, what) => { if (!ok) throw new Error('FAILED: ' + what); };
const at = (list, f) => Math.round(list.toSorted((a, b) => a - b)[Math.floor(list.length * f)] ?? 0);
// `n` times `one`, spread over `ms`: { how often each outcome, how long they took }
async function many(n, ms, one) {
  const outcome = {}, took = [];
  await Promise.all(Array.from({ length: n }, async (_, i) => {
    await sleep((i / n) * ms);
    const t = performance.now();
    let what;
    try { what = await one(i) || 'ok'; } catch (e) { what = e.message; }
    outcome[what] = (outcome[what] || 0) + 1;
    took.push(performance.now() - t);
  }));
  return { outcome, ms50: at(took, 0.5), ms95: at(took, 0.95), msMax: at(took, 0.999) };
}
async function costs(fn) {
  await server.probe();
  const a = await server.probe(), result = await fn(), b = await server.probe();
  return { ...result, cpuMs: Math.round(b.cpu - a.cpu), lagMax: Math.round(b.max), rssMB: Math.round(b.rss) };
}
const TESTS = {
  // 500 players at the door within 2 s, while 20 play. Nobody retries.
  async rush() {
    bots = await joinAll(20, 4); stop = run(bots);
    const late = [], out = await costs(() => many(500, 2000, async (i) => { const b = bot(i, 500); await b.join(await session()); late.push(b); }));
    const [world] = (await ask()).lobbies;
    bots.push(...late);
    must(world.n <= world.max, 'too many are in');
    must(world.n === 20 + late.length, 'seats are lost: ' + JSON.stringify(world));
    must(bots.every((b) => !b.dead), 'a player was thrown out');
    return out;
  },
  // 3000 times /lobbies and /session in 3 s
  asks: () => costs(() => many(3000, 3000, async (i) => { await (await fetch(base + (i % 4 ? '/lobbies' : '/session'))).arrayBuffer(); })),
  // --players stand still; 20 more come one after the other and go again: what one visit costs the newcomer and the others
  async joins() {
    bots = await joinAll(+arg.players, 20); stop = run(bots); await sleep(1500); stop();
    await sleep(3000);
    const total = () => bots.reduce((n, b) => n + b.bytes, 0), t0 = total();
    await sleep(5000);
    const idle = (total() - t0) / 5, from = total(), t = performance.now();
    let own = 0;
    const out = await costs(async () => {
      for (let i = 0; i < 20; i++) { const b = bot(1000 + i, 1); await b.join(await session()); await sleep(200); b.walk(1e9); await sleep(300); own += b.bytes; b.leave(); await sleep(50); }
      await sleep(1500);
      return {};
    });
    return { players: bots.length, kBNewcomer: +(own / 20000).toFixed(1), kBOthers: +((total() - from - idle * (performance.now() - t) / 1000) / 20000).toFixed(1), cpuMsEach: +(out.cpuMs / 20).toFixed(1) };
  },
  // The server is killed with 60 connected and starts again. They come back as the page does: each tries its old place,
  // then asks for a new one after 3 to 30 s, and four times more when there is a crowd at the door.
  async restart() {
    bots = await joinAll(60, 4); stop = run(bots);
    stop(); server.child.kill('SIGKILL');
    await sleep(500);
    must(bots.every((b) => b.dead), 'the server lives');
    const t = performance.now(), back = [];
    server = await startServer();
    const up = Math.round(performance.now() - t), old = bots;
    bots = [];
    const out = await costs(() => many(60, 0, async (i) => {
      await sleep(rnd(100, 4000));
      await fetch(`${base}/matchmake/reconnect/${old[i].room}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"reconnectionToken":"x"}' });
      await sleep(rnd(3000, 30000));
      for (let n = 0; ; n++) {
        const b = bot(i, 60);
        try { await b.join(await session()); bots.push(b); back.push(performance.now() - t); return n ? 'in after ' + n + ' more' : 'in at once'; }
        catch (e) { if (n === 4 || !/many/.test(e.message)) throw e; await sleep(rnd(1000, 2000) * (n + 1)); }
      }
    }));
    must(bots.length === 60, 'not all are back: ' + JSON.stringify(out));
    return { upAfterMs: up, outcome: out.outcome, allBackAfterMs: at(back, 1 - 1e-9), cpuMs: out.cpuMs, lagMax: out.lagMax };
  },
  // Twenty that send rubbish in every form, beside ten that play
  async garbage() {
    bots = await joinAll(30, 4);
    const bad = bots.splice(0, 20);
    stop = run(bots);
    const noise = (n) => Uint8Array.from({ length: n }, () => Math.random() * 256), word = () => 'pose,party,pm,look,name,chat,report,snapshot,x'.split(',')[Math.floor(Math.random() * 9)];
    const value = (d = 0) => [null, 1e308, -1, 'x'.repeat(3000), true, [], {}, { x: { y: [] } }, '__proto__', NaN, { op: 'create', game: 'x' }, { op: 'start' }, ['all', 'state', [1, 2]]][Math.floor(Math.random() * 13)] ?? (d < 3 ? { x: value(d + 1), id: value(d + 1), op: value(d + 1), seq: 1 } : null);
    const out = await costs(() => many(6000, 12000, async (i) => {
      const { ws } = bad[i % 20];
      if (ws.readyState !== 1) return 'cut off';
      const kind = i % 7;
      if (kind === 6 && i > 5000) ws.send(noise(5000)); else if (kind === 5) ws.send('text'); else if (kind === 4) { const b = noise(60); b[0] = 13; ws.send(b); }
      else if (kind === 3) ws.send(noise(1 + (i % 50)).map((x, j) => (j ? x : 10 + (x % 12)))); else ws.send(frame(word(), value()));
      return 'sent';
    }));
    bad.forEach((b) => b.leave());
    must((await fetch(base + '/healthz')).ok, 'the server is ill');
    must(bots.every((b) => !b.dead), 'a player was thrown out');
    return out;
  },
  // A live round of eight all over campus: what it costs, and that they see each other although they are far apart
  async party() {
    bots = await joinAll(8, 4);
    bots.forEach((b, i) => { b.crowd = false; b.watch = true; b.x = i * 180 - 700; b.z = (i % 2) * 400; });
    stop = run(bots);
    bots[0].send('party', { op: 'create', game: 'dining', live: true });
    await sleep(300);
    for (const b of bots.slice(1)) b.send('party', { op: 'join', id: 1 });
    await sleep(300);
    bots[0].send('party', { op: 'start' });
    const state = [12.3, 0, 4.5, 6.7, ...Array(5).fill([0.123, 1, 2, 3]).flat(), ...Array.from({ length: 10 }, (_, i) => [i * 2, 1, 1.2, 3.4, 250.6, -120.7, 0]).flat()], timer = setInterval(() => bots[0].send('pm', ['all', 'state', state]), 200);
    await sleep(3000);
    const out = await measure(server, bots, 10);
    clearInterval(timer);
    must(out.offFar < 20, 'they see each other late');
    return out;
  },
};

let server = await startServer(), stop = () => {}, bots = [];
try {
  if (arg.test) console.log(JSON.stringify({ test: arg.test, ...await TESTS[arg.test]() }));
  else {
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
