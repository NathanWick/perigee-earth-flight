# Perigee

A static third-person flight game. Serve dist/ over HTTP. WebGL 2 is preferred. The fallback requires OffscreenCanvas, Web Workers and WebP. Press P to check the renderer and recent frame timings. The software path reports camera draws and new scene images separately.

## Motion and rendering

Position and velocity are double precision Earth-centred vectors. The 120 Hz integrator works in metres and seconds with a spherical Earth of radius 6,371 km. The flight computer supplies powered steering, radial lift and braking. Above 100 km, X disengages the motors for a two-body coast under inverse-square gravity. Steering resumes powered flight. An inbound coast hands back to descent guidance at 100 km. L or G from the starting orbit initiates a roughly 394-second powered landing. Press L again to abort, or after touchdown to lift off. T starts optional fast-forward and scales back to real time by 35 m. Holding W also permits a manual descent. The last metres use a powered flare to bring the gear down gently. Ground contact uses a locally level patch under the vehicle, with the same behavior on water. The aircraft remains parked until launch. Terrain tracking and powered manoeuvres are assisted. Atmospheric drag, Earth rotation and thermal damage are not simulated.

Every view uses the same orthonormal camera basis. Stars have fixed celestial directions. The sun is projected from an inertial vector with geometric horizon occlusion. The WebGL renderer projects a single curved, radially sampled grid around the sub-camera point with vertex displacement and depth testing. Clouds, sky and surface share a view ray. A finite weather volume extends from 1.8 to 5.7 km. It uses the orbital cloud map for regional coverage, a wind-advected periodic density field, and sampled lighting. Atmospheric haze depends on the estimated air column. The ship is a live triangle mesh with the engine glow projected from nozzle positions. A moving local origin preserves ground detail. Textures are resident throughout the flight. Rendering resolution adapts to frame time without changing the lens.

On systems without WebGL, workers compute sphere intersections, a height-field projection and a perspective star field. The fallback reprojects overscanned images for small camera rotations between completed worker updates. It uses a pre-rendered ship. Coastlines use Natural Earth country polygons distributed with QGIS. Relief, stars, clouds and city lighting are synthesized.

## Weather and wildlife

B or the cloud icon cycles dynamic weather, clear, cloudy, rain and thunderstorm. Transitions ease over several seconds of simulated time. M enables sound including rain and delayed thunder. V after landing opens a view you can drag to look around. Land supports procedurally distributed evergreen trees, meadow plants, and small grazing herds. Birds circle near the surface. The trees use billboard textures, deer use animated side views, and bird wings are projected joint by joint. Wildlife and weather are visual simulations. They do not affect the flight dynamics.

## Tests

Run `cat dist/physics.js source/test-flight.js | node` from the project directory. Tests cover forecast easing, camera continuity through a storm landing, timing at four frame rates, takeoff, boosted manual descent, orbital drift, camera orthogonality and consistency of the celestial and terrestrial projections.

## Regenerating assets

Use Blender 4.3 for the spacecraft, GDAL and the QGIS Natural Earth map for the land mask, and Python with NumPy, OpenCV, Pillow and SciPy for texture generation.

```sh
blender -b -t 8 -P source/ship.py
cp /tmp/ship.png dist/ship.png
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

Inter, Space Grotesk and DM Mono are provided as Latin subsets. Their Open Font Licenses are included in dist/.
