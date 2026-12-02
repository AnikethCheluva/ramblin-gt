# Freshman Hill — research (landmark 22)

Deployment 1 scope: exterior only. The street, the buildings that line it, and the freshman halls at its foot.
Deployment 2 (insides) is not covered here.

Projection used: x = (lon + 84.39733) * 92530.6, z = -(lat - 33.77466) * 110574. +x east, +z south.
Game ground y = absolute elevation - 284.1 m. Headings are compass degrees (0 = north, 90 = east).

## 1. What "Freshman Hill" is

- **It is the street, not a lawn or a building.** Wikipedia (Main campus of the Georgia Institute of Technology): the
  road from East Campus up to Central Campus is a steep incline "commonly known as 'Freshman Hill'", named for the
  many freshman dorms near its foot. Same article: the term has been applied to the steep incline of
  **Bobby Dodd Way** (BDW). The Stephen C. Hall Building article places Hall "on the incline known as Freshman Hill".
- So: Freshman Hill = Bobby Dodd Way from Techwood Dr (bottom, east) up to Cherry St (top, west, by the library).
  The freshman halls are at the **foot** (east of Techwood). No residence hall stands on the slope itself.
- Along the slope: Old Civil Engineering (north side, top), Stephen C. Hall Building (north), Daniel Lab (south),
  OIT Engineering (south, set back), D. M. Smith (south-west corner at Cherry), Peters Parking Deck (north,
  middle; owned by traditions/Mini 500), Bobby Dodd Stadium north plaza (south, bottom; owned by `bobby_dodd`).
- GT Alumni (2026, "Measuring Freshman Hill's Steepest Point", Jennifer Herseim): average slope 5.3 %. Jason Gregory
  (Institute Landscape Architect): steepest section is Fowler St (930 ft) to Cherry St (975 ft), about 500 ft, 9 %.
- GT News, 1 April 2018 (April Fools): "Freshman Hill Chair Lift" — starts at Techwood Dr and BDW, 1,056 ft long,
  918 ft to 974 ft, top at Cherry St, named after George P. Burdell, "completion April 1, 2077". Good easter egg.
- GT Facilities published a "Freshman Hill LiDAR Experience" (ArcGIS Experience
  `2a41ea0312074a32b418e3d399875de1`, point-cloud layer `freshmanHill_LasDataset_all`, EGM96 heights, RGB +
  class). Not downloaded (size); USGS 1 m lidar used instead (below).

### Traditions on the hill
- **Freshman Cake Race**: runs up BDW. Already wired in `src/modules/traditions.js` (gates along BDW at z ≈ 82-84,
  gate label "Freshman Hill" at (413.9, 83.8), HILL speed factor 0.88). Keep the BDW carriageway clear.
- **Mini 500**: loop around Peters Parking Deck uses BDW. Do not claim Peters deck (w42706659) or BDW road ids.
- **Move-in**: freshman move-in happens at the foot (Glenn, Towers, Field/Hopkins/Hanson/Matheson/Perry). GT News
  6 Aug 2026 traffic notice confirms BDW/Techwood move-in traffic control. A search snippet "Bobby Dodd Stadium
  (Gate 5 on Freshman Hill)" was seen but its page was not found: **unverified**.
- **Tray sledding**: **not found** in any source. The Technique (6 Feb 2014, Snow Jam) reports sledding in the Burger
  Bowl (West Campus), not on Freshman Hill. Treat hill sledding as unverified; if used in game, label it a joke.
- Humour: GT Alumni graphic (photo g02) shows a rise/run joke about walking the hill with books in the rain.
- George P. Burdell link: chair lift joke names him; traditions already places a Burdell plaque at (352, 98).

### Real slope vs game terrain (no terrain fix needed)
USGS EPQS 1 m lidar vs game terrain along BDW centreline (absolute metres, game = y + 284.1):

| x | place | game | lidar |
|---|---|---|---|
| 171.5 | Cherry St (top) | 297.21 | 297.13 |
| 223 | | 293.62 | 293.16 |
| 279 | Power Plant Dr / service | 288.36 | 287.85 |
| 333 | Fowler St | 283.52 | 283.30 |
| 384 | | 280.35 | 279.97 |
| 414 | Brittain Dr | 278.86 | 278.78 |
| 424 | low point | 278.59 | 278.59 |
| 494.6 | Techwood Dr | 280.42 | 280.74 |
| 545 | | 282.89 | 283.29 |
| 616.7 | Williams St | 287.07 | 287.15 |

