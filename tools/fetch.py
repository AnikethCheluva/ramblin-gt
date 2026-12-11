"""Bake-time fetch: OpenStreetMap (Overpass) and the USGS 3DEP elevation raster. Cached in data/raw/; the game never
calls these.

python3 tools/fetch.py [osm] [terrain] [downtown] [eastside]
"""
import json, math, os, sys, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "raw")
UA = {"User-Agent": "ramblin-bake/0.1 (campus model bake script)"}

LAT0, LON0 = 33.77466, -84.39733
# N 33.7965 (z -2415): the detailed core reaches over Atlantic Station (the District, Atlantic Commons, the 17th St
# bridge) so its street grid, footways and low buildings bake like campus does. W -84.4200 (x -2100): West Midtown
# (Howell Mill, Marietta St, Huff Rd, King Plow) has its side streets, warehouses, trees and 5 m terrain too.
CORE = (33.7660, -84.4200, 33.7965, -84.3830)          # S, W, N, E
_KX = 111320 * math.cos(math.radians(LAT0))
# Downtown, the second detailed region (data/downtown.<hash>.bin.gz, loaded while you play; src/regions/downtown.js): metres
# [x0, z0, x1, z1] on the 20 m outer grid. Its north edge is the seam with the core, 57 m inside it so both sides know
# every street at the seam; the query box reaches DT_M further out for the same reason.
DOWNTOWN = (-1000.0, 900.0, 1400.0, 2640.0)
DT_M = 80.0
# The east side, the second region (src/regions/eastside.js): the Eastside Trail from 10th Street to the south edge, Ponce de Leon Avenue
# to the Plaza Theatre, Krog Street and Cabbagetown. It reaches 600 m past GRID; its ground there is a raster of its own.
EASTSIDE = (2400.0, -900.0, 4280.0, 2640.0)
# Outer OSM bbox = the terrain grid below (x -2400..3680, z -2720..2640), so the east and north have streets too.
OUTER = (LAT0 - 2640 / 110574, LON0 - 2400 / _KX, LAT0 + 2720 / 110574, LON0 + 3680 / _KX)
# Terrain grid (metres, +x east, +z south), same extent as OUTER: wider than ±2.4 km to the east and north so Piedmont Park, the BeltLine
# Eastside Trail, Ponce City Market and the Krog Street tunnel stand on real ground (research/beltline.md, +150 m), and
# north to z -2720 so the Northeast Trail reaches its first trail bridge (lat 33.7983, research/beltline_route.json 137-140).
# nx - 1 and nz - 1 stay multiples of 4 (ground.js draws the outer mesh at a 4-vertex stride).
GRID = dict(x0=-2400.0, z0=-2720.0, dx=5.0, nx=1217, nz=1073)

# What the east side has of it beyond GRID, its first and last column included: the region's pack carries these heights.
STRIP = dict(x0=3680.0, z0=GRID["z0"], dx=5.0, nx=121, nz=GRID["nz"])

ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
]



def ll(r, m=DT_M):
    return (LAT0 - (r[3] + m) / 110574, LON0 + (r[0] - m) / _KX, LAT0 - (r[1] - m) / 110574, LON0 + (r[2] + m) / _KX)


def bb(b):
    return "%.6f,%.6f,%.6f,%.6f" % b


Q_CORE = """[out:json][timeout:300][maxsize:1073741824];
(
  way["building"]({b}); relation["building"]({b});
  way["building:part"]({b}); relation["building:part"]({b});
  way["highway"]({b}); way["area:highway"]({b});
  way["landuse"]({b}); relation["landuse"]({b});
  way["leisure"]({b}); relation["leisure"]({b}); node["leisure"]({b});
  way["natural"]({b}); relation["natural"]({b}); node["natural"="tree"]({b});
  way["waterway"]({b}); way["railway"]({b});
  way["amenity"]({b}); relation["amenity"]({b}); node["amenity"]({b});
  way["tourism"]({b}); node["tourism"]({b});
  way["historic"]({b}); node["historic"]({b});
  way["man_made"]({b}); node["man_made"]({b});
  way["barrier"~"wall|fence|retaining_wall|hedge"]({b});
  node["highway"~"street_lamp|traffic_signals"]({b});
  node["shop"]({b}); node["office"]({b});
  way["place"]({b}); node["place"]({b});
);
out body;
>;
out skel qt;"""

