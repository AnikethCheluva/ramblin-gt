# Kendeda Building for Innovative Sustainable Design: research

Local coordinates: x = (lon + 84.39733) * 92530.6, z = -(lat - 33.77466) * 110574. +x is east, +z is south, and y = NAVD88 height - 284.1 m.

Positions come from three sources. The OSM ring is the base. Esri World Imagery z20 is good to about ±1.5 m for things at ground level. The architects' plans, elevations and section were published by Dezeen (June 2021) and scaled here to fit the OSM ring.

Facts with no source are marked *(inferred)*. Floor levels in feet are taken from the architects' section, and they match the project DEM within 0.3 m (see Levels).

## Identity
- OSM way **w977377065**, name "Kendeda Building for Innovative Sustainable Design". The OSM height is 16.0 m, there is no levels tag, and the way is inside the campus outline.
- `src/core/data.js` already has a FIX: `{ h: 12.5, lv: 2, arch: 'modern', color: '#8E6650' }`. The colour is too red-brown: the real building is honey wood, charcoal brick and mill aluminium (see Colours).
- Address: 422 Ferst Drive NW, at the NW corner of Ferst Dr and State St. Ferst Dr runs past the south side; State St runs past the east side.
- The site is 58,800 sq ft (1.35 acres), a former parking lot (greyfield). The 8-acre EcoCommons lies to the west and north-west (Living Building site, "key living building details"; Greenroofs.com).
- Timeline: $30M Kendeda Fund grant announced in September 2015. Groundbreaking 2 November 2017. Opened 21 September 2019. Dedicated 24 October 2019. Certified a Living Building (LBC v3.1) in April 2021: the 28th in the world and the first in Georgia and the Southeast. It also holds LEED v4 Platinum (Wikipedia; GT News 2021-04-22; Dezeen).
- Cost: construction $18.6M (Architectural Record), $19.9M final (ENR 2020). Total project about $25M (Wikipedia).
- Team: design architect The Miller Hull Partnership (Seattle), with prime/collaborating architect Lord Aeck Sargent (Atlanta). Skanska USA Building built it. Others: Uzun + Case (structure), Andropogon (landscape), PAE and Newcomb & Boyd (MEP), Biohabitats (greywater), Long Engineering (civil).
- Big idea: a "regenerative porch", a Southern front porch scaled up to civic size. A PV canopy on slender white masts covers the building and a deep porch on the west (Miller Hull; Architect magazine; Dezeen).
- It was the first timber-framed building at Georgia Tech since the 1880s (WoodWorks).

## Size and areas (sources disagree, so all are listed)
- Footprint: **18,600 sq ft (1,728 m²)** (GT Living Building site; Greenroofs). The OSM ring encloses about 1,786 m², which agrees.
- Conditioned floor area: about **37,000 sq ft** (36,978 sq ft per Wikipedia; also Arch Record, WoodWorks, ENR, LAF). Including the porch, roof deck and roof garden, it is about **47,000 sq ft** of "programmable" space (Dezeen, Metal Architecture, Miller Hull).
- Outdoor parts: porch 2,618 sq ft (Metal Architecture) or 3,600 sq ft (GT site); accessible roof deck 1,000 sq ft; private rooftop garden 4,300-4,347 sq ft; loading dock and bike storage 1,905 sq ft.
- Storeys: **2 above grade plus a partial basement** on the downhill (north-east) side. Architect magazine and Miller Hull say "two-story". Arch Record's "three levels" counts the basement.

## Plan
The OSM ring (12 points, local m):
(-220.1,-430.8) (-220.1,-463.4) (-210.3,-463.4) (-210.3,-488.8) (-187.7,-488.8) (-187.7,-466.6) (-185.1,-466.6) (-185.1,-456.1) (-187.4,-456.1) (-187.4,-421.6) (-200.7,-421.6) (-200.7,-430.8).
Bounds: x -220.1..-185.1, z -488.8..-421.6. That is about 35 m E-W by 67 m N-S, with the long axis N-S. The centre is about (-199, -455).

The architects' plans (Dezeen) are drawn with west at the top, so they are rotated. Scaled onto the ring, they give these masses:

1. **Main bar**, x -220.1..-187.4, z -463.4..-430.8 (32.7 × 32.6 m), two storeys.
   - West side, both floors: classrooms. The upper floor has the two big classrooms (rooms 210 and 230) and the "student center"/open office. The ground floor has a teaching lab and an open office.
   - Middle: a two-storey **atrium**, about x -208.8..-202.3 and z -456..-435 (6.5 × 21 m). Its long axis is N-S. It has the monumental stair, whose treads are Tech Tower heart pine, and three tiers of "seat steps" built from timber off-cuts.
   - East side: teaching labs on both floors.
