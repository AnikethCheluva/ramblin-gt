// Parties: a group of players who play one minigame together. The server keeps who is in, who hosts and whether a round
// is on; the games themselves run in the players' browsers (src/modules/party.js).
//
// Client to server
//   'party' { op: 'create', game, opts, team, live, race }   live: one shared world run by the host, so joining mid-round is possible
//                                                                  race: closes `grace` after the first finisher
//           { op: 'join', id, team } { op: 'team', team } { op: 'leave' } { op: 'invite' }
//                                                                  join: also back into the own live round after quitting it
//           { op: 'invite', to }   one player only. { op: 'mute', id, on }   this page hid that player (id: or a list of them):
//                                                                  their invitations to it are dropped, and they are not told
//           { op: 'game', game, opts, live, race } { op: 'start' } { op: 'end' } { op: 'kick', id }          host only
//           { op: 'finish', round, value }                                  value: number, or null for "did not finish"
//   'pm'    [to, type, numbers]   to: 'all' (the rest of the party), 'host' or a player id. Numbers only: no text to moderate.
// Server to client
//   'parties' every party, on each change of one's own, else within 5 s: [{ id, game, opts, live, state: 'lobby' | 'play', host, round, seed, ending, members: [...] }]
//             member: { id, team, value, done, wait, off }   wait: joined or came back mid-round, plays the next one; off: connection lost
//   'party:go' { id, round, seed, late }   to each player who takes part, at the start (and on a mid-round join of a live party)
//   'party:invite' { id, from }      to everyone; the party's own members learn that it went out
//                                    with `to`: only to that player (after 'parties' if the list changed since everyone had
//                                    it, so the card knows the party), and { id, from, to } back to the sender
//   'party:no' { to, why, s }        to whoever invited one player, when it did not go. why: 'off' (not online), 'party' (in
//                                    one), 'wait' (s: seconds)
//   'party:out' { why }              to a player who was refused or removed
//   'pm' [from, type, numbers]
import { randomInt } from 'node:crypto';

export const PARTY = {
  grace: 120000,      // a race closes this long after the first finisher (not after someone who quit)
  ending: 2000,       // the players still in it then have this long to hand in their scores
  longest: 1200000,   // and after this long in any case
  quiet: 4000,        // a live party's host who sends nothing for this long (a hidden tab) hands over
  invite: 20000,      // one invitation per party, and per browser, in this time; and from a browser to one player
  invites: 6,         // invitations to one player each, per browser in a minute
  value: 1e6,         // results are between 0 and this
  // Relayed messages. rate, burst: what a player may spend in a second, and save up; a message costs 1, and 1 more for 25
  // numbers sent on. few: numbers in one (the games use 7 at most); 'state', the world of a live game, has up to 240 (the
  // games: 192), comes 5 or 10 times a second and has a purse of its own.
  rate: 45, burst: 90, few: 12, numbers: 240, states: 12,   // (states: 5 a second, 10 in the football game)
  ops: 1.5, opsBurst: 6,   // create, join, change team: each is told to others
};
/** A 'pm' as the bytes of its message, with fractions in 4 bytes where the usual packing takes 8. Only for 'state', which comes
 *  five times a second with a hundred numbers in it: a round of it costs more data than all walking about. */
export function packState([from, type, numbers]) {
  const b = Buffer.allocUnsafe(16 + from.length + type.length + numbers.length * 5);
  let o = b.writeUInt8(13);   // Protocol.ROOM_DATA
  const text = (s) => { b[o++] = 0xd9; b[o++] = s.length; o += b.write(s, o, 'latin1'); };
  b[o++] = 0xa2; o += b.write('pm', o); b[o++] = 0x93;
  text(from); text(type);
  b[o++] = 0xdc; o = b.writeUInt16BE(numbers.length, o);
  for (const n of numbers) {
    if (!Number.isInteger(n) || n < -32768 || n > 32767) { b[o++] = 0xca; o = b.writeFloatBE(n, o); }
    else if (n >= -32 && n < 128) b[o++] = n & 255;
    else { b[o++] = 0xd1; o = b.writeInt16BE(n, o); }
  }
  return b.subarray(0, o);
}
const GAME = /^[A-Za-z0-9_-]{1,20}$/, TYPE = /^[a-z]{1,8}$/;
const teamOf = (t) => (t === 1 ? 1 : 0);
const optsOf = (o) => (Number.isInteger(o) && o >= 0 && o < 1000 ? o : 0);