- Game is within 0.3-0.8 m of lidar everywhere. Fowler to Cherry: game 13.7 m over 162 m = 8.5 % (lidar 13.8 m,
  8.5 %); steepest 10-20 m stretches ≈ 9.5-10 % between x 223 and 322. Matches the 9 % quoted by GT.
- **Surprise for the model:** the low point is at x ≈ 424 (by Brittain Dr / stadium north plaza), not at Techwood.
  The road rises about 2 m from x 424 to Techwood, and keeps rising about 6.5 m to Williams St (≈ 5.5 %).
  "Bottom of Freshman Hill" in student usage = the Techwood/BDW corner by Glenn and Field.
- Cross-slope: south side 1-2 m higher than north near x 192-246 (D. M. Smith sits on a terrace above the road).

### Road and edge layout (OSM, not claimed — leave in the ground pass)
- BDW ways: w28688263 (Cherry 171.5,81.8 to 223.4,81.5), w247757035 (223.4 to 279.4,82.3), w42113276 (279.4 to
  424.5,83.9 to 440.6,83.1 to 494.6,83.1), w9244537 (494.6,83.1 to 616.7,101.8 Williams). Width ≈ 7 m, two lanes,
  double yellow centre line, bike-lane stencils with arrows (photos f01, h05).
- Cross streets: Cherry x 171.5; service w42112245 at x 223.4; Power Plant Dr w9274558 south at x 288.5;
  service w42112244 north at x 279.4; Fowler St w9243351 north at x 333.1 (stop sign, f01); Brittain Dr
  w240798120 north at x 413.9 (one-way southbound); service w43393630 at x 440.6; Techwood Dr x 494.6
  (signalised, yellow signal heads on span wire, p01/p04).
- Mapped steps: w43674698 (295.1, 68.8-71.3) Hall Building; w86093680 (317.7,96.7)-(319.2,92.3) Daniel;
  w43674702 (352.9,115.1)-(367.8,106.7) stadium side; w43674696 (x 277-283, z ≈ 49) Old CE/Hall; w454808651
  (x 525-530, z 74.6) and w454808652 (x 536-540, z 74.6) Field/Hopkins; w242205174 (509, z 96.6-106) Glenn.
- Benches mapped on the north sidewalk x 340-390 (z ≈ 74) and near (345, 90).
- Areas: Callaway Plaza w924968747 (x 365-438, z 86-112, owned by `bobby_dodd`), Glenn-Towers Quad w545050637
  (x 542-570, z 122-194), parking r301783 (x 266-278, z 53-64, between Old CE and Hall), parking w43074186
  (x 245-284, z 93-113, by OIT), parking w43074178 (behind Daniel).
- POIs: Bobby Dodd statue (372.4, 96.7) (bobby_dodd), Blue Donkey Coffee (187.4, 39.9).

### Streetscape (from photos f01, h01, p01, p02, p04)
- Sidewalks: light concrete with a red brick paver band (≈ 1.2 m) along the curb and brick header courses (p02, f01).
- Black GT lantern-style lamp posts, regular spacing, along the north sidewalk and up the hill (h01, f01, p04).
- At the bottom: cobra-head street lights on wooden poles, overhead wires, yellow signals (p01, p04).
- Street trees form a canopy over the lower slope (p04, autumn); red and yellow maples by Daniel (h08); big
  oaks by Hall (h05) and the stadium (p03).
- Parallel parking on both sides at the bottom east of Techwood (p04).
- Blue-light emergency pillar near Old CE (h03).

## 2. Street-level colours (by eye from sunlit photos; approximate)
- Asphalt: `#55565A`, `#4A4B4D` (f01, p04)
- Sidewalk concrete: `#C9C3B6`, `#BDB6A8` (f01, p02)
- Curb brick band: `#9C5B45`, `#8C4E3B` (p02, f01)
- Lamp posts: `#1E1F22` (h01)
- Centre line yellow `#E0B530`, bike stencil white `#ECEBE6` (f01, h05)

## 3. Old Civil Engineering Building
- **Identity:** Old Civil Engineering Building ("Old CE"). Built 1938-39 (CEE says completed 1938; WJE says 1939).
  Architect not confirmed (Bush-Brown & Gailey likely, **inferred**). OSM w42706678. Centroid 33.774171,
  -84.394608, local (251.9, 54.0). North side of BDW at the top of the hill, next to Crosland Tower.
  CEE news: Old CE is "overlooking Freshman Hill".
