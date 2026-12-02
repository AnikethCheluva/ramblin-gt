# Brittain Dining Hall: inside

OSM way 42706747. World anchor (551, 245). Footprint from world.json: x 541.0–575.6, z 222.0–267.6
(+x east, +z south, metres). Collegiate Gothic, 1928, by William Augustus Edwards. Closed for a full renovation in
2025–26 and reopened in August 2026. All 2026 notes below describe the renovated hall.

DESIGN.md calls Brittain neutral ground with supplies, so the interior should read as a calm, warm, shared
"great hall" with no team colours. The stained glass is the only strong colour.

## Entrances

| # | Where (world x, z) | Faces | Use | Source |
|---|---|---|---|---|
| E1 main | (541.1, 244.8), west face of the tower porch | west | Patrons' only door. Wikipedia says the west side "is the only entrance for patrons". | OSM entrance node, Wikipedia, b01, ad_p7_030 |
| E2 | (544.1, 242.2), north side of the tower porch | north | Glazed arched door from the vestibule to the north arcade | OSM node, ad_p7_030 |
| E3 | (544.4, 248.0), south side of the tower porch | south | Glazed arched door from the vestibule to the south arcade | OSM node, ad_p7_030 |
| S1 | (572.4, 239.5), east face | east | Service and kitchen door. Not for players (keep it locked). | OSM node |
| S2 | (572.4, 253.8), east face | east | Service door. A rusty exterior stair here leads up (fb_3652335025). | OSM node, Flickr |

**Main door look (E1):**
- Pointed Tudor arch in a cast-stone surround `#D5CAB2` set in red brick `#9A4B36`.
- Above the arch, "BRITTAIN" and "HALL" are carved in the stone on either side of a foliate corbel. Two eagle
  shields sit between the words (the Army and Navy shields). The spandrels are scattered with about 30 carved yellow
  jackets, and the arch moulding carries square foliage bosses (ad_p7_031).
- Doors: a dark-framed glazed double door. In 2026 a "GRAND REOPENING" banner hung over it.
- About 3 steps up from a brick forecourt, plus 2 more forecourt steps with yellow contrast nosings.
- Black wall lanterns with white glass on both sides.

## Plan

**Sequence** (alumni article, Craig): "you go under the tower, and you walk through a screens passage and turn
either right or left into the great hall."

1. **Vestibule (tower porch).** About 4.5 × 4.5 m inside, x 541–546, z 242–248. Groined vault. Glazed arched doors
   on three sides (W main, N and S to the arcades). Floor at ground level plus about 0.4 m.
2. **Steps.** 3 wide curved stone steps with metal handrails rise east into the hall level, about 0.5 m (ad_p7_030
   was taken from the top of these steps looking back west).
3. **Screens passage.** A cross corridor under the tower and gallery, x ≈546–556, z ≈242–248. Oak panelling, the
   host and POS counter, and arched openings left (north wing) and right (south wing). Oak double doors at the east
   end lead toward the servery.
4. **Great hall.** One continuous hall under one roof, about 45 m long (z 222.5–267) and about 10 m wide inside
   (x ≈546.5–556, ±1 m). The oak screen and gallery split it at mid-length into a **north wing** (z 222.5–242) and a
   **south wing** (z 248–267). The south gable holds the great stained-glass window. The north gable has a clear
   twin window that is "awaiting a future student project".
5. **Gallery or "lobby"**, above the screens passage at about +4.3 m. Wikipedia: "a staircase that leads up to a
   lobby, which overlooks the two wings and leads to the President's Dining Room". The President's Dining Room is in
   the tower, looks west onto the lawn through the oriel window, and has restricted use. Daisy's apartment is above
   it, and a rusting spiral stair climbs to the roof.
6. **Servery** (inferred position), east of the hall at x ≈556–566, "between the kitchen and the main dining room".
   Kitchen at x ≈566–572.4. Brittain Rec (laundry, BuzzBy, East Side Market, ballroom) is attached at the back and
   is out of scope.
