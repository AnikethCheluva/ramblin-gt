// One GL program for several landmark shaders. The frame slows sharply once it uses about 95 different programs, and
// every landmark body brings its own. shareMaterials(list) takes litMaterial / unlitMaterial materials with the same
// state, writes their shaders one after another as `if (uBody == 0) { ... } else if (uBody == 1) { ... }`, and gives each
// material its number. Every branch is the landmark's own code, so the picture stays the same. Names that mean something
// else in another body (functions, constants, uniforms, varyings) get a number behind them.
import * as THREE from 'three';
import { U, SOURCE, vertexShader, fragmentShader } from './look.js';
import { done } from './breathe.js';

const LIMIT = 45000;   // characters of landmark code in one program: measured best (20000 leaves too many programs in the far views)

// Top-level declarations of a GLSL block as [name, text] pairs. null: it has preprocessor branches, leave it alone.
function declarations(src) {
  src = src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/.*/g, '');
  const out = [], rest = src.replace(/^[ \t]*#(.*)$/gm, (_, line) => {
    const d = /^\s*define\s+(\w+)/.exec(line);
    out.push(d ? [d[1], '#' + line.trim()] : null);
    return '';
  });
  if (out.includes(null)) return null;
  let depth = 0, from = 0;
  for (let i = 0; i < rest.length; i++) {
    const ch = rest[i];
    if ('{(['.includes(ch)) depth++;
    else if ('})]'.includes(ch)) depth--;
    const body = ch === '}' && !depth && !/^\s*(struct|const|\w+\s*\[)/.test(rest.slice(from, i));   // end of a function
    if (depth || !(ch === ';' || body)) continue;
    const s = rest.slice(from, i + 1).replace(/\s+/g, ' ').trim();
    from = i + 1;
    if (s === ';') continue;
    let m = body && /(\w+)\s*\(/.exec(s);
    if (m || (m = /^struct (\w+)/.exec(s))) { out.push([m[1], s]); continue; }
    // `uniform vec3 a, b;` -> one declaration per name
    m = /^((?:(?:flat|smooth|highp|mediump|lowp|uniform|varying|attribute|const) )*\w+(?: ?\[\w*\])?) (.*);$/.exec(s);
    if (!m) return null;
    let d = 0, item = '';
    for (const k of m[2] + ',') {
      if ('{(['.includes(k)) d++; else if ('})]'.includes(k)) d--;
      if (k === ',' && !d) { out.push([/\w+/.exec(item)[0], `${m[1]} ${item.trim()};`]); item = ''; } else item += k;
    }
  }
  return out;
}

const rename = (s, map) => (map.size ? s.replace(/(?<![\w.])[A-Za-z_]\w*/g, (w) => map.get(w) || w) : s);

function merge(group) {
  const taken = new Map(), V = new Set(), F = new Set(), samplers = new Set(), arms = { vertexMain: '', vertexWorld: '', fragmentMain: '' };
  group.forEach(({ v, f, o, mats }, k) => {
    const map = new Map(), all = [...v, ...f], own = (name) => new Set(all.filter((d) => d[0] === name).map((d) => d[1])).size;
    for (let n = -1; n !== map.size;) {   // again until nothing changes: a renamed constant changes the functions that use it
      n = map.size;
      for (const [name, src] of all) {
        if (map.has(name)) continue;
        const s = rename(src, map), t = taken.get(name);
        if (s[0] === '#' || (t && (!t.has(s) || own(name) > 1))) map.set(name, `${name}_${k}`);
      }
    }
    for (const [list, out] of [[v, V], [f, F]]) for (const [name, src] of list) {
      const s = rename(src, map), tex = /^uniform (?:\w+ )?sampler2D (\w+)/.exec(s);
      out.add(s);
      if (tex) samplers.add(tex[1]);
      if (!map.has(name)) taken.set(name, (taken.get(name) || new Set()).add(s));
    }
    for (const stage in arms) if (o[stage]) arms[stage] += `${arms[stage] ? 'else ' : ''}if (uBody == ${k}) {\n${rename(o[stage], map)}\n}\n`;
    for (const m of mats) {
      m.uniforms = Object.fromEntries(Object.entries(m.uniforms).map(([n, u]) => [map.get(n) || n, u]));
      m.uniforms.uBody = { value: k };
    }
  });
  const pars = (set) => `uniform highp int uBody;\n${[...set].join('\n')}\n`;
  const o = { fog: group[0].o.fog, ...arms, vertexPars: pars(V), fragmentPars: pars(F) };
  const vs = vertexShader(o), fs = fragmentShader(o, group[0].lit);
  for (const b of group) for (const m of b.mats) {
    for (const s of samplers) m.uniforms[s] ??= U.uNoise;   // a sampler nobody sets may point at the shadow map's unit: a draw error
    m.vertexShader = vs; m.fragmentShader = fs;
  }
}

export function shareMaterials(mats) {
  const sets = new Map();
  for (const m of new Set(mats)) {
    const src = SOURCE.get(m);
    if (!src) continue;
    // a body that discards keeps the others off the GPU's early depth test: opaque ones share programs of their own
    const { o, lit } = src, key = JSON.stringify([lit, o.fog, o.defines, m.side, m.transparent, m.vertexColors, m.blending, /\bdiscard\b/.test(o.fragmentMain)]);
    const text = [o.vertexPars, o.vertexMain, o.vertexWorld, o.fragmentPars, o.fragmentMain].map((s) => s || '').join('\n\n');
    const set = sets.get(key) || sets.set(key, new Map()).get(key);
    const same = set.get(text);
    if (same) { same.mats.push(m); continue; }
    const v = declarations(o.vertexPars || ''), f = declarations(o.fragmentPars || '');
    if (v && f) set.set(text, { o, lit, v, f, mats: [m], size: text.length, attrs: v.filter((d) => d[1].startsWith('attribute')) });
  }
  let programs = 0;
  for (const set of sets.values()) {
    const list = [...set.values()].sort((a, b) => a.size - b.size);   // small bodies first: most of them fit in one program
    while (list.length) {
      const group = [], attrs = new Map();
      let size = 0;
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (group.length && (size + b.size > LIMIT || b.attrs.some(([n, s]) => attrs.has(n) && attrs.get(n) !== s)
          || attrs.size + b.attrs.filter(([n]) => !attrs.has(n)).length > 8)) continue;
        for (const [n, s] of b.attrs) attrs.set(n, s);
        group.push(b); size += b.size; list.splice(i--, 1);
      }
      if (group.length > 1) merge(group);
      programs++;
    }
  }
  return programs;
}

