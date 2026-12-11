// The door of the one shared world (room.js): who may come in now, and the answers to /lobbies and /session.
import { matchMaker, ServerError } from '@colyseus/core';

const env = (name, value) => { const n = Number(process.env[name]); return Number.isFinite(n) && n > 0 ? n : value; };
// Set for Render's free plan: 0.1 CPU, and 5 GB a month that another project shares. A bigger plan only needs other numbers
// in its environment. See README.md for where they come from.
export const LIMITS = {
  players: Math.min(250, env('MAX_PLAYERS', 100)),
  mb: env('DATA_MB', 1000),        // what this process may send, and a tenth of it more every day
  cpu: env('CPU_MS', 4200),        // ms of processor time in the last minute; 0.1 CPU is 6000
  lag: env('LAG_MS', 250),         // ms the event loop runs late
  joins: env('JOINS_PER_SECOND', 3), burst: env('JOINS_BURST', 10),
};
const DAY = 86400000;
const BUSY = 2, CALM = 12;    // checks, 5 s apart: overloaded this often closes the door, calm this often opens it again

/** Overloaded or not, with hysteresis: feed it once per check. A busy host makes an idle server late too, and turning
 *  players away would not help against that: lateness counts only while the server itself has work. */
export function overload(limits) {
  let busy = false, run = 0;
  return ({ cpu, lag }) => {
    const over = cpu > limits.cpu || (lag > limits.lag && cpu > limits.cpu * 0.6), calm = cpu < limits.cpu * 0.75 && (lag < limits.lag * 0.5 || cpu < limits.cpu * 0.5);
    run = (busy ? calm : over) ? run + 1 : 0;
    if (run >= (busy ? CALM : BUSY)) { busy = !busy; run = 0; }
    return busy;
  };
}

export class Door {
  // create(options) -> listing { roomId, clients, maxClients }, close(listing)
  constructor({ create, close, limits = LIMITS, version }) {
    Object.assign(this, { create, close, limits, version, room: null, opening: false, shut: null, sentMb: 0, data: limits.mb, grace: 0, spent: false, checked: 0, left: limits.burst, t: 0, answers: null, at: 0, judge: overload(limits) });
  }

  /** How much the stream has to save: 1 with less than half of the data left, 2 with less than a quarter. */
  get saving() { const part = this.data / this.limits.mb; return part < 0.25 ? 2 : part < 0.5 ? 1 : 0; }

  get free() { return !!this.room && this.room.clients < this.room.maxClients; }

  /** Opens the world: at the start, and when there is data again. */
  async open() {
    if (this.room || this.spent || this.opening) return;
    this.opening = true;
    this.grace = this.data * 0.2;
    try { this.room = await this.create({ max: this.limits.players }); this.answers = null; } finally { this.opening = false; }
  }

  /** Every 5 s: sentMb since the start, load from stats.load(). */
  check(sentMb, load, now = Date.now()) {
    const { mb } = this.limits, busy = this.judge(load);
    this.data = Math.min(mb, this.data + ((now - (this.checked || now)) / DAY) * mb * 0.1) - (sentMb - this.sentMb);
    this.checked = now; this.sentMb = sentMb;
    // Used up: nobody new until a day's share is there. Those who are in may use a fifth more than there was; then the world
    // closes too. That fifth is not held against the next day, or it would stay closed for three.
    this.spent = this.data <= (this.spent ? mb * 0.1 : 0);
    if (this.room && (this.data < -this.grace || (this.spent && !this.room.clients))) { const { room } = this; this.room = null; this.close(room); }
    if (!this.room) this.data = Math.max(0, this.data);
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
    if (this.room?.roomId !== roomId) return 'gone';
    if (this.shut) return this.shut;
    if (!this.free) return 'full';
    this.left = Math.min(this.limits.burst, this.left + ((now - this.t) / 1000) * this.limits.joins);
    this.t = now;
    return this.left < 1 ? 'rush' : null;
  }

  /** The bodies of /session and /lobbies, made at most 20 times a second however many ask. The list of /lobbies has one entry:
   *  there is one world. */
  answer(path, now = Date.now()) {
    if (!this.answers || now - this.at > 50) {
      const { room } = this, open = !this.shut && this.free;
      this.at = now;
      this.answers = { '/session': Buffer.from(JSON.stringify(open ? { roomId: room.roomId } : { roomId: null, full: true })),
        '/lobbies': Buffer.from(JSON.stringify({ open, lobbies: room ? [{ key: 'campus', name: 'Campus', id: room.roomId, n: room.clients, max: room.maxClients }] : [] })) };
    }
    return this.answers[path];
  }
}

export const TEXT = { version: 'Game version changed. Refresh the page.', gone: 'The server has just started again.', full: 'Multiplayer is full.', busy: 'The server is full.', data: 'The server is full.', rush: 'Too many players are joining right now.' };
/** Guards the only two ways into the room, joinById and reconnect, before a seat is taken. refused(why) counts. */
export function guard(door, refused) {
  const { controller } = matchMaker, invoke = controller.invokeMethod;
  controller.exposedMethods = ['joinById', 'reconnect'];
  controller.invokeMethod = async (method, roomId, options, auth) => {
    const why = method === 'joinById' ? door.refusal(roomId, options) : null;
    if (why) { refused(why); throw new ServerError(why === 'version' ? 400 : 503, TEXT[why]); }
    try { return await invoke.call(controller, method, roomId, options, auth); }
    catch (error) {   // the last seat went to somebody else in the same moment: Colyseus checks again as it takes one
      if (method === 'joinById') refused('full');
      throw error;
    } finally { door.answers = null; }
  };
}
