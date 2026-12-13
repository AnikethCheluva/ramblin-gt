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
  const invite = (id, t) => { P.op(id, { op: 'invite' }, t); return of('party:invite').length; };
  invite('a', 60000);
  assert.equal(invite('a', 61000), 1);
  assert.match(of('notice', 'a')[0][2].text, /19 s/);
  P.op('a', { op: 'leave' }, 62000); P.op('a', { op: 'create', game: 'pi' }, 62000);
  assert.equal(invite('a', 62000), 1, 'a new party does not lift the limit');
  P.op('c', { op: 'join', id: 2 }, 62000);
  assert.equal(invite('c', 63000), 2, 'it belongs to the one who invited');
  assert.equal(invite('a', 83000), 3);
});

test('results out of range count as none', () => {
  const { P, party } = setup();
  for (const id of ['a', 'b', 'c', 'd', 'e']) P.op(id, id === 'a' ? { op: 'create', game: 'cake', race: true } : { op: 'join', id: 1 }, 0);
  P.op('a', { op: 'start' }, 0);
  for (const [id, value] of [['a', -1], ['b', 1e20], ['c', '5'], ['d', 0], ['e', 1e6]]) P.op(id, { op: 'finish', round: 1, value }, 10);
  assert.deepEqual(party().members.map((m) => m.value), [null, null, null, 0, 1e6]);
});

test('a member without a connection at the start does not hold the round up', () => {
  for (const live of [false, true]) {
    const { P, of, party } = setup();
    P.op('a', { op: 'create', game: 'pi', live }, 0);
    P.op('b', { op: 'join', id: 1 }, 0); P.op('c', { op: 'join', id: 1 }, 0);
    P.connection('c', false, 0);
    P.op('a', { op: 'start' }, 0);
    P.relay('a', ['all', 'state', [1]], 10);
    P.connection('c', true, 20);
    assert.equal(of('party:go', 'c').length, live ? 1 : 0);
    assert.equal(of('pm', 'c').length, live ? 1 : 0, 'a live round lets them in');
    if (live) P.op('c', { op: 'finish', round: 1, value: 1 }, 30);
    for (const id of ['a', 'b']) P.op(id, { op: 'finish', round: 1, value: 1 }, 30);
    assert.equal(party().state, 'lobby');
    P.op('a', { op: 'start' }, 40);
    assert.equal(of('party:go', 'c').length, live ? 2 : 1);
  }
});

test('quitting a live round: the host role moves at once, and the way back is open', () => {
  const { P, of, party } = setup();
  P.op('a', { op: 'create', game: 'dining', live: true }, 0);
  P.op('b', { op: 'join', id: 1, team: 1 }, 0);
  P.op('a', { op: 'start' }, 0);
  P.op('a', { op: 'join', id: 1 }, 5);
  assert.equal(of('party:go', 'a').length, 1, 'still playing: nothing happens');
  P.op('a', { op: 'finish', round: 1, value: null }, 10);
  assert.equal(party().host, 'b');
  P.relay('b', ['all', 'state', [7]], 20);
  P.op('a', { op: 'join', id: 1, team: 1 }, 30);
  assert.deepEqual([party().members[0].done, party().members[0].team, party().host], [false, 1, 'b']);
  assert.equal(of('party:go', 'a').at(-1)[2].late, true);
  assert.deepEqual(of('pm', 'a').at(-1)[2], ['b', 'state', [7]]);
  P.op('b', { op: 'finish', round: 1, value: 3 }, 40);
  assert.equal(party().host, 'b', 'a round that ends with a result keeps its host');
});

test('a live round survives the lost connection of its only player', () => {
  const { P, party } = setup();
  P.op('a', { op: 'create', game: 'dining', live: true }, 0);
  P.op('a', { op: 'start' }, 0);
  P.connection('a', false, 10); P.tick(5000);
  P.connection('a', true, 6000);
  assert.deepEqual([party().state, party().host, party().members[0].done], ['play', 'a', false]);
  P.op('a', { op: 'finish', round: 1, value: null }, 7000);
  assert.equal(party().state, 'lobby');
});

