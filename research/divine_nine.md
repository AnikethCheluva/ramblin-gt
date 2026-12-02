# Divine Nine Plaza: research notes

Reference research for the Divine Nine Plaza (NPHC plots and amphitheatre) on the Experiential Path. Researched
2 December 2026. Facts and measurements only, no code.

Conventions: local metres as in DESIGN.md, `x = (lon + 84.39733) * 92530.6` (+x east), `z = -(lat - 33.77466) * 110574`
(+z south). Photos live outside the project in
`REFS = /private/tmp/claude-501/-Users-anikethcheluva-Library-Application-Support-Claude-scratch-workspaces-87395785-ad7a-467d-ab98-5f7c55a1f121-d8f6d6eb-3451-4004-9776-4ab41074d033-scratch-2026-12-02-f2dce7/b6bd5da4-16d3-4da4-a2c2-8802cc3e44f4/scratchpad/refs/divine_nine/`,
with crops in `../../crops/` next to it.

**Game rule (from the brief): show the nine organisations as plain text names only. No Greek letters, crests, shields or
logos on the signs, the benches or anywhere else.**

---

## Location correction (read first)

The brief guessed **x -238, z 60-110**. That is wrong. The spot is the **surface car park south of Smithgall**: the
untagged way w43074121 and service roads w561742805, w43390392 and w561742807. Esri World Imagery (Vantor WV02, dated
2 Feb 2026) still shows parked cars there, and no plaza.

The real plaza is **north of the Student Center Parking Deck**. It sits in the deck's L-shaped notch, between Pavilion
East ("The Pavilion", w974793134) to the north-west, Smithgall (w42831367) to the east, the deck (w43332751) to the south
and west, and the Experiential Path (cycleway w28688314) to the north-east. The evidence:

1. GT's groundbreaking story (hg.gatech.edu node 667543) places it "between the Smithgall Student Services Building and
   the Student Center Plaza building behind the Student Center parking deck". The A&F construction update (Aug 2023)
   says "adjacent to the John Lewis Student Center parking deck".
2. The Design Jones site plan (greek.gatech.edu, `gk_boards.jpg`, 03.10.2023, scale 1" = 10', north up) shows three
   neighbours: a building at top-left (Pavilion East), the deck at bottom-left with its slanted north edge, and a
   building at right (Smithgall). The curving Experiential Path runs across the top right. I fitted the plan to OSM using
   the deck notch corner (-282.1, 7.9), the deck edge (-287.0, 33.4)-(-239.6, 42.5) and Smithgall's west face
   (x -232.5). All three line up to within about 1 m at **20.4 px per metre** (on the displayed 2352 px plan; plan mapping
   `x = -282.1 + (px-365)/20.4`, `z = 7.9 + (py-715)/20.4`). The plan's N-S walk down the plaza's east side then lands
   exactly on OSM footway **w43674571** (-242,-10)->(-248,36) and steps **w88631176** to the deck. That confirms the fit.
3. The ground photos show the deck's grey concrete spandrels directly behind the plots (D9_Collage_2 middle,
   D9_collage_1 right, hg_plot052). They also show Pavilion East's flat canopy on square columns, with the deck's level
   "2" sign beside it (D9_collage_3 left, news_divinenine).
4. In the 2026 aerial the site is under dense oak canopy just south of the path (esri_aerial_north, around px 540,580).
   The plaza can't be seen from above, which explains why it is easy to mislocate.

The whole plaza lies **outside** the deck polygon. At x -269..-236 the deck's north boundary is at z of about 36-41. The
plaza's south edge is at about z 8, and the south lawn runs to about z 36, which is the deck wall line.

---

## Divine Nine Plaza