- **Size:** bbox x 229.5-268.9, z 27.2-68.0, footprint 991 m², ≈ 40.7 x 39.2 m. Ground y 5.8-9.2 (slopes east).
  OSM height 14.2 m. Real: 3 storeys on the south front over a raised terrace, steep gables; ridge ≈ 15-16 m
  (**inferred** from storeys). OSM roughly right for the eaves, low for the gable ridges.
- **Massing and roof:** front block faces BDW with three steep cross gables (h04), stone copings and kneelers on
  gable ends (h01), grey slate on the steep roofs, flat built-up roof on the rear block (h04). Two pyramidal glass
  skylights on the east side (h03). Stone-mullioned two-storey bay on the south gable with carved spandrels (h02).
- **Materials:** red brick `#9B4A35`, `#8A4232`; limestone trim `#D3C6A6`, `#C9BC9C`; slate `#5F6266`, `#6E7378`
  (h01, h02, h04). Concrete frame with brick veneer and limestone trim; stone-paver terrace over occupied space
  (WJE renovation summary). LEED Gold renovation.
- **Openings:** multi-pane windows in stone surrounds; louvred windows at the east wing (h03); round-arched
  stone entrance on the terrace (h03); flat steel entrance canopy east (h01, h03).
- **Signage:** a small monument sign by the lawn (h02); text not legible in the thumbnail.
- **Surroundings:** low brick terrace wall with pierced brick parapet/balustrade (h02, h03), concrete steps with
  brick cheeks and rails, lawn sloping down to BDW, lamp posts, green utility cabinet, one-way service drive east
  of the building with DO NOT ENTER / ONE WAY signs (h01), small parking lot r301783 east.
- **Signature features (ranked, as seen from 20-200 m):** 1) three steep slate gables over BDW; 2) stone gable
  copings and kneelers; 3) stone bay window on the south gable; 4) pierced brick terrace parapet; 5) Crosland Tower
  directly behind (separate landmark); 6) glass pyramid skylights (only from close/above).
- **Night:** inferred — warm windows; lamp posts along BDW.
- **Photos:** h01, h02, h03, h04, d11 (see list at end).
- **Open:** architect; real ridge height.

## 4. Colonel Stephen C. Hall Building
- **Identity:** Colonel Stephen C. Hall Building; students say "Hall Building" (OSM loc_name); old_name Navy ROTC
  Armory; GT building 59; 215 Bobby Dodd Way. Built 1924 as the Navy ROTC building (Wikipedia); GT archives call
  it "Old NROTC Building / Old Ceramic Engineering Building" (date conflict, open). ≈ 11,000 sq ft; renovated
  2012; home of the Writing and Communication Program. Dedicated 8 Oct 2010. OSM w42706679. Centroid
  33.774175, -84.394122, local (296.8, 53.6). North side of BDW, mid-slope.
- **Size:** bbox x 283.4-317.7, z 46.3-69.9, 712 m², 33.6 x 23.2 m, long axis east-west. Ground y 0.9-4.4.
  OSM height 13.4 m. Real: 2 storeys + exposed basement at the east end, slate roof (**inferred** ≈ 12-13 m
  ridge). OSM plausible.
- **Massing and roof:** rectangular block with a cross gable facing BDW (h05), gabled entrance pavilion with a
  stone roundel (h06), multi-colour (variegated) slate.
- **Materials:** red-orange brick with darker headers `#A0533A`, `#8D4734`; cream stone belt course and surrounds
  `#D9CDB0`; variegated slate `#5E6468`, `#6B7060`, with purple/green tiles (h05, h06).
- **Openings:** multi-pane windows in stone surrounds; arched classical stone doorcase with a lantern (h06);
  glazed east entrance with flat steel canopy (h05).
- **Signage:** metal letters "STEPHEN C. HALL BUILDING" on the cross gable (h05). LEED plaque and bronze plaque at
  the door (h06); monument sign on the lawn.
- **Surroundings:** lawn rising from BDW to the building, flagstone patio with tables at the east end, stacked-stone
  wall, one big oak (h05), steps w43674698 to the street, granite curb.
- **Signature features:** 1) gable with "STEPHEN C. HALL BUILDING" letters; 2) variegated slate roof; 3) stone
  entrance pavilion with roundel; 4) big oak on the lawn; 5) patio with tables at the east end.
- **Photos:** h05, h06, f01 (left side).
- **Open:** build year (1924 vs later).

## 5. Daniel Environmental Engineering Laboratory (+ addition)
- **Identity:** Daniel Environmental Engineering Laboratory and Daniel Lab Addition, GT building 22/22A. Year not
  found. OSM w179212361 (one outline for both). Centroid 33.773642, -84.393995, local (308.6, 112.5). South side of
  BDW, mid-slope, opposite Hall.
