# Buzz and GT traditions: research notes

Reference research for DESIGN.md mechanic 2 ("Become Buzz"), mechanic 3 ("Nav vs Willage: Dining Wars") and
mechanic 4 ("Traditions"). Researched 2 December 2026. Facts and design hooks only, no code.

Conventions used in this file:

- Local metres follow DESIGN.md: `x = (lon + 84.39733) * 92530.6` (+x east), `z = -(lat - 33.77466) * 110574` (+z
  south). The origin is the centre of Tech Green.
- Ground heights come from the AWS terrarium tiles in `data/raw/tiles` (zoom 15). The ground at the origin reads
  284.1 m, so `y = elevation - 284.1`. Expect about ±1 m of error.
- Footprints and points come from `data/raw/osm_core.json` (OpenStreetMap). Each one carries its OSM id.
- Photos are not in the project. They are in
  `REFS = /private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/buzz_traditions/`
  with one crop sheet in `REFS/crops/`. 39 photos were opened and viewed, plus the crop sheet. Each one is listed under
  "Photos viewed" (sections 1.15 and 2.12).
- Hex values were picked by eye from sunlit areas, pushed slightly cleaner and more saturated than the photo. Where
  a photo was not sunlit, the line says so.
- "Inferred" marks anything with no photo or source behind it.
- Song lyrics are not reproduced. Fight songs are named only.

---

## Summary for the lead

1. **Buzz is a GT trademark, and GT controls images of the costume.** GT's brand guide says: "Illustrations of the physical, costumed
   Buzz mascot are not approved for use." Approved alternative versions may not change his silhouette, cover his
   eyes or change his smile. The game therefore needs an original yellow jacket that is clearly not the costume.
   Section 1.14 gives a design brief for one. Whether to call it "Buzz" in the interface is an open question.
2. **The costume in one line:** a huge gold fur egg-shaped head tilted forward, two black antennae, a boxy black
   sleeveless jersey, gold fur arms, white gloves, small white wings on the back, a fat black-and-gold striped
   abdomen that hangs behind thin black legs, and black shoes with white soles.
3. **Palette drift.** DESIGN.md uses the older GT values Navy `#003057` and Tech Gold `#B3A369`. The 2026 brand
   guide lists Navy `#051E39`, Gold `#B39051` and Dark Gold `#8F713D`. Buzz Gold `#EAAA00` has not changed, and it
   matches the costume's gold fur closely.
4. **Nav vs Willage geography.** The halls are 1.56 km apart. Brittain is only 153 m from Nav, on East Campus, so a
   "neutral" Brittain sits in Nav's backyard. The true midpoint is by Bunger-Henry, about 90 m north-west of Tech
   Green. Section 2.1 proposes a symmetric zone layout.
5. **Brittain reopened on 17 August 2026** after two years of renovation. It has no fryers and is open Monday to
   Friday, 11:00 to 23:00. Nav and Willage are open daily, 07:00 to 23:00.
6. **The steam whistle is on the Holland Building** (the power plant, "Holland (Whistle)" in OSM), about 90 m north
   of Tech Tower. It blew at five to the hour until 2017. It now follows the class schedule. A CC0 recording on
   Commons gives three tones at about 440, 572 and 765 Hz (section 2.2).
7. **Cake Race 2025 route** is all on real, mapped streets: Fowler, 4th, Techwood, Bobby Dodd Way up "Freshman Hill"
   (about 18.6 m of climb in 243 m), then Cherry Street to Harrison Square. It measures about 1.0 km from the
   Fowler and 6th corral. The official length is half a mile.
8. **Mini 500 loop** around Peters Parking Deck measures about 610 m. The race is 8 laps with front-wheel reversals in
   the pits.
9. **Stealing the T and Sideways' grave** are already covered in `research/tech_tower.md`. They are only
   cross-referenced here.
10. **Frat row overlap.** The Cake Race passes fraternity houses (seniors cheer from the porches). The Mini 500 grew
    out of fraternity pledge trike rides. The frat row research should share these streets.

---

## 1. Buzz

### 1.1 Who Buzz is

- **Name and origin.** Tech teams have been the Yellow Jackets since 1905, when coach John Heisman asked for the
  name. Atlanta newspapers soon drew a yellow jacket stinging Tech's opponents (GT Alumni).
- **First costumes.** Judi McNair, a Reck Club member, made a homemade costume in 1972 (traditions site, athletics
  site). In 1980 Reck Club got an SGA grant for a custom costume. The traditions site lists it as black and yellow
  fur, white gloves, black tights and Converse high-tops.
- **Official debut.** Richie Bland (Physics 1981) ran onto the field in the costume at halftime against Florida in
  1980. The first costume had a bright yellow foam head, a chest piece and a two-inch rubber tail, about 25 lb in
  all. It no longer exists (GT Alumni).
- **Costume maker.** Kathy Spetz, "Buzz Mama", has made about 11 costumes since 1984. She uses reticulated
  polyurethane foam. She once changed the wings to look more like the logo (GT News).
- **Brand link.** The brand guide says Buzz began as a costume, the logo was drawn from the costume, and the costume
  was later updated to match the logo.
- **Shoes.** Converse (Chuck Taylor) high-tops until 2018. When Adidas became Tech's apparel provider in 2018, Buzz
  switched to custom Adidas shoes (GT Alumni).
- **Performers.** Several students share the role. Each keeps the identity secret until graduation. Wikipedia
  gives the performer height as about 1.63 m (5 ft 4 in). Inside the suit the temperature goes above 100 °F
  (GT Alumni).
- **Commencement.** A costumed Buzz carries each graduating Buzz across the stage. This is how their identity is
  revealed (GT Alumni).
- **Honours.** NCA national mascot titles in 2000, 2001, 2023, 2025 and 2026 (athletics site). GT Alumni also lists
  2005 and 2006 among the honours.
- **Workload.** More than 400 appearances a year (athletics site).

### 1.2 What the game may borrow

- **Not allowed (GT brand guide, spirit marks page):**
  - any illustration of the costumed Buzz
  - the Buzz logo (spirit mark)
  - the GT interlock on the jersey
  - vintage marks
- **Allowed by the rules for approved alternatives, and a useful test for an original design:** keep the eyes
  visible and do not copy the silhouette, the smile or the teeth. An original character should differ from the
  costume in at least head shape, eyes and chest emblem.
- **Safe to borrow (general insect anatomy and public behaviour, not artwork):**
  - yellow and black banding
  - a stinger
  - antennae and wings
  - white gloves
  - the energy and the mischief described in 1.13
- **AGENTS.md** already requires that the project stays unofficial, with no GT seal or logos.

### 1.3 Silhouette and proportions

Measured on two front views (b05, the 2016 costume, and b11, the current costume) and one side view (b10).

| Measure | b05 (2016) | b11 (current) | Suggested for the game |
|---|---|---|---|
| Head height ÷ total height (head top to sole, without antennae) | 0.30 | 0.24 | 0.27 |
| Head width ÷ jersey width | 0.75 | 0.79 | 0.77 |
| Jersey hem, measured down from the head top ÷ height | about 0.43 | about 0.48 | 0.46 |
| Abdomen tip above the ground ÷ height | about 0.17 | about 0.19 | 0.18 (mid-calf) |
| Crotch above the ground ÷ height (hidden by black fur, so ±0.03) | about 0.49 | about 0.44 | 0.47 |

Suggested sizes for a 1.85 m model. The costume head adds about 0.2 m to a 1.63 m performer (inferred).

- **Head:** 0.50 m tall, 0.40 m wide, about 0.48 m deep. Its long axis tilts forward 20–30° in profile (b10).
- **Chin:** the point overlaps the top of the jersey by about 0.1 m (b05, b11).
- **Jersey:** about 0.52 m wide, with the hem about 1.0 m above the ground.
- **Arms:** fur sleeves reaching the wrist. The hands hang at about mid-thigh (inferred).
- **Abdomen:** about 0.6 to 0.7 m long and 0.33 m thick at its widest, about 1.2 times the head height in length
  (b10). It hangs from the back of the waist. The tip ends about 0.33 m above the ground.
- **Legs:** thin compared with the head and torso. This contrast drives the whole silhouette.
- **Shoes:** chunky, about 0.30 m long and 0.12 m tall (inferred).

