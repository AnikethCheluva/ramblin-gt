import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLobbies, createSession, KEEP, pick, SLOW } from '../src/modules/lobby.js';

const L = (key, n, max = 40) => ({ key, name: key.toUpperCase(), id: 'r-' + key, n, max });
function setup(random = () => 0.5) {
  let t = 0;
  const S = createSession(() => t, random);
  return { S, wait: (ms) => { t += ms; }, get t() { return t; } };
}

test('players meet: the fullest lobby with room, unless one is asked for and has room', () => {
  const list = [L('a', 12), L('b', 40), L('c', 31)];
  assert.equal(pick(list).key, 'c');
  assert.equal(pick(list, 'a').key, 'a');
  assert.equal(pick(list, 'b').key, 'c', 'full');
  assert.equal(pick(list, 'zz').key, 'c', 'closed since');
  assert.equal(pick(list, '', 'r-c').key, 'a', 'not the one that just refused');
  assert.equal(pick([L('b', 40)]), null);
});

test('a lost connection: 30 s, then back in by itself, at a random moment', () => {
  const at = [0, 0.999].map((r) => {
    const { S, wait } = setup(() => r);
    S.start(false); S.joined(); S.dropped();
    assert.equal(S.state, 'lost');
    wait(KEEP - 1); assert.equal(S.over, false);
    wait(2); assert.equal(S.over, true);
    S.fail('gone');
    assert.equal(S.heard({ open: true, lobbies: [L('a', 1)] }), true, 'no question: they had a place');
    return S.askAt - KEEP;
  });
  assert.ok(at[0] < 4000 && at[1] > 28000);
});

test('a short drop changes nothing', () => {
  const { S } = setup();
  S.start(false); S.joined(); S.dropped(); S.back();
  assert.equal(S.state, 'online');
});

test('full: single player, asks seldom and ever less, then offers and does not join', () => {
  const p = setup(), { S } = p, gaps = [];
  S.start(false); S.fail('full');
  for (let i = 0; i < 5; i++) {
    gaps.push(S.askAt - p.t);
    assert.equal(S.due, false);
    p.wait(S.askAt - p.t);
    assert.equal(S.due, true);
    assert.equal(S.heard({ open: i % 2 === 0, lobbies: [L('a', i % 2 ? 3 : 40)] }), false);
    assert.equal(S.offer, null);
  }
  assert.deepEqual(gaps, [90e3, 180e3, 360e3, 450e3, 450e3]);
  assert.equal(S.heard({ open: true, lobbies: [L('a', 39)] }), false);
  assert.equal(S.offer.key, 'a');
  assert.equal(S.due, false, 'one offer at a time');
  S.decline();
  assert.deepEqual([S.state, S.why, S.offer], ['alone', 'full', null]);
});

test('a slow server: in the game after 6 s, and its late answer is an offer', () => {
  const { S, wait } = setup();
  S.start(false); wait(SLOW + 1);
  assert.equal(S.slow, true);
  S.fail('away');
  S.heard({ open: true, lobbies: [L('a', 0)] });
  assert.equal(S.offer.key, 'a');
});

test('single player by choice never asks', () => {
  const { S, wait } = setup();
  S.start(true); wait(1e9);
  assert.equal(S.due || S.slow || S.over, false);
  S.heard({ open: true, lobbies: [L('a', 1)] });
  assert.deepEqual([S.state, S.offer], ['solo', null]);
});

test('the list from the network is checked', () => {
  const good = L('a', 1);
  assert.deepEqual(checkLobbies({ open: true, lobbies: [good, null, { key: 1 }, { ...good, n: 'x' }] }), { open: true, lobbies: [good] });
  assert.throws(() => checkLobbies({ roomId: 'x' }));
});
