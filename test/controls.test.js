import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { CARDS, HANDS, KEYMAP } from '../src/core/input.js';
import { capOf, CONTROLS, controlsNow, GAMES, keysOf, noHome } from '../src/ui/controls.js';

const now = (mode, more) => controlsNow({ avatar: { mode }, ...more });
const caps = (mode) => CONTROLS[mode][1].map((r) => capOf(r, '1'));

test('every row names real keys, and no key means two things at once', () => {
  const actions = new Set(Object.values(KEYMAP));
  for (const [mode, [, rows]] of Object.entries(CONTROLS)) {
    for (const [what, , , old = []] of rows) if (Array.isArray(what)) for (const a of [...what, ...old]) assert.ok(actions.has(a) || a in HANDS || CARDS.includes(a), `${mode}: ${a}`);
    assert.equal(new Set(caps(mode)).size, rows.length, mode);
    if (mode !== 'any') assert.ok(rows.length >= 3 && rows.length <= 8 && caps(mode).includes('C') && rows.every((r) => r[1]), mode);
  }
  assert.deepEqual(caps('walk'), ['WASD', 'Shift', 'Space', 'Q', 'C', 'E', 'M']);
  assert.deepEqual(keysOf([['chat']]), ['C', 'Enter']);
  assert.ok(!Object.keys(KEYMAP).some((c) => c.startsWith('Control')), 'Ctrl+W closes the tab');
});

test('the team sports show the right hand on the line, and the old keys beside it on the sheet', () => {
  assert.deepEqual(caps('court'), ['WASD', 'Shift', 'K', 'C', 'J', 'L', 'Esc', 'U I']);
  assert.deepEqual(caps('ball'), ['WASD', 'Shift', 'K', 'C', 'U I O', 'J', 'Esc']);
  assert.deepEqual(caps('bat'), ['WASD', 'K', 'C', "J L ; '", 'Esc']);
  const sheet = (mode, word) => keysOf(CONTROLS[mode][1].find((r) => r[1] === word));
  assert.deepEqual(sheet('court', 'shoot'), ['K', 'Space']);
  assert.deepEqual(sheet('court', 'pass'), ['J', 'Q']);
  assert.deepEqual(sheet('court', 'steal'), ['L', 'F']);
  assert.deepEqual(sheet('court', 'pass to'), ['U', 'I', '1', '2']);
  assert.deepEqual(sheet('ball', 'throw'), ['U', 'I', 'O', '1', '2', '3']);
  assert.deepEqual(sheet('bat', 'pitch'), ['J', 'L', ';', "'"]);
  // K throws the chosen pitch and picks the chosen play, as Space does, so no card is on it
  assert.ok(!CARDS.includes(Object.keys(HANDS).find((c) => HANDS[c] === 'jump')));
  // what a lent key does is what its old key does, and no lent key is a key of the left hand's
  for (const [c, a] of Object.entries(HANDS)) { assert.ok(Object.values(KEYMAP).includes(a), c); assert.ok(!['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Escape', 'KeyM', 'KeyC', 'KeyP', 'Enter'].includes(c), c); }
});

test('the chat key is on the line in a window 800 px wide', () => {   // 356 px there (.rb-ctl in style.js), 7.2 px a letter
  for (const [mode, [, rows]] of Object.entries(CONTROLS)) if (mode !== 'any') {
    const upTo = rows.slice(0, rows.findIndex(([what]) => what[0] === 'chat') + 1);
    const w = upTo.reduce((s, r) => s + (capOf(r, '1').length + r[1].length) * 7.2 + 15 + 8, -8);
    assert.ok(w <= 356, `${mode}: ${w}`);
  }
});

test('the rows follow what you do', () => {
  assert.equal(now('walk'), 'walk');
  assert.equal(now('walk', { inside: { key: 'culc' }, activity: { name: 'exploring Clough Commons' } }), 'room');
  assert.equal(now('walk', { inside: { key: 'marta' }, marta: { train: 0 } }), 'train');
  assert.equal(now('walk', { inside: { key: 'marta' }, marta: { train: null } }), 'room');
  assert.equal(now('walk', { activity: { name: 'Dining Wars' } }), 'food');
  assert.equal(now('walk', { inside: { key: 'stadium' }, activity: { name: 'Football' } }), 'ball');
  assert.equal(now('walk', { inside: { key: 'arena' }, activity: { name: 'Basketball' } }), 'court');
  assert.equal(now('walk', { activity: { name: 'Baseball' } }), 'bat');
  assert.equal(now('rocket-bike', { activity: { name: 'Dining Wars' } }), 'bike');
  assert.equal(now('buzz', { activity: { name: 'Steal the T' } }), 'buzz');
  assert.equal(now('wreck', { activity: { name: 'Wreck Parade' } }), 'parade');
  assert.equal(now('veh:baja', { activity: { name: 'Baja course' } }), 'course');
  assert.equal(now('veh:solar'), 'drive');
  assert.equal(now('wreck', { activity: { controls: noHome } }), 'away');   // at the airport R takes no car home
  assert.equal(now('veh:gtpd', { activity: { controls: noHome } }), 'away');
  assert.equal(now('rocket-bike', { activity: { controls: noHome } }), 'bike');
  assert.ok(!caps('away').includes('R') && caps('drive').includes('R'));
  assert.equal(now('veh:skyview'), 'transit');
  assert.equal(now('rocket:vespula', { rockets: { state: () => ({ phase: 'fly' }) } }), 'flight');
  assert.equal(now('rocket:vespula', { rockets: { state: () => ({ phase: 'fly', agl: 900 }) } }), 'high');
  assert.equal(now('something new'), '');
});

test('every minigame is known by its name', () => {
  const dir = new URL('../src/modules/', import.meta.url), all = Object.assign({}, ...Object.values(GAMES));
  const src = readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');
  const names = [...src.matchAll(/G\.claim\('([^']+)'/g)].map((m) => m[1]).filter((n) => n !== 'Steal the T');   // as Buzz, with his keys
  assert.ok(names.length >= 9);
  for (const n of names) assert.ok(CONTROLS[all[n]], n);
  for (const n of Object.keys(all)) assert.ok(src.includes(`'${n}'`), n);
});

test('the line at the bottom shows the parachute keys', () => {
  assert.equal(now('plane:n885gt', { planes: { state: () => ({ chute: true, caps: false }) } }), 'chute');
  assert.equal(now('plane:n922gt', { planes: { state: () => ({ chute: false, caps: true }) } }), 'caps');
  assert.equal(now('plane:n922gt', { planes: { state: () => ({ chute: false, caps: false }) } }), 'plane');
  assert.equal(now('rocket:vespula', { rockets: { state: () => ({ phase: 'chute', agl: 300 }) } }), 'chute');
  assert.deepEqual(caps('chute').slice(0, 4), ['AD', 'W', 'S', 'C']);
  assert.deepEqual(caps('caps').slice(0, 2), ['WASD', 'C']);
});
