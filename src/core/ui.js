// Minimal UI so every module can talk to the player before the UI module exists. src/modules/ui.js replaces
// these methods with the styled versions (same signatures). See AGENTS.md "ctx.ui".
export function createUI(root) {
  const el = (css) => { const d = document.createElement('div'); d.style.cssText = css; root.appendChild(d); return d; };
  const font = 'font:500 14px/1.35 ui-monospace,SFMono-Regular,Menlo,monospace;color:#fff';
  const bannerEl = el(`position:fixed;top:12%;left:50%;transform:translateX(-50%);text-align:center;${font};text-shadow:0 1px 3px #000;pointer-events:none;opacity:0;transition:opacity .4s`);
  const toastEl = el(`position:fixed;bottom:18%;left:50%;transform:translateX(-50%);${font};background:rgba(0,48,87,.8);padding:6px 12px;border:1px solid #B3A369;pointer-events:none;opacity:0;transition:opacity .3s`);
  const promptEl = el(`position:fixed;bottom:10%;left:50%;transform:translateX(-50%);${font};background:rgba(0,48,87,.8);padding:6px 12px;border:1px solid #EAAA00;pointer-events:none;display:none`);
  const panelBox = el(`position:fixed;top:calc(12px + env(safe-area-inset-top));left:calc(12px + env(safe-area-inset-left));display:flex;flex-direction:column;gap:6px;${font};pointer-events:none`);
  const panels = new Map();
  let bt = 0, tt = 0;
  return {
    root,
    banner(title, sub = '', ms = 3500) {
      bannerEl.innerHTML = `<div style="font-size:28px;letter-spacing:.12em">${title}</div><div style="opacity:.75">${sub}</div>`;
      bannerEl.style.opacity = 1; clearTimeout(bt); bt = setTimeout(() => (bannerEl.style.opacity = 0), ms);
    },
    toast(text, ms = 2500) {
      toastEl.textContent = text; toastEl.style.opacity = 1; clearTimeout(tt); tt = setTimeout(() => (toastEl.style.opacity = 0), ms);
    },
    prompt(text) {
      promptEl.style.display = text ? '' : 'none';
      if (text) promptEl.textContent = `[Q] ${text}`;
    },
    panel(id, html, className) {   // className: optional extra class for the styled UI (e.g. 'rb-ms')
      let p = panels.get(id);
      if (html == null) { if (p) { p.remove(); panels.delete(id); } return; }
      if (!p) { p = document.createElement('div'); p.style.cssText = 'background:rgba(0,48,87,.75);padding:6px 10px;border-left:2px solid #B3A369'; panelBox.appendChild(p); panels.set(id, p); }
      p.innerHTML = html;
    },
    // Modal choice (used by dining wars side picking, menus). Resolves with the chosen value or null.
    choose(title, options) {
      return new Promise((resolve) => {
        const m = el(`position:fixed;inset:0;display:grid;place-items:center;background:rgba(0,10,25,.55);${font};z-index:40`);
        const box = document.createElement('div');
        box.style.cssText = 'background:#003057;border:1px solid #B3A369;padding:18px;min-width:260px';
        box.innerHTML = `<div style="margin-bottom:12px;font-size:18px">${title}</div>`;
        for (const o of [...options, { label: 'Cancel', value: null }]) {
          const b = document.createElement('button');
          b.textContent = o.label;
          b.style.cssText = 'display:block;width:100%;margin:6px 0;padding:8px;background:transparent;color:#fff;border:1px solid #B3A369;font:inherit;cursor:pointer';
          b.onclick = () => { m.remove(); resolve(o.value); };
          box.appendChild(b);
        }
        m.appendChild(box);
      });
    },
    // End-of-game card: { kicker, title, value, lines: [{ k, v, hi }], medal (0 none, 1 bronze, 2 silver, 3 gold), best
    // (true = a new best, or the best result as text), next (gap to the next medal), again, map ({ x, z, name }) }.
    // Resolves with 'again' or null. The styled version (src/modules/ui.js) does not pause the world.
    results({ title, value, again = true }) {
      return this.choose([title, value].filter((v) => v != null).join(' · '), again ? [{ label: 'Play again', value: 'again' }] : []);
    },
  };
}
