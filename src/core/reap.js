// What nobody uses any more is put away while you play, so hours of play need no more room than the first minutes.
//   leave({ pos, home, out(), back() })   a vehicle the player may leave anywhere. out(): it stands away from home with nobody
//       in it; back(): put it home. Left alone for ALONE s it goes, unseen: never near you, in a game, or in your view.
// Rooms and the two big game props that nobody has seen for IDLE s give their vertex buffers back, one a second. three uploads
// them again when they show, behind the room's fade or before the countdown.
import * as THREE from 'three';

export const NEAR = 60, ALONE = 180, IDLE = 300;   // m, s, s
const BIG = /^(interior:|baja$|parade:entries$)/;
const things = [], seenAt = new WeakMap();   // object -> ctx.time, Infinity once its buffers are gone
export const leave = (thing) => { things.push(Object.assign(thing, { t: 0 })); };

const drop = ({ geometry: g }) => { if (g && Object.values(g.attributes).every((a) => a.array || a.data?.array) && g.index?.array !== null) g.dispose(); };   // some have freed their arrays: they could not come back

const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere(undefined, 6);
let T = 0;
export function tick(ctx, dt) {
  if (ctx.state !== 'play' || (T += dt) < 1) return;
  const step = T;
  T = 0;
  const p = ctx.avatar.pos;
  let framed = false;
  const seen = (at) => {   // at.y may be missing: on the ground
    ball.center.set(at.x, Number.isFinite(at.y) ? at.y : ctx.heightAt(at.x, at.z), at.z);
    if (ball.center.distanceToSquared(ctx.camera.position) > 1500 * 1500) return false;
    if (!framed) { frustum.setFromProjectionMatrix(pv.multiplyMatrices(ctx.camera.projectionMatrix, ctx.camera.matrixWorldInverse)); framed = true; }
    return frustum.intersectsSphere(ball);
  };
  for (const o of things) {
    if (!o.out() || o.pos.distanceToSquared(p) < NEAR * NEAR) { o.t = 0; continue; }
    if (ctx.activity || (o.t += step) < ALONE || seen(o.pos) || seen(o.home)) continue;
    o.t = 0;
    o.back();
  }
  for (const o of ctx.scene.children) {
    if (!BIG.test(o.name)) continue;
    if (o.visible || !seenAt.has(o)) seenAt.set(o, ctx.time);
    else if (ctx.time - seenAt.get(o) > IDLE) { seenAt.set(o, Infinity); o.traverse(drop); return; }
  }
}
