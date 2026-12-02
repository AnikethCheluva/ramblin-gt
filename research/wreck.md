# Ramblin' Wreck and Reck Garage: research notes

Reference research for DESIGN.md signature mechanic 1, "Drive the Ramblin' Wreck (1930 Ford Model A, old gold and
white) from its home. Klaxon horn.", and for landmark 8, "The new home of the Ramblin' Wreck — identity to confirm in
research". It also feeds `src/modules/wreck.js` and the `wreckHome` anchor in AGENTS.md. Researched 2 December 2026.
Facts only, no code.

**Short answers**

- **The car** is the Ramblin' Wreck. The Ramblin' Reck Club spells it "Reck". It is a **1930 Ford Model A Sport
  Coupe** and has been Georgia Tech's mechanical mascot since 30 September 1961. It has an old gold body, white
  fenders, a white fabric top, gold wire wheels with whitewall tyres and two golden pennants on the front bumper. Its
  horn is a motor-driven "aooga" type. It is about 3.8 m long, 1.70 m wide and 1.72 m tall.
- **Its home** is the **Reck Garage**, also called the Ramblin' Reck Garage. It is Georgia Tech building 213 and OSM
  **way/1280334945**. It is a one-storey glass pavilion beside the John Lewis Student Center, on the Ferst Drive side,
  south-east of the Campanile. The ribbon-cutting was on Tuesday 7 March 2023. It was designed by Square Feet Studio
  and built by Gilbane.

Conventions used in this file:

- **Local metres** follow DESIGN.md: `x = (lon + 84.39733) * 92530.6` (+x east), `z = -(lat - 33.77466) * 110574`
  (+z south). The origin is the centre of Tech Green.
- **Yaw** follows AGENTS.md. It is a compass heading: 0 = north (-z), 90° = east (+x).
- **Heights** are in metres above the garage floor unless a line says otherwise.
  - The floor is flush with the brick aprons at both end doors, because the car drives in and out.
  - Ground there is about 289.9 m above sea level, from the project DEM. That figure comes from
    `research/student_center_campanile.md` section 5.
  - That is about y = +5.8 relative to the Tech Green origin ground (284.1 m). The DEM is accurate to about ±1–2 m.
- **Marking.** Facts carry a source key in brackets; the source list is at the end. Photo numbers refer to the two
  "Photos viewed" lists. **(inferred)** marks my own estimate with no direct photo or source.
- **Colours** are hex values picked by eye from sunlit areas and then made slightly cleaner and more saturated, as the
  brief asks.
  - Each material gets three values: base (shade side), main, and top (sunlit highlight).
  - Raw samples from my sampling script are quoted so the picks can be traced.
  - Satellite imagery was used for plan only. Finishes and colours come from ground-level photos.
- **Photos** are not in the project. They are in
  `REFS = /private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/wreck/`
  - Crops and sampling overlays are in `REFS/crops/`; aerial mosaics are in `REFS/aerial/`.
  - **64 images** were opened with Read: 46 downloaded photos, 3 aerial mosaics, and 15 of my own crops or overlays.
  - Each one is listed under "Photos viewed" (1–30 under the car, 31–64 under the garage).
- **Logos.** DESIGN.md forbids official seals and logos. Several real details are official marks; see "IP and logo
  cautions" near the end. Each one has a generic stand-in.

---

## The Ramblin' Wreck (the car)

### Identity

- **Name:** the Ramblin' Wreck.
  - The Ramblin' Reck Club has spelled it "Reck" since its 1945 charter.
  - The Institute uses "Wreck" and holds a trademark on the phrase [WP].
- **Vehicle:** a 1930 Ford Model A Sport Coupe [WP][TR][BD]. It has two doors and a two-seat cab.
  - The top is fixed and covered in fabric, with decorative chrome landau irons. It cannot be lowered or removed
    [WP].
  - A rumble seat sits in the rear deck, and the spare tyre is mounted behind it [WP].
  - The engine was built in December 1929 (Wikipedia caption of photo 11).
- **Role:** the official mechanical mascot of the student body. It has led the football team onto Grant Field at
  every home game since 1961 [WP][TR].
- **Keeper:** the Ramblin' Reck Club, about 50 students [GTW]. The club has been sole caretaker since 1968
  [WP][AL1][AL2], or 1967 according to [TR][GTW]. One elected driver handles appearances and maintenance [WP].
- **Spec (generic Ford Model A figures) [WPA]:**
  - 201 cu in (3.3 L) side-valve inline-4, about 40 hp at 2,200 rpm, 3-speed sliding-gear manual.
  - Wheelbase 103.5 in (2.63 m), overall width 67 in (1.70 m), weight 2,265–2,465 lb (1,027–1,118 kg).
  - Since 2000, a Nu-Rex alternator has replaced the generator [WP].
  - The 2023 driver describes it as a three-speed with standard controls [COE].
- **Speed:** "about 55 miles an hour", according to the 1975–76 driver Ken Box [AL1]. That is 24.6 m/s.

### History, in brief

- **1914–1928:** the first mechanical "Wreck" was Dean Floyd Field's 1914 Model T. It was first called the "Ramblin'
  'Reck" in 1926 [WP].
- **Fall 1960:** Dean James E. Dull found a polished 1930 Model A outside Towers dormitory [WP].
  - The owner was Capt. Ted J. Johnson, Atlanta chief pilot for Delta. He had bought it from a junkyard in 1956 and
    restored it with his son Craig.
  - The mahogany dash came from Caracas.
  - Johnson took $1,000 and later returned it, in 1983 [TR] or 1984 [WP].
- **1961:**
  - 26 May: transferred to the Athletic Association.
  - 30 September: debut against Rice at Grant Field, a 24–0 win, before 43,501 [WP][RD] or 43,502 [TR] fans.
  - Dekle Rountree drove it onto the field [WP][TR]. [AL2] instead names Henry Sawyer, IE 64, as the first driver.
- **1960s:** "cheddar gold" (yellow), with a wooden GT shield on the doors [TR][WP]. Photo 12 shows this scheme in
  1969.
- **1973 [TR] or 1974 [WP]:** Bobby Dodd chose the current old gold from a Lincoln paint catalogue. A frame support
  was added along the running boards to carry riders [WP].
- **1973–1987:** Pete George, IE '47 [WP][TR] (IE 44 per [AL2]), cared for the car at the Hapeville Ford plant.
  - **1982 full rebuild** [WP]:
    - an aftermarket chrome stone guard on the grille
    - plain GT decals on the doors
    - the 1952 Yellow Jacket decals moved to the front fenders
    - the horn chromed (it had been white)
    - the old helmeted-yellow-jacket shield tyre cover replaced with a white naugahyde Ford cover
    - blackwall tyres replaced with whitewalls
- **After 1987:**
  - The club restored the wheels and brakes to Model A specification after 1994 [WP].
  - Bentley's Antique Auto Service, Maysville GA, has serviced the car since 1995 [AL2].
  - 2000: off-body restoration and repaint [WP].
  - 15 or 22 June 2007 (both dates appear in [WP]): a trailer failed on I-75. The left side and roof were badly
    damaged. The car was repaired in time for the 8 September 2007 Samford game [WP][AL1].
  - 2019: full restoration at Bentley's [AL2].
- **Storage** [AL1]:
  - 1990s: a garage in the south-west corner of Bobby Dodd Stadium.
  - From 2002: a secret, very small garage by McCamish Pavilion.
  - Since 2023: the Reck Garage.
- **Pranks:** in 1963, Tennessee students broke into its overnight storage at Neyland Stadium, painted it orange and
  tore the soft top [TR][AL2]. A little orange still flecks the struts [AL1].

### Size and proportions

The scale comes from photo 21, a 2026 driver-side profile, at 113.7 px/m. That scale was set so the wheelbase matches
2.63 m. Expect about ±0.05 m for large dimensions and about ±0.1 m for small ones.

