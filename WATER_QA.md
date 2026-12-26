# Water QA agent

Run `node source/test-water-scenarios.mjs` from the repository root after building the game. The Earth fixture loads the current `public/earth3d.wasm` and world data using Node and Python with Pillow. Each scenario starts with a reset in a private engine instance. The suite never opens player saves.

| Experiment | Expected outcome |
| --- | --- |
| Break the bank at Lake Mead | A 10 km wide excavation stays dry until connected. The near bank, centre and far gauge wet in order. From eye level and 17.5 km the same shallow first sheet precedes the rise to 89 m. Reload during the rise and check that the job sleeps when full. |
| Pour 140 m³ into a pond at (400, 138), then open a downhill outlet | The source falls as the front travels. Integrating the wet cells still gives 140 m³. |
| Cut a trench off Ember Canyon | It stays dry until connected, then fills to river level. |
| Dam the river, then cut through the crest | The upstream level rises, the downstream bed dries and the breach restores flow. |
| Cut a 12 km radius basin at (−239700, 355000) beside the Colorado River | Inland ground stays dry until the front arrives, then fills to the 89 m waterline. A mesh sampled while dry must show the arriving water without a camera change. |
| Connect three overlapping dry excavations to the Colorado impact | Gauges at 0, 7, 12.5, 17.7 and 23 km become wet in order. Reload mid-flow, then after equilibrium. Extend a filled cut and check that the next surge starts at the wet edge. |
| Dig a 20 m wide pit beside the duck pond at Terrace Farms (−15, 76) | The pond, 497 m³, runs into the pit and both share one surface. A pit saved before the fix fills after loading. |
| Dig through the brook in the great hall at (13205180, −4996837) | The brook falls into the pit, which fills to its lowest rim at 285.5 m. The hall and the bed below stay dry. |
| Excavate a deep pit east of the spring-fed cavern at (−131072, 157), then open a higher channel | The lake level falls. At 10 seconds a continuous waterfall reaches the receiving pool. At 35 seconds the pit holds more water. Total volume grows only by the spring inflow. |

Inspect both simulation and rendering. The runner checks the actual water triangles from overhead and side cameras against measured water levels. For shader or visibility changes, also review in-game images from both directions and below the surface. Mesh checks alone cannot detect final shading or depth-buffer errors.

For each failure, report the location, elapsed simulation time, source type, measured levels and missing or extra geometry. Add a reproducer before changing the engine. Keep the multi-outlet, still-pool, water-mesh and persistence checks in `source/test-lake-outlets.mjs`, `source/test-still-pools.mjs`, `source/test-water-mesh.mjs` and `source/test-watersave.mjs` passing alongside these scenarios.

## Finite spill and dry-down

Run `node source/test-flood-soil.mjs`. A 12 L tin on the meadow leaves a dark patch that can water roots. Check reload, Hold and one day of elapsed time. Dry ground returns to its original map colour and releases its storage. The 120 m³ meadow spill and 3,000 m³ crater spill each travel over 35 m in the first 20 seconds. Both should stop surface work within 600 seconds. Water outside the crater soaks away within half an hour. The crater keeps what it holds up to its rim. Check that the weather card drops “Flood leveling” even if smoke is still present.

After emission completes, a standalone surface release with no other inputs or withdrawals should equal `floodVolume() + floodOut() + floodAbsorbed()` within floating point tolerance. The final term records cumulative infiltration. Soil drying never debits the liquid budget twice. Keep the engineered outlets, natural lake gauges and cave springs in the suite.

## River grade, obstructions and continuity

Run `node source/test-river-continuity.mjs` with both the rebuilt engine and the flight textures from `node source/bake-flight.mjs`. The test finds the wet cross-section every 5 m through all four river reserves. At Frostcut Gorge the old southbound waterline rose from 7.0 m to 466.4 m between chart northings 2450 and 1850. Both locations still reported over 3 m of depth. Look south from (0, 2320) at 600 m above ground, then follow the channel at eye level from (45, 2110). The graded reach should remain visible into the level pool, with dry ground beyond its far bank. These pools are the ends of supplied reserve reaches without a surveyed downstream link. They use the river supply model and have no separate finite inventory.

