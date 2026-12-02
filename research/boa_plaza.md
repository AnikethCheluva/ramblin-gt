# Bank of America Plaza: research notes

Reference research for rebuilding Bank of America Plaza (600 Peachtree St NE), the tallest thing on the RAMBLIN'
skyline. Researched 2 December 2026. Facts and measurements only, no code.

Conventions used in this file:

- Local metres follow DESIGN.md: `x = (lon + 84.39733) * 92530.6` (+x east), `z = -(lat - 33.77466) * 110574` (+z
  south). `world.json` stores rings in decimetres.
- Heights are in metres above the **plaza at the corner portals**. I take this as the street level at the main entrance
  (the north portal, facing North Avenue). In the game terrain the plaza under the tower centre is +28.2 m above `h0`
  and the North Avenue curb in front of the north portal is +25.0 m. Treat the 3 m step as plaza steps or a ramp
  (inferred). CTBUH heights are measured from the lowest main pedestrian entrance, so 311.8 m to the tip uses this
  datum.
- "Corner-on" means a view along a diagonal of the square plan. Almost every street and campus view is close to
  corner-on, because the corners point north, east, south and west.
- Photos are not in the project. They are in
  `REFS = /private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/boa_plaza/`.
  Crops and measurement sheets are in `../../sheets/` next to it. 70 photos and drawings were opened and viewed. Each
  one is listed under "Photos viewed".

---

## What the game gets wrong today

The OSM data drives the current model:

- way 39449840: `height=311.8`, `building:levels=55`, `roof:shape=pyramidal`, `roof:height=27`
- world.json: `h 3118`, `rh 270`

So the game draws a 284.8 m prism with a 27 m gold pyramid. The real building differs in four ways:

1. **Shaft height.** The granite shaft stops at **230.7 m**. A dark open gap follows, about 4.3 m.
2. **Crown.** The crown is a **50.4 m open steel-lattice pyramid** (235.7 to 286.1 m), built in three tiers with
   gold-trimmed ledges.
3. **Finial.** A **25.7 m cream-and-gold finial** sits on the pyramid and reaches 311.8 m. OSM's `roof:height=27` is
   really this finial: 311.8 m tip minus the 284.4 m "roof".
4. **Plan.** The ring is the upper-tier plan. The lower 169 m is about 61 m corner to corner, not 53 m.

Each corner has a full-height re-entrant notch. The notch deepens at two setbacks (169.1 m and 212.8 m). At the
ground, each notch is closed by an arched portal about 23.5 m high.

---

## Bank of America Plaza

### Identity

- **Name:** Bank of America Plaza. Nickname: "Pencil Building", which is the description of Commons photo 15.
- **Earlier names:**
  - NationsBank Plaza, the name at opening. The architect's archived image files are titled "NationsBank".
  - Planned as C&S Plaza for Citizens & Southern, which merged into NationsBank. Source: Wikipedia, recalled, not
    re-read this session.
  - Renamed Bank of America Plaza after the 1998 NationsBank–BankAmerica merger.
- **Address:** 600 Peachtree Street NE, Midtown Atlanta.
- **Block:** the whole block between North Avenue (north), Peachtree St (east), West Peachtree St (west) and Linden
  Ave (south).
- **Architect:** Kevin Roche John Dinkeloo and Associates (KRJDA). Their archived project page lists start 1989,
  completion 1993, and 1,471,247 sq ft for the whole project. The tower opened in 1992 (Wikipedia, recalled).
- **Rank:** tallest building in Atlanta and in the south-east US (CTBUH, Wikipedia).
- **Design intent (KRJDA, paraphrased):**
  - The site has its full frontage on North Avenue at the crest of a hill.
  - The tower is square in plan and set diagonally, with its faces at 45° to the bounding streets.
  - It sits centrally on the North Avenue frontage, with a landscaped park on each side.
- **OSM:** way **39449840**. Centre of the ring vertices: 33.770865, -84.386139, which is **x 1035.5, z 419.6**.

### Size (with sources)

| Quantity | Value | Source |
|---|---|---|
| Tip of finial | **311.8 m** (1,023 ft) | CTBUH (skyscrapercenter building 429); OSM `height`; Wikipedia |
| "Roof", meaning the pyramid top | **284.4 m** (933 ft) | Wikipedia; SkyscraperPage |
| Pyramid top platform, measured | **286.1 m** | Photo 23 (arithmetic below). Agrees with 933 ft within 1.7 m |
| Finial length | 25.7 m measured; 27.4 m from 1,023 − 933 ft | Photo 23; the 1.7 m gap is where "roof" is taken |
| Top occupied floor | **222 m** | CTBUH |
| Shaft top (cornice) | **230.7 m** | Photo 23 |
| Floors | **55** above ground, plus 4 parking levels below grade | OSM `building:levels`; CTBUH; KRJDA |
| Floor-to-floor | **4.0 m** (13 ft) | Photo 23 floor pitch is 23.0 px. 4.0 m is the assumption that fixes the scale; 55 × 4.0 ≈ 222 m |
| Corner-to-corner, below setback 1 | **61.0 m** (photo); **60.5 m** (satellite, corrected) | Photo 23; ESRI imagery (Plan section) |
| Corner-to-corner, top tier | 54.1 m | Photo 23 |
| Typical floor plate | 24,400–25,547 sq ft rentable | Leasing listings found by web search (URLs not kept) |
| Whole project area | 1,471,247 sq ft | KRJDA |

**Height scale check.** The scale is 0.1739 m/px. It comes from 4.0 m per 23.0 px floor pitch, anchored at the tip
(311.8 m). It also reproduces:

- the SkyscraperPage elevation drawings: setbacks near 169 and 212 m, pyramid base at 230–236 m;
- the published 933 ft roof, within 1.7 m.

A 3.8 m floor would move every crown height up by about 4 m. The drawings rule that out.