7. **Arcade** (outside but covered). About 3 m deep (x ≈543–546) along the west wall on both sides of the tower,
   under its own low lean-to roof.

**Heights** (estimated from photos, relative to the hall floor):

| Element | Height |
|---|---|
| Hall floor above the west forecourt (ground y ≈ 3) | about 0.8–1.0 m |
| Oak stringcourse / panel band | about 3.7 m |
| Side window sills | about 4.5 m |
| Side window heads | about 9 m |
| Wall top (truss feet) | about 9.5 m |
| Ridge | about 14 m |
| Great window | about 5 m wide, sill about 4 m, apex about 12 m, in a deep pointed recess |
| Gallery floor | about 4.3 m |
| Gallery parapet | oak panels, about 1.1 m |
| Screen arches (3, centre one wider) | about 3 m tall |

**ASCII plan** (north up, 1 character ≈ 1 m horizontally; rows are not to scale):

```
                                N ^
x:   541  546                   556         566     572.4 575.6
z222  .    +--------------------+-----------+--------+--+
           |                    |           |        |  |
     arc   |  NORTH WING        |  SERVERY  | KITCHEN|  |
     ade   |  ~10 x 19.5 m      |  (inferred| (no    |  |
     |:|   |  clear twin window |  layout)  | access)|S1|  service door (572.4,239.5)
     |:|   |  in north gable    |           |        |  |
z242 +-+===+==[ screen + gallery above ]====+        |  |
 E2  |V|   | SCREENS PASSAGE  POS  [oak dbl |doors]  |  |
>>E1 |V|>>>|  host counter          door]==>|        |  |   >> = main door (541.1,244.8), faces W
 E3  |V|   | arches L (N wing) R (S wing)   |        |  |
z248 +-+===+==[ screen, 3 arches ]==========+        |  |
     |:|   |                    |           |        |S2|  service door (572.4,253.8)
     |:|   |  SOUTH WING        |           |        |  |
     arc   |  ~10 x 19 m        |           |        |  |
     ade   |                    |           |        |  |
z267.6 .   +==[ GREAT WINDOW ]==+-----------+--------+--+
                 (south gable)
 V = vaulted vestibule in tower porch (x 541-546, z 242-248)
 |:| = open arcade, ~3 m deep, outside the hall's west wall
```

## Walkable set

### 1. Vestibule and screens passage (entry)

- **Size.**
  - Vestibule: about 4.5 × 4.5 m, vault crown about 5 m.
  - Passage: about 10 m (E–W) × 5 m (N–S), flat ceiling about 3.7–4 m.
- **Materials.**
  - Vestibule walls: red brick `#9A4B36` with cast-stone quoins, arch surrounds and cornice `#D5CAB2`.
  - Vestibule vault: cream plaster with stone ribs, `#CFC4A8`.
  - Vestibule floor: grey polished concrete `#8C8984` with red brick inset panels `#8E4535`, small terra-cotta
    triangle inlays, and a round terra-cotta **Georgia School of Technology seal** about 2 m across in the centre
    `#9A5646`.
  - Passage walls: honey oak panelling in square panels `#B07A3E`.
  - Passage ceiling: flat cream `#EADFC4` with oak beams on carved brackets.
  - Passage floor: cream 30 cm tile `#E6DCC4` with an 8-point star medallion in terra cotta `#A4553A` and slate
    blue `#4E6178`.
- **Light.** One iron and amber-glass Gothic lantern hangs from the vault on a chain. Square Gothic flush lanterns
  in the passage. Daylight comes through the three glazed doors.
- **Furniture.** Oak host/POS counter with a grey top on the right side (south side when facing east). Card reader
  and TV menu screens.
- **Signage** (plain text): "DINING HALL HOURS", mobile-ordering poster, "BRITTAIN DINING HALL" carved outside.
- **Activities.** Swipe in, check the menu screen, and choose left or right. This is the natural "spawn and
  orient" node.

### 2. South wing (great hall with the great window): the hero room

