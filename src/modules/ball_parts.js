// What Rooftop hoops (hoops.js) and the basketball games (basketball_stage.js, basketball_game.js) share: the ball, its sounds and the ring of the meter.
export const BALL_R = 0.12, BALL_COLOR = '#C4622A';
/** The leather with its black seams; the colour comes with the instance. */
export const ballGeometry = (THREE) => new THREE.IcosahedronGeometry(BALL_R, 4);
export const ballMaterial = (look) => look.litMaterial({
  vertexPars: 'varying vec3 vO;', vertexMain: 'vO = position;', fragmentPars: 'varying vec3 vO;',
  fragmentMain: `
    vec3 o = normalize(vO);
    float seam = min(min(abs(o.x), abs(o.y)), min(abs(length(o - vec3(0.0, 0.0, 1.25)) - 0.95), abs(length(o + vec3(0.0, 0.0, 1.25)) - 0.95)));
    albedo = mix(vColor, vec3(0.03), 1.0 - smoothstep(0.02, 0.05, seam));`,
});

/** Sounds: on the rim, on the floor or the board (k: how hard), through the net. dest: where to, or the speakers. */
export const ballSounds = (audio, dest) => ({
  clank() { const d = dest?.(); audio.tone({ type: 'triangle', f: 420, f1: 300, dur: 0.18, gain: 0.12, attack: 0.002, dest: d }); audio.tone({ type: 'sine', f: 1130, dur: 0.25, gain: 0.03, attack: 0.002, dest: d }); },
  thud(k) { audio.tone({ type: 'sine', f: 150, f1: 70, dur: 0.1, gain: 0.16 * k, attack: 0.003, dest: dest?.() }); },
  net() { audio.noise({ dur: 0.22, gain: 0.13, filter: 'bandpass', f: 3200, f1: 1400, q: 0.8, attack: 0.01, dest: dest?.() }); },
});

/** The ring one lets go on: `arcs(mid, half)` sets the green arc and the amber on both sides (shares of the ring), `fill(p)` how full it is. */
export function meterRing() {
  if (!document.getElementById('rb-hoop-css')) {
    const css = document.createElement('style');
    css.id = 'rb-hoop-css';
    css.textContent = `.rb-hoop { position: absolute; left: 0; top: 0; width: 96px; height: 96px; margin: -48px 0 0 -48px; pointer-events: none; }
.rb-hoop[hidden] { display: none; }
.rb-root:not([data-state="play"]) .rb-hoop { visibility: hidden; }
.rb-hoop svg { width: 100%; height: 100%; transform: rotate(-90deg); fill: none; stroke-width: 9; }
.rb-hoop .bg { stroke: rgba(0,32,60,.85); stroke-width: 15; } .rb-hoop .a { stroke: #E0A030; } .rb-hoop .g { stroke: #35C46F; stroke-width: 13; } .rb-hoop .f { stroke: #fff; stroke-width: 5; }
.rb-hoop div { position: absolute; left: 50%; top: 102px; transform: translateX(-50%); padding: 4px 10px; white-space: nowrap; text-align: center; font: 600 14px/1.3 var(--rb-font, ui-monospace, monospace); color: #fff;
  background: rgba(0,32,60,.9); border: 1px solid #B3A369; }`;
    document.head.appendChild(css);
  }
  const el = document.createElement('div');
  el.className = 'rb-hoop'; el.hidden = true;
  el.innerHTML = `<svg viewBox="0 0 100 100">${['bg', 'a', 'g', 'f'].map((k) => `<circle class="${k}" cx="50" cy="50" r="41" pathLength="1"/>`).join('')}</svg><div role="status"></div>`;
  (document.querySelector('.rb-root') || document.body).appendChild(el);
  const [amber, green, fill] = ['a', 'g', 'f'].map((k) => el.querySelector(`.${k}`)), arc = (c, mid, half) => c.setAttribute('stroke-dasharray', `0 ${mid - half} ${half * 2} 1`);
  return { el, text: el.querySelector('div'), arcs(mid, half) { arc(amber, mid, half * 2); arc(green, mid, half); }, fill(p) { fill.setAttribute('stroke-dasharray', p > 0 ? `${p} 1` : '0 1'); } };
}
