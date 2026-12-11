// GT Simulator boot, shared context, module registry, frame loop and debug handles. See AGENTS.md for the contracts.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadData } from './core/data.js';
import { U, updateLook, litMaterial, unlitMaterial, depthMaterial, lin, linV, GT, sunPosition, GLSL_LOOK, GLSL_COMMON } from './core/look.js';
import { createSky } from './core/sky.js';
import { shareMaterials, packGeometry, freeCanvases } from './core/share.js';
import { createShadow, SHADOW_LAYER } from './core/shadow.js';
import { createCells, lowLimit } from './core/cells.js';
import { createWarm } from './core/warm.js';
import { breathe } from './core/breathe.js';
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
];

const IS_TOUCH = matchMedia('(pointer: coarse)').matches;
const QUALITY = {
  low: { name: 'low', dpr: IS_TOUCH ? 1.5 : 1, maxPixels: 1.0e6, shadowSize: 1024, shadowHalf: 120, shadowEvery: 3, detail: 0.45 },
  medium: { name: 'medium', dpr: 2, maxPixels: IS_TOUCH ? 1.6e6 : 2.3e6, shadowSize: 2048, shadowHalf: 170, shadowEvery: 2, detail: 0.7 },
  high: { name: 'high', dpr: 2, maxPixels: IS_TOUCH ? 2.0e6 : 3.7e6, shadowSize: IS_TOUCH ? 2048 : 4096, shadowHalf: 230, shadowEvery: IS_TOUCH ? 2 : 1, detail: 1.0 },
};

// Default spawn: Tech Green, looking east. yaw is a compass heading in radians (0 = north, +pi/2 = east).
const SPAWN = { x: 0, z: 0, yaw: Math.PI / 2 };

const boot = {
  // loading status lines in the hive voice (the loading screen shows them uppercase); keep each <= 26 characters
  say: { ui: 'Building the hive UI', player: 'Hatching the player', ground: 'Pouring the ground', buildings: 'Raising the halls', trees: 'Planting the quad', landmarks: 'Raising the landmarks', dining_wars: 'Stocking Nav and Willage', buzz: 'Waking Buzz', wreck: 'Polishing the Wreck', traditions: 'Winding the steam whistle' },
  set(p, msg) {
    const bar = $('boot-bar');
    if (bar) bar.style.width = `${(p * 100).toFixed(1)}%`;
    if (window.rbBoot) window.rbBoot.set(p, msg);   // the comb, band, percentage and stage log (index.html)
    else if (msg && $('boot-msg')) $('boot-msg').textContent = msg;
  },
  fail(e) {
    console.error(e);
    window.rb.fatal = String(e && e.message ? e.message : e);
    const box = $('boot-err');
    if (box) { box.hidden = false; box.textContent = `Could not start: ${window.rb.fatal}`; }
  },
  done() {
    const b = $('boot'), sl = $('boot-slow');
    if (sl) sl.hidden = true;   // the slow notice must not outlive 'Hive ready'
    if (!b) return;
    if (params.has('snap')) { b.remove(); return; }   // snapshots: no exit overlay in the shot
    b.classList.add('done');   // #boot.done stops catching input at once; the exit animation fits in 800 ms
    setTimeout(() => b.remove(), 800);
  },
};

window.rb = { ready: false, fatal: null };
const slow = setTimeout(() => { const s = $('boot-slow'); if (s) s.hidden = false; }, 12000);

main().catch((e) => boot.fail(e));

