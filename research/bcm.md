# BCM site / 740 Techwood (research, 2 Dec 2026)

Scope: the new Baptist Collegiate Ministry building, marketed as "740 Techwood", at the SW corner of Techwood Drive and
Fourth Street NW. The game currently draws it in `src/landmarks/frat_row.js` (`run('bcm')`, `BCM`, `BCM_FENCE`) as a
fenced empty lot on OSM way 42706818.

**Key finding for "up to date":** an empty fenced lot is out of date by December 2026. The timeline below shows a
tower crane on site since January 2026 and a developer target of construction completion in March 2027. By now the
five-storey building is almost certainly at full height and enclosed, with exterior finishes nearly done. **No ground
photo from after February 2026 was found.** The current state is inferred from the schedule (details below). The
finished look comes from the developer's renderings, not from photos.

## Timeline (sourced)

| Date | Event | Source |
|---|---|---|
| Nov 2024 | City rezoning approved; 5 storeys, 55 units, 64,000 sq ft, half-acre site | Urbanize Atlanta, 21 Nov 2024 |
| Apr 2025 | $18 M construction loan (Southern States Bank) | Urbanize 28 Apr 2025; REBusiness |
| 25 Aug - 5 Sep 2025 | Georgia Power temporary poles, underground conduit, "removal of overhead lines" on Techwood west side | facilities.gatech.edu, 22 Aug 2025 |
| 26-30 Sep 2025 | Old BCM building demolished (photos on Commons) | Commons "BCM at Georgia Tech demolition 1-3" |
| 8-10 Jan 2026 | Techwood closed between Bobby Dodd Way and Fourth St to install a **crane** on the BCM property (moved from 17-20 Dec 2025) | gatech.edu news, 5 Dec 2025 (updated) |
| ~2 Feb 2026 | Satellite: cleared red-clay lot, foundation/excavation work, crane parts and materials on the ground. No structure above grade yet | Esri World Imagery (identify says 2026-02-02); Wayback release 2026-11-18 still shows this capture |
| 24 Feb 2026 | GT: "set to rise in the footprint of the original building", target Fall 2027 | news.gatech.edu |
| Mar-Jun 2026 | Developer site: "Construction completion in March 2027. Opening summer 2027." | 740techwood.com |
| 24 Jun 2026 | "Under-construction", GC = True North Companies; broke ground summer 2025 | Urbanize Atlanta |
| Jul 2026 | Leasing open (95 beds); completion "ahead of the 2027-2028 academic year" | REBusinessOnline 6 Jul; WSB 5 Jul; Rough Draft 11 Jul |
| Sep 2026 | GT milestones page: "In Progress", target Fall 2027 | facilities.gatech.edu 2026-09 |

---

## 740 Techwood (new Baptist Collegiate Ministry building)

### Identity
- Official/marketing name: **740 Techwood**. Students will keep calling the ministry "the BCM". Address 740 Techwood Dr NW.
- Developer CCI Real Estate with the Georgia Baptist Mission Board. General contractor True North Companies. Architect
  **not found** (no source names one; renderings are credited to CCI Real Estate).
- Program: 55 furnished units (studio, 1 BR and 2 BR, 95 beds), 12,000 sq ft of street-level student/ministry community
  space, a Three Tree Coffee Roasters cafe, lounges, and an "outdoor private courtyard with a fire pit". Interior
  corridors only. No parking on site (residents use a garage on Fourth St).
- Year: under construction 2025-27; opens summer/fall 2027. Not a Georgia Tech project.
- OSM: **way 42706818** (`landuse=construction`, `construction=apartments`, `note=BCM was demolished; new construction
  on apartments`, gatech:BLDG_NUM 339). It has no `building` tag, so world.json has no building entry. The game's `BCM`
  array is this ring.