### 1.4 Head

- **Front view:** an inverted egg or teardrop. It has a broad round dome on top, then tapers to a rounded point at
  the chin (b05, b11).
- **Side view (b10):** a long bean shape tipped forward. The back of the dome is fullest. The "snout" end points down
  and forward over the chest.
- **Surface:** gold plush fur, slightly shaggy, with soft highlights (b14, b15). There is no mouth, nose or teeth on
  either costume era seen.
- **1986 head (b13):** different, with black ring eyes and angry brows. Do not use it as a reference for the current
  look.

### 1.5 Eyes

Two eras.

- **About 2005 to 2019 (b01, b05, b09, b10, b14):**
  - clear plastic bubble domes, one on each upper side of the head
  - each about 0.25 to 0.3 of the head width across
  - silver-grey inside with a dark central pupil, like an old car headlamp
  - the eyes protrude as half-spheres and show strong specular highlights in sun
- **Current (b11, brand guide, 2026):**
  - large black glossy ovals, set wider and further forward
  - each about 0.3 of the head width, with white specular highlights
  - the brand guide says the costume was updated to match the logo, and these eyes are part of that update

### 1.6 Antennae

- **2005–2019:** thin black wire about 1 cm thick and about 0.3 m long. They rise from the top-front of the head and
  arc forward and outward. In profile they curve down in front of the eyes (b05, b10, b14, b15).
- **Current (b11):** thicker padded black tubes, about 3 cm across (inferred). They are mounted at the top corners of
  the head and curve up, out and then down in a C shape, with rounded tips. They barely rise above the head top.

### 1.7 Wings

- Two small white wings sit on the upper back, at the shoulder blades (b01, b04, b09, b10, b15).
- Each wing is made of two rounded lobes that overlap: a larger upper lobe and a smaller lower one. Grey seam
  lines between them read as veins (b09).
- The material is padded white satin with a soft sheen (b15).
- Each wing is about 0.35 m long and 0.15 m wide on the suggested 1.85 m model (scaled from b09 and b10). They are
  angled up and back.
- The wings are far too small to fly with. This is the joke the game can play with when it gives flight.

### 1.8 Jersey, arms and gloves

- **Jersey:** black, sleeveless, boxy, cut straight at the hip. It has a large gold GT interlock with a white
  outline on the chest. That interlock must not be copied (b05, b09, b11).
- **Arms:** gold fur sleeves to the wrist (b05, b10, b11).
- **Gloves:** white, cartoon style, with five fingers (b11). Some years use long gauntlets that reach mid-forearm
  (b05, b09).

### 1.9 Abdomen and stinger

- **Shape:** a large stuffed tapered cone, attached at the back of the waist. It hangs behind the legs to about
  mid-calf (b05, b11).
- **Bands, from the waist down:**
  1. black, the longest band, merging with the black fur "shorts"
  2. gold
  3. black
  4. gold
  5. a black pointed tip, which is the stinger (b09, b10, b11)
- **Movement:**
  - it flops and trails behind when running (b03)
  - it sticks straight back in a lunge (b10)
  - it lies along the back in the "flying" pose (b04)
  - the athletics site names a "signature stinger shake"

### 1.10 Legs and shoes

- **Legs:** black opaque tights (b05, b10, b11).
- **Shoes up to 2018:** black canvas high-tops with white toe caps, white soles and white laces (b03, b05, b10).
- **Shoes from 2018:** black running shoes with white stripes and white soles (b11).
- **For the game:** a generic black high-top with a white sole and toe cap. Use no stripes, no star patch and no
  other brand marks.

### 1.11 Colours

| Part | base | main | top | Evidence |
|---|---|---|---|---|
| Gold fur (head, arms, abdomen bands) | `#C9730A` | `#F4A90C` | `#FFC531` | b14, b15 and b09 sunlit. Samples: b14 head q50 `#CC6A0C`, q85 `#FBC42A`; b15 head q85 `#FDA90E`; b11 studio head `#FDA803` |
| Sleeve fur, if a separate value is wanted | `#D99A0A` (inferred) | `#FABC12` | `#FFD04A` (inferred) | b11 sleeve (studio light, not sun) |
| Black fur (waist, abdomen bands, tip) | `#0B0A09` (inferred) | `#141210` | `#2A2622` (inferred sheen) | b09, b10 |
| Jersey | `#0E1013` (inferred) | `#16191D` | `#2A2F35` (inferred) | b09, b11, b15. Reads slightly cool. A navy jersey `#0B1E33` would tie to the game's Navy (inferred choice) |
| Gloves | `#CFCFCA` (inferred) | `#F4F4F2` | `#FFFFFF` | b09, b05 |
| Wings (satin) | `#C9CBD6` (inferred) | `#F1F2F2` | `#FFFFFF` | b15, b09. Seams `#AAACC0` |
| Bubble eye (older) | `#6F767B` (inferred) | `#9EA4A8` | `#E8ECEE` (inferred) | b09, b14. Pupil `#2A2A2A` |
| Black eye (current) | | `#111418` | highlight `#FFFFFF` | b11 |
| Antennae | | `#111111` | | b11, b14 |
| Tights | | `#121212` (inferred) | | |
| Shoes | | `#1A1A1A` | sole and toe cap `#F2F2F0` | b05, b11 |

Notes:

- The head fur reads more orange than the sleeves in older photos (b14 q50 `#CC6A0C` against b11 sleeve `#FABC12`).
  Use one gold for both unless the extra contrast is wanted.
- The fur main `#F4A90C` is very close to Buzz Gold `#EAAA00` in DESIGN.md. Using Buzz Gold for the fur keeps the
  palette tight.

### 1.12 Signature poses and moves

Each move lists its evidence and a game use. The game uses are suggestions.

| Move | Evidence | Game use |
|---|---|---|
| Double point: both index fingers aimed, at the chest or at a fan | b01, b11 | Idle flourish or "look at me" emote |
| Salute | b02 | Greeting emote |
| Run with the abdomen bouncing behind | b03 | Ground run cycle in Buzz form |
| "Superman" flying pose: prone, arms forward, abdomen lying along the back | b04 (on a swivel chair) | Flight pose |
| Push-ups after every Tech score, sometimes on a board the cheerleaders lift | b09, Wikipedia | Celebration after a trick or a capture, one push-up per point |
| Deep side lunge with the abdomen thrust back | b10 | Wind-up for the stinger dive-dash |
| Dancing on a dugout roof | b06–b08 | Dance emote on any roof after landing |
| Prop gag: a cheer megaphone worn as a hat | b05 | Mischief: steal an NPC's hat (see 1.13) |
| "Bite": pretending to eat a fan's head | b14 | Comic NPC interaction |
| Riding on the roof of the Reck | b13 (1986) | Easter egg: Buzz can ride on the Wreck's roof |
| Buzz Flip: a front flip before games (Wikipedia calls it a suicide flip) | athletics site, Wikipedia | The final beat of the transformation |
| Stinger shake | athletics site | Taunt emote: the abdomen wiggles |
| Conducting the band at the three-quarter mark of games | athletics site, Wikipedia | Emote near the band |
| Crowd-surfing, scaling stadium walls, sneaking snacks | athletics site, Wikipedia | Wall-climb ability. Snack-steal gag at food stands |
| Parachuting onto Grant Field; rappelling down a 40-storey Midtown building (14 June 2008) | Wikipedia, GT News | Landing on any roof. A rappel or slow-fall descent from Midtown towers |

### 1.13 Rules of character

GT Alumni lists five "mascot maxims". They translate directly into animation and behaviour rules:

1. Always black high-tops and white gloves. In the game, keep dark shoes and white gloves in every skin.
2. Never stands still. When paused he taps a foot or moves his hands. In the game, the Buzz idle animation must
   always move. No frozen T-pose and no still idle.
3. Mischievous: he messes with fans, steals hats or sunglasses, and takes selfies on other people's phones. In the
   game, add a "swipe a hat" interaction with NPCs and a selfie photo-mode pose.
4. A secret identity. In the game, hide the player during the change, which the honeycomb shell in DESIGN.md already
   does.
5. Never in two places at once. In the game, allow only one Buzz in the world. The "swarm of small jackets" in
   DESIGN.md should be small generic jackets, not little copies of Buzz.