async function main() {
  const canvas = $('c');
  const gl = canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: params.has('snap'), alpha: false, stencil: false });
  if (!gl) throw new Error('this needs WebGL 2. Try a recent Chrome, Edge, Firefox or Safari.');
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true });
  renderer.setClearColor(0x0b1a2e, 1);
  renderer.autoClear = true;
  // Reading the shader logs blocks at the first use of every program: only where somebody reads the console.
  renderer.debug.checkShaderErrors = params.has('snap') || params.has('dbg');
  // Opaque objects front to back, the ground last: what a building hides is never shaded.
  const late = (o) => (o.userData.late ? 1 : 0);
  renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || late(a.object) - late(b.object) || a.z - b.z || a.id - b.id);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;display:grid;place-items:center;background:#003057;color:#fff;font:16px ui-monospace,Menlo,monospace;z-index:99';
    box.innerHTML = '<button style="padding:14px 22px;border:1px solid #B3A369;background:transparent;color:#fff;font:inherit">Graphics reset. Tap to reload on Low.</button>';
    box.onclick = () => { localStorage.setItem('ramblin:quality', '"low"'); location.reload(); };
    document.body.appendChild(box);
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
  Promise.all([...pre.values(), ...lmPre.map(([, p]) => p)]).then(() => sessionStorage.removeItem('ramblin:retry'),
    () => { if (!sessionStorage.getItem('ramblin:retry')) window.rbBootRetry?.(); });

  boot.set(0.02, 'Downloading campus');
  const world = await loadData('./data/', (p) => boot.set(0.02 + p * 0.68));
  boot.set(0.72, 'Laying the comb');

  const scene = new THREE.Scene();
  scene.matrixWorldAutoUpdate = false;   // frame() updates world matrices once, before the shadow and main passes
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.3, 15000);
  camera.layers.enable(0);
  const shadow = createShadow(renderer, scene);
  const input = createInput(canvas);
  const audio = createAudio();
  const ui = createUI($('ui'));
  const t = world.terrain;
  const collide = createCollide({ x0: t.x0, z0: t.z0, x1: t.xMax, z1: t.zMax }, t.heightAt);

  // --------------------------------------------------------------- the shared context (AGENTS.md)
  const handlers = new Map();
  const save = {
    get(k, d) { try { const v = localStorage.getItem('ramblin:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('ramblin:' + k, JSON.stringify(v)); } catch {} },
  };
  const qName = params.get('q') || save.get('quality', IS_TOUCH ? 'medium' : 'high');
  const ctx = {
    THREE, params, renderer, scene, camera, canvas, U,
    look: { litMaterial, unlitMaterial, depthMaterial, lin, linV, GT, sunPosition, GLSL_LOOK, GLSL_COMMON },
    utils: { mergeGeometries },
    world, terrain: t, heightAt: t.heightAt, proj, unproj,
    collide, input, audio, ui, save, isTouch: IS_TOUCH || input.state.touch,
    quality: { ...(QUALITY[qName] || QUALITY.high), auto: save.get('autoQuality', true) },
    clock: { hour: Number(params.get('hour')) || save.get('hour', 16.5), speed: 1 / 180, paused: false, prevHour: 0 },
    state: 'loading',
    frame: 0, time: 0, dt: 0,
    errors: [],
    suppress: new Set(),
    named: new Set(),   // suppressed ids that keep their OSM name as a place (landmarks with meta.keepNames)
    treeless: [],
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
    setQuality(name, auto = ctx.quality.auto) {
      Object.assign(ctx.quality, QUALITY[name] || QUALITY.high, { auto });
      save.set('quality', ctx.quality.name); save.set('autoQuality', auto);
      autoScale = 1; shadow.configure(ctx.quality); resize(); ctx.emit('quality', ctx.quality);
    },
  };
  ctx.interact = createInteract(ctx);
  function report(where, e) {
    const msg = `[${where}] ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`;
    ctx.errors.push(msg);
    console.error(msg);
  }
  ctx.report = report;

  // --------------------------------------------------------------- avatar (player.js owns walking and the rig)
  const sp = (params.get('spawn') || '').split(',').map(Number);
  const spawn = sp.length >= 2 && sp.every(Number.isFinite) ? { x: sp[0], z: sp[1], yaw: sp.length > 2 ? (sp[2] * Math.PI) / 180 : SPAWN.yaw } : SPAWN;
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
    const got = await Promise.all(lmPre.map(([L, p]) => p.then(
      (mod) => { boot.set(0.72 + 0.04 * (++n / lmPre.length)); return { L, mod }; },
      (e) => { report(`landmark ${L.key} import`, e); return null; })));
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
          if (g) { g.name = g.name || `landmark:${key}`; scene.add(g); }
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
      for (const g of groups) { await breathe(); packGeometry(g); }
      landmarksWarm = warm(groups.flatMap(worn), camera).catch((e) => report('warm', e));   // while the next modules build
      continue;
    }
    try {
      const mod = await pre.get(name);
      const n0 = scene.children.length;
      const inst = await mod.init(ctx);
      if (inst && inst.update) updaters.push({ name, fn: inst.update });
      for (const o of scene.children.slice(n0)) renderer.compile(o, camera, scene);   // the browser compiles while the next modules build
    } catch (e) { report(`module ${name}`, e); }
    await breathe();
  }

  // --------------------------------------------------------------- what the main pass may skip
  ctx.layers.get('ground')?.traverse((o) => { o.userData.late = true; });
  // Landmarks and props that would cover only a few pixels (radius under 0.25% of their distance) leave the main pass
  // and come back at 0.3%, so nothing flickers at the limit. Only layer 0 changes: `visible` belongs to the modules and
  // shadows are cast on layer 1.
  let small = [], cells = null;   // cells: the wide meshes, cut into squares (after the first frame)
  const ball = new THREE.Sphere(), LAND = new THREE.Box3();
  scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.frustumCulled || !(o.layers.mask & 1)) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    small.push(o);
  });
  ctx.least = 0.0025;   // (regions.js raises it on the east side)
  function skipSmall() {
    let todo = 8;   // boxes a frame
    for (let i = 0; i < small.length; i++) {
      const o = small[i];
      if (ctx.lowEye) {   // in a street of the east side (regions.js): what stays low behind the houses and trees
        const m = o.matrixWorld.elements, at = o.userData.boxAt;
        if (at && (at.x !== m[12] || at.y !== m[13] || at.z !== m[14])) o.userData.worldBox = LAND;   // it moves (the Wreck, Buzz): never hidden as low
        let b = o.userData.worldBox;
        if (!b && todo-- > 0) o.userData.boxAt = { x: m[12], y: m[13], z: m[14] }, b = o.userData.worldBox = o.name.startsWith('ground:') || !o.geometry.attributes.position.array ? LAND : new THREE.Box3().setFromObject(o);   // (blocks of city free their arrays)
        if (b && b !== LAND && b.max.y - camera.position.y < lowLimit(b.distanceToPoint(camera.position))) { o.layers.disable(0); continue; }
      }
      ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
      const k = ball.radius / ball.center.distanceTo(camera.position);
      if (k < ctx.least) o.layers.disable(0); else if (k > ctx.least * 1.2) o.layers.enable(0);
    }
  }

  // --------------------------------------------------------------- resize and quality
  let autoScale = 1, emaMs = 16, slowFor = 0, fastFor = 0, lastW = 0, lastH = 0;
  function resize() {
    const w = innerWidth, h = innerHeight;
    const pr = Math.min(Math.min(devicePixelRatio || 1, ctx.quality.dpr), Math.sqrt(ctx.quality.maxPixels / (w * h))) * autoScale;
    const npr = Math.max(0.5, pr);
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
  const dead = new Set();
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
      if (m && !dead.has('mode')) { try { m.update(dt, ctx); } catch (e) { report(`mode ${ctx.avatar.mode}`, e); dead.add('mode'); } }
    }
    for (const u of updaters) {
      if (dead.has(u.name)) continue;
      try { u.fn(dt, ctx); } catch (e) { report(`update ${u.name}`, e); dead.add(u.name); }
    }
    ctx.interact.update();
    if (ctx.camOverride) {
      camera.position.copy(ctx.camOverride.pos);
      camera.lookAt(ctx.camOverride.look);
    } else {
      const drv = ctx.cameraDrivers[ctx.state] || ctx.cameraDrivers.play;
      try { drv(dt, ctx); } catch (e) { if (!dead.has('cam')) { report('camera', e); dead.add('cam'); } }
    }
    camera.updateMatrixWorld();
    sky.position.copy(camera.position);
    scene.updateMatrixWorld();
    // The look (sky colours, sun) only changes with the hour: recompute it when the hour has moved enough, else keep
    // the uniforms unchanged so three skips re-uploading them. Jumps (rb.hour, multiplayer sync, the 24 h wrap) recompute at once.
    if (Math.abs(c.hour - lookHour) > 0.002) { updateLook(c.hour, camera, ctx.time); lookHour = c.hour; }
    else { U.uCamPos.value.copy(camera.position); U.uTime.value = ctx.time; }
    if (ctx.state === 'play' || ctx.state === 'pause') focus.copy(ctx.avatar.pos);
    else { camera.getWorldDirection(fwd); focus.copy(camera.position).addScaledVector(fwd, 120); focus.y = t.heightAt(focus.x, focus.z); }
    shadow.update(focus, camera);
    skipSmall();
    cells?.look(camera, ctx.lowEye);
    renderer.render(scene, camera);
    input.endFrame();
  }

  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const ms = now - last;
    last = now;
    frame(Math.min(0.1, Math.max(0, ms / 1000)));   // the first rAF stamp can precede last
    // Auto quality: steer resolution from real frame times.
    emaMs = emaMs * 0.95 + Math.min(ms, 100) * 0.05;
    if (ctx.quality.auto && ctx.state === 'play') {
      if (emaMs > 21) { slowFor += ms; fastFor = 0; } else if (emaMs < 14) { fastFor += ms; slowFor = 0; } else { slowFor = fastFor = 0; }
      if (slowFor > 2000 && autoScale * 0.88 < 0.75 && ctx.quality.name !== 'low') {
        // next preset down instead of a blurry picture: this session only (not saved), never with more pixels than before
        slowFor = 0;
        const pr0 = renderer.getPixelRatio();
        Object.assign(ctx.quality, QUALITY[ctx.quality.name === 'high' ? 'medium' : 'low']);   // keeps ctx.quality.auto
        shadow.configure(ctx.quality);
        autoScale = 1; resize();
        autoScale = Math.min(1, (pr0 * 0.88) / renderer.getPixelRatio()); resize();
        ctx.emit('quality', ctx.quality);
      } else if (slowFor > 2000 && autoScale > 0.55) { autoScale *= 0.88; slowFor = 0; resize(); }
      if (fastFor > 5000 && autoScale < 1) { autoScale = Math.min(1, autoScale * 1.08); fastFor = 0; resize(); }
    }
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
    frames(n = 1) { for (let i = 0; i < n; i++) frame(1 / 60); return n; },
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
  const startPlay = params.has('play') || params.has('cam') || !ctx.cameraDrivers.title;
  ctx.avatar.pos.y = collide.groundAt(ctx.avatar.pos.x, ctx.avatar.pos.z);
  if (params.has('cam')) { const v = params.get('cam').split(',').map(Number); window.rb.cam(...v); }
  ctx.setState(startPlay ? 'play' : 'title');
  if (params.get('mode')) ctx.avatar.setMode(params.get('mode'));
  boot.set(0.97, 'Slow on first visit only');
  await new Promise((r) => setTimeout(r, 50));   // let the line above show
  await landmarksWarm;
  const still = [...ctx.landmarks.values()].map((L) => L.group).concat(ctx.layers.get('signals')).filter(Boolean);
  still.forEach(packGeometry);
  scene.updateMatrixWorld();
  // what a region replaces casts from squares of its own
  const farSets = RECTS.map(() => ({ on: true })), farLm = RECTS.map(() => []);
  for (const L of ctx.landmarks.values()) if (L.meta?.far && L.group) farLm[farOf(L.meta)].push(L.group);
  farSets.forEach((set, n) => shadow.bake([...(ctx.ground?.far[n] || []), ...(ctx.buildings?.far[n] || []), ...farLm[n]], set));
  shadow.bake([...still, ctx.layers.get('buildings'), ctx.layers.get('ground')].filter(Boolean));
  await breathe();
  const squares = createCells(gl), wide = squares.cut([ctx.layers.get('signals'), ctx.layers.get('buildings'), ...(ctx.layers.get('ground')?.children || []).filter((o) => !/:tile:/.test(o.name))].filter(Boolean));   // (a tile changes its geometry with the distance)
  small = small.filter((o) => !wide.has(o));
  // One frame of the game that draws nothing, so that everything stands where it belongs; then all there is, whatever
  // the view, goes to the graphics card a little at a time (warm.js) before the player looks round.
  const eyes = [camera, shadow.camera], masks = eyes.map((c) => c.layers.mask);
  for (const c of eyes) c.layers.mask = 0;
  frame(1 / 60);
  eyes.forEach((c, i) => { c.layers.mask = masks[i]; });
  await warm(worn(scene), camera, null, (k) => boot.set(0.97 + 0.02 * k)).catch((e) => report('warm', e));
  if (shadow.target) await warm(shadow.worn(), shadow.camera, shadow.target).catch((e) => report('warm shadows', e));
  cells = squares;
  freeCanvases(renderer, still);
  shadow.redraw();
  frame(1 / 60);
  boot.set(1, 'Hive ready');
  clearTimeout(slow);
  boot.done();
  window.rb.ready = true;
  ctx.emit('ready', {});
  requestAnimationFrame(loop);
  // Downtown and the east side in detail, loaded while you play. ?nodt: without them.
  if (!only && !params.has('nodt')) import('./regions/regions.js').then((m) => m.start(ctx, { shadow, farSets, updaters, small })).catch((e) => report('regions', e));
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
