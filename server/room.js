import { Room } from '@colyseus/core';
import { cleanText, moderate, nameAllowed } from './moderation.js';
import { packState, Parties } from './party.js';
import { stats } from './stats.js';
import { Stream } from './stream.js';
import { Turns } from './turns.js';
import { LOOK_KEYS } from './wire.js';

export const PROTOCOL_VERSION = 3;
const AWAY = 600000;   // ms without a pose (a hidden tab): the seat goes to somebody else. The page comes back when it is looked at
const START = 60000;   // ms in which a new player has to show a first pose: a seat that nobody plays on is free again
const BEHIND = 262144;   // bytes waiting for a page that reads too slowly. It is cut off; when it comes back it starts anew
const short = (look) => look && LOOK_KEYS.map((key) => look[key]);
const LOOK_EVERY = 2000;   // ms between two looks of one player that go out: each goes to everybody
const lookOk = (key, v) => typeof v === 'string' && (key === 'skin' || key.endsWith('Color') ? /^#[0-9a-f]{6}$/i : /^[\w -]{1,30}$/).test(v);
// Player names: 1-20 printable characters, no control characters.
export const cleanName = (value) => cleanText(value, 20);
// Chat safety. A record belongs to a browser (the random id it joins with), so a page refresh does not lift a mute.
const MIN = 60000;
const ERRORS = 100;   // in a minute: the room is given up
export const SAFETY = { strikes: 3, strikeMute: 5 * MIN, reports: 3, reportMute: 10 * MIN, window: 10 * MIN, burst: 6, burstWindow: 10000, repeat: 10000 };
const records = new Map();   // browser id -> record, kept only for players with a strike or a report
const newRecord = () => ({ mutedUntil: 0, strikes: [], reports: new Map() });
const VALID_MODES = new Set(['walk', 'rocket-bike', 'wreck', 'buzz', 'trike']);
// A passenger's mode names the driver and the seat. SEATS: free seats beside the driver's, per mode (src/modules/multiplayer.js has the same).
export const SEATS = { wreck: 3, 'veh:solar': 3, 'veh:ecocar': 4, 'veh:wreckracing': 1, 'veh:gtpd': 4 };
const RIDE = /^ride:([\w-]{1,32}):([1-4])$/;
const validMode = (mode) => VALID_MODES.has(mode) || (typeof mode === 'string' && (/^veh:[a-z0-9_]{1,24}$/.test(mode) || RIDE.test(mode)));
// The shared clock: every player sees this hour. Same start and 'Normal' speed as the client (src/main.js, ui.js).
export const DAY = { start: 16.5, rate: 1 / 180 };   // rate: game hours per real second
export const hourAt = (elapsedMs) => (DAY.start + (elapsedMs / 1000) * DAY.rate) % 24;

export function validPose(pose, previousSequence = -1) {
  return pose && Number.isSafeInteger(pose.seq) && pose.seq > previousSequence &&
    ['x', 'y', 'z', 'yaw'].every((key) => Number.isFinite(pose[key])) &&
    Math.abs(pose.x) <= 20000 && Math.abs(pose.z) <= 20000 &&
    Math.abs(pose.y) <= 5000 && Math.abs(pose.yaw) <= 10000 &&
    validMode(pose.mode) && typeof pose.teleport === 'boolean';
}

// Faster than anything here flies, and no page said so: shown as a jump, not as a streak across the campus.
export const leaps = (from, to, ms) => Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) > 100 + ms;   // 1000 m/s

export class CampusRoom extends Room {
  maxMessagesPerSecond = 300;   // beyond this the sender is cut off; play sends up to 60, and a phone's stalled connection delivers seconds of it at once
  autoDispose = false;
  players = new Map();
  traffic = new Turns(20000, 120000);   // bytes a player may send: a page sends 3 kB a second, the host of a live game 10
  errors = [];

  _onMessage(client, data) {   // (from Colyseus, which counts messages but not their size)
    if (this.traffic.take(client.sessionId, data?.length || 1)) super._onMessage(client, data);
    else client.leave(4002);
  }