test('what many get costs its sender more, and one player cannot send much to all', () => {
  const { P, sent, of } = setup(), ids = Array.from({ length: 15 }, (_, i) => 'p' + i);
  P.op('p0', { op: 'create', game: 'dining', live: true }, 0);
  for (const id of ids.slice(1)) P.op(id, { op: 'join', id: 1 }, 0);
  P.op('p0', { op: 'start' }, 0);
  sent.length = 0;
  P.relay('p1', ['all', 'throw', new Array(PARTY.few + 1).fill(0.5)], 0);
  assert.equal(of('pm').length, 0);
  const spend = (from, type, n, perSecond, from0 = 1000) => { sent.length = 0; for (let t = 0; t < 10000; t += 1000 / perSecond) P.relay(from, ['all', type, new Array(n).fill(0.5)], from0 + t); return of('pm').length / 14; };
  assert.equal(spend('p1', 'throw', 7, 4), 40, 'what the games send goes through');
  assert.ok(spend('p2', 'throw', 12, 100) < 80);
  sent.length = 0;
  for (let t = 0; t < 10000; t += 200) P.relay('p0', ['all', 'state', new Array(192).fill(0.5)], 1000 + t);
  assert.equal(of('pm').length / 14, 50, 'the world, 5 times a second');
  assert.ok(spend('p0', 'state', 240, 100, 20000) < 135);
  sent.length = 0;
  for (let t = 0; t < 10000; t += 100) P.relay('p0', ['all', 'state', new Array(120).fill(0.5)], 40000 + t);
  assert.equal(of('pm').length / 14, 100, 'the football game, 10 times a second');
});

test('a change goes at once only to the party it is about, and one player cannot cause many', () => {
  const { P, sent, of } = setup();
  for (const id of ['a', 'b']) P.op(id, { op: 'create', game: 'pi' }, 0);
  P.op('c', { op: 'join', id: 1 }, 0);
  P.publish(); sent.length = 0;
  P.op('c', { op: 'team', team: 1 }, 0);
  P.publish();
  assert.deepEqual(of('parties').map((s) => s[0]).sort(), ['a', 'c']);
  for (let t = 0; t < 10000; t += 100) P.op('c', { op: 'team', team: t % 200 ? 1 : 0 }, t);
  sent.length = 0;
  for (let t = 10000; t < 20000; t += 100) { P.op('c', { op: 'team', team: (t / 100) % 2 }, t); P.publish(); }
  assert.ok(of('parties', 'a').length <= 16);
});

test('changes go to those in a party at once, to all others together', () => {
  const { P, sent, of } = setup();
  P.op('a', { op: 'create', game: 'pi' }, 0); P.op('b', { op: 'join', id: 1 }, 0);
  P.publish(); P.publish();
  assert.deepEqual(of('parties').map((s) => s[0]), ['a', 'b']);
  P.op('b', { op: 'leave' }, 0);
  P.publish();
  assert.equal(of('parties', 'b').length, 2, 'who leaves is told');
  P.publish(true); P.publish(true);
  assert.equal(of('parties', '*').length, 1);
  sent.length = 0;
  P.op('a', { op: 'invite' }, 0);
  assert.equal(of('party:invite').length, 1);
});

function invites() {
  const t = setup(), away = new Set(['gone']);
  t.P.here = (id) => !away.has(id);
  for (const id of ['a', 'b', 'c', 'd']) t.P.op(id, id === 'a' ? { op: 'create', game: 'pi' } : { op: 'join', id: 1 }, 0);
  t.P.op('e', { op: 'create', game: 'hoops' }, 0);
  t.P.publish(true); t.sent.length = 0;
  return t;
}

test('an invitation to one player reaches only that player', () => {
  const { P, sent, of } = invites();
  P.op('b', { op: 'invite', to: 'x' }, 1000);
  assert.deepEqual(sent.map((s) => [s[0], s[1]]), [['x', 'party:invite'], ['b', 'party:invite']], 'nothing to everyone, and the list everyone has is right');
  assert.deepEqual(of('party:invite', 'x')[0][2], { id: 1, from: 'b' }, 'the shape old pages know');
  assert.deepEqual(of('party:invite', 'b')[0][2], { id: 1, from: 'b', to: 'x' });
  P.op('c', { op: 'team', team: 1 }, 1000); P.op('b', { op: 'invite', to: 'y' }, 1000);
  assert.deepEqual(sent.slice(2).map((s) => [s[0], s[1]]), [['y', 'parties'], ['y', 'party:invite'], ['b', 'party:invite']], 'a changed list first');
  assert.equal(of('parties', 'y')[0][2][0].id, 1, 'the card knows the party');
  P.op('b', { op: 'invite', to: 'z'.repeat(33) }, 1000);
  assert.equal(sent.length, 5, 'a long id gets no answer');
  P.op('b', { op: 'invite', to: 'b' }, 1000); P.op('b', { op: 'invite', to: 7 }, 1000); P.op('z', { op: 'invite', to: 'x' }, 1000);
  assert.equal(of('party:invite').length, 4, 'not oneself, no bad ids, only from a party');
});

