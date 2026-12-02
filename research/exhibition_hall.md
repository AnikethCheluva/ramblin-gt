# Exhibition Hall, The Pavilions, the Dunkin' / Jimmy John's café and IC Lawn

Landmark 19 in DESIGN.md: "Exhibition Hall ('the exhibiton center') and the plaza beside it 'with the dunkin donuts and the jimmy johns'".

## How to read this file

- Local metres: x = (lon + 84.39733) x 92530.6 (+x east), z = -(lat - 33.77466) x 110574 (+z south). Origin = centre of Tech Green.
- "OSM" heights are from `data/world.json` (`h` in decimetres, divided by 10 here).
- "Real" heights are my estimates from ground photos (people, doors and storeys as scale). No published height was found for any of these buildings, so every real height here is **inferred** (stated with the reasoning).
- Colours: medians sampled with PIL from sunlit or evenly lit photo areas, then nudged slightly cleaner and more saturated, as the task asks. Raw samples are given where they differ a lot (many source photos are shaded or blue-tinted by sky).
- REFS = `/private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/exhibition_hall/` (outside the project; not committed).
- Google Maps user photos were looked at in the built-in browser only. They were **not saved**, so they have no local path.

## Quick answers

- **What the user means:** the Campus Center **Phase I** precinct on the west side of campus. It has three parts: the **Exhibition Hall** (big silver two-storey event hall), **The Pavilions** (two small one-storey buildings: Paper & Clay and the BuzzCard Center), and a small **café building** now shared by **Dunkin'** and **Jimmy John's** (formerly Rising Roll). They sit along the **Experiential Path**, a wide concrete promenade with red-brick bands. **IC Lawn** is directly north of the café, against the Instructional Center.
- **Opened:** summer 2020 (the first Exhibition Hall events were on 31 Aug 2020). Before that the site was a surface parking lot (Esri Wayback imagery from 2020 still shows cars).
- **Architects:** Cooper Carry with Workshop Architects. Landscape: OLIN. Design-build: Gilbane. Structural: Uzun + Case. MEP: Newcomb & Boyd. Civil: Eberly.
- **OSM is wrong on height for all five buildings.** The Exhibition Hall is too low (OSM 9 m, real about 12.5 m). The Pavilions and the café are far too high (OSM 11-13 m, real about 5-7 m). The Exhibition Hall is the tall one; everything else is one storey.
- **One look:** silver vertical ribbed metal skin, charcoal bands, big glass with diagonal steel bracing, a forest of tall aluminium vertical fins on the NW corner, and light-grey steel porches with sloped roofs. The plaza is red-brick herringbone (at the hall entry) and concrete with brick bands (the path).

---

## Exhibition Hall

- **Identity**
  - Official name: Exhibition Hall (Georgia Tech Campus Center, Phase I). Address: 460 Fourth Street NW, Atlanta GA 30332. Students call it "Exhibition Hall" or "the ex hall" (DESIGN.md quotes the user as "the exhibiton center").
  - Opened in 2020 (ribbon cutting summer 2020; events from 31 Aug 2020).
  - Architect: Cooper Carry + Workshop Architects; landscape OLIN; Gilbane design-build.
  - OSM: **w837935643** (`building=yes`, name "Exhibition Hall", `building:levels=2`, h 9.0 m).
  - Centroid lat 33.774597, lon -84.401664. Local x -401, z 7. Bbox x[-439,-360] z[-20,33] (about 79 x 53 m).
- **Size**
  - Footprint: OSM 3,887 m². Sources: GT 46,000 sf gross; Cooper Carry 50,384 SF. Two storeys over part of the plan, so the gross area agrees with a footprint of about 3,900 m².
  - Floors: 2 (a double-height ballroom with a second-level prefunction balcony and meeting rooms).
  - Main roof (parapet / eave of the metal box): **about 12.5 m (inferred)**. Reason: in gil_06 the ground-floor storefront is about 1/3 of the facade height at the same depth, and the ground floor is a tall about 4.5 m storefront plus a about 1 m charcoal band; the upper glass storey is a similar height.
  - Highest point: the tips of the vertical fins and the porch-roof ridge, **about 13.5-14 m (inferred)**. The fins rise above the roof line in gil_03.
  - OSM height 9 m: **wrong, too low** by about 3.5 m.
