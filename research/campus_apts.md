# Campus apartments: research notes

Reference research for `src/landmarks/campus_apts.js` (slug `campus_apts`): Georgia Tech's on-campus
**apartment-style and suite-style** housing. Researched 2 December 2026. Facts only, no code.

## Scope and conventions

- **What is in.** Every on-campus building whose "Building Style" on housing.gatech.edu is *Apartment* or *Suite*
  (location pages for AY 2026-27, `https://housing.gatech.edu/locations/<slug>`, listed in
  `https://housing.gatech.edu/location-sitemap.xml`; beds from `https://housing.gatech.edu/rates-fees`). Ranked by
  beds; 14 entries kept: North Avenue Apartments as four buildings, plus ten complexes.
- **What is out, and who has it.**
  - SQ5 (Square on Fifth) belongs to the `sq5` landmark. Private off-campus student towers, such as THE HIVE seen
    behind the NAA bus loop, belong to `student_apts`.
  - The North Avenue Dining Hall pavilion `r4041026` belongs to `dining` (research/dining.md). This file covers the
    seam only (see NAA North).
  - Traditional halls are out: Fitten, the other West Campus and East Campus dorms, and the new Peterson Hall.
  - Harris Hall (Suite, 94 beds) is left out to stay at 14 entries (see Open questions).
- **Openings 2020-2026.** The location sitemap lists 48 location pages. The 29 for apartment and suite buildings,
  Harris and Peterson were read in full; the other 19 are Traditional halls on the rates page. The only building new
  in that window is the **Bud and Val Peterson Residence Hall** (PTN, 920 Curran St NW, 8 floors, 860 beds, ribbon
  cutting August 2026). It is *Traditional*, so it is not kept, and it is **missing from OSM and world.json**. No new
  apartment-style hall opened in 2020-2026 (inferred from the sitemap).
- **Coordinates.** `x = (lon + 84.39733) * 92530.6` (+x east), `z = -(lat - 33.77466) * 110574` (+z south).
  Headings are compass degrees, 0 = north, clockwise. Centroids, rings and OSM heights (`h`) come from
  `data/world.json`.
- **Ground.** Ground `y` comes from `data/terrain.bin.gz`, decoded as in `src/core/data.js` (bilinear), and is given
  as min / median / max under each ring. The engine stands a building on its ring's median.
- **Heights.**
  - *Main roof* means the eave, cornice or parapet of the main mass, measured above the main entrance grade.
    *Highest* means the ridge, gable peak or tower top.
  - Every real height is **inferred**: housing.gatech.edu floor lists times about 3.0 m per floor, plus a taller
    base, checked against photos. Nothing was measured.
  - Floor "0" on housing pages means a garden level that is exposed on the downhill side.
- **Colours.** Picked by eye from sunlit areas, then made slightly cleaner and more saturated. They were cross-checked
  with a PIL sampler over masked brick, stone and roof pixels; the text names the raw medians where it helps. Each
  material gets three values: shade / sunlit / sunlit light.
- **Light.** DESIGN.md uses 10 October from 16:30 EDT.
  - At 16:30 the sun is at altitude 30°, azimuth 236° (SW). At 17:30 it is at 19°, 247°.
  - West- and south-facing walls are lit. North Avenue faces, and NAE's face on the Connector, are in shade.
- **Photos.**
  - Photos are stored outside the project in
    `REFS = /private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/campus_apts/`,
    with crops in `REFS/crops/`.
  - **38 images were opened:** 36 photos and 2 satellite mosaics, plus 12 crops made from them. Each one is listed
    under the building it shows.
  - Third-party photos are reference only. Do not copy them into the game.

### Ranking by residents (beds, AY 2026-27)

| # | Complex | Beds | Style | Floors (housing pages) | Built | Kept entry |
|---|---|---|---|---|---|---|
| 1 | North Avenue Apartments | 1,991 | Apartment | NAE 1-13, NAN 1-10, NAS 1-8, NAW 1-5 | 1995 | 4 entries |
| 2 | Eighth Street Apartments | 650 | Apartment | ESE 1-4, ESS 0-4, ESW 0-4 | 1995 | yes |
| 3 | Woodruff North and South | 560 | Suite | 1-5 each | 1984 | yes |
| 4 | Tenth and Home A-G | 529 | Apartment (graduate and family) | A 1-7, B 2-7, C 1-6, D-G 1-4 | 2005 | yes |
| 5 | Nelson-Shell | 430 | Apartment | 0-4 | 1992 (renovated 2013) | yes |
| 6 | Center Street North and South | 352 | Apartment | CSN 1-5, CSS 0-3 | 1995 | yes |
| 7 | Graduate Living Center | 347 | Apartment | 1-6 (no elevator) | 1992 | yes |
| 8 | Crecine | 327 | Apartment | 1-5 | 1995 | yes |
| 9 | Maulding | 249 | Apartment | 0-4 | 1995 | yes |
| 10 | Zbar | 228 | Apartment | 1-4 | 1995 | yes |
| 11 | Fourth Street Houses (Goldin, Stein, Hayes, Gray) | 96 | Apartment | 1-3 | 1955 / 1995 | yes |
| 12 | Harris | 94 | Suite | 1-4 | 1926 | no |

Bed split for the multi-building complexes:

| Complex | Beds per building |
|---|---|
| North Avenue | NAE 653, NAS 586, NAN 582, NAW 170 |
| Eighth Street | ESE 214, ESS 188, ESW 248 |
| Woodruff | N 280, S 280 |
| Tenth and Home | A 153, B 29, C 54, D 64, E 63, F 104, G 62 |
| Center Street | CSN 160, CSS 192 |
| Fourth Street Houses | 24 each |

### One kit of parts for the 1990s halls

GT's Olympic-legacy feature (`https://news.gatech.edu/features/2026/07/georgia-techs-olympic-legacy`) says GT
"built seven apartment-style residence halls for $108.3 million" to house Olympic Village athletes. They are Center
Street, Crecine, the Fourth Street Houses, Maulding and Zbar, Eighth Street, Nelson-Shell and North Avenue. (The
housing pages date Nelson-Shell to 1992 and Goldin House to 1955.)

All of them use one vocabulary, so one builder function with per-building parameters fits:

1. Red brick walls, often with darker brick band courses or a darker brick base.
2. Cream cast stone for the base course, one or two belt courses, the cornice, corner quoins, and window sills and
   heads.
3. Steep hipped roofs in dark grey asphalt shingle or slate, broken by steep cross gables facing the street. The
   gables carry stone coping and an oculus, a round plaque, an arched window or three slit louvers.
4. Stacked white-framed bay windows, canted or square, two to eight storeys tall.
5. One feature per building at a corner or entrance: a cylindrical turret or drum (Center Street, Crecine, GLC), a
   full-height glass corner bay (NAA), or a semicircular porch (Nelson-Shell).
6. Paired punched windows with white frames and glass `#3E4F5C`. Floor-to-floor is about 3.0 m.

Woodruff (1984, flat-roofed modern brick) and Tenth and Home (2005, flat roofs with white flying canopies) are the
exceptions.

---

## North Avenue Apartments (complex: site, North Avenue frontage, courtyard)

**Identity.**
- *Name and address.* North Avenue Apartments, 120 North Ave NW. Housing codes NAE, NAN, NAS and NAW. Students say
  "North Ave" or "NAA". The dining hall in NAN's base is "Nav".
- *History.*
  - Built 1995 as Olympic Village athlete housing for the 1996 Games.
  - It was then Georgia State University's student village until 2007.
  - It transferred to GT on 8 March 2007 and has housed GT students since fall 2007.
  - NAE and NAW were renovated in 2011.
- *Architect.* **Niles Bolton Associates** (`https://www.nilesbolton.com/north-ave-apartments`): master planning,
  programming, architecture and site planning; client the Board of Regents, University System of Georgia.
- *Programme (same page).*
  - 738,327 sf on 8.5 acres: two high-rise and two mid-rise apartment buildings with 473 four- and six-bedroom units.
  - Two parking structures (800 cars), 17,500 sf of retail, a landscaped plaza, a recreation center, a post office
    and a central energy plant.
  - The page describes "large vertical bay windows, gabled roofs, a courtyard and city views".
- *Beds.* 1,991.
- *Unverified.* A staff remark, seen only in search snippets, says the towers were the first GT buildings taller than
  Tech Tower.
- *OSM ids in the complex.*
  - Kept: `r4041025` NAN, `w43891014` NAE, `w43890921` Recreation Center ("North Avenue Apartments Gym"),
    `w43890968` NAS, `w43891100` South Parking Deck, `w43890894` NAW, `w43890922` (unnamed pavilion).
  - Not ours: `r4041026` Nav (dining).

**Site.**
- *Bounds.* The block is about 105 m wide and 300 m long:
  - North: North Ave, centreline z ≈ 372.
  - East: the Downtown Connector, centreline x ≈ 629.
  - West: Centennial Olympic Park Dr, centreline x ≈ 479.
  - South: the south parking deck at z 643-680.
- *Layout.* Four towers frame a terraced courtyard:
  - NAN on the north and north-east, 10 floors.
  - NAE on the east along the Connector, 13 floors.
  - NAS, an L in the south-west, 8 floors.
  - NAW on the west along CoPD, 5 floors.
  - The Recreation Center joins NAN's slab to NAE, so the east side reads as one continuous wall along the Connector.
- *Ground.*
  - High in the north: NAN's pad is y ≈ 9.8, and the courtyard stairs at (535, 480) are at y ≈ 9.5.
  - About 8 m lower in the south: the oval lawn is at y ≈ 1.9 and NAS at y ≈ 0.2.
  - The corner plaza at North Ave and CoPD is at y ≈ 5-6.
  - So the courtyard steps down from north to south in terraces.

**North Avenue frontage (the face toward Bobby Dodd Stadium).** From west to east along the south side of North
Ave (source: `nb_naa_03` and its crops `nb03_front` and `nb03_nan`, `c_naa_bobbydodd`, the satellite mosaics):

1. **Corner plaza** at North Ave and Centennial Olympic Park Dr (≈ 488-525, 375-412):
   - Brick-paved, with trees and a small square glass kiosk (inferred lift or stair, ≈ 4 × 4 m).
   - NAW's north end stands back at z ≈ 413. A full-height faceted glass bay with white mullions on its north-west
     corner faces the corner.
