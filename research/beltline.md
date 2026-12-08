# Atlanta BeltLine near Georgia Tech (Eastside Trail, Ponce City Market, Krog St, Piedmont Park)

Research date: 2026-12-02. OSM data from Overpass (base 2026-12-02 21:15Z), (c) OpenStreetMap contributors, ODbL.
Projection: the same as tools/bake.py. x = (lon + 84.39733) * 111320 * cos(33.77466 deg), z = -(lat - 33.77466) * 110574.
Units are metres, with +x east and +z south.
Elevations are relative to Tech Green (h0 = 284.1 m). They were sampled from the same Terrarium z15 DEM the bake uses, including tile column 8705, which the bake has not fetched yet.

The route data is in `research/beltline_route.json`. It is an array of `{name, kind, pts:[x,z,...], ...}` entries:
- `kind: 'trail'`: merged centre lines. Each also has:
  - `spans` = `[['bridge'|'tunnel', i0, i1], ...]` (point indices);
  - `osm` (the way ids used);
  - `y` (DEM ground per point, relative to h0; this is bare-earth smoothing, so read it as a guide on bridges and embankments);
  - `len` in metres.
- `kind: 'building' | 'park' | 'water' | 'pitch'`: outer rings, CCW-positive like world.json and not closed. Some carry OSM `tags`.
- `kind: 'line'`: reference polylines (bridges over or under the trail, the railway over the Krog tunnel, and 10th St).

## The segments

| Segment | OSM | Length | Ends (x, z) | Inside current grid | Nearest point to Tech Green |
|---|---|---|---|---|---|
| **Eastside Trail** | 13 ways, from w741964053 to w722838795 | 3762 m | 10th St / Monroe Dr (2666, -813) to the south portal of the Krog trail underpass (3130, 2411) | **0 m** (all x > 2400) | 2.79 km |
| Northeast Trail (east edge of Piedmont Park, then north) | w182302109 ... w930399576 | 3389 m | (2654, -832) to (1862, -3861) | 54 m | 2.72 km |
| Southeast Trail (Inman Park to Reynoldstown) | 10 ways from w601780166 | 1326 m | (3130, 2411) to (3634, 3097) | 0 m | 3.95 km |
| Westside BeltLine Connector | 29 ways (the game data already has w903227271 ... w1392719555) | 2577 m | Northside Dr side (-588, 1253) to the Westside Trail (-2419, 31) | 2553 m | 1.09 km |
| Westside Trail | 14 ways from w9267440 | 5222 m | north (-2841, -1282) to south (-3095, 3100) | 381 m | 2.41 km |

Out of range (more than 3.5 km away): the Northside Trail (z -3600 to -4260, about 4 km), the Southside and Southwest Trails, and the proposed Northeast Segment 3.

## Eastside Trail, north to south (points along the line, y relative to Tech Green)

