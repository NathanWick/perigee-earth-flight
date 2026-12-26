# Graphics review for No Man’s Craft

The graphics specialist checks how terrain, vegetation, wildlife, buildings, ships and held objects look while moving and from a stationary camera. Keep this review alongside the controls in Settings.

## Distance controls

- **Render distance** changes the visible footprint. The outer tree envelope runs from about 1.57 km at 70% to 3.36 km at 150%. Haze, altitude, local density and the geometry budget affect the actual horizon. The original desktop default is 110% and the mobile default is 100%.
- **High-detail distance** changes the switch to simpler models within that footprint. The default is 100%, adjustable from 70% to 180%. Branches, tapered grass, wood grain and wildlife detail have different transition bands. Small structural members keep closed round ends. Terrain preserves its fixed chart lattice, a full morph into each parent ring and the existing mesh size limit. Visibility and detail both influence the number of terrain samples.
- The two preferences live in the device settings. They invalidate rendered scenery without changing the world revision, collision sites, world generation or the contents of a save. High values can increase CPU time, GPU load and memory traffic. The finite vertex budget still takes priority over additional scenery.

## Lighting

Landing lights turn on near the ground after dusk. The searchlight uses the actual hull pose in the cockpit, in chase view and after disembarking. The beam width shown in Settings is the full cone angle. The lumen dial controls an artistic brightness response with distance falloff, a bright core, softer spill and extra attenuation in rain. The numerical setting is uncalibrated. The beam fades by 8 km and is limited to the near-surface renderer. The orbital map does not project it.

The WebGL surface shader in `public/alpine.js` and the software pass in `source/lighting.h` share five vectors in camera-relative metres. Tilt and aim are independent of camera orbit. The held torch uses the moving flame's position, even in chase view. Nearby mounted lights illuminate the surfaces around each source, including when viewed from across a cavern. WebGL lights the nearest sixteen placed emitters and the software renderer the nearest four. Surfaces facing away from a lamp stay dark.

`public/shadow-maps.js` draws the WebGL shadows. The engine collects silhouettes once (`casters` in `source/sun.h`, `collectCasters` in `source/earth.cpp`) in seven parts: plants, four hands of buildings, moving objects and tree stands. One hand is refreshed per frame, so walking through a town never rebuilds it all at once. Three sun maps cover 64 m, 232 m and 880 m around the player, the last one wider with altitude and drawn from the retained scenery. A map redraws only after the sun, the player or its scenery moved enough to show. The nearest eight lamps have cube shadows in one atlas, two redrawn per frame at most, including cave rock. Phones and the fastest graphics setting use half-width maps and four lamp shadows. Software rendering keeps the single 85 m sun map and has no lamp shadows.

## Upscaling

`public/upscale.js` holds an optional last step for the surface renderer. The scene is drawn into `stage`, a smaller target. One pass smooths its edges, one (`GATHER`) joins it with the last frames at the canvas size, and one sharpens. Where a picture has to stand for itself (photos, maps, previews) two passes of FidelityFX Super Resolution 1.0 rebuild it instead. Drops and flakes move too fast for that, so `rain-chip.js` marks its pixels with an alpha of 254: `GATHER` leaves them out and the last pass lays them on top. Drops, flakes and the sparks of a flame from the engine carry vertex code 63, name their place with `fleeting::add`, and get the same alpha in `alpine.js`; `moving` draws them without blending, which would undo the mark. Multisampling is left out on purpose: it shows hairline gaps between faces as dotted lines, and the effects copy the depth in the middle of a frame. `stage` is null when the setting is off, and everything draws to the canvas as before. A pass in `alpine.js` that returns to the visible picture must bind `overhead.active?page.live.fb:stage`, never null. Effects over the whole picture belong right before `conclude()`. The canvas keeps its size while the scene's own size adapts, so a change of resolution never clears the picture. Views from above use the overhead page, which is already finer than the canvas and skips the upscale.

One look at each pixel misses whatever is thinner than a pixel, so stems turned into dots and fields into grain, and upscaling made every dot bigger. `lookAside` in `alpine.js` therefore tilts the view by less than a pixel, a new spot each frame, and `GATHER` finds where each point was a frame ago from the depth of the scene. Nothing drawn needs to know about it. Rules it depends on:

