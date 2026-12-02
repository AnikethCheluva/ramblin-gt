# New towers: skyline buildings finished since the map data

Research date 2026-12-02. These are background buildings, seen from campus at 0.6-2 km. Detail is pitched at what reads from 300 m to 2 km.

Method:
- **Current OSM:** Overpass queries run on 2026-12-02 (OSM base 20:23-20:35Z), with Nominatim to geocode.
- **Aerial plan:** Esri World Imagery zoom-18 mosaics (0.50 m/px). The imagery date is unknown. It shows Cosm topped out but unfinished, and the other three complete.
- **Ground truth:** finishes come from the photos listed in each section.

Local coordinates: x = (lon + 84.39733) * 92530.6, z = -(lat - 33.77466) * 110574 (+x east, +z south, metres). In world.json, `h` is in decimetres.

Key corrections to the brief:
- The Juniper towers are **bronze-brown metal panel with teal glass**, not pale stone.
- Signia's verticals are **thin silver mullion fins on reflective blue glass**. Its height is 131-141 m depending on the source.
- From outside, Cosm's **dome is not visible**. It is enclosed in a dark, two-tier box.
- Cosm is OSM way **w1522475630**, about 500 m south of the point given in the brief.

---

## Stella at Star Metals

- **Identity:** Stella at Star Metals, 660 11th St NW, West Midtown.
  - Phase 3 of the Star Metals District. Developer: The Allen Morris Company. Architect: Oppenheim Architecture. Facade system: YKK AP.
  - Topped out in autumn 2024; residents from mid-2025; officially opened September/October 2025. 327 units, 545,000 sq ft.
  - Students just call it "Stella" or "the copper tower in West Midtown".
- **OSM:** w1209228407 is still `landuse=construction` (name "Stella at Star Metals", check_date 2023-09-19, opening_date 2025). No building way exists yet. In world.json this is the area `w1209228407` (k `dirt`), which is now hidden.
- **Location:** centre about 33.78270, -84.40902, which is **x -1090, z -893**. That is 1.41 km from Tech Green, bearing 309 deg.
- **Size:** **22 floors** (AJC, parametric-architecture, YKK AP, REBusiness). Earlier reports said 20 or 21 floors.
  - No published height in feet was found.
  - Main roof about **70 m**, rooftop sky-lounge/mechanical top about **74 m**. *Inferred*: 22 floors at about 3.1 m, plus a tall lobby, under the 225 ft (68.6 m) base zoning cap mentioned for this district (Urbanize). Treat it as ±5 m.
  - OSM height: none, because it is only a construction area.
- **Footprint:** use the w1209228407 ring (bbox x -1125..-1038, z -918..-852; about 87 x 66 m). The aerial confirms the tower sits on it, slightly offset north.
  - The tower is an **E-W slab about 82 x 25 m** along the north (11th St) side, with a **south wing at the west end**. Together they make an L.
  - A podium sits in the inner corner with a pool deck on its roof, facing south and east.
- **Overlap check:** nothing else in world.json overlaps the site. r3610410 (4-level apartments) is adjacent to the south and does not intersect; I tested this with point-in-polygon. Suppress only the dirt area w1209228407 (already hidden).

### Massing and roof
- A broad slab of about 20-22 storeys.
  - The **east end steps down in rounded, terraced tiers**. The curved corners carry planted green roofs at almost every level (photos 07, 01).
  - The **west/top has a notch**: a double-height glazed "sky lounge" bay below a solid crown band (photo 01).
- **Recessed corners at street level** form a multi-storey entrance.
- **Podium:** about 4-5 storeys of parking, screened with dark vertical louvres. Its roof is a pool deck with umbrellas and trees.
- **Roof:** flat, with a dark bronze parapet/crown band and a rooftop pool and lounge.

### Materials and colours (from photos 01, 04, 07, 09)
| Material | Hex |
|---|---|
| Copper frame cladding, sunlit | `#C9783F`, `#B8693A`, highlight `#DA9157` |
| Copper in shade / far view | `#9A5434` |
| Glass (dark teal-blue) | `#2F4A55`, `#41606B` |
| Crown / parapet band (dark bronze) | `#5A4535` |
| Planted terraces | `#6F8F3E`, `#8AA65A` |
| Podium louvre screen (near-black brown) | `#3A3330` |
| Balcony glass rails | `#9DB4BA` |

