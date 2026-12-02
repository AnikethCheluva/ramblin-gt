# Off-campus student apartments (Midtown, Tech Square edge, Centennial Place, West Midtown)

Reference research for the modeller. Facts and real photos only, no code. Researched 2026-12-02.

Scope: the off-campus complexes where Georgia Tech students most often live (2024-2026). **Square on Fifth (SQ5)
is covered in a separate file by another agent and is not repeated here.** University House gets only a short note,
because it stays procedural (see its section).

## Conventions used in this file

- Local coordinates: x = (lon + 84.39733) * 92530.6, z = -(lat - 33.77466) * 110574 (metres; +x east, +z south).
  Inverse: lat = 33.77466 - z/110574, lon = -84.39733 + x/92530.6.
- "OSM height" is the `h` value in `data/world.json` (decimetres / 10). Many are levels x 3.8 m, or a default of
  about 14.6 to 19 m when the building has no height tag. Neither is a measurement.
- Real heights below are **estimates** unless a source is named. None of these buildings has a published surveyed
  height except The Mark (CTBUH, itself estimated from the floor count). Estimates use about 3.05 to 3.15 m per
  residential floor, plus a taller ground floor, a parapet and any crown. Every estimate is labelled "estimate".
- Colours: picked from sunlit areas of ground-level or low aerial photos with a PIL median-cut sampler, then cleaned
  and nudged slightly more saturated. 2-3 values per material: main / lighter (sun) / darker (shade). Values marked
  "eyeballed" were not sampled.
- Photo files are outside the project. `REFS/` below means
  `/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/student_apts/`.
- Viewpoint eye height is 1.7 m (a pedestrian). Headings are compass bearings (0 = north, 90 = east).
  Most source photos are drone or elevated shots, so "matching photo" means "same side and direction", not the same
  eye height.
- Images opened for this file: 76 files, 70 distinct images. Two 100 Midtown photos were published on two sites,
  and four photos (three Choate, one Amber) were opened first as thumbnails and then larger. 33 files were viewed on
  contact sheets (small crops, thumbnails and interiors). All are listed under "Photos viewed".

## How the list was ranked

Evidence for "common among GT students" (most to least direct):

1. Georgia Tech's own "Guide to Nearby Neighborhoods" (2025 version, hg.gatech.edu/node/657464). It names the
   student-oriented buildings as **The Standard, SQ5, The Mark, UHouse and 935M**. It says Standard, SQ5 and UHouse are
   on the Midtown / Tech Square border. The 2019 version (hg.gatech.edu/node/116731) lists SQ5, The Standard, UHouse,
   Midtown 100 (100 Midtown), The Flats at Atlantic Station, Westmar, Theory West Midtown, Centennial Place and several
   conventional buildings.
2. GT Office of International Education: UHouse and SQ5 are "popular options very close to campus".
3. GT off-campus housing portal (offcampus.housing.gatech.edu) listings in 2026: 740 Techwood, Inspire, The Hive,
   Square On 5th, The Rive Spring St, Centennial Place, Linea Midtown, Paloma West Midtown, Hub Atlanta,
   University House Midtown, 800 Peachtree, Trace Midtown, M Street, Rambler Atlanta. Featured: Kinetic, Entra West End,
   The Rive Spring St, 740 Techwood, Rive Atlanta, Society Atlanta.
4. Technique (nique.net/?p=42332, search snippet only): UHouse's "location is by far the biggest perk"; The Mark has
   aesthetics similar to UHouse.
5. Size (beds) and walking distance to Tech Square or the Hill, from developer and news sources (per section).

Reddit was not usable (login wall), so there is no forum evidence here.

| Rank | Complex | Why it ranks here |
|---|---|---|
| 1 | The Standard at Atlanta | Named first by GT (2019 and 2025); 765 beds at Spring and 4th, two blocks from Tech Square |
| 2 | The Mark Atlanta | Named by GT 2025 and Technique; 780+ beds at 10th and Spring |
| 3 | University House Midtown | Named by GT 2019, 2025 and OIE; 706 beds (note only, stays procedural) |
| 4 | Hub Atlanta | 792 beds (largest bed count after Rambler), at Spring and Peachtree Pl, portal-listed |
| 5 | Inspire Atlanta | 750 beds, a six-minute walk, directly south of North Ave across from campus, portal-listed |
| 6 | The Rive Spring St (ex-Whistler) | 565 beds across Spring St from SQ5, portal-featured |
| 7 | Kinetic (with twin Momentum Midtown) | 743-752 beds, the tallest student tower, portal-featured |
| 8 | Rambler Atlanta | 798 beds, opened August 2025, portal-listed, but farther east on Peachtree St |
| 9 | 100 Midtown | Named by GT 2019 ("Midtown 100"); 330 beds; the closest of all to campus (across the Connector at 10th) |
| 10 | The Rive Atlanta (ex-Theory Interlock) | 674 beds, portal-featured, about 1 km west of the Hill on Northside Dr |
| - | The Hive (short note, not ranked) | Portal-listed, student-marketed, next to Inspire, but only about 100 units. Added because it is visible from campus and **missing from OSM** |

### Considered and not kept

| Complex | OSM id | Why not kept |
|---|---|---|
| Square on Fifth (SQ5) | (see the SQ5 file) | Covered by another agent |
| 935M | r5390898 (7 levels) | Named by GT 2025 as student-oriented, but not researched here (open question) |
| Paloma West Midtown | w886581513, w886581495 (800 Marietta St) | Possibly the former Theory West Midtown (525 beds, two 5-storey buildings, 2019); that link is inferred. Lower profile |
| WestMar Student Lofts | w269748211 (800 W Marietta, 9 levels) | Outer area, older, rarely mentioned after 2019 |
| The Flats at Atlantic Station | w269640244 (4 levels) | Outer area |
| Centennial Place | (many low buildings) | Mixed-income townhouses, not a single student complex |
| Biltmore at Midtown | w42792929 (6 levels) | Conventional apartments |
| Generation Atlanta | w886340461 (369 Centennial Olympic Park Dr) | Conventional Greystar building |
| Modera Midtown | w791850319, parts w791850320, w791850321 | Conventional. Raw tags 6 levels / 25 m, parts 28 levels / 117.6 m |
| Sora at Spring Quarter | w1300604915 (Cooper Carry, 2024, parts up to 30 levels / 114 m) | Conventional |
| Alexan on 8th | w789975430 | Conventional |
| Mark at West Midtown | w947294257 (507 Bishop St) | Conventional |
| Society Atlanta | w1300601307 | Conventional (portal-featured, but not student-oriented) |
| 740 Techwood | w42706818 | Under construction on frat row (frat_row research covers that block) |
| (unnamed) 1000 Northside Dr | r3610410 | Retail building (Rreal Tacos and others), not housing |

---

## The Standard at Atlanta

**Identity**
- Official name: The Standard at Atlanta. Nickname: "The Standard". Opened 2018.
- Developers: Landmark Properties with Selig. Architect: Niles Bolton Associates (NBA).
- Address and site: 708 Spring St NW. The whole block west of Spring St between 4th St (north, z about -50) and
  3rd St (south, z about 85), backing onto the Downtown Connector and Williams St on the west.
- OSM ids:
  - w779716217: outline (`building=apartments`, `amenity=student_accommodation`, operator Landmark), 72.8 m, 19 levels.
  - w886041057: part with the **same ring as the outline**, 72.8 m, 19 levels.
  - w1344425542: part, 10 levels, 39.0 m, x 724..772, z 0..76 (the southern podium block).
  - w1344425541: small roof part, 5.2 m, x 767..776, z -41..-24 (at the NE corner).
- Ring (local m): (726,-38) (774,-41) (776,-24) (774,-24) (774,17) (773,17) (773,19) (772,19) (771,76) (724,76) (725,0)
  (754,0) (754,-20) (726,-19).
- Centroid: lat 33.774623, lon -84.389152; x 757, z 4.

**Size**
- 19 storeys, 257 units, 765 beds, 10,783 sf commercial (Landmark / NBA).
- Main roof of the tower: about 62 m (estimate). Southern 10-storey block: about 34-37 m to its deck (estimate;
  OSM part says 39 m, plausible with the amenity pavilions).
- Highest point: about 64-65 m with the parapet and rooftop equipment (estimate).
- Footprint: about 52 m (E-W) x 117 m (N-S), 4,980 m2.
- **OSM is wrong in a specific way:** w886041057 repeats the full outline at 19 levels / 72.8 m, so the whole block,
  podium included, gets drawn at full tower height. The 72.8 m value itself is about 10 m too tall (19 x 3.83).
  Use the tower height only on the northern part (outline minus w1344425542) and 34-39 m on w1344425542.

