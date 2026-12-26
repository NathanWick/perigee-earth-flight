# Visual bug log

## TERRAIN-01 · White triangular gaps along a cut

**Fixed in build 234 · Player screenshot, December 20, 2026**

The screenshot shows the Dig laser aimed into an excavation at the edge of a grassy surface, with the ship indicator at 96 m. Several pale, sharply triangular wedges run down the left lip of the cut, under the amber removal preview. A darker triangular gap appears below them. The exposed rock should meet the terrain continuously at every viewing angle.

Two causes, both visual. A mineral cell (quartz or copper) under a single vertex of a steep dug face was interpolated down the whole triangle and read as a pale wedge. `geology::facePigment` now averages the pigment along the face. Mining still tests the exact cell. Separately, the per-pixel cut mask and the stitched rock apron rounded their shared rim differently, which left scattered sky pixels along it. The mask now keeps less than one pixel of turf over the rim.

To check again, cut repeatedly into a steep bank, then look down the seam while moving sideways with the preview visible and hidden. The saved excavation is unchanged. A few isolated background pixels per frame can still appear at T-junctions between terrain rings, away from any cut.

## TERRAIN-02 · Cave entrances fall apart from the air

**Fixed · Player report, December 23, 2026**

From above, an entrance was a ragged hole with dark spikes and specks of sky, and past 156 m it closed up completely. On foot it looked right. The rock shell is pinned to the drawn ground, which is 2 to 64 m coarse away from the eye. High cameras also stretched the shell's wall strips to unequal lengths, and steep rims had wall points that were never pinned.

`source/cave-view.h` keeps the ground around the nearest entrance on its metre grid, using the same seam rules as edited river banks. The shell stays until 168 m to the side or 430 m up, and the terrain carries the shade of the opening beyond that, to about 1.4 km. The overhead colour pages in `source/overhead.h` carry it too (`caveView::stain`). Collision, cave shapes and saves are unchanged. Run `node source/test-cave-entrance.mjs`.

## SHELTER-01 · Animal dens squashed flat

**Fixed · Player report, December 23, 2026**

Far from the start, a den was a thin slab with flickering faces and slivers of grass. Its corners were built in planet coordinates. Near x = 20,000 km a 32-bit float spans two metres, so every corner landed on one or two planes. Burrows, nests and hives had the same fault. Close to the start they looked right.

`shelters::draw` now opens `Placed`, which shapes the shelter in metres around the eye, as trees and animals already were. It also clears the fractional offset left by the last animal drawn. Any new model needs the same local rig before its first corner.

Build 247 gives earthquake cracks, sandstorms, tornado debris, meteor and eruption shapes, digging chips, ore chips and tilled rows the same rig. Most far tilled rows had been missing. Street signs only stand within 11 km of the start, where floats are exact enough. Run `node source/test-shelter-shape.mjs`.

## CAVE-01 · Explorer floats with bent knees in a cave

**Fixed · Player report, December 23, 2026**

The explorer hung about 0.8 m above the floor with both knees bent, and could not get down. The game had them standing on the floor the whole time. Only the pose was wrong. `treadHeight` in `public/alpine.js` finds the floor under each boot, and in a cave that nobody has dug it returned the land overhead, so both boots reached for a step 0.8 m up. In dug caves and galleries, a boot beside a wall did the same.

It now uses the floor of the cave the explorer stands in, and a wall counts as no step. Collision, cave shapes and saves are unchanged. Run `node source/test-cave-boots.mjs`.

## TERRAIN-03 · See-through wedge and tall sheets at a far cave entrance

**Fixed · Player report, December 24, 2026**

At x = 22,806 km a wedge of distant snow showed between the brown rock of a cave mouth and the hill beside it, and from above the rim stood up in tall thin sheets. The same kind of entrance near the start was whole.

Past 16,777 km a 32-bit float only holds every other metre. The terrain rings blend the missing metres between two survey samples (`terrainNode`), but `caveView::node` read the nearest sample, up to 14 m higher or lower on a cliff, and the rock shell pinned its rim to that. `caveView::height` now blends the same way. `caveView::read` leaves the half-metre ring around the eye to the ring itself, and the shell asks `drawHeight` with doubles, also halfway along an edge. Whole ground in the apron takes the drawn height (`gather` in `source/rockmesh.h`). Only the picture changes: columns, collision, digs and saves are the same. Run `node source/test-cave-entrance.mjs`.

## TERRAIN-04 · A circle of cracked stone around the player on a cliff

**Fixed · Player report, December 24, 2026**

Within 8 m a steep face showed pale cracked stone, and beyond a sharp curved edge it was brown mountain. It looked tied to the pickaxe because you stand that close to dig, but any tool or empty hands showed it. `mountainside()` replaced the close-up rock from 8 m outward. In `public/alpine.js` the mountain's color now comes first at every distance and `rockFace` puts its cracks and grain on top, fading from 60 to 260 m.

