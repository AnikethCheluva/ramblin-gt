# GT Simulator — design

A walkable, 1:1, stylised Georgia Tech in the browser (three.js). Unofficial fan project: not affiliated with or
endorsed by the Georgia Institute of Technology. No official seals or logos.

Every phase checks against this file.

## The answers (verbatim)

1. **Campus:** Georgia Institute of Technology, Atlanta.
2. **Most important places, in the user's order:**
   "tech tower, CULC, coda building in midtown, the new george and scheller tower. crossland tower and Price gilbert
   library. the student center, the campinile, the new building that houses the rambling wreck, tech green, CRC,
   stamps field, kalus building, the ECE building, the bobby dodd statdium. i want tech square modeled as well"
   Also: "add the midtown taco bell", "add frat row and all the frats", "add nav dining hall brittan and willage".
3. **Look and feel:** "i want it to look and feel just like the georgia tech campus, make it very techy and i want
   the whole game to have the colors and theme of georiga tech"
4. **What the player does:** "gt tradition, we have the ramblin wreck car so we shoudl be able to drive it and we
   also have buzz the mascot which we should be able to turn into, the buzz transformation shoudl have some cool
   features. add the midtown taco bell and add some gt traditions as well" and "add some tradition stuff like the
   nav vs willage fight, turn that into a game feature."
5. **Only at Georgia Tech:** the Ramblin' Wreck, Buzz, GT traditions, Nav vs Willage.
6. **Phones:** yes.
7. **Host:** Vercel.

## Reading of the answers

### The world: "just like the Georgia Tech campus"
- Real footprints, heights, rooflines, materials and trees, simplified into clean low-poly shapes. Never invent what
  can be measured or photographed.
- The historic Hill: deep red brick, limestone trim, pitched slate roofs. The modern campus: brick with large
  glass (CULC, Klaus), concrete from the 60s-70s. East of the Downtown Connector: Tech Square's brick-and-glass
  blocks, then the Midtown glass towers (CODA, Scheller Tower). Home Park and frat row: brick and painted houses
  with porches and columns.
- Atlanta light: a clear, warm Southern sky; big oaks and magnolias; red clay where the ground is bare.

### The game layer: "very techy", "the colors and theme of Georgia Tech"
- Everything that is not the campus itself (title, HUD, menus, minimap, prompts, effects) reads like an
  engineering instrument: navy glass panels, thin Tech Gold rules, monospaced numerals, live coordinate and
  clock readouts, honeycomb (yellow jacket) motifs, corner brackets. HUD scan lines only on HUD elements,
  never over the world.
- **Tech Scan:** a key toggles an AR overlay that labels the buildings in view with name and facts.
- Night belongs to GT too: deep navy sky, warm windows, the gold-lit TECH sign on Tech Tower.

### Palette — game layer (GT brand colours)
| Name | Hex | Use |
|---|---|---|
| Navy | `#003057` | panels, Nav team, night accents |
| Tech Gold | `#B3A369` | rules, frames, the Wreck, primary accent |
| Buzz Gold | `#EAAA00` | highlights, Buzz, Willage team |
| Tech Medium Gold | `#A4925A` | secondary accent |
| Tech Dark Gold | `#857437` | pressed states, shadows of gold |
| White | `#FFFFFF` | all text; hierarchy by opacity only |
| Gray Matter | `#54585A` | disabled |
| Pi Mile | `#D6DBD4` | light neutral |
| Diploma | `#F9F6E5` | warm paper |

### Palette — world (starting values; each landmark refines from its photos)
| Material | Hex |
|---|---|
| GT red brick | base `#7E3A2A`, wall `#9A4B36`, top `#A85A41` |
| Limestone / cast stone trim | `#D8CCAE` |
| Buff brick (newer buildings) | `#B98A62` |
| Window glass, day | `#3E4F5C` |
| Midtown curtain wall | `#6E8899` .. `#9DB2C0` |
| Concrete | `#B9B4A8` |
| Flat roof membrane | `#8F8E88` |
| Slate / pitched roof | `#4B5157` |
| Asphalt | `#4A4B4D` |
| Sidewalk concrete | `#C8C2B4` |
| Brick paving | `#9C5B45` |
| Lawn | `#6B9A45` |
| Artificial turf | `#3F8F3A` |
| Oak foliage | `#4F7A33` |
| Magnolia foliage | `#39582D` |
| Georgia red clay | `#A8553A` |
| Water | `#4C7F95` |

### Light and mood
- Real sun for Atlanta (lat 33.7747) on a fixed fall-semester date, 10 October (football season), Eastern Daylight
  Time. Sunrise about 07:45, sunset about 19:10.
- Default start 16:30, so the first walk is in warm late light. 1 game hour = 3 real minutes. Settings can pause
  the clock or set the hour.
- Two-tone light: shade keeps the surface hue (red brick stays red). Fog melts into the horizon colour.
- Mood: proud, busy, a bit nerdy; game-day energy near Bobby Dodd.

