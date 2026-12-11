import { LATE, RANGE } from '../../server/wire.js';

// Render behind incoming samples, so that there is always a newer one to move towards: 170 ms when all poses come (an older
// server); with the compact stream by distance, since far players come seldom. Grows before the poses get rarer there.
const STEPS = [[0, LATE[0]], [RANGE[0] - 30, LATE[0]], [RANGE[0], LATE[2]], [RANGE[1] * 0.55, LATE[2]], [RANGE[1], LATE[3]]];   // m, ms
export function lateAt(d) {
  let i = 1;
  while (i < STEPS.length - 1 && d > STEPS[i][0]) i++;
  const [d0, a] = STEPS[i - 1], [d1, b] = STEPS[i];
  return a + (b - a) * Math.max(0, Math.min(1, (d - d0) / (d1 - d0)));
}

const CAR = /^(wreck|trike|veh:)/;

export class PoseBuffer {
  constructor(delay = 125) {
    this.delay = delay;
    this.samples = [];
  }

  // pose.late (compact stream): how late the server wants this player shown; its poses are up to late - 150 ms apart.
  add(pose, now) {
    const last = this.samples.at(-1);
    if (last && pose.seq <= last.seq) return false;
    if (last) now = Math.max(now, last.time + 1);   // the clock it comes with can jump back after a hiccup: else the newest pose would never be shown
    const late = Math.max(pose.late || 0, last?.late || 0);
    if (pose.teleport) this.samples.length = 0;
    // Who stands still sends nothing: they set off one interval ago, not at their last pose.
    else if (last && late > LATE[0] && now - last.time > late * 1.5) this.samples.push({ ...last, time: now - Math.max(67, pose.late - 150) });
    this.samples.push({ ...pose, time: now });
    if (this.samples.length > 48) this.samples.shift();   // 15 a second, 2 s late at most
    return true;
  }

  // Towards a new delay without a jump: time runs a little faster or slower for this player. dt: ms
  ease(delay, dt) { this.delay += Math.max(-0.3 * dt, Math.min(0.25 * dt, delay - this.delay)); }

  sample(now, out) {
    const samples = this.samples;
    if (!samples.length) return false;
    const target = now - this.delay;
    while (samples.length > 2 && samples[1].time <= target) samples.shift();
    const a = samples[0];
    const b = samples[1] || a;
    const span = b.time - a.time;
    let fraction = span > 0 ? Math.max(0, Math.min(1, (target - a.time) / span)) : 0;
    // Getting in or out is a step to the side: the car does not slide there, nor does the walker.
    if (fraction < 1 && (a.mode === 'walk' ? CAR.test(b.mode) : b.mode === 'walk' && CAR.test(a.mode))) fraction = 0;
    out.x = a.x + (b.x - a.x) * fraction;
    out.y = a.y + (b.y - a.y) * fraction;
    out.z = a.z + (b.z - a.z) * fraction;
    const angle = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw));
    out.yaw = a.yaw + angle * fraction;
    out.mode = fraction < 1 ? a.mode : b.mode;
    return true;
  }
}
