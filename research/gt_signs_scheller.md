# GT signs on George Tower | Scheller Tower (Tech Square Phase III)

These are research notes only. The project's own block "GT" letters should replace the plain stand-in panels in `src/landmarks/scheller_tower.js`, at around line 207. AGENTS.md rule 9 applies: do not trace the real interlocking mark.

## What the real building has
- **Number of signs:** two, and both are on **George Tower** (the 18-floor glass prism in the north-west of the site). Scheller Tower (the finned white tower to the south-east) carries only the "SCHELLER" soffit letters, with no GT sign.
- **Sign 1, south face, west corner:**
  - It sits near the top of the south face, just east of the south-west corner edge, and faces 5th Street.
  - Seen in: e01 (EskewDumezRipple, day), the AJC dusk photo (sch_ajc3), the AJC aerial looking north (sch_ajc1), and the AJC detail looking up (sch_ajc2).
  - It is the most visible of the two signs. It reads from 5th & Spring and from down Spring Street to the south (about 150 m away).
- **Sign 2, north face, west corner:**
  - It is the same sign, near the top of the north face, just east of the north-west corner.
  - Seen in p03 (Scheller site photo from 6th & W Peachtree). From there it appears small and oblique at the far edge of the face.
- **Look:**
  - The real mark is the school's interlocking G-over-T logo, set as individual channel letters standing off the glass.
  - The faces are **white/cream**, and the returns (the letter sides) are **gold/champagne**. In low sun the whole mark reads gold (e01).
- **Night:**
  - **Lit.** In the AJC/architect dusk photo (sch_ajc3), the letter faces glow bright, slightly warm white against the navy glass.
  - In that photo, warm LED lines also trace the top edges (parapet lines) of both towers. This is optional extra glow for the landmark.
- **Size (estimate):**
  - Method: in the dusk photo, one floor (4.2 m) is about 40 px near the top, and the mark spans about 85 px vertically. That makes it **about 8-9 m tall** overall (the G and T are stacked diagonally).
  - Its top is about 3 m below the parapet top. The parapet top is at pad + 83.2.
  - The existing stand-in panel (5.5 m x 7 m, at pad + 72.6 to 79.6) matches this placement.

## Game coordinates
- **Site pad:** ringStats median of `w1355836113` = **12.82 m**. Measured with snap --eval; terrain min is 9.82.
- **George Tower faces (from scheller_tower.js):**
  - Glass prism spans x 801.6..858.0.
  - South face at z = -276.5 and north face at z = -297.5.
  - Roof at pad + 81.1, parapet top at pad + 83.2.
- **Stand-in panels now:**
  - x 803.2..808.7, y pad+72.6..79.6 (world y 85.4..92.4).
  - South panel front at z -276.25; north panel front at z -297.75.

## Recommended own-letter GT (two block letters side by side, not interlocking)
| Sign | Centre [x, y, z] (world) | Faces | Letters W x H |
|---|---|---|---|
| South, SW corner | [806.0, 88.9, -276.15] | 180 deg (south, +z) | 6.4 m x 6.0 m |
| North, NW corner | [806.0, 88.9, -297.85] | 0 deg (north, -z) | 6.4 m x 6.0 m |

- **Placement:**
  - Stand the letters about 0.3-0.4 m off the glass, with about 0.4 m deep returns.
  - Drop the white stand-in panels (and their gold edge) so the letters sit straight on the glass, as the real ones do.
  - The 1.2 m gap from the corner edge (801.6) to the first letter (802.8) matches the photos.
- **Colours:**
  - Faces Diploma/white `#F4F1E6`, returns and outline Tech Gold `#B3A369`.
  - At night the faces get emissive warm white (about `vec3(1.0, 0.95, 0.85) * uNight`), and the gold returns glow less.
  - A navy outline is not needed: the glass behind is already dark navy at night.
- **Letterforms:** use chunky, square-shouldered block letters with stroke width about 1.3 m, so they read at 30-300 m.

## Snapshots taken (scratchpad, not in the project)
- `sch_vp1_night.png`: from VP1 (5th & Spring, x 783, z -233) at 21:00. The stand-in panel shows at the top of the south face, beside the SW corner. This is the right spot.
- `sch_south_day.png`: from about 150 m down Spring St (x 800, z -130) at 16:30. The south panel reads clearly as a white square at the tower top.
- `sch_ne_night.png`: from VP3 (W Peachtree at Biltmore Pl, x 934, z -327). The north sign is oblique at the far west end of the north face, as in p03.

## Sources
- The photos e01 (EskewDumezRipple), p03 (scheller.gatech.edu) and e02 were viewed again from `refs/coda_phase3` (see coda_phase3.md).
- The AJC article "Tech Square's third phase is complete" (Sept 2026), https://www.ajc.com/business/2026/09/tech-squares-third-phase-is-complete-adding-new-academic-towers-to-atlanta/, says Tech hoisted its logo high into the skyline. Its photos were saved to `refs/gt_signs/sch_ajc1-4.jpg`:
  - 1: aerial looking north;
  - 2: detail looking up;
  - 3: dusk view from 5th & Spring, showing the sign lit;
  - 4: interior.