## TERRAIN-05 · A row of brown teeth around cave mouths

**Fixed · Player report, December 24, 2026**

The mouth of a cave in a steep hill had a row of tall brown spikes beside it. The rock shell takes two metres of hillside along around every opening, and only its outermost corners were pinned to the drawn ground. The rest climbed the hill in one-metre steps, painted as bare soil.

In `source/rockmesh.h` every corner with unbroken ground on all four sides now lies on the drawn hill (`rim`), so only the ring that touches the opening bends away. Where that hill is steep enough for bare rock, the top half of the shell's soil range (vertex alpha 246 to 252) tells the ground shader to draw the hill's own rock there. Holes in level ground look as before. Run `node source/test-cave-entrance.mjs`.

## CAVE-02 · Evening sky at the end of a tunnel

**Fixed · Player report, December 24, 2026**

Deep in a cave the tunnel seemed to open onto a dark blue evening, but walking on there was only more cave. The rock is loaded for 59 m around the player and closed with a wall, and that wall and the last metres before it were tinted a striped navy blue. They now fade into near black (`caveDark` in `source/rockmesh.h`), from 26 m on. Water underground fades to the same tone, in `source/flowstone.h` and in `public/alpine.js`.

The real way out had the opposite fault. From 50 to 168 m inside it was a flat patch of one color, pink by day, because `exitDistance` put the outdoors to sleep as soon as the opening was more than 50 m away, even in plain view. It now looks for an opening in the picture at any distance. Run `node source/test-cave-shelter.mjs`.

## Storms and strikes underground

Events may start anywhere, also right above a cave, but they stay outside. `flow::at` lets no wind through five metres of rock. In the page `alpine.belowRock(s)` decides for the player: no label or arrow, no weather line, no storm music, no roar of fire and no damage. A quake still shakes and hurts, and a crater that opens the roof ends the shelter.

## CAVE-03 · Smeared walls, a bright floor and sky inside a cave after digging

**Fixed · Player report, December 24, 2026**

After digging beside the lagoon of a cave there was a lag spike, and then the rock looked like the lowest graphics: tall smeared stripes for walls, a blurry floor, and sky and rain in the cave. The graphics level had not changed. A wide surface crater had taken the roof off the cave, and the rock shell drew such a pit badly. A crater of radius 60 beside the lagoon reproduces it. Which stroke made it is not known: from inside the cave the laser only ever makes bores of up to 10 m.

- The curtains: at the edge of the loaded rock, 60 m from the player, the floor of an open pit had its outer corners pinned to the hill. One floor tile became a sheet up to 40 m tall. `brink` in `source/rockmesh.h` now pins only what is near the height of the hill, and `connect` closes the rest with a wall of ordinary metre faces.
- The blurry floor: rock open to the sky lost its cave relief in `public/alpine.js`. It keeps it now, and only the lip hands over to the hillside.
- Sky in the wall: a bore that broke out past the loaded rock into a roofed cave left the wall open there. Only a gap under the open sky stays open.
- Spikes on the rim: the rings of ground are drawn after the rock, so the first frame after a wide dig, or after arriving from afar, set the rim on the old ground, and it stayed there until the player walked on. `unsettled` sets it once more.
- Stalagmites went missing after a few digs, because ground and rock filled the buffer. They may use the forest's part of it underground.

Limit: past 60 m a pit is drawn in the coarser shape of CAVE-04. Run `node source/test-cave-crater.mjs`.

## CAVE-04 · Caves ended in a black wall 59 m away

**Fixed · Player report, December 24, 2026**

Every tunnel ended ahead in a hard-edged black patch, and rock, stalactites, ore and boulders popped into view as the player walked. The rock shell was only built for 59 m around the eye and closed with a dark wall there. The stones along the walls started at 52 m and ore at 44 m.

`source/cave-depths.h` now follows the air on from the eye, through every bend, junction, hall and bore, for 320 m (170 m in the plain renderer), and shapes it in two-metre cells. It works a little in each frame on a second copy and swaps when that is done, again after 32 m or after a change to the rock. It stands still in the world, so nothing moves as the player comes closer. `depths::dark` is the one curve by which everything underground fades, full at 270 m. The water shader in `public/alpine.js` has a copy of it.

- Where the two shapes meet, the fine one leaves its passage open (`gathered` and `depths::covers` in `source/rockmesh.h`), the coarse one starts three metres inside it (`holds`), and a collar into the rock closes the slit between them.
- A crater or another world drops the old shape at once. A pick or laser stroke keeps it for the second or so until the new one is ready.
- Waves in the rock shorter than four metres must stay out of the coarse shape, or they turn into a checkerboard.
- Under rock, `hiding.h` counts the whole length of a natural passage as hollow, also far from its mouths.

