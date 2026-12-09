// The Biltmore, 817 West Peachtree St NW (opened 1924; Leonard Schultze of Schultze & Weaver). Georgia Tech has
// owned it since 2016 (Biltmore Innovation Center). Research: research/tech_square.md and the photos b01-b09
// (2009-2019 street and aerial views, the 1925 WSB brochure image) plus Commons "Biltmore ATL.jpg".
// What they show, and what is built here:
// - A long red-brown tapestry-brick slab along W Peachtree with a rear wing on 5th St NE and a centre block that
//   rises about two storeys higher, all on the OSM part outlines (the duplicate part w886034011 is skipped).
// - A cream limestone base storey, limestone quoins at every corner, string courses, a regular grid of white
//   multi-pane sash windows, cream pediments over the second-floor windows, round-arched top-floor windows and a
//   heavy projecting cornice; a grey standing-seam roof behind it. Windows, stone and pediments are painted in the
//   shader; the cornice is real geometry.
// - The two-storey W Peachtree portico: a limestone ground storey, paired columns, an entablature and a balustrade.
// - The two BILTMORE signs: tall tapering square steel lattice towers (built 1925 to hold WSB's antenna, 95 m
//   apart), one at each end of the slab, set back at its rear (east) edge. B-I-L-T-M-O-R-E is stacked down the
//   west face of each, upright letters, red by day and lit red neon at night. The letters are single open channel
//   letters, so from the east they read mirror-reversed. Tower height and letter size are estimates from photos.
// One merged mesh with one material, plus a small additive glow mesh that is only drawn at night.
import { geoBuilder } from './crc.js';

export const meta = {
  key: 'biltmore',
  name: 'The Biltmore',
  osmIds: ['w886034013'],
  anchor: [957, -251],
  facts: [
    'Opened 1924 as a grand hotel; Schultze & Weaver, architects',
    'Its roof towers held the WSB radio antenna from 1925',
    'The red BILTMORE letters were restored and relit in 1999',
    'Owned by Georgia Tech since 2016; now an innovation hub',
  ],
};

// Surface kinds (aK.x).
const WALL = 0, ROOF = 1, STONE = 2, SIGN = 3, STEEL = 4, BALUS = 5, PODIUM = 6;
// The parts we draw (the outline w886034013 holds them all; w886034011 repeats w886034004 and is skipped).
const PARTS = ['w42792956', 'w886034004', 'w42792949', 'w886034006', 'w886034012', 'w886034007'];
// Building axis along the W Peachtree front (heading 4.64 deg, north) and the way the front faces (west).
const AX = 0.0809, AZ = -0.9967, WX = -0.9967, WZ = -0.0809;
const FH = 4.55;          // storey height: (h - 1.4) / levels for the three tall parts
const CORN = 1.6;         // frieze and cornice depth below the roof line
// Sign towers: centres, base height, height to the top of the lattice, half widths at the base and top.
const TOWERS = [[963.3, -303.0], [956.2, -207.5]];
const TH = 31, WB = 3.4, WT = 0.55;
// Letters: 8 cells of CELL metres on a 256 x 1152 px atlas (128 px per cell, half a cell of margin top and bottom).
const CELL = 2.9, SIGN_W = 2 * CELL, SIGN_H = 9 * CELL, SIGN_TOP = 30.0, SIGN_OFF = 0.35;

let halo = null;