- **Massing and roof**
  - One long rectangular box, long axis roughly E-W, with a low-slope roof that reads white/light grey from above (hg_render_aerial; satellite).
  - Big **porch on the north and east sides**: a light-grey steel frame carrying a **mono-pitch roof** that slopes down and away from the building (gil_06, hg_eh5). The underside is a light ribbed metal deck with ceiling fans and downlights. The porch high side is near the main roof; the low outer eave is **about 5.5-6 m (inferred**, scaled from people in gil_06).
  - A **cantilevered balcony** (the second-floor prefunction porch) projects under the porch roof at the NE entry. It has cable rails and a stair down to the plaza.
  - **NW corner: vertical fin screen.** Tall, thin aluminium blades stand on a steel frame about 2-3 m outside the north and west faces and run the full height. Their tops are staggered and pointed, and they read like a comb against the sky (gil_03, aia_8, sc_eh1).
- **Materials and colours**
  - Silver vertical ribbed metal panel (main wall): `#B4BBC2` sunlit, `#9AA3AC` mid, `#808C97` shade (raw sample, gil_03).
  - Aluminium fins: `#C9CED3` sunlit face, `#A7B0B8` side, `#5E6E86` shade (raw, blue sky reflection).
  - Charcoal flat panel bands (floor-line and parapet band): `#3E3F46`, `#4A4B52`, `#2F3036` (raw `#443945` at dusk, gil_06).
  - Light-grey painted steel (porch columns, beams, stair): `#C8CBCD`, `#B5B9BC`, `#9EA4A8` (raw `#C3C3C3` from the matching café porch in sc_pav1).
  - Porch soffit, ribbed metal deck: `#C9C6BC`, `#B7B3A8`, `#A29F94`.
  - Glass: `#3E4F5C` day (DESIGN.md value fits), `#2C3640` deep; strong reflections of sky.
  - Roof membrane: `#D9D9D4` (white TPO, inferred from the aerial render and satellite; satellite gives plan only, so the tone is approximate).
  - Red brick herringbone paving at the NE entry: `#9C5440`, `#8A4A38`, `#B0644C` (raw `#6E4937` at dusk, so lifted to sunlit).
  - Red brick plinth wall at one corner (seen in sc_pav1 background): about `#9A4B36` (DESIGN.md GT brick wall).
- **Openings**
  - Ground floor: continuous aluminium storefront along the north and east porch sides, with glass doors in groups and **operable glass garage doors** (overhead sectional, full-glazed) that open the ballroom to the porch.
  - Upper floor: tall glass curtain walls with **diagonal steel X / single diagonal braces** visible behind the glass (gil_06).
  - West and south faces: mostly solid ribbed metal with a few tall slot windows (inferred from aerial photos aia_8 / sc_eh1; not seen close up).
- **Signage**
  - Raised individual letters **"EXHIBITION HALL"** on the fascia of the cantilevered balcony at the NE entry (gil_06, hg_eh5). Light lettering on a dark grey fascia.
  - Monument pylon by the entry plaza: a white/light-grey rectangular post with a dark top panel; text **"Exhibition Hall"** and below it "460 Fourth Street" (gil_06 crop). The top panel carries the GT institutional mark; **the game shows plain lettering only, no logo.**
  - No other exterior signs seen.
- **Surroundings**
  - North and east: the Experiential Path and the NE brick entry plaza; The Pavilions are about 10-20 m east.
  - South: three **above-grade rainwater cisterns** (tall cylinders) and service yard (from GT sustainability text; position only roughly known, inferred about x -400, z 40).
  - West / south-west: Ferst Drive NW bends around the site (about 40-50 m away). Tech Parkway is farther south.
  - North-west: ISyE Annex (w42872634) and the Groseclose Building.
  - Planting: OLIN meadow beds with native grasses and shrubs, ipe-wood decks and benches, gravel bike parking with steel loop racks along the north side (gil_03).
- **Signature features (most visible first, 20-200 m)**
  1. The tall fin screen on the NW corner, staggered pointed tops (reads from 200 m).
  2. The silver ribbed box with a charcoal band at the upper floor line.
  3. The big light-grey porch with a mono-pitch roof on the north and east.
  4. The cantilevered balcony with "EXHIBITION HALL" letters and the open stair.
  5. Upper-level glass with diagonal steel braces, glowing at night.
  6. Red-brick herringbone entry plaza with the white pylon.
  7. Operable glass garage doors under the porch.
  8. Ipe decks, gravel bike area, meadow beds.
