import { requireFreePorts } from './ports.js';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

await requireFreePorts(28674, 5192);
const server = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT: '28674' }, stdio: 'ignore' });
const frontend = spawn(process.execPath, ['tools/serve.mjs', '5192'], { stdio: 'ignore' });
const children = [server, frontend];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let browser;

try {
  for (const url of ['http://localhost:28674/healthz', 'http://localhost:5192/']) {
    let ready = false;
    for (let i = 0; i < 100 && !ready; i++) {
      try { ready = (await fetch(url)).ok; } catch {}
      if (!ready) await sleep(100);
    }
    assert.ok(ready, url + ' did not start');
  }
  browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    headless: true,
    args: process.platform === 'darwin' ? ['--use-angle=metal', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] : process.env.CHROME_GPU
      ? ['--no-sandbox', '--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding']
      : ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
  });
  const firstContext = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const secondContext = await browser.newContext(process.env.TEST_MOBILE
    ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
    : { viewport: { width: 960, height: 540 } });
  if (process.env.TEST_LATENCY) {
    await secondContext.routeWebSocket('**/*', (socket) => {
      const remote = socket.connectToServer();
      function forwardInOrder(source, target) {
        let last = 0;
        let sequence = 0;
        source.onMessage((message) => {
          sequence++;
          const now = Date.now();
          const due = Math.max(now + (sequence % 2 ? 40 : 60), last + 1);
          last = due;
          setTimeout(() => { try { target.send(message); } catch {} }, due - now);
        });
      }
      forwardInOrder(socket, remote);
      forwardInOrder(remote, socket);
    });
  }
  const first = await firstContext.newPage();
  const second = await secondContext.newPage();
  await Promise.all([first, second].map((page) => page.goto('http://localhost:5192/?play&q=low&multiplayerServer=http%3A%2F%2Flocalhost%3A28674')));
  await Promise.all([first, second].map((page) => page.waitForFunction(() =>
    window.rb?.ready && document.querySelector('[data-status]')?.textContent === 'Online', null, { timeout: 120000 })));
  await second.evaluate(() => window.rb.tp(8, 0, 270));
  await first.waitForFunction(() => window.rb.ctx.scene.children.some((child) =>
    child.name === 'remote-player' && Math.abs(child.position.x - 8) < 1), null, { timeout: 15000 });

  if (process.env.TEST_MOBILE) {
    const cdp = await second.context().newCDPSession(second);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 60, y: 400 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 60, y: 325 }] });
    try {
      await second.waitForFunction(() => window.rb.ctx.avatar.pos.x < 7.5, null, { timeout: 20000 });
    } catch (error) {
      const state = await second.evaluate(() => ({
        position: window.rb.ctx.avatar.pos.toArray(), state: window.rb.ctx.state,
        touch: window.rb.ctx.input.state.touch, input: window.rb.ctx.input.move,
        contextLost: window.rb.ctx.renderer.getContext().isContextLost(),
        hit: document.elementFromPoint(60, 400)?.outerHTML.slice(0, 200),
      }));
      throw new Error('Touch movement failed: ' + JSON.stringify(state), { cause: error });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await cdp.detach();
  } else {
    await second.keyboard.down('w');
    await second.waitForFunction(() => window.rb.ctx.avatar.pos.x < 7.5, null, { timeout: 20000 });
    await second.keyboard.up('w');
  }
  await second.waitForFunction(() => window.rb.ctx.avatar.vel.length() < 0.05, null, { timeout: 10000 });
  const movedX = await second.evaluate(() => window.rb.ctx.avatar.pos.x);
  await first.waitForFunction((x) => window.rb.ctx.scene.children.some((child) =>
    child.name === 'remote-player' && Math.abs(child.position.x - x) < 1), movedX, { timeout: 15000 });

  await second.keyboard.down('w');
  await second.locator('[data-toggle]').click();
  await second.keyboard.up('w');
  assert.equal(await second.evaluate(() => window.rb.ctx.input.held('forward')), false);
  await second.waitForFunction(() => window.rb.ctx.avatar.vel.length() < 0.05, null, { timeout: 10000 });   // the last steps, on a slow machine
  const beforeChat = await second.evaluate(() => window.rb.ctx.avatar.pos.toArray());
  await second.locator('input[aria-label="Message"]').fill('Hello campus');
  await second.locator('input[aria-label="Message"]').press('w');
  const afterChat = await second.evaluate(() => window.rb.ctx.avatar.pos.toArray());
  assert.ok(Math.hypot(...beforeChat.map((value, i) => value - afterChat[i])) < 0.2);
  await second.locator('button[type="submit"]').click();
  await first.getByRole('button', { name: 'Chat (1)' }).waitFor({ timeout: 10000 });
  await first.locator('[data-toggle]').click();
  await first.getByRole('log').getByText('Hello campus', { exact: false }).waitFor({ timeout: 10000 });
  assert.equal(await first.locator('[data-toggle]').getAttribute('aria-expanded'), 'true');
  await sleep(1100);
  await second.locator('input[aria-label="Message"]').fill('<img src=x onerror=alert(1)>');
  await second.locator('input[aria-label="Message"]').press('Enter');
  await first.getByRole('log').getByText('<img src=x onerror=alert(1)>', { exact: false }).waitFor({ timeout: 10000 });
  assert.equal(await first.locator('[data-messages] img').count(), 0);
  // Safety: stars for both, a refusal only for the sender, and mute and report from a player's name.
  const say = async (text) => { await sleep(1100); await second.locator('input[aria-label="Message"]').fill(text); await second.locator('input[aria-label="Message"]').press('Enter'); };
  const log = first.getByRole('log'), theirs = first.locator('[data-from]'), tagShown = () => first.evaluate(() =>
    window.rb.ctx.scene.children.find((child) => child.name === 'remote-player').userData.tag.visible);
  await say('well shit');
  await log.getByText('well ****').waitFor({ timeout: 10000 });
  await say('well shit');
  await second.getByRole('log').getByText('You just said that').waitFor({ timeout: 10000 });
  assert.equal(await log.getByText('You just said that').count(), 0);
  await theirs.last().locator('button').first().click();
  if (process.env.SHOTS) await first.screenshot({ path: process.env.SHOTS + '/menu.png' });
  await first.getByRole('button', { name: 'Report', exact: true }).click();
  await log.getByText('Reported and muted').waitFor();
  assert.equal(await theirs.filter({ visible: true }).count(), 0);
  assert.equal(await tagShown(), false);
  await say('can you hear me');
  await second.getByRole('log').getByText('can you hear me').waitFor({ timeout: 10000 });
  assert.equal(await log.getByText('can you hear me').count(), 0);
  if (process.env.SHOTS) for (const [page, name] of [[first, 'muted'], [second, 'sender']]) await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' });
  await first.getByRole('button', { name: 'Unmute' }).click();
  assert.equal(await tagShown(), true);
  await say('hello again');
  await log.getByText('hello again').waitFor({ timeout: 10000 });
  await second.locator('[data-toggle]').click();
  assert.equal(await second.evaluate(() => document.activeElement === window.rb.ctx.canvas), true);

  await second.evaluate(() => window.rb.mode('rocket-bike'));
  await first.waitForFunction(() => window.rb.ctx.scene.children.some((child) =>
    child.name === 'remote-player' && child.getObjectsByProperty('isMesh', true).some((part) => part.visible)), null, { timeout: 30000 });
  for (const page of [first, second]) {
    assert.deepEqual(await page.evaluate(() => window.rb.ctx.errors), []);
  }
  // To single player and back in without a reload: no connection meanwhile, and the other player sees the place empty.
  const press = async (act) => {
    await second.evaluate(() => window.rb.ctx.setState('pause'));
    await second.locator(`[data-menu="pause"] [data-act="${act}"]`).click();
  };
  const others = () => window.rb.ctx.scene.children.filter((child) => child.name === 'remote-player').length;
  await press('single');
  await second.waitForFunction(() => window.rb.ctx.state === 'play' && window.rb.ctx.multiplayer.mode.state === 'solo');
  assert.equal(await second.evaluate(others), 0);
  await first.waitForFunction(() => !window.rb.ctx.scene.children.some((child) => child.name === 'remote-player'), null, { timeout: 10000 });
  assert.equal(await second.locator('.rb-mp-room').isVisible(), false);   // they chose it while there was room
  await press('multi');
  await first.waitForFunction(() => window.rb.ctx.scene.children.some((child) => child.name === 'remote-player'), null, { timeout: 15000 });
  assert.equal(await second.evaluate(() => window.rb.ctx.multiplayer.mode.state), 'online');
  // The title offers two ways to play and how many are online.
  await second.evaluate(() => window.rb.ctx.setState('title'));
  await second.locator('[data-menu="title"] [data-act="play"]').filter({ hasText: /Global lobby.*1 online/ }).waitFor({ timeout: 15000 });
  await second.locator('[data-menu="title"] [data-act="solo"]').click();
  await second.waitForFunction(() => window.rb.ctx.state === 'play' && window.rb.ctx.multiplayer.mode.state === 'solo', null, { timeout: 15000 });
  await firstContext.close();
  await secondContext.close();
  const offlineContext = await browser.newContext({ viewport: { width: 640, height: 360 } });
  const offline = await offlineContext.newPage();
  await offline.goto('http://localhost:5192/?play&q=low&multiplayerServer=http%3A%2F%2Flocalhost%3A1');
  await offline.waitForFunction(() => window.rb?.ready && window.rb.ctx.state === 'play' &&
    document.querySelector('[data-status]')?.textContent === 'Personal lobby', null, { timeout: 120000 });
  const initialX = await offline.evaluate(() => window.rb.ctx.avatar.pos.x);
  await offline.keyboard.down('w');
  await offline.waitForFunction((x) => Math.abs(window.rb.ctx.avatar.pos.x - x) > 0.2,
    initialX, { timeout: 30000 });
  await offline.keyboard.up('w');
  // Downtown: the coarse land under it is put away, or it would lie in green patches on the streets.
  const land = await offline.evaluate(async () => {
    const { ctx } = window.rb;
    // ctx.downtown is set once the regions module loads, which can land after the first steps.
    while (!ctx.downtown) await new Promise((r) => setTimeout(r, 50));
    await ctx.downtown.settle();
    window.rb.tp(505, 2235); window.rb.frames(3);
    const l = [];
    ctx.scene.traverse((o) => { if (o.name === 'ground:outer') l.push(o.visible); });
    return { shown: ctx.downtown.shown, l };
  });
  assert.deepEqual(land, { shown: true, l: [true, false, true] });   // the rest, downtown, the east side
  assert.deepEqual(await offline.evaluate(() => window.rb.ctx.errors), []);
  await offlineContext.close();
  console.log('Two isolated browsers connected, shared movement and rocket bike, and delivered chat.' + (process.env.TEST_LATENCY ? ' WebSocket frames had 40–60 ms delay each way.' : '') + (process.env.TEST_MOBILE ? ' One player used a mobile viewport.' : ''));
} finally {
  if (browser) await browser.close();
  for (const child of children) child.kill();
}