- **Size.** About 10 × 19 m, 9.5 m to the wall top, 14 m to the ridge.
- **Materials.**
  - Cathedral ceiling: honey-golden pine boards `#D9A54E` on darker honey-brown trusses `#8A5228`. Arched braces
    with pierced quatrefoil spandrel panels and black iron tie rods `#1E1C1A`.
  - Walls: cream plaster `#EFE6CC` above a dark oak band and wainscot `#6E4626`.
  - Floor: beige quarry tile `#D8C7A6` with terracotta borders, diagonal bands and a terracotta centre-aisle runner
    `#B4643E`.
- **Light.**
  - Tall lancet windows: brown wood tracery `#6B4A2E`, clear leaded glass.
  - Wrought-iron ring chandeliers on chains, about 2 m across, with scrolls and spikes and amber/cream glass
    diffusers (LED) `#F3D9A0`.
  - Gothic wall lanterns with yellow glass `#E9C25A`.
  - **Great window**, 7 lancets: an upper tier of 7 figures (the 3 centre ones taller, under painted canopies),
    emblems in the middle, and a lower tier of 7 small figures. The tracery head is clear glass with coloured
    roundels. Glass colours: blue `#1F3FA8`, ruby `#B3202A`, emerald `#1E7A3C`, gold `#E0A52A`, purple `#5B2E86`.
    Mullions are reddish-brown.
- **Furniture.**
  - Rows of grey stone-look laminate 4-top tables `#9A9893`, plus some rounds.
  - Honey oak chairs `#B9834A` with pointed-arch lattice backs and grey/blue seat pads.
- **Signage.** "ATHLETIC EVENTS" table tents. TV menu screens on the walls.
- **Activities.** Eat, study and watch the window. Best spot for a "sit and rest" heal or social emote.

### 3. North wing

- **Size.** About 10 × 19.5 m. Same section as the south wing.
- **Materials.** Same as the south wing.
- **Light.** The north gable window is **clear** leaded glass in the same 7-lancet tracery, waiting for future
  stained glass.
- **Furniture.** Same table and chair mix.
- **Activities.** Quieter, overflow seating. A clear window is a ready slot for a "student project" unlock that adds
  stained glass later.

### 4. Gallery / lobby (upper, over the screen)

- **Size.** About 10 × 5 m, floor at +4.3 m, ceiling is the hall roof above.
- **Materials.** Oak floor and an oak panelled parapet `#7A4E2A` about 1.1 m high on both faces, looking north and
  south down the wings.
- **Light.** Closest view of the chandeliers. Faces the great window head-on (photos b02, b03 and dn_brittain_2026
  were taken from here).
- **Furniture.** None visible. A door west leads to the President's Dining Room (restricted).
- **Activities.** Overlook both wings. The stair up is inferred to be in the tower.

### 5. Arcade (covered walk, outside the west wall)

- **Size.** About 3 m deep. It runs along the west face north and south of the tower (exact extent is inferred,
  about 19 m each side). Ceiling about 3.5 m.
- **Materials.**
  - Brick back wall `#9A4B36`.
  - Pointed arches on round cast-stone columns `#D5CAB2`, some paired. Ten carved stone heads.
  - Ceiling: white-painted boards and beams `#E9E7E1` under a low teal-green metal lean-to roof outside `#4F7C6E`.
  - Floor: red brick pavers in a basket and running bond `#8E4535` with concrete borders `#B9B5AA`.
  - Pointed arched openings at the ends.
- **Light.** Drum ceiling lights. Dappled daylight through the arches.
- **Furniture.** None. Bikes are parked outside the arches.
- **Activities.** A rain-sheltered approach to E2/E3. A good place for a quick tradition (the carved heads).

### 6. Servery (inferred layout, no interior photo)

- **Size.** About 10 × 25 m (x 556–566), ceiling about 3.5 m (inferred).
- **Materials.** Restored original terrazzo floor (colour unknown, use cream-grey `#CFC8B8`, inferred). Stainless
  steel counters.