- **Size:** bbox x 290.8-322.6, z 96.7-118.8, 611 m², 31.8 x 22.0 m. Ground y 1.2-4.4. OSM height 13.1 m.
  Real: 3 storeys brick (h08) — OSM plausible for the main block.
- **Massing and roof:** 3-storey brick block with an east gable and stone copings on BDW (h08); mostly flat white
  roof with a field of HVAC units (h09); beige precast addition at the back with green-tinted curtain wall, angled
  steel fins and a curved dark bronze standing-seam roof (h07, h09); stair tower.
- **Materials:** brick `#94493A`, `#7F3E30`; stone coping `#D2C7AA`; flat roof `#D9D8D3`; addition precast
  `#CDBFA3`; addition roof `#5A4A3A`; curtain wall `#6F8A80` (h07, h08, h09).
- **Openings:** Tudor-arched stone portal on the BDW front (h08); dark punched windows.
- **Signage:** "Daniel Laboratory" sign by the entrance (h08). Red no-entry style sign on the facade (f01).
- **Surroundings:** red and yellow maples, lamp posts, bike hoops (h08), mulch bed along BDW (f01), steps
  w86093680, parking behind (w43074178).
- **Signature features:** 1) brick gable with stone copings on BDW; 2) Tudor-arched portal; 3) autumn maples;
  4) curved bronze roof of the addition (from the south/above).
- **Photos:** h07, h08, h09, h15, f01.
- **Open:** build year.

## 6. OIT Engineering Building
- **Identity:** OIT Engineering Building, GT building 23A. OSM w42706681. Centroid 33.773781, -84.394497, local
  (262.2, 97.1). South side, set back behind parking w43074186.
- **Size:** bbox x 249.5-274.8, z 91.8-102.5, 259 m², 25.1 x 10.3 m. Ground y 5.0-9.1. OSM height 11.7 m.
  Real: 2 storeys under a hipped roof (**inferred** from aerial-ish views).
- **Look:** small brick building, hipped dark grey slate/shingle roof `#55595E`, white-framed windows. Seen only
  from above (h04, h09). **No ground photo.**
- **Photos:** h04, h09.

## 7. D. M. Smith Building
- **Identity:** D. M. Smith Building, GT building 24. Built 1923 as the Carnegie Physics Building (date stone
  "1923" on a north dormer, h10); renamed for David Melville Smith. Architect possibly L. W. Skinner and Harold
  Bush-Brown (**unverified**). Renovated late 2023 to end 2025 ($26 M, Annum Architects with Houser Walker, Gay
  Construction, 38,305 sq ft); ribbon cutting 7 Jan 2026. OSM w42830677. Centroid 33.773646, -84.395145, local
  (202.2, 112.1). South-east corner of Cherry St and BDW, top of the hill.
- **Size:** bbox x 186.6-217.7, z 94.8-129.4, 1007 m², 34.4 x 30.9 m. Ground y 11.8-14.6. OSM height 14.3 m.
  Real: 4 storeys + basement (h10), slate roof, chimney (**inferred** ridge ≈ 17-18 m). OSM low.
- **Massing and roof:** main facade faces west (Cherry St) with twin gables with cartouches and finials (h11);
  north facade on BDW is 9 bays with two stone oriels and dormers (h10); blue-grey slate; round brick chimney (h11).
- **Materials (post-renovation, g01):** cleaned darker brick `#8E4A3A`, `#7A3F31`; cream stone `#DCCFB0`;
  slate blue-grey `#59616B`, `#646B73`. Pre-renovation photos (h10-h12) show the same palette, more weathered.
- **Openings:** stone quoins and surrounds; new divided-light windows (g01); classical arched portal with benches
  on Cherry St (h11); small stone door on the north side (h10).
- **Signage:** "1923" on the north dormer (h10). Name sign not legible.
- **Surroundings:** magnolia by the west portal (h11), new wide steps and ramp (g01), terrace above BDW.
- **Signature features:** 1) twin west gables with finials; 2) stone oriels; 3) "1923" dormer over BDW;
  4) magnolia; 5) chimney.
- **Photos:** h10, h11, h12, h13 (duplicate of h11), g01.

