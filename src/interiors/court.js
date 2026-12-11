// The looks of the two basketball halls (bowl.js): the court's floor and the canvas of the boards and ribbons. Everything else wears the
// stadium's materials (stadium_look.js), so a visit costs one new GL program. Plain block letters and team colours, no marks.
import * as THREE from 'three';
import { COURT } from './bowl_plan.js';

const font = (g, px, w = 800) => { g.font = `${w} ${px}px "Helvetica Neue", Arial, system-ui, sans-serif`; };
// Text in the middle of (x, y), squeezed into w
const text = (g, s, x, y, px, col, w = 1e4, weight = 800) => { font(g, px, weight); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y + px * 0.04, w); };

// ---------------------------------------------------------------- the floor. aK carries (0, x, z) of the room
const f = (v) => v.toFixed(4);
const FLOOR = /* glsl */ `
  vec2 q = vK.yz, a = abs(q), fw = fwidth(q); float px = max(fw.x, fw.y), near = clamp(1.4 - px * 22.0, 0.0, 1.0);
  const float X = ${f(COURT.x)}, Z = ${f(COURT.z)}, RIM = ${f(COURT.rim)}, FT = ${f(COURT.ft)}, H = 0.0255;
  // the wood: boards of 57 mm along the court, in panels of 1.2 x 2.4 m
  float bd = floor(q.y / 0.0572), h = hash2(vec2(bd, floor(q.x / 1.1 + 7.0 * hash2(vec2(bd, 5.0)))));
  vec3 wood = uWood * (0.95 + 0.05 * hash2(floor(q / vec2(2.44, 1.22))) + near * (0.16 * h - 0.08) + 0.05 * (vnoise(vec2(q.x * 1.5, q.y * 24.0)) - 0.5));
  wood *= 1.0 - 0.22 * near * ln(per(q.y, 0.0572), 0.0012, fw.y);
  float bend = RIM - sqrt(uLine.x * uLine.x - uLine.y * uLine.y), three = a.x > bend ? a.y - uLine.y : length(a - vec2(RIM, 0.0)) - uLine.x;
  float o = max(a.x - X, a.y - Z), in_ = 1.0 - smoothstep(-px, px, o), lane = max(FT - a.x, a.y - uLine.z);
  wood = mix(wood, wood * uArc, in_ * (1.0 - smoothstep(-px, px, three)));
  wood = mix(wood, uLane * (0.92 + 0.16 * near * h), in_ * (1.0 - smoothstep(-px, px, lane)));
  float b = X - a.x, w = ln(three, H, px) + ln(a.x, H, fw.x);
  w = max(w, ln(lane, H, px));
  float c = length(a - vec2(FT, 0.0)) - ${f(COURT.circle)};                                              // free-throw circle: broken inside the NBA lane
  w = max(w, ln(c, H, px) * (a.x < FT ? 1.0 : uLine.w * step(0.5, fract(atan(a.y, a.x - FT) * 6.0))));
  w = max(w, ln(length(a) - ${f(COURT.circle)}, H, px));
  w = max(w, a.x < RIM ? ln(length(a - vec2(RIM, 0.0)) - ${f(COURT.small)}, H, px) : ln(a.y - ${f(COURT.small)}, H, fw.y) * step(a.x, ${f(COURT.board)}));
  w = max(w, step(abs(a.y - uLine.z - 0.1), 0.1) * max(ln(b - 2.28, 0.15, fw.x), max(ln(b - 3.35, H, fw.x), max(ln(b - 4.27, H, fw.x), ln(b - 5.18, H, fw.x)))));
  w *= in_; w = max(w, ln(o - H, H, px));
  albedo = mix(wood, uBorder * (0.9 + 0.2 * near * h), smoothstep(-px, px, o - 0.05));
  albedo = mix(albedo, vec3(0.80, 0.80, 0.76), w * 0.95);
  // letters: along both ends and one side in the border, and in the middle. They are read from the court, looking out
  // The size of the picture is worked out by hand (g, k): three texts meet here, and a jump from one to the next draws dashes.
  vec4 t = vec4(0.0); float s = sign(q.x); vec2 g = dFdx(q), k = dFdy(q), z;
  if (a.x > X) { z = vec2(s / uEnd.x, s * 0.25 / uEnd.z); t = textureGrad(uText, vec2(0.5 + s * q.y / uEnd.x, (s > 0.0 ? 0.75 : 0.5) + 0.25 * clamp((a.x - X - uEnd.y) / uEnd.z, 0.0, 1.0)), g.yx * z, k.yx * z); }
  else if (q.y > Z) { z = vec2(-1.0 / uSide.x, 0.25 / uSide.z); t = textureGrad(uText, vec2(0.5 - q.x / uSide.x, 0.25 + 0.25 * clamp((q.y - Z - uSide.y) / uSide.z, 0.0, 1.0)), g * z, k * z); }
  else if (a.y < 1.3) { z = vec2(1.0 / uMid, -0.25 / 2.6); t = textureGrad(uText, vec2(0.5 + q.x / uMid, 0.25 * (0.5 - q.y / 2.6)), g * z, k * z); }
  albedo = mix(albedo, t.rgb / max(t.a, 0.02), t.a);
  // varnish: the hall mirrored, as a box: dark stands, the light of the concourse, the ribbon, the lamps over the sides, the board and
  // the lamps overhead. t is the height at which the mirrored ray meets it.
  vec3 v = vWorld - uCamPos; vec2 d = vec2(v.x * uTurn.x - v.z * uTurn.y, v.x * uTurn.y + v.z * uTurn.x) / max(0.02, -v.y);
  d += (0.03 * (vnoise(q * vec2(0.9, 5.0)) - 0.5) + 0.02 * near * (h - 0.5)) * (1.0 + length(d) * 0.35);
  float cosv = -normalize(v).y, gl = 0.03 + 0.62 * pow(1.0 - cosv, 4.0);
  vec2 e = (uHall.xy * sign(d) - q) / (d + sign(d) * 1e-4); float t1 = min(e.x, e.y); vec3 m = vec3(0.012, 0.013, 0.017);
  #define BAND(y, w) smoothstep(w, w * 0.3, abs(t1 - (y)))
  if (t1 < uHall.w) {
    m += vec3(0.5, 0.38, 0.22) * 0.7 * BAND(uHall.z - 1.7, 0.9) + uGlow * BAND(uHall.z, 0.6);
    if (e.y < e.x) m += vec3(1.0, 0.95, 0.85) * uLamp.x * BAND(uHall.z + 5.0, 0.7) * smoothstep(2.9, 0.4, per(q.x + d.x * t1, 6.0));
  } else { vec2 p = q + d * uHall.w; m += vec3(1.0, 0.97, 0.9) * uLamp.y * smoothstep(1.2, 0.3, length(vec2(per(p.x, 6.0), abs(abs(abs(p.y) - 13.5) - 6.7)))) * step(abs(p.x), 30.0); }
  k = abs(q + d * 13.0); m = mix(m, uGlow * 0.6, smoothstep(6.4, 5.6, max(k.x, k.y)));
  emissive = gl * m; albedo *= 1.0 - gl * 0.6;
`;

