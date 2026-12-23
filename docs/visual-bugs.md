# Visual bug log

## TERRAIN-01 · White triangular gaps along a cut

**Fixed in build 234 · Player screenshot, December 20, 2026**

The screenshot shows the Dig laser aimed into an excavation at the edge of a grassy surface, with the ship indicator at 96 m. Several pale, sharply triangular wedges run down the left lip of the cut, under the amber removal preview. A darker triangular gap appears below them. The exposed rock should meet the terrain continuously at every viewing angle.

Two causes, both visual. A mineral cell (quartz or copper) under a single vertex of a steep dug face was interpolated down the whole triangle and read as a pale wedge. `geology::facePigment` now averages the pigment along the face. Mining still tests the exact cell. Separately, the per-pixel cut mask and the stitched rock apron rounded their shared rim differently, which left scattered sky pixels along it. The mask now keeps less than one pixel of turf over the rim.

To check again, cut repeatedly into a steep bank, then look down the seam while moving sideways with the preview visible and hidden. The saved excavation is unchanged. A few isolated background pixels per frame can still appear at T-junctions between terrain rings, away from any cut.

## TERRAIN-02 · Cave entrances fall apart from the air

**Fixed · Player report, December 23, 2026**

From above, an entrance was a ragged hole with dark spikes and specks of sky, and past 156 m it closed up completely. On foot it looked right. The rock shell is pinned to the drawn ground, which is 2 to 64 m coarse away from the eye. High cameras also stretched the shell's wall strips to unequal lengths, and steep rims had wall points that were never pinned.

`source/cave-view.h` keeps the ground around the nearest entrance on its metre grid, using the same seam rules as edited river banks. The shell stays until 168 m to the side or 430 m up, and the terrain carries the shade of the opening beyond that, to about 1.4 km. The overhead colour pages in `source/overhead.h` carry it too (`caveView::stain`). Collision, cave shapes and saves are unchanged. Run `node source/test-cave-entrance.mjs`.

## SHELTER-01 · Animal dens squashed flat

**Fixed · Player report, December 23, 2026**

Far from the start, a den was a thin slab with flickering faces and slivers of grass. Its corners were built in planet coordinates. Near x = 20,000 km a 32-bit float spans two metres, so every corner landed on one or two planes. Burrows, nests and hives had the same fault. Close to the start they looked right.

`shelters::draw` now opens `Placed`, which shapes the shelter in metres around the eye, as trees and animals already were. It also clears the fractional offset left by the last animal drawn. Any new model needs the same local rig before its first corner.

Build 247 gives earthquake cracks, sandstorms, tornado debris, meteor and eruption shapes, digging chips, ore chips and tilled rows the same rig. Most far tilled rows had been missing. Street signs only stand within 11 km of the start, where floats are exact enough. Run `node source/test-shelter-shape.mjs`.

## CAVE-01 · Explorer floats with bent knees in a cave

**Fixed · Player report, December 23, 2026**

The explorer hung about 0.8 m above the floor with both knees bent, and could not get down. The game had them standing on the floor the whole time. Only the pose was wrong. `treadHeight` in `public/alpine.js` finds the floor under each boot, and in a cave that nobody has dug it returned the land overhead, so both boots reached for a step 0.8 m up. In dug caves and galleries, a boot beside a wall did the same.

It now uses the floor of the cave the explorer stands in, and a wall counts as no step. Collision, cave shapes and saves are unchanged. Run `node source/test-cave-boots.mjs`.