### Plan

**Orientation.** The plan is a square rotated 45°. Faces point NE, SE, SW and NW; corners point N, E, S and W. Three
sources agree:

- KRJDA text;
- the OSM ring, whose edges are within about 1° of the 45° axes;
- the satellite view.

**OSM ring, as given.** 20 vertices, area 1,951 m², x 1008.7–1061.7 (53.0 m), z 394.3–445.9 (51.6 m). Work in a
rotated frame:

- `u = 0.7071·(dx − dz)` points NE;
- `v = 0.7071·(dx + dz)` points SE;
- dx and dz are measured from the centre.

In this frame the faces sit at about u = ±25 and v = ±24 to ±25, so the face-to-face width is about 49.5 m.

Each corner is cut by a two-step staircase inside a 13.3 × 13.6 m corner square. Example, the north corner, in (u, v):

```
(11.88,-23.90) → (11.74,-17.25) → (18.60,-17.04) → (18.60,-10.39) → (25.17,-10.32)
```

Steps are 6.6–6.9 m. The convex vertices lie about 25.2 m out along the diagonal, so the ring is only 50–53 m corner
to corner.

**What the photos and imagery show instead:**

1. **The lower shaft is about 61 m corner to corner.** Two independent measurements:
   - **Photo 23**, from the Westin roof 1,277 m south, bearing 7°, so nearly corner-on. The silhouette is
     351 px × 0.1739 = **61.0 m** below setback 1.
   - **ESRI World Imagery**, zoom 19, 0.2482 m/px. The image is about 9° off-nadir, so the tower leans north.
     - The lower shaft spans px x 320 to 577: 257 px = 63.8 m.
     - The west corner's vertical edge drifts west as it rises (−0.078 px per metre of height; −13 px by 169 m). Removing
       that drift gives 244 px = **60.5 m**.
2. **Each corner is a square re-entrant notch, not a projecting prow.** The proof is photo 21 (crops `c21_corner.jpg`,
   `c21_zoom.jpg`), looking straight up a corner.
   - The camera looks up, so nearer points of a horizontal line sit higher in the frame.
   - The granite joints on both notch walls are *higher at their outer edges* and *lower next to the central slot*.
     So the slot is the farthest point: the corner is concave.
   - Each notch wall is pink granite with one column of punched windows. Near the inside corner it turns into dark
     glass. A thin granite fin runs up the inside corner.
   - Photo 23 shows the same pattern corner-on: punched-window pier, dark glazed zone, punched-window pier.
   - The OSM staircase and the satellite crop `sat_scorner.jpg` hint at a central projection. The ground photo is the
     clearer evidence, so I follow it.
3. **The notch is about 11 m deep at the base.**
   - The notch mouth spans 88.5 px × 0.1739 = 15.4 m corner-on in photo 23 (below setback 1).
   - It spans 64–65 px × 0.2482 = 15.9–16.1 m in the satellite crop (the base slab of the south corner).
   - Mouth width = √2·n, so n = 10.9–11.4 m. I use **n = 11.0 m**.
4. **The faces are about 54 m apart.** Corner-to-corner = √2·(F − n), so F = 61.0/√2 + 11.0 = **54.1 m**. I use
   **F = 54 m** (faces at ±27 m).
   - Check: the plate is 54² − 4·11² = **2,432 m² (26,200 sq ft) gross**, against 24,400–25,547 sq ft rentable in
     listings. That fits.
   - Check: one point on the south-east face's base line in the satellite view (x + y = 1238.5 px) lands on F = 54 when
     the centre is taken from the south corner's base.
5. **The setbacks deepen the notch.** The faces run straight up and never set back. Corner-on widths are:
   - 61.0 m below 169.1 m;
   - 57.4 m from 169.1 to 212.8 m (330 px, crop `g23_s12.jpg`);
   - 54.1 m above 212.8 m (311 px).

   With F = 54 these give n = 11.0, 13.4 and 15.7 m. Each setback pulls the corner edges back about 1.7 m along the
   diagonal.

   The top-tier plan comes out at 1,930 m² and 54.2 m corner to corner. That matches the OSM ring (1,951 m²). **The
   OSM ring is the top-tier plan, as traced from a roof view.**

**Proposed rings** (centre x 1035.5, z 419.6; world.json decimetres, `r` order N corner first, clockwise in plan):

| Tier | Heights | n | Offsets from centre (m), N corner first | world.json `r` (dm) |
|---|---|---|---|---|
| Base (portal walls close the notches; 8-sided) | 0–23.5 | 11.0 | (−7.78,−30.41) (7.78,−30.41) (30.41,−7.78) (30.41,7.78) (7.78,30.41) (−7.78,30.41) (−30.41,7.78) (−30.41,−7.78) | 10277,3892, 10433,3892, 10659,4118, 10659,4274, 10433,4500, 10277,4500, 10051,4274, 10051,4118 |
| Lower shaft | 23.5–169.1 | 11.0 | (−7.78,−30.41) (0,−22.63) (7.78,−30.41) (30.41,−7.78) (22.63,0) (30.41,7.78) (7.78,30.41) (0,22.63) (−7.78,30.41) (−30.41,7.78) (−22.63,0) (−30.41,−7.78) | 10277,3892, 10355,3970, 10433,3892, 10659,4118, 10581,4196, 10659,4274, 10433,4500, 10355,4422, 10277,4500, 10051,4274, 10129,4196, 10051,4118 |
| Middle shaft | 169.1–212.8 | 13.4 | same pattern with 9.48 / 28.71 / 19.23 | 10260,3909, 10355,4004, 10450,3909, 10642,4101, 10547,4196, 10642,4291, 10450,4483, 10355,4388, 10260,4483, 10068,4291, 10163,4196, 10068,4101 |
| Top shaft | 212.8–230.7 | 15.7 | same pattern with 11.10 / 27.08 / 15.98 | 10244,3925, 10355,4036, 10466,3925, 10626,4085, 10515,4196, 10626,4307, 10466,4467, 10355,4356, 10244,4467, 10084,4307, 10195,4196, 10084,4085 |