- **Identity**
  - Official name: "Divine Nine Plaza" (National Pan-Hellenic Council). Students say "the D9 Plaza", "the Divine Nine
    plots" or just "the plots".
  - Groundbreaking 22 April 2023. Opened at a ribbon-cutting on Saturday 28 October 2023 (Homecoming; the panorama's EXIF
    date is 2023-10-28).
  - Landscape architect: **Design Jones** ("design jones, a landscape architecture firm", logo on the site-plan boards).
    Owner: Georgia Tech Planning, Design & Construction. J.M. Wilkerson's news page reposts the opening story; its role
    as builder is inferred and not confirmed.
  - OSM: **no feature for the plaza itself.** Related ways: footway w43674571 on its east side, steps w88631176 down to
    the deck, footway w1222367302 (Smithgall west walk), cycleway w28688314 (Experiential Path). Neighbours: deck
    w43332751, Smithgall w42831367, Pavilion East w974793134.
  - Centre of the plot ring (lawn oval): **lat 33.774687, lon -84.400135; local x -259.5, z -3.0**.
  - Stage centre: lat 33.774668, lon -84.399944; x -241.9, z -0.9.
- **Size** (from the plan fit, ±1 m)
  - Whole designed site, path edge to deck wall: x -284..-234, z -13..41 (about 50 × 54 m, L-shaped around the trees).
  - **Plot ring** (gravel circle with the nine plots and their benches): about 18 m E-W × 20 m N-S, x -268.5..-250.5,
    z -12.5..7.5. A planting band 2-3 m wide wraps it on the N, W and S.
  - **Central lawn oval**: about 11 m (E-W) × 8 m, centred at (-257.6, -3.6).
  - **Amphitheatre**: a curved two-tier seat-step band about 17 m long (chord) × 3 m deep. It runs from (-249.0, -8.5)
    to (-244.6, 8.6), is concave to the east, and faces the stage. The A&F text says the amphitheatre is
    **820 sq ft (76 m²)**.
  - **Stage**: a teardrop of light concrete, about 9 × 14 m, x -246..-237, z -7.5..6.7. A curved wood bench sits on a
    low wall along its east edge.
  - **South lawn** ("flexible lawn" with the existing big oaks): about x -282..-249, z 8..36.
  - Heights: everything is ground-level landscape. Highest built items: signs about 1.6 m, lamp posts about 4.3 m
    (inferred), oaks 18-22 m (inferred). OSM has no height for this site. The deck behind is 19 m in OSM; not checked
    here.
- **Massing and roof:** none. It is a flat landscape. The plot ring sits roughly at path level. The amphitheatre drops
  in two steps (about 0.45 m each, inferred) from the ring down to the stage. The rendering shows the stage slightly
  below the ring.
- **Materials and colours** (sampled from sunlit areas in D9_Collage_2, D9_collage_1 and the panorama)
  - Plot-ring floor: loose **grey crushed-granite gravel**, the A&F text's "permeable pavers" zone: `#9C9A95`,
    `#8A8884`, `#B0ADA7`. Pine-straw mulch at the edges: `#7A5A3A`.
  - Seat walls behind the benches: **split-face light-grey granite blocks**, in courses about 0.2 m tall with a smooth
    cap: `#BDB9B2`, `#A9A6A0`, `#D2CEC6`.
  - Benches: **honey-toned hardwood** (ipe or thermowood look). Seats are short timber blocks set radially; backs are
    two horizontal slats; frames are dark steel. Wood: `#B87A47`, `#A5683C`, `#C98D58`. Frame: `#2E2C2A`.
  - Sign frames: **dark bronze/brown powder-coated metal**: `#4A3A2F`, `#3A2E27`. Sign faces are white: `#F3F1EC`.
    Text is dark grey: `#3C3C3C`.
  - Lawn: `#6F9B3F`, `#7FAA4B`, `#5E8836`.
  - Stage, amphitheatre treads and walks: light broom-finished concrete, `#D0CCC4`, `#C3BFB7`. The Experiential Path
    beside it has red-brick bands: `#9C5440` (see exhibition_hall.md).
  - Movable seating: Adirondack-style poly chairs seen in news_divinenine. Their colour is unknown because the photo is
    sepia; the design renderings show orange. Use GT gold `#B3A369`, or leave them out (inferred).
  - Handrails along the path ramp: galvanised steel `#A8ACAF`.
