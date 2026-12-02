import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const server = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT: '2567' }, stdio: 'ignore' });
const frontend = spawn(process.execPath, ['tools/serve.mjs', '5192'], { stdio: 'ignore' });
const children = [server, frontend];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let browser;

try {
  for (const url of ['http://localhost:2567/healthz', 'http://localhost:5192/']) {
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
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const firstContext = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const secondContext = await browser.newContext({ viewport: { width: 960, height: 540 } });
  const first = await firstContext.newPage();
  const second = await secondContext.newPage();
  await Promise.all([first, second].map((page) => page.goto('http://localhost:5192/?play&q=low')));
  await Promise.all([first, second].map((page) => page.waitForFunction(() =>
    window.rb?.ready && document.querySelector('[data-status]')?.textContent === 'Connected', null, { timeout: 120000 })));
  await second.evaluate(() => window.rb.tp(8, 0, 270));
  await first.waitForFunction(() => window.rb.ctx.scene.children.some((child) =>
    child.name === 'remote-player' && Math.abs(child.position.x - 8) < 1), null, { timeout: 15000 });

  await first.locator('[data-toggle]').click();
  await second.locator('[data-toggle]').click();
  await second.locator('input[aria-label="Message"]').fill('Hello campus');
  await second.locator('button[type="submit"]').click();
  await first.getByRole('log').getByText('Hello campus', { exact: false }).waitFor({ timeout: 10000 });

  await second.evaluate(() => window.rb.mode('rocket-bike'));
  await first.waitForFunction(() => window.rb.ctx.scene.children.some((child) =>
    child.name === 'remote-player' && child.children.some((part) => part.isMesh && part.visible)), null, { timeout: 10000 });
  for (const page of [first, second]) {
    assert.deepEqual(await page.evaluate(() => window.rb.ctx.errors), []);
  }
  console.log('Two isolated browsers connected, shared movement and rocket bike, and delivered chat.');
} finally {
  if (browser) await browser.close();
  for (const child of children) child.kill();
}