Q_OUTER = """[out:json][timeout:300][maxsize:1073741824];
(
  way["building"]["height"]({b}); way["building"]["building:levels"]({b});
  relation["building"]["height"]({b}); relation["building"]["building:levels"]({b});
  way["building"~"^(commercial|office|industrial|warehouse|retail|hospital|hotel|apartments|stadium|church|university|school|civic|government|train_station|parking)$"]({b});
  way["highway"~"^(motorway|trunk|primary|secondary|motorway_link|trunk_link|primary_link)$"]({b});
  way["landuse"~"forest|grass|recreation_ground|cemetery|meadow"]({b});
  way["leisure"~"park|golf_course|pitch|stadium"]({b}); relation["leisure"~"park|stadium"]({b});
  way["natural"~"wood|water|scrub"]({b}); relation["natural"~"wood|water"]({b});
  way["landuse"~"^(commercial|retail|industrial|railway|construction)$"]({b});
  way["building"]["name"]({b});
  way["railway"="rail"]({b});
);
out body;
>;
out skel qt;"""

# Street furniture the core query leaves out: stop and give-way signs, bus stops (shelter, bench tags) over the core.
Q_STREET = """[out:json][timeout:120];
node["highway"~"^(stop|give_way|bus_stop)$"]({b});
out body;"""

# Building parts over the outer box, with the outlines they stand in: without them a tower whose height sits on its
# parts (Georgia Power, the Omni, the Starling) fell back to a default box outside the core.
Q_PARTS = """[out:json][timeout:300][maxsize:1073741824];
(way["building:part"]({b}); relation["building:part"]({b});)->.p;
node(w.p)->.n;
(.p; way["building"](bn.n); relation["building"](bw););
out body;
>;
out skel qt;"""


