# No Man’s Craft regression checks

The test specialist protects behaviour players can see. Start with the failing player action, compare a second location or control case, and keep a small reproducible check in the same change as the fix. For rendering, inspect the triangles or rendered frame in addition to simulation state. For a moving effect, sample its path and final resting state.

Run from the project root with Node 24. Rebuild `public/earth3d.wasm` with Zig 0.13 and `sh source/forge.sh` when engine sources change. Use `npm test` for the routine checks. The Node fixtures use private WebAssembly memory and temporary save data. Browser playtests belong in a separate profile.

## Running the tests

- `npm test` runs every test, the water tests included, one on each core with the slowest first. `npm test -- titan ponds` runs those with one of these words in their name, which is the way to repeat what failed. `npm run test:water` runs the water tests. `--jobs=2` runs fewer at a time.
- Run `npm run build` first: the tests of the server load `dist/`.
- GitHub runs the whole list by itself on every pull request that is not a draft (`.github/workflows/tests.yml`), split over five computers. The result stands under the pull request as five checks named Tests. GitHub lends five computers in all, so only one run fits at a time: keep a pull request a draft until it is next to be merged, then mark it ready, which starts the run. It says nothing about how the game looks: still play it before a release.
- **The list is `scripts/tests.txt`, one test on a line. A new `source/test-*.mjs` needs a line there**, with about how many seconds it takes, or `by hand` if it is not part of the run. The run refuses to start while a test is in neither. `npm test -- --times` writes the measured seconds down.
- A test that fails runs once more by itself at the end. One that passes then is named as such: it depends on chance or on the clock, and deserves a look.
- `source/start-cache.mjs` keeps the engine's memory after its two-second start in the system's temporary folder, so that only the first test pays for it. `earth-fixture.mjs` and `timber-fixture.mjs` use it. The kept file belongs to one engine, one start and the files it reads. `source/test-start-cache.mjs` compares it with a fresh start byte for byte, and `PERIGEE_START=fresh` does without.

## Walking up steps

In a disposable world, place a Roost ladder on flat ground. Approach from the low end between the two rails. Hold forward, stop on a rung, orbit the suit and resume. Repeat with a turned ladder after a reload. Walk up the gallery stairs at the zoo in first and third person, then try the edge of a low plank and a rock ledge. The leading sole should land on each successive tread. The planted boot should stay put while the other clears the lip. Walk downstairs facing the stairs, then facing away. Repeat both ways at a sprint. On a regular flight the running stride can clear an intervening tread. Stop midway and reverse. Both boots should settle on the current level. Stepping off a high edge should still start a fall. Manual aim should stay steady as the eye catches up.

`source/test-stair-motion.mjs` runs the real walk tick and samples the ankle targets and rendered soles. It also samples between ticks while crossing a 12.5 cm board and checks a 1.25 m carved ledge. `source/test-walk-camera.mjs` replays keyboard and stick input at 30–144 Hz. `source/test-footwork.mjs` covers rock removal, timber, pivots and the unchanged movement trace with pose sampling on and off.

## People

`node source/test-characters.mjs` adds people the game does not have and checks that they stroll, follow, flee, fight and trade by the same rules as the villagers. In a disposable world, talk to someone at Pinecrest Green, choose Walk with me, and lead them round a house and up a step. Light a tree near someone and watch them back off. Hit a sentinel, then a villager. Repeat with `perigee.surface` set to `cpu` and with a controller.

## Fishing

`node source/test-fishing.mjs` checks what bites by water, depth, warmth, hour and rain, plays hundreds of fights at 60 and 20 frames a second with careful and careless hands, takes one fish from cast to pack, and asks the engine for the rod, the line and every kind of fish. `node source/test-fishing-play.mjs http://127.0.0.1:3000 [screenshot directory] [keys|touch|pad]` lands a fish in the running game, then sells one and cooks one.

## Footprints

`node source/test-footprints.mjs` walks a flat stand-in field and the real engine. It checks the order of the feet, slow walking, stopping, slow frames, landings, floors, water, digging, a thaw, fading, leaving and returning, friends, and that a world without a city can still draw. In the game, walk through the snow at Pinecrest Green, turn round and look down, at noon and at night. Repeat in the dunes, on the Moon and with a friend in a room. On the Moon, `alpine.accelerated` should stay true.

`node source/test-tracks.mjs` checks animal prints and droppings: that they fit the kind, are the same whenever you come back at the same date, lead to the animal's home, fade, wash out in rain and stay out of saves. In the game, follow a deer trail at Pinecrest Green in the snow, press Check on a print and on a dropping, and walk the way it points until you stand by the deer. Repeat on grass and in the dunes. With `perigee.surface` set to `cpu` only droppings show.

`node source/test-craters.mjs` checks the shape of the Moon's ground across tile seams and near the poles, that an older Moon keeps its ground, and digging in a crater. In the game, look straight down from 200 km to 2 m and watch one crater the whole way. Repeat with `perigee.surface` set to `cpu`.

## Digging from high up

`node source/test-shovel-aim.mjs` checks that a 3 m stroke seen from 300 m to 90 km up gets a ring of fixed size, and that a large or nearby one does not. In a disposable world, fly to 300 m, 1 km and 9 km with the laser on Dig, look down, and find the ring at once over snow, forest and water. Repeat with Fill, Level and Clear, and in God mode with the smallest brush.

## Notices and panels

