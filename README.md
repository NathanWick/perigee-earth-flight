# No Man’s Craft

![No Man’s Craft](public/no-mans-craft.webp)

[Start here](HANDOFF.md) for setup, the v73 baseline and the current work branch. The [game specification](NO_MANS_CRAFT_REQUIREMENTS.md) describes the rules and controls.

A first-person exploration game with cockpit and chase cameras. Use the Worker build for multiplayer. The Worker serves the game shell at the root and synchronizes crew state through a D1 binding. WebGL 2 is preferred. The fallback requires OffscreenCanvas, Web Workers and WebP. Press F8 to check the renderer and recent frame timings. The software path reports camera draws and new scene images separately.

## Ground performance

F3 displays live frame pacing. F8 changes surface quality and shows the current resolution. Balanced and Performance can scale the world independently of the UI. The fixed-step simulation interpolates the on-foot camera at display time. WebGL keeps six world layers and the parked hull in separate GPU buffers. Changes to the world, lighting and view invalidate the affected layers.

Run `node source/test-smooth.mjs` for motion and geometry checks. Run `node source/profile.mjs ground` to measure CPU preparation only (requires Python with Pillow). Set WASM to an older binary for comparison. Set SOFTWARE=1 to include software rasterization. QUALITY=2 WIDTH=288 HEIGHT=192 N=100 reproduces the small Performance test with that switch enabled. For presented frame intervals, use `/lab.html` in the foreground and F3 during play.

## Motion and rendering

Position and velocity are double precision Earth-centred vectors. The 120 Hz integrator works in metres and seconds with a spherical Earth of radius 6,371 km. The flight computer supplies powered steering, radial lift and braking. Above 100 km, K disengages the motors for a two-body coast under inverse-square gravity. Steering resumes powered flight. An inbound coast hands back to descent guidance at 100 km. L or G from the starting orbit initiates a roughly 394-second powered landing. Press L again to abort, or after touchdown to lift off. T starts optional fast-forward and scales back to real time by 35 m. Holding W also permits a manual descent. The last metres use a powered flare to bring the gear down gently. Ground contact uses a locally level patch under the vehicle, with the same behavior on water. The aircraft remains parked until launch. Terrain tracking and powered manoeuvres are assisted. The flight integrator omits atmospheric drag, rotating-frame forces and thermal damage. Home is an assisted transit with eased altitude and velocity. Its telemetry describes this accelerated route.

Every view uses the same orthonormal camera basis. Above Earth the sky rotates with sidereal time. F7 sets the UTC date, sky clock and constellation visibility for this session. F9 toggles 600×. The clock starts at system UTC and also follows landing compression. The game uses Astronomy Engine, J2000 catalog stars and observer-relative solar system directions. The star catalog omits proper motion. The planet glyphs are enlarged for interaction. Other worlds retain simulated skies. Wheel, plus and minus zoom the lens or chase camera. Backslash resets zoom. The WebGL renderer projects a single curved, radially sampled grid around the sub-camera point with vertex displacement and depth testing. Clouds, sky and surface share a view ray. A finite weather volume extends from 1.8 to 5.7 km. It uses the orbital cloud map for regional coverage, a wind-advected periodic density field, and sampled lighting. Atmospheric haze depends on the estimated air column. The ship is a live triangle mesh with the engine glow projected from nozzle positions. A moving local origin preserves ground detail. Textures are resident throughout the flight. Rendering resolution adapts to frame time without changing the lens.

On systems without WebGL, workers compute sphere intersections, a height-field projection and a perspective star field. The fallback reprojects overscanned images for small camera rotations between completed worker updates. It uses a pre-rendered ship. Coastlines use Natural Earth country polygons distributed with QGIS. Relief, stars, clouds and city lighting are synthesized.

## Weather and wildlife

B or the cloud icon cycles dynamic weather, clear, cloudy, rain and thunderstorm. Transitions ease over several seconds of simulated time. M enables sound including rain and delayed thunder. V after landing opens a view you can drag to look around. Land supports procedurally distributed evergreen trees, meadow plants, and small grazing herds. Birds circle near the surface. The trees use billboard textures, deer use animated side views, and bird wings are projected joint by joint. Wildlife and weather are visual simulations. They do not affect the flight dynamics.

## Building and gathering

Use G to enter the workshop. V selects the piece, T turns a slope and Shift forces adjacent placement. Slabs and opposite slopes of one material can fill a one-metre cell. Partial pieces use previously unused material bytes in the existing save and crew operation format. The ship tests the entire cell for clearance. Work on foot within 3.2 m of a woodland trunk or decorated fir and hold X to cut. Logs appear after splitting. Z opens the backpack, V places a campfire and T switches the torch.

## Tests

