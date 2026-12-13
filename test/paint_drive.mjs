// Drives pages for Last Jacket Standing checks (benches, play-throughs, pictures). Runs on the ICE GPU node through icerun.sh.
//   PORT=5291 [MP=28691] node test/paint_drive.mjs <script.mjs>
// The script exports default async ({ open, sleep, shot, log, base, mp }) => {}. open(query, { mobile, w, h }) -> page, with
// page.ev(js) (an async function body; `rb`, `c` = rb.ctx in scope). Pictures go to out/paint/ as 1280x720 jpg.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { chromium } from 'playwright';

const PORT = +(process.env.PORT || 5291), MP = process.env.MP ? +process.env.MP : 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const kids = [spawn(process.execPath, ['tools/serve.mjs', String(PORT)], { stdio: 'ignore' })];
if (MP) kids.push(spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT: String(MP) }, stdio: 'ignore' }));
const stop = () => { for (const k of kids) try { k.kill('SIGKILL'); } catch {} };
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { stop(); process.exit(1); });
const OUT = process.env.OUT || 'out/paint';
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => console.log(...a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))));
let browser;
try {
  for (const url of [`http://localhost:${PORT}/`, ...(MP ? [`http://localhost:${MP}/healthz`] : [])]) {
    let ok = false;
    for (let i = 0; i < 100 && !ok; i++) { try { ok = (await fetch(url)).ok; } catch {} if (!ok) await sleep(150); }
    if (!ok) throw new Error(url + ' did not start');
  }
  browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, headless: true, args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--autoplay-policy=no-user-gesture-required'] });
  const base = `http://localhost:${PORT}/`, mpq = MP ? `&multiplayerServer=http%3A%2F%2Flocalhost%3A${MP}` : '';
  async function open(query, o = {}) {
    const ctxo = o.mobile ? { viewport: { width: o.w || 390, height: o.h || 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width: o.w || 1280, height: o.h || 720 } };
    const context = await browser.newContext(ctxo);
    await context.addInitScript(() => { try { localStorage['ramblin:welcome'] = 'true'; } catch {} });
    // o.lag (ms): this page's messages go and come that much late, once window.__lag is set (after the handshake: page.lag)
    if (o.lag) await context.addInitScript(() => { const WS = window.WebSocket; const later = (fn) => { const L = window.__lag || 0; if (L) setTimeout(fn, L); else fn(); }; window.WebSocket = class extends WS { send(d) { later(() => { if (this.readyState === 1) super.send(d); }); } set onmessage(f) { super.onmessage = f && ((e) => later(() => f.call(this, e))); } get onmessage() { return super.onmessage; } addEventListener(t, f, x) { return super.addEventListener(t, t === 'message' ? (e) => later(() => f.call(this, e)) : f, x); } }; });
    const page = await context.newPage();
    page.lag = o.lag || 0;
    page.errors = [];
    page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text().slice(0, 300)); });
    page.on('pageerror', (e) => page.errors.push('pageerror ' + String(e).slice(0, 300)));
    page.ev = (body, arg) => page.evaluate(new Function('arg', `const rb = window.rb, c = rb && rb.ctx; return (async () => { ${body} })();`), arg);
    await page.goto(base + '?' + query + (o.mp === false ? '' : mpq), { timeout: 180000 });
    await page.waitForFunction(() => window.rb?.ready && window.rb.ctx.paint, null, { timeout: 180000 });
    return page;
  }
  const shot = async (page, name) => { await page.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 82 }); log('picture', name); };
  const script = (await import(new URL(process.argv[2], `file://${process.cwd()}/`).href)).default;
  await script({ open, sleep, shot, log, base, mp: MP });
} catch (e) { console.log('DRIVE FAILED', e?.stack || e); process.exitCode = 1; }
finally { try { await browser?.close(); } catch {} stop(); }