## 8. Foot of the hill: 1961 East Campus halls (Field, Hopkins, Hanson, Matheson, Perry)
Common look (d01, d02, d03, h16, p02): 4-storey flat-roof modernist slabs (1961), orange-red running-bond brick,
concrete floor bands and "eyebrow" slabs, board-formed concrete base, recessed glazed ground floor on slender
columns, cantilevered concrete stair landings with dark diamond-lattice rails, big overhanging concrete roof slab
(Matheson). Brick `#A9573E`, `#9A4E38` (Matheson paler pinkish `#B06A55`); concrete `#BDB7AA`, `#A8A396`;
rails `#2A2B2E`. Magnolias, weeping birches, red benches, low brick retaining walls.
OSM height 16.5 m for all; real 4 storeys + roof slab ≈ 13-14 m (**inferred**). OSM is high.

- **Field Hall** — 711 Techwood Dr, 1961, renovated 2005, 126 beds. OSM w42706769. Local (525.7, 49.9),
  33.774209, -84.391649. 40.5 x 11.8 m, long axis north-south along Techwood. Ground y -1.2 to -0.4.
  Sign: white letters "FIELD HALL / 711 TECHWOOD DR" by the flat concrete canopy (d01). Photos d01, d02, d03, p02, p04.
- **Hopkins Hall** — 115 Bobby Dodd Way, 1961, renovated 1995, 134 beds. OSM w42706770. Local (559.1, 65.1),
  33.774071, -84.391288. 42.2 x 11.6 m, long axis east-west along BDW. Ground y 0.1-2.0. **No photo opened**
  (seen only as the generic slab in p02/h16 context; identity of building in h16 is probably Hopkins/Hanson, inferred).
- **Hanson Hall** — 711 Techwood Dr (sic, per GT listing), 1961, renovated 2002, 118 beds. OSM w42706772. Local
  (591.9, 50.9), 33.774200, -84.390933. Ground y 0.4-2.1. **No photo opened.**
- **Matheson Hall** — 1961, renovated 2002, 152 beds. OSM r3249306 (members w42706765, w240808987). Local
  (534.2, 15.2), 33.774523, -84.391557. 54.4 x 17.4 m. Ground y -2.3 to 2.1. Sign "MATHESON HALL … TECHWOOD DR"
  (d03). Photo d03.
- **Perry Hall** — 1961, renovated 2002, 122 beds. OSM r3249307 (members w240808987, w42706766). Local (574.0,
  19.7), 33.774482, -84.391127. Ground y 1.8-2.3. **No photo opened.** Note: w240808987 is shared by both
  Matheson and Perry relations (connector piece).

## 9. Foot of the hill: Glenn and Towers (1947) and the connector
- **Glenn Hall** — 118 Bobby Dodd Way, 1947, Bush-Brown, Gailey & Heffernan, $607,000, renovated 2015, 351 beds.
  OSM w42706760. Local (528.8, 136.0), 33.773430, -84.391616. 82.9 x 32.0 m, U/L plan. Ground y -1.5 to 2.3.
  OSM 16.5 m; real 4 storeys + slate hip ≈ 17 m (**inferred**). OK.
  Look (d04, d06): red brick `#9A4A36`, `#87412F`; purple-grey variegated slate on a flat-topped hip `#6F6A72`,
  `#5E5A62`; gabled pavilion with an arched stone window and roundel; copper gutters `#6E5A3E` (weathered); white
  window frames; gable dormers; metal letters "GLENN HALL" (d04). Steps w242205174 face BDW. Glenn-Towers Quad
  lawn to the east. Students meet a "Welcome Home" Buzz banner on Glenn's BDW side (p04).
- **Towers Hall** — 112 Bobby Dodd Way, 1947, Bush-Brown, Gailey & Heffernan, contractor J. A. Jones, $481,000,
  renovated 2013-14. Dean Dull spotted the Model A outside Towers that became the Ramblin' Wreck (tradition link for
  the Wreck mechanic). OSM w42706762. Local (586.1, 135.9), 33.773431, -84.390996. Ground y 1.1-5.9. OSM 16.5 m.
  Look (d05): brick, stone belt over the ground floor, Gothic arched window in a gable, slate; lawn, pine straw,
  azaleas, magnolia, oaks.
- **Glenn-Towers Connector** — 116 BDW, 2 storeys, built 2013-15. OSM w454804208. Local (559.4, 102.7),
  33.773731, -84.391285. Ground y -0.1 to 2.6. OSM 9.0 m. **No photo opened**; look unknown (glass link,
  inferred).