The general formula for one corner, with h = 27 and notch n, is:

- convex edges at (∓0.7071·n, −0.7071·(2h − n));
- inside corner at (0, −0.7071·(2h − 2n)).

Rotate by 90° for the other three corners.

- Each face's flat part is 2h − 2n long: 32.0 m on the lower shaft, 27.2 m middle, 22.6 m top.
- The portal wall at the base spans the notch mouth, √2·n = 15.6 m.

**Fit to neighbours.** The bigger base reaches:

- x 1005.1 at the west corner;
- z 389.2 at the north corner, about 14 m from the North Avenue centreline at z ≈ 375.

Two clashes:

- The OSM annex (x 933–1026) runs into the west corner. Clip the annex against the tower.
- The north-west park polygon pokes about 5 m inside the north-west face near (1010, 416). Clip it.

### Elevation (dimensioned table)

All heights come from photo 23 (`BOA_Plaza_ATL_GA.jpg`, 1213 × 1819 px). The camera is at the Westin Peachtree Plaza
roof, 1,277 m away and nearly level with the crown.

```
h = 311.8 − (y − 27.5) × 0.1739
```

- y is the pixel row and 27.5 is the row of the tip.
- 0.1739 m/px = 4.0 m / 23.0 px.

Widths are corner-on silhouette widths: px × 0.1739. For the octagonal pyramid this equals 2 × apothem.

Crops used: `g23_crown.jpg` (×1.6, rows 0–620) and `g23_s12.jpg` (×1.3, rows 560–900).

| Element | y (px) | Height (m) | Width or plan | Arithmetic and notes |
|---|---|---|---|---|
| Plaza, portals and legs | not visible | 0 → ~23.5 | Base octagon; portal walls 15.6 m wide | Base hidden in photo 23. The 23.5 m capital height is an earlier floor-count reading (±3 m) |
| Lobby | — | 0 → ~8 | — | Curtain wall starts 12 ft (3.7 m) above the lobby floor (KRJDA). Lobby height inferred |
| Lower shaft | to 848 | ~23.5 → 169.1 | 61.0 m corner-on (351 px); F 54, n 11.0 | 311.8 − 820.5 × 0.1739 = 169.1 |
| Setback 1 | 845–852 | **169.1** | Corners step back 1.7 m on the diagonal per side (13 crop px / 1.3 = 10 px = 1.74 m) | Silhouette widens from 330 to 351 px below this row |
| Middle shaft | 597 → 848 | 169.1 → 212.8 | 57.4 m (330 px); n 13.4 | |
| Setback 2 | 597 | **212.8** | 1.65 m per side | 311.8 − 569.5 × 0.1739 = 212.8 |
| Top shaft | 494 → 597 | 212.8 → 230.7 | 54.1 m (311 px); n 15.7 | |
| Shaft top (cornice) | 494 | **230.7** | Flat granite top band | 311.8 − 466.5 × 0.1739 |
| Super-column finials | 476 → 494 | 230.7 → 233.8 | Granite caps rising from the cornice, about 2.4 m wide | Two per face (crop px 484 and 568). A similar cap near each corner horn (uncertain) |
| Dark gap under the pyramid | 469 → 494 | 230.7 → 235.0 | Open, dark, with posts; the finials stand in it | |
| Pyramid base ledge | 465 → 469 | 235.0 → **235.7** | **52.2 m** (300 px), gold edge | Apothem 26.1 m |
| Tier 1 | 428 → 460 | 236.6 → 242.2 | 49.6 m (285 px) → 45.6 m (262 px) | |
| Ledge 2 | 420 → 428 | 242.2 → 243.5 | Projects to 45–46 m; above it 41.7 m (240 px) | Gold edge |
| Tier 2 | 360 → 420 | 243.5 → 254.0 | 41.7 → 33.7 m (194 px) | Ledge lip 33.4–34.1 m at y 356–360 |
| Ledge 3 | 352 → 360 | 254.0 → 255.4 | Above it 30.3 m (174 px) | Gold edge |
| Tier 3 | 181 → 352 | 255.4 → 285.1 | 30.3 → 7.7 m | Half-width shrinks 0.367 m per m of rise: a 69.9° facet pitch |
| Upper gold band | 240 | **274.8** | 13.0–13.9 m (75–80 px) | Thin gold ring across tier 3 |
| Top platform | 175 → 181 | 285.1 → **286.1** | **7.7 m** (44 px) | 311.8 − 147.5 × 0.1739 = 286.1 |
| Finial base block | 153 → 175 | 286.1 → 290.0 | 3.8 m (22 px), square, cream | |
| Gold lower diamond | 138 → 153 | 290.0 → 292.6 | ~3.8 m | Faceted, bright gold |
| Upper diamond | 112 → 138 | 292.6 → 297.1 | ~3.5–3.8 m (20–22 px) | Faceted, cream, shaded facets |
| Obelisk shaft | 45 → 112 | 297.1 → 308.8 | **2.0 m** (11–12 px) | Cream |
| Pyramidion tip | 27.5 → 45 | 308.8 → **311.8** | 2.0 m → point | Anchor: the CTBUH tip height |

**Pyramid plan.** Model it as a **regular octagon**, with facets facing N, NE, E, SE, S, SW, W and NW.

- In photo 23 the facet that faces the camera reads as a central X-braced band. At 264 m it is 9.8 m wide (56 px),
  inside a 23.6 m silhouette. That fits a regular octagon (corner facet 2·R·tan 22.5°).