### 1.14 Suggestions for an original game jacket

These are suggestions for the builder, not research findings.

- **Keep (generic insect and spirit cues):**
  - gold and black banding
  - big head, thin legs and a fat striped abdomen
  - white gloves and small white wings
  - dark high-tops
- **Change, so the character is clearly not the costume:**
  - **Eyes.** Use faceted hexagonal compound eyes with a navy-to-black gradient and a thin gold rim. They fit the
    "very techy" brief and the honeycomb theme. Neither costume era has them.
  - **Head.** Make it a rounder, wider dome with a blunt jaw, instead of the pointed teardrop chin.
  - **Chest.** Use a plain navy jersey with an original emblem, such as a single gold hexagon or a jersey number.
    Never use an interlock or letters.
  - **Antennae.** Use straight thin rods ending in small glowing gold beads, a "sensor" look.
  - **Stinger.** Give the tip a soft gold glow that brightens during the dive-dash.
- **Transformation:**
  - the honeycomb shell closes over the player (the secret identity)
  - a gold burst, then a front flip (the Buzz Flip) to land in jacket form
- **Flight:**
  - the wings blur at high frequency while the body holds the "superman" pose
  - the abdomen trails behind
  - landing ends in a stinger shake or a quick dance
- **Sound:** wing buzz, synthesised. Do not use recorded crowd chants.
- **Name:** see open question 1.

### 1.15 Photos viewed (Buzz)

All are in `REFS`. Commons files were fetched as 1280 px thumbnails through the Commons imageinfo API.

- `b01_commons_buzz_2005.jpg`
  - Source: https://commons.wikimedia.org/wiki/File:Georgia_Tech_mascot_Buzz.jpg
  - Showed: back three-quarter view with a bubble eye, a white wing and the striped abdomen.
  - Changed: confirmed the wing position on the shoulder blades.
- `b02_commons_buzz_bc_2019.jpg`
  - Source: https://commons.wikimedia.org/wiki/File:Buzz_(mascot),_GT_vs_BC_basketball_March_3,_2019.jpg
  - Showed: a full-body salute next to cheerleaders.
  - Changed: gave the scale against people, with the head top well above their heads.
- `b03_commons_buzz_court_2016.jpg`
  - Source: https://commons.wikimedia.org/wiki/File:GT_vs_NC_A%26T_basketball_Dec_2016_-_Buzz_on_court.jpg
  - Showed: a running pose with the abdomen flopping behind, and black high-tops with white toe caps.
- `b04_commons_buzz_chair_2016.jpg`
  - Source: https://commons.wikimedia.org/wiki/File:GT_vs_NC_A%26T_basketball_Dec_2016_-_Buzz_on_swivel_chair.jpg
  - Showed: the "superman" pose, prone on a swivel chair, with the wing and abdomen side-on.
  - Changed: became the flight pose.
- `b05_commons_buzz_cone_2016.jpg`
  - Source: https://commons.wikimedia.org/wiki/File:GT_vs_NC_A%26T_basketball_Dec_2016_-_Buzz_wearing_cone.jpg
  - Showed: a front view wearing a gold megaphone as a hat. It shows the bubble eyes, the thin wire antennae, long
    white gloves, the jersey, the abdomen to mid-calf, and Converse-style shoes.
  - Changed: the main source for the proportions in 1.3.
- `b06_commons_buzz_dugout1.jpg`, `b07_commons_buzz_dugout3.jpg`, `b08_commons_buzz_dugout5.jpg`
  - Source: https://commons.wikimedia.org/wiki/File:May_2017_GT_vs._UGA_baseball_-_Buzz_dancing_on_dugout_1.jpg
    (and `_3`, `_5`)
  - Showed: dancing on a dugout roof at a baseball game.
  - Changed: added the roof dance emote.
- `b09_commons_buzz_pushups_2006.jpg`
  - Source: https://commons.wikimedia.org/wiki/File:Buzz_football_pushups.jpg
  - Showed: push-ups in full sun on a board held by cheerleaders. Both wings show two lobes, and the stinger tip
    is visible.
  - Changed: the main sunlit colour source and the source for the wing lobes.
- `b10_commons_georgiatechbuzz.jpg`
  - Source: https://commons.wikimedia.org/wiki/File:GeorgiaTechBuzz.jpg
  - Showed: a side lunge indoors with the head profile, a bubble eye, the wire antennae curving in front, the wings
    and all the abdomen bands.
  - Changed: gave the head tilt and the abdomen size.
- `b11_brand_buzz_mascot.png`
  - Source: https://brand.gatech.edu/sites/default/files/inline-images/EX-Buzz-Mascot.png
  - Showed: the current costume in a studio, pointing at the chest. It has black glossy eyes, padded C-shaped
    antennae, and black runners with white stripes and soles.
  - Changed: added the second era to 1.5 and 1.6, and gave the second set of proportions.
- `b12_gtalumni_buzz_crowd.png`
  - Source: https://www.gtalumni.org/web-images/stories-and-traditions-images/0241067-P11-175.png
  - Showed: Buzz in front of a gold-shirted student crowd (the Swarm).
- `b13_gtalumni_buzz_1986_wreck.jpg`
  - Source: https://www.gtalumni.org/web-images/stories-and-traditions-images/1986buzzonwreck.jpg
  - Showed: in 1986, Buzz riding on the roof of the Reck. The older head has black ring eyes and angry brows.
  - Changed: added the Reck-roof easter egg and the era note in 1.4.
- `b14_trad_buzz_hungry.jpg`
  - Source: https://traditions.gatech.edu/images/buzz_hungry.jpg
  - Showed: the "bite" gag on a fan's head. Sunlit fur, a bubble eye and wire antennae.
  - Changed: a head colour source.
- `b15_trad_buzz_mantle.jpg`
  - Source: https://traditions.gatech.edu/images/mantle-buzz.jpg
  - Showed: the back of the head, the jersey and the satin wings, sunlit, facing the stadium field.
  - Changed: the wing material and the back-of-head shape.
- `crops/buzz_color_sheet.jpg`: my own contact sheet of crops from b09, b14, b15 and b11, used to check the hex values
  by eye.

### 1.16 Inferred (Buzz)

- The 1.85 m total height and every size given in metres. They are scaled from photo proportions and the 1.63 m
  performer height.
- The base and top colours marked "inferred" in 1.11.
- The suggested 0.27 head ratio, which is a compromise between the two eras.
- The antenna thickness of the current costume.
- Everything in 1.14.

---

## 2. Traditions

| # | Tradition | Where | x, z | One-line game activity |
|---|---|---|---|---|
| 2.1 | Nav vs Willage | North Avenue Dining Hall and West Village Dining Commons | (563, 397) and (-698, -517) | Dining Wars zone capture |
| 2.2 | Steam whistle | Holland Building roof | (253, 151) | World event and "late for class" sprint |
| 2.3 | Freshman Cake Race | Fowler & 6th to Harrison Square | (342, -385) to (189, 209) | Timed pre-dawn run up Freshman Hill |
| 2.4 | Mini 500 | Around Peters Parking Deck | start (333, 83) | Trike race with pit stops |
| 2.5 | Ramblin' Wreck Parade | McCamish Pavilion along Fowler to Ferst Drive | (346, -660) to (342, -251) | Lead the parade in the Wreck |
| 2.6 | Ramblin' Reck Club and the Reck | Reck Garage | (-60, 133) | Traditions checklist (the "T-Book") |
| 2.7 | RAT caps | Character editor (no fixed place) | | Fill in your own cap |
| 2.8 | George P. Burdell | Everywhere | | Hidden signatures |
| 2.9 | To Hell With Georgia | Bobby Dodd Stadium, and anywhere | (426, 260) | Call-and-response chant |
| 2.10 | Game day: Goldfellas, the Swarm, the bob, The Horse | Howey to Techwood & Bobby Dodd Way to the stadium | (-102, -306) to (495, 83) | March, chant and run |
| 2.11 | Stealing the T; Sideways' grave | Tech Tower | see tech_tower.md | Already specified |

### 2.1 Nav vs Willage

**What.** Students joke about a rivalry between East Campus, fed by North Avenue Dining Hall ("Nav"), and West
Campus, fed by West Village ("Willage"). It is a meme rivalry, not an organised event. GT Housing itself asked
students why they say "West is best" or "at least I'm on East".

