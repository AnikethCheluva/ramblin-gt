"""Bake data/raw (Overpass JSON + the 3DEP elevation raster) into the game's data pack:
  data/world.json      vectors in local decimetres (see AGENTS.md "World data")
  data/terrain.bin.gz  Int16 decimetres, rows along +z, each row delta-coded along +x, gzip
  data/manifest.json   file names and sizes (the loading bar's denominator)

python3 tools/bake.py            everything
python3 tools/bake.py terrain    terrain only: rewrites terrain.bin.gz and world.json's "terrain"/"h0", keeps the rest
python3 tools/bake.py world      world.json only: keeps terrain.bin.gz as it is
"""
import gzip, json, math, os, re, sys
from array import array

from PIL import Image
from shapely.geometry import LineString, Point, Polygon, MultiPolygon
from shapely.geometry.polygon import orient
from shapely.ops import polygonize, unary_union

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fetch import CORE, GRID, LAT0, LON0, OUTER, bb, dem_covers, overpass  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "raw")
OUT = os.environ.get("BAKE_OUT") or os.path.join(ROOT, "data")
KX = 111320 * math.cos(math.radians(LAT0))
KZ = 110574.0
CAMPUS_REL = 3341535
# Fixed datum: game y = NAVD88 - H0 (Tech Green). The trench PROFILE and every research note use it.
H0 = 284.1


def proj(lat, lon):
    return ((lon - LON0) * KX, -(lat - LAT0) * KZ)


# ------------------------------------------------------------------ terrain
dem3 = None


def elev(lat, lon):
    """3DEP ground (m, NAVD88) at lat/lon: bilinear, tent-averaged over a 5 m footprint (the grid spacing)."""
    global dem3
    if dem3 is None:
        im = Image.open(os.path.join(RAW, "dem3dep.tif"))
        dem3 = (im.load(), im.size, json.load(open(os.path.join(RAW, "dem3dep.json"))))
    px, (w, h), e = dem3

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


def bake_terrain():
    g = GRID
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
            v = int(round(v * 10))
            H.append(v - prev)
            prev = v
    if sys.byteorder != "little":
        H.byteswap()
    with gzip.open(os.path.join(OUT, "terrain.bin.gz.tmp"), "wb", compresslevel=9) as f:
        f.write(H.tobytes())
    print("terrain %d x %d, origin ground %+.2f m above the H0 datum" % (g["nx"], g["nz"], elev(LAT0, LON0) - H0))


def write(world):
    with open(os.path.join(OUT, "world.json.tmp"), "w") as f:
        json.dump(world, f, separators=(",", ":"), ensure_ascii=False)
    # Swap in atomically so a page loading mid-bake never sees half a file.
    for n in ("world.json", "terrain.bin.gz"):
        os.replace(os.path.join(OUT, n + ".tmp"), os.path.join(OUT, n))
    files = [{"name": n, "bytes": os.path.getsize(os.path.join(OUT, n))} for n in ("world.json", "terrain.bin.gz")]
    with open(os.path.join(OUT, "manifest.json.tmp"), "w") as f:
        json.dump({"files": files}, f)
    os.replace(os.path.join(OUT, "manifest.json.tmp"), os.path.join(OUT, "manifest.json"))
    print("wrote", files)


if sys.argv[1:] == ["terrain"]:
    bake_terrain()
    w = json.load(open(os.path.join(OUT, "world.json")))
    w["terrain"], w["h0"] = GRID, H0
    write(w)
    sys.exit()


def dm(v):
    return int(round(v * 10))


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

core_ids_w = {e["id"] for e in els if e["type"] == "way"}
core_ids_r = {e["id"] for e in els if e["type"] == "relation"}
cS, cW, cN, cE = CORE
cx0, cz1 = proj(cS, cW)
cx1, cz0 = proj(cN, cE)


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
        if outer and not (h >= 12 or p.area >= 2000):
            continue
        r, holes = encode_poly(p, 0.4)
        if not r:
            continue
        bid = "%s%d%s" % (key[0], key[1], "" if k == 0 else "_%d" % k)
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
        if campus_union is not None and campus_union.contains(cen):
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
            233974187: 6, 233974191: 6, 233974193: 6, 233974195: 6, 43674693: 6}
VEHICLE = {"motorway", "trunk", "primary", "secondary", "tertiary", "residential", "unclassified", "service", "living_street",
           "motorway_link", "trunk_link", "primary_link", "secondary_link", "tertiary_link", "busway", "road"}
