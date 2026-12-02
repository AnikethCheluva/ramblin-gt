import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { Client } from '@colyseus/sdk';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const server = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT: '2567' }, stdio: 'ignore' });
const frontend = spawn(process.execPath, ['tools/serve.mjs', '5193'], { stdio: 'ignore' });
const rooms = [];
let browser;
let timer;
try {
  for (const url of ['http://localhost:2567/healthz', 'http://localhost:5193/']) {
    let ready = false;
    for (let i = 0; i < 100 && !ready; i++) {
      try { ready = (await fetch(url)).ok; } catch {}
      if (!ready) await sleep(100);
    }
    if (!ready) throw new Error('Service failed to start: ' + url);
  }
  browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, headless: true,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  await page.goto('http://localhost:5193/?play&q=low');
  await page.waitForFunction(() => window.rb?.ready && document.querySelector('[data-status]')?.textContent === 'Connected', null, { timeout: 120000 });
  await page.evaluate(() => { window.rb.ctx.setQuality('low', false); window.rb.tp(0, 0, 90); });

  async function sample(label) {
    await sleep(1500);
    const result = await page.evaluate(async () => {
      const frames = [];
      let previous = 0;
      while (frames.length < 150) {
        const now = await new Promise(requestAnimationFrame);
        if (previous) frames.push(now - previous);
        previous = now;
      }
      frames.sort((a, b) => a - b);
      return { p50: frames[75], p95: frames[142], info: window.rb.info() };
    });
    console.log(JSON.stringify({ scenario: label, ...result }));
  }
  await sample('solo');
  const client = new Client('http://localhost:2567');
  const { roomId } = await (await fetch('http://localhost:2567/session')).json();
  for (let i = 0; i < 39; i++) {
    const room = await client.joinById(roomId, { version: 1 });
    room.onMessage('snapshot', () => {});
    room.onMessage('joined', () => {});
    room.onMessage('left', () => {});
    room.onMessage('pose', () => {});
    rooms.push(room);
    if (rooms.length === 3) {
      for (let j = 0; j < rooms.length; j++) rooms[j].send('pose', { seq: 1, x: 7 + j, y: 0, z: j, yaw: 0, mode: 'walk', teleport: false });
      await sample('four players');
    }
  }
  let seq = 1;
  timer = setInterval(() => {
    seq++;
    rooms.forEach((room, i) => room.send('pose', { seq, x: 7 + (i % 8), y: 0, z: Math.floor(i / 8) + Math.sin(seq / 20), yaw: 0, mode: 'walk', teleport: false }));
  }, 1000 / 15);
  await sample('forty players moving');
} finally {
  clearInterval(timer);
  await Promise.allSettled(rooms.map((room) => room.leave()));
  if (browser) await browser.close();
  server.kill();
  frontend.kill();
}