Also check the level brush, a raised barrier and a depression on a flowing reach. The upstream side should back up at an obstruction. Below it, flow should resume after spill without wetting the high crest. During filling, check the current and the phone supply trace against the local surface on the far slope. After a reload, an eastbound drawn channel must reconnect in the original direction. Neither case should leave a permanent simulation job.

Run `node source/test-flood.mjs` to compare a clean opening in a wall with a deep breach in the same channel. With 120 m³, the clean opening passes water to the first downstream gauge within 6 seconds. The deep breach stores it below the sill first. Both must wet the near gauge before the far one and account for all water.

## A metre-wide breach into a regional basin

Run `node source/test-ocean-breach.mjs`. It uses two coastal sites, checks that the last metre of rock keeps each basin dry and then breaks the sill with the one-metre laser. The first wave crosses the local trench before the larger basin receives water. The test reconciles a saved moving front and changes the observer distance. It then replaces the last block while the pool rises, checks that stored water survives a reload with no incoming supply, and reopens the channel. Processing stops again at sea level.

For an eye-level view at the first site, face west from (−514483, −50000) on the dry floor at −2.4 m. Just after the last cut at (−514490, −50000), the front travels down the trench toward the viewer. At 1.25 game seconds the ground at the viewer should still be dry. At 2.75 seconds roughly 1.55 m of water covers it. The middle of the basin is still dry at this point. As with the larger river scenarios, the regional fill runs on accelerated game time. Its discharge uses the narrowest measured section of the supplied route. Closed lakes have a separate finite inventory.

## Regional flood timing and performance

### Current water sources and time jumps

In an isolated world, release 120 m³ at (36, 138) and another 120 m³ at (−130, 67). Move the inspection window away. After ten seconds both emitters are empty. Solo play should still list both origins. The map should measure from its centre and the walking display from the player. Save and resume during discharge and again while spreading. Check that a legacy save shows the moving sheet, an impact wave has an impact point and a river-fed basin points to its supplying bank. See `source/test-flood-soil.mjs`.

Run `node source/test-water-clock.mjs` for catch-up with and without idle time, short idle deadlines, stale callbacks, holds and volume accounting. On a long calendar jump, verify that the camera is usable throughout, queued time is labelled in game units and the indicator clears. For a larger stress case pour 3,000 m³ at (−130, 67) on undisturbed Earth with worldwide tributaries. Compare at fixed simulated times. Build 203 reached rest in 467 s with 2,643.33 m³ liquid and 356.67 m³ absorbed using quarter-second calls to `flowStep`. Measure simulation CPU separately from display time.

The v205 and v206 comparison used `worldStreams(1)` and a fresh world for each release. Call `flowStep(.25)` four times per simulated second until bit 8 clears. Compare the bytes of `saveWater(6)` at 1, 10, 20, 30, 45, 60, 90, 120, 150, 180, 240 and 360 seconds while active, then at rest. All 45 snapshots matched. The four runs used 73.14 and 48.49 seconds of thread CPU time respectively on the development host, excluding setup and snapshots. Timing varies with system load.

| Site (m) | Release (m³) | Terrain | Time to rest in both builds (game seconds) |
| --- | ---: | --- | ---: |
| (36, 138) | 120 | Unmodified | 115 |
| (400, 138) | 3,000 | `edit(400,138,14,44)` | 336 |
| (36, 138) | 700 | Unmodified | 318 |
| (−130, 67) | 3,000 | Unmodified | 467 |

### Water nobody is watching