export class Parties {
  // send(id, type, message), everyone(type, message), active(id, now): is that player's game running,
  // browserOf(id): what a kick and the limit on invitations remember, state(ids, message): the world of a live game, to several,
  // here(id): that player is in the world and connected
  constructor({ send, everyone, active = () => true, browserOf = (id) => id, here = () => true, state = (ids, message) => { for (const id of ids) send(id, 'pm', message); } }) {
    Object.assign(this, { send, everyone, active, browserOf, here, state });
    this.list = new Map();
    this.of = new Map();       // player id -> party
    this.budget = new Map();   // player id, or a party for its world -> { left, t }
    this.invites = new Map();  // browser -> time of its last invitation
    this.asked = new Map();    // 'browser id' -> time of its last invitation to that player; browser -> those of the last minute
    this.mutes = new Map();    // player id -> ids that player muted
    this.next = 1;
    this.dirty = this.late = false;   // not told yet: those in a party, the rest
    this.gone = new Set();     // who left one since, and is told with those
  }

  view() {
    return [...this.list.values()].map((p) => ({
      id: p.id, game: p.game, opts: p.opts, live: p.live, state: p.state, host: p.host, round: p.round, seed: p.seed, ending: !!p.ending,
      members: [...p.members].map(([id, m]) => ({ id, team: m.team, value: m.value, done: m.done, wait: m.wait, off: m.off })),
    }));
  }

  // To the party it is about, and to those who just left it, at once; to everybody now and then: the list is long, and each
  // change would go to a hundred people.
  publish(all = false) {
    if (this.dirty) {
      this.dirty = false; this.late = true;
      const view = this.view();
      const to = new Set(this.gone);
      for (const p of view) { const now = JSON.stringify(p), party = this.list.get(p.id); if (party.told !== now) { party.told = now; for (const { id } of p.members) to.add(id); } }
      if (!all) for (const id of to) this.send(id, 'parties', view);
      this.gone.clear();
    }
    if (!all || !this.late) return;
    this.late = false;
    this.everyone('parties', this.view());
  }

  op(id, msg, now = Date.now()) {
    if (!msg || typeof msg !== 'object' || !this.spend(id, 5, now)) return;
    if (/^(create|join|team)$/.test(msg.op) && !this.spend(`${id} ops`, 1, now, PARTY.ops, PARTY.opsBurst)) return;
    const mine = this.of.get(id), host = mine?.host === id;
    if (msg.op === 'create') {
      if (typeof msg.game !== 'string' || !GAME.test(msg.game)) return;
      if (mine) this.leave(id, now);
      const party = { id: this.next++, game: msg.game, opts: optsOf(msg.opts), live: msg.live === true, race: msg.race === true, state: 'lobby', host: id, round: 0, seed: 0,
        members: new Map(), kicked: new Set(), last: null, heard: 0, startedAt: 0, firstDone: 0, ending: 0, invited: -Infinity };
      this.list.set(party.id, party);
      this.add(party, id, msg.team);
    } else if (msg.op === 'join') {
      const party = this.list.get(msg.id);
      if (party && party === mine) {   // quit, and wants back in
        const m = mine.members.get(id);
        if (!m.done || !mine.live || mine.state !== 'play' || mine.ending) return;
        Object.assign(m, { team: teamOf(msg.team), value: null, done: false });
        this.letIn(mine, id);
        return;
      }
      if (!party) { this.send(id, 'party:out', { why: 'gone' }); return; }
      if (party.kicked.has(this.browserOf(id))) { this.send(id, 'party:out', { why: 'kicked' }); return; }
      if (mine) this.leave(id, now);
      this.add(party, id, msg.team);
    } else if (msg.op === 'mute') {
      const set = this.mutes.get(id) || new Set();
      for (const x of [].concat(msg.id).slice(0, 200)) {   // only players online: ids of any length would fill the memory
        if (typeof x !== 'string') continue;
        if (msg.on === false) set.delete(x); else if (set.size < 200 && x !== id && this.here(x)) set.add(x);
      }
      if (set.size) this.mutes.set(id, set); else this.mutes.delete(id);
    } else if (!mine) {
      return;
    } else if (msg.op === 'leave') {
      this.leave(id, now);
    } else if (msg.op === 'team') {
      if (mine.state === 'lobby') { mine.members.get(id).team = teamOf(msg.team); this.dirty = true; }
    } else if (msg.op === 'finish') {
      const m = mine.members.get(id);
      if (mine.state !== 'play' || msg.round !== mine.round || m.done || m.wait) return;
      m.done = true;
      m.value = Number.isFinite(msg.value) && msg.value >= 0 && msg.value <= PARTY.value ? msg.value : null;
      if (mine.race && m.value != null) mine.firstDone ||= now;
      this.dirty = true;
      if (mine.live && host && m.value == null && !mine.ending) this.handOver(mine, now);   // quit: the world needs another host at once
      this.settle(mine, now);
    } else if (msg.op === 'invite' && msg.to !== undefined) {
      this.inviteOne(id, mine, msg.to, now);
    } else if (msg.op === 'invite') {
      for (const [browser, t] of this.invites) if (now - t >= PARTY.invite) this.invites.delete(browser);
      const wait = Math.max(mine.invited, this.invites.get(this.browserOf(id)) ?? -Infinity) + PARTY.invite - now;
      if (wait > 0) { this.send(id, 'notice', { text: `You can invite again in ${Math.ceil(wait / 1000)} s.` }); return; }
      mine.invited = now;
      this.invites.set(this.browserOf(id), now);
      this.late = true; this.publish(true);   // all know the party before they are asked in
      this.everyone('party:invite', { id: mine.id, from: id });
    } else if (host && msg.op === 'game') {   // the party stays together for the next game
      if (mine.state !== 'lobby' || typeof msg.game !== 'string' || !GAME.test(msg.game)) return;
      if (mine.game !== msg.game) for (const m of mine.members.values()) Object.assign(m, { value: null, done: false });
      Object.assign(mine, { game: msg.game, opts: optsOf(msg.opts), live: msg.live === true, race: msg.race === true });
      this.dirty = true;
    } else if (host && msg.op === 'start') {
      if (mine.state === 'lobby') this.start(mine, now);
    } else if (host && msg.op === 'end') {
      if (mine.state === 'play') this.wind(mine, now);
    } else if (host && msg.op === 'kick' && msg.id !== id && mine.members.has(msg.id)) {
      mine.kicked.add(this.browserOf(msg.id));
      this.leave(msg.id, now);
      this.send(msg.id, 'party:out', { why: 'kicked' });
    }
  }

