# Build 176 · Earth Map, surface cache and field phone

## Survey to orbit

The engine starts with global relief, land cover and daylight imagery, including a 5,400 × 2,700 colour texture at the highest desktop setting. Those static maps already have a full image pyramid. A second full-resolution render of every tree on Earth at startup would require far more memory than the global imagery. The user's keyframe model fits the engine as a geographic cache with sparse, replaceable layers.

- The 4,096, 1,024 and 256 m regional pages follow the camera and retain six centres per scale. Survey pages at 128, 32 and 8 m now also keep up to six complete keyframes per scale on a 16-sample grid. The latter retain up to 1.69 MiB of height and colour samples plus working storage. They survive a round trip to orbit in the same session.
- A live regional stamp from the terrain editor or an impact sends its old revision, centre and radius to the survey cache. Each scale records dirty 16 × 16 blocks with room for neighbouring samples. A clean frame retains its ID and data. A damaged frame is copied, repaired with the same native ground sampler, then published when complete. The existing 1,024-point per-frame limit still applies. Major light changes, unknown revisions and undo can require fresh surveys. Edits crossing boundaries update multiple blocks.
- The global edit layer remains independent of lighting and weather. Its footprint comes from the journal. The engine groups overlapping edits, follows connected flood fronts and draws a higher-detail window as the camera approaches. WebGL now gives unchanged pages stable texture slots even when their drawing order changes. Each replacement updates just that slice's eight mip levels. The software worker receives changed pixels and references to unchanged pages.
- The base globe stays available when a detailed page is missing. The cache is memory-resident. Saved edits continue to use the existing journal. There is no permanent global tree-by-tree photograph. Seasonal cover outside surveyed forest still uses the climate model. The [previous analysis](planetary-continuity.md) describes the original transitions, storage limits and Build 175 measurements.

## Canopies

The old three-corner crown is gone. Trees use the same site, seed, size and species as before. Large broadleaf crowns gain overlapping clusters, conifers gain staggered branch tiers and small crowns retain a six-point perimeter. A retained grove stores the geometry between updates. A stable subset of distant skyline plots retires into the ground field as distance grows. Dense buildings reduce the available tree budget. This trades individual distant stems for larger nearby silhouettes within the existing buffer. It does not change harvesting or collision.

## Controls and instruments

In flight or on the Earth Map, use Page Down / Page Up or hold RB (R1) and tap left / right on the D-pad. The map also has slower, reset and faster buttons. Clock changes respect the shared-world restrictions. Tab cannot open an invisible wheel over the map. Fresh trigger and return presses can recover after focus loss with a drifting stick. The map sight overlay now handles the absence of local rays above 135 m.

Select the phone after wings on the belt or press Shift + P. Aim at water, terrain or a cloud. Put the phone away with the shortcut, the primary action on foot or a tool change. F3 remains available independently.

Within 40 m of an animal the top box says why it stands where it does: what it wants, what it is doing, how long it has been on its spot, what blocks its next step, its last hit or scare, when it was last updated and its clock. It is about the animal in the middle of the view, or else the nearest one.

- Purple marks the surveyed finite footprint. The inset includes the area beyond the view. Cyan follows connected wet samples for up to 240 m upstream or towards deeper sea. A route can end at a dry sill. An unresolved supply is labelled as such. Cave and externally supplied samples have less information.
- Finite basin readings report US gallons and boundary transfers in gallons per minute. Local estimates around rivers and seas use a 5 m radius. The overlay samples at most five times a second. A large cold survey can hitch. See [water validation](../WATER_QA.md) for conservation, release and reload tests.
- Physical atmospheric packets report liquid equivalent, origin, age, movement and visible sprites. The procedural cloud deck reports a field estimate. It has no individual reservoir. The estimate uses the spherical deck and wind field, so thin wisps and exact pixel hits can differ.
- The phone reports the altitude band, surface/orbit weights, survey page count and cumulative restores. WebGL reports retained buffers and compares actual vertex and index bytes to unindexed vertices. Flat-shaded geometry can grow when indexed. The software rasterizer has no equivalent index saving. FPS measures scene timing, including stalls.

## Reproduce

Run the following from the repository root. Browser captures need Playwright, Pillow, Chromium and a running local game.

```sh
npm run build
npm test
npm run test:water
node source/test-surge.mjs
node source/test-refinement.mjs
mkdir -p results
python3 source/test-god-pad.py "$URL"
python3 source/test-phone.py "$URL" results
python3 source/test-pinecrest.py "$URL" results
```

A 64 m radius impact at (96, 96) refreshed 3,072 of 49,152 samples across three scales. A clean location 100 km away kept its page IDs and required zero new samples. Adding an edit before an existing one in draw order updated only one texture slice. On a fixed-clock Pinecrest 155 → 500 → 155 m map run, mean absolute channel change in the west forest was 35.32 on zoom and 0.00 on return. The test uses the rendered map, including its sight overlay. The controller test uses a simulated standard DualSense layout. Hardware GPU and physical controller testing remain open.

### Measurements and limits

On a separate pair of 100-frame software Chromium captures at 960 × 540 and 1 km, Build 174 delivered 50.24 fps and Build 176 delivered 48.92 fps. The slowest single intervals corresponded to 4.31 and 4.87 fps. These are synchronous, stationary surface captures. Other runs on the shared machine varied substantially. Neither capture establishes 60 fps in flight. At the default 2× setting the render range test averaged 151,691 tree triangles on its short walk, up from 126,333 in Build 175. The retained layers make that extra detail feasible, but it costs space and time on refresh.

The 128 m approach grid used to omit subpixel channels. In the Salt River test that produced an elevation discrepancy of 0.90 m at a shared survey location. It now uses the same watershed query as the 32 m and 8 m grids. The refinement test checked 12,168 positions with a maximum error of 0.06263 m, consistent with rounding to eighths of a metre. The 588 shared samples agreed. An isolated three-page probe at 1,024 samples per call measured a median 3.70 ms and a 95th percentile of 7.06 ms after the fix. Two earlier probes ranged from 3.08 to 4.90 ms median. Cold pages can still consume a significant part of a frame.
