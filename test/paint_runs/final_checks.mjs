// Checks for the final fixes, with pictures (ICE, through icerun.sh):
//   PORT=5291 OUT=out/final node test/paint_drive.mjs test/paint_runs/final_checks.mjs
// 1 Squads: bot squadmates stay aboard with me, fly beside me and land beside me. 1b: one rinses me when I am splatted.
// 2 The wing stops at a wall: a glide 10 m up at a building 10 m ahead lands outside it.
// 3 A scooter beside a Hive Cell: Q takes the scooter (the nearest thing).
// 4 Loot shines: a picture from a site with markers 15-40 m away.
// 5 After a round (quit and the card), phone and computer: no touch buttons of the round, and no buffers sent every frame.
export default async ({ open, sleep, shot, log }) => {
  const errs = (p) => p.errors.filter((e) => !/CONNECTION_REFUSED|favicon/.test(e)).slice(0, 8);
  const st = (p) => p.ev(`const s = c.paint.debug.state(); return s && { t: +s.t.toFixed(1), mode: s.mode, life: s.life, me: s.me, kept: s.kept, x: Math.round(s.x), z: Math.round(s.z), clean: Math.round(s.clean) }`);
  const mates = (p) => p.ev(`const s = c.paint.debug.state(), W = c.paint.debug.W(); return W.jackets.map((J, i) => ({ J, i })).filter(({ J, i }) => i !== s.me && J.team === W.jackets[s.me].team).map(({ J, i }) => { const q = c.paint.debug.pos(i); return { i, d: q ? Math.round(Math.hypot(q.x - c.avatar.pos.x, q.z - c.avatar.pos.z)) : null, landed: J.landed, keeper: J.keeper, life: J.life, act: q?.act ?? null }; })`);
  const press = async (p, key, ms = 120) => { await p.keyboard.down(key); await sleep(ms); await p.keyboard.up(key); };

  // ---- 1 Squads with three bot squadmates (seed 1084: the Hive passes Centennial Park at about 44 s)
  {
    const p = await open('play&hour=14');
    await p.ev(`c.paint.start({ opt: 6, seed: 1084 }); return 1`);
    for (let i = 0; i < 60 && !(await p.ev('return !!c.paint.game?.on')); i++) await sleep(300);
    for (let i = 0; i < 200; i++) { const s = await st(p); if (s.t > 20) break; await sleep(300); }
    log('1 aboard', await st(p), await mates(p));
    await shot(p, 'squads_hive');
    for (let i = 0; i < 200; i++) { const s = await st(p); if (s.t > 43) break; await sleep(200); }
    await press(p, 'Space');
    await sleep(2500);
    log('1 falling', await st(p), await mates(p));
    await shot(p, 'squads_fall');
    for (let i = 0; i < 120; i++) { const s = await st(p); if (s.mode === 'wing') break; await sleep(250); }
    await sleep(1500);
    log('1 gliding', await st(p), await mates(p));
    await shot(p, 'squads_wing');
    for (let i = 0; i < 160; i++) { const s = await st(p); if (s.mode === 'foot') break; await sleep(250); }
    await sleep(1500);
    log('1 landed', await st(p), await mates(p), 'items', await p.ev('return c.paint.debug.items(40)'));
    await shot(p, 'squads_landed');
    await sleep(8000);
    log('1 +8 s', await st(p), await mates(p));
    log('1 errors', errs(p));
    await p.context().close();
  }

  // ---- 1b Squads, landed on open ground (Tech Green) at once: the three land beside me; splatted, one comes and rinses me
  {
    const p = await open('play&hour=14');
    await p.ev(`c.paint.start({ opt: 6, seed: 1084 }); return 1`);
    for (let i = 0; i < 60 && !(await p.ev('return !!c.paint.game?.on')); i++) await sleep(300);
    await sleep(9500);
    await p.ev(`c.paint.debug.land(-36, -30); return 1`);
    await sleep(3000);
    log('1b landed', await st(p), await mates(p));
    await p.ev(`const W = c.paint.debug.W(), s = c.paint.debug.state(); for (const J of W.jackets) if (J.team !== W.jackets[s.me].team && J.life < 2 && Math.hypot(J.x - c.avatar.pos.x, J.z - c.avatar.pos.z) < 300) J.life = 2; return 1`);   // nobody else near
    await p.ev(`c.paint.debug.knock(c.paint.debug.state().me); return 1`);
    await sleep(1500);
    log('1b splatted', await st(p), await mates(p));
    await shot(p, 'squads_splatted');
    let up = null, k = 0;
    for (; k < 56 && !up; k++) { await sleep(500); const s = await st(p); if (s.life === 0) up = s; if (s.life === 2) break; }
    log('1b rinsed by a mate after', k / 2, 's', up, await mates(p));
    await sleep(600);
    await shot(p, 'squads_rinsed');
    log('1b errors', errs(p));
    await p.context().close();
  }

  // ---- 2, 3, 4 on one page
  {
    const p = await open('play&hour=14');
    await p.ev(`c.paint.start({ opt: 0, seed: 4242 }); return 1`);
    for (let i = 0; i < 60 && !(await p.ev('return !!c.paint.game?.on')); i++) await sleep(300);
    await sleep(9500);
    // 2: a building with a collider near Tech Green, a glide at its side from 30 m out, 6 m up
    const b = await p.ev(`
      const walls = (x, z) => c.collide.shapesAt(x, z).filter((q) => !(q.bottom > c.heightAt(x, z) + 2) && q.top > c.heightAt(x, z) + 6);   // a wall from the ground up, 6 m or more (no canopies)
      for (let x = -300; x <= 300; x += 25) for (const z of [-200, -100, 0, 100]) for (let dz = 20; dz <= 80; dz += 2) {
        const sx = x, sz = z + dz, inside = c.collide.shapesAt(sx, sz).length;
        if (!inside && walls(sx, sz - 3).length) return { x: sx, z: sz - 3, from: { x: sx, z: sz + 10 } };
      }
      return null`);
    log('2 wall at', b);
    if (b) {
      await p.ev(`c.paint.debug.freeze({ x: ${b.from.x}, z: ${b.from.z}, air: true }); c.avatar.pos.y = c.heightAt(${b.from.x}, ${b.from.z}) + 10; c.paint.debug.freeze(null); c.avatar.yaw = 0; c.avatar.camYaw = 0; return 1`);
      await p.keyboard.down('KeyW');
      await sleep(5000);
      await p.keyboard.up('KeyW');
      await sleep(1500);
      log('2 after the glide', await st(p), 'in a footprint (id, its top over my feet):', await p.ev(`return c.collide.shapesAt(c.avatar.pos.x, c.avatar.pos.z).map((s) => String(s.id) + ' ' + Math.round(s.top - c.avatar.pos.y)).slice(0, 3)`), 'ground', await p.ev(`return +(c.avatar.pos.y - c.heightAt(c.avatar.pos.x, c.avatar.pos.z)).toFixed(1)`));
      await shot(p, 'glide_wall');
    }
    // 3: the North Avenue towers scooter, between it and its Hive Cell (1.5 m from the scooter, 3.5 m from the Cell)
    await p.ev(`const V = c.paint.debug.W().vehicles[12]; c.paint.debug.land(V.x, V.z + 1.5); return 1`);
    await sleep(1500);
    log('3 prompt at the scooter', await p.ev(`return document.querySelector('.pb-use')?.innerText || null`));
    await shot(p, 'scooter_by_cell');
    await press(p, 'KeyQ');
    await sleep(800);
    log('3 after Q', await p.ev('return c.avatar.mode'));
    await press(p, 'KeyQ');
    await sleep(800);
    log('3 out again', await p.ev('return c.avatar.mode'));
    // 4: loot from a site's edge (Tech Square: markers 15-40 m away)
    const spot = await p.ev(`const R = await import('./src/modules/paint_rules.js'), W = c.paint.debug.W(); for (let s = 0; s < R.L_LOOT; s++) { const k = R.kindOf(R.roll(W.seed, s)); const x = R.LOOT[s * 3], z = R.LOOT[s * 3 + 1]; if (R.isMarker(k) && Math.hypot(x - 760, z + 215) < 60) return { x, z }; } return null`);
    if (spot) {
      await p.ev(`c.paint.debug.land(${spot.x} - 22, ${spot.z} + 8); c.avatar.camYaw = Math.atan2(22, -(-8)); c.avatar.camPitch = -0.12; return 1`);
      await sleep(2500);
      log('4 loot in view', await p.ev('return c.paint.debug.items(45).filter((q) => q.marker || q.what === "cell").slice(0, 8)'), 'props', await p.ev('return c.paint.debug.props()'), 'bench', await p.ev('return rb.bench(10)'));
      await shot(p, 'loot_glints');
    }
    log('2-4 errors', errs(p));
    await p.context().close();
  }

  // ---- 5 after a round, phone and computer
  const meter = `if (!window.__up) { window.__up = 0; for (const P of [WebGL2RenderingContext.prototype, WebGLRenderingContext.prototype]) { const f = P.bufferSubData; P.bufferSubData = function (...a) { const d = a[2]; window.__up += d?.byteLength ?? 0; return f.apply(this, a); }; } } return 1`;
  const perFrame = `window.__up = 0; await new Promise((r) => { let n = 0; const f = () => (++n < 60 ? requestAnimationFrame(f) : r()); requestAnimationFrame(f); }); return Math.round(window.__up / 60)`;
  const btns = `return [...document.querySelectorAll('.rb-tbtn')].filter((b) => b.offsetParent && getComputedStyle(b).display !== 'none' && !b.hidden).map((b) => b.innerText.trim())`;
  for (const mobile of [true, false]) for (const how of ['quit', 'end']) {
    const p = await open('play&hour=15&q=low', { mobile, mp: false });
    await p.ev(meter);
    await p.ev(`rb.tp(-36, -30, 0); return 1`);
    await sleep(6000);
    const before = await p.ev(perFrame), b0 = await p.ev(btns);
    await p.ev(`c.paint.start({ opt: 0, seed: 4242 }); return 1`);
    for (let i = 0; i < 60; i++) { await sleep(300); if (await p.ev('return !!c.paint.game?.on')) break; }
    await sleep(9500);
    await p.ev(`c.paint.debug.land(-36, -30); return 1`);
    await sleep(1500);
    const during = await p.ev(btns);
    if (how === 'quit') await p.ev(`c.activity.stop(); return 1`); else await p.ev(`c.paint.debug.end(); return 1`);
    await sleep(4000);
    await p.ev(`document.querySelector('.rb-res-act button:last-child')?.click(); return 1`);
    await sleep(3000);
    log('5', mobile ? 'phone' : 'computer', how, { before, after: await p.ev(perFrame), buttons: { before: b0, during, after: await p.ev(btns) }, act: await p.ev('return c.activity?.name ?? null'), mode: await p.ev('return c.avatar.mode'), errors: errs(p) });
    if (how === 'end') await shot(p, `after_${mobile ? 'phone' : 'computer'}`);
    await p.context().close();
  }
};