## 10. Brittain-group halls (south of the hill, along Techwood/Williams)
Collegiate Gothic, red brick, stone trim, slate, crenellated entrance towers (d06, d07, d08, d09, d10).
Brick `#9C4B36`, `#874230` (Howell darker purple-brown `#6E3B32`); stone `#D6CAAB`; slate `#5C6066`.
Granite ashlar low walls, lamp posts, lawns (Brittain Lawn). These are a short walk south (z 190-350); they are
"freshman halls near the foot" in the Wikipedia sense but are not on the hill itself.

- **Cloudman Hall** — 661 Techwood Dr, 1931, Bush-Brown, Gailey & Assoc, $128,000, renovated 1995, 115 beds.
  OSM w42706752. Local (523.1, 197.8), 33.772871, -84.391677. Ground y -0.4 to 2.9. OSM 16.5 m.
  Crenellated entrance tower with Tudor arch, oriel, quoins; sign "CLOUDMAN HALL 661" (d06).
- **Harris Hall** — 633 Techwood Dr, 1926, renovated 1992, 94 beds. OSM w42706743. Local (519.4, 285.5),
  33.772078, -84.391717. Ground y 1.5-3.6. OSM 16.5 m. Crenellated tower, copper-roofed bay, letters "HARRIS",
  chimney (d07).
- **Harrison Hall** — 660 Williams St, 1939, Bush-Brown & Gailey, 155 beds. OSM w42706759. Local (591.2, 213.5),
  33.772729, -84.390941. Ground y 4.5-8.0. OSM 12.8 m (3 levels). **No photo opened.**
- **Howell Hall** — 640 Williams St, 1939, Bush-Brown & Gailey, 123 beds. OSM w42706750. Local (592.5, 280.6),
  33.772122, -84.390927. Ground y 6.2-9.5. OSM 12.8 m. Carved "HOWELL", "640", Tudor-arched stone doorway, carved
  bay panel, ramp with aluminium rails, brick paver patio (d08).
- **Brown Hall** — 625 Techwood Dr, 1925, oldest and smallest; 4 floors, 3 residential; 91 beds. OSM w42706740.
  Local (508.7, 331.0), 33.771667, -84.391832. Ground y 2.6-5.4. OSM 12.8 m (3 levels; real 4 floors, so ≈ 14 m,
  **inferred**). **No photo opened.**
- **Smith Hall** — 630 Williams St, Bush-Brown, Gailey & Heffernan (Van Leer era), $614,000, 5 floors, broad side
  faces North Ave, 295 beds. OSM w42706741. Local (564.1, 323.6), 33.771733, -84.391237. Ground y 3.2-9.7.
  OSM 16.5 m; real 5 floors ≈ 17 m (**inferred**). Dark red-brown brick `#7A3B2E`, buff base band, slate, copper
  gutters, bronze flat canopy, railroad-tie walls (d09).

## 11. Not claimed / leave to others
- Peters Parking Deck w42706659 (traditions: Mini 500 loop, Burdell roof spot).
- Stadium, Callaway Plaza, flagpoles, Bobby Dodd statue, Fanning Center: `bobby_dodd` (w42706712, w245699027,
  w42706714). Flagpoles and beige pylons on Callaway Plaza seen in p01/p03.
- Crosland/Price Gilbert (r3178620, r3178630), Brittain Dining (w42706747), frat houses north of BDW: claimed.
- Unnamed w269885911 (268.4, 131.9, behind OIT) and tiny w42706748 (560.3, 273.4): skip.
- BDW road ids: never claim (claiming removes them from the ground pass; Cake Race needs the road).

## 12. Viewpoints
1. **Bottom looking up (signature view).** BDW just east of Techwood, 33.773891, -84.391602, local (530, 85),
   ground y ≈ -2.3, eye y ≈ -0.7 (1.6 m), heading 270. Shows: Glenn "Welcome Home" banner left, Techwood sign and
   yellow signals, double yellow line climbing west under a tunnel of street trees to a bright crest, lamp posts on
   the north side, Field steps and red bench right. Matches **p04**.
2. **Techwood corner looking west uphill.** 33.773955, -84.391926, local (500, 78), ground y ≈ -3.7, eye y ≈ -2.1,
   heading 265. Road dips to the stadium plaza then climbs; flagpoles on Callaway Plaza left; brick and slate
   building at the top. Matches **p01**.
3. **Mid-slope from Hall's lawn.** 33.773955, -84.394088, local (300, 78), ground y ≈ 2.2, eye y ≈ 3.8,
   heading 300 to frame Hall and Old CE gables; or from 33.773924, -84.394274, local (282.8, 81.4), heading 311
   for Old CE (matches **h01**). Turning to heading 90 from (295, 85) gives the downhill view of f01.
