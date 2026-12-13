// What the main pass draws, call by call, at the views that went over 264 (ICE, through icerun.sh):
//   PORT=5297 node test/paint_drive.mjs test/paint_runs/calls.mjs
// A played round (seed 4242, the Hive flight played out: it streams what the flight passes), landed at each view, then the same
// views frozen busy, then the city alone right after (the same things streamed). Every draw is counted where three.js counts it
// (renderer.info.update), under the first names of the scene path of the object drawn, main pass only.
export const BREAKDOWN = `const r = c.renderer, orig = r.renderBufferDirect, up = r.info.update, rows = new Map(); let key = null;
  r.renderBufferDirect = function (cam, scene, geo, mat, obj) {
    const p = []; for (let q = obj; q && q !== c.scene; q = q.parent) p.unshift(q.name || q.type);
    key = r.getRenderTarget() === null ? p.slice(0, 3).join('/') : null;
    return orig.apply(this, arguments);
  };
  r.info.update = function (count, mode, n) { if (key) { const e = rows.get(key) || [0, 0]; e[0]++; e[1] += Math.round((n * count) / 3); rows.set(key, e); } return up.apply(this, arguments); };
  try { rb.frames(1); } finally { r.renderBufferDirect = orig; r.info.update = up; }
  return [...rows].sort((a, b) => b[1][0] - a[1][0] || a[0].localeCompare(b[0]));`;
export const group = (k) => k.replace(/^landmark:([^/]*).*/, 'landmark:$1').replace(/^(ground\/ground:tile|eastside\/ground\/ground:tile|downtown\/ground\/ground:tile).*/, '$1').replace(/\/Mesh$/, '');
const settle = `for (let i = 0; i < 80 && c.holding?.(); i++) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 2500)); rb.frames(5); return 1`;
const VIEWS = [['landing', 2727.9, 1849, [270, 280, 287, 295, 305]], ['watching', 1859, 1770, [290, 300, 305, 307, 310, 315, 320]]];

export default async ({ open, sleep, log }) => {
  const page = await open('play&q=high&hour=14&paintfast');
  log('regions', await page.ev('for (let i = 0; i < 300 && !(c.downtown && c.eastside); i++) await new Promise((r) => setTimeout(r, 100)); await c.downtown.load(); await c.eastside.load(); return [c.downtown.state, c.eastside.state]'));
  const measure = async (h) => {
    await page.ev(`c.avatar.camYaw = c.avatar.yaw = ${h} * Math.PI / 180; c.avatar.camPitch = -0.15; rb.frames(30); return 1`);
    const rows = await page.ev(BREAKDOWN), b = await page.ev('return rb.bench(3)');
    const m = new Map();
    for (const [k, v] of rows) m.set(group(k), (m.get(group(k)) || 0) + v[0]);
    return { calls: b.calls, tris: b.tris, sum: rows.reduce((s, x) => s + x[1][0], 0), m };
  };
  const res = {};
  const pass = async (label, go) => {
    for (const [name, x, z, hs] of VIEWS) {
      await go(name, x, z, hs[0]);
      await page.ev(settle);
      for (const h of hs) { const r = await measure(h); (res[`${name} ${h}`] ||= {})[label] = r; }
    }
  };
  await page.ev('c.paint.start({ opt: 4, seed: 4242 }); return 1');
  for (let i = 0; i < 60 && !(await page.ev('return !!c.paint.game?.on')); i++) await sleep(300);
  for (let i = 0; i < 600; i++) { const s = await page.ev('return c.paint.debug.state()'); if (s.mode !== 'hive' && s.mode !== 'wait') break; await sleep(250); }
  log('jumped', await page.ev('const s = c.paint.debug.state(); return { t: Math.round(s.t), mode: s.mode, x: Math.round(s.x), z: Math.round(s.z) }'));
  await pass('played', async (name, x, z) => {
    await page.ev(`c.paint.debug.land(${x}, ${z}); return 1`);
    if (name === 'watching') await page.ev(`c.paint.debug.freeze({ x: ${x}, z: ${z}, mode: 'out' }); c.paint.debug.freeze(null); return 1`);
  });
  await pass('busy', async (name, x, z) => {
    await page.ev(`c.paint.debug.freeze({ x: ${x}, z: ${z}, mode: '${name === 'watching' ? 'out' : 'foot'}' }); return 1`);
    for (let k = 0; k < 20; k++) { await page.ev('rb.frames(2); return 1'); await sleep(100); }
  });
  await page.ev('c.paint.game.stop(); return 1');
  await pass('city', async (name, x, z, h) => { await page.ev(`rb.tp(${x}, ${z}, ${h}); return 1`); });
  let worst = 0;
  for (const [view, r] of Object.entries(res)) {
    const keys = new Set([...r.city.m.keys(), ...r.played.m.keys(), ...r.busy.m.keys()]), diff = [];
    for (const k of keys) { const a = r.city.m.get(k) || 0, b = r.played.m.get(k) || 0, q = r.busy.m.get(k) || 0; if (a !== b || a !== q) diff.push(`${k} ${a}/${b}/${q}`); }
    worst = Math.max(worst, r.played.calls, r.busy.calls);
    log(view.padEnd(13), `city ${r.city.calls} (${r.city.sum}) ${(r.city.tris / 1e6).toFixed(2)}M | played ${r.played.calls} (${r.played.sum}) ${(r.played.tris / 1e6).toFixed(2)}M | busy ${r.busy.calls} (${r.busy.sum}) ${(r.busy.tris / 1e6).toFixed(2)}M`);
    log('   city/played/busy:', diff.join(', '));
  }
  const w = Object.entries(res).sort((a, b) => b[1].city.calls - a[1].city.calls)[0];
  log('worst played/busy', worst, '; city rows at', w[0], [...w[1].city.m].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '));
  log('errors', page.errors.filter((e) => !/CONNECTION_REFUSED/.test(e)).slice(0, 8));
};
