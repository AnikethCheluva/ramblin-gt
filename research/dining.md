# Dining halls and Nav vs Willage: research notes

Reference research for DESIGN.md landmark 18 (North Avenue Dining Hall, Brittain Dining Hall, West Village) and for
DESIGN.md mechanic 3, "Nav vs Willage: Dining Wars". Researched 2 December 2026. Facts only, no code.

Conventions used in this file:

- Local metres follow DESIGN.md: `x = (lon + 84.39733) * 92530.6` (+x east), `z = -(lat - 33.77466) * 110574`
  (+z south). The origin is the centre of Tech Green. Remember that **+z is south**: North Avenue (z ≈ 372) is
  *north* of the Nav building (z 387 to 414), and 8th Street (z ≈ -552) is *north* of West Village (z -541 to -491).
- Ground heights `y` are read from the project's `data/terrain.bin.gz` (metres relative to the Tech Green origin,
  bilinear). Building heights are in metres above the ground at the main door unless a line says otherwise.
- Footprints come from the project's OSM cache (`data/raw/osm_core.json`) and the baked `data/world.json`.
- Photos are not in the project. They are in
  `REFS = /private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/dining/`
  with crops in `REFS/crops/`.
- **48 distinct images were opened and viewed** (43 ground or interior photos, 3 satellite mosaics, 2 logo
  thumbnails), plus 9 crops made from them. Each is listed under the "Photos viewed" heading of the building it
  belongs to. After a context reset mid-task, I re-checked the same photos through contact sheets (in the
  scratchpad `sheets/` folder) and re-opened eight of them directly; no new photos were added.
- Colour values: "sampled" means a median of a sunlit box measured with PIL, then normalised by eye toward a clean
  surface colour (photos are often over- or under-exposed). "By eye" means picked by looking, not measured.
- Copyright: the photos are reference only. Do not copy them, the Tech Dining logos, or meme-account artwork into
  the game.

---

## Quick reference

| | Brittain | Nav | Willage |
|---|---|---|---|
| Official name | Marion L. Brittain Dining Hall | North Avenue Dining Hall | West Village Dining Commons |
| OSM | `way/42706747` | `relation/4041026` | `way/516716115` (main) + `way/516716114` (music wing) |
| world.json ids | `w42706747` | `r4041026` | `w516716115`, `w516716114` |
| Centroid lat, lon | 33.7724597, -84.3912898 | 33.7710379, -84.3913372 | 33.7793401, -84.4048443 (main) |
| Centroid x, z | 558.9, 243.3 | 554.5, 400.5 | -695.3, -517.5 (main) |
| Door anchor x, z (suggested) | 540, 245 (west door under the tower) | 514, 395 (foot of the west stairs, corner plaza) | -678, -544 (NE corner under the "WEST VILLAGE" letters) |
| Ground y at the anchor | ≈ 3.0 | ≈ 5.0 | ≈ 4.0 |
| Height (highest point) | ≈ 22 m (tower), est. | ≈ 9 m (glass pavilion lid), est.; the 10-storey dorm above is 32 m | ≈ 15.5 m (canopy roof), est. |
| Opened | 1928 (reopened 17 Aug 2026) | Fall 2011 | Fall 2017 |

Door to door, straight line: Brittain to Nav 152 m (across North Avenue), Nav to Willage 1,517 m, Brittain to
Willage 1,451 m.

Suggested `meta.facts` lines (each is backed by a source in this file):

- Brittain: "Opened 1928. Architects Bush-Brown and Gailey." / "Great south window (1932) designed by student Julian
  Hoke Harris." / "Ten carved stone heads of great thinkers on the front arcade." / "Reopened August 2026 after a
  two-year renovation."
- Nav: "Opened 2011, the first dining hall Tech Dining designed and built itself." / "LEED Gold, with a green roof."
  / "Sits under the 1996 Olympic Village apartments." / "Students call it Nav."
- Willage: "Opened 2017 on a former parking lot." / "Designed by Lake|Flato with Cooper Carry." / "Terraces on all
  three levels under one big roof." / "Students call it Willage."

---

## Brittain Dining Hall

### Identity

- **Official name:** Marion L. Brittain Dining Hall (OSM `name`; Georgia Tech building number 12). Everyday name:
  Brittain Dining Hall, or just "Brittain". A bronze plaque by the front door dedicates the building "as Brittain
  Hall" (c04).
- **Nicknames and reputation:** often compared to Hogwarts (GT news 2026, alumni page). Southern Living put it on its
  2017 list of the South's most stunning dining halls (alumni page, GT feature).
- **Named for:** Marion L. Brittain, Georgia Tech's fourth president (Wikipedia, alumni page).
- **Built:** opened 1928, cost $418,000 (Wikipedia). Funded partly by the state, largely by the Athletic Association
  and the Georgia Tech Expansion Fund (Wikipedia).
- **Architects:** Bush-Brown and Gailey (Harold Bush-Brown, head of Architecture, and James Herbert "Doc" Gailey).
  SAH Archipedia calls it their masterpiece.
- **Style:** Collegiate Gothic / Gothic Revival on the plan of an English manor "great hall": you enter under the
  tower into a screens passage, and the hall opens beyond (SAH Archipedia, alumni page).
- **Art:** the great south window was designed by Julian Hoke Harris (Arch 1928) as a student project, made by J. & R.
  Lamb Studios of New York, and installed in 1932. Harris came back as a sculptor in 1933–34 to carve ten corbel heads
  on the west arcade (SAH Archipedia). Campus departments made parts of the building: Ceramics the floor tile (the
  original terrazzo was restored in 2026), Textiles the tapestries, Mechanical Engineering the wrought-iron light
  fixtures (Wikipedia, alumni page, GT news 2026).
- **Changes:** banquet room added 1939–40 with WPA money; upstairs "T Room" added 1949; renovations in 1964, 1995 (alumni
  page; Wikipedia says 1999), 2002 and 2007; new roof in 2020; closed July 2024 for safety and infrastructure
  problems; reopened Monday 17 August 2026 after a two-year renovation. The exterior and the main dining room keep
  their Collegiate Gothic look (the great hall got mostly cosmetic work); the kitchen and servery were nearly gutted
  and rebuilt (GT news 2026, alumni page).
- **Today:** open Monday–Friday 11:00–23:00 only (no breakfast, closed weekends). No fryer: fries are baked. Seven
  stations: Smart Slice, Plant-Power Hive, Buzz Bites, Ramblin' Grill, GT Fire Bowl, Smoothie Lab, Green Bytes &
  Slices, plus soft serve and a Dole Whip machine (Tech Dining location page, GT news 2026).
- **Address:** 649 Techwood Dr NW.
- **OSM:** `way/42706747` (tags: `name` Marion L. Brittain Dining Hall, `short_name` Brittain, `loc_name` Brittain
  Dining Hall). The lawn in front is `way/534319201` ("Brittain Lawn"). A small unnamed outline sits just south-east
  (`way/42706748`, world.json h 9.6 m); I did not identify it.
- **Location:** centroid lat 33.7724597, lon -84.3912898, local x 558.9, z 243.3. The front door is at the west face
  of the entrance projection, about x 541, z 245 (lat 33.772444, lon -84.391482).
- **Neighbours:** Techwood Drive and Bobby Dodd Stadium to the west; Cloudman Hall to the north-west, Harris Hall to
  the south-west (SAH says it is flanked by Harris on the south and the later Cloudman); Harrison Hall to the north-east, Clark Howell
  Hall to the south-east, Smith Hall to the south. North Avenue is about 130 m south; Nav is across North Avenue,
  about 150 m south.

### Size

- **Footprint (OSM):** 1,190 m². Bounding box 34.5 m east–west by 45.6 m north–south. The west front is one straight
  line at x ≈ 546, 45.6 m long (z 222.0 to 267.6). The entrance projection at its centre is 5.0 m deep and 5.8 m wide
  (x 541.1–546.1, z 242.2–248.0).
- **Great hall:** runs north–south, about 45 m long. Width about 12–14 m (inferred from the satellite mosaic: the
  pitched slate roof covers roughly the west 40 % of the outline, and the east part is flat-roofed with plant).
- **Heights (estimates, ±2 m, above the ground at the west door):**
  - arcade arch crowns ≈ 3.5 m;
  - hall eaves / parapet line ≈ 10.5 m;
  - hall ridge ≈ 16 m;
  - tower parapet top ≈ 22 m.
  Method: in the near-frontal photos c01 and c02 the tower is about 3.1 times as tall as it is wide, and the entrance
  doors (taken as about 2.4 m) and arcade arches give the scale. No measured drawing was found. The baked world.json
  height of 14.7 m is a generic value.
- **Floors:** an arcade/entry level at the front; the great hall is one double-height volume. In the tower above the
  hall is "Daisy's apartment" (one room 10 × 18 ft, stained glass on three sides, used by hall supervisor Daisy
  Daniel from 1936); the floor above it has large screened openings, and a spiral stair leads to the roof (GT feature,
  2018).
- **Ground:** Techwood Drive is at y ≈ 0.6–0.8. The lawn rises about 2.5 m to the front door (y ≈ 3.0). The ground
  keeps rising east: y ≈ 6–7 at the back of the footprint. So the east (kitchen) side sits about 3–4 m higher than the
  front.

### Massing and roof

- One long north–south hall under a steep slate gable roof (pitch about 45–50°, inferred from roof depth in c01, c06
  and hg_2024). The north and south gable ends have stone-coped parapets; c02 shows the north gable at the left.
- A square brick tower stands in the middle of the west front and rises well above the ridge (about 6 m, estimate).
  It has small setbacks at the corners, stone string courses, and a stone parapet with pierced panels and short corner
  pinnacles (g_brittain_2024_tower, g_c02_tower). SAH mentions bees carved on the tower face.