`node source/test-hud-room.mjs` checks the layout rule on thousands of made-up screens. `node source/test-overlap-play.mjs http://127.0.0.1:3000 /tmp` runs the game at five screen sizes, opens each notice alone and in crowds during walking, tools, gardening, driving, flight, travel panels, the quick wheel and God mode, and fails if any two cover each other or leave the screen. It takes about two minutes. Add a screen name to run one size. Set `PLACES=laser,god` to run some places, or `WAITING=1` to list what had no room. Add new notices to `notices` there and to `movers` in `public/hud-room.js`.

`node source/test-one-guide-play.mjs http://127.0.0.1:3000 [screenshot directory] [guide|view]` opens the one field guide every way there is, places, adopts, tracks and takes an egg, then checks that empty hands leave only the tool bar on the screen. It needs Playwright and a running game.

`node source/test-phone-play.mjs http://127.0.0.1:3000 [screenshot directory]` plays with real touches on an upright and a sideways phone: looking, walking, running, the tool tray, empty hands and chopping. It needs Playwright and a running game.

## The website with a controller

`node source/test-site-pad-play.mjs http://127.0.0.1:3000 [folder] [pages|use|game]` uses a simulated controller only. It walks the D-pad over every page until each link, button and field has been lit, types, picks from a list, plays a film, turns photos, moves the map, and goes into a game and back. With a real controller, open `/homepage`, press any button, and repeat from the couch in the browser you play in. Check that the trailer starts with sound.

## Inside the ship

`node source/test-ship-interior.mjs` looks through every window, walks into all the furniture with the camera behind, carries speed through the cabin and back to the helm, and checks the slow drift far up. In the game, climb past 200 km, let go, press Shift + I and walk to the front glass. The Earth should slide past. Press V for each view, then E: the speed should not change until you thrust. Repeat on the ground, at night, on the Moon and at phone size.

## Phone and photos

`node source/test-pocket.mjs` checks where the glass lands at several window shapes, that the camera view stays clear of the phone, and that a photo leaves the hand out. `node source/test-pocket-play.mjs http://127.0.0.1:3000 /tmp` takes, browses, saves and deletes photos in Chromium by keyboard, simulated controller and mouse, in first and third person. Omit the last argument to skip screenshots.

In a disposable world, hold the phone while walking, turning quickly, flying and in space. The picture should stay on the glass. Take a photo in rain and check that it has no labels.

## Refresh and new builds

`node source/test-game-update.mjs` runs the notice, the two-press warnings and the order of saving and reloading against a stand-in page. In a disposable profile, answer `/api/version` with a higher build. The notice should appear once during play, not over a menu or again for the next build. Press Start, go up to Refresh to update and press A. The player should come back to the same spot. Repeat as a guest in `/world`, signed in, and in God mode. A signed-in player should still have one world in Saved worlds after several refreshes.

## Esc and C

`node source/test-esc-play.mjs http://127.0.0.1:3000 [folder]` presses Esc on foot, with the mouse captured, in full screen, in menus and in the ship, and holds C with several tools in the air. A test browser hands Esc to the page, so also try a real Chrome window: click to capture the mouse, press Esc once, and Settings should open. Repeat in full screen, and switch to another window, which should not count as Esc.

## Voice notes

`node source/test-voice-notes.mjs` checks pauses, dropped sessions, the change of session in a long note, a silent or unplugged controller and cancelling. `node source/test-voice-notes-play.mjs http://127.0.0.1:3000 [folder]` speaks a long note on the wheel with a stand-in speech service. In real Chrome, speak for over a minute without stopping. Every sentence should appear within about a second and none should go missing. Repeat with a DualSense on a USB cable: the sign should say Through your controller.

## Suit in space and fast dives

Run `node source/test-suit-space.mjs` and `node source/test-slam.mjs`. In a disposable world, take off with a tool in hand and climb past 320 m, 6 km and 8 km in first person, then in third. The arms and tool should stay solid through each change of view. Repeat with the torch lit, in fast level flight, and on a suit trip to the Moon. Fast dive from orbit and time the fall. It should land within 20 seconds in the same view.

Then hold L3, or Shift + C, during a jump and during a long fall. Each should slam straight down without switching to flight. Letting go partway should continue the fall, and a quick L3 tap should only toggle the run.
## Clock Square dragon

`node source/test-button-labels.mjs` checks that every controller label stands on a button the game still has, names a real key and goes away with the controller. `node source/test-button-labels-play.mjs [address] [part/parts]` opens every menu, tool and God mode screen in a running game and compares pressing each labelled key with clicking the control. Set `PLACES=god,menu` for a few screens. Set `PAD` on it, or on `test-overlap-play.mjs`, to play with a named controller.

`node source/test-crouch.mjs` walks the real engine under a low beam, tries to stand there, comes out and stands, and checks speed, jumping and running.

`node source/test-low-gravity.mjs` walks and runs on Earth, Mars and the Moon and compares step rate, float, travel speed and how long a landing takes.

`node source/test-sprint-surfaces.mjs` sprints at both speeds up and down two flights at the zoo, over a post from three sides, over a log and across open ground, and checks the pace and the lens.

`node source/test-parkour.mjs` climbs a metre block, is refused by two, steps down, vaults a rail walking and running, and stands on a boulder. It also checks that palms stay on the edge and the lens never jumps.

`node source/test-dragon.mjs` checks the drawn mesh at three distances, idle motion, the gaze, contact with the feet, back and tail, the empty place while somebody rides it, the open path to the clocktower, blast and undo, the clear ground in front, and that it follows the city to its second site. It prints the CPU cost of the pass. In the browser, use Travel → Juniper City, walk between its legs, circle it, wait about 50 seconds for it to stretch and yawn, then mount it, fly over the towers, land, walk and get off. It flies back to the square by itself.