**Massing and roof**
- An L/T-shaped tower on the north half (along 4th St and the Spring St corner), 19 storeys, flat roof.
- The southern half (w1344425542) is a 10-storey block whose roof is the 40,467 sf amenity deck, described as the
  largest in Atlanta: a large free-form pool, cabanas, a putting green, BBQ, a glass-railed lounge pavilion and dark
  grey shade structures (std03).
- "Cascading terraces" step down on the south side (NBA).
- The top of the tower has a projecting dark parapet; the upper floors at the NE corner cantilever slightly
  over the lower ones (std01).

**Materials and colours**
| Material | Hex (main / sun / shade) | Where |
|---|---|---|
| Light grey panel (main body) | #D2D7DA / #E2E5E6 / #C3C9CE | Most of the tower, punched-window grid |
| Mid grey metal panel | #8F949E / #9BA0A9 / #858A94 | The projecting box over the Starbucks corner, vertical spine bands |
| Charcoal parapet and accent box | #4C5159 / #5A5F67 / #3F444B | Top parapet, the dark box on the east side of the tower (sampled at dusk and from the aerial, less reliable) |
| Amber / gold accent fins | #E2BC88 / #EBCB9C / #D4A465 | Vertical strips on the dark box at the top of the tower (std03), a small amber patch at the top corner (std01) |
| Warm wood soffit and wall | #A87748 / #B98856 / #7A5232 | Underside of the projecting box and the wall above the Starbucks drive-thru |
| Storefront glass | #2B3238 / #3E4F5C | Ground floor (Starbucks, lobby) |
| Pool water | #5FD3E0 | Amenity deck |

**Openings**
- Regular punched windows, roughly square, in single and paired bays; dark frames.
- A full-height glazed slot (curtain wall) where the two tower volumes meet near the NE corner (std01).
- Ground floor on Spring St: full-height storefront glazing (Starbucks with drive-thru lane entered from 4th St,
  lobby). Garage entries are not documented (inferred on 4th St or the Williams St side).

**Signage**
- Vertical blade sign reading "STANDARD" (white capitals stacked top to bottom on a charcoal blade) at the
  Spring St / 4th St corner. std02 shows only "NDARD"; whether it reads "THE STANDARD" was not seen.
- Starbucks: green siren roundels, a "DRIVE THRU >" sign over the drive-thru lane, and a temporary "NOW OPEN" banner
  in std02 (do not model the banner).

**Signature features (ranked by what reads from 20-200 m)**
1. A 19-storey light grey tower with a dense punched-window grid, sitting on the whole Spring St block face.
2. The amber vertical fins on the dark box near the top (visible from the Connector and from Tech Square).
3. The projecting mid-grey box with a warm wood soffit over the Starbucks corner at Spring and 4th.
4. The full-height glazed corner slot that glows at dusk.
5. The 10-storey southern block with the huge rooftop pool deck (visible from taller neighbours and when flying as Buzz).
6. The drive-thru Starbucks at street level, with its lane off 4th St.

**Viewpoints**
- V1: Spring St east sidewalk opposite the Starbucks corner. lat 33.774913, lon -84.388717; x 797, z -28; eye 1.7 m;
  heading 287 (WNW). Matches std02.
- V2: NE corner of Spring and 4th. lat 33.775185, lon -84.388706; x 798, z -58; eye 1.7 m; heading 222 (SW) at the
  tower. Roughly matches std01 (taken at dusk, slightly higher).
- V3: SE corner of Spring and 3rd. lat 33.773810, lon -84.388727; x 796, z 94; eye 1.7 m; heading 320 (NW): the
  10-storey southern block with the tower rising behind. No matching photo.

**Night**
- Warm window grid; the glazed corner slot glows orange-pink at dusk (std01).
- The "STANDARD" blade and the Starbucks storefront and roundels are lit at street level.

**Photos viewed**
- https://images.squarespace-cdn.com/content/v1/59d5623537c5817ce09196bf/1564089022495-FUNEJSOV845VG0T210D7/Standard_Atlanta_Exterior.jpg?format=1000w
  - `REFS/std01_nba_exterior.jpg` - dusk view of the tower from the north-east, light grey grid, dark spine, glazed
    corner slot, a brick neighbour in front at the right, "STANDARD" blades at the base.
- https://images.squarespace-cdn.com/content/v1/59d5623537c5817ce09196bf/1564089695330-P9M50UDR5CCEOOB9640G/Standard_Atlanta_Spring+Street.jpg?format=1000w
  - `REFS/std02_nba_spring.jpg` - daylight street view of the Starbucks corner: grey projecting box, wood soffit,
    "DRIVE THRU" sign, storefront glass, the vertical sign at the top left.
- https://images.squarespace-cdn.com/content/v1/59d5623537c5817ce09196bf/1567786013114-FE5YPFD3MCVQXJZ93AZS/Standard+Atlanta_Aerial+Amenity+Deck.jpg?format=1000w
  - `REFS/std03_nba_aerialdeck.jpg` - drone view over the southern deck: pool, cabanas, putting green, the tower
    behind with white walls and a dark box with amber fins.
- https://thestandardatlanta.landmark-properties.com/wp-content/uploads/2025/11/Slice-b.webp
  - `REFS/std04_site_slice_b.jpg` - small amenity crop (viewed on a contact sheet), not useful for the exterior.
- https://thestandardatlanta.landmark-properties.com/wp-content/uploads/2025/11/Standard-atl-index-slice-2.webp
  - `REFS/std05_site_slice2.jpg` - small amenity crop (viewed on a contact sheet), not useful for the exterior.

**Inferred / open questions**
- Real heights are estimates; no published height was found.
- Exact tower footprint versus podium footprint: inferred from OSM part w1344425542 plus std03.
- Garage location and entrance not confirmed.

---

## The Mark Atlanta

**Identity**
- Official name: The Mark Atlanta. Completed 2020.
- Developers: Landmark Properties with CityLife. Architect: CNNA Architects. Structural engineer: Uzun+Case.
- Address and site: 955 Spring St NW (also 44 10th St NW), SE corner of 10th St and Spring St. It replaced a Domino's.
- OSM id: w949064440 (`building=apartments`, roof flat, no height tag).
- Footprint parallelogram (local m): (771,-739) (816,-741) (832,-672) (780,-665).
- Centroid: lat 33.781026, lon -84.388685; x 800, z -704.

**Size**
- 28 floors; 281 apartments, 780+ beds, 7,000+ sf commercial (Landmark, news reports).
- Height: 96 m (315 ft) per CTBUH, which CTBUH itself estimated from the floor count. Use about 93 m main roof and
  96 m to the top of the crown (estimate split).
- Footprint about 45 x 75 m, 3,533 m2.
- **OSM height is wrong:** 18.9 m is a default for an untagged building; the tower is about five times taller.

**Massing and roof**
- A podium with a pool deck (mark03) and a slab tower above, white overall.
- The tower carries one full-height dark blue glass stripe that runs up a whole bay.
- A glazed amenity level with white V/X bracing sits between the podium and the tower (from earlier photo review;
  exact floor not confirmed).
- Flat roof with mechanical; an "M" logo high on the tower.

**Materials and colours**
| Material | Hex (main / sun / shade) | Where |
|---|---|---|
| White panel | #ECE9E3 / #F3F1EC / #D5D2CB | Tower and podium walls |
| Window glass (dark teal-blue) | #31505A / #3B5E6B / #263F47 | Punched windows |
| Blue glass stripe, day | #2D4A66 / #3F6A8E / #23364A | The full-height stripe |
| Blue glass stripe, dusk (lit) | #156ACB / #5695D8 | Same stripe in mark02 |
| Pool deck | water #5FC9D6, turf #6FA33A, pavers #C9C6BE (eyeballed) | Podium deck (mark03) |

**Openings**
- Punched windows in a regular grid; the stripe is a continuous glazed band.
- Ground-floor retail glazing at the 10th and Spring corner (7,000+ sf commercial).
- The glazed amenity level with white diagonal bracing (open question: which floor).

**Signage**
- A large "M" logo near the crown, seen from the north-west in kin05. The exact face and colour were not confirmed.
- No other exterior text was seen in the photos.

**Signature features**
1. A white 28-storey tower on the 10th and Spring corner, the tallest thing at that intersection until Kinetic.
2. The full-height blue glass stripe (it glows blue at night).
3. The "M" crown logo.
4. The white diagonal (V/X) bracing on the glazed amenity level over the podium.
5. Pool deck with teal umbrellas and white loungers on the podium.

**Viewpoints**
- V1: NW corner of 10th and Spring. lat 33.781606, lon -84.389279; x 745, z -768; eye 1.7 m; heading 139 (SE).
  Roughly matches mark02 (dusk, from the street).
- V2: SE corner of Spring and Peachtree Pl (in front of University House). lat 33.780493, lon -84.388922; x 778,
  z -645; eye 1.7 m; heading 26 (NNE): the west and south faces with the stripe. No exact photo.