Run `node source/test-flood-pace.mjs`. The same pour is compared beside the player and from 7 km away. From afar it is worked on every four seconds, in under 35% of the frames, never more than the interval behind on this computer, and it does not redraw the ground. With a look every second the depths are the same to the bit as with a look every frame. In the game, pour at Mirage Springs, travel away, wait and come back: the water has moved on. The card in Running events says how often it is refreshed and whether it is catching up.

### Regional views

Run `npm run test:water` for the water regressions. In `source/test-god-mode.mjs`, compare 4 and 60 steps per second while changing viewing distances, and check both orbital colours and local water triangles. On the v137 fixture the first water reached the five gauges at 1.50, 1.85, 2.40, 3.10 and 3.80 seconds after the cut. The pool stopped processing around 19.6 seconds. In v136 the last gauge was still dry at 120 seconds.

These are accelerated game seconds. Regional flow uses a shallow advancing sheet with speed based on depth, slope and available head. An estimate of sustained discharge from the dominant inlet fills the connected volume using a sampled bed elevation curve. This approximates regional inundation and does not predict real flood arrival times. Local pours and finite ponds still use the local water solver.

Run `node source/bench-god-water.mjs` on an idle machine. The harness measures CPU time in the engine at 1060 × 710, with four warmup and 40 measured frames per case. At 25 m while panning during a flood, the v136 immediate path measured 27.85 ms mean and 85.08 ms p95. The v137 retained path measured 9.05 ms mean and 18.83 ms p95. The flow step itself averaged under 0.01 ms on both builds. These measurements exclude browser compositing and GPU time. Use `--immediate` for a rendering path comparison on the same build.

## Reach of the wave mesh and the water map

Run `node source/test-water-reach.mjs`. Waves reach 192 m on three levels. Near edits, floods and regional basins the cells are 1 m wide to 64 m, 2 m to 112 m and 4 m beyond. Elsewhere they are 2 m to 64 m and 4 m beyond. Columns outside the view are not surveyed. In continuous play the rings query the hydraulics every sixth frame. After a jump in time every column in view is current in one frame. The map spans 161 m and widens to 321 m when water nears its edge. The solver, its budget of 131,072 metre cells and the save format are the same as before.

Compare any change to the rings with `node source/bench-dams.mjs` against the previous engine. Host timings drift by a third between runs. Interleave the two engines on identical frames in one process before drawing a conclusion. A version with 1 m cells to 88 m and 2 m cells beyond cost 2 to 3 ms more per frame during a breach.

## Lake shorelines and extreme zoom

The water scenarios include the software shoreline test. Run `node source/test-rivers.mjs` for survey coverage. Run `python3 source/test-lake-shore.py` with Python Playwright and Chromium for GPU readback. The browser test loads the local shader and survey into an isolated page. It checks both Lake Mead banks and the interior tint at 8 m per pixel. For a visual comparison, centre the map on chart metres (−206461, 318985) at a width of 6.5 km. Check that the formerly round-ended rows join without stripes. Turn on Rivers and compare again. Walk the actual bank at ground level to inspect the original terrain.

The v138 regional tests include an isolated 75 km radius receiver linked by a 12 km radius excavation, a 1500 km coastal cut and points between submerged survey nodes. At each stage of the Great valley test, `source/test-god-mode.mjs` moves the camera between 25 m and 11,000 km with simulation time frozen. It checks water depth, surface elevation, atlas colours and cache reuse. The overview uses up to 31 base pages and one finer window. Six recent windows can be reused. The simulation still runs on its own terrain survey and storage curve. Mixed-scale storage uses an accelerated game clock bounded by the ratio of survey cell areas. Narrow features between samples can still be missed.

Use `node source/bench-god-water.mjs --valley` for the larger case. At 25 m during panning, one v138 run measured 11.76 ms mean and 15.68 ms p95 during the rise, then 1.17 ms mean after settling. Before caching submerged paint and common water levels the active run measured 15.59 ms mean. At 40 m the active panning test still had spikes (32.86 ms p95). These numbers cover the engine on this machine, excluding GPU and browser costs.