| Chainage | (x, z) | y | What |
|---|---|---|---|
| 0 m | (2666, -813) | -14.0 | North end at **10th St and Monroe Dr**. Piedmont Park is across Monroe to the west, Park Tavern is at the corner, and the Northeast Trail goes on north along the park's east edge. 10th St NE is the line `10th Street NE` in the JSON (z = -787). |
| ~90 m | (2730, -716) | | **Virginia Ave NE bridge** over the trail (w173336559, about 15 m long). |
| ~420 m | (2780, -600) | | The Midtown Promenade steps and ramp join from the west (w1186242886). |
| 665 m | (2959, -224) | -6.0 | Old rail cut through Virginia-Highland/Old Fourth Ward. Trees on both sides. |
| 1100 m | (3025, 128)-(3032, 159) | -3.2 | **Trail bridge over Ponce de Leon Ave** (w83291379, layer 2, old rail bridge). Ponce runs east-west just north of PCM, at z of about 130. |
| 1110-1330 m | (3032, 159)-(3087, 376) | -8 | Runs along the **east face of Ponce City Market**: the "Beltline Shed" (w223977988), the PCM back terrace and ramps up to its 2nd-floor level, and 725 Ponce (12-storey office) on the other side. |
| 1330 m | (3085, 376)-(3095, 404) | -6.0 | **Trail bridge over North Ave** (w83294497). This is the famous skyline-view spot looking at Midtown. |
| 1400-1800 m | (3095, 404)-(3369, 783) | -2 to 5 | Beside **Historic Fourth Ward Park** (west side, x 2909-3109, z 401-1057). Its pond (a stormwater lake, x 2963-3034, z 600-740) and the amphitheatre are just west of the trail. |
| 1855 m | (3369, 783)-(3389, 806) | 5.5 | **Trail bridge over Ralph McGill Blvd** (w83291376, layer 2). |
| 1950-2010 m | about (3420, 1100) | 9 | Historic Fourth Ward **Skatepark** (x 3374-3462, z 1072-1127). |
| 2100-2200 m | (3492, 1071)-(3464, 1256) | 10-12 | Passes **under the Freedom Parkway** bridges (w29094065 and others) and the **Stone Mountain Trail** bridge (w44851092), at x 3450-3570, z 1000-1170. This is the eastmost point of the route (x 3492). |
| 2466 m | (3374, 1407) | 13.7 | Passes under the **Highland Ave bridge** (w44062174, z 1471). Then it curves south-west through Inman Park / Old Fourth Ward. |
| 3099 m | (3001, 1895) | 19.9 | The lit section starts (lit=yes). |
| 3450 m | (2946, 2242) | 23.5 | Passes the **Edgewood Ave bridge** (w44062172/82, z about 2250). Krog Street Market is to the west. |
| 3560-3689 m | (2985, 2343)-(3104, 2343) | 24.5 | Runs east along the north side of the rail embankment to Krog St. |
| 3689-3762 m | (3104, 2343)-(3130, 2411) | 24.5 | The **trail's own underpass** below the railway (w722838795, layer -1), right beside the **Krog Street Tunnel** (Krog St SE road tunnel, w44062162 / w662899138, x 3098-3142, z 2344-2460, about 115 m long). The railway above is the Atlanta Terminal Subdivision (CSX double track, w144595771 / w539939093). It goes on as the Southeast Trail toward Reynoldstown. |

Gradient: the trail climbs about 39 m in 3.7 km, from -14 at 10th St to +25 at Krog. It is gentle, under 2% (old rail grade). The low point is around PCM (about -8; the DEM there is smoothed).

## Places

### Ponce City Market (OSM w184803195; relation r4740971 for the building)
- **Location:** footprint about x 2826-3009, z 160-337, area about 17,600 m2. It is in the JSON as `Ponce City Market` (kind building). OSM gives height 50 and 10 levels.
- **History:** built 1926 as the Sears, Roebuck & Co. catalogue warehouse and store (architects Nimmons, Carr & Wright, Chicago). It was later City Hall East, and reopened in 2014 as Ponce City Market. 2.1 million sq ft, one of the largest buildings by volume in the Southeast.
- **Look (photos P1, P3, P4, P8):**
  - A huge **red-brown brick** mass, about 9 storeys, with a regular grid of large steel factory windows (white/grey frames).
  - Brick piers between the bays, and a slightly lighter brick parapet band.
  - The plan is several connected wings with light-court notches.
- **Tower:** a **central clock/water tower** with a **pale verdigris (copper-green) hipped roof** and an arched-window lantern rises about 3-4 storeys above the main roof. It sits on the north-west (Ponce) side, with a flagpole.
- **Sign:** a big rooftop sign reading **PONCE CITY MARKET** in red block capitals, on a steel lattice frame, lit red/orange at night (P3, P4). It faces north/west toward Ponce and Midtown. Plain block letters are fine; do not copy the script logo.
- **Roof:** the rooftop amusement area "Skyline Park" (mini-golf, a small striped carousel/tent pavilion and a helter-skelter-style tower). In P1 it shows as a green-and-white striped pavilion beside the sign.
- **Base:** a 2-storey brick base along Ponce with a painted red ribbon-banner "MARKET" sign (P4).
- **Trail side:** on the BeltLine (east) side there is a concrete terrace and ramps at trail level, with planters and dark steel railings (P2).
- **Colours:**
  - brick `#8E4A35`, darker piers `#7A3E2C`;
  - window frames `#C9C6BC`, glass `#3E4F5C`;
  - tower roof `#8FB5A6`;
  - sign letters `#D8452B` (day) / emissive orange-red at night.