- The satellite roof crop `sat_roof4.jpg` shows an 8-facet roof.
- The octagon's corner facets (half-width 10.8 m at the base) land on the two "horns" of each notched top-tier corner,
  which are 11.1 m either side of the diagonal. The base ledge bridges each notch.

| Level | Height (m) | Apothem (m) | Vertex radius (m) | Side (m) |
|---|---|---|---|---|
| Base ledge | 235.0–235.7 | 26.1 | 28.25 | 21.6 |
| Tier 1 bottom / top | 236.6 / 242.2 | 24.8 / 22.75 | 26.8 / 24.6 | 20.5 / 18.9 |
| Tier 2 bottom / top | 243.5 / 254.0 | 20.85 / 16.9 | 22.6 / 18.3 | 17.3 / 14.0 |
| Tier 3 bottom | 255.4 | 15.15 | 16.4 | 12.6 |
| Gold band | 274.8 | 6.75 | 7.3 | 5.6 |
| Top platform | 286.1 | 3.85 | 4.2 | 3.2 |

### Materials and colours

The hex values are medians of photo pixels, computed with PIL. Sampled boxes are given as (x0, y0, x1, y1) in the
original photo.

| Material | Sampled | Recommended albedo | Notes |
|---|---|---|---|
| Flamed pink granite (shaft, piers, base) | Sunlit #D5BFAA (photo 02, face box 380,1900,900,2500, brightest 30%). Hazy distance #C3A3A2 (photo 23). Overcast #876862 (photo 21 pier) | **#C4A090** (inferred blend) | Warm pink-beige. Glows orange at sunset (photos 19, 20) |
| Polished dark red granite plinth and base course | Not sampled | **#6E3A35** (inferred) | Seen in bl_entrdet2 as a darker band under the flamed panels. Also the polished red lobby floors (KRJDA) |
| Face glass (vertical strips) | #121F26 (photo 02, darkest 25%); #38313B (photo 21, overcast) | **#1B2630**, reflective | Reads near-black blue-green in sun and blue-grey in shade |
| Notch slot glass | #212A4E (photo 23); #201616 (photo 21) | **#1E2440** | Slightly bluer than the face glass |
| Slot fin | #5C4042 (photo 21, in shade) | Use the granite colour | |
| Pyramid lattice steel | Median #484448, dark #232025 (photo 02 crown box 420,500,940,880, sky removed); #29303C backlit (photo 06) | **#4A4246** | Dark warm grey to mauve-brown |
| Gold trim (ledges, band, lower diamond) | #D4B68B (photo 02); #E8D3A5 (photo 06) | **#D9BC8A**, metallic | |
| Finial | Lit #E5DFD3 (photo 02 bright 25%); hazy #707373 (photo 06) | **#E2D9C8** | Cream; the lower diamond is gold |
| Sky reference | #4295BF (photo 02) | — | For checking exposure only |

### Openings

- **Faces.** Continuous vertical strips of dark glass between narrow granite mullion-piers. The strips run unbroken
  through the floors, with dark spandrel glass.
  - Bay width is **about 1.55 m**: the rib spacing on the satellite south-east face is 4.4 px x-spacing × √2 × 0.2482.
  - Floor-to-floor is 4.0 m.
- **Super-columns.** Two per face, 8 ft (2.4 m) square at the base (KRJDA). Each sits **about ±10.3 m from the face
  centreline**: photo 23 top tier, 42 px offsets ÷ cos 45° × 0.1739.
  - They read as wider granite piers running the full height.
  - They end as finials above the cornice (230.7–233.8 m).
- **Notch walls.**
  - Granite, with **one column of punched square windows per floor**, deep-set, about 1.8 m square (inferred).
  - **Dark glass** fills the last ~2 m of each wall at the inside corner.
  - A **thin granite fin** runs up the inside corner (photo 21).
- **Base.** Each corner's notch is closed at ground level by a portal wall. See Ground level.

### Top (pyramid and spire)

- **Construction.** KRJDA describes the crown as built from "closely-spaced, horizontal tubes". It encloses the cooling
  tower, the elevator penthouses and other mechanical plant.
  - In photo 23 the horizontal tubes sit about 4–5 px apart (0.7–0.9 m).
  - They are carried on a frame with visible X-bracing, strongest in the central band of each facet.
- **What is seen through it.**
  - Tier 3 (255–286 m) is mostly open: sky shows between the tubes.
  - Tiers 1 and 2 hide darker solid volumes in the middle (penthouses and cooling tower), with sky at the sides.
  - Under the base ledge, the 4.3 m dark gap shows posts and the granite finials.
- **Ledges.** Three projecting horizontal ledges at 235.0–235.7, 242.2–243.5 and 254.0–255.4 m, plus a thin band at
  274.8 m. All have gold edges, which glint in low sun (photo 20).
- **Spire (the finial).** 25.7 m in all:
  - a 3.8 m square cream base block;
  - a faceted "diamond" collar, gold below and cream above, 290.0–297.1 m;
  - a 2.0 m cream obelisk shaft;
  - a small pyramidion tip at 311.8 m.

  KRJDA uses "spire" for the whole lattice pyramid. In these notes "finial" means the top piece.

### Night

From photos 15 (2009), 16 (Feb 2009, blue hour), 17 (Dec 2016), 18 (downtown) and the KRJDA dusk shots (NationsBank_3,
NationsBank_top, boap_1):

- **Pyramid.**
  - Lit from inside, warm amber-gold, with the lattice clearly readable.
  - Brightest-pixel medians: #E8A456 (15), #F7B816 (16), #DF8A39 (17).
  - Recommended emissive: **#F0A848**. Make the gold ledges the brightest lines.
  - This is the strongest night landmark. KRJDA says the crown is lit internally.
