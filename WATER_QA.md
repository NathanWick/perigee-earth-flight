# Water QA agent

Run `node source/test-water-scenarios.mjs` from the repository root after building the game. The Earth fixture loads the current `public/earth3d.wasm` and world data using Node and Python with Pillow. Each scenario starts with a reset in a private engine instance. The suite never opens player saves.

| Experiment | Expected outcome |
| --- | --- |
| Pour 140 m³ into a pond at (400, 138), then open a downhill outlet | The source falls as the front travels. Integrating the wet cells still gives 140 m³. |
| Cut a trench off Ember Canyon | It stays dry until connected, then fills to river level. |
| Dam the river, then cut through the crest | The upstream level rises, the downstream bed dries and the breach restores flow. |
| Excavate a deep pit east of the spring-fed cavern at (−131072, 157), then open a higher channel | The lake level falls. At 10 seconds a continuous waterfall reaches the receiving pool. At 35 seconds the pit holds more water. Total volume grows only by the spring inflow. |

Inspect both simulation and rendering. The runner checks the actual water triangles from overhead and side cameras against measured water levels. For shader or visibility changes, also review in-game images from both directions and below the surface. Mesh checks alone cannot detect final shading or depth-buffer errors.

For each failure, report the location, elapsed simulation time, source type, measured levels and missing or extra geometry. Add a reproducer before changing the engine. Keep the multi-outlet, still-pool, water-mesh and persistence checks in `source/test-lake-outlets.mjs`, `source/test-still-pools.mjs`, `source/test-water-mesh.mjs` and `source/test-watersave.mjs` passing alongside these scenarios.

## Playable checks in the sandbox

Open **Menu → Sandbox** in solo play. Choose an experiment and use the action button, Shift + Enter or LB / L1 + right. Fly down to inspect the flow or dig a second outlet. Reset reloads the selected setup. Changing experiments clears the temporary session. Exit returns to your saved world.

- **Four rivers** starts near the zoo. The measured pond level drops while all four cuts fill.
- **Lake & quarry** uses a surveyed lake at Mirage Springs. Breach the bank, watch the pit fill and repeat 600 m³ pours. Check for a level pool and a continuous edge from below.
- **Dam break** and **Irrigation** share the Ember Canyon river. Check for downstream refill after a breach and a dry channel until its inlet opens.
- **Still pool** and **Spring falls** compare a finite underground source with a recharging source. Check that the lower pool gains volume and the upper level falls. Move below the lip and look back up at the face.

Run `npm run test:water` for the complete water suite. `node source/test-sandbox.mjs` also checks reset isolation and the real experiment definitions. The sandbox clock runs in game time. A settled result must survive travel and load. A saved moving front must resume without repeating a transfer.
