# How much of a forest should survive the zoom?

A forest should keep its share of the light in a pixel as the camera climbs. The useful part of the proposed planetary photograph is the reduction from many crowns to one colour. A single photograph would freeze the season, shadows and viewing direction. Cache the underlying coverage and material instead, then evaluate the current season and lighting when drawing.

## Where build 174 loses information

- At 1× range and tree detail the [dense forest pass](../source/understory.h) starts simplifying branches at tens of metres. Ordinary 5 m plots disappear by 285 m horizontally or 1,650 m vertically. [One plot per four](../source/woodland.h) can survive farther, up to 890 m horizontally or 2,040 m vertically. Per-tree variation, occlusion and vertex limits can shorten those distances. A selected tree keeps its identity, but the other three sites no longer contribute geometry.
- The [19 m lattice](../source/earth.cpp) has its own thinning schedule. Its distant crown area fades between 67% and 100% of each site's range, capped at 2,240 m. The vertical fade spans 980–2,090 m. By the time [the surface starts blending into orbit](../public/alpine.js) at 4,750 m, tree geometry has already disappeared. The blend finishes at 8,200 m at the default camera scale.
- [Ground paint](../source/earth.cpp) uses forest potential and a green pigment. Real trees use [species](../source/canopy.h), [age, sunlight, temperature and moisture](../source/succession.h). Extending detailed branches can delay the mismatch. It cannot give the paint the missing inputs.
- [Orbital WebGL](../public/scene.js) already combines a global ground survey, regional pages, closer surveys and a weather calculation. The relief texture's canopy contrast fades over a 160–1,170 m pixel footprint. The atlas carries a mean land colour. That colour alone cannot tell a deciduous stand from an evergreen stand of similar summer brightness. [Worker rendering](../public/world.js) has separate paths for close terrain and the globe. Both need the same date, latitude convention and cover interpretation.
- [Seasonal snow](../source/climate.h) already responds to the world clock in build 174. Local deposited snow contributes separately through `winterCover`. A warmer climate can reveal the land beneath a seasonal snowpack. Only measured deposits should supply runoff.

## Cost and a proposed cache experiment

These are storage and projection estimates. They exclude generation time, GPU copies and compression.

| Representation | Estimated cost |
| --- | ---: |
| Earth, 510 million km², one RGBA8 texel per m² | 2.04 PB before mipmaps |
| Same area, one RGBA8 texel per 5 × 5 m | 81.6 TB before mipmaps |
| Existing 2,048 × 1,536 RGBA8 global survey | 12 MiB, about 16 MiB with mipmaps |
| Existing [regional colour cache](../public/alpine.js), six 128² RGBA8 pages at each of three scales | 1.125 MiB retained payload, plus work buffers |
| Optional two extra bytes per texel at those three regional scales | 576 KiB retained payload |

A 5 m crown at 1,080 px viewport height and 60° vertical field of view projects to about 4.7 px at 1 km slant distance and 0.94 px at 5 km. Use projected diameter for individual crowns and projected ground footprint for surface samples. Distance alone misses zoom, oblique views and display resolution.

1. **Measure close coverage.** Rasterize visible crown footprints into world-aligned cells using accepted 19 m and 5 m sites and planted trees. Include crown overhang from adjacent cells. Count the uppermost crown once per subsample. Store evergreen and deciduous area fractions separately. Keep a height statistic for low-angle silhouettes if profiling allows. Instance shared crown meshes or use directional impostors while parallax is visible. Neither reduces the cost of finding valid sites.
2. **Reduce and compare.** Average linear-light, coverage-weighted colour and coverage together, weighting by surface area across latitude. Divide by covered area only when recovering a material colour. Keep water and bare soil separate. Fade from geometry to the missing share of coverage, avoiding a second dark shadow baked under each crown. Compare reductions with a supersampled top-down render. Where exact sites have never been evaluated, label biome estimates as approximations.
3. **Reuse stable work.** Start with the existing 256, 1,024 and 4,096 m regional surveys. Preserve their overlap copies and publication fades. Reserve a small share of idle work for the next page along the velocity vector, retaining pages behind the camera for reversals. Stop speculative work on a turn, teleport or sustained frame pressure. Record generation, upload, eviction and discarded work separately.
4. **Separate time from geography.** Change pigment using the same day length and lagged heat that drive local leaves. Compute snow by elevation and moisture before reducing across a mountain range. Snow at the mean elevation would miss cold peaks above warm valleys. Keep the static atlas reusable. Apply cut, fire, regrowth, construction and water changes to overlapping cells and their parents. Reject stale in-flight pages by region revision. Restore the same result after eviction and reload from the world journal.
5. **Check the return trip.** Compare the same forest and a control clearing in opposite hemispheres at matched solar lighting. Advance through fall, winter and thaw without moving, then descend and retrace the route. Check both renderers, including a first visit from orbit. A site warmed by previous flight should agree with a cold start within the measured approximation error.

## Published precedents

| Source | What transfers to this engine |
| --- | --- |
| [Outerra, procedural grass](https://outerra.blogspot.com/2012/05/procedural-grass-rendering.html) | A shared height mask defines distant cover and near blades. Derive tree cover from accepted sites so harvesting and exclusions survive reduction. |
| [Microsoft Flight Simulator 2024 architecture](https://www.flightsimulator.com/microsoft-flight-simulator-2024-faq/) and [biomes](https://www.flightsimulator.com/microsoft-flight-simulator-2024/) | Stream visible content and generate seasonal local detail. Here, demand can schedule local synthesis without adding a network dependency. |
| [Google Earth Studio, image tiling](https://earth.google.com/studio/docs/best-practices/) | Successively smaller tiles improve resolution. Its documented square boundaries give a specific failure case to test while panning across a page seam. |
| [CesiumJS tileset controls](https://cesium.com/learn/cesiumjs/ref-doc/Cesium3DTileset.html) | Use screen-space error, an explicit byte budget and bounded overflow during refinement. Keep a valid parent while a child loads. |
| [Unreal Engine virtual texturing](https://dev.epicgames.com/documentation/en-us/unreal-engine/virtual-texturing-in-unreal-engine) and [Nanite](https://dev.epicgames.com/documentation/en-us/unreal-engine/nanite-virtualized-geometry-in-unreal-engine) | Generate procedural material pages on demand. Cluster geometry where silhouettes matter. A full virtual geometry backend would require separate WebGL and software implementations and would still need seasonal material data. |
| [Guerrilla, Horizon Zero Dawn](https://www.guerrilla-games.com/read/gpu-based-procedural-placement-in-horizon-zero-dawn) | Rule-driven placement creates nearby density dynamically. Keep authoritative site IDs in the native engine so GPU batching cannot alter collision or saved edits. |
| [GPU Gems 2, geometry clipmaps](https://developer.nvidia.com/gpugems/gpugems2/part-i-geometric-complexity/chapter-2-terrain-rendering-using-gpu-based-geometry) | Nested grids update only newly exposed strips. Reuse the existing terrain rings and page overlap logic for coverage. |

[Generative Powers of Ten](https://powers-of-10.github.io/) presents Earth and forest zoom examples using joint multi-scale diffusion. [Genie 3](https://deepmind.google/blog/genie-3-a-new-frontier-for-world-models/) shows interactive forest traversal and describes consistency over minutes. Both are useful visual references for keeping landmarks legible during a change of scale. Neither demonstrates persistent edits to an entire Earth across arbitrary return journeys. The specific Anthropic clip mentioned in the [earlier handoff](claude-graphics.md) remains unidentified.