| Item | Value | Source |
|---|---|---|
| Overall length, bumper to spare tyre | 3.76–3.90 m (use 3.85) | photo 21 |
| Overall height, top of fabric roof | 1.72 m | photo 21 |
| Overall width, fender to fender | 1.70 m (67 in) | [WPA] generic Model A |
| Track, front and rear | 1.42 m (56 in) | [WS] search summary |
| Wheelbase | 2.63 m (103.5 in) | [WPA] |
| Front wheel centre from front bumper | 0.45 m | photo 21 |
| Rear wheel centre from front bumper | 3.08 m (rear overhang including spare: about 0.7–0.8 m) | photo 21 |
| Windshield base from front | about 1.57 m | photo 21 |
| Rear of cab from front | about 2.75 m | photo 21 |
| Hood top above ground | about 1.14 m | photo 21 |
| Front fender crown | about 0.82 m | photo 21 |
| Rear fender crown | about 0.73 m | photo 21 |
| Running board top | about 0.35 m | photo 21 |
| Wheel centre height | about 0.36 m | photo 21 |
| Tyres | 4.75-19 on 19 in wire wheels: about 0.72 m diameter, 0.12 m section | [WS], arithmetic |
| Door monogram decal | about 0.47 m wide × 0.25 m tall | photo 21 |
| Pennant pole top above ground | about 1.6–1.8 m | photo 21, ±0.15 m |
| Cab body width (inside the fenders) | about 1.35 m | (inferred) |
| Headlamp lens diameter | about 0.25 m | (inferred) |

Notes:

- The generic Model A length of 165 in (4.19 m) [WPA] does not fit the coupe as photographed. A search summary of a
  Savoy Museum replica listing gave 155 in (3.94 m) [WS]. I did not open that page.
- No published overall height for the Sport Coupe was found [WS]. The 1.72 m height is measured only.

### Body, colours and finishes

Old gold body (cowl, hood, doors, cab sides, rear deck and rumble lid). White fenders and white splash aprons. A
white fabric top. Black running boards with a bright edge. A chrome front end. Gold wire wheels with whitewalls.

| Material | Base | Main | Top | Notes |
|---|---|---|---|---|
| Body old gold | `#8C6B36` | `#C4A15E` | `#DDC48A` | Warmer and yellower than Tech Gold `#B3A369`. Do not swap in the palette gold. |
| White paint (fenders, aprons) | `#BFC0BC` | `#F2F1EC` | `#FFFFFF` | |
| Fabric top | `#CFCAC0` | `#ECE8DF` | `#F7F5EF` | Slightly warm and matte |
| Wire wheels (gold-painted) | `#6E5426` | `#B38D4E` | `#D2B072` | Chrome hub caps |
| Tyre black / whitewall | `#1D1D1D` | `#EEEDE6` (whitewall) | | Wide whitewall band, about 0.07 m (inferred) |
| Chrome (shell, lamps, bumpers, landau iron) | `#5C6166` | `#C9CED2` | `#F4F6F7` | |
| Stone-guard mesh | `#2A2A2A` | | | Dark diamond mesh in front of the radiator |
| Running board | `#262626` | | edge `#BFC3C6` | |
| Pennant, current (2023–2026) | `#8F5A12` | `#CC8C1E` | `#EBAA2C` | Golden amber, nylon; letters and binding `#FFFFFF` |
| Pennant, older eras | orange `#D2672A` (2006–2012 photos) | amber `#E0A23A` (2006 flash) | | Only if an older era is wanted |
| Door monogram stand-in | white `#FFFFFF` | outline `#151515` | | Generic letters only; see IP cautions |
| Spare tyre cover (2023) | `#6B4A2E` | shield `#4E3220` | edge and letters `#E8DCC0` | Replace the lettering with a plain shield |
| Tail lamps | `#C4302B` | | | Round, one on each rear fender |
| Radiator badge | `#1F3F8F` | | | Blue oval; draw it without text |
| Brass (finials, landau medallion) | `#8A6A28` | `#C29A3A` | `#E3C46A` | (inferred) from small photo detail |
| Interior vinyl | `#EFEDE6` | | | White vinyl [WP] |
| Dash | `#6B3A22` | | | Mahogany [WP] (inferred colour; not photographed) |
| Glass (windshield, side windows) | `#2A3238` | | | (inferred) |

Raw samples behind these picks. Medians use the brighter half of each box.

- **Body gold.**
  - Overlays I did **not** open, so box placement is unverified:
    - sunlit hood #C3A574 (photo 1)
    - sunlit hood #CAA86E (photo 4)
  - Overlays I checked:
    - backlit #C08F50 (photo 19, overlay 26)
    - indoor hood top #C6AF82–#D7C294 and side #806A3B–#978051 (photo 21, overlay 28)
    - indoor hood top #8D6B30 and cowl side #B6A07F (photo 52, overlay 29)
    - door in shade #A2741E (photo 54, overlay 64)
- **Whites.** Fenders #E6E9ED–#FCFDFE; top #E4DAD1–#EFE9E9. These come partly from overlays I did not open, so
  treat them as approximate.
- **Pennant** (photo 52):
  - In shade under the fold, #985802 (overlay 30).
  - In deep shade, #764007 (overlay 30).
  - On the lit upper part, #F7B713. That box's overlay was not opened, but the value is clearly gold.
- Wikipedia calls the pennants "two golden nylon pennants" [WP].

### Pennants (flags)

- **Two pennants** are mounted on short poles clamped to the two ends of the front bumper. Each pole has a brass
  finial; photos 7, 23 and 52 show them.
- **Slogans** [WP]: "To Hell With Georgia" and "Give 'Em Hell Tech".
  - Photo 18, a head-on view, shows "Give 'Em Hell Tech" on the car's right (the viewer's left) and "To Hell With
    Georgia" on the car's left.
- **Lettering:** white condensed block capitals sewn on, with a white binding along the hoist and edges (photos 8,
  30).
- **Size** (inferred from photos, not measured):
  - The pole tops are about 1.6–1.8 m above the ground.
  - Each pennant is a long triangle about 0.8–0.9 m long with a hoist of about 0.3 m. It hangs or flies from the top
    of the pole.
- **The driver keeps the pennants** after each term [WP]. The colour varies by era:
  - orange in photos from 2006–2012
  - yellow-gold in 2010 (photo 7)
  - golden amber to bronze in 2023–2026 (photos 22, 23, 52)
- **Censoring:** a 2007 phone-directory cover showed the car "with censored flags" [WP]. This is relevant to an open
  question below.

### Door and body markings

- **Each door** carries a white "GT" interlock decal with a black outline (photos 21, 51, 54). It is about 0.47 ×
  0.25 m and centred on the door.
  - It replaced the 1960s wooden "GT" shield (photos 12 and 53) and Dodd's stretched GT emblem [WP].
  - It is an official mark. Use a generic stand-in (see IP cautions).
- **The front fenders** carry 1952-style Yellow Jacket decals [WP]. Photo 18 shows decals on the front fenders. This
  is an official mark: use a generic stinger or bee shape, or omit it.
- **The landau iron** on each rear roof quarter is a chrome S-bar with a brass Tech "T" and 1952 Yellow Jacket
  medallion [WP] (photo 5).
- **Riders hold grab handles.** One handle snapped in 2009 [WP]. Their exact position is not photographed clearly
  (inferred: on the body sides by the cab).

### Front end

- **Grille:** a tall chrome radiator shell, fronted by the dark diamond-mesh stone guard added in 1982 (photos 1, 18,
  23). It carries a blue Ford oval and a chrome flying-quail radiator cap (photo 10).
  - The cap ornament is replaced yearly and is "typically" a flying quail [WP].
- **Lamps:** two large round chrome headlamps on a chrome tie-bar, and two small cowl lamps on the cowl in front of
  the windshield (photo 18).
- **Horn:** a chrome horn below the driver-side (left) headlamp (photos 7, 23).
- **Bumper:** a twin-bar chrome front bumper. Small round blue emblems sit on the bumper clamps (photo 23). The
  pennant poles are clamped at the bumper ends.
- **Hood sides:** about 16 vertical louvres on each side panel (photo 22).
- **Front licence plate:** the driver chooses it every year [WP]. The text varies.

### Rear end and rumble seat

- **Rumble seat:** in the rear deck. The lid hinges up to make a seat back (photos 2, 5, 25).
  - Buzz rides here in photo 5.
  - Football players run up behind it when the team takes the field [AL2].
