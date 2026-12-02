// Headless snapshot / bench / boot check. Each call runs its own Chrome, so agents can use it in parallel.
//
// node tools/snap.mjs "<url>" [out.png | out.jpg] [--w 1280] [--h 720] [--dpr 1] [--mobile]
//                     [--eval "<async js body; return a value>"] [--frames 8] [--bench] [--timeout 120] [--check]
//
// Waits for window.rb.ready, runs --eval, renders --frames frames, optionally benches, then screenshots.
// Prints console errors and warnings. --check exits 1 if any console error or exception happened.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const argv = process.argv.slice(2);
const opt = { w: 1280, h: 720, dpr: 1, frames: 8, timeout: 120 };
const pos = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--mobile' || a === '--bench' || a === '--check') opt[a.slice(2)] = true;
  else if (a.startsWith('--')) opt[a.slice(2)] = argv[++i];
  else pos.push(a);
}
const [url, out] = pos;
if (!url) { console.error('usage: node tools/snap.mjs <url> [out.png] [--eval js] [--bench] [--check]'); process.exit(2); }
for (const k of ['w', 'h', 'dpr', 'frames', 'timeout']) opt[k] = Number(opt[k]);

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'snap-'));
const chrome = spawn(CHROME, [
  '--headless=new', `--user-data-dir=${dir}`, '--remote-debugging-port=0', `--window-size=${opt.w},${opt.h}`,
  '--hide-scrollbars', '--mute-audio', '--no-first-run', '--no-default-browser-check', '--ignore-gpu-blocklist',
  '--enable-gpu-rasterization', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows', ...(process.env.SNAP_SWIFTSHADER ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : []),
  'about:blank',
], { stdio: ['ignore', 'ignore', 'ignore'] });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, msgId = 0;
const pending = new Map();
const logs = [];
let errors = 0;

function cleanup() {
  try { ws && ws.close(); } catch {}
  try { chrome.kill('SIGKILL'); } catch {}
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
}
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });   // no orphan Chrome when killed
function send(method, params = {}) {
  const id = ++msgId;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}
async function evaluate(expression, awaitPromise = true) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}

const deadline = Date.now() + opt.timeout * 1000;
try {
  let port;
  while (!port) {
    if (Date.now() > deadline) throw new Error('chrome did not start');
    try { port = fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch { await sleep(100); }
  }
  let page;
  while (!page) {
    try { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page'); } catch {}
    if (!page) await sleep(100);
  }
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id); pending.delete(m.id);
      m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
      return;
    }
    if (m.method === 'Runtime.consoleAPICalled') {
      const t = m.params.type;
      const text = m.params.args.map((a) => a.value ?? a.description ?? '').join(' ');
      if (t === 'error' || t === 'warning' || t === 'assert') logs.push(`[console.${t}] ${text}`);
      if (t === 'error' || t === 'assert') errors++;
    } else if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      logs.push(`[exception] ${d.exception?.description || d.text}`); errors++;
    } else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
      logs.push(`[log.error] ${m.params.entry.text} ${m.params.entry.url || ''}`); errors++;
    }
  };
  await send('Runtime.enable'); await send('Page.enable'); await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: opt.w, height: opt.h, deviceScaleFactor: opt.dpr, mobile: !!opt.mobile });
  if (opt.mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await send('Page.navigate', { url });
  let state;
  while (true) {
    if (Date.now() > deadline) throw new Error('timed out waiting for rb.ready');
    await sleep(250);
    try { state = await evaluate('window.rb ? (window.rb.fatal ? "fatal:" + window.rb.fatal : (window.rb.ready ? "ready" : "loading")) : "none"', false); } catch { continue; }
    if (state === 'ready' || String(state).startsWith('fatal:')) break;
  }
  if (state !== 'ready') throw new Error(state);
  if (opt.eval) {
    const v = await evaluate(`(async () => { ${opt.eval} })()`);
    if (v !== undefined) console.log('eval:', JSON.stringify(v));
  }
  await evaluate(`rb.frames(${opt.frames})`);
  if (opt.bench) console.log('bench:', JSON.stringify(await evaluate('rb.bench(120)')));
  const info = await evaluate('rb.info()');
  console.log('info:', JSON.stringify(info));
  if (out) {
    await sleep(50);
    const shot = await send('Page.captureScreenshot', /\.jpe?g$/i.test(out) ? { format: 'jpeg', quality: 85 } : { format: 'png' });   // .jpg out: about 8x smaller
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
    console.log('wrote', out);
  }
} catch (e) {
  logs.push(`[snap] ${e.message}`); errors++;
} finally {
  for (const l of logs) console.log(l.slice(0, 600));
  cleanup();
}
if (opt.check && errors) { console.log(`FAIL: ${errors} error(s)`); process.exit(1); }
if (opt.check) console.log('PASS');
process.exit(0);
