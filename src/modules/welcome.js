// The pages a new player reads before the first steps: name and look, moving, getting around, people, games and parties.
// They come up once, over the paused game, after the first Multiplayer or Single player on the title: the world runs
// behind them and the connection is made meanwhile. "How to play" on the title and in the pause menu brings them back.
// Keys come from input.KEYMAP and from the Controls sheet (ctx.ui.controls), so a new key is right here by itself.
// Save 'welcome': false while they are open for the first time, true once finished or skipped.
// The same box shows the update card, "What is new" (news.js, loaded when it opens): once per browser for each NEWS, right after
// Play (after the welcome pages for a new player), and from its row by How to play. Save 'news' = NEWS once it has been shut.
// For now (ALWAYS) it comes after every Play from the title: whoever has shut this NEWS before gets only its first page (the Airport).
export const NEWS = '2026-12-dec';
const ALWAYS = true;
const STARTS = ['play', 'inside', 'snap', 'cam', 'spawn'];   // addresses that say where to start

// A new player: nobody who has played before these pages existed ('pos' and 'log' are written in the first seconds).
export const isNew = (save, params) => !STARTS.some((k) => params.has(k)) && (save('welcome', null) ?? !!(save('pos', null) || save('log', null))) === false;
export const seesNews = (save, params) => !STARTS.some((k) => params.has(k)) && (ALWAYS || save('news', null) !== NEWS);
export const onlyFirst = (save) => save('news', null) === NEWS;   // seen this card already: the newest page alone

