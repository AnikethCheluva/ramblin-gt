// Render slightly behind incoming samples so jitter does not stop remote movement.
export class PoseBuffer {
  constructor(delay = 125) {
    this.delay = delay;
    this.samples = [];
  }

  add(pose, now) {
    const last = this.samples.at(-1);
    if (last && pose.seq <= last.seq) return false;
    if (pose.teleport) this.samples.length = 0;
    this.samples.push({ ...pose, time: now });
    if (this.samples.length > 16) this.samples.shift();
    return true;
  }

  sample(now, out) {
    const samples = this.samples;
    if (!samples.length) return false;
    const target = now - this.delay;
    while (samples.length > 2 && samples[1].time <= target) samples.shift();
    const a = samples[0];
    const b = samples[1] || a;
    const span = b.time - a.time;
    const fraction = span > 0 ? Math.max(0, Math.min(1, (target - a.time) / span)) : 0;
    out.x = a.x + (b.x - a.x) * fraction;
    out.y = a.y + (b.y - a.y) * fraction;
    out.z = a.z + (b.z - a.z) * fraction;
    const angle = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw));
    out.yaw = a.yaw + angle * fraction;
    out.mode = fraction < 1 ? a.mode : b.mode;
    return true;
  }
}
