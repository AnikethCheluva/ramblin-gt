"""Bake data/raw (Overpass JSON + the 3DEP elevation raster) into the game's data:
  data/world.json      vectors in local decimetres (see AGENTS.md "World data")
  data/terrain.bin.gz  Int16 decimetres, rows along +z, each row delta-coded along +x, gzip
and repack those two, without loss, into the files the game downloads (see pack(); src/core/data.js unpacks them):
  data/world.v2.bin.gz, data/terrain.v2.bin.gz
  data/manifest.v2.json   file names and sizes (the loading bar's denominator)

python3 tools/bake.py            everything
python3 tools/bake.py terrain    terrain only: rewrites terrain.bin.gz and world.json's "terrain"/"h0", keeps the rest
python3 tools/bake.py world      world.json only: keeps terrain.bin.gz as it is
python3 tools/bake.py pack       only repacks world.json and terrain.bin.gz
python3 tools/bake.py motorway   only the motorways: cuts their bridges out of the ways and levels the ground under the rest (motorways())
python3 tools/bake.py streets    only the streets round downtown that the campus pull does not have (outer_streets())
python3 tools/bake.py downtown   a detailed region (fetch.DOWNTOWN) alone: data/downtown.<hash>.bin.gz and its name
                                 in src/regions/downtown.data.js. world.json and the terrain stay as they are.
python3 tools/bake.py eastside   the other one (fetch.EASTSIDE), with the ground beyond the terrain's east edge
"""
import gzip, json, math, os, re, sys, time, zlib
from array import array
from itertools import accumulate

from PIL import Image
from shapely.geometry import LineString, Point, Polygon, MultiPolygon
from shapely.geometry.polygon import orient
from shapely.ops import polygonize, unary_union

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fetch import CORE, DOWNTOWN, DT_M, EASTSIDE, GRID, LAT0, LON0, OUTER, STRIP, bb, dem_covers, overpass  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "raw")
OUT = os.environ.get("BAKE_OUT") or os.path.join(ROOT, "data")
RG = (sys.argv[1:2] or [""])[0]     # the region to bake, if it is one
DT = {"downtown": DOWNTOWN, "eastside": EASTSIDE}.get(RG)     # its rectangle
KX = 111320 * math.cos(math.radians(LAT0))
KZ = 110574.0
CAMPUS_REL = 3341535
# Fixed datum: game y = NAVD88 - H0 (Tech Green). The trench PROFILE and every research note use it.
H0 = 284.1


def proj(lat, lon):
    return ((lon - LON0) * KX, -(lat - LAT0) * KZ)


# ------------------------------------------------------------------ terrain
dem3 = {}


def elev(lat, lon, name="dem3dep"):
    """3DEP ground (m, NAVD88) at lat/lon: bilinear, tent-averaged over a 5 m footprint (the grid spacing)."""
    if name not in dem3:
        im = Image.open(os.path.join(RAW, name + ".tif"))
        dem3[name] = (im.load(), im.size, json.load(open(os.path.join(RAW, name + ".json"))))
    px, (w, h), e = dem3[name]

    def at(la, lo):
        fx = (lo - e["xmin"]) / (e["xmax"] - e["xmin"]) * w - 0.5
        fy = (e["ymax"] - la) / (e["ymax"] - e["ymin"]) * h - 0.5
        x0, y0 = min(max(int(math.floor(fx)), 0), w - 2), min(max(int(math.floor(fy)), 0), h - 2)
        u, v = fx - x0, fy - y0
        return (px[x0, y0] * (1 - u) * (1 - v) + px[x0 + 1, y0] * u * (1 - v)
                + px[x0, y0 + 1] * (1 - u) * v + px[x0 + 1, y0 + 1] * u * v)
    s = 0.0
    for a, wa in ((-2.5, 1), (0, 2), (2.5, 1)):
        for b, wb in ((-2.5, 1), (0, 2), (2.5, 1)):
            s += at(lat - b / KZ, lon + a / KX) * wa * wb
    return s / 16


# Hand fixes where the 5 m grid smooths a built step away, in metres relative to H0 at grid vertices (x, z):
# the ground at the foot of the Student Center's 2.5 m granite terrace wall (research/student_center_campanile.md).
DEM_FIX = {(-115, 20): 7.25, (-115, 25): 7.2, (-115, 30): 7.1, (-115, 35): 7.0,
           (-110, 15): 7.3, (-110, 20): 7.25, (-110, 25): 7.2, (-110, 30): 7.1, (-110, 35): 7.0}


def put(name, data):
    """Swap the file in atomically so a page loading mid-bake never sees half of it."""
    p = os.path.join(OUT, name)
    with open(p + ".tmp", "wb") as f:
        f.write(data)
    os.replace(p + ".tmp", p)


# A region's streets as surveyed (downtown's unless the east side is baked): kerb to kerb widths, lanes, the middle of the road, the decks and their heights, and the
# street over Peachtree Center station, which the 3DEP grid lost (up to 5.3 m too low). Not downloaded by the page.
STREETS = json.load(open(os.path.join(ROOT, "data", "%s_streets.json" % (RG if DT else "downtown"))))


def bake_terrain():
    g = GRID
    up = {(i, j): v for i, j, v in STREETS["raise"]}
    if not dem_covers():
        sys.exit("terrain: data/raw/dem3dep.tif does not cover fetch.GRID - run python3 tools/fetch.py terrain first")
    H = array("h")
    for j in range(g["nz"]):
        z = g["z0"] + j * g["dx"]
        lat = LAT0 - z / KZ
        prev = 0
        for i in range(g["nx"]):
            x = g["x0"] + i * g["dx"]
            v = DEM_FIX[(x, z)] if (x, z) in DEM_FIX else elev(lat, LON0 + x / KX) - H0
            if not -3000 < v < 3000:
                sys.exit("terrain: no data at %g, %g" % (x, z))
            v = int(round(v * 10)) + up.get((i, j), 0)
            H.append(v - prev)
            prev = v
    if sys.byteorder != "little":
        H.byteswap()
    put("terrain.bin.gz", gzip.compress(H.tobytes(), 9, mtime=0))
    print("terrain %d x %d, origin ground %+.2f m above the H0 datum" % (g["nx"], g["nz"], elev(LAT0, LON0) - H0))


def gz_ints(values, head=b"", mem=9):
    """gzip of head + values: zigzag (sign in the lowest bit), all low bytes, then all middle, then all high ones."""
    z = [v << 1 if v >= 0 else ~v << 1 | 1 for v in values]
    c = zlib.compressobj(9, zlib.DEFLATED, 31, mem, zlib.Z_FILTERED)
    return c.compress(head + b"".join(bytes(v >> s & 255 for v in z) for s in (0, 8, 16))) + c.flush()


# In the names of the packed files. A change of their layout needs a new number here, in src/core/data.js and in
# tools/build.mjs, so a page never reads a layout it does not know (an old script, or a file cached before a deploy).
V = "v2"


def pack_world(w):
    """uint32 length of the JSON, the world with every ring and line replaced by its number of values, then the values,
    each less the one two before it (x from x, z from z, one run through the whole file)."""
    pts = []

    def take(ring):
        pts.extend(ring)
        return len(ring)
    for k, f in (("buildings", "r"), ("roads", "p"), ("areas", "r"), ("barriers", "p")):
        for o in w[k]:
            o[f] = take(o[f])
            if "hl" in o:
                o["hl"] = [take(h) for h in o["hl"]]
    if "decks" in w:     # outlines in dm, heights in 1/20 m
        w["decks"] = {**w["decks"], "rings": [take(r) for r in w["decks"]["rings"]], "h": take(w["decks"]["h"])}
    w["trees"], w["campus"] = take(w["trees"]), [take(c) for c in w["campus"]]
    for k in ("grown", "bars"):
        if k in w:
            w[k] = take(w[k])
    if "marks" in w:
        w["marks"]["p"] = take(w["marks"]["p"])
    head = json.dumps(w, separators=(",", ":"), ensure_ascii=False).encode()
    return gz_ints([a - b for a, b in zip(pts, [0, 0] + pts)], len(head).to_bytes(4, "little") + head)


def pack_columns(w):
    """pack_world() for the east side, 100 kB smaller. Each list field by field: "f" has a field's values, most frequent first, the file
    which of them an object has (0: none); of the ids the numbers, each less the one before. All lengths in units of `q` dm, trees in metres."""
    pts, raw, late, q = [], [], [], 2

    def take(ring, u=q):
        pts.extend(round(v / u) for v in ring)
        return len(ring)

    def walls(ring):
        """Most corners are right angles: from the third corner on how far it goes square to the wall before it (the fourth of four: less
        the first wall's length), and what that misses by."""
        r = [round(v / q) for v in ring]
        pts.extend(r[:4])
        for i in range(4, len(r), 2):
            ex, ez, dx, dz = r[i - 2] - r[i - 4], r[i - 1] - r[i - 3], r[i] - r[i - 2], r[i + 1] - r[i - 1]
            L = math.sqrt(ex * ex + ez * ez)
            a = math.floor((ex * dz - ez * dx) / L + 0.5)
            first = math.floor(math.sqrt((r[2] - r[0]) ** 2 + (r[3] - r[1]) ** 2) + 0.5) if len(r) == 8 and i == 6 else 0
            late.extend((a - first, dx - math.floor(-ez * a / L + 0.5), dz - math.floor(ex * a / L + 0.5)))
        return len(ring)

    def cols(k, f=None):
        L = w[k]
        num, last, rows = [], 0, []
        for o in L:
            o = dict(o)
            if f:
                o[f] = (walls if k == "buildings" else take)(o[f])
            if "hl" in o:
                o["hl"] = [take(h) for h in o["hl"]]
            if "id" in o:
                a, n, z = re.match(r"([a-z])(\d+)(.*)", o.pop("id")).groups()
                num.append(int(n) - last)
                last, o["id"] = int(n), a + "|" + z
            if "x" in o:
                take([o.pop("x"), o.pop("z")])
            rows.append({k: json.dumps(v, ensure_ascii=False) for k, v in o.items()})
        out = {}
        for k in sorted({k for o in rows for k in o}):
            c = {}
            for o in rows:
                if k in o:
                    c[o[k]] = c.get(o[k], 0) + 1
            D = sorted(c, key=lambda v: (-c[v], v))
            at = {v: i + 1 for i, v in enumerate(D)}
            raw.extend(at.get(o.get(k), 0) for o in rows)
            out[k] = [json.loads(v) for v in D]
        raw.extend(late)
        late.clear()
        return {"n": len(L), "id": num, "f": out}
    for k, f in (("buildings", "r"), ("roads", "p"), ("areas", "r"), ("barriers", "p"), ("pois", None), ("props", None), ("stops", None), ("busstops", None)):
        w[k] = cols(k, f)
    w["trees"], w["bars"], w["marks"]["p"] = take(w["trees"], 10), take(w["bars"]), take(w["marks"]["p"])
    raw.extend(w["grown"])
    w["grown"] = len(w["grown"])
    n, h = w["strip"]["nx"], w["strip"]["h"]     # less left + up - up-left
    raw.extend(a - b - c + d for a, b, c, d in zip(h, [0] * n + h, [0] + h, [0] * (n + 1) + h))
    w["q"], w["pts"] = q, len(pts)
    head = json.dumps(w | {"strip": w["strip"] | {"h": len(h)}}, separators=(",", ":"), ensure_ascii=False).encode()
    return gz_ints([a - b for a, b in zip(pts, [0, 0] + pts)] + raw, len(head).to_bytes(4, "little") + head, 6)   # (6: shorter blocks, 7 kB smaller than 9 here)


def pack():
    """world: pack_world(). terrain: each height less left + up - up-left (0 outside the grid)."""
    w = json.load(open(os.path.join(OUT, "world.json")))
    nx = w["terrain"]["nx"]
    d = array("h", gzip.open(os.path.join(OUT, "terrain.bin.gz")).read())   # each less its left neighbour
    if sys.byteorder != "little":
        d.byteswap()
    files = {
        "world.%s.bin.gz" % V: pack_world(w),
        "terrain.%s.bin.gz" % V: gz_ints([a - b for a, b in zip(d, [0] * nx + list(d))]),
    }
    files["manifest.%s.json" % V] = json.dumps({"files": [{"name": n, "bytes": len(b)} for n, b in files.items()]}).encode()
    for n, b in files.items():
        put(n, b)
    print("packed", {n: len(b) for n, b in files.items()})


def write(world):
    put("world.json", json.dumps(world, separators=(",", ":"), ensure_ascii=False).encode())
    pack()