2. **SE block**, x -200.7..-187.4, z -430.8..-421.6. It sticks out about 9 m toward Ferst Dr and holds a stair, a lab and the toilets. Its south and east faces are charcoal brick (photos). The main south entrance is the wood-framed double door in the glass between the west wing's wood box and this block, at about x -205..-201 *(from the elevation)*.
3. **Auditorium block** at the north, x -210.3..-187.7, z -488.8..-463.4.
   - The auditorium is room 152 and seats **176** in classroom layout (GT room list; Living Building site). Older design-stage figures are 170 and 175.
   - The room is about 22.6 m E-W by 20 m N-S. Its floor is 6 ft below Level 1.
   - The block is lower than the main bar, clad in charcoal brick, and its roof is the **roof garden and apiary** at Level 2 height.
   - The basement under it holds the cistern, mechanical room, battery, composters and bike storage.
4. **Stair/elevator core** at the east middle: the OSM bump x -187.4..-185.1, z -466.6..-456.1. It rises above the main roof as a penthouse clad in mill-finish corrugated aluminium. On the east elevation it is the light-grey vertical slab.
5. **Service drive** to the basement, at the NE corner (about x -188..-176, z -490..-471). It comes off State St along OSM service way w42104087.

The upper floor cantilevers slightly over the ground floor on the west side (Architect magazine). On the porch side, the ground floor steps down to the north, following the slope (Miller Hull).

## Levels (architects' section, Dezeen "plans" image 9)
The level labels are in feet above NAVD88. Level 1 at 932'-6" = 284.2 m, which is y +0.1. The DEM at the south-west grade near Ferst Dr gives y -0.2, so the datum checks out.

| Level | ft | m NAVD88 | game y |
|---|---|---|---|
| Basement floor | 914'-0" | 278.6 | **-5.5** |
| Auditorium floor | 926'-6" | 282.4 | **-1.7** |
| Level 1 (entrance, atrium base) | 932'-6" | 284.2 | **+0.1** |
| Level 2 (also the roof garden deck) | 947'-6" | 288.8 | **+4.7** |
| Main roof (structure) | 962'-6" | 293.4 | **+9.3** |
| PV canopy (steel) | 969'-6" | 295.5 | **+11.4** |

- Floor-to-floor heights are 15 ft (4.57 m) and 15 ft. The canopy steel sits 7 ft (2.1 m) above the main roof.
- From the south elevation (people about 1.75 m tall and masts about 9 m apart used for scale):
  - Wood box parapet: about 10.4 m above the entrance grade, so y ≈ +10.4.
  - Ground floor height: about 3.7-4.6 m.
  - PV panel top: about 12.2 m above grade, so y ≈ +12.2. That is "40 ft above grade" (Archello/search summary; Arch Record).
- Auditorium block: the parapet/guard is about 5 ft above Level 2, so its top is at y ≈ +6.2 *(section)*. The roof garden soil is about 12 in deep (Greenroofs).
- Penthouse and stair core: top about y +11 *(east elevation)*, just under the canopy.
- Raised central roof: from above, a white-parapet rectangle sits in the middle of the roof, about x -212..-195 and z -460..-434 *(imagery, lean-corrected)*. The canopy has a hole over it, and its own PV rows lie nearly flat inside the parapet (drone photo). It is drawn in the section as a high roof/clerestory over the atrium zone, with a black window band seen from the south.
- Ground: the DEM falls about 3 m to the north and about 3 m to the east across the footprint:
  - SW corner about y 0
  - NE corner about y -5.5, where the basement opens at grade on the service drive
  - North grade at the auditorium about y -4
- The OSM height of 16 m and data.js's 12.5 m both overshoot the main roof. Better values: about 10.4 m to the parapet and about 12.2 m to the top of the canopy.