- **Finial.**
  - Floodlit **white** in every modern photo: #FCFFFD (15), #FFFEFA (16), #FBFBF5 (17).
  - Dark in the 1990s KRJDA dusk photos, with a small red light at the tip. I noted that light when first opening
    NationsBank_top; it was not re-checked.
- **Shaft.**
  - Near-black at night, with scattered warm lit windows (15, 17).
  - At blue hour the granite reads dark mauve-brown and many windows are lit (16). Window colour: warm white
    **#FFE2A8** (inferred).
- **Base.** No useful night photo of the base was opened.

### Ground level

Sources: KRJDA text, KRJDA and Bluffton photos, OSM. Positions are local metres.

- **Plaza and portals.**
  - Each corner has a "triumphal" portal: a flat granite wall across the notch mouth (15.6 m wide), with a stepped round
    arch of **6–7 concentric granite rings** stepping in toward tall arched glazing and brass doors (bl_entr,
    bl_entrdet, krjda boap_3, NationsBank_EX_1).
  - The portal is flanked by massive legs with corbelled, stepped capitals at about 23.5 m. A balustraded ledge runs
    above the arch.
  - The plaza is paved in pink granite.
- **North (North Avenue).**
  - The north portal faces North Avenue across a forecourt about 14 m deep.
  - OSM puts a "Visitor Parking" entrance node at (1036.4, 388.7), right at the north portal (see Open questions).
  - The North Avenue MARTA station building is at (950.1, 333.1), across North Avenue to the north-west. KRJDA notes a
    transit stop opposite one corner and a mirrored-glass gallery.
- **West (West Peachtree St, x ≈ 916).**
  - A **3-level annex** (OSM w886044291, 12.8 m, x 933–1026, z 426–464) runs from the tower to West Peachtree.
  - Per KRJDA it holds the branch bank, a restaurant, a retail shop, a conference centre and a health club, and its
    north wall is reflective glass. Inside is a gallery with blue columns ringed in gold (boap_4).
  - Bank POI: (1017.9, 421.5).
  - Steps lead up from West Peachtree at (953, 418) to (997, 419), a wide granite stair with brass rails (bl_backdet).
  - Parking entrance at (932.7, 439.3); service and delivery at (932.7, 457.7).
- **North-west park.** x 933–1010, z 387–416: lawn, trees and brick planters. ATM kiosk at (945.4, 389.2).
- **East (Peachtree St, x ≈ 1139–1149).**
  - Lawns, flowerbeds and seating, x 1072–1122.
  - A driveway loop, x 1075–1115, z 432–445, with a parking entrance at (1080.0, 438.4).
  - A walkway wraps the north side of the tower from (997, 419) to (1126, 420).
- **South (Linden Ave, z ≈ 530).** Plaza and building parts: 7-level parts at about (1026.6, 470.4) and (1053.7, 492.5),
  27.8 m.
- **Landscaping** (bl_entr, bl_basefront, bl_base):
  - brick planters with ivy and seasonal flowers;
  - black lamp posts;
  - deciduous street trees, bare in winter photos.
- **Other neighbours.**
  - Windsor Over Peachtree, 76.5 m, 20 levels, at (1081.2, 335.3), across North Avenue.
  - Taller parts of the Emory Winship complex, 80 m, to the south.

### Signature features, ranked

**From 200 m to 1.5 km (silhouette first):**

1. **Pencil silhouette.** A slender shaft (about 61 m corner-on against 311.8 m height, roughly 1 : 5.1) ends in a tall
   steep pyramid and a needle finial. From campus it is far taller than anything around it.
2. **Open lattice pyramid**, 50 m tall in three ledged tiers, dark mauve-brown with gold edges. It is see-through near
   the top. At night it is the brightest warm object on the skyline.
3. **Cream needle finial** (26 m) with a gold collar. White-lit at night.
4. **Dark notch lines** splitting every corner from base to cornice. Corner-on, these make the shaft read as faceted.
   This matters most from campus, which looks at the west corner.
5. **Two setbacks** (169 m and 213 m) and the **dark gap with granite finials** under the pyramid (231–236 m). These are
   small but they give the "capital" look.
6. **Warm pink-beige granite** with fine vertical dark pinstripes. It turns orange at sunset.

**From 20 m to 60 m:**

1. **Corner portals**: stepped concentric arches in 15.6 m gate walls between ~23.5 m legs, with brass doors.
2. **Pink flamed granite over a polished dark red plinth**, with pink granite paving.
3. **Notch walls** with deep punched square windows, a dark glazed slot and a central fin, rising straight up from
   behind the portal.
4. **Super-columns** (2.4 m) and the dense vertical glass strips on each face.
5. **Landscape**: brick planters with ivy, lamp posts, east lawns, and the granite stair with brass rails toward West
   Peachtree.

### Viewpoints

Ground heights are from the game terrain (`terrain.bin.gz`, relative to the tower-centre plaza, +28.2 above h0).

- Heading is the compass bearing to the tower centre. In three.js, camera yaw = −bearing.
- Pitch is the angle to aim at 150 m on the tower; "tip" is the angle to 311.8 m.
- Lat/lon are the Commons geotags of the matching photos.