- **Openings:** none. Entrances to the ring:
  - (a) from the Experiential Path on the north, through a gap in the planting at about (-262, -13);
  - (b) from the stage and amphitheatre on the east, between the amphitheatre ends;
  - (c) from the curved walk on the west, which loops from the path down the west side toward Pavilion East's walk at
    about (-272, 2);
  - (d) the east walk w43674571 from the path to the deck stairs.
- **The nine plots:** nine bench alcoves spaced around the gravel ring at about 8 m radius from the lawn centre. Each
  has a C-shaped curved wood bench about 3.5-4 m across, on a granite seat wall. The bench opens toward the lawn. One
  upright sign stands at each plot. Layout:
  - Seven plots on the N/W/S arc.
  - Two near the amphitheatre ends.
  - The east side stays open to the amphitheatre. The plan says the plots are "sacred space" and the amphitheatre is
    open to all.
- **Sign** (one per plot, seen on 5 of the 9)
  - Construction: a free-standing frame on two legs. About **0.65 m wide × 1.6 m tall overall**. The white panel is
    about 0.5 × 1.15 m and starts about 0.35 m above the gravel. Frame depth about 0.08 m. Grey conduit at the base.
  - Real face, top to bottom: coloured Greek letters, the crest, the full name, "Founded <date>", "<chapter> CHAPTER",
    "Chartered <date>".
  - **In-game face: drop the letters and crest. Show the name in large type, then the same date lines.**
  - Exact text read from the photos (crop d9_signs.jpg):
    - "PHI BETA SIGMA FRATERNITY, INC." / "Founded January 9, 1914" / "NU BETA CHAPTER" / "Chartered May 11, 1981"
    - "OMEGA PSI PHI FRATERNITY, INC." / "Founded November 17, 1911" / "DELTA KAPPA CHAPTER" / "Chartered November 20, 1976"
    - "KAPPA ALPHA PSI FRATERNITY, INC." / "Founded January 5, 1911" / "LAMBDA DELTA CHAPTER" / "Chartered February 6, 1982"
      (slightly blurred)
    - "ALPHA KAPPA ALPHA SORORITY, INC." / "Founded January 15, 1908" / "NU BETA CHAPTER" / "Chartered April 14, 1979"
    - "ZETA PHI BETA SORORITY, INC." / "Founded January 16, 1920" / "GAMMA RHO CHAPTER" / "Chartered February 26, 2000"
  - Not photographed. Use name and founding date only; chapter and charter lines are unknown:
    - "ALPHA PHI ALPHA FRATERNITY, INC." (founded December 4, 1906)
    - "DELTA SIGMA THETA SORORITY, INC." (founded January 13, 1913; GT chapter Xi Alpha, per the ECE news story)
    - "SIGMA GAMMA RHO SORORITY, INC." (founded November 12, 1922)
    - "IOTA PHI THETA FRATERNITY, INC." (founded September 19, 1963)
  - Plain names for in-game labels: Alpha Phi Alpha, Alpha Kappa Alpha, Kappa Alpha Psi, Omega Psi Phi, Delta Sigma
    Theta, Phi Beta Sigma, Zeta Phi Beta, Sigma Gamma Rho, Iota Phi Theta.
- **Other signage:** no "Divine Nine Plaza" name sign was seen in any photo. Lamp posts carried seasonal GT banners
  (Homecoming) in Oct 2023; skip them.
- **Surroundings**
  - North-east: the Experiential Path, a wide concrete promenade with red-brick bands and a steel handrail where it
    ramps.
  - North-west: Pavilion East (BuzzCard Center), with a flat light-grey canopy on square columns.
  - East: Smithgall's red brick west wall about 4 m past the stage, with the N-S walk w1222367302 between them.
  - South and west: the deck's grey concrete spandrels, softened by the large existing oaks on the south lawn.
  - Planting band of grasses, lilies and shrubs around the ring.
  - Design trees: two new flowering trees at about (-248.8, 14) and (-238.5, 13), plus white dogwoods along the north
    edge (design; species not confirmed on site).