- **Light.** More natural light after the renovation. Digital menu boards.
- **Furniture and stations** (2026 opening list):
  - Smoothie Lab
  - Green Bytes and Slices / Smart Slice
  - GT Fire Bowl (large hibachi-style grill)
  - Ramblin' Grill
  - Plant-Power Hive
  - Buzz Bites
  - Beverage station
  - Soft serve and Dole Whip
  - Salad bar (moved into the servery)
  - No fryer.
- **Nutrislice headers** (Dec 2026): Comfort Station, Grill Station, Pizza Station, Salad Bar, Smoothie Bar, Deli
  Bar, Soup, Cold Bar, Made to Order, Vegan/Vegetarian, Desserts.
- **Activities.** This is the supply room for the neutral ground. Hours are Mon–Fri 11:00–23:00.

## Signature details (ranked)

1. **The great south window.** Seven lancets of saturated blue, ruby, gold and emerald figures at the end of a long
   honey-gold hall. It is the defining image.
2. **The honey-gold timber cathedral ceiling**, with trusses, quatrefoil braces and iron tie rods.
3. **Iron ring chandeliers** with amber glass, about 2 m across, hung in a row down each wing.
4. **The oak screen and gallery** cutting the hall in two, with three arches below and an oak parapet above.
5. **The terra-cotta seal in the vestibule floor** under the groined vault and lantern.
6. **The entrance carving**: "BRITTAIN HALL", two shields and a swarm of carved yellow jackets.
7. **The pointed-arch lattice oak chairs** on the terracotta-banded quarry tile.
8. **The arcade** with carved heads and a brick-paver floor.

## Mood

Warm, quiet and a bit cathedral-like: "Hogwarts" is the comparison students make. Light is golden and soft.
Sound is a hum of conversation under a high ceiling. By day, daylight comes through clear side lancets. At night
the chandeliers glow amber and the great window goes dark and jewel-like. The hall feels like neutral, shared
ground, not a team base.

## Gameplay hooks and traditions

- **Neutral supply depot.** Both teams can enter. The servery stations work as refill points, and a
  "no fighting in the hall" rule fits the mood (design choice).
- **Daisy in the tower.** For decades a resident manager, Daisy, lived in the tower apartment and scolded students
  from the tower window. A ghostly voice or NPC at the oriel window is a natural hook.
- **Fruit in the pancakes.** Students tossed fresh fruit into pancake batter. This works as a mini-game at the
  grill.
- **Burritos.** A long-running Brittain favourite.
- **The unfinished north window.** It is "awaiting a future student project". This suits a collect-and-unlock quest
  that fills the clear glass with colour.
- **Student-made building.** Ceramics students made the floor tile, Textiles students the tapestries, and
  Mechanical Engineering students the iron fixtures (per GT history). Hide collectible "maker marks".
- **The seal in the floor.** Tradition (inferred, common on campuses): don't step on the seal.
- **Numbers.** Southern Living named it a prettiest dining hall in 2017. It served 1,221,898 meals in 2021–24.
- **History.** Banquet room from 1939–40, and an upstairs "T Room" from 1949.

## Photos viewed

All local paths are under
`/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/interiors/brittain/`
(called `REFS_I/brittain/` below).

1. https://hg.gatech.edu/sites/default/files/2026/08/12/Brittain-Dining-Hall-Reopening-26.jpg
   - Local: `REFS_I/brittain/b01_reopening26.jpg`
   - Showed: the west front and tower porch in 2026, the "GRAND REOPENING" banner, wall lanterns and forecourt
     steps with yellow nosings.
   - Photographer: on the lawn west of the door, facing east.
2. https://hg.gatech.edu/sites/default/files/2026/08/12/773542357_1487091103456022_4093767866879632856_n.jpg
   - Local: `REFS_I/brittain/b02_balcony.jpg`, plus crop `crops/b02_farwall.jpg`
   - Showed: the south wing from the gallery, with the ceiling, chandeliers, tables and great window.
   - Photographer: on the gallery, facing south.