- **Spare tyre:** on a carrier behind the rumble seat [WP].
  - Its 2023 cover is brown with a darker brown shield edged in cream (photo 24). The shield reads "GEORGIA / T
    (with a small yellow jacket) / TECH".
  - Older covers: a shield with a helmeted yellow jacket before 1982 (photo 17); a white naugahyde Ford cover after
    1982 [WP].
- **Bumpers and lamps:** split chrome rear bumperettes. A round red tail lamp sits on each rear fender (photos 9, 17,
  24).
- **Rear plate:** a standard Georgia plate on the left rear fender in 2023 (photo 24). Historically it carried
  Georgia Historical Vehicle plate #563, issued in 1958 [WP] (photo 9). Use made-up plate text in the game.

### Wheels and tyres

- Gold-painted wire wheels with chrome hub caps, and wide whitewall tyres, 4.75-19 (photos 19, 21) [WP][WS].
- The tyres were blackwall before 1982 [WP].

### Cab and interior

- White vinyl upholstery and a mahogany dash [WP]. The gear knob is a white globe painted with a Tech "T" [WP].
- Glass: an upright flat windshield and small side windows. The fabric top has a small rear window (inferred).

### Horn and engine sound

- **The sound.** Sources spell it "AAOOOOGGAHH!!!" [TR], "AHOOOGA!" [AL2] and "the ooga horn" [AL1]. It sounds when
  the car bursts from the stadium tunnel [AL2].
- **The mechanism** comes from forum and parts-listing summaries only [WS]. A 6 V electric motor spins a toothed
  wheel against a steel diaphragm in a horn trumpet, a Sparton-type klaxon. The motor speeding up and slowing down
  gives the rising "a-OO" and falling "gah".
- **For a synthesised horn** (inferred; I analysed no recording):
  - a buzzy, rough, sawtooth-like tone
  - pitch rises over about 0.25 s, holds about 0.4 s, then falls over about 0.3 s
  - a nasal formant from the trumpet
- **Engine:** a 4-cylinder four-stroke fires twice per crankshaft revolution. That gives about 73 Hz at 2,200 rpm and
  about 20 Hz at an idle of about 600 rpm (arithmetic; the idle speed is inferred).

### Driver and Ramblin' Reck Club

- **One driver per calendar year,** elected by the club after each football season [WP][AL2]. Some years were
  exceptions: 1961, 1963, 1965, 1984, 1988, 2000 and 2015 [AL1].
- **63 drivers as of 2026, 7 of them women** [WP].
  - First woman: Lisa Volmar, IE 86, elected for 1984 [WP][AL2].
  - Abi Ivemeyer (2020) was the 5th woman [AL2][GTW].
- **Recent drivers:** Evalyn Edwards 2022 [AL3], Omar Khan 2023 [AL3][COE] and Matthew Kistner 2024 [COE][RD]. No
  2025–2026 driver was found.
- **Freshman rule:** first-year students (and probationary members) must not touch the car, or Tech will lose to UGA
  that year [AL2][WP]. The 2023 garage was built partly with this in mind [AL3].
- **Seniors** in the club receive a running board from the car on graduation [TR].
- **Funding** comes from appearances, rentals for weddings and parties [AL1], and the Dean James E. Dull Ramblin'
  Reck Endowment Fund [AL2][WP].

### When and where it appears

- **Football:**
  - It leads the team out of the tunnel onto the field at every home game at Bobby Dodd Stadium (Grant Field).
  - Cheerleaders ride on the running boards, Buzz sometimes rides in the rumble seat, and players run behind
    [WP][AL2] (photos 2, 4, 5).
  - It has travelled to away and bowl games by rail, van, and truck with a covered trailer [WP].
- **Homecoming** [WP]:
  - It is the "starter pistol" for the Mini 500 trike race.
  - It leads the Freshman Cake Race off the line.
  - On Saturday morning it leads the Ramblin' Wreck Parade, from McCamish Pavilion to the intersection of Ferst and
    Fowler [TRP].
- **Other sports:** basketball at McCamish Pavilion, baseball at Russ Chandler Stadium, and softball [WP].
- **Campus events:** FASET orientation, Earth Day, "When the Whistle Blows" and building dedications [WP].
  - On 5 December 2006 it was the first car across the Fifth Street Bridge [WP].
  - The 2023 garage puts it on show during first-year orientation and campus tours [RD].
- **Commencement:** no source shows the car at the ceremony itself. The club offered seniors a ride before
  Commencement, and "Ramblin' Wreck" is played as the recessional song [WS].

### Replicas (do not use as references)

- the Alumni Association's 1931 Model A Roadster, with side-mounted spares and "Georgia Tech Alumni Association" on
  the doors [WP]
- a non-running 1930 Sport Coupe shell in the Georgia Tech Hotel, with no stone guard [WP] (photos 13, 14)
- the Savoy Museum replica (photo 15)
- alumni look-alikes [WP]

### Signature features, ranked by what reads from 20–60 m away

1. **The two-tone scheme:** an old gold body with white fenders and a white fabric top. This is the whole identity.
2. **The upright 1930 silhouette:**
   - a tall, square cab set well back
   - a long narrow hood with a tall radiator
   - separate arched fenders over 0.72 m wheels
   - running boards joining the fenders
   - a rumble deck and spare tyre on the tail
3. **Two golden pennants** standing up from the bumper ends. They read even when the car is small on screen.
4. **Gold wire wheels with wide whitewalls.**
5. **The bright chrome front:** the radiator shell, the big headlamps on a tie-bar, and the bumper.
6. **Riders:** cheerleaders on the running boards and Buzz in the rumble seat. This is optional for game moments.
7. **The white door monogram** (as a generic stand-in).

### Reference views

| View | Photos |
|---|---|
| Profile (driver side) | 21 (best; measured), 6, 4, 19 |
| Profile (passenger side) | 2, 3 |
| Head-on | 1, 18 |
| Front three-quarter and front detail | 7, 23, 22, 52 |
| Rear | 24, 17 |
| Rumble seat open | 5, 25, 2 |

### Night (car)

- Two incandescent headlamps, two small cowl lamps and two red tail lamps (inferred from the fittings seen in photos
  9, 17, 18 and 24). No night photo of the moving car was viewed.
- In the garage at night the car sits under warm-white showroom light (photos 31, 43).

### Inferred (car)

- The cab width of about 1.35 m, the headlamp size, the pennant size and the grab-handle positions.
- All colours of the dash, glass and brass.
- The horn and engine sound parameters.
- The splash-apron colour and the exact shape of the running board's edge. Photo 21 is small (640 px wide).

### Open questions (car)

- Should the door monogram, the fender yellow jackets and the "GEORGIA TECH" spare-tyre shield be generic stand-ins,
  as DESIGN.md's no-logos rule suggests? My default is generic.
- Should the pennant slogans appear verbatim, softened, or blank?
- Which pennant era should the game use: the current golden amber or the older orange?

### Photos viewed (car)

Paths are relative to REFS. Commons thumbnails are 1280 px wide unless the original was smaller.
Commons thumbnail URL prefix: `https://thumb.wikimedia.org/wikipedia/commons/thumb/`. Each file entry below gives the
rest of its URL.

1. `c_fixed_2007.jpg` — prefix + `9/92/Fixed_Ramblin%27_Wreck.jpg/1280px-Fixed_Ramblin%27_Wreck.jpg`. This is
   File:Fixed Ramblin' Wreck.jpg (Flickr, 8 Sep 2007, CC BY-SA 2.0).
   - Showed: the car head-on at the 2007 Samford game after the accident repair.
   - Changed: the front-end layout (radiator shell, mesh, headlamps on a tie-bar, pennants at the bumper ends), and
     a raw hood sample with an unverified box.
2. `c_maryland_2006.jpg` — prefix + `3/38/Ramblinwreck.jpg/1280px-Ramblinwreck.jpg`. This is File:Ramblinwreck.jpg
   (public domain, 2006).
   - Showed: the passenger side leading the team against Maryland; cheerleaders on the running boards and rear seat;
     the open rumble seat; the landau iron; a "1930 Model A" plate frame.
   - Changed: rider positions and the rumble seat. Overlay 27 checked.
3. `c_clemson_2007.jpg` — prefix +
   `2/27/Ramblin_Wreck_Georgia_Tech_Clemson_2007.jpg/1280px-Ramblin_Wreck_Georgia_Tech_Clemson_2007.jpg` (29 Sep
   2007, CC BY 2.0).
   - Showed: the passenger side.
   - Changed: a side-profile cross-check only. Its sample overlay was not opened, so its numbers are not used.
