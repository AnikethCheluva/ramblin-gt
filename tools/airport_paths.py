"""Where the airliners at Hartsfield-Jackson may go: assets/airport/paths.json.gz (data only) for src/airport/sim.js.
   python3 tools/airport_paths.py [data/raw/airport/layout.json]
layout.json is the airport research step's file (OSM taxiways, gates and parking positions; FAA runway ends), game frame.
Writes, coordinates in metres to 0.1:
  rw     runways [{ref, a: [x, z, y] west end, b: east end, inner: 1 for the departure runways 8R/26L and 9L/27R,
         thr: [m, m] landing thresholds displaced from the ends, na, nb: the graph nodes at the ends}]
  nodes  the taxi graph's nodes [x0, z0, x1, z1, ...]: line ends, junctions and crossings, points closer than 3 m are one
  edges  [i, j, kind, ...], kind 0 taxiway, 1 runway; only the biggest connected piece is kept
  stands [[noseX, noseZ, yaw, room, node, footX, footZ], ...]: where a parked aircraft's nose is, which way it faces (yaw: a
         turn about +y of a model whose nose points +x, so the nose points (cos yaw, -sin yaw)), room to the next stand (m),
         and the point on the taxilane behind it (foot) with its graph node: push back to the foot, taxi from the node
  holds  [[x, z, runway, end (0 west, 1 east), node], ...]: holding points beside the runways
Python 3.9, standard library only."""
import gzip, json, math, sys
from collections import defaultdict

SNAP = 3.0
L = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "data/raw/airport/layout.json"))
pairs = lambda f: list(zip(f[0::2], f[1::2]))
r1 = lambda v: round(v, 1)

lines = [(0, pairs(t["line"])) for t in L["taxiways"] if len(t["line"]) >= 4]
lines += [(1, [tuple(r["west_end"]), tuple(r["east_end"])]) for r in L["runways"]]
segs = [(li, i, p[i], p[i + 1]) for li, (k, p) in enumerate(lines) for i in range(len(p) - 1)]
cuts = defaultdict(list)                 # segment index -> [t along it]