export async function build(ctx) {
  const { THREE, look } = ctx;
  const L = (h) => { const c = look.lin(h); return [c.r, c.g, c.b]; };
  const byId = new Map(ctx.world.buildings.map((b) => [b.id, b]));
  const parts = PARTS.map((id) => byId.get(id)).filter(Boolean);
  if (!parts.length) return null;
  const pad = parts[0].pad;
  const G = geoBuilder();
  const BRICK = L('#7E4A3A'), BRICK_LOW = L('#7A4C3E'), LIME = L('#D6CBB3'), ROOFC = L('#8D9295'), FLAT = L('#9C978C'), STEELC = L('#2E3236'), RED = L('#C23B45');

  // point in a flat ring (crossing test)
  const inside = (r, x, z) => {
    let c = false;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      if ((r[i + 1] > z) !== (r[j + 1] > z) && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
    }
    return c;
  };
  // top of the tallest other part over (x, z), or -Infinity
  const topAt = (self, x, z) => {
    let t = -Infinity;
    for (const p of parts) if (p !== self && p.pad + p.h > t && inside(p.ring, x, z)) t = p.pad + p.h;
    return t;
  };

  // ------------------------------------------------------------------ walls, cornices, roofs
  for (const p of parts) {
    const r = p.ring, n = r.length / 2, top = p.pad + p.h, tall = p.h > 30;
    const col = tall ? BRICK : BRICK_LOW, co = tall ? 0.9 : 0.35, par = tall ? 0.6 : 0.3;
    // outward edge normals and mitred cornice offsets at each vertex
    const nrm = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, dx = r[j * 2] - r[i * 2], dz = r[j * 2 + 1] - r[i * 2 + 1], l = Math.hypot(dx, dz) || 1;
      nrm.push([dz / l, -dx / l]);
    }
    const mit = [];
    for (let i = 0; i < n; i++) {
      const a = nrm[(i + n - 1) % n], b = nrm[i], d = 1 + a[0] * b[0] + a[1] * b[1];
      let mx = (a[0] + b[0]) / Math.max(d, 0.2), mz = (a[1] + b[1]) / Math.max(d, 0.2);
      const ml = Math.hypot(mx, mz);
      if (ml > 2.5) { mx *= 2.5 / ml; mz *= 2.5 / ml; }
      mit.push([mx * co, mz * co]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, x0 = r[i * 2], z0 = r[i * 2 + 1], x1 = r[j * 2], z1 = r[j * 2 + 1];
      const len = Math.hypot(x1 - x0, z1 - z0), [nx, nz] = nrm[i];
      if (len < 0.05) continue;
      // split into short pieces so a lower neighbour hides only the wall it really covers
      const segs = Math.max(1, Math.ceil(len / 4));
      for (let k = 0; k < segs; k++) {
        const f0 = k / segs, f1 = (k + 1) / segs;
        const ax = x0 + (x1 - x0) * f0, az = z0 + (z1 - z0) * f0, bx = x0 + (x1 - x0) * f1, bz = z0 + (z1 - z0) * f1;
        const adj = topAt(p, (ax + bx) / 2 + nx * 0.35, (az + bz) / 2 + nz * 0.35);
        if (adj >= top - 0.01) continue;
        const yb = Math.max(Math.min(ctx.heightAt(ax, az), ctx.heightAt(bx, bz)) - 0.6, adj);
        const s0 = len * f0, s1 = len * f1, yt = top + par;
        G.quad([[ax, yb, az], [bx, yb, bz], [bx, yt, bz], [ax, yt, az]], col, WALL,
          [[s0, yb - top], [s1, yb - top], [s1, yt - top], [s0, yt - top]], len, [nx, 0, nz]);
        // inner face of the parapet
        G.quad([[bx, top, bz], [ax, top, az], [ax, yt, az], [bx, yt, bz]], LIME, STONE, null, 0, [-nx, 0, -nz]);
        // cornice: soffit, front and a sloped top back to the parapet
        const ox0 = ax + mit[i][0] + (mit[j][0] - mit[i][0]) * f0, oz0 = az + mit[i][1] + (mit[j][1] - mit[i][1]) * f0;
        const ox1 = bx + mit[i][0] + (mit[j][0] - mit[i][0]) * f1, oz1 = bz + mit[i][1] + (mit[j][1] - mit[i][1]) * f1;
        const c0 = top - (tall ? 1.0 : 0.45), c1 = top - (tall ? 0.25 : 0.1);
        G.quad([[ax, c0, az], [bx, c0, bz], [ox1, c0, oz1], [ox0, c0, oz0]], LIME, STONE, null, 0, [0, -1, 0]);
        G.quad([[ox0, c0, oz0], [ox1, c0, oz1], [ox1, c1, oz1], [ox0, c1, oz0]], LIME, STONE, null, 0, [nx, 0, nz]);
        G.quad([[ox0, c1, oz0], [ox1, c1, oz1], [bx, yt, bz], [ax, yt, az]], LIME, STONE, null, 0, norm3([nx * (yt - c1), co, nz * (yt - c1)]));
      }
    }
    // roof: grey standing seam on the tall parts, a flat membrane on the low ones
    G.hpoly(r, top, tall ? ROOFC : FLAT, ROOF);
  }

  // ------------------------------------------------------------------ helpers in the building frame
  // (a, b) = metres north along the front and west out of it, around a centre (cx, cz)
  const at = (cx, cz, a, b) => [cx + AX * a + WX * b, cz + AZ * a + WZ * b];
  // oriented block from a0..a1, b0..b1, y0..y1; open bottom. kW, if given, is the kind of the west face.
  const block = (cx, cz, a0, a1, b0, b1, y0, y1, c, k, top = true, kW = k) => {
    const q = [at(cx, cz, a0, b0), at(cx, cz, a1, b0), at(cx, cz, a1, b1), at(cx, cz, a0, b1)];
    const ns = [[-AX, -AZ], [-WX, -WZ], [AX, AZ], [WX, WZ]];   // sides facing south, east, north, west
    [[3, 0], [0, 1], [1, 2], [2, 3]].forEach(([i, j], e) => {
      const p = q[i], d = q[j], l = Math.hypot(d[0] - p[0], d[1] - p[1]);
      G.quad([[p[0], y0, p[1]], [d[0], y0, d[1]], [d[0], y1, d[1]], [p[0], y1, p[1]]], c, e === 3 ? kW : k,
        [[0, y0], [l, y0], [l, y1], [0, y1]], y1, [ns[e][0], 0, ns[e][1]]);
    });
    if (top) G.quad(q.map((v) => [v[0], y1, v[1]]), c, k, null, 0, [0, 1, 0]);
  };

  // ------------------------------------------------------------------ the W Peachtree portico
  // On the slab's west face just north of 5th St NW: a limestone ground storey, paired columns over it, the
  // entablature and a balustrade on top. Face point at z -256: x = 939.1 + 9.8 * (256 - 191.9) / 120.8.
  const PX = 939.1 + (9.8 * (256 - 191.9)) / 120.8, PZ = -256, PA = 12.4, PD = 3.8;
  const g = Math.min(ctx.heightAt(...at(PX, PZ, -PA, PD)), ctx.heightAt(...at(PX, PZ, PA, PD)));
  const yL = g + 4.6, yC = g + 12.6, yE = g + 13.8, yB = g + 14.9;
  // the ground storey; its west face gets square windows and the glazed entrance doors in the shader (PODIUM)
  block(PX, PZ, -PA, PA, -0.2, PD, g - 0.6, yL, LIME, STONE, true, PODIUM);
  // the dark flat canopy over the entrance doors
  block(PX, PZ, -4, 4, PD, PD + 2, g + 3.5, g + 3.75, L('#2A2C2E'), STONE);
  for (let pc = -10; pc <= 10; pc += 4) {
    for (const o of [-0.45, 0.45]) {
      const [x, z] = at(PX, PZ, pc + o, PD - 0.75);
      G.cyl(x, z, yL, yC, 0.38, 0.33, 10, LIME, STONE);
    }
  }
  block(PX, PZ, -PA, PA, -0.2, PD, yC, yE, LIME, STONE);
  // the entablature's underside
  {
    const q = [at(PX, PZ, -PA, -0.2), at(PX, PZ, -PA, PD), at(PX, PZ, PA, PD), at(PX, PZ, PA, -0.2)];
    G.quad(q.map((v) => [v[0], yC, v[1]]), LIME, STONE, null, 0, [0, -1, 0]);
  }
  // balustrade along the front and both ends (both faces of each run)
  for (const [a0, a1, b0, b1] of [[-PA, PA, PD - 0.3, PD], [-PA, -PA + 0.3, 0, PD], [PA - 0.3, PA, 0, PD]]) block(PX, PZ, a0, a1, b0, b1, yE, yB, LIME, BALUS);
  ctx.treeless.push(new Float32Array([...at(PX, PZ, -PA - 1, -0.5), ...at(PX, PZ, PA + 1, -0.5), ...at(PX, PZ, PA + 1, PD + 2.3), ...at(PX, PZ, -PA - 1, PD + 2.3)]));

  // ------------------------------------------------------------------ the sign towers
  const hw = (h) => WB + ((WT - WB) * h) / TH;                   // half width at height h above the base
  const signQuads = [];                                         // corners of each front sign quad, for the glow
  for (const [cx, cz] of TOWERS) {
    const base = topAt(null, cx, cz);
    const P = (a, b, h) => { const [x, z] = at(cx, cz, a, b); return [x, base + h, z]; };
    const corner = (h, i) => { const w = hw(h), s = [[1, 1], [-1, 1], [-1, -1], [1, -1]][i]; return P(s[0] * w, s[1] * w, h); };
    const NP = 10;
    for (let i = 0; i < 4; i++) G.beam(corner(-0.3, i), corner(TH, i), 0.17, STEELC, STEEL);
    for (let k = 0; k <= NP; k++) {
      const h = (TH * k) / NP;
      for (let i = 0; i < 4; i++) G.beam(corner(h, i), corner(h, (i + 1) % 4), 0.07, STEELC, STEEL);
      if (k === NP) break;
      const h1 = (TH * (k + 1)) / NP;
      for (let i = 0; i < 4; i++) {
        G.beam(corner(h, i), corner(h1, (i + 1) % 4), 0.05, STEELC, STEEL);
        G.beam(corner(h, (i + 1) % 4), corner(h1, i), 0.05, STEELC, STEEL);
      }
    }
    // cap and mast
    {
      const [x, , z] = P(0, 0, 0);
      G.cone(x, z, base + TH, base + TH + 1.6, WT * 1.42, 4, STEELC, STEEL);
      G.cyl(x, z, base + TH + 1.2, base + TH + 4.5, 0.11, 0.06, 6, STEELC, STEEL);
    }
    // the letters: one quad in the plane of the tapering west face, upright text, u = 0 at the north (left) edge
    const h0 = SIGN_TOP - SIGN_H, w0 = hw(h0) + SIGN_OFF, w1 = hw(SIGN_TOP) + SIGN_OFF;
    const BL = P(SIGN_W / 2, w0, h0), BR = P(-SIGN_W / 2, w0, h0), TR = P(-SIGN_W / 2, w1, SIGN_TOP), TL = P(SIGN_W / 2, w1, SIGN_TOP);
    const sn = norm3([WX, (WB - WT) / TH, WZ]);
    const st = [[0, 0], [1, 0], [1, 1], [0, 1]];
    G.quad([BL, BR, TR, TL], RED, SIGN, st, 0, sn);
    // the backs of the same letters, seen mirror-reversed from the east (q = 1: dimmer at night)
    const bk = (p) => [p[0] - WX * 0.06, p[1], p[2] - WZ * 0.06];
    G.quad([bk(BL), bk(BR), bk(TR), bk(TL)], RED, SIGN, st, 1, [-sn[0], -sn[1], -sn[2]]);
    const fw = (p) => [p[0] + sn[0] * 0.12, p[1] + sn[1] * 0.12, p[2] + sn[2] * 0.12];
    signQuads.push([fw(BL), fw(BR), fw(TR), fw(TL)]);
    ctx.collide.addBox(cx, cz, 2.6, 2.6, Math.atan2(WZ, -WX), { top: base + TH, bottom: base, id: 'biltmore:tower' + cz.toFixed(0), walkable: false });
  }

  // ------------------------------------------------------------------ collision: every part, roofs walkable
  for (const p of parts) ctx.collide.addPolygon(p.ring, { top: p.pad + p.h, bottom: p.y0 - 3, id: 'biltmore:' + p.id });
  {
    const q = [at(PX, PZ, -PA, 0), at(PX, PZ, PA, 0), at(PX, PZ, PA, PD), at(PX, PZ, -PA, PD)];
    ctx.collide.addPolygon(ccw(q), { top: yE, bottom: g - 3, id: 'biltmore:portico' });
  }

  // ------------------------------------------------------------------ meshes
  const tex = letterAtlas(THREE);
  const geo = G.build(THREE);
  const mesh = new THREE.Mesh(geo, bodyMaterial(look, tex, pad));
  mesh.name = 'biltmore:body';
  mesh.matrixAutoUpdate = false;
  const group = new THREE.Group();
  group.name = 'landmark:biltmore';
  group.add(mesh);
  ctx.castShadow(mesh, look.depthMaterial({
    ...VERT, uniforms: { uText: { value: tex } }, fragmentPars: 'varying vec4 vK; uniform sampler2D uText;',
    depthMain: 'if (int(vK.x + 0.5) == 3 && texture2D(uText, vK.yz).r < 0.4) discard;',
  }));

  // night glow: the same letters, blurred, added on top (drawn only when uNight > 0)
  {
    const P = [], UV = [], I = [];
    for (const q of signQuads) {
      const b = P.length / 3;
      q.forEach((v) => P.push(...v));
      UV.push(0, 0, 1, 0, 1, 1, 0, 1);
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    hg.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    hg.setIndex(I);
    hg.computeBoundingSphere();
    halo = new THREE.Mesh(hg, look.unlitMaterial({
      uniforms: { uText: { value: tex }, uNeon: { value: look.linV('#FF1A0A') } },
      vertexPars: 'varying vec2 vUv;', vertexMain: 'vUv = uv;',
      fragmentPars: 'varying vec2 vUv; uniform sampler2D uText; uniform vec3 uNeon;',
      fragmentMain: 'vec4 t = texture2D(uText, vUv); albedo = vec3(0.0); emissive = uNeon * (t.r * 0.33 + t.g * 0.48 + t.b * 0.21) * uNight;',
      fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    halo.name = 'biltmore:glow';
    halo.matrixAutoUpdate = false;
    halo.renderOrder = 2;
    halo.visible = ctx.U.uNight.value > 0.02;
    group.add(halo);
  }
  return group;
}

export function update(dt, ctx) {
  if (halo) halo.visible = ctx.U.uNight.value > 0.02;
}

function norm3(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
// flat ring with positive signed area from [[x, z], ...]
function ccw(q) {
  let a = 0;
  for (let i = 0; i < q.length; i++) { const j = (i + 1) % q.length; a += q[i][0] * q[j][1] - q[j][0] * q[i][1]; }
  return new Float32Array((a >= 0 ? q : [...q].reverse()).flat());
}

// B-I-L-T-M-O-R-E stacked in a 256 x 1152 canvas, one letter per 128 px cell, half a cell of margin top and bottom.
// Red channel: the sharp letters (fattened with a stroke so they survive mip-mapping at a distance); green: a soft
// blur for the neon glow; blue: a wide faint blur.
function letterAtlas(THREE) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 1152;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'lighter';
  const draw = (colour, blur, stroke) => {
    g.filter = blur ? `blur(${blur}px)` : 'none';
    g.fillStyle = colour; g.strokeStyle = colour; g.lineWidth = stroke; g.lineJoin = 'round';
    g.font = 'bold 124px Arial, Helvetica, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    [...'BILTMORE'].forEach((ch, i) => {
      const y = 64 + i * 128 + 70;
      g.fillText(ch, 128, y);
      g.strokeText(ch, 128, y);
    });
  };
  draw('#f00', 0, 7);
  draw('#0f0', 9, 10);
  draw('#00f', 26, 14);
  g.filter = 'none';
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

const VERT = { vertexPars: 'attribute vec4 aK; varying vec4 vK;', vertexMain: 'vK = aK;' };

function bodyMaterial(look, tex, pad) {
  const u = (hex) => ({ value: look.linV(hex) });
  return look.litMaterial({
    vertexColors: true,
    ...VERT,
    uniforms: {
      uText: { value: tex }, uPad: { value: pad },
      uStone: u('#D6CBB3'), uSash: u('#ECEAE2'), uGlass: u('#2C3640'), uWarm: u('#FFC47A'), uNeon: u('#FF1A0A'),
      uSteel: u('#2E3236'), uDark: u('#2A2420'),
    },
    fragmentPars: /* glsl */ `
varying vec4 vK;
uniform sampler2D uText; uniform float uPad;
uniform vec3 uStone, uSash, uGlass, uWarm, uNeon, uSteel, uDark;
float box1(float x, float a, float b, float aa) { return smoothstep(a - aa, a + aa, x) * (1.0 - smoothstep(b - aa, b + aa, x)); }
const float FH = ${FH.toFixed(2)}, CORN = ${CORN.toFixed(2)}, BAY = 3.3;`,
    fragmentMain: /* glsl */ `
int kind = int(vK.x + 0.5);
if (kind == 0) {
  // brick wall. vK.y = metres along the edge, vK.z = height relative to the roof line, vK.w = edge length
  float s = vK.y, t = vK.z, len = vK.w, yb = vWorld.y - uPad;
  float as = max(fwidth(s), 1e-3), at = max(fwidth(t), 1e-3);
  float far = smoothstep(0.03, 0.12, as);             // fades fine detail with distance
  vec3 brick = vColor * (0.84 + 0.22 * fbm3(vec2(s, vWorld.y) * 0.3)) * (0.95 + 0.1 * vnoise(vec2(s * 3.0, vWorld.y * 9.0)));
  vec3 stone = uStone * (0.92 + 0.1 * fbm3(vec2(s, vWorld.y) * 0.8));
  float dC = min(s, len - s);
  // smooth limestone strips about 1 m wide up each corner, with fine joints; none on short jogs under 3 m
  float st = (1.0 - smoothstep(1.0 - as, 1.0 + as, dC)) * step(3.0, len);
  st *= 1.0 - (1.0 - far) * 0.25 * (1.0 - smoothstep(0.0, 0.08, abs(fract(vWorld.y / 0.55) - 0.5) - 0.45));
  // base storey, string courses over it and under the top floor, frieze and cornice
  float ft = -t - CORN, row = floor(ft / FH), cf = fract(ft / FH);
  float base = 1.0 - smoothstep(FH - 0.4 - at, FH - 0.4 + at, yb);
  st = max(st, base);
  st = max(st, box1(yb, FH - 0.4, FH + 0.15, at));
  st = max(st, box1(ft, FH - 0.25, FH + 0.1, at));
  st = max(st, step(-CORN, t));
  vec3 wall = mix(brick, stone, st);
  if (base > 0.5) wall *= 0.97 + 0.06 * step(0.5, fract(vWorld.y / 0.6));   // rusticated courses
  // dentils under the cornice
  wall = mix(wall, wall * 0.62, box1(t, -CORN, -CORN + 0.3, at) * step(0.5, fract(s / 0.3)) * (1.0 - far));
  // windows: a regular bay grid centred on each edge
  float sc = s - len * 0.5, cu = fract(sc / BAY + 0.5), cell = floor(sc / BAY + 0.5);
  float wx = box1(cu, 0.31, 0.69, as / BAY), r = clamp((cu - 0.5) / 0.19, -1.0, 1.0);
  float okC = step(1.9, dC) * step(0.0, ft);
  float win = 0.0, wv = 0.0, w0 = 0.0, w1 = 1.0;
  float ap = 1.0 - sqrt(max(0.0, 1.0 - r * r));
  if (base > 0.5) {
    // tall round-headed ground-floor windows in the limestone base
    w0 = FH - 1.0 - 0.7 * ap; w1 = -1.6;
    win = wx * box1(yb, w1, FH - 1.0 - 0.7 * ap, at) * step(yb, FH - 1.0 - 0.7 * ap);
    wv = (w0 - yb) / (w0 - w1);
  } else if (ft < FH * 1.0 && row < 0.5) {
    // the top floor: round-arched windows with a cream surround and keystone
    float top = 0.12 + (0.62 / FH) * ap;
    win = wx * box1(cf, top, 0.78, at / FH);
    wv = (cf - top) / (0.78 - top);
    float sur = box1(cu, 0.27, 0.73, as / BAY) * box1(cf, top - 0.05, 0.82, at / FH) * (1.0 - win);
    sur = max(sur, box1(cu, 0.47, 0.53, as / BAY) * box1(cf, 0.03, 0.14, at / FH));
    wall = mix(wall, stone, sur * okC);
  } else {
    win = wx * box1(cf, 0.22, 0.78, at / FH);
    wv = (cf - 0.22) / 0.56;
    float rb = floor(yb / FH);
    if (rb > 0.5 && rb < 2.5) {
      // stone surrounds on the second and third floors; triangular pediments over the second
      float sur = box1(cu, 0.27, 0.73, as / BAY) * box1(cf, 0.18, 0.82, at / FH) * (1.0 - win);
      float dx = abs(cu - 0.5) * BAY, dy = (0.2 - cf) * FH;
      float ped = rb < 1.5 ? step(0.0, dy) * step(dy, 0.75 * (1.0 - dx / 1.05)) : 0.0;
      wall = mix(wall, stone, max(sur, ped) * okC);
    }
  }
  win *= okC;
  if (win > 0.0) {
    float wu = (cu - 0.31) / 0.38;
    // white sash frame, a meeting rail and glazing bars (six over six), faded out with distance
    float fr = 1.0 - box1(wu, 0.08, 0.92, as / BAY * 3.0) * box1(wv, 0.06, 0.94, at / FH * 2.0);
    float bars = max(1.0 - smoothstep(0.0, 0.05, abs(fract(wu * 3.0 + 0.5) - 0.5)), 1.0 - smoothstep(0.0, 0.04, abs(fract(wv * 4.0 + 0.5) - 0.5)));
    fr = max(fr, bars * (1.0 - far));
    vec3 R = reflect(normalize(vWorld - uCamPos), n);
    vec3 gl = mix(uGlass, mix(uHorizon, uSkyMid, clamp(R.y * 1.5 + 0.3, 0.0, 1.0)), 0.16);
    wall = mix(wall, mix(gl, uSash, max(fr, far * 0.22)), win);
    float lit = step(0.58, hash2(vec2(cell + floor(len * 3.0), row + 11.0)));
    emissive += uWarm * 0.34 * win * lit * (1.0 - fr) * uNight;
  }
  albedo = wall;
} else if (kind == 1) {
  // grey standing-seam metal (seams across the building axis)
  float a = dot(vWorld.xz, vec2(${AX}, ${AZ}));
  float aa = max(fwidth(a), 1e-3);
  float seam = 1.0 - smoothstep(0.0, 0.05 + aa, abs(fract(a / 0.55) - 0.5) - 0.44);
  albedo = vColor * (0.92 + 0.08 * fbm3(vWorld.xz * 0.15)) * (1.0 - 0.12 * seam * (1.0 - smoothstep(0.05, 0.2, aa)));
} else if (kind == 2) {
  albedo = vColor * (0.92 + 0.1 * fbm3(vWorld.xz * 0.7 + vWorld.y * 0.9));
} else if (kind == 3) {
  // the BILTMORE letters: cut out of the quad, red by day, neon at night (the backs glow dimmer)
  vec4 tx = texture2D(uText, vK.yz, -1.0);
  if (tx.r < 0.4) discard;
  albedo = vColor;
  emissive += uNeon * (vK.w > 0.5 ? 0.35 : 1.0) * uNight;
} else if (kind == 4) {
  albedo = uSteel;
} else if (kind == 5) {
  // balustrade: top rail, bottom plinth and balusters with dark gaps between
  float rel = vK.w - vWorld.y, s = vK.y;
  float as = max(fwidth(s), 1e-3);
  float gap = box1(rel, 0.22, 0.88, 0.02) * box1(fract(s / 0.32), 0.62, 0.95, as / 0.32);
  albedo = mix(vColor, uDark, gap * (1.0 - smoothstep(0.05, 0.2, as)) * 0.85);
} else if (kind == 6) {
  // the portico's ground storey, west face: square windows and, in the middle, a pair of glazed doors.
  // vK.y = metres along the face (north to south), vK.w = top of the storey; h = height above the street.
  float s = vK.y, h = 4.6 - (vK.w - vWorld.y), as = max(fwidth(s), 1e-3), ah = max(fwidth(h), 1e-3);
  float sc = s - 12.4;                                               // 0 at the middle (PA = 12.4)
  vec3 wall = vColor * (0.92 + 0.1 * fbm3(vec2(s, vWorld.y) * 0.8));
  wall *= 0.97 + 0.06 * step(0.5, fract(vWorld.y / 0.6));            // rusticated courses like the main base
  float cu = fract(sc / 3.1 + 0.5), cell = abs(floor(sc / 3.1 + 0.5));
  float win = box1(cu, 0.3, 0.7, as / 3.1) * box1(h, 1.3, 3.0, ah) * step(0.5, cell) * step(cell, 3.5);
  float door = box1(abs(sc), 0.08, 1.7, as) * box1(h, 0.0, 3.1, ah);
  float glaze = max(win, door);
  // white frames: an outer border and, on the doors, a middle stile and a transom bar
  float fr = max(1.0 - box1(cu, 0.33, 0.67, as / 3.1) * box1(h, 1.4, 2.9, ah), 0.0) * win;
  fr = max(fr, door * max(1.0 - box1(abs(sc), 0.16, 1.62, as) * box1(h, 0.08, 3.02, ah), 1.0 - smoothstep(0.0, 0.06 + ah, abs(h - 2.45))));
  vec3 R = reflect(normalize(vWorld - uCamPos), n);
  vec3 gl = mix(uGlass, mix(uHorizon, uSkyMid, clamp(R.y * 1.5 + 0.3, 0.0, 1.0)), 0.16);
  albedo = mix(wall, mix(gl, uSash, fr), glaze);
  emissive += uWarm * 0.3 * glaze * (1.0 - fr) * uNight;
} else {
  albedo = vColor;
}
`,
  });
}
