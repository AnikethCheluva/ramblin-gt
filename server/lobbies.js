// The lobbies: which are open, who may come in, and the answers to /session and /lobbies. Each lobby is one room (room.js).
import { matchMaker, ServerError } from '@colyseus/core';

const env = (name, value) => { const n = Number(process.env[name]); return Number.isFinite(n) && n > 0 ? n : value; };
// Set for Render's free plan: 0.1 CPU, and 5 GB a month that another project shares. A bigger plan only needs other numbers
// in its environment. See README.md for where they come from.
export const LIMITS = {
  size: Math.min(250, env('LOBBY_SIZE', 25)), count: env('LOBBY_COUNT', 4),
  mb: env('DATA_MB', 1000),        // what this process may send, and a tenth of it more every day
  cpu: env('CPU_MS', 4200),        // ms of processor time in the last minute; 0.1 CPU is 6000
  lag: env('LAG_MS', 150),         // ms the event loop runs late
  joins: env('JOINS_PER_SECOND', 3), burst: env('JOINS_BURST', 10),
};
const PLACES = [['tech-green', 'Tech Green'], ['skiles-walkway', 'Skiles Walkway'], ['tech-tower', 'Tech Tower'], ['campanile', 'Kessler Campanile'], ['tech-square', 'Tech Square'],
  ['klaus', 'Klaus Atrium'], ['bobby-dodd', 'Bobby Dodd'], ['west-village', 'West Village'], ['clough', 'Clough Commons'], ['couch-park', 'Couch Park'], ['east-campus', 'East Campus'], ['student-center', 'Student Center']];
const SPARE = 4;              // seats left in all lobbies together when the next one opens: it takes a moment
const CLOSE_AFTER = 120000;   // an extra lobby that has been empty for so long closes
const DAY = 86400000;
const BUSY = 2, CALM = 12;    // checks, 5 s apart: overloaded this often closes the doors, calm this often opens them again

/** Overloaded or not, with hysteresis: feed it once per check. */
export function overload(limits) {
  let busy = false, run = 0;
  return ({ cpu, lag }) => {
    const over = cpu > limits.cpu || lag > limits.lag, calm = cpu < limits.cpu * 0.75 && lag < limits.lag * 0.5;
    run = (busy ? calm : over) ? run + 1 : 0;
    if (run >= (busy ? CALM : BUSY)) { busy = !busy; run = 0; }
    return busy;
  };
}

export class Lobbies {
  // create(options) -> listing { roomId, clients, maxClients }, close(listing), alive(listing): false once it has broken down
  constructor({ create, close, alive = () => true, limits = LIMITS, version }) {
    Object.assign(this, { create, close, alive, limits, version, list: [], opening: false, shut: null, sentMb: 0, data: limits.mb, spent: false, checked: 0, left: limits.burst, t: 0, answers: null, at: 0, judge: overload(limits) });
  }

  get view() { return this.list.map(({ key, name, room }) => ({ key, name, id: room.roomId, n: room.clients, max: room.maxClients })); }

  // Full ones first: people meet.
  get best() { return this.list.filter(({ room }) => room.clients < room.maxClients).sort((a, b) => b.room.clients - a.room.clients)[0]?.room || null; }

  /** Opens the next lobby when the others are nearly full, closes an extra one that nobody uses. */
  async adjust(now = Date.now()) {
    if (this.spent) return;
    const { list, limits } = this;
    for (const lobby of list.filter(({ room }) => !this.alive(room))) { list.splice(list.indexOf(lobby), 1); this.answers = null; }
    const free = list.reduce((sum, { room }) => sum + room.maxClients - room.clients, 0);
    for (const lobby of list) if (lobby.room.clients) lobby.used = now;
    const idle = list.findLast((lobby, i) => i && now - lobby.used > CLOSE_AFTER && free - lobby.room.maxClients >= limits.size / 2);
    if (idle) { list.splice(list.indexOf(idle), 1); this.answers = null; this.close(idle.room); return; }
    if (this.opening || free > SPARE && list.length || list.length >= Math.min(limits.count, PLACES.length)) return;
    this.opening = true;
    try {
      const [key, name] = PLACES.find(([k]) => !list.some((lobby) => lobby.key === k));
      const room = await this.create({ key, max: limits.size });
      list.push({ key, name, room, used: now });
      this.answers = null;
    } finally { this.opening = false; }
  }

  /** Every 5 s: sentMb since the start, load from stats.load(). */
  check(sentMb, load, now = Date.now()) {
    const { mb } = this.limits, busy = this.judge(load);
    this.data = Math.min(mb, this.data + ((now - (this.checked || now)) / DAY) * mb * 0.1) - (sentMb - this.sentMb);
    this.checked = now; this.sentMb = sentMb;
    // Used up: nobody new until a day's share is there. Those who stay may use a fifth more; then their lobbies close too.
    this.spent = this.data <= (this.spent ? mb * 0.1 : 0);
    if (this.data < mb * -0.2) for (const { room } of this.list.splice(0)) this.close(room);
    this.shut = this.spent ? 'data' : busy ? 'busy' : null;
    this.answers = null;
  }

  /** Why this player cannot come in now: null or a key of TEXT. Takes a turn when they can. */
  refusal(roomId, options, now = Date.now()) {
    const why = options?.version !== this.version ? 'version' : this.closed(roomId, now);
    if (!why) this.left--;
    return why;
  }

  /** The same before anything is known of the player. */
  closed(roomId, now = Date.now()) {
    const room = this.list.find((lobby) => lobby.room.roomId === roomId)?.room;
    if (!room) return 'gone';
    if (this.shut) return this.shut;
    if (room.clients >= room.maxClients) return 'full';
    this.left = Math.min(this.limits.burst, this.left + ((now - this.t) / 1000) * this.limits.joins);
    this.t = now;
    return this.left < 1 ? 'rush' : null;
  }

  /** The bodies of /session and /lobbies, made at most 20 times a second however many ask. */
  answer(path, now = Date.now()) {
    if (!this.answers || now - this.at > 50) {
      const best = this.shut ? null : this.best;
      this.at = now;
      this.answers = { '/session': Buffer.from(JSON.stringify(best ? { roomId: best.roomId } : { roomId: null, full: true })), '/lobbies': Buffer.from(JSON.stringify({ open: !!best, lobbies: this.view })) };
    }
    return this.answers[path];
  }
}

export const TEXT = { version: 'Game version changed. Refresh the page.', gone: 'This lobby is closed.', full: 'This lobby is full.', busy: 'The server is full.', data: 'The server is full.', rush: 'Too many players are joining right now.' };
/** Guards the only two ways into a room, joinById and reconnect, before a seat is taken. refused(why) counts. */
export function guard(lobbies, refused) {
  const { controller } = matchMaker, invoke = controller.invokeMethod;
  controller.exposedMethods = ['joinById', 'reconnect'];
  controller.invokeMethod = async (method, roomId, options, auth) => {
    const why = method === 'joinById' ? lobbies.refusal(roomId, options) : null;
    if (why) { refused(why); throw new ServerError(why === 'version' ? 400 : 503, TEXT[why]); }
    try { return await invoke.call(controller, method, roomId, options, auth); }
    catch (error) {   // the last seat went to somebody else in the same moment: Colyseus checks again as it takes one
      if (method === 'joinById') refused('full');
      throw error;
    } finally { lobbies.answers = null; lobbies.adjust(); }
  };
}
