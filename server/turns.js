// How often somebody may do something: `rate` turns a second, and `burst` at once after a quiet time. Bounded memory: when
// there are more than `max` of them, the one not heard of for longest is forgotten.
export class Turns {
  constructor(rate, burst, max = 5000) { Object.assign(this, { rate, burst, max, all: new Map() }); }

  take(key, cost = 1, now = Date.now()) {
    const turn = this.all.get(key) || { left: this.burst, t: now };
    turn.left = Math.min(this.burst, turn.left + (Math.max(0, now - turn.t) / 1000) * this.rate);
    turn.t = now;
    this.all.delete(key); this.all.set(key, turn);   // the Map keeps the order
    if (this.all.size > this.max) this.all.delete(this.all.keys().next().value);
    if (turn.left < cost) return false;
    turn.left -= cost;
    return true;
  }

  forget(key) { this.all.delete(key); }
}

const env = (name, value) => { const n = Number(process.env[name]); return n > 0 ? n : value; };
export const ASKS = env('ADDRESS_PER_SECOND', 100);   // requests from one address in a second; a whole campus can share one
export const SOCKETS = env('MAX_SOCKETS', 4000);      // open connections of all kinds

/** Who asks: the first is set by Render's own front door, a page cannot forge it. Of an IPv6 address only the part that names the network. */
export function addressOf({ headers, socket }) {
  const ip = String(headers['cf-connecting-ip'] || headers['x-forwarded-for']?.split(',')[0] || socket.remoteAddress || '').trim().slice(0, 45);
  return ip.includes('.') ? ip : ip.split(':').slice(0, 4).join(':');
}