- Lot centroid: 33.774910, -84.392235 -> local x 471.4, z -27.7.
- Lot ring (lat, lon -> x, z):
  - NW corner on Fourth St 33.775151,-84.392213 -> 473.5,-54.3
  - 33.775118,-84.392173 -> 477.2,-50.7
  - NE chamfer at Techwood/Fourth 33.775066,-84.392057 -> 487.9,-44.9
  - SE on Techwood 33.774595,-84.392065 -> 487.2,7.2
  - SW 33.774600,-84.392456 -> 451.0,6.7
  - W 33.774933,-84.392448 -> 451.7,-30.2
  - Lot area 1,872 m² (sources say "half acre" = 2,020 m²).
- Edges: Techwood frontage 52 m (x ≈ 487.5, bearing 181°), south edge 36 m, west edge 37 m, diagonal NW edge 32 m
  parallel to Fourth St (bearing 42°), and a short 12 m chamfer at the corner. Techwood centreline runs at x ≈ 496.
  Fourth St meets Techwood at about z -53, then runs SW along the lot's diagonal edge.

### Size
- 5 storeys (all sources). 64,000 sq ft gross works out to about 1,190 m² per floor.
- Height is **inferred** from the rendering, scaled by its people and floor rhythm. No height is published.
  - Ground floor about 4.0 m; floors 2-5 about 3.15 m (9 ft ceilings).
  - **Main roof coping about 17.5 m.**
  - **Corner tower cornice about 19.5 m** (the tower's top cornice sits about 2 m above the bar's coping).
  - Allow ±1 m on both.
- OSM height: none (construction landuse, no building). world.json: none. The game shows only a fence, about 1.8 m high.
- Footprint (**inferred**): a 1,150-1,250 m² double-loaded bar along Techwood, about 20-22 m deep and about 52 m long
  (x ≈ 465-486, z ≈ -48 to 5). The corner tower is at the north end, facing the Fourth St / Techwood chamfer. The
  courtyard is the leftover strip on the west side of the lot (x ≈ 451-464).
- Structure: Urbanize's project database lists "Construction Type: Type 3, 4 & 5" and "Podium: No". That points to
  light wood frame (Type III/V) on a slab-on-grade, not a concrete podium. Supporting signs: white vinyl-style
  single-hung windows in the interior renderings, and a 5-storey, $18 M budget. The structure type is **inferred**
  (no framing photo seen).

### Massing and roof (from renderings)
- **Long bar** along Techwood with a flat roof and a thin, light-grey projecting coping (about 0.5-0.6 m overhang)
  running the full length. Its south end is a plain gable wall (**inferred**; the renders crop it).
- **Corner tower** at the NE (Techwood x Fourth) corner. It projects about 1 m forward of the bar, rises about 2 m
  higher and has a deeper flat cornice slab (about 1 m overhang). Each face carries its own cornice.
  - Narrow face on Techwood: 1 window bay.
  - Broad face toward the intersection/Fourth St: 2 wide bays, roughly 9-10 m.
- Right of the tower, a slightly lower **side bay** in grey panel with a dark top storey, and its own smaller cornice.
  This begins the Fourth St facade.
- Roof: flat membrane, light grey (**inferred**). Expect small rooftop condensers (**inferred**, none rendered).

### Materials and colours (hex sampled from renderings; finishes not yet photographed)
- Brick, ground floor all round plus the corner tower floors 1-4: **#9C4A36**, #B05A42, #7E3A2B (mortar #C9BBA8)
- Bar floors 2-4, smooth fibre-cement panel with fine reveals, warm light grey: **#CFCBC2**, #DAD6CD, #BDB9B0
- Top storey of the bar and the side bay, dark vertical board-and-batten: **#3E4147**, #4C5057, #2F3237
- Tower top storey, panel in a cooler mid grey: **#B7B6B0**, #A9A8A2
- Coping/cornice soffits and fascia, light grey metal: **#C8C7C1**, #DCDAD3
- Window frames, dark bronze/black: **#2C2E32**. Glass reads blue-grey: #6F8594, #8DA2B2
- Cast-stone sills/headers in the brick and a soldier-course band over the ground floor: **#D2CBBD**
- Entrance canopies, dark grey metal: **#34363B**

