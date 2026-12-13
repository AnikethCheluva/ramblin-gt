// Do the round's big words (GO!, HIVE DROP) cover anything on a phone? (ICE, through icerun.sh)
//   PORT=5297 node test/paint_drive.mjs test/paint_runs/banners.mjs
// Phone sizes, upright and on the side: a Squads round, the GO! at the end of the countdown (in the Hive), then on the ground with
// squadmates, a kill feed and HIVE DROP. Every visible part of the banner against every visible HUD plate and touch button.
const SIZES = [[390, 844], [360, 780], [375, 667], [412, 915], [430, 932], [844, 390], [667, 375]];
const PARTS = ['.pb-left', '.pb-spray', '.pb-feed > div', '.pb-tl .pl', '.pb-mid', '.pb-bm > *', '.pb-lfire', '.rb-mini', '.rb-tbtn', '.rb-panels > *', '.rb-pause', '.pb-lbl'];
const OVER = `const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity !== 0 && e.offsetParent !== null ? r : null; };
  const bn = [...document.querySelectorAll('.rb-toast'), ...document.querySelectorAll('.rb-banner .rb-bn-k, .rb-banner .rb-bn-row, .rb-banner .rb-bn-s')].filter((e) => e.textContent.trim() || e.classList.contains('rb-bn-row')).map((e) => { const r = vis(e); if (!r || !e.textContent.trim()) return null; if (e.classList.contains('rb-toast')) return r; if (!e.classList.contains('rb-bn-row')) { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); } return e.querySelector('.rb-bn-t').getBoundingClientRect(); }).filter(Boolean);
  const out = [];
  for (const sel of ${JSON.stringify(PARTS)}) for (const e of document.querySelectorAll(sel)) { const r = vis(e); if (!r) continue; for (const b of bn) { const w = Math.min(r.right, b.right) - Math.max(r.left, b.left), h = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top); if (w > 1 && h > 1) out.push(sel + ' "' + (e.innerText || e.className).replace(/\\s+/g, ' ').slice(0, 30) + '" ' + Math.round(w) + 'x' + Math.round(h)); } }
  return { banner: bn.map((b) => [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]), text: document.querySelector('.rb-banner').innerText.replace(/\\s+/g, ' '), toasts: [...document.querySelectorAll('.rb-toast')].map((e) => e.textContent), over: [...new Set(out)] }`;

export default async ({ open, sleep, shot, log }) => {
  let bad = 0;
  for (const [w, h] of SIZES) {
    const page = await open('play&hour=14&paintfast', { mobile: true, w, h });
    await page.ev('c.paint.start({ opt: 6, seed: 9191 }); return 1');
    for (let k = 0; k < 60 && !(await page.ev('return !!c.paint.game?.on')); k++) await sleep(300);
    // GO! (in the Hive, the countdown's end)
    let go = null;
    for (let k = 0; k < 120 && !go; k++) { await sleep(100); go = await page.ev(`return document.querySelector('.rb-bn-t')?.textContent === 'GO!' && +getComputedStyle(document.querySelector('.rb-banner')).opacity > 0.5 ? 1 : null`); }
    await sleep(500);
    const a = await page.ev(OVER);
    log(`${w}x${h} GO!`, a);
    if (w === 390) await shot(page, `phone_go_${w}x${h}`);
    // on the ground: squadmates, a feed, the Overspray line, then HIVE DROP
    await page.ev(`const d = c.paint.debug; d.land(244, 254); const W = d.W(), me = W.jackets[d.state().me]; let n = 0; W.jackets.forEach((J, i) => { if (J.team !== me.team && n < 4) { n++; d.knock(i); } }); return 1`);
    await sleep(800);
    await page.ev(`c.ui.banner('HIVE DROP', 'Top gear is falling: the gold smoke on the map', 2600); c.ui.toast('Coat torn!', 2600); c.ui.toast('Alex is rinsing you', 2600); return 1`);
    await sleep(700);
    const b = await page.ev(OVER);
    log(`${w}x${h} HIVE DROP`, b);
    if (w === 390 || w === 844) await shot(page, `phone_drop_${w}x${h}`);
    bad += a.over.length + b.over.length;
    log('errors', page.errors.filter((e) => !/CONNECTION_REFUSED/.test(e)).slice(0, 5));
    await page.context().close();
  }
  log('covered parts in all sizes:', bad);
};