// P: the plan (lines, wood), look: { wood, arc, lane, border, end: [+x, -x], side, mid, letters, fill, edge, glow (the ribbon's light), hall: [half length, half width, ribbon's height, lamps' height], lamps: [over the sides, overhead] }
export function courtMaterial(ctx, P, look) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.premultiplyAlpha = true;
  const line = (s, y, col) => text(g, s, 512, y, 128, col, 1000, 900);
  line(look.end[0], 64, look.letters); line(look.end[1], 192, look.letters); line(look.side, 320, look.letters);
  font(g, 128, 900); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = look.edge; g.strokeText(look.mid, 512, 453, 960); g.lineWidth = 5; g.strokeStyle = '#F2F2EE'; g.strokeText(look.mid, 512, 453, 960); text(g, look.mid, 512, 448, 128, look.fill, 960, 900);
  const V = (...a) => ({ value: a.length === 2 ? new THREE.Vector2(...a) : a.length === 3 ? new THREE.Vector3(...a) : new THREE.Vector4(...a) }), v = ctx.look.linV, rot = P.frame.rot;
  return ctx.look.litMaterial({
    vertexColors: true, vertexPars: 'attribute vec4 aK; varying vec4 vK;', vertexMain: 'vK = aK;', fragmentMain: FLOOR,
    fragmentPars: `varying vec4 vK; uniform sampler2D uText; uniform vec3 uWood, uArc, uLane, uBorder, uGlow, uEnd, uSide; uniform vec4 uLine, uHall; uniform vec2 uTurn, uLamp; uniform float uMid;
      float ln(float d, float h, float p) { return clamp((h - abs(d)) / max(p, 1e-4) + 0.5, 0.0, 1.0) * min(1.0, 2.0 * h / max(p, 1e-4)); }
      float per(float x, float s) { return abs(fract(x / s + 0.5) - 0.5) * s; }`,
    uniforms: { uText: { value: tex }, uWood: { value: v(look.wood) }, uArc: V(...look.arc), uLane: { value: v(look.lane) }, uBorder: { value: v(look.border) }, uGlow: { value: v(look.glow) },
      uLine: V(P.three, P.side, P.lane, look.dashes ? 1 : 0), uEnd: V(14.4, 0.5, 1.8), uSide: V(15.5, 0.45, 1.94), uMid: { value: look.midW }, uLamp: V(...look.lamps), uHall: V(...look.hall), uTurn: V(Math.cos(rot), Math.sin(rot)) },
  });
}

