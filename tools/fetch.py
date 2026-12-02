"""Bake-time fetch: OpenStreetMap (Overpass) and terrain tiles. Cached in data/raw/; the game never calls these.

python3 tools/fetch.py [osm] [terrain]
"""
import json, math, os, sys, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "data", "raw")
UA = {"User-Agent": "ramblin-bake/0.1 (campus model bake script)"}

LAT0, LON0 = 33.77466, -84.39733
CORE = (33.7660, -84.4100, 33.7860, -84.3830)          # S, W, N, E
_KX = 111320 * math.cos(math.radians(LAT0))
_D = 2400.0
OUTER = (LAT0 - _D / 110574, LON0 - _D / _KX, LAT0 + _D / 110574, LON0 + _D / _KX)

ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
]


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
);
out body;
>;
out skel qt;"""


def overpass(query, out):
    if os.path.exists(out) and os.path.getsize(out) > 1000:
        print("cached", out)
        return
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
            print("ok", out, len(body) // 1024, "KB", len(j["elements"]), "elements", flush=True)
            return
        except Exception as e:  # network, 429, 504, bad body
            print("fail", url, str(e)[:160], flush=True)
            time.sleep(wait)
            wait = min(wait * 2, 120)
    sys.exit("overpass failed: " + out)


def tile_xy(lat, lon, z):
    n = 2 ** z
    x = (lon + 180) / 360 * n
    y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    return x, y


def terrain(z=15):
    d = os.path.join(RAW, "tiles")
    os.makedirs(d, exist_ok=True)
    S, W, N, E = OUTER
    x0, y0 = tile_xy(N, W, z)
    x1, y1 = tile_xy(S, E, z)
    n = 0
    for x in range(int(x0), int(x1) + 1):
        for y in range(int(y0), int(y1) + 1):
            p = os.path.join(d, "%d_%d_%d.png" % (z, x, y))
            if os.path.exists(p):
                continue
            url = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png" % (z, x, y)
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=60) as r:
                body = r.read()
            if body[:8] != b"\x89PNG\r\n\x1a\n":
                sys.exit("not a png: " + url)
            with open(p, "wb") as f:
                f.write(body)
            n += 1
    print("terrain tiles fetched", n, "x", int(x0), int(x1), "y", int(y0), int(y1), flush=True)


if __name__ == "__main__":
    os.makedirs(RAW, exist_ok=True)
    what = sys.argv[1:] or ["terrain", "osm"]
    if "terrain" in what:
        terrain()
    if "osm" in what:
        overpass(Q_CORE.format(b=bb(CORE)), os.path.join(RAW, "osm_core.json"))
        overpass(Q_OUTER.format(b=bb(OUTER)), os.path.join(RAW, "osm_outer.json"))