### Openings
- Bar, floors 2-5: regular grid of single punched windows, each a pair of single-hungs reading as 4 panes. About
  1.2 m wide × 1.6 m tall at about 4.0-4.3 m centres, with roughly 11-13 bays along Techwood. They sit flush in the
  panel with no surrounds.
- Tower: larger 4-pane (2×2) windows, about 2.2 m wide × 1.9 m, 2 per floor on the broad face and 1 per floor on the
  narrow face. In the brick floors they have light cast-stone heads and sills. The top storey sits in grey panel.
- Ground floor: full-height dark aluminium storefront glazing between brick piers, about 6-8 bays along Techwood (the
  cafe and ministry space).
  - Two small flat canopies over secondary doors on the bar.
  - One long thin canopy (about 0.3 m thick, about 1.5 m deep) across the tower base. It wraps the corner over the
    main entrance on the broad face.
- The ground-floor slab sits about at sidewalk level. A grass strip (about 2-3 m) separates the sidewalk from the
  facade, with street trees.

### Signage
- Finished design: none designed yet. The 2024 rendering only shows placeholder letters "SIGN" over the canopy.
- Seen in September 2025 (ground photo, demo1):
  - Black fence scrim with sponsor logos: CCI REAL ESTATE, Georgia Baptist Mission Board, TRUE NORTH, Southern States Bank.
  - Small post signs "BCM / RESERVED PARKING".
  - A red/white "DANGER / DO NOT ENTER" sign on the fence.
- Game (plain lettering only):
  - Plain black scrim with no logos, or the plain text "740 TECHWOOD" in white sans-serif on the scrim.
  - Optionally small "DANGER - DO NOT ENTER" and "HARD HAT AREA" panels.
  - Do not reproduce company logos.

### Surroundings
- Techwood sidewalk: concrete panels with red-brick paver banding/borders and a brick paver strip at the curb, about
  4-5 m wide (old_bldg, demo1). There is a kerbside parking lane on the west side of Techwood.
