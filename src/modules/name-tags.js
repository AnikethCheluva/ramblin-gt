import * as THREE from 'three';

// The other players' name tags: one texture and one draw call for all of them. Each looks like a sprite above the head, drawn
// over the world at a constant size on the screen.
const W = 256, H = 48, COLS = 2;   // a tag's cell in the texture
export function createTags(ctx) {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  const tags = [], order = [];   // tags: by cell, null where one is free
  let rows = 0, at = null, cell = null;
  const uniforms = { map: { value: null }, uSize: { value: new THREE.Vector2() }, uCell: { value: new THREE.Vector2() } };
  const mesh = new THREE.Mesh(new THREE.InstancedBufferGeometry(), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: `
      attribute vec3 aAt, aCell; uniform vec2 uSize, uCell; varying vec2 vUv;   // aCell: column, row from below, anchor
      void main() {
        vUv = (aCell.xy + uv) * uCell;
        vec4 p = viewMatrix * vec4(aAt, 1.0);
        p.xy += (position.xy - vec2(0.0, aCell.z - 0.5)) * uSize * -p.z;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform sampler2D map; varying vec2 vUv;
      void main() {
        gl_FragColor = texture2D(map, vUv);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.name = 'name-tags';
  mesh.frustumCulled = false; mesh.visible = false;
  mesh.renderOrder = 10;
  mesh.layers.enable(5);   // interiors.js LAYER: drawn indoors too
  ctx.scene.add(mesh);
  const resize = () => { const k = Math.max(1, 700 / innerHeight); uniforms.uSize.value.set(0.16 * k, 0.03 * k); };   // a share of the screen's height, more on low screens
  resize();
  ctx.on('resize', resize);

  function paint({ slot, text }) {
    const x = (slot % COLS) * W, y = Math.floor(slot / COLS) * H;
    g.clearRect(x, y, W, H);
    g.font = '600 24px system-ui, sans-serif';
    const w = Math.min(248, g.measureText(text).width + 24);
    g.fillStyle = 'rgba(0,26,51,0.78)';
    g.fillRect(x + 128 - w / 2, y + 6, w, 36);
    g.fillStyle = '#B3A369';
    g.fillRect(x + 128 - w / 2, y + 40, w, 2);
    g.fillStyle = '#fff';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, x + 128, y + 25, 232);
    uniforms.map.value.needsUpdate = true;
  }
  function grow() {   // room for 12 tags, then twice as many each time
    rows = rows * 2 || 6;
    canvas.width = W * COLS; canvas.height = H * rows;   // also wipes it
    uniforms.uCell.value.set(1 / COLS, 1 / rows);
    uniforms.map.value?.dispose();
    uniforms.map.value = new THREE.CanvasTexture(canvas);
    uniforms.map.value.colorSpace = THREE.SRGBColorSpace;
    const attribute = () => new THREE.InstancedBufferAttribute(new Float32Array(rows * COLS * 3), 3).setUsage(THREE.DynamicDrawUsage);
    mesh.geometry.dispose();
    mesh.geometry = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
    mesh.geometry.setAttribute('aAt', at = attribute());
    mesh.geometry.setAttribute('aCell', cell = attribute());
    for (const tag of tags) if (tag) paint(tag);
  }
  return {
    // root: the player's object. y: height over it. anchor: 0.5, less puts the tag higher on the screen (names stack).
    make(root, text) {
      const slot = tags.includes(null) ? tags.indexOf(null) : tags.length;
      const tag = { root, text, slot, y: 2.15, anchor: 0.5, visible: true, depth: 0, set(t) { tag.text = t; paint(tag); }, dispose() { tags[slot] = null; } };
      tags[slot] = tag;
      if (slot >= rows * COLS) grow(); else paint(tag);
      return tag;
    },
    update() {   // once a frame, when the players stand where they are drawn
      const v = ctx.camera.matrixWorldInverse.elements;
      order.length = 0;
      for (const tag of tags) {
        if (!tag?.visible || !(tag.root.layers.mask & ctx.camera.layers.mask)) continue;   // layers: in another room (interiors.js)
        const p = tag.root.position;
        tag.depth = v[2] * p.x + v[6] * (p.y + tag.y) + v[10] * p.z + v[14];
        order.push(tag);
      }
      order.sort((a, b) => a.depth - b.depth);   // far to near
      order.forEach((tag, i) => {
        const p = tag.root.position;
        at.setXYZ(i, p.x, p.y + tag.y, p.z);
        cell.setXYZ(i, tag.slot % COLS, rows - 1 - Math.floor(tag.slot / COLS), tag.anchor);
      });
      mesh.visible = order.length > 0;
      if (!mesh.visible) return;
      mesh.geometry.instanceCount = order.length;
      at.needsUpdate = cell.needsUpdate = true;
    },
  };
}
