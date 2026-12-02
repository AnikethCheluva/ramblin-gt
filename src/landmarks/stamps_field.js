// Roe Stamps Field: the lit, fenced synthetic-turf recreation field between the CRC parking deck and 6th Street
// (research/athletics.md, S01-S03, C01, A01). The ground module paints the OSM pitch and track on the terrain,
// which dips a few metres toward 6th Street, so the field is rebuilt here as a LEVEL turf deck (walkable) with a
// concrete edge down to the grade, multi-sport lines and the perimeter lane painted in the shader, six tall light
// masts, and a black fence with windscreens on the street sides. Two draw calls: the opaque field and the
// see-through chain-link.
import { geoBuilder, toWorld } from './crc.js';

export const meta = {
  key: 'stamps_field',
  name: 'Roe Stamps Field',
  osmIds: [],
  anchor: [-589, -238],
  facts: [
    'Lit multi-sport synthetic turf with a running loop',
    'Also called SAC Field, after the old Student Athletic Center',
    'New turf in 2025-26 over an existing stormwater detention vault',
  ],
};

// Field frame: same long-axis bearing as the CRC; u along the field (east), v across it (south).
const AX = (93.8 * Math.PI) / 180, OX = -589, OZ = -238;
const Y0 = 10.85;                                   // playing level (DEM under the pitch: 10.1 - 11.1)
const UW = -101.0, UE = 100.7, VNF = -41.7, VSF = 42.0;  // deck = fence line (OSM fence, plus the south side)
const TURF = 0, CONC = 1, PLAIN = 2, FAB = 3, LAMP = 4;
const POLES = [[-72, 43.6, -1], [-24, 43.6, -1], [22, 43.6, -1], [72, 43.6, -1], [22, -45.7, 1], [71, -45.7, 1]];