## Playable checks in the sandbox

- **Great valley** (`?sandbox=valley`) starts beside a narrow inlet. Select **Open valley**. The centre starts dry, rises to about 3482 m of water at elevation 89 m and then sleeps. Check at 225 km, 42 km, 8.2 km, 4.1 km and 25 m. Reset should remove the entire temporary experiment and restore the button.

- **Chain reaction** (`?sandbox=breach`) starts with three connected dry cuts isolated from the river. Press **Open breach**. Watch the two depth readings change without zooming, then compare the same wet edge at regional and ground scales. Tilt and orbit with the right stick, press R3 for overhead, undo the breach and reset the station. The measurements show depth above the bed. Different depths at equilibrium can represent the same surface elevation.

- **River impact** (`?sandbox=basin`) uses the same terrain brush and water clock as God mode. Launch impact and keep the camera still at 64 km. Water should spread beyond the original channel before you zoom. Compare at 16 km and 4.1 km, then use Undo and Reset. The readout measures centre depth above the new bed, not absolute water elevation. Run `node source/test-god-mode.mjs` for orbital pixels, an interrupted fill, sleep, a blocked inlet and the smaller Ember Canyon cut. The regional grid uses accelerated timing. Its flood time is not a measurement of real river discharge.

- **Mill & lantern** starts with 160 m³ and a closed sluice. Open, close, reopen and wait for equilibrium. Check the measured flux, power, wheel rotation, lamp and total volume. Electrical power uses 35% of the downhill hydraulic work per second. The passive gauge does not apply turbine drag.
- **Canal garden** opens a river-fed trench. The near bed darkens and grows first. Shut the inlet and check that moisture falls over time. The current wetness model is an index, with no second water inventory.
- **Channel workshop** cuts a flat invert with softened corners. Bridge the gap at the bank, check for downstream water, switch tools and set a post 30 cm below grade. Dig away the support to release it.
- **God mode** in `?sandbox=mill&god=1` can edit and undo the ground. Verify that the starting gate, water and player height survive the round trip. Run `node source/test-god-mode.mjs` to check coast connectivity and survey replay.

Open **Menu → Sandbox** in solo play. Choose an experiment and use the action button, Shift + Enter or LB / L1 + right. Fly down to inspect the flow or dig a second outlet. Reset reloads the selected setup. Changing experiments clears the temporary session. Exit returns to your saved world.

- **Four rivers** starts near the zoo. The measured pond level drops while all four cuts fill.
- **Lake & quarry** uses a surveyed lake at Mirage Springs. Breach the bank, watch the pit fill and repeat 600 m³ pours. Check for a level pool and a continuous edge from below.
- **Dam break** and **Irrigation** share the Ember Canyon river. Check for downstream refill after a breach and a dry channel until its inlet opens.
- **Still pool** and **Spring falls** compare a finite underground source with a recharging source. Check that the lower pool gains volume and the upper level falls. Move below the lip and look back up at the face.

Run `npm run test:water` for the complete water suite. `node source/test-sandbox.mjs` also checks reset isolation and the real experiment definitions. The sandbox clock runs in game time. A settled result must survive travel and load. A saved moving front must resume without repeating a transfer.

## Narrow inlet profile

Run `node source/test-god-mode.mjs` and `node source/bench-lake-overflow.mjs`. Use `?sandbox=overflow` for visual checks. This reach is supplied by the river. Use the closed pond and spring tests above for finite inventories. The accelerated regional model integrates storage across terrain elevation bands. It reuses surveyed paths for unmodified interior columns while edits and overlaps fall back to the full query. Compare identical simulation times and also compare early sheet and rising-water phases. The benchmark measures the WASM step, preparation and mesh work. It excludes WebGL, the browser compositor and the high atlas. Do not report it as display FPS.

### Co-op water after tree cutting