// ---------------------------------------------------------------- the boards' canvas, 1024 x 512, redrawn only when something on it changes.
// Places [x, y, w, h]. uv(p) gives the corners for a K.SCREEN wall (its shader reads a part of the stadium's canvas: undone here).
export const PIC = { main: [0, 0, 640, 408], low: [0, 272, 640, 136], wide: [640, 0, 384, 126], under: [640, 126, 256, 256], clock: [896, 126, 128, 128], comb: [896, 254, 64, 128], ribbon: [0, 410, 1024, 34], led: [0, 448, 1024, 64] };
export const uv = ([x, y, w, h], u0 = 0, u1 = 1) => [u0, 0, u1, 1].map((t, i) => (i & 1 ? 1 - (0.4218 - 1 + (y + (1 - t) * h) / 512) / 0.375 : ((x + t * w) / 1024 - 0.715) / 0.28));

// look: { back, hot (colour), rest: [line 1, line 2], words: [...], honey }
export function makeBoards(look, ctx) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 4;
  const W = '#F4F2EC', box = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const hex = (x, y, r, col, lw) => { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + r * Math.cos(i * Math.PI / 3), y + r * Math.sin(i * Math.PI / 3)); g.closePath(); g.lineWidth = lw; g.strokeStyle = col; g.stroke(); };
  // a dark field with our own pattern: a honeycomb, or slanted stripes
  const field = ([x, y, w, h], r) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const s = g.createLinearGradient(x, y, x, y + h); s.addColorStop(0, look.back[0]); s.addColorStop(1, look.back[1]); g.fillStyle = s; g.fillRect(x, y, w, h); g.globalAlpha = 0.5;
    if (look.honey) for (let i = 0; i * r * 1.5 < w + r; i++) for (let j = 0; j * r * 1.732 < h + r; j++) { if ((i * 7 + j * 13) % 5 < 3) hex(x + i * r * 1.5, y + (j + (i & 1) / 2) * r * 1.732, r * 0.86, look.hot, r * 0.1); }
    else { g.fillStyle = look.hot; for (let i = -h; i < w; i += r * 3) { g.beginPath(); g.moveTo(x + i, y + h); g.lineTo(x + i + h, y); g.lineTo(x + i + h + r * 0.35, y); g.lineTo(x + i + r * 0.35, y + h); g.fill(); } }
    g.restore();
  };
  // what stands on a board: rows of words, or the match
  function rest([x, y, w, h], t, k = 1) {
    field([x, y, w, h], 44 * k); const m = x + w / 2;
    box(x, y + h * 0.17, w, h * 0.5, 'rgba(6,8,14,.72)');
    text(g, look.rest[0], m, y + h * 0.31, h * 0.22, W, w * 0.9, 900); text(g, look.rest[1], m, y + h * 0.53, h * 0.2, look.hot, w * 0.9, 900);
    box(x, y + h * 0.8, w, h * 0.2, 'rgba(6,8,14,.9)'); text(g, t, m, y + h * 0.9, h * 0.15, W);
  }
  function match([x, y, w, h], s) {
    field([x, y, w, h], 44); box(x, y, w, h, 'rgba(6,8,14,.6)');
    s.colors.forEach((col, i) => { const X = x + w * (i ? 0.52 : 0.02), m = X + w * 0.23; box(X, y + h * 0.04, w * 0.46, h * 0.16, col); box(X, y + h * 0.2, w * 0.46, h * 0.43, 'rgba(6,8,14,.85)'); text(g, i ? s.away : s.home, m, y + h * 0.12, h * 0.1, W, w * 0.43); text(g, String(s.score[i]), m, y + h * 0.42, h * 0.4, W); });
    box(x, y + h * 0.66, w, h * 0.34, 'rgba(6,8,14,.92)');
    if (s.note) text(g, s.note, x + w / 2, y + h * 0.83, h * 0.2, look.hot, w * 0.94);
    else { text(g, s.period, x + w * 0.2, y + h * 0.84, h * 0.14, W); text(g, s.clock, x + w * 0.5, y + h * 0.84, h * 0.26, W); text(g, s.shot == null ? '' : String(s.shot), x + w * 0.82, y + h * 0.84, h * 0.22, '#FF4B33'); }
  }
  let state = null, last = '';
  function draw() {
    const h = Math.floor((ctx.clock?.hour ?? 19.5) * 12) / 12, time = `${Math.floor(h + 11) % 12 + 1}:${String(Math.round(h % 1 * 60)).padStart(2, '0')} ${h % 24 < 12 ? 'AM' : 'PM'}`, key = state ? JSON.stringify(state) : time;
    if (key === last) return; last = key;
    const s = state;
    if (s) { match(PIC.main, s); match(PIC.wide, s); } else { rest(PIC.main, time); rest(PIC.wide, time, 0.4); }
    { const [x, y, w] = PIC.under; field(PIC.under, 30); box(x, y + 92, w, 72, 'rgba(6,8,14,.75)'); text(g, look.mid, x + w / 2, y + 128, 62, look.hot, w * 0.9, 900); }
    { const [x, y, w, h] = PIC.comb; box(x, y, w, h, '#0B0C10'); for (const [a, b, r, l] of [[32, 30, 18, 6], [14, 62, 12, 3], [46, 66, 15, 5], [22, 96, 17, 6], [52, 104, 8, 3], [8, 10, 9, 3], [54, 12, 8, 3]]) hex(x + a, y + b, r, look.hot, l); }
    { const [x, y, w, h] = PIC.clock; box(x, y, w, h, '#0A0A0C'); text(g, s ? s.clock : time.replace(/ .*/, ''), x + 64, y + 38, 44, '#F5C518', 116); text(g, s?.shot != null ? String(s.shot) : s ? '' : '24', x + 64, y + 92, 58, '#FF3B26'); }
    const words = s ? [s.home, s.note || `${s.short[0]} ${s.score[0]}   ${s.period} ${s.clock}   ${s.short[1]} ${s.score[1]}`, s.away] : look.words;
    for (const [p, col] of [[PIC.ribbon, look.ribbon], [PIC.led, look.led]]) { const [x, y, w, h] = p; box(x, y - 2, w, h + 4, col); words.forEach((t, i) => text(g, t, x + (i + 0.5) * w / words.length, y + h / 2, h * 0.66, i % 2 ? look.hot : W, w / words.length - 20)); }
    tex.needsUpdate = true;
  }
  return { tex, draw, show(s) { state = s; draw(); } };
}
