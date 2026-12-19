# Perigee — Earth Flight

## Pick up the project

The last published build at export was [v73](https://perigee-earth-flight-4n7.beautifulchant8.chatgpt.site/). The two branches deliberately separate the playable baseline and unfinished changes.

| Ref | Contents |
| --- | --- |
| `main` | v73 plus these developer notes |
| `work/timber-v74` | The full unpublished workspace, including the prebuilt WebAssembly module and the new tests |
| `sites-v1` through `sites-v73` | Exact original Git commits matched to the 73 saved Site versions |

To continue the latest work, check out `work/timber-v74`. Use `git diff sites-v73...work/timber-v74` to inspect changes. The existing README includes earlier design notes and controls that may have changed. See the in-game changelog in `source/shell.html` on the draft branch for the latest controls.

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

The crew test uses the built Worker and an in-memory SQLite adapter. Both branches built and passed the crew, world file and water save tests at export. The timber test passed on v73. On the draft, the camp and village tests passed, but the zoo post assertion in `source/test-timber.mjs` failed after the swing at line 256. Reproduce before changing the test or game. Check the hit target, generated piece ID and edit replay. Browser gameplay, a fresh C++ rebuild and the full historical suite were not verified as part of the transfer.

## Code map

- `source/earth.cpp`, adjacent headers and `source/forge.sh` implement and build the terrain, rendering and gameplay engine.
- `source/shell.html` defines the game UI, script loading order and cache versions. `public/` contains the browser modules, shaders, maps, sounds and other assets.
- `public/camp.js`, `public/forge.js`, `public/rafts.js`, and the draft's `source/joinery.h` and `source/timber-town.h` cover timber, building and tools.
- `public/flood.js`, `source/flood.h`, `source/watersave.h` and `public/world-vault.js` cover simulation and saved worlds.
- `worker/index.ts` serves the shell and dispatches co-op to `worker/session.js`. `public/coop.js` is the multiplayer client.

## Keep the live project safe

The project ID in `.openai/hosting.json` identifies the original Perigee Site. This Git export does not create an automatic deployment link. Before publishing, compare with the latest Site commit and reconcile newer changes. Never replace newer work blindly. Use the existing Site and keep its access settings unless asked to change them.

Source history includes assets, database migrations and tests. It excludes credentials, installed packages, build caches, browser saves and live database rows. Keep the original game URL for existing local saves. Use the game's world export and import features to transfer worlds across origins.
