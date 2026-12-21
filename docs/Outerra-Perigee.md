# Perigee Earth Flight
## What Outerra can teach us about a living planet

The biggest gain so far came from asking a smaller question. Which river segments can possibly affect the ground under this point? After narrowing that list, Perigee can keep the same elevation, water and vegetation calculations. The result was faster in dense scenes and the sampled values stayed identical.

### Two changes in the playable build

**Find nearby river segments first.** Outerra describes looking up [vector roads](https://outerra.blogspot.com/2010/05/integrating-vector-data-roads.html) by terrain tile and blending them into terrain before fine detail. In Perigee, `source/drawn-rivers.h` now keeps a small index of the drawn segments that could cross each 2,048 m tile, including the banks. It retains up to 16 tiles, about 16 KiB of segment IDs. Edits invalidate the list and overlapping segments keep their original order. Short lists still use the simple scan.

| Drawn segments | Previous time | Indexed time | Change |
|---|---:|---:|---:|
| 192 near the test area | 14.09 ms | 9.54 ms | 32% less |
| 256 near the test area | 15.21 ms | 9.14 ms | 40% less |
| 512 near the test area | 16.20 ms | 6.75 ms | 58% less |
| 512 scattered | 12.72 ms | 10.91 ms | 14% less |

These are median times for a synthetic batch of 16,384 positions at 3 m spacing. It sampled elevation, water depth and region cover on both WebAssembly builds, with four warmups and nine alternating timed batches. The comparison checked identical results across a tile boundary and after reset and redraw. In the redraw test, the new path took 5.93 ms against 5.48 ms previously. Rebuilding a cache has a cost. The index only activates at 192 segments.

**Keep nearby trees available.** In `source/surface.h` the renderer reuses local tree geometry through more camera movements. This helps when looking up or down. The distance limit remains finite. The mountain changes in `source/earth.cpp` and `public/alpine.js` use actual terrain, finer texture sampling and atmospheric separation. The idea of several independent photographic mountain layers remains an experiment to evaluate.

| 1,180-frame walking trace | Previous | Current |
|---|---:|---:|
| Tree refreshes at either tested detail setting | 52 | 20 |
| Refresh time at 1× detail | 14.58 ms | 11.28 ms |
| Refresh time at 2.5× detail | 26.24 ms | 15.73 ms |

Most frames already reused the trees. Median engine time at 1× was 0.98 ms before and 1.00 ms after. The benefit is fewer expensive frames. Neither benchmark measures the full cost of displaying a frame on a player's GPU.

### Where to experiment next

1. **Measure streaming stalls.** Outerra's [job scheduler](https://outerra.blogspot.com/2010/09/asynchronous-job-scheduler.html) separates waiting for data from processing it. Track tile age, CPU time, uploads and discarded work during a high-speed flight. Give player collisions and visible shoreline changes priority over scenery refreshes.
2. **Match plants at different distances.** In [procedural grass rendering](https://outerra.blogspot.com/2012/05/procedural-grass-rendering.html) distant cover and nearby blades use the same underlying samples. Test that idea with a canopy height and density field derived from the game's actual trees. Removing a tree should update both views. Compare video of a moving camera and measure memory and upload cost.
3. **Improve the shore without affecting flow.** Outerra's [ocean rendering](https://outerra.blogspot.com/2011/02/ocean-rendering.html) uses distance and slope near a coast. A small field around the current wet boundary could guide foam and glints. Its [Great Flood](https://outerra.blogspot.com/2012/07/great-flood.html) illustrates changing sea level. Our dams, finite lakes and caves still need to account for barriers and water volume.
4. **Retain the edit history.** The [crater experiment](https://outerra.blogspot.com/2013/03/craters.html) is useful for compact terrain changes. Before trying any new representation, compare collisions, tunnels, beaches, vegetation and saved edits on the way out to orbit and back.

The published articles show useful precedents. They do not establish that Outerra renders distant mountains as flat pictures or that these techniques are unique to either engine.
