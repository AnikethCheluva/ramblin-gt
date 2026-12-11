// Keyboard + mouse (pointer lock) + touch (left stick, right drag look, buttons) folded into one action model.
//   input.held('sprint'), input.pressed('interact') (true for one frame), input.move {x: right, y: forward},
//   input.look {dx, dy} (pixels this frame), input.zoom (wheel / pinch this frame)
// Touch buttons: input.setButtons([{action, label}]) and input.showButton(action, bool). The UI module styles them
// through the .rb-touch / .rb-tbtn / .rb-stick classes.
export const KEYMAP = {
  KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'sprint', ShiftRight: 'sprint', Space: 'jump',
  KeyX: 'down', KeyQ: 'interact', KeyE: 'inventory', KeyB: 'transform', KeyF: 'fire', KeyM: 'map',
  Tab: 'scan', KeyT: 'scan', Escape: 'menu', KeyH: 'horn', KeyR: 'reset', KeyG: 'ability',
  KeyC: 'chat', Enter: 'chat', NumpadEnter: 'chat', KeyP: 'party',   // multiplayer.js and party.js open them: the text field needs the focus before the key is over
  KeyJ: 'logbook', Digit1: 'slot1', Digit2: 'slot2', Digit3: 'slot3',
};

// With state.arrowLook (ui.js: on foot and as Buzz) the arrows turn the view instead, so the mouse is not needed.
const ARROWS = { ArrowLeft: 'lookLeft', ArrowRight: 'lookRight', ArrowUp: 'lookUp', ArrowDown: 'lookDown' };