- The past counts only as far as it resembles this frame around the same spot. Something that moves by itself (a branch, an animal) falls back to this frame at once.
- What follows the lens (the walker, a car) is looked up at the same place on the screen, up to `near` metres ahead. Hands and tools always are.
- A jump, another world or a sharp turn begins a new picture.
- The tilted axes are not square to each other. A shader goes to the screen with `point*axes` and back into the world with `back*point` (`outward` in `alpine.js`). `axes*point` misses distant ground by centimetres, another way each frame. `test-upscale.mjs` checks the page files for it.
- It still helps when a thin thing covers at least one drawn pixel. `plants.js` widens leaves seen on their edge for that, in every graphics mode. New thin shapes should do the same.

Without a choice of the player's the game decides (`try-out.js`): Sharper goes on where there is a real graphics card and play stays smooth, and comes off again if that made it slow. It is off in software drawing, on phones and in Performance quality.

`rainTrial.start('upscale')` compares the choices on the spot, with the graphics chip's time where the browser gives it.

## Regression checklist

Run `node source/test-detail.mjs`, `node source/test-render-range.mjs`, `node source/test-lights.mjs` and `node source/test-shadow-casters.mjs` against the paired WebAssembly build. Repeat `test-ground-motion.mjs`, `test-woodland.mjs`, `test-stumps.mjs`, `test-anatomy.mjs`, `test-planetsurface.mjs` and `test-cockpit.mjs` after changing the models or camera.

Compare a moving forest route, a crowded settlement and a snowy slope with one slider changed at a time. Check a full camera orbit around the parked hull, switching the beam while standing still, torch placement on a cave wall and a dark descent in both rendering modes. Use fresh isolated browser contexts for tests. Preserve players’ existing local data.

## Flight horizon

The final Earth terrain ring uses 512 m cells and can shift by two cells as the camera travels. Both renderers finish the atmospheric fade before its nearest possible edge. The fade uses physical ground distance and chart distance to handle east–west compression near the poles. Apply the shared horizon colour after night lighting and distant map overlays. A second night tint makes the square footprint visible again.

Run `node source/test-surface-horizon.mjs` and compare nighttime ascents at 2.5 km and 4.5 km in both software and WebGL. Check the view toward a corner of the terrain grid and at high latitude.

## Moon and landing lights

The near renderer draws the lunar disc before terrain so nearer objects can occlude it. The orbital renderer takes the same position and texture through the crossover. The Earth-facing side is centred on lunar longitude zero. The disc is deliberately larger than its real angular size. The local lunar landscape is procedural. See “Craters on the Moon” in HANDOFF.md. Run `node source/test-moon.mjs` for camera continuity and phase at arrival.

The 1280 × 640 LROC colour atlas in `public/compact/lunar.jpg` comes from [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/), courtesy of NASA/GSFC/Arizona State University.

Each landing light follows a line of 15 LEDs along the bottom of a swept wing. Ground falloff is measured from the nearest point on that line. Test overhead darkness and both pools independently from the forward beam.

## Distant terrain and map tilt

The second retained terrain buffer carries five nested levels with 32, 64, 128, 256 and 512 m cells. Together they cover the area beyond the finer landscape. On a slow approach or during a God survey, build all directions when the vertex arena has room. The WebGL path then translates and rotates the saved buffer using its original camera basis. A nearby ridge crosses a distant ridge at its true depth. The approach preserves the occlusion and terrain edits of the mesh and costs more on first upload than a single image.

The ring is reusable while its central opening stays on the same 32 m anchor, the atmosphere and lighting remain stable and the terrain and water invalidation checks pass. Camera yaw, pitch and field of view can change independently. The 8 and 16 m rings move separately. In high surveys they become the centre of the view and the old middle buffer must be cleared. Fast travel uses the original clipped upload and its angular guard when rebuilding. Lighting on distant slopes uses adjacent elevations from the same ring, fading at the inner and outer boundaries.

Run `node source/test-mountain-cache.mjs` to inspect all four quadrants on every level, rotate the eye, cross the two cache boundaries and tilt the map through the 8 and 16 m transitions. Also run `node source/test-surface-horizon.mjs` for software horizon continuity and `node source/test-tributaries.mjs` for near and distant edit invalidation.