## Vehicles, timber and animals

`node source/test-clearance.mjs` drives every wheeled vehicle at trunks, stones, block walls and the village and measures how far anything reaches inside the body. It also checks the chase camera, backing out of a trunk and the cost of a step in woodland.

`node source/test-bodies.mjs` trips, tips and rights a truck, rams one truck with another and checks that momentum is conserved. It then uses the real engine to hit a loose log and a joined wall, reload a world with a truck parked against that wall, stop a thrown log and drive off with one on the roof. It prints the cost of driving beside 200 logs.

In a disposable world, park a truck side-on and hit it with another at about 40 km/h. It should roll and come to rest. Get in, hold steering to one side and drive away. Repeat with a controller and with Grapple suspension on, which should not roll. Walk up to a parked truck from each side and watch a nearby herd go round it.

## Vehicle models

`node source/test-vehicle-models.mjs` draws each parked vehicle through the real engine. It checks that the body stays inside the solid shape in `public/buggy.js`, touches the ground and drops small fittings with distance. In the game, walk around each vehicle, open the truck bed, steer, brake after dark and switch to first person. Check the submarine with headlamps and with Full light, and look at a rolled truck from below.

## Sound and loudness

`node source/test-sounds.mjs` checks what plays, the recording index and the shape of the output ceiling. `node source/bench-loudness.mjs` needs Playwright. It renders the production mixer offline in Chromium for each effect, the ambient scenes and a deliberate pile-up of blasts, rifle fire and storm. It fails above -6 dBFS peak or -14 LUFS in any 400 ms. Add `--wav folder` to listen to the renders, or `--root folder` to measure another checkout.

`node source/test-music.mjs` checks what each moment feels like and what the music does with it. `node source/bench-loudness.mjs music --wav DIR` renders every mood, a hunt and a blast with the real mixer, to measure and to listen to. In build 332 calm moods measure -29 to -34 LUFS at their loudest, a chase -24, against -28 for a river bank.

Build 214 reached +0.2 dBFS and -8.3 LUFS in the pile-up, and -10.0 LUFS for one nearby nuclear blast. Build 216 measures about -12 dBFS and -20 LUFS, and about -21 LUFS. Since the blast sounds of build 263, a nearby nuclear blast measures about -6 dBFS and -19 LUFS, because its first crack is allowed up to the ceiling. Takes are chosen at random, so expect results to move by a decibel or so. These are electronic levels. Judge realism by ear in the game.

## Wild lives

`node source/test-kin-and-food.mjs` checks that some of a group defend one that was struck, that every kind eats only its own food, that tempers differ, and that rain is drinking water.

`node source/test-birds.mjs` checks that each kind of bird reaches the heights of its kind, comes home, never jumps, and is in the same place for everybody. In the game, look up over Pinecrest Green for eagles, then walk up to a perched bird until it leaves.

`node source/test-remains.mjs` checks that every kind of body is gone within 3 to 30 days whatever the steps in between, and that only hungry animals that eat that kind feed on it.

`node source/test-things.mjs` checks the one base object: weights, the shared list of nearby things, parts and minds.

`node source/test-notice.mjs` checks the shared rule for how often things are updated, that held animals and people stand where a fresh drawing would put them, and that none jumps. `node source/bench-notice.mjs` times the wildlife pass with and without it.

`node source/test-slides.mjs` runs snow, mud and rock down a real hillside: they go downhill, dig and pile up, carry bodies, come to rest, stay off builds and are undone. `node source/test-hurricane.mjs` checks the calm eye, the wall, the edge and the end of a hurricane, in the engine and on the page.

`node source/test-breeze.mjs` checks the one wind near the ground: its direction and slow turn, the same gust as in the grass, nothing without air, the lean, the arm and the lens in a storm, that nobody is moved by it, and how far a round drifts.

`node source/test-flows.mjs` checks that wind and water carry everybody by weight, that a haboob passes and ends, and that a swimmer goes with the stream.

`node source/test-solids.mjs` checks that walkers and vehicles measure the same distance to every shape, that corners slide and insides let go, and that every limb of every Titan is solid. It also limits the time a step may take.

`node source/test-routines.mjs` checks the daily life of Juniper City: the same date gives the same place, lanes, crossings and red lights are kept, and whoever is touched wakes and finds the way back. It also has a limit on the time a frame may take.

`node source/test-limbs.mjs` ruins an arm of each Titan and checks that it comes off without a jump, falls, lies still, stays solid and is drawn where it lies.

`node source/test-titan-worm.mjs` plays the worm through for two players and one who joins late: it leaps out where it is called, leaves alone whoever stands still, looks, hunts, misses who runs away, carries a rider and falls. `SAY=1` prints each step. `node source/test-titan-wings.mjs` does the same for the one that flies: it lands in front of its caller, clears every hill, dives, is flown and landed, and never jerks.

`node source/test-parts.mjs` checks what a hit does to one part: hearts, legs, tires, engines and Titan limbs.

`node source/test-births.mjs` checks that a dead animal's place is filled again by date alone, that older losses stay gone, and that only males court and fight for a mate.

`node source/test-rocks-and-hearing.mjs` checks that a rock breaks into smaller rocks without gaining weight, and how far an axe and a crash are heard.

`node source/test-soil-moisture.mjs` checks that rain soaks in, dries out by soil and warmth with the same answer after one jump or many steps, waters crops, and slows or speeds a flood's soaking.