4. `c_homecoming_2012.jpg` — prefix +
   `9/9f/The_Ramblin_Wreck_leads_the_Georgia_Tech_football_team_in_their_Homecoming_game..jpg/1280px-The_Ramblin_Wreck_leads_the_Georgia_Tech_football_team_in_their_Homecoming_game..jpg`
   (27 Oct 2012, CC BY 2.0).
   - Showed: the driver side leading the team out.
   - Changed: a raw sunlit hood sample with an unverified box.
5. `c_buzz_back_2012.jpg` — prefix +
   `5/54/Buzz_riding_on_the_back_of_the_Ramblin%27_Wreck.jpg/1280px-Buzz_riding_on_the_back_of_the_Ramblin%27_Wreck.jpg`
   (17 Nov 2012, CC BY-SA 3.0).
   - Showed: Buzz riding in the open rumble seat, and the medallion on the landau iron.
   - Changed: the rumble seat as the Buzz rider spot; the landau medallion.
6. `c_techtower_2011.jpg` — `https://upload.wikimedia.org/wikipedia/commons/7/75/WramblinWreck.jpg` (2 Dec 2011, CC
   BY-SA 2.0).
   - Showed: a driver-side profile in snow.
   - Changed: a proportion cross-check.
7. `c_culc_2010.jpg` — prefix +
   `6/6f/Clough_and_Peterson_at_CULC_Groundbreaking.jpg/1280px-Clough_and_Peterson_at_CULC_Groundbreaking.jpg`
   (5 Apr 2010, CC BY-SA 3.0).
   - Showed: a front three-quarter view; a yellow-gold pennant; the chrome horn below the left headlamp; the brass
     finial on the pole.
   - Changed: the horn position, the finial, and the 2010 pennant colour.
8. `c_flags.jpg` — `https://upload.wikimedia.org/wikipedia/commons/f/fa/Ramblinwreckflags.jpg` (public domain,
   2006).
   - Showed: both pennants close up, lit by flash.
   - Changed: the lettering style, the white binding, and the amber colour.
9. `c_tag.jpg` — `https://upload.wikimedia.org/wikipedia/commons/f/ff/RamblinWrecktag.jpg` (public domain).
   - Showed: the old Georgia historical vehicle plate 563 beside a round tail lamp.
   - Changed: the tail-lamp shape.
10. `c_quail.jpg` — `https://upload.wikimedia.org/wikipedia/commons/b/bc/Ramblinwreckorna.jpg` (public domain).
    - Showed: the chrome flying-quail radiator cap and the blue Ford oval.
    - Changed: the ornament.
11. `c_engine.jpg` — `https://upload.wikimedia.org/wikipedia/commons/3/31/Ramblinwreckengine.jpg` (public domain).
    - Showed: the engine painted green, and the underside of the hood louvres.
    - Changed: nothing, because it is not visible with the hood shut.
12. `c_homecoming_1969.jpg` — `https://upload.wikimedia.org/wikipedia/commons/0/01/Ga_Tech_Homecoming_1969-1.jpg`
    (1 Nov 1969, CC BY 3.0).
    - Showed: the 1969 yellow scheme with a wooden shield on the door lettered "G T A".
    - Changed: the historic scheme; for an optional variant only.
13. `c_hotel_replica_2007.jpg` — prefix +
    `e/e9/Georgia_Tech_Conf_Hotel_Fake_Wreck.jpg/1280px-Georgia_Tech_Conf_Hotel_Fake_Wreck.jpg` (22 Aug 2007).
    - Showed: the hotel replica shell, with near-identical paint.
    - Changed: excluded from all measurements.
14. `c_hotel_replica_2009.jpg` — prefix +
    `a/a5/The_Ramblin_Wreck_%283927355726%29.jpg/1280px-The_Ramblin_Wreck_%283927355726%29.jpg` (9 Aug 2009).
    - Showed: the same hotel replica.
    - Changed: excluded.
15. `c_savoy_replica_2022.jpg` — prefix +
    `1/1e/Savoy-gt-game-nov12-2022-edit2-resize-2.jpg/1280px-Savoy-gt-game-nov12-2022-edit2-resize-2.jpg`.
    - Showed: the rear of the Savoy replica.
    - Changed: excluded.
16. `t_reck_side1.jpg` — `https://traditions.gatech.edu/images/reck_side1.jpg`.
    - Showed: a black-and-white photo of the car with cheerleaders.
    - Changed: nothing new.
17. `t_reckside2.jpg` — `https://traditions.gatech.edu/images/reckside2.jpg`.
    - Showed: a black-and-white rear view with the helmeted-yellow-jacket shield tyre cover, plate 563, two tail lamps
      and split bumperettes.
    - Changed: the rear layout.
18. `t_mantle_reck3.jpg` — `https://traditions.gatech.edu/images/mantle-reck3.jpg`.
    - Showed: a colour head-on view with orange pennants, cowl lamps and yellow-jacket decals on the front fenders.
    - Changed: which slogan sits on which side, and the cowl lamps.
19. `a_alumni_wreck_1200.jpg` —
    `https://www.gtalumni.org/web-images/stories-and-traditions-images/wreck-1200x750.jpg`.
    - Showed: a backlit driver-side profile in autumn.
    - Changed: the raw backlit gold. Overlay 26 checked.
20. `a_alumni_takesfield.jpg` —
    `https://www.gtalumni.org/web-images/stories-and-traditions-images/Ramblinwreck.png` (PNG, downscaled with sips).
    - Showed: three historic photos of the car.
    - Changed: nothing new.
21. `a_alumni_2026_thumb.jpg` —
    `https://www.gtalumni.org/web-images/2026-Traditions-Reck-Garage-Web-Video-Thumbnail.jpg` (640 × 500).
    - Showed:
      - the car in driver-side profile on the turntable, facing north
      - taken from the garage's west end looking east
      - the lift pit with gold trim in the foreground
      - the glazed east door behind the car
      - the north glazing at left; white closets and a display case at right
    - Changed: every measurement in the size table, the size of the door decal, the pole height, and the turntable
      and lift positions. I opened it a second time to measure the poles and the decal.
22. `crops/g2026_front.jpg` — crop of photo 21.
    - Showed: about 16 hood louvres and bronze-gold pennants.
    - Changed: the louvre count and the 2026 pennant colour.
23. `crops/g30_front.jpg` — crop of photo 51.
    - Showed: the chrome front, the stone-guard mesh, the horn, an ochre pennant and brass finials.
    - Changed: the front details and the blue bumper-clamp emblems.
24. `crops/aia06_rear.jpg` — crop of photo 46.
    - Showed: the spare cover lettered "GEORGIA / T / TECH" on a shield, a standard Georgia rear plate, and two
      round red tail lamps.
    - Changed: the 2023 rear.
25. `crops/aia02_car.jpg` — crop of photo 33.
    - Showed: the car parked outside with the rumble lid raised and the T-shield spare.
    - Changed: the rumble seat.
26. `crops/sample_wreck1200.jpg` — my overlay on photo 19.
    - Showed: the sample boxes on the hood, fender and top.
    - Changed: it confirmed those samples.
27. `crops/sample_maryland.jpg` — my overlay on photo 2.
    - Changed: it confirmed the box placement.
28. `crops/sample_g2026.jpg` — my overlay on photo 21.
    - Changed: it confirmed the indoor gold samples.
29. `crops/sample_g101.jpg` — my overlay on photo 52.
    - Showed: the hood, cowl and visor boxes on the car, but the two pennant boxes had missed and fallen on the grey
      wall.
    - Changed: I resampled the pennant.
30. `crops/sample_g101b_zoom.jpg` — a zoomed overlay of the resampled pennant boxes on photo 52.
    - Showed: the boxes on the golden-amber field under the fold, and the white sewn letters ("...WITH GEORGIA").
    - Changed: the pennant palette.

---

## Reck Garage

### Identity

- **Official name:** Reck Garage. That name is used by the GT 2025 basemap (building **213**), OSM, and GT News.
  - Other names: Ramblin' Reck Garage [AIA][BD][RD][AL3]; "Ramblin' Wreck Garage" on one AIA Georgia list [WS].
  - It is the Ramblin' Reck Club's headquarters [WS].