export async function build(ctx) {
  const { THREE } = ctx;
  const W = toWorld(OX, OZ, AX);
  const hAt = (u, v) => { const p = W(u, v); return ctx.heightAt(p[0], p[1]); };
  // Level everywhere except along the south-east edge, where the grade climbs toward the deck and the lane follows it.
  const deckY = (u, v) => Math.max(Y0, hAt(u, v) + 0.15);
  const L = (h) => { const c = ctx.look.lin(h); return [c.r, c.g, c.b]; };
  const col = { turf: L('#3B7434'), conc: L('#A29E95'), galv: L('#9DA2A5'), black: L('#1E1F20'), fab: L('#1D2622'), lamp: L('#5B5F63') };
  const G = geoBuilder();
  const Q = G.quad;

  // ---------------------------------------------------------------- turf deck and its concrete edge
  const us = [], vs = [];
  for (let i = 0; i <= 50; i++) us.push(UW + ((UE - UW) * i) / 50);
  for (let j = 0; j <= 21; j++) vs.push(VNF + ((VSF - VNF) * j) / 21);
  const ys = vs.map((v) => us.map((u) => deckY(u, v)));
  G.surface(vs.map((v, j) => us.map((u, i) => [u, ys[j][i], v])), [0, 1, 0], col.turf, TURF, 0);
  const skirt = (pts, nx, nz) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ua, va, ya] = pts[i], [ub, vb, yb] = pts[i + 1];
      const g = Math.min(hAt(ua, va), hAt(ub, vb)) - 0.4;
      if (Math.min(ya, yb) - g < 0.45) continue;
      Q([[ua, g, va], [ub, g, vb], [ub, yb, vb], [ua, ya, va]], col.conc, CONC, [[ua + va, g], [ub + vb, g], [ub + vb, yb], [ua + va, ya]], 0, [nx, 0, nz]);
    }
  };
  skirt(us.map((u, i) => [u, VNF, ys[0][i]]), 0, -1);
  skirt(us.map((u, i) => [u, VSF, ys[21][i]]), 0, 1);
  skirt(vs.map((v, j) => [UW, v, ys[j][0]]), -1, 0);
  skirt(vs.map((v, j) => [UE, v, ys[j][50]]), 1, 0);
  // concrete steps outside the gates where the path is lower than the turf (risers <= 0.25 m, so walkers step up)
  const stepBoxes = [];
  const steps = (u0, u1, v0, v1, du, dv) => {
    const g = hAt(u0 + du * 3, v0 + dv * 3), n = Math.ceil((Y0 - g) / 0.25 - 0.01) - 1;
    for (let i = 1; i <= n; i++) {
      const y = Y0 - ((Y0 - g) * i) / (n + 1), a = [u0 + du * (i - 1) * 0.8, v0 + dv * (i - 1) * 0.8], b = [u1 + du * i * 0.8, v1 + dv * i * 0.8];
      const box = [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1]), y];
      G.box(box[0], box[1], g - 0.5, y, box[2], box[3], col.conc, CONC, col.conc, CONC);
      stepBoxes.push(box);
    }
  };
  steps(UE, UE, -15.2, -12.2, 1, 0);
  steps(-91.3, -88.3, VSF, VSF, 0, 1);

  // ---------------------------------------------------------------- fence: black posts and rails, chain-link mesh
  // Runs along the deck edge (OSM fence east, north, west; the south side faces the CRC deck, C01). Gates where the
  // paths come in. Windscreens on the street sides (6th Street, Ferst Drive).
  const M = geoBuilder();
  const FH = 3.0, inset = 0.15;
  const runs = [
    { a: [UE - inset, VSF - inset], b: [UE - inset, VNF + inset], gaps: [[-15.2, -12.2]], screen: true },
    { a: [UE - inset, VNF + inset], b: [UW + inset, VNF + inset], gaps: [], screen: true },
    { a: [UW + inset, VNF + inset], b: [UW + inset, VSF - inset], gaps: [], screen: false },
    { a: [UW + inset, VSF - inset], b: [UE - inset, VSF - inset], gaps: [[-91.3, -88.3], [76.3, 79.3]], screen: false },
  ];
  const fenceSegs = [];
  for (const r of runs) {
    const du = r.b[0] - r.a[0], dv = r.b[1] - r.a[1], len = Math.hypot(du, dv), eu = du / len, ev = dv / len;
    const alongU = Math.abs(du) > Math.abs(dv);
    // pieces between gates, in run distance
    const gaps = r.gaps.map(([g0, g1]) => {
      const t0 = alongU ? (g0 - r.a[0]) / eu : (g0 - r.a[1]) / ev, t1 = alongU ? (g1 - r.a[0]) / eu : (g1 - r.a[1]) / ev;
      return [Math.min(t0, t1), Math.max(t0, t1)];
    }).sort((x, y) => x[0] - y[0]);
    const pieces = [];
    let t = 0;
    for (const [g0, g1] of gaps) { pieces.push([t, g0]); t = g1; }
    pieces.push([t, len]);
    // outward normal: away from the field centre
    const nrm = [-ev, eu];
    const mid = [r.a[0] + du / 2, r.a[1] + dv / 2];
    if (nrm[0] * mid[0] + nrm[1] * mid[1] < 0) { nrm[0] = -nrm[0]; nrm[1] = -nrm[1]; }
    for (const [t0, t1] of pieces) {
      const n = Math.max(1, Math.round((t1 - t0) / 3.0));
      let prev = null;
      for (let i = 0; i <= n; i++) {
        const tt = t0 + ((t1 - t0) * i) / n, u = r.a[0] + eu * tt, v = r.a[1] + ev * tt, y = deckY(u, v);
        G.beam([u, y - 0.2, v], [u, y + FH, v], i === 0 || i === n ? 0.05 : 0.035, col.black, PLAIN);
        if (prev) {
          G.beam([prev[0], prev[2] + FH - 0.03, prev[1]], [u, y + FH - 0.03, v], 0.03, col.black, PLAIN);
          G.beam([prev[0], prev[2] + 0.12, prev[1]], [u, y + 0.12, v], 0.02, col.black, PLAIN);
          M.quad([[prev[0], prev[2] + 0.05, prev[1]], [u, y + 0.05, v], [u, y + FH - 0.05, v], [prev[0], prev[2] + FH - 0.05, prev[1]]], col.black, 0,
            [[prev[3], 0], [tt, 0], [tt, FH], [prev[3], FH]], 0, [nrm[0], 0, nrm[1]]);
          if (r.screen) {
            const o = 0.04;
            Q([[prev[0] + nrm[0] * o, prev[2] + 0.15, prev[1] + nrm[1] * o], [u + nrm[0] * o, y + 0.15, v + nrm[1] * o], [u + nrm[0] * o, y + 1.95, v + nrm[1] * o], [prev[0] + nrm[0] * o, prev[2] + 1.95, prev[1] + nrm[1] * o]],
              col.fab, FAB, [[prev[3], 0], [tt, 0], [tt, 1.8], [prev[3], 1.8]], 0, [nrm[0], 0, nrm[1]]);
            Q([[u - nrm[0] * o, y + 0.15, v - nrm[1] * o], [prev[0] - nrm[0] * o, prev[2] + 0.15, prev[1] - nrm[1] * o], [prev[0] - nrm[0] * o, prev[2] + 1.95, prev[1] - nrm[1] * o], [u - nrm[0] * o, y + 1.95, v - nrm[1] * o]],
              col.fab, FAB, [[tt, 0], [prev[3], 0], [prev[3], 1.8], [tt, 1.8]], 0, [-nrm[0], 0, -nrm[1]]);
          }
        }
        prev = [u, v, y, tt];
      }
      fenceSegs.push([r.a[0] + eu * t0, r.a[1] + ev * t0, r.a[0] + eu * t1, r.a[1] + ev * t1]);
    }
  }

  // ---------------------------------------------------------------- light masts (four south, two north; S01, A01)
  for (const [u, v, f] of POLES) {
    const g = hAt(u, v), top = g + 22.5;
    G.cyl(u, v, g - 0.4, g + 0.6, 0.55, 0.55, 8, col.conc, CONC);
    G.cyl(u, v, g + 0.6, top, 0.3, 0.16, 8, col.galv, PLAIN);
    // head: a frame of two rails carrying 2 x 4 floodlights, aimed at the field
    const hv = v + f * 0.35;
    G.beam([u - 2.1, top + 0.1, hv], [u + 2.1, top + 0.1, hv], 0.07, col.galv, PLAIN);
    G.beam([u - 2.1, top + 1.3, hv], [u + 2.1, top + 1.3, hv], 0.07, col.galv, PLAIN);
    G.beam([u, top - 0.2, v], [u, top + 1.5, hv], 0.09, col.galv, PLAIN);
    G.box(u - 2.2, u + 2.2, top - 0.15, top + 1.75, Math.min(hv, hv - f * 0.12), Math.max(hv, hv - f * 0.12), col.galv, PLAIN, col.galv, PLAIN);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const x = u - 1.5 + i, y = top + 0.1 + j * 1.2, z = hv + f * 0.2;
      G.box(x - 0.32, x + 0.32, y - 0.1, y + 0.45, Math.min(z, z + f * 0.5), Math.max(z, z + f * 0.5), col.lamp, LAMP, col.lamp, LAMP);
    }
  }

  // ---------------------------------------------------------------- meshes
  const group = new THREE.Group();
  const place = (mesh, name) => {
    mesh.position.set(OX, 0, OZ);
    mesh.rotation.y = Math.PI / 2 - AX;
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    mesh.name = name;
    group.add(mesh);
    return mesh;
  };
  const field = place(new THREE.Mesh(G.build(THREE), fieldMaterial(ctx)), 'stamps_field');
  const mesh = place(new THREE.Mesh(M.build(THREE), linkMaterial(ctx, THREE)), 'stamps_field:fence');
  mesh.renderOrder = 2;
  ctx.castShadow(field);

  // ---------------------------------------------------------------- collision ('stamps_field:...'), trees kept off
  const c = ctx.collide;
  const ring = (pts) => { const r = new Float32Array(pts.length); for (let i = 0; i < pts.length; i += 2) { const p = W(pts[i], pts[i + 1]); r[i] = p[0]; r[i + 1] = p[1]; } return r; };
  c.addPolygon(ring([UW, VNF, UE, VNF, UE, VSF, UW, VSF]), { top: Y0, bottom: Y0 - 6, id: 'stamps_field:turf' });
  for (const [u0, u1, v0, v1, y] of stepBoxes) c.addPolygon(ring([u0, v0, u1, v0, u1, v1, u0, v1]), { top: y, bottom: y - 3, id: 'stamps_field:steps' });
  for (const [ua, va, ub, vb] of fenceSegs) {
    const du = ub - ua, dv = vb - va, l = Math.hypot(du, dv);
    if (l < 0.2) continue;
    const nu = (-dv / l) * 0.12, nv = (du / l) * 0.12;
    c.addPolygon(ring([ua + nu, va + nv, ub + nu, vb + nv, ub - nu, vb - nv, ua - nu, va - nv]), { top: Y0 + 3.5, bottom: Y0 - 8, id: 'stamps_field:fence', walkable: false });
  }
  for (const [u, v] of POLES) { const p = W(u, v); c.addCircle(p[0], p[1], 0.6, { top: hAt(u, v) + 22, bottom: hAt(u, v) - 2, id: 'stamps_field:mast', walkable: false }, 8); }
  ctx.treeless.push(ring([UW - 2.5, VNF - 2.5, UE + 2.5, VNF - 2.5, UE + 2.5, VSF + 2.5, UW - 2.5, VSF + 2.5]));
  for (const [u, v] of POLES) ctx.treeless.push(ring([u - 2.5, v - 2.5, u + 2.5, v - 2.5, u + 2.5, v + 2.5, u - 2.5, v + 2.5]));
  return group;
}