const CSS = `
dialog.rb-wl { position: fixed; inset: 0; margin: auto; padding: 0; border: 0; background: none; color: #fff; overflow: visible; pointer-events: auto; zoom: var(--ui);
  width: min(620px, calc((100vw - 24px) / var(--ui))); height: fit-content; max-width: none; max-height: none; }
.rb-wl::backdrop { background: rgba(0,14,30,.62); }
.rb-wl.late, .rb-wl.late::backdrop { animation: rbwl .4s .5s both; }   /* after the wipe */
@keyframes rbwl { from { opacity: 0; } }
.rb-wl-box { display: flex; flex-direction: column; max-height: calc((100dvh - 20px) / var(--ui)); background: linear-gradient(180deg, #00305a, #001c36); }
.rb-wl-end { display: flex; align-items: center; gap: 10px; padding: 12px 14px 12px 20px; }
.rb-wl-end > :first-child { margin-right: auto; }
.rb-wl .rb-btn { min-height: 44px; white-space: nowrap; }
.rb-wl-pages { display: grid; padding: 0 20px; overflow-y: auto; min-height: 0; }   /* all pages in one cell: the box keeps its size */
.rb-wl section { grid-area: 1 / 1; min-width: 0; visibility: hidden; opacity: 0; }
.rb-wl section.on { visibility: visible; opacity: 1; transition: opacity .18s; }
.rb-wl-pic { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; height: 196px; overflow: hidden;
  background: linear-gradient(rgba(0,26,51,.9), rgba(0,26,51,.9)), var(--rb-hex); background-size: auto, var(--rb-hex-size); border: 1px solid rgba(179,163,105,.28); }
.rb-wl-pic > div { display: flex; align-items: center; justify-content: center; gap: 8px; }
.rb-wl h2 { margin: 16px 0 8px; font-size: 24px; }
.rb-wl p { margin: 0 0 8px; font-size: 15px; line-height: 1.45; color: rgba(255,255,255,.88); }
.rb-wl p.bad { color: var(--rb-honey-hi); }
.rb-wl p .rb-cap { margin: 0 2px; font-size: 14px; color: #fff; }
.rb-wl .rb-wl-me { display: flex; gap: 10px; margin: 0 0 12px; }
.rb-wl-me .rb-text { flex: 1; min-width: 0; margin: 0; }
.rb-wl-tag { max-width: 90%; padding: 4px 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 600 16px/1.4 system-ui, sans-serif; background: rgba(0,26,51,.9); border-bottom: 2px solid var(--rb-gold); }
.rb-wl-key { display: grid; place-items: center; width: 44px; height: 42px; font-size: 15px; font-weight: 700; border: 1px solid var(--rb-gold); border-bottom-width: 4px; background: #01203d; }
.rb-wl-key.wide { width: auto; min-width: 84px; padding: 0 12px; }
.rb-wl .rb-key { display: inline-grid; }
.rb-wl-pic small { max-width: 130px; font-size: 13px; color: var(--rb-t2); text-align: center; }
.rb-wl-wasd { display: grid; grid-template-columns: repeat(3, 44px); gap: 5px; }
.rb-wl-wasd > :first-child { grid-column: 2; } .rb-wl-wasd > :nth-child(2) { grid-column: 1; }
.rb-wl-pic > div.rb-wl-move { gap: 44px; }
.rb-wl-move > div { display: grid; justify-items: center; gap: 7px; }
.rb-wl-hex { display: grid; place-items: center; width: 62px; height: 71.6px; font-size: 12px; font-weight: 700; letter-spacing: .06em; background: var(--rb-hexo); }
.rb-wl-hex.big { width: 100px; height: 115.5px; }
.rb-wl-hex i { width: 42px; height: 48.5px; clip-path: var(--rb-hexclip); background: var(--rb-honey); }
.rb-wl-bar { --slot: 50px; } .rb-wl-bar .rb-slot { width: var(--slot); height: var(--slot); } .rb-wl-bar .rb-slot svg { width: 73%; height: 73%; }
.rb-wl .rb-wl-bar { gap: 4px; } .rb-root .rb-wl-bar .rb-hb-gar { position: static; flex-direction: column; width: auto; height: auto; margin: 0 0 0 4px; padding: 4px 8px; } .rb-wl-bar .rb-hb-gar::after { display: none; } .rb-wl-pic .rb-slot[aria-pressed="true"]::after { display: none; }
.rb-wl-pic .rb-map-legend { zoom: 1; position: static; flex-wrap: wrap; gap: 6px 18px; padding: 0; font-size: 13px; color: #fff; }
.rb-wl-pic .rb-map-legend div { display: flex; margin: 0; }
.rb-wl-pic > .rb-wl-chat { flex-direction: column; align-items: stretch; width: min(330px, 92%); gap: 6px; font-size: 13px; }
.rb-wl-strip { display: flex; align-items: center; align-self: flex-start; height: 34px; border: 1px solid rgba(179,163,105,.45); background: var(--rb-plate); }
.rb-wl-strip span { display: flex; align-items: center; height: 100%; padding: 0 12px; font-weight: 600; } .rb-wl-strip span + span { border-left: 1px solid rgba(179,163,105,.45); }
.rb-wl-say { display: flex; align-items: center; gap: 8px; min-height: 30px; padding: 0 12px; background: #01203d; } .rb-wl-say b { color: var(--rb-buzz); } .rb-wl-say em { margin-left: auto; font-style: normal; padding: 2px 8px; border: 1px solid var(--rb-gold); } .rb-wl-say em + em { margin: 0; }
.rb-wl-ask { display: flex; align-items: center; align-self: center; gap: 10px; font-size: 14px; font-weight: 600; }
.rb-wl-pic > ol { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 10px 14px; margin: 0; padding: 0; list-style: none; font-size: 14px; }
.rb-wl ol li { display: contents; } .rb-wl ol li > div { white-space: nowrap; display: flex; align-items: center; gap: 8px; }
.rb-wl ol .rb-btn { min-height: 38px; padding: 0 12px; font-size: 13px; letter-spacing: .04em; text-transform: none; color: #fff; background-color: #01203d; } .rb-wl ol .rb-btn-p { color: #001c36; }
.rb-wl ol .rb-btn:hover { background-color: #01203d; }
.rb-wl.news .rb-wl-pic { height: auto; aspect-ratio: 16 / 9; zoom: 1; } .rb-wl-pic img { width: 100%; height: 100%; object-fit: cover; } .rb-wl [data-wl="pin"] { max-width: 100%; white-space: normal; }
.rb-wl-dots { display: flex; gap: 7px; } .rb-wl-dots i { width: 11px; height: 12.7px; clip-path: var(--rb-hexclip); background: rgba(255,255,255,.28); } .rb-wl-dots i.on { background: var(--rb-buzz); }
@media (max-height: 760px) {   /* the title's rows from Customize on in pairs: room for these */
  .rb-title .rb-menu { grid-template-columns: 1.12fr 1fr; }
  .rb-title .rb-mi:is([data-act="customize"], [data-act="settings"], [data-act="howto"], [data-act="news"], [data-act="controls"], [data-act="credits"], a) { grid-column: auto; gap: 12px; padding: 4px 4px 4px 16px; font-size: 14px; letter-spacing: .08em; white-space: nowrap; }
  .rb-title .rb-mi:is([data-act="settings"], [data-act="news"], [data-act="credits"]) { padding-left: 8px; }
}
@media (max-height: 760px) and (orientation: portrait) { .rb-title .rb-mi:not(.go) { min-height: 40px; } }   /* one row in a column more than before */
@media (max-height: 760px) and (min-height: 481px) and (orientation: landscape) {   /* the update card on a low screen: the picture beside the words */
  dialog.rb-wl.news { width: min(800px, calc((100vw - 24px) / var(--ui))); }
  .rb-wl.news .rb-wl-pages { padding-top: 6px; }
  .rb-wl.news section { position: relative; min-height: 200px; padding-left: calc(46% + 18px); }
  .rb-wl.news .rb-wl-pic { position: absolute; left: 0; top: 0; width: 46%; } .rb-wl.news h2 { margin-top: 0; }
}
@media (max-height: 360px) and (orientation: landscape) {   /* a phone on its side with the browser's bars */
  .rb-t-main > .rb-k { display: none; } .rb-title .rb-wordmark { font-size: 38px; } .rb-title .rb-menu .rb-mi { min-height: 38px; }
}
@media (max-height: 590px), (max-width: 345px) {   /* zoom: the picture gets smaller with all that is in it */
  .rb-wl-pic { zoom: .76; } .rb-wl h2 { margin: 10px 0 6px; } .rb-wl-end { padding-top: 6px; padding-bottom: 6px; }
}
@media (max-width: 480px) {
  .rb-wl-pages { padding: 0 14px; } .rb-wl-end { padding-left: 16px; padding-right: 12px; }
  .rb-wl .rb-wl-me { flex-direction: column; } .rb-wl-me .rb-text { flex: none; }
  .rb-wl-pic > div.rb-wl-move { gap: 22px; } .rb-wl-bar { --slot: 42px; }
  .rb-wl.news .rb-wl-dots { gap: 4px; } .rb-wl.news .rb-wl-dots i { width: 9px; height: 10.4px; }   /* seven pages: room for Start playing */
}
@media (max-width: 380px) {
  .rb-wl-end { gap: 8px; } .rb-wl-dots { gap: 5px; } .rb-wl-end .rb-btn { padding: 8px 10px; letter-spacing: .06em; } .rb-wl h2 { font-size: 20px; }
}
@media (max-height: 480px) and (orientation: landscape) {   /* a phone on its side: the picture beside the words */
  dialog.rb-wl { width: min(800px, calc(100vw - 24px - var(--sal) - var(--sar))); }
  .rb-wl-end { padding: 6px 10px 6px 16px; }
  .rb-wl-end:first-child { position: absolute; left: 102px; bottom: 0; } .rb-wl-end .rb-k { display: none; }   /* Skip goes down beside the dots */
  .rb-wl.news .rb-wl-end:first-child { left: var(--skip); }   /* beside as many dots as there are pages */
  .rb-wl-pages { padding-top: 14px; }
  .rb-wl section { position: relative; min-height: 200px; padding-left: calc(46% + 18px); }
  .rb-wl-pic { position: absolute; left: 0; top: 0; bottom: 0; width: 46%; height: auto; zoom: 1; } .rb-wl.news .rb-wl-pic { aspect-ratio: auto; }
  .rb-wl h2 { margin: 2px 0 8px; font-size: 20px; } .rb-wl p { font-size: 14px; }
  .rb-t-sub { margin-bottom: 8px; } .rb-title .rb-menu { padding: 6px 0 2px; } .rb-title [data-act="play"] { min-height: 44px; margin-bottom: 0; } .rb-title .rb-mi:not(.go) { min-height: 36px; }
  .rb-wl .rb-wl-me { flex-direction: column; } .rb-wl-me .rb-text { flex: none; }
  .rb-wl-pic > div.rb-wl-move { gap: 22px; } .rb-wl-bar { --slot: 44px; }
}
@media (max-height: 480px) and (orientation: landscape) and (max-width: 740px) { .rb-wl-pic { zoom: .85; } .rb-title .rb-tele { display: none; } }
@media (max-height: 480px) and (orientation: landscape) and (max-width: 600px) { .rb-wl-pic { zoom: .74; } }`;

