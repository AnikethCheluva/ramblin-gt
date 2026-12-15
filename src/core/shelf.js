// Phones: what is too far off to be drawn leaves the graphics card. Its numbers are read back and wait in the page, deflated to
// about a seventh, until somebody comes near again. A pack is a list of meshes that go and come together, out of sight:
//   const p = shelf.pack(meshes[, put]);   once keep has been their buffers' onUpload (freeArrays; index.isIndex = true)
//   if (shelf.want(p, near)) ...    every frame: true while it is on the card. Show it only then, and only while near.
//   await shelf.settle([p])         in a hurry: everything, or until p is there (what goes waits meanwhile)
// A little is done per frame, one pack after the other, those that come before those that go. Nothing else may free or
// change the geometry. Where the browser cannot deflate there is no shelf (createShelf returns null) and all of it stays.
const PIECE = 1 << 17, READ = 1 << 19;   // bytes deflated, and read back from the graphics card, in one go: some ms on a phone

async function through(stream, data, step, rest, turn = (u) => u) {
  const out = new Response(stream.readable).arrayBuffer(), w = stream.writable.getWriter();
  for (let i = 0; i < data.length; i += step) { w.write(turn(data.subarray(i, i + step))).catch(() => {}); await w.ready; await rest(); }
  w.close().catch(() => {});
  return new Uint8Array(await out);
}
// A buffer of numbers of `size` bytes, `stride` of them a vertex, deflates twice as well as the steps from vertex to vertex, all
// first bytes before all second ones. Piece by piece, each for itself (read back through one scratch piece).
const words = (u, size) => new ({ 1: Uint8Array, 2: Uint16Array, 4: Uint32Array })[size](u.buffer, u.byteOffset, u.length / size);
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
  const U = new Uint8Array(Math.min(step, all.length));   // (a piece is read whole before it is written back: it is read in place)
  for (let at = 0; at < all.length; at += step) {
    const o = all.subarray(at, at + step), u = U.subarray(0, o.length), a = words(u, size), n = o.length / row;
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
  const urgent = () => (hurry || performance.now() < rush) && coming();   // just arrived (main.js holds the picture), or waited for, and not all there yet
  const rest = async () => { if (performance.now() - t0 > (hurry || urgent() ? 40 : performance.now() < rush ? 16 : 4)) { await frame(); t0 = performance.now(); } };

  async function goes(p) {
    const held = [];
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
    for (const [b, z, type] of held) { b.kept = { type, n: b.kept?.n || b.array.byteLength, z }; b.array = null; }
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
    pack(meshes, put) { const p = { meshes, put, on: true, up: true }; packs.push(p); return p; },
    want(p, on) { if (open && p.on !== on) { p.on = on; at ??= run(); } return p.up; },
    rush() { rush = performance.now() + 4000; },   // somebody has just arrived from afar: more of it per frame
    coming,   // something wanted is not on the graphics card yet
    start() { open = true; },   // once all there is has been drawn (warm.js)
    async settle(p) { hurry = true; while (at && !p?.up) await (p ? frame() : at); hurry = false; },   // all of it (tests and pictures), or until pack p is there
  };
}
