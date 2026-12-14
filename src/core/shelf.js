// Phones: what is too far off to be drawn leaves the graphics card. Its numbers are read back and wait in the page, deflated to
// about a seventh, until somebody comes near again. A pack is a list of meshes that go and come together, out of sight:
//   const p = shelf.pack(meshes[, put[, textures]]);   once keep has been their buffers' onUpload (freeArrays; index.isIndex = true)
//   if (shelf.want(p, near)) ...    every frame: true while it is on the card. Show it only then, and only while near.
// A little is done per frame, one pack after the other, those that come before those that go. Nothing else may free or
// change the geometry. Where the browser cannot deflate there is no shelf (createShelf returns null) and all of it stays.
// textures: painted ones whose canvas is gone (freeCanvases) and that nothing outside the pack draws with. They go the same way
// and come back with their mips, before the pack is up.
const PIECE = 1 << 17, READ = 1 << 19;   // bytes deflated, and read back from the graphics card, in one go: some ms on a phone

async function through(stream, data, step, rest, turn = (u) => u) {
  const out = new Response(stream.readable).arrayBuffer(), w = stream.writable.getWriter();
  for (let i = 0; i < data.length; i += step) { w.write(turn(data.subarray(i, i + step))).catch(() => {}); await w.ready; await rest(); }
  w.close().catch(() => {});
  return new Uint8Array(await out);
}
// A buffer of numbers of `size` bytes, `stride` of them a vertex, deflates twice as well as the steps from vertex to vertex, all
// first bytes before all second ones. Piece by piece, each for itself.
const words = (u, size) => new ({ 1: Uint8Array, 2: Uint16Array, 4: Uint32Array })[size](u.buffer);
const piece = (size, stride) => Math.floor(PIECE / (size * stride)) * size * stride;
export function deflate(data, size, stride, rest = () => {}) {
  const row = size * stride;
  return through(new CompressionStream('deflate'), data, piece(size, stride), rest, (part) => {
    const u = part.slice(), a = words(u, size), o = new Uint8Array(u.length), n = u.length / row;
    for (let i = a.length - 1; i >= stride; i--) a[i] -= a[i - stride];
    for (let k = 0, j = 0; k < row; k++) for (let i = k; j < (k + 1) * n; i += row) o[j++] = u[i];
    return o;
  });
}
export async function inflate(data, size, stride, rest = () => {}) {
  const all = await through(new DecompressionStream('deflate'), data, PIECE, rest), row = size * stride, step = piece(size, stride);
  for (let at = 0; at < all.length; at += step) {
    const o = all.slice(at, at + step), u = new Uint8Array(o.length), a = words(u, size), n = o.length / row;
    for (let k = 0, j = 0; k < row; k++) for (let i = k; j < (k + 1) * n; i += row) u[i] = o[j++];
    for (let i = stride; i < a.length; i++) a[i] += a[i - stride];
    all.set(u, at);
    await rest();
  }
  return all;
}

// Draws one mesh outside the picture: its buffers go to the graphics card now, not all together in the first frame that shows them.
// Into a pixel of its own with a plain material, never the canvas: while main.js holds the picture after a jump, a draw on the
// canvas would show a black one. (Its own program is made once; the mesh's are there already.)
export const createPut = (renderer, camera, THREE) => {
  const rt = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), stub = new THREE.MeshBasicMaterial();
  return (o) => {
    const { frustumCulled, visible, material } = o, { mask } = o.layers, was = renderer.getRenderTarget();
    o.frustumCulled = false; o.visible = true; o.layers.enable(0); o.material = stub;
    renderer.setRenderTarget(rt); renderer.render(o, camera); renderer.setRenderTarget(was);
    o.frustumCulled = frustumCulled; o.visible = visible; o.layers.mask = mask; o.material = material;
  };
};