// The finished geometry of things that never change, in 16-bit numbers: normals, colours and, where they reach, indices
// and a landmark's own vec4 attributes (as half floats, where no value moves by more than 4 mm or 0.004).
// (Normals in bytes are too coarse, except on Low: glass that takes its tint from the normal changes.) Attributes shared between
// meshes stay shared. Run it before the first frame.
const COLOUR = /^(color|aTrim|aGlass)$/, packed = new WeakMap();
const { toHalfFloat, fromHalfFloat } = THREE.DataUtils;
export function halves(v) {
  const h = new Uint16Array(v.length);
  for (let i = 0; i < v.length; i++) if (!(Math.abs(v[i]) < 6e4) || Math.abs(fromHalfFloat((h[i] = toHalfFloat(v[i]))) - v[i]) > 0.004) return null;
  return new THREE.Float16BufferAttribute(h, 4);
}
export const packGeometry = (root, lean) => done(packSteps(root, lean));
export function* packSteps(root, lean = 0) {   // the same, an attribute at a time (breathe.js)
  const all = [];
  root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) all.push(o.geometry); });
  for (const g of all) {
    for (const [name, a] of Object.entries(g.attributes)) {
      yield;
      if (a.itemSize === 4 && a.array instanceof Float32Array && a.usage === THREE.StaticDrawUsage && !a.isInterleavedBufferAttribute && !a.isInstancedBufferAttribute) {
        let b = packed.get(a);
        if (b === undefined) packed.set(a, (b = halves(a.array)));
        if (b) g.setAttribute(name, b);
        continue;
      }
      const colour = COLOUR.test(name), old = a.array;
      if (!(colour || name === 'normal') || a.isInterleavedBufferAttribute || !(old instanceof Float32Array) || a.itemSize !== 3 || a.usage !== THREE.StaticDrawUsage) continue;
      let b = packed.get(a);
      if (b === undefined) {
        const tiny = lean > 1 && !colour, max = colour ? 65535 : tiny ? 127 : 32767, low = colour ? 0 : -1.0001, high = colour ? 1 : 1.0001;
        const to = new (colour ? Uint16Array : tiny ? Int8Array : Int16Array)(a.count * 4);
        let fits = true;
        for (let i = 0, j = 0; fits && i < old.length; i++, j++) {
          if (i % 3 === 0 && i) j++;   // four numbers apart, three read: a vec4 `color` would mean vertex alpha to three.js
          const v = old[i];
          fits = v >= low && v <= high;
          to[j] = Math.max(-max, Math.min(max, Math.round(v * max)));
        }
        b = fits ? new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(to, 4), 3, 0, true) : null;
        packed.set(a, b);
      }
      if (b) g.setAttribute(name, b);
    }
    const i = g.index;
    if (i && i.array instanceof Uint32Array && g.attributes.position.count < 65536) g.setIndex(new THREE.Uint16BufferAttribute(i.array, 1));
  }
}

