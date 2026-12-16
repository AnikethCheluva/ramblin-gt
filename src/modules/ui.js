// GT Simulator game layer: title flyover and menus, pause, settings, controls, credits, character editor, HUD (readout,
// compass, minimap, full map, banners, toasts, prompt, panels), Tech Scan, waypoints, touch buttons, UI blips.
// DOM and 2D canvas only. Text updates run at 4 Hz; per-frame work (minimap blit, overlay transforms) runs in a rAF
// callback queued after the core's, so overlays line up with the frame just rendered. See AGENTS.md "ctx.ui".
import { createMapArt, drawMinimap, hexPath, lineMap, loopMap, playerArrow, MAP_COL } from '../ui/map.js';
import { createPlaces, greekLetters } from '../ui/places.js';
import { capOf, CONTROLS, controlsNow, keysOf } from '../ui/controls.js';
import { RECTS, inside } from '../regions/rects.js';
import CSS from '../ui/style.js';
import { STOPS, MAP_LINES, COLORS as LINE_COLORS } from '../marta/doors.js';
import { FLEET, usable as planesHere } from '../planes/fleet.js';

const ELEV0 = 284;   // metres above sea level at the origin (Tech Green), from the terrain bake (world.json h0)
const DATE = '10 OCT';
const SPEEDS = { slow: 1 / 720, normal: 1 / 180, fast: 1 / 15 };
const DWELL = 15, ORBIT_W = 0.05;   // title flyover: seconds circling each landmark, orbit speed (rad/s)
const FALLBACK_STOPS = [['Tech Tower', 245, 243], ['Clough Commons', 76, 0], ['Crosland Tower', 200, 51], ['Kessler Campanile', -79, 39],
  ['John Lewis Student Center', -116, 79], ['Van Leer', -1, -104], ['Klaus Building', 100, -270], ['Tech Square', 677, -290],
  ['CODA', 871, -92], ['Bobby Dodd Stadium', 422, 253]];
// The landmarks that get a gold pin on the full map and an arrival banner: only the popular Georgia Tech buildings and
// places (off-campus skyline and Midtown landmarks are drawn and labelled like ordinary buildings). Value = short map
// label ('' uses meta.name).
const IMPORTANT = new Map([
  ['tech_tower', ''], ['tech_green', ''], ['culc', 'Clough Commons'], ['crosland_pg', 'Library'], ['student_center', 'Student Center'],
  ['campanile', 'Campanile'], ['wreck_home', ''], ['crc', 'CRC'], ['klaus', 'Klaus Building'], ['skiles', 'Skiles'],
  ['bobby_dodd', ''], ['mccamish', ''], ['russ_chandler', 'Russ Chandler Stadium'], ['ferst_center', 'Ferst Center'], ['kendeda', ''],
  ['scc', ''], ['coda', ''], ['scheller_tower', 'Scheller Tower'], ['brittain', 'Brittain'], ['freshman_hill', ''],
  ['stamps_field', 'Stamps Field'], ['ece', 'Van Leer (ECE)'], ['nav', 'Nav'], ['west_village', 'Willage'],
  ['exhibition_hall', ''], ['gtpd_hq', 'GT Police'],
]);
// Where 'Travel' and a waypoint to each of them put you: [x, z, heading in degrees, y to look for the
// ground from (where a deck or a roof is overhead)]. Open ground with nothing within
// 3 m, facing the place; at the front door where the building can be entered.
const ARRIVE = {
  tech_tower: [243.5, 263.5, 0], tech_green: [1.7, -45, 181], culc: [71.2, 55, 0, 5], crosland_pg: [166.9, 13.5, 180], student_center: [-114.5, 72, 270],
  campanile: [-79.3, 47.9, 3], wreck_home: [-43.8, 140.4, 293], crc: [-529.3, -88.4, 274, 19.6], klaus: [75.7, -253.5, 0], skiles: [98.7, 85.3, 178],
  bobby_dodd: [502, 238.6, 270], mccamish: [474.8, -645.8, 292], russ_chandler: [171.5, -340, 90], ferst_center: [-173.9, -8.7, 8], kendeda: [-182.3, -451.2, 267],
  scc: [-824.2, -1286.6, 358], coda: [851.1, -58, 24], scheller_tower: [878.9, -246.9, 331], brittain: [534.6, 244.5, 92], freshman_hill: [288, 77.5, 90],
  stamps_field: [-591.1, -195.8, 3], ece: [16.9, -111.2, 342], nav: [540.5, 385.2, 127], west_village: [-675.3, -547.2, 198], exhibition_hall: [-321.5, -35.1, 225], gtpd_hq: [-593, -737, 120],
};
const OPEN = ['tech_green', 'tech_tower', 'student_center'];   // can be travelled to from the start
const ROOMS = [['tech_tower', 'Tech Tower'], ['culc', 'Clough Commons'], ['student_center', 'Student Center'], ['library', 'Price Gilbert Library', 'crosland_pg'], ['klaus', 'Klaus Building'], ['crc', 'CRC'], ['mccamish', 'McCamish Pavilion'], ['stadium', 'Mercedes-Benz Stadium', 'dt_stadium']];   // landmarks/interiors.js
// Full-map pin colours (Okabe-Ito sky blue and reddish purple: they stay apart for colour-blind players, and each kind
// also has its own shape).
const PIN = { collect: '#56B4E9', game: '#CC79A7', station: '#009E73', streetcar: '#A6DCFF' };
const PIN_KIND = { collect: 'Collectible', game: 'Minigame', station: 'MARTA station', streetcar: 'Streetcar' };
const BASE_BUTTONS = [{ action: 'jump', label: 'JUMP' }, { action: 'interact', label: 'USE' }, { action: 'scan', label: 'SCAN' }, { action: 'menu', label: 'II', name: 'Pause' }, { action: 'exit', label: 'EXIT' }];
const THUMB = ['forward', 'back', 'jump', 'down', 'fire', 'sprint', 'power', 'ability', 'horn', 'reset'];   // the first one shown is the big button under the thumb, the others go round it

// Hotbar icons: 32x32 side views, flat fills. Team vehicles take their livery (body, accent) from VEH below.
const SV = (body) => `<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const WHEEL = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#0b0f14" stroke="#9AA3AD" stroke-width="1.3"/>`;
const ICON = {
  walk: SV('<circle cx="17" cy="6" r="3.2" fill="#F9F6E5"/><path d="M16.5 11L15 19.5M15 19.5L11 27.5M15 19.5L19.5 23.5L21 28M16.3 12.5L11.5 16.5M16.3 12.5L21.5 16" stroke="#F9F6E5" stroke-width="3"/>'),
  'rocket-bike': SV(`<path d="M0.5 13L7.5 16.5L0.5 20L2.5 16.5Z" fill="#EAAA00"/>${WHEEL(8, 22, 5)}${WHEEL(24.5, 22, 5)}<path d="M8 22L13 14H22L24.5 22M13 14L16 22H8M22 14L21 9.5H25" stroke="#B3A369" stroke-width="2.2"/><path d="M11 13H16" stroke="#F9F6E5" stroke-width="2.4"/>`),
  buzz: SV('<ellipse cx="12" cy="9.5" rx="5" ry="3.6" fill="#F9F6E5" fill-opacity=".85" transform="rotate(-25 12 9.5)"/><ellipse cx="18" cy="9" rx="4.2" ry="3" fill="#F9F6E5" fill-opacity=".6" transform="rotate(20 18 9)"/><path d="M2.5 19.5L6.5 18.5V20.5Z" fill="#EAAA00"/><ellipse cx="14.5" cy="19.5" rx="9" ry="6.3" fill="#EAAA00"/><path d="M12 13.8V25.2M17 13.6V25.4" stroke="#001A33" stroke-width="2.4"/><circle cx="25.5" cy="17.5" r="3.8" fill="#001A33"/><circle cx="26.6" cy="16.6" r="1.1" fill="#F9F6E5"/>'),
  wreck: SV(`<path d="M2 23V17.5L6 16.5L8.5 9.5H19.5L21.5 16H27.5L30 18V23Z" fill="#B3A369" stroke="#F9F6E5" stroke-width="1.2"/><path d="M10 11H13.8V16H8.5ZM15.6 11H18.8L20.3 16H15.6Z" fill="#F9F6E5"/>${WHEEL(8.5, 23.5, 4.2)}${WHEEL(24, 23.5, 4.2)}`),
  trike: SV(`${WHEEL(23, 21, 6.5)}${WHEEL(7, 25, 3.5)}<path d="M7 25L12.5 18L23 21M12.5 18L20.5 8.5M17.5 8.5H23" stroke="#EAAA00" stroke-width="2.3"/><path d="M9.5 15.5H15" stroke="#F9F6E5" stroke-width="2.6"/>`),
};
const VEH_SHAPE = {
  coupe: (a, b) => `<path d="M2 22V18L6 17L11 12H20L25 17L29.5 18.5V22Z" fill="${a}" stroke="${b}" stroke-width="1.4"/><path d="M12 13.5H15.5V17H8.5ZM17 13.5H19.5L23 17H17Z" fill="#9DB2C0"/>${WHEEL(8, 22.5, 3.8)}${WHEEL(24, 22.5, 3.8)}`,
  flat: (a, b) => `<path d="M1.5 21.5C2.5 15 8 13.5 16 13.5S29.5 15 30.5 21.5V23H1.5Z" fill="${a}" stroke="${b}" stroke-width="1.4"/><path d="M5 18H27M9.5 14.5V21M16 13.5V21M22.5 14.5V21" stroke="#3A5A8C" stroke-width="1.3"/><path d="M12.5 13.8C13.5 10.5 18.5 10.5 19.5 13.8Z" fill="${b}"/>${WHEEL(7, 23.5, 3)}${WHEEL(25, 23.5, 3)}`,
  formula: (a, b) => `<path d="M1 8.5H9.5V11.5H1Z" fill="${b}"/><path d="M5 11.5V18" stroke="${b}" stroke-width="2"/><path d="M2 22.5V19L10.5 17.5L14 13.5H20.5L22.5 17.5L31 19.5V22.5Z" fill="${a}" stroke="${b}" stroke-width="1.4"/><path d="M11 17.5H22.5L24 20.5H9.5Z" fill="${b}"/><circle cx="17.5" cy="13" r="2.3" fill="#F9F6E5"/>${WHEEL(7.5, 22, 5)}${WHEEL(26, 22.5, 4.4)}`,
  buggy: (a, b) => `<path d="M8 18L11 9H21L25 18M14 9L16 18" stroke="${b}" stroke-width="2"/><path d="M3 18.5H29V21H3Z" fill="${a}"/>${WHEEL(7.5, 22.5, 5)}${WHEEL(24.5, 22.5, 5)}`,
  suv: (a, b) => `<path d="M2 22.5V17L6.5 15.5L10.5 10.5H22L27 15.5L30 17V22.5Z" fill="${a}" stroke="#F9F6E5" stroke-opacity=".7" stroke-width="1.2"/><path d="M11.5 12H16V15.5H8.5ZM17.5 12H21.5L25 15.5H17.5Z" fill="#111418"/><path d="M3 19H29" stroke="${b}" stroke-width="2"/>${WHEEL(8, 23, 4)}${WHEEL(24, 23, 4)}`,
  kart: (a, b) => `<path d="M3 22.5H29L26.5 18.5H5.5Z" fill="${a}" stroke="${b}" stroke-width="1.6"/><path d="M12.5 18.5V11.5H17.5M21 18.5L24 12.5" stroke="${b}" stroke-width="2.2"/><rect x="21.5" y="8" width="6" height="3.5" fill="#F9F6E5"/>${WHEEL(7, 23.5, 3.6)}${WHEEL(25, 23.5, 3.6)}`,
};
const VEH = { wreckracing: ['coupe', '#14284B', '#B3A369'], solar: ['flat', '#F4F4F0', '#14284B'], hytech: ['formula', '#0E0E10', '#C9A85C'],
  gtm: ['formula', '#1A1A1C', '#C8A24A'], baja: ['buggy', '#8E8068', '#C8582A'], ecocar: ['suv', '#8E9396', '#3BB3AC'], kart: ['kart', '#141414', '#B3A369'], gtpd: ['suv', '#101114', '#E0B040'] };
// YJSP rockets (rockets.js): a side view tilted into a climb, in each rocket's livery [body, nose, fins, band].
const RKT = { goldilox: ['#1A2238', '#3B3E44', '#8E9399', '#EDEDEA'], darcy2: ['#F2F2EE', '#A9ADB2', '#151515', '#151515'],
  vespula: ['#1E1F22', '#17181A', '#1C1D20', '#2FAE4A'], felicette: ['#F4F4F1', '#1C1C1E', '#1C1C1E', '#E2B33C'] };
const RKT_ICON = ([b, n, f, k]) => SV(`<g transform="rotate(38 16 16)"><path d="M14.5 25.5L16 31L17.5 25.5Z" fill="#EAAA00"/><path d="M13.5 19L9.5 26H13.5ZM18.5 19L22.5 26H18.5Z" fill="${f}" stroke="#F9F6E5" stroke-opacity=".55" stroke-width=".8"/><path d="M13.5 9.5H18.5V26H13.5Z" fill="${b}" stroke="#F9F6E5" stroke-opacity=".7" stroke-width=".9"/><path d="M13.5 13H18.5V15H13.5Z" fill="${k}"/><path d="M13.5 9.5Q16 1 18.5 9.5Z" fill="${n}" stroke="#F9F6E5" stroke-opacity=".7" stroke-width=".9"/></g>`);
// The flying club's aircraft (planes/plane.js): each type's own, head on (fleet.js icon); one without falls back to this, from above
const AC_ICON = SV('<path d="M16 3.5c1 0 1.4 1.3 1.4 3V12l11.6 1.6v2.6L17.4 16l-.6 8 4 1.6v2l-4.8-.9-4.8.9v-2l4-1.6-.6-8-11.6.2v-2.6L14.6 12V6.5c0-1.7.4-3 1.4-3z" fill="#F9F6E5" stroke="#003057" stroke-width=".9"/>');
const BASE_SLOTS = [['walk', 'Walk'], ['rocket-bike', 'Rocket bike'], ['buzz', 'Buzz'], ['wreck', 'Ramblin\' Wreck'], ['trike', 'Trike']];

const MARKUP = `
<div class="rb-ar"><div class="rb-sweep"></div></div>
<div class="rb-hud">
  <div class="rb-readout rb-panel">
    <div class="rb-k rb-ro-k"><i class="rb-hexi"></i>Position</div>
    <div class="rb-ro-place"><em></em><span></span></div>
    <div class="rb-ro-sub"></div>
    <div class="rb-ro-grid"><div><span class="rb-k">Time · EDT</span><b class="rb-ro-clock">--:--</b></div><div><span class="rb-k">Mode</span><b class="rb-ro-mode">WALK</b></div></div>
    <div class="rb-ro-coords"></div>
    <div class="rb-ro-tele"></div>
  </div>
  <div class="rb-compass"><div class="rb-cmp-win"><div class="rb-cmp-strip"></div></div><div class="rb-cmp-hdg">000°</div></div>
  <div class="rb-scanbar"></div>
  <div class="rb-panels"></div>
  <div class="rb-mini rb-panel" role="button" aria-label="Campus map" title="Campus map (M)"><canvas></canvas><div class="rb-mini-cap"><span><span class="rb-k">M</span> <b>MAP</b></span><span class="rb-mini-r"></span></div></div>
  <div class="rb-prompt rb-panel" role="status"><span class="rb-key">Q</span><span class="rb-prompt-t"></span></div>
  <div class="rb-hotbar" role="toolbar" aria-label="Transport"><div class="rb-hb-name" aria-hidden="true"></div><div class="rb-hb-row"></div></div>
  <div class="rb-ctl" aria-hidden="true"></div>
  <div class="rb-hint">CLICK TO LOOK AROUND</div>
</div>
<div class="rb-banner"><div class="rb-bn-k"></div><div class="rb-bn-row"><i></i><div class="rb-bn-t"></div><i></i></div><div class="rb-bn-s"></div></div>
<div class="rb-toasts" role="status"></div>
<div class="rb-sr" aria-live="polite"></div>
<div class="rb-title">
  <div class="rb-scrim"></div><div class="rb-hexfield"></div>
  <div class="rb-t-main">
    <div class="rb-k"><i class="rb-hexi"></i>33.7747° N · 84.3973° W · Atlanta, Georgia</div>
    <h1 class="rb-wordmark" aria-label="GT Simulator"><b>GT</b> SIMULATOR</h1>
    <div class="rb-t-sub">made by @anikethcheluva</div>
    <div class="rb-menuwrap"><div class="rb-menu rb-panel" data-menu="title">
      <button class="rb-mi go" data-act="play"><span class="rb-mi-i"></span><span class="rb-mi-t">Play</span><span class="rb-mi-x"></span></button>
      <button class="rb-mi" data-act="solo" hidden><span class="rb-mi-i"></span>Personal lobby</button>
      <button class="rb-mi" data-act="restart" hidden><span class="rb-mi-i"></span><span>Start at Tech Green<small></small></span></button>
      <button class="rb-mi" data-act="customize"><span class="rb-mi-i"></span>Customize</button>
      <button class="rb-mi" data-act="settings"><span class="rb-mi-i"></span>Settings</button>
      <button class="rb-mi" data-act="controls"><span class="rb-mi-i"></span>Controls</button>
      <button class="rb-mi" data-act="credits"><span class="rb-mi-i"></span>Credits</button>
      <a class="rb-mi" href="https://forms.gle/U9mmymByerStxT8Z6" target="_blank" rel="noopener"><span class="rb-mi-i"></span>Contribute</a>
    </div><div class="rb-orbit" aria-hidden="true"></div></div>
  </div>
  <div class="rb-tele rb-panel">
    <div class="rb-k"><i class="rb-hexi"></i><span class="rb-tele-k">Flyover</span> <span class="rb-tele-i"></span></div>
    <div class="rb-tele-n"></div><div class="rb-tele-c"></div><div class="rb-tele-f"></div>
    <div class="rb-tele-row"><span class="rb-tele-clock"></span><span>${DATE}</span><span class="rb-tele-alt"></span></div>
    <div class="rb-tele-bar"><i></i></div>
  </div>
</div>
<div class="rb-pause">
  <div class="rb-pause-col">
    <div class="rb-k"><i class="rb-hexi"></i>Session</div>
    <h2 class="rb-h2">Paused</h2>
    <div class="rb-pause-where"><div class="rb-pw-a"></div><div class="rb-pw-b"></div></div>
    <div class="rb-menu rb-panel" data-menu="pause">
      <i class="rb-perch" style="left:60%"><i class="rb-bee" style="--s:27px;transform:rotate(-14deg);--tt:5.2s;--dt:-1.1s"></i></i>
      <i class="rb-perch" style="left:74%"><i class="rb-bee" style="--s:22px;transform:rotate(192deg);--tt:6.1s;--dt:-3.7s"></i></i>
      <i class="rb-perch" style="left:87%"><i class="rb-bee" style="--s:25px;transform:rotate(-172deg);--tt:4.7s;--dt:-2.2s"></i></i>
      <button class="rb-mi" data-act="resume"><span class="rb-mi-i"></span>Resume</button>
      <button class="rb-mi" data-act="log"><span class="rb-mi-i"></span>Logbook<span class="rb-mi-x"></span></button>
      <button class="rb-mi" data-act="multi" hidden><span class="rb-mi-i"></span>Global lobby<span class="rb-mi-x"></span></button>
      <button class="rb-mi" data-act="single" hidden><span class="rb-mi-i"></span>Personal lobby<span class="rb-mi-x"></span></button>
      <button class="rb-mi" data-act="stop"><span class="rb-mi-i"></span><span class="rb-mi-t"></span></button>
      <button class="rb-mi" data-act="noguide"><span class="rb-mi-i"></span>Skip the field guide</button>
      <button class="rb-mi" data-act="customize"><span class="rb-mi-i"></span>Customize</button>
      <button class="rb-mi" data-act="settings"><span class="rb-mi-i"></span>Settings</button>
      <button class="rb-mi" data-act="controls"><span class="rb-mi-i"></span>Controls</button>
      <button class="rb-mi" data-act="unstuck"><span class="rb-mi-i"></span>Back to Tech Green</button>
      <button class="rb-mi" data-act="quit"><span class="rb-mi-i"></span>Quit to title</button>
    </div>
  </div>
</div>
<div class="rb-sheet rb-panel" role="dialog" aria-labelledby="rb-sheet-t">
  <div class="rb-sheet-head"><div><div class="rb-k rb-sheet-k"></div><h2 class="rb-h2 rb-sheet-t" id="rb-sheet-t"></h2></div><button class="rb-btn" data-act="back">Back</button></div>
  <div class="rb-sheet-body"></div>
</div>
<div class="rb-editor">
  <div class="rb-ed rb-panel">
    <div class="rb-ed-head"><div class="rb-k"><i class="rb-hexi"></i>Character</div><h2 class="rb-h2">Customize</h2></div>
    <div class="rb-ed-body"></div>
    <div class="rb-ed-act"><button class="rb-btn" data-act="random">Randomize</button><button class="rb-btn rb-btn-p" data-act="done">Done</button></div>
  </div>
  <div class="rb-ed-hint rb-k">Drag to turn · Esc when done</div>
</div>
<div class="rb-map" role="dialog" aria-label="Campus map">
  <canvas class="rb-map-c" tabindex="0" aria-label="Campus map. Arrow keys pan, plus and minus zoom, Enter picks the place under the cross."></canvas>
  <div class="rb-map-head rb-panel">
    <div><div class="rb-k"><i class="rb-hexi"></i>Campus map</div><div class="rb-map-cur"></div></div>
    <div class="rb-map-btns"><button data-z="in" title="Zoom in">+</button><button data-z="out" title="Zoom out">−</button><button data-z="me" title="Centre on you">ME</button><button data-z="close" title="Close (M)">CLOSE</button></div>
  </div>
  <div class="rb-map-legend rb-panel">
    <div class="p"><i style="--c:#EAAA00" class="h"></i>Landmark</div><div class="p"><i style="--c:${PIN.collect}" class="d"></i>Collectible</div><div class="p"><i style="--c:${PIN.game}" class="o"></i>Minigame</div><div class="p"><i style="--c:${PIN.station};width:11px;height:11px;clip-path:polygon(0 0,100% 0,100% 100%,62% 100%,62% 42%,82% 42%,82% 20%,18% 20%,18% 42%,38% 42%,38% 100%,0 100%)"></i>MARTA</div><div class="p"><i style="--c:${PIN.streetcar}" class="l"></i>Streetcar</div><div class="p rb-lg-mp"><i style="--c:#ffffff" class="t"></i>Player</div>
    <div><i style="--c:${MAP_COL.landmark}"></i>Landmark building</div><div><i style="--c:${MAP_COL.greek}"></i>Greek house</div>
    <div><i style="--c:${MAP_COL.campusBld}"></i>Georgia Tech building</div><div><i style="--c:${MAP_COL.campus}" class="l"></i>Campus boundary</div>
  </div>
  <div class="rb-map-tip"></div>
  <div class="rb-map-card rb-panel" hidden><div class="rb-k"></div><button class="rb-x" data-card="close" aria-label="Close">✕</button><h2></h2><p></p><div class="rb-map-d"></div>
    <div class="rb-map-go"><button class="rb-btn rb-btn-p" data-card="pin"></button><button class="rb-btn" data-card="travel">Travel</button></div></div>
</div>
<div class="rb-log rb-inv">
  <div class="rb-inv-box rb-panel" role="dialog" aria-modal="true" aria-label="Logbook">
    <div class="rb-inv-head"><div><div class="rb-k"><i class="rb-hexi"></i>Record</div><h2 class="rb-h2">Logbook</h2></div><b class="rb-inv-n"></b><button class="rb-btn" data-log="close">Close</button></div>
    <div class="rb-log-b"></div>
  </div>
</div>
<div class="rb-inv rb-gar">
  <div class="rb-inv-box rb-panel" role="dialog" aria-modal="true" aria-label="Inventory">
    <div class="rb-inv-head"><div><div class="rb-k"><i class="rb-hexi"></i>Garage</div><h2 class="rb-h2">Inventory</h2></div><b class="rb-inv-n"></b><button class="rb-btn" data-inv="close">Close</button></div>
    <div class="rb-inv-grid"></div>
    <div class="rb-k">Hotbar</div>
    <div class="rb-inv-bar"></div>
    <div class="rb-inv-info" aria-live="polite"></div>
  </div>
</div>
<div class="rb-res">
  <div class="rb-res-box rb-panel" role="dialog" aria-labelledby="rb-res-t">
    <div class="rb-k"><i class="rb-hexi"></i><span class="rb-res-k"></span></div>
    <div class="rb-res-top"><div><h2 class="rb-res-t" id="rb-res-t"></h2><div class="rb-res-v"></div></div><div class="rb-res-m"><i></i><b></b></div></div>
    <div class="rb-res-n"></div>
    <dl class="rb-res-l"></dl>
    <div class="rb-res-act"></div>
  </div>
</div>
<div class="rb-modal"><div class="rb-modal-box rb-panel" role="dialog" aria-modal="true" aria-labelledby="rb-modal-t"><div class="rb-k"><i class="rb-hexi"></i>Decision</div><h2 class="rb-h2 rb-modal-t" id="rb-modal-t"></h2><div class="rb-menu rb-modal-m"></div></div></div>
`;

