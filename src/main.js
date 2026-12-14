// GT Simulator boot, shared context, module registry, frame loop and debug handles. See AGENTS.md for the contracts.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadData } from './core/data.js';
import { U, updateLook, litMaterial, unlitMaterial, depthMaterial, lin, linV, GT, sunPosition, GLSL_LOOK, GLSL_COMMON } from './core/look.js';
import { createSky } from './core/sky.js';
import { shareMaterials, packGeometry, freeCanvases, freeArrays } from './core/share.js';
import { createShadow, SHADOW_LAYER } from './core/shadow.js';
import { createCells, lowLimit } from './core/cells.js';
import { createWarm } from './core/warm.js';
import { breathe } from './core/breathe.js';
import { presets, resolve, ladder, pixelRatio, startPreset, createAuto, saved } from './core/quality.js';
import { RECTS, regionOf } from './regions/rects.js';
import { createCollide } from './core/collide.js';
import { createInput } from './core/input.js';
import { createAudio } from './core/audio.js';
import { createUI } from './core/ui.js';
import { createInteract } from './core/interact.js';
import { proj, unproj } from './core/geo.js';
import { LANDMARKS } from './landmarks/index.js';

const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);

// Modules load in this order. Each file exports `async init(ctx)` returning `{ update(dt) }` or nothing.
const MODULES = [
  ['ui', () => import('./modules/ui.js')],
  ['welcome', () => import('./modules/welcome.js')],
  ['ground', () => import('./modules/ground.js')],
  ['buildings', () => import('./modules/buildings.js')],
  ['landmarks', null],
  ['trees', () => import('./modules/trees.js')],
  ['highway', () => import('./modules/highway.js')],
  ['signals', () => import('./modules/signals.js')],
  ['rockets', () => import('./modules/rockets.js')],
  ['player', () => import('./modules/player.js')],
  ['multiplayer', () => import('./modules/multiplayer.js')],
  ['wreck', () => import('./modules/wreck.js')],
  ['team_vehicles', () => import('./modules/team_vehicles.js')],
  ['stingers', () => import('./modules/stingers.js')],
  ['buzz', () => import('./modules/buzz.js')],
  ['games', () => import('./modules/games.js')],   // before every game: they register with ctx.games
  ['party', () => import('./modules/party.js')],
  ['dining_wars', () => import('./modules/dining_wars.js')],
  ['traditions', () => import('./modules/traditions.js')],
  ['field_goal', () => import('./modules/field_goal.js')],
  ['hoops', () => import('./modules/hoops.js')],
  ['autocross', () => import('./modules/autocross.js')],
  ['baja', () => import('./modules/baja.js')],
  ['late_for_class', () => import('./modules/late_for_class.js')],
  ['pi_mile', () => import('./modules/pi_mile.js')],
  ['parade', () => import('./modules/parade.js')],
  ['ambience', () => import('./modules/ambience.js')],
  ['beams', () => import('./modules/beams.js')],
  ['football', () => import('./modules/football.js')],
  ['basketball', () => import('./modules/basketball.js')],
  ['baseball', () => import('./modules/baseball.js')],
  ['gtpd', () => import('./modules/gtpd.js')],   // last: a stop has the last word about 'Get out' (noExit)
];

const IS_TOUCH = matchMedia('(pointer: coarse)').matches;

// Default spawn: Tech Green, looking east. yaw is a compass heading in radians (0 = north, +pi/2 = east).
const SPAWN = { x: 0, z: 0, yaw: Math.PI / 2 };

const boot = {
  // loading status lines in the hive voice (the loading screen shows them uppercase); keep each <= 26 characters
  say: { ui: 'Building the hive UI', player: 'Hatching the player', ground: 'Pouring the ground', buildings: 'Raising the halls', trees: 'Planting the quad', landmarks: 'Raising the landmarks', dining_wars: 'Stocking Nav and Willage', buzz: 'Waking Buzz', wreck: 'Polishing the Wreck', traditions: 'Winding the steam whistle' },
  at: performance.now(), failed: false, net: true,   // net: files are still on their way
  set(p, msg) {
    this.at = performance.now();
    const bar = $('boot-bar');
    if (bar) bar.style.width = `${(p * 100).toFixed(1)}%`;
    if (window.rbBoot) window.rbBoot.set(p, msg);   // the comb, band, percentage and stage log (index.html)
    else if (msg && $('boot-msg')) $('boot-msg').textContent = msg;
  },
  fail(e) {
    console.error(e);
    window.rb.fatal = String(e && e.message ? e.message : e);
    this.failed = true;
    const box = $('boot-err');
    if (!box) return;
    box.hidden = false;
    box.textContent = /download|fetch|import|load/i.test(window.rb.fatal) ? 'Part of the game did not arrive. Check the connection, then tap here to try again.' : `Could not start: ${window.rb.fatal} Tap here to try again.`;
    box.style.cursor = 'pointer'; box.onclick = again;
  },
  done() {
    if (this.failed) return;
    const b = $('boot'), sl = $('boot-slow');
    if (sl) sl.hidden = true;   // the slow notice must not outlive 'Hive ready'
    if (!b) return;
    if (params.has('snap')) { b.remove(); return; }   // snapshots: no exit overlay in the shot
    b.classList.add('done');   // #boot.done stops catching input at once; the exit animation fits in 800 ms
    setTimeout(() => b.remove(), 800);
  },
};

window.rb = { ready: false, fatal: null };
const again = () => location.reload();
const slow = setTimeout(() => { const s = $('boot-slow'); if (s) s.hidden = false; }, 12000);
// Nothing moved for 20 s: a connection that hangs never reports an error.
clearTimeout(window.rbBootTimer);   // index.html: the game did not start
const hangs = setInterval(() => {
  const s = $('boot-slow'), still = boot.net && performance.now() - boot.at > 20000;
  if (!s || window.rb.ready || boot.failed) { clearInterval(hangs); return; }
  if (still === !!s.onclick) return;
  if (still) { s.hidden = false; s.dataset.text = s.textContent; }
  s.textContent = still ? 'Nothing arrives. Check the connection, or tap here to start again.' : s.dataset.text;
  s.style.cssText = still ? 'pointer-events:auto;cursor:pointer;text-decoration:underline' : '';
  s.onclick = still ? again : null;
}, 2000);

