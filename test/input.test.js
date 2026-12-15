import test from 'node:test';
import assert from 'node:assert/strict';

// The touch half of src/core/input.js on a DOM of plain event targets.
const el = () => Object.assign(new EventTarget(), {
  style: {}, dataset: {}, children: [], classList: { on: new Set(), add(c) { this.on.add(c); }, remove(c) { this.on.delete(c); }, toggle(c, v) { if (v) this.on.add(c); else this.on.delete(c); } },
  append(...c) { this.children.push(...c); }, appendChild(c) { this.children.push(c); }, setPointerCapture() {}, setAttribute() {},
});
const win = new EventTarget();
Object.assign(globalThis, {
  innerWidth: 400, innerHeight: 800, matchMedia: () => ({ matches: true }),
  addEventListener: win.addEventListener.bind(win), document: Object.assign(new EventTarget(), { createElement: el, body: el() }),
});
const { createInput, KEYMAP } = await import('../src/core/input.js');
const fire = (target, type, o) => { const e = Object.assign(new Event(type), { pointerType: 'touch', stopPropagation() {}, ...o }); target.dispatchEvent(e); if (/up|cancel/.test(type)) win.dispatchEvent(Object.assign(new Event(type), o)); };

// First: every createInput() listens to the same window.
test('touch: a tap on the hotbar clicks while another finger is down, once', () => {
  const canvas = el(), clicks = [], slot = Object.assign(el(), { click: () => clicks.push(1), closest: () => slot, contains: (t) => t === slot });
  createInput(canvas);
  const at = (type, pointerId, target, clientX) => win.dispatchEvent(Object.defineProperty(Object.assign(new Event(type), { pointerType: 'touch', pointerId, clientX, clientY: 700 }), 'target', { value: target }));
  const tap = (id, x1) => { at('pointerdown', id, slot, 200); at('pointerup', id, slot, x1); return clicks.length; };
  assert.equal(tap(1, 200), 0);   // a lone finger: the browser makes the click
  at('pointerdown', 2, canvas, 50);   // the stick
  assert.equal(tap(3, 203), 1);
  assert.equal(tap(4, 230), 1);   // slid off: no tap
  at('pointerup', 2, canvas, 50);
  assert.equal(tap(5, 200), 1);
  at('pointerdown', 6, slot, 200); at('pointerdown', 7, canvas, 50); at('pointerup', 6, slot, 200);   // both land at once
  assert.equal(clicks.length, 2);
});

test('touch: stick, look and buttons at once, and nothing stays stuck', () => {
  const canvas = el(), input = createInput(canvas), box = document.body.children.at(-1).children[1];
  input.setButtons([{ action: 'jump', label: 'JUMP' }, { action: 'forward', label: 'GAS' }]);
  const [jump, gas] = box.children;

  fire(canvas, 'pointerdown', { pointerId: 1, clientX: 50, clientY: 500 });
  fire(jump, 'pointerdown', { pointerId: 2, clientX: 350, clientY: 600 });
  fire(canvas, 'pointermove', { pointerId: 1, clientX: 100, clientY: 500 });
  input.update();
  assert.equal(input.move.x, 1);
  assert.ok(input.pressed('jump') && input.held('jump'));

  fire(jump, 'pointermove', { pointerId: 2, clientX: 353, clientY: 600 });
  assert.equal(input.look.dx, 0);   // a resting thumb does not look
  fire(jump, 'pointermove', { pointerId: 2, clientX: 330, clientY: 600 });
  fire(jump, 'pointermove', { pointerId: 2, clientX: 310, clientY: 600 });
  assert.equal(input.look.dx, -30);   // its drag does, off the button too
  assert.ok(input.held('jump'));

  fire(gas, 'pointerdown', { pointerId: 3, clientX: 300, clientY: 600 });
  input.update();
  assert.ok(input.move.x > 0.7 && input.move.y > 0.7);   // steer with the left thumb, gas with the right
  input.setButtons([]);   // the buttons go away under both thumbs
  win.dispatchEvent(Object.assign(new Event('pointerup'), { pointerId: 2 }));
  assert.ok(!input.held('jump') && input.held('forward'));

  win.dispatchEvent(new Event('blur'));   // a call comes in
  input.update();
  assert.deepEqual([input.move.x, input.move.y, input.held('forward')], [0, 0, false]);
});