**Where.**

| Place | OSM | lat, lon | x, z | Footprint (x by z) | Ground y |
|---|---|---|---|---|---|
| North Avenue Dining Hall | relation/4041026 (building 191A) | 33.771070, -84.391247 | 562.9, 397.0 | x 525.0–592.7, z 386.7–413.6 | +9.9 |
| West Village Dining Commons | way/516716115 (3 levels, food court) | 33.779338, -84.404878 | -698.4, -517.2 | x -715.1 to -676.3, z -541.2 to -493.0 | +5.5 |
| West Village, joined 2-level part | way/516716114 | 33.779167, -84.404464 | -660.1, -498.3 | x -674.4 to -644.5, z -509.0 to -491.4 | |
| Brittain Dining Hall | way/42706747 (building 12) | 33.772456, -84.391309 | 557.1, 243.7 | x 541.1–575.6, z 222.0–267.6 | +5.7 |
| Brittain Lawn (west of the hall) | way/534319201 | 33.772521, -84.391683 | 522.5, 236.5 | x 504.4–542.2, z 220.5–267.8 | |

Distances, straight line:

- Nav to Willage: 1,558 m.
- Nav to Brittain: 153 m.
- Brittain to Willage: 1,468 m.
- The exact Nav–Willage midpoint is (-68, -60), at 33.775203, -84.398065, ground y +1.6. That is between
  Bunger-Henry (51 m away) and Van Leer (81 m away), and 90 m from the Tech Green centroid.

**Facts that can shape the feature.**

- **Housing slogans.** GT Housing's video asked why students say "West is best" or "at least I'm on East". The page
  advertises an information session on "Wednesday, June 9", which suggests 2021 (inferred).
- **Meme account.** A student satire account started in February 2025 as "Willagebarstool". Its early posts were
  Willage memes poking fun at North Avenue. Two months later a "Navbarstool" account asked it to change its name, and
  it became @onlywillage. By September 2025 it had more than 6,000 followers and 2.6 million views a month
  (Technique, 26 Sep 2025). The game should not name real accounts or students.
- **Brittain closure.** Brittain closed indefinitely in August 2024, first announced for one academic year; it stayed
  closed for two. Nav then ran 24 hours a day, Monday to Thursday, and added 150 seats. Brittain staff moved to Nav and West Village (Technique, 17 Aug 2024).
- **Brittain reopening.** Brittain reopened on 17 August 2026 after a two-year renovation that kept its 1928
  Collegiate Gothic dining room. It has seven stations and no fryer: fries are baked. It is open Monday to Friday,
  11:00 to 23:00, with no breakfast and no weekends. Nav and West Village are back to 07:00 to 23:00 daily
  (Technique, 8 Sep 2026).
- **North Ave housing.** The North Avenue Apartments alone house about 2,000 students who depend on Nav
  (Technique, 24 Aug 2026).

**Game activity (suggestions).**

- **Teams.** Nav is navy and Willage is gold, as in DESIGN.md. Team chants are the two housing slogans.
- **Neutral ground.** Brittain is 153 m from Nav, so a neutral Brittain favours Nav. Three options:
  - **(a)** Put the neutral supply depot at the true midpoint by Bunger-Henry, or on Tech Green. Brittain then
    becomes an East-side bonus supply.
  - **(b)** Keep Brittain neutral but give Willage a mirror supply at the same distance from its base.
  - **(c)** Keep Brittain neutral and make it open only Monday to Friday, 11:00 to 23:00 on the game clock, which
    matches real life.

  Note: if the game's fixed date is 10 October 2026, that day is a Saturday, and the real Brittain is closed on
  Saturdays.
- **A symmetric five-zone layout from real places.** Distances are from each team's hall.

  | Zone | x, z | Distance from its base |
  |---|---|---|
  | East home: Brittain Lawn | (522, 237) | 165 m from Nav |
  | East middle: Harrison Square | (189, 209) | 419 m from Nav |
  | Centre: midpoint by Bunger-Henry, or Tech Green | (-68, -60), or (8, -11) for Tech Green | 779 m from each hall (Tech Green: 689 m from Nav, 869 m from Willage) |
  | West middle: Campus Recreation Center forecourt | (-621, -111) | 413 m from Willage |
  | West home: Burger Bowl Field | (-522, -411) | 205 m from Willage |

  Coordinates are OSM centroids. The zone circles themselves are inferred.
- **Round length.** Run a round from one steam whistle to the next (section 2.2). At 1 game hour = 3 real minutes,
  that is a 3-minute round.
- **Thrown food.** Keep it generic and friendly. No menus were researched. A "baked, not fried" joke fits Brittain.
- **Travel.** Bases 1.56 km apart are far on foot. Allow the Wreck or Buzz flight as fast travel between zones.

### 2.2 The steam whistle

**What.** A steam whistle on the power plant has marked the end of classes since the 1890s. It is the sound of
campus and a favourite prank target. It has been stolen at least seven times and is now caged, built by GTRI in
2004, and released by an atomic-clock computer. It also sounds for Tech touchdowns: a recording plays in the stadium
(GT Alumni).

**Where.**

- **Holland Building** (way/42706690, building 26, short name "Holland (Whistle)"): centroid 33.773298, -84.394590,
  so x 253.5, z 150.6. Footprint x 225.0–282.0, z 139.7–171.7. Ground y +10.0.
- **Holland Plant Cooling Tower** chimney: node/3761375472 at 33.773183, -84.394728, so x 240.8, z 163.4.
- **The Aaron S. French Building** (way/42706702, x 250.4, z 183.9, footprint z 176.5–202.7) is directly south.
  GT News photographed the whistle and its plume from a French window. The L. W. Chapin Building (way/42830641,
  x 200.7, z 147.4) is to the west. Tech Tower is about 90 m south (x 244.9, z 242.6).
- **Exact roof position:** not found. Most likely on the south part of the Holland roof, where French windows look
  at it, around x 250, z 160–170 (inferred).

**History, for flavour text.**

- **Installation.** On the Shop Building around 1888 to 1896; sources disagree (GT Alumni, traditions site,
  GT News). It moved to the Holland Building in 1923.
- **Thefts:**
  - 1905, the first; it came back in 1949
  - 1963, by the "Magnificent Seven"
  - 1969
  - 1978
  - 1981, returned after a compromise that cut the blast from 10 seconds to 5 seconds
  - before President Clough's 1994 inauguration, when 10 blasts were planned; the stand-in made only an embarrassing
    rasp
  - 1997, found on Clough's lawn a day later
- **Comment.** A vice provost whose office overlooks it says the blast makes him stop thinking for about 15 seconds.
  He recommends watching on rainy or foggy days, when the steam plumes are biggest (GT News).

**Schedule.**

- **Before Fall 2017:** every weekday at five to the hour, 08:55 to 17:55 (Wikipedia, traditions site). DESIGN.md
  uses this rule.
- **Since 2017:** the schedule follows the class periods (GT News):

  | Days | Times |
  |---|---|
  | Mon, Wed | 08:50, 09:55, 11:00, 12:05, 13:10, 14:45, 16:15, 17:45 |
  | Tue, Thu | 09:15, 10:45, 13:15, 14:45, 16:15, 17:45 |
  | Fri | 08:50, 09:55, 11:00, 12:05, 13:10, 14:45 |

**Look** (w06, sunlit, 2016).

- **Standpipe:** a vertical silver pipe on tripod-like diagonal braces. Its lower part has a perforated sleeve with
  diamond-shaped holes.
- **Collar:** a beaded ring.
- **Cage:** a cylinder of about 10 to 12 vertical bars that encloses the whistle bell.
- **Finial:** a spike with two curled scroll hooks on top.
- **Ventilator:** a squat, round, louvred metal ventilator stands beside it.
- **Size (inferred):**
  - pipe about 0.15 to 0.2 m across
  - cage about 0.3 m wide and 0.9 m tall
  - whole mast about 2.5 to 3 m above the roof
  - ventilator about 1.2 m across
- **Colours** (sun on metal is partly blown out in the photo):
  - metal: base `#A8ABAE`, main `#D9DBDD`, top `#F2F3F4`
  - steam: base `#C9D1D8` on the shaded underside, main `#E2E6E9`, top `#F4F5F6`
