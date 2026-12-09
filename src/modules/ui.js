// RAMBLIN' game layer: title flyover and menus, pause, settings, controls, credits, character editor, HUD (readout,
// compass, minimap, full map, banners, toasts, prompt, panels), Tech Scan, waypoints, touch buttons, UI blips.
// DOM and 2D canvas only. Text updates run at 4 Hz; per-frame work (minimap blit, overlay transforms) runs in a rAF
// callback queued after the core's, so overlays line up with the frame just rendered. See AGENTS.md "ctx.ui".
import { createMapArt, drawMinimap, hexPath, MAP_COL } from '../ui/map.js';
import { createPlaces, greekLetters } from '../ui/places.js';
import CSS from '../ui/style.js';

const ELEV0 = 284;   // metres above sea level at the origin (Tech Green), from the terrain bake (world.json h0)
const DATE = '10 OCT';
const SPEEDS = { slow: 1 / 720, normal: 1 / 180, fast: 1 / 15 };
const DWELL = 15, ORBIT_W = 0.05;   // title flyover: seconds circling each landmark, orbit speed (rad/s)
const FALLBACK_STOPS = [['Tech Tower', 245, 243], ['Clough Commons', 76, 0], ['Crosland Tower', 200, 51], ['Kessler Campanile', -79, 39],
  ['John Lewis Student Center', -116, 79], ['Van Leer', -1, -104], ['Klaus Building', 100, -270], ['Tech Square', 677, -290],
  ['CODA', 871, -92], ['Bobby Dodd Stadium', 422, 253]];
// The landmarks that get a gold pin on the full map and an arrival banner: the places people give directions by, plus
// the skyline icons. Value = short map label ('' uses meta.name). Every other landmark is still drawn and named on the
// map like an ordinary building.
const IMPORTANT = new Map([
  ['tech_tower', ''], ['tech_green', ''], ['culc', 'Clough Commons'], ['crosland_pg', 'Library'], ['student_center', 'Student Center'],
  ['campanile', 'Campanile'], ['wreck_home', ''], ['crc', 'CRC'], ['klaus', 'Klaus Building'], ['skiles', 'Skiles'],
  ['bobby_dodd', ''], ['mccamish', ''], ['russ_chandler', 'Russ Chandler Stadium'], ['ferst_center', 'Ferst Center'], ['kendeda', ''],
  ['scc', ''], ['coda', ''], ['scheller_tower', 'Scheller Tower'], ['ncr', 'NCR'], ['boa_plaza', ''], ['mercedes_benz', ''],
  ['olympic_cauldron', 'Olympic Torch Tower'], ['coca_cola', 'Coca-Cola HQ'], ['atlantic_station', 'Atlantic Station'],
  ['piedmont_park', ''], ['ponce_krog', ''], ['beltline', ''], ['brittain', 'Brittain'], ['freshman_hill', ''],
  ['stamps_field', 'Stamps Field'], ['ece', 'Van Leer (ECE)'], ['nav', 'Nav'], ['west_village', 'Willage'], ['taco_bell', 'Taco Bell'],
  ['exhibition_hall', ''],
]);
// Full-map pin colours (Okabe-Ito sky blue and reddish purple: they stay apart for colour-blind players, and each kind
// also has its own shape).
const PIN = { collect: '#56B4E9', game: '#CC79A7' };
const ACTIONS = [
  [['forward', 'left', 'back', 'right'], 'Move'], [['sprint'], 'Sprint'], [['jump'], 'Jump'], [['down'], 'Descend (Buzz)'],
  [['interact'], 'Interact'], [['inventory'], 'Inventory'], [['transform'], 'Become Buzz'], [['fire'], 'Throw / fire'], [['ability'], 'Ability'],
  [['horn'], 'Horn'], [['reset'], 'Reset'], [['map'], 'Campus map'],
  [['scan'], 'Tech Scan'], [['menu'], 'Pause'],
];
const KEYNAME = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: 'Left', ArrowRight: 'Right', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl', ControlRight: 'Ctrl', Escape: 'Esc' };
const BASE_BUTTONS = [{ action: 'jump', label: 'JUMP' }, { action: 'interact', label: 'USE' }, { action: 'scan', label: 'SCAN' }, { action: 'map', label: 'MAP' }, { action: 'menu', label: 'II' }];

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
  gtm: ['formula', '#1A1A1C', '#C8A24A'], baja: ['buggy', '#8E8068', '#C8582A'], ecocar: ['suv', '#8E9396', '#3BB3AC'], kart: ['kart', '#141414', '#B3A369'] };
// YJSP rockets (rockets.js): a side view tilted into a climb, in each rocket's livery [body, nose, fins, band].
const RKT = { goldilox: ['#1A2238', '#3B3E44', '#8E9399', '#EDEDEA'], darcy2: ['#F2F2EE', '#A9ADB2', '#151515', '#151515'],
  vespula: ['#1E1F22', '#17181A', '#1C1D20', '#2FAE4A'], felicette: ['#F4F4F1', '#1C1C1E', '#1C1C1E', '#E2B33C'] };
const RKT_ICON = ([b, n, f, k]) => SV(`<g transform="rotate(38 16 16)"><path d="M14.5 25.5L16 31L17.5 25.5Z" fill="#EAAA00"/><path d="M13.5 19L9.5 26H13.5ZM18.5 19L22.5 26H18.5Z" fill="${f}" stroke="#F9F6E5" stroke-opacity=".55" stroke-width=".8"/><path d="M13.5 9.5H18.5V26H13.5Z" fill="${b}" stroke="#F9F6E5" stroke-opacity=".7" stroke-width=".9"/><path d="M13.5 13H18.5V15H13.5Z" fill="${k}"/><path d="M13.5 9.5Q16 1 18.5 9.5Z" fill="${n}" stroke="#F9F6E5" stroke-opacity=".7" stroke-width=".9"/></g>`);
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
  <div class="rb-mini rb-panel" title="Campus map (M)"><canvas></canvas><div class="rb-mini-cap"><span><span class="rb-k">M</span> <b>MAP</b></span><span class="rb-mini-r"></span></div></div>
  <div class="rb-prompt rb-panel"><span class="rb-key">Q</span><span class="rb-prompt-t"></span></div>
  <div class="rb-hotbar" role="toolbar" aria-label="Transport"><div class="rb-hb-name" aria-hidden="true"></div><div class="rb-hb-row"></div></div>
  <div class="rb-hint">CLICK TO LOOK AROUND</div>
</div>
<div class="rb-banner"><div class="rb-bn-k"></div><div class="rb-bn-row"><i></i><div class="rb-bn-t"></div><i></i></div><div class="rb-bn-s"></div></div>
<div class="rb-toasts"></div>
<div class="rb-title">
  <div class="rb-scrim"></div><div class="rb-hexfield"></div>
  <div class="rb-t-main">
    <div class="rb-k"><i class="rb-hexi"></i>33.7747° N · 84.3973° W · Atlanta, Georgia</div>
    <h1 class="rb-wordmark" aria-label="RAMBLIN'">RAMBLIN<svg class="rb-sting" viewBox="-2 -1 18 32" aria-hidden="true"><use href="#rb-sting"/></svg></h1>
    <div class="rb-t-sub">a walkable Georgia Tech</div>
    <div class="rb-menuwrap"><div class="rb-menu rb-panel" data-menu="title">
      <button class="rb-mi" data-act="play"><span class="rb-mi-i">01</span>Play</button>
      <button class="rb-mi" data-act="customize"><span class="rb-mi-i">02</span>Customize</button>
      <button class="rb-mi" data-act="settings"><span class="rb-mi-i">03</span>Settings</button>
      <button class="rb-mi" data-act="controls"><span class="rb-mi-i">04</span>Controls</button>
      <button class="rb-mi" data-act="credits"><span class="rb-mi-i">05</span>Credits</button>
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
      <button class="rb-mi" data-act="resume"><span class="rb-mi-i">01</span>Resume</button>
      <button class="rb-mi" data-act="customize"><span class="rb-mi-i">02</span>Customize</button>
      <button class="rb-mi" data-act="settings"><span class="rb-mi-i">03</span>Settings</button>
      <button class="rb-mi" data-act="controls"><span class="rb-mi-i">04</span>Controls</button>
      <button class="rb-mi" data-act="quit"><span class="rb-mi-i">05</span>Quit to title</button>
    </div>
  </div>