`node source/test-motives.mjs` watches a pride: some lions are hungry, they look and chase, most hunts fail and prey is faster. It also checks the settings a game can change.

`node source/test-wild-lives.mjs` watches the savanna and the delta for four minutes with the real census and fails if an animal starves or dries out, if nothing hunts, or if prey grazes beside an active predator. Give it minutes and place numbers to explore, such as `node source/test-wild-lives.mjs 6 0 5`. `node source/test-animals-away.mjs` leaves herds for 1.5 seconds to 83 minutes and compares each individual on return. In the game, walk 200 m from a herd, wait, and return. Then sprint at some deer, and walk up slowly to others.

## Wildlife and winter canopy

Run `node source/test-wild-view.mjs`, `node source/test-sanctuary.mjs` and `node source/test-walk-forest.mjs` after rebuilding the engine. In God mode over open grassland near (0, −3600), follow several groups while zooming from 115 m through 205, 210, 240 and 335 m and back. Pan sideways and tilt while watching the same individuals. Repeat over a populated park after a reload. In personal flight check both the near silhouettes and the view through 210 m.

Build 196 stopped the wildlife pass at 210 m and usually searched only 91 m horizontally for colonies. The survey also cleared the resident list. Build 197 uses a moving, depth-tested 12-triangle body at distance. The normal rig retires between 58 and 75 m of slant distance depending on the individual, farther with enhanced detail. Animals taper separately near the view edges. Maximum horizontal radii from the camera are 360 m in survey, 235 m in personal flight and 275 m with wide range. Height limits are 680 m in survey and 420 m in personal flight. These are outer bounds. Occlusion still applies and the extra range does not extend interaction or full AI simulation.

Run `node source/bench-wild-view.mjs` for the median of 32 warmed wildlife passes at 960 × 540. On the development host at (0, −3600), the 115 m survey went from 135,438 vertices and 18.24 ms in build 196 to 3,528 and 1.68 ms in build 197. At 335 m and 500 m the previously empty pass cost 2.31 and 2.46 ms. At walking height it went from 10.58 to 10.87 ms. These are CPU times for the native wildlife pass only. Resident collection, terrain, GPU work and frame presentation are separate.

For the winter check, fly from 83 to 133 m and back over (14600, 2550250) with holiday lights enabled. Compare the same tree sites with lights disabled. In build 196 ornaments consumed the retained tree budget before distant stands could be drawn. Crossing 100 m freed that space at the next rebuild. Between 99.9 and 100.1 m the number of matching crowns beyond 400 m jumped from 5,018 to 7,772. Build 197 draws nearby lights out of spare capacity after the trees and retained all 7,772 at both heights.

## Storms, impacts and seasonal snow

Use a disposable solo world for destructive tests. Open the L1 + R1 wheel and choose Time. Use R3 on Time speed to reach 1 day/sec, or advance by 60 days at a time. Compare a temperate site in January and July, then check the opposite hemisphere. Return to normal speed afterward. Fast-forwarding also ages crops and wildlife.

- `node source/test-lone-ore.mjs` counts the loose rocks that carry one ore, mines one of each mineral and a plain rock, and checks that each pays once.
- `node source/test-trench-wall.mjs` swings the pickaxe at the sides of trenches 3 to 9 m deep, checks that each swing removes exactly what its outline showed and gets deeper, then walks into the hole, also after the laser, and reloads.
- `node source/test-deposits.mjs` takes single ores from a cave deposit and checks that the rest do not move, that repeated and simultaneous edits agree, and that older one- and two-strike records still load. `node source/test-camp.mjs` mines a surface deposit through the pickaxe, reload included.
- `node source/test-climate.mjs` checks the actual clock, snow cover, melt, seasonal hemispheres, accelerated time, saved state, and rain versus flakes. The seasonal tint contributes no extra runoff. Atmospheric deposits retain their own measured water balance.
- `node source/test-atmosphere.mjs` checks mass transfer, capacity, altitude separation, cancellation and reload. `node source/test-storm-mixture.mjs` checks spray, forest pickup, plume carry, near-camera transparency and the voxel bed beneath a crater.
- `node source/test-older-rooms.mjs` runs a co-op room's journal through the real server code and checks that the city stands clear of builds older than it.
- `node source/test-village-doors.mjs` works every door in Pinecrest from both sides, and checks that its fittings keep clear of older builds and leave stock numbers alone.
- `node source/test-metro.mjs` checks Juniper City's scale, building footprints, sampled rooms and stairs, lifts, shops, streets and blast damage.
- `node source/test-city-flight.mjs` checks that the sky above Juniper City is open everywhere, flies eight ways from over a roof and lands on rooftop equipment.
- `node source/test-collapse.mjs` checks hits, falling, rubble, undo, ramming, craters and rooms for the buildings of Juniper City.
- `node source/test-city-trees.mjs` fells a city tree, walks away and back, undoes it, and checks that a falling building leaves other trees in place.
- `node source/test-street-things.mjs` knocks over and clears every kind of city street thing, by tool, vehicle and suit slam, and checks undo, replay and the save limit.
- `node source/test-civic-damage.mjs`, `node source/test-timber-impacts.mjs` and `node source/test-wildlife-impacts.mjs` exercise targeting and collision, displaced animals, generated and player-built structures, undo and replay.
- `python3 source/test-storm-play.py http://127.0.0.1:3000/` follows an impact through crop loss, a tornado picking up fallout, and undo in an isolated Chromium world.
- `python3 source/test-smoke-depth.py http://127.0.0.1:3000/ /tmp` uses Chromium WebGL to compare hull pixels with a layer on each side of the ship. It then captures an actual fallout plume viewed from orbit. The last argument is an optional output directory.

