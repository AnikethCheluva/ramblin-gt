// One arbiter for "press Q" interactions so prompts never fight.
//   ctx.interact.add({ id, pos: Vector3 (live reference is fine), r: metres, label, when?: (ctx) => bool, use: (ctx) => void, out?, beam?, room?, beamAt? })
//   out: true = this gets you off what you ride (touch: the EXIT button, no prompt)
//   beam: a colour of modules/beams.js: a short beam of light stands there
//   ctx.interact.remove(id)
//   ctx.interact.skip(): this frame's press was used by something else (a round's own E), so nothing here runs on it
export function createInteract(ctx) {
  const items = new Map();
  let current = null, skipF = -1;
  return {
    add(it) { items.set(it.id, it); return it; },
    remove(id) { items.delete(id); if (current && current.id === id) { current = null; ctx.ui.prompt(null); } },
    get current() { return current; },
    skip() { skipF = ctx.frame; },
    items: () => items.values(),
    update() {
      let best = null;
      if (ctx.state === 'play') {
        const p = ctx.avatar.pos;
        let bd = Infinity;
        for (const it of items.values()) {
          if (it.when && !it.when(ctx)) continue;
          const dx = it.pos.x - p.x, dz = it.pos.z - p.z, dy = (it.pos.y ?? p.y) - p.y;
          const d2 = dx * dx + dz * dz + dy * dy * 0.25;
          if (d2 < it.r * it.r && d2 < bd) { best = it; bd = d2; }
        }
      }
      if (best !== current) {
        current = best;
        ctx.ui.prompt(best ? best.label : null);
        ctx.input.showButton('interact', !!best && !best.out);
      }
      if (best && ctx.input.pressed('interact') && skipF !== ctx.frame) best.use(ctx);
    },
  };
}