- **Shell:** the bulk reads at 1-3 km. Model the stepped massing plus the tower, sign and window grid in the shader. Hand-model about 3 setbacks; the OSM outline is a single ring with no parts.
- **Main roof height:** take the main roof as about 41 m (9 storeys at about 4.5 m, warehouse floors), with the tower top at about 60 m. *Inferred* from the photos: the tower lantern is about 1.4x the wing height in P8. OSM gives 50 m as a single value.

### Krog Street Tunnel
- **Structure:** a short, low concrete road underpass (Krog St SE, 2 lanes plus sidewalks) under the CSX rail embankment, about 115 m long counting both approach ways.
- **Inside (P5):** squat concrete piers in a row separate the sidewalk from the road. Openings are about 3.6 m clear (posted 12'2"). There is a flat concrete deck above.
- **Graffiti:** every surface is covered in dense, multicolour graffiti.
- **Outside (P6):** the portals have graffiti-covered parapets and concrete wing walls sloping up the embankment. Double-stack container trains run on top.
- **Colours:**
  - concrete `#9A968C`;
  - graffiti as a procedural noise of saturated patches: `#E23B2E`, `#F2C230`, `#2F8FD8`, `#3DBB5A`, `#E05AB8` and black tags.
  - Use `fbm3`/`hash2` blotches. No real tags or words copied.
- **Trail underpass:** the trail's own underpass (w722838795) is a separate concrete box just east of it. Its walls are also painted and it is lit.

### Historic Fourth Ward Park (w182470312)
- About 5.9 ha between the trail and Boulevard/Glen Iris (x 2909-3109, z 401-1057).
- **Pond:** a stormwater **pond** (w182470309, about 4,400 m2, x 2963-3034, z 600-740) with stone/concrete terraces, a cascade and a water feature on the north end.
- **Other features:** an amphitheatre lawn, a playground, a splash pad, and the separate skatepark across the trail (w182470291).
- **Background:** a stepped stone edge, lawns, young trees, and the Old Fourth Ward apartment blocks behind (P3 shows the park in the foreground with PCM and Midtown behind).

### Piedmont Park (w208357832; already in world.json as area `w208357832`, kind grass)
- **Footprint:** x 1706-2736, z -2385..-797, about 67 ha in the OSM ring.
- **Inside the grid:** the west two-thirds, including Lake Clara Meer (r2474664, already in world.json), The Meadow (w182531841) and Oak Hill.
- **Outside the grid:** the east strip (x 2400-2736) along Monroe Dr, where the Northeast Trail runs, is outside.
- **Look:** big lawns, the lake with the 12th St dock and pavilion, and a Midtown skyline backdrop to the west. The Park Drive pedestrian bridge (w61490793, x 2393-2477, z -1290) crosses toward the Botanical Garden side.
- **Elevation:** the lake and meadow are about -13 to -14 relative to Tech Green, the 10th St trailhead about -14.

### The trail itself (Eastside character)
- **Surface:** a **concrete multi-use path about 4.3 m wide** (14 ft; OSM width is unset). It is light grey `#C8C2B4` with saw-cut joints every about 4 m, and swept dark joints.
- **Edges:**
  - soft shoulders of red mulch `#9A5A35` and planted native grass/sedge strips (P2);
  - lawn in places, low post-and-cable or black steel picket fencing near PCM;
  - granite curb pieces at the park sections.
- **Lighting:** **pedestrian pole lights** on the lit sections (Old Fourth Ward to Krog, and the newer stretch north of PCM).
  - Slim dark-grey poles about 5 m tall with a small cut-off head, about every 30 m along one side.
  - Warm-white at night.
- **The old rail corridor:**
  - The trail follows the former Southern Railway / Atlanta Belt Line right of way, mostly in a shallow cut or on a low embankment. It is lined with tall pines and hardwoods, and kudzu-free mown verges.
  - The north section from 10th St to Ponce is in a cut with trees on both banks.
  - From PCM south it is on the embankment, with skyline views west to Midtown and Downtown.
- **Murals:** large painted walls along the corridor (Art on the BeltLine). The best places for them:
  - the backs of the warehouses between Ponce and North Ave;
  - the retaining walls by Freedom Pkwy;
  - the Edgewood/Krog stretch;
  - the Krog tunnel.

  Do them as procedural colour panels on concrete walls, not copies of real murals.
- **Bridges:**
  - The rail-era bridges (Ponce, North Ave, Ralph McGill) are steel or concrete decks with **black steel railings** and concrete parapet ends.
  - The North Ave bridge is the classic skyline photo spot.
- **Crowds:** the Eastside Trail is the busiest part of the network. People walking, running and on scooters and bikes make good NPC fodder.
- **The "10th St bridge":** there is **no BeltLine bridge at 10th St**. The trail meets 10th St / Monroe Dr at grade (a signalled crossing to Piedmont Park). The nearest bridge is the Virginia Ave road bridge over the trail about 100 m south.

## Terrain grid: what lies outside, and the extent needed
- The current grid (bake.py GRID / fetch.py OUTER) is x, z in [-2400, 2400].
- **Outside the grid:**
  - the whole Eastside Trail (x 2666-3492, z -813..2411);
  - Ponce City Market (x 2747-3061 for its landuse);
  - Historic Fourth Ward Park and the Krog Street tunnel (x 3098-3142, z 2338-2460);
  - the east strip of Piedmont Park (x 2400-2736);
  - most of the Westside Trail (x < -2400).
- **Needed extent** for the Eastside Trail from Piedmont Park to Krog St, plus PCM, Historic Fourth Ward Park and Freedom Pkwy, with a 100 m margin:
  - **x in [-2400, 3600]**;
  - **z in [-2400, 2600]**. The north is fine, since Piedmont Park's north tip is at z -2385.
  - GRID = dict(x0=-2400, z0=-2400, dx=5, nx=1201, nz=1001): +30% terrain samples, about 670 KB terrain.bin.gz.
  - Including the Westside Trail as well would need x0 = -3100: nx = 1341.
- **Terrain tiles:** the bake's cached tiles are x 8699-8704, y 13112-13116 at z15. The Eastside needs **column 8705** (y 13112-13116). Fetching it is automatic if OUTER grows.
- **OSM data:** OSM outer buildings and roads beyond x 2400 (PCM, 725 Ponce, the Old Fourth Ward blocks) are not in world.json either. That needs the OUTER bbox in fetch.py enlarged and `osm_outer.json` refetched.
- **Client code with a hard-coded ±2400:**
  - `src/modules/ui.js` lines 958 and 981 (map pan clamp);
  - `src/modules/trees.js:173` (grass grid X0/Z0 = -2400, N = 1920 at 2.5 m);
  - `src/ui/places.js:23` (MIDTOWN box).
- Everything in src/core reads `world.terrain` (x0, z0, nx, nz) and the ground module reads `T.*`, so they follow the new grid.

## Photos viewed (Wikimedia Commons, 800 px; in the refs scratch dir, not in the project)
- P1 `Ponce_City_Market_2015.jpg`: aerial rendering of PCM showing the sign, Skyline Park pavilion, roof gardens, wings, and the BeltLine running track on the right.
- P2 `PonceCityMarketBeltLine.jpg`: the trail beside PCM's east terrace, with the concrete path, mulch-and-grass strip and steel railings. The PCM tower is behind.
- P3 `Ponce_City_Market_from_Historic_Fourth_Ward_Park.jpg`: drone view looking north-west over the H4W park edge to PCM, the lit sign, the tower, and the Midtown skyline.
- P4 `Ponce_City_Market_large_neon_sign_Midtown,_Atlanta,_GA.jpg`: the rooftop block-letter sign, window grid, and the brick base with the "MARKET" ribbon sign.
- P5 `Krog_Street_Tunnel_2025-05-23.jpg`: inside the tunnel, with graffiti-covered concrete piers and a flat deck.
- P6 `Krog_Street_Tunnel,_Atlanta.jpg`: the portal, with graffiti parapet and wing walls, and a container train on top.
- P8 `Ponce_city_market_from_afar.jpg`: PCM massing from a distance, showing the tower with its green roof and the stepped brick wings.

## Sources
- OpenStreetMap via the Overpass API (ways and relations listed above).
- https://en.wikipedia.org/wiki/Ponce_City_Market
- https://en.wikipedia.org/wiki/Eastside_Trail
- https://beltline.org/parks-trails/eastside-trail/
- https://beltline.org/press-release/atlanta-beltline-inc-and-community-leaders-celebrate-opening-of-northeast-trail-segment-1/
- https://beltline.org/blog/10-must-visit-photo-spots-on-the-beltline/
- Wikimedia Commons categories: Ponce City Market, and Krog Street Tunnel.

## Build-stage additions (2026-12-02): Piedmont Park and Krog Street Market

OSM via Overpass (base 2026-12-02 22:10Z), same projection. Photos are in the refs scratch dir; P10-P14 were viewed.

### Krog Street Market (r5413435, 99 Krog St NE)
- Footprint x 3057-3112, z 1900-2022, on the east side of Krog St NE, about 400 m north of the Krog tunnel. Stove Works (w211061297, 112 Krog St) is across the street.
- Look (P10 `Krog Street Market.jpg`): a 1920s warehouse with a red-brick base about 5 m tall; white corrugated-metal upper walls and gables; a black steel canopy over the entrance; the name in plain black block capitals "KROG STREET" on a frame above the canopy, with "MARKET" in white on the canopy fascia.

### Piedmont Park
- **Paths:** 206 OSM footway, path, pedestrian, cycleway and steps ways inside the park ring (w208357832), outside the Botanical Garden (w28909768). Total 15.6 km; simplified to 0.7 m (1127 points).
  - Surfaces: concrete 4.5 km, pedestrian asphalt promenades 3.8 km, asphalt 2.5 km, compacted or gravel or dirt 1.7 km, and wood boardwalks 0.26 km.
- **Lake Clara Meer:** r2474664, already in world.json. Its lidar water surface is about -13.3 relative to Tech Green.
- **Dockside at Piedmont Park:** w182302101, x 1829-1843, z -1052..-1030. This is the 12th Street pavilion on the west tip of the lake: a low pavilion with a grey hipped roof and lawn terraces down to the water (P11, the Midtown skyline over the lake).
- **Clara Meer Gazebo:** w269747513, centre about (2191, -1150). It has white Corinthian columns, a stone base and a dark shingled roof (P12).
- **Greystone:** w182313892, x 2122-2155, z -1268..-1185, beside the Aquatic Center pool (w182313887). This is the park's granite bathhouse; a 1911 wooden bathhouse was replaced in stone in 1926 (one source says 1927). It is now an event hall.
  - Sources: https://theatlanta100.com/?p=25983 and https://piedmontpark.org/?p=35
- **Active Oval:** not named in OSM. It is the hull of the two softball pitches (w182313883, w182313884) and the two soccer pitches (w182313890, w182313891), x 1891-2071, z -1395..-1149.
  - Look (P13): natural grass, orange clay softball infields, sand volleyball, and a pale concrete loop path.
- **Lawns and grounds:** The Meadow w182531841 (x 2289-2537, z -1141..-818) and Oak Hill w182531842 are both in world.json.
- **Gates:**
  - The 12th Street entrance on Piedmont Ave, gate node 316638596 at about (1722, -1062).
  - The 10th Street / Charles Allen Dr entrance, gate node 1595736690 at (2271, -800).
- **Park edge context:** Park Tavern (w181972288) is at 10th and Monroe, at the BeltLine trailhead.
- **Photos:**
  - P11 `Piedmont Park's Lake Clara Meer with Midtown Atlanta skyline (2024)`
  - P12 `Morning view from the Lake Clara Meer Bridge and Piedmont Park Gazebo`
  - P13 `Piedmont Park's Active Oval under a threatening summer sky`
  - P14 `View of Lake Clara Meer from bridge`

## Round 2 integration notes (2026-12-07)
- Clearance under the road bridges: ground.js decks run level from rim to rim and the 5 m DEM fills the cut under them,
  so data.js fixTerrain grades the cut floor under Piedmont Ave (straight line, plus 0.35 m), Edgewood Ave (1.6 m),
  Freedom Pkwy (0.75 m) and Virginia Ave (1.5 m). Measured trail-to-soffit minimum after: Piedmont 4.67, Highland 5.07,
  Edgewood 4.70, Freedom 4.72 / 4.75, Virginia 4.77 m (after the rebake on the z -2720 grid).
- The terrain grid now reaches z -2720, so the Northeast Trail runs on to (2256, -2679) past Ansley Mall, with the
  route's bridge span 138-139 (probably over Clear Creek, not in world.json) as a trail deck.