With the production worker running locally on port 3000, run `python3 source/test-crew-play.py` with Chromium and Python Playwright installed. It creates three isolated browser profiles and a fresh room. Both initial players must see the same stump without any outstanding tree edits. A host pours 100 m³ and advances the solver. The guest and a late joiner must recover the same volume and local depth, including the effects of those solver steps. Check the return pour, exit and restoration of each original dry world. The test controls game ticks to isolate replication from frame scheduling.

Run `node source/test-crew.mjs` after `npm run build` for worker event validation, duplicate delivery and water checkpoint ownership. For manual checks, leave both clients running during a breach, travel out of sight and return, then disconnect the host. Check that the surviving browser continues to simulate. Snapshots are bounded to 4 MiB decoded and 375,000 bytes compressed. Larger states continue to share actions without full correction.

### Raising ground in deep floods

`node source/test-water-scenarios.mjs` includes a 25 km radius cut near
41.341° N, 112.396° W. During the first shallow rush, use a 10 m Fill
brush on the old channel, 92 m east and north of the centre. Check the
moving surface near the mound, then look down from 740 m and 4.85 km.
A submerged fill reduces depth by its height without attaching the free
surface to the mound. The current must cross the detail tile. A high
enough crest emerges until overtopped. Reload during the rise and check
the final depth against the edited bed. The test also reverses the order
with an ocean connection and checks that a block displaces water.

The regional solver integrates the bulk through elevation bands.
Metre-scale edits resolve the local depth against that shared stage.
A 1 m edit does not represent raising an entire regional storage cell.
These are supplied floods. A sealed depression still needs an inlet.

### Downstream direction and recovery

Run `node source/test-river-recovery.mjs` to measure the separation of
the two half-depth crossings in metres along the river profile. The
separation must decrease even as travel speeds up downstream. Check
the current seen by rafts and the near water mesh on three blocked
rivers. The higher bank rises, the lower reach drains, and the receding
surface must not reverse the current. Trapped pools can stand still.

`node source/test-downstream.mjs` and `node source/test-watersave.mjs`
sample the brief interruptions at the Gila and the delta, including
after travel and reload. All three tests run in `npm run test:water`.

### Sloping banks, farms and animal access

* Run `node source/test-water-outline.mjs --bench` on the curved Ember Canyon cut. Confirm wet/dry vertices land on quad edges and that two views leave depths unchanged. Timing covers the CPU water pass only. Look at an exposed front from below as well as above.
* Run `node source/test-farm.mjs` to drive the tractor across soil, replay the grade journal, wet the field and compare growth after saving with day-by-day growth. Check both small laser widths.
* Run `node source/test-waterholes.mjs` for shore drinking, flood escape and a local fire alarm. Test a companion at a bank and make sure calls can interrupt drinking.

### Phone surveys and enclosed basins

Run `node source/test-water-gauge.mjs`, `node source/test-hydraulics.mjs`, `node source/test-phone-water.mjs` and `node source/test-surge.mjs`. Start a disposable world for manual checks. Inspect two adjacent swimming enclosures in Wildhaven, then cut from the first one toward a lower pit. The first pool should fall as the wave arrives at the pit. The second pool should retain its original water. Reload after the water settles and check both enclosures again.

The gauge regression uses a 224 m² exhibit at (719, −373) and a receiving pit 28 m east. Its starting inventory is about 256.28 m³. After one simulated second the outlet moves about 25.97 m³/s and the centre of the pit is still dry. The source centre eventually dries and the pit centre holds about 2.79 m of water. Compare the total across all cells, including residual pools along the route.

`waterSurvey` reads the current wet component without materializing dormant water in the solver. Its finite-body result contains one square metre per cell. A surveyed pond reports the wet part of its original footprint, with transfers across its boundary during the latest 30 Hz solver step. This measures face flux and distributed pours. Direct withdrawals and internal hydrostatic rebalancing are visible in the stored volume. Other flow readings estimate transport across a local 5 m circle. Grouped cells share a level calculation. Active cells remain on the transport work list while the solver is awake. The 131,072-cell survey limit is flagged if exceeded.

