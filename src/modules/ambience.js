// Ambient sound by place and time of day, all synthesised, on ctx.audio.amb (its own level: ctx.audio.setAmbience):
// wind; the Downtown Connector (silent 250 m from the motorway); crickets at night and birds by day, both by how many
// trees are near; a murmur where students gather; the nearest street car and the nearest Stinger, panned. Nothing is
// built before the first gesture (ctx.audio.ac is null until then). It fades out indoors, drops in the pause menu and
// stops with the tab (audio.js). Cost: 14 looping nodes, and a few distance checks ten times a second.
// ponytail: levels were set from offline renders, not by ear: LEVEL is the knob.
const LEVEL = { wind: 0.06, roar: 0.14, crickets: 0.022, birds: 0.05, murmur: 0.034, car: 0.22, bus: 0.1 };
const SR = 22050, TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- loops, written so the end runs into the start
export function noiseLoop() {                 // 4 s of white noise
  const d = new Float32Array(SR * 4);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return d;
}
export function cricketLoop() {               // 4 s: one trilling cricket and two that chirp; whole cycles per loop
  const n = SR * 4, d = new Float32Array(n);
  for (const [f, chirps, pulses, rate, g] of [[4100, 1, 144, 36, 0.4], [4550, 7, 4, 24, 0.6], [3725, 5, 3, 20, 0.5]]) {
    for (let c = 0; c < chirps; c++) for (let p = 0; p < pulses; p++) {
      const i0 = Math.round((c / chirps + p / rate / 4) * n), len = Math.round((0.6 / rate) * SR);
      for (let i = 0; i < len; i++) { const u = i / len, e = 4 * u * (1 - u), j = (i0 + i) % n; d[j] += g * e * e * Math.sin((TAU * f * j) / SR); }
    }
  }
  return d;
}
export function murmurLoop() {                // 6 s of six people talking: buzzes through two vowel resonances, no words
  const n = SR * 6, d = new Float32Array(n), rnd = Math.random;
  for (let v = 0; v < 6; v++) {
    const f0 = v % 2 ? 105 + 30 * rnd() : 180 + 50 * rnd(), g = 0.5 + 0.5 * rnd();
    for (let t = rnd(); t < 6.5;) {
      const len = Math.round((0.1 + 0.16 * rnd()) * SR), i0 = Math.round(t * SR), f = f0 * (0.9 + 0.25 * rnd());
      const r1 = 0.975, r2 = 0.97, c1 = 2 * r1 * Math.cos((TAU * (320 + 420 * rnd())) / SR), c2 = 2 * r2 * Math.cos((TAU * (900 + 900 * rnd())) / SR);
      let ph = 0, a1 = 0, a2 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        ph += (f * (1 - (0.12 * i) / len)) / SR; if (ph >= 1) ph -= 1;
        const u = i / len, x = ph - 0.5, a = x + c1 * a1 - r1 * r1 * a2, b = x + c2 * b1 - r2 * r2 * b2;
        a2 = a1; a1 = a; b2 = b1; b1 = b;
        d[(i0 + i) % n] += g * 4 * u * (1 - u) * (a * 0.02 + b * 0.012);
      }
      t += len / SR + (rnd() < 0.2 ? 0.3 + 0.7 * rnd() : 0.02 + 0.05 * rnd());   // a breath now and then
    }
  }
  return d;
}

// Song phrases: [seconds from the start, kHz from, kHz to, length]
const SONGS = [
  [[0, 4.6, 2.9, 0.26], [0.36, 4.6, 2.9, 0.26], [0.72, 4.6, 2.9, 0.26]],                                   // falling whistles
  [[0, 3.9, 3.8, 0.28], [0.36, 3.3, 3.2, 0.34]],                                                           // two notes, high then low
  [[0, 2.6, 3.3, 0.12], [0.18, 3.4, 2.7, 0.13], [0.38, 2.8, 3.6, 0.12], [0.58, 3.5, 2.8, 0.16]],            // a warble
  [[0, 5.4, 5.8, 0.06], [0.11, 5.4, 5.8, 0.06], [0.22, 5.4, 5.8, 0.06]],                                   // chips
];