### Openings
- A **deep orthogonal grid**: thick copper frames around each bay, one floor high and two window panes wide.
- **Recessed balconies** with glass rails at the rounded corners.
- From 300 m and beyond it reads as a **copper waffle grid** over dark glass, similar to the Juniper towers but warmer and more orange.

### Signage
None seen in the photos I opened.

### Surroundings
- **Neighbours:** Star Metals Offices w973196728 (dark brown, stacked horizontal glass bands with planted terraces) about 190 m west. Star Metals Residences (w973196729/30) are to the east.
- **Streets:** 11th St NW is on the north side; Howell Mill Rd is one block west.
- **Trees:** street trees, plus planted terraces on the tower.

### Signature features (20-200 m and beyond)
1. Copper/orange grid slab, the tallest thing in West Midtown. It is the warm-coloured block NW of campus.
2. Rounded, stepped east corner with green roof tiers.
3. Dark bronze crown band, with a glazed double-height notch near the top.
4. Dark louvred parking podium with a pool deck above.
5. Recessed corner entrance at street level.

### Viewpoints
| Spot | lat/lon | x,z | Eye | Heading | Distance | Photo match |
|---|---|---|---|---|---|---|
| Tech Green | 33.77466,-84.39733 | 0,0 | 1.7 m | 309 deg | 1.41 km | none |
| 10th St & Hemphill Ave | 33.7814,-84.4027 | -497,-745 | 1.7 m | 284 deg | 610 m | none |

There is no ground-level photo; all the photos I opened are drone or aerial views. Photo 04 looks SE from beyond the tower, with downtown behind it.

### Night
- Warm window grid.
- Copper frames likely uplit at the crown. *Inferred*: not seen.