4. **Top looking down toward Bobby Dodd.** BDW below D. M. Smith, 33.773900, -84.394952, local (220, 84),
   ground y ≈ 9.7, eye y ≈ 11.3, heading 90. Expect: road falling 18 m to the stadium's navy trusses, Midtown towers
   on the skyline. **No matching ground photo found**; f01 (from x ≈ 295) is the closest.

## 13. Night (inferred, no night photo opened)
Warm windows in all halls; GT lantern lamp posts make a dotted line up the hill; yellow signals at Techwood;
stadium lights behind on game nights.

## 14. Photos viewed
All saved in the session scratchpad `refs/freshman_hill/` (not in the project). Thumbnails from Wikimedia Commons
unless noted. 34 opened (h13 is a duplicate of h11).

| id | source | what it showed |
|---|---|---|
| f01 | news.gatech.edu hg_media "Screen Shot 2018-04-01 at 11.22.59 AM.png" | students on BDW looking east downhill from ≈ x 295: double yellow, bike stencil, brick-banded sidewalk, lamp posts, Daniel facade, Fowler stop sign, Midtown |
| h01 | Commons "Old Civil Engineering Building, Georgia Tech, Atlanta, South view 20160717 1.jpg" | Old CE gables, stone copings, slate, bay, service drive signs, lamp posts, Crosland |
| h02 | Commons "Old Civil Engineering Building, Georgia Tech.jpg" | south gable bay, terrace wall with pierced parapet, steps, lawn |
| h03 | Commons "Old Civil Engineering Building, Ga Tech.jpg" | east side: louvres, steel canopy, arched entrance, skylights, blue-light pillar |
| h04 | Commons "Old Civil Engineering Building, GA Tech.jpg" | from stadium: three gables, slate, OIT hipped roof, Daniel roof |
| h05 | Commons "Hall Building, Georgia Tech.jpg" | Hall gable letters, slate, patio, oak, bike lane |
| h06 | Commons "Hall Building front entrance, Georgia Tech.jpg" | entrance pavilion, roundel, doorcase, plaques |
| h07 | Commons "Daniel Environmental Engineering Laboratory.jpg" | addition: precast, curtain wall, fins, curved roof |
| h08 | Commons "Daniel Laboratory, Georgia Tech.jpg" | BDW front, Tudor portal, maples, sign |
| h09 | Commons "Daniel Environmental Engineering Laboratory, Georgia Tech.jpg" | from Crosland: flat roof HVAC, addition roof, crosswalks, OIT roof |
| h10 | Commons "D. M. Smith Building, GA Tech.jpg" | north facade, "1923" dormer, oriels |
| h11 | Commons "D. M. Smith Building.jpg" | west facade twin gables, portal, magnolia, chimney |
| h12 | Commons "Smith Building, Georgia Tech.jpg" | west facade, overcast |
| h13 | Commons "D.M. Smith Building, Georgia Tech.jpg" | duplicate of h11 |
| h14 | Commons "Picture of North stands of Bobby Dodd stadium.jpg" | stadium north stands from BDW |
| h15 | Commons "Bobby Dodd Stadium, Atlanta skyline.jpg" | stadium and Downtown from Crosland, Daniel foreground |
| h16 | Commons "Georgia Tech, Atlanta, GA, USA - panoramio - Idawriter (14).jpg" | 1961 dorm brick, concrete bands, retaining wall, magnolias |
| p01 | Commons "... Idawriter.jpg" | Techwood/BDW looking west: signals, flagpoles, dip and climb |
| p02 | Commons "... Idawriter (1).jpg" | north sidewalk at Field/Hopkins: eyebrows, stairs, brick curb band |
| p03 | Commons "... Idawriter (15).jpg" | over BDW from stadium NW: flagpoles, oaks, Peters deck |
| p04 | Commons "... Idawriter (18).jpg" | bottom looking up (viewpoint 1) |
| d01 | Commons "Field Hall - panoramio.jpg" | Field entrance sign and canopy |
| d02 | Commons "Field Hall.png" | Field slab, columns, concrete base |
| d03 | Commons "Matheson Hall - panoramio.jpg" | Matheson stairs, roof slab, sign |
| d04 | Commons "GlennHallGeorgiaTech.jpg" | Glenn slate hip, pavilion, letters, quad |
| d05 | Commons "TowersHallGeorgiaTech.jpg" | Towers gable, Gothic window, planting |
| d06 | Commons "Cloudman Hall.jpg" | Cloudman tower, sign, Glenn and Brittain beside |
| d07 | Commons "Harris Hall.jpg" | Harris tower, copper bay, letters |
| d08 | Commons "Howell Hall, Georgia Tech.jpg" | Howell carved name, doorway, ramp |
| d09 | Commons "SmithHallGeorgiaTech.jpg" | Smith Hall courtyard, canopy |
| d10 | Commons "Brittain Dining Hall, Georgia Institute of Technology, Atlanta, Georgia.jpg" | Brittain Lawn with Cloudman and Harris |
| d11 | Commons "Georgia Tech East Campus.JPG" | skyline from Tech Square garage: Old CE gables, Crosland |
| g01 | iac.gatech.edu "2026-01/dm smith.jpg" | D. M. Smith after 2025 renovation |
| g02 | GT Alumni article graphic | rise/run joke about the hill |

