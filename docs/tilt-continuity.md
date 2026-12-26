# Build 177 — Looking across the landscape

## Camera and draw distance

The former camera moved sideways by approximately height × tan(tilt). At 900 m this put the eye 3.5 km behind the intended subject at maximum tilt. At 85 m it sometimes placed the eye underground. The forest renderer also spent its budget by traversing square rings and the zoo culled entire sections of fence based on the size of one member.

The local camera now samples the sight line, raises the anchor enough to clear terrain, and corrects pitch to keep the brush centred. Above 155 m zoom, the camera orbits the target for the additional distance. At maximum tilt on the 900 m setting in the Pinecrest test the eye was 340 m above the target, 1.33 km back. The altitude label reports the actual rise. The spherical projection takes over at planetary scale. Narrow ridges between terrain samples and individual buildings can still obstruct the sight line.

Native tree passes share a radial offset table with interleaved octants. Nearby trunks and branches take priority. Farther out, projected width and parallax determine when a crown can use one of 32 cached masks. The atlas is 32 KiB and covers four crown families at eight elevations. Both rasterizers use the same masks, with a tree's actual position, colour, growth and snow. Simplified silhouettes and filtered canopy cover remain approximations. Within the maximum geometry budget dense scenes can still thin out. Edits feed the existing physical grove, local filtered canopy and regional page caches.

Keep the tile pyramid for high views. A single Earth-wide photograph at 1 m per pixel would need about 510 trillion surface samples before depth or revisions. The current engine retains a bounded set of pages near travelled locations. Remote regions still use sampled terrain, vegetation and climate. A useful next step is to store site-derived canopy coverage, roof colours and depth in persistent parent tiles and time-slice cold tile updates. See [graphics](graphics.md) for the five mountain bands. They preserve actual depth with coarse geometry and reuse WebGL buffers across turns.

## Using the controls

| Action | Controller | Keyboard |
| --- | --- | --- |
| Change God picker | RB in a picker | M |
| Choose | D-pad then A | Arrows then Enter |
| Change map cloud visibility | LB + right stick click | V |
| Run from above after setting an event target | X | X |
| Watch from the selected lookout | A | Enter |
| Move between Settings sections | LT / RT | Page Up / Page Down |
| Step through a list | LB / RB | Shift + Tab / Tab |
| Walk cabin | Ship wheel → Walk cabin | Shift + I |
| Cabin phone | X | Shift + P |
| Hover / coast / pilot | A / B / Y | 0 / K / E |

Use the corresponding face-button positions on PlayStation. The six God pickers are Wheel, Grid, Hotbar, Deck, Quick list and Star Trek. The last one retains clickable parent levels down the left edge. Last action reselects a tool without firing. Layout choice is stored locally. Lookout confirmation and Run on map both use the same event simulation.

The cabin transports a bounded eye through the moving hull, with seats, lockers and consoles acting as obstacles. Flight guidance stays on the ship. The window and floor glass reveal the live scene. The phone distinguishes interior geometry from the external viewing ray. Its regional cloud estimate and tracked packet readouts have different data sources.

## Impacts and atmosphere

The aircraft computes a nominal release point and holds the payload for three seconds. From release, game-time integration runs at 80 Hz with inherited forward velocity, gravity and increasing drag as the canopy opens. The renderer interpolates partial steps. A payload checks live terrain, water and footing and commits the crater once on contact. Each member of a formation can arrive separately. The model uses still air and a four-metre nose offset. It does not simulate aerodynamic tumbling or collisions with every moving object.

A surface impact records the snow already present. The visible char is strongest inside the crater and tapers out to 1.35 radii. New deposited snow covers it progressively up to 3.5 cm. Old snow and elapsed time alone cannot re-whiten the crater. Thaw reveals the ground again. Atmospheric packets carry the stored snow and airborne dust across reloads in solo Earth worlds. The map can show the same drifting smoke, weather and fallout when the camera is high enough to see them.

## Reproduction

Run the general and water suites, then run the following against a disposable game profile with Chromium and Playwright. Substitute the game server URL as needed.

```sh
npm test
npm run test:water
python3 source/test-tilt.py http://127.0.0.1:3000 /tmp/locations
python3 source/test-tilt.py http://127.0.0.1:3000 /tmp/canopy --trees
python3 source/test-tilt.py http://127.0.0.1:3000 /tmp/layouts --menus
python3 source/test-god-pad.py http://127.0.0.1:3000
python3 source/test-pad-surfaces.py http://127.0.0.1:3000
```

The tilt harness replays standard controller input, checks terrain clearance and projection, and saves the frames. Inspect the images for visual seams. A centred target by itself does not guarantee correct imagery. The menu sweep checks reachability in the current profile, including hidden and collapsed controls, with separate checks for sliders, text input, scene playback and exiting dialogs. It does not execute every action or cover every device.

## Gilbert water check

The old F3 gauge and pump treated the salt lagoon biome as open ocean. That rule applied even when no channel crossed its shoreline. In the unedited world, Pearl Lagoon lies roughly 7.2 km east of Gilbert. Its measured 71,207 square metres hold 557,483.5 cubic metres in the test fixture. Build 174 allowed a 1,000 litre draw without reducing the sampled depth. Build 177 reports finite storage and debits the body by exactly one cubic metre. Mirage Springs to the southeast is also finite. Rosewater Delta and Frostcut Gorge have river axes. Run `node source/test-hydraulics.mjs` to check the lagoon perimeter and both readouts. User-built canals or flooding can change a saved world's connections.

## Measurements and limits

At the 2.5 tree detail setting the standard detail test fell from 174,570 tree triangles in build 176 to 128,817 in this build. In the simulated controller sweep the lowest tested eye clearance over Juniper City improved from −54.66 m to 18.70 m. The narrowest zoo rails still break up at subpixel sizes. The 85 m turn benchmark on software Chromium measured 155.9 ms median draw time over five changing views and 4.8 ms over a five-frame stationary sample. This measures synchronous rendering, excludes gameplay and cannot establish hardware frame rate. The 800 × 480 WebGL smoke run at the forest site submitted 191,067, 156,687 and 115,292 triangles at 155, 230 and 650 m. Cold starts and fast turns remain expensive. Next measure a sustained player-driven rotation on physical graphics hardware, then tune per-frame budgets for visible canopy, thin structures and terrain uploads.