  // Colyseus brings every error in a handler or timer of the room here: without it one in a timer ends the whole server.
  onUncaughtException(error, where) {
    const now = Date.now();
    this.errors = [...this.errors.filter((t) => now - t < MIN).slice(-ERRORS), now];
    if (this.errors.length <= 3) console.error(`[error] ${where}:`, (error.cause || error).stack?.split('\n').slice(0, 4).join(' | '));
    if (this.errors.length > ERRORS) this.disconnect().catch(() => {});   // it is broken. Its players come back to a new one (index.js, alive)
  }

  told = 0;   // the number of players that all have been told

  recordOf(player) {
    let record = records.get(player.browser);
    if (!record) {
      if (records.size >= 2000) records.delete(records.keys().next().value);   // oldest first
      records.set(player.browser, record = newRecord());
    }
    return record;
  }

  // A seat is free while its driver is in a car that has it and nobody else sits there.
  seatFree(id, mode) {
    const [, driver, seat] = RIDE.exec(mode);
    if (driver === id || !(+seat <= SEATS[this.players.get(driver)?.pose?.mode])) return false;
    for (const [other, player] of this.players) if (other !== id && player.pose?.mode === mode) return false;
    return true;
  }

  // Null when the message may go out; else the reason, told only to its sender.
  chatProblem(player, text, now) {
    const mutedUntil = records.get(player.browser)?.mutedUntil || 0;
    if (mutedUntil > now) return `You are muted for ${Math.ceil((mutedUntil - now) / MIN)} more min.`;
    player.chats = player.chats.filter((t) => now - t < SAFETY.burstWindow);
    if (player.chats.length >= SAFETY.burst) return 'Slow down a little. Message not sent.';
    if (text.toLowerCase() === player.lastText && now - player.lastChat < SAFETY.repeat) return 'You just said that. Message not sent.';
    return null;
  }

  strike(player, now) {
    const record = this.recordOf(player);
    record.strikes = [...record.strikes.filter((t) => now - t < SAFETY.window), now];
    if (record.strikes.length < SAFETY.strikes) return 'Message not sent. Please keep chat friendly.';
    record.strikes = [];
    record.mutedUntil = now + SAFETY.strikeMute;
    return `Message not sent. You are muted for ${SAFETY.strikeMute / MIN} min.`;
  }