  inviteOne(id, party, to, now) {
    if (typeof to !== 'string' || to.length > 32 || to === id) return;   // a session id is short: nothing long goes back
    const no = (why, s) => this.send(id, 'party:no', s ? { to, why, s } : { to, why });
    if (!this.here(to)) return no('off');
    if (this.of.has(to)) return no('party');
    for (const [k, t] of this.asked) if (Array.isArray(t) ? now - t.at(-1) >= 60000 : now - t >= PARTY.invite) this.asked.delete(k);
    const browser = this.browserOf(id), pair = `${browser} ${to}`, last = (this.asked.get(browser) || []).filter((t) => now - t < 60000);
    const wait = Math.max((this.asked.get(pair) ?? -Infinity) + PARTY.invite, last.length < PARTY.invites ? 0 : last[0] + 60000) - now;
    if (wait > 0) return no('wait', Math.ceil(wait / 1000));
    this.asked.set(pair, now); this.asked.set(browser, [...last, now]);
    if (!this.mutes.get(to)?.has(id)) {   // muted: it looks sent, so the mute stays the other player's secret, and counts all the same
      if (this.dirty || this.late) this.send(to, 'parties', this.view());   // else the list everyone last had is still right
      this.send(to, 'party:invite', { id: party.id, from: id });
    }
    this.send(id, 'party:invite', { id: party.id, from: id, to });
  }

  add(party, id, team) {
    const late = party.state === 'play' && party.live;
    party.members.set(id, { team: teamOf(team), value: null, done: false, wait: party.state === 'play' && !late, off: false });
    this.of.set(id, party);
    this.dirty = true;
    if (late) this.letIn(party, id);
  }

  // Into a live round that is already on.
  letIn(party, id) {
    this.dirty = true;
    this.publish();   // before 'party:go' and the state, which need the member list
    this.send(id, 'party:go', { id: party.id, round: party.round, seed: party.seed, late: true });
    if (party.last) this.send(id, 'pm', party.last);
  }

  start(party, now) {
    Object.assign(party, { state: 'play', round: party.round + 1, seed: randomInt(1, 2 ** 31), last: null, heard: now, startedAt: now, firstDone: 0, ending: 0 });
    for (const m of party.members.values()) Object.assign(m, { value: null, done: false, wait: m.off });   // no connection: the next round, or letIn below
    this.dirty = true;
    this.publish();
    for (const [id, m] of party.members) if (!m.wait) this.send(id, 'party:go', { id: party.id, round: party.round, seed: party.seed });
  }

