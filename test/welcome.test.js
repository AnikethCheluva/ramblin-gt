import test from 'node:test';
import assert from 'node:assert/strict';
import { isNew, seesNews, NEWS } from '../src/modules/welcome.js';

test('who sees the welcome pages', () => {
  const sees = (saved, address = '') => isNew((k, d) => saved[k] ?? d, new URLSearchParams(address));
  assert.equal(sees({}), true, 'a first visit');
  assert.equal(sees({ look: {}, hour: 9, games: { v: 2 } }), true, 'what the menus and the modules save by themselves is not playing');
  assert.equal(sees({}, 'lobby=main'), true, 'an invite link is a first visit too');
  assert.equal(sees({ pos: { x: 1 } }), false, 'has played before');
  assert.equal(sees({ log: { seen: [] } }), false);
  assert.equal(sees({ welcome: true }), false, 'finished or skipped');
  assert.equal(sees({ welcome: false, pos: { x: 1 } }), true, 'reloaded in the middle of them');
  for (const q of ['play', 'inside=culc', 'snap', 'cam=1,2,3,4,5,6', 'spawn=0,0']) assert.equal(sees({}, q), false, q);
});

test('who sees the update card', () => {
  const sees = (saved, address = '') => seesNews((k, d) => saved[k] ?? d, new URLSearchParams(address));
  assert.equal(sees({}), true, 'a new player: after the welcome pages');
  assert.equal(sees({ welcome: true, pos: { x: 1 }, log: { seen: [] } }), true, 'a returning player');
  assert.equal(sees({ pos: { x: 1 }, news: NEWS }), false, 'already seen');
  assert.equal(sees({ pos: { x: 1 }, news: '2026-11-old' }), true, 'a new version');
  for (const q of ['play', 'inside=culc', 'snap', 'cam=1,2,3,4,5,6', 'spawn=0,0']) assert.equal(sees({ pos: { x: 1 } }, q), false, q);
  assert.equal(sees({}, 'lobby=main'), true, 'an invite link');
});
