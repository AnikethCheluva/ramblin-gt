# Tech Tower: research notes

Reference research for the Tech Tower landmark builder (DESIGN.md landmark 1) and for two traditions in DESIGN.md
mechanic 4: "Steal the T from Tech Tower" and "Sideways' grave beside Tech Tower". Researched 2 December 2026.
Facts only, no code.

Conventions used in this file:

- Local metres follow DESIGN.md: `x = (lon + 84.39733) * 92530.6` (+x east), `z = -(lat - 33.77466) * 110574` (+z
  south). The origin is the centre of Tech Green.
- Heights are in metres above the **front terrace** unless a line says otherwise. The front terrace is the brick walk
  at the top of the main stair, in front of the porch steps. A DEM (AWS terrarium tiles, zoom 15, smoothed) puts it at
  about 301.6 m above sea level. That is about 17.5 m above the Tech Green origin, so the terrace is at about y = +17.5
  in game units (inferred, ±1 m).
- "HSR" means the *Historic Structure Report: Academic Building (Lettie Pate Whitehead Evans Administration
  Building)*, April 2012, held in the Georgia Tech repository. It is the best primary source for materials and history.
- Photos are not in the project. They are in
  `REFS = /private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/tech_tower/`
  with crops in `REFS/crops/`. 35 photos were opened and viewed. Each one is listed under "Photos viewed" below.

---

## Tech Tower

### Identity

- **Official name:** Lettie Pate Whitehead Evans Administration Building. It was renamed on 22 May 1998.
- **Nickname:** Tech Tower, from the TECH signs put up in 1918.
- **Earlier names:** Academic Building (1888), later Administration Building.
- **Address and number:** 225 North Avenue NW; Georgia Tech building number 35.
- **Built:** June 1887 to September 1888.
- **Architects:** Bruce & Morgan of Atlanta (Alexander C. Bruce and Thomas H. Morgan). Contractor: Angus McGilvray,
  low bid $43,250.
- **Style:** Victorian, Romanesque Revival, with Queen Anne features (HSR, Wikipedia). Its twin, the Shop Building, had
  a matching tower; that building burned in 1892.
- **Later work:**
  - 1918: first TECH sign.
  - 1952 to 1955: slate roof replaced with black asphalt shingles.
  - 1965: interior renovation; the chapel and library became offices.
  - 1978: listed on the National Register as part of the Georgia Institute of Technology Historic District.
  - 1987: copper shingles on the tower, a gift of alumnus Gene Clary.
  - 1989: windows replaced with white aluminium sash; ground-floor entrance doors replaced (HSR list of drawings).
  - 2000: exterior restoration, paid for by the Classes of 1950 and 1975, and the "Tower Walk".
  - 2015–16: $7.5 M renovation. It added a second interior fire stair and a new elevator serving all five floors. The
    exterior metal fire escapes were removed.
  - Spring 2018: new TECH letters.
- **OSM:**
  - Building: **way/42706709**. Its `name` tag misspells "Whitehead" as "Whithead"; `short_name` is Tech Tower;
    `gatech:BLDG_NUM` is 35.
  - Tower: **way/28951319** (`building:part=tower`, name Tech Tower).
- **Position:**
  - Building centroid: 33.7724716, -84.3946860, which is **x 244.6, z 242.0**.
  - Tower centroid: 33.7723697, -84.3946979, which is **x 243.6, z 253.3**.
  - Nominatim point: 33.7724961, -84.3946737.

### Size

- **Footprint** (OSM way/42706709): bounding box 40.6 m east–west by 40.5 m north–south (x 225.8–266.4, z
  218.4–258.9). Area about 1,082 m². The 1888 catalogue (quoted in the HSR) gives 130 ft across the front by 120 ft deep
  (39.6 × 36.6 m), four storeys above the basement.
- **Floors:**
  - Main block: a garden level (basement) plus 4 storeys. GT (2016) says the new elevator serves all five floors.
  - Tower: 7 storeys (Wikipedia, Henry Incorporated).
  - Inside the tower above the 4th floor (GT "Hidden Georgia Tech", 2016):
    - a windowless room;
    - a level with windows on three sides, which stores spare neon parts;
    - a top level with windows on all four sides;
    - a ladder up into the finial.
- **Official height:** 145 ft (**44.2 m**), measured from the ground floor, which GT calls the Highland Bakery level,
  to the top of the tower (GT 2016). That ground floor is the garden level.
- **Measured levels.** I measured pixel rows on c16 and cross-checked them on c04 and c05. The scale is 14.05 px/m,
  taken from the tower face width of 7.9 m in OSM (about 111 px). The error is about ±1.5 m at the top.

| Level | Height above front terrace (m) |
|---|---|
| Garden-level floor (inferred from the exposed basement) | −3 |
| Porch floor, top of about 9 porch steps | +1.5 |
| Portico cornice, top | +7.5 |
| Main eave, white box cornice | +19.8 |
| Main roof ridge or flat deck (inferred from 40–45° hips) | about +26 |
| Tower cornice | +29.2 to +30.0 |
| TECH letters | +30.1 to +31.5 |
| Tower dormer gable apex | +33.7 |
| Spire apex, at the base of the finial | +38.7 |
| **Finial tip, the highest point** | **+40.5** |

- **Cross-check:**
  - The finial tip is about 43.5 m above the garden level, which agrees with the official 145 ft.
  - Scaling from the letters instead, taken as exactly 4 ft, shrinks everything by about 11% (tip about +36 m). That
    contradicts 145 ft, so the tower-width scale is the one to use.
- **Main roof:** eave +19.8, ridge about +26 (inferred). The main storeys average about 4.6 m.
- **Highest point in game units:** about y 58 if the terrace is at y 17.5 (inferred).

### Massing and roof

**Plan** (local x, z, read from the OSM polygon):

- The main block is about 35 m wide (x 226–261). It faces **due south**, down the lawn toward North Avenue. The front
  wall is at z ≈ 256.5–257.8.
- A central pavilion (x 234.7–251.8) projects about 0.9 m.
- The tower (x 239.6–247.5, z 249.4–257.1; 7.9 × 7.7 m) is on the pavilion's axis.
- The portico front reaches z 258.9 (x 240–246.5).
- West of the tower is a projecting front window bay (x 228.0–232.5, about 0.9 m proud) with curved corners. The HSR
  lists its curved corners and its bay windows, left of the main entrance, among the building's significant features.
- At the east end, a polygonal bay projects to x 266.4 (z 243.5–250.4; about 5.5 m deep and 7 m wide). It appears
  only in OSM, not in any photo I viewed.
- To the north, the former chapel wing is 14.7 m wide (x 236.3–251.0). It runs from z 231.5 to an octagonal end bay at
  z 218.4; the HSR describes the chapel's north end as an octagonal bay. Some of its windows were bricked in during
  1965.
- The west wall is at x ≈ 228 for z 231–245. It steps out to x ≈ 226 for z 245–257.
- The Bradley Building (1951–52, way/42706705) is attached at the north-east.

OSM outline, local (x, z), in order:

```
(225.8,251.5) (226.0,256.7) (227.5,256.5) (228.0,257.4) (232.5,257.5) (233.3,256.6) (234.7,256.6) (234.7,257.5)
(240.0,257.8) (240.0,258.8) (240.8,258.8) (242.6,258.8) (246.5,258.9) (246.5,257.6) (251.8,257.7) (251.8,256.8)
(260.8,256.9) (260.9,250.3) (264.3,250.4) (266.4,248.4) (266.4,245.6) (264.4,243.5) (263.3,243.5) (263.4,235.0)
(263.5,233.8) (250.9,233.7) (250.9,230.6) (251.0,222.0) (247.8,221.9) (247.8,220.2) (247.7,220.1) (246.1,218.4)
(241.3,218.4) (239.5,220.1) (239.5,221.9) (236.3,221.8) (236.4,231.5) (228.0,231.4) (228.3,245.1) (226.0,245.2)
(225.8,251.5)
```

**Roofs** (pitches estimated from photos):

- **Main block:** hipped roofs at about 40–45°, with gables facing the front.
  - West end: a steep gable (about 55–60°) with a small round turret.
  - Front window bay: its own gable, and a round corner turret with a conical cap.
  - East of the tower: a lower pedimented dormer gable (about 45°).
  - East side: more gables and dormers.
  - North side: tall corbelled brick chimneys.
- **Chapel wing:** a low hip roof (about 25–30°) with a nearly flat centre and a white box cornice. The HSR thinks the
  flat part was flat-seam metal originally.
- **Cornices:** white sheet-metal box cornices at all eaves (original, HSR), and in places at the 4th-floor sill level.
  The overhang is about 0.5 m (inferred).
- **Covering today:** grey composition (asphalt) shingles on the main roofs, and copper shingles on the tower spire
  (HSR).
- **Covering in the past:**
  - Originally slate, with different coloured slates forming a pattern on the tower roof. The slate stayed until at
    least 1952.
  - By 1955 the slate was replaced with black asphalt shingles (HSR).
  - Wikipedia says the roof was originally terra cotta. That conflicts with the 1888 catalogue, quoted in the HSR,
    which describes a slate roof. Use slate for any historic variant.

**Tower** (square, 7.9 × 7.7 m in OSM):

- **Shaft:** red brick, corner piers with recessed panels, light stone bands, and terracotta panels between the windows.
- **Top of shaft:** corbelled brick and a dentil band, then a **white moulded sheet-metal cornice with rounded corners**
  (+29.2 to +30.0).
- **Above the cornice:**
  - A perimeter ledge, about 0.6–1.0 m wide, carries the TECH frames.
  - On each face, a brick **dormer gable** rises behind the letters. It is about 4.3 m wide and 3.5 m tall, with white
    raking trim, decorative brick in the peak and an arched window.
  - Two small **round brick turrets with white conical caps** flank each dormer (8 in all). The HSR lists these round
    tower-like elements among the significant features.
  - Four **corner pinnacles** have white conical caps.
- **Spire:** a square pyramid of copper "fish-scale" shingles.
  - About 7.3 m wide where it shows above the letters.
  - Apex at +38.7.
  - Face pitch about 63–65°.
- **Finial:** a **gilded finial** about 1.8 m tall.

**Tower front (south face), bottom to top:**

1. **Portico:**
   - Two round brick arches with carved stone keystones.
   - A central column with a polished pink marble shaft and a carved white marble capital. It stands on a turned
     variegated marble base on a granite pedestal (1888 description, HSR).
   - Stone impost blocks incised with scrolls and rosettes.
   - A light stone frieze with raised metal letters: LETTIE PATE WHITEHEAD EVANS ADMINISTRATION BUILDING.
   - A white flat cornice on top.
   - Inside the porch: a variegated marble tile floor, two ceiling downlights, an inner arched doorway with dark
     aluminium doors and a fanlight, and a bronze plaque on the right.
2. **2nd and 3rd floors:** three-light windows, with terracotta spandrel panels between them.
3. **4th floor, at the roofline:** a large round-arched tripartite window.
4. **Blank or corbelled brick zone:** this is the windowless room.
5. **Three-light window** with a stepped corbelled brick panel under it. The HSR mentions bay windows at the tower's
   fifth-floor level.
6. **Top:** cornice, then the TECH letters, dormers and spire.

**South elevation, west to east:**

1. West end, with a steep gable and a small turret.
2. The projecting front window bay: a round corner turret with a conical cap, and an arched triple window under a gable.
3. A wing with single round-arched windows on the 3rd floor.
4. The tower and portico.
5. An east wing with a pedimented dormer gable.
6. An east-end pavilion.

On the 4th floor, a row of four small rectangular windows sits under the eave on each side of the tower.

**Other elevations:**

- **West:**
  - stepped gables;
  - a recessed round-arched loggia at about the 3rd floor;
  - a west entrance with a pedimented hood on corbelled pilasters (HSR).
- **North:**
  - the chapel wing, one double-height storey over the basement, with tall round-arched windows with fan transoms and a
    large arched corner window;
  - the north gable of the west wing, with a white raking cornice, decorative brick and three small windows (two of
    them louvered).
- **East:**
  - several gables and dormers;
  - a courtyard toward the Bradley Building (c23).
  - Older photos show metal fire escapes; these were removed in 2015–16, so do not model them.

### Materials and colours

**Materials** (HSR, confirmed in photos where noted):

- **Basement:**
  - East, south and west sides: quarry-faced coursed granite ashlar with narrow joints. The c01 crop shows it on the
    west side.
  - North side: granite rubble, repointed with red mortar.
  - A wide stone water table caps the basement.
- **Walls:**
  - Red brick in red mortar, so the joints do not contrast with the brick.
  - The top of the main block's walls has a soldier course with the bricks set at 45°, which reads as a sawtooth band.
    The chapel wing has four corbelled courses instead.
- **Terracotta:** spandrel panels under many windows and in all gable ends, with deeply incised round ornaments (a grid
  of rings).
- **Stone:**
  - stringcourses at the 1st, 2nd and 3rd floor sill levels and on the tower;
  - stone lintels and keystones;
  - carved stone at the portico.
- **Trim paint:** white since the 1930s. The original trim was a dark colour: dark grey, blue-grey or red-brown (HSR).
- **Windows:** white aluminium 1-over-1 sash since 1989. The originals were 1-over-1 wood sash painted a dark colour,
  and the chapel's upper sashes had stained glass.
- **Doors:** the main and west doors were originally panelled wood with fanlights. They are now dark aluminium.

**Colours.** Samples come from sunlit areas of the December 2023 Commons set (c04, c05, c06, c16), then cleaned and
saturated a little. Rows marked "eye" were judged by eye with no pixel sample.