# The streets the Atlanta Streetcar runs in between the two packs (x 1581 to 2124; its LOOP in src/downtown/streetcar.js keeps
# 2.8 m right of their middle), and the asphalt under its turn out of Edgewood Ave: id, kind, name, width and line (dm).
TRACK_STREETS = [
    ("hand1", "tertiary", "Auburn Avenue Northeast", 110, [14400, 21133, 15808, 21148, 16569, 21151, 17126, 21158, 17919, 21164, 19186, 21182, 20117, 21189, 20738, 21196, 21236, 21196]),
    ("hand2", "residential", "Jackson Street Northeast", 110, [21236, 21196, 21251, 21462, 21249, 21814, 21246, 22046, 21230, 22447]),
    ("hand3", "service", "", 46, [21043, 22460, 21100, 22447, 21172, 22408, 21226, 22352, 21252, 22299, 21265, 22248, 21271, 22172]),
]


def outer_streets(world):
    """The campus pull has the arterials alone in some squares round downtown: the side streets there come from the packs of the
    detailed regions, which reach past their own rectangle. A region's pack (its json in data/) need not be there: what an
    earlier run took from it stays. (It can run again.)"""
    has, n, g = {re.split("[_~]", r["id"])[0] for r in world["roads"]}, 0, world["terrain"]
    inside = lambda b, x, z: b[0] * 10 < x < b[2] * 10 and b[1] * 10 < z < b[3] * 10
    land = (g["x0"], g["z0"], g["x0"] + g["dx"] * (g["nx"] - 1), g["z0"] + g["dx"] * (g["nz"] - 1))
    boxes = {"downtown": DOWNTOWN, "eastside": (2400, -900, 3680, 2640)}
    for name in boxes:
        f, new = os.path.join(ROOT, "data", name + ".json"), set()
        for r in json.load(open(f))["roads"] if os.path.exists(f) else []:
            key = re.split("[_~]", r["id"])[0]     # ("_1": the region's bake cut the way)
            p = list(zip(r["p"][::2], r["p"][1::2]))
            if key in has or r["k"] not in VEHICLE or not any(inside(land, x, z) and not any(inside(b, x, z) for b in boxes.values()) for x, z in p):
                continue
            q = {k: v for k, v in r.items() if k != "lo"}
            if r["id"] == "w1118731507_1":      # Auburn Ave: from here on TRACK_STREETS has it, as wide as the track needs
                q["p"] = r["p"][:4] + TRACK_STREETS[0][4][:2]
            world["roads"].append(q)
            new.add(key)
            n += 1
        has |= new
    for i, k, name, w, p in TRACK_STREETS:
        if i not in has:
            world["roads"].append({"id": i, "k": k, "p": p, **({"n": name, "ln": 2} if name else {}), "s": "asphalt", "w": w})
    print("streets round downtown:", n)


if sys.argv[1:] == ["pack"]:
    pack()
    sys.exit()
if sys.argv[1:] == ["terrain"]:
    bake_terrain()
    w = json.load(open(os.path.join(OUT, "world.json")))
    w["terrain"], w["h0"] = GRID, H0
    level(w)
    write(w)
    sys.exit()


def dm(v):
    return int(round(v * 5)) * 2 if RG == "eastside" else int(round(v * 10))    # the east side lies on a 2 dm grid: half the detail, 25 kB less


def num(v):
    if v is None:
        return None
    s = str(v).strip().lower().replace(",", ".")
    m = re.match(r"^([0-9]*\.?[0-9]+)\s*(m|meters|metres|ft|feet|')?", s)
    if not m:
        return None
    x = float(m.group(1))
    if m.group(2) in ("ft", "feet", "'"):
        x *= 0.3048
    return x


VEHICLE = {"motorway", "trunk", "primary", "secondary", "tertiary", "residential", "unclassified", "service", "living_street",
           "motorway_link", "trunk_link", "primary_link", "secondary_link", "tertiary_link", "busway", "road"}


# The motorways' own heights: OSM way -> [1 for each point on a bridge, heights (dm) every 10 m along the way and at its end],
# tracked through the 3DEP lidar (GA_Statewide_B2_2018: ground and bridge deck points near the centre line, the jumps and the
# gaps under other decks left out). None for the trench (src/core/trench.js has its profile).
MOTORWAY_Y = json.load(open(os.path.join(RAW, "motorway_y.json")))
TRENCH = (440, -1440, 900, 570)     # trench.js shapes the ground in here (from z 590 it blends into this)
BY_HAND = (600, 480, 960, 1080)     # ground.js has the bridges round Spring St and Williams St from photographs
LEDGE = {"w38976050"}               # a ramp on a ledge over the lanes that the 5 m grid cannot hold: a deck solid to the ground
PAD = 5                             # metres past the pavement that lie level with it: no 5 m triangle that rises reaches it