const NAME_LINE = 'Type your name. Others see it above your head and in the chat.';
const MOUSE = '<svg viewBox="0 0 60 84" width="60" height="84" fill="none" stroke="#B3A369" stroke-width="2"><rect x="9" y="2" width="42" height="68" rx="21" fill="#01203d"/><path d="M30 2V28M9 30H51"/><path d="M30 12V20" stroke="#EAAA00" stroke-width="5" stroke-linecap="round"/><path d="M14 79H46M14 79L19 75M14 79L19 83M46 79L41 75M46 79L41 83" stroke="#EAAA00"/></svg>';
// The player's own figure, in the colours of the saved look.
const figure = (l = {}) => `<svg viewBox="0 0 60 104" width="66" height="114" stroke-linecap="round"><ellipse cx="30" cy="99" rx="22" ry="4" fill="#000" opacity=".35"/>
<path d="M24 62V94M36 62V94" stroke="${/shorts|skirt/.test(l.bottom) ? l.skin : l.bottomColor}" stroke-width="9"/><path d="M24 62V74M36 62V74" stroke="${l.bottomColor}" stroke-width="11"/><path d="M22 97H26M34 97H38" stroke="#F2F2EE" stroke-width="7"/>
<path d="M16 38L12 60M44 38L48 60" stroke="${l.skin}" stroke-width="7"/><path d="M17 36L15 46M43 36L45 46" stroke="${l.topColor}" stroke-width="9"/><rect x="17" y="31" width="26" height="34" rx="6" fill="${l.topColor}"/>
<circle cx="30" cy="18" r="12" fill="${l.skin}"/><path d="M17.5 18A12.5 12.5 0 0 1 42.5 18Q36 12 30 12T17.5 18Z" fill="${l.hairColor}" stroke="${l.hairColor}" stroke-width="2"/><path d="M26 20V21M34 20V21" stroke="#0B1A2B" stroke-width="2.4"/>${l.hat && l.hat !== 'none' ? `<path d="M17 14A13 13 0 0 1 43 14H50Z" fill="${l.hat === 'RAT cap' ? '#EAAA00' : '#003057'}" stroke="#F9F6E5"/>` : ''}</svg>`;