- The tower base projects forward as the entrance bay: a pointed entrance arch, above it a carved stone panel, above
  that a three-light stone oriel window in two tiers.
- A ground-floor arcade (covered walk) runs along the west front on both sides of the tower. The ten corbel heads sit
  on its piers.
- Behind (east), lower parts with flat roofs hold the kitchen, servery and Brittain Rec (a laundry room, BuzzBy, East
  Side Market and a ballroom, per Wikipedia). The Rec entrance has white-framed multi-pane windows and a navy awning
  (c05).
- The roof is slate, new in 2020. The current roof (hg_2024) is a variegated grey with purple and green tints. The
  2007 photo (c06) shows the older roof, which looked buff-grey and mottled; do not use it for colour.

### Materials and colours

| Material | Base | Main | Top | Evidence |
|---|---|---|---|---|
| Red brick, walls and tower | `#7E3A2A` | `#9A4B36` | `#A85A41` | Same as the DESIGN.md GT red brick. Sampled c04 stretchers `#D38E6C` / `#C48A75` (over-exposed shade) and hg_2024 tower `#715053` (backlit), normalised. Warm orange-red. |
| Dark flashed headers, about 1 brick in 4 | `#5E3A33` | `#6B4A42` | `#7A5A50` | c04 headers sampled `#B6907C` / `#A8836F`, normalised; the speckled texture shows in g_brittain_2024_tower. Paint it in the shader. |
| Mortar | | `#D6C8B2` | | c04 joint `#DFCCBB` |
| Limestone trim (oriel, arches, tracery, copings, tablets, parapet) | `#B9AD96` | `#D5CAB2` | `#E5DCC8` | c02 entry stone `#E9E0D1` (sunlit), hg_2024 `#CCB9A8`; c07 heads are pale grey-buff |
| Slate roof (2020) | `#4C535A` | `#676E76` | `#8A9098` | c02 slate sampled `#676F77`; hg_2024 by eye. Scatter tiles of `#6E6470` (purple-grey) and `#66706A` (green-grey). |
| Window frames and sash | | `#E9E6DC` | | by eye, c01 and hg_2024 |
| Window glass, day | | `#3A434B` | | by eye |
| Doors | | `#2B2622` | | by eye, c01 |
| Iron lamp posts and lanterns | | `#1E1E1E` | | by eye |
| Front lawn | | `#6B9A45` | | DESIGN lawn; c02 sunlit lawn sampled `#7C963B` (yellower) |
| Bronze plaque, verdigris | `#3C4A47` | `#5E7A72` | `#8FB5A8` | c04 by eye |

Inside (for the glow and for anything seen through windows): dark-stained timber trusses `#5A3520`, cream plaster
`#EFE6CC`; the great window is deep blue `#1F3FA8`, ruby `#B3202A`, emerald `#1E7A3C`, gold `#E0A52A` and purple
`#5B2E86`, with mostly clear glass `#E8E8E0` in the tracery head (all by eye, from hg_brittain_2026 and
dn_brittain_2026).

### Openings

- **Tower, upper stage:** two tall, narrow lancet openings side by side, framed in stone with cusped tracery heads.
  They read dark; they are the screened openings on the floor above Daisy's apartment.
- **Tower, middle:** a pair of small stone-framed windows, then the oriel: three lights wide, two tiers, stone mullions
  and transoms, small leaded panes.
- **Entrance:** a wide pointed (Tudor-type) arch with stone voussoirs and dark glazed double doors. The carved panel
  above shows the shields of the Army and Navy and a swarm of yellow jackets (GT "Architectural Details" feature).
  Inside, a terra-cotta seal of the Georgia School of Technology is set in the floor (SAH, GT feature).
- **Great hall, west front:** three tall windows on each side of the tower (c01 shows three on the right; trees hide
  the left, which is assumed symmetric). Each has stone mullions, a transom, cusped tracery heads and white-painted
  small-pane sash. Stone tablets sit on the wall between the window bays at eaves level.
- **Arcade:** about five pointed arches on each side of the entrance, stone-trimmed, with dark recesses behind. The ten
  carved heads (c07) are on the pillars. Wikipedia calls them Doric pillars. The heads, left to right per the alumni
  page, each paired with a field: Darwin (geology), Aristotle (biological sciences), Newton (mathematics and
  astronomy), Lavoisier (chemistry), Archimedes (physics), Michelangelo (fine arts), Edison (electrical engineering),
  Eli Whitney (textiles), Luca della Robbia (ceramics), Leonardo da Vinci (civil, mechanical and aeronautical
  engineering).
- **South gable:** the great window. It has 7 lancets: 3 taller central lights flanked by pairs. Each lancet has an
  upper standing figure (the 3 central ones taller, with architectural backdrops), an emblem panel, and a smaller lower
  figure, so 14 figures in all. The big traceried head is mostly clear glass (dn_brittain_2026, g_brittain_window).
  The alumni page says Harris designed it as a memorial to the class of 1928 and that the figures stand for Tech's
  fields of study (it names mechanical, electrical and civil engineering, textiles, commerce, architecture, chemistry,
  aeronautical engineering and ceramics; its count of "nine figures" does not match the photo). I have **no exterior
  photo of the south gable**.
- **North gable:** a twin window of clear glass, "awaiting a future student project" (SAH). No close photo.
- **Back (east):** Brittain Rec has tall white-framed multi-pane windows and steps up to a door under a navy awning
  (c05).

### Interior visible from outside

Through the tall hall windows you see dark timber arched-brace trusses with pierced tracery, cream walls and big
wrought-iron ring chandeliers hanging on chains (now LED). At night these glow warm. The stained glass should read from
outside only when the hall is lit (inferred).

### Signs and inscriptions

- I saw no large exterior name sign in any photo.
- Bronze plaque near the front door (c04, g_c04_plaque_date). It records the faculty's appreciation of President
  Brittain and dedicates the building "as Brittain Hall", dated April 28, 1933. The last digit is worn; 1933 is my
  best reading.
- Brittain Rec, east side: a navy fabric awning with white "Brittain Rec" letters (c05).

### Signature features, ranked by what reads from 20–60 m away

1. The central square brick tower (about 22 m) with twin tall lancets and a pale stone parapet with pinnacles.
2. The steep grey slate roof over the long north–south hall, with stone-coped gable ends.
3. The stone-framed centrepiece at the tower base: pointed entrance arch, carved panel, three-light oriel.
4. The ground-floor arcade of pointed arches across the whole front.
5. The tall stone-traceried hall windows with white sash, three each side of the tower.
6. The contrast of warm red brick (with darker headers) against cream limestone.
7. The setting: the lawn sloping down about 2.5 m to Techwood Drive, steps at the north-west corner, black lantern
   posts, and the Bank of America Plaza spire behind.
8. The great stained-glass south window. It reads only from inside, or from the south when lit; no exterior photo.

### Viewpoints

| # | Spot | lat, lon | x, z | Ground y | Eye | Heading | Matches |
|---|---|---|---|---|---|---|---|
| B1 | West sidewalk of Techwood Dr, opposite the tower | 33.772444, -84.392056 | 488, 245 | ≈ 0.8 | 1.6 m | 90° (east) | c02 (AT&T tower left of the tower, Bank of America Plaza right) |
| B2 | Front lawn on the tower axis, about 25 m from the door | 33.772444, -84.391754 | 516, 245 | ≈ 2.0 | 1.6 m | 90° | c01 (head-on) |
| B3 | Steps at the north-west corner of the lawn, by Techwood Dr (±10 m) | 33.772761, -84.391959 | 497, 210 | ≈ -0.7 (street) | 1.6 m | ≈ 127° (south-east) | hg_2024: the Bank of America Plaza spire sits left of the tower (it bears ≈ 113° from here) |

### Night

- Black iron lamp posts with lantern heads along the front walks, and wall lanterns on the arcade piers (c01,
  hg_2024).
- Warm light in the tall hall windows. The hall is open until 23:00 on weekdays since August 2026.
- I saw no floodlighting of the tower in any photo (unknown).

### Photos viewed

1. https://commons.wikimedia.org/wiki/File:Britain_Hall.JPG (download `upload.wikimedia.org/.../8/8b/Britain_Hall.JPG`,
   800×600; Jsimms3, 27 Dec 2010, CC BY-SA 3.0) - `REFS/c01_brittain_snow.jpg`. **Showed:** the west front head-on,
   overcast, light snow: tower with twin lancets and stone parapet, oriel over the pointed entrance, tall hall windows,
   arcade, slate roof; AT&T and Bank of America towers behind. **Changed:** confirmed a symmetric front with three hall
   bays per side and an arcade along the whole front; used its proportions for the height estimate.
2. https://commons.wikimedia.org/wiki/File:Brittain_Dining_Hall,_Georgia_Institute_of_Technology,_Atlanta,_Georgia.jpg
   (1280 px thumb; JJonahJackalope, 15 Dec 2018, CC BY-SA 4.0) - `REFS/c02_brittain_techwood.jpg`. **Showed:** a
   sunny view from across Techwood Drive: the lawn rising to the building, steps at the north-west corner, tower, north
   gable with stone coping, dorms on both sides, the skyline. **Changed:** lawn slope and setback; tower ratio; slate
   and lawn samples; viewpoint B1.
3. https://commons.wikimedia.org/wiki/File:Brittain_Dining_Hall,_circa_1934.pdf (page 1 rendered at 1280 px; Stanley
   Studios, about 1934, public domain) - `REFS/c03_brittain_1934.jpg`. **Showed:** a black-and-white oblique view from
   the south-west of the tower, hall and arcade, with young trees. **Changed:** the 1930s massing is the same as today.