WIDE = {"motorway", "motorway_link", "trunk", "trunk_link"}
LANE_W = 3.1     # urban travel lane (10-11 ft)
BIKE_W, PARK_W = 1.5, 2.2   # added per side: bike lane (its line sits this far in from the kerb), parallel parking lane
BIKE = ("lane", "track")   # painted or kerb-protected bike lanes inside the kerbs (separately mapped ones are their own ways)
TURN = {"left", "right", "slight_left", "slight_right", "sharp_left", "sharp_right", "merge_to_left", "merge_to_right", "reverse"}


def turn_only(v):
    return sum(1 for e in (v or "").split("|") if e and set(e.split(";")) <= TURN)


roads, areas, rails = [], [], []
for key, e in ways.items():
    if isinstance(key, tuple):
        continue
    t = e.get("tags") or {}
    hw = t.get("highway")
    if t.get("railway") == "rail" and not hw:    # main lines and sidings: ground.js lays a 6 m ballast bed per track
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
    if t.get("oneway") == "-1":
        c = c[::-1]
    ls = LineString(c).simplify(0.3)
    rd = {"id": "w%d" % key, "k": hw, "p": [v for xy in ls.coords for v in (dm(xy[0]), dm(xy[1]))]}
    # Width: a measured width, the width tag, lanes x LANE_W (+ painted bike lanes and parallel parking), or the default.
    rd["_wt"] = WIDTH_ID.get(key) or num(t.get("width"))
    if hw == "cycleway" and t.get("foot") == "designated" and campus_union is not None and campus_union.contains(Point(c[len(c) // 2])):
        rd["_wt"] = rd["_wt"] or 4.5     # GT's main walks are mapped as shared foot/bike ways
    if hw in VEHICLE:
        ln, ow = num(t.get("lanes")), t.get("oneway") in ("yes", "-1")
        if ln and ls.length > 120 and hw not in WIDE:       # lanes counts the turn bay at the end; the block is only as wide as its through lanes
            tl = sum(turn_only(t.get(k)) for k in ("turn:lanes", "turn:lanes:forward", "turn:lanes:backward"))
            if tl < ln:                  # all turn lanes (a ramp splitting left|right): the whole way is that wide
                ln = max(ln - tl, 1 if ow else 2)
        rd["_ln"] = int(ln) if ln and ln > 0 else None
        cw = lambda sd: t.get("cycleway:" + sd) or t.get("cycleway:both") or (t.get("cycleway") == "lane" and (sd == "right" or not ow) and "lane")
        pk = lambda sd: next((t[k] for k in ("parking:" + sd, "parking:both", "parking:lane:" + sd, "parking:lane:both") if t.get(k)), "")
        bl = (cw("left") in BIKE) + 2 * (cw("right") in BIKE)
        pp = (pk("left") in ("parallel", "yes", "lane")) + 2 * (pk("right") in ("parallel", "yes", "lane"))
        if hw in WIDE:                   # the Connector and its ramps keep their widths (trench.js carves by them)
            bl = pp = 0
        if bl:
            rd["bl"] = bl
        if pp:
            rd["pk"] = pp
        if not any(k.startswith("cycleway") for k in t) and hw in ("primary", "secondary", "tertiary"):
            rd["_cw"] = 1                # bike lanes unknown: continue the neighbours'
        if num(t.get("lanes:backward")) and not ow and rd["_ln"]:
            rd["lb"] = min(int(num(t["lanes:backward"])), rd["_ln"] - 1)
    if t.get("footway") == "crossing":
        cm = t.get("crossing:markings") or ("no" if t.get("crossing") == "unmarked" else None)
        if cm:
            rd["cm"] = cm
    for src, dst in (("name", "n"), ("surface", "s"), ("footway", "fw")):
        if t.get(src):
            rd[dst] = t[src]
    if t.get("bridge") and t["bridge"] != "no":
        rd["br"] = 1
    if t.get("tunnel") and t["tunnel"] != "no":
        rd["tn"] = 1
    if num(t.get("layer")):
        rd["ly"] = int(num(t["layer"])) * (-1 if str(t["layer"]).startswith("-") else 1)
    if num(t.get("lanes")):
        rd["ln"] = int(num(t["lanes"]))
    if t.get("oneway") in ("yes", "-1"):
        rd["ow"] = 1
    roads.append(rd)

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
            nb += [(o["_ln"] + 1) // 2 if split and not o.get("ow") else o["_ln"] for o in same if o["_ln"]]
        if nb:
            got.append((rd, max(1 if ow else 2, min(nb))))
    for rd, ln in got:
        rd["_ln"] = ln
for _ in range(6):
    got = []
    for rd in (r for r in roads if r.get("_cw") == 1 and r.get("n")):
        nb = [o for k in ((rd["p"][0], rd["p"][1]), (rd["p"][-2], rd["p"][-1])) for o in ends.get(k, [])
              if o is not rd and o.get("n") == rd["n"] and o.get("_cw") != 1]
        if nb:
            bl = 3
            for o in nb:
                bl &= o.get("bl", 0)
            got.append((rd, bl))
    for rd, bl in got:
        rd["_cw"] = 2
        if bl and not rd.get("ow"):
            rd["bl"] = bl
for rd in roads:
    ln, wt, hw = rd.pop("_ln", None), rd.pop("_wt"), rd["k"]
    rd.pop("_cw", None)
    x = BIKE_W * bin(rd.get("bl", 0)).count("1") + PARK_W * bin(rd.get("pk", 0)).count("1")
    if ln:
        rd["ln"] = ln
    w = wt or (ln * (3.3 if hw in WIDE else LANE_W) + 1.0 + x if ln else WIDTH.get(hw, 4.0) + x)
    rd["w"] = dm(w)
# A short piece between two same-named pieces (a turn bay, a parking or bike tag change) keeps their kerb line: the
# narrower neighbour's width. Its lane count stays, so the markings still show the bay. Not the Connector (trench.js).
plen = lambda p: sum(math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]) for i in range(0, len(p) - 2, 2)) / 10
wends = {}
for rd in roads:
    if rd["k"] in VEHICLE and rd.get("n"):
        for k in ((rd["p"][0], rd["p"][1]), (rd["p"][-2], rd["p"][-1])):
            wends.setdefault(k, []).append(rd)
got = []
for rd in roads:
    if rd["k"] not in VEHICLE or rd["k"] in ("motorway", "motorway_link") or not rd.get("n") or plen(rd["p"]) > 60:
        continue
    nb = [[o["w"] for o in wends.get(k, []) if o is not rd and o.get("n") == rd["n"] and bool(o.get("ow")) == bool(rd.get("ow"))]
          for k in ((rd["p"][0], rd["p"][1]), (rd["p"][-2], rd["p"][-1]))]
    w = min(nb[0] + nb[1]) if nb[0] and nb[1] else rd["w"]
    x = BIKE_W * bin(rd.get("bl", 0)).count("1") + PARK_W * bin(rd.get("pk", 0)).count("1")
    if w != rd["w"] and 2.6 <= (w / 10 - 1.0 - x) / (rd.get("ln") or 1) <= 5.0:   # its lanes stay 2.6-5 m wide
        got.append((rd, w))
for rd, w in got:
    rd["w"] = w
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

# ------------------------------------------------------------------ write
world = {
    "v": 1, "origin": [LAT0, LON0], "terrain": GRID, "h0": H0,
    "core": [round(cx0, 1), round(cz0, 1), round(cx1, 1), round(cz1, 1)],
    "outer": [round(v, 1) for v in (proj(OUTER[0], OUTER[1])[0], proj(OUTER[2], OUTER[3])[1], proj(OUTER[2], OUTER[3])[0], proj(OUTER[0], OUTER[1])[1])],
    "buildings": buildings, "roads": roads, "areas": areas, "trees": trees, "pois": pois, "props": props,
    "barriers": barriers, "campus": campus_rings,
}
if sys.argv[1:] == ["world"]:
    import shutil
    shutil.copyfile(os.path.join(OUT, "terrain.bin.gz"), os.path.join(OUT, "terrain.bin.gz.tmp"))
    # The kept terrain.bin.gz goes with the grid it was baked on, not fetch.GRID (which may have moved since).
    old = json.load(open(os.path.join(OUT, "world.json")))
    world["terrain"], world["h0"] = old["terrain"], old["h0"]
    if old["terrain"] != GRID:
        print("kept terrain grid", old["terrain"], "- fetch.GRID is", GRID, "- run python3 tools/bake.py to rebake it")
else:
    bake_terrain()
write(world)
