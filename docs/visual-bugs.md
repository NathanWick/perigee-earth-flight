# Visual bug log

## TERRAIN-01 · White triangular gaps along a cut

**Open · Player screenshot, December 20, 2026 · Exact location unknown**

The screenshot shows the Dig laser aimed into an excavation at the edge of a grassy surface, with the ship indicator at 96 m. Several pale, sharply triangular wedges run down the left lip of the cut, under the amber removal preview. A darker triangular gap appears below them. The exposed rock should meet the terrain continuously at every viewing angle.

To reproduce, cut repeatedly into a steep bank over a cavern, then look down the seam while moving sideways. Compare with the laser lowered, repeat with the shovel, then leave and return. Check both WebGL and software rendering. Verify the base surface cut mask, the stitched rock apron, triangle winding and the preview separately. The screenshot alone does not establish which layer is responsible.

Close after a moving-camera check shows no background leaks or pale wedges with the preview both visible and hidden, including after an edit and reload. Keep the saved excavation unchanged.