4. https://commons.wikimedia.org/wiki/File:Brittain_Dining_Hall_plaque.jpg (1280 px; JJonahJackalope, 7 Oct 2019) -
   `REFS/c04_brittain_plaque.jpg`. **Showed:** a verdigris bronze plaque on the brick wall by the front door, and a
   close-up of the brick: orange-red stretchers, darker brown headers, cream mortar. **Changed:** brick, header and
   mortar colours; plaque text.
5. https://commons.wikimedia.org/wiki/File:Brittain_Rec.jpg (1280 px; JJonahJackalope, 27 Sep 2019) -
   `REFS/c05_brittain_rec.jpg`. **Showed:** the east side: a one-storey brick wing with tall white-framed windows, a
   navy "Brittain Rec" awning over steps, a service drive and parking, and a slate roof element behind. **Changed:**
   the back of the building and its sign.
6. https://commons.wikimedia.org/wiki/File:Brittainhallgeorgiatech2.jpg (1280 px; Excaliburhorn, 2007, public domain)
   - `REFS/c06_brittain_2007.jpg`. **Showed:** a raised, nearly frontal view from the west over the trees: tower,
   front, the old (pre-2020) mottled buff-grey slate roof, the brick forecourt and entry steps, the skyline.
   **Changed:** roof depth against the front; marked the old roof colour as out of date.
7. https://commons.wikimedia.org/wiki/File:Brittainhallinnovatorfaces.jpg (843×443; Excaliburhorn, 2007, public
   domain) - `REFS/c07_brittain_faces.jpg`. **Showed:** the ten carved stone heads in two rows of five, in medieval
   caps with name bands, pale grey-buff stone. **Changed:** corbel detail and stone colour.
8. https://hg.gatech.edu/sites/default/files/2024/07/15/_U2A8967.jpg (from GT news node 675529, 19 Jul 2024; the
   original was 20 MB, downscaled locally to 1280×853) - `REFS/hg_2024_U2A8967.jpg`. **Showed:** a bright autumn view
   from the north-west lawn steps: tower, north half of the front, variegated grey-purple slate roof (post-2020), stone
   tablets between the window bays, arcade, lamp posts; a dormered dorm to the right; the Bank of America Plaza spire
   left of the tower. **Changed:** current roof colour, parapet and tracery details, brick samples, viewpoint B3.
9. https://hg.gatech.edu/sites/default/files/2026/08/12/773542357_1487091103456022_4093767866879632856_n.jpg (GT news
   node 691632, 12 Aug 2026; 2048×1366, downscaled to 1280) - `REFS/hg_brittain_2026.jpg`. **Showed:** the renovated
   hall from the balcony, looking south: dark timber arched-brace trusses, cream walls, tall lancet windows, wrought-iron ring chandeliers, tables, and the great window at the end. **Changed:** interior description;
   confirmed the great window is at the south end.
10. https://dining.gatech.edu/sites/default/files/styles/main_image_/public/main_image/2026-08/18C10302-P7-005.jpg
    (1400×750, downscaled to 1280) - `REFS/dn_brittain_2026.jpg`. **Showed:** a close view of the great south window
    from inside. **Changed:** window description and colours.
11. Esri World Imagery tiles, zoom 19
    (`server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`), stitched locally with
    the OSM outline in red and a 50 m local grid - `REFS/sat_brittain_ov.jpg`. **Showed (plan only):** a pitched roof
    strip on the west, flat roofs with plant on the east, the lawn to the west, Techwood Drive. **Changed:** hall width
    estimate and the split between roof types.
12. Crop of item 8 with a 50 px grid - `REFS/crops/g_brittain_2024_tower.jpg`. **Showed:** the tower and the north
    front close up. **Changed:** detail list (parapet, small windows, oriel, tablets, arcade); sample boxes.
13. Crop of item 2 at 2× - `REFS/crops/g_c02_tower.jpg`. **Showed:** tower, oriel, entrance and north gable.
    **Changed:** sample boxes for brick `#C8A490` / `#CCAA96`, stone `#E9E0D1` and slate `#676F77`.
14. Crop of item 4 - `REFS/crops/g_c04_bricks.jpg`. **Showed:** the brick bond. **Changed:** samples for bricks,
    headers and mortar.
15. Crop of item 10 (made after the context reset) - `REFS/crops/g_brittain_window.jpg`. **Showed:** the window
    clearly enough to count 7 lancets. **Changed:** lancet count.
16. Crop of item 4 - `REFS/crops/g_c04_plaque_date.jpg`. **Showed:** "BRITTAIN HALL / APRIL 28, 1933" (last digit
    worn). **Changed:** plaque date.

### Inferred (no photo or source)

- Exact heights (tower ≈ 22 m, ridge ≈ 16 m, eaves ≈ 10.5 m) and the roof pitch: estimated from photo proportions.
- Hall width of 12–14 m: from the satellite roof split, not from a plan.
- The left (north) half of the front copies the right half (trees hide part of it in c01).
- What the south gable looks like outside, and whether the stained glass reads from outside at night.
- No floodlighting on the tower.

### Open questions

- DESIGN.md fixes the game date at 10 October. In 2026 that is a Saturday, when the real Brittain is closed (it opens
  weekdays only, since August 2026). Should Brittain still be open as the neutral supply point on game day?

---

## North Avenue Dining Hall ("Nav")

### Identity

- **Official name:** North Avenue Dining Hall (OSM `name`; `alt_name` "North Ave. Dining Hall"; GT building number
  191A). Tech Dining's page calls it "North Ave Dining Hall".
- **Nickname:** "Nav" (Wikipedia: "colloquially referred to as Nav"). Some guides write "NAV".
- **Opened:** soft opening 19–24 June 2011 (about 600 meals a day); full opening for fall semester 2011, with a grand
  opening on 31 August 2011 (GT news nodes 68531 and 103481).
- **Firsts (GT news 2011):** the first dining hall Georgia Tech Dining designed and built itself; the first new hall
  since Woodruff (1985); the first 24-hour dining hall on campus (open 24 hours on weekdays at launch).
- **Design firm:** MAKE Architecture, formerly Menefee + Winer. **Builder:** Juneau Construction (Juneau project
  page).
- **Certifications and awards:** LEED Gold (GT news 2011 says it was built to LEED Gold; GT news 2012 says the North
  Avenue Apartments project earned LEED Gold; Tech Dining calls it "LEED Certified"). Atlanta Urban Design Commission
  Award of Excellence (2012) for the North Avenue / Centennial Olympic Park Drive / Techwood Drive corner: the UDC
  statement says the addition "creates a vibrant street wall and the public space at the corner" (GT news, 10 Jul
  2012). ABC National Excellence in Construction Eagle Award and an ABC of Georgia Excellence in Construction Award
  (Juneau page).
- **What it is:** an all-you-care-to-eat hall on the ground floor of North Avenue Apartments North. Those apartments
  were built to house athletes at the 1996 Olympic Games and became Georgia Tech housing in 2007 (GT news 2012). Juneau
  "expanded and renovated the existing space" with a 20,000 sq ft addition, on a tight site that wraps around and
  extends under the occupied 10-storey dorm. The site earlier held outside restaurants (GT news 2012; a Technique
  headline seen in search, "Dining Hall may replace Wingnuts", was not opened).
- **Seats:** 325 in 2011 (GT news); "over 400 visitors" indoors and outdoors (Juneau); 150 more seats were added in
  July 2024, when Brittain closed (GT news 2024). In 2012 it served more than 12,000 students a week, and before the
  dining hall the building's street presence "was described as 'less than welcoming'" (GT news 2012).
- **At opening:** stations included the Grill (burgers and curly fries), Pizza & Pasta, World Fare, Wok, Pho, and a
  regular dim sum menu. Under a "Dining by Design" concept every station had its own brand, with "a modern, retail
  feel" (GT news, June 2011).
- **Today (Tech Dining page, Dec 2026):** vegan and vegetarian, stir fry, grill, deli, pizza & pasta, made to order.
  Open Mon–Fri 07:00–23:00, Sat–Sun 09:00–21:00. During 2024–25 it ran 24 hours Mon–Thu (GT news 2024).
- **Address:** 120 North Avenue NW.
- **OSM:** `relation/4041026` (multipolygon; outer ways `way/303454525` and `way/178718869`). The dorm above is
  `relation/4041025` "North Avenue Apartments North" (10 levels, world.json h 32 m).
- **Location:** centroid (world.json ring) lat 33.7710379, lon -84.3913372, x 554.5, z 400.5. North Avenue runs along
  its **north** side (road centreline z ≈ 372). The Techwood Drive / Centennial Olympic Park Drive intersection is at
  its north-west corner (x ≈ 488, z ≈ 372).

### Size

- **Footprint (world.json ring):** 1,458 m². Bounding box 67.7 m east–west (x 525.0–592.7) by 26.9 m north–south
  (z 386.7–413.6). It has four parts:
  1. **Glass addition along North Avenue:** x 525–581, z 387–396, about 56 × 9 m. Its north face has three shallow
     projecting bays, each 8.5–9 m wide and 1.3–2.2 m deep (x 541.9–550.5, 555.6–564.1, 569.1–577.9). These bays come
     from the OSM outline; the photos do not show them clearly.
  2. **West glass box:** x 525–534, z 388–411, about 9 × 23 m. It wraps the west end of the dorm and faces the corner
     plaza. Its south-west edge is cut on a diagonal, from (525.5, 411.1) to (536.8, 413.6).
  3. **The ground floor of the dorm's north wing:** x 534–581, z 396–414.
  4. A small strip at the east end: x 581–593, z 395–399.
- **Height (estimates):** the pavilion's flat white lid is about 9 m (±1.5) above the corner plaza at the west end.
  The glazing has two tiers: a tall lower tier and a clerestory band, together about 6.5 m, plus a lid about 1 m deep.
  Scale comes from people on the stairs and the stair risers in hg_nav_udc and ju_06. Inside, the long room is
  split-level (ju_12, ju_13), so the floor steps up toward the east.