Pearl Lagoon is an enclosed salt basin. It shares a deep-water profile with the sea and spends its own finite inventory. The supplied-channel timing and wave-mesh regression uses Frostcut Gorge. A river trace follows the surveyed upstream direction through consecutive wet samples for up to 240 m. An ocean trace follows increasing local depth. Both can end at a local obstruction. A mapped lake cross-section alone cannot establish an upstream source. Large swaths without a verified local axis are marked unverified.

## Pierced beds and the pressure yard

Run `node source/test-pressure.mjs` to open a one-metre bore into a covered,
dry passage at two sites. Before opening, the roof must hold. The first
metered discharge must agree with the sharp-edged orifice estimate within
0.025 m³/s. The lower passage must then fill, the lake level must fall and
the combined volume must stay within 0.01 m³ of the initial pour. With a
submerged mouth, only the difference in head drives discharge. This is a
grid-scale hydraulic approximation. Wide trenches use ordinary surface flow.

Run `node source/test-trench.mjs` for a locked floor, five widths, journal
replay and a measured pour. Both tests are part of `npm run test:water`.
For the interactive reset and valve checks, run
`python3 source/test-pressure-yard.py http://127.0.0.1:3000/ /tmp/pressure-yard`
against the served build with Chromium and Playwright available. This opens
a temporary sandbox and exercises five separate catch tanks, the controller
chord, keyboard, compact HUD and the red reset button on the middle pedestal.

## World speed and surface clarity

`node source/test-water-clock.mjs` drives the production clock and water adapter
at 0.5×, 1×, 2× and 4× with a two-second hold during each run. Compare the
mill outlet meter, both levels and mass, and the pressure yard collector at
equal simulated time. The pressure yard browser check also changes speed
through the game clock. At one day per second, verify that a single 60 Hz frame drains the open
pressure tank and that the river-fed Colorado crater matches 1,440 seconds
of quarter-second updates. Compare the mill at rest against 500 seconds of
ordinary flow. The regional front, downstream arrivals and pressure tanks
integrate elapsed calendar time directly. Metre-scale exchanges and waves
keep their stable steps. Measure any backlog with `alpine.localWaterBacklog`
or the phone while scanning water. Hold pauses the queue. A terrain revision
invalidates outstanding local time so a new breach cannot drain retroactively.

`python3 source/test-snow-resolution.py http://127.0.0.1:3000/ /tmp/snow`
turns the wings camera at 27 m in a temporary world, with a lit torch, then
opens a distant 12 km river basin. It compares surface dimensions under
the same simulated 65 ms frame intervals, checks the active water bit,
captures the phone and tests High detail. This is a quality regression
test, not a measurement of device frame rate.

## Field phone transport and cost

Run `node source/test-crater-scope.mjs` to compare a cut riverbed with
an intact river, then release 1,500 m³ from a lake through a plugged ridge
into a 240 m crater. Check downstream arrival, both sides of a gallery
cross-section, inventory, exports and the number of allocated layers.
The 2 mile survey samples one 30 Hz tick on request. Gross movement counts
each lateral transfer, so it can exceed net change in storage. The arrows
show the strongest inlet and outlet on the north-up compass. The CPU
percentage compares smoothed global flow time with 16.67 ms at 60 FPS.

## How water looks

After a change to water, terrain colours or `public/waves.js`, look at the same sea from 4, 25, 400 and 2,500 m, straight down, at night, in a storm and under water, plus a river mouth, a beach, a tsunami on the open sea and a ship under way (`waves.stir`). There must be no soil pattern or bank lines on water, no rectangle around a tsunami, no visible tile, and no jump in colour where the near surface ends. `node source/test-waves.mjs` checks what the engine tells the shaders.