  onCreate({ max }) {
    this.maxClients = max;
    this.epoch = Date.now();
    this.stream = new Stream((id, bytes) => this.clients.getById(id)?.sendBytes('p', bytes));
    const roundOf = (id) => { const party = this.parties.of.get(id); return party?.state === 'play' ? party : null; };
    this.parties = new Parties({
      send: (id, type, message) => this.clients.getById(id)?.send(type, message),
      state: (ids, message) => { const bytes = packState(message); for (const id of ids) this.clients.getById(id)?.enqueueRaw(bytes); },
      everyone: (type, message) => this.broadcast(type, message),
      active: (id, now) => now - (this.players.get(id)?.lastUpdate || 0) < 4000,   // a running game sends a pose at least every 2 s
      browserOf: (id) => this.players.get(id)?.browser || id,
      here: (id) => this.players.has(id) && !!this.clients.getById(id),
    });
    this.onMessage('party', (client, message) => { if (this.players.has(client.sessionId)) this.parties.op(client.sessionId, message); });
    this.onMessage('pm', (client, message) => this.parties.relay(client.sessionId, message));
    this.clock.setInterval(() => this.parties.publish(), 100);
    this.clock.setInterval(() => this.parties.publish(true), 5000);
    this.clock.setInterval(() => this.parties.tick(), 1000);
    this.clock.setInterval(() => this.broadcast('time', this.time()), 30000);
    this.clock.setInterval(() => {
      const now = Date.now();
      for (const client of [...this.clients]) {
        const player = this.players.get(client.sessionId);
        if (!player) continue;
        if (now - player.lastUpdate > (player.pose ? AWAY : START) || client._enqueuedMessages?.length > 600) client.leave(4000);   // (the last: it never answered the handshake)
        else if (client.ref.bufferedAmount > BEHIND) client.ref.terminate();
      }
    }, 10000);
    this.clock.setInterval(() => {
      if (this.players.size !== this.told) this.broadcast('online', this.told = this.players.size);   // in a rush once for all who came
      for (const [id, player] of this.players) if (player.newLook) this.sendLook(id, player);
    }, 1000);
    this.clock.setInterval(() => {
      const moved = this.stream.step(roundOf);
      if (!moved.length) return;
      const lite = this.clients.filter((client) => this.players.get(client.sessionId)?.lite);
      if (lite.length === this.clients.length) return;
      // pages from before the compact stream get everyone's poses
      this.broadcast('poses', moved.map(({ id, seq, x, y, z, yaw, mode, teleport, t }) => [id, seq, x, y, z, yaw, mode, teleport, undefined, t]), { except: lite });
    }, 1000 / 30);   // 20 times a second: the room's clock ticks every 50 ms, and a timer of just 50 ms would skip some ticks
    this.onMessage('look', (client, value) => {
      const player = this.players.get(client.sessionId);
      const now = Date.now();
      if (!player || now - player.lastLook < 100 || !value || typeof value !== 'object' || !LOOK_KEYS.every((key) => lookOk(key, value[key]))) return;
      player.lastLook = now;
      const look = Object.fromEntries(LOOK_KEYS.map((key) => [key, value[key]]));
      player.look = look;
      player.newLook = true;
      this.sendLook(client.sessionId, player);
    });
    this.onMessage('name', (client, value) => {
      const player = this.players.get(client.sessionId);
      const now = Date.now();
      if (!player || now - player.lastName < 1000) return;
      player.lastName = now;
      const name = cleanName(value);
      if (!name || name === player.name) return;
      if (records.get(player.browser)?.mutedUntil > now) { client.send('notice', { text: 'You are muted. Others still see your old name.' }); return; }
      if (!nameAllowed(name)) { client.send('notice', { text: 'That name is not allowed here. Others still see your old name.' }); return; }
      player.name = name;
      this.broadcast('name', { id: client.sessionId, name });
    });
    this.onMessage('chat', (client, value) => {
      const player = this.players.get(client.sessionId);
      const now = Date.now();
      if (!player || typeof value !== 'string' || now - player.lastChat < 1000) return;
      const clean = cleanText(value, 240);
      if (!clean) return;
      let problem = this.chatProblem(player, clean, now);
      const text = problem ? null : moderate(clean);
      if (!problem && text === null) problem = this.strike(player, now);
      player.lastChat = now;
      if (problem) { client.send('notice', { text: problem }); return; }
      player.lastText = clean.toLowerCase();
      player.chats.push(now);
      player.said = [...player.said.slice(-2), text];
      this.broadcast('chat', { id: client.sessionId, text, ...(player.name ? { name: player.name } : {}) });
    });
    // Reports count once per browser. Enough of them mute a player for a while; each is logged for the owner.
    this.onMessage('report', (client, value) => {
      const reporter = this.players.get(client.sessionId), player = this.players.get(value?.id);
      const now = Date.now();
      if (!reporter || !player || player.browser === reporter.browser || !player.said.length || now - reporter.lastReport < 1000) return;
      reporter.lastReport = now;
      const record = this.recordOf(player);
      for (const [browser, t] of record.reports) if (now - t >= SAFETY.window) record.reports.delete(browser);
      if (record.reports.has(reporter.browser)) return;
      record.reports.set(reporter.browser, now);
      console.log('[report]', JSON.stringify({ said: player.said, reports: record.reports.size }));
      if (record.reports.size < SAFETY.reports) return;
      record.reports.clear();
      record.mutedUntil = Math.max(record.mutedUntil, now + SAFETY.reportMute);
      this.clients.getById(value.id)?.send('notice', { text: `Several players reported your messages. You are muted for ${SAFETY.reportMute / MIN} min.` });
    });
    this.onMessage('snapshot', (client) => {
      const player = this.players.get(client.sessionId), now = Date.now();
      if (!player || now - player.lastSnapshot < 3000) return;
      player.lastSnapshot = now;
      this.sendSnapshot(client);
    });
    this.onMessage('pose', (client, pose) => {
      const player = this.players.get(client.sessionId);
      const now = Date.now();
      if (!player || !validPose(pose, player.pose?.seq)) return;   // of those that arrive together the newest goes out
      if (RIDE.test(pose.mode) && !this.seatFree(client.sessionId, pose.mode)) { client.send('unseat', pose.mode); return; }
      const teleport = pose.teleport || (!!player.pose && leaps(player.pose, pose, now - player.lastUpdate));
      player.lastUpdate = now;
      player.pose = { seq: pose.seq, x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw, mode: pose.mode, teleport };
      this.stream.add(client.sessionId, player.pose, Number.isSafeInteger(pose.t) ? pose.t : now);   // t: ms on the sender's clock: the receivers space the poses by it
    });
  }

