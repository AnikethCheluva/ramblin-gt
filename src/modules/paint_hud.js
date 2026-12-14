// Last Jacket Standing: the HUD, all DOM. Navy plates, white mono text, tier colours as thin borders.
//   top right (under the minimap): who is left, the Overspray line, the kill feed
//   bottom middle: the HEALTH bar (green to red) with the COAT bar under it, three slot cards, what is being used
//   top left: squadmates. Middle: the crosshair, hit ticks, damage numbers, the scope.
import * as THREE from 'three';
import { TIER_HEX } from './paint_rules.js';

/** Text for innerHTML: player names come from other people. */
/** Health 0..100 as a colour: green, through yellow, to red. */
export const hpHex = (v) => `hsl(${Math.round(Math.max(0, Math.min(100, v)) * 1.2)} 75% 48%)`;
export const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const CSS = `
.pb-hud { position: fixed; inset: 0; pointer-events: none; z-index: 5; font: 600 13px/1.25 'RB Mono', ui-monospace, monospace; color: #F2F2EE; text-shadow: 0 1px 2px #0008; }
.pb-hud .pl { background: #0E2240d9; border-radius: 6px; padding: 5px 8px; }
.pb-tr { position: absolute; right: 12px; top: 226px; width: 230px; display: flex; flex-direction: column; gap: 4px; align-items: flex-end; }
.pb-left { font-size: 15px; letter-spacing: .04em; }
.pb-spray.out { color: #FF9A4A; }
.pb-feed div { background: #0E2240b0; border-radius: 4px; padding: 2px 6px; margin-top: 2px; font-size: 12px; }
.pb-feed i { color: #9EA3A8; font-style: normal; font-size: 10px; }
.pb-bm { position: absolute; left: 50%; bottom: 96px; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 5px; }
.pb-bars { width: 260px; }
.pb-bars small { display: flex; justify-content: space-between; font-size: 10px; letter-spacing: .08em; margin-top: 2px; }
.pb-bars small i { font-style: normal; opacity: .75; } .pb-bars .coat { color: #EAAA00; }
.pb-bars .pb-hp { height: 12px; } .pb-bars .pb-hp b { transition: width .15s, background-color .3s; }
body.pb-on .rb-hotbar { visibility: hidden; }
body.pb-on .rb-prompt.show { display: none; }   /* a station's door or a train: in the [E] line (paint_game.js drawHud) */
body.pb-on .rb-root:not(.rb-touchui) .rb-toasts { bottom: calc(270px + var(--sab, 0px)); }   /* above the bars, cards and the [E] line */
.pb-bar { height: 7px; background: #0008; border-radius: 3px; overflow: hidden; margin-top: 3px; }
.pb-bar b { display: block; height: 100%; width: 0; transition: width .15s; }
.pb-cards { display: flex; gap: 6px; }
.pb-card { min-width: 76px; text-align: center; border: 2px solid #ffffff30; border-radius: 6px; background: #0E2240d9; padding: 3px 6px; font-size: 11px; }
.pb-card.sel { box-shadow: 0 0 0 2px #F2F2EE; }
.pb-card b { display: block; font-size: 13px; }
.pb-card i { float: left; margin: -1px 0 -4px -2px; font-style: normal; font-size: 9px; opacity: .6; }
.pb-use { min-width: 160px; text-align: center; }
.pb-tl { position: absolute; left: 12px; top: 256px; display: flex; flex-direction: column; gap: 4px; width: 170px; }
.pb-tl .pl > .pb-bar { height: 6px; } .pb-tl .pl > .pb-bar + .pb-bar { height: 3px; margin-top: 2px; }
.pb-tl .down { animation: pbBlink .6s infinite alternate; }
@keyframes pbBlink { to { opacity: .35; } }
.pb-x { position: absolute; left: 50%; top: 50%; width: 22px; height: 22px; margin: -11px; }
.pb-x svg { width: 100%; height: 100%; overflow: visible; }
.pb-tick { position: absolute; left: 50%; top: 50%; width: 30px; height: 30px; margin: -15px; border: 2px solid #fff; transform: rotate(45deg) scale(.6); opacity: 0; }
.pb-num { position: absolute; font-weight: 800; font-size: 15px; transform: translate(-50%, -50%); opacity: 0; }
.pb-scope { position: absolute; inset: 0; background: radial-gradient(circle at 50% 50%, transparent 0 34vmin, #000 34.4vmin); }
.pb-scope::after { content: ''; position: absolute; left: 50%; top: 50%; width: 68vmin; height: 68vmin; transform: translate(-50%, -50%); background: linear-gradient(#0009, #0009) center/100% 1px no-repeat, linear-gradient(#0009, #0009) center/1px 100% no-repeat; }
.pb-edge { position: absolute; inset: 0; opacity: 0; }
.pb-lfire { position: absolute; left: calc(14px + env(safe-area-inset-left)); top: 50%; width: 76px; height: 76px; border-radius: 50%; border: 2px solid #B3A369; background: #0E2240b8;
  color: #fff; font: 700 13px/76px 'RB Mono', ui-monospace, monospace; text-align: center; pointer-events: auto; touch-action: none; user-select: none; -webkit-user-select: none; }
.pb-lfire.on { background: #EAAA00d0; color: #0E2240; }
.pb-lbl { position: absolute; left: 0; top: 0; background: #0E2240d0; border-left: 3px solid #fff; border-radius: 4px; padding: 2px 7px; font-size: 12px; white-space: nowrap; }   /* (no display: none here: show() sets display '') */
.pb-mid { position: absolute; left: 50%; top: 32%; transform: translateX(-50%); text-align: center; font-size: 15px; }   /* under the game's arrival and countdown banners */
@media (max-width: 700px), (max-height: 520px) {
  .pb-tr { top: 150px; width: 180px; } .pb-bars { width: 200px; } .pb-card { min-width: 58px; font-size: 10px; } .pb-tl { top: 106px; width: 130px; font-size: 11px; }   /* under the speed plate */
  .pb-mid { top: 40%; font-size: 13px; width: 78vw; } .pb-feed div { font-size: 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 180px; }
  .pb-bm { bottom: 50px; left: 8px; transform: none; align-items: flex-start; }   /* under the touch stick */
}
@media (orientation: landscape) and (max-height: 520px) {   /* the left side is the stick and the squadmates: no left FIRE, HEALTH and the cards go under the middle */
  .pb-lfire { display: none !important; } .pb-bm { left: 50%; bottom: 8px; transform: translateX(-50%); align-items: center; }
}
@media (max-width: 760px) and (orientation: portrait) {   /* the top is full (squadmates, who is left, the Overspray, the feed): big words go under */
  body.pb-on .rb-touchui .rb-banner { top: calc(50% + 30px); left: 96px; right: 96px; }   /* the crosshair, clear of the left FIRE */
  body.pb-on .rb-touchui .rb-toasts { top: auto !important; bottom: 160px !important; left: 8px; right: auto; max-width: calc(100vw - 166px); align-items: flex-start; gap: 4px; }   /* just over the HEALTH bar, left of AIM and RELOAD (!important: ui.js would move them under the banner, onto the buttons) */
}
@media (max-width: 380px) and (orientation: portrait) {
  body.pb-on .rb-touchui .rb-bn-s { display: none; }   /* the line under the big words would wrap down over HEALTH, AIM and RELOAD; the words stay left of RELOAD */
  body.pb-on .rb-touchui .rb-banner { right: 136px; } body.pb-on .rb-touchui .rb-bn-t { padding: 3px 8px; font-size: 12px; letter-spacing: .04em; }
}`;