def overpass(query, out):
    """Cached in `out`, with the query text beside it in `out`.q: a changed query (a bigger CORE or OUTER box) refetches.
    If that refetch fails, an older file is kept with a warning so an offline bake still runs."""
    qp = out + ".q"
    have = os.path.exists(out) and os.path.getsize(out) > 1000
    if have and os.path.exists(qp) and open(qp).read() == query:
        print("cached", out)
        return
    if have:
        print("query changed since", out, "was fetched, refetching", flush=True)
    data = urllib.parse.urlencode({"data": query}).encode()
    wait = 10
    for attempt in range(12):
        url = ENDPOINTS[attempt % len(ENDPOINTS)]
        try:
            print("try", url, flush=True)
            req = urllib.request.Request(url, data=data, headers=UA)
            with urllib.request.urlopen(req, timeout=330) as r:
                body = r.read()
            if body[:1] != b"{":
                raise RuntimeError(body[:120].decode("utf8", "replace"))
            j = json.loads(body)
            if j.get("remark"):
                print("remark:", j["remark"][:200])
            with open(out, "wb") as f:
                f.write(body)
            with open(qp, "w") as f:
                f.write(query)
            print("ok", out, len(body) // 1024, "KB", len(j["elements"]), "elements", flush=True)
            return
        except Exception as e:  # network, 429, 504, bad body
            print("fail", url, str(e)[:160], flush=True)
            ra = getattr(e, "headers", None) and e.headers.get("Retry-After")    # a 429 says how long to wait
            time.sleep(max(wait, int(ra)) if ra and ra.isdigit() else wait)
            wait = min(wait * 2, 120)
    if have:
        print("WARNING overpass failed, keeping the old", out, "(fetched with a different query)", flush=True)
        return
    sys.exit("overpass failed: " + out)


def osm_map(box, out, nx=4, nz=4):
    """Everything OSM has in `box`, from the main API in nx x nz calls (at most 50,000 nodes each), with the missing
    members of the building and area relations. Same shape as an Overpass answer, stop signs and bus stops included."""
    key = "osm_map %s" % bb(box)
    if os.path.exists(out) and os.path.exists(out + ".q") and open(out + ".q").read() == key:
        print("cached", out)
        return
    els = {}

    def get(path):
        for wait in (5, 20, 60, 0):
            try:
                with urllib.request.urlopen(urllib.request.Request("https://api.openstreetmap.org/api/0.6/" + path, headers={**UA, "Accept": "application/json"}), timeout=180) as r:
                    for e in json.loads(r.read())["elements"]:
                        els[e["type"], e["id"]] = {k: e[k] for k in ("type", "id", "lat", "lon", "nodes", "members", "tags") if k in e}
                return
            except Exception as e:
                print("fail", path, str(e)[:120], flush=True)
                if not wait:
                    sys.exit("osm_map failed: " + path)
                time.sleep(wait)
    S, W, N, E = box
    for j in range(nz):
        for i in range(nx):
            get("map.json?bbox=%.6f,%.6f,%.6f,%.6f" % (W + (E - W) * i / nx, S + (N - S) * j / nz, W + (E - W) * (i + 1) / nx, S + (N - S) * (j + 1) / nz))
            print("ok", j, i, len(els), flush=True)
    for (t, i), e in list(els.items()):
        if t == "relation" and (e.get("tags") or {}).get("type") == "multipolygon" and any(m["type"] == "way" and ("way", m["ref"]) not in els for m in e["members"]):
            get("relation/%d/full.json" % i)
    with open(out, "w") as f:
        json.dump({"elements": list(els.values())}, f, separators=(",", ":"), ensure_ascii=False)
    with open(out + ".q", "w") as f:
        f.write(key)
    print("ok", out, os.path.getsize(out) // 1024, "KB", len(els), "elements", flush=True)


def dem_bbox(m=20.0, g=GRID):
    """GRID + m metres as (W, S, E, N) degrees: the DEM the bake needs (its 5 m tent filter reaches 2.5 m past GRID)."""
    KZ = 110574.0
    return (LON0 + (g["x0"] - m) / _KX, LAT0 - (g["z0"] + (g["nz"] - 1) * g["dx"] + m) / KZ,
            LON0 + (g["x0"] + (g["nx"] - 1) * g["dx"] + m) / _KX, LAT0 - (g["z0"] - m) / KZ)


def dem_covers(m=20.0, g=GRID, name="dem3dep"):
    """True when data/raw/dem3dep.tif covers GRID + m. bake.py's elev() clamps and extrapolates past the raster edge
    without error, so check this before baking terrain on a GRID that may have moved since the last fetch."""
    p = os.path.join(RAW, name + ".json")
    if not (os.path.exists(p) and os.path.exists(os.path.join(RAW, name + ".tif"))):
        return False
    (W, S, E, N), e, tol = dem_bbox(m, g), json.load(open(p)), 1e-5
    return e["xmin"] <= W + tol and e["xmax"] >= E - tol and e["ymin"] <= S + tol and e["ymax"] >= N - tol


def terrain(g=GRID, name="dem3dep"):
    """USGS 3DEP bare-earth DEM (1 m lidar over Atlanta, flown 2019-03-03) over GRID + 20 m, about 2.5 m pixels,
    from the 3DEPElevation ImageServer (research/elevation_audit.md). The server keeps pixels square in degrees and
    widens the bbox to fit, so the extent it really used is saved beside the TIFF and the bake reads that."""
    out, ext_p = os.path.join(RAW, name + ".tif"), os.path.join(RAW, name + ".json")
    KZ = 110574.0
    W, S, E, N = dem_bbox(g=g)
    if dem_covers(g=g, name=name):
        print("cached", out)
        return
    if os.path.exists(out):
        print("cached DEM does not cover GRID, refetching", flush=True)
    d = 2.5 / KZ                                              # degrees per pixel (2.5 m N-S, 2.09 m E-W)
    q = dict(bbox="%.9f,%.9f,%.9f,%.9f" % (W, S, E, N), bboxSR=4326, imageSR=4326,
             size="%d,%d" % (math.ceil((E - W) / d), math.ceil((N - S) / d)), format="tiff", pixelType="F32",
             noData=-9999, interpolation="RSP_BilinearInterpolation", compression="None", f="json")
    url = "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?"
    with urllib.request.urlopen(urllib.request.Request(url + urllib.parse.urlencode(q), headers=UA), timeout=300) as r:
        j = json.loads(r.read())
    with urllib.request.urlopen(urllib.request.Request(j["href"], headers=UA), timeout=300) as r:
        body = r.read()
    if body[:4] != b"II*\x00":
        sys.exit("3dep: not a tiff")
    with open(out, "wb") as f:
        f.write(body)
    with open(ext_p, "w") as f:
        json.dump(j["extent"], f)
    print("3dep dem", len(body) // 1024, "KB", j["width"], "x", j["height"], flush=True)


if __name__ == "__main__":
    os.makedirs(RAW, exist_ok=True)
    what = sys.argv[1:] or ["terrain", "osm"]
    if "terrain" in what:
        terrain()
    if "osm" in what:
        overpass(Q_CORE.format(b=bb(CORE)), os.path.join(RAW, "osm_core.json"))
        overpass(Q_OUTER.format(b=bb(OUTER)), os.path.join(RAW, "osm_outer.json"))
        overpass(Q_STREET.format(b=bb(CORE)), os.path.join(RAW, "osm_street.json"))
        overpass(Q_PARTS.format(b=bb(OUTER)), os.path.join(RAW, "osm_parts.json"))
    if "osm" in what or "downtown" in what:
        osm_map(ll(DOWNTOWN), os.path.join(RAW, "osm_downtown.json"))
    if "eastside" in what:
        osm_map(ll(EASTSIDE), os.path.join(RAW, "osm_eastside.json"), 5, 8)
        terrain(STRIP, "dem3dep_east")