- **Signature features, ranked by what reads from 20-200 m**
  1. Big existing oaks forming a canopy over the whole site (they read from 200 m and hide it from above).
  2. The green lawn oval in a ring of pale grey gravel.
  3. Nine dark-framed white sign panels standing in a ring.
  4. Curved honey-wood benches on pale granite seat walls, C-shaped alcoves around the ring.
  5. The curved two-step amphitheatre band and the pale concrete teardrop stage facing Smithgall.
  6. The grey parking-deck wall as backdrop to the south and west.
  7. Black GT lantern lamp posts at the path edge.
- **Viewpoints** (eye 1.7 m)
  1. Stage, looking NW across the lawn to Pavilion East: lat 33.774615, lon -84.400010; x -248, z 5; heading 315°.
     Matches news_divinenine.
  2. North side of the ring, looking S at the plots with the deck behind: lat 33.774750, lon -84.400129; x -259,
     z -10; heading 195°. Matches D9_Collage_2 middle and D9_collage_1 right.
  3. East of the stage at the walk, looking W across the ring: lat 33.774642, lon -84.399902; x -238, z 2;
     heading 270°. Matches Untitled_Panorama-1 (ribbon line on concrete, lawn and bench ring behind).
  4. On the Experiential Path, looking S/SW into the plaza: lat 33.774823, lon -84.400086; x -255, z -18;
     heading 200°. No exact photo match; it is the approach in gk_d9image2 (design render).
- **Night:** black GT lantern-head lamp posts, warm white. One stands NE of the ring by the path (D9_Collage_2 right);
  one is west near Pavilion East (D9_collage_3 left). The grey conduits at the sign bases suggest small ground lights on
  the signs (inferred). Pavilion East's glazing glows behind.