## Living worlds and Cinema

Use a fresh browser profile for each run. The Python scripts require Playwright and Chromium. The game must be running for browser tests.

- `python3 source/test-world-ui.py http://127.0.0.1:3000/` exercises creation, base selection, content kits, reload, restore and dev worlds.
- `python3 source/test-pad-surfaces.py http://127.0.0.1:3000/` exercises the controller menus with simulated input, including Cinema, the guide, settings and equipment.
- `node source/test-people.mjs` checks village trolls, the human residents and crew faces: vertex budget by distance, a full room, low detail, the wave, and that nobody in a room shares a face. In the game, walk up to Mira, Rowan and Ivo and look for a wave or a raised staff on arrival. Switch Settings > Village and look again.
- `node source/test-crew.mjs` checks the built co-op worker. Run `npm run build` first.
- `node source/test-crew-recovery.mjs` checks that a refused co-op request gives up only the part at fault.
- `node source/test-coop-play.mjs http://127.0.0.1:3000 /tmp` plays two friends in one private room of a running local game. Never point it at the live site.
- `node source/test-fixes.mjs` checks who can send a fix request, its delivery and retry, and answers, against the built worker.
- `node source/test-homepage.mjs` checks the guide at `/homepage` against a fresh `npm run build`. If you change a control, change it in `source/homepage.html` too. Choose each device on the page and look at it at phone width.
- `node source/test-builds-server.mjs` checks the shared builds API against the built worker: sharing, the public list, limits, reports and taking down. `node source/test-builds-play.mjs URL FOLDER solo|pad|room` shares and places a house in the running game.
- `node source/test-players.mjs` checks the `/world` address, names, passwords, online saves and idle room writes against the built worker.
- `node source/test-account-play.mjs http://127.0.0.1:3000 /tmp` plays the shared world and sign-in across several browser profiles, including controller typing. It needs Playwright and a local database with the migrations applied. Omit the last argument to skip screenshots.
- `node source/test-panel-dials-play.mjs http://127.0.0.1:3000 /tmp pets` plays the companion dials with a simulated controller. The other parts are `zoo`, `ship`, `events` and `crew`. The last needs a local database with the migrations applied. Omit the part to run them all.
- `python3 source/test-cinema.py http://127.0.0.1:3000/ /tmp` checks opening, scrubbing, replay, ending and closing the film. Omit the last argument to skip screenshots.

Cinema loads an isolated engine instance so playing and seeking cannot change the running world. Gamora uses the gameplay asteroid, pressure front and ejecta from `event-view.h`. At 18 seconds the stage samples the same dry excavation profile as a radius 30 m God mode edit. The returning ship uses the game hull, a cached river course and the same floor as the rubble and the pilot. The cameras, flight, cast, wreckage and supplementary smoke and lighting are choreographed for the 50-second film.

After changing shared headers rebuild the game with `sh source/forge.sh`. For the film run `sh source/forge-cinema.sh` with Zig 0.13, then `node source/test-cinema.mjs`. This compares the crater with a dry edit in a fresh game instance and checks native impact geometry, the river approach, landing clearance, pilot timing, camera basis and reverse seeking. The Chromium test also checks the 50-second endpoint and player position after closing the film.

Use `python3 source/render-cinema.py /tmp/gamora 4.13 10.9 14.35 17.4 18.45 20.6 25.6 27.95 30.2 35.2 39.8 43 45.5 49` to inspect selected shots. Omit the time arguments to export all frames and mux the audio into `/tmp/gamora/gamora.mp4` with FFmpeg. Keep exported frames and films outside the repository. The score and effects can be regenerated with `source/gamora-sound.py`.

## Personal flight over trees

In v195 the walking renderer took all standing trees out of its instance list at 12 m eye height. Personal flight keeps the walking flag and adds 1.72 m to the player's height. That put the change at 10.28 m on the first-person HUD. The chase camera adds a pitch-dependent offset. The fallback generator had already run out of fine branches for most of those trees.

- Run `node source/test-walk-forest.mjs` after rebuilding the engine. It checks walking, turns, selection, felling, a climb and descent, and a planted row whose trees straddle both distance boundaries. It matches distant crowns to the original plot positions. Run `node source/test-map-visibility.mjs` for the separate survey path.
- In personal flight, hover over a stand at 8–9 m, rise slowly through 10–11 m, climb to 35 m, turn around and descend. Repeat in chase view. Look obliquely and straight down through 90 m, 150–210 m and 500–800 m. Check that switching into the flight terrain stream at 210 m keeps the forest in place.
- Run `node source/bench-flight-forest.mjs` for a winter forest with the initial menu settings. The table includes the retained tree batch and the vertices in the visible instances. Times are the median WASM preparation cost while turning at each height with the forest buffer retained. They exclude GPU execution and upload time.

In a paired v195/v196 run, the 11.99 → 12.01 m eye-height step went from 7,877,043 → 333,135 submitted tree vertices in v195 to 1,063,413 → 1,063,413 in v196. The latter retained the tree buffer across the step. At 35 m above ground, preserving nearby branches increased the submission from 321,702 to 1,102,863 vertices. Both runs submitted 188,754 vertices at 210 m eye height and 74,340 at 650 m. Check frame times on the target device, especially when looking across a dense forest just above its canopy.

### Where detail changes

