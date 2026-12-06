# Outdoor sculptures, statues and public art: GT campus and Tech Square (as of December 2026)

## Sources
- GT Arts public art index, https://arts.gatech.edu/public-art, and one detail page per work at `/public-art/<slug>`. It lists 41 works.
- GT campus map (Concept3D map 82, https://map.gatech.edu/?id=82). The relevant categories are Arts > Sculptures, Murals and Installations. The map is maintained, so its markers are the best source for 2026 positions.
- OSM (`data/raw/osm_core.json`): tourism=artwork, historic=memorial/monument.
- Wikimedia Commons, "Category:Statues at the Georgia Institute of Technology".
- ramblinwreck.com, Homer Rice statue unveiled (13 Nov 2021).
- Archipedia / AJC search snippets for the Dodd statue's sculptors.
- 1988 GT Alumni Magazine snippet (Heisman by William McVey).
- GT News: Rosa Parks (2018), Trailblazers (2019), the Einstein feature.

**Photos viewed** (opened in the browser, none saved). Prefix the `arts/` paths with `https://arts.gatech.edu/sites/default/files/`. Commons files are read through `https://commons.wikimedia.org/wiki/Special:FilePath/<name>`.

## How the positions were found
1. I read the screen positions of the campus-map markers (pin tips).
2. I fitted them, with one uniform scale, to five OSM control points: Einstein, Kessler Campanile, Koan, Bobby Dodd statue and Griffin. Projection: tools/fetch.py, origin 33.77466, -84.39733; x = dLon·111320·cos(lat0), z = -dLat·110574.
3. The fit leaves residuals of ±4 m. Treat every map-derived position as ±5 m.
4. Where OSM has a node, the OSM position is given instead.
5. The Concept3D API was not queried directly (blocked). All positions come from the rendered markers.

## Already modelled (no work needed)
| Work | Where in code | Note |
|---|---|---|
| Albert Einstein (Berks, bronze, 2015) | tech_green.js | OK |
| George C. Griffin (seated bronze) | ferst_center.js | Wikipedia credits Raymond Kaskey, 1996 |
| Kessler Campanile | campanile.js / student_center.js | OK |
| Pathway of Progress (2025) | student_center.js | OK |
| Gold GT letters, Fanning forecourt | gt_signs.js | OK |
| **Crown** (Doug Schatz, 2013) | crc.js "red glass spike sculpture" | **Material is wrong.** It is red-painted STEEL, not glass. The GT Arts page says 13" H x 9' D x 9' W (the height is likely a typo for 13 ft), 800 lb. Five to six tapering red blades on the lawn in front of the CRC canopy. Map pin (-521, -107). |
| Progress Pride Staircase (Ting, 2021) | klaus.js | OK |

**Indoor (exclude):**
- Jetson (CULC Tenenbaum atrium, hanging)
- The First Graduate (CULC interior steps)
- Chihuly chandeliers (Scheller)
- The three Shona stones (NAV, Ivan Allen lobby, Wenn)
- Create Your Way (Ferst gallery)
- OSHA/ANSI no.15, Step the Brain, Raise Your Hand

**Gone or unconfirmed:**
- Chip Off the Ole Block (Dougherty, 2021, EcoCommons). A GT page said it would be removed in a fall after it decayed. Do not model it.
- "Einstein Armature" (map pin at Boggs, (-296, -109)). Indoor or outdoor is not confirmed and there is no photo. Skip it.
- Ovation's 1995 site in front of the Ferst Center. It was moved (see below).

## New works to model, ordered by visual value

### 1. Koan (John Portman, 2020, dedicated March 2021)
Location: north of CULC, near Clough Commons.
- **Material:** carbon fibre skin on stainless steel, with a granite base. Gloss white.
- **Size:** nearly 40 ft, so about 12 m tall and about 9 m wide.
- **Form:** three to four broad, thin white ribbons (about 1.5-2.5 m wide, a few cm thick). They twist and loop around each other in an open, flower- or flame-like knot.
  - The upper loop has a round hole.
  - The lower ribbons flare out to curled edges about 1.5 m above the base.
- **Supports:** four short dark grey steel brackets / feet.
- **Base:** a dark charcoal circular granite dais of three shallow steps, about 8.5 m across and about 0.6 m tall, inside a red brick paver circle in the lawn.
- **Orientation:** none (it reads from every side).
- **Position:** OSM node 9837487327, (74.7, -93.6).
- **Photos:** arts/2025-10/koan_1.jpg, arts/pub_art/koan_2.jpg, arts/pub_art/koan_3.jpg.

### 2. Cinch (Adam Garey, 2013, Engineered Art)
Location: the Whitehead (Student Health) lawn.
- **Material:** weathering steel, rust brown (#7A4A2E).
- **Size:** 25 ft H x 6 ft D x 4 ft W, so 7.6 x 1.8 x 1.2 m; 2,000 lb.
- **Form:** several slender curved blades of box section (about 0.15-0.25 m) rise from a heavy block "cinch" near the bottom. They bow outward and cross near the top like a gathered sheaf.
- **Base:** none visible (lawn).
- **Position:** map pin (-500, 19).
- **Photo:** arts/2025-10/cinch.jpg (close view only).

### 3. Without Within (Robert Winkler, 2017)
Location: the plaza of the Krone Engineered Biosystems Building (EBB).
- **Material:** rectangular steel tubing with an orange polyurethane coat (#D2642A).
- **Size:** 19 ft H x 10 ft D x 9.5 ft W, so 5.8 x 3.0 x 2.9 m.
- **Form:** about 30 stacked open rectangular frames of square tube. Each rotates a few degrees from the one below, so the stack reads as a leaning, twisting ribbon tower. It is wide at top and base and slimmer in the middle.
- **Base:** a round light concrete plinth, about 3.5 m across and 0.25 m high, set in plaza paving.
- **Position:** map pin (-34, -691).
- **Photos:** arts/2025-10/within_3.jpg, arts/pub_art/within_1.jpg.

### 4. Statues on the west side of Bobby Dodd Stadium: John Heisman and Homer Rice
- **Heisman:** by William McVey (1986-88 per Archipedia and the 1988 alumni magazine). Bronze, life size or slightly larger (about 2.0-2.4 m). He stands in an early football uniform: quilted long-sleeve jersey, knickers, flat cap. His right hand holds a megaphone, bell down, against his right thigh.
- **Rice:** by Don Haugen and Teena Stern Haugen (2021). Bronze, 7 ft (2.1 m). He stands in a suit with his arms at his sides.
- **Bases:** each stands on a pale grey granite block plinth (about 1.0 x 0.8 x 0.2 m). The plinths sit on a grey granite-ashlar seat wall about 0.6 m tall. The wall runs about NNE-SSW in front of an ivy-covered bank (the Hill), with a lamp post between the statues.
- **Orientation:** both face about ESE (bearing ~110°), toward the stadium walkway. This is inferred from the Commons photo: camera at 33.771553, -84.393661 (x 340, z 344), heading 300°.
- **Positions (map pins):**
  - Rice (333, 333)
  - Heisman (333, 349), the south one
  - The photo suggests they are only about 7 m apart. Use Rice (333, 336) and Heisman (330, 343).
- **History:** in 2021 both stood on Callaway Plaza. They were on this wall by May 2025.
- **Photos:** Commons Georgia_Tech_statues.jpg (5 May 2025), arts/2025-08/heisman.jpg (older brick-wall site).

### 5. Bobby Dodd statue (Haugen & Haugen, unveiled 14 Sep 2012)
Location: Callaway Plaza.
- **Material:** bronze, 54 in (1.37 m) tall as posed.
- **Pose:** Dodd kneels on his right knee with the left knee up. He wears a short-sleeve polo and rolled trousers and cradles a football under both hands on his left knee.
- **Base:**
  - In the photo: a flat grey granite slab with a rough bronze ground plate, set in a raised planting bed with a granite curb.
  - 2012 press mentions a "5 ft pedestal", which is not visible in the 2025 photo. Use a slab about 0.3 m high on a planter about 0.45 m high.
- **Orientation:** not confirmed. It probably faces north toward Bobby Dodd Way.
- **Position:** OSM node 5182239003, (372.4, 96.7).
- **Photos:** arts/2025-10/bobby_3.jpg, arts/pub_art/bobby_2.jpg.

### 6. Callaway Plaza obelisk (Fuller E. Callaway Jr. memorial)
- **Form:** a cream limestone or cast-stone obelisk with a pyramidion, about 3.5 m tall. The shaft is about 0.6 m square at the foot.
- **Front face:** a dark bronze relief bust and a large bronze plaque reading "CALLAWAY PLAZA / in honor of FULLER E. CALLAWAY, Jr ...".
- **Base:** a cream block (about 1.1 m square, 0.5 m) on a grey granite step (about 1.5 m square, 0.3 m).
- **Orientation:** the plaque faces away from the stadium brick, so about north (inferred).
- **Position:** map pin "Plaque - Callaway Plaza" (416, 110), on the plaza in front of the stadium's north face. This is a 2026 map marker; the photos are from 2019.
- **Photos:** Commons Callaway_Plaza_obelisk.jpg, Commons Fuller_Callaway_plaque_and_bust.jpg.

### 7. Rosa Parks: Continuing the Conversation (Martin Dawe, unveiled 5 Apr 2018)
Location: Harrison Square.
- **Figures:** two seated life-size figures of Parks, at age 42 (hair up, coat, skirt) and at 92 (glasses, suit, bow). They face each other about 3 m apart, each on a plain grey granite bench block (about 1.2 x 0.6 x 0.45 m).
- **Empty seat:** a high-backed grey granite chair (about 0.6 m wide, back 1.2 m high) stands between them, set back, facing the viewer.
- **Colour:** the figures read pale grey like the granite (#B9BCBA).
- **Base:** a light concrete/granite pad, about 4 x 3 m.
- **Orientation:** the line between the two figures is unknown.
- **Position:** map pin (207, 201).
- **Photos:** arts/2025-10/rosa_1.jpg, arts/pub_art/rosa_2.jpg.

### 8. The Three Pioneers (Martin Dawe, dedicated 4 Sep 2019)
Location: Harrison Square.
- **Figures:** Ford Greene, Ralph Long Jr. and Lawrence Williams, life-size bronze (warm brown patina, #7A5A3C). They walk side by side in suits and ties. The middle figure is slightly ahead.
- **Base:** no plinth. They stand directly on red brick pavers in front of a low curved light-concrete seat wall about 0.6 m high.
- **Orientation:** not confirmed.
- **Position:** map pin (183, 175).
- **Photos:** arts/2025-10/pioneers_1.jpg, arts/pub_art/pioneers_2.jpg.

### 9. Squirt (John Clement, 2013)
Location: the Tech Walkway "triangle", south of Tech Green.
- **Material:** painted steel pipe in orange (#D9822B), pipe diameter about 0.2 m.
- **Size:** 7'6" H x 6'5" D x 7'8" W, so 2.3 x 2.0 x 2.3 m; 1,400 lb.
- **Form:** a tangle of loose open loops, about 3-4 turns, that touch the grass at several points. The two cut pipe ends are visible.
- **Base:** none (grass).
- **Position:** map pin (4, 83).
- **Photos:** arts/2025-10/squirt_2.jpg, arts/pub_art/squirt_3.jpg.

### 10. Untitled (Terrence Karpowicz, 2013)
Location: the Tech Walkway triangle.
- **Materials:** granite, steel and wood.
- **Size:** 9'9" H, 1'9" x 1'10", so 3.0 x 0.55 x 0.55 m; 1,200 lb.
- **Form, bottom to top:**
  - a brown tapered, flared lower body, about 1.1 m tall
  - a horizontal cylindrical "cinch" collar
  - a red-brown granite square shaft (#8E5A4E), about 0.3 m square
  - a verdigris (grey-green, #8FA39A) open sphere of interlaced bands, about 0.55 m across
- **Base:** a square rust-red slab, about 1.3 m across, in a mulch bed beside the walk.
- **Position:** map pin (-15, 102).
- **Photos:** arts/2025-10/untitled_1.jpg, arts/pub_art/untitled_2.jpg.

### 11. Big Red Tumpkin (Verina Baxter, 2013)
Location: the Klaus courtyard lawn.
- **Materials:** painted aluminium and stainless steel.
- **Size:** 13'2" H x 6'2" D x 10' W, so 4.0 x 1.9 x 3.05 m.
- **Form:** an open box frame. Four oxblood/maroon (#6B1E26) square posts (about 0.12 m) carry a top rectangular frame. A ceiling panel of silver aluminium louvres hangs inside it, cut in a lens/eye pattern (seen from below).
- **Base:** none (lawn).
- **Position:** map pin (65, -233).
- **Photos:** arts/2025-10/bigred_1.jpg, arts/pub_art/bigred_2.jpg.

### 12. Tux (Isaac Duncan III, 2013)
- **Material:** stainless steel.
- **Size:** 16' H, so 4.9 m; 400 lb.
- **Form, bottom to top:**
  - a layered circular steel base
  - a pole that hooks over like a shepherd's crook at about 3.6 m
  - a tilted oval brushed dish (about 1.3 x 1.0 m, 0.15 m deep, radial grooves)
  - a polished ball (about 0.3 m) on the dish rim
- **Location:**
  - Text: "Van Leer/Tech Green North".
  - **The 2026 map pin is on the Bio Quad, (55, -476)**, beside Petit / Whitaker.
  - Use the map pin, but this is unconfirmed.
- **Photos:** arts/2025-10/tux_1.jpg, arts/pub_art/tux_2.jpg.

### 13. Oh'd (Bret Price, 2013)
Location: Van Leer / Tech Green North.
- **Material:** galvanized steel, dark grey.
- **Size:** 7' H x 3'4" D x 4'7" W, so 2.1 x 1.0 x 1.4 m; 300 lb.
- **Form:** a heat-bent flat steel band (about 0.12 m wide) that coils in three nested upright loops, like a loose spiral ring standing on edge, on folded plate feet.
- **Setting:** a liriope groundcover bed.
- **Position:** map pin (68, -139), between Architecture West and Van Leer.
- **Photo:** arts/2025-10/ohd_1.jpg.

### 14. Watchtower (Mike Roig)
Location: the IC lawn. The year is not stated.
- **Material:** metal.
- **Size:** 16' H (4.9 m), with a 20' (6.1 m) diameter of movement. It is kinetic.
- **Form:**
  - Lower part: a tripod of angular coloured plates (blue, red, white) on a cement base.
  - A single mast.
  - Top: thin silver tube arms with polished discs and spheres in open loops that turn in the wind.
- **Position:** map pin (-334, -139).
- **Photo:** arts/2025-08/watchtower_0.jpg.

### 15. Mercury, Venus, Mars (Peter Lundberg, 2013)
Location: the IC lawn near Boggs.
- **Materials:** coloured concrete with copper, dark grey (#4A4C4A), rough texture.
- **Form:** three separate upright amorphous lumpy forms close together on the grass, like bent knobbly columns:
  - 4'8", 8'8" and 7'7" tall (1.4, 2.6 and 2.3 m)
  - each about 0.3-0.8 m thick
- **Position:** map pin (-299, -166).
- **Photo:** arts/2025-08/mercury_venus_mars.jpg.

### 16. Rim (William Tucker, 1981; on campus since about 2017)
Location: between MARC and the Love Manufacturing Building.
- **Material:** steel, dark rust brown.
- **Form:** a vertical ring 14 ft (4.3 m) across, about 0.2 m deep, standing on one point. About eight short crossbars ("rungs", about 1.0 m) pass through it at right angles to the ring plane, around the upper part like a ladder.
- **Setting:** a small gravel/concrete patch.
- **Position:** map pin (-433, -302).
- **Photos:** arts/2025-08/rim_1.jpg, arts/pub_art/rim_2.jpg.

### 17. The Veil: Women in Architecture (Emily Wirt and Stephanie Wright, 2018)
- **Materials:** aluminium and steel.
- **Form:** an open frame of shiny metal tube, about 3.5 m tall and about 4 m wide (inferred). An inclined A-frame leans on vertical legs, with a horizontal top bar, and wire webs are stretched between the poles.
- **Base:** a dark gravel circle about 5 m across, in a lawn.
- **Position:** map pin (-331, -192), near MRDC / Love.
- **Photo:** arts/2025-08/veil_front.jpg.

### 18. Ovation (Barbara Rowlett-Rheingrover, 1995)
- **Material:** white Italian statuario marble.
- **Size:** 10 ft (3.05 m); 5.5 t.
- **Form:** a smooth twisting flame: two interlocking ribbon lobes rising to a pointed tip, with an open hole.
- **Base:** a white marble block about 1.2 x 1.2 x 0.8 m.
- **Location:**
  - It was moved from the Ferst Center to "the John Lewis Student Center"; the photo there shows a grey gravel bed beside a glass storefront.
  - Map pin (-165, 51), by the Smithgall Flag Building and the student center's west side.
  - Do **not** model it at the Ferst forecourt.
- **Photos:** arts/2025-10/ovation1rp.jpg, arts/pub_art/ovation_1.jpg.

### 19. EBB garden works
- **Because of You** (Josh Garber, 2018):
  - Stainless steel screws and hex nuts, 100" x 72" x 70" (2.5 x 1.8 x 1.8 m).
  - Form: spiky spheres (like sea urchins) joined by bumpy tubes in a knotted cluster.
  - Setting: on paving.
  - Map pin (-111, -723).
- **Poly** (Julian Voss-Andreae, 2017):
  - Silicone bronze lattice, 72" x 72" x 48" (1.8 x 1.8 x 1.2 m).
  - Form: a seated woman made of an open dark-bronze cellular net.
  - Setting: a pine-straw bed among cattails (bioswale).
  - Map pin (-69, -717).
- **Macrophage "Aceso"** and **"Iaso"** (Garber, 2018):
  - Smooth multi-lobed amorphous blobs (about 1.5 m tall, about 2.5 m across, inferred), clad in overlapping slices of stainless bar so they read as silver sequins.
  - Setting: mulch beds by the EBB wall.
  - Map pins: Aceso (-154, -736), Iaso (-122, -750). Iaso was not seen separately.
- **Photos:** arts/2025-10/because_1a.jpg, arts/2025-10/poly_1.jpg, arts/2025-10/macrophage_1.jpg, arts/pub_art/macrophage_2.jpg.

### 20. Class of 1903 fountain (1911)
Location: near Tech Tower, east of the main entrance (tech_tower.md).
- **Form:** a white marble pedestal drinking fountain about 1.2 m tall: a column and a round bowl with small carved figures on the rim.
- **Setting:** a 3.5 m circular planting bed with a granite curb, on red brick paving, with a bronze ground plaque in front.
- **Position:** not fixed (no OSM node or map pin).
- **Photo:** Commons "Fountain, Tech Tower, Georgia Tech.jpg" (2019).

## Murals (permanent outdoor artwork)
- **Merge** (Cinta Vidal, curated by Living Walls, 2021):
  - Size: 150 x 80 ft (46 x 24 m), a "double anamorphosis" meant to be read from Spring and West Peachtree.
  - Location: the **north face of the Coda DataBank / High Performance Computing Center** (OSM w791413998, face z = -126.8, x 828-889), on Armstead Place.
  - This answers the open question in coda_phase3.md.
  - Look: a grid of large metal panels painted with cream, tan and grey-blue isometric slabs and stairs, small figures and palm fronds at many angles.
  - Map pin (889, -139), the east end. The exact extent along the wall is inferred.
  - Photos: arts/2025-10/merge_1.jpg, arts/pub_art/merge_3.jpg, arts/pub_art/merge_4.jpg.
- **Tech Square Microgrid mural** (George F. Baker III, 2021):
  - 7 ft tall, along a sidewalk wall on Williams Street.
  - Navy, teal, yellow, red and white. Large lettering "WELCOME TO THE SMART ENERGY LAB", with wind turbines and power icons.
  - Map pin (691, -111).
  - Photo: arts/pub_art/microgrid_1.jpg.
- **Culture of Inclusion** (Fabian Williams, 2021):
  - Spray paint on a brick retaining wall, 40 x 6 ft (12 x 1.8 m), along Tech/Skiles Walkway.
  - A multicoloured row of figures, a graduate, a guitarist, Buzz and the Atlanta skyline.
  - Map pin (62, 79), next to Skiles Walkway (z 74). It faces the walk (inferred).
  - Photo: arts/2025-10/culture_1.jpg.

## Not GT but in or near Tech Square (OSM)
- "Organized Chaos 2" (Greg Mike, 2022) mural at (695, 37).
- "What Gives You Hope?" (2026) at (796, 261).
- Both are outside GT property. Optional.

## Table (new outdoor works)
Positions are ±5 m.

| # | Work | Artist | Year | Material / colour | Size (m) | x, z | lat, lon | Base | Facing |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Koan | John Portman | 2020 | carbon fibre/steel, white; charcoal granite dais | 12 H x ~9 | 74.7, -93.6 | 33.775506, -84.396523 | 3-step round dais Ø8.5, 0.6 H | any |
| 2 | Cinch | Adam Garey | 2013 | weathering steel #7A4A2E | 7.6 x 1.8 x 1.2 | -500, 19 | 33.774487, -84.402731 | lawn | ? |
| 3 | Without Within | Robert Winkler | 2017 | steel tube, orange #D2642A | 5.8 x 3.0 x 2.9 | -34, -691 | 33.780906, -84.397695 | round plinth Ø3.5, 0.25 | any |
| 4a | John Heisman | William McVey | ~1986-88 | bronze | ~2.2 H | 330, 343 (map 333, 349) | 33.771558, -84.393766 | granite plinth on 0.6 m ashlar wall | ~110° |
| 4b | Homer Rice | Don & Teena Haugen | 2021 | bronze | 2.1 H | 333, 336 (map 333, 333) | 33.771621, -84.393731 | same | ~110° |
| 5 | Bobby Dodd | Don & Teena Haugen | 2012 | bronze, kneeling | 1.37 H | 372.4, 96.7 | 33.773785, -84.393305 | granite slab in raised planter | N? |
| 6 | Callaway obelisk + bust | unknown | unknown | cream stone, bronze relief/plaque | ~3.5 H | 416, 110 | 33.773663, -84.392832 | 2-tier, 1.5 m square | N? |
| 7 | Rosa Parks: Continuing the Conversation | Martin Dawe | 2018 | grey granite benches, grey figures | seated life size; chair 1.2 H | 207, 201 | 33.772840, -84.395090 | pad ~4 x 3 | ? |
| 8 | The Three Pioneers | Martin Dawe | 2019 | bronze #7A5A3C | life size x3 | 183, 175 | 33.773082, -84.395350 | none (brick pavers) | ? |
| 9 | Squirt | John Clement | 2013 | painted steel pipe, orange #D9822B | 2.3 x 2.0 x 2.3 | 4, 83 | 33.773905, -84.397290 | grass | any |
| 10 | Untitled | Terrence Karpowicz | 2013 | granite/steel/wood; verdigris sphere | 3.0 x 0.55 x 0.55 | -15, 102 | 33.773736, -84.397492 | rust slab 1.3 sq | any |
| 11 | Big Red Tumpkin | Verina Baxter | 2013 | painted aluminium, oxblood #6B1E26, silver louvres | 4.0 x 1.9 x 3.05 | 65, -233 | 33.776764, -84.396624 | lawn | ? |
| 12 | Tux | Isaac Duncan III | 2013 | stainless steel | 4.9 H | 55, -476 (site unconfirmed) | 33.778968, -84.396740 | layered round steel base | ? |
| 13 | Oh'd | Bret Price | 2013 | galvanized steel, dark grey | 2.1 x 1.0 x 1.4 | 68, -139 | 33.775916, -84.396595 | plate feet in groundcover | ? |
| 14 | Watchtower | Mike Roig | ? | painted metal + polished steel, kinetic | 4.9 H, Ø6.1 sweep | -334, -139 | 33.775916, -84.400937 | cement base | any |
| 15 | Mercury, Venus, Mars | Peter Lundberg | 2013 | coloured concrete + copper, dark grey | 1.4 / 2.6 / 2.3 H | -299, -166 | 33.776158, -84.400561 | grass | any |
| 16 | Rim | William Tucker | 1981 | steel, dark rust | ring Ø4.3 | -433, -302 | 33.777393, -84.402008 | gravel pad | ? |
| 17 | The Veil | Wirt & Wright | 2018 | aluminium/steel tube, silver | ~3.5 x 4 (inferred) | -331, -192 | 33.776400, -84.400908 | gravel circle Ø5 | ? |
| 18 | Ovation | B. Rowlett-Rheingrover | 1995 | white marble | 3.05 H | -165, 51 | 33.774196, -84.399113 | marble block ~1.2 sq x 0.8 | any |
| 19a | Because of You | Josh Garber | 2018 | stainless screws/nuts | 2.5 x 1.8 x 1.8 | -111, -723 | 33.781196, -84.398534 | paving | any |
| 19b | Poly | Julian Voss-Andreae | 2017 | bronze lattice, dark | 1.8 x 1.8 x 1.2 | -69, -717 | 33.781148, -84.398071 | pine-straw bed | ? |
| 19c | Macrophage "Aceso" | Josh Garber | 2018 | stainless discs | ~1.5 H x 2.5 | -154, -736 | 33.781317, -84.398998 | mulch | any |
| 19d | Macrophage "Iaso" | Josh Garber | 2018 | stainless discs | ~1.5 H x 2.5 | -122, -750 | 33.781439, -84.398650 | mulch | any |
| 20 | Class of 1903 fountain | unknown | 1911 | white marble | ~1.2 H | east of Tech Tower main entrance (not fixed) | - | granite-curbed round bed Ø3.5 | - |
| M1 | Merge (mural) | Cinta Vidal | 2021 | paint on panels | 46 x 24 | wall z -126.8, x ~843-889 (pin 889, -139) | 33.775915, -84.387727 | DataBank north face | N |
| M2 | Microgrid mural | George F. Baker III | 2021 | paint | 2.1 H | 691, -111 | 33.775660, -84.389861 | wall on Williams St | ? |
| M3 | Culture of Inclusion | Fabian Williams | 2021 | spray paint on brick | 12 x 1.8 | 62, 79 | 33.773947, -84.396655 | retaining wall | N (inferred) |