// Landmark signs are painted once on a canvas. After the upload the canvas only costs memory (4 bytes a pixel).
// lean (ctx.lean): a phone gets the big sheets in half the size, half of their pixels are finer than its screen can show. On Low
// the middling ones too, and the biggest in a quarter. tex.userData.fine: read from close by, so four times as big before that happens.
// tex.userData.open: more landmarks will write on it; taken when all = true.
export const sheetSize = (w, h, lean, fine) => {
  const most = [Infinity, 1024, 512][lean] * (fine ? 4 : 1), side = Math.max(w, h), k = side < most ? 1 : side < most * 4 ? 2 : 4;
  return [Math.ceil(w / k), Math.ceil(h / k)];
};
export function freeCanvases(renderer, roots, lean = 0, all = true) {
  const tex = new Set();
  for (const root of roots) root.traverse((o) => { for (const { value: t } of Object.values(o.material?.uniforms || {})) if (t?.isCanvasTexture && t.image.width > 1 && (all || !t.userData.open)) tex.add(t); });
  const painted = [...tex].map((t) => t.image);
  for (const t of tex) {
    const c = t.image, [w, h] = sheetSize(c.width, c.height, lean, t.userData.fine);
    if (w < c.width) {
      t.image = Object.assign(document.createElement('canvas'), { width: w, height: h });
      t.image.getContext('2d').drawImage(c, 0, 0, w, h);
    }
    renderer.initTexture(t);
    if (t.image !== c) t.image.width = t.image.height = 1;
  }
  for (const c of painted) c.width = c.height = 1;
}

// And what the geometry under roots was filled from, once it is on the graphics card: nothing reads it later (a lost graphics
// context reloads the page). What has not been drawn yet goes with its upload. What changes keeps its arrays (a usage that is not
// static, instances, userData.keep on the mesh); geometries share attributes, so every bound is worked out first.
// shelf (core/shelf.js, or none): where they may be put away later. Call it before the upload then.
function free() { this.array = null; }   // (out here: made inside, it would keep the roots)
export const freeArrays = (roots, shelf) => done(freeSteps(roots, shelf));
export function* freeSteps(roots, shelf) {   // the same, a mesh at a time (breathe.js)
  const all = [];
  for (const root of roots) root.traverse((o) => { if (o.isMesh && !o.userData.keep) all.push(o); });
  for (const { geometry: g } of all) {
    const p = g.attributes.position;
    if (!(p?.data || p)?.array) continue;
    if (!g.boundingSphere) g.computeBoundingSphere();
    if (!g.boundingBox) g.computeBoundingBox();
    yield;
  }
  for (const o of all) if (o.name !== 'shadow part') {   // (those free what is theirs)
    let shown = true;
    for (let p = o; p; p = p.parent) shown &&= p.visible;
    for (const a of [...Object.values(o.geometry.attributes), o.geometry.index]) {
      const b = a?.data || a;
      if (b?.array && b.usage === THREE.StaticDrawUsage && !a.isInstancedBufferAttribute) if (shown && !shelf) b.array = null; else { b.isIndex = a === o.geometry.index; b.onUpload(shelf?.keep || free); }
    }
  }
}
