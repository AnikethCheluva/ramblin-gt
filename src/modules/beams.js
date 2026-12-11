// Short beams of light where you can walk into a building or start a minigame: a quarter taller than a person. The colours
// are those of the map (BEAM). An item of ctx.interact gets one with `beam: BEAM.…`; `room`: it stands in that room
// (landmarks/interiors.js); `beamAt`: where, if not at `pos`.
import * as THREE from 'three';

export const BEAM = { door: '#FFC82E', game: '#E06BC0', station: '#1FD79B' };
export const HEIGHT = 1.25 * 1.75, FAR = 110;   // metres: 1.25 people (player.js HEIGHT), and where a beam has faded out
const RADIUS = 0.3, MOST = 48;

// Which items have a beam now: outdoors where nothing is being played, in a room those of the room.
export const shown = (it, { playing, room }) => !!it.beam && !playing && (it.room || null) === (room || null);

export async function init(ctx) {
  const { look, avatar: A } = ctx;
  const geo = new THREE.CylinderGeometry(RADIUS * 1.15, RADIUS, HEIGHT, 14, 1, true).translate(0, HEIGHT / 2, 0);
  const col = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3);
  geo.setAttribute('aC', col);
  const mesh = new THREE.InstancedMesh(geo, look.unlitMaterial({
    fog: false, transparent: true, depthWrite: false,
    vertexPars: 'attribute vec3 aC; varying vec3 vC; varying vec3 vO;',
    vertexWorld: 'vC = aC; vO = position;',
    fragmentPars: 'varying vec3 vC; varying vec3 vO;',
    // soft at its sides, strong at the ground, gone at the top; it also fades where the camera stands in it
    fragmentMain: `
      vec3 d = uCamPos - vWorld; float far = length(d), up = clamp(vO.y / ${HEIGHT.toFixed(3)}, 0.0, 1.0);
      float side = abs(dot(normalize(vO.xz), normalize(d.xz + 1e-4)));
      alpha = (0.2 + 0.8 * side * side) * (0.95 * pow(1.0 - up, 0.9) + 0.2 * (1.0 - smoothstep(0.0, 0.05, up)))
        * smoothstep(0.6, 2.0, far) * (1.0 - smoothstep(${(FAR * 0.7).toFixed(1)}, ${FAR.toFixed(1)}, far));
      albedo = vC; emissive = vC * 0.35;`,
  }), MOST);
  mesh.name = 'beams'; mesh.frustumCulled = false; mesh.layers.enable(5);   // 5: rooms
  mesh.renderOrder = 3; mesh.count = 0;
  ctx.scene.add(mesh);

  const m = new THREE.Matrix4(), c = new THREE.Color();
  let wait = 0;
  return {
    update(dt) {
      if ((wait -= dt) > 0) return;
      wait = 0.25;   // doors and lines stand still; downtown lifts some of them when it loads
      const visit = ctx.interiors?.visit, now = { playing: ctx.state === 'title' || (!!ctx.activity && ctx.activity !== visit), room: ctx.inside?.key };
      let n = 0;
      for (const it of ctx.interact.items()) {
        if (n === MOST || !shown(it, now)) continue;
        const p = it.beamAt || it.pos;
        if (Math.hypot(p.x - A.pos.x, p.z - A.pos.z) > FAR + 10 || Math.abs(p.y - A.pos.y) > FAR) continue;
        mesh.setMatrixAt(n, m.makeTranslation(p.x, p.y, p.z));
        c.copy(look.lin(it.beam)); col.setXYZ(n++, c.r, c.g, c.b);
      }
      mesh.count = n; mesh.instanceMatrix.needsUpdate = col.needsUpdate = true;
    },
  };
}
