# Skyline: famous Atlanta buildings seen from campus

Research date 2026-12-02. The builder's brief for a skyline landmark: the Midtown and Downtown icons people recognise.
They are seen from campus at 1.0 to 2.2 km. Facts and measurements only, no code.

Conventions:
- Local metres follow DESIGN.md: `x = (lon + 84.39733) * 92530.6` (+x east), `z = -(lat - 33.77466) * 110574` (+z
  south). world.json rings are in decimetres; every number below is in metres.
- "Ground" is the game terrain under the building centre, relative to Tech Green (`h0` = 284.1 m ASL). It was computed
  from `data/terrain.bin.gz` exactly as `src/core/data.js` decodes it, before the trench carve, which does not touch
  these sites.
- Heights are above the main street entrance. CTBUH and Wikipedia measure from there.
- Resolution: at 960 px and 60 deg FOV one pixel spans about 1.1 m per km. At 1.5-2 km, anything under about 4 m is
  noise. Model setbacks, crowns, spires, colour blocks and night lights. Paint window grids in the shader.
- Photos are not in the project. They are in
  `REFS = /private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/skyline/`:
  `img/` holds Wikimedia Commons thumbnails, all viewed. `osm/` holds Overpass extracts from 2026-12-02 (base
  2026-07-28): `parts.txt`, `geom.txt`.
- Hex colours were picked by eye from the photos, as sunlit albedo.
- Trademark rule: no logos, no script wordmarks and no Coca-Cola contour-bottle shape. Plain block-letter names
  only where the real building shows one, and each case below says whether that applies.

---

## 1. What the game gets wrong today (root causes)

