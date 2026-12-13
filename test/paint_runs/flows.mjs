// The flows the play-throughs never reach, each with keys as a person presses them:
//   squads   a Squads round: I rinse a splatted squadmate (hold Q), then a bot squadmate rinses me
//   drop     a Hive Drop: announced as it falls, the crate on its chute, opened with a 3 s hold
//   after    the round ends; then walking, the garage (E), a car from the hotbar, the Pi Mile, all right after
//   quit     a round quit from the pause menu: no HUD, paint or game left over
// For test/paint_drive.mjs. FLOWS=squads,drop picks some (all by default).
export default async ({ open, sleep, shot, log }) => {
  const want = (process.env.FLOWS || 'squads,drop,after,quit').split(','), page = await open('play&hour=14');
  const key = async (k, ms = 80) => { await page.keyboard.down(k); await sleep(ms); await page.keyboard.up(k); };
  const st = () => page.ev(`const s = c.paint.debug?.state?.(); return s && { t: +s.t.toFixed(1), mode: s.mode, life: s.life, me: s.me, alive: s.alive, phase: s.phase, slots: s.slots, on: !!c.paint.game?.on }`);
  const text = () => page.ev(`return document.body.innerText`);
  async function round(opt, seed) {
    await page.ev(`if (c.paint.game?.on) c.paint.game.stop(); c.paint.start({ opt: ${opt}, seed: ${seed} }); return 1`);
    for (let k = 0; k < 60 && !(await page.ev(`return !!c.paint.game?.on && c.paint.debug.state().t < 0`)); k++) await sleep(300);
    for (let k = 0; k < 80 && (await page.ev(`return c.paint.debug.state().t`)) < 1; k++) await sleep(300);
  }
  // every jacket not in my squad far away (they would join in)
  const clear = () => page.ev(`const d = c.paint.debug, W = d.W(), me = W.jackets[d.state().me];
    W.jackets.forEach((J, k) => { if (J.team !== me.team) Object.assign(J, { landed: true, x: -1900 + k * 40, z: 2450, tx: -1900 + k * 40, tz: 2450, goal: -1, keeper: -1 }); }); return 1`);

  if (want.includes('squads')) {
    await round(6, 515);   // Squads, Freshman bots
    await page.ev(`c.paint.debug.land(-60, 10); return 1`); await clear();
    const mates = await page.ev(`const d = c.paint.debug, W = d.W(), me = d.state().me;
      const m = W.jackets.map((J, i) => i).filter((i) => i !== me && W.jackets[i].team === W.jackets[me].team);
      m.forEach((i, n) => Object.assign(W.jackets[i], { landed: true, life: 0, x: -60 + 3 + n * 2, z: 12, tx: -60 + 3 + n * 2, tz: 12, goal: -1, keeper: -1 })); return m`);
    log('squad', mates);
    await sleep(1500);
    const m = mates[0];
    await page.ev(`c.paint.debug.knock(${m}); return 1`);
    await sleep(600);
    const p = await page.ev(`const p = c.paint.debug.pos(${m}); return p && { x: p.x, z: p.z, life: c.paint.debug.jacket(${m}).life }`);
    log('mate splatted', p);
    await page.ev(`c.paint.debug.land(${p.x} + 1.2, ${p.z}); return 1`);
    await sleep(400);
    log('prompt', await page.ev(`return document.querySelector('.pb-use, .rb-prompt.show')?.innerText || ''`));
    await page.keyboard.down('KeyQ'); await sleep(2500); await shot(page, 'flow_rinse'); await sleep(3200); await page.keyboard.up('KeyQ');
    await sleep(400);
    log('mate after my rinse', await page.ev(`return c.paint.debug.jacket(${m}).life`), '(0 = up)');
    // now me: splatted, with the other bots of my squad near
    await page.ev(`c.paint.debug.knock(c.paint.debug.state().me); return 1`);
    await sleep(800);
    log('me splatted', await st(), (await text()).includes('SPLATTED'));
    await shot(page, 'flow_splatted');
    let up = null;
    for (let k = 0; k < 40 && up == null; k++) { await sleep(500); const s = await st(); if (s.life === 0) up = k / 2; }
    log('a bot squadmate rinsed me after s', up, await st());
  }

  if (want.includes('drop')) {
    await round(0, 616);
    const D = await page.ev(`const d = c.paint.debug, W = d.W(); return W.drops.map((q) => ({ t: q.t, x: q.x, z: q.z }))`);
    log('drops', D);
    const q = D[0];
    await page.ev(`const d = c.paint.debug; d.fast(${q.t} - 1 - d.state().t); d.land(${q.x} + 14, ${q.z}); return 1`);
    await clear();
    await sleep(2500);
    const said = (await text()).includes('HIVE DROP');
    log('announced', said);
    await page.ev(`c.camera.lookAt(${q.x}, 120, ${q.z}); c.avatar.camYaw = Math.atan2(-14, 0); c.avatar.camPitch = 0.6; return 1`);
    await sleep(600); await shot(page, 'flow_drop_falling');
    log('falling', await page.ev(`const d = c.paint.debug; return { t: d.state().t, near: d.items(30).filter((i) => i.what === 'drop') }`));
    await page.ev(`const d = c.paint.debug; d.fast(50); return 1`);   // the crate lands (250 m at 6 m/s)
    await page.ev(`c.paint.debug.land(${q.x} + 1.3, ${q.z}); c.avatar.camPitch = -0.2; return 1`);
    await sleep(800);
    log('prompt', await page.ev(`return [...document.querySelectorAll('.pb-use, .rb-prompt')].map((e) => e.innerText).join(' | ')`));
    await shot(page, 'flow_drop_landed');
    await page.keyboard.down('KeyQ'); await sleep(3500); await page.keyboard.up('KeyQ');
    await sleep(500);
    log('opened', await page.ev(`const d = c.paint.debug, W = d.W(), R = await import('./src/modules/paint_rules.js'); return { taken: !!W.taken[R.ID_DROPS], slots: d.state().slots, pouch: d.state().pouch, near: d.items(6) }`));
    await shot(page, 'flow_drop_opened');
  }

  if (want.includes('after')) {
    await round(0, 717);
    await page.ev(`c.paint.debug.land(-60, 10); return 1`);
    await page.ev(`const d = c.paint.debug, W = d.W(), me = d.state().me; W.jackets.forEach((J, i) => { if (i !== me) { d.knock(i); d.knock(i); } }); return 1`);
    for (let k = 0; k < 30 && (await page.ev(`return !!c.paint.game?.on`)); k++) await sleep(300);
    await sleep(800);
    log('end card', (await page.ev(`return document.querySelector('.rb-res-box')?.innerText || ''`)).replace(/\s+/g, ' ').slice(0, 200));
    await shot(page, 'flow_after_card');
    // close the card as a person would (its Close / Continue button, else Escape)
    const closed = await page.ev(`const b = [...document.querySelectorAll('.rb-res-box button')].find((x) => /close|continue|done/i.test(x.innerText)); if (b) { b.click(); return b.innerText; } return null`);
    if (!closed) await key('Escape');
    await sleep(800);
    log('closed with', closed, 'state', await page.ev(`return { state: c.state, activity: c.activity?.name || null, mode: c.avatar.mode, pbOn: document.body.classList.contains('pb-on'), splats: c.paint.debug.state ? 'n/a' : null }`));
    const a0 = await page.ev(`return { x: c.avatar.pos.x, z: c.avatar.pos.z }`);
    await key('KeyW', 1200);
    const a1 = await page.ev(`return { x: c.avatar.pos.x, z: c.avatar.pos.z, mode: c.avatar.mode }`);
    log('walked m', +Math.hypot(a1.x - a0.x, a1.z - a0.z).toFixed(1), a1.mode);
    await key('KeyE'); await sleep(700);
    log('garage open', await page.ev(`return [...document.querySelectorAll('.rb-inv-head')].some((e) => e.getBoundingClientRect().height > 0)`));
    await shot(page, 'flow_after_garage');
    await key('Escape'); await sleep(500);
    if (await page.ev(`return c.state !== 'play'`)) { await key('Escape'); await sleep(500); }
    // a car from the hotbar: the first slot that is a car
    const slot = await page.ev(`const b = [...document.querySelectorAll('.rb-hotbar .rb-slot')]; return { i: b.findIndex((x) => x.dataset.transport && !/walk|foot|buzz|rocket|bike|board|scoot/i.test(x.dataset.transport)), all: b.map((x) => x.dataset.transport || '-') }`).then((r) => { log('hotbar', r.all.join(' ')); return r.i; });
    log('car slot', slot);
    if (slot >= 0) { await key(`Digit${slot + 1}`); await sleep(1500); await key('KeyW', 2000); }
    log('drove', await page.ev(`return { mode: c.avatar.mode, speed: +Math.hypot(c.avatar.vel.x, c.avatar.vel.z).toFixed(1) }`));
    await shot(page, 'flow_after_drive');
    if (slot >= 0) { await key(`Digit${slot + 1}`); await sleep(1200); }
    // the Pi Mile: walk up to its start and press Q
    const pi = await page.ev(`const it = c.interact.items().find((q) => q.id === 'pi:start'); if (!it) return null; c.avatar.setMode?.('walk'); return { x: it.pos.x, z: it.pos.z }`);
    if (pi) { await page.ev(`c.games.teleport(${pi.x} + 1, ${pi.z}, 0); return 1`); await sleep(1200); await key('KeyQ', 150); await sleep(2500); }
    log('pi mile', await page.ev(`return { activity: c.activity?.name || null, mode: c.avatar.mode }`));
    await shot(page, 'flow_after_pi');
    await key('Escape'); await sleep(600);
    const stopped = await page.ev(`const b = document.querySelector('[data-act="stop"]'); if (b && !b.hidden) { b.click(); return true; } return false`);
    await sleep(800);
    log('pi quit from the menu', stopped, await page.ev(`return { activity: c.activity?.name || null, state: c.state }`));
  }

  if (want.includes('quit')) {
    await round(0, 818);
    await page.ev(`c.paint.debug.land(-60, 10); const R = await import('./src/modules/paint_rules.js'); c.paint.debug.give(8); return 1`);
    await sleep(500);
    for (let k = 0; k < 4; k++) { await key('KeyF', 60); await sleep(300); }
    await sleep(500);
    await key('Escape'); await sleep(700);
    log('menu row', await page.ev(`const b = document.querySelector('[data-act="stop"]'); return b && !b.hidden ? b.innerText : null`));
    await shot(page, 'flow_quit_menu');
    await page.ev(`document.querySelector('[data-act="stop"]').click(); return 1`);
    await sleep(1500);
    log('after quit', await page.ev(`return { state: c.state, on: !!c.paint.game?.on, activity: c.activity?.name || null, mode: c.avatar.mode, pbOn: document.body.classList.contains('pb-on'), hud: !!document.querySelector('.pb-hud:not([hidden])'), mapFit: c.mapFit || null }`));
    await key('KeyW', 800);
    await shot(page, 'flow_quit_after');
  }
  log('errors', page.errors.filter((e) => !e.includes('CONNECTION_REFUSED')).slice(0, 15));
};