| Material | Base | Main | Top | Notes |
|---|---|---|---|---|
| Red brick (walls, tower) | `#A2553D` | `#C2694B` | `#D6876A` | Median sunlit sample `#C9846B` (range `#C7846B`–`#D3876D`), in low winter sun. Summer and late-sun photos read deeper, about `#8E3A2E`. DESIGN.md's GT brick (`#7E3A2A`/`#9A4B36`/`#A85A41`) is darker and redder than this building looks in sun. |
| Mortar | — | same as brick | — | Red mortar; no contrasting joints. |
| Stone trim (bands, lintels, keystones, water table) | `#CDBBA3` | `#E6D6C0` | `#F4E9DA` | Sunlit sample `#F5E4D4` (near clipping); p25 `#D8C2AF`. |
| White paint (cornices, frames, turret caps, raking trim) | `#CFCBBE` (shade) | `#F1EFE6` | — | |
| Granite basement ashlar | `#7A7468` | `#A39B8C` | `#C9C1B1` | Eye (c01 crop). North rubble about `#6E6B66` (eye). |
| Main roof, composition shingles | `#5B5D58` | `#8E8F88` | `#A9AAA1` | Sunlit sample `#A5A79C`. North and shaded slopes read darker, close to DESIGN.md slate `#4B5157`. |
| Spire, copper (2023–24) | `#7FA3A8` | `#9DC3C6` | `#BCDCDC` | Samples `#A4C5CC` and `#9DBDC4`: pale verdigris. |
| Spire, older look (2008–2019 photos) | `#6E7A7C` | `#7E8886` | `#93A0A2` | Grey to grey-teal (2018 sample `#7B8D90`). Under overcast skies the spire reads dark grey. |
| Gilded finial | `#A88A3A` | `#D9B450` | `#F3D27A` | Eye. |
| TECH letter faces | `#CFCFC8` (shade) | `#F1EFE8` | — | White, with white neon tubes on the face. |
| TECH letter returns (sides) | `#B8920F` | `#E0B526` | `#F2CC4A` | Samples: old letters `#DFB940`, new letters `#BDA102`. |
| Sign frame and brackets (since 2018) | `#151515` | `#1E1F1F` | — | Eye. |
| Pink marble column | `#B8806E` | `#D9A08C` | `#EFC7B6` | Eye (c19, c20). Capital white. |
| Terracotta panels | `#A85A3E` | `#C4704F` | — | Eye. Ring ornaments read about `#6E2A1C`. |
| Window glass, day | — | `#3E4F5C` | — | DESIGN.md default; photos agree. |
| Doors (dark aluminium) | — | `#2A2C2E` | — | Eye. |
| Granite stair and porch steps | `#A3A59D` | `#C2C3BB` | `#DCDDD6` | |
| Brick paving (walks, terrace) | `#7E4A39` | `#9E5E48` | `#B9785F` | |
| Lawn, summer and early fall | `#5C8236` | `#7FA64A` | `#9DBE6B` | From c07 (June). |
| Lawn, winter (dormant) | — | about `#BFA77A` | — | Eye (December photos). Not for 10 October. |
| Oak foliage | `#35552A` | `#4E7A35` | — | |
| Lamp posts, handrails, benches | — | about `#1E1F1F` | — | Eye. |

### Openings

**Windows** are mostly tall rectangular 1-over-1 sash under flat (jack) arches. The 3rd floor of the wings has
round-arched windows. Wikipedia says most windows are simple rectangles and only the third-floor ones are arched. The
HSR lists a mix of round-arched and flat-arched windows. By level:

| Level | Windows |
|---|---|
| Garden level | Small windows and doors in the granite basement; cast-iron vent grilles at the south-west. |
| 1st floor | Tall rectangular, in pairs and threes. |
| 2nd floor | Rectangular. |
| 3rd floor | Round-arched singles in the wings; a three-light window on the tower. |
| 4th floor | Small rectangular windows in rows under the eave; a large round-arched tripartite window on the tower. |
| Chapel wing | Tall round-arched windows with fan transoms. |
| Tower top | An arched window in each dormer gable. |

Frames and sash are white, and the glass reads dark blue-grey. Terracotta spandrels sit between stacked windows.

**Entrances:**

- **Main entrance:** through the south portico (described above).
- **West entrance:** pedimented hood.
- **Rear (north) entrance:** near the Class of 1932 history placard (Wikipedia; I did not see the placard).
- **Ground-floor door:** in the north-east courtyard toward Bradley (c23).

**Porch steps:**

- About 9 granite risers with black metal handrails (c19, c20).
- OSM maps an axial flight (way/43674715) and two short side flights (way/43674713 and way/43674714).

### The TECH signs

- **Count and placement:**
  - Four signs, one on each face of the tower (north, east, south, west).
  - Each reads TECH left to right as seen from outside.
  - They stand on the ledge above the tower cornice, in front of the dormer gables, about 30 m above the front terrace.
- **Letters:** steel channel letters with exposed neon tubes on the faces.
  - GT (2018): each letter is 4 ft tall by 4 ft wide (1.22 m). Henry Incorporated also gives four feet.
  - My photo measurement gives 1.30–1.40 m tall. I measured the old H against a worker in g02, and the ratio of letter
    height to tower width was 0.164–0.174 across photos.
  - A 1969 account calls the T 5 ft tall.
  - For modelling, use **1.3 m tall × 1.2 m wide × about 0.3 m deep**. One word spans about 6.4–6.5 m, centred on its
    face.
- **Letterform:** a heavy slab serif in the style of Clarendon (g05 shows the neon tube shaped as an E; see also c09).
- **Colours by day:**
  - The faces are white, and the white neon tubes are visible on them.
  - The returns (the sides of each letter) are saturated gold.
  - Head-on, the letters read white with a thin gold edge. From below or at an angle, the gold returns dominate (c06,
    c09, c27).
- **Mounting since spring 2018** (Henry; photos g01, g03, g04):
  - The four letters on each face are fixed to one black steel frame.
  - The frames were positioned on site so that they reuse the 1949 mounting holes, which were placed differently on
    each face. No new holes were drilled.
  - Steel angle brackets tie the frames to the brick.
  - Floodlight clusters on arms at the frame corners and top centre light the spire.
  - A crane set the frames, threading them through the branches of the old hardwoods around the building. The work
    took under a week.
- **History:**
  - **1918:** the Class of 1922 put up wooden letters painted white and gold. They were at first on the south face only,
    lit from below by ground spotlights (HSR, GT 2011).
  - **By 1932:** letters on all four faces.
  - **1930s:** light bulbs added to the letters.
  - **1949:** steel channel letters with exposed neon (the HSR says by 1951). Maintenance staff told Henry they were
    made on campus by the maintenance department.
  - **Spring 2018:** Henry Incorporated replaced them.
    - Full-size neon and LED mock-ups were built, and colour-changing LEDs were discussed.
    - GT kept white and gold neon. The floodlights became LED.
    - The old letters went to the Alumni Association for fund-raising.
    - The reason, per the AJC: parts for the old lighting were hard to find, and keeping the colour even meant
      replacing two strands of neon whenever one failed.
- **Purpose:** the Class of 1922 meant the sign to "light the spirit of Tech to the four points of the compass".

### Surroundings

**Site:**

- The building stands on the crest of "the Hill", the original campus. Its front faces south over a sloping lawn.
- DEM heights above sea level (smoothed):

| Point | Height (m) |
|---|---|
| Front terrace | 301.6 |
| Foot of the main stair | 298.6 |
| Middle of the lawn | about 295 |
| North Avenue at the lawn's south edge | 294.2 |
| Ground at the rear (north) | about 300 |
| Tech Green origin | 284.1 |

**Main stair** (c02, c03, crop c03_stair_x3):

