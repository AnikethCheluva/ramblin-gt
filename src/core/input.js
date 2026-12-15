// Keyboard + mouse (pointer lock) + touch (left stick, right drag look, buttons) folded into one action model.
//   input.held('sprint'), input.pressed('interact') (true for one frame), input.move {x: right, y: forward},
//   input.look {dx, dy} (pixels this frame), input.zoom (wheel / pinch this frame)
// Touch buttons: input.setButtons([{action, label}]) and input.showButton(action, bool). The UI module styles them
// through the .rb-touch / .rb-tbtn / .rb-stick classes.
export const KEYMAP = {
  KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'sprint', ShiftRight: 'sprint', Space: 'jump',
  KeyX: 'down', KeyQ: 'interact', KeyE: 'inventory', KeyF: 'fire', KeyM: 'map',
  Tab: 'scan', KeyT: 'scan', Escape: 'menu', KeyH: 'horn', KeyR: 'reset', KeyG: 'ability',
  KeyC: 'chat', Enter: 'chat', NumpadEnter: 'chat', KeyP: 'party',   // multiplayer.js and party.js open them: the text field needs the focus before the key is over
  KeyJ: 'logbook', Digit1: 'slot1', Digit2: 'slot2', Digit3: 'slot3',
};
// Football, basketball and baseball lend the right hand's keys while they run (games.js: claim with hands, state.keys): K does what
// Space does, J what Q does, L what F does, U I O what 1 2 3 do. The left hand keeps WASD and Shift, and the old keys still work.
export const HANDS = { KeyK: 'jump', KeyJ: 'interact', KeyL: 'fire', KeyU: 'slot1', KeyI: 'slot2', KeyO: 'slot3' };
// The cards of football's plays and baseball's pitches, in order. Not K: it throws the pitch or picks the play that is chosen, as Space does.
export const CARDS = ['KeyJ', 'KeyL', 'Semicolon', 'Quote', 'KeyH'];

// With state.arrowLook (ui.js: on foot and as Buzz) the arrows turn the view instead, so the mouse is not needed.
const ARROWS = { ArrowLeft: 'lookLeft', ArrowRight: 'lookRight', ArrowUp: 'lookUp', ArrowDown: 'lookDown' };