At the initial 250% tree detail and 200% render distance, the full model reaches roughly 95–120 m from the nearest point on the vertical trunk. The next model keeps the main branches and omits fine wood and foliage. It reaches about 135–195 m. Individual plots have stable distances and a 4 m margin on each side of a boundary. The outer handoff runs on grove refreshes. Actual height above ground also depends on tree height, slope, horizontal distance and camera position.

At 180 m an overhead 14 m fir with a typical 19% crown radius spans about 26 pixels at 1080p and the normal lens. This is a useful scale for the existing 32-pixel crown masks. `woodland::distant` accounts for projected size and vertical parallax, so large or oblique crowns can still need geometry. The initial settings keep all 17 test firs in branch models at 155 m eye height. At 185 m both models and images are present. All 17 have matching image crowns on both sides of 210 m. Distant trees elsewhere in the frame can use images much sooner.

The overhead filter at 90 m still draws the 3D scene. In personal flight the outer skyline fades into the terrain by about 4.18 km at the initial render distance. The local landscape blends into globe imagery from 6.05 to 8.2 km. Survey and ship cameras have separate rules.

## Frame pacing and scene reuse

Run `node source/bench-engine.mjs` to replay eight fixed camera paths. Supply scene names such as `Ship High Building` to isolate individual paths. The benchmark warms each scene for 24 frames and records 120 at a simulated 60 Hz. Timings include WebAssembly simulation, mesh generation and welding. Frame submission, JavaScript game logic outside the fixture, browser overhead and GPU time are excluded. Compare mean and 95th percentile CPU milliseconds on the same machine. At 60 Hz the entire game has 16.67 ms per frame.

- `source/test-frame-work.mjs` checks pressure thresholds, hysteresis, retaining active wildlife, gradual return, co-op bypass, buffered flight, booster motion, pilot view, a landing transition, chart scale and preview versus placed timber.
- `source/test-giants.mjs` covers the range check, distant deferral, first approach, retreat under load and summons. `source/test-timing.mjs` covers the frame meter and profiler.
- Check the same route with F3 and F10 in the browser. Take off and descend through 39 m, pan the camera, turn the engines, toggle the cockpit, then land. Watch the feet, dust silhouettes, shorelines and horizon. Check both a local edit and a distant dam while moving. Record actual frame times separately from the CPU replay.
- Two consecutive slow windows of at least 340 ms enable solo deferral above 20 ms per fresh frame. Above 29 ms the protected range narrows. Five windows below 18.6 ms end deferral. A tab suspension resets the sample. At most one waiting remote territory enters per frame during recovery. A nearby encounter always takes priority.

### v126 replay results

One paired run on the same Cloud machine gave the CPU times below, in milliseconds per frame. Both builds ran with normal spawn rules. The last column counts v126 frames where engine work alone exceeded 16.67 ms. Repeat on the target hardware before drawing conclusions about sustained browser FPS.

| Path | v125 mean | v126 mean | v125 p95 | v126 p95 | v126 over budget / 120 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Idle | 3.46 | 1.62 | 11.00 | 4.19 | 0 |
| Village | 3.63 | 2.55 | 14.31 | 10.35 | 0 |
| Building | 5.94 | 3.10 | 16.50 | 6.17 | 1 |
| Zoo | 4.19 | 2.79 | 28.23 | 18.65 | 8 |
| Forest | 6.28 | 4.09 | 21.76 | 16.11 | 5 |
| River | 6.24 | 3.32 | 14.03 | 5.67 | 3 |
| Ship at 97 m | 53.66 | 3.87 | 71.30 | 22.85 | 15 |
| Ship at 750 m | 50.76 | 2.03 | 71.90 | 18.91 | 10 |

## Characters and controls

- `source/test-anatomy.mjs` exercises all 137 species at three poses. `source/test-expressions.mjs` keeps stride fixed for 102 terrestrial and flying rigs, then samples eight close-ups through a blink cycle. Inspect the portraits after running `node source/gallery.mjs` and compare the eyes, feet and accessories with a moving animal.
- `source/test-figures.mjs` draws co-op friends near and far, checks that the local player pose returns unchanged, and checks that each held tool has its own grip.
- Run `source/test-rangers.mjs` and visit the three rangers in Gilbert. Watch a greeting, leave and return. Check the helmet, hands and boots from both sides.
- On foot and aboard, press Tab, use arrows and Enter, then Esc to back out of a category. Check that Tab still advances focus in the pause menu.

## Picking, moving and cutting

- `node source/test-erase-range.mjs` clears groups with one save, undoes each press as one step after a reload and checks the edits sent to a shared world. `node source/test-erase-play.mjs http://127.0.0.1:3000 /tmp` plays Clear with a controller: range, joint pin, held sweep and single picks. Omit the last argument to skip screenshots.
- `source/test-collisions.mjs` drops timber on positive and negative grades with several initial angles and update rates. Inspect both end rings and verify a raised ridge still supports the log.
- `source/test-furniture.mjs` checks seating, a complete orbit, moving seats, standing by movement and confirmation, seat removal and drawer use with other tools. In the browser, use Enter or ×/A with the pickaxe and the binding tool, then check the selected tool and original camera after getting up.

- `source/test-grip.mjs` pushes a log into left and right corners, reverses direction, collects offcuts during a lift, switches Snap on a stripped trunk and retries a blocked drop. Check that the ghost follows your next input, the journal records only committed changes and a removed source stays gone.

