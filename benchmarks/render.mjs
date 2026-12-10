import { requireFreePorts } from '../test/ports.js';
import { PROTOCOL_VERSION } from '../server/room.js';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { Client } from '@colyseus/sdk';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const runSeconds = Number(process.env.RUN_SECONDS || 300);
const runs = Number(process.env.RUNS || 3);
await requireFreePorts(28675, 5193);
const server = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT: '28675' }, stdio: 'ignore' });
const frontend = spawn(process.execPath, ['tools/serve.mjs', '5193'], { stdio: 'ignore' });
const rooms = [];
let browser;
let timer;
try {
  for (const url of ['http://localhost:28675/healthz', 'http://localhost:5193/']) {
    let ready = false;
    for (let i = 0; i < 100 && !ready; i++) {
      try { ready = (await fetch(url)).ok; } catch {}
      if (!ready) await sleep(100);
    }
    if (!ready) throw new Error('Service failed to start: ' + url);
  }
  browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  await page.goto('http://localhost:5193/?play&q=low&multiplayerServer=http%3A%2F%2Flocalhost%3A28675');
  await page.waitForFunction(() => window.rb?.ready && document.querySelector('[data-status]')?.textContent === 'Online', null, { timeout: 120000 });
  await page.evaluate(() => { window.rb.ctx.setQuality('low', false); window.rb.ctx.clock.hour = 16.5; window.rb.ctx.clock.paused = true; window.rb.tp(0, 0, 90); });

  async function sample(label) {
    await sleep(1500);
    const result = await page.evaluate(async (duration) => {
      const frames = [];
      let previous = 0;
      const start = performance.now();
      while (performance.now() - start < duration * 1000) {
        const now = await new Promise(requestAnimationFrame);
        if (previous) frames.push(now - previous);
        previous = now;
      }
      frames.sort((a, b) => a - b);
      const gl = window.rb.ctx.renderer.getContext();
      const debug = gl.getExtension('WEBGL_debug_renderer_info');
      const gpu = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'unavailable';
      const renderSamples = [];
      for (let i = 0; i < 12; i++) renderSamples.push(window.rb.bench(10).ms);
      renderSamples.sort((a, b) => a - b);
      return { p50: frames[Math.floor(frames.length * 0.5)], p95: frames[Math.floor(frames.length * 0.95)], frameCount: frames.length, renderP50: renderSamples[6],
        renderP95: renderSamples[11], gpu, info: window.rb.info() };
    }, runSeconds);
    console.log(JSON.stringify({ scenario: label, ...result }));
  }
  for (let run = 1; run <= runs; run++) await sample('solo ' + run);
  const client = new Client('http://localhost:28675');
  const { roomId } = await (await fetch('http://localhost:28675/session')).json();
  let seq = 1;
  for (let i = 0; i < 39; i++) {
    const room = await client.joinById(roomId, { version: PROTOCOL_VERSION });
    room.onMessage('snapshot', () => {});
    room.onMessage('joined', () => {});
    room.onMessage('left', () => {});
    room.onMessage('poses', () => {});
    rooms.push(room);
    if (rooms.length === 3) {
      timer = setInterval(() => {
        seq++;
        rooms.forEach((peer, index) => peer.send('pose', { seq, x: 7 + (index % 8), y: 0, z: Math.floor(index / 8) + Math.sin(seq / 20), yaw: 0, mode: 'walk', teleport: false }));
      }, 1000 / 15);
      for (let run = 1; run <= runs; run++) await sample('four players ' + run);
    }
  }
  for (let run = 1; run <= runs; run++) await sample('forty players moving ' + run);
} finally {
  clearInterval(timer);
  await Promise.allSettled(rooms.map((room) => room.leave()));
  if (browser) await browser.close();
  server.kill();
  frontend.kill();
}