## The solar canopy (the thing to get right)
- **330 kW DC**, 917 SunPower panels (GT brochure 2024; GT site; Architect magazine; Metal Architecture). LAS gives 913, and Wikipedia says "about 900".
- Panel area: 16,109 sq ft (Metal Architecture), 15,860 sq ft (LAS), or 16,800 sq ft (Miller Hull).
- Yield: about 440,000 kWh/yr (brochure), 450-455 MWh in modelling. The building has made 200-225% of its annual need (Dezeen; brochure). A 111 kWh lithium battery provides backup.
- Monocrystalline panels, about 22% efficient, tilted **5° toward the south**. Advanced string inverters split the array into 10 sections (LAS blog, Part 17).
- **Footprint** of the canopy:
  - Upper-level plan (dashed outline): x ≈ -232.6..-186.2 and z ≈ -470.7..-419.8, so about **46.5 m E-W × 51 m N-S**, about 2,370 m² gross.
  - Imagery agrees on size (47.6 × 51.3 m). Its edges plot about 3 m east and 2.5 m north of the plan positions, which is the image lean of a 12 m high object; the plan positions are the ones to use.
  - Overhangs past the walls:
    - **West: about 12.5 m (40 ft)**, the porch (Dezeen; Architect magazine).
    - South: about 9 m past the west wing's south wall and about 2 m past the SE block.
    - East: about 1 m.
  - North: the canopy stops at z ≈ -471, so the roof garden over the auditorium is left open to the sky.
- **Form**:
  - Eight long strips running E-W, each about **6.45 m** wide (N-S), laid side by side from north to south.
  - Each strip is a mono-pitch plane tilted 5° (its north edge about 0.5 m higher). Seen from the west, the strips make a low **sawtooth**: the west elevation shows about 8 teeth.
  - Between strips there are narrow open slots (about 0.3-0.5 m) where the white steel shows through.
  - On imagery each strip holds 6 rows of landscape panels (about 1.0 m N-S × 1.87 m E-W). That is about 25 panels per row over the full width, minus the hole over the raised central roof.
  - Strip joints (imagery, lean-corrected) are at about z -420, -426, -432.5, -439, -445.5, -452, -458.5, -465 and -471.
- **Steel**:
  - Primary members are white closed tubes (box/round HSS) on the strip joints, running E-W. Secondary purlins run under each strip. Panel loads go down to the timber columns over the building (LAS blog).
  - The underside reads as a white grid, and the panel backs are pale grey/white (Commons photo "The Kendeda Building").
  - The canopy edge has a white fascia/gutter. The gutters carry runoff to the cistern (Metal Architecture).
- **Masts**:
  - Tall, very slender white steel tubes. Each has a cable-stayed "tensegrity" spreader at mid-height: about 4 horizontal spars, with tension rods running from the top of the mast over the spar tips to the bottom. This gives a spindle or lens of rods around the mast (LAS blog; Architect magazine; photos). The mast tops fork slightly into the girder.
  - From the upper-level plan:
    - **West row, 8 masts** at x ≈ -227.5 and z ≈ -422.8, -429.4, -435.7, -442.2, -448.5, -454.9, -461.4, -468.0 (spacing about 6.45 m, under the strip joints).
    - **South edge, 2 more** at z ≈ -422.8 and x ≈ -218.6, -209.2.
    - **North edge, 1 more** at x ≈ -218.6, z ≈ -468.0.
    - That makes 11 free-standing masts, about 11-12 m tall from porch grade. The rest of the canopy bears on the building.
  - Photos from Ferst Dr seem to show one or two more masts in front of the SE block. The plan is design-stage, so allow ±1-2 masts *(open question)*.
- Colour: the canopy is "white" (Dezeen). Panel tops are blue-black with fine silver lines.

## The porch (west) and the stairs
- It is a deep, shaded outdoor room under the west overhang, about 12.5 m deep and the full length of the main bar. It is used as an outdoor classroom (Miller Hull; Architizer).
- It is open at its south end to the Ferst Dr sidewalk. That end is the entrance most people see from Ferst Dr.
- The porch floor is a series of broad concrete **terraces and ramps**, linked by steps and seat steps, falling from about y 0 at the south end to about y -1.8 at the north (auditorium level). There is a **central ramp** (GT brochure: "centrally located ramp allows accessibility to all").
- Between the mast bays there are planting beds and rain-garden strips (site and floor plans; drone photo). There are 3 shaded plazas with movable seating, and benches of salvaged white oak and water oak (LAF).
- The atrium opens onto the porch (Arch Record). Inside, the atrium's seat steps continue the same tiers.

## Facade materials and window rhythm
- **Wood**, the upper-storey "box" on the south and west:
  - Horizontal boards of acetylated wood (Accoya) and/or cypress siding from recovered "sinker" logs (Architect magazine; WoodWorks; Dezeen).
  - Honey/golden in sun, warm orange at dusk.
  - Panels of vertical wood slats break up the horizontal siding between window groups.
- **Upper windows**: large grouped windows with dark bronze/black frames.
  - South face: 3 groups. West face: 2 big groups, each about 4 panes wide by 2 high, plus slat panels (elevations; photos).
  - Automated aluminium sunshades drop from the soffit of the west cantilever in the afternoon (Architect magazine).