Run `node source/test-safety.mjs` for the four historical 140 m failures in both landing modes. Run `node source/test-shapes.mjs` and `node source/test-camp.mjs` to exercise local edit replay, stacking, cutting and persistence. Run `node source/test-sky.mjs` for independent ephemeris fixtures. Regenerate them with `python3 source/sky-fixtures.py >source/sky-fixtures.json` using Skyfield and skyfield-data. Use `node source/test-clouds.mjs` for the software horizon tests. The cloud, coast and profiling fixtures require Python with Pillow. Use `node source/profile.mjs motion --verify` to sample world positions and CPU mesh preparation during two 300-frame walks. Browser GPU work is excluded. Use F8 for the live 240-frame window.


Run `cat public/physics.js public/universe.js source/test-flight.js source/test-expedition.js | node` from the project directory. Tests cover forecast easing, camera continuity through a storm landing, timing at four frame rates, takeoff, boosted manual descent, orbital drift, camera orthogonality and consistency of the celestial and terrestrial projections.

## Regenerating assets

Use Blender 4.3 for the spacecraft, GDAL and the QGIS Natural Earth map for the land mask, and Python with NumPy, OpenCV, Pillow and SciPy for texture generation.

```sh
blender -b -t 8 -P source/ship.py
cp /tmp/ship.png public/ship.png
blender -b -P source/export.py
blender -b -P source/parked.py
gdal_rasterize -burn 255 -ot Byte -te -180 -90 180 90 -ts 8192 4096 -l countries /usr/share/qgis/resources/data/world_map.gpkg /tmp/map.tif
python source/fields.py sky
python source/fields.py zone
python source/fields.py globe
python source/weather.py
python source/forest.py
python source/alpine.py
```

Inter, Space Grotesk and DM Mono are provided as Latin subsets. Their Open Font Licenses are included in public/.

## Expedition controls and scope

Use L to land on solid worlds, T for optional time compression, Y to exit, recall or board, and WASD to move. Q and E strafe. Shift increases running speed to 620 m/s. Space jumps. Click for mouse look, drag on touchscreens or use arrow keys. The ` key opens the thirteen-species wildlife journal. N opens navigation. Click a point on the celestial panorama to resolve a procedural system, or pick a nearby body. All trip assets are local to the loaded game. The fictional drive interpolates between local gravity frames over 16 or 22 seconds, carrying the background through the handoff with quaternion interpolation. The original Earth flight uses metres and seconds. Other bodies reuse its scale and gravity. These destinations are invented game worlds and the stellar addresses are image coordinates, not a scientific catalogue.

O opens the co-op panel. Invitations use a random URL fragment. Each browser sends its own position, world, movement mode, time and survey flags while joined. D1 stores the latest snapshot per pilot. Short polling, visual interpolation, room isolation, manual regrouping and a merged survey support cooperative play. Server state is casual and client reported. Peers expire after 7.5 seconds without an update. Checklists expire after 24 hours without new sightings. The simulation and weather run on each device. Rooms do not grant access to the site itself.

After building, run node source/test-crew.mjs to exercise the production Worker with two pilot IDs and an in-memory SQLite adapter.

## Wildlife and companions

Use the ` key to travel to an animal's habitat and watch the activity label. Walk beside a deer and watch for a glance. Walk into its flank to give it a gentle nudge. Try Sungrass Plains after dark for lions and zebras. K shows a selected companion's current activity. R calls pets to the place where you whistled. F8 pauses the game and shows a breakdown of the last simulated neighbourhood.

The territory clock in source/nature.h supplies an initial location and a broad feeding area. Local animals choose actions in source/minds.h from weather, neighbours, predators, food, home distance and stamina. A spatial index holds the last completed frame. Decisions run less often than movement. An animal outside local simulation for more than three game seconds rejoins its territory routine. These decisions are procedural and local to each browser. Only deer and elk use the existing fitted hoof cycle up close.

Nearby players influence the neck pose separately from navigation. Pets allow contact by default, including walking through a stationary companion. For gentle contact nudging, enable **Nudge pets on contact** in Companions (K on foot). Wild animals still respond to an inward step. Pets catch up over longer distances and use their own floor for feet and shadows under overhangs.

Wildlife uses stable territories outside named habitats too. On Earth, terrain steeper than about 50 degrees starts a slide. Steer sideways to reach a shelf, or use the super sprint to climb. A cliff can carry you into free fall. M toggles audio, including gravel, landings, axe hits and log pickups. X cuts a notch at the point of impact. Logs move into your pack one at a time. The inventory records the full yield as soon as the tree is felled, even if pickup is interrupted. Unfinished cuts last until travel or reload.

Personal pets use a bounded search around blocked paths. Temporary followers steer around neighbours and use a wider approach when recalled. Their routes and attention are transient. Existing owner, species, names, collars and herd preferences retain their save formats.

Run from the project root with Zig 0.13, Node and Python with Pillow installed. The profiles time the CPU work to prepare a frame with the WebAssembly geometry path. They exclude browser rendering and GPU time.

