// Steal the T together (traditions.js): a party's one shared heist. These are the parts that need no browser, so
// test/steal_t_coop.test.js runs them: the drop-offs, the rules' numbers, the spotted meter, whom a pass goes to, the
// arc it flies and the host's state as numbers.
//
// The host's browser runs the world (party.js, live) and sends it five times a second as 'state'; the others send
// 'tpass' [to] (the holder throws the T) and 'tdist' [x, y, z] (Buzz waves: the lights near him turn to him).

// Places to bring the T to: the solo heist's photo stops and midfield, and open places further round campus (checked in the
// game: open ground or the open top of Peters Parking Deck, nothing overhead; each within 100 m of a searchlight's lamp,
// traditions.js LAMPS, so the hover in a ring is the dangerous part). Midfield is always one of them.
export const DROPS = [
  ['Midfield', 414, 239], ['Wreck garage', -58.5, 134.2], ['Campanile', -78.9, 39.3], ['Tech Green', 0, 0],
  ['Freshman Hill', 413.9, 83.8], ['Peters Deck roof', 340, -60], ['Howey Physics', -40, -304], ['Harrison Square', 189.3, 208.9],
];

// The rules. Distract: 4 s of the lights within 110 m of the waving Buzz, then 12 s to wait; three distracting in turn
// keep the lights off the T for good, one alone for a third of the time.
export const RULE = {
  speed: 9.6,     // m/s with the T (the solo heist's), and no sprint
  ring: 12,       // m: a drop-off's ring
  hover: 2.5,     // s in a ring
  high: 45,       // m above the ground at most, in a ring
  pick: 4.5,      // m: a teammate this near a loose T takes it
  idle: 10,       // s a holder stays put before a teammate that near can take the T from him
  fly: 0.9,       // s a pass is in the air
  reach: 35,      // m: a pass goes this far
  cone: 0.6,      // rad from the middle of the view: a teammate there can be passed to
  lure: 4,        // s the lights near a waving Buzz look at him
  cool: 12,       // s before he can wave again
  lureR: 110,     // m from a light's lamp to him
  grace: 3,       // s after the start and after being sent back, the meter does not rise
  loose: 25,      // s a loose T lies there before facilities take it back to the tower
  up: 3.5, down: 5, // s for the meter to fill in the lights, to empty out of them
};

const MAGIC = 7301, N = 33;   // the state: a number nobody else's begins with, and its length
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// A person is a number in the state, the same in every browser of the party (basketball_sim.js does the same).
// ponytail: two people of one round share it in about 1 of 30000 rounds; an agreed list if that ever matters
export function code(id, round) {
  let h = 0x811c9dc5;
  for (const c of `${id}:${round}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  return 1 + ((h >>> 0) % 32766);
}

// mulberry32, as games.js rand()
function rng(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** The drop-offs of a round of n players, as a bit mask of DROPS: midfield and n - 1 others, picked by the seed. */
export function pickDrops(seed, n) {
  const r = rng(seed), rest = DROPS.map((_, i) => i).slice(1);
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  return [0, ...rest.slice(0, clamp(n, 1, DROPS.length) - 1)].reduce((m, i) => m | (1 << i), 0);
}
export const count = (mask) => { let n = 0; for (let m = mask; m; m &= m - 1) n++; return n; };

/** The spotted meter, 0..1, a step on. */
export const heat = (h, seen, dt) => clamp(h + (seen ? dt / RULE.up : -dt / RULE.down), 0, 1);

/** Whom the holder passes to: of mates [{ id, x, y, z }], the one nearest the middle of the view (from eye along dir, a unit
 *  vector), within reach of `at` and the cone. clear(m): nothing in between. -> id or null */
export function passTarget(at, eye, dir, mates, clear = () => true) {
  let best = null, ba = RULE.cone;
  for (const m of mates) {
    if (Math.hypot(m.x - at.x, m.y - at.y, m.z - at.z) > RULE.reach) continue;
    const dx = m.x - eye.x, dy = m.y + 0.8 - eye.y, dz = m.z - eye.z, d = Math.hypot(dx, dy, dz) || 1;
    const a = Math.acos(clamp((dx * dir.x + dy * dir.y + dz * dir.z) / d, -1, 1));
    if (a < ba && clear(m)) { ba = a; best = m.id; }
  }
  return best;
}

/** The thrown T at f (0..1) of its flight from a to b: a lob 3 m plus a tenth of the way high. Into out. */
export function arc(a, b, f, out) {
  const d = Math.hypot(b.x - a.x, b.z - a.z);
  out.x = a.x + (b.x - a.x) * f; out.z = a.z + (b.z - a.z) * f;
  out.y = a.y + (b.y - a.y) * f + 4 * (3 + d * 0.1) * f * (1 - f);
  return out;
}

/** A new round's world. holder: the code of who starts with the T. */
export const fresh = (want, holder, x = 0, y = 0, z = 0) => ({
  t: 0, holder, x, y, z, to: 0, f: 0, heat: 0, want, done: 0, hover: -1, hoverT: 0, busts: 0, passes: 0, won: 0, seen: 0, lured: 0, loose: 0, grace: RULE.grace,
  lights: [[-1, 0, 0, 0], [-1, 0, 0, 0], [-1, 0, 0, 0]],   // per searchlight: its lamp (-1 none) and where it points
});
const KEYS = ['t', 'holder', 'x', 'y', 'z', 'to', 'f', 'heat', 'want', 'done', 'hover', 'hoverT', 'busts', 'passes', 'won', 'seen', 'lured', 'loose', 'grace'];
const r2 = (v) => Math.round(v * 100) / 100;
export function pack(s, round) {
  return [MAGIC, round, ...KEYS.map((k) => r2(s[k])), ...s.lights.flatMap((l) => l.map(r2))];
}
/** Numbers from another browser: a state of this game, of sane values? */
export function check(n) {
  if (!Array.isArray(n) || n.length !== N || n[0] !== MAGIC || !n.every(Number.isFinite)) return false;
  const s = unpack(n), all = (1 << DROPS.length) - 1;
  return s.want > 0 && s.want <= all && (s.done & ~s.want) === 0 && s.heat >= 0 && s.heat <= 1 && s.f >= 0 && s.f <= 1 && s.hover >= -1 && s.hover < DROPS.length
    && [s.x, s.y, s.z].every((v) => Math.abs(v) < 6000) && s.lights.every(([i]) => Number.isInteger(i) && i >= -1 && i < 16);
}
export function unpack(n) {
  const s = { round: n[1] };
  KEYS.forEach((k, i) => { s[k] = n[2 + i]; });
  const o = 2 + KEYS.length;
  s.lights = [0, 1, 2].map((i) => n.slice(o + i * 4, o + i * 4 + 4));
  return s;
}