  onJoin(client, options) {
    const browser = typeof options?.browser === 'string' && /^[\w-]{8,64}$/.test(options.browser) ? options.browser : client.sessionId;
    this.players.set(client.sessionId, {
      pose: null, look: null, name: '', lite: options?.lite === 1, joined: Date.now(), lastUpdate: Date.now(), lastChat: 0, lastLook: 0, lastName: 0, lastSnapshot: 0, newLook: false, lookSent: 0,
      browser, lastReport: 0, lastText: '', chats: [], said: [],   // chat safety; `browser` is never sent to anyone
    });
    this.stream.join(client.sessionId, false);
    stats.join(browser);
    if (options?.lite !== 1) this.sendSnapshot(client);   // the others ask for it as soon as they listen: one is enough, it is big
  }

  async onDrop(client) {
    const player = this.players.get(client.sessionId);
    if (player) player.lastSnapshot = 0;
    this.stream.reset(client.sessionId, false);
    this.parties.connection(client.sessionId, false);
    try {
      await this.allowReconnection(client, 30);
    } catch {
      this.removePlayer(client);
    }
  }

  onReconnect(client) {
    this.parties.connection(client.sessionId, true);
    if (!this.players.get(client.sessionId)?.lite) this.sendSnapshot(client);
  }

  time() {
    return { hour: hourAt(Date.now() - this.epoch), rate: DAY.rate, i: 1 };   // i: invitations to one player work here (party.js)
  }

  // Of several in a row the last one: at once, or with the next round of the clock.
  sendLook(id, player) {
    const now = Date.now();
    if (now - player.lookSent < LOOK_EVERY) return;
    player.lookSent = now;
    player.newLook = false;
    const self = this.clients.getById(id), lite = [self], old = [self];
    for (const client of this.clients) (this.players.get(client.sessionId)?.lite ? lite : old).push(client);
    this.broadcast('looks', [[id, short(player.look)]], { except: old });
    if (old.length > 1) this.broadcast('look', { id, look: player.look }, { except: lite });
  }

  sendSnapshot(client) {
    const others = [...this.players].filter(([id]) => id !== client.sessionId), lite = this.players.get(client.sessionId)?.lite;
    this.stream.reset(client.sessionId, lite);
    if (lite) {   // the places come with the stream, right after this
      client.send('snapshot', []);
      client.send('looks', others.filter(([, player]) => player.look || player.name).map(([id, player]) => [id, short(player.look), player.name]));
    } else {
      client.send('snapshot', others.filter(([, player]) => player.pose)
        .map(([id, player]) => ({ id, ...player.pose, ...(player.look ? { look: player.look } : {}), ...(player.name ? { name: player.name } : {}) })));
      // The page drops every name and look it knows with a snapshot. Those without a pose yet are not in it: they would stay nameless.
      for (const [id, player] of others) if (!player.pose) {
        if (player.name) client.send('name', { id, name: player.name });
        if (player.look) client.send('look', { id, look: player.look });
      }
    }
    client.send('online', this.players.size);
    client.send('time', this.time());
    client.send('parties', this.parties.view());
  }

  onLeave(client) {
    this.removePlayer(client);
  }

  removePlayer(client) {
    const player = this.players.get(client.sessionId);
    this.stream.leave(client.sessionId);
    this.parties.forget(client.sessionId);
    this.traffic.forget(client.sessionId);
    if (this.players.delete(client.sessionId)) {
      stats.leave((Date.now() - player.joined) / 1000);
      this.broadcast('left', { id: client.sessionId });
    }
  }
}
