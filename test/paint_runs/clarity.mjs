// The maps in the air (the whole first circle, the line and the sites, labels that do not repeat the map's), the pickup toast clear
// of the [Q] line, the card of a squad that won after I was tagged out, and no paint left after the round. For test/paint_drive.mjs.
export default async ({ open, sleep, shot, log }) => {
  const page = await open('play&paintfast&hour=14');
  await page.ev(`c.paint.start({ opt: 7, seed: 2468 }); return 1`);   // Squads, Sophomore bots
  for (let i = 0; i < 40 && !(await page.ev(`return !!c.paint.game?.on`)); i++) await sleep(300);
  await sleep(10500);   // the Hive is off
  const fit = () => page.ev(`const f = c.mapFit; return f && { x: Math.round(f.fm.vx), z: Math.round(f.fm.vz), s: +f.fm.s.toFixed(3), mini: Math.round(f.mini) }`);
  log('hive: mapFit', await fit(), 'mode', await page.ev(`return c.paint.debug.state().mode`));
  await sleep(1500);
  log('minimap radius label', await page.ev(`return document.querySelector('.rb-mini-r')?.textContent`));
  await shot(page, 'clarity_hive_minimap');
  await page.keyboard.press('KeyM');
  await sleep(1200);
  await shot(page, 'clarity_hive_fullmap');
  await page.keyboard.press('KeyM');
  await sleep(800);
  // jump: the maps still fit while falling
  await page.keyboard.press('Space');
  await sleep(1500);
  log('fall: mapFit', await fit(), 'mode', await page.ev(`return c.paint.debug.state().mode`));
  await page.keyboard.press('KeyM'); await sleep(1200); await shot(page, 'clarity_fall_fullmap'); await page.keyboard.press('KeyM'); await sleep(600);
  // land at a site, take a marker: the toast and the [Q] line
  await page.ev(`c.paint.debug.land(-222, -1821); return 1`);
  await sleep(1500);
  log('landed: mapFit', await fit());
  const n = await page.ev(`return c.paint.debug.near()`);
  await page.ev(`c.paint.debug.land(${n.x} + 0.9, ${n.z}); return 1`);
  await sleep(700);
  await page.keyboard.down('KeyQ'); await sleep(n.cell ? 1400 : 150); await page.keyboard.up('KeyQ');
  await sleep(500);
  const n2 = await page.ev(`return c.paint.debug.near()`);   // stand by the next thing, so the [Q] line shows with the toast
  if (n2) await page.ev(`c.paint.debug.land(${n2.x} + 0.9, ${n2.z}); return 1`);
  await page.ev(`c.paint.debug.give(${2 * 8 + 1}); return 1`);   // a marker: its toast
  await sleep(300);
  const boxes = await page.ev(`const r = (e) => { if (!e || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return null; const b = e.getBoundingClientRect(); return b.height ? { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right), text: e.innerText.slice(0, 40) } : null; };
    return { toasts: [...document.querySelectorAll('.rb-toast')].map(r).filter(Boolean), use: r(document.querySelector('.pb-use')), bars: r(document.querySelector('.pb-bars')) }`);
  const over = (a, b) => a && b && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  log('toast and [Q] line', boxes, 'overlap', boxes.toasts.some((t) => over(t, boxes.use) || over(t, boxes.bars)));
  await shot(page, 'clarity_toast');
  // paint on the ground
  await page.keyboard.press('Digit1');
  await page.ev(`c.avatar.camPitch = -0.35; return 1`);
  for (let i = 0; i < 6; i++) { await page.keyboard.press('KeyF'); await sleep(260); }
  await sleep(600);
  log('splats in the round', await page.ev(`return c.paintStage.splats.count`));
  // tagged out, then my squad wins: the card says so
  await page.ev(`const d = c.paint.debug, me = d.state().me; d.knock(me); d.knock(me); return d.state()`).then((s) => log('me out', { life: s.life, mode: s.mode }));
  await sleep(800);
  await page.ev(`const d = c.paint.debug, W = d.W(), me = d.state().me, team = W.jackets[me].team;
    W.jackets.forEach((J, i) => { if (J.team === team && i !== me) { J.life = 0; } });
    W.jackets.forEach((J, i) => { if (J.team !== team && J.life < 2) d.knock(i); if (J.team !== team && J.life < 2) d.knock(i); }); return W.winner`).then((w) => log('winner', w));
  await sleep(4500);
  log('card', await page.ev(`return document.querySelector('.rb-res-box')?.innerText?.replace(/\\s+/g, ' ').slice(0, 300)`));
  log('after: splats', await page.ev(`return c.paintStage.splats.count`), 'activity', await page.ev(`return c.activity?.name || null`), 'mapFit', await fit());
  await shot(page, 'clarity_card');
  log('errors', page.errors.filter((e) => !e.includes('CONNECTION_REFUSED')).slice(0, 10));
};
