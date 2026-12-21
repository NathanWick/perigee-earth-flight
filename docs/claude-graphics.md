# Claude handoff · No Man’s Craft · Build 170

## Your assignment

Please make the graphics feel an order of magnitude better, beginning with **one continuous, playable descent from orbit into a forest**. The reference is the user's description of an Anthropic demo where the view descended from space to individual trees. The exact clip has not been identified. Use that sense of scale, detail and continuity as the art direction. The goal is a striking visual improvement in the running game. There is no target to multiply polygon counts by ten.

Do the work on a new branch. First reproduce the current build, inspect the render paths and capture a baseline. Implement and test the strongest high-impact improvement end to end. Leave the changes playable and report what improved, what it costs and what remains. Keep the game's distinctive stylized characters, editable landscapes and readable tools.

## Get the right source

The public project is [NathanWick/perigee-earth-flight](https://github.com/NathanWick/perigee-earth-flight). GitHub defaults to the older v73. **Use `work/timber-v74`.** Anyone can clone it over HTTPS. To push a new branch, use the owner's authorized GitHub connection with write access, or work in a fork and propose a pull request. Never put credentials in chat, source files or the clone URL.

```sh
git clone --branch work/timber-v74 https://github.com/NathanWick/perigee-earth-flight.git
cd perigee-earth-flight
git status --short --branch
git rev-parse HEAD
grep -m1 data-release source/shell.html
git switch -c graphics/orbit-to-forest
```

Compare the revision with the handoff message. The tag `build-170` pins the starting point. If the remote has advanced, check `git diff --stat build-170..HEAD` and review the newer work before continuing. Preserve it. Read [AGENTS.md](../AGENTS.md), [HANDOFF.md](../HANDOFF.md), [graphics](graphics.md), [Outerra notes](Outerra-Perigee.md), [testing](testing.md) and [Water QA](../WATER_QA.md).

## Run it locally

Use Node 24 with npm and Python 3 with Pillow for the asset tests. The prebuilt [WebAssembly engine](../public/earth3d.wasm) and game assets are tracked. No offline atlas generation or cloud credentials are needed for solo play.

```sh
npm run install:ci
npm run build
npm start -- --port 3000
```

Open http://127.0.0.1:3000/ in a fresh browser profile. The Worker serves the game shell. Use [the local D1 migration instructions](../HANDOFF.md#run-locally) only for a fresh local co-op database. Solo saves belong to their original browser and origin. Live room data, dependencies and build caches stay outside Git. Never use a player's only save as a test fixture. Use an exported copy for cross-origin tests.

When changing C++ or headers, use Zig 0.13.0, run `sh source/forge.sh` from the root (or set `ZIG` to its full executable path), and include the rebuilt WASM with the source. Keep asset cache versions in [the shell](../source/shell.html) and [boot.js](../public/boot.js) aligned. Update the first changelog entry when shipping. Rebuild before running the Worker checks.

## How the game fits together

No Man’s Craft, originally Perigee Earth Flight, is a browser sandbox with a custom C++/WebAssembly engine and JavaScript presentation. You can fly across planets, land and walk, explore forests and caves, build with timber, plant crops, drive, visit wildlife, redirect rivers, remodel land from the map and trigger disasters. Solo worlds and co-op share gameplay systems.

| Start here | Responsibility |
| --- | --- |
| [worker/index.ts](../worker/index.ts), [shell.html](../source/shell.html), [boot.js](../public/boot.js) | Vinext and Wrangler build and serve the game. The Worker serves the HTML at the root. The shell orders classic browser scripts. |
| [flight.js](../public/flight.js), [scene.js](../public/scene.js), [world.js](../public/world.js) | Game loop, camera and composition, WebGL 2 orbital renderer and worker fallback. Trace `draw()` and `flightView()`. |
| [alpine.js](../public/alpine.js), [surface.h](../source/surface.h), [software.h](../source/software.h) | Local terrain, surface rendering, batching, shading and fallback. Start with `alpine.weight`, which blends over roughly 4.75–8.2 km at default scale. Inspect map-camera scaling too. |
| [earth.cpp](../source/earth.cpp), [woodland.h](../source/woodland.h), [understory.h](../source/understory.h), [canopy.h](../source/canopy.h), [succession.h](../source/succession.h) | Native engine, tree placement, nearby and distant vegetation, growth, death and regrowth. |
| [god.js](../public/god.js), [chart.js](../public/chart.js), [forge.js](../public/forge.js), [world-events.js](../public/world-events.js), [event-view.h](../source/event-view.h) | Map and God mode, terrain edits, timed events and their visible effects. |
| [water.h](../source/water.h), [region-flow.h](../source/region-flow.h), [flood.js](../public/flood.js), [watersave.h](../source/watersave.h) | Water state, advancing fronts, regional simulation and persistence. Keep physical connectivity and volume independent of zoom. |
| [world-vault.js](../public/world-vault.js), [worlds.js](../public/worlds.js), [coop.js](../public/coop.js), [session.js](../worker/session.js) | Local saves and world selection, co-op client and Worker synchronization. |

## Current work and constraints

- Builds 153–169 added Wildhaven Zoo, Juniper City, gardening and construction changes, wildlife and movement improvements, planetary tools, disasters, mineral deposits and vegetation aging. See the in-game changelog in the shell for the sequence.
- Build 170 fixed a distant dead tree inheriting the previous tree's scaled vertical axis. Preserve the [succession test](../source/test-succession.mjs) when changing detail levels. The flyover now separates the aircraft from its payload, shows an inflating parachute and times a shock front, boom and camera response together. The blast includes a bright flash. Use **Soft** in the Nuclear burst dial for a dimmer view.
- One world drives rendering, physics, targeting, maps and persistence. Geographic data and procedural detail combine with edits and saved state. A felled tree stays gone and a flooded trench stays wet as you change altitude. Simulate affected areas while they change and let settled regions sleep. Keep rendering caches invalidatable when a player edits terrain, burns a forest, cuts a tree or advances time.
- Keep keyboard, touch, controller, camera, graphics preferences and the software fallback usable. Preserve browser saves, D1 migrations, co-op identity and world coordinates. Work locally unless explicitly asked to publish.

## What a great first pass would show

1. **Trace the real camera path.** Record the same route down and back up, including a slow pass through the orbital/surface blend, then fly fast and low, turn, look sharply up and down, and walk under the trees. Compare ordinary flight with Map/God mode. Identify the transition that breaks the illusion most.
2. **Make distant terrain read naturally.** Preserve ridge silhouettes, multiple receding mountain ranges, atmospheric depth, sunlight and shadow direction. Look for rings of fog, mismatched shorelines, floating patches or changes of color when the camera crosses a threshold.
3. **Connect the forest across distances.** Try a cached canopy representation derived from the same tree placements and ages, with smooth transitions to individual crowns, branches, trunks and understory. Consider screen-space error, hysteresis, stable world-space variation, light through foliage and contact shadows. Profile each change. Budget caches and invalidate only affected regions. Avoid duplicating trees or changing collision, simulation and world generation to fit a picture.
4. **Prove continuity.** Repeat the route over an edited forest, a riverbank, mountains and a settlement. Include reload, a felled tree, post-fire regrowth and a water edit. Verify occlusion and camera-relative precision from orbit to ground. Test WebGL 2 and fallback separately.

## Bring back evidence

```sh
npm run build
npm test
npm run test:water
node source/test-crew.mjs
node source/bench-engine.mjs Forest Ship High River
node source/bench-forest.mjs
```

The benchmarks measure engine CPU work only. Also measure browser frame times on the same device, viewport, quality settings, time of day and camera path before and after. Report median and 95th percentile frame time, hitches, memory and GPU cost where available. Aim for smooth 60 fps on the reference device (16.7 ms per frame). Label software emulation clearly. Include repeatable regression checks, matched screenshots or a short capture, the branch and commit, a playable build, and any remaining gaps. Make the case for further work based on what you actually measured.
