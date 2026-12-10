// The streets on decks over the railway gulch (Centennial Olympic Park Dr, Ted Turner Dr, MLK Jr Dr, Mitchell St, Andrew
// Young Intl Blvd, Courtland and Washington St) are OSM bridges that meet each other in the air. The terrain is bare
// earth: under them it is the gulch floor. So their heights come from where the decks meet real streets, and between
// those points from the network itself.
// await viaducts(roads, H, ctx) -> [{ road, line: [x, z, ...], hs: [height per point], src: [road ids that ride it] }]
const CAR = /^(trunk|primary|secondary|tertiary|residential|unclassified|service)/;
const RANKS = ['service', 'residential', 'unclassified', 'tertiary', 'secondary', 'primary', 'trunk'];
const GRADE = 0.06, RAMP = 0.1;   // steepest deck, steepest street up to one
const REACH = 90;     // m of approach looked at
const STEP = 6;       // m between the points of a deck
const key = (x, z) => `${Math.round(x * 2)},${Math.round(z * 2)}`;

export async function viaducts(roads, H, { due = () => false, rest } = {}) {
  const cars = roads.filter((r) => !r.tunnel && CAR.test(r.kind) && r.pts.length >= 4);
  const ground = new Map();   // key -> ground streets with a point there: [road, index of the point]
  for (const r of cars) if (!r.bridge) for (let i = 0; i < r.pts.length; i += 2) { const k = key(r.pts[i], r.pts[i + 1]); if (!ground.has(k)) ground.set(k, []); ground.get(k).push([r, i]); }

  // The network as a graph: the decks every STEP metres, and `out`, the ground streets that carry on from them.
  const nodes = new Map();
  const add = (x, z, k = key(x, z)) => { if (!nodes.has(k)) nodes.set(k, { x, z, k, H: H(x, z), min: H(x, z), h: 0, to: [], main: false, deck: true }); return nodes.get(k); };
  const link = (a, b, g = GRADE) => { const l = Math.hypot(a.x - b.x, a.z - b.z); a.to.push([b, l, g]); b.to.push([a, l, g]); };
  const ways = cars.filter((r) => r.bridge).map((r) => {
    const p = r.pts, ns = [add(p[0], p[1])];
    for (let i = 2; i < p.length; i += 2) {
      const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], m = Math.max(1, Math.ceil(Math.hypot(dx, dz) / STEP));
      for (let k = 1; k <= m; k++) { const n = k < m ? add(p[i - 2] + (dx * k) / m, p[i - 1] + (dz * k) / m, `${r.id}:${i}:${k}`) : add(p[i], p[i + 1]), q = ns[ns.length - 1]; if (n !== q) { link(n, q); ns.push(n); } }
    }
    if (rank(r) >= 3) for (const n of ns) n.main = true;
    // The highest ground across the deck, not only under its middle: near the rims the survey kept some of the real decks.
    ns.forEach((n, i) => { const a = ns[i - 1] || n, b = ns[i + 1] || n, l = Math.hypot(b.x - a.x, b.z - a.z) || 1; for (const u of [-1, -0.5, 0.5, 1]) n.min = Math.max(n.min, H(n.x - ((b.z - a.z) / l) * u * (r.width / 2 + 1), n.z + ((b.x - a.x) / l) * u * (r.width / 2 + 1)) + 0.05); });
    return { r, ns };
  }).filter((w) => w.ns.length > 1);
  for (const n of [...nodes.values()]) {
    const at = (ground.get(n.k) || []).slice().sort((a, b) => rank(b[0]) - rank(a[0]));
    if (!at.length) continue;
    n.deck = false; n.out = [];
    let q = n;
    for (const [x, z, id] of walk(at[0], n, n.to[0][0], ground)) { const o = { x, z, id, H: H(x, z), min: H(x, z), h: 0, to: [], deck: false }; link(o, q, RAMP); n.out.push(o); q = o; }
  }
  const all = [...nodes.values()].flatMap((n) => [n, ...(n.out || [])]);
  // No deck lies under the ground, and no street is steeper than that: the least heights that keep both.
  for (const n of all) n.h = n.min;
  for (let todo = all; todo.length;) { const next = new Set(); for (const n of todo) for (const [m, l, g] of n.to) if (n.h - g * l > m.h + 1e-3) { m.h = n.h - g * l; next.add(m); } todo = [...next]; }
  for (const n of all) n.min = n.h;
  // Between the ground streets a deck runs straight, not down and up again: each point goes to the mean of its neighbours
  // (a string pulled tight over `min`). The streets first, then the service ramps that hang on them.
  for (const main of [true, false]) {
    const free = all.filter((n) => n.deck && n.main === main);
    for (let it = 0; it < 1500; it++) {
      if (due()) await rest();
      let d = 0;
      for (const n of free) {
        let s = 0, w = 0;
        for (const [m, l] of n.to) if (!main || m.main || !m.deck) { s += m.h / l; w += 1 / l; }
        const h = Math.max(n.min, n.h + 1.85 * (s / w - n.h));
        d = Math.max(d, Math.abs(h - n.h)); n.h = h;
      }
      if (d < 1e-3) break;
    }
  }

  // Groups of decks that touch; a group that never stands 1.5 m clear of the ground is a street like any other.
  const group = new Map(), find = (n) => { while (group.has(n)) n = group.get(n); return n; }, clear = new Map(), used = new Set();
  for (const { ns } of ways) for (const n of ns) { const a = find(ns[0]), b = find(n); if (a !== b) group.set(b, a); }
  for (const { ns } of ways) { const g = find(ns[0]); clear.set(g, Math.max(clear.get(g) || 0, ...ns.map((n) => n.h - n.H))); }
  return ways.filter(({ ns }) => clear.get(find(ns[0])) >= 1.5).map(({ r, ns }) => {
    const src = new Set([r.id]);
    const more = (n) => {   // the deck runs on over the street until the ground has come up to it
      if (!n.out || used.has(n) || n.h - n.H < 0.3) return [];
      used.add(n);
      const k = n.out.findIndex((o) => o.h - o.H < 0.1), o = n.out.slice(0, k < 0 ? n.out.length : k + 1);
      for (const q of o) src.add(q.id);
      return o;
    };
    const line = [...more(ns[0]).reverse(), ...ns, ...more(ns[ns.length - 1])];
    return { road: r, line: line.flatMap((n) => [n.x, n.z]), hs: line.map((n) => n.h), src: [...src] };
  });
}
const rank = (r) => RANKS.indexOf(r.kind.replace('_link', ''));

