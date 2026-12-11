// What the camera can see, with slack so that a list made from it stays good while the camera moves a little.
// Four side planes are enough: they meet at the eye, so what lies behind the camera is outside one of them.
import * as THREE from 'three';

const LOWEST = -40;   // m, under all ground (its lowest point is -38): no shadow falls further
const m4 = new THREE.Matrix4(), frustum = new THREE.Frustum();

export function createView(move = 0, turn = 0) {   // slack: metres of travel, radians of turn
  const P = new Float64Array(16), eye = new THREE.Vector3(), aim = new THREE.Quaternion(), wide = turn && Math.sin(turn * 1.1 + 0.005), still = Math.cos(turn / 2);
  let fx = 0, fy = 0;
  const away = (x, y, z) => { const a = x - eye.x, b = y - eye.y, c = z - eye.z; return Math.sqrt(a * a + b * b + c * c); };   // (Math.hypot leaves garbage)
  const view = {
    set(camera) {
      frustum.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (let i = 0; i < 4; i++) { const p = frustum.planes[i]; P[i * 4] = p.normal.x; P[i * 4 + 1] = p.normal.y; P[i * 4 + 2] = p.normal.z; P[i * 4 + 3] = p.constant; }
      eye.copy(camera.position); aim.copy(camera.quaternion);
      fx = camera.projectionMatrix.elements[0]; fy = camera.projectionMatrix.elements[5];
    },
    // Has the camera used up the slack (or zoomed out by 0.5%)?
    stale(camera) {
      const e = camera.projectionMatrix.elements;
      return Math.abs(aim.dot(camera.quaternion)) < still - 1e-9 || eye.distanceToSquared(camera.position) > move * move || e[0] < fx * 0.995 || e[5] < fy * 0.995;
    },
    // Is the ball (THREE.Sphere) in view? With `sun` (unit vector to the light): is it, or the shadow it casts?
    sees(ball, sun) {
      const { x, y, z } = ball.center, r = ball.radius, far = sun ? (y + r - LOWEST) / sun.y : 0, s = move + r + (wide && wide * (away(x, y, z) + r + far));
      for (let i = 0; i < 16; i += 4) {
        let d = P[i] * x + P[i + 1] * y + P[i + 2] * z + P[i + 3];
        if (sun) d -= Math.min(0, P[i] * sun.x + P[i + 1] * sun.y + P[i + 2] * sun.z) * far;
        if (d < -s) return false;
      }
      return true;
    },
    // The same for a box (middle m, half size e).
    seesBox(m, e, sun) {
      const far = sun ? (m.y + e.y - LOWEST) / sun.y : 0, s = move + (wide && wide * (away(m.x, m.y, m.z) + e.x + e.y + e.z + far));
      for (let i = 0; i < 16; i += 4) {
        const a = P[i], b = P[i + 1], c = P[i + 2];
        let d = a * m.x + b * m.y + c * m.z + P[i + 3] + Math.abs(a) * e.x + Math.abs(b) * e.y + Math.abs(c) * e.z;
        if (sun) d -= Math.min(0, a * sun.x + b * sun.y + c * sun.z) * far;
        if (d < -s) return false;
      }
      return true;
    },
  };
  return view;
}