- **Ground:** the corner plaza is at y ≈ 5.0, and North Avenue rises east to y ≈ 9.9 at x 593. So the floor is
  reached by broad stairs and a ramp at the west end, and is closer to sidewalk level at the east end (inferred from
  the DEM and the photos).
- **The dorm above:** 10 storeys, h 32 m (OSM levels, world.json). Its north wing sits directly on top of Nav's inner
  part.

### Massing and roof

- Nav is a **low glass pavilion under a thin white flat lid**. It wraps the north and west sides of the base of a
  10-storey red-brick dorm. From the street it reads as the glass plinth of the tower.
- The lid cantilevers about 2–3 m beyond the glass. Its white fascia is about 1 m deep and wraps the corners (ju_06,
  hg_nav_udc).
- At the west end, the glass box sits on a red-brick plinth. Broad concrete stairs with stainless-steel cable rails
  climb to it from the corner plaza. A long ramp with stainless rails rises along the plinth on the right (hg_nav_udc).
- **Green roof:** sedum trays edged with river rock cover the lid. The green roof runs right up against the dorm's
  north brick wall (ju_05). The builder says many foods used in the hall are grown on this roof ("farm-to-table").
  The part shown in ju_05 is ornamental sedum only, so the food-growing area, if any, was not seen.
- **The dorm above (context):** red brick, cream precast bands and corner quoins, punched windows, a curved glass bay
  stacked up the floors near the north-west corner, gabled ends with parapets, and dark grey roofs (hg_nav_udc, ju_06,
  ju_08a, c09).

### Materials and colours

| Material | Base | Main | Top | Evidence |
|---|---|---|---|---|
| White lid (fascia, coping) | `#D9D9D4` | `#E8E8E4` | `#F4F4F0` | hg_nav_udc fascia sampled bright `#E2EBE8`; ju_06 |
| Lid soffit (white, always in shade) | | albedo `#D6D5CF` (reads about `#8F8A81`) | | g_nav_udc soffit `#8F8A81` |
| Curtain-wall glass, day | `#22312F` (tree reflections) | `#557276` | `#7F9BA0` (sky reflection) | sampled `#0A160F` low and `#587578` high |
| Mullions | | `#C8CCCD` | | by eye, ju_06 and hg_nav_4 (white / clear aluminium) |
| Brick plinth and retaining walls | `#7C4435` | `#985744` | `#AE6A52` | plinth sampled `#94624F`, normalised |
| Dorm brick (above) | `#84432F` | `#A45A40` | `#B86E52` | sampled `#A87662` (hazy), normalised |
| Dorm precast bands and quoins | `#C7B8A2` | `#D6C7B1` | `#E3D7C3` | sampled `#CEBCA9` |
| Dorm roofs | | `#5E646B` | | by eye, c09 (the sampled `#99A3AB` was sky glare) |
| Stairs, concrete | | `#CFCFCB` | | sampled `#D0D2CF` |
| Stainless rails | | `#B5B9BC` | | by eye |
| Plaza brick pavers | `#8E4A39` | `#A85C47` | `#BE7058` | sampled `#CE9B89` (sunlit, bright), normalised |
| Grey paver circle in the plaza | | `#BDBBB2` | | sampled `#C8C6BC` |
| Green roof | `#8A5A3C` (rust sedum) | `#A3B046` (yellow-green sedum) | | by eye, ju_05; river-rock border `#C9BBA2` |

**Seen through the glass** (by eye from ju_12, ju_13 and hg_nav_6; these also set the night glow): carpet in blues
`#1F4E9E`, teal `#1D8E9C` and purple `#4A3A8E`; warm wood-slat ceiling `#B98049`; white round columns `#F2F2EE`; a long
backlit glass wall along the split level that grades from blue `#3E8EF0` to teal `#3FD0C0`. The servery (ju_09, ju_11)
has a curved purple glass-tile band `#6A2C8E` carrying station names, blue mosaic `#2F6FC8`, bamboo counters `#C99A5A`
and grey subway tile.

### Openings

- **Curtain wall** along North Avenue and around the west box: full height, with a tall lower tier of big panes
  (mullions at about 1.5 m), a transom, and a clerestory band above. Silver/white aluminium frames (ju_06).
- **Ground treatment:** red-brick plinth and retaining walls with planting beds (grasses) at the west end; street trees
  and a planting strip along North Avenue (ju_08a, ju_13).
- **Entrances:** the main approach is up the west stairs and ramp from the corner plaza. **The door itself is not
  clearly visible in any photo.** I assume it is at the top of the stairs on the west or north-west face (about x 525,
  z 398). An east-end door at sidewalk level is possible but not seen.

### Interior visible from outside

By day the glass mostly reflects trees and sky. You glimpse white columns, a warm wood ceiling and blue carpet. At
night the whole long room shows: the glowing blue-teal backlit glass along the split level, warm ceiling light, and
people at tables (ju_08a).

### Signs

- I saw **no exterior name sign** in any building photo (hg_nav_udc, ju_06, ju_08a).
- Tech Dining's wordmark for the hall (dn_nav_logo) is "NORTH AVE" with "dining hall" below, in black and white. It is
  a brand mark: do not reproduce it in the game.

### Signature features, ranked by what reads from 20–60 m away

1. A long, low, all-glass pavilion under a thin white flat lid with a deep overhang, running about 56 m along North
   Avenue.
2. The 10-storey red-brick dorm rising directly behind and above it; Nav reads as its glass base.
3. The west glass box with broad concrete stairs and cable rails rising from the corner plaza.
4. The brick plinth, ramp, red-brick plaza and round grey paved circle at the North Ave / Techwood corner.
5. Two-tier glazing with silver mullions and a crisp white fascia line.
6. Through the glass: blue carpet, a wood ceiling and the blue-teal glowing wall, strongest at night.
7. Street trees along North Avenue in front of the glass.
8. The sedum green roof, visible only from above or from the dorm windows.

### Viewpoints

| # | Spot | lat, lon | x, z | Ground y | Eye | Heading | Matches |
|---|---|---|---|---|---|---|---|
| N1 | South sidewalk of North Ave at the Techwood / Centennial Olympic Park Dr corner | 33.771223, -84.391948 | 498, 380 | ≈ 5.0 | 1.6 m | ≈ 105° (east-south-east) | hg_nav_udc and g_nav_udc: the glass box NW corner bears ≈ 108° and the Bank of America Plaza ≈ 96°, so it appears just left of the box, as in the photo. ju_06 is a closer view of the same corner. |
| N2 | North sidewalk of North Ave, opposite the middle of the pavilion (approximate) | 33.771404, -84.391116 | 575, 360 | ≈ 8.8 | 1.6 m | ≈ 210° (south-south-west) | ju_08a (night) |

Elevated reference: ju_05 was taken on the green roof, looking east along North Avenue.

### Night

ju_08a, at blue hour, shows the whole glass front glowing warm yellow, with green, blue and teal accent light inside
(the backlit wall). The underside of the lid is lit by downlights. Lit dorm windows stack above. Use this as the main
night reference.

### Photos viewed

1. https://commons.wikimedia.org/wiki/File:North_Avenue_Apartments,_Georgia_Tech.jpg (1280×410; JJonahJackalope,
   2 Nov 2019) - `REFS/c09_north_ave_apts.jpg`. **Showed:** the brick North Avenue Apartments with grey roofs and
   gables, seen from Bobby Dodd Stadium, with the Midtown and Downtown skyline. The dining pavilion itself is hidden.
   **Changed:** dorm context only (brick, dark roofs).
2. https://hg.gatech.edu/sites/default/files/images/11e3001-p1-023_0.jpg (GT news node 139611, 10 Jul 2012; Tech
   Dining also uses this image; local copy 1280×849) - `REFS/hg_nav_udc.jpg`. **Showed:** the west glass box and
   stairs from the corner plaza; the white lid; the brick plinth and ramp; the red-brick plaza with its grey circle;
   the dorm above (red brick, cream precast, curved glass bay, gables); North Avenue on the left; the Bank of America
   Plaza beyond. **Changed:** the main reference for massing and materials; colour samples; viewpoint N1.
3. https://hg.gatech.edu/sites/default/files/images/dininghall-1_0.jpg (GT news node 68531, June 2011) -
   `REFS/hg_nav_1.jpg`. **Showed:** a cook at a station with grey subway tile, stainless steel, a glass sneeze guard
   and a purple-blue tile base. **Changed:** interior palette.
4. https://hg.gatech.edu/sites/default/files/images/dininghall_-_4_0.jpg (node 68531) - `REFS/hg_nav_4.jpg`.
   **Showed:** diners by the full-height glass (white mullions inside) on blue/teal/purple carpet; outside, a brick
   dorm across North Avenue and construction trucks (2011). **Changed:** mullion colour; carpet colour.
5. https://hg.gatech.edu/sites/default/files/images/dininghall-6_0.jpg (node 68531; 956×1280) - `REFS/hg_nav_6.jpg`.
   **Showed:** the interior with a wood-slat ceiling, linear lights, cone pendants, and the split level edged with
   stainless rails and blue-glowing backlit glass. **Changed:** night glow colours.
6. https://juneaucc.com/wp-content/uploads/922_05_GT-768x576.jpg - `REFS/ju_05.jpg`. **Showed:** the green roof:
   sedum trays (yellow-green and rust) with a river-rock border against the dorm's brick wall, white coping, a small
   teal-glass box, North Avenue below on the left, Downtown towers ahead. **Changed:** the roof is a green roof
   against the tower; sedum colours; the "food grown here" claim is not visible.