- During construction (Sep 2025): about 1.8 m galvanized chain-link temporary fence panels on concrete feet along the
  back of the sidewalk, with black scrim on part of the run. Orange/white water-filled barriers ("Custom Fence of
  Atlanta") were placed in the parking lane during demolition. Those are probably gone now (**inferred**).
- Overhead lines: Georgia Power undergrounded the Techwood west-side lines in September 2025. Poles were still
  standing on 26 Sep 2025. For December 2026 the overhead lines are probably gone (**inferred**); keep at most bare
  poles.
- Neighbours:
  - Brick frat/fellowship houses with grey shingle roofs to the south (WCF, w42706800) and west (Chi Psi, w42706815).
  - An asphalt parking lot/alley on the west side.
  - Across Techwood: the Fourth Street residence halls (Hayes/Gray, Stein/Goldin, Matheson).
  - A large oak canopy north-west of the lot (demo1/demo2).
- Ground: red Georgia clay across the lot (satellite, Feb 2026).

### Signature features ranked (20-200 m)
1. Five-storey bar along Techwood, far taller than the 2-3 storey frat houses around it. It is the new tallest thing
   on this block.
2. Red-brick corner tower at Techwood x Fourth with a heavy flat cornice, 2 m above the rest.
3. Three-tier colour banding on the bar: brick base / light-grey panel floors 2-4 / dark board-and-batten top storey.
4. Thin light-grey projecting coping line along the whole roof.
5. Regular punched-window grid. Bigger 2×2 windows in the tower.
6. Ground-floor storefront glass with a long dark canopy at the corner.
7. While under construction: the chain-link fence with black scrim along the Techwood sidewalk, and wrapped/unfinished
   ground-floor storefronts.

### Viewpoints (eye 1.6 m)
1. NE corner of Techwood x Fourth, looking SW across the intersection.
   - 33.77525, -84.39190 -> x 502.4, z -65.2; heading about 215°.
   - Matches the final renderings (hdrvid.jpg, r2026_new.png, roughdraft.png, shot0325.png, rebiz.jpg).
2. East sidewalk of Techwood opposite mid-lot, looking W.
   - 33.77485, -84.39200 -> x 493.2, z -21.0; heading about 285°.
   - Matches demo1.jpg/demo3.jpg (Sep 2025 demolition).
3. West sidewalk of Techwood just north of the lot, looking S down Techwood.
   - 33.77518, -84.39208 -> x 485.8, z -57.5; heading about 180°.
   - Matches old_bldg.png (Google Street View of the old building, via Urbanize) and r2024_front.png (2024 rendering,
     similar angle).
4. Parking lot/alley west of the lot, looking E.
   - 33.77490, -84.39265 -> x 433.0, z -26.5; heading about 90°.
   - Matches demo2.jpg. The Tech Square/CODA skyline shows above the site, with a GT-logo glass tower in the background.

### Night
- Under construction (**inferred**): dark, with perhaps a few temporary LED floods on poles and a red aviation light
  if the tower crane is still up.
- Finished (renderings): warm storefront glow at the ground floor (cafe/lounge), warm unit windows above, and
  downlights in the canopy soffit. No illuminated signage is designed.

### Recommendation for the game (December 2026 state, inferred)
Replace the empty lot with the building at its final height and massing in its final cladding colours. Show it as
"nearly finished":
- Ground-floor storefronts dark or boarded (#2A2C30 glass or plywood #C9A877).
- The Techwood fence with black scrim kept at the back of the sidewalk.
- No landscaping yet: bare clay/mulch strip instead of grass.
- Optionally a construction hoist or mast-climber on the Techwood face.
- **No tower crane** (likely dismantled after framing. If the art direction wants activity, a crane is plausible only
  until about autumn 2026.)

An alternative with lower confidence is an open wood-frame shell. It is unlikely, given March 2027 completion.

### Photos viewed (all opened with Read)
- https://atlanta.urbanize.city/sites/default/files/styles/950w/public/2026-06/740%20Techwood%20new%20rendering.png -
  r2026_new.png - final rendering (Jun 2026) from the NE across the intersection:
  - brick corner tower with a heavy cornice;
  - long bar with brick base, light-grey panel floors 2-4 and a dark board-and-batten top;
  - storefront ground floor and the corner canopy.
- https://irp.cdn-website.com/f15a99ef/dms3rep/multi/opt/0Nhbk9SlRH2OvdUB6pQD_Tech%2BSite%2BHeader%2BVideo.v2.0000000-1920w.jpg
  - hdrvid.jpg - the same rendering at higher resolution (developer site video poster). Used for window counts, floor
  heights and colours.
- https://irp.cdn-website.com/f15a99ef/dms3rep/multi/opt/V1WL1YOASaOjy1UZ0x75_vid2.v2.0000000-1920w.jpg - vid2.jpg -
  the same view, wider, with a bench and brick-banded crosswalk in the foreground.
- https://irp.cdn-website.com/f15a99ef/dms3rep/multi/opt/Screenshot+2026-03-25+at+2.20.22-PM-640w.png - shot0325.png -
  the same rendering crop (developer site, Mar 2026).
- https://rebusinessonline.com/wp-content/uploads/2026/07/740-Techwood_Georgia-Tech.jpg - rebiz.jpg - the same
  rendering, small.
- https://i0.wp.com/roughdraftatlanta.com/wp-content/uploads/2026/07/Screenshot-2026-07-07-at-8.16.16-AM.png -
  roughdraft.png - the same rendering, larger crop.
- https://atlanta.urbanize.city/sites/default/files/styles/950w/public/2024-11/740%20Techwood%20Drive%20Georgia%20Tech.png
  - r2024_front.png - the 2024 rendering looking S along Techwood, with the same massing and "SIGN" placeholders.
- https://atlanta.urbanize.city/sites/default/files/styles/2018_article_image_1140x538/public/background/2024-11/lead%20740%20Techwood%20Drive%20Georgia%20Tech.png
  - r2024_lead.png - crop of the 2024 rendering: the corner tower base, canopy with "SIGN" letters, and storefront doors.
- https://atlanta.urbanize.city/sites/default/files/styles/950w/public/2024-11/740%20Techwood%20Drive%20Georgia%20Tech%20today.png
  - old_bldg.png - Street View (pre-2025) of the old 1960s/70s BCM:
  - white concrete, single storey with deep overhangs;
  - "BCM" panel sign;
  - brick-banded sidewalk and hedge.
- https://atlanta.urbanize.city/sites/default/files/styles/950w/public/2024-11/site%20740%20Techwood%20Drive%20Georgia%20Tech.png
  - site2024.png - Google 3D aerial (pre-construction) with a pin on the lot. Shows the context relative to Bobby Dodd
  Stadium, Fourth St and I-75/85.
- https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/BCM_at_Georgia_Tech_demolition_1.jpg/1280px-BCM_at_Georgia_Tech_demolition_1.jpg
  - demo1.jpg - 26 Sep 2025, from Techwood looking W:
  - excavator demolishing the old building;
  - chain-link fence with black sponsor scrim;
  - BCM reserved-parking signs;
  - wood utility poles and overhead lines.
- https://upload.wikimedia.org/wikipedia/commons/thumb/7/78/BCM_at_Georgia_Tech_demolition_2.jpg/1280px-BCM_at_Georgia_Tech_demolition_2.jpg
  - demo2.jpg - 26 Sep 2025, from the back alley looking E:
  - demolition rubble and gravel lot;
  - the old building's GT/Buzz mural wall;
  - Tech Square towers behind.
- https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/BCM_at_Georgia_Tech_demolition_3.jpg/1280px-BCM_at_Georgia_Tech_demolition_3.jpg
  - demo3.jpg - 30 Sep 2025, from Techwood: the building nearly gone, with chain-link fencing and orange/white
  water-filled barriers in the parking lane.
- https://wayback.maptiles.arcgis.com/.../tile/3692/19/{209830-209832}/{139237-139239} - wb_2026-11-18_mosaic.jpg and
  wb_crop.jpg - Esri Wayback release 2026-11-18. Winter capture, almost certainly 2 Feb 2026:
  - cleared red-clay lot with excavation;
  - a dark strip along the Techwood edge (scrim fence or shoring, unclear);
  - red/orange crane parts and materials on the ground;
  - no structure above grade.
- https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?... - sat.jpg - an older
  summer capture with the old building (pyramid skylights) still standing. Not current, despite what the identify
  date says.
- Interior and other renderings (cam2.jpg kitchen, cam5.jpg bedroom, cam3.jpg living room, shot0326.png living room,
  fpG1.png studio floor plan). Interiors only; the bedroom window shows white double-hung units.
- Downloaded but **not opened**: r2026_amenity.jpg (amenity interior).

### Inferred / Open questions
- **Actual December 2026 state.** No dated ground photo after Sep 2025 and no satellite after Feb 2026 was found.
  Instagram @740techwood or GT Infrastructure & Sustainability on LinkedIn may have progress shots. Is the tower crane
  still up? Is the brick finished?
- Exact footprint shape, courtyard position and the south/west elevations: no site plan found.
- Exact heights: rendering-scaled only.
- Architect: unknown.
- Whether the BCM ministry keeps any signage on the building: unknown.

---

## Model list

| name | OSM ids | height m (OSM vs real) | one-line look |
|---|---|---|---|
| 740 Techwood (new BCM), main bar | w42706818 (lot; landuse=construction, no building) | none vs ~17.5 (inferred) | 5-storey flat-roof bar on Techwood: brick ground floor, light-grey panel floors 2-4, dark board-and-batten top, thin grey coping, punched-window grid |
| 740 Techwood corner tower | w42706818 (same lot, NE corner) | none vs ~19.5 (inferred) | red-brick tower at Techwood x Fourth, grey-panel top storey, deep flat cornice, big 2×2 windows, dark canopy over corner entrance |
| BCM construction fence | w42706818 outline (existing BCM_FENCE) | none vs ~1.8 | galvanized chain-link panels with black scrim along the Techwood sidewalk; plain "740 TECHWOOD" text only, no logos |
