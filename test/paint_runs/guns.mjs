// The markers, seen (paint_stage.js GUNS): each kind close up as loot, in my hands from behind and from the side, aimed, in a bot's
// hands, and on a phone. For test/paint_drive.mjs:
//   OUT=out/guns PORT=5391 node test/paint_drive.mjs test/paint_runs/guns.mjs        (ONLY=loot,held,bots,phone picks parts)
export default async ({ open, sleep, shot, log }) => {
  const only = (process.env.ONLY || 'loot,held,bots,phone').split(',');
  const NAME = { 1: 'pop', 2: 'swarm', 3: 'bucket', 4: 'theodolite' }, TIER = { 1: 1, 2: 2, 3: 3, 4: 4 };
  const X = -12, Z = 14;   // open grass on Tech Green
  const begin = async (page) => {
    await page.ev(`c.paint.start({ opt: 0, seed: 777 }); return 1`);
    for (let i = 0; i < 60 && !(await page.ev(`return !!c.paint.game?.on`)); i++) await sleep(250);
    await page.ev(`c.paint.debug.freeze({ x: ${X}, z: ${Z}, loose: true }); c.avatar.yaw = c.avatar.camYaw = 0; c.avatar.camPitch = -0.1;
      const st = document.createElement('style'); st.id = 'quiet'; st.textContent = '.rb-hint, .pb-lbl { display: none !important }'; document.head.append(st); return 1`);
    await sleep(9000);   // past the round's banners
  };
  const bare = (page, on) => page.ev(`document.getElementById('quiet').textContent = '.rb-hint, .pb-lbl { display: none !important }' + (${on} ? ' body * { visibility: hidden } canvas { visibility: visible !important }' : ''); return 1`);
  const page = await open('play&hour=15&q=high');
  await begin(page);
  // loot: the shape drawn as on the ground (S.loot), one kind at a time a few metres north of me, then all four in a row
  if (only.includes('loot')) {
    await bare(page, true);
    await page.ev(`const S = c.paintStage, f = c.paint.stageTick, R = await import('./src/modules/paint_rules.js');
      c.paint.stageTick = (dt) => { const L = window.__lineup; if (L) for (const [k, x, z, yaw] of L) S.loot(k, x, c.collide.groundAt(x, z) + 0.7, z, yaw, R.TIER_HEX[${JSON.stringify(TIER)}[k]], 0.5); f(dt); };
      return 1`);
    for (let k = 1; k <= 4; k++) {
      await page.ev(`window.__lineup = [[${k}, ${X}, ${Z - 8}, 1.2]]; const g = c.collide.groundAt(${X}, ${Z - 8}); rb.cam(${X} - 0.9, g + 1.35, ${Z - 8} + 1.9, ${X}, g + 0.82, ${Z - 8}); return 1`);
      await sleep(700);
      await shot(page, `loot_${NAME[k]}`);
    }
    await page.ev(`window.__lineup = [1, 2, 3, 4].map((k) => [k, ${X} - 3 + (k - 1) * 2, ${Z - 8}, Math.PI / 2]); const g = c.collide.groundAt(${X}, ${Z - 8}); rb.cam(${X}, g + 1.6, ${Z - 8} + 4.6, ${X}, g + 0.8, ${Z - 8}); return 1`);
    await sleep(700);
    await shot(page, 'loot_all');
    log('props in view', await page.ev(`return c.paint.debug.props()`), 'main pass', await page.ev(`rb.frames(2); const i = rb.info(); return { calls: i.calls, tris: i.tris }`));
    await page.ev(`window.__lineup = null; rb.cam(null); return 1`);
    await bare(page, false);
  }
  // in my hands: from behind (the game's camera), from my right side, then aimed (right mouse: the aim camera; F held: shouldered)
  if (only.includes('held')) {
    for (let k = 1; k <= 4; k++) {
      await page.ev(`c.paint.debug.give(${k * 8 + TIER[k]}); c.paint.debug.freeze({ x: ${X} + ${k} * 7, z: ${Z} - 5, loose: true }); c.avatar.yaw = c.avatar.camYaw = 0; c.avatar.camPitch = -0.1; return 1`);   // (away from the marker it dropped)
      await sleep(900);
      await shot(page, `held_${NAME[k]}_behind`);
      const side = (aim) => page.ev(`const p = c.avatar.pos, y = c.avatar.yaw, fx = Math.sin(y), fz = -Math.cos(y), rx = Math.cos(y), rz = Math.sin(y);
        rb.cam(p.x + rx * 2.1 - fx * 0.5, p.y + 1.45, p.z + rz * 2.1 - fz * 0.5, p.x + fx * ${aim ? 0.35 : 0.2}, p.y + 1.2, p.z + fz * ${aim ? 0.35 : 0.2}); return 1`);
      await side(false); await sleep(600);
      await shot(page, `held_${NAME[k]}_side`);
      await page.keyboard.down('KeyF'); await sleep(450);
      await side(true); await sleep(250);
      await shot(page, `aimed_${NAME[k]}_side`);
      await page.ev(`rb.cam(null); c.avatar.camPitch = 0.12; return 1`); await sleep(500);
      await shot(page, `aimed_${NAME[k]}_up_behind`);
      await page.keyboard.up('KeyF');
      await page.ev(`c.avatar.camPitch = -0.05; return 1`);
      await page.keyboard.down('Semicolon'); await sleep(900);
      await shot(page, `aimed_${NAME[k]}_aimcam`);
      await page.keyboard.up('Semicolon'); await sleep(300);
    }
  }
  // in bots' hands: the nearest bot holding each kind, from 2.6 m in front and to its right
  if (only.includes('bots')) {
    await page.ev(`rb.cam(null); c.paint.debug.freeze({ x: ${X}, z: ${Z}, loose: true }); return 1`);
    await sleep(1500);
    for (let k = 1; k <= 4; k++) {
      const b = await page.ev(`const d = c.paint.debug, W = d.W(); let best = null;
        W.jackets.forEach((J, i) => { if (i === d.state().me || J.held !== ${k} || J.life !== 0) return; const p = d.pos(i); if (!p) return; const r = Math.hypot(p.x - c.avatar.pos.x, p.z - c.avatar.pos.z); if (!best || r < best.r) best = { i, r, x: p.x, y: p.y, z: p.z, yaw: p.yaw ?? J.yaw }; });
        return best`);
      if (!b) { log('no bot holds', NAME[k]); continue; }
      const cam = () => page.ev(`const p = c.paint.debug.pos(${b.i}), y = p.yaw ?? 0, fx = Math.sin(y), fz = -Math.cos(y), rx = Math.cos(y), rz = Math.sin(y);
        rb.cam(p.x + fx * 2.6 + rx * 1.6, p.y + 1.6, p.z + fz * 2.6 + rz * 1.6, p.x, p.y + 1.1, p.z); return 1`);
      await cam(); await sleep(400); await cam(); await sleep(200);
      await shot(page, `bot_${NAME[k]}`);
      log('bot', NAME[k], b.i, 'at', Math.round(b.r), 'm', 'mode', await page.ev(`return c.paint.debug.kept(${b.i})`));
    }
    await page.ev(`rb.cam(null); return 1`);
  }
  log('desk errors', page.errors.filter((e) => !/CONNECTION_REFUSED|ERR_/.test(e)).slice(0, 6));
  if (only.includes('phone')) {
    const ph = await open('play&hour=15', { mobile: true });
    await begin(ph);
    log('phone lean', await ph.ev(`return c.lean`));
    for (const k of [2, 4]) {
      await ph.ev(`c.paint.debug.give(${k * 8 + TIER[k]}); c.avatar.yaw = c.avatar.camYaw = 0.4; return 1`);
      await sleep(900);
      await shot(ph, `phone_held_${NAME[k]}`);
    }
    log('phone errors', ph.errors.filter((e) => !/CONNECTION_REFUSED|ERR_/.test(e)).slice(0, 6));
  }
};
