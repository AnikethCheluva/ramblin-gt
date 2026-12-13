// The review's faults, checked as a person meets them: getting out of a vehicle, the Theodolite's scope, Traffic left off by
// Settings after a round, the glide's length, and (MOBILE=1) the USE button for markers on a phone.
export default async ({ open, sleep, shot, log }) => {
  const mobile = process.env.MOBILE === '1', tag = mobile ? 'fx_phone' : 'fx_desk';
  const page = await open('play&paintfast&hour=14', mobile ? { mobile: true } : {});
  // Traffic off as Settings leaves it (npcs.js / highway.js use the layer's visible), before the round
  await page.ev(`for (const l of ['traffic', 'highway']) { const o = c.layers.get(l); if (o) o.visible = false; } return 1`);
  const layers = () => page.ev(`return ['traffic', 'highway', 'streetcar'].map((l) => { const o = c.layers.get(l); return o ? { v: o.visible, inScene: !!o.parent } : null; })`);
  log('layers before', await layers(), 'hotbar', await page.ev(`return getComputedStyle(document.querySelector('.rb-hotbar')).visibility`));
  await page.ev(`c.paint.start({ opt: 0, seed: 31337 }); return 1`);
  for (let i = 0; i < 40 && !(await page.ev(`return !!c.paint.game?.on`)); i++) await sleep(300);
  log('layers in the round', await layers());
  // the glide: jump as soon as the Hive goes, then dive (W) to the ground; count the seconds
  for (let i = 0; i < 60 && (await page.ev(`return c.paint.debug.state().t`)) < 1; i++) await sleep(300);
  const t0 = await page.ev(`return c.paint.debug.state().t`);
  if (mobile) await page.ev(`c.input.state.touch = true; return 1`);
  await page.keyboard.press('Space');
  await page.keyboard.down('KeyW');
  let mode = '', tl = 0;
  for (let i = 0; i < 200 && mode !== 'foot'; i++) { await sleep(250); const s = await page.ev(`return c.paint.debug.state()`); mode = s.mode; tl = s.t; if (i === 12) await shot(page, `${tag}_glide`); }
  await page.keyboard.up('KeyW');
  log('glide', { jumpT: +t0.toFixed(1), landT: +tl.toFixed(1), seconds: +((tl - t0) / 4).toFixed(1), mode });   // paintfast: round time runs 4x
  // a marker: stand beside the nearest and take it (desk: Q; phone: the USE button)
  await page.ev(`c.paint.debug.land(0, 20); return 1`);   // Tech Green, where markers lie (the glide may end far from any)
  await sleep(500);
  const n = await page.ev(`return c.paint.debug.near()`);
  await page.ev(`c.paint.debug.land(${n.x} + 0.9, ${n.z}); return 1`);
  await sleep(700);
  const btns = () => page.ev(`return [...document.querySelectorAll('.rb-tbtn')].filter((b) => b.offsetParent && getComputedStyle(b).display !== 'none' && !b.hidden).map((b) => b.innerText.trim())`);
  if (mobile) {
    log('touch buttons by the marker', await btns(), n);
    const box = await page.ev(`const b = [...document.querySelectorAll('.rb-tbtn')].find((b) => b.offsetParent && !b.hidden && /USE/.test(b.innerText)); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }`);
    log('USE button', box);
    if (box) { await page.touchscreen.tap(box.x, box.y); if (n.cell) { await sleep(100); } }
    await sleep(600);
  } else { await page.keyboard.down('KeyQ'); await sleep(n.cell ? 1400 : 150); await page.keyboard.up('KeyQ'); await sleep(400); }
  log('after the take', await page.ev(`const s = c.paint.debug.state(); return { slots: s.slots, mode: s.mode }`));
  await shot(page, `${tag}_take`);
  if (!mobile) {
    // the scope: a Theodolite, aim with G
    await page.ev(`c.paint.debug.give(4 * 8 + 2); return 1`);
    await page.keyboard.press('Digit1'); await page.keyboard.press('Digit2');
    const sel = await page.ev(`return c.paint.debug.state().slots.findIndex((s) => s && (s.code >> 3) === 4)`);
    await page.keyboard.press(sel === 0 ? 'Digit1' : 'Digit2');
    await page.keyboard.down('KeyG'); await sleep(900);
    log('scope', await page.ev(`const s = document.querySelector('.pb-scope'); return { scope: getComputedStyle(s).display, fov: Math.round(c.camera.fov) }`));
    await shot(page, `${tag}_scope`);
    await page.keyboard.up('KeyG'); await sleep(300);
    // a scooter: in with Q, out with Q
    // the nearest one whose prompt is the vehicle's (a Hive Cell or loot beside it comes first)
    const vs = await page.ev(`const W = c.paint.debug.W(), A = c.avatar; return W.vehicles.filter((v) => !v.driver).map((v) => ({ x: v.x, z: v.z, kind: v.kind, d: Math.hypot(v.x - A.pos.x, v.z - A.pos.z) })).sort((a, b) => a.d - b.d).slice(0, 8)`);
    let v = null;
    for (const w of vs) {
      await page.ev(`c.paint.debug.land(${w.x} + 1.2, ${w.z}); return 1`);
      await sleep(500);
      const pr = await page.ev(`return document.querySelector('.pb-use')?.innerText || ''`);
      log('prompt by the vehicle', w.kind, pr);
      if (/Scooter|Truck/.test(pr)) { v = w; break; }
    }
    const q = async () => { await page.keyboard.down('KeyQ'); await sleep(150); await page.keyboard.up('KeyQ'); await sleep(500); };
    await q();
    const inV = await page.ev(`return { mode: c.paint.debug.state().mode, am: c.avatar.mode }`);
    await page.keyboard.down('KeyW'); await sleep(1500); await page.keyboard.up('KeyW');
    await shot(page, `${tag}_drive`);
    await q();
    log('vehicle', v.kind, 'in', inV, 'after Q', await page.ev(`return { mode: c.paint.debug.state().mode, am: c.avatar.mode }`));
  }
  // end the round; the layers come back as they were
  await page.ev(`c.paint.debug.end(); return 1`);
  await sleep(4000);
  log('after the round', { activity: await page.ev(`return c.activity?.name || null`), layers: await layers(), hotbar: await page.ev(`return getComputedStyle(document.querySelector('.rb-hotbar')).visibility`) });
  await shot(page, `${tag}_end`);
  log('errors', page.errors.filter((e) => !/CONNECTION_REFUSED|favicon/.test(e)).slice(0, 15));
};