- A single straight flight on the building's axis, from the lawn walk up to the front terrace.
- About 25 granite risers (±2) of about 0.15 m, so about 4 m of rise.
- About 3.5–4.3 m wide, with one black handrail down the centre.
- Granite cheek walls end in pedestals that carry four black lantern posts with GT banners.
- A brick landing is at the foot.
- OSM maps the run as footway way/44116562 (z 264–278). It continues south on axis as way/552248716.
- In c24 (2008) the steps in front of the portico look red-brick-faced, unlike the grey granite in the 2013–2023 photos.
  I do not know when this changed.

**Walks:**

- A paving-stone walk runs along the front (way/241193245, x 197–299).
- Brick walks circle the building. The "Tower Walk" was given by the Class of 1950 in 2000.
- An east–west walk crosses at the stair foot (way/44116567).
- A north-west diagonal footway (way/367446203) passes Sideways' grave.
- Lawn walks are concrete with red brick bands.

**Lawn features:**

- A United States flag on a flagpole (node/13327161540, x 272.9, z 324.8) stands in a flag circle (circular footway
  centred near x 273, z 313).
- The circle has flowerbeds (way/1453216738).
- Black metal benches (for example node/13327161542).
- Black lantern posts.
- A blue-light emergency pole.
- A granite block marker (not identified).
- The President's Lot parking area (way/43217827) is at the south-west corner of the lawn.

**Planting** (from photos):

- Big oaks, about 20–25 m tall, frame the building, especially to the south-west and south-east (species inferred).
- A southern magnolia, crape myrtles, azaleas, clipped hollies and boxwood, and nandina.
- Ferns and liriope under the trees.
- In summer, orange daylilies and yellow annuals in the flag-circle beds (c07).
- OSM maps no individual trees here, so place trees from the photos.
- In June the oaks hide most of the building from the south-east lawn (c07).

**Neighbours:**

- **East:** the Carnegie Building (way/42706710).
- **North-east:** the Bradley Building (way/42706705), attached, with the Whistle Bistro café (node/8533230593).
- **North:** the French Building, the old Textile building (way/42706702).
- **Further north:** the Holland Building, "Holland (Whistle)" (way/42706690). Its chimney (node/3761375472) is at
  x 240.8, z 163.4.
- **South-west:** the Savant Building (way/42830543). The 1921 ANAK stair connects it to Tech Tower.
- **West:** Cherry Street, at about x 169.
- **South:** North Avenue, at about z 370.
- **Farther east:** Bobby Dodd Stadium.

**Memorials** (Wikipedia unless marked):

- The Class of 1903 marble drinking fountain (1911), east of the main entrance. Not photographed.
- The Class of 1925 World War I marble exedra bench, near the main entrance. Seen in c26, but I could not fix its exact
  spot.
- A marble bench for Paul Howes Norcross, a few feet from the Class of 1925 bench. Not photographed.
- A Georgia Historical Society marker near the entrance. Not seen.
- The Class of 1932 history placard near the rear entrance. Not seen.
- The 1921 ANAK stair to the Savant Building.
- The "steam engine" (a steam-driven air compressor) on Cherry Street near the top of the Hill. Not photographed.

### Signature features, ranked by what reads from 20–60 m away

1. **The tower and its four TECH signs.** White letter faces with gold returns, far above the main roofline.
2. **The steep pale-verdigris spire.** It has a gold finial, white-capped corner pinnacles and white-capped turrets
   around the dormer gables.
3. **Warm red brick with crisp white trim.** White cornices and window frames, plus light stone bands.
4. **The long axial granite stair climbing the hill.** Black lantern posts with banners and a central handrail.
5. **The double-arched portico.** A pink marble centre column and a frieze with metal letters.
6. **The roofscape.** Grey hipped roofs, the steep west gable, the round corner turret with its conical cap, dormers
   and chimneys.
7. **The window rhythm.** Grouped white-framed windows, round arches on the 3rd floor, and the big arched tower window.
8. **Big oaks and planted banks** framing the building on the crest.

### Viewpoints

All eye heights are 1.6 m above local ground.

| # | Spot | Lat, lon | x, z | Heading | Matches |
|---|---|---|---|---|---|
| V1 | Foot of the main stair, on axis | 33.7721368, -84.3947136 | 242.1, 279.0 | about 3° (north), 25.8 m to the tower | c03; c02 is taken a few metres up the stair |
| V2 | South-east lawn, flag circle | 33.7716466, -84.3941332 | 295.8, 333.2 | about 327°, 95.5 m to the tower | c08 (GPS in EXIF) |
| V2b | South-east lawn, flowerbed walk | 33.7717280, -84.3940111 | 307.1, 324.2 | about 318° | c07 (GPS in EXIF; June, oaks in leaf) |
| V3 | Brick walk west of the grave | 33.7725890, -84.3950118 | 214.5, 229.0 | 107° to the grave (7.2 m); 130° to the tower (37.8 m) | Close to c01, which was taken from farther north-west looking about 135° (position uncertain) |

**Light at the game's default time** (10 October, 16:30 EDT): the sun is at azimuth 236° and altitude 30° (computed).
The south and west faces are lit and the east and north faces are in shade. From V1 the sun comes from behind the
viewer's left shoulder.

### Night

- **Letters:**
  - Faces glow white from the white neon.
  - Faces seen at an angle glow warm gold, from the gold returns and gold neon (n02).
  - Seen head-on, they read white (n01, n02).
  - GT kept white and gold neon in 2018.
- **Spire:**
  - Floodlit from the lights on the sign frames, which are LED since 2018 (Henry).
  - n02 shows it warm gold and n01 shows it cool silver-white. Both photos are undated sales previews, so their colour
    may be edited.
  - The turret caps catch the light and the finial glints.
- **Building:**
  - Windows glow warm.
  - Two downlights light the portico.
  - Warm lantern posts line the stair and walks (c21, dusk in snow).
- **Suggested emissive colours** (eye, inferred):
  - letter faces `#FFF6E6`;
  - gold edges and gold neon `#FFC548`;
  - warm spire floodlight `#FFD79A`.
- DESIGN.md asks for "the gold-lit TECH sign". The real sign has white faces with gold edges. See Open questions.

### Photos viewed

Each entry gives the source URL, the local path, what the photo showed, and what it changed in these notes. Commons
thumbnails were 1280 px wide.

1. `https://commons.wikimedia.org/wiki/File:Tech_Tower_Building_-_1.jpg` - `REFS/c01_ttb1.jpg` (crop
   `REFS/crops/c01_grave_area_x3.jpg`)
   - Showed: December 2023, from the north-west walk looking south-east. The chapel wing with tall round-arched windows,
     the west-wing gables and the tower behind. The crop shows Sideways' marker in a grey-chip bed under an oak, beside
     the brick walk, with the granite ashlar basement behind.
   - Changed: confirmed the grave is on the north-west side; set the chapel wing form and the basement material.
2. `https://commons.wikimedia.org/wiki/File:Tech_Tower_Building_-_2.jpg` - `REFS/c02_ttb2.jpg` (crop
   `REFS/crops/c02_tower_x3.jpg`)
   - Showed: December 2023, frontal view from partway up the main stair. The tower, portico, lantern posts with
     banners, the granite stair and its central rail.
   - Changed: the order of elements on the tower front; stair details; the letter-to-tower ratio.