- `source/test-catalog.mjs` checks confirmation and back on nested dials. `source/test-pad.mjs` holds Sound to the one-second threshold and checks the same gesture on nested commands. Keep holding across a page change and verify nothing else fires until a new aim.
- `source/test-build-aim.mjs` checks post caps and sides in both endpoint orders. `source/test-course.mjs` covers uneven footings, parallel and splayed posts, wall kits, stacking above and below, blocked placement, cancellation and replay of old and new saves.
- `python3 source/test-post-play.py http://127.0.0.1:3000/ /tmp` builds two seven-log walls on slopes in an isolated Chromium world. It compares every preview with the joined timber. Inspect `wall-0.png` and `wall-20.png` for gaps at both ends. Omit the output directory to skip screenshots.
- `source/test-cabin.mjs` cuts a window twice in each direction and lifts the middle of one log. Check both wall ends again after replay. `source/test-stair-grip.mjs` covers the temporary camera on lift and nudge. `source/test-detail.mjs` varies tree detail with terrain and grass held constant.
- In the browser, aim at a joined wall. Compare the gold member to the mint parent and check both measurements. Open Crafting, choose Building and confirm Log wall. Cancel and open the full recipe list. Repeat with an animal egg and the weather level dial.

## Cave aiming and furniture

- `node source/test-cave-entrance.mjs` looks down on both ends of several caves from 30 to 300 m up. The drawn ground must match the metre surface around the opening and the opening must stay cut. In the game, hover 80 m over a mouth in personal flight and descend to it. Look for sky, dark spikes or a closed hillside at the rim.
- `node source/test-cave-picking.mjs` covers a missed grazing ray in a great cavern, a gallery sweep, shovel reach and the new surface after an edit. See [TERRAIN-01](visual-bugs.md) for the separate cut-edge report.
- `node source/test-grip.mjs` checks a complete wall crossing in one frame, sliding, withdrawal, placement and a fresh dresser.
- `node source/test-furniture.mjs` checks each moving part, independent use after damage, mid-motion removal, rigid movement, copies and reload.
- `node source/test-doors.mjs` cuts doorways in log, plank, turned and post walls, hangs a door in each, works it from both sides without a careful aim, walks through, reloads and copies. In the game, cut a doorway on sloping ground, let the wall settle and check the door against both sides, then open it in first and third person while watching the glove.
- `node source/test-timber.mjs` covers door and gate travel, timber processing and floating structures.
- `node source/test-tree-pose.mjs` compares a standing tree with the mesh that replaces it at the first cut, in every species.
- `node source/test-lift-tree.mjs` carries an untrimmed tree, puts it back, sets it down elsewhere, then trims and reloads it there. `node source/test-lift-rock.mjs` lifts a large and a small rock from the hillside, sets them down and reloads them.
- `node source/test-pad.mjs` checks that the first dial can switch views and toggle sound, and that lingering over either command does nothing until confirmation.

## Rivers and dams

- `source/test-island.mjs` raises an island with the 10 m brush. Check both open channels and the dry centre in water samples and the map. The opposing shoulders fixture should drain downstream only after the last connected diagonal closes.

| Command | What should stay true |
| --- | --- |
| `node source/test-tributaries.mjs` | Open a river into a roofed cut. Compare wave positions at 5, 10, 30 and 60 Hz and check the dry surface and equilibrium. Verify terrain buffer retention, border crossings, distant edits and world resets. A sealed excavation keeps the exterior asleep until an opening becomes visible. |
| `node source/bench-tributaries.mjs` | Repeat 10 m cuts in flight over three rivers, a smaller beam cut and an underground excavation. Includes the dry-run preview, simulation, geometry and welding. Compare strokes, p95 and intervening frames. Excludes browser UI, GPU execution and persistence. |
| `node source/bench-dams.mjs` | Compare CPU frame time on the same machine with the same WebGL input, camera and water clock. Includes editing, simulation, mesh preparation and vertex welding. Compare mean, p95 and the mean of stroke frames. GPU and browser work are excluded. |
| `node source/test-two-dams.mjs` | Water caught between two dams keeps its amount, comes to rest at one level against the lower dam and stays so in a saved world. It fills once the upper dam spills. A third dam parts it, and a dam above a full pool takes nothing away. |
| `node source/test-dry-bed.mjs` | Blocks, piles and wide fills in the dry bed below a dam leave it dry without a film of water and the dam holding, and a breach still brings the river back. |
| `node source/test-reroute.mjs` | A river's new way worked out over many frames gives exactly the same water and ground as at once: dams, a breach, an edit in the middle of the work, a save, and a page that grants no time. |
| `node source/test-many-dams.mjs` | Several wide dams on real rivers. The upper pool fills first, the bed below stays dry until every pool is full, breaches give the river back, a dam across a dry bed brings no water, and a pool never fills the next valley. |
| `node source/test-dam-cache.mjs` | Warm and freshly rebuilt bed and wave vertices agree after closing a dam, restacking, shifting the camera, opening a breach, recovery and loading a fresh world. |
| `node source/test-water-mesh.mjs` | Inspect triangles in a natural lake and after opening a chamber into it, more than 16,777,216 metres east of home. Every wet cell in the test strip has two triangles covering exactly one square metre as the camera moves. |
| `node source/test-aerial-dam.mjs` | A high dam backs water up, the lowest bank wets before the downstream bed, and the middle of the crest stays dry. Extending the bank blocks that route. The wall stays visible at different camera distances. |
| `node source/test-river-recovery.mjs` | Opening a dam leaves a travelling gap. Refill gains ground at two nearby cells and three downstream gauges. A short pulse dies before the last gauge. A second short closure cannot cancel the first. Idle water releases its front, route, checkpoint and shader data. |
| `node source/test-impound.mjs` | Journal replay, a partial wall, height changes, a new bypass, undo, breach and overtopping work with different simulation steps. |
| `node source/test-downstream.mjs` | A longer interruption follows measured drainage toward the sea while the camera is away. Check atlas and nearby bed updates stay asleep, then fly ahead and observe loss and recovery. Remote tributaries stay independent. Raising a dry bed adds land. |
| `node source/test-watersave.mjs` | Saving mid-event and reopening preserves the wave. Includes simultaneous open and roofed cuts, the settled section behind an advancing front, finite volumes and natural cave impoundment. |
| `node source/test-pool-release.mjs` | A shovel cut connects adjacent basins without creating water. |