# segments by 100 m cells
cells = defaultdict(list)
for s, (_, _, a, b) in enumerate(segs):
    for cx in range(int(min(a[0], b[0]) // 100), int(max(a[0], b[0]) // 100) + 1):
        for cz in range(int(min(a[1], b[1]) // 100), int(max(a[1], b[1]) // 100) + 1):
            cells[(cx, cz)].append(s)


def near(p, r):
    out = set()
    for cx in range(int((p[0] - r) // 100), int((p[0] + r) // 100) + 1):
        for cz in range(int((p[1] - r) // 100), int((p[1] + r) // 100) + 1):
            out.update(cells.get((cx, cz), ()))
    return out


def foot(p, a, b):
    """-> (t, distance) of p's nearest point on a-b."""
    dx, dz = b[0] - a[0], b[1] - a[1]
    n = dx * dx + dz * dz
    t = 0 if n == 0 else max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / n))
    return t, math.hypot(a[0] + t * dx - p[0], a[1] + t * dz - p[1])


# crossings
seen = set()
for group in cells.values():
    for i in group:
        for j in group:
            if j <= i or (i, j) in seen:
                continue
            seen.add((i, j))
            li, si, a, b = segs[i]
            lj, sj, c, d = segs[j]
            if li == lj and abs(si - sj) <= 1:
                continue
            r = (b[0] - a[0], b[1] - a[1]); q = (d[0] - c[0], d[1] - c[1])
            den = r[0] * q[1] - r[1] * q[0]
            if abs(den) < 1e-9:
                continue
            t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / den
            u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den
            if 0 <= t <= 1 and 0 <= u <= 1:
                cuts[i].append(t); cuts[j].append(u)
# line ends that stop on another line (T junctions)
for li, (k, p) in enumerate(lines):
    for e in (p[0], p[-1]):
        for s in near(e, SNAP):
            if segs[s][0] == li:
                continue
            t, dist = foot(e, segs[s][2], segs[s][3])
            if dist < SNAP:
                cuts[s].append(t)

# every point, then points closer than SNAP become one node
pts, chain = [], [None] * len(lines)     # chain[line] = point indices in order
by_line = defaultdict(list)
for s, (li, si, a, b) in enumerate(segs):
    by_line[li].append((si, s))
for li, (k, p) in enumerate(lines):
    seq = []
    for si, s in sorted(by_line[li]):
        a, b = segs[s][2], segs[s][3]
        for t in [0] + sorted(cuts[s]) + ([1] if si == len(p) - 2 else []):
            seq.append(len(pts)); pts.append((a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])))
    chain[li] = seq
parent = list(range(len(pts)))


def find(i):
    while parent[i] != i:
        parent[i] = parent[parent[i]]; i = parent[i]
    return i


grid = defaultdict(list)
for i, p in enumerate(pts):
    grid[(int(p[0] // SNAP), int(p[1] // SNAP))].append(i)
for (gx, gz), group in grid.items():
    for i in group:
        for dx in (-1, 0, 1):
            for dz in (-1, 0, 1):
                for j in grid.get((gx + dx, gz + dz), ()):
                    if j > i and math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < SNAP:
                        parent[find(j)] = find(i)
members = defaultdict(list)
for i in range(len(pts)):
    members[find(i)].append(i)
edges = {}
for li, (k, p) in enumerate(lines):
    ids = [find(i) for i in chain[li]]
    for a, b in zip(ids, ids[1:]):
        if a != b:
            key = (min(a, b), max(a, b))
            edges[key] = min(edges.get(key, k), k)
# the biggest connected piece
adj = defaultdict(set)
for a, b in edges:
    adj[a].add(b); adj[b].add(a)
best, done = set(), set()
for start in adj:
    if start in done:
        continue
    piece, todo = {start}, [start]
    while todo:
        for n in adj[todo.pop()]:
            if n not in piece:
                piece.add(n); todo.append(n)
    done |= piece
    if len(piece) > len(best):
        best = piece
order = sorted(best)
index = {r: n for n, r in enumerate(order)}
node_xz = []
for r in order:
    m = members[r]
    node_xz.append((sum(pts[i][0] for i in m) / len(m), sum(pts[i][1] for i in m) / len(m)))
edge_list = sorted((index[a], index[b], k) for (a, b), k in edges.items() if a in index and b in index)


TAXI = {i for e in edge_list if e[2] == 0 for i in e[:2]}


def nearest_node(p, taxi_only=False):
    return min((i for i in range(len(node_xz)) if not taxi_only or i in TAXI), key=lambda i: math.hypot(node_xz[i][0] - p[0], node_xz[i][1] - p[1]))


# runways
ENDS = {t["ref"]: (t["x"], t["z"]) for t in L["thresholds_osm"]}
rw = []
for r in L["runways"]:
    a, b = r["west_end"], r["east_end"]
    ln = math.hypot(b[0] - a[0], b[1] - a[1])
    thr = []
    for e in (a, b):
        d = min((math.hypot(x - e[0], z - e[1]) for x, z in ENDS.values() if foot((x, z), a, b)[1] < 10), default=0)
        thr.append(r1(d) if 20 < d < 400 else 0)
    rw.append({"ref": r["ref"], "a": [r1(a[0]), r1(a[1]), r["west_end_gameY"]], "b": [r1(b[0]), r1(b[1]), r["east_end_gameY"]],
               "inner": 1 if r["ref"] in ("8R/26L", "9L/27R") else 0, "thr": thr, "na": nearest_node(a), "nb": nearest_node(b)})

# stands: gates with their jet bridge, then the parking positions that are not at a gate
taxi_lines = [p for k, p in lines if k == 0 and sum(math.hypot(q[0] - o[0], q[1] - o[1]) for o, q in zip(p, p[1:])) > 150]
taxi_segs = [(a, b) for p in taxi_lines for a, b in zip(p, p[1:])]


def lane(p):
    """The nearest point on a long taxiway at least 15 m away -> (x, z, distance)."""
    best = None
    for a, b in taxi_segs:
        t, d = foot(p, a, b)
        if d >= 15 and (best is None or d < best[2]):
            best = (a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), d)
    return best


cand = []
gates = [(g["x"], g["z"]) for g in L["gates"]]
for g in L["gates"]:
    jb = pairs(g.get("jet_bridge") or [])
    out = max(jb, key=lambda q: math.hypot(q[0] - g["x"], q[1] - g["z"])) if jb else None
    cand.append(((g["x"], g["z"]), out))
for x, z, _ in L["parking_positions"]:
    if min(math.hypot(x - a, z - b) for a, b in gates) > 30:
        cand.append(((x, z), None))
stands = []
for p, out in cand:
    f = lane(p)
    if not f or f[2] > 250:
        continue
    dx, dz = (p[0] - f[0]) / f[2], (p[1] - f[1]) / f[2]          # from the taxilane to the building: the nose's way
    if out and math.hypot(out[0] - p[0], out[1] - p[1]) > 4:
        nose = (out[0] + dx * 6 - dz * 2, out[1] + dz * 6 + dx * 2)  # the front left door at the bridge's end
    else:
        nose = p
    if all(math.hypot(nose[0] - o[0][0], nose[1] - o[0][1]) > 15 for o in stands):   # (some gates are mapped twice)
        stands.append([nose, math.atan2(-dz, dx), f])
for s in stands:
    s.append(min(math.hypot(s[0][0] - o[0][0], s[0][1] - o[0][1]) for o in stands if o is not s))
stands = [[r1(s[0][0]), r1(s[0][1]), round(s[1], 4), r1(s[3]), nearest_node(s[2][:2], True), r1(s[2][0]), r1(s[2][1])] for s in stands]

holds = []
for x, z in L["holding_positions"]:
    for n, r in enumerate(rw):
        a, b = r["a"], r["b"]
        ln = math.hypot(b[0] - a[0], b[1] - a[1])
        ux, uz = (b[0] - a[0]) / ln, (b[1] - a[1]) / ln
        s, d = (x - a[0]) * ux + (z - a[1]) * uz, abs(-(x - a[0]) * uz + (z - a[1]) * ux)
        if 20 < d < 150 and -100 < s < ln + 100:
            holds.append([r1(x), r1(z), n, 0 if s < ln / 2 else 1, nearest_node((x, z), True)])

out = {"rw": rw, "nodes": [r1(v) for p in node_xz for v in p], "edges": [v for e in edge_list for v in e], "stands": stands, "holds": holds}
text = json.dumps(out, separators=(",", ":"))
with gzip.open("assets/airport/paths.json.gz", "wb", 9) as f:
    f.write(text.encode())
print(f"nodes {len(node_xz)} of {len(members)}, edges {len(edge_list)}, stands {len(stands)}, holds {len(holds)}, "
      f"{len(text)} B, {len(gzip.compress(text.encode(), 9))} B gzip")