## Bounds and projection
- Origin (0, 0, 0): centre of Tech Green, LAT0 = 33.77466, LON0 = -84.39733. Ground there is y = 0.
- +x east, +z south, y up. KX = 111320 * cos(LAT0) metres per degree of longitude, KZ = 110574.
- Campus (OSM relation 3341535): S 33.7685, W -84.4074, N 33.7835, E -84.3858 (about 2.0 x 1.7 km).
- Core, everything detailed: S 33.7660, W -84.4100, N 33.7965, E -84.3830 (north to Atlantic Station).
- Outer, terrain plus large and tall buildings for the horizon (Midtown and Downtown skylines): 2.4 km each way (terrain reaches further east and north, to x 3680 and z −2720, for Piedmont Park, the BeltLine and Ansley)
  from the origin.

## Landmarks (each gets its own builder file in `src/landmarks/`)
1. Tech Tower (Lettie Pate Whitehead Evans Administration Building) with the TECH signs
2. Clough Undergraduate Learning Commons (CULC)
3. CODA (Tech Square, Midtown)
4. "the new george and scheller tower": Tech Square Phase III / Scheller Tower — identity to confirm in research
5. Crosland Tower and Price Gilbert Memorial Library
6. John Lewis Student Center
7. Kessler Campanile
8. The new home of the Ramblin' Wreck — identity to confirm in research
9. Tech Green
10. Campus Recreation Center (CRC)
11. Roe Stamps Field
12. Klaus Advanced Computing Building
13. "the ECE building" — Van Leer is assumed; confirm in research
14. Bobby Dodd Stadium
15. Tech Square (the district)
16. The Midtown Taco Bell
17. Frat row, every fraternity house, with Greek letters
18. North Avenue Dining Hall (Nav), Brittain Dining Hall, West Village (Willage)
19. Exhibition Hall ("the exhibiton center") and the plaza beside it "with the dunkin donuts and the jimmy johns" (The Pavilion, by the Instructional Center lawn)
20. Ferst Center for the Arts
21. McCamish Pavilion
22. Freshman Hill
23. The Downtown Connector: "make the highway recede downwards more" (a deeper trench with retaining walls)
24. Peters Parking Deck: "fix peters parking deck to have the basketball courts and pickleball courts on the top and you need to make peters more accurate"

Freshness (as of December 2026): places, names and facts follow the current campus, with one exception the user chose: Smith and Howell residence halls stay as they were before their 2026 renovation ("lets keep the dorms smith and howell pre construciotn"), with no fence or renovation fact.
Buildings under construction are shown as they will look when completed ("lets asume the new on campus apartment that is beign being built will look likw how it will look when its completed"): the new Baptist Collegiate Ministry building at 740 Techwood (opens Fall 2027) is modelled finished, from its renderings.

Deployment plan (the user's words): "deployment 1 add all the buildigns and stuff i told you and then deployment after taht will be the insides". Deployment 1 is every building and change asked for so far, plus the hive theme. Deployment 2 is "the insides of the major buildings". Deployment 3: "also deploy 3 will be to make it multiplayer". The user's collaborator owns deployment 3 ("lets leave deployment 3 to him"); this build only keeps the code easy to extend for it. The site is static on Vercel, so multiplayer needs a realtime service.

## Signature mechanics
1. **Drive the Ramblin' Wreck** (1930 Ford Model A, old gold and white) from its home. Klaxon horn.
2. **Become Buzz.** A transformation sequence (honeycomb shell, gold burst), flight with banking and a gold
   contrail, a stinger dive-dash, a swarm of small jackets that follows, landing on any roof.
3. **Nav vs Willage: Dining Wars.** Pick a side at North Avenue Dining Hall (Nav, navy) or West Village (Willage,
   gold). Capture campus zones by standing in them while rival students take them back. Throw food at rivals.
   Brittain is neutral ground with supplies. The side that holds the most zones when the round ends wins.
4. **Traditions.** Steal the T from Tech Tower (as Buzz) and get it home; the steam whistle five minutes before the
   hour; the Freshman Cake Race (timed run); the Mini 500 (trike race at Peters Parking Deck); the RAT cap in the
   character editor; George P. Burdell's hidden signatures; Sideways' grave beside Tech Tower.
5. **Taco Bell**: a late-night taco gives a short speed boost.

## Devices
Desktop (keyboard and mouse, pointer lock) and phones (left stick, drag to look, big buttons, safe areas).
Low / Medium / High plus Auto quality.

## Host
Vercel, static. Ask the user before every deploy.

## Credits
- Map data (c) OpenStreetMap contributors, ODbL. The baked `data/world.json` is a derivative database under ODbL.
- Elevation: USGS 3DEP bare-earth DEM (1 m lidar, 2019), via The National Map 3DEPElevation ImageServer (public domain).
- Aircraft positions: adsb.lol (ODbL 1.0), shown in the game while live data is on screen.
- Fonts and sounds: OFL / CC0 or synthesised in code.