export async function init(ctx) {
  const root = document.querySelector('.rb-root');
  if (!root || !window.HTMLDialogElement) return;   // Safari before 15.4: the field guide is still there
  const { input } = ctx, tone = (f, f1) => ctx.audio.tone({ type: 'triangle', f, f1, dur: 0.1, gain: 0.045 });
  let due = isNew(ctx.save.get, ctx.params), at = 0, from = null;   // from: the state they were opened in, null while closed
  let fresh = seesNews(ctx.save.get, ctx.params), kind = 'howto', N = null, loading = null, wait = false;   // fresh: the update card is due; N: news.js; wait: it opens soon
  const one = onlyFirst(ctx.save.get);   // as saved before this visit: after Play the card shows its first page only
  const news = () => (loading ||= import('./news.js').then((m) => { N = m; }, () => { loading = null; }));

  // ---------------------------------------------------------------- what is on the pages
  const cap = (t) => `<span class="rb-cap">${t}</span>`;
  const name = (action) => (Object.keys(input.KEYMAP).find((c) => input.KEYMAP[c] === action && !c.startsWith('Arrow')) || '').replace(/^(Key|Digit)|(Left|Right)$/g, '').replace('Escape', 'Esc');
  const key = (action) => cap(name(action));
  function pages() {
    const touch = root.classList.contains('rb-touchui'), mp = ctx.multiplayer, sheet = document.createElement('div');
    ctx.ui.controls?.(sheet);
    const listed = (what) => [...[...sheet.querySelectorAll('tr')].find((r) => r.textContent.trim().startsWith(what))?.querySelectorAll('.rb-cap') || []].map((c) => c.outerHTML).join(' ');   // a row of the Controls sheet
    const big = (action) => `<span class="rb-wl-key${name(action).length > 1 ? ' wide' : ''}">${name(action)}</span>`, hex = (t) => `<span class="rb-wl-hex">${t}</span>`;
    const slots = [...root.querySelectorAll('.rb-hb-row .rb-slot')].slice(0, 5).concat(root.querySelector('.rb-hb-gar') || []).map((b) => b.outerHTML).join('');
    const pins = [...root.querySelectorAll('.rb-map-legend .p:not(.rb-lg-mp)')].map((p) => p.outerHTML).join('');
    const step = (n) => `<span class="rb-key">${n}</span>`, btn = (t, p = '') => `<span class="rb-btn${p}">${t}</span>`;
    return [
      ['Your name and look', `<span class="rb-wl-tag"></span><span class="rb-wl-fig"></span>`,
        `<div class="rb-wl-me">${mp ? '<input class="rb-text" maxlength="20" autocomplete="off" enterkeyhint="next" aria-label="Your name">' : ''}<button type="button" class="rb-btn" data-act="customize">Change your look</button></div>`,
        mp ? NAME_LINE : '', 'Both can be changed later, under Customize.'],
      ['Walk and look around', touch
        ? `<div class="rb-wl-move"><div><span class="rb-wl-hex big"><i></i></span><small>Left thumb: walk</small></div><div><span style="display:flex;gap:6px">${hex('JUMP')}</span><small>Right side: drag to look</small></div></div>`
        : `<div class="rb-wl-move"><div><span class="rb-wl-wasd">${['forward', 'left', 'back', 'right'].map(big).join('')}</span><small>Walk</small></div><div>${big('sprint')}<small>Hold to run</small>${big('jump')}<small>Jump</small></div><div>${MOUSE}<small>Look</small></div></div>`, '',
        ...(touch ? ['Put your left thumb anywhere on the left. Push past the ring to run.', 'A gold button appears at doors, cars and games. Tap it.', 'Tap II to pause. Settings and this guide are there too.']
          : [`Move the mouse to look${/Arrow/.test(listed('Look')) ? ', or use the arrow keys' : ''}.`, `${key('menu')} pauses and gives the mouse back. Settings and this guide are there too.`])],
      ['Get around campus', `<div class="rb-wl-bar">${slots}</div><div class="rb-map-legend">${pins}</div>`, '',
        `${touch ? 'Tap' : 'Press a number for'} the rocket bike, Buzz, the Wreck or the trike. Collect more cars and rockets for your garage.`,
        `${touch ? 'Tap the gold button' : `Press ${key('interact')}`} at doors, cars and trains.`,
        `${touch ? 'Tap the small map, top right' : `${key('map')} for the map`}. Pick a place and follow the waypoint.`],
      ['Meet people', `<div class="rb-wl-chat"><div class="rb-wl-strip"><span>Chat</span><span><i class="rb-hexi"></i>Online</span><span>Party</span></div><div class="rb-wl-say"><span><b>Alex</b>: race you to Tech Tower</span></div><div class="rb-wl-say"><b>Alex</b><em>Mute</em><em>Report</em></div></div><div class="rb-wl-ask">${touch ? btn('Ride with Alex', ' rb-btn-p') : `<span class="rb-key">${name('interact')}</span>Ride with Alex`}</div>`, '',
        'Online you share the campus with other players. If it is full you play alone, and the game tells you when there is room.',
        `${touch ? 'Tap Chat to write.' : `${listed('Chat')} to chat.`} ${touch ? 'Tap' : 'Click'} a name to mute or report.`,
        `${touch ? 'Tap the gold button' : key('interact')} at someone's Wreck or team car to ride along.`],
      ['Games and parties', `<ol><li>${step(1)}<div>${touch ? '' : listed('Party')}${btn('Party')}</div></li><li>${step(2)}<div>Pick a game ${btn('Start a party', ' rb-btn-p')}</div></li><li>${step(3)}<div>${btn('Invite all')}${btn('Start', ' rb-btn-p')}</div></li></ol>`, '',
        `Alone: go to a Minigame pin on the map and ${touch ? 'tap the gold button' : `press ${key('interact')}`}.`,
        'Parties work in the global lobby, not in your personal lobby. Join one under Party, or from its invitation by the chat.',
        `To stop a game, ${touch ? 'tap ✕ by the small map' : `press ${key('menu')}, then Quit`}. Leave a party under Party.`],
    ];
  }

  // ---------------------------------------------------------------- the box: a modal <dialog>, which keeps the focus and lies over everything
  document.head.appendChild(document.createElement('style')).textContent = CSS;
  const dlg = document.createElement('dialog'), $ = (s) => dlg.querySelector(s);
  dlg.className = 'rb-wl';
  root.appendChild(dlg);
  for (const b of root.querySelectorAll('.rb-mi[data-act="controls"]')) b.insertAdjacentHTML('beforebegin', '<button class="rb-mi" data-act="howto"><span class="rb-mi-i"></span>How to play</button><button class="rb-mi" data-act="news"><span class="rb-mi-i"></span>What is new</button>');

  function build() {
    const news = kind === 'news', P = news ? N.pages(root.classList.contains('rb-touchui') ? 'tap the gold button' : `press ${key('interact')}`, one && from === 'play') : pages();
    dlg.classList.toggle('news', news);
    dlg.style.setProperty('--skip', P.length > 1 ? `${24 + 17 * P.length}px` : '16px');
    dlg.innerHTML = `<div class="rb-panel rb-wl-box"><div class="rb-wl-end"><div class="rb-k"><i class="rb-hexi"></i>${news ? 'What is new' : 'How to play'}</div><button type="button" class="rb-btn" data-wl="skip">${from === 'play' ? 'Skip' : 'Close'}</button></div>
      <div class="rb-wl-pages">${P.map(([title, pic, extra, ...lines], i) => `<section aria-labelledby="rb-wl-${i}"><div class="rb-wl-pic"${news ? '' : ' aria-hidden="true" inert'}>${pic}</div><h2 class="rb-h2" id="rb-wl-${i}" tabindex="-1">${title}</h2>${extra}${lines.filter(Boolean).map((l) => `<p>${l}</p>`).join('')}</section>`).join('')}</div>
      <div class="rb-wl-end"><div class="rb-wl-dots" role="img">${P.length > 1 ? '<i></i>'.repeat(P.length) : ''}</div><button type="button" class="rb-btn" data-wl="back">Back</button><button type="button" class="rb-btn rb-btn-p" data-wl="next"></button></div></div>`;
    const nm = $('input'), mp = ctx.multiplayer;
    if (nm) {   // the same name as in Customize and Settings
      nm.value = mp.name;
      nm.oninput = () => { $('.rb-wl-tag').textContent = nm.value.trim() || mp.name; };
      nm.onchange = () => { nm.value = $('.rb-wl-tag').textContent = mp.setName(nm.value); nameLine(NAME_LINE); };
    }
  }
  function show() {
    const all = [...dlg.querySelectorAll('section')], last = at === all.length - 1;
    all.forEach((s, i) => s.classList.toggle('on', i === at));
    dlg.setAttribute('aria-labelledby', `rb-wl-${at}`);
    dlg.querySelectorAll('.rb-wl-dots i').forEach((d, i) => d.classList.toggle('on', i === at));
    $('.rb-wl-dots').setAttribute('aria-label', `Page ${at + 1} of ${all.length}`);
    $('[data-wl="back"]').style.visibility = at ? '' : 'hidden';
    $('[data-wl="next"]').textContent = !last ? 'Next' : from === 'play' ? 'Start playing' : 'Done';
    if (kind === 'howto') { $('.rb-wl-tag').textContent = ctx.multiplayer?.name || 'You'; $('.rb-wl-fig').innerHTML = figure(ctx.avatar.look || {}); }
    $('.rb-wl-pages').scrollTop = 0;
    all[at].querySelector('h2').focus({ preventScroll: true });
  }
  function open(k = 'howto', was = ctx.state) {   // news: once news.js is loaded
    if (from) return;
    from = was; at = 0; kind = k;
    root.dataset.overlay = 'welcome';   // no pause menu behind
    if (from !== 'play') tone(520, 820); else if (k === 'howto') ctx.save.set('welcome', false);
    if (ctx.state === 'play') ctx.setState('pause');
    dlg.classList.toggle('late', !!root.querySelector('.rb-wipe'));
    build(); dlg.showModal(); show();
  }
  function shut() {
    if (kind === 'news') { fresh = false; ctx.save.set('news', NEWS); }
    from = null; due = false;
    if (dlg.contains(document.activeElement)) document.activeElement.blur();   // a name still being typed
    delete root.dataset.overlay;   // first: the focus goes back to the menu row they were opened from
    dlg.close(); dlg.textContent = '';
  }
  function close(read) {
    const was = from, howto = kind === 'howto';
    if (!was) return;
    shut();
    if (howto) ctx.save.set('welcome', true);
    if (read && howto) ctx.emit('welcome:read');
    tone(read ? 660 : 740, read ? 990 : 440);
    if (was !== 'play') return;
    if (howto && fresh && N && !ctx.activity) return open('news', 'play');   // a new player: the update card next
    ctx.setState('play'); input.requestLock(); ctx.canvas.focus({ preventScroll: true });
  }
  const nameLine = (text) => { const p = $('.rb-wl-me + p'); p.textContent = text; p.classList.toggle('bad', text !== NAME_LINE); };
  // A toast would run out unseen under the pages: it waits for the game. A refused name shows at the name.
  const held = [], flush = () => { for (const t of held.splice(0).slice(-3)) ctx.ui.toast(...t); };
  function hold(text, ms) {
    if (!from && !((due || wait) && ctx.state === 'play')) return false;
    if (from && at < 2 && /old name/.test(text) && $('input')) { nameLine(text); if (at) go(-1); } else held.push([text, ms]);
    return true;
  }
  function go(d, finish = true) {
    const n = dlg.querySelectorAll('section').length;
    if (at + d < 0 || (at + d === n && !finish)) return;
    if (at + d === n) return close(true);
    at += d; tone(1480, 1480); show();
  }

  dlg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-wl]'), a = b?.dataset.wl, was = from;
    if (a === 'pin') { ctx.ui.pin({ x: +b.dataset.x, z: +b.dataset.z, label: b.dataset.l }); close(true); if (was === 'pause') { ctx.setState('play'); input.requestLock(); } }
    else if (a === 'skip') close(false); else if (a) go(a === 'next' ? 1 : -1);
  });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(false); });   // Android's back
  root.addEventListener('click', (e) => { if (e.target.closest('[data-act="howto"]')) open(); else if (e.target.closest('[data-act="news"]')) news().then(() => N && open('news')); });
  addEventListener('keydown', (e) => {   // first of all listeners: neither the game nor its menus hear a key meanwhile
    if (!dlg.open) return;
    e.stopPropagation();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target, text = t.tagName === 'INPUT', enter = /^(Numpad)?Enter$/.test(e.code), dir = text ? 0 : { ArrowRight: 1, ArrowLeft: -1 }[e.code];
    if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) text ? show() : close(false); }
    else if (dir) { e.preventDefault(); if (!e.repeat) go(dir, false); }
    else if ((enter || (e.code === 'Space' && !text)) && (e.repeat || root.querySelector('.rb-wipe'))) e.preventDefault();   // still the press that opened them
    else if (enter && !e.isComposing && t.tagName !== 'BUTTON') { e.preventDefault(); go(1); }
  }, true);
  ctx.on('state', ({ from: was, to }) => {
    if (to === 'title' && fresh) news();   // after the boot: the update card is loaded by Play (without it by then, it waits for the next Play)
    if (was === 'title' && to === 'play' && due) queueMicrotask(() => { if (ctx.state === 'play') open(); });   // when everybody has heard of 'play'
    else if (was === 'title' && to === 'play' && fresh && N) {   // the update card now (after the welcome pages: close() opens it)
      wait = true;
      queueMicrotask(() => { wait = false; if (ctx.state === 'play' && !from && !ctx.activity) open('news'); else { flush(); if (ctx.state === 'play') input.requestLock(); } });
    }
    if (to === 'play' && from) { shut(); ctx.canvas.focus({ preventScroll: true }); }   // a party's round starts under them
    if (to === 'play') flush();
    if (!from) return;
    if (to === 'editor') { dlg.close(); root.querySelector('.rb-ed-body button')?.focus({ preventScroll: true }); }   // Change your look, and back
    else if (was === 'editor') { root.dataset.overlay = 'welcome'; dlg.classList.remove('late'); dlg.showModal(); show(); }
  });
  ctx.welcome = { get due() { return due || (fresh && !!N); }, open, hold };
}
