// UI stylesheet, injected as a <style> element so the production bundle carries it (fonts load page-relative).
// Hive edition (see the hive SPEC): navy glass, Tech Gold hairlines, pointy-top hexes; the bees are the motion, the comb
// is the structure. `.rb-bee` and `@keyframes rbfl` come from index.html (boot CSS) and are only modified here.
const u = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const X = "xmlns='http://www.w3.org/2000/svg'";
const HONEY = "<defs><linearGradient id='g' x1='0' y1='0' x2='.6' y2='1'><stop offset='0' stop-color='#FFE27D'/><stop offset='.55' stop-color='#EAAA00'/><stop offset='1' stop-color='#A97400'/></linearGradient></defs>";
const SLOT = (fill, stroke, w) => u(`<svg ${X} viewBox='0 0 56 56'><path d='M9 1.5H47L54.5 9V47L47 54.5H9L1.5 47V9Z' fill='${fill}' stroke='${stroke}' stroke-width='${w}'/></svg>`);
const BTN = (fill, stroke) => u(`<svg ${X} viewBox='0 0 66 76'>${HONEY}<path d='M33 1.5L64.5 19.5V56.5L33 74.5L1.5 56.5V19.5Z' fill='${fill}' stroke='${stroke}' stroke-width='2'/></svg>`);

