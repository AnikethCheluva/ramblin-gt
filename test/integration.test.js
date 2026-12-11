import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { Client } from '@colyseus/sdk';
import { requireFreePorts } from './ports.js';
import { PROTOCOL_VERSION, DAY } from '../server/room.js';
import { createDecoder, LATE } from '../server/wire.js';

const port = 28671;
const address = 'http://127.0.0.1:' + port;
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForMessage(room, type, trigger) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timed out waiting for ' + type)), 8000);
    room.onMessage(type, (message) => { clearTimeout(timer); resolve(message); });
    trigger();
  });
}

const until = async (what, ok) => { for (let i = 0; !ok(); i++) { assert.ok(i < 100, what); await delay(50); } };   // a busy computer takes its time

test('one shared campus synchronizes poses and chat', async (t) => {
  await requireFreePorts(port);
  const server = spawn(process.execPath, ['server/index.js'], {
    env: { ...process.env, PORT: String(port), LOBBY_SIZE: '10', LOBBY_COUNT: '2', JOINS_BURST: '1000' },
    stdio: 'ignore',
  });
  t.after(() => new Promise((resolve) => { server.once('exit', resolve); server.kill(); }));   // the next run needs its port
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(address + '/healthz');
      if (response.ok) break;
    } catch {}
    if (attempt === 200) throw new Error('Server failed to start');
    await delay(100);
  }


  const client = new Client(address);
  const session = await (await fetch(address + '/session')).json();
  assert.ok(session.roomId);
  const first = await client.joinById(session.roomId, { version: PROTOCOL_VERSION });
  first.onMessage('snapshot', () => {});
  first.onMessage('poses', () => {});
  first.onMessage('joined', () => {});
  first.onMessage('left', () => {});
  const second = await client.joinById(session.roomId, { version: PROTOCOL_VERSION });
  second.onMessage('snapshot', () => {});
  second.onMessage('joined', () => {});
  second.onMessage('left', () => {});
  const guests = [first, second];
  t.after(async () => {
    await Promise.allSettled(guests.map((room) => room.leave()));
  });

  first.reconnection.minUptime = 0;
  const reconnected = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Reconnection timed out')), 5000);
    first.onReconnect(() => { clearTimeout(timer); resolve(); });
  });
  const originalSession = first.sessionId;
  first.connection.close(4010);
  await reconnected;
  assert.equal(first.sessionId, originalSession);

  const pose = { seq: 1, x: 5, y: 2, z: -3, yaw: 1, mode: 'walk', teleport: false };
  const received = await waitForMessage(second, 'poses', () => first.send('pose', pose));
  assert.deepEqual(received.map((entry) => entry.slice(0, 8)), [[first.sessionId, pose.seq, pose.x, pose.y, pose.z, pose.yaw, pose.mode, pose.teleport]]);

  const look = { skin: '#E6B591', hairStyle: 'short', hairColor: '#3B2519', top: 'GT tee',
    topColor: '#003057', bottom: 'shorts', bottomColor: '#C3B091', shoes: 'white sneakers', hat: 'none' };
  const lookMessage = await waitForMessage(second, 'look', () => first.send('look', look));
  assert.deepEqual(lookMessage, { id: first.sessionId, look });
  first.onMessage('look', () => {});
  second.send('look', look);
  await delay(20);
  const initialPose = { ...pose, x: 9 };
  const firstPose = await waitForMessage(first, 'poses', () => second.send('pose', initialPose));
  assert.equal(firstPose.find((entry) => entry[0] === second.sessionId)[2], 9);
  await delay(120);
  first.send('look', { ...look, hat: 'x'.repeat(31) });
  await delay(80);
  const snapshot = await waitForMessage(second, 'snapshot', () => second.send('snapshot'));
  assert.deepEqual(snapshot, [{ id: first.sessionId, ...pose, look }]);
  second.send('snapshot'); second.send('snapshot');
  const time = await waitForMessage(second, 'time', () => setTimeout(() => second.send('snapshot'), 1010));
  assert.equal(time.rate, DAY.rate);
  assert.ok(time.hour >= DAY.start && time.hour < DAY.start + 0.1, 'a fresh server starts at the default hour');
  const vehiclePose = { ...pose, seq: 2, mode: 'veh:solar' };
  const vehicle = await waitForMessage(second, 'poses', () => first.send('pose', vehiclePose));
  assert.equal(vehicle[0][6], 'veh:solar');
  // The sender's clock goes out with the pose; of two that arrive together the newest counts, the other's teleport too.
  const both = await waitForMessage(second, 'poses', () => {
    first.send('pose', { ...vehiclePose, seq: 3, teleport: true });
    first.send('pose', { ...vehiclePose, seq: 4, x: 8, t: 1234 });
  });
  assert.deepEqual(both, [[first.sessionId, 4, 8, pose.y, pose.z, pose.yaw, 'veh:solar', true, undefined, 1234]]);
  first.onMessage('chat', () => {});
  const chat = await waitForMessage(second, 'chat', () => first.send('chat', ' Hello campus '));
  assert.deepEqual(chat, { id: first.sessionId, text: 'Hello campus' });
  await delay(1010);
  const longChat = await waitForMessage(second, 'chat', () => first.send('chat', 'x'.repeat(300)));
  assert.equal(longChat.text.length, 240);

  // Safety: stars for everyone, refusals for the sender only, spam limits, names, reports.
  await delay(1010);
  const starred = await waitForMessage(second, 'chat', () => first.send('chat', 'well shit, see discord.gg/abc'));
  assert.equal(starred.text, 'well ****, see [link]');
  const heard = [];
  second.onMessage('chat', (message) => heard.push(message.text));
  const notice = (trigger) => waitForMessage(first, 'notice', trigger);
  await delay(1010);
  assert.match((await notice(() => first.send('chat', 'well shit, see discord.gg/abc'))).text, /just said/);
  assert.match((await notice(() => first.send('name', 'Admin'))).text, /name/);
  for (const reply of [/friendly/, /friendly/, /muted for 5/, /muted for 5/]) {
    await delay(1010);
    assert.match((await notice(() => first.send('chat', 'kys'))).text, reply);
  }
  assert.deepEqual(heard, []);
  // A refresh does not lift a mute; three different browsers can mute, one browser in three tabs cannot.
  const join = async (browser) => {
    const guest = await client.joinById(session.roomId, { version: PROTOCOL_VERSION, browser });
    for (const type of ['snapshot', 'poses', 'joined', 'left', 'chat', 'notice', 'online', 'time', 'look', 'name']) guest.onMessage(type, () => {});
    return guest;
  };
  let loud = await join('loud-browser');
  loud.send('chat', 'buy my stuff');
  await delay(50);
  const tabs = await Promise.all(['tab-browser', 'tab-browser', 'tab-browser', 'other-browser', 'third-browser'].map(join));
  for (const tab of tabs.slice(0, 4)) tab.send('report', { id: loud.sessionId });
  loud.send('report', { id: loud.sessionId });
  await delay(1010);
  const free = await waitForMessage(tabs[0], 'chat', () => loud.send('chat', 'still here'));
  assert.equal(free.text, 'still here');
  assert.match((await waitForMessage(loud, 'notice', () => tabs[4].send('report', { id: loud.sessionId }))).text, /muted for 10/);
  await loud.leave();
  loud = await join('loud-browser');
  assert.match((await waitForMessage(loud, 'notice', () => loud.send('chat', 'back again'))).text, /muted for 10/);
  for (const bad of [null, 7, {}, { id: 'nobody' }, { id: { a: 1 } }]) tabs[0].send('report', bad);
  // A snapshot brings the names of those who have not moved yet, too: the page forgets every other name with it.
  const named = { id: tabs[1].sessionId, name: 'No pose yet' };
  assert.deepEqual(await waitForMessage(second, 'name', () => tabs[1].send('name', named.name)), named);
  assert.deepEqual(await waitForMessage(second, 'name', () => second.send('snapshot')), named);
  // Seats: a real car, a free seat, one player each. The driver is `first`, in a four-seat car.
  const sit = (guest, seq, mode) => guest.send('pose', { ...pose, seq, mode });
  const ride = `ride:${first.sessionId}:1`, seen = [];
  second.onMessage('poses', (poses) => { for (const entry of poses) seen.push(`${entry[0]} ${entry[6]}`); });
  sit(tabs[0], 1, ride);
  await until('the passenger is seen', () => seen.includes(`${tabs[0].sessionId} ${ride}`));
  assert.equal(await waitForMessage(tabs[1], 'unseat', () => sit(tabs[1], 1, ride)), ride, 'taken');
  for (const bad of [`ride:${first.sessionId}:4`, `ride:${second.sessionId}:1`, `ride:${tabs[1].sessionId}:1`, 'ride:nobody:1']) {
    await delay(50);
    assert.equal(await waitForMessage(tabs[1], 'unseat', () => sit(tabs[1], 1, bad)), bad);
  }
  // A party over the wire: created, joined mid-round with the last state, the host role moves when the host leaves.
  const parties = (guest, trigger) => waitForMessage(guest, 'parties', trigger);
  const [party] = await parties(tabs[2], () => tabs[1].send('party', { op: 'create', game: 'dining', live: true }));
  await waitForMessage(tabs[1], 'party:go', () => tabs[1].send('party', { op: 'start' }));
  tabs[1].send('pm', ['all', 'state', [1, 2.5]]);
  await delay(50);
  assert.deepEqual(await waitForMessage(tabs[2], 'pm', () => tabs[2].send('party', { op: 'join', id: party.id, team: 1 })), [tabs[1].sessionId, 'state', [1, 2.5]]);
  // The world of a live game goes another way than the rest: fractions with 4 bytes, whole numbers as they are.
  const world = [0.25, -1.5, 0, 127, 128, -32, -33, -32768, 32767, 1e6, 12.3], [from, type, numbers] = await waitForMessage(tabs[2], 'pm', () => tabs[1].send('pm', ['all', 'state', world]));
  assert.deepEqual([from, type, numbers.slice(0, -1)], [tabs[1].sessionId, 'state', world.slice(0, -1)]);
  assert.ok(Math.abs(numbers.at(-1) - 12.3) < 1e-5);
  await delay(150);   // the list goes out every 100 ms: not the one about that join
  const [after] = await parties(tabs[3], () => tabs[1].leave());
  assert.equal(after.host, tabs[2].sessionId);
  assert.equal(after.state, 'play');
  assert.deepEqual(await parties(tabs[3], () => tabs[2].send('party', { op: 'leave' })), []);
  await Promise.all([loud, tabs[0], ...tabs.slice(2)].map((room) => room.leave()));
  await delay(100);
  await assert.rejects(client.create('campus', { version: PROTOCOL_VERSION }));
  await assert.rejects(client.joinOrCreate('campus', { version: PROTOCOL_VERSION }));
  await assert.rejects(client.joinById(session.roomId, { version: 99 }), /version/);

  // Pages with the compact stream (lite) and without it play together, whichever way the poses go.
  const places = (guest) => {   // newest pose per player, as that page sees it
    const at = new Map(), decode = createDecoder();
    for (const type of ['snapshot', 'joined', 'left', 'chat', 'notice', 'online', 'time', 'look', 'name', 'parties', 'party:go', 'unseat']) guest.onMessage(type, () => {});
    guest.onMessage('p', (bytes) => { for (const p of decode(bytes)) at.set(p.id, p); });
    guest.onMessage('poses', () => assert.fail('the old stream is not for this page'));
    return at;
  };
  const lite = async () => { const guest = await client.joinById(session.roomId, { version: PROTOCOL_VERSION, lite: 1 }); guests.push(guest); const at = places(guest); guest.send('snapshot'); return [guest, at]; };
  const [driver, atDriver] = await lite(), [rider, atRider] = await lite();
  driver.send('pose', { ...pose, seq: 1, mode: 'wreck' });
  rider.send('pose', { ...pose, seq: 1, x: 8 });
  await until('both see each other', () => atRider.get(driver.sessionId)?.mode === 'wreck' && atRider.get(first.sessionId)?.mode === 'veh:solar' && atDriver.get(rider.sessionId)?.x === 8);
  assert.equal(atRider.has(rider.sessionId), false);
  rider.send('pose', { ...pose, seq: 2, mode: `ride:${driver.sessionId}:2` });
  await until('the passenger sits in the car', () => atDriver.get(rider.sessionId).mode === `ride:${driver.sessionId}:2`);
  driver.send('pose', { ...pose, seq: 2, x: 900, mode: 'wreck', teleport: true });   // away from the rider's own last place: still near for the rider
  await until('the car has jumped', () => atRider.get(driver.sessionId).x === 900);
  driver.send('pose', { ...pose, seq: 3, x: 901, mode: 'wreck' });
  await until('the driver stays near for the passenger', () => atRider.get(driver.sessionId).x === 901);
  assert.equal(atRider.get(driver.sessionId).late, LATE[0]);
  // Rubbish does no harm, and who floods is cut off.
  const [vandal] = await lite();
  for (const bad of [null, 7, 'x', [], {}, { ...pose, x: 1e9 }, { ...pose, seq: 1.5 }, { ...pose, mode: 'ride:x:1' }, { ...pose, t: 'soon' }]) for (const type of ['pose', 'party', 'pm', 'look', 'name', 'chat', 'report', 'snapshot', 'nonsense']) vandal.send(type, bad);
  vandal.sendBytes('p', new Uint8Array(500).fill(255));
  vandal.sendBytes('pose', new Uint8Array(500).fill(193));
  vandal.reconnection.enabled = false;
  const gone = new Promise((resolve) => vandal.onLeave(resolve));
  for (let i = 0; i < 400; i++) vandal.send('pose', { ...pose, seq: 10 + i });
  await gone;
  assert.equal((await fetch(address + '/healthz')).status, 200);

  // Two lobbies of ten. When the first is full, new players go to the second; when both are, nobody gets in.
  const lobbies = async () => (await fetch(address + '/lobbies')).json();
  const sent = await lobbies();
  assert.equal(sent.lobbies[0].id, session.roomId);
  assert.deepEqual(Object.keys(sent.lobbies[0]), ['key', 'name', 'id', 'n', 'max']);
  const attempts = await Promise.allSettled(Array.from({ length: 60 }, async (_, i) => {
    const guest = await client.joinById(i % 3 || !sent.lobbies[1] ? session.roomId : sent.lobbies[1].id, { version: PROTOCOL_VERSION, lite: 1 });
    places(guest); guests.push(guest);
  }));
  assert.ok(attempts.some((a) => a.status === 'rejected' && /full/.test(a.reason.message)));
  for (let list; (list = (await lobbies())).open;) {
    const { roomId } = await (await fetch(address + '/session')).json();
    assert.ok(list.lobbies.every((l) => l.n <= l.max));
    const guest = await client.joinById(roomId, { version: PROTOCOL_VERSION, lite: 1 });
    places(guest); guests.push(guest);
  }
  const full = await lobbies();
  assert.deepEqual(full.lobbies.map((l) => [l.n, l.max]), [[10, 10], [10, 10]]);
  assert.deepEqual(await (await fetch(address + '/session')).json(), { roomId: null, full: true });
  await assert.rejects(client.joinById(session.roomId, { version: PROTOCOL_VERSION }), /full/);
  await guests.pop().leave();
  for (let attempt = 0; attempt < 40 && !(await lobbies()).open; attempt++) await delay(50);
  assert.equal((await lobbies()).open, true, 'a departing player frees a place');
});