Limit: daylight at a mouth more than 168 m away is a plain patch in the color of the sky. Run `node source/test-cave-depths.mjs`.

## CAVE-04 · A dug cave stream stood in blocks and stopped at the cut

**Fixed · Player report, December 24, 2026**

Where a stream on a ledge was dug through, the water stood in the gap as square pillars, covered the floor of the cut as a slab and ended there with straight sides. The banks of the stream had teeth of one to two metres.

- Pillars: a cell of water kept its old height when the floor under it was dug away, then sank slowly. It now falls with the floor.
- The slab: every dug metre downhill of the brook got the same thin sheet, and natural floor none. The water now follows the ground out of the cut and soaks away.
- Teeth: water was drawn in whole metres, and far from the start the rock is sampled every other metre. The surface is now cut along the waterline.

Run `node source/test-cave-stream.mjs`.

## FIRE-02 · Far forest fires jumped from place to place

**Fixed · Player report, December 24, 2026**

Only about 130 of up to 340 burning cells get smoke and glow. `haze()` took every second or third one from a list sorted by distance, so one flame more or less, or one step by the player, handed the smoke to other cells: up to 90% of the glow changed place in a single frame. The solid flames were cut off the same way, at 260. A far fire is also only looked at every few seconds, and new flames appeared at full strength.

In `public/wildfire.js` every cell now has its own fixed `turn`, spread evenly over the ground, which decides whether it stands for its neighbours. `show()` lets brightness and smoke follow the fire smoothly, `choose()` hands solid flames over gradually, and smoke colors blend. Never pick what to draw by its position in a sorted list. Run `node source/test-far-fires.mjs`.

## GAMES-01 · Parts of a boat pop in and out

**Fixed · Player report from a game, December 26, 2026**

On the deck of an ark near x 3,589 km, y -7,795 km, pillars, rails and stripes jumped by themselves while the ship rocked. A 32-bit float there holds only every quarter metre in x and every half metre in y, and the engine got the place of each of the 485 parts as one, so each snapped at another moment.

- Everything a game or a player places now comes with the rest that the float left out: parts of games, parked vehicles, plants of a game and friends in a shared world. A new list of things with places needs the same (`Placed`, columns 19 and 20 in `pieces.h`, `parkedTails` in `buggy.h`). Never pass a planet coordinate as one float.
- Shadows of built things south or west of home stayed behind, because a negative float turned into an unsigned number is 0 in WebAssembly. Go through `int` first.
- Two sides of a model in exactly the same plane took turns. `flush` in `games.js` finds them when a model is made and gives the smaller one a `lift`, which `coachwork.h` turns into a hair of depth.

Run `node source/test-far-parts.mjs`.

## GAMES-02 · Everything on a sailing boat jitters

**Fixed · Player report from a game, December 26, 2026**

With the parts themselves steady (GAMES-01), three things still moved on their own while an ark sailed and rocked.

- Dotted lines flashed along the pens, across panels and animals that stood nearer. A board of 120 m that runs past the eye ends in the near plane, and there a hundredth of a pixel is metres of depth, so its thin far edge came out in front. `brick` and `tube` in `coachwork.h` now cut anything longer than 6 m into pieces (`cuts`). Never draw one face from beside the eye to the far end of a long thing.
- Animals leaned with the deck in steps of a whole degree, and those farther than 8 m kept an old pose for up to a tenth of a second while the ship moved on. The lean now goes in steps of 1/2048 rad, and a kept pose stands upright and is leaned by the deck of each frame (`leanRig` after `notice::Skin`).
- Animals in a pen that is itself on board only moved with the steps of the game, up to 19 cm off the deck between two of them. `settled` in `game-cast.js` places everybody on board, however deep.
- A game goes in 60 even steps a second, and pictures fall between them. Ships were shown at the right moment, everything else at the last step. `glide` in `game-cast.js` puts every thing on its way between two steps (`shown`). Whatever draws an actor reads `a.shown||a`, rules read `a`.

Run `node source/test-steady-motion.mjs`.

## CITY-01 · Paving, paths and roads flicker

**Fixed · Player report, December 26, 2026**

With smart upscaling on, whole patches of paving, paths and road in the city switched on and off while the player stood still. Upscaling tilts the view by less than a pixel, another way each frame. Its three axes are then no longer square to each other, but the shaders still turned a point of the picture back into a place in the world with `axes*point`, which is only right for square axes. The ground 300 m away came out about 20 cm off, enough to fail the test for lying on the paving. The error grows with distance and with a smaller picture. It also went into every mesh that is kept, so land and trees moved a little at each refresh.

`lookAside` in `alpine.js` now also works out `outward`, the true way back, and every shader gets it as `back`. Towards the screen use `point*axes`, back into the world `back*point`, never `axes*point`. Standing in the park, up to 73,000 of 922,000 pixels changed clearly from one frame to the next. Now about 600 do. Run `node source/test-upscale.mjs`.
