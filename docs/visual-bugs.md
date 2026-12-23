# Visual bug log

## TERRAIN-01 · White triangular gaps along a cut

**Open · Player screenshot, December 20, 2026 · Exact location unknown**

The screenshot shows the Dig laser aimed into an excavation at the edge of a grassy surface, with the ship indicator at 96 m. Several pale, sharply triangular wedges run down the left lip of the cut, under the amber removal preview. A darker triangular gap appears below them. The exposed rock should meet the terrain continuously at every viewing angle.

To reproduce, cut repeatedly into a steep bank over a cavern, then look down the seam while moving sideways. Compare with the laser lowered, repeat with the shovel, then leave and return. Check both WebGL and software rendering. Verify the base surface cut mask, the stitched rock apron, triangle winding and the preview separately. The screenshot alone does not establish which layer is responsible.

Close after a moving-camera check shows no background leaks or pale wedges with the preview both visible and hidden, including after an edit and reload. Keep the saved excavation unchanged.

## TERRAIN-02 · Cave entrances fall apart from the air

**Fixed · Player report, December 23, 2026**

From above, an entrance was a ragged hole with dark spikes and specks of sky, and past 156 m it closed up completely. On foot it looked right. The rock shell is pinned to the drawn ground, which is 2 to 64 m coarse away from the eye. High cameras also stretched the shell's wall strips to unequal lengths, and steep rims had wall points that were never pinned.

`source/cave-view.h` keeps the ground around the nearest entrance on its metre grid, using the same seam rules as edited river banks. The shell stays until 188 m to the side or 430 m up, and the terrain carries the shade of the opening beyond that, to about 1.4 km. Collision, cave shapes and saves are unchanged. Run `node source/test-cave-entrance.mjs`.