- **Address:** on Ferst Drive NW. The number on the monument sign is unreadable ("3??", photo 60), and no street
  address was found [WS]. Nearby Student Center addresses are 350–355 Ferst Drive.
- **Built:**
  - Construction finished in winter 2022 [AL3].
  - Completion date 1 March 2023 [AIA].
  - Ribbon-cutting on Tuesday 7 March 2023 [GTN].
  - The idea was pitched in 2017 by driver Chris Healy and club president Zachary Freels. Fundraising began in 2020
    [AL3].
  - A gift from the Wallis family, in memory of W. Barry Wallis, ME 1968, made it possible [GTF][AL3]. A plaque
    inside records it (photo 61).
- **Architect:** Square Feet Studio, Atlanta, founded by John and Vivian Bencich. The team was John Bencich, Blake
  Burton (M Arch 09, lead architect) and Emily Mastropiero [AIA][AL3][RD].
  - Gilbane's release misspells the firm as "Square Foot Studio" [GB], and `student_center_campanile.md` copies
    that spelling.
- **Contractor:** Gilbane Building Company [GB][AIA].
- **Consultants:**
  - Shear Structural (structure)
  - Flippo Civil (civil)
  - Proficient Engineering (MEP)
  - Site Solutions (landscape)
  - EcoWorks (energy)
  - Hannah Solar (solar)
  - Lux Et Veritas (lighting)
  - Epsten Group (LEED)
  - Garey Gomez (photographer) [AIA]
- **Awards:**
  - 2023 AIA Aspire Design Citation, Small Projects [ASP][WS].
  - 2024 AIA Georgia Design Award of Honor, Built Project under 5,000 SF [AIA].
  - Featured on America ByDesign [BD].
- **Character:** a net-zero "display pavilion and working garage" [BD]. It is being evaluated for LEED Platinum
  [GB][AL3].
- **OSM:** **way/1280334945**, with `building=yes`, `building:levels=1`, `name=Reck Garage`.
- **Position:**
  - OSM centroid: 33.7734518, -84.3979624, which is **x -58.5, z 133.6**.
  - Recommended model centre: **x -58.5, z 134.2**, the roof plate centre (see Size).
- **Neighbours:**
  - John Lewis Student Center centroid at (-138.2, 51.3), north-west.
  - Kessler Campanile at (-78.9, 39.3), about 97 m north-north-west (both from `student_center_campanile.md`).
  - Ferst Drive NW runs about 20–30 m south, at z ≈ 155–166 (OSM ways 314113138, 525768628 and 1072929892).
  - One Coca-Cola Plaza tower (OSM way/536717630, 122.8 m tall) is about 312 m away at a bearing of about 156°. It
    shows behind the garage in the north-side photos.

### Size

- **Footprint in OSM:** an axis-aligned rectangle (edge bearings 90.1° and 179.7°).
  - x -66.55 to -50.46 and z 128.80 to 138.38.
  - **16.0 m east–west × 9.6 m north–south**, area 153.7 m².
- **Roof in aerial imagery** (photo 58; Esri, construction era):
  - x about -65.7 to -49.3 (about 16.4 m). The east edge merges with a bright pad.
  - z about 128.7 to 139.7 (about 11.0 m). The south edge is uncertain.
  - The north edges in OSM and the aerial agree.
- **Floor area:** "1,000 square foot glass pavilion" [AIA][RD], which is 92.9 m².
- **Roof overhang:** "continuous six-foot roof overhang" [BD][RD], which is 1.83 m.
- **Recommended plan** (inferred from the figures above; it agrees with all the photos):
  - Enclosure: **12.8 m × 7.2 m** (92 m²), x -64.9 to -52.1, z 130.6 to 137.8.
  - Roof plate: **16.4 m × 10.9 m**, x -66.7 to -50.3, z 128.8 to 139.7.
  - The overhang is 1.8 m on all four sides.
  - OSM's 9.6 m north–south depth is probably about 1.3 m short at the south edge.
- **Floors:** 1 [OSM].
- **Heights,** from photo proportions (inferred, ±0.3 m):
  - solid wall panels about 2.7 m tall
  - clerestory glass band about 0.9 m
  - soffit meets the wall at about **3.75 m**
  - soffit rises outward to the roof edge, whose underside is at about 4.45 m
  - fascia about 0.15 m thick
  - **main roof (top of the edge) about 4.6 m**
  - **highest point about 4.7 m:** the flat roof deck and solar array, which cannot be seen from the ground
- The earlier estimate of "about 4.5–5 m" in `student_center_campanile.md` agrees.

### Massing and roof

- A single-storey rectangular box (12.8 × 7.2 m, long axis east–west) under one thin flat roof plate that overhangs
  1.8 m on every side.
- **Soffit:** four planes rising from the wall head (about 3.75 m) to the outer edge (about 4.45 m), about 20°.
  - They meet in mitred diagonal seams at the four corners, so from below the roof reads as a shallow upturned tray
    (an inverted hip).
  - From the side, the roof reads as a single knife-edge white line (photos 34, 39, 54).
- **Roof top:** flat, carrying **thirty 400 W solar panels** [GB] (12 kW peak).
  - The layout is not photographed (inferred: two or three rows of standard modules of about 1.0 × 1.8 m, set back
    from the edge).
  - The panels are visible only from the air, for Buzz flights.
- The building "sits lightly" on a gently terraced site at a major pedestrian crossing [AIA][BD]. The floor is level
  with the brick aprons at both ends. The lawn on the north side is about 0.9 m lower (see Site).

### Materials and colours