The downstream and water-save suites use Python 3 with Pillow to unpack survey images. The shorter dam and recovery checks use the game’s generated terrain directly.

The game models water locally in metre cells and carries changes farther downstream along river paths. The refill delay is 12/13 of the loss-of-supply delay for the same route. This is a game tuning choice. A complete interruption lasting eight game seconds initially produced equal 9.5-second transit times between two gauges. After the correction, refill covered the same section in 8.875 seconds. Tests compare relative speeds and actual water depth so the precise tuning can change.

## Trees, building and movement

| Command | What should stay true |
| --- | --- |
| `node source/test-glide.mjs` | Turns, steps and jumps show in the first picture after the press at 50 to 240 Hz, and a view never swings back or below the ground. After a hitch the view moves at most about twice its speed and no time is lost. The ship moves evenly at six display cadences. A jump counts shortly before landing and shortly after an edge, and never twice in the air. The third-person arm closes in and eases out without a jump. |
| `node source/test-hills.mjs` | Walking, running and sprinting cover as much ground up and down hills as on the level, measured from place to place. A sprint keeps its speed over wild land with low rocks. Boots never leap. |
| `node source/test-hill-view.mjs` | Walking, running and sprinting up hills with uneven frames, the view moves about as evenly as one that only blends between ticks. A full sprint does not jolt it. The first steps of a run still show at once. |
| `node source/test-waymarks.mjs` | Markers: the crosshair finds ground, far ridges, water, walls and things that move. Marking twice removes, five at most, they follow their thing, and only plain words reach friends |
| `node source/test-animal-map.mjs` | The maps show the animals that are really there: beside the player on their own spot, herds farther off once, and pens. One kind close together shares a picture, and pictures and names never cover each other. |
| `node source/test-felling.mjs` | Actual axe strikes remove trunk collision only at the final hit. The cut matches the preview. The stump remains round and selectable during a full orbit, and replay preserves the log length. |
| `node source/test-stumps.mjs` | Stationary stump geometry survives local and background falls, nearby construction, reload and chipping in both mesh submission modes. Removal clears it. |
| `node source/test-timber.mjs` | A felled tree can be trimmed, split, lifted, bound, milled and reloaded. Cancelled cuts leave the intended piece intact. |
| `node source/test-farm-crops.mjs` | Pick all ten farm crops by hand, hold the key to keep picking, eat one, reload and wait for the gaps to grow back. Wild animals and every pen's herd eat real plants. |
| `node source/test-leveler.mjs` | Drive the ground leveler over a slope, down to a lower height, up to a higher one and into a steep hill. The lane ends flat at the set height, flat ground adds no edits, joined timber stops the blade, and saves and replays match. |
| `node source/test-houses.mjs` | Build post, log and kit houses with controller actions on level, sloping and steep ground. Every part must join, stay still and reload the same. |
| `node source/test-rolling-copy.mjs` | Copy, hold on to, place and lift a log and a joined pair while they still roll down a slope. |
| `node source/test-let-go.mjs` | Let go of single, joined, copied and new wood while standing, running, turning, changing tools and boarding. It drops or flies on and reloads the same. |
| `node source/test-build-up.mjs` | Keep the trigger down after stacking a post or a log: the pillar or wall grows until the reach, the wood or the room runs out. |
| `node source/test-build-reach.mjs` | Set log walls and stacked posts up to 13 m and more from one spot on the ground. |
| `node source/test-driven-posts.mjs` | Set posts free or drive them in, plumb and leaning, hang a wall on them, copy it, dig a post out and reload. |
| `node source/test-house.mjs` | Harvest, copy and assemble a cabin, reload it, then open the door and enter. |
| `node source/test-collisions.mjs` | Live trunks, stumps and removed stumps have distinct contact volumes. |
| `node source/test-wall-clearance.mjs` | Dig a six-metre shaft and switch from walking to flight on the first 52 cm tread. Backfill under a low ceiling. Restore overlapping shoulders, walk out and fly away. Verify that only a fully cleared ledge starts a fall. |
| `node source/test-cave-motion.mjs` | Walk into twelve generated cave mouths and boost into the rock. The player must stay on the same underground level and have room overhead. |
| `node source/test-weather-reach.mjs` | Rain, hail and snow fall and land from near the eye out to 90 metres, equally far in every direction. Slow computers draw fewer. |
| `node source/test-drill.mjs` | Hold the laser's Drill mode on open ground and on a cliff. The cut is smooth, the same at any frame rate, and one undo restores it. |
| `node source/test-world-files.mjs` | World files can round-trip without changing unrelated saves. |

For a browser pass, walk the shoreline and fly away while the reservoir rises. Return to check the escape route, then open the barrier and follow the recovering channel. Fell a tree, circle the stump during the fall, walk away until the forest changes detail and come back. Compare the cut, selection target and log position before and after reloading the test world.
