// Who is told about whose place, and how often. The bytes themselves: wire.js. No network in here.
import { encodeFields, encodeText, put, quantise, JUMP, RANGE } from './wire.js';

const SIZE = 256;         // player numbers are one byte
const KEEP = 16;          // the last places of a player, to tell only the difference to those who know one of them
const EVERY = 2, HALF = 4, MIDDLE = 6, FAR = 36, ASLEEP = 120;   // ticks of 50 ms; multiples of EVERY. ASLEEP: a hidden tab sends no pose and gets only FAR
// [plenty of data, less than half left, less than a quarter left (door.js, saving)]. A crowd: of those who move, so many of the nearest are near, half, middle. The rest is far, but within SMOOTH m nobody is.
const CROWD = [[12, 30, 50], [4, 12, 30], [0, 4, 30]], SMOOTH2 = 60 ** 2, MOVES = 60;   // MOVES: ticks since the last change of place
const METRO = 3000;       // m: above it lies only the MARTA room, where trains and platforms stand at other places than they show
const NEAR2 = RANGE[0] ** 2, MIDDLE2 = RANGE[1] ** 2, D = new Float64Array(SIZE);

export class Stream {
  // send(id, bytes): to one player with a page that reads them. The bytes are only valid during the call.
  constructor(send) {
    Object.assign(this, { send, players: [], of: new Map(), tick: 0, riders: 0, saving: 0, buf: new Uint8Array(SIZE * 700) });
  }

  // lite: this player reads the stream from now on. Others are only told about.
  join(id, lite) {
    let n = 0;
    while (this.players.some((p) => p.n === n)) n++;
    const p = { id, n, lite, idText: encodeText(id), next: null, pose: null, x: 0, y: 0, z: 0, mode: '', modeText: null, driver: '', party: null, heard: this.tick, moved: -MOVES, reach: [NEAR2, NEAR2, MIDDLE2],   // reach: up to where (m, squared) others are near, half, middle for this player
      index: 0, modeAt: 0, jumpAt: 0, places: new Array(KEEP).fill(null), made: new Map(),   // index: how many different places so far
      sent: new Uint32Array(SIZE), rate: new Uint8Array(SIZE) };   // by number: the index this player was told last, and at what rate
    for (const other of this.players) other.sent[n] = 0;
    this.players.push(p);
    this.of.set(id, p);
  }

  leave(id) {
    const p = this.of.get(id);
    if (!p) return;
    this.of.delete(id);
    this.players.splice(this.players.indexOf(p), 1);
  }

  // This page starts anew, after a snapshot (lite): tell it everything again. Or its connection is lost: tell it nothing.
  reset(id, lite) {
    const p = this.of.get(id);
    if (p) { p.lite = lite; p.sent.fill(0); }
  }

  // Of those that arrive within one tick the newest goes out; a jump in an older one still counts.
  add(id, pose, t) {
    const p = this.of.get(id);
    p.next = { id, seq: pose.seq, x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw, mode: pose.mode, teleport: pose.teleport || !!p.next?.teleport, t };
    p.heard = this.tick;
  }

  // Every 50 ms. roundOf(id): what puts players together wherever they are. Returns the new poses, for pages without the stream.
  step(roundOf) {
    this.tick++;
    const moved = [];
    for (const p of this.players) {
      p.party = roundOf(p.id);
      if (p.next && this.#take(p)) moved.push(p.pose);
      p.next = null;
    }
    this.riders = this.players.filter((p) => p.y > METRO).length;
    for (const p of this.players) if (p.lite && (this.tick + p.n) % EVERY === 0) this.#tell(p);
    return moved;
  }

  #take(p) {
    const pose = p.next, q = quantise(pose, pose.t), was = p.places[p.index % KEEP], changed = pose.mode !== p.mode;
    if (was && !changed && !pose.teleport && q[1] === was[1] && q[2] === was[2] && q[3] === was[3] && q[4] === was[4]) return false;
    p.places[++p.index % KEEP] = q;
    p.moved = this.tick;
    p.made.clear();
    if (changed) { p.mode = pose.mode; p.modeText = encodeText(pose.mode); p.modeAt = p.index; p.driver = pose.mode.startsWith('ride:') ? pose.mode.slice(5, -2) : ''; }
    if (pose.teleport) p.jumpAt = p.index;
    p.pose = pose; p.x = pose.x; p.y = pose.y; p.z = pose.z;
    return true;
  }