</div>
<div class="rb-sheet rb-panel">
  <div class="rb-sheet-head"><div><div class="rb-k rb-sheet-k"></div><h2 class="rb-h2 rb-sheet-t"></h2></div><button class="rb-btn" data-act="back">Back</button></div>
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
<div class="rb-map">
  <canvas class="rb-map-c"></canvas>
  <div class="rb-map-head rb-panel">
    <div><div class="rb-k"><i class="rb-hexi"></i>Campus map</div><div class="rb-map-cur"></div></div>
    <div class="rb-map-btns"><button data-z="in" title="Zoom in">+</button><button data-z="out" title="Zoom out">−</button><button data-z="me" title="Centre on you">ME</button><button data-z="close" title="Close (M)">CLOSE</button></div>
  </div>
  <div class="rb-map-legend rb-panel">
    <div class="p"><i style="--c:#EAAA00" class="h"></i>Landmark</div><div class="p"><i style="--c:${PIN.collect}" class="d"></i>Collectible</div><div class="p"><i style="--c:${PIN.game}" class="o"></i>Minigame</div>
    <div><i style="--c:${MAP_COL.landmark}"></i>Landmark building</div><div><i style="--c:${MAP_COL.greek}"></i>Greek house</div>
    <div><i style="--c:${MAP_COL.campusBld}"></i>Georgia Tech building</div><div><i style="--c:${MAP_COL.campus}" class="l"></i>Campus boundary</div>
  </div>
  <div class="rb-map-tip">Drag to pan · wheel or pinch to zoom · tap to pin</div>
</div>
<div class="rb-inv">
  <div class="rb-inv-box rb-panel" role="dialog" aria-modal="true" aria-label="Inventory">
    <div class="rb-inv-head"><div><div class="rb-k"><i class="rb-hexi"></i>Garage</div><h2 class="rb-h2">Inventory</h2></div><b class="rb-inv-n"></b><button class="rb-btn" data-inv="close">Close</button></div>
    <div class="rb-inv-grid"></div>
    <div class="rb-k">Hotbar</div>
    <div class="rb-inv-bar"></div>
    <div class="rb-inv-info" aria-live="polite"></div>
  </div>
