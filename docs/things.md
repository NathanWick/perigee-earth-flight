# Things: the one base object

Nathan's rule: a rock, an animal, a person, a tree, a vehicle and a Titan are the same kind of object, and a kind only adds what it needs. `public/things.js` is that object. A new kind is one `things.define(kind, {...})`, and everything below then works for it.

| Call | What it answers | Who has it now |
| --- | --- | --- |
| `read(o)` | Facts: name, place, age or birth, weight, material, condition | animal, person, tree, rock, vehicle, item |
| `near(in)` | Outlines that can be touched: one upright column with `push` | animal, person, vehicle |
| `parts(o)` | The objects it is made of | vehicle |
| `mind(o)` | What it wants, with weights | animal, person |
| `hosts()` | Ones to climb on that have no outline in `near`: a column, plus `reach`, how far away one can start | titan, dragon |
| `seats(o, rider)` | Its places to sit, `{name, at, yaw}`, where they are right now. None once it is gone. | vehicle, tree, titan, dragon, solid; anything with an outline gets one on top |

- `things.around(near)` lists everything touchable nearby, whatever it is. Logs, self-driving vehicles and parked vehicles use it. Test the outline first and the exact shape only for what is left. An object too big for one column, such as a Titan, should answer with one column for each limb.
- `things.mass(kind, o)` is the only place that knows a weight. Do not estimate one from a size elsewhere.
- The facts are read from their owner when asked. Do not store them here, and do not add them to a save.
- Thousands of animals and trees stay in the engine and answer through this file.
- `push` needs no mind. Return how far the thing really moved.
- `public/mounts.js` does the mounting for every kind and knows none of them. It uses the `s.climb` slot, so everything that waits for free hands already waits. A kind with `hosts` answers Y / E when nothing else does. The rest is on the quick wheel, under Mount. Nothing is saved: after a reload the player falls from where they sat.
- `lens` in a seat is how far above it a driving camera stands (`mounts.camera`, `mounts.lens`).
- The engine writes the seats of the city dragon (`dragonSeats`) and the Titans (`titanSeats`) as it draws them. Titan seats leave out lean and bob, and the page adds those of the moment.
- Wild and tame animals are still ridden through `companions.ride`, which steers them. Check with `node source/test-mounts.mjs`.

Still to move over: Titans, buildings and tools (facts), loose parts and boulders (outlines), and people's own list of wishes. Run `node source/test-things.mjs`.