- **Plume:** the steam comes out of the cage in a dense white plume that drifts sideways (w05, w06). It is several
  metres long, and longer on damp days (inferred from the GT News comment).
- **The 1981 stolen whistle** (w07, carried by students) was a tan-gold brass cylinder about 0.6 to 0.7 m long and
  about 15 cm across, narrower at the middle (inferred from the people holding it).

**Sound.**

- **Source:** Commons, File:Steam_Whistle_at_Georgia_Tech.ogg (CC0, 2024, recorded at a distance). I analysed it
  numerically and did not listen to it.
- **Tones:** three at once, at about 440, 572 and 765 Hz. Each has a 3rd harmonic at about 1,331, 1,716 and
  2,287 Hz. Odd harmonics suggest a three-chamber chime whistle (inferred). Musically, the three tones are near A4, a
  flat D5 and a flat G5 (inferred).
- **Onsets:** staggered, about 1 s apart: 440 Hz first, then 572 Hz, then 765 Hz.
- **Envelope:** rise about 0.75 s, a loud plateau of about 10 to 11 s in this recording, and decay about 1 to 1.5 s.
- **Pitch:** drifts slightly upward during the blast.
- **Spectral centroid:** about 1.08 kHz.
- **Synth recipe (suggestion):** three oscillators, each with a weaker 3rd harmonic, the staggered onsets above, and
  band-limited noise for the steam hiss. Use 5 s for a class change, matching the 1981 compromise, and about 10 s
  for touchdowns and special events.

**Game activity (suggestions).**

- **World event.** At each whistle time, play the blast and a steam plume from the Holland roof. NPC students then
  stream out of buildings and cross campus.
- **"Late for class" sprint.** When the whistle blows, a prompt names a nearby building. The player has 5 game
  minutes (15 real seconds) to reach it. The traditions site's motto for the whistle is about being late for class.
- **Round timer.** Dining Wars rounds run from whistle to whistle (2.1).
- **Weather photo moment.** In rain or fog, give the plume extra volume.
- **No whistle-theft mission.** Stealing the T already covers theft. The 1981 whistle could be a hidden collectible
  instead.

### 2.3 Freshman Cake Race

**What.** Since 1911 (cakes since 1913), first-year students run a pre-dawn race of about half a mile on Homecoming
Saturday. The winners get a cake and a medal and are honoured at halftime, and every finisher gets a cupcake.

**Route** (2025, Technique, 28 Oct 2025):

1. Corrals on Fowler Street at 6th Street; runners released in waves of about 200 from 06:30.
2. The Wreck leads the runners out, and the band plays the fight songs.
3. South on Fowler to 4th Street.
4. East on 4th to Techwood Drive.
5. South on Techwood.
6. West on Bobby Dodd Way up "Freshman Hill" toward Crosland Tower.
7. South on Cherry Street to finish in Harrison Square, with water and cupcakes.

Notes:

- The course changes often. In 2023 GT News described it as running from Fowler and 8th to Harrison Square. An older
  version (Wikipedia) ran from Russ Chandler Stadium (way/1353552290, x 216.6, z -344.7) to the top of Freshman Hill
  near Bobby Dodd.
- **2026 edition:** 24 October at 06:30 (Reck Club). Bibs are picked up at the Reck Garage with a BuzzCard. Chip
  timing is used.

**Computed route** (OSM nodes; straight lines between corners):

| Point | lat, lon | x, z | Distance | Ground y |
|---|---|---|---|---|
| Start corral, Fowler & 6th | 33.778142, -84.393634 | 342, -385 | 0 m | -7.6 |
| Fowler & 4th | 33.775926, -84.393645 | 341, -140 | 245 m | -8.3 |
| Techwood & 4th | 33.775311, -84.391980 | 495, -72 | 413 m | -2.1 |
| Bobby Dodd Way & Techwood (node/69199062) | 33.773908, -84.391985 | 494.6, 83.1 | 568 m | -3.7 |
| Bobby Dodd Way & Brittain Drive (low point) | 33.773982, -84.392859 | 413.7, 75.0 | 650 m | -5.5 |
| Bobby Dodd Way & Fowler (node/5674224731) | 33.773910, -84.393731 | 333.1, 82.9 | 731 m | -0.6 |
| Bobby Dodd Way & Cherry | 33.773918, -84.395482 | 171, 82 | 893 m | +13.1 |
| Harrison Square (way/545050636) | 33.772771, -84.395285 | 189.3, 208.9 | 1,018 m | +15.0 |

- **Freshman Hill** runs from the Brittain Drive low point to Cherry Street. It climbs 18.6 m in 243 m, an average of
  7.7%. The steepest stretch, Fowler to Cherry, is 8.5% (13.7 m in 162 m). Crosland Tower's core is just north of
  the top of the hill, at about x 183–217, z 34–68 (research/crosland_pg.md).
- **Harrison Square** is the lawn just north-west of Tech Tower, with a footprint of x 169–210, z 175–251.
- **Length mismatch.** The computed length from the 6th Street corral is about 1.0 km. The official length is about
  0.8 km.
  - The 2025 men's winner ran 2:42. Over 0.8 km that is about 5 m/s; over 1.0 km it is 6.3 m/s. Both are possible
    for a strong runner.
  - The real start line may be south of 6th (open question 5).

**Look** (c03–c06).

- Pre-dawn darkness, with crowd barricades and a corral at the start (c06).
- Mass starts under street lights (c03, 2011; c04, 1970s).
- The finish has brick paving, bibs and cupcakes (c05, 2023).
- In 1922 the cakes were large layered cakes held by the winners (c02).

**Game activity (suggestions).**

- **Timed run** along the real streets, with checkpoints at each corner in the table. The clock jumps to 06:30
  pre-dawn for the event. A crowd of 20 to 40 low-poly first-year runners starts in waves. The Wreck rolls ahead for
  the first stretch.
- **Medals:**
  - gold beats 2:42, the 2025 winning time, scaled to the game's sprint speed
  - silver and bronze are looser
  - every finisher gets a cupcake collectible
  - gold also gets a cake
- **Frat row tie-in.** Fraternity and sorority members cheer from their houses along the route (Technique 2025).
  NPCs on frat row porches can cheer as the player passes.
- **Stamina.** Freshman Hill should visibly slow the player, with a short stamina dip on the 8% stretch.

### 2.4 Mini 500

**What.** Since 1969, Reck Club has run a tricycle race around Peters Parking Deck at 17:00 on the Friday before
the Homecoming game (23 October in 2026). Teams of four riders race 8 laps, and the pit crew reverses the trike's front wheel during pit stops.

**Where.**

- **Peters Parking Deck:** way/42706659 (building 8), centroid 33.774926, -84.393546, so x 350.1, z -29.5. Footprint
  x 306.2–393.0, z -127.9 to 65.4. The footprint perimeter is 485 m.
- **Start, finish and check-in:** the corner of Fowler Street and Bobby Dodd Way, node/5674224731, at 33.773910,
  -84.393731 (x 333.1, z 82.9). Check-in is 16:00 to 16:30 at this corner. The pits line Fowler on the deck side
  (Reck Club).
- **Computed loop:** Fowler Street (west side), 4th Street (north), Brittain Drive (east; way/240798123 and
  way/9246477), then Bobby Dodd Way (south). Total about 610 m.

| Corner | x, z | Distance | Ground y |
|---|---|---|---|
| Fowler & Bobby Dodd Way (start) | 333.1, 82.9 | 0 m | -0.6 |
| Fowler, bending north-west | 294.3, -81.2 | 169 m | -4.3 |
| Fowler & 4th | 281.1, -134.7 | 224 m | -5.8 |
| 4th & Brittain Drive (low point) | 372, -134 | 315 m | -7.4 |
| Brittain Drive & Bobby Dodd Way | 413.7, 75.0 | 528 m | -5.5 |
| Back to the start | 333.1, 82.9 | 609 m | -0.6 |

- The Bobby Dodd Way leg climbs 4.9 m in 81 m (6%).
- Eight laps come to about 4.9 km. GT News (2023) says 3.2 miles (5.1 km), which fits.
- Direction of travel is not stated in any source found.