7. https://juneaucc.com/wp-content/uploads/922_06_GT--e1580401078658-800x600.jpg - `REFS/ju_06.jpg`. **Showed:** a
   close view of the west box corner: two-tier glazing, silver mullions, the deep white lid cantilever, cable-rail
   stairs, the brick base, and the dorm's brick and curved glass bay above. **Changed:** glazing tiers, lid depth,
   mullion colour.
8. https://juneaucc.com/wp-content/uploads/922_08a_GT_sans_window-1-1-e1580401364328-800x600.jpg -
   `REFS/ju_08a.jpg`. **Showed:** a blue-hour view from North Avenue: the long glass front glowing, coloured accent
   light inside, the lit lid soffit, the dorm above with lit windows. **Changed:** the night section; viewpoint N2.
9. https://juneaucc.com/wp-content/uploads/922_09_GT-Copy-800x600.jpg - `REFS/ju_09.jpg`. **Showed:** the servery: a
   curved purple glass-tile band with station signs (Chef's Station, WOK, World Fare), bamboo counters, terrazzo,
   grey tile. **Changed:** interior palette.
10. https://juneaucc.com/wp-content/uploads/922_11_GT-800x600.jpg - `REFS/ju_11.jpg`. **Showed:** the Pizza/Pasta
    station under a blue mosaic drum, with a bamboo counter and a stainless hood. **Changed:** interior palette.
11. https://juneaucc.com/wp-content/uploads/922_12_GT-1-768x576.jpg - `REFS/ju_12.jpg`. **Showed:** the lower dining
    level along the glass: white round columns, wood-slat ceiling, blue/teal carpet, and the backlit glass wall at the
    ramp glowing from blue to teal. **Changed:** what shows through the glass.
12. https://juneaucc.com/wp-content/uploads/922_13_GT-copy-800x600.jpg - `REFS/ju_13.jpg`. **Showed:** a view from the
    upper level down the long, narrow room along the glass, with North Avenue traffic outside. **Changed:** confirmed
    the split level and the long narrow room.
13. https://juneaucc.com/wp-content/uploads/922_16_GT-768x576.jpg - `REFS/ju_16.jpg`. **Showed:** an interior stair:
    terrazzo steps, bamboo wall, wood ceiling, pendants, stainless rails. **Changed:** interior only.
14. Esri World Imagery mosaic (zoom 19) with OSM outlines and the local grid - `REFS/sat_nav_ov.jpg`. **Showed (plan
    only):** the dorm's gabled roof over most of the Nav outline, a shaded strip along North Avenue, the corner plaza.
    **Changed:** Nav is the dorm's base plus an addition, not a free-standing building.
15. Crop of item 2 with a grid - `REFS/crops/g_nav_udc.jpg`. **Showed:** the corner in detail. **Changed:** samples:
    fascia `#C5B29F` / bright `#E2EBE8`, soffit `#8F8A81`, glass `#587578` / `#0A160F`, plinth `#94624F`, dorm brick
    `#A87662`, precast `#CEBCA9`, plaza `#CE9B89`, stairs `#D0D2CF`, circle `#C8C6BC`.
16. https://dining.gatech.edu/sites/default/files/styles/medium/public/logos/2023-07/North%20Avenue%20800x600.jpg
    (220×63) - `REFS/dn_nav_logo.jpg`. **Showed:** the Tech Dining wordmark "NORTH AVE / dining hall" in black and
    white. **Changed:** nothing in the model; noted as a brand mark not to copy.

### Inferred (no photo or source)

- The pavilion height (≈ 9 m above the plaza) and lid depth: from photo scale only.
- The door position at the top of the west stairs; a possible east door.
- The floor steps up eastward with the street (DEM plus the split level seen inside).
- The three projecting bays on the North Avenue front come only from the OSM outline.
- Where food is grown on the roof, if anywhere.

### Open questions

- Nav is the base of the 10-storey North Avenue Apartments North (`relation/4041025`). Should the Nav landmark also
  build that tower, or only the glass pavilion, leaving the tower to the general building pass?

---

## West Village Dining Commons ("Willage")

### Identity

- **Official name:** West Village Dining Commons (OSM, the architects). Tech Dining calls it "West Village Dining
  Hall". On campus it is "West Village".
- **Nickname:** "Willage" (Wikipedia: "colloquially known as Willage"; a GT student wiki also uses it).
- **Opened:** August 2017, for fall semester (Wikipedia; Technique 2017).
- **Replaced:** Woodruff Dining Hall ("Woody's"), the old West Campus buffet, which closed in 2017. Woodruff is now
  CREATE-X (OSM `way/178717767`). West Village was built on a parking lot in front of Caldwell and Folk halls
  (Wikipedia).
- **Design:** design architect Lake|Flato (San Antonio); architect of record, interiors and environmental graphics
  Cooper Carry (Atlanta); landscape Koons Environmental Design; structure Uzun+Case; water strategy Biohabitats;
  lighting David Nelson Associates; contractor Juneau (Lake|Flato and Cooper Carry pages).
- **Size and cost:** about 50,000 sq ft (Lake|Flato: 49,982 sq ft conditioned plus 6,400 sq ft unconditioned), $23.7
  million (Cooper Carry). Seats 600+. It holds seven food venues, four classrooms designed for music rehearsal, offices,
  meeting rooms and study space. The ground floor is grab-and-go retail and a bakery, the 2nd floor the main dining
  floor, the 3rd floor a café with outdoor porches (Lake|Flato). It is part of the "Eco Commons" stormwater landscape.
- **Awards:** AIA Georgia Honor Award; AIA San Antonio Merit Award (2018); SCUP/AIA-CAE Excellence in Architecture
  Honorable Mention (2019); IIDA Best of Best (2019).
- **Operation history:** opened with five Tech Dining venues and two national restaurants: a Panera on the 1st floor
  and a Starbucks on the 3rd, with the main Tech Dining floor on the 2nd (Technique 2017). A web-search summary (the
  2021 release itself was not opened) says that in 2021 Tech moved to self-operated dining, West Village became an
  all-you-care-to-eat hall with new stations, and its bakery began running 24/7. Treat this as unverified; the current
  Tech Dining hours (below) are not 24/7.
- **Today (Tech Dining page, Dec 2026):** stations Ginger & Spice (Asian), The Leaning Tower of Tech (Italian), Tech
  Taqueria (Mexican), White & Gold Grill (burgers and fries), Mindful Bytes (healthy), and Ramblin' Coffee and Sweets.
  Open Mon–Fri 07:00–23:00, Sat–Sun 09:00–21:00.
- **Address:** 532 8th St NW.
- **OSM:** `way/516716115` (main block, 3 levels, `amenity=food_court`, `operator=Aramark`, an out-of-date tag) and
  `way/516716114` (music wing, 2 levels).
- **Location:** main-block centroid lat 33.7793401, lon -84.4048443 (x -695.3, z -517.5). Music-wing centroid lat
  33.7791846, lon -84.4044595 (x -659.7, z -500.3).
- **Neighbours:** 8th Street NW to the north (z ≈ -552), with the Eighth Street Apartments across it; McMillan Street
  to the east (x ≈ -633); Folk and Caldwell residence halls to the south; the Curran Street parking deck to the west;
  Hefner, Armstrong and Fulmer halls to the east and south-east.

### Size

- **Main block (OSM):** 1,722 m², bounding box 38.8 m east–west by 48.2 m north–south (x -715.1 to -676.3, z -541.2
  to -493.0). The north face is at z ≈ -541; the east (courtyard) face is at x ≈ -677.
- **Music wing (OSM):** 492 m², 30.0 × 17.6 m (x -674.4 to -644.5, z -509.0 to -491.4). It joins the main block's
  south half on the east side.
- **Plan:** an L. The inside corner is a courtyard of about 40 × 40 m that opens north-east toward 8th Street and
  McMillan Street.
- **Heights (estimates):** the main block has 3 storeys; the top of the canopy roof is ≈ 15.5 m above the north-east
  entrance and the main roof ≈ 13 m. The music wing has 2 storeys and its canopy is ≈ 10 m. (World.json bakes 12.8 m
  and 9.0 m.) The canopy overhangs about 4–6 m on the north and east sides (estimated from dn_wv_main, lf_N13 and the
  satellite mosaic, where the white roof extends past the OSM outline to the north).
- **Ground:** the site slopes. The north-east corner is at y ≈ 4.0, the centre ≈ 5.3, the south-west corner ≈ 9.6; 8th
  Street at the corner is ≈ 1.5–2.6. Lake|Flato describes a sloping site with "bridges, and open air stairs"; Cooper
  Carry says bridges from the 2nd and 3rd floors connect to campus on all sides.

### Massing and roof

- The main block is a three-storey steel-and-glass box under a **huge, thin, flat canopy roof**. Tall, slender
  white round columns rise the full height to carry it, with a deep overhang. The canopy deck underneath is
  light-coloured corrugated metal on white steel beams (lf_N21, dn_wv_main). On top it is a white membrane roof
  (satellite).
- **East (courtyard) face:** fully glazed on all three floors, with stacked terraces ("porches") on levels 2 and 3
  behind white perforated-metal guards. Steel X-bracing shows behind the glass (lf_N11, cc_3, cc_4).
- **North (8th Street) side:** a tall solid wall of silver vertical metal panels with a narrow vertical slot window,
  next to the glazing. The entrance is at the north-east corner, under a beam carrying the "WEST VILLAGE" letters
  (dn_wv_main, lf_N13, cc_2).
- **Music wing:** two storeys, light-grey vertical corrugated metal above a dark-framed glass storefront, a thin flat
  canopy with a white fascia carried on white round columns, and a small corner terrace upstairs. A buff/tan brick core
  rises above its roof (c10).
- **Courtyard:** lawn, a long rectangular water feature (a basin with a fountain) near the main block's east face, a
  gravel café terrace with tables and chairs, paved plazas with steps, and a planted rain garden with a ramp along
  8th Street (cc_1, lf_N5, lf_N13).
- Bridges and open-air stairs: described in the sources but **not seen in my photos**. Given the slope, they are
  probably on the south and west sides (inferred).

### Materials and colours

| Material | Base | Main | Top | Evidence |
|---|---|---|---|---|
| White steel (columns, canopy edge, beams) | `#B4B6B8` (shaded side) | `#DADAD5` | `#EEEEEA` | cc_1 sunlit column `#D3CCC1`; c10 `#A7A9B7` (overcast); dn_wv_main `#BDBEC2` |
| Canopy underside (corrugated deck) | | albedo `#D0D0CB` (reads about `#8F8D86`) | | lf_N21, dn_wv_main by eye |
| Perforated guard panels | `#C6C7C5` | `#DEDDD8` | `#E8E6E1` | cc_1 lit parapet `#D3CBC4`; dn_wv_main `#BCBEC4` |
| Silver corrugated metal siding | `#7F858E` | `#9EA3AB` | `#BEC2C8` | c10 `#6E7385` / `#888A94`; dn_wv_main wall metal `#9FA6B4` |
| Glass, day | `#2E3A3E` | `#4E6268` | `#8DA3AE` | by eye |
| Mullions | | `#4B4843` | | by eye (charcoal / bronze-grey; the sampled `#9C9483` mixes in glass) |
| Buff/tan brick cores | `#A57E5E` | `#C39A75` | `#D6B08B` | c10 sampled `#D1AB8A` |
| Wood (entry vestibule, interior) | | `#B47A45`; OSB panels `#C9A267` | | by eye, g_cc2_sign and cc_4 |
| "WEST VILLAGE" letters | | `#5E5246` by day; `#C9A56A` lit at dusk | | dn_wv_main letters `#64594E`; cc_2 by eye |
| Concrete paving | | `#B8B5AD` | | cc_1 `#908D86` (shade) |
| Gravel café terrace | | `#9D9E98` | | cc_1 `#80817B` |
| Courtyard lawn | | `#6E8A3C` | | cc_1 `#656335` (late light) |
| Water basin | | `#3B4648` | | by eye |
| Café chairs | | blue `#2D7FB8`, green `#8DBF3A` | | by eye, cc_1 and lf_N5 |
| Sidewalk brick bands (8th St) | | `#A5573F` | | by eye, lf_N13 |
| Black lamp posts (lantern heads) | | `#1E1E1E` | | by eye |

**Seen through the glass** (cc_4, cc_5, lf_N27, lf_N30, cc stairs): OSB-clad booths and walls `#C9A267`; yellow
`#D8C62A`, lime `#9CC93A`, orange `#E07A2E` and plum `#7A2F4E` chairs; white exposed structure; big ceiling fans; white
dome pendants; yellow and yellow-green tile `#C9C23A` at the "Local Chef" servery; orange/yellow words painted on stair risers. All by eye.

### Openings

- **East face:** floor-to-ceiling curtain wall on all three floors, with dark mullions and steel X-bracing visible
  inside, set back behind the terraces.
- **North face:** the silver panel wall with a vertical slot, glazing, and the north-east corner entrance: glazed doors
  in a wood-lined vestibule under the letter beam (g_cc2_sign).
- **Music wing:** a ground-floor storefront with dark frames and glass doors; glazing wrapping its upper corner;
  corrugated metal elsewhere. A blue parcel locker stands by its door (c10).
- **Bridges at levels 2 and 3 and open-air stairs:** from the sources only, not photographed.

### Interior visible from outside

The courtyard face is all glass, so all three floors read as one big lit shelf: warm wood booths, colourful chairs,
pendant lights, white steel and the X-braces. In lf_N5 (about 2017–18) a Starbucks logo shows on the 3rd floor; it is
not known whether it is still there. From the terraces there are views of the Midtown skyline (cc_4; Cooper Carry;
Technique 2017).

### Signs

- **"WEST VILLAGE"** in capital letters stands on top of a horizontal beam over the north-east corner entrance, at
  first-floor ceiling height under the 2nd-floor terrace. The letters read correctly from 8th Street (lf_N13, cc_2,
  dn_wv_main) and backwards from the courtyard side (lf_N5), so they face roughly north / north-east toward the
  street. By day they are dark bronze; at dusk they are lit warm gold.
- Tech Dining's own logo for the hall (dn_wv_logo) is navy and gold ("W" and "VILLAGE" in navy, a big gold "EST", in
  a navy frame). It is a brand mark: do not reproduce it. Its colours happen to match the game's gold-for-Willage
  idea.

