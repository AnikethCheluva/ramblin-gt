# GT signs at the Fanning Center (Bobby Dodd Stadium, north-east corner)

Research for the "glowing GT sign" request. No project code was changed. Building geometry is in
src/landmarks/bobby_dodd.js, the Fanning block around lines 644-730. General Fanning notes are in research/athletics.md.

## What the photos show

The main source is F01, the S/L/A/M hero photo by Judy Davis (May 2026). It was taken at dusk from the north-east of
the Techwood Drive / Bobby Dodd Way corner, looking south-south-west. The file is
https://slamcoll.com/wp-content/uploads/2026/05/georgia-tech-student-performance-hero.jpg. A copy is saved, for
reference only, in the session scratchpad at refs/gt_signs/F01.jpg. I viewed it in full and zoomed into both GT
marks. No other exterior photo was found: the S/L/A/M project page has only interiors and a section drawing, and the
ramblinwreck.com opening gallery serves only placeholder images.

The corner has three pieces of signage:

1. **A free-standing gold "GT" letter sculpture on the corner forecourt.** It is the most prominent GT sign on the
   corner. It is a pair of thick extruded letters, the G and the T overlapping, set on a low gold plinth. The faces
   are pale cream to white. The sides and a raised border around each face are metallic gold. At dusk it is clearly
   lit and glows warm gold, so it reads at night. It stands on the light-concrete-and-brick-band forecourt, north of
   the building, a few metres in from the Bobby Dodd Way / Techwood intersection. Its face is turned roughly
   north-north-east, toward the intersection and North Avenue beyond. We see its east side a little, so it does not
   face the photographer square-on. Estimated size: letters about 2.4 m tall and 4.5 m wide; the plinth about
   0.9 m tall and 2.6 m wide, under the G. The total is about 3.3 m above the paving. These are estimates from the
   lamp posts and window scale, within about 25 percent. The real shape is the trademark interlocking GT. For the
   game, use our own chunky block G and T, overlapping slightly, with the same gold sides and border and pale face.
   Do not trace the mark.
2. **A white "GT" mark high on the Techwood (east) facade, at the south end of the main block.** It is mounted on a
   brick parapet bay that rises above the main cornice over the last one or two window bays, just before the old
   east-stand base begins. It is white, about 2.4 m tall and about 2.6 m wide (nearly square), and looks lit at dusk.
   It faces east, onto Techwood Drive. In F01 it is small and far away, so it matters far less than the sculpture.
3. **White "GEORGIA TECH" letters on the north glass face of the lantern.** This sign is already modelled as
   `G.sign(... atlasUV('gt') ...)`, about line 704, at y 19.4-20.95. It is wording, not a GT mark.

None of the three is on the lantern or tower top as a GT monogram. The lantern carries only the words.

## Mapping to game coordinates

Ground heights come from `rb.ctx.heightAt`. Bobby Dodd Way's centreline is at z 83 and Techwood's at x 495. They
meet at (495, 83).

- **Sculpture (recommended, the glowing one).** Centre of the letters at about (481, -1.9, 91). The forecourt there
  is at y -4.0, the plinth top is at -3.1, and the letter centre is about 1.2 m above that. It faces a heading of
  about 30 degrees. It sits on the existing forecourt grid (x 456-484.5, z 87-106), about 14 m from the corner of
  the building and clear of the walls. Viewed from the north-east crossing at eye height (506, -1.6, 74), a 4.6 x 2.4
  m box at that spot sits in front of the north face, just west of the corner. This matches F01. The spot is outside
  the building outline, so it may need `ctx.treeless` and a small collider (`addBox`, about 1.4 x 0.6 m half
  sizes).
- **Wall GT.** Centre at about (484.45, 18.4, 159.5). It faces east, a heading of 90 degrees, and is 2.6 m wide by
  2.4 m tall. The model has no raised parapet there: the main block (z 121-165) is flat at a 16.8 m top. A marker
  placed at y 17.8 floats over the cornice in a snapshot taken from Techwood (503, -1.4, 128). To match the photo,
  add a brick parapet box at about x 483.6-484.4, z 154-165, y 16.8-20.2, and put the letters on its east face. Or
  drop this sign.

## Night

The sculpture glows warm gold. Its pale faces carry the emissive light, for example
`emissive = face * uNight`, the same pattern as the Tech Tower neon. The gold rim can glow a little less. The wall GT
glows white. The sconces already wash the brick.

## Confidence

The positions, sign types and colours come straight from F01. The sizes, the sculpture's exact heading (within about
15 degrees) and the wall bay's extent along z (within about 5 m) are estimates.