**Rules worth modelling** (Reck Club Mini 500 page and its rules document):

- **Teams:** 7 people, 4 racers who each ride 2 laps, plus 3 pit crew.
- **Pit stops:** the front wheel is reversed after laps 2, 4 and 6, with no power tools.
- **Trikes:**
  - the club supplies them
  - each must be painted; red trikes do not race (the reason is not stated; probably that the stock trikes are red,
    so red means unpainted, inferred)
  - one brace up to 2 ft long is allowed
  - seat height and wheel size must stay within 1 inch of stock
  - no motors; LEDs are allowed
- **Riding:**
  - riders must stay seated; the 4th warning means disqualification
  - no walking or running forward; to return to the pit, walk backward
  - the whole team may run alongside on the last lap
- **Scoring:** points for participating and for the top three, plus a "most spirited" award. About 70 teams in
  divisions: CPC, IFC, Clubs, Housing and Independent.
- **History:** the race grew out of 1960s fraternity pledges being made to ride trikes (traditions site).

**Look** (m01–m04).

- Tiny trikes with adult riders hunched over them (m01, 1970s, red trikes).
- A crash on a sloping street (m02).
- A 2017 start line: number plates on the trikes, and a start gantry (m03).
- 2023 team jerseys, and a trike decorated with a striped yellow jacket abdomen (m04).

**Game activity (suggestions).**

- **Race** the player's trike against 5 to 7 AI teams. Use 2 laps for a short version or 8 laps for the full race.
- **Pit stops** on the Fowler pit lane after laps 2, 4 and 6 (or once in the short version): a quick-time
  "flip the wheel" mini-game with no tools.
- **Penalties.** Standing up on the pedals counts as leaving the seat. Each time gives a warning, and the 4th means
  disqualification. Pedalling uphill on Bobby Dodd Way is the real test.
- **Customisation.** Paint the trike any colour except red. The bee-abdomen decoration from m04 can be an unlock.

### 2.5 Ramblin' Wreck Parade

**What.** Since 1932, on Homecoming Saturday morning, the Reck has led a parade of classic cars, machine-powered
"fixed body" floats and human-powered contraptions through campus. It grew out of races of old Fords from Atlanta to
Athens around 1930.

**Where.**

- **Start:** McCamish Pavilion, Alexander Memorial Coliseum (way/42726641), centroid 33.780688, -84.392769, so
  x 422.0, z -666.5. Its footprint is x 365.8–478.9, z -716.3 to -599.4. The parade lines up in the McCamish
  parking lot and enters Fowler at about x 346, z -660 (inferred).
- **Route:** south ("up") along Fowler Street (way/311764291 and others).
- **Finish:** across Ferst Drive at the Ferst and Fowler intersection, node/69168363, at 33.776929, -84.393635
  (x 341.9, z -250.9).
- **Length and grade:** about 410 m, nearly flat. The ground rises from y -8.5 to -7.1.
- **Time:** 08:30. In 2026 it was on 24 October, after the Cake Race and before the noon kickoff.

**Categories** (Reck Club):

- classic cars, more than 25 years old
- fixed bodies, machine-powered and at least 70% decorated
- contraptions, human-powered (since 1944); the student favourite

**Look.**

- **1969 (p01, overcast and rainy):** the Reck, a Model A Sport Coupe, in a bright cheddar gold with white fenders, a
  white top and gold spoke wheels. It carried a black door shield with white "GTA" letters, which was discarded in
  1973. No hex was taken because the photo is not sunlit.
- **Classic car entry (p03, sunlit):** a gold and black Model A roadster with orange spoke wheels and whitewall tyres.
  A gold 1970s Lincoln follows it. The page's alt text calls this photo a contraption, but it shows a classic car.
- **Float (p02).**

**Game activity (suggestions).**

- **Parade mode.** The player drives the Wreck at walking pace at the head of 10 to 15 low-poly floats and
  contraptions, from McCamish to Ferst.
- **Scoring:**
  - stay on the route and under the speed cap
  - sound the klaxon at crowd markers
  - an over-speed warning breaks the parade formation
- **Unlock.** Finishing unlocks a simple "build a contraption" choice of body and wheels for a later run.

### 2.6 Ramblin' Reck Club and the Reck

**What.** Ramblin' Reck Club (founded 1930 as the Yellow Jacket Club, about 55 members) keeps Tech's spirit
traditions. It runs the Homecoming events, T-Night, the T-Book and the Swarm, and it cares for the Ramblin' Reck, a
1930 Ford Model A Sport Coupe that one elected student Driver drives each year.

**Where.**

- **Reck Garage:** way/1280334945, centroid 33.773460, -84.397980, so x -60.1, z 132.6. Footprint x -66.5 to -50.5,
  z 128.8–138.4. Ground y +5.8.
- This is the "new building that houses the rambling wreck"; see research/student_center_campanile.md, section 5.

**Facts for flavour.**

- **Spelling.** Reck Club writes "Reck" for the car and "Wreck" for a student or the student body.
- **Purchase and debut.** Dean Dull bought the Model A for $1,000 on 26 May 1961. It first led the team onto Grant
  Field on 30 September 1961.
- **Paint.** The first paint was a cheddar-cheese gold. In 1973 it was repainted in a Lincoln gold that Bobby Dodd
  picked.
- **1963 prank.** Tennessee students painted it orange and tore the top.
- **2007 restoration.** After a trailer accident in 2007, it was rebuilt in 85 days. It got a white soft top and white
  vinyl seats stitched with 1952-style yellow jackets.
- **Firsts.** The first female Driver was elected in 1984. In 1990 the Reck went to Denver, its furthest trip.
- **Running boards.** Graduating seniors receive a running board.
- **Tradition Keepers.** This Reck Club and Alumni Association programme lists more than 60 traditions. Students
  submit photos of themselves doing each one. Prizes are a sticker, a lapel pin and a graduation medallion.

**Game activity (suggestions).**

- **Traditions menu as a T-Book.** Each activity in this file is a checklist entry. Completing them awards a sticker,
  a pin and a medallion, mirroring Tradition Keepers.
- **Reck Driver.** Starting the Wreck at the Reck Garage could show a short "Driver of the year" card. Use a generic
  name, never a real student.

### 2.7 RAT caps

**What.** From 1915, first-years ("RATs") had to wear a gold cap until Tech beat Georgia, or else until the end of
the year. Anyone caught without one got a "T-cut" haircut. Today every first-year receives a RAT cap at Convocation
and fills it in by tradition.

**Where.** No fixed place. Convocation is the handout. Its venue was not confirmed. For the game, the cap lives in
the character editor (DESIGN.md mechanic 4).

**Shape** (r01–r03):

- a soft six-panel cap with a button on top
- a short bill that is worn flipped up
- the current caps are solid gold (r03)

**How a cap is filled in** (traditions site; black permanent marker):

1. Write "RAT" on the upturned brim, with the student's name above it.
2. Write the major to the left, the graduation year to the right, and the hometown and state below.
3. Write football scores on the panels: upright for a Tech win, upside down for a loss.
4. On the back panel write "To HELL with georgia", one word per line, with HELL largest and "georgia" all in
   lowercase.
5. Co-op students circle the top button (Wikipedia).

The older cap in r01 used several marker colours, including red, blue and black.

**Colours.**

- Current cap (r03): base `#A87C22`, main `#E3B23C`, top `#F7CF55`. This is an indoor stage-lit photo, not sunlit, so
  treat the values as approximate.
- Older faded cap (r01): `#BC9463`.

**Game activity (suggestions).**

- **Cap editor.** Text fields for name, major, year and hometown are drawn onto the brim in a marker font.
- **Scoreboard.** The score panels fill automatically with the player's own tradition results, upright for a win and
  upside down for a fail. This turns the cap into a scoreboard.
- **Family-friendly option.** The back-panel phrase follows the setting in 2.9.

### 2.8 George P. Burdell

**What.** In 1927 student Ed Smith received two enrolment forms and enrolled a fictional "George P. Burdell" with the
second one. Smith did every assignment twice. Burdell "graduated" in 1930, and pranksters have kept him alive ever
since. He has appeared everywhere from a WWII bomber crew to Mad magazine's board, and he led Time's 2001 online
Person of the Year poll.

**More appearances, for collectible text** (Wikipedia, traditions site):

