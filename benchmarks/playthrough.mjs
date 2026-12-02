import { requireFreePorts } from '../test/ports.js';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const duration = Number(process.env.DURATION_SECONDS || 1200);
await requireFreePorts(28679, 5194);
const server = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT: '28679' }, stdio: 'ignore' });
const frontend = spawn(process.execPath, ['tools/serve.mjs', '5194'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const pages = [];
const sockets = [];
const errors = [];
let browser;

try {
  for (const url of ['http://localhost:28679/healthz', 'http://localhost:5194/']) {
    let ready = false;
    for (let attempt = 0; attempt < 100 && !ready; attempt++) {
      try { ready = (await fetch(url)).ok; } catch {}
      if (!ready) await sleep(100);
    }
    assert.ok(ready, url + ' did not start');
  }
  browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    headless: true,
    args: process.env.CHROME_GPU
      ? ['--no-sandbox', '--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--enable-gpu',
        '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding']
      : ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
        '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'],
  });
  for (let index = 0; index < 4; index++) {
    const mobile = index === 3;
    const context = await browser.newContext(mobile
      ? { viewport: { width: 390, height: 640 }, isMobile: true, hasTouch: true }
      : { viewport: { width: 480, height: 270 } });
    if (index === 1) {
      await context.routeWebSocket('**/*', (socket) => {
        sockets[index] = socket;
        socket.connectToServer();
      });
    }
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push('player ' + (index + 1) + ': ' + error.message));
    await page.goto('http://localhost:5194/?play&q=low&multiplayerServer=http%3A%2F%2Flocalhost%3A28679');
    try {
      await page.waitForFunction(() => window.rb?.ready && document.querySelector('[data-status]')?.textContent === 'Connected', null, { timeout: 180000 });
    } catch (error) {
      const details = await page.evaluate(() => ({ ready: window.rb?.ready, fatal: window.rb?.fatal,
        status: document.querySelector('[data-status]')?.textContent, boot: document.querySelector('#boot-msg')?.textContent,
        errors: window.rb?.ctx?.errors }));
      throw new Error('Player ' + (index + 1) + ' did not load: ' + JSON.stringify(details), { cause: error });
    }
    console.log(JSON.stringify({ player: index + 1, connected: true, mobile }));
    await page.evaluate((position) => window.rb.tp(position, 0, 270), 4 + index * 3);
    pages.push(page);
  }
  await Promise.all(pages.map((page) => page.waitForFunction(() =>
    window.rb.ctx.scene.children.filter((child) => child.name === 'remote-player').length === 3,
    null, { timeout: 60000 })));

  await pages[1].locator('[data-toggle]').click();
  await pages[1].locator('input[aria-label="Message"]').fill('Four players exploring together');
  await pages[1].locator('button[type="submit"]').click();
  await Promise.all(pages.map((page) => page.waitForFunction(() =>
    document.querySelector('[data-messages]').textContent.includes('Four players exploring together'),
    null, { timeout: 20000 })));
  await pages[1].locator('[data-toggle]').click();

  await pages[1].evaluate(() => {
    window.__observedReconnect = false;
    new MutationObserver(() => {
      if (document.querySelector('[data-status]').textContent === 'Reconnecting…') window.__observedReconnect = true;
    }).observe(document.querySelector('[data-status]'), { childList: true, subtree: true, characterData: true });
  });
  const idsBefore = await pages[0].evaluate(() => window.rb.ctx.scene.children
    .filter((child) => child.name === 'remote-player').map((child) => child.userData.playerId).sort());
  await sockets[1].close({ code: 4010, reason: 'Simulated connection interruption' });
  await pages[1].waitForFunction(() => window.__observedReconnect &&
    document.querySelector('[data-status]').textContent === 'Connected', null, { timeout: 30000 });
  const idsAfter = await pages[0].evaluate(() => window.rb.ctx.scene.children
    .filter((child) => child.name === 'remote-player').map((child) => child.userData.playerId).sort());
  assert.deepEqual(idsAfter, idsBefore);

  await pages[2].locator('[data-transport="rocket-bike"]').click();
  await pages[0].waitForFunction(() => window.rb.ctx.scene.children.some((child) =>
    child.name === 'remote-player' && child.children.some((part) => part.isMesh && part.visible)),
    null, { timeout: 20000 });

  const origins = await Promise.all(pages.map((page) => page.evaluate(() => window.rb.ctx.avatar.pos.toArray())));
  const greatestMovement = [0, 0, 0, 0];
  const previousFrames = [0, 0, 0, 0];
  const started = Date.now();
  let cycles = 0;
  while (Date.now() - started < duration * 1000) {
    const key = cycles % 2 ? 's' : 'w';
    await Promise.all(pages.slice(0, 3).map((page) => page.keyboard.down(key)));
    const mobile = await pages[3].context().newCDPSession(pages[3]);
    const y = cycles % 2 ? 475 : 325;
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 60, y: 400 }] });
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 60, y }] });
    await sleep(3000);
    await Promise.all(pages.slice(0, 3).map((page) => page.keyboard.up(key)));
    await mobile.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await mobile.detach();

    const states = await Promise.all(pages.map((page) => page.evaluate(() => ({
      status: document.querySelector('[data-status]').textContent,
      gameState: window.rb.ctx.state,
      frame: window.rb.ctx.frame,
      contextLost: window.rb.ctx.renderer.getContext().isContextLost(),
      peers: window.rb.ctx.scene.children.filter((child) => child.name === 'remote-player').length,
      gameErrors: window.rb.ctx.errors,
      position: window.rb.ctx.avatar.pos.toArray(),
    }))));
    for (const [index, state] of states.entries()) {
      assert.equal(state.status, 'Connected');
      assert.equal(state.gameState, 'play');
      assert.equal(state.contextLost, false);
      assert.ok(state.frame > previousFrames[index], 'player frames should advance');
      previousFrames[index] = state.frame;
      assert.equal(state.peers, 3);
      assert.deepEqual(state.gameErrors, []);
      greatestMovement[index] = Math.max(greatestMovement[index],
        Math.hypot(...state.position.map((value, axis) => value - origins[index][axis])));
    }
    assert.deepEqual(errors, []);
    cycles++;
    console.log(JSON.stringify({ elapsedSeconds: Math.round((Date.now() - started) / 1000), cycle: cycles, states }));
    await sleep(Math.min(12000, Math.max(0, duration * 1000 - (Date.now() - started))));
  }
  assert.ok(greatestMovement.every((distance) => distance > 0.3), 'every player should move');
  console.log(JSON.stringify({ result: 'passed', players: pages.length, cycles, durationSeconds: duration, greatestMovement }));
} finally {
  if (browser) await browser.close();
  server.kill();
  frontend.kill();
}