3. `https://commons.wikimedia.org/wiki/File:Tech_Tower_Building_-_3.jpg` - `REFS/c03_ttb3.jpg` (crop
   `REFS/crops/c03_stair_x3.jpg`)
   - Showed: the full front from the foot of the stair, on axis.
   - Changed: the stair riser count (about 25); viewpoint V1.
4. `https://commons.wikimedia.org/wiki/File:Tech_Tower_Building_-_4.jpg` - `REFS/c04_ttb4.jpg` (crop
   `REFS/crops/c04_tower_grid.jpg`)
   - Showed: the front from the lawn to the south-south-east.
   - Changed: second measurement of heights; the lawn and stair layout.
5. `https://commons.wikimedia.org/wiki/File:Tech_Tower_Building_-_5.jpg` - `REFS/c05_ttb5.jpg` (crop
   `REFS/crops/c05_tower_grid.jpg`)
   - Showed: a lawn view similar to c04.
   - Changed: third measurement; colour samples for brick, trim and roof.
6. `https://commons.wikimedia.org/wiki/File:Tech_Tower_Building_-_6.jpg` - `REFS/c06_ttb6.jpg` (crop
   `REFS/crops/c06_letters_x2.jpg`)
   - Showed: a south-west close-up looking up. The south and west TECH signs, the turrets and dormers, and the west
     gables.
   - Changed: letter colours (white faces, gold returns); the turret and dormer layout; brick samples.
7. `https://commons.wikimedia.org/wiki/File:Tech_Tower_-_June_2024.jpg` - `REFS/c07_june2024.jpg`
   - Showed: 8 June 2024, GPS 33.771728, -84.394011. From the south-east beds, oaks in full leaf hide most of the
     building; the tower and spire rise above the trees; orange daylilies and yellow flowers.
   - Changed: summer lawn and foliage colours; viewpoint V2b; the note that the trees hide the building.
8. `https://commons.wikimedia.org/wiki/File:Tech_Tower_in_Atlanta.jpg` - `REFS/c08_inatlanta2022.jpg`
   - Showed: 29 January 2022, GPS 33.771647, -84.394133. The flag circle with the US flagpole, the walk toward the
     building, bare trees.
   - Changed: viewpoint V2; the position of the flag circle.
9. `https://commons.wikimedia.org/wiki/File:TechTowerSign.jpg` - `REFS/c09_sign.jpg`
   - Showed: undated, pre-2018 letters. A close-up looking up at TECH: white faces with neon tubes, gold returns, the
     dormer behind with white raking trim, turret caps, and grey spire shingles.
   - Changed: letter colours and letterform; letters stand in front of the dormer.
10. `https://commons.wikimedia.org/wiki/File:Tech_Tower,_GA_Tech.jpg` - `REFS/c10_fromcrosland.jpg`
    - Showed: 13 November 2019. The north TECH sign and the spire seen from Crosland Tower, with the Midtown skyline
      behind.
    - Changed: confirmed the north sign; the spire was grey-teal in 2019.
11. `https://commons.wikimedia.org/wiki/File:Sideways_tombstone.jpg` - `REFS/c11_sideways1.jpg`
    - Showed: 19 May 2020. Sideways' marker at an angle: the slanted face, the base slab, pennies, a GT bobblehead,
      and the stone-chip bed.
    - Changed: the marker's form and its estimated size.
12. `https://commons.wikimedia.org/wiki/File:Sideways_tombstone_2.jpg` - `REFS/c12_sideways2.jpg`
    - Showed: 5 December 2019. The marker head-on; the inscription and the oval portrait are legible.
    - Changed: the inscription text and layout.
13. `https://commons.wikimedia.org/wiki/File:Tech_Tower_Building_-_7.jpg` - `REFS/c13_ttb7.jpg`
    - Showed: December 2023, from the south-west looking up through oaks with late leaves. The west façade, turrets and
      tower.
    - Changed: the west-end gable and turret massing.
14. `https://commons.wikimedia.org/wiki/File:Tech_Tower_Building_-_8.jpg` - `REFS/c14_ttb8.jpg`
    - Showed: a similar south-west view, tighter on the tower and the west gables.
    - Changed: confirmed the dormer, turret and pinnacle count.
15. `https://commons.wikimedia.org/wiki/File:Tech_Tower_Building_-_9.jpg` - `REFS/c15_ttb9.jpg`
    - Showed: from the south-west and west. The west elevation with stepped gables and the loggia.
    - Changed: the west elevation notes.
16. `https://commons.wikimedia.org/wiki/File:Tech_Tower_Building_-_10.jpg` - `REFS/c16_ttb10.jpg` (crops
    `REFS/crops/c16_towertop_grid.jpg` and `REFS/crops/c16_towerbase_grid.jpg`)
    - Showed: the front from the south-east lawn.
    - Changed: the main height measurement (pixel rows); the spire width and pitch; colour samples.
17. `https://commons.wikimedia.org/wiki/File:Tech_Tower_Building_-_11.jpg` - `REFS/c17_ttb11.jpg`
    - Showed: the front from the south lawn with the stair, a bench and lawn walks.
    - Changed: the lawn furniture and planted banks.
18. `https://commons.wikimedia.org/wiki/File:Tech_Tower_sideview.jpg` - `REFS/c18_sideview2013.jpg`
    - Showed: 30 September 2013, dusk. The tower from the side through trees, with the old letters.
    - Changed: little; confirmed the 2013 spire colour was dull grey.
19. `https://commons.wikimedia.org/wiki/File:Tech_Tower_Entrance-1.jpg` - `REFS/c19_entrance1.jpg`
    - Showed: 1 October 2013. The portico head-on: two arches, the centre column, frieze lettering, porch steps with
      black rails, and lanterns.
    - Changed: the portico description and the porch steps.
20. `https://commons.wikimedia.org/wiki/File:Tech_Tower_Entrance-2.jpg` - `REFS/c20_entrance2.jpg`
    - Showed: 1 October 2013. The portico closer: the column, the doors and the porch steps.
    - Changed: the pink marble column colour; the door colour.
21. `https://commons.wikimedia.org/wiki/File:Tech_Tower_snow.jpg` - `REFS/c21_snow2025.jpg`
    - Showed: 10 January 2025, dusk in snow from the lawn. Warm windows and lit lantern posts.
    - Changed: the night and dusk notes.
22. `https://commons.wikimedia.org/wiki/File:Georgia_Institute_of_Technology_Historical_District_-_panoramio.jpg` -
    `REFS/c22_panoramio_nw.jpg`
    - Showed: undated (Panoramio), GPS 33.772865, -84.394999. From the north-west: the north gable of the west wing,
      the chapel wing's round-arched windows, and chimneys.
    - Changed: the north elevation notes.
23. `https://commons.wikimedia.org/wiki/File:Georgia_Institute_of_Technology_Historical_District_-_panoramio_-_Idawriter.jpg` -
    `REFS/c23_panoramio_e.jpg`
    - Showed: undated (Panoramio), GPS 33.772684, -84.394202. The north-east courtyard between Tech Tower and Bradley:
      the east side with a pre-2016 fire escape, picnic tables and stair rails.
    - Changed: the east and courtyard notes; the fire escapes are gone today.
