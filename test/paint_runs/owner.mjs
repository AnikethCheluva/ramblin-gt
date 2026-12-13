// The owner's points, seen: the airship nose first, the glider (opening, open, banking), chests and loot near and far (day and
// night), the HUD with the health bar, the phone's controls. Checks print as lines; pictures go to OUT. For test/paint_drive.mjs:
//   OUT=out/owner PORT=5293 node test/paint_drive.mjs test/paint_runs/owner.mjs     (ONLY=air,glider,chest,hud,phone picks parts)
export default async ({ open, sleep, shot, log }) => {
  const only = (process.env.ONLY || 'air,glider,chest,hud,keys,phone').split(',');
  const st = (page) => page.ev(`return c.paint.debug.state()`);
  const start = async (page, opt, seed) => {
    await page.ev(`c.paint.start({ opt: ${opt}, seed: ${seed} }); return 1`);
    for (let i = 0; i < 60 && !(await page.ev(`return !!c.paint.game?.on`)); i++) await sleep(250);
  };
  const page = await open('play&hour=15&q=high');
  await start(page, 6, 1084);   // Squads, Freshman bots: squadmates in the HUD
  if (only.includes('air')) {
    await sleep(9500);   // the countdown, then the Hive flies
    const L = await page.ev(`const L = c.paint.debug.W().L, h = c.paintStage.hive, n = new c.THREE.Vector3(0, 0, -1).applyQuaternion(h.quaternion);
      return { dx: L.dx, dz: L.dz, nose: +(n.x * L.dx + n.z * L.dz).toFixed(3) }`);
    const p1 = await page.ev(`const h = c.paintStage.hive.position; return { x: h.x, z: h.z }`);
    await sleep(1000);
    const p2 = await page.ev(`const h = c.paintStage.hive.position; return { x: h.x, z: h.z }`);
    const mv = Math.hypot(p2.x - p1.x, p2.z - p1.z) || 1;
    log('airship: nose along the line (1 = nose first)', L.nose, 'nose along its motion', +(((p2.x - p1.x) * L.dx + (p2.z - p1.z) * L.dz) / mv).toFixed(3) * L.nose);
    await shot(page, 'airship_aboard');
    await page.ev(`const h = c.paintStage.hive.position, L = c.paint.debug.W().L; rb.cam(h.x + L.dx * 90 + L.dz * 110, h.y + 25, h.z + L.dz * 90 - L.dx * 110, h.x + L.dx * 20, h.y - 10, h.z + L.dz * 20); rb.frames(3); return 1`);
    await shot(page, 'airship_side');
    await page.ev(`rb.cam(null); return 1`);
  }
  if (only.includes('glider')) {
    await page.ev(`c.paint.debug.freeze({ x: 60, z: -260, mode: 'wing', h: 140, loose: true }); c.avatar.yaw = 0.3; c.avatar.camYaw = 0.3; c.avatar.camPitch = -0.12; return 1`);
    await sleep(250);
    await shot(page, 'glider_opening');
    await sleep(1400);
    await page.ev(`c.avatar.camYaw = c.avatar.yaw + 0.55; return 1`);
    await sleep(300);
    await shot(page, 'glider_open');
    await page.keyboard.down('KeyD'); await sleep(900);
    await page.ev(`c.avatar.camYaw = c.avatar.yaw + 0.35; return 1`);
    await sleep(150);
    await shot(page, 'glider_banking');
    // the long glow pieces in view (a streak across the sky would be one): part, length or height, where, from where I am
    log('glider: long glow', await page.ev(`const g = c.paintStage.glowMesh, P = g.geometry.attributes.iPart || null, m = g.matrix.clone(), p = g.position.clone(), q = g.quaternion.clone(), s = g.position.clone(), out = [];
      for (let i = 0; i < g.count; i++) { g.getMatrixAt(i, m); m.decompose(p, q, s); const L = Math.max(s.x, s.y); if (L > 12) out.push([P ? P.array[i] : '?', Math.round(s.x), Math.round(s.y), Math.round(p.x - c.avatar.pos.x), Math.round(p.y - c.avatar.pos.y), Math.round(p.z - c.avatar.pos.z)]); }
      return out.slice(0, 12)`));
    await page.keyboard.up('KeyD');
    log('glider: glow pieces (trails)', await page.ev(`return c.paintStage.glowMesh.count`), 'mode', (await st(page)).mode);
    await page.keyboard.down('KeyW'); await sleep(1200); await shot(page, 'glider_dive'); await page.keyboard.up('KeyW');
    for (let i = 0; i < 80 && (await st(page)).mode === 'wing'; i++) await sleep(250);
    log('glider: landed', (await st(page)).mode);
  }
  if (only.includes('chest')) {
    // a Cell on open ground near campus (no wall within 8 m), looked at from 5.5 m and from 75 m
    const cell = await page.ev(`const R = await import('./src/modules/paint_rules.js'), open = (x, z) => [0, 1, 2, 3, 4, 5, 6, 7].every((k) => !c.collide.shapesAt(x + Math.cos(k * 0.785) * 8, z + Math.sin(k * 0.785) * 8).length);
      let b = 0, bd = 1e9; for (let i = 0; i < R.L_CELLS; i++) { const x = R.CELLS[i * 2], z = R.CELLS[i * 2 + 1], d = Math.hypot(x, z + 200); if (d < bd && open(x, z)) { bd = d; b = i; } } return { x: R.CELLS[b * 2], z: R.CELLS[b * 2 + 1], d: Math.round(bd) }`);
    log('chest at', cell);
    const look = (dx, dz, pitch) => page.ev(`c.paint.debug.freeze(null); c.paint.debug.land(${cell.x + dx}, ${cell.z + dz}); const y = Math.atan2(${-dx}, ${dz}); c.avatar.yaw = c.avatar.camYaw = y; c.avatar.camPitch = ${pitch}; return 1`);
    await look(0.5, 5.5, -0.32); await sleep(1500);
    log('chest close: labels', await page.ev(`return [...document.querySelectorAll('.pb-lbl')].filter((e) => e.style.display !== 'none').map((e) => e.textContent)`));
    await shot(page, 'chest_close');
    await look(30, 70, 0.02); await sleep(1500); await shot(page, 'chest_far');
    await page.ev(`rb.hour(21.5); return 1`); await sleep(800); await shot(page, 'chest_far_night'); await page.ev(`rb.hour(15); return 1`);
    // loot at the nearest site: close and from 30 m
    const it = await page.ev(`const R = await import('./src/modules/paint_rules.js'); const s = R.SITES.find((q) => q[0] === 'Tech Green') || R.SITES[0]; c.paint.debug.land(s[1], s[2]); await new Promise((r) => setTimeout(r, 400)); return c.paint.debug.items(40).slice(0, 12)`);
    log('loot near the site', it.map((q) => `${q.what} ${q.d} m`).join(', '));
    const n = await page.ev(`return c.paint.debug.near([], 60)`);
    if (n) {
      await page.ev(`c.paint.debug.land(${n.x} + 1.2, ${n.z} + 3.2); c.avatar.yaw = c.avatar.camYaw = Math.atan2(-1.2, 3.2); c.avatar.camPitch = -0.3; return 1`); await sleep(1200);
      log('loot close: labels', await page.ev(`return [...document.querySelectorAll('.pb-lbl')].filter((e) => e.style.display !== 'none').map((e) => e.textContent)`));
      await shot(page, 'loot_close');
      await page.ev(`c.paint.debug.land(${n.x} + 10, ${n.z} + 28); c.avatar.yaw = c.avatar.camYaw = Math.atan2(-10, 28); c.avatar.camPitch = -0.1; return 1`); await sleep(1200);
      await shot(page, 'loot_far');
    }
  }
  if (only.includes('hud')) {
    await page.ev(`const d = c.paint.debug; d.give(2 * 8 + 2); d.give(5 * 8); d.give(10 * 8); d.give(8 * 8); d.hurt(38); c.avatar.camPitch = -0.08; return 1`);
    await sleep(700);
    log('hud: bars', await page.ev(`return document.querySelector('.pb-bars').innerText.replace(/\\n/g, ' | ')`));
    await shot(page, 'hud_health');
  }
  if (only.includes('keys')) {   // the round's keys: E takes, R reloads, Tab the pouch (the page keeps its focus), the line names them
    await page.ev(`c.paint.debug.freeze(null); const n = c.paint.debug.near([], 80); c.paint.debug.land(n.x + 0.8, n.z); return 1`); await sleep(800);
    const before = await st(page);
    await page.keyboard.down('KeyE'); await sleep(1300); await page.keyboard.up('KeyE'); await sleep(700);
    const after = await st(page);
    log('keys: E took', JSON.stringify(before.slots) !== JSON.stringify(after.slots) || after.pouch.length !== before.pouch.length || after.ammo[5] !== before.ammo[5]);
    await page.ev(`c.paint.debug.give(10 * 8); return 1`);
    await page.keyboard.press('Tab'); await sleep(200);
    log('keys: Tab picks the pouch', (await st(page)).sel === 2, 'focus', await page.ev(`return document.activeElement?.tagName`));
    await page.keyboard.press('Digit1'); await sleep(150);
    log('keys: line', await page.ev(`return document.querySelector('.rb-ctl')?.innerText.replace(/\\n/g, ' ')`));
  }
  log('desk errors', page.errors.filter((e) => !/CONNECTION_REFUSED|ERR_/.test(e)).slice(0, 6));
  if (only.includes('phone')) {
    const ph = await open('play&hour=15', { mobile: true });
    await start(ph, 6, 1084);
    await ph.ev(`const R = await import('./src/modules/paint_rules.js'); const s = R.SITES.find((q) => q[0] === 'Tech Green') || R.SITES[0]; c.paint.debug.land(s[1] + 4, s[2] + 4); return 1`);
    await sleep(500);
    await ph.ev(`const d = c.paint.debug; d.give(1 * 8 + 1); d.give(5 * 8); d.hurt(20); return 1`);
    await sleep(1200);
    log('phone: touch buttons', await ph.ev(`return [...document.querySelectorAll('.rb-tbtn')].filter((b) => b.offsetParent).map((b) => { const r = b.getBoundingClientRect(); return b.textContent + '@' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); })`));
    await shot(ph, 'phone_controls');
    await ph.ev(`c.paint.debug.freeze({ x: 60, z: -260, mode: 'wing', h: 140, loose: true }); return 1`); await sleep(1500); await shot(ph, 'phone_glider');
    log('phone errors', ph.errors.filter((e) => !/CONNECTION_REFUSED|ERR_/.test(e)).slice(0, 6));
  }
};
