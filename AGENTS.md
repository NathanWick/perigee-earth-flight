# Core development rules for No Man’s Craft

> **Stop and read [docs/casts.md](docs/casts.md) before you add or change any character, NPC, animal, object, part or ability.** They are records in the database, checked by the server, and they need no build. Don't write a new one as code: `source/test-one-offs.mjs` fails if you do. Games are records too: [docs/games.md](docs/games.md). All guides: [docs/README.md](docs/README.md).
>
> **Read [docs/object-architecture.md](docs/object-architecture.md) before you add a field, a capability, a rule of physics or anything that one object does to another.** It is the contract that all objects share, says what is live and what is only planned, and lists the questions to answer in the pull request.

1. **Fix the shared system.** Treat a reported location as a test case. Apply physical rules across regions, planets, caves, player edits and generated features. Express differences through physical inputs such as gravity, material, connectivity and supply. Keep coordinates and scripted outcomes in test fixtures.
2. **Keep one authoritative world.** Combine the procedural baseline with player edits and persistent physical state. Rendering, collision, targeting, maps and interaction prompts should agree with that result.
3. **Account for cause and effect.** Track sources, transfers, sinks and stored quantities. For water, a closed lake spends its inventory, a spring adds a measured inflow and a river has an upstream supply. The same downhill flow, barrier, spill and equalization rules apply to each.
4. **Spend time where change occurs.** Work on affected regions and moving fronts. Use lower detail in the distance, preserve the event across travel and let settled systems sleep. Measure the cost of representative edits and protect the frame budget.
5. **Respect the player's world and controls.** Preserve old saves and builds. Give world-changing actions deliberate controls, visible state and a clear exit. Check keyboard, controller and touch where supported.
6. **Prove the behavior.** Turn reported bugs into repeatable tests. Exercise the real engine in an isolated world, including an analogous location, a boundary case and save/reload where relevant. Verify both simulated results and visible output from player viewpoints. Record unverified cases honestly.

7. **Give abilities to everyone.** The engine is a playground for worlds, and each game is played inside it. A feature asked for one character, tree or object becomes a property of all of them. New characters, objects and abilities are records ([Casts](docs/casts.md)). The people already in the world are data in `public/characters.js`, and what they can do lives once in `public/trail.js` ([Characters](docs/characters.md)).
8. **Compose before you write.** Look for a capability that exists and give it a setting. Giving an effect and getting it are separate settings, and neither switches off anything else. Resolve records when they load, never in a step. Take health, move goods and apply gravity only through the shared functions ([Object architecture](docs/object-architecture.md)).

New or changed scripts and styles: [Scripts](docs/scripts.md). Don't raise `?v=` numbers, the build names files by their content.

For water changes, see [Water QA](WATER_QA.md) and run `npm run test:water` against the rebuilt engine. Run the general regression suite before releasing. `npm test` is that suite, and a new test needs a line in `scripts/tests.txt` ([Running the tests](docs/testing.md#running-the-tests)).
