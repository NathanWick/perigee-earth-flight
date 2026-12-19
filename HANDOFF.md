# No Man’s Craft

## Pick up the project

The last published build at export was [v73](https://perigee-earth-flight-4n7.beautifulchant8.chatgpt.site/). The two branches deliberately separate the playable baseline and unfinished changes.

| Ref | Contents |
| --- | --- |
| `main` | v73 plus these developer notes |
| `work/timber-v74` | The full unpublished workspace, including the prebuilt WebAssembly module and the new tests |
| `sites-v1` through `sites-v73` | Exact original Git commits matched to the 73 saved Site versions |

To continue the latest work, check out `work/timber-v74`. Use `git diff sites-v73...work/timber-v74` to inspect changes. The existing README includes earlier design notes and controls that may have changed. See the in-game changelog in `source/shell.html` on the draft branch for the latest controls.

## Working previews through v100

The working game is v100. Keep the same preview origin and world vault. Never clear storage to fix startup. The historical export below is separate from the working preview. The [performance review prompt](GEMINI_PERFORMANCE_AGENT.md) is ready to paste into Gemini.

v100 introduces the No Man’s Craft title and wordmark. Preserve the Perigee storage names, IndexedDB, file format, world identifiers and network protocol. In first person, building keeps a fixed viewpoint and the hands use their own lens. Third person still frames large projects. Lift holds placed timber, including zoo steps, at the selected point. Run `node source/test-stair-grip.mjs` for that interaction.

v99 uses chart metres for Earth walking, personal flight, swimming and nearby ship contacts. Walking is 3.2 m/s, placement and Bind use 1.35 m/s, and Adjust uses 0.65 m/s. Grounded steps, airborne timber clearance and overhead contacts are distinct. The first-person torch sits higher. Test with source/test-builder-motion.mjs, source/test-smooth.mjs, source/test-pad.mjs, source/test-cabin.mjs and source/test-house.mjs. Save formats are unchanged.

v98 keeps terrain vertices in metres relative to a whole-metre origin retained with the land batch. Survey indices remain absolute. Use the same local frame for river and landing refinements. Distant outdoor walking uses the rendered half-metre triangles. No journal or terrain generation change. Run source/test-ground-motion.mjs, source/test-canopy.mjs, source/test-descent.mjs and source/test-aerial-dam.mjs.

v97 keeps tree vertices, scars, timber and their shadows in local space. Terrain alpha 240–255 controls how much of the distant river overlay can appear on the solved bed. Keep the two river surveys and shoulder camera in sync. Regression coverage includes source/test-canopy.mjs, source/test-aerial-dam.mjs, source/test-downstream.mjs, source/test-runoff.mjs and source/test-grip.mjs. Map and random travel share three timed camera moves and mirrored holds. No journal change.

v96 separates moving timber, tree and ground-cover changes from terrain revisions. Preserve the WebGL and software paths and the local coordinate residuals. Run source/test-building-view.mjs, source/test-cave-motion.mjs and source/test-grip.mjs. Benchmarks in source/bench-building.mjs and source/bench-caves.mjs measure CPU work, excluding GPU and presentation. Pass a prior WASM file as the optional argument for a comparison.

v95 adds size-aware building cameras, full-power chopping, cave collision and mesh reuse, floating paused maps, category arcs and seven-stage random travel. Beam removal op 235 now also supports [7, layer] for cleared brush or loose rocks and [8] for ore. Both are reversible and have no resource reward. Preserve the importer and shared room validator.

v94 uses Earth Studio for the travel camera and local map samples. It adds map travel shortcuts, slower ascent, aim-based material inspection, persistent extraction, stronger landing rain and a shared tornado force. It also adds analog timber rotation, individual copying from groups and a sustained Arc beam in slot 9. Timber journal action 18 keeps the original fit for saved rails, 19 retains the original stock length on a mismatch and 20 copies one member. The client importer and room validator must agree. An operation can be replayed without charging the backpack again.

v93 adds a three-page wheel, large controller map, wider mountains, procedural bends and split rivers, randomized cavern entrances and giant chambers, deep excavation, a torch sling, damped outside sounds underground and hull occlusion for landing wash. The generated landscape around earlier saves can change. v92 added off-center grips, magnetic contacts, rail fitting, map layout and long-range water performance work.

Check source/test-grip.mjs, test-district.mjs, test-timber-contact.mjs, test-waypoints.mjs, test-world-files.mjs, test-crew.mjs and the river, cave, motion and controller suites when revising these systems. The old northbound deer study crosses another deer and the original test shot near the village crosses a timber. Keep the contact and line-of-sight controls when moving wildlife fixtures.


Read [the standalone requirements](NO_MANS_CRAFT_REQUIREMENTS.md) for current controls, feature status and acceptance criteria. v77–79 added timber groups, cutting, physical settling, deployed landing gear, controller changes and the two-shoulder wheel. v80–82 added woodland stands, river detail, copies, guides, HUD spacing, removable joints, rocks and bushes. v83 added Square, height lock, three-axis rotation and solo unlimited materials. v84 brings assisted gravity landings, dust, boarding and personal flight to solid worlds. Run `node source/test-planet-landing.mjs` alongside the mount, pad and landing checks. Keep ship and suit behavior consistent across worlds, control schemes and renderers. Keep the same preview origin and storage for returning players. Use an isolated browser context for destructive tests.

v85 added group edges, two-corner closure, roofs and protected doorway cuts. v86 added faster flight, approach lighting, the star field and mountain runoff. v87 added solid-world terrain, fixed gear contacts, real nest hosts, survey signs and Point to point in Bind. v88 restores continuous rigid timber physics, makes ordinary low log decks rideable, selects the aimed snap side and advances downstream transitions independently of the camera. New 234 actions 12–14 represent the pin joint, flotation and beaching. Legacy journal entries remain valid. Only timber saved in motion resumes on load.

v89 adds the Woodshop, four backpack wood groups, a single-member cut option and inside-corner post fitting. v90 replaces Pinecrest and the zoo with 23,244 structural members. Their address range begins at 65,536. Treat the member order in `source/pinecrest.h` as persistent data. Older stock addresses use the compatibility reader on replay. Keep the old recipes and edit identifiers readable. New 234 actions 15, 16 and 17 carry the individual cut, milling choice and timber-mounted torch. Slot 8 follows the selected piece. The wider placement view and L3 orientation leave aim live. Only lower assemblies can provide support to prevent overlapping stacks lifting each other.

v91 separates worldwide searches from the named destinations. A search avoids a 1,200 km radius around Gilbert, the player's current Earth location and each of the last four successful searches in this page session. The last four positions live only in memory. Leave world file and replay formats unchanged.

The Earth minimap and Map tab share the chart projection in `public/chart.js`. The mint arrow is the live position. A gold selection is a separate destination. The minimap opens at 800 m across and switches to World after a search. Use Nearby for a local view. The full map follows the player on open and Locate me clears the selection. Check `node source/test-waypoints.mjs` for projection, selection, zoom and named travel. Check `node source/test-landforms.mjs` for repetition outside the preserved survey near home.

Travel → Earth has eight live searches in `public/reserves.js`. These read the same Earth chart and collision data as walking and landing. Check `node source/test-district.mjs` for 40 distinct search results. Run `node source/test-village.mjs`, `node source/test-sanctuary.mjs`, `node source/test-timber-contact.mjs`, `node source/test-gravity.mjs`, `node source/test-timber.mjs` and `node source/test-world-files.mjs` for the other v89–90 changes.

Test the browser from an isolated profile. Run `node source/test-cabin.mjs`, `node source/test-house.mjs`, `node source/test-binding.mjs`, `node source/test-timber-motion.mjs`, `node source/test-planetsurface.mjs`, `node source/test-downstream.mjs` and `node source/test-watersave.mjs`. Test shared edits with `node source/test-crew.mjs` after building. The crew API accepts 24 edits per batch.

Regenerate the catchments only from the original 262,067-segment survey in `a4f8957:public/drainage.bin`. Follow the header in `source/mountain-runoff.py` and rebuild the surface module. Use `source/junctions.py` with the 2024 Census TIGER/Line Maricopa County roads ZIP for the signs. Keep the drainage table, direction bits, chart texture layout and saved reach mapping in sync.

## Run locally

Use Node.js 22.13+ and npm. The export was checked with Node 24. Run these from the repository root.

```sh
npm run install:ci
npm run build
npm start
```

Open the local address printed by Wrangler. For development, `npm run dev` starts the development server. Use the Worker for the game shell and co-op API. Static GitHub Pages alone cannot run this backend. The D1 schema lives in `drizzle/`. To prepare a new local database for co-op, build first and apply the migrations in order to an empty local DB.

```sh
for migration in drizzle/*.sql; do
  npx wrangler d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file "$migration" || break
done
```

The repo includes `public/earth3d.wasm`. When editing the C++ engine, use Zig 0.13.0 and run `sh source/forge.sh` from the root before building. Set `ZIG` to the compiler path if needed. Several offline asset and profiling scripts also require Python packages such as Pillow. Running the game does not require regenerating the maps.

## What to check first

```sh
node source/test-world-files.mjs
node source/test-watersave.mjs
node source/test-timber.mjs
node source/test-crew.mjs
```

The crew test uses the built Worker and an in-memory SQLite adapter. The zoo post failure at export was reproduced on `a4f8957` and fixed in this workspace. Authored timber is sampled anew each frame, so the cut preview and axe strike compare stable stock IDs across frames. The timber test covers cancelled swings, cut position, journal entries and replay of both halves. The crew test checks replication of the reserved stock ID. The initial Zig 0.13.0 rebuild matched the shipped WebAssembly byte for byte.

## v76 building and flight preview

With the axe equipped, the Workbench opens the building recipes. Build takes one log from the pack. Drag in the scene to aim and tap to place. Gold indicates a snap, and Join places and binds a touching piece. Snap offers automatic, stacked, end-to-end, side, corner and off settings for beams and boards. Adjust pins the preview and exposes the small movement and rotation controls. A cancelled recipe refunds its materials. A lifted loose log stays in the pack when stowed and reappears with the axe.

The projected outline in `public/builder.js` and the timber renderer share the same poses. Fill unused stem slots with zero. A sparse array copied straight into WASM can give a log a NaN board thickness. The first ten player pose slots keep their old meanings and slots 10–12 hold the flight blend, turn and lean. Ship the matching `earth3d.wasm`, `alpine.js` and versioned shell together.

Use V on foot to switch views. Press 0 for personal flight and hold Shift while flying forward. Check the pilot at boost and hover, and look down to check the full suit in first person. Run the tests listed below plus `node source/test-stride.mjs`. The v76 tests also check snapping, cancelling, joining a wall at a corner, saved geometry and the downward aim ray.

## v75 joinery preview

The working tree includes the v74 startup fix and v75 timber changes. Build the Worker and client together. The new WebAssembly renderer reads a sawn board’s width axis in stem slots 9–11 and half-thickness in slot 12. Update the cache versions in both the shell and boot script when changing the binary.

Equip the axe, mark two touching pieces in sequence with B, lift with F and pin with R. The adjustment panel lists the controls. Backspace cancels a selection or move, or detaches a piece. A lift of a built assembly is a preview until placed, so a reload cannot consume the build. The workbench is in the backpack (Z).

Edit 234 stores one operation per entry as `[token, idA, idB, payload, 234]`. The payload starts with 0 for bind, 1 detach, 2 cut, 3 move, 4 place and 5 hinge. Positions are millimetres, angles are degrees, and stock lengths and cut marks use centimetres. Preserve token order and pattern member order across releases because replay derives member addresses from them. Earlier edit types keep their original meaning. Use a v75 client and Worker for worlds containing new operations.

Run the tests above plus `node source/test-boot.mjs`, `node source/test-camp.mjs`, `node source/test-shared-camp.mjs`, `node source/test-pad.mjs` and `node source/test-walk-camera.mjs`. The preview was exercised in Chromium against the Cloud server. The full historical suite remains unverified.

## Code map

- `source/earth.cpp`, adjacent headers and `source/forge.sh` implement and build the terrain, rendering and gameplay engine.
- `source/shell.html` defines the game UI, script loading order and cache versions. `public/` contains the browser modules, shaders, maps, sounds and other assets.
- `public/camp.js`, `public/joinery.js`, `public/forge.js`, `public/rafts.js`, and the draft's `source/joinery.h` and `source/timber-town.h` cover timber, building and tools.
- `public/flood.js`, `source/flood.h`, `source/watersave.h` and `public/world-vault.js` cover simulation and saved worlds.
- `worker/index.ts` serves the shell and dispatches co-op to `worker/session.js`. `public/coop.js` is the multiplayer client.

## Keep the live project safe

The project ID in `.openai/hosting.json` identifies the original Perigee Site. This Git export does not create an automatic deployment link. Before publishing, compare with the latest Site commit and reconcile newer changes. Never replace newer work blindly. Use the existing Site and keep its access settings unless asked to change them.

Source history includes assets, database migrations and tests. It excludes credentials, installed packages, build caches, browser saves and live database rows. Keep the original game URL for existing local saves. Use the game's world export and import features to transfer worlds across origins.
