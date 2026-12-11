// The compact pose stream: server message type 'p', raw bytes, for pages that join with `lite: 1`. The page imports this file
// too, so it has no imports.
//
//   const decode = createDecoder();                     // one per connection; keep it through a reconnect
//   room.onMessage('p', (bytes) => decode(bytes).forEach(receivePose));
//   pose: { id, seq, x, y, z, yaw, mode, teleport, t, late }
//     seq   counts up per decoder, above every seq of a snapshot, so a PoseBuffer takes it as it is
//     yaw   0 to 2 pi; t: ms on the sender's clock, as in 'poses' (it only ever counts up)
//     late  ms this player should be shown late: near ones come often, far ones seldom (LATE below), and what is shown `late` ms
//           late always has a newer pose to move towards. Ease the delay of a PoseBuffer to it; switch at once when the player
//           has stood still (who stands still is not sent, so someone you walk up to still has the delay of a far one).
//
// What the server sends (stream.js): everyone's place once; after that only players who moved. Near (RANGE): every pose they
// sent, but not those on a straight line between two others. Middle, and members of your party's round anywhere: the newest,
// some 3 times a second. Far: the newest, every 1.8 s. In a crowd only the nearest dozen count as near; the next ones are
// `half`: the newest, 5 times a second.
// A jump (teleport) and the last change of mode are never lost. Passengers only when they get in or out, and as far ones.
// Names and leaves are messages of their own. 'looks' [[id, look, name], ...]: the values of LOOK_KEYS in their order, or null;
// name only when the page starts. The stream begins when the page asks for a 'snapshot', right after the empty one that says
// "forget everybody" and the 'looks' of all: ask after joining and after every reconnect.
//
// Layout: entries back to back, as many as there are bytes.
//   u8 number      the player's number in the room. It is given to somebody else after a 'left'.
//   u8 head        bits 0-1 rate: 0 near, 1 half, 2 middle, 3 far. 2 DELTA: the fields are differences from the last entry of this
//                  player, else from zero. 3 JUMP: teleport. 4 ID, 5 MODE: a text follows. 6 Y, 7 YAW: the field is there (else 0)
//   [ID]   u8 length, ASCII: the session id; from here on the number means this player
//   [MODE] u8 length, ASCII: the mode; without it the mode is still the same
//   t      varint, ms, modulo 65536
//   x, z   zigzag varint, cm
//   [Y]    zigzag varint, cm
//   [YAW]  zigzag varint, 1/2048 turn
// A step on foot is 5 to 7 bytes (the 'poses' entry had 70), a full entry about 14.
export const DELTA = 4, JUMP = 8, ID = 16, MODE = 32, HAS_Y = 64, HAS_YAW = 128;
export const RANGE = [130, 350];     // m: near (and half), middle
export const LATE = [220, 340, 450, 2000];   // ms, by rate: one pose interval (67), the wait for the next message (100, 200, 300, 1800) and some jitter
export const LOOK_KEYS = ['skin', 'hairStyle', 'hairColor', 'top', 'topColor', 'bottom', 'bottomColor', 'shoes', 'hat'];
const TURN = 2048, TAU = Math.PI * 2, CLOCK = 65536;

/** A pose as whole numbers: [t, x, z, y, yaw]. */
export const quantise = (p, t) => [((t % CLOCK) + CLOCK) % CLOCK, Math.round(p.x * 100), Math.round(p.z * 100), Math.round(p.y * 100), ((Math.round((p.yaw / TAU) * TURN) % TURN) + TURN) % TURN];

/** [head bits, field bytes] of `q`, as the difference from `base` or (no base) in full. */
export function encodeFields(q, base) {
  const out = [];
  const varint = (n) => { while (n > 127) { out.push((n & 127) | 128); n >>>= 7; } out.push(n); };
  const signed = (n) => varint(((n << 1) ^ (n >> 31)) >>> 0);
  let head = base ? DELTA : 0;
  const [t0, x0, z0, y0, r0] = base || [0, 0, 0, 0, 0], dy = q[3] - y0, turn = ((q[4] - r0 + TURN * 1.5) % TURN) - TURN / 2;
  varint((q[0] - t0 + CLOCK) % CLOCK);
  signed(q[1] - x0); signed(q[2] - z0);
  if (dy) { head |= HAS_Y; signed(dy); }
  if (turn) { head |= HAS_YAW; signed(turn); }
  return [head, Uint8Array.from(out)];
}

/** Length and characters of an ASCII text (session ids and modes). */
export const encodeText = (s) => Uint8Array.from([s.length, ...Array.from(s, (c) => c.charCodeAt(0))]);

/** Writes one entry at `o` and returns where the next one starts. `id` and `mode`: from encodeText, or null. */
export function put(buf, o, number, head, id, mode, fields) {
  buf[o++] = number;
  buf[o++] = head | (id ? ID : 0) | (mode ? MODE : 0);
  if (id) for (let i = 0; i < id.length; i++) buf[o++] = id[i];
  if (mode) for (let i = 0; i < mode.length; i++) buf[o++] = mode[i];
  for (let i = 0; i < fields.length; i++) buf[o++] = fields[i];
  return o;
}

export function createDecoder() {
  const players = [];
  let seq = 2 ** 40;
  return (b) => {
    let o = 0;
    const out = [];
    const varint = () => { let n = 0, s = 0, v; do { v = b[o++]; n |= (v & 127) << s; s += 7; } while (v > 127 && s < 35); return n >>> 0; };
    const signed = () => { const n = varint(); return (n >>> 1) ^ -(n & 1); };
    const text = () => { let s = ''; for (let n = b[o++]; n > 0; n--) s += String.fromCharCode(b[o++]); return s; };
    while (o < b.length) {
      const number = b[o++], head = b[o++];
      const p = (players[number] ||= { id: '', mode: 'walk', t: 0, x: 0, z: 0, y: 0, yaw: 0 });
      if (head & ID) p.id = text();
      if (head & MODE) p.mode = text();
      const delta = head & DELTA, t = varint();
      p.t += delta ? t : (((t - p.t) % CLOCK) + CLOCK) % CLOCK;
      if (!delta) p.x = p.z = p.y = p.yaw = 0;
      p.x += signed(); p.z += signed();
      if (head & HAS_Y) p.y += signed();
      if (head & HAS_YAW) p.yaw = (p.yaw + signed() + TURN) % TURN;
      if (p.id) out.push({ id: p.id, seq: ++seq, x: p.x / 100, y: p.y / 100, z: p.z / 100, yaw: (p.yaw / TURN) * TAU, mode: p.mode, teleport: !!(head & JUMP), t: p.t, late: LATE[head & 3] });
    }
    return out;
  };
}