- **Ground floor**: storefront glazing with dark frames, plus **mill-finish corrugated aluminium** panels (Morin/Kingspan, three profiles, one perforated, natural patina; Metal Architecture). Silver-grey.
- **Charcoal brick**, 100% recycled content (Arch Record):
  - The SE block toward Ferst/State, and the auditorium block on the north.
  - The east (State St) face of the main bar has a regular rhythm of **narrow vertical slot windows**: 2 rows of about 7 deep-set openings (east elevation).
  - The SE block's east end has a tall strip of horizontal louvres or glazing (photos).
- **Base**: exposed light-grey concrete plinth where the ground falls away on the east and north (east elevation; "concrete foundation walls", Dezeen).
- **Rooftop**: a perforated mill-aluminium screen (vertical pickets) around the rooftop lab and mechanical area (west elevation).
- **Structure, inside, seen through the glass**:
  - More than 200 glulam posts and beams. The longest beam is 36 ft.
  - Glulam queen-post trusses with steel bottom chords span the big rooms.
  - The floors are nearly 500 nail-laminated timber (NLT) panels, each 10 × 6 ft, made from 2x6s and salvaged 2x4s. About 25,000 linear ft of 2x4 came from dismantled film and TV sets via Atlanta's Lifecycle Building Center.
  - Polished concrete radiant floors.
  - Ceiling fans. Steel cross bracing (Kendeda Fund chronicle 2018; Miller Hull; ENR; brochure).
- Other reclaimed materials:
  - Heart-pine joists from Tech Tower (1880s) became the stair treads (GT brochure).
  - Countertops and benches are cut from campus trees felled for the project.
  - Salvaged slate lines the restrooms.
  - Salvaged granite curbs from the Atlanta Archives Building edge the landscape (LAF).

## Roof garden, apiary and roof deck
- Garden: about 4,300 sq ft, on the auditorium block roof at Level 2. It is about x -207..-188 and z -489..-471 *(imagery and plan)*.
  - Intensive green roof with about 12 in of engineered soil at a 1% slope, edged by wood-tile paver paths (Greenroofs).
  - It grows a blueberry orchard and pollinator plants.
  - The public cannot use the garden.
- **Apiary**: honeybee hives from the GT Urban Honey Bee Project, along the east edge of the garden (upper plan "4 Apiaries"; Greenroofs; Dezeen). LAF also lists 3 vertical beehives on a gravel pad at ground level by the medicinal garden.
- **Roof deck / rooftop lab**: about 1,000 sq ft of open-joint concrete pavers on pedestals, between the garden and the main bar next to the elevator core (upper plan "5 Rooftop Lab"; Greenroofs).
- From above, the garden reads as a green and buff rectangle with planting rows. The canopy shadow falls across its south end.

## Water and landscape
- **Constructed wetland**: about 800 sq ft (LAF), a subsurface-flow wetland garden "at the building's entrance" (brochure). It treats greywater from sinks, showers and fountains, which then soaks into the ground.
  - The plan places it in the notch south of the west wing, between the porch's south end and the SE block: about x -219..-210, z -425..-419 *(plan, ±2 m)*.
  - It looks like a low planted bed edged in stone or concrete, with soft rush, blue flag iris and similar plants.
- **Rain gardens**: 5, each 75-300 sq ft. They lie along the walks west of the porch, at about x -245..-232 (plan "7 Rain Garden"), planted with pickerelweed and duck potato (LAF).
- **Cistern**: 50,000 gallons (189 m³), precast concrete, in the basement under the north end. Lower-level plan item 1: under the plaza or auditorium zone.
- Paving: about 8,000 sq ft of unit pavers, 4,200 sq ft of porous concrete, stabilised crushed-stone paths at least 5 ft wide, and broom-finished concrete. There is also a 4,000 sq ft lawn panel.
- Planting: about 60,000 plants of over 180 species, 95% native, and more than 50 canopy trees. Willow oaks and sweetgums were kept. A grove of mature oaks stands to the north (LAF; Miller Hull).
- Water use: 12 foam-flush composting toilets and 4 waterless urinals (brochure).

## Colours (sRGB hex, for sunlight albedo) *(sampled by eye from the Commons photos; adjust in-game)*
| Part | Hex |
|---|---|
| Wood siding (Accoya/cypress), sun | #C9A46A |
| Wood siding, aged/shade side | #A9875A |
| Wood slat screens | #B8925C |
| Charcoal recycled brick | #3E3B38 |
| Mill aluminium corrugated panels, penthouse | #A8ACAD |
| Glazing (day) | #4A5A66 |
| Window frames | #2B2A28 |
| Canopy steel (masts, girders, fascia) | #F0F0EC |
| Tension rods and cables | #D8D8D4 |
| PV panel tops | #1E2633 |
| PV panel backs (from below) | #D9DCDD |
| Concrete plinth and porch terraces | #BDB8AE |
| Roof garden (mid-summer) | #6F7F45 with #A89A70 paths |
| Raised roof parapet, white membrane | #E6E6E0 |