</div>
<div class="rb-modal"><div class="rb-modal-box rb-panel"><div class="rb-k"><i class="rb-hexi"></i>Decision</div><h2 class="rb-h2 rb-modal-t"></h2><div class="rb-menu rb-modal-m"></div></div></div>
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
  const S = Object.assign({ speed: 'normal', sens: 1, invertY: false, volume: 0.8 }, ctx.save.get('settings', null) || {});
  function applySettings() {
    input.state.sensitivity = +S.sens || 1;
    input.state.invertY = !!S.invertY;
    ctx.audio.setVolume(clamp(+S.volume, 0, 1));
    ctx.clock.paused = S.speed === 'paused';
    ctx.clock.speed = SPEEDS[S.speed] || SPEEDS.normal;
  }
  applySettings();
  const saveSettings = () => ctx.save.set('settings', S);

  // ---------------------------------------------------------------- places, map art
  const places = createPlaces(ctx);
  const mkArt = () => createMapArt(ctx.world, (id) => ctx.suppress.has(id) && !ctx.minorIds?.has(id), (b) => b.campus && !!greekLetters(b.name), ctx.anchors.beltline?.lines || []);
  let art = mkArt();
  ctx.on('ready', () => {
    if (ctx.anchors.beltline?.lines) art = mkArt();   // landmarks build after this module
    // The rockets marker keeps one object for the whole game, so recolouring it once makes the minimap and the
    // waypoint use the collectible colour too.
    const yj = ctx.markers.get('yjsp'); if (yj) yj.color = PIN.collect;
  });
  let lmReady = false;
  function ensureLandmarks() {
    if (lmReady) return;
    lmReady = true;
    places.addLandmarks();
    // Only the important landmarks get arrival banners (the campus and the districts keep theirs).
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
  const updateHint = () => root.classList.toggle('rb-unlocked', ctx.state === 'play' && !touch() && !input.state.locked && !overlay);
  document.addEventListener('pointerlockchange', updateHint);

  ctx.on('state', ({ from, to }) => {
    ensureLandmarks();
    root.dataset.state = to;
    if (to === 'pause') pausedAt = ctx.frame;
    if (to !== 'pause' && overlay) { if (overlay === 'map') fm.close(); if (overlay === 'inv') invReset(); overlay = null; delete root.dataset.overlay; }
    if (to === 'play') {
      closeSheet(false);
      if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
      ctx.canvas.focus?.({ preventScroll: true });
      if (from === 'title' || from === 'loading' || from === 'editor') forceBanner = true;
      miniSized = false;
    } else if (scan.on) setScan(false);
    if (to === 'title') { closeSheet(false); teleDirty = true; buildOrbit(); focusFirst('[data-menu="title"] .rb-mi'); }
    if (to === 'pause' && !overlay) { pauseTick(); focusFirst('[data-menu="pause"] .rb-mi'); }
    if (to === 'editor') enterEditor(from);
    updateHint();
  });

  // The title's lazy swarm: bees on ellipses around the menu (outside its corners on desktop; under its glass anyway),
  // built once from the menu's size, CSS-animated, stopped by display:none outside the title.
  let orbitKey = '';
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
    sfx.select(); input.requestLock();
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
    const [k, t] = { settings: ['System', 'Settings'], controls: ['Reference', 'Controls'], credits: ['About', 'Credits'] }[name];
    setText($('.rb-sheet-k'), k); setText($('.rb-sheet-t'), t);
    if (name === 'settings') buildSettings(body);
    else if (name === 'controls') buildControls(body);
    else buildCredits(body);
    root.querySelectorAll('.rb-mi.sel').forEach((b) => b.classList.remove('sel'));
    if (from) from.classList.add('sel');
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
  const BASE_INFO = { walk: 'On foot · Shift sprints', 'rocket-bike': 'Hop on anywhere', buzz: 'Fly as Buzz · B also transforms',
    wreck: 'Walk up to the Wreck to drive it', trike: 'Walk up to the trike to ride it' };
  function items() {   // id -> { name, icon, group (0 transport, 1 cars, 2 rockets), owned, info, hint }
    const m = new Map(), tv = ctx.teamVehicles, rk = ctx.rockets;
    for (const [id, name] of BASE_SLOTS) m.set(id, { name, icon: ICON[id], group: 0, owned: true, info: BASE_INFO[id] });
    if (tv) for (const d of tv.list) {
      const [k, a, b] = VEH[d.key] || ['coupe', '#B3A369', '#F9F6E5'];
      m.set(`veh:${d.key}`, { name: `${d.team} ${d.short}`, icon: SV(VEH_SHAPE[k](a, b)), group: 1, owned: tv.got.has(d.key), info: d.sub || d.name, hint: 'Collect it at the Student Competition Center on 14th Street' });
    }
    if (rk) for (const r of rk.list) {
      m.set(`rocket:${r.id}`, { name: `YJSP ${r.name}`, icon: RKT_ICON(RKT[r.id] || RKT.darcy2), group: 2, owned: rk.got.has(r.id),
        info: `Top ${r.top} m/s · Fuel ${r.fuel} s${r.agile != null ? ` · Agility ${r.agile}` : ''}`, hint: 'Collect it at its plaque outside Montgomery Knight' });
    }
    return m;
  }
  let bar = Array(10).fill(null), itemsNow = items();
  // Run again on 'ready' (the garages load after this module). Without a save: today's order (base, cars, rockets), first 10.
  // Ids not owned and duplicates drop out; walk always comes back.
  function loadBar() {
    itemsNow = items();
    const saved = ctx.save.get('hotbar', null), seen = new Set();
    const src = Array.isArray(saved) ? saved : [...itemsNow.keys()].filter((id) => itemsNow.get(id).owned);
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
      + `<button type="button" class="rb-hb-gar" data-act="inv" title="Inventory (E): arrange the hotbar" aria-label="Inventory, ${have} of ${it.size} owned"><span class="rb-k"><span class="rb-gar-key">E · </span>Garage</span><b>${have}/${it.size}</b></button>`;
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
  ctx.on('modeChange', ({ to }) => updateHotbar(to));
  hbRow.addEventListener('click', (e) => { const b = e.target.closest('[data-transport]'); if (!b) return; if (e.detail) b.blur(); selectTransport(b.dataset.transport); });   // blur: Space must jump, not re-press
  hbRow.addEventListener('pointerover', (e) => { const b = e.target.closest('[data-transport]'); if (b) showName(b); });
  hbRow.addEventListener('focusin', (e) => { const b = e.target.closest('[data-transport]'); if (b) showName(b); });
  const nameOff = () => showName(hbRow.querySelector('[aria-pressed="true"]'), 700);
  hbRow.addEventListener('pointerleave', nameOff);
  hbRow.addEventListener('focusout', nameOff);
  // Digits pick slots in play. Capture on window and stop the event there: the core input maps 1-3 to slot1-3 and
  // player.js toggles the bike on slot1, which would double the switch (slot1 stays on the touch BIKE / GET OFF buttons).
  addEventListener('keydown', (e) => {
    const m = /^Digit(\d)$/.exec(e.code);
    if (!m || modal || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    const slot = (+m[1] + 9) % 10;
    if (overlay === 'inv') { e.stopPropagation(); if (!e.repeat) invDigit(slot); return; }   // inventory: put the hovered item there
    if (ctx.state !== 'play') return;
    e.stopPropagation();
    if (e.repeat) return;
    if (bar[slot]) selectTransport(bar[slot]);   // an empty slot does nothing
  }, true);

  function selectTransport(target) {
    if (ctx.state !== 'play') return;
    let current = ctx.avatar.mode;
    if (target === current) return;
    if (ctx.activity) { ctx.ui.toast('Finish your activity before changing transport.'); return; }
    if (target.startsWith('rocket:')) { ctx.rockets?.pick(target.slice(7)); return; }   // YJSP rockets: stand it up here and board
    if (current.startsWith('rocket:')) { if (!ctx.rockets?.getOut() || target === 'walk') return; current = ctx.avatar.mode; }   // only on the pad
    if (target.startsWith('veh:')) { ctx.teamVehicles?.pick(target.slice(4)); return; }   // SCC garage: summon and drive
    if (current !== 'walk' && current !== 'rocket-bike' && !current.startsWith('veh:')) {
      ctx.ui.toast(current === 'buzz' ? 'Press B to land and return to walking.' : 'Leave your current vehicle first.');
      return;
    }
    if (target === 'walk' && current.startsWith('veh:') && ctx.teamVehicles?.getOut) { ctx.teamVehicles.getOut(); return; }   // pull over first
    if (target === 'walk') { ctx.avatar.setMode('walk'); return; }
    if (current !== 'walk') { ctx.ui.toast('Switch to walking first.'); return; }
    if (target === 'wreck' || target === 'trike') {
      const interaction = ctx.interact.current;
      if (interaction && interaction.id === (target === 'wreck' ? 'wreck' : 'trad:trike')) interaction.use(ctx);
      else ctx.ui.toast(target === 'wreck' ? 'Walk to the Wreck to drive it.' : 'Walk to the trike to ride it.');
      return;
    }
    if (ctx.avatar.modes.has(target)) ctx.avatar.setMode(target);
  }

  // ---------------------------------------------------------------- inventory (E): everything owned, and the 10-slot bar
  // Drag an item onto a slot (slot onto slot swaps, slot back onto the grid clears), or tap to pick up and tap to place.
  // Hover or focus a cell and press 1-0 to put it in that slot. Shift-click sends to the first empty slot / clears a slot;
  // right-click, a long press or Delete clears one. Walk never leaves the bar. Pointer Events only, so mouse and touch
  // behave the same; Tab and Enter cover keyboard-only play. The world pauses underneath, as under the map.
  const inv = { el: $('.rb-inv'), grid: $('.rb-inv-grid'), bar: $('.rb-inv-bar'), info: $('.rb-inv-info'), n: $('.rb-inv-n'),
    held: null, hover: null, drag: null, lp: 0, done: false, ghost: null };
  const GROUPS = ['Transport', 'SCC team cars', 'YJSP rockets'];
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
    if (e.code === 'Tab') {   // keep Tab inside the dialog
      const f = [...inv.el.querySelectorAll('button')], a = f[0], z = f[f.length - 1];
      if (e.shiftKey ? document.activeElement === a || !inv.el.contains(document.activeElement) : document.activeElement === z) { e.preventDefault(); (e.shiftKey ? z : a).focus(); }
      return;
    }
    if (e.code !== 'Delete' && e.code !== 'Backspace') return;
    const c = invTarget();
    if (c && slotOf(c) >= 0) { e.preventDefault(); clearSlot(slotOf(c)); }
  });

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || !root.contains(b)) return;
    const act = b.dataset.act;
    if (act === 'inv') return openInv();
    if (act === 'play' && ctx.state === 'title') return wipeToPlay();
    if (act === 'play' || act === 'resume') return startPlay();
    if (act === 'settings' || act === 'controls' || act === 'credits') { if (sheetName === act) return closeSheet(); sfx.select(); return openSheet(act, b.classList.contains('rb-mi') ? b : null); }
    if (act === 'back') return closeSheet();
    if (act === 'customize') { sfx.select(); closeSheet(false); editorFrom = ctx.state === 'pause' ? 'pause' : 'title'; return ctx.setState('editor'); }
    if (act === 'quit') { sfx.back(); return ctx.setState('title'); }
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
    const btns = [...menu.querySelectorAll('button')], n = btns.length;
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
    bn.s.textContent = String(sub ?? '');
    bn.anim?.cancel();
    bn.el.style.opacity = 1;
    bn.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2,.7,.2,1)' });
    bn.box = bn.el.getBoundingClientRect(); bn.until = now + ms + 500;   // waypoint labels keep off it (wpFrame)
    bn.t.animate(matchMedia('(prefers-reduced-motion: reduce)').matches ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ transform: 'scaleX(1.12)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, easing: 'cubic-bezier(.2,.7,.2,1)' });
    for (const r of bn.el.querySelectorAll('.rb-bn-row i')) r.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 650, easing: 'cubic-bezier(.2,.7,.2,1)' });
    clearTimeout(bn.timer);
    bn.timer = setTimeout(() => {
      bn.anim = bn.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: 'ease-in' });
      bn.anim.onfinish = () => { bn.el.style.opacity = 0; bn.anim = null; };
    }, ms);
    sfx.banner();
  }
  const toastsBox = $('.rb-toasts'), promptEl = $('.rb-prompt'), promptT = $('.rb-prompt-t'), panelsBox = $('.rb-panels');
  const panels = new Map();
  Object.assign(ctx.ui, {
    hasMenus: true,
    banner(title, sub = '', ms = 3500) { showBanner(title, sub, ms, '', false); },
    toast(text, ms = 2500) {
      const t = el('div', 'rb-toast rb-panel', toastsBox, String(text ?? ''));
      while (toastsBox.children.length > 3) toastsBox.firstChild.remove();
      t.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
      setTimeout(() => { const a = t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300 }); a.onfinish = () => t.remove(); }, ms);
      sfx.tick();
    },
    prompt(text) {
      if (text) { setText(promptT, String(text)); promptEl.classList.add('show'); } else promptEl.classList.remove('show');
    },
    panel(id, html, className) {
      let p = panels.get(id);
      if (html == null) { if (p) { p.el.remove(); panels.delete(id); } return; }
      if (!p) { p = { el: el('div', 'rb-hp rb-panel', panelsBox), html: null, cls: '' }; panels.set(id, p); }
      const cls = className ? String(className) : '';
      if (p.cls !== cls) { p.cls = cls; p.el.className = `rb-hp rb-panel${cls ? ` ${cls}` : ''}`; }
      if (p.html !== html) { p.html = html; p.el.innerHTML = html; }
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

  // ---------------------------------------------------------------- touch buttons (merged from every module)
  const owners = new Map();
  function applyButtons() {
    const by = new Map();
    for (const b of BASE_BUTTONS) by.set(b.action, { ...b });
    for (const list of owners.values()) for (const b of list) if (b && b.action) by.set(b.action, { ...(by.get(b.action) || {}), ...b });
    const it = by.get('interact');
    if (it) it.hidden = !ctx.interact.current;
    input.setButtons([...by.values()]);
  }
  ctx.on('ui:buttons', (d) => {
    if (!d || !d.owner) return;
    if (Array.isArray(d.buttons) && d.buttons.length) owners.set(d.owner, d.buttons); else owners.delete(d.owner);
    applyButtons();
  });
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
        if (o.color) { b.style.setProperty('--c', o.color); b.title = o.label; b.setAttribute('aria-label', `${cat.label}: ${o.label}`); }
        b.onclick = () => { edLook[cat.key] = o.value; applyLook(); sfx.tick(); };
        return b;
      });
    }
    markLook();
  }
  function markLook() {
    for (const cat of edCats) {
      let label = '';
      cat.options.forEach((o, i) => { const on = same(edLook[cat.key], o.value); cat.btns[i].classList.toggle('on', on); if (on) label = o.color ? '' : o.label; });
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
  function buildSettings(body) {
    body.innerHTML = `
      <section><div class="rb-k">Graphics quality</div>
        <div class="rb-seg" data-set="quality"><button data-v="low">Low</button><button data-v="medium">Medium</button><button data-v="high">High</button><button data-v="auto">Auto</button></div>
        <div class="rb-note rb-q-note"></div></section>
      <section><div class="rb-k">Time of day <b class="rb-hour-v"></b></div>
        <input class="rb-range" type="range" data-set="hour" min="0" max="24" step="0.05">
        <div class="rb-seg" data-set="speed"><button data-v="paused">Paused</button><button data-v="slow">Slow</button><button data-v="normal">Normal</button><button data-v="fast">Fast</button></div>
        <div class="rb-note">Normal: one game hour every three minutes. 10 October, Eastern Daylight Time.</div></section>
      <section><div class="rb-k">Look sensitivity <b class="rb-sens-v"></b></div>
        <input class="rb-range" type="range" data-set="sens" min="0.2" max="3" step="0.05">
        <label class="rb-check"><input type="checkbox" data-set="invertY"> Invert vertical look</label></section>
      <section><div class="rb-k">Volume <b class="rb-vol-v"></b></div>
        <input class="rb-range" type="range" data-set="volume" min="0" max="1" step="0.01"></section>`;
    const set = (k) => body.querySelector(`[data-set="${k}"]`);
    set('hour').value = ctx.clock.hour; set('sens').value = S.sens; set('volume').value = S.volume; set('invertY').checked = !!S.invertY;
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
    if (k === 'quality') { if (v === 'auto') ctx.setQuality(ctx.isTouch ? 'medium' : 'high', true); else ctx.setQuality(v, false); }
    if (k === 'speed') { S.speed = v; applySettings(); saveSettings(); }
    sfx.tick();
    settingsTick();
  });
  sheetBody.addEventListener('input', (e) => {
    const i = e.target, k = i.dataset.set;
    if (!k || sheetName !== 'settings') return;
    if (k === 'hour') { ctx.clock.hour = +i.value % 24; ctx.save.set('hour', ctx.clock.hour); }
    if (k === 'sens') S.sens = +i.value;
    if (k === 'volume') S.volume = +i.value;
    if (k === 'invertY') S.invertY = i.checked;
    if (k !== 'hour') { applySettings(); saveSettings(); }
    if (i.type === 'range') fillRange(i);
    settingsTick();
  });
  sheetBody.addEventListener('change', (e) => { if (e.target.dataset.set === 'volume') sfx.tick(); });
  function fillRange(i) { i.style.setProperty('--p', `${(((+i.value - +i.min) / (+i.max - +i.min)) * 100).toFixed(1)}%`); }
  let emaMs = 16;
  function settingsTick() {
    const body = $('.rb-sheet-body');
    if (sheetName !== 'settings') return;
    const q = ctx.quality, cur = q.auto ? 'auto' : q.name;
    body.querySelectorAll('[data-set="quality"] button').forEach((b) => b.classList.toggle('on', b.dataset.v === cur));
    body.querySelectorAll('[data-set="speed"] button').forEach((b) => b.classList.toggle('on', b.dataset.v === S.speed));
    setText(body.querySelector('.rb-q-note'), `${q.auto ? `Auto steers resolution from frame times (${q.name}). ` : ''}Frame ${emaMs.toFixed(1)} ms · ${ctx.renderer.getPixelRatio().toFixed(2)}x pixels`);
    const hr = body.querySelector('[data-set="hour"]');
    if (!hourDrag && Math.abs(+hr.value - ctx.clock.hour) > 0.02) { hr.value = ctx.clock.hour; fillRange(hr); }
    setText(body.querySelector('.rb-hour-v'), clockStr());
    setText(body.querySelector('.rb-sens-v'), `${(+S.sens).toFixed(2)}x`);
    setText(body.querySelector('.rb-vol-v'), `${Math.round(S.volume * 100)}%`);
  }
  function buildControls(body) {
    const codes = (acts) => acts.flatMap((a) => Object.entries(input.KEYMAP || {}).filter(([, x]) => x === a).map(([c]) => c));
    const keys = (acts) => {
      const cs = codes(acts);
      const names = [...new Set(cs.filter((c) => !c.startsWith('Arrow') || acts[0] !== 'forward').map((c) => KEYNAME[c] || (c.startsWith('Key') ? c.slice(3) : c.startsWith('Digit') ? c.slice(5) : c)))];
      if (acts[0] === 'forward' && cs.some((c) => c.startsWith('Arrow'))) names.push('Arrows');
      if (acts[0] === 'fire') names.push('Click');
      if (acts[0] === 'ability') names.push('Right click');
      return names.map((n) => `<span class="rb-cap">${n}</span>`).join('');
    };
    const rows = ACTIONS.filter(([a]) => codes(a).length).map(([a, label]) => `<tr><td>${label}</td><td>${keys(a)}</td></tr>`).join('');
    const kb = `
      <section><div class="rb-k">Keyboard and mouse</div><table class="rb-keys"><tr><td>Look</td><td><span class="rb-cap">Mouse</span></td></tr>${rows}<tr><td>Transport hotbar</td><td><span class="rb-cap">1</span> to <span class="rb-cap">0</span></td></tr></table>
        <div class="rb-note">Click the view to capture the mouse. Esc releases it and pauses. In the inventory, drag items onto the hotbar, or hover one and press a number.</div></section>`;
    const tc = `
      <section><div class="rb-k">Touch</div><table class="rb-keys">
        <tr><td>Move</td><td>Left thumb, anywhere on the left</td></tr><tr><td>Sprint</td><td>Push past the ring</td></tr>
        <tr><td>Look</td><td>Drag on the right</td></tr><tr><td>Zoom</td><td>Pinch</td></tr>
        <tr><td>Actions</td><td>Hex buttons, bottom right</td></tr><tr><td>Inventory</td><td>GARAGE, by the hotbar</td></tr><tr><td>Map, scan, pause</td><td>Top right</td></tr>
        <tr><td>YJSP rocket</td><td>THRUST burns, the stick steers, CHUTE / EXIT</td></tr></table></section>`;
    const rk = `
      <section><div class="rb-k">YJSP rockets</div><table class="rb-keys">
        <tr><td>Collect</td><td><span class="rb-cap">Q</span> at a plaque outside Montgomery Knight</td></tr>
        <tr><td>Burn the engine</td><td><span class="rb-cap">Space</span><span class="rb-cap">Shift</span></td></tr>
        <tr><td>Nose over / pull up</td><td><span class="rb-cap">W</span><span class="rb-cap">S</span></td></tr>
        <tr><td>Turn</td><td><span class="rb-cap">A</span><span class="rb-cap">D</span></td></tr>
        <tr><td>Parachute</td><td><span class="rb-cap">Q</span><span class="rb-cap">C</span></td></tr><tr><td>Get out (on the ground)</td><td><span class="rb-cap">Q</span></td></tr></table>
        <div class="rb-note">Fuel only burns with the engine on. Empty, it coasts and falls; the parachute opens near the ground. It refuels after landing.</div></section>`;
    body.innerHTML = touch() ? tc + kb + rk : kb + rk + tc;
  }
  function buildCredits(body) {
    body.innerHTML = `<div class="rb-credits"><section>
      <p><b>RAMBLIN'</b> — a walkable, stylised Georgia Tech at 1:1.</p>
      <p><b>Map data</b> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>, ODbL. The baked campus data is a derivative database under the ODbL.</p>
      <p><b>Elevation</b> AWS Terrain Tiles (Mapzen Terrarium) from USGS 3DEP / NED, public domain.</p>
      <p><b>Typeface</b> JetBrains Mono, SIL Open Font License 1.1.</p>
      <p>Hive theme: Tech Navy, Tech Gold, Buzz Gold. Font: JetBrains Mono (OFL).</p>
      <p><b>Engine</b> three.js (MIT). Every sound is synthesised in code.</p></section></div>`;
  }

  // ---------------------------------------------------------------- HUD: readout, place banners
  const ro = { em: $('.rb-ro-place em'), name: $('.rb-ro-place span'), sub: $('.rb-ro-sub'), clock: $('.rb-ro-clock'), mode: $('.rb-ro-mode'), coords: $('.rb-ro-coords'), tele: $('.rb-ro-tele') };
  const pw = { a: $('.rb-pw-a'), b: $('.rb-pw-b') };
  function clockStr() { const h = ((ctx.clock.hour % 24) + 24) % 24, hh = Math.floor(h); return `${pad2(hh)}:${pad2(Math.floor((h - hh) * 60))}`; }
  const coordStr = (x, z) => { const [lat, lon] = ctx.unproj(x, z), d = innerWidth < 400 ? 4 : 5; return `${lat.toFixed(d)}° N  ${Math.abs(lon).toFixed(d)}° W`; };
  const CARD = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  let hdg = 0, lastPX = NaN, lastPZ = NaN, lastImp = -1, lastBanner = '', lastBannerAt = -1e9;
  const shownAt = new Map();
  function placeLines() {
    const best = places.best >= 0 ? places.list[places.best] : null, imp = places.imp >= 0 ? places.list[places.imp] : null;
    return [best, best ? best.name : 'Atlanta', imp && imp !== best ? imp.name : best ? best.sub || (imp ? '' : 'Atlanta, Georgia') : 'Georgia, USA'];
  }
  function placeTick() {
    const A = ctx.avatar;
    places.query(A.pos.x, A.pos.z);
    const [best, l1, l2] = placeLines();
    setText(ro.em, best && best.letters ? best.letters : '');
    setText(ro.name, l1);
    setText(ro.sub, l2);
    const imp = places.imp >= 0 ? places.list[places.imp] : null, now = performance.now();
    if (imp && (forceBanner || (places.imp !== lastImp && !(lastPX === lastPX && places.contains(imp, lastPX, lastPZ))))) {
      const recent = now - (shownAt.get(imp) ?? -1e9) < 45000 || (imp.name === lastBanner && now - lastBannerAt < 45000);
      if (forceBanner || !recent) {
        showBanner(imp.name, imp.letters || imp.sub || '', 3800, imp.kind === 'landmark' ? 'Landmark' : imp.kind === 'district' ? 'District' : 'Entering', true);
        shownAt.set(imp, now); lastBanner = imp.name; lastBannerAt = now;
      }
    }
    forceBanner = false;
    lastImp = places.imp; lastPX = A.pos.x; lastPZ = A.pos.z;
  }
  function readoutTick() {
    const A = ctx.avatar, m = A.modes?.get?.(A.mode);
    setText(ro.clock, clockStr());
    setText(ro.mode, String((m && m.label) || A.mode || 'walk').toUpperCase());
    setText(ro.coords, coordStr(A.pos.x, A.pos.z));
    const deg = Math.round((((hdg * 180) / Math.PI) % 360 + 360) % 360) % 360;
    setText(cmp.hdg, `${String(deg).padStart(3, '0')}°`);
    setText(ro.tele,`HDG ${String(deg).padStart(3, '0')}° ${CARD[Math.round(deg / 45) % 8]}  ELEV ${Math.round(ELEV0 + (ctx.inside ? ctx.heightAt(A.pos.x, A.pos.z) : A.pos.y))} m  ${A.vel.length().toFixed(1)} m/s`);
  }
  function pauseTick() {
    const A = ctx.avatar;
    places.query(A.pos.x, A.pos.z);
    const [best, l1, l2] = placeLines();
    setText(pw.a, `${best && best.letters ? `${best.letters} ` : ''}${l1}${l2 ? ` · ${l2}` : ''}`);
    setText(pw.b, `${clockStr()} EDT · ${DATE} · ${coordStr(A.pos.x, A.pos.z)}`);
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
  let miniSized = false;
  miniEl.addEventListener('click', () => { if (ctx.state === 'play') openMap(); });
  function miniFrame() {
    if (!miniSized) {
      const css = miniC.clientWidth || 176;
      mini.size = Math.round(css * Math.min(2, devicePixelRatio || 1));
      miniC.width = miniC.height = mini.size;
      miniSized = true; mini.x = NaN;
    }
    const A = ctx.avatar, target = A.mode === 'buzz' || A.mode.startsWith('rocket:') ? 420 : A.mode === 'wreck' ? 240 : 140;
    mini.r += (target - mini.r) * 0.06;
    const has = ctx.markers.size > 0;
    if (Math.abs(A.pos.x - mini.x) < 0.25 && Math.abs(A.pos.z - mini.z) < 0.25 && Math.abs(hdg - mini.h) < 0.003 && Math.abs(A.yaw - mini.yaw) < 0.01
      && Math.abs(mini.r - mini.rr) < 0.5 && !(has && ++mini.n % 6 === 0)) return;
    mini.x = A.pos.x; mini.z = A.pos.z; mini.h = hdg; mini.yaw = A.yaw; mini.rr = mini.r;
    drawMinimap(miniG, art, mini.size, A.pos.x, A.pos.z, hdg, A.yaw, mini.r, ctx.markers, markerColor);
    setText(miniR, `${Math.round(mini.r * 2 / 10) * 10} m`);
  }

  // ---------------------------------------------------------------- full map (M)
  const fm = {
    c: $('.rb-map-c'), cur: $('.rb-map-cur'), s: 1, vx: 0, vz: 0, W: 0, H: 0, dpr: 1, dirty: false, labels: [], ptrs: new Map(), down: null,
    open() {
      fm.vx = ctx.avatar.pos.x; fm.vz = ctx.avatar.pos.z; fm.s = touch() ? 0.7 : 0.95;
      fm.resize(); fm.labels = buildLabels(); fm.pins = gamePins(); fm.dirty = true;   // the world is paused while the map is open
      setText(fm.cur, coordStr(fm.vx, fm.vz));
      $('.rb-map-tip').textContent = touch() ? 'Drag to pan · pinch to zoom · tap to pin' : 'Drag to pan · wheel to zoom · click to pin';
      fm.hud = [...root.querySelectorAll('.rb-map-head, .rb-map-legend, .rb-map-tip')].map((e) => { const b = e.getBoundingClientRect(); return [b.left - 4, b.top - 4, b.right + 4, b.bottom + 4]; });
    },
    close() { fm.ptrs.clear(); },
    resize() { fm.W = vw; fm.H = vh; fm.dpr = Math.min(2, devicePixelRatio || 1); fm.c.width = Math.round(vw * fm.dpr); fm.c.height = Math.round(vh * fm.dpr); fm.dirty = true; },
  };
  fm.g = fm.c.getContext('2d');
  function openMap() {
    if (overlay || modal) return;
    mapReturn = ctx.state;
    overlay = 'map'; root.dataset.overlay = 'map';
    if (ctx.state === 'play') ctx.setState('pause');
    fm.open(); sfx.open(); updateHint();
  }
  function closeMap() {
    if (overlay !== 'map') return;
    overlay = null; delete root.dataset.overlay;
    fm.close(); sfx.back();
    if (mapReturn === 'play' && ctx.state === 'pause') { ctx.setState('play'); input.requestLock(); } else if (ctx.state === 'pause') pauseTick();
    updateHint();
  }
  function buildLabels() {
    const L = [];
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
      if (a) L.push({ x: a[0], z: a[1], t: t || m.name || k, pri: 2, min: 0, f: 'l' });
    }
    return L.sort((a, b) => a.pri - b.pri);
  }
  // Static full-map pins {x, z, t, cat}: collectibles not found yet ('collect') and minigame starts ('game').
  // Every source is optional (modules may be missing or switched off with ?only=).
  function gamePins() {
    const P = [], R = ctx.rockets, V = ctx.teamVehicles, T = ctx.traditions, tState = T?.state?.();
    const group = (pts, t) => {   // one pin at the middle of a cluster, labelled with how many are left
      if (!pts.length) return;
      let x = 0, z = 0;
      for (const p of pts) { x += p.x; z += p.z; }
      P.push({ x: x / pts.length, z: z / pts.length, t, cat: 'collect' });
    };
    if (R?.list) {
      const left = R.list.filter((r) => !R.got.has(r.id)).map((r) => R.state(r.id)?.a?.plaque).filter(Boolean);
      group(left, `YJSP rockets ${left.length}/${R.list.length}`);
    }
    if (V?.list) {
      const left = V.list.filter((d) => !V.got.has(d.key)).map((d) => V.state(d.key)?.pos).filter(Boolean);
      group(left, `SCC cars ${left.length}/${V.list.length}`);
    }
    const signed = new Set(tState?.save?.burdell || []);
    (T?.burdell?.spots || []).forEach((s, i) => { if (!signed.has(i) && s.pos) P.push({ x: s.pos.x, z: s.pos.z, t: '', cat: 'collect' }); });
    const game = (xz, t) => { if (xz) P.push({ x: xz[0], z: xz[1], t, cat: 'game' }); };
    const at = (a) => a?.pos && [a.pos.x, a.pos.z];
    if (ctx.dining) {
      game(at(ctx.anchors.nav) || [514, 395], 'Dining Wars · Nav');
      game(at(ctx.anchors.willage) || [-673, -545.5], 'Dining Wars · Willage');
    }
    if (T) {
      game(tState?.cake0, 'Freshman Cake Race');
      game(tState?.grid, 'Mini 500');
      // Steal the T sits 14 m out from the tower's pin, so the purple circle does not hide the gold one.
      const t = at(ctx.anchors.techTowerT), a = ctx.landmarks.get('tech_tower')?.meta.anchor;
      if (t && a) { const d = Math.hypot(t[0] - a[0], t[1] - a[1]) || 1; game([a[0] + (t[0] - a[0]) / d * 14, a[1] + (t[1] - a[1]) / d * 14], 'Steal the T'); }
      else game(t, 'Steal the T');
    }
    return P;
  }
  ctx.ui.mapPins = gamePins;   // debug / tests: what the full map pins right now
  // Markers the static pins already show (the full map skips them; the minimap and waypoints keep them).
  const PINNED = new Set(['yjsp', 'scc', 'trad:cake', 'trad:mini', 'trad:t', 'dining:join-nav', 'dining:join-willage']);
  const FONTS = { d: '700 13px "RB Mono", ui-monospace, monospace', l: '700 12px "RB Mono", ui-monospace, monospace', a: '500 11px "RB Mono", ui-monospace, monospace', g: '700 12px "RB Mono", ui-monospace, monospace', b: '500 10.5px "RB Mono", ui-monospace, monospace', m: '700 11.5px "RB Mono", ui-monospace, monospace' };
  const FILL = { d: '#ffffff', l: '#ffffff', a: 'rgba(255,255,255,.8)', g: '#ffffff', b: 'rgba(255,255,255,.66)', m: '#ffffff' };
  function fmDraw() {
    const { g, s, dpr, W, H } = fm, ox = fm.vx - W / 2 / s, oz = fm.vz - H / 2 / s;
    art.draw(g, s * dpr, ox, oz, Math.round(W * dpr), Math.round(H * dpr));
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const placed = [...(fm.hud || [])];
    const free = (x0, y0, x1, y1) => { for (const r of placed) if (x0 < r[2] && x1 > r[0] && y0 < r[3] && y1 > r[1]) return false; placed.push([x0, y0, x1, y1]); return true; };
    const label = (x, y, t, f, dy = 0) => {
      g.font = FONTS[f];
      const w = g.measureText(t).width + 8, h = f === 'd' ? 18 : 15;
      if (x - w / 2 < 2 || x + w / 2 > W - 2 || y + dy - h / 2 < 2 || y + dy + h / 2 > H - 2) return false;
      if (!free(x - w / 2, y + dy - h / 2, x + w / 2, y + dy + h / 2)) return false;
      g.lineWidth = 3.5; g.strokeStyle = 'rgba(2,22,42,.92)'; g.strokeText(t, x, y + dy);
      g.fillStyle = FILL[f]; g.fillText(t, x, y + dy);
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
    // You.
    const A = ctx.avatar, px = (A.pos.x - ox) * s, pz = (A.pos.z - oz) * s;
    g.save(); g.translate(px, pz); g.rotate(hdg);
    g.beginPath(); g.moveTo(0, -12); g.lineTo(8.5, 9); g.lineTo(0, 4.5); g.lineTo(-8.5, 9); g.closePath();
    g.fillStyle = '#EAAA00'; g.strokeStyle = '#001c36'; g.lineWidth = 2; g.fill(); g.stroke(); g.restore();
    free(px - 12, pz - 12, px + 12, pz + 12);
    label(px, pz, 'YOU', 'm', 20);
    // Important landmarks first, so their gold pins and names win over markers and game pins.
    for (const l of fm.labels) {
      if (l.f !== 'l') continue;
      const x = (l.x - ox) * s, y = (l.z - oz) * s;
      if (x < -60 || y < -20 || x > W + 60 || y > H + 20) continue;
      free(x - 5, y - 5, x + 5, y + 5);
      g.fillStyle = '#EAAA00'; g.strokeStyle = '#001a33'; g.lineWidth = 1; hexPath(g, x, y, 6); g.fill(); g.stroke();
      label(x, y, l.t, 'l', -13);
    }
    // Markers, then places by priority.
    for (const [k, m] of ctx.markers) {
      if (PINNED.has(k)) continue;
      const x = (m.x - ox) * s, y = (m.z - oz) * s;
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      g.fillStyle = markerColor(m.color); g.strokeStyle = '#001a33'; g.lineWidth = 1.5;
      hexPath(g, x, y, m.kind === 'zone' ? 11 : 9); g.fill(); g.stroke();
      free(x - 9, y - 9, x + 9, y + 9);
      if (m.label) label(x, y, String(m.label), 'm', 19);
    }
    // Collectibles (blue diamonds) and minigames (purple circles with a navy dot).
    for (const p of fm.pins || []) {
      const x = (p.x - ox) * s, y = (p.z - oz) * s;
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      g.strokeStyle = '#001a33'; g.lineWidth = 1.5; g.beginPath();
      if (p.cat === 'collect') { g.fillStyle = PIN.collect; g.moveTo(x, y - 7); g.lineTo(x + 7, y); g.lineTo(x, y + 7); g.lineTo(x - 7, y); g.closePath(); }
      else { g.fillStyle = PIN.game; g.arc(x, y, 6, 0, Math.PI * 2); }
      g.fill(); g.stroke();
      if (p.cat === 'game') { g.fillStyle = '#001a33'; g.beginPath(); g.arc(x, y, 2, 0, Math.PI * 2); g.fill(); }
      free(x - 7, y - 7, x + 7, y + 7);
      // above the pin, else below it, beside it, or off a corner (Mini 500 sits between Freshman Hill's name and a rocket)
      if (p.t) {
        g.font = FONTS.m; const hw = g.measureText(p.t).width / 2 + 4;
        for (const [ox, oy] of [[0, -16], [0, 17], [12 + hw, 0], [-12 - hw, 0], [hw - 6, 17], [6 - hw, 17], [hw - 6, -16], [6 - hw, -16]]) if (label(x + ox, y, p.t, 'm', oy)) break;
      }
    }
    for (const l of fm.labels) {
      if (s < l.min) continue;
      const x = (l.x - ox) * s, y = (l.z - oz) * s;
      if (x < -60 || y < -20 || x > W + 60 || y > H + 20) continue;
      if (l.f === 'l') continue;
      label(x, y, l.f === 'g' && s > 2.2 ? l.t2 : l.t, l.f);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  const zoomAt = (cx, cy, f) => {
    const wx = fm.vx + (cx - fm.W / 2) / fm.s, wz = fm.vz + (cy - fm.H / 2) / fm.s;
    fm.s = clamp(fm.s * f, 0.12, 9);
    fm.vx = clamp(wx - (cx - fm.W / 2) / fm.s, ctx.terrain.x0, ctx.terrain.xMax); fm.vz = clamp(wz - (cy - fm.H / 2) / fm.s, ctx.terrain.z0, ctx.terrain.zMax);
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
    setText(fm.cur, coordStr(fm.vx + (e.clientX - fm.W / 2) / fm.s, fm.vz + (e.clientY - fm.H / 2) / fm.s) + `  ·  ${fmtDist(Math.hypot(fm.vx + (e.clientX - fm.W / 2) / fm.s - ctx.avatar.pos.x, fm.vz + (e.clientY - fm.H / 2) / fm.s - ctx.avatar.pos.z))} from you`);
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
    fm.vx = clamp(fm.vx - dx / fm.s, ctx.terrain.x0, ctx.terrain.xMax); fm.vz = clamp(fm.vz - dy / fm.s, ctx.terrain.z0, ctx.terrain.zMax); fm.dirty = true;
  });
  const fmUp = (e) => {
    fm.ptrs.delete(e.pointerId);
    const d = fm.down;
    if (e.type === 'pointerup' && d && !d.moved && performance.now() - d.t < 450) {
      const wx = fm.vx + (e.clientX - fm.W / 2) / fm.s, wz = fm.vz + (e.clientY - fm.H / 2) / fm.s, pin = ctx.markers.get('ui:pin');
      if (pin && Math.hypot(pin.x - wx, pin.z - wz) * fm.s < 14) ctx.markers.delete('ui:pin');
      else ctx.markers.set('ui:pin', { x: wx, z: wz, label: 'Pin', color: '#EAAA00', kind: 'pin' });
      sfx.tick(); fm.dirty = true;
    }
    fm.down = null;
  };
  fm.c.addEventListener('pointerup', fmUp); fm.c.addEventListener('pointercancel', fmUp);
  $('.rb-map-btns').addEventListener('click', (e) => {
    const z = e.target.closest('[data-z]')?.dataset.z;
    if (z === 'in') zoomAt(fm.W / 2, fm.H / 2, 1.6);
    if (z === 'out') zoomAt(fm.W / 2, fm.H / 2, 1 / 1.6);
    if (z === 'me') { fm.vx = ctx.avatar.pos.x; fm.vz = ctx.avatar.pos.z; fm.dirty = true; }
    if (z === 'close') return closeMap();
    if (z) sfx.tick();
  });

  // ---------------------------------------------------------------- Tech Scan (Tab / T)
  const arBox = $('.rb-ar'), sweep = $('.rb-sweep'), scanBar = $('.rb-scanbar');
  const scan = { on: false, cands: [], slots: [], order: [], hud: [], max: 6 };
  for (let i = 0; i < 8; i++) {
    const r = el('div', 'rb-st', arBox), ln = el('div', 'ln', r), card = el('div', 'card rb-panel', r);
    const nm = el('div', 'nm', card), mt = el('div', 'mt', card), fx = el('div', 'fx', card);
    scan.slots.push({ r, c: ['tl', 'tr', 'bl', 'br'].map((k) => el('i', k, r)), ln, card, nm, mt, fx, t: null, on: false, nocard: false, w: 0, h: 0 });
  }
  // HUD boxes the cards keep clear of, measured when the scan opens (one layout read).
  function scanHud() {
    scan.hud.length = 0;
    for (const e of document.querySelectorAll('.rb-readout, .rb-compass, .rb-mini, .rb-scanbar, .rb-hp, .rb-prompt.show, .rb-tbtn, .rb-hint, #credit')) {
      const b = e.getBoundingClientRect();
      if (b.width && b.height) scan.hud.push(b.left - 6, b.top - 6, b.right + 6, b.bottom + 6);
    }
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
          if (!_box.isEmpty() && _box.max.x - _box.min.x < 500 && _box.max.z - _box.min.z < 500) ({ x: x0, y: y0, z: z0 } = _box.min, { x: x1, y: y1, z: z1 } = _box.max);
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
      scanSelect();
      scanHud();
      sweep.animate([{ transform: 'translateY(0)', opacity: 0.9 }, { transform: `translateY(${vh}px)`, opacity: 0.2 }], { duration: 700, easing: 'cubic-bezier(.3,.1,.3,1)' });
      sfx.scanOn();
    } else {
      for (const s of scan.slots) if (s.on) { s.on = false; s.t = null; s.r.classList.remove('on'); }
      sfx.scanOff();
    }
  }
  function scanSelect() {
    const cx = camera.position.x, cz = camera.position.z;
    camera.getWorldDirection(_dir);
    const picks = [];
    for (const t of scan.cands) {
      const mx = (t.x0 + t.x1) / 2, mz = (t.z0 + t.z1) / 2, dx = mx - cx, dz = mz - cz, d = Math.hypot(dx, dz), R = t.lm ? 420 : 250;
      if (d > R || dx * _dir.x + dz * _dir.z < -20) continue;
      _v.set(mx, (t.y0 + t.y1) / 2, mz).project(camera);
      if (_v.z > 1 || Math.abs(_v.x) > 1.05 || Math.abs(_v.y) > 1.1) continue;
      t.d = d; t.score = d - (t.lm ? 160 : 0) - (t.p.kind === 'greek' ? 30 : 0);
      picks.push(t);
    }
    picks.sort((a, b) => a.score - b.score);
    picks.length = Math.min(picks.length, scan.max);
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
      setText(s.mt, [t.p.kind === 'landmark' ? 'Landmark' : t.p.sub, fmtDist(t.d), h > 3 ? `${Math.round(h)} m tall` : ''].filter(Boolean).join(' · '));
    }
    // Card sizes for the layout (one layout read per tick), most important target placed first.
    for (const s of scan.slots) if (s.t && s.on) { s.w = s.card.offsetWidth; s.h = s.card.offsetHeight; }
    scan.order = scan.slots.filter((s) => s.t).sort((a, b) => a.t.score - b.t.score);
    setText(scanBar, `TECH SCAN · ${picks.length} IN VIEW · RANGE 250 M`);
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
        cx = clamp(k & 1 ? x0 - GX - w : x1 + GX, 8, vw - 8 - w);
        cy = clamp(k & 2 ? y0 + GY : y0 - GY - h, 8, vh - 8 - h);
        ok = free(cx, cy, cx + w, cy + h);
      }
      for (let k = 2; k < 20 && !ok; k++) {   // slide down / up on the right, then the left
        cx = clamp(k & 1 ? x0 - GX - w : x1 + GX, 8, vw - 8 - w);
        cy = clamp(y0 - GY - h + (k & 2 ? 1 : -1) * (k >> 2) * (h + 6), 8, vh - 8 - h);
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
  for (let i = 0; i < 8; i++) {
    const r = el('div', 'rb-wp', arBox);
    el('div', 'd', r);
    const l = el('div', 'l', r), ln = el('b', null, l), ld = el('span', null, l);
    wp.slots.push({ r, ln, ld, m: null, gy: 0, on: false, right: false });
  }
  function wpSelect() {
    const A = ctx.avatar, list = [];
    for (const m of ctx.inside ? [] : ctx.markers.values()) {   // outdoor waypoints make no sense indoors
      const d = Math.hypot(m.x - A.pos.x, m.z - A.pos.z);
      if (!(d > m.range)) list.push([d, m]);   // optional range (m): no screen waypoint beyond it; the minimap still shows it
    }
    list.sort((a, b) => a[0] - b[0]);
    wp.slots.forEach((s, i) => {
      const [d, m] = list[i] || [0, null];
      if (m !== s.m) { s.m = m; if (m) { s.gy = m.y ?? ctx.heightAt(m.x, m.z); s.r.style.setProperty('--c', markerColor(m.color)); } }
      if (m) { setText(s.ln, String(m.label || '')); setText(s.ld, fmtDist(d)); }
      if (!m && s.on) { s.on = false; s.r.classList.remove('on'); }
    });
  }
  let wpAvoid = [], wpAvoidAt = -1e9;   // HUD boxes edge pins step around (minimap, touch buttons), re-measured every 0.5 s
  function wpFrame() {
    const placed = [];   // edge pins that kept their label this frame (slots run nearest first)
    const now = performance.now(), bnOn = now < (bn.until || 0);
    if (now - wpAvoidAt > 500) {
      wpAvoidAt = now;
      wpAvoid = [...document.querySelectorAll('.rb-mini, .rb-tbtn, .rb-readout, .rb-hotbar, .rb-mp')].map((e) => e.getBoundingClientRect()).filter((b) => b.width && b.height);
    }
    for (const s of wp.slots) {
      const m = s.m;
      if (!m) continue;
      _v.set(m.x, s.gy + 3, m.z).applyMatrix4(camera.matrixWorldInverse);
      const behind = _v.z > -0.5;
      let x, y, edge = behind;
      if (!behind) {
        _v.applyMatrix4(camera.projectionMatrix);
        x = (_v.x * 0.5 + 0.5) * vw; y = (-_v.y * 0.5 + 0.5) * vh;
        if (x < 30 || x > vw - 30 || y < 30 || y > vh - 30) edge = true;
      }
      if (edge) {
        // Pin to the screen border in the marker's direction (camera space).
        _v.set(m.x, s.gy + 3, m.z).applyMatrix4(camera.matrixWorldInverse);
        let dx = _v.x, dy = -_v.y;
        if (behind && Math.abs(dx) < 1e-3) dx = 1e-3;
        const k = Math.min((vw / 2 - 34) / Math.max(Math.abs(dx), 1e-6), (vh / 2 - 34) / Math.max(Math.abs(dy), 1e-6));
        x = vw / 2 + dx * k; y = vh / 2 + dy * k;
        for (const b of wpAvoid) if (x > b.left - 16 && x < b.right + 16 && y > b.top - 26 && y < b.bottom + 26) y = b.top > vh / 2 ? b.top - 26 : b.bottom + 26;
      }
      if (!s.on) { s.on = true; s.r.classList.add('on'); }
      s.r.classList.toggle('edge', edge);
      const right = x > vw - 200;
      const inBn = bnOn && y > bn.box.top - 12 && y < bn.box.bottom + 12 && (right ? x - 160 : x) < bn.box.right && (right ? x : x + 160) > bn.box.left;
      const lx0 = right ? x - 160 : x, lx1 = right ? x : x + 160;   // label over a HUD panel: hide the label, keep the cell
      const inHud = wpAvoid.some((b) => y > b.top - 12 && y < b.bottom + 12 && lx0 < b.right && lx1 > b.left);
      const mute = scan.on || inBn || inHud || (edge && placed.some(([px, py]) => Math.abs(px - x) < 120 && Math.abs(py - y) < 16));
      if (edge && !mute) placed.push([x, y]);
      s.r.classList.toggle('mute', mute);
      if (right !== s.right) { s.right = right; s.r.classList.toggle('right', right); }
      s.r.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    }
  }

  // ---------------------------------------------------------------- frame hooks
  ctx.on('resize', ({ w, h }) => { vw = w; vh = h; miniSized = false; if (overlay === 'map') fm.resize(); if (scan.on) scanHud(); });
  // Per-frame overlays run in a rAF callback queued from update(). The core's loop queues its own next frame before it
  // calls update(), so in the next animation frame this runs right after the core has rendered: overlays match it.
  let tick = 0, queued = false, frameErr = false;
  function postFrame() {
    queued = false;
    try {
      if (ctx.state === 'play') {
        camera.getWorldDirection(_dir);
        const l = Math.hypot(_dir.x, _dir.z);
        hdg = l > 0.03 ? Math.atan2(_dir.x, -_dir.z) : ctx.avatar.camYaw;
        miniFrame(); compassFrame(); wpFrame();
        if (scan.on) scanFrame();
      } else if (overlay === 'map' && fm.dirty) { fm.dirty = false; fmDraw(); }
    } catch (e) { if (!frameErr) { frameErr = true; ctx.report('ui frame', e); } }
  }
  function update(dt) {
    if (!queued) { queued = true; requestAnimationFrame(postFrame); }
    emaMs = emaMs * 0.95 + Math.min(100, dt * 1000) * 0.05;
    if (input.pressed('menu') && ctx.frame > pausedAt) {
      if (modal) { sfx.back(); closeModal(null); } else if (overlay === 'map') closeMap();
      else if (overlay === 'inv') { if (inv.held || inv.drag) { invReset(); renderInv(); } else closeInv(); }   // Esc drops a held item first
      else if (sheetName) closeSheet(); else if (ctx.state === 'editor') editorDone(); else if (ctx.state === 'pause') startPlay();
    }
    if (input.pressed('inventory') && !modal) { if (overlay === 'inv') closeInv(); else if (ctx.state === 'play' && !overlay) openInv(); }
    if (input.pressed('map') && !modal) { if (overlay === 'map') closeMap(); else if (ctx.state === 'play' || (ctx.state === 'pause' && !sheetName)) openMap(); }
    if (ctx.state === 'play' && input.pressed('scan')) setScan(!scan.on);
    tick += dt;
    if (tick >= 0.25) {
      tick = 0;
      const st = ctx.state;
      if (st === 'play') { placeTick(); readoutTick(); wpSelect(); if (scan.on) scanSelect(); } else if (st === 'title') teleTick();
      if (sheetName === 'settings') settingsTick();
    }
  }
  return { update };
}