24. `https://commons.wikimedia.org/wiki/File:Admin_Building_tower_6277c.jpg` - `REFS/c24_tower6277c.jpg`
    - Showed: 5 February 2008. The tower front close-up with a student on the steps; a grey spire; the steps look
      brick-faced.
    - Changed: the 2008 spire colour; the note on the stair material.
25. `https://en.wikipedia.org/wiki/File:StealingTechTowerT.jpg` (image
    `https://upload.wikimedia.org/wikipedia/en/c/c0/StealingTechTowerT.jpg`, 250 px) - `REFS/c25_stealingT_2001.jpg`
    - Showed: 2001, black and white. GT Facilities workers on the tower ledge re-fixing the T next to the E, with
      fish-scale spire shingles and a turret behind.
    - Changed: how the T sits on the ledge in front of the spire (for the mission).
26. `https://commons.wikimedia.org/wiki/File:GT_WWI_memorial_6274.jpg` - `REFS/c26_wwi_memorial_2008.jpg`
    - Showed: 5 February 2008. The Class of 1925 marble exedra bench on a paved pad. The buildings behind are not
      identified.
    - Changed: the memorial's form. Its spot near the entrance is inferred from Wikipedia and from the photographer's
      timestamps between c27 and c24.
27. `https://commons.wikimedia.org/wiki/File:GT_landmark_6269.jpg` - `REFS/c27_gt_landmark_2008.jpg`
    - Showed: 5 February 2008. The top of the tower from below: the letters, cornice, dormer, pinnacles and a grey
      spire.
    - Changed: the tower-top details; the gold returns seen from below.
28. `https://news.gatech.edu/archive/sites/default/files/tech_tower_new_letters_2.jpg` -
    `REFS/g01_newletters_ready_2018.jpg`
    - Showed: 2018. The new TECH letters on the ground before installation: white faces, gold returns, a black frame.
    - Changed: the frame mounting and the colours of the new letters.
29. `https://news.gatech.edu/archive/sites/default/files/tech_tower_new_letters_3.jpg` -
    `REFS/g02_oldletters_moved_2018.jpg`
    - Showed: 2018. Workers carrying the old letters (yellow-gold returns, white faces).
    - Changed: letter size measured against a person (1.30–1.38 m).
30. `https://news.gatech.edu/archive/sites/default/files/image-2.jpg` - `REFS/g03_westside_new_2018.jpg` (downscaled to
    1280 px)
    - Showed: 2018. A crane setting the new west-face letters; a teal-grey spire; the dormer and turrets.
    - Changed: the 2018 frame and floodlight layout; the spire colour in 2018.
31. `https://news.gatech.edu/archive/sites/default/files/tech_tower_letters_replaced.jpg` -
    `REFS/g04_removal_2018.jpg`
    - Showed: 2018. A worker in a lift basket at the ledge beside the old letters, with brackets, floodlights and the
      ledge.
    - Changed: the mounting details (brackets, ledge, floodlights).
32. `https://news.gatech.edu/archive/sites/default/files/uploads/images/gallery_images/16c10303-p14-026.jpg` -
    `REFS/g05_neon_outline_2016.jpg`
    - Showed: 2016. A spare neon tube shaped as an E, lying on the floor of a brick-walled tower room.
    - Changed: the letterform (slab serif) and the neon-tube look of the faces.
33. `https://news.gatech.edu/archive/sites/default/files/uploads/images/gallery_images/16c10303-p14-032.jpg` -
    `REFS/g06_inside_TECH_2016.jpg`
    - Showed: 2016, fisheye. From the ledge between the letters looking north: gold letter returns framing the Holland
      chimney and the Midtown skyline.
    - Changed: the depth and gold colour of the returns; the view from the T (useful for the mission).
34. `https://images.pixels.com/images/artworkimages/mediumlarge/3/georgia-tech-tower-night-shot-richard-krebs.jpg` -
    `REFS/n01_krebs_night.jpg`
    - Showed: undated night shot (watermarked sales preview). The spire floodlit cool white; TECH glowing white.
    - Changed: the night look of the letters; a cool spire variant.
35. `https://images.pixels.com/images/artworkimages/mediumlarge/1/georgia-tech-atlanta-georgia-reid-callaway.jpg` -
    `REFS/n02_callaway_night.jpg`
    - Showed: undated night shot (watermarked sales preview). Two faces: the frontal one white, the oblique one warm
      gold; the spire floodlit warm gold.
    - Changed: the white-versus-gold reading by angle; a warm spire variant.

I did not open these Commons files, so they are not described here: SidewaysHeadstone.jpg, TechTowerPlaque01, the
steam whistle images, "Tech Tower-1" to "-7", 6282, 6284, and the panorama, skyline and historic images.

### Inferred (no photo or source)

- The garden-level floor at −3 m, the main ridge at about +26 m, and the 0.5 m eave overhang.
- All roof pitches are estimates from oblique photos (main hips 40–45°, gables 45–60°, chapel 25–30°, spire 63–65°).
- The east polygonal bay comes from OSM only; its look is unknown.
- Letter depth (about 0.3 m) and word span (6.4–6.5 m) come from photo proportions.
- Tree species (the oaks are not identified to species) and tree positions. OSM has none here.
- Lawn colour on 10 October. The photos are from June and December; Atlanta lawns are usually still green in early
  October.
- Colours marked "eye" in the table, the finial colour, and the night emissive colours.
- Game-unit heights (y) depend on the DEM; the terrace is at about y 17.5.
- The exact spot of the Class of 1925 bench; the fountain, the Norcross bench and the markers were not seen.
- The stair riser count is ±2; the porch step count (about 9) is from the c19 and c20 views.

### Open questions

- **Night sign:** should the TECH sign look as it really does (white neon faces with gold edges), or follow DESIGN.md's
  "gold-lit TECH"?
- **Spire colour:** today's pale verdigris (2023–24 photos), or the older grey to grey-teal look?
- **Foliage on 10 October:** in leaf, the oaks hide most of the building from the lawn (c07). Should they be thinned
  for views and gameplay?

---

## Stealing the T

### The tradition

- Students take the letter T from one of the four TECH signs on Tech Tower.
- By custom, the T is returned at **halftime of the Homecoming football game**, and the thieves are celebrated. The 1999
  group instead offered to return theirs during the Homecoming Parade. Homecoming is played at Bobby Dodd Stadium, just
  east of Tech Tower.
- Theft crews take dramatic pseudonyms. Recorded examples:
  - the "Magnificent Seven" (1969). A group of the same name stole the steam whistle in 1963 and gave it to Dean
    George Griffin when he retired in 1964 (GT Alumni "T-Files").
  - the "Mystic Marauders";
  - the "Sneaky Four".
- Rumours of a "perfect T theft" plan kept in the Institute archives appear to be false (Wikipedia).
- The Student Government Association (2011) stressed that the tradition is only the Tech Tower T. Taking Ts from other
  campus signs is vandalism, not tradition.

### Which letter, where it is, how it is mounted