- **Photos viewed** (all in REFS unless noted)
  - https://students.gatech.edu/sites/default/files/2023-10/Untitled_Panorama-1.jpg - Untitled_Panorama-1.jpg -
    ribbon-cutting line on a concrete walk. Behind: the lawn, a gravel ring, curved wood benches on granite walls, a
    ZPB sign at left, a steel handrail, big oak at left.
  - https://students.gatech.edu/sites/default/files/2023-10/D9%20collage%201.jpg - D9_collage_1.jpg - AKA group on
    gravel by the AKA sign with brick buildings behind; a group on the lawn with Pavilion East's canopy and a black
    lamp post; a Zeta group on gravel with the deck's concrete levels, an oak trunk and a granite seat wall with a wood
    bench.
  - https://students.gatech.edu/sites/default/files/2023-10/D9%20Collage%202.jpg - D9_Collage_2.jpg - Omega sign
    unveiling (C-bench on granite, gravel, path handrail); ZPB and PBS signs with the deck and oak behind and lawn
    beyond; Kappa sign unveiling with C-benches, gravel and a lamp post with banners.
  - https://students.gatech.edu/sites/default/files/2023-10/D9%20collage%203.jpg - D9_collage_3.jpg - podium on the
    stage in front of granite steps with benches; deck with a level "2" sign; Pavilion East's canopy; speakers seated on
    wood benches; a speaker at the lectern.
  - https://af.gatech.edu/.../Divine%20Nine%20rendering_0.png - af_rendering.png - design rendering: stage teardrop,
    curved bench, plot ring with lawn and orange chairs.
  - https://hg.gatech.edu/sites/default/files/2023/04/27/Picture2.png - hg_picture2.png - the same rendering as above.
  - https://hg.gatech.edu/sites/default/files/2023/04/27/Divine%209%20Plot-052.jpg - hg_plot052.jpg - groundbreaking
    (Apr 2023) on pine straw under big oaks. Deck at left, Smithgall-side brick walk at right.
  - https://hg.gatech.edu/sites/default/files/2023/04/27/Divine%209%20Plot-095.jpg - hg_plot095.jpg (plus crops
    board_center.jpg and board_right.jpg) - design boards: "Plot Layout" with a ring of nine crests, legend, renderings.
  - https://greek.gatech.edu/sites/default/files/2023-04/DD%20Boards-v2%20(dragged)%202_0.jpg - gk_boards.jpg -
    **Design Jones site plan**, 1" = 10', north up, legend 1-10 (Stage, Amphitheater, Divine Nine Plaza, Organization
    Plots, Flexible Lawn, Flexible Seating, Wood Bench, Existing Trees, Proposed Trees, Proposed Planting).
  - https://greek.gatech.edu/sites/default/files/2023-04/D9%20image%202.jpg - gk_d9image2.jpg - render "Aerial View,
    Northwest view of the plots and performance area": two-tier amphitheatre, stage, brick-banded path.
  - https://greek.gatech.edu/sites/default/files/2023-04/dd%20image%202.jpg - gk_dd2.jpg - render "North Main Entrance":
    the ring and lawn. The deck shows a colourful mural (design only; not built per photos).
  - https://greek.gatech.edu/sites/default/files/2023-04/Untitled%20design-3.jpg - gk_design3.jpg - strip of the nine
    crests (reference only; do not model).
  - https://news.gatech.edu/sites/default/files/2025-02/divinenine.jpg - news_divinenine.jpg - built plaza (sepia,
    2025 feature): Adirondack chairs on a concrete pad, lawn, a ring of signs and benches, Pavilion East with vertical
    siding and canopy, lamp posts, a handrail.
  - https://ece.gatech.edu/sites/default/files/styles/gtcoe_desktop/public/2024-02/{1_0,1_1,2_0,2_1}.jpg - ece_*.jpg
    (viewed as contact sheet crops/d9_ece_sheet.jpg) - 1_0: DST group on the plaza lawn with a sign, deck and Pavilion
    canopy behind. The other three are unrelated (Tech Tower portrait, archive photo, portrait).
  - Esri World Imagery export - esri_aerial.jpg - the surface car park south of Smithgall (the brief's wrong spot),
    still a car park.
  - Esri World Imagery export - esri_aerial_north.jpg - the actual site: oak canopy between the deck notch, Smithgall,
    Pavilion East and the curving path.
- **Inferred / open questions**
  - The clockwise order of the nine plots around the ring is unknown. From the photos: ZPB and PBS are adjacent with
    the deck behind them (south side); Omega is near the path handrail (north side); Kappa is near a lamp post by the
    path (NE).
  - Chapter and charter lines for Alpha Phi Alpha, Delta Sigma Theta, Sigma Gamma Rho and Iota Phi Theta were not
    seen.
  - The as-built geometry may differ a little from the 03.10.2023 plan. The photos confirm the gravel ring, lawn oval,
    C-benches, granite walls, signs, stage and steps.
  - The deck mural in the renders was not built. Photos from Oct 2023 show plain grey concrete.
  - Exact lamp-post count and positions are unknown. Amphitheatre step heights are inferred.
  - Builder (J.M. Wilkerson) is not confirmed.

---

## Model list

| name | OSM ids | height m (OSM vs real) | one-line look |
|---|---|---|---|
| Divine Nine Plaza: plot ring + lawn oval | none (near w43674571, w28688314) | n/a vs 0 (flat) | 18×20 m grey gravel ring around an 11×8 m lawn oval at (-259.5,-3), under big oaks |
| Nine plot benches + seat walls | none | n/a vs 0.45 seat / 0.9 back | C-shaped honey-wood benches on split-face light-grey granite walls, 8 m radius |
| Nine plot signs | none | n/a vs 1.6 | dark-bronze frame, white panel, plain-text org name + founded/chapter/chartered lines; no crests |
| Amphitheatre + stage | none | n/a vs about -0.9 (two 0.45 m steps down) | curved two-tier concrete seat steps with wood tops facing a pale teardrop stage at (-242,-1) |
| Paths (east walk + deck steps) | w43674571, w88631176 | n/a | light concrete walk from the Experiential Path south to the deck stairs |
| South lawn + existing oaks | none | n/a vs oaks about 18-22 (inferred) | open lawn x -282..-249, z 8..36 with 4-5 large oaks against the deck wall |