### Signature features, ranked by what reads from 20–60 m away

1. The giant thin flat canopy floating over the whole three-storey block on tall slender white columns, with a deep
   overhang.
2. The glazed courtyard face with stacked terraces and white perforated guards.
3. The "WEST VILLAGE" letters over the north-east corner entrance.
4. Silver corrugated and vertical metal cladding, including the tall solid panel wall with its slot.
5. The courtyard: lawn, long water basin, gravel café terrace, rain garden along 8th Street.
6. The lower two-storey music wing to the south-east with its own thin canopy.
7. Warm wood and colourful furniture glimpsed through the glass; glowing at night.
8. Black lantern lamp posts and brick-banded sidewalks along 8th Street.

### Viewpoints

| # | Spot | lat, lon | x, z | Ground y | Eye | Heading | Matches |
|---|---|---|---|---|---|---|---|
| W1 | South sidewalk of 8th St at the McMillan St corner | 33.779634, -84.404225 | -638, -550 | ≈ 1.5 | 1.6 m | ≈ 230° (south-west) | lf_N13 (early evening), cc_2 (dusk); dn_wv_main is a closer view of the same corner, about 20 m further west |
| W2 | Middle of the courtyard lawn | 33.779408, -84.404355 | -650, -525 | ≈ 3.0 | 1.6 m | ≈ 265° (west) | lf_N11 (golden hour), cc_3 (dusk): music wing on the left, 8th Street dorm on the right |

Elevated references: c10 was taken from an upper terrace of the main block looking south-east at the music wing. c08
looks north across 8th Street from an upper level. lf_N5 looks north-west from the music wing's upper level.

### Night

The glazed courtyard face glows warm on all three floors (cc_3, lf_N5). The canopy soffit is lit. The letters are
lit warm. The black lantern lamp posts along 8th Street have orange street lighting beyond (cc_2, lf_N5).

### Photos viewed

1. https://commons.wikimedia.org/wiki/File:Eighth_Street_South_Apartments,_Georgia_Tech,_2026-11-23.jpg (1280 px;
   ElToAn123, taken 19 Nov 2026, CC BY-SA 4.0) - `REFS/c08_8th_south_from_wv.jpg`. **Showed:** from West Village's
   upper level looking north across 8th Street: a four-storey red-brick dorm with stone trim and gabled parapets, and
   the street and crosswalk below. **Changed:** what the courtyard and terraces face.
2. https://commons.wikimedia.org/wiki/File:West_Village_Dining_Commons,_Georgia_Tech,_2026-11-24.jpg (1280 px;
   ElToAn123, 19 Nov 2026) - `REFS/c10_wv_music.jpg`. **Showed:** a raised view of the music wing: light-grey
   corrugated metal, white round columns, a thin canopy with a white fascia, a dark-framed storefront, an upper corner
   terrace, a buff-brick core on the roof, Caldwell Hall behind, the Bank of America Plaza spire far left.
   **Changed:** music-wing materials; samples for corrugated metal, column, canopy edge and buff brick.
3. https://lakeflato.b-cdn.net/wp-content/uploads/2024/12/15009_P_N5_board-480x720.jpg - `REFS/lf_N5.jpg`.
   **Showed:** dusk, looking north-west: the glazed east face with terraces under the canopy, a Starbucks logo on the
   3rd floor, the "WEST VILLAGE" letters seen from behind at the north-east corner, the water basin, the café terrace,
   the lawn, 8th Street with orange lights, a brick dorm beyond. **Changed:** which way the sign faces; courtyard
   layout; night look.
4. https://lakeflato.b-cdn.net/wp-content/uploads/2024/12/15009_P_N11_board-720x480.jpg - `REFS/lf_N11.jpg`.
   **Showed:** golden hour from the lawn: the three-storey glazed courtyard face with X-bracing, the music wing on the
   left, a brick dorm on the right. **Changed:** the courtyard elevation; viewpoint W2.
5. https://lakeflato.b-cdn.net/wp-content/uploads/2024/12/15009_P_N13_board-720x480.jpg - `REFS/lf_N13.jpg`.
   **Showed:** an early-evening view (sky still light, lamps and interiors lit) from 8th Street at McMillan: the
   north-east corner with the canopy, stacked terraces, the
   letters, lamp posts, the rain garden and ramp, sidewalk brick bands, the music wing on the left. **Changed:**
   viewpoint W1; signage.
6. https://lakeflato.b-cdn.net/wp-content/uploads/2024/12/15009_P_N21_board-720x480.jpg - `REFS/lf_N21.jpg`.
   **Showed:** an upper covered porch along the glass, the canopy's underside, and the music wing across the lawn.
   **Changed:** canopy underside and porch depth.
7. https://lakeflato.b-cdn.net/wp-content/uploads/2024/12/15009_P_N23_board-576x720.jpg - `REFS/lf_N23.jpg`.
   **Showed:** white stair risers painted with large orange and yellow words (CAPPUCCINO and ESPRESSO are legible) and
   OSB treads; I could not tell where this stair is. **Changed:** interior graphics only.
8. https://lakeflato.b-cdn.net/wp-content/uploads/2024/12/15009_P_N27_board-720x480.jpg - `REFS/lf_N27.jpg`.
   **Showed:** the same scene as cc_4: upper dining with OSB booths and X-braced glass. **Changed:** interior palette.