## Night look
- No source describes exterior lighting. Living Building and LEED projects are normally dark-sky (fully shielded, warm) *(inferred)*.
- The 2019 dusk photo (Commons "Kendeda Building Exterior", KBISD) shows:
  - The interior glows a warm 3000K-ish through the big windows. Interior fittings are Fluxwerx linear pendants and "View" luminaires (LightAZ).
  - The white masts and canopy underside are softly lit, reading pale grey-white against the navy sky. The panels themselves stay dark.
  - The wood box glows warm orange from spill light.
  - GT acorn-style post lamps stand along the Ferst Dr sidewalk.
- Suggested in-game treatment:
  - Warm emissive window panes on both storeys, brightest in the atrium.
  - A faint emissive lift on the canopy underside and masts.
  - The charcoal brick stays dark.
  - No floodlighting.

## Sources
- Wikipedia, "Kendeda Building": https://en.wikipedia.org/wiki/Kendeda_Building
- Dezeen, 6 Jun 2021 (text, photos by Jonathan Hillyer and Gregg Willett, plus architects' plans, elevations and section): https://www.dezeen.com/2021/06/06/giant-photovoltaic-canopy-tops-net-positive-kendeda-building-in-atlanta/
- Architectural Record: https://www.architecturalrecord.com/articles/14350-miller-hull-partnership-and-lord-aeck-sargent-complete-ultra-sustainable-building-at-georgia-tech
- Architect magazine, envelope detail: https://www.architectmagazine.com/technology/architectural-detail/kendeda-building-for-innovative-sustainable-designs-tight-building-envelope_o
- Metal Architecture (canopy, panels, areas): https://www.metalarchitecture.com/?p=846
- Lord Aeck Sargent, "A Living Building Project Journey, Part 17" (canopy steel, masts, PV): https://lordaecksargent.com/blog/a-living-building-project-journey-part-17
- Miller Hull project page: https://millerhull.com/project/the-kendeda-building/
- WoodWorks: https://www.woodworks.org/project/the-kendeda-building-for-innovative-sustainable-design
- Kendeda Fund Living Building Chronicle, 20 Nov 2018 (glulam, NLT): https://livingbuilding.kendedafund.org/2018/11/20/job-site-structural-timber-construction-aesthetic-practical-advantages/
- ENR, Best Green Project 2020: https://enr.com/articles/50501-best-green-project-kendeda-building-for-innovative-sustainable-design
- GT Living Building, key details: https://livingbuilding.gatech.edu/key-living-building-details
- GT Living Building brochure (Aug 2024): https://livingbuilding.gatech.edu/sites/default/files/2024-08/KBISD_Brochure%20%282024%29.pdf
- Landscape Architecture Foundation case study: https://www.landscapeperformance.org/case-study-briefs/kendeda-building
- Greenroofs.com: https://www.greenroofs.com/projects/kendeda-building-for-innovative-sustainable-design-at-the-georgia-institute-of-technology/
- GT News, LBC certification, 22 Apr 2021: https://www.news.gatech.edu/2021/04/22/kendeda-building-georgia-tech-earns-living-building-certification
- Auditorium capacity, room 152: GT centrally scheduled room list 2025 and livingbuilding.gatech.edu class scheduling pages.
- Archello, PV roof detail (blocked to fetch; the 40 ft canopy height comes from a search summary): https://archello.com/news/detail-photovoltaic-roof-of-the-kendeda-building-for-innovative-sustainable-design-atlanta
- Wikimedia Commons photos (KBISD and others, 2019): "Kendeda Building Exterior.jpg" (dusk, from the SW), "Kendeda Building 1.jpg" and "Kendeda Building 2.jpg" (south facade from Ferst Dr), "Kendeda Building Solar Canopy.jpg" (drone from the west), "The Kendeda Building.jpg" (canopy underside and masts).
- Esri World Imagery z20 tiles x 278453-278459, y 419646-419652: footprint, canopy strips, roof garden.

## Open questions
- Exact mast count and positions as built (the plan shows 11; photos may show 12-13).
- The exact position and height of the raised central roof.
- The exact outline of the wetland.
- Whether the porch terraces step down to the north or to the west. The elevation and DEM suggest north, by about 1.8 m.
