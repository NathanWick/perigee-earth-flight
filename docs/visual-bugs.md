# Visual bug log

## TERRAIN-01 · White triangular gaps along a cut

**Fixed in build 229 · Player screenshot, December 20, 2026**

The screenshot shows the Dig laser aimed into an excavation at the edge of a grassy surface, with the ship indicator at 96 m. Several pale, sharply triangular wedges run down the left lip of the cut, under the amber removal preview. A darker triangular gap appears below them. The exposed rock should meet the terrain continuously at every viewing angle.

Two causes, both visual. A mineral cell (quartz or copper) under a single vertex of a steep dug face was interpolated down the whole triangle and read as a pale wedge. `geology::facePigment` now averages the pigment along the face. Mining still tests the exact cell. Separately, the per-pixel cut mask and the stitched rock apron rounded their shared rim differently, which left scattered sky pixels along it. The mask now keeps less than one pixel of turf over the rim.

To check again, cut repeatedly into a steep bank, then look down the seam while moving sideways with the preview visible and hidden. The saved excavation is unchanged. A few isolated background pixels per frame can still appear at T-junctions between terrain rings, away from any cut.