9. https://lakeflato.b-cdn.net/wp-content/uploads/2024/12/15009_P_N30_board-720x480.jpg - `REFS/lf_N30.jpg`.
   **Showed:** the same scene as cc_5: the "Local Chef" servery. **Changed:** interior palette.
10. https://lakeflato.b-cdn.net/wp-content/uploads/2024/12/15009_P_N32_board-720x482.jpg - `REFS/lf_N32.jpg`.
    **Showed:** a study room with bookshelves and glass partitions. **Changed:** interior only.
11. https://www.coopercarry.com/wp-content/uploads/2018/04/Georgia-Tech-Dining-Commons-1-1-1024x512.jpg -
    `REFS/cc_1.jpg`. **Showed:** day, from an upper terrace looking north-east over the courtyard: white columns and
    perforated guards, glass walls, a paved plaza, the water basin, the lawn, the gravel café terrace with blue chairs,
    8th Street and the brick dorm across it. **Changed:** courtyard layout; samples for parapet, column, paving,
    gravel and lawn.
12. https://www.coopercarry.com/wp-content/uploads/2018/04/Georgia-Tech-Dining-Commons-2-1-1024x512.jpg -
    `REFS/cc_2.jpg`. **Showed:** a dusk street view like lf_N13: lit letters, a warm wood-lined entry, black lamp
    posts, the music wing on the left. **Changed:** night signage.
13. https://www.coopercarry.com/wp-content/uploads/2018/04/Georgia-Tech-Dining-Commons-3-1-1024x512.jpg -
    `REFS/cc_3.jpg`. **Showed:** a dusk courtyard view like lf_N11, with all three floors glowing. **Changed:** night
    glow.
14. https://www.coopercarry.com/wp-content/uploads/2018/04/Georgia-Tech-Dining-Commons-4-1-1024x512.jpg -
    `REFS/cc_4.jpg`. **Showed:** upper dining with OSB booths, yellow/green/plum chairs, X-braced glazing, the
    skyline. **Changed:** interior palette.
15. https://www.coopercarry.com/wp-content/uploads/2018/04/Georgia-Tech-Dining-Commons-5-1-1024x512.jpg -
    `REFS/cc_5.jpg`. **Showed:** the "Local Chef" servery with OSB and yellow-green tile, and a "Farmhouse" sign.
    **Changed:** interior palette.
16. https://www.coopercarry.com/wp-content/uploads/2018/04/ga-tech-west-vilage_EGD-wall-1024x512.webp (converted to
    JPEG locally) - `REFS/cc_ga-tech-west-vilage_EGD-wall.jpg`. **Showed:** a hand-lettered "quiet" wall in many
    languages, black and yellow. **Changed:** interior only.
17. https://www.coopercarry.com/wp-content/uploads/2018/04/georgia-tech_west-village-dining-2-1024x512.webp -
    `REFS/cc_georgia-tech_west-village-dining-2.jpg`. **Showed:** a servery with jar shelves and a "Fresh Bread"
    bicycle mural. **Changed:** interior only.
18. https://www.coopercarry.com/wp-content/uploads/2018/04/georgia-tech_west-village-dining-revised-1024x512.webp -
    `REFS/cc_georgia-tech_west-village-dining-revised.jpg`. **Showed:** a study area with a lettered wall and
    bookshelves. **Changed:** interior only.
19. https://www.coopercarry.com/wp-content/uploads/2018/04/georgia-tech_west-village-dining-stairs-1024x512.webp -
    `REFS/cc_georgia-tech_west-village-dining-stairs.jpg`. **Showed:** an interior feature stair with orange and
    yellow words on the risers, OSB walls and booths. **Changed:** interior only.
20. https://dining.gatech.edu/sites/default/files/styles/main_image_/public/main_image/2023-08/51746329430_608cbce266_o_0.jpg
    (1400×750, downscaled to 1280) - `REFS/dn_wv_main.jpg`. **Showed:** a bright day at the north-east corner: the
    giant canopy, tall columns, terraces, the silver panel wall with its slot, the letters, a crowd at the entrance.
    **Changed:** canopy scale; samples.
21. Esri World Imagery mosaic (zoom 19) with OSM outlines and the local grid - `REFS/sat_wv_ov.jpg`. **Showed (plan
    only):** white membrane roofs, the courtyard north-east of the main block, 8th Street with parked cars to the
    north, Folk and Caldwell to the south. **Changed:** the L-shaped plan and the courtyard position; the canopy
    overhang to the north.
22. Crop of item 20 with a grid - `REFS/crops/g_wv_main.jpg`. **Changed:** samples (stair metal `#675B59`, wall metal
    `#9FA6B4`, letters `#64594E`, parapet `#BCBEC4`, column `#BDBEC2`).
23. Item 11 with a grid - `REFS/crops/g_cc1.jpg`. **Changed:** samples (parapet `#D3CBC4`, column `#D3CCC1`, paving
    `#908D86`, gravel `#80817B`, lawn `#656335`, brick across 8th St `#85624A`).
24. Zoom on the sign in item 12 - `REFS/crops/g_cc2_sign.jpg`. **Showed:** the letters standing on top of a beam over
    the wood-lined entry, and lantern lamp posts. **Changed:** sign position and material.
25. https://dining.gatech.edu/sites/default/files/styles/medium/public/logos/2023-08/West%20Village%20800x600.jpg
    (220×120) - `REFS/dn_wv_logo.jpg`. **Showed:** the Tech Dining navy-and-gold "WEST VILLAGE" wordmark. **Changed:**
    nothing in the model; noted as a brand mark not to copy.

### Inferred (no photo or source)

- All heights, the canopy overhang and the column spacing (a rough guess of 8–9 m along the east face; not measured).
- The positions of the bridges and open-air stairs.
- Whether Starbucks (seen in lf_N5) is still in the building.
- The exact facing of the letter beam: north or north-east. The photos show it reads from the 8th Street side.

### Open questions

- None that only the user can answer.

---

## Nav vs Willage: the rivalry

### What it is

"Nav" (North Avenue Dining Hall, East Campus) and "Willage" (West Village, West Campus) are Georgia Tech's two
everyday all-you-care-to-eat dining halls. They are open every day of the week; Brittain is weekday-only. The rivalry
is **informal student culture**: which hall is better, and by extension East Campus against West Campus. It shows up
mostly in nicknames and meme pages. I found **no official event or institutional rivalry**.

What the evidence supports:

- **Nicknames are real and established.** Wikipedia's main-campus article uses "Nav" and "Willage"; a GT student wiki
  ("Food around Campus") calls West Village "Willage"; the Technique uses "Willage" in a 2025 article.