- offered membership by the ANAK Society in 1930
- registered for every class in 1969 (more than 3,000 hours), and again in later years
- listed as a football and basketball letterman
- a swimming record-board entry (1988)
- a WREK radio staff member
- a 2014 joke involving a UGA calendar
- engraved on the Prox-1 satellite (2019)
- his name signed the letter that came with the stolen T in 1999 (see tech_tower.md)

**Where.** Everywhere and nowhere. Burdell is a name, not a place.

**Game activity (suggestions).**

- **Hidden signatures** (DESIGN.md). Hide 15 to 20 "G. P. Burdell" signatures. Each one unlocks a one-line fact from
  the list above. Places that echo his stories:
  - a class sign-up sheet in a lecture hall
  - a pool record board at the CRC (x -621, z -111)
  - a radio log at WREK (location not researched)
  - the back of the stolen-T letter at Tech Tower
  - a satellite plaque in an engineering lab
- **Colour.** The 2026 brand palette even has an accent colour called "Burdell", `#BBE6F2`. Use it for the
  signature's glow.
- **Reward.** Finding them all gives the player a "Burdell" diploma.

### 2.9 To Hell With Georgia (Clean, Old-Fashioned Hate)

**What.** Tech's rivalry with the University of Georgia dates from 1893, when Tech won the first game 28–6 in Athens.
Students greet each other with "What's the Good Word?" and answer "To Hell With Georgia!". The Technique writes
the rival's name as "u(sic)GA", and the winner of the game takes the Governor's Cup.

**Where.**

- Bobby Dodd Stadium at Grant Field, when Tech hosts: way/618966004 (building 17), centroid 33.772306, -84.392722,
  so x 426.4, z 260.3. Footprint x 323.5–484.9, z 113.8–352.5. Ground y -4.8.
- The chant happens anywhere on campus.

**Status** (Wikipedia, as of 28 November 2026):

- Georgia leads the series 73–41–5.
- Georgia won the 2026 game 63–0 in Athens, the largest margin in the series.
- Georgia has won nine straight games, from 2017 to 2026, with no game in 2020.
- Tech has not beaten Georgia in Atlanta since 1999.
- The 2024 game went to 8 overtimes.
- The name "Clean, Old-Fashioned Hate" is credited to Bill Cromartie (traditions site). Wikipedia credits another
  writer, so the sources conflict.

**Game activity (suggestions).**

- **Call-and-response emote.** The player shouts "What's the Good Word?" and NPCs within about 20 m answer in a
  chorus bubble.
- **Settings.** Add a family-friendly option that shows "THWG" instead of the full phrase (open question 7).
- **No marks.** Use no Georgia logos, red-and-black mascots or Georgia colours as props.

### 2.10 Game day: the Goldfellas, the Swarm, the bob and The Horse

**What.** On home football Saturdays, the Goldfellas (since the 1998 Homecoming) paint themselves gold and black,
wear yellow wigs and carry six pom-poms each. They march from Howey Physics to Techwood Drive and Bobby Dodd Way, lead
the Good Word chant, then run to the stadium's south entrance. Inside, the Swarm (about 900 students in gold
T-shirts, founded 1996 by Reck Club) fills the north end zone.

**Other game-day traditions:**

- Between the third and fourth quarters, the whole stadium bobs up and down to a beer-commercial jingle.
- Every event where the band plays ends with "The Horse".

**Where.**

- **Howey Building** (relation/3178624, "Howey (Physics)"): 33.777427, -84.398436, so x -102.3, z -305.9. Ground
  y +7.1.
- **Techwood Drive & Bobby Dodd Way:** node/69199062, 33.773908, -84.391985 (x 494.6, z 83.1).
- **Stadium:** footprint above. The long axis runs north–south. The north end zone is near z 130–160 and the south end
  zone near z 310–340 (inferred from the footprint).

**Goldfellas checklist** (traditions site): yellow and black paint, a yellow wig, glitter, 6 pom-poms and a unique
face design (g01 shows the look).

**Game activity (suggestions).**

- **Goldfellas March.** Three phases:
  1. walk in single file from Howey to the intersection
  2. a chant prompt at the intersection
  3. a timed run to the south gate
- **Skin.** Completing the march unlocks a gold body-paint skin.
- **Bob emote.** In the stadium, a rhythm emote makes the crowd bob. Use an original tune, not the jingle and not
  the beer brand.
- **The Horse.** It can be the end-of-round music for any event, written as an original tune "in the spirit of" it.

### 2.11 Already researched: Stealing the T, and Sideways' grave

- **Stealing the T:** see `research/tech_tower.md`, section "Stealing the T" (from line 637). It covers the letter,
  its mounting, the timeline and the mission facts.
- **Sideways' grave:** see `research/tech_tower.md`, section "Sideways' grave" (from line 772). It covers the
  location, the marker and the ritual.

### 2.12 Photos viewed (traditions)

All are in `REFS`.

**Steam whistle:**

- `w01_commons_whistle_2012.jpg`
  - Source: https://commons.wikimedia.org/wiki/File:Steam_Whistle_at_Georgia_Tech.JPG
  - Showed: the gold steam-engine (air compressor) display on Cherry Street, not the whistle. The Commons title is
    misleading.
  - Changed: nothing for the whistle. It matches the "steam engine" noted in tech_tower.md.
- `w02_commons_whistle_2007.jpg`
  - Source: https://commons.wikimedia.org/wiki/File:GeorgiaTechSteamWhistle.jpg
  - Showed: the same steam-engine display, also mislabelled.
- `w04_gtnews_whistle_window_020.jpg`
  - Source: https://news.gatech.edu/archive/sites/default/files/19c10302-p32-020-web.jpg
  - Showed: an office interior. The whistle is not visible.
  - Changed: nothing.
- `w05_gtnews_whistle_window_022.jpg`
  - Source: https://news.gatech.edu/archive/sites/default/files/19c10302-p32-022-web.jpg
  - Showed: the whistle's plume seen from a French Building window.
  - Changed: the roof-position inference (south side).
- `w06_gtalumni_whistle_2016.jpg`
  - Source: https://www.gtalumni.org/web-images/stories-and-traditions-images/The-Whistle-2016-3.jpg
  - Showed: a sunlit close-up of the pipe, the diamond-perforated sleeve, the bar cage, the scroll finial, the louvred
    ventilator and a big plume.
  - Changed: the whole "Look" paragraph and the metal and steam hexes.
- `w07_trad_whistle_main.jpg`
  - Source: https://traditions.gatech.edu/images/main-whistle.jpg
  - Showed: students carrying the stolen 1981 whistle.
  - Changed: the collectible idea and its size.
- `w08_trad_whistle_mantle.jpg`
  - Source: https://traditions.gatech.edu/images/mantle-whistle.jpg
  - Showed: an older view of the caged whistle on a roof.
- A GT News "whistle-vert.jpg" download returned a 404 page. It was deleted and never viewed.

**Freshman Cake Race:**

- `c01_commons_cakerace_1922.jpg`
  - Source: https://commons.wikimedia.org/wiki/File:Cake_Race_1922.JPG
  - Showed: the 1922 race, with runners on a dirt road.
- `c02_commons_cakerace_winners_1922.jpg`
  - Source: https://commons.wikimedia.org/wiki/File:Cake_Race_Winners_1922.JPG
  - Showed: the winners holding large cakes.
- `c03_trad_cakerace2011.jpg`
  - Source: https://traditions.gatech.edu/images/cakerace2011.jpg
  - Showed: the 2011 start in the dark under street lights.
- `c04_trad_cakerace_main.jpg`
  - Source: https://traditions.gatech.edu/images/main-cakerace.jpg
  - Showed: a mass start in the 1970s.
- `c05_gtnews_cakerace_2023.jpg`
  - Source:
    https://news.gatech.edu/sites/default/files/inline-images/397189504_718803376951469_5641228233179793124_n.jpg
  - Showed: the 2023 finish area with a cupcake, a bib and brick paving.
- `c06_reck_cakerace_start.jpg`
  - Source: https://reckclub.org/homecoming/images/cake_race_start.jpg (downscaled locally)
  - Showed: a pre-dawn corral behind barricades.
  - Changed: the event lighting (06:30, dark).

**Mini 500:**