3. https://dining.gatech.edu/sites/default/files/styles/main_image_/public/main_image/2026-08/18C10302-P7-005.jpg
   - Local: `REFS_I/brittain/dn_brittain_2026.jpg`
   - Showed: a close view of the great window with its figures, canopies and roundels.
   - Photographer: on the gallery, facing south.
4. https://hg.gatech.edu/sites/default/files/images/30615158101_6315bb57bb_k-1.jpg
   - Local: `REFS_I/brittain/b03_2017_flickr.jpg`
   - Showed: the same view before the renovation (2017): darker wood, older furniture, same window.
   - Photographer: on the gallery, facing south.
5. https://www.gtalumni.org/web-images/stories-and-traditions-images/2026-Brittain-Dining-Hall-Reopening-Remodel-62.jpg
   - Local: `REFS_I/brittain/ga_remodel_62.jpg`
   - Showed: the screens passage: oak panelling, beamed cream ceiling, star-medallion tile, POS counter, oak double
     doors at the end, arched openings to both wings.
   - Photographer: at the west end of the passage, facing east (probably).
6. https://www.gtalumni.org/web-images/stories-and-traditions-images/2026-Brittain-Dining-Hall-Reopening-Remodel-291.jpg
   - Local: `REFS_I/brittain/ga_remodel_291.jpg`
   - Showed: the south wing, the oak screen with 3 arches and the gallery parapet above.
   - Photographer: in the south wing near the window, facing north.
7. https://www.gtalumni.org/web-images/stories-and-traditions-images/2026-Brittain-Dining-Hall-Reopening-Remodel-4.jpg
   - Local: `REFS_I/brittain/ga_remodel_4.jpg`
   - Showed: the great window from floor level, quarry tile and chairs.
   - Photographer: on the floor of the south wing, facing south.
8. https://www.gtalumni.org/web-images/stories-and-traditions-images/brittaindrone103121-2.jpg
   - Local: `REFS_I/brittain/ga_drone.jpg`, plus crop `crops/drone_left.jpg`
   - Showed: an aerial view of the roof, tower, arcade lean-to roofs and the east block (2021).
   - Photographer: drone, west of the hall, facing east.
9. https://news.gatech.edu/archive/sites/default/files/uploads/images/gallery_images/18c10302-p7-029.jpg
   - Local: `REFS_I/brittain/ad_p7_029.jpg`
   - Showed: the arcade: brick wall, pointed arches on cast-stone columns, white board ceiling, brick-paver floor.
   - Photographer: inside the arcade, facing along it (north or south).
10. https://news.gatech.edu/archive/sites/default/files/uploads/images/gallery_images/18c10302-p7-030.jpg
    - Local: `REFS_I/brittain/ad_p7_030.jpg`
    - Showed: the vestibule: groined vault, chain lantern, terra-cotta seal, brick panels, three glazed arched doors,
      and the steps up to the hall.
    - Photographer: on the top step, facing west toward the main door (fisheye).
11. https://news.gatech.edu/archive/sites/default/files/uploads/images/gallery_images/18c10302-p7-031.jpg
    - Local: `REFS_I/brittain/ad_p7_031.jpg`
    - Showed: the carving over the main arch: "BRITTAIN HALL", eagle shields, yellow jackets and foliage bosses.
    - Photographer: below the door, facing east and up.
12. https://live.staticflickr.com/65535/3652364639_fec56abf22_b.jpg
    - Local: `REFS_I/brittain/flickr/fb_3652364639.jpg`
    - Showed: the arcade interior with columns and carved heads.
    - Photographer: in the arcade, facing along it.
13. https://live.staticflickr.com/65535/3652335025_*.jpg (Flickr ID 3652335025)
    - Local: `REFS_I/brittain/flickr/fb_3652335025.jpg`
    - Showed: the back (east) exterior with a metal service stair.
    - Photographer: east of the building, facing west.
14. https://live.staticflickr.com/5511/30615156491_eda3c105bc_b.jpg
    - Local: `REFS_I/brittain/flickr/fb_30615156491.jpg`
    - Showed: a Gothic wall lantern with yellow glass in the hall.
    - Photographer: close up, facing the wall.