- **The meme rivalry is real (2025).** The Technique (about September 2025, "The everyday student behind
  @onlywillage") reports a student satire Instagram page started in February 2025 under the name "Willagebarstool".
  Its early posts were memes about Willage that poked fun at North Avenue. Within two months, the "Navbarstool" account
  asked it to change its name. It became "Mr. Willage" (@onlywillage), reached more than 6,000 followers and about
  2.6 million views a month, and moved on to general campus and sports memes. Barstool-style parody pages exist for
  dorms too: a search snippet shows a Cloudman Hall page listing @navbarstool as a contact (snippet only, not opened).
- **A social-media debate format probably exists.** A web-search summary mentioned a TikTok post where students debate
  "Village (Willage) vs. Navigator (Nav)". The TikTok page returned no content to me, so this is **unverified**.
- **The geography is real.** East Campus holds all the fraternity and sorority houses and most freshman dorms
  (Wikipedia). Nav sits at its southern edge, at North Avenue by Bobby Dodd Stadium, with Brittain across the street.
  Willage is the only dining hall on West Campus. The two are 1.5 km apart in a straight line.

### The two halls side by side

| | Nav | Willage |
|---|---|---|
| Side of campus | East Campus (freshman dorms, Greek houses, Bobby Dodd Stadium) | West Campus (upper-class dorms and apartments, School of Music) |
| Opened | Fall 2011 | Fall 2017 |
| Building | glass pavilion at the foot of a 10-storey 1996 Olympic Village dorm | award-winning glass-and-metal "porches" under one giant roof |
| Claim to fame | first hall Tech Dining built itself; first 24-hour hall; LEED Gold; green roof | Lake|Flato design; skyline terraces; doubles as a study spot ("mini-Clough", Technique 2017); music rehearsal rooms |
| Food now | stir fry, grill, deli, pizza & pasta, vegan / vegetarian, made to order | Ginger & Spice, Leaning Tower of Tech, Tech Taqueria, White & Gold Grill, Mindful Bytes, Ramblin' Coffee and Sweets |
| Food then | 2011: pho, wok, dim sum, World Fare, curly fries | 2017: food court with Panera and Starbucks; long lines; a $9 cap per swipe |
| Hours (Dec 2026) | Mon–Fri 07–23, Sat–Sun 09–21 | same |
| Neighbour | Brittain, 150 m away across North Ave | nothing; the nearest other hall is 1.45 km away |

### Memes and typical arguments

Sourced:

- Willage memes "poking fun at North Avenue" (Technique 2025, above).
- In its first semester (Technique, "Students Speak: West Village", 2017), Willage was praised for its views of
  Midtown from the balconies, the calm water fountains in the green space below, and its study rooms. It was criticised
  for long waits at peak hours, the $9-per-swipe cap with small portions, and losing Woody's unlimited buffet.
- When Brittain closed in July 2024, Nav took the load: 24 hours Mon–Thu, 150 extra seats, Brittain's executive chef
  (GT news 2024). Technique headlines seen in search, but not opened: "North Avenue dining hall closed to fix kitchen
  leak", "North Ave. Dining Hall cuts service", "One of three Tech dining halls closes indefinitely".
- Brittain's 2026 healthy, fryer-free menu was chosen "to differentiate it from North Avenue Dining across the street"
  (alumni page, paraphrase).

Typical arguments. These are **inferred**: built from the facts above, not from quoted student posts.

1. **Distance and loyalty.** You eat where you live. East Campus (most freshmen) means Nav; West Campus means
   Willage. Walking 1.5 km across campus for a meal is a statement.
2. **Looks.** Willage is the pretty one: glass, porches, skyline, a fountain. Nav is a glass box under a dorm on busy
   North Avenue. (Both lose to Brittain's Hogwarts hall.)
3. **Hours and late nights.** Nav's 24-hour history (2011, and 2024–25) against Willage's bakery (24/7 per a 2021
   release, unverified).
4. **Food.** The menus overlap (pizza, grill, Asian, healthy), so fights come down to stations: Nav's stir fry and
   pizza-pasta against Willage's Tech Taqueria and Leaning Tower of Tech.
5. **Lines and crowds.** Willage's early lines (2017) against Nav's crowds after Brittain closed.
6. **Vibe.** Willage doubles as a study lounge with music rehearsal upstairs. Nav is next to the stadium: game-day
   fuel.

### Official events

None found for "Nav vs Willage". Searches of Georgia Tech news, the Tech Dining site and the Technique turned up only
general Tech Dining events. These were a "Taste of Tech Dining" tasting where students cast thousands of votes for
favourite foods (search summary only), and an old Technique headline about dining halls competing in a sustainability
contest ("GT Dining hosts environmentally friendly competition", not opened). Nothing is held between the two halls.

### Team identities for Dining Wars (proposal)

These are design suggestions built on the facts above. Colours follow DESIGN.md (Nav navy, Willage Buzz Gold).

**Team Nav: "The Night Shift"**
- Colours: Navy `#003057`; white `#FFFFFF` (the white lid); accent: the teal-blue glow of Nav's backlit glass,
  `#3FB8E8`.
- Home base: the foot of Nav's west stairs on the corner plaza (x 514, z 395).
- Personality: old reliable, never sleeps (the first 24-hour hall), East Side pride, game-day crowd from Bobby Dodd,
  Olympic Village roots.
- Emblem idea: the pavilion silhouette (a glowing glass bar under a white lid) or a crescent moon over a lid.
- Food ammo: curly fries (Nav's 2011 grill), pizza slices, stir-fry boxes. Special: "pho-ton torpedo" (pho was Nav's
  headline station in 2011).

**Team Willage: "The Willagers"**
- Colours: Buzz Gold `#EAAA00`; canopy white `#EEEEEA`; accent warm wood `#B47A45`. (The real Tech Dining wordmark for
  West Village is navy and gold, so gold already feels right.)
- Home base: the north-east corner under the "WEST VILLAGE" letters, at 8th and McMillan (x -678, z -544).
- Personality: the new kids (2017), porch-sitters with a skyline view, West Side, "everyone under one roof", a little
  artsy (music rehearsal upstairs).
- Emblem idea: the floating canopy, a flat slab on thin columns, or a big "W".
- Food ammo: tacos (Tech Taqueria), fresh bagels and buns (the bakery), pizza from the Leaning Tower of Tech. Special:
  "the Leaning Tower", a toppling pizza stack.

**Brittain: neutral ground** (DESIGN.md: supplies)
- A 1928 great hall that both sides agree is beautiful. The supplies can mirror its real 2026 menu: smoothies (Smoothie
  Lab, a speed boost), Dole Whip (cool-down or heal), baked fries (ammo refill; Brittain has "no fryer"), salad (Green
  Bytes, a shield).
- Real hours are Mon–Fri 11:00–23:00. If the game clock models weekdays, Brittain could be shut on weekends (see the
  open question in the Brittain section).

### Flavour text bank

Short lines; each fact is sourced above.

- NAV: "Est. 2011. Tech Dining's first dining hall built from scratch."
- NAV: "Ten floors of 1996 Olympic Village above your head. Eat like an athlete."
- NAV: "First 24-hour dining hall on campus. The Night Shift remembers."
- NAV: "There's a garden on the roof. Mostly sedum. Don't eat the sedum."
- WILLAGE: "Opened 2017 on what used to be a parking lot. You're welcome, West Campus."
- WILLAGE: "Three floors of porches. One very large roof."
- WILLAGE: "Music rehearsal upstairs. Dinner comes with a soundtrack."
- WILLAGE: "W stands for Willage."
- BRITTAIN: "1928. Ten stone faces are watching you eat."
- BRITTAIN: "The great window was a student project. So is your food fight."
- BRITTAIN: "No fryer since 2026. The fries are baked. Make peace with it."
- CAPTURE: "Nav is 1.5 kilometres that way. Willage is always closer."

### Keep out of the game

- Real students' names, the real meme accounts' names and handles, and their artwork. Invent parody names instead.
- Tech Dining logos and wordmarks (dn_nav_logo, dn_wv_logo), per DESIGN.md's no-official-logos rule.
- Search results showed news of an October 2025 incident at West Village: shots fired during a dispute between two
  staff members, with no injuries reported. Do not reference it. Keep the food fight cartoonish, with food only and
  no weapons.

### Photos viewed (this topic)

None specific to the rivalry. The two Tech Dining logos are listed under Nav (item 16) and Willage (item 25).

### Inferred

- The "typical arguments" list, the team names, emblems, ammo mapping and flavour lines (design proposals).
- That a "Nav vs Willage" debate exists on TikTok (search summary only).
- Walking time between the halls: about 20–25 minutes along real paths (straight line 1.5 km).

### Open questions

- May flavour text mention the student meme culture in general terms (for example "barstool-style meme pages"), or
  should the rivalry be fully fictionalised?

---

## Sources read

Map and terrain:
- OpenStreetMap via the project cache `data/raw/osm_core.json` and baked `data/world.json` (ODbL); `data/terrain.bin.gz`.
- Esri World Imagery tiles (zoom 19), for plan only.

Brittain:
- Wikipedia, "Brittain Dining Hall" (API extract): https://en.wikipedia.org/wiki/Brittain_Dining_Hall
- Georgia Tech Alumni Association, "Brittain Dining Hall" (read through a fetch summary):
  https://www.gtalumni.org/news/georgia-tech-traditions/brittain-dining-hall.html
- Robert M. Craig, "Brittain Dining Hall", SAH Archipedia: https://sah-archipedia.org/node/10682 (WebFetch got a 403;
  curl worked)
- GT News, "Hidden Georgia Tech: Daisy's Apartment" (2018):
  https://news.gatech.edu/archive/features/hidden-georgia-tech-daisys-apartment.shtml
- GT News, "Hidden Georgia Tech: Architectural Details, Part I":
  https://news.gatech.edu/archive/features/hidden-georgia-tech-architectural-details.shtml
- GT News, Brittain reopening, 12 Aug 2026: https://hg.gatech.edu/node/691632
- GT News, Brittain closure, 19 Jul 2024: https://hg.gatech.edu/node/675529
- Tech Dining, Brittain location page: https://dining.gatech.edu/location/brittain-dining-hall-0

Nav:
- GT News, 6 Jun 2011 preview: https://hg.gatech.edu/node/103481
- GT News, 24 Jun 2011 soft opening: https://hg.gatech.edu/node/68531
- GT News, 10 Jul 2012 UDC award: https://hg.gatech.edu/node/139611
- Juneau Construction project page:
  https://juneaucc.com/project/georgia-institute-of-technology-north-avenue-dining-hall
- Tech Dining, North Ave location page: https://dining.gatech.edu/location/north-ave-dining-hall

Willage:
- Lake|Flato, "Georgia Tech West Village Commons": https://lakeflato.com/higher-education/georgia-tech-west-village-commons
- Cooper Carry, "Georgia Tech, West Village Dining Commons": https://www.coopercarry.com/?p=401
- Tech Dining, West Village location page: https://dining.gatech.edu/location/west-village-dining-hall
- Technique, "Students Speak: West Village" (2017): https://nique.net/life/students-speak-west-village

Rivalry and general:
- Wikipedia, "Main campus of the Georgia Institute of Technology" (API extract):
  https://en.wikipedia.org/wiki/Main_campus_of_the_Georgia_Institute_of_Technology
- Technique, "The everyday student behind @onlywillage" (about Sep 2025):
  https://nique.net/life/the-everyday-student-behind-onlywillage
- Technique, "An inside look at Tech's Dining Halls and Services" (older, Sodexo era):
  https://nique.net/life/an-inside-look-at-techs-dining-halls-and-services
- Technique site search pages (headlines only): https://nique.net/search?query=willage, `...?query=dining%20hall`,
  `...?query=west%20village`, `...?query=north%20avenue`, `...?query=nav`, `...?query=navbarstool` (no results)
- GT student wiki, "Food around Campus" (fetch summary): https://gtae.gitbook.io/ams/miscellaneous/food-around-campus
- Tech Dining home and hours pages: https://dining.gatech.edu/ and
  https://dining.gatech.edu/dining-locations/hours-operation
- Web-search summaries only, with the underlying pages not opened: the 2021 Tech Dining relaunch (West Village from
  food court to all-you-care-to-eat; 24/7 bakery); Fox 5 Atlanta and UWIRE, October 2025 (the West Village incident);
  an Instagram snippet for a Cloudman Hall parody page; a TikTok discover page title.
- Tried and failed: Reddit r/gatech search (blocked); TikTok (no content returned).

## Corrections from the builders (photo-checked)
- Brittain: four hall bays (windows) per side, not three. The pitched roof (z 220.6-265.5, 45 m), the OSM front and the window spacing in c06, c03 and hg_2024 (about 4.6 m) agree.
- Brittain viewpoint B3 at (497, 210) is inside a generic dorm block in the sim. Use (515, 222.5) on the north-west lawn walk.