| Material | Base | Main | Top | Notes |
|---|---|---|---|---|
| Solid wall panels (south wall, south half of each end) | `#9A958E` | `#C9C5BD` | `#E9E5DD` | Light warm grey. Near white in full sun, mid grey in shade. Material not stated (inferred: metal or fibre-cement panels). |
| Roof fascia (edge) | `#C8C7C0` | `#F2F2EC` | `#FAFAF5` | White |
| Soffit | `#A9A498` | `#D6D3CB` | `#E7E5DF` | Same light finish as the fascia; it reads dark in photos because it is always in shadow |
| Exterior mullions (north glazing) | `#2B2B2B` | | | Black |
| Interior frames, door frames | `#C9CBCB` | `#E8E8E4` | | White aluminium |
| Glass by day (north wall, doors) | `#3A464D` | `#55656E` | `#8FA3AE` | Sky and tree reflections; low-e, shatter-resistant [AL3][GB] |
| Clerestory glass band | `#2F3A40` | | | Dark |
| Floor tiles | `#3A3D40` | | | Charcoal, brick format; Argelith [AL3] (colour inferred) |
| Turntable surface | `#5F6266` | | ring `#8A8E92` | Grey hexagonal tiles in a steel ring (colour inferred) |
| Ceiling | `#1E1F21` | | | Black mesh grid shaped "to resemble the vehicle's grille" [AL3][RD] |
| Ceiling LEDs | `#FFF1DE` | | | Linear strips running north–south (sample #E6DED5) |
| Light-grey steel beams | `#B9BCBD` | | | (inferred) |
| Lift pit edge trim | `#E0B030` | | | Gold-yellow (inferred value) |
| Cabinets | `#F0F0EC` | | pulls `#C9A35A` | White, with gold pulls; workbenches match the car's colour [AL3] |
| Red brick paving (end plazas and aprons) | `#7E4632` | `#A96446` | `#B8704E` | Running bond. Sample #A86C4A (photo 54). |
| Concrete paver slabs (south walk) | `#B7B2A4` | `#CFC9BB` | `#E6DED0` | Sunlit sample #D1BEAA (photo 54) |
| Brick bands in the concrete | `#8B5641` | | | |
| Granite (steps, seat walls, blocks) | `#8F8370` | `#B5A185` | `#CFC2A8` | Sample #CBB7A4 (photo 54) |
| Gravel terrace | `#4C483D` | `#6A675E` | | |
| Lamp posts | `#18191A` | | | Black |
| Terrace furniture | `#F0F0EE` | | | White perforated metal |
| Interior wall glow at night | `#E9DFD2` | | | |

Raw wall samples:

- #EDE6D6 in sun, and #AEABA2–#B9B5AA in indirect light (photo 34, overlay 62 checked).
- #908784–#A09A96 on the south wall with tree shadows, in winter (photo 54, overlay 64 checked).

The main value is set between those two groups.

### Openings

- **North wall:** fully glazed for its whole length.
  - 7 bays of about 1.8 m (about 12.6–12.9 m in total) with black exterior mullions.
  - A transom line at about 2.8 m, with upper panes about 0.95 m tall up to the soffit.
  - This is the display face toward the lawn (photos 31, 33, 40, 43).
- **East and west ends:** one large glass pivot door at each end [AIA][BD].
  - Each door sits **off-centre toward the north**. The opening is about 4.3–4.5 m wide and 3.0–3.3 m tall. The door
    is a single glass panel in a white frame with a grid of about 5 × 4.
  - **Open:** the panel swings up to horizontal at about head height. Outside, it projects as a glass canopy (photo
    54, east end). Inside, it sits overhead (photo 52). So the pivot axis is part-way up the door (inferred).
  - Rough Draft says the doors "pivot upwards" [RD]. The alumni story calls them "hydraulic-powered, bi-fold" [AL3],
    but every photo shows a single panel.
  - The south part of each end is two solid panels (about 1.2–1.4 m each) with the clerestory above.
  - Door spans (inferred): z about 130.85 to 135.25, centre z about 133.0, at x -52.1 (east) and x -64.9 (west).
- **South wall:** about 9–10 solid panels, each about 1.2–1.4 m wide and 2.7 m tall, with a continuous dark clerestory
  band of about 0.9 m above.
  - **Engraving** at about 1.5 m, in two lines, with the second line indented:
    - "I'M A RAMBLIN' WRECK FROM GEORGIA TECH"
    - "AND A HELL OF AN ENGINEER"
  - It is shallow and shows only in front light. The photographer needed a strobe to bring it out [APA] (photos 38,
    54).
- **Roof:** no openings.

### Interior (visible through the glass)

- **East half:** a **turntable** just inside the east door, about 4.4 m across (inferred). It has grey hexagonal tiles
  in a steel ring and is donated by the late Jim Ellis [GB].
  - The car is shown there, rotated to face any way (photos 21, 50, 51). "A slowly spinning turntable" [AIA].
- **West half:** an **automated hydraulic vehicle lift** [AIA][GTF], set in a floor pit edged with gold-yellow trim
  (photos 21, 44, 48, 55).
- **Along the walls** [AL3]:
  - White cabinets with gold pulls and a sink along the north wall's west half.
  - Grey closets and a blue display case along the south wall. One closet is sized for the inflatable "Big Buzz".
  - Display shelves, including the retired wooden Wreck shield (photo 53).
- **Ceiling and floor:** the black mesh ceiling grid with linear LEDs running north–south, light-grey steel beams
  above, and charcoal tiles.
- **Safety and security:** gas and exhaust sensors, an underground exhaust system, cameras, alarms and swipe-card
  access [AL3].
- **Outside:** a car-wash station [AL3][GTN]. Its location was not identified in photos.

### Signature features, ranked by what reads from 20–60 m away

1. **A thin white roof plate floating over a small glass box,** with a deep 1.8 m overhang all round. The edge is a
   knife line about 0.15 m thick, and the soffit slopes up toward it.
2. **The gold-and-white car on show inside,** or parked at an open end door. At night the whole box glows warm white.
3. **The fully glazed north face:** 7 tall bays with black mullions and a transom line. It is dark and reflective by
   day.
4. **The raised end doors** as glass canopies sticking out at the east and west ends (only when open).
5. **The south face:** solid light-grey panels with a dark clerestory strip above. The engraved lyric reads only
   within about 10 m in front light.
6. **The ground plane:**
   - red brick plazas and aprons at both ends
   - a concrete walk with brick bands along the south
   - granite steps, seat walls and blocks
   - a gravel terrace with white chairs and loungers on the north side
7. **Small black pole lights,** a traditional black lantern post at the south-west, and a low white monument sign
   north-east of the building reading "Reck Garage" (use plain text).

### Site and surroundings (from OSM and photos)

- **North:**
  - Just in front of the glass: a gravel terrace with white perforated chairs, tables and loungers.
  - Below it, three granite steps and a tall granite step or seat wall drop to a small lawn, about 0.9 m lower
    (inferred, photos 37, 40). The AIA text mentions "a small lawn" the club uses for events [AIA].
  - An east–west footway at z 114.5 (way/1258392322, x -64 to -43.4).
  - Bicycle parking further north (way/1258392329, x -61 to -48.6, z 96–112; seen in photo 42).
  - Outdoor seating beyond that (way/1453498887, z 77–94).
  - A water tap (node 12184996907) at (-60.7, 111.0).
- **East:**
  - A red brick apron outside the east door.
  - A north–south cycleway at x about -43.4 (way/1258392320, z 89–140), continuing south as a footway
    (way/1258392321, x -43.8, z 140.4–153.8).
- **South:**
  - A concrete-and-brick-band walk along the wall, with the cycleway at z about 140.4 (way/43734730, x -84.5 to
    -43.8).
  - Then grass (way/1453230955, z 142–156), then Ferst Drive.
- **West:**
  - A large red brick plaza in running bond (photo 42).
  - A grass strip (way/1453230956, x -84.7 to -66.8, z 112–113.8).
  - The black lantern post at the south-west corner (photo 54).
- Shade trees and seating plazas surround the building [AIA].

### Game anchors (suggested, inferred)

- **`wreckHome`** on the turntable:
  - pos **x -55.0, z 133.0**, which is lat 33.773457, lon -84.397924, at floor level.
  - yaw **90° (π/2, facing east)**, out of the east door.
  - The turntable could turn the car to face the door before it drives out. The real one rotates "to face in any
    direction" [APA].
- **Alternative** on the east apron, outside the door: pos x -47.5, z 133.0, yaw 90°. Photo 54 shows the car parked
  there.
- **The lift** is centred at about x -61.5, z 133.0 (inferred).

### Viewpoints (ground level, eye height 1.6 m above local ground)

1. **North lawn, frontal.**
   - At x -58.5, z 115.0 (lat 33.77362, lon -84.39796), on the footway.
   - Heading 175°, looking south; the Coca-Cola tower sits about 20° left of centre.
   - The footway is about 0.9 m below the garage floor (inferred).
   - Matches photos 31, 32 and 33.
2. **East end.**
   - At about x -30.0, z 131.0 (lat 33.773475, lon -84.397654).
   - Heading about 268°, looking west at the east door.
   - Matches photos 34, 35 and 50.
3. **South-west, along the engraved wall.**
   - At about x -72.0, z 141.0 (lat 33.773385, lon -84.398108), on the south walk.
   - Heading about 70°, looking east-north-east along the south wall toward the east end.
   - Matches photo 54 and the right-hand parts of photos 37 and 38.

### Night

- **Inside:** "showroom-quality lighting" [GTF].
  - Linear warm-white LEDs run north–south in the black mesh ceiling, so the glass box glows warm (photos 31, 39,
    43).
  - The car is shown inside, but the ceiling light does not light the car well on the turntable [APA]. A soft fill
    light on the car would match the published photos, which were light-painted.
- **Outside:** small black modern pole lights around the paving, the black lantern post, and the white monument sign.
  - The roof edge and soffit pick up light from inside.
  - The Coca-Cola tower's red script sign glows in the distance behind it (photos 31, 43).
- **Sky in the twilight photos:** about `#275AA7`. This is a reference only, not a material.

### Inferred (garage)

- The enclosure and roof sizes, which are reconciled from 1,000 sf and the 6 ft overhang.
- All heights.
- The door pivot position and the door spans.
- The turntable diameter, and the lift and turntable centres.
- The lawn level.
- The solar-panel layout.
- The wall-panel material.
- The hex values marked inferred in the table.
- The `wreckHome` pose.

### Open questions (garage)

- Where should the Wreck spawn: on the turntable inside the east door, or outside on the east apron or the west
  plaza?
- Should the glass end doors animate open (pivot up into canopies) when the player drives the Wreck in or out, or
  should they stay open?

### Photos viewed (garage)

These are photos 31–64, with paths relative to REFS. URL prefixes:

- **AIA Georgia (Garey Gomez):** `https://storage.googleapis.com/hu6g4al9cdte0xah/sites/8/2024/05/`
- **Square Feet Studio:** `https://cdn.prod.website-files.com/5fda7c5c76c2e0a7af32f01e/`
- **AP Almanac:**
  `https://media.apalmanac.com/wp-content/uploads/2024/09/apalmanac-garey-gomez-ramblin-reck-potw_NNNN.jpg`
- **GT Alumni:** `https://www.gtalumni.org/web-images/stories-and-traditions-images/`

31. `g_sfs_main.jpg` — Square Feet Studio prefix + `68b1b209d65200f75e4f4969_SFS_RamblinReckGarage-Web-main.jpg`
    (2000 px wide; downscaled to 1280).
    - Showed: a frontal view of the glazed side at twilight, lit inside with the car on show; the thin white roof
      plate; a distant tower with a red script sign behind.
    - Changed: the orientation (with crop 59), the night look, and the north bay count.
32. `g_apa_0012.jpg` — AP Almanac, `_0012`.
    - Showed: the same image as 31.
    - Changed: nothing new.
33. `g_aia_02.jpg` — AIA prefix + `02_Garey-Gomez-1200x800.jpg`.
    - Showed: the north glass side by day, the Coca-Cola tower behind, and the car parked outside.
    - Changed: the day glass colour, the black mullions, the transom height and the terrace furniture.
34. `g_aia_main.jpg` — AIA prefix + `Ramblin-Reck-Garage-2023-Garey-Gomez-1200x800.jpg`.
    - Showed: the east end by day: the door off-centre to the north in a white frame, the red brick apron, and the
      sloping soffit with diagonal corner seams and a knife-edge fascia.
    - Changed: the end elevation, the door size and the roof-edge form. Overlay 62 checked.
35. `g_apa_0004.jpg` — AP Almanac, `_0004`.
    - Showed: the same view as 34.
    - Changed: nothing new.
36. `g_apa_0008.jpg` — AP Almanac, `_0008`.
    - Showed: the same view as 34.
    - Changed: nothing new.
37. `g_aia_03.jpg` — AIA prefix + `03_Garey-Gomez-1200x800.jpg`.
    - Showed: granite steps and seat walls, and at the right the engraved south wall above the paver walk.
    - Changed: the level change to the lawn, and the south walk paving.
38. `g_apa_0005.jpg` — AP Almanac, `_0005`.
    - Showed: the south wall with the engraving made legible by a strobe.
    - Changed: the exact engraved text and its layout, and the panel count.
39. `g_aia_07.jpg` — AIA prefix + `07_Garey-Gomez-1200x800.jpg`.
    - Showed: a roof-corner close-up over brick paving, plus a twilight view of the north side.
    - Changed: the fascia thickness, the soffit seams, the brick colours, and the night look. Overlay 63 checked.
40. `g_sfs_01.jpg` — Square Feet Studio prefix + `68b1b20c4bb830b42919a3ab_SFS_RamblinReckGarage-Web-01.jpg`.
    - Showed: the north-west corner by day.
    - Changed: it showed the west end matches the east end; the gravel terrace with white furniture.
41. `g_apa_0003.jpg` — AP Almanac, `_0003`.
    - Showed: the same image as 40.
    - Changed: nothing new.
42. `g_apa_0006.jpg` — AP Almanac, `_0006`.
    - Showed: the west end with the red brick plaza in running bond, the car driving out of the west door, and bicycle
      parking to the north.
    - Changed: the west plaza; both doors are used.
43. `g_apa_0011.jpg` — AP Almanac, `_0011`.
    - Showed: the north side at twilight with the Coca-Cola sign in the distance, a white monument sign north-east of
      the building, and a plaque inside the north glass.
    - Changed: the night look and the sign position (crops 60, 61).
44. `g_aia_04.jpg` — AIA prefix + `04_Garey-Gomez-1200x800.jpg`.
    - Showed: the interior from the west end.
    - Changed: the interior layout, the ceiling grid and LEDs, and the floor tiles.
45. `g_apa_0009.jpg` — AP Almanac, `_0009`.
    - Showed: the same image as 44.
    - Changed: nothing new.
46. `g_aia_06.jpg` — AIA prefix + `06_Garey-Gomez-1200x800.jpg`.
    - Showed: the interior looking west, with the car on the lift and the spare-tyre shield (crop 24).
    - Changed: the cabinets and closets along the walls.
47. `g_apa_0010.jpg` — AP Almanac, `_0010`.
    - Showed: the same image as 46.
    - Changed: nothing new.
48. `g_gt_001.jpg` —
    `http://tlwarc.hg.gatech.edu/sites/default/files/styles/740xx_scale/public/images/Reck%20Garage-001-web.jpg?itok=vr3j-eAM`.
    - Showed: the interior and the lift pit.
    - Changed: the pit's gold-yellow trim.
49. `g_gt_034.jpg` —
    `http://tlwarc.hg.gatech.edu/sites/default/files/styles/740xx_scale/public/images/Reck%20Garage-034-web.jpg?itok=pqk3fnCF`.
    - Showed: the ribbon-cutting on 7 March 2023.
    - Changed: nothing on the geometry.
50. `g_gt_r10400.jpg` —
    `http://hg.gatech.edu/sites/default/files/styles/740xx_scale/public/images/23-R10400-P41-002-Web%20Use%20-%201%2C000px.jpg?itok=9Ra0AXLI`.
    - Showed: the east end in winter, with the car on the turntable just inside the open east door.
    - Changed: the turntable position and the `wreckHome` suggestion.
51. `a_alumni_garage_30.jpg` — GT Alumni prefix + `2023_01_20_reckgarage-30.jpg`.
    - Showed: the car on the turntable with hexagonal tiles; front detail; the driver's door open; an ochre pennant.
    - Changed: the turntable surface and the front details (crop 23).
52. `a_alumni_garage_101.jpg` — GT Alumni prefix + `2023_01_20_reckgarage-101.jpg`.
    - Showed:
      - an indoor front close-up of the car
      - the raised glass door overhead, a white-framed grid seen from below
      - a golden-amber pennant reading "...WITH GEORGIA" in the foreground
      - grey closet doors behind
    - Changed: the pennant colour (overlays 29, 30) and the opened-door position.
53. `a_alumni_garage_1371.jpg` — GT Alumni prefix + `2023_01_20_reckgarage-1371.jpg`.
    - Showed: the retired wooden Wreck shield with a helmeted yellow jacket on display.
    - Changed: an optional display prop.
54. `a_alumni_garage_154.jpg` — GT Alumni prefix + `2023_01_20_reckgarage-154.jpg`.
    - Showed:
      - a view from the south-west of the engraved south wall under a deep soffit
      - the dark clerestory band
      - the east door raised as a glass canopy
      - the car parked just outside the east door with both pennants
      - the black lantern post and a granite block
    - Changed: the clerestory height (about 0.9 m against 2.7 m panels), the wall-colour range, the raised-door
      canopy, and the paving and granite samples. Overlay 64.
55. `a_alumni_garage_139.jpg` — GT Alumni prefix + `2023_01_20_reckgarage-139.jpg`.
    - Showed: the interior looking east, with the lift pit, cabinets and grey closets.
    - Changed: it confirmed the interior layout.
56. `aerial/z20_garage_grid.jpg` — my mosaic of Esri World Imagery z20 tiles x 278459–278462, y 419666–419669, with a
    10 m grid and the OSM outline drawn on. Tile URL:
    `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/20/{y}/{x}`.
    - Showed: a construction-era roof matching the OSM outline.
    - Changed: the plan position.
57. `aerial/z20_bing_grid.jpg` — my mosaic of Bing aerial tiles for the same area. Tile URL:
    `https://ecn.t1.tiles.virtualearth.net/tiles/a{quadkey}.jpeg?g=14000`.
    - Showed: older imagery from before the garage was built.
    - Changed: nothing.
58. `aerial/z20_roof_crop.jpg` — crop of 56.
    - Showed: the bright roof against the paving.
    - Changed: the roof measurement (16.4 × about 11.0 m).
59. `crops/sfsmain_tower.jpg` — crop of 31.
    - Showed: a red "Coca-Cola" script sign on a tower behind the garage.
    - Changed: it identified the tower as One Coca-Cola Plaza, about 156° from the garage. So the cameras of 31, 33
      and 43 face south-south-east and the glass side faces north.
60. `crops/apa11_sign.jpg` — crop of 43.
    - Showed: a white monument sign reading "Reck Garage" with "3?? Ferst Drive"; the digits are unreadable.
    - Changed: the sign text; no address number.
61. `crops/apa11_plaque.jpg` — crop of 43.
    - Showed: the plaque inside the north glass, which reads "RECK GARAGE ... Presented by the Wallis Family in Memory
      of W. Barry Wallis, ME 1968".
    - Changed: it confirmed the donor.
62. `crops/sample_aiamain.jpg` — my overlay on 34.
    - Showed: the boxes on the wall panel, fascia and soffit.
    - Changed: it confirmed those samples.
63. `crops/sample_aia07.jpg` — my overlay on 39.
    - Showed: the boxes on the brick and fascia.
    - Changed: it confirmed those samples.
64. `crops/sample_g154.jpg` — my overlay on 54.
    - Showed: the wall boxes on the south wall and on the east corner panel, the soffit box in shadow, and the granite
      and brick-plaza boxes in place. The fascia box had fallen on the soffit, and the brick-band box on the concrete.
    - Changed: the wall main value was lowered; the granite and brick values were confirmed; the fascia and
      brick-band samples were discarded.

**Not opened, so not described anywhere above:**

- `g_sfs_02.jpg`, `g_sfs_03.jpg` and `crops/aia07_tower.jpg`.
- The sample overlays `sample_fixed`, `sample_clemson`, `sample_hc2012`, `sample_tt2011`, `sample_g30`,
  `sample_aia03`, `sample_aiamain2`, `sample_g2026front`, `sample_g30front` and `sample_g101c`.
- The individual aerial tiles, and the failed USGS tiles (HTML error pages).

**Never downloaded:**

- Rough Draft photos 02, 04 and 05 (the campanile agent viewed those).
- Gilbane's photo 020.
- The AIA Aspire gallery.
- Alumni photo 132.

---

## Sources

- [WP] Wikipedia, "Ramblin' Wreck", wikitext through the API:
  https://en.wikipedia.org/w/api.php?action=parse&page=Ramblin%27_Wreck&prop=wikitext&format=json&formatversion=2
- [WPA] Wikipedia, "Ford Model A (1927–1931)", infobox, through the API with redirects.
- [TR] Georgia Tech Traditions, "The Ramblin' Reck": https://traditions.gatech.edu/ramblinreck.html
- [TRP] Georgia Tech Traditions, "Ramblin' Wreck Parade": https://traditions.gatech.edu/reckparade.html
- [AL1] GT Alumni Association, Ramblin' Wreck traditions page with driver stories:
  https://www.gtalumni.org/news/georgia-tech-traditions/ramblin-wreck.html
- [AL2] GT Alumni, "A Ramble Through Wreck History" (2019):
  https://www.gtalumni.org/news/2019/a-ramble-through-wreck-history.html
- [AL3] GT Alumni, "A Dream Garage Comes True" (2023):
  https://www.gtalumni.org/news/2023/a-dream-garage-comes-true.html
- [GTN] GT News, "A Dream Garage Comes True", 9 March 2023:
  https://news.gatech.edu/news/2023/03/09/dream-garage-comes-true (JSON: https://tlwarc.hg.gatech.edu/node/666560/json)
- [GTF] GT Facilities, "Campus Environment Evolves and Adapts", 20 February 2023:
  https://hg.gatech.edu/node/665964/json
- [GTW] GT, "The Woman Behind the Wheel of a Georgia Tech Icon", 18 March 2020:
  https://hg.gatech.edu/node/633662/json
- [COE] GT College of Engineering, "The Origins of Georgia Tech's Mechanical Mascot", December 2023:
  https://coe.gatech.edu/news/2023/12/origins-georgia-techs-mechanical-mascot
- [GB] Gilbane news release:
  https://www.gilbaneco.com/about/whats-new/news/gilbane-completes-georgia-techs-reck-garage-serving-as-home-to-the-institutes-iconic-mascot/
- [AIA] AIA Georgia project page (2024 awards): https://aiaga.org/?p=16153
- [ASP] AIA Aspire gallery entry (text only): https://aiaaspire.secure-platform.com/site/gallery/rounds/82003/details/10626
- [BD] America ByDesign feature: https://www.bydesign.global/america-features/ramblin-reck-garage
- [APA] AP Almanac, photographer Garey Gomez on the shoot:
  https://apalmanac.com/potw/garey-gomez-photographs-georgia-techs-mascot-the-ramblin-reck-and-its-new-permanent-home-186434
- [RD] Rough Draft Atlanta, 7 July 2024:
  https://roughdraftatlanta.com/2024/07/07/perspectives-in-architecture-georgia-techs-ramblin-reck-showcased-in-net-zero-garage/
- [BM] GT Facilities 2025 basemap PDF (building list "213 Reck Garage"):
  https://facilities.gatech.edu/system/files/forms_files/2025Basemap-11x17Published.pdf
- [OSM] Project file `data/raw/osm_core.json`: way/1280334945 and the neighbouring ways named above.
- [WS] Web-search summaries; their pages were not opened. They covered:
  - Model A track (56 in) and tyre size (4.75-19), from ConceptCarz, Mac's Auto Parts and The Henry Ford
  - the Savoy replica listing (155 in)
  - the horn mechanism (MTFCA forum and parts listings)
  - Architizer's door description
  - AIA award names
  - building 213 on the campus map
  - commencement
- **Tried and unusable:**
  - macsautoparts.com/modela_specs redirected to a catalogue.
  - ece.gatech.edu "woman behind wheel" (2023) returned "Access denied".
  - news.gatech.edu/features/wreck-driver had no article text.
  - architizer.com and archello.com pages were nearly empty.

## Conflicts between sources

| Fact | Version A | Version B |
|---|---|---|
| Repaint to the current Lincoln old gold | 1973 [TR] | 1974 [WP] |
| Reck Club becomes sole caretaker | 1967 [TR][GTW] | 1968 [WP][AL1][AL2] (WP: transition 1964–67) |
| Johnson returns the $1,000 | 1983 [TR] | 1984 [WP] |
| Debut crowd | 43,501 [WP][RD] | 43,502 [TR] |
| First driver | Dekle Rountree drove it onto the field [WP][TR] | Henry Sawyer, IE 64 [AL2] |
| 2007 accident date | 15 June [WP] | 22 June [WP] |
| Pete George's class | IE '47 [WP][TR] | IE 44 [AL2] |
| Garage doors | glass pivot doors that pivot upward [AIA][BD][RD] | "hydraulic-powered, bi-fold" [AL3] |
| Architect's name | Square Feet Studio [AIA][BD][RD][APA][AL3] | "Square Foot Studio" [GB] |

The photos favour the first column for the doors.

## IP and logo cautions

DESIGN.md: "Unofficial fan project ... No official seals or logos." The real car and building carry several official
marks. Suggested stand-ins:

- **The interlocking "GT" door decal:** a plain white rounded monogram plate or simple block letters with a black
  outline, at the same size (about 0.47 × 0.25 m). Do not copy the interlock.
- **The 1952 Yellow Jacket decals and the landau medallion:** a generic stinger or bee silhouette, or leave them
  plain.
- **The spare-tyre shield** ("GEORGIA / T / TECH" with a yellow jacket): a plain brown shield with no lettering.
- **The Ford oval:** a blue oval with no text.
- **The GT monument sign:** a plain white slab reading "RECK GARAGE" in a neutral face. Leave out the GT logo and the
  number.
- **"Ramblin' Wreck"** is a phrase the Institute has trademarked [WP]. DESIGN.md already uses the name; that is the
  user's call.
- **The pennant slogans** are open question 2 under the car.
- **The engraved line** is from the traditional fight song, "Ramblin' Wreck from Georgia Tech". It dates from the
  early 1900s and is probably public domain (inferred; no source checked).

## Corrections from the builders (photo-checked)
- Photo 54 was taken from the south-east of the Reck Garage, not the south-west.
