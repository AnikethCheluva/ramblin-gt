// The lobbies: which are open, who may come in, and the answers to /session and /lobbies. Each lobby is one room (room.js).
import { matchMaker, ServerError } from '@colyseus/core';

const env = (name, value) => { const n = Number(process.env[name]); return Number.isFinite(n) && n > 0 ? n : value; };
// Set for Render's free plan: 0.1 CPU, and 5 GB a month that another project shares. A bigger plan only needs other numbers
// in its environment. See README.md for where they come from.
export const LIMITS = {
  size: Math.min(250, env('LOBBY_SIZE', 40)), count: env('LOBBY_COUNT', 3),
  mb: env('DATA_MB', 1500),        // sent by this process since it started
  cpu: env('CPU_MS', 4200),        // ms of processor time in the last minute; 0.1 CPU is 6000
  lag: env('LAG_MS', 150),         // ms the event loop runs late
  joins: env('JOINS_PER_SECOND', 5), burst: env('JOINS_BURST', 20),
};
const PLACES = [['tech-green', 'Tech Green'], ['skiles-walkway', 'Skiles Walkway'], ['tech-tower', 'Tech Tower'], ['campanile', 'Kessler Campanile'], ['tech-square', 'Tech Square'],
  ['klaus', 'Klaus Atrium'], ['bobby-dodd', 'Bobby Dodd'], ['west-village', 'West Village'], ['clough', 'Clough Commons'], ['couch-park', 'Couch Park'], ['east-campus', 'East Campus'], ['student-center', 'Student Center']];
const SPARE = 4;              // seats left in all lobbies together when the next one opens: it takes a moment
const CLOSE_AFTER = 120000;   // an extra lobby that has been empty for so long closes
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
  // create(options) -> listing { roomId, clients, maxClients }, close(listing)
  constructor({ create, close, limits = LIMITS, version }) {
    Object.assign(this, { create, close, limits, version, list: [], opening: false, shut: null, sentMb: 0, left: limits.burst, t: 0, answers: null, at: 0, judge: overload(limits) });
  }

  get view() { return this.list.map(({ key, name, room }) => ({ key, name, id: room.roomId, n: room.clients, max: room.maxClients })); }

  // Full ones first: people meet.
  get best() { return this.list.filter(({ room }) => room.clients < room.maxClients).sort((a, b) => b.room.clients - a.room.clients)[0]?.room || null; }

  /** Opens the next lobby when the others are nearly full, closes an extra one that nobody uses. */
  async adjust(now = Date.now()) {
    const { list, limits } = this, free = list.reduce((sum, { room }) => sum + room.maxClients - room.clients, 0);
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
  check(sentMb, load) {
    this.sentMb = sentMb;
    const busy = this.judge(load);
    this.shut = sentMb >= this.limits.mb ? 'data' : busy ? 'busy' : null;
    this.answers = null;
  }

  /** Why this player cannot come in now: null, 'version', 'gone', 'full', 'busy', 'data' or 'rush'. Takes a turn when they can. */
  refusal(roomId, options, now = Date.now()) {
    if (options?.version !== this.version) return 'version';
    const room = this.list.find((lobby) => lobby.room.roomId === roomId)?.room;
    if (!room) return 'gone';
    if (this.shut) return this.shut;
    if (room.clients >= room.maxClients) return 'full';
    this.left = Math.min(this.limits.burst, this.left + ((now - this.t) / 1000) * this.limits.joins);
    this.t = now;
    if (this.left < 1) return 'rush';
    this.left--;
    return null;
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

const TEXT = { version: 'Game version changed. Refresh the page.', gone: 'This lobby is closed.', full: 'This lobby is full.', busy: 'The server is full.', data: 'The server is full.', rush: 'Too many players are joining right now.' };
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
