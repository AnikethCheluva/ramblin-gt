import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { Client } from '@colyseus/sdk';

const port = 28671;
const address = 'http://127.0.0.1:' + port;
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForMessage(room, type, trigger) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timed out waiting for ' + type)), 3000);
    room.onMessage(type, (message) => { clearTimeout(timer); resolve(message); });
    trigger();
  });
}

test('one shared campus synchronizes poses and chat', async (t) => {
  const server = spawn(process.execPath, ['server/index.js'], {
    env: { ...process.env, PORT: String(port) },
    stdio: 'ignore',
  });
  t.after(() => server.kill());
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(address + '/healthz');
      if (response.ok) break;
    } catch {}
    if (attempt === 50) throw new Error('Server failed to start');
    await delay(100);
  }


  const client = new Client(address);
  const session = await (await fetch(address + '/session')).json();
  assert.ok(session.roomId);
  const first = await client.joinById(session.roomId, { version: 1 });
  first.onMessage('snapshot', () => {});
  first.onMessage('poses', () => {});
  first.onMessage('joined', () => {});
  first.onMessage('left', () => {});
  const second = await client.joinById(session.roomId, { version: 1 });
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
  assert.deepEqual(received, [{ id: first.sessionId, ...pose }]);

  const look = { skin: '#E6B591', hairStyle: 'short', hairColor: '#3B2519', top: 'GT tee',
    topColor: '#003057', bottom: 'shorts', bottomColor: '#C3B091', shoes: 'white sneakers', hat: 'none' };
  const lookMessage = await waitForMessage(second, 'look', () => first.send('look', look));
  assert.deepEqual(lookMessage, { id: first.sessionId, look });
  const snapshot = await waitForMessage(second, 'snapshot', () => second.send('snapshot'));
  assert.deepEqual(snapshot, [{ id: first.sessionId, ...pose, look }]);
  first.onMessage('chat', () => {});
  const chat = await waitForMessage(second, 'chat', () => first.send('chat', ' Hello campus '));
  assert.deepEqual(chat, { id: first.sessionId, text: 'Hello campus' });
  await assert.rejects(client.create('campus', { version: 1 }));
  await assert.rejects(client.joinById(session.roomId, { version: 99 }));
  for (let index = 0; index < 38; index++) {
    const guest = await client.joinById(session.roomId, { version: 1 });
    guest.onMessage('snapshot', () => {});
    guest.onMessage('poses', () => {});
    guest.onMessage('joined', () => {});
    guest.onMessage('left', () => {});
    guests.push(guest);
  }
  await assert.rejects(client.joinById(session.roomId, { version: 1 }));
  await guests.pop().leave();
  let replacement;
  for (let attempt = 0; attempt < 20 && !replacement; attempt++) {
    try { replacement = await client.joinById(session.roomId, { version: 1 }); }
    catch { await delay(50); }
  }
  assert.ok(replacement, 'a departing player should free a place');
  replacement.onMessage('snapshot', () => {});
  replacement.onMessage('left', () => {});
  guests.push(replacement);
});