test('touch: the stick pushed far up and let go keeps running until the next touch', () => {
  const canvas = el(), input = createInput(canvas);
  const push = (type) => { fire(canvas, 'pointerdown', { pointerId: 1, clientX: 50, clientY: 500 }); fire(canvas, 'pointermove', { pointerId: 1, clientX: 50, clientY: 390 }); fire(canvas, type, { pointerId: 1 }); input.update(); };
  push('pointerup');
  assert.equal(input.move.y, 0);   // only where ui.js allows it
  input.state.runLock = true;
  push('pointerup');
  assert.ok(input.move.y === 1 && input.held('sprint'));
  fire(canvas, 'pointerdown', { pointerId: 4, clientX: 60, clientY: 600 }); fire(canvas, 'pointerup', { pointerId: 4 }); input.update();
  assert.equal(input.move.y, 0);
  push('pointerup');   // the phone is turned meanwhile: RUN stays on the screen
  globalThis.innerHeight = 360; win.dispatchEvent(new Event('resize')); globalThis.innerHeight = 800;
  assert.equal(document.body.children.at(-1).children[0].style.top, '210px');
  push('pointercancel');
  assert.equal(input.move.y, 0);
});

test('Buzz and the rocket bike have no key of their own: the hotbar has them', () => {
  assert.ok(!Object.keys(KEYMAP).some((k) => k === 'KeyB'));
});

test('a traffic stop drives for one frame at a time, then the player has the keys back', () => {
  const canvas = el(), input = createInput(canvas), key = (type, code) => win.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { code }));
  for (const k of ['KeyW', 'ShiftLeft', 'Space']) key('keydown', k);
  input.state.auto = { x: 0.5, y: -0.8, hold: false };
  input.update();
  assert.ok(Math.abs(input.move.x - 0.5) < 1e-9 && input.move.y === -0.8);
  assert.ok(!input.held('sprint') && !input.held('jump') && !input.pressed('jump') && input.held('forward'));
  input.state.auto = { x: 0, y: 0, hold: true };
  input.update();
  assert.ok(input.move.y === 0 && input.held('jump') && !input.held('sprint'));
  input.update();   // nobody asked again
  assert.ok(input.move.y === 1 && input.held('sprint') && input.held('jump'));
  for (const k of ['KeyW', 'ShiftLeft', 'Space']) key('keyup', k);
});

test('a team sport lends the keys of the right hand, and gives them back without a stuck key', () => {
  const canvas = el(), input = createInput(canvas), key = (type, code) => win.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { code }));
  const tap = (code) => { key('keydown', code); input.update(); const on = ['jump', 'interact', 'fire', 'slot1', 'slot2', 'slot3', 'logbook'].filter((a) => input.pressed(a)); key('keyup', code); input.update(); return on.join(); };
  assert.equal(tap('KeyJ'), 'logbook');   // outside a game J is the logbook, K and L nothing
  assert.equal(tap('KeyK'), '');
  input.state.keys = input.HANDS;
  assert.deepEqual(['KeyK', 'KeyJ', 'KeyL', 'KeyU', 'KeyI', 'KeyO'].map(tap), ['jump', 'interact', 'fire', 'slot1', 'slot2', 'slot3']);
  assert.deepEqual(['Space', 'KeyQ', 'KeyF', 'Digit1', 'Digit2', 'Digit3'].map(tap), ['jump', 'interact', 'fire', 'slot1', 'slot2', 'slot3']);   // the old keys too
  key('keydown', 'KeyK'); input.update();
  assert.ok(input.held('jump'));   // held: the shot of basketball
  input.state.keys = null;   // the game ends under the finger
  key('keyup', 'KeyK'); input.update();
  assert.ok(!input.held('jump'));
  assert.equal(tap('KeyJ'), 'logbook');
});

test('the stick pushed past its rim is sprint, but not a held key; Shift is both', () => {
  const canvas = el(), input = createInput(canvas);
  fire(canvas, 'pointerdown', { pointerId: 1, clientX: 50, clientY: 500 }); fire(canvas, 'pointermove', { pointerId: 1, clientX: 50, clientY: 420 });
  input.update();
  assert.ok(input.held('sprint') && !input.heldKey('sprint'));
  fire(canvas, 'pointerup', { pointerId: 1 });
  win.dispatchEvent(Object.assign(new Event('keydown'), { code: 'ShiftLeft' }));
  assert.ok(input.held('sprint') && input.heldKey('sprint'));
  win.dispatchEvent(Object.assign(new Event('keyup'), { code: 'ShiftLeft' }));
  assert.ok(!input.heldKey('sprint'));
});
