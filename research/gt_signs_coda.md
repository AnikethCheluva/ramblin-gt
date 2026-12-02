# CODA: the Georgia Tech sign (research for the glowing GT sign)

Researched 2 Dec 2026. Photos were viewed with Read; they are the same set as research/coda_phase3.md (c03 Wikimedia Sep 2019 evening, c04 Wikimedia 2021 overcast, c11 Portman Archives 2019 night). Game numbers come from src/landmarks/coda.js and a --eval on the running world.

## What is really there

- CODA has one school sign, and only one. It sits at the very top of the rounded glass drum (the "collaboration core") that stands in the inner corner of the L, just below the wing roofs. It is not on the tower crown or the podium. The two wing roofs carry only tenant signs (a "cisco" mark on the east wing, the DataBank mark on the data-centre block).
- The sign is the school's two-line wordmark: the word "Georgia" over the word "Tech", in a heavy rounded sans-serif. A smaller, thin gold element sits to the right of the second line. It is the official wordmark, so rule 9 applies: the game must not copy it. A GT News feature calls it a gold "Georgia Tech" logo; the photos show white letter faces with gold-yellow side returns.
- **Face:** the west side of the drum, curving with the glass. It reads from Spring St, from the Spring St steps of the plaza (c11 is taken from there, looking east), and from Spring St at Armstead (c03, c04, looking south-east). Nothing faces east or north.
- **Size (estimated from c11):** the drum is about 14.4 m across, and "Georgia" spans about 47 % of it, so the sign is about 7 m wide. The two lines together are about 4 m tall. The top of the letters is about 1 m below the drum roof.
- **Colour:** by day, white faces with gold returns. They read white against the dark glass (c03 crop).
- **Night:** lit. In c11 (dusk) the faces glow bright white-cream and the gold returns read yellow. The drum glass under it glows warm from the atria lights.

## In the game today

- coda.js already paints a sign band on the drum, in the shader (the `uSignBox` and `uSign` canvas). It reads "TECH SQUARE" in a plain sans-serif (header comment, lines 5-6). It is white (`SIGN_C`) by day and emits warm white `vec3(1.0, 0.94, 0.84) * 0.95 * uNight` at night.
- Drum: centre `DCx = xIn - 7.0 = 882.1`, `DCz = zIn - 6.9 = -89.9`, radius `DR = 7.2`. The cylinder runs from L5 to `DTOP = ROOF - 3.0`.
- Heights from the world: CODA pad 13.03, `top` 131.93, so `GL` 13.23, `ROOF` 130.83 and `DTOP` 127.83.
- Sign band: arc angle pi +/- 0.72 rad. Its arc centre is the point (DCx - DR, DCz) = **(874.9, -89.9)**, facing -x (heading 270). The band runs from y `DTOP - 6.6` = 121.2 to `DTOP - 0.9` = 126.9, so its centre is **y 124.1**. It is 5.7 m tall, with a chord of 9.5 m (10.4 m of arc).
- Snapshots: `vp1_night.png` was taken from Spring St at Armstead (783, eye 12.0, -141), at hour 21.5. The sign shows at the drum top and glows, but it is small and close to the cream glow of the drum glass. `far_day.png` was taken from 175 m west (700, 14, -95). It shows the band reading toward the west over the Spring St buildings. Both images are in the scratch folder agents/gt_signs.

## Recommendation for the GT sign

- Replace the "TECH SQUARE" canvas text with our own chunky block "GT" letters, at the same spot, facing 270 deg. Centre at about [874.9, 124.0, -89.9], curved on the drum (keep the existing arc mapping).
- Size: about 7 m of chord by 4.5 m tall. Make the letter strokes about 1.2 m wide. At 300 m, 960 px wide and a 60 deg FOV, a 1 m stroke covers only about 1.5 px, which is too thin to read.
- Colours: white or bright-gold faces with a Tech Gold `#B3A369` rim, to echo the real white faces and gold returns. Add a thin navy `#003057` outline. The drum glass behind the sign glows cream at night, and the outline keeps the letters apart from it.
- Night: emissive * uNight, as the existing band already does. Make it brighter than the drum glass so the letters stand out. The drum's own glow near the top should dim a little behind the sign.
- Do not draw the second line, the gold side element, or anything that looks like the interlocking trademark.

## Sources
- GT News, Coda opening feature (mentions the gold "Georgia Tech" logo on the tower): https://www.news.gatech.edu/features/coda-opening-celebrates-innovation-industry-collaboration
- Photos c03, c04, c11: see the source list in research/coda_phase3.md.
