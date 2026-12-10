import test from 'node:test';
import assert from 'node:assert/strict';
import { Parties, PARTY } from '../server/party.js';

function setup() {
  const sent = [], asleep = new Set();
  const P = new Parties({ send: (to, type, m) => sent.push([to, type, m]), everyone: (type, m) => sent.push(['*', type, m]), active: (id) => !asleep.has(id), browserOf: (id) => 'b-' + id });
  const of = (type, to) => sent.filter((s) => s[1] === type && (!to || s[0] === to));
  return { P, sent, asleep, of, party: () => P.view()[0] };
}

test('a party is created, joined, started and finished', () => {
  const { P, of, party } = setup();
  P.op('a', { op: 'create', game: 'pi' }, 0);
  P.op('b', { op: 'join', id: 1, team: 1 }, 0);
  P.op('b', { op: 'start' }, 0);
  assert.equal(party().state, 'lobby', 'only the host starts');
  P.op('a', { op: 'start' }, 0);
  assert.equal(party().state, 'play');
  assert.deepEqual(of('party:go').map((s) => s[0]), ['a', 'b']);
  assert.ok(of('party:go')[0][2].seed > 0);
  P.op('c', { op: 'join', id: 1 }, 0);
  assert.equal(party().members[2].wait, true, 'a race in progress: the newcomer waits');
  assert.equal(of('party:go', 'c').length, 0);
  P.op('a', { op: 'finish', round: 1, value: 900 }, 10);
  P.op('a', { op: 'finish', round: 1, value: 9999 }, 10);
  P.op('b', { op: 'finish', round: 0, value: 5 }, 10);
  assert.equal(party().state, 'play');
  P.op('b', { op: 'finish', round: 1, value: 'x' }, 10);
  assert.equal(party().state, 'lobby');
  assert.deepEqual(party().members.map((m) => m.value), [900, null, null]);
  P.op('a', { op: 'start' }, 20);
  assert.equal(party().members[2].wait, false);
  assert.equal(party().members[0].value, null);
});

test('a live party takes players mid-round and gives them the last state', () => {
  const { P, of, party } = setup();
  P.op('a', { op: 'create', game: 'dining', live: true }, 0);
  P.op('a', { op: 'start' }, 0);
  P.relay('a', ['all', 'state', [1, 2, 3]], 0);
  P.op('b', { op: 'join', id: 1, team: 1 }, 0);
  assert.equal(of('party:go', 'b').length, 1);
  assert.deepEqual(of('pm', 'b')[0][2], ['a', 'state', [1, 2, 3]]);
  P.relay('b', ['all', 'state', [9]], 0);
  assert.equal(of('pm', 'a').length, 0, 'only the host sends the state');
  P.relay('b', ['host', 'zone', [2]], 0);
  assert.deepEqual(of('pm', 'a')[0][2], ['b', 'zone', [2]]);
  assert.equal(party().members[1].team, 1);
});

test('the host role moves on when the host leaves, drops or falls silent', () => {
  const { P, asleep, party } = setup();
  for (const id of ['a', 'b', 'c', 'd']) P.op(id, id === 'a' ? { op: 'create', game: 'dining', live: true } : { op: 'join', id: 1 }, 0);
  P.op('a', { op: 'start' }, 0);
  asleep.add('b');
  P.relay('a', ['all', 'state', [1]], 3000);
  P.tick(5000);
  assert.equal(party().host, 'a');
  P.tick(3001 + PARTY.quiet);
  assert.equal(party().host, 'c', 'the silent host is skipped, so is a hidden tab');
  P.connection('c', false, 8000);
  assert.equal(party().host, 'd');
  P.leave('d');
  assert.equal(party().host, 'a');
  P.leave('a'); P.leave('b'); P.leave('c');
  assert.equal(P.view().length, 0, 'an empty party is gone');
});

test('a race closes without the players who never finish', () => {
  const { P, party } = setup();
  P.op('a', { op: 'create', game: 'pi', race: true }, 0);
  for (const id of ['b', 'c']) P.op(id, { op: 'join', id: 1 }, 0);
  P.op('a', { op: 'start' }, 0);
  P.op('c', { op: 'finish', round: 1, value: null }, 10);
  P.tick(900 + PARTY.grace);
  assert.equal(party().ending, false, 'someone who quits early does not cut the round short');
  P.leave('c', 950);
  P.op('a', { op: 'finish', round: 1, value: 1 }, 1000);
  P.tick(1000 + PARTY.grace);
  assert.equal(party().state, 'play');
  P.tick(1001 + PARTY.grace);
  assert.equal(party().ending, true, 'scores are handed in now');
  P.tick(1001 + PARTY.grace + PARTY.ending);
  assert.equal(party().state, 'lobby');
  P.op('a', { op: 'start' }, 200000);
  P.op('a', { op: 'finish', round: 2, value: 1 }, 200000);
  P.leave('b');
  assert.equal(party().state, 'lobby', 'the last one still playing left');
  P.op('b', { op: 'join', id: 1 }, 200000);
  P.op('a', { op: 'game', game: 'hoops' }, 200000);
  P.op('a', { op: 'start' }, 200000);
  P.op('a', { op: 'finish', round: 3, value: 5 }, 200000);
  P.tick(200001 + PARTY.grace * 2);
  assert.equal(party().ending, false, 'a game played for points waits for everyone');
});

test('bad messages, floods and kicked players get nowhere', () => {
  const { P, of, party } = setup();
  P.op('a', { op: 'create', game: 'no spaces' }, 0);
  P.op('a', null, 0); P.op('a', { op: 'start' }, 0); P.relay('a', ['all', 'x', []], 0);
  assert.equal(P.view().length, 0);
  P.op('a', { op: 'create', game: 'dining', opts: 1e9, live: 1 }, 0);
  assert.deepEqual([party().opts, party().live], [0, false]);
  P.op('b', { op: 'join', id: 1 }, 0);
  P.op('b', { op: 'kick', id: 'a' }, 0);
  assert.equal(party().members.length, 2);
  P.op('a', { op: 'start' }, 1000);
  for (const numbers of [['1'], [NaN], [Infinity], 'abc', new Array(PARTY.numbers + 1).fill(0), [{}]]) P.relay('a', ['all', 'x', numbers], 1000);
  P.relay('a', ['all', 'X!', [1]], 1000); P.relay('a', ['stranger', 'x', [1]], 1000);
  assert.equal(of('pm').length, 0);
  for (let i = 0; i < 1000; i++) P.relay('a', ['all', 'x', [i]], 2000);
  assert.ok(of('pm').length <= PARTY.burst);
  P.op('a', { op: 'kick', id: 'b' }, 60000);
  P.op('b', { op: 'join', id: 1 }, 60000);
  assert.equal(party().members.length, 1);
  assert.deepEqual(of('party:out', 'b').map((s) => s[2].why), ['kicked', 'kicked']);
  P.op('a', { op: 'invite' }, 60000); P.op('a', { op: 'invite' }, 61000);
  assert.equal(of('party:invite').length, 1);
});