// What a run leaves for the next one in this tab. Every read and write may fail where storage is blocked.
const tab = {
  get(k) { try { return JSON.parse(sessionStorage.getItem('ramblin:' + k)); } catch { return null; } },
  set(k, v) { try { if (v == null) sessionStorage.removeItem('ramblin:' + k); else sessionStorage.setItem('ramblin:' + k, JSON.stringify(v)); } catch {} },
};
// A phone that runs out of memory throws the page away without a word and loads it again. `run` is only there while the page
// is being looked at, so a run that begins with it follows one that died: this one and every later one take the smallest
// preset, until the player picks one by hand (save key `died`, core/quality.js saved()).
const died = IS_TOUCH && !!tab.get('run');
const running = () => tab.set('run', document.hidden ? null : 1);
addEventListener('visibilitychange', running);
addEventListener('pagehide', () => tab.set('run', null));
running();

let lost = false;   // the graphics card took everything back: nothing is drawn any more
main().catch((e) => boot.fail(e));

async function main() {
  const canvas = $('c');
  const save = {
    get(k, d) { try { const v = localStorage.getItem('ramblin:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('ramblin:' + k, JSON.stringify(v)); } catch {} },
  };
  if (died) save.set('died', 1);
  const { hand, begin } = saved(save), forced = params.get('q');   // ?q= is for this page only
  // How much this page must save, for as long as it lives: 0 a computer, 1 a phone, 2 a phone that begins on Low (it died before,
  // Low was chosen, or there is little memory).
  const lean = !IS_TOUCH ? 0 : (forced || begin || hand.quality) === 'low' || navigator.deviceMemory <= 2 ? 2 : 1;
  const gl = canvas.getContext('webgl2', { antialias: lean < 2, powerPreference: 'high-performance', preserveDrawingBuffer: params.has('snap'), alpha: false, stencil: false });
  if (!gl) throw new Error('this needs WebGL 2. Try a recent Chrome, Edge, Firefox or Safari.');
  // Depth from 1 (near) to 0 (far): where the depth buffer holds floats (every Apple device) it then tells faces a hand
  // apart from each other at 2 km; before, at 200 m. Elsewhere it is as good as the other way round.
  const reversedDepthBuffer = !!gl.getExtension('EXT_clip_control') && !params.has('olddepth');
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: lean < 2, reversedDepthBuffer });
  renderer.setClearColor(0x0b1a2e, 1);
  renderer.autoClear = true;
  // Reading the shader logs blocks at the first use of every program: only where somebody reads the console.
  renderer.debug.checkShaderErrors = params.has('snap') || params.has('dbg');
  // Opaque objects front to back, the ground last: what a building hides is never shaded.
  const late = (o) => (o.userData.late ? 1 : 0);
  renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || late(a.object) - late(b.object) || (a.z < b.z ? -1 : a.z > b.z ? 1 : a.id - b.id));
  // The graphics card took everything back (a driver restart, too little memory, long in the background). The arrays it was
  // filled from are gone, so the page loads again, to the same place: by itself, or asked for when it is the second time soon.
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (lost) return;
    lost = true;
    const before = tab.get('lost') || 0, soon = Date.now() - before < 300000, ctx = window.rb.ctx;
    if (soon || IS_TOUCH) try { localStorage.setItem('ramblin:quality', '"low"'); } catch {}   // main() reads it on the way back
    if (IS_TOUCH && !document.hidden) save.set('died', 1);   // and every visit after, as when the page died (not a loss in the background)
    tab.set('lost', Date.now());
    if (window.rb.ready && ctx.state !== 'title' && !ctx.area) { const { x, y, z } = (ctx.inside && ctx.interiors.door(ctx.inside.key)) || ctx.avatar.pos; tab.set('back', { t: Date.now(), x, y, z, yaw: ctx.avatar.yaw }); }
    const box = document.createElement('div');
    box.id = 'rb-lost';
    box.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;background:#003057;color:#fff;font:16px/1.5 ui-monospace,Menlo,monospace;z-index:99;padding:16px;text-align:center';
    box.innerHTML = `<button style="padding:14px 22px;border:1px solid #B3A369;background:transparent;color:#fff;font:inherit">The graphics stopped. ${soon ? 'Tap to go on with simpler graphics.' : 'Coming back…'}</button>`;
    box.onclick = again;
    document.body.appendChild(box);
    if (soon) return;
    const go = () => { if (!document.hidden) setTimeout(again, 1000); };
    addEventListener('visibilitychange', go);
    go();
  });

  // Filters (?only=, ?lm=) and every import start before the data download so they overlap it.
  const only = params.get('only') ? new Set(params.get('only').split(',')) : null;
  const lmOnly = params.get('lm') ? new Set(params.get('lm').split(',')) : null;
  const enabled = (name) => !only || only.has(name) || (name === 'landmarks' && lmOnly);
  const pre = new Map(MODULES.filter(([n, l]) => l && enabled(n)).map(([n, l]) => [n, l()]));
  for (const p of pre.values()) p.catch(() => {});   // reported where awaited
  const lmPre = enabled('landmarks') ? LANDMARKS.filter((L) => !lmOnly || lmOnly.has(L.key)).map((L) => [L, L.load()]) : [];
  for (const [, p] of lmPre) p.catch(() => {});
  // A file that did not arrive (a release went out in between, or the connection broke): load the page afresh, once.
  Promise.all([...pre.values(), ...lmPre.map(([, p]) => p)]).then(() => tab.set('retry', null),
    (e) => {
      if (!tab.get('retry')) { window.rbBootRetry?.(); return; }
      // The second time: say so. Without a few buildings the game runs all the same.
      if (!params.has('snap')) Promise.all(pre.values()).then(() => { try { window.rbGone?.(e); } catch {} }, () => boot.fail(e));
    });

  boot.set(0.02, 'Downloading campus');
  const world = await loadData('./data/', (p) => { boot.net = p < 1; boot.set(0.02 + p * 0.68); });
  boot.net = false;
  boot.set(0.72, 'Laying the comb');

  const scene = new THREE.Scene();
  scene.matrixWorldAutoUpdate = false;   // frame() updates world matrices once, before the shadow and main passes
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.3, 15000);
  camera.layers.enable(0);
  U.uGrain.value = lean > 1 ? 1 : 0;
  const shadow = createShadow(renderer, scene, world.terrain.heightAt, true);   // 16-bit depth: 5 cm steps along the light, half the memory
  const input = createInput(canvas);
  const audio = createAudio();
  const ui = createUI($('ui'));
  const t = world.terrain;
  const collide = createCollide({ x0: Math.min(t.x0, -5200), z0: t.z0, x1: t.xMax, z1: Math.max(t.zMax, 17600) }, t.heightAt);
  collide.bare = collide.groundAt;   // the airport (src/airport/area.js) stands on its own ground, under none of the campus' wrappers

  // --------------------------------------------------------------- the shared context (AGENTS.md)
  const handlers = new Map();
  // Graphics (core/quality.js): the rows set by hand, the preset Auto starts with, and the steps it has taken down.
  const P = presets(IS_TOUCH);
  if (forced) hand.quality = forced;
  // Graphics lost under a preset chosen by hand: Low for this visit, or until another is chosen. The choice stays saved.
  let less = hand.quality && hand.quality !== 'auto' && !forced ? begin : null;
  const rows = () => (less ? { ...hand, quality: less } : hand);
  const first = startPreset({ touch: IS_TOUCH, memory: navigator.deviceMemory, texture: gl.getParameter(gl.MAX_TEXTURE_SIZE), screen: [screen.width, screen.height] });
  const auto = createAuto(ladder(P, rows(), first), { fails: save.get('graphicsFails', 0), begin, tell: (n) => save.set('graphicsFails', n) });
  const ctx = {
    THREE, params, renderer, scene, camera, canvas, U,
    look: { litMaterial, unlitMaterial, depthMaterial, lin, linV, GT, sunPosition, GLSL_LOOK, GLSL_COMMON },
    utils: { mergeGeometries },
    world, terrain: t, heightAt: t.heightAt, proj, unproj,
    collide, input, audio, ui, save, lean, isTouch: IS_TOUCH || input.state.touch,
    // (people, traffic and shadows are there until everything has been drawn once: switched on later they cost no wait)
    quality: resolve(P, { ...rows(), people: 'on', traffic: 'on', shadows: hand.shadows === 'off' ? 'simple' : hand.shadows }, first, Math.min(auto.step, 6)),
    graphics: hand,
    clock: { hour: Number(params.get('hour')) || save.get('hour', 16.5), speed: 1 / 180, paused: false, prevHour: 0 },
    state: 'loading',
    frame: 0, time: 0, dt: 0,
    errors: [],
    suppress: new Set(),
    named: new Set(),   // suppressed ids that keep their OSM name as a place (landmarks with meta.keepNames)
    // The streetcar's Edgewood and Auburn Avenues east of downtown, laid later (src/downtown/streetcar.js).
    treeless: [[1400, 2231, 2114, 2252], [1400, 2102, 2108, 2123], [2102, 2102, 2134, 2252]].map(([a, b, c, d]) => Float32Array.of(a, b, c, b, c, d, a, d)),
    activity: null,
    landmarks: new Map(),
    anchors: {},
    markers: new Map(),
    layers: new Map(),
    cameraDrivers: {},
    camOverride: null,
    on(name, fn) { if (!handlers.has(name)) handlers.set(name, new Set()); handlers.get(name).add(fn); return () => handlers.get(name).delete(fn); },
    emit(name, data) { for (const fn of handlers.get(name) || []) { try { fn(data); } catch (e) { report(`event ${name}`, e); } } },
    castShadow: (obj, depthMat) => shadow.add(obj, depthMat),
    uncastShadow: (obj) => shadow.remove(obj),
    addLayer(name, obj) { obj.name = obj.name || name; ctx.layers.set(name, obj); scene.add(obj); return obj; },
    setState(s) { const from = ctx.state; if (from === s) return; ctx.state = s; ctx.emit('state', { from, to: s }); },
    // A row of Settings > Graphics, see ROWS in core/quality.js: setQuality('trees', 'simple'), 'auto' follows the preset.
    setQuality(row, value) {
      hand[row] = value;
      if (row === 'quality') { less = null; save.set('died', null); }   // a preset (or Auto) picked by hand ends `died`
      if (!forced) save.set('graphics', hand);
      auto.rungs = ladder(P, rows(), first); auto.rest();
      applyQuality();
    },
  };
  ctx.interact = createInteract(ctx);
  function report(where, e) {
    const msg = `[${where}] ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`;
    if (ctx.errors.includes(msg) || ctx.errors.length >= 200) return;   // one that comes every frame is told once
    ctx.errors.push(msg);
    console.error(msg);
  }
  ctx.report = report;
  // What is far off leaves the graphics card (core/shelf.js).
  { const { createShelf, createPut } = await import('./core/shelf.js'); ctx.shelf = shadow.shelf = createShelf(renderer, createPut(renderer, camera, THREE), report); }

  // --------------------------------------------------------------- avatar (player.js owns walking and the rig)
  const was = tab.get('back'), back = was && Date.now() - was.t < 600000 ? was : null;   // after a lost graphics card
  tab.set('back', null);
  const sp = (params.get('spawn') || '').split(',').map(Number);
  const spawn = sp.length >= 2 && sp.every(Number.isFinite) ? { x: sp[0], z: sp[1], yaw: sp.length > 2 ? (sp[2] * Math.PI) / 180 : SPAWN.yaw } : back || SPAWN;
  ctx.avatar = {
    pos: new THREE.Vector3(spawn.x, 0, spawn.z),
    vel: new THREE.Vector3(),
    yaw: spawn.yaw, camYaw: spawn.yaw, camPitch: -0.15,
    mode: 'walk', grounded: true, object: null,
    cam: { dist: 4.6, height: 1.55, fov: 55, shoulder: 0.45, follow: false },
    modes: new Map(),
    look: save.get('look', null),
    setMode(name) {
      const A = ctx.avatar;
      if (name === A.mode) return;
      const next = A.modes.get(name);
      if (!next) { console.warn('no avatar mode', name); return; }
      const from = A.mode;
      try { A.modes.get(from)?.exit?.(ctx, name); } catch (e) { report(`mode ${from} exit`, e); }
      A.mode = name;
      try { next.enter?.(ctx, from); } catch (e) { report(`mode ${name} enter`, e); }
      ctx.emit('modeChange', { from, to: name });
    },
  };
  // Fallback walking and camera so any module can be tested alone. player.js replaces both.
  ctx.avatar.modes.set('walk', {
    update(dt) {
      const A = ctx.avatar, m = input.move, s = input.held('sprint') ? 6 : 1.6;
      A.camYaw += input.look.dx * 0.003;
      A.camPitch = THREE.MathUtils.clamp(A.camPitch - input.look.dy * 0.003, -1.2, 0.6);
      const fx = Math.sin(A.camYaw), fz = -Math.cos(A.camYaw);
      A.pos.x += (fx * m.y + -fz * m.x) * s * dt;
      A.pos.z += (fz * m.y + fx * m.x) * s * dt;
      if (m.x || m.y) A.yaw = A.camYaw;
      collide.resolve(A.pos, 0.35, 1.8);
      A.pos.y = collide.groundAt(A.pos.x, A.pos.z, A.pos.y + 0.6);
    },
  });
  ctx.cameraDrivers.play = () => {
    const A = ctx.avatar, d = A.cam.dist, p = A.camPitch;
    camera.position.set(A.pos.x - Math.sin(A.camYaw) * Math.cos(p) * d, A.pos.y + A.cam.height - Math.sin(p) * d, A.pos.z + Math.cos(A.camYaw) * Math.cos(p) * d);
    camera.lookAt(A.pos.x, A.pos.y + A.cam.height, A.pos.z);
  };
  ctx.cameraDrivers.pause = (dt) => ctx.cameraDrivers.play(dt);

  // --------------------------------------------------------------- scene basics
  const sky = createSky();
  scene.add(sky);
  shadow.configure(ctx.quality);
  shadow.update(ctx.avatar.pos, camera);   // an empty map: draws fail while there is none
  const warm = createWarm(renderer, scene);
  const worn = (root) => { const l = []; root.traverseVisible((o) => { if (o.material && o.layers.mask !== 1 << SHADOW_LAYER) l.push([o, o.material]); }); return l; };

  // --------------------------------------------------------------- modules
  // Landmark metas first: they decide which OSM buildings the procedural pass skips.
  const lms = [];
  ctx.minorIds = new Set();   // ids of landmarks with meta.minor: modelled, but drawn and named as ordinary buildings
  if (enabled('landmarks')) {
    // Import in parallel (keeps registry order and per-landmark error isolation); progress fills 0.72..0.76.
    let n = 0;
    boot.net = true; boot.at = performance.now();
    const got = await Promise.all(lmPre.map(([L, p]) => p.then(
      (mod) => { boot.set(0.72 + 0.04 * (++n / lmPre.length)); return { L, mod }; },
      (e) => { report(`landmark ${L.key} import`, e); return null; })));
    boot.net = false;
    for (const g of got) if (g) {
      lms.push({ key: g.L.key, mod: g.mod });
      for (const id of g.mod.meta?.osmIds || []) { ctx.suppress.add(id); if (g.mod.meta.keepNames) ctx.named.add(id); if (g.mod.meta.minor) ctx.minorIds.add(id); }
    }
  }
  for (const b of world.buildings) if (b.of && ctx.suppress.has(b.of)) ctx.suppress.add(b.id);
  for (const b of world.buildings) {
    if (ctx.suppress.has(b.id) || (b.part && b.of)) continue;
    const roofOnly = b.type === 'roof';
    collide.addPolygon(b.ring, { holes: b.holes, top: b.top, bottom: roofOnly ? b.top - 0.8 : b.mh > 0.5 ? b.bottom : b.y0 - 3, id: b.id });
  }

  const farOf = (meta) => Math.max(0, regionOf(...(meta.anchor || [0, 0])));   // the region whose far picture this landmark belongs to
  const updaters = [];
  const collideIds = () => { const ids = []; collide.forEach((p) => ids.push(p.id)); return ids; };
  let landmarksWarm;   // promise
  let step = 0;
  for (const [name] of MODULES) {
    step++;
    boot.set(0.76 + (0.2 * step) / MODULES.length, boot.say[name] || `Building ${name.replaceAll('_', ' ')}`);
    if (!enabled(name)) continue;
    if (name === 'landmarks') {
      for (const { key, mod } of lms) {
        try {
          const had = mod.meta?.far ? new Set(collideIds()) : null;   // a far version: a region's own takes its place (src/regions/)
          const g = await mod.build(ctx);
          if (g) { g.name = g.name || `landmark:${key}`; scene.add(g); freeCanvases(renderer, [g], lean, false); }
          ctx.landmarks.set(key, { meta: mod.meta, group: g || null, update: mod.update || null, colliders: had && collideIds().filter((id) => !had.has(id)) });
          if (mod.update) updaters.push({ name: `landmark:${key}`, fn: mod.update });
        } catch (e) { report(`landmark ${key}`, e); }
        await breathe();
      }
      const groups = [...ctx.landmarks.values()].map((L) => L.group).filter(Boolean), mats = [];
      for (const g of groups) g.traverse((o) => { if (o.isMesh) mats.push(o.material); });
      if (!params.has('noshare')) shareMaterials(mats);
      await breathe();
      const far1 = [...ctx.landmarks.values()].filter((L) => L.meta?.far && L.group && farOf(L.meta) === 1).map((L) => L.group);   // the east side's, until it is in
      try { ctx.ground?.pave(groups.filter((g) => !far1.includes(g))); ctx.ground?.pave(far1, 1); } catch (e) { report('paving', e); }   // feet and wheels stand on their plazas
      for (const g of groups) { await breathe(); packGeometry(g, lean); }
      freeCanvases(renderer, groups, lean);
      landmarksWarm = warm(groups.flatMap(worn), camera).catch((e) => report('warm', e));   // while the next modules build
      continue;
    }
    const shelf = ctx.shelf;
    if (!lean && name === 'signals') ctx.shelf = undefined;   // computers: the signals in a few big blocks, always on the card (fewer calls)
    try {
      const mod = await pre.get(name);
      const n0 = scene.children.length;
      const inst = await mod.init(ctx);
      if (inst && inst.update) updaters.push({ name, fn: inst.update });
      for (const o of scene.children.slice(n0)) renderer.compile(o, camera, scene);   // the browser compiles while the next modules build
    } catch (e) { report(`module ${name}`, e); }
    ctx.shelf = shelf;
    await breathe();
  }

  // --------------------------------------------------------------- what the main pass may skip
  ctx.layers.get('ground')?.traverse((o) => { o.userData.late = true; });
  // Landmarks and props that would cover only a few pixels (radius under 0.25% of their distance) leave the main pass
  // and come back at 0.3%, so nothing flickers at the limit. Only layer 0 changes: `visible` belongs to the modules and
  // shadows are cast on layer 1. userData.size (m): for small things spread wide in one mesh, the size of one of them.
  // Without it a mesh of under 1,000 triangles counts as a disc of its surface where that is smaller than its sphere
  // (userData.fill, a share of the radius): a few thin or flat things far apart.
  let small = [], cells = null;   // cells: the wide meshes, cut into squares (after the first frame)
  const ball = new THREE.Sphere(), LAND = new THREE.Box3(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
  scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.frustumCulled || !(o.layers.mask & 1)) return;
    const g = o.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p?.count;
    if (!g.boundingSphere) g.computeBoundingSphere();
    small.push(o);
    if (o.userData.size || n > 3000 || !p?.array?.length || !g.boundingSphere.radius) return;
    let area = 0;
    for (let i = 0; i + 2 < n; i += 3) {
      va.fromBufferAttribute(p, ix ? ix.getX(i) : i); vb.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1); vc.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2);
      area += vb.sub(va).cross(vc.sub(va)).length() / 2;
    }
    const fill = Math.sqrt(area / Math.PI) / g.boundingSphere.radius;
    if (fill > 0 && fill < 1) o.userData.fill = fill;
  });
  ctx.least = 0.0025;   // (regions.js raises it on the east side)
  function skipSmall() {
    let todo = 8;   // boxes a frame
    for (let i = ctx.frame % 3; i < small.length; i += 3) {   // a third of them each frame
      const o = small[i];
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();   // a module put another geometry in (trees, when downtown is there)
      if (ctx.lowEye) {   // in a street of the east side (regions.js): what stays low behind the houses and trees
        const m = o.matrixWorld.elements, at = o.userData.boxAt;
        if (at && (at.x !== m[12] || at.y !== m[13] || at.z !== m[14])) o.userData.worldBox = LAND;   // it moves (the Wreck, Buzz): never hidden as low
        let b = o.userData.worldBox;
        if (!b && todo-- > 0) o.userData.boxAt = { x: m[12], y: m[13], z: m[14] }, b = o.userData.worldBox = o.name.startsWith('ground:') || !(o.geometry.boundingBox || o.geometry.attributes.position.array) ? LAND : new THREE.Box3().setFromObject(o);   // (blocks of city free their arrays; freeArrays keeps the box)
        if (b && b !== LAND && b.max.y - camera.position.y < lowLimit(b.distanceToPoint(camera.position))) { o.layers.disable(0); continue; }
      }
      ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
      const k = (o.userData.size || ball.radius * (o.userData.fill || 1)) / ball.center.distanceTo(camera.position);
      if (k < ctx.least) o.layers.disable(0); else if (k > ctx.least * 1.2) o.layers.enable(0);
    }
  }

  // --------------------------------------------------------------- resize and quality
  const world0 = ({ sharp, dpr, maxPixels, top, seen, ...rest }) => JSON.stringify(rest);   // all but the resolution
  function applyQuality() {
    const before = world0(ctx.quality);
    Object.assign(ctx.quality, resolve(P, rows(), first, auto.step));
    resize();
    if (world0(ctx.quality) === before) return;
    shadow.configure(ctx.quality);
    ctx.emit('quality', ctx.quality);
  }
  addEventListener('visibilitychange', () => auto.rest());
  ctx.on('state', () => auto.rest());
  // Phones: after a jump the picture holds (at most 2.5 s) until what is near is back on the graphics card, not the far picture first.
  let arrive = 0;
  ctx.holding = () => !!ctx.shelf && performance.now() < arrive && ctx.shelf.coming();
  ctx.on('teleport', () => { auto.rest(2000); ctx.shelf?.rush(); arrive = performance.now() + 2500; });
  let lastW = 0, lastH = 0;
  function resize() {
    const w = innerWidth, h = innerHeight;
    const npr = pixelRatio(ctx.quality, w, h, devicePixelRatio || 1);
    ctx.quality.seen = npr / pixelRatio(resolve(P, { sharp: '1' }, 'high'), w, h, devicePixelRatio || 1);   // share of the full sharpness
    // one canvas resize, only when something changed (CSS size untouched, like setSize(w, h, false))
    if (npr !== renderer.getPixelRatio() || w !== lastW || h !== lastH) { renderer.setDrawingBufferSize(w, h, npr); lastW = w; lastH = h; }
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    ctx.emit('resize', { w, h });
  }
  addEventListener('resize', resize);
  resize();
  ctx.resize = resize;

  // --------------------------------------------------------------- state and pointer lock
  canvas.addEventListener('click', () => {
    if (ctx.state === 'play') input.requestLock();
    else if (ctx.state === 'pause' && !ctx.ui.hasMenus) ctx.setState('play');
  });
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement && ctx.state !== 'play') input.exitLock();   // a question opened before the mouse was captured
    else if (!document.pointerLockElement && ctx.state === 'play' && !input.state.touch) ctx.setState('pause');
  });
  ctx.on('state', ({ to }) => {
    input.showTouch(to === 'play');
    input.state.enabled = to === 'play';
    if (to !== 'play') input.exitLock();
  });

  // --------------------------------------------------------------- frame
  const focus = new THREE.Vector3(), fwd = new THREE.Vector3();
  // What throws in a second's worth of frames is switched off, the rest goes on. Once is forgiven.
  const dead = new Set(), strikes = new Map();
  function fault(name, e) {
    report(name, e);
    strikes.set(name, (strikes.get(name) || 0) + 1);
    if (strikes.get(name) >= 60) dead.add(name);
  }
  let lookHour = -99;
  function frame(dt) {
    ctx.dt = dt; ctx.time += dt; ctx.frame++;
    input.update();
    const c = ctx.clock;
    c.prevHour = c.hour;
    if (!c.paused && ctx.state !== 'pause') c.hour = (c.hour + dt * c.speed) % 24;
    if (ctx.state === 'play') {
      if (input.pressed('menu') && ctx.ui.hasMenus) ctx.setState('pause');
      const m = ctx.avatar.modes.get(ctx.avatar.mode);
      if (m) { try { m.update(dt, ctx); } catch (e) { fault(`mode ${ctx.avatar.mode}`, e); if (dead.has(`mode ${ctx.avatar.mode}`)) ctx.avatar.setMode('walk'); } }
    }
    for (const u of updaters) {
      if (dead.has(u.name)) continue;
      try { u.fn(dt, ctx); } catch (e) { fault(u.name, e); }
    }
    if (!dead.has('interact')) { try { ctx.interact.update(); } catch (e) { fault('interact', e); } }
    if (ctx.camOverride) {
      camera.position.copy(ctx.camOverride.pos);
      camera.lookAt(ctx.camOverride.look);
    } else {
      const drv = ctx.cameraDrivers[ctx.state] || ctx.cameraDrivers.play;
      try { drv(dt, ctx); } catch (e) { report('camera', e); }
    }
    // High above everything the near plane moves out: a 24 bit depth buffer then tells faces apart four times as well.
    // Two steps, not a slide: every change of it rounds all depths anew. (Further up rockets.js takes over.)
    // Not where the depth is reversed (no need), nor with the player right before the camera (a wall behind Buzz pushes it in): it would cut him open.
    const p = camera.position, near = !reversedDepthBuffer && !ctx.inside && p.distanceTo(ctx.avatar.pos) > 4 && p.y - collide.groundAt(p.x, p.z, p.y) > (camera.near > 0.3 ? 25 : 40) ? 1.2 : 0.3;
    if (camera.near !== near && camera.near <= 1.2) { camera.near = near; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
    sky.position.copy(camera.position);
    // The look (sky colours, sun) only changes with the hour: recompute it when the hour has moved enough, else keep
    // the uniforms unchanged so three skips re-uploading them. Jumps (rb.hour, multiplayer sync, the 24 h wrap) recompute at once.
    if (Math.abs(c.hour - lookHour) > 0.002) { updateLook(c.hour, camera, ctx.time); lookHour = c.hour; }
    else { U.uCamPos.value.copy(camera.position); U.uTime.value = ctx.time; }
    if (ctx.state === 'play' || ctx.state === 'pause') focus.copy(ctx.avatar.pos);
    else { camera.getWorldDirection(fwd); focus.copy(camera.position).addScaledVector(fwd, 120); focus.y = t.heightAt(focus.x, focus.z); }
    // Nothing shows behind the full map; under the pause menu one frame in four will do, unless others play along.
    if (ctx.ui.covered || (ctx.state === 'pause' && ctx.frame % 4 && !ctx.games?.live && !ctx.multiplayer?.players.length)) { input.endFrame(); return; }
    scene.updateMatrixWorld();
    if (!dead.has('shadow')) { try { shadow.update(focus, camera); } catch (e) { fault('shadow', e); } }
    skipSmall();
    cells?.look(camera, ctx.quality.trees === 'simple' ? 350 : Infinity, ctx.lowEye);
    if (!ctx.holding()) renderer.render(scene, camera);
    input.endFrame();
  }

  let last = performance.now(), due = 0;
  function loop(now) {
    if (lost) return;
    requestAnimationFrame(loop);
    const ms = now - last;
    // A 90 or 120 Hz phone draws at most 60 frames a second (two rAFs in three, one in two), less work and heat. due: when the
    // next frame is; it moves on by a 60th of a second from the last, or from now after a long frame.
    if (IS_TOUCH) { if (now < due - 2) return; due = Math.max(due, now - 17) + 1000 / 60; }
    last = now;
    // Auto (core/quality.js). Before the frame: a canvas that changes its size is blank until something is drawn into it.
    if (ctx.quality.auto && ctx.state === 'play' && !params.has('snap')) {
      const D = [ctx.downtown, ctx.eastside].find((r) => r?.state === 'loading');
      if (D && (D.busy = (D.busy || 0) + ms) < 10000) auto.rest(2000);   // for its first seconds only: a slow computer loads for minutes
      if (auto.frame(ms)) applyQuality();
    }
    try { frame(Math.min(0.1, Math.max(0, ms / 1000))); } catch (e) { report('frame', e); }   // the first rAF stamp can precede last
  }

  // --------------------------------------------------------------- debug handles
  // Different GL programs in one frame, shadow pass included. Runs the frames it counts.
  function countPrograms() {
    const seen = new Set(), use = gl.useProgram;
    gl.useProgram = (p) => { seen.add(p); use.call(gl, p); };
    for (let i = 0; i < ctx.quality.shadowEvery; i++) frame(1 / 60);
    delete gl.useProgram;
    seen.delete(null);
    return seen.size;
  }
  Object.assign(window.rb, {
    ctx, THREE,
    tp(x, z, yawDeg) {
      const A = ctx.avatar;
      A.pos.set(x, collide.groundAt(x, z), z); A.vel.set(0, 0, 0);
      if (yawDeg !== undefined) A.yaw = A.camYaw = (yawDeg * Math.PI) / 180;
      ctx.emit('teleport', { x, z });
      return [x, A.pos.y, z];
    },
    tpLatLon(lat, lon, yawDeg) { const [x, z] = proj(lat, lon); return window.rb.tp(x, z, yawDeg); },
    cam(x, y, z, lx, ly, lz) { ctx.camOverride = x == null ? null : { pos: new THREE.Vector3(x, y, z), look: new THREE.Vector3(lx, ly, lz) }; },
    hour(h) { ctx.clock.hour = h; },
    play() { ctx.setState('play'); },
    mode(m) { ctx.avatar.setMode(m); },
    frames(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) frame(dt); return n; },   // dt 0: nothing moves, the lists still fill
    bench(n = 120) {
      const px = new Uint8Array(4), glc = renderer.getContext();
      frame(1 / 60); glc.readPixels(0, 0, 1, 1, glc.RGBA, glc.UNSIGNED_BYTE, px);
      const t0 = performance.now();
      for (let i = 0; i < n; i++) frame(1 / 60);
      glc.readPixels(0, 0, 1, 1, glc.RGBA, glc.UNSIGNED_BYTE, px);
      const ms = (performance.now() - t0) / n;
      return { ms: +ms.toFixed(2), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, shadowCalls: shadow.calls, shadowTris: shadow.tris, programs: countPrograms() };
    },
    info() {
      const i = renderer.info, programs = countPrograms();
      return {
        state: ctx.state, mode: ctx.avatar.mode, hour: +ctx.clock.hour.toFixed(2),
        pos: ctx.avatar.pos.toArray().map((v) => +v.toFixed(1)), calls: i.render.calls, tris: i.render.triangles,
        shadowCalls: shadow.calls, shadowTris: shadow.tris, programs,   // calls and tris are the main pass alone
        geometries: i.memory.geometries, textures: i.memory.textures, casters: shadow.casters,
        pixelRatio: +renderer.getPixelRatio().toFixed(2), glError: renderer.getContext().getError(), errors: ctx.errors.slice(-8),
      };
    },
    layer(name, visible) { const o = ctx.layers.get(name); if (o) o.visible = visible; return !!o; },
    layers() { return [...ctx.layers.keys()]; },
    shadowCam: shadow.camera,
    SHADOW_LAYER,
  });

  // --------------------------------------------------------------- go
  const startPlay = back || params.has('play') || params.has('cam') || !ctx.cameraDrivers.title;
  ctx.avatar.pos.y = collide.groundAt(ctx.avatar.pos.x, ctx.avatar.pos.z, spawn.y);   // (the door of a room lies under its building's roof)
  if (params.has('cam')) { const v = params.get('cam').split(',').map(Number); window.rb.cam(...v); }
  if (begin && (save.get('died', null) || tab.get('lost'))) { const off = ctx.on('state', ({ to }) => { if (to === 'play') { off(); ctx.ui.toast('Graphics set to Low. You can change this in Settings.', 7000); } }); }
  ctx.setState(startPlay ? 'play' : 'title');
  if (params.get('mode')) ctx.avatar.setMode(params.get('mode'));
  boot.set(0.97, 'Slow on first visit only');
  await new Promise((r) => setTimeout(r, 50));   // let the line above show
  await landmarksWarm;
  const still = [...ctx.landmarks.values()].map((L) => L.group).concat(ctx.layers.get('signals')).filter(Boolean);
  freeCanvases(renderer, still, lean);   // (the signals')
  for (const g of still) packGeometry(g, lean);
  scene.updateMatrixWorld();
  // what a region replaces casts from squares of its own
  const farSets = RECTS.map(() => ({ on: true })), farLm = RECTS.map(() => []);
  for (const L of ctx.landmarks.values()) if (L.meta?.far && L.group) farLm[farOf(L.meta)].push(L.group);
  farSets.forEach((set, n) => shadow.bake([...(ctx.ground?.far[n] || []), ...(ctx.buildings?.far[n] || []), ...farLm[n]], set));
  shadow.bake([...still, ctx.layers.get('buildings'), ctx.layers.get('ground')].filter(Boolean));
  await breathe();
  // Far streets are then the paint on the ground (trees `Simple`), but for those on bridges, where there is none.
  for (const o of [...(ctx.ground?.blocks || []).map((b) => b.m), ...(ctx.layers.get('signals')?.children || [])]) o.userData.thin = true;
  const bridges = ctx.ground?.decks.map((d) => [d.ring.filter((_, i) => i % 2 === 0), d.ring.filter((_, i) => i % 2)].flatMap((v) => [Math.min(...v), Math.max(...v)])) || [];
  // Landmarks too, but those with an update of their own: it may change their meshes (skyline_downtown its draw range).
  const lmCut = [...ctx.landmarks.values()].filter((L) => L.group && !L.update).map((L) => L.group);
  const squares = createCells(gl), wide = squares.cut([...lmCut, ctx.layers.get('signals'), ctx.layers.get('buildings'), ...(ctx.layers.get('ground')?.children || []).filter((o) => !/:tile:/.test(o.name))].filter(Boolean), (b, o) => o.parent !== ctx.layers.get('signals') && bridges.some((d) => d[0] < b[3] && d[1] > b[0] && d[2] < b[5] && d[3] > b[2]));   // (a tile changes its geometry with the distance)
  small = small.filter((o) => !wide.has(o));
  for (const o of wide) o.geometry.index.needsUpdate = true;   // sorted by square: landmarks were drawn once before (warm), with the old order
  if (ctx.shelf) freeArrays([...still, ...['buildings', 'props', 'team_vehicles', 'patrol_cars'].map((k) => ctx.layers.get(k)), ...(ctx.ground?.blocks || []).map((b) => b.m), ...(ctx.ground?.far || []).flat().filter((o) => !/:tile:/.test(o.name))].filter(Boolean), ctx.shelf);
  // One frame of the game that draws nothing, so that everything stands where it belongs; then all there is, whatever
  // the view, goes to the graphics card a little at a time (warm.js) before the player looks round.
  const eyes = [camera, shadow.camera], masks = eyes.map((c) => c.layers.mask);
  for (const c of eyes) c.layers.mask = 0;
  frame(1 / 60);
  // World matrices: the layers and landmarks that stood still until the first picture keep their matrix from then on, so
  // scene.updateMatrixWorld() no longer recomputes everything under them each frame. (Nothing moves one of these roots;
  // what moves is a child of it, or a root of its own.)
  const roots = [...ctx.layers.values(), ...[...ctx.landmarks.values()].map((L) => L.group)].filter((o) => o?.parent === scene), stood = roots.map((o) => o.matrix.clone());
  eyes.forEach((c, i) => { c.layers.mask = masks[i]; });
  await warm(worn(scene), camera, null, (k) => boot.set(0.97 + 0.02 * k)).catch((e) => report('warm', e));
  if (shadow.target) await warm(shadow.worn(), shadow.camera, shadow.target).catch((e) => report('warm shadows', e));
  cells = squares;
  ctx.shelf?.start();
  collide.trim();
  freeArrays([...(ctx.shelf ? [] : still), ctx.layers.get('trees')].filter(Boolean));   // (with a shelf the still ones went above: keep frees what was not drawn yet when it is)
  applyQuality();   // now without what the player has switched off
  shadow.redraw();
  frame(1 / 60);
  scene.updateMatrix(); scene.matrixAutoUpdate = false;
  roots.forEach((o, i) => { if (o.matrix.equals(stood[i])) o.matrixAutoUpdate = false; });
  boot.set(1, 'Hive ready');
  clearTimeout(slow);
  boot.done();
  window.rb.ready = true;
  ctx.emit('ready', {});
  requestAnimationFrame(loop);
  ctx.host = { shadow, updaters, small, cells: squares, still: [...still, ...['buildings', 'props', 'team_vehicles', 'patrol_cars'].map((k) => ctx.layers.get(k))].filter(Boolean) };   // for the airport (src/airport/area.js)
  // Downtown and the east side in detail, loaded while you play. ?nodt: without them.
  if (!only && !params.has('nodt')) import('./regions/regions.js').then((m) => m.start(ctx, { shadow, farSets, updaters, small })).catch((e) => report('regions', e));
  // Last Jacket Standing, the paintball battle royale: its pin and party entry come a moment after the first frame (the game at its first start).
  if (!only || only.has('paint')) import('./modules/paint.js').then((m) => m.start(ctx, updaters)).catch((e) => report('paint', e));
  // The streets of the far map, laid while you play. ?noor: without them.
  if (!only && !params.has('noor')) import('./modules/outer_roads.js').then((m) => m.start(ctx, { cells: squares, updaters })).catch((e) => report('outer_roads', e));
  if (params.has('dbg')) {   // ?dbg: on-screen input and error readout for phones, where there is no console
    const d = document.body.appendChild(document.createElement('pre'));
    d.style.cssText = 'position:fixed;left:0;bottom:0;z-index:99;margin:0;padding:4px;max-width:100vw;white-space:pre-wrap;font:10px monospace;color:#0f0;background:rgba(0,0,0,.6);pointer-events:none';
    let f0 = ctx.frame;
    const ev = [];
    for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'touchstart', 'touchend', 'touchcancel', 'click']) {
      addEventListener(t, (e) => { const g = e.target; ev.push(`${t}:${e.pointerType || ''}:${g.tagName}.${String(g.className).split(' ')[0]}@${Math.round(e.clientX ?? e.touches?.[0]?.clientX ?? -1)}`); if (ev.length > 6) ev.shift(); }, true);
    }
    addEventListener('error', (e) => ctx.errors.push('onerror ' + e.message));
    let pm = 0, mx = 0, dz = 0; const z0 = ctx.avatar.pos.clone();
    let lpm = '', lpd = '';
    addEventListener('pointermove', (e) => { pm++; lpm = `${e.pointerId}/${e.pointerType}/${Math.round(e.clientX)},${Math.round(e.clientY)}/${e.target.tagName}`; }, true);
    addEventListener('pointerdown', (e) => { lpd = `${e.pointerId}/${e.pointerType}/${e.isPrimary}/${e.target === canvas}`; }, true);
    setInterval(() => { mx = Math.max(mx, Math.abs(input.move.y)); dz = Math.max(dz, ctx.avatar.pos.distanceTo(z0)); }, 50);
    setInterval(() => {
      const s = input.state, p = ctx.avatar.pos;
      d.textContent = `${ctx.state} ${ctx.avatar.mode} fps ${(ctx.frame - f0) * 2} touch ${s.touch} on ${s.enabled} lock ${s.locked}\n` +
        `move ${input.move.x.toFixed(2)} ${input.move.y.toFixed(2)} pos ${p.x.toFixed(1)} ${p.z.toFixed(1)}\npd ${lpd} lastpm ${lpm}\npm ${pm} maxMove ${mx.toFixed(2)} moved ${dz.toFixed(1)}\n${ev.join(" ")}\n${ctx.errors.slice(-3).join('\n')}`;
      f0 = ctx.frame;
    }, 500);
  }
}