| # | Spot | Lat, lon | x, z | Ground vs plaza | Eye | Heading, distance | Pitch (mid / tip) | Matches |
|---|---|---|---|---|---|---|---|---|
| V1 | West of Tech Tower, East Campus walk | 33.77155, -84.39671 | 57.3, 343.9 | −16.5 m | 1.6 m | 94°, 981 m | 9.5° / 18.4° | Photo 08 |
| V2 | Bobby Dodd Stadium, west stands | 33.772374, -84.393486 | 355.7, 252.8 | Field −33 m | ~15 m above the field (inferred) | 104°, 700 m | 13.5° / 25.2° | Photos 10, 04, 12 |
| V3 | Clough Commons roof garden | 33.774783, -84.396359 | 89.8, −13.6 | −26.2 m | ~18 m roof + 1.6 m (inferred) | 115°, 1,040 m | 8.6° / 17.0° | Photo 07 |
| V4 | North Avenue bridge over the Downtown Connector | 33.771345, -84.389473 | 727.0, 366.6 | −13.1 m | 1.6 m | 100°, 313 m | 27.3° / 45.9° | Photos 14, 17 |
| V5 | Peachtree St near 4th St, looking back south | 33.7744316, -84.38509505 | 1132.1, 25.3 | −5.9 m | 1.6 m | 194°, 406 m | 20.8° / 38.0° | Photo 02 |
| V6 | East lawn off Peachtree St (base) | 33.770791, -84.385428 | 1101.3, 427.8 | −0.9 m | 1.6 m | 277°, 66 m (about 36 m to the east portal) | Tip 78° | Photo 22 |

Extra: the North Avenue entrance approach on West Peachtree is at 33.77186, -84.38729 (x 929.0, z 309.6), bearing
136°, 153 m, terrain −9.0 m. It matches photo 24.

**Light at the game's default time.** 10 October, 16:30 EDT; sun at azimuth 236°, altitude 30° (figure taken from
tech_tower.md).

- The SW face is fully lit. The NW face is lit at a grazing angle. The SE and NE faces are in shade.
- From campus (V1–V3) you look at the west corner: grazing-lit NW face on the left, sunlit SW face on the right, and
  the dark notch line between them.
- From V6 the tower is backlit.

### Photos viewed

Each entry gives: source URL — local path — what it showed — what it changed.

- Commons files were downloaded as 1280 px thumbnails, except originals for 01, 06, 09, 22 and 23.
- `03b_from_west_1920.jpg` was downloaded but **never opened**, so it is not counted.
- Contact sheets used for review: `sheets/ssp_all.png`, `sheets/flyover.jpg`, `sheets/bk_sheet.jpg`,
  `sheets/commons_sheet.jpg`, `sheets/qcol.jpg`, `sheets/night_sheet.jpg`.

**Wikimedia Commons (25)** — URLs are `https://commons.wikimedia.org/wiki/File:` + the name shown.

1. `BOA_TOWER_DAY.jpg` — `REFS/01_south_clear.jpg`
   - Showed: the whole tower up a tree-lined road on a clear day (2024).
   - Changed: confirmed the overall proportions and the full-height corner lines.
2. `Bank_of_America_Plaza,_Atlanta,_North_view_20160717_1.jpg` — `REFS/02_north_view_2016.jpg`
   - Showed: from Peachtree near 4th St, looking SSW; the whole tower against blue sky.
   - Changed: the main colour samples (granite, glass, lattice, gold, finial); V5.
3. `Bankofamerica-atlanta-new.jpg` — `REFS/03_from_west_new.jpg`
   - Showed: from the west (no geotag, distance unknown), with a smokestack and lower towers.
   - Changed: the west-corner silhouette and setbacks.
4. `Bank_of_America_Plaza,_Atlanta.jpg` (2019) — `REFS/04_from_bobby_dodd.jpg`
   - Showed: from Bobby Dodd Stadium; the sunlit tower, with a white office block to the right.
   - Changed: V2.
5. `Brittain_Dining_Hall,_Georgia_Institute_of_Technology,_Atlanta,_Georgia.jpg` — `REFS/05_brittain_techwood.jpg`
   - Showed: Brittain Dining Hall with the tower rising behind on the right.
   - Changed: campus context only.
6. `ATL_Bank_Of_America_Roof.JPG` — `REFS/06_roof.jpg`
   - Showed: the crown over a parapet with smokestacks; lattice tubes, gold ledges, finial and gold collar.
   - Changed: lattice and gold colours; the finial detail.
7. `Panorama_of_the_midtown_Atlanta_skyline_from_the_rooftop_garden_of_the_Clough_Undergraduate_Learning_Commons_at_Georgia_Tech,_October_2015.jpg`
   — `REFS/07_clough_pano_1280.jpg`
   - Showed: the Midtown skyline across the trees from the Clough roof.
   - Changed: V3.
8. `Tech_Tower_and_skyline.jpg` — `REFS/08_techtower_skyline.jpg`
   - Showed: East Campus roofs and Tech Tower with the Midtown skyline behind.
   - Changed: V1.
9. `TECHATLCL.jpg` — `REFS/09_techatlcl.jpg`
   - Showed: a long, low Midtown skyline from Georgia Tech.
   - Changed: confirmed that the pyramid dominates the campus skyline.
10. `Bobby_Dodd_Stadium_-_panoramio_-_Idawriter_(1).jpg` — `REFS/10_bobbydodd_idawriter.jpg`
    - Showed: across the field from the west stands; the tower rises behind the east stands.
    - Changed: V2 position.
11. `Georgia_Tech,_Atlanta,_GA,_USA_-_panoramio_-_Idawriter_(17).jpg` — `REFS/11_gt_idawriter17.jpg`
    - Showed: the tower from an east-campus street, 544 m, with street lights.
    - Changed: none (backup viewpoint).
12. `Georgia-Tech-Stadium-Atlanta.jpg` (2007) — `REFS/12_stadium_2007.jpg`
    - Showed: from inside the stadium (no geotag); the tower behind the stands on the left.
    - Changed: V2 framing.
13. `GT_Campus.jpg` — `REFS/13_gt_campus_aerial.jpg`
    - Showed: an aerial view over campus toward Midtown.
    - Changed: context only.
14. `Vertical_panorama_of_One_Georgia_Center_and_Bank_of_America_Plaza_from_North_Avenue,_September_2015.jpg` —
    `REFS/14_northave_vpano.jpg`
    - Showed: the tower and the white glass One Georgia Center from North Avenue.
    - Changed: V4; base-to-crown proportions.
