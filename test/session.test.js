import test from 'node:test';
import assert from 'node:assert/strict';
import { checkWorld, createSession, KEEP, SLOW } from '../src/modules/session.js';

function setup(random = () => 0.5) {
  let t = 0;
  const S = createSession(() => t, random);
  return { S, wait: (ms) => { t += ms; }, get t() { return t; } };
}

test('who gets the notice: only those who play alone because multiplayer was full', () => {
  const cases = {
    'chose single player while there was room': [(S) => S.start(true, false), false],
    'chose it while multiplayer was full': [(S) => S.start(true, true), true],
    'asked for multiplayer and it was full': [(S) => { S.start(false); S.fail('full'); }, true],
    'asked for it and the server slept': [(S) => { S.start(false); S.fail('away'); }, true],
    'was in and chose single player': [(S) => { S.start(false); S.joined(); S.start(true, false); }, false],
  };
  for (const [name, [play, wanted]] of Object.entries(cases)) {
    const { S, wait } = setup();
    play(S);
    assert.equal(S.notice, false, name + ': not before there is room');
    wait(1e7);
    assert.equal(S.due, wanted, name + ': asks');
    assert.equal(S.heard(true), false, name + ': nobody is pulled in');
    assert.equal(S.notice, wanted, name);
    wait(1e7);
    assert.equal(S.notice, wanted, name + ': it stays');
  }
});

test('the notice goes when it fills up again, comes back, and stays away once dismissed', () => {
  const { S, wait } = setup();
  S.start(true, true);
  S.heard(true); assert.equal(S.notice, true);
  S.heard(false); assert.equal(S.notice, false);
  S.heard(true); assert.equal(S.notice, true);
  S.dismiss(); assert.equal(S.notice, false);
  S.heard(false); S.heard(true);
  wait(1e9);
  assert.deepEqual([S.notice, S.due], [false, false]);
  S.start(false); S.fail('full'); S.heard(true);
  assert.equal(S.notice, false, 'not in this visit');
  S.start(true, true); S.heard(true);
  assert.equal(S.notice, false);
});

test('it is gone once they are in, or on the way', () => {
  const { S } = setup();
  S.start(true, true); S.heard(true); S.start(false);
  assert.equal(S.notice, false);
  S.joined();
  assert.equal(S.notice, false);
});

test('full: asks after one to two minutes, then ever less; while there is room once a minute or two', () => {
  const p = setup(), { S } = p, gaps = [];
  S.start(false); S.fail('full');
  for (const open of [false, false, false, false, true, true, false]) {
    gaps.push(S.askAt - p.t);
    assert.equal(S.due, false);
    p.wait(S.askAt - p.t);
    assert.equal(S.due, true);
    S.heard(open);
  }
  assert.deepEqual(gaps, [90e3, 180e3, 360e3, 450e3, 450e3, 90e3, 90e3]);
});

test('a lost connection: 30 s, then back in by itself at a random moment, but not for ever', () => {
  const at = [0, 0.999].map((r) => {
    const { S, wait } = setup(() => r);
    S.start(false); S.joined(); S.dropped();
    assert.equal(S.state, 'lost');
    wait(KEEP - 1); assert.equal(S.over, false);
    wait(2); assert.equal(S.over, true);
    S.fail('gone');
    const first = S.askAt - KEEP;
    assert.equal(S.heard(true), true, 'no question: they had a place');
    for (let i = 0; i < 3; i++) assert.equal(S.heard(false), false);
    assert.equal(S.why, 'gone');
    S.heard(false);
    assert.deepEqual([S.heard(true), S.notice], [false, true], 'after some minutes they are asked');
    return first;
  });
  assert.ok(at[0] < 4000 && at[1] > 28000);
});

test('a short drop changes nothing, and a slow server is noticed', () => {
  const { S, wait } = setup();
  S.start(false); wait(SLOW + 1);
  assert.equal(S.slow, true);
  S.joined(); S.dropped(); S.back();
  assert.equal(S.state, 'online');
});

test('the answer from the network is checked', () => {
  const world = { key: 'campus', name: 'Campus', id: 'abc', n: 3, max: 100 };
  assert.deepEqual(checkWorld({ open: true, lobbies: [world] }), { open: true, id: 'abc', n: 3 });
  assert.equal(checkWorld({ open: false, lobbies: [world] }).open, false);
  assert.equal(checkWorld({ open: true, lobbies: [{ ...world, n: 100 }] }).open, false);
  for (const lobbies of [[], [null], [{ id: 1 }]]) assert.equal(checkWorld({ open: true, lobbies }).open, false);
  assert.throws(() => checkWorld({ roomId: 'x' }));
});