  // Everyone who is still connected and takes part has finished: back to the lobby, results kept until the next start.
  settle(party, now) {
    if (party.state !== 'play') return;
    const all = [...party.members.values()];
    // A live round also outlives the moment when its last players have no connection: they are back soon, or removed after 30 s.
    const open = all.some((m) => !m.done && !m.wait && !m.off) || (party.live && !all.some((m) => m.done));
    if (!open || (party.ending && now - party.ending >= PARTY.ending)) this.close(party);
    else if (!party.ending && ((party.firstDone && now - party.firstDone > PARTY.grace) || now - party.startedAt > PARTY.longest)) this.wind(party, now);
  }

  // Time is up, or the host ended it: the games still running hand in what they have.
  wind(party, now) { party.ending ||= now; this.dirty = true; }

  close(party) {
    party.state = 'lobby'; party.last = null;
    for (const m of party.members.values()) m.wait = false;
    this.dirty = true;
  }

  leave(id, now = Date.now()) {
    const party = this.of.get(id);
    if (!party) return;
    this.of.delete(id);
    this.gone.add(id);
    party.members.delete(id);
    this.dirty = true;
    if (!party.members.size) { this.list.delete(party.id); this.budget.delete(party); return; }
    if (party.host === id) this.handOver(party, now);
    this.settle(party, now);
  }

  // The next player whose game is running. Nobody else fit: the host stays.
  handOver(party, now) {
    const ids = [...party.members.keys()], at = ids.indexOf(party.host);
    const order = [...ids.slice(at + 1), ...ids.slice(0, Math.max(0, at))];
    const fit = (id, strict) => { const m = party.members.get(id); return !m.off && (!strict || (this.active(id, now) && (party.state !== 'play' || (!m.wait && !m.done)))); };
    const next = order.find((id) => fit(id, true)) ?? (party.members.has(party.host) ? null : order.find((id) => fit(id, false)) ?? order[0]);
    party.heard = now;
    if (next == null) return;
    party.host = next;
    this.dirty = true;
  }

  // Connection lost (it may come back within 30 s) or back.
  connection(id, on, now = Date.now()) {
    const party = this.of.get(id);
    if (!party) return;
    const m = party.members.get(id);
    m.off = !on;
    this.dirty = true;
    if (on) {
      if (m.wait && party.live && party.state === 'play') { m.wait = false; this.letIn(party, id); }
      return;
    }
    if (party.host === id) this.handOver(party, now);
    this.settle(party, now);
  }

  forget(id) { this.leave(id); this.budget.delete(id); this.budget.delete(`${id} ops`); this.mutes.delete(id); }

  relay(from, msg, now = Date.now()) {
    const party = this.of.get(from);
    if (!party || party.state !== 'play' || !Array.isArray(msg)) return;
    const [to, type, numbers] = msg, world = type === 'state';
    if (typeof type !== 'string' || !TYPE.test(type) || !Array.isArray(numbers) || numbers.length > (world ? PARTY.numbers : PARTY.few) || !numbers.every(Number.isFinite)) return;
    if (world && from !== party.host) return;   // only the host speaks for the world
    const target = to === 'host' ? party.host : to;
    const ids = to === 'all' ? [...party.members].filter(([id, m]) => id !== from && !m.wait && !m.off).map(([id]) => id) : target !== from && party.members.has(target) ? [target] : [];
    if (!(world ? this.spend(party, 1, now, PARTY.states, PARTY.states) : this.spend(from, 1 + (ids.length * numbers.length) / 25, now))) return;
    const out = [from, type, numbers];
    if (from === party.host) { party.heard = now; if (world) party.last = out; }
    if (world) this.state(ids, out); else for (const id of ids) this.send(id, 'pm', out);
  }

  spend(who, cost, now, rate = PARTY.rate, burst = PARTY.burst) {
    const b = this.budget.get(who) || { left: burst, t: now };
    b.left = Math.min(burst, b.left + ((now - b.t) / 1000) * rate);
    b.t = now;
    this.budget.set(who, b);
    if (b.left < cost) return false;
    b.left -= cost;
    return true;
  }

  // Once a second.
  tick(now = Date.now()) {
    for (const party of this.list.values()) {
      if (party.state !== 'play') continue;
      if (party.live && now - party.heard > PARTY.quiet) this.handOver(party, now);
      this.settle(party, now);
    }
  }
}
