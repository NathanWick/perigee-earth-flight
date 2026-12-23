> Build 176 supersedes the three-corner canopy and survey cache described here. See [the current implementation](field-phone-and-keyframes.md).

# Build 175 · Forests from the ground to orbit

Build 174 at `a2804f9` on `work/timber-v74` is the control. The experimental branch is `graphics/planetary-continuity`. This pass addresses tree silhouettes, terrain colour, seasonal coverage and survey scheduling. It keeps the simulation clock, save format, networking, tree positions and gameplay settings intact.

## What disappears on ascent

At normalised 1× range the outer tree envelope fades between 1,510 and 2,240 m horizontally and 980 and 2,090 m vertically. The desktop replay used 2× range. Branches, dense plots and sparse skyline trees each have shorter internal thresholds. The dense 5 m lattice gives way to a subset with one candidate per 10 m square. The former colour underneath used forest potential with a fixed green pigment. Climbing straight above a plot left the camera directly over the part with the least replacement colour.

The camera then blends the surface with orbital rendering between 4,750 and 8,200 m at normal blend scale. The 8, 32 and 128 m approach surveys feed into 256, 1,024 and 4,096 m regional surveys and a global land atlas. The orbital relief residual fades from 160 to 1,170 metres per pixel. These data sources sample terrain and vegetation potential. They do not store the species or history of every crown. Build 174 already had seasonal snow. Shortening daylight and canopy colour were missing from those static surveys.

## Distance experiment

An isolated build doubled the return value of `woodland::branchReach()`. The route in `source/bench-branch-reach.mjs` forces 22 m movements and reports medians over 16 measured frames per height. At 30 m this took tree vertices from 249,546 to 374,769. At eye level it took them from 323,556 to 381,249, while the count of tree triangles with the first vertex over 200 m off the centreline fell from 38,629 to 27,322. The 100 m control stayed at 198,705 vertices. Extending geometry can crowd out more distant trees inside the fixed arena. Branch reach remains unchanged.

In a separate Chromium WebGL comparison, raising range, detail and tree detail from 2/1/2.5 to 2.6/1.8/3.5 raised all submitted triangles at 30 m from 86,427 to 129,582, and at 100 m from 163,785 to 206,015. Both used five draw calls. These experiments establish costs on this route. The maximum useful range on a discrete GPU is still unknown.

## Vegetation handoff

The tree identities live on the original 19 m lattice and on 5 m plots. Once the complex geometry recedes, one in four of the latter plots is eligible for the longer skyline layer. The triangle fan used to halve its projected area when six corners collapsed to three. The old width correction depended on horizontal distance alone and ran hundreds of metres later. Looking straight down therefore exposed the full loss. Each wedge has one shortening radius. Multiplying both radii by the inverse square root of that shortening now keeps the horizontal area constant through the simplification. Trunks, targeting, harvesting and tree addresses stay unchanged.

The original terrain also used only horizontal distance to turn on generic forest pigment. A camera climbing vertically exposed a patch of untreated ground under the eye. Terrain now accounts for altitude as well. In the transition area, source/crown-field.h filters actual standing plots, placed trees and the original grove into 20 m cells. Crown area comes from species width, tree height, age and deterministic spread. Squared channel values approximate linear light. Four adjacent area and energy sums are bilinearly filtered before conversion back to colour. A saturating estimate of overlap prevents dense stands from accumulating unbounded opacity. Water and snow still shade the resulting ground.

The 64 × 64 direct-mapped cache uses approximately 144 KiB, plus about 1.2 MiB of additional terrain sample keys. An address collision replaces a single entry. Samples are built synchronously on demand. Local bed strokes reuse unaffected cells. Footprints, tree journal changes, site updates, clock changes and global edits invalidate dependent cells lazily. The tree stamp covers the entire grove, so a single felling can still cause a wider refresh. Measured foliage blends out from 270–410 m horizontally and 1,220–2,060 m vertically. Coarser terrain estimates mean autumn foliage using the regional sunlight, moisture and temperature response, without enumerating unseen forests. This does not rasterize every edited tree into the global atlas.
## Climate and persistent edits

The clock publishes the sine of solar declination and the lagged heat term for the same UTC day. At each location the terrain and flight renderers compute day length, a temperature lapse of 6.5 °C/km and moisture. The coarse canopy uses the short-day and chill parts of the ground foliage response. Wetness estimates the area of deciduous cover and elevation tapers it. A green lowland can turn amber while an arid area at the same latitude stays pale. This is a regional estimate. It omits individual age, species, drought and the precise evergreen fraction outside the measured area.

The WebGL ground survey stays reusable as seasons change. The shader tints land after blending regional and approach samples, then applies the seasonal snow fraction. The worker samples a reduced climate grid and the overview map caches a seasonal layer keyed on both thermal forcing and day length. Dry burns and excavations can take snow while liquid water remains visible. The existing edit atlas still draws water, regional cuts, rivers and burns from the journal. A thermal change does not mint water or modify physical snow storage. Local storm deposits are separate from the global seasonal approximation.

