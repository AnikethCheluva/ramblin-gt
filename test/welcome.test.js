import test from 'node:test';
import assert from 'node:assert/strict';
import { isNew, seesNews, onlyFirst, NEWS } from '../src/modules/welcome.js';
import { pages } from '../src/modules/news.js';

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
  assert.equal(sees({ pos: { x: 1 }, news: NEWS }), true, 'already seen: at every login for now');
  assert.equal(sees({ pos: { x: 1 }, news: '2026-11-old' }), true, 'a new version');
  for (const q of ['play', 'inside=culc', 'snap', 'cam=1,2,3,4,5,6', 'spawn=0,0']) assert.equal(sees({ pos: { x: 1 } }, q), false, q);
  assert.equal(sees({}, 'lobby=main'), true, 'an invite link');
});

test('the Airport page: first for everyone, alone for who has seen this card, the hangar but no word of aircraft, nothing to unlock', () => {
  const all = pages('press Q'), one = pages('press Q', true), text = (p) => p.join(' ');
  assert.equal(all[0][0], 'The Airport');
  assert.deepEqual(one, [all[0]], 'seen the card: the Airport page alone');
  assert.equal(onlyFirst((k, d) => ({ news: NEWS })[k] ?? d), true);
  assert.equal(onlyFirst((k, d) => ({ news: '2026-11-old' })[k] ?? d), false);
  assert.equal(onlyFirst((k, d) => d), false, 'a new player');
  assert.match(text(all[0]), /hangar/);
  for (const p of all) assert.doesNotMatch(text(p), /unlock/i, p[0]);
  assert.match(text(all[0]), /Waypoint to Five Points Station/);
  assert.doesNotMatch(text(all[0]).replace('watch the planes land', ''), /plane|fly|flying|flight club|equip|aircraft/i);
});