// ------------------------------------------------------------------ materials
const HELPERS = /* glsl */ `
float sfThin(float d, float hw, float aa) { return (1.0 - smoothstep(hw - aa, hw + aa, d)) * min(1.0, hw / aa); }
float sfIn(float x, float a, float b, float aa) { return clamp(min(x - a, b - x) / aa + 0.5, 0.0, 1.0); }
float sfRect(vec2 p, vec2 a, vec2 b) { vec2 c = 0.5 * (a + b), h = 0.5 * (b - a); vec2 q = abs(p - c) - h; return abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0)); }
float sfSeg(vec2 p, vec2 a, vec2 b) { vec2 ab = b - a; float h = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0); return length(p - a - ab * h); }`;

function fieldMaterial(ctx) {
  const lv = ctx.look.linV;
  return ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: /* glsl */ `
varying vec4 vK;
uniform vec3 uLane, uWhite, uBlue, uYellow, uLamp;
${HELPERS}`,
    fragmentMain: /* glsl */ `
{
  float k = vK.x;
  vec2 p = vK.yz;
  float aa = max(max(fwidth(p.x), fwidth(p.y)), 1e-3);
  if (k < 0.5) {
    // turf: mowing stripes and grain fade out with distance; the running lane around it is a darker turf
    float near = 1.0 - smoothstep(0.4, 2.0, aa);
    float lane = 1.0 - sfIn(p.x, -93.0, 93.2, aa) * sfIn(p.y, -37.2, 38.4, aa);
    vec3 c = vColor * (1.0 + 0.03 * near * (mod(floor((p.x + 100.0) / 6.0), 2.0) * 2.0 - 1.0)) * (0.94 + 0.1 * vnoise(p * 0.11));
    c = mix(c, uLane * (0.94 + 0.08 * vnoise(p * 0.3)), lane);
    float hw = 0.06, w = 0.0, b = 0.0, y = 0.0;
    // soccer (white), east half: touchlines, halfway line, centre circle, penalty and goal areas, arcs
    w = max(w, sfThin(sfRect(p, vec2(-21.0, -35.0), vec2(89.0, 29.0)), hw, aa));
    w = max(w, sfThin(sfSeg(p, vec2(34.0, -35.0), vec2(34.0, 29.0)), hw, aa));
    w = max(w, sfThin(abs(length(p - vec2(34.0, -3.0)) - 9.15), hw, aa));
    w = max(w, sfThin(length(p - vec2(34.0, -3.0)), 0.15, aa));
    w = max(w, sfThin(sfRect(p, vec2(-21.0, -23.16), vec2(-4.5, 17.16)), hw, aa));
    w = max(w, sfThin(sfRect(p, vec2(72.5, -23.16), vec2(89.0, 17.16)), hw, aa));
    w = max(w, sfThin(sfRect(p, vec2(-21.0, -12.16), vec2(-15.5, 6.16)), hw, aa));
    w = max(w, sfThin(sfRect(p, vec2(83.5, -12.16), vec2(89.0, 6.16)), hw, aa));
    w = max(w, sfThin(abs(length(p - vec2(-10.0, -3.0)) - 9.15), hw, aa) * step(-4.5, p.x));
    w = max(w, sfThin(abs(length(p - vec2(78.0, -3.0)) - 9.15), hw, aa) * step(p.x, 72.5));
    // lane edge (white)
    w = max(w, sfThin(sfRect(p, vec2(-93.0, -37.2), vec2(93.2, 38.4)), 0.05, aa));
    // full-field boundary and midline (blue), lacrosse creases on the west half (yellow)
    b = max(sfThin(sfRect(p, vec2(-91.0, -36.0), vec2(91.0, 36.5)), hw, aa), sfThin(sfSeg(p, vec2(0.0, -36.0), vec2(0.0, 36.5)), hw, aa));
    y = max(sfThin(abs(length(p - vec2(-73.0, -3.0)) - 2.74), hw, aa), sfThin(abs(length(p - vec2(-45.0, -3.0)) - 2.74), hw, aa));
    float fade = 1.0 - smoothstep(0.25, 1.2, aa);
    c = mix(c, uBlue, b * fade * 0.85);
    c = mix(c, uYellow, y * fade * 0.9);
    c = mix(c, uWhite, w * mix(0.35, 0.95, fade));
    albedo = c;
    // floodlit at night
    float pool = sfIn(p.x, -100.0, 100.0, 6.0) * sfIn(p.y, -41.0, 41.5, 6.0);
    emissive += (albedo * 0.75 + vec3(0.012, 0.014, 0.012)) * uNight * pool * (0.82 + 0.18 * vnoise(p * 0.04));
  } else if (k < 1.5) {
    albedo = vColor * (0.9 + 0.12 * vnoise(vWorld.xz * 0.5 + vWorld.y)) * (1.0 - 0.08 * sfThin(abs(fract(vWorld.y / 1.2) - 0.5) * 1.2, 0.02, fwidth(vWorld.y) + 1e-3));
  } else if (k < 2.5) {
    albedo = vColor;
  } else if (k < 3.5) {
    // windscreen fabric: seams every 3 m, slight sheen variation
    albedo = vColor * (0.92 + 0.12 * vnoise(p * vec2(0.6, 2.0))) * (1.0 - 0.25 * sfThin(abs(fract(p.x / 3.0) - 0.5) * 3.0, 0.03, aa));
  } else {
    // floodlight: dark housing by day, bright warm lens by night
    albedo = vColor;
    emissive += uLamp * uNight * (0.6 + 2.4 * step(0.5, -n.y + 0.9));
  }
}`,
    uniforms: {
      uLane: { value: lv('#31652E') }, uWhite: { value: lv('#E9E9E2') }, uBlue: { value: lv('#2F62B8') },
      uYellow: { value: lv('#E3C23C') }, uLamp: { value: lv('#FFE9C2') },
    },
  });
}

// Chain-link: a diamond wire pattern in alpha that fades to its average coverage with distance.
function linkMaterial(ctx, THREE) {
  return ctx.look.litMaterial({
    vertexColors: true,
    vertexPars: 'attribute vec4 aK; varying vec4 vK;',
    vertexMain: 'vK = aK;',
    fragmentPars: `varying vec4 vK;\n${HELPERS}`,
    fragmentMain: /* glsl */ `
{
  vec2 p = vK.yz;
  float aa = max(max(fwidth(p.x), fwidth(p.y)), 1e-4);
  float d1 = abs(fract((p.x + p.y) / 0.071) - 0.5) * 0.071, d2 = abs(fract((p.x - p.y) / 0.071) - 0.5) * 0.071;
  float wire = max(sfThin(d1, 0.003, aa), sfThin(d2, 0.003, aa));
  float far = smoothstep(0.02, 0.09, aa);
  alpha = mix(wire, 0.22, far) * sfIn(p.y, 0.0, 3.0, aa);
  if (alpha < 0.02) discard;
  albedo = vColor;
}`,
    side: THREE.DoubleSide, transparent: true, depthWrite: false,
  });
}