A short projection of recent motion leads regional page requests by 350 ms, capped at eight cells per axis. Teleports, map poses and turns in place do not move the prediction. An adjacent axial shift generates 4,096 samples and reuses 12,288. Each level keeps six completed pages and a working copy. Generation uses the existing idle callback budget, up to 3 ms per slice with an idle deadline. A previous page stays visible until the new page is complete. In the final synchronous Node fixture a cold three-page fill took 313.7 ms, 500 cached zooms took 4.0 ms total, six shifts including eviction took 127.8 ms and a cold return took 70.6 ms. The restored page matched the evicted one byte for byte. No separate GPU eviction measurement is available.

## Measurements and limits

Node 24.22.3, Zig 0.13.0, Chromium with SwiftShader, 960 × 540, shared four-CPU quota. There was no hardware GPU timer. Multiple jobs competed for CPU. These observations describe the test environment.

| Replay | Build 174 | Revised |
| --- | ---: | ---: |
| 1 km software surface, 100 animation intervals, mean FPS | 14.65 | 13.79 |
| 1% low FPS, one slowest interval | 0.80 | 0.64 |
| Median / p95 / worst interval in ms | 47.0 / 142.8 / 1,250.5 | 49.2 / 119.6 / 1,568.6 |
| Rapid ascent and return, mean / p95 thread CPU ms | 62.13 / 245.54 | 99.87 / 432.79 |
| Same route with Node --no-liftoff, mean / p95 ms | 97.80 / 401.58 | 84.30 / 406.71 |
| Peak tree vertices / tree refreshes in 180 frames | 518,703 / 89 | 518,703 / 89 |
| WASM linear memory in MiB | 380.75 | 382.13 |

The flight replay circles an 80 m radius, turns once, pitches three times and climbs from 2 m to 7,902 m and back. It measures geometry generation and welding on the calling thread after 24 warm-up frames. At maximum distance settings the stock engine averaged 98.52 ms and refreshed trees 103 times. Changing V8 compilation mode reversed the average ranking. Neither a speedup nor a stable 60 FPS is established. The browser checks isolate render passes from gameplay. One timed frame per altitude is for inspecting geometry and pixels, not estimating FPS.

The performance timings use the canopy build immediately before the final local map colour and snow-on-edit changes. The production run checks the altitude pairs, seasonal views, a city, a mountain, desert, coastline and a 42 km radius burn followed by a zoom to 1,500 km and back. At 15,000 km, a fixed temperate sample averaged RGB (73,105,100) in July, (125,116,105) in November, (192,206,224) in January and (74,105,100) in May. Nearby ocean channels changed by less than five levels. The daylight direction was fixed to isolate the seasonal response. The independent software worker returned to exactly the sampled summer RGB values after a winter cycle at both 12 km and 15,000 km.

Visible limitations include triangular crown silhouettes and speckle at 1 km and stalls during rapid travel. A large burn is legible in the regional overlay. Individual felled trees and buildings are not propagated into a full planetary mip hierarchy. Separate controller and save regression checks cannot substitute for a continuous hardware flight through a previously modified multiplayer world.

## Reproduce

Run the following from the repository root. Use clean capture directories. The browser scripts require Playwright, Pillow and system Chromium. Use two servers with independent builds for OLD and NEW. The capture scripts launch disposable profiles.

```sh
node source/bench-branch-reach.mjs
node source/bench-ascent.mjs
node source/bench-ascent.mjs --extended
node --no-liftoff source/bench-ascent.mjs
node source/test-climate.mjs
node source/test-forest-continuity.mjs
node source/test-orbit-cache.mjs
python3 source/bench-continuity.py "$OLD" results/before-cpu --cpu-surface --frames 1
python3 source/bench-continuity.py "$NEW" results/after-cpu --cpu-surface --frames 1
python3 source/bench-continuity.py "$NEW" results/seasons --seasons --xy 1800000 1180000 --heights 15000000 1000000 --frames 1
python3 source/test-season-worker.py "$NEW"
python3 source/bench-continuity.py "$NEW" results/landscapes --landscapes --cpu-surface --frames 1 --date 2026-07-15T18:00:00Z
python3 source/bench-continuity.py "$NEW" results/fps --cpu-surface --heights 1000 --frames 100
python3 source/test-season-frames.py results/seasons
python3 source/compare-continuity.py results
```

## Next work

1. Profile the rebuild spikes on a real GPU and a mobile device. Move cold plot work into small scheduled batches with a complete previous level visible during generation.
2. Replace the grove-wide stamp with per-cell dirty ranges. Preserve area, evergreen share and colour sums as measured cells retire into regional parents. Include building damage footprints and local storm deposits in sparse overlays.
3. The 10 km seams were traced in build 234. `uplands.webp` repeats every 8,192 m, but had been baked where `rockChart` already rotates the land, so it showed unrelated ridges and its borders never met. `node source/bake-flight.mjs uplands` now bakes the plain survey with `reliefReference`, and `source/test-ground-tile.mjs` compares it with the engine. Elevation did not change. The straight lines north and west of the valley are Gilbert's surveyed streets and are intentional. The real land still repeats within about 10 km of home, because existing saves depend on it.

See [the research and storage estimates](planetary-research.md) for the cache tradeoffs and references.