15. news.gatech.edu/archive/…/hidden_gt_daisy/N18C10302_P83_001–021.jpg (12 images)
    - Local: `REFS_I/brittain/daisy/d001–d021.jpg`, viewed as contact sheet `crops/daisy_sheet.jpg`; d021 also viewed
      on its own
    - Showed: the tower rooms (Daisy's apartment, empty plaster rooms), the rusting spiral stair, roof views and the
      oriel from inside.
    - Photographer: various positions inside the tower.
16. Flickr search thumbnails (21 images)
    - Local: `REFS_I/brittain/flickr/*.jpg`, viewed as contact sheet `crops/flickr_sheet.jpg`
    - Showed: mostly exterior views (west front, tower, arcade, snow), plus a few older hall interiors.
    - Photographer: various.
17. Esri satellite crop with the OSM outline
    - Local: `REFS_I/brittain/sat_brittain_ov.jpg`, plus `crops/sat_roof_grid.jpg`
    - Showed: roof plan only: the hall roof at x 545.5–556, ridge at x ≈550.2, and the east block.
    - Photographer: overhead.

Not viewed: `c01_brittain_snow.jpg` (a copy of an exterior photo already covered in dining.md).

**Text sources used**:
- Wikipedia, "Brittain Dining Hall"
- GT Alumni 2026 reopening story (Craig quote)
- GT news "Hidden GT: Daisy" and "Architectural Details" galleries
- Tech Dining 2026 station list
- Nutrislice API (`techdining.api.nutrislice.com`) for station headers and hours
- OSM way 42706747 and its entrance nodes

## Inferred / Open questions

**Inferred:**
- The hall interior width (about 10 m) is taken from the roof in satellite imagery, ±1 m.
- All heights are scaled from photos, ±10%.
- Servery and kitchen positions and sizes come from the plan logic and text ("between the kitchen and the main
  dining room"). There is no interior photo of the servery.
- The arcade length on each side of the tower.
- Where the gallery stair is (assumed inside the tower).
- The terrazzo colour.
- The "don't step on the seal" tradition at Brittain specifically.

**Open questions:**
- Exact servery layout and station order after the 2026 renovation.
- Does the screens passage have a door on its east end to the servery, or an open arch? The photo shows oak double
  doors with a keypad, which may be staff-only.
- Is the gallery open to students in 2026, or staff-only like the President's Dining Room?
- Are the tapestries still hung after 2026, and where?
- Subjects of the window figures (not identified).
- Exact vestibule step count (3 visible) and the hall floor level.

## Summary table

| space | size m | ceiling m | floor | walls | one-line look |
|---|---|---|---|---|---|
| Vestibule (tower porch) | 4.5 × 4.5 | 5 (vault) | grey concrete, brick panels, terra-cotta seal | red brick, cast-stone arches | Vaulted stone porch with a hanging lantern and the GT seal in the floor |
| Screens passage | 10 × 5 | 3.7–4 | cream tile with a star medallion | honey oak panels | Warm oak corridor with the POS counter and arches left and right |
| South wing (great hall) | 10 × 19 | 9.5 wall / 14 ridge | beige quarry tile, terracotta bands | cream plaster over an oak band | Honey-gold timber hall ending in a jewel-coloured 7-lancet window |
| North wing | 10 × 19.5 | 9.5 wall / 14 ridge | beige quarry tile, terracotta bands | cream plaster over an oak band | Twin of the south wing, with a clear leaded gable window |
| Gallery / lobby | 10 × 5 | open to the roof | oak | oak panelled parapet | Balcony over both wings, eye level with the chandeliers |
| Arcade | 3 × ~19 each side | 3.5 | red brick pavers | brick wall, cast-stone arches | Shady Gothic cloister with carved heads |
| Servery (inferred) | 10 × 25 | 3.5 | restored terrazzo | tile and stainless | Bright modern food stations behind the Gothic hall |