15. `Bank_of_America_Plaza_night,_Atlanta,_GA.jpg` — `REFS/15_night_2009.jpg`
    - Showed: night; amber lattice, white finial, dark shaft with scattered windows.
    - Changed: night colours; the "Pencil Building" nickname.
16. `Bankofamericaplaza-atlanta-night-04.jpg` — `REFS/16_night_04.jpg`
    - Showed: blue hour; bright gold pyramid, white finial, many lit windows.
    - Changed: night colours.
17. `Bank_of_America_Plaza_at_night,_Dec_2016.jpg` — `REFS/17_night_northave_2016.jpg`
    - Showed: down North Avenue at night; gold crown, white finial.
    - Changed: night colours; V4 at night.
18. `Scraper_(259777575).jpeg` — `REFS/18_night_tedturner.jpg`
    - Showed: from downtown at night; gold crown, lit shaft windows.
    - Changed: night colours.
19. `Bank_of_America_Plaza_Atlanta_(2)_(3295476688).jpg` — `REFS/19_dusk_base_2.jpg`
    - Showed: the whole tower lit orange by low sun (the geotag is the building, not the camera).
    - Changed: sunset colour behaviour.
20. `Bankofamerica-atlanta-03.jpg` — `REFS/20_base_03.jpg`
    - Showed: the whole tower in golden-hour light; gold ledges glinting.
    - Changed: sunset colour; ledge visibility.
21. `Bank-of-America-Plaza-Atlanta-24802603.jpg` — `REFS/21_walkup_peachtree.jpg` (crops `c21_corner.jpg`,
    `c21_zoom.jpg`)
    - Showed: looking straight up a corner in fog: notch walls with punched windows, glazed slot, central fin.
    - Changed: **proved the corners are re-entrant notches**; the overcast granite colour.
22. `Bank_of_America_Plaza_2.jpg` (2006) — `REFS/22_plaza2_2006.jpg`
    - Showed: looking up a face from the east lawn.
    - Changed: face strip pattern; V6.
23. `BOA_Plaza_ATL_GA.jpg` (2024) — `REFS/23_from_westin.jpg` (crops `g23_crown.jpg`, `g23_s12.jpg`, older `g23_*`)
    - Showed: from the Westin roof, a near-level, nearly corner-on view of the whole crown and the middle shaft.
    - Changed: **the whole elevation table**, all corner-on widths and the notch widths.
24. `Bank_of_America_Plaza,_backlit_by_the_morning,_sun_viewed_from_its_North_Avenue_entrance_approach.jpg` —
    `REFS/24_northave_entrance_bw.jpg`
    - Showed: black and white, backlit, from West Peachtree north of North Avenue.
    - Changed: the extra viewpoint.
25. `Bank_of_America_Plaza_-_panoramio.jpg` — `REFS/25_wpeachtree_panoramio.jpg`
    - Showed: the tower above the annex's dark wall, from West Peachtree.
    - Changed: annex height and relation.

**Bluffton University photo set (17)** — `https://homepages.bluffton.edu/~SULLIVANM/atlanta/rochedink/<name>.jpg` —
`REFS/bluffton/<name>.jpg`:

26. `backdet` — a portal arch seen over a wide granite stair with rails and trees. Changed: the stair.
27. `base` — a corner from the plaza: portal arch, legs, planters, people. Changed: portal scale.
28. `baseangle` — the base from across the street, cars in front. Changed: portal and lower-shaft relation.
29. `basefront` — the portal head-on, with planters and trees. Changed: portal design.
30. `baseside` — a tall granite wall at the base with a dark vertical glazed strip, over pink pavers. Changed: base
    cladding.
31. `dist2` — the whole tower from a tree-lined street. Changed: silhouette.
32. `entr` — the approach walk to a portal: brick planters, flowers, lamp posts. Changed: landscaping.
33. `entrdet` — portal close-up: concentric stepped rings, gridded arched glazing, doors. Changed: 6–7 rings.
34. `entrdet2` — flamed pink granite over a darker polished red plinth course, and a glass door. Changed: plinth.
35. `sidedet` — a narrow dark glazed recess between granite walls at the base. Changed: slot glazing.
36. `top` — the whole tower from a low angle. Changed: none.
37. `top2` — the tower framed between buildings. Changed: none.
38. `top4` — crown and shaft against the sky. Changed: crown tiers.
39. `top5` — crown and shaft. Changed: ledges.
40. `top6` — the tower behind bare trees. Changed: none.
41. `up` — looking up at a portal with the notch rising above it. Changed: the portal sits in the notch.
42. `wholeup` — the whole tower from the base, corner view. Changed: corner lines.

**KRJDA, via the Wayback Machine (12):**

Items 43–48 share one URL pattern,
`https://web.archive.org/web/20240213134703id_/https://www.krjda.com/images/bank-of-america-plaza/<i>.jpg`, saved as
`REFS/krjda/boap_<i>.jpg`:

43. `boap_1` — dusk crown glowing gold. Changed: night crown.
44. `boap_2` — the whole tower over the city from high up. Changed: context.
45. `boap_3` — a corner portal with trees. Changed: portal.
46. `boap_4` — glass gallery with blue columns banded in gold. Changed: annex gallery.
47. `boap_5` — lobby with tall glazing and gold details. Changed: lobby palette.
48. `boap_6` — auditorium. Changed: none.
49. `https://web.archive.org/web/20190927222725id_/http://krjda.com/Images/Nations%20Bank%20Images/NationsBank_EX_1.jpg`
    — `REFS/krjda/NationsBank_EX_1_2019.jpg` — a corner portal. Changed: portal.
50. `https://web.archive.org/web/20190927222214id_/http://krjda.com/Images/Nations%20Bank%20Images/NationsBank_top.jpg`
    — `REFS/krjda/NationsBank_top.jpg` — dusk crown, unlit finial, red tip light. Changed: 1990s night look.