1. **Outer-area `building:part`s are never fetched.** `tools/fetch.py` `Q_OUTER` has no
   `way["building:part"]` line. Core parts are fetched only inside the core bbox. Outlines tagged `hp` skip drawing
   themselves and rely on their parts (`buildings.js:417`), so several icons come out as their podium only, or not at
   all:
   | Building | Real top | In game now | Why |
   |---|---|---|---|
   | **Westin Peachtree Plaza** | 220.4 m | **nothing** | Outline w42904130 is `building=yes` with no height, so Q_OUTER skips it. The tower is part w192939493 (220.37 m), which was not fetched. |
   | **Atlanta Marriott Marquis** | 168.9 m | 12.8 m podium (w39448231) | Tower part w536787107 was not fetched. |
   | **Hyatt Regency + Polaris** | ~104 m | 8 m podium (w40808010) | Parts w39448958 (100 m slab) and w536754033 (104 m dome) were not fetched. |
   | **Georgia-Pacific Tower** | 212.5 m | 50 m (w479134200, OSM outline `height=50`) | The four stepped parts w479134201-204 (100/150/200/212 m) were not fetched. The brief's "height looks wrong" is this. |
   | **Four Seasons / GLG Grand** | 185.6 m | 16.8 m podium | Outline w269843469 is `hp` with one 16.8 m part. The tower parts w1451185775/776/777 and w1453256511 (173-186 m) lie just outside the core bbox. |
   | Hotel Indigo, Circa 730, Midtown Center, 715 Peachtree, Marriott Suites Midtown, Lilli Midtown, 10 10th | 39-92 m | 5-54 m | Same cause. These are not icons. |

   The generic fix belongs to the lead (tools/* is not mine). In `tools/fetch.py` `Q_OUTER`, add
   `way["building:part"]["height"]({b}); relation["building:part"]["height"]({b});` and include unheighted outlines
   that contain such parts, then re-bake. The skyline landmark below builds every icon itself either way, so it does
   not depend on the re-bake.
2. **Icons are flat prisms.** One Atlantic, Truist, 191 Peachtree, Promenade II and 1180 Peachtree have the right
   heights in world.json, but no crown. Their crowns are what make them recognisable.
3. **SkyView Atlanta** (w1292668916) is a 4-node ring, 50.3 x 2.3 m, `h 61, mh 5, roof round`. It renders as a
   56 m-tall wall. Suppress it and build a wheel.
4. Downtown sits on the Peachtree ridge, 23-41 m above Tech Green (table in section 4). Seat each icon on its own
   ground (`ctx.terrain.ringStats(ring).median`, or the entrance street for sloped sites). Never use a shared y.

## 2. Claims check

I read every `src/landmarks/*.js` meta (52 ids claimed). **None of the ids below is claimed.** BoA Plaza
(w39449840), CODA and SQ5 stay with their landmarks. new_towers claims nothing (`osmIds: []`) and builds Juniper,
Reserve, Stella, Signia and Cosm from bboxes; none of those overlaps the buildings here. Mercedes-Benz Stadium
(w536744534, 93 m, x -323 z 2128) is unclaimed, but the user asked for it separately and the lead assigns it.
It is not in this list.

## 3. Ranking (fame, then visibility from campus)

| # | Building | Why people know it | Distance / bearing from Tech Green |
|---|---|---|---|
| 1 | Westin Peachtree Plaza | The glass cylinder, the defining Downtown shape. Missing in game. | 1.87 km / 154 deg |
| 2 | One Atlantic Center | Copper pyramid and gold finial, the Midtown signature. | 1.65 km / 34 deg |
| 3 | Truist Plaza (ex-SunTrust) | 2nd tallest, stepped dark crown with a lit beacon. | 1.66 km / 143 deg |
| 4 | 191 Peachtree Tower | Twin lit "temple" crowns. | 1.98 km / 151 deg |
| 5 | Google Atlanta / 1105 West Peachtree | The user named it; white X-braced exoskeleton. | 1.47 km / 39 deg |
| 6 | SkyView Atlanta | The Ferris wheel by Centennial Park. | 1.82 km / 164 deg |
| 7 | Promenade II | Ziggurat crown and spire. | 1.85 km / 38 deg |
| 8 | Georgia-Pacific Tower | Pink sawtooth stepped slab. | 2.13 km / 153 deg |
| 9 | 1180 Peachtree (Symphony Tower) | Glass "sail" fins. | 1.82 km / 42 deg |
| 10 | Hyatt Regency + Polaris | Blue UFO dome. | 1.75 km / 146 deg |
| 11 | Atlanta Marriott Marquis | White bulging slab. | 1.85 km / 141 deg |
| 12 | Fox Theatre | Moorish theatre, red FOX blade sign. | 1.11 km / 101 deg |
| 13 | Tower Square (ex-AT&T Midtown Center) | The big cream slab closest to campus. | 1.02 km / 102 deg |
| 14 | 1072 West Peachtree | The new tallest Midtown tower (2026). | 1.36 km / 39 deg |
| 15 | Four Seasons / GLG Grand | Pink twin of One Atlantic. | 1.71 km / 41 deg |
| 16 | State Farm Arena | Arena with white V-pylons. | 1.94 km / 177 deg |
| 17 | Georgia Aquarium | Blue hull facade. Low, hidden from campus. | 1.30 km / 169 deg |
| 18 | World of Coca-Cola | Glass tower, white canopy. Low. | 1.36 km / 162 deg |
| 19 | Federal Reserve Bank of Atlanta | White marble block. | 1.40 km / 52 deg |
| -- | Ponce City Market | The user asked. **Outside the outer bounds**, see section 6. | 2.94 km / 94 deg |

Ranks 1-11 make the skyline. 12-19 are close-range or street-level icons: give them the cheapest treatment that
fixes their read.

---

## 4. Building by building

Ground = terrain under the centre (m relative to Tech Green / ASL).

### 1. Westin Peachtree Plaza (210 Peachtree St NW)
- **OSM:** outline **w42904130** (`building=yes`, no height, podium ring x 764..889, z 1661..1705; not in
  world.json). Tower part **w192939493** (`height=220.37`, `building:levels=73`, `building:material=glass`; not in
  world.json). Nothing to suppress except w1040543347, a small bridge outline on the NW corner that is also not in
  world.json.
- **Height:** 220.4 m roof, 73 floors (1976, John Portman; the world's tallest hotel 1976-77). A thin mast rises
  above the roof, about 1/8 of the tower height in photo 03 (about 25 m, estimated).
- **Plan:** a cylinder centred at **(810, 1684)**, radius **19.5 m** (diameter 39 m; fitted to the 48-node OSM ring).
  A small bump on the NE side (about 828, 1672; about 4 m) is the exterior elevator core. Skip it beyond 500 m.
- **Podium:** fills the outline ring above (125 x 43 m), dark glass and concrete. Height not tagged; about 7 levels,
  roughly 28 m (estimated).
- **Silhouette at 1-3 km:** a dark smooth tube, the only round tower in the city. Near the top, a ring of
  three-plus floors (the revolving Sun Dial restaurant and bar) reads as a band of different reflectance, then a flat
  lid and the mast.
- **Colour:** bronze-tinted mirror glass. Sky side `#5E7389`, shade side `#2E3A46`, top band `#22272D`.
  Thin horizontal floor lines.
- **Night:** dark tube with scattered warm room lights; the restaurant ring is lit warm (photo 03 at dusk).
- **Ground:** 38.8 / 323 ASL (Peachtree ridge; drops toward the west).
- Photos: `Atlanta_Westin_from_Centennial_Park.jpg` (cylinder, top band, mast),
  `Westin_Peachtree_Plaza_Hotel.jpg` (dusk skyline from the Freedom Pkwy side, with 191 Peachtree and Truist).

### 2. One Atlantic Center (1201 West Peachtree St)
- **OSM:** **w39450314**, h 250, 50 levels, `building:material=granite`, outer. Ring x 896..948, z -1399..-1348: a
  52 x 52 m square with chamfered corners (6 m, 45 deg) and 2 m pilaster notches.
- **Height:** **249.9 m to the finial tip** (1987, Philip Johnson and John Burgee). Breakdown measured from photo 02
  (estimated, ±5 m):
  - Shaft with a slightly projecting vertical pier grid: 0 to about **175 m**.
  - Gothic crown zone: about **175-207 m**. Tall pointed-arch windows, then a parapet ringed with small spiky
    pinnacles at the corners and the mid-faces. The chamfered corners carry pinnacle clusters.
  - **Copper pyramid:** a steep four-sided pyramid, about **207 to 238 m**. Base about 38 m square, inset from the
    parapet.
  - **Gold lantern finial:** about **238 to 250 m**, a small open belvedere with a gold spike.
- **Colour:** rose-pink/salmon granite `#C9A497` (shade `#A88276`), dark windows `#4A4E58`, verdigris copper roof
  `#4F8C84` (photo 02 shows it fairly green-teal), gold finial `#D6AE3A`.
- **Night:** pyramid floodlit from below; finial lit. One informal source; the shape stays visible at dusk.
- **Ground:** -1.8 / 282 ASL (it sits in a dip toward Peachtree Creek's branch; check the entrance on West
  Peachtree).
- Photos: `4_One_Atlantic_Center.jpg`, `Sunset_view_of_the_midtown_Atlanta_skyline_from_th.jpg` (seen from the
  BeltLine: the pyramid is the clearest Midtown silhouette).

### 3. Truist Plaza (303 Peachtree St NE)
- **OSM:** **w41390676**, h 265, 46 levels (wrong: 60 floors), `roof:shape=flat`, outer. The 52-node ring is a square
  about 66 x 66 m (x 956..1038, z 1282..1362) with deep stepped notches.
  - The plan is a square tower with **notched (re-entrant) corners** plus a projecting central bay on each face. It
    reads as clustered vertical shafts.
- **Height:** **264.3 m roof, about 275 m with the antenna spire** (1992, John Portman; 60 floors).
- **Crown:** the top 8-10 floors **step back in tiers on all four sides**, a stepped pyramid. The tiers follow the
  notched plan, so the top reads as a tapering cluster of shafts. A slim spire carries a rotating beacon.
  - A small square penthouse caps it. White block letters **TRUIST** sit on the top tier on at least one face
    (photo 05). Plain block capitals are allowed, but the bracket "H" logo next to them must not be drawn.
- **Colour:** grey granite piers `#9A9C9F`, bands of dark reflective glass `#3B4652`. From 1.5 km it reads as a
  dark grey tower with thin light verticals, darker than BoA and 191.
- **Night:** crown lit white and the spire beacon rotates (Wikipedia: the spire's rotating light illuminates the
  crown).
- **Ground:** 33.1 / 317 ASL.
- Photos: `Truist_Plaza_Atlanta.jpg` (aerial with the whole crown, Marriott and 191 in frame), `Truist_Plaza_2022.jpg`
  (base: notches and granite).

### 4. 191 Peachtree Tower (191 Peachtree St NE)
- **OSM:** **w261043963** (outline, h 234.7, 50 levels, outer; ring x 913..1023, z 1705..1755). Parts are not in
  world.json:
  - w537432531: the whole tower, x 942..1018, h 234.7.
  - **w537432533 (west tower)**: square x 947..973, z 1718..1744.
  - **w537432532 (east tower)**: square x 987..1013, z 1718..1744.

  The west wing beyond x 942 (to 913) is a low podium, height not tagged (about 30 m, estimated).
- **Height:** 234.7 m, 50 floors (1990-92, Johnson and Burgee).
- **Silhouette:** two square towers about 26 m each, joined by a recessed glass link about 14 m wide (x 973..987).
  - Each tower carries an **open temple crown**: four corner turrets with a colonnaded pavilion between them, and
    small domes at the turret tops.
  - Crown height is about 18-20 m within the 234.7 m (photo 04, estimated). The crowns are hollow: you can see sky
    through the colonnade.
  - Each tower also has a slight setback ledge about 8 floors below the top, with small domed corner kiosks.
- **Colour:** cream/pale-buff granite `#D8CDBE` (shade `#B7AC9E`), dark window strips `#3D4655`. The recessed link is
  dark glass `#2F3945`.
- **Night:** both crowns floodlit warm white. They were famous in the 1996 Olympic night shots, and photo 03 shows the
  crown glowing at dusk.
- **Ground:** 40.5 / 325 ASL (Peachtree ridge).
- Photos: `191_Peachtree_Tower_Atlanta___3.jpg` (crowns close up), `Truist_Plaza_Atlanta.jpg` (background twin
  crowns), `Westin_Peachtree_Plaza_Hotel.jpg` (lit crown at dusk).

### 5. Google Atlanta: 1105 West Peachtree
- **OSM:** outline **w1001565075** (`hp`, h 128.9; centre about 924, -1148; the brief's (902, -1213) is the SW
  corner of the block). Parts, all in world.json:
  - **w1427404721**: the office tower, 32 levels, 128.9 m, x 893..945, z -1164..-1110, about 52 x 54 m.
  - **w1427404722**: Epicurean Hotel, 15 levels, 57.8 m, south strip x 901..986, z -1213..-1191.
  - **w1427404726**: 40 West 12th apartments, 16 levels, 61.5 m, east x 986..1008.
  - w1464967900: 5-level podium, 20.2 m. Small parts: w1427404688/689 (24 m), w1427404718, w1427404723,
    w1427404724, w1427404725.

  Claim the outline. That suppresses all parts, so rebuild the hotel and apartments plainly, or claim only the tower
  part w1427404721 and leave the rest procedural (simpler, and recommended).
- **Height:** 133.2 m (Wikipedia, 32 floors, 2021). OSM's 128.9 m is the roof slab; take 133 m to the top of the
  frame.
- **Recognisable by:**
  - A **white/light-grey steel exoskeleton**: thick vertical frame members on a grid about 3 bays per face, with
    **giant X-braces** spanning about 6 floors each, stacked up the full height.
  - It reads as a tall white cage over **green-teal glass**.
  - The top is flat, with a crenellated frame line (the members poke above the roof).
- **Colour:** frame `#D9DCDC`, glass `#3F6A6A`/`#5C8A88`, spandrels darker `#2E4A4C`.
- **Sign:** the real top shows a single white "G" monogram. That is Google's logo, so draw **no letters** on this
  tower.
- **Night:** office lights; no feature lighting known.
- **Ground:** 11.0 / 295 ASL.
- Photo: `A1105WPGoogleMT2510_0442.jpg` (2025 aerial: exoskeleton, X-braces, the G, One Atlantic shaft behind).

### 6. SkyView Atlanta (168 Luckie St NW)
- **OSM:** **w1292668916**, `h 61, mh 5, roof round`, outer. The ring is the wheel's plan line: centre **(507, 1750)**,
  length 50.3 m, thickness 2.3 m, **wheel plane along bearing 42 deg (NE-SW)**. Suppress it.
- **Size:** 200 ft (**61 m**) to the top (OSM agrees). Rim diameter about 55 m; the hub is about 32 m up. Opened
  2013. 42 gondolas.
- **Form:**
  - White tubular truss rim (two rings linked by bracing).
  - About 32-40 thin white spokes to a hub disc.
  - Two A-frame leg pairs on each side, splayed.
  - Small white-and-glass gondolas hang on the outer rim.
  - From Tech Green (bearing 164) the line of sight is about 58 deg off the face normal, so the wheel reads as an
    ellipse.
- **Colour:** white `#ECEEEF`, gondolas glass/white.
- **Night:** LED-lit spokes and rim, cycling blue, white and colours (photo 07 shows blue-white). It is the most
  animated light on the skyline, so animate it slowly in the shader (cheap: one uniform).
- **Ground:** 33.6 / 318 ASL.
- Photos: `Cyclists_passing_through_Centennial_Olympic_Park_w.jpg` (whole wheel, legs, gondolas; also
  Georgia-Pacific and Equitable), `Atlanta_Sky_Ferry.jpg` (night LED spokes).

### 7. Promenade II (1230 Peachtree St NE)
- **OSM:** **w269637575** ("Promenade Tower"), h 211, 40 levels, outer.
  - The 14-node ring is a rectangle rotated 45 deg (edges at bearings 45/134), about 55 x 40 m with notched corners.
    Centre (1128, -1460).
  - Its parking deck w885333830 (54 m) is separate; leave it.
- **Height:** **210.6 m including the spire** (1989-90, Thompson, Ventulett, Stainback).
- **Crown:** an **art-deco ziggurat**.
  - The two long faces step inward in about 6-7 one-to-two-floor tiers, from about 150 m to about 190 m, forming a
    pointed "gable" of steps on each long face. The short faces step too.
  - On top: a narrow lantern with small pinnacles and a **steel spire to about 210 m** (about 15 m).
  - Each setback ledge has a light trim cap.
- **Colour:**
  - Piers and caps: warm tan stone `#CBBBA1`.
  - Wide central bays: dark grey-violet glass `#5A5F6E` that reads mauve at sunset.
  - Overall it is lighter than Truist and darker than 191.
- **Night:** setback ledges and spire lit white (photos only show day; treat as a soft white line light, inferred).
- **Ground:** 11.0 / 295 ASL.
- Photos: `Promenade_II_2.jpg` (full crown), `Promenade_II_1.jpg`, `Promenade_2__1180_Peachtree.jpg` (next to the
  Symphony fins).

### 8. Georgia-Pacific Tower (133 Peachtree St NE)
- **OSM:** outline **w479134200** (h 50, `building:colour=#ba9287`, `building:material=granite`, outer; the only
  one in world.json, which is why the game shows a 50 m stub). Stepped parts, not in world.json, all sharing the west
  edge x 906.5:
  - w479134204: 212 m to x 956, with notches at z 1898 and 1909.6.
  - w479134203: 200 m to x 965.
  - w479134202: 150 m to x 974.
  - w479134201: 100 m to x 984.

  Rings are in `osm/geom.txt`. The west edge is skewed (926.4, 1884.9 to 906.5, 1921.7), so the plan is a
  parallelogram-ish block.
- **Height:** **212.5 m**, 51-52 floors (1982, Skidmore, Owings and Merrill).
- **Silhouette:** a **sawtooth staircase**. The block drops in four tiers toward the **east** (212/200/150/100 m).
  - Each tier is also staggered in plan, about 9 m x 12 m, so both the north and south faces show stepped vertical
    notches.
  - From campus (looking SSE) the tiers fall to the **left**.
  - Each riser face has a **deep recessed slot of dark horizontal louvres** running up its centre.
- **Colour:** pink Marble Falls granite `#B48D80` (sunlit up to `#C49A8C`), louvre slots `#4A3C3A`, windows `#5A4E4E`.
  The west face is a nearly blank granite wall with ribbon windows.
- **Night:** no feature lighting known.
- **Ground:** 40.6 / 325 ASL.
- Photos: `Georgia_Pacific_Tower__Atlanta__GA.jpg` (steps and slots),
  `Cyclists_passing_through_Centennial_Olympic_Park_w.jpg` (far left, pink slab).

### 9. 1180 Peachtree (Symphony Tower, King & Spalding HQ)
Re-researched 2026-12-08 (photos below were viewed; they sit in the wf22 scratch dir, not in the project).
- **Facts:** 41 floors, 2006, Pickard Chilton with Kendall/Heaton, Hines; 200 m (657 ft) to the top of the crown
  (Wikipedia). Pickard Chilton: "over 645 feet", crown a "steel and glass veil" 120 ft above the roof. Wikipedia: two
  glass fins rise from the north and south walls, lit from inside at night (a Gothic reading); 1,200-space deck.
  The Calatrava Symphony Center planned on its 14th Street side was cancelled in 2009, so nothing is attached.
- **Site:** NW corner of Peachtree St and 14th St: 14th runs along the south face (z about -1325), Peachtree about
  25 m east of the east face.
- **OSM parts of w885660351** (game metres): shaft x 1215.8..1273.8, z -1373.4 (north face) .. -1338.8 (south face);
  north/south strips w1451518603/604 (176 m, the sail walls); core w1451518608 (155 m) with a 21.9 m bay standing
  3.7 m proud on the east end (z -1366.9..-1345.0), so the corners are notched. West of x 1215.8 the podium:
  w885660381 54 m with a pointed/rounded west nose, edge strips at 42.8 m, a 9 m entry tip (w1424485361) and rooftop
  pavilions at 56.6-57.8 m.
- **Measured from photos:** end-face roof about 175 m (aerial 2023 and the BeltLine sunset view, 25-27 m below the sail
  tops); sail tops nearly level about 197-198 m with the corners turned up to about 200 m; the long faces bow inward
  from about 120 m to about 6 m in at the top (end views show a pointed Gothic arch split at the apex); each long face
  has a full-height seam slot about 45% along (west of centre on the south face, east of centre on the north face).
- **Facade:** long faces: blue-silver glass in a white aluminium grid (mullions plus wide floor bands). The east
  end (bay facing Peachtree St included) is the same grid. Only the west sign bay has dense vertical white fins
  (pinstripes); the strips beside it are grid (aerial 2023, `Symphony_Tower.jpg`, Botanical Garden view). Behind each sail an open white steel truss (portal frames with X braces
  and a top ladder truss), visible above the end faces.
- **West end bay** (faces campus) carries **KING & SPALDING** in serif capitals on two lines ("KING &" over
  "SPALDING") at the top, dark metal letters by day, lit white at night. No sign on the east face (sunset photo).
- **Sign measured 2026-12-09** (user: "font looks too big"). Photos: the 2023 aerial (above; crop measured at 5x,
  scale 10.5 px/m from the 4.2 m floor pitch and the 25 m roof-to-sail-tip rise), a near-frontal dusk drone photo
  in the Daily Report (law.com, 2019-02-01, "in time for Super Bowl, King & Spalding lights up Atlanta skyline"; scale
  from the ampersand, which the article gives as 8 ft), and `Atlanta_Midtown_at_night.jpg`. Installed Feb 2019, LED
  channel letters, 10,800 lb, 80-100 lb per letter (same article; Henry Inc. lists letters on the east and west
  elevations, not verified on the east face).
  - Wordmark: two lines, **left-aligned**, classic serif in **small caps** (tall K and S initials, the rest small
    caps at 0.70 of the initial), regular weight, wide letters, a traditional ampersand.
  - Initial caps 2.05 m (about half a floor), small caps 1.45 m, ampersand 2.45 m (8 ft), baseline to baseline
    2.67 m; the whole block is about 4.7-5.1 m tall (aerial 4.9 m, dusk 4.65 m), about 1.2 floors.
  - Top of the first cap line 1.5-3.3 m below the roof (aerial 1.5, night 1.7, dusk 3.3; built 2.4 m); bottom of
    "SPALDING" about 7.1 m below the roof, so the lower half of the 161-175 m band is plain fins.
  - "SPALDING" spans 0.82-0.89 of the bay width (dusk 0.82, aerial 0.86, night 0.89; built 18.4 m = 0.84 of 21.9 m);
    "KING &" about 0.68 of "SPALDING" (built 12.7 m), with a 1.2 m gap before the "&". In the dusk photo the
    letters nearly touch (0-2 px gaps) while the gap before "&" is 9 px, so the word break is clear. Lines start about 0.3-1.6 m in from the north edge
    (built 1.0 m), so the right (south) margin is larger.
  - Colour: charcoal metal by day with a dark mounting rail under each line (aerial; built 0.35 m tall, the length
    of its line, dark day and night); white light at night, the face behind dark; lit offices resume about 2 m
    below "SPALDING" (the sign quad now covers only 167 m to the roof, the fin mesh with night windows below).
  - Built in `symphonySign()`: Georgia 400 at those sizes, small caps drawn as smaller capitals, glyphs (not the
    "&") widened 1.4x because the real face is wider than Georgia, tracking about 0.4 m; letters in the texture's red
    channel, rails in green; texture box = the lettering rectangle only.
- **Night:** the seam slots are a full-height cyan-blue LED line; the crown frame and the sails glow cyan-blue from
  inside, brighter toward the tips; the sail seams stay dark slits by day; the sign is white; offices warm.
- **Podium:** glass curtain-wall block about 14 storeys (54 m) with a rounded north-west corner, roof garden and white
  pavilions.
- **Built in skyline.js** (`symphony()`): this plan with the bays mirrored on the west end above the podium, the
  bowed faces, seams, sails (two leaves each), truss, podium, sign quad. Gaps: no entrance canopy or plaza paving
  (ground module), the seam LED colour is steady (no event colours).
- **Photos (Wikimedia Commons):**
  - `A1180PchtrMT2511-0726.jpg` (2023 aerial from the SW: sign, truss, seam, podium roof garden)
  - `Sunset_view_of_the_midtown_Atlanta_skyline_from_the_Eastside_BeltLine_Trail.jpg` (south + east faces,
    truss lit gold, roof height)
  - `View_of_the_midtown_Atlanta_skyline_from_Freedom_Parkway_above_the_Eastside_Trail.jpg` (south face seam,
    level sail tops)
  - `Skyline_view_of_Midtown_Atlanta_from_the_Skyline_Garden_at_the_Atlanta_Botanical_Garden.jpg` (east end:
    Gothic split crown)
  - `Atlanta_Midtown_at_night.jpg` (from the Woodruff Arts Center: blue seam, blue crown, lit sign, podium)
  - `1_Symphony_Tower.jpg`, `Symphony_Tower.jpg` (from 14th St), `1180_Peachtree.jpg`, `Promenade_2-1180_Peachtree.jpg`

### 10. Hyatt Regency Atlanta + Polaris (265 Peachtree St NE)
- **OSM:** outline **w40808010** (h 8, outer). Parts, not in world.json:
  - **w39448958** "Atrium" (100 m, 24 levels): the slab, x 942..1005, z 1418..1473.
  - **w536754033**: dome, `roof:shape=dome`, h 104, circle centre (973.5, 1455.6), r 8.5.
  - w40808009 "International Tower" (100 m, x 916..946, z 1472..1503).
  - **w39448226 "Radius Tower"** (98 m): a dark-glass cylinder, centre (984, 1493), r 10.3, beside it.
- **Height:** 22 floors, Wikipedia 103.6 m to the dome top (1967, John Portman, the first atrium hotel).
- **Recognisable by:** the **Polaris**, a revolving restaurant on the roof.
  - A white **saucer**: a ring deck about 26-30 m across, with a smaller stem below.
  - Capped by a **blue glass dome** about 17 m across.
  - All on a cream slab with continuous balcony rails.
- **Colour:** slab `#D8D0C2` with dark balcony shadow lines, saucer `#ECECE8`, dome `#3D6FA8` (night glow `#4D8FE0`).
- **Night:** the dome glows blue (AP; restored 2014).
- **Ground:** 36.1 / 320 ASL.
- Photo: `Hyatt_regency_atlanta_side.jpg` (slab, saucer, dome, Radius cylinder).

### 11. Atlanta Marriott Marquis (265 Peachtree Center Ave)
- **OSM:** outline **w39448231** (12.8 m podium, outer). Tower part **w536787107** (168.9 m, 52 levels; not in
  world.json).
  - The 34-node ring is a **lens plan**: flat east and west ends (about 30 m), and convex north and south faces
    bulging outward.
  - Overall x 1113..1197, z 1409..1480, about 84 x 70 m, centre about (1143, 1444).
- **Height:** **168.9 m**, 52 floors (1985, Portman).
- **Silhouette:**
  - A broad white slab whose long faces bulge (curved plan).
  - The **lowest about 15 floors flare outward** in a concave curve to the ground, like a ribcage.
  - The roof is flat with a slightly raised white parapet band and two dark mechanical slots.
- **Colour:** white precast `#E6E4DE` (shade `#BDBBB6`), dark window bays `#5B6066` in a fine vertical rhythm.
- **Sign:** the roof sign uses a script "Marriott" wordmark, so draw **no sign**.
- **Night:** room lights only.
- **Ground:** 23.6 / 308 ASL.
- Photos: `Marriott_marquis_atlanta_2008.jpg` (curve and flare), `Truist_Plaza_Atlanta.jpg` (left, from above).

### 12. Fox Theatre (660 Peachtree St NE)
- **OSM:** outline **w208355446** (hp, 24 m, core, not outer). Parts in world.json:
  - w1341948187 (20.2 m), w1341948188 (24 m), w1341948186 (9 m), w1341948189/190 (16.5 m).
  - Three small domes: w1341948179/180/181 (4.5 m, dome).
  - w1341948185.
- It is a street-level icon (1.1 km, hidden by Tech Square and Midtown towers). Treat it as close-range:
  - Moorish/Egyptian facade of **striped buff and tan brick** (`#D2BE97` / `#B49A70` bands).
  - A **minaret tower** at the Peachtree/Ponce corner with a small onion dome, about 30 m (estimated from photo 13).
  - Onion domes and a crenellated roofline.
  - The **vertical red "FOX" blade sign** (`#B3262B` with cream letters; the theatre's own name in block capitals,
    allowed).
  - The marquee.
- **Night:** blade sign and marquee lit (red, white bulbs).
- **Ground:** 27.2 / 311 ASL.
- Photo: `The_Fox_Theatre_on_a_quiet_Saturday_morning__viewe.jpg`.

### 13. Tower Square (former AT&T Midtown Center, 675 West Peachtree)
- **OSM:** **w26800371**, h 206, 47 levels, `roof:shape=flat`, `building:material=concrete`, not outer (core).
  - The ring is about 46 x 64 m, rotated 5 deg, with **6.5 m notches at all four corners**. Centre (996, 212).
- **Height:** 206.4 m, 47 floors (1982).
- **Read:** the **nearest 200 m tower to campus** (1.0 km, east, beyond Tech Square). A tall plain **cream precast
  slab** with small punched horizontal windows in a dense grid, and notched corners full height. Flat top.
- **Colour:** `#DCD5C4`, windows `#2E3238`.
- **Sign:** the top shows a round "TS" emblem (logo) today, and an AT&T globe before. Draw **no sign**.
- The heights are already right. It needs only colour and the corner notches: low cost, high payoff because it is so
  close.
- **Ground:** 20.1 / 304 ASL.
- Photos: `Tower_Square_ATL.jpg`, `AT_T_Midtown_Center__Atlanta.jpg`.

### 14. 1072 West Peachtree (2026)
- **OSM:** outline **w1464967906** (hp, office, 60 levels). Parts in world.json:
  - **w1464967904**: tower, 226.5 m, x 839..863, z -1071..-1038, about 24 x 33 m.
  - **w1464967905**: office block, 76.5 m.
  - **w1464967895**: base, 39 m.
- **Height:** **228.3 m (749 ft)**, 60 floors. Topped out November 2025. Now Atlanta's 5th tallest and the tallest
  residential building (AJC, Wikipedia list).
- **Read:**
  - A slim **blue glass** residential shaft with a vertical slot of dark balconies on the east face.
  - It sits on a **beige precast office block** (floors 11-18, punched square windows) over a **blank stone-clad
    parking base**.
  - At the top, a glass parapet screen about 4-6 m above the last floor, with a steel crown frame (Structure Mag).
- **Colour:** glass `#4A6E94` (sky side `#6F8FB0`), office block `#C8BCA6`, base `#B9B1A2`.
- OSM heights are close (226.5 vs 228.3). The procedural pass already draws it at the right height, so this needs
  only colour. Optional.
- **Ground:** 12.6 / 297 ASL.
- Photo: `Alina_1072WPeachtr2602.jpg` (2026, with crane).
- Built (2026-12-06, skyline.js): 1072 West Peachtree suppressed (w1464967906 + parts w1464967895/904/905) and rebuilt
  from the part rings: stone base #B9B1A2 to 39 m, beige punched office block #C8BCA6 to 76.5 m, glass shaft #4A6E94
  to 223.5 m, lighter glass parapet #6F8FB0 to 228.3 m, dark balcony slot on the east face. Photo re-viewed:
  Alina_1072WPeachtr2602.jpg.

### 15. Four Seasons Hotel / GLG Grand (75 14th St NE)
- **OSM:** outline **w269843469** (hp, h 186, 53 levels). Only the 16.8 m podium part w885988325 is in world.json.
  Tower parts not in world.json:
  - w1451185775: 186 m, `roof:shape=pyramidal`, centre (1108, -1285).
  - w1451185776 and w1451185777: 177 m, skillion, the flanking wings at x 1093 and 1123.
  - w1453256511: 173 m.

  In game the tower is **missing**.
- **Height:** 185.6 m, 53 floors (1992).
- **Read:**
  - **Rose-pink granite** like One Atlantic `#C7A090`.
  - A centre shaft with a **dark slate pyramidal cap** `#4C5560` between two lower wings with sloped tops.
  - Turret-like corners near the top.
  - A huge **arched portal** in the base (photo 02, left).
  - From campus it overlaps One Atlantic (about 250 m east of it). Together they read as the pink pair.
- **Ground:** about 11 / 295 ASL.
- Photos: `4_One_Atlantic_Center.jpg` (left), `Sunset_view_of_the_midtown_Atlanta_skyline_from_th.jpg`.

### 16. State Farm Arena (1 State Farm Dr)
- **OSM:** **w25312494**, stadium, h 19 (outer), centre (93, 1934), about 157 x 165 m.
- The real roof is higher than 19 m. The exterior frame reaches about 35-40 m (inferred from photo 15). Not
  verified; treat as an estimate.
- **Read:**
  - A box ringed by **giant white V/A-shaped pylons** leaning over a full-height glass wall.
  - A white roof edge.
  - The old Omni hotel slab (CNN Center) is attached to the north-east.
- **Colour:** white frame `#E3E5E6`, glass `#3C5A75`.
- **Sign:** the real sign is the State Farm red three-oval logo plus wordmark. At most, use plain block letters
  "STATE FARM ARENA" in white or red with **no ovals**. Better: no sign.
- **Ground:** 27.9 / 312 ASL. Low from campus; Centennial Park towers hide it.
- Photo: `State_Farm__Philips__Arena__Atlanta__GA__465588615.jpg`.

### 17. Georgia Aquarium (225 Baker St NW)
- **OSM:** **w28912103**, h 20.2, 5 levels, `building:colour=blue`, outer. Large ring, centre (238, 1279).
- **Read:** a **curved ship-hull facade** in glossy blue metal and glass bands `#2F6FB5`/`#5A9AD8`, under a white
  overhanging "wave" roof edge `#E8E9EA` and over a recessed glass entry. Too low to see from campus. Do it as a
  colour fix plus the white roof lip only.
- **Ground:** 21.8 / 306 ASL.
- Photo: `Georgia_Aquarium_in_front_of_Coca_Cola_museum.jpg`.

### 18. World of Coca-Cola (121 Baker St NW)
- **OSM:** **w270358205**, h 19, outer, centre (418, 1296).
- **Read:**
  - A low white-and-glass museum with a long, sweeping, cantilevered **white canopy**.
  - A **frosted-glass cube tower** about 25-30 m tall at the centre (estimated from photo 14).
  - In reality the tower shows the contour-bottle silhouette and the script logo. Both are trademarks, so draw the
    tower plain frosted glass `#D9E6EA` with **no bottle, no script, no red disc**.
  - The giant bottle-cap sculpture on the lawn is skipped too.
- **Ground:** 13.9 / 298 ASL. Low.
- Photo: `World_of_Coca_Cola_exterior__2019.jpg` (also shows Westin and Truist).

### 19. Federal Reserve Bank of Atlanta (1000 Peachtree St NE)
- **OSM:** outline **w28979077** (hp, 46.8 m, 10 levels). Parts in world.json: w886034015, w1457022219-228,
  r19935718.
- **Read:** **white Georgia marble** `#E9E8E4`, a stepped 10-storey block with punched deep windows and a squared
  corner tower. On Peachtree, a free-standing row of **Corinthian columns** from the old building. Not a skyline
  item. Optional colour fix only.
- **Ground:** 15.6 / 300 ASL.
- Photo: `Federal_Reserve_Bank_Building__Atlanta___Sept_2023.jpg`.
- Built (2026-12-06, skyline.js): Federal Reserve outline w28979077 suppressed; every part rebuilt from its ring in
  white marble #E9E8E4 (base r19935718 with its two courtyards). The east strip w1457022228 (12.8 m) is the loggia:
  dark glass behind square piers and an entablature. Eight free-standing columns from the old bank stand about 10 m
  east of it on the Peachtree lawn (x about 1199, z -879..-836). Photo re-viewed:
  Federal_Reserve_Bank_Building__Atlanta___Sept_2023.jpg (it shows the pier loggia and the column row; the columns are
  free-standing, not a giant order on the facade).
- Not built: Southern Company Gas w164876035, 999 Peachtree w886036475, 10 10th w235006974 (no photo viewed).

### Also noted (not ranked, no photo viewed)
- **One Coca-Cola Plaza** (Coca-Cola HQ tower, **w536717630**, 122.8 m, at (65, 419), only 0.42 km from Tech
  Green across North Ave). The closest tall tower to campus. I believe its top carries the red script logo; do not
  draw it. This is unverified: I did not view a photo.
- **Equitable Building** (w1389861153, 138 m): a black box with "EQUITABLE" in white block capitals (seen in photo
  09). It could get plain letters.
- **Centennial Tower / 101 Marietta** (w262879645, 164 m).
- **State of Georgia Building** (w345615605, 169.5 m).
- All are fine as procedural prisms.

---

## 5. Builder notes

- **Budget.** About 20k tris and 3 calls per landmark (AGENTS.md). Fifteen towers fit if each is a few hundred to
  2k tris. Detail goes into one facade shader keyed by a per-vertex "kind" attribute, as new_towers does.
  - Suggested split: **skyline_midtown** (One Atlantic, Promenade II, 1180, Google, Four Seasons, 1072 WP, Tower
    Square, Fed) and **skyline_downtown** (Westin, Truist, 191, GP, Marriott, Hyatt, SkyView, arena, aquarium, WoCC).
    Each is one opaque merged mesh plus one emissive/cut-out mesh (crown lights, SkyView LEDs, Polaris dome), which
    keeps each under the 3-call rule.
- **Ids to put in `osmIds`** (suppress):
  - Downtown: w479134200, w41390676, w261043963, w1292668916, w39448231, w40808010, w25312494, w28912103, w270358205.
  - Midtown: w39450314, w269637575, w885660351, w26800371, w269843469.
  - w1427404721 (or w1001565075 to replace the whole Google block).
  - w208355446 and w28979077 only if the Fox/Fed are rebuilt.
  - Westin w42904130/w192939493, the Marriott and Hyatt parts, and the GP/191/Four Seasons parts are not in
    world.json. Listing them is harmless and protects against a future re-bake.
- **Datum:** build each tower from its own `ringStats(ring).median` ground. For the Westin, Truist and 191 (on the
  ridge, with a 3-8 m fall across the block), use the Peachtree St side.
- **Night:** the skyline's night identity is these lights:
  - BoA's gold crown (already its landmark).
  - Truist's white crown and beacon, 191's two warm crowns, One Atlantic's pyramid, 1180's cool fins.
  - The Polaris blue dome, the SkyView LEDs, the Westin top ring and the Fox's red sign.

  Everything else is scattered warm windows (`uNight`).
- **Fog:** the buildings sit 1-2.2 km out, so the look's fog will wash colours. Pick albedos at the photo values; do
  not pre-desaturate.

## 6. Ponce City Market, Krog Street, Piedmont Park (user's follow-up request)

These are probably another track's (BeltLine). The geometry facts that matter for whoever builds them:
- **Ponce City Market** (675 Ponce de Leon Ave NE; ex-Sears, 1926):
  - Centre about **x 2936, z 216**: 2.94 km at bearing 94 deg, **outside the outer bounds** (|x| <= 2400). There is
    no terrain or world data there, and not in osm_outer.json.
  - A huge 9-storey red-brick warehouse with a **central tower, 227 ft (69 m)**, topped by a small square belvedere
    with a green-copper hip roof and flagpole.
  - A **horizontal rooftop sign "PONCE CITY MARKET"**, 123 ft (37 m) wide, in plain block capitals, lit yellow at
    night (photo 16). Allowed: it is the building's name.
  - Brick `#8E4A36`, window grid `#4B4E52`.
  - Photo: `Ponce_City_Market_from_Historic_Fourth_Ward_Park.j.jpg` (Midtown skyline in the background).
- **Krog Street Market and Tunnel:** about x 3075, z 1953, also outside the bounds.
- **Piedmont Park:** OSM w208357832 (leisure=park, in osm_outer). It spans about x 1606..2716, so it is clipped at
  x 2400. Lake Clara Meer's terrain there is -13 m (271 ASL).
- Adding PCM and Krog needs **either the outer bounds extended east to about x 3300** (re-fetch and re-bake terrain,
  a lead job in tools/fetch.py `OUTER`), **or** silhouettes placed beyond the terrain edge on a flat skirt (the
  camera far plane is 15 km). PCM is about 1.3 km east of the existing Tower Square; from campus at 2.9 km, at 69 m,
  it reads as a small brick tower.

## 7. Photos viewed (all in REFS/img, all opened with Read)

1. `A1105WPGoogleMT2510_0442.jpg`: 1105 West Peachtree (Google), 2025 aerial.
2. `4_One_Atlantic_Center.jpg`: One Atlantic, Four Seasons (left), Regions Plaza (right).
3. `Westin_Peachtree_Plaza_Hotel.jpg`: dusk skyline: Truist, 191 lit crown, Westin cylinder.
4. `191_Peachtree_Tower_Atlanta___3.jpg`: 191 crowns.
5. `Truist_Plaza_Atlanta.jpg`: Truist crown aerial with Marriott and 191.
6. `Truist_Plaza_2022.jpg`: Truist base.
7. `Atlanta_Sky_Ferry.jpg`: SkyView at night.
8. `1180_Peachtree.jpg`: Symphony Tower fin. (More 1180 photos, 2026-12-08: section 9.)
9. `Cyclists_passing_through_Centennial_Olympic_Park_w.jpg`: SkyView, Georgia-Pacific, Equitable.
10. `Georgia_Pacific_Tower__Atlanta__GA.jpg`: GP steps.
11. `Marriott_marquis_atlanta_2008.jpg`: Marriott Marquis.
12. `Promenade_2__1180_Peachtree.jpg`, `Promenade_II_1.jpg`, `Promenade_II_2.jpg`: Promenade II.
13. `The_Fox_Theatre_on_a_quiet_Saturday_morning__viewe.jpg`: Fox.
14. `World_of_Coca_Cola_exterior__2019.jpg`: WoCC, Westin, Truist.
15. `State_Farm__Philips__Arena__Atlanta__GA__465588615.jpg`: arena.
16. `Ponce_City_Market_from_Historic_Fourth_Ward_Park.j.jpg`: PCM.
17. `Hyatt_regency_atlanta_side.jpg`: Hyatt, Polaris, Radius cylinder.
18. `Alina_1072WPeachtr2602.jpg`: 1072 West Peachtree.
19. `Tower_Square_ATL.jpg`, `AT_T_Midtown_Center__Atlanta.jpg`: Tower Square.
20. `Federal_Reserve_Bank_Building__Atlanta___Sept_2023.jpg`: Fed.
21. `Georgia_Aquarium_in_front_of_Coca_Cola_museum.jpg`: Aquarium.
22. `Sunset_view_of_the_midtown_Atlanta_skyline_from_th.jpg`: Midtown from the BeltLine (One Atlantic, Four
    Seasons, 1180 fins).
23. `Atlanta_Westin_from_Centennial_Park.jpg`: Westin.

Sources:
- Wikipedia, List of tallest buildings in Atlanta (heights, floors, years).
- OSM via Overpass (ids, parts, rings).
- AJC and Dezeen (1072 West Peachtree).
- Wikipedia and Atlanta Magazine (Hyatt Polaris).
- Wikipedia: Truist Plaza and 191 Peachtree (crown lighting).
- 1180 Peachtree: https://en.wikipedia.org/wiki/1180_Peachtree, https://www.pickardchilton.com/node/118,
  Wikimedia Commons Category:1180_Peachtree.
- Signs of the Times and S9 Architecture (PCM sign and tower).