export function createHud(ctx) {
  const D = document, el = (tag, cls, parent, html) => { const e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; parent?.append(e); return e; };
  if (!D.getElementById('pb-css')) { const s = el('style'); s.id = 'pb-css'; s.textContent = CSS; D.head.append(s); }
  const root = el('div', 'pb-hud', D.body);
  root.hidden = true;
  const lbls = [0, 1, 2].map(() => el('div', 'pb-lbl', root));   // first: the plates draw over names of things
  const tr = el('div', 'pb-tr', root), left = el('div', 'pl pb-left', tr), spray = el('div', 'pl pb-spray', tr), feed = el('div', 'pb-feed', tr);
  const bm = el('div', 'pb-bm', root), use = el('div', 'pl pb-use', bm), bars = el('div', 'pl pb-bars', bm), cards = el('div', 'pb-cards', bm);
  // health on top, the coat (Poncho, Lab Coat: takes paint first) a thin gold bar of its own under it
  const hpL = el('small', '', bars, '<span>HEALTH</span><i></i>'), hpB = el('b', '', el('div', 'pb-bar pb-hp', bars));
  const coatL = el('small', 'coat', bars, '<span>COAT</span><i></i>'), coatB = el('b', '', el('div', 'pb-bar', bars));
  coatB.style.background = '#EAAA00';
  const card = [0, 1, 2].map(() => el('div', 'pb-card', cards));
  // phones: a tap on a card is its slot key (touch buttons without a place of their own in ui.js all stack in one corner)
  if (ctx.isTouch) { cards.style.pointerEvents = 'auto'; card.forEach((c, i) => c.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); ctx.input.press(`slot${i + 1}`); })); }
  const tl = el('div', 'pb-tl', root), mid = el('div', 'pl pb-mid', root);
  const scope = el('div', 'pb-scope', root), edge = el('div', 'pb-edge', root);
  const x = el('div', 'pb-x', root, '<svg viewBox="-12 -12 24 24"><polygon fill="none" stroke="#F2F2EE" stroke-width="1.6" points="0,-6 5.2,-3 5.2,3 0,6 -5.2,3 -5.2,-3"/><circle r="1" fill="#F2F2EE"/></svg>');
  const poly = x.querySelector('polygon'), tick = el('div', 'pb-tick', root);
  const nums = Array.from({ length: ctx.lean ? 4 : 8 }, () => el('div', 'pb-num', root));
  // phones: a FIRE for the left thumb, so the right one can aim while firing (held while down; tap: one shot)
  const fire = { held: false, tap: false }, lfire = el('div', 'pb-lfire', root, 'FIRE');
  if (ctx.isTouch) {
    const up = () => { fire.held = false; lfire.classList.remove('on'); };
    lfire.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fire.held = fire.tap = true; lfire.classList.add('on'); lfire.setPointerCapture?.(e.pointerId); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) lfire.addEventListener(t, up);
  }
  let ni = 0;
  const lines = [];
  const v = new THREE.Vector3();
  const txt = (e, s) => { if (e._t !== s) { e._t = s; e.innerHTML = s; } };
  const show = (e, on) => { if (e._on !== on) { e._on = on; e.style.display = on ? '' : 'none'; } };
  show(scope, false); show(lfire, false); lbls.forEach((e) => show(e, false));

  return {
    root, fire,
    show(on) { root.hidden = !on; D.body.classList.toggle('pb-on', on); if (!on) { lines.length = 0; feed.textContent = ''; } },
    /** h: { left, tags, spray: { text, out }, clean (health 0..100), coat, cards: [{ name, tier, ammo, sel }], use, mates: [{ name, clean, coat, down }], mid, spread, scope, cross } */
    set(h) {
      txt(left, `${h.left} LEFT · ${h.tags} TAG${h.tags === 1 ? '' : 'S'}`);
      txt(spray, h.spray.text); spray.classList.toggle('out', !!h.spray.out);
      hpB.style.width = `${h.clean}%`; hpB.style.background = hpHex(h.clean); coatB.style.width = `${h.coat}%`;
      txt(hpL.lastChild, String(h.clean)); txt(coatL.lastChild, String(h.coat));
      show(bars, h.clean != null && !h.spectate); show(cards, !!h.cards && !h.spectate);
      if (h.cards) h.cards.forEach((c, i) => {
        txt(card[i], `${ctx.isTouch ? '' : `<i>${['1', '2', 'Tab'][i]}</i>`}${c ? `<b>${c.name}</b>${c.ammo}` : '<b>—</b>empty'}`);
        card[i].style.borderColor = c && c.tier != null ? TIER_HEX[c.tier] : '#ffffff30';
        card[i].classList.toggle('sel', !!c?.sel);
      });
      show(use, !!h.use); if (h.use) txt(use, h.use);
      txt(tl, (h.mates || []).map((m) => `<div class="pl${m.down ? ' down' : ''}">${esc(m.name)}${m.down ? ' · SPLATTED' : m.out ? ' · out' : ''}<div class="pb-bar"><b style="width:${m.clean}%;background:${hpHex(m.clean)}"></b></div><div class="pb-bar"><b style="width:${m.coat}%;background:#EAAA00"></b></div></div>`).join(''));
      show(mid, !!h.mid); if (h.mid) txt(mid, h.mid);
      show(x, !!h.cross && !h.scope); show(scope, !!h.scope);
      show(lfire, ctx.isTouch && !!h.lfire); if (!h.lfire) { fire.held = false; lfire.classList.remove('on'); }
      if (h.cross) { const k = 1 + Math.min(3, h.spread || 0); poly.setAttribute('transform', `scale(${k.toFixed(2)})`); }
    },
    feed(html) {
      const d = el('div', '', null, html);
      feed.prepend(d); lines.push(d);
      while (feed.children.length > 4) feed.lastChild.remove();
      setTimeout(() => d.remove(), 6000);
    },
    tick(coat) { tick.style.borderColor = coat ? '#EAAA00' : '#FFFFFF'; tick.animate([{ opacity: 1, transform: 'rotate(45deg) scale(.5)' }, { opacity: 0, transform: 'rotate(45deg) scale(.8)' }], { duration: 220 }); },
    num(px, py, pz, n, coat) {
      v.set(px, py, pz).project(ctx.camera);
      if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return;
      const e = nums[ni = (ni + 1) % nums.length];
      e.textContent = String(Math.round(n)); e.style.color = coat ? '#EAAA00' : '#FFFFFF';
      e.style.left = `${(v.x * 0.5 + 0.5) * innerWidth}px`; e.style.top = `${(0.5 - v.y * 0.5) * innerHeight}px`;
      e.animate([{ opacity: 1, transform: 'translate(-50%, -50%)' }, { opacity: 0, transform: 'translate(-50%, -190%)' }], { duration: 800 });
    },
    /** names over things near: [{ x, y, z, text, hex }] or null; every frame */
    labels(list) {
      const cam = ctx.camera;
      lbls.forEach((e, i) => {
        const L = list?.[i];
        if (L) v.set(L.x, L.y, L.z).applyMatrix4(cam.matrixWorldInverse);
        if (!L || v.z > -0.5) { show(e, false); return; }   // (behind the camera: view z >= 0)
        const d = -v.z;
        v.applyMatrix4(cam.projectionMatrix);
        txt(e, esc(L.text)); e.style.borderLeftColor = L.hex;
        e.style.transform = `translate(${((v.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((0.5 - v.y * 0.5) * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
        e.style.opacity = String(Math.max(0.25, Math.min(1, 1.6 - d / 8)));
        show(e, true);
      });
    },
    edge(angle) {   // paint from this side of the screen (radians, 0 ahead, clockwise)
      const xs = 50 + Math.sin(angle) * 60, ys = 50 - Math.cos(angle) * 60;
      edge.style.background = `radial-gradient(circle at ${xs}% ${ys}%, #FF5DA2aa, transparent 38%)`;
      edge.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700 });
    },
    dispose() { root.remove(); },
  };
}