### Photos viewed
All by Garey Gomez, via parametric-architecture.com (https://parametric-architecture.com/oppenheim-stella-at-star-metals/). Files are `https://parametric-architecture.com/wp-content/uploads/2025/10/Stella-at-Star-Metals-by-Oppenheim-Architecture-Garey-Gomez-NN-1024x*.webp`. I opened them as one contact sheet at `refs/new_towers/my_stella_sheet.jpg`.

| No. | Local copy | What it showed |
|---|---|---|
| 01 | `my_stella_01.jpg` | Tower top: copper grid, glazed notch bay, crown band. Star Metals Offices beside it. |
| 03 | `my_stella_03.jpg` | Pool deck on the podium; the curved tower beyond it. |
| 04 | `my_stella_04.jpg` | Whole slab from the NW, with the downtown skyline behind. Shows the overall slab proportion. |
| 07 | `my_stella_07.jpg` | Rounded stepped corner with green terraces; dark louvred podium; pool. |
| 09 | `my_stella_09.jpg` | Distant view: the slab beside dark Star Metals Offices. |
| 10 | `my_stella_10.jpg` | Copper corner with the Midtown skyline. |

`02.webp` failed to decode and was not seen.

Also seen: aerial `refs/new_towers/my_aer_stella.jpg` (Esri World Imagery, z18). It shows an L-shaped roof with a copper rim, a pool deck on the south side and a long NW shadow.

### Inferred / open questions
- Exact height in metres.
- Whether the copper frames are lit at night.
- Exact split between podium and tower in plan. Use the L shape described above.

---

## The Juniper and The Reserve at Juniper (1081 Juniper)

- **Identity:**
  - Address: 1081 Juniper St NE, Midtown. Developer: Middle Street Partners.
  - North tower: "1081 Juniper I", marketed as **The Juniper**.
  - South tower: "1081 Juniper II", marketed as **The Reserve at Juniper**.
  - Topped out July 2024. Wikipedia lists both as completed in 2024. Commons photos show them complete in June 2025.
- **OSM ids:**
  - Podium: **w1300600863**, building=apartments, 8 levels, name "The Juniper". It is in world.json with h 315.
  - North tower: **w1436985550**, building:part, 37 levels.
  - South tower: **w1436985551**, building:part=apartments, 34 levels, name "The Reserve At Juniper".
  - Neither tower part is in world.json.
- **Location:**
  - North tower 33.78404, -84.38199 → **x 1419, z -1037**.
  - South tower 33.78335, -84.38195 → **x 1423, z -961**.
  - That is 1.74 km from Tech Green, bearing 55 deg.
- **Size** (Wikipedia list of tallest buildings, citing SkyscraperPage):
  - North tower **121.9 m**, 36 floors (OSM says 37).
  - South tower **115.8 m**, 33 floors (OSM says 34).
  - Neither OSM part has a height tag.
  - In both photos the rooftop mechanical penthouse adds about 4-5 m. Treat the Wikipedia figures as top of the main roof/parapet; highest points are about 126 m and 120 m (*inferred*).
- **Footprints** (OSM):
  - North tower bbox x 1403..1437, z -1056..-1017 (34 x 39 m, 1165 m²).
  - South tower bbox x 1397..1437, z -975..-935 (40 x 40 m, 1407 m²).
  - Podium bbox x 1397..1437, z -1056..-935 (40 x 121 m).
  - The aerial shows both tower roofs on the east side of Juniper St, with pools on the podium between them.
- **What is already drawn:** podium w1300600863 at 31.5 m, which is correct for 8 levels. Nothing to suppress; add the two tower parts on top of it.

### Massing and roof
- Two **slim, near-square shafts** rising from an 8-storey podium. The podium runs the full block along Juniper St.
- Each shaft has **small notches and steps at the corners**, where balconies are recessed, so the silhouettes are slightly jagged.
- The north tower's top steps in two heights. Both towers have **tan-brown mechanical penthouse boxes** on flat roofs.
- **Podium:** a cream precast slab along the Juniper St frontage. Its roof carries amenity terraces with turf, pergolas and planters.
- **Lower tower levels:** parking, with the grid infilled by grey-brown louvre panels.

### Materials and colours (from both Commons photos)
| Material | Hex |
|---|---|
| Bronze-brown metal panel (tower frame), sunlit | `#7E4C36`, `#8E5A42` |
| Bronze-brown, shade | `#5E3A2B` |
| Glass (teal-green, distinctive) | `#3F7C7A`, `#5A9894` |
| Podium precast (cream/buff) | `#D3C6AC`, `#C4B497` |
| Garage louvre infill | `#5F5650` |
| Rooftop penthouse | `#9A6E50` |

### Openings
- A regular **punched grid**: per floor, pairs of teal windows set in a brown frame, with thin brown spandrels.
- Corner balconies with dark rails.
- Podium: a regular grid of dark punched windows; glazed storefront at the base on Juniper St.

### Signage
None seen.

### Surroundings
- **Juniper St** is a one-way avenue with a line of street trees on the west side of the building.
- 1075 Peachtree (glass, 157 m) is directly west across the street, and the Loews Hotel is to the SW.
- To the east are low houses on Dickson Pl and 11th St; Piedmont Park is beyond.

### Signature features
1. A **pair of brown towers with teal glass**, the only brown/teal high-rises in this part of Midtown.
2. The north tower is taller (122 m vs 116 m).
3. Jagged corners where the balconies are recessed.
4. Cream podium slab along Juniper St, with green roof terraces between the towers.
5. Tan penthouse boxes on top.

### Viewpoints
| Spot | lat/lon | x,z | Eye | Heading | Distance | Photo match |
|---|---|---|---|---|---|---|
| Tech Green | 33.77466,-84.39733 | 0,0 | 1.7 m | 55 deg | 1.74 km | none |
| 10th St & Spring St | 33.7815,-84.3889 | 780,-756 | 1.7 m | 66 deg (north tower), 72 deg (south tower) | about 700 m | none |
| 5th St & Spring St, Tech Square | 33.7769,-84.3889 | 780,-248 | 1.7 m | 39 deg | 1.0 km | none |

Both photos are drone views.

### Night
Warm window grid. *Inferred*: no crown lighting was seen.

### Photos viewed
| Source | Local copy | What it showed |
|---|---|---|
| https://commons.wikimedia.org/wiki/File:AMSPJuniper2506-0652.jpg (AtlChampion, 2025-06-14, CC BY-SA 4.0) | `refs/new_towers/my_juniper_commons.jpg` | Drone view from the north looking south along Juniper St. The Juniper is in front and the Reserve behind. Brown grid and teal glass; cream podium with roof terraces; louvred garage levels; 1075 Peachtree's glass at the right. |
| https://commons.wikimedia.org/wiki/File:AMSPTheReserve2506-0676.jpg (AtlChampion, 2025-06-14) | `refs/new_towers/reserve_juniper.jpg` | View from the south looking north. The Reserve is in front with its penthouse box; the north tower behind; cream podium along the street; louvred lower floors. This copy was already in the folder from an earlier run. I opened it, and its aspect ratio matches the Commons file. |
| Aerial, Esri World Imagery z18 | `refs/new_towers/my_aer_juniper.jpg` | Two roofs with pools on the podium, east of Juniper St. |

### Inferred / open questions
- Height of the penthouses above the roof.
- The tower footprint inside the podium. Use the OSM parts.

---

## Signia by Hilton Atlanta

- **Identity:** Signia by Hilton Atlanta Georgia World Congress Center, 159 Northside Dr NW.
  - Architect: Gensler. Completed 2024 (opened about January 2024); about 976 rooms.
  - It is the GWCC's convention headquarters hotel, between GWCC Building C and the Home Depot Backyard, next to Mercedes-Benz Stadium.
- **OSM ids** (none is in world.json):
  - Tower: **w1522306587** (building=yes). Bbox x -367..-279, z 1774..1796, so an **88 x 22 m E-W slab**.
  - Lower south part / pool wing: **w1522306588** (x -334..-269, z 1774..1822).
  - Four-storey podium "Nest on Four" bar: **w1296688357** (x -341..-248, z 1697..1774, 6595 m²).
  - Spa wing: **w1297138050** (x -367..-341, z 1697..1775).
  - Connector part: **w1019876938** (x -241..-204, z 1743..1774).
  - The hotel itself is POI node n12050955822.
- **Location:** tower centre 33.75852, -84.40095 → **x -335, z 1785**. That is 1.82 km from Tech Green, bearing 191 deg.
- **What is already drawn:** nothing within 300 m in world.json (the outer ring holds no buildings there; GWCC is also absent). Nothing to suppress.
- **Size:** there are three published figures.
  | Source | Height | Floors |
  |---|---|---|
  | CTBUH Skyscraper Center, architectural | **130.8 m** (429 ft) | 37 |
  | CTBUH news item at topping-off | 138.1 m (453 ft) | |
  | Wikipedia list | 141 m (463 ft) | 40 |

  The brief's "42 floors" is not supported by any source I read. Recommendation: **main roof about 131 m, top of the screen parapet/crown about 138 m**. OSM height: none.

### Massing and roof
- A **pure rectangular slab**: about 88 m long E-W and 22 m deep, with crisp corners.
- Each long face has a shallow **inset vertical panel** running most of the height. The top 2-3 floors form a **glass screen crown** extending slightly above the roof (photos ASigniaDT, GWCCA).
- The tower sits on a **glass podium about 4 storeys high (about 20 m)**. Its roof is an amenity deck with a pool, cabanas and the "Nest on Four" bar, under a thin white flat canopy roof.
- Roof: flat, hidden behind the crown screen.

### Materials and colours
| Material | Hex |
|---|---|
| Reflective blue glass, sky-lit | `#6E93B4`, `#86A9C6` |
| Glass in shade | `#36536E` |
| Thin vertical mullion fins (silver/white) | `#C9D2D8`. Read as fine pinstripes, not bold fins. |
| Podium glass | `#7F9DB0` |
| Podium white metal canopies and soffits | `#E1E4E5` |
| Podium base grey | `#9FA6AA` |
| Green wall at the base | `#5E7F3A` |

### Openings
- Full curtain wall; floor lines are faint.
- **Dense vertical pinstripe mullions** about every 1.5 m give a fine vertical grain.
- Podium: tall glazed lobby, with a planted green wall at the west entry carrying the hotel logo.

### Signage
- **"Signia by Hilton"**: a white script "Signia" over a small "by" and a serif "Hilton". It sits at the top of the long face near the east end, inside the crown band.
  - Seen on the south face in photo GWCCA (camera SW, above the Backyard) and in photo ASigniaDT.
  - Whether the north face (toward campus) carries the same sign is not confirmed.
- "Signia by Hilton" also appears on the green wall at the podium base (photo "Signia Hotel Atlanta").

### Surroundings
- The Home Depot Backyard lawn (w25312496) is to the south.
- GWCC Building C (w536745670) is to the north.
- Northside Dr is to the west; Mercedes-Benz Stadium is to the SE.

### Signature features
1. Tall, sheer **blue mirror slab**, edge-on from campus. From the north it reads narrow (22 m wide) and very tall. It is the tallest thing in the GWCC/stadium cluster.
2. Fine vertical pinstripes.
3. Glass crown band with the white "Signia by Hilton" script near the top.
4. Low glass podium with a white canopy roof deck.
5. Inset vertical panel on the long faces.

### Viewpoints
| Spot | lat/lon | x,z | Eye | Heading | Distance | Photo match |
|---|---|---|---|---|---|---|
| Tech Green | 33.77466,-84.39733 | 0,0 | 1.7 m | 191 deg | 1.82 km | none |
| Northside Dr & North Ave | 33.7714,-84.4030 | -525,360 | 1.7 m | 172 deg | 1.44 km | none |

From these spots you see the narrow east-west end (north face) almost square-on. All photos are drone views.

### Night
- The sign is lit white at the crown. *Inferred*: standard for Signia, not seen in a night photo.
- Hotel windows warm; the podium is glowing glass.

### Photos viewed
All three copies were already in the folder from an earlier run. I opened each one, and each matches its Commons file's aspect ratio.

| Source | Local copy | What it showed |
|---|---|---|
| https://commons.wikimedia.org/wiki/File:ASigniaDT2511-0292.jpg (AtlChampion, 2024-04-28) | `refs/new_towers/signia_dt.jpg` | Complete tower: blue mirror slab, pinstripe mullions, crown band with the sign, podium pool deck. |
| https://commons.wikimedia.org/wiki/File:Signia_Hotel_GWCCA.jpg (2023-10-22) | `refs/new_towers/signia_gwcca.jpg` | From the SW with the downtown skyline. Shows the slab proportions, the sign on the long face, the Backyard lawn and the podium. The site was still under construction. |
| https://commons.wikimedia.org/wiki/File:Signia_Hotel_Atlanta.jpg (2023-12-31) | `refs/new_towers/signia_hotel_atlanta.jpg` | Close drone view: sign; glass podium with white canopies; green wall logo at the entry; lawn court. |
| Aerial, Esri z18 | `refs/new_towers/my_aer_signia.jpg` | Thin E-W slab roof; podium deck with pool to the south; long NW shadow. |

### Inferred / open questions
- Which height figure is correct (131 / 138 / 141 m).
- Whether there is a sign on the north face.
- The podium height: about 20 m, *inferred* from the "Nest on Four" name.

---

## Cosm Atlanta (Centennial Yards)

- **Identity:** Cosm Atlanta, 85 Centennial Olympic Park Dr NW, in the Centennial Yards Entertainment District (the former Gulch).
  - Architect: Gensler. Topped out about September 2025.
  - Private preview 5 June 2026; public opening 10 June 2026.
  - A 70,000 sq ft, three-level venue around an **87 ft (26.5 m) diameter 12K LED dome**, with "The Hall" sports bar and "The Deck" rooftop.
- **OSM id:** **w1522475630** (building=yes, unnamed).
  - Identified by matching the aerial: the white-roofed box that Urbanize's September 2025 construction photo arrows as Cosm.
  - Its centre is about 33.75594, -84.39642 → **x 84, z 2070**. That is 2.07 km from Tech Green, bearing 178 deg.
  - The brief's x 30, z 2115 is about 70 m off.
- **Not Cosm:**
  - w1522475631 (x 37, z 2102) is the neighbouring Entertainment District building.
  - w1524352298 and w1524352299 are `building=construction` further south.
  - w1458176290 is the `landuse=construction` area "Centennial Yards".
  - None of these is in world.json. Nothing to suppress.
- **Size:** footprint about **2500 m²**, a rotated rectangle of roughly 50 x 50 m inside a 62 x 76 m bbox. That matches 70,000 sq ft over 3 levels.
  - Height: lower block about 14 m to the Deck canopy; upper dome box about **22-26 m** above plaza level. *Inferred* from the render and the dome diameter, with no published height.
  - It stands on the elevated Centennial Yards deck over the rail lines, roughly level with the State Farm Arena forecourt.
  - OSM height: none.

### Massing and roof
From the Urbanize/Centennial Yards rendering of September 2026 (a render, not a photo):
- **Two tiers.**
  - **Lower:** a wide dark box with a big **sweeping, rounded cantilevered canopy** shading "The Deck" rooftop.
  - **Upper:** a squat **blue-grey box** that encloses the dome. Its roof is drawn with concentric rings. **No exposed hemisphere.**
- The ground floor is a glass storefront under a dark sign band.
- In the aerial the roof is a white membrane, so treat roofs as light.

### Materials and colours
| Material | Hex |
|---|---|
| Dark charcoal vertically ribbed metal panel (main walls, from the night photo) | `#34383C`, `#2A2D31` |
| Canopy soffit, warm wood | `#B98556` |
| Canopy top / upper box (render) | `#4E5965`, `#5D6874` |
| Roof membrane (aerial) | `#E4E4DF` |
| Storefront glass | `#3E4F5C` |
| Plaza brick pavers | `#9C5B45` |

Urbanize's caption calls it a "fittingly red facade", but the photo is at night under red LED light. The daytime colour is not confirmed by a photo.

### Openings
- Full-height glass storefronts at plaza level along the "social plaza" and The Irish Exit side.
- Otherwise a mostly blank ribbed box.

### Signage
- **"Cosm"**: a red-lit logo (a stacked "C" mark plus the wordmark) on the charcoal ribbed wall above the storefront, facing the plaza and The Irish Exit (night photo).
- The render also shows "cosm" in white on the dark band of the north frontage toward State Farm Arena.

### Surroundings
- State Farm Arena is about 100 m north, across the elevated road.
- The Centennial Yards social plaza has red brick pavers, planters, string-lit trees and red benches.
- Neighbours: The Irish Exit and Shake Shack buildings, and Hotel Phoenix (a glass tower).
- The Gulch rail cut is to the west.

### Signature features (reads only from nearby; from campus it is hidden behind the arena and GWCC)
1. Low dark box with a big rounded canopy.
2. Red LED lines along the canopy edge at night.
3. Red "Cosm" sign.
4. Upper blue-grey dome box.

### Viewpoints
| Spot | lat/lon | x,z | Eye | Heading | Distance | Photo match |
|---|---|---|---|---|---|---|
| Northside Dr & North Ave | 33.7714,-84.4030 | -525,360 | 1.7 m | 160 deg | 1.82 km | none; likely blocked |
| Social plaza | about 33.7562,-84.3960 | 120,2050 | 1.7 m | about 220 deg | near view | matches `my_cosm_3.jpg` (*inferred* position) |

### Night
- **Red LED strip lines** along the canopy soffit edge.
- Red "Cosm" sign.
- The plaza is washed red.
- Glowing storefronts.

### Photos viewed
| Source | Local copy | What it showed |
|---|---|---|
| https://atlanta.urbanize.city/sites/default/files/styles/1140w/public/2026-10/Cosm%20Centennial%20Yards%203_0.jpg | `refs/new_towers/my_cosm_3.jpg` | Night exterior: charcoal ribbed facade, red "Cosm" sign, wood canopy soffit with red LED lines, brick plaza, The Irish Exit at the right. |
| https://atlanta.urbanize.city/.../2026-10/Cosm%20Centennial%20Yards%2012_0.jpg | `refs/new_towers/my_cosm_12.jpg` | Interior: the LED dome and seating tiers. |
| https://atlanta.urbanize.city/.../2026-06/Cosm%20The%20Dome%20Ground%20Floor.jpg | `refs/new_towers/my_cosm_frontage.jpg` | Interior dome showing an NBA game. It is **not** the frontage, despite the file name. |
| https://atlanta.urbanize.city/.../2025-09/Cosm%20Centennial%20Yards%203.png | `refs/new_towers/my_cosm_render3.jpg` | Render of The Deck: dark curved canopy with a gold LED rim, the dome-top cladding behind, Signia in the distance. |
| https://atlanta.urbanize.city/.../2025-09/Centennial%20Yards%20September%202025%20lead_0.jpg | `refs/new_towers/my_cy_lead_2025_09.jpg` | Construction drone view: an arrow on the white-roofed Cosm box, with Signia and MBS behind it. Used to identify w1522475630. |
| https://atlanta.urbanize.city/.../2026-09/Centennial%20Yards%20Entertainment%20District.jpg | `refs/new_towers/my_cy_entdistrict_2026_09.jpg` | Rendered overview: the two-tier Cosm box with signage, State Farm Arena in the foreground. |
| https://atlanta.urbanize.city/.../2026-10/Cosm%20Centennial%20Yards%20Live%20Nation%20_0.jpg | `refs/new_towers/my_cosm_livenation.jpg` | Night view of the neighbouring Live Nation venue facade. Not Cosm. |
| https://atlanta.urbanize.city/.../2026-06/20%20Centennial%20Yards%20June%207%202026%20.jpg | `refs/new_towers/my_cy_june7_20.jpg` | District street in June 2026: The Irish Exit building, Hotel Phoenix glass tower, and a dark building with LED billboards. Whether that dark building is Cosm is unconfirmed. |
| Aerial, Esri z18 | `refs/new_towers/my_aer_cosm.jpg` | The white-roof box under construction south of State Farm Arena. |

Pages read:
- https://atlanta.urbanize.city/post/photos-cosm-downtown-atl-IT-centennial-yards-creepy-tour
- https://atlanta.urbanize.city/post/cosm-downtown-centennial-yards-new-visuals-emerge-dome
- https://atlanta.urbanize.city/post/centennial-yards-cosm-pop-up-world-cup-district-photos-today
- https://atlanta.urbanize.city/post/centennial-yards-fanatics-lands-flagship-entertainment-district-growth

### Inferred / open questions
- Daytime facade colour: no daylight exterior photo was found.
- Exact height.
- Whether the dome box is visible above the lower block from the street.
- From campus it is probably hidden. Low priority.

---

## Model table

| Name | OSM ids | Height m (OSM vs real) | One-line look |
|---|---|---|---|
| Stella at Star Metals | w1209228407 (replace the hidden construction area with a building on its ring) | none vs about 70 roof, 74 top (*inferred*) | 22-storey L slab: orange-copper frame grid on dark teal glass, rounded stepped green-terraced east corner, dark bronze crown, dark louvred podium |
| The Juniper (north tower) | w1436985550 on podium w1300600863 | none (37 lv) vs 121.9 (+ about 4 penthouse) | Slim brown metal grid tower with teal glass, jagged balcony corners, tan penthouse |
| The Reserve at Juniper (south tower) | w1436985551 on podium w1300600863 | none (34 lv) vs 115.8 (+ about 4 penthouse) | Twin of the north tower, slightly shorter |
| 1081 Juniper podium | w1300600863 (already in world.json) | 31.5 vs about 30 (OK) | Cream precast 8-storey block along Juniper St, roof terraces |
| Signia by Hilton Atlanta | w1522306587 (tower), w1522306588, w1296688357 (podium), w1297138050, w1019876938 | none vs 131 roof, 138 crown (sources say 131-141) | 88 x 22 m blue mirror slab with fine silver pinstripes, glass crown with white "Signia by Hilton" script, glass podium about 20 m with a white canopy deck |
| Cosm Atlanta | w1522475630 | none vs about 14 lower block, about 22-26 top (*inferred*) | Low dark ribbed box with a rounded wood-soffit canopy and red LED lines, blue-grey upper box enclosing the dome, red "Cosm" sign; light roof |
