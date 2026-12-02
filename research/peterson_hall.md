# Bud and Val Peterson Residence Hall: reference research

Researched 2026-12-02. The building opened in August 2026, with a ribbon-cutting on 13 Aug 2026 and move-in from 15 Aug. OSM still does not map it: an Overpass query on 2026-12-02 found only the construction landuse polygon w1451249433, and no building way within 200 m. The footprint below comes from Esri World Imagery, georeferenced at zoom 19, cross-checked with the official floor plans. That imagery is from winter 2025-26 and shows the structure topped out.

**Big correction: this is not a brick building.** It is clad in charcoal and grey metal panels with weathering-steel (Corten) towers. Brick appears only as a dark base course and as paving.

## Bud and Val Peterson Residence Hall

### Identity
- **Official name:** Bud and Val Peterson Residence Hall. Housing code "PTN"; GT building number **225**, from the orange disc on the monument sign and the avservices URL `/building/225`.
- **What students call it:** "Peterson". The two wings are Peterson North and Peterson South, and housing calls them the "Bud and Val Towers". Which tower is "Bud" and which is "Val" is unconfirmed; see Open questions.
- **Previous names:** "Curran Street Residence Hall" during construction, and "Georgia Tech First Year Residence Hall".
- **Address:** 920 Curran St NW. The site is bounded by Northside Dr (W), 9th St (N), Curran St (E) and 8th St (S). It replaced a surface parking lot.
- **Year:** groundbreaking 5 Mar 2025, topping out Jul 2025, opened Aug 2026.
- **Design team:** design architect Mithun (Seattle), with Lord Aeck Sargent (Atlanta) as collaborating architect. Housing also credits Nelson Byrd Woltz, likely for landscape. The contractor was New South Construction.
- **Programme:** 862 beds (housing lists 860), double rooms, first-year students. Size is 191-192k sf on a 2.54-acre site. It targets LEED Gold and Passive House (EUI 23).
- **Ground floor:** communal kitchen, Peterson Market (GT's first 24/7 automated, cashierless market), e-sports, fitness room, multipurpose room, laundry and bike storage.
- **OSM ids:** w1451249433 only, tagged `landuse=construction`, `construction=apartments`, `name=Bud and Val Peterson Residence Hall`, `opening_date=2026-08-10`. That polygon covers local x -915..-814, z -652..-552, which is the whole site, not the building. There is no building way yet.
- **Location:** centre about lat 33.78007, lon -84.40673, which is local x ≈ -870, z ≈ -598.

### Size
- **Floors:** 8 storeys, from every source (GT, Mithun, Urbanize, Rough Draft). Photos agree: ground floor plus 7 upper floors on each tower.
- **Height (inferred, no published figure):**
  - Main roof about 27.5 m: a ground floor of about 4.5 m, plus 7 × 3.1 m, plus a parapet of about 1 m.
  - The highest points are the Corten tower crowns, about 1 m above the parapet: **about 28.5 m**.
  - The 1-storey link is about 5 m, with a 1.1 m glass rail on top.
- **OSM height:** none. The landuse polygon has no h. Treat the hidden construction area as wrong and replace it.
- **Footprint:** two Z-shaped (stepped) towers, North and South. Each tower is two offset bars about 13 m deep, overlapping about 14 m at an inner core. The towers are joined by a 1-storey glass link.
- **Measured roof rectangles** (local metres, from Esri z19 at 0.248 m/px):

  | Part | x range | z range | Size |
  |---|---|---|---|
  | North-West bar | -909.1 .. -866.4 | -616.0 .. -602.4 | 42.7 × 13.6 m, 8 fl |
  | North-East bar | -880.5 .. -835.3 | -628.6 .. -616.5 | 45.2 × 12.1 m, 8 fl |
  | South-East bar | -876.0 .. -830.9 | -591.8 .. -579.5 | 45.1 × 12.3 m, 8 fl |
  | South-West bar | -908.8 .. -864.9 | -581.5 .. -568.9 | 43.9 × 12.6 m, 8 fl |
  | Link + entrance (from plan) | about -875 .. -867 | about -602 .. -592 | about 8 × 10 m, 1 fl |

  - The South-East bar has open V-column porches and a double-height multipurpose room under floors 3-8.
  - The gap between the towers is about 10.6 m (z -602.4 to -591.8). It opens east to Curran St (the courtyard and front porch) and west towards Northside Dr.
  - **Accuracy:** about ±2 m. Woodruff North, measured on the same mosaic, lands within 1-3 m of its OSM footprint, w178717766 at x -880..-829, z -544..-499. Roofs lean about 2 m north in the image.
- **Plan check:** the official floor plans show the same arrangement, with north up. The N-block's west bar holds rooms 01-19 and its east bar holds rooms 30-49 plus a lounge at the inner end; the S-block is the same.
  - Floor 1: the S-block east bar is the multipurpose room S144 plus an open porch.
  - Floor 2: the S-block east bar is not drawn, so the porch and multipurpose room are double height.
  - Floors 3-8: typical floors.

### Massing and roof
- **Bars:** four flat-roofed slabs, 8 storeys each, paired into two Z-shaped towers. They step about 12 m north-south and overlap about 14 m east-west at each tower's inner junction.
- **Junction lounges:** each inner junction is a fully glazed lounge stack, one lounge per floor, wrapped by a tall Corten-clad mass.
- **Bar ends:** the outer ends of the bars have a full-height Corten "frame" on one side with a narrow full-height glazed stair slot.
- **Crowns:** the Corten masses rise slightly above the parapet and fold over the top, like a lip or cap. This reads clearly in renders and photos.
- **Roofs:** white or light grey membrane with mechanical clutter, plus PV or equipment frames, seen in the aerial. One green strip appears on the N block in the aerial, probably a temporary wrap.
- **South-East bar (front porch):** floors 1-2 are lifted on raked dark V-columns, with a warm wood soffit underneath. Behind sits the glazed multipurpose room, with the porch west of it.
- **Link:** a single-storey dark glass box carries the main entrance and has a roof terrace. The terrace has light concrete pavers, a frameless glass rail and black steel posts with festoon lights.

### Materials and colours (hex, sunlit, slightly cleaned)
| Material | Hex values | Notes |
|---|---|---|
| Weathering steel (Corten) panels | `#8a5536`, `#6e4130`, `#4e2f24` (shaded) | Large rectangular plates with visible fixings and mottled rust; on tower masses, bar-end frames and crowns |
| Light grey metal panel | `#bfc1c6`, `#a9acb2` | Long facades: alternating light, mid and dark vertical panels in a staggered checker |
| Mid grey metal panel | `#8b8f96`, `#767a82` | |
| Charcoal metal panel | `#4a4e55`, `#3a3d43` | End facades are mostly large charcoal panels; recessed window strips are near-black `#26282c` |
| Curtain-wall glass (lounge stacks, stair slots) | `#3e6f9f`, `#5a87b3` | Reflective blue in sun; black mullions |
| Room windows | `#5b7f86`, `#8fb0a8` | Narrow vertical units in black frames, often showing green-tinted blinds or reflections |
| Base course: dark brick or masonry | `#3d3b3c`, `#55524f` | Ground floor of the bars, under the panels |
| V-columns, canopy steel | `#3a3a38` | Dark bronze or black |
| Porch soffit (wood) | `#b9834f`, `#9a6a40` | Warm slatted wood ceiling |
| Herringbone clay pavers (courtyard walk) | `#a06e5c`, `#b88672`, `#7c5548` | Red-brown brick |
| Concrete paving, terrace pavers | `#cdc6bc`, `#b8b2a8` | |
| Planter walls | `#c9c4ba` | Concrete, with a brick-clad bench top `#b98a70` |

Interior (seen through glass, not essential): yellow-gold glazed tile backsplash, wood-look window mullions inside the lounges, and charcoal carpets.

### Openings
- **Long facades (N and S faces of each bar):** one narrow vertical window per room, about 1.0 × 1.6 m, roughly every 3.5 m (10 rooms per side on each bar).
  - The windows sit in dark recessed vertical strips that step up and down between floors, so the light and grey panels form a staggered checker. This is the main texture.
  - Each window has a small black projecting frame or hood. This reads as the "fin" texture on the left bar in the front photo.
- **End facades (E and W faces):** mostly blank charcoal panels, with one vertical column of windows beside the Corten frame and a full-height glass stair slot.
- **Lounge stacks:** floor-to-ceiling curtain wall on all 8 floors, glowing at night.
- **Main entrance:** in the 1-storey glass link, facing east into the courtyard. Black-framed double glass doors under a white fascia sign. There is a second entry from the porch side.
- **Other entrances (from the floor-1 plan, positions approximate):** doors at the bar ends and on the S-block south side, with a flat metal canopy over the door at the S-block's east glass tower.
- **Ground floor:** the S-block east bar's double-height glazed multipurpose room is fronted by V-columns along both long faces. Elsewhere the ground floor is dark brick or panel base, with kitchen and lounge glazing facing the courtyard.

### Signage
- **Monument sign:** at the SE lawn near 8th St/Curran St. A white two-part slab, about 1.0 m wide × 2.2 m tall.
  - Exact text: GT logo in gold + "Georgia Tech" (navy), "Bud and Val Peterson Residence Hall", "920 Curran Street, NW". Then "Scan for Info", "bldginfoscan.facilities.gatech.edu" and a QR code.
  - An orange disc on the right edge with "225". Colours: white `#f2f2f0`, gold `#b3a369`, navy `#003057`, orange `#e5713a`.
- **Entrance fascia:** a white panel with dark caps, "BUD AND VAL PETERSON RESIDENCE HALL", over the main doors on the link's east face.
- **Street:** a "DO NOT ENTER" sign at the Curran/8th corner, and a blue emergency call pole on the lawn.
- **Not seen:** no lettering on the tower tops.

### Surroundings
- **East courtyard, the "front porch":** a herringbone clay-brick walk leads west from Curran St to the main door. Around it:
  - gravel areas with green-grey metal picnic tables and benches
  - hammocks hung between dark steel poles
  - festoon string lights strung between tall poles across the courtyard
  - Adirondack chairs under the porch
  - young deciduous trees (yellow in November) and low shrub and grass beds with mulch
- **South-east lawn:** a mulched native-grass lawn with the monument sign and bollard lights. Concrete planter walls with a brick bench top sit at the Curran/8th corner, where bike racks line the sidewalk.
- **Northside Dr side (west):** a low landscaped plinth or retaining wall with trees along a 6-lane trunk road; Northside's centreline is at x ≈ -934. Renders show a lawn and plantings with a small plaza at the tower gap.
- **North:** a surface lot (IPST, Visitor Area 12) and 9th St.
- **East:** Curran St (x ≈ -811), then Eighth Street Apartments (red brick, hipped grey roofs).
- **South:** 8th St (z ≈ -549), then Woodruff Residence Hall (red brick, gabled; mature oaks) and the Curran St parking deck to the SE.
- **Trees:** mature oaks are retained along the Curran St side. Newly planted street trees elsewhere.
- **Lighting:** dark bronze post-top pole lights along the walks.

### Signature features (what reads from 20-200 m)
1. Two 8-storey dark grey slab towers, each a stepped Z of two offset bars.
2. Tall rust-brown Corten masses at the junctions and bar ends, with folded crown lips above the roofline.
3. Full-height blue-glass lounge stacks and stair slots, especially bright at night.
4. The staggered light/mid/dark grey panel checker with narrow recessed windows on the long faces.
5. The raised South-East bar on raked V-columns with a warm wood soffit (the "front porch").
6. The 1-storey glass entrance link with a roof terrace and festoon lights between the towers.
7. The white GT monument sign on the SE lawn, and the herringbone brick courtyard walk with hammocks.

### Viewpoints (eye height 1.6 m)
1. **SE corner, 8th St at Curran St.**
   - EXIF lat 33.779644, lon -84.405550, giving x -760.6, z -551.1. The EXIF point may be a few tens of metres east; standing at x ≈ -800, z ≈ -553 gives the same view.
   - Heading about 295° (WNW).
   - Matches photo `c_..._2026-11-19_front.jpg`: SW bar receding left with its Corten/glass tower, the SE bar centre on V-columns, the NE bar behind to the right.
   - The construction photo from 33.779647, -84.406186 (x -829.8, z -551.5), heading about 330°, gives a similar view.
2. **Courtyard mouth, between the towers.**
   - EXIF 33.780067, -84.406478, giving x -856.8, z -597.0. Heading about 270° (W).
   - Matches `c_..._2026-11-22_courtyard.jpg`: herringbone walk, hammock, porch on the left, the link entrance and sign ahead, the glass/Corten N-tower junction on the right.
3. **SE lawn by the monument sign.**
   - EXIF 33.779836, -84.406319, giving x -842.1, z -571.5. The heading is inferred as about 330° (NNW); this EXIF point also looks a little off.
   - Matches `c_..._2026-11-21_sign.jpg` and the housing photo DSC00900: the sign in the foreground, a Corten overhang on the left, a long checker facade with hammocks below.
- **Rendering only:** the view from Northside Dr looking ENE matches Mithun render `mithun_01`, from about x -950, z -600.

### Night
- Warm interior light shows in the full-height lounge stacks and stair slots, and in the room windows.
- Festoon string lights glow over the courtyard and the link roof terrace.
- Bollard and pole lights line the walks.
- The double-height glazed multipurpose room under the porch glows.
- The monument sign probably has no internal light (inferred).

### Photos viewed
All files are in `/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/peterson_hall/`.

**Ground-level photos of the finished building (Commons, 2026-11):**
- **c_Peterson_Hall_Georgia_Tech_2026-11-19_front.jpg**
  - Source: https://commons.wikimedia.org/wiki/File:Peterson_Hall,_Georgia_Tech,_2026-11-19_front.jpg
  - Shows: the finished building from the SE in sun. Panel checker, Corten towers, glass stacks, V-columns, brick-topped planter.
- **c_Peterson_Hall_Georgia_Tech_2026-11-21_sign.jpg**
  - Source: https://commons.wikimedia.org/wiki/File:Peterson_Hall,_Georgia_Tech,_2026-11-21_sign.jpg
  - Shows: the "Val tower" bar facade, monument sign, hammocks, lawn, emergency pole, Corten overhang with rivets.
- **c_Peterson_Hall_Georgia_Tech_2026-11-22_courtyard.jpg**
  - Source: https://commons.wikimedia.org/wiki/File:Peterson_Hall,_Georgia_Tech,_2026-11-22_courtyard.jpg
  - Shows: herringbone walk, porch with V-columns and wood soffit, link entrance sign, terrace rail, festoon lights.

**Construction photo (Commons):**
- **c_Peterson_Hall_Georgia_Tech_construction_2026-05.jpg**
  - Source: https://commons.wikimedia.org/wiki/File:Peterson_Hall,_Georgia_Tech,_construction_2026-05.jpg
  - Shows: SE view in May 2026, cladding complete, white V-columns before painting, fencing.

**Official photos and plans (housing.gatech.edu):**
- **DSC00900-Edit.jpg**
  - Source: https://housing.gatech.edu/wp-content/uploads/2026/08/DSC00900-Edit-1024x683.jpg
  - Shows: monument sign, Corten mass, checker bar behind, mature oaks.
- **sign_crop.jpg**: a crop of the 2048 px version of the same photo, showing the sign text and the "225" disc.
- **DSC00872-HDR.jpg** (…/2026/08/DSC00872-HDR-1024x683.jpg): link roof terrace, glass rail and black posts, lounge curtain wall, light/grey checker facade, Woodruff Hall roofs beyond.
- **DSC00937-HDR.jpg**: ground-floor kitchen lounge with glass wall to the courtyard (interior).
- **DSC00711-HDR-1.jpg**: upper-floor corner lounge with a view SE to the downtown skyline (interior).
- **DSC00981-HDR.jpg, DSC01000-HDR.jpg**: double room with one window (interior).
- **DSC00736.jpg, DSC00824-HDR-Edit-1.jpg, DSC00866-HDR.jpg**: study rooms and bathrooms (interior; not useful for modelling).
- **PTR-1.jpg, PTR-2.jpg, PTR-3.jpg, PTR-4.jpg, PTR-8.jpg** (combined view: PTR-2-4-8.jpg)
  - Source: …/2026/08/PTR-1.jpg and …/2026/04/PTR-n-copy.jpg
  - Shows: official floor plans, floors 1-4 and 8, giving the Z-bar layout, link, porch and multipurpose room.
- **parkingmap.png** (…/2026/08/Parking-Map-768x683.png): campus map with the hall's footprint, labelled North and South.

**Other sources:**
- **news_DSC_9065.jpg** (news.gatech.edu hg_media 2025-06): groundbreaking, steel frame and stair (construction).
- **mithun_01.jpg, mithun_02.jpg, mithun_03.jpg** (https://mithun.com/wp-content/uploads/2026/07/GeorgiaTech_0n.jpg): **renderings**.
  - 01: from Northside Dr.
  - 02: the porch, with wood soffit and V-columns.
  - 03: from the south, with Woodruff Hall on the right.
  - The renders show the Corten as redder than the real weathered steel.
- **urb_render_full.png, urb_siteplan.jpg, urb_jul25_2.jpg** (atlanta.urbanize.city):
  - render from Northside Dr
  - site outline (the former parking lot)
  - **drone aerial from July 2025** looking SE: both towers topped out, white sheathing.
- **esri_z19.jpg, esri_crop_grid.jpg** (Esri World_Imagery z19 tiles): satellite view. Used for the footprint only; the roofs are white.

### Inferred / Open questions
- **Height:** about 27.5 m main roof and 28.5 m at the Corten crowns, inferred from 8 storeys. No published height. Check against a shadow or LiDAR source if one appears.
- **Floor-3 bridge:** the floor-3 plan draws a lounge (S331) bridging the towers over the link. The courtyard photo shows open sky above the link terrace, so the bridge may be misdrawn or set back west. Model the link as 1 storey plus terrace.
- **Bud vs Val:** which tower is "Bud" and which is "Val" is unknown. Commons calls the tower seen behind the sign "Val tower", which suggests South = Val, but this is unconfirmed.
- **EXIF positions:** the Commons GPS points appear 10-40 m off. The headings are inferred from content.
- **Door positions:** the exact positions of the secondary doors and the ground-floor canopy are approximate.
- **Northside Dr edge:** the treatment there (plinth wall height, plaza) comes from renders only, not photos.
- **OSM:** a `building=dormitory` way still needs to be added to OSM. Until then, use the rectangles above.

## Model checklist

| Name | OSM ids | Height m (OSM vs real) | One-line look |
|---|---|---|---|
| Peterson Hall: North tower (NW bar + NE bar) | none (inside w1451249433 construction area) | none vs ~27.5 (crowns ~28.5), 8 fl | Two offset 13 m-deep charcoal/grey checker-panel slabs; Corten junction mass with blue glass lounge stack; Corten end frames + glass stair slots |
| Peterson Hall: South tower (SE bar + SW bar) | none (inside w1451249433) | none vs ~27.5 (crowns ~28.5), 8 fl | Same as North; SE bar lifted on dark V-columns over wood-soffit porch and double-height glass multipurpose room |
| Peterson entrance link + roof terrace | none | none vs ~5 (+1.1 glass rail) | 1-storey black glass box between the towers, white "BUD AND VAL PETERSON RESIDENCE HALL" fascia, terrace with string lights |
| Peterson courtyard / front porch landscape | w1451249433 (site; replace the construction landuse) | n/a | Herringbone clay-brick walk, gravel, hammocks on steel poles, festoon lights, young trees, native-grass lawn |
| Peterson monument sign | none | none vs ~2.2 | White GT slab sign, gold/navy text, orange "225" disc, at the SE lawn near 8th and Curran |