- **Viewpoints**
  1. **From Ferst Drive (SW), looking NE:** lat 33.773982, lon -84.402085; x -440, z 75; eye 1.7 m; heading 30°. Matching photo: none from exactly here (inferred view of the solid south/west sides and cisterns).
  2. **From the NE brick entry plaza, looking WSW:** lat 33.774859, lon -84.401113; x -350, z -22; eye 1.7 m; heading 240°. Matching photos: gil_06 (dusk), hg_eh5, hg_render_entry.
  3. **From the Experiential Path near the café, looking W:** lat 33.774995, lon -84.400627; x -305, z -37; eye 1.7 m; heading 255°. Matching photo: sc_pav1 / gil_02 / aia_2 (the hall's sloped porch is in the background).
  4. **Wide, elevated from the NW, looking ESE (from the ISyE side):** lat 33.775200, lon -84.402560; x -480, z -60; eye about 20 m; heading 115°. Matching photos: aia_8, sc_eh1 (fins in front of the Midtown and Downtown skyline). gil_03 is a ground view of the same corner, from about x -430, z -40, heading 120°.
- **Night**
  - Warm-white downlights in the porch soffit and under the balcony (gil_06). The double-height glass glows with cool-white interior light, and the diagonal braces show as dark lines. The fins are lit from below only weakly (inferred). GT lantern-style black lamp posts along the path.
- **Interior notes for deployment 2 (brief)**
  - Midtown Ballroom (double-height, minimal finishes, exposed steel and deck), Level 1 prefunction, Level 2 meeting rooms (Large / Medium "203") and the upper prefunction porch. Renders and photos exist on hg.gatech.edu (EXHALL INTERIOR LOOKING NW, LEVEL 1 PREFUNCTION, LARGE MEETING ROOM, MEDIUM MEETING ROOM 203). Not researched in detail here.

---

## The Pavilions (Pavilion West and Pavilion East)

- **Identity**
  - Official name: The Pavilion(s), Georgia Tech Campus Center Phase I. GT building number 216. Address 410 Fourth Street NW.
  - **Pavilion West = w974793133** ("The Pavilion", h 12.4 m): **Paper & Clay** (student art and craft store / studio).
  - **Pavilion East = w974793134** ("The Pavilion", h 12.7 m): **BuzzCard Center** plus Housing & Residence Life and Cultivate Well-Being offices (earlier Student Engagement).
  - Opened 2020; same design team (Cooper Carry "New Pavilion 9,100 SF").
  - West centroid: lat 33.774814, lon -84.400972; x -337, z -17; bbox x[-352,-322] z[-25,-10].
  - East centroid: lat 33.774778, lon -84.400551; x -298, z -13; bbox x[-314,-282] z[-24,-2].
- **Size**
  - Footprints: OSM 417 m² (W) + 497 m² (E) = 914 m² (about 9,840 sf; Cooper Carry 9,100 SF).
  - Floors: 1.
  - Main roof: **about 5.5 m (inferred**; one tall storey with storefront, same family as the café in the Google Jul 2021 photo).
  - Highest point: raised ribbed-metal clerestory / roof monitor **about 7 m (inferred)**.
  - OSM 12.4 / 12.7 m: **wrong, too high** by about 6 m.
- **Massing and roof**
  - Low single-storey boxes with low-slope roofs. A narrower raised clerestory monitor runs along the roof. Flat porch canopies on slender light-grey columns face the Experiential Path.
- **Materials and colours**
  - Dark slate / charcoal panel walls: `#4A5260`, `#3E4652`, `#5A6370` (raw `#3C4D79`, blue-shifted by sky in sc_pav1).
  - Red brick base or wall panels: `#9A4B36`, `#8A4232`, `#A85A41` (DESIGN.md GT brick fits; raw sample was in shade).
  - Silver ribbed metal on the clerestory: `#B4BBC2`.
  - Light-grey steel columns and canopy fascia: `#C8CBCD`.
  - Storefront: light grey aluminium `#C0C4C7`, glass `#3E4F5C`.
- **Openings:** full-height storefront glass toward the path, with glass doors (sc_pav1 background, aia_2). Other faces not seen close (inferred: mostly solid panel).
- **Signage:** none seen on the exterior that I could read. (Paper & Clay and BuzzCard Center signs probably exist but were not seen.)
- **Surroundings:** Exhibition Hall to the west; the Experiential Path along the north side; the café across the path to the north-east; OLIN garden bed w1446419849 between Pavilion West and the café (x[-354,-325] z[-52,-38]).
- **Signature features:** (1) dark low boxes against the silver hall; (2) light-grey flat canopies on thin columns; (3) clerestory monitor; (4) red brick panels; (5) big storefront glass.
- **Viewpoint:** from the café porch looking W/SW (x -305, z -37, eye 1.7 m, heading 235°): sc_pav1 / gil_02 / aia_2 show a Pavilion's dark wall, brick base and glass at the left edge.
- **Night:** warm interior light through storefronts; canopy downlights (inferred).
- **Interior notes for deployment 2:** Paper & Clay store, BuzzCard service counter. Not researched.

---

## The café: Dunkin' + Jimmy John's (former Rising Roll)

- **Identity**
  - Cooper Carry "New Café 2,200 SF". Opened 2020 as **Rising Roll** (Google listing: 403 4th St NE #215, now "permanently closed"). Since about **Feb 2024** it houses **Dunkin'** and **Jimmy John's**, which share one interior and counter (Feb 2024 banner "JIMMY JOHN'S / NOW OPEN / DUNKIN'").
  - OSM splits it into two ways: **Dunkin' = w1258405684** (west half, h 11.4 m) and **Jimmy John's = w974793135** (east half, h 11.1 m). Model them as **one building**.
  - Address confusion: Dunkin' lists 460 4th St NW 30313 (the Exhibition Hall number); GT Dining lists 410 4th St NW.
  - Centre: lat 33.775085, lon -84.400572; x -300, z -47. Combined bbox x[-313,-286] z[-56,-38] (about 27 x 18 m).
- **Size**
  - Footprint: OSM 214 + 159 = 373 m² (Cooper Carry 2,200 SF is the enclosed area only, about 204 m²; the rest of the OSM outline is porch).
  - Floors: 1.
  - Main roof: **about 5 m (inferred**: storefront doors about 2.4 m are a bit under half the wall height in the Google Nov 2020 and Jul 2021 photos).
  - Highest point: white/silver ribbed-metal clerestory monitor and a brick chimney-like block, **about 7 m (inferred)**.
  - OSM 11.4 / 11.1 m: **wrong, too high** by about 4-6 m.
- **Massing and roof**
  - One-storey box with a low-slope roof, a raised ribbed-metal clerestory monitor, and a brick mass behind it.
  - A **wide flat porch canopy** wraps the south (path) side and part of the west: thin white/light-grey fascia, slender light-grey square columns, ribbed metal-deck soffit with ceiling fans. Canopy edge about 3.8-4 m high (inferred).
  - Rain chains hang from the canopy edge (sc_pav1, Google Jul 2021).
- **Materials and colours**
  - Dark charcoal panel walls: `#3E4049`, `#4A4D56`, `#33353C` (Google photos; the Dunkin' storefront wall reads almost black).
  - Silver ribbed clerestory: `#B4BBC2`, `#C9CED3`.
  - Red brick (lower wall and chimney block): `#9A4B36`, `#A85A41`.
  - Light-grey steel columns, fascia: `#C8CBCD`, `#B5B9BC`.
  - Porch soffit: `#C9C6BC`, `#B7B3A8` (raw sample sc_pav1).
  - Porch floor concrete: `#C4C0B6`, `#B2AEA4` (raw `#858D97` in shade).
  - Furniture: yellow chairs `#D9A72E`, `#C4922A` (raw `#92702C` in shade); grey chairs `#8C8F93`; black round table tops `#2E2D30`.
- **Openings:** dark-framed / light-grey aluminium storefront glass on the porch sides; single glass entry doors.
- **Signage**
  - Dunkin': a round white disc sign with "DUNKIN'" in plain lettering, right of the door on the black wall; "DUNKIN'" band in the left window (Google user photo, Aug 2025). Game: plain "DUNKIN'" lettering only, no brand logo or brand colours beyond plain text.
  - Jimmy John's: **exterior sign not seen.** Only an interior "JIMMY JOHN'S" sign over the counter (Google, Mar 2025) and the Feb 2024 "NOW OPEN" banner.
- **Surroundings:** Experiential Path to the south; IC Lawn and the Instructional Center to the north; Pavilion East across the path to the south-east; OLIN beds of tall grasses, gravel strips, yellow bins, concrete planters/benches, black GT lantern lamp posts.
- **Signature features:** (1) broad flat light-grey canopy on thin columns; (2) dark storefront wall; (3) silver clerestory; (4) yellow chairs and black tables on the porch; (5) ceiling fans and rain chains; (6) grasses all round.
- **Viewpoints**
  1. Porch looking W along the path: x -305, z -37, eye 1.7 m, heading 250°. Photos: sc_pav1, gil_02, aia_2.
  2. From IC Lawn looking S at the café: lat 33.775655, lon -84.400810; x -322, z -110; eye 1.7 m; heading 175°. Photo: Google Jul 2021 (canopy, columns, lamp post, grasses) is from close to the NE corner.
  3. From the plaza (path) south-east of it, looking NW: x -285, z -25, heading 320°. Photo: Google Nov 2020 (canopy, clerestory, brick bands, yellow chairs).
- **Night:** canopy downlights, warm interior through glass (inferred).
- **Interior notes for deployment 2:** shared counter with "JIMMY JOHN'S" sign, wood accents (hg_cafe_wood render shows wood slat ceiling / counter of the Rising Roll fit-out).

---

## Experiential Path and plaza

- **Identity:** the Campus Center "Experiential Path(way)", an E-W pedestrian spine by OLIN from the Exhibition Hall east past the Pavilions and café toward the Student Center Commons (Phase II). No single OSM building id (footways in OSM). OLIN garden bed: **w1446419849** (`garden`, 326 m², x[-354,-325] z[-52,-38]).
- **Size and form:** about 6 m wide concrete, ground level, crossed every few metres by **red-brick bands** and edged with brick borders (Google Nov 2020, aia_4, cm_view_from_eh_2021).
- **Materials and colours:** concrete `#C8C2B4` (DESIGN.md sidewalk fits) / `#C4C0B6`; brick bands `#9C5B45` (DESIGN.md brick paving); ipe decks `#9A7A60` new, `#A0938A` weathered (raw `#8B90A6` sky-tinted); gravel `#8D8A84` (raw `#656D87` in shade); meadow grasses `#7E9A4C` with straw tips `#B7A56A`.
- **Furniture:** black GT lantern lamp posts (`#1E1F22`) with banners; a black "EMERGENCY" call box post (text on box: "EMERGENCY"); steel loop bike racks; concrete-and-ipe benches; an outdoor ping-pong table on the hall's east terrace; three rainwater cisterns south of the hall (position inferred).
- **Signage:** "EMERGENCY" on the blue-light call box; nothing else.
- **Signature features:** (1) brick-banded concrete promenade; (2) lamp posts; (3) grass meadows; (4) ipe decks; (5) gravel bike yard.
- **Viewpoint:** from the hall's NE balcony looking E along the path: x -372, z -25, eye about 6 m, heading 85°. Photo: cm_view_from_eh_2021 (path, beds, Commons in the distance, Midtown skyline).

---

## IC Lawn

- **Identity:** "IC Lawn" / "IC/ITC Lawn" (GT Student Center reservable outdoor space, listed capacity 1,500). OSM **w975672972** (`landuse=grass`, name "IC Lawn"), 1,806 m², bbox x[-344,-299] z[-135,-61]. Centre lat 33.775546, lon -84.400799; x -321, z -98.
- **Size:** flat lawn, no height. Next to the Instructional Center (w42872637, OSM 16.7 m; not part of this landmark).
- **Look:** open mown grass `#6B9A45` with a few trees on the edges (satellite only; the reservation page says "Photos Coming Soon!"). The café's north side faces it.
- **Signage:** none seen.
- **Viewpoint:** centre of lawn looking S to the café and path, heading 175° (see café viewpoint 2).

---

## Photos viewed

All under REFS unless marked "browser only".

| Local file | URL | What it showed |
|---|---|---|
| aia_1.jpg | https://aiaatl.org/wp-content/uploads/2026/06/Georgia-Tech-Campus-Center-1.jpg | Student Center Commons (Phase II) at dusk; not the subject |
| aia_2.jpg | .../Georgia-Tech-Campus-Center-2.jpg | Café porch looking W: yellow and grey chairs, light-grey columns, ribbed soffit, a Pavilion's dark wall |
| aia_3.jpg | .../Georgia-Tech-Campus-Center-3.jpg | Commons at dusk; not the subject |
| aia_4.jpg | .../Georgia-Tech-Campus-Center-4.jpg | Aerial of the Campus Center green and paths with Midtown behind |
| aia_5.jpg | .../Georgia-Tech-Campus-Center-5.jpg | Commons interior; not the subject |
| aia_6.jpg | .../Georgia-Tech-Campus-Center-6.jpg | Commons interior mural; not the subject |
| aia_7.jpg | .../Georgia-Tech-Campus-Center-7.jpg | Commons game room; not the subject |
| aia_8.jpg | .../Georgia-Tech-Campus-Center-8.jpg | Elevated view of the Exhibition Hall fin screen, path, lamp posts, Midtown/Downtown skyline |
| gil_01-1024x728.jpg | https://www.gilbaneco.com/wp-content/uploads/2023/07/7945_Georgia-Tech-Campus-Center_01-1024x728.jpg | Commons interior with stair; not the subject |
| gil_02-1024x682.jpg | .../7945_Georgia-Tech-Campus-Center_02-1024x682.jpg | Same café porch view as aia_2 |
| gil_03-1024x848.jpg | .../7945_Georgia-Tech-Campus-Center_03-1024x848.jpg | Exhibition Hall NW corner: fin screen, silver walls, light-grey columns, ipe deck, gravel bike yard |
| gil_06-1024x793.jpg | .../7945_Georgia-Tech-Campus-Center_06-1024x793.jpg | Exhibition Hall NE entry at dusk: brick herringbone plaza, pylon, glass with diagonal braces, porch, balcony with letters |
| crops/gil06_porch.jpg, crops/gil06_sign.jpg | crops of gil_06 | porch structure; pylon text |
| hg_eh5.jpg | http://hg.gatech.edu//sites/default/files/images/GT-Exhibition-Hall-5-Low-Res.jpg | NE entry by day: "EXHIBITION HALL" letters, balcony, stair, brick paving, porch |
| hg_render_aerial.png | http://hg.gatech.edu//sites/default/files/images/P1%20AERIAL%20FROM%20ABOVE%20ISYE.png | Aerial render: white roof, porches, Pavilions and café |
| hg_render_entry.png | http://hg.gatech.edu//sites/default/files/images/EXHALL%20MAIN%20ENTRY%20EXT.png | Render of the main entry plaza |
| hg_render_porch.png | http://hg.gatech.edu//sites/default/files/images/PREFUNCTION%20PORCH.png | Render of the porch and garage doors |
| hg_ribbon.jpg | http://hg.gatech.edu//sites/default/files/images/GT-Campus-Center_P1_Ribbon-Cutting_053%20%281%29.jpg | Ribbon cutting on the path in front of the hall porch |
| hg_night2.jpg | http://hg.gatech.edu//sites/default/files/images/Outside%20Night2.jpg | Night view; not the subject |
| hg_planting.png | http://hg.gatech.edu//sites/default/files/images/Drought-resistant%20planting%20around%20the%20landscape..png | Meadow planting beds |
| hg_cafe_wood.png | http://hg.gatech.edu//sites/default/files/images/Wood%20interior%20accents%20in%20the%20cafe..png | Café interior wood accents |
| sc_eh1.jpg | https://studentcenter.gatech.edu/sites/default/files/2025-01/23-R10400-P74-014-Web%20Use%20-%201%2C000px%20Wide_0.jpg (probable mapping) | Same elevated fin view as aia_8 |
| sc_eh2_1280.jpg | https://studentcenter.gatech.edu/sites/default/files/2025-01/238860036_4686666724700414_6146062790738131700_n_1_1.jpg (probable) | Students at an outdoor table; little building visible |
| sc_pav1_1280.jpg | https://studentcenter.gatech.edu/sites/default/files/2025-01/20-10_30_01au2_1.jpg (probable) | Café porch view (like gil_02) |
| dn_jj_news.png | https://dining.gatech.edu/sites/default/files/styles/main_image_/public/main_image/2024-01/news_jimmyjohns.png | Jimmy John's news graphic; no building |
| cm_view_from_eh_2021.jpg | https://upload.wikimedia.org/wikipedia/commons/thumb/a/ae/View_from_Exhibition_Hall%2C_Georgia_Tech_May_2021.jpg/1280px-View_from_Exhibition_Hall%2C_Georgia_Tech_May_2021.jpg | From the hall looking E along the path; beds, ping-pong table, skyline |
| cc_*-architecture-2-1024x512.jpg, cc_*-architecture-4-1024x512.jpg | https://www.coopercarry.com/wp-content/uploads/2019/05/georgia-tech-campus-center-architecture-2-1024x512.jpg (and -4) | Cooper Carry project images of the Campus Center |
| cc_*-master-plan, -precinct-plan, -precinct-landscape-plan, -precinct-plan-rendering (1024x512) | coopercarry.com uploads 2019/05 | Plans: "New Pavilion 9,100 SF", "New Café 2,200 SF", path layout |
| cc_*-exterior-night-view-1024x512.jpg | https://www.coopercarry.com/wp-content/uploads/2019/05/georgia-tech-campus-center-cooper-carry-architecture-exterior-night-view-1024x512.webp (converted) | Student Center Commons at dusk; not the subject |
| cc_*-exterior-night-view-2-1024x512.jpg | ...-night-view-2-1024x512.webp (converted) | Commons glass corner, lamp post, path; not the subject |
| sat_z19_plain.jpg, sat_z19_osm.jpg, sat_crop_eh_pav.jpg, sat_grid_eh.jpg, sat_grid_eh_osm.jpg, sat_grid_plaza_osm.jpg | Esri World Imagery z19 tiles | Plan and OSM fit (offset about 1 m x, 3 m z) |
| wayback_sheet.jpg, wb_grid_2020-11-18.jpg, wb_grid_2023-08-31.jpg | Esri Wayback releases 20753, 64776 | Site history; 2023 leaf-on plan |
| (browser only) | Google Maps, Dunkin' listing, user photo Aug 2025 | Dunkin' storefront: black wall, round "DUNKIN'" sign, porch soffit with fans |
| (browser only) | Google Maps, Dunkin' listing, Feb 2024 | Banner "JIMMY JOHN'S / NOW OPEN / DUNKIN'" |
| (browser only) | Google Maps, Jimmy John's, Mar 2025 | Interior counter with "JIMMY JOHN'S" sign |
| (browser only) | Google Maps, Rising Roll, Nov 2020 | Café: canopy on white columns, clerestory, brick block, brick-banded plaza, yellow chairs |
| (browser only) | Google Maps, Rising Roll, Jul 2021 | Café from the NE in grasses: canopy, light-grey columns, rain chains, dark walls, brick base, lamp post |

Made but not opened: sat_crop_plaza.jpg, sat_grid_plaza.jpg, wb_grid_2022-09-21.jpg.

## Inferred / open questions

- All real heights are inferred from photos (no drawings found). A satellite shadow measurement would firm them up.
- Exact porch outline on the Exhibition Hall (north + east assumed; dark bands in satellite may be shadow).
- Cistern positions south of the hall: not seen in a photo.
- Jimmy John's exterior sign text: not seen.
- Pavilion exterior signs (Paper & Clay, BuzzCard Center): not seen.
- West and south faces of the Exhibition Hall: not seen close up.
- Roof colour of the hall (white vs light grey) is from a render and satellite only.

## Summary table

| Name | OSM ids | Height m (OSM vs real) | One-line look |
|---|---|---|---|
| Exhibition Hall | w837935643 | 9.0 vs about 12.5 (fins about 14) | Silver ribbed two-storey box, charcoal band, braced glass, NW fin screen, light-grey sloped porch, balcony with "EXHIBITION HALL" |
| Pavilion West (Paper & Clay) | w974793133 | 12.4 vs about 5.5 (clerestory 7) | Low dark-panel box with brick, storefront, flat light-grey canopy |
| Pavilion East (BuzzCard Center) | w974793134 | 12.7 vs about 5.5 (clerestory 7) | Same as West, a bit larger |
| Café: Dunkin' + Jimmy John's | w1258405684 + w974793135 | 11.4 / 11.1 vs about 5 (clerestory 7) | One small dark café box, silver clerestory, broad flat canopy on thin columns, yellow chairs |
| Experiential Path + garden | w1446419849 (garden) | n/a | Concrete promenade with red-brick bands, lamp posts, grass meadows, ipe decks |
| IC Lawn | w975672972 | n/a | Flat mown lawn north of the café |
