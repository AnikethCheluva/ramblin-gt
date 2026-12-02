# Downtown Connector (I-75/I-85), 17th Street to Williams Street / The Varsity

Research for landmark 23 in DESIGN.md: "make the highway recede downwards more". Reference only, no code.

## Conventions

- Local metres: `x = (lon + 84.39733) * 92530.6`, `z = -(lat - 33.77466) * 110574` (+x east, +z south).
- Game `y` = real elevation (NAVD88) minus 284.1 m (h0, Tech Green ground). All elevations below are game `y`.
- Elevations come from the USGS 3DEP 1 m bare-earth lidar DEM (flown 3 March 2019), fetched through the
  USGS 3DEPElevation ImageServer for x 380..900, z -2080..1000. Bare-earth means bridges are removed and the
  ground under them is interpolated, so deck heights are **not** read from the DEM. Deck heights are computed as
  road `y` + NBI vertical underclearance + superstructure depth, and are marked "computed".
- Bridge facts come from the FHWA National Bridge Inventory 2025 Georgia file (items 027 year built, 043 type,
  045 main spans, 048 max span, 049 length, 051 roadway width, 052 deck width, 054B underclearance), and for the
  5th Street bridge from ASPIRE magazine, Winter 2008 ("Fifth Street Pedestrian Plaza Bridge", Aitken/ARCADIS,
  Clements/GDOT, Schmitz).
- Colours are hex values sampled by eye from sunlit areas of ground photos, nudged slightly cleaner and more
  saturated. Satellite and DEM give plan and height only.
- Signs: the game uses plain text, no interstate shields. Shield text below is written as words ("I-75").
- "inferred" = not directly sourced; reasoning given.
- Photos: Wikimedia Commons, saved to the scratchpad folder
  `/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/connector/`
  as `p01.jpg` .. `p28.jpg` (1280 px thumbs). Full index at the end. All 28 were opened and looked at.

## Quick answers