- **Which letter:**
  - Tradition says the first T taken should be the **east-facing** one, which faces the I-75/85 Downtown Connector and
    is the easiest to see from it. Sources: the 2011–12 student T-Book, quoted by GT News in 2011, and Wikipedia.
  - Every documented attempt since 1997 went for the **north** T: in 1997 the north, south and west Ts were attacked
    and the north one removed; the north T was taken again in 1999, 2001 and 2014.
  - The face taken in 1969 is not recorded.
- **Where the T is:** the T is the leftmost letter as seen from outside. Positions are derived from the OSM tower
  outline, centred on each face. Every T is at **+30.1 to +31.5 m above the front terrace** (about y 47.6–49.0).

| Face | Viewer looks | T is at the face's | T centre (x, z) | Lat, lon |
|---|---|---|---|---|
| East (tradition) | west | south end | 247.5, 255.9 | 33.7723461, -84.3946552 |
| North (most taken) | south | east end | 246.2, 249.4 | 33.7724045, -84.3946698 |
| South (front) | north | west end | 241.0, 257.1 | 33.7723349, -84.3947260 |
| West | east | north end | 239.6, 250.7 | 33.7723932, -84.3947406 |

- **The object:**
  - A steel channel letter, 4 ft tall by 4 ft wide (about 1.2–1.3 m) and about 0.3 m deep.
  - White face with exposed white neon tubes, gold sides (returns).
  - It stands on the ledge above the tower cornice, in front of the dormer gable (c25, c27, g04). Its weight is not
    published (inferred: tens of kilograms).
- **Mounting:**
  - 1949–2018: the letters were bolted through mounting holes whose positions differed on each face.
  - Since 2018: each face's four letters sit on one black steel frame. The frame is fixed through the same holes and
    braced with steel angle brackets, with floodlights on arms.
  - The neon is wired in strands (AJC).
- **Security** (added after 1999):
  - pressure-sensitive roof tiles;
  - fibre-optic cable running through the letters;
  - an audible alarm.
  - In 2001, removing the T set off the alarm and the thieves were caught on the spot.

### Timeline at Tech Tower

| When | Face | What happened | What came after |
|---|---|---|---|
| April 1969 | not recorded | First theft. Fraternity brothers calling themselves the Magnificent Seven were inspired by a 1968 Harvard prank. At his retirement celebration they gave the 5 ft T, which glowed yellow, to President Edwin D. Harrison as a keepsake. | Interim president Vernon Crawford was so angry he considered cancelling classes. The T came back a few days later by helicopter, at Atlanta mayor Ivan Allen's request. |
| 6 Nov 1997, evening | north, south, west attempted | Five students with hacksaws, tin snips and rappelling gear. The north T was removed. | GT Police caught them on an anonymous tip. The north T was found in the back of a blue Ford Explorer parked at the Copper Kettle on Howell Mill Road. Each student paid $2,446.75 in damages; no criminal charges. The T was reinstalled on 31 Jan 1998, 87 days later. |
| 3 Jun 1999, morning | north | A group of six or seven people lowered the T on a rope and hid it. They sent The Technique a letter with a photo of the T on holiday in Berkeley Springs, West Virginia, signed George P. Burdell. They offered to return it at the Homecoming Parade if no charges were filed. | GT said the thieves would be punished harshly, so the T was never returned. |
| 1999 | — | A visitor was killed in a fall while climbing Alexander Memorial Coliseum. | President G. Wayne Clough banned T theft and the climbing of any campus building. The security measures above were added. |
| 28 May 2001 | north (the replacement) | Three students removed the T from its mount. | The removal tripped the alarm and they were caught. The student court found two guilty and suspended them. |
| 18 Mar 2014 | north | Found missing around midday (WSB-TV, Wikipedia). | The thief admitted it that afternoon. He was suspended through the summer and had to retake his classes. Wikipedia gives restitution of $14,823.98, but that sentence is tagged "citation needed". |
| Spring 2018 | all | Every letter was replaced (not a theft). | The old letters went to the Alumni Association. |

### How often, and what happened after

- **Frequency:** 5 documented incidents at Tech Tower in 45 years (1969–2014). Four of them involved the north T.
  - Outcomes: one T was returned with ceremony (1969); two were recovered (1997, 2001); one was never returned (1999).
  - Henry Incorporated says Ts were taken several times; most were returned or recovered, and some had to be replaced.
  - I found no documented Tech Tower theft after 2014. GT's April Fools pages from 2024 claiming the letters were gone
    are satire.
- **How the administration reacted over time:**
  - 1969: anger.
  - Later: presidents looked the other way. President John Patrick Crecine even praised it as one of the all-time
    great rituals.
  - 1999 onward: Clough's ban.
  - Today: theft is officially punishable by expulsion, though that has never actually been applied.
- **Copycats:**
  - Late 2001: the "Caldwell Liberation Army" took 32 Ts from 16 campus buildings over two nights.
  - October 2005: a replica T was taken from the Student Services Building and returned two days later.
  - February 2006: vinyl T stickers were taken from campus signs.
  - 4 November 2006: a T vanished from an NC State banner during a game; it may simply have fallen.
  - 2012: a T was pried off Virginia Tech's Lane Stadium sign. GT's president returned it with an apology.
  - 2010–11: T thefts across campus cost GT over $100,000.
- **"Keep the T in Tech" (26–30 September 2011):**
  - The student government's campaign: a petition and an open forum.
  - An amnesty day: stolen Ts were collected in the Ramblin' Wreck on Tech Walk.
  - An evening event about the real Tech Tower tradition, held at the steam engine on Cherry Street, next to Tech Tower.

### Mission facts (for the designer)

- **Target:**
  - The east T is the traditional choice. The north T is the historically common one.
  - The T is about 30 m up, on a ledge about 0.6–1.0 m wide, in front of a dormer gable, between two capped turrets.
- **Time:** at night or in the evening (1997 evening, 1999 morning). The letters are lit neon at night, so a thief at
  work shows against the glow.
- **Getting up:**
  - Real thieves climbed or rappelled.
  - Buzz flies (DESIGN.md).
  - Old hardwoods crowd the tower; the 2018 crane had to thread through their branches.
- **Hazards from the real security:**
  - pressure-sensitive roof tiles (landing on the roof sets off the alarm);
  - alarm fibre through the letters (removing the T trips it, as in 2001);
  - an audible alarm;
  - GT Police;
  - anonymous tips.
- **Tools on record:** hacksaw, tin snips, rope to lower the T (1999).
- **Hiding the T:** in 1997, the back of an SUV in a restaurant parking lot on Howell Mill Road. In 1999, a road trip
  out of state with a photo sent to the student paper, signed George P. Burdell. This ties into DESIGN.md's hidden
  Burdell signatures.
- **"Home":** by custom, show the T at halftime of the Homecoming game at Bobby Dodd Stadium. The 1969 T was presented to
  the retiring president.
- **Crew names on record:** Magnificent Seven, Mystic Marauders, Sneaky Four.
- **Tone:** in real life this is banned and dangerous; the 1999 ban followed a fatal fall. Treat the game version as a
  Buzz fantasy, and do not present it as a how-to.

### Photos viewed (this topic)