// put: the above. report(where, error).
export function createShelf(renderer, put, report) {
  if (typeof CompressionStream === 'undefined' || typeof DecompressionStream === 'undefined') return null;
  const gl = renderer.getContext(), packs = [];
  // Textures: the size and format each was made with (three.js makes them with texStorage2D), and a framebuffer to read them.
  const made = new WeakMap(), storage = gl.texStorage2D, fb = gl.createFramebuffer();
  gl.texStorage2D = function (t, l, f, w, h) { if (t === gl.TEXTURE_2D) made.set(gl.getParameter(gl.TEXTURE_BINDING_2D), [w, h, f]); return storage.apply(gl, arguments); };
  // read(t, y, n, out): n rows of level 0 from y as RGBA bytes, as stored. A browser that turns sRGB into linear ones on the way
  // keeps its sRGB textures on the card (WebGL on ANGLE does not).
  const read = (t, y, n, out) => {
    const was = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    const ok = gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    if (ok) gl.readPixels(0, y, out.length / 4 / n, n, gl.RGBA, gl.UNSIGNED_BYTE, out);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, was);
    return ok;
  };
  const raw = (() => {
    const t = gl.createTexture(), b = gl.getParameter(gl.TEXTURE_BINDING_2D), o = new Uint8Array(4);
    gl.bindTexture(gl.TEXTURE_2D, t); storage.call(gl, gl.TEXTURE_2D, 1, gl.SRGB8_ALPHA8, 1, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([100, 100, 100, 255]));
    gl.bindTexture(gl.TEXTURE_2D, b);
    const ok = read(t, 0, 1, o) && o[0] === 100;
    gl.deleteTexture(t);
    return ok;
  })();
  const FORMATS = [gl.RGBA8, gl.R8, raw && gl.SRGB8_ALPHA8];
  // A texture that can go: [GL texture, width, height]
  const glOf = (t) => { const g = renderer.properties.get(t).__webglTexture, m = g && made.get(g); return m && t.image?.width <= 1 && FORMATS.includes(m[2]) ? [g, m[0], m[1]] : null; };
  // The onUpload of every buffer: remember where it lies (asked of the page, not of the card) and let the array go.
  function keep() {
    this.kept = { type: this.array.constructor, n: this.array.byteLength, gl: gl.getParameter(this.isIndex ? gl.ELEMENT_ARRAY_BUFFER_BINDING : gl.ARRAY_BUFFER_BINDING) };
    this.array = null;
  }
  const all = ({ geometry: g }) => [...Object.values(g.attributes), g.index].map((a) => a?.data || a).filter(Boolean);
  const buffers = (meshes) => new Set(meshes.flatMap(all).filter((b) => b.kept || b.onUploadCallback === keep));
  const frame = () => new Promise((r) => { const id = setTimeout(r, 200); requestAnimationFrame(() => { clearTimeout(id); const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); }); });   // after the frame is drawn (a hidden tab has no frames)
  let t0 = 0, hurry = false, at = null, open = false, rush = 0;
  const coming = () => packs.some((q) => q.on && !q.up);
  const urgent = () => performance.now() < rush && coming();   // just arrived and not all there yet: main.js holds the picture meanwhile
  const rest = async () => { if (performance.now() - t0 > (hurry || urgent() ? 40 : performance.now() < rush ? 16 : 4)) { await frame(); t0 = performance.now(); } };

  async function goes(p) {
    const held = [], pics = [];
    p.meshes = p.meshes.filter((m) => all(m).every((b) => b.kept || b.array));   // (what could not come back stays)
    for (const b of buffers(p.meshes)) {
      const a = b.array, type = a?.constructor || b.kept.type, raw = a ? new Uint8Array(a.buffer, a.byteOffset, a.byteLength) : new Uint8Array(b.kept.n);
      if (!a) for (let at = 0; at < raw.length; at += READ) {   // (a piece at a time: one read of many MB stops the page)
        gl.bindBuffer(gl.COPY_READ_BUFFER, b.kept.gl);
        gl.getBufferSubData(gl.COPY_READ_BUFFER, at, raw, at, Math.min(READ, raw.length - at));
        gl.bindBuffer(gl.COPY_READ_BUFFER, null);
        await rest();
        if (p.on || urgent()) return;   // (what is wanted at once comes first; this one goes again later)
      }
      held.push([b, await deflate(raw, type.BYTES_PER_ELEMENT, b.isIndex ? 1 : b.stride || b.itemSize, rest), type]);
      if (p.on || urgent() || gl.isContextLost()) return;   // somebody came back meanwhile
    }
    for (const t of p.tex) {
      const g = glOf(t);
      if (!g) continue;
      const [tex, w, h] = g, raw = new Uint8Array(w * h * 4), rows = Math.max(1, Math.floor(READ / (w * 4)));
      for (let y = 0; y < h; y += rows) {
        if (!read(tex, y, Math.min(rows, h - y), raw.subarray(y * w * 4, Math.min(h, y + rows) * w * 4))) break;
        await rest();
        if (p.on || urgent()) return;
      }
      pics.push([t, { z: await deflate(raw, 1, 4, rest), w, h }]);
      if (p.on || urgent() || gl.isContextLost()) return;
    }
    for (const [b, z, type] of held) { b.kept = { type, n: b.kept?.n || b.array.byteLength, z }; b.array = null; }
    for (const [t, kept] of pics) { t.userData.shelf = kept; t.dispose(); }
    for (const m of p.meshes) m.geometry.dispose();
    p.up = false;
  }
  async function comes(p) {
    for (const m of p.meshes) {
      for (const b of buffers([m])) if (b.kept?.z) {
        const raw = await inflate(b.kept.z, b.kept.type.BYTES_PER_ELEMENT, b.isIndex ? 1 : b.stride || b.itemSize, rest);
        b.array = new b.kept.type(raw.buffer); b.kept.z = null;
      }
      (p.put || put)(m);
      await rest();
    }
    for (const t of p.tex) if (t.userData.shelf) {   // as it was: the numbers as read, the mips made again
      const { z, w, h } = t.userData.shelf, raw = await inflate(z, 1, 4, rest), was = t.image;
      await frame(); t0 = performance.now();   // the upload and its mips start a task of their own (about 20 ms on a phone)
      t.image = new ImageData(new Uint8ClampedArray(raw.buffer), w, h);
      t.flipY = t.premultiplyAlpha = false;
      t.needsUpdate = true;
      renderer.initTexture(t);
      t.image = was; t.userData.shelf = null;
      await rest();
    }
    p.up = true;
  }
  async function run() {
    for (;;) {
      const p = packs.find((q) => q.on && !q.up) || packs.find((q) => !q.on && q.up);
      if (!p) break;
      await rest();
      try { await (p.on ? comes(p) : goes(p)); } catch (e) { report('shelf', e); packs.splice(packs.indexOf(p), 1); }
    }
    at = null;
  }
  return {
    keep,
    pack(meshes, put, tex = []) { const p = { meshes, put, tex, on: true, up: true }; packs.push(p); return p; },
    want(p, on) { if (open && p.on !== on) { p.on = on; at ??= run(); } return p.up; },
    rush() { rush = performance.now() + 4000; },   // somebody has just arrived from afar: more of it per frame
    coming,   // something wanted is not on the graphics card yet
    start() { open = true; },   // once all there is has been drawn (warm.js)
    async settle() { hurry = true; while (at) await at; hurry = false; },   // for tests and pictures
  };
}