  #tell(v) {
    const k = this.tick + v.n, far = k % FAR === 0, middle = k % MIDDLE === 0, half = k % HALF === 0, n0 = v.n, { sent, rate: rates } = v;
    if (this.tick - v.heard > ASLEEP && !far) return;
    if (middle) this.#look(v);
    let o = 0;
    for (const p of this.players) {
      const n = p.n, last = sent[n];
      if (last === p.index || n === n0) continue;
      const rate = this.#rate(v, p);
      let due = Math.min(rate, rates[n]);   // someone who jumps or drives away is seen to go
      if (p.driver && last >= p.modeAt) due = 3;   // drawn on the car, wherever their own pose is
      if (last && due !== 0 && !far && !(due === 1 && half) && !(due === 2 && middle)) continue;
      if (!last || p.index - last >= KEEP) o = this.#put(p, o, last, p.index, rate, true);
      else if (due || straight(p, last)) o = this.#put(p, o, last, p.index, rate, false);
      else for (let i = last; i < p.index; i++) o = this.#put(p, o, i, i + 1, rate, false);
      sent[n] = p.index;
      rates[n] = rate;
    }
    if (o) this.send(v.id, this.buf.subarray(0, o));
  }

  #put(p, o, from, to, rate, full) {
    const key = full ? -1 : from * KEEP + (to - from);
    let made = p.made.get(key);
    if (!made) p.made.set(key, made = encodeFields(p.places[to % KEEP], full ? null : p.places[from % KEEP]));
    const jump = from < p.jumpAt && p.jumpAt <= to ? JUMP : 0, mode = from < p.modeAt && p.modeAt <= to ? p.modeText : null;
    return put(this.buf, o, p.n, made[0] | rate | jump, from ? null : p.idText, mode, made[1]);
  }

  // How far this player's near, half and middle reach: less far in a crowd.
  #look(v) {
    const crowd = CROWD[this.saving];
    let n = 0;
    for (const p of this.players) if (p !== v && this.tick - p.moved < MOVES) D[n++] = distance2(v, p);
    const reach = (i, most) => (n > crowd[i] ? Math.min(most, D[crowd[i]]) : most);
    if (n > crowd[0]) D.subarray(0, n).sort();
    v.reach[0] = reach(0, NEAR2); v.reach[1] = reach(1, NEAR2); v.reach[2] = Math.max(SMOOTH2, reach(2, MIDDLE2));
  }

  // 0 near, 1 half, 2 middle, 3 far
  #rate(v, p) {
    if (!v.index) return 3;
    if (v.driver === p.id) return 0;
    if (v.y > METRO && p.y > METRO) return this.riders <= CROWD[this.saving][0] ? 0 : this.riders <= CROWD[this.saving][1] ? 1 : 2;
    const d = distance2(v, p), [near, half, middle] = v.reach, mate = v.party && v.party === p.party;
    if (mate && this.saving && d < NEAR2) return 0;   // a game stays as exact as ever
    return d < near ? 0 : d < half ? 1 : d < middle || mate ? 2 : 3;
  }
}

const distance2 = (v, p) => (v.x - p.x) ** 2 + (v.y - p.y) ** 2 + (v.z - p.z) ** 2;

// Whether everything since `from` lies on the line the page will draw to the newest place: within 2 cm and half a degree.
function straight(p, from) {
  const key = 'straight' + from;
  let yes = p.made.get(key);
  if (yes !== undefined) return yes;
  yes = p.jumpAt <= from && p.modeAt <= from;
  const a = p.places[from % KEEP], b = p.places[p.index % KEEP], span = (b[0] - a[0] + 65536) % 65536, turn = (d) => ((d + 3072) % 2048) - 1024;
  for (let i = from + 1; yes && i < p.index; i++) {
    const c = p.places[i % KEEP], f = ((c[0] - a[0] + 65536) % 65536) / span;
    yes = f <= 1 && [1, 2, 3].every((j) => Math.abs(a[j] + (b[j] - a[j]) * f - c[j]) <= 2) && Math.abs(turn(c[4] - a[4]) - turn(b[4] - a[4]) * f) <= 3;
  }
  p.made.set(key, yes);
  return yes;
}
