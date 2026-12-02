// UI stylesheet, injected as a <style> element so the production bundle carries it (fonts load page-relative).
export default String.raw`
/* RAMBLIN' game layer. One font (JetBrains Mono, OFL), one panel style: navy glass, thin Tech Gold rules, corner
   brackets, honeycomb. White text, hierarchy by opacity only. Scan lines live inside HUD panels, never over the world. */
@font-face {
  font-family: 'RB Mono'; font-style: normal; font-weight: 100 800; font-display: swap;
  src: url('./assets/fonts/JetBrainsMono-latin.woff2') format('woff2');
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
@font-face {
  font-family: 'RB Mono'; font-style: normal; font-weight: 100 800; font-display: swap;
  src: url('./assets/fonts/JetBrainsMono-greek.woff2') format('woff2');
  unicode-range: U+0370-0377, U+037A-037F, U+0384-038A, U+038C, U+038E-03A1, U+03A3-03FF;
}

:root {
  --rb-navy: #003057; --rb-gold: #B3A369; --rb-buzz: #EAAA00; --rb-medgold: #A4925A; --rb-darkgold: #857437;
  --rb-gray: #54585A; --rb-pi: #D6DBD4;
  --rb-t2: rgba(255, 255, 255, .74); --rb-t3: rgba(255, 255, 255, .52); --rb-t4: rgba(255, 255, 255, .34);
  --rb-rule: rgba(179, 163, 105, .38);
  --rb-font: 'RB Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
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
:where(.rb-root) b { font-weight: 600; }
.rb-root:not([data-state="play"]) .rb-banner, .rb-root:not([data-state="play"]) .rb-toasts { visibility: hidden; }

/* ------------------------------------------------------------------ shared pieces */
.rb-k { font-size: 10px; font-weight: 500; letter-spacing: .2em; text-transform: uppercase; color: var(--rb-t3); }
.rb-h2 { margin: 0; font-size: 22px; font-weight: 700; letter-spacing: .03em; line-height: 1.15; }
.rb-hexi { display: inline-block; width: 9px; height: 8px; margin-right: 7px; vertical-align: 0; background: var(--rb-gold);
  clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%); }
.rb-rule { height: 1px; background: linear-gradient(90deg, var(--rb-gold), rgba(179,163,105,.12)); margin: 8px 0; }

.rb-panel { position: relative; --cl: 10px;
  background: repeating-linear-gradient(180deg, rgba(255,255,255,.03) 0 1px, transparent 1px 3px),
              linear-gradient(180deg, rgba(0,48,87,.84), rgba(0,26,50,.9));
  border: 1px solid rgba(179,163,105,.24); }
.rb-panel::before { content: ''; position: absolute; inset: -1px; pointer-events: none; background-repeat: no-repeat;
  background-image: linear-gradient(var(--rb-gold), var(--rb-gold)), linear-gradient(var(--rb-gold), var(--rb-gold)),
    linear-gradient(var(--rb-gold), var(--rb-gold)), linear-gradient(var(--rb-gold), var(--rb-gold)),
    linear-gradient(var(--rb-gold), var(--rb-gold)), linear-gradient(var(--rb-gold), var(--rb-gold)),
    linear-gradient(var(--rb-gold), var(--rb-gold)), linear-gradient(var(--rb-gold), var(--rb-gold));
  background-position: 0 0, 0 0, 100% 0, 100% 0, 0 100%, 0 100%, 100% 100%, 100% 100%;
  background-size: var(--cl) 2px, 2px var(--cl), var(--cl) 2px, 2px var(--cl), var(--cl) 2px, 2px var(--cl), var(--cl) 2px, 2px var(--cl); }
@media (pointer: fine) {
  .rb-menu, .rb-sheet, .rb-ed, .rb-modal-box, .rb-map-head { -webkit-backdrop-filter: blur(9px) saturate(1.15); backdrop-filter: blur(9px) saturate(1.15); }
}

/* buttons: menu items, segmented controls, small buttons */
.rb-menu { display: flex; flex-direction: column; padding: 8px 0; --cl: 12px; pointer-events: auto; }
.rb-mi { position: relative; display: flex; align-items: baseline; gap: 14px; padding: 10px 22px 10px 20px; font-size: 16px; font-weight: 600;
  letter-spacing: .14em; text-transform: uppercase; color: var(--rb-t2); transition: color .12s, background .12s; }
.rb-mi .rb-mi-i { font-size: 10px; font-weight: 400; letter-spacing: .1em; color: var(--rb-t4); }
.rb-mi::before { content: ''; position: absolute; left: 0; top: 7px; bottom: 7px; width: 3px; background: var(--rb-buzz); transform: scaleY(0); transition: transform .14s; }
.rb-mi:hover, .rb-mi:focus-visible, .rb-mi.sel { color: #fff; background: linear-gradient(90deg, rgba(179,163,105,.2), rgba(179,163,105,0) 80%); }
.rb-mi:hover::before, .rb-mi:focus-visible::before, .rb-mi.sel::before { transform: scaleY(1); }
.rb-mi:active { background: rgba(133,116,55,.45); }
.rb-mi .rb-mi-x { margin-left: auto; font-size: 10px; letter-spacing: .16em; color: var(--rb-t4); }

.rb-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 36px; padding: 8px 16px; font-size: 12px; font-weight: 600;
  letter-spacing: .16em; text-transform: uppercase; color: var(--rb-t2); border: 1px solid rgba(179,163,105,.45) !important; transition: background .12s, color .12s; }
.rb-btn:hover, .rb-btn:focus-visible { color: #fff; background: rgba(179,163,105,.18); }
.rb-btn:active { background: rgba(133,116,55,.55); }
.rb-btn.rb-btn-p { color: #fff; background: rgba(179,163,105,.22); border-color: var(--rb-gold) !important; }

.rb-seg { display: flex; border: 1px solid rgba(179,163,105,.4); margin-top: 8px; }
.rb-seg button { flex: 1; text-align: center; padding: 9px 4px; font-size: 11px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase;
  color: var(--rb-t3); border-left: 1px solid rgba(179,163,105,.25) !important; transition: background .12s, color .12s; }
.rb-seg button:first-child { border-left: 0 !important; }
.rb-seg button:hover, .rb-seg button:focus-visible { color: #fff; background: rgba(179,163,105,.14); }
.rb-seg button.on { color: #fff; background: linear-gradient(180deg, rgba(179,163,105,.42), rgba(133,116,55,.42)); box-shadow: inset 0 -2px 0 var(--rb-buzz); }

.rb-range { -webkit-appearance: none; appearance: none; width: 100%; height: 24px; margin: 6px 0 0; background: transparent; cursor: pointer; }
.rb-range::-webkit-slider-runnable-track { height: 2px; background: linear-gradient(90deg, var(--rb-gold) var(--p, 50%), rgba(255,255,255,.2) var(--p, 50%)); }
.rb-range::-moz-range-track { height: 2px; background: rgba(255,255,255,.2); }
.rb-range::-moz-range-progress { height: 2px; background: var(--rb-gold); }
.rb-range::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 16px; margin-top: -7px; background: var(--rb-buzz);
  clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%); }
.rb-range::-moz-range-thumb { width: 14px; height: 16px; border: 0; border-radius: 0; background: var(--rb-buzz); clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%); }
.rb-check { display: flex; align-items: center; gap: 10px; margin-top: 10px; font-size: 12px; color: var(--rb-t2); cursor: pointer; }
.rb-check input { -webkit-appearance: none; appearance: none; width: 16px; height: 16px; margin: 0; border: 1px solid var(--rb-gold); cursor: pointer; }
.rb-check input:checked { background: var(--rb-buzz); box-shadow: inset 0 0 0 3px #002a4d; }

/* ------------------------------------------------------------------ states */
.rb-hud, .rb-title, .rb-pause, .rb-editor, .rb-sheet, .rb-map, .rb-modal { display: none; }
.rb-root[data-state="play"] .rb-hud { display: block; }
.rb-root[data-state="title"] .rb-title { display: block; }
.rb-root[data-state="pause"]:not([data-overlay]) .rb-pause { display: flex; }
.rb-root[data-state="editor"] .rb-editor { display: block; }
.rb-root[data-sheet]:not([data-overlay]) .rb-sheet { display: flex; }
.rb-root[data-overlay="map"] .rb-map { display: block; }
.rb-root[data-modal] .rb-modal { display: grid; }

/* ------------------------------------------------------------------ HUD */
.rb-hud { position: absolute; inset: 0; pointer-events: none; }
.rb-readout { position: absolute; top: calc(var(--rb-pad) + var(--sat)); left: calc(var(--rb-pad) + var(--sal)); width: 256px; padding: 10px 14px 11px; }
.rb-ro-place { margin-top: 5px; font-size: 16px; font-weight: 700; letter-spacing: .02em; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rb-ro-place em { font-style: normal; font-weight: 500; margin-right: 8px; color: var(--rb-t2); }
.rb-ro-sub { font-size: 11px; color: var(--rb-t3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rb-ro-grid { display: flex; align-items: flex-end; gap: 16px; margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--rb-rule); }
.rb-ro-grid > div { display: flex; flex-direction: column; }
.rb-ro-clock { font-size: 24px; font-weight: 600; line-height: 1; letter-spacing: .02em; }
.rb-ro-mode { font-size: 13px; font-weight: 700; letter-spacing: .18em; line-height: 1.3; }
.rb-ro-mode::before { content: ''; display: inline-block; width: 7px; height: 7px; margin-right: 7px; background: var(--rb-buzz); transform: rotate(45deg) translateY(-1px); }
.rb-ro-coords { margin-top: 8px; font-size: 11px; color: var(--rb-t2); letter-spacing: .02em; }
.rb-ro-tele { font-size: 10px; letter-spacing: .12em; color: var(--rb-t3); margin-top: 2px; }

.rb-compass { position: absolute; top: calc(var(--rb-pad) + var(--sat)); left: 50%; width: 360px; margin-left: -180px; height: 46px; }
.rb-cmp-win { position: absolute; left: 0; right: 0; top: 0; height: 30px; overflow: hidden;
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 16%, #000 84%, transparent); mask-image: linear-gradient(90deg, transparent, #000 16%, #000 84%, transparent); }
.rb-cmp-strip { position: absolute; left: 0; top: 0; height: 30px; will-change: transform;
  background: repeating-linear-gradient(90deg, rgba(255,255,255,.5) 0 1px, transparent 1px var(--tick)) 0 100% / 100% 5px no-repeat; }
.rb-cmp-strip span { position: absolute; top: 2px; width: 40px; margin-left: -20px; text-align: center; font-size: 10px; color: var(--rb-t3); letter-spacing: .08em; }
.rb-cmp-strip span::after { content: ''; position: absolute; left: 50%; top: 16px; width: 1px; height: 12px; background: rgba(255,255,255,.7); }
.rb-cmp-strip span.c { font-size: 12px; font-weight: 700; color: #fff; }
.rb-cmp-strip span.c::after { background: var(--rb-gold); width: 2px; }
.rb-cmp-pip { position: absolute; left: 0; top: 19px; width: 8px; height: 8px; margin-left: -4px; transform: translateX(-99px) rotate(45deg); background: var(--c, var(--rb-buzz)); box-shadow: 0 0 0 1px rgba(255,255,255,.8); will-change: transform; }
.rb-cmp-hdg { position: absolute; left: 50%; top: 30px; transform: translateX(-50%); padding: 1px 7px; font-size: 11px; font-weight: 600; letter-spacing: .08em;
  background: rgba(0,38,70,.85); border: 1px solid var(--rb-gold); }
.rb-cmp-hdg::before { content: ''; position: absolute; left: 50%; top: -6px; margin-left: -4px; border: 4px solid transparent; border-bottom: 5px solid var(--rb-gold); border-top: 0; }

.rb-panels { position: absolute; top: calc(var(--rb-pad) + var(--sat)); right: calc(var(--rb-pad) + var(--sar)); display: flex; flex-direction: column; align-items: flex-end; gap: 8px; max-width: 280px; }
.rb-hp { min-width: 150px; padding: 8px 12px; --cl: 7px; font-size: 12px; }

.rb-mini { position: absolute; left: calc(var(--rb-pad) + var(--sal)); bottom: calc(var(--rb-pad) + var(--sab)); width: 188px; height: 210px; padding: 5px 5px 0; --cl: 12px; pointer-events: auto; cursor: pointer; }
.rb-mini canvas { display: block; width: 176px; height: 176px; background: #062440; }
.rb-mini-cap { display: flex; justify-content: space-between; align-items: center; height: 27px; padding: 0 3px; font-size: 10px; letter-spacing: .16em; color: var(--rb-t3); }
.rb-mini-cap b { color: #fff; font-weight: 600; }

.rb-prompt { position: absolute; left: 50%; bottom: calc(17% + var(--sab)); transform: translateX(-50%); display: none; align-items: center; gap: 12px; padding: 8px 16px 8px 9px; --cl: 8px; white-space: nowrap; font-size: 14px; font-weight: 600; letter-spacing: .04em; }
.rb-prompt.show { display: flex; }
.rb-key { display: inline-grid; place-items: center; min-width: 26px; height: 26px; padding: 0 6px; font-size: 13px; font-weight: 700; color: #001c36; background: var(--rb-buzz); box-shadow: inset 0 -3px 0 var(--rb-darkgold); }

.rb-transport { position: absolute; right: calc(var(--rb-pad) + var(--sar)); bottom: calc(28px + var(--sab)); padding: 8px; display: flex; flex-direction: column; gap: 2px; pointer-events: auto; min-width: 125px; }
.rb-transport .rb-k { padding: 2px 6px 4px; }
.rb-transport button { padding: 4px 8px; font-size: 11px; color: var(--rb-t2); }
.rb-transport button:hover, .rb-transport button:focus-visible { background: rgba(179,163,105,.25); color: #fff; }
.rb-transport button[aria-pressed="true"] { color: #fff; background: rgba(179,163,105,.3); }
.rb-transport button[aria-pressed="true"]::before { content: '◆ '; color: var(--rb-buzz); }
.rb-touchui .rb-transport { bottom: calc(175px + var(--sab)); }

.rb-hint { position: absolute; left: 50%; top: 56%; transform: translateX(-50%); display: none; padding: 7px 14px; font-size: 11px; letter-spacing: .24em; color: var(--rb-t2);
  border: 1px solid var(--rb-rule); background: rgba(0,30,56,.55); }
.rb-root.rb-unlocked .rb-hint { display: block; animation: rb-pulse 2.4s ease-in-out infinite; }
@keyframes rb-pulse { 50% { opacity: .55; } }

.rb-scanbar { position: absolute; top: calc(var(--rb-pad) + 54px + var(--sat)); left: 50%; transform: translateX(-50%); display: none; padding: 4px 12px; font-size: 10px; letter-spacing: .2em; color: var(--rb-t2);
  border: 1px solid var(--rb-buzz); background: rgba(0,30,56,.6); white-space: nowrap; }
.rb-root.rb-scanning .rb-scanbar { display: block; }
.rb-sweep { position: absolute; left: 0; right: 0; top: 0; height: 2px; background: linear-gradient(90deg, transparent, var(--rb-buzz) 30%, var(--rb-buzz) 70%, transparent); opacity: 0; pointer-events: none; }

/* ------------------------------------------------------------------ world overlays: Tech Scan and waypoints */
.rb-ar { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.rb-st { position: absolute; left: 0; top: 0; display: none; }
.rb-st.on { display: block; }
.rb-st > i { position: absolute; left: 0; top: 0; width: 13px; height: 13px; border: 0 solid var(--rb-gold); will-change: transform; filter: drop-shadow(0 0 2px rgba(0,0,0,.6)); }
.rb-st > i.tl { border-width: 2px 0 0 2px; } .rb-st > i.tr { border-width: 2px 2px 0 0; }
.rb-st > i.bl { border-width: 0 0 2px 2px; } .rb-st > i.br { border-width: 0 2px 2px 0; }
.rb-st.lm > i { border-color: var(--rb-buzz); }
.rb-st .card { position: absolute; left: 0; top: 0; width: max-content; min-width: 150px; max-width: 250px; padding: 6px 10px 7px; --cl: 7px; will-change: transform; }
.rb-st .ln { position: absolute; left: 0; top: 0; width: 100px; height: 1.5px; margin-top: -0.75px; background: var(--rb-gold); transform-origin: 0 50%; will-change: transform; }
.rb-st.lm .ln { background: var(--rb-buzz); }
.rb-st.nocard .card, .rb-st.nocard .ln { visibility: hidden; }   /* stays measurable */
.rb-st .nm { font-size: 12.5px; font-weight: 700; line-height: 1.25; }
.rb-st .nm em { font-style: normal; color: var(--rb-t2); margin-right: 6px; }
.rb-st .mt { font-size: 10px; letter-spacing: .12em; color: var(--rb-t3); margin-top: 2px; text-transform: uppercase; }
.rb-st .fx { margin-top: 5px; padding-top: 5px; border-top: 1px solid var(--rb-rule); font-size: 11px; color: var(--rb-t2); }
.rb-st .fx div { position: relative; padding-left: 12px; }
.rb-st .fx div::before { content: ''; position: absolute; left: 0; top: 5px; width: 6px; height: 5px; background: var(--rb-buzz); clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%); }
.rb-st .fx:empty { display: none; }

.rb-wp { position: absolute; left: 0; top: 0; display: none; will-change: transform; }
.rb-wp.on { display: block; }
.rb-wp .d { position: absolute; left: -7px; top: -7px; width: 14px; height: 14px; transform: rotate(45deg); border: 2px solid var(--c, var(--rb-buzz)); background: rgba(0,30,56,.55); box-shadow: 0 0 0 1.5px rgba(255,255,255,.8);
  box-shadow: 0 0 6px rgba(0,0,0,.5); }
.rb-wp .l { position: absolute; left: 14px; top: -9px; white-space: nowrap; font-size: 11px; font-weight: 600; letter-spacing: .06em; text-shadow: 0 1px 2px #000, 0 0 6px rgba(0,0,0,.6); }
.rb-wp .l span { font-weight: 400; color: var(--rb-t2); margin-left: 6px; }
.rb-wp.edge .d { background: var(--c, var(--rb-buzz)); }
.rb-wp.right .l { left: auto; right: 14px; text-align: right; }
.rb-wp.mute .l { display: none; }

/* ------------------------------------------------------------------ banner, toasts */
.rb-banner { position: absolute; left: 50%; top: calc(var(--rb-pad) + 96px + var(--sat)); transform: translateX(-50%); width: min(720px, calc(100vw - 2 * (256px + 3 * var(--rb-pad) + var(--sal)))); text-align: center; pointer-events: none; opacity: 0; }
.rb-bn-k { font-size: 10px; letter-spacing: .34em; text-transform: uppercase; color: var(--rb-t3); min-height: 14px; }
.rb-bn-row { display: flex; align-items: center; justify-content: center; gap: 16px; margin: 4px 0 5px; }
.rb-bn-row i { flex: 1; max-width: 140px; height: 1px; background: linear-gradient(90deg, rgba(179,163,105,0), var(--rb-gold)); }
.rb-bn-row i:last-child { background: linear-gradient(90deg, var(--rb-gold), rgba(179,163,105,0)); }
.rb-bn-t { font-size: 30px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; line-height: 1.1; text-shadow: 0 2px 10px rgba(0,20,40,.7); }
.rb-banner[data-len="m"] .rb-bn-t { font-size: 24px; }
.rb-banner[data-len="l"] .rb-bn-t { font-size: 19px; letter-spacing: .1em; }
.rb-bn-s { font-size: 12px; color: var(--rb-t2); letter-spacing: .06em; text-shadow: 0 1px 4px rgba(0,20,40,.9); }

.rb-toasts { position: absolute; left: 50%; bottom: calc(17% + 62px + var(--sab)); transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 6px; pointer-events: none; }
.rb-toast { padding: 7px 14px 7px 16px; --cl: 6px; font-size: 12.5px; max-width: min(520px, 88vw); }
.rb-toast::after { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--rb-buzz); }

/* ------------------------------------------------------------------ title */
.rb-title { position: absolute; inset: 0; pointer-events: none; }
.rb-scrim { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(0,22,44,.78) 0%, rgba(0,22,44,.42) 34%, rgba(0,22,44,0) 62%),
  linear-gradient(0deg, rgba(0,18,36,.5), rgba(0,18,36,0) 30%); }
.rb-hexfield { position: absolute; left: 0; top: 0; width: 60vw; height: 70vh; background-image: var(--rb-hex); background-size: var(--rb-hex-size); opacity: .16;
  -webkit-mask-image: radial-gradient(ellipse at 0 0, #000 0%, transparent 70%); mask-image: radial-gradient(ellipse at 0 0, #000 0%, transparent 70%); }
.rb-t-main { position: absolute; left: calc(7vw + var(--sal)); top: 13vh; width: min(560px, 86vw); }
.rb-wordmark { margin: 8px 0 2px; font-size: clamp(52px, 9.6vw, 132px); font-weight: 800; line-height: .92; letter-spacing: .02em; text-shadow: 0 4px 30px rgba(0,20,40,.5); }
.rb-wordmark span { color: var(--rb-buzz); }
.rb-t-sub { font-size: clamp(14px, 1.5vw, 18px); color: var(--rb-t2); letter-spacing: .06em; margin-bottom: 26px; }
.rb-t-sub::before { content: ''; display: inline-block; width: 34px; height: 1px; margin-right: 12px; vertical-align: middle; background: var(--rb-gold); }
.rb-title .rb-menu { width: 300px; }
.rb-tele { position: absolute; right: calc(18px + var(--sar)); bottom: calc(40px + var(--sab)); width: 300px; padding: 11px 14px 12px; --cl: 10px; pointer-events: none; }
.rb-tele-n { margin-top: 6px; font-size: 17px; font-weight: 700; line-height: 1.2; }
.rb-tele-c { font-size: 11px; color: var(--rb-t2); margin-top: 3px; }
.rb-tele-f { font-size: 11px; color: var(--rb-t2); margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--rb-rule); min-height: 15px; }
.rb-tele-f:empty { display: none; }
.rb-tele-row { display: flex; justify-content: space-between; margin-top: 8px; font-size: 10px; letter-spacing: .14em; color: var(--rb-t3); }
.rb-tele-bar { height: 2px; margin-top: 8px; background: rgba(255,255,255,.12); }
.rb-tele-bar i { display: block; height: 100%; width: 100%; background: var(--rb-gold); transform-origin: 0 50%; transform: scaleX(0); will-change: transform; }
.rb-legal { position: absolute; left: calc(7vw + var(--sal)); bottom: calc(18px + var(--sab)); font-size: 11px; color: var(--rb-t3); letter-spacing: .04em; }

/* ------------------------------------------------------------------ pause */
.rb-pause { position: absolute; inset: 0; align-items: center; pointer-events: auto; background: linear-gradient(90deg, rgba(0,22,44,.82), rgba(0,22,44,.45) 55%, rgba(0,22,44,.25)); }
.rb-pause-col { margin-left: calc(8vw + var(--sal)); width: 330px; }
.rb-pause-where { margin: 6px 0 16px; font-size: 12px; color: var(--rb-t2); }
.rb-pause-where div + div { color: var(--rb-t3); font-size: 11px; margin-top: 2px; }
.rb-pause .rb-menu { width: 100%; }

/* ------------------------------------------------------------------ sheets: settings, controls, credits */
.rb-sheet { position: absolute; right: calc(7vw + var(--sar)); top: 50%; transform: translateY(-50%); width: min(500px, 46vw); max-height: 86vh; flex-direction: column; --cl: 14px; pointer-events: auto; }
.rb-sheet-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding: 16px 20px 14px; border-bottom: 1px solid var(--rb-rule);
  background-image: linear-gradient(90deg, rgba(1,30,58,.8), rgba(1,30,58,.93) 60%), var(--rb-hex); background-size: auto, var(--rb-hex-size); }
.rb-sheet-body { overflow-y: auto; padding: 6px 20px 18px; overscroll-behavior: contain; }
.rb-sheet section { padding: 14px 0; border-bottom: 1px solid rgba(179,163,105,.14); }
.rb-sheet section:last-child { border-bottom: 0; }
.rb-sheet .rb-k b { float: right; color: #fff; font-weight: 600; letter-spacing: .08em; }
.rb-note { font-size: 11px; color: var(--rb-t3); margin-top: 7px; }
.rb-keys { width: 100%; border-collapse: collapse; font-size: 12px; }
.rb-keys td { padding: 6px 0; border-bottom: 1px solid rgba(179,163,105,.12); vertical-align: top; }
.rb-keys td:first-child { color: var(--rb-t2); padding-right: 12px; }
.rb-keys td:last-child { text-align: right; white-space: nowrap; }
.rb-cap { display: inline-block; min-width: 22px; margin-left: 4px; padding: 1px 6px; font-size: 11px; font-weight: 600; text-align: center; border: 1px solid rgba(179,163,105,.55); border-bottom-width: 2px; }
.rb-credits p { margin: 0 0 12px; font-size: 12px; color: var(--rb-t2); line-height: 1.55; }
.rb-credits p b { color: #fff; }
.rb-credits a { color: #fff; }

/* ------------------------------------------------------------------ editor */
.rb-editor { position: absolute; inset: 0; pointer-events: auto; cursor: grab; }
.rb-editor:active { cursor: grabbing; }
.rb-ed { position: absolute; right: calc(5vw + var(--sar)); top: 50%; transform: translateY(-50%); width: min(420px, 44vw); max-height: 86vh; display: flex; flex-direction: column; --cl: 14px; cursor: default; }
.rb-ed-head { padding: 16px 20px 12px; border-bottom: 1px solid var(--rb-rule); }
.rb-ed-body { overflow-y: auto; padding: 4px 20px 12px; overscroll-behavior: contain; }
.rb-ed-row { padding: 12px 0 10px; border-bottom: 1px solid rgba(179,163,105,.14); }
.rb-ed-row > .rb-k { display: flex; justify-content: space-between; gap: 10px; }
.rb-ed-row > .rb-k b { color: var(--rb-t2); font-weight: 600; letter-spacing: .12em; }
.rb-ed-row:last-child { border-bottom: 0; }
.rb-ed-opts { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 8px; }
.rb-sw { width: 30px; height: 30px; border: 1px solid rgba(255,255,255,.25) !important; background: var(--c) !important; position: relative; }
.rb-sw.on { border: 2px solid #fff !important; box-shadow: 0 0 0 2px var(--rb-buzz); }
.rb-chip { padding: 6px 11px; font-size: 11px; font-weight: 600; letter-spacing: .1em; text-transform: uppercase; color: var(--rb-t2); border: 1px solid rgba(179,163,105,.4) !important; }
.rb-chip:hover { color: #fff; background: rgba(179,163,105,.14); }
.rb-chip.on { color: #fff; background: rgba(179,163,105,.35); border-color: var(--rb-buzz) !important; }
.rb-ed-act { display: flex; gap: 10px; justify-content: flex-end; padding: 12px 20px 16px; border-top: 1px solid var(--rb-rule); }
.rb-ed-hint { position: absolute; left: calc(6vw + var(--sal)); bottom: calc(22px + var(--sab)); pointer-events: none; }

/* ------------------------------------------------------------------ full map */
.rb-map { position: absolute; inset: 0; pointer-events: auto; background: #062440; touch-action: none; }
.rb-map-c { position: absolute; inset: 0; width: 100%; height: 100%; cursor: grab; touch-action: none; }
.rb-map-c:active { cursor: grabbing; }
.rb-map-head { position: absolute; left: calc(var(--rb-pad) + var(--sal)); right: calc(var(--rb-pad) + var(--sar)); top: calc(var(--rb-pad) + var(--sat)); display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 9px 10px 9px 16px; --cl: 12px; }
.rb-map-cur { font-size: 12px; color: var(--rb-t2); margin-top: 2px; }
.rb-map-btns { display: flex; gap: 6px; }
.rb-map-btns button { min-width: 40px; height: 36px; padding: 0 12px; text-align: center; font-size: 12px; font-weight: 700; letter-spacing: .12em; border: 1px solid rgba(179,163,105,.45) !important; }
.rb-map-btns button:hover { background: rgba(179,163,105,.18); }
.rb-map-legend { position: absolute; left: calc(var(--rb-pad) + var(--sal)); bottom: calc(var(--rb-pad) + var(--sab)); padding: 10px 14px; --cl: 8px; font-size: 11px; color: var(--rb-t2); pointer-events: none; }
.rb-map-legend div { display: flex; align-items: center; gap: 9px; margin-top: 4px; }
.rb-map-legend i { width: 12px; height: 9px; background: var(--c); }
.rb-map-legend i.h { clip-path: polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%); }
.rb-map-legend i.l { height: 2px; }
.rb-map-tip { position: absolute; right: calc(var(--rb-pad) + var(--sar)); bottom: calc(30px + var(--sab)); font-size: 10px; letter-spacing: .16em; color: var(--rb-t3); pointer-events: none; text-align: right; }

/* ------------------------------------------------------------------ modal choice */
.rb-modal { position: absolute; inset: 0; place-items: center; pointer-events: auto; background: rgba(0,14,30,.55); }
.rb-modal-box { width: min(420px, 90vw); padding: 18px 0 8px; --cl: 14px; }
.rb-modal-box > .rb-k, .rb-modal-box > .rb-h2 { padding: 0 22px; }
.rb-modal-box > .rb-h2 { margin: 4px 0 8px; }
.rb-modal-box .rb-menu { padding: 4px 0; background: none; border: 0; }
.rb-modal-box .rb-menu::before { display: none; }
.rb-root[data-modal] .rb-pause, .rb-root[data-sheet] .rb-tele { visibility: hidden; }

/* ------------------------------------------------------------------ touch controls (core input.js elements) */
.rb-touch .rb-stick { border: 1.5px solid rgba(179,163,105,.8) !important; background: radial-gradient(circle, rgba(0,48,87,.12) 30%, rgba(0,48,87,.5)) !important; box-shadow: 0 0 0 7px rgba(0,48,87,.16); }
.rb-touch .rb-stick > div { background: radial-gradient(circle at 42% 38%, #f7d46c, #EAAA00 62%, #a87b00) !important; box-shadow: 0 0 14px rgba(234,170,0,.45); }
.rb-touch .rb-tbtns { right: calc(12px + var(--sar)) !important; bottom: calc(16px + var(--sab)) !important; gap: 10px 8px !important; max-width: 222px !important; align-items: flex-end; }
.rb-touch .rb-tbtn { width: 66px !important; height: 58px !important; border: 0 !important; border-radius: 0 !important; color: #fff !important; padding: 0 !important;
  font: 700 11px/1 'RB Mono', ui-monospace, Menlo, monospace !important; letter-spacing: .1em !important; text-shadow: 0 1px 2px rgba(0,0,0,.6);
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 66 58'%3E%3Cpolygon points='17,1.5 49,1.5 64.5,29 49,56.5 17,56.5 1.5,29' fill='rgba(0,40,74,.78)' stroke='%23B3A369' stroke-width='2'/%3E%3C/svg%3E") center / 100% 100% no-repeat !important;
  -webkit-user-select: none; user-select: none; }
.rb-touch .rb-tbtn:active { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 66 58'%3E%3Cpolygon points='17,1.5 49,1.5 64.5,29 49,56.5 17,56.5 1.5,29' fill='rgba(179,163,105,.85)' stroke='%23EAAA00' stroke-width='2'/%3E%3C/svg%3E") !important; }
body:has(.rb-scanning) .rb-touch .rb-tbtn[data-action="scan"] { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 66 58'%3E%3Cpolygon points='17,1.5 49,1.5 64.5,29 49,56.5 17,56.5 1.5,29' fill='rgba(179,163,105,.85)' stroke='%23EAAA00' stroke-width='2'/%3E%3C/svg%3E") !important;; }
.rb-touch .rb-tbtn[data-action="jump"] { width: 80px !important; height: 70px !important; font-size: 12px !important; }
.rb-touch .rb-tbtn[data-action="interact"] { width: 80px !important; height: 70px !important; color: #001c36 !important; text-shadow: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 66 58'%3E%3Cpolygon points='17,1.5 49,1.5 64.5,29 49,56.5 17,56.5 1.5,29' fill='%23EAAA00' stroke='%23F9F6E5' stroke-width='2'/%3E%3C/svg%3E") !important;
  animation: rb-pulse 1.6s ease-in-out infinite; }
.rb-touch .rb-tbtn[data-action="menu"], .rb-touch .rb-tbtn[data-action="map"], .rb-touch .rb-tbtn[data-action="scan"] {
  position: fixed; top: calc(10px + var(--sat)); width: 50px !important; height: 44px !important; font-size: 10px !important; }
.rb-touch .rb-tbtn[data-action="menu"] { right: calc(10px + var(--sar)); }
.rb-touch .rb-tbtn[data-action="map"] { right: calc(64px + var(--sar)); }
.rb-touch .rb-tbtn[data-action="scan"] { right: calc(118px + var(--sar)); }

/* ------------------------------------------------------------------ phones and small windows */
.rb-touchui .rb-key { display: none; }
.rb-touchui .rb-prompt { padding-left: 16px; }
.rb-touchui .rb-hint { display: none !important; }
.rb-touchui .rb-mini-cap .rb-k { display: none; }

@media (max-width: 760px), (max-height: 520px) {
  :root { --rb-pad: 10px; }
  .rb-compass { display: none; }
  .rb-readout { width: min(232px, 56vw); padding: 8px 11px 9px; --cl: 8px; }
  .rb-touchui .rb-readout { width: min(232px, calc(100vw - 186px - var(--sal) - var(--sar))); }
  .rb-ro-k, .rb-ro-tele { display: none; }
  .rb-ro-place { margin-top: 0; font-size: 14px; }
  .rb-ro-grid { margin-top: 6px; padding-top: 6px; gap: 12px; }
  .rb-ro-clock { font-size: 19px; }
  .rb-ro-mode { font-size: 11px; }
  .rb-ro-coords { font-size: 10px; margin-top: 5px; }
  .rb-touchui .rb-mini { left: auto; bottom: auto; right: calc(10px + var(--sar)); top: calc(62px + var(--sat)); width: 124px; height: 124px; padding: 4px; }
  .rb-mini { width: 132px; height: 155px; padding: 4px 4px 0; }
  .rb-mini canvas { width: 116px; height: 116px; }
  .rb-touchui .rb-mini-cap { display: none; }
  .rb-touchui .rb-panels { top: calc(134px + var(--sat)); left: calc(var(--rb-pad) + var(--sal)); right: auto; align-items: flex-start; max-width: 52vw; }
  .rb-touchui .rb-scanbar { display: none !important; }   /* the lit SCAN button says it */
  .rb-banner { top: 31%; width: 92vw; }
  .rb-banner[data-len] .rb-bn-t { font-size: 18px; }
  .rb-bn-t { font-size: 21px; letter-spacing: .1em; }
  .rb-bn-row i { max-width: 50px; }
  .rb-touchui .rb-prompt { bottom: calc(150px + var(--sab)); font-size: 13px; }
  .rb-touchui .rb-toasts { bottom: calc(205px + var(--sab)); }
  .rb-st .card { min-width: 120px; max-width: 190px; }
  .rb-st .fx div:nth-child(n+2) { display: none; }

  .rb-t-main { left: calc(6vw + var(--sal)); right: calc(6vw + var(--sar)); top: calc(7vh + var(--sat)); width: auto; }
  .rb-t-sub { margin-bottom: 18px; }
  .rb-title .rb-menu { width: 100%; max-width: 360px; }
  .rb-mi { padding: 11px 18px; font-size: 15px; }
  .rb-tele { left: calc(6vw + var(--sal)); right: calc(6vw + var(--sar)); width: auto; bottom: calc(84px + var(--sab)); padding: 8px 12px 9px; }
  .rb-tele-f, .rb-tele-bar { display: none; }
  .rb-legal { left: calc(6vw + var(--sal)); right: calc(6vw + var(--sar)); bottom: calc(38px + var(--sab)); font-size: 10px; }
  .rb-scrim { background: linear-gradient(180deg, rgba(0,22,44,.74), rgba(0,22,44,.3) 55%, rgba(0,22,44,.65)); }

  .rb-pause { align-items: flex-start; background: rgba(0,22,44,.72); overflow-y: auto; }
  .rb-pause-col { margin: calc(24px + var(--sat)) auto 24px; width: min(360px, 88vw); }
  .rb-sheet { left: 0; right: 0; top: 0; bottom: 0; width: auto; max-height: none; transform: none; padding-top: var(--sat); padding-bottom: var(--sab); background: #01203d; }
  .rb-root[data-sheet] .rb-pause-col, .rb-root[data-sheet] .rb-t-main { visibility: hidden; }
  .rb-ed { left: 0; right: 0; top: auto; bottom: 0; width: auto; max-height: 50vh; transform: none; padding-bottom: var(--sab); }
  .rb-ed-hint { display: none; }
  .rb-map-head { flex-wrap: wrap; padding: 8px 8px 8px 12px; }
  .rb-map-btns button { min-width: 38px; padding: 0 9px; }
  .rb-map-legend { display: none; }
}
@media (max-height: 520px) and (orientation: landscape) {
  .rb-t-main { top: calc(4vh + var(--sat)); }
  .rb-wordmark { font-size: 46px; }
  .rb-t-sub { margin-bottom: 10px; }
  .rb-mi { padding: 7px 18px; }
  .rb-tele { left: auto; width: 280px; }
  .rb-ed { left: auto; right: 0; top: 0; bottom: 0; width: min(380px, 50vw); max-height: none; }
  .rb-touchui .rb-mini { width: 100px; height: 100px; top: calc(60px + var(--sat)); }
  .rb-touchui .rb-mini canvas { width: 92px; height: 92px; }
}
`;
