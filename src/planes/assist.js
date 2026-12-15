// The assisted yoke (pure: no three.js, no ctx; test/plane_assist.test.js). flight.js flies the stick as a pilot would; this
// turns what a player does with keys or a thumb into that stick, so the aircraft does what a player expects:
//   keys ramp in at 3/s and out at 6/s; a touch stick has a dead zone of 0.12 on each axis and a squared curve on its distance
//   from the centre (at the rim diagonally it gives what two keys give: 0.71 each);
//   A / D ask for a bank (40 degrees at full), let go is wings level;
//   W / S let go hold the climb you had (a descent: at most 600 ft/min), fading to level over 8 s with the power on, with an
//   auto-trim and the back-pressure a bank needs;
//   S let go after the take-off (under 100 m, power on): it climbs on at 400 ft/min by Vy (half that at Vr), the stick holding
//   1 g at that low speed, not the 85 kt trim;
//   full S asks for an angle of attack just short of the stall, but held, the speed bleeds off until it stalls (the warning
//   comes 1.5-2 s before; the light, draggy Cub slows fastest, its angle of attack rising 0.1 rad/s against the 172S's 0.03:
//   0.5 s, and an earlier warning would come before 3.5 s); hands off it never pulls past the stall warning (just after the
//   take-off, not past full S);
//   on the wheels the turn rate is at most 30 degrees a second and 0.25 g sideways.
// assist(inp, s, P, dt, mem) -> the inp for step(). inp.pitch and inp.roll are the player's stick (-1..1); mem is {} for each
// flight (mem.touch: a touch stick; mem.agl: the height over what is below, m). The returned object is mem's own, reused every call.
import { G, KT, lift, sigma } from './flight.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const BANK = (40 * Math.PI) / 180, TURN = (30 * Math.PI) / 180;
const ramp = (cur, want, dt) => { const r = (Math.abs(want) < Math.abs(cur) ? 6 : 3) * dt; return cur + clamp(want - cur, -r, r); };
const dz = (v) => Math.sign(v) * Math.max(0, Math.abs(v) - 0.12) / 0.88;
// the thumb: each axis has the dead zone (a thumb pulling straight back that drifts a little sideways does not bank), and the
// squared curve goes on the thumb's distance from the centre, not on each axis: the stick is round, so at its rim diagonally
// each axis is 0.71, and squared on its own that was 0.45 (a pull in a turn 63% of what two keys give)
function thumb(mem, x, y) {
  const a = dz(x), b = dz(y), l = Math.hypot(a, b), k = l && ((Math.max(0, Math.hypot(x, y) - 0.12) / 0.88) ** 2) / l;
  mem.r = a * k; mem.p = b * k;
}

export function assist(inp, s, P, dt, mem) {
  const o = Object.assign((mem.o ??= {}), inp);
  if (mem.touch) thumb(mem, inp.roll, inp.pitch);
  else { mem.p = ramp(mem.p ?? 0, inp.pitch, dt); mem.r = ramp(mem.r ?? 0, inp.roll, dt); }
  // how fast the ground under the plane rises (m/s, 0 to 3, over about 0.5 s): a climb-out up a slope climbs away from the road,
  // and plane.js gives the plane this climb as it lifts off (flight.js rolls up a slope with vy 0)
  const gy = s.y - (mem.agl ?? s.y), up = clamp((gy - (mem.gy ?? gy)) / dt, 0, 3);
  mem.gy = gy; mem.rise = (mem.rise ?? 0) + (up - (mem.rise ?? 0)) * Math.min(1, 2 * dt);
  if (s.ground) {   // the nose wheel: a turn rate, turned back into the steering flight.js expects
    const v = Math.hypot(s.vx, s.vz), rate = mem.r * Math.min(TURN, (0.25 * G) / Math.max(v, 1));
    o.roll = clamp(Math.atan((rate * P.base) / Math.max(v, 0.5)) / (0.05 + 0.45 / (1 + v / 8)), -1, 1);
    // S let go just after lift-off and back on the wheels (never 5 m up, power on, at Vr or more): it rotates again by itself
    if (mem.p > 0) mem.hi = 0;
    mem.up = mem.p > 0 || (mem.up && mem.hi < 5 && inp.thr > 0.5 && v >= P.T.vr * KT);
    o.pitch = mem.up && !mem.p ? 1 : mem.p; mem.vyT = 0; mem.trim = 0;
    return o;
  }
  mem.hi = Math.max(mem.hi ?? 0, mem.agl ?? Infinity);
  o.roll = clamp(2.5 * (mem.r * BANK - s.roll), -1, 1);
  // flight.js: stick 0 is the trimmed angle of attack, +1 the stall + 0.06; full S here stops 0.02 short of the stall
  const al0 = P.alTrim ?? (P.CLmax0 / 2.56 - 0.3) / P.a, span = P.alS + 0.06 - al0, full = (P.alS - 0.02 - al0) / span;
  // just off the runway, S let go with the power on: the stick holds 1 g at this low speed (on top of the trim), up to full S
  const climb = mem.up && mem.agl < 100 && inp.thr > 0.5, V = Math.max(Math.hypot(s.vx, s.vy, s.vz), 1);
  const al1 = climb ? al0 + (P.W / (0.6125 * sigma(s.y) * V * V * P.S) - lift(P, al0, s.flaps)) / P.a : al0;
  const base = (mem.trim ??= 0) + (al1 - al0) / (al1 > al0 ? span : al0 + 0.12);
  if (Math.abs(mem.p) > 0.02) {   // on top of the trim, so a tap never first drops the nose
    mem.vyT = Math.max(s.vy, -3); mem.up = mem.p > 0;   // let go in a dive: back to -600 ft/min at most
    o.pitch = clamp(base + mem.p * (mem.p > 0 ? full : 1), -1, full);
  } else {
    // power on, the climb or descent fades to level; at 30% power or less level cannot be held, so a descent is held and a
    // climb is not; near the ground the sink eases off (4 s to the ground at most): let go on final and it lands
    mem.vyT ??= s.vy;
    mem.vyT = inp.thr > 0.3 ? mem.vyT * Math.exp(-dt / 8) : Math.min(mem.vyT, 0);
    if (climb) mem.vyT = Math.max(mem.vyT, mem.rise + 2 * clamp((V / KT - P.T.vr) / (P.T.vy - P.T.vr), 0.5, 1));
    mem.vyT = Math.max(mem.vyT, -0.5 - (mem.agl ?? Infinity) / 4);
    const e = mem.vyT - s.vy;
    mem.trim = clamp(mem.trim + 0.12 * e * dt, -0.6, 0.6);
    o.pitch = clamp(base + 0.35 * e + 0.9 * (1 / Math.max(0.5, Math.cos(s.roll)) - 1), -1, climb ? full : (P.alS - 0.05 - al0) / span);
  }
  return o;
}