```sh
sh source/forge.sh
node source/test-wilderness.mjs --software
node source/test-slopes.mjs
node source/test-walk-camera.mjs
node source/test-animals-under-roof.mjs
node source/test-camp.mjs
node source/test-sounds.mjs
node source/test-decisions.mjs
node source/test-contact.mjs
node source/test-routing.mjs
node source/test-autonomy.mjs
node source/test-pets.mjs
node source/test-nature.mjs
node source/profile.mjs motion --verify
node source/profile.mjs pets --verify
node source/profile.mjs recall --verify
```

### Free flight and expeditions

Hold Shift with Space for a vertical burn, C to descend or WASD to fly. In space W follows pitch even with level assist. Steer with a drag or arrows. Release powered flight to coast and fall under gravity. The transit booster brakes away its extra drive speed on release. Press 0 to hold position. Controller RB or the touch Boost control works with movement. R still offers a parking orbit. Helios is a fictional geostationary mirror at longitude 12.1° E. Menu → Options shows range and bearing.

On Earth press 1–5 or use the tray. X or click uses the selected item. Z opens the backpack and armor slots. Talk with F near a ranger. The gold arrow follows the current objective, then points back to the giver. A quest, armor and flask are local to the player. Wildlife and sentinels respawn. Quest combat excludes players and companions.

Mira, Rowan and Ivo live on Pinecrest Green. Mira checks the terrain’s freshwater channel mask, bank access and flask origin. Rowan can send you hunting or ask you to observe a wild animal for two seconds within 15 metres. Wildlife navigation uses the renderer’s territory selection until a live animal takes over. Ivo uses the North summit and existing reserve overlooks. Stand there and press F to record the current terrain elevation. The backpack shows your assignment. Legacy survey jobs point to the summit and prior completed objectives remain claimable.

Menu → Weather sets the event and intensity. Levels 1–5 are game settings. Co-op clock and forecast changes apply to the room. While connected, landing compression is local to the ship. The clock rate in Sky & time is shared.

Rebuild the surface engine with source/forge.sh. Tests include source/test-globe.mjs, source/test-rangers.mjs, source/test-environment.mjs and source/test-crew.mjs (after building).

### Summit guardians and Helios

On foot, press 5 to equip Longshot. Use 5 again to frame the next guardian, C or right-click for the 6× scope and X or click to fire. The animated crown takes four hits at 0.6–5.9 km. A shell hit only alerts the giant. Get out of the marked impact zone before the boulder arrives. Controller users can hold RB and tap LB to equip or stow Longshot, then use R3 to locate, LT to scope and RT to fire. Use F3 or Options to show the FPS trace and the previous twelve seconds of play. Frame intervals and main thread work are measured on this device.

F6 opens the Earth view from Helios. See both ray segments in Mirror & rays, then follow the reflected ray to Pinecrest. Earth eclipses interrupt the path. The slow-motion camera uses geometric optics in an Earth-fixed frame. The glow and path are visual guides. Atmosphere scattering and beam power are not calculated.

A room keeps a separate ten-minute interaction history for combat, objectives and tree motion. The stump and voxel journal persists beyond that window. Nearby players on the same quest share objective credit and collect rewards separately. The closest 64 active wild poses per pilot are eligible for interpolation. Distant wildlife continues on its territory clock. Input and hits are client-reported, with ordered, deduplicated events. This is cooperative play without competitive anti-cheat.

## Flight clarity and giant motion

The day-colour texture is derived from NASA Earth Observatory Blue Marble Next Generation, obtained as bmng.jpg via matplotlib basemap-data 2.0.0. See https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/topography-bathymetry-maps/ for imagery credits. It provides broad land colour. The coastline, river index and generated elevations still control the game world. The filtered relief material from source/bake-slopes.py affects lighting only. F8 shows the last flight and surface buffer sizes.

Summit guardians run on a shared analytic route clock. In the ordinary distant pose, five tail anchors and two body samples are cached. Each new foot target uses five probes once. Nearby climbing adds transverse support and the same animated cross sections feed both rendering and rider contact. Jumps use a scaled ballistic arc for gameplay. Tracks are local session effects limited to 768 distinct pads. Vegetation checks and collision use a spatial hash. Construction above ground is flattened in memory at the time of a step, without writing a permanent save operation. Joining after a footfall does not reconstruct past destruction. The ground imprint texture requires WebGL 2.

Run node source/test-stride.mjs for contact, gait and destruction checks and node source/bench-giants.mjs for CPU timings on an isolated rig. Run node source/test-giants.mjs to exercise the riding, combat and recovery paths.

The bodies and faces of people are derived from the MakeHuman base mesh (hm08) and its targets, by the MakeHuman community, released under CC0 1.0. See http://www.makehumancommunity.org/ and `source/person-mesh.py`.