c25 (2001 repair on the ledge), c06, c09, c27 (letters at different angles), g01–g04 (2018 frames and mounting) and g06
(the view from the ledge). Each is described under Tech Tower, Photos viewed. I did not view a photo of any actual
theft.

### Inferred

- The positions of the Ts come from the OSM outline plus photo proportions.
- The weight of the T.
- The suggested mission beats, which are drawn from the incidents above.

### Open questions

- Which T should the mission target: the traditional east T or the usually stolen north T? And where is "home": halftime
  at Bobby Dodd, the player's dorm, or a frat house on the new frat row?
- How should the real ban and security appear: as alarms and police in the game, plus a line of disclaimer?

---

## Sideways' grave

### Location

- **OSM:** **node/12896169857** (`cemetery=grave`, name "Sideways"): **33.7725703, -84.3949373; x 221.4, z 231.1.**
- **Relative to the building:** about 6.6 m west of Tech Tower's west wall, level with the north-west corner of the
  west wing (wall corner at x 228.0, z 231.4). It is beside the brick walk and the north-west diagonal footway
  (way/367446203), under a big oak.
- **Agreeing sources:**
  - Waymarking gives N 33° 46.357′, W 084° 23.697′, which is x 220.2, z 225.9, about 5 m from the OSM node.
  - Roadside America: at the north-west corner, under a tree.
  - Atlas Obscura's text: north-west side, on a small gravel path. Its map pin falls inside the building, so I did not
    use it.
  - Photo c01 and its crop show the grave on the north-west side.
- **Conflicting sources:**
  - Wikipedia's traditions article puts it near the south-east corner. Every other source contradicts that, so it is
    rejected.
  - Wikipedia's Tech Tower article puts it near the rear entrance. That is vague but not inconsistent.
  - The 1947 student paper, as quoted by GT Alumni in 2024, said students buried her in the plot between the Textile
    Building and the Post Office. The old Textile building (the French Building, way/42706702) is just north of Tech
    Tower, so this fits the north-west side.

### Setting (c01 crop)

- An oval bed of blue-grey stone chips, about 2–2.5 m long (estimated), with a black edging strip.
- Mulch, pine straw and ferns around the bed.
- A large oak trunk right behind the marker.
- The red brick walk in front.
- A black lamp post nearby.
- Tech Tower's granite basement wall in the background.

### Marker (c11, c12)

- **Form:** a small slant-faced headstone of grey speckled stone on a low base slab. Sources say it is marble, donated
  by the McNeel Marble Company of Marietta and engraved in Chicago. It was dedicated in March 1948.
- **Inscription:** incised capitals.
  - Top row: "MAR. 1, 1945", then an oval porcelain portrait of a white dog with a dark patch over one eye and ear, then
    "AUG. 14, 1947".
  - Then "SIDEWAYS".
  - Then "EVER FAITHFUL AND TRUE".
  - Then "COMPANION OF STUDENT BODY OF GA. TECH".
- **What people leave:** the slant face and the base are covered in pennies. Small tokens, such as a GT bobblehead,
  are left on it.
- **Size** (estimated from the 19 mm pennies):
  - slant face about 0.75 m wide and 0.40 m along the slope;
  - back about 0.30 m high; front edge about 0.15 m (inferred);
  - base about 0.90 × 0.55 × 0.12 m.
- **Facing:** not determined. I infer it faces the walk, to the west or north-west. Wikipedia says the stone was turned
  90° clockwise at some point, but the claim is uncited.
- **Colours** (eye):

| Part | Values |
|---|---|
| Stone | `#A9A69F` / `#C6C3BB` / `#DCD9D1` |
| Incised letters | `#6B6862` |
| Stone chips | `#6E7780` / `#8D959C` |
| Pennies | `#8E5533` / `#B8774A` |

### The story in two sentences

Sideways, a white terrier with a black patch over one eye, was thrown from a moving car in front of The Varsity as a
puppy, which left her walking with her shoulders about 15° out of line with her hindquarters. Nursed back to health by
boarding-house owner Annie Schofield, she was the students' unofficial mascot from 1945 to 1947, going to classes and
games, sleeping in a different dorm each night and eating at Brittain Dining Hall, until she ate rat poison in August
1947 and students buried her beside Tech Tower.

### Ritual

- Students leave a penny on the grave for good luck, including luck on tests and assignments (GT Alumni; Atlas
  Obscura).
- Small tokens are left too (c11, c12).

### Photos viewed (this topic)

- c11 and c12: the marker. c01 and its crop: the setting.
- Each is described under Tech Tower, Photos viewed.
- The Commons file SidewaysHeadstone.jpg (2007) was not opened.

### Inferred

- The size of the bed and the marker (from the penny scale).
- The marker's facing.
- All colours in this section.

### Open questions

- Should the grave be interactive? For example, the player could drop a penny for a short luck buff.

---

## Sources read

- Wikipedia, "Tech Tower" (wikitext): https://en.wikipedia.org/wiki/Tech_Tower
- Wikipedia, "Traditions of the Georgia Institute of Technology":
  https://en.wikipedia.org/wiki/Traditions_of_the_Georgia_Institute_of_Technology
- HSR (2012), text bitstream:
  https://repository.gatech.edu/server/api/core/bitstreams/f044b801-ca0b-4bb7-964b-e6f80d6358ee/content
  (item: https://repository.gatech.edu/entities/archivalmaterial/9f44025a-6c10-4eee-a0b0-89a63f71f195)
- GT News (2018), "Tech's oldest building gets new letters":
  https://news.gatech.edu/archive/features/techs-oldest-building-gets-new-letters.shtml
- GT News (2016), "Hidden Georgia Tech: Tech Tower":
  https://news.gatech.edu/archive/features/hidden-georgia-tech-tech-tower.shtml
- GT News (2016), "Renovating Tech Tower": https://news.gatech.edu/archive/features/renovating-tech-tower.shtml
- GT News (2011), "The 'Best-Known' Tech Landmark": https://hg.gatech.edu/node/65481
- GT News (2011), "Students Campaign to 'Keep the T in Tech'": https://hg.gatech.edu/node/70267
- Henry Incorporated, Tech Tower project page: https://henryinc.com/portfolio/tech-tower/
- Atlanta Journal-Constitution (2018), "Iconic Georgia Tech sign gets facelift":
  https://www.ajc.com/news/local-education/iconic-georgia-tech-sign-gets-facelift/c6hbDALjAe0tA023DwfU4N
- WSB-TV (18 March 2014), "'T' stolen from Georgia Tech tower":
  https://www.wsbtv.com/news/local/t-stolen-georgia-tech-tower/137318715/
- Georgia Tech Alumni Association (2024), "The T-Files": https://www.gtalumni.org/news/2024/the-t-files.html
- Waymarking, "Ever Faithful and True": https://www.waymarking.com/waymarks/wm2DCP_Ever_Faithful_and_True
- Roadside America tip 7582: https://www.roadsideamerica.com/tip/7582
- Atlas Obscura, "Sideways' Grave": https://www.atlasobscura.com/places/sideways-grave
- OpenStreetMap API 0.6 map call (bbox -84.3962,33.7708,-84.3932,33.7737), one Nominatim query ("Tech Tower Atlanta"),
  and AWS terrarium elevation tiles at zoom 15.