test('who cannot be invited, and why', () => {
  const { P, of } = invites();
  P.op('x', { op: 'mute', id: 'b', on: true }, 0);
  const why = (to) => { P.op('b', { op: 'invite', to }, 1000); return of('party:no', 'b').at(-1)?.[2]; };
  assert.deepEqual(why('gone'), { to: 'gone', why: 'off' }, 'not online, or playing alone');
  assert.equal(why('e').why, 'party', 'in another party');
  assert.equal(why('c').why, 'party', 'in this one');
  assert.equal(why('x').why, 'party', 'muted the sender: no answer of its own');
  assert.deepEqual(of('party:invite', 'b').at(-1)[2], { id: 1, from: 'b', to: 'x' }, 'it looks sent');
  assert.equal(of('party:invite', 'x').length, 0);
  assert.equal(why('x').why, 'wait', 'and counts');
  P.op('x', { op: 'mute', id: 'b', on: false }, 0);
  P.op('b', { op: 'invite', to: 'x' }, 21000);
  assert.equal(of('party:invite', 'x').length, 1, 'unmuted');
  assert.equal(of('party:invite').length, 3, 'none of the refused went out');
  P.forget('x');
  assert.equal(P.mutes.has('x'), false);
});

test('one invitation to a player in 20 s, six a minute from a browser', () => {
  const { P, of } = invites();
  const to = (from, id, t) => { P.op(from, { op: 'invite', to: id }, t); return of('party:invite', id).length; };
  assert.equal(to('b', 'x', 0), 1);
  assert.equal(to('b', 'x', 8000), 1);
  assert.deepEqual(of('party:no', 'b').at(-1)[2], { to: 'x', why: 'wait', s: 12 });
  assert.equal(to('c', 'x', 8000), 2, 'another player may');
  assert.equal(to('b', 'x', 19000), 2);
  for (const id of ['y0', 'y1', 'y2', 'y3', 'y4']) to('b', id, 21000);
  assert.equal(to('b', 'y5', 22000), 0, 'the seventh in a minute waits');
  assert.equal(of('party:no', 'b').at(-1)[2].s, 38);
  assert.equal(to('b', 'y5', 60000), 1);
  P.op('b', { op: 'leave' }, 60000); P.op('b', { op: 'create', game: 'pi' }, 60000);
  assert.equal(to('b', 'y6', 60000), 0, 'a new party does not lift it');
  P.op('b', { op: 'invite' }, 60000);
  assert.equal(of('party:invite', '*').length, 1, 'inviting all has its own limit');
  for (let t = 0; t < 2e5; t += 1000) P.op('b', { op: 'invite', to: 'q' + t }, 60000 + t);
  assert.ok(P.asked.size < 12, 'old times are dropped');
});

test('inviting all is as before, and messages of old pages still work', () => {
  const { P, of } = invites();
  P.op('b', { op: 'invite' }, 0);
  assert.deepEqual(of('party:invite', '*')[0][2], { id: 1, from: 'b' });
  assert.equal(of('parties', '*').length, 1, 'all know the party first');
  P.op('b', { op: 'invite', to: undefined }, 30000);
  assert.equal(of('party:invite', '*').length, 2);
  P.op('a', { op: 'invite', to: 'x' }, 30000);
  assert.equal(of('party:invite', '*').length, 2, 'one player is not all');
  P.op('x', { op: 'mute' }, 0); P.op('x', { op: 'mute', id: 5 }, 0);
  assert.equal(P.mutes.size, 0);
  for (let i = 0; i < 300; i++) P.op('x', { op: 'mute', id: 'm' + i }, i * 1000);
  assert.equal(P.mutes.get('x').size, 200);
  P.here = (id) => id.length < 9;
  P.op('y', { op: 'mute', id: ['a', 5, 'y', 'm'.repeat(4000), 'b'] }, 0);
  assert.deepEqual([...P.mutes.get('y')], ['a', 'b'], 'a list of them on a new connection; only players online');
  P.op('y', { op: 'mute', id: ['a', 'b'], on: false }, 0);
  assert.equal(P.mutes.has('y'), false);
});