2. **Nav's pavilion** (dining agent) on the sidewalk line, x 525-593, z 387-413:
   - Glass walls and a green sedum roof with a white metal fascia, plus a white flat canopy at its west end.
   - East of that, a row of planted roof boxes edged in blue glass.
   - The lid is about 9 m above the corner plaza.
3. **NAN's north wing** rises right behind the pavilion (x 534-581, north face at z ≈ 396):
   - **Six brick storeys above Nav's lid**, with a cream belt course two storeys below the eave and a cream cornice.
   - Above that, a big dark grey hipped roof with **two steep cream-coped cross gables facing North Ave** and two
     square brick stair or lift overruns with cream caps.
   - A full-height faceted glass bay marks the wing's north-west corner at ≈ (536, 398), standing directly over
     Nav's glass box.
   - Stacked white bays run up the north face.
4. **NE corner block** at x 581-600:
   - Flat roof with a cream cornice, about one storey higher than the wing's eave.
   - Behind it, NAN's 10-storey main slab and its square central tower step up.
   - East of x ≈ 600, North Ave starts across the Connector.

Bobby Dodd Stadium's south end zone faces the frontage across North Ave. Two photos show NAA from that side:
- From the stadium (`c_naa_bobbydodd`, looking south over the south scoreboard), NAA reads as a **wall of red brick
  towers**:
  - Dark grey hipped roofs and many steep cream-coped gables.
  - The low gabled blocks (NAN's north wing and NAW) in front of the 10- and 13-storey slabs (NAN and NAE).
  - Stacks of white bays.
  - The Downtown skyline beyond, and the brown EMORY tower to the left.
- From Crosland Tower (`c_bd_from_crosland`), the gabled roofs show past the stadium's south stands, in front of
  Downtown.

At 16:30 the North Ave faces are in shade. The sun at 236° lights NAW's west face, the west sides of the glass corner
bays and the west slopes of the gables.

**Courtyard and site pieces.** Each piece goes with whichever entry owns the nearest wall.
- *Plaza.* A terraced plaza of concrete with brick bands, cone topiaries in brick planters, black lantern lamp posts
  and bronze railings, with stairs down from NAN's entry level toward the lawn (`h_nae_1`, `h_nas_2`).
- *Oval lawn.* At ≈ (540, 560), ringed by curved, stepped brick seat walls. A sand volleyball court lies on its east
  side.
- *Teal pavilion.* `w43890922`: a pyramid roof on brick piers, ≈ 7 m square and rotated, at (528, 488) beside the
  drop-off.
- *Second teal canopy.* Hipped and tent-like, at ≈ (550-561, 431-440), north of NAN's west stub. It is not in OSM; it
  shows in the z20 satellite and in `nb03_front` (inferred shape).
- *Stinger drop-off loop.* A round planter at ≈ (497-535, 500-520), reached from CoPD. `c_naa_stinger` has GPS
  (497, 500).
- *Other site pieces.* The Recreation Center goes with NAE and the south parking deck with NAS.

**Materials and colours (all four towers).**
- Brick field: `#84432F` / `#A45A40` / `#B86E52`. Sampled sunlit medians: #946658 (aerial), #AE6B57 (`h_naw_1`).
  These match dining.md's dorm brick, so the Nav seam does not show.
- Cream cast stone (ground storey, belt courses, cornices, quoins, gable copings, window heads): `#C7B8A2` /
  `#D6C7B1` / `#E3D7C3`. Sampled medians: #D2C3AF and #DEC7B1.
- Roofs, dark grey asphalt shingle: `#54585E` / `#5E646B` / `#6C7177`. Sampled sunlit roof: #747376.
- Bay frames and mullions: white `#EEEEEA` / `#F6F6F2`. Glass `#3E4F5C`, sky reflection `#6F8696`.
- Teal metal (Recreation Center roof, pavilion roof, teal canopy, small caps on NAW's bays): `#3E8F84` / `#52A99B` /
  `#69C1B3`. The aerials sample brighter (#60D0C6) and older ground photos darker (#44625D).
- Buff split-face block (Recreation Center walls, the colonnade at NAN's entry): `#C9B89A` / `#D6C6A8`.
- Lamp posts black `#1E1F21`, railings bronze `#4A3B2C`, plaza concrete `#C8C2B4` with brick bands `#9C5B45`.

**Signage (complex).**
- "RECREATION CENTER" letters on the Recreation Center: blue in `nb_naa_02`, also visible in `h_nae_1`.
- An "N" plaque over NAN's courtyard colonnade (`h_nan_1`).
- No "North Avenue Apartments" name sign was seen on the North Ave frontage.

**Photos viewed (complex-wide).**
- `https://images.squarespace-cdn.com/content/v1/59d5623537c5817ce09196bf/1518704900434-8K9JWNBHM6AW29BFOGEA/NorthAveApartments_03.jpg`
  - `REFS/nb_naa_03.jpg`
  - Niles Bolton aerial from above the North Ave and CoPD corner, looking SE.
  - Shows Nav's sedum-roofed glass pavilion, NAN's north wing with its corner glass bay, NAN's slab and tower, NAE,
    the Recreation Center's teal roof, NAW and NAS along CoPD (with a Stinger bus), the Connector at left, and the
    Downtown skyline.
  - Crops viewed: `crops/nb03_front.jpg` (the frontage, as described above), `crops/nb03_nan.jpg` (the north wing
    and slab), `crops/nb03_naw.jpg` (NAW's NW glass bay, its stair tower, NAE and the teal roof behind, NAS along
    CoPD).
- `https://images.squarespace-cdn.com/content/v1/59d5623537c5817ce09196bf/1518704896057-TQ46QCE2LSR5VU7OGOKJ/NorthAveApartments_01.jpg`
  - `REFS/nb_naa_01.jpg`
  - Aerial looking east over the whole layout: the towers, the Recreation Center, the pavilions, the drop-off circle,
    the lawn, and NAE's flat mechanical roof between hipped ends.
- `https://images.squarespace-cdn.com/content/v1/59d5623537c5817ce09196bf/1518704882030-TUDS91GP8X9113PPOAG2/NorthAveApartments_BirdsEye.jpg?format=1500w`
  - `REFS/nb_naa_birdseye.jpg`
  - Drone view from the SW looking N/NE: NAS's L and its flat-roofed corner pavilion, NAE along the Connector, and
    the open roof of the south parking deck with cars on it.
- `https://commons.wikimedia.org/wiki/File:North_Avenue_Apartments,_Georgia_Tech.jpg`
  - `REFS/c_naa_bobbydodd.jpg`
  - JJonahJackalope, 2 Nov 2019, CC BY-SA 4.0. From Bobby Dodd Stadium looking south over the south scoreboard (its
    lettering belongs to the stadium agent).
  - Shows NAA as a gabled brick wall with low gabled blocks in front of the 10- and 13-floor slabs, and the EMORY
    tower at left.
  - Crops viewed: `crops/naa_bd_left.jpg`, `crops/naa_bd_right.jpg`.
- `https://commons.wikimedia.org/wiki/File:Bobby_Dodd_Stadium,_Atlanta_skyline.jpg`
  - `REFS/c_bd_from_crosland.jpg`
  - JJonahJackalope, 2019, from Crosland Tower: NAA's gabled roofs beyond the stadium's south end, in front of
    Downtown, right of Bank of America Plaza.
  - Crop viewed: `crops/bdcros_naa.jpg`.
- `https://commons.wikimedia.org/wiki/File:GT_Stinger_2206_Red_2025.jpg`
  - `REFS/c_naa_stinger.jpg`
  - ElToAn123, GPS (497, 500): a Stinger bus in the NAA loop. Behind it is THE HIVE, an off-campus white, red and
    yellow mid-rise (not ours).
- `https://commons.wikimedia.org/wiki/File:Georgia_Tech_from_condo_building_at_Peachtree_St_and_North_Ave.JPG`
  - `REFS/c_gt_from_peachtree.jpg`
  - Daniel Mayer, 2006: Bobby Dodd's east stands, Tech Tower and the smokestack. **NAA is not visible.**
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC5910-FINAL-scaled.jpg`
  - `REFS/h_nan_2.jpg`
  - An NAN interior bedroom with white blinds. Not used.
- Satellite: Esri World Imagery (`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`)
  - `REFS/sat_naa.jpg`: z19 mosaic over x 470-640, z 370-700. Plan and roof forms.
  - `REFS/sat_nan_z20.jpg`: z20 over NAN. Roof forms and the teal canopy. Roofs lean about 8-10 m east of the OSM
    outlines, so use this only for roof form.

---

## NAA North (NAN)

**Identity.**
- *Names.* North Avenue North Apartments, code NAN ("North Ave North"). 582 beds, floors 1-10, built 1995 (Niles
  Bolton).
- *OSM.* `r4041025` "North Avenue Apartments North" (multipolygon).
- *Centroid.* 33.770710, -84.391083 = x 578.0, z 436.8. Area 2,724 m².
- *Footprint.* Three parts in one ring:
  - Main N-S slab: x 580-600, z 399-496 (20 × 97 m).
  - North wing along North Ave: x 533.6-581, z 396-414 (47 × 18 m). It overlaps Nav's ring.
  - West stub into the courtyard: x 559-583, z 450-469 (24 × 19 m).

**Size.**
- *Ground under the ring.* y 8.4 / 9.8 / 9.9.
- *Main slab.* Main roof ≈ 32 m (10 floors). Highest ≈ 38 m at the square central tower; the hip ridges are ≈ 37 m.
- *North wing.* Six storeys above Nav's lid: eave ≈ 27 m and ridge ≈ 33 m above the corner plaza (inferred).
- *NE corner block.* Flat roof ≈ 30 m (inferred).
- *West stub.* 7-8 storeys: eave ≈ 24 m, gable peaks ≈ 29 m (inferred).
- *OSM.* h 32.0, lv 10. That is right for the slab's eave. It is **wrong for the north wing and the stub**, because
  one value covers the whole multipolygon. Split the ring by part when building.
- *Sources.* Housing floor list (1-10); photos `nb03_front`, `h_nan_1`, `c_naa_bobbydodd`.

**Massing and roof.**
- *Slab.* A 20 m deep, 10-storey slab.
  - Cream cast-stone ground storey, brick above, a cream belt course below the top floor, and a heavy cream cornice.
  - Hipped dark grey roof with steep cross gables on the courtyard (west) face.
  - Mid-length, a square tower rises about two storeys above the eave, with a flat roof and a cream cornice.
- *North wing.* Six storeys over Nav's lid, with a big hipped roof:
  - Two cross gables face North Ave, and two square brick overruns with cream caps sit on the roof.
  - The faceted glass corner bay is at the north-west corner.
- *NE corner block.* Flat roof, parapet with a cream cornice, and a tall glass bay strip on its north face.
- *West stub.* Hipped roof with three gables, stacked bays, and a curved colonnade entry at courtyard level (position
  inferred from `h_nan_1`).

**Materials and colours.** As for the complex. Brick `#84432F` / `#A45A40` / `#B86E52`; cast stone `#C7B8A2` /
`#D6C7B1` / `#E3D7C3`; roofs `#54585E` / `#5E646B` / `#6C7177`; teal canopy `#3E8F84` / `#52A99B` / `#69C1B3`.

**Openings.**
- Paired punched windows (≈ 1.1 × 1.5 m, approx.) with white frames and cream heads and sills, on a ≈ 3.0 m storey
  grid.
- Stacked white canted bays, ≈ 2.5 m wide, running 3-8 storeys.
- Arched windows in the top-floor gables. Full-height glazed stair slots.
- At courtyard level, a buff masonry base with a curved colonnade entry. Window-to-wall ratio ≈ 25%.

**Signage.** An "N" plaque over the curved courtyard colonnade (`h_nan_1`, crop `nan1_entry`). None seen on the North
Ave side.

**Signature features (20-200 m), most visible first.**
1. Two heights on North Ave: a 6-storey gabled wing in front of the 10-storey slab and its tower.
2. Dark grey hipped roofs with two steep, cream-coped gables facing North Ave.
3. The full-height faceted glass corner bay over Nav's glass box.
4. Stacks of white bays against red brick.
5. Cream cast-stone base, belt course and heavy cornice lines.
6. The square central tower with a flat cream cornice above the slab's roofline.
7. Two square brick roof overruns with cream caps on the wing.

**Nav seam (`r4041026` and `r4041025`).**
- *The overlap.* NAN's north wing (x 533.6-581, z 396-414) is also Nav's fourth part, "the ground floor of the
  dorm's north wing" (dining.md).
- *Recommendation.* This answers the open question in dining.md.
  - **Nav builds** its pavilion (glass addition x 525-581, z 387-396; west glass box x 525-534; east strip
    x 581-593) and the ground storey under the wing, up to its lid. The lid is ≈ 9 m above the corner plaza
    (y ≈ 5.0-5.8).
  - **campus_apts builds** the north wing of `r4041025` only from Nav's lid upward, with plumb walls on the line
    z ≈ 396. North Ave rises east to y ≈ 9.9 at x 593, but do not step the walls.
  - campus_apts builds the rest of `r4041025` (slab, NE corner block, west stub) from the ground.
- *Colours.* Use dining.md's colours: brick `#84432F` / `#A45A40` / `#B86E52`, precast `#C7B8A2` / `#D6C7B1` /
  `#E3D7C3`, roofs `#5E646B`.

**Viewpoints.**
- *North Ave and CoPD corner*, north sidewalk.
  - (488, 358) = 33.771422, -84.392056; ground y 4.4; eye 1.6 m; heading **124°**.
  - Shows Nav, the north wing, the slab and the tower, and NAE behind.
  - Matches `nb_naa_03` (aerial from above this corner on the same bearing).
- *North Ave north sidewalk at Bobby Dodd's south end.*
  - (560, 356) = 33.771440, -84.391278; y 7.7; eye 1.6 m; heading **180°**.
  - The ground-level version of `c_naa_bobbydodd`.
- *Courtyard lawn.*
  - (548, 520) = 33.769957, -84.391408; y 2.5; eye 1.6 m; heading 30°.
  - NAN's courtyard face, the colonnade and the "N" plaque.
  - Matches `h_nan_1` (direction inferred).

**Night (inferred, no night photos).**
- About half of the windows glow warm (`#FFD7A0`), and the glazed stair slots are lit all night.
- Nav's pavilion glows on North Ave (dining agent).
- The two street gables show against the sky glow from Downtown.

**Photos viewed.**
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0690-FINAL-scaled.jpg`
  - `REFS/h_nan_1.jpg`
  - NAN's courtyard face: buff masonry base, curved colonnade entry with the "N" plaque, the square central tower,
    and arched gable windows.
  - Crop viewed: `crops/nan1_entry.jpg`.
- `REFS/nb_naa_03.jpg` with crops `crops/nb03_front.jpg` and `crops/nb03_nan.jpg`: the north wing over Nav, two
  street gables, overruns, the corner glass bay, the NE flat block, the slab and the tower (complex list above).
- `REFS/sat_nan_z20.jpg`: roof forms of the wing and slab, and the teal canopy.

**Inferred / open questions.**
- The storey counts of the wing (6 over Nav's lid), the stub (7-8) and the NE block are read from one aerial.
- The colonnade's exact position is not known.
- Whether the slab's north end steps down to the NE block's height was not confirmed from the ground.

---

## NAA East (NAE) and the Recreation Center

**Identity.**
- *Names.* North Avenue East Apartments, code NAE ("North Ave East"). 653 beds, floors 1-13, built 1995 (Niles
  Bolton), renovated 2011.
- *OSM.* `w43891014` "North Avenue Apartments East", centroid 33.769483, -84.390943 = x 591.0, z 572.5.
  Recreation Center `w43890921` "North Avenue Apartments Gym", centroid 33.770058, -84.391016 = x 584.2, z 508.8.
- *Footprints.*
  - NAE: x 581.7-600.2, z 520.5-624.2 (18.5 × 103.7 m, 1,791 m²). The east face is 29 m from the Connector's
    centreline.
  - Recreation Center: x 565-602.7, z 496.5-521.5 (38 × 25 m, 905 m²). It touches NAN's slab at z 496 and NAE at
    z 520.5.

**Size.**
- *Ground.* NAE y 1.7 / 3.7 / 6.4; Recreation Center y 5.7 / 7.3 / 9.7.
- *NAE.* Main roof (cornice) ≈ 41 m (13 floors: 4 m base + 12 × 2.95 m + cornice). Highest ≈ 47 m at the gable and
  hip tops, with mechanical units on a flat centre roof. OSM h 41.3, lv 13: right as the cornice, about 6 m short of
  the top.
- *Recreation Center.* Eave ≈ 9 m, ridge ≈ 14 m (a double-height gym, inferred). OSM 14.0 is the ridge.
- *Sources.* Housing floor list; `h_nae_1`, `nb_naa_01`, `c_naa_bobbydodd`.

**Massing and roof.**
- *NAE.* A thin 13-storey N-S slab, the tallest of NAA.
  - Cream base storey, red brick shaft, a cream belt course under the top storey, and a heavy cream cornice.
  - Hipped ends with steep cross gables, and a **flat central roof with mechanical equipment** between the hipped
    ends (`nb_naa_01`).
  - The long east face fronts the Connector; the west face fronts the courtyard.
- *Recreation Center.* A low block with a **teal standing-seam gable roof** whose gable end faces west to the
  courtyard.
  - A curved teal eyebrow canopy over the entry.
  - Buff split-face block walls, dark louvers, and a colonnade of buff square piers.

**Materials and colours.**
- NAE: brick, stone and roof as for the complex.
- Recreation Center:
  - Roof and canopy teal `#3E8F84` / `#52A99B` / `#69C1B3`.
  - Walls buff block `#C9B89A` / `#D6C6A8` / `#E0D2B6`.
  - Louvers `#3B3F44`.
  - Letters: royal blue `#2B4C9B` in the older photo (`nb_naa_02`); inferred, as the current colour is unclear.

**Openings.**
- *NAE.* Paired punched windows; stacked white canted bays rising most of the height; arched windows in the top
  gables (crop `nae1_top`); a cream cast-stone base with arched openings (crop `nae1_base`).
- *Recreation Center.* Glazing under the eyebrow canopy, and louvers in the block walls.

**Signage.** "RECREATION CENTER" in individual letters on the Recreation Center's courtyard side (`nb_naa_02`,
`h_nae_1`). None seen on NAE.

**Signature features (20-200 m), most visible first.**
1. The tallest NAA slab (13 floors): a red brick wall along the Connector.
2. Hipped ends with gables, and the flat mechanical roof between them.
3. A heavy cream cornice and a cream base.
4. Full-height stacks of white bays.
5. The Recreation Center's teal gable roof and curved teal eyebrow canopy.
6. Arched windows in the top-floor gables.

**Viewpoints.**
- *Courtyard stairs.*
  - (535, 480) = 33.770319, -84.391548; ground y 9.5; eye 1.6 m; heading **149°**.
  - Matches `h_nae_1`, which looks SE across the plaza, the sand court and the Recreation Center to NAE.
- *Oval lawn.*
  - (540, 560) = 33.769596, -84.391494; y 1.9; eye 1.6 m; heading 103°.
  - NAE's courtyard face is lit at 16:30 (inferred view).

**Night (inferred).** Warm windows; the Recreation Center's glazing glows teal-white under its canopy. Seen from the
Connector, the east face is a tall field of windows.

**Photos viewed.**
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0693-FINAL-scaled.jpg`
  - `REFS/h_nae_1.jpg`
  - NAE from the courtyard stairs looking SE. Also shows the Recreation Center (sign, teal roof), NAS at right, the
    plaza, the sand court, the lamp posts, and Downtown's Westin.
  - Crops viewed: `crops/nae1_top.jpg` (gables, cornice, bays, arched windows) and `crops/nae1_base.jpg`.
- `https://images.squarespace-cdn.com/content/v1/59d5623537c5817ce09196bf/1518704897857-SR0S2AK3XHDSBX3U9SPV/NorthAveApartments_02.jpg`
  - `REFS/nb_naa_02.jpg`
  - An older ground view of NAE and the Recreation Center, with "RECREATION CENTER" in blue letters.
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0712-FINAL-scaled.jpg`
  - `REFS/h_nas_2.jpg`
  - An elevated view from NAS looking north over the oval lawn: NAE, the Recreation Center, NAN, NAW, the teal
    pavilion and the Midtown skyline.
- `REFS/nb_naa_01.jpg` and `REFS/c_naa_bobbydodd.jpg` (complex list): the flat mechanical roof; NAE as the tallest
  slab.

**Inferred / open questions.** The 47 m top is inferred. Whether the Recreation Center's letters are still blue is
unknown.

---

## NAA South (NAS) and the south parking deck

**Identity.**
- *Names.* North Avenue South Apartments, code NAS ("North Ave South"). 586 beds, floors 1-8, built 1995 (Niles
  Bolton).
- *OSM.* `w43890968` "North Avenue Apartments South", centroid 33.769338, -84.391692 = x 521.7, z 588.5.
  `w43891100` "North Avenue Apartments South Parking Deck", centroid 33.768679, -84.391372 = x 551.3, z 661.4.
- *Footprints.*
  - NAS is an L (2,407 m²): a west wing along CoPD at x 500.7-519.1, z 529.6-625.8, and a south wing at x 518-570,
    z 602-620.
  - The deck is x 511-593, z 643-680 (82 × 38 m, 2,901 m²).

**Size.**
- *Ground.* NAS y -0.7 / 0.2 / 2.0; deck y -0.2 / 0.4 / 3.7.
- *NAS.* Main roof (cornice) ≈ 26 m (8 floors). Highest ≈ 31 m at the gables and hips. OSM h 25.8, lv 8: right as
  the cornice.
- *Deck.* One open roof level ≈ 3.5 m with parked cars (`nb_naa_birdseye`). OSM 3.5 is fine.

**Massing and roof.**
- An 8-storey L. The wings carry hipped dark roofs with steep cross gables and a cream cornice.
- At the **junction of the wings**, at the south-west corner, sits a **square pavilion with a flat roof** and a cream
  cornice. It reads as a short tower from CoPD (`nb_naa_birdseye`).
- A full-height glass stair strip runs on the west wing's courtyard face (`h_nas_1`).

**Materials and colours.** As for the complex.
- Sampled brick on the sunlit courtyard face (`h_nas_1`): #CC886C. This is warm-shifted evening light, so do not use
  it raw.
- Deck: concrete `#B9B4A8` / `#C8C2B4`; striping white.

**Openings.** Paired punched windows, stacked white bays, the glazed stair strip, and arched gable windows.

**Signage.** None seen.

**Signature features (20-200 m), most visible first.**
1. The 8-storey brick L on CoPD with steep gables.
2. The flat-roofed square corner pavilion at the junction.
3. The glass stair strip on the courtyard face.
4. A cream cornice and a cream base.
5. The low open parking deck to the south, with cars on its roof.

**Viewpoints.**
- *Volleyball court.*
  - (550, 575) = 33.769460, -84.391386; ground y 1.9; eye 1.6 m; heading **270°**.
  - The west wing's east face. Matches `h_nas_1`.
- *CoPD east sidewalk* opposite NAS's south-west corner.
  - (478, 640) = 33.768872, -84.392164; y -0.5; eye 1.6 m; heading 48°.
  - The corner pavilion, sunlit at 16:30 (inferred view).

**Night (inferred).** Warm windows and a lit stair strip. Light poles on the deck.

**Photos viewed.**
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0706-FINAL-scaled.jpg`
  - `REFS/h_nas_1.jpg`
  - The west wing's east face from the volleyball court: 8 floors, cornice, gables, the glass stair strip, and
    Centennial Place beyond.
- `REFS/h_nas_2.jpg` (from NAS looking north; listed under NAE).
- `REFS/nb_naa_birdseye.jpg` (the L, the corner pavilion, the deck; complex list).

**Inferred / open questions.** Niles Bolton lists two parking structures (800 cars), but only the south deck is in
OSM. The second may lie under the courtyard (unknown).

---

## NAA West (NAW) and the courtyard pavilion

**Identity.**
- *Names.* North Avenue West Apartments, code NAW ("North Ave West"). 170 beds, floors 1-5, built 1995 (Niles
  Bolton), renovated 2011.
- *OSM.* `w43890894` "North Avenue Apartments West", centroid 33.770583, -84.391832 = x 508.8, z 450.8.
  Pavilion `w43890922` (unnamed), centroid 33.770245, -84.391624 = x 528.0, z 488.2.
- *Footprints.*
  - NAW: x 498.8-518.1, z 412.8-488.9 (19.3 × 76.1 m, 1,278 m²), a N-S bar along CoPD.
  - Pavilion: ≈ 7 m square, rotated (51 m²).

**Size.**
- *Ground.* NAW y 0.1 / 3.0 / 7.8. The courtyard side is higher than CoPD: on the CoPD face, a stone base storey
  shows below floor 1 (inferred).
- *NAW.* Main roof (eave) ≈ 16.5 m. Highest ≈ 22 m at the ridge and the stair tower. OSM h 16.5, lv 5: right as the
  eave.
- *Pavilion.* Eave ≈ 4 m, apex ≈ 8 m (inferred). OSM 10.2 is probably high.

**Massing and roof.**
- A 5-storey brick bar.
  - At the north-west corner, facing the North Ave corner, a full-height faceted glass bay.
  - A square brick stair tower with a cream cap and a vent stack rises above the roof near the middle.
  - Hipped dark roofs with steep gables. The gables carry three slit louvers.
  - Cream stone ground storey.
- *Pavilion.* A teal pyramid roof on brick piers, open sides.

**Materials and colours.** As for the complex.
- Sampled on `h_naw_1`: brick #AE6B57 median, #C37457 light; stone #DEC7B1; roof #686668.
- The small **teal metal caps** on the bay stacks (`c_naa_2007`): `#52A99B`.

**Openings.** Three-storey stacked bays with white frames, paired windows, gable louvers, and the glass corner bay.

**Signage.** None seen.

**Signature features (20-200 m), most visible first.**
1. The glass NW corner bay, lit by the low west sun.
2. The long brick bar along CoPD with steep gables.
3. The square stair tower with a cream cap.
4. The cream stone base storey.
5. Teal caps on the bay stacks.
6. The teal pyramid pavilion at the drop-off (from the courtyard side).

**Viewpoints.**
- *Courtyard plaza.*
  - (535, 450) = 33.770590, -84.391548; ground y 10.0; eye 1.6 m; heading **270°**.
  - Matches `h_naw_1`.
- *CoPD east sidewalk near North Ave.*
  - (478, 395) = 33.771088, -84.392164; y 3.7; eye 1.6 m; heading 151°.
  - The sunlit west face. Matches `crops/nb03_naw.jpg` (aerial on the same bearing).

**Night (inferred).** Warm windows; the glass corner bay glows like a lantern at the corner.

**Photos viewed.**
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0686-FINAL-scaled.jpg`
  - `REFS/h_naw_1.jpg`
  - NAW, 5 floors: cream stone ground floor, brick, three-storey bays, a gable with three louvers, and grey
    shingles.
- `https://commons.wikimedia.org/wiki/File:GeorgiaInstTech_2.jpg`
  - `REFS/c_naa_2007.jpg`
  - Jenstew2012, 2007, from NAS looking north: NAW's bays with small green-teal caps, the teal pyramid pavilion and
    the teal canopy.
- `REFS/crops/nb03_naw.jpg` (complex list).

**Inferred / open questions.** The pavilion's height is not confirmed. On CoPD, NAW may read as six storeys because
of the slope (inferred).

---

## Eighth Street Apartments (ESE, ESS, ESW)

**Identity.**
- *Names.* Eighth Street Apartments East (ESE), South (ESS) and West (ESW); "Eighth Street".
- *Address and beds.* 555 8th St NW. 650 beds (214 + 188 + 248).
- *Built.* 1995 (Olympic Village). Architect not found.
- *Communities.* FYWE (ESE, ESS) and Honors (ESW).
- *OSM.*

  | Building | OSM id | Centroid (lat, lon) | Centroid (x, z) |
  |---|---|---|---|
  | ESE | `w42822497` | 33.780239, -84.404555 | -668.5, -616.9 |
  | ESS | `w42822878` | 33.779893, -84.405149 | -723.5, -578.6 |
  | ESW | `w42822023` | 33.780265, -84.405662 | -771.0, -619.8 |

- *Block.* Curran St (x ≈ -811) on the west, 8th St (z ≈ -552) on the south, McMillan St (x ≈ -632) on the east,
  9th St (z ≈ -653) on the north.
- *Footprints.*
  - ESW: a U opening south-east, x -800 to -722, z -642 to -575 (1,929 m²).
  - ESS: an L along 8th St, x -760 to -684, z -601 to -564 (1,548 m²).
  - ESE: a U opening south, x -699 to -647, z -642 to -575 (1,770 m²).
  - Together they ring a central courtyard.

**Size.**
- *Ground.* ESW y 5.9 / 9.2 / 12.2; ESS y 3.7 / 6.6 / 9.2; ESE y 2.4 / 3.6 / 7.1. The block falls about 6 m from
  north-west to south-east.
- *Heights.* Main roof (eave) ≈ 13.5 m above the entrance grade (4 floors), ≈ 16.5 m on the low side where floor 0
  shows. Highest ≈ 20 m at the gable peaks (inferred).
- *OSM.* h 16.0 (ESE), 15.6 (ESS), 16.3 (ESW): between the eave and the ridge. That is fine as a box, but a hipped
  roof on top of it comes out ≈ 3 m too tall.
- *Sources.* Housing floor lists; `c_ess`, `c_esw`.

**Massing and roof.**
- Four-storey brick ranges (five on the low side) under **steep slate-look roofs**, hipped, with many cross gables
  facing the streets and the courtyard.
- Flat roof wells hold mechanical units (`c_ess`).
- ESW's south-west corner at Curran and 8th is a **corner pavilion with cross gables**.
- ESW's courtyard face has three stepped gables with a round plaque.

**Materials and colours.**
- Brick `#8C4733` / `#A65A42` / `#BC6C50`. Sampled #A3634B median and #B86E51 light (`h_ese_1`).
- **Dark band courses** in the brick, purple-charcoal `#4A3F45` / `#5A4E55`.
- Cast stone `#C2B6A4` / `#D3C7B4` / `#E2D7C5`.
- Weathered slate roof `#5C5A57` / `#6E6A64`, with rust streaks `#8A6A4E` (`c_ess`).
- White window frames `#EEEEEA`.

**Openings.**
- Paired punched windows with cast-stone sills.
- On ESE, bays framed by banded cast-stone pilasters under a stone hood.
- On ESS, flat stone entrance canopies.
- Garden-level windows on the low side.

**Signage.**
- "EIGHTH ST APTS / EAST" on ESE's entrance bay (`h_ese_1`, crop `ese1_sign`).
- "EIGHTH ST APTS / 555 EIGHTH ST / SOUTH" on ESS (`h_ess_1`).
- "EIGHTH ST APTS / 555 EIGHTH ST / WEST" at ESW's SW corner (`c_esw`).
- A Vitruvian Man gable plaque with the word "HUMANITY" (ESS).

**Signature features (20-200 m), most visible first.**
1. The long four-storey brick range along 8th St under steep grey slate roofs with street gables.
2. Dark band courses striping the brick.
3. ESW's cross-gabled corner pavilion at Curran and 8th.
4. Banded cast-stone pilasters and stone hoods framing the bays.
5. The courtyard's three stepped gables with a round plaque.
6. The Vitruvian Man "HUMANITY" plaque, readable only within about 40 m.

**Viewpoints.**
- *8th St, south sidewalk.*
  - (-700, -546) = 33.779598, -84.404895; ground y 5.0; eye 1.6 m; heading **324°**.
  - Matches `c_ess`, which was shot from West Village's upper level at (-689.6, -543.1), eye ≈ 8 m.
  - The south face is sunlit at 16:30.
- *Curran St and 8th St*, SW corner.
  - (-832, -572) = 33.779833, -84.406322; y 11.4; eye 1.6 m; heading **51°**.
  - Matches `c_esw` (GPS); the west face is sunlit.
- *McMillan St.*
  - (-628, -600) = 33.780086, -84.404117; y 1.0; eye 1.6 m; heading 293°.
  - Inferred; no matching photo.

**Night (inferred).** Warm windows; lantern lamps in the courtyard (hammocks, bocce court).

**Photos viewed.**
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0640-FINAL-scaled.jpg`
  - `REFS/h_ese_1.jpg`
  - ESE: dark band courses, a bay framed by banded cast-stone pilasters with a stone hood, and the sign
    "EIGHTH ST APTS / EAST".
  - Crop viewed: `crops/ese1_sign.jpg`.
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0636-FINAL-scaled.jpg`
  - `REFS/h_ess_1.jpg`
  - ESS: the sign, the "HUMANITY" Vitruvian Man plaque, flat stone canopies, and weathered slate.
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0616-FINAL-scaled.jpg`
  - `REFS/h_esw_1.jpg`
  - ESW courtyard: three stepped gables with a round plaque, a bocce court, hammocks and columnar trees.
- `https://commons.wikimedia.org/wiki/File:Eighth_Street_West_Apartments,_Georgia_Tech,_2026-11-20.jpg`
  - `REFS/c_esw.jpg`
  - ElToAn123, CC BY-SA 4.0. The SW corner pavilion with cross gables, the sign, and the long west face on Curran
    St.
- `https://commons.wikimedia.org/wiki/File:Eighth_Street_South_Apartments,_Georgia_Tech,_2026-11-23.jpg`
  - `REFS/c_ess.jpg`
  - ElToAn123, CC BY-SA 4.0, shot from West Village's upper level. The 8th St face: four floors, a steep slate roof
    with rust streaks, mechanical units, gables and a bay.

**Inferred / open questions.** No architect found. Which faces have exposed floor 0 is inferred from the terrain.

---

## Woodruff Residence Hall (North and South)

**Identity.**
- *Names.* George W. and Irene K. Woodruff Residence Hall, North (WDN) and South (WDS); "Woodruff".
- *Address and style.* 890 Curran St NW. Suite style. Built 1984. Architect not found.
- *Beds.* 560 (280 + 280). A 1984 study, seen as a search snippet, gives 550 students with dining.
- *Communities.* Design Bloc (N) and FYWE (S).
- *History.* The two buildings shared the "Woody's" dining hall, which closed in 2017.
- *OSM.*
  - `w178717766` N: 33.779353, -84.406525 = x -850.8, z -518.9.
  - `w178717765` S: 33.778864, -84.406517 = x -850.0, z -464.8.
- *Related, not kept.*
  - `w269845786`: a 3.4 × 57 m strip at x ≈ -825 along Curran St, h 11.2. Probably the covered link (inferred).
  - `w178717767` "CREATE-X" (x -878.6, z -492.9): the block between N and S. Probably the former Woody's dining hall
    (inferred).
- *Footprints.*
  - N: x -880 to -828, z -544 to -499 (1,134 m²).
  - S: x -880 to -824, z -485 to -441 (1,205 m²).
  - Each is two wings joined at the Curran St end: an E-W wing toward the centre and a wing angled outward. The two
    buildings are mirror images about z ≈ -492.

**Size.**
- *Ground.* y 13.1 to 14.4 (flat).
- *Heights.* Main roof ≈ 17 m (5 floors, flat). Highest ≈ 20 m at the stair and lift cores (inferred).
- *OSM.* h 20.2, lv 5: probably the top of the cores. For a flat box use 17 m.

**Massing and roof.** Flat-roofed five-storey brick blocks on a concrete plinth, with dark glazed stair bays and
curved silver canopies at the entrances. A clean 1980s modern design with no gables.

**Materials and colours.**
- Orange-red brick `#A3533A` / `#BA6447` / `#CC7656`. Sampled #B4775F median (`h_wdn_1`).
- Bronze window frames and spandrels `#3A332C` / `#4A4038`; dark glazing `#2E3438`.
- Silver standing-seam canopy `#A9ADB0` / `#C4C8CA`.
- Concrete plinth `#B9B4A8`.

**Openings.** Wide horizontal bronze window bands, dark glazed vertical stair bays, and entrances under the curved
canopies.

**Signage.** "WOODRUFF HALL / NORTH / 890 CURRAN ST" (`h_wdn_1`) and "WOODRUFF / SOUTH / 890 CURRAN ST" (`h_wds_1`),
at the entrances.

**Signature features (20-200 m), most visible first.**
1. Flat-roofed 1980s brick blocks, unlike the gabled halls around them.
2. Wide bronze window bands.
3. Dark glazed stair towers.
4. Curved silver standing-seam entrance canopies.
5. A mirror-image pair around the old dining hall, joined along Curran St.
6. The concrete plinth.

**Viewpoint.**
- *Curran St* at the link.
  - (-810, -492) = 33.779110, -84.406084; ground y 12.6; eye 1.6 m; heading 270°.
  - Shows both buildings and the link. Inferred match for the address side of `h_wdn_1` and `h_wds_1`.
  - The east faces are in shade at 16:30.

**Night (inferred).** Warm window bands; the stair bays are lit top to bottom.

**Photos viewed.**
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0610-scaled.jpg`
  - `REFS/h_wdn_1.jpg`
  - 1984 modernist block: flat roof, orange-red brick, wide bronze windows, a dark glazed stair bay, a curved silver
    standing-seam canopy, a concrete plinth, and the sign "WOODRUFF HALL / NORTH / 890 CURRAN ST".
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0606-scaled.jpg`
  - `REFS/h_wds_1.jpg`
  - Woodruff South entrance with the sign "WOODRUFF / SOUTH / 890 CURRAN ST".

**Inferred / open questions.** No architect found. The identities of `w269845786` and `w178717767` are inferred.

---

## Tenth and Home (Buildings A-G)

**Identity.**
- *Names.* Tenth and Home Apartments, Buildings A to G; "T&H" or "Tenth and Home".
- *Address and style.* 251 10th St NW. Built 2005. Graduate and family apartments.
- *Beds.* 529.
- *Communities.* Family (A, C) and Graduate (B, D-G).
- *Architect.* Not found. Cooper Carry is unverified.
- *OSM.* The Family Housing Parking Deck `w42726829` is not kept.

  | Building | OSM id | Centroid (lat, lon) | Centroid (x, z) | Footprint |
  |---|---|---|---|---|
  | A | `w42727160` | 33.781859, -84.395568 | 163.0, -796.0 | L: south wing along 10th St (x 123-240, z -790 to -776) and west wing along Holly St (x 123-135, z -846 to -790); 1,993 m² |
  | B | `w42726928` | 33.782172, -84.395212 | 196.0, -830.6 | thin N-S bar, x 190-200, z -864 to -798; 516 m² |
  | C | `w42726877` | 33.782693, -84.395301 | 187.7, -888.2 | x 159-214, z -902 to -864; 826 m² |
  | D | `w42727187` | 33.782578, -84.395783 | 143.1, -875.5 | L, rotated ≈ 10°, x 125-170, z -903 to -856; 851 m² |
  | E | `w42796148` | 33.782718, -84.396270 | 98.1, -891.0 | bar rotated 45°, x 78-118, z -921 to -860; 890 m² |
  | F | `w42795946` | 33.782787, -84.396711 | 57.3, -898.6 | U, x 37-88, z -932 to -866; 1,516 m² |
  | G | `w42795190` | 33.782179, -84.396853 | 44.1, -831.4 | L, x 24-72, z -851 to -802, inside GLC's L; 897 m² |

- *Layout.* Holly St (x ≈ 116) runs north from 10th St (z ≈ -757) through the complex. A, B and C wrap the parking
  deck on the east side; D, E, F and G lie west and north.

**Size.**
- *Ground.* The site sits low: A y -14.3 / -10.6 / -8.6; C y -17.3 / -15.3 / -14.5; D-G y -14 to -3.
- *Heights.* All roofs are flat. The highest points are stair towers and white canopies, 1-2 m above the main roof.

  | Building | Floors | Main roof | OSM h | Verdict |
  |---|---|---|---|---|
  | A | 7 | ≈ 23 m | 24.0 | OK |
  | B | 2-7, over a ground level | ≈ 23 m | 12.8 | **too low** |
  | C | 6 | ≈ 20 m | 13.8 | **too low** |
  | D | 4 | ≈ 14 m | 13.9 | OK |
  | E | 4 | ≈ 14 m | 14.0 | OK |
  | F | 4 | ≈ 14 m | 15.5 | OK |
  | G | 4 | ≈ 14 m | 14.0 | OK |

**Massing and roof.**
- 2005 modern: flat-roofed brick blocks with thin horizontal bands.
- Full-height glass corner bays under **white flying-roof canopies** (A).
- A stair tower with a standing-seam awning, and a glass corner bay under a flat canopy (D).

**Materials and colours.**
- Brick `#8A3D30` / `#9E4838` / `#B05746`.
- Thin grey bands `#C9C0AE` (A); buff split-face bands `#CFC1A6` / `#DCCFB4` (D).
- White canopies `#E8EAEA` / `#F4F5F5`.
- Glass `#4A5E6A`; standing-seam awning `#8E9599`.
- Modern dome lamp posts in dark grey `#33363A`.

**Openings.** Punched windows with banded sills, full-height glass corner bays, and ground-floor entries under flat
canopies.

**Signage.** None seen.

**Signature features (20-200 m), most visible first.**
1. A's seven-storey L along 10th St and Holly St.
2. Thin white flying-roof canopies over the glass corner bays.
3. Brick with thin grey and buff horizontal bands.
4. Flat roofs, in contrast with GLC's gables next door.
5. D's stair tower with its standing-seam awning.
6. A playground and modern dome lamp posts.

**Viewpoints.**
- *10th St at Holly St*, south sidewalk.
  - (125, -746) = 33.781407, -84.395979; ground y -8.9; eye 1.6 m; heading 46°.
  - A's 10th St face, sunlit. Inferred match for `h_tha_1`.
- *Holly St, mid-block.*
  - (112, -835) = 33.782212, -84.396120; y -11.0; eye 1.6 m; heading 93°.
  - A's west wing and B (inferred).

**Night (inferred).** Warm windows; the glass corner bays glow under the white canopies.

**Photos viewed.**
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0862-FINAL-scaled.jpg`
  - `REFS/h_tha_1.jpg`
  - Building A at 6-7 floors: brick with thin grey bands, flat roofs, white flying-roof canopies over glass corner
    bays, and a playground.
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0849-FINAL-scaled.jpg`
  - `REFS/h_thd_1.jpg`
  - Building D: brick with buff split-face bands, a flat roof, a glass corner bay with a flat canopy, a stair tower
    with a standing-seam awning, and modern dome lamp posts.

**Inferred / open questions.** B's ground level, maybe the deck entrance, is inferred from its floor list (2-7). Only
A and D were photographed. No architect found.

---

## Nelson-Shell Residence Hall

**Identity.**
- *Names.* Nelson-Shell Apartments, code NSL; "Nelson-Shell". Built in 1992 as the Undergraduate Living Center
  ("ULC"); renovated in 2013 and renamed for Kurt S. Nelson and for Earl and Carolyn Shell.
- *Address and beds.* 580 Turner Place NW. 430 beds, floors 0-4. Architect not found.
- *OSM.* `w42872564` "Nelson-Shell Residence Hall", centroid 33.778206, -84.405545 = x -760.1, z -392.1.
- *Footprint.* x -802 to -695, z -432 to -338 (3,487 m²). A **C around a courtyard that opens south-east**:
  - North wing along Turner Place (z ≈ -445): x -795 to -695, z -428 to -413.
  - West wing: x -800 to -780, z -428 to -343.
  - South wing: x -800 to -745, z -352 to -340.
  - A short east leg: x -710 to -695, z -412 to -388.

**Size.**
- *Ground.* y 10.8 / 14.4 / 16.6.
- *Heights.* Main roof (eave) ≈ 14 m above the Turner Place entrance and ≈ 17 m on the low side where floor 0 shows.
  Gable peaks ≈ 21 m (inferred).
- *OSM.* h 19.1, lv 4, gabled roof, roof height 2.6 m (so the eave is 16.5 m). Acceptable as an average.

**Massing and roof.**
- Four- and five-storey gabled brick ranges with steep dark roofs, cross gables, a brick gable with a finial, and
  gable plaques.
- Two **semicircular cream porches of banded cast stone** at the named entrances.
- A brick bridge wing over an arched passage.
- On Turner Place, a polygonal cream entrance pavilion.

**Materials and colours.**
- Brick `#874434` / `#9E5440` / `#B0634C`. Sampled #8C5B4C median (`h_nsl_1`).
- Cream cast stone (porches, bands, frieze) `#D9C9B3` / `#E6D8C4` / `#F0E6D6`. Sampled #EBD8C3 (`h_nsl_2`).
- Roofs `#565A5F` / `#666A6F`.
- White frames, bronze letters.

**Openings.** Paired punched windows, the arched passage under the bridge wing, and the porches' column openings.

**Signage.**
- "KURT S. NELSON / RESIDENCE HALL" on one porch frieze (`h_nsl_1`).
- "EARL AND CAROLYN SHELL / RESIDENCE HALL" on the other (`h_nsl_2`).
- On the Turner Place side (`h_nsl_3`): a "580 TURNER PLACE" entrance frieze, a seal plaque with "TRADITION", and
  Shell letters.

**Signature features (20-200 m), most visible first.**
1. The two semicircular banded cream porches with name friezes.
2. Brick gables with finials and plaques.
3. The bridge wing over the arched passage.
4. The big C plan around a courtyard.
5. The red and white WREK lattice mast just west (`w42872572`, x -824.8, z -392.8; another agent's), seen behind
   the porch.
6. The polygonal cream entrance pavilion on Turner Place.

**Viewpoints.**
- *Courtyard.*
  - (-722, -392) = 33.778205, -84.405133; ground y 12.7; eye 1.6 m; heading 270°.
  - The Nelson porch with the WREK mast behind. Inferred match for `h_nsl_1`. The porch is in shade at 16:30.
- *Turner Place.*
  - (-760, -441) = 33.778648, -84.405543; y 12.7; eye 1.6 m; heading 180°.
  - Inferred match for `h_nsl_3`.

**Night (inferred).** Warm windows; downlights on the porch friezes.

**Photos viewed.**
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0541-FINAL-scaled.jpg`
  - `REFS/h_nsl_1.jpg`
  - The semicircular banded porch reading "KURT S. NELSON / RESIDENCE HALL" under a brick gable with a finial, with
    the WREK mast behind.
  - Crop viewed: `crops/nsl1_porch.jpg`.
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0543-FINAL-scaled.jpg`
  - `REFS/h_nsl_2.jpg`
  - The "EARL AND CAROLYN SHELL / RESIDENCE HALL" porch, a gable plaque, and the bridge wing over the arched
    passage.
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0601-FINAL-scaled.jpg`
  - `REFS/h_nsl_3.jpg`
  - The 580 Turner Place side: the seal plaque with "TRADITION", Shell letters, the entrance frieze, and the
    polygonal cream entrance pavilion.

**Inferred / open questions.** No architect found. The porches' positions on the plan are inferred.

---

## Center Street Apartments (North and South)

**Identity.**
- *Names.* Center Street Apartments North (CSN) and South (CSS); "Center Street". The site includes a "Center Street
  Atrium".
- *Address.* 939 Hemphill Ave NW. Built 1995 (Olympic Village), renovated 2010. Architect not found.
- *Beds.* 352: CSN 160 (floors 1-5), CSS 192 (floors 0-3).
- *OSM.*
  - `w43330545` CSN: 33.780320, -84.402381 = x -467.4, z -625.9.
  - `w43330596` CSS: 33.779806, -84.401729 = x -407.1, z -569.0.
- *Footprints.* Both are **E-W bars about 18 m deep**:
  - CSN: x -504 to -430, z -635 to -617 (74 m long, 1,017 m²).
  - CSS: x -460 to -355, z -578 to -560 (105 m long, 1,445 m²).
  - Hemphill Ave runs NW-SE (bearing 142°) past CSS's west end. 8th St meets it at ≈ (-480, -557).

**Size.**
- *Ground.* CSN y 1.9 / 2.3 / 2.6; CSS y -2.0 / -1.7 / -1.4.
- *CSN.* 5 floors: eave ≈ 17 m, turret and tower tops ≈ 22 m. OSM 14.3 is **too low**.
- *CSS.* 4 levels: eave ≈ 13.5 m on the entrance side and ≈ 16.5 m where floor 0 shows; ≈ 19 m at the turret tops.
  OSM 15.3 is acceptable as an average.

**Massing and roof.**
- Long brick bars under grey hipped roofs.
- **Cylindrical turrets with buff caps** at ends and corners.
- On CSN, a **square tower with an open rectangular frame in its top parapet**.
- On CSS, a turret with curved windows and a buff top floor.

**Materials and colours.**
- Dark red brick `#7A3430` / `#8C3E37` / `#9E4A40`.
- Buff brick (bands, turret caps, CSS top floor) `#C9AE8A` / `#D8C09C` / `#E3CDAA`.
- Square stone medallions `#D9CDB8`.
- Roofs `#5A5D62` / `#686B70`.

**Openings.** Paired punched windows with white frames, and curved windows in the turrets.

**Signage.** None seen.

**Signature features (20-200 m), most visible first.**
1. Cylindrical turrets with buff caps.
2. CSN's square tower with an open frame in its parapet.
3. Dark red brick striped with buff brick bands.
4. Long thin E-W bars under grey hipped roofs.
5. Square stone medallions set in the brick.
6. A green-roof planter at CSS.

**Viewpoint.**
- *Hemphill Ave and 8th St.*
  - (-482, -556) = 33.779688, -84.402539; ground y -1.2; eye 1.6 m; heading 44°.
  - The south faces are lit at 16:30 (inferred view).

**Night (inferred).** Warm windows; the turret windows glow as vertical strips.

**Photos viewed.**
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0673-FINAL-scaled.jpg`
  - `REFS/h_csn_1.jpg`
  - Dark red brick with buff bands, cylindrical turrets with buff caps, the square tower with an open rectangular
    frame in its parapet, square stone medallions, and a grey hipped roof.
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0675-FINAL-scaled.jpg`
  - `REFS/h_css_1.jpg`
  - The curved-window turret, the buff top floor, medallions, and the green-roof planter.

**Inferred / open questions.** No architect found. The atrium's location is unknown. `w43330608` (a 15.8 × 45.3 m bar,
h 13.4, x -470 to -460, z -700 to -665, north of CSN) is unidentified.

---

## Graduate Living Center (GLC)

**Identity.**
- *Name.* Graduate Living Center, code GLC.
- *Address.* 301 10th St NW. Built 1992, renovated 2009. Architect not found.
- *Beds and use.* 347 beds, floors 1-6, no elevator (housing page). It is now an undergraduate community, run by the
  North Community Housing Office.
- *OSM.* `w42795626` "Graduate Living Center", centroid 33.781904, -84.396541 = x 73.0, z -800.9.
- *Footprint.* An **L** (2,048 m²):
  - South wing along 10th St (z ≈ -757): x 24-98, z -795 to -776.
  - East wing along Holly St (x ≈ 116): x 80-98, z -850 to -795.
  - Tenth and Home G sits inside the L.

**Size.**
- *Ground.* y -9.4 / -8.6 / -5.4.
- *Heights.* Main roof (cornice) ≈ 20 m (6 floors). Gable peaks ≈ 25 m; the drum parapet ≈ 23 m (inferred).
- *OSM.* h 24.0, lv 6: close to the gable tops.

**Massing and roof.**
- An L of six-storey brick bays that steps along the street. Each bay is capped by a **steep front gable with a round
  oculus**, with dark grey roofs behind.
- At the outer corner (≈ 95, -779), a **round drum**:
  - Light buff brick with an orange-red diamond lattice.
  - A cream ring cornice, and a parapet pierced by small square openings.
- Projecting bay windows with cream panels, and a ground-floor pier arcade.

**Materials and colours.**
- Orange-tan brick `#A8683F` / `#C27E52` / `#D69A6C`. This is lighter and more orange than the 1995 halls. Sampled
  sunlit #E7C997 (bleached by winter sun) and #AC855C mid.
- Drum: buff brick `#D4B08A` / `#E0C29E`, lattice `#A65E3C`.
- Cornices and bands `#E2D8C4` / `#ECE3D2`; bay panels `#D8C4A4`.
- Bronze window frames `#4A3A30`.
- Roofs `#4E5258` / `#5C6066`; oculus louvers `#3A3D40`.

**Openings.** Paired punched windows with dark frames, stacked projecting bays, windows in the drum, the ground-floor
arcade, and round oculi in the gables.

**Signage.**
- "GRADUATE LIVING CENTER" letters on the frieze over the entrance next to the drum; some letters were missing in
  `h_glc_1`.
- "301" at the entrance.
- A monument sign: "Graduate Living Center / Graduate Housing Office / 301 Tenth Street / EAST CAMPUS".

**Signature features (20-200 m), most visible first.**
1. The buff corner drum with its red diamond lattice and pierced parapet.
2. A row of steep front gables with oculi stepping along 10th St.
3. Stacked bay windows with cream panels.
4. Orange-tan brick, the lightest of all the halls.
5. The ground-floor pier arcade.
6. Cream cornice bands.

**Viewpoint.**
- *10th St, south sidewalk*, just east of Holly St, looking across the intersection at the drum.
  - (128, -745) = 33.781398, -84.395947; ground y -8.9; eye 1.6 m; heading **316°**.
  - Matches `c_glc`: the drum is at the centre, with the 10th St wing receding left and the Holly St wing receding
    right (bearing read from the photo, inferred). The south faces are lit at 16:30.

**Night (inferred).** Warm windows; the drum windows make a lit column at the corner.

**Photos viewed.**
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0823-FINAL-scaled.jpg`
  - `REFS/h_glc_1.jpg`
  - The tan brick drum with the red diamond lattice and open square frames at the top, orange-red walls, cream
    cornices, a gable with an oculus, stacked bays, the pier arcade, the letters and the monument sign.
- `https://commons.wikimedia.org/wiki/File:Graduate_Living_Center.jpg`
  - `REFS/c_glc.jpg`
  - JJonahJackalope, 29 Jan 2019, CC BY-SA 4.0. The corner from across 10th St in winter sun: the drum at the
    centre, with rows of stepped gables with oculi on both wings, six floors, brick planters, a bus shelter and a
    traffic signal.
  - Crop viewed: `crops/glc_mid.jpg` (brick colour and drum detail).

**Inferred / open questions.** The drum's exact corner position is inferred. No architect found.

---

## Crecine Apartments

**Identity.**
- *Names.* John Patrick Crecine Apartments, code CRE; "Crecine".
- *Address.* 900 Hemphill Ave NW. Built 1995 (Olympic Village), renovated 2016. Architect not found.
- *Beds.* 327, floors 1-5.
- *OSM.* `w43330499` "John Patrick Crecine Apartments", centroid 33.780006, -84.403479 = x -569.0, z -591.1.
- *Footprint.* A **bent L** (2,295 m²):
  - A wing along Hemphill Ave runs NW-SE from ≈ (-570, -640) to (-540, -580).
  - A wing along 8th St runs at x -615 to -545, z -580 to -565.

**Size.**
- *Ground.* y -0.8 / 1.3 / 5.1.
- *Heights.* Main roof (eave) ≈ 17 m (5 floors). Highest ≈ 22 m at the rooftop drum (inferred).
- *OSM.* h 17.0: right as the eave.

**Massing and roof.**
- Brick ranges, with a **round brick drum** at the bend of the L (position inferred).
- The drum is topped by a smaller rooftop drum under a **flat, saucer-like pale green-grey metal roof** with thin
  metal eaves and an antenna.

**Materials and colours.**
- Orange-red brick `#A8553A` / `#BF6748` / `#D07A58`. Sampled #C1775A median.
- Pale green-grey metal roof and eaves `#A9B8B2` / `#B7C4BE` / `#C6D1CC`.
- Cream bands `#D8CBB5`; white frames.

**Openings.** Paired punched windows, and a ring of windows in the drum.

**Signage.** "JOHN PATRICK CRECINE RESIDENCE HALL / 900 HEMPHILL AVENUE" (`h_cre_1`).

**Signature features (20-200 m), most visible first.**
1. The brick drum with its rooftop mini-drum and flat saucer roof.
2. Thin pale green-grey metal eaves.
3. The bent L following Hemphill Ave and 8th St.
4. Orange-red brick.
5. The antenna on the drum.

**Viewpoint.**
- *Near 8th St and Hemphill Ave.*
  - (-505, -560) = 33.779724, -84.402788; ground y -1.1; eye 1.6 m; heading 296° (inferred).

**Night (inferred).** Warm windows; the drum reads as a lit cylinder.

**Photos viewed.**
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0648-FINAL2-scaled.jpg`
  - `REFS/h_cre_1.jpg`
  - The orange-red brick drum with the rooftop mini-drum under a flat saucer-like pale green-grey roof, thin metal
    eaves, an antenna, and the name sign.

**Inferred / open questions.** The drum's position on the plan is inferred. No architect found.

---

## Maulding Residence Hall

**Identity.**
- *Names.* William R. and Jeanette S. Maulding Residence Hall, code MLD; "Maulding".
- *Address.* 501 6th St NW (shared with Zbar). Built 1995. Architect not found.
- *Beds.* 249, floors 0-4.
- *OSM.* `w42872533`, centroid 33.776952, -84.405622 = x -767.3, z -253.4.
- *Footprint.* A **C opening east** (2,121 m²):
  - North wing: x -780 to -745, z -297 to -283.
  - Spine on the Northside Dr side: x -782 to -768, z -283 to -228.
  - South wing: x -785 to -735, z -228 to -214.
  - Northside Dr runs at x ≈ -813.

**Size.**
- *Ground.* y 13.8 / 16.8 / 18.8.
- *Heights.* Main roof (eave) ≈ 17 m on the low side, where floor 0 shows. Gable peaks ≈ 22 m. **Striped vent tower
  ≈ 27 m** (inferred).
- *OSM.* h 22.8, lv 5, gabled roof, roof height 2.6 m: about right as the top of the gables.

**Massing and roof.** Gabled brick ranges with a dark brick base, cream quoins, a gable with a ball finial, and a tall
striped vent tower.

**Materials and colours.**
- Brick `#8F4634` / `#A65640` / `#B8674F`. Sampled #93604B median.
- Dark brick base `#6B3A2E` / `#7A4333`.
- Cream quoins and trim `#D6CAB6` / `#E3D9C7` / `#EDE5D6`.
- Roofs `#5A5C60` / `#6A6C70`.

**Openings.** Three-light bays and paired windows.

**Signage.** A "MAULDING HALL / 501" sign, and an incised curved wall reading "WILLIAM R. AND JEANETTE S. MAULDING
RESIDENCE HALL" (`h_mld_1`).

**Signature features (20-200 m), most visible first.**
1. The tall striped vent tower, the highest point.
2. Cream quoins on red brick.
3. The gable with a ball finial.
4. The dark brick base.
5. The curved incised name wall at the entrance.

**Viewpoint.**
- *Northside Dr.*
  - (-816, -253) = 33.776948, -84.406149; ground y 18.4; eye 1.6 m; heading 90°.
  - The west face is sunlit at 16:30 (inferred view).

**Night (inferred).** Warm windows.

**Photos viewed.**
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0530-FINAL-scaled.jpg` (portrait)
  - `REFS/h_mld_1.jpg`
  - Cream quoins, a dark brick base, a gable with a ball finial, the striped vent tower, three-light bays, the
    "MAULDING HALL / 501" sign and the incised curved name wall.

**Inferred / open questions.** The vent tower's position and height are inferred. No architect found.

---

## Zbar Residence Hall

**Identity.**
- *Names.* Zbar Apartments, code ZBR; "Zbar".
- *Address.* 501 6th St NW. Built 1995. Architect not found.
- *Beds and community.* 228 beds, floors 1-4. Community "Explore".
- *OSM.* `w42825900` "Zbar Residence Hall", centroid 33.777543, -84.404804 = x -691.5, z -318.8.
- *Footprint.* A **U opening south** (1,682 m²):
  - North wing: x -720 to -655, z -333 to -323.
  - West leg: x -722 to -708, z -323 to -297.
  - East leg: x -670 to -655, z -323 to -292.
  - McMillan St runs at x ≈ -639 and 6th St at z ≈ -289.

**Size.**
- *Ground.* y 11.0 / 12.8 / 13.0.
- *Heights.* Main roof (eave) ≈ 13.5 m (4 floors). Gable peaks ≈ 19 m (inferred).
- *OSM.* h 16.5, lv 4: between the eave and the ridge.

**Massing and roof.** Gabled brick ranges. A central gable with a fanlight over a cream stone entrance bay with an
arched door.

**Materials and colours.**
- Brick `#8F4634` / `#A65640` / `#B8674F` (as Maulding). Sampled #946154 median.
- Cream stone `#D6CAB6` / `#E3D9C7`.
- Roofs `#5A5C60` / `#6A6C70`.

**Openings.** Paired windows, the fanlight, and the arched door.

**Signage.** "ZBAR RESIDENCE HALL" (`h_zbr_1`).

**Signature features (20-200 m), most visible first.**
1. The central gable with a fanlight.
2. The cream stone entrance bay with an arched door.
3. The U plan around a south court.
4. Red brick with cream trim under grey roofs.

**Viewpoint.**
- *McMillan St.*
  - (-636, -319) = 33.777545, -84.404203; ground y 9.9; eye 1.6 m; heading 270° (inferred).

**Night (inferred).** Warm windows; a lit fanlight.

**Photos viewed.**
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC3872-FINAL-scaled.jpg`
  - `REFS/h_zbr_1.jpg`
  - The central gable with a fanlight, the cream stone entrance bay with an arched door, and the sign "ZBAR
    RESIDENCE HALL".

**Inferred / open questions.** Only one photo. No architect found.

---

## Fourth Street Houses (Goldin, Stein, Hayes, Gray)

**Identity.**
- *Names.* Carol and Jim Goldin House (GLD, built 1955), Jack C. Stein House (STN, 1995), Hayes House (HAY, 1995)
  and Donald M. Gray House (GRY, 1995).
- *Address and style.* 733 Techwood Dr NW. Apartment style, 24 beds each (96 in all), floors 1-3.
- *Communities.* Women, Science, & Technology (Goldin, Stein) and International House (Hayes, Gray).
- *History.* GT's Olympic-legacy feature lists all four among the Olympic Village halls, although the housing page
  dates Goldin to 1955.
- *OSM.*
  - `r3249305` "Jack C. Stein and Goldin Houses": 33.775303, -84.391589 = x 531.2, z -71.1; x 512-550, z -81 to -63
    (461 m²).
  - `w42706775` "Hayes and Gray Houses": 33.774857, -84.391585 = x 531.6, z -21.8; x 512-551, z -30 to -12
    (487 m²).
  - Each OSM outline is a pair of houses joined end to end.
- *Setting.* Techwood Dr runs at x ≈ 496, and 4th St at z ≈ -53 between the two pairs.

**Size.**
- *Ground.* y about -1.3 to 0.1.
- *Heights.* Main roof (eave) ≈ 10 m (3 floors). Ridge ≈ 14 m (inferred).
- *OSM.* h 12.8, lv 3: fine as an average.

**Massing and roof.**
- Three-storey brick houses under steep gable roofs, with front-facing gables.
- The gables have white rake boards and a **triangular louvered vent at the apex**.
- On Gray, a lower front gable stands in front of the main gable.

**Materials and colours.**
- Brick `#8E4B36` / `#A85A41` / `#BC6E54`. Sampled #96644F median and #AE7E68 light (`h_4th_goldin`).
- Dark band courses `#5E3A30`.
- White trim, gutters and downspouts `#F2F2EE`.
- Grey asphalt shingles `#7E7E7C` / `#8F8F8C`; cast-stone sills `#D8D0C0`.

**Openings.** Double-hung windows with white frames and stone sills, and glazed entrance doors with sidelights.

**Signage.**
- "CAROL AND JIM GOLDIN HOUSE" on a cream panel over the door (`h_4th_goldin`).
- "DONALD M. GRAY HOUSE" on a white panel over the door, with "134" on a plaque beside it and "737" over the door
  (`h_4th_gray`).
- Navy GT yard signs reading "Goldin House" and "Gray House".

**Signature features (20-200 m), most visible first.**
1. Steep front gables with white trim and louvered apexes.
2. Red brick with dark band courses.
3. Small three-storey houses among big trees and lawns.
4. White sign panels over the doors.

**Viewpoint.**
- *Techwood Dr, east sidewalk.*
  - (499, -46) = 33.775076, -84.391937; ground y -2.6; eye 1.6 m; heading 90° (inferred).

**Night (inferred).** Warm windows; a lit entrance over each sign panel.

**Photos viewed.**
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0816-FINAL-scaled.jpg`
  - `REFS/h_4th_goldin.jpg`
  - Goldin House behind trees: a brick gable with white trim, grey shingles, and the sign "CAROL AND JIM GOLDIN
    HOUSE".
- `https://housing.gatech.edu/wp-content/uploads/2024/11/DSC0813-FINAL-scaled.jpg` (portrait)
  - `REFS/h_4th_gray.jpg`
  - Gray House: stepped front gables with white trim and an apex louver, dark band courses, the "DONALD M. GRAY
    HOUSE" panel, and a navy "Gray House" yard sign.

**Inferred / open questions.** Which house is which within each OSM pair is unknown. Goldin's 1955 date conflicts
with the Olympic-legacy list.

---

## Open questions (all)

1. **NAN's north wing.**
   - OSM gives one value (32 m, 10 levels) for all of `r4041025`. Photos show the north wing at about 6 storeys over
     Nav's lid, the west stub at 7-8, and the slab at 10 plus a tower.
   - Confirm the split. Confirm that campus_apts builds the wing above Nav's lid and Nav builds below it.
2. **Heights.** Every real height is inferred from floor counts and photos, and none was measured. A DSM or LiDAR
   check would settle NAE (41 m cornice or 47 m top) and the West Campus gables.
3. **Architects.** Not found for Eighth Street, Center Street, Crecine, Maulding, Zbar, Nelson-Shell (ULC),
   Woodruff, GLC and Tenth and Home (Cooper Carry is unverified).
4. **Peterson Hall.**
   - Bud and Val Peterson Residence Hall (PTN, 920 Curran St NW, 8 floors, 860 beds, opening 2026) is missing from
     OSM and world.json.
   - Likely site: west of Curran St between 8th St and the SREB building (`w42821538`), around (-870, -620)
     (inferred).
   - It is Traditional style, so it belongs to another landmark or to the base world.
5. **Unidentified outlines.**
   - `w269845786`: a 3.4 × 57 m strip on Curran St, likely Woodruff's covered link.
   - `w178717767` "CREATE-X": likely the former Woody's dining hall.
   - `w43330608`: a 15.8 × 45.3 m bar, h 13.4, north of CSN.
6. **Anchor.**
   - The stub's anchor [-560, -560] is in West Campus. NAA (≈ 550, 500), Tenth and Home with GLC (≈ 110, -840) and
     the Fourth Street Houses (≈ 531, -46) are 0.7-1.5 km away.
   - Either split into three landmarks (NAA, West Campus apartments, East and North apartments), or confirm that one
     landmark may place buildings far from its anchor.
   - At 14 entries the 20k-triangle budget allows about 1.4k triangles each.
7. **Harris Hall.** Harris (HRS, Suite, 94 beds, 1926, 633 Techwood Dr, `w42706743` at x 521.8, z 282.4) was left
   out to stay at 14 entries. Add it if the East Campus landmark does not cover it.
8. **NAA leftovers.**
   - The teal canopy at ≈ (555, 435) is not in OSM, and its exact shape is unconfirmed.
   - Niles Bolton lists a second parking structure that is not in OSM.
   - Whether the Recreation Center's letters are still blue is unknown.
9. **Night.** No night photos were opened, so every night note is inferred.
10. **Photo directions.** Several housing photos have inferred directions: `h_nan_1`, `h_wdn_1`, `h_wds_1`,
    `h_nsl_1` to `h_nsl_3`, `h_csn_1`, `h_css_1`, `h_cre_1`, `h_mld_1`, `h_zbr_1`, `h_tha_1`, `h_thd_1` and the
    Fourth Street photos.

---

## Summary table

Heights are OSM h against the real main roof and highest point, all real values inferred.

| name | OSM ids | height m (OSM vs real) | floors | one-line look |
|---|---|---|---|---|
| NAA East + Recreation Center | w43891014, w43890921 | 41.3 vs 41 cornice / 47 top; Rec 14.0 vs 9 / 14 | 13 | Tallest NAA slab, red brick on the Connector, cream cornice, hipped gabled ends, white bay stacks; teal-roofed gym |
| NAA North | r4041025 | 32.0 vs 32 / 38 (tower); north wing ≈ 27 / 33 above the plaza | 10 (wing 6 over Nav) | 10-storey slab with a square tower, plus a 6-storey wing with two street gables over Nav's glass pavilion |
| NAA South + parking deck | w43890968, w43891100 | 25.8 vs 26 / 31; deck 3.5 vs 3.5 | 8 | 8-storey brick L on CoPD with a flat-roofed corner pavilion, a glass stair strip and gabled hipped roofs |
| NAA West + pavilion | w43890894, w43890922 | 16.5 vs 16.5 / 22; pavilion 10.2 vs ≈ 8 | 5 | 5-storey brick bar on CoPD, cream base, glass NW corner bay, teal bay caps, gables with three louvers |
| Eighth Street Apartments | w42822497, w42822878, w42822023 | 16.0 / 15.6 / 16.3 vs 13.5 eave / 20 | 4 (+ floor 0) | Brick ring with dark band courses, steep weathered slate roofs and a cross-gabled corner pavilion |
| Woodruff North and South | w178717766, w178717765 | 20.2 vs 17 / 20 | 5 | Flat-roofed 1984 orange-red brick, bronze window bands, dark glazed stair bays, curved silver canopies |
| Tenth and Home A-G | w42727160, w42726928, w42726877, w42727187, w42796148, w42795946, w42795190 | A 24.0 vs 23; B 12.8 vs 23; C 13.8 vs 20; D-G ≈ 14 vs 14 | 4-7 | 2005 flat-roofed brick with thin grey or buff bands and glass corner bays under white flying roofs |
| Nelson-Shell | w42872564 | 19.1 vs 14 eave / 21 | 4 (+ floor 0) | Gabled brick C around a courtyard, with two semicircular cream porches carrying name friezes |
| Center Street North and South | w43330545, w43330596 | 14.3 vs 17 / 22; 15.3 vs 13.5-16.5 / 19 | 5; 4 | Long dark red brick bars striped with buff bands, cylindrical turrets with buff caps, grey hipped roofs |
| Graduate Living Center | w42795626 | 24.0 vs 20 / 25 | 6 | Orange-tan brick L of stepped front gables with oculi, buff corner drum with a red diamond lattice |
| Crecine | w43330499 | 17.0 vs 17 / 22 | 5 | Orange-red brick bent L with a round drum under a flat pale green-grey saucer roof |
| Maulding | w42872533 | 22.8 vs 17 / 22 (vent tower 27) | 5 (incl. floor 0) | Gabled brick C with cream quoins, dark base, ball-finial gable and a striped vent tower |
| Zbar | w42825900 | 16.5 vs 13.5 / 19 | 4 | Gabled brick U with a central fanlight gable and an arched cream stone entrance bay |
| Fourth Street Houses | r3249305, w42706775 | 12.8 vs 10 / 14 | 3 | Four 3-storey brick houses with steep white-trimmed front gables and louvered apexes |
