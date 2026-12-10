// WebAudio, unlocked on the first gesture. Every sound in the game is synthesised: no audio files.
//   ctx.audio.tone({type, f, f1, dur, gain, attack, at, dest})   oscillator with an optional pitch glide f -> f1
//   ctx.audio.noise({dur, gain, filter, f, f1, q, attack, at, dest}) filtered white noise burst
//   ctx.audio.ac / ctx.audio.out (master GainNode) for anything more elaborate.
//   ctx.audio.amb: the ambience bus into out (modules/ambience.js); setAmbience(0..1) is its level.
// Hiding the tab stops the clock of every sound; showing it carries on.
export function createAudio() {
  let ac = null, out = null, amb = null, noiseBuf = null, volume = 0.8, ambience = 1;
  const unlock = () => {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }   // suspended, or 'interrupted' on iOS
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain(); out.gain.value = volume; out.connect(ac.destination);
      amb = ac.createGain(); amb.gain.value = ambience; amb.connect(out);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch { ac = null; }
  };
  addEventListener('pointerdown', unlock, { capture: true });
  addEventListener('keydown', unlock, { capture: true });
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

  function env(g, at, attack, dur, gain) {
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  }
  return {
    get ac() { return ac; },
    get out() { return out; },
    get amb() { return amb; },
    get volume() { return volume; },
    setVolume(v) { volume = v; if (out) out.gain.value = v; },
    setAmbience(v) { ambience = v; if (amb) amb.gain.value = v; },
    tone({ type = 'sine', f = 440, f1, dur = 0.2, gain = 0.2, attack = 0.01, at = 0, dest } = {}) {
      if (!ac) return null;
      const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      env(g, t, attack, dur, gain);
      o.connect(g).connect(dest || out); o.start(t); o.stop(t + dur + 0.05);
      return o;
    },
    noise({ dur = 0.3, gain = 0.2, filter = 'bandpass', f = 1000, f1, q = 1, attack = 0.01, at = 0, dest } = {}) {
      if (!ac) return null;
      const t = ac.currentTime + at, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = noiseBuf; s.loop = true;
      fl.type = filter; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
      if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
      env(g, t, attack, dur, gain);
      s.connect(fl).connect(g).connect(dest || out); s.start(t); s.stop(t + dur + 0.05);
      return s;
    },
  };
}