| Question | Answer |
|---|---|
| How deep is the cut? | 6 to 10 m below the cross-street decks at every bridge between 17th and North Ave (table below). It is deepest at 14th-17th (road y about -21 to -23, cross streets about -13 to -14). |
| Is it one long trench? | No. It is a cut north of 10th, nearly at grade 6th-8th St (O'Keefe Gym sits beside the SB lanes at road level), a cut again at 5th, an embankment on the west side between 5th and 3rd, and a cut again with a split-level median from 3rd St to south of North Ave. |
| What sides? | East side: concrete retaining walls almost the whole way (4-9.5 m). West side: grassy slopes 10th-5th, a low wall 4th-3rd, then a tall wall with a black picket fence from 3rd St to North Ave and beyond. Textured precast block (MSE) walls at 14th and 17th. |
| Why does the game look too flat? | The 5 m terrain grid smooths the cut. Game samples: z -431 road y 1.0 vs ground 1.3; z 57 road 5.3 vs ground 6.9; z 171 road 7.3 vs ground 9.2. Real rims are 4-9 m above the road there. The fix is a carved trench with vertical walls at the x positions below, not a smoother terrain. |
| Lanes | About 14 lanes total through the stretch: 7 NB + 7 SB between 10th and 14th (OSM `lanes=7` NB, 8 SB with auxiliary), including one HOV lane (left lane, 3+ occupants per OSM `hov:minimum=3`; 2005-2016 signs say "HOV 2+ ONLY") on each side. Single tall concrete median barrier with lighting poles. |
| Speed limit sign | "SPEED LIMIT 55" (p14). OSM `maxspeed=55 mph`. |

## Downtown Connector main lines

### Identity
- Official name (OSM `official_name`): James Wendell George Parkway. Common name: the Downtown Connector.
  Route: I-75 and I-85 concurrent. North of 17th St (z about -1700) it splits into I-75 (Horace E Tate Freeway,
  to the northwest) and I-85 (Northeast Expressway, to the northeast). OSM `start_date` 1953/1956 (first
  segments); widened in the 1980s ("Freeing the Freeways", which is when the 10th, North Ave, Williams and
  Spring St bridges were rebuilt, NBI year 1983) (the programme name is inferred from general knowledge, not
  from a source opened here).
- OSM ways, northbound (east carriageway): w316454375 (x 597-608, z -1064..-325, 7 lanes, HOV left),
  w560940894, w560940891 (tagged `tunnel`, under the 5th St plaza deck, z -283..-214), w337901396, w119686421
  (x 631-675, z -174..245), w337901447 (6 lanes, x 670-811, z 245..808, south of North Ave), w1342425375,
  w316454376, w1416493361, w435231684.
- OSM ways, southbound (west carriageway): w380515246, w337901433 (x 542-567, z -1322..-523), w337901434
  (8 lanes), w560940890 (`tunnel` under 5th), w560940887, w337901430 (x 612-646, z -100..279), w337901411
  (x 624-642, z 279..603), w1467386395, w1467386396, w1467386397, w1467386398, w119686424 (curving SE; tagged
  `covered` under Spring St / W Peachtree St), w1467383124, w1467383125, w1467383128, w1467383130,
  w1467383131, w600956778, w492215616, w525603074, w337901417, w337901436.
- Centre of the stretch: 5th St bridge, lat 33.77689, lon -84.39085, x 600, z -247.

### Size: road level and cut depth (the core table)

Road `y` from the DEM along the carriageways; rim `y` is the ground at the top of the wall or slope.
Depth = rim minus road. "Wall" = slope steeper than 35 degrees in the DEM, confirmed in photos where noted.

| z (cross street) | road y | West side (x, rim y, type) | East side (x, rim y, type) | Depth W / E |
|---|---|---|---|---|
| -1700 (17th St) | -23.0 | Atlantic Station, at or below road; tall precast-block MSE wall at the bridge abutment (p19) | x about 680, rim -9.9 | 0 / 13 |
| -1300 (14th St) | -21.5 | x 480, rim -23 (at grade) | x 625-660, rim -13.7, buff ashlar-pattern MSE block wall 6-8.5 m (p11, p23) | 0 / 8 |
| -1250..-1150 | -18..-14 | x about 515, wall 4.5-7.5 m | x about 625, wall 6-8.5 m | 6 / 7 |
| -1000 | -8.5 | at grade, Techwood Dr | x 612-628 concrete wall 4.5-6.5 m, then grass slope up to +10..+16 | 0 / 5 then slope |
| -900 | -4.5 | grassy bank (p12) | wall + slope | 2 / 6 |
| -760 (10th St) | -6.5 | 10th St west end -3.1; grassy spill-through slope with a stair (p06) | 10th St east end +3.1; vertical concrete wall (p06) | 3.5 / 9.5 |
| -600 | -4.7 | at grade | at grade to low bank | 0 / 1 |
| -500..-450 (6th-8th St) | -0.3..+0.8 | at grade: O'Keefe Gym beside SB lanes behind concrete barriers (p28) | at grade | 0 / 0 |
| -400..-300 (approach to 5th) | +0.1 | steep tree bank 3.5-7 m (p13) | wall 4-8 m at x 620-625 | 5 / 6 |
| -247 (5th St) | +1.3 | 5th St west end +4.1, rising onto bridge | Tech Square end +9.6, tieback wall abutment | see bridge |
| -200..-50 (5th to 4th) | +2..+4.5 | land 2-4 m **below** the road (embankment); a parking lot at road level (p18) | wall 4-5 m at x 650-680 (Williams St, Tech Square side), rim about +9.9 at z -150 | -3 / 6 |
| 0..50 (4th to 3rd) | +6 | low 1-2 m wall, road higher than land | 2-4 m wall | 1.5 / 3 |
| 100..330 (3rd to North Ave) | +6.5..+5 | wall 2-6 m at x 612-625 with black picket fence (p14, p15); rim +10.2 at x 600, z 200 (Bobby Dodd Way, residence halls) | wall 4-9.5 m at x 690-700 (torch tower, Varsity side); rim +12..+15 | 5 / 7 |
| 362 (North Ave) | SB +4.4, NB +6..+8 | North Ave west end +4.6 | North Ave east end +10.7 | see bridge |
| 300..470 (south of North Ave) | SB +4.8..+3.6, NB +7..+8.5 | wall at x about 612 for SB; west land (North Avenue Apartments) at or below road | 7 m wall at x 690-700 (Varsity) | 0-1 / 5-7 |
| 600+ | rising to about +12 | toward Civic Center / downtown | | |

Split-level median south of North Ave: from z about 300 to 470 the NB lanes (x 654-690) run 3-4 m higher than
the SB lanes (x 612-648). A vertical retaining wall in the median (x about 650, curving to x 670 at z 470)
holds the NB lanes up (DEM grid around North Ave, rows z 300-450; p02 and p21 show the two levels).

OSM heights: OSM has no road elevations; motorway ways have `layer`/`tunnel`/`bridge` only. The game's current
terrain under the road is 0.3-1.9 m below the real rim instead of 4-10 m: that is the "recede downwards" bug.

### Massing (cross-section to build)
- Each carriageway: 7 lanes x 3.6 m = 25 m, plus 3 m right shoulder and about 1.2 m left shoulder
  (lane widths from the US standard; inferred).
- Median: one tall single-slope concrete barrier, about 1.1-1.4 m high, 0.6 m wide at the top, carrying
  lighting poles (p17, p24). South of North Ave the median becomes the vertical split-level wall.
- Walls: vertical cast-in-place concrete or precast panel faces. Barrier at the wall foot (concrete safety shape)
  then the wall. At the top of the wall: a fence (see Openings).
- Slopes (west side 10th-5th): 25-35 degree grass and ivy banks with scattered trees; concrete slope paving at
  the foot under bridges (p12).

### Materials and colours
| Material | Hex (2-3 values) | Source |
|---|---|---|
| Asphalt, travel lanes | `#5C5D5F`, `#6E6F71`, worn/light `#85868A` | p05, p13, p14 |
| Concrete, retaining walls (cast-in-place) | `#C2BCAE`, `#ADA799`, stained `#8F8A80` | p03, p04, p06, p22 |
| Precast ashlar MSE block walls (14th, 17th) | `#C9B99C`, `#B3A386`, joints `#8E8370` | p11, p19, p23 |
| Median and shoulder barriers | `#C6C1B4`, `#A9A498` | p17, p28 |
| Lane paint white / edge yellow | `#ECECE6` / `#E0BE4A` | p14, p17 |
| HOV double white lines with white diamonds | `#ECECE6` | p17, p04 |
| Grass slopes (summer / winter) | `#6F9046`, `#86994F` / `#A69A6A` | p06, p12, p01 |
| Chain-link fence, galvanized | `#8D9195`, `#B0B4B7` | p03, p22 |
| Black picket / ornamental fence | `#24272A` | p14, p15, p20 |
| Lighting poles, galvanized | `#A8ACAE`, `#8E9294` | p17, p04 |
| Sign green / white text | `#1F6E47`, `#2A7A50` / `#F4F4F0` | p11-p16 |
| "EXIT ONLY" panel yellow / black text | `#F2C230` / `#1A1A1A` | p06, p13 |
| Truss gantries, galvanized | `#9EA2A4` | p05, p28 |

### Openings (fences, parapets, gaps)
- Top of the east wall 10th-14th and both sides near North Ave: 2.5-3 m galvanized chain-link, in places on
  curved-top masts with stay wires (p03, p15, p22).
- 14th St and 17th St: decorative perforated metal fence panels about 3 m high between dark pylons, on the
  bridge parapets (lace and zebra-stripe patterns; p08, p23, p27).
- West wall 3rd St to North Ave: black picket fence on top, trees behind (p14, p15). In 2005 it was a white
  picket fence (p01).
- Third Street Tunnel: pedestrian tunnel under the Connector at z about 80, from Bobby Dodd Way to 3rd St
  (OSM footway w144417823, `layer=-1`). Portal shape not photographed (open question).

### Signage (exact text, plain text in game, no shields)
Northbound (east carriageway), photos from 2016:
- On the North Ave bridge fascia (z about 362), NB, three panels (p03):
  "LEFT EXIT 251B / I-85 NORTH / Greenville / 3 LEFT LANES"; "I-75 NORTH / Marietta / Chattanooga / 3 RIGHT LANES";
  "EXIT 250 / 10th St / 14th St / Georgia Tech / EXIT 1/2 MILE". Brown name sign on the bridge: "Paul V. Liles Jr. Bridge".
- z about 272 NB: "HOV 2+ ONLY" (p04).
- z about -475 NB: truss gantry with a black variable message sign, EXIT 250 gore (p05).
- On the 10th St bridge fascia (z about -760) NB (p06): "LEFT HOV EXIT / I-75 NORTH / 1/2 MILE";
  "LEFT EXIT 251B / NORTH I-85 / TO GA 400 / Greenville" with "EXIT ONLY" panels; "I-75 NORTH / Marietta /
  Chattanooga"; "EXIT 251A / 17th St / Midtown / 1/4 MILE".
Southbound (west carriageway), photos from 2010-2020:
- On the 14th St bridge (z about -1300) SB (p11): "LEFT HOV EXIT / Williams Street / 1 MILE";
  "SOUTH I-75 I-85 / Macon / Montgomery"; "EXIT 249C / Williams St / World Congress Center / Mercedes-Benz Stadium /
  1 1/2 MILES"; "EXIT 249D / US 78 US 278 / North Ave / Georgia Tech / 1 MILE".
- 2010 version (p27): "NO TRUCKS OVER 6 WHEELS ALLOWED IN 2 LEFT LANES"; "249C Williams St Downtown Georgia Dome".
- On the 10th St bridge SB (p12): "EXIT 249C ... 1 MILE", "EXIT 249D ... 1/2 MILE".
- On the 5th St bridge SB (p13): "LEFT HOV EXIT / Williams Street / 1/2 MILE"; "SOUTH I-75 I-85 / Macon /
  Montgomery"; "EXIT 249D / North Ave / Georgia Tech / EXIT ONLY".
- z about -71 SB, gantry (p14): "EXIT 249C / Williams St / GWCC / Aquarium / Mercedes-Benz Stadium / EXIT ONLY";
  "EXIT 249D / North Ave / Georgia Tech"; post sign "SPEED LIMIT 55".
- On the North Ave bridge SB (p15): "LEFT HOV EXIT / Williams Street"; "HOV LANE / SOUTH I-75 I-85";
  "EXIT 247 / I-20 / Augusta / Birmingham / 2 MILES"; "EXIT 249A / Courtland St / Georgia State University /
  3/4 MILE"; "EXIT 249C ... EXIT ONLY".
- z about 536 SB gantry (p16): "EXIT 248D / Jesse Hill Dr / JW Dobbs Ave / Auburn Ave / 1 MILE";
  "EXIT 248C / GA 10 EAST / John Lewis Freedom Pky / Carter Center / 3/4 MILE"; "EXIT 249C ..."; yellow "35 MPH"
  advisory.
- Street signs seen from the road: "NORTH AVE" on the North Ave bridge; The Varsity's roof sign beyond the east
  wall (p03, p14).

### Ramps (where they climb)
- Exit 250 (10th St / 14th St / Georgia Tech), NB: w9238875, w946907937. Leaves the right side at z about -475,
  climbs along the east side to 10th St.
- Exit 251A (17th St), NB: w60783638, w435231686; flyover structure "ramp I-75 to 17th over Williams and 16th"
  (NBI 2010, 7 spans, 253 m).
- Exit 249D (North Ave), SB: w9239388, w1020769566, w303454569. Leaves the right side north of 3rd St and
  climbs the west wall to North Ave.
- Exit 249C (Williams St), SB: w9236635.
- HOV ramps (Williams St left exits and entries; curved steel structures, NBI 1983 kind 6): w38976061,
  w9235746, w1450813235, w1450813236, w38976067, w38976058. These rise from the median south of North Ave
  (structure: man_made bridge w1450813232).
- NB entries: w958809931, w883802130, w38976050, w9235705. SB entry: w978061546, w9238877.
- US 29 / 249D ramp group: w247954186, w247954190, w247954184, w96396958, w96396959, w9235901, w630697019.

### Signature features (ranked, what reads from 20-200 m)
1. The cut itself: road 6-10 m below the cross streets, vertical light concrete walls with fences on top.
2. The two carriageways x 7 lanes and the single tall median barrier lined with twin-arm lighting poles.
3. Big green overhead signs on the bridge fascias and on truss gantries (text above).
4. The split-level median south of North Ave: NB lanes 3-4 m above SB lanes.
5. Bridges at 10th, 5th (lawn and trees on top), North Ave, and the long curved 17th St bridge.
6. Anderson's Olympic Torch Tower (white lattice, gold flame) on the east rim near 3rd St.
7. High-mast lights (about 30 m) near 14th-17th.
8. The Varsity sign and the Midtown towers seen over the east rim.

### Viewpoints
1. 5th St bridge, looking north: lat 33.77689, lon -84.39085, x 600, z -255, deck y about +8.6 (computed),
   eye y about +10.2, heading 357 degrees. Match: p17-style view (p17 is from 10th; no 5th-St-north photo found).
2. 5th St bridge, looking south: same point, heading 160 degrees. Match: p18 (2004, at night).
3. North Ave bridge, looking north: lat 33.77139, lon -84.39055, x 627, z 362, deck y about +11.3 (computed),
   eye y about +12.9, heading 355 degrees. Match: p01.
4. 10th St bridge, looking south: lat 33.78153, lon -84.39104, x 582, z -760, deck y about +0.2 (computed),
   eye y about +1.8, heading 172 degrees. Match: p17, p24.
5. Street level beside the wall: Williams St, Tech Square side: lat 33.77602, lon -84.38987, x 690, z -150,
   ground y +9.9, eye y +11.5, heading 270 (looking west over the wall). No matching photo. Alternative at
   grade: O'Keefe Gym, x about 560, z -520, eye y about +1.5, heading 90 (p28).

### Night
- Lighting: galvanized davit poles about 12-14 m tall on the median barrier, twin-arm cobra heads (single-arm
  near O'Keefe, p28); high masts near 14th-17th. In photos from 2004-2010 the light is orange high-pressure
  sodium (`#FFB45A`, p18, p21). Whether these are now white LED is not confirmed (open question).
- Overhead signs are lit from below in p21. Headlight and taillight streams (white and red) fill all lanes.

### Inferred / Open questions
- The tall wall seen on the west side south of North Ave in p02/p15 may be a free-standing noise wall rather
  than a retaining wall (the DEM shows land at or below road level there).
- Lane widths and shoulders are standard values, not measured.
- Current light source (HPS vs LED).

## 17th Street Bridge

### Identity
- 17th Street Bridge over I-75/I-85, joins Atlantic Station to Midtown. Opened 2005. NBI structure 121-5305.
- OSM: w1452444264, w26786744, w112508108 (layer 2). Lat 33.79000, lon -84.39128, x about 560, z about -1696.
### Size
- NBI: steel, 3 main spans + 2 approach spans, max span 103 m, total length 292.6 m, deck width 41.8 m,
  roadway 25 m, sidewalks 9.1 m and 6.7 m, underclearance 7.18 m, 26 lanes under.
- Deck y about -14 (computed: road -23 + 7.18 + girder about 2-3 m; girder depth inferred). East end ground -9.9.
### Massing and materials
- Curved haunched steel plate girders painted beige / yellow-tan (`#C8B48A`, `#B9A57A`), round concrete
  columns (`#C4BFB2`), precast large-block MSE abutment walls, black lantern-style lamp posts, metal railing
  (p10, p19).
### Photos viewed: p10, p19, p26.

## 14th Street Bridge

### Identity
- 14th Street over I-75/I-85, rebuilt 2009. NBI 121-5337. OSM w9276298, w287527637. Lat 33.78642,
  lon -84.39085, x about 600, z about -1300.
### Size
- NBI: prestressed concrete multi-beam, 3 spans, max 50.9 m, length 120.7 m, deck 35.1 m, sidewalks 4.6 m
  each, underclearance 5.38 m. Deck y about -14 (computed: -21.5 + 5.38 + about 2.0). Ground at east end -13.7.
### Massing and materials
- Light concrete fascia and beams (`#CFCBC0`, `#B8B4A8`), square column bents, 3 m decorative perforated
  fence panels on dark pylons (`#2B2F33`), black lantern lamp posts; buff ashlar MSE walls at the abutments
  (p07, p08, p11, p23, p27).
### Photos viewed: p07, p08, p11, p22, p23, p27.

## 10th Street Bridge

### Identity
- 10th Street over I-75/I-85, 1983. NBI 121-0407. OSM w42106698, sidewalks w636142454, w636142461,
  man_made bridge outline w1453386220. Lat 33.78153, lon -84.39104, x 582, z -760.
### Size
- NBI: steel continuous stringer, 2 spans of 32.6 m, length 64.9 m, deck 34.2 m, roadway 25.6 m (7 lanes),
  sidewalks 2.4 and 3.7 m, underclearance 5.00 m, 14 lanes under. Deck y about +0.2 (computed: -6.5 + 5.0 +
  about 1.7). 10th St climbs from -3.1 at the west end to +3.1 at the east end.
### Massing and materials
- Steel girders behind a concrete fascia (`#BDB8AC`), centre pier in the median, cream-painted railings in
  2004 photos (`#E6DFC8`), green signs on the fascia. West: grassy spill-through slope with a stair; east:
  vertical wall (p06, p12, p17, p24).
### Photos viewed: p06, p12, p17, p24.

## Fifth Street Pedestrian Plaza Bridge (5th Street Bridge)

### Identity
- Fifth Street Pedestrian Plaza Bridge; links main campus to Tech Square. Replaced a mid-1980s two-span steel
  plate girder bridge (228 ft 4 in x 70 ft 5 in). Notice to proceed 22 July 2004, opened December 2006,
  $10.12 M. Architect Smallwood, Reynolds, Stewart, Stewart; engineer ARCADIS; contractor Sunbelt Structures;
  2007 PCI award (ASPIRE Winter 2008). NBI 121-5321 (year 2006).
- OSM: not tagged as a bridge. Fifth Street w26800206 runs at grade; the motorway under it is tagged `tunnel`
  (w560940891 NB, w560940890 SB). Lat 33.77689, lon -84.39085, x 600, z -247.
### Size
- ASPIRE: 256 ft 6 in long (78.2 m), 223 ft 3 in wide (68.0 m); spans 137 ft and 119 ft 6 in; 28 + 26 bulb-tee
  beams 74 in deep (10 ksi concrete). NBI: length 78.3 m, deck width 69.0 m, roadway 14.4 m, sidewalks 6.9 m,
  underclearance 5.56 m, skew 13 degrees. Planetizen: motorists pass "17 feet" below.
- Deck y about +8.6 (computed: road +1.3 + 5.56 + 74 in beam + deck about 2.1 m = +9.0, minus crossfall;
  range +8.5..+9.0). Ground at west end +4.1 (5th St ramps up onto the bridge), Tech Square end +9.6.
### Massing and roof
- Roadway 48 ft (14.6 m): 2 traffic lanes plus bike/turn lanes; 24 ft (7.3 m) sidewalks each side; more than
  125 ft of landscaped plaza: a 75 ft (23 m) lawn on the north side and more than 50 ft (15 m) on the south
  side with a trellis (trolley stop). Planter walls 1 ft 6 in to 9 ft (0.45-2.7 m) high, precast with
  horizontal ribs, hide the interstate from the plaza. Benches, decorative lighting.
- Substructure: west end pile bent on an MSE wall (Reinforced Earth Co.); east end tieback wall abutment
  (secant shafts and micropiles) with a vertical ribbed concrete face; centre wall pier in the median.
### Materials and colours
| Material | Hex | Source |
|---|---|---|
| Lawn terraces | `#6E9A45`, `#5E8A3C` | p20 |
| Ribbed planter walls, light gray | `#C4C2BA`, `#ACAAA2` | p20 |
| Red brick paving | `#9C5B45`, `#8A4E3B` | p20 |
| Black ornamental fence | `#24272A` | p20 |
| Beam fascia concrete | `#CBC6B9` | p13 |
### Signature features
- Trees and lawn on top of a highway bridge; green signs on the fascia below; blue "EMERGENCY" call box (p20);
  chain-link at the deck edge behind the planters.
### Photos viewed: p13, p18, p20, p26.

## North Avenue Bridge (Paul V. Liles Jr. Bridge)

### Identity
- North Avenue over I-75/I-85, 1983. NBI 121-0022. Name sign "Paul V. Liles Jr. Bridge" (p03). OSM w38976991
  (`bridge:name`), sidewalks w924968760, w924968756, man_made bridge outline w1450813233. Lat 33.77139,
  lon -84.39041, x about 640, z 362.
### Size
- NBI: steel continuous, 2 spans, max 44.8 m, length 77.1 m, deck 29.4 m, roadway 21.3 m, sidewalks 3.7 m,
  underclearance 5.30 m, 15 lanes under. Deck y about +11.3 (computed: SB road +4.4 + 5.3 + about 1.6).
  Ground at the east end +10.7.
### Massing and materials
- Dark painted steel girders behind the fascia (`#4A4642`, `#5C5853`), concrete parapet (`#C2BDB0`), tall
  curved-top chain-link fence with lantern poles, wall pier in the median (p03). Ground under it is split-level.
### Photos viewed: p01, p02, p03, p15, p21.

## Anderson's Olympic Torch Tower

### Identity
- Built privately by Taz Anderson for the 1996 Olympics, at 76 3rd St NW, on the east rim of the Connector.
  OSM outline w234942615, tower part w1344397467 (`height=37.5`). Lat 33.77368, lon -84.38974, x about 702,
  z about 108.
### Size
- About 120 ft (36.6 m) per Commons descriptions; OSM 37.5 m. Both close; use 37.5.
### Massing, materials
- White steel lattice tower with cylindrical rings, a small observation deck, a gold flame at the top. Painted
  red in 2005-2007 photos (p01, p26), white by 2016 (p04, p14). White `#EDEBE4`, flame gold `#C9A23A`.
### Photos viewed: p01, p04, p14, p26.

## Photos viewed

All Commons URLs are `https://commons.wikimedia.org/wiki/` + the file name. Local paths are in the
scratchpad folder named in Conventions.

| # | Commons file | Local | What it showed |
|---|---|---|---|
| p01 | File:2005 29 Jan - Atlanta Ice Storm - 75-85 North From North Ave Bridge.jpg | refs/connector/p01.jpg | From North Ave bridge looking N: west wall with white picket fence and trees, red torch tower, median twin-arm lights |
| p02 | File:2005 29 Jan - Atlanta Ice Storm - 75-85 South From North Ave Bridge.jpg | refs/connector/p02.jpg | Looking S: SB straight, NB curving left on the upper level, HOV flyover, tall west wall, North Ave Apartments red brick, downtown |
| p03 | File:2016-03-23 13 18 23 View north along The Downtown Connector ... between Exit 249 and Exit 250 ....jpg | refs/connector/p03.jpg | NB under North Ave bridge: dark steel girders, parapet, curved chain-link, median wall pier, "Paul V. Liles Jr. Bridge", 251B / I-75 / Exit 250 signs, Varsity sign |
| p04 | File:2016-03-23 13 18 32 View north ... between Exit 249 and Exit 250 ....jpg | refs/connector/p04.jpg | NB z about 272: white torch tower, east wall and chain-link, "HOV 2+ ONLY", twin-arm median poles |
| p05 | File:2016-03-23 13 19 07 View north ... at Exit 250 ....jpg | refs/connector/p05.jpg | NB z about -475: truss gantry with black VMS, Exit 250 gore, One Atlantic Center |
| p06 | File:2016-03-23 13 19 15 View north ... between Exit 250 and Exit 251 ....jpg | refs/connector/p06.jpg | NB at 10th St bridge: HOV / 251B / I-75 / 251A signs, west grass slope with stair, east concrete wall |
| p07 | File:2016-03-23 13 19 31 View north ... between Exit 250 and Exit 251 ....jpg | refs/connector/p07.jpg | NB z about -1130: high masts, power lines, 14th bridge light concrete with dark fence, Midtown towers |
| p08 | File:2016-03-23 13 19 35 View north ... at Exit 251 ....jpg | refs/connector/p08.jpg | NB under 14th St bridge: square column bents, perforated fence panels, lantern posts |
| p09 | File:2016-03-23 13 17 29 View north ... at Exit 249 ....jpg | refs/connector/p09.jpg | NB z about 1004 at the MARTA Civic Center bridge (outside this stretch) |
| p10 | File:Georgia I85sb 17th St Overpass.jpg | refs/connector/p10.jpg | I-85 SB under 17th St: yellow-tan haunched steel girder, round pier, metal railing |
| p11 | File:Downtown Connector sb Exit 249d 1 mile, 14th St Overpass.jpg | refs/connector/p11.jpg | SB at 14th St: four bridge-mounted signs (text above), buff ashlar MSE wall, high masts |
| p12 | File:Downtown Connector sb Exit 249c 1 mile.jpg | refs/connector/p12.jpg | SB at 10th St: 249C / 249D signs, west grassy bank, slope paving |
| p13 | File:Downtown Connector sb Exit 249D exit only.jpg | refs/connector/p13.jpg | SB at 5th St bridge: HOV / South / 249D EXIT ONLY signs, trees on the deck, west tree bank |
| p14 | File:Downtown Connector sb Exit 249D.jpg | refs/connector/p14.jpg | SB z about -71: white torch tower, Varsity sign, 249C / 249D gantry, SPEED LIMIT 55, west black picket fence |
| p15 | File:Downtown Connector sb Exit 249A .75 mile.jpg | refs/connector/p15.jpg | SB at North Ave bridge: HOV / 247 / 249A / 249C signs, fence masts with stay wires, tall west wall, NAA |
| p16 | File:Downtown Connector sb Exit 249C.jpg | refs/connector/p16.jpg | SB z about 536: 248D / 248C / 249C gantry, 35 MPH advisory, west wall rising |
| p17 | File:Downtown connector daytime.jpg | refs/connector/p17.jpg | 2004, from 10th St bridge facing S: 7-lane carriageways, HOV lines, tall median barrier with twin cobra heads, cream railings |
| p18 | File:Downtown connector nighttime.jpg | refs/connector/p18.jpg | 2004, from 5th St bridge facing S at night: orange HPS light, parking lot at road level on the west |
| p19 | File:17th St Bridge, taken from Atlantic Station.jpg | refs/connector/p19.jpg | 2005: curved beige steel girder, round columns, large-block MSE wall, lantern posts |
| p20 | File:North 5th Street Bridge Georgia Tech.jpg | refs/connector/p20.jpg | 2007, north side of 5th St bridge: lawn terraces, ribbed gray planter walls, chain-link, black fence, brick paving, EMERGENCY box |
| p21 | File:Night traffic on I-75 from the Georgia Tech Hotel & Conference Center (5134920187).jpg | refs/connector/p21.jpg | Night, looking S: split-level carriageways, lit North Ave bridge signs, orange lighting |
| p22 | File:Atlanta July 10 2021 4.jpg | refs/connector/p22.jpg | 2021 SB near 14th: high mast, east wall with chain-link |
| p23 | File:Downtown Connector (48791557336).jpg | refs/connector/p23.jpg | 2019 SB at 14th: lace-pattern perforated panels about 3 m on dark pylons, ashlar block wall |
| p24 | File:Atlanta 75.85.jpg | refs/connector/p24.jpg | 2006 from 10th St bridge facing S, like p17 |
| p25 | File:Atlanta downtown connector south.jpg | refs/connector/p25.jpg | 2007 aerial south of downtown (outside this stretch) |
| p26 | File:Downtownconnectoratlantaaerial.jpg | refs/connector/p26.jpg | 2007 aerial looking N over the whole stretch: North Ave bridge, Varsity, red torch tower, 5th St plaza deck, 10th, 14th, 17th |
| p27 | File:I75I85Atlanta.JPG | refs/connector/p27.jpg | 2010 SB at 14th: zebra-stripe panels, "NO TRUCKS OVER 6 WHEELS ..." and 249C Georgia Dome signs |
| p28 | File:Georgia Tech O'Keefe Gym, 2025.jpg | refs/connector/p28.jpg | 2025 from Williams St: Connector at grade beside O'Keefe, weathered barriers, truss gantry, single-arm poles |

Also read: ASPIRE Winter 2008 PDF, 4 pages (5th St bridge text and drawings).

## Open questions
1. Is the tall west-side wall south of North Ave a retaining wall or a free-standing noise wall?
2. Are the median lights now white LED or still orange HPS?
3. Exact 17th St and North Ave girder depths (deck y values are computed with inferred depths, plus or minus 0.7 m).
4. What the Third Street pedestrian tunnel portals look like (no photo found).
5. Current (post-2020) sign text may differ from the 2016-2020 photos (stadium and HOV/express lane names change).

## Summary table

| Name | OSM ids | Height m (OSM vs real) | One-line look |
|---|---|---|---|
| Downtown Connector main lines | NB w316454375, w560940894, w560940891, w337901396, w119686421, w337901447 ...; SB w380515246, w337901433, w337901434, w560940890, w337901430, w337901411 ... | none vs road 6-10 m below cross streets | 2 x 7 lanes in a concrete-walled cut, tall median barrier with twin-arm lights, green overhead signs |
| 17th Street Bridge | w1452444264, w26786744, w112508108 | none vs deck about 9 m above road | Long curved beige steel girder bridge on round columns, block MSE walls |
| 14th Street Bridge | w9276298, w287527637 | none vs deck about 7.5 m above road | Light concrete beams, square bents, perforated fence panels |
| 10th Street Bridge | w42106698, w636142454, w636142461, w1453386220 | none vs deck about 6.7 m above road | Two-span girder bridge, signs on fascia, grass slope west, wall east |
| Fifth Street Pedestrian Plaza Bridge | w26800206 (street), w560940891, w560940890 (tunnel ways) | none vs deck about 7.3 m above road | 68 m wide deck with lawns, trees, ribbed planter walls, brick paving |
| North Avenue Bridge (Paul V. Liles Jr.) | w38976991, w924968760, w924968756, w1450813233 | none vs deck about 6.9 m above SB road | Dark steel girders, chain-link fence, signs, split-level road below |
| Anderson's Olympic Torch Tower | w234942615, w1344397467 | 37.5 vs about 36.6 | White lattice tower with rings and a gold flame on the east rim |
| Third Street pedestrian tunnel | w144417823 | n/a | Footway under the Connector at z about 80 |