def motorways(world, H):
    """Splits each motorway way where it goes on or off a bridge ("br", and "y": the deck's height at both ends, dm, and 1 if it is solid; a deck is
    one straight plank, so a curved or humped one is several), and levels the ground across the pavement of the rest. The bare
    earth has neither: it falls away at the abutments, humps under other decks and tilts with the bank. (It can run again on
    what it made: the pieces are joined first.)"""
    g = world["terrain"]
    X0, Z0, DX, NX, NZ = g["x0"], g["z0"], g["dx"], g["nx"], g["nz"]
    inbox = lambda b, x, z: b[0] < x < b[2] and b[1] < z < b[3]
    roads, beds = [], []
    for r in world["roads"]:            # join what an earlier run cut
        if "~" in r["id"]:
            roads[-1]["p"] += r["p"][2:]
        else:
            roads.append(r)
    out = []
    for r in roads:
        if r["id"] not in MOTORWAY_Y:
            out.append(r)
            continue
        on, y = MOTORWAY_Y[r["id"]]
        v = [(r["p"][i] / 10, r["p"][i + 1] / 10) for i in range(0, len(r["p"]), 2)]
        s = [0.0]
        for a, b in zip(v, v[1:]):
            s.append(s[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
        S = [min(10.0 * i, s[-1]) for i in range(len(y) - 1)] + [s[-1]]

        def at(d):
            i = next(i for i in range(len(v) - 1) if d <= s[i + 1] + 1e-6)
            t = (d - s[i]) / ((s[i + 1] - s[i]) or 1)
            return v[i][0] + (v[i + 1][0] - v[i][0]) * t, v[i][1] + (v[i + 1][1] - v[i][1]) * t

        def yat(d):
            i = next(i for i in range(len(S) - 1) if d <= S[i + 1] + 1e-6)
            return y[i] + (y[i + 1] - y[i]) * (d - S[i]) / ((S[i + 1] - S[i]) or 1)
        hand, dt = any(inbox(BY_HAND, *q) for q in v), any(inbox(DOWNTOWN, *q) for q in v)
        up = []
        for d, h in zip(S, y):
            x, z = at(d)
            i, j = round((x - X0) / DX), round((z - Z0) / DX)
            near = [H[q][p] for q in range(j - 2, j + 3) for p in range(i - 2, i + 3)] if 2 <= i < NX - 2 and 2 <= j < NZ - 2 else [h]
            up.append((h - near[len(near) // 2], h - min(near)))
        # (a bridge over a hollow the grid fills is none here, unless the road below is right beside it)
        deck = [c == "1" and (u > 4 or v > 60) or u > 10 for c, (u, v) in zip(on, up)]
        if hand or dt:                      # (downtown's pack has its ways whole)
            deck = [r["id"] in LEDGE] * len(S)
        for i in range(1, len(S) - 1):      # no plug of earth between two decks, no plank on the ground
            if not deck[i] and any(deck[max(0, i - 2):i]) and any(deck[i + 1:i + 3]):
                deck[i] = True
        runs = []
        for i, f in enumerate(deck):
            if f:
                a, b = max(0, i - 1), min(len(S) - 1, i + 1)
                if runs and a <= runs[-1][1]:
                    runs[-1][1] = b
                else:
                    runs.append([a, b])

        def planks(a, b):
            """[a, b] in pieces whose straight line, seen along the straight line between their ends, is within 25 cm of y."""
            (ax, az), (bx, bz) = at(a), at(b)
            L = math.hypot(bx - ax, bz - az)
            worst = (0, 0)
            n = int((b - a) // 5)
            for q in range(1, n):
                d = a + (b - a) * q / n
                x, z = at(d)
                t = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (L * L or 1)
                worst = max(worst, (abs(yat(a) + (yat(b) - yat(a)) * t - yat(d)), d))
            if worst[0] <= 2.5 and L > 0.97 * (b - a) or b - a < 24:
                return [(a, b)]
            m = (a + b) / 2
            return planks(a, m) + planks(m, b)
        cuts, d = [], 0.0
        for a, b in runs:
            if S[a] > d:
                cuts.append((d, S[a], 0))
            cuts += [(q, w, 1) for q, w in planks(S[a], S[b])]
            d = S[b]
        if d < s[-1] - 0.01:
            cuts.append((d, s[-1], 0))
        for n, (a, b, f) in enumerate(cuts):
            pts = [at(a)] + [q for q, d in zip(v, s) if a + 0.5 < d < b - 0.5] + [at(b)]
            q = {**r, "id": r["id"] + ("~%d" % n if n else ""), "p": [dm(c) for xy in pts for c in xy]}
            q.pop("y", None)
            q.pop("tn", None)               # (a "tunnel" is the open road under a wide deck: Piedmont Ave at Ralph McGill Blvd)
            if not hand and not dt:
                q.pop("br", None)
            if f:
                q.update(br=1, y=[round(yat(a)), round(yat(b))] + [1] * (r["id"] in LEDGE), ly=q.get("ly") or 1)
            out.append(q)
            if not f and not q.get("br") and not q.get("tn"):
                ds = [a] + [d for d in S if a < d < b] + [b]
                beds.append((q, [(*at(d), yat(d)) for d in ds]))
    world["roads"] = out
    # What keeps its ground beside the pavement: streets, and the ground where their bridges start.
    keep = {}                           # vertex -> how far off a motorway's pavement it must lie for that
    for r in sorted(out, key=lambda r: "br" in r):     # bridges last: a street's bridge can reach out to its bank
        if r["k"].startswith("motorway") or r.get("tn") or r["k"] not in VEHICLE:
            continue
        p, hw = [c / 10 for c in r["p"]], r["w"] / 20 + 0.5
        n = len(p)
        segs = [p[i:i + 4] for i in range(0, n - 2, 2)]
        if r.get("br"):
            segs = []
            for a, b in ((0, 2), (n - 2, n - 4)):
                L = math.hypot(p[b] - p[a], p[b + 1] - p[a + 1]) or 1
                segs.append([p[a], p[a + 1], p[a] - (p[b] - p[a]) / L * 20, p[a + 1] - (p[b + 1] - p[a + 1]) / L * 20])
        for ax, az, bx, bz in segs:
            for i, j, d, t in reach(ax, az, bx, bz, hw, g):
                keep[i, j] = 3.6 if r.get("br") and (t < 0.5 or (i, j) not in keep) else 0.5
    ends = {}
    for r in out:
        if r["k"].startswith("motorway"):
            for e in (tuple(r["p"][:2]), tuple(r["p"][-2:])):
                ends[e] = ends.get(e, 0) + 1
    bed = {}
    for r, q in beds:
        e = r["w"] / 20 + (1.8 if r["k"] == "motorway" else 0.6)
        L = sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(q, q[1:]))
        e0, e1 = ends[tuple(r["p"][:2])] < 2, ends[tuple(r["p"][-2:])] < 2     # a ramp eases into the street it ends on
        d = 0
        for (ax, az, ya), (bx, bz, yb) in zip(q, q[1:]):
            l = math.hypot(bx - ax, bz - az)
            for i, j, o, t in reach(ax, az, bx, bz, e + PAD, g):
                c = d + l * t
                w = min(1, (c / 12 if e0 else 1), ((L - c) / 12 if e1 else 1))
                bed.setdefault((i, j), []).append((o - e, ya + (yb - ya) * t, w))
            d += l
    n = 0
    for (i, j), b in bed.items():
        x, z = X0 + i * DX, Z0 + j * DX
        o, y, w = min(b)
        low = min(b, key=lambda q: q[1] + (q[0] > (3.6 if (x, z) in ((780, 860), (785, 860)) else 1.5)) * 1e4)
        if low[1] < y - 30:             # a ramp that starts on the bank right over another: the one below wins
            o, y, w = low
        on = [(-q[0], q[1]) for q in b if q[0] < 0 and q[1] < y + 30]
        if on:                          # several carriageways: their mean, weighted by how far inside each it lies
            y = sum(a * h for a, h in on) / sum(a for a, h in on)
        if inbox(TRENCH, x, z) or o > keep.get((i, j), 9e9):
            continue
        h = H[j][i] + w * (y - H[j][i])
        n += round(h) != H[j][i]
        H[j][i] = round(h)
    print("motorways", len(out) - len(roads), "cuts", sum("y" in r for r in out), "planks", n, "heights")


def reach(ax, az, bx, bz, e, g):
    """The grid's vertices within e metres of a piece of line: column, row, distance, place along it (0 to 1)."""
    dx, dz, G = bx - ax, bz - az, g["dx"]
    L2 = dx * dx + dz * dz or 1
    for j in range(max(0, math.ceil((min(az, bz) - e - g["z0"]) / G)), min(g["nz"] - 1, math.floor((max(az, bz) + e - g["z0"]) / G)) + 1):
        for i in range(max(0, math.ceil((min(ax, bx) - e - g["x0"]) / G)), min(g["nx"] - 1, math.floor((max(ax, bx) + e - g["x0"]) / G)) + 1):
            x, z = g["x0"] + i * G, g["z0"] + j * G
            t = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / L2))
            d = math.hypot(ax + dx * t - x, az + dz * t - z)
            if d < e:
                yield i, j, d, t


def level(world):
    """motorways() on data/terrain.bin.gz."""
    g, n = world["terrain"], world["terrain"]["nx"]
    d = array("h", gzip.open(os.path.join(OUT, "terrain.bin.gz")).read())
    if sys.byteorder != "little":
        d.byteswap()
    H = [list(accumulate(d[j * n:j * n + n])) for j in range(g["nz"])]
    motorways(world, H)
    d = array("h", [b - a for r in H for a, b in zip([0] + r, r)])
    if sys.byteorder != "little":
        d.byteswap()
    put("terrain.bin.gz", gzip.compress(d.tobytes(), 9, mtime=0))


if sys.argv[1:] in (["motorway"], ["streets"]):
    w = json.load(open(os.path.join(OUT, "world.json")))
    level(w) if sys.argv[1] == "motorway" else outer_streets(w)
    write(w)
    sys.exit()


# ------------------------------------------------------------------ OSM
def load(name):
    p = os.path.join(RAW, name)
    if not os.path.exists(p):
        print("missing", name)
        return []
    return json.load(open(p))["elements"]


# Detail pull beside osm_core.json, cached in data/raw/osm_detail_<name>.json and fetched here on the first bake.
# The outer pull has arterials only (fetch.Q_OUTER), so without it the BeltLine had no streets. (Atlantic Station is in
# osm_core.json since CORE's north edge moved to 33.7965.)
# east: streets only, in ground.js's 5 m east boxes (EAST there; x0, z0, x1, z1 in metres): Virginia Ave over the
#   Eastside Trail, Old Fourth Ward, Virginia-Highland. Fetched over their bounding box, kept where they touch a box.
Q_DETAIL = """[out:json][timeout:180];
(
  way["highway"~"^(secondary_link|tertiary|tertiary_link|residential|unclassified|living_street|pedestrian|cycleway|busway)$"]({b});
  way["highway"="service"]["name"]({b});
);
out body;
>;
out skel qt;"""
EAST = [(1690, -2400, 2760, -900), (1690, -900, 2600, -780), (2600, -900, 3560, 2480)]
x0, z0, x1, z1 = min(b[0] for b in EAST), min(b[1] for b in EAST), max(b[2] for b in EAST), max(b[3] for b in EAST)
DETAIL = {"east": Q_DETAIL.format(b=bb((LAT0 - z1 / KZ, LON0 + x0 / KX, LAT0 - z0 / KZ, LON0 + x1 / KX)))}


detail_els = []
for name, q in DETAIL.items():    # fetched only when missing (no .q beside them): delete the file to refetch
    if not os.path.exists(os.path.join(RAW, "osm_detail_%s.json" % name)):
        overpass(q, os.path.join(RAW, "osm_detail_%s.json" % name))
    el = load("osm_detail_%s.json" % name)
    if name == "east":    # not its cycleways: beltline.js builds the Eastside Trail and its bridges itself
        nd = {e["id"]: proj(e["lat"], e["lon"]) for e in el if e["type"] == "node"}
        el = [e for e in el if e["type"] != "way" or (e.get("tags") or {}).get("highway") != "cycleway" and any(
            b[0] <= nd[n][0] <= b[2] and b[1] <= nd[n][1] <= b[3] for n in e["nodes"] if n in nd for b in EAST)]
    detail_els += el

els = load("osm_core.json") + detail_els
if DT:
    els += load("osm_%s.json" % RG)
outer_els = load("osm_outer.json")
nodes, ways, rels = {}, {}, {}
outer_ids = set()
for src, is_outer in ((els, False), (outer_els, True)):
    for e in src:
        t = e["type"]
        if t == "node":
            nodes[e["id"]] = proj(e["lat"], e["lon"])
            if "tags" in e and not is_outer:
                ways.setdefault(("n", e["id"]), e)
        elif t == "way":
            if e["id"] in ways and "tags" in ways[e["id"]]:
                continue
            ways[e["id"]] = e
            if is_outer:
                outer_ids.add(("w", e["id"]))
        elif t == "relation":
            if e["id"] in rels and "tags" in rels[e["id"]]:
                continue
            rels[e["id"]] = e
            if is_outer:
                outer_ids.add(("r", e["id"]))

if DT:
    for n, (dx, dz) in STREETS["nodes"].items():
        if int(n) in nodes:
            nodes[int(n)] = (nodes[int(n)][0] + dx, nodes[int(n)][1] + dz)

core_ids_w = {e["id"] for e in els if e["type"] == "way"}
core_ids_r = {e["id"] for e in els if e["type"] == "relation"}
cS, cW, cN, cE = CORE
cx0, cz1 = proj(cS, cW)
cx1, cz0 = proj(cN, cE)
core_z1 = cz1
if DT:      # the same rules, with the region's rectangle in the core's place
    cx0, cz0, cx1, cz1 = DT
    core_z1 = max(core_z1, cz0) if RG == "downtown" else cz0


def way_coords(w):
    return [nodes[n] for n in w.get("nodes", []) if n in nodes]


def way_poly(w):
    c = way_coords(w)
    if len(c) < 4 or w["nodes"][0] != w["nodes"][-1]:
        return None
    try:
        p = Polygon(c)
        if not p.is_valid:
            p = p.buffer(0)
        return p if not p.is_empty else None
    except Exception:
        return None


def rel_poly(r):
    outs, ins = [], []
    for m in r.get("members", []):
        if m["type"] != "way" or m["ref"] not in ways:
            continue
        c = way_coords(ways[m["ref"]])
        if len(c) < 2:
            continue
        (ins if m.get("role") == "inner" else outs).append(LineString(c))
    if not outs:
        return None
    try:
        o = unary_union(list(polygonize(outs)))
        if ins:
            i = unary_union(list(polygonize(ins)))
            o = o.difference(i)
        return o if not o.is_empty else None
    except Exception:
        return None


def polys_of(g):
    if g is None:
        return []
    if isinstance(g, Polygon):
        return [g]
    if isinstance(g, MultiPolygon):
        return list(g.geoms)
    return [p for p in getattr(g, "geoms", []) if isinstance(p, Polygon)]


def ring_out(coords):
    c = list(coords)[:-1]
    return [v for xy in c for v in (dm(xy[0]), dm(xy[1]))]


def encode_poly(p, tol, min_hole=20.0):
    p = orient(p.simplify(tol, preserve_topology=True), sign=1.0)
    if p.is_empty or len(p.exterior.coords) < 4:
        return None, None
    holes = [ring_out(i.coords) for i in p.interiors if Polygon(i).area >= min_hole and len(i.coords) >= 4]
    return ring_out(p.exterior.coords), holes or None


# Campus outline (Georgia Tech, OSM relation 3341535).
campus_geom = rel_poly(rels[CAMPUS_REL]) if CAMPUS_REL in rels else None
campus_rings = [ring_out(orient(p.simplify(1.0), 1.0).exterior.coords) for p in polys_of(campus_geom)]
print("campus polygons", len(campus_rings))

# ------------------------------------------------------------------ buildings
HOUSE = {"house", "detached", "semidetached_house", "terrace", "bungalow", "residential"}
SMALL = {"shed", "kiosk", "carport", "garage", "garages", "hut", "cabin", "toilets", "service", "guardhouse", "booth"}
BIG = {"warehouse", "industrial", "storage_tank", "hangar"}


def height_of(t, area):
    h = num(t.get("height"))
    lv = num(t.get("building:levels"))
    rlv = num(t.get("roof:levels")) or 0
    bt = t.get("building") or t.get("building:part") or "yes"
    house_like = bt in HOUSE or bt == "apartments" and (lv or 0) <= 3
    if h is None:
        if lv:
            h = lv * (3.1 if house_like else 3.75) + (1.0 if house_like else 1.5)
        elif bt in HOUSE:
            h = 7.0
        elif bt in SMALL:
            h = 3.5
        elif bt == "roof":
            h = 4.5
        elif bt in BIG:
            h = 9.0
        else:
            h = min(9 + math.sqrt(area) / 6, 19)
        h += rlv * 2.6
    mh = num(t.get("min_height"))
    if mh is None and num(t.get("building:min_level")):
        mh = num(t.get("building:min_level")) * 3.75
    rh = num(t.get("roof:height")) or (rlv * 2.6 if rlv else 0)
    return h, (mh or 0), rh, lv


# Campus buildings OSM gives no height or levels: metres and storeys from GT's public building layer (FLOORCOUNT, about
# 3.5 m a floor, 2.6 m a parking level) and the estimates in Microsoft's building footprints. Any other untagged campus
# building takes the two-storey rule in add_building.
CAMPUS_H = {
    "w43332751": (8.5, 3), "w42825663": (11, 4), "w42796811": (13, 5), "w977377067": (12.5, 4), "w42726829": (18.5, 7),   # decks: Student Center, Curran, North, Dalney, 10th & Home
    "w42831367": (9.5, 2), "w42872499": (9, 2), "w42872500": (8, 2), "w43335057": (7.5, 2), "w43335055": (7.5, 2),        # Smithgall, Whitehead, pharmacy, Business Services, HR
    "w42821538": (8, 2), "w43335096": (9, 2), "w43335122": (6, 1), "w42706134": (11.5, 3), "r3178627": (12, 3),           # SREB, Food Processing, Tech Way, Lamar Allen, Weber I
    "r3178625": (12, 3), "w43331463": (27, 7), "w43331465": (15, 4), "w43331393": (11.5, 3), "w43331406": (13, 3),        # Weber III, Centennial Research, Baker, GTRI North, GTRI South
    "w42706702": (11.5, 3), "w42706703": (11.5, 3), "w42706711": (13, 4), "w42706716": (12, 3), "w42726571": (11.5, 3),   # French, Lyman, Bill Moore, Alumni House, Luck Facilities
    "w42830543": (14.5, 4), "w42830610": (14.5, 4), "w42831050": (15, 4), "w42831083": (14, 4), "w42872633": (14.5, 4),   # Savant, Swann, ESM, Guggenheim, Groseclose
    "w42872634": (14.5, 4), "w43330347": (12, 3), "w177021936": (12.5, 3), "w977377066": (12.5, 3), "w42825379": (12, 3),   # ISyE, Grants, Emerson, Dalney offices, GTRC
    "w42872649": (22, 6), "w42796800": (22, 6), "w42796745": (19, 5), "w42796835": (19, 5), "w42872682": (19, 4),         # Love, ES&T, Petit, Marcus, MaRC: laboratory storeys run taller
    "w42872689": (19, 4), "w88636657": (19, 4), "w43332682": (16.5, 4), "w42706129": (12.5, 3),                           # MRDC, Boggs, Whitaker, Pettit
    "w42706662": (13, 3), "w42726049": (13, 3), "w42725969": (13, 3), "w951519945": (13, 3), "w42726125": (11.5, 3),      # taller Greek houses: Sigma Nu, Theta Chi, Alpha Gamma Delta, Alpha Phi, Psi Upsilon
    "w42706710": (12, 2), "w42706705": (12, 2), "w1258398253": (12.5, 3), "w42706800": (9.6, 2), "w42830641": (8.8, 2),   # Carnegie, Bradley, Veterans Resource Center (no row of its own), WCF, Chapin
    "w179213909": (9.9, 2), "w43330604": (10.4, 2), "w43330608": (10.4, 2), "w269845589": (11.5, 2), "w269845591": (11.5, 2), "w269845748": (11.5, 2),   # Facilities Annex, the 10th St chiller plant and its towers
    # Shops round 14th and Hemphill, off campus: FEMA USA Structures, and shadows in the county's 2024 aerial where FEMA has none.
    "w230598227": (4.1, 1), "w230598228": (5, 1), "w269845712": (6, 2), "w269845443": (4.5, 1), "w269845516": (4.1, 1),   # Antico, Gio's, Cafe Antico and its annex, 580 14th
    "w269845507": (4.2, 1), "w269845495": (6.7, 1), "w269845672": (4.4, 1), "r5369287": (4.2, 1), "w269845674": (4.2, 1),   # shops on Hemphill and 14th, the Shell
    "w360619293": (5.5, 1), "w269845503": (3.4, 1), "w269845499": (3.5, 1), "w269845512": (4.6, 1), "w269845665": (7, 2),   # its canopy, Burger King, 558/568 14th
    "w269845799": (3.5, 1), "w269845475": (5, 1), "w269845676": (4, 1), "w269845505": (7, 1), "w269845677": (4.7, 1),       # McDonald's, Krystal, Cook Out, the garage
    "w269845466": (6.3, 1), "w973196731": (4.2, 1), "w269845662": (5.3, 1), "w269845517": (4.8, 1), "w269845682": (7.6, 1),   # Waffle House, 530 14th
    "w269845472": (4.3, 1), "w269845670": (3.5, 1), "w269845659": (8.5, 2), "w269748148": (8.3, 2), "w269845656": (7.9, 2),   # Chick-fil-A, the water works
    "w269845772": (3.2, 1), "w269748154": (5.9, 1), "w269845838": (4, 1), "w269845631": (6.2, 1), "w269748258": (4.5, 1),
    "w269748158": (6, 1), "w269748166": (6, 1), "w269845626": (7.2, 2), "w269845356": (9.4, 3), "w269748151": (3.5, 1),
}


def in_core(x, z):    # osm_core.json's box (fetch.CORE, ground.js's fine region)
    return cx0 <= x <= cx1 and cz0 <= z <= cz1


campus_union = unary_union(polys_of(campus_geom)) if campus_geom is not None else None
buildings, part_geoms, outline_geoms = [], [], []
seen = set()


def add_building(key, t, g, is_part):
    for k, p in enumerate(polys_of(g)):
        if p.area < 12:
            continue
        cen = p.centroid
        outer = key in outer_ids and not in_core(cen.x, cen.y)
        h, mh, rh, lv = height_of(t, p.area)
        # West Midtown strip (in the core, west of its old edge at x -1172): its untagged warehouses, shops and offices
        # are mostly one or two storeys, so the generic 9-19 m default reads three storeys too tall there.
        if not outer and cen.x < -1172 and num(t.get("height")) is None and not num(t.get("building:levels")) \
                and (t.get("building") or "yes") in ("yes", "retail", "commercial"):
            h = min(5.5 + math.sqrt(p.area) / 12, 10.0)
        bid = "%s%d%s" % (key[0], key[1], "" if k == 0 else "_%d" % k)
        campus = campus_union is not None and campus_union.contains(cen)
        if bid in CAMPUS_H:
            h, lv = CAMPUS_H[bid]
        elif campus and not is_part and h == min(9 + math.sqrt(p.area) / 6, 19):    # height_of knew nothing
            h, lv = (9.0, 2) if t.get("amenity") in ("social_centre", "social_center") else (3.5 if p.area < 60 else min(5.5 + math.sqrt(p.area) / 12, 10.0), None)
        if outer and not (h >= 12 or p.area >= 2000):
            continue
        r, holes = encode_poly(p, 0.4)
        if not r:
            continue
        b = {"id": bid, "r": r, "h": dm(h), "t": t.get("building") or t.get("building:part") or "yes"}
        if holes:
            b["hl"] = holes
        if mh:
            b["mh"] = dm(mh)
        if rh:
            b["rh"] = dm(rh)
        if lv:
            b["lv"] = lv
        for src, dst in (("name", "n"), ("roof:shape", "rs"), ("roof:colour", "rc"), ("building:colour", "bc"),
                         ("building:material", "bm"), ("amenity", "am")):
            if t.get(src):
                b[dst] = t[src]
        if is_part:
            b["part"] = 1
        if outer:
            b["o"] = 1
        if campus:
            b["cp"] = 1
        buildings.append((b, p))


for key, e in list(ways.items()):
    if isinstance(key, tuple):
        continue
    t = e.get("tags") or {}
    if "building" in t and t["building"] not in ("no", "demolished", "proposed"):
        add_building(("w", key), t, way_poly(e), False)
    elif "building:part" in t and t["building:part"] != "no":
        add_building(("w", key), t, way_poly(e), True)
for rid, r in rels.items():
    t = r.get("tags") or {}
    if "building" in t and t.get("type") == "multipolygon" and t["building"] not in ("no", "demolished"):
        add_building(("r", rid), t, rel_poly(r), False)
    elif "building:part" in t and t.get("type") == "multipolygon":
        add_building(("r", rid), t, rel_poly(r), True)

# Outlines that contain parts: parts carry the heights, the outline keeps its id for landmarks and collision.
from shapely.strtree import STRtree  # noqa: E402

parts = [(b, p) for b, p in buildings if b.get("part")]
part_pts = [pp.representative_point() for _, pp in parts]
tree = STRtree(part_pts) if part_pts else None
for b, p in buildings:
    if b.get("part") or tree is None:
        continue
    cand = tree.query(p.buffer(0.5))
    big = p.buffer(0.5)
    inside = [parts[i][0] for i in cand if big.contains(part_pts[i])]
    if inside:
        b["hp"] = 1
        for pb in inside:
            pb["of"] = b["id"]
        b["h"] = max(b["h"], max(pb["h"] for pb in inside))

# Outer towers whose height sits on building parts (osm_parts.json): Q_OUTER asks for outlines only, so they fell back to
# the 9-19 m default. Only outlines with a part of 40 m / 10 floors or more that stands 15 m over what they have now;
# not the four a landmark module draws whole (Marriott Marquis, Hyatt Regency, Georgia-Pacific, The Juniper).
pnodes = {e["id"]: proj(e["lat"], e["lon"]) for e in load("osm_parts.json") if e["type"] == "node"}
pw = []
for e in load("osm_parts.json"):
    if e["type"] == "way" and len(e["nodes"]) > 3 and e["nodes"][0] == e["nodes"][-1] and "tags" in e:
        g = Polygon([pnodes[n] for n in e["nodes"]]).buffer(0)
        if not in_core(g.centroid.x, g.centroid.y):
            pw.append((e, e["tags"], g))
known = {b["id"]: (b, p) for b, p in buildings}
pparts = [q for q in pw if "building:part" in q[1] and "building" not in q[1]]
for e, t, g in pw:
    oid = "w%d" % e["id"]
    if "building" not in t or e["id"] in (39448231, 40808010, 479134200, 1300600863):
        continue
    rim = g.buffer(0.5)
    mine = [q for q in pparts if rim.contains(q[2].representative_point())]
    hs = [height_of(q[1], q[2].area)[0] for q in mine if num(q[1].get("height")) or num(q[1].get("building:levels"))]
    if not hs or max(hs) < 39 or max(hs) < (known[oid][0]["h"] / 10 if oid in known else 0) + 15:
        continue
    if oid not in known:
        outer_ids.add(("w", e["id"]))
        add_building(("w", e["id"]), t, g, False)
        known[oid] = buildings[-1]
    o = known[oid][0]
    # Parts that fill the outline replace it; a tower on part of a deck stands on that deck's roof instead.
    whole = unary_union([q[2] for q in mine]).area > 0.9 * g.area
    for e2, t2, g2 in mine:
        h = height_of(t2, g2.area)[0]
        if "w%d" % e2["id"] in known or not whole and h < 39:
            continue
        outer_ids.discard(("w", e2["id"]))      # keep it however low it is
        add_building(("w", e2["id"]), t2, g2, True)
        b = buildings[-1][0]
        b["of"], b["o"] = oid, 1
        if not whole:
            b["mh"] = max(b.get("mh", 0), o["h"] - 5)
        known[b["id"]] = buildings[-1]
    if whole:
        o["hp"], o["h"] = 1, max(o["h"], dm(max(hs)))
buildings = [b for b, p in buildings]
print("buildings", len(buildings), "outer", sum(1 for b in buildings if b.get("o")), "parts", len(parts))

# ------------------------------------------------------------------ roads
WIDTH = {
    "motorway": 11.0, "trunk": 10.0, "primary": 12.0, "secondary": 10.5, "tertiary": 9.0, "residential": 7.0,
    "unclassified": 6.5, "service": 4.5, "living_street": 5.5, "pedestrian": 6.0, "footway": 2.4, "path": 2.0,
    "cycleway": 3.0, "steps": 2.6, "track": 3.0, "motorway_link": 6.0, "trunk_link": 6.0, "primary_link": 6.0,
    "secondary_link": 6.0, "tertiary_link": 5.5, "bridleway": 2.0, "platform": 3.0, "busway": 7.0, "road": 6.0,
}
# Measured widths of GT's main walks (research/culc_green.md; Atlantic Drive is a converted street, SCUP award page).
WIDTH_ID = {9245986: 7, 303454533: 7, 1072133831: 7, 41679635: 7, 41604183: 7, 369133027: 7, 43735098: 7,
            178721866: 6.5, 179980954: 7, 233974186: 6, 1453230957: 6, 1453230958: 6,
            233974187: 6, 233974191: 6, 233974193: 6, 233974195: 6, 43674693: 6,
            96443991: 10.2, 179238156: 10.2, 179238155: 10.2, 327496715: 10.2,   # Tech Parkway (Esri: 10-10.5 m)
            # Howell Mill, Monroe and Luckie: two lanes, but 10-11 m kerb to kerb (Esri imagery)
            9254778: 10.3, 361218259: 10.3, 9254772: 10.3, 1377774688: 10.3, 1372101744: 10.3, 1372101745: 10.3,
            9278026: 10.3, 75359070: 10.3, 1064344685: 10.3, 1442134058: 10.3,
            959690884: 10.2,      # Peachtree St, 10th St to Ponce (Esri: 10.5 m at 3rd)
            1534659926: 2, 1534659927: 2}   # Juniper St's bike lane
WIDE = {"motorway", "motorway_link", "trunk", "trunk_link"}
LANE_W = 3.1     # urban travel lane (10-11 ft)
BIKE_W, PARK_W = 1.5, 2.2   # added per side: bike lane (its line sits this far in from the kerb), parallel parking lane
# Parking lanes read off Esri imagery (bits: 1 left, 2 right). Tech Parkway from North Ave to the bend at x -569: the
# north side only, whatever OSM's parking:lanes:both says (the ways run west, so north is right). Fowler St from 5th to
# 10th: both sides, untagged in OSM.
PARK_ID = {96443991: 2, 179238156: 2, 179238155: 2, 327496715: 2, 311764291: 3}
# Streets rebuilt since OSM was tagged: fields of the baked road, over what its tags give. cy: 1 / 2 a two-way cycle
# track (3.6 m) along the left / right kerb, 3 a protected one-way bike lane (1.9 m and a 0.9 m buffer) at the right one.
CY_W = (0, 3.6, 3.6, 2.8)       # as ground.js and data.js have them
_WP = {"_ln": 3, "_li": 3, "_wt": 14.9, "pk": 2, "bl": 0, "cy": 3}      # three lanes, parking, buffer, bike lane (Midtown Alliance, July 2026)
_SPR = {"_ln": 3, "_li": 3, "_wt": 11.8, "bl": 0, "cy": 3}               # Esri: 11.6-11.8 m kerb to kerb from 12th to 3rd
_JUN = {"_ln": 2, "_li": 2, "_wt": 6.6}                                  # Juniper St: the bike lane is its own way, west of the buffer
STREET_ID = {
    # Ferst Dr / 5th St two-way track (GT Facilities, 2024-25) on the campus side, from the Groseclose drive to the bridge
    **{"w" + i: {"bl": 0, "cy": 2, "pk": 0, "_wt": 10.2} for i in    # (the plan has no parking lane by Hemphill Ave)
       ("234900122b", "310449467", "310449466", "179231491", "370317314", "44450078", "1118916314", "1118916315")},
    "w311764289": {"bl": 0, "cy": 2, "_wt": 13.3}, **{"w" + i: {"bl": 0, "cy": 1, "_wt": 13.3} for i in ("311764288", "144425184")},
    "w310449462": {"bl": 0, "cy": 1, "_wt": 13.3, "_ln": 3, "_li": 3, "tw": 1},       # between the two left-turn pockets
    # The bridge: a 48 ft (14.4-14.6 m) roadway, not OSM's 8.7 m, with a lane each way and a centre turn lane since 2025.
    "w26800206": {"bl": 0, "cy": 1, "_wt": 14.4, "_ln": 3, "_li": 3, "lb": 0, "tw": 1},
    **{"w" + i: _WP for i in ("44450082", "311764308", "1117890734", "234013261", "311764298", "311764294", "75359067")},
    **{"w" + i: {"bl": 0, "cy": 3, "_wt": 18} for i in ("75359073", "311764304")},   # five lanes by 10th St: no parking
    **{"w" + i: _SPR for i in ("48663359", "306157879", "234013260", "1103152009", "234013259")},
    **{"w" + i: _JUN for i in ("9272944", "1029549928", "750019484", "1118733307", "1029549929", "435349852")},
    "w1534659926": {"s": "asphalt"}, "w1534659927": {"s": "asphalt"},
    "w750019484b": {"_ln": 3, "_li": 3, "_wt": 9}, "w970097385": {"_ln": 3, "_li": 3, "_wt": 9},   # a turn lane before 10th St and Ponce
    # 14th St since spring 2026: the two-way track behind a concrete kerb on the north side, two lanes west and one east by
    # the SCC (Urbanize Atlanta, May 2026), one each way and a centre turn lane further on (GDOT's plan)
    **{"w" + i: {"bl": 0, "cy": 2, "_ln": 3, "_li": 3, "lb": 1, "_wt": 13.4} for i in ("1534518938", "1534518937", "371435845", "1466674243")},
    "w1566497461": {"bl": 0, "cy": 2, "_ln": 3, "_li": 3, "lb": 0, "tw": 1, "_wt": 13.4},
    # Hemphill Ave between 14th St and the fork: two lanes each way, the inner one south for left turns (2024 aerial)
    "w1118916313": {"bl": 0, "_ln": 4, "_li": 2, "_wt": 12, "tb": "l|tr"}, "w295580652": {"tl": "l|tr", "p": [-9304, -13512, -9152, -13165, -9097, -13091, -9045, -13016]},
    "w112511432": {"p": [-9045, -13016, -9068, -13105, -9087, -13195, -9329, -13811]},   # both halves straight on out of it
    # Northside Dr southbound below 14th St: two lanes and 3 m of hatched paint at their left (il, dm; 2024 aerial)
    **{"w" + i: {"_ln": 2, "_li": 2, "_wt": 10.9, "il": 30} for i in ("1256478388", "1052987775", "48663360")},
    # its walks: 14th St's north one stands 1.1 m back behind a strip of grass, and none cuts across the triangle by Northside Dr
    "w1213690089": {"p": [-8877, -12873, -8800, -12877, -8442, -12875, -7837, -12874, -7404, -12874], "_wt": 2},
    "w764131722": {"p": [-9253, -11019, -9243, -11157, -9238, -11300, -9238, -11403, -9242, -11500, -9248, -11623]},   # straight past the McDonald's of 2025
    "w1207210648": {"p": [-7389, -10970, -7477, -10967, -7874, -10966, -7943, -10966, -8020, -11108, -8027, -11176]},   # along the kerb of Curran St to the end
    "w1207210647": {"p": [-8027, -11176, -8077, -11209, -8146, -11370]},
    "w1213690088": {"p": [-7404, -12874, -7324, -12869, -7260, -12864]}, "w1206976615": {"p": [-9242, -12879, -9242, -13200]},
}
DROP_ID = {"w1301615882", "w1301615883", "w1213396464"}     # the walk to the door of the McDonald's that burned in 2024
FROM_ID = {"w1545094352": [-2292, -12806]}      # a way that starts at this point: west of it 14th St has its track inside its kerbs
if DT:     # Andrew Young Blvd's last block to Spring St as the rest of it; State Farm Dr is a marked street
    # International Plaza: grey concrete walks in a grid, red-brown paving along its east and south sides (aerials)
    STREET_ID.update({**{"w" + i: {"s": "concrete"} for i in ("668112842", "668112844", "668112847", "668112848", "668112849", "668112854", "1292706037",
        "1545305917", "1545305919", "1545305921", "1545305923")}, **{"w" + i: {"s": "paving_stones"} for i in ("311534094", "1378133507", "1378133508")}})
    STREET_ID.update({"w1040543348_1": {"_wt": 9.1, "pk": 2}, "w562444411": {"k": "unclassified"}, "w1545451832": {"k": "unclassified"}, "w9258033": {"s": "paving_stones"},
                      "w562648383": {"s": "concrete"}, "w623089490": {"s": "concrete"}})   # (the ramps off Ted Turner Dr's viaduct are concrete as it is)
SPLIT_ID = {234900122: 91.7, 750019484: -60}   # cut in two this far along (negative: from the end); the second piece is id + "b"
# A sidewalk redrawn as the shared path GT built in 2024 from the end of the track past Groseclose and the ISyE Annex to
# Regents Dr (traced from the July 2024 phase plan, about 2 m): its line and width.
PATH_ID = {1387780168: ([(-469.7, -152.7), (-467.5, -130), (-464.5, -110), (-459, -92.6), (-453.5, -72), (-451, -51.5),
                         (-450, -30), (-451.8, -12), (-453.5, 5), (-456.3, 20.3), (-463.4, 31.7)], 4.5)}
BIKE = ("lane", "track")   # painted or kerb-protected bike lanes inside the kerbs (separately mapped ones are their own ways)
TURN = {"left", "right", "slight_left", "slight_right", "sharp_left", "sharp_right", "merge_to_left", "merge_to_right", "reverse"}


def turn_only(v):
    return sum(1 for e in (v or "").split("|") if e and set(e.split(";")) <= TURN)


def turn_code(v):
    """OSM turn:lanes as one code a lane, left to right in the direction of travel: letters l t r (u reverse, m merge),
    '-' unmarked: 'left|none|through;right' -> 'l|-|tr'."""
    return "|".join("".join(sorted({"m" if "merge" in d else "u" if d == "reverse" else "l" if "left" in d else "r" if "right" in d else "t"
                                    for d in e.split(";") if d not in ("", "none")})) or "-" for e in v.split("|"))


def fit_codes(v, n, tw):
    """Turn codes for the n lanes drawn. A block is only as wide as its through lanes, so a list can be longer: a through
    lane goes first, then the two leftmost share a lane. tw: the centre turn lane takes a left-turn code of its own."""
    c = v.split("|")
    if tw and len(c) == n + 1 and c[0] == "l":
        return v
    while len(c) > n:
        i = next((i for i, x in enumerate(c) if x in "-t"), None)
        if i is not None and sum("t" in x or x == "-" for x in c) > 1:
            c.pop(i)
        else:
            c[:2] = ["".join(sorted(set((c[0] + c[1]).replace("-", "t"))))]
    return "|".join(["-"] * (n - len(c)) + c)


assert fit_codes("lt|-|-|rt", 3, 0) == "lt|-|rt" and fit_codes("l|t", 1, 0) == "lt" and fit_codes("l|l|lt", 1, 0) == "lt" and fit_codes("t", 2, 0) == "-|t"


# Every node two or more highway ways share (or one way passes twice) stays a vertex of each of them: ground.js, the
# traffic graph and the stop bars find junctions by their common vertex, which simplify() deleted on straight streets.
node_use = {}
for key, e in ways.items():
    if not isinstance(key, tuple) and "highway" in (e.get("tags") or {}):
        for n in e["nodes"]:
            node_use[n] = node_use.get(n, 0) + 1


def simplify_road(ns):
    """Simplified coordinates of a way's node ids, each piece between shared nodes on its own."""
    ns = [n for n in ns if n in nodes]
    cut = [0] + [i for i in range(1, len(ns) - 1) if node_use.get(ns[i], 0) > 1] + [len(ns) - 1]
    out = [nodes[ns[0]]]
    for a, b in zip(cut, cut[1:]):
        out += list(LineString([nodes[n] for n in ns[a:b + 1]]).simplify(0.3).coords)[1:]
    return out


roads, areas, rails = [], [], []
for key, e in ways.items():
    if isinstance(key, tuple):
        continue
    t = e.get("tags") or {}
    hw = t.get("highway")
    if (t.get("railway") == "rail" or RG == "eastside" and t.get("railway") == "subway" and not t.get("tunnel")) and not hw:    # (MARTA runs in the open there) main lines and sidings: ground.js lays a 6 m ballast bed per track
        c = way_coords(e)
        if len(c) >= 2:
            ls = LineString(c).simplify(0.3)
            rd = {"id": "w%d" % key, "k": "rail", "p": [v for xy in ls.coords for v in (dm(xy[0]), dm(xy[1]))], "w": 60}
            if t.get("bridge") and t["bridge"] != "no":
                rd["br"] = 1
            if t.get("tunnel") and t["tunnel"] != "no":
                rd["tn"] = 1
            if num(t.get("layer")):
                rd["ly"] = int(num(t["layer"])) * (-1 if str(t["layer"]).startswith("-") else 1)
            rails.append(rd)
        continue
    if DT and hw == "construction" and ("footway" in t or t.get("name") in ("Alabama Street Southwest", "Broad Street Southwest")):
        hw = t.get("construction") or "tertiary"     # closed round Five Points while the station is rebuilt, but paved as before
    if not hw or hw in ("proposed", "construction", "elevator", "corridor", "raceway", "abandoned", "razed"):
        continue
    if t.get("indoor") == "yes" or (t.get("level", "0").lstrip("-").replace(".", "").isdigit() and float(t.get("level", "0").split(";")[0]) < 0):
        continue
    c = way_coords(e)
    if len(c) < 2:
        continue
    if ("w", key) in outer_ids and key not in core_ids_w and hw not in ("motorway", "trunk", "primary", "secondary", "tertiary", "motorway_link", "trunk_link", "primary_link"):
        continue
    if t.get("area") == "yes" and hw in ("pedestrian", "footway", "service") and e["nodes"][0] == e["nodes"][-1]:
        p = way_poly(e)
        if p is not None:
            r, holes = encode_poly(p, 0.5)
            if r:
                a = {"id": "w%d" % key, "k": "plaza", "r": r}
                if holes:
                    a["hl"] = holes
                if t.get("name"):
                    a["n"] = t["name"]
                if t.get("surface"):
                    a["tg"] = t["surface"]
                areas.append(a)
        continue
    ls = LineString(simplify_road(e["nodes"][::-1] if t.get("oneway") == "-1" else e["nodes"]))
    rd = {"id": "w%d" % key, "k": hw, "p": [v for xy in ls.coords for v in (dm(xy[0]), dm(xy[1]))]}
    # Width: a measured width, the width tag, lanes x LANE_W (+ painted bike lanes and parallel parking), or the default.
    rd["_wt"] = WIDTH_ID.get(key) or num(t.get("width"))
    if hw == "cycleway" and t.get("foot") == "designated" and campus_union is not None and campus_union.contains(Point(c[len(c) // 2])):
        rd["_wt"] = rd["_wt"] or 4.5     # GT's main walks are mapped as shared foot/bike ways
    if hw in VEHICLE:
        ln, ow = num(t.get("lanes")), t.get("oneway") in ("yes", "-1")
        tf, tb = t.get("turn:lanes:forward") or ow and t.get("turn:lanes") or "", t.get("turn:lanes:backward") or ""
        # lanes the other way: tagged, or what the forward side leaves over
        nf = num(t.get("lanes:forward")) or (tf.count("|") + 1 if tf else 0)
        nb = num(t.get("lanes:backward")) or (tb.count("|") + 1 if tb else 0)
        lb, li = nb or (ln - nf if ln and nf else 0), ln
        if ln and hw not in WIDE:        # lanes counts the turn bay at the end
            tl = sum(turn_only(t.get(k)) for k in ("turn:lanes", "turn:lanes:forward", "turn:lanes:backward"))
            if tl < ln:                  # all turn lanes (a ramp splitting left|right): the whole way is that wide
                li = max(ln - tl, 1 if ow else 2)
                if ls.length > 120:      # a whole block is only as wide as its through lanes
                    ln, lb = li, lb - turn_only(tb)
        rd["_ln"] = int(ln) if ln and ln > 0 else None
        rd["_li"] = int(li) if li and li > 0 else None    # what an untagged neighbour inherits: never the turn bay
        cw = lambda sd: t.get("cycleway:" + sd) or t.get("cycleway:both") or (sd == "right" or not ow) and t.get("cycleway")
        pk = lambda sd: next((t[k] for k in ("parking:" + sd, "parking:both", "parking:lane:" + sd, "parking:lane:both", "parking:lanes:" + sd, "parking:lanes:both") if t.get(k)), "")
        bl = (cw("left") in BIKE) + 2 * (cw("right") in BIKE)
        pp = PARK_ID.get(key, (pk("left") in ("parallel", "yes", "lane")) + 2 * (pk("right") in ("parallel", "yes", "lane")))
        if hw in WIDE:                   # the Connector and its ramps keep their widths (trench.js carves by them)
            bl = pp = 0
        if bl:
            rd["bl"] = bl
        if pp:
            rd["pk"] = pp
        # ct: bike lane behind a kerb, posts or parking; cb: buffered; cs: sharrows; pd: diagonal parking (bits: 1 left, 2 right)
        for k, l, r in (("ct", cw("left") == "track", cw("right") == "track"), ("cs", cw("left") == "shared_lane", cw("right") == "shared_lane"),
                        ("cb", *("yes" in (t.get("cycleway:%s:buffer" % sd), t.get("cycleway:both:buffer")) for sd in ("left", "right"))),
                        ("pd", pk("left") == "diagonal", pk("right") == "diagonal")):
            if l or r:
                rd[k] = l + 2 * r
        if not any(k.startswith("cycleway") for k in t) and hw in ("primary", "secondary", "tertiary"):
            rd["_cw"] = 1                # bike lanes unknown: continue the neighbours'
        if lb and not ow and (rd["_ln"] or 0) > 1:
            rd["lb"] = int(min(max(lb, 1), rd["_ln"] - 1))
        if tf:
            rd["tl"] = turn_code(tf)     # the OSM tags, so a long block's codes can list more lanes than ln (its turn bay)
        if tb and not ow:
            rd["tb"] = turn_code(tb)
        if t.get("lanes:both_ways") or t.get("turn:lanes:both_ways"):
            rd["tw"] = 1                 # a two-way left-turn lane in the middle
            rd.pop("lb", None)
        elif hw in ("trunk", "primary", "secondary") and not ow and not lb and (rd["_ln"] or 0) % 2 and rd["_ln"] > 1:
            rd["tw"] = 1                 # an arterial tagged with an odd count and no split: Ponce de Leon, 10th St by Piedmont Park
        if "designated" in t.get("bus:lanes", ""):
            rd["bu"] = sum(1 << i for i, v in enumerate(t["bus:lanes"].split("|")) if v == "designated")   # bus-only lanes, bit 0 = leftmost
        if num(t.get("maxspeed")):
            rd["ms"] = int(num(t["maxspeed"]))      # mph
    if t.get("footway") == "crossing":
        cm = t.get("crossing:markings") or ("no" if t.get("crossing") == "unmarked" else None)
        if cm:
            rd["cm"] = cm
        if t.get("crossing") == "traffic_signals" or t.get("crossing:signals") == "yes":
            rd["xs"] = 1
        if t.get("crossing:island") == "yes":
            rd["ci"] = 1
    if DT and t.get("highway") == "construction" and t.get("access") == "no":
        rd["cl"] = 1                     # closed to cars
    for src, dst in (("name", "n"), ("surface", "s"), ("footway", "fw"), ("traffic_calming", "tc")):
        if t.get(src):
            rd[dst] = t[src]
    if t.get("bridge") and t["bridge"] != "no":
        rd["br"] = 1
    if t.get("tunnel") and t["tunnel"] != "no" and key != 662899138:     # (Krog Street in its tunnel: data.js cuts the bed, ground.js puts the lid on)
        rd["tn"] = 1
    if num(t.get("layer")):
        rd["ly"] = int(num(t["layer"])) * (-1 if str(t["layer"]).startswith("-") else 1)
    if num(t.get("lanes")):
        rd["ln"] = int(num(t["lanes"]))
    if t.get("oneway") in ("yes", "-1"):
        rd["ow"] = 1
    if key in PATH_ID:
        line, w = PATH_ID[key]
        assert rd["p"][-2:] == [dm(v) for v in line[0]] or RG == "eastside", key     # it still starts at the crossing
        rd.update(p=[dm(v) for xy in line for v in xy], k="cycleway", s="concrete", _wt=w)
        rd.pop("fw", None)
    pieces = [rd]
    if key in SPLIT_ID:
        d = SPLIT_ID[key] % ls.length
        cs = list(ls.coords)
        i = next(i for i in range(1, len(cs)) if ls.project(Point(cs[i])) >= d - 0.5)
        at = cs[i] if abs(ls.project(Point(cs[i])) - d) < 0.5 else ls.interpolate(d).coords[0]
        a, b = cs[:i] + [at], [at] + [c for c in cs[i:] if c != at]
        flat = lambda c: [v for xy in c for v in (dm(xy[0]), dm(xy[1]))]
        rd["p"] = flat(a)
        pieces.append({**rd, "id": rd["id"] + "b", "p": flat(b)})
    if DT and str(key) in STREETS["ways"]:     # one piece for each surveyed block of the way
        flat, at = (lambda c: [v for xy in c for v in (dm(xy[0]), dm(xy[1]))]), lambda n: (dm(nodes[n][0]), dm(nodes[n][1]))
        ps, cuts = list(zip(rd["p"][::2], rd["p"][1::2])), []
        for a, b, f in STREETS["ways"][str(key)]:
            i = cuts[-1][1] if cuts else 0
            if at(a) in ps[i:] and at(b) in ps[i + 1:]:
                i = ps.index(at(a), i)
                cuts.append((i, ps.index(at(b), i + 1), f))
        runs, i = [], 0
        for a, b, f in cuts:
            runs += ([(i, a, None)] if a > i else []) + [(a, b, f)]
            i = b
        runs += [(i, len(ps) - 1, None)] if i < len(ps) - 1 else []
        joined = []
        for r in runs:          # blocks that look the same stay one road
            q = joined and joined[-1]
            if q and q[2] and r[2] and abs(q[2]["w"] - r[2]["w"]) <= 0.6 and {**q[2], "w": 0} == {**r[2], "w": 0}:
                joined[-1] = (q[0], r[1], q[2])
            else:
                joined.append(r)
        pieces = []
        for n, (a, b, f) in enumerate(joined):
            q = {**rd, "id": rd["id"] + "_" * (n > 0) + (str(n) if n else ""), "p": [v for xy in ps[a:b + 1] for v in xy]}
            if f:
                f, w = dict(f), f["w"]
                q["_wt"], q["_fit"] = w, 1
                q.pop("_cw", None)
                if "s" in f:
                    q["s"] = f["s"]
                if "ln" in f:
                    q["_ln"] = q["_li"] = f.pop("ln")
                    for k in ("pk", "bl", "cy", "lb", "tw"):
                        q[k] = f.get(k, 0)
                        if not q[k]:
                            del q[k]
            if n:
                q.pop("tb", None)
            if n < len(joined) - 1:
                q.pop("tl", None)
            pieces.append(q)
    if RG == "downtown" and (t.get("covered") == "yes" or rd.get("tn") or rd.get("ly", 0) < 0 or key in STREETS["low"]):
        for q in pieces:
            q["lo"] = 1
    for q in pieces:
        for k, v in STREET_ID.get(q["id"], {}).items():
            q[k] = v
            if not v:
                del q[k]
        if q["id"] in FROM_ID:
            q["p"] = q["p"][next(i for i in range(0, len(q["p"]), 2) if q["p"][i:i + 2] == FROM_ID[q["id"]]):]
        if q["id"] not in DROP_ID:
            roads.append(q)

# A way with no lanes tag takes the lane count of a same-named way it continues (the narrowest such neighbour), and one
# with no cycleway tags the bike lanes both its same-named neighbours have, so a street does not jump in width where
# OSM splits it. Then every width is set.
ends = {}
for rd in roads:
    if "_ln" in rd and rd.get("n"):
        for k in ((rd["p"][0], rd["p"][1]), (rd["p"][-2], rd["p"][-1])):
            ends.setdefault(k, []).append(rd)
for _ in range(6):
    got = []
    for rd in roads:
        if "_ln" not in rd or rd["_ln"] or rd["_wt"] or not rd.get("n") or rd["k"] in WIDE:
            continue
        # Across a one-way / two-way change: one half of a split street (another one-way piece of it leaves the same
        # node) carries half the two-way's lanes; a two-way piece has at least 2.
        ow, nb = bool(rd.get("ow")), []
        for k in ((rd["p"][0], rd["p"][1]), (rd["p"][-2], rd["p"][-1])):
            same = [o for o in ends.get(k, []) if o is not rd and o.get("n") == rd["n"]]
            split = ow and any(o.get("ow") for o in same)
            nb += [(o["_li"] + 1) // 2 if split and not o.get("ow") else o["_li"] for o in same if o["_li"]]
        if nb:
            got.append((rd, max(1 if ow else 2, min(nb))))
    for rd, ln in got:
        rd["_ln"] = rd["_li"] = ln
plen = lambda p: sum(math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) for i in range(0, len(p) - 2, 2)) / 10
for _ in range(6):
    got = []
    for rd in (r for r in roads if r.get("_cw") == 1 and r.get("n")):
        nb = [[o for o in ends.get(k, []) if o is not rd and o.get("n") == rd["n"] and o.get("_cw") != 1]
              for k in ((rd["p"][0], rd["p"][1]), (rd["p"][-2], rd["p"][-1]))]
        # known at one end only: no further than 150 m from the tagged piece (one 52 m piece gave Peachtree St 1.5 km)
        d = min((o.get("_cd", 0) for o in nb[0] + nb[1]), default=1e9) + plen(rd["p"])
        if nb[0] and nb[1] or d <= 150:
            bl = 3
            for o in nb[0] + nb[1]:
                bl &= o.get("bl", 0)
            got.append((rd, bl, d))
    for rd, bl, d in got:
        rd["_cw"], rd["_cd"] = 2, d
        if bl and not rd.get("ow"):
            rd["bl"] = bl
for rd in roads:
    ln, wt, hw = rd.pop("_ln", None), rd.pop("_wt"), rd["k"]
    for k in ("_li", "_cw", "_cd"):
        rd.pop(k, None)
    x = BIKE_W * bin(rd.get("bl", 0)).count("1") + PARK_W * bin(rd.get("pk", 0)).count("1") + CY_W[rd.get("cy", 0)]
    if ln:
        rd["ln"] = ln
    w = wt or (ln * (3.3 if hw in WIDE else LANE_W) + 1.0 + x if ln else WIDTH.get(hw, 4.0) + x)
    rd["w"] = dm(w)
# A short piece between two same-named pieces (a turn bay, a parking or bike tag change) keeps their kerb line: the
# narrower neighbour's width. Its lane count stays, so the markings still show the bay. Not the Connector (trench.js).
wends = {}
for rd in roads:
    if rd["k"] in VEHICLE and rd.get("n"):
        for k in ((rd["p"][0], rd["p"][1]), (rd["p"][-2], rd["p"][-1])):
            wends.setdefault(k, []).append(rd)
got = []
for rd in roads:
    if rd.get("_fit") or rd["k"] not in VEHICLE or rd["k"] in ("motorway", "motorway_link") or not rd.get("n") or plen(rd["p"]) > 60:
        continue
    nb = [[o["w"] for o in wends.get(k, []) if o is not rd and o.get("n") == rd["n"] and bool(o.get("ow")) == bool(rd.get("ow"))]
          for k in ((rd["p"][0], rd["p"][1]), (rd["p"][-2], rd["p"][-1]))]
    w = min(nb[0] + nb[1]) if nb[0] and nb[1] else rd["w"]
    x = BIKE_W * bin(rd.get("bl", 0)).count("1") + PARK_W * bin(rd.get("pk", 0)).count("1") + CY_W[rd.get("cy", 0)]
    if w != rd["w"] and 2.6 <= (w / 10 - 1.0 - x) / (rd.get("ln") or 1) <= 5.0:   # its lanes stay 2.6-5 m wide
        got.append((rd, w))
for rd, w in got:
    rd["w"] = w
for rd in roads:
    rd.pop("_fit", None)
for rd in roads:
    n, tw = rd.get("ln", 0), rd.get("tw")
    nb = 0 if rd.get("ow") else (n - 1) // 2 if tw else rd.get("lb") or n // 2
    for k, m in (("tl", (n - 1) // 2 if tw else n - nb), ("tb", nb)):
        if k in rd and m:
            rd[k] = fit_codes(rd[k], m, tw)
pts = {}
for rd in roads:
    if int(rd["id"][1:].split("_")[0].rstrip("b")) not in PATH_ID and rd["id"] not in FROM_ID and "p" not in STREET_ID.get(rd["id"], {}):
        pts.setdefault(rd["id"].split("_")[0].rstrip("b"), set()).update(zip(rd["p"][::2], rd["p"][1::2]))
for key, e in ways.items():
    for n in e["nodes"] if "w%s" % (key,) in pts else ():
        assert node_use[n] < 2 or n not in nodes or (dm(nodes[n][0]), dm(nodes[n][1])) in pts["w%d" % key], "way %s lost shared node %d" % (key, n)
print("roads", len(roads), "kerb-matched", len(got), "rails", len(rails))
roads += rails     # after the street passes above, so no lane or kerb rule ever sees a track

# ------------------------------------------------------------------ areas


def area_kind(t):
    lu, le, na, am, mm = t.get("landuse"), t.get("leisure"), t.get("natural"), t.get("amenity"), t.get("man_made")
    if na == "water" or lu in ("reservoir", "basin") or le == "swimming_pool" or t.get("waterway") == "riverbank":
        return "water"
    if na in ("wood", "scrub") or lu == "forest":
        return "wood"
    if le == "pitch":
        return "pitch"
    if le == "track":
        return "track"
    if le == "stadium":
        return "stadium"
    if le in ("park", "garden", "dog_park", "common") or lu in ("grass", "meadow", "village_green", "recreation_ground", "cemetery", "greenfield", "flowerbed", "plant_nursery") or na in ("grassland", "heath"):
        return "grass"
    if le == "playground":
        return "playground"
    if am in ("parking", "parking_space", "bicycle_parking"):
        return "parking"
    if mm == "bridge":
        return "bridge"
    if t.get("area:highway") or t.get("place") == "square" or am == "fountain":
        return "plaza"
    if na in ("sand", "beach"):
        return "sand"
    if lu in ("construction", "brownfield"):
        return "dirt"
    if am in ("university", "college", "school", "hospital"):
        return "campus"
    if lu in ("residential", "commercial", "retail", "industrial", "railway", "religious", "education", "institutional", "garages"):
        return "lu_" + lu
    if le in ("sports_centre", "fitness_station", "golf_course", "recreation_ground"):
        return "grass" if le == "golf_course" else "sports"
    return None


def add_area(key, t, g):
    k = area_kind(t)
    if not k:
        return
    for i, p in enumerate(polys_of(g)):
        if p.area < 15:
            continue
        cen = p.centroid
        if key in outer_ids and not in_core(cen.x, cen.y) and k not in ("water", "wood", "grass", "stadium", "pitch", "lu_commercial", "lu_retail", "lu_industrial", "lu_railway"):
            continue
        r, holes = encode_poly(p, 1.0, 20.0)
        if not r:
            continue
        a = {"id": "%s%d%s" % (key[0], key[1], "" if i == 0 else "_%d" % i), "k": k, "r": r}
        if holes:
            a["hl"] = holes
        if t.get("name"):
            a["n"] = t["name"]
        tg = t.get("sport") or t.get("surface") or t.get("leisure") or t.get("landuse") or ""
        if tg:
            a["tg"] = tg
        areas.append(a)


for key, e in ways.items():
    if isinstance(key, tuple):
        continue
    t = e.get("tags") or {}
    if "building" in t or "highway" in t and t.get("area") != "yes":
        continue
    if e.get("nodes") and e["nodes"][0] == e["nodes"][-1]:
        add_area(("w", key), t, way_poly(e))
for rid, r in rels.items():
    t = r.get("tags") or {}
    if t.get("type") == "multipolygon" and "building" not in t:
        add_area(("r", rid), t, rel_poly(r))
print("areas", len(areas))

# ------------------------------------------------------------------ trees, props, pois, barriers
trees, pois, barriers, props = [], [], [], []
PROP = {"bench": "bench", "fountain": "fountain", "waste_basket": "bin", "bicycle_parking": "bikes",
        "drinking_water": "water", "street_lamp": "lamp", "traffic_signals": "signal", "post_box": "postbox",
        "vending_machine": "vending", "bicycle_rental": "bikeshare", "flagpole": "flagpole"}
for key, e in ways.items():
    if not isinstance(key, tuple):
        t = e.get("tags") or {}
        if t.get("natural") == "tree_row":
            ls = LineString(way_coords(e)) if len(way_coords(e)) > 1 else None
            if ls is not None:
                n = max(1, int(ls.length // 8))
                for i in range(n + 1):
                    pt = ls.interpolate(i / n, normalized=True)
                    trees += [dm(pt.x), dm(pt.y)]
        if t.get("barrier") in ("wall", "fence", "retaining_wall", "hedge"):
            c = way_coords(e)
            if len(c) > 1:
                ls = LineString(c).simplify(0.3)
                barriers.append({"k": t["barrier"], "p": [v for xy in ls.coords for v in (dm(xy[0]), dm(xy[1]))]})
        nm = t.get("name")
        if nm and "building" not in t and "highway" not in t:
            kk = next((f"{k}:{t[k]}" for k in ("amenity", "shop", "tourism", "historic", "leisure", "man_made", "office") if k in t), None)
            if kk:
                c = way_coords(e)
                if c:
                    x = sum(p[0] for p in c) / len(c)
                    z = sum(p[1] for p in c) / len(c)
                    pois.append({"n": nm, "k": kk, "x": dm(x), "z": dm(z), "src": "w%d" % key})
        continue
    t = e.get("tags") or {}
    nid = key[1]
    if nid not in nodes:
        continue
    x, z = nodes[nid]
    if t.get("natural") == "tree":
        trees += [dm(x), dm(z)]
        continue
    pk = PROP.get(t.get("amenity")) or PROP.get(t.get("highway")) or PROP.get(t.get("man_made"))
    if pk:
        props.append({"k": pk, "x": dm(x), "z": dm(z)})
    nm = t.get("name")
    if nm:
        kk = next((f"{k}:{t[k]}" for k in ("amenity", "shop", "tourism", "historic", "leisure", "man_made", "office", "craft", "place") if k in t), "other")
        pois.append({"n": nm, "k": kk, "x": dm(x), "z": dm(z), "src": "n%d" % nid})
print("trees", len(trees) // 2, "pois", len(pois), "props", len(props), "barriers", len(barriers))

# Stop and yield signs, and bus stops (osm_street.json). d: compass heading of the traffic a sign faces, from its
# direction tag, a one-way street, or else the way to the nearer junction; a: all-way stop. Bus stops: s shelter, b bench.
stops, bus_stops = [], []
on_way = {}
for key, e in ways.items():
    t = e.get("tags") or {}
    if not isinstance(key, tuple) and t.get("highway") in VEHICLE:
        for i, n in enumerate(e["nodes"]):
            on_way.setdefault(n, []).append((e, i, t))
for e in [e for e in load("osm_%s.json" % RG) if e["type"] == "node" and (e.get("tags") or {}).get("highway") in ("stop", "give_way", "bus_stop")] if DT else load("osm_street.json"):
    t, (x, z) = e["tags"], proj(e["lat"], e["lon"])
    if t["highway"] == "bus_stop":
        bus_stops.append({"x": dm(x), "z": dm(z), **({"n": t["name"]} if t.get("name") else {}),
                          **{k: 1 for k, v in (("s", "shelter"), ("b", "bench")) if t.get(v) == "yes"}})
        continue
    if e["id"] not in on_way:
        continue
    w, i, wt = on_way[e["id"]][0]
    ns = w["nodes"]
    c = [proj(e["lat"], e["lon"]) if n == e["id"] else nodes[n] for n in ns]
    def to_junction(step):        # metres along the way to the next node another street shares
        d, j = 0, i
        while 0 <= j + step < len(ns):
            d, j = d + math.dist(c[j], c[j + step]), j + step
            if len(on_way[ns[j]]) > 1:
                return d
        return 1e9
    step = {"forward": 1, "backward": -1}.get(t.get("direction")) or {"yes": 1, "-1": -1}.get(wt.get("oneway")) or (1 if to_junction(1) <= to_junction(-1) else -1)
    a, b = (c[i], c[i + step]) if 0 <= i + step < len(ns) else (c[i - step], c[i])
    stops.append({"x": dm(x), "z": dm(z), "d": round(math.degrees(math.atan2(b[0] - a[0], a[1] - b[1]))) % 360, "w": "w%d" % w["id"],
                  **({"a": 1} if t.get("stop") == "all" else {}), **({"y": 1} if t["highway"] == "give_way" else {})})
print("stop signs", len(stops), "bus stops", len(bus_stops))


def walks_off_road():
    """A sidewalk drawn in the street (OSM's line, or a street measured wider than it was drawn) goes to 1 m behind the kerb, with the
    crossings that start on it: people walk along that line. Not into a house, and not further than 3 m."""
    drive = [(LineString(list(zip(r["p"][::2], r["p"][1::2]))), r) for r in world["roads"] if r["k"] not in ("footway", "path", "steps", "cycleway", "pedestrian", "corridor", "service", "rail") and not r.get("tn")]
    tree, houses = STRtree([g for g, _ in drive]), [Polygon(list(zip(b["r"][::2], b["r"][1::2]))).buffer(8) for b in world["buildings"] if not b.get("mh")]
    htree = STRtree(houses)
    walks = [r for r in world["roads"] if r["k"] == "footway" and r.get("fw") in (None, "sidewalk") and not r.get("tn") and not r.get("br")]
    for r in walks:     # a point every 8 m, so a walk can follow a bend (simplified again afterwards)
        q, o = list(zip(r["p"][::2], r["p"][1::2])), []
        for a, b in zip(q, q[1:]):
            n = max(1, int(math.dist(a, b) // 80))
            o += [a] + [(dm((a[0] + (b[0] - a[0]) * j / n) / 10), dm((a[1] + (b[1] - a[1]) * j / n) / 10)) for j in range(1, n)]
        r["p"] = [v for c in o + q[-1:] for v in c]
    at, moved = {}, {}
    for r in walks:
        q = list(zip(r["p"][::2], r["p"][1::2]))
        for a, b in zip(q, q[1:]):
            if a != b:
                at.setdefault(a, []).append((b[0] - a[0], b[1] - a[1], r.get("ly", 0)))
                at.setdefault(b, []).append((b[0] - a[0], b[1] - a[1], r.get("ly", 0)))
    for c, dirs in at.items():
        x, z = c
        for _ in range(2):
            for i in tree.query(Point(x, z).buffer(160)):
                g, r = drive[i]
                s = g.project(Point(x, z))
                f, h0, h1 = g.interpolate(s), g.interpolate(max(0, s - 10)), g.interpolate(s + 10)
                d, want, L = math.hypot(x - f.x, z - f.y), r["w"] / 2 + 10, math.dist(h0.coords[0], h1.coords[0]) or 1
                if d < want and d > 1 and 0 < s < g.length and any(ly == r.get("ly", 0) and abs((u * (h1.x - h0.x) + v * (h1.y - h0.y)) / math.hypot(u, v) / L) > 0.9 for u, v, ly in dirs):
                    x, z = f.x + (x - f.x) / d * want, f.y + (z - f.y) / d * want
        if (x, z) != c and math.dist((x, z), c) < 30 and not any(houses[i].contains(Point(x, z)) for i in htree.query(Point(x, z))):
            moved[c] = (dm(x / 10), dm(z / 10))
    for r in world["roads"]:
        if r["k"] in ("footway", "path", "steps", "cycleway"):
            r["p"] = [v for c in zip(r["p"][::2], r["p"][1::2]) for v in moved.get(c, c)]
    print("walks moved off the road:", len(moved), "of", len(at), "points")


def mend():
    """What OSM or the lidar has that the built east side cannot use: ways that are gone, bridges without a drop, one lane each way through the
    Krog Street Tunnel (between its columns, as surveyed), walks through houses, "trees" that are a roof's edge, and trunks in the roadway."""
    gone = {"w9236399",     # Freedom Parkway's ramp: no level for it between the trail's cutting and the bridge beside it
            "w431443668", "w431795701",     # Ponce City Market's old footbridges, under its courtyard since 2014
            "w1396654849"}  # stairs inside the building beside them
    world["roads"] = [r for r in world["roads"] if r["id"] not in gone]
    by = {r["id"]: r for r in world["roads"]}
    for i in ("w498700067", "w79374474"):
        by[i].pop("br", 0), by[i].pop("ly", 0)
    u = (42 / math.hypot(42, 116), 116 / math.hypot(42, 116))
    for i, s, ts in (("w44062162", 2.75, (3, 126)), ("w662899138", -2.35, (126, 3))):   # tunnel.js: metres along it from its north mouth, and across
        by[i].update(w=44, ln=1, p=by[i]["p"][:2] + [dm(v) for t in ts for v in (3099 + u[0] * t - u[1] * s, 2344 + u[1] * t + u[0] * s)] + by[i]["p"][-2:])
    houses = [(Polygon(list(zip(b["r"][::2], b["r"][1::2]))).buffer(0), b) for b in world["buildings"] if not b.get("mh") and not b.get("part")]
    tree = STRtree([g for g, _ in houses])
    for i in ("w282324122", "w741059553", "w1388425340", "w1386577688", "w881635243", "w1384816631", "w1384427662", "w824056151", "w218549752_1"):
        r = by[i]
        line = LineString(list(zip(r["p"][::2], r["p"][1::2])))
        cut = line.difference(unary_union([houses[i][0].buffer(8) for i in tree.query(line)]))
        parts = [g for g in getattr(cut, "geoms", [cut]) if g.length > 100]
        world["roads"].remove(r)
        world["roads"] += [{**r, "id": r["id"] + ("_%d" % n if n else ""), "p": [2 * int(round(v / 2)) for c in g.coords for v in c]} for n, g in enumerate(parts)]
    for r in world["roads"]:        # the mapped width runs into the houses: no wider than the gap between them
        if r["k"] == "residential" and not r.get("tn"):
            line = LineString(list(zip(r["p"][::2], r["p"][1::2])))
            d = min([line.distance(houses[i][0]) for i in tree.query(line.buffer(r["w"] / 2))] or [99])
            if 15 < d < r["w"] / 2 - 2:
                r["w"] = max(50, int(2 * d) - 6)
    T, G = STREETS["trees"]
    walks = [LineString(list(zip(r["p"][::2], r["p"][1::2]))) for r in world["roads"] if r["k"] in ("footway", "path", "cycleway") and not r.get("br")]
    paths = STRtree(walks)
    drive = [(LineString(list(zip(r["p"][::2], r["p"][1::2]))), r["w"] / 2) for r in world["roads"] if r["k"] not in ("footway", "path", "steps", "cycleway", "pedestrian", "corridor", "service", "rail") and not r.get("tn")]
    streets, t2, g2, moved = STRtree([g for g, _ in drive]), [], [], 0
    for n in range(0, len(T), 2):
        x, z, h = T[n], T[n + 1], G[n]
        if 30840 < x < 31080 and 22500 < z < 23320:     # the bank on Krog Street: tunnel_town.js has its trees
            continue
        if any(math.dist((x, z), p) < 60 for p in ((30500, 18840), (30370, 1300))):     # (before 124 Krog Street's signs; the trail's bridge over Ponce, measured as a tree)
            continue
        if any(b.get("h", 0) >= 50 and abs(h * 5 - b["h"]) < b["h"] / 4 and g.distance(Point(x, z)) < 15 for g, b in (houses[i] for i in tree.query(Point(x, z).buffer(15)))):
            continue
        for i in streets.query(Point(x, z).buffer(160)):      # out of the lanes to 0.8 m behind the kerb: a crown leans over the street, its trunk does not stand there
            g, hw = drive[i]
            d = g.distance(Point(x, z))
            if 0.1 < d < hw + 6:
                f = g.interpolate(g.project(Point(x, z)))
                x, z, moved = f.x + (x - f.x) / d * (hw + 8), f.y + (z - f.y) / d * (hw + 8), moved + 1
        for i in paths.query(Point(x, z).buffer(17)):        # and beside the walks, 1.7 m from their middle
            d = walks[i].distance(Point(x, z))
            if d < 17:
                f = walks[i].interpolate(walks[i].project(Point(x, z)))
                a = walks[i].interpolate(max(0, walks[i].project(f) - 10))
                ux, uz = ((x - f.x) / d, (z - f.y) / d) if d > 1 else (-(f.y - a.y) / max(1, math.dist((f.x, f.y), (a.x, a.y))), (f.x - a.x) / max(1, math.dist((f.x, f.y), (a.x, a.y))))
                x, z, moved = f.x + ux * 19, f.y + uz * 19, moved + 1
        if any(walks[i].distance(Point(x, z)) < 12 for i in paths.query(Point(x, z).buffer(12))):
            continue
        if math.dist((x, z), (T[n], T[n + 1])) < 45 and all(drive[i][0].distance(Point(x, z)) > drive[i][1] + 5 for i in streets.query(Point(x, z).buffer(160))):
            t2 += [round(x / 10) * 10, round(z / 10) * 10]
            g2 += G[n:n + 2]
    print("trees:", (len(T) - len(t2)) // 2, "left out,", moved, "moved")
    STREETS["trees"] = [t2, g2]


def strip():
    """The ground of the east side beyond GRID's east edge (dm), and the heights along the new edge every 20 m. It runs into the plain slope
    the game starts with (data.js) over the last 60 m at the region's north and south edges."""
    g, nx = STRIP, STRIP["nx"]
    at = lambda i, j: round(10 * (elev(LAT0 - (g["z0"] + j * 5) / KZ, LON0 + (g["x0"] + i * 5) / KX, "dem3dep_east") - H0))
    e = [at(nx - 1, j) for j in range(0, g["nz"], 4)]
    j0, j1 = int((DT[1] - g["z0"]) / 5), int((DT[3] - g["z0"]) / 5)
    h = []
    for j in range(j0, j1 + 1):
        a, q = at(0, j), j // 4
        b = e[q] + (e[min(q + 1, len(e) - 1)] - e[q]) * (j % 4) / 4
        k = min(1, (j - j0) / 12, (j1 - j) / 12)
        for i in range(1, nx - 1):
            s = a + (b - a) * i / (nx - 1)
            h.append(round(s + (at(i, j) - s) * k))
    m = nx - 2              # every second row and column; data.js lays the ones between them half way
    return {"x": g["x0"] + 5, "z": DT[1], "nx": (m + 1) // 2, "h": [h[j * m + i] for j in range(0, len(h) // m, 2) for i in range(0, m, 2)]}, e


# ------------------------------------------------------------------ write
world = {
    "v": 1, "origin": [LAT0, LON0], "terrain": GRID, "h0": H0,
    "core": [round(cx0, 1), round(cz0, 1), round(cx1, 1), round(cz1, 1)],
    "outer": [round(v, 1) for v in (proj(OUTER[0], OUTER[1])[0], proj(OUTER[2], OUTER[3])[1], proj(OUTER[2], OUTER[3])[0], proj(OUTER[0], OUTER[1])[1])],
    "buildings": buildings, "roads": roads, "areas": areas, "trees": trees, "pois": pois, "props": props,
    "barriers": barriers, "stops": stops, "busstops": bus_stops, "campus": campus_rings,
}
if DT:
    import hashlib
    # Streets and areas whole wherever they touch the region + DT_M, so both sides of the seam lay a street from the same
    # line. Buildings with their middle inside it (+ 40 m for context; src/regions/downtown.js draws the ones inside).
    # Trees, props, signs and places south of the core's data only: world.json has the ones north of that line.
    def box(v):
        return min(v[::2]) / 10, min(v[1::2]) / 10, max(v[::2]) / 10, max(v[1::2]) / 10

    def near(v, m):
        a, b, c, d = box(v)
        return a < cx1 + m and c > cx0 - m and b < cz1 + m and d > cz0 - m

    def mid(v, m):
        g = Polygon(list(zip(v[::2], v[1::2]))).centroid
        return cx0 - m <= g.x / 10 <= cx1 + m and cz0 - m <= g.y / 10 <= cz1 + m

    def inside(x, z):
        return cx0 <= x / 10 <= cx1 and core_z1 < z / 10 <= cz1
    for k, f in (("roads", "p"), ("areas", "r"), ("barriers", "p")):
        world[k] = [o for o in world[k] if near(o[f], DT_M if k != "barriers" else 0)]
    world["barriers"] = [o for o in world["barriers"] if inside(o["p"][0], o["p"][1])]
    world["buildings"] = [b for b in world["buildings"] if mid(b["r"], 40)]
    # Ordinary buildings as measured: roof heights, the higher roofs as parts of their own, facade types and colours.
    M = json.load(open(os.path.join(ROOT, "data", "%s_buildings.json" % RG)))
    world["buildings"] = [b for b in world["buildings"] if b["id"] not in M["drop"]]
    for b in list(world["buildings"]):
        e = dict(M["b"].get(b["id"], {}))
        mh = e.get("h")
        for n, (h, rings, *x) in enumerate(e.pop("st", [])):     # x: the part's own ft, bc, bg
            world["buildings"] += [{"id": "%ss%d%s" % (b["id"], n, i or ""), "r": r, "h": h, "mh": mh, "t": b["t"], "part": 1, "of": b["id"], **({"rc": e["rc"]} if "rc" in e else {}), **(x[0] if x else {})} for i, r in enumerate(rings)]
            mh = h
        b.update(e)
    for k in ("pois", "props", "stops", "busstops"):
        world[k] = [o for o in world[k] if inside(o["x"], o["z"])]
    if RG == "eastside":
        walks_off_road()
        mend()
        # lines nobody can tell from finer ones
        for o, f, t in [(o, "p", 5) for o in world["roads"] if o["k"] in ("footway", "path", "service")] + [(o, "r", 50) for o in world["areas"] if o["k"].startswith("lu_")]:
            c = list(zip(o[f][::2], o[f][1::2]))
            o[f] = [int(v) for p in (LineString(c).simplify(t).coords if f == "p" else Polygon(c).simplify(t).exterior.coords[:-1]) for v in p]
        for o in world["pois"]:
            o.pop("src", None)
    # Trees as the lidar saw them; a mapped one counts where no measured tree stands within 5 m (planted since).
    T = list(zip(STREETS["trees"][0][::2], STREETS["trees"][0][1::2]))
    if RG == "eastside":    # on the metre
        trees = [round(v, -1) for v in trees]
    new = [p for p in zip(trees[::2], trees[1::2]) if inside(*p) and not any(abs(p[0] - x) < 50 and abs(p[1] - z) < 50 for x, z in T)]
    world["trees"], world["grown"] = [v for p in T + new for v in p], STREETS["trees"][1]
    # Painted arrows, turned the way the lane under them runs.
    P = []
    for x, z, k in STREETS["marks"]:
        best = (1e9,)
        for r in world["roads"]:
            if r["k"] in ("footway", "path", "steps", "cycleway", "pedestrian", "corridor", "service") or r.get("tn"):
                continue
            p, hw = r["p"], r["w"] / 2
            for i in range(0, len(p) - 2, 2):
                dx, dz = p[i + 2] - p[i], p[i + 3] - p[i + 1]
                L = math.hypot(dx, dz)
                if not L or not -20 < ((x - p[i]) * dx + (z - p[i + 1]) * dz) / L < L + 20:
                    continue
                o = ((z - p[i + 1]) * dx - (x - p[i]) * dz) / L     # to the right of the way
                if abs(o) < hw + 10 and abs(o) < best[0]:
                    n, b = r.get("ln", 2), 0 if r.get("ow") else r.get("lb") or r.get("ln", 2) // 2
                    back = not r.get("ow") and o < -hw + 2 * hw * b / n - (5 if r.get("tw") else 0)
                    best = (abs(o), round(math.degrees(math.atan2(dx, -dz))) % 360 + (180 if back else 0))
        if len(best) > 1:
            P.append((x, z, best[1] % 360 // 2, k))
    world["marks"] = {"p": [v for q in P for v in q[:2]], "a": [q[2] for q in P], "k": "".join(q[3] for q in P)}
    world["bars"] = STREETS["bars"]
    print("marks", len(P), "of", len(STREETS["marks"]))
    world["props"] += [{"k": "kiosk", "x": dm(x), "z": dm(z)} for x, z in STREETS["kiosks"]]
    for a in world["areas"]:    # OSM still has these as building sites: the plazas of Centennial Yards (open since June 2026) and of Grady's Correll Pavilion
        if a["id"] in ("w1458176290", "w270880931"):
            a["k"] = "plaza"
        if a["id"] in ("w265352601", "w800872817", "w800872821", "w800872831"):     # Peachtree Fountains Plaza is a park in OSM; it is paved in brick
            a.update(k="plaza", tg="paving_stones")
        if a["id"] in ("w800872818", "w800872819", "w800872820"):     # its basins and the court's are built (fountains() in src/landmarks/marta.js)
            a.update(k="plaza", tg="paving_stones")
    # Not in OSM, outlines after the aerial: the plazas round Five Points station and the brick of Upper Alabama Street.
    for n, (t, r) in enumerate([
            ("", [5507, 22405, 5560, 22335, 5690, 22185, 5808, 22082, 6093, 21843, 6170, 21900, 6210, 21990, 5990, 22225, 5755, 22557, 5590, 22815, 5390, 22680, 5440, 22540]),
            ("", [4876, 22372, 5358, 22690, 5590, 22815, 5890, 23210, 5653, 23546, 5490, 23465, 4920, 23110, 4780, 22970, 4870, 22460]),
            ("paving_stones", [5990, 23890, 6660, 24340, 6580, 24460, 5900, 24020])] if RG == "downtown" else []):
        world["areas"].append({"id": "dt_plaza%d" % n, "k": "plaza", "r": r, **({"tg": t} if t else {})})
    world.update(region=RG, core=list(DT), outer=None, terrain=None, campus=[], **({"decks": STREETS["decks"]} if STREETS.get("decks") else {}))
    extra = ""
    if RG == "eastside":
        world["strip"], edge = strip()
        extra = ("// The game's terrain ends at x 3680. It starts with 600 m more of it, a plain slope up to these heights (dm) at the new\n"
                 "// edge, one every 20 m: the region brings the real ground (data.js).\nexport const EDGE = %s;\n" % json.dumps(edge, separators=(",", ":")))
    put("%s.json" % RG, json.dumps(world, separators=(",", ":"), ensure_ascii=False).encode())    # to read and to test; not downloaded
    print(RG, {k: len(v) for k, v in world.items() if isinstance(v, list)})
    b = pack_columns(world) if RG == "eastside" else pack_world(world)
    name = "%s.%s.bin.gz" % (RG, hashlib.sha256(b).hexdigest()[:8])
    for f in os.listdir(OUT):
        if re.match(RG + r"\.[0-9a-f]{8}\.bin\.gz$", f) and f != name and time.time() - os.path.getmtime(os.path.join(OUT, f)) > 3600:    # a page open now may still want the last one
            os.remove(os.path.join(OUT, f))
    put(name, b)
    if "BAKE_OUT" not in os.environ:
        with open(os.path.join(ROOT, "src", "regions", RG + ".data.js"), "w") as f:
            f.write("// Written by tools/bake.py %s. The name changes with the content, so a page never meets another bake's file.\n"
                    "export const FILE = 'data/%s', BYTES = %d;\n"
                    "export const RECT = [%d, %d, %d, %d];   // x0, z0, x1, z1 (metres)\n%s" % (RG, name, len(b), *DT, extra))
    print("packed", name, len(b))
    sys.exit()
if sys.argv[1:] == ["world"]:
    # The kept terrain.bin.gz goes with the grid it was baked on, not fetch.GRID (which may have moved since).
    old = json.load(open(os.path.join(OUT, "world.json")))
    world["terrain"], world["h0"] = old["terrain"], old["h0"]
    if old["terrain"] != GRID:
        print("kept terrain grid", old["terrain"], "- fetch.GRID is", GRID, "- run python3 tools/bake.py to rebake it")
else:
    bake_terrain()
level(world)
outer_streets(world)
write(world)