**Night**
- The blue stripe is lit bright blue (#156ACB, highlights #5695D8 in mark02); white panels pick up warm street light;
  warm window grid.

**Photos viewed**
- https://www.rambleratlanta.com/wp-content/uploads/2024/04/mark-atl-index-hero.webp
  - `REFS/mark02_hero.jpg` - dusk street view: white tower with the glowing blue stripe, neighbours at the left.
- https://www.rambleratlanta.com/wp-content/uploads/2024/09/0004_courtyard-625x371-c-default.jpg
  - `REFS/mark03_courtyard.jpg` - daylight podium pool deck, teal umbrellas, turf, the white tower at the top right.
- https://themarkatlanta.com/wp-content/uploads/2023/12/mark-atl-index-slice-a.jpg
  - `REFS/mark01_site_slice_a.jpg` - small amenity crop (viewed on a contact sheet).
- Also seen in `REFS/kin05_wdg_08crop.jpg` (Kinetic photo, The Mark behind with its crown logo).

**Inferred / open questions**
- CTBUH height is itself an estimate.
- Which face carries the "M"; the floor of the braced amenity level.

---

## University House Midtown (UHouse) - short note

Stays procedural, with the colour correction already agreed (light grey panels #C5C1BB, charcoal podium #40444C) plus
the Taco Bell storefront. The detailed research is in `research/tech_square.md` (lines about 775-900).

- Address: 930 Spring St NW. Architect: NBA. Developers: Inland American and Ambling. Opened about 2016.
  19 storeys, 268 units, 706 beds, 9,238 sf retail.
- OSM ids: w886034002 (outline, 80 m, 19 levels), w609565488 (tower part, 80 m, 19 levels, an L with a north wing on
  Peachtree Pl and an east wing on Spring St), w791848360 (parking deck, 3 levels, 8.5 m), w791848359 (retail podium,
  2 levels, 8.5 m). Pool: way/1451201944. Mural: node/14210436966. Taco Bell: node/13186821357 at 33.7803099,
  -84.3891880 (x 753, z -625).
- Centroid: lat 33.780083, lon -84.389270; x 746, z -600.
- **Height is still wrong in world.json:** 80 m on both the outline and the tower part. Estimate for 19 storeys:
  about 64 m main roof, about 68 m to the top of the glass sky lounge at the west end. OSM is about 12-16 m too tall.
- **Colours are only partly corrected:** #C5C1BB (light grey) and #40444C (charcoal) match the samples (uh01 re-check:
  light grey #A6A4A3 in shade, charcoal #36363B / #414043). But the facade is a patchwork of five blocks, and a
  two-colour scheme still misses two of them:
  - mustard band #DEAF5C / #EAB767 / #EFBE6B (uh01 re-check #D8AF71 / #DDB577)
  - mid grey #A8A7A4 / #B5B5B2 / #C9C6C1
  - charcoal on the NE block, not only the podium.
  Keep the mustard band and the mid grey, or the tower will not read as UHouse.
- Taco Bell storefront (unchanged from tech_square.md): charcoal soffit with downlights, magenta/purple LED strip,
  white "TACO BELL" letters, grey fascia.
- One viewpoint: SE corner of Spring and Peachtree Pl. lat 33.780493, lon -84.388922; x 778, z -645; eye 1.7 m;
  heading 216 (SW) at the Taco Bell corner and the tower.
- Photos viewed:
  - https://images.squarespace-cdn.com/content/v1/59d5623537c5817ce09196bf/1519654758309-R5QN2OE7EUAN393V2LH7/UHMidtown_Elevation.jpg?format=1000w
    - `REFS/uh01_nba_elevation.jpg` - full elevation: mid grey, mustard band, light grey and mid grey blocks,
      charcoal NE block, glass sky-lounge box on top at the west end, parking in front.
  - https://images.squarespace-cdn.com/content/v1/59d5623537c5817ce09196bf/1519654705954-95WYDMZB4UAXX9WD7XHB/UHMidtown_PoolAerial.jpg?format=1000w
    - `REFS/uh02_nba_poolaerial.jpg` - drone view of the pool deck on the podium.

---

## Hub Atlanta

**Identity**
- Official name: Hub Atlanta (Core Spaces "Hub" brand). Opened fall 2023.
- Developer: Core Spaces. Architect: Hartshorne Plunkard Architecture. Builder: Juneau. Interiors: Curioso.
  Landscape: Confluence.
- Address and site: 960 Spring St NW, NW corner of Spring St and Peachtree Pl. It replaced the Alibi Atlanta and
  Opium Lounge buildings. The Chevron station (w159826034, canopy w159826033) remains between the Hub and 10th St.
- OSM id: w1292463852 (`building=apartments`, no height tag).
- OSM ring (local m): (677,-681) (728,-684) (729,-682) (732,-682) (734,-662) (704,-660) (704,-664) (678,-662).
- Centroid (OSM ring): lat 33.780738, lon -84.389650; x 711, z -672.

**Size**
- 19 storeys, 292 units, 792 beds, 405,947 sf, 6,990 sf retail (Urbanize / Core Spaces).
- Main roof about 62 m; top of the glass prism frame about 65 m (estimate).
- **OSM is wrong twice:** the height (14.6 m) is a default, and the ring is incomplete. Aerials (aer01, aer02) show
  the building reaching about x 751-757 (Spring St), spanning about z -692..-656. Real footprint about 75-80 x 36 m
  (estimate from aerials). The OSM ring stops at x 734.

**Massing and roof**
- A 19-storey tower that wraps a four-storey parking garage, which is almost fully hidden behind apartments.
- At the Spring and Peachtree Pl corner, a full-height glass prism with a silver mullion grid; its frame continues
  a little above the roof.
- Wings on both sides of the prism are clad in orange wood-look panels with black horizontal bands.
- A two-storey charcoal brick base with retail glazing.
- A landscaped amenity roof (green) on the lower part next to the tower (hub03), plus a rooftop pool.

**Materials and colours**
| Material | Hex (main / sun / shade) | Where |
|---|---|---|
| Orange wood-look panel | #C99460 / #D8A26A / #9C7558 | Both wings |
| Black bands and frames | #23282E / #2C3136 / #1A1E22 | Floor bands and window frames on the wings |
| Prism glass | #57696F / #85989E / #3A4A52 | Corner prism (reflects sky blue in hub04) |
| Silver mullions | #B8C6C9 / #CED8DA | Prism grid |
| Charcoal brick base | #3B3B3E / #5F5B55 / #2A2A2C | Two-storey base |
| White / light grey panels | #D6D8D8 (eyeballed) | Some upper bays and the back faces in hub03 |

**Openings**
- Wings: ribbon-like rows of windows between the black bands, with orange panels between the windows.
- Prism: full curtain wall, about 1.5 m mullion spacing (estimate).
- Base: retail storefronts (New Here Coffee is the café tenant) and a garage entry (location not confirmed;
  inferred on Peachtree Pl).

**Signage**
- Blade sign: 3D "HUB" letters with an iridescent yellow-to-magenta finish on a wood/copper-toned box, with a small
  neon squiggle above (hub01). Exact position: on the base near the corner (inferred from hub01).
- No other text was seen.

**Signature features**
1. The glass prism at the Spring and Peachtree Pl corner, a 19-storey silver-mullioned box.
2. Orange wood-look wings with black horizontal bands on both sides of the prism.
3. The iridescent "HUB" blade sign at street level.
4. The charcoal brick two-storey base.
5. Green amenity roof and rooftop pool (from above).
6. The surviving Chevron canopy just north of it on Spring St.

**Viewpoints**
- V1: SE corner of Spring and Peachtree Pl. lat 33.780466, lon -84.388922; x 778, z -642; eye 1.7 m; heading 312 (NW)
  at the prism. Same direction as hub02 and hub04 (both elevated).
- V2: Peachtree Pl south sidewalk west of Spring. lat 33.780466, lon -84.389851; x 692, z -642; eye 1.7 m;
  heading 22 (NNE): the south wing and the base. No exact photo.

**Night**
- The prism glows (hub04 at dusk); the orange wings read dark brown; the "HUB" letters are lit.

**Photos viewed**
- https://atlanta.urbanize.city/sites/default/files/styles/2018_article_image_1140x538/public/background/2023-09/lead%20HUB%20Atlanta.jpg?itok=rNVbL19E
  - `REFS/hub01_urb_lead.jpg` - close-up of the "HUB" blade sign, orange panels and blue glass above, charcoal brick
    at the right.
- https://atlanta.urbanize.city/sites/default/files/styles/1140w/public/2023-09/HUB%20Atlanta%20main.jpg?itok=FhvzazQ6
  - `REFS/hub02_urb_main.jpg` - elevated view of the corner: prism, both orange wings, charcoal base, intersection.
- https://atlanta.urbanize.city/sites/default/files/styles/1140w/public/2023-09/HUB%20Atlanta%20aerial%202.jpg?itok=YRyPf5cU
  - `REFS/hub03_urb_aerial2.jpg` - aerial looking south toward Downtown: the tower, green amenity roof, the Connector.
- https://atlanta.urbanize.city/sites/default/files/styles/1140w/public/2023-09/HUB%20Atlanta%20main%20facade.jpg?itok=ryYk1g12
  - `REFS/hub04_urb_facade.jpg` - dusk view of the prism with orange wings on both sides.
- Esri World Imagery mosaics made for plan only: `REFS/aer01_spring_corridor_n.jpg` (z19, x 600..900, z -940..-540)
  and `REFS/aer02_hub_mark_zoom.jpg` (z20, construction era with red tower cranes).

**Inferred / open questions**
- The true footprint east of x 734 needs a newer aerial or a correct OSM outline.
- Garage entry and exact blade-sign location.

---

## Inspire Atlanta

**Identity**
- Official name: Inspire Atlanta. Move-in 16 August 2021.
- Developer: Capstone Communities (the drone photos are labelled "Capstone Collegiate Communities - Centennial Lofts").
  Designs: NBA. Builder: Hoar.
- Address and site: 564 Centennial Olympic Park Dr NW, south of North Ave, on the former Techwood / Clark Howell Homes
  land (Centennial Place). It sits across North Ave from campus (Burge Parking Deck and the Alumni House are directly
  north), diagonally across from Bobby Dodd Stadium. A six-minute walk.
- OSM ids:
  - w1227482701 "Inspire Atlanta 1": 46 m, the west bar plus the west ends of the north and south wings,
    x 281..326, z 445..497.
  - w1227482702 "Inspire Atlanta 2": 24 m, the north, east and south wings, x 321..393, z 441..498.
  - w1227485865 "Inspire Atlanta 3": 34 m, x 281..329, z 497..515 (south annex; see open questions).
- Together 1 and 2 form one perimeter block around a long, narrow courtyard (about 72 x 15 m, x 302..374,
  z 466..481), confirmed on the aerial aer03.
- Centroids: Inspire 1 lat 33.770444, lon -84.393990 (x 309, z 466); Inspire 2 lat 33.770477, lon -84.393345
  (x 369, z 463); Inspire 3 lat 33.770085, lon -84.394023 (x 306, z 506).

**Size**
- 750 beds, 239 apartments (Urbanize). Two buildings of 12 and 7 storeys on a tiered hillside foundation.
- West bar: 12 storeys, about 40 m above its upper grade (estimate); the site falls to the north, so the downhill
  north face shows a tall grey concrete garage base and reaches about 44-46 m from the low side (estimate).
  OSM 46 m is therefore acceptable measured from the low side.
- North, east and south wings: 7 storeys, about 24 m (estimate). OSM 24 m is right.
- Footprint of the block: about 112 x 57 m (Inspire 1 1,807 m2 + Inspire 2 2,627 m2).

**Massing and roof**
- West: the 12-storey bar, with a 12th-floor sky deck and a rooftop pool at its north end (pool visible at about
  x 285-300, z 453-470 on aer03). A white tower volume rises a little above the pool-deck level.
- North, east and south: 7-storey wings that make a U, open to the west bar; a dark grey bridge or link crosses the
  courtyard at mid-length (ins02).
- Flat white TPO roofs with long rows of grey condenser units.
- North (downhill) side: the 12-storey part stands on an exposed grey concrete parking base.

**Materials and colours**
| Material | Hex (main / sun / shade) | Where |
|---|---|---|
| Brick-red panel | #8E5249 / #9F5D52 / #6E3F38 | Floors 2-6 of the 7-storey wings, the NE red wing of the 12-storey bar, the south end of the tall bar |
| White panel | #D0D6DC / #E2E6EA / #B8C0C8 | Corners, top floor of the wings, most of the 12-storey tower |
| Charcoal accent panel | #3A3F4B / #464B57 / #2E323C | Recessed vertical bands on the tall bar, the courtyard bridge |
| Roof membrane | #E6E6E6 / #F0F0F0 / #D6D6D7 | All roofs |
| Concrete garage base | #6E767A / #80888C / #5A6266 | North downhill base (sampled in shade, lightened) |

**Openings**
- Punched windows with dark frames, grouped in pairs and triples; small balconies or Juliet rails on the white
  corner bays.
- A glazed lobby with a flat canopy at the centre of the east wing, off a drive (ins02).
- Hammocks on the south face of the taller building (Urbanize; not seen in the photos).

**Signage**
- "INSPIRE" in small dark capitals on the white parapet band at the top of the red wing of the 12-storey bar, facing
  north toward North Ave (ins01). No other text was seen.

**Signature features**
1. The two-height block: a 12-storey white-and-red bar on the west, 7-storey U wings on the east.
2. Brick-red panel bays with white corners and a white top floor (reads "brick" from a distance).
3. The tall grey concrete garage base on the downhill north side, facing campus.
4. Rooftop pool and sky deck on the 12th floor (seen from Bobby Dodd and North Ave).
5. "INSPIRE" parapet sign on the north face.
6. Long white roofs with condenser rows (from above).

**Viewpoints**
- V1: Centennial Trail, north of the block. lat 33.770816, lon -84.393980; x 310, z 425; eye 1.7 m; heading 180 (S)
  at the north face and the sign. Same direction as ins01 (aerial).
- V2: Centennial Olympic Park Dr west sidewalk. lat 33.770409, lon -84.392186; x 476, z 470; eye 1.7 m; heading 270
  (W) at the east wing and lobby, tall bar behind. Same direction as ins02 (aerial).

**Night**
- Warm window grid; the pool deck at the top of the tall bar is lit (inferred). Sign lighting not known.

**Photos viewed**
- https://atlanta.urbanize.city/sites/default/files/styles/2018_article_image_1140x538/public/background/2021-09/Inspire%20Atlanta%20Georgia%20Tech%20Capstone%20.jpg?itok=DRh1y-Sk
  - `REFS/ins01_urb_lead.jpg` - drone view from the north: the 7-storey north wing in front, the 12-storey bar behind
    at the right with the pool, the red wing with "INSPIRE" on the parapet, the grey garage base, a surface lot,
    Centennial Place townhouses.
- https://atlanta.urbanize.city/sites/default/files/styles/950w/public/2021-09/Inspire%20Atlanta%20Georgia%20Tech%207.jpg?itok=grtLTlt3
  - `REFS/ins02_urb_7.jpg` - drone view from the east: the U of 7-storey wings, the courtyard and its bridge, the tall
    bar behind with the rooftop pool, the lobby canopy at the front.
- Esri mosaic: `REFS/aer03_inspire.jpg` (z19, x 240..440, z 400..560) - plan of the ring, courtyard and pool.

**Inferred / open questions**
- Inspire 3 (w1227485865, 34 m) looks lower on the aerial; it may be a lower annex or part of the garage. Height
  not confirmed.
- theriveatlanta.com shows a "rive-inspire.jpg" tile (`REFS/rva05_riveinspire.jpg`: a red-brick mid-rise with grey
  panels). It does not match this building, so it is probably a Rive property in another city. Whether Inspire Atlanta
  has been rebranded is unknown.

---

## The Rive Spring St (formerly Whistler)

**Identity**
- Official name now: The Rive Spring St. Opened as Whistler; move-in 11 August 2023.
- Developer: LV Collective. Architect: NBA. Builder: JE Dunn.
- Awards: SHB 2024, NAHB 2023 Platinum, AIA Atlanta 2023 Merit, AIA Georgia 2024 Honorable Mention, MFE 2024 Grand.
- Address and site: 859 Spring St NW, east side of Spring St, just north of Abercrombie Pl (z about -374). It is beside
  The Cheetah, across Spring St from SQ5, on a half-acre site with underground parking. Midcity Lofts (w26795287)
  is just to the south.
- OSM id: w1300589921 "the Rive Spring St" (`building=apartments`, no height tag).
- Ring (local m): (802,-406) (828,-406) (828,-402) (840,-402) (840,-403) (852,-403) (852,-399) (856,-398) (855,-380)
  (802,-381).
- Centroid: lat 33.778260, lon -84.388302; x 835, z -398.

**Size**
- 25 storeys (early reports said 24 or 26), 168 units, 565 beds, 277,457 sf. A 1,720 sf Daydreamer café, two amenity
  floors, a rooftop pool.
- Main roof about 80 m; highest point about 83 m with the roof pool enclosure (estimate).
- Footprint about 54 x 26 m, 1,239 m2.
- **OSM height is wrong:** 14.9 m is a default.

**Massing and roof**
- A slim slab tower on a two-level base.
- Front (Spring St) face: a full-height dark blue-black curtain-wall band set inside a warm greige panel frame;
  light panels on the rest of the body.
- Stacked balconies with dark rails on the west side (whi01).
- The base has a double-height glazed amenity level over a charcoal glazed-brick ground floor (whi02), with a black
  canopy.
- Rooftop pool deck (whi03).

**Materials and colours**
| Material | Hex (main / sun / shade) | Where |
|---|---|---|
| Dark curtain wall | #2A3846 / #4C5F6B / #1E2A35 | Full-height band on the street face |
| Greige frame panel | #ACA5A3 / #BDB5B1 / #857D7D | Frame around the band, side faces |
| Light body panel | #D6CEC5 / #EAE5DF / #C4C0BA | The rest of the tower |
| Balcony rails | #2E3236 (eyeballed) | West stack |
| Charcoal glazed brick | #2F2B27 / #3D3833 / #24201C | Ground floor |
| Black canopy and mullions | #1B1C1E (eyeballed) | Base |

**Openings**
- Curtain wall in the dark band; punched or strip windows elsewhere; the double-height glazed amenity floors at the
  base; café and lobby storefronts on Spring St.

**Signage**
- "WHISTLER" in coral-red capitals standing on the black canopy at the Spring St base (whi02, 2023). The building was
  renamed The Rive Spring St; whether the sign was replaced is unknown.

**Signature features**
1. A slim 25-storey tower on Spring St directly opposite SQ5.
2. The full-height dark glass band in a greige frame on the street face.
3. The stacked balconies on the west side.
4. The glowing double-height amenity floors over a black brick base.
5. The red "WHISTLER" letters on the canopy (if still there).

**Viewpoints**
- V1: west sidewalk of Spring St in front of SQ5. lat 33.778205, lon -84.388836; x 786, z -392; eye 1.7 m;
  heading 84 (E), looking up. Matches whi01.
- V2: Spring St at 6th (south-west of the tower). lat 33.777843, lon -84.388836; x 786, z -352; eye 1.7 m;
  heading 38 (NE). Roughly matches whi02 (base at dusk).

**Night**
- The two glazed amenity floors glow warm; the "WHISTLER" letters are lit red; the curtain-wall band reads dark.

**Photos viewed**
- https://images.squarespace-cdn.com/content/v1/59d5623537c5817ce09196bf/1692903316529-7X67K7ZWK4IT7HPU68V7/Whistler_Exterior.jpg?format=1000w
  - `REFS/whi01_nba_exterior.jpg` - street view looking up: dark curtain-wall band, greige frame, light body,
    balconies, red-brick Midcity Lofts at the right.
- https://images.squarespace-cdn.com/content/v1/59d5623537c5817ce09196bf/1692903315079-CJS4RI8MD20PG01GZLKN/Whistler_Amenities_Dusk.jpg?format=1000w
  - `REFS/whi02_nba_dusk.jpg` - the base at dusk: glazed amenity floors, "WHISTLER" letters on the canopy, black brick.
- https://images.squarespace-cdn.com/content/v1/59d5623537c5817ce09196bf/1692903320841-CYDCG76Y0ODJZXEYM0OX/Whistler_Rooftop.jpg?format=1000w
  - `REFS/whi03_nba_rooftop.jpg` - rooftop pool deck.

**Inferred / open questions**
- Exact storey count (24, 25 or 26 in different sources) and height.
- Post-rebrand signage.

---

## Kinetic (with its twin, Momentum Midtown)

**Identity**
- Kinetic: 1025 Spring St NW, east side of Spring St north of 10th, opposite Spring Quarter. Developed by Toll Brothers
  Campus Living; sold in December 2025 to Kennedy Wilson for about $132M. Architect: WDG. Builder: Balfour Beatty.
  Completed 2024-25.
- Momentum Midtown: 1018 W Peachtree St, the twin tower on the same block to the east. Shares a nine-storey, 639-car
  garage and a retail podium with Kinetic. Momentum is a conventional apartment tower (inferred), included because
  the two read as one complex.
- OSM ids:
  - Kinetic outline w1430110660 (`amenity=student_accommodation`), x 760..813, z -902..-868. Parts: w1430110663
    (35 levels, 132.8 m), w1430110665 (27 levels, 102.8 m), w1430110667 (33 levels, 125.2 m).
  - Momentum outline w1300599071, x 807..864, z -918..-864. Parts: w1430110662 (34 levels, 129.0 m), w1430110666
    (29 levels, 110.2 m), w1430110668 (36 levels, 136.5 m).
- Centroids: Kinetic lat 33.782656, lon -84.388921 (x 778, z -884); Momentum lat 33.782770, lon -84.388364
  (x 830, z -897).

**Size**
- Kinetic: 35 storeys per WDG (34 per Balfour Beatty), 239 units, 743 or 752 beds. Main roof about 110 m; crown
  and sign about 113-115 m (estimate).
- Momentum: 36 or 37 storeys, 376 units. About 115-120 m (estimate).
- Footprints: Kinetic about 53 x 34 m (1,718 m2); Momentum about 57 x 54 m (2,663 m2).
- **OSM heights are likely too tall** by about 15-20 m (levels x 3.8). The stepped part structure (three heights per
  tower) is right in spirit.

**Massing and roof**
- Kinetic: WDG describes "interlocking natural gray and white bars", with a "sliding bar" on the west edge. The tower
  is a stack of offset white and grey slabs; the tops step at three heights.
- Staggered punched windows with occasional two-storey openings.
- Shared base: the nine-storey garage with a decorative screen, a retail podium on W Peachtree with wood laminate,
  and a mural alley. Roof decks on the podium and a pool deck (kin04).
- Momentum: dark metal-panel tower with white-framed window groups; rooftop pool; 10th-floor courtyards.

**Materials and colours**
| Material | Hex (main / sun / shade) | Where |
|---|---|---|
| White bar panel | #C8C9CD / #D2D3D6 / #BCBEC4 | Kinetic white bars |
| Natural grey bar panel (textured fibre-cement look) | #8C8E96 / #96979E / #6E737C | Kinetic grey bars (kin02 close-up) |
| Window glass | #2E363E / #3A4550 / #242A30 | Both towers |
| Wood soffit | #B8834E (eyeballed from kin02) | Underside of the projecting bars |
| Momentum dark metal panel | #34383D / #4F555C / #25282D | Momentum body |
| Kinetic crown sign green | #5DAA4A (eyeballed) | Crown logo |

**Openings**
- Kinetic: punched windows, staggered from floor to floor, black frames; double-height openings in places.
- Entrance on Spring St under a canopy, with "1025" over the door (kin02).
- Garage entries from the alley or W Peachtree side (inferred).

**Signage**
- Kinetic crown: green lowercase "kinetic" with a circle logo.
- Kinetic entrance: brass vertical "kinetic" letters; "1025" over the door.
- Momentum: not documented.

**Signature features**
1. Two 35-37 storey towers, the tallest student-oriented buildings in Midtown, visible from most of campus.
2. Kinetic's offset white and grey bars with a sliding bar on the west edge.
3. Momentum's dark metal panels next to it (a white/dark pair).
4. Green "kinetic" crown sign.
5. The screened nine-storey garage and the mural alley at the base.
6. Pool decks on the podium.

**Viewpoints**
- V1: Spring St west sidewalk opposite the entrance. lat 33.782655, lon -84.389289; x 744, z -884; eye 1.7 m;
  heading 90 (E). Matches kin02 (entrance close-up).
- V2: 10th St south sidewalk at The Mark. lat 33.781551, lon -84.388792; x 790, z -762; eye 1.7 m; heading 10 (N)
  at both towers. Same direction as kin01 (elevated elevation of both towers).

**Night**
- The green crown sign is lit (inferred); warm staggered windows; the mural alley is lit (inferred).

**Photos viewed**
- https://www.wdgarch.com/storage/upload/projects/cover/4432-14.jpg
  - `REFS/kin01_wdg_cover.jpg` - elevation of both towers from the south: white and grey Kinetic at the left, dark
    Momentum at the right, One Atlantic Center far right.
- https://www.wdgarch.com/storage/upload/projects/content/4432-02.jpg
  - `REFS/kin02_wdg_02.jpg` - close-up of grey textured panels, black-framed windows, wood soffit; the "1025" entrance
    (from earlier review).
- https://www.wdgarch.com/storage/upload/projects/content/4432-11_ps.jpg
  - `REFS/kin03_wdg_11.jpg` - aerial looking north.
- https://www.wdgarch.com/storage/upload/projects/content/4432-12_ps_r.jpg
  - `REFS/kin04_wdg_12.jpg` - pool deck from above.
- https://www.wdgarch.com/storage/upload/projects/content/4432-08_crop.jpg
  - `REFS/kin05_wdg_08crop.jpg` - Kinetic from the north-west with the crown sign; The Mark behind.
- https://www.wdgarch.com/storage/upload/projects/content/4432-01_ps_r.png
  - `REFS/kin06_wdg_01.jpg` - garage screen and podium roof deck.

**Inferred / open questions**
- Storey counts differ by source (Kinetic 34/35, Momentum 36/37); heights are estimates.
- Whether Momentum should be modelled at full detail (it is not a student building).

---

## Rambler Atlanta

**Identity**
- Official name: Rambler Atlanta. Opened August 2025.
- Developer: LV Collective. Architect: NBA. Builder: JE Dunn. Public realm: Michael Hsu. Landscape: Ironwood DDG.
- Address and site: 736 Peachtree St NE, a 0.96-acre site. Bounded by Peachtree St (east, x about 1162-1174),
  4th St NE (north, z about -34 here), Cypress St (west, x about 1033-1037) and the Circa 730 building (south).
- OSM id: w1300601309 (`building=apartments`, `amenity=student_accommodation`, roof flat, 19 levels).
- Footprint: a 116 x 27 m rectangle (1044,-30) (1160,-21) (1158,6) (1042,-3), 3,177 m2. It overlaps the
  Circa 730 parking outline w234938419 by about 7 m at its south edge.
- Centroid: lat 33.774767, lon -84.385432; x 1101, z -12.

**Size**
- 19 storeys, 215 units, 798 beds, 467,000 sf.
- Main roof about 62 m; highest point about 65 m with the rooftop amenities (estimate).
- **OSM height (72.8 m) is about 8-10 m too tall** (19 x 3.83).

**Massing and roof**
- NBA: "dark gray boxes float atop a lighter gray backdrop", over a four-storey masonry base.
- A long thin E-W slab (116 x 27 m). The east end on Peachtree carries the dark boxes with balconies.
- A three-level, 134-space garage behind a perforated masonry wall, with the resident entrance on Cypress St.
- Roof: zero-edge pool, yoga deck, sauna and fitness (ram01).

**Materials and colours**
| Material | Hex (main / sun / shade) | Where |
|---|---|---|
| Dark grey box panels | #55575B / #66686C / #45474B | The floating boxes and balcony frames |
| Light grey backdrop | #ADA7A3 / #BDB6B1 / #9A938F | Main tower body |
| White smooth panel | #EBE6E1 / #F2EEEA / #D9D3CD | Base and lower floors on Peachtree |
| Light masonry base | #CCC3BB / #D8D0C8 / #B0A79F | Four-storey base |
| Wood soffit | #96683F / #A57B52 / #7E5735 | Canopy over the café |
| Concrete columns | #C2B8A6 / #D0C7B6 | Street colonnade |
| Dark brick | #4A4038 / #5C5249 | Garage wall and the café side wall |
| Black window frames | #17171A (eyeballed) | Tall windows |
| Green tile | #4E6B4F (eyeballed) | Around the café door |

**Openings**
- Tall black-framed windows with taupe spandrels in the white base; punched windows above.
- Peachtree St: a double-height café and lobby under a wood soffit, with concrete columns and an arched wooden door
  (ram03).
- The perforated masonry garage wall on the Cypress side.

**Signage**
- Red neon script "Rambler" over the café entrance on Peachtree St.
- Gold capitals "COFFEE" on the dark brick at the left of the café (the café is a Daydreamer).

**Signature features**
1. A long, 19-storey slab with dark grey boxes floating on a light grey backdrop.
2. The white four-storey base with tall black windows on Peachtree St.
3. The wood-soffit colonnade and the red neon "Rambler".
4. Rooftop zero-edge pool (from above).
5. The perforated brick garage wall on Cypress St.

**Viewpoints**
- V1: Peachtree St east sidewalk. lat 33.774732, lon -84.384556; x 1182, z -8; eye 1.7 m; heading 275 (W) at the
  café. Matches ram05 and ram03.
- V2: NE corner of Peachtree and 4th. lat 33.775112, lon -84.384534; x 1184, z -50; eye 1.7 m; heading 224 (SW) at the
  tower corner. Matches ram04.
- V3: Cypress St. lat 33.774796, lon -84.386242; x 1026, z -15; eye 1.7 m; heading 99 (E) at the garage wall and
  resident entrance. No matching photo.

**Night**
- Red neon "Rambler", warm café glow (ram06 at dusk), lit rooftop.

**Photos viewed**
- https://atlanta.urbanize.city/sites/default/files/styles/2018_article_image_1140x538/public/background/2025-08/lead%20Rambler%20Atlanta%20.jpg?itok=uTSPNoZE
  - `REFS/ram01_urb_lead.jpg` - rooftop pool deck.
- https://atlanta.urbanize.city/sites/default/files/styles/950w/public/2025-08/Rambler%20Atlanta%205.jpg?itok=Miuq06-G
  - `REFS/ram02_urb_5.jpg` - interior, not useful.
- https://atlanta.urbanize.city/sites/default/files/styles/950w/public/2025-08/Rambler%20Atlanta%20entry.jpg?itok=yXzzDk8t
  - `REFS/ram03_urb_entry.jpg` - Peachtree base: white panels, wood soffit, columns, "COFFEE", neon "Rambler".
- https://images.squarespace-cdn.com/content/v1/59d5623537c5817ce09196bf/1761065166298-9K69V8EI3I83WRDEBLCL/Rambler+Atlanta_Exterior.jpg?format=1000w
  - `REFS/ram04_nba_exterior.jpg` - full tower from the Peachtree and 4th corner.
- https://images.squarespace-cdn.com/content/v1/59d5623537c5817ce09196bf/1761065934382-6IFDWE0B4CFR6V0K7KAD/Rambler+Atlanta_Peachtree+Facade.jpg?format=1000w
  - `REFS/ram05_nba_peachtree.jpg` - Peachtree facade in daylight.
- https://images.squarespace-cdn.com/content/v1/59d5623537c5817ce09196bf/1761065932970-U09W0ZEJJC6LZTQGPY0F/Rambler+Atlanta_EntryDusk.jpg?format=1000w
  - `REFS/ram06_nba_entrydusk.jpg` - entrance at dusk.

**Inferred / open questions**
- Exact height; the south edge overlap with the Circa 730 parking outline.

---

## 100 Midtown

**Identity**
- Official name: 100 Midtown (GT's 2019 guide calls it "Midtown 100"). Owner: Pope & Land; managed by Greystar.
- Built 1970-71; repositioned as student housing in 2004 (Pope & Land). The original use is not documented here.
- Address and site: 100 10th St NW. The slab stands along Williams St (west, x 624) on the block between 10th St
  (north, z about -760) and Peachtree Pl (south, z about -648), across the Connector from campus.
- OSM ids:
  - w159182993 "100 Midtown Student Apartments" (`building=apartments`, 9 levels, 35.2 m), x 639..658, z -737..-654.
  - w886034001 (untagged, 14.7 m), x 658..697, z -737..-707: probably the entrance podium and porte-cochère at the
    NE of the slab (inferred from m100_03).
- Centroid: lat 33.780951, lon -84.390322; x 648, z -696.

**Size**
- 118 units, 330 beds, 375,662 sf (Pope & Land). 11 storeys per Midtown Alliance; OSM says 9 levels.
- The photos show a one- to two-storey tan block base and nine panel-clad floors above, so 10-11 storeys.
- Main roof about 36 m; mirror-glass penthouse about 40 m (estimate). **OSM 35.2 m is about right for the main roof.**
- Footprint: a 19 x 83 m N-S slab (1,535 m2); podium about 39 x 30 m.

**Massing and roof**
- A long thin slab, short ends north (10th St) and south.
- Mirror-glass stair or elevator box rising above the roof near the NE corner, continuing down the east face as a
  full-height glass band (m100_03).
- North face: punched windows plus a centred full-height blue glass strip ending in an arched glass window at the
  second-floor level.
- An elevated deck on columns along the west base at the south end (m100_05).
- At the NE corner, a lower podium with a porte-cochère: a big blue louvred fascia box on round columns, tan block
  walls, steps up to an orange entrance box, and a dark flat canopy.

**Materials and colours**
| Material | Hex (main / sun / shade) | Where |
|---|---|---|
| Silver-grey metal panel (square grid, about 1.5 m) | #CBD3D9 / #DCE2E6 / #B4BEC6 | All upper walls (reads near-white in sun) |
| Ribbon window glass (blue-grey reflective) | #5E7280 / #7E93A2 / #3A4C5A | Long horizontal bands on the east and west faces |
| Mirror-glass penthouse and strips | #4F86AE / #6FA6CF / #3F5A75 | Roof box, east band, north strip |
| Maroon coping and window frames | #7E3B4B / #8F4A5A / #6A3446 | Parapet cap and all window frames |
| Tan split-face block | #CDB8A0 / #DCC7AE / #B8A48E | Base and podium walls |
| Steel-blue louvred fascia | #4D6C82 / #6E90A8 / #2A4052 | Porte-cochère box |
| Orange entrance box | #E8441A / #F05A28 / #C83A14 | Entrance vestibule |
| Dark canopy | #3A3C40 (eyeballed) | Podium canopy |

**Openings**
- East and west faces: continuous ribbon windows, one band per floor (about 9), after a few punched windows at the
  north end.
- North face: about five columns of square punched windows, the glass strip and the arch.
- Base: a few small square windows in the tan block; a glazed lobby in the podium.

**Signage**
- Logo "100 MIDTOWN STUDENT LIVING": a white "1" and "0" ring outlined in navy, "MID" in gold inside the ring, "TOWN"
  in gold, "STUDENT LIVING" small.
- It appears on the blue louvred porte-cochère fascia and high on the west face near the north end (m100_04, m100_05).
- A red-and-white "BIG BOSS" sign beside the entrance steps (m100_03).
- The older blue skyline logo on the fascia (m100_06) has been replaced; do not use it.

**Signature features**
1. A long, low silver slab with horizontal ribbon windows right on Williams St at the Connector, very visible from
   the 10th St bridge.
2. The blue louvred porte-cochère box with the big "100 MIDTOWN" logo.
3. The mirror-glass penthouse and glass band near the NE corner.
4. Maroon window frames and coping on silver panels.
5. The arched glass window on the 10th St face.
6. The orange entrance box.

**Viewpoints**
- V1: NW corner of 10th and Williams. lat 33.781587, lon -84.390651; x 618, z -766; eye 1.7 m; heading 154 (SSE)
  at the north and west faces. Matches m100_02 and m100_05 (elevated).
- V2: 10th St north sidewalk near the Chevron. lat 33.781606, lon -84.389711; x 705, z -768; eye 1.7 m; heading 233
  (SW) at the porte-cochère and the north face. Matches m100_01 and m100_03 (elevated).

**Night**
- Ribbon windows glow in long horizontal bands; the logo signs are probably lit (inferred).

**Photos viewed**
- https://100midtown.com/wp-content/uploads/2026/10/Exterior.webp
  - `REFS/m100_01_ext.jpg` - from the north-east: porte-cochère with the logo, steps, orange door, slab behind with
    the glass penthouse, Hub under construction at the left. The same photo as m100_03.
- https://100midtown.com/wp-content/uploads/2026/10/100-Midtown_exterior-high-2.webp
  - `REFS/m100_02_exthigh.jpg` - from the north-west: north face with the arch and glass strip, west face with
    ribbon windows, logo at the top. The same photo as m100_05.
- https://popeandland.com/wp-content/uploads/2024/06/100-Midtown-Exterior-Primary-Photo-used-on-CoStar-scaled.jpg
  - `REFS/m100_03_pl_primary.jpg` - the same view as m100_01, wider (used for colour sampling).
- https://popeandland.com/wp-content/uploads/2024/06/100-Midtown-Exterior-of-Building-Signage-from-horizontal-side-angle-used-on-CoStar-scaled.jpg
  - `REFS/m100_04_pl_sign.jpg` - close-up of the west-face logo, square panels, maroon frames, ribbon windows.
- https://popeandland.com/wp-content/uploads/2024/06/100-Midtown-Exterior-Photo-2-used-on-CoStar-scaled.jpg
  - `REFS/m100_05_pl_ext2.jpg` - the same view as m100_02 (used to count floors).
- https://img.ctykit.com/cdn/ga-midtown/images/tr:w-1200/100midtown.jpg
  - `REFS/m100_06_mta.jpg` - older low-resolution photo from the north-east with the old blue skyline logo.

**Inferred / open questions**
- Floor count (9 vs 11) and height; the original 1971 use.
- What w886034001 is exactly (podium or porte-cochère; its 14.7 m looks too tall for the 2-3 storey podium).

---

## The Rive Atlanta (formerly Theory Interlock)

**Identity**
- Official name now: The Rive Atlanta. Opened August 2023 as Theory Interlock, part of phase 2 of The Interlock
  (a $450M mixed-use development; master developer SJC Ventures / SJ Collins).
- Developers: PeakMade Real Estate with Blue Vista Capital Management. Architect: Dynamik Design. General contractor:
  Choate Construction. 22 months of construction.
- Address and site: 1040 Northside Dr NW at Ethel St, between 10th and 14th streets. Northside Dr is on the east
  (x about -944), Ethel St on the north (z about -1093), Vidalia Ln on the west (x about -1080). It replaced a parking
  lot, a used-car business and other low buildings (Urbanize).
- OSM id: w1135031684 "The Rive Atlanta" (`building=apartments`, no height tag).
- Ring (local m): (-956,-1085) (-957,-997) (-1035,-995) (-1043,-1000) (-1072,-1000) (-1073,-1085).
- Centroid: lat 33.783949, lon -84.408385; x -1023, z -1027.

**Size**
- 240 units, 674 beds (PeakMade, Urbanize). "5-7 story property over grocery store, restaurants and shopping"
  (PeakMade). Wood-framed residential floors (Multi-Housing News).
- Lidl signed for 31,000 sf at street level along Northside Dr (Urbanize, 2024).
- Photos show 5 residential floors over a 1-2 storey podium, and a taller corner tower at Northside and Ethel with
  6 balcony levels and a tall crown.
- Main roof about 25 m; corner tower crown about 30-31 m (estimate).
- Footprint about 117 x 90 m (10,129 m2).
- **OSM height (19 m) is a default and about 6 m too low** (12 m too low at the corner tower).

**Massing and roof**
- A perimeter block over a full-block podium, with three internal courtyards (aer04) and a garage in the NW corner
  whose top deck is open parking.
- The rooftop pool deck sits near the north-west, beside the garage deck (blue pool on aer04), with a jumbotron
  screen and skyline views (rva01; Urbanize).
- Residential bays alternate along the street faces: white panel bays, light buff-grey brick bays and brown-grey
  brick bays, each topped with a charcoal panel cap.
- Corner tower at NE (Northside and Ethel): charcoal ribbed metal frame with a recessed stack of balconies backed by
  orange wood-look panels; a tall charcoal crown with a sign.
- The adjoining Interlock garage has a screen of alternating cobalt-blue and white vertical fins (rva08).

**Materials and colours**
| Material | Hex (main / sun / shade) | Where |
|---|---|---|
| Charcoal ribbed metal | #5A6571 / #8F9593 / #3E474D | Corner tower frame and crown, panel caps |
| Orange wood-look panel | #E9A56E / #F0B583 / #B8743F | Balcony recess of the corner tower |
| White panel | #ECEEED / #F2F3F1 / #D9DCDA | White bays |
| Light buff-grey brick | #C9C2B3 / #D8D2C4 / #9E9791 | Brick bays |
| Brown-grey brick | #8A8580 / #A7A39F / #63615D | Tower side bays (rva07) |
| Window glass (green tint) | #5F7466 / #7A8E80 | All windows |
| Black balcony rails | #1E1F21 (eyeballed) | Corner tower balconies, Juliet rails |
| Garage fins | cobalt #233F95 / #2B4DA8 / #1A2E6E, white #D9DEE0, concrete #C9CCCB | Interlock garage screen |

**Openings**
- Regular punched windows (paired) with Juliet balconies on the brick bays.
- Recessed balconies with black rails on the corner tower.
- Podium: Lidl and other storefronts on Northside Dr (in 2023 the podium was wrapped in leasing banners).
- A porte-cochère with downlights off an internal drive (rva07; its position on the block is not confirmed).

**Signage**
- 2023-24: white script "Theory" on the charcoal crown, facing the Northside and Ethel corner (rva06). A vertical
  "Theory" blade sign at the inner-street entrance (rva07).
- Temporary construction-era wraps ("THE INTERLOCK", "SJC VENTURES", "COME JOIN OUR TENANTS AT THE INTERLOCK",
  "RESIDENTIAL LEASING") are not permanent; do not model them.
- After the rename, the crown probably reads "The Rive" (not verified).

**Signature features**
1. The charcoal corner tower with the orange balcony recess and the tall crown at Northside and Ethel.
2. A long 7-storey street wall of alternating white, buff-brick and grey-brick bays with charcoal caps.
3. The rooftop pool deck with a big screen (visible from above and from 14th St).
4. The blue-and-white finned garage next to it.
5. The Lidl storefront base on Northside Dr (if open).

**Viewpoints**
- V1: NE corner of Northside Dr and Ethel St. lat 33.784653, lon -84.407381; x -930, z -1105; eye 1.7 m; heading 229
  (SW) at the corner tower. Matches rva06 (elevated).
- V2: Northside Dr east side, mid-block. lat 33.784065, lon -84.407435; x -935, z -1040; eye 1.7 m; heading 270 (W) at
  the street wall and the podium. No exact photo.

**Night**
- Warm windows; the crown sign is probably lit (inferred); the rooftop screen glows (inferred).

**Photos viewed**
- https://choateco.imgix.net/legacy/wp-23375-112921-n32-scaled.jpg?width=1280&auto=compress
  - `REFS/rva06_choate_n32.jpg` - drone view from the north-east: corner tower with "Theory" crown, the Northside
    facade, banner-wrapped podium, blue garage at the far right, SJC Ventures office behind.
- https://choateco.imgix.net/legacy/wp-23363-theory-at-interlock-phase-1-final-3-scaled-e1713893397636.jpg?width=1280&auto=compress
  - `REFS/rva07_choate_f3.jpg` - inner street: charcoal ribbed tower with the "Theory" blade sign, buff and brown-grey
    brick, white panels, porte-cochère.
- https://choateco.imgix.net/legacy/wp-23350-theory-at-interlock-phase-1-final-10-scaled.jpg?width=1280&auto=compress
  - `REFS/rva08_choate_f10.jpg` - the garage with blue and white fins, Theory's banner in the background.
- Choate thumbnails (490 px), all viewed on one contact sheet. URL pattern:
  `https://choateco.imgix.net/legacy/<file>.jpg?width=490&auto=compress`, saved as `REFS/rvat_*.jpg`:
  - f10, f3 and n32: exteriors (re-downloaded larger as rva08, rva07 and rva06).
  - f18 and f21: courtyards (turf, wood benches, white/grey walls).
  - f23: rooftop pool with the big screen and the Midtown skyline.
  - f12, f13, f14, f15, f27, f28, f29, f32 and f33: interiors.
- https://theriveatlanta.com/wp-content/uploads/2024/09/mobile_therory-interlock-index-hero-image_1.jpg
  - `REFS/rva01_hero1m.jpg` - rooftop pool, orange loungers, Midtown skyline to the east.
- `REFS/rva02_hero2m.jpg`, `REFS/rva03_hero3m.jpg`, `REFS/rva04_hero5m.jpg` - interiors (gym, lounge, kitchen).
  From the same site: `mobile_therory-interlock-index-hero-image_2.jpg`, `..._image_3.jpg`, `interlock-mobile_0000_image-5.jpg`.
- https://theriveatlanta.com/wp-content/uploads/2024/08/rive-inspire.jpg
  - `REFS/rva05_riveinspire.jpg` - a red-brick mid-rise of another Rive property (not this building, not Inspire Atlanta).
- Esri mosaic: `REFS/aer04_rive_atl.jpg` (z19, x -1110..-910, z -1120..-920) - courtyards, pool, garage deck.

**Inferred / open questions**
- Exact storey count per bay and the podium height along Northside Dr.
- Current crown and podium signage after the rebrand; whether Lidl has opened.

---

## The Hive (short note, not ranked) - missing from OSM

Added because `research/campus_apts.md` sees "THE HIVE" from the North Avenue Apartments bus loop and hands
off-campus towers to this file, and because the building is **not in OSM or world.json** (no building within 60 m of
its position).

- Name: The Hive (The Hive Apartments). Address: 566 Centennial Olympic Park Dr NW, next door to Inspire (564). Listed
  on the GT off-campus portal; marketed to students as a six-minute walk to campus. Listing sites give 8 storeys,
  about 100 units (studio to 5-bed), built 2024; one lists PeakMade as manager. Developer, architect and beds not
  confirmed.
- Position: Amber Student gives 33.7703453, -84.3925071 (x 446, z 477). The Esri aerial (aer05) shows an untraced
  building of about x 407..466, z 469..520 (about 59 x 51 m) between Inspire's east wing (x 393) and Centennial
  Olympic Park Dr (x about 479). It has white roofs with condenser rows and an internal courtyard with a pool at about
  x 426..450, z 491..509. The outline is traced by eye from the aerial; there is no OSM id.
- Height: 8 storeys, about 27 m main roof (estimate).
- Look:
  - Courtyard walls (hiv01): taupe panels in a stacked-block pattern, #C4B5A4 / #D0C2B2 / #A69E94, with large
    black-framed windows (#1C1D1F).
  - Pool deck: grey pavers, wood-and-charcoal loungers.
  - Street faces: not seen by this agent. campus_apts.md describes "a white, red and yellow mid-rise" from the NAA
    bus loop (second-hand).
- Signage: "THE HIVE" is legible from the NAA bus loop according to campus_apts.md; position and colour not seen here.
- Viewpoint: Centennial Olympic Park Dr west sidewalk. lat 33.770229, lon -84.392229; x 472, z 490; eye 1.7 m;
  heading 270 (W) at the street face. No matching street photo.
- Photos viewed:
  - https://prod-assets.amberstudent.com/inventories/2494411/4084013a.webp?w=1000&q=75&fm=jpg
    - `REFS/hiv01_amber_courtyard.jpg` - the courtyard pool with taupe panel walls and black window frames.
  - Thumbnails (420 px, `...inventories/2494411/<id>.webp?w=420&q=70&fm=jpg`, saved as `REFS/hivt_<id>.jpg`), all
    viewed on one contact sheet:
    - 4084013a: the courtyard, as above.
    - 05e95798, 0d317a37, 180aec46, 9d630c4d, a5160e87, bdff0b25, ca252bff, ce7bb0fe, cec2e24c: interiors
      (moss-wall corridor, lounge, bedroom, study rooms, gym, bathroom).
  - Esri mosaic: `REFS/aer05_hive.jpg` (z19, x 370..510, z 410..550) - the untraced building and its courtyard pool.
- Open questions: a street-facing photo, the real outline, and the exact storey count and colours of the street
  facades.

---

## Global open questions

1. No surveyed heights. Every real height here except The Mark is an estimate from storey counts.
2. Hub Atlanta: the OSM outline misses the eastern part of the building (to Spring St).
3. The Standard: OSM part w886041057 repeats the whole outline at 19 levels; the southern podium should be about
   34-39 m.
4. University House: height still wrong (80 m vs about 64 m); colours only partly corrected (mustard and mid grey
   still needed).
5. Rebrands: Whistler is now The Rive Spring St and Theory Interlock is now The Rive Atlanta. The current signage on
   both was not seen.
6. 935M (r5390898) is named by GT as student-oriented but was not researched here.
7. Kinetic and Momentum storey counts differ by source.
8. 100 Midtown: 9 or 11 storeys.
9. The Hive (566 Centennial Olympic Park Dr) is missing from OSM and world.json. It needs an outline (about
   x 407..466, z 469..520 from the aerial) and a street-facing photo.

## Summary table

| Name | OSM ids | Height m (OSM vs real) | Floors | One-line look |
|---|---|---|---|---|
| The Standard at Atlanta | w779716217, w886041057, w1344425542, w1344425541 | 72.8 vs ~62 tower, ~35 podium (estimate) | 19 (+10-storey block) | Light grey 19-storey tower with amber fins and a wood-soffit Starbucks corner, huge pool deck on the south block |
| The Mark Atlanta | w949064440 | 18.9 vs 96 (CTBUH estimate) | 28 | White tower with one full-height blue glass stripe and an "M" crown at 10th and Spring |
| University House Midtown | w886034002, w609565488, w791848360, w791848359 | 80 vs ~64 (estimate) | 19 | Patchwork of mid grey, mustard, light grey and charcoal blocks, Taco Bell at the base |
| Hub Atlanta | w1292463852 (outline incomplete) | 14.6 vs ~63 (estimate) | 19 | Silver-mullioned glass corner prism between orange wood-look wings, charcoal brick base, "HUB" sign |
| Inspire Atlanta | w1227482701, w1227482702, w1227485865 | 46 / 24 / 34 vs ~41-46 / ~24 / unknown (estimate) | 12 and 7 | Brick-red and white panel ring around a courtyard, 12-storey west bar with rooftop pool |
| The Rive Spring St (ex-Whistler) | w1300589921 | 14.9 vs ~80 (estimate) | 25 | Slim tower with a dark glass band in a greige frame over a glowing amenity base and black brick |
| Kinetic + Momentum Midtown | w1430110660, w1430110663, w1430110665, w1430110667; w1300599071, w1430110662, w1430110666, w1430110668 | 132.8 vs ~113; 136.5 vs ~118 (estimate) | 35; 36-37 | Offset white and grey bars beside a dark metal twin, green "kinetic" crown |
| Rambler Atlanta | w1300601309 | 72.8 vs ~62 (estimate) | 19 | Long slab of dark grey boxes on a light grey backdrop over a white base with a red neon "Rambler" |
| 100 Midtown | w159182993, w886034001 | 35.2 vs ~36 (+ penthouse ~40) (estimate) | 10-11 | Silver 1971 slab with blue ribbon windows on Williams St, blue louvred porte-cochère with the "100" logo |
| The Rive Atlanta (ex-Theory Interlock) | w1135031684 | 19.0 vs ~25, corner ~31 (estimate) | 7 | Brick-and-white 7-storey block with a charcoal corner tower and an orange balcony recess at Northside and Ethel |
| The Hive (note, not ranked) | none (missing from OSM) | none vs ~27 (estimate) | 8 | Mid-rise around a pool courtyard with taupe panels and black windows, next to Inspire on Centennial Olympic Park Dr |