// Points every 3 m along the ground street that carries on from deck node n (coming from node `from`), over the next
// streets while they go on straight: [x, z, road id].
function walk([r, i], n, from, ends) {
  const out = [];
  let px = n.x, pz = n.z, ux = n.x - from.x, uz = n.z - from.z, s = 0;
  const seen = new Set();
  for (let hop = 0; hop < 6 && r; hop++) {
    seen.add(r);
    const p = r.pts, dot = (j) => (j >= 0 && j < p.length ? ((p[j] - px) * ux + (p[j + 1] - pz) * uz) / ((Math.hypot(p[j] - px, p[j + 1] - pz) || 1) * (Math.hypot(ux, uz) || 1)) : -2);
    const step = dot(i + 2) >= dot(i - 2) ? 2 : -2;
    if (dot(i + step) < 0.5) return out;
    for (let j = i + step; j >= 0 && j < p.length; j += step) {
      const dx = p[j] - px, dz = p[j + 1] - pz, L = Math.hypot(dx, dz);
      for (let k = 1, m = Math.max(1, Math.ceil(L / 3)); k <= m; k++) { if (s + (L * k) / m > REACH) return out; out.push([px + (dx * k) / m, pz + (dz * k) / m, r.id]); }
      s += L; px = p[j]; pz = p[j + 1]; ux = dx; uz = dz;
    }
    const next = (ends.get(key(px, pz)) || []).filter(([q]) => !seen.has(q)).sort((a, b) => rank(b[0]) - rank(a[0]))[0];
    [r, i] = next || [];
  }
  return out;
}