export function createInput(canvas) {
  const held = new Set(), queued = new Set(), now = new Set(), byKey = new Map();   // byKey: code -> the action its press started
  const move = { x: 0, y: 0 }, look = { dx: 0, dy: 0 };
  let zoom = 0, zoomQ = 0;
  const state = {
    enabled: true,
    touch: matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches,
    locked: false,
    sensitivity: 1,
    invertY: false,
    arrowLook: false,
    runLock: false,   // the stick pushed far up and let go keeps running (ui.js: on foot)
    lefty: false, haptics: true,
    keys: null,   // code -> action over KEYMAP: HANDS while a team sport runs
    auto: null,   // { x, y, hold }: a traffic stop drives this frame, as stick (x null: the player steers) and handbrake (modules/gtpd_patrol.js)
  };
  // It lasts one frame: whoever wants to go on driving sets it again, so a car can never stay without a driver.
  let auto = null;
  const taken = (a) => auto && (a === 'jump' || a === 'sprint' || a === 'reset' || a === 'exit');

  const down = (a) => { if (!held.has(a)) queued.add(a); held.add(a); };
  const up = (a) => held.delete(a);
  // A touch button's action ends when its own pointer lifts anywhere: setButtons() rebuilds the buttons and
  // showButton()/the UI hide them, and either can take a button out from under a finger before it lifts.
  const pointerAction = new Map();   // pointerId -> { a: action, b: button, x, y, look }
  const thumbOn = (a) => { for (const p of pointerAction.values()) if (p.a === a) return true; return false; };
  const releasePointer = (e) => {
    const p = pointerAction.get(e.pointerId);
    if (!p) return;
    pointerAction.delete(e.pointerId); p.b.classList.remove('on');
    if (!thumbOn(p.a)) up(p.a);
  };
  addEventListener('pointerup', releasePointer, true);
  addEventListener('pointercancel', releasePointer, true);
  // Browsers make a click only of a lone finger's tap. With a thumb on the stick or on GAS, a tap on any other button (hotbar,
  // chat, small map, the x of a game) is clicked here; should a browser click it as well, that second click is dropped.
  const fingers = new Map();   // pointerId -> { el: button under it, x, y, many: not alone }
  let tapped = null, tappedAt = 0;
  addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    const many = fingers.size > 0;
    for (const f of fingers.values()) f.many = true;
    fingers.set(e.pointerId, { el: e.target.closest?.('button:not(.rb-tbtn), .rb-mini'), x: e.clientX, y: e.clientY, many });
  }, true);
  const lift = (e) => {
    const f = fingers.get(e.pointerId);
    fingers.delete(e.pointerId);
    if (e.type !== 'pointerup' || !f?.el || !f.many || Math.hypot(e.clientX - f.x, e.clientY - f.y) > 10) return;
    tapped = f.el; tappedAt = performance.now();
    f.el.click();
  };
  addEventListener('pointerup', lift, true);
  addEventListener('pointercancel', lift, true);
  addEventListener('click', (e) => { if (e.isTrusted && performance.now() - tappedAt < 500 && tapped?.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);

  addEventListener('keydown', (e) => {
    const a = (state.arrowLook && ARROWS[e.code]) || state.keys?.[e.code] || KEYMAP[e.code];
    if (!a) return;
    const t = e.target;
    if (t && (t.isContentEditable || t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !/^(range|checkbox|radio|button|submit|color)$/.test(t.type)))) return;   // typing text is not playing; sliders still let Esc close menus
    if (!state.enabled && a !== 'menu' && a !== 'map' && a !== 'inventory' && a !== 'logbook') return;   // menus keep Tab / Space / arrows
    if (a === 'scan' || a === 'jump' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    byKey.set(e.code, a);
    down(a);
  });
  addEventListener('keyup', (e) => { const a = byKey.get(e.code) || (held.has(ARROWS[e.code]) ? ARROWS[e.code] : KEYMAP[e.code]); byKey.delete(e.code); if (a) up(a); });
  // A call, a notification or a menu in the middle: fingers that lift then are never reported, so let go of everything.
  function letGo() {
    held.clear(); byKey.clear(); looks.clear(); fingers.clear();
    for (const p of pointerAction.values()) p.b.classList.remove('on');
    pointerAction.clear();
    endStick();
  }
  addEventListener('blur', letGo);
  addEventListener('resize', () => {   // the phone was turned while it keeps running: RUN stays in sight
    if (!stick.lock) return;
    stickEl.style.left = Math.max(75, Math.min(innerWidth - 75, stick.ox)) + 'px';
    stickEl.style.top = Math.max(110, Math.min(innerHeight - 150, stick.oy)) + 'px';
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });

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
  const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0, sprint: false, far: false, lock: false };
  function endStick(lock = false) {
    Object.assign(stick, { id: null, x: 0, y: 0, sprint: false, far: false, lock });
    stickEl.classList.toggle('lock', lock);
    if (!lock) { stickEl.style.display = 'none'; knob.style.transform = ''; }
  }
  const turn = (dx, dy) => { look.dx += dx * 1.5 * state.sensitivity; look.dy += dy * 1.5 * state.sensitivity * (state.invertY ? -1 : 1); };
  const looks = new Map();
  let pinch = 0;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || !state.enabled) return;
    state.touch = true; root.style.display = '';
    canvas.setPointerCapture(e.pointerId);
    if (stick.id === null && (state.lefty ? innerWidth - e.clientX : e.clientX) < innerWidth * 0.45) {
      endStick();
      Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY });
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
      stick.far = state.runLock && dy < -96 && Math.abs(dx) < -0.6 * dy;
      stickEl.classList.toggle('lock', stick.far);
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
    turn(e.clientX - p.x, e.clientY - p.y);
    p.x = e.clientX; p.y = e.clientY;
  });
  const end = (e) => {
    if (e.pointerId === stick.id) endStick(stick.far && e.type === 'pointerup');
    looks.delete(e.pointerId);
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  const buttons = new Map();
  let shown = '';
  function setButtons(defs) {
    if (shown === (shown = JSON.stringify(defs))) return;
    btnBox.textContent = '';
    buttons.clear();
    for (const d of defs) {
      const b = document.createElement('button');
      b.className = 'rb-tbtn';
      b.dataset.action = d.action;
      if (d.slot != null) b.dataset.slot = d.slot;
      b.textContent = d.label;
      if (d.name) b.setAttribute('aria-label', d.name);
      b.style.cssText = 'width:64px;height:64px;border-radius:50%;border:2px solid #B3A369;background:rgba(0,48,87,.72);color:#fff;font:600 12px/1 ui-monospace,Menlo,monospace;touch-action:none';
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); pointerAction.set(e.pointerId, { a: d.action, b, x: e.clientX, y: e.clientY, look: false }); down(d.action); b.classList.add('on'); if (state.haptics) navigator.vibrate?.(8); });
      // the thumb on a button still turns the view: past 10 px its drag is a look
      b.addEventListener('pointermove', (e) => {
        const p = pointerAction.get(e.pointerId);
        if (!p || (!p.look && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 10)) return;
        if (p.look) turn(e.clientX - p.x, e.clientY - p.y);
        p.look = true; p.x = e.clientX; p.y = e.clientY;
      });
      // no compatibility click after a tap: it would land on whatever the button just opened (the map's CLOSE)
      b.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
      if (d.hidden) b.style.display = 'none';
      btnBox.appendChild(b);
      buttons.set(d.action, b);
    }
  }
  const labelButton = (action, text) => { const b = buttons.get(action); if (b && b.textContent !== text) b.textContent = text; };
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
    if (stick.id !== null) { x = stick.x; y = y || stick.y; } else if (stick.lock && state.runLock) y = y || 1;   // GAS and BRAKE win over the stick
    if (!y && thumbOn('sprint')) y = 1;   // BOOST alone drives on
    auto = state.auto; state.auto = null;
    if (auto) { x = auto.x ?? x; y = auto.y; }
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    move.x = state.enabled ? x : 0; move.y = state.enabled ? y : 0;
    zoom = zoomQ + pinch; zoomQ = 0; pinch = 0;
  }
  function endFrame() { look.dx = 0; look.dy = 0; }

  return {
    state, move, look, KEYMAP, HANDS, CARDS, setButtons, showButton, labelButton, letGo, update, endFrame,
    held: (a) => state.enabled && (taken(a) ? a === 'jump' && auto.hold : held.has(a) || (a === 'sprint' && (stick.sprint || (stick.lock && state.runLock)))),
    heldKey: (a) => state.enabled && !taken(a) && held.has(a),   // a key or a touch button: not the stick pushed past its rim (sprint)
    pressed: (a) => now.has(a) && !taken(a),
    press: (a) => queued.add(a),   // as if its key had been tapped (the UI's Walk slot lands Buzz)
    get zoom() { return zoom; },
    requestLock() { if (!state.touch && document.pointerLockElement !== canvas) canvas.requestPointerLock?.()?.catch?.(() => {}); },
    exitLock() { if (document.pointerLockElement) document.exitPointerLock(); },
    showTouch(on) { root.style.display = on && state.touch ? '' : 'none'; if (!on) letGo(); },
  };
}