export default String.raw`
/* Latin 'RB Mono' face: index.html boot CSS (style#boot-css stays after boot). */
@font-face {
  font-family: 'RB Mono'; font-style: normal; font-weight: 100 800; font-display: swap;
  src: url('./assets/fonts/JetBrainsMono-greek.woff2') format('woff2');
  unicode-range: U+0370-0377, U+037A-037F, U+0384-038A, U+038C, U+038E-03A1, U+03A3-03FF;
}

:root {
  --rb-navy: #003057; --rb-gold: #B3A369; --rb-buzz: #EAAA00; --rb-medgold: #A4925A; --rb-darkgold: #857437;
  --rb-gray: #54585A; --rb-pi: #D6DBD4; --rb-paper: #F9F6E5;
  --rb-ink: #0B1A2B; --rb-deep: #001A33; --rb-honey-hi: #FFE27D; --rb-honey-lo: #A97400;
  --rb-t2: rgba(255, 255, 255, .76); --rb-t3: rgba(255, 255, 255, .56); --rb-t4: rgba(255, 255, 255, .36);
  --rb-rule: rgba(179, 163, 105, .38);
  --rb-plate: rgba(0, 26, 51, .86);
  --rb-font: 'RB Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  --rb-hexclip: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
  --rb-honey: linear-gradient(160deg, var(--rb-honey-hi), var(--rb-buzz) 55%, var(--rb-honey-lo));
  --rb-wax: linear-gradient(180deg, #E6DAA6, #B9A96B 60%, #857437);
  --rb-glass: linear-gradient(180deg, rgba(0, 48, 87, .86), rgba(0, 26, 50, .92));
  --rb-hexo: ${u(`<svg ${X} viewBox='0 0 22 25.4'><path d='M11 1.2L20.8 6.85V18.55L11 24.2L1.2 18.55V6.85Z' fill='#001a32' fill-opacity='.7' stroke='#B3A369' stroke-width='1.7'/></svg>`)} 0 0 / 100% 100% no-repeat;
  --sat: env(safe-area-inset-top, 0px); --sar: env(safe-area-inset-right, 0px);
  --sab: env(safe-area-inset-bottom, 0px); --sal: env(safe-area-inset-left, 0px);
  --rb-pad: 14px;
}

#ui > .rb-root { pointer-events: none; }
.rb-root { position: absolute; inset: 0; font: 400 13px/1.4 var(--rb-font); color: #fff; -webkit-font-smoothing: antialiased;
  font-variant-numeric: tabular-nums; -webkit-tap-highlight-color: transparent; }
.rb-root * { box-sizing: border-box; }
:where(.rb-root) button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; text-align: left;
  letter-spacing: inherit; -webkit-appearance: none; appearance: none; }
.rb-root :focus { outline: none; }
.rb-range:focus-visible, .rb-text:focus-visible, .rb-check input:focus-visible, .rb-chip:focus-visible, .rb-sw:focus-visible, .rb-map-btns button:focus-visible, .rb-seg button:focus-visible, .rb-x:focus-visible, .rb-log-row > summary:focus-visible { outline: 2px solid var(--rb-buzz); outline-offset: 2px; }
:where(.rb-root) b { font-weight: 600; }
.rb-root:not([data-state="play"]) :is(.rb-banner, .rb-toasts, .rb-ar) { visibility: hidden; }   /* waypoints freeze with the game */

/* ------------------------------------------------------------------ shared pieces */
.rb-k { font-size: 12px; font-weight: 500; letter-spacing: .14em; text-transform: uppercase; color: var(--rb-t3); }
.rb-h2 { margin: 0; font-size: 22px; font-weight: 700; letter-spacing: .03em; line-height: 1.15; }
.rb-hexi { display: inline-block; width: 8px; height: 9.2px; margin-right: 7px; vertical-align: -1px; background: var(--rb-buzz); clip-path: var(--rb-hexclip); }
.rb-rule { height: 1px; background: linear-gradient(90deg, var(--rb-gold), rgba(179,163,105,.12)); margin: 8px 0; }

/* the panel: navy glass, one hairline, a three-cell comb tab on the top-left corner */
.rb-panel { position: relative; background: var(--rb-glass); border: 1px solid rgba(179,163,105,.28); }
.rb-panel::before { content: ''; position: absolute; left: 9px; top: -6px; width: 31px; height: 11px; pointer-events: none;
  background: ${u(`<svg ${X} viewBox='0 0 31 11'><path d='M5 .5L9.3 3V8L5 10.5L.7 8V3Z' fill='#EAAA00'/><path d='M15.5 .5L19.8 3V8L15.5 10.5L11.2 8V3ZM26 .5L30.3 3V8L26 10.5L21.7 8V3Z' fill='#001d38' stroke='#B3A369'/></svg>`)} 0 0 / 100% 100% no-repeat; }
@media (pointer: fine) {
  .rb-menu, .rb-sheet, .rb-ed, .rb-modal-box, .rb-map-head { -webkit-backdrop-filter: blur(9px) saturate(1.15); backdrop-filter: blur(9px) saturate(1.15); }
}

/* menus: a numbered hex index spine; hover, focus and the open item fill the cell with honey */
.rb-mi[hidden] { display: none; }
.rb-menu { display: flex; flex-direction: column; padding: 12px 0 8px; pointer-events: auto; }
.rb-mi { position: relative; display: flex; align-items: center; gap: 14px; min-height: 44px; padding: 8px 22px 8px 16px; font-size: 16px; font-weight: 600;
  letter-spacing: .14em; text-transform: uppercase; color: var(--rb-t2); transition: color .12s, background .12s; }
.rb-mi .rb-mi-i { flex: none; display: grid; place-items: center; width: 22px; height: 25.4px; font-size: 12px; font-weight: 600; letter-spacing: 0;
  color: var(--rb-t3); background: var(--rb-hexo); clip-path: var(--rb-hexclip); transition: transform .14s; }
.rb-mi:hover, .rb-mi:focus-visible, .rb-mi.sel { color: #fff; background: linear-gradient(90deg, rgba(179,163,105,.22), rgba(179,163,105,0) 80%); }
.rb-mi:hover .rb-mi-i, .rb-mi:focus-visible .rb-mi-i, .rb-mi.sel .rb-mi-i, .rb-title [data-act="play"] .rb-mi-i { background: var(--rb-honey); color: #001c36; }
.rb-mi:hover .rb-mi-i, .rb-mi:focus-visible .rb-mi-i { transform: scale(1.1); }
.rb-mi:active { background: rgba(133,116,55,.45); }
.rb-mi .rb-mi-x { margin-left: auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; font-weight: 500; letter-spacing: .02em; text-transform: none; color: var(--rb-t2); }
.rb-mi-x:empty { display: none; }

.rb-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 36px; padding: 8px 16px; font-size: 12px; font-weight: 600;
  letter-spacing: .16em; text-transform: uppercase; color: var(--rb-t2); border: 1px solid rgba(179,163,105,.45) !important; transition: background .12s, color .12s; }
.rb-btn:hover, .rb-btn:focus-visible { color: #fff; background: rgba(179,163,105,.18); }
.rb-btn:active { background: rgba(133,116,55,.55); }
.rb-btn.rb-btn-p { color: #001c36; font-weight: 700; background: var(--rb-honey); border-color: var(--rb-paper) !important; }

.rb-seg { display: flex; border: 1px solid rgba(179,163,105,.4); margin-top: 8px; }
.rb-seg button { flex: 1; text-align: center; padding: 9px 4px; font-size: 12px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase;
  color: var(--rb-t3); border-left: 1px solid rgba(179,163,105,.25) !important; transition: background .12s, color .12s; }
.rb-seg button:first-child { border-left: 0 !important; }
.rb-seg button:hover, .rb-seg button:focus-visible { color: #fff; background: rgba(179,163,105,.14); }
.rb-seg button.on { color: #001c36; font-weight: 700; background: var(--rb-wax); box-shadow: inset 0 0 0 1px rgba(249,246,229,.4), inset 0 -2px 0 var(--rb-buzz); }

.rb-range { -webkit-appearance: none; appearance: none; width: 100%; height: 24px; margin: 6px 0 0; background: transparent; cursor: pointer; }
.rb-range::-webkit-slider-runnable-track { height: 2px; background: linear-gradient(90deg, var(--rb-buzz) var(--p, 50%), rgba(255,255,255,.2) var(--p, 50%)); }
.rb-range::-moz-range-track { height: 2px; background: rgba(255,255,255,.2); }
.rb-range::-moz-range-progress { height: 2px; background: var(--rb-buzz); }
.rb-range::-webkit-slider-thumb { -webkit-appearance: none; width: 16px; height: 18.5px; margin-top: -8.25px; border: 0; background: var(--rb-thumb) 0 0 / 100% 100% no-repeat; }
.rb-range::-moz-range-thumb { width: 16px; height: 18.5px; border: 0; border-radius: 0; background: var(--rb-thumb) 0 0 / 100% 100% no-repeat; }
.rb-range { --rb-thumb: ${u(`<svg ${X} viewBox='0 0 16 18.5'>${HONEY}<path d='M8 .8L15.2 4.95V13.55L8 17.7L.8 13.55V4.95Z' fill='url(#g)' stroke='#001a33' stroke-width='1.4'/><path d='M8 6.2L10.6 7.7V10.8L8 12.3L5.4 10.8V7.7Z' fill='#001a33' fill-opacity='.55'/></svg>`)}; }
.rb-text { width: 100%; height: 44px; margin-top: 8px; padding: 0 12px; font: inherit; font-size: 16px; color: #fff; background: #001a33; border: 1px solid var(--rb-gold); border-radius: 0; -webkit-user-select: text; user-select: text; }
.rb-check { display: flex; align-items: center; gap: 10px; margin-top: 10px; font-size: 12px; color: var(--rb-t2); cursor: pointer; }
.rb-check input { -webkit-appearance: none; appearance: none; flex: none; width: 18px; height: 20.8px; margin: 0; cursor: pointer; background: var(--rb-hexo); }
.rb-check input:checked { background: ${u(`<svg ${X} viewBox='0 0 18 20.8'>${HONEY}<path d='M9 .9L17.1 5.6V15.2L9 19.9L.9 15.2V5.6Z' fill='url(#g)' stroke='#F9F6E5' stroke-opacity='.6'/><path d='M5 10.6L7.9 13.4L13.2 7.6' fill='none' stroke='#001c36' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/></svg>`)} 0 0 / 100% 100% no-repeat; }

/* ------------------------------------------------------------------ states */
.rb-hud, .rb-title, .rb-pause, .rb-editor, .rb-sheet, .rb-map, .rb-modal, .rb-inv, .rb-root .rb-log { display: none; }
.rb-root[data-state="play"] .rb-hud { display: block; }
.rb-root[data-state="title"] .rb-title { display: block; }
.rb-root[data-state="pause"]:not([data-overlay]) .rb-pause { display: flex; }
.rb-root[data-state="editor"] .rb-editor { display: block; }
.rb-root[data-sheet]:not([data-overlay]) .rb-sheet { display: flex; }
.rb-root[data-overlay="map"] .rb-map { display: block; }
.rb-root[data-overlay="inv"] .rb-gar, .rb-root[data-overlay="log"] .rb-log { display: flex; }
.rb-root[data-modal] .rb-modal { display: grid; }

/* ------------------------------------------------------------------ HUD (static: no animation runs in play) */
.rb-hud { position: absolute; inset: 0; pointer-events: none; }
/* HUD size (Settings): --ui is 1 to 1.5. Lengths in vw / vh inside these boxes are divided by it. */
.rb-root { --ui: 1; --low: 112px; }   /* --low: the lowest a prompt stands */
:is(.rb-readout, .rb-compass, .rb-scanbar, .rb-panels, .rb-mini, .rb-prompt, .rb-ctl, .rb-hotbar, .rb-hint, .rb-banner, .rb-toasts, .rb-menuwrap, .rb-tele, .rb-pause-col, .rb-sheet, .rb-ed, .rb-inv-box, .rb-res-box, .rb-modal-box, .rb-map-head, .rb-map-legend, .rb-map-tip, .rb-map-card, .rb-mp, .rb-wp .l) { zoom: var(--ui); }
.rb-compact :is(.rb-ro-coords, .rb-ro-tele, .rb-cmp-strip span:not(.c)) { display: none; }
.rb-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.rb-readout { position: absolute; top: calc(var(--rb-pad) + var(--sat)); left: calc(var(--rb-pad) + var(--sal)); width: 260px; padding: 12px 14px 11px; }
.rb-ro-place { margin-top: 5px; font-size: 16px; font-weight: 700; letter-spacing: .02em; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rb-ro-place em:empty { display: none; }
.rb-ro-place em { font-style: normal; font-weight: 500; margin-right: 8px; color: var(--rb-t2); }
.rb-ro-sub { font-size: 12px; color: var(--rb-t3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rb-ro-grid { display: flex; align-items: flex-end; gap: 18px; margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--rb-rule); }
.rb-ro-grid > div { display: flex; flex-direction: column; }
.rb-ro-clock { font-size: 24px; font-weight: 600; line-height: 1; letter-spacing: .02em; }
.rb-ro-mode { font-size: 13px; font-weight: 700; letter-spacing: .18em; line-height: 1.3; }
.rb-ro-mode::before { content: ''; display: inline-block; width: 9px; height: 10.4px; margin-right: 7px; vertical-align: -1px; clip-path: var(--rb-hexclip); background: var(--rb-honey); }
.rb-ro-coords { margin-top: 8px; font-size: 12px; color: var(--rb-t2); letter-spacing: .02em; }
.rb-ro-tele { font-size: 12px; white-space: nowrap; letter-spacing: 0; color: var(--rb-t3); margin-top: 2px; }

/* compass: a tape on its own navy band so it reads over a bright sky */
.rb-compass { position: absolute; top: calc(var(--rb-pad) + var(--sat)); left: 50%; width: 360px; margin-left: -180px; height: 50px; }
.rb-compass::before { content: ''; position: absolute; left: -10px; right: -10px; top: -4px; height: 36px; background: linear-gradient(180deg, rgba(0,26,50,.86), rgba(0,26,50,.7)); border-bottom: 1px solid rgba(179,163,105,.38);
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 18%, #000 82%, transparent); mask-image: linear-gradient(90deg, transparent, #000 18%, #000 82%, transparent); }
.rb-cmp-win { position: absolute; left: 0; right: 0; top: 0; height: 30px; overflow: hidden;
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 16%, #000 84%, transparent); mask-image: linear-gradient(90deg, transparent, #000 16%, #000 84%, transparent); }
.rb-cmp-strip { position: absolute; left: 0; top: 0; height: 30px; will-change: transform;
  background: repeating-linear-gradient(90deg, rgba(255,255,255,.55) 0 1px, transparent 1px var(--tick)) 0 100% / 100% 5px no-repeat; }
.rb-cmp-strip span { position: absolute; top: 2px; width: 40px; margin-left: -20px; text-align: center; font-size: 12px; color: var(--rb-t2); letter-spacing: .08em; text-shadow: 0 1px 2px rgba(0,16,32,.8); }
.rb-cmp-strip span::after { content: ''; position: absolute; left: 50%; top: 16px; width: 1px; height: 12px; background: rgba(255,255,255,.7); }
.rb-cmp-strip span.c { font-size: 13px; font-weight: 700; color: #fff; }
.rb-cmp-strip span.c::after { background: var(--rb-gold); width: 2px; }
.rb-cmp-pip { position: absolute; left: 0; top: 18px; width: 9px; height: 10.4px; margin-left: -4.5px; transform: translateX(-99px); clip-path: var(--rb-hexclip); background: var(--c, var(--rb-buzz)); will-change: transform; }
.rb-cmp-hdg { position: absolute; left: 50%; top: 33px; transform: translateX(-50%); padding: 1px 8px; font-size: 12px; font-weight: 600; letter-spacing: .08em;
  background: rgba(0,32,60,.9); border: 1px solid var(--rb-gold); }
.rb-cmp-hdg::before { content: ''; position: absolute; left: 50%; top: -6px; width: 9px; height: 10.4px; margin-left: -4.5px; clip-path: var(--rb-hexclip); background: var(--rb-buzz); }

.rb-panels { position: absolute; top: calc(var(--rb-pad) + var(--sat)); right: calc(var(--rb-pad) + var(--sar)); display: flex; flex-direction: column; align-items: flex-end; gap: 12px; max-width: 300px; }
.rb-hp { min-width: 150px; padding: 11px 12px 9px; font-size: 12px; }
.rb-hp .rb-k { font-size: 12px; letter-spacing: .1em; color: var(--rb-t2); }

/* the minimap is one pointy-top cell (CSS clip of the same canvas; no extra draw cost) */
.rb-mini { position: absolute; left: calc(var(--rb-pad) + var(--sal)); bottom: calc(var(--rb-pad) + var(--sab)); width: 168px; height: 212px; padding: 0; pointer-events: auto; cursor: pointer;
  background: none; border: 0; }
.rb-mini::before { display: none; }
.rb-mini canvas { position: absolute; left: -4px; top: 0; display: block; width: 176px; height: 176px; background: #062440; clip-path: polygon(50% 0, 93.3% 25%, 93.3% 75%, 50% 100%, 6.7% 75%, 6.7% 25%); }
.rb-mini::after { content: ''; position: absolute; left: -6px; top: -2.5px; width: 180px; height: 181px; pointer-events: none;
  background: ${u(`<svg ${X} viewBox='0 0 180 181'><path d='M90 2.5L166.2 46.5V134.5L90 178.5L13.8 134.5V46.5Z' fill='none' stroke='#001a33' stroke-opacity='.55' stroke-width='5'/><path d='M90 2.5L166.2 46.5V134.5L90 178.5L13.8 134.5V46.5Z' fill='none' stroke='#B3A369' stroke-width='1.6'/><path d='M90 2.5L105 11.2M90 2.5L75 11.2' stroke='#EAAA00' stroke-width='3'/></svg>`)} 0 0 / 100% 100% no-repeat; }
.rb-mini-cap { position: absolute; left: 14px; right: 14px; top: 184px; display: flex; justify-content: space-between; align-items: center; height: 24px; padding: 0 9px;
  font-size: 12px; letter-spacing: .16em; color: var(--rb-t3); background: rgba(0,26,50,.84); border: 1px solid rgba(179,163,105,.28); }
.rb-mini-cap b { color: #fff; font-weight: 600; }

/* prompt: the key is a honey cell */
.rb-prompt { position: absolute; left: 50%; bottom: calc(max(17%, var(--low)) + var(--sab)); transform: translateX(-50%); display: none; align-items: center; gap: 12px; padding: 7px 18px 7px 9px; width: max-content; max-width: calc((100vw - 24px) / var(--ui)); text-align: center; font-size: 14px; font-weight: 600; letter-spacing: .04em; }
.rb-prompt::before { display: none; }
.rb-prompt.show { display: flex; }
/* a key being held: its cell fills from the bottom in 0.8 s */
.rb-prompt.hold .rb-key { color: #001c36; background: linear-gradient(0deg, var(--rb-buzz) 50%, var(--rb-medgold) 50%) 0 0 / 100% 200%; animation: rbhold .8s linear both; }
@keyframes rbhold { from { background-position: 0 0; } to { background-position: 0 100%; } }
.rb-fade { position: absolute; inset: 0; z-index: 35; background: #05080f; opacity: 0; pointer-events: none; }
.rb-key { display: inline-grid; place-items: center; width: 30px; height: 34.6px; font-size: 14px; font-weight: 800; color: #001c36; clip-path: var(--rb-hexclip); background: var(--rb-honey); }

/* transport hotbar: bevelled navy cells with a Tech Gold edge, bottom centre; the active cell lifts, gets a honey edge and a
   honey pip. Numbers are the 1-9, 0 keys (hidden on touch). The name label shows on hover and briefly after a change. */
.rb-hotbar { position: absolute; left: 50%; bottom: calc(10px + var(--sab)); transform: translateX(-50%); width: max-content; max-width: calc(100vw / var(--ui) - 392px - var(--sal) - var(--sar));   /* 392: clear of the minimap; ten slots fit from 1024 px up */
  --slot: clamp(44px, (100vw / var(--ui) - 605px) / 10, 52px);
  display: flex; flex-direction: column; align-items: center; }
.rb-hb-row { position: relative; display: flex; align-items: flex-end; gap: clamp(3px, (100vw / var(--ui) - 960px) / 20, 5px); max-width: 100%; padding: 7px 4px 9px; overflow-x: auto; scrollbar-width: none; pointer-events: auto; }
.rb-hb-row::-webkit-scrollbar { display: none; }
.rb-slot { position: relative; flex: none; display: grid; place-items: center; width: 52px; height: 52px; transition: transform .12s;
  background: ${SLOT('rgba(0,26,51,.84)', 'rgba(179,163,105,.62)', 1.6)} 0 0 / 100% 100% no-repeat; }
.rb-slot svg { width: 38px; height: 38px; filter: drop-shadow(0 1px 1px rgba(0,10,20,.7)); }
.rb-slot i { position: absolute; left: 9px; top: 6px; font-size: 12px; font-weight: 700; font-style: normal; line-height: 1; color: var(--rb-t3); }
.rb-hb-row .rb-slot { width: var(--slot); height: var(--slot); }
.rb-hb-row .rb-slot svg { width: 73%; height: 73%; }
.rb-slot:hover, .rb-slot:focus-visible { background-image: ${SLOT('rgba(0,48,87,.9)', '#B3A369', 2)}; }
.rb-slot:active { background-image: ${SLOT('rgba(133,116,55,.6)', '#B3A369', 2)}; }
.rb-slot[aria-pressed="true"] { transform: translateY(-4px); background-image: ${SLOT('rgba(0,58,104,.94)', '#EAAA00', 3)}; }
.rb-slot[aria-pressed="true"] i { color: var(--rb-buzz); }
.rb-slot[aria-pressed="true"]::after { content: ''; position: absolute; left: 50%; bottom: -10px; width: 9px; height: 10.4px; margin-left: -4.5px; clip-path: var(--rb-hexclip); background: var(--rb-honey); }
.rb-hb-gar { flex: none; align-self: center; display: flex; flex-direction: column; align-items: center; margin-left: 4px; padding: 4px 8px; line-height: 1.2;
  position: sticky; right: 0; z-index: 1;   /* stays in view when the hotbar row scrolls */
  background: rgba(0,26,50,.96); border: 1px solid var(--rb-rule) !important; transition: background .12s; }
.rb-hb-gar:hover, .rb-hb-gar:focus-visible { background: rgba(0,48,87,.94); border-color: var(--rb-gold) !important; }
.rb-hb-gar:active { background: rgba(133,116,55,.6); }
.rb-touchui .rb-gar-key { display: none; }
.rb-touchui .rb-hb-gar::after { content: ''; position: absolute; inset: -3px 0 -19px; }   /* 44 px to a finger */
.rb-slot.empty { background-image: ${SLOT('rgba(0,26,51,.42)', 'rgba(179,163,105,.3)', 1.2)}; }
.rb-hb-gar .rb-k { font-size: 12px; letter-spacing: .06em; }
.rb-hb-gar b { font-size: 13px; }
.rb-hb-name { padding: 2px 10px; font-size: 12px; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; white-space: nowrap;
  background: rgba(0,26,50,.84); border-bottom: 1px solid var(--rb-gold); opacity: 0; transition: opacity .25s; }
.rb-hb-name.on { opacity: 1; }
.rb-touchui .rb-slot i { display: none; }
/* touch tablets: between the minimap (bottom left) and the button comb (bottom right) */
.rb-touchui .rb-hotbar { left: calc(196px + var(--sal)); right: calc(270px + var(--sar)); width: auto; max-width: none; transform: none; }

/* the keys of this moment, under the hotbar: no box, only the caps have a ground of their own. What does not fit beside the
   minimap (190) and the map credit (218, not zoomed) wraps out of sight, so the rows have the most needed first. */
.rb-ctl { position: absolute; left: 50%; bottom: calc(5px + var(--sab)); transform: translateX(-50%); display: none; flex-wrap: wrap; justify-content: center; gap: 4px clamp(8px, (100vw / var(--ui) - 800px) / 20, 14px); height: 18px; overflow: hidden; padding: 0 4px;
  width: max-content; max-width: calc(100vw / var(--ui) - 2 * max(190px, 218px / var(--ui)) - var(--sal) - var(--sar)); font-size: 12px; line-height: 18px; white-space: nowrap; color: rgba(255,255,255,.86);
  text-shadow: 0 0 2px #001a33, 0 0 2px #001a33, 0 0 4px #001a33, 0 1px 5px #001a33; }
.rb-ctl .new { color: #fff; }
.rb-ctl b { display: inline-block; margin-right: 5px; padding: 0 4px; line-height: 15px; font-weight: 600; text-shadow: none; background: rgba(0,26,51,.66); border: 1px solid rgba(179,163,105,.45); transition: color 1.2s, border-color 1.2s; }
.rb-ctl .new b { border-color: var(--rb-buzz); color: var(--rb-buzz); }
@media (min-width: 600px) {   /* narrower, there is no room for it */
.rb-ctl-on:not(.rb-touchui) .rb-ctl { display: flex; }
.rb-ctl-on:not(.rb-touchui) { --low: 128px; }   /* the hotbar and what stands over it move up by a line */
.rb-ctl-on:not(.rb-touchui) .rb-hotbar { bottom: calc(25px + var(--sab)); }
.rb-ctl-on:not(.rb-touchui) .rb-fg { bottom: calc(102px + var(--sab)); }   /* field_goal.js */
}
.rb-touchui .rb-keyonly { display: none; }
.rb-guide { width: 260px; max-width: 100%; }
.rb-guide .a { margin-top: 7px; font-size: 14px; font-weight: 600; line-height: 1.5; }
.rb-guide .w { margin-top: 3px; line-height: 1.6; color: var(--rb-t2); }
.rb-guide .s { margin-top: 7px; padding-top: 6px; border-top: 1px solid var(--rb-rule); color: var(--rb-t2); }
.rb-guide .rb-cap { margin: 0 4px 0 0; }
.rb-guide .rb-hexi { transition: background .2s; }
.rb-guide.ok { border-color: var(--rb-buzz); }
.rb-guide.ok .rb-hexi { background: var(--rb-honey); transform: scale(1.6); }
.rb-hint { position: absolute; left: 50%; top: 56%; transform: translateX(-50%); display: none; padding: 7px 14px; font-size: 12px; letter-spacing: .24em; color: var(--rb-t2);
  border: 1px solid var(--rb-rule); background: rgba(0,30,56,.62); }
.rb-root.rb-unlocked .rb-hint { display: block; }

.rb-scanbar { position: absolute; top: calc(var(--rb-pad) + 58px + var(--sat)); left: 50%; transform: translateX(-50%); display: none; padding: 4px 12px; font-size: 12px; letter-spacing: .2em; color: var(--rb-t2);
  border: 1px solid var(--rb-buzz); background: rgba(0,30,56,.7); white-space: nowrap; }
.rb-scanbar::before { content: ''; display: inline-block; width: 8px; height: 9.2px; margin-right: 8px; vertical-align: -1px; clip-path: var(--rb-hexclip); background: var(--rb-buzz); }
.rb-root.rb-scanning .rb-scanbar { display: block; }
.rb-sweep { position: absolute; left: 0; right: 0; top: 0; height: 2px; background: linear-gradient(90deg, transparent, var(--rb-buzz) 30%, var(--rb-buzz) 70%, transparent); opacity: 0; pointer-events: none; }

/* ------------------------------------------------------------------ world overlays: Tech Scan and waypoints */
.rb-ar { position: absolute; inset: 0; overflow: hidden; pointer-events: none; isolation: isolate; }
.rb-st { position: absolute; left: 0; top: 0; display: none; }
.rb-st.on { display: block; }
.rb-st > i { position: absolute; left: 0; top: 0; width: 13px; height: 13px; border: 0 solid var(--rb-gold); will-change: transform; filter: drop-shadow(0 0 2px rgba(0,0,0,.6)); }
.rb-st > i.tl { border-width: 2px 0 0 2px; } .rb-st > i.tr { border-width: 2px 2px 0 0; }
.rb-st > i.bl { border-width: 0 0 2px 2px; } .rb-st > i.br { border-width: 0 2px 2px 0; }
.rb-st.lm > i { border-color: var(--rb-buzz); }
.rb-st > i, .rb-st .ln { z-index: 1; }
.rb-st .card { z-index: 9; position: absolute; left: 0; top: 0; width: max-content; min-width: 150px; max-width: calc(250px * var(--ui)); padding: 10px 10px 7px; will-change: transform; }
.rb-st .ln { position: absolute; left: 0; top: 0; width: 100px; height: 1.5px; margin-top: -0.75px; background: var(--rb-gold); transform-origin: 0 50%; will-change: transform; }
.rb-st.lm .ln { background: var(--rb-buzz); }
.rb-st.here > i, .rb-st.here .ln { display: none; }
.rb-st.nocard .card, .rb-st.nocard .ln { visibility: hidden; }   /* stays measurable */
.rb-st .nm { font-size: calc(12.5px * var(--ui)); font-weight: 700; line-height: 1.25; }
.rb-st .nm em { font-style: normal; color: var(--rb-t2); margin-right: 6px; }
.rb-st .mt { font-size: calc(12px * var(--ui)); letter-spacing: .04em; color: var(--rb-t3); margin-top: 2px; text-transform: uppercase; }
.rb-st .fx { margin-top: 5px; padding-top: 5px; border-top: 1px solid var(--rb-rule); font-size: calc(12px * var(--ui)); color: var(--rb-t2); }
.rb-st .fx div { position: relative; padding-left: 13px; }
.rb-st .fx div::before { content: ''; position: absolute; left: 0; top: 4px; width: 7px; height: 8px; background: var(--rb-buzz); clip-path: var(--rb-hexclip); }
.rb-st .fx:empty { display: none; }

.rb-wp { position: absolute; left: 0; top: 0; display: none; will-change: transform; }
.rb-wp.on { display: block; }
.rb-wp .d { position: absolute; left: -8px; top: -9.2px; width: 16px; height: 18.4px; clip-path: var(--rb-hexclip); background: var(--c, var(--rb-buzz)); }
.rb-wp .d::after { content: ''; position: absolute; inset: 3.4px 3px; clip-path: var(--rb-hexclip); background: #001a33; }
.rb-wp.edge .d::after { display: none; }
.rb-wp .l { position: absolute; left: 13px; top: -10px; padding: 2px 7px; white-space: nowrap; font-size: 12px; font-weight: 600; letter-spacing: .06em; line-height: 16px;
  background: var(--rb-plate); border-left: 2px solid var(--c, var(--rb-buzz)); }
.rb-wp .l span { font-weight: 400; color: var(--rb-t2); margin-left: 6px; }
.rb-wp.right .l { left: auto; right: 13px; text-align: right; border-left: 0; border-right: 2px solid var(--c, var(--rb-buzz)); }
.rb-wp .l b { display: inline-block; max-width: 200px; overflow: hidden; text-overflow: ellipsis; vertical-align: top; }
.rb-wp.mute .l { visibility: hidden; }   /* not display: its width is still measured */

/* ------------------------------------------------------------------ banner: a gold label plate over a navy title plate */
.rb-banner { position: absolute; left: 50%; top: calc(var(--rb-pad) + 100px + var(--sat)); transform: translateX(-50%); width: min(720px, calc(100vw / var(--ui) - 2 * (260px + 3 * var(--rb-pad) + var(--sal)))); text-align: center; pointer-events: none; opacity: 0; }
.rb-bn-k { display: inline-block; padding: 2px 10px 2px 13px; font-size: 12px; font-weight: 700; letter-spacing: .34em; line-height: 14px; text-transform: uppercase; color: #001c36; background: var(--rb-buzz); }
.rb-bn-k:empty { display: none; }
.rb-bn-row { display: flex; align-items: center; justify-content: center; gap: 10px; margin: 0; }
.rb-bn-row i { position: relative; flex: 1; max-width: 140px; min-width: 10px; height: 1px; background: linear-gradient(90deg, rgba(179,163,105,0), var(--rb-gold)); }
.rb-bn-row i:last-child { background: linear-gradient(90deg, var(--rb-gold), rgba(179,163,105,0)); }
.rb-bn-row i::after { content: ''; position: absolute; right: -4px; top: -5.2px; width: 9px; height: 10.4px; clip-path: var(--rb-hexclip); background: var(--rb-buzz); }
.rb-bn-row i:last-child::after { right: auto; left: -4px; }
.rb-bn-t { min-width: 0; padding: 6px 22px 7px; font-size: 30px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; line-height: 1.1;
  background: var(--rb-plate); clip-path: polygon(4% 0, 96% 0, 100% 100%, 0 100%); }
.rb-banner[data-len="m"] .rb-bn-t { font-size: 24px; }
.rb-banner[data-len="l"] .rb-bn-t { font-size: 18px; letter-spacing: .08em; }
.rb-bn-s { display: inline-block; padding: 3px 22px 5px; font-size: 12px; color: var(--rb-t2); letter-spacing: .06em; background: var(--rb-plate); clip-path: polygon(0 0, 100% 0, 95% 100%, 5% 100%); }
.rb-bn-s:empty { display: none; }

.rb-toasts { position: absolute; left: calc(12px + var(--sal)); right: calc(12px + var(--sar)); bottom: calc(max(17%, var(--low)) + 64px + var(--sab)); display: flex; flex-direction: column; align-items: center; gap: 6px; pointer-events: none; }
.rb-toast { padding: 7px 14px 7px 30px; font-size: 12.5px; max-width: min(520px, 100%); }
.rb-toast::before { left: 11px; top: 50%; width: 10px; height: 11.5px; margin-top: -5.75px; clip-path: var(--rb-hexclip); background: var(--rb-honey); }

/* ------------------------------------------------------------------ mission panels (layout by UI, content by each gameplay module) */
.rb-ms { display: grid; grid-template-columns: 1fr auto; grid-template-areas: "k t" "s s" "z a" "m m"; align-items: center; column-gap: 12px; width: 300px; max-width: 100%; }
.rb-ms-k { grid-area: k; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rb-ms-time { grid-area: t; justify-self: end; font-size: 22px; font-weight: 700; line-height: 1; letter-spacing: .02em; }
.rb-ms-score { grid-area: s; display: flex; align-items: center; gap: 9px; margin: 8px 0 6px; font-size: 14px; font-weight: 700; letter-spacing: .08em; white-space: nowrap; }
.rb-ms-score i { display: inline-block; width: 10px; height: 11.5px; clip-path: var(--rb-hexclip); background: var(--c, var(--rb-buzz)); }
.rb-ms-score .vs { color: var(--rb-t3); font-weight: 400; }
.rb-ms .rb-zc { grid-area: z; }
.rb-ms-ammo { grid-area: a; justify-self: end; align-self: end; display: flex; align-items: center; gap: 6px; margin-bottom: 4px; font-size: 12px; font-weight: 600; }
.rb-ms-ammo i { display: inline-block; width: 8px; height: 9.2px; margin-right: -4px; clip-path: var(--rb-hexclip); background: rgba(255,255,255,.2); }
.rb-ms-ammo i.on { background: var(--rb-buzz); }
.rb-ms-ammo span { margin-left: 6px; }
.rb-ms-st { grid-area: m; margin-top: 6px; font-size: 12px; font-weight: 600; }
/* .rb-zc: one cell per zone. <i class="n|w|o [me]"><span>GLN</span></i>: Nav / Willage / open, me = you stand in it */
.rb-zc { display: flex; align-items: flex-start; height: 70px; padding-right: 17px; }
.rb-zc i { position: relative; flex: none; display: grid; place-items: center; width: 34px; height: 39.3px; margin-right: -16px; clip-path: var(--rb-hexclip); background: var(--rb-gold); }
.rb-zc i:nth-child(even) { margin-top: 30.5px; }
.rb-zc i::after { content: ''; position: absolute; inset: 1.8px 1.6px; clip-path: var(--rb-hexclip); background: #012240; }
.rb-zc i span { position: relative; z-index: 1; font-size: 12px; font-weight: 700; font-style: normal; letter-spacing: .02em; }
.rb-zc i.n { background: #4C9BE8; }
.rb-zc i.n::after { background: #2F6FB0; }
.rb-zc i.w { background: var(--rb-buzz); }
.rb-zc i.w::after { background: var(--rb-honey); }
.rb-zc i.w span { color: #001c36; }
.rb-zc i.me { background: #fff; filter: drop-shadow(0 0 6px rgba(255,255,255,.7)); }

/* ------------------------------------------------------------------ title */
.rb-title { position: absolute; inset: 0; pointer-events: none; }
.rb-scrim { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(0,22,44,.8) 0%, rgba(0,22,44,.44) 34%, rgba(0,22,44,0) 62%),
  linear-gradient(0deg, rgba(0,18,36,.5), rgba(0,18,36,0) 30%); }
/* a comb hangs from the top-right corner (one static SVG built once by ui.js) */
.rb-hexfield { position: absolute; right: 0; top: 0; width: 640px; height: 460px; background: var(--rb-comb) 0 0 / 100% 100% no-repeat;
  -webkit-mask-image: radial-gradient(ellipse 100% 100% at 100% 0, #000 22%, transparent 74%); mask-image: radial-gradient(ellipse 100% 100% at 100% 0, #000 22%, transparent 74%); }
.rb-t-main { position: absolute; left: calc(7vw + var(--sal)); top: calc(13vh + var(--sat)); width: min(560px, 86vw); }
.rb-wordmark { position: relative; margin: 8px 0 2px; font-size: clamp(50px, 7.8vw, 108px); font-weight: 800; line-height: .92; letter-spacing: .02em; text-shadow: 0 4px 30px rgba(0,20,40,.55); white-space: nowrap; }
.rb-wordmark b { display: block; color: var(--rb-buzz); }
.rb-t-sub { font-size: clamp(13px, 1.3vw, 16px); color: var(--rb-buzz); letter-spacing: .06em; margin-bottom: 28px; }
.rb-t-sub::before { content: ''; display: inline-block; width: 34px; height: 1px; margin-right: 12px; vertical-align: middle; background: var(--rb-gold); }
.rb-title .rb-menu { width: 300px; position: relative; z-index: 1; }
/* the lazy swarm orbits the menu (CSS only; it stops when the title is hidden). It flies under the menu glass. */
.rb-menuwrap { position: relative; width: 300px; }
.rb-orbit { position: absolute; left: 50%; top: 50%; width: 0; height: 0; pointer-events: none; z-index: 0; }
.rb-orbit .o, .rb-orbit .o i { position: absolute; left: 0; top: 0; }
.rb-orbit .o { animation: rbox calc(var(--T) / 2) cubic-bezier(.37,0,.63,1) var(--dx) infinite alternate; }
.rb-orbit .o > i { animation: rboy calc(var(--T) / 2) cubic-bezier(.37,0,.63,1) var(--dy) infinite alternate; }
.rb-orbit .o > i > i { animation: rbos var(--T) linear var(--dh) infinite; }
.rb-orbit .o > i > i > i { animation: rbob var(--tb) ease-in-out var(--db) infinite alternate; }
.rb-orbit .rb-bee, .rb-perch .rb-bee { filter: drop-shadow(0 3px 2px rgba(0,14,30,.5)); }
@keyframes rbox { from { transform: translateX(var(--rx)); } to { transform: translateX(calc(var(--rx) * -1)); } }
@keyframes rboy { from { transform: translateY(var(--ry)); } to { transform: translateY(calc(var(--ry) * -1)); } }
@keyframes rbos { to { transform: rotate(360deg); } }
@keyframes rbob { from { transform: translateY(-7px); } to { transform: translateY(7px); } }
.rb-tele { position: absolute; right: calc(18px + var(--sar)); bottom: calc(40px + var(--sab)); width: 300px; padding: 13px 14px 12px; pointer-events: none; }
.rb-tele-n { margin-top: 6px; font-size: 17px; font-weight: 700; line-height: 1.2; }
.rb-tele-c { font-size: 12px; color: var(--rb-t2); margin-top: 3px; }
.rb-tele-f { font-size: 12px; color: var(--rb-t2); margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--rb-rule); min-height: 15px; }
.rb-tele-f:empty { display: none; }
.rb-tele-row { display: flex; justify-content: space-between; margin-top: 8px; font-size: 12px; letter-spacing: .14em; color: var(--rb-t3); }
/* dwell bar: a row of tiny cells (static mask on the bar, the fill scales inside) */
.rb-tele-bar { position: relative; height: 6.9px; margin-top: 9px; background: rgba(255,255,255,.16); overflow: hidden;
  -webkit-mask: ${u(`<svg ${X} width='8' height='6.9'><path d='M3 0L6 1.725V5.175L3 6.9L0 5.175V1.725Z'/></svg>`)} 0 0 / 8px 6.9px repeat-x;
  mask: ${u(`<svg ${X} width='8' height='6.9'><path d='M3 0L6 1.725V5.175L3 6.9L0 5.175V1.725Z'/></svg>`)} 0 0 / 8px 6.9px repeat-x; }
.rb-tele-bar i { display: block; height: 100%; width: 100%; background: linear-gradient(90deg, var(--rb-darkgold), var(--rb-buzz)); transform-origin: 0 50%; transform: scaleX(0); will-change: transform; }

/* the wipe into play: the swarm drags a sheet of comb across the screen; the state flips while it covers everything */
.rb-wipe { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 40; }
.rb-wipe-c { position: absolute; top: -12vh; bottom: -12vh; left: 0; width: 230vw; animation: rbwp .9s cubic-bezier(.65,0,.35,1) both;
  background: var(--rb-hex) 0 0 / 31.177px 54px, radial-gradient(ellipse 30% 60% at 50% 50%, #0a3c69, rgba(0,48,87,0)), linear-gradient(90deg, #001a33, #003057 50%, #001a33); }
.rb-wipe-c::before, .rb-wipe-c::after { content: ''; position: absolute; top: 0; bottom: 0; width: 68px; background: var(--rb-wipe-edge) 0 0 / 68px 78px repeat-y; }
.rb-wipe-c::before { left: -30px; transform: scaleX(-1); } .rb-wipe-c::after { right: -38px; }
.rb-wipe-c > i { position: absolute; z-index: 1; transform: skewX(14deg); }
.rb-wipe-c > i > i { position: absolute; animation: rbob var(--tb) ease-in-out var(--db) infinite alternate; }
.rb-wipe-c > i.l > i::after { content: ''; position: absolute; right: 6px; top: -1.5px; width: var(--sl, 110px); height: 3px; background: linear-gradient(90deg, rgba(255,226,125,0), rgba(255,226,125,.5)); }
@keyframes rbwp { from { transform: translateX(-236vw) skewX(-14deg); } to { transform: translateX(106vw) skewX(-14deg); } }

/* Buzz transform flourish: 12 bees burst from the centre with a fading cell */
.rb-swarmburst { position: absolute; left: 50%; top: 50%; width: 0; height: 0; pointer-events: none; z-index: 30; }
.rb-swarmburst > b { position: absolute; left: -60px; top: -69.3px; width: 120px; height: 138.6px; animation: rbring .7s ease-out both;
  background: ${u(`<svg ${X} viewBox='0 0 86.6 100'><path d='M43.3 2L84.6 26V74L43.3 98L2 74V26Z' fill='none' stroke='#EAAA00' stroke-width='3'/></svg>`)} 0 0 / 100% 100% no-repeat; }
.rb-swarmburst > i { position: absolute; left: 0; top: 0; }
.rb-swarmburst > i > i { position: absolute; left: 0; top: 0; animation: rbfly .7s cubic-bezier(.2,.6,.3,1) both; }
@keyframes rbring { from { transform: scale(.4); opacity: .6; } to { transform: scale(1.4); opacity: 0; } }
@keyframes rbfly { from { transform: translateX(40px); opacity: 1; } 70% { opacity: 1; } to { transform: translateX(var(--r)); opacity: 0; } }

/* ------------------------------------------------------------------ pause: the swarm rests on the menu */
.rb-pause { position: absolute; inset: 0; align-items: center; pointer-events: auto; background: linear-gradient(90deg, rgba(0,22,44,.84), rgba(0,22,44,.5) 55%, rgba(0,22,44,.3)); }
.rb-pause-col { margin-left: calc(8vw / var(--ui) + var(--sal)); width: 330px; max-height: 100%; overflow-y: auto; }
.rb-pause-where { margin: 6px 0 18px; font-size: 12px; color: var(--rb-t2); }
.rb-pause-where div + div { color: var(--rb-t3); font-size: 12px; margin-top: 2px; }
.rb-pause .rb-menu { width: 100%; }
.rb-perch { position: absolute; top: -1px; z-index: 3; }
.rb-perch .rb-bee::before { animation: rbtw var(--tt, 5s) linear var(--dt, 0s) infinite; }
@keyframes rbtw { 0%, 90%, 100% { transform: scaleY(.36); opacity: .8; } 93% { transform: scaleY(1); } 96% { transform: scaleY(.25); } }

/* ------------------------------------------------------------------ sheets: settings, controls, credits */
.rb-sheet { position: absolute; right: calc(7vw / var(--ui) + var(--sar)); top: 50%; transform: translateY(-50%); width: min(500px, 46vw / var(--ui)); max-height: calc(86vh / var(--ui)); flex-direction: column; pointer-events: auto; }
.rb-sheet-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding: 18px 20px 14px; border-bottom: 1px solid var(--rb-rule);
  background-image: linear-gradient(90deg, rgba(1,30,58,.62), rgba(1,30,58,.95) 62%), var(--rb-hex); background-size: auto, var(--rb-hex-size); }
.rb-sheet-body { overflow-y: auto; padding: 6px 20px 18px; overscroll-behavior: contain; }
.rb-sheet section { padding: 14px 0; border-bottom: 1px solid rgba(179,163,105,.14); }
.rb-sheet section:last-child { border-bottom: 0; }
.rb-sheet .rb-k b { float: right; color: #fff; font-weight: 600; letter-spacing: .08em; }
.rb-gfx { margin-top: 14px; }
.rb-gfx .rb-k { letter-spacing: .1em; color: var(--rb-t2); }
.rb-gfx .rb-note { margin-top: 5px; }
.rb-gfx-h { margin: 0 0 6px; }
.rb-note { font-size: 12px; color: var(--rb-t3); margin-top: 7px; }
.rb-keys { width: 100%; border-collapse: collapse; font-size: 12px; }
.rb-keys td { padding: 6px 0; border-bottom: 1px solid rgba(179,163,105,.12); vertical-align: top; }
.rb-keys td:first-child { color: var(--rb-t2); padding-right: 12px; }
.rb-keys td:last-child { text-align: right; white-space: nowrap; }
.rb-cap { display: inline-block; min-width: 22px; margin-left: 4px; padding: 1px 6px; font-size: 12px; font-weight: 600; text-align: center; border: 1px solid rgba(179,163,105,.55); border-bottom-width: 2px; }
.rb-credits p { margin: 0 0 12px; font-size: 12px; color: var(--rb-t2); line-height: 1.55; }
.rb-credits p b { color: #fff; }
.rb-credits a { color: #fff; }

/* ------------------------------------------------------------------ editor */
.rb-editor { position: absolute; inset: 0; pointer-events: auto; cursor: grab; }
.rb-editor:active { cursor: grabbing; }
.rb-ed { position: absolute; right: calc(5vw / var(--ui) + var(--sar)); top: 50%; transform: translateY(-50%); width: min(420px, 44vw / var(--ui)); max-height: calc(86vh / var(--ui)); display: flex; flex-direction: column; cursor: default; }
.rb-ed-head { padding: 18px 20px 12px; border-bottom: 1px solid var(--rb-rule);
  background-image: linear-gradient(90deg, rgba(1,30,58,.62), rgba(1,30,58,.95) 62%), var(--rb-hex); background-size: auto, var(--rb-hex-size); }
.rb-ed-body { overflow-y: auto; padding: 4px 20px 12px; overscroll-behavior: contain; }
.rb-ed-row { padding: 12px 0 10px; border-bottom: 1px solid rgba(179,163,105,.14); }
.rb-ed-row > .rb-k { display: flex; justify-content: space-between; gap: 10px; }
.rb-ed-row > .rb-k b { color: var(--rb-t2); font-weight: 600; letter-spacing: .12em; }
.rb-ed-row:last-child { border-bottom: 0; }
.rb-ed-opts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
/* swatches are cells: a gold wall, the colour inside; the chosen one gets a honey wall */
.rb-sw { position: relative; width: 30px; height: 34.6px; clip-path: var(--rb-hexclip); background: rgba(255,255,255,.35) !important; }
.rb-sw::after { content: ''; position: absolute; inset: 2px 1.8px; clip-path: var(--rb-hexclip); background: var(--c); }
.rb-sw.on { background: var(--rb-buzz) !important; }
.rb-sw.on::after { inset: 3.5px 3px; }
.rb-chip { padding: 6px 11px; font-size: 12px; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: var(--rb-t2); border: 1px solid rgba(179,163,105,.4) !important; }
.rb-chip:hover { color: #fff; background: rgba(179,163,105,.14); }
.rb-chip.on { color: #001c36; background: var(--rb-wax); border-color: var(--rb-buzz) !important; }
.rb-ed-act { display: flex; gap: 10px; justify-content: flex-end; padding: 12px 20px 16px; border-top: 1px solid var(--rb-rule); }
.rb-ed-hint { position: absolute; left: calc(6vw + var(--sal)); bottom: calc(22px + var(--sab)); pointer-events: none; }

/* ------------------------------------------------------------------ full map */
.rb-map { position: absolute; inset: 0; pointer-events: auto; background: #062440; touch-action: none; }
.rb-map-c { position: absolute; inset: 0; width: 100%; height: 100%; cursor: grab; touch-action: none; }
.rb-map-c:active { cursor: grabbing; }
.rb-map-c:focus-visible { outline: 2px solid var(--rb-buzz); outline-offset: -2px; }
.rb-map-head { position: absolute; left: calc(var(--rb-pad) + var(--sal)); right: calc(var(--rb-pad) + var(--sar)); top: calc(var(--rb-pad) + var(--sat)); display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 10px 9px 16px; }
.rb-map-cur { font-size: 12px; color: var(--rb-t2); margin-top: 2px; }
.rb-map-btns { display: flex; gap: 6px; }
.rb-map-btns button { min-width: 40px; height: 36px; padding: 0 12px; text-align: center; font-size: 12px; font-weight: 700; letter-spacing: .12em; border: 1px solid rgba(179,163,105,.45) !important; }
.rb-map-btns button:hover { background: rgba(179,163,105,.18); }
.rb-map-legend { position: absolute; left: calc(var(--rb-pad) + var(--sal)); bottom: calc(var(--rb-pad) + var(--sab)); padding: 12px 14px 10px; font-size: 12px; color: var(--rb-t2); pointer-events: none; }
.rb-map-legend div { display: flex; align-items: center; gap: 9px; margin-top: 4px; }
.rb-map-legend i { width: 12px; height: 9px; background: var(--c); }
.rb-map-legend i.h { width: 10px; height: 11.5px; clip-path: var(--rb-hexclip); }
.rb-map-legend i.l { height: 2px; }
.rb-map-legend i.d { width: 11px; height: 11px; clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%); }
.rb-map-legend i.t { width: 11px; height: 12px; clip-path: polygon(50% 0, 100% 100%, 50% 76%, 0 100%); }
.rb-map-legend i.o { width: 11px; height: 11px; border-radius: 50%; box-shadow: inset 0 0 0 3.5px var(--c); background: #001a33; }
.rb-x { position: absolute; right: 2px; top: 2px; width: 44px; height: 44px; text-align: center; font-size: 15px; color: var(--rb-t2); }
.rb-map-card { position: absolute; right: calc(var(--rb-pad) + var(--sar)); top: calc(92px + var(--sat)); width: 300px; padding: 14px 16px; background: #01203d; }
.rb-map-card > .rb-k, .rb-log-b > .rb-k { font-size: 12px; letter-spacing: .12em; color: var(--rb-t2); }
.rb-map-card h2 { margin: 4px 34px 0 0; font-size: 16px; font-weight: 700; line-height: 1.25; }
.rb-map-card p { margin: 6px 0 0; font-size: 12px; line-height: 1.45; color: var(--rb-t2); }
.rb-map-card p:empty { display: none; }
.rb-map-d { margin-top: 6px; font-size: 12px; font-variant-numeric: tabular-nums; }
.rb-map-go { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.rb-map-go .rb-btn { flex: 1 1 auto; min-height: 44px; padding: 4px 10px; font-size: 12px; letter-spacing: .06em; text-transform: none; }
.rb-map-go [hidden] { display: none; }
.rb-map-go .rb-btn:disabled { color: var(--rb-t2); cursor: default; }
.rb-log-b > .rb-k { margin-top: 14px; padding-bottom: 5px; border-bottom: 1px solid var(--rb-rule); }
.rb-log-row, .rb-log-row > summary { display: flex; align-items: center; gap: 10px; min-height: 44px; font-size: 14px; }
details.rb-log-row { display: block; }
.rb-log-row > summary { cursor: pointer; list-style: none; }
.rb-log-row > summary::-webkit-details-marker { display: none; }
.rb-log-row > summary span::after { content: ' ▾'; color: var(--rb-buzz); }
.rb-log-row[open] > summary span::after { content: ' ▴'; }
.rb-log-row i { flex: none; width: 14px; height: 16.2px; clip-path: var(--rb-hexclip); background: rgba(179,163,105,.45); }
.rb-log-row i.on { background: var(--rb-honey); }
.rb-log-row span { flex: 1; min-width: 0; }
.rb-log-row b { font-size: 13px; font-weight: 500; font-variant-numeric: tabular-nums; text-align: right; color: var(--rb-t2); }
.rb-log-row b.on { color: #fff; }
.rb-log-row .rb-btn { flex: none; min-width: 56px; min-height: 44px; padding: 0 10px; font-size: 12px; letter-spacing: .06em; border-color: transparent !important; background: none; color: var(--rb-buzz); }
.rb-log-row .rb-btn:hover { background: rgba(179,163,105,.18); }
.rb-log-row.sub { padding-left: 14px; font-size: 13px; }
.rb-touchui .rb-hb-log { display: none; }
.rb-root:not(.rb-touchui) .rb-hb-gar:not(.rb-hb-log) { right: 48px; }
.rb-map-tip { position: absolute; right: calc(var(--rb-pad) + var(--sar)); bottom: calc(28px + var(--sab)); padding: 3px 8px; background: var(--rb-plate); font-size: 12px; letter-spacing: .16em; color: var(--rb-t2); pointer-events: none; text-align: right; }

/* ------------------------------------------------------------------ inventory (E): a centred panel over a dim backdrop; every
   transport owned in three groups (locked ones dim, with a lock), then the 10-slot bar and an info line */
.rb-inv { position: absolute; inset: 0; z-index: 25; overflow-y: auto; pointer-events: auto; background: rgba(0,14,30,.55);
  padding: calc(12px + var(--sat)) calc(12px + var(--sar)) calc(12px + var(--sab)) calc(12px + var(--sal)); }
.rb-inv-box { width: min(620px, 100%); margin: auto; padding: 18px 20px 12px; }   /* margin auto: centred, and scrolls from the top when taller */
.rb-inv-head { display: flex; align-items: center; gap: 16px; margin-bottom: 10px; }
.rb-inv-head > div { flex: 1; }
.rb-inv-n { font-size: 15px; color: var(--rb-buzz); letter-spacing: .06em; }
.rb-inv-cells { display: flex; flex-wrap: wrap; gap: 5px; margin: 4px 0 10px; }
.rb-inv-bar { display: grid; grid-template-columns: repeat(10, max-content); gap: 5px; margin: 4px 0 6px; padding-top: 8px; }
.rb-inv-box > .rb-k:not(:first-child) { padding-top: 8px; border-top: 1px solid var(--rb-rule); }
.rb-inv .rb-slot { touch-action: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
.rb-inv [data-inv-item] i { color: var(--rb-buzz); }
.rb-slot.locked { cursor: default; }
.rb-slot.locked svg { opacity: .3; filter: grayscale(1); }
.rb-slot.locked::before { content: ''; position: absolute; right: 7px; top: 6px; width: 10px; height: 12px;
  background: ${u(`<svg ${X} viewBox='0 0 10 12'><path d='M3 5.5V3.6a2 2 0 0 1 4 0V5.5' fill='none' stroke='#B3A369' stroke-width='1.6'/><rect x='1' y='5.5' width='8' height='6' fill='#B3A369'/></svg>`)} 0 0 / 100% 100% no-repeat; }
.rb-slot.held { transform: translateY(-4px); background-image: ${SLOT('rgba(0,58,104,.94)', '#EAAA00', 3)}; }
.rb-slot.held svg { opacity: .55; }
.rb-inv-info { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 12px; min-height: 42px; padding-top: 6px; font-size: 12px; color: var(--rb-t2); }
.rb-inv-info b { font-size: 13px; color: #fff; letter-spacing: .04em; }
.rb-inv-info .w { color: var(--rb-buzz); }
.rb-inv-info .h { color: var(--rb-buzz); letter-spacing: .08em; }
.rb-inv-ghost { position: fixed; left: -26px; top: -26px; width: 52px; height: 52px; pointer-events: none; z-index: 50; filter: drop-shadow(0 3px 4px rgba(0,10,20,.7)); }
.rb-inv-ghost svg { width: 100%; height: 100%; }
@media (max-width: 600px) {
  .rb-inv { padding-left: calc(6px + var(--sal)); padding-right: calc(6px + var(--sar)); }
  .rb-inv-box { padding: 16px 12px 10px; }
  .rb-inv-bar { grid-template-columns: repeat(5, max-content); }
}
/* short landscape phones: group labels move left of their cells, and the bar loses its label, so it all fits */
@media (max-height: 520px) and (orientation: landscape) {
  .rb-inv-box { padding: 14px 16px 8px; }
  .rb-inv-head { margin-bottom: 4px; }
  .rb-inv-head .rb-h2 { font-size: 18px; }
  .rb-inv-grid { display: grid; grid-template-columns: max-content 1fr; align-items: center; column-gap: 14px; }
  .rb-inv-cells { margin: 3px 0; }
  .rb-inv-box > .rb-k:not(:first-child) { display: none; }
  .rb-inv-bar { margin-top: 6px; border-top: 1px solid var(--rb-rule); }
  .rb-inv-info { min-height: 34px; padding-top: 4px; }
}

/* ------------------------------------------------------------------ modal choice */
.rb-modal { position: absolute; inset: 0; place-items: center; pointer-events: auto; background: rgba(0,14,30,.55); }
.rb-modal-box { max-height: calc(100dvh / var(--ui) - 16px); overflow-y: auto; width: min(420px, 90vw / var(--ui)); padding: 20px 0 8px; }
.rb-modal-box > .rb-k, .rb-modal-box > .rb-h2 { padding: 0 22px; }
.rb-modal-box > .rb-h2 { margin: 4px 0 8px; }
.rb-modal-box .rb-menu { padding: 4px 0; background: none; border: 0; }
.rb-modal-box .rb-menu::before { display: none; }
.rb-root[data-modal] .rb-pause, .rb-root[data-sheet] .rb-tele { visibility: hidden; }

/* ------------------------------------------------------------------ results card: over the running world, no backdrop */
.rb-res { position: absolute; inset: 0; display: none; place-items: start center; padding-top: 22vh; z-index: 22; pointer-events: none; }
.rb-root[data-results] .rb-res { display: grid; }
.rb-root[data-results] .rb-banner, .rb-root[data-results] .rb-prompt, .rb-root[data-results] .rb-hint { visibility: hidden; }
.rb-res-box { width: min(420px, 92vw / var(--ui)); max-height: calc(100dvh / var(--ui) - 24px - var(--sat) - var(--sab)); overflow-y: auto; padding: 18px 20px; pointer-events: auto; }
.rb-res-box::before { display: none; }   /* the box scrolls on short screens and would clip its tab */
.rb-res-box > .rb-k { color: var(--rb-t2); }
.rb-res-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-top: 8px; }
.rb-res-t { margin: 0; font-size: 18px; font-weight: 700; line-height: 1.2; }
.rb-res-v { margin-top: 4px; font-size: 44px; font-weight: 800; line-height: 1.05; letter-spacing: -.01em; overflow-wrap: anywhere; }
.rb-res-v:empty, .rb-res-n:empty, .rb-res-l:empty { display: none; }
.rb-res-m { display: none; flex: none; flex-direction: column; align-items: center; gap: 5px; font-size: 12px; letter-spacing: .12em; text-transform: uppercase; }
.rb-res-m i { width: 40px; height: 46.2px; clip-path: var(--rb-hexclip); background: var(--c); }
.rb-res-box:not([data-medal="0"]) .rb-res-m { display: flex; }
.rb-res-box[data-medal="3"] { --c: #EAAA00; } .rb-res-box[data-medal="2"] { --c: #D6DBD4; } .rb-res-box[data-medal="1"] { --c: #A97400; }
.rb-res-n { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; margin-top: 10px; font-size: 13px; color: var(--rb-t2); }
.rb-res-n b { padding: 2px 9px; font-size: 12px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: #001c36; background: var(--rb-honey); }
.rb-res-l { margin: 12px 0 0; font-size: 14px; }
.rb-res-l div { display: flex; justify-content: space-between; gap: 16px; padding: 7px 0; border-top: 1px solid var(--rb-rule); }
.rb-res-l dt { color: var(--rb-t2); }
.rb-res-l dd { margin: 0; font-weight: 600; text-align: right; }
.rb-res-l .hi, .rb-res-l .hi dt { color: var(--rb-buzz); }
.rb-res-act { display: flex; gap: 10px; margin-top: 14px; }
.rb-res-act .rb-btn { flex: 1; min-height: 44px; }
/* the touch buttons sit above the whole UI: they wait while the card is up (the stick still walks) */
body:has(.rb-root[data-results]) .rb-touch .rb-tbtns { visibility: hidden; }

/* ------------------------------------------------------------------ touch controls (core input.js elements): a comb of buttons */
.rb-touch .rb-stick { width: 116px !important; height: 134px !important; margin: -67px 0 0 -58px !important; border: 0 !important; border-radius: 0 !important;
  background: ${u(`<svg ${X} viewBox='0 0 116 134'><path d='M58 2L114.3 34.5V99.5L58 132L1.7 99.5V34.5Z' fill='rgba(0,40,74,.38)' stroke='#B3A369' stroke-opacity='.85' stroke-width='2'/><path d='M58 20L98.7 43.5V90.5L58 114L17.3 90.5V43.5Z' fill='none' stroke='#B3A369' stroke-opacity='.3' stroke-width='1'/></svg>`)} 0 0 / 100% 100% no-repeat !important; }
.rb-touch .rb-stick > div { left: 34px !important; top: 39.3px !important; width: 48px !important; height: 55.4px !important; border-radius: 0 !important; clip-path: var(--rb-hexclip); background: var(--rb-honey) !important; }
.rb-touch .rb-tbtns { display: block !important; width: 0; height: 0; max-width: none !important; right: calc(14px + var(--sar)) !important; bottom: calc(14px + var(--sab)) !important; }
.rb-touch .rb-tbtn { position: absolute; width: 66px !important; height: 76px !important; border: 0 !important; border-radius: 0 !important; color: #fff !important; padding: 0 !important;
  font: 700 12px/1 'RB Mono', ui-monospace, Menlo, monospace !important; letter-spacing: .08em !important; text-align: center; text-shadow: 0 1px 2px rgba(0,0,0,.6);
  background: ${BTN('rgba(0,40,74,.8)', '#B3A369')} 0 0 / 100% 100% no-repeat !important; -webkit-user-select: none; user-select: none; }
.rb-touch .rb-tbtn:active, body:has(.rb-scanning) .rb-touch .rb-tbtn[data-action="scan"] { background-image: ${BTN('rgba(179,163,105,.85)', '#EAAA00')} !important; }
/* comb slots, anchored bottom-right, in BASE_BUTTONS order (jump, interact, scan, map, menu, then module actions).
   Children 3-5 (scan, map, menu) live at the top. Hidden buttons keep their slot. */
.rb-touch .rb-tbtn:nth-child(1) { right: 0; bottom: 0; }
.rb-touch .rb-tbtn:nth-child(2) { right: 72px; bottom: 0; }
.rb-touch .rb-tbtn:nth-child(6) { right: 36px; bottom: 62px; }
.rb-touch .rb-tbtn:nth-child(7) { right: 108px; bottom: 62px; }
.rb-touch .rb-tbtn:nth-child(8) { right: 144px; bottom: 0; }
.rb-touch .rb-tbtn:nth-child(9) { right: 0; bottom: 124px; }
.rb-touch .rb-tbtn:nth-child(10) { right: 72px; bottom: 124px; }
.rb-touch .rb-tbtn:nth-child(11) { right: 144px; bottom: 124px; }
.rb-touch .rb-tbtn:nth-child(12) { right: 180px; bottom: 62px; }
.rb-touch .rb-tbtn[data-action="interact"] { color: #001c36 !important; text-shadow: none; background-image: ${BTN('url(#g)', '#F9F6E5')} !important; }
.rb-touch .rb-tbtn[data-action="menu"], .rb-touch .rb-tbtn[data-action="map"], .rb-touch .rb-tbtn[data-action="scan"] {
  position: fixed; top: calc(10px + var(--sat)); bottom: auto; width: 46px !important; height: 53px !important; }
.rb-touch .rb-tbtn[data-action="menu"] { right: calc(10px + var(--sar)); }
.rb-touch .rb-tbtn[data-action="map"] { right: calc(60px + var(--sar)); }
.rb-touch .rb-tbtn[data-action="scan"] { right: calc(110px + var(--sar)); }

/* ------------------------------------------------------------------ touch HUD */
.rb-touchui .rb-key { display: none; }
.rb-touchui .rb-prompt { padding-left: 34px; }
.rb-touchui .rb-prompt::before { display: block; left: 13px; top: 50%; width: 12px; height: 13.9px; margin-top: -6.95px; clip-path: var(--rb-hexclip); background: var(--rb-honey); }
body:has(.rb-touchui) #credit { right: auto; left: calc(10px + var(--sal)); }
body:has(.rb-touchui[data-state="play"]) #credit { pointer-events: none; }
body:has(.rb-root:is([data-sheet], [data-overlay="log"])) #credit { display: none; }
.rb-touchui .rb-hint { display: none !important; }
.rb-touchui .rb-map-tip { bottom: calc(32px + var(--sab)); }   /* clears the bottom-left OSM credit */

/* ------------------------------------------------------------------ phones and small windows (text never under 12 px) */
@media (max-width: 760px), (max-height: 520px) {
  :root { --rb-pad: 10px; }
  .rb-k { font-size: 12px; letter-spacing: .14em; }
  .rb-compass { display: none; }
  .rb-readout { width: min(232px, 56vw); padding: 11px 11px 9px; }
  .rb-touchui .rb-readout { width: min(236px, calc(100vw - 172px - var(--sal) - var(--sar))); }
  .rb-ro-k, .rb-ro-tele, .rb-ro-grid .rb-k { display: none; }
  .rb-ro-place { margin-top: 0; font-size: 15px; }
  .rb-ro-sub { font-size: 12px; }
  .rb-ro-grid { margin-top: 6px; padding-top: 6px; gap: 14px; align-items: center; }
  .rb-ro-clock { font-size: 20px; }
  .rb-ro-mode { font-size: 12px; letter-spacing: .14em; }
  .rb-ro-coords { font-size: 12px; margin-top: 5px; letter-spacing: 0; }
  .rb-touchui .rb-mini { left: auto; bottom: auto; right: calc(10px + var(--sar)); top: calc(72px + var(--sat)); width: 112px; height: 118px; }
  .rb-touchui .rb-mini canvas { left: -2px; top: 0; width: 116px; height: 116px; }
  .rb-touchui .rb-mini::after { left: -4px; top: -2px; width: 120px; height: 120.6px; }
  .rb-mini { width: 132px; height: 176px; }
  .rb-mini canvas { width: 140px; height: 140px; }
  .rb-mini::after { width: 144px; height: 144.8px; }
  .rb-mini-cap { top: 148px; left: 6px; right: 6px; font-size: 12px; letter-spacing: .08em; }
  .rb-touchui .rb-mini-cap { display: none; }
  .rb-touchui .rb-panels { top: calc(270px + var(--sat)); left: calc(var(--rb-pad) + var(--sal)); right: auto; align-items: flex-start; max-width: calc(100vw - 138px - var(--sal)); }
  .rb-hp { font-size: 12px; }
  .rb-ms { width: auto; }
  .rb-ms-time { font-size: 19px; }
  .rb-ms-st, .rb-ms-ammo { font-size: 12px; }
  .rb-zc { height: 61px; padding-right: 15px; }
  .rb-zc i { width: 30px; height: 34.6px; margin-right: -14px; }
  .rb-zc i:nth-child(even) { margin-top: 26.5px; }
  .rb-zc i span { font-size: 12px; letter-spacing: -.06em; }
  .rb-touchui .rb-ms { grid-template-areas: "s s" "z t" "z a" "m m"; }
  .rb-touchui .rb-ms-k { display: none; }
  .rb-touchui .rb-ms-time { align-self: end; }
  .rb-touchui .rb-ms-score { margin-top: 0; }
  .rb-scanbar, .rb-hint, .rb-map-tip { font-size: 12px; letter-spacing: .12em; }
  .rb-touchui .rb-scanbar { display: none !important; }
  .rb-st .card { min-width: 120px; max-width: 190px; }
  .rb-st .nm { font-size: 13px; }
  .rb-st .mt, .rb-st .fx { font-size: 12px; letter-spacing: .04em; }
  .rb-st .fx div:nth-child(n+2) { display: none; }
  .rb-banner { top: 41%; width: 92vw; }
  .rb-bn-k { font-size: 12px; letter-spacing: .26em; }
  .rb-banner[data-len] .rb-bn-t { font-size: 18px; }
  .rb-bn-t { font-size: 22px; letter-spacing: .1em; padding: 5px 20px 6px; }
  .rb-bn-row i { max-width: 46px; }
  .rb-touchui .rb-prompt { bottom: calc(232px + var(--sab)); font-size: 13px; }
  .rb-touchui .rb-toasts { bottom: calc(280px + var(--sab)); }
  .rb-hotbar { --slot: 44px; max-width: calc(100vw - 300px - var(--sal) - var(--sar)); }
  .rb-slot { width: 44px; height: 44px; }
  .rb-slot svg { width: 33px; height: 33px; }
  .rb-hb-name, .rb-hb-gar .rb-k, .rb-hb-gar b { font-size: 12px; }
  .rb-hb-gar .rb-k { letter-spacing: .08em; }
  /* touch: the stick owns the lower left and the button comb grows up the lower right (to ~340 px in Buzz), so the bar
     moves to the top, under the readout and left of the minimap; its name label hangs below it */
  .rb-touchui .rb-hotbar { top: calc(128px + var(--sat)); bottom: auto; left: calc(6px + var(--sal)); right: calc(126px + var(--sar)); max-width: none; transform: none;
    flex-direction: column-reverse; align-items: flex-start; }
  .rb-touchui .rb-hb-row { padding: 2px 4px 11px; }
  .rb-toast { font-size: 13px; }

  .rb-t-main { left: calc(6vw + var(--sal)); right: calc(6vw + var(--sar)); top: calc(5vh + var(--sat)); width: auto; }
  .rb-wordmark { font-size: clamp(44px, 13.6vw, 108px); }
  .rb-t-sub { margin-bottom: 26px; }
  .rb-menuwrap, .rb-title .rb-menu { width: 100%; max-width: 360px; }
  .rb-mi { min-height: 45px; padding: 8px 18px 8px 16px; font-size: 15px; }
  .rb-mi .rb-mi-i { width: 11px; height: 12.7px; font-size: 12px; text-indent: 30px; overflow: hidden; }
  .rb-title [data-act="play"] { justify-content: center; min-height: 56px; margin: 0 10px 4px; color: #001c36; font-size: 16px; font-weight: 800;
    background: var(--rb-honey); box-shadow: inset 0 0 0 1px rgba(249,246,229,.55); }
  .rb-title [data-act="play"] .rb-mi-i { display: none; }
  .rb-tele { left: calc(6vw + var(--sal)); right: calc(6vw + var(--sar)); width: auto; bottom: calc(64px + var(--sab)); padding: 11px 12px 10px; }
  .rb-tele-c, .rb-tele-row { font-size: 12px; letter-spacing: .06em; }
  .rb-tele-f, .rb-tele-bar { display: none; }
  .rb-scrim { background: linear-gradient(180deg, rgba(0,22,44,.78), rgba(0,22,44,.34) 58%, rgba(0,22,44,.7)); }
  .rb-hexfield { top: var(--sat); width: 320px; height: 230px; opacity: .75; }
  .rb-t-main > .rb-k { letter-spacing: .05em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  .rb-pause { align-items: flex-start; background: rgba(0,22,44,.74); overflow-y: auto; }
  .rb-pause-col { margin: calc(24px + var(--sat)) auto 24px; width: min(360px, 88vw); max-height: none; overflow: visible; }   /* the layer scrolls */
  .rb-sheet { left: 0; right: 0; top: 0; bottom: 0; width: auto; max-height: none; transform: none; padding-top: var(--sat); padding-bottom: var(--sab); background: #01203d; }
  .rb-root[data-sheet] .rb-pause-col, .rb-root[data-sheet] .rb-t-main { visibility: hidden; }
  .rb-sheet::before { display: none; }
  .rb-seg button { min-height: 44px; font-size: 12px; }
  .rb-btn { min-height: 44px; }
  .rb-range { height: 44px; margin: 0; }
  .rb-check { min-height: 44px; margin-top: 0; }
  .rb-note, .rb-cap, .rb-pause-where div + div, .rb-keys { font-size: 12px; }
  .rb-ed { left: 0; right: 0; top: auto; bottom: 0; width: auto; max-height: 50vh; transform: none; padding-bottom: var(--sab); }
  .rb-ed-hint { display: none; }
  .rb-chip { min-height: 44px; font-size: 12px; }
  .rb-sw { width: 40px; height: 46.2px; }
  .rb-ed-opts { gap: 4px; }
  .rb-map-head { flex-wrap: wrap; padding: 12px 8px 8px 12px; }
  .rb-map-btns button { min-width: 44px; height: 44px; padding: 0 9px; }
  /* small screens: just the three pin kinds, in one row above the tip */
  .rb-map-legend { display: flex; flex-wrap: wrap; gap: 4px 14px; padding: 7px 10px; right: calc(var(--rb-pad) + var(--sar)); bottom: calc(64px + var(--sab)); }
  .rb-map-legend div { margin: 0; gap: 6px; }
  .rb-map-legend div:not(.p) { display: none; }
  .rb-map-card { left: calc(10px + var(--sal)); right: calc(10px + var(--sar)); top: auto; bottom: calc(32px + var(--sab)); width: auto; max-width: 460px; }
  .rb-map.sel :is(.rb-map-legend, .rb-map-tip) { visibility: hidden; }
  .rb-modal-box .rb-mi-i { display: none; }
  .rb-res { place-items: center; padding-top: 0; }
}
@media (max-height: 520px) and (orientation: landscape) {
  .rb-res-box { padding: 12px 18px; }
  .rb-pause-col { margin-top: calc(10px + var(--sat)); width: min(620px, 88vw); }
  .rb-pause .rb-menu, .rb-modal-m { display: grid; grid-template-columns: 1fr 1fr; }
  .rb-modal-box { width: min(620px, 90vw); padding-top: 14px; }
  .rb-res-top { margin-top: 2px; }
  .rb-res-v { font-size: 36px; }
  .rb-res-n, .rb-res-l { margin-top: 6px; }
  .rb-res-l div { padding: 4px 0; }
  .rb-res-act { margin-top: 8px; }
  .rb-t-main { top: calc(4vh + var(--sat)); }
  .rb-wordmark { font-size: 46px; }
  .rb-wordmark b { display: inline; }
  .rb-t-sub { margin-bottom: 10px; }
  .rb-mi { min-height: 44px; padding: 4px 18px 4px 16px; }
  .rb-title [data-act="play"] { min-height: 48px; }
  .rb-menuwrap, .rb-title .rb-menu { max-width: 300px; }
  .rb-tele { left: auto; width: 280px; }
  .rb-ed { left: auto; right: 0; top: 0; bottom: 0; width: min(380px, 50vw); max-height: none; }
  .rb-touchui .rb-mini { width: 96px; height: 100px; top: calc(68px + var(--sat)); }
  .rb-touchui .rb-mini canvas { width: 100px; height: 100px; }
  .rb-touchui .rb-mini::after { width: 104px; height: 104.6px; }
  .rb-touchui .rb-panels { top: calc(176px + var(--sat)); max-width: 300px; }   /* below the Campus chat row */
  .rb-guide { width: 236px; }   /* left of the prompt */
  .rb-touchui .rb-prompt { bottom: calc(150px + var(--sab)); }
  .rb-touchui .rb-hotbar { top: calc(4px + var(--sat)); left: calc(256px + var(--sal)); right: calc(168px + var(--sar)); align-items: center; }
  .rb-touchui .rb-toasts { bottom: calc(196px + var(--sab)); left: calc(262px + var(--sal)); right: calc(170px + var(--sar)); }
  .rb-banner { top: 15%; }
  .rb-touchui .rb-banner { top: calc(84px + var(--sat)); left: calc(270px + var(--sal)); right: calc(160px + var(--sar)); width: auto; transform: none; }   /* below the hotbar and its name label, between the chat bar and the minimap */
}

/* portrait phones: the top hotbar has room for about five slots, so the Garage count leaves the scrolling row and sits
   under the minimap */
@media (max-width: 760px) and (orientation: portrait) {
  .rb-touchui .rb-hb-gar { position: fixed; top: calc(194px + var(--sat)); right: calc(10px + var(--sar)); width: 112px; margin: 0; box-sizing: border-box;
    flex-direction: row; justify-content: center; gap: 6px; padding: 3px 6px; }   /* one line, clear of the chat row at 224 px */
  .rb-touchui .rb-hb-row { gap: 4px; padding-left: 2px; padding-right: 2px; }   /* five slots fit a 375 px screen */
}

/* a sheet opened from the title covers the end of the wordmark on narrower windows */
@media (max-width: 1200px) and (min-width: 761px) { .rb-root[data-sheet] .rb-t-main { opacity: 0; transition: opacity .2s; } }
/* phones: SWARM / slots 11-12 move up a comb row, out of the stick zone (left 45%) */
@media (max-width: 500px) {
  .rb-wp .l b { max-width: 112px; }   /* a label fits on one side of any cell */
  .rb-touch .rb-tbtn:nth-child(8) { right: 36px; bottom: 186px; }
  .rb-touch .rb-tbtn:nth-child(11) { right: 108px; bottom: 186px; }
  .rb-touch .rb-tbtn:nth-child(12) { right: 72px; bottom: 248px; }
}

/* reduced motion: bees hold still, the wipe becomes a fade, the Buzz flourish is the ring only */
.rb-rm .rb-orbit, .rb-rm .rb-wipe-c > i, .rb-rm .rb-swarmburst > i { display: none; }
.rb-rm .rb-wipe-c { animation: rbfade .9s ease-in-out both; transform: none; left: 0; width: 100vw; }
.rb-rm .rb-wipe-c::before, .rb-rm .rb-wipe-c::after { display: none; }
.rb-rm .rb-perch .rb-bee::before { animation: none; transform: scaleY(.36); }
@keyframes rbfade { 0%, 100% { opacity: 0; } 40%, 60% { opacity: 1; } }
`;