Not seen: Hopkins, Hanson, Perry, Harrison, Brown, Glenn-Towers Connector, OIT at ground level, any ground photo
from the top looking down, any night photo.

## 15. Open questions
- Tray sledding on the hill: no source. Gate 5 move-in claim: page not found.
- Hall Building date (1924 vs later NROTC/Ceramic Engineering dates); Old CE architect; Daniel Lab build year.
- Real heights unmeasured (estimates from storey counts); 1961 dorms likely lower than OSM 16.5 m.
- Look of Hopkins, Hanson, Perry, Harrison, Brown, Glenn-Towers Connector (no photos).
- Whether `bobby_dodd` already builds the Callaway Plaza flagpoles and pylons seen from the hill.
- Hex values are by-eye estimates from thumbnails, not pixel samples.

## 16. Summary table

| name | OSM ids | height m (OSM vs real) | one-line look |
|---|---|---|---|
| Old Civil Engineering | w42706678 | 14.2 vs ≈ 15-16 (inferred) | red brick, three steep slate gables with stone copings over a terrace |
| Stephen C. Hall Building | w42706679 | 13.4 vs ≈ 12-13 (inferred) | 2-storey brick, variegated slate, gable letters, oak lawn |
| Daniel Lab + Addition | w179212361 | 13.1 vs ≈ 13 | 3-storey brick gable, Tudor portal, beige addition with curved bronze roof |
| OIT Engineering | w42706681 | 11.7 vs ≈ 9-10 (inferred) | small brick, hipped dark roof |
| D. M. Smith | w42830677 | 14.3 vs ≈ 17-18 (inferred) | 1923 Collegiate Gothic, twin gables, oriels, blue-grey slate |
| Field Hall | w42706769 | 16.5 vs ≈ 13-14 (inferred) | 1961 brick slab, concrete eyebrows, lattice rails |
| Hopkins Hall | w42706770 | 16.5 vs ≈ 13-14 (inferred) | 1961 slab along BDW (no photo) |
| Hanson Hall | w42706772 | 16.5 vs ≈ 13-14 (inferred) | 1961 slab (no photo) |
| Matheson Hall | r3249306 (w42706765, w240808987) | 16.5 vs ≈ 13-14 (inferred) | 1961 slab, cantilevered stairs, roof slab |
| Perry Hall | r3249307 (w240808987, w42706766) | 16.5 vs ≈ 13-14 (inferred) | 1961 slab (no photo) |
| Glenn Hall | w42706760 | 16.5 vs ≈ 17 (inferred) | 1947 brick, purple-grey slate hip, stone pavilion |
| Towers Hall | w42706762 | 16.5 vs ≈ 17 (inferred) | 1947 brick, Gothic gable window, slate |
| Glenn-Towers Connector | w454804208 | 9.0 vs unknown | 2-storey 2015 link (no photo) |
| Cloudman Hall | w42706752 | 16.5 vs ≈ 15 (inferred) | Collegiate Gothic, crenellated tower |
| Harris Hall | w42706743 | 16.5 vs ≈ 15 (inferred) | Collegiate Gothic, tower, copper bay |
| Harrison Hall | w42706759 | 12.8 vs ≈ 13 (inferred) | 1939 brick (no photo) |
| Howell Hall | w42706750 | 12.8 vs ≈ 13 (inferred) | darker brick, carved Tudor doorway |
| Brown Hall | w42706740 | 12.8 vs ≈ 14 (inferred) | 1925 small 4-floor brick (no photo) |
| Smith Hall | w42706741 | 16.5 vs ≈ 17 (inferred) | 5-floor dark red-brown brick, slate |
