# Perigee

A static, third-person flight game. The browser needs OffscreenCanvas, Web Workers and WebP. Serve dist/ over HTTP. All textures and the original ship render are included.

The simulation uses seconds, metres, a spherical Earth of radius 6,371 km, great-circle navigation and altitude above the local terrain. The timer advances from animation timestamps and stops while paused or hidden. In assisted flight the ship controls pitch and speed with a prescribed braking profile. This is a powered arcade flight model. It does not simulate gravity, heat transfer, or the orbital mechanics of unpowered reentry. Press G on the opening orbit to reach the ground in about 393 seconds.

The renderer computes the horizon from ray intersections. A height-field projection blends into the orbital projection from 66 to 38 km. There are no texture downloads in flight. The starting region has a higher-resolution map blended into the global map. Coastlines use Natural Earth country polygons, distributed with QGIS. Relief, lighting, stars and clouds are synthesized. The chase view composites a Blender render with live flight effects.

## Tests

Run `cat dist/physics.js source/test-flight.js | node` from the project directory. The test covers autopilot timing at four tick rates, horizon calculations, takeoff and boosted manual descent.

## Regenerating assets

Use Blender 4.3 for the spacecraft, GDAL and the QGIS Natural Earth map for the land mask, and Python with NumPy, OpenCV, Pillow and SciPy for texture generation.

```sh
blender -b -t 8 -P source/ship.py
cp /tmp/ship.png dist/ship.png
gdal_rasterize -burn 255 -ot Byte -te -180 -90 180 90 -ts 8192 4096 -l countries /usr/share/qgis/resources/data/world_map.gpkg /tmp/map.tif
python source/fields.py sky
python source/fields.py zone
python source/fields.py globe
python source/alpine.py
```

Inter, Space Grotesk and DM Mono are provided as Latin subsets. Their Open Font Licenses are included in dist/.