51. `https://web.archive.org/web/20071006095233id_/http://www.krjda.com/images/NationsBank_1.jpg` —
    `REFS/krjda/NationsBank_1.jpg` — the whole tower over Midtown from high up. Changed: context.
52. `https://web.archive.org/web/20071006095244id_/http://www.krjda.com/images/NationsBank_2.jpg` —
    `REFS/krjda/NationsBank_2.jpg` — lobby with an azalea mural and red granite floor. Changed: lobby palette.
53. `https://web.archive.org/web/20071006095255id_/http://www.krjda.com/images/NationsBank_3.jpg` —
    `REFS/krjda/NationsBank_3.jpg` — dusk crown, lattice glowing gold. Changed: night crown.
54. `https://web.archive.org/web/20071006095212id_/http://www.krjda.com/images/NationsBank_EX_2.jpg` —
    `REFS/krjda/NationsBank_EX_2.jpg` — conference auditorium. Changed: none.

**SkyscraperPage elevation drawings (8)** — `https://skyscraperpage.com/diagrams/images/<id>.gif` —
`REFS/ssp/<id>.gif`, ids 85093, 72904, 63846, 43074, 40203, 26408, 55 and 1857 (items 55–62):

- Showed: side elevations at about 1 m/px.
- Changed: confirmed the setbacks near 169 and 212 m and the pyramid base at 230–236 m. This rules out the 3.8 m
  floor scale.

**Commons "Atlanta Flyover" thumbnails (7)** — `https://commons.wikimedia.org/wiki/File:Atlanta_Flyover_(<id>).jpg`, 500
px, ids 49846417643, 49847253687, 49846418123, 49846950346, 49846418373, 49846950556 and 49846950911 —
`REFS/flyover/f_<id>.jpg` (items 63–69):

- Showed: military jets. One frame catches a dark tower edge.
- Changed: nothing.

**Satellite (1 mosaic)** — 70. ESRI World Imagery zoom-19 tiles
`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/{y}/{x}`, x 139246–139249 and y
209836–209840 (20 tiles) — `REFS/sat/t_*.jpg`. Mosaic and crops: `sheets/sat_raw.jpg`, `sat_osm.jpg` (OSM ring
overlaid), `sat_zoom.jpg`, `sat_roof4.jpg` and `sat_scorner.jpg`.

- Showed: the tower leaning north (about 9° off-nadir); the 8-facet stepped roof; the stacked corner setbacks; the
  south corner and its base slab; the annex roof; the parks.
- Changed: the 60.5 m lower-shaft width; the 15.9–16.1 m notch mouth; the octagonal pyramid; bay width 1.55 m.

### Inferred

These have no direct photo or source behind them:

- **F = 54 m and the notch depths 11.0 / 13.4 / 15.7 m.** Derived by combining the measured widths with a square-notch
  model. The faces could be 51–54 m.
- **That the faces never set back** and only the notches deepen. This reproduces every measured width, but was not seen
  directly.
- **The regular-octagon plan of the pyramid**, read from a roof crop and a facet pattern.
- **Portal geometry.** The wall sits flush with the notch mouth, and the leg capitals are at about 23.5 m (±3 m). Arch
  opening about 9 m wide and 16 m to the crown, glazing about 6 m wide (not measured).
- **Lobby height** about 8 m.
- **Punched window size**, about 1.8 m square.
- **Plinth colour** #6E3A35; lit-window colour #FFE2A8; granite albedo #C4A090.
- **Eye heights** at V2 (15 m) and V3 (18 m).
- **The 3 m plaza-to-North-Avenue step**, from the game terrain only.

### Open questions

1. **Face width.** OSM gives about 49.5 m; my combined estimate is 54 m. A face-on photo from the NW, NE, SE or SW
   with a known scale would settle it.
2. **Corner geometry.** The walk-up photo shows a simple re-entrant notch. The OSM staircase and the satellite south
   corner suggest a small projection in the notch. A view from street level at 45° to a corner would settle it.
3. **How the setbacks work.** The whole notch may deepen, or only the corner horns may be trimmed with an extra step.
   Both give the same silhouette widths.
4. **"Visitor Parking" node at the north portal** (1036.4, 388.7). Is it a ramp beside the portal, or is the node
   misplaced?
5. **Aviation light.** Red tip light in the 1990s photo, against a white-floodlit finial today. Is the red light still
   there?
6. **Imagery source.** If the ESRI imagery is aerial rather than satellite, elevated parts are enlarged by about 3–5%.
   This is part of why the raw satellite width (63.8 m) is above the photo width (61.0 m).
7. **Photo `03b_from_west_1920.jpg`** was never opened. It could cross-check the floor pitch against the finial ratio.

### Sources read

- CTBUH Skyscraper Center: `https://www.skyscrapercenter.com/building/bank-of-america-plaza/429` (tip 311.8 m,
  occupied 222 m, 55 floors).
- Wikipedia, "Bank of America Plaza (Atlanta)" (1,023 ft tip, 933 ft roof, names and dates).
- SkyscraperPage building 57 and its diagram pages.
- KRJDA project text, archived: `https://web.archive.org/web/2022id_/https://www.krjda.com/projects/bank-of-america-plaza`
  and `https://web.archive.org/web/2012id_/http://www.krjda.com:80/Sites/BankAmericaInfo1.html`. Source of the dates,
  area, site layout, annex uses, parking, columns, the 12 ft curtain-wall start, and the lattice description.
- OSM API: `https://api.openstreetmap.org/api/0.6/way/39449840` and the `/map` bbox -84.3870,33.7702,-84.3852,33.7716.
- `ramblin/data/world.json` and `ramblin/data/terrain.bin.gz` (read only).
- Leasing listings for floor plates, found by web search (URLs not kept).