export async function init(ctx) {
  const au = ctx.audio, cam = ctx.camera, T = ctx.trees;
  const MW = [];                              // motorway centre lines, as segments
  for (const r of ctx.world.roads) if (r.kind === 'motorway') for (let i = 0, p = r.pts; i + 3 < p.length; i += 2) MW.push(p[i], p[i + 1], p[i + 2], p[i + 3]);
  let N = null, tickT = 0, green = 0, gx = 1e9, gz = 0, birdT = 3;
  const near = { d: 0, dx: 0, dz: 0, v: 0 };

  function build(ac) {
    const loop = (d) => {
      const b = ac.createBuffer(1, d.length, SR), s = ac.createBufferSource();
      b.copyToChannel(d, 0); s.buffer = b; s.loop = true; s.start();
      return s;
    };
    const filter = (type, f, q = 0.5) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
    const out = ac.createGain();
    out.gain.value = 0; out.connect(au.amb);
    const voice = (src, filters, pan) => {    // source -> filters -> gain (0) -> pan -> out
      const g = ac.createGain(), p = pan ? ac.createStereoPanner() : null;
      g.gain.value = 0;
      [src, ...filters, g, ...(p ? [p] : []), out].reduce((a, b) => a.connect(b));
      return { g: g.gain, p: p?.pan };
    };
    const noise = loop(noiseLoop()), gust = filter('lowpass', 400), hum = ac.createOscillator();
    hum.type = 'sawtooth'; hum.frequency.value = 46; hum.start();
    N = {
      ac, out, gust, crickets: null, murmur: null,   // these two take 10-30 ms to write: made when first wanted
      addCrickets: () => voice(loop(cricketLoop()), []), addMurmur: () => voice(loop(murmurLoop()), [filter('highpass', 280), filter('lowpass', 2400)]),
      wind: voice(noise, [gust]), roar: voice(noise, [filter('highpass', 120), filter('lowpass', 900)], true),
      car: voice(noise, [filter('bandpass', 750, 0.7)], true), bus: voice(hum, [filter('lowpass', 260)], true),
    };
  }
  const set = (p, v, tau = 0.5) => p.setTargetAtTime(v, N.ac.currentTime, tau);
  // Left or right of the camera, -0.8 .. 0.8; things closer than 6 m move to the middle.
  const panOf = (dx, dz, d) => { const e = cam.matrixWorld.elements; return clamp(((dx * e[0] + dz * e[2]) / Math.max(d, 6)) * 0.8, -0.8, 0.8); };
  function nearest(list, skipHidden) {
    near.d = 1e9;
    if (list) for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (!o.on || (skipHidden && o.hid)) continue;
      const dx = o.x - cam.position.x, dz = o.z - cam.position.z, d = Math.hypot(dx, dz, o.y + 1.5 - cam.position.y);
      if (d < near.d) { near.d = d; near.dx = dx; near.dz = dz; near.v = o.v; }
    }
    return near;
  }
  function motorway() {
    const px = cam.position.x, pz = cam.position.z;
    let best = 1e12;
    for (let i = 0; i < MW.length; i += 4) {
      const ax = MW[i], az = MW[i + 1], ex = MW[i + 2] - ax, ez = MW[i + 3] - az, t = clamp(((px - ax) * ex + (pz - az) * ez) / (ex * ex + ez * ez || 1), 0, 1);
      const dx = ax + ex * t - px, dz = az + ez * t - pz, d2 = dx * dx + dz * dz;
      if (d2 < best) { best = d2; near.dx = dx; near.dz = dz; }
    }
    near.d = Math.sqrt(best);
    return near;
  }
  function sing() {                           // from one of the trees within 45 m
    let pick = -1, k = 0;
    for (let i = 0; i < T.count; i++) if ((T.x[i] - cam.position.x) ** 2 + (T.z[i] - cam.position.z) ** 2 < 2025 && Math.random() * ++k < 1) pick = i;
    if (pick < 0) return;
    const dx = T.x[pick] - cam.position.x, dz = T.z[pick] - cam.position.z, d = Math.hypot(dx, dz), song = SONGS[Math.floor(Math.random() * SONGS.length)];
    const tune = 0.92 + 0.16 * Math.random(), gain = LEVEL.birds / (1 + d / 20), pan = N.ac.createStereoPanner();
    pan.pan.value = panOf(dx, dz, d); pan.connect(N.out);
    for (const [at, f, f1, dur] of song) au.tone({ f: f * 1000 * tune, f1: f1 * 1000 * tune, dur, gain, attack: 0.02, at, dest: pan });
  }

  function tick(dt) {
    const p = cam.position, night = ctx.U.uNight.value, t = ctx.time, h = ctx.clock.hour;
    if ((p.x - gx) ** 2 + (p.z - gz) ** 2 > 225) {   // trees within 45 m, counted again every 15 m: 8 or more is a grove
      gx = p.x; gz = p.z; green = 0;
      if (T) for (let i = 0; i < T.count && green < 8; i++) if ((T.x[i] - p.x) ** 2 + (T.z[i] - p.z) ** 2 < 2025) green++;
      green /= 8;
    }
    const up = p.y - ctx.heightAt(p.x, p.z), low = 1 - smooth(30, 160, up);   // sounds of the ground fade as you climb
    set(N.out.gain, ctx.inside ? 0 : ctx.state === 'pause' ? 0.4 : 1, 0.25);
    const gust = 0.5 + 0.3 * Math.sin(t * 0.31) + 0.2 * Math.sin(t * 0.83 + 2);
    set(N.wind.g, LEVEL.wind * (0.4 + 0.6 * gust) * (1 + smooth(5, 60, up)), 1); set(N.gust.frequency, 280 + 240 * gust, 1);
    const m = motorway(), busy = ctx.quality.traffic ? 0.75 + 0.25 * Math.cos(((h - 14) / 24) * TAU) : 0;
    set(N.roar.g, LEVEL.roar * busy * Math.max(0, 1 - Math.max(0, m.d - 25) / 225) ** 2 * low); set(N.roar.p, panOf(m.dx, m.dz, m.d) * smooth(20, 80, m.d));
    if (night > 0.4) N.crickets ||= N.addCrickets();
    if (N.crickets) set(N.crickets.g, LEVEL.crickets * smooth(0.4, 1, night) * (0.3 + 0.7 * green) * low, 1);
    const people = Math.min(1, Math.max(0, (ctx.characters?.near || 0) - 2) / 14);
    if (people > 0) N.murmur ||= N.addMurmur();
    if (N.murmur) set(N.murmur.g, LEVEL.murmur * Math.sqrt(people), 1);
    const live = ctx.state === 'pause' ? 0 : 1, c = nearest(ctx.npcs?.traffic?.list, false);
    set(N.car.g, c.d < 70 ? (live * LEVEL.car * Math.min(1, c.v / 11) * (1 - c.d / 70)) / (1 + (c.d / 8) ** 2) : 0, 0.12);
    if (c.d < 70) set(N.car.p, panOf(c.dx, c.dz, c.d), 0.12);
    const b = nearest(ctx.stingers?.buses, true);
    set(N.bus.g, b.d < 90 ? (live * LEVEL.bus * (0.55 + 0.45 * Math.min(1, b.v / 9)) * (1 - b.d / 90)) / (1 + (b.d / 12) ** 2) : 0, 0.12);
    if (b.d < 90) set(N.bus.p, panOf(b.dx, b.dz, b.d), 0.12);
    if ((birdT -= dt) <= 0) {                 // every 3-9 s in a grove by day, twice as often at dawn, seldom among few trees
      birdT = (3 + 6 * Math.random()) * (h > 6.5 && h < 9 ? 0.5 : 1) / Math.max(0.35, green);
      if (T && night < 0.3 && live && !ctx.inside && up < 60) sing();
    }
  }

  return {
    update(dt) {
      if (!au.ac || au.ac.state !== 'running') return;
      if (!N) { build(au.ac); return; }
      tickT += dt;
      if (tickT < 0.1) return;
      tick(tickT); tickT = 0;
    },
  };
}
