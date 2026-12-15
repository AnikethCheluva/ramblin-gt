// Jet sound at the airport, started by traffic.js, on ctx.audio.amb (the ambience level): a low-passed bed that grows with the
// jets moving within 3 km, and the nearest moving jet as band-passed noise (0.9-1.2 kHz) with a 2-4 kHz whine, its gain and pitch
// from distance and speed, panned; more on the take-off roll and the first 20 s of the climb (the sim's pow). Silent in a room
// (its own updater: traffic.js is not updated there), 0.4 in the pause menu, as ambience.js does. Nothing is built before the
// first gesture (ctx.audio.ac is null until then).
// feed(shown) each traffic frame: traffic.js's poses ({ pose, y }); probe() -> the gains wanted now, for tests.
import { noiseLoop } from '../modules/ambience.js';

// ponytail: levels set from numbers, not by ear: LEVEL is the knob.
export const LEVEL = { bed: 0.07, near: 0.32, whine: 0.05 };
const SR = 22050, FAR = 3000;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function createJets(ctx) {
  const au = ctx.audio, cam = ctx.camera;
  let N = null, list = null, tickT = 0;
  const want = { bed: 0, near: 0, whine: 0, out: 0, d: Infinity };

  function build(ac) {
    const b = ac.createBuffer(1, SR * 4, SR), src = ac.createBufferSource();
    b.copyToChannel(noiseLoop(), 0); src.buffer = b; src.loop = true; src.start();
    const filter = (type, f, q = 0.7) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
    const gain = () => { const g = ac.createGain(); g.gain.value = 0; return g; };
    const out = gain(), pan = ac.createStereoPanner(), bed = gain(), near = gain(), whine = gain();
    const lo = filter('lowpass', 220), band = filter('bandpass', 1000, 1.1), hi = filter('bandpass', 3000, 6);
    out.connect(au.amb);
    src.connect(lo).connect(bed).connect(out);
    src.connect(band).connect(near).connect(pan);
    src.connect(hi).connect(whine).connect(pan);
    pan.connect(out);
    N = { ac, src, out, pan, bed, near, whine, band, hi };
  }
  const set = (p, v, tau = 0.3) => p.setTargetAtTime(v, N.ac.currentTime, tau);

  // what the jets sound like from the camera now -> want
  function hear() {
    const p = cam.position, e = cam.matrixWorld.elements;
    let movers = 0, best = null, bd = Infinity;
    for (const s of list || []) {
      const o = s.pose;
      if (o.stand >= 0 || !(o.air || o.v > 1 || o.tug)) continue;
      const d = Math.hypot(o.x - p.x, s.y - p.y, o.z - p.z);
      if (d > FAR) continue;
      movers++;
      if (d < bd) { bd = d; best = s; }
    }
    want.out = ctx.inside ? 0 : ctx.state === 'pause' ? 0.4 : 1;
    want.bed = LEVEL.bed * Math.min(1, movers / 10);
    want.d = bd;
    if (!best) { want.near = want.whine = 0; return want; }
    const o = best.pose, speed = clamp((o.v || 0) / 60, 0, 1), loud = Math.min(1.6, (0.45 + 0.75 * speed) * (1 + 0.8 * (o.pow || 0)));
    want.near = LEVEL.near * loud / (1 + (bd / 400) ** 2);
    want.whine = LEVEL.whine * loud / (1 + (bd / 220) ** 2);
    want.f = 900 + 300 * speed; want.fw = 2000 + 2000 * speed;
    want.pan = clamp((((o.x - p.x) * e[0] + (o.z - p.z) * e[2]) / Math.max(bd, 30)) * 0.8, -0.8, 0.8);
    return want;
  }

  const upd = {
    name: 'airport:jets',
    fn: (dt) => {
      if (!au.ac || au.ac.state !== 'running') return;
      if (!N) { build(au.ac); return; }
      if ((tickT += dt) < 0.1) return;
      tickT = 0;
      hear();
      set(N.out.gain, want.out, 0.25);
      set(N.bed.gain, want.bed, 1);
      set(N.near.gain, want.near, 0.15); set(N.whine.gain, want.whine, 0.15);
      if (want.near > 0) { set(N.band.frequency, want.f, 0.3); set(N.hi.frequency, want.fw, 0.3); set(N.pan.pan, want.pan, 0.15); }
    },
  };
  // the gains wanted now, times the bus (0 in a room), and what the nearest voice is at: for tests (also on the updater)
  const probe = () => { hear(); return { near: want.near * want.out, whine: want.whine * want.out, bed: want.bed * want.out, d: want.d, level: LEVEL.near, built: !!N, now: N ? N.near.gain.value * N.out.gain.value : null }; };
  upd.probe = probe;
  ctx.host?.updaters.push(upd);

  return {
    probe,
    feed(shown) { list = shown; },
    dispose() {
      const i = ctx.host?.updaters.indexOf(upd) ?? -1;
      if (i >= 0) ctx.host.updaters.splice(i, 1);
      if (N) { try { N.src.stop(); } catch { /* stopped */ } N.out.disconnect(); }
      N = null; list = null;
    },
  };
}