function loadCss() {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  document.fonts?.load?.('600 13px "RB Mono"').catch(() => {});
}

// Honeycomb tile (pointy-top hexes) as a CSS variable for panels and the title.
function setHexVars() {
  const r = 9, w = r * Math.sqrt(3), h = r * 3;
  const hex = (cx, cy) => `M${cx},${cy - r}L${cx + w / 2},${cy - r / 2}L${cx + w / 2},${cy + r / 2}L${cx},${cy + r}L${cx - w / 2},${cy + r / 2}L${cx - w / 2},${cy - r / 2}Z`;
  const d = [hex(0, 0), hex(w, 0), hex(0, h), hex(w, h), hex(w / 2, h / 2)].join('');
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'><path d='${d}' fill='none' stroke='#B3A369' stroke-width='1'/></svg>`;
  const s = document.documentElement.style;
  s.setProperty('--rb-hex', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  s.setProperty('--rb-hex-size', `${w.toFixed(3)}px ${h}px`);
}

const S3 = Math.sqrt(3);
const hexD = (cx, cy, r) => { const w = (r * S3) / 2; return `M${cx.toFixed(2)},${(cy - r).toFixed(2)}l${w.toFixed(2)},${r / 2}v${r}l${(-w).toFixed(2)},${r / 2}l${(-w).toFixed(2)},${-r / 2}v${-r}z`; };
const svgUrl = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// The title's corner comb (top-right, capped and honey cells in the corner, empty walls fading out) and the wipe's
// capped leading edge. Static SVGs built once.
function setCombVar() {
  const W = 640, H = 460, r = 22, cw = r * S3;
  let walls = '', honey = '', caps = '';
  for (let row = -1; row < H / (r * 1.5) + 1; row++) for (let col = -1; col < W / cw + 1; col++) {
    const x = (col + (row & 1 ? 0.5 : 0)) * cw, y = row * 1.5 * r, d = Math.hypot((W - x) / W, y / H) + (hash(col, row) - 0.5) * 0.14;
    if (d > 0.9) continue;
    const inner = hexD(x, y, r * 0.8);
    walls += hexD(x, y, r);
    if (d < 0.14 && hash(row, col) > 0.15) caps += inner;
    else if ((d < 0.26 && hash(col + 3, row) > 0.3) || hash(col + 7, row) > 0.96) honey += inner;
  }
  const s = document.documentElement.style;
  s.setProperty('--rb-comb', svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${W} ${H}'><defs><linearGradient id='c' x1='0' y1='0' x2='.6' y2='1'><stop offset='0' stop-color='#E6DAA6'/><stop offset='.55' stop-color='#B9A96B'/><stop offset='1' stop-color='#857437'/></linearGradient></defs><path d='${walls}' fill='#001d38' fill-opacity='.35' stroke='#B3A369' stroke-opacity='.5' stroke-width='1.6'/><path d='${honey}' fill='#EAAA00' fill-opacity='.85'/><path d='${caps}' fill='url(#c)' fill-opacity='.85'/></svg>`));
  s.setProperty('--rb-wipe-edge', svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='68' height='78'><defs><linearGradient id='h' x1='0' y1='0' x2='.6' y2='1'><stop offset='0' stop-color='#FFE27D'/><stop offset='.55' stop-color='#EAAA00'/><stop offset='1' stop-color='#A97400'/></linearGradient></defs><path d='${hexD(22.5, 0, 26) + hexD(22.5, 78, 26)}' fill='url(#h)' stroke='#001a33' stroke-width='3'/><path d='${hexD(45, 39, 26)}' fill='#C9BB82' stroke='#001a33' stroke-width='3'/><path d='${hexD(45, 39, 14)}' fill='none' stroke='#F9F6E5' stroke-opacity='.45' stroke-width='2'/></svg>`));
}

const ss = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (t * 6 - 15) + 10));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const pad2 = (n) => String(n).padStart(2, '0');
const fmtDist = (m) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);
const pretty = (k) => String(k).replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());
const colorOf = (v) => (typeof v === 'number' ? `#${(v >>> 0).toString(16).padStart(6, '0').slice(-6)}` : typeof v === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) ? v : null);
const same = (a, b) => a === b || String(a) === String(b) || (a && typeof a === 'object' && JSON.stringify(a) === JSON.stringify(b));

export async function init(ctx) {
  const { THREE, input, camera } = ctx;
  loadCss();
  setHexVars();
  setCombVar();

  const host = ctx.ui.root || document.getElementById('ui');
  host.replaceChildren();   // the core's unstyled stand-ins
  const root = document.createElement('div');
  root.className = 'rb-root';
  root.innerHTML = MARKUP;
  root.dataset.state = ctx.state;
  root.dataset.mode = ctx.avatar.mode;
  host.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; };
  const live = $('.rb-sr');   // read out: banners, what Tech Scan sees
  const setText = (e, s) => { if (e._t !== s) { e._t = s; e.textContent = s; } };
  const touch = () => ctx.isTouch || input.state.touch;
  const phoneish = () => matchMedia('(max-width: 760px), (max-height: 520px)').matches;
  root.classList.toggle('rb-touchui', !!touch());
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') root.classList.add('rb-touchui'); }, { capture: true, passive: true });
  const _v = new THREE.Vector3(), _dir = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Vector3(), _l = new THREE.Vector3(), _m = new THREE.Vector3();
  const _box = new THREE.Box3();
  let vw = innerWidth, vh = innerHeight;

  // ---------------------------------------------------------------- sound: tiny synthesised blips
  const tone = (o) => { try { ctx.audio.tone(o); } catch {} };
  const sfx = {
    hover: () => tone({ type: 'square', f: 2300, dur: 0.022, gain: 0.01 }),
    tick: () => tone({ type: 'sine', f: 1480, dur: 0.05, gain: 0.03 }),
    select: () => { tone({ type: 'triangle', f: 660, f1: 990, dur: 0.08, gain: 0.05 }); tone({ type: 'sine', f: 1320, dur: 0.12, gain: 0.03, at: 0.06 }); },
    back: () => tone({ type: 'triangle', f: 740, f1: 440, dur: 0.1, gain: 0.045 }),
    open: () => tone({ type: 'triangle', f: 520, f1: 820, dur: 0.12, gain: 0.04 }),
    banner: () => { tone({ type: 'sine', f: 587, dur: 0.32, gain: 0.035 }); tone({ type: 'sine', f: 880, dur: 0.45, gain: 0.03, at: 0.09 }); },
    scanOn: () => tone({ type: 'sawtooth', f: 240, f1: 1900, dur: 0.3, gain: 0.02 }),
    scanOff: () => tone({ type: 'sawtooth', f: 1500, f1: 260, dur: 0.18, gain: 0.016 }),
  };
  let lastHover = null;
  root.addEventListener('pointerover', (e) => {
    const b = e.target.closest?.('button');
    if (b && b !== lastHover && e.pointerType === 'mouse') sfx.hover();
    lastHover = b;
  });

  // ---------------------------------------------------------------- settings (persisted)
  const S = Object.assign({ speed: 'normal', sens: 1, invertY: false, volume: 0.8, ambience: 1, hud: 'auto', compact: false, keys: true, stops: true, arrows: 'look', motion: 'system', btn: 'normal', hand: 'right' }, ctx.save.get('settings', null) || {});
  function applySettings() {
    input.state.sensitivity = +S.sens || 1;
    input.state.invertY = !!S.invertY;
    ctx.audio.setVolume(clamp(+S.volume, 0, 1));
    ctx.audio.setAmbience(clamp(+S.ambience, 0, 1));
    ctx.clock.paused = S.speed === 'paused';
    ctx.clock.speed = SPEEDS[S.speed] || SPEEDS.normal;
    root.classList.toggle('rb-rm', reduced());
    root.classList.toggle('rb-ctl-on', !!S.keys);
    input.state.haptics = !reduced();
    input.state.lefty = S.hand === 'left';
    document.documentElement.classList.toggle('rb-lefty', S.hand === 'left');   // the buttons live outside the root
    document.documentElement.style.setProperty('--bk', { small: 0.86, large: 1.16 }[S.btn] || 1);
    arrowMode(ctx.avatar.mode);
  }
  const rmq = matchMedia('(prefers-reduced-motion: reduce)'), reduced = () => S.motion === 'reduced' || (S.motion !== 'full' && rmq.matches);
  const arrowMode = (mode) => { input.state.arrowLook = S.arrows !== 'move' && (mode === 'walk' || mode === 'buzz'); input.state.runLock = mode === 'walk'; };   // vehicles steer with them
  rmq.addEventListener('change', applySettings);
  ctx.on('modeChange', ({ to }) => arrowMode(to));
  applySettings();
  // HUD size: --ui on the root, 1 to 1.5 (style.js zooms the HUD boxes and menus by it). Never so big that the top row
  // (readout, compass, panels) runs into itself or the pause menu leaves the screen; touch keeps 1.
  let miniSized = false, orbitKey = '', uiK = 1;
  const safe = { t: 0, r: 0, b: 0, l: 0 };   // px taken by a notch, a camera hole or the home bar
  function measureSafe() { const cs = getComputedStyle(root); for (const k in safe) safe[k] = parseFloat(cs.getPropertyValue(`--sa${k}`)) || 0; }
  function applyHud() {
    const z = touch() ? 1 : clamp(S.hud === 'auto' ? Math.min(vh / 864, vw / 1280, 1.5) : +S.hud || 1, 1, Math.max(1, Math.min(vw / 960, vh / 540)));
    uiK = z;
    measureSafe();
    root.style.setProperty('--ui', z.toFixed(3));
    root.classList.toggle('rb-compact', !!S.compact);
    miniSized = false;
    if (ctx.state === 'title') requestAnimationFrame(buildOrbit);
  }
  applyHud();
  const saveSettings = () => ctx.save.set('settings', S);

  // ---------------------------------------------------------------- places, map art
  let places = createPlaces(ctx);
  const mkArt = (world = ctx.world) => createMapArt(world, (id) => ctx.suppress.has(id) && !ctx.minorIds?.has(id), (b) => b.campus && !!greekLetters(b.name), ctx.anchors.beltline?.lines || [], ctx.lean ? 0.66 : 1);   // (phones: 92 css px at 2x for 280 m)
  let art = mkArt();
  ctx.on('ready', () => {
    if (ctx.anchors.beltline?.lines) { art.free(); art = mkArt(); }   // landmarks build after this module
    restoreSpot();
    const pin = ctx.save.get('pin', null);
    if (pin && !ctx.params.has('snap') && Number.isFinite(pin.x) && Number.isFinite(pin.z)) setPin(pin);
    if (ctx.state === 'title') titleMenu();
  });
  let lmReady = false, streets = [], streetLabels = [];
  const regions = [];   // the numbers of those that are in
  const inRect = (x, z) => regions.some((n) => inside(RECTS[n], x, z));
  const breath = () => new Promise((r) => { setTimeout(r, 30); });
  ctx.on('region', async ({ world, n }) => {   // a region in detail has come in: its places and street names, no gold pins or banners
    await breath();
    art.free(); art = mkArt(world);
    await breath();
    const W2 = Object.assign(Object.create(ctx.world), world, { byId: new Map([...ctx.world.byId, ...world.buildings.map((b) => [b.id, b])]) });
    places = createPlaces(Object.assign(Object.create(ctx), { world: W2 }));
    await breath();
    regions.push(n);
    if (regions.includes(0)) places.list.push({ type: 'box', name: 'Downtown', kind: 'district', important: true, sub: 'Atlanta, Georgia', facts: null, minx: -500, minz: 800, maxx: 1400, maxz: 2640, area: 1900 * 1840, cx: 620, cz: 2000 });
    streets = world.roads.filter((r) => r.name && !r.low && !r.tunnel && /^(primary|secondary|tertiary|residential|unclassified|living_street|pedestrian|trunk)$/.test(r.kind) && inRect(r.pts[0], r.pts[1]))
      .map((r) => ({ id: r.id, p: r.pts, hw: r.width / 2 + 5, t: shortStreet(r.name) }));
    // One name on the map for every 600 m of a street, in the middle of its longest straight pieces.
    const at = [];
    for (const { p, t } of streets) for (let i = 0; i + 3 < p.length; i += 2) at.push([Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]), (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2, t.replace(/ (NW|NE|SW|SE)$/, '')]);
    streetLabels = [];
    for (const [l, x, z, t] of at.sort((a, b) => b[0] - a[0])) if (l > 25 && !streetLabels.some((q) => q.t === t && Math.hypot(q.x - x, q.z - z) < 600)) streetLabels.push({ x, z, t, pri: 5, min: 1.3, f: 'b' });
    lastImp = -1; lmReady = false;
    if (ctx.state === 'play') ensureLandmarks();
  });
  const shortStreet = (n) => n.replace(/\b(Northwest|Northeast|Southwest|Southeast|Street|Avenue|Drive|Boulevard|Place|International|Junior)\b/g, (w) => ({ Northwest: 'NW', Northeast: 'NE', Southwest: 'SW', Southeast: 'SE', Street: 'St', Avenue: 'Ave', Drive: 'Dr', Boulevard: 'Blvd', Place: 'Pl', International: 'Intl', Junior: 'Jr' })[w]);
  function streetAt({ x, y, z }, on = false) {   // the street under (x, z), by name; '' off the streets and outside the regions. on: its lanes alone, not one above or below
    let best = 1e9, name = '';
    if (inRect(x, z)) for (const { id, p, hw, t } of streets) for (let i = 0; i + 3 < p.length; i += 2) {
      const ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(x - ax - dx * k, z - az - dz * k);
      if (d < hw - (on ? 4.5 : 0) && d < best && !(on && Math.abs(ctx.ground.roadAt(id, x, z) - (y ?? NaN)) > 2)) { best = d; name = t; }
    }
    return name;
  }
  function ensureLandmarks() {
    if (lmReady) return;
    lmReady = true;
    places.addLandmarks();
    // Only the important landmarks and the campus itself get arrival banners (districts only name the place line, placeTick).
    for (const p of places.list) if (p.kind === 'landmark' || p.kind === 'area') p.important = IMPORTANT.has(p.lm) || (p.kind === 'area' && p.name === 'Russ Chandler Stadium');   // the ballpark's own banner: the landmark outline misses the field
    buildScanTargets();
  }
  const markerColor = (c) => colorOf(c) || (typeof c === 'string' ? c : '#EAAA00');

  // ---------------------------------------------------------------- state, overlays, menus
  let overlay = null;     // 'map' | 'modal' while the world is paused under them
  let sheetName = null, sheetFrom = null;
  let pausedAt = -1, forceBanner = true, mapReturn = 'play', modal = null;
  let editorFrom = 'title';
  const focusFirst = (sel) => { if (touch()) return; const b = root.querySelector(sel); if (b) b.focus({ preventScroll: true }); };
  const typing = () => !!document.activeElement?.matches('input, textarea, .rb-mp *');   // a name, or anywhere in the chat
  const updateHint = () => root.classList.toggle('rb-unlocked', ctx.state === 'play' && !touch() && !input.state.locked && !overlay);
  // The results card frees the mouse while the world keeps running: main.js (which listens after this one) must not pause.
  document.addEventListener('pointerlockchange', (e) => { if (res) { if (document.pointerLockElement) closeResults(null); else e.stopImmediatePropagation(); } updateHint(); });   // clicking the view again closes it

  ctx.on('state', ({ from, to }) => {
    ensureLandmarks();
    root.dataset.state = to;
    if (to === 'pause') pausedAt = ctx.frame;
    if (from === 'play') closeResults(null);
    if (to === 'play' && modal) { const md = modal; modal = null; delete root.dataset.modal; md.resolve(null); }   // a party round starts under an open question
    if (to !== 'pause' && overlay) { if (overlay === 'map') fm.close(); if (overlay === 'inv') invReset(); overlay = null; delete root.dataset.overlay; }
    if (to === 'play') {
      closeSheet(false);
      if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
      ctx.canvas.focus?.({ preventScroll: true });
      if (from === 'title' || from === 'loading' || from === 'editor') forceBanner = true;
      miniSized = false;
    } else if (scan.on) setScan(false);
    if (from === 'play') { noteSpot(); saveSpot(); }
    if (to === 'title') { closeSheet(false); titleMenu(); teleDirty = true; buildOrbit(); focusFirst('[data-menu="title"] .go'); }
    if (to === 'pause' && !overlay) { pauseMenu(); pauseTick(); focusFirst('[data-menu="pause"] .rb-mi'); }
    if (to === 'editor') enterEditor(from);
    updateHint();
  });

  // Menu rows come and go (Quit <activity>, Continue ...): number the visible ones.
  function numberMenu(name) {
    root.querySelectorAll(`[data-menu="${name}"] .rb-mi:not([hidden]) .rb-mi-i`).forEach((e, i) => setText(e, pad2(i + 1)));
  }
  const row = (act) => $(`.rb-mi[data-act="${act}"]`);
  function pauseMenu() {
    const a = ctx.activity;
    row('stop').hidden = !a;
    row('unstuck').hidden = !!a || !canTravel();
    row('noguide').hidden = !guideOn();
    const t = logTotal(logRows());
    setText(row('log').querySelector('.rb-mi-x'), `${t[0]}/${t[1]}`);
    modeRows();
    numberMenu('pause');
  }
  function titleMenu() {
    const at = resumePlace();
    const mp = !!ctx.multiplayer;
    setText($('[data-act="play"] .rb-mi-t'), mp ? 'Global lobby' : at ? 'Continue' : 'Play');
    setText($('[data-act="play"] .rb-mi-x'), mp ? '' : at || '');
    row('restart').hidden = !at;
    setText($('[data-act="restart"] small'), mp && at ? `Instead of ${at}` : '');
    modeRows();
    numberMenu('title');
  }

  // ---------------------------------------------------------------- multiplayer or single player (ctx.multiplayer.mode; its
  // states are in session.js). Missing where there is no server: then 'Play' is all there is.
  function modeRows() {
    const mp = ctx.multiplayer?.mode, play = row('play'), solo = row('solo'), multi = row('multi'), single = row('single');
    if (!mp) return;
    const here = /^(joining|online|lost)$/.test(mp.state), n = mp.online ? `${mp.online} online` : '', first = mp.full || mp.solo;
    solo.hidden = multi.hidden = single.hidden = false;
    play.classList.toggle('go', !first); solo.classList.toggle('go', first);   // what was played last, or all there is
    setText(play.querySelector('.rb-mi-x'), mp.full ? 'full' : n);
    setText(multi.querySelector('.rb-mi-x'), mp.full ? 'full' : { online: n || 'Online', lost: 'Reconnecting…', joining: 'Connecting…', old: 'Refresh the page' }[mp.state] || n);
    setText(single.querySelector('.rb-mi-x'), here ? '' : 'Playing');
    multi.classList.toggle('here', here); single.classList.toggle('here', !here);
    for (const [b, other] of [[play, solo], [multi, single]]) {
      const held = mp.full && document.activeElement === b;
      b.disabled = mp.full;
      if (held) other.focus({ preventScroll: true });
    }
  }
  ctx.on('mp:mode', modeRows);
  ctx.on('mp:open', () => { if (ctx.state !== 'play' || modal || overlay) return; ctx.setState('pause'); focusFirst('[data-menu="pause"] .rb-mi[data-act="multi"]:enabled, [data-menu="pause"] .rb-mi[data-act="single"]'); });

  // ---------------------------------------------------------------- the player's place: travel with a fade, hold R for
  // Tech Green, and the last spot outdoors kept in the save 'pos' for 'Continue' on the title
  const GREEN = { x: 0, z: 0, yaw: Math.PI / 2 };
  const canTravel = () => ctx.avatar.mode === 'walk' || ctx.avatar.mode === 'rocket-bike' || ctx.avatar.mode === 'buzz';
  function teleport(x, z, yaw, y) {
    const A = ctx.avatar;
    A.pos.set(x, ctx.collide.groundAt(x, z, y), z); A.vel.set(0, 0, 0);
    A.yaw = A.camYaw = yaw; A.camPitch = -0.15;
    ctx.emit('teleport', { x, z });
  }
  let fadeEl = null;
  function travel(x, z, yaw, then, y) {
    if (fadeEl) return;
    const f = fadeEl = el('div', 'rb-fade', root);
    f.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, fill: 'forwards' });
    setTimeout(() => {
      teleport(x, z, yaw, y);
      then();
      let n = 0;   // (phones: until the new place is all there; what it wants is known after a frame)
      const out = () => { if (n++ < 2 || ctx.holding?.()) { requestAnimationFrame(out); return; }
        f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).onfinish = () => { f.remove(); fadeEl = null; }; };
      out();
    }, 230);
  }
  const toGreen = () => travel(GREEN.x, GREEN.z, GREEN.yaw, () => { forceBanner = true; ctx.ui.toast('Back at Tech Green'); });
  let holdR = 0;   // seconds R has been held; -1 once it has worked, until R is let go
  function resetHold(dt) {   // per frame in play; vehicles and the trike keep their own tap reset
    if (!input.held('reset') || !canTravel()) { if (holdR > 0) showPrompt(); holdR = 0; return; }
    if (holdR < 0) return;
    const stay = ctx.activity && (!ctx.inside || ctx.area);   // a game, or the airport (its rooms too): quit it first
    if (!holdR && !stay) showPrompt('Hold · return to Tech Green', 'R', true);
    holdR += dt;
    if (holdR < 0.8) return;
    holdR = -1;
    showPrompt();
    if (stay) ctx.ui.toast(ctx.activity.why || `Quit ${ctx.activity.name} from the pause menu first`); else toGreen();
  }
  let spot = null;   // the last place to stand outdoors: indoors this is the door you came through
  function noteSpot() {
    const A = ctx.avatar, p = A.pos;
    if (A.mode === 'walk' && A.grounded && !ctx.inside) spot = { x: +p.x.toFixed(1), y: +p.y.toFixed(1), z: +p.z.toFixed(1), yaw: +A.camYaw.toFixed(2) };
  }
  const saveSpot = () => { if (spot) ctx.save.set('pos', spot); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveSpot(); });
  function resumePlace() {   // the name of where 'Continue' would put you, '' at Tech Green
    const p = ctx.avatar.pos;
    if (Math.hypot(p.x - GREEN.x, p.z - GREEN.z) < 40) return '';
    if (ctx.area) return 'Hartsfield-Jackson Airport';
    places.query(p.x, p.z);
    return places.best >= 0 ? places.list[places.best].name : 'Atlanta';
  }
  function restoreSpot() {   // once the world is built; never when the address says where to start
    const s = ctx.save.get('pos', null), T = ctx.terrain, P = ctx.params;
    if (!s || ['spawn', 'snap', 'play', 'cam', 'inside'].some((k) => P.has(k)) || ![s.x, s.y, s.z, s.yaw].every(Number.isFinite)) return;
    if (s.x < T.x0 + 20 || s.x > T.xMax - 20 || s.z < T.z0 + 20 || s.z > T.zMax - 20) return;
    _v.set(s.x, ctx.collide.groundAt(s.x, s.z, s.y + 0.6), s.z);
    ctx.collide.resolve(_v, 0.35, 1.75);
    teleport(_v.x, _v.z, s.yaw, _v.y + 0.6);
    // Saved on one of downtown's decks, which come in later: up to it when they do, if you still stand there.
    const x = _v.x, z = _v.z;
    ctx.on('region', () => {
      const p = ctx.avatar.pos;
      if (ctx.inside || Math.hypot(p.x - x, p.z - z) > 3) return;
      p.y = ctx.collide.groundAt(p.x, p.z, s.y + 0.6);
    });
  }

  // The title's lazy swarm: bees on ellipses around the menu (outside its corners on desktop; under its glass anyway),
  // built once from the menu's size, CSS-animated, stopped by display:none outside the title.
  function buildOrbit() {
    const box = $('.rb-orbit'), menu = $('[data-menu="title"]');
    const phone = phoneish(), w = menu.offsetWidth || 300, h = menu.offsetHeight || 240, key = `${phone}|${w}|${h}`;
    if (!w || key === orbitKey) return;
    orbitKey = key;
    let html = '';
    for (let i = 0, n = phone ? 6 : 16; i < n; i++) {
      const T = 11 + hash(i, 1) * 7, ph = hash(i, 2);
      const rx = phone ? w / 2 + 24 + hash(i, 3) * 14 : w * 0.71 + hash(i, 3) * 40, ry = phone ? h / 2 + 20 + hash(i, 4) * 20 : h / 2 + 6 + hash(i, 4) * 18;
      const dx = -ph * T, dy = -((ph + 0.75) % 1) * T, dh = -((ph + 0.25) % 1) * T, sz = 20 + hash(i, 5) * 12;
      html += `<i class="o" style="--T:${T.toFixed(2)}s;--rx:${rx.toFixed(0)}px;--dx:${dx.toFixed(2)}s"><i style="--ry:${ry.toFixed(0)}px;--dy:${dy.toFixed(2)}s"><i style="--dh:${dh.toFixed(2)}s"><i style="--tb:${(1 + hash(i, 6) * 0.9).toFixed(2)}s;--db:-${(hash(i, 7) * 2).toFixed(2)}s"><i class="rb-bee" style="--s:${sz.toFixed(1)}px;--fd:-${(hash(i, 8) * 0.066).toFixed(3)}s"></i></i></i></i></i>`;
    }
    box.innerHTML = html;
  }
  if (ctx.state === 'title') requestAnimationFrame(buildOrbit);
  ctx.on('resize', () => { if (ctx.state === 'title') buildOrbit(); });

  // Buzz transform flourish: a one-shot burst of 12 bees and a fading cell (the ring only under reduced motion).
  ctx.on('modeChange', ({ to }) => {
    if (to !== 'buzz' || ctx.state !== 'play') return;
    const b = el('div', 'rb-swarmburst', root);
    let html = '<b></b>';
    for (let i = 0; i < 12; i++) {
      const a = i * 30 + (hash(i, 21) - 0.5) * 20, r = 240 + hash(i, 22) * 180;
      html += `<i style="transform:rotate(${a.toFixed(0)}deg)"><i style="--r:${r.toFixed(0)}px;animation-delay:${Math.round(hash(i, 23) * 60)}ms"><i class="rb-bee" style="--s:${(24 + hash(i, 24) * 10).toFixed(0)}px;--fd:-${(hash(i, 25) * 0.066).toFixed(3)}s"></i></i></i>`;
    }
    b.innerHTML = html;
    setTimeout(() => b.remove(), 800);
    sfx.banner();
  });

  function startPlay() { sfx.select(); ctx.setState('play'); input.requestLock(); }
  // Title -> play: the swarm drags a comb sheet across; the state flips at 450 ms under full cover. Sound and pointer
  // lock are asked for synchronously, inside the click (user activation). A second click, tap or Enter skips.
  let wipe = null;
  function wipeToPlay() {
    if (wipe) return;
    sfx.select(); if (!ctx.welcome?.due) input.requestLock();   // the welcome pages want the mouse
    const n = phoneish() ? 16 : 30;
    let bees = '';
    for (let i = 0; i < n; i++) {
      const lead = i % 3 !== 2, top = hash(i, 11) * 100, s = 30 + hash(i, 12) * 40, off = (hash(i, 13) - 0.5) * 90;
      bees += `<i class="${lead ? 'l' : ''}" style="${lead ? 'right' : 'left'}:${((lead ? -20 : -10) + off).toFixed(0)}px;top:${top.toFixed(1)}%"><i style="--tb:${(0.7 + hash(i, 14) * 0.6).toFixed(2)}s;--db:-${hash(i, 15).toFixed(2)}s;--sl:${(60 + hash(i, 18) * 90).toFixed(0)}px"><i class="rb-bee" style="--s:${s.toFixed(0)}px;transform:rotate(${((hash(i, 16) - 0.5) * 40).toFixed(0)}deg);--fd:-${(hash(i, 17) * 0.066).toFixed(3)}s"></i></i></i>`;
    }
    const w = el('div', 'rb-wipe', root);
    w.innerHTML = `<div class="rb-wipe-c">${bees}</div>`;
    const flip = () => { if (ctx.state === 'title') ctx.setState('play'); };
    const skip = (e) => { if (e.type === 'keydown' && !/^(Enter|NumpadEnter|Space)$/.test(e.code)) return; flip(); end(); };
    const end = () => {
      clearTimeout(t1); clearTimeout(t2); clearTimeout(t0);
      removeEventListener('pointerdown', skip, true); removeEventListener('keydown', skip, true);
      w.remove(); wipe = null;
    };
    const t0 = setTimeout(() => { addEventListener('pointerdown', skip, true); addEventListener('keydown', skip, true); }, 0);
    const t1 = setTimeout(flip, 450), t2 = setTimeout(end, 950);
    wipe = w;
  }
  function openSheet(name, from) {
    sheetName = name; sheetFrom = from || null;
    root.dataset.sheet = name;
    const body = $('.rb-sheet-body');
    body.textContent = '';
    root.querySelectorAll('.rb-mi.sel').forEach((b) => b.classList.remove('sel'));
    if (from) from.classList.add('sel');
    const [k, t] = { settings: ['System', 'Settings'], controls: ['Reference', 'Controls'], credits: ['About', 'Credits'] }[name];
    setText($('.rb-sheet-k'), k); setText($('.rb-sheet-t'), t);
    if (name === 'settings') buildSettings(body);
    else if (name === 'controls') buildControls(body);
    else buildCredits(body);
    body.scrollTop = 0;
    focusFirst('.rb-sheet [data-act="back"]');
  }
  function closeSheet(sound = true) {
    if (!sheetName) return;
    sheetName = null;
    delete root.dataset.sheet;
    root.querySelectorAll('.rb-mi.sel').forEach((b) => b.classList.remove('sel'));
    if (sound) sfx.back();
    if (sheetFrom && !touch()) sheetFrom.focus({ preventScroll: true });
    sheetFrom = null;
  }

  // ---------------------------------------------------------------- transport hotbar (bottom centre; 1-9, 0 pick a slot)
  const hbRow = $('.rb-hb-row'), hbName = $('.rb-hb-name');
  const slotsEl = () => hbRow.querySelectorAll('[data-transport]');
  let nameT = 0;
  function showName(b, ms) {   // the name label above the bar: on hover / focus, and for a moment after a change
    clearTimeout(nameT);
    if (!b) { hbName.classList.remove('on'); return; }
    setText(hbName, b.dataset.name);
    hbName.classList.add('on');
    if (ms) nameT = setTimeout(() => hbName.classList.remove('on'), ms);
  }
  // The bar is 10 saved slots (save key 'hotbar': mode ids or null), arranged in the inventory (E, below). What the player
  // owns comes from the base list and the two garages' got sets, so only the layout is saved.
  const BASE_INFO = { walk: 'On foot · Shift sprints', 'rocket-bike': 'Hop on anywhere', buzz: 'Fly as Buzz · Walk lands',
    wreck: '1930 Ford Model A · comes to where you are', trike: 'Mini 500 trike · comes to where you are' };
  function items() {   // id -> { name, icon, group (0 transport, 1 cars, 2 rockets, 3 flying club), owned, info, hint }
    const m = new Map(), tv = ctx.teamVehicles, rk = ctx.rockets;
    for (const [id, name] of BASE_SLOTS) m.set(id, { name, icon: ICON[id], group: 0, owned: true, info: BASE_INFO[id] });
    if (tv) for (const d of [...tv.list, ...tv.fleet]) {
      const [k, a, b] = VEH[d.key] || ['coupe', '#B3A369', '#F9F6E5'];
      m.set(`veh:${d.key}`, { name: `${d.team} ${d.short}`, icon: SV(VEH_SHAPE[k](a, b)), group: d.fleet ? 0 : 1, owned: (d.fleet ? tv.fleetGot : tv.got).has(d.key), info: d.sub || d.name,
        hint: d.fleet ? 'Collect it at the GT Police lot, 10th Street and Hemphill Avenue' : 'Collect it at the Student Competition Center on 14th Street' });
    }
    if (rk) for (const r of rk.list) {
      m.set(`rocket:${r.id}`, { name: `YJSP ${r.name}`, icon: RKT_ICON(RKT[r.id] || RKT.darcy2), group: 2, owned: rk.got.has(r.id),
        info: `Lift-off at ${r.g.toFixed(1)} g · Burns ${Math.round(r.burn)} s`, hint: 'Collect it at its plaque outside Montgomery Knight' });
    }
    const pl = planesHere(ctx);   // once added in the hangar, and only at the airport (the save: this runs before plane.js hears of it)
    for (const p of FLEET) if (pl.includes(p.id)) m.set(`plane:${p.id}`, { name: p.tail, icon: p.icon ? SV(p.icon) : AC_ICON, group: 3, owned: true, info: `${p.name} · ${p.tail}` });
    return m;
  }
  let bar = Array(10).fill(null), itemsNow = items();
  // Run again on 'ready' (the garages load after this module). Without a save: today's order (base, cars, rockets), first 10.
  // Ids not owned and duplicates drop out; walk always comes back. Aircraft away from the airport leave no gap: the slots after
  // them move up.
  function loadBar() {
    itemsNow = items();
    const saved = ctx.save.get('hotbar', null), seen = new Set(), away = (id) => /^plane:/.test(id) && !itemsNow.get(id)?.owned;
    const src = Array.isArray(saved) ? saved.filter((id) => !away(id)) : [...itemsNow.keys()].filter((id) => itemsNow.get(id).owned);
    bar = Array.from({ length: 10 }, (_, i) => { const id = src[i]; if (!itemsNow.get(id)?.owned || seen.has(id)) return null; seen.add(id); return id; });
    if (!seen.has('walk')) { const i = bar.indexOf(null); bar[i < 0 ? 0 : i] = 'walk'; }
  }
  const saveBar = () => ctx.save.set('hotbar', bar);
  function renderHotbar() {
    itemsNow = items();
    const it = itemsNow, n = bar.findLastIndex(Boolean) + 1;
    let have = 0;
    for (const v of it.values()) if (v.owned) have++;
    hbRow.innerHTML = bar.slice(0, n).map((id, i) => {
      const v = id && it.get(id), k = (i + 1) % 10;
      return v ? `<button type="button" class="rb-slot" data-transport="${id}" data-name="${v.name}" aria-label="${v.name}, key ${k}" aria-pressed="false"><i>${k}</i>${v.icon}</button>`
        : `<span class="rb-slot empty" aria-hidden="true"><i>${k}</i></span>`;
    }).join('')
      + `<button type="button" class="rb-hb-gar" data-act="inv" title="Inventory (E): arrange the hotbar" aria-label="Inventory, ${have} of ${it.size} owned"><span class="rb-k"><span class="rb-gar-key">E · </span>Garage</span><b>${have}/${it.size}</b></button>`
      + '<button type="button" class="rb-hb-gar rb-hb-log" data-act="log" title="Logbook (J)" aria-label="Logbook"><span class="rb-k">J</span><b>LOG</b></button>';
    updateHotbar(ctx.avatar.mode, false);
  }
  function updateHotbar(mode, announce = true) {
    root.dataset.mode = mode;
    let on = null;
    slotsEl().forEach((b) => { const p = b.dataset.transport === mode; b.setAttribute('aria-pressed', String(p)); if (p) on = b; });
    if (on && hbRow.scrollWidth > hbRow.clientWidth) hbRow.scrollLeft = Math.max(0, Math.min(hbRow.scrollLeft, on.offsetLeft - 8), on.offsetLeft + on.offsetWidth + 8 - hbRow.clientWidth);   // keep it in view
    if (announce && ctx.state === 'play') showName(on, 2200);
  }
  loadBar();
  renderHotbar();
  ctx.on('ready', () => { loadBar(); renderHotbar(); });   // team_vehicles and rockets load after this module
  // The flying club's aircraft are on the bar and in the garage only at the airport (fleet.js usable): arriving, those not on the
  // saved bar take its first free slots; leaving, they drop off it (and whoever flies one is on foot). The saved order is not
  // rewritten on the way out, so they come back to their slots unless the bar was saved elsewhere meanwhile (then the first free ones).
  function airBar(on) {
    const A = ctx.avatar;
    if (!on && A.mode.startsWith('plane:')) {   // out of it at the airport (plane.js exit steps out there), then back where the teleport put you
      const p = A.pos.clone(), yaw = A.yaw;
      A.setMode('walk');
      A.pos.copy(p); A.yaw = A.camYaw = yaw; A.vel.set(0, 0, 0);
      ctx.emit('teleport', { x: p.x, z: p.z });   // (exit told the listeners about the airport door)
    }
    loadBar();
    let put = false;
    if (on) for (const id of itemsNow.keys()) { const i = bar.indexOf(null); if (id.startsWith('plane:') && !bar.includes(id) && i >= 0) { bar[i] = id; put = true; } }
    if (put) saveBar();
    renderHotbar();
    if (overlay === 'inv') renderInv();
  }
  ctx.on('airport:in', () => airBar(true));
  ctx.on('airport:out', () => airBar(false));
  // A newly collected car or rocket takes the first empty slot; with none free it waits in the inventory.
  function collected(id) {
    const i = bar.indexOf(null);
    if (!bar.includes(id)) {
      if (i >= 0) { bar[i] = id; saveBar(); }
      else ctx.ui.toast(touch() ? 'Hotbar full · tap GARAGE to add it' : 'Hotbar full · press E to add it', 3000);
    }
    renderHotbar();
    if (overlay === 'inv') renderInv();
  }
  ctx.on('teamVehicles:collect', (d) => collected(`veh:${d?.key}`));
  ctx.on('rockets:collect', (d) => collected(`rocket:${d?.id}`));
  ctx.on('planes:collect', (d) => collected(`plane:${d?.id}`));
  ctx.on('modeChange', ({ to }) => updateHotbar(to));
  hbRow.addEventListener('click', (e) => { const b = e.target.closest('[data-transport]'); if (!b) return; if (e.detail) b.blur(); selectTransport(b.dataset.transport); });   // blur: Space must jump, not re-press
  hbRow.addEventListener('pointerover', (e) => { const b = e.target.closest('[data-transport]'); if (b) showName(b); });
  hbRow.addEventListener('focusin', (e) => { const b = e.target.closest('[data-transport]'); if (b) showName(b); });
  const nameOff = () => showName(hbRow.querySelector('[aria-pressed="true"]'), 700);
  hbRow.addEventListener('pointerleave', nameOff);
  hbRow.addEventListener('focusout', nameOff);
  const trapTab = (e, box) => {   // keep Tab inside an open dialog
    const f = [...box.querySelectorAll('button, input, summary, a[href], [tabindex="0"]')].filter((b) => b.offsetParent && !b.disabled), a = f[0], z = f[f.length - 1], at = document.activeElement;
    if (e.shiftKey ? at === a || !box.contains(at) : at === z || !box.contains(at)) { e.preventDefault(); (e.shiftKey ? z : a)?.focus(); }
  };
  // Digits pick slots in play.
  addEventListener('keydown', (e) => {
    const m = /^Digit(\d)$/.exec(e.code);
    if (!m || modal || ctx.activity?.digits || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    const slot = (+m[1] + 9) % 10;
    if (overlay === 'inv') { e.stopPropagation(); if (!e.repeat) invDigit(slot); return; }   // inventory: put the hovered item there
    if (ctx.state !== 'play') return;
    e.stopPropagation();
    if (e.repeat) return;
    if (bar[slot]) selectTransport(bar[slot]);   // an empty slot does nothing
  }, true);

  ctx.ui.transport = selectTransport;
  ctx.ui.travel = travel;   // (x, z, yaw, then, y): a fade, there, then(); paint_game.js ends a round on Tech Green
  function selectTransport(target) {
    if (ctx.state !== 'play') return;
    const current = ctx.avatar.mode;
    if (target === current) return;
    if (target.startsWith('plane:') && !itemsNow.get(target)?.owned) return;   // not here: aircraft only at the airport
    if (ctx.activity && !ctx.activity.allow?.includes(target)) { ctx.ui.toast(ctx.inside ? 'Step outside first' : ctx.activity.why || `Finish ${ctx.activity.name} first`); return; }
    const A = ctx.avatar, wreck = ctx.wreck, trad = ctx.traditions;
    if (target === 'walk') {   // a car pulls over first, Buzz lands first, a rocket wants the ground
      if (current === 'buzz') input.press('transform');
      else if (current.startsWith('veh:') && current !== 'veh:skyview' && ctx.teamVehicles) ctx.teamVehicles.getOut();
      else if (current.startsWith('plane:')) ctx.planes?.getOut();
      else if (!current.startsWith('rocket:') || ctx.rockets?.getOut()) A.setMode('walk');
      return;
    }
    if (current.startsWith('plane:') && !ctx.planes?.getOut()) return;
    if (current !== 'walk') {   // straight from one thing into the next: step out here, down on the ground
      const x = A.pos.x, y = A.pos.y, z = A.pos.z;
      A.setMode('walk');
      A.pos.y = ctx.collide.groundAt(A.pos.x, A.pos.z, Math.min(A.pos.y, 450) + 0.3);
      if (Math.hypot(A.pos.x - x, A.pos.y - y, A.pos.z - z) > 8) ctx.emit('teleport', { x: A.pos.x, z: A.pos.z });
    }
    if (target.startsWith('plane:')) import('../planes/plane.js').then((m) => m.load(ctx)).then((P) => P.pick(target.slice(6)), (e) => ctx.report('planes', e));   // a later chunk
    else if (target.startsWith('rocket:')) ctx.rockets?.pick(target.slice(7));   // YJSP rockets: stand it up here and board
    else if (target.startsWith('veh:')) ctx.teamVehicles?.pick(target.slice(4));   // SCC garage: summon and drive
    else if (target === 'wreck' && wreck) {   // the Wreck and the trike come to you too
      if (Math.hypot(wreck.pos.x - A.pos.x, wreck.pos.z - A.pos.z) > 6) wreck.park(A.pos, A.yaw);
      A.setMode('wreck');
    } else if (target === 'trike' && trad) trad.ride(A.pos, A.yaw);
    else if (A.modes.has(target)) A.setMode(target);
  }

  // ---------------------------------------------------------------- inventory (E): everything owned, and the 10-slot bar
  // Drag an item onto a slot (slot onto slot swaps, slot back onto the grid clears), or tap to pick up and tap to place.
  // Hover or focus a cell and press 1-0 to put it in that slot. Shift-click sends to the first empty slot / clears a slot;
  // right-click, a long press or Delete clears one. Walk never leaves the bar. Pointer Events only, so mouse and touch
  // behave the same; Tab and Enter cover keyboard-only play. The world pauses underneath, as under the map.
  const inv = { el: $('.rb-gar'), grid: $('.rb-inv-grid'), bar: $('.rb-inv-bar'), info: $('.rb-inv-info'), n: $('.rb-gar .rb-inv-n'),
    held: null, hover: null, drag: null, lp: 0, done: false, ghost: null };
  const GROUPS = ['Transport', 'SCC team cars', 'YJSP rockets', 'Flying club'];
  const cellAt = (t) => t?.closest?.('[data-inv-item], [data-inv-slot]') || null;
  const slotOf = (c) => (c.dataset.invSlot != null ? +c.dataset.invSlot : -1);
  const idOf = (c) => (c.dataset.invSlot != null ? bar[+c.dataset.invSlot] : c.dataset.invItem);
  const keyOf = (c) => (c.dataset.invSlot != null ? `[data-inv-slot="${c.dataset.invSlot}"]` : `[data-inv-item="${c.dataset.invItem}"]`);
  const owned = (id) => !!id && !!itemsNow.get(id)?.owned;
  const invTarget = () => (inv.hover && inv.el.querySelector(inv.hover)) || (inv.el.contains(document.activeElement) ? cellAt(document.activeElement) : null);
  function openInv() {
    if (overlay || modal || sheetName || ctx.state !== 'play') return;
    overlay = 'inv'; root.dataset.overlay = 'inv';
    ctx.setState('pause');
    renderInv(); sfx.open(); updateHint();
    focusFirst('.rb-inv [data-inv="close"]');
  }
  function closeInv() {
    if (overlay !== 'inv') return;
    invReset();
    overlay = null; delete root.dataset.overlay;
    sfx.back();
    if (ctx.state === 'pause') { ctx.setState('play'); input.requestLock(); }
    updateHint();
  }
  function invReset() {
    clearTimeout(inv.lp);
    inv.held = inv.drag = inv.hover = null;
    inv.ghost?.remove(); inv.ghost = null;
  }
  function renderInv() {
    const it = itemsNow = items(), f = document.activeElement, fKey = inv.el.contains(f) && cellAt(f) ? keyOf(cellAt(f)) : null;
    let have = 0, html = '';
    GROUPS.forEach((g, gi) => {
      const list = [...it].filter(([, v]) => v.group === gi);
      if (!list.length) return;
      html += `<div class="rb-k">${g}</div><div class="rb-inv-cells">${list.map(([id, v]) => {
        if (v.owned) have++;
        const s = bar.indexOf(id), held = inv.held?.slot < 0 && inv.held.id === id;
        return `<button type="button" class="rb-slot${v.owned ? '' : ' locked'}${held ? ' held' : ''}" data-inv-item="${id}" aria-label="${v.name}${!v.owned ? ', locked' : s >= 0 ? `, on hotbar key ${(s + 1) % 10}` : ''}">${s >= 0 ? `<i>${(s + 1) % 10}</i>` : ''}${v.icon}</button>`;
      }).join('')}</div>`;
    });
    inv.grid.innerHTML = html;
    inv.bar.innerHTML = bar.map((id, i) => {
      const v = id && it.get(id), held = inv.held?.slot === i;
      return `<button type="button" class="rb-slot${v ? '' : ' empty'}${held ? ' held' : ''}" data-inv-slot="${i}" aria-label="Hotbar key ${(i + 1) % 10}: ${v ? v.name : 'empty'}"><i>${(i + 1) % 10}</i>${v ? v.icon : ''}</button>`;
    }).join('');
    setText(inv.n, `${have}/${it.size}`);
    if (fKey) inv.el.querySelector(fKey)?.focus({ preventScroll: true });
    invInfo();
  }
  // The info line stands in for hover tooltips (touch has none): the held, hovered or focused item, else how it works.
  function invInfo(msg, pick) {
    const c = invTarget(), id = pick || (inv.held ? inv.held.id : c && idOf(c)), v = id && itemsNow.get(id), t = touch();
    if (msg) inv.info.innerHTML = `<b class="w">${msg}</b>`;
    else if (v) inv.info.innerHTML = `<b>${v.name}</b><span>${v.owned ? v.info : `Locked · ${v.hint}`}</span>${inv.held ? `<span class="h">${t ? 'Tap a slot to place it' : 'Click a slot to place it · Esc cancels'}</span>` : ''}`;
    else inv.info.innerHTML = `<span>${t ? 'Drag onto the hotbar, or tap to pick up and tap to place. Hold a slot to clear it.' : 'Drag onto the hotbar, or click to pick up and click to place. Hover and press 1-0 to assign; right-click clears.'}</span>`;
  }
  function commit() { saveBar(); renderHotbar(); renderInv(); }
  function place(slot, id) {   // an item already on the bar swaps places with whatever is in the target slot
    const j = bar.indexOf(id);
    if (j === slot) return;
    if (j >= 0) [bar[j], bar[slot]] = [bar[slot], id];
    else if (bar[slot] === 'walk') return invInfo('Walk stays on your hotbar');
    else bar[slot] = id;
    sfx.tick(); commit();
  }
  function clearSlot(slot) {
    if (!bar[slot]) return;
    if (bar[slot] === 'walk') return invInfo('Walk stays on your hotbar');
    bar[slot] = null; sfx.back(); commit();
  }
  function invDigit(slot) {
    const c = invTarget(), id = inv.held ? inv.held.id : c && idOf(c);
    if (!owned(id)) return;
    inv.held = null;
    place(slot, id);
    renderInv();
  }
  inv.el.addEventListener('pointerdown', (e) => {
    inv.done = false;
    const c = cellAt(e.target);
    if (!c || e.button !== 0 || !owned(idOf(c))) return;
    const slot = slotOf(c);
    inv.drag = { pid: e.pointerId, c, id: idOf(c), slot, x: e.clientX, y: e.clientY, on: false };
    clearTimeout(inv.lp);
    if (slot >= 0 && e.pointerType !== 'mouse') inv.lp = setTimeout(() => { inv.drag = null; inv.done = true; inv.held = null; clearSlot(slot); }, 500);   // long press clears
  });
  addEventListener('pointermove', (e) => {
    const d = inv.drag;
    if (!d || e.pointerId !== d.pid) return;
    if (!d.on) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
      d.on = true; clearTimeout(inv.lp);
      inv.ghost = el('div', 'rb-inv-ghost', root);
      inv.ghost.innerHTML = itemsNow.get(d.id).icon;
      d.c.classList.add('held');
    }
    inv.ghost.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`;
  });
  const dragEnd = (e) => {
    const d = inv.drag;
    if (!d || e.pointerId !== d.pid) return;
    clearTimeout(inv.lp);
    inv.drag = null;
    if (!d.on) return;   // a tap: the click below picks up or places
    inv.done = true;     // and the click that follows a drag is swallowed
    inv.ghost?.remove(); inv.ghost = null;
    d.c.classList.remove('held');
    if (e.type !== 'pointerup') return;
    const t = document.elementFromPoint(e.clientX, e.clientY), c = cellAt(t);
    if (c && slotOf(c) >= 0) place(slotOf(c), d.id);
    else if (d.slot >= 0 && t?.closest('.rb-inv-grid')) clearSlot(d.slot);
  };
  addEventListener('pointerup', dragEnd);
  addEventListener('pointercancel', dragEnd);
  inv.el.addEventListener('click', (e) => {
    if (inv.done) { inv.done = false; return; }
    if (e.target === inv.el || e.target.closest('[data-inv="close"]')) return closeInv();   // backdrop or Close
    const c = cellAt(e.target);
    if (!c) return;
    const id = idOf(c), slot = slotOf(c);
    if (slot < 0 && !owned(id)) { inv.held = null; renderInv(); invInfo(null, id); return; }   // locked: the info line says where to find it
    if (e.shiftKey) {
      if (slot >= 0) return clearSlot(slot);
      const i = bar.indexOf(null);
      return bar.includes(id) ? invInfo('Already on your hotbar') : i < 0 ? invInfo('Hotbar full') : place(i, id);
    }
    const h = inv.held;
    inv.held = null;
    if (!h) { if (id) { inv.held = { id, slot }; sfx.tick(); } }
    else if (slot >= 0) place(slot, h.id);   // place, or swap with the slot it came from
    else if (h.slot >= 0) clearSlot(h.slot);   // a slot item put back on the grid
    else if (id !== h.id) inv.held = { id, slot };   // another grid item instead
    renderInv();
  });
  inv.el.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const c = cellAt(e.target);
    if (!c || slotOf(c) < 0 || inv.done) return;   // done: a long press already cleared it
    clearTimeout(inv.lp); inv.drag = null; inv.done = true; inv.held = null;
    clearSlot(slotOf(c));
  });
  inv.el.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const c = cellAt(e.target), k = c ? keyOf(c) : null;
    if (k !== inv.hover) { inv.hover = k; invInfo(); }
  });
  inv.el.addEventListener('focusin', () => invInfo());
  addEventListener('keydown', (e) => {
    if (overlay !== 'inv') return;
    inv.done = false;   // a key press is never the click that ends a drag or long press
    if (e.code === 'Tab') return trapTab(e, inv.el);
    if (e.code !== 'Delete' && e.code !== 'Backspace') return;
    const c = invTarget();
    if (c && slotOf(c) >= 0) { e.preventDefault(); clearSlot(slotOf(c)); }
  });

  // ---------------------------------------------------------------- logbook (J): everything there is to do, and what is done
  // Rows are read from what each module already keeps; only rooms entered and landmarks visited are saved here ('log').
  const logEl = $('.rb-log'), log = { inside: [], seen: [], ...ctx.save.get('log', null) };
  let logRet = 'play', logDone = null;
  const markLog = (list, key) => { if (!log[list].includes(key)) { log[list].push(key); ctx.save.set('log', log); } };
  ctx.on('interiors:enter', ({ key }) => markLog('inside', key));
  const lmName = (k) => IMPORTANT.get(k) || ctx.landmarks.get(k)?.meta.name || pretty(k);
  const at = (k) => { const a = ARRIVE[k] || ctx.landmarks.get(k)?.meta.anchor; return a && { x: a[0], z: a[1], name: lmName(k), lm: k }; };
  const medalName = (id) => ['', 'Bronze', 'Silver', 'Gold'][ctx.games.get(id).medal];
  // '' until there is a result: 0 classes is none. old: the Steal the T record from before its route changed.
  const gameBest = (g) => {
    const s = ctx.games.get(g.id);
    if (g.lowerIsBetter ? s.best == null : !(s.best > 0)) return s.old == null ? '' : `Old rules ${ctx.games.fmt(s.old)}`;
    return g.unit === 's' ? ctx.games.fmt(s.best) : `${s.best}${g.unit ? ` ${g.unit}` : ''}`;
  };
  function logRows() {   // [section, [{ t, n, of, v, at, names }]]: n of `of` done
    const V = ctx.teamVehicles, R = ctx.rockets, T = ctx.traditions, ts = T?.state?.().save, G = ctx.games?.list?.() || [];
    const set = (t, n, of, place) => ({ t, n, of, v: `${n}/${of}`, at: place }), one = (t, done, v, place) => ({ t, n: done ? 1 : 0, of: 1, v, at: place });
    const collect = [];
    if (V?.list) collect.push(set('SCC team cars', V.got.size, V.list.length, at('scc')), one('GT Police Mach-E', V.fleetGot.has('gtpd'), V.fleetGot.has('gtpd') ? 'Collected' : 'GT Police lot', at('gtpd_hq')));
    if (R?.list) { const p = gamePins().find((q) => q.kind === 'rockets'); collect.push(set('YJSP rockets', R.got.size, R.list.length, p)); }
    if (ts) collect.push(set('Burdell signatures', ts.burdell.length, T.burdell.spots.length, gamePins().find((q) => q.kind === 'burdell')));
    const games = G.map((g) => { const b = [medalName(g.id), gameBest(g)].filter(Boolean).join(' · '); return one(g.title, !!b, b || (ctx.games.get(g.id).plays ? 'Played' : 'Not played'), { x: g.x, z: g.z, name: g.title }); });
    const taco = ctx.anchors.tacoBell?.pos;
    const trad = ts ? [one('Penny for Sideways', ts.pennies > 0, ts.pennies > 0 ? 'Done' : 'By Tech Tower', at('tech_tower')), one('Late-night taco', ts.tacos > 0, ts.tacos > 0 ? 'Done' : 'Taco Bell', taco && { x: taco.x, z: taco.z, name: 'Taco Bell' })] : [];
    const rooms = ROOMS.map(([k, t, lm = k]) => { const d = log.inside.includes(k); return one(t, d, d ? 'Been inside' : 'Not yet', at(lm)); });
    const keys = [...IMPORTANT.keys()], seen = keys.filter((k) => log.seen.includes(k));
    return [['Collect', collect], ['Games', games], ['Traditions', trad], ['Go inside', rooms],
      ['Campus landmarks', [{ ...set('Visited', seen.length, keys.length), names: keys.map((k) => [lmName(k), log.seen.includes(k), k]) }]]].filter(([, r]) => r.length);
  }
  const logTotal = (secs) => secs.reduce((s, [, rows]) => rows.reduce(([a, b], r) => [a + r.n, b + r.of], s), [0, 0]);
  function logCheck() {   // every 2 s in play: a row completed since the last look gets a toast
    const p = ctx.avatar.pos;   // the front door counts too: some outlines stop short of it (Bobby Dodd, the ballpark)
    if (!ctx.inside) for (const k in ARRIVE) if (Math.hypot(p.x - ARRIVE[k][0], p.z - ARRIVE[k][1]) < 15) markLog('seen', k);
    const secs = logRows(), now = new Set(secs.flatMap(([, rows]) => rows.filter((r) => r.n >= r.of).map((r) => r.t)));
    if (logDone && (ctx.activity || res)) return;   // not over a game; it waits for the next look
    if (logDone) for (const t of now) if (!logDone.has(t)) { const [a, b] = logTotal(secs); ctx.ui.toast(`${t} · logged ${a}/${b}`, 3500); }
    logDone = now;
  }
  function renderLog() {
    const secs = logRows(), body = $('.rb-log-b'), [a, b] = logTotal(secs);
    body.textContent = '';
    setText($('.rb-log .rb-inv-n'), `${a}/${b}`);
    const show = (p, parent) => { const m = el('button', 'rb-btn', parent, 'Map'); m.setAttribute('aria-label', `Show ${p.name} on the map`); m.onclick = () => { closeLog(false); openMap(p, logRet); }; };
    for (const [title, rows] of secs) {
      el('div', 'rb-k', body, title);
      for (const r of rows) {
        const d = el(r.names ? 'details' : 'div', 'rb-log-row', body), top = r.names ? el('summary', null, d) : d;
        el('i', r.n >= r.of ? 'on' : '', top).setAttribute('aria-hidden', 'true');
        el('span', null, top, r.t);
        el('b', r.n ? 'on' : '', top, r.v);
        if (r.at) show(r.at, d);
        if (r.names) for (const [t, on, k] of r.names) { const w = el('div', 'rb-log-row sub', d); el('i', on ? 'on' : '', w).setAttribute('aria-hidden', 'true'); el('span', null, w, t); el('b', on ? 'on' : '', w, on ? 'Visited' : 'Not yet'); show(at(k), w); }
      }
    }
  }
  function openLog() {
    if (overlay || modal || sheetName || (ctx.state !== 'play' && ctx.state !== 'pause')) return;
    logRet = ctx.state;
    overlay = 'log'; root.dataset.overlay = 'log';
    ctx.setState('pause');
    renderLog(); sfx.open(); updateHint();
    logEl.scrollTop = 0;
    focusFirst('[data-log="close"]');
  }
  function closeLog(back = true) {
    if (overlay !== 'log') return;
    overlay = null; delete root.dataset.overlay;
    if (!back) return;   // on to the map
    sfx.back();
    if (logRet === 'play') { ctx.setState('play'); input.requestLock(); } else if (!touch()) row('log').focus({ preventScroll: true });
    updateHint();
  }
  logEl.addEventListener('click', (e) => { if (e.target === logEl || e.target.closest('[data-log="close"]')) closeLog(); });
  addEventListener('keydown', (e) => {
    if (e.code !== 'Tab') return;
    const box = modal ? $('.rb-modal-box') : sheetName ? $('.rb-sheet') : overlay === 'log' ? logEl : overlay === 'map' ? $('.rb-map') : ctx.state === 'pause' && !overlay ? $('[data-menu="pause"]') : null;
    if (box) trapTab(e, box);
  });

  function stopActivity() { const a = ctx.activity; if (a) try { a.stop(); } catch (err) { ctx.report('ui quit', err); } }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || !root.contains(b)) return;
    const act = b.dataset.act;
    if (act === 'inv') return openInv();
    if (act === 'log') return openLog();
    if (act === 'noguide') { sfx.back(); guideEnd(); if (ctx.state === 'pause') { pauseMenu(); focusFirst('[data-menu="pause"] .rb-mi'); } return; }
    if (act === 'replay') {
      clearTimeout(guideT); guideT = walked = 0;
      Object.assign(guide, { step: 0, done: false }); ctx.save.set('guide', guide);
      sfx.select(); setText(b, ctx.state === 'pause' ? 'Starts when you resume' : 'Starts when you play'); setText(live, b.textContent);
      if (ctx.state === 'pause') pauseMenu();   // its Skip row is back
      return;
    }
    if (act === 'play' && ctx.state === 'title') { ctx.multiplayer?.mode.choose(false); return wipeToPlay(); }
    if (act === 'solo') { ctx.multiplayer.mode.choose(true); return wipeToPlay(); }
    if (act === 'multi' || act === 'single') { ctx.multiplayer.mode.choose(act === 'single'); return startPlay(); }
    if (act === 'restart') { if (!canTravel()) ctx.avatar.setMode('walk'); teleport(GREEN.x, GREEN.z, GREEN.yaw); return wipeToPlay(); }   // a car stays where it was
    if (act === 'stop') { stopActivity(); return startPlay(); }
    if (act === 'unstuck') { startPlay(); return toGreen(); }
    if (act === 'play' || act === 'resume') return startPlay();
    if (act === 'settings' || act === 'controls' || act === 'credits') { if (sheetName === act) return closeSheet(); sfx.select(); return openSheet(act, b.classList.contains('rb-mi') ? b : null); }
    if (act === 'back') return closeSheet();
    if (act === 'customize') { sfx.select(); closeSheet(false); editorFrom = ctx.state === 'pause' ? 'pause' : 'title'; return ctx.setState('editor'); }
    if (act === 'quit') { sfx.back(); stopActivity(); if (ctx.activity === ctx.interiors?.visit) stopActivity(); return ctx.setState('title'); }   // a game ends here, and a visit indoors at the door: the title shows the campus
    if (act === 'done') return editorDone();
    if (act === 'random') return editorRandom();
  });

  // Keyboard: arrows move through the open menu; Enter / Space press the focused button; 1-9 pick in a choice.
  addEventListener('keydown', (e) => {
    if (ctx.state === 'play' && !modal) return;
    const menu = modal ? $('.rb-modal-m') : sheetName || overlay ? null : ctx.state === 'title' ? $('[data-menu="title"]') : ctx.state === 'pause' ? $('[data-menu="pause"]') : null;
    const f = document.activeElement;
    if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && f && f.tagName === 'BUTTON' && root.contains(f)) { e.preventDefault(); f.click(); return; }
    if (!menu) return;
    const btns = [...menu.querySelectorAll('button:enabled, a[href]')].filter((b) => !b.hidden), n = btns.length;
    if (modal && /^Digit[1-9]$/.test(e.code)) { const b = btns[+e.code.slice(5) - 1]; if (b) b.click(); return; }
    const dir = e.code === 'ArrowDown' || e.code === 'KeyS' ? 1 : e.code === 'ArrowUp' || e.code === 'KeyW' ? -1 : 0;
    if (!dir || !n) return;
    const i = btns.indexOf(f);
    btns[i < 0 ? (dir > 0 ? 0 : n - 1) : (i + dir + n) % n].focus({ preventScroll: true });
    sfx.hover();
  });

  // ---------------------------------------------------------------- styled ctx.ui (same signatures as the core stub)
  const bn = { el: $('.rb-banner'), k: $('.rb-bn-k'), t: $('.rb-bn-t'), s: $('.rb-bn-s'), timer: 0, gameUntil: 0, anim: null };
  function showBanner(title, sub, ms, kicker, isPlace) {
    if (scan.on && isPlace) return;
    const now = performance.now();
    if (isPlace && now < bn.gameUntil) return;
    if (!isPlace) bn.gameUntil = now + ms;
    bn.k.textContent = kicker || '';
    bn.t.textContent = String(title ?? '');
    const n = bn.t.textContent.length;
    if (n > 20) bn.el.dataset.len = 'l'; else if (n > 12) bn.el.dataset.len = 'm'; else delete bn.el.dataset.len;
    const s = String(sub ?? ''), max = phoneish() ? 56 : 999;
    bn.s.textContent = s.length > max ? `${s.slice(0, max - 1).replace(/\s+\S*$/, '')}…` : s;
    setText(live, `${bn.t.textContent}. ${bn.s.textContent}`);
    bn.anim?.cancel();
    bn.el.style.opacity = 1;
    bn.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2,.7,.2,1)' });
    bn.until = now + ms + 500;
    placeBanner();
    bn.t.animate(reduced() ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ transform: 'scaleX(1.12)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, easing: 'cubic-bezier(.2,.7,.2,1)' });
    for (const r of bn.el.querySelectorAll('.rb-bn-row i')) r.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 650, easing: 'cubic-bezier(.2,.7,.2,1)' });
    clearTimeout(bn.timer);
    bn.timer = setTimeout(() => {
      bn.anim = bn.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: 'ease-in' });
      bn.anim.onfinish = () => { bn.el.style.opacity = 0; bn.anim = null; };
    }, ms);
    sfx.banner();
  }
  // Upright phones: the banner goes under the panels, however many there are. Waypoint labels (wpFrame) and toasts keep off it.
  function placeBanner() {
    if (performance.now() > (bn.until || 0)) return;
    bn.el.style.top = '';
    const p = panelsBox.getBoundingClientRect(), b = bn.el.getBoundingClientRect();
    if (p.height && p.right > b.left && p.left < b.right && p.top < b.bottom && p.bottom + 8 > b.top) bn.el.style.top = `${(p.bottom + 8) / uiK}px`;
    bn.box = bn.el.getBoundingClientRect();
    placeToasts();
  }
  // Toasts that would touch the banner move under it, and stay there until the last one is gone (no jump back).
  function placeToasts() {
    const under = (r) => {
      const t = toastsBox.getBoundingClientRect();
      if (t.height && r.height && t.left < r.right && t.right > r.left && t.top < r.bottom + 6 && t.bottom > r.top) toastsBox.style.cssText = `top: ${(r.bottom + 6) / uiK}px; bottom: auto`;
    };
    if (!touch() && /^plane:/.test(ctx.avatar.mode)) toastsBox.style.cssText = 'top: 16%; bottom: auto';   // off the aircraft
    if (touch()) under(panelsBox.getBoundingClientRect());
    if (performance.now() < (bn.until || 0)) under(bn.box);
  }
  const toastsBox = $('.rb-toasts'), promptEl = $('.rb-prompt'), promptT = $('.rb-prompt-t'), promptK = $('.rb-prompt .rb-key'), panelsBox = $('.rb-panels');
  // The prompt slot: the nearest interaction, or (with text) a key being held, whose cell fills up.
  // Touch: the USE button beside the right thumb carries the words.
  function showPrompt(text, key = 'Q', hold = false) {
    text ??= ctx.interact.current?.label;
    if (touch() && !hold) { input.labelButton('interact', text || 'USE'); text = ''; }
    if (text) { setText(promptT, String(text)); setText(promptK, key); }
    promptEl.classList.toggle('show', !!text);
    promptEl.classList.toggle('hold', hold);
  }
  const panels = new Map();
  Object.defineProperty(ctx.ui, 'reducedMotion', { get: reduced });   // player.js: the pause camera holds still
  Object.defineProperty(ctx.ui, 'trafficStops', { get: () => !!S.stops });   // gtpd_patrol.js
  Object.defineProperty(ctx.ui, 'covered', { get: () => overlay === 'map' });   // main.js: the full map hides the world, nothing to draw
  Object.assign(ctx.ui, {
    hasMenus: true,
    banner(title, sub = '', ms = 3500) { showBanner(title, sub, ms, '', false); },
    toast(text, ms = 2500) {
      if (ctx.welcome?.hold(text, ms)) return;
      const t = el('div', 'rb-toast rb-panel', toastsBox, String(text ?? ''));
      while (toastsBox.children.length > (vh < 520 ? 2 : touch() && vh < 700 ? 1 : 3)) toastsBox.firstChild.remove();
      placeToasts();
      t.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
      setTimeout(() => { const a = t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300 }); a.onfinish = () => { t.remove(); if (!toastsBox.children.length) toastsBox.style.cssText = ''; }; }, ms);
      sfx.tick();
    },
    prompt(text) { if (!(holdR > 0)) showPrompt(text || ''); },
    panel(id, html, className) {
      let p = panels.get(id);
      if (html == null) { if (p) { p.el.remove(); panels.delete(id); } return; }
      if (!p) { p = { el: el('div', 'rb-hp rb-panel', panelsBox), html: null, cls: '' }; panels.set(id, p); }
      const cls = className ? String(className) : '';
      if (p.cls !== cls) { p.cls = cls; p.el.className = `rb-hp rb-panel${cls ? ` ${cls}` : ''}`; }
      const fresh = p.html == null;
      if (p.html !== html) { p.html = html; p.el.innerHTML = html; if (fresh || touch()) placeBanner(); }
    },
    choose(title, options) {
      return new Promise((resolve) => {
        if (modal) closeModal(null);
        const wasPlay = ctx.state === 'play';
        modal = { resolve, wasPlay };
        root.dataset.modal = '1';
        if (wasPlay) { overlay = 'modal'; root.dataset.overlay = 'modal'; ctx.setState('pause'); }
        $('.rb-modal-t').textContent = String(title ?? '');
        const m = $('.rb-modal-m');
        m.textContent = '';
        [...(options || []), { label: 'Cancel', value: null }].forEach((o, i, all) => {
          const b = el('button', 'rb-mi', m);
          el('span', 'rb-mi-i', b, i === all.length - 1 ? 'ESC' : pad2(i + 1));
          b.append(String(o.label ?? o.value));
          b.onclick = () => { if (o.value == null) sfx.back(); else sfx.select(); closeModal(o.value); };
        });
        sfx.open();
        updateHint();
        focusFirst('.rb-modal-m .rb-mi');
      });
    },
  });
  function closeModal(v) {
    const md = modal;
    if (!md) return;
    modal = null;
    delete root.dataset.modal;
    if (md.wasPlay && overlay === 'modal') {
      overlay = null; delete root.dataset.overlay;
      if (ctx.state === 'pause') { ctx.setState('play'); input.requestLock(); }
    }
    md.resolve(v ?? null);
  }

  // ---------------------------------------------------------------- first run: the field guide, five things to try
  // (save 'guide'), one at a time at the top right. Free roam only. Each is done by doing it.
  const guide = { step: 0, done: false, ...ctx.save.get('guide', null) };
  const guideOn = () => !guide.done && (!ctx.params.has('snap') || ctx.params.get('guide') === '1');
  const cap = (...k) => k.map((c) => `<span class="rb-cap">${c}</span>`).join('');
  const key = (k, does) => (S.keys ? does[0].toUpperCase() + does.slice(1) : `${cap(k)} ${does}`);   // the line at the bottom names these keys
  const slotCap = (id) => { const i = bar.indexOf(id); return i < 0 ? `${cap('E')} then` : cap((i + 1) % 10); };   // its number in the hotbar
  const GUIDE = () => [   // [keyboard, why, touch, why]
    [S.keys ? 'Take a walk' : `${cap('W', 'A', 'S', 'D')} move, mouse to look`, S.keys ? 'The bottom line always shows your keys. The mouse looks around.' : `Hold ${cap('Shift')} to run`, 'Left thumb moves', 'Right thumb looks'],
    [`${cap('T')} Tech Scan`, 'Names the buildings in view', 'Tap SCAN', 'Names the buildings'],
    [key('M', 'open the campus map'), 'Click any place to set a waypoint', 'Tap the small map', 'Set a waypoint there'],
    [`${slotCap('buzz')} become Buzz`, `${cap('Space')} climbs, ${slotCap('walk')} lands`, 'Pick Buzz below', 'EXIT lands him'],
    [key('Q', 'use doors, cars and signs'), 'Try Clough Commons: follow the waypoint', 'Gold button: go in', 'Try Clough Commons'],
  ];
  let walked = 0, walkX = NaN, walkZ = NaN, guideT = 0;
  function guideDo(step) {   // the player did it: the cell fills, then the next one
    if (guide.step !== step || guideT || !guideOn() || ctx.activity) return;
    guideT = setTimeout(() => {
      guideT = 0;
      if (guide.done) return;
      if (++guide.step >= GUIDE().length) { guideEnd(); ctx.ui.toast(touch() ? 'Guide complete. Your logbook is in the pause menu.' : 'Guide complete. Press J for your logbook.', 4000); return; }
      ctx.save.set('guide', guide);
      if (guide.step === 4) setPin({ x: 71.2, z: 52, label: 'Clough Commons' });
      guideTick();
    }, 600);
    sfx.select(); guideTick();
  }
  function guideEnd() { guide.done = true; ctx.save.set('guide', guide); ctx.ui.panel('guide', null); }
  ctx.on('welcome:read', guideEnd);
  function guideTick() {   // 4 Hz in play
    if (guide.done) return;
    const p = ctx.avatar.pos, d = Math.hypot(p.x - walkX, p.z - walkZ);
    walkX = p.x; walkZ = p.z;
    if (d < 10) walked += d;   // not a teleport
    if (walked > 12) guideDo(0);
    if (ctx.avatar.mode === 'buzz') guideDo(3);
    if (!guideOn() || ctx.activity) return ctx.ui.panel('guide', null);
    const all = GUIDE(), g = all[guide.step], t = touch();
    ctx.ui.panel('guide', `<div class="rb-k"><i class="rb-hexi"></i>Field guide ${guide.step + 1}/${all.length}</div><div class="a">${g[t ? 2 : 0]}</div><div class="w">${g[t ? 3 : 1]}</div>${t ? '' : '<div class="s">Esc, then Skip the field guide</div>'}<button type="button" class="rb-x" data-act="noguide" aria-label="Close the field guide">✕</button>`, `rb-guide${guideT ? ' ok' : ''}`);
  }
  // The line under the hotbar: what the keys do now (src/ui/controls.js). It is built when that changes and at no other time.
  // A key that means something new is bright for a few seconds.
  const ctl = $('.rb-ctl'), walkSlot = () => String((bar.indexOf('walk') + 1) % 10);
  let ctlIs = '', ctlHas = {}, ctlT = 0;
  function ctlTick() {   // 4 Hz in play
    const k = S.keys && !touch() ? controlsNow(ctx) : '', is = k && `${k} ${walkSlot()}`;
    if (is === ctlIs) return;
    const was = ctlHas;
    ctlIs = is; ctlHas = {};
    ctl.innerHTML = k && CONTROLS[k][1].filter(([what]) => what[0] !== 'chat' || ctx.multiplayer).map((r) => {
      const c = capOf(r, walkSlot()), w = ctlHas[c] = r[1];
      return `<span${was[c] === w ? '' : ' class="new"'}><b>${c}</b>${w}</span>`;
    }).join('');
    clearTimeout(ctlT);
    ctlT = setTimeout(() => ctl.querySelectorAll('.new').forEach((s) => s.classList.remove('new')), 6000);
  }

  // ---------------------------------------------------------------- results card (end of a game). The world keeps running
  // under it: Play again / Done, Esc, 20 s without the mouse on it, walking away or starting another game closes it.
  const MEDALS = ['', 'Bronze', 'Silver', 'Gold'];
  let res = null;
  const resEl = $('.rb-res'), resBox = $('.rb-res-box');
  ctx.ui.results = ({ kicker, title, value, lines, medal = 0, best, next, again = true, map } = {}) => new Promise((resolve) => {
    closeResults(null);
    const A = ctx.avatar;
    setText($('.rb-res-k'), kicker || 'Result');
    setText($('.rb-res-t'), String(title ?? ''));
    setText($('.rb-res-v'), value == null ? '' : String(value));
    resBox.dataset.medal = MEDALS[medal] ? medal : 0;
    setText($('.rb-res-m b'), MEDALS[medal] || '');
    const n = $('.rb-res-n');
    n.textContent = '';
    if (best === true) el('b', null, n, 'New best');
    else if (best) el('span', null, n, `Best ${best}`);
    if (next) el('span', null, n, String(next));
    const dl = $('.rb-res-l');
    dl.textContent = '';
    for (const l of (lines || []).slice(0, 4)) { const d = el('div', l.hi ? 'hi' : '', dl); el('dt', null, d, String(l.k)); el('dd', null, d, String(l.v)); }
    const act = $('.rb-res-act');
    act.textContent = '';
    const btn = (cls, text, fn) => { const b = el('button', `rb-btn${cls}`, act, text); b.type = 'button'; b.onclick = fn; return b; };
    const first = again ? btn(' rb-btn-p', typeof again === 'string' ? again : 'Play again', () => { sfx.select(); closeResults('again'); }) : null;
    if (map) btn('', 'Map', () => { closeResults(null); openMap(map); });
    const done = btn('', 'Done', () => { sfx.back(); closeResults(null); });
    res = { resolve, main: first || done, act: ctx.activity, t: 0, at: performance.now(), x: A.pos.x, z: A.pos.z, lock: input.state.locked };
    root.dataset.results = '1';
    input.exitLock();
    updateHint();
    sfx.open();
    if (!touch() && !typing()) (first || done).focus({ preventScroll: true });
  });
  function closeResults(v) {
    const r = res;
    if (!r) return;
    res = null;
    delete root.dataset.results;
    if (resEl.contains(document.activeElement)) { document.activeElement.blur(); ctx.canvas.focus?.({ preventScroll: true }); }
    if (ctx.state === 'play' && r.lock && !typing()) input.requestLock();
    updateHint();
    r.resolve(v);
  }
  function resultsTick(dt) {   // 4 Hz
    const p = ctx.avatar.pos, v = ctx.avatar.vel;
    if (ctx.activity && ctx.activity !== res.act) return closeResults(null);   // the next game has begun
    if (!resBox.matches(':hover')) res.t += dt;
    if (res.t > (touch() ? 60 : 20)) return closeResults(null);
    if (!res.still) { res.x = p.x; res.z = p.z; res.still = res.t > 1 && Math.hypot(v.x, v.z) < 0.5; return; }   // running or coasting on over the line is not walking away: that starts from where you stop
    if (Math.hypot(p.x - res.x, p.z - res.z) > (ctx.avatar.mode === 'walk' ? 6 : 40)) closeResults(null);
  }
  // The game still has the keyboard: only Esc (close), Tab (between the buttons) and Enter (the main button, wherever the
  // focus is) are the card's, and none of them while you type in the chat.
  addEventListener('keydown', (e) => {
    const enter = e.code === 'Enter' || e.code === 'NumpadEnter';
    if (e.code === 'Space' && res && !modal && resBox.contains(document.activeElement)) {   // the kick and shoot key presses the focused button, but a late kick does not
      e.stopPropagation(); e.preventDefault();
      if (!e.repeat && performance.now() - res.at > 1000) document.activeElement.click?.();
      return;
    }
    if (!res || modal || typing() || (e.code !== 'Escape' && e.code !== 'Tab' && !enter)) return;
    if (enter && document.activeElement?.tagName === 'BUTTON') return;   // the browser presses it
    e.stopPropagation(); e.preventDefault();
    if (enter) { if (!e.repeat) res.main.click(); return; }
    if (e.code === 'Escape') { sfx.back(); closeResults(null); return; }
    const b = [...resBox.querySelectorAll('button')], i = b.indexOf(document.activeElement);
    b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus({ preventScroll: true });
  }, true);

  // ---------------------------------------------------------------- touch buttons (merged from every module)
  const owners = new Map();
  function applyButtons() {
    const by = new Map(), walk = ctx.avatar.mode === 'walk', at = ctx.interact.current;
    for (const b of BASE_BUTTONS) by.set(b.action, { ...b, hidden: b.action === 'jump' ? !walk : b.action === 'exit' && walk });
    for (const list of owners.values()) for (const b of list) if (b && b.action) by.set(b.action, { ...(by.get(b.action) || {}), hidden: false, ...b });
    Object.assign(by.get('interact'), { hidden: !at || !!at.out, label: at?.label || 'USE' });
    let n = 0;
    for (const late of [false, true]) for (const a of THUMB) if (by.has(a) && !by.get(a).hidden && !!by.get(a).late === late) by.get(a).slot = n++;   // late: after the others
    input.setButtons([...by.values()]);
  }
  ctx.on('ui:buttons', (d) => {
    if (!d || !d.owner) return;
    if (Array.isArray(d.buttons) && d.buttons.length) owners.set(d.owner, d.buttons); else owners.delete(d.owner);
    applyButtons();
  });
  ctx.on('modeChange', applyButtons);
  applyButtons();

  // ---------------------------------------------------------------- title flyover (cameraDrivers.title)
  const fly = { stops: [], n: -1, i: 0, t: 0, tin: 0, a0: 0.6, prev: null, pa0: 0, pt0: 0, bump: 0 };
  let teleDirty = true;
  function makeStop(name, x, z, top, r, facts) {
    const gy = ctx.heightAt(x, z), h = clamp((top ?? gy + 25) - gy, 8, 220), d = clamp(r * 1.8 + 62, 95, 430);
    return { name, x, z, gy, d, y: gy + clamp(h * 0.85 + d * 0.32, 42, 300), ly: gy + h * 0.4, facts: facts || [] };
  }
  function rebuildStops() {
    const raw = [];
    for (const [key, L] of ctx.landmarks) {
      const m = L.meta || {}, a = m.anchor;
      if (m.minor || !a || (!a[0] && !a[1] && key !== 'tech_green')) continue;
      let top = null, r = 40;
      if (L.group) {
        _box.setFromObject(L.group);
        if (!_box.isEmpty() && _box.max.x - _box.min.x < 700 && _box.max.z - _box.min.z < 700) { r = Math.max(_box.max.x - _box.min.x, _box.max.z - _box.min.z) / 2; top = _box.max.y; }
      }
      if (raw.some((s) => Math.hypot(s.x - a[0], s.z - a[1]) < 45)) continue;
      raw.push(makeStop(m.name || key, a[0], a[1], top, r, Array.isArray(m.facts) ? m.facts : []));
    }
    if (raw.length < 3) for (const [n, x, z] of FALLBACK_STOPS) if (!raw.some((s) => Math.hypot(s.x - x, s.z - z) < 60)) raw.push(makeStop(n, x, z, null, 40, []));
    const out = raw.length ? [raw.shift()] : [];
    while (raw.length) {
      const l = out[out.length - 1];
      let bi = 0, bd = Infinity;
      raw.forEach((s, i) => { const d = (s.x - l.x) ** 2 + (s.z - l.z) ** 2; if (d < bd) { bd = d; bi = i; } });
      out.push(raw.splice(bi, 1)[0]);
    }
    Object.assign(fly, { stops: out, n: ctx.landmarks.size, i: 0, t: 0, tin: 0, a0: 0.6, prev: null });
    teleDirty = true;
  }
  const orbit = (s, ang, out) => out.set(s.x + Math.sin(ang) * s.d, s.y, s.z + Math.cos(ang) * s.d);
  ctx.cameraDrivers.title = (dt) => {
    if (fly.n !== ctx.landmarks.size) rebuildStops();
    const S = fly.stops;
    if (!S.length) return;
    fly.t += dt;
    const cur = S[fly.i];
    if (reduced()) {   // one still view per stop, changed under a fade (the page behind the canvas is navy)
      orbit(cur, fly.a0, camera.position);
      camera.position.y = Math.max(camera.position.y, ctx.heightAt(camera.position.x, camera.position.z) + 24);
      camera.lookAt(_l.set(cur.x, cur.ly, cur.z));
      fly.tin = 0;
      if (fly.t > DWELL && S.length > 1) {
        fly.t = -0.2;
        ctx.canvas.animate([{ opacity: 1 }, { opacity: 0 }, { opacity: 1 }], 400);
        setTimeout(() => { fly.i = (fly.i + 1) % S.length; fly.prev = null; teleDirty = true; }, 200);
      }
      return;
    }
    if (fly.prev && fly.t < fly.tin) {
      const e = ss(fly.t / fly.tin);
      orbit(fly.prev, fly.pa0 + ORBIT_W * (fly.pt0 + fly.t), _p).lerp(orbit(cur, fly.a0 + ORBIT_W * fly.t, _q), e);
      _p.y += Math.sin(Math.PI * e) * fly.bump;
      _l.set(fly.prev.x, fly.prev.ly, fly.prev.z).lerp(_m.set(cur.x, cur.ly, cur.z), ss(fly.t / (fly.tin * 0.85)));
    } else {
      orbit(cur, fly.a0 + ORBIT_W * fly.t, _p);
      _l.set(cur.x, cur.ly, cur.z);
    }
    const floor = ctx.heightAt(_p.x, _p.z) + 24;
    if (_p.y < floor) _p.y = floor;
    camera.position.copy(_p);
    camera.lookAt(_l);
    if (fly.t > fly.tin + DWELL && S.length > 1) {
      const prev = cur;
      fly.prev = prev; fly.pa0 = fly.a0; fly.pt0 = fly.t;
      fly.i = (fly.i + 1) % S.length;
      const next = S[fly.i], dist = Math.hypot(next.x - prev.x, next.z - prev.z);
      fly.a0 = Math.atan2(prev.x - next.x, prev.z - next.z);
      fly.tin = Math.min(11, 4 + dist / 200); fly.bump = Math.min(150, dist * 0.12); fly.t = 0;
      teleDirty = true;
    }
  };
  const tele = { k: $('.rb-tele-k'), i: $('.rb-tele-i'), n: $('.rb-tele-n'), c: $('.rb-tele-c'), f: $('.rb-tele-f'), clock: $('.rb-tele-clock'), alt: $('.rb-tele-alt'), bar: $('.rb-tele-bar i') };
  function teleTick() {
    const S = fly.stops;
    if (!S.length) return;
    const s = S[fly.i];
    if (teleDirty) {
      teleDirty = false;
      const [lat, lon] = ctx.unproj(s.x, s.z);
      setText(tele.i, `${pad2(fly.i + 1)}/${pad2(S.length)}`);
      setText(tele.n, s.name);
      setText(tele.c, `${lat.toFixed(5)}° N  ${Math.abs(lon).toFixed(5)}° W`);
      setText(tele.f, s.facts.slice(0, 2).join(' · '));
    }
    setText(tele.k, fly.prev && fly.t < fly.tin ? 'En route' : 'Orbit');
    setText(tele.clock, `${clockStr()} EDT`);
    setText(tele.alt, `ALT ${Math.round(ELEV0 + camera.position.y)} m`);
    tele.bar.style.transform = `scaleX(${clamp(fly.t / (fly.tin + DWELL), 0, 1).toFixed(3)})`;
  }

  // The player's name: a field in Customize and in Settings.
  const NAME = '<div class="rb-k">Your name</div><input class="rb-text" data-name maxlength="20" autocomplete="off" aria-label="Your name"><div class="rb-note">Other players see it above your head and in the chat.</div>';
  function bindName(body) {
    const nm = body.querySelector('[data-name]');
    if (!nm) return;
    nm.value = ctx.multiplayer.name;
    nm.onchange = () => { nm.value = ctx.multiplayer.setName(nm.value); };
    nm.onkeydown = (e) => { if (/^(Escape|Enter|NumpadEnter)$/.test(e.code)) { e.stopPropagation(); nm.blur(); } };   // saves; the next Esc closes the panel
  }

  // ---------------------------------------------------------------- character editor (cameraDrivers.editor)
  const ed = { t: 1, orbit: 0, s: new THREE.Vector3(), l: new THREE.Vector3(), drag: null, dx: 0 };
  ctx.cameraDrivers.editor = (dt) => {
    const A = ctx.avatar;
    ed.t = Math.min(1, ed.t + dt / 0.9);
    const yaw = A.yaw + ed.orbit, fx = Math.sin(yaw), fz = -Math.cos(yaw);
    const portrait = vh > vw * 1.05, d = portrait ? 4.6 : 3.3, side = portrait ? 0 : 0.7;
    _q.set(A.pos.x + fx * d, A.pos.y + (portrait ? 1.35 : 1.3), A.pos.z + fz * d);
    _m.set(A.pos.x + fz * side, A.pos.y + (portrait ? 0.45 : 0.98), A.pos.z - fx * side);
    const e = ss(ed.t);
    camera.position.copy(ed.s).lerp(_q, e);
    camera.lookAt(_l.copy(ed.l).lerp(_m, e));
  };
  function enterEditor() {
    ed.t = 0; ed.orbit = 0;
    ed.s.copy(camera.position);
    camera.getWorldDirection(_dir);
    ed.l.copy(camera.position).addScaledVector(_dir, 12);
    buildEditor();
    focusFirst('.rb-ed-body button, .rb-ed-act .rb-btn-p');
  }
  function editorDone() { sfx.back(); ctx.setState(editorFrom === 'pause' ? 'pause' : 'title'); }
  const edLayer = $('.rb-editor');
  edLayer.addEventListener('pointerdown', (e) => { if (e.target.closest('.rb-ed')) return; ed.drag = e.pointerId; ed.dx = e.clientX; edLayer.setPointerCapture(e.pointerId); });
  edLayer.addEventListener('pointermove', (e) => { if (e.pointerId !== ed.drag) return; ed.orbit = clamp(ed.orbit + (e.clientX - ed.dx) * 0.01, -Math.PI, Math.PI); ed.dx = e.clientX; });
  const endDrag = (e) => { if (e.pointerId === ed.drag) ed.drag = null; };
  edLayer.addEventListener('pointerup', endDrag); edLayer.addEventListener('pointercancel', endDrag);

  const COLORS = { '#003057': 'Navy', '#B3A369': 'Tech Gold', '#F2F2EE': 'White', '#8E9194': 'Gray', '#EAAA00': 'Buzz Gold', '#26282B': 'Black',
    '#1F1813': 'Black', '#3B2519': 'Dark brown', '#6B4229': 'Brown', '#9B4F2B': 'Auburn', '#D5B06E': 'Blond', '#A9A9A6': 'Silver',
    '#C3B091': 'Khaki', '#41597C': 'Denim', '#1E2D44': 'Dark navy', '#2B2C2F': 'Black', '#7F8387': 'Gray', '#E9E6DC': 'Cream' };
  let edCats = [], edLook = null;
  function normalizeLook(src) {
    if (!src || typeof src !== 'object') return [];
    const entries = Array.isArray(src) ? src.map((e) => [e && (e.key ?? e.id ?? e.name), e]) : Object.entries(src);
    const out = [];
    for (const [key, v] of entries) {
      if (key == null || !v) continue;
      const vals = Array.isArray(v) ? v : v.options || v.values || v.choices || v.colors || v.items;
      if (!Array.isArray(vals) || !vals.length) continue;
      const label = (!Array.isArray(v) && (v.label || v.title)) || pretty(key);
      out.push({
        key, label, options: vals.map((o) => (o && typeof o === 'object'
          ? { value: o.value ?? o.id ?? o.key ?? o.name ?? o.color ?? o.hex, label: String(o.label ?? o.name ?? o.value ?? ''), color: colorOf(o.color ?? o.hex ?? o.value) }
          : { value: o, label: String(o), color: colorOf(o) })),
      });
    }
    return out;
  }
  function buildEditor() {
    const body = $('.rb-ed-body'), A = ctx.avatar;
    body.textContent = '';
    if (ctx.multiplayer) { el('div', 'rb-ed-row', body).innerHTML = NAME; bindName(body); }
    edCats = normalizeLook(A.LOOK_OPTIONS);
    $('[data-act="random"]').style.display = edCats.length ? '' : 'none';
    if (!edCats.length || typeof A.applyLook !== 'function') {
      edCats = [];
      el('div', 'rb-note', body, 'Character options load with the player module. Nothing to change yet.');
      return;
    }
    edLook = { ...(A.look || {}) };
    for (const cat of edCats) {
      const row = el('div', 'rb-ed-row', body);
      const k = el('div', 'rb-k', row, cat.label);
      cat.val = el('b', null, k);
      const box = el('div', 'rb-ed-opts', row);
      cat.btns = cat.options.map((o) => {
        const b = el('button', o.color ? 'rb-sw' : 'rb-chip', box, o.color ? null : o.label);
        if (o.color) {
          o.label = cat.key === 'skin' ? `Tone ${cat.options.indexOf(o) + 1} of ${cat.options.length}` : COLORS[o.color.toUpperCase()] || o.label;
          b.style.setProperty('--c', o.color); b.title = o.label; b.setAttribute('aria-label', `${cat.label}: ${o.label}`);
        }
        b.onclick = () => { edLook[cat.key] = o.value; applyLook(); sfx.tick(); };
        return b;
      });
    }
    markLook();
  }
  function markLook() {
    for (const cat of edCats) {
      let label = '';
      cat.options.forEach((o, i) => { const on = same(edLook[cat.key], o.value); cat.btns[i].classList.toggle('on', on); cat.btns[i].setAttribute('aria-pressed', String(on)); if (on) label = o.label; });
      cat.val.textContent = label;
    }
  }
  function applyLook() {
    try { const l = ctx.avatar.applyLook({ ...edLook }); if (l && typeof l === 'object') edLook = { ...l }; } catch (e) { ctx.report('ui editor', e); }
    markLook();
  }
  function editorRandom() {
    if (!edCats.length) return;
    for (const cat of edCats) edLook[cat.key] = cat.options[(Math.random() * cat.options.length) | 0].value;
    applyLook(); sfx.select();
  }

  // ---------------------------------------------------------------- sheets: settings, controls, credits
  let hourDrag = false;
  // Graphics rows (core/quality.js has what they do): [row, name, [value, label]..., hint].
  const GFX = [
    ['quality', 'Quality', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], 'Auto is best for most. If the game stutters, choose Low. The rows below follow this one while they are on Auto.'],
    ['sharp', 'Sharpness', [['1', '100 %'], ['0.75', '75 %'], ['0.5', '50 %']], 'Lower is blurrier but runs smoother, most of all on a big screen.'],
    ['shadows', 'Shadows', [['full', 'Full'], ['simple', 'Simple'], ['off', 'Off']], 'Simple: softer, and only near you. Off runs smoothest.'],
    ['trees', 'Trees and scenery', [['full', 'Full'], ['simple', 'Simple']], 'Simple: plainer trees and grass, and fewer details far away. Runs smoother.'],
    ['traffic', 'Traffic', [['on', 'On'], ['off', 'Off']], 'Cars on the streets and the highways. Off runs smoother. The buses, trains and streetcar you can ride stay.'],
    ['people', 'People', [['on', 'On'], ['off', 'Off']], 'Students on the paths. Off runs smoother. Other players, and the students in a game, stay.'],
  ];
  const gfxRow = ([row, name, values, hint]) => `<div class="rb-gfx"><div class="rb-k">${name}</div>
    <div class="rb-seg" role="group" aria-label="${name}" aria-describedby="rb-gfx-${row}" data-gfx data-set="${row}">${[['auto', 'Auto'], ...values].map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('')}</div>
    <div class="rb-note" id="rb-gfx-${row}">${hint}</div></div>`;
  function buildSettings(body) {
    body.innerHTML = `
      <section><h3 class="rb-k rb-gfx-h">Graphics</h3>
        <div class="rb-note rb-q-note"></div>
        ${GFX.map(gfxRow).join('')}</section>
      <section><div class="rb-k">Time of day <b class="rb-hour-v"></b></div>
        <input class="rb-range" type="range" aria-label="Time of day" data-set="hour" min="0" max="24" step="0.05">
        <div class="rb-seg" role="group" aria-label="Speed of time" data-set="speed"><button data-v="paused">Paused</button><button data-v="slow">Slow</button><button data-v="normal">Normal</button><button data-v="fast">Fast</button></div>
        <div class="rb-note rb-time-note"></div></section>
      <section><div class="rb-k">Look sensitivity <b class="rb-sens-v"></b></div>
        <input class="rb-range" type="range" aria-label="Look sensitivity" data-set="sens" min="0.2" max="3" step="0.05">
        <label class="rb-check"><input type="checkbox" data-set="invertY"> Invert vertical look</label>
        <div class="rb-k rb-keyonly" style="margin-top:14px">Arrow keys</div>
        <div class="rb-seg rb-keyonly" role="group" aria-label="Arrow keys" data-set="arrows"><button data-v="look">Look</button><button data-v="move">Move</button></div>
        <div class="rb-note rb-keyonly">On foot and as Buzz. Vehicles always steer with them.</div></section>
      ${touch() ? `<section><div class="rb-k">Button size</div>
        <div class="rb-seg" role="group" aria-label="Button size" data-set="btn"><button data-v="small">Small</button><button data-v="normal">Normal</button><button data-v="large">Large</button></div>
        <div class="rb-k" style="margin-top:14px">Buttons under</div>
        <div class="rb-seg" role="group" aria-label="Buttons under" data-set="hand"><button data-v="left">Left thumb</button><button data-v="right">Right thumb</button></div></section>` : ''}
      <section><div class="rb-k">Motion</div>
        <div class="rb-seg" role="group" aria-label="Motion" data-set="motion"><button data-v="system">System</button><button data-v="reduced">Reduced</button><button data-v="full">Full</button></div></section>
      <section><div class="rb-k">Driving</div>
        <label class="rb-check"><input type="checkbox" data-set="stops"> Traffic stops</label>
        <div class="rb-note">A patrol car may wave you to the side of a campus street when you drive far too fast. It costs nothing but a few seconds.</div></section>
      <section><div class="rb-k">Volume <b class="rb-vol-v"></b></div>
        <input class="rb-range" type="range" aria-label="Volume" data-set="volume" min="0" max="1" step="0.01">
        <div class="rb-k" style="margin-top:14px">Ambience <b class="rb-amb-v"></b></div>
        <input class="rb-range" type="range" aria-label="Ambience" data-set="ambience" min="0" max="1" step="0.01"></section>
      <section><div class="rb-k rb-keyonly">HUD size</div>
        <div class="rb-seg rb-keyonly" role="group" aria-label="HUD size" data-set="hud"><button data-v="auto">Auto</button><button data-v="1">100 %</button><button data-v="1.25">125 %</button><button data-v="1.5">150 %</button></div>
        <div class="rb-k" style="margin-top:14px">HUD detail</div>
        <div class="rb-seg" role="group" aria-label="HUD detail" data-set="compact"><button data-v="full">Full</button><button data-v="compact">Compact</button></div>
        <label class="rb-check rb-keyonly"><input type="checkbox" data-set="keys"> Show the keys at the bottom</label></section>
      ${ctx.multiplayer ? `<section>${NAME}</section>` : ''}
      <section><button class="rb-btn" data-act="replay">Replay the field guide</button></section>`;
    bindName(body);
    const set = (k) => body.querySelector(`[data-set="${k}"]`);
    set('hour').value = ctx.clock.hour; set('sens').value = S.sens; set('volume').value = S.volume; set('ambience').value = S.ambience; set('invertY').checked = !!S.invertY; set('keys').checked = !!S.keys; set('stops').checked = !!S.stops;
    body.querySelectorAll('.rb-range').forEach(fillRange);
    set('hour').addEventListener('pointerdown', () => { hourDrag = true; });
    set('hour').addEventListener('pointerup', () => { hourDrag = false; });
    settingsTick();
  }
  // Settings controls, delegated once on the sheet body.
  const sheetBody = $('.rb-sheet-body');
  sheetBody.addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]');
    if (!b || sheetName !== 'settings') return;
    const k = b.parentElement.dataset.set, v = b.dataset.v;
    if ('gfx' in b.parentElement.dataset) ctx.setQuality(k, v);
    if (k === 'speed') { S.speed = v; applySettings(); saveSettings(); }
    if (/^(arrows|motion|btn|hand)$/.test(k)) { S[k] = v; applySettings(); saveSettings(); }
    if (k === 'hud') { S.hud = v; applyHud(); saveSettings(); }
    if (k === 'compact') { S.compact = v === 'compact'; applyHud(); saveSettings(); }
    sfx.tick();
    settingsTick();
  });
  sheetBody.addEventListener('input', (e) => {
    const i = e.target, k = i.dataset.set;
    if (!k || sheetName !== 'settings') return;
    if (k === 'hour') { ctx.clock.hour = +i.value % 24; ctx.save.set('hour', ctx.clock.hour); }
    if (k === 'sens') S.sens = +i.value;
    if (k === 'volume') S.volume = +i.value;
    if (k === 'ambience') S.ambience = +i.value;
    if (k === 'invertY' || k === 'keys' || k === 'stops') S[k] = i.checked;
    if (k !== 'hour') { applySettings(); saveSettings(); }
    if (i.type === 'range') fillRange(i);
    settingsTick();
  });
  sheetBody.addEventListener('change', (e) => { if (e.target.dataset.set === 'volume') sfx.tick(); });
  function fillRange(i) {
    i.setAttribute('aria-valuetext', i.dataset.set === 'hour' ? clockStr() : i.dataset.set === 'sens' ? `${(+i.value).toFixed(2)} times` : `${Math.round(i.value * 100)} %`);
    i.style.setProperty('--p', `${(((+i.value - +i.min) / (+i.max - +i.min)) * 100).toFixed(1)}%`); }
  let emaMs = 16;
  function settingsTick() {
    const body = $('.rb-sheet-body');
    if (sheetName !== 'settings') return;
    const q = ctx.quality, now = { speed: S.speed, hud: String(S.hud), compact: S.compact ? 'compact' : 'full', arrows: S.arrows, motion: S.motion, btn: S.btn, hand: S.hand };
    for (const b of body.querySelectorAll('.rb-seg button')) { const { set, gfx } = b.parentElement.dataset, on = (gfx == null ? now[set] : ctx.graphics[set] || 'auto') === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
    const less = [q.seen < 0.99 && `${Math.round(q.seen * 100)} % sharpness`, !q.shadowSize && 'no shadows', q.trees === 'simple' && 'simple scenery', !q.traffic && 'no traffic', !q.people && 'no people'];
    const own = ctx.graphics.quality, lost = own && own !== 'auto' && own !== q.name;   // (main.js: Low for one visit)
    setText(body.querySelector('.rb-q-note'), `Now: ${[q.name[0].toUpperCase() + q.name.slice(1) + (lost ? ' for this visit, because the graphics stopped' : ''), ...less.filter(Boolean)].join(', ')}. ${Math.round(1000 / emaMs)} frames a second.`);
    const hr = body.querySelector('[data-set="hour"]'), shared = document.documentElement.classList.contains('rb-mp-time');
    for (const e of [hr, ...body.querySelectorAll('[data-set="speed"] button')]) e.disabled = shared;
    setText(body.querySelector('.rb-time-note'), shared ? 'Time is shared while you are online. Everyone sees the same sky.' : 'Normal: one game hour every three minutes. 10 October, Eastern Daylight Time.');
    if (!hourDrag && Math.abs(+hr.value - ctx.clock.hour) > 0.02) { hr.value = ctx.clock.hour; fillRange(hr); }
    setText(body.querySelector('.rb-hour-v'), clockStr());
    setText(body.querySelector('.rb-sens-v'), `${(+S.sens).toFixed(2)}x`);
    setText(body.querySelector('.rb-vol-v'), `${Math.round(S.volume * 100)}%`);
    setText(body.querySelector('.rb-amb-v'), `${Math.round(S.ambience * 100)}%`);
  }
  function buildControls(body) {
    const also = { fire: ['Click'], ability: ['Right click'], forward: S.arrows === 'move' ? ['Arrows'] : [], Mouse: S.arrows === 'move' ? [] : ['Arrows'] }, seen = new Set();
    const keys = (r) => [...keysOf(r, walkSlot()), ...(also[Array.isArray(r[0]) ? (r[3] || r[0])[0] : r[0]] || [])].map((n) => `<span class="rb-cap">${n}</span>`).join('');
    let kb = '';
    for (const [k, [title, rows]] of Object.entries(CONTROLS)) {
      if (k === 'plane' && !ctx.save.get('planes', null)?.got?.length) continue;   // only once one is owned
      if (title) kb += `${kb && '</table></section>'}<section><div class="rb-k">${title}</div><table class="rb-keys">`;
      for (const r of rows) if (!seen.has(r)) { seen.add(r); kb += `<tr><td>${r[2]}</td><td>${keys(r)}</td></tr>`; }
    }
    kb += `</table></section>
      <section><div class="rb-note">Click the view to capture the mouse. Esc releases it and pauses. In the garage, drag items onto the hotbar, or hover one and press a number.</div>
        <div class="rb-note">A rocket burns fuel only with the engine on. Empty, it coasts and falls. It refuels after landing.</div></section>`;
    const tc = `
      <section><div class="rb-k">Touch</div><table class="rb-keys">
        <tr><td>Move, steer</td><td>Left thumb, anywhere on the left</td></tr><tr><td>Sprint</td><td>Push past the ring. Far up: RUN stays on</td></tr>
        <tr><td>Look</td><td>Drag on the right, also from a button</td></tr><tr><td>Zoom</td><td>Pinch</td></tr>
        <tr><td>Actions</td><td>Hex buttons, bottom right</td></tr><tr><td>Doors, cars, signs</td><td>Gold button above them</td></tr><tr><td>Walk, rocket bike, Buzz, cars</td><td>Hotbar, at the bottom</td></tr><tr><td>Get off, land</td><td>EXIT, or Walk in the hotbar</td></tr><tr><td>Inventory</td><td>GARAGE, by the hotbar</td></tr><tr><td>Map, scan, pause</td><td>Top right, the map is the small one</td></tr>
        <tr><td>YJSP rocket</td><td>THRUST burns, the stick steers, CHUTE</td></tr>
        <tr><td>Chat</td><td>Chat, bottom edge</td></tr><tr><td>Party: play a game together</td><td>Party, beside it</td></tr>
        <tr><td>Ride along</td><td>Gold button at a player's Wreck, LYRIQ, solar car or Conquest</td></tr></table></section>`;
    body.innerHTML = touch() ? tc + kb : kb + tc;
  }
  ctx.ui.controls = buildControls;   // welcome.js reads the keys of this table
  function buildCredits(body) {
    body.innerHTML = `<div class="rb-credits"><section>
      <p><b>GT Simulator</b>: Georgia Tech at 1:1.</p>
      <p><b>Map data</b> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, ODbL. The baked campus data is a derivative database under the ODbL.</p>
      <p><b>Elevation</b> AWS Terrain Tiles (Mapzen Terrarium) from USGS 3DEP / NED, public domain.</p>
      <p><b>Typeface</b> JetBrains Mono, SIL Open Font License 1.1.</p>
      <p>Hive theme: Tech Navy, Tech Gold, Buzz Gold. Font: JetBrains Mono (OFL).</p>
      <p><b>Engine</b> three.js (MIT). Every sound is synthesised in code.</p></section></div>`;
  }

  // ---------------------------------------------------------------- HUD: readout, place banners
  const hintEl = $('.rb-hint');
  hintEl.style.transition = 'opacity .6s';
  const ro = { em: $('.rb-ro-place em'), name: $('.rb-ro-place span'), sub: $('.rb-ro-sub'), clock: $('.rb-ro-clock'), mode: $('.rb-ro-mode'), coords: $('.rb-ro-coords'), tele: $('.rb-ro-tele') };
  const pw = { a: $('.rb-pw-a'), b: $('.rb-pw-b') };
  function clockStr() { const h = ((ctx.clock.hour % 24) + 24) % 24, hh = Math.floor(h); return `${pad2(hh)}:${pad2(Math.floor((h - hh) * 60))}`; }
  const coordStr = (x, z) => { const [lat, lon] = ctx.unproj(x, z), d = innerWidth < 400 ? 4 : 5; return `${lat.toFixed(d)}° N  ${Math.abs(lon).toFixed(d)}° W`; };
  const CARD = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  let hdg = 0, lastPX = NaN, lastPZ = NaN, lastImp = -1, lastBanner = '', lastBannerAt = -1e9;
  const shownAt = new Map();
  function placeLines() {
    if (ctx.inside?.key === 'marta' && !ctx.mapPos) return [null, ctx.inside.name, 'MARTA'];   // its name, not that of what stands above
    if (ctx.area) return [null, ctx.inside?.name || 'Hartsfield-Jackson Airport', 'Atlanta, Georgia'];   // the airport (src/airport), off the campus' places
    const imp = places.imp >= 0 ? places.list[places.imp] : null, best = ctx.inside && imp?.lm === ctx.inside.key ? imp : places.best >= 0 ? places.list[places.best] : null;   // in a landmark's room: the landmark, not a part of it
    const P = here(), st = (!best || best.kind === 'district') ? streetAt(P) : best.open && streetAt(P, true);
    if (st) return [null, st, best ? best.name : 'Atlanta, Georgia'];
    return [best, best ? best.name : 'Atlanta', imp && imp !== best ? imp.name : best ? best.sub || (imp ? '' : 'Atlanta, Georgia') : 'Georgia, USA'];
  }
  const here = () => ctx.mapPos || ctx.avatar.pos;   // aboard a train the maps follow the train, not the room you stand in
  function placeTick() {
    const P = here();
    places.query(P.x, P.z);
    const [best, l1, l2] = placeLines();
    setText(ro.em, best && best.letters ? best.letters : '');
    setText(ro.name, l1);
    setText(ro.sub, l2.length > 30 ? l2.split(/[,;:·]/)[0].trim() : l2);   // the first clause: the line has room for about 30
    const imp = places.imp >= 0 ? places.list[places.imp] : null, now = performance.now();
    if (imp && imp.kind !== 'district' && ctx.inside?.key !== 'marta' && (forceBanner || (places.imp !== lastImp && !(lastPX === lastPX && places.contains(imp, lastPX, lastPZ))))) {
      const recent = now - (shownAt.get(imp) ?? -1e9) < 45000 || (imp.name === lastBanner && now - lastBannerAt < 45000);
      if (forceBanner || !recent) {
        showBanner(imp.name, imp.letters || imp.sub || '', 3800, imp.kind === 'landmark' ? 'Landmark' : 'Entering', true);
        shownAt.set(imp, now); lastBanner = imp.name; lastBannerAt = now;
      }
    }
    if (imp && IMPORTANT.has(imp.lm) && !ctx.inside) markLog('seen', imp.lm);
    forceBanner = false;
    lastImp = places.imp; lastPX = P.x; lastPZ = P.z;
  }
  function readoutTick() {
    const A = ctx.avatar, P = here(), m = A.modes?.get?.(A.mode);
    setText(ro.clock, clockStr());
    setText(ro.mode, String((m && m.label) || A.mode || 'walk').toUpperCase());
    setText(ro.coords, coordStr(P.x, P.z));
    const fly = A.mode.startsWith('plane:');
    hintEl.style.opacity = fly ? '0' : '';
    const deg = Math.round((((hdg * 180) / Math.PI) % 360 + 360) % 360) % 360;
    setText(cmp.hdg, `${String(deg).padStart(3, '0')}°`);
    const on = ctx.activity, may = on?.allow;
    root.classList.toggle('rb-nobar', !!on && !(may?.length > 1));
    root.classList.toggle('rb-noexit', !!on && !may?.includes('walk'));
    if (touch()) {   // riding: the speed, and the height where it matters
      const up = A.mode === 'buzz' || /^(rocket|plane):/.test(A.mode), h = up ? Math.max(0, A.pos.y - ctx.heightAt(A.pos.x, A.pos.z)) : 0, R = A.mode.startsWith('rocket:') && ctx.rockets?.state(A.mode.slice(7)), fuel = R && (100 * R.fuel) / R.st.burn;
      const Q = fly && ctx.planes?.state(), pw = Q && !Q.chute ? Math.round(100 * Q.thr) : -1;   // a plane: kt and ft, its power bar, flaps and cue (its own panel is desktop only)
      ctx.ui.panel('speed', up || /^(rocket-bike|wreck|trike|veh:(?!skyview))/.test(A.mode) ? `${pw >= 0 ? `<b>${Math.round(A.vel.length() / 0.514444)}</b> kt · ${Math.round(Q.agl * 3.281)} ft` : `<b>${Math.round(A.vel.length() * 2.237)}</b> mph${up ? ` · ${h < 2000 ? `${Math.round(h)} m` : `${(h / 1000).toFixed(1)} km`}` : ''}`}${R ? `<div class="rb-fuel" role="img" aria-label="Fuel ${Math.round(fuel)}%"><i style="width:${fuel.toFixed(1)}%${fuel < 25 ? ';background:#E0573A' : ''}"></i></div>` : ''}${pw >= 0 ? `<div class="rb-fuel" role="img" aria-label="Power ${pw}%"><i style="width:${pw}%"></i></div>Power ${pw}% · flaps ${Q.flapsName}${Q.cue ? ` · <span style="color:${/STALL/.test(Q.cue) ? '#E0573A' : '#EAAA00'};font-weight:700">${Q.cue}</span>` : ''}` : ''}` : null, 'rb-spd');
    }
    setText(ro.tele,`ELEV ${Math.round(ELEV0 + (ctx.inside ? ctx.heightAt(P.x, P.z) : A.pos.y))} m · ${A.vel.length().toFixed(1)} m/s · ${CARD[Math.round(deg / 45) % 8]}`);
  }
  function pauseTick() {
    const P = here();
    places.query(P.x, P.z);
    const [best, l1, l2] = placeLines();
    setText(pw.a, `${best && best.letters ? `${best.letters} ` : ''}${l1}${l2 ? ` · ${l2}` : ''}`);
    if (ctx.activity) setText(row('stop').querySelector('.rb-mi-t'), ctx.inside && ctx.activity === ctx.interiors?.visit ? `Leave ${ctx.inside.name}` : ctx.activity.quit || `Quit ${ctx.activity.name}`);   // a train takes you to the next station while you pause
    setText(pw.b, `${clockStr()} EDT · ${DATE} · ${coordStr(P.x, P.z)}`);
  }

  // ---------------------------------------------------------------- compass tape
  const cmp = { strip: $('.rb-cmp-strip'), hdg: $('.rb-cmp-hdg'), win: 360, ppd: 2.6, pips: [], x: NaN };
  cmp.strip.style.width = `${360 * 3 * cmp.ppd}px`;
  cmp.strip.style.setProperty('--tick', `${5 * cmp.ppd}px`);
  for (let d = -360; d <= 720; d += 15) {
    const n = ((d % 360) + 360) % 360, s = el('span', n % 45 === 0 ? 'c' : '', cmp.strip, n % 45 === 0 ? CARD[n / 45] : String(n));
    s.style.left = `${(d + 360) * cmp.ppd}px`;
  }
  for (let i = 0; i < 8; i++) cmp.pips.push(el('i', 'rb-cmp-pip', $('.rb-cmp-win')));
  function compassFrame() {
    const deg = (((hdg * 180) / Math.PI) % 360 + 360) % 360;
    const x = Math.round((-(deg + 360) * cmp.ppd + cmp.win / 2) * 10) / 10;
    if (x !== cmp.x) { cmp.x = x; cmp.strip.style.transform = `translate3d(${x}px,0,0)`; }
    for (let i = 0; i < cmp.pips.length; i++) {
      const w = wp.slots[i], pip = cmp.pips[i];
      if (!w || !w.m) { if (pip._on) { pip._on = false; pip.style.display = 'none'; } continue; }
      let b = (Math.atan2(w.m.x - camera.position.x, -(w.m.z - camera.position.z)) * 180) / Math.PI - deg;
      b = ((b + 540) % 360) - 180;
      const px = cmp.win / 2 + b * cmp.ppd;
      if (px < 8 || px > cmp.win - 8) { if (pip._on) { pip._on = false; pip.style.display = 'none'; } continue; }
      if (!pip._on) { pip._on = true; pip.style.display = ''; }
      pip.style.setProperty('--c', markerColor(w.m.color));
      pip.style.transform = `translateX(${px.toFixed(1)}px)`;
    }
  }

  // ---------------------------------------------------------------- minimap
  const miniEl = $('.rb-mini'), miniC = miniEl.querySelector('canvas'), miniG = miniC.getContext('2d'), miniR = $('.rb-mini-r');
  const mini = { size: 176, x: NaN, z: NaN, h: NaN, yaw: NaN, r: 140, rr: 0, n: 0 };
  miniEl.addEventListener('click', () => { if (ctx.state === 'play') openMap(); });
  function miniFrame() {
    if (!miniSized) {
      const css = miniC.getBoundingClientRect().width || 176;
      mini.size = Math.round(css * Math.min(2, devicePixelRatio || 1));
      miniC.width = miniC.height = mini.size;
      miniSized = true; mini.x = NaN;
    }
    const A = ctx.avatar, P = here(), target = ctx.mapFit?.mini || (A.mode === 'buzz' || /^(rocket|plane):/.test(A.mode) ? 420 : A.mode === 'wreck' ? 240 : 140);
    mini.r += (target - mini.r) * 0.06;
    const others = ctx.multiplayer?.shown || [], has = ctx.markers.size > 0 || others.length > 0 || ctx.mapOverlay;   // shown: players a game lets the maps show
    if (Math.abs(P.x - mini.x) < 0.25 && Math.abs(P.z - mini.z) < 0.25 && Math.abs(hdg - mini.h) < 0.003 && Math.abs(A.yaw - mini.yaw) < 0.01
      && Math.abs(mini.r - mini.rr) < 0.5 && !(has && ++mini.n % 6 === 0)) return;
    mini.x = P.x; mini.z = P.z; mini.h = hdg; mini.yaw = A.yaw; mini.rr = mini.r;
    drawMinimap(miniG, art, mini.size, P.x, P.z, hdg, A.yaw, mini.r, ctx.markers, markerColor, others);
    ctx.mapOverlay?.(miniG, mini.size / 2 / mini.r, P.x, P.z, hdg);   // a game's own drawing (Last Jacket Standing: its rings), heading up as the minimap
    setText(miniR, `${Math.round(mini.r * 2 / 10) * 10} m`);
  }

  // ---------------------------------------------------------------- full map (M)
  const fm = {
    c: $('.rb-map-c'), cur: $('.rb-map-cur'), s: 1, at: 0, vx: 0, vz: 0, W: 0, H: 0, dpr: 1, dirty: false, labels: [], ptrs: new Map(), down: null,
    open() {
      fm.vx = here().x; fm.vz = here().z; fm.s = touch() ? 0.7 : 0.95;
      Object.assign(fm, ctx.mapFit?.fm);   // a game's view of its whole field ({ vx, vz, s }: Last Jacket Standing in the air)
      fm.resize(); fm.labels = buildLabels(); fm.pins = gamePins(); fm.dirty = true;   // the world is paused while the map is open
      // A pin on a landmark's own spot (Field goals, Late for Class, Steal the T) is drawn beside the gold one: fmDraw sets dx dy (px).
      for (const p of fm.pins) for (const l of fm.labels) {
        const x = p.x - l.x, z = p.z - l.z, d = Math.hypot(x, z);
        if (l.f === 'l' && d < 25) p.by = d > 0.5 ? { d, x: x / d, z: z / d } : { d: 0, x: 1, z: 0 };
      }
      fm.kb = false; pick(null);
      $('.rb-lg-mp').style.display = ctx.multiplayer ? '' : 'none';   // that module loads after this one
      setText(fm.cur, coordStr(fm.vx, fm.vz));
      $('.rb-map-tip').textContent = touch() ? 'Drag to pan · pinch to zoom · tap a place' : 'Drag or arrows to pan · wheel or + - to zoom · click a place';
      fm.hud = [...root.querySelectorAll('.rb-map-head, .rb-map-legend, .rb-map-tip')].map((e) => { const b = e.getBoundingClientRect(); return [b.left - 4, b.top - 4, b.right + 4, b.bottom + 4]; });
    },
    close() { fm.ptrs.clear(); },
    resize() { fm.W = vw; fm.H = vh; fm.dpr = Math.min(2, devicePixelRatio || 1); fm.c.width = Math.round(vw * fm.dpr); fm.c.height = Math.round(vh * fm.dpr); fm.dirty = true; },
  };
  fm.g = fm.c.getContext('2d');
  function openMap(target, back = ctx.state) {   // target { x, z, name }: centre on it with its card open
    if (overlay || modal) return;
    guideDo(2);
    mapReturn = back;
    overlay = 'map'; root.dataset.overlay = 'map';
    if (ctx.state === 'play') ctx.setState('pause');
    fm.open(); sfx.open(); updateHint();
    focusFirst('[data-z="close"]');
    if (!target) return;
    fm.s = Math.max(fm.s, 1.2);
    fm.vx = target.x - (phoneish() && vw > vh ? vw / 4 / fm.s : 0); fm.vz = target.z;   // landscape phones: right of the card
    const near = fmItems().filter((q) => (target.lm ? q.lm === target.lm : Math.hypot(q.x - target.x, q.z - target.z) < 25)).sort((a, b) => (b.name === target.name) - (a.name === target.name))[0];
    pick(near || { x: target.x, z: target.z, name: target.name || 'Place', kind: 'Place', text: '' });
  }
  // What the map can select: gold labels, pins and live markers. Everything else goes through places.query (pickAt).
  function fmItems() {
    const L = [];
    for (const l of fm.labels) if (l.f === 'l') L.push({ x: l.x, z: l.z, name: ctx.landmarks.get(l.k)?.meta.name || l.t, lm: l.k, kind: 'Landmark', text: ctx.landmarks.get(l.k)?.meta.facts?.[0] || '' });
    for (const p of fm.pins) L.push({ x: p.x, z: p.z, name: p.title || p.t, kind: PIN_KIND[p.cat], text: p.text || '', pin: p });
    for (const [k, m] of ctx.markers) if (k !== 'ui:pin' && !pinned(k)) L.push({ x: m.x, z: m.z, name: String(m.label || 'Marker'), kind: 'Place', text: m.text || '', to: m.to });
    return L;
  }
  function pickAt(cx, cy) {
    const s = fm.s, wx = fm.vx + (cx - fm.W / 2) / s, wz = fm.vz + (cy - fm.H / 2) / s;
    let best = null, bd = touch() ? 26 : 18;
    for (const q of fmItems()) { const d = Math.hypot((q.x - wx) * s + (q.pin?.dx || 0), (q.z - wz) * s + (q.pin?.dy || 0)); if (d < bd) { bd = d; best = q; } }
    if (!best) {
      places.query(wx, wz);
      const p = places.best >= 0 && places.list[places.best].kind !== 'campus' ? places.list[places.best] : null;
      if (p && IMPORTANT.has(p.lm)) best = fmItems().find((q) => q.lm === p.lm);
      const big = p && Math.min(p.maxx - p.minx, p.maxz - p.minz) > 120;   // a district or a park: the spot you clicked, not its middle
      best ||= p ? { x: big ? wx : p.cx, z: big ? wz : p.cz, name: p.name, kind: 'Place', text: p.facts?.[0] || p.sub || '', r: big ? 0 : Math.min(p.maxx - p.minx, p.maxz - p.minz) / 2 + 8 }
        : { x: wx, z: wz, name: 'Dropped pin', label: 'Waypoint', kind: 'Place', text: coordStr(wx, wz) };
    }
    sfx.tick(); pick(best);
  }
  // The place card: what is selected, how far, and what you can do about it.
  const card = $('.rb-map-card'), cardPin = card.querySelector('[data-card="pin"]'), cardGo = card.querySelector('[data-card="travel"]');
  const goal = (q) => { const a = ARRIVE[q.lm] || q.to; return { x: a ? a[0] : q.x, z: a ? a[1] : q.z }; };   // where its waypoint goes
  const pinIsAt = (q) => { const m = ctx.markers.get('ui:pin'), g = goal(q); return !!m && Math.hypot(m.x - g.x, m.z - g.z) < 2; };
  function pick(q) {
    fm.sel = q; fm.dirty = true;
    card.hidden = !q;
    $('.rb-map').classList.toggle('sel', !!q);
    if (!q) return;
    const A = ctx.avatar, P = here(), g = goal(q);
    setText(card.querySelector('.rb-k'), q.kind); setText(card.querySelector('h2'), q.name); setText(card.querySelector('p'), q.text || '');
    setText(card.querySelector('.rb-map-d'), `${fmtDist(Math.hypot(g.x - P.x, g.z - P.z))} from you`);
    setText(cardPin, pinIsAt(q) ? 'Clear waypoint' : 'Set waypoint');
    cardGo.hidden = !ARRIVE[q.lm];
    const no = cardGo.hidden ? '' : ctx.activity && !ctx.inside ? ctx.activity.why || `Finish ${ctx.activity.name} first` : ctx.inside ? 'Step outside first' : A.mode !== 'walk' && A.mode !== 'rocket-bike' ? 'Land or get out first'
      : !OPEN.includes(q.lm) && !log.seen.includes(q.lm) ? 'Visit once to travel here' : '';
    cardGo.disabled = !!no;
    setText(cardGo, no || 'Travel');
  }
  card.addEventListener('click', (e) => {
    const b = e.target.closest('[data-card]'), q = fm.sel;
    if (!b || !q) return;
    if (b.dataset.card === 'close') { sfx.back(); pick(null); if (!touch()) fm.c.focus({ preventScroll: true }); return; }
    if (b.dataset.card === 'pin') { sfx.tick(); setPin(pinIsAt(q) ? null : { ...goal(q), label: q.label || q.name, r: ARRIVE[q.lm] ? 0 : q.r }); return pick(q); }
    const [x, z, deg, y] = ARRIVE[q.lm];
    mapReturn = 'play';
    closeMap();
    if (pinIsAt(q)) setPin(null);
    travel(x, z, (deg * Math.PI) / 180, () => showBanner(q.name, q.text, 3800, 'Landmark', false), y);
  });
  // The one waypoint of the player's own, marker 'ui:pin', kept in the save 'pin'.
  function setPin(p) {
    if (!p) { ctx.markers.delete('ui:pin'); ctx.save.set('pin', null); return; }
    const t = String(p.label || 'Waypoint'), label = t.length > 24 ? `${t.slice(0, 23).trimEnd()}…` : t;
    ctx.markers.set('ui:pin', { x: p.x, z: p.z, label, color: '#EAAA00', kind: 'pin', r: +p.r || 0 });
    ctx.save.set('pin', { x: p.x, z: p.z, label, r: +p.r || 0 });
  }
  function closeMap() {
    if (overlay !== 'map') return;
    overlay = null; delete root.dataset.overlay;
    fm.close(); sfx.back();
    if (mapReturn === 'play' && ctx.state === 'pause') { ctx.setState('play'); input.requestLock(); } else if (ctx.state === 'pause') pauseTick();
    updateHint();
  }
  function buildLabels() {
    const L = streetLabels.slice();
    for (const p of places.list) {
      if (p.alias) continue;
      if (p.kind === 'campus') continue;
      if (p.kind === 'district') L.push({ x: p.cx, z: p.cz, t: p.name.toUpperCase(), pri: 1, min: 0, f: 'd' });
      else if (p.kind === 'landmark') { if (!IMPORTANT.has(p.lm)) L.push({ x: p.cx, z: p.cz, t: p.name, pri: 5, min: 1.5, f: 'b' }); }
      else if (p.kind === 'area' && p.important) L.push({ x: p.cx, z: p.cz, t: p.name, pri: 3, min: 0.55, f: 'a' });
      else if (p.kind === 'greek') L.push({ x: p.cx, z: p.cz, t: p.letters, t2: `${p.letters} ${p.name}`, pri: 4, min: 1.0, f: 'g' });
      else if (p.kind === 'building') L.push({ x: p.cx, z: p.cz, t: p.name, pri: p.campus ? 5 : 6, min: p.campus ? 1.5 : 2.6, f: 'b' });
      else if (p.kind === 'area') L.push({ x: p.cx, z: p.cz, t: p.name, pri: 6, min: 2.2, f: 'b' });
    }
    // Gold pins: the important landmarks, at their anchors.
    for (const [k, t] of IMPORTANT) {
      const m = ctx.landmarks.get(k)?.meta, a = m?.anchor;
      if (a) L.push({ x: a[0], z: a[1], t: t || m.name || k, pri: 2, min: 0, f: 'l', k });
    }
    return L.sort((a, b) => a.pri - b.pri);
  }
  // Static full-map pins {x, z, t, cat}: collectibles not found yet ('collect') and minigame starts ('game').
  // Every source is optional (modules may be missing or switched off with ?only=).
  function gamePins() {
    const P = [], R = ctx.rockets, V = ctx.teamVehicles, T = ctx.traditions, tState = T?.state?.();
    const group = (pts, t, kind, title, text) => {   // one pin at the middle of a cluster, labelled with how many are left
      if (!pts.length) return;
      let x = 0, z = 0;
      for (const p of pts) { x += p.x; z += p.z; }
      P.push({ x: x / pts.length, z: z / pts.length, t, cat: 'collect', kind, title, text, name: title });
    };
    if (R?.list) {
      const left = R.list.filter((r) => !R.got.has(r.id)).map((r) => R.state(r.id)?.a?.plaque).filter(Boolean);
      group(left, `YJSP rockets ${left.length}/${R.list.length}`, 'rockets', 'YJSP rockets', `${R.got.size}/${R.list.length} found. Read the plaques outside Montgomery Knight.`);
    }
    if (V?.list) {
      const left = V.list.filter((d) => !V.got.has(d.key)).map((d) => V.state(d.key)?.pos).filter(Boolean);
      group(left, `SCC cars ${left.length}/${V.list.length}`, 'cars', 'SCC team cars', `${V.got.size}/${V.list.length} found. Walk up to a car to add it to your garage.`);
      if (!V.fleetGot.has('gtpd')) group([V.state('gtpd').pos], 'Patrol car', 'police', 'GT Police Mustang Mach-E', 'Walk up to it to add it to your garage.');
    }
    const signed = new Set(tState?.save?.burdell || []);
    (T?.burdell?.spots || []).forEach((s, i) => { if (!signed.has(i) && s.pos) P.push({ x: s.pos.x, z: s.pos.z, t: 'Burdell', min: 1.5, cat: 'collect', kind: 'burdell', title: 'Burdell signature', name: 'Burdell signature', text: `Sign the register here. ${signed.size}/${T.burdell.spots.length} found.` }); });
    // Games: what is registered with ctx.games, and the older ones that are not.
    const reg = ctx.games?.list?.() || [], has = (id) => reg.some((g) => g.id === id);
    for (const g of reg) {
      const b = [gameBest(g), medalName(g.id)].filter(Boolean).join(' · '), text = [g.hint, /^\d/.test(b) ? `Best ${b}` : b].filter(Boolean).join('. ');
      for (const q of [{ x: g.x, z: g.z, pin: g.pin || g.title }, ...(g.pins || [])]) if (Number.isFinite(q.x) && !P.some((o) => o.x === q.x && o.z === q.z && o.t === (q.pin || g.title))) P.push({ x: q.x, z: q.z, t: q.pin || g.title, cat: 'game', title: g.title, text });
    }
    const game = (xz, t) => { if (xz) P.push({ x: xz[0], z: xz[1], t, cat: 'game' }); };
    const at = (a) => a?.pos && [a.pos.x, a.pos.z];
    if (ctx.dining && !has('dining')) {
      game(at(ctx.anchors.nav) || [514, 395], 'Dining Wars · Nav');
      game(at(ctx.anchors.willage) || [-673, -545.5], 'Dining Wars · Willage');
    }
    if (T) {
      if (!has('cake')) game(tState?.cake0, 'Freshman Cake Race');
      if (!has('mini')) game(tState?.grid, 'Mini 500');
      // Steal the T sits 14 m out from the tower's pin, so the purple circle does not hide the gold one.
      const t = at(ctx.anchors.techTowerT), a = ctx.landmarks.get('tech_tower')?.meta.anchor;
      if (has('stealT')) { /* its own pin */ }
      else if (t && a) { const d = Math.hypot(t[0] - a[0], t[1] - a[1]) || 1; game([a[0] + (t[0] - a[0]) / d * 14, a[1] + (t[1] - a[1]) / d * 14], 'Steal the T'); }
      else game(t, 'Steal the T');
    }
    for (const s of STOPS) {
      const lines = s.key === 'five_points' ? 'Red, Gold, Blue and Green Lines' : s.net === 'ns' ? 'Red and Gold Lines' : 'Blue and Green Lines';
      P.push({ x: s.x, z: s.z, t: s.name, min: 0.35, cat: 'station', title: `${s.name} Station`, text: `${lines}. Trains every 2 minutes here, every 5 to 6 in real life.` });
    }
    const car = ctx.streetcar;   // there once downtown is loaded
    if (car) for (const q of car.stops) P.push({ x: q.x, z: q.z, t: q.name, min: 0.5, cat: 'streetcar', title: `${q.name} streetcar stop`, text: `Atlanta Streetcar, downtown loop. Next one: ${car.waits(q).map(car.mins).join(', then ')}. Board while its doors are open.` });
    return P;
  }
  ctx.ui.mapPins = gamePins;   // debug / tests: what the full map pins right now
  ctx.ui.pin = setPin;   // the update card's waypoint buttons (welcome.js)
  // Markers the static pins already show (the full map skips them; the minimap and waypoints keep them).
  // The Wreck and the nearest Stinger stop are no places, games or collectibles: not on the full map either.
  const PINNED = new Set(['scc', 'trad:cake', 'trad:mini', 'trad:t', 'dining:join-nav', 'dining:join-willage', 'wreck', 'stingers:stop', 'marta:stop', 'streetcar:stop']);
  const pinned = (k) => PINNED.has(k) || k.startsWith('game:');
  const FONTS = { d: '700 13px "RB Mono", ui-monospace, monospace', l: '700 12px "RB Mono", ui-monospace, monospace', a: '500 12px "RB Mono", ui-monospace, monospace', g: '700 12px "RB Mono", ui-monospace, monospace', b: '500 12px "RB Mono", ui-monospace, monospace', m: '700 12px "RB Mono", ui-monospace, monospace' };
  const FILL = { d: '#ffffff', l: '#ffffff', a: 'rgba(255,255,255,.8)', g: '#ffffff', b: 'rgba(255,255,255,.66)', m: '#ffffff' };
  function fmDraw() {
    const { g, s, dpr, W, H } = fm, ox = fm.vx - W / 2 / s, oz = fm.vz - H / 2 / s;
    art.draw(g, s * dpr, ox, oz, Math.round(W * dpr), Math.round(H * dpr));
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    lineMap(g, MAP_LINES, LINE_COLORS, s, ox, oz);
    if (ctx.streetcar) loopMap(g, ctx.streetcar.line, PIN.streetcar, s, ox, oz);
    ctx.mapOverlay?.(g, s, ox, oz);
    const placed = [...(fm.hud || [])];
    const free = (x0, y0, x1, y1) => { for (const r of placed) if (x0 < r[2] && x1 > r[0] && y0 < r[3] && y1 > r[1]) return false; placed.push([x0, y0, x1, y1]); return true; };
    const text = (x, y, t, f) => { g.font = FONTS[f]; g.lineWidth = 3.5; g.strokeStyle = 'rgba(2,22,42,.92)'; g.strokeText(t, x, y); g.fillStyle = FILL[f]; g.fillText(t, x, y); };
    const label = (x, y, t, f, dy = 0) => {
      g.font = FONTS[f];
      const w = g.measureText(t).width + 8, h = f === 'd' ? 18 : 15;
      if (x - w / 2 < 2 || x + w / 2 > W - 2 || y + dy - h / 2 < 2 || y + dy + h / 2 > H - 2) return false;
      if (!free(x - w / 2, y + dy - h / 2, x + w / 2, y + dy + h / 2)) return false;
      text(x, y + dy, t, f);
      return true;
    };
    // Scale bar, above any bottom HUD box under it (the tip; on small screens the legend too).
    const nice = [20, 50, 100, 200, 500, 1000, 2000].find((m) => m * s >= 90) || 2000, bw = nice * s, bx = W - 24 - bw;
    let by = H - 54;
    for (const r of fm.hud || []) if (r[3] > H / 2 && r[2] > bx - 6 && r[0] < bx + bw + 6) by = Math.min(by, r[1] - 12);
    g.strokeStyle = '#B3A369'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(bx, by - 5); g.lineTo(bx, by); g.lineTo(bx + bw, by); g.lineTo(bx + bw, by - 5); g.stroke();
    g.font = FONTS.b; g.fillStyle = '#ffffff'; g.fillText(fmtDist(nice), bx + bw / 2, by - 10);
    placed.push([bx - 6, by - 20, bx + bw + 6, by + 4]);
    // A pin's name above it, else below, beside it, or off a corner (Mini 500 sits between Freshman Hill's name and a rocket).
    const name = (x, y, t, f, o) => {
      g.font = FONTS[f]; const hw = g.measureText(t).width / 2 + 4;
      for (const [ox, oy] of [[0, -o], [0, o + 1], [o + hw - 4, 0], [4 - o - hw, 0], [hw - 6, o + 1], [6 - hw, o + 1], [hw - 6, -o], [6 - hw, -o]]) if (label(x + ox, y, t, f, oy)) break;
    };
    // You, and where the others are now: drawn after the pins, but no name may lie under an arrow.
    const P = here(), px = (P.x - ox) * s, pz = (P.z - oz) * s;
    free(px - 12, pz - 12, px + 12, pz + 12);
    const you = label(px, pz, 'YOU', 'm', 20), others = [];
    for (const p of ctx.multiplayer?.shown || []) {
      const x = (p.x - ox) * s, y = (p.z - oz) * s;
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      others.push([p, x, y]); placed.push([x - 7, y - 7, x + 7, y + 7]);
    }
    // Names keep off every pin. Important landmarks first, so their names win over markers and game pins.
    const gold = fm.labels.filter((l) => l.f === 'l');
    for (const p of fm.pins || []) if (p.by) { const o = Math.max(0, 14 - p.by.d * s); p.dx = p.by.x * o; p.dy = p.by.z * o; }
    for (const [list, r] of [[gold, 5], [fm.pins || [], 7]]) for (const p of list) { const x = (p.x - ox) * s + (p.dx || 0), y = (p.z - oz) * s + (p.dy || 0); placed.push([x - r, y - r, x + r, y + r]); }
    for (const l of gold) {
      const x = (l.x - ox) * s, y = (l.z - oz) * s, d = Math.hypot(x - px, y - pz);
      if (x < -60 || y < -20 || x > W + 60 || y > H + 20) continue;
      g.fillStyle = '#EAAA00'; g.strokeStyle = '#001a33'; g.lineWidth = 1; hexPath(g, x, y, 6); g.fill(); g.stroke();
      name(x, y, l.t, 'l', d < 14 ? 20 + d : 15);   // clear of your own arrow
    }
    // Markers, then places by priority.
    for (const [k, m] of ctx.markers) {
      if (pinned(k)) continue;
      const x = (m.x - ox) * s, y = (m.z - oz) * s;
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      g.fillStyle = markerColor(m.color); g.strokeStyle = '#001a33'; g.lineWidth = 1.5;
      hexPath(g, x, y, m.kind === 'zone' ? 11 : 9); g.fill(); g.stroke();
      free(x - 9, y - 9, x + 9, y + 9);
      if (m.label) label(x, y, String(m.label), 'm', 19);
    }
    // Collectibles (blue diamonds), minigames (purple circles with a navy dot) and MARTA stations (green squares with a navy T).
    for (const p of fm.pins || []) {
      const x = (p.x - ox) * s + (p.dx || 0), y = (p.z - oz) * s + (p.dy || 0);
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      g.strokeStyle = '#001a33'; g.lineWidth = 1.5; g.beginPath();
      if (p.cat === 'collect') { g.fillStyle = PIN.collect; g.moveTo(x, y - 7); g.lineTo(x + 7, y); g.lineTo(x, y + 7); g.lineTo(x - 7, y); g.closePath(); }
      else if (p.cat === 'station') { g.fillStyle = PIN.station; g.rect(x - 6, y - 6, 12, 12); }
      else if (p.cat === 'streetcar') { g.fillStyle = PIN.streetcar; g.arc(x, y, 4.5, 0, Math.PI * 2); }
      else { g.fillStyle = PIN.game; g.arc(x, y, 6, 0, Math.PI * 2); }
      g.fill(); g.stroke();
      if (p.cat === 'game') { g.fillStyle = '#001a33'; g.beginPath(); g.arc(x, y, 2, 0, Math.PI * 2); g.fill(); }
      if (p.cat === 'station') { g.fillStyle = '#001a33'; g.fillRect(x - 3.5, y - 3.5, 7, 2); g.fillRect(x - 1, y - 3.5, 2, 7.5); }
      if (p.t && !(s < p.min)) name(x, y, p.t, 'm', 16);
    }
    for (const [p, x, y] of others) playerArrow(g, x, y, p.yaw, 0.8);
    g.save(); g.translate(px, pz); g.rotate(hdg);
    g.beginPath(); g.moveTo(0, -12); g.lineTo(8.5, 9); g.lineTo(0, 4.5); g.lineTo(-8.5, 9); g.closePath();
    g.fillStyle = '#EAAA00'; g.strokeStyle = '#001c36'; g.lineWidth = 2; g.fill(); g.stroke(); g.restore();
    if (you) text(px, pz + 20, 'YOU', 'm');
    for (const [p, x, y] of others) name(x, y, p.name, 'm', 16);
    for (const l of fm.labels) {
      if (s < l.min) continue;
      const x = (l.x - ox) * s, y = (l.z - oz) * s;
      if (x < -60 || y < -20 || x > W + 60 || y > H + 20) continue;
      if (l.f === 'l') continue;
      label(x, y, l.f === 'g' && s > 2.2 ? l.t2 : l.t, l.f);
    }
    if (fm.sel) {
      const x = (fm.sel.x - ox) * s + (fm.sel.pin?.dx || 0), y = (fm.sel.z - oz) * s + (fm.sel.pin?.dy || 0);
      for (const [w, c] of [[5, '#001a33'], [2.5, '#ffffff']]) { g.lineWidth = w; g.strokeStyle = c; hexPath(g, x, y, 15); g.stroke(); }
    }
    if (fm.kb) for (const [w, c] of [[5, '#001a33'], [2, '#EAAA00']]) {   // the keyboard's cross
      g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(W / 2 - 6, H / 2); g.lineTo(W / 2 + 6, H / 2); g.moveTo(W / 2, H / 2 - 6); g.lineTo(W / 2, H / 2 + 6); g.stroke();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  const fmBox = () => ctx.area?.rect || [ctx.terrain.x0, ctx.terrain.z0, ctx.terrain.xMax, ctx.terrain.zMax];   // where the map pans: the campus, or the area you are in (the airport)
  const zoomAt = (cx, cy, f) => {
    const wx = fm.vx + (cx - fm.W / 2) / fm.s, wz = fm.vz + (cy - fm.H / 2) / fm.s;
    fm.s = clamp(fm.s * f, 0.12, 9);
    const [x0, z0, x1, z1] = fmBox();
    fm.vx = clamp(wx - (cx - fm.W / 2) / fm.s, x0, x1); fm.vz = clamp(wz - (cy - fm.H / 2) / fm.s, z0, z1);
    fm.dirty = true;
  };
  fm.c.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0016)); }, { passive: false });
  fm.c.addEventListener('pointerdown', (e) => {
    fm.c.setPointerCapture(e.pointerId);
    fm.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    fm.down = fm.ptrs.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now(), moved: false } : null;
  });
  fm.c.addEventListener('pointermove', (e) => {
    const p = fm.ptrs.get(e.pointerId);
    setText(fm.cur, coordStr(fm.vx + (e.clientX - fm.W / 2) / fm.s, fm.vz + (e.clientY - fm.H / 2) / fm.s) + `  ·  ${fmtDist(Math.hypot(fm.vx + (e.clientX - fm.W / 2) / fm.s - here().x, fm.vz + (e.clientY - fm.H / 2) / fm.s - here().z))} from you`);
    if (!p) return;
    if (fm.ptrs.size === 2) {
      const [a, b] = [...fm.ptrs.values()], d0 = Math.hypot(a.x - b.x, a.y - b.y);
      p.x = e.clientX; p.y = e.clientY;
      const d1 = Math.hypot(a.x - b.x, a.y - b.y);
      if (d0 > 0) zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d1 / d0);
      return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (fm.down && Math.hypot(e.clientX - fm.down.x, e.clientY - fm.down.y) > 6) fm.down.moved = true;
    const [x0, z0, x1, z1] = fmBox();
    fm.vx = clamp(fm.vx - dx / fm.s, x0, x1); fm.vz = clamp(fm.vz - dy / fm.s, z0, z1); fm.dirty = true;
  });
  const fmUp = (e) => {
    fm.ptrs.delete(e.pointerId);
    const d = fm.down;
    if (e.type === 'pointerup' && d && !d.moved && performance.now() - d.t < 450) { fm.kb = false; pickAt(e.clientX, e.clientY); }
    fm.down = null;
  };
  // Arrows or WASD pan, + and - zoom, Enter picks the place under the cross.
  addEventListener('keydown', (e) => {
    if (overlay !== 'map' || modal || e.ctrlKey || e.metaKey || e.altKey) return;
    const pan = { ArrowLeft: [-80, 0], KeyA: [-80, 0], ArrowRight: [80, 0], KeyD: [80, 0], ArrowUp: [0, -80], KeyW: [0, -80], ArrowDown: [0, 80], KeyS: [0, 80] }[e.code];
    if (e.key === '+' || e.key === '=' || e.key === '-') zoomAt(fm.W / 2, fm.H / 2, e.key === '-' ? 1 / 1.3 : 1.3);
    else if (pan) {
      const [x0, z0, x1, z1] = fmBox();
      fm.vx = clamp(fm.vx + pan[0] / fm.s, x0, x1); fm.vz = clamp(fm.vz + pan[1] / fm.s, z0, z1);
      fm.kb = fm.dirty = true;
      fm.c.focus({ preventScroll: true });
      setText(fm.cur, coordStr(fm.vx, fm.vz));
    } else if (e.code === 'Enter' && document.activeElement === fm.c) { pickAt(fm.W / 2, fm.H / 2); cardPin.focus({ preventScroll: true }); } else return;
    e.preventDefault();
  });
  fm.c.addEventListener('pointerup', fmUp); fm.c.addEventListener('pointercancel', fmUp);
  $('.rb-map-btns').addEventListener('click', (e) => {
    const z = e.target.closest('[data-z]')?.dataset.z;
    if (z === 'in') zoomAt(fm.W / 2, fm.H / 2, 1.6);
    if (z === 'out') zoomAt(fm.W / 2, fm.H / 2, 1 / 1.6);
    if (z === 'me') { fm.vx = here().x; fm.vz = here().z; fm.dirty = true; }
    if (z === 'close') return closeMap();
    if (z) sfx.tick();
  });

  // ---------------------------------------------------------------- Tech Scan (Tab / T)
  const arBox = $('.rb-ar'), sweep = $('.rb-sweep'), scanBar = $('.rb-scanbar');
  const scan = { on: false, cands: [], slots: [], order: [], hud: [], max: 6, at: 0, top: 0, said: '' };
  const WIND = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
  for (let i = 0; i < 8; i++) {
    const r = el('div', 'rb-st', arBox), ln = el('div', 'ln', r), card = el('div', 'card rb-panel', r);
    const nm = el('div', 'nm', card), mt = el('div', 'mt', card), fx = el('div', 'fx', card);
    scan.slots.push({ r, c: ['tl', 'tr', 'bl', 'br'].map((k) => el('i', k, r)), ln, card, nm, mt, fx, t: null, on: false, nocard: false, w: 0, h: 0 });
  }
  // HUD boxes the cards keep clear of, measured when the scan opens (one layout read).
  function scanHud() {
    scan.hud.length = 0;
    for (const e of document.querySelectorAll('.rb-readout, .rb-compass, .rb-mini, .rb-scanbar, .rb-hp, .rb-prompt.show, .rb-hotbar, .rb-ctl, .rb-mp, .rb-tbtn, .rb-hint, #credit')) {
      const b = e.getBoundingClientRect();
      if (b.width && b.height) scan.hud.push(b.left - 6, b.top - 6, b.right + 6, b.bottom + 6);
    }
    scan.top = (scanBar.offsetHeight && scanBar.getBoundingClientRect().bottom) + 14;
  }
  function buildScanTargets() {
    scan.cands = [];
    for (const p of places.list) {
      if (p.alias) continue;
      if (p.kind === 'building' || p.kind === 'greek') {
        scan.cands.push({ p, x0: p.minx + 6, x1: p.maxx - 6, z0: p.minz + 6, z1: p.maxz - 6, y0: p.y0, y1: p.y1, lm: false });
      } else if (p.kind === 'landmark') {
        const L = ctx.landmarks.get(p.lm);
        let x0 = p.minx, x1 = p.maxx, z0 = p.minz, z1 = p.maxz, gy = ctx.heightAt(p.cx, p.cz), y0 = gy, y1 = gy + 22;
        if (L && L.group) {
          _box.setFromObject(L.group);
          if (!_box.isEmpty() && (_box.max.x - _box.min.x > 500 || _box.max.z - _box.min.z > 500)) continue;   // a skyline, a highway: nothing to frame
          if (!_box.isEmpty()) ({ x: x0, y: y0, z: z0 } = _box.min, { x: x1, y: y1, z: z1 } = _box.max);
        } else if (p.type === 'circles') { x0 += 15; x1 -= 15; z0 += 15; z1 -= 15; y1 = gy + 4; }
        scan.cands.push({ p, x0, x1, z0, z1, y0, y1, lm: true });
      }
    }
  }
  function setScan(on) {
    if (scan.on === on) return;
    scan.on = on;
    root.classList.toggle('rb-scanning', on);
    if (on) {
      clearTimeout(bn.timer); bn.anim?.cancel(); bn.el.style.opacity = 0; bn.until = 0;
      scan.max = Math.min(vw, vh) < 560 ? 4 : 6;
      scan.at = performance.now(); scan.said = '';
      guideDo(1);
      scanSelect();
      scanHud();
      sweep.animate([{ transform: 'translateY(0)', opacity: 0.9 }, { transform: `translateY(${vh}px)`, opacity: 0.2 }], { duration: 700, easing: 'cubic-bezier(.3,.1,.3,1)' });
      sfx.scanOn();
    } else {
      for (const s of scan.slots) if (s.on) { s.on = false; s.t = null; s.r.classList.remove('on'); }
      sfx.scanOff();
    }
  }
  // Behind other buildings: rays to the top centre and the two nearest top corners all stop well short of it.
  function scanHidden(t) {
    const c = camera.position, y = t.y1 - 1, half = Math.hypot(t.x1 - t.x0, t.z1 - t.z0) / 2;
    const nx = Math.abs(t.x0 - c.x) < Math.abs(t.x1 - c.x) ? t.x0 : t.x1, nz = Math.abs(t.z0 - c.z) < Math.abs(t.z1 - c.z) ? t.z0 : t.z1;
    for (const [x, z, own] of [[(t.x0 + t.x1) / 2, (t.z0 + t.z1) / 2, half], [nx, t.z0 + t.z1 - nz, 3], [t.x0 + t.x1 - nx, nz, 3]]) {   // own: what its own walls may stop
      const d = Math.hypot(x - c.x, z - c.z);
      if (ctx.collide.segmentHit(c.x, c.y, c.z, x, y, z) * d >= d - own - 5) return false;
    }
    return true;
  }
  function scanSelect() {
    if (touch() && performance.now() - scan.at > 20000) return setScan(false);   // the cards cover a phone's view
    const cx = camera.position.x, cz = camera.position.z;
    camera.getWorldDirection(_dir);
    const picks = [];
    for (const t of scan.cands) {
      const mx = (t.x0 + t.x1) / 2, mz = (t.z0 + t.z1) / 2, dx = mx - cx, dz = mz - cz, d = Math.hypot(dx, dz), R = t.lm ? 420 : 250;
      t.here = cx > t.x0 && cx < t.x1 && cz > t.z0 && cz < t.z1;
      if (t.here) { t.d = d; t.score = d - 1e4; picks.push(t); continue; }   // around you: a card under the bar, no brackets
      if (d > R || dx * _dir.x + dz * _dir.z < -20) continue;
      _v.set(mx, (t.y0 + t.y1) / 2, mz).project(camera);
      if (_v.z > 1 || _v.z < 0 || Math.abs(_v.x) > 1.05 || Math.abs(_v.y) > 1.1) continue;
      t.d = d; t.score = d - (t.lm ? 160 : 0) - (t.p.kind === 'greek' ? 30 : 0);
      picks.push(t);
    }
    picks.sort((a, b) => a.score - b.score);
    let n = 0, tried = 0;
    for (const t of picks) {
      if (n === scan.max || tried === 12) break;
      if (t.here ? n : (tried++, scanHidden(t))) continue;   // one 'here' only: the nearest
      picks[n++] = t;
    }
    picks.length = n;
    // Keep targets in the slot they already have, so cards do not jump.
    for (const s of scan.slots) if (s.t && !picks.includes(s.t)) { s.t = null; s.on = false; s.r.classList.remove('on'); }
    for (const t of picks) {
      if (scan.slots.some((s) => s.t === t)) continue;
      const s = scan.slots.find((q) => !q.t);
      if (!s) break;
      s.t = t; s.on = true; s.w = 0;
      s.r.classList.add('on'); s.r.classList.toggle('lm', t.lm);
      const p = t.p;
      s.nm.textContent = '';
      if (p.letters) el('em', null, s.nm, p.letters);
      s.nm.append(p.name);
      s.fx.textContent = '';
      for (const f of (p.facts || []).slice(0, 2)) el('div', null, s.fx, f);
    }
    for (const s of scan.slots) {
      if (!s.t) continue;
      const t = s.t, h = Math.max(0, t.y1 - t.y0);
      s.r.classList.toggle('here', t.here);
      setText(s.mt, t.here ? 'You are here' : [t.p.kind === 'landmark' ? 'Landmark' : t.p.sub, fmtDist(t.d), h > 3 ? `${Math.round(h)} m tall` : ''].filter(Boolean).join(' · '));
    }
    // Card sizes for the layout (one layout read per tick), most important target placed first.
    for (const s of scan.slots) if (s.t && s.on) { s.w = s.card.offsetWidth; s.h = s.card.offsetHeight; }
    scan.order = scan.slots.filter((s) => s.t).sort((a, b) => a.t.score - b.t.score);
    const shown = scan.order.filter((s) => s.on && !s.nocard).length;
    setText(scanBar, `TECH SCAN · ${shown} PLACE${shown === 1 ? '' : 'S'} · T TO CLOSE`);
    const names = picks.map((t) => t.p.name).sort().join();
    if (names !== scan.said) {
      scan.said = names;
      setText(live, `In view: ${picks.map((t) => (t.here ? `${t.p.name}, you are here` : `${t.p.name}, ${fmtDist(t.d)} ${WIND[(Math.round(Math.atan2((t.x0 + t.x1) / 2 - cx, cz - (t.z0 + t.z1) / 2) / (Math.PI / 4)) + 8) % 8]}`)).join('; ') || 'nothing'}`);
    }
  }
  // Greedy card layout: each card tries the four spots around its bracket's top edge, then slides; HUD and earlier
  // cards are obstacles. A card with no free spot hides (its bracket stays).
  const RR = new Float32Array(4 * 40);
  let nRR = 0;
  const free = (a, b, c, d) => { for (let i = 0; i < nRR * 4; i += 4) if (a < RR[i + 2] && c > RR[i] && b < RR[i + 3] && d > RR[i + 1]) return false; return true; };
  const take = (a, b, c, d) => { if (nRR >= 40) return; const i = nRR++ * 4; RR[i] = a; RR[i + 1] = b; RR[i + 2] = c; RR[i + 3] = d; };
  const tf = (e, x, y, more = '') => { const v = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)${more}`; if (e._tf !== v) { e._tf = v; e.style.transform = v; } };
  function scanFrame() {
    const L = 13, GX = 16, GY = 10;
    nRR = 0;
    for (let i = 0; i < scan.hud.length; i += 4) take(scan.hud[i], scan.hud[i + 1], scan.hud[i + 2], scan.hud[i + 3]);
    for (const s of scan.order) {
      const t = s.t;
      if (!t) continue;
      if (t.here) {
        if (!s.w) { s.w = s.card.offsetWidth; s.h = s.card.offsetHeight; }
        const x = (vw - s.w) / 2;
        let y = scan.top;
        while (y < vh / 2 && !free(x, y, x + s.w, y + s.h)) y += 12;
        take(x - 4, y - 4, x + s.w + 4, y + s.h + 4);
        tf(s.card, x, y);
        continue;
      }
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, behind = 0;
      for (let k = 0; k < 8; k++) {
        _v.set(k & 1 ? t.x1 : t.x0, k & 2 ? t.y1 : t.y0, k & 4 ? t.z1 : t.z0).applyMatrix4(camera.matrixWorldInverse);
        if (_v.z > -0.5) { behind++; continue; }
        _v.applyMatrix4(camera.projectionMatrix);
        const sx = (_v.x * 0.5 + 0.5) * vw, sy = (-_v.y * 0.5 + 0.5) * vh;
        if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy;
      }
      const vis = behind < 8 && x1 > 0 && x0 < vw && y1 > 0 && y0 < vh;
      if (vis !== s.on) { s.on = vis; s.r.classList.toggle('on', vis); }
      if (!vis) continue;
      if (!s.w) { s.w = s.card.offsetWidth; s.h = s.card.offsetHeight; }
      x0 = clamp(x0, 4, vw - 4); x1 = clamp(x1, 4, vw - 4); y0 = clamp(y0, 4, vh - 4); y1 = clamp(y1, 4, vh - 4);
      if (x1 - x0 < 2 * L + 6) { const c = (x0 + x1) / 2; x0 = c - L - 3; x1 = c + L + 3; }
      if (y1 - y0 < 2 * L + 6) { const c = (y0 + y1) / 2; y0 = c - L - 3; y1 = c + L + 3; }
      tf(s.c[0], x0, y0); tf(s.c[1], x1 - L, y0); tf(s.c[2], x0, y1 - L); tf(s.c[3], x1 - L, y1 - L);
      const w = s.w, h = s.h;
      let cx = 0, cy = 0, ok = false;
      for (let k = 0; k < 4 && !ok; k++) {
        cx = clamp(k & 1 ? x0 - GX - w : x1 + GX, 8 + safe.l, vw - 8 - safe.r - w);
        cy = clamp(k & 2 ? y0 + GY : y0 - GY - h, 8 + safe.t, vh - 8 - safe.b - h);
        ok = free(cx, cy, cx + w, cy + h);
      }
      for (let k = 2; k < 20 && !ok; k++) {   // slide down / up on the right, then the left
        cx = clamp(k & 1 ? x0 - GX - w : x1 + GX, 8 + safe.l, vw - 8 - safe.r - w);
        cy = clamp(y0 - GY - h + (k & 2 ? 1 : -1) * (k >> 2) * (h + 6), 8 + safe.t, vh - 8 - safe.b - h);
        ok = free(cx, cy, cx + w, cy + h);
      }
      if (ok === s.nocard) { s.nocard = !ok; s.r.classList.toggle('nocard', !ok); }
      if (!ok) continue;
      take(cx - 4, cy - 4, cx + w + 4, cy + h + 4);
      tf(s.card, cx, cy);
      // Leader from the bracket's top corner on the card's side to the nearest point of the card.
      const ax = cx + w / 2 < (x0 + x1) / 2 ? x0 : x1, bx = clamp(ax, cx, cx + w), by = clamp(y0, cy, cy + h);
      tf(s.ln, ax, y0, ` rotate(${Math.atan2(by - y0, bx - ax).toFixed(3)}rad) scaleX(${(Math.hypot(bx - ax, by - y0) / 100).toFixed(3)})`);
    }
  }

  // ---------------------------------------------------------------- waypoints (ctx.markers in the view)
  const wp = { slots: [] };
  const IDLE = new Set(['wreck', 'scc', 'stingers:stop', 'marta:stop', 'beltline:trailhead', 'trad:hint']);   // free-roam hints: off during a game
  for (let i = 0; i < 8; i++) {
    const r = el('div', 'rb-wp mute', arBox);
    r.style.zIndex = 8 - i;   // the cell whose label shows lies on top
    el('div', 'd', r);
    const l = el('div', 'l', r), ln = el('b', null, l), ld = el('span', null, l);
    wp.slots.push({ r, l, ln, ld, m: null, gy: 0, on: false, right: false, n: '', w: 0, shown: false, x0: 0, x1: 0, y: 0 });   // w: the label's width, x0 x1 y: where it is
  }
  function wpSelect() {
    const A = ctx.avatar, list = [], mine = ctx.inside ? null : ctx.markers.get('ui:pin');
    if (mine) {   // the player's own waypoint: first, with a time, and gone on arrival
      const d = Math.hypot(mine.x - A.pos.x, mine.z - A.pos.z);
      if (d <= Math.max(A.mode === 'walk' || A.mode === 'rocket-bike' || A.mode === 'trike' ? 12 : 30, mine.r || 0)) { setPin(null); sfx.select(); ctx.ui.toast(`Arrived: ${mine.label}`); }
      else list.push([d, mine]);
    }
    for (const [k, m] of ctx.inside ? [] : ctx.markers) {   // outdoor waypoints make no sense indoors
      if (k === 'ui:pin' || (ctx.activity && IDLE.has(k)) || (mine && Math.hypot(m.x - mine.x, m.z - mine.z) < 5)) continue;   // your waypoint names that spot already
      const d = Math.hypot(m.x - A.pos.x, m.z - A.pos.z);
      if (!(d > m.range)) list.push([d, m]);   // optional range (m): no screen waypoint beyond it; the minimap still shows it
    }
    const own = ctx.activity ? -1 : 1;   // your waypoint first, but a game's targets win over it
    list.sort((a, b) => ((b[1] === mine) - (a[1] === mine)) * own || a[0] - b[0]);
    const pace = Math.max(Math.hypot(A.vel.x, A.vel.z), 3.6);
    wp.slots.forEach((s, i) => {
      const [d, m] = list[i] || [0, null];
      if (m !== s.m) { s.m = m; if (m) { s.gy = m.y ?? ctx.heightAt(m.x, m.z); s.r.style.setProperty('--c', markerColor(m.color)); } }
      if (m) { setText(s.ln, String(m.label || '')); setText(s.ld, m === mine && vw > 500 ? `${fmtDist(d)} · ${d < pace * 60 ? '<1' : Math.round(d / pace / 60)} min` : fmtDist(d)); }
      if (!m && s.on) { s.on = s.shown = false; s.r.className = 'rb-wp mute'; s.right = false; }
      const n = m ? `${s.ln._t.length} ${s.ld._t.length} ${uiK} ${vw}` : '';   // one fixed-width font: only these change the width
      if (n !== s.n) { s.n = n; s.w = 0; }
    });
  }
  let wpAvoid = [], wpAvoidAt = -1e9;   // HUD boxes edge pins step around (minimap, touch buttons), re-measured every 0.5 s
  const wpHits = (s, hh, b) => s.x0 < b.right && s.x1 > b.left && s.y + hh > b.top && s.y - hh < b.bottom;
  function wpFrame() {
    const now = performance.now(), bnOn = now < (bn.until || 0);
    if (now - wpAvoidAt > 500) {
      wpAvoidAt = now;
      measureSafe();   // some browsers turn the insets a moment after the window
      wpAvoid = [...document.querySelectorAll('.rb-mini, .rb-tbtn, .rb-readout, .rb-hotbar, .rb-ctl, .rb-hb-gar, .rb-mp-bar, .rb-mp [data-chat], .rb-hp, .rb-gquit, .rb-prompt.show, .rb-res-box')].map((e) => e.getBoundingClientRect()).filter((b) => b.width && b.height);
    }
    for (const s of wp.slots) {
      const m = s.m;
      if (!m) continue;
      if (!s.on) { s.on = true; s.r.classList.add('on'); }
      if (!s.w) s.w = s.l.getBoundingClientRect().width;
      const lw = s.w + 13 * uiK, first = s === wp.slots[0];
      _v.set(m.x, s.gy + 3, m.z).applyMatrix4(camera.matrixWorldInverse);
      const behind = _v.z > -0.5;
      let x, y, edge = behind;
      if (!behind) {
        _v.applyMatrix4(camera.projectionMatrix);
        x = (_v.x * 0.5 + 0.5) * vw; y = (-_v.y * 0.5 + 0.5) * vh;
        if (x < 30 + safe.l || x > vw - 30 - safe.r || y < 30 + safe.t || y > vh - 30 - safe.b) edge = true;
      }
      if (edge) {
        // Pin to the screen border in the marker's direction (camera space).
        _v.set(m.x, s.gy + 3, m.z).applyMatrix4(camera.matrixWorldInverse);
        let dx = _v.x, dy = -_v.y;
        if (behind && Math.abs(dx) < 1e-3) dx = 1e-3;
        const k = Math.min((vw / 2 - 34 - Math.max(safe.l, safe.r)) / Math.max(Math.abs(dx), 1e-6), (vh / 2 - 34 - Math.max(safe.t, safe.b)) / Math.max(Math.abs(dy), 1e-6));
        x = vw / 2 + dx * k; y = vh / 2 + dy * k;
        // Step over HUD boxes; the first pin with its whole label, so your own waypoint keeps its name.
        const l = first && x > vw / 2 ? lw : 16, r = first && x <= vw / 2 ? lw : 16;
        for (const b of wpAvoid) if (x + r > b.left && x - l < b.right && y > b.top - 26 && y < b.bottom + 26) y = b.top > vh / 2 ? b.top - 26 : b.bottom + 26;
      }
      s.r.classList.toggle('edge', edge);
      // The label goes right of its cell, or left where it does not fit. Over a HUD box, the banner or the label of an
      // earlier slot (they run nearest first) it hides and only the cell stays.
      const right = x + lw > vw - 4 && x > vw / 2, gap = s.shown ? 0 : 6;   // gap: no flicker at the limit
      s.x0 = (right ? x - lw : x) - gap; s.x1 = (right ? x : x + lw) + gap; s.y = y;
      const hh = 10 * uiK + gap;
      let mute = scan.on || (edge && touch() && !ctx.activity && m !== ctx.markers.get('ui:pin')) || (bnOn && wpHits(s, hh, bn.box));
      for (const b of wpAvoid) mute ||= wpHits(s, hh, b);
      for (const o of wp.slots) { if (o === s) break; mute ||= o.shown && s.x0 < o.x1 && s.x1 > o.x0 && Math.abs(y - o.y) < hh + 10 * uiK; }
      if (mute === s.shown) { s.shown = !mute; s.r.classList.toggle('mute', mute); }
      if (right !== s.right) { s.right = right; s.r.classList.toggle('right', right); }
      s.r.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    }
  }

  // ---------------------------------------------------------------- frame hooks
  ctx.on('resize', ({ w, h }) => { vw = w; vh = h; applyHud(); toastsBox.style.cssText = ''; placeBanner(); if (overlay === 'map') fm.resize(); if (scan.on) scanHud(); });
  // Per-frame overlays run in a rAF callback queued from update(). The core's loop queues its own next frame before it
  // calls update(), so in the next animation frame this runs right after the core has rendered: overlays match it.
  let tick = 0, saveT = 0, logT = 0, queued = false, frameErr = false;
  function postFrame() {
    queued = false;
    try {
      if (ctx.state === 'play') {
        camera.getWorldDirection(_dir);
        const l = Math.hypot(_dir.x, _dir.z);
        hdg = l > 0.03 ? Math.atan2(_dir.x, -_dir.z) : ctx.avatar.camYaw;
        miniFrame(); compassFrame(); wpFrame();
        if (scan.on) scanFrame();
      } else if (overlay === 'map' && (fm.dirty || (ctx.time - fm.at > 0.25 && (ctx.mapPos || ctx.multiplayer?.players.length)))) { fm.dirty = false; fm.at = ctx.time; fmDraw(); }
    } catch (e) { if (!frameErr) { frameErr = true; ctx.report('ui frame', e); } }
  }
  function update(dt) {
    if (!queued) { queued = true; requestAnimationFrame(postFrame); }
    emaMs = emaMs * 0.95 + Math.min(100, dt * 1000) * 0.05;
    if (input.pressed('menu') && ctx.frame > pausedAt) {
      if (modal) { sfx.back(); closeModal(null); } else if (overlay === 'map') closeMap(); else if (overlay === 'log') closeLog();
      else if (overlay === 'inv') { if (inv.held || inv.drag) { invReset(); renderInv(); } else closeInv(); }   // Esc drops a held item first
      else if (sheetName) closeSheet(); else if (ctx.state === 'editor') editorDone(); else if (ctx.state === 'pause') startPlay();
    }
    if (input.pressed('inventory') && !modal) { if (overlay === 'inv') closeInv(); else if (ctx.state === 'play' && !overlay) openInv(); }
    if (input.pressed('logbook') && !modal) { if (overlay === 'log') closeLog(); else openLog(); }
    if (input.pressed('map') && !modal) { if (overlay === 'map') closeMap(); else if (ctx.state === 'play' || (ctx.state === 'pause' && !sheetName)) openMap(); }
    if (ctx.activity?.still) setScan(false);   // a match: the cards would lie over the players
    else if (ctx.state === 'play' && input.pressed('scan')) setScan(!scan.on);
    if (ctx.state === 'play' && input.pressed('exit')) { const it = ctx.interact.current; if (it?.out) it.use(ctx); else selectTransport('walk'); }
    if (ctx.state === 'play') {
      resetHold(dt);
      if (ctx.interact.current && input.pressed('interact')) guideDo(4);
      if ((saveT += dt) > 10) { saveT = 0; saveSpot(); }
      if ((logT += dt) > 2) { logT = 0; logCheck(); }
    }
    tick += dt;
    if (tick >= 0.25) {
      const el4 = tick;
      tick = 0;
      const st = ctx.state;
      if (st === 'play') { noteSpot(); placeTick(); readoutTick(); ctlTick(); wpSelect(); guideTick(); if (scan.on) scanSelect(); if (res) resultsTick(el4); } else if (st === 'title') teleTick(); else if (st === 'pause' && ctx.mapPos) pauseTick();   // you ride on
      if (sheetName === 'settings') settingsTick();
    }
  }
  return { update };
}