- `m01_trad_mini500_main.jpg`
  - Source: https://traditions.gatech.edu/images/mini500_main.jpg
  - Showed: 1970s racers on red trikes.
- `m02_trad_mini500_mantle.jpg`
  - Source: https://traditions.gatech.edu/images/mantle-mini500.jpg
  - Showed: a crash on a sloping street.
- `m03_reck_mini500_M55.jpg`
  - Source: https://reckclub.org/homecoming/images/M55.jpg (downscaled locally to 1280 px)
  - Showed: the 2017 start, with trikes, number plates and a gantry.
- `m04_reck_mini500_backwards.jpg`
  - Source: https://reckclub.org/homecoming/images/backwards_racer2.jpg (downscaled locally)
  - Showed: 2023 team jerseys and a trike with a striped abdomen decoration.

**RAT caps:**

- `r01_trad_ratcaps_side.jpg`
  - Source: https://traditions.gatech.edu/images/ratcaps_side.jpg
  - Showed: an older faded cap from behind: six panels, a top button, the back-panel phrase with HELL in large red
    letters, and scores on the side panels.
- `r02_trad_ratcaps_side2.jpg`
  - Source: https://traditions.gatech.edu/images/ratcaps_side2.jpg
  - Showed: a black-and-white photo of a cap worn over a leather football helmet, with "RAT" and a name on the
    upturned brim.
- `r03_trad_ratcaps_mantle.jpg`
  - Source: https://traditions.gatech.edu/images/mantle-ratcaps.jpg
  - Showed: hundreds of gold six-panel caps at Convocation, indoors.
  - Changed: the cap colour, marked approximate.

**Wreck Parade:**

- `p01_commons_parade_1969.jpg`
  - Source: https://commons.wikimedia.org/wiki/File:Ga_Tech_Homecoming_1969-1.jpg
  - Showed: the Reck in 1969 in the rain: cheddar gold with white fenders and top, gold spoke wheels and a "GTA"
    door shield.
- `p02_trad_reckparade_mantle.jpg`
  - Source: https://traditions.gatech.edu/images/mantle-reckparade.jpg
  - Showed: a parade float.
- `p03_reck_parade_wp001.jpg`
  - Source: https://reckclub.org/homecoming/images/wp-001.jpg (downscaled locally)
  - Showed: a sunlit gold and black Model A roadster with orange spoke wheels, followed by a gold Lincoln.

**Goldfellas:**

- `g01_trad_goldfellas.jpg`
  - Source: https://traditions.gatech.edu/images/goldfellas.jpg
  - Showed: body-painted Goldfellas with yellow wigs and pom-poms.

**Totals.** 39 photos viewed, plus 1 crop sheet. About 20 MB downloaded; the four Reck Club images marked above
were downscaled locally to 1280 px. The whistle .ogg was analysed but not listened to.

### 2.13 Inferred (traditions)

- The whistle's exact roof position and all of its sizes.
- The musical note names for the whistle tones.
- The parade line-up point at about x 346, z -660.
- The stadium end-zone z ranges.
- The reason red trikes are banned.
- The date of the GT Housing video.
- Zone circles, round lengths, medals and every other "Game activity" item. These are suggestions, not facts.
- Route lengths are straight lines between OSM corners. Real kerb lines are slightly longer.

---

## 3. Open questions

1. **Name and trademark.** Should the playable jacket be an original design with its own name, keeping "Become Buzz"
   only as a loose label? GT does not approve illustrations of the costumed Buzz.
2. **Costume era.** Which era should the original design echo, if any: the bubble eyes and Converse-style shoes of
   about 2005–2019, or the current black eyes? The recommendation is neither, using faceted hex eyes instead.
3. **Palette.** Should DESIGN.md move to the 2026 brand values (Navy `#051E39`, Gold `#B39051`), or keep `#003057`
   and `#B3A369`?
4. **Whistle schedule.** The classic five-to-the-hour rule (DESIGN.md), or the real class-period schedule?
5. **Cake Race start.** Fowler & 6th gives about 1.0 km, against the official half mile. Keep the real 2025 corral,
   or move the start south to match 0.8 km?
6. **Mini 500.** How many laps in the game (8 real laps is about 4.9 km), and which direction? No source says.
7. **Language.** Keep "To Hell With Georgia" and the RAT cap phrase as they are, or add a family-friendly "THWG"
   option?
8. **Neutral ground.** Brittain is 153 m from Nav. Move the neutral hub to the true midpoint (Bunger-Henry / Tech
   Green), mirror a West supply, or accept the imbalance? Note also that the real Brittain is closed on weekends, and
   10 October 2026 is a Saturday.
9. **Whistle position.** Its exact place on the Holland roof was not found. A site photo from above would settle it.
10. **Music.** The stadium "bob" song is a beer-brand jingle. Confirm that an original tune replaces it.

---

## 4. Sources read

**Buzz:**

- traditions.gatech.edu/buzz.html
- GT Alumni, "Buzz": https://www.gtalumni.org/news/georgia-tech-traditions/buzz.html
- GT Athletics, Buzz: https://ramblinwreck.com/buzz
- GT News archive, "Meet Kathy Spetz, aka Buzz Mama":
  https://news.gatech.edu/archive/features/meet-kathy-spetz-aka-buzz-mama.shtml
- GT brand guide, spirit marks: https://brand.gatech.edu/our-look/spirit-marks
- GT brand guide, colours: https://brand.gatech.edu/our-look/colors
- Wikipedia, "Buzz (mascot)" (API extract)

**Steam whistle:**

- traditions.gatech.edu/whistle.html
- GT Alumni, "The Whistle": https://www.gtalumni.org/news/georgia-tech-traditions/the-whistle.html
- GT News archive, "Whistle While You Work": https://news.gatech.edu/archive/features/whistle-while-you-work.shtml
- Commons, File:Steam_Whistle_at_Georgia_Tech.ogg (CC0):
  https://upload.wikimedia.org/wikipedia/commons/c/c2/Steam_Whistle_at_Georgia_Tech.ogg

**Cake Race, Mini 500, Wreck Parade and Reck Club:**

- traditions.gatech.edu: cakerace, mini500, reckparade, ramblinreck, tbook
- Reck Club:
  - https://reckclub.org/homecoming/
  - https://reckclub.org/homecoming/cake-race.php
  - https://reckclub.org/homecoming/mini-500.php
  - https://reckclub.org/homecoming/wreck-parade.php
  - https://reckclub.org/about
  - https://reckclub.org/reck
  - https://reckclub.org/traditionkeepers
- Mini 500 rules, a public Google Doc linked from the Reck Club page, read through its text export. No sign-in and no
  form.
- GT News, "A Helluva Homecoming" (2023): https://news.gatech.edu/features/2023/10/helluva-homecoming
- GT Alumni, homecoming traditions:
  https://www.gtalumni.org/news/georgia-tech-traditions/homecoming-traditions.html
- Technique, "The 112th Freshman Cake Race at the Institute" (3 Nov 2023)
- Technique, "Freshman honor tradition at HOCO cake race" (28 Oct 2025)
- Both Technique articles were read through https://api.nique.net/api/articles/published?search=cake%20race
- Wikipedia, "Mini 500" and "Ramblin' Reck Club" (API extracts)

**RAT caps, Burdell, the rivalry and game day:**

- traditions.gatech.edu: ratcaps, gpb, cleanhate, goldfellas, gtsongs
- Wikipedia: "George P. Burdell", "Clean, Old-Fashioned Hate", "Traditions of the Georgia Institute of
  Technology" (API extracts)

**Dining halls:**

- Technique, read through api.nique.net:
  - "One of three Tech dining halls closes indefinitely" (17 Aug 2024)
  - "Cleansing the palate: Brittain's reopening" (24 Aug 2026)
  - "Historic Brittain dining hall welcomes jackets back" (8 Sep 2026)
  - "The everyday student behind @onlywillage" (26 Sep 2025)
- GT Mercury (hg.gatech.edu), "Georgia Tech Housing: Which Side of Campus Will You Choose?":
  https://hg.gatech.edu/node/647889

**Map and terrain:**

- OpenStreetMap (ODbL) through `data/raw/osm_core.json`
- AWS Terrain Tiles (terrarium) through `data/raw/tiles`
