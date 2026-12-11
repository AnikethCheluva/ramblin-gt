// The first draw with a shader program makes the browser's graphics process build a pipeline: up to 0.4 s each on a first
// visit, some 100 of them, one after another, and any GL call that returns something waits for them (the page stood still
// for 5 to 8 s). So while the loading screen is up every mesh is drawn once into a single pixel, a few programs at a
// time, and in between the page waits for the graphics card without blocking. It also uploads geometry and textures.
import * as THREE from 'three';
import { wait } from './breathe.js';

const MB = 1048576, PORTION = 8 * MB;   // one unit of work: a new program, or this much geometry

export function createWarm(renderer, scene) {
  const gl = renderer.getContext(), used = new Set(), one = new THREE.Object3D();
  one.matrixWorldAutoUpdate = false;

  // Marks this point in the work of the graphics card; reached() waits for a mark.
  const mark = () => { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return s; };
  async function reached(s) {
    const t = performance.now();
    while (s && !gl.isContextLost() && performance.now() - t < 10000 && gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED) await wait();
    gl.deleteSync(s);
    return performance.now() - t;
  }
  // Runs fn for one mesh that wears m, in the state the real pass has (the render target is part of a program's key).
  function dressed([o, m], target, fn) {
    const own = o.material, prev = renderer.getRenderTarget();
    o.material = m; renderer.setRenderTarget(target);
    try { return fn(o); } finally { o.material = own; renderer.setRenderTarget(prev); }
  }
  // Starts the compiler where needed (the browser does that beside the page) and returns the mesh's programs.
  const programs = (pair, camera, target) => dressed(pair, target, (o) => {
    renderer.compile({ traverse: (fn) => fn(o), traverseVisible() {} }, camera, scene);
    return [].concat(pair[1]).map((m) => renderer.properties.get(m).currentProgram).filter(Boolean);
  });
  const bytes = (g) => Object.values(g.attributes).concat(g.index || []).reduce((s, a) => s + (a.array?.byteLength || 0), 0);

  function draw(pair, camera, target) {
    dressed(pair, target, (o) => {
      const { visible, frustumCulled, count, children } = o, { autoClear } = renderer;
      o.visible = true; o.frustumCulled = false; renderer.autoClear = false;
      if (count === 0) o.count = 1;   // instances none of which is in view now
      renderer.setScissor(0, 0, 1, 1); renderer.setScissorTest(true);   // the canvas only: the shadow map is cleared anyway
      one.children = [o]; o.children = [];   // its parts have their own turn
      renderer.render(one, camera);
      one.children = [];
      renderer.setScissorTest(false);
      o.visible = visible; o.frustumCulled = frustumCulled; o.children = children; renderer.autoClear = autoClear;
      if (count === 0) o.count = 0;
    });
  }

  // pairs: [mesh, material]. Resolves when all have been drawn; step(0..1) reports how far it is.
  return async function warm(pairs, camera, target = null, step = () => {}) {
    const eye = camera.clone();
    eye.layers.enableAll();
    const all = new Set();
    let room = 1, left = 1, done = 0, t = performance.now(), ahead = null;
    const pause = async () => { if (performance.now() - t > 40) { await wait(); t = performance.now(); } };
    for (const pair of pairs) { for (const p of programs(pair, eye, target)) all.add(p); await pause(); }   // start every compiler first
    for (const p of all) {   // what three.js asks about a program once: asked during the draws, it would wait for them
      while (!p.isReady() && !gl.isContextLost()) await wait();
      p.getUniforms(); p.getAttributes();
      await pause();
    }
    for (const pair of pairs) {
      const fresh = programs(pair, eye, target).filter((p) => !used.has(p));
      fresh.forEach((p) => used.add(p));
      draw(pair, eye, target);
      step(++done / pairs.length);
      left -= fresh.length + bytes(pair[0].geometry) / PORTION;
      if (left > 0 && performance.now() - t < 40) continue;
      // One portion is always queued behind the one at work, so the card never waits for the page. Nothing new for this
      // graphics card (a later visit): take bigger portions, up to 8. Slow: back to one.
      const next = mark();
      room = (await reached(ahead)) < 30 ? Math.min(8, room * 2) : 1;
      ahead = next; left = room; t = performance.now();
    }
    await reached(ahead);
  };
}