export function createInput(canvas) {
  const held = new Set(), queued = new Set(), now = new Set();
  const move = { x: 0, y: 0 }, look = { dx: 0, dy: 0 };
  let zoom = 0, zoomQ = 0;
  const state = {
    enabled: true,
    touch: matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches,
    locked: false,
    sensitivity: 1,
    invertY: false,
    arrowLook: false,
  };

  const down = (a) => { if (!held.has(a)) queued.add(a); held.add(a); };
  const up = (a) => held.delete(a);
  // A touch button's action ends when its own pointer lifts anywhere: setButtons() rebuilds the buttons and
  // showButton()/the UI hide them, and either can take a button out from under a finger before it lifts.
  const pointerAction = new Map();   // pointerId -> action
  const releasePointer = (e) => { const a = pointerAction.get(e.pointerId); if (a !== undefined) { pointerAction.delete(e.pointerId); up(a); } };
  addEventListener('pointerup', releasePointer, true);
  addEventListener('pointercancel', releasePointer, true);

  addEventListener('keydown', (e) => {
    const a = (state.arrowLook && ARROWS[e.code]) || KEYMAP[e.code];
    if (!a) return;
    const t = e.target;
    if (t && (t.isContentEditable || t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !/^(range|checkbox|radio|button|submit|color)$/.test(t.type)))) return;   // typing text is not playing; sliders still let Esc close menus
    if (!state.enabled && a !== 'menu' && a !== 'map' && a !== 'inventory' && a !== 'logbook') return;   // menus keep Tab / Space / arrows
    if (a === 'scan' || a === 'jump' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    down(a);
  });
  addEventListener('keyup', (e) => { const a = held.has(ARROWS[e.code]) ? ARROWS[e.code] : KEYMAP[e.code]; if (a) up(a); });
  addEventListener('blur', () => held.clear());

  // Mouse.
  document.addEventListener('pointerlockchange', () => { state.locked = document.pointerLockElement === canvas; });
  addEventListener('mousemove', (e) => {
    if (!state.locked || !state.enabled) return;
    look.dx += e.movementX * state.sensitivity;
    look.dy += e.movementY * state.sensitivity * (state.invertY ? -1 : 1);
  });
  canvas.addEventListener('mousedown', (e) => {
    if (!state.locked || !state.enabled) return;
    if (e.button === 0) down('fire');
    if (e.button === 2) down('ability');
  });
  addEventListener('mouseup', (e) => { if (e.button === 0) up('fire'); if (e.button === 2) up('ability'); });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('wheel', (e) => { if (state.enabled) zoomQ += Math.sign(e.deltaY); }, { passive: true });

  // Touch: floating stick on the left 45%, drag-to-look elsewhere, two fingers pinch to zoom.
  const root = document.createElement('div');
  root.className = 'rb-touch';
  root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:20;display:none';
  const stickEl = document.createElement('div');
  stickEl.className = 'rb-stick';
  stickEl.style.cssText = 'position:absolute;width:110px;height:110px;margin:-55px 0 0 -55px;border-radius:50%;border:2px solid rgba(179,163,105,.7);background:rgba(0,48,87,.25);display:none';
  const knob = document.createElement('div');
  knob.style.cssText = 'position:absolute;left:35px;top:35px;width:40px;height:40px;border-radius:50%;background:rgba(234,170,0,.8)';
  stickEl.appendChild(knob);
  const btnBox = document.createElement('div');
  btnBox.className = 'rb-tbtns';
  btnBox.style.cssText = 'position:absolute;right:calc(14px + env(safe-area-inset-right));bottom:calc(14px + env(safe-area-inset-bottom));display:flex;flex-wrap:wrap-reverse;flex-direction:row-reverse;gap:10px;max-width:220px;pointer-events:auto';
  root.append(stickEl, btnBox);
  document.body.appendChild(root);

  // id null = no stick finger. iOS Safari hands out negative pointerIds, so -1 / >= 0 cannot mean 'none'.
  const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0, sprint: false };
  const looks = new Map();
  let pinch = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || !state.enabled) return;
    state.touch = true; root.style.display = '';
    canvas.setPointerCapture(e.pointerId);
    if (stick.id === null && e.clientX < innerWidth * 0.45) {
      Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0, sprint: false });
      stickEl.style.display = ''; stickEl.style.left = e.clientX + 'px'; stickEl.style.top = e.clientY + 'px';
    } else looks.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'touch') return;
    if (e.pointerId === stick.id) {
      const R = 50, dx = e.clientX - stick.ox, dy = e.clientY - stick.oy, d = Math.hypot(dx, dy);
      const k = d > R ? R / d : 1;
      stick.x = (dx * k) / R; stick.y = (-dy * k) / R; stick.sprint = d > R * 1.35;
      knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
      return;
    }
    const p = looks.get(e.pointerId);
    if (!p) return;
    if (looks.size === 2) {
      const [a, b] = [...looks.values()];
      const before = Math.hypot(a.x - b.x, a.y - b.y);
      p.x = e.clientX; p.y = e.clientY;
      const after = Math.hypot(a.x - b.x, a.y - b.y);
      pinch += (before - after) * 0.02;
      return;
    }
    look.dx += (e.clientX - p.x) * 1.5 * state.sensitivity;
    look.dy += (e.clientY - p.y) * 1.5 * state.sensitivity * (state.invertY ? -1 : 1);
    p.x = e.clientX; p.y = e.clientY;
  });
  const end = (e) => {
    if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; stick.sprint = false; stickEl.style.display = 'none'; knob.style.transform = ''; }
    looks.delete(e.pointerId);
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  const buttons = new Map();
  function setButtons(defs) {
    btnBox.textContent = '';
    buttons.clear();
    for (const d of defs) {
      const b = document.createElement('button');
      b.className = 'rb-tbtn';
      b.dataset.action = d.action;
      b.textContent = d.label;
      if (d.name) b.setAttribute('aria-label', d.name);
      b.style.cssText = 'width:64px;height:64px;border-radius:50%;border:2px solid #B3A369;background:rgba(0,48,87,.72);color:#fff;font:600 12px/1 ui-monospace,Menlo,monospace;touch-action:none';
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); pointerAction.set(e.pointerId, d.action); down(d.action); });
      // no compatibility click after a tap: it would land on whatever the button just opened (the map's CLOSE)
      b.addEventListener('touchend', (e) => e.preventDefault(), { passive: false });
      const release = () => up(d.action);
      b.addEventListener('pointerup', release); b.addEventListener('pointercancel', release); b.addEventListener('pointerleave', release);
      if (d.hidden) b.style.display = 'none';
      btnBox.appendChild(b);
      buttons.set(d.action, b);
    }
  }
  const showButton = (action, on) => { const b = buttons.get(action); if (b) b.style.display = on ? '' : 'none'; };

  let last = 0;
  function update() {
    const t = performance.now(), dt = Math.min(0.05, (t - last) / 1000) * state.sensitivity;
    last = t;
    if (state.arrowLook && state.enabled) {   // about 110 degrees a second sideways, 60 up and down
      look.dx += ((held.has('lookRight') ? 1 : 0) - (held.has('lookLeft') ? 1 : 0)) * 800 * dt;
      look.dy += ((held.has('lookDown') ? 1 : 0) - (held.has('lookUp') ? 1 : 0)) * 450 * dt * (state.invertY ? -1 : 1);
    }
    now.clear();
    for (const a of queued) now.add(a);
    queued.clear();
    let x = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
    let y = (held.has('forward') ? 1 : 0) - (held.has('back') ? 1 : 0);
    if (stick.id !== null) { x = stick.x; y = stick.y; }
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    move.x = state.enabled ? x : 0; move.y = state.enabled ? y : 0;
    zoom = zoomQ + pinch; zoomQ = 0; pinch = 0;
  }
  function endFrame() { look.dx = 0; look.dy = 0; }

  return {
    state, move, look, KEYMAP, setButtons, showButton, update, endFrame,
    held: (a) => state.enabled && (held.has(a) || (a === 'sprint' && stick.sprint)),
    pressed: (a) => now.has(a),
    press: (a) => queued.add(a),   // as if its key had been tapped (the UI's Walk slot lands Buzz)
    get zoom() { return zoom; },
    requestLock() { if (!state.touch && document.pointerLockElement !== canvas) canvas.requestPointerLock?.()?.catch?.(() => {}); },
    exitLock() { if (document.pointerLockElement) document.exitPointerLock(); },
    showTouch(on) { root.style.display = on && state.touch ? '' : 'none'; },
  };
}
