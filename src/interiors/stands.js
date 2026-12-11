// What the rooms with stands share (Mercedes-Benz Stadium, McCamish Pavilion, State Farm Arena): the writers of their merged meshes,
// signs, rails, what stops you, a row of seats and the people on it. The looks are stadium_look.js.
import * as THREE from 'three';
import { K, G } from './stadium_look.js';

export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Three writers (B, seats, glass) that add their meshes to `group`; `key` is the room's, for names and colliders.
export function stands(ctx, kit, group, key, atlas) {
  // ================================================================== writers
  const hexes = new Map(), lin = (h) => { let c = hexes.get(h); if (!c) { const v = ctx.look.lin(h); hexes.set(h, (c = [v.r, v.g, v.b])); } return c; };
  function writer() {
    const P = [], N = [], C = [], A = [], I = [];
    let n = 0, kind = 0, col = [1, 1, 1], w = 0;
    const B = {
      style(k, hex = '#FFFFFF', third = 0, dim = 1) { kind = k; const c = lin(hex); col = dim === 1 ? c : [c[0] * dim, c[1] * dim, c[2] * dim]; w = third; return B; },
      // four corners in a ring; hint: the side it is seen from. uv: [u, v] per corner. dims: per-corner brightness
      quad(a, b, c, d, hint, uv, dims) {
        let x = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), z = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        let l = Math.hypot(x, y, z);
        if (l < 1e-6) { x = (c[1] - a[1]) * (d[2] - a[2]) - (c[2] - a[2]) * (d[1] - a[1]); y = (c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]); z = (c[0] - a[0]) * (d[1] - a[1]) - (c[1] - a[1]) * (d[0] - a[0]); l = Math.hypot(x, y, z) || 1; }
        const f = hint && x * hint[0] + y * hint[1] + z * hint[2] < 0 ? -1 : 1, q = [a, b, c, d];
        for (let i = 0; i < 4; i++) {
          const p = q[i], m = dims ? dims[i] : 1;
          P.push(p[0], p[1], p[2]); N.push(x * f / l, y * f / l, z * f / l); C.push(col[0] * m, col[1] * m, col[2] * m); A.push(kind, uv ? uv[i][0] : 0, uv ? uv[i][1] : 0, w);
        }
        if (f > 0) I.push(n, n + 1, n + 2, n, n + 2, n + 3); else I.push(n, n + 2, n + 1, n, n + 3, n + 2);
        n += 4;
      },
      // an upright wall over the line a -> b, seen from the side of `to` (a point, or a direction when dir)
      wall(a, b, y0, y1, to, o = {}) {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = o.u || 0, h = o.dir ? [to[0], 0, to[1]] : [to[0] - (a[0] + b[0]) / 2, 0, to[1] - (a[1] + b[1]) / 2];
        const uv = o.uv ? [[o.uv[0], o.uv[1]], [o.uv[2], o.uv[1]], [o.uv[2], o.uv[3]], [o.uv[0], o.uv[3]]] : [[u, o.unit ? 0 : y0], [u + L, o.unit ? 0 : y0], [u + L, o.unit ? 1 : y1], [u, o.unit ? 1 : y1]];
        B.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], h, uv, o.dims && [o.dims[0], o.dims[0], o.dims[1], o.dims[1]]);
      },
      flat(a, b, c, d, y, up = 1, uv) { B.quad([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]], [0, up, 0], uv); },
      // upright box over a ring of corners (convex), or a turned rectangle by centre
      block(r, y0, y1, o = {}) {
        const c = [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length];
        r.forEach((a, i) => { const b = r[(i + 1) % r.length]; B.wall(a, b, y0, y1, [(a[0] + b[0]) - c[0], (a[1] + b[1]) - c[1]]); });
        if (o.top !== false) for (let i = 2; i < r.length; i += 2) B.flat(r[0], r[i - 1], r[i], r[i + 1] || r[i], y1);
        if (o.under) for (let i = 2; i < r.length; i += 2) B.flat(r[0], r[i - 1], r[i], r[i + 1] || r[i], y0, -1);
      },
      // a square bar from a to b, without ends
      bar(a, b, w, h = w) {
        const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), u = Math.abs(d[1]) / l > 0.95 ? [1, 0, 0] : [0, 1, 0];
        let s = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]; const m = Math.hypot(...s); s = s.map((v) => v / m);
        const t = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]].map((v) => v / l);
        const at = (p, i, j) => [p[0] + (s[0] * w * i + t[0] * h * j) / 2, p[1] + (s[1] * w * i + t[1] * h * j) / 2, p[2] + (s[2] * w * i + t[2] * h * j) / 2], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        for (let i = 0; i < 4; i++) { const e = q[i], f = q[(i + 1) % 4], o = [e[0] + f[0], e[1] + f[1]]; B.quad(at(a, ...e), at(a, ...f), at(b, ...f), at(b, ...e), [0, 1, 2].map((k) => s[k] * o[0] + t[k] * o[1])); }
      },
      mesh(name, material, order = 0) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(P), 3));
        g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(N, (v, i) => Math.round(v * 127)), 3, true));
        g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(C), 3));
        g.setAttribute('aK', new THREE.BufferAttribute(Float32Array.from(A), 4));
        g.setIndex(new THREE.BufferAttribute(Uint32Array.from(I), 1));
        const m = new THREE.Mesh(g, material); m.name = `${key}:${name}`; m.renderOrder = order; m.frustumCulled = false; group.add(m);
        B.tris = I.length / 3; P.length = N.length = C.length = A.length = I.length = 0;   // 21 MB that nobody reads again
        return m;
      },
    };
    return B;
  }
  const B = writer(), seats = writer(), glass = writer();
  const rect = (cx, cz, w, d, ux = 1, uz = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [cx + (ux * w * i - uz * d * j) / 2, cz + (uz * w * i + ux * d * j) / 2]);
  // Text on an upright quad: middle (x, z), bottom y, looking along (nx, nz)
  function sign(text, x, z, y, w, h, nx, nz, o = {}) {
    const l = Math.hypot(nx, nz), e = [nz / l, -nx / l], r = atlas.sign(text, w, h, o.bg, o.fg, o.px, o.size), a = [x - e[0] * w / 2, z - e[1] * w / 2], b = [x + e[0] * w / 2, z + e[1] * w / 2];
    B.style(o.kind ?? K.SIGN, '#FFFFFF', o.glow ?? 0.45).wall(a, b, y, y + h, [nx, nz], { dir: 1, uv: [r[0], r[1], r[2], r[3]] });
  }

  // ================================================================== what stops you: colliders in world numbers
  const ids = [], Y0 = kit.origin.y;
  function solid(r, y0, y1, walkable = true, holes) {
    const f = (q) => { const a = new Float32Array(q.length * 2); q.forEach((p, i) => { const v = kit.toWorld(p[0], 0, p[1]); a[i * 2] = v.x; a[i * 2 + 1] = v.z; }); return a; };
    const id = `interior:${key}:${ids.length}`; ids.push(id);
    ctx.collide.addPolygon(f(r), { bottom: Y0 + y0, top: Y0 + y1, walkable, id, holes: holes?.map(f) });
  }
  const fence = (a, b, y0, y1, t = 0.1) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; solid(rect((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, l, t, (b[0] - a[0]) / l, (b[1] - a[1]) / l), y0, y1, false); };
  // A rail you see and cannot pass (open: only to see)
  const rail = (a, b, y, h = 1.1, open) => { glass.style(G.RAIL, '#8B9096', h - 0.03).wall(a, b, y, y + h, [1, 0.01], { dir: 1, uv: [0, 0, Math.hypot(b[0] - a[0], b[1] - a[1]), h] }); if (!open) fence(a, b, y - 0.3, y + h); };

  // ================================================================== rows of seats
  const people = [];                                                                        // where somebody may sit: [a, b, y, seats]
  // One row between the lines p0 -> p1 (front) and q0 -> q1 (back), feet at y: step, riser in front, seats facing the front.
  // cut: metres at each end without seats (the stairs). colours: one, or [until 0..1, colour, ...].
  function row(p0, p1, q0, q1, y, rise, colours, dim, cut = [0.6, 0.6], w) {
    const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), Lq = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]), back = [q0[0] + q1[0] - p0[0] - p1[0], q0[1] + q1[1] - p0[1] - p1[1]], t = Math.hypot(...back) / 2, o = [back[0] / t / 2, back[1] / t / 2];
    B.style(K.TREAD, '#A09E98', w ?? L / 2, dim); B.flat(p0, p1, q1, q0, y, 1, [[-L / 2, 0], [L / 2, 0], [L / 2, t], [-L / 2, t]]);
    if (rise) B.style(K.TREAD, '#8C8A84', w ?? L / 2, dim * 0.9).wall(p0, p1, y - rise, y, [-o[0], -o[1]], { dir: 1, uv: [-L / 2, 0.5, L / 2, 0.5] });
    const M = (L + Lq) / 2, a = mix(p0, q0, 0.6), b = mix(p1, q1, 0.6), n = Math.floor((M - cut[0] - cut[1]) / 0.52);
    if (n < 1) return;
    const A = mix(a, b, cut[0] / M), Z = mix(a, b, 1 - cut[1] / M), at = (p, d, h) => [p[0] + o[0] * d, y + h, p[1] + o[1] * d];
    const list = Array.isArray(colours) ? colours : [1, colours];
    for (let i = 0, u = 0; i < list.length; i += 2) {
      const v = Math.round(list[i] * n) / n; if (v <= u) continue;
      const s = mix(A, Z, u), e = mix(A, Z, v); 
      const part = (d0, h0, d1, h1, k) => { seats.style(y, list[i + 1], k, dim); seats.quad(at(s, d0, h0), at(e, d0, h0), at(e, d1, h1), at(s, d1, h1), [-o[0], 0.2, -o[1]], [[u * n, 0], [v * n, 0], [v * n, 1], [u * n, 1]]); };
      part(0, 0, 0.12, 0.86, 0); part(-0.05, 0.42, -0.27, 0.72, 1); u = v;
    }
    people.push([A, Z, y, n, -o[0], -o[1]]);
  }

  // ================================================================== people: one call. First `folk`, who stand (rows of one place), then at most `most` in the seats, fuller on the rows below `low`
  function crowd(material, most, shirts, low, folk = []) {
    const box = (x, y, z, w, h, d, part, shade = 1) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), n = g.attributes.position.count; g.deleteAttribute('uv'); g.setAttribute('aP', new THREE.Float32BufferAttribute(new Float32Array(n).fill(part), 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(shade), 3)); return g; };
    const geo = ctx.utils.mergeGeometries([box(0, 0.79, 0.05, 0.4, 0.56, 0.24, 0), box(0, 1.2, 0.02, 0.2, 0.25, 0.21, 1), box(0, 1.31, 0.04, 0.23, 0.12, 0.24, 4), box(-0.1, 0.5, -0.2, 0.16, 0.15, 0.5, 2), box(0.1, 0.5, -0.2, 0.16, 0.15, 0.5, 2), box(-0.1, 0.24, -0.42, 0.13, 0.46, 0.13, 2), box(0.1, 0.24, -0.42, 0.13, 0.46, 0.13, 2), box(-0.23, 0.74, -0.12, 0.09, 0.09, 0.4, 3), box(0.23, 0.74, -0.12, 0.09, 0.09, 0.4, 3)]);
    const n = most + folk.length, m = new THREE.InstancedMesh(geo, material, n), M = new THREE.Matrix4(), c = new THREE.Color(), taken = new Set();
    let k = 0;
    const put = (r, p, y, turn) => { M.makeRotationY(Math.atan2(-r[4], -r[5]) + (kit.rand() - 0.5) * turn).scale(new THREE.Vector3(1, y + 0.16 * kit.rand(), 1)).setPosition(p[0], r[2], p[1]); m.setMatrixAt(k, M); m.setColorAt(k++, c.set(shirts[Math.floor(kit.rand() * shirts.length)])); };
    for (const r of folk) put(r, r[0], 1.92, 0.8);
    for (let guard = 0; k < n && guard < 20000; guard++) {
      const r = people[Math.floor(kit.rand() * people.length)]; if (kit.rand() > (r[2] < low ? 1 : 0.45)) continue;
      const s = Math.floor(kit.rand() * r[3]);
      for (let g = 0; g < 1 + Math.floor(kit.rand() * 4) && k < n && s + g < r[3]; g++) {
        const p = mix(r[0], r[1], (s + g + 0.5) / r[3]), id = `${r[2].toFixed(1)},${p[0].toFixed(1)},${p[1].toFixed(1)}`; if (taken.has(id)) continue; taken.add(id);
        put(r, p, 0.92, 0.3);
      }
    }
    m.count = m.userData.all = k; m.name = `${key}:crowd`; m.frustumCulled = false; group.add(m);
    return m;
  }
  return { writer, B, seats, glass, rect, sign, ids, solid, fence, rail, people, row, crowd };
}
